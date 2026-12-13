import { renderer } from './renderer.js';
import { water } from './water.js';

const sky = document.querySelector('#sky');
const scenes = [...sky.querySelectorAll('.scene')];
const links = [...sky.querySelectorAll('nav a')];
const sequence = ['medusa', 'mono', 'twins'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const btn = document.querySelector('.motion');
const jelly = scenes.find((s) => s.dataset.sky === 'medusa');
let playing = !reduced.matches,
  visible = false,
  frame = 0,
  last = 0,
  seconds = 0.1,
  current;
const ocean = water(sky, jelly, btn, () => playing && current === jelly && !!jelly.render);
ocean.refresh();

// Only the selected scene advances. Discard elapsed time while hidden or paused.
function tick(now) {
  frame = 0;
  if (!visible || document.hidden || !current.render) return;
  if (last && playing) seconds += Math.min(0.08, (now - last) / 1000);
  last = now;
  current.render(seconds);
  if (playing) frame = requestAnimationFrame(tick);
}
function request() {
  if (!frame && visible && !document.hidden) {
    last = 0;
    frame = requestAnimationFrame(tick);
  }
}
function refresh() {
  const target = current;
  const animated = target && !target.failed && target.dataset.static === undefined;
  btn.hidden = !animated;
  btn.dataset.playing = playing;
  btn.setAttribute('aria-label', playing ? 'Pause sky animation' : 'Play sky animation');
  ocean.refresh();
  if (!animated) return;
  if (playing && visible && !document.hidden && !target.loading) {
    function fallback() {
      target.querySelector('canvas')?.remove();
      target.failed = true;
      target.render = null;
      refresh();
    }
    target.loading = renderer(target, target === jelly ? ocean : null, fallback)
      .then((render) => {
        if (!render || target.failed) {
          fallback();
          return;
        }
        target.render = render;
        ocean.refresh();
        request();
      })
      .catch((error) => {
        console.warn('Using static artwork:', error);
        fallback();
      });
  }
  request();
}
function select(index) {
  const selected = (index + links.length) % links.length;
  const name = sequence[selected];
  current = scenes.find((scene) => scene.dataset.sky === name);
  for (const scene of scenes) scene.dataset.active = scene === current;
  for (const [i, link] of links.entries()) link.classList.toggle('chosen', sequence[i] === name);
  document.querySelector('#preview').textContent = links[selected].textContent;
  refresh();
}

for (const [i, link] of links.entries()) {
  link.addEventListener('focus', () => select(i));
  link.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') select(i);
  });
  link.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  });
}
function step(n) {
  select(sequence.indexOf(current.dataset.sky) + n);
}
document.querySelector('.preview').hidden = false;
document.querySelector('#previous').onclick = () => step(-1);
document.querySelector('#next').onclick = () => step(1);
let start;
sky.addEventListener(
  'touchstart',
  (e) => {
    start = e.touches.length === 1 && !e.target.closest('a,button') ? e.touches[0] : null;
  },
  { passive: true },
);
sky.addEventListener(
  'touchend',
  (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.6)) step(dx < 0 ? 1 : -1);
    start = null;
  },
  { passive: true },
);

btn.addEventListener('click', () => {
  playing = !playing;
  refresh();
});
reduced.addEventListener('change', () => {
  playing = !reduced.matches;
  refresh();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  last = 0;
  refresh();
}).observe(sky);
document.addEventListener('visibilitychange', () => {
  last = 0;
  refresh();
});
window.addEventListener('resize', () => requestAnimationFrame(request));
select(0);
