package main

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"sort"
	"strings"
	"time"
)

const (
	ReportPath    = "/internal/v1/report"
	reportTimeout = 2 * time.Second
)

// CounterRow is one stored daily counter.
type CounterRow struct {
	Day      time.Time
	Article  string
	Referral string
	Views    int64
}

// ReportReader reads counters for a closed day range and the latest day with
// any view, from one consistent snapshot.
type ReportReader interface {
	ReadRange(ctx context.Context, from, to time.Time) (rows []CounterRow, latest *time.Time, err error)
}

type reportResponse struct {
	RangeDays           int             `json:"range_days"`
	From                string          `json:"from"`
	To                  string          `json:"to"`
	Timezone            string          `json:"timezone"`
	GeneratedAt         string          `json:"generated_at"`
	CollectionStartedOn *string         `json:"collection_started_on"`
	LatestViewDay       *string         `json:"latest_view_day"`
	Daily               []dayCount      `json:"daily"`
	Articles            []articleCount  `json:"articles"`
	Referrals           []referralCount `json:"referrals"`
}

type dayCount struct {
	Day   string `json:"day"`
	Views int64  `json:"views"`
}

type articleCount struct {
	ID    string `json:"id"`
	Views int64  `json:"views"`
}

type referralCount struct {
	Category string `json:"category"`
	Views    int64  `json:"views"`
}

type ReportHandler struct {
	cfg     Config
	reader  ReportReader
	now     func() time.Time
	onError func(err error)
}

func (h *ReportHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.URL.Path != ReportPath {
		http.NotFound(w, r)
		return
	}
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	if !tokenMatches(r.Header.Get("Authorization"), h.cfg.ReportToken) {
		w.WriteHeader(http.StatusUnauthorized)
		return
	}
	rangeDays := 0
	switch r.URL.Query().Get("range") {
	case "7":
		rangeDays = 7
	case "30":
		rangeDays = 30
	case "90":
		rangeDays = 90
	default:
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	now := h.now()
	to := berlinDay(now)
	from := to.AddDate(0, 0, -(rangeDays - 1))

	ctx, cancel := context.WithTimeout(r.Context(), reportTimeout)
	defer cancel()
	rows, latest, err := h.reader.ReadRange(ctx, from, to)
	if err != nil {
		if h.onError != nil {
			h.onError(err)
		}
		w.WriteHeader(http.StatusServiceUnavailable)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(buildReport(h.cfg, now, from, to, rangeDays, rows, latest))
}

func buildReport(cfg Config, now, from, to time.Time, rangeDays int, rows []CounterRow, latest *time.Time) reportResponse {
	byDay := map[string]int64{}
	byArticle := map[string]int64{}
	byReferral := map[string]int64{}
	for _, row := range rows {
		day := row.Day.Format(time.DateOnly)
		byDay[day] += row.Views
		byArticle[row.Article] += row.Views
		byReferral[row.Referral] += row.Views
	}

	report := reportResponse{
		RangeDays:   rangeDays,
		From:        from.Format(time.DateOnly),
		To:          to.Format(time.DateOnly),
		Timezone:    "Europe/Berlin",
		GeneratedAt: now.UTC().Format(time.RFC3339),
		Daily:       make([]dayCount, 0, rangeDays),
		Articles:    []articleCount{},
		Referrals:   make([]referralCount, 0, len(referralCategories)),
	}
	if !cfg.StartsOn.IsZero() {
		start := cfg.StartsOn.Format(time.DateOnly)
		report.CollectionStartedOn = &start
	}
	if latest != nil {
		day := latest.Format(time.DateOnly)
		report.LatestViewDay = &day
	}
	for day := from; !day.After(to); day = day.AddDate(0, 0, 1) {
		key := day.Format(time.DateOnly)
		report.Daily = append(report.Daily, dayCount{Day: key, Views: byDay[key]})
	}
	for id, views := range byArticle {
		report.Articles = append(report.Articles, articleCount{ID: id, Views: views})
	}
	sort.Slice(report.Articles, func(i, j int) bool { return report.Articles[i].ID < report.Articles[j].ID })
	for _, category := range referralCategories {
		report.Referrals = append(report.Referrals, referralCount{Category: category, Views: byReferral[category]})
	}
	return report
}

// tokenMatches compares digests so neither content nor length leaks through timing.
func tokenMatches(header, token string) bool {
	presented, ok := strings.CutPrefix(header, "Bearer ")
	if !ok || token == "" {
		return false
	}
	a := sha256.Sum256([]byte(presented))
	b := sha256.Sum256([]byte(token))
	return subtle.ConstantTimeCompare(a[:], b[:]) == 1
}
