import { getAllPosts } from '@/lib/blog';
import { STATIC_PAGES, articlePage, type CatalogPage } from './catalog';

/** Static pages, then every published article. See catalog.ts. */
export const getPageCatalog = (): CatalogPage[] => [
  ...STATIC_PAGES,
  ...getAllPosts().map((post) => articlePage(post.slug, post.frontmatter.title)),
];
