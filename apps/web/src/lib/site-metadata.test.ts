import { describe, expect, it } from 'vitest';
import { ARTICLE_SHARE_CARDS, buildArticleMetadata, buildRouteMetadata, ROUTES } from './site-metadata';
import type { Locale } from './locale';

const expected = {
  home: {
    en: ['Martin Trenker · clean.dev', 'Experiments and essays on building software, from team workflows to local AI. Selected engineering work by Martin Trenker.', 'Martin Trenker · clean.dev'],
    de: ['Martin Trenker · clean.dev', 'Experimente und Artikel über Softwareentwicklung, von Arbeitsabläufen im Team bis zu lokaler KI. Ausgewählte Projekte von Martin Trenker.', 'Martin Trenker · clean.dev'],
  },
  consulting: {
    en: ['Martin Trenker · Technical Lead and Solutions Architect · Munich and remote DACH', 'Technical Lead and Solutions Architect in Munich and remote DACH. I modernise architecture, improve delivery reliability, and keep AI workflows team-owned.', 'Martin Trenker · Technical Lead and Solutions Architect'],
    de: ['Martin Trenker · Technical Lead und Solutions Architect · München und remote im DACH-Raum', 'Technical Lead und Solutions Architect in München und remote im DACH-Raum. Ich modernisiere Architektur, verbessere Delivery und halte KI-Workflows überprüfbar.', 'Martin Trenker · Technical Lead und Solutions Architect'],
  },
  work: {
    en: ['Selected work and project history | clean.dev', 'From React expert to Technical Lead and Solutions Architect, including the Douglas POS and CRM modernisation across 1,200+ stores.', 'Selected work and project history'],
    de: ['Ausgewählte Projekte und Projekthistorie | clean.dev', 'Vom React-Experten zum Technical Lead und Solutions Architect, inklusive der POS-/CRM-Modernisierung bei Douglas in über 1.200 Filialen.', 'Ausgewählte Projekte und Projekthistorie'],
  },
  aiPractice: {
    en: ['AI-assisted engineering in practice | clean.dev', 'How AI-assisted engineering worked inside a client team at Douglas, and how coding agents fit into my daily work: bounded tasks, deterministic checks, human review.', 'AI-assisted engineering in practice'],
    de: ['AI-assisted engineering in practice | clean.dev', 'How AI-assisted engineering worked inside a client team at Douglas, and how coding agents fit into my daily work: bounded tasks, deterministic checks, human review.', 'AI-assisted engineering in practice'],
  },
  contact: {
    en: ['Project enquiry | clean.dev', 'Send Martin Trenker the context of your project, or book an introductory call. You get a direct answer about fit, in German or English, not a pitch.', 'Project enquiry'],
    de: ['Projektanfrage | clean.dev', 'Schicken Sie Martin Trenker den Kontext Ihres Projekts oder buchen Sie ein Erstgespräch. Direkte Einschätzung zur Passung, kein Verkaufsgespräch.', 'Projektanfrage'],
  },
  blog: {
    en: ['Articles | clean.dev', 'Personal notes on software and local AI: small experiments and what I noticed along the way.', 'Articles'],
    de: ['Artikel | clean.dev', 'Persönliche Notizen zu Software und lokaler KI: kleine Experimente und was mir dabei aufgefallen ist.', 'Artikel'],
  },
  imprint: {
    en: ['Imprint | clean.dev', 'Legal information and imprint according to German law (§ 5 TMG).', 'Imprint | clean.dev'],
    de: ['Impressum | clean.dev', 'Rechtliche Angaben und Impressum gemäß deutschem Recht (§ 5 TMG).', 'Impressum | clean.dev'],
  },
  privacy: {
    en: ['Privacy Policy | clean.dev', 'Privacy policy and information about the processing of personal data on clean.dev according to the GDPR.', 'Privacy Policy | clean.dev'],
    de: ['Datenschutzerklärung | clean.dev', 'Datenschutzerklärung und Informationen zur Verarbeitung personenbezogener Daten auf clean.dev gemäß DSGVO.', 'Datenschutzerklärung | clean.dev'],
  },
} as const;

const months = /\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/i;

describe('unlisted practice brief route', () => {
  it('is noindex, nofollow, canonical, and outside the sitemap', () => {
    const definition = ROUTES.aiPractice;

    expect(definition.path).toBe('/work/ai-assisted-engineering');
    expect(definition.sitemap).toBe(false);
    expect(definition.robots).toEqual({ index: false, follow: false });
    expect(buildRouteMetadata('aiPractice', 'en').robots).toEqual({ index: false, follow: false });
    expect(buildRouteMetadata('aiPractice', 'en').alternates?.canonical).toBe('/work/ai-assisted-engineering');
  });

  it('carries identical English copy in both locales while the page is English-only', () => {
    // Intentional for the first delivery (#116). Replaced when the brief is
    // localised, and asserted here so the decision stays visible.
    expect(expected.aiPractice.de).toEqual(expected.aiPractice.en);
  });
});

describe('site metadata', () => {
  it('builds the approved metadata for every route and locale', () => {
    for (const key of Object.keys(ROUTES) as (keyof typeof ROUTES)[]) {
      for (const locale of ['en', 'de'] as Locale[]) {
        const metadata = buildRouteMetadata(key, locale);
        const [title, description, ogTitle] = expected[key][locale];
        const openGraph = metadata.openGraph as Record<string, unknown>;
        const twitter = metadata.twitter as Record<string, unknown>;

        expect(metadata.title).toBe(title);
        expect(metadata.description).toBe(description);
        expect(metadata.alternates?.canonical).toBe(ROUTES[key].path);
        expect(metadata.alternates?.languages).toBeUndefined();
        expect(openGraph.title).toBe(ogTitle);
        expect(openGraph.description).toBe(description);
        expect(openGraph.url).toBe(metadata.alternates?.canonical);
        expect(openGraph.type).toBe('website');
        expect(openGraph.alternateLocale).toBeUndefined();
        expect(openGraph.images).toEqual([{
          url: 'https://clean.dev/opengraph-image',
          width: 1200,
          height: 630,
          alt: 'clean.dev share card: Martin Trenker, Technical Lead and Solutions Architect, Munich and remote DACH.',
        }]);
        expect(twitter.card).toBe('summary_large_image');
        expect(twitter.site).toBeUndefined();
        expect(twitter.creator).toBeUndefined();
        expect(twitter.images).toEqual([{
          url: 'https://clean.dev/opengraph-image',
          alt: 'clean.dev share card: Martin Trenker, Technical Lead and Solutions Architect, Munich and remote DACH.',
        }]);
        expect(description).not.toMatch(/\d+\s*days/i);
        expect(description).not.toMatch(months);
      }
    }
  });

  it('keeps the eight canonical paths explicit and unique', () => {
    expect(Object.values(ROUTES).map((route) => route.path)).toEqual([
      '/', '/consulting', '/work', '/work/ai-assisted-engineering', '/contact', '/blog', '/imprint', '/privacy',
    ]);
  });

  it('builds complete article metadata', () => {
    const metadata = buildArticleMetadata({
      slug: 'owned-ai',
      frontmatter: {
        title: 'AI workflows teams can own',
        description: 'A practical note.',
        date: '2026-08-20',
        updated: '2026-08-22',
      },
    });
    const openGraph = metadata.openGraph as Record<string, unknown>;

    expect(metadata.alternates?.canonical).toBe('/blog/owned-ai');
    expect(metadata.alternates?.types).toEqual({ 'application/rss+xml': 'https://clean.dev/blog/rss.xml' });
    expect(openGraph.type).toBe('article');
    expect(openGraph.locale).toBe('en_US');
    expect(openGraph.publishedTime).toBe('2026-08-20T00:00:00.000Z');
    expect(openGraph.modifiedTime).toBe('2026-08-22T00:00:00.000Z');
    expect(openGraph.authors).toEqual(['Martin Trenker']);
    expect(openGraph.images).toEqual([{
      url: 'https://clean.dev/opengraph-image',
      width: 1200,
      height: 630,
      alt: 'clean.dev share card: Martin Trenker, Technical Lead and Solutions Architect, Munich and remote DACH.',
    }]);
    expect((metadata.twitter as Record<string, unknown>).images).toEqual([{
      url: 'https://clean.dev/opengraph-image',
      alt: 'clean.dev share card: Martin Trenker, Technical Lead and Solutions Architect, Munich and remote DACH.',
    }]);
  });

  it('uses an article share card for Open Graph and Twitter when the article has one', () => {
    const slug = 'basalt-vs-framework-qwen4';
    const metadata = buildArticleMetadata({
      slug,
      frontmatter: { title: 'Qwen4 speed test', description: 'A note.', date: '2026-12-11' },
    });
    const alt = ARTICLE_SHARE_CARDS[slug].alt;

    expect((metadata.openGraph as Record<string, unknown>).images).toEqual([{
      url: `https://clean.dev/blog/${slug}/share.png`,
      width: 1200,
      height: 630,
      alt,
    }]);
    expect((metadata.twitter as Record<string, unknown>).images).toEqual([{
      url: `https://clean.dev/blog/${slug}/share.png`,
      alt,
    }]);
  });
});
