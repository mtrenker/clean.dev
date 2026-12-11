import { auth } from 'auth';
import { isInsightsAdmin } from './config';
import { reportSchema, type RangeDays, type ReportResult } from './report-contract';

/**
 * Server-side client for the collector's internal report API. The URL and
 * token are server-only environment values; neither reaches the browser.
 */

const REPORT_TIMEOUT_MS = 2000;

export class InsightsAccessDenied extends Error {}

/**
 * Loads the report for a signed-in admin. It checks the session itself, so
 * no caller can reach the collector on behalf of anyone else.
 */
export const loadInsightsReport = async (rangeDays: RangeDays, env: NodeJS.ProcessEnv = process.env): Promise<ReportResult> => {
  if (!isInsightsAdmin(await auth())) throw new InsightsAccessDenied();

  const baseUrl = env.INSIGHTS_REPORT_URL;
  const token = env.INSIGHTS_REPORT_TOKEN;
  if (!baseUrl || !token) return { ok: false, reason: 'not-configured' };

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/internal/v1/report?range=${rangeDays}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(REPORT_TIMEOUT_MS),
    });
    if (!response.ok) return { ok: false, reason: 'error' };
    const parsed = reportSchema.safeParse(await response.json());
    return parsed.success ? { ok: true, report: parsed.data } : { ok: false, reason: 'error' };
  } catch (error) {
    const timedOut = error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return { ok: false, reason: timedOut ? 'timeout' : 'error' };
  }
};
