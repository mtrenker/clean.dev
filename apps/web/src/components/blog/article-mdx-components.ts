import { ResponseTimeFigure } from './response-time-figure';
import { ScrollTable } from './scroll-table';

/**
 * Components available inside article MDX. MDX expressions are blocked
 * (next-mdx-remote v6 `blockJS`), so components take string props only and
 * figures own their data. Tailwind does not scan content/posts, so MDX should
 * not carry utility classes.
 */
export const articleMdxComponents = {
  ResponseTimeFigure,
  ScrollTable,
};
