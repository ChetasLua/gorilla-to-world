// Camera tracks (measured from the reference: nose / nozzle / ring-centre positions, scale and axis tilt per key frame).
import { track } from './engine.js';
export const F0 = 2200, ZN = .57, ZT = -1.5, rad = Math.PI / 180;
export function basis(vx, vy, rho) {
  const tau = Math.hypot(vx, vy) * rad, psi = Math.atan2(vy, vx), ct = Math.cos(tau), st = Math.sin(tau), cp = Math.cos(psi), sp = Math.sin(psi);
  const Z = [st * cp, -st * sp, -ct], e1 = [ct * cp, -ct * sp, st], e2 = [-sp, -cp, 0], cr = Math.cos(rho * rad), sr = Math.sin(rho * rad), X0 = [], Y0 = [], X = [], Y = [];
  for (let k = 0; k < 3; k++) { X0[k] = cp * e1[k] - sp * e2[k]; Y0[k] = sp * e1[k] + cp * e2[k]; X[k] = X0[k] * cr + Y0[k] * sr; Y[k] = -X0[k] * sr + Y0[k] * cr; }
  return { X, Y, Z };
}
export function full(c) { const b = basis(c.vx, c.vy, c.rho), D = F0 / c.s; return { ...c, ...b, D, C: [(c.cx - 638) / F0 * D, (c.cy - 360) / F0 * D, D] }; }
export function project(c, p) { const q = [0, 1, 2].map(k => c.C[k] + c.X[k] * p[0] + c.Y[k] * p[1] + c.Z[k] * p[2]); return [638 + F0 * q[0] / q[2], 360 + F0 * q[1] / q[2], q[2]]; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// world point where the pixel ray meets the world plane dot(n,p)=d
export function unproject(c, x, y, n, d) {
  const dir = [(x - 638) / F0, (y - 360) / F0, 1], o = [-dot(c.C, c.X), -dot(c.C, c.Y), -dot(c.C, c.Z)], w = [dot(dir, c.X), dot(dir, c.Y), dot(dir, c.Z)]; const t = (d - dot(n, o)) / dot(n, w); return [o[0] + w[0] * t, o[1] + w[1] * t, o[2] + w[2] * t];
}
const J = (f, N, T) => ({ f, N, T, tau: 80, phi: 20 }), S = (f, T, tau, psi, s = 548, phi = 20) => ({ f, T, tau, psi, s, phi }), O = (f, cx, cy, s, tau, psi, rho) => ({ f, cx, cy, s, vx: tau * Math.cos(psi * rad), vy: tau * Math.sin(psi * rad), rho }), V = (f, cx, cy, s, vx, vy) => ({ f, cx, cy, s, vx, vy, rho: 0 });
const KEYS = [J(436, [1166, 226], [196, 440]), J(441, [1172, 218], [195, 460]), J(446, [1164, 202], [198, 487]), J(451, [1162, 190], [200, 508]), J(456, [1172, 167], [205, 525]), J(466, [1194, 140], [212, 550]), J(481, [1180, 112], [215, 590]), J(496, [1172, 106], [205, 610]), J(506, [1167, 102], [212, 628]), J(526, [1159, 101], [198, 640]), J(541, [1143, 113], [165, 655]),
  S(551, [155, 655], 79.5, 29.2), S(561, [143, 664], 78.5, 29), S(571, [120, 672], 77, 28.8), S(581, [97, 674], 75, 28.5), S(591, [70, 678], 73, 27.5), S(601, [35, 682], 71, 26.2), S(611, [10, 688], 68, 25.6),
  O(626, 640, 388, 551, 62.5, 25.3, 5), O(641, 652, 394, 555, 56, 25, 4), O(651, 657, 397, 572, 51, 24, 3), O(666, 671, 393, 614, 43.3, 22, 2), O(681, 678, 372, 623, 36.3, 19, 1.4), O(696, 681, 354, 598, 25.9, 17, .8), O(711, 684, 350, 546, 16.5, 14, .3), V(726, 686, 350, 466, 10.9, 1.7), V(741, 679, 353, 424, 4.4, .9),
  V(746, 669, 356, 420, 3.6, .9), V(756, 659, 358, 411, 2.3, .4), V(766, 648, 359, 399, 1.4, 0), V(776, 638, 360.5, 387, .6, -.5), V(786, 631, 362, 375, .1, -1.0), V(796, 626, 364, 361.5, -.5, -1.5), V(806, 620, 366.5, 349, -.7, -1.9), V(816, 618, 371, 339, -.7, -2.0), V(821, 618, 373, 334, -.7, -2.0)];
for (const k of KEYS) if (k.T) {
  if (k.N) { const P = Math.atan2(k.T[1] - k.N[1], k.N[0] - k.T[0]), L = Math.hypot(k.T[1] - k.N[1], k.N[0] - k.T[0]); let psi = P, s = L / 2.04, cx = k.T[0] + .725 * (k.N[0] - k.T[0]), cy = k.T[1] + .725 * (k.N[1] - k.T[1]);
    for (let i = 0; i < 12; i++) { const c = full({ cx, cy, s, vx: k.tau * Math.cos(psi), vy: k.tau * Math.sin(psi), rho: psi / rad - k.phi }), n = project(c, [0, 0, ZN]), t = project(c, [0, 0, ZT]); s *= L / Math.hypot(n[0] - t[0], n[1] - t[1]); psi += P - Math.atan2(t[1] - n[1], n[0] - t[0]); cx += (k.N[0] + k.T[0] - n[0] - t[0]) / 2; cy += (k.N[1] + k.T[1] - n[1] - t[1]) / 2; }
    Object.assign(k, { cx, cy, s, vx: k.tau * Math.cos(psi), vy: k.tau * Math.sin(psi), rho: psi / rad - k.phi });
  } else { const psi = k.psi * rad; let cx = k.T[0] + 680, cy = k.T[1] - 370; const b = { s: k.s, vx: k.tau * Math.cos(psi), vy: k.tau * Math.sin(psi), rho: k.psi - k.phi }; for (let i = 0; i < 12; i++) { const t = project(full({ cx, cy, ...b }), [0, 0, ZT]); cx += k.T[0] - t[0]; cy += k.T[1] - t[1]; } Object.assign(k, { cx, cy, ...b }); }
}
const tr = track(KEYS.map(k => [k.f, [k.cx, k.cy, k.s, k.vx, k.vy, k.rho]]));
export function camAt(f) { const [cx, cy, s, vx, vy, rho] = tr(f); return full({ cx, cy, s, vx, vy, rho }); }
