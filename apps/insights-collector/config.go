package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"net/netip"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// Config is read once from the environment at startup.
type Config struct {
	IngestAddr        string
	ReportAddr        string
	IngestDatabaseURL string
	ReportDatabaseURL string
	ReportToken       string
	// StartsOn is the configured activation date (Europe/Berlin calendar day).
	// Zero means collection is not activated: views are dropped and the report
	// says collection has not started.
	StartsOn       time.Time
	AllowedOrigins map[string]bool
	// Pages is the page catalog: the only page IDs that are counted.
	Pages map[string]bool
	// TrustedProxies are the peer networks whose client-address header is
	// believed. Empty means the header is ignored and the TCP peer is used.
	TrustedProxies []netip.Prefix
	ClientIPHeader string
	// ViewsPerClientPerMinute bounds counted views from one client address.
	ViewsPerClientPerMinute int
}

var (
	// A page ID is a canonical site path: lowercase segments, no trailing
	// slash, no query or fragment. The shape check only guards the catalog
	// files; requests are matched against the catalog itself.
	pageIDPattern      = regexp.MustCompile(`^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$`)
	articleSlugPattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,99}$`)
)

const (
	maxPageIDLength = 120
	maxStaticPages  = 50
	maxArticles     = 200
	articlePrefix   = "/blog/"
)

func loadConfig(getenv func(string) string) (Config, error) {
	cfg := Config{
		IngestAddr:        envOr(getenv, "INSIGHTS_INGEST_ADDR", ":8080"),
		ReportAddr:        envOr(getenv, "INSIGHTS_REPORT_ADDR", ":8081"),
		IngestDatabaseURL: getenv("INSIGHTS_INGEST_DATABASE_URL"),
		ReportDatabaseURL: getenv("INSIGHTS_REPORT_DATABASE_URL"),
		ReportToken:       getenv("INSIGHTS_REPORT_TOKEN"),
		ClientIPHeader:    envOr(getenv, "INSIGHTS_CLIENT_IP_HEADER", "X-Real-IP"),
		AllowedOrigins:    map[string]bool{},
	}
	var errs []error
	cfg.ViewsPerClientPerMinute = 30
	if raw := strings.TrimSpace(getenv("INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE")); raw != "" {
		n, err := strconv.Atoi(raw)
		if err != nil || n < 1 || n > 1000 {
			errs = append(errs, errors.New("INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE must be between 1 and 1000"))
		}
		cfg.ViewsPerClientPerMinute = n
	}
	if cfg.IngestDatabaseURL == "" || cfg.ReportDatabaseURL == "" {
		errs = append(errs, errors.New("INSIGHTS_INGEST_DATABASE_URL and INSIGHTS_REPORT_DATABASE_URL are required"))
	}
	if len(cfg.ReportToken) < 32 {
		errs = append(errs, errors.New("INSIGHTS_REPORT_TOKEN must be at least 32 characters"))
	}

	if raw := strings.TrimSpace(getenv("INSIGHTS_COLLECTION_STARTS_ON")); raw != "" {
		day, err := time.ParseInLocation(time.DateOnly, raw, berlin)
		if err != nil {
			errs = append(errs, fmt.Errorf("INSIGHTS_COLLECTION_STARTS_ON must be YYYY-MM-DD"))
		}
		cfg.StartsOn = day
	}

	for _, origin := range splitList(envOr(getenv, "INSIGHTS_ALLOWED_ORIGINS", "https://clean.dev,https://www.clean.dev")) {
		cfg.AllowedOrigins[origin] = true
	}

	for _, cidr := range splitList(getenv("INSIGHTS_TRUSTED_PROXY_CIDRS")) {
		prefix, err := netip.ParsePrefix(cidr)
		if err != nil {
			errs = append(errs, fmt.Errorf("INSIGHTS_TRUSTED_PROXY_CIDRS: %q is not a CIDR", cidr))
			continue
		}
		cfg.TrustedProxies = append(cfg.TrustedProxies, prefix.Masked())
	}

	pages, err := loadCatalog(
		envOr(getenv, "INSIGHTS_SITE_PAGES_FILE", "/etc/insights/site-pages.json"),
		envOr(getenv, "INSIGHTS_ARTICLES_FILE", "/etc/insights/articles.txt"),
	)
	if err != nil {
		errs = append(errs, err)
	}
	cfg.Pages = pages

	return cfg, errors.Join(errs...)
}

// loadCatalog builds the page catalog from the website's static page list
// (apps/web/src/lib/insights/site-pages.json) and one article slug per line.
// The container image copies the first and generates the second from
// apps/web/content/posts, so the catalog matches the deployed site.
func loadCatalog(staticPagesPath, articlesPath string) (map[string]bool, error) {
	pages := map[string]bool{}

	raw, err := os.ReadFile(staticPagesPath)
	if err != nil {
		return nil, fmt.Errorf("site pages: %w", err)
	}
	var static []struct {
		ID    string `json:"id"`
		Label string `json:"label"`
	}
	decoder := json.NewDecoder(strings.NewReader(string(raw)))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&static); err != nil {
		return nil, fmt.Errorf("site pages: %w", err)
	}
	if len(static) > maxStaticPages {
		return nil, fmt.Errorf("site pages: %d entries exceeds the limit of %d", len(static), maxStaticPages)
	}
	for _, page := range static {
		if !validPageID(page.ID) || strings.HasPrefix(page.ID, articlePrefix) {
			return nil, fmt.Errorf("site pages: %q is not a valid static page id", page.ID)
		}
		pages[page.ID] = true
	}

	file, err := os.Open(articlesPath)
	if err != nil {
		return nil, fmt.Errorf("article list: %w", err)
	}
	defer file.Close()
	articles := 0
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		slug := strings.TrimSpace(scanner.Text())
		if slug == "" {
			continue
		}
		if !articleSlugPattern.MatchString(slug) {
			return nil, fmt.Errorf("article list: %q is not a valid article slug", slug)
		}
		articles++
		pages[articlePrefix+slug] = true
	}
	if err := scanner.Err(); err != nil {
		return nil, fmt.Errorf("article list: %w", err)
	}
	if articles > maxArticles {
		return nil, fmt.Errorf("article list: %d entries exceeds the limit of %d", articles, maxArticles)
	}
	return pages, nil
}

func validPageID(id string) bool {
	return len(id) <= maxPageIDLength && pageIDPattern.MatchString(id)
}

func envOr(getenv func(string) string, key, fallback string) string {
	if v := strings.TrimSpace(getenv(key)); v != "" {
		return v
	}
	return fallback
}

func splitList(raw string) []string {
	var out []string
	for _, part := range strings.Split(raw, ",") {
		if part = strings.TrimSpace(part); part != "" {
			out = append(out, part)
		}
	}
	return out
}
