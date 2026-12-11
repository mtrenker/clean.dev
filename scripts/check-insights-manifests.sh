#!/usr/bin/env bash
# Checks the rendered manifests (kustomize build k8s) so the website and the
# insights collector never route to each other's pods.
# Usage: scripts/check-insights-manifests.sh <rendered.yaml>   (needs yq v4)
set -euo pipefail
rendered=${1:?rendered manifest path}
fail() { echo "insights manifest check: $*" >&2; exit 1; }
q() { yq e -N "$1" "$rendered"; }

collector_replicas=$(q 'select(.kind=="Deployment" and .metadata.name=="clean-dev-insights-collector") | .spec.replicas')
web_selector=$(q 'select(.kind=="Service" and .metadata.name=="clean-dev") | .spec.selector.component')
web_pod_component=$(q 'select(.kind=="Deployment" and .metadata.name=="clean-dev") | .spec.template.metadata.labels.component')

[ "$web_pod_component" = web ] || fail "website pods must carry component: web"
# Until the web Service selects component: web, it would also select collector pods.
if [ "$collector_replicas" != 0 ] && [ "$web_selector" != web ]; then
  fail "collector has $collector_replicas replicas but Service clean-dev does not select component: web yet"
fi
# Argo CD must narrow that selector before it starts collector pods.
wave='.metadata.annotations["argocd.argoproj.io/sync-wave"] // "0"'
web_wave=$(q "select(.kind==\"Service\" and .metadata.name==\"clean-dev\") | $wave")
collector_wave=$(q "select(.kind==\"Deployment\" and .metadata.name==\"clean-dev-insights-collector\") | $wave")
if [ "$collector_replicas" != 0 ] && ! [ "$web_wave" -lt "$collector_wave" ] 2>/dev/null; then
  fail "Service clean-dev (sync wave $web_wave) must sync before the collector Deployment (sync wave $collector_wave)"
fi
for svc in clean-dev-insights-ingest clean-dev-insights-report; do
  [ "$(q "select(.kind==\"Service\" and .metadata.name==\"$svc\") | .spec.selector.component")" = insights-collector ] \
    || fail "$svc must select component: insights-collector"
done

routes=$(q 'select(.kind=="Ingress") | .metadata.name as $i | .spec.rules[].http.paths[] | $i + " " + .path + " " + .pathType + " " + .backend.service.name')
echo "$routes" | grep -q 'clean-dev-insights-report' && fail "no Ingress may expose the internal report"
echo "$routes" | awk '$4=="clean-dev-insights-ingest" && !($1=="clean-dev-insights-beacon" && $2=="/beacon/v1/view" && $3=="Exact") {bad=1} END {exit bad}' \
  || fail "the collector may only be reached through the exact beacon path"
echo "$routes" | awk '$1=="clean-dev-insights-beacon" && $4!="clean-dev-insights-ingest" {bad=1} END {exit bad}' \
  || fail "the beacon Ingress may only point at the ingest Service"

[ "$(q 'select(.kind=="Ingress" and .metadata.name=="clean-dev-insights-beacon") | .metadata.annotations["nginx.ingress.kubernetes.io/enable-access-log"]')" = false ] \
  || fail "beacon access logging must stay off"

echo "insights manifest check passed (collector replicas: $collector_replicas)"
