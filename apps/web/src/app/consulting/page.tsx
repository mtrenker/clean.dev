import React from 'react';
import type { Metadata, NextPage } from 'next';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { ScrollReveal } from '@/components/scroll-reveal';
import { LandingPage } from '@/components/home/landing-page';
import { projects } from '@/app/projects';
import { getLocale, loadMessages } from '@/lib/locale';
import { getSocialProfiles } from '@/lib/social-profiles';
import { buildRouteMetadata } from '@/lib/site-metadata';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  return buildRouteMetadata('consulting', locale);
};

const Page: NextPage = async () => {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const socialLinks = getSocialProfiles(intl);

  return (
    <ScrollReveal>
      <LandingPage intl={intl} locale={locale} projects={projects} socialLinks={socialLinks} />
    </ScrollReveal>
  );
};

export default Page;
