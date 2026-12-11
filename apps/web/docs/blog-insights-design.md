# Blog insights design

Status: accepted by Martin on 11 Dec 2026 (rendered layout, and "Within
clean.dev" kept as its own source category). Implemented for #95 and shipped
**disabled**. Operating, activation and rollback steps are in
`apps/insights-collector/README.md`. The fixture stories are under
`Admin/Blog insights` in Storybook.

## Scope

Martin wants to know whether articles are read and roughly where readers come
from, without tracking people.

- Blog articles only. One admin page, `/admin/insights`.
- Ranges of 7, 30 and 90 days (default 30). Total recorded page views, a daily
  trend with a table alternative, views by article and broad referral
  categories.
- Shows when collection started and how fresh the data is. "Zero views
  recorded" and "report unavailable" are different states. A working report
  says nothing about whether the beacon, ingress or ingestion work, and the page
  never claims they do.
- Not in scope: unique visitors, sessions, geography, browser or device, reading
  time, live counts, conversions, other pages, exports, alerts.

## Experience

The page answers one question: "Is anyone reading, and from where?" It should
read as a short report, not as an analytics product. It uses the site shell
and `public-design` primitives, with no new visual language.

Order: heading and range switch, one headline number with the caveat "Views,
not people", the daily trend, views by article, sources, then a status line
(collecting since, latest recorded view, report time, Europe/Berlin days).

| State | What the page shows |
| --- | --- |
| Data | Numbers, trend, articles, sources. Today's bar is marked as partial. |
| Range starts before collection | Days before the start are drawn as "not collected", not as zero. A note gives the start date. |
| Collecting, no views in range | Zero total. The copy says no views were recorded and that the page cannot tell quiet traffic from views not reaching the counter. Articles are listed with 0. Status line is still shown. |
| Not started | Report answers, but no collection start date is configured. Says counting is not switched on. |
| Quiet for 3+ days | Notice: no view recorded since a date. Could be quiet traffic or broken collection. |
| Unavailable | Collector did not answer in time or returned an error. No numbers, never zeros. States that reading the blog is not affected. Offers a reload. |
| Not an admin | `notFound()`. The page does not reveal that it exists. |

Range switching uses links (`?range=7`), rendered on the server. The trend
chart is an image with a text summary. "Daily numbers" opens a table with every
day, including not-collected days. Referral categories always show all five
rows, including zeros, so ranges can be compared.

Entry point: an "Insights" link in the footer next to "Log out", rendered only
for the admin role. No backoffice shell returns.

## Architecture

```text
article page ── POST /beacon/v1/view (same origin) ──▶ ingress ──▶ Go collector :8080 ──▶ PostgreSQL
/admin/insights (server) ── GET /internal/v1/report ──▶ collector :8081 (cluster-only) ──▶ PostgreSQL
```

- `apps/insights-collector`: a small Go service with its own image and
  Deployment, and two Services: `clean-dev-insights-ingest`, the only target of
  the beacon Ingress, and `clean-dev-insights-report`, which no Ingress
  references. A NetworkPolicy admits ingestion only from the ingress namespace
  and the report port only from website pods. The collector is independent of
  Next.js: if it is down, articles render normally.
- Existing CloudNativePG cluster, a new `blog_insights` schema. Only the
  collector receives database credentials. The web app receives a report URL and
  a report token, both server-only. No SQLite, Redis, broker, volume or new
  database server.
- Two runtime roles: `blog_insights_ingest` (insert, update and retention
  delete on the counter table) and `blog_insights_report` (select). A separate
  owner role owns the schema. An operator applies `schema.sql`; the collector
  runs no DDL and there is no migration framework.

### Beacon (browser to collector)

- One `fetch` per article view, after hydration: `POST /beacon/v1/view`,
  `keepalive: true`, `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`.
  The result is ignored. No retry, polling, cookie or storage.
- Body: `{"a":"<article slug>","r":"<category>"}`. The server sets the date.
- Categories are classified in the browser, and only the category leaves it:
  - `direct`: no or unreadable referrer ("Direct / unknown"). RSS readers and
    apps usually land here.
  - `internal`: arrived from another clean.dev page.
  - `search`: a fixed list of search engine hosts.
  - `social`: a fixed list, for example LinkedIn, `lnkd.in`, X, `t.co`,
    Bluesky.
  - `other`: any other website.
- SPA semantics: `document.referrer` describes how the document was entered,
  not how the reader reached the article. A small client route tracker in the
  root layout keeps two values in module memory: the pathname the document
  was entered on, and whether any client navigation has happened since. It
  sends nothing itself. When an article mounts:
  - If the article is the document's entry page and no navigation has
    happened, classify `document.referrer`.
  - Otherwise, count it as `internal`. Landing on the homepage from search and
    then opening an article counts as `internal`, not `search`.

  The values hold no IDs and are never persisted or sent. They are lost on
  reload, and a reload of an article classifies `document.referrer` again.
  Back and forward navigation that mounts an article again counts again, as
  `internal`. A bfcache restore does not count. A prerendered page waits for
  activation.
- Not sent: when `navigator.doNotTrack === '1'` or
  `navigator.globalPrivacyControl === true`; for a signed-in admin (the server
  does not render the beacon); outside production, or when the
  `INSIGHTS_BEACON_ENABLED` server flag is off; on any page except
  `/blog/[slug]`. The collector also drops requests that carry `DNT: 1` or
  `Sec-GPC: 1`.
- Admin suppression depends on article HTML being rendered per request, which it
  is today. If article pages become shared-cacheable, this has to be designed
  again.

### Storage

```sql
blog_insights.daily_views(day date, article_id text, referral text, views int,
                          primary key (day, article_id, referral))
```

The collection start is the activation date, not the first recorded view. It
is collector configuration, `INSIGHTS_COLLECTION_STARTS_ON` (a Europe/Berlin
date). It is set in the same release that turns on `INSIGHTS_BEACON_ENABLED`,
so days from that date with no row are honest zeros, and earlier days are
reported as not collected. Without the value, the report says collection has
not started and the collector accepts no views. A paused collection keeps its
original start date when it resumes, so retained totals stay visible. The
paused days then show as zeros, and the pause is recorded with the change
(rollback steps in `apps/insights-collector/README.md`).

Each accepted view is one upsert, `views = views + 1`. The day is the
Europe/Berlin calendar day. There are no event rows, timestamps finer than a
day, IPs, user agents or URLs. Every hour, and at startup, the collector
deletes rows older than the 90-day window. Reports only read inside the window,
so they stay consistent between deletion runs.

### Report (collector to Next.js)

`GET /internal/v1/report?range=30` on the cluster-only port, with a bearer
token. It returns the range dates, `collection_started_on` (the configured
start date, or null), a zero-filled
`daily` series, totals by article and by category, and `latest_view_day`.
The loader (`src/lib/insights/report.ts`) checks the admin session itself
before it contacts the collector. It fetches with `cache: 'no-store'` and a 2 s
timeout, and validates the answer against a schema. The page maps slugs to
titles from `getAllPosts()`, adds unviewed articles with 0, and labels slugs
that no longer exist as removed. Neither the token nor the raw response
reaches the client. Without `INSIGHTS_REPORT_URL` and `INSIGHTS_REPORT_TOKEN`,
the page says the deployment has no report service.

## Operational limits

- Request body of 256 bytes or less. JSON content type. `Origin` must be
  `https://clean.dev` or `https://www.clean.dev`, and a missing `Origin` is
  rejected. Because the beacon is sent without a referrer, Firefox and Safari
  send `Origin: null`. That is accepted only together with
  `Sec-Fetch-Site: same-origin`, which pages cannot set. Browsers too old to
  send it are not counted.
- `article_id` must be in the allowlist built into the collector image from
  `apps/web/content/posts` (at most 200 slugs). `referral` must be one of the
  five categories, which a database CHECK enforces too. The table therefore
  holds at most articles × 5 × 90 rows.
- Rate limit: per client address (IPv6 by /64), 30 views per minute in a fixed
  window. The address map is capped at 10,000 entries, cleared every minute and
  never logged or persisted. A global ceiling allows 50 writes per second. This
  limits accidental inflation but does not stop a determined forger. Counts are
  indicative.
- Client address: the `X-Real-IP` header is believed only from
  `INSIGHTS_TRUSTED_PROXY_CIDRS`. Without that setting, every request shares the
  ingress address, and the per-client limit acts as a second global one.
- Server timeouts are 2 s for headers and reads and 3 s for writes. Statement
  timeouts are 500 ms for counting and 2 s for reports, and the ingress caps
  bodies at 1 KB. On a database error the view is dropped and only the error
  class is logged, at most once a minute.
- The collector writes no per-request log lines, and net/http's own messages,
  which can contain client addresses, are withheld. An hourly summary logs only
  accepted, dropped, rejected and failed totals.
- Accepted views and silent drops (signals, rate limit) both get 204, and
  malformed requests get 4xx. The client ignores all responses.

## Privacy invariants

- No analytics cookies, local or session storage, identifiers, fingerprinting,
  IP hashes, full URLs, query strings, fragments, form content or review tokens.
- An IP address still reaches the ingress and the collector process. The design
  does not claim that no personal data is processed. It claims that analytics
  storage holds only daily counts.
- Reporting is never exposed on public ingress, and the report token never
  reaches the browser.

## Gates

Validation: Go unit tests for the handlers and limiter; integration tests
against a disposable local PostgreSQL (atomic counting, retention, role
privileges, beacon to report); web tests for referrer classification, entry
versus in-app counting, DNT/GPC, authorization of the page and the loader,
report states, and the conditional privacy section. A manifest check keeps the
website and collector Services from selecting each other's pods. Commands are
in `apps/insights-collector/README.md`.

Activation and rollback: see `apps/insights-collector/README.md`. Activation
waits on these facts: the legal basis (GDPR Art. 6, and whether TDDDG § 25
applies to the browser-side classification), hosting and processors, what the
ingress logs for the beacon path, error telemetry, backup retention, and
internal report isolation. "Cookieless" is not treated as an automatic
exemption. The English and German notice (`privacy.blogStats.*`) ships with
`[activation: …]` placeholders for exactly those facts. A test fails if
`k8s/deployment.yaml` enables collection while any placeholder remains, and
the section is rendered only while collection is enabled.
