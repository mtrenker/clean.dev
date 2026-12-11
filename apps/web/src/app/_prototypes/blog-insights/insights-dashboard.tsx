/**
 * PROTOTYPE (design checkpoint): proposed /admin/insights composition.
 * Not routed; rendered only by blog-insights.stories.tsx with fixtures.
 */
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Card, DefinitionList, Eyebrow, SiteContainer, SiteSection, SiteShell } from '@/components/site/public-design';
import { Link } from '@/components/ui/link';
import { DailyTrend } from './daily-trend';
import type { InsightsView, RangeOption, ShareRow } from './insights-view';

const RangeNav = ({ options }: { options: RangeOption[] }) => (
  <nav aria-label="Time range">
    <ul className="inline-flex rounded-[3px] border border-[var(--site-rule)] p-1">
      {options.map((option) => (
        <li key={option.days}>
          <a
            href={option.href}
            data-range={option.days}
            aria-current={option.current ? 'page' : undefined}
            className={clsx(
              'block rounded-[2px] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] transition',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-rust)]',
              option.current
                ? 'bg-[var(--site-ink)] text-[var(--site-bg)]'
                : 'text-[var(--site-ink-sec)] hover:text-[var(--site-rust)]',
            )}
          >
            {option.label}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

const Panel = ({ title, titleId, children, aside }: { title: string; titleId: string; children: ReactNode; aside?: ReactNode }) => (
  <Card as="section" className="p-5 md:p-8">
    <div className="mb-6">
      <h2 id={titleId} className="text-xl font-medium tracking-[-0.02em] text-[var(--site-ink)] md:text-2xl">{title}</h2>
      {aside ? <p className="mt-1 text-sm text-[var(--site-ink-mute)]">{aside}</p> : null}
    </div>
    {children}
  </Card>
);

const ShareList = ({ rows, label, showBars = true }: { rows: ShareRow[]; label: string; showBars?: boolean }) => (
  <ul aria-label={label} className="divide-y divide-[var(--site-rule)]">
    {rows.map((row) => (
      <li key={row.key} className="py-3 first:pt-0 last:pb-0">
        <div className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 text-[var(--site-ink)]">
            {row.href ? (
              <Link href={row.href} variant="unstyled" className="underline decoration-[var(--site-rule)] underline-offset-4 hover:text-[var(--site-rust)] hover:decoration-[var(--site-rust)]">
                {row.label}
              </Link>
            ) : (
              <span className={clsx(row.note && 'font-mono text-sm')}>{row.label}</span>
            )}
            {row.note ? <span className="ml-2 font-mono text-xs uppercase tracking-[0.12em] text-[var(--site-ink-mute)]">{row.note}</span> : null}
          </span>
          <span className="shrink-0 text-right font-mono text-sm tabular-nums text-[var(--site-ink)]">
            {row.views.toLocaleString('en-GB')}
            {showBars ? <span className="ml-2 inline-block w-10 text-[var(--site-ink-mute)]">{row.percent}%</span> : null}
          </span>
        </div>
        {showBars ? (
          <div aria-hidden="true" className="mt-2 h-2 rounded-[2px] bg-[var(--site-rule-soft)]">
            <div className="h-full rounded-[2px] bg-[var(--site-rust)]" style={{ width: `${row.percent}%` }} />
          </div>
        ) : null}
      </li>
    ))}
  </ul>
);

const Notice = ({ tone, children }: { tone: 'info' | 'warning'; children: ReactNode }) => (
  <p
    role={tone === 'warning' ? 'status' : undefined}
    className={clsx(
      'flex gap-3 rounded-[3px] border px-4 py-3 text-sm leading-6',
      tone === 'info' && 'border-[var(--site-rule)] text-[var(--site-ink-sec)]',
      tone === 'warning' && 'border-[var(--site-amber)] text-[var(--site-ink)]',
    )}
  >
    <span aria-hidden="true" className={clsx('font-mono', tone === 'warning' ? 'text-[var(--site-amber)]' : 'text-[var(--site-ink-mute)]')}>
      {tone === 'warning' ? '!' : 'i'}
    </span>
    <span>
      <span className="sr-only">{tone === 'warning' ? 'Warning: ' : 'Note: '}</span>
      {children}
    </span>
  </p>
);

const StateMessage = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => (
  <Card as="section" className="p-6 md:p-10">
    <h2 className="text-2xl font-medium tracking-[-0.02em] text-[var(--site-ink)]">{title}</h2>
    <div className="mt-3 max-w-2xl space-y-3 leading-7 text-[var(--site-ink-sec)]">{children}</div>
    {action ? <div className="mt-6">{action}</div> : null}
  </Card>
);

const Headline = ({ total, rangeLabel }: { total: number; rangeLabel: string }) => (
  <div>
    <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <span className="text-[clamp(3.5rem,10vw,5.5rem)] font-medium leading-none tracking-[-0.05em] tabular-nums text-[var(--site-ink)]">
        {total.toLocaleString('en-GB')}
      </span>
      <span className="text-lg text-[var(--site-ink-sec)]">page views {rangeLabel}</span>
    </p>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--site-ink-sec)]">
      Views, not people. Counts are indicative: visits with Do Not Track or Global Privacy Control, blocked requests and your own signed-in visits are not counted.
    </p>
  </div>
);

const ReadyBody = ({ view }: { view: Extract<InsightsView, { status: 'ready' }> }) => (
  <div className="space-y-6">
    <Headline total={view.total} rangeLabel={view.rangeLabel} />
    {view.notices.map((notice) => <Notice key={notice.text} tone={notice.tone}>{notice.text}</Notice>)}

    {view.total === 0 ? (
      <StateMessage title={`No views recorded in the last ${view.rangeDays} days`}>
        <p>Nobody may have opened an article, or views may not be reaching the counter. This page cannot tell the two apart.</p>
      </StateMessage>
    ) : (
      <Panel title="Daily views" titleId="insights-trend">
        <DailyTrend {...view.trend} />
      </Panel>
    )}

    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Panel title="By article" titleId="insights-articles">
        <ShareList rows={view.articles} label="Views by article" showBars={view.showArticleShare} />
      </Panel>
      <Panel title="Where readers came from" titleId="insights-sources" aside="Broad categories. Referring addresses are not kept.">
        <ShareList rows={view.referrals} label="Views by source" showBars={view.total > 0} />
      </Panel>
    </div>

    <footer className="border-t border-[var(--site-rule)] pt-6">
      <div className="[&_dl]:grid-cols-1 sm:[&_dl]:grid-cols-2 lg:[&_dl]:grid-cols-4 [&_dl]:gap-5">
        <DefinitionList items={view.facts} />
      </div>
    </footer>
  </div>
);

export type InsightsDashboardProps = {
  view: InsightsView;
  ranges: RangeOption[];
  reloadHref: string;
};

export const InsightsDashboard = ({ view, ranges, reloadHref }: InsightsDashboardProps) => (
  <SiteShell>
    <SiteSection border={false} className="py-10 md:py-14">
      <SiteContainer narrow>
        <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow tone="muted">Admin</Eyebrow>
            <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em] text-[var(--site-ink)] md:text-5xl">Blog insights</h1>
          </div>
          <RangeNav options={ranges} />
        </header>

        {view.status === 'ready' ? <ReadyBody view={view} /> : null}

        {view.status === 'not-started' ? (
          <StateMessage title="Collection has not started">
            <p>No collection start date is configured, so counting is not switched on. Once it is, days from that date are shown, including days with zero views.</p>
          </StateMessage>
        ) : null}

        {view.status === 'unavailable' ? (
          <StateMessage
            title="Insights are unavailable right now"
            action={(
              <a href={reloadHref} className="inline-flex rounded-[3px] border border-[var(--site-rule)] px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--site-ink)] hover:border-[var(--site-rust)] hover:text-[var(--site-rust)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-rust)]">
                Try again
              </a>
            )}
          >
            <p>{view.message} No numbers are shown, because they could be wrong.</p>
            <p>Reading the blog is not affected. Views may not be counted while the service is down.</p>
          </StateMessage>
        ) : null}
      </SiteContainer>
    </SiteSection>
  </SiteShell>
);
