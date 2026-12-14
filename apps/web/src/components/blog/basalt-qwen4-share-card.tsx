import { formatSeconds, SCALE_SECONDS, SHARE_CARD_TASK, SYSTEMS } from './basalt-qwen4-timings';

/**
 * 1200×630 share card for /blog/basalt-vs-framework-qwen4, rendered by Satori
 * (next/og). Satori does not resolve CSS variables, so colours are the literal
 * dark-theme `--site-*` values listed in search-social-presentation-spec.md §7.3.
 * No text below 24 px.
 */
const colours = {
  canvas: '#14130f',
  panel: '#1c1a16',
  rule: '#2c2924',
  ink: '#ede7d4',
  inkSec: '#c4bda9',
  inkMute: '#8a8474',
  rust: '#d96e3f',
  rustSoft: '#8b3f24',
};

const mono = 'IBM Plex Mono';
const sans = 'Source Sans 3';

const PAD = 56;
const LABEL_WIDTH = 430;
const VALUE_WIDTH = 140;
const TRACK_WIDTH = 1200 - PAD * 2 - LABEL_WIDTH - VALUE_WIDTH - 32;

const BarRow = ({ engine, hardware, seconds, colour }: { engine: string; hardware: string; seconds: number; colour: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', height: 72 }}>
    <div style={{ display: 'flex', width: LABEL_WIDTH, alignItems: 'baseline', gap: 12 }}>
      <span style={{ fontFamily: sans, fontSize: 34, fontWeight: 600, color: colour }}>{engine}</span>
      <span style={{ fontFamily: sans, fontSize: 28, fontWeight: 400, color: colours.inkSec }}>{hardware}</span>
    </div>
    <div style={{ display: 'flex', width: TRACK_WIDTH, height: 48, marginLeft: 16, borderLeft: `2px solid ${colours.inkMute}` }}>
      <div style={{ display: 'flex', width: (seconds / SCALE_SECONDS) * TRACK_WIDTH, height: 48, background: colour }} />
    </div>
    <div style={{ display: 'flex', width: VALUE_WIDTH, marginLeft: 16, fontFamily: sans, fontSize: 40, fontWeight: 600, color: colours.ink }}>
      {formatSeconds(seconds)}
    </div>
  </div>
);

export const BasaltQwen4ShareCard = () => (
  <div style={{ display: 'flex', flexDirection: 'column', width: 1200, height: 630, background: colours.canvas, color: colours.ink }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `36px ${PAD}px 0` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ display: 'flex', width: 44, height: 44, alignItems: 'center', justifyContent: 'center', border: `1px solid ${colours.rustSoft}`, borderRadius: 4, color: colours.rust, fontFamily: mono, fontSize: 24, fontWeight: 600 }}>
          /
        </div>
        <div style={{ display: 'flex', fontFamily: mono, fontSize: 24, fontWeight: 600, letterSpacing: 3.4 }}>CLEAN.DEV</div>
      </div>
      <div style={{ display: 'flex', fontFamily: mono, fontSize: 24, fontWeight: 600, letterSpacing: 3.4, color: colours.inkMute }}>ARTICLE</div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', padding: `22px ${PAD}px 0` }}>
      <div style={{ display: 'flex', fontFamily: sans, fontSize: 62, fontWeight: 600, letterSpacing: -2.6, lineHeight: '72px' }}>
        Qwen4 on two machines, three setups
      </div>
      <div style={{ display: 'flex', marginTop: 10, fontFamily: sans, fontSize: 32, fontWeight: 400, color: colours.inkSec, lineHeight: '40px' }}>
        Time to a complete answer for one 13,885-token repository prompt
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', padding: `24px ${PAD}px 0` }}>
      {SYSTEMS.map(({ id, engine, hardware }) => (
        <BarRow
          key={id}
          engine={engine}
          hardware={hardware}
          seconds={SHARE_CARD_TASK[id].total}
          colour={id === 'framework' ? colours.inkSec : colours.rust}
        />
      ))}
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8, marginTop: 'auto', height: 132, padding: `0 ${PAD}px`, background: colours.panel, borderTop: `1px solid ${colours.rule}` }}>
      <div style={{ display: 'flex', fontFamily: mono, fontSize: 24, fontWeight: 600, letterSpacing: 2.4, color: colours.inkSec }}>
        37-TOKEN ANSWER · MEDIAN OF 3 RUNS · THINKING OFF
      </div>
      <div style={{ display: 'flex', fontFamily: mono, fontSize: 24, fontWeight: 600, letterSpacing: 2.4, color: colours.inkMute }}>
        RTX 5090 RUNS USE DIFFERENT WEIGHTS AND DECODING SETTINGS
      </div>
    </div>
  </div>
);
