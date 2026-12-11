package main

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Store uses two pools with different roles: blog_insights_ingest can only
// count and apply retention; blog_insights_report can only read.
type Store struct {
	ingest *pgxpool.Pool
	report *pgxpool.Pool
}

func newPool(ctx context.Context, url string, maxConns int32, statementTimeout time.Duration) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		// The parse error can echo the URL; keep it out of logs.
		return nil, errors.New("database URL could not be parsed")
	}
	cfg.MaxConns = maxConns
	cfg.MinConns = 0
	cfg.MaxConnIdleTime = 5 * time.Minute
	cfg.ConnConfig.ConnectTimeout = 2 * time.Second
	cfg.ConnConfig.RuntimeParams["statement_timeout"] = fmt.Sprint(statementTimeout.Milliseconds())
	cfg.ConnConfig.RuntimeParams["application_name"] = "insights-collector"
	return pgxpool.NewWithConfig(ctx, cfg) // connects lazily
}

func NewStore(ctx context.Context, cfg Config) (*Store, error) {
	ingest, err := newPool(ctx, cfg.IngestDatabaseURL, 4, writeTimeout)
	if err != nil {
		return nil, fmt.Errorf("ingest pool: %w", err)
	}
	report, err := newPool(ctx, cfg.ReportDatabaseURL, 2, reportTimeout)
	if err != nil {
		ingest.Close()
		return nil, fmt.Errorf("report pool: %w", err)
	}
	return &Store{ingest: ingest, report: report}, nil
}

func (s *Store) Close() {
	s.ingest.Close()
	s.report.Close()
}

// Increment is one atomic upsert; concurrent views of the same counter
// serialise on the row and none are lost.
func (s *Store) Increment(ctx context.Context, day time.Time, articleID, referral string) error {
	_, err := s.ingest.Exec(ctx, `
		INSERT INTO blog_insights.daily_views AS v (day, article_id, referral, views)
		VALUES ($1, $2, $3, 1)
		ON CONFLICT (day, article_id, referral) DO UPDATE SET views = v.views + 1`,
		day.Format(time.DateOnly), articleID, referral)
	return err
}

// DeleteBefore removes counters older than the first kept day.
func (s *Store) DeleteBefore(ctx context.Context, firstKeptDay time.Time) (int64, error) {
	tag, err := s.ingest.Exec(ctx, `DELETE FROM blog_insights.daily_views WHERE day < $1`, firstKeptDay.Format(time.DateOnly))
	if err != nil {
		return 0, err
	}
	return tag.RowsAffected(), nil
}

func (s *Store) ReadRange(ctx context.Context, from, to time.Time) ([]CounterRow, *time.Time, error) {
	tx, err := s.report.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return nil, nil, err
	}
	defer tx.Rollback(ctx)

	rows, err := tx.Query(ctx, `
		SELECT day, article_id, referral, views FROM blog_insights.daily_views
		WHERE day BETWEEN $1 AND $2 AND views > 0`,
		from.Format(time.DateOnly), to.Format(time.DateOnly))
	if err != nil {
		return nil, nil, err
	}
	counters, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (CounterRow, error) {
		var c CounterRow
		err := row.Scan(&c.Day, &c.Article, &c.Referral, &c.Views)
		return c, err
	})
	if err != nil {
		return nil, nil, err
	}

	var latest *time.Time
	if err := tx.QueryRow(ctx, `SELECT max(day) FROM blog_insights.daily_views WHERE views > 0`).Scan(&latest); err != nil {
		return nil, nil, err
	}
	return counters, latest, tx.Commit(ctx)
}

// errorClass reduces a database error to something safe to log: no values,
// no connection strings, no request data.
func errorClass(err error) string {
	var pgErr *pgconn.PgError
	switch {
	case errors.Is(err, context.DeadlineExceeded):
		return "timeout"
	case errors.As(err, &pgErr):
		return "postgres " + pgErr.Code
	case pgconn.Timeout(err):
		return "timeout"
	default:
		return "unavailable"
	}
}
