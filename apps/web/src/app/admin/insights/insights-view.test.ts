import { describe, expect, it } from 'vitest';
import { FIXTURE_PAGES, fixtureResult } from './fixtures';
import { toInsightsView } from './insights-view';

const catalog = [
  { id: '/', label: 'Home' },
  { id: '/contact', label: 'Contact' },
  { id: '/blog/basalt-vs-framework-qwen4', label: 'Qwen4 on two local setups: a quick speed test' },
];

describe('toInsightsView', () => {
  it('shows days from the activation date as zero and earlier days as not collected', () => {
    // Activated 18 Jan with no views yet; the 7-day range starts 14 Jan.
    const view = toInsightsView(fixtureResult('quiet', 7), catalog, 7);
    if (view.status !== 'ready') throw new Error(view.status);

    expect(view.trend.days.map((d) => d.views)).toEqual([null, null, null, null, 0, 0, 0]);
    expect(view.total).toBe(0);
    expect(view.pages.map((p) => [p.key, p.views])).toEqual([['/', 0], ['/contact', 0], ['/blog/basalt-vs-framework-qwen4', 0]]);
    expect(view.notices.map((n) => n.tone)).toEqual(['info']);
  });

  it('is not-started without an activation date, and unavailable when the report fails', () => {
    expect(toInsightsView(fixtureResult('notStarted', 30), catalog, 30).status).toBe('not-started');
    expect(toInsightsView({ ok: false, reason: 'timeout' }, catalog, 30)).toMatchObject({ status: 'unavailable' });
  });

  it('warns when no view has been recorded for three days', () => {
    const view = toInsightsView(fixtureResult('stale', 30), catalog, 30);
    if (view.status !== 'ready') throw new Error(view.status);
    expect(view.notices).toContainEqual(expect.objectContaining({ tone: 'warning', text: expect.stringContaining('counting may have stopped') }));
  });

  it('lists catalog pages by views with their labels and paths, and the page total matches the headline', () => {
    const view = toInsightsView(fixtureResult('ready', 30), FIXTURE_PAGES, 30);
    if (view.status !== 'ready') throw new Error(view.status);
    expect(view.pages[0]).toMatchObject({ key: '/', label: 'Home', href: '/' });
    expect(view.pages.reduce((sum, p) => sum + p.views, 0)).toBe(view.total);
    expect(view.pages).toHaveLength(FIXTURE_PAGES.length);
  });

  it('keeps counts for pages that left the catalog, labelled as removed and unlinked', () => {
    const result = fixtureResult('ready', 7);
    if (!result.ok) throw new Error('fixture');
    result.report.pages.push({ id: '/blog/old-post', views: 2 });
    const view = toInsightsView(result, FIXTURE_PAGES, 7);
    if (view.status !== 'ready') throw new Error(view.status);
    expect(view.pages.at(-1)).toEqual(expect.objectContaining({ key: '/blog/old-post', note: 'Removed page', views: 2 }));
    expect(view.pages.at(-1)?.href).toBeUndefined();
  });
});
