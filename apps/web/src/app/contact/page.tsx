import type { Metadata } from 'next';
import Image from 'next/image';
import { headers, cookies } from 'next/headers';
import { createIntl } from 'react-intl';
import { Link } from '@/components/ui/link';
import { ContactForm } from './contact-form';
import { getLocale, loadMessages } from '@/lib/locale';
import { buildRouteMetadata, CONTACT_EMAIL } from '@/lib/site-metadata';
import '../district.css';
import './contact.css';

export const PROTON_BOOKING_URL = 'https://calendar.proton.me/bookings#gr6YDfkOKjAMY1niO0UPh2HmFBm4FnVWYJaeshmt0IM=';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = getLocale(await headers(), await cookies());
  return buildRouteMetadata('contact', locale);
};

const ContactPage = async () => {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const locale = getLocale(headerStore, cookieStore);
  const messages = await loadMessages(locale);
  const intl = createIntl({ locale, messages });
  const t = (id: string) => intl.formatMessage({ id });

  return (
    <main id="main-content" tabIndex={-1} className="district contact">
      <header className="contact-intro">
        <p className="district-title">{t('contact.eyebrow')}</p>
        <h1>{t('contact.heading')}</h1>
        <p>{t('contact.lead')}</p>
        <p className="contact-reader">
          <Image src="/me.png" alt="" width={56} height={56} />
          <span>{t('contact.context.response')}</span>
        </p>
      </header>

      <section className="contact-row" aria-labelledby="contact-ways">
        <h2 id="contact-ways">{t('contact.ways.heading')}</h2>
        <ul className="contact-ways">
          <li>
            <span>{t('contact.ways.write')}</span>
            <a href="#contact-form">{t('contact.ways.writeCta')} ↓</a>
          </li>
          <li>
            <span>{t('contact.ways.call')}</span>
            <Link href={PROTON_BOOKING_URL} variant="unstyled" external ariaLabel={t('contact.booking.ariaLabel')}>
              {t('contact.booking.cta')} ↗
            </Link>
            <small>{t('contact.booking.externalNote')}</small>
          </li>
          <li>
            <span>{t('contact.ways.email')}</span>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </li>
        </ul>
      </section>

      <section className="contact-row" aria-labelledby="contact-form-heading">
        <h2 id="contact-form-heading">{t('contact.form.heading')}</h2>
        <ContactForm />
      </section>

      <section className="contact-row" aria-labelledby="contact-next">
        <h2 id="contact-next">{t('contact.context.heading')}</h2>
        <ol className="contact-next">
          <li>{t('contact.context.process')}</li>
          <li>{t('contact.context.selectivity')}</li>
        </ol>
      </section>
    </main>
  );
};

export default ContactPage;
