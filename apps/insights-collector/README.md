# Insights collector

Counts views of the website's public pages as daily totals and serves an
internal report to `/admin/insights`. Design and privacy rules:
`apps/web/docs/site-insights-design.md`.

**It runs but counts nothing.** The Deployment has one replica and no
activation date, and the website flag `INSIGHTS_BEACON_ENABLED` is `"false"`.
The collector starts, answers probes and the report, and drops every view.
Nothing is counted until the activation steps below are done in reviewed
changes.

| Port | Path | Who may call it |
| --- | --- | --- |
| 8080 | `POST /beacon/v1/view` | Browsers, through the `clean-dev-insights-beacon` Ingress (exact path) |
| 8080 | `GET /healthz` | Kubelet probes (no database check) |
| 8081 | `GET /internal/v1/report?range=7\|30\|90` | The website's server, with `Authorization: Bearer <report token>` |

## Configuration

| Variable | Meaning |
| --- | --- |
| `INSIGHTS_INGEST_DATABASE_URL` | Connection for role `site_insights_ingest` (required) |
| `INSIGHTS_REPORT_DATABASE_URL` | Connection for role `site_insights_report` (required) |
| `INSIGHTS_REPORT_TOKEN` | Shared with the website, at least 32 characters (required) |
| `INSIGHTS_COLLECTION_STARTS_ON` | Activation date, `YYYY-MM-DD`, Europe/Berlin. Empty: nothing is counted and the report says collection has not started |
| `INSIGHTS_TRUSTED_PROXY_CIDRS` | Networks whose `X-Real-IP` header is believed (the ingress controller pods). Empty: the header is ignored |
| `INSIGHTS_CLIENT_IP_HEADER` | Defaults to `X-Real-IP` |
| `INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE` | Counted views per client address and minute, 1 to 1000. Defaults to 30 (see "Client addresses") |
| `INSIGHTS_ALLOWED_ORIGINS` | Defaults to `https://clean.dev,https://www.clean.dev` |
| `INSIGHTS_SITE_PAGES_FILE` | Static part of the page catalog. Defaults to `/etc/insights/site-pages.json`, copied into the image from `apps/web/src/lib/insights/site-pages.json` |
| `INSIGHTS_ARTICLES_FILE` | Article part of the page catalog, one slug per line, counted as `/blog/<slug>`. Defaults to `/etc/insights/articles.txt`, which the image builds from `apps/web/content/posts` |
| `INSIGHTS_INGEST_ADDR`, `INSIGHTS_REPORT_ADDR` | Default `:8080`, `:8081` |

### Page catalog

Only pages in the catalog are counted; any other page ID is refused with 400.
The website and the collector image read the same sources:

- A new **article** needs nothing extra: the next deploy adds `/blog/<slug>`.
- A new **static page** needs one line in
  `apps/web/src/lib/insights/site-pages.json` (its path and dashboard label).
  `apps/web/src/lib/insights/pages.test.ts` fails until every app route with a
  `page.tsx` is either listed there or deliberately excluded (admin pages,
  personal review links).
- Both images must come from the same commit, which the deploy workflow
  ensures. A page the collector does not know yet is dropped, not miscounted.

The website reads `INSIGHTS_BEACON_ENABLED` (production only, exactly `"true"`),
`INSIGHTS_REPORT_URL` and `INSIGHTS_REPORT_TOKEN`. All three are server-side.

### Client addresses

The collector rate-limits by client address in memory only: 30 views per
minute per address by default (IPv6 by /64), cleared every minute, at most 10,000
addresses, plus 50 writes per second overall. Behind the ingress, the TCP peer
is the ingress controller. The `X-Real-IP` header is believed only when the
peer is inside `INSIGHTS_TRUSTED_PROXY_CIDRS`. Otherwise every reader shares
one key, and the per-client limit acts as a second global one. This is safe,
but popular days could drop views. What `X-Real-IP` contains depends on the
ingress controller and any load balancer in front of it (proxy protocol,
`use-forwarded-headers`). Verify it before you set the CIDRs.

In production the `X-Real-IP` the ingress sends is a Cilium node address, not
the visitor's, so trusting it would not limit per visitor.
`INSIGHTS_TRUSTED_PROXY_CIDRS` is therefore empty on purpose. The limit then
applies per ingress controller pod (two replicas at the time of writing): at
most 30 counted views per minute through each, plus the global 50 per second.
This is deliberately conservative. Because all visitors behind one ingress
pod share its limit, busy or abusive traffic can make the totals undercount.
Raising it is a collector setting
(`INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE`), not a reason to change the shared
ingress configuration.

## Local development

Go comes from `go.mod` (for example `mise exec go@1.26.12 -- go …`). Run
long-lived processes in visible terminals, not in the background.

```bash
# Unit tests (no database needed)
cd apps/insights-collector && go test ./...

# Disposable PostgreSQL. The integration tests refuse any server that is not
# on loopback with this cluster_name. Never point them at a shared database.
docker run --rm --name insights-disposable-pg -p 127.0.0.1:55432:5432 \
  -e POSTGRES_PASSWORD=disposable postgres:17-alpine -c cluster_name=insights-disposable

INSIGHTS_TEST_DATABASE_URL='postgres://postgres:disposable@127.0.0.1:55432/postgres?sslmode=disable' \
  go test -count=1 ./...

# Manifest check, as in CI (kubectl ≥ 1.27 or kustomize, plus yq v4)
kubectl kustomize k8s > /tmp/k8s.yaml && scripts/check-insights-manifests.sh /tmp/k8s.yaml
```

### Whole local path (browser → proxy → collector → PostgreSQL → dashboard)

`dev/` holds a stand-in for the ingress: nginx on `127.0.0.1:8088` that sends
`/beacon/v1/view` to the collector and everything else to a production build
of the website.

1. Start the disposable PostgreSQL above and apply the schema with local
   passwords:
   ```bash
   docker exec -i insights-disposable-pg psql -U postgres -d postgres -v ON_ERROR_STOP=1 < apps/insights-collector/schema.sql
   docker exec insights-disposable-pg psql -U postgres -c "ALTER ROLE site_insights_ingest PASSWORD 'disposable-ingest'" \
     -c "ALTER ROLE site_insights_report PASSWORD 'disposable-report'"
   ```
2. Start the collector (`dev/run-collector.sh`), the proxy (`dev/run-proxy.sh`)
   and the website (`dev/run-web.sh`, which builds and runs `next start` with
   collection enabled and dummy auth values).
3. Open <http://127.0.0.1:8088/> and a few pages, then
   <http://127.0.0.1:3100/admin/insights> as a GitHub admin. Or run the browser
   checks, which mint a local admin session from the local `AUTH_SECRET` and
   refuse any non-loopback URL:
   ```bash
   cd apps/web && INSIGHTS_E2E=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:8088 \
     pnpm exec playwright test e2e/site-insights.spec.ts --workers=1
   ```

## Provisioning (operator, not automated)

Done once, before activation, by someone authorized to change the production
database. Nothing in CI or Argo CD runs these steps.

1. Apply the schema in the existing database as the PostgreSQL superuser. It
   creates the `site_insights` schema, its table and the
   `site_insights_owner`, `site_insights_ingest` and `site_insights_report`
   roles. It is idempotent and never drops anything.
   ```bash
   kubectl -n clean-dev exec -i clean-dev-pg-1 -- psql -U postgres -d cleandev -v ON_ERROR_STOP=1 < apps/insights-collector/schema.sql
   ```
2. Set the two passwords interactively (`\password site_insights_ingest`,
   `\password site_insights_report`) so they stay out of files and history.
3. Create a SealedSecret named `insights-collector` in `clean-dev` with
   `ingest-database-url`, `report-database-url` (host
   `clean-dev-pg-rw.clean-dev.svc:5432`, database `cleandev`,
   `sslmode=require`) and `report-token` (32+ random characters). Add it to
   `k8s/kustomization.yaml`. The website reads `report-token` from the same
   Secret, and that reference is optional, so the site runs without it.

## Running before activation

The collector runs at one replica with `INSIGHTS_COLLECTION_STARTS_ON` and
`INSIGHTS_TRUSTED_PROXY_CIDRS` empty and the beacon flag `"false"`, so the
image pull, probes, database access, retention and the private report can be
verified before anything is counted. Public `POST /beacon/v1/view` is
reachable and answers a valid view with 204, but stores nothing.

**Ordering.** Collector pods carry `app: clean-dev` too, so a selector of
`app: clean-dev` alone would select them as well. The collector declares no
`http` port, which the website Service targets, so that overlap is not known
to route website traffic to it. The website Service `clean-dev` still selects
`component: web` to keep the two separate for good. It is in Argo CD sync
wave -1 and the collector Deployment in wave 1, so Argo CD narrows the
selector before it creates collector pods. `scripts/check-insights-manifests.sh`
fails CI if the collector has replicas while the Service does not select
`component: web` or does not sync in an earlier wave.

**Preconditions, before merging the change that starts the collector:**

- Every live pod the `clean-dev` Service selects already carries
  `component: web`, so narrowing the selector drops no website endpoint.
- The `insights-collector` Secret exists in `clean-dev` and its SealedSecret
  is synced; without it the pod cannot start.

**Check after it syncs:** website endpoints are web pods only; the collector
is Ready; the report answers with the token and refuses a missing or wrong
token and calls from unrelated pods; `site_insights.daily_views` gets no rows;
logs show no request data or credentials. Record the results in step 2 of
Activation.

## Activation

Each step is a reviewed change.

1. **Run the collector before activation** (section above).
2. **Confirm the open facts.** Each item answers one of the `[activation: …]`
   placeholders in `privacy.siteStats.*` (English and German):
   - Legal basis, including whether TDDDG § 25 applies to the browser-side
     classification. "Cookieless" is not an automatic exemption.
   - Hosting provider, location and processors for the collector and its
     database.
   - What the ingress records for `/beacon/v1/view`. Observed 2026-12-11:
     access logging for the beacon Ingress is off. Promtail ships the ingress
     controller pod logs to the cluster's own Loki, which has no retention
     period configured. Still open: any load balancer, WAF or external
     CrowdSec and other security telemetry, with their retention.
   - Backup retention for the `cleandev` database. Observed 2026-12-11: no
     CloudNativePG or other Kubernetes-managed backups were found. Still open:
     backups on the hosting provider's side.
   - Request and error telemetry: the collector logs only error classes and
     hourly totals. Still open: what else records requests or errors, and
     what the notice discloses about it.
   - `X-Real-IP`: observed to be a Cilium node address, so
     `INSIGHTS_TRUSTED_PROXY_CIDRS` stays empty (see "Client addresses").
   - Checked by running the collector before activation, results to record
     here:
     - Internal isolation: the cluster enforces NetworkPolicy, the ingress
       controller runs in the namespace labelled
       `kubernetes.io/metadata.name: ingress-nginx`, and port 8081 is
       unreachable from outside and from other pods.
     - Image pull: the manifests have no `imagePullSecrets`. The
       `clean-dev-insights-collector` package on GHCR must be pullable by the
       cluster (public like the website image, or a pull secret added), or
       the pod cannot start.
     - Probes under the NetworkPolicy: port 8080 admits only the ingress
       namespace. Kubelet probes come from the node, which most CNIs allow,
       but not all. Confirm with the policy enforced that the pod becomes
       Ready and stays Ready.
   - Objections by email: the totals cannot be linked to a person, so there
     is nothing to find or delete for one reader. Agree in the legal review
     how such a request is answered (for example, explaining this and
     pointing to Global Privacy Control), and who answers it.
   - Notice lifecycle: the privacy section is shown only while
     `INSIGHTS_BEACON_ENABLED` is `"true"`, but totals remain for up to 90
     days after counting stops. Decide in the legal review how long the
     notice must stay after a rollback. Hiding it earlier needs that decision,
     and keeping it longer needs a code change.
3. **Turn it on**, in one change:
   - Replace every `[activation: …]` / `[Aktivierung: …]` placeholder with the
     confirmed facts, and update the privacy page's "Updated" date.
   - Collector: `INSIGHTS_COLLECTION_STARTS_ON` set to the activation day.
     `INSIGHTS_TRUSTED_PROXY_CIDRS` stays empty unless step 2 changes.
   - Website: `INSIGHTS_BEACON_ENABLED: "true"`. A test fails while any
     placeholder remains.

## Verification after activation

- `/privacy` shows "Website statistics" with no placeholders.
- Open the homepage and one other page in a private window: the collector's hourly
  `ingest summary` shows `accepted` above 0, and `/admin/insights` shows both
  views today. With Global Privacy Control on, or signed in as admin, the count
  does not change.
- `curl https://clean.dev/internal/v1/report?range=7` and
  `curl https://clean.dev/beacon/v1/view` (GET) do not reach the report: 404
  and 405.
- Ingress logs contain no `/beacon/v1/view` lines.
- A working report does not prove that counting works. Check `accepted` in the
  summary and the "latest recorded view" on the dashboard.

## Rollback (non-destructive)

No step here deletes data or changes the schema.

- **Stop the beacon:** set `INSIGHTS_BEACON_ENABLED: "false"`. Pages rendered
  from then on send no views. Pages already open in a browser and direct POSTs
  to `/beacon/v1/view` are still counted for as long as the collector has a
  start date. The flag also hides the privacy section (see "Notice lifecycle"
  under Activation).
- **Stop counting:** set `INSIGHTS_COLLECTION_STARTS_ON` to `""`. The changed
  Deployment restarts the collector, which then accepts no views. Hourly
  retention keeps running, so the remaining totals expire within 90 days. The
  dashboard then says collection has not started and shows none of the
  retained totals. Note the original activation date before clearing it, and
  set the same date again if collection restarts, so the retained totals
  reappear. The paused days then show as zeros although nothing was counted:
  record the pause dates alongside the change.
- **Stop the collector:** set `replicas: 0`, and change nothing else. Reading
  the website is unaffected. Retention also stops, so do this only while
  `site_insights.daily_views` has no rows (collection never activated). Once
  totals exist, stop counting instead and keep the collector running, so
  retention keeps deleting them. If it must stop anyway, remove anything older
  than 90 days yourself by running the retention statement as
  `site_insights_ingest`, and repeat it daily until the last counted day has
  expired:
  `DELETE FROM site_insights.daily_views WHERE day < (now() AT TIME ZONE 'Europe/Berlin')::date - 89;`
- **Keep the website Service selector** (`component: web`, sync wave -1) in
  every rollback, and stop the collector only by scaling it down. Never
  revert the change that started the collector as a whole: that would widen
  the selector again in the same sync that stops the collector, so it would
  select collector pods until they are gone.
- Dropping the schema, the roles or the data in any other way is a separate,
  explicitly authorized destructive action, not part of rollback.
