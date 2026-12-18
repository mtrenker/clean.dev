'use client';

import { useEffect, useState } from 'react';

export function PrintCvButton({ label }: { label: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return <button type="button" disabled={!ready} onClick={() => window.print()}>{label}</button>;
}
