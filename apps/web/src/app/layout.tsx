import type { PropsWithChildren } from 'react';
import React from 'react';
import type { Metadata } from 'next';
import {
  IBM_Plex_Mono,
  Newsreader,
  DM_Sans,
  Jersey_10,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { auth, signIn, signOut } from 'auth';
import { IntlProviderWrapper } from '@/components/intl-provider';
import { SiteHeader } from '@/components/site/site-header';
import { RouteScrollReset } from '@/components/route-scroll-reset';
import { AppFooter } from '@/components/ui';
import { getAllPosts } from '@/lib/blog';
import { getLocale, loadMessages } from '@/lib/locale';
import { getSocialProfiles } from '@/lib/social-profiles';
import { getSiteStructuredData, serializeStructuredData } from '@/lib/structured-data';

const pixel = Jersey_10({ subsets: ['latin'], weight: '400', variable: '--font-pixel' });
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' });

const fontSans = DM_Sans({
  subsets: ['latin'],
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
  const articles = getAllPosts().map(({ slug, frontmatter }) => ({ href: `/blog/${slug}`, label: frontmatter.title }));
  const articlesLink = articles.length > 0
    ? { href: '/blog', label: intl.formatMessage({ id: 'nav.articles' }) }
    : null;

  return (
    <html lang={locale} data-scroll-behavior="smooth" suppressHydrationWarning>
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
      <body className={`${fontSans.variable} ${fontMono.variable} ${fontSerif.variable} ${pixel.variable} ${display.variable} font-sans antialiased`}>
        <RouteScrollReset />
        <a
          href="#main-content"
          className="fixed left-2 top-2 z-[9999] -translate-y-20 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-lg transition-transform focus:translate-y-0 print:hidden"
        >
          {intl.formatMessage({ id: 'nav.skipToMain' })}
        </a>
        <IntlProviderWrapper locale={locale} messages={messages}>
          <SiteHeader locale={locale} articles={articles} />
          {children}
          <AppFooter
            actionSlot={
              <form action={session
                ? async () => { 'use server'; await signOut(); }
                : async () => { 'use server'; await signIn('github'); }}>
                <button type="submit">{intl.formatMessage({ id: session ? 'nav.logout' : 'nav.login' })}</button>
              </form>
            }
            copyright={intl.formatMessage({ id: 'footer.copyright' }, { year: new Date().getFullYear() })}
            links={[
              { href: '/', label: intl.formatMessage({ id: 'sky.return' }) },
              ...(articlesLink ? [articlesLink] : []),
              { href: '/consulting#how-i-help', label: intl.formatMessage({ id: 'nav.howIHelp' }) },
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
