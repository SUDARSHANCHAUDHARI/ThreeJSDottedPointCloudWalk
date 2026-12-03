// Known-answer check for the shot timeline in index.html (shotAt and smooth, cut out of the page).
// One 22 s cycle: walk (0-13 s), tunnel (13-17.5 s), verge (17.5-22 s). Each cycle starts at s = 18 + (41k mod 90),
// so 90 cycles visit every start from 18 to 107 m before the pattern repeats. Three things must hold over all 90:
// 1. The vortex winds in and fully unwinds inside the walk: twist is 0 up to 2.5 s, exactly 6.2 from 7.5 to 9.6 s,
//    0 again from 12.7 s, and 0 in the tunnel and verge shots. So every hard cut happens with the world untwisted.
// 2. Twist never jumps: between samples 0.01 s apart it changes by less than 0.05.
// 3. The camera, its look target and the vortex anchor (30 m ahead) all stay inside the scanned track [S0, S1].
// Usage: node shot-check.mjs              (checks the page)
//        control: node control-shot.mjs   (same check with the unwind removed; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const html = readFileSync(here('../index.html'), 'utf8');

export function pageShotCode() {
  const smooth = html.match(/function smooth\(a, b, x\) \{[\s\S]*?\n\}\n/);
  const track = html.match(/const S0 = .+;\n/);
  const shots = html.match(/const CYCLE = [\s\S]*?\nfunction shotAt\(t\) \{[\s\S]*?\n\}\n/);
  assert.ok(smooth && track && shots, 'smooth(), S0/S1 or shotAt() not found in index.html');
  return smooth[0] + track[0] + shots[0];
}

export function check(code) {
  const { shotAt, S0, S1, CYCLE, WALK, TUNNEL } = new Function(`${code}\nreturn { shotAt, S0, S1, CYCLE, WALK, TUNNEL };`)();
  assert.deepEqual([CYCLE, WALK, TUNNEL], [22, 13, 4.5], 'cycle lengths changed; re-derive the known answers');
  const dt = 0.01;
  let prev = null, maxTwist = 0, minS = Infinity, maxS = -Infinity;
  const starts = new Set();
  for (let i = 0; i * dt < 90 * CYCLE; i++) {
    const t = i * dt;
    const sh = shotAt(t);
    const lt = sh.lt;
    if (sh.name === 'walk') {
      if (lt <= 2.5 || lt >= 12.7) assert.equal(sh.twist, 0, `t=${t.toFixed(2)}: walk twist ${sh.twist} should be 0 at lt=${lt.toFixed(2)}`);
      if (lt >= 7.5 && lt <= 9.6) assert.ok(Math.abs(sh.twist - 6.2) < 1e-12, `t=${t.toFixed(2)}: twist ${sh.twist} should peak at 6.2`);
      if (lt < 1e-9) starts.add(Math.round(sh.s));
    } else {
      assert.equal(sh.twist, 0, `t=${t.toFixed(2)}: ${sh.name} shot is twisted (${sh.twist})`);
    }
    if (prev) assert.ok(Math.abs(sh.twist - prev.twist) < 0.05, `t=${t.toFixed(2)}: twist jumps ${prev.twist} -> ${sh.twist}`);
    for (const s of [sh.s, sh.ts, sh.s + sh.cs]) {
      assert.ok(s >= S0 && s <= S1, `t=${t.toFixed(2)}: ${sh.name} uses s=${s.toFixed(1)}, outside the track [${S0}, ${S1}]`);
      minS = Math.min(minS, s); maxS = Math.max(maxS, s);
    }
    maxTwist = Math.max(maxTwist, sh.twist);
    prev = sh;
  }
  assert.equal(starts.size, 90, `${starts.size} distinct cycle starts, expected 90`);
  assert.equal(Math.min(...starts), 18);
  assert.equal(Math.max(...starts), 107);
  return { maxTwist, minS, maxS, starts: starts.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const got = check(pageShotCode());
  console.log(`90 cycles (1980 s at 0.01 s): twist peaks at ${got.maxTwist}, is 0 at every cut and never jumps`);
  console.log(`${got.starts} distinct starts 18..107 m; camera, target and vortex anchor stay in ${got.minS.toFixed(1)}..${got.maxS.toFixed(1)} m, inside the track [-12, 180]`);
}
