import { describe, expect, it } from 'vitest';
import { fixtureResult } from './fixtures';
import { toInsightsView } from './insights-view';

const articles = [{ id: 'basalt-vs-framework-qwen4', title: 'Qwen4 on two local setups: a quick speed test' }];

describe('toInsightsView', () => {
  it('shows days from the activation date as zero and earlier days as not collected', () => {
    // Activated 18 Jan with no views yet; the 7-day range starts 14 Jan.
    const view = toInsightsView(fixtureResult('quiet', 7), articles, 7);
    if (view.status !== 'ready') throw new Error(view.status);

    expect(view.trend.days.map((d) => d.views)).toEqual([null, null, null, null, 0, 0, 0]);
    expect(view.total).toBe(0);
    expect(view.articles).toEqual([expect.objectContaining({ key: 'basalt-vs-framework-qwen4', views: 0 })]);
    expect(view.notices.map((n) => n.tone)).toEqual(['info']);
  });

  it('is not-started without an activation date, and unavailable when the report fails', () => {
    expect(toInsightsView(fixtureResult('notStarted', 30), articles, 30).status).toBe('not-started');
    expect(toInsightsView({ ok: false, reason: 'timeout' }, articles, 30)).toMatchObject({ status: 'unavailable' });
  });

  it('warns when no view has been recorded for three days', () => {
    const view = toInsightsView(fixtureResult('stale', 30), articles, 30);
    if (view.status !== 'ready') throw new Error(view.status);
    expect(view.notices).toContainEqual(expect.objectContaining({ tone: 'warning', text: expect.stringContaining('counting may have stopped') }));
  });

  it('keeps counts for articles that no longer exist, labelled as removed', () => {
    const result = fixtureResult('ready', 7);
    if (!result.ok) throw new Error('fixture');
    result.report.articles.push({ id: 'old-post', views: 2 });
    const view = toInsightsView(result, articles, 7);
    if (view.status !== 'ready') throw new Error(view.status);
    expect(view.articles.at(-1)).toMatchObject({ key: 'old-post', note: 'Removed article', views: 2 });
  });
});
