import Image from 'next/image';
import type { IntlShape } from 'react-intl';
import { formatPostDate, POST_LANG, type PostMeta } from '@/lib/blog';
import type { Locale } from '@/lib/locale';

export function ArticleArt({ slug }: { slug: string }) {
  const image = slug === 'basalt-vs-framework-qwen4' ? 'twin' : 'book';
  return (
    <Image
      src={`/skyline/${image}.png`}
      className="article-art"
      width={210}
      height={130}
      unoptimized
      alt=""
    />
  );
}

interface WritingListProps {
  posts: PostMeta[];
  locale: Locale;
  intl: IntlShape;
  heading?: 'sky.writing';
}

export function WritingList({ posts, locale, intl, heading }: WritingListProps) {
  if (!posts.length) return null;
  const Title = heading ? 'h3' : 'h2';
  return (
    <div id="writing">
      {heading && <h2 className="district-title">{intl.formatMessage({ id: heading })}</h2>}
      {posts.map(({ slug, frontmatter }) => (
        <article className="writing-entry" key={slug}>
          <ArticleArt slug={slug} />
          <Title lang={POST_LANG}>
            <a href={`/blog/${slug}`}>{frontmatter.title}</a>
          </Title>
          <p lang={POST_LANG}>{frontmatter.description}</p>
          <div>
            <time dateTime={frontmatter.date}>{formatPostDate(frontmatter.date, locale)}</time>
            <span>{intl.formatMessage({ id: 'blog.readPost' })}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
