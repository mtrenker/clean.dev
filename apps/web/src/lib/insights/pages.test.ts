import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { getAllPosts } from '@/lib/blog';
import { ARTICLE_PREFIX, STATIC_PAGES } from './catalog';
import { getPageCatalog } from './pages';

const APP_DIR = path.join(__dirname, '../../app');

/** Routes with a page that are deliberately not counted. */
const EXCLUDED_ROUTES: Record<string, string> = {
  '/admin/insights': 'admin only',
  '/reviews/[token]': 'personal review link; the token must never leave the browser',
};
const ARTICLE_ROUTE = '/blog/[slug]';

const appRoutes = (dir = APP_DIR): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name.startsWith('_') ? [] : appRoutes(full);
    if (entry.name !== 'page.tsx') return [];
    const segments = path.relative(APP_DIR, dir).split(path.sep).filter((s) => s && !/^\(.*\)$/.test(s));
    return [`/${segments.join('/')}`];
  });

describe('page catalog', () => {
  it('lists every public app route or excludes it on purpose', () => {
    const catalogued = new Set(STATIC_PAGES.map((page) => page.id));
    const unaccounted = appRoutes().filter(
      (route) => !catalogued.has(route) && !(route in EXCLUDED_ROUTES) && route !== ARTICLE_ROUTE,
    );
    expect(unaccounted).toEqual([]);
  });

  it('only lists static pages that exist, once each', () => {
    const routes = new Set(appRoutes());
    const ids = STATIC_PAGES.map((page) => page.id);
    expect(ids.filter((id) => !routes.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith(ARTICLE_PREFIX))).toBe(false);
  });

  it('only has post filenames the collector accepts as article slugs', () => {
    // Mirrors articleSlugPattern in apps/insights-collector/config.go, which refuses to start otherwise.
    const invalid = getAllPosts().map((post) => post.slug).filter((slug) => !/^[a-z0-9][a-z0-9-]{0,99}$/.test(slug));
    expect(invalid).toEqual([]);
  });

  it('adds every published article under its title', () => {
    const catalog = getPageCatalog();
    for (const post of getAllPosts()) {
      expect(catalog).toContainEqual({ id: `/blog/${post.slug}`, label: post.frontmatter.title });
    }
    expect(catalog.map((page) => page.id)).not.toContain('/admin/insights');
  });
});
