# Article graphics and share cards

## Skyline revision (#162)

The Qwen4 article now compares three setups on two machines. Keep the original URL and publication
date. Mark the 14 December revision with `updated`. The Framework configuration names a Q6_K file,
but its origin is unverified.

- Use the median-total request and its own first-token wait for each task and setup. Show elapsed
  time on a common 0–18 s scale, or normalize each bar to show the fraction spent waiting.
- The chart ratios divide llama.cpp time by Basalt time **on the RTX 5090**. Do not use the
  Framework as the numerator. The desktop runs differ in weights and decoding settings.
- The cover asks how fast Qwen4 finds a one-line bug. The pixel towers sit beside the question,
  above the three repository timings. Match the article's precision: three decimals below a
  second, two otherwise. If the measurements change, recheck both the PNG and its alt text.
- Design each cover for its topic. Keep the Skyline wordmark and type, not a fixed layout.
  The root card is unchanged.

## Original two-setup design (historical)

Accepted on 11 December 2026. The Skyline revision above supersedes the earlier presentation and
attribution where they differ.
First use: `/blog/basalt-vs-framework-qwen4`. Extends section 7 and 10.6 of
[search-social-presentation-spec.md](search-social-presentation-spec.md); everything not named
here keeps that spec.

## Direction

The article is a first-person field note on a quick local run, written for a reader rather than as an
exchange with Martin. It describes what was tried, the differences that stand out and how they read,
and ends on an observation about this run. Martin's feedback of 11 December 2026: less like a
conversation, no next steps or implied follow-up post, no defensive language, but clear that this is not
an exhaustive comparison. So the scope is stated once in the opening paragraph (a few synthetic tasks on
two complete setups, not a controlled comparison), and the qualifications that matter (runs per task,
differing hardware and weights, failed checks, nothing executed) sit next to their data. There is no
limits checklist, no "next test" section and no drafting asides. One figure does the persuading, and
prose uses plain rounded numbers.

- Inherit the site: dark default and light theme tokens (`--site-*`), Source Sans body, mono uppercase
  labels, hairline rules, the article `Card`. No new tokens, fonts or chart library.
- Chromatic budget for figures: two series. llama.cpp on the Framework machine uses `--site-ink-sec`;
  Basalt on the RTX 5090 uses `--site-rust`. Row labels name every bar, so colour is never the only cue.
- Name hardware and engine together everywhere a figure or card can be screenshotted. "Framework"
  alone reads as software when shared.
- Anti-feeling: a vendor shoot-out. Never put an unlabelled bar, a log scale, a speed claim without its
  sample size, or a "winner" badge in a figure.

### What earns space

| Candidate | Decision | Reason |
| --- | --- | --- |
| Five task times with first-token split | Built, the one chart | Shows the article's finding: short prompts wait on generation, the long prompt waits before the first token |
| Pass/fail with reasons | Built as a table | Failures need words, not marks; a table is also the screen-reader form |
| Side-by-side setup | Built as a table | Resolves "engine vs hardware" before any number appears |
| Draft acceptance by task | Table with decode rates, no chart | An association with decode rate, not an isolated cause; a chart would overstate it |
| Separate first-token chart | Rejected | Folded into the task chart as a striped segment |

Figures are HTML and CSS, not SVG with a `viewBox`, so labels stay at real text size and wrap at
phone width instead of shrinking. Bars use one linear scale from zero. Every figure carries a visible
note naming the sample size and the whole-system comparison.

### Share card

A per-article 1200×630 PNG, dark only, 24 px minimum text, same lockup and palette as the root card.
It shows the largest gap (the repository prompt) as two labelled bars on one linear scale, names it
as the largest of five, and states "median of 3 runs" and that hardware, weights and engine all differ.
The root personal card is unchanged and stays the fallback for every other page and article.

### Title

"Qwen4 on two local setups: a quick speed test". The earlier 83-character title, which named both
engines and both machines, filled four lines on desktop and five to seven on phones. The short title
keeps the model, the comparison and "quick" as the scope. It names no engine, so it makes no engine-only
claim. The description, opening paragraph, setup table and share card carry the full engine and
hardware pairs. The slug stays `basalt-vs-framework-qwen4`.

## Social image contract

`getArticleSocialImage(slug)` in `src/lib/site-metadata.ts` is the single source. It returns
`/blog/<slug>/share.png` with its own alt text when `ARTICLE_SHARE_CARDS` lists the slug, otherwise
the root card and alt. Open Graph, Twitter and the Article JSON-LD `image` all read it, so they cannot
disagree. The approved artwork is a static PNG. Publish it with the article, and remove it and
its metadata together if the article is retired.

## Evidence rules for figures

- Source: local `results/*-off-v2` and `*-low-v2`; the `voyager-off` pilot is excluded. Raw results and
  the benchmark script are not public: they contain local network addresses.
- Each task bar is the run with the median total time of three. Its striped segment is that same
  request's client-measured time to first token. Independent medians are never subtracted.
- Time to first token includes HTTP, network and prompt processing. The article cites each server's
  own prompt timer for the repository request; it does not derive network latency from any difference.
- Seconds are rounded to two significant figures, ratios to whole numbers.

## Review dispositions

1. Light-theme table cells: fixed with `prose-th`/`prose-td`/border overrides on site tokens.
2. GGUF named as ggml-org's Q6_K file, not "official"; NVFP4 described as more compressed than Q6_K;
   n-gram table "about 10.7 GiB".
3. The 12 exact checks are four tasks × three marker variants. All failures and the marker caveat stay.
   Low-thinking code fixes are failures despite correct substance; prose is not scored.
4. Lede rewritten around the repository task's median; one scope statement instead of a limits
   section; decode vs end-to-end shown for both systems; casual precision; trial cleanup and next-test
   material removed.
5. Figures as listed above; draft acceptance verified from raw counters and framed as association.
6. Figure notes carry sample size and whole-system scope; derivation as above.
7. Article-specific card; OG, Twitter and JSON-LD share one source; root card untouched.
8. See validation.
9. No script or raw data published; the article says they are kept private.

## Validation

Run 11 December 2026 against the local `dev:raw` preview; nothing deployed.

- Unit: `pnpm --filter @cleandev/web test src/app/sitemap.test.ts src/lib/site-metadata.test.ts
  src/lib/structured-data.test.ts`, 13 passed. The new agreement test failed when JSON-LD was pointed
  back at the root image.
- E2E, desktop and mobile Chromium, `PLAYWRIGHT_BASE_URL` set to the preview: article axe in dark and
  light, figure render, article horizontal overflow, share image agreement (OG, Twitter, JSON-LD from
  the anonymous HTML) and PNG type and size, 404 for a slug without a card. The light axe check failed
  with the old `td` colour.
- Light `--site-ink-mute` is 4.35:1 on `--site-bg`, so the article page uses `--site-ink-sec` for the
  date and back links, and the figure sits on the panel (4.67:1).
- Screenshots: light and dark at 375, 820 and 1440 px, no horizontal overflow; card at 1200, 500 and
  360 px wide.

The `/blog` index light-theme contrast failure was fixed in the navigation increment (post titles on
`--site-ink`); its axe check runs in both themes.

Known gaps: ESLint cannot load the repository config under ESLint 9.
`next build` was not run, so static generation and production cache headers of `share.png` are
unverified. `tsc` reports only existing missing-module errors outside these files.

## After deploy

- Fetch `/blog/basalt-vs-framework-qwen4` anonymously; confirm `og:image`, `twitter:image` and JSON-LD
  `image` are the same absolute URL and that URL returns `image/png`, 1200×630.
- Run LinkedIn Post Inspector on the article URL and re-scrape after any card change. LinkedIn caches
  previews for about a week; nothing here has been tested in LinkedIn yet.

## Articles in navigation

Decided 11 December 2026, after Martin asked to link the blog. Supersedes the two-article navigation
threshold in [search-social-presentation-spec.md §11.1](search-social-presentation-spec.md): Articles
(DE: Artikel) appears as soon as `getAllPosts()` returns one post, and is absent while the blog is empty.

- Desktop (`lg` and up): fourth item in the existing header pill, after How I help. It fits at 1024 px in
  both languages.
- Below `lg`: one link in the header's centre column, styled like a pill item, with the same active
  state. The bottom pill keeps its three items. In German at 360 px it already uses 315 of 336 px, and a
  fourth item needs about 80 px; [homepage-positioning-spec.md §13](homepage-positioning-spec.md) rules
  out smaller type.
- Footer: Articles before Contact.
- Active on `/blog` and every `/blog/<slug>`.

Rejected: a two-row pill (the fixed overlay grows to about 100 px over content), a scrolling pill
(hides destinations), a menu (a navigation redesign) and icon-only items (unreadable labels).

## Finishing pass

Accepted 11 December 2026 after the whole-blog review. Narrow corrections inside the existing approach;
chart, card composition, numbers, slug and navigation placement are fixed.

| Finding | Disposition |
| --- | --- |
| A. CI never selects the blog cases | The focused public-site step also selects blog axe, figure, Articles reachability and narrow navigation, on desktop and mobile Chromium |
| B. Docker smoke checks only health | After readiness, the smoke also fetches the article (200) and its `share.png` (200, `image/png`); any failure fails the step |
| C. Decode table names engines only | Column headings name engine and hardware, as the answers table does |
| D. Three different blog descriptions | One description, `blog.lead` in the catalogs, feeds the index lead, `/blog` metadata and the RSS channel (English catalog) |
| E. English post inside a German shell | `lang="en"` on the post's title, description, tags and body, on the article and the index entry; German chrome stays unmarked |
| F. Title fills 4 to 7 lines | Shorter title, see Title; hardware stays in description, lead, tables and card |
| G. Stale notes, no authoring guide | Known gaps and the draft-acceptance row corrected; Adding a post section below |
| H. Local production build failed | Missing local install of `qrcode` and `@react-pdf/renderer`, not a blog defect; tracing untouched |

Validation, 11 December 2026, before rebasing onto the back-office removal (#138): unit 34 passed;
against a production image, blog and navigation cases 22 passed and search-social 30 passed with
2 empty-blog skips; the language and shared-description assertions failed with those changes reverted;
the share PNG was pixel-identical to the earlier card.

Validation after rebasing onto main at 8d413d4, frozen lockfile:
- `tsc --noEmit` clean; the workflow's focused unit step: 60 passed.
- Workflow browser steps on the managed dev server: contact/profile 3 passed, blog and navigation
  20 passed, search-social 15 passed with 1 empty-blog skip, print 5 passed with 1 existing Firefox skip.
- Production image built locally. The workflow's smoke step passes against it: health, readiness,
  retired back-office routes 404, no database packages, then the article and `share.png`.
- Against that image, desktop and mobile Chromium: blog and navigation 20 passed; search-social
  30 passed, 2 empty-blog skips; contact/profile 3 passed.
- Not verifiable before deploy: production URLs and LinkedIn Post Inspector (see After deploy).

Supported contract: one English-only post model, frontmatter as in Adding a post, optional per-slug
card. Stop condition: this pass ends when these eight items are done and checked. Anything that needs
a content-model change (per-post language, localisation, new components) is a separate decision.

## Adding a post

1. Add `content/posts/<slug>.mdx`. The file name is the slug, and the slug is permanent: it is the
   canonical URL, the RSS guid and the share card key. `.md` files load too, but both are compiled as MDX.
2. Frontmatter:
   - Required: `title`, `description` and `date`. Quote the date as an ISO day (`date: "2026-12-11"`);
     unquoted YAML dates become Date objects and break the `<time>` and JSON-LD values.
   - Optional: `tags` (list) and `updated` (quoted ISO day, used as the modified time).
   - `description` is the lede, meta description, social description and RSS item text, so write it
     as one standalone sentence or two.
3. Write in English. Pages mark post text `lang="en"` inside a German shell; there is no per-post
   language.
4. MDX limits:
   - JavaScript expressions are stripped (next-mdx-remote `blockJS`), so components take string props
     only.
   - There is no GFM plugin: pipe tables, task lists and autolinks do not render. Write tables as
     `<table>` with `<caption>` and `scope`, wrapped in `<ScrollTable label="...">`.
   - Tailwind does not scan posts, so add no utility classes.
   - Available components are listed in `src/components/blog/article-mdx-components.ts`.
5. Navigation, the sitemap, RSS and `/blog` indexing pick the post up from `getAllPosts()`.
6. Share image: without a card, OG, Twitter and JSON-LD use the root card. To add one:
   - Add the slug and alt text to `ARTICLE_SHARE_CARDS` in `src/lib/site-metadata.ts`.
   - Save the approved 1200×630 PNG as `public/blog/<slug>/share.png`.
   - Review at full size and 360 px wide. Keep the point of the article legible at feed size.
7. Check `/blog` and the post in both themes and both shell locales at 320 px and desktop, then run
   the "Run blog and navigation browser checks" step in `.github/workflows/deploy.yaml` locally.
   The Docker smoke checks only this first article.
