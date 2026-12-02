// Ape raymarcher (orthographic, world unit = reference px, x right, y up (= -refY), z to viewer).
// Template params: {{name:default}} scalar, [[name:r,g,b]] sRGB colour. In fit mode they become uniforms.
export const APE_FRAG = /* glsl */`
precision highp sampler3D;
#define LD normalize(vec3({{Lx:0.8}},{{Ly:0.46}},{{Lz:0.22}}))
uniform vec4 J[14];            // joints x,y,z,r
uniform vec4 Hd;               // head origin + scale
uniform mat3 Hm;               // head rotation (local<-world)
uniform vec4 Ex;               // teeth, jaw, brow, snarl
uniform vec4 Hp; uniform mat3 Hr,Rr; // hand origin + scale, rotation
uniform vec4 Rp;               // stone centre + scale (0 = none)
uniform vec4 Q;                // soft, jitter.xy, legs
uniform vec4 Ld;               // light dir, key gain
uniform vec4 Mx;               // skin-patch, fur tint, shade, chestfront
uniform vec2 zr; uniform float pxs,legs, simple; uniform sampler3D nt;
float gO=0.;
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return length(pa-ba*h)-r;}
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return length(pa-ba*h)-mix(ra,rb,h);}
float seg(vec3 p,vec4 a,vec4 b,float bul){vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;float h=sat(dot(pa,ba)/max(dot(ba,ba),1.));return length(pa-ba*h)-mix(a.w,b.w,h)-bul*4.*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float nz(vec3 p){return texture(nt,p).r;}
// ---------------------------------------------------------------- head (local units)
vec3 earL(vec3 a){vec3 e=a-vec3({{earx:147}},{{eary:2}},{{earz:-30}});float c=cos({{earyaw:0.55}}),s=sin({{earyaw:0.55}});e=vec3(c*e.x-s*e.z,e.y,s*e.x+c*e.z);float r=cos({{earroll:0.14}}),t=sin({{earroll:0.14}});e.xy=vec2(r*e.x-t*e.y,t*e.x+r*e.y);return e;}
float earD(vec3 a){vec3 e=earL(a);float b=length(e)-66.;if(b>14.)return b;float rx={{earw:27}},ry={{earh:57}};
 vec3 g=e;g.x-=.0016*e.y*e.y-2.;g.x*=1.+.0035*max(-e.y,0.);g.z+=.10*g.x;
 float d=ell(g,vec3(rx,ry,10.));
 d=smax(d,-ell(g-vec3(-2.,3.,9.),vec3(rx-5.,ry-9.,11.)),2.6);
 d=smax(d,-ell(g-vec3(-7.,-9.,5.),vec3(14.,25.,11.)),4.);
 float an=min(cap(g,vec3(-2.,26.,0.),vec3(9.,10.,0.),3.),cap(g,vec3(9.,10.,0.),vec3(6.,-18.,1.),3.6));d=smin(d,an,5.);
 d=smin(d,length(g-vec3(-22.,-12.,5.))-6.5,6.);d=smin(d,ell(g-vec3(-6.,-47.,1.),vec3(12.,11.,7.)),7.);return d;}
vec2 mouthY(float x){float x2=x*x,mw=mix({{mw:54}},{{mwo:36}},Ex.y);float m={{my:-150}}+.0012*x2;float o=max(1.-x2/(mw*mw),-.25);float ro=sqrt(max(o,0.));float up=Ex.x*o*{{tup:15}}+Ex.y*(ro*{{oup:22}}),dn=Ex.x*o*{{tdn:15}}+Ex.y*(ro*{{odn:24}});return vec2(m+up,m-dn);}
float teethD(vec3 q){vec2 my=mouthY(q.x);float s=length(vec2(q.x,(q.z-74.)*.52))-33.;float u=abs(q.y-(my.x-mix(6.,1.,Ex.y)))-mix(11.,7.5,Ex.y),l=abs(q.y-(my.y+5.))-10.+Ex.y*60.;return smax(s,min(u,l),2.)*.8;}
float headD(vec3 q){
 vec3 a=vec3(abs(q.x),q.yz);
 float d=ell(q-vec3(0.,{{cry:40}},{{crz:-20}}),vec3({{crx:130}},{{crh:97}},{{crd:136}}));
 d=smin(d,ell(q-vec3(0.,-28.,38.),vec3({{fcx:94}},82.,{{fcd:80}})),24.);
 float br=cone(a,vec3(0.,{{bry:13}}-9.,{{brz:113}}-7.),vec3(25.,{{bry}}-2.,{{brz}}+1.),{{brr:17}}-3.,{{brr}});br=min(br,cone(a,vec3(25.,{{bry}}-2.,{{brz}}+1.),vec3(62.,{{bry}}+9.,{{brz}}-8.),{{brr}},{{brr}}+2.));br=min(br,cone(a,vec3(62.,{{bry}}+9.,{{brz}}-8.),vec3(94.,{{bry}}+8.,{{brz}}-46.),{{brr}}+2.,11.));br=min(br,cone(a,vec3(94.,{{bry}}+8.,{{brz}}-46.),vec3(103.,-18.,50.),11.,9.));
 d=smin(d,br,17.);
 d=smin(d,ell(a-vec3({{ckx:70}},{{cky:-42}},{{ckz:70}}),vec3(36.,26.,38.)),18.);
 d=smin(d,cap(a,vec3(74.,-36.,60.),vec3(114.,-14.,-14.),18.),22.);
 d=smin(d,ell(a-vec3({{mdx:58}},-112.,{{mdz:4}}),vec3(36.,{{mdh:66}},60.)),28.);
 d=smin(d,ell(a-vec3({{cfx:60}},{{cfy:-86}},{{cfz:62}}),vec3(38.,46.,44.)),22.);
 // sockets
 d=smax(d,-ell(a-vec3({{eyx:48}},{{eyy:-14}},{{scz:132}}),vec3({{scx:36}},{{scy:23}},36.)),10.);
 d=smin(d,cap(q,vec3(0.,14.,108.),vec3(0.,-56.,{{nbz:107}}),{{nbr:9}}),14.);
 // muzzle upper
 float up=ell(q-vec3(0.,{{muy:-118}},{{muz:60}}),vec3({{mux:70}},{{muh:52}},{{mud:86}}));
 up=smin(up,ell(q-vec3(0.,-134.,{{ulz:84}}),vec3({{ulx:54}},30.,{{uld:60}})),12.);
 // jaw (rotated lower part)
 vec3 w=q-vec3(0.,-84.,-30.);float ja=Ex.y*{{jan:0.24}},c=cos(ja),s=sin(ja);w.yz=vec2(c*w.y+s*w.z,-s*w.y+c*w.z);w+=vec3(0.,-84.,-30.);
 float lo=ell(w-vec3(0.,{{jwy:-176}},{{jwz:56}}),vec3({{jwx:56}},{{jwh:50}},{{jwd:74}}));
 lo=smin(lo,ell(w-vec3(0.,{{chy:-198}},{{chz:78}}),vec3({{chx:36}},28.,36.)),18.);
 lo=smin(lo,ell(w-vec3(0.,-160.,{{llz:84}}),vec3({{llx:46}},24.,{{lld:54}}-12.*Ex.x)),18.);
 lo=smin(lo,ell(vec3(abs(w.x),w.yz)-vec3(38.,-134.,24.),vec3(26.,44.,48.)),24.);
 vec2 my=mouthY(q.x);float front=smoothstep(8.,40.,q.z);
 up=smax(up,(my.x-q.y)*mix(.2,1.,front)-(1.-front)*30.,{{lipu:5}});
 lo=smax(lo,(w.y-my.y)*mix(.2,1.,front)-(1.-front)*30.,{{lipl:5}});
 // oral cavity
 float cav=ell(q-vec3(0.,{{my}}-Ex.y*14.,66.),vec3(34.,9.+15.*Ex.y+13.*Ex.x,86.));
 float op=max(Ex.x,Ex.y);if(op>.02){up=smax(up,-cav,6.);lo=smax(lo,-cav,6.);}
 d=smin(d,up,26.);d=smin(d,lo,mix(12.,32.,1.-front)+3.*(1.-op));
 d=smax(d,-cap(q,vec3(0.,-92.,{{muz}}+{{mud}}),vec3(0.,-124.,{{muz}}+{{mud}}+3.),3.5),7.);
 if(op>.08)d=min(d,teethD(q));
 // corners join so the lips do not split past the mouth width
 d=smin(d,cap(a,vec3({{mw:54}}+2.,{{my:-149}}+3.-Ex.y*8.,{{mcz:62}}),vec3({{mw:54}}-2.,{{my:-149}}-12.-Ex.y*26.,{{mcz}}-8.),11.),14.);
 // nose
 float ns=ell(a-vec3({{nax:23}},{{nay:-72}},{{naz:103}}),vec3({{nar:18}},13.,15.));
 float rim=min(cap(a,vec3(0.,{{nty:-66}}+6.,{{ntz:108}}+2.),vec3(21.,{{nty}}+3.,{{ntz}}),7.5),cap(a,vec3(21.,{{nty}}+3.,{{ntz}}),vec3(36.,{{nty}}-9.,{{ntz}}-9.),8.));
 ns=smin(ns,rim,6.);ns=smin(ns,cap(q,vec3(0.,{{nty}}+4.,{{ntz}}+2.),vec3(0.,{{nty}}-18.,{{ntz}}+5.),6.5),5.);
 d=smin(d,ns,8.);
 vec3 nn=a-vec3({{nox:18}},{{noy:-88}},{{noz:134}});float cr=cos({{noa:-0.45}}),sr=sin({{noa:-0.45}});nn.xy=vec2(cr*nn.x-sr*nn.y,sr*nn.x+cr*nn.y);
 d=smax(d,-ell(nn,vec3({{nor:13}},{{noh:6.2}},20.)),4.);
 // eyes + lids
 vec3 e=a-vec3({{eyx:48}}-1.,{{eyy:-14}}-1.,{{eyz:94}});float el=length(e);float ho=({{lido:6.3}}-Ex.w*1.)*(1.-e.x*e.x/(21.*21.));float lid=smax(el-23.2,-(abs(e.y-1.)-ho),2.);
 d=smin(d,lid,3.5);d=min(d,el-20.5);
 if(q.x*Q.w>-.5)d=min(d,earD(a)+gO/Hd.w);
 return d;}
float headW(vec3 p){vec3 q=Hm*(p-Hd.xyz)/Hd.w;float b=length(q-vec3(0.,-40.,10.))-200.;if(b>30.+(Q.x+4.)/Hd.w)return b*Hd.w;return headD(q)*Hd.w*.92;}
// ---------------------------------------------------------------- hand (local units)
float rockD(vec3 r){float d=ell(r,vec3({{rkw:29}},{{rkh:39}},28.));d=max(d,dot(r,normalize(vec3(.9,.3,.5)))-24.);d=max(d,dot(r,normalize(vec3(-.3,.5,.8)))-27.);d=max(d,dot(r,normalize(vec3(.5,-.7,.5)))-27.5);d=max(d,dot(r,normalize(vec3(.35,.85,.25)))-32.);return (d+gn3(r*.09)*2.5)*.9;}
float rockW(vec3 p){if(Rp.w<.01)return 1e4;vec3 q=Rr*(p-Rp.xyz)/Rp.w;float b=length(q)-44.;if(b>20.+(Q.x+4.)/Rp.w)return b*Rp.w;return rockD(q)*Rp.w+gO;}
float handD(vec3 q){
 float d=ell(q-vec3(-30.,-6.,-26.),vec3(56.,50.,22.));
 d=smin(d,cone(q,vec3(-58.,-16.,-12.),vec3(34.,-50.,-2.),25.,27.),14.);
 d=smin(d,cone(q,vec3(44.,-34.,4.),vec3(60.,24.,8.),23.,16.),12.);
 float th=min(cone(q,vec3(60.,24.,8.),vec3(50.,56.,14.),15.5,13.5),cone(q,vec3(50.,56.,14.),vec3(27.,78.,20.),13.5,10.5));d=smin(d,th,6.);
 float f=cone(q,vec3(-58.,48.,-16.),vec3(-74.,76.,6.),16.,14.5);f=smin(f,cone(q,vec3(-74.,76.,6.),vec3(-58.,97.,14.),14.5,13.),3.);f=smin(f,cone(q,vec3(-58.,97.,14.),vec3(-40.,98.,20.),13.,11.),3.);
 float g=cone(q,vec3(-72.,34.,-10.),vec3(-94.,58.,12.),16.5,15.5);g=smin(g,cone(q,vec3(-94.,58.,12.),vec3(-66.,76.,26.),15.5,14.),3.);g=smin(g,cone(q,vec3(-66.,76.,26.),vec3(-30.,72.,31.),14.,12.),3.);f=smin(f,g,2.);
 g=cone(q,vec3(-80.,10.,-10.),vec3(-100.,32.,14.),16.5,15.5);g=smin(g,cone(q,vec3(-100.,32.,14.),vec3(-70.,46.,30.),15.5,14.),3.);g=smin(g,cone(q,vec3(-70.,46.,30.),vec3(-28.,42.,36.),14.,12.),3.);f=smin(f,g,2.);
 g=cone(q,vec3(-70.,-14.,-10.),vec3(-87.,4.,12.),15.5,14.);g=smin(g,cone(q,vec3(-87.,4.,12.),vec3(-60.,16.,28.),14.5,13.),3.);g=smin(g,cone(q,vec3(-60.,16.,28.),vec3(-22.,11.,34.),13.,11.),3.);f=smin(f,g,2.);
 return smin(d,f,7.);}
float handW(vec3 p){vec3 q=Hr*(p-Hp.xyz)/Hp.w;float b=length(q-vec3(-20.,15.,0.))-130.;if(b>30.+(Q.x+4.)/Hp.w)return b*Hp.w;return handD(q)*Hp.w*.92+gO;}
// ---------------------------------------------------------------- body
float armN(vec3 p){return smin(seg(p,J[5],J[6],{{bulN:4}}),seg(p,J[6],J[7],5.),10.);}
float armR(vec3 p){return smin(smin(seg(p,J[8],J[9],4.),seg(p,J[9],J[10],4.),8.),seg(p,J[10],J[13],0.),8.);}
float torso(vec3 p){float d=seg(p,J[0],J[1],0.);d=smin(d,seg(p,J[1],J[2],0.),30.);d=smin(d,seg(p,J[2],J[3],0.),34.);d=smin(d,seg(p,J[3],J[4],0.),20.);d=smin(d,seg(p,J[4],J[2],0.),24.);return d;}
float bodyD(vec3 p){
 float t=torso(p);float g1=seg(p,J[3],J[5],0.),g2=seg(p,J[2],J[8],0.);
 t=smin(t,g1,36.);t=smin(t,g2,30.);
 t=smin(t,armN(p),{{kN:16}});t=smin(t,armR(p),{{kR:16}});
 if(legs>0.){t=smin(t,seg(p,J[0],J[11],6.),14.);t=smin(t,seg(p,J[0],J[12],6.),14.);}
 return t;}
float map(vec3 p){float d=bodyD(p);d=smin(d,headW(p),{{kH:7}});d=smin(d,handW(p),5.);return min(d,rockW(p));}
vec4 mapO(vec3 p){return vec4(bodyD(p),headW(p),handW(p),rockW(p));}
int obj(vec4 m){int o=0;if(m.y<m.x)o=1;float b=min(m.x,m.y);if(m.z<b){o=2;b=m.z;}if(m.w<b)o=3;return o;}
uniform int N4,NS,NA;
vec3 grad(vec3 p,float e){vec3 n=vec3(0);for(int i=0;i<N4;i++){vec3 k=vec3(i==0||i==3?1.:-1.,i==2||i==3?1.:-1.,i==1||i==3?1.:-1.);n+=k*map(p+k*e);}return normalize(n);}
float shadow(vec3 p,vec3 l,float k){float r=1.,t=5.;for(int i=0;i<NS;i++){float d=map(p+l*t);r=min(r,.5+.5*d*k/t);if(r<0.)break;t+=clamp(d,7.,44.);if(t>{{shd:110}})break;}r=sat(r);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float o=0.,w=1.;for(int i=0;i<NA;i++){float h=4.+float(i*i)*7.;o+=w*max(0.,h-map(p+n*h))/h;w*=.72;}return pow(sat(1.-o*{{aoK:0.42}}),{{aoP:1.4}});}
// nearest body segment: returns id, along h; frame axis
void near(vec3 p,out int id,out vec3 loc,out vec3 T,out float hh,out mat3 fr){
 int A[11]=int[11](0,1,2,3,3,2,5,6,8,9,10),B[11]=int[11](1,2,3,4,5,8,6,7,9,10,13);float best=1e9;id=0;
 vec3 Ts=vec3(0);float ws=0.;
 for(int i=0;i<11;i++){vec4 a=J[A[i]],b=J[B[i]];float d=seg(p,a,b,0.);vec3 ax=normalize(b.xyz-a.xyz+1e-3);if(i<4)ax=-ax;if(i==3)ax=normalize(vec3(.35,-1.,-.2));if(i==5)ax=normalize(vec3(-.2,-1.,0.));if(i==4)ax=normalize(mix(ax,vec3(0.,-1.,0.),.35));
  float w=exp(-max(d,0.)*.09);Ts+=ax*w;ws+=w;
  if(d<best){best=d;id=i;vec3 ba=b.xyz-a.xyz;hh=sat(dot(p-a.xyz,ba)/dot(ba,ba));vec3 x=normalize(ba),y=normalize(cross(x,vec3(.31,.2,.93))),z=cross(x,y);vec3 q=p-a.xyz;loc=vec3(dot(q,x),dot(q,y),dot(q,z));fr=transpose(mat3(x,y,z));}}
 T=normalize(Ts);}

vec4 hairMask(vec3 q){ // hair amount, strand length, stubble amount, ear
 vec3 a=vec3(abs(q.x),q.yz);float n1=fbm3(q*.045,3);
 float back=smoothstep({{hzb:58}}+26.,{{hzb:58}}-26.,q.z+(n1-.5)*16.+{{hzs:0.16}}*(q.y+40.));
 float top=smoothstep({{hty:60}}-10.,{{hty:60}}+14.,q.y+(n1-.5)*16.-.05*a.x);
 float ear=q.x*Q.w>-.5?smoothstep(8.,2.,earD(a)):0.;
 vec3 td=(a-vec3(91.,24.,56.))/vec3(17.,22.,24.);float hair=max(top,back)*(1.-ear)*(1.-.92*exp(-dot(td,td)));float low=smoothstep(-20.,-120.,q.y);
 float stb=smoothstep(74.,104.,a.x+max(0.,30.-q.z)*.6+max(0.,-q.y-150.)*.35)*smoothstep(34.,0.,q.y);stb=max(stb,.55*smoothstep(-166.,-200.,q.y))*(1.-ear);
 return vec4(hair,mix({{hlt:26}},{{hls:15}},max(low,smoothstep(80.,30.,q.y)*.6)),stb,ear);}
vec3 headComb(vec3 q){float sgx=q.x/(abs(q.x)+24.);vec3 tl=normalize(vec3(sgx*1.,-.12,-.55));if(q.y<72.)tl=normalize(mix(tl,vec3(sgx*.12,-1.,-.45),smoothstep(70.,-10.,q.y)));return tl;}
`;
export const APE_MAIN = /* glsl */`
uniform sampler2D preT;uniform vec4 rect;float gHair=0.,em1=0.,gEar=0.,gSock=0.;vec3 gSkin;
vec3 sky(vec3 n){return mix([[bounce:120,92,70]]*{{kb:0.55}},[[skyc:186,180,182]],smoothstep(-.7,.8,n.y))*{{ka:0.62}};}
vec3 keyc(){return [[key:255,224,196]]*Ld.w;}
// albedo + attributes of head at local q. out: fur length
vec3 headPaint(vec3 q,out float fl,out float gloss,out float sss,out float emis){
 vec3 a=vec3(abs(q.x),q.yz);fl=0.;gloss=.25;sss=.08;emis=0.;em1=0.;
 float n1=fbm3(q*.045,4),n2=vn3(q*.35);
 vec3 c=[[skin:74,58,54]];
 c=mix(c,[[fore:46,37,34]],smoothstep(22.,48.,q.y));
 c=mix(c,[[temple:104,88,82]],exp(-dot((a-vec3(92.,20.,58.))/vec3(20.,30.,30.),(a-vec3(92.,20.,58.))/vec3(20.,30.,30.))));
 {vec3 zy=(a-vec3(90.,-28.,56.))/vec3(17.,38.,30.);c=mix(c,vec3(0.)+[[zyg:150,132,124]],exp(-dot(zy,zy))*.75);}
 c=mix(c,[[browc:88,66,58]],exp(-(q.y-20.)*(q.y-20.)/169.)*smoothstep(40.,80.,q.z)*.8);
 c=mix(c,[[nosec:70,56,54]],exp(-dot((q-vec3(0.,-32.,116.))/vec3(34.,48.,44.),(q-vec3(0.,-32.,116.))/vec3(34.,48.,44.))));
 vec3 es=(a-vec3({{eyx:48}},{{eyy:-14}}+3.,104.))/vec3(38.,24.,40.);c=mix(c,[[sock:78,40,30]],smoothstep(1.35,.55,length(es)));gSock=smoothstep(1.45,.6,length(es));
 vec3 ms=(q-vec3(0.,-124.,92.))/vec3(74.,42.,70.);float mk=smoothstep(1.15,.75,length(ms));c=mix(c,[[muzz:118,92,84]],mk);
 c=mix(c,[[phil:104,78,70]],exp(-q.x*q.x/196.)*mk*smoothstep(-88.,-104.,q.y)*.5);
 vec3 js=(q-vec3(0.,-180.,84.))/vec3(60.,42.,60.);c=mix(c,[[chin:96,66,54]],smoothstep(1.2,.7,length(js)));
 vec2 my=mouthY(q.x);float lw=smoothstep({{mw}}+2.,{{mw:54}}-14.,a.x)*smoothstep(40.,70.,q.z);
 float yl=q.y;float lu=exp(-(yl-(my.x+3.))*(yl-(my.x+3.))/36.),ll=exp(-(yl-(my.y-7.-Ex.y*18.))*(yl-(my.y-7.-Ex.y*18.))/100.);
 c=mix(c,[[lipu:128,82,68]],lu*lw*.8);c=mix(c,[[lipl:150,98,80]],ll*lw*.85);
 // nostril rims lighter
 c=mix(c,[[nrim:96,80,78]],exp(-dot((a-vec3(16.,-62.,112.))/vec3(22.,7.,16.),(a-vec3(16.,-62.,112.))/vec3(22.,7.,16.)))*.8+exp(-dot((q-vec3(0.,-84.,114.))/vec3(7.,6.,12.),(q-vec3(0.,-84.,114.))/vec3(7.,6.,12.)))*.7);
 vec3 lp=(a-vec3(46.,-108.,92.))/vec3(17.,20.,26.);c=mix(c,[[patch:182,156,144]],exp(-dot(lp,lp))*.8);
 c*=mix(vec3(.90,.98,1.05),vec3(1.10,.99,.94),vn3(q*.055+3.));float op0=max(Ex.x,Ex.y);c*=1.-.55*exp(-(yl-my.x)*(yl-my.x)/4.)*lw*(1.-op0);c=mix(c,[[vedge:176,140,124]],exp(-(yl-my.x-8.)*(yl-my.x-8.)/18.)*lw*.4);
 c*=1.-.45*gSock*Ex.z;
 c*=.74+.62*n1+.10*n2;c*=mix(vec3(1.),vec3(1.30,1.24,1.22),mk*.9);c*=mix(1.,1.16,smoothstep(60.,-60.,q.y)*smoothstep(20.,80.,q.z));
 {float wr=sin(q.y*.62+gn3(q*.05)*5.+abs(q.x)*.12)*smoothstep(34.,60.,a.x)*smoothstep(98.,60.,a.x)*smoothstep(-20.,-44.,q.y)*smoothstep(-110.,-70.,q.y);c*=1.+.14*wr;float nl2=exp(-pow((a.x-(40.+(-60.-q.y)*.42))/5.,2.))*smoothstep(-62.,-80.,q.y)*smoothstep(-140.,-110.,q.y);c*=1.-.34*nl2;}
 vec4 hmk=hairMask(q);float hair=hmk.x,ear=hmk.w;vec3 hc=mix([[hairt:52,37,32]],[[hairs:74,60,54]],smoothstep(40.,-60.,q.y)*smoothstep(-60.,40.,q.z));c=mix(c,hc,hair*.8);fl=0.;gHair=hair;gEar=ear;c*=1.-.62*smoothstep(-46.,-104.,q.y)*smoothstep(62.,20.,q.z);
 // ear colours
 if(ear>0.){vec3 e=earL(a);vec3 ec=mix([[ear1:150,108,88]],[[ear2:104,66,54]],smoothstep(10.,-14.,e.x+e.z*.6)*.8);ec=mix(ec,[[ear3:70,42,36]],smoothstep(1.1,.5,length(vec2((e.x+6.)/13.,(e.y+9.)/24.))));ec*=.85+.3*n1;c=mix(c,ec,ear);sss=mix(sss,.8,ear);fl*=1.-ear;}
 // eyes
 vec3 e=a-vec3({{eyx:48}}-1.,{{eyy:-14}}-1.,{{eyz:94}});float el=length(e);float ho=({{lido:6.3}}-Ex.w*1.)*(1.-e.x*e.x/(21.*21.));
 if(el<21.4&&abs(e.y-1.)<ho+1.&&e.z>0.){vec3 g=e;g.x=q.x-sign(q.x)*({{eyx:48}}-1.);vec2 ir=g.xy-vec2({{gazex:4}},{{gazey:1}});float r=length(ir);c=mix(s8(48.,30.,24.),s8(84.,58.,48.),smoothstep(9.5,14.,r)*.5);vec3 ic=mix(s8(158.,98.,66.),s8(62.,36.,24.),smoothstep(4.,9.2,r));ic*=.75+.5*vn2(vec2(atan(ir.y,ir.x)*6.,r*.3));c=mix(ic,c,smoothstep(8.6,9.8,r));c=mix(s8(10.,6.,5.),c,smoothstep(3.3,4.4,r));c*=mix(.5,1.,smoothstep(ho,ho-5.,e.y-1.));gloss=.22;em1=1.;sss=0.;fl=0.;
   float gl=smoothstep(3.4,1.6,length(g.xy-vec2({{glx:5}},{{gly:4}})));emis=(gl*.2+.03*smoothstep(9.,5.,r)*smoothstep(4.,-6.,ir.y))*(1.-.85*Ex.z);}
 // nostril, mouth cavity
 vec3 nn=a-vec3({{nox:18}},{{noy:-88}},{{noz:134}});float nk=smoothstep(1.25,.7,length(nn.xy/vec2({{nor:13}}+1.,{{noh:6.2}}+2.)))*smoothstep(84.,96.,q.z);c=mix(c,s8(14.,9.,8.),nk*.92);
 float op=max(Ex.x,Ex.y);
 if(op>.02){float ja=Ex.y*{{jan}},cc=cos(ja),ss=sin(ja);vec3 w=q-vec3(0.,-84.,-30.);w.yz=vec2(cc*w.y+ss*w.z,-ss*w.y+cc*w.z);w+=vec3(0.,-84.,-30.);
  float tz=length(vec2(q.x/36.,max(q.z-72.,0.)/66.));float ins=smoothstep(1.10,1.02,tz)*smoothstep(my.x+3.,my.x,q.y)*smoothstep(my.y-3.,my.y,w.y);vec3 ic=mix(s8(112.,58.,48.),s8(62.,27.,23.),smoothstep(1.05,.7,tz));
  c=mix(c,ic,ins);if(ins>.5){gloss=.5;emis=.006*Ex.y;}}
 if(op>.08&&q.z>60.){float td=teethD(q);if(abs(td)<1.3&&q.y<my.x+2.&&q.y>my.y-2.-Ex.y*40.){float g2=abs(fract(q.x/13.+.5)-.5)*13.;float mid=(my.x+my.y)*.5;vec3 tcc=[[tooth:206,170,146]];tcc=mix(tcc,s8(120.,78.,60.),smoothstep(5.2,6.3,g2)*.75);tcc=mix(tcc,s8(96.,54.,44.),smoothstep(1.4,.2,abs(q.y-mid))*.7*(1.-Ex.y));tcc*=.72+.36*smoothstep(0.,7.,abs(q.y-my.x));c=tcc;gloss=.5;sss=.3;fl=0.;emis=.10;}}
 return c;}
vec3 skinShade(vec3 p,vec3 n,vec3 c,float gloss,float sss,float sh,float A){
 vec3 L=LD,V=vec3(0,0,1),H=normalize(L+V);float nl=dot(n,L);float df=sat(nl);float wr=sat((nl+.45)/1.45);
 vec3 dif=mix(vec3(df),vec3(wr*wr,df*.75+wr*.25*wr,df*.9+wr*.1),sss)*sh;
 float nv=sat(dot(n,V));float sp=pow(sat(dot(n,H)),{{spw:14}})*{{spk:0.22}}*max(gloss,0.)+pow(sat(dot(n,H)),60.)*.12*max(gloss,0.);float fr=pow(1.-nv,4.);
 vec3 o=c*(dif*keyc()*{{kd:1.15}}+sky(n)*A);o+=sp*sh*df*keyc()*.5+sky(reflect(-V,n))*fr*.18*A*(.4+gloss*.4);return o;}
void main(){
 vec2 sp=vec2(gl_FragCoord.x/pxs,-(720.-gl_FragCoord.y/pxs))+Q.yz;
 if(sp.x<rect.x||sp.x>rect.z||sp.y<rect.y||sp.y>rect.w)discard;
 float z0=texelFetch(preT,ivec2(gl_FragCoord.xy/(pxs*3.9875)),0).r;if(z0<-9e4)discard;vec3 p=vec3(sp,min(z0+1.,zr.y));float soft=Q.x,d=0.,zm=0.,dm=1e9;vec3 L=LD,V=vec3(0,0,1);
 for(int i=0;i<N4*20;i++){d=map(p);if(d<dm){dm=d;zm=p.z;}if(d<.15)break;p.z-=max(d*.95,.4);if(p.z<zr.x)break;}
 if(p.z>=zr.x&&d<14.){d=0.;}
 float al=d<.4?1.:smoothstep(soft,0.,dm);if(al<.004)discard;if(d>=.4)p.z=zm;
 gl_FragDepth=al>.6?.5-.5*p.z/1500.:1.;
 int ob2=obj(mapO(p));vec3 q=Hm*(p-Hd.xyz)/Hd.w;vec3 c;
 bool sm=simple>.5;
 vec3 ns=grad(p,sm?4.:ob2==0?2.:.9);float fl=0.,gloss=.25,sss=.1,em=0.;vec3 alb=vec3(0),loc,T;int id=0;float hh=0.;mat3 fr=mat3(1.);
 if(sm){gloss=-1.;sss=.2;alb=ob2==1?mix([[sface:66,48,42]],[[shair:40,28,24]],smoothstep(-40.,40.,q.y+40.-q.z)):(ob2==3?[[rock2:140,108,90]]:[[sbody:58,40,33]]);}
 else if(ob2==1){alb=headPaint(q,fl,gloss,sss,em);float ee=.6,eyeK=em1>.5?0.:1.;
  #define HF(x) (gn3((x)*vec3(.16,.34,.16))*1.1+gn3((x)*.45)*.55+gn3((x)*vec3(.06,.10,.06))*1.6)
  vec3 gr=vec3(HF(q+vec3(ee,0,0))-HF(q-vec3(ee,0,0)),HF(q+vec3(0,ee,0))-HF(q-vec3(0,ee,0)),HF(q+vec3(0,0,ee))-HF(q-vec3(0,0,ee)))/(2.*ee);
  ns=normalize(ns-transpose(Hm)*gr*{{bump:0.45}}*eyeK*(1.-.85*gEar));}
 else if(ob2==3){vec3 hq=Rr*(p-Rp.xyz)/max(Rp.w,.01);alb=[[rock:150,112,94]]*(.8+.4*fbm3(hq*.09,4))*(.85+.3*vn3(hq*.5));gloss=.1;sss=0.;ns=normalize(ns+vec3(gn3(hq*.2),gn3(hq*.2+9.),gn3(hq*.2+21.))*.16);}
 else if(ob2==2){vec3 hq=Hr*(p-Hp.xyz)/Hp.w;float nn=fbm3(hq*.06,3);alb=mix([[handd:84,62,54]],[[handp:150,108,90]],sat(smoothstep(-40.,30.,hq.x+hq.y*.1)*.75+nn*.3))*(.8+.4*nn);alb*=mix(.34,1.,smoothstep(0.,.85,handD(hq+Hr*ns*7.)/7.));sss=.2;gloss=.25;float ee=.6;
  #define HH(x) (gn3((x)*vec3(.14,.4,.2))*.9+gn3((x)*.5)*.5)
  vec3 gr=vec3(HH(hq+vec3(ee,0,0))-HH(hq-vec3(ee,0,0)),HH(hq+vec3(0,ee,0))-HH(hq-vec3(0,ee,0)),HH(hq+vec3(0,0,ee))-HH(hq-vec3(0,0,ee)))/(2.*ee);ns=normalize(ns-transpose(Hr)*gr*.4);}
 else{near(p,id,loc,T,hh,fr);float st=nz(vec3(loc.x*.0022,loc.yz*.012)+.3)*.6+nz(vec3(loc.x*.005,loc.yz*.03)+.6)*.4;alb=[[fura:44,31,26]];
  if(id>=9)alb=mix(alb,[[arma:78,58,48]],id==10?1.:.5);if(id==9)alb=mix(alb,[[handd2:100,76,66]],smoothstep(.55,1.,hh));
  float front=Mx.w*smoothstep(.1,.6,ns.z)*smoothstep(1.1,.4,length((p.xy-mix(J[2].xy,J[3].xy,.25))/vec2({{pcx:170}},{{pcy:170}})))*(id<6?1.:0.);
  if(id==10)alb=[[handd2:100,76,66]];
  if(id==9)alb*=mix(mix(.35,.9,Mx.w),1.1,smoothstep(0.,.8,hh));alb=mix(alb,[[skch:92,62,52]],front*.9);{vec2 cp=(p.xy-mix(J[2].xy,J[3].xy,.35)-vec2(-.42,.02)*J[2].w)/(J[2].w*vec2(.36,.40));float pk=exp(-dot(cp,cp)*1.2)*front*step(.5,Mx.w+.4);alb=mix(alb,[[pecs:168,104,86]],pk*.9);}alb*=mix(.55+.9*st,1.,front*.7);gloss=mix(.05,.3,front);sss=.15;
  if(Mx.w>.01&&id!=6&&id!=7&&id<8){vec2 u=(p.xy-mix(J[2].xy,J[3].xy,.35))/J[2].w;float e2=.04;vec3 PK;for(int k=0;k<N4-1;k++){vec2 w=u+(k==1?vec2(e2,0.):k==2?vec2(0.,e2):vec2(0.));PK[k]=smoothstep(.75,.2,length(vec2((sqrt((w.x-.05)*(w.x-.05)+.04)-.46),w.y*1.15)));}ns=normalize(ns-vec3(PK.y-PK.x,PK.z-PK.x,0.)/e2*.13*Mx.w*smoothstep(.2,.6,ns.z));}}
 float shm=simple>1.5?1.:shadow(p+ns*2.,L,7.);float fz=Ex.z*smoothstep(-70.,10.,q.x);if(ob2==1)shm=mix(shm,1.35,fz*.6*(1.-gSock));float A=sm?.4+.6*sat(.5+.5*ns.y):ao(p,ns);
 if(ob2==0&&!sm){vec3 qh=q;float hk=length(qh-vec3(0.,-40.,10.))>245.?1.:mix({{nko:0.22}},1.,smoothstep(0.,{{nkr:48}},headD(qh)*Hd.w));float oc=1.;if(id<4||id==5)oc=mix(mix(.36,1.,smoothstep(4.,130.,armN(p))),1.,Mx.w);else if(id==6)oc=mix(.48,1.,smoothstep(-.75,.15,ns.x));A*=hk*oc;shm*=hk*oc;}
 if(ob2==0&&!sm){float da=mix({{amb0:0.4}},1.15,smoothstep(-.55,.75,dot(ns,normalize(vec3(.8,.5,.25)))));A*=da;}
 c=skinShade(p,ns,alb,gloss,sss,shm,A);if(ob2==0&&!sm)c+=alb*keyc()*pow(1.-sat(ns.z),2.)*sat(dot(ns,L))*shm*1.2;if(ob2==1&&!sm)c+=(alb*1.6+.05)*keyc()*sat(dot(ns,L)*1.15)*fz*{{fbo:0.8}}*(1.-gHair)*(1.-gEar)*(1.-.9*gSock);if(em>0.)c+=em*[[glint:255,222,196]]*.5;
 outColor=vec4(c*Mx.z*al,al);
}`;
// ---------------------------------------------------------------- strand roots (3 float targets)
export const PRE_MAIN = /* glsl */`
void main(){vec2 sp=vec2(vUv.x*1276.,-(1.-vUv.y)*720.)+Q.yz;vec3 p=vec3(sp,zr.y);float th=4.4+Q.x;bool hit=false;for(int i=0;i<N4*20;i++){float d=map(p);if(d<th){hit=true;break;}p.z-=(d-th)*.85+.8;if(p.z<zr.x)break;}if(p.z>=zr.x)hit=true;outColor=vec4(hit?p.z:-1e5);}`;
export const ROOT_MAIN = /* glsl */`
uniform sampler2D att,att2;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
void main(){
 ivec2 ij=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(att,ij,0),r=texelFetch(att2,ij,0);o0=vec4(0);o1=vec4(0);o2=vec4(0);
 int A_[11]=int[11](0,1,2,3,3,2,5,6,8,9,10),B_[11]=int[11](1,2,3,4,5,8,6,7,9,10,13);
 vec3 p,n,T;float len=0.,stubK=0.;
 if(a.x<50.){int id=int(a.x+.5);vec4 ja=J[A_[id]],jb=J[B_[id]];vec3 ax=normalize(jb.xyz-ja.xyz+1e-3),y=normalize(cross(ax,vec3(0.,0.,1.))+vec3(0.,1e-4,0.)),z=cross(y,ax);if(z.z<0.)z=-z;
  float hc=sat(a.y),rr=mix(ja.w,jb.w,hc);vec3 dir=cos(a.z)*y+sin(a.z)*z;float ex=sat(abs(a.y-hc)/.32)*.96;p=mix(ja.xyz,jb.xyz,hc)+(dir*sqrt(1.-ex*ex)+ax*ex*sign(a.y-hc))*rr;
  if(p.y<-760.||p.x<-60.||p.x>1340.)return;
  float d=bodyD(p);if(d<-24.)return;
  for(int i=0;i<N4+1;i++){n=grad(p,2.);p-=n*d*.95;d=bodyD(p);}
  if(abs(d)>3.)return;if(headW(p)<1.5)return;n=normalize(dir+1e-4);
  int id2;vec3 loc;float hh;mat3 fr;near(p,id2,loc,T,hh,fr);
  len=id==6?58.:id==7?46.:id==8?34.:id==9?mix(30.,10.,hh):id==10?6.:id==4?58.:id==2||id==3?50.:40.;
  float front=Mx.w*smoothstep(.1,.6,n.z)*smoothstep(1.15,.35,length((p.xy-mix(J[2].xy,J[3].xy,.25))/vec2({{pcx}},{{pcy}})))*(id<6?1.:0.);
  {vec2 cp=(p.xy-mix(J[2].xy,J[3].xy,.35)-vec2(-.42,.02)*J[2].w)/(J[2].w*vec2(.36,.40));if(r.w<front*(.75+.5*exp(-dot(cp,cp)*1.2)))return;}if((id==6||id==7)&&r.y<.5*smoothstep(.4,1.,Mx.w))return;len*=1.-.45*front;len*=1.-.3*Mx.w;
  if(id!=id2)len=min(len,id2==6?58.:id2==9||id2==10?14.:44.);len*=.55+.75*nz(loc*.0013+.4);vec3 nn=vec3(nz(loc*.0011+.3),nz(loc*.0011+.6),nz(loc*.0011+.9))-.5;T=normalize(T+nn*{{bend:0.5}});
  }
 else{ // head: direction on a sphere, traced inwards
  vec3 dir=vec3(sqrt(max(0.,1.-a.y*a.y))*vec2(cos(a.z),sin(a.z)),a.y).xzy;if((transpose(Hm)*dir).z<-.35)return;
  vec3 C=vec3(0.,10.,-12.);float t=230.;float d=0.;for(int i=0;i<N4*7;i++){d=headD(C+dir*t);if(d<.3)break;t-=d*.85;if(t<20.)return;}
  vec3 q=C+dir*t;vec4 m=hairMask(q);float isS=step(r.w,.36);float h=isS>.5?m.z*(1.-m.x)*.8:m.x;if(h<.06||r.x*.9>h||m.w>.2||(isS>.5&&Ex.y>.3&&q.z>64.&&q.y>-196.))return;
  p=Hd.xyz+transpose(Hm)*q*Hd.w;T=transpose(Hm)*headComb(q);
  len=(isS>.5?13.:m.y*(.45+.55*m.x))*Hd.w*(.6+.7*nz(q*.0022+.2));vec3 nn=vec3(nz(q*.0016+.3),nz(q*.0016+.6),nz(q*.0016+.9))-.5;T=normalize(T+nn*{{bendh:0.8}});
  stubK=isS;}
 n=grad(p,2.);if(n.z<-.45)return;float aoV=ao(p+n*2.,n),sh=shadow(p+n*6.,LD,6.);
 if(a.x<50.){int ib=int(a.x+.5);float oc=1.;if(ib<4||ib==5)oc=mix(mix(.36,1.,smoothstep(4.,130.,armN(p))),1.,Mx.w);else if(ib==6)oc=mix(.48,1.,smoothstep(-.75,.15,n.x));aoV*=oc;sh*=oc;vec3 qh=Hm*(p-Hd.xyz)/Hd.w;float hk=length(qh-vec3(0.,-40.,10.))>245.?1.:mix({{nko}},1.,smoothstep(0.,{{nkr}},headD(qh)*Hd.w));aoV*=hk;sh*=hk;}else{vec3 qj=Hm*(p-Hd.xyz)/Hd.w;float jk=1.-.66*smoothstep(-46.,-104.,qj.y)*smoothstep(62.,20.,qj.z);aoV*=jk;sh*=jk;sh=mix(sh,1.35*jk,Ex.z*.4);if(stubK>.5)sh=-sh-.001;}
 o1.w=aoV;o2.w=sh;T=normalize(T-n*dot(T,n));o0=vec4(p,len);o1.xyz=n;o2.xyz=T;
}`;
export const STRAND_VERT = /* glsl */`
uniform sampler2D R0,R1,R2,att,att2;uniform vec4 Mx;uniform float wMul;uniform vec4 Q;uniform highp sampler3D nt;
in vec3 position;out vec3 vC;
vec3 keyc(){return [[key:255,224,196]]*1.;}
vec3 sky(vec3 n){return mix([[bounce:120,92,70]]*{{kb:0.55}},[[skyc:186,180,182]],smoothstep(-.7,.8,n.y))*{{ka:0.62}};}
void main(){int W=textureSize(R0,0).x;ivec2 ij=ivec2(gl_InstanceID%W,gl_InstanceID/W);vec4 a=texelFetch(att,ij,0),r=texelFetch(att2,ij,0),A=texelFetch(R0,ij,0);
 gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0);float len=A.w;if(len<1.)return;vec4 B=texelFetch(R1,ij,0),C=texelFetch(R2,ij,0);vec3 n=B.xyz,T=C.xyz;bool head=a.x>50.,stub=head&&C.w<0.;float sh=abs(C.w);
 float u=position.y;len*=.7+.6*r.x;vec3 T0=normalize(T+(r.yzw-.5)*(head?.42:.34));float lift=head?.34:.30;float R=head?115.:140.;vec3 pp[2];
 for(int k=0;k<2;k++){float t=u+(k==1?.06:0.);float x=len*t;pp[k]=A.xyz+T0*x+n*(len*lift*(t-.72*t*t)*(.5+r.z)-x*x/(2.*R)+.4)+vec3(0.,-1.,0.)*len*.05*t*t;}
 vec3 tg=normalize(pp[1]-pp[0]);vec2 sd=normalize(vec2(-tg.y,tg.x)+1e-4);float w=(stub?.32:head?.62:.78)*(.6+.8*r.y)*(1.-.75*u*u)*wMul;
 vec3 p=pp[0];p.xy+=sd*position.x*w*.5;p.xy-=Q.yz;
 vec3 L=normalize(vec3({{Lx:0.8}},{{Ly:0.46}},{{Lz:0.22}})),V=vec3(0.,0.,1.),H=normalize(L+V);float tl=dot(tg,L),th=dot(tg,H);float kk=sqrt(max(0.,1.-tl*tl)),ks=pow(max(0.,1.-th*th),16.);
 float nl=sat(dot(n,L)*(1.-{{nlw:0}})+{{nlw:0}});float v=r.w;vec3 c0,c1;
 if(stub){c0=[[stubA:70,58,52]];c1=[[stub:150,134,122]];}
 else if(head){float sd2=smoothstep(40.,-60.,(a.y)*0.);c0=[[haira:48,36,32]];c1=[[hairb:118,88,74]];}
 else{c0=[[furs:46,32,26]];c1=[[furb:128,92,74]];if(a.x>8.5){c0=mix(c0,[[arma:78,58,48]],.6);c1=mix(c1,[[armb:165,128,106]],.6);}c0*=1.+.5*Mx.w;c1*=1.+.2*Mx.w;if(abs(a.x-9.)<.5){float g=mix(mix(.35,.9,Mx.w),1.15,smoothstep(0.,.8,a.y));c0*=g;c1*=g;}}
 float da=1.;if(!head){float cl=texture(nt,vec3(a.y*.10,a.z*.20,a.x*.37+.11)).r*.65+texture(nt,vec3(a.y*.22,a.z*.5,a.x*.37+.6)).r*.35;float k=smoothstep(.36,.64,cl);k=mix(k,.55,.6*Mx.w);c0*=mix(.62,1.12,k);c1*=mix(.6,1.36,k);da=mix({{amb0:0.4}},1.15,smoothstep(-.55,.75,dot(n,normalize(vec3(.8,.5,.25)))));}
 vec3 alb=mix(c0,c1,sat(u*.9+(v-.5)*.5))*(.62+.76*r.x);alb*=1.+.5*step(.93,r.z);
 vec3 c=alb*(keyc()*kk*mix(nl,nl*nl,.4)*sh*{{kdf:1.6}}+sky(normalize(n+vec3(0.,.3,0.)))*B.w*da*{{kaf:0.8}})*mix({{self0:0.45}},1.,smoothstep(0.,.7,u))+keyc()*ks*nl*sh*{{ksf:0.05}}*(.4+u)*(.5+v);if(!head)c+=(alb*.9+[[rim:150,112,84]]*.10)*keyc()*pow(1.-sat(n.z),2.)*sat(dot(n,L)+.1)*sh*{{rimk:1.6}}*(.3+.7*u);
 if(stub)c+=alb*keyc()*sat(dot(n,L)+.25)*abs(C.w)*.9*(.3+.7*u);
 vC=c*Mx.z;gl_Position=vec4(p.x/638.-1.,p.y/360.+1.,-p.z/1500.,1.);}
`;
