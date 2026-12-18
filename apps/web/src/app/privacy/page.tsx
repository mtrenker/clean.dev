import type { Metadata } from 'next';
import Link from 'next/link';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata } from '@/lib/site-metadata';
import '../district.css';
import '../legal.css';

const PROTON_PRIVACY_URL = 'https://proton.me/legal/privacy';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  return buildRouteMetadata('privacy', locale);
};

const PrivacyPage = async () => {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const isGerman = locale === 'de';

  const updatedLabel = isGerman ? 'Stand' : 'Updated';
  const controllerLabel = isGerman ? 'Verantwortlicher' : 'Controller';
  const contentLabel = isGerman ? 'Inhalt' : 'Contents';
  const relatedLabel = isGerman ? 'Auch relevant' : 'Related';
  const noCookies = isGerman ? 'keine Tracking-Cookies' : 'no tracking cookies';
  const externalBooking = isGerman ? 'externe Terminbuchung' : 'external appointment booking';
  const t = (id: string) => intl.formatMessage({ id });

  const sections = [
    { id: 'controller', title: t('privacy.controller.heading') },
    { id: 'contact-form', title: t('privacy.contactForm.heading') },
    { id: 'booking', title: t('privacy.booking.heading') },
    { id: 'review-flow', title: t('privacy.reviewFlow.heading') },
    { id: 'hosting', title: t('privacy.hosting.heading') },
    { id: 'rights', title: t('privacy.rights.heading') },
    { id: 'authority', title: t('privacy.authority.heading') },
  ];
  const [controller, contactForm, booking, reviewFlow, hosting, rights, authority] = sections;

  return (
    <main id="main-content" tabIndex={-1} className="district legal">
      <header className="legal-intro">
        <p className="district-title">{isGerman ? 'Rechtliches' : 'Legal'}</p>
        <h1>{t('privacy.heading')}</h1>
        <p>{t('privacy.subtitle')}</p>
        <dl className="legal-facts">
          <div><dt>{updatedLabel}</dt><dd>August 2026</dd></div>
          <div><dt>{controllerLabel}</dt><dd>Martin Trenker</dd></div>
        </dl>
        <p className="legal-notes">{noCookies} · {externalBooking}</p>
        <Link className="legal-related" href="/imprint">
          {relatedLabel}: {t('imprint.heading')} →
        </Link>
      </header>

      <div className="spread">
        <nav aria-label={contentLabel}>
          <p>{contentLabel}</p>
          {sections.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
        </nav>

        <article className="prose">
          <section>
            <h2 id={controller.id} tabIndex={-1}>{controller.title}</h2>
            <p><strong>Martin Trenker</strong></p>
            <address>
              Philipp-Loewenfeld-Str. 63<br />
              80339 München<br />
              {t('imprint.country')}
            </address>
            <p>
              <strong>{t('privacy.contact.email')}</strong>{' '}
              <a href="mailto:info@clean.dev">info@clean.dev</a>
            </p>
          </section>

          <section>
            <h2 id={contactForm.id} tabIndex={-1}>{contactForm.title}</h2>
            <p>
              {t('privacy.contactForm.p1.beforeLink')}{' '}
              <Link href="/contact">{t('privacy.contactForm.link')}</Link>{' '}
              {t('privacy.contactForm.p1.afterLink')}
            </p>
            <p>{t('privacy.contactForm.p2')}</p>
            <p><strong>{t('privacy.contactForm.recipient')}</strong> {intl.formatMessage({ id: 'privacy.contactForm.recipientValue' }, { provider: t('privacy.contactForm.provider') })}</p>
            <p><strong>{t('privacy.contactForm.legalBasis')}</strong> {t('privacy.contactForm.legalBasisValue')}</p>
            <p><strong>{t('privacy.contactForm.retention')}</strong> {t('privacy.contactForm.retentionValue')}</p>
          </section>

          <section>
            <h2 id={booking.id} tabIndex={-1}>{booking.title}</h2>
            <p>{t('privacy.booking.p1')}</p>
            <p>{t('privacy.booking.p2')}</p>
            <p>
              {intl.formatMessage({ id: 'privacy.booking.moreInfo' }, {
                link: (chunks) => (
                  <a href={PROTON_PRIVACY_URL} rel="noopener noreferrer" target="_blank">{chunks}</a>
                ),
              })}
            </p>
          </section>

          <section>
            <h2 id={reviewFlow.id} tabIndex={-1}>{reviewFlow.title}</h2>
            <p>{t('privacy.reviewFlow.p1')}</p>
            <p>{t('privacy.reviewFlow.p2')}</p>
            <p>{t('privacy.reviewFlow.p3')}</p>
            <p><strong>{t('privacy.reviewFlow.recipient')}</strong> {intl.formatMessage({ id: 'privacy.reviewFlow.recipientValue' }, { provider: t('privacy.contactForm.provider') })}</p>
            <p><strong>{t('privacy.reviewFlow.legalBasis')}</strong> {t('privacy.reviewFlow.legalBasisValue')}</p>
            <p><strong>{t('privacy.reviewFlow.retention')}</strong> {t('privacy.reviewFlow.retentionValue')}</p>
            <p className="legal-small">{t('privacy.reviewFlow.linkedinNote')}</p>
          </section>

          <section>
            <h2 id={hosting.id} tabIndex={-1}>{hosting.title}</h2>
            <p>{intl.formatMessage({ id: 'privacy.hosting.p1' }, { provider: t('privacy.hosting.providerPlaceholder') })}</p>
            <p>{t('privacy.hosting.p2')}</p>
            <p>{intl.formatMessage({ id: 'privacy.hosting.p3' }, { retention: t('privacy.hosting.retention') })}</p>
            <p><strong>{t('privacy.hosting.legalBasis')}</strong> {t('privacy.hosting.legalBasisValue')}</p>
          </section>

          <section>
            <h2 id={rights.id} tabIndex={-1}>{rights.title}</h2>
            <p>{t('privacy.rights.intro')}</p>
            <ul>
              <li>{t('privacy.rights.access')}</li>
              <li>{t('privacy.rights.rectification')}</li>
              <li>{t('privacy.rights.erasure')}</li>
              <li>{t('privacy.rights.restriction')}</li>
              <li>{t('privacy.rights.portability')}</li>
              <li>{t('privacy.rights.object')}</li>
            </ul>
            <p>{t('privacy.rights.contact')} <a href="mailto:info@clean.dev">info@clean.dev</a></p>
          </section>

          <section>
            <h2 id={authority.id} tabIndex={-1}>{authority.title}</h2>
            <p>{t('privacy.authority.p1')}</p>
            <address>
              <strong>{t('privacy.authority.name')}</strong><br />
              Promenade 27<br />
              91522 Ansbach<br />
              <a href="https://www.lda.bayern.de" rel="noopener noreferrer" target="_blank">www.lda.bayern.de</a>
            </address>
          </section>

          <p>
            {t('privacy.updated.prefix')}{' '}
            {intl.formatMessage({ id: 'privacy.updated.body' }, {
              link: (chunks) => <Link href="/imprint">{chunks}</Link>,
            })}
          </p>
        </article>
      </div>
    </main>
  );
};

export default PrivacyPage;
