import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InsightsPage from './page';

const { authMock, notFoundMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));
vi.mock('auth', () => ({ auth: authMock }));
vi.mock('next/navigation', () => ({ notFound: notFoundMock }));

const page = (range?: string) => InsightsPage({ searchParams: Promise.resolve({ range }) });

describe('/admin/insights', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('INSIGHTS_REPORT_URL', '');
    vi.stubEnv('INSIGHTS_REPORT_TOKEN', '');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
  });

  it.each([
    ['anonymous visitors', null],
    ['signed-in LinkedIn reviewers', { user: { role: 'visitor', provider: 'linkedin', name: 'Reviewer' } }],
  ])('is a 404 for %s and never asks the collector', async (_, session) => {
    authMock.mockResolvedValue(session);
    await expect(page()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('tells an admin when this deployment has no report service', async () => {
    authMock.mockResolvedValue({ user: { role: 'admin', provider: 'github' } });
    render(await page());
    expect(screen.getByRole('heading', { level: 1, name: 'Site insights' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Insights are unavailable right now' })).toBeTruthy();
    expect(screen.getByText(/no report service configured/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '30 days' }).getAttribute('aria-current')).toBe('page');
  });

  it('renders recorded views for an admin and honours the range', async () => {
    authMock.mockResolvedValue({ user: { role: 'admin', provider: 'github' } });
    vi.stubEnv('INSIGHTS_REPORT_URL', 'http://collector.internal:8081');
    vi.stubEnv('INSIGHTS_REPORT_TOKEN', 'r'.repeat(40));
    fetchMock.mockResolvedValue(Response.json({
      range_days: 7, from: '2027-01-15', to: '2027-01-21', timezone: 'Europe/Berlin',
      generated_at: '2027-01-21T10:00:00Z', collection_started_on: '2027-01-18', latest_view_day: '2027-01-21',
      daily: ['15', '16', '17', '18', '19', '20', '21'].map((d) => ({ day: `2027-01-${d}`, views: d === '21' ? 4 : 0 })),
      pages: [{ id: '/blog/basalt-vs-framework-qwen4', views: 1 }, { id: '/work', views: 3 }],
      referrals: [{ category: 'direct', views: 1 }, { category: 'internal', views: 3 }],
    }));

    render(await page('7'));
    expect(fetchMock.mock.calls[0][0]).toContain('range=7');
    expect(screen.getByText('page views in the last 7 days')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Qwen4 on two local setups: a quick speed test' }).getAttribute('href'))
      .toBe('/blog/basalt-vs-framework-qwen4');
    // Static pages carry their public label and link to themselves; the most viewed comes first.
    const pages = screen.getByRole('list', { name: 'Views by page' });
    const links = Array.from(pages.querySelectorAll('a')).map((a) => [a.textContent, a.getAttribute('href')]);
    expect(links[0]).toEqual(['Work', '/work']);
    expect(links).toContainEqual(['Workflow simulator', '/workflow-simulator']);
    expect(screen.getByText(/Collection started on 18 Jan 2027/)).toBeTruthy();
  });
});
