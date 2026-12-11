/**
 * Storybook fixtures: invented numbers in the collector report's shape. They
 * are not measurements, and nothing here talks to a service.
 * The fixture clock is 20 Jan 2027, so the one real article (published
 * 11 Dec 2026) has about six weeks of history. startedOn is the configured
 * activation date, independent of when the first view arrives.
 */
import type { ReferralCategory } from '@/lib/insights/referral';
import type { CollectorReport, RangeDays, ReportResult } from '@/lib/insights/report-contract';
import type { PublishedArticle } from './insights-view';

export const FIXTURE_ARTICLES: PublishedArticle[] = [
  { id: 'basalt-vs-framework-qwen4', title: 'Qwen4 on two local setups: a quick speed test' },
];

const TODAY = '2027-01-20';
const GENERATED_AT = '2027-01-20T13:05:00Z';
const ARTICLE_ID = FIXTURE_ARTICLES[0].id;
const CATEGORIES: ReferralCategory[] = ['direct', 'internal', 'search', 'social', 'other'];

const addDays = (isoDay: string, n: number) => {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

type DayCounts = Record<ReferralCategory, number>;

/** Publication spike, slow decay, weekday rhythm, one LinkedIn repost bump on 8 Jan. */
const articleDay = (sincePublish: number, isoDay: string): DayCounts => {
  const weekday = new Date(`${isoDay}T00:00:00Z`).getUTCDay();
  const weekend = weekday === 0 || weekday === 6;
  const repost = isoDay === '2027-01-08' ? 34 : isoDay === '2027-01-09' ? 12 : 0;
  let total = Math.round(118 * 0.7 ** sincePublish + (weekend ? 3 : 7) + ((sincePublish * 7) % 5)) + repost;
  if (isoDay === TODAY) total = 3; // partial day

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
    articles: total > 0 ? [{ id: ARTICLE_ID, views: total }] : [],
    referrals: CATEGORIES.map((category) => ({ category, views: referralTotals[category] })),
  };
};

const PUBLISHED = '2026-12-11';
const sincePublish = (day: string) => Math.round((Date.parse(day) - Date.parse(PUBLISHED)) / 86_400_000);

const scenarios = {
  ready: {
    startedOn: PUBLISHED,
    countsFor: (day) => (day >= PUBLISHED ? articleDay(sincePublish(day), day) : null),
  },
  stale: {
    startedOn: PUBLISHED,
    countsFor: (day) => (day >= PUBLISHED && day <= '2027-01-14' ? articleDay(sincePublish(day), day) : null),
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
