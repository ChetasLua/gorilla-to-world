// Climb: storm cloud -> bright cloud -> stratosphere -> black space (film coordinates 426–556).
export default function (ctx) {
  const { track, ss, FSQ, makeRT } = ctx;
  const C = track([[426, [140, 135, 140, 170, 162, 158, 104, 98, 100, 84, 80, 84]], [436, [148, 143, 150, 182, 176, 178, 106, 98, 98, 66, 68, 73]], [446, [145, 143, 154, 160, 155, 160, 140, 130, 128, 104, 95, 95]], [456, [145, 152, 168, 140, 144, 150, 138, 136, 144, 113, 109, 114]], [462, [136, 144, 160, 150, 150, 160, 138, 137, 146, 140, 138, 148]], [466, [132, 139, 155, 180, 179, 194, 142, 142, 152, 173, 172, 188]], [471, [154, 158, 174, 176, 174, 189, 168, 167, 180, 178, 177, 192]], [476, [175, 178, 193, 158, 157, 172, 185, 183, 196, 181, 180, 194]], [481, [140, 146, 162, 118, 126, 143, 146, 148, 162, 136, 142, 158]], [486, [96, 105, 122, 77, 90, 106, 110, 110, 124, 91, 100, 117]], [487.3, [98, 106, 122, 80, 92, 108, 98, 103, 120, 91, 101, 118]], [488.6, [116, 120, 136, 132, 142, 158, 97, 101, 119, 98, 108, 125]], [491, [125, 133, 152, 164, 172, 188, 138, 144, 161, 166, 169, 185]], [494, [126, 137, 162, 168, 176, 193, 168, 174, 196, 186, 187, 203]], [499, [156, 166, 184, 148, 157, 174, 176, 184, 201, 170, 176, 194]], [502, [164, 174, 192, 148, 158, 176, 180, 189, 206, 172, 178, 196]], [510, [60, 80, 110, 60, 82, 112, 150, 160, 184, 168, 172, 190]]]);
  const hy = track([[494, 250], [500, 338], [504, 356], [508, 384], [512, 432], [516, 480], [520, 512], [524, 538], [528, 558], [532, 590], [536, 632], [540, 680], [546, 760], [556, 900]]);
  const sl = track([[494, 0], [516, .0], [524, .015], [528, .03], [532, .055], [536, .075], [540, .11], [556, .2]]);
  const th = track([[500, 640], [504, 440], [508, 340], [512, 262], [516, 200], [520, 136], [524, 100], [528, 80], [532, 66], [540, 50], [556, 36]]);
  let q, rt, cp; const U = { f: { value: 0 }, c: { value: [0, 0, 0, 0].map(() => new ctx.THREE.Vector3()) }, hy: { value: 0 }, sl: { value: 0 }, th: { value: 1 }, st: { value: 0 }, cs: { value: 0 }, band: { value: 0 }, fire: { value: new ctx.THREE.Vector4() }, cont: { value: 1 } };
  return {
    name: 'sky', order: 6, from: 426, to: 560,
    build() {
      rt = makeRT(1280, 720);
      q = new FSQ(`uniform float f,hy,sl,th,st,cs,band,cont;uniform vec3 c[4];uniform vec4 fire;
      vec3 S(float r,float g,float b){return vec3(r,g,b);}
      void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);
       vec3 g=mix(mix(c[0],c[1],smoothstep(0.,1276.,p.x)),mix(c[2],c[3],smoothstep(0.,1276.,p.x)),smoothstep(0.,720.,p.y));
       // rushing cloud: flow down-left, stretched along the flight direction
       float t=f*.8;vec2 m=rot(.42)*(p-vec2(638.,360.));vec2 fl=vec2(m.x*.0019+t*.085,m.y*.0034);
       float n=fbm2(fl*.8+vec2(0.,t*.006),3)-.5;float n2=fbm2(fl*vec2(1.7,1.5)+vec2(t*.10,7.),3)-.5;float n3=fbm2(p*.0017+vec2(t*.05,-t*.03),4)-.5;
       float cl=(n*.85+n2*.30+n3*1.15);g*=1.+cl*.60*cont;g=mix(g,vec3(186.,186.,200.),sat(cl*1.5-.12)*.40*cont*smoothstep(452.,466.,f));g=mix(g,vec3(96.,92.,97.),sat(-cl*1.6-.10)*.5*cont*smoothstep(470.,440.,f));
       if(band>0.){float y0=mix(48.,122.,smoothstep(434.,446.,f))-40.*smoothstep(446.,456.,f);float yb=y0+(1276.-p.x)*.275;float d=(p.y-yb)/(64.+.03*(1276.-p.x))+n2*.8;float b=exp(-d*d)*smoothstep(180.,820.,p.x);g=mix(g,vec3(222.,210.,196.),b*band*.8);}
       if(fire.z>0.){vec2 d=p-fire.xy;float w=27.,h=10.;g+=vec3(120.,70.,36.)*exp(-dot(d/vec2(w*1.5,h*2.2),d/vec2(w*1.5,h*2.2)))*fire.z;g=mix(g,vec3(255.,205.,160.),sat(1.4*exp(-dot(d/vec2(w,h),d/vec2(w,h))*1.2))*fire.z);}
       vec3 col=g;
       if(st>0.){float ysl=sl*(p.x-638.)+ .000022*(p.x-638.)*(p.x-638.)*smoothstep(512.,530.,f);float d=(hy+ysl-p.y);float k=d/th;
        vec3 sk=S(188.,198.,216.);sk=mix(sk,S(146.,166.,196.),smoothstep(.0,.16,k));sk=mix(sk,S(98.,118.,148.),smoothstep(.10,.44,k));sk=mix(sk,S(50.,74.,106.),smoothstep(.38,.90,k));sk=mix(sk,S(14.,30.,57.),smoothstep(.80,1.50,k));sk=mix(sk,S(6.,11.,27.),smoothstep(1.35,2.2,k));sk=mix(sk,S(1.5,.8,4.),smoothstep(2.0,3.2,k));
        // cloud sea in perspective
        float dz=max(-d,0.);float z=260./(dz+16.);vec2 cp=vec2((p.x-638.)*z*.0046,z*2.6);cp+=vec2(-f*.016,f*.011);cp+=.22*vec2(fbm2(cp*1.3+4.,3),fbm2(cp*1.3+9.,3));
        vec2 cw=cp*vec2(1.0,1.15)+.75*vec2(fbm2(cp*1.2+1.,3),fbm2(cp*1.2+8.,3));float a=fbm2(cw*.75,3);float b=fbm2(cw*1.5+7.,5);float puff=smoothstep(.34,.66,a*.45+b*.55);
        vec3 sea=mix(S(176.,180.,200.),S(230.,228.,236.),puff);vec2 cw2=cw+vec2(.10,-.09);float ao=sat(.5+3.4*(b-fbm2(cw2*1.5+7.,5)));sea*=.80+.36*ao;sea=mix(sea,S(196.,204.,222.),exp(-dz/(44.+.10*th)));sea*=mix(1.,.94,smoothstep(0.,220.,dz));
        float edge=smoothstep(-3.-th*.012,3.+th*.012,-d+(b-.5)*7.*smoothstep(540.,500.,f));
        vec3 sp=mix(sk,sea,edge);
        // remaining high wisps while leaving the cloud
        float wn=fbm2(vec2(p.x*.0042+f*.012,p.y*.0028+f*.006)+3.,5);float w=smoothstep(.42,.72,wn)*smoothstep(515.,500.,f)*mix(1.,.35,smoothstep(200.,900.,p.x))*smoothstep(560.,300.,p.y);sp=mix(sp,S(188.,197.,214.),w*.85);
        col=mix(col,sp,st);
        vec2 sg=floor(p/7.);float sr=h21(sg);float star=step(.9972,sr)*exp(-dot(p-(sg+.5)*7.,p-(sg+.5)*7.)*.9)*(.3+.7*h21(sg+3.))*smoothstep(520.,545.,f)*step(d/th,50.)*smoothstep(2.4,3.6,k);col+=vec3(150.,155.,170.)*star*.7;}
       outColor=vec4(s2l(max(col,vec3(0))/255.),1.);}`, U);
      cp = new FSQ(`uniform sampler2D t;uniform float a;void main(){outColor=vec4(texture(t,vUv).rgb,a);}`, { t: { value: rt.texture }, a: { value: 1 } }, { transparent: true });
    },
    render(f, out) {
      const c = C(f); for (let i = 0; i < 4; i++) U.c.value[i].fromArray(c, i * 3); U.f.value = f; U.hy.value = hy(f); U.sl.value = sl(f); U.th.value = th(f); U.st.value = ss(499.5, 505.5, f); U.cs.value = ss(518, 500, f); U.band.value = ss(429, 436, f) * ss(460, 450, f); U.cont.value = ss(470, 462, f) + ss(486, 494, f) * .9 + .22;
      U.fire.value.set(1265 - 55 * (f - 436), 448 + 18 * (f - 436), f < 452 ? .85 * ss(452, 446, f) : 0, 0);
      q.render(ctx.renderer, rt); cp.u.a.value = ss(427, 440, f); cp.render(ctx.renderer, out);
    },
    post(f) { return { bloom: .07, th: 1.0, vig: ctx.lerp(.16, .06, ss(440, 460, f)), grain: .007 }; }
  };
}

// thin cloud passing in front of the aircraft
export function veil(ctx) {
  const { ss, FSQ } = ctx; let q; const U = { f: { value: 0 }, a: { value: 0 } };
  return { name: 'veil', order: 35, from: 470, to: 504,
    build() { q = new FSQ('uniform float f,a;void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);float n=fbm2(vec2(p.x*.0026+f*.05,p.y*.0034-f*.03),4);float n2=fbm2(vec2(p.x*.007+f*.09,p.y*.008-f*.05),4);float k=sat((n-.30)*2.1+(n2-.5)*.7);outColor=vec4(mix(s8(132.,144.,164.),s8(176.,184.,200.),n),k*a);}', U, { transparent: true }); },
    render(f, out) { U.f.value = f; U.a.value = .26 * ss(487.5, 491, f) * ss(497, 491.5, f) + .22 * ss(470, 475, f) * ss(483, 478, f); if (U.a.value > .002) q.render(ctx.renderer, out); } };
}
