import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { getAllPosts } from '../src/lib/blog';

const posts = getAllPosts();
const publicRoutes = ['/', '/consulting', '/work', '/work/ai-assisted-engineering', '/contact', '/blog', '/imprint', '/privacy', '/workflow-simulator'];
const articleRoutes = posts.map((post) => `/blog/${post.slug}`);
const blogRoutes = posts.length > 0 ? ['/blog', ...articleRoutes] : [];
const siteThemes = ['dark', 'light'] as const;
const protonBookingUrl = 'https://calendar.proton.me/bookings#gr6YDfkOKjAMY1niO0UPh2HmFBm4FnVWYJaeshmt0IM=';

const useSiteTheme = async (page: Page, theme: typeof siteThemes[number]) => {
  await page.addInitScript((siteTheme) => {
    window.localStorage.setItem('clean.dev.site-theme', siteTheme);
  }, theme);
};

const primaryPages = [
  { path: '/', heading: /^clean\.dev$/i },
  { path: '/consulting', heading: /improve digital systems and products/i },
  { path: '/work', heading: /technical lead and solutions architect/i },
  { path: '/contact', heading: /tell me what needs to change/i },
  { path: '/workflow-simulator', heading: /systems thinking playground/i },
];

const primaryTapTargets = [
  /discuss a project/i,
  /see relevant work/i,
  /work/i,
  /contact/i,
];

test.describe('public site accessibility', () => {
  for (const route of publicRoutes) {
    test(`${route} has no automatically detectable WCAG A/AA violations`, async ({ page }) => {
      await page.goto(route);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .disableRules([
          // We intentionally keep social/profile links in multiple page regions.
          // Distinct accessible names are still tested by role where it matters.
          'landmark-unique',
        ])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});

test.describe('blog accessibility', () => {
  for (const route of blogRoutes) {
    for (const theme of siteThemes) {
      test(`${route} has no automatically detectable WCAG A/AA violations in ${theme} theme`, async ({ page }) => {
        await useSiteTheme(page, theme);
        await page.goto(route);
        await expect(page.locator('html')).toHaveAttribute('data-site-theme', theme);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .disableRules(['landmark-unique'])
          .analyze();

        expect(results.violations).toEqual([]);
      });
    }
  }

  test('English post text is marked as English inside the German shell', async ({ page }) => {
    test.skip(posts.length === 0, 'Needs a post.');
    const post = posts[0];
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', domain: '127.0.0.1', path: '/' }]);
    const langOf = (locator: import('@playwright/test').Locator) => locator.first().evaluate((element) => (
      element.closest('[lang]')?.getAttribute('lang')
    ));

    await page.goto(`/blog/${post.slug}`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    const main = page.getByRole('main');
    expect(await langOf(main.getByRole('heading', { level: 1, name: post.frontmatter.title }))).toBe('en');
    expect(await langOf(main.getByText(post.frontmatter.description, { exact: true }))).toBe('en');
    expect(await langOf(main.locator('.prose p'))).toBe('en');
    expect(await langOf(main.locator('time'))).toBe('de');
    expect(await langOf(main.getByRole('link', { name: /alle artikel/i }))).toBe('de');
    expect(await langOf(page.getByRole('banner').getByRole('link', { name: 'Artikel', exact: true }))).toBe('de');

    await page.goto('/blog');
    expect(await langOf(main.getByRole('heading', { level: 2, name: post.frontmatter.title }))).toBe('en');
    expect(await langOf(main.getByText(post.frontmatter.description, { exact: true }))).toBe('en');
    expect(await langOf(main.locator('time'))).toBe('de');
    expect(await langOf(main.getByText('Artikel lesen', { exact: true }))).toBe('de');
  });

  test('the Qwen4 article renders its response time figure with labelled values', async ({ page }) => {
    test.skip(!articleRoutes.includes('/blog/basalt-vs-framework-qwen4'), 'Article not present.');
    await page.goto('/blog/basalt-vs-framework-qwen4');

    const figure = page.getByRole('figure', { name: /time to a complete answer, thinking off/i });
    await expect(figure).toBeVisible();
    const repository = figure.getByRole('listitem').filter({ hasText: 'Repository question' });
    await expect(repository).toContainText(/Framework\s*17\.35 s/);
    await expect(repository).toContainText(/5090 cpp\s*1\.72 s/);
    await expect(repository).toContainText(/5090 Basalt\s*0\.455 s/);
    await expect(figure).toContainText('different weights and decoding settings');
    for (const property of ['og:image:alt', 'twitter:image:alt']) {
      const alt = page.locator(`meta[property="${property}"], meta[name="${property}"]`);
      await expect(alt).toHaveAttribute(
        'content',
        /How fast can Qwen4 find a one-line bug\?.*17\.35 s.*1\.72 s.*0\.455 s/,
      );
    }
  });
});

test.describe('public site branding', () => {
  test('serves clean.dev favicon metadata and assets', async ({ page }) => {
    await page.goto('/');

    const iconLinks = await page.locator('link[rel="icon"]').evaluateAll((links) => (
      links.map((link) => new URL((link as HTMLLinkElement).href).pathname)
    ));
    const appleIconLinks = await page.locator('link[rel="apple-touch-icon"]').evaluateAll((links) => (
      links.map((link) => new URL((link as HTMLLinkElement).href).pathname)
    ));

    expect(iconLinks).toContain('/favicon.ico');
    expect(iconLinks).toContain('/icon.svg');
    expect(appleIconLinks).toContain('/apple-icon.png');

    for (const asset of [
      { path: '/favicon.ico', contentType: /^image\/(?:x-icon|vnd\.microsoft\.icon)$/ },
      { path: '/icon.svg', contentType: /^image\/svg\+xml/ },
      { path: '/apple-icon.png', contentType: /^image\/png/ },
    ]) {
      const response = await page.request.get(asset.path);
      expect(response.ok(), `${asset.path} should return a successful response`).toBe(true);
      expect(response.headers()['content-type']).toMatch(asset.contentType);
    }
  });
});

test.describe('public site mobile friendliness', () => {
  for (const route of [...publicRoutes, ...articleRoutes]) {
    test(`${route} does not create horizontal scrolling`, async ({ page }) => {
      await page.goto(route);

      const overflow = await page.evaluate(() => {
        const documentElement = document.documentElement;
        return documentElement.scrollWidth - documentElement.clientWidth;
      });

      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test('consulting page presents core navigation and CTAs on mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile-specific UX check');

    await page.goto('/consulting');

    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('navigation', { name: /main/i })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /improve digital systems and products/i })).toBeVisible();

    for (const name of primaryTapTargets) {
      await expect(page.getByRole('link', { name }).first()).toBeVisible();
    }
  });

  test('the mobile navigation fits narrow widths in English and German', async ({ page }) => {
    const route = articleRoutes[0] ?? '/';
    const articlesLabel = { en: 'Articles', de: 'Artikel' } as const;

    for (const locale of ['en', 'de'] as const) {
      await page.context().addCookies([{ name: 'NEXT_LOCALE', value: locale, domain: '127.0.0.1', path: '/' }]);
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route);

        const layout = await page.evaluate(() => {
          const documentElement = document.documentElement;
          const box = (element: Element | null | undefined) => element?.getBoundingClientRect();
          const header = document.querySelector('header');
          const brand = box(header?.querySelector('a[href="/"] span'));
          const controls = box(header?.querySelector('button'));
          return {
            overflow: documentElement.scrollWidth - documentElement.clientWidth,
            brandRight: brand?.right,
            brandWidth: brand?.width,
            controlsLeft: controls?.left,
          };
        });

        expect(layout.overflow, `${locale} ${width}`).toBeLessThanOrEqual(1);
        await expect(page.getByRole('banner').getByRole('navigation').getByRole('link')).toHaveCount(posts.length ? 3 : 2);

        if (posts.length === 0) continue;
        const articles = page.getByRole('banner').getByRole('link', { name: articlesLabel[locale], exact: true });
        await expect(articles).toBeVisible();
        await expect(articles).toHaveAttribute('aria-current', 'page');
        const target = (await articles.boundingBox())!;
        expect(target.height, `${locale} ${width}`).toBeGreaterThanOrEqual(40);
        expect(layout.brandWidth, `${locale} ${width} brand is not squeezed`).toBeGreaterThanOrEqual(32);
        expect(target.x, `${locale} ${width}`).toBeGreaterThanOrEqual(layout.brandRight!);
        expect(target.x + target.width, `${locale} ${width}`).toBeLessThanOrEqual(layout.controlsLeft!);
      }
    }
  });

  test('Articles is reachable from the navigation and footer by pointer and keyboard', async ({ page }) => {
    test.skip(posts.length === 0, 'Articles is only linked once a post exists.');
    const articleTitle = posts[0].frontmatter.title;
    const navigationArticles = page.getByRole('banner').getByRole('link', { name: 'Articles', exact: true });

    await page.goto('/');
    await expect(navigationArticles).not.toHaveAttribute('aria-current', 'page');
    await navigationArticles.click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(navigationArticles).toHaveAttribute('aria-current', 'page');

    await page.getByRole('main').getByRole('link', { name: articleTitle, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/blog/${posts[0].slug}$`));
    await expect(page.getByRole('heading', { level: 1, name: articleTitle })).toBeVisible();
    await expect(navigationArticles).toHaveAttribute('aria-current', 'page');

    await page.goto('/contact');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Articles', exact: true }).click();
    await expect(page).toHaveURL(/\/blog$/);

    await page.goto('/');
    for (let attempt = 0; attempt < 15; attempt += 1) {
      if (await navigationArticles.evaluate((element) => document.activeElement === element)) break;
      await page.keyboard.press('Tab');
    }
    await expect(navigationArticles).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/blog$/);
  });

  test('primary consulting page actions are visible without scrolling and have comfortable targets', async ({ page }) => {
    await page.goto('/consulting');

    for (const name of [/discuss a project/i, /see relevant work/i]) {
      const target = page.getByRole('link', { name }).first();
      const box = await target.boundingBox();
      expect(box, `${name} should be visible and measurable`).not.toBeNull();
      expect(box!.height, `${name} should be at least 44px tall`).toBeGreaterThanOrEqual(44);
      expect(box!.width, `${name} should be at least 44px wide`).toBeGreaterThanOrEqual(44);
      expect(box!.y + box!.height, `${name} should be visible without scrolling`).toBeLessThanOrEqual(
        await page.evaluate(() => window.innerHeight),
      );
    }
  });

  test('profile role renders safely at the narrowest supported width', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/consulting');

    const expectWrappedProfileRole = async (role: string) => {
      const profileMeta = page.locator('p').filter({ hasText: role }).first();
      await expect(profileMeta).toBeVisible();
      const layout = await profileMeta.evaluate((element, expectedRole) => {
        const textNode = Array.from(element.childNodes).find((node) => (
          node.nodeType === Node.TEXT_NODE && node.textContent?.includes(expectedRole)
        ));
        if (!textNode?.textContent) return null;

        const start = textNode.textContent.indexOf(expectedRole);
        const range = document.createRange();
        range.setStart(textNode, start);
        range.setEnd(textNode, start + expectedRole.length);
        const rects = Array.from(range.getClientRects());

        return {
          bottom: Math.max(...rects.map((rect) => rect.bottom)),
          documentWidth: document.documentElement.scrollWidth,
          left: Math.min(...rects.map((rect) => rect.left)),
          right: Math.max(...rects.map((rect) => rect.right)),
          top: Math.min(...rects.map((rect) => rect.top)),
          viewportWidth: window.innerWidth,
        };
      }, role);

      const profileCard = profileMeta.locator('xpath=ancestor::div[contains(@class, "rounded-[6px]")][1]');
      const cardBox = await profileCard.boundingBox();

      expect(layout).not.toBeNull();
      expect(cardBox).not.toBeNull();
      expect(layout!.left).toBeGreaterThanOrEqual(cardBox!.x);
      expect(layout!.right).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
      expect(layout!.top).toBeGreaterThanOrEqual(cardBox!.y);
      expect(layout!.bottom).toBeLessThanOrEqual(cardBox!.y + cardBox!.height);
      expect(layout!.right).toBeLessThanOrEqual(layout!.viewportWidth);
      expect(layout!.documentWidth).toBeLessThanOrEqual(layout!.viewportWidth);
    };

    await expectWrappedProfileRole('technical lead and solutions architect');
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();
    await expectWrappedProfileRole('Technical Lead und Solutions Architect');
  });

  test('consulting page leads with verified project evidence and does not promote an empty blog', async ({ page }) => {
    await page.goto('/consulting');

    const main = page.getByRole('main');
    const proofBand = main.locator('section', { has: page.locator('#home-proof-heading') }).first();

    // Experience stays findable as a quiet credential line rather than a metric cell.
    const credentialRail = proofBand.locator('p').filter({ hasText: /years of experience/i }).first();
    await expect(credentialRail).toHaveText('20+ years of experience');

    // The role path reads as a labelled list in project context, not a pseudo-metric.
    await expect(proofBand.getByRole('heading', { name: 'Role progression' })).toBeVisible();
    const progressionSteps = proofBand.getByRole('list')
      .filter({ hasText: 'React Expert' })
      .first()
      .getByRole('listitem');
    await expect(progressionSteps).toHaveCount(3);
    await expect(progressionSteps.nth(0)).toContainText('React Expert');
    await expect(progressionSteps.nth(1)).toContainText('Technical Lead');
    await expect(progressionSteps.nth(2)).toContainText('Solutions Architect');

    // The scale figure names Douglas and sits with the case link and the period.
    await expect(proofBand.getByText(/more than 1,200 douglas stores across 14 european countries/i).first()).toBeVisible();
    const scaleMentions = await proofBand.evaluate((section) => Array.from(section.querySelectorAll('*'))
      .filter((element) => element.children.length === 0 && (element.textContent ?? '').includes('1,200'))
      .map((element) => element.textContent ?? ''));
    expect(scaleMentions).toHaveLength(1);
    expect(scaleMentions[0]).toContain('Douglas');
    await expect(proofBand.getByRole('link', { name: 'Douglas', exact: true })).toHaveAttribute('href', '/work#douglas');
    await expect(proofBand.getByText('Jan 2024 – Jul 2026', { exact: true })).toBeVisible();

    // What Martin owned stays labelled apart from what the team delivered.
    await expect(proofBand.getByRole('heading', { name: 'Personal ownership' })).toBeVisible();
    await expect(proofBand.getByRole('heading', { name: 'Team delivery and contribution' })).toBeVisible();
    await expect(proofBand.getByText(/I designed the shared C#\/.NET API/i).first()).toBeVisible();
    await expect(proofBand.getByText(/I onboarded new developers/i).first()).toBeVisible();
    // The architecture consequence, not only the role, is visible at skim speed.
    await expect(proofBand.getByText(/changes no longer required a release/i)).toBeVisible();

    // The retired metric cells must not come back.
    await expect(proofBand.getByText('1,200+ / 14')).toHaveCount(0);
    await expect(proofBand.getByText(/technical responsibility/i)).toHaveCount(0);

    // Articles joins the navigation from the first post; an empty blog is never advertised.
    await expect(page.getByRole('banner').getByRole('link', { name: /^articles$/i })).toHaveCount(posts.length > 0 ? 1 : 0);
    await expect(main.getByRole('link', { name: /read articles/i })).toHaveCount(0);
  });
});

test.describe('public site semantic UX', () => {
  test('the sky previews on focus and only navigates on activation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const layers: string[] = [];
    page.on('request', request => {
      if (/\/skyline\/.*\.(glsl|json)$/.test(request.url())) layers.push(request.url());
    });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Play sky animation' })).toBeVisible();
    const links = page.getByRole('navigation', { name: 'Featured links' }).getByRole('link');
    await links.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(links.nth(1)).toBeFocused();
    await expect(page.locator('[data-sky="mono"]')).toHaveAttribute('data-active', 'true');
    await expect(page).toHaveURL('/');
    expect(layers).toEqual([]);
    await expect(page.locator('#sky canvas')).toHaveCount(0);
    await expect(links.nth(1)).toHaveAccessibleName('Who runs the inn?');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/#yamiat');
    await expect(page.locator('#yamiat')).toBeFocused();
    await expect(page.locator('#yamiat')).toBeInViewport();
  });

  test('the entrance hands off to the writing without WebGL', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await expect(page.locator('.motion')).toHaveAttribute('data-playing', 'true');
    await expect(page.locator('.motion')).toBeHidden();
    await expect(page.locator('#sky canvas')).toHaveCount(0);
    await page.getByRole('link', { name: 'Go to writing' }).click();
    await expect(page.getByRole('main')).toBeFocused();
    await expect.poll(() => page.getByRole('banner').evaluate(el => el.getBoundingClientRect().top)).toBe(0);
    if (posts.length) {
      await page.getByRole('main').getByRole('link', { name: posts[0].frontmatter.title }).click();
      await expect(page).toHaveURL(`/blog/${posts[0].slug}`);
    }
  });

  test('article contents links clear the sticky masthead', async ({ page }) => {
    test.skip(!articleRoutes.includes('/blog/basalt-vs-framework-qwen4'), 'Needs the benchmark post.');
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto('/blog/basalt-vs-framework-qwen4');
    const contents = page.getByRole('navigation', { name: 'In this article' });
    const section = contents.getByRole('link', { name: 'Where the 17 seconds went' });
    await section.press('Enter');
    const heading = page.getByRole('heading', { name: 'Where the 17 seconds went' });
    await expect(heading).toBeFocused();
    await expect(section).toHaveAttribute('aria-current', 'location');
    const masthead = await page.getByRole('banner').boundingBox();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(masthead!.height);
    await page.reload();
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });

  test('the original consulting fragment still reaches the section', async ({ page }) => {
    await page.goto('/#how-i-help');
    await expect(page).toHaveURL('/consulting#how-i-help');
    await expect(page.locator('#how-i-help')).toBeFocused();
  });

  test('the keyboard prompt finds a published article and returns focus on escape', async ({ page }) => {
    test.skip(!posts.length, 'Needs a post.');
    await page.goto('/');
    const trigger = page.getByRole('button', { name: /jump to/i });
    await trigger.click();
    const menu = page.getByRole('dialog');
    await expect(menu.getByRole('option', { name: 'Yamiat' })).toHaveCount(1);
    await expect(menu.locator('a[href="/workflow-simulator"]')).toHaveCount(0);
    await menu.getByRole('combobox').fill('qwen');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Control+k');
    await page.getByRole('dialog').getByRole('combobox').fill(posts[0].frontmatter.title);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/blog/${posts[0].slug}$`));
  });

  for (const pageInfo of primaryPages) {
    test(`${pageInfo.path} has stable page semantics`, async ({ page }) => {
      await page.goto(pageInfo.path);

      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: pageInfo.heading })).toBeVisible();
      await expect(page.getByRole('navigation', { name: /main/i })).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
    });
  }

  test('consulting page presents the approved lower-page sections in order', async ({ page }) => {
    await page.goto('/consulting');

    const headings = await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents();
    expect(headings).toEqual([
      'From POS frontend to CRM API',
      'Bring me in when',
      'How I help',
      'Ways to work together',
      'How I work',
      'Questions I get asked',
      'Engagement log',
      "Let's talk",
    ]);
  });

  test('How I help is reachable from every public route with pointer and keyboard', async ({ page }) => {
    for (const route of ['/', '/consulting', '/work', '/contact']) {
      await page.goto(route);
      await page.getByRole('link', { name: 'How I help', exact: true }).click();
      await expect(page).toHaveURL(/\/consulting#how-i-help$/);

      const pointerResult = await page.locator('#how-i-help').evaluate((section) => ({
        top: section.getBoundingClientRect().top,
        activeElementId: document.activeElement?.id,
        focusVisible: section.matches(':focus-visible'),
      }));
      expect(pointerResult.top).toBeCloseTo(96, 0);
      expect(pointerResult.activeElementId).toBe('how-i-help');
      // Only a same-document jump retains pointer modality. On a new
      // document the browser decides whether to highlight the fragment.
      if (route === '/consulting') expect(pointerResult.focusVisible).toBe(false);

      await page.goto(route);
      const navigationLink = page.getByRole('link', { name: 'How I help', exact: true });
      await navigationLink.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/consulting#how-i-help$/);

      const keyboardResult = await page.locator('#how-i-help').evaluate((section) => ({
        top: section.getBoundingClientRect().top,
        activeElementId: document.activeElement?.id,
        focusVisible: section.matches(':focus-visible'),
      }));
      expect(keyboardResult.top).toBeCloseTo(96, 0);
      expect(keyboardResult.activeElementId).toBe('how-i-help');
      expect(keyboardResult.focusVisible).toBe(true);
    }

    await page.goto('/consulting#how-i-help');
    const directEntryResult = await page.locator('#how-i-help').evaluate((section) => ({
      top: section.getBoundingClientRect().top,
      activeElementId: document.activeElement?.id,
      focusVisible: section.matches(':focus-visible'),
    }));
    expect(directEntryResult.top).toBeCloseTo(96, 0);
    expect(directEntryResult.activeElementId).toBe('how-i-help');
    expect(directEntryResult.focusVisible).toBe(true);
  });

  test('browser back after How I help restores the previous view', async ({ page }) => {
    await page.goto('/work');
    await page.evaluate(() => window.scrollTo(0, 320));
    await page.getByRole('link', { name: 'How I help', exact: true }).click();
    await expect(page).toHaveURL(/\/consulting#how-i-help$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/work$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, 320));
    await page.getByRole('link', { name: 'How I help', exact: true }).click();
    await expect(page).toHaveURL(/\/consulting#how-i-help$/);
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1, name: 'clean.dev' })).toBeVisible();
  });

  test('engagement formats state cadence without promising availability', async ({ page }) => {
    await page.goto('/consulting');

    for (const text of [
      'Embedded Technical Lead or Solutions Architect',
      '3–5 days per week · typically 3–9 months',
      'Architecture and Delivery Assessment',
      'usually 5–10 working days',
      'AI-enabled Engineering Advisory',
      'usually 1 day per week or a fixed-scope package',
      'Cadence and duration are agreed per engagement and depend on current availability.',
    ]) {
      await expect(page.getByRole('main').getByText(text, { exact: true })).toBeVisible();
    }
  });

  test('AI trust content states client-approved and reviewable use', async ({ page }) => {
    await page.goto('/consulting');
    await expect(page.getByRole('heading', { level: 3, name: 'How do you use AI in client work?' })).toBeVisible();
    await expect(page.getByText(/only within the client's approved security and data-handling constraints.*keep important actions reviewable/i)).toBeVisible();

    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();
    await expect(page.getByRole('heading', { level: 3, name: 'Wie setzen Sie KI in Kundenprojekten ein?' })).toBeVisible();
    await expect(page.getByText(/nur innerhalb der freigegebenen sicherheits- und datenschutzvorgaben.*halte wichtige aktionen überprüfbar/i)).toBeVisible();
  });

  test('German consulting page matches the approved copy', async ({ page }) => {
    await page.goto('/consulting');
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();

    const headings = await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents();
    expect(headings).toEqual([
      'Vom Kassen-Frontend zur CRM-API',
      'Wann Sie mich dazuholen sollten',
      'Wie ich helfe',
      'Formen der Zusammenarbeit',
      'Wie ich arbeite',
      'Häufige Fragen',
      'Projektauszug',
      'Lassen Sie uns reden',
    ]);
    await expect(page.getByText('Kein Transformationstheater, keine praxisfernen Foliensätze, keine KI-Einführung als Selbstzweck.', { exact: true })).toBeVisible();

    for (const title of [
      'Embedded Technical Lead oder Solutions Architect',
      'Architektur- und Delivery-Assessment',
      'KI-Beratung für Engineering-Teams',
    ]) {
      await expect(page.getByRole('heading', { level: 3, name: title })).toBeVisible();
    }
  });

  test('work page opens with the role, the Douglas decision and a localized dossier download', async ({ page }) => {
    await page.goto('/work');

    await expect(page.getByRole('heading', { level: 1, name: 'Technical Lead and Solutions Architect.' })).toBeVisible();
    const main = page.getByRole('main');
    await expect(main.getByText(/more than 1,200 stores across 14 countries.*shared CRM API/i)).toBeVisible();
    await expect(main.getByRole('link', { name: /email me/i })).toHaveAttribute('href', 'mailto:info@clean.dev');
    let printRequested = false;
    await page.exposeFunction('requestPrint', () => { printRequested = true; });
    await page.evaluate(() => { window.print = Reflect.get(window, 'requestPrint'); });
    await main.getByRole('button', { name: 'Print or save CV as PDF' }).click();
    await expect.poll(() => printRequested).toBe(true);

    const downloadLink = page.getByRole('link', { name: 'Download the English project dossier as Markdown' });
    await expect(downloadLink).toHaveAttribute('href', '/work/dossier?locale=en');
    const englishResponse = await page.request.get('/work/dossier?locale=en');
    expect(englishResponse.headers()['content-type']).toBe('text/markdown; charset=utf-8');
    expect(englishResponse.headers()['content-disposition']).toContain('martin-trenker-project-dossier-en.md');
    const englishDossier = await englishResponse.text();
    expect(englishDossier).toContain('# Project dossier: Martin Trenker');
    expect(englishDossier).toContain('## Recent projects');

    const selectedProjectsSection = page.getByRole('heading', { level: 2, name: 'Selected projects' }).locator('xpath=ancestor::section[1]');
    const selectedCompanies = await selectedProjectsSection.getByRole('heading', { level: 3 }).allTextContents();
    expect(selectedCompanies).toEqual(['Douglas GmbH', 'Oetker Digital GmbH', 'Fielmann AG']);
    await expect(selectedProjectsSection.getByText(/redirect service that could scale independently/)).toBeVisible();
    await expect(selectedProjectsSection.getByRole('blockquote')).toHaveCount(1);
    await expect(selectedProjectsSection.getByRole('blockquote')).toContainText('how the team continues to work today');
    const privateDetails = /caller’s permissions|Another developer had to approve|produktive Beitragende|Rechten des jeweiligen Nutzers|musste ein zweiter Entwickler|productive contributors within weeks/i;
    expect(englishDossier).not.toMatch(privateDetails);
    await expect(main).not.toContainText(privateDetails);
    await expect(main.getByRole('heading', { level: 2, name: 'Systems I build and run' })).toBeVisible();
    // Own production systems come before the chronology, not after it.
    const sectionOrder = await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents();
    expect(sectionOrder.indexOf('Systems I build and run')).toBeLessThan(sectionOrder.indexOf('Project timeline'));
    expect(sectionOrder.indexOf('Selected projects')).toBeLessThan(sectionOrder.indexOf('Systems I build and run'));
    await expect(page.getByText(/issue-scoped agent → isolated worktree → deterministic test and build gates → human-reviewed pull request/i).first()).toBeVisible();

    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();

    await expect(page.getByRole('heading', { level: 1, name: 'Technical Lead und Solutions Architect.' })).toBeVisible();
    await expect(main.getByText(/über 1.200 Filialen in 14 Ländern.*gemeinsame CRM-API/i)).toBeVisible();
    await expect(main.getByRole('button', { name: /Lebenslauf drucken/ })).toBeVisible();
    const germanDownload = page.getByRole('link', { name: 'Deutsches Projektdossier als Markdown herunterladen' });
    await expect(germanDownload).toHaveAttribute('href', '/work/dossier?locale=de');
    const germanResponse = await page.request.get('/work/dossier?locale=de');
    expect(germanResponse.headers()['content-language']).toBe('de');
    const germanDossier = await germanResponse.text();
    expect(germanDossier).toContain('# Projektdossier: Martin Trenker');
    expect(germanDossier).not.toMatch(privateDetails);
    await expect(main).not.toContainText(privateDetails);
  });

  test('project timeline reaches earlier roles and their details by keyboard', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('link', { name: /project timeline/i }).click();
    await expect(page).toHaveURL(/\/work#timeline$/);
    const timeline = page.locator('#timeline');
    const firstJob = timeline.locator('summary').filter({ hasText: 'Siemens AG' });
    await expect(firstJob).toBeHidden();
    await timeline.getByText(/Earlier projects/).focus();
    await page.keyboard.press('Enter');
    await expect(firstJob).toBeVisible();
    await firstJob.focus();
    await page.keyboard.press('Space');
    await expect(timeline.getByText(/built and maintained internal web portals/i)).toBeVisible();
  });

  test('contact offers the localized Proton booking action without replacing the form', async ({ page }) => {
    await page.goto('/contact');

    const englishBooking = page.getByRole('link', {
      name: 'Book an introductory call in Proton Calendar (opens in a new tab)',
    });
    await expect(englishBooking).toBeVisible();
    await expect(englishBooking).toHaveAttribute('href', protonBookingUrl);
    await expect(englishBooking).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('button', { name: 'Send project context' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Engagement type (optional)' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Not sure yet' })).toHaveCount(1);

    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();

    const germanBooking = page.getByRole('link', {
      name: 'Erstgespräch in Proton Calendar buchen (öffnet in einem neuen Tab)',
    });
    await expect(germanBooking).toBeVisible();
    await expect(germanBooking).toHaveAttribute('href', protonBookingUrl);
    await expect(page.getByRole('button', { name: 'Projektkontext senden' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Engagement-Art (optional)' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Noch nicht sicher' })).toHaveCount(1);
  });

  test('the empty blog is excluded from search indexing', async ({ page }) => {
    test.skip(posts.length > 0, 'Only applies while the blog is empty.');
    await page.goto('/blog');

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('Douglas is one targetable progression case in English and German', async ({ page }) => {
    await page.goto('/consulting');
    const douglasLink = page.getByRole('link', { name: 'Douglas', exact: true }).first();
    await expect(douglasLink).toHaveAttribute('href', '/work#douglas');
    await douglasLink.click();
    await expect(page).toHaveURL(/\/work#douglas$/);

    const workCase = page.locator('#douglas');
    await expect(workCase).toHaveCount(1);
    const [caseBox, headerBox] = await Promise.all([workCase.boundingBox(), page.getByRole('banner').boundingBox()]);
    expect(caseBox).not.toBeNull();
    expect(headerBox).not.toBeNull();
    expect(caseBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height);
    await expect(workCase.getByRole('heading', { level: 3, name: 'Douglas GmbH' })).toBeVisible();
    await expect(workCase.getByText('React Expert → Technical Lead → Solutions Architect', { exact: true })).toBeVisible();
    await workCase.getByText('Engineering decisions and results').click();
    await expect(workCase.getByRole('heading', { name: 'Why a separate C#/.NET API' })).toBeVisible();
    await expect(workCase.getByRole('heading', { name: 'Releasing while the shops were open' })).toBeVisible();
    await expect(workCase.getByText(/instead of restarting the till/)).toBeVisible();
    await expect(workCase.getByText(/Measured fact|Unmeasured observation/)).toHaveCount(0);
    await expect(workCase.getByText(/Our team shipped REST and tried GraphQL outside production/)).toBeVisible();
    await expect(workCase.getByText(/I designed the shared C#\/.NET API/i)).toBeVisible();
    await expect(workCase.getByText(/CLI.*Jira, Confluence and Azure DevOps/i)).toBeVisible();
    await expect(workCase.getByText(/picked up c#\/\.net/i)).toHaveCount(0);

    const more = workCase.getByText('More from the Douglas team');
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(workCase.getByRole('blockquote')).toHaveCount(4);
    for (const name of ['Christoph Meier', 'Johannes', 'Shafeeq Barram', 'Niklas Rulec']) {
      const link = workCase.getByRole('link', { name });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/martin-trenker-193449291/details/recommendations/');
    }

    const caseAxeResults = await new AxeBuilder({ page })
      .include('#douglas')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(caseAxeResults.violations).toEqual([]);

    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();

    await expect(workCase.getByText('React-Experte → Technical Lead → Solutions Architect', { exact: true })).toBeVisible();
    await workCase.getByText('Weitere Stimmen aus dem Douglas-Team').click();
    await expect(workCase.locator('figure[lang="en"] blockquote:visible')).toHaveCount(4);
    await workCase.getByText('Technische Entscheidungen und Ergebnisse').click();
    await expect(workCase.getByRole('heading', { name: 'Updates während der Öffnungszeiten' })).toBeVisible();
    await expect(workCase.getByText(/GraphQL blieb ein Experiment/)).toBeVisible();
    await expect(workCase.getByText(/Gemessener Fakt|Unquantifizierte Beobachtung/)).toHaveCount(0);
    await expect(workCase.getByText(/gemeinsame C#\/.NET-API entworfen/i)).toBeVisible();
    await expect(workCase.getByText(/C#\/\.NET im laufenden Projekt gelernt/i)).toHaveCount(0);
  });

  test('German positioning preserves the approved commercial facts', async ({ page }) => {
    await page.goto('/consulting');
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: page.url() }]);
    await page.reload();

    await expect(page.getByRole('heading', { level: 1, name: /ich verbessere digitale systeme und produkte/i })).toBeVisible();
    await expect(page.getByText(/verfügbar · 2–5 tage\/woche · deutsch und englisch/i).first()).toBeVisible();

    for (const name of [/projekt besprechen/i, /projekte ansehen/i]) {
      const action = page.getByRole('link', { name }).first();
      await expect(action).toBeVisible();
      const box = await action.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight));
    }
  });

  test('skip link moves keyboard users to the main content', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /skip to main content/i });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main-content$/);
  });

  for (const theme of siteThemes) {
    test(`contact accessibility, presentation, and keyboard focus remain intact in ${theme} theme`, async ({ page }) => {
      await useSiteTheme(page, theme);
      await page.goto('/contact');

      const booking = page.getByRole('link', { name: /book an introductory call in proton calendar/i });
      const name = page.getByRole('textbox', { name: /name/i });
      const email = page.getByRole('textbox', { name: /email/i });
      const message = page.getByRole('textbox', { name: /message/i });
      const company = page.getByRole('textbox', { name: /company \(optional\)/i });
      const desiredStart = page.getByLabel(/desired start date \(optional\)/i);
      const expectedDays = page.getByRole('textbox', { name: /expected days per week \(optional\)/i });
      const onsiteModel = page.getByRole('textbox', { name: /onsite model \(optional\)/i });
      const engagementType = page.getByRole('combobox', { name: /engagement type \(optional\)/i });
      const budgetRange = page.getByRole('textbox', { name: /budget or rate range \(optional\)/i });
      const submit = page.getByRole('button', { name: /send project context/i });
      const controls = [
        booking,
        name,
        email,
        message,
        company,
        desiredStart,
        expectedDays,
        onsiteModel,
        engagementType,
        budgetRange,
        submit,
      ];

      for (const field of [name, email, message]) {
        await expect(field).toBeVisible();
        await expect(field).toHaveAttribute('required', '');
      }
      await expect(submit).toBeVisible();

      const presentation = await page.evaluate(() => {
        const rootStyles = getComputedStyle(document.documentElement);
        const resolveColour = (property: string) => {
          const probe = document.createElement('span');
          probe.style.color = `var(${property})`;
          document.body.append(probe);
          const colour = getComputedStyle(probe).color;
          probe.remove();
          return colour;
        };
        const firstField = document.querySelector<HTMLInputElement>('#name')!;
        const firstLabel = document.querySelector<HTMLLabelElement>('label[for="name"]')!;
        const button = document.querySelector<HTMLButtonElement>('button[type="submit"]')!;

        return {
          theme: document.documentElement.dataset.siteTheme,
          fieldBackground: getComputedStyle(firstField).backgroundColor,
          fieldText: getComputedStyle(firstField).color,
          labelText: getComputedStyle(firstLabel).color,
          buttonBackground: getComputedStyle(button).backgroundColor,
          buttonText: getComputedStyle(button).color,
          siteBackground: resolveColour('--site-bg'),
          siteInk: resolveColour('--site-ink'),
          siteRust: resolveColour('--site-rust'),
          colourScheme: rootStyles.colorScheme,
        };
      });

      expect(presentation).toMatchObject({
        theme,
        fieldBackground: presentation.siteBackground,
        fieldText: presentation.siteInk,
        labelText: presentation.siteInk,
        buttonBackground: presentation.siteRust,
        buttonText: presentation.siteBackground,
        colourScheme: theme,
      });

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .disableRules(['landmark-unique'])
        .analyze();
      expect(axeResults.violations).toEqual([]);

      for (const control of controls) {
        for (let attempt = 0; attempt < 20; attempt += 1) {
          if (await control.evaluate((element) => document.activeElement === element)) break;
          await page.keyboard.press('Tab');
        }
        await expect(control).toBeFocused();
        await expect.poll(() => control.evaluate((element) => getComputedStyle(element).boxShadow))
          .not.toBe('none');
      }

      await name.fill('A11y Tester');
      await email.fill('tester@example.com');
      await message.fill('Checking the form semantics from a real browser.');

      await expect(name).toHaveValue('A11y Tester');
      await expect(email).toHaveValue('tester@example.com');
      await expect(message).toHaveValue(/real browser/);
      await expect(page.getByRole('main').getByRole('link', { name: /privacy policy/i })).toBeVisible();
    });
  }
});
