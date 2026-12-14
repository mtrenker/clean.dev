import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the jump menu reaches selected work and the full Douglas case', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /jump to/i }).click();
  const search = page.getByRole('dialog').getByRole('combobox');
  await search.fill('selected work');
  await search.press('Enter');
  const work = page.locator('#work');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(work).toBeFocused();
  await expect(work.getByRole('heading', { name: /why wait/i })).toBeInViewport();
  await expect(page.locator('#about a[href="/contact"]')).toBeVisible();
  await expect(work.locator('a[href="/consulting"]')).toBeVisible();
  await expect(work.locator('a[href="/work"]')).toBeVisible();

  await work.getByText(/another douglas story/i).press('Enter');
  await expect(work.getByText(/a working version within days/i)).toBeVisible();
  await work.getByText('My role and the technology', { exact: true }).press('Space');
  await expect(work.getByText(/Next.js, TypeScript, GraphQL, Slate/)).toBeVisible();
  await work.getByText('My roles and the technology', { exact: true }).press('Enter');
  await work.getByRole('link', { name: /more about my work at douglas/i }).click();
  await expect(page).toHaveURL(/\/work#douglas$/);
  await expect(page.locator('#douglas')).toBeInViewport();
});

for (const locale of ['en', 'de'] as const) {
  test(`the innkeeper can be renamed, rerolled and reset in ${locale}`, async ({
    page,
    baseURL,
    isMobile,
  }) => {
    const de = locale === 'de';
    if (de) await page.setViewportSize({ width: 320, height: 640 });
    await page.context().addCookies([{ url: baseURL!, name: 'NEXT_LOCALE', value: locale }]);
    await page.addInitScript(
      (theme) => localStorage.setItem('clean.dev.site-theme', theme),
      de ? 'light' : 'dark',
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#yamiat');
    const story = page.locator('#yamiat');
    const input = story.getByRole('textbox');
    await input.fill('Jun');
    if (isMobile)
      await story
        .getByRole('button', { name: de ? 'Figur auswürfeln' : 'Roll an innkeeper' })
        .tap();
    else await input.press('Enter');
    const scores = story.getByRole('listitem');
    await expect(scores).toHaveCount(6);
    await expect(story.locator('[data-dropped=true]')).toHaveCount(6);
    // A tall result sheet must not scroll the name behind the sticky header.
    const expectNameClearOfHeader = async () => {
      await expect(input).toBeInViewport({ ratio: 1 });
      const header = await page.locator('.masthead').boundingBox();
      expect((await input.boundingBox())!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    };
    await expectNameClearOfHeader();
    const original = await scores.allTextContents();
    await input.fill('Una');
    await expect(story.getByRole('heading', { name: /Una/ })).toBeVisible();
    expect(await scores.allTextContents()).toEqual(original);

    await story.getByRole('button', { name: de ? 'Neu würfeln' : 'Roll again' }).click();
    await expect(input).toHaveValue('Una');
    await expectNameClearOfHeader();
    await expect(scores).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const results = await new AxeBuilder({ page })
      .include('#yamiat')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);

    await story.getByRole('button', { name: de ? 'Von vorn' : 'Start over' }).click();
    await expect(scores).toHaveCount(0);
    await expect(input).toHaveValue('Mira');
    await expect(input).toBeFocused();
    await expectNameClearOfHeader();
  });
}
