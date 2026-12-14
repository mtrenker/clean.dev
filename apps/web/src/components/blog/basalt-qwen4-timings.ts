/**
 * Qwen4-35B-A3B, thinking off. Framework and Basalt: 11 December 2026.
 * Desktop llama.cpp: 14 December 2026. Each pair is from one of three
 * requests, chosen by median client total, never by median first-token time.
 * Keep the measured seconds for the bars and ratios; round only for display.
 */
export const SYSTEMS = [
  { id: 'framework', short: 'Framework', engine: 'llama.cpp', hardware: 'Ryzen AI Max+ 395' },
  { id: 'cuda', short: '5090 cpp', engine: 'llama.cpp', hardware: 'RTX 5090' },
  { id: 'basalt', short: '5090 Basalt', engine: 'Basalt', hardware: 'RTX 5090' },
] as const;

export const SCALE_SECONDS = 18;

export interface RequestTiming {
  total: number;
  firstToken: number;
}

type TaskTiming = {
  id: string;
  label: string;
  detail: string;
} & Record<(typeof SYSTEMS)[number]['id'], RequestTiming>;

export const TASK_TIMINGS: TaskTiming[] = [
  {
    id: 'repository',
    label: 'Repository question',
    detail: '13,885 tokens in',
    framework: { total: 17.350547696987633, firstToken: 16.10364342298999 },
    cuda: { total: 1.7178582310152706, firstToken: 1.5103592259983998 },
    basalt: { total: 0.45466250999015756, firstToken: 0.39244749100180343 },
  },
  {
    id: 'extraction',
    label: 'JSON extraction',
    detail: '24 tickets, 347 tokens in',
    framework: { total: 8.826857200998347, firstToken: 0.5854627610096941 },
    cuda: { total: 3.552366971009178, firstToken: 0.21286566701019183 },
    basalt: { total: 0.41406461100268643, firstToken: 0.08735960999911185 },
  },
  {
    id: 'code-fix',
    label: 'Small code fix',
    detail: 'Overlapping intervals',
    framework: { total: 1.3266685600101482, firstToken: 0.49871846100722905 },
    cuda: { total: 0.3779634520178661, firstToken: 0.15607805701438338 },
    basalt: { total: 0.13155638999887742, firstToken: 0.08857248800632078 },
  },
  {
    id: 'tool-call',
    label: 'One tool call',
    detail: 'Request only, not executed',
    framework: { total: 1.9756402989878552, firstToken: 0.5308013539906824 },
    cuda: { total: 0.4752720730029978, firstToken: 0.18323669300298207 },
    basalt: { total: 0.204307093998068, firstToken: 0.10168513300595805 },
  },
  {
    id: 'explanation',
    label: 'Technical explanation',
    detail: '180 to 220 words requested',
    framework: { total: 6.889448551999521, firstToken: 0.5550088430027245 },
    cuda: { total: 1.7697536640043836, firstToken: 0.19948418097919784 },
    basalt: { total: 0.8040188549930463, firstToken: 0.1590502960025333 },
  },
];

export const SHARE_CARD_TASK = TASK_TIMINGS.find((task) => task.id === 'repository')!;

export const formatSeconds = (seconds: number) => `${seconds.toFixed(seconds < 1 ? 3 : 2)} s`;

export const desktopRatio = (task: TaskTiming) =>
  `${(task.cuda.total / task.basalt.total).toFixed(1)}×`;
