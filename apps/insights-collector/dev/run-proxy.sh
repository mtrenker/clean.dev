#!/usr/bin/env bash
# Local only. Runs nginx on 127.0.0.1:8088 in the foreground.
set -euo pipefail
cd "$(dirname "$0")"
exec docker run --rm --name insights-local-proxy --network host \
  -v "$PWD/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:1.27-alpine
