import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { MDXRemote } from 'next-mdx-remote/rsc';
import Image from 'next/image';
import { ArticleArt } from '@/components/blog/writing';
import { ArticleContents } from '@/components/blog/article-contents';
import '../../district.css';
import { articleMdxComponents } from '@/components/blog/article-mdx-components';
import { getAllPosts, getPostBySlug, formatPostDate, POST_LANG } from '@/lib/blog';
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

  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });

  return (
    <main className="district" id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeStructuredData(getArticleStructuredData(post)),
        }}
      />
      <div className="article-heading">
        <a href="/blog">{intl.formatMessage({ id: 'blog.back' })}</a>
        <ArticleArt slug={slug} />
        <h1 lang={POST_LANG}>{post.frontmatter.title}</h1>
        <p lang={POST_LANG}>{post.frontmatter.description}</p>
        <div className="byline">
          <a href="/work">
            <Image src="/me.png" width={38} height={38} alt="" />
            Martin Trenker
          </a>
          <time dateTime={post.frontmatter.date}>{formatPostDate(post.frontmatter.date, locale)}</time>
        </div>
      </div>
      <div className="spread">
        <ArticleContents label={intl.formatMessage({ id: 'sky.toc' })} />
        <article id="article-body" className="prose" lang={POST_LANG}>
          <MDXRemote source={post.content} components={articleMdxComponents} />
        </article>
      </div>
      <div className="article-links">
        <a href="/blog">← {intl.formatMessage({ id: 'blog.heading' })}</a>
        <a href="/contact">{intl.formatMessage({ id: 'blog.cta' })} →</a>
      </div>
    </main>
  );
};

export default BlogPostPage;
