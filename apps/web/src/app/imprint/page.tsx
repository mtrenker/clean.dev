import type { Metadata } from 'next';
import Link from 'next/link';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata } from '@/lib/site-metadata';
import '../district.css';
import '../legal.css';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  return buildRouteMetadata('imprint', locale);
};

const ImprintPage = async () => {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const isGerman = locale === 'de';

  const relatedLabel = isGerman ? 'Auch relevant' : 'Related';
  const t = (id: string) => intl.formatMessage({ id });

  return (
    <main id="main-content" tabIndex={-1} className="district legal">
      <header className="legal-intro">
        <p className="district-title">{isGerman ? 'Rechtliches' : 'Legal'}</p>
        <h1>{t('imprint.heading')}</h1>
        <p>{t('imprint.subtitle')}</p>
        <Link className="legal-related" href="/privacy">
          {relatedLabel}: {t('privacy.heading')} →
        </Link>
      </header>

      <section className="legal-row" aria-labelledby="provider">
        <h2 id="provider">{t('imprint.serviceProvider.heading')}</h2>
        <address>
          <p><strong>Martin Trenker</strong></p>
          <p>Philipp-Loewenfeld-Str. 63<br />80339 München<br />{t('imprint.country')}</p>
        </address>
      </section>

      <section className="legal-row" aria-labelledby="contact">
        <h2 id="contact">{t('imprint.contact.heading')}</h2>
        <address>
          <p>
            <strong>{t('imprint.contact.email')}</strong>{' '}
            <a href="mailto:info@clean.dev">info@clean.dev</a>
          </p>
          <p>
            <strong>{t('imprint.contact.form')}</strong>{' '}
            <Link href="/contact">clean.dev/contact</Link>
          </p>
        </address>
      </section>

      <section className="legal-row" aria-labelledby="vat">
        <h2 id="vat">{t('imprint.vat.heading')}</h2>
        <div>
          <p>{t('imprint.vat.label')}</p>
          <p className="legal-id">DE262621028</p>
        </div>
      </section>

      <section className="legal-row" aria-labelledby="responsible">
        <h2 id="responsible">{t('imprint.responsible.heading')}</h2>
        <div>
          <p>{t('imprint.responsible.label')}</p>
          <p>Martin Trenker<br />Philipp-Loewenfeld-Str. 63<br />80339 München</p>
        </div>
      </section>

      <section className="legal-row" aria-labelledby="dispute-resolution">
        <h2 id="dispute-resolution">{t('imprint.eu.heading')}</h2>
        <div>
          <p>
            {t('imprint.eu.body')}{' '}
            <a href="https://ec.europa.eu/consumers/odr" rel="noopener noreferrer" target="_blank">https://ec.europa.eu/consumers/odr</a>
          </p>
          <p>
            {t('imprint.eu.email')}{' '}
            <a href="mailto:info@clean.dev">info@clean.dev</a>
          </p>
        </div>
      </section>

      <section className="legal-row" aria-labelledby="consumer-disputes">
        <h2 id="consumer-disputes">{t('imprint.consumer.heading')}</h2>
        <p>{t('imprint.consumer.body')}</p>
      </section>
    </main>
  );
};

export default ImprintPage;
