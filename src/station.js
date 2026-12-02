import { getWorld } from './jet_world.js';
export default function (ctx) {
  const { ss, lerp } = ctx;
  return { name: 'station', order: 31, from: 600.001, to: 819, build() { getWorld(ctx).build(); }, render(f, rt) { getWorld(ctx).render(f, rt, 1); },
    post(f) { const g = ss(742, 790, f), h = ss(814.9, 818, f); return { bloom: .11 + .15 * g + .08 * h, th: lerp(1.0, .85, g), bk: lerp(.85, .95, h), gain: [lerp(.985, .93, h), lerp(.955, .965, h), lerp(.985, 1.04, h)], lift: [.0005 * (1 - g), 0, .0011 * (1 - g)] }; } };
}
