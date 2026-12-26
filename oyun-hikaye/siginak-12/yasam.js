// Yaşam: beş kişinin odada kendi başına yaşaması. Yol bulma, iş seçimi, yan yana gelme, eşya taşıma.
import{Vucut,yon,acf,kis,ss,yak,qv}from'./vucut.js';
import{Beden}from'./beden.js';
import{durus}from'./durus.js';
import{heceler}from'./ses.js';
const R=(a,b)=>a+Math.random()*(b-a),sec=L=>L[Math.random()*L.length|0],PI=Math.PI,uz=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const KIM=['ipek','yusuf','murat','halil','sevgi'],AD={halil:'Halil',sevgi:'Sevgi',murat:'Murat',yusuf:'Yusuf',ipek:'İpek'};
export const RADYO=[-.12,1.36,1.0],BORU=[-1.98,3.30,1.38],KAPI=[-2.6,3.17,1.0],SIGORTA=[.52,3.33,1.12],MENFEZ=[-1.0,.70,2.25];
// yerler: x,y duruş noktası, a yön; oturaklarda px,py kalça, z yükseklik
export const YER={
 telsiz:{x:.03,y:2.14,a:PI},masaArka:{x:.66,y:2.10,a:PI},masaSol:{x:-.74,y:1.62,a:-PI/2},masaSag:{x:1.50,y:1.55,a:PI/2},masaOn:{x:.30,y:.86,a:0},
 sandalye:{x:1.44,y:2.16,a:PI+.36,px:.98,py:2.25,z:.491,yan:1},
 sandik:{x:-1.55,y:.71,a:PI+.43,px:-1.70,py:1.06,z:.416},
 ust:{x:3.2,y:2.06,a:PI,px:3.2,py:2.5,z:.52},
 ranza1:{x:1.88,y:2.10,a:PI,px:1.88,py:2.52,z:.52},ranza2:{x:2.52,y:2.06,a:PI,px:2.50,py:2.52,z:.52},
 yatak:{x:1.88,y:2.10,a:PI,px:1.98,py:2.52,z:.52,yx:2.52,yy:2.92,ya:PI/2,yz:.56},
 raf:{x:-1.27,y:2.62,a:0},kapi:{x:-2.60,y:2.74,a:0},boru:{x:-2.10,y:2.86,a:0},soba:{x:-2.62,y:1.12,a:2.1},su:{x:2.56,y:.98,a:-PI/2},
 cetele:{x:.20,y:2.94,a:0},resimler:{x:1.05,y:2.92,a:0},saat:{x:-.38,y:2.90,a:0},duvar:{x:3.22,y:1.86,a:-PI/2},sigorta:{x:.42,y:2.96,a:0},hali:{x:.32,y:.80,a:2.72},
 on1:{x:-.35,y:.80,a:PI},on2:{x:1.75,y:.95,a:PI*.9},sol:{x:-1.05,y:1.95,a:-1.2}};
/* ---- yürünebilir alan ---- */
const HU=.1,NX=71,NY=33,GX0=-3.5,GY0=.1,ENG=[[-.4,1.185,1.2,1.935],[.78,2.07,1.18,2.47],[-2.05,.86,-1.38,1.38],[-3.6,1.5,-2.93,2.0],[-1.17,.30,-.79,.54],[-2.9,.48,-2.54,.76],[-3.45,.48,-2.82,1.08],[2.8,.55,3.6,1.3],[1.6,2.44,3.6,3.4],[-1.86,2.95,-.68,3.4],[2.08,2.26,2.42,2.46],[.86,.62,1.24,.82],[-.72,.45,-.4,.65],[-3.6,.0,-2.45,.4]];
const cakis=(x,y,p)=>{if(x<-3.6+p||x>3.6-p||y<.12||y>3.4-p*1.1)return true;for(const[a,b,c,d]of ENG)if(x>a-p&&x<c+p&&y>b-p&&y<d+p)return true;return false;};
export const cakisX=cakis;
const IZG=new Uint8Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)IZG[j*NX+i]=cakis(GX0+i*HU,GY0+j*HU,.165)?1:0;
function yolBul(sx,sy,hx,hy,EN=[]){const ij=(x,y)=>[kis(Math.round((x-GX0)/HU),0,NX-1),kis(Math.round((y-GY0)/HU),0,NY-1)],kap=(i,j)=>{if(IZG[j*NX+i])return 1e3;const x=GX0+i*HU,y=GY0+j*HU;let c=0;for(const e of EN){const d=Math.hypot(e.x-x,e.y-y);if(d<.36)c+=14;else if(d<.55)c+=2;}return c;};
 const yakin=(i,j)=>{if(!IZG[j*NX+i])return[i,j];let b=null,m=99;for(let y=Math.max(0,j-6);y<=Math.min(NY-1,j+6);y++)for(let x=Math.max(0,i-6);x<=Math.min(NX-1,i+6);x++)if(!IZG[y*NX+x]){const d=Math.hypot(x-i,y-j);if(d<m){m=d;b=[x,y];}}return b||[i,j];};
 const[si,sj]=yakin(...ij(sx,sy)),[hi,hj]=yakin(...ij(hx,hy)),g=new Float32Array(NX*NY).fill(1e9),on=new Int32Array(NX*NY).fill(-1),A=[[0,sj*NX+si]],H=hj*NX+hi;g[sj*NX+si]=0;const bit=new Uint8Array(NX*NY);
 while(A.length){let m=0;for(let k=1;k<A.length;k++)if(A[k][0]<A[m][0])m=k;const n=A[m][1];A[m]=A[A.length-1];A.pop();if(bit[n])continue;bit[n]=1;if(n===H)break;const i=n%NX,j=n/NX|0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const x=i+dx,y=j+dy;if(x<0||y<0||x>=NX||y>=NY)continue;const q=y*NX+x,c=kap(x,y);if(c>=1e3||bit[q])continue;if(dx&&dy&&(IZG[j*NX+x]||IZG[y*NX+i]))continue;const ng=g[n]+Math.hypot(dx,dy)+c;if(ng<g[q]){g[q]=ng;on[q]=n;A.push([ng+Math.hypot(x-hi,y-hj),q]);}}}
 if(on[H]<0&&H!==sj*NX+si)return[{x:hx,y:hy}];const Y=[];for(let n=H;n>=0;n=on[n])Y.push({x:GX0+(n%NX)*HU,y:GY0+(n/NX|0)*HU});Y.reverse();
 const acik=(a,b)=>{const l=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(l/.05);for(let k=1;k<n;k++){const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;if(cakis(x,y,.15))return false;for(const e of EN)if(Math.hypot(e.x-x,e.y-y)<.40)return false;}return true;};
 const C=[];let a={x:sx,y:sy};for(let k=0;k<Y.length;){let j=Y.length-1;while(j>k&&!acik(a,Y[j]))j--;C.push(Y[j]);a=Y[j];k=j+1;}if(!cakis(hx,hy,.12))C[C.length-1]={x:hx,y:hy};return C;}
export const IPTAL={iptal:true};
/* sözün içinde geçen kelimeye göre el hareketi */
const JEST=[['sus',/şşş|susun|sessiz ol|fısılda/i],['dur',/\b(dur|durun|yeter|bekle|bekleyin|kıpırdama|yaklaşma|dokunma|geri çekil)/i],['bilmem',/bilmiyorum|bilmem|kim bilir|belki|neden\b|niye\b|ne yapa|nasıl yani/i],['say',/\b(bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|yüz)\b.*\b(bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|gün|kere|kutu|tane|litre|saniye)\b|say(dım|alım|ıyorum)/i],['hayir',/\b(hayır|asla|olmaz|yok\b|istemiyorum|imkânsız)/i],['soz',/söz ver|yemin|inan bana|güven|kalbim|vallahi/i],['yukari',/yukarı|dışarı|gökyüzü|güneş|tavan/i],['ben',/\b(ben|bana|beni|benim|bende|benden)\b/i],['sen',/\b(sen|sana|seni|senin|siz|sizin|size)\b/i]];
const kucuk=s=>s.toLocaleLowerCase('tr'),jestSec=(m,duy,H)=>{const s=kucuk(m).replace(/[^a-zçğıöşüâî\s]/g,' ');for(const[tur,re]of JEST){const r=new RegExp(re.source.replace(/\\b/g,'(?:^|\\s|$)'),'i'),q=r.exec(s);if(q&&(tur!=='ben'&&tur!=='sen'||Math.random()<.75)){const o=q.index/Math.max(1,s.length);return{tur,t:Math.max(.2,o*H.sure*.95),sn:Math.min(1.5,Math.max(.7,H.sure*(1-o)*.8))};}}if(duy==='ofke')return{tur:'yumruk',t:.35,sn:Math.min(1.6,H.sure*.6)};return Math.random()<.4&&m.length>18?{tur:'ac',t:.3,sn:Math.min(1.7,H.sure*.6)}:null;};
class Kisi{constructor(d,ad=d.kim){this.ad=ad;this.olc=1;this.boya=null;this.d=d;this.v=new Vucut(d);this.B=new Beden(d);this.dur='ayakta';this.o={};this.hiz=0;this.yol=null;this.hy=null;this.kan=null;this.j=null;this.is='';this.ne='';this.elde=null;this.oturak=null;this.mod={moral:0,gerilim:0};this.bekT=R(.5,4);this.sohbette=false;this.son={};this.tn={ipek:1.12,yusuf:1.12,murat:.92,halil:.98,sevgi:1.0}[d.kim]||1;}
 get x(){return this.v.kok.x;}get y(){return this.v.kok.y;}get bas(){return this.v.bas;}get tepe(){const b=this.v.bas,o=this.olc,z=this.v.kok.z;return o===1?b:[this.x+(b[0]-this.x)*o,this.y+(b[1]-this.y)*o,b[2]*o];}}
export class Yasam{
 /** api: {bekle(sn), saat(), ses, balon(k,metin,H,kime), kamera():[x,y,z]} */
 constructor(M,api){this.a=api;this.K={};this.M=M;for(const d of M.kisiler)this.K[d.kim]=new Kisi(d);this.L=KIM.map(k=>this.K[k]);this.yerde=[];this.dolu={};this.serbest=true;this.sahne=false;this.gece=false;this.konusan=new Set();
   for(const k of this.L)k.v.bas_ses=(i,h)=>api.ses.adim&&api.ses.adim(k.ad,k.x,h);}
 yolBul(a,b,c,d){return yolBul(a,b,c,d,[]);}
 /* misafir: var olan bir gövdeyi başka renkte kullanır */
 misafirEkle(ad,tip,boya){this.misafirSil();const d=this.M.kisiler.find(k=>k.kim===({erkek:'murat',genc:'yusuf',yasli:'halil',kadin:'sevgi',cocuk:'ipek'}[tip]||'murat')),k=new Kisi(d,'yabanci');k.boya=boya||[.45,.6,1.0];k.v.bas_ses=(i,h)=>this.a.ses.adim&&this.a.ses.adim('murat',k.x,h);k.v.koy(-2.6,2.66,PI);AD.yabanci=ad||'Yabancı';this.K.yabanci=k;this.L.push(k);return k;}
 misafirSil(){const k=this.K.yabanci;if(!k)return;if(k.j){k.j.i=true;k.j=null;}for(const o in this.dolu)if(this.dolu[o]==='yabanci')delete this.dolu[o];this.a.balonKapat('yabanci');delete this.K.yabanci;this.L=this.L.filter(q=>q!==k);}
 yokEt(ad){const k=this.K[ad];if(!k)return;if(ad==='yabanci')return this.misafirSil();if(k.j){k.j.i=true;k.j=null;}k.yol=null;k.kan=null;for(const o in this.dolu)if(this.dolu[o]===ad)delete this.dolu[o];k.oturak=null;k.elde=null;k.dur='ayakta';k.o={};this.L=this.L.filter(q=>q!==k);k.disarida=true;}
 getir(ad){const k=this.K[ad];if(!k||!k.disarida)return;k.disarida=false;k.v.koy(-2.6,2.66,PI);this.L.push(k);}
 /* ---- kare ---- */
 kare(dt){const t=this.a.saat();if(this.canli)this.canli.kare(dt,t);for(const k of this.L){this.yuru(k,dt);if(k.olcH!==undefined)k.olc=Math.abs(k.olc-k.olcH)<.004?k.olcH:yak(k.olc,k.olcH,dt,.35);
   const v=k.v,B=k.B;B.b=v.bas;const q=v.gq||[0,0,0,1],a=qv(q,[1,0,0]),b=qv(q,[0,1,0]),c=qv(q,[0,0,1]);B.r=[...a,...b,...c];
   const y=B.adim(dt,t),yur=k.hiz>.06||v.hizi>.10,D=durus(yur&&k.dur!=='dans'?'yuru':k.dur,v,B,t,{...k.o,eld:k.elde&&(k.elde.ad==='mik'?null:k.elde.ad),hizli:k.hiz>1.3});
   if(k.elde&&k.elde.ad==='mik'){const s=k.d.S,z=(D.pel[2]+(.355+.055)*s);D.el[0]={p:[-.06*s,.235*s,z-.12*s+(B.kon?.035*s:0)],f:[.45,.65,.6],n:[.8,-.5,-.1],d:[-.8,-.6,-.7]};}
   v.adim(dt,D,k.hiz,B.ba);k.y12=y;}
  // çarpışmayı yumuşat
  for(let i=0;i<this.L.length;i++)for(let j=i+1;j<this.L.length;j++){const a=this.L[i],b=this.L[j];if(a.yakinIzin===b.ad||b.yakinIzin===a.ad)continue;const d=uz(a,b);if(d<.40&&d>.01&&!(a.oturak&&b.oturak)){const n=(.40-d)*Math.min(1,dt*3),ux=(a.x-b.x)/d,uy=(a.y-b.y)/d;for(const[k,s]of[[a,1],[b,-1]])if(!k.oturak&&!k.kan&&!k.cakili){const x=k.x+ux*s*n,y=k.y+uy*s*n;if(!cakis(x,y,.14)){k.v.kok.x=x;k.v.kok.y=y;}}}}
  for(const e of this.yerde)if(e.dus){e.h-=9.8*dt;e.p[2]+=e.h*dt;e.p[0]+=(e.vx||0)*dt;e.p[1]+=(e.vy||0)*dt;if(e.p[2]<e.zt){e.p[2]=e.zt;if(e.h<-1&&e.ad!=='kagit'){e.h*=-.28;this.a.ses.dustu&&this.a.ses.dustu(e.ad,e.p[0],-e.h);e.vx*=.5;e.vy*=.5;}else{e.dus=false;e.h=0;}}if(e.ad==='kagit'){e.h=Math.max(e.h,-.9);e.don=(e.don||0)+dt*2.2;e.eg=e.dus?Math.sin(e.don*2.4)*.5:0;}}}
 golge(){const g=[];for(const k of this.L){if(k.olc===1)g.push(...k.v.g);else for(const c of k.v.g){const o=k.olc;g.push([k.x+(c[0]-k.x)*o,k.y+(c[1]-k.y)*o,c[2]*o,c[3]*o,k.x+(c[4]-k.x)*o,k.y+(c[5]-k.y)*o,c[6]*o,c[7]*o]);}}if(this.canli)g.push(...this.canli.golge());return g;}
 kemik(k){const o=k.olc;if(o===1)return k.v.k;const m=k.v.k,r=k.m2||(k.m2=new Float32Array(256));for(let i=0;i<16;i++){const j=i*16;for(let q=0;q<12;q++)r[j+q]=q%4===3?0:m[j+q]*o;r[j+12]=k.x+(m[j+12]-k.x)*o;r[j+13]=k.y+(m[j+13]-k.y)*o;r[j+14]=m[j+14]*o;r[j+15]=1;}return r;}
 get misafir(){const k=this.K.yabanci;return k?{d:k.d,k:this.kemik(k),y:k.y12,boya:k.boya}:null;}
 kisiler(){const o={};for(const k of this.L)if(k.ad!=='yabanci'&&k.y12)o[k.ad]={k:this.kemik(k),y:k.y12,boya:k.boya};return o;}
 esyalar(){const L=[],mt=(q,p,s=1)=>{const a=qv(q,[s,0,0]),b=qv(q,[0,s,0]),c=qv(q,[0,0,s]);return new Float32Array([...a,0,...b,0,...c,0,...p,1]);};
  for(const k of this.L){if(!k.elde)continue;const e=k.v.elD,n=k.elde.ad,iki=n==='defter';
   if(n==='mik'){const q=e[0].q;L.push(['mik',mt(carp(q,[0,0,0,1],'dik'),art(e[0].p,qv(q,[0,0,-.012])))]);}
   else if(iki){L.push(['defter',mt(carp(e[0].q,0,'ayna'),art(e[0].p,qv(e[0].q,[0,.02,-.028])))]);L.push(['kalem',mt(carp(e[1].q,0,'kalem'),art(e[1].p,qv(e[1].q,[-.012,.055,-.012])))]);}
   else if(n==='kagit')L.push(['kagit',mt(carp(e[1].q,0,'ayna'),orta(e[0].p,e[1].p,.01))]);
   else if(n==='kupa'){const q=dik(k.v.kok.a+PI/2);const p=k.oturak?orta(e[0].p,e[1].p,0):art(e[1].p,qv(e[1].q,[0,.01,-.03]));L.push(['kupa',mt(q,p)]);}
   else {const c=this.canli&&this.canli.L.get(n);if(c){const g=c.g,h=Math.min((g.hi[2]-g.lo[2])*c.s*.5,.22),f=dik(k.v.kok.a),cal=k.dur==='calgi',q=cal?art(e[1].p,qv(f,[.20,.05,-.16])):c.r>.13?orta(e[0].p,e[1].p,-h):art(e[1].p,qv(e[1].q,[0,.02,-.02]));if(c.r<=.13)q[2]-=h;L.push([n,mt(cal?qc(dik(k.v.kok.a+PI),ex(0,1,0,1.12)):f,q,c.s)]);}else L.push([n,mt(dik(k.v.kok.a),art(e[1].p,qv(e[1].q,[0,.02,n==='ilac'?-.02:-.035])))]);}}
  for(const e of this.yerde)L.push([e.ad,mt(e.eg?egik(e.a||0,e.eg):dik(e.a||0),e.p)]);if(this.canli)L.push(...this.canli.ciz(this.a.saat()));return L;}
 /* ---- yürüme ---- */
 yuru(k,dt){const v=k.v,K=v.kok;
  if(k.kan){const a=k.kan;a.t+=dt/a.sr;const u=ss(0,1,a.t);K.x=a.x0+(a.x1-a.x0)*u;K.y=a.y0+(a.y1-a.y0)*u;K.a=a.a0+acf(a.a1-a.a0)*u;k.hiz=0;if(a.t>=1){k.kan=null;a.r();}return;}
  if(k.yol){const Y=k.yol,h=Y.L[0],dx=h.x-K.x,dy=h.y-K.y,l=Math.hypot(dx,dy),son=Y.L.length===1;
   if(l<(son?.045:.16)||(son&&l<.12&&Y.eskiL<l)){Y.L.shift();Y.eskiL=9;if(!Y.L.length){k.yol=null;k.hiz=0;Y.r();return;}return;}Y.eskiL=l;
   const ha=yon(dx,dy),f=acf(ha-K.a);let kal=l;for(let i=1;i<Y.L.length;i++)kal+=uz(Y.L[i],Y.L[i-1]);
   let hz=Y.hiz*kis(1.15-Math.abs(f)*1.1,.0,1)*kis(kal/.45,.28,1);
   // önünde biri varsa yavaşla, uzun sürerse dolan
   let eng=null;for(const b of this.L){if(b===k||b.ad===Y.kime)continue;const d=uz(b,k);if(d<.62){const q=acf(yon(b.x-K.x,b.y-K.y)-K.a);if(Math.abs(q)<.9){eng=b;const on=b.yol&&b.ad<k.ad;hz*=on&&d>.42?.75:kis((d-.36)/.3,0,1);}}}
   if(eng){Y.tk=(Y.tk||0)+dt;const s=Y.son,yk=Math.hypot(s.x-K.x,s.y-K.y);if(Y.tk>.5&&yk<.55&&uz(eng,s)<.45&&!eng.yol){k.yol=null;k.hiz=0;Y.r();return;}if(Y.tk>.7){Y.tk=-.6;Y.L=yolBul(K.x,K.y,s.x,s.y,this.L.filter(b=>b!==k).map(b=>({x:b.x,y:b.y})));Y.dn=(Y.dn||0)+1;}if((Y.dn||0)>3){hz=Math.max(hz,.3);if(eng.kan===null&&!eng.oturak&&!eng.yol&&!eng.cakili){const d=uz(eng,k)||1,n=.35*dt,x=eng.x+(eng.x-k.x)/d*n,y=eng.y+(eng.y-k.y)/d*n;if(!cakis(x,y,.15)){eng.v.kok.x=x;eng.v.kok.y=y;}}}}
   k.hiz=yak(k.hiz,hz,dt,.16);K.a+=kis(f*(1-Math.exp(-dt/.14)),-4.2*dt,4.2*dt);K.x-=Math.sin(K.a)*k.hiz*dt;K.y+=Math.cos(K.a)*k.hiz*dt;Y.sr=(Y.sr||0)+dt;if(Y.sr>16+(Y.uz||0)*2){k.yol=null;k.hiz=0;Y.vaz=true;Y.r();}return;}
  k.hiz=yak(k.hiz,0,dt,.08);if(k.hiz<.02)k.hiz=0;if(k.hy!==null){const f=acf(k.hy-K.a);K.a+=kis(f*(1-Math.exp(-dt/.22)),-3.4*dt,3.4*dt);if(Math.abs(f)<.03)k.hy=null;}}
 /* ---- bir kişiye iş ver ---- */
 is(ad,ne,fn){const k=this.K[ad];if(!k||k.disarida||k.cansiz)return Promise.resolve(false);if(this.konusan.has(ad)){k.B.sus();this.a.balonKapat(ad);}if(k.j){k.j.i=true;if(k.j.kes)k.j.kes();}k.gid=null;const j=k.j={i:false};k.yol=null;k.ne=ne||'';k.sohbette=false;k.o={...(k.oturak?k.o:{})};delete k.o.hd;k.yakinIzin=null;if(!k.oturak)k.dur='ayakta';
  const c=new Bag(this,k,j);j.s=(async()=>{try{await fn(c);}catch(e){if(e!==IPTAL){if(k.j===j)k.j=null;throw e;}if(k.j===j){k.j=null;k.ne='';k.bekT=R(.5,2);if(!k.oturak){k.dur='ayakta';k.o={};}}return false;}if(k.j===j){k.j=null;k.ne='';k.bekT=R(.8,3.5);}return true;})();return j.s;}
 bosMu(ad){return!this.K[ad].j;}
 bak(ad,p,b=0){this.K[ad].B.bak(p,b);}
 basi(ad){const k=this.K[ad];return{get 0(){return k.tepe[0];},get 1(){return k.tepe[1];},get 2(){return k.tepe[2]+.01;}};}
 async soz(ad,metin,duygu='notr',kime=null,j=null){const k=this.K[ad];if(!k||k.disarida||k.cansiz||this.L.indexOf(k)<0)return;if(kime&&this.K[kime]&&this.K[kime].disarida)kime=null;const B=k.B;B.duygu(duygu);if(kime)B.bak(this.nere(kime),.05);await this.a.bekle(.22);if(j&&j.i)throw IPTAL;const H=heceler(metin,ad,duygu);H.kes=this.a.ses.seslendir?this.a.ses.seslendir(H,metin,k.d.kim,duygu,k.x):null;B.jest=jestSec(metin,duygu,H);B.konus(H);const okuma=Math.max(H.sure+.45,1.1+metin.length*.052);this.a.balon(k,metin,okuma,H,kime);
  for(const b of this.L)if(b!==k&&b.dinler!==false&&(b.ad===kime||(uz(b,k)<2.3&&Math.random()<.4&&!b.sohbette)))b.B.bak(this.basi(ad),b.B.m.tepki+R(0,.4));
  this.konusan.add(ad);await this.a.bekle(okuma-.12);this.konusan.delete(ad);if(j&&j.i){B.sus();throw IPTAL;}}
 nere(k){return k==='sen'||k==='kamera'?SEN:k==='radyo'?RADYO:k==='boru'?BORU:k==='kapi'?KAPI:k==='menfez'?MENFEZ:k==='tavan'?[0,1.4,2.7]:k==='duvar'?[3.6,1.86,1.4]:k==='defter'?(this.K.murat.elde?[this.K.murat.x-.1,this.K.murat.y-.35,.75]:this.basi('murat')):Array.isArray(k)?k:this.K[k]?this.basi(k):RADYO;}
 /* karşısındakinin yanında boş bir nokta */
 yanNokta(k,b,r=.72){const E=this.L.filter(q=>q!==k&&q!==b);let en=null,m=1e9;const v=b.v.kok;for(let i=0;i<16;i++){const a=i/16*2*PI,x=v.x-Math.sin(a)*r,y=v.y+Math.cos(a)*r;if(cakis(x,y,.19))continue;let c=Math.hypot(x-k.x,y-k.y)*.55+Math.abs(acf(a-v.a))*(b.oturak?.9:.35)+(y>2.7?.4:0);for(const e of E){const d=Math.min(Math.hypot(e.x-x,e.y-y),e.gid?Math.hypot(e.gid.x-x,e.gid.y-y):9);if(d<.55)c+=5;}if(c<m){m=c;en={x,y,a:yon(v.x-x,v.y-y)};}}
  if(!en&&r<1.2)return this.yanNokta(k,b,r+.2);return en;}
}
/* Bir işin içinden kullanılan komutlar; iş iptal edilirse hepsi IPTAL fırlatır */
class Bag{constructor(y,k,j){this.y=y;this.k=k;this.j=j;}
 b(){if(this.j.i)throw IPTAL;}
 async bekle(s){await this.y.a.bekle(s);this.b();}
 async bekleR(a,b){await this.bekle(R(a,b));}
 dur(ad,o={}){this.b();const k=this.k;k.dur=ad;k.o={...(k.oturak?{ot:k.oturak.z}:{}),...o,t0:this.y.a.saat()};}
 kay(x,y,a,sr){const k=this.k;return new Promise((r,x2)=>{k.kan={x0:k.x,y0:k.y,a0:k.v.kok.a,x1:x,y1:y,a1:a,sr,t:0,r};}).then(()=>this.b());}
 async kalk(){const k=this.k;while(k.kan)await new Promise(r=>{const e=k.kan.r;k.kan.r=()=>{e();r();};});const o=k.oturak;if(!o)return;k.oturak=null;if(k.dur==='yatak'){k.B.kapa=0;k.dur='otur';k.o={ot:o.z};await this.kay2(o.px,o.py,o.a,1.3);}
  k.dur='ayakta';k.o={};this.y.a.ses.kumas&&this.y.a.ses.kumas(k.x);await this.kay2(o.x,o.y,o.yan?PI/2:o.a,o.yan?1.0:.85);if(this.y.dolu[o.ad]===k.ad)delete this.y.dolu[o.ad];this.b();}
 kay2(x,y,a,sr){const k=this.k;return new Promise(r=>{k.kan={x0:k.x,y0:k.y,a0:k.v.kok.a,x1:x,y1:y,a1:a,sr,t:0,r};});}
 async git(x,y,a=null,o={}){this.b();const k=this.k;await this.kalk();this.b();if(k.dur!=='yuru')k.dur='ayakta',k.o={};const E=this.y.L.filter(b=>b!==k&&!b.yol&&b.ad!==o.kime).map(b=>({x:b.x,y:b.y})).concat(this.y.canli?this.y.canli.engeller():[]);
  if(Math.hypot(k.x-x,k.y-y)>.06){const L=yolBul(k.x,k.y,x,y,E),s=L[L.length-1];k.hy=null;if(!o.bakis){const p=L[0];k.B.bak([p.x+(p.x-k.x)*2,p.y+(p.y-k.y)*2,1.3*k.d.S],.05);}k.gid=s;let yl;await new Promise(r=>{yl=k.yol={L,r,son:s,uz:Math.hypot(k.x-s.x,k.y-s.y),hiz:(o.hiz||k.tn*(k.mod.moral<-2?.85:1))*Math.sqrt(k.d.S),kime:o.kime};this.j.kes=r;});this.j.kes=null;k.gid=null;this.b();if(yl.vaz)throw IPTAL;}
  if(a!==null)await this.don(a);}
 async yer(ad,o={}){const Y=YER[ad];await this.git(Y.x+(o.dx||0),Y.y+(o.dy||0),Y.a,o);}
 async don(a){const k=this.k;this.b();if(k.oturak)return;k.hy=a;const n=Math.abs(acf(a-k.v.kok.a));await this.bekle(.12+n*.28);}
 async donBak(p){const n=this.y.nere(p),k=this.k;k.B.bak(n);if(!k.oturak)await this.don(yon(n[0]-k.x,n[1]-k.y));}
 async otur(ad){this.b();const y=this.y,k=this.k,Y={...YER[ad],ad};if(k.oturak&&k.oturak.ad===ad){k.dur='otur';k.o={ot:Y.z};return true;}if(y.dolu[ad]&&y.dolu[ad]!==k.ad)return false;if(ad==='yatak'&&(y.dolu.ranza1||y.dolu.ranza2))return false;if(/ranza/.test(ad)&&y.dolu.yatak)return false;await this.kalk();this.b();y.dolu[ad]=k.ad;try{await this.git(Y.x,Y.y,Y.yan?PI/2:Y.a);}catch(e){if(!k.oturak)delete y.dolu[ad];throw e;}
  k.oturak=Y;k.dur='otur';k.o={ot:Y.z,t0:y.a.saat()};y.a.ses.kumas&&y.a.ses.kumas(k.x);await this.kay2(Y.px,Y.py,Y.a,Y.yan?1.1:.95);this.b();return true;}
 async yat(){if(!await this.otur('yatak'))return false;const k=this.k,Y=k.oturak;await this.bekle(.7);k.dur='yatak';k.o={ot:Y.yz};await this.kay2(Y.yx-(1-k.d.S)*.5,Y.yy,Y.ya,1.5);this.b();return true;}
 async soyle(m,d,b){this.b();await this.y.soz(this.k.ad,m,d,b,this.j);}
 bak(p,g=0){this.k.B.bak(this.y.nere(p),g);}
 duygu(d,g){this.k.B.duygu(d,g);}
 al(ad){this.b();this.k.elde=ad?{ad}:null;}
 async yanina(ad,r){const y=this.y,k=this.k,b=y.K[ad];await this.kalk();for(let i=0;i<3;i++){const n=y.yanNokta(k,b,r||(ad==='ipek'||k.ad==='ipek'?.64:.74));if(!n)return false;await this.git(n.x,n.y,null,{kime:ad});if(uz(k,b)<1.15)break;}await this.donBak(ad);return true;}
}
const SEN={get 0(){return SEN.f()[0];},get 1(){return SEN.f()[1];},get 2(){return SEN.f()[2];},f:()=>[0,-3,1.45],sen:1};export{SEN};
const art=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],orta=(a,b,z)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2+z],dik=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
const qc=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],ex=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)];},egik=(a,e)=>qc(dik(a),ex(1,0,0,e));
// el çerçevesi: y parmak yönü, -z avuç içi
const carp=(q,_,t)=>t==='dik'?qc(q,ex(0,1,0,PI/2)):t==='ayna'?qc(q,ex(0,1,0,PI)):qc(q,ex(1,0,0,2.35));
