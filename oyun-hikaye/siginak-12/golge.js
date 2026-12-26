// Bütün gölgelendiriciler. Koordinatlar: x sağ, y içeri, z yukarı (metre).
const BAS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const GUR=`
float h1(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float gur(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return gur(p)*.53+gur(p*2.03+7.)*.27+gur(p*4.1+3.)*.14+gur(p*8.3)*.06;}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+17.3),h1(p+41.7));}
`;
// ---- sahne ----
const KOSE=`uniform mat4 uVP;uniform float uT,uPS;uniform vec3 uBmin,uBmax;uniform vec2 uV;
vec4 izdus(vec3 p){vec4 q=uVP*vec4(p,1.);if(uPS>0.){vec2 g=uV*.5;q.xy=floor(q.xy/q.w*g+.5)/g*q.w;}return q;}`;
export const VS_ESYA=BAS+KOSE+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;
out vec3 vP,vN;out vec2 vU;out vec2 vM;
void main(){vP=mix(uBmin,uBmax,aP.xyz);vN=aN.xyz;vU=aU;float b=floor(aP.w*65535.+.5);vM=vec2(mod(b,2.),floor(b*.5)/20.);gl_Position=izdus(vP);}`;
export const VS_ORG=BAS+KOSE+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aA;layout(location=4) in vec4 aB;
uniform vec3 uOlc;out vec3 vP,vN,vC,vA,vB,vL;out float vCi;flat out float vM;
void main(){vec3 p=mix(uBmin,uBmax,aP.xyz);vL=p;vM=floor(aP.w*65535.+.5);vN=aN.xyz;vP=p;vC=aC.rgb*aC.rgb;vA=aA.rgb*aA.rgb*aA.rgb*uOlc.x;vB=aB.rgb*aB.rgb*aB.rgb*uOlc.y;vCi=aA.a*aA.a*aA.a*uOlc.z;gl_Position=izdus(p);}`;
// iskeletli kişi: yüz baş yerelinde biçimlenir, sonra 16 kemikle taşınır, ışığı izgaradan alır
export const VS_KISI=BAS+`precision highp sampler3D;
`+KOSE+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aF;layout(location=4) in vec4 aG;layout(location=5) in uvec4 aK;layout(location=6) in vec4 aW;
uniform mat4 uKm[16];uniform vec3 uNk,uIo,uIlo,uIb,uLamba;uniform float uIa,uHs;uniform vec4 uYz[3];uniform sampler3D tIA,tIB;uniform int uYuz;uniform vec3 uBoya;
out vec3 vP,vN,vC,vA,vB,vL;out float vCi;flat out float vM;
vec2 don(vec2 a,float t){float c=cos(t),s=sin(t);return vec2(a.x*c-a.y*s,a.x*s+a.y*c);}
void main(){vec3 p=mix(uBmin,uBmax,aP.xyz),n=aN.xyz;vL=p;vM=floor(aP.w*65535.+.5);
 if(uYuz==1){
  if(dot(aF,vec4(1))+dot(aG,vec4(1))>.003||vM==6.){
   vec3 q=(p-uNk)/uHs,k=n;float sx=q.x<0.?-1.:1.,ax=abs(q.x);
   float t=uYz[0].x*aF.x;q.yz=don(q.yz-vec2(0.,-.01),-t)+vec2(0.,-.01);k.yz=don(k.yz,-t);
   float yu=uYz[0].y*aG.y;q.x*=1.-(yu>0.?.34:.13)*yu;q.y+=max(yu,0.)*.0055;
   float ko=uYz[0].z*aG.x;q.z+=ko*.0062;q.x+=sx*max(ko,0.)*.0036;q.y-=abs(ko)*.0022;q.z+=uYz[0].w*.0046*aG.z;
   q.z+=uYz[1].z*.0034*aG.w;q.y+=uYz[1].z*.0016*aG.w;
   float ka=mix(uYz[1].x,uYz[1].y,smoothstep(.012,.052,ax))*aF.w;q.z+=ka*.0078;q.x-=sx*max(-uYz[1].x,0.)*aF.w*.0032*smoothstep(.05,.015,ax);
   vec3 ec=vec3(sx*.0322,.0765,.0068),e=q-ec;
   if(vM==6.){e.yz=don(e.yz,uYz[2].z);e.xy=don(e.xy,uYz[2].y);k.yz=don(k.yz,uYz[2].z);k.xy=don(k.xy,uYz[2].y);}
   else{float g=-uYz[2].x*aF.y+uYz[1].w*aF.z;e.yz=don(e.yz,g)*(1.+.035*min(abs(g)*3.,1.));k.yz=don(k.yz,g);}
   p=uNk+(ec+e)*uHs;n=k;}
  p+=vec3(p.x*.03,.0085,.0045)*uYz[2].w*aN.w;}
 mat4 M=uKm[aK.x]*aW.x+uKm[aK.y]*aW.y+uKm[aK.z]*aW.z+uKm[aK.w]*aW.w;p=(M*vec4(p,1.)).xyz;n=normalize(mat3(M)*n);
 // ışık ızgarası: 6 yön
 vec3 g=(p+n*.05-uIlo)/uIa+.5;g=clamp(g,vec3(.5),uIb-.5)/uIb;vec3 w=n*n,A=vec3(0),B=vec3(0);float C=0.;
 for(int i=0;i<3;i++){float q=float(i*2+(n[i]<0.?1:0));vec3 u=vec3(g.xy,(q+g.z)/6.);vec4 a=texture(tIA,u);vec3 b=texture(tIB,u).rgb;A+=w[i]*a.rgb*a.rgb*a.rgb;C+=w[i]*a.a*a.a*a.a;B+=w[i]*b*b*b;}
 vec3 l=uLamba-p;float ao=aC.a;
 vA=A*uIo.x/(dot(l,l)+.05)*mix(.35,1.,ao);vB=B*uIo.y*ao;vCi=C*uIo.z*ao;
 vN=n;vP=p;vC=aC.rgb*aC.rgb*(vM==1.||vM==6.?vec3(1):uBoya);gl_Position=izdus(p);}`;
// kişilerin gölgesi: kemik başına bir kapsül; lamba için 6 yüz, tavan ışığı için 1
export const VS_GOLGE=BAS+`layout(location=0) in vec3 aD;layout(location=1) in vec4 aA;layout(location=2) in vec4 aB;uniform mat4 uVP;
void main(){vec3 e=aB.xyz-aA.xyz;float l=length(e);e=l>1e-4?e/l:vec3(0,0,1);vec3 x=normalize(cross(e,abs(e.z)<.9?vec3(0,0,1):vec3(1,0,0))),y=cross(e,x);vec4 u=aD.z>0.?aB:aA;gl_Position=uVP*vec4(u.xyz+(x*aD.x+y*aD.y+e*aD.z)*u.w,1.);}`;
export const FS_GOLGE=BAS+`void main(){}`;
const YUZEY=GUR+`
uniform vec3 uG,uRA,uRB,uRC,uLamba,uTup,uKir;uniform float uT,uPS,uIsik,uDet,uId,uDol;uniform int uMal;
precision highp sampler2DShadow;uniform sampler2DShadow tG;uniform mat4 uTv;uniform float uGk;
float ornek(vec2 u,vec2 k,float z,float r,float ac){float s=0.;for(int i=0;i<8;i++){float a=float(i)*2.4+ac,q=sqrt((float(i)+.5)/8.)*r;vec2 v=u+vec2(cos(a),sin(a))*q;v=clamp(v,vec2(.003),vec2(.997));s+=texture(tG,vec3((k+v)*vec2(.25,.5),z));}return 1.-s/8.;}
// x: lambanın, y: tavan ışığının kesilen payı
vec2 golge(vec3 p,vec3 n){if(uGk<=0.)return vec2(0);float ac=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
 vec3 d=p+n*.022-uLamba,a=abs(d);float m=max(a.x,max(a.y,a.z)),f;vec2 u;if(a.x==m){f=d.x>0.?0.:1.;u=vec2(d.y*(d.x>0.?1.:-1.),d.z);}else if(a.y==m){f=d.y>0.?2.:3.;u=vec2(d.x*(d.y>0.?-1.:1.),d.z);}else{f=d.z>0.?4.:5.;u=vec2(d.x,d.y*(d.z>0.?-1.:1.));}
 float N=.06,F=7.,z=(F+N)/(F-N)-2.*F*N/((F-N)*max(m-.03,N));float L=ornek(u/m*.5+.5,vec2(mod(f,4.),floor(f/4.)),z*.5+.5,.017,ac);
 vec4 q=uTv*vec4(p+n*.03,1.);float T=0.;if(q.w>.05){vec2 v=q.xy/q.w;if(max(abs(v.x),abs(v.y))<1.)T=ornek(v*.5+.5,vec2(2.,1.),q.z/q.w*.5+.5-.0004,.035,ac)*smoothstep(1.,.8,max(abs(v.x),abs(v.y)));}
 return vec2(L,T)*uGk;}
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
float D(vec3 n,vec3 h,float a){float d=dot(n,h);d=d*d*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
float gg(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=max(r*r,.012),nl=max(dot(n,l),0.),nv=max(dot(n,v),.03);float k=a*.5+.03;return D(n,h,a)*nl/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));}
// mikro kabartma, malzemeye göre
float mik(vec3 p,float m){
 if(m==1.)return gur(p*520.)*.35+gur(p*230.)*.4;
 if(m==2.)return (sin(p.x*1500.+p.y*900.)*sin(p.z*1500.))*.22+fbm(p*60.)*.9;
 if(m==3.){vec2 q=vec2((p.x+p.y)*92.,p.z*118.);q.y+=abs(fract(q.x)-.5)*1.1;return (abs(sin(q.y*3.1416))*.9+abs(sin(q.x*3.1416))*.7)*2.2;}
 if(m==4.)return fbm(p*150.)*1.4;
 if(m==5.)return gur(p*vec3(420.,420.,70.))*1.3;
 if(m==7.)return gur(p*300.)*.12;
 if(m==10.)return fbm(p*36.)*9.+gur(p*160.)*2.;
 if(m==11.)return fbm(p*42.)*4.;if(m==12.)return fbm(p*vec3(130.,130.,22.))*3.;
 if(m==13.)return gur(p*260.)*1.4+fbm(p*30.)*2.;
 if(m==14.||m==15.)return gur(p*380.)*1.2+sin(p.x*900.)*sin((p.y+p.z)*900.)*.45;
 return 0.;}
vec3 kab(vec3 n,vec3 p,float m,float g){float e=.0011,k=mik(p,m);vec3 d=vec3(mik(p+vec3(e,0,0),m),mik(p+vec3(0,e,0),m),mik(p+vec3(0,0,e),m))-k;d*=.00042*g/e;return normalize(n-(d-n*dot(d,n)));}
// oymacı keskisi: hücrelerin her biri kendi düzlüğüne sahip
vec3 keski(vec3 p,vec3 n,float f,float g){vec3 q=p*f,b=floor(q),en=vec3(0);float m=9.,m2=9.;for(int i=0;i<27;i++){vec3 o=vec3(i%3,(i/3)%3,i/9)-1.;vec3 c=b+o;vec3 r=c+.15+.7*h3(c)-q;float d=dot(r,r);if(d<m){m2=m;m=d;en=c;}else if(d<m2)m2=d;}
 vec3 r=h3(en+3.)-.5;return normalize(n+(r-n*dot(r,n))*g);}
void isle(vec3 alb,vec3 n,vec3 gn,float ro,float met,float isik,float m,vec3 A,vec3 B,float C,vec3 p){
 alb=max(alb,vec3(0));A=max(A,vec3(0));B=max(B,vec3(0));C=max(C,0.);n=dot(n,n)<1e-6?gn:n;
 {vec2 g=golge(p,gn);vec3 l=uLamba-p,t=uTup-p;float d=dot(l,l),e=dot(t,t);A-=g.x*min(A*.9,vec3(.62*max(dot(gn,l)/sqrt(d),.12)/d));B*=1.-g.y*.62*clamp(max(dot(gn,t)/sqrt(e),0.)*1.6,0.,1.);
  if(g.y>0.&&gn.z>.7&&p.z<.1){C*=1.-g.y*.5;A*=1.-g.y*.3;}}
 vec3 v=normalize(uG-p);if(dot(gn,v)<0.){gn=-gn;}
 float me=met;vec3 f0;bool isk=isik>0.;
 if(uMal==1&&!isk&&m!=6.){ // ahşap oyma
  float ek=m==0.?0.:1.;vec3 q=p;vec3 g=vec3(fbm(q*vec3(9.,9.,1.6)),0,0);float w=sin((q.x*1.3+q.y*2.+g.x*.42)*(ek>0.?190.:120.)+q.z*5.);w=smoothstep(-.9,.9,w)*.75+.25*gur(q*vec3(30.,30.,3.));float fi=gur(q*vec3(420.,420.,14.));
  vec3 od=mix(vec3(.36,.17,.065),vec3(.62,.36,.16),w)*(.8+.35*fi);float L=dot(alb,vec3(.3,.6,.1));
  float ka=smoothstep(.2,.62,fbm(q*11.)+.22);vec3 bo=alb*2.*(.7+.45*w);alb=mix(od*(.3+1.3*sqrt(L)),bo,(m==1.?.12:m==0.?.42:.68)*ka);if(m==13.)alb=mix(alb,vec3(.78,.76,.7),.6);
  float f=m==1.?95.:m==5.?120.:ek>0.?34.:15.;n=keski(p+g.x*.01,normalize(mix(n,gn,.75)),f,m==1.?.3:.55);n=normalize(n+(vec3(gur(q*vec3(300.,300.,20.)),gur(q*vec3(300.,300.,20.)+9.),0.)-.5)*.12);ro=.5-.1*w;me=0.;}
 if(uMal==2&&!isk&&m!=6.){ // kil
  float L=dot(alb,vec3(.3,.6,.1));alb=pow(mix(vec3(L),alb,1.35),vec3(.8))*1.06;vec3 k=p*21.,c=floor(k),r=h3(c),q=fract(k)-.5-(r-.5)*.4;float d=length(q),iz=smoothstep(.42,.16,d)*step(.5,r.x);
  float e=.002;
  #define KL(x) (fbm((x)*26.)*.011+gur((x)*7.)*.014+sin(length(fract((x)*21.)-.5-(r-.5)*.4)*62.+gur((x)*70.)*4.)*.0009*iz-smoothstep(.45,.0,length(fract((x)*21.)-.5-(r-.5)*.4))*.006*step(.5,r.y))
  float k0=KL(p);vec3 g=vec3(KL(p+vec3(e,0,0)),KL(p+vec3(0,e,0)),KL(p+vec3(0,0,e)))-k0;g/=e;n=normalize(mix(n,gn,.8));float gu=m==1.?.3:.62;g=clamp(g,-1.2,1.2);n=normalize(n-(g-n*dot(g,n))*gu);ro=.48;me=0.;}
 if(uMal==3&&!isk){ // boyanmamış alçı/gri siluet
  float L=dot(alb,vec3(.3,.6,.1));bool kz=alb.r>alb.g*3.2&&m==3.;alb=kz?alb*vec3(1.6,.8,.7):vec3(mix(L,.16,.55))*vec3(.92,1.,1.06);ro=max(ro,.4);}
 // ışık haritası normal ayrıntısını bilmez: lambaya bakan yüzeyi ayrıca güçlendir
 vec3 la=uLamba-p,lb=uTup-p;float da=length(la),db=length(lb);la/=da;lb/=db;float duz=dot(gn,la),duzb=dot(gn,lb);
 float ka=mix(1.,clamp((dot(n,la)+.28)/(max(duz,0.)+.28),0.,2.2),.85*smoothstep(-.1,.25,duz)),kb=mix(1.,clamp((dot(n,lb)+.3)/(max(duzb,0.)+.3),0.,2.2),.8*smoothstep(-.1,.25,duzb));float kc=clamp(1.+dot(n-gn,normalize(vec3(-.3,-.7,.8)))*.9,.3,1.8);
 vec3 E=A*ka*uRA+B*kb*uRB+C*kc*uRC;E*=1.+uDol*exp(-dot(E,vec3(.3,.6,.1))*9.)*(m==1.?1.35:1.); // gölge dolgusu
 float ya=clamp(dot(A,vec3(.4))*da*da*.42/(max(duz,0.)+.12),0.,1.),yb=clamp(dot(B,vec3(.4))*db*db*.16/(max(duzb,0.)+.12),0.,1.);
 f0=mix(vec3(m==1.?.03:.042),alb*1.5+.08,me);float nv=clamp(dot(n,v),0.,1.),fr=pow(1.-nv,5.);
 vec3 c=alb*(1.-me*.75)*E;
 float par=m==1.?.55:m==5.?.8:(m==2.||m==3.||m==14.||m==15.||m==10.)?.18:1.;
 vec3 sp=(uRA*gg(n,v,la,ro)*ya*2.3/(da*da+.2)+uRB*gg(n,v,lb,max(ro,.28))*yb*3./(db*db+1.))*par;
 c+=(f0+(1.-f0)*fr*.6)*(sp+E*mix(.9,.35,ro)*(me>0.?1.6:.7)*mix(1.,.3,ro*(1.-me))*par);
 if(m==1.||m==3.||m==14.)c+=alb*E*pow(1.-nv,2.5)*.35; // tüylenme ve deri saçılması
 if(m==5.)c+=alb*E*pow(max(1.-abs(dot(normalize(cross(n,vec3(0,0,1))+1e-3),normalize(la+v))),0.),6.)*1.2;
 if(m==6.){vec3 h=reflect(-v,n);c+=uRA*smoothstep(.93,.985,dot(h,la))*.9*max(ya,.1)+uRB*smoothstep(.94,.99,dot(h,lb))*.5;c*=.95;}
 if(isk)c=alb*isik*4.*uIsik*mix(vec3(1),uRA/max(uRA.r,.01),.35);
 float ay=dot(A*uRA+B*uRB+C*uRC,vec3(.3,.6,.1));
 o0=vec4(c,1.);o1=vec4(n*.5+.5,uId);o2=vec4(sqrt(clamp(alb,0.,1.)),isk?1.:clamp(ro*.9,0.,.9));}
`;
export const FS_ESYA=BAS+YUZEY+`in vec3 vP,vN;in vec2 vU,vM;uniform sampler2D tC,tN,tR,tA,tB,tD;uniform vec3 uOlc,uOda;uniform float uKes;
void main(){vec2 u=vU;float e=uPS>0.?3.6:0.;vec3 alb=uPS>0.?textureLod(tC,u,e).rgb:texture(tC,u).rgb;alb*=alb;alb*=mix(vec3(1.),uOda,step(.03,vP.y)*step(-.02,vP.z)*step(vP.z,2.61)*step(abs(vP.x),3.75));vec3 gn=normalize(vN);vec3 n=uPS>0.?gn:normalize(texture(tN,u).xyz*2.-1.);if(dot(n,gn)<.1)n=gn;
 float ro=texture(tR,u).r;vec3 A=texture(tA,u).rgb,B=texture(tB,u).rgb;float C=texture(tD,u).r;A=A*A*A*uOlc.x;B=B*B*B*uOlc.y;C=C*C*C*uOlc.z;
 if(uDet>0.&&uMal==0){float d=length(uG-vP);float s=uDet*smoothstep(5.,1.5,d);if(s>.01)alb*=1.+(fbm(vP*95.)-.5)*.5*s;}
 isle(alb,n,gn,ro,vM.x,vM.y,0.,A,B,C,vP);}`;
export const FS_CIK=BAS+YUZEY+`in vec3 vP,vN;in vec2 vU,vM;uniform sampler2D tC;uniform vec3 uCik;
void main(){vec4 t=texture(tC,vU);if(t.a<.04)discard;vec3 a=t.rgb*t.rgb;isle(a,normalize(vN),normalize(vN),.9,0.,0.,0.,vec3(uCik.x),vec3(uCik.y),uCik.z,vP);o0.a=t.a;o1.a=1.;o2.a=1.;o0*=vec4(vec3(1),1);}`;
export const FS_ORG=BAS+YUZEY+`in vec3 vP,vN,vC,vA,vB,vL;in float vCi;flat in float vM;
void main(){vec3 gn=uPS>0.?normalize(cross(dFdx(vP),dFdy(vP))):normalize(vN),n=gn;float m=vM;vec3 a=vC;float d=length(uG-vP);
 float r=m==1.?.46:m==4.?.42:m==5.?.38:m==6.?.06:m==7.?.3:m==9.?.5:m==13.?.55:.85;
 if(uPS<=0.){float k=smoothstep(m>=10.?13.:6.,m>=10.?3.:1.2,d);if(k>.01&&m!=6.&&m<30.)n=kab(gn,vL,m,k*(m==10.?1.6:1.));
  // kumaş kırışığı ve ten dokusu, kişinin kendi üstünde sabit
  if(m==2.||m==14.||m==15.||m==4.){vec3 q=vL*vec3(17.,17.,6.5);float e=.05;float f0=fbm(q);vec3 g=vec3(fbm(q+vec3(e,0,0)),fbm(q+vec3(0,e,0)),fbm(q+vec3(0,0,e)))-f0;g=g/e*vec3(1.,1.,.45);n=normalize(n-(g-n*dot(g,n))*.34);a*=.80+.36*f0;}
  if(m==1.){float y=fbm(vL*38.),z=gur(vL*vec3(95.));a*=mix(vec3(.93,.90,.88),vec3(1.07,1.0,.98),y)*(.96+.08*z);a.r*=1.+.10*smoothstep(.45,.75,fbm(vL*21.+5.));}
  if(m==5.)a*=.72+.5*gur(vL*vec3(160.,160.,26.));
  if(m==10.)a*=.55+.9*fbm(vL*16.);else if(m==11.)a*=.7+.6*fbm(vP*24.);else if(m==13.){a*=.93+.1*fbm(vP*9.);}else if(m==1.)a*=.94+.12*gur(vL*330.);else if(m==3.)a*=.72+.5*mik(vL,3.)*.28;else if(m==14.)a*=.8+.4*gur(vL*210.);}
 if(m>30.){isle(a,n,gn,.6,0.,.30,m,vA,vB,vCi,vP);return;}
 if(m>15.5){vec3 w=vL; // keskin dokuma desenleri: 16-17 battaniye, 18 halı
  if(m>18.5){float k=fwidth(w.x)*24.+.02,s=abs(fract(w.x*24.)-.5);a=mix(vec3(.40,.35,.255),vec3(.115,.15,.21),(1.-smoothstep(.13-k,.13+k,s))*.85+.0);a*=.74+.45*fbm(w*9.);}
  else if(m<17.5){float k=fwidth(w.x)*6.+.015,u=abs(fract(w.x*5.2)-.5),v=abs(fract((w.y-w.z)*5.2)-.5);float b=1.-smoothstep(.09-k,.09+k,u)*smoothstep(.09-k,.09+k,v);float i=(1.-smoothstep(.02-k,.02+k,u))+(1.-smoothstep(.02-k,.02+k,v));a=m<16.5?mix(vec3(.0887,.0976,.0452),vec3(.258,.195,.0685),b):mix(vec3(.195,.0343,.0212),vec3(.533,.323,.102),b);a*=1.-.45*clamp(i,0.,1.);a*=.72+.5*fbm(w*14.)+.12*sin(w.x*1100.)*sin((w.y-w.z)*1100.);}
  else{float dx=abs(w.x-.45),dy=abs(w.y-1.35),e=min(1.25-dx,.82-dy);vec3 K=vec3(.156,.0232,.0159),S=vec3(.462,.254,.0685),L=vec3(.0159,.0296,.0497);vec2 q=fract((w.xy-vec2(.45,1.35))*7.)-.5;float d=abs(q.x)+abs(q.y);a=d<.2?S:d<.29?L:K;float y=dx/1.25>dy/.82?w.y:w.x,z=abs(fract(y*9.)-.5);if(e<.2&&e>.05){a=L;if(abs(e-.125)<.05*(1.-z*1.7))a=S;}if(e<.05)a=vec3(.367,.279,.162)*(.6+.6*step(.5,fract(y*70.)));a*=.62+.55*fbm(w*3.)+.3*gur(w*150.);}
  m=14.;}
 vec3 A=vA,B=vB;float C=vCi;isle(a,n,gn,r,m==7.?1.:0.,0.,m,A,B,C,vP);
 if(m==13.&&uMal==0){vec3 q=floor(vP*240.);float p=step(.985,h1(q));o0.rgb+=p*uRC*vCi*1.6*step(.6,fract(h1(q+3.)+dot(normalize(uG-vP),vec3(3.1,5.3,2.7))));}}`;
// ---- toz ve kar ----
export const VS_TOZ=BAS+KOSE+GUR+`uniform float uPx;uniform vec2 uYag;uniform vec3 uLamba,uG;uniform vec4 uRk0,uRk1;out vec4 vR;
void main(){float i=float(gl_VertexID);vec3 r=h3(vec3(i*.731,i*.317,i*.113)),q;float b;
 if(gl_VertexID<700){q=vec3(-3.5+7.*r.x,.1+3.2*r.y,2.55*r.z);q+=vec3(sin(uT*.13+i),cos(uT*.11+i*2.),sin(uT*.09+i*3.))*.16;float d=distance(q,uLamba);b=1./(d*d*2.2+.25);vR=vec4(uRk0.rgb*b,uRk0.a*(.3+.7*h1(vec3(i,2.,3.))));gl_Position=izdus(q);gl_PointSize=clamp(uPx*.0042*(.5+r.x)/gl_Position.w,1.,uPx*.0045);}
 else if(gl_VertexID>=1500){ // oda içinde yağış: 1 kar, 2 yağmur, 3 kıvılcım, 4 konfeti, 5 toz
  float ty=uYag.x,hz=ty==2.?2.6+r.x:ty==3.?-.35-.3*r.x:ty==4.?.32+.2*r.x:ty==5.?.75+.5*r.x:.16+.1*r.x,z=fract(r.z-uT*hz*.4);q=vec3(-3.4+6.8*r.x,.1+3.2*r.y,2.4*z);if(ty!=2.)q.xy+=vec3(sin(uT*1.1+i),cos(uT*.9+i*1.7),0.).xy*.09;
  float d=distance(q,uLamba),l=.35+1./(d*d+.4);vec3 k=ty==2.?vec3(.30,.40,.55):ty==3.?vec3(3.2,1.0,.25):ty==4.?.35+.9*cos(6.283*(r.y*3.+vec3(0.,.33,.67))):ty==5.?vec3(.34,.29,.22):vec3(.75,.85,1.);if(ty!=3.)k*=l*.55;
  float g=smoothstep(0.,.05,z)*smoothstep(1.,.92,z)*step(h1(vec3(i,5.,9.)),uYag.y);vR=vec4(max(k,0.),g*.9);gl_Position=izdus(q);gl_PointSize=g>0.?max(uPx*(ty==4.?.024:ty==1.?.017:.010)*(.6+r.x)/gl_Position.w,1.2):0.;}
 else{float z=fract(r.z-uT*(.05+.05*r.x));q=vec3(-5.8+11.6*r.x,-.6+5.4*r.y,3.9+2.6*z);q.x+=sin(uT*.6+i)*.12;vR=vec4(uRk1.rgb,uRk1.a*smoothstep(0.,.12,z)*smoothstep(1.,.8,z));gl_Position=izdus(q);gl_PointSize=max(uPx*.02*(.5+r.x)/gl_Position.w,1.);}}`;
export const FS_TOZ=BAS+`in vec4 vR;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.2,d)*vR.a;o0=vec4(vR.rgb*a,0.);o1=vec4(0);o2=vec4(0);}`;
// ---- tam ekran ----
export const VS_T=BAS+`void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const TAM=BAS+GUR+`uniform vec2 uV;uniform sampler2D tX,tN,tM,tZ;uniform float uT,uKare;uniform vec3 uG;uniform mat4 uIV,uVP;uniform vec2 uNF;
float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec3 yer(vec2 u,float d){vec4 q=uIV*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// sis, ıslak zemin yansıması, arka plan
export const FS_HAVA=TAM+`uniform vec3 uLamba,uTup,uRA,uRB,uRC,uZ0,uZ1;uniform float uSis,uDer,uYans;uniform vec3 uDerR;out vec4 o;
float sac(vec3 g,vec3 d,float t0,float t1,vec3 L){vec3 k=g-L;float b=dot(d,k),s=1./sqrt(max(dot(k,k)-b*b,.004));return s*(atan((t1+b)*s)-atan((t0+b)*s));}
void main(){vec2 u=gl_FragCoord.xy/uV;float z=texture(tZ,u).r;vec4 c0=texture(tX,u);vec3 c=c0.rgb;vec3 p=yer(u,min(z,.99999)),d=p-uG;float t=length(d);d/=t;
 vec2 k=(u-.5)*vec2(uV.x/uV.y,1.);if(z>=1.){float g=smoothstep(-.35,.6,u.y);c=c+mix(uZ0,uZ1,g)*(1.-.45*dot(k,k));}
 else if(uYans>0.){vec4 M=texture(tM,u);vec3 n=texture(tN,u).xyz*2.-1.;float r=M.a/.9;if(n.z>.8&&p.z<.03&&p.z>-.02&&r<.55){vec3 rr=reflect(d,normalize(mix(vec3(0,0,1),n,.5)));float j=ign(gl_FragCoord.xy);vec3 s=vec3(0);
   for(int i=1;i<34;i++){float a=(float(i)+j)*.085;vec3 q=p+rr*a;vec4 h=uVP*vec4(q,1.);vec2 w=h.xy/h.w*.5+.5;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)break;float zz=lin(texture(tZ,w).r),f=h.w-zz;if(f>.02&&f<.28){s=min(texture(tX,w).rgb,vec3(6.));break;}}
   float fr=.05+.95*pow(1.-max(dot(-d,n),0.),5.);c+=s*fr*uYans*smoothstep(.55,.15,r)*2.2;}}
 // oda içindeki havanın lambadan aldığı ışık
 vec3 iv=1./d,a=(vec3(-3.6,-.0,0.)-uG)*iv,b=(vec3(3.6,3.4,2.6)-uG)*iv,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,t));
 if(t1>t0&&uSis>0.){float s=sac(uG,d,t0,t1,uLamba),s2=sac(uG,d,t0,t1,uTup);vec3 q=uG+d*mix(t0,t1,.5);float du=.75+.5*fbm(q*1.7+vec3(uT*.03,0.,-uT*.05));c=c*exp(-uSis*(t1-t0)*.12)+uSis*du*(uRA*s*.034+uRB*s2*.02);}
 if(uDer>0.&&z<1.){float f=smoothstep(.0,3.5,p.y)*uDer;f*=step(p.z,2.75);c=mix(c,uDerR*(.6+.8*exp(-distance(p,uLamba)*.7)),f);}
 o=vec4(c,z>=1.?uNF.y:lin(z));}`;
export const FS_KUC=TAM+`uniform float uE;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uV,p=.5/uV;vec3 s=vec3(0);for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;s+=min(texture(tX,u+q*p*1.1).rgb,vec3(30.));}s*=.25;if(uE>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-uE,0.)/max(l,1e-3);}o=vec4(s,1.);}`;
export const FS_BUY=TAM+`uniform sampler2D tY;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uV,p=1./uV;vec3 s=vec3(0);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float k=(x==0?2.:1.)*(y==0?2.:1.);s+=texture(tX,u+vec2(x,y)*p*1.4).rgb*k;w+=k;}o=vec4(s/w+texture(tY,u).rgb,1.);}`;
// alan derinliği; uTilt>0: maket fotoğrafı gibi yatay bant
export const FS_DOF=TAM+`uniform vec3 uOd;out vec4 o;
float coc(float z,float y){return uOd.z>0.?clamp((abs(y-.47)-.17)*2.6,0.,1.)*uOd.z*uV.y:clamp(abs(1./uOd.x-1./z)*uOd.y*uV.y,0.,uV.y*.014);}
void main(){vec2 u=gl_FragCoord.xy/uV,px=1./uV;vec4 a=texture(tX,u);float r=coc(a.a,u.y);if(uOd.y<=0.&&uOd.z<=0.){o=vec4(a.rgb,1.);return;}
 vec3 s=a.rgb;float w=1.,M=uV.y*.014,ph=ign(gl_FragCoord.xy)*6.28;for(int i=1;i<40;i++){float an=float(i)*2.39996+ph*.15,q=sqrt(float(i)/40.)*M;vec2 e=u+vec2(cos(an),sin(an))*q*px;vec4 c=texture(tX,e);float k=coc(c.a,e.y);if(c.a>a.a+.05)k=min(k,r);float g=smoothstep(q-1.,q+1.,k);s+=min(c.rgb,vec3(12.))*g;w+=g;}o=vec4(s/w,1.);}`;
// ton eşleme
export const FS_TON=TAM+`uniform sampler2D tY;uniform float uPoz,uPar,uDoy,uKon,uSB,uVin;uniform vec3 uGo,uAc;out vec4 o;
vec3 agx(vec3 v){v=mat3(.8424,.0423,.0424,.0784,.8787,.0784,.0792,.0792,.8791)*v;v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return v;}
vec3 agxS(vec3 v){return mat3(1.1968,-.0529,-.0529,-.098,1.1519,-.098,-.099,-.0989,1.1511)*v;}
void main(){vec2 u=gl_FragCoord.xy/uV;vec3 c=texture(tX,u).rgb;c+=texture(tY,u).rgb*uPar;vec2 k=u-.5;c*=uPoz*(1.-uVin*dot(k,k)*1.7);
 if(uSB>0.){float l=dot(c,vec3(.34,.56,.1));float s=smoothstep(.55,.92,texture(tM,u).a)*.0;c=mix(c,vec3(l),uSB);}
 c=agxS(agx(c));c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,uDoy);c=mix(c,c*c*(3.-2.*c),uKon);c=clamp(c+uGo*(1.-c)*(1.-c)*.5+(uAc-1.)*c*c,0.,1.);o=vec4(c,1.);}`;
// tarz sonu: 0 düz, 1 yağlı boya, 2 çizgi roman, 3 eski konsol, 4 fosfor
export const FS_SON=TAM+`uniform int uSon;uniform float uGren,uOr;uniform vec2 uEk;uniform vec3 uLamba,uRA,uRB,uRC;uniform sampler2D tH;out vec4 o;
float lm(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 T(vec2 u){return texture(tX,u).rgb;}
float cz(vec2 p,float a,float s,float k,float w){vec2 d=vec2(cos(a),sin(a));float t=abs(fract((dot(p,d)+gur(vec3(p*.03,1.))*3.)/s)-.5)*2.;return smoothstep(k-w,k+w,t);}
float kenar(vec2 u,float w,out float ic){vec2 px=w/uV;float z=lin(texture(tZ,u).r);vec4 n=texture(tN,u);float e=0.;ic=0.;vec3 al=texture(tM,u).rgb;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 q=u+vec2(cos(a),sin(a))*px;float zz=lin(texture(tZ,q).r);vec4 m=texture(tN,q);e=max(e,smoothstep(.02,.06,(zz-z)/z*1.6));e=max(e,step(.012,abs(m.a-n.a))*step(z,zz));ic=max(ic,smoothstep(.55,1.05,length(m.xyz-n.xyz)*2.));ic=max(ic,smoothstep(.3,.6,length(texture(tM,q).rgb-al))*.7);}return e;}
void main(){vec2 u=gl_FragCoord.xy/uEk,px=1./uV;vec3 c;float S=uEk.y/900.;vec2 sp=gl_FragCoord.xy/S;
 if(uSon==1){ // yağlı boya: yönlü Kuwahara, fırça izi, tuval
  // yön: geniş alandan toplanan yapı tensörü, yoksa darbeler kum gibi dağılır
  float w=1.6*S,E=0.,F=0.,G=0.;for(int i=0;i<9;i++){vec2 q=u+(vec2(i%3,i/3)-1.)*px*4.5*S;vec3 a=T(q+vec2(-w,-w)*px),b=T(q+vec2(w,-w)*px),d=T(q+vec2(-w,w)*px),e=T(q+vec2(w,w)*px),gx=b+e-a-d,gy=d+e-a-b;E+=dot(gx,gx);F+=dot(gx,gy);G+=dot(gy,gy);}
  float gz=gur(vec3(u*vec2(uV.x/uV.y,1.)*5.,3.))*5.,gu=smoothstep(.004,.05,E+G);vec2 v2=mix(vec2(cos(gz),sin(gz))*.02,-vec2(E-G,2.*F),gu);float th=.5*atan(v2.y,v2.x+1e-6);float ani=mix(.5,sqrt((E-G)*(E-G)+4.*F*F)/(E+G+.002),gu);
  vec2 t=vec2(cos(th),sin(th)),nn=vec2(-t.y,t.x);float R=S*mix(6.2,3.4,smoothstep(.02,.35,E+G));vec3 m[8];float v[8];vec3 top=vec3(0);float tw=0.;
  for(int k=0;k<8;k++){vec3 s=vec3(0),s2=vec3(0);for(int i=0;i<7;i++){float r=(i<2?.35:i<4?.68:1.)*R,an=(float(k)+(i==0||i==3||i==5?0.:i==1||i==2||i==6?.4:-.4))*.7854;vec2 q=(t*cos(an)*(1.+ani*1.1)+nn*sin(an)*(1.-ani*.45))*r;vec3 y=T(u+q*px);s+=y;s2+=y*y;}s/=7.;s2=abs(s2/7.-s*s);float vv=s2.r+s2.g+s2.b;float ww=1./(1.+pow(vv*900.,4.));top+=s*ww;tw+=ww;}
  c=mix(top/tw,T(u),.12);float fi=0.,fi2=0.;for(int i=-6;i<=6;i++){vec2 q=sp+t*float(i)*2.1;fi+=gur(vec3(q*.42,1.));fi2+=gur(vec3((q+nn*1.6)*.42,1.));}fi=(fi/13.-.5)*2.6;fi2=(fi2/13.-.5)*2.6;
  c*=1.+fi*.24;c+=clamp((fi-fi2)*1.2,-.5,.7)*.085*(.35+lm(c));float tu=sin(sp.x*2.2)*sin(sp.y*2.2);c*=1.+tu*.012;c=mix(vec3(lm(c)),c,1.28);c=mix(c,floor(c*18.+.5)/18.,.35);o=vec4(c,1.);return;}
 if(uSon==2){ // çizgi roman
  float ic;float z=texture(tZ,u).r;float e=kenar(u,1.5*uV.y/900.,ic);vec4 M=texture(tM,u);vec3 al=M.rgb,h=T(u);float kb=texture(tN,u).a;if(kb<.16){vec2 b=px*7.*S;al=al*.12;for(int i=0;i<8;i++){vec2 q=u+vec2(cos(float(i)*.785),sin(float(i)*.785))*b*(i%2==0?1.:.5);al+=texture(tM,q).rgb*.11;}ic*=.0;}float l=lm(h);
  vec3 lit=normalize(max(h,vec3(.02)))*1.4;float ton=l;float y=smoothstep(.115,.125,ton)*.36+smoothstep(.27,.28,ton)*.34+smoothstep(.5,.51,ton)*.3;
  float sic=clamp((h.r-h.b)*2.6+.12,0.,1.);vec3 al2=pow(al,vec3(1.25));al2=mix(vec3(lm(al2)),al2,1.55);vec3 go=mix(vec3(.05,.1,.2),vec3(.17,.06,.12),sic),is=mix(vec3(.62,.92,1.),vec3(1.12,.88,.5),sic);
  c=mix(go+al2*go*2.2,al2*is*1.3+is*.08,y);if(M.a>.95)c=vec3(1.,.86,.42);
  vec2 rp=mat2(.866,.5,-.5,.866)*sp/5.2;float dt=length(fract(rp)-.5);float dg=smoothstep(.05,.42,clamp((.46-ton)*1.7,0.,1.));float nk=smoothstep(dg*.62+.04,dg*.62-.04,dt)*step(.12,ton)*step(ton,.46);c=mix(c,c*vec3(.42,.36,.5),nk*.75);
  if(ton<.115)c=mix(c,vec3(.03,.03,.06),1.-cz(sp,.9,6.5,.3+ton*4.,.12)*.9);
  if(z>=1.){float g=u.y;c=mix(vec3(.09,.15,.27),vec3(.2,.36,.5),smoothstep(.2,1.,g));float d2=length(fract(rp*.7)-.5);c=mix(c,c*1.35,smoothstep(.36*g,.36*g-.05,d2));ic=0.;c+=smoothstep(.1,.3,lm(h))*.5*step(.5,g);}
  c=mix(c,vec3(.02,.015,.03),max(e,ic*.8*step(.05,ton)));c*=1.-.03*gur(vec3(sp*.6,2.));o=vec4(c,1.);return;}
 if(uSon==3){ // eski konsol
  vec2 g=floor(u*uV);c=texelFetch(tX,ivec2(g),0).rgb;int x=int(g.x)&3,y=int(g.y)&3;int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);float b=(float(B[y*4+x])+.5)/16.-.5;c=floor(c*31.*.62+b*.95+.5)/(31.*.62);vec2 q=fract(u*uV);c*=.9+.1*smoothstep(0.,.2,q.y)*smoothstep(1.,.8,q.y)*1.2;o=vec4(c,1.);return;}
 if(uSon==4){ // fosfor monitör
  vec2 k=u-.5;vec2 b=k*(1.+dot(k,k)*.13)+.5;if(b.x<0.||b.x>1.||b.y<0.||b.y>1.){o=vec4(.006,.01,.008,1.);return;}
  float sl=gl_FragCoord.y/S;float ti=step(.992,h1(vec3(floor(sl/9.),floor(uT*9.),1.)))*.006;b.x+=ti;float ic;float e=kenar(b,1.2*uV.y/900.,ic);vec3 a=texture(tX,b).rgb;float l=lm(a);l=pow(l,1.15)*1.05;float g=l*.72+max(e*.5,ic*.33)*smoothstep(12.,4.,lin(texture(tZ,b).r)*.4)+texture(tH,b).g*.3;
  g*=.62+.38*sin(sl*2.1);g*=.93+.07*sin(sl*.05-uT*4.);g+=(h1(vec3(floor(sp/1.6),floor(uT*20.)))-.5)*.075;g*=1.-dot(k,k)*1.5;c=mix(vec3(.004,.03,.014),vec3(.35,1.,.52),clamp(g,0.,1.));c=mix(c,vec3(.9,1.,.92),smoothstep(.85,1.25,g));o=vec4(c,1.);return;}
 c=T(u);float g=h1(vec3(gl_FragCoord.xy,mod(uKare,61.)))-.5+(gur(vec3(sp*.75,mod(uKare,37.)))-.5)*.8;c+=g*uGren*(1.1-lm(c));if(uOr>0.){float b=max(0.,(1.-uEk.x/uEk.y/uOr)*.5);if(u.y<b||u.y>1.-b)c=vec3(0);}o=vec4(c,1.);}`;
