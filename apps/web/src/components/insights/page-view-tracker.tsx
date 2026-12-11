'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { classifyReferrer } from '@/lib/insights/referral';
import { notePathname } from '@/lib/insights/page-memory';

export const BEACON_PATH = '/beacon/v1/view';

const privacySignalSet = () => {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
};

const sendView = (pageId: string, referral: string) => {
  fetch(BEACON_PATH, {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ p: pageId, r: referral }),
  }).catch(() => {});
};

type Props = {
  /** Catalog page IDs. A pathname that is not exactly one of them sends nothing. */
  pageIds: readonly string[];
};

/**
 * Sends one request per page view: the document's first page and every later
 * change of pathname. The root layout renders it only when collection is
 * enabled and the visitor is not a signed-in admin. Only the catalog ID and
 * the referral category leave the browser; no cookies, storage, identifiers,
 * retries or response handling.
 */
export const PageViewTracker = ({ pageIds }: Props) => {
  const pathname = usePathname();

  useEffect(() => {
    // Every pathname is noted, counted or not, so leaving a 404 or an
    // excluded page still makes the next page an in-app navigation.
    const visit = notePathname(pathname);
    if (visit === null || !pageIds.includes(pathname) || privacySignalSet()) return;

    const referral = visit === 'entry' ? classifyReferrer(document.referrer) : 'internal';
    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) {
      // A prerendered page counts once it is actually shown.
      document.addEventListener('prerenderingchange', () => sendView(pathname, referral), { once: true });
      return;
    }
    sendView(pathname, referral);
    // pageIds is the same catalog for the whole document; only navigation re-arms this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
};
