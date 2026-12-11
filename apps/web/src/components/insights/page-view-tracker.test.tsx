import React from 'react';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetPageMemoryForTests } from '@/lib/insights/page-memory';
import { PageViewTracker } from './page-view-tracker';

const nav = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

const ARTICLE = '/blog/basalt-vs-framework-qwen4';
const CATALOG = ['/', '/work', '/contact', '/blog', ARTICLE];

const setReferrer = (value: string) => Object.defineProperty(document, 'referrer', { value, configurable: true });
const setNavigator = (props: Record<string, unknown>) => {
  for (const [key, value] of Object.entries(props)) Object.defineProperty(navigator, key, { value, configurable: true });
};

describe('PageViewTracker', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetPageMemoryForTests();
    nav.pathname = '/';
    fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal('fetch', fetchMock);
    setReferrer('');
    setNavigator({ doNotTrack: null, globalPrivacyControl: undefined });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const sentBodies = () => fetchMock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));

  /** Renders the layout's tracker, then follows client-side navigations like the App Router. */
  const visit = (...pathnames: string[]) => {
    nav.pathname = pathnames[0];
    const view = render(<PageViewTracker pageIds={CATALOG} />);
    for (const pathname of pathnames.slice(1)) {
      nav.pathname = pathname;
      view.rerender(<PageViewTracker pageIds={CATALOG} />);
    }
    return view;
  };

  it('sends exactly the page id and category, without credentials or referrer', () => {
    setReferrer('https://www.google.com/search?q=private+words');
    visit('/work');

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
    expect(init.body).toBe(JSON.stringify({ p: '/work', r: 'search' }));
  });

  it('counts the entry page from the referrer and every later page as internal, including back', () => {
    setReferrer('https://www.linkedin.com/');
    visit('/', '/work', '/blog', ARTICLE, '/contact', ARTICLE, '/');

    expect(sentBodies()).toEqual([
      { p: '/', r: 'social' },
      { p: '/work', r: 'internal' },
      { p: '/blog', r: 'internal' },
      { p: ARTICLE, r: 'internal' },
      { p: '/contact', r: 'internal' },
      { p: ARTICLE, r: 'internal' },
      { p: '/', r: 'internal' },
    ]);
  });

  it('does not count re-renders of the same page (query, hash, refresh, theme or language)', () => {
    // usePathname has no query or hash, so those changes re-render with the same pathname.
    visit('/contact', '/contact', '/contact');
    expect(sentBodies()).toEqual([{ p: '/contact', r: 'direct' }]);
  });

  it('counts a second tracker mount on the same page once (React development double effects)', () => {
    visit('/work');
    render(<PageViewTracker pageIds={CATALOG} />);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an admin page', '/admin/insights'],
    ['a review link', '/reviews/abc123token'],
    ['an unknown article', '/blog/not-published'],
    ['a 404', '/nope'],
    ['an auth page', '/api/auth/signin'],
  ])('sends nothing for %s, and the next page still counts as internal', (_, pathname) => {
    setReferrer('https://www.google.com/');
    visit(pathname, '/work');
    expect(sentBodies()).toEqual([{ p: '/work', r: 'internal' }]);
  });

  it.each([
    ['Do Not Track', { doNotTrack: '1' }],
    ['Global Privacy Control', { globalPrivacyControl: true }],
  ])('sends nothing with %s on any page', (_, signal) => {
    setNavigator(signal);
    visit('/', '/work', ARTICLE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('waits for a prerendered page to be shown', () => {
    Object.defineProperty(document, 'prerendering', { value: true, configurable: true });
    visit('/blog');
    expect(fetchMock).not.toHaveBeenCalled();

    Object.defineProperty(document, 'prerendering', { value: false, configurable: true });
    document.dispatchEvent(new Event('prerenderingchange'));
    expect(sentBodies()).toEqual([{ p: '/blog', r: 'direct' }]);
    Reflect.deleteProperty(document, 'prerendering');
  });

  it('never throws when the collector is unreachable', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network'));
    expect(() => visit('/')).not.toThrow();
    await Promise.resolve();
  });
});
