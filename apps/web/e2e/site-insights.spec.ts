/**
 * Site insights through the whole local path: browser → local proxy →
 * collector → disposable PostgreSQL → report → dashboard.
 * Local only (apps/insights-collector/README.md, "Whole local path").
 * Never runs against anything but loopback, and never in CI. Run with
 * --workers=1: the tests compare the shared counter before and after.
 */
import AxeBuilder from '@axe-core/playwright';
import { encode } from '@auth/core/jwt';
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);
const ARTICLE = '/blog/basalt-vs-framework-qwen4';
const REPORT_URL = 'http://127.0.0.1:18081/internal/v1/report?range=7';
const REPORT_TOKEN = 'local-report-token-not-a-secret-0000';
const AUTH_SECRET = 'local-insights-e2e-secret-not-for-production-0000';
const SESSION_COOKIE = 'authjs.session-token';

test.skip(process.env.INSIGHTS_E2E !== '1', 'local site insights path only; see apps/insights-collector/README.md');
test.describe.configure({ mode: 'serial' });

test.beforeAll(({ baseURL }) => {
  if (!baseURL || !LOCAL_HOSTS.has(new URL(baseURL).hostname)) {
    throw new Error('refusing to send analytics anywhere but a local proxy');
  }
});

type Counts = { bySource: Record<string, number>; byPage: Record<string, number> };

const readCounts = async (): Promise<Counts> => {
  const response = await fetch(REPORT_URL, { headers: { Authorization: `Bearer ${REPORT_TOKEN}` } });
  expect(response.status).toBe(200);
  const report = await response.json() as {
    referrals: Array<{ category: string; views: number }>;
    pages: Array<{ id: string; views: number }>;
  };
  return {
    bySource: Object.fromEntries(report.referrals.map((r) => [r.category, r.views])),
    byPage: Object.fromEntries(report.pages.map((p) => [p.id, p.views])),
  };
};

const diff = (before: Record<string, number>, after: Record<string, number>) =>
  Object.fromEntries(Object.keys(after).map((k) => [k, after[k] - (before[k] ?? 0)]).filter(([, v]) => v !== 0));

const countsChange = async (before: Counts) => {
  const after = await readCounts();
  return { bySource: diff(before.bySource, after.bySource), byPage: diff(before.byPage, after.byPage) };
};

/** Collects beacon requests and waits long enough to see any duplicate. */
const beaconsDuring = async (page: Page, action: () => Promise<unknown>): Promise<Request[]> => {
  const seen: Request[] = [];
  const listener = (request: Request) => {
    if (new URL(request.url()).pathname === '/beacon/v1/view') seen.push(request);
  };
  page.on('request', listener);
  await action();
  // Some pages never go network-idle, so wait for load and give any duplicate time to appear.
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  page.off('request', listener);
  return seen;
};
const bodies = (requests: Request[]) => requests.map((r) => JSON.parse(r.postData() ?? 'null'));

const signIn = async (context: BrowserContext, baseURL: string, role: 'admin' | 'visitor', provider: 'github' | 'linkedin') => {
  const value = await encode({
    token: { name: 'Local test', sub: `local-${provider}`, role, provider },
    secret: AUTH_SECRET,
    salt: SESSION_COOKIE,
  });
  await context.addCookies([{ name: SESSION_COOKIE, value, url: baseURL }]);
};

/** Clicks an in-app link by its href and waits for the client-side navigation. */
const follow = async (page: Page, href: string) => {
  await page.locator(`a[href="${href}"]:visible`).first().click();
  await page.waitForURL((url) => url.pathname === href);
};

test('a page opened from search sends one minimal request and counts once', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'probe', value: 'must-not-be-sent', url: baseURL! }]);
  const before = await readCounts();

  const beacons = await beaconsDuring(page, () => page.goto('/work?utm_source=x#selected', { referer: 'https://www.google.com/search?q=private' }));

  expect(beacons).toHaveLength(1);
  const headers = await beacons[0].allHeaders();
  expect(headers.cookie).toBeUndefined();
  expect(headers.referer).toBeUndefined();
  expect(beacons[0].postData()).toBe(JSON.stringify({ p: '/work', r: 'search' }));
  expect((await beacons[0].response())?.status()).toBe(204);
  expect(await countsChange(before)).toEqual({ bySource: { search: 1 }, byPage: { '/work': 1 } });
});

test('a journey through the site counts each page once, the entry from its referrer and the rest as internal', async ({ page }) => {
  const before = await readCounts();
  const beacons = await beaconsDuring(page, async () => {
    await page.goto('/', { referer: 'https://www.linkedin.com/' });
    await follow(page, '/work');
    await follow(page, '/blog');
    await follow(page, ARTICLE);
    await follow(page, '/contact');
    await page.goBack();
    await page.waitForURL(`**${ARTICLE}`);
    await page.goBack();
    await page.waitForURL((url) => url.pathname === '/blog');
    await page.goForward();
    await page.waitForURL(`**${ARTICLE}`);
  });

  expect(bodies(beacons)).toEqual([
    { p: '/', r: 'social' },
    { p: '/work', r: 'internal' },
    { p: '/blog', r: 'internal' },
    { p: ARTICLE, r: 'internal' },
    { p: '/contact', r: 'internal' },
    { p: ARTICLE, r: 'internal' },
    { p: '/blog', r: 'internal' },
    { p: ARTICLE, r: 'internal' },
  ]);
  expect(await countsChange(before)).toEqual({
    bySource: { social: 1, internal: 7 },
    byPage: { '/': 1, '/work': 1, '/blog': 2, [ARTICLE]: 3, '/contact': 1 },
  });
});

test('typing, theme and language changes, queries and hashes on one page send nothing more', async ({ page }) => {
  const before = await readCounts();
  const beacons = await beaconsDuring(page, async () => {
    await page.goto('/contact');
    await page.locator('input[name="name"]').fill('Private Person');
    await page.locator('input[name="email"]').fill('private@example.com');
    await page.locator('textarea[name="message"]').fill('Something confidential');
    await page.getByRole('button', { name: /^Theme:/ }).click();
    await page.getByRole('button', { name: 'de', exact: true }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.evaluate(() => { window.location.hash = 'form'; });
    await page.evaluate(() => window.history.pushState(null, '', '/contact?step=2'));
  });

  expect(bodies(beacons)).toEqual([{ p: '/contact', r: 'direct' }]);
  expect(beacons[0].postData()).not.toMatch(/Private|example\.com|confidential|step|form/);
  expect(await countsChange(before)).toEqual({ bySource: { direct: 1 }, byPage: { '/contact': 1 } });
});

for (const path of ['/workflow-simulator', '/docs-editor', '/work/ai-assisted-engineering', '/imprint', '/privacy']) {
  test(`${path} is counted`, async ({ page }) => {
    const before = await readCounts();
    const beacons = await beaconsDuring(page, () => page.goto(path));
    expect(bodies(beacons)).toEqual([{ p: path, r: 'direct' }]);
    expect(await countsChange(before)).toEqual({ bySource: { direct: 1 }, byPage: { [path]: 1 } });
  });
}

test('admin, review-link, auth, unknown-article and missing pages send nothing, and the next page counts as internal', async ({ page }) => {
  const before = await readCounts();
  const excluded = await beaconsDuring(page, async () => {
    for (const path of ['/admin/insights', '/reviews/not-a-real-token-123', '/api/auth/signin', '/blog/not-published', '/no-such-page']) {
      await page.goto(path, { referer: 'https://www.google.com/' });
    }
  });
  expect(excluded).toHaveLength(0);

  // Leaving the 404 through the site navigation is an in-app move.
  const next = await beaconsDuring(page, () => follow(page, '/work'));
  expect(bodies(next)).toEqual([{ p: '/work', r: 'internal' }]);
  expect(await countsChange(before)).toEqual({ bySource: { internal: 1 }, byPage: { '/work': 1 } });
});

for (const [signal, script] of [
  ['Global Privacy Control', 'Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true })'],
  ['Do Not Track', 'Object.defineProperty(Navigator.prototype, "doNotTrack", { get: () => "1" })'],
] as const) {
  test(`${signal} sends nothing on any page`, async ({ page }) => {
    await page.addInitScript(script);
    const before = await readCounts();
    const beacons = await beaconsDuring(page, async () => {
      await page.goto('/');
      await follow(page, '/work');
      await follow(page, '/contact');
    });
    expect(beacons).toHaveLength(0);
    expect(await countsChange(before)).toEqual({ bySource: {}, byPage: {} });
  });
}

test('the collector refuses pages outside the catalog and drops Sec-GPC', async ({ request, baseURL }) => {
  const before = await readCounts();
  const post = (data: object, extra: Record<string, string> = {}) => request.post('/beacon/v1/view', {
    headers: { Origin: new URL(baseURL!).origin, 'Content-Type': 'application/json', ...extra },
    data: JSON.stringify(data),
  });
  for (const p of ['/admin/insights', '/reviews/abc', '/work?x=1', '/blog/not-published', 'https://clean.dev/']) {
    expect((await post({ p, r: 'direct' })).status(), p).toBe(400);
  }
  expect((await post({ p: '/', r: 'direct' }, { 'Sec-GPC': '1' })).status()).toBe(204);
  expect(await countsChange(before)).toEqual({ bySource: {}, byPage: {} });
});

test('a failing collector does not affect reading', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/beacon/v1/view', (route) => route.abort('connectionrefused'));
  await page.goto('/');
  await follow(page, '/work');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('signed-in LinkedIn reviewers are counted but get a 404 for the dashboard', async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, 'visitor', 'linkedin');
  const before = await readCounts();
  const beacons = await beaconsDuring(page, () => page.goto('/work'));
  expect(bodies(beacons)).toEqual([{ p: '/work', r: 'direct' }]);
  expect(await countsChange(before)).toEqual({ bySource: { direct: 1 }, byPage: { '/work': 1 } });

  expect((await page.goto('/admin/insights'))?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Insights' })).toHaveCount(0);
});

test('anonymous visitors get a 404 for the dashboard', async ({ page }) => {
  expect((await page.goto('/admin/insights'))?.status()).toBe(404);
});

test('a signed-in admin is never counted and sees views by page', async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, 'admin', 'github');
  const before = await readCounts();
  const beacons = await beaconsDuring(page, async () => {
    await page.goto('/');
    await follow(page, '/work');
    await follow(page, '/blog');
    await follow(page, ARTICLE);
  });
  expect(beacons).toHaveLength(0);
  expect(await countsChange(before)).toEqual({ bySource: {}, byPage: {} });

  await page.getByRole('contentinfo').getByRole('link', { name: 'Insights' }).click();
  await page.waitForURL('**/admin/insights');
  await expect(page.getByRole('heading', { level: 1, name: 'Site insights' })).toBeVisible();
  const byPage = page.getByRole('list', { name: 'Views by page' });
  await expect(byPage.getByRole('link', { name: 'Work', exact: true })).toHaveAttribute('href', '/work');
  await expect(byPage.getByRole('link', { name: 'Qwen4 on two local setups: a quick speed test' })).toHaveAttribute('href', ARTICLE);
  await expect(byPage.getByRole('link', { name: 'Document editor' })).toHaveAttribute('href', '/docs-editor');

  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // Range switch by keyboard.
  await page.getByRole('link', { name: '7 days' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/admin/insights?range=7');
  await expect(page.getByRole('link', { name: '7 days' })).toHaveAttribute('aria-current', 'page');
});
