import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InsightsAccessDenied, loadInsightsReport } from './report';

const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }));
vi.mock('auth', () => ({ auth: authMock }));

const env = { INSIGHTS_REPORT_URL: 'http://collector.internal:8081', INSIGHTS_REPORT_TOKEN: 'r'.repeat(40) } as unknown as NodeJS.ProcessEnv;
const admin = { user: { role: 'admin', provider: 'github' } };

const report = {
  range_days: 7,
  from: '2027-01-15',
  to: '2027-01-21',
  timezone: 'Europe/Berlin',
  generated_at: '2027-01-21T10:00:00Z',
  collection_started_on: '2026-12-11',
  latest_view_day: '2027-01-21',
  daily: [{ day: '2027-01-21', views: 3 }],
  pages: [{ id: '/blog/basalt-vs-framework-qwen4', views: 3 }],
  referrals: [{ category: 'search', views: 3 }],
};

describe('loadInsightsReport', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['anonymous', null],
    ['LinkedIn reviewer', { user: { role: 'visitor', provider: 'linkedin' } }],
    ['admin role without GitHub', { user: { role: 'admin', provider: 'linkedin' } }],
  ])('refuses %s before contacting the collector', async (_, session) => {
    authMock.mockResolvedValue(session);
    await expect(loadInsightsReport(30, env)).rejects.toBeInstanceOf(InsightsAccessDenied);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports not-configured when the deployment has no report service', async () => {
    authMock.mockResolvedValue(admin);
    await expect(loadInsightsReport(30, {} as unknown as NodeJS.ProcessEnv)).resolves.toEqual({ ok: false, reason: 'not-configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls the internal report with the bearer token and validates the answer', async () => {
    authMock.mockResolvedValue(admin);
    fetchMock.mockResolvedValue(Response.json(report));
    const result = await loadInsightsReport(7, env);

    expect(result).toEqual({ ok: true, report });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://collector.internal:8081/internal/v1/report?range=7');
    expect(init.headers).toEqual({ Authorization: `Bearer ${'r'.repeat(40)}` });
    expect(init.cache).toBe('no-store');
  });

  it.each([
    ['a non-2xx answer', () => new Response(null, { status: 401 }), 'error'],
    ['a malformed answer', () => Response.json({ ...report, referrals: [{ category: 'newsletter', views: 1 }] }), 'error'],
  ])('treats %s as unavailable', async (_, response, reason) => {
    authMock.mockResolvedValue(admin);
    fetchMock.mockResolvedValue(response());
    await expect(loadInsightsReport(30, env)).resolves.toEqual({ ok: false, reason });
  });

  it('treats a timeout as unavailable', async () => {
    authMock.mockResolvedValue(admin);
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    await expect(loadInsightsReport(30, env)).resolves.toEqual({ ok: false, reason: 'timeout' });
  });
});
