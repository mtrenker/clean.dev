'use client';

/** PROTOTYPE: daily trend chart with a table alternative. Fixture-fed only. */
import { useState } from 'react';
import clsx from 'clsx';
import type { TrendDay } from './insights-view';

type DailyTrendProps = {
  days: TrendDay[];
  max: number;
  summary: string;
  notCollectedDays: number;
  startLabel: string;
  endLabel: string;
};

const hatch = (colour: string) => `repeating-linear-gradient(135deg, ${colour} 0 2px, transparent 2px 6px)`;

const niceMax = (max: number) => {
  if (max <= 5) return 5;
  const step = 10 ** Math.floor(Math.log10(max)) / 2;
  return Math.ceil(max / step) * step;
};

const readout = (day: TrendDay) => {
  if (day.views === null) return `${day.label}: not collected`;
  const unit = day.views === 1 ? 'view' : 'views';
  return `${day.label}: ${day.views} ${unit}${day.partial ? ' so far today' : ''}`;
};

export const DailyTrend = ({ days, max, summary, notCollectedDays, startLabel, endLabel }: DailyTrendProps) => {
  const [hovered, setHovered] = useState<TrendDay | null>(null);
  const top = niceMax(max);
  const dense = days.length > 30;

  return (
    <figure>
      <div className="mb-3 flex min-h-6 items-baseline justify-between gap-4 font-mono text-xs text-[var(--site-ink-sec)]">
        <span aria-hidden="true">{hovered ? readout(hovered) : 'Point at a day for its count'}</span>
        <span aria-hidden="true" className="shrink-0 tabular-nums">max {top}</span>
      </div>

      <div className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute inset-x-0 top-0 h-px bg-[var(--site-rule)]" />
          <span className="absolute inset-x-0 top-1/2 h-px bg-[var(--site-rule)]" />
          <span className="absolute inset-x-0 bottom-0 h-px bg-[var(--site-ink-mute)]" />
        </div>

        <div
          role="img"
          aria-label={summary}
          className={clsx('relative flex h-44 items-end md:h-52', dense ? 'gap-px' : 'gap-[2px]')}
          onPointerLeave={() => setHovered(null)}
        >
          {notCollectedDays > 0 ? (
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 flex items-center justify-center overflow-hidden border-r border-dashed border-[var(--site-ink-faint)]"
              style={{ width: `${(notCollectedDays / days.length) * 100}%`, background: hatch('var(--site-rule-soft)') }}
            >
              {notCollectedDays >= 8 ? (
                <span className="bg-[var(--site-panel)] px-2 py-1 font-mono text-xs uppercase tracking-[0.12em] text-[var(--site-ink-mute)]">
                  Not collected
                </span>
              ) : null}
            </div>
          ) : null}

          {days.map((day) => (
            <div
              key={day.day}
              className="relative flex h-full flex-1 items-end justify-center"
              onPointerEnter={() => setHovered(day)}
            >
              {day.views !== null ? (
                <span
                  className={clsx(
                    'block w-full max-w-[2.5rem] rounded-t-[3px]',
                    hovered?.day === day.day && 'outline outline-1 outline-[var(--site-ink)]',
                  )}
                  style={{
                    height: day.views === 0 ? '0' : `max(2px, ${(day.views / top) * 100}%)`,
                    background: day.partial ? hatch('var(--site-rust)') : 'var(--site-rust)',
                    boxShadow: day.partial ? 'inset 0 0 0 1px var(--site-rust)' : undefined,
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-xs text-[var(--site-ink-sec)]">
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>

      <figcaption className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--site-ink-sec)]">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-3 w-5" style={{ background: hatch('var(--site-rust)'), boxShadow: 'inset 0 0 0 1px var(--site-rust)' }} />
          Today, still counting
        </span>
        {notCollectedDays > 0 ? (
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-3 w-5 border border-dashed border-[var(--site-ink-faint)]" style={{ background: hatch('var(--site-rule)') }} />
            Not collected yet
          </span>
        ) : null}
      </figcaption>

      <details className="mt-6 border-t border-[var(--site-rule)] pt-4">
        <summary className="cursor-pointer font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--site-ink-sec)] hover:text-[var(--site-rust)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--site-rust)]">
          Daily numbers
        </summary>
        <div className="mt-4 max-h-96 overflow-y-auto" role="region" aria-label="Daily views table" tabIndex={0}>
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[var(--site-panel)] text-[var(--site-ink)]">
              <tr className="border-b border-[var(--site-rule)]">
                <th scope="col" className="py-2 pr-3 font-semibold">Day</th>
                <th scope="col" className="py-2 text-right font-semibold">Views</th>
              </tr>
            </thead>
            <tbody className="tabular-nums text-[var(--site-ink-sec)]">
              {[...days].reverse().map((day) => (
                <tr key={day.day} className="border-b border-[var(--site-rule)]">
                  <th scope="row" className="py-2 pr-3 font-medium text-[var(--site-ink)]">
                    <time dateTime={day.day}>{day.label}</time>
                    {day.partial ? <span className="ml-2 text-[var(--site-ink-mute)]">(today, partial)</span> : null}
                  </th>
                  <td className="py-2 text-right">{day.views === null ? 'not collected' : day.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
};
