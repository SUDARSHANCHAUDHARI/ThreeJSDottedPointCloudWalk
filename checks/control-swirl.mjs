// Control for swirl-check.mjs: the same swirl without the depth fade (w = 1 everywhere), so the ground at the
// walker's feet twists too (the easy mistake). It must fail.
import { check } from './swirl-check.mjs';

const noFade = ([x, y, z], twist, [ux, uy]) => {
  const d = Math.max(-z, 1e-3);
  const cx = ux * d, cy = uy * d;
  let qx = x - cx, qy = y - cy;
  const w = 1;
  const rn = Math.hypot(qx, qy) / d;
  const ang = twist * w * (0.12 + 1.5 * Math.exp(-rn * rn / 0.16));
  const cs = Math.cos(ang), sn = Math.sin(ang);
  [qx, qy] = [cs * qx - sn * qy, sn * qx + cs * qy];
  const tn = Math.min(1, Math.max(0, twist / 6));
  const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let k = 1 - 0.22 * tn * w;
  const eye = 0.1 * tn * st(6, 18, d) * (1 - st(32, 46, d));
  k *= (rn + eye) / Math.max(rn, 1e-4);
  return [cx + qx * k, cy + qy * k, z];
};
check(noFade);
console.log('control passed: swirl-check cannot tell a vortex that twists the near ground');
