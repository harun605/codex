// Ses: oda (cızırtı, uğultu, damla, soba, adım, eşya, müzik). Konuşma: sesler/ içindeki anlamsız cümle kayıtlarından söze uyanı seçilir.
// kişi sesleri: f temel perde, b gırtlak boyu çarpanı, h hece süresi, n nefes payı, s perde oynaklığı
const SESLER={
 halil:{f:92,b:.95,h:.178,n:.05,s:.10,kis:.62},murat:{f:116,b:1.0,h:.152,n:.07,s:.09,kis:.5},yusuf:{f:134,b:1.04,h:.134,n:.05,s:.20,kis:.48},
 sevgi:{f:196,b:1.16,h:.156,n:.13,s:.15,kis:.52},ipek:{f:262,b:1.36,h:.142,n:.09,s:.24,kis:.46},ses:{f:128,b:1.03,h:.128,n:.04,s:.10,kis:.5}};
const UNLU={a:1,e:1,'ı':1,i:1,o:1,'ö':1,u:1,'ü':1};
const AGIZ={a:[1,0],e:[.62,-.45],'ı':[.34,-.15],i:[.28,-.8],o:[.6,.8],'ö':[.5,.85],u:[.28,1],'ü':[.26,1]};
const DUY={notr:[1,1,1],umut:[1.10,1.04,1.35],korku:[1.16,.92,1.25],suphe:[.97,1.12,.8],ofke:[1.08,.94,1.2],uzgun:[.92,1.22,.6],saskin:[1.2,.92,1.6],gulus:[1.08,1,1.3],fisilti:[.96,1.12,.6]};
/** metni hecelere böler: {t başlangıç, d süre, u ünlü, on önceki ünsüzler, i metindeki yer, vurgu} */
export function heceler(metin,kim,duygu='notr'){
 const S=SESLER[kim]||SESLER.ses,D=DUY[duygu]||DUY.notr,m=metin.toLocaleLowerCase('tr'),L=[];let t=.12,on='',sozcuk=0;
 const kapat=()=>{for(let k=L.length-1,ilk=true;k>=0&&L[k].w===sozcuk;k--){L[k].vurgu=ilk?1:.35;ilk=false;}sozcuk++;};
 for(let i=0;i<m.length;i++){const c=m[i];
  if(UNLU[c]){const uzun=/[aeo]/.test(c)?1.08:.94,d=S.h*D[1]*uzun*(.88+.24*rast(i*7.3+m.length));L.push({t,d,u:c,on,i,w:sozcuk,vurgu:0});t+=d;on='';}
  else if(/[a-zçğşâîû]/.test(c)){on+=c;if(/[sşzcçj]/.test(c))t+=.018;}
  else{if(on&&L.length){L[L.length-1].son=on;on='';}
   if(c===' ')kapat();else if(c==='.'&&m[i+1]!=='.'){kapat();if(m[i-1]==='.')t+=.34;else t+=.36;son(L,-1);}else if(c==='…'){kapat();t+=.6;}else if(c===','||c===';'||c===':'){t+=.17;}else if(c==='?'){t+=.38;son(L,1);}else if(c==='!'){t+=.3;son(L,.4);}else if(c==='—'||c==='-')t+=.12;}}
 kapat();if(L.length)son(L,metin.trim().endsWith('?')?1:L[L.length-1].uc||-1);return{L,sure:t+.12};}
const son=(L,v)=>{const n=L.length;if(n)L[n-1].uc=v;if(n>1&&L[n-2].uc===undefined)L[n-2].uc2=v;};
const rast=x=>{const s=Math.sin(x*127.1+3.7)*43758.5453;return s-Math.floor(s);};
/** t anındaki ağız: [açıklık, yuvarlaklık] */
export function agizda(H,t){const L=H.L;let k=0;while(k<L.length-1&&t>=L[k+1].t)k++;const h=L[k];if(!h||t<h.t-.05||t>h.t+h.d+.10)return[0,0,0];const q=(t-h.t)/h.d,[a,y]=AGIZ[h.u],dud=/[mbp]/.test(h.on),b=q<.3?(dud?0:/[fv]/.test(h.on)?.15:.35)+(1-(dud?0:.35))*Math.max(0,q)/.3:q>.7?1-(q-.7)*1.5:1;return[a*kis(b,0,1)*(.75+.35*h.vurgu)*(H.zarf?.25+.95*H.zarf(t):1),y*kis(q*3+.4,0,1),h.vurgu*Math.sin(kis(q,0,1)*Math.PI)];}
const kis=(v,a,b)=>Math.min(b,Math.max(a,v));

export class Ses{
 constructor(){this.ac=null;this.kapali=false;this.mir=true;this.kayit={};this.kul={};this.goz=x=>[0,1];}
 baslat(){if(this.ac){this.ac.resume();return;}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const a=this.ac=new C();a.resume();
  const g=(v,h)=>{const n=a.createGain();n.gain.value=v;n.connect(h);return n;},fl=(t,f,q,h)=>{const n=a.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;n.connect(h);return n;};
  const lim=a.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=5;lim.connect(a.destination);this.ana=g(this.kapali?0:1,lim);
  // odanın yankısı: beton, kısa ve karanlık
  const ir=a.createBuffer(2,a.sampleRate*1.1|0,a.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/a.sampleRate;l+=((Math.random()*2-1)-l)*(.5*Math.exp(-t*3)+.06);d[i]=l*Math.exp(-t*6.2)*(t<.004?0:1);}for(const[t,k]of[[.011,.5],[.019,.4],[.031,.3]])d[(t+c*.003)*a.sampleRate|0]+=k;}
  const yk=a.createConvolver();yk.buffer=ir;yk.connect(g(.55,this.ana));this.yanki=yk;
  // ortam döngüleri
  const gr=(sn,f)=>{const b=a.createBuffer(1,a.sampleRate*sn,a.sampleRate),d=b.getChannelData(0);f(d,a.sampleRate);const s=a.createBufferSource();s.buffer=b;s.loop=true;return s;};
  const beyaz=()=>gr(3.7,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;});
  this.ciz=g(0,this.ana);const c1=beyaz();c1.connect(fl('bandpass',1900,.5,this.ciz));const c2=gr(5.3,(d,r)=>{let v=0;for(let i=0;i<d.length;i++){v*=.985;if(Math.random()<9/r)v=(Math.random()*2-1)*1.6;d[i]=v*(Math.random()*.6+.4);}});c2.connect(fl('highpass',900,.7,this.ciz));
  this.ugu=g(0,this.ana);for(const[f,k]of[[50,.5],[100,.32],[150,.08],[200,.06]]){const s=a.createOscillator();s.frequency.value=f;s.connect(g(k,this.ugu));s.start();}
  const hv=beyaz();hv.connect(fl('lowpass',190,.8,this.hava=g(0,this.ana)));for(const s of[c1,c2,hv])s.start();
  this.ayar({ciz:.012,ugu:.018,hava:.10},1.5);const dam=()=>{if(!this.dursun)this.damla();this.dz=setTimeout(dam,2600+Math.random()*5200);};dam();const sb=()=>{if(!this.dursun)this.citirti();setTimeout(sb,1400+Math.random()*6000);};sb();}
 ayar(o,sn=.4){if(!this.ac)return;const t=this.ac.currentTime;for(const k in o)this[k].gain.setTargetAtTime(o[k],t,sn/3);}
 /* ---- konuşma mırıltısı ---- */
 async yukle(){if(this.yk)return;this.yk=1;try{const L=await(await fetch('sesler/liste.json')).json();for(const k in L){const b=await(await fetch(`sesler/${k}.mp3`)).arrayBuffer();const a=await new Promise((r,x)=>this.ac.decodeAudioData(b,r,x));this.kayit[k]={a,L:L[k]};}}catch(e){this.yk=0;console.warn('konuşma sesi yüklenemedi',e);}}
 /** sözü bölümlerine ayırır, her bölüme hece sayısı ve tonu uyan kaydı dizer; H hecelerini sese göre zamanlar */
 seslendir(H,metin,kim,duygu,x){const K=this.kayit[kim],a=this.ac;if(!K||!a||!this.mir||this.kapali||a.state!=='running'||!H.L.length)return null;
  const D={notr:[1,1,3600],umut:[1.03,1,3800],korku:[1.06,.8,3400],suphe:[.97,.85,3200],ofke:[1.02,1.3,4400],uzgun:[.93,.75,2700],saskin:[1.06,1.05,4000],gulus:[1.04,1.05,4000],fisilti:[.96,.42,1900]}[duygu]||[1,1,3600];
  const B=[];let b=[];H.L.forEach((h,i)=>{b.push(h);const s=H.L[i+1],ar=metin.slice(h.i+1,s?s.i:metin.length),m=ar.match(/[.!?…,;:]/);if(m||!s||(b.length>=11&&/\s/.test(ar))){B.push([b,!m?(s?',':'.'):m[0]==='?'||m[0]==='!'?m[0]:/[.…]/.test(m[0])?'.':',',/\.\.|…/.test(ar)]);b=[];}});
  const g=a.createGain(),f=a.createBiquadFilter(),[p,uz]=this.goz(x);g.gain.value=D[1]*uz*1.15;f.type='lowpass';f.frequency.value=D[2];f.Q.value=.4;f.connect(g);if(a.createStereoPanner){const q=a.createStereoPanner();q.pan.value=p*.8;g.connect(q);q.connect(this.ana);const w=a.createGain();w.gain.value=.22;q.connect(w);w.connect(this.yanki);}else g.connect(this.ana);
  const son=this.kul[kim]=this.kul[kim]||[],P=[],bas=a.currentTime+.06;let t=.06;for(const[h,tip,uzun]of B){const n=h.length;let en=null,m=1e9;K.L.forEach((q,i)=>{const c=Math.abs(q[1]-n)*(q[1]<n?1.15:1)+(q[0]===tip?0:tip==='.'&&q[0]===','?1.6:2.6)+(son.includes(i)?2.2:0)+Math.random()*.5;if(c<m){m=c;en=i;}});son.push(en);if(son.length>9)son.shift();
   const q=K.L[en],hz=D[0]*(.975+Math.random()*.05)*kis(1+(q[1]-n)*.012,.95,1.06),d=q[3]/hz,s=a.createBufferSource();s.buffer=K.a;s.playbackRate.value=hz;s.connect(f);s.start(bas+t-.06,Math.max(0,q[2]-.012),q[3]+.07);P.push({t,d,z:q[4],s});h.forEach((e,k)=>{e.t=t+d*k/n;e.d=d/n;});t+=d+(uzun?.5:tip===','?.10:.24);}
  H.sure=P[P.length-1].t+P[P.length-1].d+.08;H.zarf=u=>{for(const q of P)if(u>=q.t&&u<q.t+q.d){const y=(u-q.t)/q.d*(q.z.length-1),i=y|0;return(+q.z[i]+(+(q.z[i+1]??q.z[i])-+q.z[i])*(y-i))/9;}return 0;};
  let bit=false;setTimeout(()=>{bit=true;g.disconnect();},(H.sure+1.6)*1000);return()=>{if(bit)return;bit=true;g.gain.setTargetAtTime(0,a.currentTime,.04);setTimeout(()=>{for(const q of P)try{q.s.stop();}catch{}},220);};}
 sustur(v){this.kapali=v;if(this.ac)this.ana.gain.setTargetAtTime(v?0:1,this.ac.currentTime,.05);}
 vur(f0,f1,d,k,tip='sine',yol){const a=this.ac;if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=tip;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(k,t);g.gain.exponentialRampToValueAtTime(1e-4,t+d);o.connect(g);g.connect(yol||this.yanki);o.start();o.stop(t+d+.02);}
 hisirti(d,f,q,k,yol,bas=0){const a=this.ac;if(!a)return;const n=a.sampleRate*d|0,b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=a.createBufferSource(),w=a.createBiquadFilter(),g=a.createGain();s.buffer=b;w.type='bandpass';w.frequency.value=f;w.Q.value=q;g.gain.value=k;s.connect(w);w.connect(g);g.connect(yol||this.ana);s.start(a.currentTime+bas);}
 damla(){this.vur(1250+Math.random()*500,520,.05,.10);setTimeout(()=>this.vur(820,1500+Math.random()*300,.07,.05),45);}
 citirti(){for(let i=0;i<1+Math.random()*3;i++)this.hisirti(.012,2600+Math.random()*1800,2,.12,this.yanki,i*.07+Math.random()*.05);}
 mandal(ac){this.hisirti(.018,ac?2300:1500,1.2,.5);this.vur(ac?210:150,70,.04,.12,'square',this.ana);if(!ac)this.hisirti(.16,1800,.6,.16);}
 yazi(sn){for(let t=0;t<sn;t+=.09+Math.random()*.13)this.hisirti(.05+Math.random()*.07,3400+Math.random()*1500,.9,.028+Math.random()*.02,this.ana,t);}
 tik(){this.hisirti(.004,3200,1,.35);}
 gum(){this.vur(74,30,.7,.6);this.hisirti(.35,120,.8,.5,this.yanki);}
 gerilim(ac){if(!this.ac)return;if(ac&&!this.gr){const g=this.ac.createGain();g.gain.value=0;g.connect(this.ana);const os=[55,58.3,82.4].map((f,i)=>{const o=this.ac.createOscillator();o.type=i?'sine':'triangle';o.frequency.value=f;o.connect(g);o.start();return o;});g.gain.setTargetAtTime(.05,this.ac.currentTime,2.2);this.gr={g,os};}else if(!ac&&this.gr){const x=this.gr;this.gr=null;x.g.gain.setTargetAtTime(0,this.ac.currentTime,.8);setTimeout(()=>x.os.forEach(o=>o.stop()),4000);}}
 /* ---- odadaki sesler: x konumuna göre sağ-sol ve uzaklık ---- */
 yer(x=0){const a=this.ac;if(!a)return null;const[p,k]=this.goz(x),g=a.createGain();g.gain.value=k;if(a.createStereoPanner){const q=a.createStereoPanner();q.pan.value=p;g.connect(q);q.connect(this.ana);q.connect(this.yanki);}else{g.connect(this.ana);g.connect(this.yanki);}setTimeout(()=>g.disconnect(),6000);return g;}
 adim(ad,x,h){if(!this.ac)return;const y=this.yer(x),k=({halil:.17,yusuf:.12,murat:.11,sevgi:.09,ipek:.06})[ad]*(.55+Math.min(h,1.6)*.5),f={halil:78,yusuf:92,murat:96,sevgi:120,ipek:150}[ad]*(.92+Math.random()*.16);this.vur(f,f*.55,.07,k,'sine',y);this.hisirti(.035,900+Math.random()*700,.8,k*.8,y);this.hisirti(.05,2400,.7,k*.18,y,.03);}
 kumas(x){this.hisirti(.32,1500,.6,.05,this.yer(x));this.vur(110,60,.12,.05,'sine',this.yer(x));}
 kadran(){for(let i=0;i<4;i++)this.hisirti(.01,2800,2,.10,this.ana,i*.09);if(this.ciz&&!this.dursun){const t=this.ac.currentTime,g=this.ciz.gain,v=g.value;g.setTargetAtTime(v+.03,t,.08);g.setTargetAtTime(v,t+.7,.25);}}
 su(sn){const y=this.yer(2.9);for(let t=0;t<sn;t+=.11)this.hisirti(.18,1100+Math.random()*900+t*180,1.4,.05,y,t);}
 demir(x){const y=this.yer(x);for(const[f,k]of[[212,.05],[347,.035],[561,.02]])this.vur(f,f*.985,.9,k,'sine',y);this.hisirti(.25,1700,3,.05,y);}
 alet(x){const y=this.yer(x);for(let i=0;i<3;i++)setTimeout(()=>this.vur(1500+Math.random()*1800,1300,.12,.03,'triangle',y),i*90+Math.random()*60);}
 dustu(ad,x,h){const y=this.yer(x),k=Math.min(.3,.05*h);if(ad==='ilac'){this.vur(2100,1900,.09,k*.5,'triangle',y);this.hisirti(.03,3000,1,k,y);}else{this.vur(130,60,.13,k*1.4,'sine',y);this.hisirti(.06,700,.8,k*1.6,y);}}
 kapak(){const y=this.yer(-1);this.hisirti(.3,900,1.2,.14,y);this.vur(320,240,.25,.10,'triangle',y);setTimeout(()=>this.vur(410,300,.2,.07,'triangle',y),180);}
 boru(k=1,x=-1.98){const y=this.yer(x);for(const[f,g,d]of[[438,.22,1.5],[702,.13,1.1],[1189,.08,.7],[1763,.05,.4]])this.vur(f,f*.994,d,g*k,'sine',y);this.hisirti(.014,2600,.8,.6*k,y);}
 salter(v){const y=this.yer(.5);this.hisirti(.02,v>.9?2400:1500,1.2,.5,y);this.vur(180,80,.06,.14,'square',y);if(this.ac&&(v===0||v>.9))this.ugu.gain.setTargetAtTime(v?.018:.0,this.ac.currentTime,v?.3:.08);}
 kapi1(){const y=this.yer(-2.6);this.vur(60,30,.9,.7,'sine',y);this.vur(148,120,1.1,.12,'sawtooth',y);this.hisirti(.8,420,1.2,.35,y);this.hisirti(.05,900,.8,.7,y,.75);}
 /** adıyla kısa ses: yönetmen çağırır */
 efekt(ad){if(!this.ac)return;const y=this.yer(0),V=(...a)=>this.vur(...a),H=(...a)=>this.hisirti(...a),S=(f,ms)=>setTimeout(()=>{if(this.ac)f();},ms);ad=String(ad).replace(/[ıi̇]/g,'i').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g');
  const T={boru:()=>this.boru(1),kapi:()=>this.kapi(),kapi_acil:()=>this.kapi1(),demir:()=>this.demir(0),su:()=>this.su(2),salter:()=>this.salter(1),gum:()=>this.gum(),alet:()=>this.alet(1),dustu:()=>this.dustu('paket',0,3),
   alarm:()=>{for(let i=0;i<5;i++)S(()=>{V(620,880,.32,.10,'square',y);S(()=>V(880,620,.3,.10,'square',y),340);},i*720);},
   patlama:()=>{V(90,22,1.6,.9,'sine',y);H(1.4,160,.5,.9,y);H(.5,900,.6,.4,y);},gokgurultusu:()=>{V(60,26,2.2,.5,'sine',y);H(2.4,130,.5,.7,y);},
   ruzgar:()=>{H(3.2,480,1.8,.22,y);H(2.6,820,2.6,.10,y,.6);},telefon:()=>{for(let i=0;i<3;i++)for(let j=0;j<9;j++)S(()=>{V(1180,1170,.05,.09,'triangle',y);V(1480,1470,.05,.07,'triangle',y);},i*1500+j*62);},zil:()=>{V(1568,1560,1.4,.13,'sine',y);V(2349,2340,1,.06,'sine',y);},
   kedi:()=>{V(520,840,.16,.13,'sawtooth',y);S(()=>V(840,430,.36,.12,'sawtooth',y),150);},kopek:()=>{for(const m of[0,330])S(()=>{V(430,190,.12,.26,'sawtooth',y);H(.09,900,.8,.25,y);},m);},fare:()=>{for(const m of[0,110,260])S(()=>V(3100,3700,.05,.05,'sine',y),m);},kus:()=>{for(const m of[0,130,240,480,600])S(()=>V(2600+Math.random()*900,3600,.07,.06,'sine',y),m);},
   cam:()=>{for(let i=0;i<9;i++)S(()=>V(2300+Math.random()*3200,2100,.16,.05,'triangle',y),i*34+Math.random()*30);H(.12,4200,1,.4,y);},alkis:()=>{for(let i=0;i<34;i++)S(()=>H(.03,1300+Math.random()*900,1.2,.16,y),i*52+Math.random()*50);},kalp:()=>{for(let i=0;i<5;i++)S(()=>{V(62,38,.14,.5,'sine',y);S(()=>V(54,34,.14,.35,'sine',y),190);},i*880);},
   islik:()=>{V(1240,1680,.35,.07,'sine',y);S(()=>V(1680,1180,.5,.07,'sine',y),380);},siren:()=>{V(420,860,1.6,.10,'sawtooth',y);S(()=>V(860,420,1.6,.10,'sawtooth',y),1600);},oksuruk:()=>{for(const m of[0,260])S(()=>{H(.13,700,.9,.3,y);V(190,110,.1,.08,'sawtooth',y);},m);},buyu:()=>{for(let i=0;i<8;i++)S(()=>V(700+i*170,760+i*180,.4,.045,'sine',y),i*70);},
   cizirti:()=>H(1.5,2100,.6,.25,y),makine:()=>{for(let i=0;i<14;i++)S(()=>H(.05,300,1,.4,y),i*120);},dalga:()=>{H(2.4,520,.7,.25,y);H(2.6,700,.7,.2,y,1.9);},ates:()=>{for(let i=0;i<18;i++)S(()=>H(.02,1800+Math.random()*1500,1.5,.18,y),Math.random()*2200);}};
  const k=Object.keys(T).find(k=>ad===k)||Object.keys(T).find(k=>ad.includes(k));(T[k]||T.zil)();}
 kapi(){for(let i=0;i<3;i++)setTimeout(()=>{const y=this.yer(-2.6);this.vur(82,38,.55,.75,'sine',y);this.vur(196,170,.5,.12,'triangle',y);this.hisirti(.05,520,.8,.7,y);},i*620);}
 /* ---- telsizden müzik: nota [midi, vuruş]; hepsi bu oyun için yazıldı ---- */
 muzik(tur){if(this.mz){clearInterval(this.mz.z);const g=this.mz.g;g.gain.setTargetAtTime(0,this.ac.currentTime,.12);setTimeout(()=>g.disconnect(),900);this.mz=null;}const a=this.ac;if(!tur||!a)return;const M=PARCA[tur],g=a.createGain(),b=a.createBiquadFilter(),c=a.createBiquadFilter();g.gain.value=.16;b.type='highpass';b.frequency.value=330;c.type='lowpass';c.frequency.value=2500;g.connect(b);b.connect(c);c.connect(this.ana);const w=a.createGain();w.gain.value=.5;c.connect(w);w.connect(this.yanki);
  let t=a.currentTime+.15,i=0,j=0,tb=t;const v=60/M.v,ses=(m,t,d,k,tip)=>{const o=a.createOscillator(),q=a.createGain(),f=440*2**((m-69)/12);o.type=tip;o.frequency.value=f;o.detune.value=Math.sin(t*2.1)*9;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(k,t+.02);q.gain.setTargetAtTime(k*.45,t+.05,d*.5);q.gain.setTargetAtTime(0,t+d*.88,.05);o.connect(q);q.connect(g);o.start(t);o.stop(t+d+.4);};
  const z=setInterval(()=>{if(a.state!=='running')return;while(t<a.currentTime+.4){const[m,d]=M.n[i++%M.n.length];if(m){ses(m,t,d*v,.5,'triangle');ses(m+12,t,d*v*.7,.10,'sine');}t+=d*v;}while(tb<a.currentTime+.4){const A=M.b[(j/M.o|0)%M.b.length],k=j%M.o;if(k===0)ses(A[0],tb,v*.9,.5,'triangle');else for(const x of A.slice(1))ses(x,tb,v*.5,.13,'triangle');if(tur==='oyun')this.hisirti(.03,k?5200:1900,1.2,k?.05:.16,g,Math.max(0,tb-a.currentTime));j++;tb+=v;}},90);this.mz={z,g};}
}
const PARCA={
 vals:{v:132,o:3,n:[[69,2],[72,1],[76,3],[75,1],[76,1],[77,1],[76,3],[74,2],[72,1],[71,2],[74,1],[72,3],[0,3],[67,2],[71,1],[74,3],[73,1],[74,1],[76,1],[74,3],[72,2],[71,1],[69,2],[68,1],[69,3],[0,3]],b:[[45,60,64],[45,60,64],[45,60,64],[45,60,64],[50,62,65],[52,62,68],[45,60,64],[45,60,64],[43,59,62],[43,59,62],[43,59,62],[43,59,62],[48,60,64],[52,59,62],[45,60,64],[45,60,64]]},
 ninni:{v:74,o:3,n:[[64,1.5],[67,.5],[64,1],[62,2],[60,1],[62,1.5],[64,.5],[62,1],[57,3],[60,1.5],[62,.5],[64,1],[67,2],[64,1],[62,1],[60,1],[59,1],[57,3]],b:[[45,60,64],[50,57,62],[43,59,62],[45,57,60],[48,60,64],[48,60,64],[43,59,62],[45,57,60]]},
 oyun:{v:236,o:4,n:[[62,1],[63,1],[66,1],[67,1],[69,2],[69,1],[70,1],[69,1],[67,1],[66,1],[67,1],[66,2],[63,2],[66,1],[67,1],[69,1],[72,1],[70,2],[69,2],[67,1],[66,1],[63,1],[66,1],[62,4],[69,1],[70,1],[72,1],[74,1],[72,2],[70,2],[69,1],[70,1],[69,1],[67,1],[66,4],[67,1],[66,1],[63,1],[62,1],[63,2],[66,2],[62,2],[62,2],[62,4]],b:[[50,62,66],[50,62,69],[50,62,66],[51,63,67],[50,62,66],[55,62,67],[51,63,67],[50,62,66],[50,62,69],[55,62,70],[50,62,66],[50,62,66]]}};
