#!/usr/bin/env bash
# Local only. Builds the website and runs `next start` on 127.0.0.1:3100 with
# collection enabled, pointed at the local collector. All values are dummies;
# no real credentials or services are used.
set -euo pipefail
cd "$(dirname "$0")/../../web"
export AUTH_SECRET=local-insights-e2e-secret-not-for-production-0000
export AUTH_TRUST_HOST=true
export AUTH_URL=http://127.0.0.1:8088
export GITHUB_ID=dummy GITHUB_SECRET=dummy LINKEDIN_CLIENT_ID=dummy LINKEDIN_CLIENT_SECRET=dummy
export ALLOWED_GITHUB_USERS=local-admin
export INSIGHTS_BEACON_ENABLED=true
export INSIGHTS_REPORT_URL=http://127.0.0.1:18081
export INSIGHTS_REPORT_TOKEN=local-report-token-not-a-secret-0000
export NEXT_TELEMETRY_DISABLED=1
pnpm build
exec pnpm exec next start --hostname 127.0.0.1 --port 3100
