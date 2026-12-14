'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { rollInnkeeper, type InnkeeperCopy } from './innkeeper';
import personal from './personal.module.css';
import styles from './innkeeper.module.css';

type Character = ReturnType<typeof rollInnkeeper>;
const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

function Die({ value, dropped }: { value: number; dropped: boolean }) {
  return (
    <span className={styles.die} data-dropped={dropped} aria-hidden="true">
      <svg viewBox="0 0 12 12" fill="currentColor">
        {pips[value].map((n) => (
          <rect key={n} x={1 + 4 * (n % 3)} y={1 + 4 * Math.floor(n / 3)} width="2" height="2" />
        ))}
      </svg>
    </span>
  );
}

function CharacterSheet({
  character,
  name,
  copy,
}: {
  character: Character;
  name: string;
  copy: InnkeeperCopy;
}) {
  const { abilities, gesture, speech } = character;

  return (
    <div className={styles.sheet}>
      <div className={styles.numbers}>
        <h3>{copy.title}</h3>
        <div className={styles.rule}>{copy.rule}</div>
        <ol>
          {abilities.map((ability) => {
            const { label, dice, dropped, score } = ability;
            const tone =
              ability === gesture ? styles.gesture : ability === speech ? styles.speech : undefined;
            return (
              <li key={label} className={tone}>
                <span>{label}</span>
                <span className={styles.dice} key={dice.join('')}>
                  <span className="sr-only">
                    {dice.map((n, i) => (i === dropped ? `${n} ${copy.dropped}` : n)).join(', ')}{' '}
                    ={' '}
                  </span>
                  {dice.map((value, i) => (
                    <Die key={i} value={value} dropped={i === dropped} />
                  ))}
                </span>
                <strong>{score}</strong>
              </li>
            );
          })}
        </ol>
      </div>
      <div className={styles.take}>
        <h3>
          {copy.how} <bdi>{name}</bdi>
        </h3>
        <div className={styles.gesture}>
          <div className={styles.reason}>
            {gesture.label} {gesture.score}
          </div>
          <div className={styles.beat}>
            <bdi>{name}</bdi> {gesture.action}
          </div>
        </div>
        <div className={styles.speech}>
          <div className={styles.reason}>
            {speech.label} {speech.score}
          </div>
          <div className={styles.beat}>{speech.line}</div>
        </div>
      </div>
    </div>
  );
}

const initialName = 'Mira';

export function InnkeeperSketch({ children, copy }: { children: ReactNode; copy: InnkeeperCopy }) {
  const [draft, setDraft] = useState(initialName);
  const [character, setCharacter] = useState<Character | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const rollButton = useRef<HTMLButtonElement>(null);
  const name = draft.trim();
  const tale = useRef<HTMLDivElement>(null);
  const hasCharacter = character !== null;

  // Anchor the first reveal to the controls, regardless of how tall the results are.
  useEffect(() => {
    if (hasCharacter) tale.current?.scrollIntoView({ block: 'start' });
  }, [hasCharacter]);

  return (
    <>
      <div className={personal.personal}>
        {children}
        <div ref={tale} className={styles.tale}>
          <label htmlFor="keeper">{character ? copy.again : copy.label}</label>
          <div className={styles.line}>
            {copy.before}{' '}
            <span className={styles.mention}>
              <span aria-hidden="true">@</span>
              <input
                id="keeper"
                ref={field}
                value={draft}
                maxLength={20}
                autoComplete="off"
                autoCapitalize="words"
                spellCheck={false}
                style={{ width: Math.max(4.5, draft.length + 1) + 'ch' }}
                onChange={(event) => setDraft(event.currentTarget.value)}
                onFocus={(event) => event.currentTarget.select()}
                onBlur={() => {
                  if (!name) setDraft(initialName);
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return;
                  if (event.key === 'Escape') setDraft(initialName);
                  if (event.key === 'Enter' && name) {
                    event.preventDefault();
                    if (!character) setCharacter(rollInnkeeper(copy));
                    rollButton.current?.focus();
                  }
                }}
              />
            </span>{' '}
            {copy.after}
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              ref={rollButton}
              onClick={() => setCharacter(rollInnkeeper(copy))}
            >
              <svg
                aria-hidden="true"
                width="27"
                height="27"
                viewBox="0 0 16 16"
                fill="currentColor"
              >
                <path d="M2 1h10v1h1v10h-1v1H2v-1H1V2h1Z" />
                <path
                  fill="var(--site-bg)"
                  d="M3 3h2v2H3zm6 0h2v2H9zM6 6h2v2H6zM3 9h2v2H3zm6 0h2v2H9z"
                />
                <path fill="var(--site-pink)" d="M14 4h1v10h-1v1H4v-1h10z" />
              </svg>
              {character ? copy.reroll : copy.roll}
            </button>
            {character && (
              <button
                type="button"
                onClick={() => {
                  setCharacter(null);
                  setDraft(initialName);
                  field.current?.focus();
                }}
              >
                {copy.reset}
              </button>
            )}
          </div>
          <span role="status" className="sr-only">
            {character?.abilities.map(({ label, score }) => label + ' ' + score).join(', ')}
          </span>
        </div>
      </div>
      {character && <CharacterSheet copy={copy} character={character} name={name || initialName} />}
    </>
  );
}
