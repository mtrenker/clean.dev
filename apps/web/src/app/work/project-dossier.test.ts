import { createIntl } from 'react-intl';
import { describe, expect, it } from 'vitest';
import deMessages from '@/messages/de.json';
import enMessages from '@/messages/en.json';
import { projects } from '../projects';
import { buildDouglasWorkCase } from './douglas-case';
import { buildPrintCv } from './print-cv-data';
import { buildProjectDossier } from './project-dossier';
import { cvRecommendation } from './recommendation';

describe('buildProjectDossier', () => {
  it.each(['en', 'de'] as const)('keeps contact and availability above the chronological record (%s)', locale => {
    const messages = locale === 'de' ? deMessages : enMessages;
    const intl = createIntl({ locale, messages });
    const dossier = buildProjectDossier(projects, locale, intl);

    expect(new TextDecoder().decode(new TextEncoder().encode(dossier))).toBe(dossier);
    expect(dossier.startsWith(locale === 'en' ? '# Project dossier: Martin Trenker' : '# Projektdossier: Martin Trenker')).toBe(true);
    expect(dossier).toContain('UTF-8 Markdown');
    expect(dossier).toContain('Technical Lead; Solutions Architect');
    expect(dossier).toContain(messages['work.about.p1']);
    expect(dossier).toContain(locale === 'en' ? 'Availability: Available' : 'Verfügbarkeit: Verfügbar');
    expect(dossier).toContain(locale === 'en' ? 'Munich and remote DACH' : 'München und remote im DACH-Raum');
    expect(dossier).toContain(locale === 'en' ? 'German and English' : 'Deutsch und Englisch');
    expect(dossier).toContain(locale === 'en' ? '2–5 days/week' : '2–5 Tage/Woche');
    expect(dossier).toContain('[info@clean.dev](mailto:info@clean.dev)');
    expect(dossier.indexOf('mailto:')).toBeLessThan(dossier.indexOf('### Douglas GmbH'));
    const douglas = dossier.split('### Douglas GmbH')[1].split('### Oetker Digital GmbH')[0];
    expect(douglas).toContain(`> “${cvRecommendation.excerpt}”`);
    expect(douglas).toContain(`[Christoph Meier](${cvRecommendation.sourceUrl}), Product Owner, Douglas`);
    expect(dossier.split(cvRecommendation.excerpt)).toHaveLength(2);
    expect(dossier).not.toMatch(/Measured fact|Unmeasured observation|Gemessener Fakt|Unquantifizierte Beobachtung/);
  });

  it.each(['en', 'de'] as const)('lists every project and system once with the complete stack (%s)', locale => {
    const intl = createIntl({ locale, messages: locale === 'de' ? deMessages : enMessages });
    const dossier = buildProjectDossier(projects, locale, intl);
    const cv = buildPrintCv(projects, locale, intl);
    const entries = [...cv.entries, ...cv.labEntries];
    expect(dossier.match(/^### .+$/gm)).toEqual(entries.map(entry => `### ${entry.name}`));
    for (const entry of entries) {
      expect(dossier).toContain(entry.description);
      expect(dossier).toContain(entry.technologies);
      if (!entry.dossierGroups) {
        for (const highlight of entry.highlights) expect(dossier).toContain(highlight);
      }
    }
    const work = buildDouglasWorkCase(projects, locale);
    for (const group of work.dossierGroups) {
      expect(dossier).toContain(`#### ${group.heading}`);
      for (const statement of group.highlights) expect(dossier.split(statement)).toHaveLength(2);
    }
    expect(dossier).toContain(locale === 'en' ? 'isolated worktree' : 'isolierter Worktree');
    expect(dossier).not.toMatch(/undefined|\bwork\.[a-z]/);
  });
});
