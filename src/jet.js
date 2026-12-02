import { getWorld } from './jet_world.js';
export default function (ctx) {
  const { ss, lerp } = ctx;
  return { name: 'jet', order: 30, from: 438, to: 600, build() { getWorld(ctx).build(); }, render(f, rt) { const a = ss(437.6, 442, f); if (a > 0) getWorld(ctx).render(f, rt, a); },
    post(f) { return { bloom: lerp(.10, .13, ss(500, 560, f)), th: 1.0, gain: [1, lerp(1, .955, ss(540, 570, f)), 1], lift: [.0005 * ss(540, 570, f), 0, .0011 * ss(540, 570, f)] }; } };
}
