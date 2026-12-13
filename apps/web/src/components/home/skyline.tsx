'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import './skyline.css';

import { useSkyMotion } from './use-sky-motion';

export const comparisonPath = '/blog/basalt-vs-framework-qwen4';
const features = [
  { href: comparisonPath, title: 'sky.ai', hint: 'sky.aiHint' },
  { href: '/workflow-simulator', title: 'sky.sim', hint: 'sky.simHint' },
  { href: '/work', title: 'nav.work', hint: 'sky.workHint' },
];

// Assign art by position, never by slug. A still just needs a poster.
const skies = [
  { name: 'medusa', animated: true },
  { name: 'mono', animated: true },
  { name: 'twins', animated: true },
];

export function Skyline({ hasComparison }: { hasComparison: boolean }) {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const stories = features.filter(({ href }) => href !== comparisonPath || hasComparison);
  const [selected, setSelected] = useState(0);
  const [visited, setVisited] = useState([0]);
  const sky = useRef<HTMLElement>(null);
  const menu = useRef<HTMLElement>(null);
  const touch = useRef<React.Touch | null>(null);
  const next = (step: number) => (selected + stories.length + step) % stories.length;
  const { playing, toggle, available } = useSkyMotion(sky, skies[selected], t('sky.pulse'));

  function preview(index: number) {
    setSelected(index);
    setVisited((previous) => (previous.includes(index) ? previous : [...previous, index]));
  }

  useEffect(() => {
    const node = sky.current!;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => {
      const shift =
        motion.matches && playing ? Math.min(1, Math.max(0, window.scrollY / node.offsetHeight)) : 0;
      node.style.setProperty('--shift', String(shift));
      node.style.setProperty('--bell-shift', `${shift * node.offsetHeight * 0.14}px`);
    };
    update();
    motion.addEventListener('change', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      motion.removeEventListener('change', update);
      window.removeEventListener('scroll', update);
    };
  }, [playing]);

  return (
    <section
      id="sky"
      ref={sky}
      aria-label="clean.dev"
      className="print:hidden"
      onTouchStart={(event) => {
        touch.current =
          event.touches.length === 1 && !(event.target as Element).closest('a,button')
            ? event.touches[0]
            : null;
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
      onTouchEnd={(event) => {
        if (!touch.current) return;
        const dx = event.changedTouches[0].clientX - touch.current.clientX;
        const dy = event.changedTouches[0].clientY - touch.current.clientY;
        if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.6)) preview(next(dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="art" aria-hidden="true">
        {skies.map(({ name }, i) => (
          <div
            key={name}
            className="scene"
            data-active={i === selected}
            data-sky={name}
            style={visited.includes(i) ? { backgroundImage: `url('/skyline/${name}.webp')` } : undefined}
          />
        ))}
      </div>
      <div className="sky-links">
        <a href="/work">
          <Image src="/skyline/jelly.png" width={37} height={37} unoptimized alt="" />
          Martin Trenker
        </a>
        <a href="/consulting">{t('sky.consulting')}</a>
        <a href="/contact">{t('nav.contact')}</a>
      </div>
      <div className="preview">
        <button aria-label={t('sky.prev')} onClick={() => preview(next(-1))}>
          ‹
        </button>
        <button aria-label={t('sky.next')} onClick={() => preview(next(1))}>
          ›
        </button>
        <span className="sr-only" role="status">
          {t(stories[selected].title)}
        </span>
      </div>
      <div className="sky-copy">
        <h1 className="title">
          clean<span>.</span>dev
        </h1>
        <p className="tag">{t('sky.tag')}</p>
        <nav
          className="stories"
          aria-label={t('sky.features')}
          ref={menu}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            const links = Array.from(menu.current!.querySelectorAll('a'));
            const index = links.indexOf(event.target as HTMLAnchorElement);
            links[(index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
          }}
        >
          {stories.map(({ href, title }, i) => (
            <a
              key={href}
              href={href}
              className={selected === i ? 'chosen' : undefined}
              onFocus={() => preview(i)}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') preview(i);
              }}
            >
              {t(title)}
            </a>
          ))}
        </nav>
        <p className="hint">{t(stories[selected].hint)}</p>
      </div>
      <a href="#main-content" className="descend" aria-label={t('sky.down')}>
        <svg
          width="26"
          viewBox="0 0 24 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <path d="M4 3h3v3h3v3h4V6h3V3h3M4 10h3v3h3v3h4v-3h3v-3h3" />
        </svg>
      </a>
      <button
        type="button"
        className="motion"
        data-playing={playing}
        hidden={!available}
        aria-label={t(playing ? 'sky.pause' : 'sky.play')}
        onClick={toggle}
      />
      <div className="rail" aria-hidden="true" />
    </section>
  );
}
