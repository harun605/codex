import{motor}from'./motor.js';
import{TARZ}from'./tarz.js';
import{Ses,heceler}from'./ses.js';
import{Yasam,SEN,KIM,AD,YER,RADYO}from'./yasam.js';
import{Esyalar}from'./esya.js';
import{Dunya,YENI,kayitAc,DILIM,saatYaz,KAYNAK}from'./dunya.js';
import{Sahne}from'./sahne.js';
import{Ayikla,istem as yonIstem,yerelAnla,durum as yonDurum,ARKA}from'./yonetmen.js';
import{GECE,PARCA,GUNDUZ,KABUS}from'./geceler.js';
import{SIR}from'./sirlar.js';
import{Gunluk,ISLER,KIMLIK,ICSES,yorum,HAL}from'./gunluk.js';
import{Mudahale}from'./mudahale.js';
import{gece1,HAZIR,SINIF,istem,istemNot,adBul,sayiBul,NOT}from'./gece1.js';
const $=i=>document.getElementById(i),cv=$('c'),kis=(v,a,b)=>Math.min(b,Math.max(a,v)),R=(a,b)=>a+Math.random()*(b-a),q=new URLSearchParams(location.search),sec=L=>L[Math.random()*L.length|0];
const mobil=matchMedia('(pointer:coarse)').matches,az=matchMedia('(prefers-reduced-motion:reduce)').matches,DENE=q.has('dene');
const T={...TARZ[0],poz:2.5,sis:.11},ses=new Ses();let M=null,Y=null,G=null,X=null,E=null,D=null,S=null,olc=mobil?.8:1;
const B=k=>Y.K[k].B;
/* ---- zaman: sayfa gizliyken ve mola sırasında durur ---- */
let saat=0,durak=false;const bekler=new Set();
const bekle=sn=>new Promise(r=>bekler.add({t:saat+sn,r}));
function zaman(dt){if(durak)return;saat+=dt;for(const b of bekler)if(saat>=b.t){bekler.delete(b);b.r();}}
/* ---- kamera: yalnız oyuncu oynatır ---- */
const FOV=.42,TV=2*Math.tan(FOV/2),kh={x:0,z:1.27,d:1.5,u:9.4,y:0,p:.045},kn={...kh};let KS=null,takip=null,altPx=0;
const en=()=>innerWidth/innerHeight,tumU=()=>Math.max(9.2,7.5/(TV*en()));
const mpp=()=>kn.u*TV/innerHeight;
function sinir(k){const yarim=k.u*TV*en()/2,mx=Math.max(.0,3.6-yarim*.55);k.u=kis(k.u,1.7,tumU()*1.05);k.x=kis(k.x,-Math.min(3.3,mx),Math.min(3.3,mx));k.z=kis(k.z,.35,2.2);
 // bakış çizgisi odanın açık ön yüzünden geçsin
 const d=Math.max(.2,k.d),a=Math.atan((-3.3-k.x)/d),b=Math.atan((3.3-k.x)/d),m=k.u>12?.16:.62;k.y=kis(k.y,Math.max(-m,a),Math.min(m,b));k.p=kis(k.p,-.02,Math.min(.55,Math.atan((2.42-k.z)/d)));}
function bas(tum){takip=null;const dik=en()<1;Object.assign(kh,{x:dik&&!tum?-.4:0,z:1.27,d:1.5,y:0,p:.045,u:dik&&!tum?Math.min(tumU(),3.3/(TV*en())):tumU()});sinir(kh);}
function kamera(dt){if(takip){const k=Y.K[takip];kh.x=k.x;kh.d=k.y;kh.z=Math.max(.75,k.tepe[2]-.42);}sinir(kh);const s=az?1:1-Math.exp(-dt/(sur?.05:.16));for(const i in kn)kn[i]+=(kh[i]-kn[i])*(i==='d'?s*.6:s);
 const z=kn.z-(en()<1?95:22)*mpp(),h=[kn.x,kn.d,z];if(fx.sars>.01&&!az){const w=fx.sars*.045;h[0]+=Math.sin(saat*47)*w;h[2]+=Math.sin(saat*39+1)*w;}return KS={h,u:kn.u,y:kn.y,p:kn.p,g:[h[0]+Math.sin(kn.y)*Math.cos(kn.p)*kn.u,h[1]-Math.cos(kn.y)*Math.cos(kn.p)*kn.u,h[2]+Math.sin(kn.p)*kn.u],fov:FOV};}
SEN.f=()=>KS?KS.g:[0,-3,1.45];
const par=new Map();let sur=null;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);par.set(e.pointerId,[e.clientX,e.clientY]);sur={yol:(sur&&par.size>1?99:0),don:e.button===2||e.shiftKey,x:e.clientX,y:e.clientY,t:performance.now()};if(par.size===2)sur.c=cift();});
const cift=()=>{const[a,b]=[...par.values()];return{m:[(a[0]+b[0])/2,(a[1]+b[1])/2],l:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))};};
cv.addEventListener('pointermove',e=>{const o=par.get(e.pointerId);if(!o||!sur)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];par.set(e.pointerId,[e.clientX,e.clientY]);sur.yol+=Math.abs(dx)+Math.abs(dy);
 if(par.size>=2){const c=cift(),o2=sur.c||c;yakinlas(o2.l/c.l,c.m[0],c.m[1]);kh.y-=(c.m[0]-o2.m[0])*.0035;kh.p+=(c.m[1]-o2.m[1])*.0028;sur.c=c;sur.yol=99;}
 else if(sur.yol>7){if(sur.don){kh.y-=dx*.0035;kh.p+=dy*.0028;}else{if(takip)takibiBirak();kh.x-=dx*mpp();kh.z+=dy*mpp();}}sinir(kh);});
const bitir=e=>{par.delete(e.pointerId);if(sur&&!par.size){if(sur.yol<9&&e.type==='pointerup')dokun(e.clientX,e.clientY);sur=null;}else if(sur)sur.c=null;};cv.addEventListener('pointerup',bitir);cv.addEventListener('pointercancel',bitir);
function yakinlas(k,x=innerWidth/2,y=innerHeight/2){const u=kh.u,m=TV/innerHeight;kh.u=kis(u*k,1.7,tumU()*1.05);if(!takip){kh.x+=(x-innerWidth/2)*m*(u-kh.u);kh.z-=(y-innerHeight/2)*m*(u-kh.u);}sinir(kh);}
cv.addEventListener('wheel',e=>{e.preventDefault();yakinlas(Math.exp(kis(e.deltaY,-80,80)*.0022),e.clientX,e.clientY);},{passive:false});
cv.addEventListener('keydown',e=>{const a={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,.2],ArrowDown:[0,-.2]}[e.key];if(a){takibiBirak();kh.x+=a[0];kh.z+=a[1];}else if(e.key==='+')yakinlas(.85);else if(e.key==='-')yakinlas(1.18);else return;e.preventDefault();sinir(kh);});
addEventListener('resize',()=>{sinir(kh);altOlc();});
/* ---- kişiye dokunma ve bilgi kartı ---- */
let kart=null,kartT=0;
function izd(){return M.iz(KS.g,KS.h,FOV,innerWidth,innerHeight);}
function dokun(x,y){let en2=null,m=1e9;const iz=izd();for(const k of Y.L){const a=iz([k.tepe[0],k.tepe[1],k.tepe[2]+.1]),b=iz([k.x,k.y,k.v.kok.z+(k.dur==='yatak'?.4:.1)]);if(a[2]<=0)continue;const dx=b[0]-a[0],dy=b[1]-a[1],t=kis(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy+1),0,1),d=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t),sn=Math.max(24,.27/(a[2]*TV/innerHeight));if(d<sn&&d+a[2]*3<m){m=d+a[2]*3;en2=k.ad;}}
 kartAc(en2);}
function kartAc(ad){kart=ad;const k=$('kart');k.classList.remove('bulgu');$('kne').parentNode.hidden=$('takip').hidden=false;k.hidden=!ad;if(ad){k.querySelector('b').textContent=AD[ad];kartYaz();}else if(takip)takibiBirak();altOlc();}
function kartYaz(){const k=Y.K[kart];if(!k||k.disarida){kartAc(null);return;}const mi=kart==='yabanci';$('kart').querySelector('.kim').textContent=mi?'Kapıdan geldi. Kimse onu tanımıyor.':KIMLIK[kart];$('kne').textContent=k.ne||(k.oturak?'Oturuyor':'Ayakta duruyor');const h=mi?'sakin':D.hal(kart);$('khal').textContent=h[0].toLocaleUpperCase('tr')+h.slice(1);const y=mi||D.olu(kart)?[]:D.yakinlik(kart);$('kic').textContent=mi||D.olu(kart)?'':`“${ICSES[kart][yorum(k)]}”`+(y.length?' ':'');$('kyak').textContent=y.length?y.join('. ')+'.':'';$('takip').textContent=takip===kart?'Takibi bırak':'Yaklaş ve takip et';}
function takibiBirak(){takip=null;if(kart)kartYaz();}
$('takip').onclick=()=>{if(takip===kart)bas();else{takip=kart;kh.u=Math.min(kh.u,en()<1?5.6:4.4);}kartYaz();};
$('kkapa').onclick=()=>kartAc(null);$('tum').onclick=()=>bas(kh.u<tumU()*.97);
/* ---- ışık, renk, yağış, sis, sarsıntı ---- */
const isikS={a:.2,b:.5};let elle=null;const isik=(a,b)=>{elle=a>=.99&&b>=.99?null:{a,b};};
const GUN={'sabah':[1,1.12,[1,1,1],[1,1.03,1.10]],'öğle':[1,1.18,[1,1,1],[1.05,1.05,1]],'akşam':[1,.72,[1.04,.96,.86],[1.05,.98,.88]],'gece':[.92,.44,[1.04,.95,.84],[.9,1,1.12]]};
const TA=TARZ[0].A,TB=TARZ[0].B,ort=(a,b,s)=>{for(let i=0;i<3;i++)a[i]+=(b[i]-a[i])*s;};
const fx={l:null,t:null,renk:null,ta:[1,1,1],tb:[1,1,1],tit:0,yag:[1,0],yagH:0,yagS:0,sars:0,sarsH:0,sarsS:0,sisM:0,sisH:0,sisR:[.02,.025,.03],odaR:[1,1,1],odaH:[1,1,1],
 sifir(){Object.assign(this,{l:null,t:null,renk:null,tit:0,yagH:0,sarsH:0,sisH:0,odaH:[1,1,1]});},
 isik(o){if(o.lamba!==null)this.l=o.lamba;if(o.tavan!==null)this.t=o.tavan;if(o.renk!==undefined)this.renk=o.renk;if(o.titre)this.tit=saat+o.titre;if(o.renk===null&&(o.lamba===null||o.lamba>=.95))this.l=this.t=null;if(this.l!==null&&this.l>.3)d.karanlik=false;},
 yagis(t,m,sn){if(!t){this.yagH=0;return;}if(this.yag[0]!==t)this.yag=[t,0];this.yagH=m;this.yagS=saat+sn;},
 sis(m,r){this.sisH=m;if(r)this.sisR=r.map(v=>v*.09+.002);},oda(r){if(!r){this.odaH=[1,1,1];return;}const l=Math.max(.08,r[0]*.3+r[1]*.6+r[2]*.1);this.odaH=r.map(v=>kis(.25+v/l*.75*Math.min(1.5,.55+l*1.6),.12,2.4));},
 kare(dt){const s=1-Math.exp(-dt*2.2);this.yag[1]+=((saat<this.yagS?this.yagH:0)-this.yag[1])*s*.5;if(this.yag[1]<.004)this.yag[1]=0;this.sars+=((saat<this.sarsS?this.sarsH:0)-this.sars)*Math.min(1,dt*6);this.sisM+=(this.sisH-this.sisM)*s*.4;ort(this.odaR,this.odaH,s*1.4);
  const g=GUN[DILIM(d.saat)],r=this.renk;let a=[...g[2]],b=[...g[3]];if(r){const l=Math.max(.05,r[0]*.3+r[1]*.6+r[2]*.1),k=[0,1,2].map(i=>r[i]/l);a=k.map((v,i)=>kis(v*.5/TA[i],0,3.4));b=k.map((v,i)=>kis(v*.2/TB[i],0,5));}ort(this.ta,a,s*1.6);ort(this.tb,b,s*1.6);T.sis=.11+this.sisM*.75;T.der=this.sisM*.85;T.derR=this.sisR;
  let h=[g[0],g[1]];if(d.uyku)h=[.07,.13];if(elle)h=[elle.a*Math.min(1,g[0]*1.05),elle.b*(d.uyku?.5:1)];if(!d.karanlik&&!(elle&&elle.a<.2)){if(this.l!==null)h[0]=this.l;if(this.t!==null)h[1]=this.t;}if(saat<this.tit&&Math.sin(saat*31)*Math.sin(saat*13.7)>.15)h=[h[0]*.12,h[1]*.15];return h;}};
Object.defineProperty(fx,'sarsYap',{value(g,sn){fx.sarsH=g;fx.sarsS=saat+sn;}});
/* ---- konuşma balonları ---- */
const balonlar=new Map(),konusma=[],gecmis=[];
function balonAc(kim,ad,metin,okuma,H,p,ben){balonKapat(kim);const d=document.createElement('button');d.type='button';d.className='balon'+(ben?' ben':'');d.tabIndex=-1;const b=document.createElement('b'),t=document.createElement('p'),a=document.createElement('span'),i=document.createElement('i');b.textContent=ad;a.textContent=metin;t.append(a,i);d.append(b,t);$('bal').append(d);const o={d,a,i,p,metin,H,t0:saat,son:saat+okuma,x:0,y:0,w:d.offsetWidth,h:d.offsetHeight,ilk:true,tam:true};d.onclick=()=>{const q=p();takip=null;kh.x=q[0];kh.d=kis(q[1],.4,3);sinir(kh);};balonlar.set(kim,o);
 konusma.push(`${ben?'Ses':ad}: ${metin}`);if(konusma.length>60)konusma.shift();gecmis.push([ad,metin,ben]);if(gecmis.length>150)gecmis.shift();$('duy').textContent=`${ad}: ${metin}`;}
function balonKapat(kim){const o=balonlar.get(kim);if(!o)return;if(o.H&&o.H.kes)o.H.kes();balonlar.delete(kim);o.d.classList.add('git');setTimeout(()=>o.d.remove(),260);}
function balonKare(){if(!balonlar.size)return;const iz=izd(),W=innerWidth,L=[],alt=innerHeight-altPx-6,ust=$('ust').offsetHeight;
 for(const[k,o]of balonlar){if(saat>o.son){balonKapat(k);continue;}if(!o.tam){const t=saat-o.t0,S=o.H.L;let j=0;while(j<S.length-1&&S[j+1].t<=t+.03)j++;const b=o.metin.indexOf(' ',S[j]?S[j].i:0),c=j>=S.length-1||b<0?o.metin.length:b;if(t>.05&&c!==o.c){o.c=c;o.a.textContent=o.metin.slice(0,c);o.i.textContent=o.metin.slice(c);o.tam=c===o.metin.length;}}
  const p=o.p(),q=iz([p[0],p[1],p[2]+.21]);o.hx=q[0];o.hy=q[1];o.x=kis(q[0]-o.w/2,8,W-o.w-8);o.gy=q[1]-o.h-13;o.yn='';if(o.gy<ust&&q[1]>ust-60&&q[0]>0&&q[0]<W){const r=.19/(q[2]*TV/innerHeight)+12;if(q[0]+r+o.w<W-6){o.x=q[0]+r;o.yn='sol';}else if(q[0]-r-o.w>6){o.x=q[0]-r-o.w;o.yn='sag';}if(o.yn)o.gy=Math.max(ust,q[1]-4);}L.push(o);}
 L.sort((a,b)=>b.gy-a.gy);const K=[];for(const o of L){let y=Math.min(o.gy,alt-o.h);for(let n=0;n<6;n++){const c=K.find(k=>o.x<k.x+k.w+6&&o.x+o.w+6>k.x&&y<k.yy+k.h+6&&y+o.h+6>k.yy);if(!c)break;y=c.yy-o.h-8;}if(y<ust){y=ust;for(const k of K)if(o.x<k.x+k.w+6&&o.x+o.w+6>k.x&&y<k.yy+k.h+6&&y+o.h+6>k.yy){y=k.yy+k.h+8;}}o.yy=y;K.push(o);
  o.y=o.ilk?y:o.y+(y-o.y)*.25;o.ilk=false;const ix=kis(o.hx-o.x,16,o.w-16),dis=o.hx<4||o.hx>W-4;o.d.style.transform=`translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`;o.d.style.setProperty('--ix',ix.toFixed(0)+'px');o.d.dataset.yan=o.yn?o.yn:dis?(o.hx<4?'sol':'sag'):'';}}
/* ---- durum ve kayıt ---- */
let d=YENI(),kayitZ=0;
function sakla(){if(!D)return;d.esya=E.kayit();d.son=gecmis.slice(-60);d.isikler=fx.l!==null||fx.t!==null||fx.renk?{l:fx.l,t:fx.t,renk:fx.renk}:null;d.ruh=Object.fromEntries(KIM.map(k=>[k,{moral:+Y.K[k].mod.moral.toFixed(1),gerilim:+Y.K[k].mod.gerilim.toFixed(1)}]));const{karanlik,calan,kendi,...x}=d;try{localStorage.siginak12=JSON.stringify(x);}catch{}}
/* ---- Claude ---- */
let sample=null,izin='bekle',bekletS=0,akan=null;(async()=>{try{sample=window.claude?await window.claude.use('sample'):null;}catch{}})();
const claudeVar=()=>!!sample&&izin!=='yok'&&Date.now()>bekletS;
/** Claude'a sorar; f verilirse metin aktıkça çağrılır. İlk çağrıda izin sorulur, okumaya zaman kalsın. */
async function sorClaude(metin,sinir=izin==='bekle'?70000:20000,f=null){
 if(!claudeVar())return null;const ac=new AbortController();let zt,ilk=true;const sr=new Promise(r=>{const kur=ms=>{clearTimeout(zt);zt=setTimeout(()=>{ac.abort();r(null);},ms);};kur(sinir);sr_=kur;});if(f)akan=ac;
 try{const c=await Promise.race([sample(metin,{modelTier:'default',cache:false,signal:ac.signal,...(f?{onText:({text})=>{if(ac.signal.aborted)return;izin='var';sr_(22000);f(text);}}:{})}),sr]);izin=c?'var':izin;return c&&c.text||null;}
 catch(e){const k=e&&e.code||'';if(/not_granted|unavailable/.test(k))izin='yok';else if(k==='rate_limited'){bekletS=Date.now()+150000;durum('Claude kullanım sınırına geldi. Birkaç dakika hazır sahnelerle sürecek.',9);}return null;}finally{clearTimeout(zt);if(akan===ac)akan=null;}}
let sr_=()=>{};
const DUY=['notr','umut','korku','suphe','ofke','uzgun','saskin','gulus','fisilti'];
export function coz(t,bas){try{const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));const L=(Array.isArray(j.satirlar)?j.satirlar:[]).filter(s=>s&&KIM.includes(s.kim)&&typeof s.metin==='string'&&s.metin.trim()).slice(0,3).map(s=>[s.kim,s.metin.replace(/\s+/g,' ').trim().slice(0,170),DUY.includes(s.duygu)?s.duygu:'notr',s.bak==='sen'||(KIM.includes(s.bak)&&s.bak!==s.kim)?s.bak:bas==='not'?'kagit':'sen']);
 if(!L.length&&!j.mola)return null;const gec=Object.keys(HAZIR[bas]||{});return{sinif:gec.includes(j.sinif)?j.sinif:null,ad:typeof j.ad==='string'&&/^[\p{L} .'-]{2,24}$/u.test(j.ad.trim())?j.ad.trim():null,mola:j.mola===true,L};}catch{return null;}}
const TEHLIKE=/intihar|kendimi (öldür|as|kes)|ölmek istiyorum|canıma kıy/i,TEHLIKE2=/intihar et(mek|sem|eceğim|cem)|kendimi (öldür|as|kes)|(?<!\p{L})ölmek istiyorum|canıma kıy/iu;
/* ---- odadaki söz ---- */
const yer=k=>k==='sen'||k==='kamera'?Y.nere('radyo'):k==='kagit'?Y.nere('murat'):Y.nere(k);
async function de(kim,metin,duygu='notr',bak='sen'){const hedef=bak==='sen'?'radyo':bak==='kagit'?'murat':bak;await Y.soz(kim,metin,duygu,hedef===kim?'radyo':hedef);await bekle(R(.18,.45));if(Math.random()<.35)B(sec(KIM.filter(k=>k!==kim))).basSalla(duygu==='uzgun'||duygu==='suphe'?0:1);}
function hepsi(duygu,bak,ayri={}){for(const k of KIM){const b=B(k),g=b.m.tepki;bekle(g*.7).then(()=>b.duygu(ayri[k]||duygu,k==='halil'?.7:1));if(!(k==='murat'&&b.yaz>0))b.bak(yer(bak),g+R(0,.35));}}
/* ---- yazı kutusu: "Ne olsun?" ve telsiz ---- */
const form=$('yaz'),gir=$('gir');let gonder=null,ozel=null,kip='olsun',soruO=null,ilkSoz=null;const istekler=[];
form.onsubmit=e=>{e.preventDefault();const m=gir.value.replace(/\s+/g,' ').trim();if(!m){gir.focus();return;}gir.value='';if(matchMedia('(pointer:coarse)').matches)gir.blur();gonderil(m);};
function gonderil(m){if(ozel)return ozel(m);if(kip==='telsiz'){if(gonder)return gonder(m);return konusTelsiz(m);}return istek(m);}
function kipYaz(k){if(k)kip=k;const o=ozel?ozel.o:null;$('kip').hidden=!!ozel;$('kolsun').setAttribute('aria-pressed',kip==='olsun');$('ktel').setAttribute('aria-pressed',kip==='telsiz');$('vaz').hidden=!ozel;
 gir.placeholder=o?o.ipucu:kip==='olsun'?'Ne olsun? Yaz, olsun.':soruO?soruO.ipucu:d.temas?'Telsize ne diyorsun?':'Telsize ilk sözün';$('bas').textContent=o?o.dugme:kip==='olsun'?'Olsun':'Konuş';
 const L=o?o.oneri:kip==='telsiz'&&soruO?soruO.oneri:null;$('one').hidden=!L||!L.length;$('one').replaceChildren(...(L||[]).map(m=>{const b=document.createElement('button');b.type='button';b.textContent=m;b.onclick=()=>gonderil(m);return b;}));form.dataset.soru=soruO&&!o?1:0;altOlc();}
$('kolsun').onclick=()=>kipYaz('olsun');$('ktel').onclick=()=>kipYaz('telsiz');
function formAc(o){soruO=o;kipYaz('telsiz');panelYaz();}
function formKapa(){gonder=null;soruO=null;kipYaz();panelYaz();}
/** kâğıt ya da haber metni ister; vazgeçilirse null */
const yazdir=o=>new Promise(r=>{ozel=m=>{ozel=null;kipYaz();panelYaz();r(m);};ozel.o=o;kipYaz();panelYaz();gir.focus();});
$('vaz').onclick=()=>ozel&&ozel(null);
function dalgin(){const a=sec(KIM),b=sec(KIM);if(a!==b&&!(a==='murat'&&B('murat').yaz>0)){B(a).bak(yer(b));B(a).bak(yer('radyo'),R(.9,1.8));}}
async function sor(bas,o){if(bas==='ilk'&&ilkSoz){const m=ilkSoz;ilkSoz=null;return konusSen('ilk',m);}for(const k of KIM)if(k!=='murat')B(k).bak(yer('radyo'),B(k).m.tepki+R(.1,.6));ses.ayar({ciz:.05},.8);if(o.kanit)masaAc();formAc(o);
 let cevap;gonder=m=>{cevap=m;};const t0=saat;let sus=0,esk=saat,bakT=R(3,6),dal=saat;
 while(cevap===undefined){await bekle(.05);const n=saat-t0;if(gir.value)esk=saat;if(istekler.length){await istekYap(istekler.shift());await toplan(true);esk=saat;kipYaz();}if(saat-dal>bakT){dal=saat;bakT=R(2.5,6);dalgin();}
  if(o.sus&&o.sus[sus]&&saat-esk>(sus?26:o.kanit?34:17)&&document.activeElement!==gir){const s=o.sus[sus++];await de(s[0],s[1],s[2],'sen');esk=saat;}}
 const gec=bas!=='ilk'&&bas!=='serbest'&&saat-t0>45?Math.round(saat-t0):0;formKapa();masaKapa();if(cevap===null)return null;
 return konusSen(bas,cevap,gec);}
async function konusSen(bas,cevap,gec=0){ses.mandal(1);ses.ayar({ciz:.02},.1);const H=heceler(cevap,'ses'),okuma=Math.max(1.6,Math.min(6,1+cevap.length*.05));
 const c={bas,m:cevap,gec,sinif:SINIF[bas](cevap),ad:null};c.ip=TEHLIKE.test(cevap)?Promise.resolve('{"mola":true,"satirlar":[]}'):sorClaude(istem(bas,cevap,d.iddia,konusma,gec,d.not));
 balonAc('sen','Sen, telsizde',cevap,okuma+1.2,H,()=>[RADYO[0],RADYO[1],RADYO[2]+.05],1);
 for(const k of KIM){const b=B(k);if(k==='murat'&&Y.K.murat.elde?.ad==='defter'){b.yazBasla(okuma+1.5);}else b.bak(yer('radyo'),b.m.tepki*.7);}
 await bekle(okuma);ses.mandal(0);ses.ayar({ciz:.035},.6);
 if(bas==='kimlik'||bas==='serbest')c.ad=adBul(cevap);if(bas==='kisi')c.sayi=c.sinif==='tek'?1:sayiBul(cevap);
 return c;}
async function karsilik(c){let r=null;if(c.ip){let hz=false;c.ip.then(()=>hz=true);const t0=saat;let ne=0;while(!hz){await bekle(.1);const n=saat-t0;
   if(ne===0&&n>1){ne=1;B('halil').bak(yer('sevgi'));B('sevgi').bak(yer('halil'),.4);B('murat').yazBasla(4);}
   if(ne===1&&n>4){ne=2;B('sevgi').bak(yer('ipek'));B('ipek').bak(yer('sevgi'),.3);B('halil').bak(yer('radyo'),.2);}
   if(n>8&&n>ne*3){ne=n/3+1;dalgin();}}
  const t=await c.ip;r=t?coz(t,c.bas):null;}
 if(r&&r.mola)await mola();
 if(r){if(r.sinif)c.sinif=r.sinif;if(r.ad&&c.bas!=='yarin')c.ad=r.ad;}
 if(c.ad&&!d.ad)d.ad=c.ad;if(c.sayi&&!d.sayi)d.sayi=c.sayi;d.iddia.push({gece:d.gece,bas:c.bas,soru:NOT[c.bas],soz:c.m,sinif:c.sinif,gec:c.gec});
 const gv=(k,n)=>d.guven[k]+=n,md=(k,m,g)=>{const x=Y.K[k].mod;x.moral+=m;x.gerilim=Math.max(0,x.gerilim+g);};if(c.sinif==='gizledi'||c.sinif==='inkar'){gv('halil',-2);gv('sevgi',-1);md('halil',-.5,1);}if(c.sinif==='ad_verdi'||c.sinif==='kabul')gv('halil',1);if(c.sinif==='emin_degil'){gv('halil',1);gv('murat',1);}if(c.sinif==='guvenli'){md('ipek',2,0);md('sevgi',1,0);}if(c.sinif==='tehlikeli'){md('ipek',-1.5,1);md('yusuf',-1,1);}if(c.bas==='yarin'){gv('ipek',c.sinif==='evet'?2:-2);md('ipek',c.sinif==='evet'?2:-2,0);}
 let L=r&&r.L;if(!L){const h=(HAZIR[c.bas]||{})[c.sinif];L=typeof h==='function'?h(c):h||[];if(c.gec&&!d.gecUyari){d.gecUyari=true;L=[['yusuf','Cevap çok geç geldi. Hat mı yavaş, sen mi?','suphe'],...L];}}
 for(const s of L)await de(s[0],s[1],s[2],s[3]||'sen');c.canli=!!r;}
async function celiski(c){if(sample&&izin==='var')return;const o=d.iddia.find(i=>i.bas==='kisi');if(!o)return;const zit=(o.sinif==='kalabalik'&&c.sinif==='evet')||(o.sinif==='tek'&&c.sinif==='hayir');if(!zit)return;d.celiski=[o.soz,c.m];
 B('halil').bak(yer('murat'),.3);await de('murat',`Az önce başka söyledin. Burada yazıyor: “${o.soz.replace(/[.!?]+$/,'')}.”`,'suphe','defter');await de('halil','Hangisi doğru?','ofke','sen');await bekle(.8);}
/* bu gece dışarıdan yapılanlar soruluyor */
async function olaylar(){const s=d.say,L=[];if(s.boru)L.push('boru');if(s.isik)L.push('ışık');if(s.menfez)L.push('havalandırmadan düşenler');if(s.muzik)L.push('müzik');if(s.kapi)L.push('kapı');if(!L.length)return;
 B('murat').yazBasla(3);await de('murat',`Bir şey soracağım. Bu gece ${L.length>1?L.slice(0,-1).join(', ')+' ve '+L[L.length-1]:L[0]}. Sırayla yazdım.`,'suphe','defter');await de('halil',L.length>1?'Hepsi sen miydin?':'Sen miydin?','suphe','sen');
 const c=await sor('olay',{ipucu:'Sen miydin?',oneri:['Evet, bendim.','Hayır, ben değildim.'],sus:[['yusuf','Sustu. Demek ki oydu.','suphe']]});await karsilik(c);}
async function mola(){durak=true;await new Promise(r=>{const x=document.createElement('div');x.className='ort';const b=document.createElement('div');const p=document.createElement('p');p.textContent='Burada oyunu durduruyorum. Yazdığın gerçekten seninle ilgiliyse, bunu tek başına taşıma. Hemen konuşabileceğin birini ara; acil bir durumdaysan 112’yi ara.';const k=document.createElement('button');k.textContent='Oyuna dön';k.onclick=()=>{x.remove();r();};b.append(p,k);x.append(b);document.body.append(x);k.focus();});durak=false;}
/* ---- masan: bulanık kamera ve bozuk sayaç ---- */
let masaZ=0;const kam=$('kam').getContext('2d');let kar=null;
function masaAc(){$('masa').hidden=false;let gd=.42,k=0;const say=document.createElement('canvas');say.width=200;say.height=150;const g=say.getContext('2d'),im=g.createImageData(200,150);kar=kar||Array.from({length:70},()=>[Math.random()*320,Math.random()*240,R(.4,1.6)]);
 const ciz=()=>{k++;const t=k/9,f=kam;f.globalCompositeOperation='source-over';f.filter='none';const s=f.createLinearGradient(0,0,0,240);s.addColorStop(0,'#1c4a30');s.addColorStop(.56,'#3f8f5c');s.addColorStop(.6,'#2b6a43');s.addColorStop(1,'#123322');f.fillStyle=s;f.fillRect(0,0,320,240);
  f.filter='blur(2.2px)';const kx=Math.sin(t*.4)*2;f.fillStyle='#0a2416';f.fillRect(18+kx,62,64,90);f.fillRect(92+kx,84,40,66);f.fillRect(236+kx,48,70,104);f.fillStyle='#143a26';for(let i=0;i<9;i++)f.fillRect(24+kx+(i%3)*20,70+(i/3|0)*24,11,14);for(let i=0;i<12;i++)f.fillRect(243+kx+(i%3)*21,56+(i/3|0)*23,12,13);
  f.strokeStyle='#071b10';f.lineWidth=4;f.beginPath();f.moveTo(172+kx,40);f.lineTo(176+kx,168);f.moveTo(154+kx,54);f.lineTo(192+kx,51);f.stroke();f.lineWidth=1.2;f.beginPath();f.moveTo(156+kx,54);f.quadraticCurveTo(90,92,0,60);f.moveTo(190+kx,52);f.quadraticCurveTo(250,84,320,50);f.stroke();
  // karaltı: insan mı, direk mi belli değil
  const o=.55+.3*Math.sin(t*.7);f.filter='blur(3.4px)';f.fillStyle=`rgba(5,22,12,${o})`;f.beginPath();f.ellipse(208+kx,139,4.6,5.4,0,0,7);f.fill();f.beginPath();f.ellipse(208+kx,159,7.5,16,0,0,7);f.fill();f.filter='none';
  f.fillStyle='#bff0cb';f.globalAlpha=.5;for(const q of kar){q[1]+=q[2]*2.4;q[0]+=Math.sin(t+q[2]*9)*.8-.7;if(q[1]>240){q[1]=0;q[0]=Math.random()*330;}f.fillRect(q[0],q[1],q[2]*1.5,q[2]*1.5);}f.globalAlpha=1;
  for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=v*.55;im.data[i+1]=v;im.data[i+2]=v*.65;im.data[i+3]=70;}g.putImageData(im,0,0);f.imageSmoothingEnabled=false;f.globalAlpha=az?.35:.55+.35*Math.max(0,Math.sin(t*.9))**6;f.drawImage(say,0,0,320,240);f.globalAlpha=1;
  f.fillStyle='#00120a55';for(let y=0;y<240;y+=3)f.fillRect(0,y,320,1);if(!az&&Math.random()<.10){const y=Math.random()*220;f.drawImage($('kam'),0,y,320,9,R(-16,16),y,320,9);}
  f.fillStyle='#d6ffdf';f.font='600 14px "Saira Condensed",sans-serif';f.fillText('KAMERA 1   03:14',12,24);
  if(k%5===0){gd=kis(gd+R(-.16,.17),.18,1.35);if(Math.random()<.06)gd=R(1.6,3.4);$('gd').textContent=gd.toFixed(2).replace('.',',');}if(Math.random()<gd*.28)ses.tik();};
 ciz();masaZ=setInterval(ciz,az?600:105);}
function masaKapa(){clearInterval(masaZ);$('masa').hidden=true;}
/* ---- Murat'ın defteri ---- */
const SINIFY={ilk:{ses:'Duyduk. Hepimiz.',yardim:'Yardım istedi.',ters:'Ters biri.'},kimlik:{ad_verdi:'İsim verdi. Doğru mu, bilmiyorum.',gizledi:'Söylemedi.',yarim:'Tam cevap değil.'},kisi:{tek:'Bir kişi.',kalabalik:'Yusuf tek ses duymuş.',gizledi:'Söylemedi.',belirsiz:'Sayı yok.'},disari:{guvenli:'Güvenli diyor. Halil inanmadı.',tehlikeli:'Çıkmak yok.',emin_degil:'Emin değil.'},yalniz:{evet:'Yalnızmış.',hayir:'Yalnız değilmiş.',gecistirdi:'Cevap vermedi.'},olay:{kabul:'Kabul etti. Demek yakın.',inkar:'Ben değilim dedi.',gecistirdi:'Açık konuşmadı.'},yarin:{evet:'Söz verdi. İpek sevindi.',hayir:'Söz vermedi.'}};
const bugun=()=>({gun:d.gun,gece:d.gece,not:[...d.not],soz:d.iddia.filter(i=>i.gece===d.gece).map(i=>({soru:NOT[i.bas]||i.soru||'Ses konuştu.',soz:i.soz,m:((SINIFY[i.bas]||{})[i.sinif]||'')+(i.gec?` ${i.gec} saniye sustu.`:'')}))});
function sayfaYaz(el,s){const e=(t,m,c)=>{const x=document.createElement(t);if(m!==undefined)x.textContent=m;if(c)x.className=c;el.append(x);return x;};e('h2',s.baslik||`Gün ${s.gun}`);if(s.gun===400&&!s.baslik)e('p','Çorba, bezelye. Telsizde ilk ses.');for(const n of s.not||[])e('p',n);if(!s.not?.length&&!s.soz?.length)e('p','Yazacak bir şey olmadı.');
 for(const i of s.soz||[]){e('p',i.soru,'s');const a=document.createElement('q');a.textContent=i.soz;e('p').append(a);if(i.m){const m=document.createElement('em');m.textContent=i.m;e('p').append(m);}}}
/** defteri tam ekran açar; kapanınca çözülür */
function defterAc(sayfalar,alt,dugme){const s=$('say');s.replaceChildren();sayfalar.forEach(q=>sayfaYaz(s,q));$('sonm').textContent=alt||'';$('geri').textContent=dugme||'Odaya dön';$('def').hidden=false;$('def').scrollTop=0;$('alt').hidden=$('ust').hidden=true;return new Promise(r=>$('geri').onclick=()=>{$('def').hidden=true;$('alt').hidden=$('ust').hidden=false;altOlc();r();});}
/* ---- durum panosu ---- */
let sekme='durum';
function panoAc(k){if(k)sekme=k;const L=$('dokl');L.replaceChildren();const e=(t,m,c,ust=L)=>{const x=document.createElement(t);if(m!==undefined)x.textContent=m;if(c)x.className=c;ust.append(x);return x;};for(const b of $('sek').children)b.setAttribute('aria-pressed',b.dataset.s===sekme);
 if(sekme==='konus'){for(const[a,m,b]of(gecmis.length?gecmis.slice(-90):[['','Henüz kimse konuşmadı.']])){const p=e('p');const k=e('b',a,b?'ben':'',p);p.append(' '+m);}}
 else if(sekme==='defter'){const s=e('div',undefined,'kagit');[...d.sayfa,bugun()].reverse().forEach(q=>sayfaYaz(s,q));}
 else if(sekme==='sir'){const n=Object.keys(SIR).length;e('p',`${n} gizli köşeden ${d.sir.length} tanesini buldun. Odada yaklaşıp parlayan noktalara dokun; bazıları ileriki gecelerde açılır.`,'so');for(const k of d.sir){const s=SIR[k];if(!s)continue;e('h3',s.yer);s.m.forEach(m=>e('p',m));}}
 else if(sekme==='ayar'){const b=e('button',d.seriKapali?'Kendiliğinden olaylar: kapalı':'Kendiliğinden olaylar: açık','ayar');b.onclick=()=>{d.seriKapali=!d.seriKapali;panoAc();};e('p','Açıkken Claude günde birkaç kez kendi kendine küçük bir olay yazar. Bu da, yazdığın her istek ve telsiz konuşması gibi, senin Claude kullanımından düşer.','so');
  const c=e('button','Her şeyi eski hâline getir','ayar');c.onclick=()=>{panoKapa();istek('Her şey eski haline dönsün',true);};e('p','Işığı, renkleri, boyları ve yağışı normale döndürür. Ölenler ve gidenler geri gelmez; onu ayrıca yazabilirsin.','so');
  const x=e('button','Baştan başla','ayar');let em=0;x.onclick=()=>{if(!em++){x.textContent='Emin misin? Bütün geceler silinir.';return;}panoKapa();try{localStorage.removeItem('siginak12');}catch{}kur(null);bas();ses.muzik(null);durum('400. gün. Baştan başladın.',5);};}
 else{const g=e('div',undefined,'kay');for(const k in KAYNAK){const v=d.kaynak[k],r=e('div',undefined,v<=(k==='ilac'?0:3)?'az':'',g);e('span',KAYNAK[k][0],'',r);e('strong',`${Math.round(v)} ${KAYNAK[k][1]}`,'',r);}const r=e('div',undefined,d.isi<12?'az':'',g);e('span',d.soba&&d.kaynak.yakit>0?'Isı, soba yanıyor':'Isı, soba sönük','',r);e('strong',`${Math.round(d.isi)}°`,'',r);
  for(const k of KIM){const p=e('div',undefined,'kisi');e('b',AD[k],'',p);const h=D.hal(k);e('span',h[0].toLocaleUpperCase('tr')+h.slice(1)+(D.olu(k)?'':`. Sağlık ${Math.round(d.saglik[k])}/10.`),'',p);const y=D.olu(k)?[]:D.yakinlik(k);if(y.length)e('span',y.join('. ')+'.','so',p);}if(Y.K.yabanci){const p=e('div',undefined,'kisi');e('b',AD.yabanci,'',p);e('span','Misafir.','',p);}}
 $('dokum').hidden=false;if(sekme==='konus')L.scrollTop=L.scrollHeight;else L.scrollTop=0;}
const panoKapa=()=>{$('dokum').hidden=true;$('dok').focus();};$('dok').onclick=()=>panoAc();$('dkapa').onclick=panoKapa;$('sek').onclick=e=>{const b=e.target.closest('button');if(b)panoAc(b.dataset.s);};
/* ---- gizli köşeler ---- */
const izler=new Map();
function sirBul(k){return Object.entries(SIR).filter(([i,s])=>s.g<=d.gece&&(!k||s.yer===k)&&!d.sir.includes(i));}
function izKare(){const ac=kn.u<8.6&&!$('ust').hidden;const L=new Map();if(ac)for(const[i,s]of sirBul()){const k=s.p.join();if(!L.has(k))L.set(k,s);}for(const[k,b]of izler)if(!L.has(k)){b.remove();izler.delete(k);}if(!L.size)return;const iz=izd();
 for(const[k,s]of L){let b=izler.get(k);if(!b){b=document.createElement('button');b.type='button';b.className='iz';b.setAttribute('aria-label','Gizli köşe: '+s.yer);b.onclick=()=>sirAc(s.p.join());$('izl').append(b);izler.set(k,b);}const q=iz(s.p);b.style.transform=`translate(${(q[0]-22).toFixed(1)}px,${(q[1]-22).toFixed(1)}px)`;b.style.visibility=q[2]<=0||q[0]<0||q[0]>innerWidth||q[1]<50||q[1]>innerHeight-altPx?'hidden':'visible';}}
function sirAc(p){const a=sirBul().find(([,s])=>s.p.join()===p);if(!a)return;const[i,s]=a;d.sir.push(i);sakla();kart=null;const k=$('kart');k.hidden=false;k.classList.add('bulgu');k.querySelector('b').textContent=s.yer;k.querySelector('.kim').textContent=s.m[0];$('kne').parentNode.hidden=true;$('kic').textContent=s.m[1]||'';$('takip').hidden=true;ses.efekt('islik');altOlc();}
/* ---- yönetmen: Claude ya da hazır anlayıcı ---- */
let senaryo=null,bekleyen=0;
const kuruyor=v=>{$('kur').hidden=!v;altOlc();};
/** görevi sahneye çevirip oynatır. yerel(): Claude yoksa adımlar. Dönen: {canli,sor,yok,bitti,bos} */
async function yonet(gorev,yerel,basladi){if(akan)akan.abort();const no=++bekleyen;let q=null,canli=false;const kes=()=>no!==bekleyen||q&&S.q!==q;
 if(claudeVar()){kuruyor(true);let on='';const al=j=>{if(kes())return;if(!q)q=S.baslat();if(S.ekle(q,j)&&!canli){canli=true;kuruyor(false);basladi&&basladi();}};let a=new Ayikla(al);const ver=t=>{if(on&&!t.startsWith(on.slice(0,60)))a=new Ayikla(al);on=t;a.ver(t);};
  const t=await sorClaude(yonIstem(D,Y,E,konusma,gorev),undefined,ver);if(t&&!kes())ver(t);if(no===bekleyen)kuruyor(false);if(no!==bekleyen&&!canli)return{kesildi:true};if(q&&q.i)return{kesildi:true};}
 if(!q)q=S.baslat();let bos=false;if(!canli){const L=(yerel&&yerel())||[];bos=!L.length;for(const x of L)S.ekle(q,x);basladi&&basladi();}
 const s=await S.bitir(q);if(s.mola)await mola();if(s.yok)durum(s.yok,9);sakla();panelYaz();return{...s,canli,bos,kesildi:q.i};}
const ORNEK='kedi gelsin, kar yağsın, herkes dans etsin, Halil ile Yusuf barışsın';
let bekIst=null;
async function istekYap(m,sessiz){gecmis.push(['Sen',m,1]);durum(`“${m}”`,6);if(X.surer&&d.calan){X.muzikDur();}if(bekIst)m=(bekIst+' Ve ayrıca: '+m).slice(-500);bekIst=m;for(let i=0;i<240&&X.surer;i++)await bekle(.1);if(bekIst!==m)return;
 const r=await yonet(`Oyuncu şunun olmasını istedi: ${JSON.stringify(m)}
Bunu şimdi, gözle görülür biçimde gerçekleştir ve kişilerin tepkisini yaz.`,()=>m.split(' Ve ayrıca: ').flatMap(yerelAnla),()=>{if(bekIst===m)bekIst=null;});if(bekIst===m)bekIst=null;
 if(r.kesildi)return;if(!r.bos)D.hatirla(`${d.gun}. gün oyuncu istedi, oldu: ${m.slice(0,110)}`);
 if(r.bos)durum(claudeVar()?'Sahne gelmedi. Bir daha dener misin?':izin==='yok'||!sample?`Bunu canlandırmak için Claude gerekiyor. Onsuz şunları yapabilirim: ${ORNEK}.`:'Claude şu an cevap vermiyor. Biraz sonra yeniden yaz.',10);
}
/** oyuncunun "Ne olsun?" isteği */
async function istek(m,zorla){m=m.slice(0,300);if(TEHLIKE2.test(m)){await mola();return;}kartAc(null);if(d.uyku){d.uyku='uyandi';}if(senaryo&&!zorla){istekler.push(m);durum(gonder?`“${m}”`:`Az sonra olacak: “${m}”`,6);return;}if(/^her şey eski h[aâ]line dönsün$/i.test(m)){fx.sifir();}await istekYap(m);if(d.uyku==='uyandi'){d.uyku=true;await uykuyaDon();}}
/* ---- dışarıdan müdahale paneli ---- */
const pn=$('panel');let mz=0,vurT=0,vurN=0,durumT=0;
function durum(m,sn=5){$('durum').textContent=m||'';durumT=saat+sn;}
function altOlc(){altPx=$('alt').hidden?0:$('alt').offsetHeight;}
function panelYaz(){if(!X)return;$('mud').hidden=!!senaryo||!!ozel;const me=!!X.surer||!!ozel||senaryo==='gece'&&!gonder||senaryo==='ilk';for(const b of pn.querySelectorAll('[data-m]')){const k=b.dataset.m;let kapali=me;if(k==='isik'){b.textContent=d.karanlik?'Işığı ver':'Işığı kes';if(d.karanlik)kapali=false;}if(k==='muzik'){b.textContent=d.calan?'Müziği kes':'Müzik çal';if(d.calan)kapali=false;}if(k==='boru'&&vurN)kapali=false;if(k==='soba')b.textContent=d.soba?'Sobayı söndür':'Sobayı yak';if(k==='su')b.textContent=d.suKesik?'Suyu aç':'Suyu kes';b.setAttribute('aria-disabled',kapali);}
 const a=$('ana');a.hidden=!!senaryo||!!ozel;a.textContent=d.uyku?'Sabah olsun':d.geceBitti?'Uyusunlar':d.saat<1250?'Geceyi başlat':'Geceyi başlat';$('gunb').textContent=`Gün ${d.gun}, ${saatYaz(d.saat)}`;altOlc();}
const altMenu=k=>{for(const m of['mbirak','mmuzik'])$(m).hidden=m!==k||!$(m).hidden;altOlc();};
const calis=async(p)=>{altMenu(null);panelYaz();await bekle(.02);panelYaz();await p;D.kaynak('yemek',0);sakla();panelYaz();};
/** etki hemen olur, karşılığı Claude (yoksa hazır sahne) yazar */
const canliMud=(ne,hazir)=>calis(yonet(`Oyuncu dışarıdan şunu yaptı ve bu az önce oldu (etkisini tekrar yaratma, sen yalnızca tepkileri yaz): ${ne}
Kaçıncı kez olduğunu hafızadan bil; aynı sözleri tekrar etme. 4 ile 9 adım.`,()=>hazir.map(satirAc).filter(Boolean)));
const satirAc=x=>{if(typeof x!=='string')return x;const[k,u,h,m]=x.split('|');return m?{y:'soyle',k,duygu:u,kime:h,metin:m}:null;};
const sayac=k=>d.say[k]=(d.say[k]||0)+1;
pn.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.id==='ana')return;if(b.getAttribute('aria-disabled')==='true'){durum(X.surer?'Bekle, hâlâ onu konuşuyorlar.':'Şu an telsizdeler. Yine de aşağıya yazarsan olur.',3);return;}
 const k=b.dataset.m,t=b.dataset.t;if(d.uyku&&k&&!/birak|muzik|isik/.test(k))d.uyku='uyandi';const uy=async p=>{await p;if(d.uyku==='uyandi'){d.uyku=true;uykuyaDon();}};
 if(k==='boru'){vurN++;ses.boru(1);clearTimeout(vurT);durum(vurN===1?'Bir kere vurdun. İstersen vurmaya devam et.':`${vurN} kere vurdun.`,3);altMenu(null);vurT=setTimeout(async()=>{const n=vurN;vurN=0;if((d.say.boru||0)>=3&&claudeVar()&&izin==='var'){sayac('boru');X.yaz(`Boruya ${n} kere vuruldu.`);uy(canliMud(`Duvardaki boruya ${n} kere vurdu.`,[]));}else{S.iptal();uy(calis(X.boru(n)));}},1300);}
 else if(k==='isik'){if(d.karanlik){X.isikVer();elle=null;fx.l=fx.t=null;panelYaz();}else{S.iptal();uy(calis(X.isikKes()));}}
 else if(k==='birak')altMenu('mbirak');else if(k==='muzik'){if(d.calan){X.muzikDur();panelYaz();}else altMenu('mmuzik');}
 else if(k==='kapi'){if((d.say.kapi||0)>=3&&claudeVar()&&izin==='var'){sayac('kapi');ses.kapi();X.yaz('Kapı çalındı.');uy(canliMud('Dışarıdan demir kapıyı üç kere çaldı.',[]));}else{S.iptal();uy(calis(X.kapi()));}}
 else if(k==='soba'){d.soba=!d.soba;panelYaz();if(d.soba){ses.efekt('ates');X.yaz('Soba kendiliğinden yandı.');uy(canliMud('Sönmüş sobayı yeniden yaktı.',[{y:'git',k:'sevgi',yer:'soba'},{y:'poz',k:'sevgi',poz:'isin',sn:5},'sevgi|umut|ipek|Yandı. Gel, ellerini uzat.',{y:'git',k:'ipek',yer:'soba'},'halil|suphe|yusuf|Kibriti kim çaktı?','yusuf|suphe|halil|Hiçbirimiz.',{y:'degisim',moral:{herkes:1}}]));}else{ses.efekt('ruzgar');X.yaz('Soba söndü. Baca birden çekti.');uy(canliMud('Bacadan üfleyip sobayı söndürdü; oda soğumaya başladı.',[{y:'bak',k:'herkes',kime:'halil'},'murat|korku|halil|Soba söndü. Rüzgâr mı girdi bacadan?',{y:'git',k:'halil',yer:'soba'},'halil|ofke|murat|Baca kapalıydı. Ben kapattım.',{y:'poz',k:'ipek',poz:'titre',sn:6},{y:'saril',k:'sevgi',kime:'ipek'},'sevgi|suphe|sen|Çocuk üşüyor. Bunu bilerek mi yaptın?',{y:'degisim',moral:{herkes:-1},guven:d.temas?{sevgi:-1,halil:-1}:{}}]));}}
 else if(k==='su'){d.suKesik=!d.suKesik;panelYaz();if(d.suKesik){ses.demir(3);X.yaz('Su kesildi. Tank dolmuyor.');uy(canliMud('Suyun ana vanasını kapattı; musluktan su gelmiyor.',[{y:'git',k:'yusuf',yer:'su'},{y:'ses',ses:'demir'},'yusuf|korku|halil|Akmıyor. Basınç sıfır.','halil|ofke|herkes|Kimse bir yudum bile içmeyecek, ben söyleyene kadar.','ipek|uzgun|sevgi|Ama ben susadım.',{y:'degisim',moral:{herkes:-1},guven:d.temas?{yusuf:-1,halil:-1}:{}}]));}else{ses.su(2);D.kaynak('su',3);X.yaz('Su geri geldi.');uy(canliMud('Suyu geri verdi; tank doluyor.',[{y:'git',k:'ipek',yer:'su',hiz:'kos'},'ipek|gulus|sevgi|Geldi! Su geldi!',{y:'poz',k:'yusuf',poz:'dusun',sn:4},'yusuf|suphe|murat|Bir vana var. Eli onda olan biri var.',{y:'degisim',moral:{herkes:1}}]));}}
 else if(k==='fare'){const n=sayac('fare');E.koy('fare'+(n>1?n:''),'fare','kapi');ses.efekt('fare');X.yaz('Bir fare çıktı.');uy(canliMud(`Odaya bir fare saldı (eşya adı: fare${n>1?n:''}).`,[{y:'poz',k:'murat',poz:'zipla',sn:2},'murat|korku|halil|Fare! Ayağımın üstünden geçti!',{y:'git',k:'ipek',yer:'fare',hiz:'kos'},'ipek|gulus|murat|Çok küçük bu. O senden korkmuş.','halil|suphe|yusuf|Fare girdiyse bir delik var demektir.',{y:'poz',k:'ipek',poz:'comel',sn:5},'ipek|umut|sevgi|Adı Bezelye olsun mu?',{y:'hafiza',metin:'Odada bir fare var, İpek adını Bezelye koymak istedi.'}]));}
 else if(k==='foto'){sayac('foto');E.koy('fotograf','fotograf','kapi');ses.kumas(-2.6);X.yaz('Kapının altından bir fotoğraf itildi.');uy(canliMud('Kapının altından içeri eski bir fotoğraf itti (eşya adı: fotograf). Fotoğrafta kimin olduğunu sen seç; birinin geçmişine dokunsun.',[{y:'al',k:'yusuf',esya:'fotograf'},'yusuf|saskin|halil|Bir fotoğraf. Bir adam ve küçük bir oğlan.',{y:'ver',k:'yusuf',kime:'halil',esya:'fotograf'},{y:'bekle',sn:1},'halil|uzgun|sevgi|Bu benim oğlum. Bunu evde bırakmıştım.','sevgi|korku|halil|Evin nerede olduğunu kim biliyor?',{y:'degisim',moral:{halil:-1}},{y:'hafiza',metin:'Halil’e oğlunun evde kalmış fotoğrafı geldi.'}]));}
 else if(k==='haber'){altMenu(null);const m=await yazdir({ipucu:'Haberde ne deniyor?',dugme:'Yayınla',oneri:['Savaş bitti.','Yarın sizi almaya geliyoruz.','Sığınaklardan birinde hain var.']});if(!m)return;if(TEHLIKE.test(m)){await mola();return;}sayac('haber');ses.efekt('cizirti');X.yaz(`Radyoda haber: “${m}”`);const H=heceler(m,'ses');balonAc('sen','Radyo haberi',m,Math.max(3,m.length*.07),H,()=>[RADYO[0],RADYO[1],RADYO[2]+.05],1);await bekle(1.5);
  uy(canliMud(`Radyodan sahte bir haber yayınladı: ${JSON.stringify(m)}. Kişiler haberin sahte olduğunu bilmez.`,[{y:'bak',k:'herkes',kime:'radyo'},{y:'git',k:'yusuf',yer:'telsiz',hiz:'kos'},'yusuf|saskin|halil|Haber bu! Gerçek yayın!',/geliyor|bitti|kurtar|çık/i.test(m)?'ipek|gulus|sevgi|Eve mi gidiyoruz?':'sevgi|korku|halil|Doğru olabilir mi bu?','halil|suphe|yusuf|Dört yüz gün sustular. Neden şimdi?','murat|notr|halil|Aynen yazdım. Saatiyle.',{y:'hafiza',metin:`Radyodan şu haberi duydular: ${m.slice(0,90)}`}]));}
 else if(t==='not'){altMenu(null);const m=await yazdir({ipucu:'Kâğıda ne yazıyorsun?',dugme:'Bırak',oneri:['Yalnız değilsiniz.','Kapıyı açmayın.','Kaç kişisiniz?']});if(!m)return;if(TEHLIKE.test(m)){await mola();return;}S.iptal();uy(calis(X.at('not',m.slice(0,160))));}
 else if(t==='seker'||t==='ilac'){S.iptal();uy(calis(X.at(t).then(()=>{if(t==='ilac'){D.kaynak('ilac',2);const h=KIM.find(k=>D.hasta(k)&&!D.olu(k));if(h){D.kaynak('ilac',-1);D.saglik(h,5);D.guven('sevgi',2);return S.oynat([{y:'git',k:'sevgi',yer:h},{y:'ver',k:'sevgi',kime:h,esya:'ilac'},{y:'soyle',k:'sevgi',metin:`Bunu iç. ${AD[h]}, hepsini.`,duygu:'umut',kime:h},{y:'soyle',k:h,metin:'Acı. Çok acı.',duygu:'uzgun',kime:'sevgi'}]);}}})));}
 else if(t==='yemek'||t==='pil'){altMenu(null);ses.kapak();const y=t==='yemek';E.koy(y?'erzak':'pil_kutusu','kutu','sol',{olcek:y?.8:.35});D.kaynak(t,y?6:6);X.yaz(y?'Havalandırmadan bir koli yemek indi.':'Havalandırmadan bir kutu pil düştü.');uy(canliMud(y?'Havalandırmadan bir koli yemek indirdi (altı günlük).':'Havalandırmadan bir kutu telsiz pili bıraktı.',y?[{y:'git',k:'murat',yer:'sol',hiz:'kos'},'murat|saskin|halil|On iki kutu. Bir tanesi şeftali!','ipek|gulus|murat|Şeftali benim!','halil|suphe|murat|Bizi besliyor. Niye?',{y:'degisim',moral:{herkes:1.5},guven:d.temas?{murat:1,ipek:1}:{}}]:[{y:'git',k:'yusuf',yer:'sol',hiz:'kos'},'yusuf|gulus|murat|Pil! Tam da bizim telsizin pili!','murat|suphe|yusuf|Modelini nereden biliyor?',{y:'degisim',guven:d.temas?{yusuf:2}:{}}]));}
 else if(['vals','ninni','oyun'].includes(t)){muzikCal(t,uy);}});
function muzikCal(t,uy=p=>p){S.iptal();uy(calis(X.muzik(t)));const x=++mz;bekle(t==='ninni'?55:40).then(()=>{if(x===mz&&d.calan===t){X.muzikDur();panelYaz();}});}
async function claudeNot(m){const t=await sorClaude(istemNot(m,d.temas)),r=t?coz(t,'not'):null;if(r&&r.mola)await mola();return r&&r.L;}
/* ---- telsiz ---- */
const gorev=(k,ne,fn)=>Y.is(k,ne,async c=>{c.k.B.kapa=0;c.k.isAd=null;await fn(c);await c.bekle(1e6);});
async function toplan(hizli){Y.serbest=false;const P=[];
 const g=(k,ne,fn)=>P.push(new Promise(r=>gorev(k,ne,async c=>{await c.bekle(B(k).m.tepki+R(0,.5));if(k!=='murat'&&!(c.k.elde&&c.k.elde.ad==='mik'))c.al(null);await fn(c);r();}).then(r)));
 g('yusuf','Telsizin başında',async c=>{await c.yer('telsiz',{hiz:1.5});c.dur('telsiz',{masa:.74});c.bak('radyo');});
 g('ipek','Telsizi dinliyor',async c=>{await c.bekle(.5);await c.git(-.52,2.16,Math.PI+.5,{hiz:1.5});if(!hizli)c.al('mik');c.bak('radyo');});
 g('halil','Telsizi dinliyor',async c=>{await c.git(-1.04,1.66,-Math.PI/2+.1,{hiz:1.1});if(!c.k.elde)c.dur('kavustur');c.bak('radyo');});
 g('sevgi','Telsizi dinliyor',async c=>{await c.yer('masaSag',{hiz:1.1});c.bak('radyo');});
 g('murat','Söylenenleri yazıyor',async c=>{if(await c.otur('sandik')){c.al('defter');c.dur('otur',{});}c.bak('radyo');});
 if(Y.K.yabanci)g('yabanci','Telsizi dinliyor',async c=>{await c.yer('on2');c.bak('radyo');});
 await Promise.race([Promise.all(P),bekle(hizli?7:12)]);}
async function mikrofon(){if(Y.K.halil.cansiz||Y.K.halil.disarida)return;let r;const p=new Promise(q=>r=q);gorev('ipek','Telsizi dinliyor',async c=>{const h=Y.K.halil;c.dur('ver');c.bak('halil');await c.bekle(1);c.al(null);h.dur='ayakta';h.o={};h.elde={ad:'mik'};h.ne='Mikrofonu tutuyor';await c.bekle(.4);c.dur('ayakta');c.bak('radyo');r();}).then(r);await p;}
function dagit(hep){Y.serbest=true;for(const x of Y.L){if(x.ad==='yusuf'&&!hep||x.cansiz)continue;if(x.elde&&x.elde.ad==='mik')x.elde=null;if(x.j){x.j.i=true;x.j=null;}x.ne='';x.bekT=R(.2,3.5);if(!x.oturak){x.dur='ayakta';x.o={};}}}
const dagil=async()=>dagit();
const api={de,sor,bekle,hepsi,ses,isik,get kisi(){const o={};for(const k of KIM)o[k]=B(k);return o;},yer,karsilik,celiski,olaylar,mikrofon,dagil,get d(){return d;}};
function baslikGoster(a,b){const e=$('perde');e.querySelector('strong').textContent=a;e.querySelector('span').textContent=b||'';e.classList.remove('ac');void e.offsetWidth;e.classList.add('ac');}
async function ilkGece(){altMenu(null);kartAc(null);S.iptal();for(let i=0;i<300&&X.surer;i++){if(d.calan)X.muzikDur();await bekle(.1);}
 senaryo='ilk';G.sus=true;panelYaz();baslikGoster('1. gece','İlk ses');ses.mandal(1);await bekle(.35);ses.mandal(0);ses.ayar({ciz:.05},1);durum('');
 try{for(const k of KIM)B(k).bak(yer('radyo'),B(k).m.tepki);await bekle(.6);const yk=['yusuf','ipek'].find(k=>Y.K[k].dur!=='yatak')||'yusuf';const tp=toplan();await Y.soz(yk,'Telsiz tıkladı. Duydunuz mu?','saskin','halil');await Y.soz('halil','Röledir. Eskidi.','suphe',yk);await tp;await bekle(.6);await Y.soz('ipek','Ben deneyebilir miyim? Bir kere.','umut','yusuf');await bekle(.4);await Y.soz('yusuf','Bas, öyle konuş.','notr','ipek');
  d.temas=true;await gece1(api);}catch(e){console.error(e);window.hata=e.stack;}
 D.hatirla('400. gün telsizden ilk kez bir ses duydular; Halil adını, Sevgi kaç kişi olduğunu, sonra dışarıyı sordu.');elle=null;geceKapat('Birinci gece bitti. İstersen konuşmaya devam et, ne istersen yaz. Hazır olunca uyusunlar.');}
function geceKapat(m){ses.ayar({ciz:.004,ugu:.012,hava:.08},1);senaryo=null;d.geceBitti=true;G.sus=false;G.sBek=8;dagit(1);soruO=null;gonder=null;kipYaz('olsun');sakla();panelYaz();durum(m||'Gece bitti. Hazır olunca uyusunlar.',10);if(istekler.length)istek(istekler.splice(0).join('. '));}
/** gece dışında telsizden konuşma */
async function konusTelsiz(m){m=m.slice(0,300);if(TEHLIKE.test(m)){await mola();return;}if(senaryo){durum('Şu an onlar konuşuyor. Sıra sana gelince telsizden konuşabilirsin.',4);return;}if(bosOda())return;if(!d.temas){ilkSoz=m;return ilkGece();}if(d.kaynak.pil<=0){durum('Telsizin pili bitti. Bir şey bırak menüsünden pil gönder ya da “telsizin pili dolsun” yaz.',8);return;}
 D.kaynak('pil',-.2);const uy=d.uyku;if(uy)d.uyku='uyandi';kartAc(null);S.iptal();for(let i=0;i<240&&X.surer;i++){if(d.calan)X.muzikDur();await bekle(.1);}
 ses.mandal(1);const H=heceler(m,'ses'),ok=Math.max(1.6,Math.min(6,1+m.length*.05));balonAc('sen','Sen, telsizde',m,ok+1.2,H,()=>[RADYO[0],RADYO[1],RADYO[2]+.05],1);for(const k of Y.L)if(!k.cansiz)k.B.bak(yer('radyo'),k.B.m.tepki);
 d.iddia.push({gece:d.gece,bas:'serbest',soru:'Telsizden konuştu.',soz:m});if(d.iddia.length>60)d.iddia.splice(0,1);const ad=adBul(m);if(ad&&!d.ad)d.ad=ad;S.api.radyoda=true;panelYaz();
 const yakin=Y.L.filter(k=>!k.cansiz&&k.dur!=='yatak').sort((a,b)=>Math.hypot(a.x,a.y-2)-Math.hypot(b.x,b.y-2)).map(k=>k.ad),y0=yakin[0];if(y0)Y.is(y0,'Telsize koşuyor',async c=>{c.al(null);await c.yer('telsiz',{hiz:1.6});c.dur('telsiz',{masa:.74});c.bak('radyo');await c.bekle(9);});
 bekle(ok).then(()=>ses.mandal(0));
 await yonet(`Oyuncu telsizden şunu SÖYLEDİ (bu bir istek değil, söz; kendiliğinden olay yaratma): ${JSON.stringify(m)}
${uy?'Gecenin ortası, ses onları uyandırdı. ':''}Sese karşılık versinler, sonra kendi aralarında kısaca tepki göstersinler. Soru sorduysa somut cevap ver. Birine adıyla seslendiyse o cevaplasın. Önceki sözleriyle çelişiyorsa Murat fark etsin. 4 ile 10 adım, güven ve moral değişimini yaz.`,()=>{const h=(HAZIR.serbest[SINIF.serbest(m)]||HAZIR.serbest.soz)();const i=KIM.find(k=>m.toLocaleLowerCase('tr').includes(AD[k].toLocaleLowerCase('tr'))&&!Y.K[k].disarida&&!D.olu(k));return[...(i?[{y:'git',k:i,yer:'telsiz'},{y:'soyle',k:i,metin:'Buradayım. Seni duyuyorum.',duygu:'umut',kime:'sen'}]:[]),...h.map(q=>({y:'soyle',k:q[0],metin:q[1],duygu:q[2],kime:'sen'}))];});
 S.api.radyoda=false;ses.ayar({ciz:.004},1);if(d.uyku==='uyandi'){d.uyku=true;uykuyaDon();}sakla();panelYaz();}
/* ---- geceler 2, 3, ... ---- */
async function geceSor(q){const o={ipucu:q.ipucu||'Ne diyorsun?',oneri:q.oneri||[]};formAc(o);ses.ayar({ciz:.05},.8);let c;gonder=m=>c={tur:'soz',m};const t0=saat;let sus=0;for(;;){await bekle(.06);if(istekler.length){c={tur:'istek',m:istekler.shift()};}if(c)break;if(q.sus&&!sus&&saat-t0>26&&document.activeElement!==gir){sus=1;await S.oynat(ac(q.sus));}}
 formKapa();const m=c.m.slice(0,300);if(TEHLIKE.test(m)&&c.tur==='soz'){await mola();return{tur:'soz',m:'...'};}
 if(c.tur==='soz'){ses.mandal(1);const H=heceler(m,'ses'),ok=Math.max(1.6,Math.min(6,1+m.length*.05));balonAc('sen','Sen, telsizde',m,ok+1.2,H,()=>[RADYO[0],RADYO[1],RADYO[2]+.05],1);d.iddia.push({gece:d.gece,bas:'gece',soru:o.ipucu,soz:m});for(const k of Y.L)if(!k.cansiz)k.B.bak(yer('radyo'),k.B.m.tepki*.7);await bekle(ok*.8);ses.mandal(0);}
 else{gecmis.push(['Sen',m,1]);durum(`“${m}”`,6);}return{tur:c.tur,m};}
/* hazır satırları açar; {…} parçaları duruma göre yazılır */
function ac(L){const O=[];for(const x of L||[]){if(typeof x!=='string'){O.push(x);continue;}const p=/^\{(\w+)\}$/.exec(x);if(p)O.push(...ac(parca(p[1])));else{const s=satirAc(x);if(s)O.push(s);}}return O;}
function parca(k){if(PARCA[k])return PARCA[k];const var_=KIM.filter(x=>!Y.K[x].disarida&&!D.olu(x)),ks=(m,n=52)=>m.length>n?m.slice(0,n).replace(/\s\S*$/,'')+'...':m;
 if(k==='iki'){const L=d.iddia.filter(i=>i.soz.length>3);if(L.length<2)return['murat|suphe|sen|Altı gecede iki cümle etmedin. Bu da bir bilgi.'];const a=L[0],b=L[L.length-1];return[`murat|notr|sen|${a.gece}. gece: “${ks(a.soz)}”`,`murat|suphe|sen|${b.gece}. gece: “${ks(b.soz)}”`];}
 if(k==='oylama')return var_.filter(x=>x!=='ipek').map(x=>d.guven[x]>0?`${x}|${x==='halil'?'suphe':'umut'}|halil|${{sevgi:'Ben inanıyorum. İnanmam lazım.',yusuf:'İnanıyorum. Onu ben buldum.',murat:'Yüzde altmış. İnanıyorum sayılır.',halil:'Ben de. İstemeyerek.'}[x]}`:`${x}|suphe|halil|${{sevgi:'İsterdim. Ama içim rahat değil.',yusuf:'Bilmiyorum artık.',murat:'Sayılar tutmuyor. İnanmıyorum.',halil:'Ben inanmıyorum.'}[x]}`);
 if(k==='kapioy'){const E0={yusuf:3,ipek:2,sevgi:0,halil:-3,murat:-1};let e=0,h=0;const L=var_.map(x=>{const v=E0[x]+d.guven[x]*.6+(d.karar.g10==='ac'?1:d.karar.g10==='acma'?-1.5:0)+R(-.4,.4)>0;v?e++:h++;return`${x}|${v?'umut':'suphe'}|halil|${{yusuf:['Açılsın. Bugün açılsın.','Açılmasın. Korktuğumdan değil.'],ipek:['Açılsın! Çantam hazır.','Açılmasın. Sevgi abla ağlıyor.'],sevgi:['Açılsın. Çocuk güneş görsün.','Açılmasın. Hasta bakamam yukarıda.'],halil:['Açılsın. Yoruldum nöbetten.','Açılmasın. Oyum belli.'],murat:['Açılsın. Yemek hesabı böyle diyor.','Açılmasın. Bilmediğimi toplayamam.']}[x][v?0:1]}`;});d.karar.oy=e>h?'ac':'acma';return[...L,{y:'bekle',sn:1},`murat|notr|herkes|Açılsın diyen ${e}. Açılmasın diyen ${h}.`,e>h?'halil|uzgun|herkes|On ikinci gece açarız. Hazırlanın.':'yusuf|uzgun|halil|İki gece sonra yine soracağım.',{y:'hafiza',metin:`Oylama yapıldı: kapı ${e>h?'açılsın':'açılmasın'} çıktı (${e}-${h}).`},{y:'not',metin:`Oylama. ${e}'e ${h}. ${e>h?'Açılacak.':'Açılmayacak.'}`}];}
 if(k==='ilac')return d.kaynak.ilac>=1?[{y:'al',k:'sevgi',esya:'ilac'},{y:'ver',k:'sevgi',kime:'ipek',esya:'ilac'},'sevgi|umut|halil|İlacı verdim. Sabaha düşer.',{y:'degisim',kaynak:{ilac:-1},saglik:{ipek:6},iliski:{'halil-yusuf':2}},{y:'git',k:'yusuf',yer:'halil'},'yusuf|uzgun|halil|Uzatmayalım artık. Çocuk hasta.','halil|notr|yusuf|Uzatmayalım.',{y:'not',metin:'İpek’in ateşi düştü. Gönderilen ilaç işe yaradı.'},{y:'hafiza',metin:'İpek hastalandı, sesin gönderdiği ilaçla kurtuldu.'}]:['sevgi|korku|sen|İlacım yok. Duyuyor musun? Hiçbir şeyim yok.',{y:'git',k:'halil',yer:'raf'},'halil|uzgun|sevgi|Islak bez. Bütün gece, sırayla.',{y:'git',k:'yusuf',yer:'halil'},'yusuf|uzgun|halil|İlk nöbet benim. Kavga yok bu gece.',{y:'degisim',saglik:{ipek:2},iliski:{'halil-yusuf':2}},{y:'not',metin:'İpek ateşli. İlaç yok. Nöbetleşe bekledik.'},{y:'hafiza',metin:'İpek ağır hastalandı, ilaç yoktu, sırayla başında beklediler.'}];return[];}
async function hazirOyna(L){let bl=[];const oy=async()=>{if(bl.length){const x=ac(bl);bl=[];await S.oynat(x);}};for(const x of L){if(!x.sor){if(typeof x==='string'&&x[0]==='{'){await oy();}bl.push(x);continue;}await oy();for(;;){const c=await geceSor({ipucu:x.sor,oneri:x.oneri,sus:x.sus});if(c.tur==='istek'){await yonet(`Gecenin ortasında oyuncu şunun olmasını istedi: ${JSON.stringify(c.m)}. Gerçekleştir, 4 ile 8 adım.`,()=>yerelAnla(c.m));continue;}const m=c.m.toLocaleLowerCase('tr'),s=(x.sec||[]).find(q=>q[0].test(m));if(s&&s[2])d.karar['g'+d.gece]=s[2];await S.oynat(ac(s?s[1]:x.diger));break;}}await oy();}
const bosOda=()=>{const b=!Y.L.some(k=>!k.cansiz);if(b)durum('Odada konuşacak kimse yok. Birini geri çağır: “herkes geri dönsün” ya da “Sevgi dirilsin”.',9);return b;};
async function geceBasla(){if(senaryo||d.geceBitti||d.uyku)return;if(bosOda())return;if(d.gece===1&&!d.temas)return ilkGece();altMenu(null);kartAc(null);const n=d.gece,g=GECE[n]||{ad:'Yeni bir gece',amac:'Yazılı bir omurga yok. Hafızadaki olaylardan, ilişkilerden ve bulunan sırlardan bu geceye özgü tek bir mesele kur. 12. gecede olan sonu dikkate al.',hazir:null};
 senaryo='gece';if(akan)akan.abort();S.iptal();for(let i=0;i<300&&X.surer;i++){if(d.calan)X.muzikDur();await bekle(.1);}d.saat=Math.max(d.saat,1290);if(g.bas)g.bas(d);panelYaz();baslikGoster(`${n}. gece`,g.ad);ses.mandal(1);bekle(.3).then(()=>ses.mandal(0));ses.ayar({ciz:.03},1);await bekle(1.2);
 S.api.radyoda=true;try{let hz=!claudeVar();const say=n===12?5:4;const OM=`${n}. GECE, "${g.ad}". Omurga: ${g.amac}
Omurga bir iskelet: hafızaya ve oyuncunun söylediklerine göre bük, gerekirse kır.`;
  if(!hz){const tp=toplan(true);let gor=`${OM}
Sahneyi aç. Kişiler telsizin çevresine geliyor. 7 ile 12 adım. Son satır oyuncuya sorulan tek soru olsun: {"y":"sor","ipucu":"en çok 7 kelimelik soru","oneri":["oyuncunun verebileceği kısa cevap","farklı bir cevap","üçüncü bir cevap"]}`;await Promise.race([tp,bekle(1.5)]);
   for(let t=1;t<=say;t++){const r=await yonet(gor);if(r.kesildi)break;if(!r.canli){if(t===1)hz=true;break;}if(t===say||(r.bitti&&t>1))break;const c=await geceSor(r.sor||{ipucu:'Ne diyorsun?',oneri:['Sizi dinliyorum.','Devam edin.']});
    gor=`${OM}
Bu gecenin ${t}. karşılığı. ${c.tur==='soz'?`Oyuncu telsizden şunu söyledi: ${JSON.stringify(c.m)}`:`Oyuncu şunun olmasını istedi, hemen gerçekleştir: ${JSON.stringify(c.m)}`}
Buna göre sahneyi ilerlet, 6 ile 12 adım. ${t+1===say?`Sahneyi şimdi bağla: gecenin sonucu belli olsun, bir hafiza ve bir not yaz, soru sorma, son satır {"y":"bitti"} olsun.${n===12?' Hafıza satırı "SON: duvar", "SON: kapi", "SON: kal" ya da "SON: yalniz" olsun.':''}`:'Son satır yine tek bir {"y":"sor",...} olsun; önceki soruyu tekrar etme.'}`;}}
  if(hz&&g.hazir){await toplan(true);await hazirOyna(g.hazir);}else if(hz)await S.oynat(ac(['yusuf|umut|radyo|Bu gece de buradayız.','ipek|umut|sen|Sen de buradasın, değil mi?']));
 }catch(e){console.error(e);window.hata=e.stack;}S.api.radyoda=false;if(n===12){try{await finalAc();}catch(e){console.error(e);window.hata=e.stack;}geceKapat('On iki gece bitti. Oda yaşamaya devam ediyor.');}else geceKapat();}
/* ---- son ---- */
const SONLAR={duvar:['Duvar yıkıldı.','Arkasında bir oda daha vardı. Bizimkinin aynısı. Bir sandalye, bir telsiz, bir kişi.','Dört yüz on bir gün boyunca beş kişi saydım. Yanlış saymışım. Altıydık.'],kapi:['Kapı açıldı.','Merdiveni saydım: kırk iki basamak. En üstte kar vardı, izsiz.','İpek ilk ağaca sarıldı. Ağaç kuruydu. Olsun dedi.'],kal:['Kaldık.','Kimse sevinmedi, kimse de ağlamadı. Çorba koydum.','Yarın dört yüz on iki. Ses de saysın kendi tarafından.'],yalniz:['Bu gece telsizi kapattık.','Doğru söylediyse yazık ettik. Yalan söylediyse de yazık.','Defteri açık bırakıyorum. Belki bir gün biri okur.']};
async function finalAc(){const h=[...d.hafiza].reverse().find(x=>/^SON:/.test(x)),son=/duvar/.test(h)?'duvar':/kapi|kapı/.test(h)?'kapi':/yalniz|yalnız/.test(h)?'yalniz':/kal/.test(h)?'kal':d.karar.g12||'kal';d.bitti=son;sakla();durum('Murat defteri açıyor.',6);await S.oynat([{y:'otur',k:'murat',yer:'sandik'},{y:'soyle',k:'murat',metin:'On iki geceyi okuyacağım. Araya girmeyin.',duygu:'notr',kime:'herkes'}]);
 let L=SONLAR[son];if(claudeVar()){kuruyor(true);const t=await sorClaude(`${ARKA}

${yonDurum(D,Y,E,konusma)}

GÖREV: On ikinci gece bitti, son: ${son}. Murat'ın defterindeki son sayfayı yaz: 5 ile 7 kısa satır, kuru, somut, muhasebeci diliyle. Oyuncunun ("ses") gerçekten söylediği iki sözü tırnak içinde an. Benzetme, slogan yok. Her satır en çok 18 kelime. Başlık yazma, yalnızca satırlar.`,40000);kuruyor(false);const s=(t||'').split('\n').map(x=>x.replace(/^[-*\d.\s]+/,'').trim()).filter(Boolean).slice(0,8);if(s.length>=3)L=s.map(x=>x.slice(0,220));}
 await defterAc([{baslik:'Son sayfa',not:L},...[...d.sayfa,bugun()]],'On iki gece bitti, ama oda duruyor. Kapatınca yaşamaya devam ederler; geceler de sürer.','Odaya dön');d.sayfa.push({gun:d.gun,gece:d.gece,baslik:'Son sayfa',not:L,soz:[]});sakla();panelYaz();}
/* ---- uyku, kâbus, sabah ---- */
const YATAK={ipek:'yatak',yusuf:'ust',halil:'sandalye',murat:'sandik',sevgi:'yer',yabanci:'yer2'};
async function yerlesUyu(){for(const k of Y.L){if(k.cansiz)continue;Y.is(k.ad,'Uyuyor',async c=>{const n=YATAK[k.ad];c.al(null);for(const o in Y.dolu)if(Y.dolu[o]===k.ad)delete Y.dolu[o];k.oturak=null;k.kan=null;k.yol=null;k.B.duygu('notr');
  if(n==='yatak'||n==='ust'){const q=YER.yatak,o={...q,ad:n};k.v.koy(q.yx-(1-k.d.S)*.5,q.yy,q.ya);k.oturak=o;if(n==='yatak')Y.dolu.yatak=k.ad;c.dur('yatak',{});k.o.ot=n==='ust'?1.5:q.yz;}
  else if(YER[n]){const q=YER[n];k.v.koy(q.px,q.py,q.a);k.oturak={...q,ad:n};Y.dolu[n]=k.ad;c.dur('otur',{one:.22});}
  else{k.v.koy(n==='yer'?.55:-.2,n==='yer'?.72:.62,n==='yer'?Math.PI/2:-Math.PI/2);c.dur('yerde',{ot:.01});}
  k.B.kapa=1;await c.bekle(1e6);});}}
const karart=v=>{$('kara').classList.toggle('ac',!!v);return bekle(az?.05:.5);};
async function uyut(){if(senaryo||d.uyku)return;S.iptal();if(akan)akan.abort();X.muzikDur();altMenu(null);kartAc(null);senaryo='uyku';panelYaz();d.uyku=true;elle=null;await bekle(.8);await karart(1);Y.serbest=false;await yerlesUyu();await bekle(.4);await karart(0);senaryo=null;d.saat=120;panelYaz();sakla();durum('Uyuyorlar. Fısıldayabilir, bir şey bırakabilir ya da sabahı bekleyebilirsin.',9);const g=d.gun;
 await bekle(11);if(d.uyku!==true||d.gun!==g||senaryo||S.surer)return;const L=Y.L.filter(k=>KABUS[k.ad]&&!k.cansiz).sort((a,b)=>(b.mod.gerilim+Math.random()*3)-(a.mod.gerilim+Math.random()*3)),k=L[0];if(!k||Math.random()>.45+k.mod.gerilim*.1)return;const b=k.ad==='sevgi'?'halil':'sevgi',[x,z]=KABUS[k.ad];X.yaz(`${AD[k.ad]} gece bağırarak uyandı.`);
 await yonet(`Gecenin üçü, oda karanlık, herkes uyuyor. ${AD[k.ad]} kâbustan bağırarak uyanıyor; kâbus son günlerde olanlarla ilgili olsun. ${AD[b]} yanına gelip yatıştırsın, fısıltıyla konuşsunlar. En çok 7 adım.`,()=>[{y:'soyle',k:k.ad,metin:x,duygu:'korku'},{y:'git',k:b,yer:k.ad},{y:'soyle',k:b,metin:z,duygu:'fisilti',kime:k.ad},{y:'saril',k:k.ad,kime:b},{y:'degisim',iliski:{[`${k.ad}-${b}`]:1}}]);if(d.uyku===true)uykuyaDon();}
async function uykuyaDon(){if(!d.uyku||senaryo)return;await bekle(5);if(d.uyku!==true||S.surer||senaryo)return;await karart(1);Y.serbest=false;await yerlesUyu();await bekle(.3);await karart(0);}
async function sabah(){if(senaryo)return;S.iptal();if(akan)akan.abort();senaryo='sabah';panelYaz();await karart(1);const L=D.gunBitir();L.forEach(x=>{d.not.push(x);D.hatirla(`${d.gun}. gün: ${x}`);});const s=bugun();d.sayfa.push(s);if(d.sayfa.length>40)d.sayfa.shift();d.not.length=0;const gc=d.gece;
 for(const k of KIM)if(D.olu(k)&&!Y.K[k].disarida){Y.K[k].cansiz=0;Y.yokEt(k);}d.gun++;d.gece++;d.saat=415;d.uyku=false;d.geceBitti=false;d.gunluk={};elle=null;for(const k of Y.L){k.B.kapa=0;if(k.j){k.j.i=true;k.j=null;}for(const o in Y.dolu)if(Y.dolu[o]===k.ad)delete Y.dolu[o];k.oturak=null;k.kan=null;k.v.kok.z=0;}yerles();Y.serbest=true;sakla();
 await defterAc([s],`${gc}. gece bitti. Murat bu sayfayı saklıyor.`,`${d.gun}. güne başla`);await karart(0);senaryo=null;baslikGoster(`${d.gun}. gün`,'');panelYaz();durum(D.hasta('ipek')?'İpek hâlâ hasta. Bir şey bırakabilir ya da yazabilirsin.':'Sabah oldu. Gün kendi akar; ne istersen yaz, gece için hazır olunca başlat.',9);}
/* ---- günün akışı ---- */
const gunKareler=()=>d.gunluk=d.gunluk||{};
function gunKare(dt){D.kare(dt);if((kayitZ+=dt)>25){kayitZ=0;if(!senaryo)sakla();}if(senaryo||d.uyku||d.geceBitti||S.surer||X.surer)return;const o=DILIM(d.saat);if(d.saat<1290&&d.temas)d.saat=Math.min(1290,d.saat+dt*2.1);else if(!d.temas&&d.saat<1290)d.saat=Math.min(1290,d.saat+dt*.35);if(DILIM(d.saat)!==o)panelYaz();if(!d.temas)return;const g=gunKareler();
 if(!g.sofra&&d.saat>750){g.sofra=1;sofra();}else for(const[t,k]of[[540,'a'],[900,'b'],[1130,'c']])if(!g[k]&&d.saat>t){g[k]=1;olayCikar();break;}
 if(!g.gece&&d.saat>=1290){g.gece=1;durum('Telsiz saati geldi. Hazır olunca geceyi başlat.',9);panelYaz();}}
const SOFRA=[['ipek|uzgun|murat|Yine bezelye.','murat|notr|ipek|Dün mercimekti. Bezelye kıymete bindi.','yusuf|gulus|ipek|Gözünü kapat, köfte say.'],['halil|notr|herkes|Yavaş yiyin. Akşama bu kadar.','sevgi|gulus|halil|Her gün aynı şeyi söylüyorsun.','halil|notr|sevgi|Her gün aynı kadar var.'],['yusuf|umut|sevgi|Annem dolma yapardı. Kırk tane yerdim.','ipek|saskin|yusuf|Kırk mı? Yalan!','murat|suphe|yusuf|Tanesi otuz gramdan bir kilo iki yüz.'],['sevgi|umut|ipek|Bir kaşık daha. Uçak geliyor.','ipek|gulus|sevgi|Ben dokuz yaşındayım.','sevgi|gulus|ipek|O zaman helikopter.']];
async function sofra(){const v=KIM.filter(k=>!Y.K[k].disarida&&!D.olu(k));if(d.kaynak.yemek<=0){await S.oynat(ac(['ipek|uzgun|sevgi|Öğlen oldu. Ne yiyeceğiz?','sevgi|uzgun|ipek|Su iç. Doldurur biraz.',{y:'degisim',moral:{herkes:-1}}]));return;}await S.oynat([...v.filter(k=>k!=='ipek').map((k,i)=>({y:'otur',k,yer:['sandik','ranza','sandalye','ranza'][i]})),{y:'git',k:'ipek',yer:'on2'},{y:'poz',k:'herkes',poz:'ye',sn:15},...ac(sec(SOFRA)),{y:'degisim',moral:{herkes:.5}}]);}
/** kendiliğinden küçük olay */
async function olayCikar(){const L=GUNDUZ.filter(g=>g.s&&(!g.k||g.k(D))&&!(d.say['g_'+g.ad]>d.gun-4)),g=L.find(x=>x.k)&&Math.random()<.75?L.find(x=>x.k):sec(L),hz=()=>{if(!g)return[];d.say['g_'+g.ad]=d.gun;return ac(g.s);};
 if(!d.seriKapali&&izin==='var'&&claudeVar()&&!document.hidden)await yonet('Oyuncu şu an yalnızca izliyor. Kişilerin kendi hayatından küçük, somut, bugüne özgü bir olay yaz: bir iş, bir anlaşmazlık, bir şaka, bir keşif ya da bir eksiklik. Hafızadan, kaynaklardan ve ilişkilerden doğsun. Doğaüstü bir şey yaratma. 5 ile 9 adım.',hz);else await S.oynat(hz());panelYaz();}
$('ana').onclick=()=>{if(d.uyku)sabah();else if(d.geceBitti)uyut();else geceBasla();};
/* ---- açılış ---- */
function yerles(){for(const[k,n,i]of[['ipek','hali','resim'],['yusuf','telsiz','telsiz'],['murat','sandik','yaz'],['halil','cetele','volta'],['sevgi','ranza1','dinlen']]){const p=YER[n],x=Y.K[k];if(x.disarida||x.cansiz)continue;if(p.px!==undefined){x.v.koy(p.px,p.py,p.a);x.oturak={...p,ad:n};x.dur='otur';x.o={ot:p.z};Y.dolu[n]=k;}else{x.v.koy(p.x,p.y,p.a);x.oturak=null;x.dur='ayakta';x.o={};}if(D.hasta(k)){x.oturak=null;x.dur='ayakta';delete Y.dolu[n];const o={...YER.yatak,ad:'yatak'};if(!Y.dolu.yatak){delete Y.dolu.ranza1;x.v.koy(o.px,o.py,o.a);x.oturak=o;Y.dolu.yatak=k;}x.bekT=.2;continue;}
  const s=ISLER.find(q=>q.ad===i);x.isAd=i;x.son[i]=0;Y.is(k,s.ne,c=>s.fn(c,Y)).finally(()=>{if(!x.j)x.isAd=null;});}if(Y.K.yabanci&&Y.K.yabanci.v)Y.K.yabanci.v.koy(1.75,.95,Math.PI);}
let kayit=null;try{kayit=kayitAc(localStorage.siginak12);}catch{}
function kur(k){d=k||YENI();gecmis.length=konusma.length=istekler.length=0;senaryo=null;gonder=ozel=soruO=ilkSoz=null;for(const b of[...balonlar.keys()])balonKapat(b);if(S)S.iptal();if(E)E.hepsiniSil();if(Y){for(const q of Y.L)if(q.j){q.j.i=true;q.j=null;}ses.muzik(null);}takip=null;elle=null;fx.sifir();bekler.clear();
 Y=new Yasam(M,{bekle,saat:()=>saat,ses,balon:(q,m,ok,H)=>balonAc(q.ad,AD[q.ad],m,ok,H,()=>q.tepe),balonKapat});E=new Esyalar(M,Y);D=new Dunya(d,Y);const o={get temas(){return d.temas;},get gece(){return DILIM(d.saat)==='gece';}};G=new Gunluk(Y,o);X=new Mudahale(Y,G,d,{ses,isik,claudeNot,notSure:()=>sample&&izin==='bekle'?45:16});
 S=new Sahne(Y,E,D,G,{bekle,ses,fx,radyoda:false,karart,anlat:m=>durum(m,9),muzik:t=>{ses.muzik(t);d.calan=t;const x=++mz;if(t)bekle(45).then(()=>{if(x===mz){ses.muzik(null);d.calan=null;panelYaz();}});panelYaz();},zaman:z=>{const h={sabah:420,ogle:740,öğle:740,aksam:1080,akşam:1080,gece:1275}[z];if(h&&!d.uyku)d.saat=h;panelYaz();}});
 if(k){for(const s of d.son)if(Array.isArray(s)&&typeof s[1]==='string'){gecmis.push(s);if(s[0])konusma.push(`${s[2]?'Ses':s[0]}: ${s[1]}`);}if(d.isikler)Object.assign(fx,d.isikler);for(const a in d.gorunum){const g=d.gorunum[a],x=Y.K[a];if(!x||!g)continue;if(g.boy){x.olc=x.olcH=g.boy;}if(g.boya)x.boya=g.boya;}if(d.gorunum.oda){fx.oda(d.gorunum.oda);fx.odaR=[...fx.odaH];}for(const q of KIM){if(d.hal[q]==='oldu'||d.hal[q]==='disarida')Y.yokEt(q);const r=d.ruh&&d.ruh[q];if(r){Y.K[q].mod.moral=+r.moral||0;Y.K[q].mod.gerilim=+r.gerilim||0;}}if(d.misafir&&d.misafir.ad){Y.misafirEkle(d.misafir.ad,d.misafir.tip,d.misafir.renk&&d.misafir.renk.map(v=>.35+v*1.6));}E.yukle(d.esya);if(d.uyku){d.uyku=true;}}
 yerles();if(d.uyku){Y.serbest=false;yerlesUyu();}Object.assign(isikS,{a:.3,b:.5});kipYaz('olsun');panelYaz();}
$('ac').onclick=()=>{ses.baslat();ses.yukle();ses.mandal(1);$('ilk').classList.add('git');setTimeout(()=>$('ilk').hidden=true,1000);$('ust').hidden=false;$('alt').hidden=false;bas();panelYaz();altOlc();durum(d.temas?`${d.gun}. gün. Kaldığın yerden sürüyor.`:'Aklına ne gelirse aşağıya yaz: “kedi gelsin”, “kar yağsın”, “Yusuf dans etsin”. Telsizden konuşmak için Telsiz’e geç.',14);};
$('bastan').onclick=()=>{try{localStorage.removeItem('siginak12');}catch{}kur(null);$('bastan').hidden=true;$('ac').click();};
let sesD=0;$('sesd').onclick=e=>{sesD=(sesD+1)%3;ses.mir=sesD===0;ses.sustur(sesD===2);if(sesD)for(const o of balonlar.values())if(o.H&&o.H.kes)o.H.kes();e.currentTarget.textContent=['Ses açık','Söz sessiz','Ses kapalı'][sesD];};
if(window.visualViewport){const f=()=>{document.documentElement.style.setProperty('--kl',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px');};visualViewport.addEventListener('resize',f);visualViewport.addEventListener('scroll',f);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)sakla();if(ses.ac)document.hidden?ses.ac.suspend():ses.ac.resume();});
ses.goz=x=>{const w=kn.u*TV*en()/2,p=(x-kn.x)/Math.max(w,1.6);return[kis(p*.7,-.85,.85),kis(1.15-Math.min(kn.u,17)*.026-Math.max(0,Math.abs(p)-1)*.3,.4,1.1)];};
/* ---- çizim ---- */
function boy(){const r=Math.min(devicePixelRatio||1,mobil?2:1.75),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}}
let son=0,top=0,n=0;
function kare(dt){if(durak)dt=0;zaman(dt);const t=saat;if(dt>0){G.kare(dt);Y.kare(dt);gunKare(dt);}if((kartT-=dt)<0){kartT=.5;if(kart)kartYaz();if(durumT&&saat>durumT){durumT=0;$('durum').textContent='';}altOlc();}
 const H=fx.kare(dt),s=1-Math.exp(-dt*(H[0]<.1&&!d.uyku?14:2.6));isikS.a+=(H[0]-isikS.a)*s;isikS.b+=(H[1]-isikS.b)*s;const f=az?1:1-.045*Math.max(0,Math.sin(t*17)*Math.sin(t*5.3)*Math.sin(t*2.1))-.015*Math.sin(t*31);return{a:isikS.a*f,b:isikS.b,kisi:Y.kisiler(),misafir:Y.misafir,golge:Y.golge(),el:Y.esyalar(),ta:fx.ta,tb:fx.tb,yag:fx.yag,oda:fx.odaR};}
function dongu(z){requestAnimationFrame(dongu);if(document.hidden){son=z;return;}if(z-son<(mobil?30:14))return;const dt=Math.min(.1,(z-son)/1000);son=z;if(!$('def').hidden)return;boy();const K=kamera(dt),I=kare(dt);balonKare();izKare();M.ciz(T,K,saat,I,olc);
 top+=dt;if(++n===24){const o=top/24;if(o>.045&&olc>.5)olc=Math.max(.5,olc*.86);else if(o<.02&&olc<1&&!mobil)olc=Math.min(1,olc*1.08);top=n=0;}}
(async()=>{try{M=await motor(cv,mobil,v=>{$('yb').firstChild.style.width=v*100+'%';});kur(kayit);bas();Object.assign(kn,kh);kamera(.02);
 if(DENE){window.O={get M(){return M;},get E(){return E;},get D(){return D;},get S(){return S;},fx,istek,kipYaz,get kip(){return kip;},get senaryo(){return senaryo;},anaBas:()=>$('ana').click(),konusTelsiz,yonet,get izin(){return izin;},get Y(){return Y;},get G(){return G;},get X(){return X;},get d(){return d;},kh,kn,bas,kart:kartAc,ses,coz,balonlar,konusma,masaAc,masaKapa,get saat(){return saat;},set gonder(v){},yaz:m=>gonderil(m),get soruyor(){return !!gonder;},set takip(v){takip=v;},
  async ileri(sn,dt=.04){for(let i=0,N=Math.round(sn/dt);i<N;i++){kamera(dt);kare(dt);if(i%2===0)await new Promise(r=>setTimeout(r,0));}},
  resim(w,h){cv.width=w;cv.height=h;const K=kamera(.0001),I=kare(.0001);for(let i=0;i<2;i++)M.ciz(T,K,saat,I,1);balonKare();izKare();return cv.toDataURL('image/png');}};kare(.02);}else{kare(.02);requestAnimationFrame(dongu);}
 $('pos').classList.add('git');$('yb').hidden=true;$('ac').hidden=false;if(kayit){$('ac').textContent=`Devam et, ${kayit.gun}. gün`;$('bastan').hidden=false;}window.hazir=1;
}catch(e){$('yb').hidden=true;$('not').textContent=e.message;console.error(e);window.hata=e.stack;}})();
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('ilk').hidden=false;$('ilk').classList.remove('git');$('not').textContent='Cihazın grafik belleği doldu. Sayfayı yenile.';});
