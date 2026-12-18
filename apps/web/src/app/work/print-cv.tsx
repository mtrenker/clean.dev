import React from 'react';
import Image from 'next/image';
import { createIntl } from 'react-intl';
import { type Locale } from '@/lib/locale';
import { type Project } from '../projects';
import { buildPrintCv, type PrintCvEntry, RECENT_PROJECT_COUNT } from './print-cv-data';
import { cvRecommendation } from './recommendation';

interface WorkPrintCvProps {
  projects: Project[];
  locale: Locale;
  messages: Record<string, string>;
}

const PrintLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="font-mono text-[7pt] font-semibold uppercase tracking-[0.14em] text-[var(--print-ink-mute)]">
    {children}
  </p>
);

const PrintSectionHeader = ({ title, meta }: { title: string; meta?: string }) => (
  <div className="flex items-end justify-between gap-[6mm] border-b border-[var(--print-ink)] pb-[1.6mm]">
    <h2 className="text-[13pt] font-medium leading-none tracking-[-0.015em] text-[var(--print-ink)]">{title}</h2>
    {meta ? <PrintLabel>{meta}</PrintLabel> : null}
  </div>
);

const PrintHighlights = ({ highlights }: { highlights: string[] }) => (
  <ul className="mt-[1.5mm] space-y-[0.7mm]">
    {highlights.map((highlight) => (
      <li key={highlight} className="grid grid-cols-[3.5mm_1fr] text-[8.5pt] leading-[1.35] text-[var(--print-ink-sec)]">
        <span aria-hidden="true" className="font-mono text-[var(--print-rust)]">+</span>
        <span className="hyphens-auto">{highlight}</span>
      </li>
    ))}
  </ul>
);

const PrintHistoryEntry = ({ entry }: { entry: PrintCvEntry }) => (
  <article className="grid break-inside-avoid grid-cols-[26mm_1fr] gap-[6mm] border-t border-[var(--print-rule)] py-[2.1mm] first:border-t-0">
    <div>
      <p className="font-mono text-[8.5pt] font-semibold leading-[1.3] text-[var(--print-ink)]">{entry.period}</p>
      {entry.context.map((line) => (
        <p key={line} className="mt-[0.7mm] font-mono text-[7pt] leading-[1.35] text-[var(--print-ink-mute)]">{line}</p>
      ))}
    </div>
    <div>
      {entry.role.length > 0 && (
        <p className="font-mono text-[7pt] font-semibold uppercase tracking-[0.14em] text-[var(--print-rust)]">{entry.role}</p>
      )}
      <h3 className="mt-[0.6mm] text-[11pt] font-semibold leading-[1.2] text-[var(--print-ink)]">{entry.name}</h3>
      <p className="mt-[1.2mm] text-[9pt] leading-[1.4] text-[var(--print-ink-sec)] hyphens-auto">{entry.description}</p>
      {entry.highlights.length > 0 && <PrintHighlights highlights={entry.highlights} />}
      <p className="mt-[1.5mm] font-mono text-[7.5pt] leading-[1.45] text-[var(--print-ink-mute)]">{entry.technologies}</p>
    </div>
  </article>
);

const EarlierProject = ({ entry }: { entry: PrintCvEntry }) => (
  <article className="grid break-inside-avoid grid-cols-[26mm_1fr] gap-[6mm] border-b border-[var(--print-rule)] py-[1.8mm]">
    <p className="font-mono text-[8.5pt] font-semibold leading-[1.4]">{entry.period}</p>
    <div>
      <h3 className="text-[10pt] font-semibold leading-[1.2]">
        {entry.name} <span className="font-normal text-[var(--print-rust)]"> / {entry.role}</span>
      </h3>
      <p className="mt-[0.8mm] text-[9pt] leading-[1.3] text-[var(--print-ink-sec)]">{entry.description}</p>
    </div>
  </article>
);

export const WorkPrintCv: React.FC<WorkPrintCvProps> = ({ projects, locale, messages }) => {
  const intl = createIntl({ locale, messages });
  const cv = buildPrintCv(projects, locale, intl);

  return (
    <div data-print-document className="hidden bg-white font-sans text-[var(--print-ink)] print:block">
      {/* Brand masthead */}
      <header className="flex items-center justify-between border-b-2 border-[var(--print-ink)] pb-[3mm]">
        <p className="flex items-center gap-[2.5mm] font-mono text-[9pt] font-semibold uppercase tracking-[0.14em] text-[var(--print-ink)]">
          <span aria-hidden="true" className="inline-flex h-[6mm] w-[6mm] items-center justify-center border border-[var(--print-rust)] text-[var(--print-rust)]">/</span>
          clean.dev
        </p>
        <PrintLabel>{`${cv.docLabel} · ${cv.updatedLabel}`}</PrintLabel>
      </header>

      {/* Identity + rail */}
      <section className="mt-[7mm] grid grid-cols-[1fr_46mm] gap-[10mm]">
        <div>
          <h1 className="text-[27pt] font-medium leading-[1.04] tracking-[-0.02em] text-[var(--print-ink)]">{cv.name}</h1>
          <p className="mt-[2.5mm] text-[11pt] leading-[1.45] text-[var(--print-ink-sec)]">{cv.subtitle}</p>
          <div className="mt-[2mm]">
            <PrintLabel>{cv.experience}</PrintLabel>
          </div>
          <hr className="mt-[6mm] w-[14mm] border-0 border-t-2 border-[var(--print-rust)]" />
          {cv.about.map((paragraph) => (
            <p key={paragraph} className="mt-[4mm] text-[10.5pt] leading-[1.42] text-[var(--print-ink-sec)] hyphens-auto">
              {paragraph}
            </p>
          ))}
        </div>
        <aside>
          <Image
            alt={cv.photoAlt}
            className="size-[40mm] [border-radius:50%] object-cover"
            height={300}
            priority
            src="/me.png"
            width={300}
          />
          <div className="mt-[5mm]">
            <PrintLabel>{cv.contactHeading}</PrintLabel>
            <ul className="mt-[1.8mm] space-y-[1mm]">
              {cv.contactLines.map((line) => (
                <li key={line.href} className="leading-none">
                  <a className="font-mono text-[8pt] leading-[1.35] text-[var(--print-ink)] [overflow-wrap:anywhere]" href={line.href}>
                    {line.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-[5mm]">
            <PrintLabel>{cv.technologiesHeading}</PrintLabel>
            <p className="mt-[1.8mm] text-[9pt] leading-[1.45] text-[var(--print-ink-sec)]">{cv.technologies}</p>
          </div>
        </aside>
      </section>

      <figure lang="en" className="mt-[5mm] break-inside-avoid border-l-2 border-[var(--print-rust)] pl-[4mm]">
        <blockquote cite={cvRecommendation.sourceUrl} className="text-[10.5pt] leading-[1.35]">
          “{cvRecommendation.excerpt}”
        </blockquote>
        <figcaption className="mt-[1mm] text-[9pt] text-[var(--print-ink-sec)]">
          <a href={cvRecommendation.sourceUrl} className="font-semibold">{cvRecommendation.author}</a>, {cvRecommendation.role}
        </figcaption>
      </figure>

      {/* Availability */}
      <section className="mt-[6mm] flex break-inside-avoid items-baseline gap-[4mm] border border-[var(--print-rule)] px-[4mm] py-[2.5mm]">
        <div className="shrink-0"><PrintLabel>{cv.availabilityLabel}</PrintLabel></div>
        <p className="text-[9pt] leading-[1.4] text-[var(--print-ink)]">{cv.availabilityText}</p>
      </section>

      {/* Selected examples: concrete ownership with its attribution */}
      <section data-print-examples className="mt-[7mm] break-inside-avoid">
        <PrintSectionHeader meta={cv.examplesMeta} title={cv.examplesHeading} />
        <div className="mt-[4.5mm] grid grid-cols-3 gap-[8mm]">
          {cv.examples.map((example) => (
            <div key={example.number}>
              <p className="font-mono text-[10.5pt] font-semibold text-[var(--print-rust)]">{example.number}</p>
              <div className="mt-[1mm]">
                <PrintLabel>{example.label}</PrintLabel>
              </div>
              <h3 className="mt-[1.8mm] text-[10pt] font-semibold leading-[1.3] text-[var(--print-ink)]">{example.heading}</h3>
              <p className="mt-[1.5mm] text-[10pt] leading-[1.45] text-[var(--print-ink-sec)]">{example.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Project history — the dossier pages, deliberately starting on a fresh sheet */}
      <section className="break-before-page">
        <div className="break-after-avoid">
          <PrintSectionHeader meta={cv.name} title={cv.historyHeading} />
        </div>
        <div className="mt-[1mm]">
          {cv.entries.slice(0, RECENT_PROJECT_COUNT).map((entry) => (
            <PrintHistoryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      </section>

      <section className="break-before-page">
        <PrintSectionHeader meta={cv.name} title={cv.earlierHeading} />
        {cv.entries.slice(RECENT_PROJECT_COUNT).map((entry) => (
          <EarlierProject key={entry.id} entry={entry} />
        ))}
        <p
          data-print-certifications
          className="mt-[1mm] break-inside-avoid pt-[2.5mm] font-mono text-[7pt] leading-[1.5] text-[var(--print-ink-mute)]"
        >
          {cv.certsNote}
        </p>
      </section>

      {/* Lab — self-funded production proof */}
      <section data-print-lab className="break-before-page">
        <div className="break-after-avoid">
          <PrintSectionHeader meta={cv.labMeta} title={cv.labHeading} />
        </div>
        <div className="mt-[1mm]">
          {cv.labEntries.map((entry) => (
            <PrintHistoryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      </section>
    </div>
  );
};
