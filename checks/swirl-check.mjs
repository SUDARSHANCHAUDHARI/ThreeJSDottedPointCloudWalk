// Known-answer check for the vortex: the GLSL swirl() that every material in index.html runs in view space.
// GLSL cannot run in Node, so this file holds a JavaScript copy and first checks that the page's swirl() is still
// exactly the GLSL that copy was written from (SWIRL_GLSL below). If the shader changes, update both.
// Known answers for the copy:
// 1. Twist 0 (Vortex at 0, the reduced-motion default) leaves every point where it was.
// 2. Points within 2.5 m of the camera never move, whatever the twist, so the ground at the walker's feet stays put.
// 3. Depth is never changed, and a point on the vortex axis stays on it.
// 4. At full twist 6.2, a point 2 m off the axis at 20 m depth turns by 6.2 * (0.12 + 1.5 e^-0.0625) = 9.48054 rad
//    and moves out to 2 * 0.78 * 2 = 3.12 m (shrink 0.78, then the eye pushes it from 0.1 to 0.2 of the depth).
// It also checks the page still compiles under three.js r170 (read from checks/vendor/three.module.js): the shaders
// declare `attribute vec3 color` themselves, which r170's ShaderMaterial prefix only adds when vertexColors is on.
// Usage: node swirl-check.mjs              (checks the page)
//        control: node control-swirl.mjs   (a copy without the depth fade; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const html = readFileSync(here('../index.html'), 'utf8');

const SWIRL_GLSL = `vec3 swirl(vec3 p) {
  float d = max(-p.z, 1e-3);
  vec2 c = uCenter * d;
  vec2 q = p.xy - c;
  float w = smoothstep(2.5, 20.0, d);
  float rn = length(q) / d;
  float ang = uTwist * w * (0.12 + 1.5 * exp(-rn * rn / 0.16));
  float cs = cos(ang), sn = sin(ang);
  q = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
  float tn = clamp(uTwist / 6.0, 0.0, 1.0);
  q *= 1.0 - 0.22 * tn * w;
  // open an eye: mid-depth points near the axis are pushed out onto a rim
  float eye = 0.1 * tn * smoothstep(6.0, 18.0, d) * (1.0 - smoothstep(32.0, 46.0, d));
  q *= (rn + eye) / max(rn, 1e-4);
  return vec3(c + q, p.z);
}`;

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// JavaScript copy of SWIRL_GLSL. p is a view-space point, center the vortex axis as uCenter (x/depth, y/depth).
export function swirl([x, y, z], twist, [ux, uy]) {
  const d = Math.max(-z, 1e-3);
  const cx = ux * d, cy = uy * d;
  let qx = x - cx, qy = y - cy;
  const w = smoothstep(2.5, 20, d);
  const rn = Math.hypot(qx, qy) / d;
  const ang = twist * w * (0.12 + 1.5 * Math.exp(-rn * rn / 0.16));
  const cs = Math.cos(ang), sn = Math.sin(ang);
  [qx, qy] = [cs * qx - sn * qy, sn * qx + cs * qy];
  const tn = Math.min(1, Math.max(0, twist / 6));
  let k = 1 - 0.22 * tn * w;
  const eye = 0.1 * tn * smoothstep(6, 18, d) * (1 - smoothstep(32, 46, d));
  k *= (rn + eye) / Math.max(rn, 1e-4);
  return [cx + qx * k, cy + qy * k, z];
}

const squash = (s) => s.replace(/\s+/g, ' ').trim();

export function checkPage() {
  const m = html.match(/vec3 swirl\(vec3 p\) \{[\s\S]*?\n\}/);
  assert.ok(m, 'swirl() not found in index.html');
  assert.equal(squash(m[0]), squash(SWIRL_GLSL), 'swirl() GLSL in index.html changed; update SWIRL_GLSL and the JavaScript copy');

  // three.js r170: pinned in the import map, and its ShaderMaterial prefix leaves `color` to the page.
  const pins = [...html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@([\d.]+)\//g)].map((x) => x[1]);
  assert.deepEqual(pins, ['0.170.0', '0.170.0'], `import map pins ${pins.join(', ')}, expected three@0.170.0 twice`);
  const three = readFileSync(here('./vendor/three.module.js'), 'utf8');
  assert.ok(three.includes("const REVISION = '170';"), 'checks/vendor/three.module.js is not r170; fetch it again');
  assert.ok(/'#if defined\( USE_COLOR_ALPHA \)',\s*'\tattribute vec4 color;',\s*'#elif defined\( USE_COLOR \)',\s*'\tattribute vec3 color;',\s*'#endif'/.test(three),
    'r170 ShaderMaterial prefix no longer guards the color attribute; re-check the page shaders');
  assert.ok(three.includes("parameters.vertexColors ? '#define USE_COLOR' : ''"), 'r170 USE_COLOR rule changed; re-check the page shaders');
  assert.ok(!/vertexColors\s*:/.test(html), 'a page material sets vertexColors; its shader would declare color twice');
  assert.equal((html.match(/attribute vec3 color;/g) || []).length, 2, 'scan and dust shaders should each declare color once');
}

export function check(fn) {
  const near = (a, b, tol) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
  const centres = [[0, 0], [0.12, -0.05], [-0.3, 0.2]];
  const pts = [];
  for (let i = 0; i < 400; i++) {           // spread over depths 0.2..60 m and radii 0.001..1.2 of the depth
    const d = 0.2 + (i % 40) * 1.5, a = i * 2.399963, r = 0.001 + ((i * 7) % 23) / 19;
    pts.push([Math.cos(a) * r * d, Math.sin(a) * r * d, -d]);
  }
  for (const c of centres) {
    for (const p of pts) {
      const q = [p[0] + c[0] * -p[2], p[1] + c[1] * -p[2], p[2]];
      assert.ok(near(fn(q, 0, c), q, 1e-9), `twist 0 moved ${JSON.stringify(q)}`);
      for (const tw of [3.1, 6.2, 9.3]) {
        const out = fn(q, tw, c);
        assert.equal(out[2], q[2], 'swirl changed the depth');
        if (-q[2] <= 2.5) assert.ok(near(out, q, 1e-9), `twist ${tw} moved a near point ${JSON.stringify(q)} to ${JSON.stringify(out)}`);
      }
    }
    for (const d of [3, 12, 30]) {
      const axis = [c[0] * d, c[1] * d, -d];
      assert.ok(near(fn(axis, 6.2, c), axis, 1e-12), `axis point at ${d} m left the axis`);
    }
  }
  const got = fn([2, 0, -20], 6.2, [0, 0]);
  const want = [-3.1151503268506904, -0.1738920386965345, -20];
  assert.ok(near(got, want, 1e-9), `peak twist: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  assert.ok(Math.abs(Math.hypot(got[0], got[1]) - 3.12) < 1e-9, 'peak twist radius is not 3.12');
  return got;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  checkPage();
  const got = check(swirl);
  console.log('swirl() GLSL in index.html matches the copy; import map and vendor file are three.js r170; color attribute is declared once per shader');
  console.log('1200 points x 3 axes: twist 0 is the identity, nothing within 2.5 m moves, depth kept, axis fixed');
  console.log(`peak twist: (2, 0, -20) -> (${got[0].toFixed(5)}, ${got[1].toFixed(5)}, ${got[2]}), radius 3.12`);
}
