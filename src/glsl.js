// Shared GLSL helpers (WebGL2 / GLSL ES 3.00). Prepend with `${GLSL}`.
export const GLSL = /* glsl */`
#define PI 3.14159265359
#define sat(x) clamp(x,0.0,1.0)
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float h31(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
vec2 h22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
vec3 h33(vec3 p3){p3=fract(p3*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gn3(vec3 p){vec3 i=floor(p),f=fract(p);vec3 u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(o) dot(h33(i+o)*2.-1.,f-o)
 return mix(mix(mix(G(vec3(0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),
            mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);
 #undef G
}
float fbm2(vec2 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn2(p);n+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;a*=.5;}return s/n;}
float fbm3(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn3(p);n+=a;p=p*2.03+vec3(17.1,3.7,9.2);a*=.5;}return s/n;}
float gfbm3(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*gn3(p);p=p*2.03+vec3(17.1,3.7,9.2);a*=.5;}return s;}
float ridge3(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){float v=1.-abs(gn3(p))*1.9;s+=a*v*v;n+=a;p=p*2.07+vec3(5.1,13.7,2.2);a*=.5;}return s/n;}
// voronoi: x=F1, y=F2, z=cell id
vec3 voro2(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h22(i+g);vec2 r=g+o-f;float d=dot(r,r);
  if(d<a){b=a;a=d;id=h21(i+g+7.7);}else if(d<b)b=d;}
 return vec3(sqrt(a),sqrt(b),id);}
vec3 voro3(vec3 p){vec3 i=floor(p),f=fract(p);float a=8.,b=8.,id=0.;
 for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z);vec3 o=h33(i+g);vec3 r=g+o-f;float d=dot(r,r);
  if(d<a){b=a;a=d;id=h31(i+g+7.7);}else if(d<b)b=d;}
 return vec3(sqrt(a),sqrt(b),id);}
vec3 s2l(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}   // sRGB display value -> linear
vec3 s8(float r,float g,float b){return s2l(vec3(r,g,b)/255.);}                          // 0..255 sRGB -> linear
float smin(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
export const FSQ_VERT = /* glsl */`
out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
