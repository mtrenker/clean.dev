import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { WritingList } from '@/components/blog/writing';
import { getAllPosts } from '@/lib/blog';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata } from '@/lib/site-metadata';
import './district.css';

export async function generateMetadata() {
  return buildRouteMetadata('home', getLocale(await headers(), await cookies()));
}

export default async function Page() {
  const locale = getLocale(await headers(), await cookies());
  const intl = createIntl({ locale, messages: await loadMessages(locale) });

  return (
    <main id="main-content" tabIndex={-1} className="district">
      <WritingList posts={getAllPosts()} locale={locale} intl={intl} heading="sky.writing" />
      <p id="how-i-help">
        <a href="/consulting#how-i-help">{intl.formatMessage({ id: 'nav.howIHelp' })} →</a>
      </p>
    </main>
  );
}
