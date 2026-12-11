/**
 * Remembers, for the current document only, where it was entered and whether
 * a client-side navigation has happened since. Nothing here is stored,
 * identified or sent; a reload starts over.
 *
 * Why: document.referrer describes how the document was entered. After the
 * reader moves from the homepage to an article inside the app, the referrer
 * still names the search engine that brought them to the homepage.
 */
type RouteMemory = { entryPath: string | null; lastPath: string | null; navigated: boolean };

const memory: RouteMemory = { entryPath: null, lastPath: null, navigated: false };

export const noteRoute = (pathname: string) => {
  if (memory.entryPath === null) memory.entryPath = pathname;
  else if (pathname !== memory.lastPath) memory.navigated = true;
  memory.lastPath = pathname;
};

/**
 * True when the page at `pathname` is the page the document was entered on
 * and no in-app navigation has happened. Works whichever of the route
 * tracker and the article effect runs first.
 */
export const isDocumentEntry = (pathname: string) =>
  memory.entryPath === null || (memory.entryPath === pathname && !memory.navigated);

export const resetRouteMemoryForTests = () => {
  memory.entryPath = null;
  memory.lastPath = null;
  memory.navigated = false;
};
