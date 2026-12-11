'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { classifyReferrer } from '@/lib/insights/referral';
import { isDocumentEntry } from '@/lib/insights/route-memory';

export const BEACON_PATH = '/beacon/v1/view';

const privacySignalSet = () => {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
};

/**
 * Sends one request when an article is shown. The server renders this only
 * when collection is enabled and the visitor is not a signed-in admin.
 * No cookies, storage, identifiers, retries or response handling.
 */
export const ArticleViewBeacon = ({ articleId }: { articleId: string }) => {
  const pathname = usePathname();

  useEffect(() => {
    if (privacySignalSet()) return;
    // Decide now: once the effect has run, a later navigation changes the answer.
    const referral = isDocumentEntry(pathname) ? classifyReferrer(document.referrer) : 'internal';
    const send = () => {
      fetch(BEACON_PATH, {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: articleId, r: referral }),
      }).catch(() => {});
    };

    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) {
      document.addEventListener('prerenderingchange', send, { once: true });
      return () => document.removeEventListener('prerenderingchange', send);
    }
    send();
    // Only the article identity re-arms the beacon; pathname follows it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId]);

  return null;
};
