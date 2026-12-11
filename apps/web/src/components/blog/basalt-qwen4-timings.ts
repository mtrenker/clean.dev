/**
 * Measured timings for /blog/basalt-vs-framework-qwen4, thinking disabled.
 *
 * Source: the local `results/voyager-off-v2` and `results/basalt-off-v2` runs of
 * 11 December 2026 (not published). Each task ran three times per system. For
 * each task and system, `total` is the run with the median client-measured total
 * time, and `firstToken` is that same request's client-measured time to the first
 * streamed token. Independent medians are never subtracted from each other.
 *
 * `ratio` is median total (llama.cpp) divided by median total (Basalt).
 */
export interface RequestTiming {
  total: number;
  firstToken: number;
}

export interface TaskTiming {
  id: string;
  label: string;
  detail: string;
  llamaCpp: RequestTiming;
  basalt: RequestTiming;
}

export const SYSTEM_LABELS = {
  llamaCpp: { short: 'llama.cpp', full: 'llama.cpp on the Ryzen AI Max+ 395' },
  basalt: { short: 'Basalt', full: 'Basalt on the RTX 5090' },
} as const;

export const TASK_TIMINGS: TaskTiming[] = [
  {
    id: 'explanation',
    label: 'Technical explanation',
    detail: 'about 220 words of prose',
    llamaCpp: { total: 6.8894, firstToken: 0.5550 },
    basalt: { total: 0.8040, firstToken: 0.1591 },
  },
  {
    id: 'code-fix',
    label: 'Small code fix',
    detail: '39-token JSON answer',
    llamaCpp: { total: 1.3267, firstToken: 0.4987 },
    basalt: { total: 0.1316, firstToken: 0.0886 },
  },
  {
    id: 'extraction',
    label: '24-record JSON extraction',
    detail: '389-token answer',
    llamaCpp: { total: 8.8269, firstToken: 0.5855 },
    basalt: { total: 0.4141, firstToken: 0.0874 },
  },
  {
    id: 'tool-call',
    label: 'One tool call',
    detail: 'about 65 tokens',
    llamaCpp: { total: 1.9756, firstToken: 0.5308 },
    basalt: { total: 0.2043, firstToken: 0.1017 },
  },
  {
    id: 'repository',
    label: 'Repository question',
    detail: '13,885-token prompt, 37-token answer',
    llamaCpp: { total: 17.3505, firstToken: 16.1036 },
    basalt: { total: 0.4547, firstToken: 0.3924 },
  },
];

/** The task the share card shows: the largest gap of the five. */
export const SHARE_CARD_TASK = TASK_TIMINGS.find((task) => task.id === 'repository')!;

/** Two significant figures below 10 s, one decimal above. */
export const formatSeconds = (seconds: number): string => (
  seconds >= 10 ? `${seconds.toFixed(1)} s` : `${seconds.toPrecision(2)} s`
);

export const formatRatio = (task: TaskTiming): string => `${Math.round(task.llamaCpp.total / task.basalt.total)}×`;
