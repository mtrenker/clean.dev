import clsx from 'clsx';
import {
  formatRatio,
  formatSeconds,
  SYSTEM_LABELS,
  TASK_TIMINGS,
  type RequestTiming,
} from './basalt-qwen4-timings';

/** One linear scale from zero for every bar, so lengths compare across tasks. */
const SCALE_MAX_SECONDS = 18;
const AXIS_TICKS = [0, 5, 10, 15];

const toPercent = (seconds: number): string => `${(seconds / SCALE_MAX_SECONDS) * 100}%`;

type Series = 'llamaCpp' | 'basalt';

const seriesColour: Record<Series, string> = {
  llamaCpp: 'var(--site-ink-sec)',
  basalt: 'var(--site-rust)',
};

const stripes = (colour: string) => `repeating-linear-gradient(135deg, ${colour} 0 2px, transparent 2px 5px)`;

const rowGrid = 'grid grid-cols-[4.25rem_minmax(0,1fr)_3.25rem] items-center gap-x-2 sm:grid-cols-[6rem_minmax(0,1fr)_4rem] sm:gap-x-3';

const Gridlines = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    {AXIS_TICKS.map((tick) => (
      <span
        key={tick}
        className={clsx('absolute inset-y-0 w-px', tick === 0 ? 'bg-[var(--site-ink-mute)]' : 'bg-[var(--site-rule)]')}
        style={{ left: toPercent(tick) }}
      />
    ))}
  </div>
);

const Bar = ({ series, timing }: { series: Series; timing: RequestTiming }) => {
  const colour = seriesColour[series];
  return (
    <div className={rowGrid}>
      <span className="font-mono text-xs font-semibold uppercase sm:tracking-[0.08em]" style={{ color: colour }}>
        {SYSTEM_LABELS[series].short}
      </span>
      <div className="relative h-5">
        <Gridlines />
        <div aria-hidden="true" className="absolute inset-y-1 left-0 flex min-w-[2px]" style={{ width: toPercent(timing.total) }}>
          <span className="h-full" style={{ width: `${(timing.firstToken / timing.total) * 100}%`, background: stripes(colour), boxShadow: `inset 0 0 0 1px ${colour}` }} />
          <span className="h-full flex-1" style={{ background: colour }} />
        </div>
      </div>
      <span className="text-right font-mono text-sm tabular-nums text-[var(--site-ink)]">
        {formatSeconds(timing.total)}
        <span className="sr-only">
          {` total, ${formatSeconds(timing.firstToken)} before the first token`}
        </span>
      </span>
    </div>
  );
};

const Legend = () => (
  <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--site-ink-sec)]">
    {(Object.keys(SYSTEM_LABELS) as Series[]).map((series) => (
      <li key={series} className="flex items-center gap-2">
        <span aria-hidden="true" className="inline-block h-3 w-5" style={{ background: seriesColour[series] }} />
        {SYSTEM_LABELS[series].full}
      </li>
    ))}
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className="inline-block h-3 w-5" style={{ background: stripes('var(--site-ink-sec)'), boxShadow: 'inset 0 0 0 1px var(--site-ink-sec)' }} />
      Striped: waiting for the first token
    </li>
  </ul>
);

const Axis = () => (
  <div aria-hidden="true" className={clsx(rowGrid, 'mt-2')}>
    <span />
    <div className="relative h-5 font-mono text-xs text-[var(--site-ink-mute)]">
      {AXIS_TICKS.map((tick) => (
        <span key={tick} className="absolute top-0 -translate-x-1/2" style={{ left: toPercent(tick) }}>
          {tick}
        </span>
      ))}
    </div>
    <span className="font-mono text-xs text-[var(--site-ink-mute)]">seconds</span>
  </div>
);

const DataTable = () => (
  <details className="mt-6 border-t border-[var(--site-rule)] pt-4">
    <summary className="cursor-pointer font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-ink-sec)] hover:text-[var(--site-rust)]">
      Numbers behind the chart
    </summary>
    <div className="mt-4 overflow-x-auto" role="region" aria-label="Response time data" tabIndex={0}>
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <thead className="text-[var(--site-ink)]">
          <tr className="border-b border-[var(--site-rule)]">
            <th scope="col" className="py-2 pr-3 font-semibold">Task</th>
            <th scope="col" className="py-2 pr-3 font-semibold">llama.cpp total</th>
            <th scope="col" className="py-2 pr-3 font-semibold">first token</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Basalt total</th>
            <th scope="col" className="py-2 pr-3 font-semibold">first token</th>
            <th scope="col" className="py-2 font-semibold">Ratio</th>
          </tr>
        </thead>
        <tbody className="tabular-nums text-[var(--site-ink-sec)]">
          {TASK_TIMINGS.map((task) => (
            <tr key={task.id} className="border-b border-[var(--site-rule)]">
              <th scope="row" className="py-2 pr-3 font-medium text-[var(--site-ink)]">{task.label}</th>
              <td className="py-2 pr-3">{formatSeconds(task.llamaCpp.total)}</td>
              <td className="py-2 pr-3">{formatSeconds(task.llamaCpp.firstToken)}</td>
              <td className="py-2 pr-3">{formatSeconds(task.basalt.total)}</td>
              <td className="py-2 pr-3">{formatSeconds(task.basalt.firstToken)}</td>
              <td className="py-2">{formatRatio(task)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);

/** Five task times with the wait before the first token, for /blog/basalt-vs-framework-qwen4. */
export const ResponseTimeFigure = () => (
  <figure className="not-prose -mx-3 my-10 rounded-[6px] border border-[var(--site-rule)] p-3 sm:mx-0 sm:p-6">
    <figcaption>
      <span className="block text-lg font-medium tracking-[-0.01em] text-[var(--site-ink)]">
        Time to a complete answer, per task
      </span>
      <span className="mt-1 block text-sm leading-6 text-[var(--site-ink-sec)]">
        Thinking off. Shorter is better. Every bar uses the same scale from zero.
      </span>
    </figcaption>
    <Legend />

    <ol className="mt-6 space-y-5">
      {TASK_TIMINGS.map((task) => (
        <li key={task.id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <p className="text-[0.9375rem] leading-6 text-[var(--site-ink)]">
              {task.label}
              <span className="text-[var(--site-ink-mute)]">{` · ${task.detail}`}</span>
            </p>
            <p className="shrink-0 font-mono text-sm tabular-nums text-[var(--site-ink-sec)]">
              <span className="sr-only">Ratio </span>
              {formatRatio(task)}
            </p>
          </div>
          <div className="space-y-0.5">
            <Bar series="llamaCpp" timing={task.llamaCpp} />
            <Bar series="basalt" timing={task.basalt} />
          </div>
        </li>
      ))}
    </ol>
    <Axis />

    <p className="mt-5 text-sm leading-6 text-[var(--site-ink-mute)]">
      Each bar is the run with the median total time of three. Its striped part is that request&apos;s
      own wait before the first streamed token, measured by the client. The ratio divides llama.cpp&apos;s
      time by Basalt&apos;s. Whole systems compared: hardware, weights and engine all differ.
    </p>
    <DataTable />
  </figure>
);
