'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { noteRoute } from '@/lib/insights/route-memory';

/** Records in-app navigations in memory so article views can tell entry from internal moves. Sends nothing. */
export const RouteTracker = () => {
  const pathname = usePathname();
  useEffect(() => {
    noteRoute(pathname);
  }, [pathname]);
  return null;
};
