# ThreeJSDottedPointCloudWalk Repository Instructions

## Scope

ThreeJSDottedPointCloudWalk is a single static page, `index.html`, with no build step and no assets: every point is generated in the page. Node checks live in `checks/`. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. A Python terminal version of the same piece lives in its own folder, `PythonProjects/PythonDottedPointCloudWalkTerminal/pointcloud_walk.py`. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The forest is seeded: `buildLayout()` uses `mulberry32(1337)` and `scatter()` uses `mulberry32(9001)`. The layout (2430 tubes, 2460 clumps, 33283 sub-clumps) must stay identical to the Python version's `build_layout()`. Change the helpers, the path or the layout in both files together, and re-record the known answers in `checks/layout-check.mjs` from the Python version.
- **Points** (Light 0.35, Medium 0.6, Full 1) changes only how many points are scattered over the same layout, rebuilds the geometry and disposes the old one. The scan gain is divided by the density, so Full renders exactly as before and the thinner clouds stay close in brightness.
- One cycle is 22 s: walk 13 s, tunnel 4.5 s, verge 4.5 s, with hard cuts. In the walk the twist is 0 until 2.5 s, 6.2 from 7.5 to 9.6 s and 0 again from 12.7 s; tunnel and verge are untwisted, so every cut happens with the world untwisted. Cycle k starts at s = 18 + (41k mod 90). The camera, its look target and the vortex anchor (30 m ahead) stay inside the track [S0, S1] = [-12, 180].
- `swirl()` works in view space around the axis from the camera to the vortex anchor. It never changes depth, it leaves everything within 2.5 m of the camera where it is, and twist 0 is the identity. All three materials (scan points, dust and stars, scan rays) run the same `SWIRL` block.
- The colours stay grey-white and green points on black: the track and bark are near-white, foliage tints green towards the light, the background is pure black.
- **Walk speed** scales the timeline; **Vortex** scales the shot's twist. Drag to look eases back to the path on release. `Space` pauses and `R` restarts, except while a settings control has focus.
- The hamburger button opens and closes the settings with correct `aria-expanded`. The **Pause** button's `aria-pressed` follows every way of pausing: the button, `Space` and `drawAt`.
- `prefers-reduced-motion` sets **Vortex** to 0 (the viewer can raise it again); the walk itself still plays.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen. `.panel` and `.nogl` set `display: grid`, so the `[hidden] { display: none !important; }` rule must stay.
- `window.__app` is the test hook: `drawAt(t)` pauses, renders frame t at once and returns a status line; `status()`, `play()` and `info()` report the state. Keep it: background tabs throttle `requestAnimationFrame`, so it is the only reliable way to render a chosen frame.
- Change the look only when the owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/dottedpointcloudwalk-check.mjs && node --check /tmp/dottedpointcloudwalk-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node layout-check.mjs      # exit 0: mulberry32, hash3, noise3, groundH and the whole layout match the Python version; rebuild identical
node control-layout.mjs    # exit 1: same check with the layout seed changed (1338)
node shot-check.mjs        # exit 0: over 90 cycles the vortex peaks at 6.2 and is 0 at every cut, never jumps, and the camera stays on the track
node control-shot.mjs      # exit 1: same check with the unwind removed
node swirl-check.mjs       # exit 0: swirl() GLSL matches its copy; twist 0 is the identity, nothing within 2.5 m moves, known answer at peak twist; three.js r170 pins and color attribute
node control-swirl.mjs     # exit 1: a swirl without the depth fade
```

`layout-check.mjs` and `shot-check.mjs` run the page's own code, cut out of `index.html`. `swirl-check.mjs` holds a JavaScript copy of the GLSL and fails if the page's `swirl()` changes; update the copy and `SWIRL_GLSL` together, then re-run it and its control.

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: `http.server` listens on every interface by default and serves dot-directories, so without it anyone on the same network can read the whole repository folder, generated local state and caches included. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request. When it is authorized, render chosen frames with `window.__app.drawAt(t)`.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-04. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
