# Skyline artwork and motion reference

[Design direction](../../DESIGN_SYSTEM.md) · [Desktop reference](views/desktop.webp) · [Touch reference](views/touch.webp)

This directory is independent of the app. It preserves the artwork and the quieter of the
jellyfish interaction studies. The two images above are crops of the accepted prototype:
the right half at 1280 × 855 and the top 350px at 390 × 844 during a pulse. Compare the
silhouette, skyline, light and framing. The [fixture](index.html) uses system fonts and
local anchor links instead of unpublished stories. It is not a screenshot test of the site.

## Generate and view

From the repository root, with Python 3.14 and WebP support in Pillow:

```sh
python3 -m venv docs/skyline/.venv
docs/skyline/.venv/bin/python -m pip install -r docs/skyline/art/requirements.txt
docs/skyline/.venv/bin/python docs/skyline/art/generate.py
```

Only dependency installation needs package access. Once installed, generation runs offline
without Node, a server, fonts, client data or a photograph. It writes to the ignored
`docs/skyline/generated/` directory, replacing files with matching names. Never run this
generator during a page request. Rerun the last command after editing the art.

To see the result, run the following in a terminal. Port 0 selects a free local port. Open
the printed loopback URL and stop the server with Ctrl+C. A local HTTP origin is needed
for ES modules, shader and manifest requests. No application server or shared data is involved.

```sh
python3 -m http.server 0 --bind 127.0.0.1 --directory docs/skyline
```

## Source map

- [generate.py](art/generate.py) writes a full WebP poster for each motif, cropped WebGL
  layers and a JSON manifest per sky. Each rectangle is `[x, y, width, height]` from the
  top left of the 2400 × 1500 scene. Keep filenames relative to the generated directory.
- [sky.py](art/sky.py) draws light into two buffers. Each cut blooms one texture and clears
  its buffer. The full composition accumulates every point in order and blooms **once** for
  the static poster. Adding the already glowing layers would change it. Python seed 43
  controls the strokes, NumPy seed 42 the noise and points, and seed 7 the layered sky grain.
- [motifs.py](art/motifs.py) paints the jellyfish (`medusa`, eight layers), tree
  (`mono`, five) and paired planets (`twins`, six). These identifiers name art, not posts.
- [pixels.py](art/pixels.py) draws the 800 × 177 city and train separately on the same grid
  (seed 779), the tiny jelly icon, and the district sprites, shop and railway (seed 213).
  Keep nearest-neighbour scaling for pixel scenery and smooth sampling for the luminous sky.
- [personal.py](art/personal.py) draws the storefront, visual editor and floating inn
  for the homepage (seed 441).
- [reference.js](reference.js) selects a scene and schedules frames. [renderer.js](renderer.js)
  maps the visible crop to a mesh. [water.js](water.js) tracks strokes and the pressure pulse.
  [Scene vertices](scene.vert.glsl) move the layers and [scene fragments](scene.frag.glsl)
  sample their light. [Particle vertices](particles.vert.glsl) and
  [fragments](particles.frag.glsl) add sparks, petals and the orbiting light.

## Swap the art without changing a story

For a quick substitution, exchange `medusa` and `twins` in the `sequence` array in
[reference.js](reference.js). Reload. The first link now previews the planets; its
`href` still goes to `#first`. The neutral labels in this fixture are intentionally fixed.
Keep the first scene's `data-active="true"` in [index.html](index.html) aligned with the
new order for the initial paint before JavaScript runs.

For a new **still** illustration, put a 2400 × 1500 image beside `index.html`. Add a sibling
inside `.art`, then replace one entry in `sequence` with its unique name:

```html
<div class="scene" data-sky="winter" data-static style="--poster: url(winter.webp)"></div>
```

No shader, article or new route is needed. A new animated motif needs its own painter, layer
mapping and motion; don't feed unknown layers to the planets shader. The fixture keeps its
original three scenes in the DOM, including the bell's keyboard target.

## Website assets

The standalone fixture still runs without the app. The homepage reuses `renderer.js`
and `water.js` with its own playback lifecycle and asset URLs. After changing the art,
regenerate as above and refresh the website's static files from the repository root:

```sh
cp docs/skyline/*.glsl apps/web/public/skyline/
cp docs/skyline/generated/*.{json,webp} apps/web/public/skyline/
cp docs/skyline/generated/{book,case,city,editor,island,jelly,marker,quay,shop,train,twin,up}.png apps/web/public/skyline/
```

These commands use Bash brace expansion. The website ships the posters, textures, manifests,
shaders and only the pixel sprites in use. No generator runs at build or request time.
The `skies` list in [Skyline](../../apps/web/src/components/home/skyline.tsx) selects posters
independently of the links. A new still needs its WebP file and `animated: false`, not a post.

## Checks

Recheck after changes. Compare the pictures at the same viewport and a similar phase.
Artwork regeneration is seeded, but WebP encoders can vary by platform and live sparks use
random velocities. Don't compare moving frames byte for byte.

| Exercise | Expected result |
| --- | --- |
| Hover and focus the story links, use Up/Down, press Enter | Only the preview changes before activation. Enter follows the local link. |
| Sweep through loose strands, then stop | A slight sway settles. No lens, trail or new glow at rest. |
| Click or tap the bell; focus “Make the jellyfish glow” and press Enter | A pulse travels down the strands and the smaller jellyfish scatter, then return. |
| Pause and resume; follow a link, then return to the sky | Drawing stops when paused or out of view. Returning doesn't replay missed time. |
| Try a narrow screen, arrows, horizontal swipe and vertical scroll | Previews switch independently of the link target. Normal scrolling still works. |
| Start with reduced motion, then opt in | Posters first, no canvas or transition until requested. Play enables ambient motion. |
| Disable WebGL, reload and follow a link | The poster remains, unusable playback controls disappear and links still work. |

The browser study covers local artwork, selection and motion. It does **not** verify the
production masthead, typography, routes, scroll-linked train, language switching or app
lifecycle. Recheck those during integration, including hidden tabs, changing mobile browser
chrome, real touch devices, GPU memory, focus order and contrast over each motif.
