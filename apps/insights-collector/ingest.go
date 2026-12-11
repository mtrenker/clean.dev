package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"sync/atomic"
	"time"
	_ "time/tzdata" // Europe/Berlin without relying on the image's zoneinfo
)

var berlin = mustLoadLocation("Europe/Berlin")

func mustLoadLocation(name string) *time.Location {
	loc, err := time.LoadLocation(name)
	if err != nil {
		panic(err)
	}
	return loc
}

// berlinDay is the Europe/Berlin calendar day containing t, as midnight in Berlin.
func berlinDay(t time.Time) time.Time {
	y, m, d := t.In(berlin).Date()
	return time.Date(y, m, d, 0, 0, 0, 0, berlin)
}

var referralCategories = []string{"direct", "internal", "search", "social", "other"}

func isReferralCategory(value string) bool {
	for _, c := range referralCategories {
		if c == value {
			return true
		}
	}
	return false
}

const (
	maxBodyBytes    = 256
	writeTimeout    = 500 * time.Millisecond
	BeaconPath      = "/beacon/v1/view"
	retentionInDays = 90
)

// Counter is the only write the public endpoint can cause.
type Counter interface {
	Increment(ctx context.Context, day time.Time, pageID, referral string) error
}

// ingestStats are process-local counts, logged as an hourly summary.
type ingestStats struct {
	accepted, dropped, rejected, failed atomic.Int64
}

type IngestHandler struct {
	cfg     Config
	counter Counter
	limiter *Limiter
	now     func() time.Time
	stats   *ingestStats
	onError func(err error)
}

type viewRequest struct {
	Page     string `json:"p"`
	Referral string `json:"r"`
}

func (h *IngestHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != BeaconPath {
		http.NotFound(w, r)
		return
	}
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		h.reject(w, http.StatusMethodNotAllowed)
		return
	}
	if !h.fromOwnPages(r) {
		h.reject(w, http.StatusForbidden)
		return
	}
	// Privacy signals: accept the request but count nothing.
	if r.Header.Get("DNT") == "1" || r.Header.Get("Sec-GPC") == "1" {
		h.drop(w)
		return
	}
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || (mediaType != "application/json" && mediaType != "text/plain") {
		h.reject(w, http.StatusUnsupportedMediaType)
		return
	}

	view, status := decodeView(w, r)
	if status != 0 {
		h.reject(w, status)
		return
	}
	// Only catalog pages count: a well-formed path that is not in it is refused.
	if !h.cfg.Pages[view.Page] || !isReferralCategory(view.Referral) {
		h.reject(w, http.StatusBadRequest)
		return
	}

	now := h.now()
	day := berlinDay(now)
	if h.cfg.StartsOn.IsZero() || day.Before(h.cfg.StartsOn) {
		h.drop(w) // not activated yet
		return
	}
	if !h.limiter.Allow(clientKey(r, h.cfg), now) {
		h.drop(w)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), writeTimeout)
	defer cancel()
	if err := h.counter.Increment(ctx, day, view.Page, view.Referral); err != nil {
		// Reading is never affected: the view is lost and only the error class is kept.
		h.stats.failed.Add(1)
		if h.onError != nil {
			h.onError(err)
		}
		w.WriteHeader(http.StatusNoContent)
		return
	}
	h.stats.accepted.Add(1)
	w.WriteHeader(http.StatusNoContent)
}

func decodeView(w http.ResponseWriter, r *http.Request) (viewRequest, int) {
	body := http.MaxBytesReader(w, r.Body, maxBodyBytes)
	dec := json.NewDecoder(body)
	dec.DisallowUnknownFields()
	var view viewRequest
	if err := dec.Decode(&view); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return view, http.StatusRequestEntityTooLarge
		}
		return view, http.StatusBadRequest
	}
	// Exactly one JSON object, nothing after it.
	if _, err := dec.Token(); !errors.Is(err, io.EOF) {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return view, http.StatusRequestEntityTooLarge
		}
		return view, http.StatusBadRequest
	}
	return view, 0
}

// fromOwnPages accepts an allowlisted Origin. The beacon is sent with
// referrerPolicy "no-referrer", for which the Fetch standard serializes the
// Origin of a POST as "null" (Firefox and Safari do; Chromium sends the real
// origin). Those browsers also send Sec-Fetch-Site, which pages cannot set, so
// "null" is accepted only together with Sec-Fetch-Site: same-origin. Other
// sites' pages stay refused; non-browser clients can forge either header.
func (h *IngestHandler) fromOwnPages(r *http.Request) bool {
	origin := r.Header.Get("Origin")
	if h.cfg.AllowedOrigins[origin] {
		return true
	}
	return origin == "null" && r.Header.Get("Sec-Fetch-Site") == "same-origin"
}

func (h *IngestHandler) drop(w http.ResponseWriter) {
	h.stats.dropped.Add(1)
	w.WriteHeader(http.StatusNoContent)
}

func (h *IngestHandler) reject(w http.ResponseWriter, status int) {
	h.stats.rejected.Add(1)
	w.WriteHeader(status)
}
