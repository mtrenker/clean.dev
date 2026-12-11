# Site insights design

Status: the dashboard layout, and "Within clean.dev" as its own source
category, were accepted by Martin on 11 Dec 2026 for blog articles. On the same
day Martin widened the scope to the whole public website ("the analytics should
be for the whole page"); the composition stays, with "Site insights" and "By
page". Implemented for #95 and shipped **disabled**. Operating, activation and
rollback steps are in `apps/insights-collector/README.md`. The fixture stories
are under `Admin/Site insights` in Storybook.

## Scope

Martin wants to know which public pages are read and roughly where readers
come from, without tracking people.

- Every public page in the page catalog (below). One admin page,
  `/admin/insights`.
- Ranges of 7, 30 and 90 days (default 30). Total recorded page views, a daily
  trend with a table alternative, views by page and broad referral categories.
- Shows when collection started and how fresh the data is. "Zero views
  recorded" and "report unavailable" are different states. A working report
  says nothing about whether the beacon, ingress or ingestion work, and the page
  never claims they do.
- Not in scope: unique visitors, sessions, geography, browser or device, reading
  time or scroll depth, clicks, form or conversion events, live counts, filters,
  exports, alerts.

## Page catalog

A page is counted only if its ID is in the catalog. The ID is the page's
canonical path, so it is readable by operators and links straight to the page.

- Static pages: `apps/web/src/lib/insights/site-pages.json`, one entry per page
  with its ID and the English label the dashboard shows:
  `/`, `/work`, `/work/ai-assisted-engineering`, `/contact`, `/blog`,
  `/imprint`, `/privacy`, `/workflow-simulator`, `/docs-editor`. The last
  three of these routes are unindexed but public. `noindex` is not a privacy
  or authorization boundary, so they are counted.
- Articles: `/blog/<slug>` for every file in `apps/web/content/posts`, labelled
  with the article title. Publishing an article adds it; nothing else to edit.
- Not pages, never counted: `/admin` and below, `/api` and auth endpoints,
  `/reviews/<token>`, `/work/dossier` (a download), RSS, share images and other
  assets, unknown paths and 404s.

The web app reads the same JSON file and the posts directory. The collector
image copies the JSON and a slug list generated from the posts directory, and
accepts nothing else. A web test fails when an app route with a `page.tsx` is
neither in the catalog nor on the explicit exclusion list, so a new page cannot
be forgotten silently. Adding a static page means adding one JSON line; the
collector image is rebuilt with the next deploy.

## Experience

The page answers one question: "Is anyone reading, and from where?" It should
read as a short report, not as an analytics product. It uses the site shell
and `public-design` primitives, with no new visual language.

Order: heading ("Site insights") and range switch, one headline number with the
caveat "Views, not people", the daily trend, views by page, sources, then a
status line (collecting since, latest recorded view, report time,
Europe/Berlin days).

| State | What the page shows |
| --- | --- |
| Data | Numbers, trend, pages, sources. Today's bar is marked as partial. |
| Range starts before collection | Days before the start are drawn as "not collected", not as zero. A note gives the start date. |
| Collecting, no views in range | Zero total. The copy says no views were recorded and that the page cannot tell quiet traffic from views not reaching the counter. Pages are listed with 0. Status line is still shown. |
| Not started | Report answers, but no collection start date is configured. Says counting is not switched on. |
| Quiet for 3+ days | Notice: no view recorded since a date. Could be quiet traffic or broken collection. |
| Unavailable | Collector did not answer in time or returned an error. No numbers, never zeros. States that reading the site is not affected. Offers a reload. |
| Not an admin | `notFound()`. The page does not reveal that it exists. |

"By page" lists every catalog page with its label linking to the page, most
viewed first, catalog order for ties. Pages that left the catalog but still
have counts in the range are labelled as removed, without a link. Range
switching uses links (`?range=7`), rendered on the server. The trend chart is
an image with a text summary. "Daily numbers" opens a table with every day,
including not-collected days. Referral categories always show all five rows,
including zeros, so ranges can be compared.

Entry point: an "Insights" link in the footer next to "Log out", rendered only
for the admin role. No backoffice shell returns.

## Architecture

```text
any public page ── POST /beacon/v1/view (same origin) ──▶ ingress ──▶ Go collector :8080 ──▶ PostgreSQL
/admin/insights (server) ── GET /internal/v1/report ──▶ collector :8081 (cluster-only) ──▶ PostgreSQL
```

- `apps/insights-collector`: a small Go service with its own image and
  Deployment, and two Services: `clean-dev-insights-ingest`, the only target of
  the beacon Ingress, and `clean-dev-insights-report`, which no Ingress
  references. A NetworkPolicy admits ingestion only from the ingress namespace
  and the report port only from website pods. The collector is independent of
  Next.js: if it is down, pages render normally.
- Existing CloudNativePG cluster, a new `site_insights` schema. Only the
  collector receives database credentials. The web app receives a report URL and
  a report token, both server-only. No SQLite, Redis, broker, volume or new
  database server.
- Two runtime roles: `site_insights_ingest` (insert, update and retention
  delete on the counter table) and `site_insights_report` (select). A separate
  owner role owns the schema. An operator applies `schema.sql`; the collector
  runs no DDL and there is no migration framework. Nothing has been
  provisioned yet, so the schema is changed in place until activation.

### Beacon (browser to collector)

- One `fetch` per page view, after hydration: `POST /beacon/v1/view`,
  `keepalive: true`, `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`.
  The result is ignored. No retry, polling, cookie or storage.
- Body: `{"p":"<page ID>","r":"<category>"}`. The page ID is taken from the
  catalog, never from the address bar: a pathname that is not exactly a
  catalog ID sends nothing. Queries, fragments, form, editor or simulator
  content, tokens and auth state are never read. The server sets the date.
- Categories are classified in the browser, and only the category leaves it:
  - `direct`: no or unreadable referrer ("Direct / unknown"). RSS readers and
    apps usually land here.
  - `internal`: arrived from another clean.dev page.
  - `search`: a fixed list of search engine hosts.
  - `social`: a fixed list, for example LinkedIn, `lnkd.in`, X, `t.co`,
    Bluesky.
  - `other`: any other website.
- One tracker in the root layout watches the pathname. Module memory holds
  only the last pathname seen in this document:
  - The first pathname of a document is its entry: classify
    `document.referrer`.
  - A later, different pathname is an in-app navigation (link or back and
    forward): `internal`. Landing on the homepage from search and then opening
    an article counts the homepage as `search` and the article as `internal`.
  - The same pathname again (query or hash change, `router.refresh()` after a
    language switch, theme change, re-render, React's development double
    effects) is not a new view. Prefetching renders nothing and counts
    nothing.

  Memory holds no IDs and is never persisted or sent. A reload is a new
  document and counts again from `document.referrer`. A bfcache restore does
  not count. A prerendered page waits for activation. A 404 or an unknown
  article is not in the catalog and counts nothing, but a navigation away from
  it still counts the next page as `internal`.
- Not sent: when `navigator.doNotTrack === '1'` or
  `navigator.globalPrivacyControl === true`; for a signed-in admin, on any
  page (the server does not render the tracker); outside production, or when
  the `INSIGHTS_BEACON_ENABLED` server flag is off. The collector also drops
  requests that carry `DNT: 1` or `Sec-GPC: 1`.
- Admin suppression depends on the root layout being rendered per request,
  which it is today (it reads the session and the locale cookie). If pages
  become shared-cacheable, this has to be designed again.

### Storage

```sql
site_insights.daily_views(day date, page_id text, referral text, views int,
                          primary key (day, page_id, referral))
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
day, IPs, user agents, queries or full URLs. Every hour, and at startup, the
collector deletes rows older than the 90-day window. Reports only read inside
the window, so they stay consistent between deletion runs.

### Report (collector to Next.js)

`GET /internal/v1/report?range=30` on the cluster-only port, with a bearer
token. It returns the range dates, `collection_started_on` (the configured
start date, or null), a zero-filled `daily` series, totals by page and by
category, and `latest_view_day`. The loader (`src/lib/insights/report.ts`)
checks the admin session itself before it contacts the collector. It fetches
with `cache: 'no-store'` and a 2 s timeout, and validates the answer against a
schema. The page maps IDs to labels from the catalog, adds unviewed pages with
0, and labels IDs that are no longer in the catalog as removed. Neither the
token nor the raw response reaches the client. Without `INSIGHTS_REPORT_URL`
and `INSIGHTS_REPORT_TOKEN`, the page says the deployment has no report
service.

## Operational limits

- Request body of 256 bytes or less. JSON content type. `Origin` must be
  `https://clean.dev` or `https://www.clean.dev`, and a missing `Origin` is
  rejected. Because the beacon is sent without a referrer, Firefox and Safari
  send `Origin: null`. That is accepted only together with
  `Sec-Fetch-Site: same-origin`, which pages cannot set. Browsers too old to
  send it are not counted.
- `page_id` must be in the catalog built into the collector image (at most 50
  static pages and 200 articles); a well-formed path that is not in it is
  rejected. A database CHECK limits the shape and length of page IDs.
  `referral` must be one of the five categories, which a CHECK enforces too.
  The table therefore holds at most pages × 5 × 90 rows.
- Rate limit: per client address (IPv6 by /64), 30 views per minute in a fixed
  window (`INSIGHTS_VIEWS_PER_CLIENT_PER_MINUTE`, 1 to 1000; only the local
  browser checks raise it). The address map is capped at 10,000 entries, cleared every minute and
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
- An IP address and the ordinary request headers still reach the ingress and
  the collector process. The design does not claim that no personal data is
  processed. It claims that analytics storage holds only daily counts per
  catalog page and category.
- Reporting is never exposed on public ingress, and the report token never
  reaches the browser.

## Gates

Validation: Go unit tests for the handlers, catalog and limiter; integration
tests against a disposable local PostgreSQL (atomic counting, retention, role
privileges, beacon to report); web tests for the catalog and route coverage,
referrer classification, entry versus in-app counting and duplicates, DNT/GPC,
authorization of the page and the loader, report states, and the conditional
privacy section; local browser checks through the whole path. A manifest check
keeps the website and collector Services from selecting each other's pods.
Commands are in `apps/insights-collector/README.md`.

Activation and rollback: see `apps/insights-collector/README.md`. Activation
waits on these facts: the legal basis (GDPR Art. 6, and whether TDDDG § 25
applies to the browser-side classification), hosting and processors, what the
ingress logs for the beacon path, error telemetry, backup retention, and
internal report isolation. "Cookieless" is not treated as an automatic
exemption. The English and German notice (`privacy.siteStats.*`) ships with
`[activation: …]` placeholders for exactly those facts. A test fails if
`k8s/deployment.yaml` enables collection while any placeholder remains, and
the section is rendered only while collection is enabled.
