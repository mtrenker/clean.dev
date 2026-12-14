import Image from 'next/image';
import type { IntlShape } from 'react-intl';
import { projects } from '@/app/projects';
import { formatMonthPeriod, isDouglasProject } from '@/app/work/douglas-case';
import type { Locale } from '@/lib/locale';
import { getSocialProfiles } from '@/lib/social-profiles';
import { InnkeeperSketch } from './innkeeper-sketch';
import { innkeeperCopy } from './innkeeper-copy';
import { stories } from './personal-copy';
import styles from './personal.module.css';

function paragraphs(lines: string[]) {
  return lines.map((line) => <p key={line}>{line}</p>);
}

function Roles({ company, locale }: { company: 'douglas' | 'oetker'; locale: Locale }) {
  const douglas = company === 'douglas';
  const copy = stories[locale];
  const roles = projects.filter((project) =>
    douglas ? isDouglasProject(project) : project.id === '18',
  );
  return (
    <details>
      <summary>{douglas ? copy.roles : copy.role}</summary>
      <div>
        {roles.map(({ id, title, startDate, endDate }) => (
          <p key={id}>
            {title[locale]} · {formatMonthPeriod(startDate, endDate, locale)}
          </p>
        ))}
        {douglas ? (
          <>
            {paragraphs(copy.stack)}
            <a href="/work#douglas">{copy.more} ↗</a>
          </>
        ) : (
          <p>Next.js, TypeScript, GraphQL, Slate</p>
        )}
      </div>
    </details>
  );
}

export function PersonalStories({ intl, locale }: { intl: IntlShape; locale: Locale }) {
  const copy = stories[locale];
  const profiles = getSocialProfiles(intl)
    .filter((profile) => profile.key !== 'xing')
    .reverse();
  return (
    <>
      <section id="about" className={styles.about} tabIndex={-1}>
        <div className={styles.portrait}>
          <Image
            src="/me.png"
            width={641}
            height={641}
            sizes="(max-width: 860px) 30vw, 285px"
            alt="Martin Trenker"
          />
          <i />
          <i />
          <i />
        </div>
        <div className={styles.bio}>
          <h2>
            {copy.intro}
            <span>.</span>
          </h2>
          {paragraphs(copy.about)}
          <div className={styles.links}>
            <a href="/contact">{copy.contact} ↗</a>
            {profiles.map(({ href, label }) => (
              <a href={href} key={href}>
                {label} ↗
              </a>
            ))}
          </div>
        </div>
      </section>
      <section id="work" className={styles.work} tabIndex={-1}>
        <h2 className="district-title">{intl.formatMessage({ id: 'sky.selectedWork' })}</h2>
        <article className={styles.case}>
          <div className={styles.label}>
            <Image src="/skyline/shop.png" width={120} height={80} unoptimized alt="" />
            Douglas
          </div>
          <div className={styles.story}>
            <h3>{copy.checkout}</h3>
            {paragraphs(copy.douglas)}
            <details id="short-links" className={styles.extra}>
              <summary>{copy.links}</summary>
              <div>{paragraphs(copy.shortLinks)}</div>
            </details>
            <Roles company="douglas" locale={locale} />
          </div>
        </article>
        <article id="oetker" className={styles.case}>
          <div className={styles.label}>
            <Image src="/skyline/editor.png" width={120} height={80} unoptimized alt="" />
            Oetker Digital
          </div>
          <div className={styles.story}>
            <h3>{copy.editor}</h3>
            {paragraphs(copy.oetker)}
            <Roles company="oetker" locale={locale} />
          </div>
        </article>
        <div className={styles.links}>
          <a href="/work">{copy.work} ↗</a>
          <a id="how-i-help" href="/consulting">
            {copy.consulting} ↗
          </a>
        </div>
      </section>
      <section id="yamiat" className={styles.yamiat} tabIndex={-1}>
        <Image
          className={styles.island}
          src="/skyline/island.png"
          width={230}
          height={164}
          unoptimized
          alt={copy.art}
        />
        <InnkeeperSketch copy={innkeeperCopy[locale]}>
          <p className={styles.eyebrow}>{copy.project}</p>
          <h2>Yamiat</h2>
          {paragraphs(copy.yamiat)}
        </InnkeeperSketch>
      </section>
    </>
  );
}
