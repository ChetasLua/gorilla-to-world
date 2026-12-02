// Film engine: one HDR linear frame buffer, scenes composited in order, shared post. 901 frames @30 fps (24 fps cadence).
import * as THREE from 'three';
import { GLSL, FSQ_VERT } from './glsl.js';
export const W = 2560, H = 1440, FRAMES = 901, FPS = 30, DUR = FRAMES / FPS;
// Reference frame i (1..901) shows film coordinate F(i): 24 fps film in a 30 fps file (every i%5==2 repeats).
export const uniq = i => (i - 1) - Math.floor((i + 3) / 5);
export const F = i => 1 + 1.25 * uniq(i);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Keyframe track: keys [[f, v | [v...]], ...] monotone-cubic (Catmull-Rom limited) interpolation over film coordinate.
export function track(keys, mode = 'cubic') {
  const xs = keys.map(k => k[0]), vs = keys.map(k => Array.isArray(k[1]) ? k[1] : [k[1]]), n = xs.length, d = vs[0].length, scalar = !Array.isArray(keys[0][1]);
  const m = vs.map((v, i) => v.map((_, c) => {
    if (i === 0 || i === n - 1 || mode === 'linear') return i === 0 ? (n > 1 ? (vs[1][c] - v[c]) / (xs[1] - xs[0]) : 0) : (v[c] - vs[i - 1][c]) / (xs[i] - xs[i - 1]);
    const a = (v[c] - vs[i - 1][c]) / (xs[i] - xs[i - 1]), b = (vs[i + 1][c] - v[c]) / (xs[i + 1] - xs[i]);
    if (a * b <= 0) return 0; const t = (a * (xs[i + 1] - xs[i]) + b * (xs[i] - xs[i - 1])) / (xs[i + 1] - xs[i - 1]);
    return Math.sign(t) * Math.min(Math.abs(t), 3 * Math.abs(a), 3 * Math.abs(b));
  }));
  const out = new Array(d);
  return f => {
    if (f <= xs[0]) { for (let c = 0; c < d; c++) out[c] = vs[0][c]; }
    else if (f >= xs[n - 1]) { for (let c = 0; c < d; c++) out[c] = vs[n - 1][c]; }
    else {
      let i = 0; while (f > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (f - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      for (let c = 0; c < d; c++) out[c] = mode === 'linear' ? lerp(vs[i][c], vs[i + 1][c], t) :
        (2 * t3 - 3 * t2 + 1) * vs[i][c] + (t3 - 2 * t2 + t) * h * m[i][c] + (-2 * t3 + 3 * t2) * vs[i + 1][c] + (t3 - t2) * h * m[i + 1][c];
    }
    return scalar ? out[0] : out.slice();
  };
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class FSQ { // fullscreen pass
  constructor(frag, uniforms = {}, opts = {}) {
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, ...opts,
      vertexShader: 'precision highp float;in vec3 position;' + FSQ_VERT, fragmentShader: 'precision highp float;precision highp int;in vec2 vUv;out vec4 outColor;\n' + GLSL + frag });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.u = uniforms;
  }
  render(renderer, target = null) { renderer.setRenderTarget(target); renderer.render(this.scene, this.cam); }
}
export function makeRT(w, h, o = {}) {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
}

export function createEngine(canvas, sceneFactories, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false; renderer.info.autoReset = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const hdr = makeRT(W, H, { depthBuffer: true, samples: 4 }), acc = makeRT(W, H);
  const N = 7, mips = [], ups = [];
  for (let i = 0, w = W, h = H; i < N; i++) { w >>= 1; h >>= 1; mips.push(makeRT(w, h)); ups.push(makeRT(w, h)); }
  const down = new FSQ(`uniform sampler2D t;uniform vec2 px;uniform float th;uniform float first;
   vec3 s(vec2 o){vec3 c=min(texture(t,vUv+o*px).rgb,vec3(40.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*1.6+.001,l);c/=1.+.06*l;}return c;}
   void main(){vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));vec3 b=s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2));vec3 c=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2));
   outColor=vec4(a*.125+b*.0625+c*.03125+s(vec2(0))*.125,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1 }, first: { value: 0 } });
  const up = new FSQ(`uniform sampler2D t,lo;uniform vec2 px;uniform float k;
   void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture(lo,vUv+vec2(x,y)*px*1.0).rgb;}
   outColor=vec4(texture(t,vUv).rgb+c/16.*k,1.);}`, { t: { value: null }, lo: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
  const add = new FSQ(`uniform sampler2D t;uniform float w;void main(){outColor=vec4(texture(t,vUv).rgb*w,w);}`, { t: { value: null }, w: { value: 1 } },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
  const P = { t: { value: null }, b: { value: null }, bloom: { value: .1 }, exposure: { value: 1 }, vig: { value: .12 }, grain: { value: .010 }, satu: { value: 1 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) },
    lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, gam: { value: 1 }, knee: { value: .82 }, fr: { value: 0 }, ca: { value: 0 }, sharp: { value: 0 } };
  const post = new FSQ(`uniform sampler2D t,b;uniform float bloom,exposure,vig,grain,satu,gam,knee,fr,ca,sharp;uniform vec4 flash;uniform vec3 lift,gain;
   vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
   void main(){vec2 d=vUv-.5;vec3 c;vec2 px=1./vec2(${W}.,${H}.);
    if(ca>0.){c=vec3(texture(t,vUv+d*ca).r,texture(t,vUv).g,texture(t,vUv-d*ca).b);}else c=texture(t,vUv).rgb;
    if(sharp>0.){vec3 n=texture(t,vUv+vec2(px.x,0)).rgb+texture(t,vUv-vec2(px.x,0)).rgb+texture(t,vUv+vec2(0,px.y)).rgb+texture(t,vUv-vec2(0,px.y)).rgb;c=max(c+sharp*(c-n*.25),vec3(0));}
    c=(c+texture(b,vUv).rgb*bloom)*exposure;
    float r=dot(d*vec2(1.,.75),d*vec2(1.,.75));c*=1.-vig*smoothstep(.06,.42,r);
    c=mix(c,flash.rgb,flash.a);
    float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,satu),vec3(0));c=pow(c*gain+lift,vec3(gam));
    vec3 x=(c-knee)/(1.-knee);c=mix(c,knee+(1.-knee)*(1.-exp(-x)),step(knee,c));
    c=enc(sat(c));float g=h31(vec3(gl_FragCoord.xy,fr))+h31(vec3(gl_FragCoord.xy+91.7,fr+3.))-1.;c+=g*grain*(.35+.65*(1.-abs(2.*l-1.)));
    outColor=vec4(c,1.);}`, P);
  const ctx = { THREE, renderer, W, H, hdr, F, track, ss, clamp, lerp, mulberry, FSQ, makeRT, GLSL, opt };
  const scenes = sceneFactories.map(f => f(ctx)).sort((a, b) => a.order - b.order);
  const built = new Set();
  const active = f => scenes.filter(s => f >= s.from && f <= s.to);
  function ensure(s) { if (!built.has(s)) { s.build && s.build(); built.add(s); } }
  function drawHDR(f) {
    renderer.setRenderTarget(hdr); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, false);
    for (const s of active(f)) { ensure(s); renderer.setRenderTarget(hdr); s.render(f, hdr); }
  }
  const DEF = { bloom: .10, th: 1.0, exposure: 1, vig: .10, grain: .010, satu: 1, lift: [0, 0, 0], gain: [1, 1, 1], gam: 1, knee: .82, flash: [1, 1, 1, 0], ca: 0, sharp: 0, bk: .85 };
  let maxSamples = opt.maxSamples || 99;
  function render(i, target = null) { // i = displayed frame index 1..901 (may be fractional in smooth mode -> film coordinate i)
    const f = Number.isInteger(i) ? F(clamp(i, 1, FRAMES)) : clamp(i, 1, F(FRAMES)); const act = active(f);
    let p = { ...DEF }; for (const s of act) if (s.post) { const q = s.post(f); if (q) Object.assign(p, q); }
    let K = 1, sh = .6; for (const s of act) { if (s.samples) K = Math.max(K, s.samples(f) | 0); if (s.shutter) sh = s.shutter(f); } K = Math.min(K, maxSamples);
    let src;
    if (K <= 1) { drawHDR(f); src = hdr; }
    else {
      renderer.setRenderTarget(acc); renderer.setClearColor(0, 0); renderer.clear(true, false, false);
      for (let k = 0; k < K; k++) { drawHDR(clamp(f + ((k + .5) / K - .5) * sh * 1.25, 1, 1 + 1.25 * 720)); add.u.t.value = hdr.texture; add.u.w.value = 1 / K; add.render(renderer, acc); }
      src = acc;
    }
    let s = src; for (let k = 0; k < N; k++) { down.u.t.value = s.texture; down.u.px.value.set(1 / s.width, 1 / s.height); down.u.th.value = p.th; down.u.first.value = k ? 0 : 1; down.render(renderer, mips[k]); s = mips[k]; }
    let lo = mips[N - 1]; for (let k = N - 2; k >= 0; k--) { up.u.t.value = mips[k].texture; up.u.lo.value = lo.texture; up.u.px.value.set(1 / lo.width, 1 / lo.height); up.u.k.value = p.bk; up.render(renderer, ups[k]); lo = ups[k]; }
    P.t.value = src.texture; P.b.value = lo.texture; for (const k of ['bloom', 'exposure', 'vig', 'grain', 'satu', 'gam', 'knee', 'ca', 'sharp']) P[k].value = p[k];
    P.lift.value.fromArray(p.lift); P.gain.value.fromArray(p.gain); P.flash.value.fromArray(p.flash); P.fr.value = Math.floor(f * .8) % 64;
    post.render(renderer, target);
  }
  const copy = new FSQ('uniform sampler2D t;void main(){outColor=texture(t,vUv);}', { t: { value: null } });
  const bakeRT = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
  const blit = rt => { copy.u.t.value = rt.texture; copy.render(renderer, null); };
  return { renderer, render, blit, bakeRT, scenes, ensure, ctx, prewarm() { for (const s of scenes) ensure(s); }, setMaxSamples(n) { maxSamples = n; }, sync() { const b = new Uint8Array(4), gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } };
}
