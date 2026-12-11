# Blog insights design

Status: accepted by Martin on 11 Dec 2026 (rendered layout, and "Within
clean.dev" kept as its own source category). Issue #95 carries the approved
scope. The fixture stories (`Prototypes/Blog insights`) were the checkpoint
preview.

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

- `apps/insights-collector`: a small Go service with its own image, Deployment
  and Service. It is independent of Next.js: if it is down, articles render
  normally.
- Existing CloudNativePG cluster, a new `blog_insights` schema. Only the
  collector receives database credentials. The web app receives a report URL and
  a report token, both server-only. No SQLite, Redis, broker, volume or new
  database server.
- Two runtime roles: `blog_insights_ingest` (insert, update and retention
  delete on the counter table) and `blog_insights_report` (select). A separate
  owner role runs migrations and is not used at runtime.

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
not started and the collector accepts no views. If collection is later paused,
those days would show as zeros. The pause is recorded in the deployment
history, and the start date is moved if the gap matters.

Each accepted view is one upsert, `views = views + 1`. The day is the
Europe/Berlin calendar day. There are no event rows, timestamps finer than a
day, IPs, user agents or URLs. Once a day the collector deletes rows older than
90 days.

### Report (collector to Next.js)

`GET /internal/v1/report?range=30` on the cluster-only port, with a bearer
token. It returns the range dates, `collection_started_on` (the configured
start date, or null), a zero-filled
`daily` series, totals by article and by category, and `latest_view_day`.
Next.js fetches it with `cache: 'no-store'` and a 2 s timeout in a
`server-only` module. It maps slugs to titles from `getAllPosts()`, adds
unviewed articles with 0, and labels slugs that no longer exist as removed. It
never forwards the token or raw response to the client.

## Proposed operational limits

- Request body of 256 bytes or less. JSON content type. `Origin` must be
  `https://clean.dev` or `https://www.clean.dev`, and a missing `Origin` is
  rejected.
- `article_id` must appear in the collector's configured allowlist (at most 200
  slugs, updated in the same change that publishes an article). `referral` must
  be one of the five categories. Anything else is dropped. The table therefore
  holds at most articles × 5 × 90 rows.
- Rate limit: an in-memory token bucket per client address, about 30 views per
  minute. The map is capped at 10,000 entries, evicts old ones, and is never
  logged or persisted. There is also a global ceiling of about 50 writes per
  second. This limits accidental inflation but does not stop a determined
  forger. Counts are indicative.
- Server timeouts of 2 s for reads and writes, and a 500 ms statement timeout.
  On a database error the view is dropped, and only an error counter is
  incremented.
- The collector writes no per-request log lines. Errors are logged without IP,
  user agent, body or headers.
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

Validation, before review:

- Go tests for the allowlist, origin, body size, categories, DNT/GPC drops and
  rate limiting, plus an integration test against a throwaway local Postgres
  container. No shared or production database is used for tests.
- Web tests: a non-admin gets a 404 on `/admin/insights` and an admin gets the
  page; report mapping covers zero, removed and unavailable cases; the beacon is
  suppressed for admin, DNT, GPC and outside production.
- An e2e test checks that an article view sends exactly one request with no
  cookie and with exactly the expected body.

Activation, all required before `INSIGHTS_BEACON_ENABLED=true` and
`INSIGHTS_COLLECTION_STARTS_ON` are set:

- The legal basis is confirmed by Martin, with advice if needed. This covers
  GDPR Art. 6 and whether TDDDG §25 applies to the browser-side
  classification. "Cookieless" is not treated as an automatic exemption.
- The hosting and processor facts on the privacy page are verified. The current
  provider name is a placeholder message key.
- Ingress access logs for `/beacon` are audited: what is logged and how long it
  is kept. The beacon path is excluded from access logs, or that logging is
  disclosed.
- Error telemetry is audited so that no request data leaves the cluster.
- Backups are audited: does the CNPG backup include `blog_insights`, and how
  long is it kept? Disclose that retention.
- The NetworkPolicy, or an equivalent control, that keeps port 8081 cluster-only
  is verified. The database roles are created and checked for least privilege.
- The English and German privacy text ships in the same release as the flag
  flip, and not earlier.

Rollback:

- Turn the flag off and the beacon stops on the next render. Scaling the
  collector to zero also stops collection. Reading is unaffected either way.
- Data removal: `drop schema blog_insights cascade`, then revoke the two roles.
  Copies in backups expire with the audited backup retention.

## Privacy text draft (not live)

Bracketed items must be verified before activation.

**EN: Blog reading statistics.** When you open an article, your browser sends
one request to our own counting service. It contains only which article was
opened and a broad source category (direct or unknown, this site, search,
social network, other website). The service adds one to a daily total for that
article and category. We do not set cookies, store anything on your device,
create identifiers or store your IP address, full referring address or browser
details with these totals. Your IP address is necessarily processed in transit
by our servers [hosting provider and location to be confirmed], held briefly in
the counting service's memory to limit abuse, and may appear in security logs
kept for [retention]. Daily totals are deleted after 90 days.
Database backups may keep them for up to [backup retention] longer. If your
browser sends Do Not Track or Global Privacy Control, no request is sent. You
can object at any time via [contact]. Purpose: understanding which articles are
read. Legal basis: [to be confirmed].

**DE: Statistik zu Blogartikeln.** Wenn Sie einen Artikel öffnen, sendet Ihr
Browser eine Anfrage an unseren eigenen Zähldienst. Sie enthält nur den
geöffneten Artikel und eine grobe Herkunftskategorie (direkt oder unbekannt,
diese Website, Suchmaschine, soziales Netzwerk, andere Website). Der Dienst
erhöht die Tagessumme für diesen Artikel und diese Kategorie um eins. Wir setzen
keine Cookies, speichern nichts auf Ihrem Gerät, bilden keine Kennungen und
speichern weder Ihre IP-Adresse noch die vollständige verweisende Adresse oder
Browserdaten zu diesen Summen. Ihre IP-Adresse wird bei der Übertragung
zwangsläufig von unseren Servern verarbeitet [Hoster und Standort zu bestätigen],
zur Missbrauchsbegrenzung kurz im Arbeitsspeicher des Zähldienstes gehalten und
kann in Sicherheitsprotokollen erscheinen, die [Speicherdauer] aufbewahrt werden. Tagessummen werden nach 90 Tagen gelöscht. In Datenbanksicherungen
können sie bis zu [Sicherungsdauer] länger erhalten bleiben. Sendet Ihr Browser
Do Not Track oder Global Privacy Control, wird keine Anfrage gesendet.
Widerspruch jederzeit über [Kontakt]. Zweck: verstehen, welche Artikel gelesen
werden. Rechtsgrundlage: [zu bestätigen].
