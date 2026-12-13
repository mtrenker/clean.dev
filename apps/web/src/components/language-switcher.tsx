'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { setLocale } from '@/lib/locale-actions';
import { SUPPORTED_LOCALES, type Locale } from '@/lib/locale';

interface LanguageSwitcherProps {
  currentLocale: Locale;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ currentLocale }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSwitch = (locale: Locale) => {
    if (locale === currentLocale) return;
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  };

  return (
    <div
      className="flex items-center gap-1 rounded-full border border-[var(--site-rule)] bg-[var(--site-panel)] p-1 text-xs shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
      role="group"
      aria-label={currentLocale === 'de' ? 'Sprache' : 'Language'}
    >
      {SUPPORTED_LOCALES.map((locale) => (
        <button
          key={locale}
          lang={locale}
          aria-label={locale === 'de' ? 'Deutsch' : 'English'}
          type="button"
          disabled={isPending}
          onClick={() => handleSwitch(locale)}
          className={[
            'inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-colors',
            locale === currentLocale
              ? 'bg-[var(--site-rust)] !text-[var(--site-bg)] shadow-[0_0_0_1px_rgba(217,110,63,0.34)]'
              : 'text-[var(--site-ink-sec)] hover:bg-[var(--site-rule)] hover:text-[var(--site-ink)]',
          ].join(' ')}
          aria-current={locale === currentLocale ? 'true' : undefined}
        >
          {locale}
        </button>
      ))}
    </div>
  );
};
