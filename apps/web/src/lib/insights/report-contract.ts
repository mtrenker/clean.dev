import { z } from 'zod';

/** Wire contract of the collector's GET /internal/v1/report (server to server only). */

export type RangeDays = 7 | 30 | 90;
export const RANGE_DAYS: RangeDays[] = [7, 30, 90];

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const count = z.number().int().nonnegative();

export const reportSchema = z.object({
  range_days: z.union([z.literal(7), z.literal(30), z.literal(90)]),
  from: isoDay,
  to: isoDay,
  timezone: z.literal('Europe/Berlin'),
  generated_at: z.string(),
  // The configured activation date, not the first recorded view. null = not activated.
  collection_started_on: isoDay.nullable(),
  latest_view_day: isoDay.nullable(),
  daily: z.array(z.object({ day: isoDay, views: count })).max(90),
  // Catalog page IDs (canonical paths): at most 50 static pages and 200 articles.
  pages: z.array(z.object({ id: z.string().max(120), views: count })).max(250),
  referrals: z.array(z.object({
    category: z.enum(['direct', 'internal', 'search', 'social', 'other']),
    views: count,
  })).max(5),
});

export type CollectorReport = z.infer<typeof reportSchema>;

export type ReportResult =
  | { ok: true; report: CollectorReport }
  | { ok: false; reason: 'not-configured' | 'timeout' | 'error' };

export const parseRange = (raw: string | string[] | undefined): RangeDays => {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  return RANGE_DAYS.includes(value as RangeDays) ? (value as RangeDays) : 30;
};
