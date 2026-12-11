import React from 'react';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteRoute, resetRouteMemoryForTests } from '@/lib/insights/route-memory';
import { ArticleViewBeacon } from './article-view-beacon';
import { RouteTracker } from './route-tracker';

const nav = vi.hoisted(() => ({ pathname: '/blog/basalt-vs-framework-qwen4' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

const ARTICLE = 'basalt-vs-framework-qwen4';
const ARTICLE_PATH = `/blog/${ARTICLE}`;

const setReferrer = (value: string) => Object.defineProperty(document, 'referrer', { value, configurable: true });
const setNavigator = (props: Record<string, unknown>) => {
  for (const [key, value] of Object.entries(props)) Object.defineProperty(navigator, key, { value, configurable: true });
};

/** The root layout's tracker wraps the page, as in production. */
const Article = () => (
  <>
    <RouteTracker />
    <ArticleViewBeacon articleId={ARTICLE} />
  </>
);

describe('ArticleViewBeacon', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetRouteMemoryForTests();
    nav.pathname = ARTICLE_PATH;
    fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal('fetch', fetchMock);
    setReferrer('');
    setNavigator({ doNotTrack: null, globalPrivacyControl: undefined });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const sentBodies = () => fetchMock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));

  it('sends exactly the article id and category, without credentials or referrer', () => {
    setReferrer('https://www.google.com/');
    render(<Article />);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/beacon/v1/view');
    expect(init).toMatchObject({
      method: 'POST',
      mode: 'same-origin',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    });
    expect(init.body).toBe(JSON.stringify({ a: ARTICLE, r: 'search' }));
  });

  it('counts home-to-article navigation as internal even when the document came from search', () => {
    setReferrer('https://www.google.com/');
    nav.pathname = '/';
    const home = render(<RouteTracker />);

    nav.pathname = ARTICLE_PATH;
    home.rerender(<Article />);

    expect(sentBodies()).toEqual([{ a: ARTICLE, r: 'internal' }]);
  });

  it('counts a return to the entry article after navigating away as internal', () => {
    setReferrer('https://www.linkedin.com/');
    const view = render(<Article />);
    nav.pathname = '/blog';
    view.rerender(<RouteTracker />);
    nav.pathname = ARTICLE_PATH;
    view.rerender(<Article />);

    expect(sentBodies()).toEqual([{ a: ARTICLE, r: 'social' }, { a: ARTICLE, r: 'internal' }]);
  });

  it('does not send again when the same article re-renders', () => {
    const view = render(<Article />);
    view.rerender(<Article />);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('works whichever effect runs first', () => {
    setReferrer('https://duckduckgo.com/');
    noteRoute(ARTICLE_PATH); // tracker ran before the beacon
    render(<ArticleViewBeacon articleId={ARTICLE} />);
    expect(sentBodies()).toEqual([{ a: ARTICLE, r: 'search' }]);
  });

  it.each([
    ['Do Not Track', { doNotTrack: '1' }],
    ['Global Privacy Control', { globalPrivacyControl: true }],
  ])('sends nothing with %s', (_, signal) => {
    setNavigator(signal);
    render(<Article />);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('waits for a prerendered page to be shown', () => {
    Object.defineProperty(document, 'prerendering', { value: true, configurable: true });
    render(<Article />);
    expect(fetchMock).not.toHaveBeenCalled();

    Object.defineProperty(document, 'prerendering', { value: false, configurable: true });
    document.dispatchEvent(new Event('prerenderingchange'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(document, 'prerendering');
  });

  it('never throws when the collector is unreachable', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network'));
    expect(() => render(<Article />)).not.toThrow();
    await Promise.resolve();
  });
});
