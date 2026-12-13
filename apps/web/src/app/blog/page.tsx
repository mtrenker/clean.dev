import React from 'react';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { WritingList } from '@/components/blog/writing';
import '../district.css';
import { getAllPosts } from '@/lib/blog';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata, SITE_URL } from '@/lib/site-metadata';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  const hasPosts = getAllPosts().length > 0;
  const metadata = buildRouteMetadata('blog', locale);

  return {
    ...metadata,
    robots: hasPosts ? undefined : metadata.robots,
    alternates: {
      ...metadata.alternates,
      ...(hasPosts ? { types: { 'application/rss+xml': `${SITE_URL}/blog/rss.xml` } } : {}),
    },
  };
};

const BlogPage: React.FC = async () => {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });

  const posts = getAllPosts();

  return (
    <main className="district" id="main-content" tabIndex={-1}>
      <div className="writing-head">
        <h1 className="district-title">{intl.formatMessage({ id: 'blog.heading' })}</h1>
        <p>{intl.formatMessage({ id: 'blog.lead' })}</p>
      </div>
      {posts.length > 0 ? (
        <WritingList posts={posts} locale={locale} intl={intl} />
      ) : (
        <p>{intl.formatMessage({ id: 'blog.empty' })}</p>
      )}
    </main>
  );
};

export default BlogPage;
