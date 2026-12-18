import type { Locale } from '@/lib/locale';
import type { Project } from '../projects';

const stories = {
  '18': {
    en: 'I led the handover of a Next.js platform from an agency to a new in-house team. I merged two products into one codebase and onboarded four new hires while the team kept shipping.',
    de: 'Ich habe die Übergabe einer Next.js-Plattform von einer Agentur an ein neues internes Team geleitet. Während die Produktentwicklung weiterlief, habe ich zwei Produkte in einer Codebasis zusammengeführt und vier neue Kollegen eingearbeitet.',
  },
  '16': {
    en: 'I rebuilt the optometry forms in React, with custom on-screen keyboards for store staff. I used XState to make the steps explicit and paired with the team daily so they could change the workflow themselves.',
    de: 'Für das Filialpersonal habe ich die Optometrieformulare in React neu gebaut, mit passenden Bildschirmtastaturen. Die Abläufe habe ich mit XState modelliert. Im täglichen Pair-Programming habe ich dem Team gezeigt, wie es die Abläufe selbst anpassen kann.',
  },
};

export const buildFeaturedProjectCases = (projects: Project[], locale: Locale) =>
  (['18', '16'] as const).map((id) => {
    const project = projects.find((candidate) => candidate.id === id);
    if (!project?.company) throw new Error(`Featured project ${id} is missing a company`);

    return {
      id: project.company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      company: project.company,
      role: project.title[locale],
      story: stories[id][locale],
      startDate: project.startDate,
      endDate: project.endDate,
    };
  });
