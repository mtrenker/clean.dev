import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { TASK_TIMINGS } from '../src/components/blog/basalt-qwen4-timings';

const article = '/blog/basalt-vs-framework-qwen4';
const runs = TASK_TIMINGS.flatMap((task) => [task.framework, task.cuda, task.basalt]);

async function checkBars(figure: Locator, mode: 'elapsed' | 'share') {
  // Check visible lengths, including subsecond runs: no minimum width or rounded inputs.
  const bars = await figure.locator('li span[aria-hidden]').evaluateAll((tracks) =>
    tracks.map((track) => {
      const bar = track.firstElementChild!;
      return [track, bar, bar.firstElementChild!].map((el) => el.getBoundingClientRect().width);
    }),
  );
  expect(bars).toHaveLength(runs.length);
  for (const [i, [track, total, wait]] of bars.entries()) {
    const run = runs[i];
    const scale = mode === 'elapsed' ? 18 : run.total;
    expect(track).toBeGreaterThan(0);
    expect(total).toBeCloseTo((track * run.total) / scale, 1);
    expect(wait).toBeCloseTo((track * run.firstToken) / scale, 1);
  }
}

test('Qwen4 compares whole requests, then the wait within each request', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(article);
  const figure = page.getByRole('figure');
  const elapsed = figure.getByRole('radio', { name: 'Elapsed time' });
  const share = figure.getByRole('radio', { name: 'Share of time' });
  const ratios = figure.getByRole('listitem').locator('b');
  await expect(elapsed).toBeChecked();
  await expect(ratios).toHaveCount(5);
  for (const [i, task] of TASK_TIMINGS.entries()) {
    await expect(ratios.nth(i)).toBeVisible();
    await expect(ratios.nth(i)).toContainText(`${(task.cuda.total / task.basalt.total).toFixed(1)}×`);
  }
  await checkBars(figure, 'elapsed');

  if (isMobile) await share.tap();
  else await elapsed.press('ArrowRight');
  await expect(share).toBeChecked();
  await expect(ratios.filter({ visible: true })).toHaveCount(0);
  await checkBars(figure, 'share');
  const repository = figure.getByRole('listitem').filter({ hasText: 'Repository question' });
  await expect(repository.getByText(/^93%/)).toBeVisible();
  await expect(repository.getByText(/^88%/)).toBeVisible();
  await expect(repository.getByText(/^86%/)).toBeVisible();
  const results = await new AxeBuilder({ page })
    .include('figure')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);

  await share.press('ArrowLeft');
  await expect(ratios.filter({ visible: true })).toHaveCount(5);
  await checkBars(figure, 'elapsed');
});

test.describe('Qwen4 without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  test('all three setups stay readable in a narrow viewport', async ({ page }) => {
    await page.goto(article);
    const figure = page.getByRole('figure');
    await checkBars(figure, 'elapsed');
    await figure.getByText('Numbers behind the chart').press('Enter');
    const data = figure.getByRole('region', { name: 'Response time data' });
    await expect(data.getByRole('rowheader')).toHaveCount(5);
    await expect(data.getByRole('columnheader')).toHaveText([
      'Task', 'Framework total', 'Framework first token', '5090 cpp total',
      '5090 cpp first token', '5090 Basalt total', '5090 Basalt first token',
      'Desktop ratio: llama.cpp over Basalt',
    ]);
    await expect(data.getByRole('row', { name: /Repository question/ }).getByRole('cell')).toHaveText([
      '17.35 s', '16.10 s', '1.72 s', '1.51 s', '0.455 s', '0.392 s', '3.8×',
    ]);
    const label = data.getByRole('rowheader', { name: 'Repository question' });
    const left = (await label.boundingBox())!.x;
    await data.press('ArrowRight');
    await expect.poll(() => data.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect((await label.boundingBox())!.x).toBeCloseTo(left, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
