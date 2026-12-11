/**
 * PROTOTYPE (design checkpoint, see docs/blog-insights-design.md).
 * Maps the proposed collector report onto render-ready dashboard values.
 * Not imported by any route.
 */

export type RangeDays = 7 | 30 | 90;
export const RANGE_DAYS: RangeDays[] = [7, 30, 90];

export type ReferralCategory = 'direct' | 'internal' | 'search' | 'social' | 'other';

/** Proposed wire shape of GET /internal/v1/report (server-to-server only). */
export type CollectorReport = {
  range_days: RangeDays;
  from: string;
  to: string;
  timezone: 'Europe/Berlin';
  generated_at: string;
  /** Configured activation date (INSIGHTS_COLLECTION_STARTS_ON), not the first recorded view. null = not activated. */
  collection_started_on: string | null;
  latest_view_day: string | null;
  daily: Array<{ day: string; views: number }>;
  articles: Array<{ id: string; views: number }>;
  referrals: Array<{ category: ReferralCategory; views: number }>;
};

export type ReportResult =
  | { ok: true; report: CollectorReport }
  | { ok: false; reason: 'timeout' | 'error' };

export type PublishedArticle = { id: string; title: string };

export type TrendDay = {
  day: string;
  label: string;
  /** null = the collector was not running yet on that day. */
  views: number | null;
  partial: boolean;
};

export type ShareRow = {
  key: string;
  label: string;
  views: number;
  percent: number;
  href?: string;
  note?: string;
};

export type RangeOption = { days: RangeDays; label: string; href: string; current: boolean };

export type InsightsView =
  | { status: 'unavailable'; rangeDays: RangeDays; message: string }
  | { status: 'not-started'; rangeDays: RangeDays }
  | {
      status: 'ready';
      rangeDays: RangeDays;
      total: number;
      rangeLabel: string;
      trend: {
        days: TrendDay[];
        max: number;
        summary: string;
        notCollectedDays: number;
        startLabel: string;
        endLabel: string;
      };
      articles: ShareRow[];
      showArticleShare: boolean;
      referrals: ShareRow[];
      notices: Array<{ tone: 'info' | 'warning'; text: string }>;
      facts: Array<{ label: string; value: string }>;
    };

export const REFERRAL_LABELS: Record<ReferralCategory, string> = {
  direct: 'Direct / unknown',
  internal: 'Within clean.dev',
  search: 'Search engines',
  social: 'Social networks',
  other: 'Other websites',
};

const REFERRAL_ORDER: ReferralCategory[] = ['direct', 'internal', 'search', 'social', 'other'];
const STALE_AFTER_DAYS = 3;

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
});

const toDate = (isoDay: string) => new Date(`${isoDay}T00:00:00Z`);
const formatDay = (isoDay: string) => dayFormat.format(toDate(isoDay));
const formatFullDay = (isoDay: string) => fullDayFormat.format(toDate(isoDay));
const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
const percentOf = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 100));
const views = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'view' : 'views'}`;

export const rangeOptions = (current: RangeDays, hrefFor: (days: RangeDays) => string): RangeOption[] =>
  RANGE_DAYS.map((days) => ({ days, label: `${days} days`, href: hrefFor(days), current: days === current }));

const buildTrend = (report: CollectorReport) => {
  const started = report.collection_started_on;
  const days: TrendDay[] = report.daily.map((point) => ({
    day: point.day,
    label: formatDay(point.day),
    views: started && point.day >= started ? point.views : null,
    partial: point.day === report.to,
  }));
  const collected = days.filter((d): d is TrendDay & { views: number } => d.views !== null);
  const peak = collected.reduce<(TrendDay & { views: number }) | null>((best, d) => (!best || d.views > best.views ? d : best), null);
  const today = days[days.length - 1];
  const notCollectedDays = days.length - collected.length;

  const summary = [
    `Daily views from ${formatDay(report.from)} to ${formatDay(report.to)}.`,
    notCollectedDays > 0 ? `The first ${notCollectedDays} days were not collected.` : '',
    peak && peak.views > 0 ? `Highest: ${views(peak.views)} on ${peak.label}.` : 'No views recorded.',
    today?.views !== null && today ? `Today so far: ${views(today.views)}.` : '',
  ].filter(Boolean).join(' ');

  return {
    days,
    max: Math.max(1, ...collected.map((d) => d.views)),
    summary,
    notCollectedDays,
    startLabel: formatDay(report.from),
    endLabel: 'Today',
  };
};

const buildArticles = (report: CollectorReport, published: PublishedArticle[], total: number): ShareRow[] => {
  const counted = new Map(report.articles.map((a) => [a.id, a.views]));
  const rows: ShareRow[] = published.map((article) => ({
    key: article.id,
    label: article.title,
    views: counted.get(article.id) ?? 0,
    percent: percentOf(counted.get(article.id) ?? 0, total),
    href: `/blog/${article.id}`,
  }));
  for (const [id, count] of Array.from(counted)) {
    if (!published.some((a) => a.id === id)) {
      rows.push({ key: id, label: id, views: count, percent: percentOf(count, total), note: 'Removed article' });
    }
  }
  return rows.sort((a, b) => b.views - a.views || a.label.localeCompare(b.label));
};

const buildNotices = (report: CollectorReport) => {
  const notices: Array<{ tone: 'info' | 'warning'; text: string }> = [];
  const started = report.collection_started_on;
  if (started && started > report.from) {
    notices.push({
      tone: 'info',
      text: `Collection started on ${formatFullDay(started)}. Earlier days in this range were not collected and are not zero.`,
    });
  }
  const latest = report.latest_view_day;
  const quietFor = latest ? daysBetween(latest, report.to) : started ? daysBetween(started, report.to) : 0;
  if (quietFor >= STALE_AFTER_DAYS) {
    notices.push({
      tone: 'warning',
      text: latest
        ? `No view recorded since ${formatFullDay(latest)} (${quietFor} days). Traffic may be quiet, or counting may have stopped.`
        : `No view recorded since collection started ${quietFor} days ago. Traffic may be quiet, or counting may have stopped.`,
    });
  }
  return notices;
};

const latestLabel = (report: CollectorReport) => {
  const latest = report.latest_view_day;
  if (!latest) return 'None yet';
  const ago = daysBetween(latest, report.to);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return `${formatFullDay(latest)} (${ago} days ago)`;
};

export const toInsightsView = (result: ReportResult, published: PublishedArticle[], rangeDays: RangeDays): InsightsView => {
  if (!result.ok) {
    return {
      status: 'unavailable',
      rangeDays,
      message: result.reason === 'timeout'
        ? 'The counting service did not answer within 2 seconds.'
        : 'The counting service answered with an error.',
    };
  }
  const { report } = result;
  if (!report.collection_started_on) return { status: 'not-started', rangeDays };

  const total = report.daily.reduce((sum, d) => sum + d.views, 0);
  const referralCounts = new Map(report.referrals.map((r) => [r.category, r.views]));

  return {
    status: 'ready',
    rangeDays,
    total,
    rangeLabel: `in the last ${rangeDays} days`,
    trend: buildTrend(report),
    articles: buildArticles(report, published, total),
    showArticleShare: published.length > 1,
    referrals: REFERRAL_ORDER.map((category) => {
      const count = referralCounts.get(category) ?? 0;
      return { key: category, label: REFERRAL_LABELS[category], views: count, percent: percentOf(count, total) };
    }),
    notices: buildNotices(report),
    facts: [
      { label: 'Collecting since', value: formatFullDay(report.collection_started_on) },
      { label: 'Latest recorded view', value: latestLabel(report) },
      { label: 'Report generated', value: timeFormat.format(new Date(report.generated_at)) },
      { label: 'Days', value: 'Calendar days, Europe/Berlin' },
    ],
  };
};
