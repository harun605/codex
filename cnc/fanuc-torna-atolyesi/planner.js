// Onaylanmış ölçülerden işlem planı ve Fanuc 0i-TF kodu üretir. Yapay zekâ kullanmaz.
(function(g){
const MAT={
 c45:{n:'Çelik C45 / St52',code:'C45 / ST52',ro:7.85,vr:180,vf:220,vb:160,vg:100,vd:150,fr:.2,ff:.12,fb:.15,fg:.05,fd:.08,ap:1.5,gr:'P25'},
 ss:{n:'Paslanmaz 304 / 316',code:'304 / 316',ro:7.95,vr:130,vf:160,vb:115,vg:70,vd:110,fr:.2,ff:.1,fb:.12,fg:.04,fd:.06,ap:1.2,gr:'M25'},
 al:{n:'Alüminyum 6082 / 6061',code:'AL 6082',ro:2.7,vr:350,vf:450,vb:300,vg:200,vd:250,fr:.25,ff:.12,fb:.18,fg:.07,fd:.1,ap:2,gr:'N10'},
 gg:{n:'Dökme demir GG25',code:'GG25',ro:7.2,vr:160,vf:200,vb:140,vg:90,vd:120,fr:.25,ff:.13,fb:.18,fg:.06,fd:.1,ap:1.5,gr:'K20'},
 pom:{n:'POM / Delrin',code:'POM',ro:1.41,vr:300,vf:350,vb:250,vg:180,vd:100,fr:.25,ff:.12,fb:.18,fg:.08,fd:.12,ap:2,gr:'N10'}};
const KIND={odr:'Dış kaba kateri',odf:'Dış finiş kateri',drill:'Matkap',bore:'Delik kateri',groove:'Dış kanal kateri',igr:'İç kanal kateri',thr:'Dış diş kateri',thri:'İç diş kateri',center:'Punta matkabı',part:'Kesme kateri',stop:'Çubuk dayaması'};
const CENT=[[1,2.12,3.15],[1.6,3.35,4],[2,4.25,5],[2.5,5.3,6.3],[3.15,6.7,8],[4,8.5,10]];
const thr3=(s,d,P)=>s==='inner'?d-1.0825*P:d-1.2269*P;
const f3=v=>{let s=(Math.round(v*1000)/1000).toFixed(3).replace(/0+$/,'');return s==='-0.'?'0.':s};
const X=v=>'X'+f3(v),Z=v=>'Z'+f3(v);
const tr=(v,d=2)=>{const s=(+v).toFixed(d);return(s.includes('.')?s.replace(/\.?0+$/,''):s).replace('.',',')};
const mid=s=>((+s.hi||0)+(+s.lo||0))/2;
function norm(list){let a=0;const has=q=>(q.hi!==''&&q.hi!=null)||(q.lo!==''&&q.lo!=null);return list.map(s=>{const tw=has(s)?null:list.find(q=>has(q)&&+q.d1===+s.d1),m=mid(tw||s),d1=+s.d1,d2=s.d2===''||s.d2==null?d1:+s.d2,q={a,b:+s.to,d1:d1?d1+m:0,d2:d2?d2+m:0,r:+s.r||0,src:s};a=q.b;return q}).map((q,i,A)=>{const n1=+q.src.d1,n2=q.src.d2===''||q.src.d2==null?n1:+q.src.d2;if(n1===n2)return q;const p=A[i-1],x=A[i+1];if(p){const e=p.src.d2===''||p.src.d2==null?+p.src.d1:+p.src.d2;if(e===n1)q.d1=p.d2}if(x&&+x.src.d1===n2)q.d2=x.d1;return q})}
const mirror=(S,L)=>S.map((s,i)=>({a:L-s.b,b:L-s.a,d1:s.d2,d2:s.d1,r:S[i+1]?.r||0,src:s.src})).reverse();
const eq=(a,b)=>Math.abs(a-b)<1e-6;
function check(p){const e=[],neg=v=>v!==''&&v!=null&&+v<0;if(!MAT[p.mat])e.push('Malzeme seçilmedi.');const num=v=>v!==''&&v!=null&&isFinite(v);
 if(!num(p.L)||p.L<=0)e.push('Toplam boy eksik.');
 for(const[k,n]of[['outer','Dış'],['inner','İç']]){let a=0;const l=p[k];if(k==='outer'&&!l.length)e.push('Dış kademe yok.');
  l.forEach((s,i)=>{const w=`${n} kademe ${i+1}`;if(!num(s.to))e.push(w+': bitiş konumu eksik.');else if(+s.to<=a)e.push(w+`: bitiş ${tr(a)} mm’den büyük olmalı.`);else a=+s.to;if(!num(s.d1)||(k==='outer'&&+s.d1<=0))e.push(w+': çap eksik.');if(neg(s.d1)||neg(s.d2)||(k==='outer'&&s.d2!==''&&s.d2!=null&&+s.d2===0))e.push(w+': çap sıfırdan büyük olmalı.');if(k==='inner'&&s.d2!==''&&s.d2!=null&&(+s.d2===0)!==(+s.d1===0))e.push(w+': konik iç kademe merkeze (Ø0) inemez.');if(neg(s.r))e.push(w+': radyüs negatif olamaz.');for(const f of['d1','d2','to','r','hi','lo'])if(s[f]!==''&&s[f]!=null&&!isFinite(s[f]))e.push(w+': sayı olmayan değer var.');if(Math.abs(+s.hi||0)>3||Math.abs(+s.lo||0)>3)e.push(w+': tolerans mm olarak yazılmalı (25 mikron = 0,025).');if(num(s.hi)&&num(s.lo)&&+s.hi<+s.lo)e.push(w+': üst tolerans alttan küçük.')});
  if(l.length&&num(p.L)&&!eq(a,+p.L)&&!e.length)e.push(`${n} kademeler ${tr(a)} mm’de bitiyor, toplam boy ${tr(p.L)} mm.`)}
 if(!e.length&&p.inner.length){const O=norm(p.outer),I=norm(p.inner),at=(q,x)=>q.d1+(q.d2-q.d1)*(x-q.a)/(q.b-q.a),br=Math.max(0,+p.brk||0);I.forEach((i,m)=>{if(!(i.d1>0||i.d2>0))return;O.forEach((o,n)=>{const a=Math.max(i.a,o.a),b=Math.min(i.b,o.b);if(b-a<1e-6)return;const wa=(at(o,a)-at(i,a))/2,wb=(at(o,b)-at(i,b))/2,x=wa<=wb?a:b,w=Math.min(wa,wb),wh=`İç kademe ${m+1} ile dış kademe ${n+1}, ${tr(a)}–${tr(b)} mm`;if(w<=.05)e.push(w<0?`${wh}: iç Ø${tr(at(i,x))}, dış Ø${tr(at(o,x))} çapından büyük.`:`${wh}: iç Ø${tr(at(i,x))}, dış Ø${tr(at(o,x))}, arada et kalmıyor.`);else if(br&&w<=2*br&&(x<1e-6||x>+p.L-1e-6))e.push(`${wh}: uçta et kalınlığı ${tr(w)} mm. ${tr(br)} mm kenar kırma bu uca sığmaz; “Bağlama ve gelişmiş” bölümünden kenar kırmayı küçült ya da 0 yap.`)})})}
 if(!e.length){const mx=Math.max(...norm(p.outer).flatMap(s=>[s.d1,s.d2]));if(p.bar){if(!num(p.sd))e.push('Çubuk çapı eksik.');else if(+p.sd<mx+.5)e.push(`Çubuk çapı en az ${tr(mx+1)} mm olmalı.`);if(!(+p.qty>=1&&+p.qty<=9999&&Number.isInteger(+p.qty)))e.push('Adet 1–9999 arasında tam sayı olmalı.');if(!(+p.bal>0))e.push('Alın payı eksik.')}else if(!num(p.sd)||!num(p.sl))e.push('Ham malzeme çapı ya da boyu eksik.');else{if(+p.sd<mx+.5)e.push(`Ham çap en az ${tr(mx+1)} mm olmalı.`);if(+p.sl<+p.L+1)e.push(`Ham boy en az ${tr(+p.L+1)} mm olmalı.`)}
  if(!p.bar&&(!num(p.grip)||+p.grip<3))e.push('Ham tutma boyu en az 3 mm olmalı.')}
 if(num(p.no)&&!(Number.isInteger(+p.no)&&+p.no>=1&&+p.no<=9979))e.push('Program numarası 1–9979 arasında tam sayı olmalı.');
 for(const[k,n]of[['sd','Ham çap'],['sl','Ham boy'],['brk','Kenar kırma'],['grip','Tutma boyu'],['grip2','İkinci tutma boyu'],['barL','Çubuk boyu'],['rest','Çubuk artığı']])if(neg(p[k]))e.push(n+' negatif olamaz.');
 if(!e.length)(p.thr||[]).forEach((t,i)=>{const w=`Diş ${i+1}`;if(!['a','b','d','p'].every(k=>num(t[k]))||!(+t.p>0)||!(+t.b>+t.a)){e.push(w+': başlangıç, bitiş, çap ve adım gerekli.');return}const L=norm(p[t.s==='inner'?'inner':'outer']),m=(+t.a+ +t.b)/2,q=L.find(s=>m>=s.a&&m<=s.b);if(!q||q.a>+t.a+.01&&q.d1<=0){e.push(w+': o bölgede kademe yok.');return}const at=(s,x)=>s.d1+(s.d2-s.d1)*(x-s.a)/(s.b-s.a),D=[+t.a,+t.b].map(x=>at(q,Math.max(q.a,Math.min(q.b,x)))),lo=Math.min(...D),hi=Math.max(...D);if(hi-lo>.02)e.push(`${w}: konik yüzeye (Ø${tr(D[0])}–${tr(D[1])}) düz diş çekilemez.`);else if(t.s==='inner'){const k=thr3('inner',+t.d,+t.p);if(Math.abs(lo-k)>.35)e.push(`${w}: M${tr(t.d)}x${tr(t.p)} için delik Ø${tr(k)} olmalı, tabloda Ø${tr(lo)} yazıyor.`)}else if(lo>+t.d+.05||lo<+t.d-.45)e.push(`${w}: M${tr(t.d)}x${tr(t.p)} için kademe çapı Ø${tr(t.d-.15)} civarı olmalı, tabloda Ø${tr(lo)} yazıyor.`);
  {const inn=t.s==='inner',O=norm(p[inn?'outer':'inner']||[]),rt=inn?+t.d:thr3('outer',+t.d,+t.p);let th=1e9;for(const s of O){const a=Math.max(s.a,+t.a),b=Math.min(s.b,+t.b);if(b-a<1e-6||!(s.d1>0||s.d2>0))continue;for(const x of[a,b])th=Math.min(th,(inn?at(s,x)-rt:rt-at(s,x))/2)}if(th<=.05)e.push(`${w}: diş dibi Ø${tr(rt)} ile karşı yüzey arasında et kalmıyor (${tr(th)} mm).`)}
  if(q.a>+t.a+.01||q.b<+t.b-.01)e.push(`${w}: diş, Ø${tr(lo)} kademesinin dışına taşıyor.`)});
 return[...new Set(e)]}
// bir yüzeyden bakınca dış kontur: zarf, kanallar, boşaltmalar
function outerSide(S,E){const env=[],gr=[];let run=0,reg=null;
 for(const s of S){if(s.a>=E-1e-6)break;const b=Math.min(s.b,E),d2=b<s.b?s.d1+(s.d2-s.d1)*(b-s.a)/(s.b-s.a):s.d2,hi=Math.max(s.d1,d2);
  if(s.d2<s.d1-1e-6&&hi>run)run=hi;if(run&&hi<=run+1e-6&&Math.min(s.d1,d2)<run-1e-6){reg??=(gr.push({run,segs:[]}),gr[gr.length-1]);reg.segs.push({...s,b,d2});env.push({a:s.a,b,d1:run,d2:run,g:reg,r:s.r})}
  else{reg=null;env.push({a:s.a,b,d1:Math.max(run,s.d1),d2:Math.max(run,d2),src:s.src,r:s.r});run=Math.max(run,hi)}}
 return{env,gr,run}}
const pick=(TL,k,ok,best)=>TL.filter(t=>t.kind===k&&t.on&&ok(t)).sort(best)[0];
const STR={norm:{n:'Dengeli'},hiz:{n:'Hızlı',v:1.15,fr:1.25,ap:1.25,ff:1},has:{n:'Hassas',v:1,fr:1,ap:1,ff:.65},omur:{n:'Uç ömrü',v:.8,fr:1,ap:1,ff:1}};
const mat=(k,st)=>{const M=MAT[k],q=STR[st];if(!q||!q.v)return M;const o={...M};for(const f of['vr','vf','vb','vg','vd'])o[f]=Math.round(M[f]*q.v);for(const f of['fr','fb'])o[f]=M[f]*q.fr;o.ff=M.ff*q.ff;if(q.ff<1)o.fb=M.fb*.8;o.ap=M.ap*q.ap;return o};
function plan0(p,TL,mc){
 const M=mat(p.mat,p.strat),pre=[],solo=String(p.bar)==='2',L=+p.L,c=Math.max(0,+p.brk||0),warn=[],need=[],A=norm(p.outer),B=mirror(A,L),I=p.inner.length?norm(p.inner):[],IB=mirror(I,L);
 if(p.bar&&mc.mOpen&&mc.mClose&&+String(mc.mOpen).replace(/\D/g,'')===+String(mc.mClose).replace(/\D/g,'')){warn.push(`Ayna aç ve kapa için aynı kod (${mc.mOpen}) girilmiş; kod yerine M00 operatör duruşu yazıldı. Tezgâh ayarlarını düzelt.`);mc={...mc,mOpen:'',mClose:''}}
 const bar=!!p.bar,al=bar?+p.bal:(+p.sl-L)/2,alb=solo?0:al,sl=L+al+alb,sd=+p.sd,grip=bar?20:+p.grip,mx=Math.max(...A.flatMap(s=>[s.d1,s.d2]));
 const zone=S=>{const z=S.filter(s=>eq(s.d1,mx)||eq(s.d2,mx)),f=z[0],l=z[z.length-1];return[eq(f.d1,mx)?f.a:f.b,eq(l.d2,mx)?l.b:l.a]};
 // ikinci bağlamada tutulacak silindir: omuza dayanan ya da en uzun yüzey
 const hold=(S,end)=>{let run=0,best=null;S.forEach((q,i)=>{const hi=Math.max(q.d1,q.d2);if(hi<run-1e-6||q.a>=end-1e-6)return;run=Math.max(run,hi);if(!eq(q.d1,q.d2))return;const b=Math.min(q.b,end),nx=S[i+1],sh=nx&&nx.d1>q.d2+1&&q.b<=end-1e-6;const av_=Math.max(0,b-q.a-c-(sh?nx.r||0:0)),g=Math.min(25,sh?av_:Math.min(av_,b-q.a-1)),f=sh?b:q.a+g;if(g<=0)return;const o={d:q.d2,g,f,sh,av:av_,face:q.a<1e-6,sc:Math.min(1,g/(.4*q.d2))/Math.max(.3,(L-f)/q.d2)};if(!best||o.sc>best.sc)best=o});return best};
 let side1=p.first&&p.first!=='auto'?p.first:null;const expo=bar?1e6:sl-grip-al-2.5;
 const fits=S=>expo>=zone(S)[0]+2;
 if(!side1&&solo){const w=S=>{let r=0,v=0;for(const q of S){const up=q.d1>=r-1e-6&&q.d2>=q.d1;r=Math.max(r,q.d1,q.d2);if(!up)v+=(q.b-q.a)*(r-(q.d1+q.d2)/2)}return v},wi=S=>{let r=1e9,v=0;for(const q of S){if(q.d1<=r+1e-6&&q.d2<=q.d1){r=q.d2;continue}r=Math.min(r,q.d1,q.d2);v+=(q.b-q.a)*Math.max(0,(q.d1+q.d2)/2-r)}return v};side1=w(A)+3*wi(I)<=w(B)+3*wi(IB)+1e-6?'A':'B'}
 if(!side1){const a=fits(A),b=fits(B);const v=S=>hold(S,Math.min(zone(S)[1],expo))?.sc||0;side1=a!==b?(a?'A':'B'):v(B)>=v(A)-.02?'B':'A'}
 const S1=side1==='A'?A:B,S2=side1==='A'?B:A,I1=side1==='A'?I:IB,I2=side1==='A'?IB:I;
 if(!fits(S1))return{errors:['Ham parça bu bağlama için kısa.'],short:true,need,warn};
 const E1=solo?L:Math.min(zone(S1)[1],expo),full=E1>=zone(S1)[1]-1e-6,whole=full&&zone(S2)[0]<1.5,E2=whole?Math.min(1.5,S2[0].b):Math.max(zone(S2)[0],full?0:L-E1+1);
 const H=hold(S1,whole?Math.min(E1,L-E2-1.5):full?E1:E1-1.5)||{d:S1[0].d2,g:0,f:0};const g2=p.grip2?+p.grip2:H.g;if(!solo&&p.grip2&&g2>(H.av||0)+.01)pre.push(`İkinci tutma boyu ${tr(g2)} mm istenmiş, ama Ø${tr(H.d)} yüzeyinde düz temas boyu ${tr(H.av||0)} mm. Tutma boyunu küçült.`);const front=p.grip2&&!H.sh?H.f-H.g+g2:H.f,jaw2=-(L-front),D2=H.d;
 if(solo)warn.push('Parça tek bağlamada işlenip çubuktan kesiliyor. Kesilen arka yüz kesme katerinin bıraktığı gibi kalır, kenar pahı elle alınır.');else if(g2<3)pre.push(NOHOLD+` (${tr(g2)} mm).`);else if(g2<8)warn.push(`İkinci bağlamada ${tr(g2)} mm tutuluyor. Yumuşak ayağı Ø${tr(D2)} ölçüsüne borla, düşük paso ile başla.`);
 if(!solo&&!H.sh&&!H.face)warn.push(`İkinci bağlamada Ø${tr(D2)} yüzeyinden ${tr(g2)} mm tut. Yumuşak ayağa kademe aç, bu yüzeyin arka omzunu kademeye daya; ince kısım ayna deliğinin içinde kalır.`);
 if(!solo&&H.sh)warn.push(`İkinci bağlamada Ø${tr(D2)} yüzeyi ${tr(g2)} mm boyunca tut, omuzu ayak alnına daya. Pens ya da borlanmış yumuşak ayak kullan.`);
 for(const[S,E,k]of solo?[[S1,E1,1]]:[[S1,E1,1],[S2,E2,2]]){let w=null;for(const q of S)if(q.a<E-1e-6){const d=Math.min(q.d1,q.d2),l=Math.min(q.b,E)-0;if(l>d*4&&l-q.a>d&&(!w||l/d>w.l/w.d))w={d,l}}if(w)warn.push(`${k}. bağlamada Ø${tr(w.d)} kısım yüzden ${tr(w.l,1)} mm içeri uzanıyor (çapının ${tr(w.l/w.d,1)} katı). Titreşim ve koniklik olabilir; ${String(p.tail||'').includes(k)?'Punta açık.':'Bağlama bölümünden puntayı açabilirsin.'}`)}
 {const dm=Math.min(...A.flatMap(q=>[q.d1,q.d2])),v=Math.PI*dm*Math.min(+mc.g50,+mc.smax)/1000;if(v<M.vf*.5)warn.push(`Ø${tr(dm)} üzerinde G50 sınırı kesme hızını ${Math.round(v)} m/dk’ya düşürüyor. Aynan izin veriyorsa G50 sınırını yükselt.`)}
 if(I.some(q=>q.r))warn.push('İç köşe radyüsleri bu sürümde yazılmıyor.');
 if(p.threads)warn.push('Torna programına alınmayanlar: '+p.threads);
 // iç
 const through=I.length>0&&I.every(s=>s.d1>0&&s.d2>0);let dmin=0;
 const innerSide=(S,op)=>{if(!S.length)return null;const seg=[],igs=[];let run=1e9;const ig=(s,run)=>{if(!eq(s.d1,s.d2)){const i=S.indexOf(s),f=s.d1<s.d2?S[i+1]:S[i-1];if(f&&eq(f.d1,f.d2)&&eq(f.d1,Math.max(s.d1,s.d2)))(igs.cone??=[]).push({...s,flatA:f.a});else warn.push('Dibinde düz yüzey olmayan konik iç kanal yazılmıyor, düz bırakıldı.')}else igs.push({a:s.a,b:s.b,d:s.d1,run,src:s.src})};
  if(through){dmin=Math.min(...S.flatMap(s=>[s.d1,s.d2]));let z=S.filter(s=>eq(s.d1,dmin)&&eq(s.d2,dmin));if(!z.length)z=S.filter(s=>eq(s.d1,dmin)||eq(s.d2,dmin));const zl=z[z.length-1],zf=z[0],stop=solo&&op===1?L:op===1?(eq(zl.d2,dmin)?zl.b:zl.a):(eq(zf.d1,dmin)?zf.a:zf.b);for(const s of S){if(s.a>=stop-1e-6)break;const hi=Math.max(s.d1,s.d2);if(hi>run+1e-6)ig(s,run);seg.push({...s,d1:Math.min(run,s.d1),d2:Math.min(run,s.d2)});run=Math.min(run,s.d1,s.d2)}
   return{seg,igs,stop,min:dmin,through:true}}
  for(const s of S){if(!(s.d1>0&&s.d2>0))break;const hi=Math.max(s.d1,s.d2);if(hi>run+1e-6)ig(s,run);seg.push({...s,d1:Math.min(run,s.d1),d2:Math.min(run,s.d2)});run=Math.min(run,s.d1,s.d2)}
  return seg.length?{seg,igs,stop:seg[seg.length-1].b,min:run,through:false}:null};
 const in1=innerSide(I1,1),in2=solo?null:innerSide(I2,2);
 const T={};const want=(key,kind,spec,ok,best,why)=>{const t=pick(TL,kind,ok,best);const n=need.find(q=>q.key===key);if(!n)need.push({key,kind,spec,why,tool:t});if(t)T[key]=t;return t};
 const no=(a,b)=>a.no-b.no,big=k=>(a,b)=>b[k]-a[k];
 want('odr','odr',{R:.8,th:5,holder:'PCLNR 2525M12',insert:'CNMG 120408'},()=>true,no,'Alın ve dış çap kaba');
 // dış taraf: boşaltma mı kanal mı
 const sides=[outerSide(S1,E1),outerSide(S2,solo?0:E2)];let ang=0;
 for(const[k,o]of sides.entries())for(const r of o.gr){const s=r.segs[0],lst=r.segs[r.segs.length-1],an=Math.atan2((s.d1-s.d2)/2,s.b-s.a)*180/Math.PI,dep=(r.run-Math.min(...r.segs.flatMap(q=>[q.d1,q.d2])))/2,E=k?E2:E1,S=k?S2:S1,nx=S.find(q=>eq(q.a,lst.b));
  r.dep=dep;r.a=s.a;r.b=lst.b;r.relief=s.d1>s.d2+.01&&Math.abs(s.d1-r.run)<.02&&an<=47&&r.segs.slice(1).every(q=>eq(q.d1,q.d2)&&Math.abs(q.d1-s.d2)<.31)&&dep<=(solo?25:4)&&(nx?nx.d1>=r.run-1e-6:eq(lst.b,E));if(r.relief)ang=Math.max(ang,an)}
 want('odf','odf',ang?{R:.4,th:52,holder:'MVJNR 2525M16',insert:'VNMG 160404'}:{R:.4,th:27,holder:'PDJNR 2525M15',insert:'DNMG 150604'},t=>!ang||t.th>=ang+2,no,ang?'Dış finiş, boşaltma dahil':'Alın ve dış finiş');
 const fl=sides.flatMap(o=>o.gr).filter(r=>!r.relief).flatMap(r=>{const v=[];for(const s of r.segs){if(!eq(s.d1,s.d2)){const i=r.segs.indexOf(s),f=s.d1>s.d2?r.segs[i+1]:r.segs[i-1];if(f&&eq(f.d1,f.d2)&&Math.abs(f.d1-Math.min(s.d1,s.d2))<.31)(r.cone??=[]).push({...s,lo:f.d1,run:r.run,flat:f});else warn.push(`Dibinde düz yüzey olmayan konik kanal (Ø${tr(s.d1)}–${tr(s.d2)}) yazılmıyor.`);continue}if(r.run-s.d1>.01){s.run=r.run;v.push(s)}}r.flat=v;return v});
 if(fl.length){const w=Math.min(...fl.map(s=>s.b-s.a)),dp=Math.max(...fl.map(s=>(s.run-s.d1)/2)),sw=[3,2.5,2,1.5,1].find(q=>q<=w+1e-6)||w;want('gr','groove',{w:sw,tmax:Math.ceil(dp+1),holder:`${tr(sw)} mm dış kanal kateri 2525`,insert:`${tr(sw)} mm kanal ucu`},t=>t.w<=w+1e-6&&t.tmax>=dp,big('w'),`En dar kanal ${tr(w)} mm, en derin ${tr(dp)} mm`)}
 let Dd=0;const drillFor=(i,dep,key)=>{const cand=t=>(t.D<=i.min-.8||eq(t.D,i.min))&&t.len>=dep;const sD=[60,50,45,40,36,32,30,28,26,25,24,22,20,18,16,14,12,10,8,6,5,4,3].find(d=>d<=i.min-1)||i.min;return want(key,'drill',{D:sD,len:Math.ceil(dep),holder:`Ø${tr(sD)} ${sD>=14?'U-matkap':'karbür matkap'}`,insert:`en az ${Math.ceil(dep)} mm boy`},cand,big('D'),`Ø${tr(i.min)} deliğe ön delme, ${tr(dep)} mm derin`)};
 const boreFor=(i,D,key)=>{const dep=i.stop+1.3,ok=t=>t.dmin<=D-.2&&t.reach>=dep;const bd=[25,20,16,12,10,8].find(q=>q*1.25<=D)||6;return want(key,'bore',{D:bd,dmin:Math.ceil(bd*1.25),reach:Math.ceil(dep),R:.4,th:5,holder:`Ø${bd} delik kateri SCLCR`,insert:'CCMT, R0,4'},ok,big('D'),`Ø${tr(Math.max(...i.seg.map(s=>s.d1),i.min))} iç çap, ${tr(i.stop)} mm derin`)};
 if(in1){const dep=in1.through?L+alb+2.75:in1.stop+.25;T.d1=drillFor(in1,dep,'d1');}
 if(in2&&!in2.through)T.d2=drillFor(in2,in2.stop+.25,'d2');
 Dd=in1&&in1.through&&T.d1?T.d1.D:0;
 const D1=T.d1?T.d1.D:in1?need.find(n=>n.key==='d1').spec.D:0,D22=in2?(in2.through?D1:T.d2?T.d2.D:need.find(n=>n.key==='d2').spec.D):0;
 const nb1=in1&&!(in1.seg.every(s=>eq(s.d1,D1)&&eq(s.d2,D1))&&c===0),nb2=in2&&(in2.seg.length>0||c>0);
 if(nb1)boreFor(in1,D1,'b1');if(nb2)boreFor(in2,D22,'b2');
 {const g=[...(in1?.igs||[]),...(in2?.igs||[])];if(g.length){const w=Math.min(...g.map(q=>q.b-q.a)),dp=Math.max(...g.map(q=>(q.d-q.run)/2)),rn=Math.min(...g.map(q=>q.run)),re=Math.max(...g.map(q=>q.b))+1,sw=[3,2.5,2,1.5,1].find(q=>q<=w+1e-6)||w;want('ig','igr',{w:sw,tmax:Math.ceil(dp+.5),dmin:Math.floor(rn),reach:Math.ceil(re),holder:`İç kanal kateri, en küçük delik Ø${Math.floor(rn)}`,insert:`${tr(sw)} mm iç kanal ucu`},t=>t.w<=w+1e-6&&t.tmax>=dp&&t.dmin<=rn&&t.reach>=re,big('w'),`En dar iç kanal ${tr(w)} mm, ${tr(dp)} mm derin`)}}
 // dişler: hangi bağlamada, yerel eksende nerede
 const TH=[[],[]];for(const t of p.thr||[]){const inn=t.s==='inner',m=(+t.a+ +t.b)/2,loc=k=>(k?side1==='B':side1==='A')?{a:+t.a,b:+t.b}:{a:L-t.b,b:L-t.a},ok=k=>{const q=loc(k),x=(q.a+q.b)/2;if(inn){const i=k?in2:in1;return!!i&&i.seg.some(s=>x>s.a&&x<s.b)&&!i.igs.some(s=>x>s.a&&x<s.b)}const e=sides[k].env.find(s=>x>s.a&&x<s.b);return!!e&&!e.g};const k=ok(0)?0:ok(1)?1:-1;if(k<0){warn.push(`M${tr(t.d)}x${tr(t.p)} dişe hiçbir bağlamadan ulaşılamıyor, yazılmadı.`);continue}
  const q=loc(k),D=+t.d,Pt=+t.p;if(q.a>.02){const need=Math.max(3,Math.ceil(3*Pt)),SS=inn?(k?I2:I1):(k?S2:S1),rt=inn?D:thr3('outer',D,Pt);if(SS.some(s=>{const a=Math.max(s.a,q.a-need),b=Math.min(s.b,q.a);if(b-a<.01)return false;const f=x=>s.d1+(s.d2-s.d1)*(x-s.a)/(s.b-s.a);return inn?Math.min(f(a),f(b))<rt-.02:Math.max(f(a),f(b))>rt+.02}))pre.push(`M${tr(D)}x${tr(Pt)} dişi yüzden ${tr(q.a)} mm içeride başlıyor ve önünde ${need} mm giriş boşluğu yok; takım aradaki yüzeyi de keser. Dişi yüzden başlat ya da önüne boşaltma kanalı ekle.`)}TH[k].push({...q,inn,d:D,p:Pt});const R=inn?(k?in2:in1).seg:sides[k].env,nx=R.find(s=>s.a>=q.b-1e-6),raw=(inn?(k?I2:I1):(k?S2:S1)).find(s=>eq(s.a,q.b)),rel=raw&&(inn?raw.d1>D:raw.d1<D-1.2*Pt);TH[k][TH[k].length-1].rel=!!rel;const nw=raw&&(inn?raw.d1<thr3('inner',D,Pt)-.1:raw.d1>D);if(nw)warn.push(`M${tr(D)}x${tr(Pt)} dişi omuza dayanıyor. Diş kateri omuza çarpabilir; en az ${tr(1.5*Pt)} mm boşluk kanalı ya da daha kısa diş gerekir.`);
  if(inn)want('ti'+Pt+'_'+Math.floor(D),'thri',{pmax:Math.ceil(Pt*2)/2,dmin:Math.floor(thr3('inner',D,Pt)),reach:Math.ceil(q.b+2),holder:'İç diş kateri SIR',insert:`60°, ${tr(Pt)} mm adım`},t=>t.pmax>=Pt&&t.dmin<=thr3('inner',D,Pt)&&t.reach>=q.b+1,big('dmin'),`M${tr(D)}x${tr(Pt)} iç diş`);else want('te','thr',{pmax:Math.ceil(Pt*2)/2,holder:'Dış diş kateri SER 2525M16',insert:`16ER 60°, ${tr(Pt)} mm adım`},t=>t.pmax>=Pt,no,`M${tr(D)}x${tr(Pt)} dış diş`);TH[k][TH[k].length-1].key=inn?'ti'+Pt+'_'+Math.floor(D):'te'}
 // punta: uç yeterliyse baştan, değilse uç en son puntasız işlenir
 const TC=[null,null];for(const k of[0,1]){if(!String(p.tail||'').includes(k+1))continue;const o=sides[k],e0=o.env[0],i=k?in2:in1;if(i){warn.push(`${k+1}. bağlamada alında delik var, punta yazılmadı.`);continue}const flat=e0.d1-1.4*(e0.r||0),ct=CENT.filter(q=>q[1]<=flat*.86).pop();if(!ct){warn.push(`${k+1}. bağlamada uç Ø${tr(e0.d1)}; en küçük punta deliği bile sığmıyor, punta yazılmadı.`);continue}
  const c0=[...CENT].filter(q=>q[1]<=flat*.6&&q[0]<=3.15).pop()||ct,nd=c0[1]+4+2*c;let zt=-1;for(const s of o.env)if(eq(s.d1,s.d2)&&s.d1-1.4*(s.a<1e-6?s.r:0)>=nd){zt=s.a;break}if(zt<0||zt>L*.5){warn.push(`${k+1}. bağlamada puntaya uygun çap yok, punta yazılmadı.`);continue}
  if(o.gr.some(q=>q.segs[0].a<zt)||TH[k].some(h=>!h.inn&&h.a<zt)){warn.push(`${k+1}. bağlamada puntaya uygun çaptan önce kanal ya da diş var, punta yazılmadı.`);continue}
  TC[k]={d1:c0[0],d2:c0[1],zt,D:+mc.tcD||20};want('cd'+c0[0],'center',{D1:c0[0],D:c0[2],holder:`Punta matkabı A${tr(c0[0])}x${tr(c0[2])}`,insert:'DIN 333 A, 60°'},t=>eq(t.D1,c0[0]),no,`${k+1}. bağlamada punta deliği`);
  warn.push(`${k+1}. bağlamada alına A${tr(c0[0])} punta deliği açılıyor ve parçada kalıyor. Resim izin vermiyorsa puntayı kapat.`)}
 if(bar){const need_=(sd-(in1?.through?Math.max(0,D1-1):0))/2+1;want('po','part',{w:3,tmax:Math.ceil(need_),holder:`Kesme kateri, ${Math.ceil(need_)} mm derinlik`,insert:'3 mm kesme ucu'},t=>t.tmax>=need_,(a,b)=>a.w-b.w,`Ø${tr(sd)} çubuğu kesme`);want('st','stop',{holder:'Çubuk dayaması',insert:'Taret istasyonu'},()=>true,no,'Çubuğu boya getirme')}
 // aynı takımla karşılanan tekrarları birleştir
 const nn=[];for(const n of need){const q=nn.find(m=>m.kind===n.kind&&(m.tool?m.tool===n.tool:!n.tool&&JSON.stringify(m.spec)===JSON.stringify(n.spec)));if(q)q.why+='; '+n.why;else nn.push({...n})}
 const errors=[...pre];if(nn.some(n=>!n.tool))return{errors,need:nn,warn:[...new Set(warn)],missing:true,full,hd:D2,hg:g2};
 for(const[a,b]of[['d1','b1']])if(T[a]&&T[b]&&T[b].dmin>T[a].D)errors.push('Delik kateri ön deliğe sığmıyor.');
 const cap=Math.round(Math.min(+mc.g50,+mc.smax)),tn=t=>'T'+String(t.no).padStart(2,'0')+String(t.no).padStart(2,'0');
 const asc=s=>s.replace(/[çÇğĞıİöÖşŞüÜØ×–’,]/g,q=>({'ç':'C','Ç':'C','ğ':'G','Ğ':'G','ı':'I','İ':'I','ö':'O','Ö':'O','ş':'S','Ş':'S','ü':'U','Ü':'U','Ø':'D','×':'X','–':'-','’':'',',':'.'}[q])).toUpperCase().replace(/[^A-Z0-9 .,\-+\/=]/g,'');
 const start=(t,txt,v,rp)=>[`(T${String(t.no).padStart(2,'0')} ${asc(txt+' '+(t.insert||t.name||''))})`,tn(t),'G54',...(rp?[`G97 S${rp} M03`]:[`G50 S${cap}`,`G96 S${v} M03`])];
 const home=(l,b)=>{const e=['G28 U0.','G28 W0.'];return!l&&b?.some(q=>/PUNTA (ILERI|GERI)/.test(q))?[]:l?[...e,'M05',l===2?'M99':'M30']:[...e,'M01']};
 const mc_=(v,t,o)=>[(/^M\d{1,3}$/.test(String(v||'').trim().toUpperCase())?String(v).trim().toUpperCase():'M00')+` (${t}${/^M\d{1,3}$/.test(String(v||'').trim().toUpperCase())?'':o})`];
 function op(k){const S=k===1?S1:S2,E=k===1?E1:E2,o=sides[k-1],inn=k===1?in1:in2,D0=k===2&&Dd?Dd:0,N=[],blocks=[];
  const faceEnd=t=>D0?Math.max(-2*t.R,D0-4):-2*t.R;
  const over=k===1&&full?1.5:k===1?0:0,shoulder=k===2&&full&&!whole;
  const ex=shoulder,tc=TC[k-1],tipOf=e=>{const m=e.find(s=>eq(s.a,tc.zt));return tc.zt>1e-6?[{a:0,b:tc.zt,d1:m.d1,d2:m.d1,r:0},...e.filter(s=>s.a>=tc.zt-1e-6).map(s=>eq(s.a,tc.zt)?{...s,r:0}:s)].reduce((A,s)=>{const l=A[A.length-1];if(l&&eq(l.d1,l.d2)&&eq(l.d2,s.d1)&&eq(s.d1,s.d2)&&!s.g&&!l.g)l.b=s.b;else A.push({...s});return A},[]):e},env=tc?tipOf(o.env):o.env,env0=o.env;
  const rcl=tc?2*(Math.min(tc.D/2,tc.d2/2+.57735*27)+.5):0,low=tc&&env[0].d1<rcl&&rcl<sd-1;
  if(k===1&&bar)blocks.push([`(T${String(T.st.no).padStart(2,'0')} CUBUK DAYAMASI)`,tn(T.st),'G54','M05','G00 Z20.','G00 X0.',`G00 ${Z(al)}`,...mc_(mc.mOpen,'AYNA AC',', CUBUGU DAYAMAYA GETIR, SIK'),...(/^M\d/i.test(mc.mOpen||'')&&!/^M\d/i.test(mc.mClose||'')?['M00 (CUBUGU DAYAMAYA GETIR, AYNAYI SIK)']:[]),...(/^M\d/i.test(mc.mClose||'')?['G04 X1.5',...mc_(mc.mClose,'AYNA KAPA',''),'G04 X1.5']:[]),'G00 Z20.']);
  // kaba
  const g71=(b,env,x0,ap,F,N,ov)=>{b.push(`G71 U${f3(ap)} R0.5`,`G71 P${N} Q${N+10} U0.4 W0.1 F${f3(F)}`);const p0=[];let x=env[0].d1,zz=0;p0.push(`N${N} G00 ${X(x)}`);env.forEach((s,i)=>{if(!eq(s.d1,x)){p0.push(`G01 ${X(s.d1)}`);x=s.d1}const last=i===env.length-1;const zb=-(s.b+(last?ov:0));const nx=env[i+1];if(eq(s.d1,s.d2)&&nx&&eq(nx.d1,s.d2)&&eq(nx.d1,nx.d2))return;const ch=nx&&nx.d1>s.d2+1e-6&&nx.r>1&&nx.r<s.b-s.a&&nx.d1-s.d2>=2*nx.r?nx.r:0;if(last&&ov&&!eq(s.d1,s.d2)){p0.push(`G01 ${X(s.d2)} ${Z(-s.b)}`,`G01 ${Z(zb)}`)}else p0.push(`G01 ${eq(s.d2,x)?'':X(s.d2)+' '}${Z(zb+ch)}`);x=s.d2;if(ch){p0.push(`G01 ${X(x+2*ch)} ${Z(zb)}`);x+=2*ch}zz=zb});b.push(...p0,`N${N+10} G01 ${X(x0)}`)};
  const go=(x)=>tc?[`G00 Z5. M08`,`G00 ${X(x)}`]:[`G00 ${X(x)} Z5. M08`];
  // punta açıkken kontur bir çapın altına inen kısmı kırp
  const clip=(E,x0)=>{const R=[];for(const s of E){if(s.d1>=x0-1e-6)break;if(s.d2>x0){R.push({...s,b:s.a+(s.b-s.a)*(x0-s.d1)/(s.d2-s.d1),d2:x0});break}R.push(s)}return R};
  {const t=T.odr,b=start(t,'DIS KABA',M.vr);b.push(`G00 ${X(sd+4)} Z5. M08`);const zf=tc?0:.2,n=Math.max(1,Math.ceil((al-zf)/Math.min(1.5,M.ap)));if(al>zf+.01)for(let i=1;i<=n;i++){const z=al-(al-zf)*i/n;b.push(`G00 ${Z(z)}`,`G01 ${X(faceEnd(t))} F${f3(tc&&i===n?M.ff:M.fr)}`,`G00 ${Z(z+2)}`,`G00 ${X(sd+4)}`)}
   if(tc){b.push('G00 Z5. M09');blocks.push(b);const u=T['cd'+tc.d1],rp=Math.round(Math.min(1000*M.vd*.35/Math.PI/tc.d1,+mc.smax)/10)*10,dep=tc.d1*1.27+(tc.d2-tc.d1)/2/.57735;blocks.push([...start(u,'PUNTA MATKABI',0,rp),'G00 X0. Z5. M08',`G01 ${Z(-dep)} F${f3(M.fd*.4)}`,'G04 X0.3','G00 Z5. M09','M05','G28 U0.','G28 W0.',...mc_(mc.mTailF,'PUNTA ILERI',', ELLE DAYA')]);
    const r=start(t,'DIS KABA',M.vr);r.push(...go(sd+2),'G00 Z2.');g71(r,low?env.map(s=>({...s,d1:Math.max(s.d1,rcl),d2:Math.max(s.d2,rcl)})):env,sd+2,M.ap,M.fr,100,over);r.push('G00 Z5. M09');blocks.push(r)}
   else{b.push(`G00 ${X(sd+2)} Z2.`);g71(b,env,sd+2,M.ap,M.fr,100,over);b.push('G00 Z5. M09');blocks.push(b)}}
  // kör delikte kater sapının karşı yüze değmeden inebileceği en küçük alın çapı
  const blindX=(k,inn)=>{const t=k===1?T.b1:T.b2;if(!t||!t.dmin||!inn||inn.through)return 0;const e=inn.seg[inn.seg.length-1].d2,x=2*t.dmin-e+1.6;return x>0?Math.min(x,(k===1?D1:D22)-1):0};
  // delme
  if(k===1&&T.d1||k===2&&T.d2){const t=k===1?T.d1:T.d2,dep=inn.through?L+alb+(bar?1:2.5):inn.stop-(blindX(k,inn)||!(k===1?T.b1:T.b2)?0:.2),rp=Math.round(Math.min(1000*M.vd/Math.PI/t.D,+mc.smax)/10)*10;const b=start(t,'MATKAP',0,rp);b.push('G00 X0. Z5. M08',`G01 ${Z(-dep)} F${f3(M.fd*(t.D<12?.7:1))}`,'G00 Z5. M09');blocks.push(b)}
  // delik işleme
  const tb=k===1?T.b1:T.b2;if(tb&&inn){const DD=k===1?D1:D22,safe=(x,d)=>Math.max(x,2*(tb.dmin||0)-d+.2),sx=safe(DD-1,DD),seg=inn.seg,thr=inn.through,xe=blindX(k,inn),b=start(tb,'DELIK KATERI',M.vb);b.push(`G00 ${X(sx)} Z5. M08`,'G00 Z2.');
   const ov=k===1&&thr?(eq(inn.stop,L)?(solo?.8:.5):1):0,segR=seg.filter(s=>Math.max(s.d1,s.d2)>DD+.41);
   if(segR.length){const r=[];let x=seg[0].d1;r.push(`N200 G00 ${X(x)}`);segR.forEach((s,i)=>{if(!eq(s.d1,x)){r.push(`G01 ${X(s.d1)}`)}const l=s===seg[seg.length-1];if(l&&ov&&!eq(s.d1,s.d2))r.push(`G01 ${X(s.d2)} ${Z(-s.b)}`,`G01 ${Z(-(s.b+ov))}`);else r.push(`G01 ${eq(s.d2,s.d1)?'':X(s.d2)+' '}${Z(-(s.b+(l?ov:0)))}`);x=s.d2});b.push(`G71 U${f3(Math.min(1.5,M.ap))} R0.5`,`G71 P200 Q210 U-0.4 W0.1 F${f3(M.fb)}`,...r,`N210 G01 ${X(sx)}`)}
   b.push(`S${Math.round(M.vb*1.12/5)*5}`);
   const q=[];if(!seg.length){const d=inn.min;q.push(`G41 G00 ${X(d+2*c+2)} Z1.`,`G01 ${X(d-1)} ${Z(-c-.5)} F${f3(M.ff*.85)}`)}
   else{const s0=seg[0];if(!eq(s0.d1,s0.d2)){const sl=(s0.d2-s0.d1)/(s0.b-s0.a);q.push(`G41 G00 ${X(s0.d1-sl)} Z1.`)}else if(c)q.push(`G41 G00 ${X(s0.d1+2*c+2)} Z1.`,`G01 ${X(s0.d1)} ${Z(-c)} F${f3(M.ff*.85)}`);else q.push(`G41 G00 ${X(s0.d1)} Z1.`);
    seg.forEach((s,i)=>{const last=i===seg.length-1,nx=seg[i+1],pv=seg[i-1];if(pv&&pv.d2>s.d1+1e-6){if(c&&eq(s.d1,s.d2)&&s.b-s.a>2*c)q.push(`G01 ${X(s.d1+2*c)}`,`G01 ${X(s.d1)} ${Z(-(s.a+c))}`);else q.push(`G01 ${X(s.d1)}`)}
     if(nx&&eq(nx.d1,s.d2)&&eq(s.d1,s.d2)&&eq(nx.d1,nx.d2))return;const ff_=i===0&&!q.some(l=>/F/.test(l))?' F'+f3(M.ff*.85):'',e_=last?ov+(ov>=1?.2:0):0;if(e_&&!eq(s.d1,s.d2))q.push(`G01 ${X(s.d2)} ${Z(-s.b)}${ff_}`,`G01 ${Z(-(s.b+e_))}`);else q.push(`G01 ${eq(s.d1,s.d2)?'':X(s.d2)+' '}${Z(-(s.b+e_))}${ff_}`)});
    if(k===2&&thr&&seg[seg.length-1].d2>inn.min+.01){q.push(`G01 ${X(inn.min+2*c)}`);q.push(`G01 ${X(Math.max(inn.min-1,safe(0,Math.min(inn.min,DD))))} ${Z(-(inn.stop+c+.5))}`)}
    else{const ls=seg[seg.length-1];if(k===2&&thr&&!eq(ls.d1,ls.d2))q.push(`G01 ${Z(-(ls.b+.7))}`);if(xe)warn.push(`Kör deliğin dibinde ortadaki Ø${tr(xe,1)} bölge matkabın bıraktığı biçimde kalır; T${tb.no} sapı deliğin karşı yüzüne değmesin diye merkeze kadar inmiyor.`);q.push(`G01 ${X(thr?safe(sx-1,DD):xe)}`)}}
   const lz=q.slice().reverse().map(l=>l.match(/Z(-?[\d.]+)/)).find(Boolean);
   b.push(...q,`G40 G00 ${X(thr?safe(sx-2,DD):xe?Math.max(xe-1,safe(0,Math.min(inn.seg[inn.seg.length-1].d2,1e9))):-1)} ${Z(+lz[1]+.6)}`,'G00 Z5. M09');blocks.push(b)}
  // dış finiş
  const contour=(b,t,env,E,over,ex,xo)=>{const e0=env[0];
   const V=[],pt=(x,z,r=0)=>{const l=V[V.length-1];if(l&&eq(l.x,x)&&eq(l.z,z)){l.r=Math.max(l.r,r);return}V.push({x,z,r})};let x=e0.d1;pt(x,0,e0.r);
   env.forEach((s,i)=>{if(s.g&&s.g.relief){const g=s.g;if(s.a>g.a+1e-6)return;pt(g.run,g.a,s.r);g.segs.forEach((h,j)=>{const nx=g.segs[j+1],d=nx?nx.d1:h.d2;pt(d,h.b,nx?nx.r:0);x=d});if(over&&eq(g.b,E))pt(x,E+1.2);return}
    if(s.d1>x+1e-6){pt(x,s.a,s.r);if(c&&eq(s.d1,s.d2)&&s.b-s.a>2*c&&s.d1-x>2*c){pt(s.d1-2*c,s.a);pt(s.d1,s.a+c)}else pt(s.d1,s.a)}else if(i)pt(s.d1,s.a,s.r);
    pt(s.d2,s.b);if(i===env.length-1&&over)pt(s.d2,s.b+1.2);x=s.d2});
   let zl=E+(over?1.2:0);if(ex){V[V.length-1].r=S.find(q=>eq(q.a,E))?.r||0;if(eq(x,mx)){const l=env[env.length-1],k=Math.abs(l.d2-l.d1)>1e-6?(l.b-l.a)/Math.abs(l.d2-l.d1):0,dx=Math.min(1,k>1e-6?.8/k:1);pt(mx+dx,E+k*dx);zl=E+k*dx}else{pt(mx-2*c,E);pt(mx+.2+(c?0:.8),c?E+c+.1:E);zl=E+c}}else pt(xo||mx+3,zl);
   // düz devam eden noktaları at, radyüsleri yaya çevir
   const W=V.filter((v,i)=>{const p=V[i-1],n=V[i+1];return!p||!n||v.r||Math.abs((v.x-p.x)/2*(n.z-v.z)-(n.x-v.x)/2*(v.z-p.z))>1e-7});
   const seg=[],q=[];let F=` F${f3(M.ff)}`;const g1=(x0,z0,x1,z1)=>{if(eq(x0,x1)&&eq(z0,z1))return;q.push(`G01${eq(x0,x1)?'':' '+X(x1)}${eq(z0,z1)?'':' '+Z(-z1)}${F}`);F=''};
   const fil=(p,v,n)=>{const ux=(v.x-p.x)/2,uz=v.z-p.z,lu=Math.hypot(ux,uz),wx=(n.x-v.x)/2,wz=n.z-v.z,lw=Math.hypot(wx,wz);if(lu<1e-6||lw<1e-6)return null;const cr=(ux*wz-uz*wx)/(lu*lw),co=(ux*wx+uz*wz)/(lu*lw),ph=Math.atan2(Math.abs(cr),co),convex=cr>0,k=v.r*Math.tan(ph/2);if(ph<.01)return null;
    if(!convex&&v.r<t.R-1e-6){warn.push(`R${tr(v.r)} dip radyüsü için R${tr(v.r)} uç gerekir. Seçili R${tr(t.R)} uç orada R${tr(t.R)} bırakır.`);return null}
    if(k>lu*1.0001||k>lw*1.0001){warn.push(`R${tr(v.r)} köşesi komşu kademeye sığmıyor, keskin bırakıldı.`);return null}
    return{a:{x:v.x-2*k*ux/lu,z:v.z-k*uz/lu},b:{x:v.x+2*k*wx/lw,z:v.z+k*wz/lw},g:convex?3:2,r:v.r}};
   let v0=W[0],cur;if(v0.r){const f=fil({x:v0.x-20,z:0},v0,W[1]);if(f){const xs=Math.max(-1,f.a.x-2);q.push(`G42 G00 ${X(xs)} Z1.`,`G01 Z0.${F}`);F='';g1(xs,0,f.a.x,0);q.push(`G03 ${X(f.b.x)} ${Z(-f.b.z)} R${f3(f.r)}`);cur=f.b}}
   if(!cur){if(!eq(e0.d1,e0.d2)){const sl=(e0.d2-e0.d1)/(e0.b-e0.a);q.push(`G42 G00 ${X(Math.max(-1,e0.d1-sl))} Z1.`);cur={x:v0.x,z:0}}else if(c){q.push(`G42 G00 ${X(e0.d1-2*c-2)} Z1.`);g1(e0.d1-2*c-2,-1,e0.d1,c);cur={x:e0.d1,z:c}}else{q.push(`G42 G00 ${X(e0.d1)} Z1.`);cur={x:e0.d1,z:0}}}
   for(let i=1;i<W.length;i++){const v=W[i],f=v.r&&W[i+1]?fil(W[i-1],v,W[i+1]):null;if(f){g1(cur.x,cur.z,f.a.x,f.a.z);q.push(`G0${f.g} ${X(f.b.x)} ${Z(-f.b.z)} R${f3(f.r)}`);cur=f.b}else{g1(cur.x,cur.z,v.x,v.z);cur=v}}
   b.push(...q,`G40 G00 ${X(xo?xo+2:sd+4)} ${Z(-zl+1)}`)};
  {const t=T.odf,b=start(t,'DIS FINIS',M.vf),e0=env[0];
   if(tc){b.push(...go(sd+4));if(low){b.push(`G00 ${X(rcl+1)}`,'G00 Z2.');const q=clip(env,rcl);g71(b,q,rcl+1,Math.min(1,M.ap),M.ff*1.3,300,0)}b.push(`G00 ${X(sd+4)}`,'G00 Z2.')}
   else{const bd=inn?(inn.seg[0]?inn.seg[0].d1:inn.min):0;b.push(`G00 ${X(e0.d1+4)} Z5. M08`,'G00 Z0.',`G01 ${X(bd?Math.max(-2*t.R,bd-2):-2*t.R)} F${f3(M.ff)}`,'G00 Z2.')}
   // boşaltma ve konik boyun derinse önce kademeli boşalt
   for(const g of o.gr.filter(g=>g.relief&&g.dep>.6)){const h=g.segs[0],hd=g.segs[1]?g.segs[1].d1:h.d2,n=Math.ceil((g.dep-.25)/.6);b.push('(BOYUN BOSALTMA)');for(let i=1;i<=n;i++){const of=.5+(2*g.dep-.5)*(1-i/n),zs=h.a+of/(h.d1-h.d2)*(h.b-h.a);b.push(`G00 ${X(g.run+2)}`,`G00 ${Z(-zs+1)}`,`G00 ${Z(-zs)}`,`G01 ${X(g.run+.4)} F${f3(M.ff)}`,`G01 ${X(hd+of)} ${Z(-h.b+(g.b>h.b?0:.2))}`);if(g.b>h.b)b.push(`G01 ${Z(-g.b+.2)}`);b.push(`G01 ${X(g.run+2)}`)}b.push(`G00 ${X(Math.max(e0.d1,g.run)+4)}`,'G00 Z2.')}
   contour(b,t,env,E,over,ex,0);b.push('G00 Z5. M09');blocks.push(b)}
  // kanallar
  const gs=o.gr.filter(r=>!r.relief).flatMap(r=>r.flat||[]);if(gs.length&&T.gr){const t=T.gr,b=start(t,'DIS KANAL',M.vg),xs=Math.max(...gs.map(s=>s.run))+4;b.push(...go(xs));
   for(const s of gs){const l=-s.b,r=-s.a-t.w,F=`F${f3(M.fg)}`,sp=Math.max(0,r-l);b.push(`(KANAL ${f3(s.b-s.a)} X D${f3(+s.src.d1)})`);
    if(sp<.02)b.push(`G00 ${Z(l)}`,`G01 ${X(s.d1)} ${F}`,`G00 ${X(xs)}`);
    else{const in_=Math.min(.1,sp/3),n=Math.max(0,Math.ceil((sp-2*in_)/(t.w*.8)));for(let i=0;i<=n;i++)b.push(`G00 ${Z(n?l+in_+(sp-2*in_)*i/n:l+sp/2)}`,`G01 ${X(s.d1+.3)} ${F}`,`G00 ${X(xs)}`);b.push(`G00 ${Z(l)}`,`G01 ${X(s.d1)} ${F}`,`G01 ${Z(r)}`,`G00 ${X(xs)}`)}
    for(const q of o.gr.filter(r=>!r.relief).flatMap(r=>r.cone||[]).filter(q=>q.flat.a===s.a)){const dn=q.d1>q.d2,hi=Math.max(q.d1,q.d2),n=Math.max(1,Math.ceil((hi-q.lo)/2/.6));b.push('(KONIK YAN YUZEY)');for(let i=1;i<=n;i++){const x=hi-(hi-q.lo)*i/n,z=dn?-(q.a+(q.b-q.a)*i/n)-t.w:-(q.b-(q.b-q.a)*i/n),z0=dn?-q.a-t.w:-q.b;b.push(`G00 ${Z(z0)}`,`G01 ${X(hi)} ${F}`,`G01 ${X(x)} ${Z(z)}`,`G00 ${X(xs)}`)}}
    const nx=S.find(q=>eq(q.a,s.b));if(nx&&(nx.d1-s.d1)/2>t.tmax)warn.push(`Ø${tr(s.d1)} kanalın yanındaki omuz, kanal ucunun ${tr(t.tmax)} mm derinliğinden yüksek. Kater gövdesinin çarpmadığını kontrol et.`)}
   b.push('G00 Z5. M09');blocks.push(b)}
  // iç kanallar
  if(inn&&inn.igs.length&&T.ig){const t=T.ig,b=start(t,'IC KANAL',M.vg*.8),lr=Math.min(...inn.igs.map(s=>s.run)),xs=Math.max(lr-2,2*(t.dmin||0)-lr+.2);b.push(`G00 ${X(xs)} Z5. M08`);for(const s of inn.igs){const l=-s.b,r=-s.a-t.w,F=`F${f3(M.fg*.8)}`,sp=Math.max(0,r-l);b.push(`(IC KANAL ${f3(s.b-s.a)} X D${f3(+s.src.d1)})`);if(sp<.02)b.push(`G00 ${Z(l)}`,`G01 ${X(s.d)} ${F}`,`G00 ${X(xs)}`);else{const in_=Math.min(.1,sp/3),n=Math.max(0,Math.ceil((sp-2*in_)/(t.w*.8)));for(let i=0;i<=n;i++)b.push(`G00 ${Z(n?l+in_+(sp-2*in_)*i/n:l+sp/2)}`,`G01 ${X(s.d-.3)} ${F}`,`G00 ${X(xs)}`);b.push(`G00 ${Z(l)}`,`G01 ${X(s.d)} ${F}`,`G01 ${Z(r)}`,`G00 ${X(xs)}`)}for(const q of(inn.igs.cone||[]).filter(q=>q.flatA===s.a)){const dn=q.d1<q.d2,lo=Math.min(q.d1,q.d2),hi=Math.max(q.d1,q.d2),n=Math.max(1,Math.ceil((hi-lo)/2/.6));b.push('(KONIK YAN YUZEY)');for(let i=1;i<=n;i++){const z=dn?-(q.a+(q.b-q.a)*i/n)-t.w:-(q.b-(q.b-q.a)*i/n);b.push(`G00 ${Z(dn?-q.a-t.w:-q.b)}`,`G01 ${X(lo)} ${F}`,`G01 ${X(lo+(hi-lo)*i/n)} ${Z(z)}`,`G00 ${X(xs)}`)}}}b.push('G00 Z5. M09');blocks.push(b)}
  // dişler, iki satırlı G76
  const late=h=>tc&&!h.inn&&(h.d-1.2269*h.p)/2<Math.min(tc.D/2,tc.d2/2+.57735*(Math.max(3,Math.ceil(3*h.p))+5))+.5;const thread=(h,free)=>{const t=T[h.key];if(!t)return;const H=(h.inn?.5413:.6134)*h.p,np=Math.max(5,Math.round(4+h.p*4)),q1=Math.ceil(H/Math.sqrt(np)*1000),rp=Math.round(Math.min(1000*M.vr*(h.inn?.45:.55)/Math.PI/h.d,+mc.g50,4000/h.p)/10)*10,xe=h.inn?h.d:thr3('outer',h.d,h.p),xs=h.inn?thr3('inner',h.d,h.p)-2:h.d+4,zs=Math.max(3,Math.ceil(3*h.p))-h.a,b=start(t,h.inn?'IC DIS':'DIS DIS',0,rp);b.push(...(h.inn?[`G00 ${X(xs)} Z5. M08`]:go(xs)),`G00 ${Z(Math.min(5,zs))}`,`(M${f3(h.d)} X ${f3(h.p)})`,`G76 P02${h.rel?'00':'10'}60 Q50 R0.03`,`G76 ${X(xe)} ${Z(-h.b)} P${Math.round(H*1000)} Q${q1} F${f3(h.p)}`,'G00 Z5. M09');blocks.push(b)};
  for(const h of TH[k-1])if(!late(h))thread(h);
  // punta geri, ucu puntasız bitir
  if(tc){blocks[blocks.length-1].push('M05','G28 U0.','G28 W0.',...mc_(mc.mTailB,'PUNTA GERI',', ELLE CEK'));if(tc.zt>1e-6){const t=T.odf,b=start(t,'UC FINIS',M.vf),i=env0.findIndex(s=>eq(s.a,tc.zt)),m=env0[i],ex_=Math.min((m.b-m.a)*.6,1+m.r),tip=[...env0.slice(0,i),{...m,b:m.a+ex_}],D=m.d1;b.push(`G00 ${X(D+2)} Z5. M08`,'G00 Z2.');g71(b,env0.slice(0,i),D+2,Math.min(1,M.ap),M.ff,400,0);contour(b,t,tip,tc.zt+ex_,0,false,D+3);b.push('G00 Z5. M09');blocks.push(b)}for(const h of TH[k-1])if(late(h))thread(h,true)}
  // çubuktan kesme
  if(k===1&&bar){const t=T.po,b=start(t,'KESME',M.vg*.9);b.push(`G00 ${X(sd+4)} Z5. M08`,`G00 ${Z(-(L+alb+t.w))}`,`G01 ${X(Dd?Math.min(Dd+3,sd-1):Math.min(8,sd*.4))} F${f3(M.fg*1.2)}`,`G01 ${X(Dd?Dd-1:-.6)} F${f3(M.fg*.6)}`,`G00 ${X(sd+4)}`,'G00 Z5. M09');blocks.push(b)}
  const num=(+p.no||1000)+k*10,h=['%',`O${String(num).padStart(4,'0')} (${asc(p.name||'PARCA').slice(0,24)} - ${k}. BAGLAMA)`,`(MALZEME ${M.code} - STOK D${f3(sd)} ${bar&&k===1?'CUBUK':'X '+f3(sl)})`,k===1&&bar?`(AYNA AGZI Z-${f3(L+alb+T.po.w+4)}, CUBUKTAN SERI)`:k===1?`(HAM PARCA, ${f3(grip)} MM TUT${in1&&in1.through?', ARKADA 5 MM BOSLUK':''})`:`(YUMUSAK AYAK D${f3(D2)}, ${f3(g2)} MM TUT, ${H.face?'ALIN':H.sh?'OMUZ':'ARKA OMUZ'} DAYALI)`,`(Z0 = BITMIS ALIN, HAM ALIN Z+${f3(al)})`,'G18 G21 G40 G97 G99',...home().slice(0,2)];
  blocks.forEach((b,i)=>h.push(...b,...home(i===blocks.length-1?(k===1&&bar?2:1):0,b)));h.push('%');return{no:num,code:h.join('\n')}}
 if(pre.length)return{errors,need:nn,warn:[...new Set(warn)]};const n2=(+p.no||1000)+20,ops=[op(1),solo?{no:n2,none:true,code:`%\nO${String(n2).padStart(4,'0')} (IKINCI BAGLAMA YOK)\nM30\n%`}:op(2)];
 const setup=[{z:bar?-(L+alb+T.po.w+4):-(sl-al-grip),r:sd/2,gd:sd,g:grip,raw:true,bar,side:side1,tc:TC[0]},{tc:TC[1],z:jaw2,r:D2/2,gd:D2,g:g2,raw:false,deep:!H.face,sh:!!H.sh,back:!H.sh&&!H.face,side:side1==='A'?'B':'A'}];
 if(!solo&&E2>L-front-.4&&!(H.sh&&E2<=L-front))errors.push('İkinci bağlamada takım aynaya giriyor. Tutma boyunu azalt.');
 const pw=bar?sl+T.po.w:0;if(bar)ops[0].main={no:+p.no||1000,code:['%',`O${String(+p.no||1000).padStart(4,'0')} (${asc(p.name||'PARCA').slice(0,24)} - ANA PROGRAM)`,`(${+p.qty} ADET, PARCA BASI ${f3(pw)} MM CUBUK)`,'G18 G21 G40 G97 G99',`M98 P${String(+p.qty).padStart(4,'0')}${String(ops[0].no).padStart(4,'0')}`,'M30','%'].join('\n')};
 return{full,bar:bar?{len:pw,per:+p.barL>0?Math.max(0,Math.floor((+p.barL-(+p.rest||0))/pw)):0,zb:-(L+alb+T.po.w+24)}:null,solo,alb,sl,ops,need:nn,warn:[...new Set(warn)],errors,setup,al,side1,S2,used:[...new Set(Object.values(T).filter(Boolean))],M}}
const NOHOLD='İkinci bağlamada tutulacak yeterli düz silindirik yüzey yok';
const cut=(q,p)=>!q.errors.length&&(!!q.ops||!!q.missing);
// Bağlamayı kurtaran en kısa ham boy. İlk bağlamada en büyük çapın tamamı da çıkıyorsa ve fark 3 mm’yi geçmiyorsa onu seçer.
function length(p,TL,mc,from){if(p.bar)return null;const L=+p.L,a=Math.ceil(Math.max(L+1,+from||0)),z=Math.max(a+3,Math.ceil(L+2*(+p.grip||10)+12));let f=null;
 for(let sl=a;sl<=z;sl++){if(f&&sl>f.sl+3)break;const q=plan0({...p,sl},TL,mc);if(!cut(q))continue;const u=q.setup?.[1],o={sl,full:!!q.full,g:u?.g??q.hg,d:u?.gd??q.hd};if(o.full)return o;f??=o}
 return f}
// Otomatik seçimde ilk taraf tutmuyorsa öteki taraf denenir. İkisi de olmazsa çözüm hesaplanıp söylenir.
function plan(p,TL,mc){let q=plan0(p,TL,mc);if(cut(q)||p.bar)return q;const bad=q.short||q.errors.some(e=>e.startsWith(NOHOLD));if(!bad)return q;
 if(!p.first||p.first==='auto')for(const first of['A','B']){const r=plan0({...p,first},TL,mc);if(cut(r))return r}
 let first=p.first||'auto',f=length(p,TL,mc,+p.sl+.001);if(!f&&first!=='auto'){first='auto';f=length({...p,first},TL,mc,+p.sl)}
 const why=q.errors[0].replace(/\.$/,'');
 q.warn=q.warn.filter(x=>!x.startsWith('İkinci bağlamada'));
 if(f){const o=first!==(p.first||'auto'),up=f.sl>+p.sl+1e-6;q.errors[0]=`${why}. ${[up?`Ham boyu ${tr(f.sl)} mm yap`:'',o?'önce işlenecek yüzü “Otomatik” seç':''].filter(Boolean).join(' ve ')}${f.g?`; ikinci bağlamada Ø${tr(f.d)} yüzeyinden ${tr(f.g)} mm tutulur`:''}.`.replace(". önce",". Önce");q.fix={sl:up?f.sl:+p.sl,first};return q}
 const b=plan0({...p,bar:'2',bal:+p.bal>0?p.bal:1,qty:1},TL,mc),ok=!b.errors.length&&!b.need.some(n=>!n.tool&&n.kind!=='part'&&n.kind!=='stop');
 q.errors[0]=ok?`${why}. Parçayı “Tek bağlama, çubuktan kesme” ile işle.`:`${why}. Ham boyu uzatmak da yetmiyor; bu parça malafa ya da özel aparat ister.`;q.solo=ok;return q}
// Önerilen ham ölçü: alışılmış pay yetiyorsa o, yetmiyorsa bağlamaya yeten en kısa boy.
function stock(p,TL,mc){const m=Math.max(0,...(p.outer||[]).flatMap(r=>[+r.d1||0,+r.d2||0]));if(!m||!(+p.L>0))return null;const sd=Math.ceil((m+3)/5)*5,sl=Math.ceil(+p.L+5),x={...p,sd,sl,bar:'',mat:MAT[p.mat]?p.mat:'c45',grip:+p.grip>=3?p.grip:10};
 try{if(check(x).length||cut(plan(x,TL,mc)))return{sd,sl};const f=length(x,TL,mc,sl);return f?{sd,sl:f.sl,long:true,g:f.g,d:f.d}:{sd,sl}}catch{return{sd,sl}}}
function simulate(p,pl,TLa,mc){if(!pl?.ops)throw Error(pl?.errors?.[0]||(pl?.missing?'Eksik takım var: '+pl.need.filter(n=>!n.tool).map(n=>KIND[n.kind]).join(', '):'İşlem planı yok'));const TL={};for(const t of TLa)TL[t.no]={...t,type:t.kind.startsWith('od')?'od':t.kind==='part'?'groove':t.kind};const o={rapid:(+mc.rapid||10)*1000,tc:+mc.tc||3,smax:+mc.smax,acc:mc.acc,sup:mc.sup,mok:['mTailF','mTailB','mOpen','mClose'].map(k=>+String(mc[k]||'').replace(/\D/g,'')).filter(Boolean)};
 const P=pl.ops.map(q=>CNC.parse(q.code,TL,o)),a=CNC.raw(+p.sd,pl.al,pl.bar?pl.bar.zb:-(+p.L+pl.alb)),e1=CNC.run(P[0],a,TL,pl.setup[0],mc),b=CNC.flip(e1,+p.L,pl.alb),dead=!!P[0].halt,fin=CNC.run(P[1],b,TL,pl.setup[1],mc,dead),halt=P[0].halt?{op:0,...P[0].halt}:P[1].halt?{op:1,...P[1].halt}:null;
 // ölçü karşılaştırma, ikinci bağlama ekseninde
 const L=+p.L,rows=[];for(const[k,arr]of[['outer',fin.o],['inner',fin.n]]){let a=0;const TG=p[k].length?norm(p[k]):[];for(const[si,s]of p[k].entries()){const nx=p[k][si+1],pv=p[k][si-1],w0=+s.to-a,mxd=q=>Math.max(+q.d1,+q.d2||0),lf=pv&&+s.r>0&&mxd(pv)>+s.d1?Math.min(+s.r,w0*.8):0,rt=nx&&+nx.r>0&&+nx.d1>mxd(s)?Math.min(+nx.r,w0*.8):0,x=k==='outer'&&lf+rt<w0?a+lf+(w0-lf-rt)/2:a+w0/2,z=pl.setup[1].side==='A'?-x:-(L-x),ic=CNC.ix(fin,z),th=(p.thr||[]).find(h=>(h.s==='inner')===(k==='inner')&&x>=+h.a&&x<=+h.b),wd=th?Math.ceil(+th.p*.6/fin.dz):0,d=2*(wd?(k==='outer'?Math.max:Math.min)(...arr.slice(ic-wd,ic+wd+1)):arr[ic]),fr=(x-a)/w0,t=s.d2===''||s.d2==null||+s.d2===+s.d1?+s.d1:+s.d1+(+s.d2-+s.d1)*fr,hi=+s.hi||0,lo=+s.lo||0,has=hi||lo,sl=Math.abs(TG[si].d2-TG[si].d1)/(+s.to-a)*fin.dz,tg=TG[si].d1+(TG[si].d2-TG[si].d1)*fr,w=th?.12:sl+1e-3;if(+s.d1>0)rows.push({k,T:(k==='outer'?fin.co:fin.cn)[ic],thr:th?`M${tr(th.d)}x${tr(th.p)}`:'',d:t,cone:t!==+s.d1,hi,lo,has,len:+s.to-a,m:d,ok:th?Math.abs(d-tg)<=w:has?d<=t+hi+w&&d>=t+lo-w:Math.abs(d-tg)<=.02+w});a=+s.to}}
 return{P,TL,fin,rows,halt}}
g.PLAN={thr3,MAT,STR,mat,mid,KIND,check,plan,stock,simulate,tr,norm};
})(globalThis);
