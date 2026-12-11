import { useEffect, useState, type MouseEvent } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { IBM_Plex_Mono, Source_Sans_3 } from 'next/font/google';
import { FIXTURE_ARTICLES, fixtureResult, type FixtureScenario } from './fixtures';
import { InsightsDashboard } from './insights-dashboard';
import { rangeOptions, toInsightsView, type RangeDays } from './insights-view';

// Same faces as the root layout. Storybook does not render layout.tsx, so without
// these the site's font variables are undefined and text falls back to Times.
const fontSans = Source_Sans_3({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-sans-google' });
const fontMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '600'], display: 'swap', variable: '--font-mono-google' });

/**
 * PROTOTYPE for the blog insights design checkpoint (docs/blog-insights-design.md).
 * Every number is an invented fixture. No collector, database or auth is involved.
 * Range links are intercepted here; production would render ?range=N on the server.
 */
const FixturePreview = ({ scenario, initialRange }: { scenario: FixtureScenario; initialRange: RangeDays }) => {
  const [range, setRange] = useState<RangeDays>(initialRange);

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-range]');
    if (!link) return;
    event.preventDefault();
    setRange(Number(link.dataset.range) as RangeDays);
  };

  return (
    <div className={`-m-8 font-sans ${fontSans.variable} ${fontMono.variable}`} onClickCapture={onClickCapture}>
      <p className="border-b border-[var(--site-amber)] bg-[var(--site-panel-alt)] px-5 py-2 font-mono text-xs text-[var(--site-ink)]">
        Prototype with invented fixture data (clock: 20 Jan 2027). Not connected to a collector.
      </p>
      <InsightsDashboard
        view={toInsightsView(fixtureResult(scenario, range), FIXTURE_ARTICLES, range)}
        ranges={rangeOptions(range, (days) => `?range=${days}`)}
        reloadHref="?"
      />
    </div>
  );
};

const SiteTheme = ({ theme, children }: { theme: string; children: React.ReactNode }) => {
  useEffect(() => {
    document.documentElement.dataset.siteTheme = theme === 'dark' ? 'dark' : 'light';
  }, [theme]);
  return <>{children}</>;
};

const meta: Meta<typeof FixturePreview> = {
  title: 'Prototypes/Blog insights',
  component: FixturePreview,
  decorators: [
    (Story, context) => (
      <SiteTheme theme={context.globals.theme ?? 'dark'}>
        <Story />
      </SiteTheme>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: 'Design checkpoint prototype for /admin/insights. Fixture data only; not accepted production design.',
      },
    },
  },
  args: { scenario: 'ready', initialRange: 30 },
  argTypes: {
    scenario: { control: 'select', options: ['ready', 'stale', 'quiet', 'notStarted', 'unavailable'] },
    initialRange: { control: 'inline-radio', options: [7, 30, 90] },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Data: Story = {};
export const NinetyDaysBeforeCollection: Story = { args: { initialRange: 90 } };
export const Stale: Story = { args: { scenario: 'stale', initialRange: 7 } };
export const NoViewsYet: Story = { args: { scenario: 'quiet', initialRange: 7 } };
export const NotStarted: Story = { args: { scenario: 'notStarted' } };
export const Unavailable: Story = { args: { scenario: 'unavailable' } };
