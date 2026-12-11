package main

// Integration tests against a disposable PostgreSQL started for this purpose
// (README.md, "Local development"). They are skipped unless
// INSIGHTS_TEST_DATABASE_URL is set, and they refuse to write anywhere except
// a loopback server whose cluster_name is "insights-disposable".

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
)

const disposableClusterName = "insights-disposable"

type testDB struct {
	admin     *pgx.Conn
	ingestURL string
	reportURL string
	adminURL  string
}

func openTestDB(t *testing.T) *testDB {
	t.Helper()
	raw := os.Getenv("INSIGHTS_TEST_DATABASE_URL")
	if raw == "" {
		t.Skip("INSIGHTS_TEST_DATABASE_URL not set; see README.md")
	}
	u, err := url.Parse(raw)
	if err != nil {
		t.Fatal("INSIGHTS_TEST_DATABASE_URL could not be parsed")
	}
	if host := u.Hostname(); host != "127.0.0.1" && host != "localhost" && host != "::1" {
		t.Fatalf("refusing non-loopback test database host")
	}
	ctx := context.Background()
	server, err := pgx.Connect(ctx, raw)
	if err != nil {
		t.Fatalf("connect: %v", errorClass(err))
	}
	var cluster string
	if err := server.QueryRow(ctx, "SHOW cluster_name").Scan(&cluster); err != nil || cluster != disposableClusterName {
		server.Close(ctx)
		t.Fatalf("refusing: server cluster_name is %q, want %q", cluster, disposableClusterName)
	}

	dbName := fmt.Sprintf("insights_it_%d", time.Now().UnixNano())
	if _, err := server.Exec(ctx, "CREATE DATABASE "+dbName); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_, _ = server.Exec(context.Background(), "DROP DATABASE "+dbName+" WITH (FORCE)")
		server.Close(context.Background())
	})

	u.Path = "/" + dbName
	admin, err := pgx.Connect(ctx, u.String())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { admin.Close(context.Background()) })

	schema, err := os.ReadFile("schema.sql")
	if err != nil {
		t.Fatal(err)
	}
	for _, stmt := range []string{
		string(schema),
		string(schema), // re-running must be harmless
		"ALTER ROLE site_insights_ingest PASSWORD 'disposable-ingest'",
		"ALTER ROLE site_insights_report PASSWORD 'disposable-report'",
	} {
		if _, err := admin.Exec(ctx, stmt); err != nil {
			t.Fatal(err)
		}
	}

	roleURL := func(role, password string) string {
		r := *u
		r.User = url.UserPassword(role, password)
		return r.String()
	}
	return &testDB{
		admin:     admin,
		adminURL:  u.String(),
		ingestURL: roleURL("site_insights_ingest", "disposable-ingest"),
		reportURL: roleURL("site_insights_report", "disposable-report"),
	}
}

func (db *testDB) store(t *testing.T) *Store {
	t.Helper()
	cfg := testConfig()
	cfg.IngestDatabaseURL, cfg.ReportDatabaseURL = db.ingestURL, db.reportURL
	s, err := NewStore(context.Background(), cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(s.Close)
	return s
}

func TestIntegrationBeaconToReport(t *testing.T) {
	db := openTestDB(t)
	s := db.store(t)
	cfg := testConfig()
	ingest := &IngestHandler{cfg: cfg, counter: s, limiter: NewLimiter(30, 10_000, 50), now: func() time.Time { return fixedNow }, stats: &ingestStats{}}
	report := &ReportHandler{cfg: cfg, reader: s, now: func() time.Time { return fixedNow }}

	for _, r := range []string{"search", "search", "internal"} {
		if code := serve(ingest, beacon(`{"p":"/blog/basalt-vs-framework-qwen4","r":"`+r+`"}`)); code != http.StatusNoContent {
			t.Fatalf("ingest status %d", code)
		}
	}
	serve(ingest, beacon(validBody, func(r *http.Request) { r.Header.Set("Sec-GPC", "1") }))

	rec := httptest.NewRecorder()
	report.ServeHTTP(rec, reportRequest("?range=7", "Bearer "+cfg.ReportToken))
	var got reportResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatalf("status %d: %v", rec.Code, err)
	}
	last := got.Daily[len(got.Daily)-1]
	if last.Day != "2027-01-21" || last.Views != 3 || *got.LatestViewDay != "2027-01-21" {
		t.Fatalf("daily %+v latest %v", last, got.LatestViewDay)
	}
	if got.Referrals[1].Category != "internal" || got.Referrals[1].Views != 1 || got.Referrals[2].Views != 2 {
		t.Fatalf("referrals %+v", got.Referrals)
	}
}

func TestIntegrationConcurrentIncrementsAreNotLost(t *testing.T) {
	db := openTestDB(t)
	s := db.store(t)
	day := time.Date(2027, 1, 21, 0, 0, 0, 0, berlin)

	var wg sync.WaitGroup
	errs := make(chan error, 400)
	for range 20 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for range 20 {
				errs <- s.Increment(context.Background(), day, "/blog/basalt-vs-framework-qwen4", "direct")
			}
		}()
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	var views int
	if err := db.admin.QueryRow(context.Background(), "SELECT views FROM site_insights.daily_views").Scan(&views); err != nil || views != 400 {
		t.Fatalf("views %d (%v), want 400", views, err)
	}
}

func TestIntegrationRetentionKeepsExactlyNinetyDays(t *testing.T) {
	db := openTestDB(t)
	s := db.store(t)
	ctx := context.Background()
	today := berlinDay(fixedNow)
	for _, back := range []int{0, 89, 90, 200} {
		if err := s.Increment(ctx, today.AddDate(0, 0, -back), "/blog/basalt-vs-framework-qwen4", "other"); err != nil {
			t.Fatal(err)
		}
	}
	deleted, err := s.DeleteBefore(ctx, today.AddDate(0, 0, -(retentionInDays-1)))
	if err != nil || deleted != 2 {
		t.Fatalf("deleted %d (%v), want 2", deleted, err)
	}
	var oldest time.Time
	if err := db.admin.QueryRow(ctx, "SELECT min(day) FROM site_insights.daily_views").Scan(&oldest); err != nil {
		t.Fatal(err)
	}
	if got := oldest.Format(time.DateOnly); got != today.AddDate(0, 0, -89).Format(time.DateOnly) {
		t.Fatalf("oldest kept day %s", got)
	}
}

func TestIntegrationRolesAreLeastPrivilege(t *testing.T) {
	db := openTestDB(t)
	ctx := context.Background()
	if _, err := db.admin.Exec(ctx, "CREATE TABLE public.unrelated (secret text); INSERT INTO public.unrelated VALUES ('x')"); err != nil {
		t.Fatal(err)
	}
	mustFail := map[string][]string{
		db.reportURL: {
			"INSERT INTO site_insights.daily_views VALUES (current_date, 'a', 'direct', 1)",
			"DELETE FROM site_insights.daily_views",
			"SELECT * FROM public.unrelated",
			"CREATE TABLE site_insights.x (id int)",
		},
		db.ingestURL: {
			"UPDATE site_insights.daily_views SET page_id = '/b'",
			"DROP TABLE site_insights.daily_views",
			"TRUNCATE site_insights.daily_views",
			"SELECT * FROM public.unrelated",
			"CREATE TABLE site_insights.x (id int)",
			"INSERT INTO site_insights.daily_views VALUES (current_date, '/work', 'newsletter', 1)",
		},
	}
	for roleURL, statements := range mustFail {
		conn, err := pgx.Connect(ctx, roleURL)
		if err != nil {
			t.Fatal(err)
		}
		for _, stmt := range statements {
			if _, err := conn.Exec(ctx, stmt); err == nil {
				t.Errorf("allowed: %s", stmt)
			}
		}
		conn.Close(ctx)
	}
}

func TestIntegrationDatabaseDownNeverDelaysTheReader(t *testing.T) {
	cfg := testConfig()
	// Nothing listens on port 1; connecting fails or times out.
	cfg.IngestDatabaseURL = "postgres://site_insights_ingest@127.0.0.1:1/none?connect_timeout=1"
	cfg.ReportDatabaseURL = cfg.IngestDatabaseURL
	s, err := NewStore(context.Background(), cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()

	var classes []string
	h := &IngestHandler{cfg: cfg, counter: s, limiter: NewLimiter(30, 10_000, 50), now: func() time.Time { return fixedNow }, stats: &ingestStats{},
		onError: func(err error) { classes = append(classes, errorClass(err)) }}
	start := time.Now()
	code := serve(h, beacon(validBody))
	if elapsed := time.Since(start); code != http.StatusNoContent || elapsed > time.Second {
		t.Fatalf("status %d after %v", code, elapsed)
	}
	if len(classes) != 1 || strings.Contains(classes[0], "127.0.0.1") {
		t.Fatalf("logged %v", classes)
	}
}
