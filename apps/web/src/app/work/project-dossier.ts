import type { IntlShape } from 'react-intl';
import { getConsultingAvailability } from '@/lib/availability';
import type { Locale } from '@/lib/locale';
import type { Project } from '../projects';
import { buildPrintCv, type PrintCvEntry, RECENT_PROJECT_COUNT } from './print-cv-data';
import { DOUGLAS_CASE_ID } from './douglas-case';
import { cvRecommendation } from './recommendation';

const copy = {
  en: {
    title: 'Project dossier', documentLanguage: 'Document language: en (English)',
    documentFormat: 'Document format', profile: 'Profile', roleTitles: 'Role titles',
    availability: 'Availability', location: 'Location and work model', languages: 'Languages',
    utilization: 'Utilization', coreSkills: 'Core skills', recentProjects: 'Recent projects',
    sectors: 'Sectors',
  },
  de: {
    title: 'Projektdossier', documentLanguage: 'Dokumentsprache: de (Deutsch)',
    documentFormat: 'Dokumentformat', profile: 'Profil', roleTitles: 'Rollen',
    availability: 'Verfügbarkeit', location: 'Standort und Arbeitsmodell', languages: 'Sprachen',
    utilization: 'Auslastung', coreSkills: 'Kernkompetenzen', recentProjects: 'Aktuelle Projekte',
    sectors: 'Branchen',
  },
};

const bulletList = (items: string[]) => items.map(item => `- ${item}`).join('\n');

export const buildProjectDossier = (projects: Project[], locale: Locale, intl: IntlShape): string => {
  const labels = copy[locale];
  const availability = getConsultingAvailability(locale);
  const cv = buildPrintCv(projects, locale, intl);
  const sectors = [...new Set(projects.flatMap(project => project.industry ? [project.industry[locale]] : []))]
    .sort((a, b) => a.localeCompare(b, locale));

  // Unlike the compact print chronology, keep every project's highlights and stack searchable.
  const entryMarkdown = (entry: PrintCvEntry) => [
    `### ${entry.name}`,
    [entry.period, entry.role, ...entry.context].filter(Boolean).join(' · '),
    entry.description,
    entry.dossierGroups
      ? entry.dossierGroups.map(group => `#### ${group.heading}\n\n${bulletList(group.highlights)}`).join('\n\n')
      : bulletList(entry.highlights),
    entry.id === DOUGLAS_CASE_ID
      ? `> “${cvRecommendation.excerpt}”\n>\n> [${cvRecommendation.author}](${cvRecommendation.sourceUrl}), ${cvRecommendation.role}`
      : '',
    `**${cv.technologiesHeading}:** ${entry.technologies}`,
  ].filter(Boolean).join('\n\n');

  return [
    `# ${labels.title}: ${cv.name}`,
    bulletList([
      labels.documentLanguage,
      `${labels.documentFormat}: UTF-8 Markdown`,
    ]),
    `## ${labels.profile}`,
    cv.about[0],
    bulletList([
      `${labels.roleTitles}: Technical Lead; Solutions Architect`,
      `${labels.availability}: ${availability.status}`,
      `${labels.location}: ${availability.location}`,
      `${labels.languages}: ${availability.languages}`,
      `${labels.utilization}: ${availability.schedule}`,
      `${labels.sectors}: ${sectors.join(', ')}`,
    ]),
    `## ${cv.contactHeading}`,
    cv.contactLines.map(line => `[${line.text}](${line.href})`).join(' · '),
    `## ${labels.coreSkills}`,
    cv.technologies,
    `## ${labels.recentProjects}`,
    ...cv.entries.slice(0, RECENT_PROJECT_COUNT).map(entryMarkdown),
    `## ${cv.earlierHeading}`,
    ...cv.entries.slice(RECENT_PROJECT_COUNT).map(entryMarkdown),
    cv.certsNote,
    `## ${cv.labHeading}`,
    ...cv.labEntries.map(entryMarkdown),
  ].join('\n\n').concat('\n');
};
