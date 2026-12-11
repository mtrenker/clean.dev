import sitePages from './site-pages.json';

/**
 * The page catalog: the only pages whose views are counted. A page ID is the
 * page's canonical path. The collector image is built from the same sources
 * (site-pages.json as-is, plus content/posts), so both sides agree on it.
 *
 * - Static pages: add a line to site-pages.json. A test fails when an app
 *   route is neither listed there nor excluded in pages.test.ts.
 * - Articles: publishing a post adds `/blog/<slug>`; nothing else to edit.
 *
 * This module has no server dependencies; getPageCatalog (pages.ts) adds the
 * published articles on the server.
 */
export type CatalogPage = { id: string; label: string };

export const ARTICLE_PREFIX = '/blog/';

export const STATIC_PAGES: readonly CatalogPage[] = sitePages;

export const articlePage = (slug: string, title: string): CatalogPage => ({ id: `${ARTICLE_PREFIX}${slug}`, label: title });
