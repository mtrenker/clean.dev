import type { ReactNode } from 'react';

/** Keyboard-reachable horizontal scroll for wide article tables. */
export const ScrollTable = ({ label, children }: { label: string; children: ReactNode }) => (
  // Contain absolutely positioned screen-reader text within the scroller.
  <div className="relative overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
    {children}
  </div>
);
