// Savanna background, frames 1-152: sharp procedural plate (grass blades, mesas, sky) -> whip -> defocused scrolling savanna.
import * as THREE from 'three';
import { HZ, SKEYS, SNX, SNY, SKY, GND, STAB, MESA_L, MESA_R } from './savanna_data.js';

const S = 2560 / 1276, PX0 = -60, PW = 3360, PH = 1440;                        // plate: ref-px x origin, size
const BARE = [[180, 632, 70, 18], [225, 692, 75, 18], [18, 645, 45, 16], [455, 657, 55, 16], [300, 612, 40, 12], [120, 660, 50, 10], [1180, 694, 70, 16], [545, 640, 40, 12], [330, 700, 40, 12], [130, 545, 30, 7], [60, 520, 40, 7]];
const GAIN = { ground: 1.13 };
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
const toLin = a => a.map(lin);

function gridTex(t, w, h, d) {                                                   // sRGB ints -> linear half-float 3D texture
  const n = w * h * d, a = new Uint16Array(n * 4), half = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) a[i * 4 + c] = half(lin(t[i * 3 + c])); a[i * 4 + 3] = half(1); }
  const x = new THREE.Data3DTexture(a, w, h, d); x.type = THREE.HalfFloatType; x.format = THREE.RGBAFormat; x.minFilter = x.magFilter = THREE.NearestFilter; x.needsUpdate = true; return x;
}
const GRID_GLSL = /* glsl */`
precision highp sampler3D;
vec4 cr(float t){float t2=t*t,t3=t2*t;return vec4(-.5*t3+t2-.5*t,1.5*t3-2.5*t2+1.,-1.5*t3+2.*t2+.5*t,.5*t3-.5*t2);}
vec3 gridS(sampler3D g,vec2 uv,int z){ivec3 sz=textureSize(g,0);vec2 i=floor(uv),f=uv-i;vec4 wx=cr(f.x),wy=cr(f.y);vec3 s=vec3(0);
 for(int y=0;y<4;y++)for(int x=0;x<4;x++){ivec2 q=clamp(ivec2(i)+ivec2(x-1,y-1),ivec2(0),sz.xy-1);s+=wx[x]*wy[y]*texelFetch(g,ivec3(q,z),0).rgb;}return max(s,vec3(0));}
float rowc(float y,float ys[12],int n){for(int k=0;k<n-1;k++)if(y<ys[k+1])return float(k)+clamp((y-ys[k])/(ys[k+1]-ys[k]),0.,1.);return float(n-1);}
`;

export default function savanna(ctx) {
  const { renderer, track, ss, mulberry, FSQ } = ctx;
  const R = renderer;
  let plate, show, smallPlate;
  const hz = track(HZ), tx = track([[1, 0], [2.25, -1.6], [3.5, -2.4], [4.75, -3.1], [6, -3.1], [7.25, -2.7], [8.5, -2.2], [9.75, -1.2], [11, -.2], [12.25, 1.5], [13.5, 2.6], [14.75, 3.7], [16, 4.1], [17.25, 4.6], [18.5, 4.9], [19.2, 4.6], [19.75, 1], [21, -8], [22.25, -18], [23.5, -33], [24.75, -51], [26, -75], [27.25, -105], [28.5, -140], [31, -215]]);
  const ty = track([[1, 0], [2.25, -.7], [3.5, -1.1], [4.75, -1.5], [6, -1.5], [7.25, -1.1], [8.5, -.7], [9.75, -.2], [11, .3], [12.25, .9], [13.5, 1.5], [14.75, 2.1], [16, 2.1], [17.25, 2.2], [18.5, 2.6], [19, 2.6]]);
  const near = track([[19, 4.9], [19.75, 2], [21, -2.5], [22.25, -10.5], [23.5, -20], [24.75, -33], [26, -56], [27.25, -92], [28.5, -165], [29.75, -250], [31, -330]]);
  const hor = track([[18.5, 299.6], [19.75, 303], ...HZ.slice(1)]);
  const travel = track([[24, 0], [26, 70], [28.5, 200], [31, 360], [36, 720], [60, 2350], [100, 4900], [152, 8000]], 'linear');
  const tone = (G, x, y) => {                                                    // bilinear tone lookup in linear light
    const { nx, ny, ys, v } = G; const fx = Math.min(nx - 1.001, Math.max(0, x / 1276 * (nx - 1))), ix = fx | 0, u = fx - ix;
    let k = 0; while (k < ny - 2 && y > ys[k + 1]) k++; const w = Math.min(1, Math.max(0, (y - ys[k]) / (ys[k + 1] - ys[k]))), o = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const a = v[(k * nx + ix) * 3 + c], b = v[(k * nx + ix + 1) * 3 + c], d = v[((k + 1) * nx + ix) * 3 + c], e = v[((k + 1) * nx + ix + 1) * 3 + c]; o[c] = lin((a * (1 - u) + b * u) * (1 - w) + (d * (1 - u) + e * u) * w); }
    return o;
  };

  function buildPlate() {
    const msaa = ctx.makeRT(PW, PH, { samples: 4, depthBuffer: false });
    R.setRenderTarget(msaa); R.setClearColor(0, 1); R.clear(true, false, false);
    const ml = new Float32Array(128).fill(298); MESA_L.forEach((v, i) => ml[i] = v ?? 298); const mr = new Float32Array(128).fill(298); MESA_R.forEach((v, i) => mr[i] = v ?? 298);
    const oT = a => { const t = new THREE.DataTexture(a, 128, 1, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
    const sky = gridTex(SKY.v, SKY.nx, SKY.ny, 1), gnd = gridTex(GND.v, GND.nx, GND.ny, 1);
    const pad = a => Float32Array.from({ length: 12 }, (_, i) => a[Math.min(i, a.length - 1)] + (i >= a.length ? i : 0));
    const base = new FSQ(`uniform highp sampler3D sky,gnd;uniform sampler2D ml,mr;uniform float ys[12],yg[12];uniform vec4 bare[11];${GRID_GLSL}
     float ol(sampler2D t,float x){float i=floor(x);float f=x-i;f=f*f*(3.-2.*f);return mix(texelFetch(t,ivec2(clamp(int(i),0,127),0),0).r,texelFetch(t,ivec2(clamp(int(i)+1,0,127),0),0).r,f);}
     void main(){vec2 p=vec2(vUv.x*${PW.toFixed(1)}/${S.toFixed(5)}+(${PX0.toFixed(1)}),(1.-vUv.y)*720.);
      float gx=clamp(p.x/1276.,0.,1.);
      vec3 c=gridS(sky,vec2(gx*${(SKY.nx - 1).toFixed(1)},rowc(p.y,ys,${SKY.ny})),0);
      // thin cloud streaks
      vec2 q=p/vec2(210.,44.);float w=fbm2(q+vec2(fbm2(q*.8+3.,3)*1.3,0.),6);float cl=smoothstep(.52,.8,w)*smoothstep(430.,900.,p.x)*(1.-smoothstep(70.,190.,p.y));
      float c1=smoothstep(.36,.75,fbm2((p-vec2(770.,9.))/vec2(60.,13.)+5.,5)+.35-length((p-vec2(772.,8.))/vec2(150.,18.))*.55);
      float c2=smoothstep(.4,.7,fbm2((p-vec2(965.,20.))/vec2(22.,9.)+9.,4)+.35-length((p-vec2(965.,20.))/vec2(36.,10.))*.6);
      float c3=smoothstep(.4,.8,fbm2((p)/vec2(90.,24.)+2.,5)+.3-length((p-vec2(1250.,40.))/vec2(120.,60.))*.5);
      c=mix(c,c*1.13+.012,cl*.35);c=mix(c,s8(224.,217.,208.),c1*.55+c2*.6);c=mix(c,s8(240.,234.,226.),c3*.4);
      c*=1.-.03*smoothstep(.5,.75,fbm2(p/vec2(150.,18.)+vec2(0,7.),4))*smoothstep(90.,130.,p.y)*(1.-smoothstep(150.,200.,p.y))*smoothstep(640.,760.,p.x);
      // far pale range, right hills, left mesa
      float jag=(fbm2(vec2(p.x*.09,3.),4)-.5)*3.;
      float far=277.+4.*sin(p.x*.024+1.)+jag; float kf=smoothstep(far-1.2,far+1.2,p.y)*smoothstep(930.,960.,p.x)*(1.-smoothstep(1060.,1090.,p.x));c=mix(c,mix(s8(158.,146.,147.),s8(176.,158.,150.),smoothstep(far,297.,p.y))*(.94+.12*fbm2(p*vec2(.05,.16),4)),kf*.92);float f2=287.+3.*sin(p.x*.045)+jag*.7;c=mix(c,s8(138.,121.,116.)*(.92+.16*fbm2(p*vec2(.06,.2)+4.,3)),smoothstep(f2-1.,f2+1.,p.y)*smoothstep(940.,970.,p.x)*(1.-smoothstep(1050.,1085.,p.x)));
      float hr=p.x>760.?ol(mr,(p.x-772.-4.)/12.):298.;if(p.x>1276.)hr=268.+9.*sin(p.x*.011);hr=mix(298.,hr,smoothstep(752.,790.,p.x))+jag*.6;
      float gp=smoothstep(940.,1004.,p.x)*(1.-smoothstep(1034.,1075.,p.x));hr=mix(hr,297.,gp);
      float kr=smoothstep(hr-.8,hr+.8,p.y);vec3 rc=mix(s8(112.,92.,87.),s8(148.,128.,122.),sat(fbm2(p*vec2(.035,.11),5)*1.5-.35+smoothstep(hr,hr+26.,p.y)*.35));rc=mix(rc,s8(168.,140.,128.),smoothstep(286.,298.,p.y)*.55);c=mix(c,rc,kr);
      float hl=p.x<470.?ol(ml,(p.x-4.)/12.):298.;if(p.x<4.)hl=mix(291.,296.,sat((4.-p.x)/40.));hl=mix(hl,298.,smoothstep(440.,480.,p.x))+jag;
      float kl=smoothstep(hl-.8,hl+.8,p.y);float gul=fbm2(vec2(p.x*.075+p.y*.02,p.y*.018),5);float st=fbm2(vec2(p.x*.02,p.y*.35),3);
      float rib=abs(fract(p.x*.021+fbm2(vec2(p.x*.03,p.y*.03),3)*.9)-.5)*2.;vec3 lc=mix(s8(84.,64.,60.),s8(164.,126.,110.),sat(gul*1.5-.62+st*.2+smoothstep(.25,.9,rib)*.55-.25*smoothstep(130.,60.,abs(p.x-70.))));lc=mix(lc,s8(164.,134.,124.),smoothstep(hl+2.,hl-1.5,p.y)*.6);lc=mix(lc,s8(146.,112.,98.),smoothstep(283.,299.,p.y)*.6);c=mix(c,lc,kl);
      float hzy=297.5+(fbm2(vec2(p.x*.02,1.),3)-.5)*2.;float kg=smoothstep(hzy-1.,hzy+1.,p.y);
      if(p.y>294.){vec3 g=gridS(gnd,vec2(gx*${(GND.nx - 1).toFixed(1)},rowc(p.y,yg,12)),0);float d=max(p.y-297.,1.);vec2 w=vec2((p.x-638.)/d,26./d*16.)*vec2(9.,6.);
       float n=fbm2(w*1.5,5),gr=vn2(w*vec2(10.,18.));float peb=voro2(w*vec2(3.,6.)+3.).x;
       float dk=mix(1.,.62+.45*n,smoothstep(302.,330.,p.y));vec3 so=g*dk*(.86+.28*gr);float gvl=0.;for(int k=0;k<11;k++){vec4 b=bare[k];float q=length((p-b.xy+vec2(0.,4.))/b.zw*vec2(1.05,1.15))+(fbm2(p/vec2(18.,7.),4)-.5)*1.1;gvl=max(gvl,1.-smoothstep(.55,1.1,q));}vec3 pv=voro2(p/vec2(11.,6.)+3.);float ps=smoothstep(.55,.12,pv.x);vec3 gc=mix(s8(58.,42.,36.),s8(150.,120.,104.),ps*ps*pv.z*pv.z)*(.75+.5*fbm2(p/vec2(26.,10.),4));so=mix(so,so*(.75+.5*smoothstep(.1,.6,peb)),smoothstep(480.,560.,p.y)*.6);so*=mix(1.,.66,smoothstep(440.,520.,p.y));so=mix(so,gc,max(gvl,.55*smoothstep(.5,.62,fbm2(p/vec2(60.,20.)+4.,4))*smoothstep(470.,560.,p.y)));
       so=mix(so,s8(158.,127.,104.)*(.9+.2*fbm2(vec2(p.x*.05,p.y*.5),3)),1.-smoothstep(300.,312.,p.y));c=mix(c,so,kg);}
      outColor=vec4(c,1.);}`,
      { sky: { value: sky }, gnd: { value: gnd }, ml: { value: oT(ml) }, mr: { value: oT(mr) }, bare: { value: BARE.map(b => new THREE.Vector4(...b)) }, ys: { value: pad(SKY.ys) }, yg: { value: pad(GND.ys) } });
    base.render(R, msaa);
    // grass blades
    const rnd = mulberry(11), NMAX = 190000, aB = new Float32Array(NMAX * 4), aT = new Float32Array(NMAX * 4), aC = new Float32Array(NMAX * 4); let n = 0;
    const blade = (x, y, h, lean, w, c, sh) => { if (n >= NMAX) return; aB.set([x, y, h, lean], n * 4); aT.set([w, .5 + rnd(), rnd(), sh], n * 4); aC.set([c[0], c[1], c[2], rnd()], n * 4); n++; };
    const shrub = (x, y, w, h, c, m) => { for (let i = 0; i < m * 1.8; i++) { const dx = rnd() + rnd() - 1, top = h * Math.sqrt(1 - dx * dx) * (.75 + .25 * Math.sin(dx * 9 + x)), hy = Math.pow(rnd(), .7), py = y - top * hy * .86, l = (.5 + .55 * hy + .3 * dx) * (.75 + .5 * rnd()); blade(x + dx * w, py, h * (.10 + .10 * rnd()), (rnd() - .5) * h * .34, .7 + .5 * rnd(), [c[0] * l, c[1] * l, c[2] * l], .75); } };
    const olive = toLin([98, 78, 46]), dk = toLin([66, 50, 31]), dk2 = toLin([78, 60, 38]);
    const items = [];
    for (let y = 301; y < 775;) {
      const s = (y - 297) / 423, w = 7 + 92 * s, h = 4.2 + 60 * s;
      for (let x = PX0 - 40 + rnd() * w; x < PX0 + PW / S + 40; x += w * (.36 + .3 * rnd())) {
        const tx0 = x + (rnd() - .5) * w * .5, ty0 = y + (rnd() - .5) * h * .25; let k = 1;
        for (const b of BARE) { const q = ((tx0 - b[0]) / b[2]) ** 2 + ((ty0 - 6 - b[1]) / b[3]) ** 2; if (q < 1) k = 0; else if (q < 1.8) k = Math.min(k, .45); }
        const dens = .5 + .5 * Math.sin(tx0 * .021 + Math.sin(ty0 * .05) * 2) * Math.sin(ty0 * .043 + tx0 * .009); if (rnd() > .55 + .5 * dens) continue; { const g = Math.sin(tx0 * .031 + 2.3 * Math.sin(ty0 * .017 + 1)) * Math.sin(ty0 * .052 + 1.7 * Math.sin(tx0 * .013)); if (ty0 > 455 && g < -.28 && rnd() < .5 * Math.min(1, (ty0 - 455) / 60)) continue; }
        if (k > 0) items.push([ty0, tx0, w, h * k * (.75 + .5 * rnd()), s]);
      }
      y += .15 * h + .7;
    }
    items.sort((a, b) => a[0] - b[0]);
    const shr = [[905, 322, 16, 16, dk2, 110], [1040, 318, 14, 13, dk2, 90], [1120, 322, 20, 20, dk2, 130], [1215, 318, 18, 18, dk2, 120], [1268, 326, 18, 22, dk2, 120], [985, 336, 22, 22, dk2, 130], [870, 338, 16, 16, dk2, 90], [960, 372, 28, 34, dk, 160], [1092, 345, 27, 40, dk, 170], [1255, 356, 30, 50, dk, 180], [928, 330, 20, 18, olive, 90], [1010, 345, 34, 18, olive, 110], [395, 366, 16, 16, dk, 80], [95, 350, 30, 30, toLin([128, 104, 66]), 120], [1180, 385, 50, 22, olive, 140], [1330, 352, 44, 46, dk, 180], [1430, 366, 50, 40, olive, 180], [1540, 345, 40, 40, dk, 150], [435, 345, 14, 10, olive, 50], [1210, 500, 70, 50, toLin([112, 84, 48]), 260], [1120, 330, 30, 12, olive, 80]];
    let si = 0; shr.sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < 120; i++) { const x = PX0 + rnd() * PW / S, y = 303 + rnd() * rnd() * 26; shrub(x, y, 3 + rnd() * 7, 3 + rnd() * 6, dk.map(v => v * (1.1 + .5 * rnd())), 10); }
    for (const [ty0, tx0, w, h, s] of items) {
      while (si < shr.length && shr[si][1] < ty0) { shrub(...shr[si]); si++; }
      const wx = (tx0 - 638) / (ty0 - 280) * 9, wz = 2400 / (ty0 - 280), cn = Math.sin(wx * 1.7 + 2.1 * Math.sin(wz * .9)) * Math.sin(wz * 1.3 + 1.4 * Math.sin(wx * .8 + 2)), hum = 1 + .17 * cn; const t = tone(GND, tx0, Math.min(719, ty0 - h * .42)), v = hum * (.62 + .62 * rnd()) * (.86 + .3 * (.5 + .5 * Math.sin(tx0 * .047 + 3 * Math.sin(ty0 * .031)) )), warm = (rnd() - .5) * .12, m = Math.round(7 + 22 * Math.min(1, s * 1.25)), wind = (rnd() - .35) * .5, sweep = .25 + .35 * rnd();
      const c = [t[0] * v * (1 + warm * .6), t[1] * v, t[2] * v * (1 - warm)];
      for (let j = 0; j < m; j++) { const u = (rnd() + rnd() + rnd()) / 1.5 - 1, l = .5 + .65 * rnd(), lit = (.74 + .30 * u + .46 * (rnd() - .35)) * (rnd() < .1 ? 1.55 : 1); blade(tx0 + u * w * .33, ty0 + (rnd() - .5) * h * .14, h * l * (1 - .3 * Math.abs(u)), h * (u * .55 + wind + sweep * .5 + (rnd() - .5) * .75) * l, .55 + 1.15 * s + .3 * rnd(), [c[0] * lit, c[1] * lit, c[2] * lit], 1); }
    }
    const g = new THREE.InstancedBufferGeometry(), SEG = 5, pos = [], idx = []; for (let i = 0; i <= SEG; i++) { pos.push(-1, i / SEG, 0, 1, i / SEG, 0); if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.instanceCount = n;
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4));
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `precision highp float;in vec3 position;in vec4 aB,aT,aC;out vec3 vC;out vec2 vT;void main(){float t=position.y;float h=aB.z,l=aB.w;vec2 p=aB.xy+vec2(l*pow(t,1.5+aT.y),-h*(t-.28*t*t*min(abs(l)/h,1.2)));
       vec2 d=vec2(l*(1.5+aT.y)*pow(t+.02,.5+aT.y),-h*(1.-.56*t*min(abs(l)/h,1.2)));vec2 nn=normalize(vec2(-d.y,d.x));float w=aT.x*(1.-.82*t*t)*(.35+.65*smoothstep(0.,.3,t))*.5;p+=nn*w*position.x;vC=aC.rgb;vT=vec2(t,aC.a);
       gl_Position=vec4((p.x-(${PX0.toFixed(1)}))*${(S * 2 / PW).toFixed(8)}-1.,1.-p.y/360.,0.,1.);}`,
      fragmentShader: `precision highp float;in vec3 vC;in vec2 vT;out vec4 o;void main(){float t=vT.x;vec3 c=vC*mix(.32,1.34,smoothstep(0.,.72,t));c=mix(c,c*vec3(.9,.82,.72),1.-smoothstep(0.,.5,t));c=mix(c,c*vec3(1.06,1.08,1.12),smoothstep(.6,1.,t)*vT.y);o=vec4(c*${GAIN.ground.toFixed(3)},1.);}` });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh); R.setRenderTarget(msaa); R.render(sc, base.cam);
    // resolve into mip-mapped plate
    plate = ctx.makeRT(PW, PH, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const copy = new FSQ('uniform sampler2D t;void main(){outColor=vec4(texture(t,vUv).rgb,1.);}', { t: { value: msaa.texture } }); copy.render(R, plate); R.setRenderTarget(null);
    for (const x of [msaa, sky, gnd, g, mat, base.mat, copy.mat]) x.dispose();
  }

  return {
    name: 'savanna', order: 0, from: 1, to: 152,
    build() {
      buildPlate();
      const tab = gridTex(STAB.flat(), SNX, SNY, SKEYS.length);
      show = new FSQ(`uniform sampler2D plate;uniform highp sampler3D tab;uniform float f,h,blur,mixT,zk,amp,S,late,wide,det,mixS;uniform vec2 sh;uniform vec2 pan;uniform float ys[12];uniform int z;${GRID_GLSL}
       vec3 pl(vec2 q,float lod){vec2 uv=vec2((q.x-(${PX0.toFixed(1)}))*${(S / PW).toFixed(8)},1.-q.y/720.);return textureLod(plate,uv,lod).rgb;}
       vec3 plb(vec2 q,float r){if(r<.4)return pl(q,0.);float l=max(0.,log2(r*${S.toFixed(4)}*.55));vec3 s=pl(q,l);float n=1.;for(int i=0;i<12;i++){float a=float(i)*2.39996,d=sqrt((float(i)+.5)/12.)*r;s+=pl(q+d*vec2(cos(a),sin(a)),l);n+=1.;}return s/n;}
       void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);vec3 c=vec3(0);
        if(min(mixT,mixS)<1.){vec2 q;if(f<19.)q=p-sh;else{if(p.y<h){float hb=h-64.;q=vec2(p.x-pan.x*mix(.4,1.,smoothstep(0.,hb,p.y)),p.y>hb?297.-(h-p.y):p.y*(233./hb));}else q=vec2(p.x-mix(pan.x,pan.y,(p.y-h)/(720.-h)),297.+(p.y-h)*(423./(720.-h)));}
          c=plb(q,blur*(.7+.3*smoothstep(h,720.,p.y)));}
        if(mixT>0.){float rv=rowc(p.y,ys,12);vec2 g=vec2(p.x/1276.*${(SNX - 1).toFixed(1)},rv);vec3 t=mix(gridS(tab,g,z),gridS(tab,g,z+1),zk);
          if(p.y>h-4.){float d=sat((p.y-h)/(720.-h)),gy=p.y-h;float lay=d*11.;float l0=floor(lay-.5);float s=0.;vec3 hue=vec3(0);
            for(int k=0;k<2;k++){float li=l0+float(k);float w=1.-abs(lay-.5-li);w=w*w*(3.-2.*w);float dk=(li+.5)/11.;float X=p.x+S*(.05+dk);float L=mix(46.,38.,wide)+mix(74.,62.,wide)*dk;
              float a=vn2(vec2(X/L,gy/mix(13.,11.,wide)/(1.+2.*dk)+li*31.7))-.5,b=vn2(vec2(X/(L*.55)+9.,gy/mix(8.,8.,wide)/(1.+1.6*dk)+li*17.3))-.5,e=vn2(vec2(X/(L*1.7)+4.,gy/(20.+24.*dk)+li*7.1))-.5;
              s+=w*(a*.9+b*.55+e*.9);}
            float m=smoothstep(0.,.14,d);t*=1.+s*amp*m;t=mix(t,t*vec3(1.02,.99,.9),sat(s*1.5)*m*.6);}
          else{vec2 q=vec2(p.x+S*.012,p.y)/vec2(260.,60.);float w=fbm2(q*vec2(1.,1.3)+fbm2(q*1.3,3)*.9,5)-.5,w2=fbm2(q*vec2(1.6,4.2)+7.,4)-.5;float ww=(w*.8+w2*.45)*smoothstep(h,h-110.,p.y);t*=1.+ww*(.04+.22*late);t=mix(t,t*vec3(.95,.99,1.06),sat(-ww*2.4)*late);}
          if(det>0.){vec2 q2=vec2(p.x-mix(pan.x,pan.y,sat((p.y-h)/(720.-h))),297.+(p.y-h)*(423./(720.-h)));if(p.y>h+6.){vec3 dd=plb(q2,blur*.8)/max(pl(q2,6.5),vec3(.004));t*=mix(vec3(1.),clamp(dd,vec3(.55),vec3(1.7)),det*smoothstep(h+6.,h+40.,p.y));}}
          c=mix(c,t,p.y>h?mixT:min(mixT,mixS));}
        outColor=vec4(c,1.);}`,
        { plate: { value: plate.texture }, tab: { value: tab }, f: { value: 1 }, h: { value: 297 }, blur: { value: 0 }, mixT: { value: 0 }, zk: { value: 0 }, amp: { value: 0 }, S: { value: 0 }, late: { value: 0 }, wide: { value: 0 }, det: { value: 0 }, mixS: { value: 0 }, sh: { value: new THREE.Vector2() }, pan: { value: new THREE.Vector2() }, ys: { value: new Float32Array(12) }, z: { value: 0 } });
    },
    render(f, rt) {
      const u = show.u, h = f < 19.75 ? hor(f) : hz(f); u.f.value = f; u.h.value = h; u.sh.value.set(tx(f), ty(f)); u.pan.value.set(tx(f), near(f));
      u.blur.value = 1.6 * ss(19.5, 22.5, f) + 5.5 * ss(22.5, 29, f); u.mixT.value = ss(22.6, 26.2, f); u.mixS.value = ss(25.2, 30, f); u.det.value = 1 - ss(27, 31.5, f);
      let z = 0; while (z < SKEYS.length - 2 && f > SKEYS[z + 1]) z++; u.z.value = z; u.zk.value = Math.min(1, Math.max(0, (f - SKEYS[z]) / (SKEYS[z + 1] - SKEYS[z])));
      const y = u.ys.value; [0, .35 * (h - 64), .7 * (h - 64), h - 64, h - 34, h - 16, h, h + 16, h + 40, h + 40 + .35 * (680 - h), h + 40 + .7 * (680 - h), 720].forEach((v, i) => y[i] = v);
      u.amp.value = .42 * ss(27, 30.5, f) * (1 - .4 * ss(30, 40, f)) * (1 - .3 * ss(90, 120, f)) * (1 - .25 * ss(38, 46, f)); u.S.value = travel(f); u.late.value = ss(70, 112, f); u.wide.value = ss(30, 42, f);
      show.render(R, rt);
    },
    post() { return { vig: 0, bloom: .03, knee: .92, grain: .012 }; },
    samples(f) { return f > 18.5 && f < 28 ? 6 : 1; },
  };
}
