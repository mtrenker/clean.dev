package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func writeFile(t *testing.T, name, content string) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), name)
	if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

// The website's own catalog file must load, so the image never ships one the
// collector refuses.
func TestCatalogLoadsTheWebsitePagesAndArticles(t *testing.T) {
	articles := writeFile(t, "articles.txt", "basalt-vs-framework-qwen4\n\n")
	pages, err := loadCatalog("../web/src/lib/insights/site-pages.json", articles)
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []string{"/", "/work", "/work/ai-assisted-engineering", "/contact", "/blog", "/imprint", "/privacy", "/workflow-simulator", "/docs-editor", "/blog/basalt-vs-framework-qwen4"} {
		if !pages[id] {
			t.Errorf("catalog lacks %s", id)
		}
	}
	for _, id := range []string{"/admin/insights", "/reviews/x", "/api/health", "/work/dossier", "/blog/rss.xml"} {
		if pages[id] {
			t.Errorf("catalog must not contain %s", id)
		}
	}
}

func TestCatalogRefusesInvalidEntries(t *testing.T) {
	okArticles := writeFile(t, "articles.txt", "a-post\n")
	okPages := writeFile(t, "pages.json", `[{"id":"/","label":"Home"}]`)
	cases := map[string][2]string{
		"static page with query":   {writeFile(t, "p.json", `[{"id":"/work?x=1","label":"x"}]`), okArticles},
		"static page under /blog/": {writeFile(t, "p.json", `[{"id":"/blog/a-post","label":"x"}]`), okArticles},
		"relative static page":     {writeFile(t, "p.json", `[{"id":"work","label":"x"}]`), okArticles},
		"unknown field":            {writeFile(t, "p.json", `[{"id":"/","label":"x","url":"https://x"}]`), okArticles},
		"too many static pages":    {writeFile(t, "p.json", "["+strings.Repeat(`{"id":"/","label":"x"},`, maxStaticPages)+`{"id":"/","label":"x"}]`), okArticles},
		"article slug with slash":  {okPages, writeFile(t, "a.txt", "a/b\n")},
		"uppercase article slug":   {okPages, writeFile(t, "a.txt", "Post\n")},
		"missing static file":      {filepath.Join(t.TempDir(), "none.json"), okArticles},
	}
	for name, files := range cases {
		t.Run(name, func(t *testing.T) {
			if _, err := loadCatalog(files[0], files[1]); err == nil {
				t.Fatal("accepted")
			}
		})
	}
}

func TestViewsPerClientDefaultsTo30AndIsBounded(t *testing.T) {
	articles := writeFile(t, "articles.txt", "")
	env := func(limit string) func(string) string {
		return func(key string) string {
			return map[string]string{
				"INSIGHTS_INGEST_DATABASE_URL":         "postgres://x",
				"INSIGHTS_REPORT_DATABASE_URL":         "postgres://x",
				"INSIGHTS_REPORT_TOKEN":                strings.Repeat("t", 32),
				"INSIGHTS_SITE_PAGES_FILE":             "../web/src/lib/insights/site-pages.json",
				"INSIGHTS_ARTICLES_FILE":               articles,
				"INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE": limit,
			}[key]
		}
	}
	if cfg, err := loadConfig(env("")); err != nil || cfg.ViewsPerClientPerMinute != 30 {
		t.Fatalf("default: %v %d", err, cfg.ViewsPerClientPerMinute)
	}
	for _, bad := range []string{"0", "1001", "many"} {
		if _, err := loadConfig(env(bad)); err == nil {
			t.Errorf("accepted %q", bad)
		}
	}
}
