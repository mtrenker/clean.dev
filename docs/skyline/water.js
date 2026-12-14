export function water(sky, scene, button, enabled, options = {}) {
  const { signal, label = 'Make the jellyfish glow' } = options;
  const touchBell = document.createElement('button');
  touchBell.className = 'touch-bell';
  touchBell.setAttribute('aria-label', label);
  signal?.addEventListener('abort', () => touchBell.remove(), { once: true });
  sky.insertBefore(touchBell, button);
  const hand = new Float32Array(2);
  const pulse = new Float32Array([0, 0, 10]);
  const flow = new Float32Array(24);
  const flee = new Float32Array(12);
  const foam = new Float32Array(192 * 4);
  const sparks = [];
  const babies = [
    [1160, 1030],
    [2280, 1004],
    [230, 1100],
  ];
  let pos = null,
    last = null,
    view,
    time = 0,
    down;
  function map(e) {
    const box = scene.getBoundingClientRect();
    return [
      view[0] + ((e.clientX - box.left) * view[2]) / box.width,
      ((e.clientY - box.top) * view[3]) / box.height,
    ];
  }
  function inBell([x, y]) {
    const phase = time * 1.39 - 0.65;
    const lift = Math.cos(phase - 1.6) * 23 + Math.sin(0.55 * time) * 15;
    const angle = 0.41 + 0.05 * Math.sin(0.47 * time) + 0.013 * Math.sin(phase);
    const dx = x - 1890 - 27 * Math.sin(0.49 * time) - lift * 0.38,
      dy = y - 525 + lift;
    const u = dx * Math.cos(angle) + dy * Math.sin(angle),
      v = -dx * Math.sin(angle) + dy * Math.cos(angle);
    return (u / 450) ** 2 + (v / 440) ** 2 < 1 && v < 115;
  }
  function emit(x, y, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        r = power * (0.27 + Math.random() * 0.8);
      sparks.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, age: 0, seed: Math.random() });
    }
    if (sparks.length > 192) sparks.splice(0, sparks.length - 192);
  }
  function shine([x, y]) {
    if (!enabled() || pulse[2] < 0.47) return;
    pulse.set([x, y, 0]);
    emit(x, y, 48, 370);
  }
  function away() {
    pos = null;
    last = null;
    down = null;
  }
  function move(e) {
    if (!enabled() || !view || !e.isPrimary || e.target.closest('a,button,nav')) {
      away();
      return;
    }
    pos = map(e);
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) down = null;
  }
  touchBell.addEventListener('click', () => shine([1935, 320]));
  sky.addEventListener('pointermove', move, { passive: true, signal });
  sky.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      move(e);
      if (!pos) return;
      down = [e.clientX, e.clientY];
      if (e.pointerType !== 'touch' && inBell(pos)) shine(pos);
    },
    { passive: true, signal },
  );
  sky.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'touch') {
        if (
          enabled() &&
          down &&
          pos &&
          Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 12
        ) {
          if (inBell(pos)) shine(pos);
          else if (pos[0] > 810 && pos[1] < 1230) {
            emit(pos[0], pos[1], 14, 155);
          }
        }
        away();
      }
      down = null;
    },
    { passive: true, signal },
  );
  for (const key of ['pointerleave', 'pointercancel']) sky.addEventListener(key, away, { signal });
  window.addEventListener('blur', away, { signal });
  window.addEventListener('scroll', away, { passive: true, signal });
  function refresh() {
    const active = enabled();
    touchBell.hidden = !active;
    if (!active) away();
  }
  function layout(bounds) {
    view = bounds;
    const [x, , w, h] = view;
    touchBell.style.left = ((1935 - x) / w) * 100 + '%';
    touchBell.style.top = (343 / h) * 100 + '%';
    touchBell.style.width = Math.min(75, (604 / w) * 100) + '%';
    touchBell.style.height = (292 / h) * 100 + '%';
    away();
    refresh();
  }
  function step(now, dt) {
    time = now;
    const prev = pulse[2];
    pulse[2] = Math.min(10, prev + dt);
    if (pos) {
      if (!last) {
        hand[0] = pos[0];
        hand[1] = pos[1];
      }
      hand[0] += (pos[0] - hand[0]) * (1 - Math.exp(-dt * 32));
      hand[1] += (pos[1] - hand[1]) * (1 - Math.exp(-dt * 32));
    }
    const dx = pos && last ? pos[0] - last[0] : 0,
      dy = pos && last ? pos[1] - last[1] : 0;
    const speed = Math.hypot(dx, dy);
    const power = dt > 0 ? Math.min(0.014 / dt, 14 / Math.max(1, speed)) : 0;
    // Lagged samples carry a stroke forward after the finger leaves.
    for (let j = 20; j >= 0; j -= 4) {
      const blend = 1 - Math.exp(-dt * (j ? 9 : 18));
      const target = j
        ? [flow[j - 4], flow[j - 3], flow[j - 2], flow[j - 1]]
        : [hand[0], hand[1], dx * power, dy * power];
      if (!last && pos) {
        flow[j] = pos[0];
        flow[j + 1] = pos[1];
        flow[j + 2] = flow[j + 3] = 0;
      }
      for (let k = 0; k < 4; k++) flow[j + k] += (target[k] - flow[j + k]) * blend;
    }
    last = pos;
    for (let i = 0; i < 3; i++) {
      const [x, y] = babies[i],
        j = i * 4;
      const reach = Math.hypot(x - pulse[0], y - pulse[1]) / 930;
      if (prev <= reach && pulse[2] > reach) {
        flee[j + 2] += [-265, 197, 196][i];
        flee[j + 3] += [-180, -300, -160][i];
      }
      for (let k = 0; k < 2; k++) {
        const q = j + k;
        const accel = -5.8 * flee[q] - 3.2 * flee[q + 2];
        flee[q + 2] += dt * accel;
        flee[q] += dt * flee[q + 2];
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt / (0.5 + s.seed * 0.71);
      if (s.age >= 1) {
        sparks.splice(i, 1);
        continue;
      }
      s.vx *= Math.exp(-dt * 2.7);
      s.vy *= Math.exp(-dt * 2.7);
      s.x += dt * (s.vx + 19 * Math.sin(now * 3 + s.seed * 52));
      s.y += dt * (s.vy - 32);
    }
    sparks.forEach((s, i) => foam.set([s.x, s.y, s.age, s.seed], 4 * i));
  }
  return { pulse, flow, flee, foam, sparks, refresh, layout, step };
}
