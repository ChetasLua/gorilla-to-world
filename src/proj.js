// The projectile: stone -> flint point -> spear -> arrow -> bullet -> shell -> missile (film coordinates 25–443).
import { ROCK } from './rockprof.js';
export default function (ctx) {
  const { THREE, track, ss, clamp, lerp, FSQ, GLSL, mulberry } = ctx;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const K = k => track(k);
  const AY = 363; // arrow axis, px
  // ---------------------------------------------------------------- key tables (px in 1276x720, measured)
  const tipX = K([[86, 1126], [91, 1133], [96, 1140], [101, 1147], [106, 1160], [111, 1174], [116, 1188], [121, 1202], [126, 1218], [131, 1227], [136, 1229], [141, 1227], [146, 1221], [151, 1211], [156, 1201], [161, 1185], [166, 1166], [171, 1145], [176, 1125], [181, 1105], [186, 1085], [191, 1058], [196, 1035], [201, 1009], [206, 979], [211, 951], [216, 919], [221, 886], [226, 850], [231, 805]]);
  const tipY = K([[86, 365], [94, 366], [101, 364], [109, 363.5], [131, 361], [146, 362], [231, 362]]);
  const Lh = K([[82, 470], [86, 482], [91, 458], [96, 417], [101, 372], [106, 327], [111, 302], [116, 284], [121, 270], [126, 252], [131, 231], [136, 211], [141, 199], [146, 193], [151, 190], [156, 184], [161, 176], [166, 174], [171, 171], [176, 168], [186, 163], [191, 158], [201, 155], [211, 148], [216, 139], [221, 130], [228, 110]]);
  const hbK = K([[86, .245], [196, .243], [206, .22], [214, .18], [221, .15], [226, .12]]);
  const ang = K([[82, -2.75], [86, -2.62], [91, -2.46], [94, -2.36], [97.5, -2.08], [101, -1.45], [103.5, -.86], [106, -.38], [109, 0], [122, 1.55], [134.5, 3.06], [148, 4.68], [161.5, 6.283], [175, 7.85], [188.5, 9.42], [202, 10.99], [216, 12.6], [228, 14.1]]);
  const rsK = K([[97, 33], [101, 31], [106, 28], [109, 24.5], [114, 21.5], [121, 18.7], [131, 17.4], [141, 16.6], [150, 15.2], [186, 14.3], [206, 14.5], [216, 17], [221, 18], [226, 21], [231, 25]]);
  const rfK = K([[94, 45], [96, 43], [99, 39.5], [101, 36.5], [104, 31], [106, 28.6], [109, 26.2], [114, 23.2], [121, 20.4], [131, 18.6], [141, 17.8], [150, 16.4], [186, 15.6], [206, 16], [216, 18.4], [221, 19.5], [226, 22]]);
  const x0K = K([[121, -560], [131, -400], [141, -260], [146, -190], [151, -120], [156, -58], [161, -10], [166, 41], [171, 90], [176, 136], [181, 180], [186, 224], [191, 264], [196, 303], [201, 342], [206, 381], [211, 416], [216, 453], [221, 487], [226, 532], [231, 552]]);
  const fibL = K([[83, 372], [84.5, 350], [86, 296], [88.5, 190], [91, 150], [94, 106], [96, 42], [99, 12], [104, -30], [110, -60], [122, -140]]);
  const fibR = K([[84, 400], [96, 470], [99, 486], [101, 500], [104, 420], [106, 330], [109, 220], [114, 110], [118, 60], [121, -20]]);
  const featF = K([[117, -30], [119, -5], [121, 28], [124, 62], [126, 101], [129, 133], [131, 165], [134, 191], [136, 220], [139, 243], [141, 271], [144, 293], [146, 319], [149, 347], [151, 372], [154, 392], [156, 408], [159, 427], [161, 446], [164, 466], [166, 481], [171, 526], [176, 567], [181, 609], [186, 640], [191, 674], [196, 702], [201, 734], [206, 757], [209, 764], [212, 758], [216, 735], [220, 700]]);
  const featH = K([[121, 64], [131, 69], [146, 72], [156, 66], [161, 60], [176, 56], [186, 59], [196, 55], [203, 55], [207, 49], [210, 40], [213, 30], [216, 18], [219, 8], [221, 0]]);
  // shell knots [tail, ringEnd, band0, band1, nose0, steel0, tip]
  const knots = K([[215, [446, 498, 628, 650, 706, 806, 924]], [219, [460, 512, 620, 640, 702, 800, 900]], [221, [487, 525, 620, 640, 705, 800, 886]], [226, [535, 560, 640, 655, 690, 775, 850]], [231, [552, 578, 650, 662, 690, 762, 801]], [236, [539, 567, 640, 655, 684, 754, 806]], [241, [517, 547, 632, 650, 676, 753, 816]], [246, [494, 528, 622, 640, 668, 756, 830]], [251, [471, 508, 600, 624, 664, 768, 849]], [256, [447, 490, 586, 612, 664, 782, 868]], [261, [420, 468, 572, 600, 668, 800, 889]], [266, [390, 440, 550, 580, 676, 826, 916]], [271, [362, 416, 526, 560, 686, 850, 942]], [276, [331, 392, 516, 556, 700, 878, 974]], [281, [293, 362, 512, 556, 716, 912, 1008]], [286, [256, 332, 510, 556, 736, 952, 1047]], [291, [224, 310, 470, 520, 770, 994, 1087]], [296, [196, 296, 424, 480, 796, 1036, 1126]], [301, [168, 276, 382, 438, 822, 1082, 1161]], [306, [140, 248, 336, 390, 854, 1126, 1198]], [311, [119, 236, 290, 344, 884, 1160, 1227]], [316, [104, 226, 258, 310, 908, 1192, 1253]], [321, [94, 222, 244, 294, 926, 1212, 1272]], [326, [84, 222, 236, 284, 942, 1226, 1281]], [331, [78, 226, 236, 282, 956, 1235, 1286]], [336, [110, 244, 250, 298, 962, 1236, 1284]], [341, [164, 262, 264, 311, 964, 1233, 1280]], [346, [210, 286, 288, 330, 964, 1224, 1271]], [351, [250, 304, 306, 346, 961, 1212, 1264]], [356, [280, 312, 314, 354, 958, 1202, 1251]], [361, [300, 330, 333, 372, 957, 1193, 1244]], [366, [310, 342, 346, 384, 954, 1186, 1237]], [371, [320, 350, 356, 392, 952, 1182, 1228]], [376, [330, 364, 369, 403, 950, 1180, 1218]], [381, [336, 372, 378, 410, 949, 1174, 1211]], [386, [342, 380, 386, 416, 946, 1166, 1206]], [391, [344, 384, 390, 420, 944, 1160, 1202]], [402, [350, 390, 396, 424, 940, 1154, 1193]], [414, [356, 398, 404, 430, 938, 1150, 1192]], [426, [360, 398, 404, 430, 926, 1146, 1190]], [446, [360, 400, 406, 430, 930, 1142, 1184]]]);
  const hh = K([[215, 13.5], [219, 15.5], [221, 17], [226, 23], [231, 27.5], [236, 31], [241, 35], [246, 39], [251, 43], [256, 47.5], [261, 53], [266, 59], [271, 64], [276, 67], [281, 70.5], [286, 75], [291, 80.5], [296, 84], [301, 86], [306, 87.5], [316, 88.5], [326, 87], [341, 84], [346, 82], [356, 79], [366, 75], [376, 72.5], [381, 70.5], [386, 69], [396, 68], [411, 66.5], [446, 66]]);
  const shY = K([[215, 362.5], [219, 362.5], [231, 362.5], [261, 360.5], [281, 360.5], [286, 361.5], [301, 364], [321, 363.5], [341, 364], [361, 362], [376, 362.5], [402, 363]]);
  // missile tail
  const nozX = K([[327, 110], [331, 62], [334, 20], [337, -52], [341, -52], [346, -12], [351, -4], [356, 6], [361, 18], [366, 40], [371, 58], [376, 78], [381, 92], [386, 106], [391, 112], [402, 124], [414, 140], [446, 146]]);
  const flintK = K([[62, 0], [71, .10], [76, .20], [79, .34], [81, .55], [84, .95], [86, 1.2]]);
  const pitch = K([[400, 0], [406, .006], [411, .022], [416, .058], [421, .094], [426, .132], [431, .167], [436, .2], [441, .234], [446, .27]]);
  const tipYY = K([[400, 362], [406, 356], [411, 342], [416, 323], [421, 301], [426, 281], [431, 261], [436, 244], [441, 221], [446, 196]]);
  const tipXX = K([[400, 1194], [406, 1188], [411, 1184], [416, 1186], [421, 1185], [426, 1183], [431, 1178], [436, 1175], [441, 1170], [446, 1168]]);
  const finA = K([[335.5, 0], [338.5, .9], [346, .9], [350, 1.06], [356, 1.4], [361, 1.30], [364, 1.02], [366, .90], [378, .86], [446, .86]]);
  const finB = K([[350, 0], [353, .5], [356, 1.35], [361, 1.34], [364, 1.0], [366, .90], [378, .86], [420, .86], [427, .92], [431, .6], [435, .12], [437, 0], [446, 0]]);
  const flame = K([[386.5, 0], [388, .12], [388.6, .4], [389.7, 1.5], [391, 1.5], [393.5, .95], [397, .62], [404, .46], [426, .42], [446, .42]]);

  // ---------------------------------------------------------------- shared shading
  const E = { eTop: { value: V3() }, eHor: { value: V3() }, eBot: { value: V3() }, eKey: { value: V3() }, sun: { value: V3(.25, .9, .2) }, sunC: { value: V3() }, nozP: { value: new THREE.Vector4(0, 0, 0, 0) }, f: { value: 0 }, fsh: { value: new THREE.Vector4() }, fsA: { value: 0 } };
  const SH = GLSL + /* glsl */`
   uniform vec3 eTop,eHor,eBot,eKey,sun,sunC;uniform vec4 nozP,fsh;uniform float f,fsA;
   float finShade(vec3 p,float H){if(fsA<=0.)return 1.;float x=p.x+(H-p.y)*.95;float a=smoothstep(fsh.x-6.,fsh.x+8.,x)*smoothstep(fsh.y+8.,fsh.y-6.,x),b=smoothstep(fsh.z-6.,fsh.z+8.,x)*smoothstep(fsh.w+8.,fsh.w-6.,x);return 1.-fsA*.62*max(a,b)*smoothstep(-.35,.05,p.y/H);}
   vec3 env(vec3 d,float r){float el=d.y+.06*smoothstep(-.3,.7,d.z);float w=.04+r*.5;
     vec3 sky=mix(eHor,eTop,smoothstep(0.,1.,el));vec3 c=mix(eBot,sky,smoothstep(-w,w*.8,el));
     float k=3.0*exp(-pow((el-.56)/(.10+r*.34),2.))*smoothstep(-.35,.5,d.z);c*=1.-.45*smoothstep(.2,.9,d.z)*smoothstep(.45,.0,el);c+=eKey*k;
     c+=eHor*.55*smoothstep(.0,-.9,d.z)*smoothstep(-.15,.25,d.y);c+=vec3(.085,.050,.030)*smoothstep(-.45,-.95,d.y);return c;}
   vec3 shade(vec3 n,vec3 alb,float metal,float rough,float ao){vec3 v=vec3(0,0,1);float nv=sat(dot(n,v));
     vec3 irr=mix(eBot,eTop,smoothstep(-.12,.92,n.y))*.95+eKey*.10*sat(n.y*.8+n.z*.15);
     vec3 F0=mix(vec3(.045),alb,metal);vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.)*mix(.30,1.,metal);
     vec3 sp=env(reflect(-v,n),rough)*F;float sd=sat(dot(n,normalize(sun)));
     return (alb*(1.-metal)*(irr+sunC*sd)+sp)*ao;}
   vec3 nozzleGlow(vec3 w,vec3 n){if(nozP.w<=0.)return vec3(0);vec3 d=vec3(nozP.xyz)-w;float r=length(d);return vec3(1.,.36,.20)*nozP.w*(.25+.75*sat(dot(n,d/r)))*exp(-r/190.);}
   vec3 bump(vec3 n,vec3 p,float h,float k){vec3 dx=dFdx(p),dy=dFdy(p);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-k*g);}
  `;
  const VS = /* glsl */`varying vec3 vP,vN,vW;varying vec2 vU;void main(){vP=position;vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const mats = [];
  const mk = (fs, u = {}, o = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...E, ...u }, vertexShader: o.vs || VS, fragmentShader: SH + 'varying vec3 vP,vN,vW;varying vec2 vU;\n' + fs, side: o.side ?? THREE.DoubleSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true }); mats.push(m); return m; };
  const NSCALE = 'vec3 N=normalize(vN);if(N.z<0.)N=-N;';
  let scene, cam, G = {}, glow;

  function lathe(pts, seg = 96) { // pts [[x,r],...] along +x, smooth/hard by duplicate points
    const pos = [], nor = [], uv = [], idx = []; const n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1; for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2; pos.push(pts[i][0], pts[i][1] * Math.cos(t), pts[i][1] * Math.sin(t)); nor.push(-dr / l, dx / l * Math.cos(t), dx / l * Math.sin(t)); uv.push(pts[i][0], j / seg); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  const bev = (pts, e) => { const o = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[i + 1]; o.push(p); if (q) { const dx = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dx, dr); if (l > e * 4) { o.push([p[0] + dx * e / l, p[1] + dr * e / l], [q[0] - dx * e / l, q[1] - dr * e / l]); } } } return o; };
  function flat(tris) { // array of [a,b,c] arrays -> flat shaded geometry
    const pos = [], nor = [], uv = []; const A = V3(), B = V3(), C = V3(), n = V3(); for (const t of tris) { A.fromArray(t[0]); B.fromArray(t[1]); C.fromArray(t[2]); n.crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize(); for (const p of t) { pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(p[0], p[1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  }
  function plate(poly, th, bevel, o = {}) { // bevelled plate from 2D polygon (xy), thickness along z
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]); const n = poly.length;
    const inn = poly.map((p, i) => { const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n]; const d1 = Math.atan2(p[1] - a[1], p[0] - a[0]), d2 = Math.atan2(b[1] - p[1], b[0] - p[0]); const nx = -(Math.sin(d1) + Math.sin(d2)) / 2, ny = (Math.cos(d1) + Math.cos(d2)) / 2; const l = Math.hypot(nx, ny) || 1, k = bevel / Math.max(.35, l); return [p[0] + nx / l * k, p[1] + ny / l * k]; });
    const t = []; for (const s of [1, -1]) { for (let i = 1; i < n - 1; i++) t.push([[...inn[0], s * th], [...inn[i], s * th], [...inn[i + 1], s * th]]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push([[...poly[i], s * th * .35], [...poly[j], s * th * .35], [...inn[j], s * th]], [[...poly[i], s * th * .35], [...inn[j], s * th], [...inn[i], s * th]]); } }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push([[...poly[i], th * .35], [...poly[i], -th * .35], [...poly[j], th * .35]], [[...poly[j], th * .35], [...poly[i], -th * .35], [...poly[j], -th * .35]]); }
    return flat(t);
  }

  function build() {
    scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(0, 1276, 720, 0, -3000, 3000); cam.position.z = 0; cam.updateMatrixWorld();
    // ---- A. stone body
    {
      const NS = 420, NT = 180, g = new THREE.BufferGeometry(), p = new Float32Array((NS + 1) * (NT + 1) * 3); let k = 0; const idx = new Uint32Array(NS * NT * 6); for (let i = 0; i <= NS; i++) for (let j = 0; j <= NT; j++) { p[k++] = i / NS; p[k++] = j / NT; p[k++] = 0; } k = 0;
      for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx[k++] = a; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1; idx[k++] = a + 1; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
      G.rU = { pr: { value: [...Array(24)].map(() => new THREE.Vector2()) }, xr: { value: new THREE.Vector2() }, roll: { value: 0 }, flint: { value: 0 }, diss: { value: 0 }, rug: { value: 1 }, defoc: { value: 0 }, lz: { value: 0 } };
      const vs = GLSL + /* glsl */`uniform vec2 pr[24],xr;uniform float roll,rug;varying vec3 vP,vN,vW,vQ;varying vec2 vU;varying float vS,vC;
       vec2 prof(float u){float k=clamp(u,0.,1.)*23.;float i=min(floor(k),22.);float t=k-i;int a=int(i);vec2 p0=pr[max(a-1,0)],p1=pr[a],p2=pr[a+1],p3=pr[min(a+2,23)];
        return .5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t);}
       vec3 Q(float s,float th,float hh2){float c=cos(th+roll),n=sin(th+roll);float R=1.1+1.5*min(hh2/230.,1.15);return vec3((s-.5)*8.2,c*R,n*R);}
       vec3 P(float u,float t){float s=.5-.5*cos(PI*u);vec2 q=prof(u);float th=t*2.*PI;float cy=(q.x+q.y)*.5,h=max((q.y-q.x)*.5,0.);float c=cos(th),n=sin(th);
        float pw=.86;float yy=sign(c)*pow(abs(c),pw),zz=sign(n)*pow(abs(n),.92);vec3 o=vec3(mix(xr.x,xr.y,s),720.-cy+h*yy,h*.92*zz);
        vec3 qq=Q(s,th,h);float l=(fbm3(qq*.62+3.,3)-.5)*2.;float l2=ridge3(qq*.95+9.,2)-.5;
        float k=smoothstep(0.,40.,h);float amp=(l*.30+l2*.12)*rug;vec3 dir=vec3(0.,c*.10,n);o+=dir*h*amp*k*(.25+.75*abs(n));
        o.x+=(vn3(qq*2.3)-.5)*6.*k*rug*abs(n);o.y+=c*((vn3(qq*5.)-.5)*5.+(vn3(qq*11.)-.5)*3.2)*k*rug;return o;}
       void main(){vec2 u=position.xy;vec3 a=P(u.x,u.y);float e=.0022;vec3 du=P(u.x+e,u.y)-P(u.x-e,u.y),dv=P(u.x,u.y+e*1.5)-P(u.x,u.y-e*1.5);vec3 n=cross(dv,du);vN=dot(n,n)>1e-9?normalize(n):vec3(u.x<.5?-1.:1.,0.,0.);
        vP=a;vW=a;vU=u;vC=cos(u.y*2.*PI);float s=.5-.5*cos(PI*u.x);vS=s;vec2 q=prof(u.x);vQ=Q(s,u.y*2.*PI,(q.y-q.x)*.5);gl_Position=projectionMatrix*viewMatrix*vec4(a,1.);}`;
      const fs = /* glsl */`varying vec3 vQ;varying float vS,vC;uniform float flint,diss,rug,lz;uniform vec2 xr;
       void main(){vec3 N=normalize(vN);if(N.z<0.)N=-N;if(diss>0.&&vn3(vec3(gl_FragCoord.xy*.035,1.))*.6+vn3(vec3(gl_FragCoord.xy*.2,4.))*.4<diss)discard;
        vec3 q=vQ;float big=fbm3(q*.9,4);float mid=fbm3(q*2.6+7.,5);float fine=fbm3(q*9.+1.,4);float gr=vn3(q*34.);float pits=voro3(q*3.4).x;float cr=1.-smoothstep(0.,.09,abs(gfbm3(q*1.25+4.,4)));
        float led=ridge3(q*vec3(1.6,2.4,2.0)+3.,4);float hM=fbm3(q*.9,2)*20.;float rk=smoothstep(.42,.98,rug+smoothstep(.2,.6,flint)+step(62.,f)*.5);float hR=hM*mix(.55,1.,rk)+(mid*5.+led*9.+fine*3.2)*mix(.22,1.,rk)+gr*.45-smoothstep(.34,.1,pits)*2.2-cr*1.2;
        vec3 vo=voro3(q*vec3(3.2,5.5,5.5)+gfbm3(q*2.,2)*.8);vec3 vo2=voro3(q*vec3(8.,14.,14.)+2.);float hF=(vo.y-vo.x)*2.2+(vo2.y-vo2.x)*.5+fine*.5+vo.z*1.6+big*14.;
        float edge=xr.x;float m=sat(smoothstep(-.30,.30,(flint*1.35-(1.-vS))-.12+(big-.5)*.7+(mid-.5)*.5));
        float H=mix(hR,hF,m);vec3 nb=bump(N,vW,H,mix(1.,.75,m));vec3 nm=bump(N,vW,hM,.95);
        vec3 L=normalize(vec3(.22,.88,.02+lz));float nl=dot(N,L)*.74+dot(nm,L)*.26+(dot(nb,L)-dot(nm,L))*.10;float cav=sat(.35+(H-mix(30.,9.,m))*.03);
        float dif=smoothstep(.02,.95,nl+.05);float term=smoothstep(mix(.20,.27,rk),mix(.34,.46,rk),nl+((mid-.5)*.20+(led-.5)*.30)*mix(.25,1.,rk));float gate=smoothstep(.02,.40,vC+(mid-.5)*.55+(big-.5)*.5+lz*1.1);dif=term*gate*(.40+.60*sat(nl))*(.55+.6*sat(dot(nb,L)));
        vec3 alb=mix(s8(150.,119.,102.),s8(196.,164.,146.),sat(mid*.8+led*.6-.35));alb=mix(alb,s8(112.,82.,66.),sat((big-.55)*2.2)*.6);alb*=.80+.36*fine;alb*=1.-(.40*smoothstep(.34,.08,pits)+.28*cr)*mix(.25,1.,rk);alb*=mix(1.10,1.,rk);alb*=mix(1.,.55,smoothstep(.15,.8,flint));
        vec3 sh=s8(52.,35.,31.)*(.70+.75*cav*(.45+.9*mid))*(.72+.5*fine);sh*=mix(.50,1.42,smoothstep(-.6,.75,nb.y*.55+nb.z*.35+(mid-.5)*1.1+(big-.5)*.6));sh+=s8(60.,44.,30.)*.35*sat(-nb.y)*sat(nb.z+.2);
        vec3 cR=mix(sh,alb*1.16,dif);cR+=s8(120.,108.,104.)*.10*pow(1.-sat(N.z),3.)*sat(N.y+.2);
        // flint / hammered iron
        vec3 alF=mix(s8(34.,28.,29.),s8(62.,55.,57.),sat(vo.z*.8+mid*.3));vec3 nf=normalize(nb+vec3(0.,vo.z-.5,vo2.z-.5)*.35);vec3 R=reflect(vec3(0,0,-1),nf);
        float sock=smoothstep(87.,94.,f)*smoothstep(.34,.22,vS);alF=mix(alF,s8(92.,83.,83.)*(.7+.6*fine),sock);vec3 cF=alF*(.16+.9*smoothstep(.0,.8,nf.y*.75+nf.z*.15)+sock*.10)+env(R,.35)*.030;float gl=pow(sat(dot(R,normalize(vec3(.1,.86,.5)))),14.);cF+=vec3(1.,.95,.92)*gl*(.10+.36*vo2.z)*smoothstep(.1,.6,N.y);
        cF+=vec3(.9,.86,.84)*pow(sat(vo2.z),6.)*.4*smoothstep(.45,.9,N.y);cF*=mix(.55,1.,smoothstep(-.5,.5,N.y));
        vec3 c=mix(cR,cF,m);gl_FragColor=vec4(c,1.);}`;
      G.rock = new THREE.Mesh(g, mk(fs, G.rU, { vs })); G.rock.frustumCulled = false; scene.add(G.rock);
    }
    // ---- B. blade (unit: Lh = 1, tip at origin, -x backwards)
    {
      const TR = { '1': [], '-1': [] };
      for (const s of [1, -1]) for (const z of [1, -1]) { // wing s, face z
        const T = [0, 0, 0], S = [-1, s * .245, .004 * z], R = [-1.235, s * .055, .010 * z], C = [-.86, s * .05, .020 * z], Rz = [-1.235, 0, .02 * z], S2 = [-.955, s * .222, .0085 * z], T2 = [-.10, s * .012, .006 * z], R2 = [-1.2, s * .07, .013 * z];
        const o = (a, b, c) => TR[s].push((s * z > 0) ? [a, c, b] : [a, b, c]);
        o(R2, S2, C); o(C, S2, T2); // faces with a crease
        o(R, S, R2); o(R2, S, S2); o(S, T, S2); o(S2, T, T2); // bevel bands
      }
      G.bU = { upw: { value: 0 }, flint: { value: 0 }, diss: { value: 0 }, cu: { value: 0 } };
      const fs = /* glsl */`uniform float flint,diss,cu,upw;void main(){${NSCALE}if(diss>0.&&vn3(vec3(gl_FragCoord.xy*.035,1.))*.6+vn3(vec3(gl_FragCoord.xy*.2,4.))*.4>1.-diss)discard;
        vec3 q=vP*vec3(30.,30.,30.);float sc=vn2(vec2(vP.x*9.,vP.y*160.))*.5+vn2(vec2(vP.x*30.,vP.y*420.))*.5;vec3 vo=voro3(q*vec3(1.,1.4,1.4));vec3 vo2=voro3(q*2.7+3.);
        float H=mix((sc-.5)*.035+fbm2(vP.xy*7.,3)*.5,(vo.y-vo.x)*3.0+(vo2.y-vo2.x)*1.0+vo.z*2.4,flint);vec3 n=bump(N,vW,H,mix(.55,1.0,flint));
        vec3 alb=mix(mix(vec3(.27,.265,.285),vec3(.50,.49,.51),smoothstep(118.,150.,f)),vec3(.17,.155,.16)*(.5+1.1*vo.z),flint);alb=mix(alb,vec3(.55,.27,.17),cu);alb*=.82+.32*fbm2(vP.xy*18.,4);
        vec3 R=reflect(vec3(0,0,-1),n);vec3 c=shade(n,alb,mix(.95,.25,flint),mix(.30,.42,flint),1.);float upf=max(smoothstep(-.05,.45,N.y),upw);c+=vec3(1.,.95,.92)*pow(sat(dot(R,normalize(vec3(.1,.85,.5)))),10.)*flint*(.15+.7*vo2.z)*upf;float fk=fbm2(vP.xy*vec2(46.,62.),4);c+=vec3(.74,.70,.68)*flint*upf*(.07+.62*smoothstep(.48,.80,fk)+.35*pow(vo2.z,5.));c*=mix(1.,.5,flint*(1.-upw)*smoothstep(2.,-14.,vW.y-355.));
        c=mix(vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.,.985,1.03),c,.35);gl_FragColor=vec4(c+nozzleGlow(vW,n)*alb,1.);}`;
      const bm = mk(fs, G.bU); G.blade = new THREE.Mesh(flat(TR['1']), bm); G.blade2 = new THREE.Mesh(flat(TR['-1']), bm); G.bladeG = new THREE.Group(); G.bladeG.add(G.blade, G.blade2);
      const sp = []; const a = [-1.30, .088], b = [-1.16, .082]; const ring = (x, r, z) => [[x, r, 0], [x, 0, z], [x, -r, 0], [x, 0, -z]]; const r0 = ring(-1.3, .07, .07), r1 = ring(-1.12, .074, .105), r2 = ring(-.93, .062, .128), tp = [-.012, 0, 0]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sp.push([r0[i], r0[j], r1[i]], [r1[i], r0[j], r1[j]], [r1[i], r1[j], r2[i]], [r2[i], r1[j], r2[j]], [r2[i], r2[j], tp]); }
      G.spine = new THREE.Mesh(flat(sp), G.blade.material); G.bladeG.add(G.spine); scene.add(G.bladeG);
    }
    // ---- C. ferrule (unit: length 1 from x=-1 (shaft) to 0, r=1)
    {
      const pts = bev([[-1, 1.0], [-.93, 1.03], [-.9, 1.0], [-.86, 1.025], [-.82, 1.0], [-.78, 1.025], [-.74, .99], [-.5, 1.0], [-.46, 1.04], [-.42, .99], [-.2, 1.0], [-.17, 1.12], [-.12, 1.17], [-.06, 1.12], [-.03, 1.0], [.35, .96], [.62, .90]], .008);
      const fs = /* glsl */`void main(){${NSCALE}float sc=vn2(vec2(vU.x*60.,vU.y*20.));vec3 n=bump(N,vW,fbm2(vec2(vU.x*14.,vU.y*30.),4)*.5+sc*.1,.6);float ao=.62+.38*smoothstep(.97,1.04,length(vP.yz));vec3 alb=vec3(.155,.15,.165)*(.75+.5*fbm2(vec2(vU.x*9.,vU.y*14.),4));vec3 fc=shade(n,alb,.9,.36,ao);gl_FragColor=vec4(mix(vec3(dot(fc,vec3(.3,.6,.1)))*vec3(1.,.985,1.03),fc,.4),1.);}`;
      G.fer = new THREE.Mesh(lathe(pts, 64), mk(fs, {})); scene.add(G.fer);
    }
    // ---- D. wooden shaft + splinters
    {
      const pts = []; for (let i = 0; i <= 60; i++) pts.push([i / 60, 1]); pts.unshift([0, .0], [0, .93]);
      G.wU = { cut: { value: 0 }, sc: { value: 1 }, cu: { value: 0 }, tail: { value: 0 } };
      const wood = /* glsl */`uniform float sc,cu,tail,cut;vec3 woodC(vec2 u,out float h){float g=fbm2(vec2(u.x*.010,u.y*26.),5),g2=vn2(vec2(u.x*.05,u.y*120.));float st=fbm2(vec2(u.x*.0035+3.,u.y*9.),3);h=g*1.4+g2*.8;vec3 c=mix(s8(118.,84.,62.),s8(176.,138.,110.),sat(g*1.5-.25));c=mix(c,s8(96.,66.,48.),sat((g2-.6)*2.)*.22);c*=.84+.28*st;return c;}`;
      const fs = wood + /* glsl */`void main(){${NSCALE}float h;vec3 alb=woodC(vec2(vW.x-f*0.,vU.y+.0),h);vec3 n=bump(N,vW,h,.22);alb=mix(alb,vec3(.50,.235,.145),cu);if(tail<1.&&cut>0.){float k=(vW.x-cut)/90.;if(k<1.&&vn2(vec2(vW.x*.012,vW.y*.55))*.75+vn2(vec2(vW.x*.05,vW.y*1.3))*.25>k)discard;}float cap=smoothstep(tail+26.,tail+22.,vW.x)*step(1.,tail);alb=mix(alb,alb*.62,cap);float bt=smoothstep(138.,152.,f)*(1.-cu);gl_FragColor=vec4(shade(n,alb*mix(.92,1.42,bt)*mix(vec3(1.),vec3(1.06,.98,.95),bt),cu*.9,mix(.62,.32,cu),1.)+alb*.035*bt,1.);}`;
      G.shaft = new THREE.Mesh(lathe(pts, 56), mk(fs, G.wU)); scene.add(G.shaft);
      const R = mulberry(7), NF = 130, SEG = 14, SIDE = 5, pos = [], at = [], idx = [];
      for (let k = 0; k < NF; k++) { const a = R() * 6.283, rr = Math.sqrt(R()) * .95, len = .35 + .65 * Math.pow(R(), .8), wd = .030 + .055 * R(), cv = (R() - .5) * .5, cz = (R() - .5) * .5, sd = R(); const b0 = pos.length / 3; for (let i = 0; i <= SEG; i++) for (let j = 0; j < SIDE; j++) { pos.push(i / SEG, j / SIDE * 6.2832, wd); at.push(Math.cos(a) * rr, Math.sin(a) * rr, len, sd, cv, cz); } for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDE; j++) { const p = b0 + i * SIDE + j, q = b0 + i * SIDE + (j + 1) % SIDE; idx.push(p, p + SIDE, q, q, p + SIDE, q + SIDE); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const ib = new THREE.InterleavedBuffer(new Float32Array(at), 6); g.setAttribute('a0', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('a1', new THREE.InterleavedBufferAttribute(ib, 2, 4)); g.setIndex(idx);
      G.fU = { xl: { value: 0 }, xr: { value: 0 }, rad: { value: 20 }, ay: { value: 363 }, spread: { value: 1 }, ...{ sc: { value: 1 }, cu: { value: 0 }, tail: { value: 0 }, cut: { value: 0 }, few: { value: 1 } } };
      const vs = /* glsl */`attribute vec4 a0;attribute vec2 a1;uniform float xl,xr,rad,ay,spread;varying vec3 vP,vN,vW;varying vec2 vU;uniform float few;void main(){float t=position.x;if(a0.w>few){gl_Position=vec4(9.,9.,9.,1.);return;}float L=(xr-xl)*a0.z;float x=xr+26.-t*(L+26.);float tp=1.-smoothstep(.35,1.,t);float w=position.z*rad*(.16+.84*tp)*1.25;vec2 c=a0.xy*rad*(1.+spread*.28*t*t)+a1*rad*spread*t*t*.9;float a=position.y;vec3 n=vec3(0.,cos(a),sin(a));vec3 p=vec3(x,720.-ay+c.x+n.y*w,c.y+n.z*w);vP=vec3(a0.w,t,0.);vN=n;vW=p;vU=vec2(t,a0.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
      const ffs = wood + /* glsl */`void main(){vec3 N=normalize(vN);float h;vec3 alb=woodC(vec2(vW.x*2.+vP.x*900.,vP.x*7.),h);alb=mix(alb,s8(128.,80.,62.),.45)*(.55+.6*vP.x);vec3 bun=normalize(N+vec3(0.,sat((vW.y-(720.-363.))/30.),0.)*.6);gl_FragColor=vec4(shade(bun,alb*.85,0.,.7,mix(1.,.8,vP.x)),1.);}`;
      G.fib = new THREE.Mesh(g, mk(ffs, G.fU, { vs })); G.fib.frustumCulled = false; scene.add(G.fib);
    }
    // ---- E. fletching: 3 vanes, unit plate u∈[0,1] (0 rear, 1 front), v∈[0,1]
    {
      const g = new THREE.PlaneGeometry(1, 1, 60, 16); g.translate(.5, .5, 0); G.vU = { dim: { value: new THREE.Vector3(400, 75, 15) }, pale: { value: new THREE.Vector2() }, ay: { value: 360 } };
      const vs = /* glsl */`uniform vec3 dim;varying vec3 vP,vN,vW;varying vec2 vU;void main(){vU=uv;float sw=-.16*dim.x*uv.y*(1.-uv.x)*1.;vec3 p=vec3(uv.x*dim.x-uv.y*dim.y*.55*(1.-uv.x),dim.z*.8+uv.y*dim.y,sin(uv.y*2.2)*dim.y*.07);vP=p;vN=normalize(mat3(modelMatrix)*vec3(0.,.12,1.));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
      const fs = /* glsl */`uniform vec3 dim;uniform vec2 pale;uniform float ay;void main(){float x=vU.x*dim.x,y=vU.y*dim.y;float u=vU.x;
        float bx=x-y*1.05;                                   // barb coordinate (slanted)
        float env0=pow(sat((1.-u)*1.35),.42)*(.86+.14*smoothstep(.0,.55,u));env0*=smoothstep(1.02,.93,u);float rag=fbm2(vec2(bx*.085,3.),4);float split=smoothstep(.16,.0,abs(fract(bx/47.+.17*vn2(vec2(floor(bx/47.),1.)))-.5)*2.-0.)*step(.55,h21(vec2(floor(bx/47.),5.)));
        float lim=env0*(.90+.12*rag)-split*.22*smoothstep(.45,1.,vU.y);if(vU.y>lim)discard;
        vec3 N=normalize(vN);if(N.z<0.)N=-N;float barb=vn2(vec2(bx*.85,y*.02));float barb2=vn2(vec2(bx*2.7,y*.05));
        float band=smoothstep(.36,.60,vn2(vec2(bx*.040,y*.02+2.))+.30*(barb-.5));
        vec3 dk=mix(s8(48.,34.,30.),s8(96.,74.,64.),band*.75);dk=mix(dk,s8(150.,124.,108.),smoothstep(.72,.9,vn2(vec2(bx*.06+7.,1.)))*.7);vec3 pl=mix(s8(206.,180.,170.),s8(250.,234.,226.),band);
        float up=mix(pale.y,pale.x,step(ay,vW.y))*(.75+.25*barb);vec3 alb=mix(dk,pl,up);alb*=.74+.30*barb+.14*barb2;alb*=.82+.18*smoothstep(0.,.14,vU.y);
        float quill=smoothstep(5.,1.5,y);alb=mix(alb,s8(196.,172.,150.),quill*.7);
        vec3 c=alb*(mix(eBot,eTop,smoothstep(-.6,.6,N.y))*1.0+eKey*.25);c+=alb*eHor*.22*(1.-up);gl_FragColor=vec4(c*mix(1.0,1.75,up),1.);}`;
      const m = mk(fs, G.vU, { vs }); G.vanes = [0, 1, 2, 3].map(k => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; const h = new THREE.Group(); h.add(o); scene.add(h); return h; });
    }
    // ---- F. bullet / shell lathe in knot space (v 0..6) with two radius profiles
    {
      //            v,   rBullet, rShell, zone
      const S = [[0, 0, 0], [0, .90, .86], [.06, .95, .93], [.22, .955, .94], [.28, .92, .9], [.31, .87, .84], [.40, .86, .83], [.45, .84, .9], [.50, .93, .955], [.60, .95, .965], [.68, .90, .93], [.72, .88, .85], [.78, .87, .84], [.82, .84, .9], [.86, .93, .955], [.93, .955, .965], [.97, .93, .93], [.985, .88, .86], [1, .965, .96], [1.08, .985, .985], [1.5, .99, .99], [1.96, .99, .992], [2.0, .99, .992], [2.03, .995, 1.012], [2.14, .995, 1.014], [2.2, .99, 1.0], [2.3, .99, 1.0], [2.36, .995, 1.014], [2.64, .995, 1.014], [2.7, .99, 1.0], [2.8, .99, 1.0], [2.86, .995, 1.014], [2.97, .995, 1.012], [3.0, .99, .994], [3.2, 1.0, 1.0], [3.5, 1.0, 1.0], [3.7, 1.0, .995], [3.8, 1.0, .985], [3.9, .998, .962], [3.97, 1.0, .94], [3.99, 1.0, .925], [4.0, .992, .90], [4.06, .975, .886], [4.2, .918, .83], [4.4, .815, .73], [4.6, .71, .60], [4.8, .60, .45], [4.94, .52, .34], [4.975, .50, .312], [5.0, .485, .298], [5.03, .472, .288], [5.2, .385, .232], [5.4, .285, .172], [5.6, .188, .115], [5.8, .094, .062], [5.93, .036, .026], [6, 0.004, .003]];
      const seg = 128, n = S.length, pos = [], a = [], idx = []; for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { pos.push(S[i][0], j / seg * Math.PI * 2, 0); const p = S[Math.max(0, i - 1)], q = S[Math.min(n - 1, i + 1)]; a.push(S[i][1], S[i][2], p[0], p[1], p[2], q[0], q[1], q[2]); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = i * (seg + 1) + j, l = k + seg + 1; idx.push(k, l, k + 1, l, l + 1, k + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const ib = new THREE.InterleavedBuffer(new Float32Array(a), 8); g.setAttribute('a0', new THREE.InterleavedBufferAttribute(ib, 2, 0)); g.setAttribute('a1', new THREE.InterleavedBufferAttribute(ib, 3, 2)); g.setAttribute('a2', new THREE.InterleavedBufferAttribute(ib, 3, 5)); g.setIndex(idx);
      G.sU = { kn: { value: new Float32Array(7) }, hh: { value: 60 }, m: { value: 0 }, paint: { value: 0 }, holes: { value: 0 }, holesN: { value: 0 }, bandOn: { value: 0 }, wipe: { value: 0 }, grey: { value: 0 }, flat: { value: 0 }, skin: { value: 0 } };
      const vs = /* glsl */`attribute vec2 a0;attribute vec3 a1,a2;uniform float kn[7],hh,m,skin;varying vec3 vP,vN,vW;varying vec2 vU;varying float vV,vR;float X(float v){int i=int(min(floor(v),5.));return mix(kn[i],kn[i+1],v-float(i));}
       void main(){float r=mix(a0.x,a0.y,m)*hh;float x=X(position.x);if(skin>0.&&position.x>2.95&&position.x<4.02){float w=smoothstep(2.95,3.12,position.x);r*=1.+skin*w*(.05+.10*smoothstep(3.1,3.8,position.x));}float x1=X(a1.x),x2=X(a2.x);float r1=mix(a1.y,a1.z,m)*hh,r2=mix(a2.y,a2.z,m)*hh;vec2 t=vec2(x2-x1,r2-r1);t/=max(length(t),1e-4);float c=cos(position.y),s=sin(position.y);vec3 n=vec3(-t.y,t.x*c,t.x*s);vN=normalize(mat3(modelMatrix)*n);vec3 p=vec3(x,r*c,r*s);vP=p;vU=vec2(x,position.y/6.2831853);vV=position.x;vR=r/hh;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
      const fs = /* glsl */`varying float vV,vR;uniform float kn[7],hh,m,paint,holes,holesN,bandOn,wipe,skin;
       void main(){vec3 N=normalize(vN);if(N.z<0.)N=-N;float x=vP.x,an=vU.y;float y=vP.y/hh;
        if(wipe<1.){float e=(x-kn[0])/(kn[6]-kn[0]);float w=vn3(vec3(x*.03,an*9.,2.))*.5+vn3(vec3(x*.14,an*40.,5.))*.5;if(w>wipe*1.15)discard;}
        float brush=vn2(vec2(x*.9,an*3.))*.5+vn2(vec2(x*2.6,an*9.))*.5;float wear=fbm2(vec2(x*.011,an*7.),5);float spk=fbm2(vec2(x*.06,an*34.),3);
        vec3 cu=mix(s8(188.,136.,120.),s8(216.,166.,150.),wear);vec3 brass=mix(s8(176.,124.,82.),s8(214.,166.,116.),wear);vec3 steel=vec3(.60,.64,.66);vec3 ol=mix(vec3(.30,.222,.100),vec3(.385,.288,.138),wear*.8+spk*.2);
        vec3 alb=cu;float metal=1.,rough=.30+.12*wear;float ao=1.;
        float v=vV;
        if(v<1.){vec3 rc=mix(cu,brass*.85,.35+.5*m);rc=mix(rc*mix(1.,.42,m),vec3(.06,.055,.05),smoothstep(.93,.86,vR)*.62);alb=rc;ao=mix(.42,1.,smoothstep(.84,.94,vR));rough=.26;}
        else if(v<4.){float pw=smoothstep(0.,.12,paint*1.3-.15-(wear-.5)*.5-abs(v-3.1)*.06);float inBand=step(2.,v)*step(v,3.);
          vec3 body=mix(cu,ol,pw);float mt=mix(1.,0.,pw);rough=mix(rough,.27+.06*wear,pw);
          body*=1.-pw*.10*smoothstep(.55,.9,wear);{float cn=(smoothstep(4.5,2.,abs(x-kn[4]+3.))+smoothstep(4.,1.8,abs(x-kn[2]))+smoothstep(4.,1.8,abs(x-kn[3]))*.8)*(1.-pw)*step(1.5,hh/20.);body=mix(body,min(body*1.75+.05,vec3(1.)),sat(cn)*.8);ao*=1.-.4*(1.-pw)*(smoothstep(3.,1.,abs(x-kn[4]+9.))+smoothstep(3.,1.,abs(x-kn[2]+7.)));}
          // chips and seams
          float seam=smoothstep(2.2,.6,abs(x-mix(kn[3],kn[4],.80)));ao*=1.-.35*seam*m;float sm2=smoothstep(2.,.6,abs(x-mix(kn[2],kn[4],.36)));body=mix(body,body*1.35,sm2*.5*step(.5,bandOn)*(1.-pw));
          float gr=exp(-abs(x-kn[1])*.16)*.45*m;ao*=1.-gr;
          alb=body;metal=mt;
          if(inBand>.5&&bandOn>0.){alb=mix(body,mix(brass,cu,.25),bandOn);metal=mix(mt,1.,bandOn);rough=mix(rough,.24,bandOn);float t=v-2.;
            float hx=fract(an*26.)-.5;float hd=length(vec2(hx*hh*.242,(t-.5)*(kn[3]-kn[2])))-.0;float hole=smoothstep(5.4,3.8,hd)*holes;alb*=1.-.9*hole;metal*=1.-hole*.6;}
        }else if(v<5.){alb=cu*mix(1.,.97,0.);rough=.27+.1*wear;float ring=smoothstep(6.,3.,abs(x-(kn[4]+12.)));ao*=1.-.16*smoothstep(1.8,.4,abs(x-(kn[4]+26.)))*m;
          float hx=fract(an*18.+.5)-.5;float hd=length(vec2(hx*hh*.30,(x-(kn[4]+15.))*.9));float hole=smoothstep(5.,3.4,hd)*holesN;alb*=1.-.88*hole;metal*=1.-.5*hole;ao*=1.-.55*smoothstep(2.6,.2,x-kn[4])*m;}
        else{alb=steel;rough=.20;ao*=1.-.5*smoothstep(3.,.4,abs(x-kn[5]));}
        float H=brush*.35+(wear-.5)*1.1+spk*.25*(1.-metal);vec3 n=bump(N,vW,H,.42);
        // re-skin panels (missile -> jet)
        if(skin>0.&&v<4.02){vec2 pq=vec2(x/118.+.35*vn2(vec2(x*.013,an*5.)),an*5.+.4*vn2(vec2(x*.02,an*3.)));pq.x+=h11(floor(pq.y)+3.)*1.3;vec2 ci=floor(pq);float on=smoothstep(.0,.12,skin*1.6-h21(ci)-.35*sat((kn[4]-x)/620.));vec2 q=abs(fract(pq)-.5);float gap=smoothstep(.43,.49,max(q.x,q.y));vec3 pc=mix(vec3(.10,.082,.052),vec3(.26,.215,.14),h21(ci+3.));pc=mix(pc,alb*.55,.45)*(.75+.5*wear);alb=mix(alb,pc*(1.-.34*gap),on);n=normalize(n+on*vec3(h21(ci+5.)-.5,(h21(ci+9.)-.5),0.)*.16);rough=mix(rough,.5,on);}
        vec3 c=shade(n,alb,metal,rough,ao*finShade(vP,hh));
        gl_FragColor=vec4(c+nozzleGlow(vW,n)*alb*1.6,1.);}`;
      G.shell = new THREE.Mesh(g, mk(fs, G.sU, { vs })); G.shell.frustumCulled = false; G.ms = new THREE.Group(); G.ms.add(G.shell); scene.add(G.ms);
    }
    // ---- G. missile tail, fins, nozzle (local px, x from nozzle exit = 0; y up; axis y=0)
    {
      G.tU = { sx: { value: 1 }, ox: { value: 0 }, dark: { value: 0 }, hh: { value: 70 }, side: { value: 0 }, heat: { value: 0 }, lit: { value: 0 } };
      const sh = /* glsl */`uniform float hh,heat,lit,dark,sx,ox;`;
      const tailFs = sh + /* glsl */`void main(){${NSCALE}float x=vP.x,an=vU.y;float wear=fbm2(vec2(x*.02,an*9.),5);vec3 ol=mix(vec3(.27,.20,.09),vec3(.38,.285,.13),wear)*(1.-.82*dark);float noz=step(x,98.);vec3 alb=mix(ol,vec3(.06,.062,.07),noz);float metal=noz*.7,rough=mix(.42,.36,noz);float ao=1.;
        float pl=smoothstep(1.6,.5,abs(x-120.))+smoothstep(1.6,.5,abs(x-212.))+.7*smoothstep(1.4,.4,abs(x-300.));ao*=1.-.5*sat(pl);float pet=abs(fract(an*16.)-.5);if(noz>.5){ao*=mix(.22,1.,smoothstep(.02,.12,pet));ao*=1.+.9*smoothstep(.40,.47,pet)*smoothstep(95.,60.,x);ao*=1.-.35*smoothstep(4.,1.,abs(x-60.))*step(.2,pet);alb=mix(alb,vec3(.10,.105,.125),.6);}
        float riv=smoothstep(2.6,1.6,length(vec2((fract(an*30.)-.5)*hh*.2,x-128.)))+smoothstep(2.6,1.6,length(vec2((fract(an*30.)-.5)*hh*.2,x-204.)));alb*=1.-.35*sat(riv);
        vec3 n=bump(N,vW,wear*1.2+vn2(vec2(x*.4,an*60.))*.3,.5);vec3 c=shade(n,alb,metal,rough,ao*finShade(vec3(vP.x*sx+ox,vP.y*hh,0.),hh));float hot=heat*noz;c+=vec3(1.4,.34,.12)*hot*(.16+.9*smoothstep(.12,.04,pet)*smoothstep(98.,20.,x)+.5*smoothstep(30.,0.,x));
        gl_FragColor=vec4(c+nozzleGlow(vW,n)*(alb*1.4+.03),1.);}`;
      const tp = bev([[0, .0], [0, .80], [4, .9], [48, .93], [52, .88], [56, .95], [96, .98], [99, .9], [103, .97], [118, .985], [122, .94], [126, .99], [210, .995], [214, .95], [218, .995], [420, 1.0]].map(p => [p[0], p[1]]), .6);
      // x absolute px, r unit: split scale by using group scale on y,z
      G.tail = new THREE.Mesh(lathe(tp, 96), mk(tailFs, G.tU)); G.tailG = new THREE.Group(); G.tailG.add(G.tail); G.ms.add(G.tailG);
      const finFs = sh + /* glsl */`uniform float side;void main(){${NSCALE}float wear=fbm2(vP.xy*.02+side*7.,5);vec3 ol=mix(vec3(.20,.16,.085),vec3(.32,.25,.13),wear);ol=mix(ol,vec3(.25,.205,.055)*(.8+.5*wear),lit*.9);vec3 n=bump(N,vW,wear*.5,.35);float ao=.75+.25*wear;float bevl=smoothstep(.05,.3,length(N.xy));vec3 c=shade(n,ol,0.,.42,ao)*mix(mix(.10,1.25,lit),1.0,bevl*(1.-lit));c+=vec3(.10,.095,.09)*bevl*(1.-lit)*smoothstep(.1,.6,N.y);c+=ol*lit*.10*smoothstep(.8,1.,N.z);gl_FragColor=vec4(c+nozzleGlow(vW,n)*ol*2.2,1.);}`;
      const fin = (poly, th, lit, tilt, z) => { const u = { ...G.tU, lit: { value: lit }, side: { value: z * .1 } }; const m = new THREE.Mesh(plate(poly, th, 5), mk(finFs, u)); const p = new THREE.Group(); m.rotation.x = tilt; m.position.z = z; p.add(m); G.ms.add(p); return p; };
      // polygons CCW, base on y=0 at body surface; coordinates px relative to (nozzle x, body top/bottom)
      G.fA1 = fin([[72, -10], [236, -10], [116, 76], [2, 76]], 5, 0, -.10, -20); G.fB1 = fin([[0, -8], [262, -8], [134, 62], [12, 62]], 5, 0, -.10, -18);
      G.fA2 = fin([[14, 12], [2, -54], [112, -54], [226, 12]], 4, 1, -.62, 46); G.fB2 = fin([[4, 10], [20, -44], [132, -44], [214, 10]], 4, 1, -.62, 48);
      G.fA3 = fin([[40, 0], [62, -96], [150, -96], [236, 0]], 4, 0, .1, -40); G.fB3 = fin([[34, 0], [66, -62], [160, -62], [250, 0]], 4, 0, .1, -40);
      const box = new THREE.BoxGeometry(1, 1, 1); G.blk = [0, 1].map(() => { const m = new THREE.Mesh(box, mk(finFs, { ...G.tU, lit: { value: 0 }, side: { value: 0 } })); G.ms.add(m); return m; });
      G.clamp = new THREE.Mesh(lathe(bev([[0, 1.0], [2, 1.045], [38, 1.05], [40, 1.0]], .5), 80), mk(tailFs.replace('float noz=step(x,98.);', 'float noz=0.;').replace('smoothstep(1.6,.5,abs(x-120.))', '(smoothstep(3.,.8,abs(x-2.))+smoothstep(3.,.8,abs(x-38.)))*1.7'), G.tU)); G.ms.add(G.clamp);
    }
    // ---- I. exhaust / ignition flash (additive)
    glow = new FSQ(/* glsl */`uniform vec4 n;uniform float an,p,r,f,md;void main(){vec2 q=vec2(vUv.x*1276.,vUv.y*720.)-n.xy;q=rot(an)*q;float d=length(q);float w=n.z;
      float back=-q.x;float tb=sat(back/900.);float yy=abs(q.y)/w;float inB=smoothstep(-26.,10.,back);
      float st=vn2(vec2(q.x*.004-f*1.7,q.y*.06))*.5+vn2(vec2(q.x*.011-f*3.1,q.y*.11+9.))*.5;
      float core=smoothstep(1.22,.22,yy*(1.+.10*tb)+(st-.5)*.22)*inB;float lines=.72+.28*smoothstep(.25,.0,abs(yy-.66))-.10*smoothstep(.3,.0,yy);
      vec3 c=vec3(1.22,1.02,.98)*core*lines*p*1.0;
      c+=vec3(1.,.62,.55)*exp(-yy*yy*.75)*inB*.55*p;c+=vec3(.92,.45,.36)*exp(-max(abs(q.y)-w*.4,0.)/60.)*smoothstep(-110.,90.,back)*.20*p;
      c+=vec3(1.1,.55,.42)*exp(-d*d/(80.*80.))*p*.17;c+=vec3(.75,.30,.22)*exp(-d/150.)*p*.20;
      c+=r*(vec3(1.35,.86,.70)*exp(-dot(q*vec2(1.,.8),q*vec2(1.,.8))/(52.*52.))*.7+vec3(1.0,.33,.13)*exp(-d/230.)*.62);if(md<.5){c=vec3(.92,.45,.36)*exp(-max(abs(q.y)-w*.4,0.)/95.)*smoothstep(-210.,90.,back)*.36*p+r*(vec3(1.0,.40,.24)*exp(-d/190.)*.60+vec3(.62,.25,.18)*exp(-d/600.)*.15);}outColor=vec4(c,1.);}`,
      { md: { value: 1 }, n: { value: new THREE.Vector4() }, an: { value: 0 }, p: { value: 0 }, r: { value: 0 }, f: { value: 0 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  }
  const rockAt = f => { let i = 0; while (i < ROCK.length - 2 && f > ROCK[i + 1][0]) i++; const a = ROCK[i], b = ROCK[i + 1], t = clamp((f - a[0]) / (b[0] - a[0]), -.6, 1); return { x0: lerp(a[1], b[1], t), x1: lerp(a[2], b[2], t), k: j => [lerp(a[3][j], b[3][j], t), lerp(a[4][j], b[4][j], t)] }; };
  const envT = K([[25, [.66, .60, .56, .62, .56, .51, .095, .066, .046, .10, .09, .085]], [120, [.60, .56, .54, .55, .51, .49, .085, .062, .048, .14, .13, .125]], [150, [.34, .315, .31, .36, .33, .32, .030, .024, .024, .22, .20, .19]], [230, [.27, .25, .245, .30, .275, .27, .020, .016, .017, .30, .27, .255]], [300, [.27, .25, .245, .30, .275, .27, .020, .016, .017, .34, .31, .29]], [380, [.27, .25, .245, .30, .275, .27, .022, .019, .021, .30, .27, .255]], [442, [.24, .225, .225, .27, .25, .25, .030, .026, .028, .26, .235, .225]]]);

  function update(f) {
    const e = envT(f); E.eTop.value.fromArray(e, 0); E.eHor.value.fromArray(e, 3); E.eBot.value.fromArray(e, 6); E.eKey.value.fromArray(e, 9); E.f.value = f; E.sunC.value.setScalar(f < 140 ? .25 : .06); E.nozP.value.w = 0;
    // stone
    const rOn = f < 101.5; G.rock.visible = rOn;
    if (rOn) { const r = rockAt(f); for (let j = 0; j < 24; j++) { const q = r.k(j); G.rU.pr.value[j].set(q[0], q[1]); } G.rU.xr.value.set(r.x0, r.x1); G.rU.roll.value = .9 - (f - 30) * .0095; G.rU.flint.value = flintK(f); G.rU.rug.value = lerp(.35, 1, ss(30, 42, f)) * lerp(1, .5, ss(62, 86, f)); G.rU.diss.value = ss(95, 101, f); G.rU.lz.value = lerp(lerp(.30, -.04, ss(32, 43, f)), .34, ss(62, 73, f)); }
    // spear / arrow
    const bOn = f > 82.5 && f < 219.2, L = Lh(f), tx = tipX(f), ay = 720 - tipY(f);
    G.bladeG.visible = bOn; if (bOn) { G.bladeG.position.set(tx, ay, 0); const hb = hbK(f) / .245; const gU = ss(82.5, 86.5, f), gL = ss(85, 92, f); G.bladeG.scale.set(L, L, L); G.bladeG.rotation.x = ang(f); G.blade2.scale.set(1, hb * lerp(.1, 1.12, gU), 1); G.blade.scale.set(1, hb * lerp(.12, 1, gL), 1); G.spine.visible = f > 95; G.bU.flint.value = 1 - ss(96, 105, f); G.bU.upw.value = ss(90, 86.5, f); G.bU.cu.value = ss(212, 221, f); G.bU.diss.value = ss(215.2, 219, f); }
    const ferOn = f > 95 && f < 218.6; G.fer.visible = ferOn; const rs = rsK(f), rf = rfK(f), fx = tx - 1.42 * L; if (ferOn) { const len = .34 * L; G.fer.position.set(fx + .13 * len, ay, 0); G.fer.scale.set(len, rf, rf); G.fer.rotation.x = ang(f); }
    const x0 = f < 121 ? -700 : x0K(f), fl = fx - .30 * L; const shOn = f > 97 && f < 221; G.shaft.visible = shOn; if (shOn) { const a = f < 121 ? Math.max(-20, fibR(f)) : Math.max(x0, -30); G.shaft.position.set(a, ay, 0); G.shaft.scale.set(Math.max(1, fl - a), rs, rs); G.shaft.rotation.x = ang(f); G.wU.cu.value = ss(210, 217, f); G.wU.tail.value = f > 158 ? x0 : 0; G.wU.cut.value = f < 121 ? a : 0; }
    const fiOn = f > 83 && f < 121; G.fib.visible = fiOn; if (fiOn) { G.fU.xl.value = fibL(f); G.fU.xr.value = Math.max(-10, fibR(f)) + 74; if (f < 97) G.fU.xr.value = rockAt(f).x0 + 10; G.fU.rad.value = f < 97 ? lerp(30, 40, ss(86, 94, f)) : rs; G.fU.spread.value = lerp(1.15, .35, ss(92, 106, f)); G.fU.few.value = lerp(.26, 1, ss(88, 103, f)); G.fU.ay.value = tipY(f) + (f < 97 ? 2 : 0); }
    const h = featH(f), vOn = f > 117.5 && h > 1 && f < 221; { const win = (L, e = 1.4) => L.reduce((m, [a, b]) => Math.max(m, ss(a - e, a, f) * ss(b + e, b, f)), 0); G.vU.pale.value.set(win([[152, 156.2], [164.5, 170], [179.5, 184.5], [195, 198]]), win([[137, 146], [155, 160.5], [167.5, 172], [182.5, 188], [197, 200]])); G.vU.ay.value = ay; }
    for (let k = 0; k < 4; k++) { const g = G.vanes[k]; g.visible = vOn; if (!vOn) continue; const rear = (f < 161 ? x0K(f) : x0) + 45 * (f > 200 ? lerp(1, .5, ss(200, 216, f)) : 1); g.position.set(rear, ay, 0); const va = ang(f) + k * Math.PI / 2; g.rotation.x = va; { const uz = Math.sin(va); g.scale.set(1, 1 - .93 * ss(.30, .80, uz), 1); } G.vU.dim.value.set(featF(f) - rear, h, rs); }
    // bullet -> shell -> missile
    const sOn = f > 215; G.ms.visible = sOn;
    if (sOn) {
      const kn = knots(f); G.sU.kn.value.set(kn); const H = hh(f); G.sU.hh.value = H; G.sU.m.value = ss(288, 304, f); G.sU.paint.value = ss(284, 299, f); G.sU.holes.value = ss(322, 334, f); G.sU.holesN.value = ss(286, 294, f); G.sU.bandOn.value = ss(283, 291, f); G.sU.wipe.value = f > 231 ? 1.2 : ss(214.8, 218.8, f); G.sU.skin.value = ss(410, 438, f);
      // pivot about nose tip
      const a = pitch(f); const tipx = f < 400 ? kn[6] : lerp(kn[6], tipXX(f), ss(400, 406, f)), tipy = f < 396 ? shY(f) : lerp(shY(f), tipYY(f), ss(396, 406, f));
      G.ms.rotation.z = a; const c = Math.cos(a), s = Math.sin(a); G.ms.position.set(tipx - c * kn[6], 720 - tipy - s * kn[6], 0);
      const nx = nozX(f), tOn = f > 327.5; G.tailG.visible = tOn; G.tU.hh.value = H; G.tU.dark.value = ss(357, 349, f); G.tU.heat.value = flame(f) > .01 ? clamp(flame(f), 0, 1) * .8 : 0;
      if (tOn) { const grow = ss(329, 342, f); G.tailG.position.set(nx, 0, 0); G.tailG.scale.set(Math.max(.2, (kn[2] + 2 - nx) / 420 * 1.0), H * lerp(.5, 1.0, grow), H * lerp(.5, 1.0, grow)); if (f < 343) G.tailG.scale.x = (Math.min(kn[0] + 20, 420) - nx) / 420 * lerp(.6, 1.0, grow); G.tail.scale.x = 1; G.tU.sx.value = G.tailG.scale.x; G.tU.ox.value = nx; }
      const A = finA(f), B = finB(f); E.fsh.value.set(nx + 72, nx + 236, kn[2] - 4, kn[2] + 258); E.fsA.value = ss(340, 352, f) * ss(430, 420, f); const set = (g, x, y, sc, on) => { g.visible = on && Math.abs(sc) > .02; g.position.set(x, y, 0); g.scale.set(1, sc, 1); };
      const fx1 = nx + 0, fx2 = kn[2] - 4; const on1 = f > 335.6, on2 = f > 350.5;
      set(G.fA1, fx1, H, A, on1); set(G.fB1, fx2 - 4, H, B, on2 && f < 441);
      const lowL = ss(356, 361, f); G.fA1.children[0].material.uniforms.lit.value = .55 * ss(346, 350, f) * ss(361, 357, f); G.fA2.children[0].material.uniforms.lit.value = ss(358.5, 362, f); set(G.fA2, fx1 - 20 * ss(361, 354, f), lerp(26, -H + 4, ss(351, 361, f)), A * lerp(.95, 1, lowL), f > 342); G.fA2.position.z = 64 * ss(361, 353, f); set(G.fB2, fx2, -H + 2, B * lerp(.2, 1, ss(360, 366, f)), f > 360 && f < 441);
      const dk = lerp(1, lerp(.0, 1, ss(394, 404, f)), ss(360, 366, f)); set(G.fA3, fx1, -H + 6, (f < 366 ? A * .95 : 1) * Math.max(dk, .001), on1 && dk > .03); set(G.fB3, fx2, -H + 6, (f < 366 ? B : 1) * Math.max(dk, .001) * (f > 428 ? 1 : 1), on2 && dk > .03 && f < 446);
      const cOn = f > 356; G.clamp.visible = cOn && f < 430; if (cOn) { const cx = kn[3] + lerp(300, 246, ss(356, 366, f)); G.clamp.position.set(cx, 0, 0); const w = lerp(1.0, .55, ss(370, 378, f)); G.clamp.scale.set(w, H * .985, H * .985); }
      const b0 = ss(352.5, 357, f), b1 = ss(357, 364, f); G.blk[0].visible = f > 352.5 && f < 366; G.blk[0].position.set(lerp(560, kn[3] + 268, b0), H + lerp(34, lerp(26, 3, b1), b0), 20); G.blk[0].position.y = H + lerp(30, lerp(20, 3, b1), b0); G.blk[0].scale.set(48, lerp(45, 12, b1), 20);
      G.blk[1].visible = f > 356 && f < 372; G.blk[1].position.set(kn[3] + 268, -H - lerp(40, 5, ss(358, 367, f)), 20); G.blk[1].scale.set(60, 12, 20);
      const P = G.ms.localToWorld ? (G.ms.updateMatrixWorld(true), G.ms.localToWorld(V3(nx, 0, 0))) : V3(); const fl2 = flame(f); E.nozP.value.set(P.x, P.y, 30, Math.min(fl2, 1.2) * 1.5); glow.u.n.value.set(P.x, P.y, 56, 0); glow.u.an.value = a; glow.u.p.value = (ss(388.3, 388.7, f) * .12 + .88 * ss(388.7, 389.7, f)) * lerp(1, .78, ss(392, 402, f)) * (f > 441 ? ss(446, 441, f) : 1); glow.u.r.value = Math.max(0, f < 389.7 ? ss(388.7, 389.7, f) * 1.0 : lerp(1.0, 0, ss(390.2, 395.2, f))); glow.u.f.value = f;
    }
  }
  return {
    name: 'proj', order: 20, from: 25.3, to: 442, build,
    render(f, out) { const r = ctx.renderer; update(f); r.setRenderTarget(out); r.clear(false, true, false); if (f > 385) { glow.u.md.value = 0; glow.render(r, out); } r.render(scene, cam); if (f > 385) { glow.u.md.value = 1; glow.render(r, out); } },
    post(f) { return f > 384 ? { bloom: .07, th: 1.0, bk: .8 } : null; },
    warm() { build; }
  };
}
