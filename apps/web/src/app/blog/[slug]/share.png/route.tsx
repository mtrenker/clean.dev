import fs from 'node:fs';
import path from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import { BasaltQwen4ShareCard } from '@/components/blog/basalt-qwen4-share-card';
import { getPostBySlug } from '@/lib/blog';
import { ARTICLE_SHARE_CARDS, hasArticleShareCard, type ArticleShareCardSlug } from '@/lib/site-metadata';

export const runtime = 'nodejs';
export const dynamicParams = false;

/** Every slug in ARTICLE_SHARE_CARDS must have a composition; the type enforces it. */
const compositions: Record<ArticleShareCardSlug, () => ReactElement> = {
  'basalt-vs-framework-qwen4': BasaltQwen4ShareCard,
};

const resolveFontDir = (): string => {
  const candidates = [
    path.join(process.cwd(), 'src/app/_fonts'),
    path.join(process.cwd(), 'apps/web/src/app/_fonts'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
};

const readFont = (filename: string): ArrayBuffer => {
  const data = fs.readFileSync(path.join(resolveFontDir(), filename));
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
};

const publishedCardSlugs = (): ArticleShareCardSlug[] => (
  (Object.keys(ARTICLE_SHARE_CARDS) as ArticleShareCardSlug[]).filter((slug) => getPostBySlug(slug) !== null)
);

export const generateStaticParams = () => publishedCardSlugs().map((slug) => ({ slug }));

export const GET = async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  if (!hasArticleShareCard(slug) || getPostBySlug(slug) === null) {
    return new Response('Not found', { status: 404 });
  }

  const Composition = compositions[slug];
  return new ImageResponse(<Composition />, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Source Sans 3', data: readFont('SourceSans3-Regular.ttf'), weight: 400 },
      { name: 'Source Sans 3', data: readFont('SourceSans3-SemiBold.ttf'), weight: 600 },
      { name: 'IBM Plex Mono', data: readFont('IBMPlexMono-SemiBold.ttf'), weight: 600 },
    ],
  });
};
