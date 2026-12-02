// Orbital night Earth behind the station (686–819) and the planet-engine finale (815–901).
export function earthBg(ctx) {
  const { track, ss, FSQ } = ctx;
  const lim = track([[684, [-900, 1330, 1095]], [688, [-805, 1310, 1095]], [700, [-466, 1409, 1100]], [712, [-240, 1290, 1060]], [716, [-190, 1240, 1034]], [721, [-100, 1150, 967]], [726, [-20, 1065, 909]], [731, [40, 1000, 871]], [736, [85, 950, 846]], [741, [122, 915, 834]], [746, [160, 886, 825]], [751, [212, 850, 812]], [756, [246, 836, 812]], [761, [284, 806, 802]], [766, [322, 778, 794]], [771, [350, 766, 798]], [776, [374, 755, 797]], [781, [398, 745, 795]], [786, [424, 734, 794]], [791, [450, 728, 790]], [796, [469, 716, 789]], [801, [488, 706, 793]], [806, [506, 701, 798]], [811, [520, 700, 805]], [819, [538, 696, 812]]]);
  let q; const U = { f: { value: 0 }, l: { value: new ctx.THREE.Vector3() } };
  return {
    name: 'earthbg', order: 3, from: 684, to: 820,
    build() {
      q = new FSQ(`uniform float f;uniform vec3 l;
      vec3 S(float r,float g,float b){return s8(r,g,b);}
      void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);vec2 d=(p-l.xy)/l.z;float r=length(d);vec3 c=S(1.,1.,3.);
       vec2 sg=floor(p/9.);c+=vec3(.12)*step(.9985,h21(sg))*exp(-dot(p-(sg+.5)*9.,p-(sg+.5)*9.)*1.1)*step(1.01,r);
       float ang=atan(-d.y,d.x);           // 0 = right, pi/2 = top
       float day=smoothstep(-.15,-.75,d.y-d.x*.55);  // top-left moonlit / dawn side
       if(r<1.){vec3 n=vec3(d.x,-d.y,sqrt(max(0.,1.-r*r)));
        float a=-(f-760.)*.0016;n.xz=rot(a)*n.xz;n.yz=rot(.15)*n.yz;
        float cont=fbm3(n*2.3+vec3(1.7,4.2,.6),6);float land=smoothstep(.50,.60,cont)*mix(.12,1.,smoothstep(728.,750.,f));
        float h=fbm3(n*9.+3.,6);float rid=ridge3(n*13.+5.,4);
        vec3 sea=mix(S(5.,15.,33.),S(11.,33.,62.),fbm3(n*4.+8.,4));
        vec3 gnd=mix(S(14.,15.,20.),S(40.,38.,40.),h);gnd=mix(gnd,S(54.,51.,49.),smoothstep(.45,.8,fbm3(n*19.,5))*.45);
        float top=smoothstep(-.28,-.97,d.y-.10*abs(d.x));              // brightness toward the lit top
        vec3 b=mix(sea*(.50+.75*top),gnd*(.40+2.3*top*top),land*.85);
        float cl=smoothstep(.50,.78,fbm3(vec3(n.x*3.1,n.y*5.2,n.z*3.1)+gfbm3(n*3.,3)*.8+vec3(2.,9.,f*.0012),6));b=mix(b,mix(S(30.,40.,58.),S(168.,172.,180.),top*top*.9),cl*(.05+.50*top*top)*mix(.22,1.,smoothstep(728.,752.,f)));b+=S(10.,26.,52.)*.45*smoothstep(740.,722.,f)*smoothstep(1.,.4,r);
        // city lights
        vec3 v1=voro3(n*46.);vec3 v2=voro3(n*120.);float urb=smoothstep(.50,.70,fbm3(n*5.2+21.,4))*land;float dots=smoothstep(.22,.02,v1.x)*step(.5,v1.z)+smoothstep(.26,.04,v2.x)*step(.55,v2.z)*.7;
        float veins=smoothstep(.12,.0,abs(gfbm3(n*22.,3)))*smoothstep(.45,.7,fbm3(n*30.,3));float web=smoothstep(.055,.0,abs(gfbm3(n*19.+gfbm3(n*6.,2),3)))*smoothstep(.40,.62,fbm3(n*34.,2));float hubc=smoothstep(.56,.70,fbm3(n*8.5+4.,3));b+=S(255.,170.,82.)*(dots*.5+web*.02)*urb*hubc*.28*(1.-.75*cl);
        // warm light cluster lower left
        b+=S(255.,176.,96.)*(dots*.8+web*.04)*top*.35*smoothstep(.54,.66,fbm3(n*7.+9.,3));
        float clu=exp(-dot((p-vec2(60.,560.))/vec2(190.,120.),(p-vec2(60.,560.))/vec2(190.,120.)))*smoothstep(740.,780.,f);b+=S(255.,168.,72.)*clu*(dots*1.1+web*.06)*smoothstep(.47,.60,fbm3(n*11.+2.,3));
        // day crescent on the lower right limb
        float cres=smoothstep(.945,.972,r+(fbm3(n*9.,4)-.5)*.075)*smoothstep(-.52,-.38,d.y+.03*vn2(vec2(ang*9.,2.)))*smoothstep(.55,.30,d.y)*step(0.,d.x);b=mix(b,mix(S(150.,140.,132.),S(196.,190.,186.),h),cres*.9*smoothstep(735.,760.,f));
        float fr=pow(sat(r),16.);float right=smoothstep(-.6,.5,d.x*.8-d.y*.35);
        b=mix(b,S(46.,76.,126.),fr*(.08+.16*right));b+=S(110.,150.,215.)*pow(sat(r),110.)*(.22+.5*right);
        c=b;c=mix(c,S(2.,6.,16.),smoothstep(.0,1.,sat((.15-d.x*.2)))*.0);}
       float o=max(r-1.,0.);float right=smoothstep(-.7,.6,d.x*.9-d.y*.3);c+=S(150.,186.,236.)*(exp(-o*300.)*step(1.,r))*(.34+.60*right)+S(56.,96.,165.)*exp(-o*70.)*step(1.,r)*(.10+.20*right);
       outColor=vec4(c,1.);}`, U);
    },
    render(f, out) { U.f.value = f; U.l.value.fromArray(lim(f)); q.render(ctx.renderer, out); },
    post(f) { return { bloom: .06 + .10 * ss(745, 790, f), th: .7, vig: .10, grain: .008, bk: .85 }; }
  };
}

export function finale(ctx) {
  const { THREE, track, ss, lerp, FSQ } = ctx;
  const R = track([[817, 3600], [821, 2700], [823, 2200], [825, 1800], [827, 1500], [829, 1180], [831, 960], [833, 830], [835, 730], [837, 662], [841, 570], [845, 509], [853, 451], [861, 398], [869, 366], [877, 344], [885, 320], [893, 306], [901, 294]]);
  const cx = track([[817, 900], [825, 860], [829, 830], [833, 776], [837, 748], [841, 730], [845, 718], [853, 716], [861, 703], [869, 695], [877, 689], [885, 683], [893, 680], [901, 677]]);
  const bx = track([[825, -60], [827, 180], [829, 338], [831, 374], [833, 418], [835, 440], [837, 454], [841, 494], [845, 518], [853, 530], [861, 538], [869, 546], [877, 549], [885, 555], [893, 558], [901, 560]]); // engine band x at the equator
  const sp = track([[825, 220], [827, 172], [829, 132], [831, 98], [833, 84], [835, 68], [837, 61], [841, 50], [845, 43], [853, 36], [861, 29], [869, 25.5], [877, 23.4], [885, 22], [893, 21], [901, 20.3]]);
  const FL = track([[816, [.0, 260, 0]], [817, [.35, 300, .16]], [818, [1.2, 700, .7]], [819, [3, 1900, 1.6]], [821, [1.5, 560, .9]], [822.25, [.98, 262, .50]], [823.5, [.95, 215, .40]], [824.75, [.93, 165, .28]], [826, [.90, 128, .21]], [827, [.88, 112, .19]], [829, [.82, 76, .115]], [831, [.74, 46, .05]], [833, [.66, 34, .04]], [835, [.58, 25, .03]], [837, [.50, 19, .022]], [841, [.34, 14, .012]], [845, [.16, 9, .0]], [851, [0, 8, 0]]]);
  const st = track([[817, [638, 360]], [825, [640, 374]], [829, [676, 376]], [831, [660, 372]], [837, [646, 374]], [845, [636, 362]], [853, [640, 360]]]);
  let q, flash, scene, cam, inst, N = 0; const U = { f: { value: 0 }, c: { value: new THREE.Vector4() }, fl: { value: new THREE.Vector3() }, s: { value: new THREE.Vector2() }, bx: { value: 0 }, blur: { value: 0 } };
  const iU = { str: { value: 0 }, gain: { value: 1 } }; const rows = [];
  return {
    name: 'finale', order: 40, from: 816.2, to: 910,
    build() {
      q = new FSQ(`uniform float f,bx,blur;uniform vec4 c;uniform vec3 fl;uniform vec2 s;
      vec3 S(float r,float g,float b){return s8(r,g,b);}
      void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);vec2 d=(p-c.xy)/c.z;float r=length(d);float t=f*.02;vec3 o=S(1.,1.,3.);
       float far=smoothstep(831.,852.,f);                    // 0 = close (motion-blurred) … 1 = pulled back
       // --- star / sun to the right
       vec2 sd=p-vec2(1294.,363.);float sr=length(sd);float sunOn=smoothstep(836.,856.,f);
       float halo=exp(-sr/80.)*.75+exp(-sr/210.)*.45*smoothstep(856.,842.,f)+exp(-sr/230.)*.07;o+=S(160.,168.,205.)*halo*sunOn;o+=S(58.,68.,92.)*pow(smoothstep(600.,0.,sr),2.)*.20*sunOn;o+=vec3(1.0,1.0,1.12)*(exp(-sr*sr/(34.*34.))*.8+exp(-sr*sr/(64.*64.))*.35)*sunOn;
       vec2 sg=floor(p/8.);o+=vec3(.16)*step(.9988,h21(sg))*exp(-dot(p-(sg+.5)*8.,p-(sg+.5)*8.)*1.2)*far;
       // --- moon
       vec2 md=(p-vec2(1.+(1.-far)*-40.+ (f-853.)*.22,358.));float mr=length(md)/10.5;if(mr<1.08&&far>.5){float mn=fbm2(md*.35,4);float lit=sat(.35+.75*(md.x/10.5));o=mix(o,S(128.,124.,124.)*(.4+.8*mn)*lit,smoothstep(1.08,.92,mr));}
       // --- wake (left): atmosphere dragged into filaments
       {float u=-(d.x)-sqrt(max(0.,1.-min(d.y*d.y,1.)))*.98;        // distance left of limb (in R)
        float X=-d.x;float top=-mix(mix(.98,.82,smoothstep(.1,.8,X)),.36,smoothstep(.7,1.95,X)),bot=mix(mix(.98,.82,smoothstep(.1,.85,X)),.38,smoothstep(.7,1.75,X));
        float v=(d.y-top)/(bot-top);                              // 0 top edge .. 1 bottom edge
        float inW=smoothstep(-.09,.10,v)*smoothstep(1.09,.92,v)*smoothstep(-.02,.10,u)*smoothstep(.0,.12,X+.0);
        vec2 k=vec2(X*1.5+t*1.4,v*4.2);k.y+=(.62*gfbm3(vec3(X*1.7+t,v*4.5,1.),3));float brk=smoothstep(.34,.66,fbm2(vec2(X*2.2+t*1.2,v*7.+2.),4));
        float w1=gfbm3(vec3(k.x*.8,k.y*2.9,t*.5),3),w2=gfbm3(vec3(k.x*1.6+4.,k.y*7.5,t*.7),3);
        float fil=(pow(sat(1.-abs(w1)*2.9),3.)*.75+pow(sat(1.-abs(w2)*3.6),3.)*.35)*(.05+1.25*brk*brk);float wsp=fbm2(vec2(X*2.6+t*2.2,v*6.5)+1.1*vec2(gfbm3(vec2(X*2.,v*5.).xyx,3),gfbm3(vec3(X*3.+4.,v*6.,2.),3)),5);fil=fil*.75+smoothstep(.50,.82,wsp)*.55*(.3+.9*brk);
        float body=smoothstep(.25,.8,fbm2(vec2(X*1.6+t,v*9.),5));
        float mid=exp(-pow((v-.52)/.30,2.));
        float fall=exp(-max(u,0.)*.62);
        o+=S(140.,168.,204.)*(fil*(.08+.34*mid)+body*body*.16*(.4+.6*brk))*inW*fall*(.55+.45*far);
        o+=S(90.,120.,164.)*inW*.09*exp(-max(u,0.)*2.2)*(.35+mid);
        // thick edge trails (top cap and lower arm)
        float bb=d.y-bot+ (fbm2(vec2(X*2.2-t*2.,3.),4)-.5)*.16;float arm=exp(-pow(bb/(.032+.020*X),2.))*smoothstep(-.12,.25,X)*smoothstep(3.2,.7,X);float at=.45+1.0*fbm2(vec2(X*5.-t*5.,d.y*13.),5);
        o+=S(150.,152.,182.)*arm*at*at*.46*far*smoothstep(-.02,.06,u+.06);
        float tb=d.y-top+(fbm2(vec2(X*2.5-t*2.,9.),4)-.5)*.15;float arm2=exp(-pow(tb/(.045+.05*X),2.))*smoothstep(-.1,.3,X)*smoothstep(2.6,.4,X);o+=S(110.,120.,150.)*arm2*pow(.25+fbm2(vec2(X*5.-t*5.,d.y*13.+4.),5),2.2)*.46*far*smoothstep(-.02,.06,u+.06);}
       // --- blown-off atmosphere right of the limb
       {float e=r-1.;float th=abs(d.y);float a=smoothstep(.0,.02,e)*step(0.,d.x);float puff=fbm2(vec2(atan(d.y,d.x)*9.,e*16.-t*1.0)+2.,5);float w=.045+.085*exp(-th*th*9.)+.06*exp(-th*th*60.);
        float g=a*smoothstep(w*(.35+1.3*puff),0.,e)*smoothstep(.52,.22,th);o+=S(176.,170.,180.)*g*(.15+.95*puff*puff)*.55*far;
        vec3 vv=voro3(vec3(d*vec2(60.,60.),1.));o+=S(230.,220.,220.)*smoothstep(.22,.05,vv.x)*step(.86,vv.z)*smoothstep(.34,.0,e)*a*smoothstep(.5,.15,th)*.6*far;}
       o+=S(196.,198.,208.)*exp(-(1276.-p.x)/95.)*smoothstep(834.,839.,f)*smoothstep(848.,842.,f)*1.0;
       float aa=1.2/c.z;float disc=smoothstep(1.+aa,1.-aa,r);
       if(disc>0.){float rr=min(r,.9999);vec3 n=vec3(d.x,-d.y,sqrt(max(0.,1.-rr*rr)));vec3 m=n;m.xz=rot(-.1)*m.xz;
        // motion smear while close
        float cont=fbm3(m*2.1+vec3(4.4,1.2,2.6),5);float land=smoothstep(.52,.57,cont);float h=fbm3(m*8.,5);
        vec3 b=mix(mix(S(5.,9.,20.),S(9.,17.,36.),fbm3(m*3.+5.,3)),mix(S(13.,11.,13.),S(28.,25.,26.),h),land*.6);
        b*=mix(1.1,.60,far);b=mix(b,S(6.,20.,44.),(1.-far)*.5);b+=S(10.,36.,80.)*(1.-far)*.26*exp(-dot((p-s)/620.,(p-s)/620.));
        float cl=smoothstep(.52,.8,fbm3(vec3(m.x*2.2,m.y*6.,m.z*2.2)+gfbm3(m*2.5,3)*.6,6));b=mix(b,S(34.,36.,44.),cl*.42);
        // warm patch near the engines + lights
        float wl=exp(-dot((d-vec2(-.60,-.08))/vec2(.14,.16),(d-vec2(-.60,-.08))/vec2(.14,.16)));b+=S(92.,66.,46.)*wl*smoothstep(.40,.85,fbm2(d*13.,5))*.16;
        // left curtain: blue-lit ragged band behind the engines
        float L=-(d.x)/max(sqrt(max(1e-3,1.-d.y*d.y)),.05);           // 0 centre .. 1 left limb
        float strk=vn2(vec2(d.x*24.+t*6.,d.y*84.))*.55+fbm2(vec2(d.x*52.+t*9.,d.y*150.),3)*.45;float e0=.76+(fbm2(vec2(1.,d.y*34.),3)-.5)*.12+(vn2(vec2(5.,d.y*13.))-.5)*.10+(vn2(vec2(9.,d.y*5.))-.5)*.06;strk*=.45+.9*smoothstep(.3,.7,fbm2(vec2(d.x*9.+t,d.y*13.),3));
        float cur=smoothstep(e0-.02,e0+.13,L);float g2=smoothstep(.72,1.,L);
        b+=S(58.,104.,132.)*cur*(.06+.80*pow(strk,2.6))*(.35+.65*smoothstep(.95,.2,abs(d.y)))*.75;
        b=mix(b,S(104.,142.,188.),g2*g2*g2*.40);b+=S(196.,214.,240.)*pow(sat(L),34.)*(.22+.75*strk)*smoothstep(1.02,.6,abs(d.y));
        // engine ring haze
        float bandL=(p.x-mix(c.x,bx,sqrt(max(0.,1.-min(1.,d.y*d.y)))))/c.z;b+=S(36.,80.,112.)*exp(-pow(bandL/.075,2.))*.20;
        b+=S(60.,90.,120.)*exp(-pow(max(-bandL,0.)/.16,2.))*step(bandL,0.)*smoothstep(.55,.9,fbm2(vec2(d.x*9.+t*3.,d.y*46.),3))*.22*far;
        // turbulent cloud wake running right from the beam site
        vec2 w=(p-s)/c.z;w.x+=.02;float cone=.035+.33*smoothstep(0.,.75,w.x);float inC=smoothstep(cone*1.05,cone*.35,abs(w.y+.0))*smoothstep(-.14,.08,w.x)*smoothstep(1.0,.62,w.x);
        float wi=fbm2(vec2(w.x*5.5-t*.5,w.y*13.+gfbm3(vec3(w*5.,2.),3)*1.6),6);float wisp=smoothstep(.40,.74,wi);
        float fine=fbm2(w*vec2(26.,34.)+5.,5);b+=S(134.,130.,135.)*inC*(wisp*.42+.07)*(.10+1.35*fine*fine)*mix(2.1,1.0,far);b+=S(112.,106.,112.)*exp(-pow(w.y/.022,2.))*smoothstep(-.35,.0,w.x)*smoothstep(.5,.0,w.x)*.16;
        vec3 vs=voro3(vec3(w*vec2(mix(22.,74.,far),84.),3.));float spk=smoothstep(.24,.05,vs.x)*step(.25,vs.z)*smoothstep(.30,.56,fbm2(w*6.+3.,4));b+=S(220.,214.,218.)*spk*smoothstep(.02,.30,w.x)*smoothstep(.95,.5,w.x)*smoothstep(.40,.16,abs(w.y-.02))*.62*smoothstep(829.,836.,f);
        vec3 vs2=voro3(vec3(d*34.,9.));b+=S(180.,170.,170.)*smoothstep(.10,.02,vs2.x)*step(.78,vs2.z)*.22;
        // frozen cloud slab on the sunward side
        float qx=d.x+(fbm2(vec2(d.y*7.,d.x*3.),5)-.5)*.15+(fbm2(vec2(d.y*26.,d.x*9.),4)-.5)*.05;float ql=.745+.06*d.y*d.y*4.;float slab=smoothstep(ql-.022,ql+.03,qx)*smoothstep(.40,.24,abs(d.y+.01)+(fbm2(vec2(d.x*13.,d.y*5.+4.),4)-.5)*.20);
        vec3 sc=mix(S(74.,70.,78.),S(176.,168.,174.),smoothstep(.72,.99,d.x));sc*=.60+.75*fbm2(vec2(d.x*19.,d.y*8.)+fbm2(d*12.,3)*.7,5);b=mix(b,sc,slab*.92*smoothstep(842.,850.,f));
        // sun-lit limb
        float lit=smoothstep(.0,.42,dot(n,normalize(vec3(1.,0.,-.95))));float rim=pow(sat(r),74.)*smoothstep(-.08,.62,d.x);
        b+=S(206.,214.,236.)*lit*.20*pow(sat(r),14.)*smoothstep(1.02,.35,abs(d.y));b+=vec3(1.05,1.08,1.18)*rim*(.04+1.15*pow(smoothstep(.99,.12,abs(d.y)),1.3));b+=S(70.,92.,140.)*pow(sat(r),14.)*smoothstep(.2,1.,d.x)*.16;
        b+=S(130.,138.,165.)*exp(-sr/190.)*.30*sunOn;b+=S(196.,196.,206.)*exp(-(1276.-p.x)/85.)*smoothstep(834.,839.,f)*smoothstep(848.,842.,f)*.9;
        o=mix(o,b,disc);}
       // limb glow outside
       float e=max(r-1.,0.);o+=S(150.,188.,232.)*exp(-e*34.)*step(1.,r)*smoothstep(.25,-.75,d.x)*.62*smoothstep(1.25,.5,abs(d.y));o+=S(214.,222.,244.)*exp(-e*70.)*step(1.,r)*smoothstep(0.,.8,d.x)*.85*smoothstep(1.1,.2,abs(d.y));
       // capped ice plumes on the poles
       {float a=atan(-d.y,d.x);float e2=r-1.;float pu=fbm2(vec2(a*9.-t,e2*30.),5);float cap=smoothstep(.055*(.3+1.4*pu),0.,abs(e2-.012))*(smoothstep(1.50,1.62,a)*smoothstep(2.6,1.9,a)+smoothstep(-1.46,-1.6,a)*smoothstep(-2.5,-1.9,a));o+=S(196.,200.,214.)*cap*.8*far*(.4+.8*pu);}
       o+=S(64.,68.,82.)*smoothstep(834.2,838.,f)*smoothstep(845.,839.,f)*mix(.35,1.15,smoothstep(250.,1200.,p.x))*(.55+.8*fbm2((p-s)*.006,4));outColor=vec4(o,1.);}`, U);
      flash = new FSQ(`uniform vec3 fl;uniform vec2 s;uniform float f;void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);vec2 d=p-s;float r=length(d*vec2(.94,1.));vec2 dn=d/max(r,1.);float n=fbm2(dn*2.2+vec2(r*.003-f*.2,3.),4);
       vec3 c=vec3(1.06,1.08,1.14)*fl.x*exp(-pow(r/fl.y,2.)*.95)+vec3(.50,.56,.68)*min(fl.x,1.)*exp(-pow(r/(fl.y*1.9),2.));c+=s8(172.,172.,222.)*fl.x*exp(-r/(fl.y*1.1))*.45*(.8+.4*n);float hz=fl.z;float q2=r/(fl.y*3.0+60.);c+=s8(138.,158.,208.)*hz*exp(-q2*q2)*(.7+.6*n)*2.5;c+=s8(62.,84.,146.)*hz*(.6+.6*n)*.55;
       float stq=fbm2(vec2(d.x*.010,d.y*.022)+3.,5);c+=s8(200.,208.,235.)*smoothstep(819.,824.,f)*smoothstep(836.,827.,f)*smoothstep(20.,420.,d.x)*exp(-pow(d.y/(60.+d.x*.22),2.))*stq*1.0;
       outColor=vec4(c,1.);}`, { fl: U.fl, s: U.s, f: U.f }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
      // engines: instanced quads, 4 nozzles each
      cam = new THREE.OrthographicCamera(0, 1276, 720, 0, -10, 10); scene = new THREE.Scene(); const g = new THREE.PlaneGeometry(1, 1);
      for (let k = -27; k <= 27; k++) { if (k & 1) rows.push([k, 0]); else rows.push([k, -1], [k, 1]); } N = rows.length;
      const m = new THREE.ShaderMaterial({ uniforms: iU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        vertexShader: `varying vec2 v;varying float b;void main(){v=position.xy*2.;b=instanceColor.x;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`.replace('instanceColor.x', 'instanceColor.x'),
        fragmentShader: `varying vec2 v;varying float b;uniform float str,gain;void main(){vec2 p=v*3.2;float c=0.;for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-.34:.34,i<2?-.26:.26);vec2 d=(p-o)/vec2(.30+str,.25);c+=exp(-dot(d,d));}float g=exp(-dot(p,p)*.9),g2=exp(-dot(p,p)*.22);float tail=exp(-pow(p.y/.22,2.))*exp(-abs(p.x+.6)*1.1)*smoothstep(.2,-.3,p.x)*.14;vec3 col=vec3(.80,.92,1.0)*c*.85+vec3(.36,.60,.78)*g*.26+vec3(.08,.22,.33)*g2*.16+vec3(.4,.6,.8)*tail;float ed=smoothstep(1.,.45,max(abs(v.x),abs(v.y)));gl_FragColor=vec4(col*b*gain*ed,1.);}` });
      inst = new THREE.InstancedMesh(g, m, N); inst.frustumCulled = false; const cc = new THREE.Color(1, 1, 1); for (let i = 0; i < N; i++) inst.setColorAt(i, cc); scene.add(inst);
    },
    render(f, out) {
      const r = ctx.renderer; U.f.value = f; U.c.value.set(cx(f), 360, R(f), 0); U.s.value.fromArray(st(f)); U.fl.value.fromArray(FL(f)); U.bx.value = bx(f);
      if (f >= 818.4) {
        q.render(r, out);
        const R0 = R(f), c0 = cx(f), b0 = bx(f), s0 = sp(f), M = new THREE.Matrix4(), col = new THREE.Color(); const lam = (b0 - c0) / R0;
        for (let i = 0; i < N; i++) { const [k, j] = rows[i]; const th = Math.asin(Math.max(-1, Math.min(1, 1))) && k * s0 / R0 * 1.0; let vis = Math.abs(th) < 1.50; const y = Math.sin(th) * R0, cs = Math.cos(th); const x = c0 + lam * R0 * cs + j * s0 * .82 * (.35 + .65 * cs) + 0; const sz = s0 * 1.5 * (.55 + .45 * cs); if (y < -440 || y > 440 || x < -120 || x > 1400) vis = false; M.makeScale(vis ? sz * 1.1 : 0, vis ? sz : 0, 1); M.setPosition(x, 360 - y, 0); inst.setMatrixAt(i, M); const jt = k => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); }; const b = .55 + .55 * jt(1); { const cl = lerp(1, .0, ss(828, 846, f)); const rz = (jt(2) - .5) * .7, sx = sz * (.8 + .4 * jt(3)) * (1 + .12 * cl), sy = sz * (.75 + .45 * jt(4)); const cr = Math.cos(rz), sr2 = Math.sin(rz); if (vis) { M.set(sx * cr, -sy * sr2, 0, x + (jt(5) - .5) * s0 * .16, sx * sr2, sy * cr, 0, 360 - y + (jt(6) - .5) * s0 * .14, 0, 0, 1, 0, 0, 0, 0, 1); inst.setMatrixAt(i, M); } } col.setRGB(b * (.5 + .5 * cs), 1, 1); inst.setColorAt(i, col); }
        inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; iU.str.value = lerp(.12, .02, ss(829, 845, f)); iU.gain.value = ss(824, 831, f) * lerp(1.1, 1.0, ss(829, 850, f));
        r.setRenderTarget(out); r.render(scene, cam);
      }
      if (f < 852) flash.render(r, out);
    },
    post(f) { return { bloom: .05, th: .9, vig: .10, grain: .009, bk: .8, knee: .80 }; }
  };
}
