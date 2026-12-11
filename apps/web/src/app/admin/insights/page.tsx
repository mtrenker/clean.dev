import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { auth } from 'auth';
import { getAllPosts } from '@/lib/blog';
import { isInsightsAdmin } from '@/lib/insights/config';
import { loadInsightsReport } from '@/lib/insights/report';
import { parseRange } from '@/lib/insights/report-contract';
import { InsightsDashboard } from './insights-dashboard';
import { rangeOptions, toInsightsView } from './insights-view';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog insights | clean.dev',
  robots: { index: false, follow: false },
};

const hrefFor = (days: number) => `/admin/insights?range=${days}`;

type Props = { searchParams: Promise<{ range?: string | string[] }> };

const InsightsPage = async ({ searchParams }: Props) => {
  // Anyone but a signed-in GitHub admin gets the same 404 as an unknown page.
  if (!isInsightsAdmin(await auth())) notFound();

  const range = parseRange((await searchParams).range);
  const articles = getAllPosts().map((post) => ({ id: post.slug, title: post.frontmatter.title }));
  const view = toInsightsView(await loadInsightsReport(range), articles, range);

  return <InsightsDashboard view={view} ranges={rangeOptions(range, hrefFor)} reloadHref={hrefFor(range)} />;
};

export default InsightsPage;
