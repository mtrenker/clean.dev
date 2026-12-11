package main

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"sync"
	"testing"
	"time"
)

type recordedView struct {
	day, page, referral string
}

type fakeCounter struct {
	mu    sync.Mutex
	views []recordedView
	err   error
}

func (f *fakeCounter) Increment(_ context.Context, day time.Time, page, referral string) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	if f.err != nil {
		return f.err
	}
	f.views = append(f.views, recordedView{day.Format(time.DateOnly), page, referral})
	return nil
}

// 23:30 UTC on 20 Jan is already 21 Jan in Berlin.
var fixedNow = time.Date(2027, 1, 20, 23, 30, 0, 0, time.UTC)

func testConfig() Config {
	return Config{
		ReportToken:    strings.Repeat("t", 40),
		StartsOn:       time.Date(2026, 12, 11, 0, 0, 0, 0, berlin),
		AllowedOrigins: map[string]bool{"https://clean.dev": true, "https://www.clean.dev": true},
		Pages:          map[string]bool{"/": true, "/work": true, "/blog/basalt-vs-framework-qwen4": true},
		ClientIPHeader: "X-Real-IP",
	}
}

func newIngest(cfg Config, counter Counter) *IngestHandler {
	return &IngestHandler{
		cfg: cfg, counter: counter, limiter: NewLimiter(30, 10_000, 50),
		now: func() time.Time { return fixedNow }, stats: &ingestStats{},
	}
}

func beacon(body string, mutate ...func(*http.Request)) *http.Request {
	req := httptest.NewRequest(http.MethodPost, BeaconPath, strings.NewReader(body))
	req.Header.Set("Origin", "https://clean.dev")
	req.Header.Set("Content-Type", "application/json")
	req.RemoteAddr = "203.0.113.7:51000"
	for _, m := range mutate {
		m(req)
	}
	return req
}

const validBody = `{"p":"/blog/basalt-vs-framework-qwen4","r":"search"}`

func serve(h http.Handler, req *http.Request) int {
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec.Code
}

func TestIngestCountsAValidViewOnTheBerlinDay(t *testing.T) {
	counter := &fakeCounter{}
	if code := serve(newIngest(testConfig(), counter), beacon(validBody)); code != http.StatusNoContent {
		t.Fatalf("status %d", code)
	}
	want := []recordedView{{"2027-01-21", "/blog/basalt-vs-framework-qwen4", "search"}}
	if len(counter.views) != 1 || counter.views[0] != want[0] {
		t.Fatalf("recorded %v, want %v", counter.views, want)
	}
}

func TestIngestCountsStaticPagesToo(t *testing.T) {
	counter := &fakeCounter{}
	h := newIngest(testConfig(), counter)
	for _, body := range []string{`{"p":"/","r":"direct"}`, `{"p":"/work","r":"internal"}`} {
		if code := serve(h, beacon(body)); code != http.StatusNoContent {
			t.Fatalf("%s: status %d", body, code)
		}
	}
	want := []recordedView{{"2027-01-21", "/", "direct"}, {"2027-01-21", "/work", "internal"}}
	if len(counter.views) != 2 || counter.views[0] != want[0] || counter.views[1] != want[1] {
		t.Fatalf("recorded %v, want %v", counter.views, want)
	}
}

// Firefox and Safari send Origin: null for the no-referrer beacon.
func TestIngestCountsANoReferrerBeaconFromTheSameOrigin(t *testing.T) {
	counter := &fakeCounter{}
	req := beacon(validBody, func(r *http.Request) {
		r.Header.Set("Origin", "null")
		r.Header.Set("Sec-Fetch-Site", "same-origin")
	})
	if code := serve(newIngest(testConfig(), counter), req); code != http.StatusNoContent || len(counter.views) != 1 {
		t.Fatalf("status %d, views %d", code, len(counter.views))
	}
}

func TestIngestRejectsAndCountsNothing(t *testing.T) {
	cases := map[string]*http.Request{
		"foreign origin":    beacon(validBody, func(r *http.Request) { r.Header.Set("Origin", "https://evil.example") }),
		"missing origin":    beacon(validBody, func(r *http.Request) { r.Header.Del("Origin") }),
		"null origin alone": beacon(validBody, func(r *http.Request) { r.Header.Set("Origin", "null") }),
		"null origin, cross-site": beacon(validBody, func(r *http.Request) {
			r.Header.Set("Origin", "null")
			r.Header.Set("Sec-Fetch-Site", "cross-site")
		}),
		"wrong content type": beacon(validBody, func(r *http.Request) { r.Header.Set("Content-Type", "application/x-www-form-urlencoded") }),
		"plain text body":    beacon(validBody, func(r *http.Request) { r.Header.Set("Content-Type", "text/plain") }),
		// Only exact catalog IDs count, never arbitrary paths or URLs.
		"admin page":          beacon(`{"p":"/admin/insights","r":"search"}`),
		"review token path":   beacon(`{"p":"/reviews/abc123","r":"search"}`),
		"auth endpoint":       beacon(`{"p":"/api/auth/session","r":"search"}`),
		"unknown article":     beacon(`{"p":"/blog/not-an-article","r":"search"}`),
		"path with query":     beacon(`{"p":"/work?ref=x","r":"search"}`),
		"path with fragment":  beacon(`{"p":"/work#top","r":"search"}`),
		"trailing slash":      beacon(`{"p":"/work/","r":"search"}`),
		"other case":          beacon(`{"p":"/Work","r":"search"}`),
		"full URL":            beacon(`{"p":"https://clean.dev/work","r":"search"}`),
		"bare slug":           beacon(`{"p":"basalt-vs-framework-qwen4","r":"search"}`),
		"old article field":   beacon(`{"a":"basalt-vs-framework-qwen4","r":"search"}`),
		"missing page":        beacon(`{"r":"search"}`),
		"unknown category":    beacon(`{"p":"/blog/basalt-vs-framework-qwen4","r":"newsletter"}`),
		"extra field":         beacon(`{"p":"/blog/basalt-vs-framework-qwen4","r":"search","url":"https://x"}`),
		"trailing data":       beacon(validBody + `{}`),
		"not json":            beacon(`a=basalt`),
		"body over 256 bytes": beacon(`{"p":"/blog/basalt-vs-framework-qwen4","r":"search"` + strings.Repeat(" ", 300) + `}`),
		"GET":                 httptest.NewRequest(http.MethodGet, BeaconPath, nil),
	}
	for name, req := range cases {
		t.Run(name, func(t *testing.T) {
			counter := &fakeCounter{}
			code := serve(newIngest(testConfig(), counter), req)
			if code < 400 {
				t.Fatalf("status %d, want 4xx", code)
			}
			if len(counter.views) != 0 {
				t.Fatalf("counted %v", counter.views)
			}
		})
	}
}

func TestIngestSilentlyDropsWithoutCounting(t *testing.T) {
	notActivated := testConfig()
	notActivated.StartsOn = time.Time{}
	startsTomorrow := testConfig()
	startsTomorrow.StartsOn = time.Date(2027, 1, 22, 0, 0, 0, 0, berlin)

	cases := map[string]struct {
		cfg Config
		req *http.Request
	}{
		"Do Not Track":           {testConfig(), beacon(validBody, func(r *http.Request) { r.Header.Set("DNT", "1") })},
		"Global Privacy Control": {testConfig(), beacon(validBody, func(r *http.Request) { r.Header.Set("Sec-GPC", "1") })},
		"no activation date":     {notActivated, beacon(validBody)},
		"before activation date": {startsTomorrow, beacon(validBody)},
	}
	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			counter := &fakeCounter{}
			if code := serve(newIngest(tc.cfg, counter), tc.req); code != http.StatusNoContent {
				t.Fatalf("status %d, want 204", code)
			}
			if len(counter.views) != 0 {
				t.Fatalf("counted %v", counter.views)
			}
		})
	}
}

func TestIngestStoreFailureAnswersNormallyAndLogsNoRequestData(t *testing.T) {
	var logged bytes.Buffer
	h := newIngest(testConfig(), &fakeCounter{err: errors.New("dial tcp 10.0.0.5:5432: connection refused")})
	h.onError = func(err error) { logged.WriteString(errorClass(err)) }

	req := beacon(validBody, func(r *http.Request) { r.Header.Set("User-Agent", "Agent/1.0") })
	if code := serve(h, req); code != http.StatusNoContent {
		t.Fatalf("status %d, want 204", code)
	}
	if h.stats.failed.Load() != 1 {
		t.Fatalf("failure not counted")
	}
	for _, leak := range []string{"203.0.113.7", "basalt", "search", "Agent/1.0", "10.0.0.5"} {
		if strings.Contains(logged.String(), leak) {
			t.Fatalf("log %q contains %q", logged.String(), leak)
		}
	}
}

func TestPerClientLimitAndForwardedHeaderTrust(t *testing.T) {
	cfg := testConfig()
	cfg.TrustedProxies = []netip.Prefix{netip.MustParsePrefix("10.42.0.0/16")}
	counter := &fakeCounter{}
	h := newIngest(cfg, counter)

	viaIngress := func(client string) *http.Request {
		return beacon(validBody, func(r *http.Request) {
			r.RemoteAddr = "10.42.3.9:40000"
			r.Header.Set("X-Real-IP", client)
		})
	}
	for range 30 {
		serve(h, viaIngress("198.51.100.1"))
	}
	serve(h, viaIngress("198.51.100.1")) // 31st from one client: dropped
	serve(h, viaIngress("198.51.100.2")) // another client: counted
	if got := len(counter.views); got != 31 {
		t.Fatalf("counted %d, want 31", got)
	}

	// An untrusted peer cannot pick its own key with the header.
	spoofed := &fakeCounter{}
	h2 := newIngest(cfg, spoofed)
	for i := range 40 {
		serve(h2, beacon(validBody, func(r *http.Request) {
			r.Header.Set("X-Real-IP", netip.AddrFrom4([4]byte{192, 0, 2, byte(i)}).String())
		}))
	}
	if got := len(spoofed.views); got != 30 {
		t.Fatalf("spoofed header counted %d, want 30", got)
	}
}

func TestLimiterBoundsKeysAndGlobalRate(t *testing.T) {
	l := NewLimiter(30, 3, 5)
	now := time.Date(2027, 1, 20, 10, 0, 0, 0, time.UTC)
	allowed := 0
	for i := range 10 {
		if l.Allow(netip.AddrFrom4([4]byte{198, 51, 100, byte(i)}), now) {
			allowed++
		}
	}
	if allowed != 5 {
		t.Fatalf("allowed %d in one second, want global ceiling 5", allowed)
	}
	if l.trackedKeys() > 3 {
		t.Fatalf("tracked %d keys, cap is 3", l.trackedKeys())
	}
	if l.Allow(netip.AddrFrom4([4]byte{198, 51, 100, 1}), now.Add(time.Minute)); l.trackedKeys() != 1 {
		t.Fatalf("window did not reset, %d keys", l.trackedKeys())
	}
	l.Expire(now.Add(time.Minute + 30*time.Second))
	if l.trackedKeys() != 1 {
		t.Fatalf("expired keys from the current minute")
	}
	l.Expire(now.Add(2 * time.Minute))
	if l.trackedKeys() != 0 {
		t.Fatalf("%d addresses kept after their minute without traffic", l.trackedKeys())
	}
}

func TestIPv6ClientsShareTheirSlash64(t *testing.T) {
	a := clientKey(&http.Request{RemoteAddr: "[2001:db8:1:2:aaaa::1]:443"}, testConfig())
	b := clientKey(&http.Request{RemoteAddr: "[2001:db8:1:2:bbbb::9]:443"}, testConfig())
	if a != b {
		t.Fatalf("%v != %v", a, b)
	}
}
