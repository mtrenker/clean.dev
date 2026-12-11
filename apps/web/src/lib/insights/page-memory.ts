/**
 * Remembers the last pathname of the current document, in module memory only.
 * Nothing here is stored, identified or sent; a reload starts over.
 *
 * Why: document.referrer describes how the document was entered. After the
 * reader moves from the homepage to another page inside the app, the referrer
 * still names the search engine that brought them to the homepage.
 */
let lastPathname: string | null = null;

export type PageVisit = 'entry' | 'navigation';

/**
 * Notes that `pathname` is shown. Returns 'entry' for the first page of the
 * document, 'navigation' for a different page after that, and null when the
 * pathname has not changed (query or hash change, refresh, re-render), which
 * is not a new view.
 */
export const notePathname = (pathname: string): PageVisit | null => {
  if (pathname === lastPathname) return null;
  const visit: PageVisit = lastPathname === null ? 'entry' : 'navigation';
  lastPathname = pathname;
  return visit;
};

export const resetPageMemoryForTests = () => {
  lastPathname = null;
};
