import Image from 'next/image';
import { createIntl, type IntlShape } from 'react-intl';
import { getConsultingAvailability } from '@/lib/availability';
import type { Locale } from '@/lib/locale';
import { CONTACT_EMAIL } from '@/lib/site-metadata';
import { labItems } from '../lab';
import type { Project } from '../projects';
import { buildDouglasWorkCase, type DouglasWorkCase, formatMonthPeriod } from './douglas-case';
import { buildFeaturedProjectCases } from './featured-cases';
import { PrintCvButton } from './print-cv-button';
import { cvRecommendation, engineeringRecommendations, type Recommendation } from './recommendation';
import { formatTechnologies } from './technology-names';
import '../district.css';
import './portfolio.css';

interface PortfolioViewProps {
  projects: Project[];
  locale: Locale;
  messages: Record<string, string>;
}

const Highlights = ({ items }: { items: string[] }) => items.length === 0 ? null : (
  <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
);

function TeamQuote({ quote }: { quote: Recommendation }) {
  return (
    <figure className="team-quote" lang="en">
      <blockquote cite={quote.sourceUrl}>“{quote.excerpt}”</blockquote>
      <figcaption>
        <a href={quote.sourceUrl}>{quote.author} ↗</a>
        {quote.role && `, ${quote.role}`}
      </figcaption>
    </figure>
  );
}

function DouglasDetails({ work, intl }: { work: DouglasWorkCase; intl: IntlShape }) {
  const t = (id: string) => intl.formatMessage({ id });
  return (
    <details className="case-notes">
      <summary>{t('work.case.details')}</summary>
      {work.details.map(({ heading, paragraphs }) => (
        <section key={heading}>
          <h4>{heading}</h4>
          {paragraphs.map(text => <p key={text}>{text}</p>)}
        </section>
      ))}
    </details>
  );
}

function SelectedProjects({ projects, locale, intl }: { projects: Project[]; locale: Locale; intl: IntlShape }) {
  const t = (id: string) => intl.formatMessage({ id });
  const douglas = buildDouglasWorkCase(projects, locale);
  const cases = [
    { ...douglas, story: t('work.case.douglas.service') },
    ...buildFeaturedProjectCases(projects, locale),
  ];
  return (
    <section className="portfolio-cases">
      <h2 className="district-title">{t('work.spotlight.heading')}</h2>
      {cases.map(work => (
        <article className="portfolio-entry" tabIndex={-1} id={work.id} key={work.id}>
          <header>
            <p>{formatMonthPeriod(work.startDate, work.endDate, locale)}</p>
            <h3>{work.company}</h3>
            <p>{work.role}</p>
          </header>
          <div>
            <p>{work.story}</p>
            {work.id === douglas.id && (
              <>
                <p>{t('work.case.douglas.team')}</p>
                <TeamQuote quote={cvRecommendation} />
                <DouglasDetails work={douglas} intl={intl} />
                <details className="case-notes">
                  <summary>{t('work.case.douglas.recommendations')}</summary>
                  {engineeringRecommendations.map(quote => <TeamQuote key={quote.author} quote={quote} />)}
                </details>
              </>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

function Systems({ locale, heading }: { locale: Locale; heading: string }) {
  return (
    <section className="portfolio-systems">
      <h2>{heading}</h2>
      {labItems.map(item => (
        <article className="portfolio-entry" key={item.id}>
          <header>
            <p>{item.period[locale]}</p>
            <h3>{item.title[locale]}</h3>
          </header>
          <div>
            <p>{item.ownership[locale]}</p>
            <p>{item.workflowExample?.[locale] ?? item.operations[locale]}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

function Timeline({ projects, locale, intl }: { projects: Project[]; locale: Locale; intl: IntlShape }) {
  const sorted = [...projects].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const entries = sorted.map(project => {
    const start = project.startDate.slice(0, 4);
    const end = project.endDate.slice(0, 4);
    return (
      <details key={project.id}>
        <summary>
          <span>{start === end ? start : `${start}–${end}`}</span>
          <strong>{project.company ?? project.industry?.[locale] ?? project.id}</strong>
          <span>{project.title[locale]}</span>
        </summary>
        <div>
          <p>{project.description[locale]}</p>
          <Highlights items={project.highlights[locale]} />
          <p className="portfolio-stack">{formatTechnologies(project.technologies)}</p>
        </div>
      </details>
    );
  });
  const recent = 6;
  return (
    <section id="timeline" tabIndex={-1} className="portfolio-timeline">
      <h2>{intl.formatMessage({ id: 'work.timeline.heading' })}</h2>
      <div className="work-log">{entries.slice(0, recent)}</div>
      {entries.length > recent && (
        <details className="case-notes">
          <summary>{intl.formatMessage({ id: 'work.timeline.more' }, { count: entries.length - recent })}</summary>
          <div className="work-log">{entries.slice(recent)}</div>
        </details>
      )}
      <p className="portfolio-stack">{intl.formatMessage({ id: 'work.certs.note' })}</p>
    </section>
  );
}

export function PortfolioView({ projects, locale, messages }: PortfolioViewProps) {
  const intl = createIntl({ locale, messages });
  const t = (id: string) => intl.formatMessage({ id });
  const { location, languages } = getConsultingAvailability(locale);
  return (
    <main id="main-content" className="district portfolio print:hidden">
      <header className="profile-intro">
        <Image src="/me.png" alt="" width={300} height={300} priority />
        <p className="portfolio-name">{t('work.title')} <span>{t('work.experience')}</span></p>
        <h1>{t('work.hero.heading')}</h1>
        <p>{t('work.hero.lead')}</p>
        <p className="portfolio-location">{location} · {languages}</p>
        <div>
          <PrintCvButton label={t('work.hero.print')} />
          <a href={`mailto:${CONTACT_EMAIL}`}>{t('work.hero.email')} ↗</a>
          <a href="#timeline">{t('work.timeline.heading')} ↓</a>
        </div>
      </header>
      <SelectedProjects projects={projects} locale={locale} intl={intl} />
      <Systems locale={locale} heading={t('work.systems.heading')} />
      <Timeline projects={projects} locale={locale} intl={intl} />
      <div className="article-links">
        <a href={`/work/dossier?locale=${locale}`} aria-label={t('work.hero.downloadAria')}>{t('work.hero.download')} ↓</a>
        <a href="/consulting">{t('sky.consulting')} →</a>
        <a href="/contact">{t('nav.contact')} →</a>
      </div>
    </main>
  );
}
