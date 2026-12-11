/**
 * Storybook fixtures: invented numbers in the collector report's shape. They
 * are not measurements, and nothing here talks to a service.
 * The fixture clock is 20 Jan 2027, about six weeks after collection would
 * start alongside the one real article (published 11 Dec 2026). startedOn is
 * the configured activation date, independent of when the first view arrives.
 */
import { STATIC_PAGES, articlePage, type CatalogPage } from '@/lib/insights/catalog';
import type { ReferralCategory } from '@/lib/insights/referral';
import type { CollectorReport, RangeDays, ReportResult } from '@/lib/insights/report-contract';

/** The real static pages and article, plus an invented long title to check wrapping. */
export const FIXTURE_PAGES: CatalogPage[] = [
  ...STATIC_PAGES,
  articlePage('basalt-vs-framework-qwen4', 'Qwen4 on two local setups: a quick speed test'),
  articlePage('fixture-long-title', 'Fixture only: a deliberately long article title that has to wrap on a narrow screen without colliding with its count'),
];

/** Invented share of each page in the site's views. */
const PAGE_WEIGHTS: Record<string, number> = {
  '/': 30,
  '/blog/basalt-vs-framework-qwen4': 22,
  '/work': 15,
  '/blog': 11,
  '/contact': 8,
  '/work/ai-assisted-engineering': 6,
  '/workflow-simulator': 3,
  '/privacy': 2,
  '/imprint': 1,
  '/blog/fixture-long-title': 1,
  '/docs-editor': 1,
};

const TODAY = '2027-01-20';
const GENERATED_AT = '2027-01-20T13:05:00Z';
const CATEGORIES: ReferralCategory[] = ['direct', 'internal', 'search', 'social', 'other'];

const addDays = (isoDay: string, n: number) => {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

type DayCounts = Record<ReferralCategory, number>;

/** Launch spike, slow decay, weekday rhythm, one LinkedIn repost bump on 8 Jan. */
const siteDay = (sincePublish: number, isoDay: string): DayCounts => {
  const weekday = new Date(`${isoDay}T00:00:00Z`).getUTCDay();
  const weekend = weekday === 0 || weekday === 6;
  const repost = isoDay === '2027-01-08' ? 34 : isoDay === '2027-01-09' ? 12 : 0;
  let total = Math.round(240 * 0.7 ** sincePublish + (weekend ? 9 : 21) + ((sincePublish * 7) % 5)) + repost * 2;
  if (isoDay === TODAY) total = 8; // partial day

  const weights: DayCounts = {
    direct: 0.3,
    internal: 0.08,
    search: 0.12 + 0.3 * Math.min(1, sincePublish / 30),
    social: Math.max(0.05, 0.5 * 0.8 ** sincePublish) + (repost ? 0.6 : 0),
    other: 0.07,
  };
  const sum = CATEGORIES.reduce((s, c) => s + weights[c], 0);
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, Math.floor((total * weights[c]) / sum)])) as DayCounts;
  const assigned = CATEGORIES.reduce((s, c) => s + counts[c], 0);
  counts.direct += total - assigned;
  return counts;
};

type Scenario = {
  startedOn: string | null;
  countsFor: (isoDay: string) => DayCounts | null;
};

/** Range total split by PAGE_WEIGHTS; only pages with views, as the collector reports them. */
const splitByPage = (total: number) => {
  const weightSum = Object.values(PAGE_WEIGHTS).reduce((s, w) => s + w, 0);
  const pages = Object.entries(PAGE_WEIGHTS).map(([id, weight]) => ({ id, views: Math.floor((total * weight) / weightSum) }));
  pages[0].views += total - pages.reduce((s, p) => s + p.views, 0);
  return pages.filter((p) => p.views > 0);
};

const zero = (): DayCounts => ({ direct: 0, internal: 0, search: 0, social: 0, other: 0 });

/** Stands in for the collector: zero-filled daily series and range totals. */
const reportFor = ({ startedOn, countsFor }: Scenario, rangeDays: RangeDays): CollectorReport => {
  const from = addDays(TODAY, -(rangeDays - 1));
  const referralTotals = zero();
  let latest: string | null = null;
  let total = 0;

  const daily = Array.from({ length: rangeDays }, (_, i) => {
    const day = addDays(from, i);
    const counts = startedOn && day >= startedOn ? countsFor(day) ?? zero() : zero();
    const views = CATEGORIES.reduce((s, c) => s + counts[c], 0);
    CATEGORIES.forEach((c) => { referralTotals[c] += counts[c]; });
    total += views;
    return { day, views };
  });

  // latest_view_day looks beyond the range, as the collector would.
  for (let i = 0; i < 400 && startedOn; i += 1) {
    const day = addDays(TODAY, -i);
    if (day < startedOn) break;
    const counts = countsFor(day);
    if (counts && CATEGORIES.some((c) => counts[c] > 0)) { latest = day; break; }
  }

  return {
    range_days: rangeDays,
    from,
    to: TODAY,
    timezone: 'Europe/Berlin',
    generated_at: GENERATED_AT,
    collection_started_on: startedOn,
    latest_view_day: latest,
    daily,
    pages: splitByPage(total),
    referrals: CATEGORIES.map((category) => ({ category, views: referralTotals[category] })),
  };
};

const PUBLISHED = '2026-12-11';
const sincePublish = (day: string) => Math.round((Date.parse(day) - Date.parse(PUBLISHED)) / 86_400_000);

const scenarios = {
  ready: {
    startedOn: PUBLISHED,
    countsFor: (day) => (day >= PUBLISHED ? siteDay(sincePublish(day), day) : null),
  },
  stale: {
    startedOn: PUBLISHED,
    countsFor: (day) => (day >= PUBLISHED && day <= '2027-01-14' ? siteDay(sincePublish(day), day) : null),
  },
  quiet: {
    startedOn: '2027-01-18',
    countsFor: () => null,
  },
  notStarted: {
    startedOn: null,
    countsFor: () => null,
  },
} satisfies Record<string, Scenario>;

export type FixtureScenario = keyof typeof scenarios | 'unavailable' | 'notConfigured';

export const fixtureResult = (scenario: FixtureScenario, rangeDays: RangeDays): ReportResult =>
  scenario === 'unavailable' ? { ok: false, reason: 'timeout' }
    : scenario === 'notConfigured' ? { ok: false, reason: 'not-configured' }
      : { ok: true, report: reportFor(scenarios[scenario], rangeDays) };
