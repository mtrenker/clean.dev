#!/usr/bin/env bash
# Local only. Runs the collector on 127.0.0.1:18080/18081 against the
# disposable PostgreSQL from README.md, and refuses any other server.
set -euo pipefail
cd "$(dirname "$0")/.."

cluster=$(docker exec insights-disposable-pg psql -U postgres -Atc 'SHOW cluster_name' 2>/dev/null || true)
[ "$cluster" = insights-disposable ] || { echo "disposable PostgreSQL (insights-disposable-pg) is not running" >&2; exit 1; }

articles=$(mktemp)
trap 'rm -f "$articles"' EXIT
ls ../web/content/posts | sed -nE 's/\.mdx?$//p' > "$articles"

export INSIGHTS_INGEST_ADDR=127.0.0.1:18080
export INSIGHTS_REPORT_ADDR=127.0.0.1:18081
export INSIGHTS_INGEST_DATABASE_URL='postgres://site_insights_ingest:disposable-ingest@127.0.0.1:55432/postgres?sslmode=disable'
export INSIGHTS_REPORT_DATABASE_URL='postgres://site_insights_report:disposable-report@127.0.0.1:55432/postgres?sslmode=disable'
export INSIGHTS_REPORT_TOKEN=local-report-token-not-a-secret-0000
# Three days ago by default, so the dashboard shows both not-collected days and recorded zeros.
export INSIGHTS_COLLECTION_STARTS_ON="${INSIGHTS_COLLECTION_STARTS_ON:-$(TZ=Europe/Berlin date -d '-3 days' +%F)}"
export INSIGHTS_ALLOWED_ORIGINS=http://127.0.0.1:8088
export INSIGHTS_TRUSTED_PROXY_CIDRS=127.0.0.1/32
# The browser checks send many views from one local address; the limiter itself
# is covered by the Go tests. Production keeps the default of 30.
export INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE=1000
export INSIGHTS_ARTICLES_FILE="$articles"
export INSIGHTS_SITE_PAGES_FILE="$PWD/../web/src/lib/insights/site-pages.json"
go build -o "${TMPDIR:-/tmp}/insights-collector-local" . && "${TMPDIR:-/tmp}/insights-collector-local"
