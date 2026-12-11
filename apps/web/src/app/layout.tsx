import type { PropsWithChildren } from 'react';
import React from 'react';
import type { Metadata } from 'next';
import {
  IBM_Plex_Mono,
  Newsreader,
  Source_Sans_3,
} from 'next/font/google';
import './globals.css';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { auth, signIn, signOut } from 'auth';
import { PageViewTracker } from '@/components/insights/page-view-tracker';
import { IntlProviderWrapper } from '@/components/intl-provider';
import { LanguageSwitcher } from '@/components/language-switcher';
import { RouteScrollReset } from '@/components/route-scroll-reset';
import { ThemeToggle } from '@/components/site/theme-toggle';
import { AppFooter, AppNavigation, Link } from '@/components/ui';
import { getAllPosts } from '@/lib/blog';
import { isCollectionEnabled, isInsightsAdmin } from '@/lib/insights/config';
import { getPageCatalog } from '@/lib/insights/pages';
import { getLocale, loadMessages } from '@/lib/locale';
import { getSocialProfiles } from '@/lib/social-profiles';
import { getSiteStructuredData, serializeStructuredData } from '@/lib/structured-data';

const fontSans = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-sans-google',
});

const fontMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
  display: 'swap',
  variable: '--font-mono-google',
});

const fontSerif = Newsreader({
  subsets: ['latin'],
  weight: ['400', '700', '800'],
  display: 'swap',
  variable: '--font-serif-google',
});

export const generateMetadata = async (): Promise<Metadata> => {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const locale = getLocale(headerStore, cookieStore);

  const title =
    locale === 'de'
      ? 'clean.dev | Embedded Delivery Consulting'
      : 'clean.dev | Embedded Delivery Consulting';
  const description =
    locale === 'de'
      ? 'Hands-on Beratung für Softwareteams: klarere Delivery, bessere technische Entscheidungen und nützliche KI ohne Transformationstheater.'
      : 'Hands-on consulting for software teams: sharper delivery, better technical decisions, and useful AI without transformation theater.';

  return {
    metadataBase: new URL('https://clean.dev'),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: 'clean.dev',
      type: 'website',
      locale: locale === 'de' ? 'de_DE' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
    },
  };
};

const RootLayout = async ({ children }: PropsWithChildren) => {
  const [session, headerStore, cookieStore] = await Promise.all([
    auth(),
    headers(),
    cookies(),
  ]);

  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const socialLinks = getSocialProfiles(intl);
  // Articles is linked only once a post exists (docs/article-graphics-and-share-cards.md).
  const articlesLink = getAllPosts().length > 0
    ? { href: '/blog', label: intl.formatMessage({ id: 'nav.articles' }) }
    : null;
  // Page views are counted site-wide, except the site owner's own.
  const countViews = isCollectionEnabled() && !isInsightsAdmin(session);

  return (
    <html lang={locale}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('clean.dev.site-theme');var p=t==='light'||t==='dark'?t:'system';var m=matchMedia('(prefers-color-scheme: light)').matches;document.documentElement.dataset.siteTheme=p==='system'?(m?'light':'dark'):p;document.documentElement.dataset.siteThemePreference=p}catch(e){document.documentElement.dataset.siteTheme='dark';document.documentElement.dataset.siteThemePreference='system'}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeStructuredData(getSiteStructuredData()),
          }}
        />
      </head>
      <body className={`${fontSans.variable} ${fontMono.variable} ${fontSerif.variable} pb-20 font-sans antialiased lg:pb-0`}>
        <RouteScrollReset />
        {countViews ? <PageViewTracker pageIds={getPageCatalog().map((page) => page.id)} /> : null}
        <a
          href="#main-content"
          className="fixed left-2 top-2 z-[9999] -translate-y-20 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-lg transition-transform focus:translate-y-0 print:hidden"
        >
          {intl.formatMessage({ id: 'nav.skipToMain' })}
        </a>
        <IntlProviderWrapper locale={locale} messages={messages}>
          <AppNavigation
            brand={(
              <Link className="group flex items-center gap-2 font-mono text-sm font-semibold uppercase tracking-[0.14em]" href="/">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-[var(--site-rust-soft)] bg-transparent text-[var(--site-rust)] transition group-hover:bg-[var(--site-rust)] group-hover:text-[var(--site-bg)]">/</span>
                <span className="hidden sm:inline-block text-[var(--site-ink)]">
                  clean.dev
                </span>
              </Link>
            )}
            items={[
              { href: '/work', label: intl.formatMessage({ id: 'nav.work' }) },
              { href: '/#how-i-help', label: intl.formatMessage({ id: 'nav.howIHelp' }) },
              ...(articlesLink ? [{ ...articlesLink, compactPlacement: 'header' as const }] : []),
              { href: '/contact', label: intl.formatMessage({ id: 'nav.contact' }) },
            ]}
            rightSlot={(
              <>
                <ThemeToggle />
                <LanguageSwitcher currentLocale={locale} />
              </>
            )}
          />
          {children}
          <AppFooter
            actionSlot={
              session ? (
                <>
                  {isInsightsAdmin(session) ? (
                    <>
                      <span aria-hidden="true" className="text-foreground/40">|</span>
                      <Link href="/admin/insights" variant="muted" className="text-label text-xs">
                        {intl.formatMessage({ id: 'nav.insights' })}
                      </Link>
                    </>
                  ) : null}
                  <span aria-hidden="true" className="text-foreground/40">|</span>
                  <form action={async () => {
                    'use server';
                    await signOut();
                  }}>
                    <button
                      className="text-label text-xs text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      type="submit"
                    >
                      {intl.formatMessage({ id: 'nav.logout' })}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <span aria-hidden="true" className="text-foreground/40">|</span>
                  <form action={async () => {
                    'use server';
                    await signIn('github');
                  }}>
                    <button
                      className="text-label text-xs text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      type="submit"
                    >
                      {intl.formatMessage({ id: 'nav.login' })}
                    </button>
                  </form>
                </>
              )
            }
            copyright={intl.formatMessage({ id: 'footer.copyright' }, { year: new Date().getFullYear() })}
            links={[
              ...(articlesLink ? [articlesLink] : []),
              { href: '/contact', label: intl.formatMessage({ id: 'nav.contact' }) },
              { href: '/imprint', label: intl.formatMessage({ id: 'nav.legal' }) },
              { href: '/privacy', label: intl.formatMessage({ id: 'nav.privacy' }) },
            ]}
            socialLinks={socialLinks}
          />
        </IntlProviderWrapper>
      </body>
    </html>
  );
};

export default RootLayout;
