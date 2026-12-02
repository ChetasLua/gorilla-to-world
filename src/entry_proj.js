import { dev } from './dev.js'; import battle from './battle.js'; import proj from './proj.js';
const bg = ctx => ({ name: 'bg', order: 0, from: 1, to: 152, build() { this.q = new ctx.FSQ('void main(){vec3 c=mix(s8(150.,120.,80.),s8(222.,212.,206.),smoothstep(.34,.44,vUv.y));outColor=vec4(c,1.);}'); }, render(f, rt) { this.q.render(ctx.renderer, rt); } });
dev([bg, battle, proj]);
