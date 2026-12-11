import React from 'react';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { Card, PageHero, SiteContainer, SiteSection, SiteShell, Tag } from '@/components/site/public-design';
import { Link } from '@/components/ui/link';
import { getAllPosts, formatPostDate, POST_LANG } from '@/lib/blog';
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
      ...(hasPosts
        ? { types: { 'application/rss+xml': `${SITE_URL}/blog/rss.xml` } }
        : {}),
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
    <SiteShell>
      <PageHero
        eyebrow={intl.formatMessage({ id: 'blog.label' })}
        title={intl.formatMessage({ id: 'blog.heading' })}
        lead={intl.formatMessage({ id: 'blog.lead' })}
      />

      <SiteSection border={false}>
        <SiteContainer narrow>
          {posts.length === 0 ? (
            <Card className="p-6 text-[var(--site-ink-sec)]">
              {intl.formatMessage({ id: 'blog.empty' })}
            </Card>
          ) : (
            <ol className="overflow-hidden rounded-[6px] border border-[var(--site-rule)] bg-[var(--site-panel)]">
              {posts.map((post) => (
                <li key={post.slug} className="border-t border-[var(--site-rule)] first:border-t-0">
                  <article className="p-6 md:p-8">
                    <time className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--site-ink-mute)]" dateTime={post.frontmatter.date}>
                      {formatPostDate(post.frontmatter.date, locale)}
                    </time>
                    <h2 lang={POST_LANG} className="mt-4 text-3xl font-medium tracking-[-0.03em] text-[var(--site-ink)] md:text-4xl">
                      <Link href={`/blog/${post.slug}`} className="text-[var(--site-ink)] transition hover:text-[var(--site-rust)]">
                        {post.frontmatter.title}
                      </Link>
                    </h2>
                    <p lang={POST_LANG} className="mt-4 max-w-3xl leading-7 text-[var(--site-ink-sec)]">{post.frontmatter.description}</p>
                    {post.frontmatter.tags && post.frontmatter.tags.length > 0 && (
                      <div lang={POST_LANG} className="mt-5 flex flex-wrap gap-2">
                        {post.frontmatter.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
                      </div>
                    )}
                    <Link
                      href={`/blog/${post.slug}`}
                      ariaLabel={`${intl.formatMessage({ id: 'blog.readPost' })}: ${post.frontmatter.title}`}
                      className="mt-6 inline-flex font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-rust)] transition hover:text-[var(--site-ink)]"
                    >
                      {intl.formatMessage({ id: 'blog.readPost' })}
                    </Link>
                  </article>
                </li>
              ))}
            </ol>
          )}
        </SiteContainer>
      </SiteSection>
    </SiteShell>
  );
};

export default BlogPage;
