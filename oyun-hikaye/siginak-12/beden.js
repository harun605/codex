// Beden: bir kişinin canlı hali. Göz, göz kapağı, baş, nefes, ağız, el; her karede sayı üretir (12 yüz değeri + başın açıları).
import{agizda}from'./ses.js';
const kis=(v,a,b)=>Math.min(b,Math.max(a,v)),R=(a,b)=>a+Math.random()*(b-a),yak=(v,h,dt,s)=>v+(h-v)*(1-Math.exp(-dt/s));
const gur=(t,k)=>{const f=x=>{const s=Math.sin((x+k*57.3)*127.1)*43758.5453;return s-Math.floor(s);},i=Math.floor(t),q=t-i,u=q*q*(3-2*q);return(f(i)*(1-u)+f(i+1)*u)*2-1;};
// duygu: ki kaş içi, kd kaş dışı, ks yanak/kısma, ko ağız köşesi, kp kapak (+ aç, - indir), eg eğilme (+ öne), ba baş aşağı, nf nefes hızı, kr kırpma aralığı
const DUYGU={
 notr:{ki:0,kd:0,ks:0,ko:0,kp:0,eg:0,ba:0,nf:.25,kr:4},
 umut:{ki:.55,kd:.3,ks:.35,ko:.6,kp:.35,eg:.07,ba:.02,nf:.33,kr:3.4},
 korku:{ki:.95,kd:.2,ks:0,ko:-.35,kp:.7,eg:-.05,ba:0,nf:.55,kr:2.1},
 suphe:{ki:-.45,kd:.35,ks:.65,ko:-.25,kp:-.35,eg:.02,ba:.05,nf:.25,kr:5.5},
 ofke:{ki:-1,kd:-.35,ks:.75,ko:-.45,kp:-.1,eg:.06,ba:.06,nf:.42,kr:6.5},
 uzgun:{ki:.85,kd:-.25,ks:.1,ko:-.6,kp:-.45,eg:.03,ba:.14,nf:.2,kr:3},
 saskin:{ki:.9,kd:1,ks:0,ko:0,kp:1,eg:-.04,ba:-.04,nf:.4,kr:7},
 gulus:{ki:.2,kd:.25,ks:.8,ko:1,kp:-.1,eg:.02,ba:0,nf:.3,kr:3.4},
 fisilti:{ki:.35,kd:0,ks:.3,ko:-.1,kp:-.1,eg:.1,ba:.06,nf:.28,kr:4}};
// kişilik: baş hareketi miktarı, vurgu, çene, dalgalanma
export const MIZAC={halil:{bas:.72,vur:.6,cene:.95,dal:.5,tepki:.55},sevgi:{bas:.8,vur:.8,cene:1,dal:.8,tepki:.35},murat:{bas:.75,vur:.7,cene:.95,dal:.7,tepki:.45},yusuf:{bas:.85,vur:1.1,cene:1.05,dal:1,tepki:.25},ipek:{bas:.95,vur:1.35,cene:1.1,dal:1.25,tepki:.18}};
export class Beden{
 constructor(d){this.ad=d.kim;this.d=d;this.m=MIZAC[d.kim]||MIZAC.murat;this.u=new Float32Array(12);this.ba=[0,0,0];this.b=[0,0,1.6];this.r=[1,0,0,0,1,0,0,0,1];this.kapa=0;this.kp2=0;this.k=Math.random()*99;this.duy='notr';this.guc=1;this.s={...DUYGU.notr};
  this.g0=[0,0];
  this.bas=[0,0,0];this.hiz=[0,0,0];this.gz=[0,0];this.gh=[...this.gz];this.hedef=[0,-3,1.4];this.basBek=0;this.basH=[0,0];this.san=[0,0];this.sanT=0;
  this.kirp=R(1,4);this.kt=9;this.kpk=0;this.nf=R(0,6);this.nh=.25;this.al=0;this.yut=R(6,20);this.yt=9;this.agz=[0,0,0];this.kon=null;this.onay=9;this.onayY=1;this.yaz=0;this.el=[0,0,0,0,0,0];this.tik=R(4,12);this.tt=9;this.egl=0;this.pr=[0,0];this.sar=0;}
 duygu(d,g=1){if(DUYGU[d]){this.duy=d;this.guc=g;if(d==='saskin'||d==='korku')this.sar=1;}}
 bak(p,bek=0){if(!p)return;const f=()=>{const o=this.hedef;this.hedef=p;if(Math.hypot(o[0]-p[0],o[1]-p[1],o[2]-p[2])>.35){this.basBek=R(.06,.16);if(Math.random()<.65&&this.kt>.5)this.kt=0;}};this.bb=bek?{t:bek,f}:null;if(!bek)f();}
 konus(H){this.kon={H,t:0};this.al=1;}
 sus(){this.kon=null;}
 basSalla(evet=1){this.onay=0;this.onayY=evet;}
 yazBasla(sn){this.yaz=Math.max(this.yaz,sn);}
 adim(dt,t){const D=DUYGU[this.duy],s=this.s,m=this.m,d=this.d,u=this.u,k=this.k;
  if(this.bb&&(this.bb.t-=dt)<=0){const f=this.bb.f;this.bb=null;f();}
  for(const q in s)s[q]=yak(s[q],q==='nf'||q==='kr'?D[q]:D[q]*this.guc,dt,q==='kp'||q==='ki'||q==='kd'?.13:q==='eg'?.7:.22);
  this.sar=yak(this.sar,0,dt,.16);
  /* bakış açıları, başın kendi eksenlerinde */
  const h3=this.hedef.sen&&this.goz3||this.hedef,r=this.r,b=this.b,v=[h3[0]-b[0],h3[1]-b[1],h3[2]-b[2]-.01],x=v[0]*r[0]+v[1]*r[1]+v[2]*r[2],y=v[0]*r[3]+v[1]*r[4]+v[2]*r[5],z=v[0]*r[6]+v[1]*r[7]+v[2]*r[8];
  let ty=kis(Math.atan2(-x,Math.max(y,.05)),-1.5,1.5),tp=kis(Math.atan2(z,Math.hypot(x,y)),-1.,.9);
  if((this.sanT-=dt)<0){this.sanT=R(.35,1.7);this.san=this.kon?[R(-.03,.03),R(-.02,.02)]:[R(-.055,.055),R(-.03,.03)];}
  // baş: göz önce, baş biraz sonra, tam dönmeden durur
  if((this.basBek-=dt)<0){const f=m.bas,e=a=>{const q=Math.abs(a);return Math.sign(a)*(Math.max(0,q-.07)*f+Math.max(0,q*(1-f)-.18));};this.basH=[kis(e(ty),-1.12,1.12),kis(e(tp),-.62,.6)];}
  const A=this.agz,vur=this.kon?A[2]:0;this.pr[0]=yak(this.pr[0],vur,dt,.07);
  let on=0,yn=0;this.onay+=dt;if(this.onay<1.1){const q=Math.sin(this.onay*2*Math.PI*1.75)*Math.sin(this.onay/1.1*Math.PI);if(this.onayY>0)on=-.075*q;else yn=.11*q;}
  const H=[this.basH[0]+gur(t*.31,k)*.030*m.dal+(this.kon?gur(t*1.15,k+4)*.045*m.dal:0),this.basH[1]-s.ba-this.pr[0]*.052*m.vur+gur(t*.27,k+1)*.018*m.dal,-this.basH[0]*.10+gur(t*.23,k+2)*.035*m.dal+(this.duy==='suphe'?.06:0)+(this.kon?gur(t*.9,k+6)*.03*m.dal:0)];
  for(let i=0;i<3;i++){const w=i===2?6:8.5;let n=Math.min(dt,.05);this.hiz[i]+=((H[i]-this.bas[i])*w*w-2*.86*w*this.hiz[i])*n;this.bas[i]+=this.hiz[i]*n;}
  this.egl=yak(this.egl,s.eg+(this.kon?.02:0)+gur(t*.11,k+7)*.012,dt,.8);
  // göz: sıçrayarak gider
  const gy=kis(ty-this.bas[0]+this.san[0],-.27,.27)-this.g0[0],gp=kis(tp-this.bas[1]+this.san[1],-.27,.24)-this.g0[1];
  if(Math.hypot(gy-this.gh[0],gp-this.gh[1])>.028||this.kt<.2)this.gh=[gy,gp];this.gz[0]=yak(this.gz[0],this.gh[0],dt,.018);this.gz[1]=yak(this.gz[1],this.gh[1],dt,.018);
  /* kapak */
  if((this.kirp-=dt)<0){this.kirp=s.kr*R(.45,1.6);this.kt=0;if(Math.random()<.14)this.kirp=.28;}this.kt+=dt;const c=this.kt<.075?this.kt/.075:this.kt<.11?1:this.kt<.27?1-(this.kt-.11)/.16:0,kc=c*c*(3-2*c);
  const ac=d.kap[0]-d.kap[1],gi=(this.gz[1]+this.g0[1]);const dur=-s.kp*.13-this.sar*.10-gi*.55+(this.duy==='notr'?0:0);this.kp2=yak(this.kp2,this.kapa,dt,.35);const kf=Math.max(kc,this.kp2);u[8]=kis(dur+(ac*.9-dur)*kf,-.22,ac*.92);u[7]=kf*.10+s.ks*.12;
  /* nefes */
  this.nh=yak(this.nh,s.nf,dt,2);this.nf+=dt*this.nh*(this.kon?.6:1)*2*Math.PI;this.al=yak(this.al,this.kon&&this.kon.t<.15?1:0,dt,this.kon?.12:.7);const ne=Math.sin(this.nf);u[11]=((ne*.5+.5)*(.75+s.nf)+this.al*.8)*.55;
  /* konuşma */
  let ag=[0,0,0];if(this.kon){this.kon.t+=dt;ag=agizda(this.kon.H,this.kon.t);if(this.kon.t>this.kon.H.sure)this.kon=null;}
  A[0]=yak(A[0],ag[0],dt,.032);A[1]=yak(A[1],ag[1],dt,.045);A[2]=yak(A[2],ag[2],dt,.06);
  // yutkunma
  if((this.yut-=dt)<0&&!this.kon){this.yut=R(11,30);this.yt=0;}this.yt+=dt;const yu=this.yt<.7?Math.sin(this.yt/.7*Math.PI):0;
  // tikler: Halil çenesini sıkar, Sevgi fincanı döndürür, Murat kalemi oynatır, İpek ve Yusuf parmak tıklatır
  if((this.tik-=dt)<0){this.tik=R(6,16);this.tt=0;}this.tt+=dt;const ti=this.tt;let ck=0;if(this.ad==='halil'&&ti<1.6&&!this.kon)ck=Math.max(0,Math.sin(ti*Math.PI*2*1.25))*Math.sin(ti/1.6*Math.PI);
  /* yaz */
  const f=this.ba;f[0]=this.bas[0]+yn;f[1]=this.bas[1]+on+yu*.02;f[2]=this.bas[2];
  u[0]=A[0]*.135*m.cene+this.sar*.05+yu*.004+(this.esne||0)*.24;u[1]=kis(A[1]*.75+ck*-.1,-1,1);u[2]=s.ko*(this.kon?.55:.9)-ck*.12;u[3]=A[0]*.45+(this.duy==='ofke'?.25:0);
  u[4]=s.ki+this.pr[0]*.25*m.vur+this.sar*.3+gur(t*.4,k+8)*.05;u[5]=s.kd+this.pr[0]*.22*m.vur+this.sar*.3+(this.duy==='suphe'?.2:0);u[6]=s.ks+ck*.5+kc*.18;
  u[9]=this.gz[0];u[10]=this.gz[1];return u;}
}
