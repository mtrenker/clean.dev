import type { Locale } from '@/lib/locale';
import { douglasHighlights, type Project } from '../projects';

export const DOUGLAS_CASE_ID = 'douglas';
const DOUGLAS_PROJECT_IDS = ['19', '20'] as const;

const caseCopy = {
  en: {
    roles: ['React Expert', 'Technical Lead', 'Solutions Architect'],
    decision: {
      heading: 'Why a separate C#/.NET API?',
      body: 'A separate service let us plan for the new scaling and resilience requirements independently of the TypeScript backend. I chose C# because the team knew it well.',
    },
    linksHeading: 'Short links and QR codes',
    checkoutHeading: 'Releasing while the shops were open',
    teamHeading: 'How we worked together',
  },
  de: {
    roles: ['React-Experte', 'Technical Lead', 'Solutions Architect'],
    decision: {
      heading: 'Warum eine eigene C#/.NET-API?',
      body: 'Mit einem eigenen Dienst konnten wir Skalierung und Ausfallsicherheit unabhängig vom TypeScript-Backend planen. Ich habe C# gewählt, weil sich das Team damit gut auskannte.',
    },
    linksHeading: 'Kurzlinks und QR-Codes',
    checkoutHeading: 'Updates während der Öffnungszeiten',
    teamHeading: 'Zusammenarbeit im Team',
  },
};

const findProject = (projects: Project[], id: string) => {
  const project = projects.find((candidate) => candidate.id === id);
  if (!project) throw new Error(`Douglas source project ${id} is missing`);
  return project;
};

export const isDouglasProject = (project: Project) => DOUGLAS_PROJECT_IDS.includes(project.id as typeof DOUGLAS_PROJECT_IDS[number]);

export const formatMonthPeriod = (startDate: string, endDate: string, locale: Locale) => {
  const formatter = new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const format = (date: string) => formatter.format(new Date(`${date}-01T00:00:00Z`));
  return `${format(startDate)} – ${format(endDate)}`;
};

export const buildDouglasWorkCase = (projects: Project[], locale: Locale) => {
  const technicalLead = findProject(projects, DOUGLAS_PROJECT_IDS[0]);
  const solutionsArchitect = findProject(projects, DOUGLAS_PROJECT_IDS[1]);
  const { lead, architect } = douglasHighlights[locale];
  const copy = caseCopy[locale];

  return {
    id: DOUGLAS_CASE_ID,
    sourceProjectIds: [...DOUGLAS_PROJECT_IDS] as string[],
    company: technicalLead.company ?? 'Douglas GmbH',
    role: copy.roles.join(' → '),
    progression: copy.roles.map((role, index) => ({ role, number: `0${index + 1}` })),
    mandate: technicalLead.description[locale],
    summary: solutionsArchitect.description[locale],
    inHouseService: lead.links,
    details: [
      { heading: copy.decision.heading, paragraphs: [architect.api, copy.decision.body] },
      { heading: copy.checkoutHeading, paragraphs: [lead.recovery] },
      { heading: copy.teamHeading, paragraphs: [lead.mentoring, architect.tools] },
    ],
    dossierGroups: [
      { heading: copy.checkoutHeading, highlights: [lead.checkout, lead.recovery] },
      { heading: copy.decision.heading, highlights: [architect.api, copy.decision.body, architect.configuration, architect.backend] },
      { heading: copy.linksHeading, highlights: [lead.links] },
      { heading: copy.teamHeading, highlights: [lead.mentoring, architect.tools, architect.dashboard] },
    ],
    personalOwnership: [architect.api, architect.configuration],
    teamContribution: [lead.mentoring, architect.dashboard],
    highlights: [
      lead.checkout, architect.api, copy.decision.body, architect.configuration,
      lead.mentoring, architect.tools,
    ],
    technologies: [...new Set([technicalLead, solutionsArchitect].flatMap((project) => project.technologies))],
    startDate: technicalLead.startDate,
    endDate: solutionsArchitect.endDate,
    city: technicalLead.city,
    industry: technicalLead.industry?.[locale] ?? '',
  };
};

export type DouglasWorkCase = ReturnType<typeof buildDouglasWorkCase>;
