'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/locale';

type SiteTheme = 'dark' | 'light';
type ThemePreference = 'system' | SiteTheme;

const STORAGE_KEY = 'clean.dev.site-theme';
const QUERY = '(prefers-color-scheme: light)';

const systemTheme = (): SiteTheme => (
  window.matchMedia(QUERY).matches ? 'light' : 'dark'
);

const resolveTheme = (preference: ThemePreference): SiteTheme => (
  preference === 'system' ? systemTheme() : preference
);

const applyTheme = (preference: ThemePreference) => {
  const resolved = resolveTheme(preference);
  document.documentElement.dataset.siteTheme = resolved;
  document.documentElement.dataset.siteThemePreference = preference;
  return resolved;
};

const readPreference = (): ThemePreference => {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'system';
};

const themeNames = {
  en: { light: 'light', dark: 'dark', system: 'system' },
  de: { light: 'hell', dark: 'dunkel', system: 'System' },
};

export const ThemeToggle = ({ locale = 'en' }: { locale?: Locale }) => {
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [theme, setTheme] = useState<SiteTheme>('dark');

  useEffect(() => {
    const initialPreference = readPreference();
    setPreference(initialPreference);
    setTheme(applyTheme(initialPreference));

    const media = window.matchMedia(QUERY);
    const handleChange = () => {
      setPreference((current) => {
        if (current === 'system') setTheme(applyTheme('system'));
        return current;
      });
    };

    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const nextPreference: ThemePreference = preference === 'system'
    ? 'light'
    : preference === 'light'
      ? 'dark'
      : 'system';

  const names = themeNames[locale];
  const current = preference === 'system' ? `${names.system} · ${names[theme]}` : names[preference];
  const label = locale === 'de'
    ? `Darstellung: ${current}. Zu „${names[nextPreference]}“ wechseln`
    : `Theme: ${current}. Switch to ${names[nextPreference]} mode`;

  return (
    <button
      type="button"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--site-rule)] bg-[var(--site-panel)] px-3 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--site-ink-sec)] shadow-[0_12px_40px_rgba(0,0,0,0.18)] transition hover:bg-[var(--site-rule)] hover:text-[var(--site-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-rust)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--site-bg)]"
      onClick={() => {
        setPreference(nextPreference);
        setTheme(applyTheme(nextPreference));
        if (nextPreference === 'system') {
          window.localStorage.removeItem(STORAGE_KEY);
        } else {
          window.localStorage.setItem(STORAGE_KEY, nextPreference);
        }
      }}
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true" className="text-sm leading-none">{preference === 'system' ? '◐' : theme === 'dark' ? '☾' : '☀'}</span>
      <span className="hidden sm:inline">{names[preference]}</span>
    </button>
  );
};
