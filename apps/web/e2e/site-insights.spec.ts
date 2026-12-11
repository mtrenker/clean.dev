/**
 * Blog insights through the whole local path: browser → local proxy →
 * collector → disposable PostgreSQL → report → dashboard.
 * Local only (apps/insights-collector/README.md, "Whole local path").
 * Never runs against anything but loopback, and never in CI. Run with
 * --workers=1: the tests compare the shared counter before and after.
 */
import { encode } from '@auth/core/jwt';
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);
const ARTICLE = 'basalt-vs-framework-qwen4';
const ARTICLE_PATH = `/blog/${ARTICLE}`;
const REPORT_URL = 'http://127.0.0.1:18081/internal/v1/report?range=7';
const REPORT_TOKEN = 'local-report-token-not-a-secret-0000';
const AUTH_SECRET = 'local-insights-e2e-secret-not-for-production-0000';
const SESSION_COOKIE = 'authjs.session-token';

test.skip(process.env.INSIGHTS_E2E !== '1', 'local blog insights path only; see apps/insights-collector/README.md');
test.describe.configure({ mode: 'serial' });

test.beforeAll(({ baseURL }) => {
  if (!baseURL || !LOCAL_HOSTS.has(new URL(baseURL).hostname)) {
    throw new Error('refusing to send analytics anywhere but a local proxy');
  }
});

type Totals = Record<string, number>;

const todayBySource = async (): Promise<Totals> => {
  const response = await fetch(REPORT_URL, { headers: { Authorization: `Bearer ${REPORT_TOKEN}` } });
  expect(response.status).toBe(200);
  const report = await response.json() as { referrals: Array<{ category: string; views: number }> };
  return Object.fromEntries(report.referrals.map((r) => [r.category, r.views]));
};

const delta = (before: Totals, after: Totals) =>
  Object.fromEntries(Object.keys(after).map((k) => [k, after[k] - (before[k] ?? 0)]).filter(([, v]) => v !== 0));

/** Collects beacon requests and waits long enough to see any duplicate. */
const beaconsDuring = async (page: Page, action: () => Promise<unknown>): Promise<Request[]> => {
  const seen: Request[] = [];
  const listener = (request: Request) => {
    if (new URL(request.url()).pathname === '/beacon/v1/view') seen.push(request);
  };
  page.on('request', listener);
  await action();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  page.off('request', listener);
  return seen;
};

const signIn = async (context: BrowserContext, baseURL: string, role: 'admin' | 'visitor', provider: 'github' | 'linkedin') => {
  const value = await encode({
    token: { name: 'Local test', sub: `local-${provider}`, role, provider },
    secret: AUTH_SECRET,
    salt: SESSION_COOKIE,
  });
  await context.addCookies([{ name: SESSION_COOKIE, value, url: baseURL }]);
};

test('an article opened from search sends one minimal request and counts once as search', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'probe', value: 'must-not-be-sent', url: baseURL! }]);
  const before = await todayBySource();

  const beacons = await beaconsDuring(page, () => page.goto(ARTICLE_PATH, { referer: 'https://www.google.com/search?q=qwen4' }));

  expect(beacons).toHaveLength(1);
  const headers = await beacons[0].allHeaders();
  expect(headers.cookie).toBeUndefined();
  expect(headers.referer).toBeUndefined();
  expect(beacons[0].method()).toBe('POST');
  expect(beacons[0].postData()).toBe(JSON.stringify({ a: ARTICLE, r: 'search' }));
  expect((await beacons[0].response())?.status()).toBe(204);
  expect(delta(before, await todayBySource())).toEqual({ search: 1 });
});

test('home to article inside the app counts once as within clean.dev', async ({ page }) => {
  const before = await todayBySource();
  await page.goto('/', { referer: 'https://www.google.com/' });

  const beacons = await beaconsDuring(page, async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Articles' }).first().click();
    await page.waitForURL('**/blog');
    await page.locator(`a[href="${ARTICLE_PATH}"]`).first().click();
    await page.waitForURL(`**${ARTICLE_PATH}`);
  });

  expect(beacons.map((b) => b.postData())).toEqual([JSON.stringify({ a: ARTICLE, r: 'internal' })]);
  expect(delta(before, await todayBySource())).toEqual({ internal: 1 });
});

for (const [signal, script] of [
  ['Global Privacy Control', 'Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true })'],
  ['Do Not Track', 'Object.defineProperty(Navigator.prototype, "doNotTrack", { get: () => "1" })'],
] as const) {
  test(`${signal} sends nothing`, async ({ page }) => {
    await page.addInitScript(script);
    const before = await todayBySource();
    expect(await beaconsDuring(page, () => page.goto(ARTICLE_PATH))).toHaveLength(0);
    expect(delta(before, await todayBySource())).toEqual({});
  });
}

test('the collector also drops a request that carries Sec-GPC', async ({ request, baseURL }) => {
  const before = await todayBySource();
  const response = await request.post('/beacon/v1/view', {
    headers: { Origin: new URL(baseURL!).origin, 'Content-Type': 'application/json', 'Sec-GPC': '1' },
    data: JSON.stringify({ a: ARTICLE, r: 'direct' }),
  });
  expect(response.status()).toBe(204);
  expect(delta(before, await todayBySource())).toEqual({});
});

test('a failing collector does not affect reading', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/beacon/v1/view', (route) => route.abort('connectionrefused'));
  await page.goto(ARTICLE_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('the dashboard is a 404 for anonymous visitors and LinkedIn reviewers', async ({ page, context, baseURL }) => {
  expect((await page.goto('/admin/insights'))?.status()).toBe(404);
  await signIn(context, baseURL!, 'visitor', 'linkedin');
  expect((await page.goto('/admin/insights'))?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Insights' })).toHaveCount(0);
});

test('a signed-in admin is not counted and sees the recorded views', async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, 'admin', 'github');
  const before = await todayBySource();
  expect(await beaconsDuring(page, () => page.goto(ARTICLE_PATH))).toHaveLength(0);
  expect(delta(before, await todayBySource())).toEqual({});

  await page.getByRole('contentinfo').getByRole('link', { name: 'Insights' }).click();
  await page.waitForURL('**/admin/insights');
  await expect(page.getByRole('heading', { level: 1, name: 'Blog insights' })).toBeVisible();
  await expect(page.getByText(/page views in the last 30 days/)).toBeVisible();
  await expect(page.getByRole('img', { name: /Daily views from/ })).toBeVisible();

  // Range switch by keyboard.
  await page.getByRole('link', { name: '7 days' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/admin/insights?range=7');
  await expect(page.getByRole('link', { name: '7 days' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Earlier days in this range were not collected', { exact: false })).toBeVisible();
});
