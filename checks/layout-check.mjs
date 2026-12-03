// Known-answer check for the seeded forest layout in index.html.
// It cuts the page's own JavaScript (the "Deterministic helpers" section up to "Shaders") out of the file and runs it.
// The expected numbers come from the independent Python port (PythonProjects/PythonDottedPointCloudWalkTerminal/pointcloud_walk.py),
// which promises the same trees, bushes and path from the same seeds:
// 1. mulberry32(1337) and hash3 give the same values bit for bit.
// 2. noise3 and the ground height agree to 1e-12.
// 3. buildLayout() makes 2430 tubes and 2460 foliage clumps with 33283 sub-clumps, and the sums of all their
//    coordinates agree to 1e-9 (relative). Calling it twice gives the same layout.
// Usage: node layout-check.mjs              (checks the page)
//        control: node control-layout.mjs   (same check with the layout seed changed; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const html = readFileSync(here('../index.html'), 'utf8');

export function pageLayoutCode() {
  const m = html.match(/\/\/ Deterministic helpers[\s\S]*?(?=\/\/ -+\n\/\/ Shaders:)/);
  assert.ok(m, 'layout section ("Deterministic helpers" … "Shaders:") not found in index.html');
  return m[0];
}

// Known answers from pointcloud_walk.py (Python 3, recorded 2026-12-02).
const PY = {
  mulberry1337: [0.1844118325971067, 0.18998925131745636, 0.8104719922412187, 0.6437488221563399],
  hash3_123: 0.9255862513091415,
  noise3: 0.4385878336249789,        // noise3(0.5, 1.25, 2.75)
  ground: 0.43989081149774967,       // groundH(10, 0.55)
  tubes: 2430, blobs: 2460, subs: 33283,
  tubeSum: -571355.5987592916,       // sum of B, M, E coordinates over all tubes
  blobSum: -2549096.0300397784,      // sum of x, y, z, radius over all sub-clumps
};

export function check(code) {
  const lib = new Function(`${code}\nreturn { mulberry32, hash3, noise3, groundH, buildLayout };`)();
  const r = lib.mulberry32(1337);
  assert.deepEqual([r(), r(), r(), r()], PY.mulberry1337, 'mulberry32(1337) differs from the Python port');
  assert.equal(lib.hash3(1, 2, 3), PY.hash3_123, 'hash3(1, 2, 3) differs from the Python port');
  assert.ok(Math.abs(lib.noise3(0.5, 1.25, 2.75) - PY.noise3) < 1e-12, 'noise3 differs from the Python port');
  assert.ok(Math.abs(lib.groundH(10, 0.55) - PY.ground) < 1e-12, 'groundH differs from the Python port');

  const { tubes, blobs } = lib.buildLayout();
  const subs = blobs.reduce((n, b) => n + b.subs.length, 0);
  assert.equal(tubes.length, PY.tubes, `tube count ${tubes.length}, Python port has ${PY.tubes}`);
  assert.equal(blobs.length, PY.blobs, `clump count ${blobs.length}, Python port has ${PY.blobs}`);
  assert.equal(subs, PY.subs, `sub-clump count ${subs}, Python port has ${PY.subs}`);
  let tubeSum = 0, blobSum = 0;
  for (const t of tubes) for (let i = 0; i < 3; i++) tubeSum += t.B[i] + t.M[i] + t.E[i];
  for (const b of blobs) for (const s of b.subs) blobSum += s[0] + s[1] + s[2] + s[3];
  const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
  assert.ok(rel(tubeSum, PY.tubeSum) < 1e-9, `tube coordinate sum ${tubeSum}, Python port ${PY.tubeSum}`);
  assert.ok(rel(blobSum, PY.blobSum) < 1e-9, `clump coordinate sum ${blobSum}, Python port ${PY.blobSum}`);

  const again = lib.buildLayout();
  assert.equal(JSON.stringify(again), JSON.stringify({ tubes, blobs }), 'buildLayout() is not deterministic');
  return { tubes: tubes.length, blobs: blobs.length, subs, tubeSum, blobSum };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const got = check(pageLayoutCode());
  console.log('mulberry32(1337), hash3, noise3, groundH: match the Python port');
  console.log(`layout: ${got.tubes} tubes, ${got.blobs} clumps, ${got.subs} sub-clumps; coordinate sums ${got.tubeSum.toFixed(4)} / ${got.blobSum.toFixed(4)} match the Python port; rebuild identical`);
}
