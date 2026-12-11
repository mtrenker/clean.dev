package main

import (
	"bufio"
	"errors"
	"fmt"
	"net/netip"
	"os"
	"regexp"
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
	Articles       map[string]bool
	// TrustedProxies are the peer networks whose client-address header is
	// believed. Empty means the header is ignored and the TCP peer is used.
	TrustedProxies []netip.Prefix
	ClientIPHeader string
}

var articleIDPattern = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,99}$`)

const maxArticles = 200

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

	articles, err := loadArticles(envOr(getenv, "INSIGHTS_ARTICLES_FILE", "/etc/insights/articles.txt"))
	if err != nil {
		errs = append(errs, err)
	}
	cfg.Articles = articles

	return cfg, errors.Join(errs...)
}

// loadArticles reads one article slug per line. The container image builds
// this file from apps/web/content/posts, so it always matches the deployed site.
func loadArticles(path string) (map[string]bool, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("article list: %w", err)
	}
	defer file.Close()

	articles := map[string]bool{}
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		id := strings.TrimSpace(scanner.Text())
		if id == "" {
			continue
		}
		if !articleIDPattern.MatchString(id) {
			return nil, fmt.Errorf("article list: %q is not a valid article id", id)
		}
		articles[id] = true
	}
	if err := scanner.Err(); err != nil {
		return nil, fmt.Errorf("article list: %w", err)
	}
	if len(articles) > maxArticles {
		return nil, fmt.Errorf("article list: %d entries exceeds the limit of %d", len(articles), maxArticles)
	}
	return articles, nil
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
