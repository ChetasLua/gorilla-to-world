// Shared geometry builder, procedural hull material and shadowed renderer for the jet / station lane.
import * as THREE from 'three';
import { GLSL } from './glsl.js';
export const NP = 64, V3 = THREE.Vector3, M4 = THREE.Matrix4, Q4 = THREE.Quaternion;
export const col = (r, g, b) => [r, g, b];
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.d = []; this.i = []; this.ip = []; this.iq = []; this.is = []; this.ic = []; this.id = []; this.M = null; this.N3 = new THREE.Matrix3(); this.mat(0, 0, 0, 0, [90, 90, 90], .5); }
  mat(part, style, em, metal, c, rough) { this.part = part; this.style = style; this.em = em; this.metal = metal; this.co = c; this.ro = rough; return this; }
  xf(M) { this.M = M; if (M) this.N3.getNormalMatrix(M); return this; }
  get nv() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, u = 0, w = 0) {
    if (this.M) { const e = this.M.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; const k = this.N3.elements, a = k[0] * nx + k[3] * ny + k[6] * nz, b = k[1] * nx + k[4] * ny + k[7] * nz, c = k[2] * nx + k[5] * ny + k[8] * nz, l = Math.hypot(a, b, c) || 1; x = X; y = Y; z = Z; nx = a / l; ny = b / l; nz = c / l; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, w); const c = this.co; this.c.push(c[0], c[1], c[2], this.ro * 255); this.d.push(this.part, this.style, this.em, this.metal * 255); return this.nv - 1;
  }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  face(A, B, C, D, us = 1) { // flat quad from 4 points (CCW seen from outside)
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const L = Math.hypot(ux, uy, uz) * us, H = Math.hypot(vx, vy, vz) * us;
    this.q(this.v(...A, nx, ny, nz, 0, 0), this.v(...B, nx, ny, nz, L, 0), this.v(...C, nx, ny, nz, L, H), this.v(...D, nx, ny, nz, 0, H));
  }
  // closed profile [(r,z)…] swept about z from a0 to a1 (profile given counter-clockwise in (r,z) plane), end caps with bevel
  arc(pf, a0, a1, n, o = {}) {
    const full = Math.abs(a1 - a0) > 6.28, m = pf.length, us = o.us || 1, rm = o.rm ?? pf.reduce((s, q) => s + q[0], 0) / m; let cr = 0, cz = 0; for (const q of pf) { cr += q[0] / m; cz += q[1] / m; }
    const bev = o.bev || 0, ba = bev / rm; let acc = 0;
    for (let e = 0; e < m; e++) {
      const A = pf[e], B = pf[(e + 1) % m], dr = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dr, dz); if (L < 1e-6) continue; const nr = dz / L, nz = -dr / L; let prev = null;
      for (let k = 0; k <= n; k++) { const a = a0 + ba + (a1 - a0 - 2 * ba) * k / n, c = Math.cos(a), s = Math.sin(a), u = a * rm * us; const i0 = this.v(A[0] * c, A[0] * s, A[1], nr * c, nr * s, nz, u, acc * us), i1 = this.v(B[0] * c, B[0] * s, B[1], nr * c, nr * s, nz, u, (acc + L) * us); if (prev) this.q(prev[0], i0, i1, prev[1]); prev = [i0, i1]; }
      acc += L;
    }
    if (full || o.nocap) return;
    for (const sd of [0, 1]) {
      const a = sd ? a1 : a0, ai = sd ? a1 - ba : a0 + ba, f = o.capScale ?? (1 - bev * 1.6 / Math.max(.02, Math.abs(pf[0][0] - cr) + Math.abs(pf[0][1] - cz))); const c = Math.cos(a), s = Math.sin(a), ci = Math.cos(ai), si = Math.sin(ai); const P = pf.map(q => { const r = cr + (q[0] - cr) * f, z = cz + (q[1] - cz) * f; return [r * c, r * s, z]; }), Q = pf.map(q => [q[0] * ci, q[0] * si, q[1]]);
      if (bev) for (let e = 0; e < m; e++) { const j = (e + 1) % m; sd ? this.face(Q[e], P[e], P[j], Q[j], us) : this.face(P[e], Q[e], Q[j], P[j], us); }
      const nx = sd ? -s : s, ny = sd ? c : -c, b = P.map((p, k) => this.v(...p, nx, ny, 0, pf[k][0] * us, pf[k][1] * us)); for (let k = 1; k < m - 1; k++) sd ? this.i.push(b[0], b[k + 1], b[k]) : this.i.push(b[0], b[k], b[k + 1]);
    }
  }
  // open profile lathe, sharp per-edge unless edge flagged smooth
  lathe(pf, n, o = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, us = o.us || 1; let acc = 0;
    for (let e = 0; e < pf.length - 1; e++) {
      const A = pf[e], B = pf[e + 1], dr = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dr, dz); if (L < 1e-7) continue; const nr = dz / L, nz = -dr / L; let prev = null, rm = Math.max(A[0], B[0]), f = o.flip ? -1 : 1;
      for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n, c = Math.cos(a), s = Math.sin(a), u = a * rm * us; const i0 = this.v(A[0] * c, A[0] * s, A[1], f * nr * c, f * nr * s, f * nz, u, acc * us), i1 = this.v(B[0] * c, B[0] * s, B[1], f * nr * c, f * nr * s, f * nz, u, (acc + L) * us); if (prev) o.flip ? this.q(prev[0], prev[1], i1, i0) : this.q(prev[0], i0, i1, prev[1]); prev = [i0, i1]; }
      acc += L;
    }
  }
  tube(pts, r, k = 6) {
    const P = pts.map(p => new V3(...p)); let up = new V3(0, 0, 1), prev = null, acc = 0;
    for (let j = 0; j < P.length; j++) { const t = P[Math.min(j + 1, P.length - 1)].clone().sub(P[Math.max(j - 1, 0)]).normalize(); if (Math.abs(t.dot(up)) > .95) up = new V3(1, .3, 0).normalize(); const x = new V3().crossVectors(up, t).normalize(), y = new V3().crossVectors(t, x); if (j) acc += P[j].distanceTo(P[j - 1]); const row = []; for (let i = 0; i <= k; i++) { const a = i / k * 6.28319, c = Math.cos(a), s = Math.sin(a), nx = x.x * c + y.x * s, ny = x.y * c + y.y * s, nz = x.z * c + y.z * s; row.push(this.v(P[j].x + nx * r, P[j].y + ny * r, P[j].z + nz * r, nx, ny, nz, acc, i / k * r * 6)); } if (prev) for (let i = 0; i < k; i++) this.q(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; }
  }
  // instanced tapered box: centre, half sizes, quaternion, taper (top shrink 0..1); local +z is the "up" face
  box(x, y, z, hx, hy, hz, q, taper = .12) {
    let px = x, py = y, pz = z, Q = q || new Q4(), S = 1;
    if (this.M) { const t = new V3(x, y, z).applyMatrix4(this.M), mq = new Q4(), mp = new V3(), ms = new V3(); this.M.decompose(mp, mq, ms); px = t.x; py = t.y; pz = t.z; Q = mq.multiply(Q); S = ms.x; }
    this.ip.push(px, py, pz); this.iq.push(Q.x, Q.y, Q.z, Q.w); this.is.push(hx * S, hy * S, hz * S, taper); const c = this.co; this.ic.push(c[0], c[1], c[2], this.ro * 255); this.id.push(this.part, this.style, this.em, this.metal * 255);
  }
  // box seated on a cylinder: angle a, radius r (bottom), z, half tangential, half axial, height
  rbox(a, r, z, ht, hz, h, taper = .12) { const q = new Q4().setFromRotationMatrix(new M4().makeBasis(new V3(-Math.sin(a), Math.cos(a), 0), new V3(0, 0, 1), new V3(Math.cos(a), Math.sin(a), 0))); this.box(Math.cos(a) * (r + h / 2), Math.sin(a) * (r + h / 2), z, ht, hz, h / 2, q, taper); }
  mesh(mat, dynamic) {
    const g = new THREE.BufferGeometry(); const pa = new THREE.BufferAttribute(new Float32Array(this.p), 3), na = new THREE.BufferAttribute(new Float32Array(this.n), 3); if (dynamic) { pa.usage = na.usage = THREE.DynamicDrawUsage; }
    g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aD', new THREE.BufferAttribute(new Uint8Array(this.d), 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
  }
  inst(mat) {
    const P = [], N = [], I = [], F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1]]; for (const [a, b, c, s] of F) { const k = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[c] = s; p[a] = u; p[b] = v; n[c] = s; P.push(...p); N.push(...n); } s > 0 ? I.push(k, k + 1, k + 2, k, k + 2, k + 3) : I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); const A = (n, a, k, u8, norm) => g.setAttribute(n, new THREE.InstancedBufferAttribute(u8 ? new Uint8Array(a) : new Float32Array(a), k, !!norm));
    A('iP', this.ip, 3); A('iQ', this.iq, 4); A('iS', this.is, 4); A('aC', this.ic, 4, 1, 1); A('aD', this.id, 4, 1, 0); g.instanceCount = this.ip.length / 3; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
  }
}
const VERT = inst => /* glsl */`precision highp float;precision highp int;
in vec3 position,normal;in vec4 aC,aD;${inst ? 'in vec3 iP;in vec4 iQ,iS;' : 'in vec2 uv;'}
uniform mat4 uPart[${NP}];uniform mat4 uVP,uSVP;uniform vec4 uBar;uniform float uDepth;
out vec3 vN,vW,vL;out vec2 vUv;out vec4 vC;flat out vec4 vD;out vec4 vS;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float bz(float z){return smoothstep(.34,.62,z);}
vec3 bar(vec3 p){float t=bz(p.z);p.xy*=mix(1.,uBar.x,t);return p;}
void main(){vec3 p,n=normal;
${inst ? `vec3 s=iS.xyz;vec3 l=position;float top=step(.5,l.z);float mn=max(1e-6,min(s.x,s.y));l.xy*=vec2(1.)-iS.w*top*min(vec2(1.),vec2(mn)/max(s.xy,vec2(1e-6)));if(abs(n.z)<.5)n=normalize(n+vec3(0,0,iS.w*.8));p=l*s;vUv=abs(n.z)>.5?p.xy:(abs(n.x)>.5?p.yz:p.xz);vUv+=iP.xy*3.+iP.z;p=qr(iQ,p)+iP;n=qr(iQ,n);` : 'p=position;vUv=uv;'}
int id=int(aD.x+.5);vL=p;mat4 M=uPart[id];p=(M*vec4(p,1.)).xyz;mat3 m3=mat3(M);mat3 cf=mat3(cross(m3[1],m3[2]),cross(m3[2],m3[0]),cross(m3[0],m3[1]));n=cf*n;
if((id>=40&&id<48)||id==63){p=bar(p);}
vN=n;vW=p;vC=aC;vD=aD;vS=uSVP*vec4(p,1.);gl_Position=uDepth>.5?vS:uVP*vec4(p,1.);}`;
const FRAG = /* glsl */`precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 vN,vW,vL;in vec2 vUv;in vec4 vC;flat in vec4 vD;in vec4 vS;out vec4 outColor;
uniform vec3 uCam,uSun,uSunC,uAmbT,uAmbB,uUp,uFill,uFillC;uniform vec4 uG,uGC;uniform sampler2DShadow uSh;uniform float uF,uAlpha,uSkin,uStn,uShOn,uRing;uniform vec4 uBar,uC;uniform vec3 uL,uKick;uniform float uKickI;uniform vec3 uDk;
${GLSL}
vec2 g_b;
vec4 panels(vec2 uv,vec2 cell,float seed,float w){float row=floor(uv.y/cell.y);float cx=cell.x*(.6+.8*h11(row*1.7+seed+3.));float u=uv.x+h11(row+seed)*cx*7.;float cl=floor(u/cx);vec2 f=vec2(u-cl*cx,uv.y-row*cell.y),sz=vec2(cx,cell.y),d=min(f,sz-f);float dm=min(d.x,d.y);float aa=max(length(dFdx(uv)),length(dFdy(uv)));float ww=max(w,aa*.8);float k=min(1.,w/ww);
 float ln=(1.-smoothstep(ww*.4,ww*1.2,dm))*k;float bv=(1.-smoothstep(ww,ww*3.,dm))*k;vec2 g=d.x<d.y?vec2(f.x<sz.x*.5?1.:-1.,0.):vec2(0.,f.y<sz.y*.5?1.:-1.);return vec4(g*bv*(1.-ln*.5),ln,h21(vec2(cl,row)+seed*.37));}
vec3 bump(vec3 N,vec2 g,float k){vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vUv),d2=dFdy(vUv);vec3 p2=cross(dp2,N),p1=cross(N,dp1);vec3 T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float im=inversesqrt(max(1e-12,max(dot(T,T),dot(B,B))));return normalize(N-k*(T*im*g.x+B*im*g.y));}
float shadow(vec3 N){vec3 p=vS.xyz/vS.w*.5+.5;if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;p.z-=.0011+.0025*(1.-abs(dot(N,uSun)));float s=0.;float a=h21(gl_FragCoord.xy)*6.28;mat2 R=rot(a);for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.);float t=float(i)*2.4;s+=texture(uSh,vec3(p.xy+R*vec2(cos(t),sin(t))*r*${(1.6 / 2048).toFixed(6)},p.z));}return s*.125;}
vec3 GLOW(float r){float w=uC.w,s1=mix(.032,.095,smoothstep(.15,1.2,w)),s2=mix(.10,.23,smoothstep(.25,1.2,w));vec3 t=mix(vec3(.34,.66,.92),vec3(.93,.97,1.),smoothstep(.45,1.5,w));return t*w*1.5*exp(-r*r/(s1*s1))+mix(vec3(.03,.23,.46),vec3(.26,.38,.52),smoothstep(.8,1.8,w))*w*.46*smoothstep(.2,.6,w)*exp(-r*r/(s2*s2));}
void main(){
 vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);vec3 Ng=cross(dFdx(vW),dFdy(vW));if(dot(Ng,V)<0.)Ng=-Ng;if(dot(N,Ng)<0.)N=-N;
 int st=int(vD.y+.5),em=int(vD.z+.5);vec3 alb=s2l(vC.rgb);float ro=max(.08,vC.a),me=vD.w/255.;vec3 E=vec3(0);float ao=1.;
 if(st==1){ // stealth skin with re-skin from olive/copper
  vec2 q=vUv;vec4 a=panels(q,vec2(.30,.105),1.,.0017),b=panels(q+3.1,vec2(.62,.21),5.,.0024),c=panels(q*vec2(1.,1.)+9.,vec2(.09,.05),9.,.0011);
  bool cu=em==1||(em==2&&vL.z>.054);float hh=h21(floor(q*vec2(4.,9.)));float sk=cu?smoothstep(0.,.5,(uF-448.9)/2.6-.30*fbm3(vL*9.,2)):smoothstep(0.,.5,uSkin*1.5-.35*hh-.15);
  float gr=fbm3(vL*vec3(9.,9.,4.),3),g2=fbm2(q*vec2(6.,40.),2);
  vec3 ol=cu?s8(118.,72.,55.):mix(s8(100.,87.,74.),s8(74.,65.,57.),smoothstep(.38,.62,gr));ol*=.72+.45*g2;ol*=.88+.24*a.w;if(cu){ol*=.86+.34*smoothstep(.3,.8,g2);ol=mix(ol,s8(112.,110.,114.),smoothstep(.490,.497,vL.z));float bd=smoothstep(.016,.011,abs(vL.z-.066));ol=mix(ol,s8(36.,32.,29.),bd);ol=mix(ol,s8(26.,23.,21.),smoothstep(.004,.003,length(vec2(vL.z-.10,(fract(atan(vL.x,vL.y)*4.)-.5)*.03))));}
  float p1=fbm3(vL*vec3(5.,6.5,3.4)+vec3(1.3,4.1,2.2),3),p2=fbm3(vL*vec3(12.,14.,8.)+7.7,2);float cm=.66*smoothstep(.40,.58,p1)+.34*smoothstep(.42,.60,p2);
  vec3 gy=alb*mix(.50,1.16,cm)*(.97+.05*b.w);gy*=1.-.24*smoothstep(.48,.75,fbm2(q*vec2(5.5,8.)+4.,3));gy*=mix(vec3(.91,.975,1.10),vec3(.97,1.,1.06),cm);
  gy*=mix(.42,1.,smoothstep(.62,1.04,uSkin));alb=mix(ol,gy,sk);ro=mix(.46,ro+.05*(gr-.5),sk)+.12*(g2-.5)*(1.-sk);me=mix(cu?.40:.25,me,sk);
  float m=1.-mix(.42,.15,sk)*a.z-mix(.42,.22,sk)*b.z;alb*=m;N=bump(N,a.xy*.5+b.xy*.7,mix(.40,.14,sk));
  if(em==2){float sct=vUv.y/.085;float tb=smoothstep(1.,.90,abs((vL.z-.115)/.175))*smoothstep(443.,450.,uF)*(sct>2.&&sct<3.?smoothstep(.44,.30,sct-2.)*smoothstep(.72,.35,abs((vL.z-.115)/.175)):1.);alb=mix(alb,s8(17.,18.,21.),tb);ro=mix(ro,.5,tb);}
 }else if(st==2){ // station hull: worn off-white armour, multi-level panels, slots, streaks
  vec2 q=vUv;vec4 a=panels(q,vec2(.19,.085),vD.x,.0019),b=panels(q+1.7,vec2(.075,.032),vD.x+7.,.0011),c=panels(q*1.+4.,vec2(.016,.008),11.,.0007);
  float gr=fbm3(vL*14.,3),st2=fbm2(q*vec2(60.,7.),2);alb*=(.86+.22*a.w*a.w)*(.95+.08*b.w)*(.80+.36*gr);alb*=1.-.30*smoothstep(.52,.78,st2);
  alb*=(1.-.38*a.z)*(1.-.14*b.z);N=bump(N,a.xy*.5+b.xy*.16*step(.5,b.w),.45);ro+=.22*(gr-.5)+.08*(b.w-.5);
 }else if(st==3){ // dark greeble metal
  vec2 q=vUv;vec4 a=panels(q,vec2(.034,.017),vD.x+2.,.0016),b=panels(q+2.,vec2(.013,.0065),13.,.0008);float gr=vn3(vL*26.);alb*=(.45+.9*a.w*a.w)*(.7+.5*b.w)*(.65+.6*gr)*(1.-.6*a.z)*(1.-.4*b.z);N=bump(N,a.xy*.8+b.xy*.6,.55);ro+=.25*(b.w-.5);
 }else if(st==4){ // machined band: fine circumferential lines
  float l=abs(fract(vUv.y*55.)-.5);vec4 a=panels(vUv,vec2(.16,.07),4.,.0016);float gr=fbm3(vL*11.,3);alb*=(.8+.32*gr)*(1.-.5*a.z)*(.9+.15*a.w);N=bump(N,a.xy,.35);ro+=.18*(gr-.5);
 }else if(st==5){alb*=.5;}
 else if(st==6){ // gold / brown wiring strip
  vec4 a=panels(vUv,vec2(.022,.009),21.,.0012);alb*=(.4+1.1*a.w)*(1.-.5*a.z);N=bump(N,a.xy,.6);}
 vec3 R=reflect(-V,N);float nv=max(dot(N,V),.02);
 float ndl=max(dot(N,uSun),0.);float sh=ndl>0.&&uShOn>.5?shadow(N):1.;if(vD.x>15.5&&vD.x<25.5)sh=mix(sh,1.,.8*smoothstep(612.,622.,uF)*smoothstep(700.,676.,uF)*smoothstep(-.10,.40,vW.x));if(abs(vD.x-11.)<.5||abs(vD.x-58.)<.5)sh=1.;
 vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),a2=ro*ro*ro*ro,dn=nh*nh*(a2-1.)+1.;float D=a2/(dn*dn);float k=(ro+1.)*(ro+1.)*.125;float G=1./((nv*(1.-k)+k)*(ndl*(1.-k)+k));vec3 f0=mix(vec3(.04),alb,me);vec3 Fr=f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.);
 vec3 dif=alb*(1.-me*.85);vec3 c=(dif+min(D*G*.25,24.)*Fr*.3183)*uSunC*ndl*sh;
 float hu=dot(N,uUp)*.5+.5;float idc=vD.x;bool core=(idc>27.5&&idc<32.5)||abs(idc-35.)<.5||abs(idc-59.)<.5||(idc>36.5&&idc<38.5)||(idc>39.5&&idc<57.5)||idc>62.5;if(core)c*=uDk.z;if(abs(idc-8.)<.5)c+=dif*vec3(.34,.32,.31)*smoothstep(738.,768.,uF);float ck=core?uDk.y:1.;vec3 am=mix(uAmbB,uAmbT,hu*hu*hu)*ck*(core?1.:mix(1.,.46,uDk.x*(abs(idc-9.)<.5||abs(idc-12.)<.5?.0:1.)*smoothstep(.05,-.5,dot(N,uUp))));c+=dif*am*ao;
 float hr=dot(R,uUp)*.5+.5;vec3 er=mix(uAmbB,uAmbT,smoothstep(.15,.85,hr))*ck*mix(1.,.55,uDk.x);vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);c+=er*Fe*(1.-.6*ro);
 c+=(dif+.25*Fe)*uFillC*max(0.,dot(N,uFill))*((vD.x>15.5&&vD.x<27.5)?uStn:ck);
 if(uKickI>0.&&vD.x>26.5){vec3 h2=normalize(V+uKick);float n2=max(dot(N,h2),0.),q=max(.14,ro*.8);q*=q;q*=q;float d2=n2*n2*(q-1.)+1.;float gl=st==3?.07+5.*step(.945,h31(floor(vL*46.))):(abs(idc-40.)<.5?.55*smoothstep(.45,.85,dot(N,uKick)):.10);c+=mix(vec3(.05),vec3(.78,.78,.80),me)*min(q/(d2*d2),16.)*.085*uKickI*smoothstep(.0,.35,dot(N,uKick))*gl;if(core||abs(idc-27.)<.5)c+=vec3(.92,.91,.95)*pow(1.-nv,7.5)*smoothstep(.30,.80,dot(N,uKick))*uKickI*(st==3?.06:1.2);}
 {vec3 d=uG.xyz-vW;float r2=dot(d,d)/(uG.w*uG.w);float w=max(0.,dot(N,normalize(d))*.6+.4);c+=(dif+.10)*uGC.rgb*w/(1.+r2*r2*1.6+r2);}
 if(uRing>0.){vec2 o=uBar.yz;float r=length(vW.xy),d1=length(vec2(r-.842,vW.z-.055)),d2=length(vec2(r-.640,vW.z-.10));float f1=1./(1.+d1*d1*420.),f2=1./(1.+d2*d2*420.);c+=(dif+.03)*vec3(.22,.60,1.)*uRing*(f1*.62+f2*.6);}
 if(em>=8){ // emissive families: 8 outer cells, 9 inner cells, 10 red/amber points, 11 white points, 12 gap pair lights, 13 nozzle seams, 14 cool points
  float id=h21(floor(vL.xy*400.)+floor(vL.z*50.));
  if(em==8||em==9){float q=floor(vUv.x*.5+.001);vec2 u=vec2(vUv.x-q*2.,vUv.y);float h=h11(q*3.7+1.),an=atan(vW.y,vW.x);
   float t0=(em==8?735.:739.)+10.*(.5-.5*cos(an+2.35))+6.*h;float on=smoothstep(t0,t0+10.,uF);float fl=1.-.6*step(.68,h11(q+floor(uF*.4)*3.1))*(1.-smoothstep(t0+5.,t0+15.,uF));
   float L=(em==8?uC.x:uC.y)*on*fl*(.84+.32*h);vec2 d=abs(u-.5)*2.;float m=smoothstep(1.,.80,max(d.x,d.y));float bars=em==9?.66+.34*smoothstep(.15,.6,abs(fract(u.y*3.+.5)-.5)*2.)*smoothstep(.0,.35,abs(fract(u.x*2.)-.5)*2.):.78+.22*smoothstep(.1,.5,abs(fract(u.x*2.)-.5)*2.);
   c*=.25;E=mix(vec3(.08,.36,.60),vec3(.62,.81,1.),smoothstep(.10,.80,L))*L*m*(.20+1.30*exp(-dot(d,d)*2.1))*bars;}
  if(em==17)E=vec3(.085,.022,.012)*uGC.w*(.25+.75*smoothstep(-1.36,-1.54,vL.z))*(.6+.6*fbm3(vL*18.,2));
  if(em==15){float v=vUv.y,w=vUv.x*30.+.06*v;float f=fract(w),q=floor(w);float bl=smoothstep(.0,.14,f)*(1.-smoothstep(.78,.98,f));float gr=mix(.62,1.,smoothstep(.05,.8,f));float sl=smoothstep(.075,.03,abs(v-.13))*smoothstep(.25,.4,f)*smoothstep(.75,.6,f);float sl2=smoothstep(.16,.02,abs(v-.50))*smoothstep(.30,.42,f)*smoothstep(.62,.5,f);
   float rim=smoothstep(.0,.035,v),hub=smoothstep(.80,.84,v);float teeth=step(.45,fract(vUv.x*96.))*smoothstep(.83,.86,v)*smoothstep(.93,.90,v);
   vec3 vc=vec3(.285,.350,.445)*(.50+.50*bl*gr)*(1.-.30*sl)*(1.-.14*sl2)*(.84+.55*v)*(.94+.12*h11(q));vc=mix(vc,vec3(.66,.76,.90)*(.65+.6*teeth),hub);vc*=rim;
   float rr=length(vW.xy);float vz=smoothstep(.0,.10,uC.z);E=vc*uC.z+GLOW(rr)*mix(1.,.35+.65*bl*gr,.25+.75*vz);c*=mix(.0,.02,vz);}
  if(em==16){float rr=length(vW.xy);E=GLOW(rr)+vec3(.95,.98,1.)*smoothstep(1.0,1.9,uC.w)*(.25+1.3*exp(-rr*rr*110.))*.8;c*=0.;}
  if(em==10)E=vec3(1.,.16,.05)*(.5+.5*id)*1.3*uL.x;
  else if(em==11)E=vec3(1.,.97,.95)*(.6+1.2*id)*uL.y;
  else if(em==14)E=vec3(.75,.88,1.)*(.5+id)*uL.y;
  else if(em==12)E=vec3(.95,.98,1.)*1.7*uL.z;
  else if(em==18)E=vec3(.48,.52,.58)*(.08+.92*id);
  else if(em==19)E=vec3(.022,.028,.027)*smoothstep(540.,556.,uF);
  else if(em==13)E=vec3(1.,.42,.22)*uGC.w;
 }
 if(st==5||em==15)c*=mix(.10,1.,smoothstep(735.,760.,uF));c+=E;outColor=vec4(max(c,vec3(0)),uAlpha);}`;
const DFRAG = `precision highp float;out vec4 o;void main(){o=vec4(1.);}`;
export function makeHull(THREE_, renderer) {
  const depthTex = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); depthTex.format = THREE.DepthFormat; depthTex.compareFunction = THREE.LessEqualCompare; depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter;
  const shRT = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: depthTex, depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const U = { uPart: { value: Array.from({ length: NP }, () => new M4()) }, uVP: { value: new M4() }, uSVP: { value: new M4() }, uBar: { value: new THREE.Vector4(1, 0, 0, 0) }, uDepth: { value: 0 }, uCam: { value: new V3() }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: new V3() }, uAmbT: { value: new V3() }, uAmbB: { value: new V3() }, uUp: { value: new V3(0, 1, 0) }, uFill: { value: new V3() }, uFillC: { value: new V3() }, uG: { value: new THREE.Vector4(0, 0, 0, 1) }, uGC: { value: new THREE.Vector4() }, uSh: { value: depthTex }, uF: { value: 0 }, uAlpha: { value: 1 }, uSkin: { value: 1 }, uStn: { value: 0 }, uShOn: { value: 1 }, uRing: { value: 0 }, uL: { value: new V3(1, 1, 1) }, uC: { value: new THREE.Vector4() }, uKick: { value: new V3(0, 1, 0) }, uKickI: { value: 0 }, uDk: { value: new V3(0, 1, 1) } };
  const mk = (inst, depth) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VERT(inst), fragmentShader: depth ? DFRAG : FRAG, side: THREE.DoubleSide, transparent: false });
  const mats = { mesh: mk(false), inst: mk(true), dmesh: mk(false, true), dinst: mk(true, true) };
  return { U, mats, shRT, depthTex };
}
