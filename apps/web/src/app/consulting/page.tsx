import type { Metadata, NextPage } from 'next';
import Image from 'next/image';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { getConsultingAvailability } from '@/lib/availability';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata } from '@/lib/site-metadata';
import '../district.css';
import './consulting.css';

const SITUATIONS = ['momentum', 'strategy', 'ai'] as const;
const CAPABILITIES = ['architecture', 'leadership', 'aiWorkflows'] as const;
const FORMATS = ['embedded', 'assessment', 'advisory'] as const;
const FORMAT_POINTS = ['1', '2', '3'] as const;
// The AI answer carries the trust boundary, so it starts open.
const QUESTIONS = [
  { key: 'ai', open: true },
  { key: 'handsOn', open: false },
  { key: 'partTime', open: false },
  { key: 'onsite', open: false },
] as const;

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  return buildRouteMetadata('consulting', locale);
};

const ConsultingPage: NextPage = async () => {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const t = (id: string) => intl.formatMessage({ id });
  const availability = getConsultingAvailability(locale);

  return (
    <main id="main-content" tabIndex={-1} className="district consulting">
      <header className="consulting-intro">
        <p className="district-title">{t('sky.consulting')}</p>
        <h1>{t('home.hero.heading')}</h1>
        <p>{t('home.hero.lead')}</p>
        <p className="consulting-availability">
          <Image src="/me.png" alt="" width={56} height={56} />
          <span>
            <span>{availability.summary}</span>
            <span>{availability.eyebrow}</span>
          </span>
        </p>
        <div className="consulting-actions">
          <a className="consulting-primary" href="/contact">{t('home.hero.cta.contact')}</a>
          <a href="/work">{t('home.hero.cta.work')} →</a>
        </div>
      </header>

      <section id="bring-me-in" className="consulting-row" aria-labelledby="consulting-situations">
        <h2 id="consulting-situations">{t('home.situations.heading')}</h2>
        <ol className="consulting-list">
          {SITUATIONS.map((situation) => (
            <li key={situation}>
              <h3>{t(`home.situations.${situation}.title`)}</h3>
              <p>{t(`home.situations.${situation}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="how-i-help" tabIndex={-1} className="consulting-row" aria-labelledby="consulting-help">
        <h2 id="consulting-help">{t('home.help.heading')}</h2>
        <div>
          <p id="how-i-work" className="consulting-lead">{t('home.help.approach')}</p>
          <ol className="consulting-list">
            {CAPABILITIES.map((capability) => (
              <li key={capability}>
                <h3>{t(`home.help.${capability}.title`)}</h3>
                <p>{t(`home.help.${capability}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="ways-to-work" className="consulting-row" aria-labelledby="consulting-formats">
        <h2 id="consulting-formats">{t('home.formats.heading')}</h2>
        <div>
          <ul className="consulting-list">
            {FORMATS.map((format) => (
              <li key={format}>
                <h3>{t(`home.formats.${format}.title`)}</h3>
                <p className="consulting-cadence">{t(`home.formats.${format}.cadence`)}</p>
                <ul className="consulting-points">
                  {FORMAT_POINTS.map((point) => <li key={point}>{t(`home.formats.${format}.${point}`)}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <p className="consulting-note">{t('home.formats.note')}</p>
        </div>
      </section>

      <section id="engagements" className="consulting-row" aria-labelledby="consulting-work">
        <h2 id="consulting-work">{t('consulting.work.heading')}</h2>
        <ul className="consulting-links">
          <li><a href="/work#douglas">Douglas: {t('home.proof.heading')} →</a></li>
          <li><a href="/work">{t('consulting.work.all')} →</a></li>
        </ul>
      </section>

      <section id="questions" className="consulting-row" aria-labelledby="consulting-questions">
        <h2 id="consulting-questions">{t('home.questions.heading')}</h2>
        <div className="consulting-questions">
          {QUESTIONS.map(({ key, open }) => (
            <details key={key} open={open}>
              <summary><h3>{t(`home.questions.${key}.q`)}</h3></summary>
              <p>{t(`home.questions.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact-cta" className="consulting-row" aria-labelledby="consulting-contact">
        <h2 id="consulting-contact">{t('home.contact.heading')}</h2>
        <div>
          <p className="consulting-lead">{t('home.contact.lead')}</p>
          <div className="consulting-actions">
            <a className="consulting-primary" href="/contact">{t('home.contact.cta')}</a>
            <span>{t('home.contact.note')}</span>
          </div>
        </div>
      </section>
    </main>
  );
};

export default ConsultingPage;
