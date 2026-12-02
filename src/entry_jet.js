import { dev } from './dev.js'; import jet from './jet.js'; import station from './station.js';
// preview-only flat backdrop (approximate reference sky / space level)
const bg = ctx => { const t = ctx.track([[436, [152, 148, 148]], [456, [140, 143, 148]], [468, [150, 156, 172]], [481, [138, 140, 155]], [492, [128, 142, 156]], [504, [150, 162, 182]], [516, [30, 46, 84]], [526, [8, 10, 22]], [541, [3, 2, 6]], [601, [2, 1, 4]], [726, [2, 1, 4]], [760, [5, 9, 20]], [821, [12, 20, 38]]]); return { name: 'bg', order: 0, from: 1, to: 999, build() { this.q = new ctx.FSQ('uniform vec3 c;void main(){outColor=vec4(s2l(c/255.),1.);}', { c: { value: new ctx.THREE.Vector3() } }); }, render(f, rt) { this.q.u.c.value.fromArray(t(f)); this.q.render(ctx.renderer, rt); } }; };
dev([bg, jet, station]);
