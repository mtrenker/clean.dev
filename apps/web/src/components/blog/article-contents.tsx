'use client';

import { useEffect, useState } from 'react';

export function ArticleContents({ label }: { label: string }) {
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);
  const [active, setActive] = useState('');

  useEffect(() => {
    const headings = Array.from(document.querySelectorAll<HTMLElement>('#article-body h2'));
    setSections(
      headings.map((heading, index) => {
        heading.id ||= `section-${index + 1}`;
        heading.tabIndex = -1;
        return { id: heading.id, title: heading.innerText };
      }),
    );
    const target = headings.find((heading) => `#${heading.id}` === location.hash);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView();
    function highlight() {
      const current = headings
        .filter((heading) => heading.getBoundingClientRect().top <= innerHeight / 3)
        .at(-1);
      setActive(current?.id ?? '');
    }
    highlight();
    window.addEventListener('scroll', highlight, { passive: true });
    window.addEventListener('resize', highlight);
    return () => {
      window.removeEventListener('scroll', highlight);
      window.removeEventListener('resize', highlight);
    };
  }, []);

  return (
    <aside>
      {sections.length > 1 && (
        <nav aria-label={label}>
          <p>{label}</p>
          {sections.map(({ id, title }) => (
            <a key={id} href={`#${id}`} lang="en" aria-current={active === id ? 'location' : undefined}>
              {title}
            </a>
          ))}
        </nav>
      )}
    </aside>
  );
}
