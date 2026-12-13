import { expect, test } from '@playwright/test';
import { getAllPosts } from '../src/lib/blog';

const posts = getAllPosts();

const publicRoutes = [
  { path: '/', canonical: 'https://clean.dev/' },
  { path: '/consulting', canonical: 'https://clean.dev/consulting' },
  { path: '/work', canonical: 'https://clean.dev/work' },
  { path: '/contact', canonical: 'https://clean.dev/contact' },
  { path: '/blog', canonical: 'https://clean.dev/blog' },
  { path: '/imprint', canonical: 'https://clean.dev/imprint' },
  { path: '/privacy', canonical: 'https://clean.dev/privacy' },
];

const germanMetadata = [
  {
    path: '/',
    title: 'Martin Trenker · clean.dev',
    description: 'Experimente und Artikel über Softwareentwicklung, von Arbeitsabläufen im Team bis zu lokaler KI. Ausgewählte Projekte von Martin Trenker.',
  },
  {
    path: '/consulting',
    title: 'Martin Trenker · Technical Lead und Solutions Architect · München und remote im DACH-Raum',
    description: 'Technical Lead und Solutions Architect in München und remote im DACH-Raum. Ich modernisiere Architektur, verbessere Delivery und halte KI-Workflows überprüfbar.',
  },
  {
    path: '/work',
    title: 'Ausgewählte Projekte und Projekthistorie | clean.dev',
    description: 'Vom React-Experten zum Technical Lead und Solutions Architect, inklusive der POS-/CRM-Modernisierung bei Douglas in über 1.200 Filialen.',
  },
  {
    path: '/contact',
    title: 'Projektanfrage | clean.dev',
    description: 'Schicken Sie Martin Trenker den Kontext Ihres Projekts oder buchen Sie ein Erstgespräch. Direkte Einschätzung zur Passung, kein Verkaufsgespräch.',
  },
  {
    path: '/blog',
    title: 'Artikel | clean.dev',
    description: 'Persönliche Notizen zu Software und lokaler KI: kleine Experimente und was mir dabei aufgefallen ist.',
  },
];

test('robots.txt is a valid production response', async ({ request }) => {
  const response = await request.get('/robots.txt');
  const body = await response.text();

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  expect(body).toContain('Sitemap: https://clean.dev/sitemap.xml');
  expect(body).toContain('Disallow: /api/');
  expect(body).not.toContain('Disallow: /blog');
});

test('sitemap.xml lists exactly the public routes', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  const body = await response.text();
  const locations = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expectedLocations = [
    ...publicRoutes
      .filter(({ path }) => path !== '/blog')
      .map(({ canonical }) => canonical),
    ...(posts.length > 0
      ? [
          'https://clean.dev/blog',
          ...posts.map((post) => `https://clean.dev/blog/${post.slug}`),
        ]
      : []),
  ];

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');
  expect(locations).toEqual(expectedLocations);
  expect(body).not.toContain('<changefreq>');
  expect(body).not.toContain('<priority>');
  expect([...body.matchAll(/<lastmod>/g)]).toHaveLength(posts.length);
});

test('public routes carry correct canonical and Open Graph URLs', async ({ page }) => {
  for (const route of publicRoutes) {
    await page.goto(route.path);

    const renderedCanonical = route.path === '/' ? 'https://clean.dev' : route.canonical;
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', renderedCanonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', renderedCanonical);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/clean\.dev\//);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', /^https:\/\/clean\.dev\//);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  }
});

test('German pages carry the approved German metadata', async ({ context, page }) => {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'de', domain: '127.0.0.1', path: '/' }]);

  for (const route of germanMetadata) {
    await page.goto(route.path);
    expect(await page.title()).toBe(route.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', route.description);
  }
});

test('crawlers without a locale cookie receive English', async ({ request }) => {
  const response = await request.get('/', { headers: { 'Accept-Language': 'de-DE' } });
  const body = await response.text();

  expect(body).toContain('<title>Martin Trenker · clean.dev</title>');
});

test('the shared social image renders at the required size', async ({ page, request }) => {
  await page.goto('/');
  const imageUrl = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(imageUrl).toBeTruthy();

  const imagePath = new URL(imageUrl!).pathname + new URL(imageUrl!).search;
  const response = await request.get(imagePath);
  const image = await response.body();

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/png');
  expect(image.readUInt32BE(16)).toBe(1200);
  expect(image.readUInt32BE(20)).toBe(630);
});

test('the empty blog stays out of the index', async ({ page }) => {
  test.skip(posts.length > 0, 'Only applies while the blog is empty.');
  await page.goto('/blog');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveCount(0);
});

test('the blog index lead, metadata and RSS channel share one description', async ({ page, request }) => {
  await page.goto('/blog');
  const description = await page.locator('meta[name="description"]').getAttribute('content');

  expect(description).toBe('Personal notes on software and local AI: small experiments and what I noticed along the way.');
  await expect(page.getByRole('main').getByText(description!, { exact: true })).toBeVisible();
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description!);

  const feed = await (await request.get('/blog/rss.xml')).text();
  expect(feed).toContain(`<description>${description}</description>`);
});

test('a populated blog is indexable and advertises its feed', async ({ page }) => {
  test.skip(posts.length === 0, 'Activates when the first article is published.');
  await page.goto('/blog');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute(
    'href',
    'https://clean.dev/blog/rss.xml',
  );
});

test('an unknown article slug returns a noindex 404', async ({ page }) => {
  const response = await page.goto('/blog/not-a-published-article');

  expect(response?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('private and utility surfaces are not indexable', async ({ page, request }) => {
  for (const path of ['/reviews/not-a-real-token', '/docs-editor', '/workflow-simulator']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  }

  for (const path of ['/blog/rss.xml', '/work/dossier']) {
    const response = await request.get(path);
    expect(response.headers()['x-robots-tag']).toContain('noindex');
  }
});

test('the site graph is one non-contradictory entity set', async ({ context, page }) => {
  await page.goto('/');
  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  const englishJson = await scripts.textContent();
  const parsed = JSON.parse(englishJson!);
  const graph = parsed['@graph'];

  expect(graph.map((node: { '@id': string }) => node['@id'])).toEqual([
    'https://clean.dev/#martin-trenker',
    'https://clean.dev/#clean-dev',
  ]);
  expect(graph[0].jobTitle).toBe('Technical Lead and Solutions Architect');

  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'de', domain: '127.0.0.1', path: '/' }]);
  await page.goto('/');
  expect(await page.locator('script[type="application/ld+json"]').textContent()).toBe(englishJson);
});

test('retired backoffice routes are unavailable, not sign-in redirects', async ({ request }) => {
  for (const path of ['/admin', '/clients', '/invoices', '/invoices/00000000-0000-0000-0000-000000000001', '/time', '/settings', '/bill', '/api/admin/migrate']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(response.headers().location, path).toBeUndefined();
  }

  const migration = await request.post('/api/admin/migrate', { maxRedirects: 0 });
  expect(migration.status()).toBe(404);
});

test('published articles expose complete metadata and Article structured data', async ({ page }) => {
  test.skip(posts.length === 0, 'Activates when the first article is published by #84.');
  const post = posts[0];

  await page.goto(`/blog/${post.slug}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://clean.dev/blog/${post.slug}`);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="article:published_time"]')).toHaveCount(1);
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute('href', 'https://clean.dev/blog/rss.xml');

  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(2);
  const article = JSON.parse((await scripts.nth(1).textContent())!);
  expect(article['@type']).toBe('Article');
  expect(article.author).toEqual({ '@id': 'https://clean.dev/#martin-trenker' });
  expect(article.publisher).toEqual({ '@id': 'https://clean.dev/#clean-dev' });
});

test('every article names one reachable share image in Open Graph, Twitter and JSON-LD', async ({ request }) => {
  test.skip(posts.length === 0, 'Activates when the first article is published by #84.');

  for (const post of posts) {
    // Anonymous, cookie-less fetch of the server-rendered HTML, as a link unfurler sees it.
    const html = await (await request.get(`/blog/${post.slug}`)).text();
    const meta = (attribute: string, name: string) => {
      const values = [...html.matchAll(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`, 'g'))].map((match) => match[1]);
      expect(values, `${post.slug} ${name}`).toHaveLength(1);
      return values[0];
    };
    const ogImage = meta('property', 'og:image');
    const articleJson = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map((match) => JSON.parse(match[1]))
      .find((node) => node['@type'] === 'Article');

    expect(ogImage).toMatch(/^https:\/\/clean\.dev\//);
    expect(meta('name', 'twitter:image')).toBe(ogImage);
    expect(articleJson.image).toBe(ogImage);
    expect(meta('property', 'og:image:alt').length).toBeGreaterThan(0);
    expect(meta('property', 'og:image:width')).toBe('1200');
    expect(meta('property', 'og:image:height')).toBe('630');

    const imageUrl = new URL(ogImage);
    const response = await request.get(imageUrl.pathname + imageUrl.search);
    const image = await response.body();
    expect(response.status(), ogImage).toBe(200);
    expect(response.headers()['content-type']).toContain('image/png');
    expect(image.readUInt32BE(16)).toBe(1200);
    expect(image.readUInt32BE(20)).toBe(630);
  }
});

test('articles without a share card do not serve one', async ({ request }) => {
  expect((await request.get('/blog/not-a-published-article/share.png')).status()).toBe(404);
});
