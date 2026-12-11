package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type fakeReader struct {
	rows     []CounterRow
	latest   *time.Time
	err      error
	from, to time.Time
}

func (f *fakeReader) ReadRange(_ context.Context, from, to time.Time) ([]CounterRow, *time.Time, error) {
	f.from, f.to = from, to
	return f.rows, f.latest, f.err
}

func reportRequest(query, auth string) *http.Request {
	req := httptest.NewRequest(http.MethodGet, ReportPath+query, nil)
	if auth != "" {
		req.Header.Set("Authorization", auth)
	}
	return req
}

func TestReportRequiresTheToken(t *testing.T) {
	h := &ReportHandler{cfg: testConfig(), reader: &fakeReader{}, now: func() time.Time { return fixedNow }}
	token := testConfig().ReportToken
	for name, auth := range map[string]string{
		"missing":   "",
		"wrong":     "Bearer " + strings.Repeat("x", 40),
		"prefix":    "Bearer " + token[:20],
		"no bearer": token,
	} {
		if code := serve(h, reportRequest("?range=30", auth)); code != http.StatusUnauthorized {
			t.Errorf("%s: status %d, want 401", name, code)
		}
	}
	if code := serve(h, reportRequest("?range=14", "Bearer "+token)); code != http.StatusBadRequest {
		t.Errorf("range 14: status %d, want 400", code)
	}
}

func TestReportIsZeroFilledAndSelfConsistent(t *testing.T) {
	day := func(d int) time.Time { return time.Date(2027, 1, d, 0, 0, 0, 0, time.UTC) }
	latest := day(20)
	reader := &fakeReader{
		rows: []CounterRow{
			{day(15), "basalt-vs-framework-qwen4", "search", 4},
			{day(15), "basalt-vs-framework-qwen4", "internal", 1},
			{day(20), "basalt-vs-framework-qwen4", "direct", 2},
		},
		latest: &latest,
	}
	h := &ReportHandler{cfg: testConfig(), reader: reader, now: func() time.Time { return fixedNow }}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, reportRequest("?range=7", "Bearer "+testConfig().ReportToken))
	if rec.Code != http.StatusOK || rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("status %d, cache %q", rec.Code, rec.Header().Get("Cache-Control"))
	}

	var got reportResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	// fixedNow is 21 Jan in Berlin, so the 7-day range is 15..21 Jan.
	if got.From != "2027-01-15" || got.To != "2027-01-21" || len(got.Daily) != 7 {
		t.Fatalf("range %s..%s with %d days", got.From, got.To, len(got.Daily))
	}
	if *got.CollectionStartedOn != "2026-12-11" || *got.LatestViewDay != "2027-01-20" {
		t.Fatalf("start %v latest %v", *got.CollectionStartedOn, *got.LatestViewDay)
	}
	var daily, referrals int64
	for _, d := range got.Daily {
		daily += d.Views
	}
	for _, r := range got.Referrals {
		referrals += r.Views
	}
	if daily != 7 || referrals != 7 || len(got.Referrals) != 5 || got.Articles[0].Views != 7 {
		t.Fatalf("totals daily=%d referrals=%d categories=%d articles=%v", daily, referrals, len(got.Referrals), got.Articles)
	}
}

func TestReportWithoutActivationHasNoStartDate(t *testing.T) {
	cfg := testConfig()
	cfg.StartsOn = time.Time{}
	got := buildReport(cfg, fixedNow, berlinDay(fixedNow), berlinDay(fixedNow), 7, nil, nil)
	if got.CollectionStartedOn != nil || got.LatestViewDay != nil {
		t.Fatalf("start %v latest %v", got.CollectionStartedOn, got.LatestViewDay)
	}
}

func TestReportStoreFailureIs503(t *testing.T) {
	h := &ReportHandler{cfg: testConfig(), reader: &fakeReader{err: errors.New("down")}, now: func() time.Time { return fixedNow }}
	if code := serve(h, reportRequest("?range=30", "Bearer "+testConfig().ReportToken)); code != http.StatusServiceUnavailable {
		t.Fatalf("status %d, want 503", code)
	}
}
