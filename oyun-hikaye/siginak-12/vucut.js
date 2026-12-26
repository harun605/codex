// Vücut: 16 kemikli iskelet. Duruş hedeflerini yumuşatır, adımları yere sabitler, kemik matrislerini üretir.
// Yerel eksen: x sağ, y ileri, z yukarı (metre). Kök yönü a: yerel y dünyada (-sin a, cos a).
const kis=(v,a,b)=>Math.min(b,Math.max(a,v)),PI=Math.PI,ss=(a,b,x)=>{const t=kis((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const ek=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cik=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nok=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],boy=a=>Math.hypot(a[0],a[1],a[2]),nor=a=>{const l=boy(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},car=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],kar=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const yon=(x,y)=>Math.atan2(-x,y),acf=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI;};
const yak=(v,h,dt,s)=>v+(h-v)*(1-Math.exp(-dt/s));
// dörtlü (x,y,z,w)
const Q=(e,a)=>{const s=Math.sin(a/2);return[e[0]*s,e[1]*s,e[2]*s,Math.cos(a/2)];},qc=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qt=q=>[-q[0],-q[1],-q[2],q[3]];
const qv=(q,v)=>{const u=[q[0],q[1],q[2]],t=car(u,v).map(x=>x*2);return ek(ek(v,t,q[3]),car(u,t));};
const qn=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l);},qk=(a,b,t)=>{const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;return qn(a.map((v,i)=>v+(b[i]*d-v)*t));};
// sütunları x,y,z olan dönüşten dörtlü
const qm=(x,y,z)=>{const t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4];}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s];}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s];};
const cer=(y,z)=>{y=nor(y);z=nor(ek(z,y,-nok(z,y)));return qm(car(y,z),y,z);};
const euler=r=>qc(Q([0,0,1],r[0]||0),qc(Q([1,0,0],-(r[1]||0)),Q([0,1,0],r[2]||0))); // [dönüş, öne eğilme +, sağa yatma +]
function ik(a,b,l1,l2,p){let d=cik(b,a),L=boy(d);const m=(l1+l2)*.999;if(L>m){b=ek(a,d,m/L);d=cik(b,a);L=m;}L=Math.max(L,Math.abs(l1-l2)+.02,.05);const n=nor(d),x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(l1*l1-x*x,0)),k=nor(ek(p,n,-nok(p,n)));return[ek(ek(a,n,x),k,y),b];}
export{ek,cik,nor,qv,qc,Q,boy,kar,kis,ss,yak};
export class Vucut{
 constructor(d){this.d=d;const S=this.S=d.S;this.k=new Float32Array(256);this.kok={x:0,y:0,z:0,a:0};
  const bz=this.bz=[0,1].map(i=>{const s=d.sho[i],e=d.E[i],w=d.W[i],h=d.hip[i],k=d.K[i],n=d.An[i],mn=car(cik(e,s),cik(w,e)),kn=car(cik(k,h),cik(n,k)),kv=nok(mn,mn)<1e-7?[1,0,0]:mn;
   const o={l1:boy(cik(e,s)),l2:boy(cik(w,e)),b1:boy(cik(k,h)),b2:boy(cik(n,k)),uq:cer(cik(e,s),kv),fq:cer(cik(w,e),kv),tq:cer(cik(k,h),kn),sq:cer(cik(n,k),kn),hq:cer(d.el[i].f,ek([0,0,0],d.el[i].n,-1)),n0:d.el[i].n};
   o.kb=qv(qt(o.hq),cik(d.el[i].k,w));o.az=n[2];return o;});
  this.boyn=[d.N[0],d.N[1]-.03*d.hs,d.N[2]-.13*d.hs];
  this.p={pel:[0,0,d.H[2]],pq:[0,0,0,1],gq:[0,0,0,1],el:[0,1].map(i=>({p:[(i?1:-1)*.26*S,.06*S,.74*S],q:bz[i].hq,d:[i?.3:-.3,-1,-.1],b:0})),ay:[0,1].map(i=>({p:[0,0,0],a:0,e:0,d:[0,1,0]}))};
  this.ayk=[0,1].map(i=>({x:0,y:0,a:0,z:0,e:0,ad:null}));this.faz=0;this.hizi=0;this.donH=0;this.adimS=null;this.yurur=false;this.bas=[0,0,1.6];this.basQ=[0,0,0,1];this.sv=0;this.ilk=true;this.ayT=0;this.sira=0;}
 koy(x,y,a){Object.assign(this.kok,{x,y,z:0,a});this.ilk=true;}
 dunya(v){const c=Math.cos(this.kok.a),s=Math.sin(this.kok.a);return[this.kok.x+v[0]*c-v[1]*s,this.kok.y+v[0]*s+v[1]*c,v[2]];}
 yerel(v){const c=Math.cos(this.kok.a),s=Math.sin(this.kok.a),x=v[0]-this.kok.x,y=v[1]-this.kok.y;return[x*c+y*s,-x*s+y*c,v[2]];}
 /** D: duruş hedefi. pel[x,y,z] pr[dön,eğ,yat] gr, el[i]{p,f,n,d}, ay[i]{x,y,z,a,e,d}, bagli (ayaklar kökle taşınır), s yumuşatma süresi. hiz: ileri hız */
 adim(dt,D,hiz,basA){const P=this.p,S=this.S,d=this.d,bz=this.bz,sr=D.s||.16,o=this.ilk;const y=(v,h,s)=>o?h:yak(v,h,dt,s),yv=(a,b,s)=>a.map((v,i)=>y(v,b[i],s)),f=o?1:1-Math.exp(-dt/sr),fe=o?1:1-Math.exp(-dt/(D.se||.11));
  this.hizi=y(this.hizi,hiz,.12);const v=this.hizi,yur=v>.06&&!D.bagli;
  /* --- ayaklar --- */
  const T=kis(1.12-.28*v/S,.62,1.1)*Math.sqrt(S);if(yur){if(!this.yurur){this.yurur=true;this.faz=Math.random()<.5?0:.5;}this.faz=(this.faz+dt/T)%1;}else if(this.yurur){this.yurur=false;}
  const DR=.60;let zip=0,sal=0;
  for(let i=0;i<2;i++){const A=this.ayk[i],h=D.ay[i],sg=i?1:-1;const hd=this.dunya([h.x,h.y,h.z||0]);
   if(D.bagli||o){const w=this.dunya([h.x,h.y,h.z||0]);A.x=y(A.x,w[0],.16);A.y=y(A.y,w[1],.16);A.z=y(A.z,w[2]+(o?0:.05*S*Math.min(1,Math.hypot(w[0]-A.x,w[1]-A.y)*4)),.12);A.a=o?this.kok.a+(h.a||0):A.a+acf(this.kok.a+(h.a||0)-A.a)*(1-Math.exp(-dt/.16));A.e=y(A.e,h.e||0,.14);A.ad=null;continue;}
   if(yur){const q=(this.faz+i*.5)%1,ad=v*T*DR,ya=(.055+.03*(1-ss(.2,.9,v)))*S*sg;
    if(q<DR){if(A.sal){A.sal=0;this.bas_ses&&this.bas_ses(i,v);}const g=q/DR;A.z=yak(A.z,0,dt,.03);A.e=yak(A.e,g>.62?.62*ss(.62,1,g)*kis(v*1.1,.3,1):0,dt,.035);}
    else{const g=(q-DR)/(1-DR);if(!A.sal){A.sal=1;A.s=[A.x,A.y,A.a];}const kal=(1-g)*(1-DR)*T,w=this.dunya([ya,ad*.5+v*kal,0]),u=g*g*(3-2*g);A.x=A.s[0]+(w[0]-A.s[0])*u;A.y=A.s[1]+(w[1]-A.s[1])*u;A.a=A.s[2]+acf(this.kok.a-.12*sg-A.s[2])*u;A.z=Math.sin(PI*Math.pow(g,.8))*(.045+.035*v)*S;A.e=(g<.45?.62*(1-g/.45):-.26*ss(.45,.95,g))*kis(v*1.1,.3,1);}
   }else{ // dururken: uzakta kalan ayak küçük bir adımla yerine gelir
    A.sal=0;const h2=Math.hypot(hd[0]-A.x,hd[1]-A.y),da=Math.abs(acf(this.kok.a+(h.a||0)-A.a)),B=this.ayk[1-i];
    if(!A.ad&&!B.ad&&(h2>(h2>.3?0:.075)||da>.5||A.z>.012)&&(i===this.sira||h2>.13||da>.7)){A.ad={t:0,x:A.x,y:A.y,z:A.z,a:A.a,e:A.e,sr:kis(.26+h2*.5,.28,.46)};this.sira=1-i;}
    if(!B.ad&&!A.ad&&h2<=.075&&da<=.5)this.sira=1-i;
    if(A.ad){const q=A.ad;q.t+=dt/q.sr;const u=ss(0,1,q.t);A.x=q.x+(hd[0]-q.x)*u;A.y=q.y+(hd[1]-q.y)*u;A.a=q.a+acf(this.kok.a+(h.a||0)-q.a)*u;A.z=q.z*(1-u)+(h.z||0)*u+Math.sin(PI*kis(q.t,0,1))*.05*S;A.e=yak(A.e,(1-q.t)*.35+(h.e||0),dt,.05);if(q.t>=1){A.ad=null;this.bas_ses&&this.bas_ses(i,.25);}}
    else{A.z=yak(A.z,h.z||0,dt,.06);A.e=yak(A.e,h.e||0,dt,.09);}}
   if(yur){const q=(this.faz+i*.5)%1;sal+=sg*Math.cos((q-.3)*2*PI);}}
  /* --- gövde --- */
  const yg=yur?kis(v/1.1,.25,1):0;this.sv=y(this.sv,yg,.2);const w=this.sv,c4=Math.cos((this.faz-.05)*4*PI),s2=Math.cos((this.faz-.30)*2*PI);
  const pel=[D.pel[0]-s2*.018*S*w,D.pel[1],D.pel[2]-(.028+.013*c4)*S*w];
  P.pel=yv(P.pel,pel,yur?.05:sr);P.pq=qk(P.pq,euler([(D.pr[0]||0)+Math.sin((this.faz-.05)*2*PI)*.09*w,(D.pr[1]||0)+.045*w*v,(D.pr[2]||0)+s2*.035*w]),f);P.gq=qk(P.gq,euler([(D.gr[0]||0)-Math.sin((this.faz-.05)*2*PI)*.17*w,(D.gr[1]||0)+.02*w,(D.gr[2]||0)-s2*.045*w]),f);
  const kq=Q([0,0,1],this.kok.a),W=v=>{const r=qv(kq,v);return[r[0]+this.kok.x,r[1]+this.kok.y,r[2]+this.kok.z];};
  const pq=qc(kq,P.pq);let H=W(P.pel);
  // bacak yetsin diye kalçayı indir
  const AN=[0,1].map(i=>{const A=this.ayk[i],aq=qc(Q([0,0,1],A.a),Q([1,0,0],-A.e)),tb=.125*S,az=bz[i].az;return{q:aq,p:ek([A.x,A.y,A.z],ek(qv(Q([0,0,1],A.a),[0,A.e>0?tb:-.05*S,0]),qv(aq,[0,A.e>0?-tb:.05*S,az])))};});
  if(!D.serbest)for(let i=0;i<2;i++){const hp=ek(H,qv(pq,cik(d.hip[i],d.H))),q=cik(AN[i].p,hp),L=(bz[i].b1+bz[i].b2)*.997,yt=Math.hypot(q[0],q[1]);if(boy(q)>L){const iz=Math.sqrt(Math.max(L*L-yt*yt,.01));H[2]-=Math.max(0,-q[2]-iz);}}
  const gq=qc(pq,P.gq),yq=qc(pq,qk([0,0,0,1],P.gq,.5)),CD=cik(d.C,d.H),C=ek(H,qv(yq,CD));
  /* --- kemikler --- */
  const M=(i,p,q,r)=>{const x=qv(q,[1,0,0]),yy=qv(q,[0,1,0]),z=qv(q,[0,0,1]),k=this.k,j=i*16,t=qv(q,r);k[j]=x[0];k[j+1]=x[1];k[j+2]=x[2];k[j+4]=yy[0];k[j+5]=yy[1];k[j+6]=yy[2];k[j+8]=z[0];k[j+9]=z[1];k[j+10]=z[2];k[j+12]=p[0]-t[0];k[j+13]=p[1]-t[1];k[j+14]=p[2]-t[2];k[j+15]=1;};
  M(0,H,pq,d.H);M(1,ek(H,qv(yq,CD),.5),yq,ek(d.H,CD,.5));M(2,C,gq,d.C);
  const by=ek(C,qv(gq,cik(this.boyn,d.C))),bq=qc(gq,euler([basA[0],-basA[1],basA[2]]));M(3,by,bq,this.boyn);this.gq=gq;this.basQ=bq;this.bas=ek(by,qv(bq,cik(d.N,this.boyn)));this.gogus=C;this.kalca=H;
  const G=this.g=[];const kp=(a,b,ra,rb)=>G.push([...a,ra,...b,rb??ra]);const s1=S*Math.sqrt(d.g);
  kp(ek(this.bas,qv(bq,[0,-.012*d.hs,.045*d.hs])),ek(this.bas,qv(bq,[0,.02*d.hs,-.055*d.hs])),.084*d.hs,.062*d.hs);kp(by,ek(C,qv(gq,[0,0,.1*S])),.05*S);kp(ek(C,qv(gq,[0,0,-.02*S])),ek(H,qv(pq,[0,0,.04*S])),.125*s1,.125*s1);kp(ek(C,qv(gq,[-.13*s1,0,.05*S])),ek(C,qv(gq,[.13*s1,0,.05*S])),.062*S);
  this.elD=[];
  for(let i=0;i<2;i++){const e=P.el[i],h=D.el[i],B=bz[i],sg=i?1:-1;
   let hp=h.p;if(w>.02&&!h.sabit){const sl=Math.sin((this.faz-.05)*2*PI)*sg*w*kis(v,.4,1.3);hp=[hp[0]-sg*Math.max(0,-sl)*.03*S,hp[1]-sl*.21*S,hp[2]+Math.abs(sl)*.035*S+(sl<0?-.0:.0)];}
   // hedef gövdeyle taşınır: göğüs çerçevesinde yumuşat
   const gl=h.dunya?this.yerel(h.p):hp;e.p=yv(e.p,gl,h.dunya?.09:(D.se||.11));e.d=yv(e.d,h.d||[sg*.35,-1,-.15],.15);
   const ykl=ek(C,qv(gq,cik(d.sho[i],d.C)));const uz=W(e.p);const yuk=ss(0,.35*S,uz[2]-ykl[2])*.045*S;const sh=ek(ykl,qv(gq,[-sg*yuk*.4,0,yuk]));
   let hq=qc(kq,e.q);let wr=cik(uz,qv(hq,B.kb));let[E,WR]=ik(sh,wr,B.l1,B.l2,qv(kq,e.d));let hn=car(cik(E,sh),cik(WR,E));if(boy(hn)<1e-5)hn=qv(kq,[1,0,0]);
   const uq=qc(cer(cik(E,sh),hn),qt(B.uq)),fq=qc(cer(cik(WR,E),hn),qt(B.fq));
   // el yönü: verilmişse hedefe, yoksa ön kolu izler
   const qh=h.f?cer(h.f,h.n.map(x=>-x)):qc(qt(kq),qc(fq,B.hq));e.q=qk(e.q,qh,h.f?fe:(o?1:1-Math.exp(-dt/.05)));
   // ön kol burulmasının yarısı ön kola
   const ax=nor(cik(WR,E)),n1=qv(fq,B.n0),n2=qv(hq,[0,0,-1]),u1=nor(ek(n1,ax,-nok(n1,ax))),u2=nor(ek(n2,ax,-nok(n2,ax))),bu=Math.atan2(nok(car(u1,u2),ax),nok(u1,u2));e.b=o?bu:e.b+acf(bu-e.b)*(1-Math.exp(-dt/.06));
   const o3=i*3+4;M(o3,sh,uq,d.sho[i]);M(o3+1,E,qc(Q(ax,kis(e.b,-2.4,2.4)*.5),fq),d.E[i]);M(o3+2,WR,qc(hq,qt(B.hq)),d.W[i]);
   const av=ek(WR,qv(hq,B.kb));this.elD.push({p:av,q:hq});kp(sh,E,.044*S,.038*S);kp(E,WR,.036*S,.027*S);kp(WR,ek(WR,qv(hq,[0,.11*S,-.01])),.03*S,.03*S);
   const hq2=ek(H,qv(pq,cik(d.hip[i],d.H))),A=this.ayk[i],an=AN[i],db=yv(P.ay[i].d,D.ay[i].d||[sg*.12,1,0],.15);P.ay[i].d=db;const[K,AK]=ik(hq2,an.p,B.b1,B.b2,qv(D.bagli?kq:Q([0,0,1],this.kok.a+acf(A.a-this.kok.a)*.5),db));let kn=car(cik(K,hq2),cik(AK,K));if(boy(kn)<1e-5)kn=qv(kq,[-1,0,0]);
   const o4=10+i*3;M(o4,hq2,qc(cer(cik(K,hq2),kn),qt(B.tq)),d.hip[i]);M(o4+1,K,qc(cer(cik(AK,K),kn),qt(B.sq)),d.K[i]);M(o4+2,AK,qc(an.q,Q([0,0,1],sg*.1587)),d.An[i]);
   kp(hq2,K,(d.kim==='halil'||d.kim==='sevgi'?.095:.07)*S,(d.kim==='halil'?.075:.052)*S);kp(K,AK,.05*S,.042*S);kp(AK,ek(AK,qv(an.q,[0,.13*S,-.05*S])),.045*S,.035*S);}
  this.ilk=false;return this.k;}
}
