import { describe, expect, it } from 'vitest';
import { projects } from '../projects';
import { buildDouglasWorkCase } from './douglas-case';

describe('buildDouglasWorkCase', () => {
  it('consolidates the two chronological source records without changing them', () => {
    const sourceRecords = projects.filter((project) => ['19', '20'].includes(project.id));
    const workCase = buildDouglasWorkCase(projects, 'en');

    expect(sourceRecords).toHaveLength(2);
    expect(workCase.sourceProjectIds).toEqual(sourceRecords.map((project) => project.id));
    expect(workCase.startDate).toBe('2024-01');
    expect(workCase.endDate).toBe('2026-07');
    expect(workCase.role).toBe('React Expert → Technical Lead → Solutions Architect');
    expect(workCase.progression.map((step) => step.role)).toEqual([
      'React Expert',
      'Technical Lead',
      'Solutions Architect',
    ]);
  });

  it.each(['en', 'de'] as const)('keeps decisions and outcomes traceable across formats (%s)', (locale) => {
    const work = buildDouglasWorkCase(projects, locale);
    const records = projects.filter(project => work.sourceProjectIds.includes(project.id));
    const source = records.flatMap(project => [project.description[locale], ...project.highlights[locale]]);
    const dossier = work.dossierGroups.flatMap(group => group.highlights);
    const details = work.details.flatMap(section => section.paragraphs);

    for (const statement of [work.summary, work.inHouseService, ...work.personalOwnership, ...work.teamContribution]) {
      expect(source).toContain(statement);
    }
    for (const statement of [...details, ...work.highlights, work.inHouseService]) {
      expect(dossier).toContain(statement);
    }
    expect(new Set(dossier).size).toBe(dossier.length);
    expect(dossier.join(' ')).toContain('NestJS');
    expect(dossier.join(' ')).toContain('Jira, Confluence');
    expect(work.inHouseService).toMatch(locale === 'en' ? /in days.*three months/ : /wenigen Tagen.*drei Monate/);
  });

  it.each(['en', 'de'] as const)('distinguishes design, delivery and experimentation (%s)', (locale) => {
    const work = buildDouglasWorkCase(projects, locale);
    const [api, config] = work.personalOwnership;
    expect(api).toContain(locale === 'en' ? 'I designed the shared C#/.NET API' : 'die gemeinsame C#/.NET-API entworfen');
    expect(api).toMatch(locale === 'en' ? /Our team shipped REST.*GraphQL outside production/ : /Wir nutzten REST produktiv.*GraphQL blieb ein Experiment/);
    expect(config).toContain(locale === 'en' ? 'no longer required a release' : 'ohne neues Release');
    expect(work.highlights).toContain(api);
    expect(work.details.flatMap(section => section.paragraphs)).toContain(api);
  });

  it('includes the complete stack once across both phases', () => {
    const workCase = buildDouglasWorkCase(projects, 'en');

    expect(workCase.technologies).toEqual([...new Set(workCase.technologies)]);
    expect(workCase.technologies).toEqual(expect.arrayContaining([
      'react', 'typescript', 'node.js', 'nestjs', 'express', 'dotnet', 'csharp', 'graphql', 'rest',
    ]));
  });
});
