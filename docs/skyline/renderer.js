const getImage = async (item, path) => {
  const img = new Image();
  img.src = path + item.file;
  await img.decode();
  return { ...item, img };
};
// Layer numbers in scene.vert.glsl. Render in manifest order, not code order.
const codes = [
  'sky',
  'threads',
  'ribbons',
  'seeds',
  'bell',
  'baby',
  'far',
  'left',
  'boughs',
  'roots',
  'flowers',
  'wind',
  'blue',
  'ice',
  'red',
  'fire',
  'bridge',
];
export async function renderer(scene, water, onLoss, options = {}) {
  const { assets = 'generated/', shaders = '', signal } = options;
  const name = scene.dataset.sky;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return;
  signal?.addEventListener('abort', () => {
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }, { once: true });
  const [vert, frag, dustv, dustf, data] = await Promise.all([
    ...['scene.vert', 'scene.frag', 'particles.vert', 'particles.frag'].map((name) =>
      fetch(shaders + name + '.glsl', { signal }).then((r) => r.text()),
    ),
    fetch(assets + name + '.json', { signal }).then((r) => r.json()),
  ]);
  const layers = await Promise.all(data.map((item) => getImage(item, assets)));
  if (signal?.aborted) return;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, 'uv');
    gl.bindAttribLocation(p, 1, 'life');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const key of ['layer', 'view', 'time', 'rect', 'scale', 'pulse', 'flow[0]', 'flee[0]'])
      u[key] = gl.getUniformLocation(p, key);
    return (time, view, buf) => {
      gl.useProgram(p);
      gl.uniform1f(u.time, time);
      gl.uniform4fv(u.view, view);
      if (water) {
        gl.uniform3fv(u.pulse, water.pulse);
        gl.uniform4fv(u['flow[0]'], water.flow);
        gl.uniform4fv(u['flee[0]'], water.flee);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      return u;
    };
  };
  const paint = program(vert, frag),
    sparkle = program(dustv, dustf);
  gl.enableVertexAttribArray(0);
  const buffer = (values) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    return b;
  };
  // A connected strip of 100 rows, joined with degenerate triangles.
  const xy = [],
    n = 100;
  for (let y = 0; y < n; y++) {
    if (y) xy.push(1, y / n, 0, y / n);
    for (let x = 0; x <= n; x++) xy.push(x / n, y / n, x / n, (y + 1) / n);
  }
  const mesh = buffer(xy);
  const trail = gl.createBuffer();
  const points = buffer(Array.from({ length: 200 }, (_, i) => [i, (i * 0.75487766) % 1]).flat());
  for (const layer of layers) {
    layer.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, layer.tex);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, layer.img);
    delete layer.img;
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
  gl.clearColor(24 / 255, 15 / 255, 65 / 255, 1);
  gl.viewport(0, 0, canvas.width, canvas.height);
  let view,
    dirty = true,
    last = -1;
  const resize = () => {
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(scene);
  signal?.addEventListener('abort', () => observer.disconnect(), { once: true });
  window.addEventListener('resize', resize, { signal });
  const update = () => {
    const w = scene.clientWidth,
      h = scene.clientHeight;
    const scale = Math.min(1.7, devicePixelRatio, Math.sqrt(2350000 / (w * h)));
    canvas.width = w * scale;
    canvas.height = h * scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const tiny = matchMedia('(max-width:680px),(max-aspect-ratio:107/100)').matches;
    const wide = matchMedia('(min-aspect-ratio:19/10) and (min-width:1051px)').matches;
    // Invert the poster crop so the hand and animated bell share world coordinates.
    const zoom = tiny
      ? Math.min(innerHeight * 1.13, innerWidth * 2.46) / 2400
      : Math.max(w / 2400, h / 1500);
    view = wide
      ? [0, 0, 2400, 1500]
      : [(2400 - w / zoom) * (tiny ? 0.95 : w <= 1050 ? 0.66 : 0.63), 0, w / zoom, h / zoom];
    water?.layout(view);
    dirty = false;
  };
  canvas.addEventListener('webglcontextlost', onLoss, { signal });
  return (time) => {
    if (time === last && !dirty) return;
    if (dirty) update();
    water?.step(time, last < 0 ? 0 : Math.min(0.08, time - last));
    last = time;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    const u = paint(time, view, mesh);
    for (const layer of layers) {
      gl.uniform4fv(u.rect, layer.rect);
      gl.uniform1i(u.layer, codes.indexOf(layer.name));
      gl.bindTexture(gl.TEXTURE_2D, layer.tex);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, xy.length / 2);
      gl.enable(gl.BLEND);
    }
    const v = sparkle(time, view, points);
    gl.uniform1i(v.layer, name === 'medusa' ? 1 : name === 'mono' ? 2 : 3);
    gl.uniform1f(v.scale, canvas.width / view[2]);
    gl.drawArrays(gl.POINTS, 0, name === 'twins' ? 120 : 160);
    if (water?.sparks.length) {
      gl.bindBuffer(gl.ARRAY_BUFFER, trail);
      gl.bufferData(gl.ARRAY_BUFFER, water.foam, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      gl.uniform1i(v.layer, 4);
      gl.drawArrays(gl.POINTS, 0, water.sparks.length);
      gl.disableVertexAttribArray(1);
    }
    if (!canvas.parentNode) scene.append(canvas);
  };
}
