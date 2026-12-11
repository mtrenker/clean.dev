import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { ButtonLink, Card, SiteContainer, SiteSection, SiteShell, Tag } from '@/components/site/public-design';
import { auth } from 'auth';
import { articleMdxComponents } from '@/components/blog/article-mdx-components';
import { ArticleViewBeacon } from '@/components/insights/article-view-beacon';
import { Link } from '@/components/ui/link';
import { getAllPosts, getPostBySlug, formatPostDate, POST_LANG } from '@/lib/blog';
import { isCollectionEnabled, isInsightsAdmin } from '@/lib/insights/config';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildArticleMetadata } from '@/lib/site-metadata';
import { getArticleStructuredData, serializeStructuredData } from '@/lib/structured-data';

type Props = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;
export const generateStaticParams = () => getAllPosts().map((post) => ({ slug: post.slug }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  return buildArticleMetadata(post);
};

const BlogPostPage: React.FC<Props> = async ({ params }) => {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const [headerStore, cookieStore, session] = await Promise.all([headers(), cookies(), auth()]);
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  // The site owner's own reading is not counted.
  const countView = isCollectionEnabled() && !isInsightsAdmin(session);

  return (
    <SiteShell>
      {countView ? <ArticleViewBeacon articleId={post.slug} /> : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeStructuredData(getArticleStructuredData(post)),
        }}
      />
      <SiteSection>
        <SiteContainer narrow>
          <Link href="/blog" className="mb-8 inline-flex font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-ink-sec)] transition hover:text-[var(--site-rust)]">
            ← {intl.formatMessage({ id: 'blog.back' })}
          </Link>
          <time className="block font-mono text-xs uppercase tracking-[0.16em] text-[var(--site-ink-sec)]" dateTime={post.frontmatter.date}>
            {formatPostDate(post.frontmatter.date, locale)}
          </time>
          <h1 lang={POST_LANG} className="mt-5 text-[clamp(2.7rem,7vw,5.4rem)] font-medium leading-[0.96] tracking-[-0.055em] text-[var(--site-ink)]">
            {post.frontmatter.title}
          </h1>
          <p lang={POST_LANG} className="mt-7 max-w-3xl text-xl leading-8 text-[var(--site-ink-sec)] md:text-2xl md:leading-9">
            {post.frontmatter.description}
          </p>
          {post.frontmatter.tags && post.frontmatter.tags.length > 0 && (
            <div lang={POST_LANG} className="mt-6 flex flex-wrap gap-2">
              {post.frontmatter.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
            </div>
          )}
        </SiteContainer>
      </SiteSection>

      <SiteSection>
        <SiteContainer narrow>
          <Card className="p-6 md:p-10">
            <div
              lang={POST_LANG}
              className={[
                'prose prose-invert max-w-none',
                'prose-headings:font-sans prose-headings:tracking-tight prose-headings:text-[var(--site-ink)]',
                'prose-h2:mt-12 prose-h2:text-3xl',
                'prose-h3:mt-8 prose-h3:text-xl',
                'prose-p:leading-8 prose-p:text-[var(--site-ink-sec)]',
                'prose-li:text-[var(--site-ink-sec)]',
                'prose-a:text-[var(--site-rust)] prose-a:no-underline hover:prose-a:underline',
                'prose-strong:text-[var(--site-ink)] prose-strong:font-semibold',
                'prose-code:font-mono prose-code:text-sm prose-code:text-[var(--site-amber)]',
                'prose-code:before:content-none prose-code:after:content-none',
                'prose-pre:border prose-pre:border-[var(--site-rule)] prose-pre:bg-[var(--site-panel-deep)]',
                'prose-th:align-top prose-th:text-[var(--site-ink)] prose-td:align-top prose-td:text-[var(--site-ink-sec)]',
                'prose-thead:border-[var(--site-rule)] prose-tr:border-[var(--site-rule)]',
                '[&_caption]:mb-2 [&_caption]:text-left [&_caption]:text-sm [&_caption]:leading-6 [&_caption]:text-[var(--site-ink-mute)]',
              ].join(' ')}
            >
              <MDXRemote source={post.content} components={articleMdxComponents} />
            </div>
          </Card>
        </SiteContainer>
      </SiteSection>

      <SiteSection border={false}>
        <SiteContainer narrow className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/blog" className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-ink-sec)] transition hover:text-[var(--site-rust)]">
            ← {intl.formatMessage({ id: 'blog.back' })}
          </Link>
          <ButtonLink href="/contact">{intl.formatMessage({ id: 'blog.cta' })}</ButtonLink>
        </SiteContainer>
      </SiteSection>
    </SiteShell>
  );
};

export default BlogPostPage;
