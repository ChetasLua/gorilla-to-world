// Battlefield side-scroll (frames 138–446): defocused siege walls, rubble, fires, smoke. Rendered soft at half res, composited full res.
import { SKY } from './dress.js';
export default function (ctx) {
  const { THREE, track, ss, FSQ, makeRT, clamp, lerp } = ctx;
  const Sw = track([[126, -1500], [146, 0], [166, 1651], [186, 3293], [206, 4793], [226, 6353], [246, 7946], [266, 9470], [286, 11110], [306, 12709], [326, 14337], [346, 15950], [366, 17500], [386, 19000], [406, 20500], [446, 23000]]);
  const Sn = track([[126, -2900], [146, 0], [166, 3207], [186, 6664], [206, 10253], [226, 13753], [246, 16980], [266, 20562], [286, 24463], [306, 27959], [326, 31383], [346, 34934], [366, 38869], [386, 42517], [406, 46169], [426, 48900], [446, 50200]]);
  // colour script: rows y = 16,90,160,215,255 (sky) 290,470,540,620,700 (ground), sRGB
  const C = [[138, '160,154,152 152,150,152 150,152,156 154,153,157 146,144,148 140,136,138 124,110,100 108,96,86 80,68,62 74,60,52'], [146, '162,154,152 149,146,150 145,148,152 151,149,155 143,142,147 138,135,139 112,102,98 98,88,82 70,60,59 67,54,49'],
  [166, '162,156,157 158,151,152 150,148,150 142,136,136 120,112,114 74,65,60 64,57,58 60,52,52 52,44,45 49,40,38'], [186, '141,138,141 146,139,144 144,138,141 134,124,124 122,112,109 92,83,82 52,49,54 58,51,53 57,50,55 56,50,53'],
  [206, '130,126,126 141,137,138 140,139,136 137,133,128 128,122,121 92,85,86 64,58,61 57,49,52 47,41,44 50,44,46'], [226, '136,131,133 142,135,134 143,134,128 143,134,132 132,124,122 80,75,78 58,54,59 55,50,53 56,50,53 47,42,44'],
  [246, '122,116,117 134,129,125 138,130,124 130,122,120 105,100,102 80,76,80 60,58,62 54,50,54 40,36,41 27,25,30'], [266, '133,128,130 135,128,126 136,128,123 128,120,117 105,100,102 72,67,71 59,53,55 55,50,53 45,39,42 38,31,32'],
  [286, '118,108,106 128,118,112 138,126,119 132,121,117 110,102,100 76,71,74 62,57,57 55,49,52 49,42,46 44,36,36'], [306, '138,131,132 152,142,138 151,143,137 136,127,121 115,106,104 88,80,80 56,52,56 50,45,48 43,38,41 30,26,32'],
  [326, '154,145,149 166,157,152 161,151,145 153,144,138 143,134,130 92,84,84 70,65,69 52,50,55 46,43,49 46,42,46'], [346, '134,126,120 136,128,119 142,133,126 140,132,125 126,117,112 96,88,86 60,59,62 54,50,54 44,41,46 31,27,32'],
  [366, '143,138,141 162,152,146 157,148,142 150,141,137 118,111,110 94,88,90 69,66,69 55,52,57 48,46,51 32,32,37'], [386, '151,145,144 162,153,146 152,143,137 151,142,136 140,131,129 112,104,107 74,70,75 61,58,64 43,42,46 36,34,40'],
  [406, '150,143,141 160,150,146 160,149,144 152,143,138 134,124,121 112,103,104 82,76,79 70,64,68 60,54,58 52,47,51'], [426, '143,138,141 148,141,141 160,152,148 162,152,147 156,146,142 136,126,124 112,105,107 106,99,102 84,78,82 72,68,73'], [446, '150,146,148 152,147,148 158,152,150 160,152,149 152,146,144 140,134,134 122,117,119 112,107,110 100,95,98 92,88,92']]
    .map(([f, s]) => [f, s.trim().split(/[ ,]+/).map(Number)]);
  const col = track(C);
  // walls: X0,X1,top,kind(0 wall,1 tower w/ lit right edge,2 plain tower,3 gatehouse,4 pale wall)
  const WALL = [[1310, 2195, 190, 0], [2310, 2985, 194, 0], [2995, 3760, 212, 4], [4100, 6300, 290, 5], [6760, 8560, 288, 5], [8620, 9705, 216, 0], [9790, 10140, 208, 0], [10190, 10610, 216, 0], [10660, 11760, 262, 5], [11840, 12680, 202, 0], [12730, 13070, 202, 0], [13120, 16600, 262, 5], [16600, 24000, 258, 6],
  [1165, 1312, 96, 1], [2190, 2312, 100, 1], [2940, 2990, 198, 2], [6210, 6292, 188, 1], [6340, 6625, 168, 3], [6655, 6785, 184, 1], [8540, 8612, 178, 1], [9700, 9795, 152, 2], [10130, 10195, 164, 2], [10600, 10665, 168, 2], [11755, 11842, 168, 2], [12670, 12735, 162, 2], [13060, 13130, 160, 2], [14930, 15010, 204, 2], [15160, 15290, 196, 2], [15320, 15400, 212, 2], [15420, 15480, 198, 2]];
  // fires: f0,x0,y0, f1,x1,y1, width, height, strength
  const FIRE = [[176, 822, 455, 181, 73, 452, 250, 62, 1], [191, 1160, 655, 196, 240, 694, 250, 60, .8], [206, 1668, 694, 211, 338, 702, 290, 64, .9], [201, 1240, 412, 206, 830, 414, 62, 30, .55], [226, 1290, 462, 231, 734, 467, 92, 60, .55, 1.0], [231, 734, 467, 236, 157, 470, 110, 56, .6], [236, 1190, 492, 241, 407, 494, 130, 52, .95], [246, 411, 411, 251, 44, 411, 52, 40, .6], [246, 1177, 403, 256, 339, 411, 80, 50, .75], [251, 1153, 592, 256, 177, 592, 190, 70, 1], [256, 1700, 612, 261, 709, 613, 130, 50, .9], [266, 1350, 411, 271, 931, 413, 96, 48, .75],
  [276, 1437, 600, 281, 131, 574, 370, 200, 1.15], [281, 1886, 610, 286, 600, 604, 350, 130, 1.1], [296, 1132, 415, 301, 700, 418, 70, 30, .5], [311, 2100, 516, 316, 1104, 518, 220, 84, 1], [316, 1104, 518, 321, 105, 522, 240, 80, .0], [326, 1040, 468, 331, 339, 480, 230, 56, 1], [341, 2100, 690, 346, 890, 694, 270, 70, 1], [353.5, 1090, 632, 356, 383, 628, 280, 130, 1.1], [366, 1036, 415, 371, 560, 420, 60, 18, .5], [366, 1900, 637, 371, 838, 637, 350, 140, 1.1], [376, 1080, 408, 381, 700, 412, 60, 16, .5],
  [391, 1900, 617, 396, 995, 620, 240, 80, 1, 1.75], [408.5, 1200, 590, 413.5, 190, 648, 260, 70, 1], [416, 1201, 475, 426, 314, 622, 80, 30, 1], [429, 1150, 705, 434, 360, 735, 190, 60, .9], [436, 1265, 448, 446, 730, 640, 76, 26, .9], [421, 1250, 455, 436, 420, 560, 34, 14, .5], [426, 1010, 560, 436, 380, 660, 40, 16, .4]];
  // plumes: f, x at base, yBase, yTop, lean(px/px, + = top shifts right), halfwidth, darkness, vx per f, rgb
  const PL = [[166, 1190, 190, -60, .1, 150, .55, -44, 0], [176, 790, 440, -80, .02, 120, .5, -110, 1], [181, 1180, 420, -60, -.62, 130, .85, -88, 0], [186, 590, 420, -60, -.3, 150, .25, -80, 0], [191, 420, 400, -40, .05, 120, .6, -40, 0], [186, 1330, 300, -80, -.2, 110, .5, -80, 0], [193.5, 780, 690, 60, -.5, 130, .7, -180, 2], [196, 720, 290, -60, .15, 150, .6, -55, 0], [201, 250, 300, -60, -.1, 130, .55, -50, 0], [201, 660, 330, -40, -.25, 100, .55, -50, 0], [203, 1130, 330, -60, -.1, 130, .6, -60, 0], [209, 880, 700, -80, -.30, 135, .75, -266, 2],
  [214, 520, 250, -60, .2, 130, .45, -60, 0], [226, 1190, 470, -60, -.05, 110, .85, -112, 0], [231, 640, 440, -60, -.32, 130, .55, -112, 0], [228, 640, 260, -60, .1, 140, .4, -60, 0], [236, 160, 460, -60, -.1, 120, .65, -112, 2], [238.5, 798, 490, -80, -.65, 150, .7, -157, 2], [241, 830, 300, -80, .05, 70, .45, -80, 0], [246, 700, 300, -60, -.1, 110, .45, -80, 0], [253, 770, 590, -80, -.45, 110, .65, -195, 2], [256, 760, 280, -60, .3, 130, .5, -60, 0], [261, 700, 600, 200, -.1, 60, .5, -200, 2], [264, 420, 250, -60, .4, 150, .45, -60, 0], [271, 900, 260, -70, .2, 160, .45, -60, 0],
  [277.25, 1090, 590, -80, .02, 190, 1.1, -261, 3], [284, 1120, 580, -80, -.12, 150, .7, -255, 2], [291, 700, 230, -80, -.2, 190, .7, -70, 0], [299, 760, 230, -80, -.35, 190, .6, -70, 0], [306, 900, 250, -80, -.55, 170, .7, -60, 0], [311, 780, 240, -60, -.6, 170, .6, -60, 0], [316, 1100, 500, -80, .05, 150, 1.1, -190, 3], [321, 60, 500, -80, .1, 150, .85, -170, 3], [323, 900, 260, 40, 0, 190, .3, -70, 0], [331, 1180, 260, -60, -.35, 170, .75, -80, 0], [336, 760, 260, -60, -.4, 160, .7, -80, 0], [341, 520, 250, -60, -.3, 150, .65, -60, 0], [341, 1130, 270, -50, -.4, 140, .55, -80, 0], [346, 860, 690, -90, 0, 190, .75, -130, 2], [349, 340, 270, -60, -.3, 130, .5, -60, 0], [353.5, 1050, 620, -80, -.35, 170, .45, -200, 2],
  [361, 1010, 250, -60, -.45, 140, .6, -56, 0], [366, 940, 250, -60, -.3, 130, .6, -56, 0], [361, 530, 260, -40, -.2, 120, .5, -56, 0], [371, 1180, 250, -40, -.3, 110, .5, -60, 0], [371, 560, 300, -90, .1, 200, .65, -110, 2], [376, 900, 250, -60, -.5, 130, .6, -50, 0], [381, 640, 260, -50, -.3, 120, .6, -56, 0], [386, 900, 260, -60, -.35, 130, .65, -60, 0], [391, 840, 250, -60, -.4, 120, .6, -50, 0], [396, 980, 620, -80, .0, 150, .75, -150, 0], [401, 700, 260, -60, -.2, 160, .4, -60, 0], [406, 760, 270, -40, .1, 150, .45, -60, 0], [412, 900, 560, 100, .1, 70, .4, -200, 2], [411, 900, 300, -60, 0, 140, .4, -60, 0], [416, 1220, 440, 100, .05, 60, .6, -90, 2], [421, 800, 440, -60, .1, 110, .85, -90, 2], [426, 380, 420, -60, .0, 150, .7, -80, 2], [431, 700, 660, -80, .02, 190, .55, -60, 2], [438, 560, 420, 30, .1, 110, .35, -50, 0], [421, 1100, 400, 100, 0, 120, .35, -80, 0]];
  const NP = 7, NF = 4, NW = 14, ND = 30;
  const U = { f: { value: 0 }, sw: { value: 0 }, sn: { value: 0 }, yo: { value: 0 }, rub: { value: 1 }, hz: { value: 0 }, rows: { value: [...Array(10)].map(() => new THREE.Vector3()) },
    pA: { value: [...Array(NP)].map(() => new THREE.Vector4()) }, pB: { value: [...Array(NP)].map(() => new THREE.Vector4()) }, fA: { value: [...Array(NF)].map(() => new THREE.Vector4()) }, fB: { value: [...Array(NF)].map(() => new THREE.Vector4()) }, dA: { value: [...Array(ND)].map(() => new THREE.Vector4()) }, dB: { value: [...Array(ND)].map(() => new THREE.Vector3()) }, dk: { value: 1 }, wA: { value: [...Array(NW)].map(() => new THREE.Vector4()) } };
  let soft, rt, rt2, bh, bv, comp;
  return {
    name: 'battle', order: 5, from: 138, to: 447,
    build() {
      rt = makeRT(1280, 720);
      soft = new FSQ(`uniform float f,sw,sn,yo,rub,hz;uniform vec3 rows[10];uniform vec4 pA[${NP}],pB[${NP}],fA[${NF}],fB[${NF}],wA[${NW}],dA[${ND}];uniform vec3 dB[${ND}];uniform float dk;
      const float RY[10]=float[10](16.,90.,160.,215.,255.,290.,470.,540.,620.,700.);
      vec3 grad(float y){vec3 c=rows[0];for(int i=0;i<9;i++)c=mix(c,rows[i+1],smoothstep(RY[i],RY[i+1],y));return c;}
      float shx(float y){return sw+(sn-sw)*(y-265.)/290.;}
      vec3 plumes(vec3 c,vec2 p,float y,bool front){for(int i=0;i<${NP};i++){vec4 a=pA[i],b=pB[i];if(a.w<=0.)continue;if((b.z>=1.5)!=front)continue;float up=(a.y-y);float span=a.y-a.z;float t=sat(up/span);
        float wx=b.x*(b.z>2.5?mix(.80,1.15,t):(b.z>1.5?mix(.50,1.05,smoothstep(0.,.8,t)):.34+.66*smoothstep(0.,.8,t)));vec2 q=vec2((p.x-a.x)*.0052,y*.0052);
        float d1=fbm2(q*.9+vec2(b.w*7.1,f*.018),3)-.5,d2=fbm2(q*2.1+vec2(b.w*3.7,f*.03+5.),4)-.5;float lob=abs(fbm2(q*2.6+vec2(b.w*1.3,f*.03),3)-.5);
        float xc=a.x+b.y*up+sin(up*.009+b.w)*wx*.28;float d=abs(p.x-xc+d1*wx*2.0)/wx;
        float fk=b.z>2.5?.45:1.;float m=smoothstep(1.12,.42,d+(d2*.5-lob*.5)*fk)*smoothstep(-16.,60.,up)*smoothstep(1.5,.8,t+d2*.3);
        vec3 dk=b.z<.5?vec3(66.,63.,68.):(b.z<1.5?vec3(96.,91.,82.):(b.z<2.5?vec3(94.,88.,82.):vec3(38.,31.,31.)));
        vec3 lt=b.z<.5?vec3(134.,126.,126.):(b.z<2.5?vec3(146.,136.,124.):vec3(96.,82.,76.));
        float lit=sat(.42+d2*1.1+lob*.5+(p.x-xc)/wx*.30-.22*sat(.4-t));vec3 s=mix(dk,lt,lit);
        c=mix(c,s,m*min(a.w*1.12,1.)*(a.w>1.?.96:.92));}return c;}
      float bell(float x,float w){return exp(-x*x/(w*w));}
      void main(){vec2 p=vec2(vUv.x*1276.,(1.-vUv.y)*720.);float y=p.y-yo;vec3 sky,c;
       // --- sky & cloud
       float yy=clamp(y,0.,255.);sky=grad(min(y,250.));
       float cx=(p.x+sw*.62);
       float n=fbm2(vec2(cx*.0016,y*.0040+f*.0012),4);float n2=fbm2(vec2(cx*.0042+31.,y*.0085-f*.002),5);
       float cl=((n-.5)*2.0+(n2-.5)*.9)*mix(1.,.62,dk);
       sky*=1.06+cl*.34;sky=mix(sky,vec3(214.,199.,188.),sat(cl*1.35-.10)*.74*smoothstep(320.,90.,y));
       sky+=vec3(50.,46.,44.)*smoothstep(560.,1240.,p.x)*smoothstep(330.,70.,y)*smoothstep(292.,304.,f)*smoothstep(398.,384.,f)*(.55+.9*sat(.5+cl));sky=mix(sky,vec3(116.,121.,133.),sat(-cl*1.35-.02)*.60);sky=mix(sky,vec3(126.,133.,147.),smoothstep(.50,.68,fbm2(vec2(cx*.0013+9.,y*.003),3))*.40*smoothstep(260.,20.,y));
       // drifting smoke bank in front of the sky
       float sx=p.x+sw*.97;float sm=fbm2(vec2(sx*.0026,y*.0048-f*.004),5)+.28*(fbm2(vec2(sx*.0095,y*.013-f*.01),4)-.5);
       float bank=smoothstep(.50,.70,sm)*smoothstep(-60.,90.,y)*(1.-.35*hz);sky=mix(sky,mix(vec3(95.,89.,91.),vec3(132.,122.,118.),sat((sm-.5)*3.2)),bank*.62*(1.-dk));
       {vec3 ds=vec3(0);float wob=fbm2(vec2((p.x+sw)*.006,y*.010-f*.006),4)-.5;float wob2=fbm2(vec2((p.x+sw)*.015,y*.022-f*.012),4)-.5;vec2 wp=vec2(wob*70.+wob2*26.,wob2*38.);for(int i=0;i<${ND};i++){vec4 a=dA[i];if(a.z<=0.)break;vec2 q=(vec2(p.x,y)+wp-a.xy)/a.zw;ds+=dB[i]*exp(-dot(q,q));}ds=mix(vec3(dot(ds,vec3(.3,.6,.1))),ds,.55);ds=clamp(ds,vec3(-30.),vec3(mix(12.,25.,smoothstep(150.,166.,f))));sky+=ds*dk*1.5*(1.+wob2*1.1+wob*.5);}
       
       c=sky;
       // --- far smoke & plumes behind the wall
       c=plumes(c,p,y,false);
       // --- walls
       float bx=16.;float X=p.x+sw;float wn=fbm2(vec2(X*.008,y*.02),4);
       for(int i=0;i<${NW};i++){vec4 w=wA[i];if(w.w<0.)continue;float k=w.w;float top=w.z;
        if(k<.5||k==4.)top+=smoothstep(.35,.65,abs(fract(X/38.)-.5)*2.)*4.;if(k>=5.)top+=(fbm2(vec2(X*.0035,k),4)-.5)*(k>5.5?26.:34.);float by=k>=5.?17.:9.;
        float wid=(k==1.||k==2.)?mix(6.,-3.,smoothstep(top+30.,top+44.,y)):0.;float mx=smoothstep(w.x-bx-wid,w.x+bx-wid,X)*smoothstep(w.y+bx+wid,w.y-bx+wid,X);float my=smoothstep(top-by,top+by,y);
        vec3 wc=vec3(62.,59.,66.);if(k==4.)wc=vec3(98.,93.,92.);if(k==5.)wc=vec3(72.,71.,78.);if(k==6.)wc=vec3(102.,102.,108.);if(k==2.)wc=vec3(66.,64.,72.);if(k==1.)wc=vec3(64.,60.,66.);
        float depth=smoothstep(top,top+140.,y);wc*=.92+.22*(wn-.5)*2.*.5;wc=mix(wc,vec3(92.,87.,88.),(1.-depth)*.22+hz*.25);{float bl=vn2(vec2(X*.011+k*3.,y*.018));wc*=.78+.2*bl;wc=mix(wc,vec3(128.,116.,100.),smoothstep(.66,.86,vn2(vec2(X*.0062+k*7.,y*.012+2.)))*(k<1.5||k==4.?.42:.12));}
        if(k==1.){float e=smoothstep(w.y-72.,w.y-30.,X);wc=mix(wc,vec3(172.,155.,139.),e*.78*smoothstep(w.z+20.,w.z+56.,y));float cap=bell(y-(w.z+44.),9.);wc=mix(wc,vec3(44.,41.,46.),cap*.45);}
        if(k==3.){ // gatehouse: stepped roof + dark door
          float m1=smoothstep(w.x+10.,w.x+60.,X)*smoothstep(w.y-10.,w.y-60.,X)*smoothstep(150.,164.,y);
          float m2=smoothstep(w.x-20.,w.x+20.,X)*smoothstep(w.y+20.,w.y-20.,X)*smoothstep(196.,206.,y)*smoothstep(244.,232.,y);
          float m3=smoothstep(w.x+16.,w.x+50.,X)*smoothstep(w.y-16.,w.y-50.,X)*smoothstep(224.,236.,y);
          mx=1.;my=max(m1*.95,max(m2,m3));wc=vec3(54.,54.,58.);float door=bell(X-(w.x+w.y)*.5,56.)*smoothstep(300.,330.,y)*smoothstep(470.,430.,y);wc=mix(wc,vec3(58.,72.,74.),door*.5);
          float m4=smoothstep(w.x-40.,w.x,X)*smoothstep(w.y+40.,w.y,X)*smoothstep(300.,312.,y);my=max(my,m4*.9);}
        c=mix(c,wc,mx*my*smoothstep(700.,420.,y));}
       // --- ground
       float gy=k2();}`.replace('float gy=k2();}', `
       float hor=mix(436.,266.,hz);vec3 g=grad(clamp(y,290.,720.));
       float gx=p.x+shx(y);float per=.35+1.1*sat((y-260.)/400.);
       float st=fbm2(vec2(gx*.0016/per,y*.05/per),4)-.5,st2=fbm2(vec2(gx*.0052/per,y*.075/per+40.),4)-.5;
       g*=1.+(st*.75+st2*.55)*mix(1.,.45,smoothstep(396.,412.,f));
       float edge=0.;
       for(int r=0;r<8;r++){float fr=float(r);float ry=mix(424.,306.,hz)+fr*fr*mix(3.2,4.4,hz)+fr*mix(15.,21.,hz);float sc=.46+.19*fr;float S=shx(ry+8.);
        float xx=(p.x+S)/(sc*(150.+26.*fr));
        float h=pow(vn2(vec2(xx,fr*7.3)),1.6)*.75+vn2(vec2(xx*2.7,fr*3.1+9.))*.38-.1;
        float top=ry-h*50.*sc;float m=smoothstep(top-13.*sc-4.,top+16.*sc+4.,y);if(m<=0.)continue;
        float d=(y-top)/(34.*sc);float tn=fbm2(vec2(xx*2.1,y*.028/sc+fr*5.),3);float pick=vn2(vec2(xx*1.45+3.,fr*5.7));
        vec3 base=grad(clamp(ry+20.,300.,720.));vec3 bd=mix(vec3(20.,18.,22.),base*1.10,sat(.44+d*.30+(tn-.5)*1.9));bd=mix(bd,base*1.06,.42*(1.-fr/8.));
        float chip=vn2(vec2(xx*6.3,y*.05/sc+fr));float lit=exp(-d*d*1.0)*smoothstep(.58,.86,pick+(chip-.5)*.5)*smoothstep(.1,.45,h);vec3 pale=mix(vec3(122.,106.,90.),vec3(182.,162.,138.),vn2(vec2(xx*3.3,fr)));
        vec3 rc=mix(bd,pale,lit*.82);
        g=mix(g,rc,m*rub*smoothstep(3.2,.9,d)*.86);}
       float gm=smoothstep(hor-mix(46.,16.,hz),hor+mix(40.,22.,hz),y+(fbm2(vec2(gx*.006,3.),3)-.5)*46.*rub);
       // hazy middle distance between the wall foot and the rubble
       {float mx=p.x+sw*1.12;float clut=fbm2(vec2(mx*.0062,y*.016),4)-.5,cl2=fbm2(vec2(mx*.019,y*.034+7.),4)-.5;vec3 mid=mix(vec3(72.,70.,76.),grad(clamp(y,290.,540.)),.45);mid*=1.+clut*.55+cl2*.45;mid=mix(mid,vec3(124.,113.,104.),smoothstep(.16,.36,cl2+clut*.5)*.38);float mm=smoothstep(296.,352.,y+clut*40.)*(1.-hz);c=mix(c,mid*.94,mm*.72);}
       c=mix(c,g,gm);
       c=plumes(c,p,y,true);
       // --- fires (with glow and embers)
       for(int i=0;i<${NF};i++){vec4 a=fA[i],b=fB[i];if(b.x<=0.)continue;vec2 d=vec2(p.x-a.x,p.y-a.y);float w=a.z*.5,h=a.w;
        float fl=fbm2(vec2(d.x/w*2.2+b.y*9.,d.y/h*1.6+f*.11),4);
        float up=-d.y/h;float wid=w*(1.-.62*sat(up)+.1);float body=smoothstep(1.08,.35,abs(d.x)/wid)*smoothstep(-.16,.04,up)*smoothstep(.42+1.1*fl,.0,up);
        float glow=exp(-dot(d/vec2(w*1.55,h*1.5+26.),d/vec2(w*1.55,h*1.5+26.))*1.4);
        float gr=exp(-pow(d.x/(w*1.7),2.))*exp(-pow(max(d.y,-d.y*2.)/60.,2.));
        c+=vec3(88.,38.,16.)*glow*b.x*.70;c+=vec3(60.,24.,8.)*gr*b.x*.22;
        vec3 fc=mix(vec3(226.,108.,58.),vec3(255.,206.,158.),sat(body*1.15-.12+(.2-up)*.5));c=mix(c,fc,sat(body*1.25)*b.x);}
       outColor=vec4(s2l(max(c,vec3(0))/255.),1.);}`), U);
      rt2 = makeRT(1280, 720);
      bh = new FSQ(`uniform sampler2D t;uniform float hz;void main(){float y=(1.-vUv.y)*720.;float L=mix(7.,mix(13.,40.,hz),smoothstep(150.,330.,y));L+=15.*smoothstep(430.,720.,y);vec3 c=vec3(0);float W=0.;for(int i=-10;i<=10;i++){float x=float(i)/10.;float w=1.-.75*x*x;c+=texture(t,vUv+vec2(x*L/1276.,0.)).rgb*w;W+=w;}outColor=vec4(c/W,1.);}`, { t: { value: rt.texture }, hz: U.hz });
      bv = new FSQ(`uniform sampler2D t;void main(){vec3 c=vec3(0);float W=0.;for(int i=-6;i<=6;i++){float x=float(i)/6.;float w=exp(-x*x*2.2);c+=texture(t,vUv+vec2(0.,x*10./720.)).rgb*w;W+=w;}outColor=vec4(c/W,1.);}`, { t: { value: rt2.texture } });
      comp = new FSQ(`uniform sampler2D t;uniform float a;void main(){outColor=vec4(texture(t,vUv).rgb,a);}`, { t: { value: rt.texture }, a: { value: 1 } }, { transparent: true, blending: THREE.NormalBlending });
    },
    render(f, out) {
      const { renderer } = ctx; U.f.value = f; U.sw.value = Sw(f); U.sn.value = Sn(f); const c = col(f); for (let i = 0; i < 10; i++) U.rows.value[i].fromArray(c, i * 3);
      U.yo.value = _yo(f); { const dk = ss(404, 396, f) * ss(141, 147, f); U.dk.value = dk; let k = 0; if (dk > 0) for (const d of SKY) { const x = d[0] - U.sw.value; if (x > -d[2] * 2.2 && x < 1276 + d[2] * 2.2 && k < ND) { U.dA.value[k].set(x, d[1], d[2], d[3]); U.dB.value[k].set(d[4], d[5], d[6]); k++; } } for (; k < ND; k++) U.dA.value[k].set(0, 0, 0, 0); } U.rub.value = lerp(1, .42, ss(322, 350, f)) * ss(140, 154, f); U.hz.value = ss(300, 340, f);
      const act = PL.map((p, i) => ({ p, i, x: p[1] + p[7] * (f - p[0]), dt: f - p[0] })).filter(o => o.x > -o.p[5] * 2.4 && o.x < 1276 + o.p[5] * 2.4 && Math.abs(o.dt) < 14).sort((a, b) => Math.abs(a.dt) - Math.abs(b.dt)).slice(0, NP);
      for (let k = 0; k < NP; k++) { const o = act[k]; if (!o) { U.pA.value[k].set(0, 0, 0, 0); continue; } const p = o.p, e = ss(14, 8, Math.abs(o.dt)) * (p[8] >= 1 ? 1 : 1 - U.dk.value * .20); U.pA.value[k].set(o.x, p[2], p[3], p[6] * e); U.pB.value[k].set(p[5], p[4], p[8], o.i * 1.37); }
      const fa = FIRE.map((q, i) => { const t = (f - q[0]) / (q[3] - q[0]); return { q, i, x: lerp(q[1], q[4], t), y: lerp(q[2], q[5], t), t }; }).filter(o => o.q[8] > 0 && o.t > -1.15 && o.t < (o.q[9] || 2.08) && o.x > -o.q[6] * 1.4 && o.x < 1276 + o.q[6] * 1.4).slice(0, NF);
      for (let k = 0; k < NF; k++) { const o = fa[k]; if (!o) { U.fB.value[k].set(0, 0, 0, 0); continue; } U.fA.value[k].set(o.x, o.y + o.q[7] * .28, o.q[6], o.q[7] * 1.32); U.fB.value[k].set(o.q[8], o.i * .731, 0, 0); }
      const w0 = U.sw.value - 120, w1 = U.sw.value + 1400; let k = 0; for (const w of WALL) if (w[1] > w0 && w[0] < w1 && k < NW) U.wA.value[k++].fromArray(w); for (; k < NW; k++) U.wA.value[k].set(0, 0, 0, -1);
      soft.render(renderer, rt); bh.render(renderer, rt2); bv.render(renderer, rt); comp.u.a.value = ss(138, 149, f); comp.render(renderer, out);
    },
    post(f) { return { bloom: .05, th: .75, vig: .16, grain: .008 }; }
  };
}
import { track as _t } from './engine.js';
const _yo = _t([[138, 0], [401, 0], [406, 4], [411, 18], [416, 44], [421, 84], [426, 130], [431, 200], [436, 280], [441, 350], [446, 420]]);
