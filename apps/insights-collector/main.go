// Command insights-collector counts public page views as daily aggregates
// and serves an internal report. See README.md.
package main

import (
	"context"
	"errors"
	"io"
	"log"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"sync"
	"syscall"
	"time"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	if err := run(logger); err != nil {
		logger.Error("collector stopped", "error", err.Error())
		os.Exit(1)
	}
}

func run(logger *slog.Logger) error {
	cfg, err := loadConfig(os.Getenv)
	if err != nil {
		return err
	}
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	store, err := NewStore(ctx, cfg)
	if err != nil {
		return err
	}
	defer store.Close()

	activated := "not activated"
	if !cfg.StartsOn.IsZero() {
		activated = cfg.StartsOn.Format(time.DateOnly)
	}
	logger.Info("collector starting",
		"ingest_addr", cfg.IngestAddr, "report_addr", cfg.ReportAddr,
		"pages", len(cfg.Pages), "collection_starts_on", activated,
		"trusted_proxy_networks", len(cfg.TrustedProxies))

	stats := &ingestStats{}
	limiter := NewLimiter(cfg.ViewsPerClientPerMinute, 10_000, 50)
	go func() {
		ticker := time.NewTicker(5 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case now := <-ticker.C:
				limiter.Expire(now)
			}
		}
	}()
	ingest := &IngestHandler{
		cfg: cfg, counter: store, limiter: limiter,
		now: time.Now, stats: stats, onError: throttledErrorLog(logger, "count not stored"),
	}
	report := &ReportHandler{cfg: cfg, reader: store, now: time.Now, onError: throttledErrorLog(logger, "report failed")}

	ingestMux := http.NewServeMux()
	ingestMux.Handle(BeaconPath, ingest)
	ingestMux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) })

	servers := []*http.Server{newServer(cfg.IngestAddr, ingestMux), newServer(cfg.ReportAddr, report)}
	errs := make(chan error, len(servers))
	for _, srv := range servers {
		go func() {
			if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
				errs <- err
			}
		}()
	}

	go runRetention(ctx, logger, store, time.Now)
	go logSummaries(ctx, logger, stats)

	select {
	case <-ctx.Done():
	case err = <-errs:
	}
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	for _, srv := range servers {
		_ = srv.Shutdown(shutdownCtx)
	}
	return err
}

func newServer(addr string, handler http.Handler) *http.Server {
	return &http.Server{
		Addr:              addr,
		Handler:           handler,
		ReadHeaderTimeout: 2 * time.Second,
		ReadTimeout:       2 * time.Second,
		WriteTimeout:      3 * time.Second,
		IdleTimeout:       30 * time.Second,
		MaxHeaderBytes:    8 << 10,
		// net/http logs panics and connection errors with the client address.
		ErrorLog: log.New(withheldWriter{}, "", 0),
	}
}

// withheldWriter replaces net/http's internal messages, which can contain
// client addresses, with a fixed line.
type withheldWriter struct{}

func (withheldWriter) Write(p []byte) (int, error) {
	_, _ = io.WriteString(os.Stderr, `{"level":"WARN","msg":"http server error (details withheld)"}`+"\n")
	return len(p), nil
}

// throttledErrorLog logs at most one line per minute with the error class and
// how many errors happened since the last line.
func throttledErrorLog(logger *slog.Logger, msg string) func(error) {
	var mu sync.Mutex
	var last time.Time
	var suppressed int
	return func(err error) {
		mu.Lock()
		defer mu.Unlock()
		if time.Since(last) < time.Minute {
			suppressed++
			return
		}
		logger.Warn(msg, "class", errorClass(err), "suppressed_since_last", suppressed)
		last = time.Now()
		suppressed = 0
	}
}

func runRetention(ctx context.Context, logger *slog.Logger, store *Store, now func() time.Time) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		firstKept := berlinDay(now()).AddDate(0, 0, -(retentionInDays - 1))
		deleteCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
		deleted, err := store.DeleteBefore(deleteCtx, firstKept)
		cancel()
		if err != nil {
			logger.Warn("retention failed", "class", errorClass(err))
		} else if deleted > 0 {
			logger.Info("retention", "deleted_counters", deleted, "first_kept_day", firstKept.Format(time.DateOnly))
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

// logSummaries writes hourly totals so an operator can see whether views
// arrive at all. It holds no per-request data.
func logSummaries(ctx context.Context, logger *slog.Logger, stats *ingestStats) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			logger.Info("ingest summary (last hour)",
				"accepted", stats.accepted.Swap(0), "dropped", stats.dropped.Swap(0),
				"rejected", stats.rejected.Swap(0), "failed", stats.failed.Swap(0))
		}
	}
}
