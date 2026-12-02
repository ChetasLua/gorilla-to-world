// Ape, frames 1-38: ray-marched figure (head, body, hand, held stone) with volumetric fur; pose keyed per film frame in src/ape_data.json.
import * as THREE from 'three';
import DATA from './ape_data.json';
import { APE_FRAG, APE_MAIN, ROOT_MAIN, STRAND_VERT, PRE_MAIN } from './ape_glsl.js';
const RPX = 2560 / 1276;

export function template(src, P, fit) {                                           // resolves {{name:val}} / [[name:r,g,b]]
  const names = [], def = {}, idx = {}; const reg = (n, v) => { if (!(n in idx)) { idx[n] = names.length; names.push(n); def[n] = +v; } return idx[n]; };
  const num = v => { const s = (+v).toFixed(4).replace(/0+$/, ''); return s.startsWith('-') ? `(${s})` : s; };
  const val = n => (n in P ? P[n] : def[n]);
  src = src.replace(/\{\{(\w+):(-?[\d.]+)\}\}|\{\{(\w+)\}\}/g, (m, n, v, n2) => { const nm = n || n2; if (n) reg(n, v); if (fit) return `U[${idx[nm]}]`; return num(val(nm)); })
    .replace(/\[\[(\w+):([\d.]+),([\d.]+),([\d.]+)\]\]/g, (m, n, r, g, b) => { reg(n + 'R', r); reg(n + 'G', g); reg(n + 'B', b); return fit ? `s8(U[${idx[n + 'R']}],U[${idx[n + 'G']}],U[${idx[n + 'B']}])` : `s8(${num(val(n + 'R'))},${num(val(n + 'G'))},${num(val(n + 'B'))})`; });
  
  return { src, names, val };
}

export default function ape(ctx, o = {}) {
  const { renderer, track, ss, mulberry, FSQ } = ctx; const fit = !!o.fit; let q, u, tpl, tr = null;
  const P = { ...DATA.P }, K = DATA.K; const NJ = 13;
  function tracks() {
    const ext = k => { const J = k.J.map(a => a.slice()); const p = J[0], s = k.hd[3] / .33; while (J.length < NJ) { const L = J.length === 11, s2 = k.hd[3] / .26; J.push([p[0] + (L ? -34 : 66) * s2, p[1] + 118 * s2, 0, 11 * s2]); } return J; };
    const handRock = k => { const r = k.rk; return r ? r : null; };
    tr = { hd: track(K.map(k => [k.f, k.hd])), J: track(K.map(k => [k.f, ext(k).flat()])), hp: track(K.map(k => [k.f, k.hp])), mx: track(K.map(k => [k.f, k.mx])),
      rk: track([[23.5, [...K.find(k => k.f === 23.5).hp.slice(0, 2), 100, .9]], ...K.filter(handRock).map(k => [k.f, k.rk])]) };
  }
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(), m3 = new THREE.Matrix3(), D = Math.PI / 180;
  const rotT = (target, x, y, z) => { e.set(x * D, y * D, z * D, 'ZYX'); m4.makeRotationFromEuler(e); target.setFromMatrix4(m4).transpose(); };
  const RWt = 320, segN = [5000, 12000, 10000, 5000, 6000, 5000, 20000, 6000, 7000, 6000, 1500], headN = 40000; let preRT, pre, rootRT, rootScene, rootCam, strands, strandScene;
  function buildStrands(UD, part) {
    const total = segN.reduce((a, b) => a + b, 0) + headN, RH = Math.ceil(total / RWt), rnd = mulberry(77), a = new Float32Array(RWt * RH * 4), b = new Float32Array(RWt * RH * 4); let k = 0;
    segN.forEach((n, id) => { for (let i = 0; i < n; i++, k++) { a.set([id, rnd() * 1.6 - .3, (-.16 + 1.32 * rnd()) * Math.PI, rnd()], k * 4); } });
    for (let i = 0; i < headN; i++, k++) a.set([100, rnd() * 2 - 1, rnd() * Math.PI * 2, rnd()], k * 4);
    for (let i = k - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); for (let c = 0; c < 4; c++) { const t = a[i * 4 + c]; a[i * 4 + c] = a[j * 4 + c]; a[j * 4 + c] = t; } } // shuffled so any prefix is an even subset
    for (let i = 0; i < b.length; i++) b[i] = rnd();
    const ft = d => { const t = new THREE.DataTexture(d, RWt, RH, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    const att = ft(a), att2 = ft(b); u.att = { value: att }; u.att2 = { value: att2 };
    rootRT = new THREE.WebGLRenderTarget(RWt, RH, { count: 3, type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const rm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;\n' + ctx.GLSL + UD + part[0] + part[2] });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const rmesh = new THREE.Mesh(tri, rm); rmesh.frustumCulled = false; rootScene = new THREE.Scene(); rootScene.add(rmesh); rootCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const SEG = 5, pos = [], idx = []; for (let i = 0; i <= SEG; i++) { pos.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i < SEG) { const q0 = i * 2; idx.push(q0, q0 + 1, q0 + 2, q0 + 1, q0 + 3, q0 + 2); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.instanceCount = total;
    u.R0 = { value: rootRT.textures[0] }; u.R1 = { value: rootRT.textures[1] }; u.R2 = { value: rootRT.textures[2] };
    const sm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, side: THREE.DoubleSide, depthTest: true, depthWrite: true, vertexShader: 'precision highp float;precision highp int;\n' + ctx.GLSL + UD + part[3], fragmentShader: 'precision highp float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}' });
    strands = new THREE.Mesh(g, sm); strands.frustumCulled = false; strands.userData.n = total; strandScene = new THREE.Scene(); strandScene.add(strands);
  }
  const api = {
    name: 'ape', order: 10, from: 1, to: 38, P, K, tracks,
    build() {
      tracks(); const SEP = '//@@SPLIT@@'; tpl = template([APE_FRAG, APE_MAIN, ROOT_MAIN, STRAND_VERT, PRE_MAIN].join(SEP), P, fit); const part = tpl.src.split(SEP), UD = fit ? `uniform float U[${tpl.names.length}];\n` : ''; api.names = tpl.names; api.val = tpl.val;
      const N = 64, rnd = mulberry(5), a = new Uint8Array(N * N * N * 4); for (let i = 0; i < a.length; i++) a[i] = rnd() * 256;
      const t = new THREE.Data3DTexture(a, N, N, N); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
      u = { J: { value: Array.from({ length: NJ + 1 }, () => new THREE.Vector4()) }, Hd: { value: new THREE.Vector4() }, Hm: { value: new THREE.Matrix3() }, Ex: { value: new THREE.Vector4() }, Hp: { value: new THREE.Vector4() }, Hr: { value: new THREE.Matrix3() }, Rr: { value: new THREE.Matrix3() }, Rp: { value: new THREE.Vector4() },
        Q: { value: new THREE.Vector4() }, Ld: { value: new THREE.Vector4() }, Mx: { value: new THREE.Vector4() }, zr: { value: new THREE.Vector2() }, rect: { value: new THREE.Vector4() }, pxs: { value: RPX }, simple: { value: 0 }, N4: { value: 4 }, NS: { value: 8 }, NA: { value: 4 }, legs: { value: 0 }, wMul: { value: 1 }, nt: { value: t } };
      if (fit) u.U = { value: new Float32Array(tpl.names.length) };
      q = new FSQ(UD + part[0] + part[1], u, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
      preRT = ctx.makeRT(320, 180, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); u.preT = { value: preRT.texture }; pre = new FSQ(UD + part[0] + part[4], u);
      api.q = q; api.passes = () => ({ pre, preRT, rootRT, rootScene, rootCam, strandScene, q }); buildStrands(UD, part);
    },
    setU() { tpl.names.forEach((n, i) => u.U.value[i] = tpl.val(n)); },
    pose(f) { return { hd: tr.hd(f), J: tr.J(f), hp: tr.hp(f) }; },
    render(f, rt, pxs = RPX, jit = true) {
      if (fit) api.setU();
      const h = tr.hd(f), J = tr.J(f), p = tr.hp(f), soft = f > 24.2 ? .8 + 5 * ss(24.2, 27.5, f) + 10 * ss(27, 31, f) : 1.0; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      const grow = (x, y, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
      for (let i = 0; i < NJ; i++) { const j = J.slice(i * 4, i * 4 + 4); u.J.value[i].set(j[0], -j[1], j[2], j[3] - (f > 25 ? soft * .45 : 0)); if (i < 11 || f > 29) grow(j[0], -j[1], j[2], j[3] + 24); }
      u.Hd.value.set(h[0], -h[1], h[2], h[3]); rotT(u.Hm.value, h[5], h[4], h[6]); u.Ex.value.set(h[7], h[8], ss(-4, 30, h[4]), h[9] || 0); grow(h[0], -h[1] - 40 * h[3], h[2], 215 * h[3]);
      u.Hp.value.set(p[0], -p[1], p[2], p[3]); rotT(u.Hr.value, p[4], p[5], p[6]); grow(p[0], -p[1], p[2], 140 * p[3]);
      { const w = ss(23.5, 25, f); rotT(u.Rr.value, p[4] * (1 - w), p[5] * (1 - w), p[6] * (1 - w) + 84 * w); }
      const hr = u.Hr.value.elements, v = [6, 32, 12];  // stone in the grip (Hr is world->local; its transpose maps back)
      const loc2w = (a, c) => hr[c * 3] * a[0] + hr[c * 3 + 1] * a[1] + hr[c * 3 + 2] * a[2], wv = [40, -48, -4];
      u.J.value[13].set(p[0] + loc2w(wv, 0) * p[3], -p[1] + loc2w(wv, 1) * p[3], p[2] + loc2w(wv, 2) * p[3], (29 + 8 * ss(16, 18.5, f)) * p[3]);
      const back = c => hr[c * 3] * v[0] + hr[c * 3 + 1] * v[1] + hr[c * 3 + 2] * v[2];
      const gx = p[0] + back(0) * p[3], gy = -p[1] + back(1) * p[3], gz = p[2] + back(2) * p[3];
      if (f < 23.5) u.Rp.value.set(gx, gy, gz, p[3]); else if (f < 26.7) { const r = tr.rk(f), w = ss(23.5, 24.75, f); u.Rp.value.set(gx + (r[0] - gx) * w, gy + (-r[1] - gy) * w, gz + (r[2] - gz) * w, p[3] + (r[3] - p[3]) * w); grow(u.Rp.value.x, u.Rp.value.y, u.Rp.value.z, 46 * u.Rp.value.w); } else u.Rp.value.set(0, 0, 0, 0);
      const jx = jit ? ((Math.sin(f * 9176.31) * 43758.5453) % 1) : 0, jy = jit ? ((Math.sin(f * 4711.77 + 2) * 24634.6345) % 1) : 0, js = f > 25 ? soft * (.3 + .12 * ss(28, 31, f)) : .24;
      u.Q.value.set(soft, jx * js, jy * js, h[4] < -14 ? 1 : h[4] > 10 ? -1 : 0); u.legs.value = f > 29 ? 1 : 0; const L = api.light || [.80, .46, .22], n = Math.hypot(...L); u.Ld.value.set(L[0] / n, L[1] / n, L[2] / n, 1);
      u.Mx.value.set(0, 0, 1 - .3 * ss(27, 30, f), tr.mx(f)); u.zr.value.set(z0, z1); u.rect.value.set(Math.max(x0, -4), Math.max(y0, -724), Math.min(x1, 1280), Math.min(y1, 4)); u.pxs.value = pxs; u.NS.value = f > 14 ? 5 : 8; u.NA.value = f > 14 ? 3 : 4; u.simple.value = f > 25.4 ? (f > 27 ? 2 : 1) : 0;
      const hairOn = u.simple.value < .5 && o.strands !== false;
      if (hairOn) { const fr = f < 9 ? 1 : f < 16.5 ? .75 : .5; strands.geometry.instanceCount = Math.floor(strands.userData.n * fr); u.wMul.value = 1 / Math.sqrt(fr); renderer.setRenderTarget(rootRT); renderer.render(rootScene, rootCam); }
      pre.render(renderer, preRT); q.render(renderer, rt); if (hairOn && !api.noStrand) renderer.render(strandScene, rootCam);
    },
    post() { return null; },
    samples(f) { return f < 4 ? 4 : f < 14 ? 8 : f < 20.5 ? 12 : f < 24 ? 14 : f < 37.4 ? 12 : 1; },
    shutter(f) { return f < 20.5 ? .42 : f < 26 ? .36 : .34; },
  };
  return api;
}
