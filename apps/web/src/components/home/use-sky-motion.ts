import { useEffect, useRef, useState, type RefObject } from 'react';

interface Sky {
  name: string;
  animated: boolean;
}

// One scene owns one context. Pausing keeps the last frame and simulation time;
// switching motifs or leaving the page releases the context and its listeners.
function createPlayer(root: HTMLElement, motif: Sky, bellLabel: string, fallback: () => void) {
  const scene = root.querySelector<HTMLElement>('.scene[data-active="true"]')!;
  const button = root.querySelector<HTMLButtonElement>('.motion')!;
  const controller = new AbortController();
  const { signal } = controller;
  let frame = 0;
  let timer = 0;
  let loading = false;
  let visible = false;
  let playing = false;
  let last = 0;
  let seconds = 0.1;
  let draw: ((time: number) => void) | undefined;
  let ocean: { refresh(): void } | undefined;

  const running = () => playing && visible && !document.hidden && !signal.aborted;
  function tick(now: number) {
    if (!running() || !draw) return;
    if (last) seconds += Math.min(0.08, (now - last) / 1000);
    last = now;
    draw(seconds);
    frame = requestAnimationFrame(tick);
  }

  async function load() {
    loading = true;
    const [{ renderer }, { water }] = await Promise.all([
      import('../../../../../docs/skyline/renderer.js'),
      import('../../../../../docs/skyline/water.js'),
    ]);
    if (signal.aborted) return;
    if (motif.name === 'medusa') {
      ocean = water(root, scene, button, () => running() && !!draw, { signal, label: bellLabel });
      ocean.refresh();
    }
    draw = await renderer(scene, ocean, fallback, {
      assets: '/skyline/',
      shaders: '/skyline/',
      signal,
    });
    if (signal.aborted) return;
    if (!draw) return fallback();
    refresh();
  }

  function refresh() {
    last = 0;
    ocean?.refresh();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (!running()) return;
    if (draw) frame = requestAnimationFrame(tick);
    else if (!loading) {
      // Ignore previews crossed on the way to another link.
      timer = window.setTimeout(
        () =>
          load().catch(() => {
            if (!signal.aborted) fallback();
          }),
        160,
      );
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  observer.observe(root);
  document.addEventListener('visibilitychange', refresh, { signal });
  return {
    play(value: boolean) {
      playing = value;
      refresh();
    },
    dispose() {
      observer.disconnect();
      controller.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    },
  };
}

export function useSkyMotion(sky: RefObject<HTMLElement | null>, motif: Sky, bellLabel: string) {
  const [playing, setPlaying] = useState<boolean>();
  const [failed, setFailed] = useState<string>();
  const player = useRef<ReturnType<typeof createPlayer> | null>(null);
  const available = motif.animated && failed !== motif.name && playing !== undefined;

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const reset = () => setPlaying(!reduced.matches);
    reset();
    reduced.addEventListener('change', reset);
    return () => reduced.removeEventListener('change', reset);
  }, []);

  useEffect(() => {
    if (!available) return;
    const instance = createPlayer(sky.current!, motif, bellLabel, () => setFailed(motif.name));
    player.current = instance;
    return () => {
      player.current = null;
      instance.dispose();
    };
  }, [sky, motif, bellLabel, available]);

  useEffect(() => {
    player.current?.play(Boolean(playing));
  }, [playing, sky, motif, bellLabel, available]);

  return { playing, available, toggle: () => setPlaying((value) => !value) };
}
