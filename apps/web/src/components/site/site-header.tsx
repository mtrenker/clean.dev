'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { AppNavigation } from '@/components/ui/navigation';
import { comparisonPath, Skyline } from '@/components/home/skyline';
import { LanguageSwitcher } from '@/components/language-switcher';
import type { Locale } from '@/lib/locale';
import { ThemeToggle } from './theme-toggle';
import './site-header.css';

type Destination = { href: string; label: string; lang?: string };

function JumpMenu({ links, locale }: { links: Destination[]; locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const intl = useIntl();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const matches = links.filter(({ label, href }) =>
    `${label} ${href}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const title = intl.formatMessage({ id: 'sky.jump' });

  function open() {
    setQuery('');
    setIndex(0);
    dialog.current?.showModal();
    dialog.current?.querySelector('input')?.focus();
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return (
    <>
      <button
        className="jump-trigger"
        aria-label={title}
        aria-keyshortcuts="Control+k Meta+k"
        aria-haspopup="dialog"
        title={`${title} (Ctrl + K)`}
        onClick={open}
      >
        <span aria-hidden="true">&gt;_</span>
      </button>
      <dialog
        ref={dialog}
        className="jump-menu"
        aria-label={title}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="jump-query">
            <input
              type="search"
              value={query}
              aria-label={title}
              placeholder={title}
              role="combobox"
              aria-expanded="true"
              aria-controls="destinations"
              aria-autocomplete="list"
              aria-activedescendant={matches[index] ? `destination-${index}` : undefined}
              onChange={(event) => {
                setQuery(event.target.value);
                setIndex(0);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Escape') {
                  event.preventDefault();
                  dialog.current?.close();
                  return;
                }
                if (!matches.length) return;
                if (event.key === 'Enter') {
                  // Closing the dialog restores focus to its trigger. Don't activate it again in Firefox.
                  event.preventDefault();
                  dialog.current?.querySelector<HTMLAnchorElement>(`#destination-${index}`)?.click();
                  return;
                }
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                event.preventDefault();
                const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
                setIndex(next);
                dialog.current?.querySelector(`#destination-${next}`)?.scrollIntoView({ block: 'nearest' });
              }}
            />
            <button
              onClick={() => dialog.current?.close()}
              aria-label={intl.formatMessage({ id: 'sky.close' })}
            >
              Esc
            </button>
          </div>
          <div id="destinations" role="listbox" aria-label={title}>
            {matches.map(({ href, label, lang }, i) => (
              <a
                key={href}
                href={href}
                lang={lang}
                id={`destination-${i}`}
                role="option"
                aria-selected={i === index}
                tabIndex={-1}
                onClick={() => dialog.current?.close()}
              >
                {label}
              </a>
            ))}
          </div>
          {!matches.length && <p role="status">{intl.formatMessage({ id: 'sky.empty' })}</p>}
          <div className="jump-settings">
            <LanguageSwitcher currentLocale={locale} />
            <ThemeToggle locale={locale} />
          </div>
        </div>
      </dialog>
    </>
  );
}

export function SiteHeader({ locale, articles }: { locale: Locale; articles: Destination[] }) {
  const path = usePathname();
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const navigation = [
    ...(articles.length ? [{ href: '/blog', label: t('nav.articles') }] : []),
    { href: '/work', label: t('nav.work') },
    { href: '/contact', label: t('nav.contact') },
  ];
  const destinations = [
    { href: '/workflow-simulator', label: t('sky.sim') },
    ...articles.map((article) => ({ ...article, lang: 'en' })),
    ...navigation,
    { href: '/#about', label: t('sky.about') },
    { href: '/#work', label: t('sky.selectedWork') },
    { href: '/#yamiat', label: 'Yamiat' },
    { href: '/consulting', label: t('nav.howIHelp') },
    { href: '/', label: t('sky.return') },
  ];

  return (
    <>
      {path === '/' && (
        <Skyline hasComparison={articles.some((article) => article.href === comparisonPath)} />
      )}
      <AppNavigation
        items={navigation}
        brand={
          <a className="wordmark" href="/" aria-label="clean.dev">
            <Image src="/skyline/jelly.png" width={30} height={30} unoptimized alt="" />
            <span>
              clean<span>.</span>dev
            </span>
          </a>
        }
        rightSlot={<JumpMenu links={destinations} locale={locale} />}
      />
    </>
  );
}
