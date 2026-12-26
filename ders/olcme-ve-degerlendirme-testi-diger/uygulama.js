// Ölçme ve Değerlendirme testi. Veri: sorular.js içindeki VERI (sorular, kartlar).
{
const $=i=>document.getElementById(i), H='ABCDE';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])).replace(/(\d) - (?=\d)/g,'$1\u00a0-\u00a0');
const BOL={b1:'Temel kavramlar',b2:'Korelasyon',b3:'Geçerlik, güvenirlik, kullanışlılık',b4:'Ölçme araçları ve madde analizi'};
const BN=b=>'Bölüm '+b[1];
const S=VERI.sorular, K=VERI.kartlar, Q=Object.fromEntries(S.map(q=>[q.id,q]));
const SET={...Object.fromEntries(Object.keys(BOL).map(b=>[b,S.filter(q=>q.id.startsWith(b))])),k:S.filter(q=>q.id[0]==='k')};
const setAd=s=>s==='k'?'Karışık test':BN(s);
const karis=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---- kayıt: önce bu cihaz, varsa hesap ---- */
const KEY='olcme-test-v1', bos=()=>({r:0,a:{},c:{},e:[],cur:{ts:0}});
const birles=(x,y)=>{
  const r=Math.max(x.r||0,y.r||0), o={r,a:{},c:{},e:[],cur:{ts:0}};
  for(const k of ['a','c'])for(const z of [x,y])for(const [id,v] of Object.entries(z[k]||{}))if(v&&v.t>r&&!(o[k][id]?.t>=v.t))o[k][id]=v;
  const g={};for(const z of [x,y])for(const e of z.e||[])if(e.t>r)g[e.t]=e;
  o.e=Object.values(g).sort((p,q)=>q.t-p.t).slice(0,40);
  for(const z of [x,y])if(z.cur&&z.cur.ts>r&&z.cur.ts>o.cur.ts)o.cur=z.cur;
  for(const k of ['a','c'])o[k]=Object.fromEntries(Object.entries(o[k]).sort(([p],[q])=>p<q?-1:1).map(([i,v])=>[i,k==='a'?{ok:v.ok,n:v.n,y:v.y,t:v.t}:{v:v.v,t:v.t}]));
  return o};
let D=bos();try{D=birles(D,JSON.parse(localStorage.getItem(KEY))||{})}catch{}
const sira=v=>Array.isArray(v)?v.map(sira):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sira(v[k])])):v, ayni=(x,y)=>JSON.stringify(sira(x))===JSON.stringify(sira(y));
let doc=null, hazir=false, bekler=0, yaziyor=false, kirli=false;
const yerel=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
const gonder=async()=>{clearTimeout(bekler);bekler=0;if(!doc||!hazir||yaziyor||!kirli)return;yaziyor=true;kirli=false;
  try{await doc.set(JSON.parse(JSON.stringify(D)))}catch{kirli=true}
  yaziyor=false;if(kirli&&!bekler)bekler=setTimeout(gonder,5000)};
const kaydet=()=>{yerel();kirli=true;if(!bekler)bekler=setTimeout(gonder,900)};
addEventListener('visibilitychange',()=>{if(document.hidden)gonder()});addEventListener('pagehide',gonder);
(async()=>{try{
  const [db,user]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user')]);
  const id=db&&await user?.id?.();if(!id)return;
  doc=db.doc('data/users/'+id+'/durum');
  doc.onSnapshot(s=>{
    const once=JSON.stringify(birles(D,bos())),ts=D.cur.ts;
    if(s.exists)D=birles(D,JSON.parse(JSON.stringify(s.data())));
    if(!s.metadata?.fromCache)hazir=true;
    const son=JSON.stringify(D);yerel();
    if(hazir&&!ayni(D,s.exists?birles(bos(),s.data()):bos()))kaydet();
    if(son!==once&&(!ekran.canli||ekran.ad==='soru'&&D.cur.ts!==ts))ciz();
  },()=>{});
}catch{}})();

/* ---- ölçüler ---- */
const oturum=()=>D.cur.q?D.cur:null;
const yanlislar=()=>S.filter(q=>D.a[q.id]&&!D.a[q.id].ok);
const isle=(id,ok)=>{const o=D.a[id]||{n:0,y:0};D.a[id]={ok:ok?1:0,n:o.n+1,y:o.y+(ok?0:1),t:Date.now()}};
const oran=l=>{const c=l.filter(q=>D.a[q.id]),d=c.filter(q=>D.a[q.id].ok).length;return{top:l.length,c:c.length,d,y:c.length-d,p:c.length?Math.round(d/c.length*100):null}};
const zayif=()=>Object.keys(BOL).map(b=>({b,...oran(S.filter(q=>q.b===b))})).filter(x=>x.c>=5&&x.y).sort((x,y)=>x.d/x.c-y.d/y.c)[0];
const kaynak=x=>x.s.map(([b,n])=>`${BN(b)}, slayt ${n.length>1?n.slice(0,-1).join(', ')+' ve '+n.at(-1):n[0]}`).join(' / ');
const ozet=x=>{const p=x.p||[];return p.length?`Özet PDF, sayfa ${p.length>1?p.slice(0,-1).join(', ')+' ve '+p.at(-1):p[0]}`:''};

/* ---- çizimler ---- */
const rnd=s=>()=>(s=s*16807%2147483647)/2147483647;
const eksen='<path d="M34 12V188H296" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="288" y="206" font-size="14" fill="var(--soft)">X</text><text x="16" y="22" font-size="14" fill="var(--soft)">Y</text>';
const nokta=f=>{const r=rnd(41);let o='';for(let i=0;i<75;i++){const [x,y]=f(r);o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="var(--main)"/>`}return o};
const FIG={
 'scatter-neg':()=>['Sol üstten sağ alta inen dar bir nokta bandı',eksen+nokta(r=>{const t=r(),e=(r()+r()-1)*30*Math.sin(Math.PI*(t*.8+.1));return[58+t*210+e*.55,38+t*128-e]})],
 'scatter-zero':()=>['Yuvarlak biçimde, yön göstermeden dağılmış noktalar',eksen+nokta(r=>{const a=r()*6.283,d=Math.sqrt(r())*72;return[165+Math.cos(a)*d*1.1,100+Math.sin(a)*d]})],
 target:()=>['Atışlar hedefin sol üstünde birbirine yakın, merkezden uzak',[[90,'--no'],[68,'--card'],[46,'--no'],[22,'--card']].map(([r,c])=>`<circle cx="165" cy="104" r="${r}" fill="var(${c})" stroke="var(--no)" stroke-width="2"/>`).join('')+[[0,0],[9,3],[4,10],[-7,6],[-3,-8],[8,-6]].map(([x,y])=>`<circle cx="${113+x}" cy="${58+y}" r="4.6" fill="var(--ink)" stroke="var(--card)"/>`).join('')],
 curves:()=>['Aynı merkezli, biri sivri biri basık iki eğri',[[19,150,'--main'],[52,72,'--no']].map(([s,h,c])=>`<path d="M${Array.from({length:101},(_,i)=>{const x=15+i*3;return x+' '+(185-h*Math.exp(-((x-165)**2)/(2*s*s))).toFixed(1)}).join('L')}" fill="none" stroke="var(${c})" stroke-width="3"/>`).join('')+'<path d="M10 186H320" stroke="var(--ink)" stroke-width="2"/><text x="196" y="62" font-size="16" font-weight="600" fill="var(--main)">Sivri</text><text x="236" y="132" font-size="16" font-weight="600" fill="var(--no)">Basık</text>']};
const fig=n=>{const [t,g]=FIG[n]();return`<svg class="fig" viewBox="0 0 330 212" role="img" aria-label="${t}">${g}</svg>`};
const tablo=t=>`<div class="scroll"><table>${t.map((r,i)=>`<tr>${r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
/* tablo veya şekil, soru metninin son cümlesinden önce gelir */
const kok=q=>{const ek=(q.f?fig(q.f):'')+(q.t?tablo(q.t):'');const m=q.q;
  if(!ek)return`<p class="kok">${esc(m.join('\n'))}</p>`;
  return q.f?ek+`<p class="kok">${esc(m.join('\n'))}</p>`:`<p class="kok">${esc(m.slice(0,-1).join('\n')||m[0])}</p>${ek}${m.length>1?`<p class="kok" style="margin-top:14px">${esc(m.at(-1))}</p>`:''}`};

/* ---- ekranlar ---- */
let ekran={ad:'test'}, saat=0;
const git=(ad,x={})=>{ekran={ad,...x};ciz();$('ana').scrollTop=0;$('ana').focus({preventScroll:true})};
const btn=(t,f,c='',x='')=>`<button type="button" class="btn ${c}" data-f="${f}" ${x}>${t}</button>`;
const IK={test:'<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/>',deneme:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',yanlis:'<path d="M6 6l12 12M18 6L6 18"/>',kart:'<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>',ilerleme:'<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>'};
const nav=()=>{const y=yanlislar().length;return`<nav aria-label="Bölümler">${[['test','Test'],['deneme','Deneme'],['yanlis','Yanlışlarım'],['kart','Kartlar'],['ilerleme','İlerleme']].map(([a,t])=>`<button type="button" data-f="git" data-v="${a}" ${ekran.ad===a?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IK[a]}</svg>${t}${a==='yanlis'&&y?`<u>${y}</u>`:''}</button>`).join('')}</nav>`};
const bub=l=>`<span class="bub ${l.length>30?'b50':''}" aria-hidden="true">${l.map(q=>{const a=D.a[q.id];return`<i class="${a?a.ok?'d':'y':''}"></i>`}).join('')}</span>`;
const devam=()=>{const c=oturum();if(!c)return'';return`<div class="cont"><div><h3>Yarım kalan: ${esc(c.ad)}</h3><p>${Object.keys(c.c).length} / ${c.q.length} soru cevaplandı</p></div>${btn('Devam et','devam')}</div>`};

const E={
test(){const o=oran(S);return`<div class="band"><div class="in"><div class="top"><h1>Ölçme ve Değerlendirme</h1><claude-share></claude-share></div>
<p>${o.c?`${o.top} sorunun ${o.c} tanesini çözdün, ${o.d} doğru.`:'130 soru. Şıkka dokun, nedeni hemen çıksın.'}</p></div></div>
<div class="in" style="padding-top:0"><div class="form">${Object.entries(SET).map(([s,l])=>{const o=oran(l);return`<button type="button" class="sec" data-f="bolum" data-v="${s}"><span class="r"><h3>${s==='k'?'Karışık test':`${s[1]}. ${BOL[s]}`}</h3><span>${o.c} / ${o.top}</span></span>${bub(l)}</button>`}).join('')}</div>
<div class="key"><span><b class="bub"><i class="d"></i></b>doğru</span><span><b class="bub"><i class="y"></i></b>yanlış</span><span><b class="bub"><i></i></b>çözülmedi</span></div>${devam()}
<p class="soft small" style="margin-top:16px">Cevaplardaki slayt numarası, o bölümün PDF'indeki sayfa numarasıdır.</p></div>`},

bolum(){const s=ekran.s,l=SET[s],o=oran(l),b=l.filter(q=>!D.a[q.id]).length,k={};l.forEach(q=>{const a=s==='k'?q.b:q.k;(k[a]=k[a]||[]).push(q)});
return`<div class="in"><h2>${s==='k'?'Karışık test':`Bölüm ${s[1]}: ${BOL[s]}`}</h2><p class="soft" style="margin-top:6px">${l.length} soru${o.c?`, ${o.d} doğru, ${o.y} yanlış`:''}</p>${bub(l)}
<div class="stack">${btn(`${l.length} soruyu çöz`,'basla','','data-v="hepsi"')}${b&&b<l.length?btn(`Çözmediklerimi çöz (${b})`,'basla','alt','data-v="bos"'):''}${o.y?btn(`Yanlışlarımı çöz (${o.y})`,'basla','alt','data-v="yanlis"'):''}</div>
<h3 class="gap">${s==='k'?'Tek bölümden':'Tek konudan'}</h3><div class="chips">${Object.entries(k).map(([a,x])=>`<button type="button" class="chip" data-f="basla" data-v="konu" data-k="${esc(a)}">${esc(BOL[a]?BN(a):a)} (${x.length})</button>`).join('')}</div></div>`},

deneme(){const a=ayar;const sec=(ad,d,l)=>`<h3 class="gap">${l}</h3><div class="chips" role="group" aria-label="${l}">${d.map(([v,t])=>`<button type="button" class="chip" data-f="ayar" data-k="${ad}" data-v="${v}" aria-pressed="${ad==='b'?a.b.includes(v):a[ad]===v}">${t}</button>`).join('')}</div>`;
return`<div class="in"><h2>Deneme sınavı</h2><p class="soft" style="margin-top:6px">Gerçek sınav kaç soru ve kaç dakikaysa onu seç.</p>${devam()}
${sec('n',[[10,'10'],[20,'20'],[25,'25'],[30,'30'],[40,'40'],[50,'50']],'Soru sayısı')}${sec('d',[[15,'15 dk'],[20,'20 dk'],[30,'30 dk'],[40,'40 dk'],[50,'50 dk'],[60,'60 dk'],[90,'90 dk']],'Süre')}
${sec('b',Object.keys(BOL).map(b=>[b,BN(b)]),'Bölümler')}${sec('g',[[0,'Sınav bitince'],[1,'Hemen']],'Açıklamalar ne zaman çıksın')}
<div class="stack">${btn('Sınavı başlat','denemeBasla')}</div>
${D.e.length?`<h3 class="gap">Önceki denemeler</h3><div class="list">${gecmis(D.e.slice(0,5))}</div>`:''}</div>`},

yanlis(){const l=yanlislar();if(!l.length)return`<div class="in"><h2>Yanlışlarım</h2><p style="margin-top:10px">${oran(S).c?'Şu an yanlışın yok. Yeni yanlışlar burada toplanır.':'Yanlış yaptığın sorular burada toplanır. Doğru çözünce listeden çıkar.'}</p><div class="stack">${btn('Teste git','git','','data-v="test"')}</div></div>`;
return`<div class="in"><h2>Yanlışlarım: ${l.length} soru</h2><p class="soft" style="margin-top:6px">Doğru çözdüğün soru listeden çıkar.</p><div class="stack">${btn('Hepsini tekrar çöz','yanlisCoz','','data-v="hepsi"')}</div>
${Object.keys(BOL).map(b=>{const x=l.filter(q=>q.b===b);return x.length?`<div class="r gap" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h3>${BN(b)} (${x.length})</h3><button type="button" class="chip" data-f="yanlisCoz" data-v="${b}">Bunları çöz</button></div><div class="list">${x.map(q=>satir(q)).join('')}</div>`:''}).join('')}</div>`},

kart(){const a=ayar,h=K.filter(k=>a.kb==='hepsi'||k.b===a.kb),bil=h.filter(k=>D.c[k.id]?.v).length;
if(!deste||deste.kb!==a.kb||deste.yb!==a.yb)deste={kb:a.kb,yb:a.yb,l:karis(h.filter(k=>!a.yb||!D.c[k.id]?.v).map(k=>k.id)),i:0,on:false};
const k=K.find(k=>k.id===deste.l[deste.i]);
return`<div class="in"><h2>Bilgi kartları</h2><p class="soft" style="margin-top:6px">${h.length} karttan ${bil} tanesini biliyorsun.</p>
<div class="chips" role="group" aria-label="Bölüm">${[['hepsi','Hepsi'],...Object.keys(BOL).map(b=>[b,b[1]+'. bölüm'])].map(([v,t])=>`<button type="button" class="chip" data-f="kartSec" data-v="${v}" aria-pressed="${a.kb===v}">${t}</button>`).join('')}<button type="button" class="chip" data-f="kartYb" aria-pressed="${!!a.yb}">Yalnız bilmediklerim</button></div>
${k?`<button type="button" class="flip ${deste.on?'on':''}" id="flip" data-f="cevir" aria-label="Kartı çevir"><span><span class="on1"${deste.on?' aria-hidden="true"':''}><span>${BN(k.b)}, ${deste.i+1} / ${deste.l.length}</span><strong>${esc(k.f)}</strong><span>Çevirmek için dokun</span></span><span class="ark"${deste.on?'':' aria-hidden="true"'}><span class="soft">${esc(k.f)}</span><strong>${esc(k.a)}</strong><span class="small soft">${kaynak(k)}${ozet(k)?'<br>'+ozet(k):''}</span></span></span></button>
<div class="two" style="margin-top:14px">${btn('Tekrar bak','kartCevap','alt','data-v="0"')}${btn('Biliyorum','kartCevap','','data-v="1"')}</div>`
:`<div class="stack"><h3>${deste.l.length?'Deste bitti.':'Bu bölümde bilmediğin kart kalmadı.'}</h3>${btn('Baştan başla','kartBastan')}</div>`}</div>`},

ilerleme(){const o=oran(S);const z=zayif();const ray=o=>`<div class="ray"><i style="width:${o.d/o.top*100}%"></i><i style="width:${o.y/o.top*100}%"></i></div>`;
return`<div class="in"><h2>${o.c?`Çözdüklerinin %${o.p} kadarı doğru`:'İlerleme'}</h2><p class="soft" style="margin-top:6px">${o.c?`${o.c} / ${o.top} soru çözüldü: ${o.d} doğru, ${o.y} yanlış.`:'Soru çözdükçe hangi bölümde zayıf olduğun burada görünür.'}</p>
${z?`<div class="weak"><h3>En zayıf bölümün: ${BN(z.b)}, ${BOL[z.b]}</h3><p>${z.c} sorunun ${z.y} tanesi yanlış.</p>${btn('Bu bölümden 10 soru çöz','zayifCoz','',`data-v="${z.b}"`)}</div>`:''}
<div style="margin-top:12px">${Object.keys(BOL).map(b=>{const l=S.filter(q=>q.b===b),x=oran(l),ks=[...new Set(l.map(q=>q.k))];return`<div class="m"><div class="r"><span>${b[1]}. ${BOL[b]}</span><span>${x.p==null?'-':'%'+x.p}</span></div>${ray(x)}<details><summary>Konular</summary>${ks.map(k=>{const y=oran(l.filter(q=>q.k===k));return`<div style="margin-bottom:12px"><div class="r" style="font-weight:500"><span>${esc(k)}</span><span>${y.p==null?`0 / ${y.top}`:`${y.d} doğru, ${y.y} yanlış`}</span></div>${ray(y)}</div>`}).join('')}</details></div>`}).join('')}</div>
<p class="soft small" style="margin-top:12px">Çubuk bölümdeki bütün sorulardır: yeşil doğru, kırmızı yanlış, boş çözülmedi. Her sorunun son cevabı sayılır.</p>
${D.e.length?`<h3 class="gap">Denemeler</h3><div class="list">${gecmis(D.e)}</div>`:''}
<div class="stack gap">${ekran.sil?`<p><b>Bütün cevaplar, kartlar ve denemeler silinsin mi?</b></p><div class="two">${btn('Vazgeç','silVaz','alt')}${btn('Evet, sil','sil')}</div>`:btn('Her şeyi sıfırla','silSor','alt')}</div></div>`},

soru(){const c=oturum();if(!c)return E.test();const q=Q[c.q[c.i]],sec=c.c[q.id],ac=sec!=null&&c.g;
if(ekran.palet)return`<div class="in"><h2>Sorular</h2><p class="soft" style="margin-top:6px">${Object.keys(c.c).length} cevaplandı, ${c.q.length-Object.keys(c.c).length} boş.</p><div class="pal">${c.q.map((id,i)=>`<button type="button" data-f="soruya" data-v="${i}" class="${c.c[id]!=null?'f':''} ${i===c.i?'now':''}" aria-label="Soru ${i+1}${c.c[id]!=null?', cevaplandı':', boş'}">${i+1}</button>`).join('')}</div></div>`;
return`<div class="in"><p class="soft small">${BN(q.b)}, ${esc(q.k)}</p>${kok(q)}<div class="opts">${q.o.map((o,i)=>`<button type="button" class="opt ${ac?i===q.c?'d':i===sec?'y':'':i===sec?'sec1':''}" data-f="isaret" data-v="${i}" ${ac?'disabled':''} ${c.g?'':`aria-pressed="${i===sec}"`}><em>${H[i]}</em><span>${esc(o[0])}</span>${ac&&i===q.c?'<small>Doğru</small>':ac&&i===sec?'<small>Senin cevabın</small>':''}</button>`).join('')}</div>${ac?neden(q,sec):''}</div>`},

inceleme(){const q=Q[ekran.id],sec=ekran.sec;return`<div class="in"><p class="soft small">${BN(q.b)}, ${esc(q.k)}</p>${kok(q)}<div class="opts">${q.o.map((o,i)=>`<div class="opt ${i===q.c?'d':i===sec?'y':''}"><em>${H[i]}</em><span>${esc(o[0])}</span>${i===q.c?'<small>Doğru</small>':i===sec?'<small>Senin cevabın</small>':''}</div>`).join('')}</div>${neden(q,sec)}</div>`},

sonuc(){const c=ekran.c,n=c.q.length,d=c.q.filter(id=>c.c[id]===Q[id].c).length,b=c.q.filter(id=>c.c[id]==null).length,y=n-d-b,p=Math.round(d/n*100),yl=c.q.filter(id=>c.c[id]!==Q[id].c);
return`<div class="in"><p class="soft">${esc(c.ad)}${c.sure?', süre doldu':''}</p><p class="score">${p}</p><p>100 üzerinden puanın</p><div class="nums"><div><b>${d}</b>doğru</div><div><b>${y}</b>yanlış</div><div><b>${b}</b>boş</div></div>
<div class="stack">${yl.length?btn(`${b?'Yanlış ve boşları':'Yanlışları'} tekrar çöz (${yl.length})`,'tekrar'):''}${btn('Ana ekrana dön','git','alt','data-v="test"')}</div>
<h3 class="gap">Cevapların</h3><p class="soft small">Açıklamasını görmek için soruya dokun.</p><div class="list">${c.q.map((id,i)=>{const s=c.c[id],ok=s===Q[id].c;return satir(Q[id],s,i+1,ok?'Doğru':s==null?'Boş':'Yanlış',ok?'ok':'no')}).join('')}</div></div>`}
};
const satir=(q,s,n,t,c)=>`<button type="button" class="row" data-f="incele" data-v="${q.id}" data-s="${s??''}">${n?`<b>${n}</b>`:''}<span class="cl">${esc(q.q.join(' '))}</span>${t?`<em class="v ${c}">${t}</em>`:'<em class="soft">Gör</em>'}</button>`;
const gecmis=l=>l.map(e=>`<div class="row"><span>${new Date(e.t).toLocaleDateString('tr-TR',{day:'numeric',month:'long'})}, ${e.n} soru, ${e.dk} dk<br><span class="soft small">${e.d} doğru, ${e.y} yanlış, ${e.b} boş</span></span><em>${Math.round(e.d/e.n*100)}</em></div>`).join('');
const neden=(q,sec)=>{const ok=sec===q.c,oz=ozet(q),dg=q.o.map((o,i)=>[o,i]).filter(([,i])=>i!==q.c&&i!==sec);
return`<section class="why" id="neden" aria-live="polite">${sec==null?`<h3 class="v">Doğru cevap ${H[q.c]}</h3>`:`<h3 class="v ${ok?'ok':'no'}">${ok?'Doğru':`Yanlış, doğru cevap ${H[q.c]}`}</h3>`}<h3>Neden ${H[q.c]}?</h3><p>${esc(q.w)}</p>${!ok&&sec!=null?`<h3>${H[sec]} neden yanlış?</h3><p>${esc(q.o[sec][1])}</p>`:''}
<details><summary>${ok||sec==null?'Diğer şıklar neden yanlış':'Kalan şıklar'}</summary>${dg.map(([o,i])=>`<p><b>${H[i]}:</b> ${esc(o[1])}</p>`).join('')}</details><p class="src">${kaynak(q)}${oz?'<br>'+oz:''}</p></section>`};

/* ---- alt ve üst çubuk ---- */
const cubuk=()=>{const u=$('ust'),a=$('alt');
 if(ekran.ad==='soru'){const c=oturum(),q=Q[c.q[c.i]],son=c.i===c.q.length-1,cv=c.c[q.id]!=null;
  u.hidden=false;u.innerHTML=`<div class="bar"><b>${c.i+1} / ${c.q.length}</b><span class="t">${esc(c.ad)}</span>${c.bit?'<span class="time" id="sure"></span>':''}${c.m==='deneme'?`<button type="button" class="x" data-f="palet" aria-label="Bütün sorular"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="5" r="2.6"/><circle cx="12" cy="5" r="2.6"/><circle cx="19" cy="5" r="2.6"/><circle cx="5" cy="12" r="2.6"/><circle cx="12" cy="12" r="2.6"/><circle cx="19" cy="12" r="2.6"/><circle cx="5" cy="19" r="2.6"/><circle cx="12" cy="19" r="2.6"/><circle cx="19" cy="19" r="2.6"/></svg></button>`:''}<button type="button" class="x" data-f="cik" aria-label="Testten çık, kaldığın yer saklanır"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="prog"><i style="width:${Object.keys(c.c).length/c.q.length*100}%"></i></div>`;
  if(ekran.bitir)a.innerHTML=`<div class="act" style="flex-wrap:wrap"><p style="flex:1 0 100%"><b>${c.q.length-Object.keys(c.c).length} soru boş.</b> Bitirilsin mi?</p>${btn('Dön','bitirVaz','alt')}${btn('Bitir','bitirKesin')}</div>`;
  else if(ekran.palet)a.innerHTML=`<div class="act">${btn('Soruya dön','palet','alt')}${btn('Sınavı bitir','bitir')}</div>`;
  else a.innerHTML=`<div class="act">${btn('Önceki','onceki','alt',c.i?'':'disabled')}${son?btn(c.m==='deneme'?'Sınavı bitir':'Testi bitir','bitir'):btn(c.g&&!cv?'Boş geç':'Sonraki soru','sonraki',c.g&&!cv?'alt':'')}</div>`}
 else if(ekran.ad==='inceleme'||ekran.ad==='bolum'){u.hidden=true;a.innerHTML=`<div class="act">${btn('Geri','geri','alt')}</div>`}
 else{u.hidden=true;a.innerHTML=nav()}};
const ciz=()=>{if(ekran.ad==='soru'&&!oturum())ekran={ad:'test'};ekran.canli=['soru','sonuc','inceleme','kart'].includes(ekran.ad);
 $('ana').innerHTML=E[ekran.ad]();cubuk();clearInterval(saat);if(ekran.ad==='soru'&&oturum().bit){tik();saat=setInterval(tik,500)}};
const tik=()=>{const c=oturum();if(!c?.bit)return;const k=Math.max(0,Math.ceil((c.bit-Date.now())/1000)),e=$('sure');
 if(e){e.textContent=`${k/60|0}:${String(k%60).padStart(2,'0')}`;e.classList.toggle('az',k<60)}if(!k)bitir(true)};

/* ---- işlemler ---- */
let ayar={n:20,d:30,b:Object.keys(BOL),g:0,kb:'hepsi',yb:0}, deste=null;
try{ayar={...ayar,...JSON.parse(localStorage.getItem(KEY+'-ayar'))||{}}}catch{}
const ayarYaz=()=>{try{localStorage.setItem(KEY+'-ayar',JSON.stringify(ayar))}catch{}};
const basla=(ad,l,x={})=>{D.cur={ts:Date.now(),m:'test',ad,q:l.map(q=>q.id),i:0,c:{},g:1,...x};kaydet();git('soru')};
const dokun=()=>{D.cur={...D.cur,ts:Date.now()};kaydet()};
const bitir=sure=>{const c=oturum();if(!c)return;clearInterval(saat);
 if(!c.g)c.q.forEach(id=>{if(c.c[id]!=null)isle(id,c.c[id]===Q[id].c)});
 if(c.m==='deneme'){const d=c.q.filter(id=>c.c[id]===Q[id].c).length,b=c.q.filter(id=>c.c[id]==null).length;D.e=[{t:Date.now(),n:c.q.length,dk:c.dk,d,b,y:c.q.length-d-b},...D.e].slice(0,40)}
 D.cur={ts:Date.now()};kaydet();git('sonuc',{c:{...c,sure}})};
const F={
 git:e=>git(e.v), bolum:e=>git('bolum',{s:e.v}), devam:()=>git('soru'),
 basla(e){const s=ekran.s,l=SET[s];const x=e.v==='bos'?l.filter(q=>!D.a[q.id]):e.v==='yanlis'?l.filter(q=>D.a[q.id]&&!D.a[q.id].ok):e.v==='konu'?l.filter(q=>(s==='k'?q.b:q.k)===e.k):l;
  basla(setAd(s)+(e.v==='konu'?', '+(BOL[e.k]?BN(e.k):e.k):e.v==='yanlis'?', yanlışlar':''),s==='k'?karis(x):x)},
 isaret(e){const c=oturum(),id=c.q[c.i],i=+e.v;if(c.g){if(c.c[id]!=null)return;c.c[id]=i;isle(id,i===Q[id].c);dokun();ciz();const n=$('neden'),m=$('ana');if(n)m.scrollTo({top:Math.min(n.offsetTop-m.offsetTop-m.clientHeight*.38,m.scrollHeight),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else{if(c.c[id]===i)delete c.c[id];else c.c[id]=i;dokun();const s=$('ana').scrollTop;ciz();$('ana').scrollTop=s}},
 sonraki(){oturum().i++;dokun();git('soru')}, onceki(){oturum().i--;dokun();git('soru')},
 soruya(e){oturum().i=+e.v;dokun();git('soru')}, palet(){git('soru',{palet:!ekran.palet})},
 cik:()=>git('test'),
 bitir(){const c=oturum();if(Object.keys(c.c).length<c.q.length){ekran.bitir=1;cubuk();tik()}else bitir()}, bitirVaz(){ekran.bitir=0;cubuk();tik()}, bitirKesin:()=>bitir(),
 tekrar(){const c=ekran.c;basla('Tekrar',c.q.filter(id=>c.c[id]!==Q[id].c).map(id=>Q[id]))},
 incele(e){const g={...ekran},y=$('ana').scrollTop;git('inceleme',{id:e.v,sec:e.s===''?null:+e.s,g,y})},
 geri(){if(ekran.g){const {g,y}=ekran;ekran=g;ciz();$('ana').scrollTop=y}else git('test')},
 ayar(e){if(e.k==='b'){const s=ayar.b.includes(e.v)?ayar.b.filter(x=>x!==e.v):[...ayar.b,e.v];if(s.length)ayar.b=s}else ayar[e.k]=+e.v;ayarYaz();const s=$('ana').scrollTop;ciz();$('ana').scrollTop=s},
 denemeBasla(){const g=ayar.b.map(b=>karis(S.filter(q=>q.b===b))),top=g.reduce((t,x)=>t+x.length,0),n=Math.min(ayar.n,top);
  const pay=g.map(x=>x.length/top*n),al=pay.map(Math.floor);pay.map((p,i)=>[p-al[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,n-al.reduce((a,b)=>a+b,0)).forEach(([,i])=>al[i]++);
  basla('Deneme sınavı',karis(g.flatMap((x,i)=>x.slice(0,al[i]))),{m:'deneme',g:ayar.g,dk:ayar.d,bit:Date.now()+ayar.d*6e4})},
 yanlisCoz(e){basla('Yanlışlarım',karis(yanlislar().filter(q=>e.v==='hepsi'||q.b===e.v)))},
 zayifCoz(e){const l=karis(S.filter(q=>q.b===e.v)),p=q=>D.a[q.id]?D.a[q.id].ok?2:0:1;basla(BN(e.v)+', zayıf konular',l.sort((a,b)=>p(a)-p(b)).slice(0,10))},
 kartSec(e){ayar.kb=e.v;ayarYaz();deste=null;ciz()}, kartYb(){ayar.yb=ayar.yb?0:1;ayarYaz();deste=null;ciz()}, kartBastan(){deste=null;if(ayar.yb&&!K.some(k=>(ayar.kb==='hepsi'||k.b===ayar.kb)&&!D.c[k.id]?.v)){ayar.yb=0;ayarYaz()}ciz()},
 cevir(){deste.on=!deste.on;const f=$('flip');f.classList.toggle('on',deste.on);f.querySelector('.on1').toggleAttribute('aria-hidden',deste.on);f.querySelector('.ark').toggleAttribute('aria-hidden',!deste.on)},
 kartCevap(e){D.c[deste.l[deste.i]]={v:+e.v,t:Date.now()};deste.i++;deste.on=false;kaydet();ciz()},
 silSor(){ekran.sil=1;ciz();$('ana').scrollTop=1e6}, silVaz(){ekran.sil=0;ciz();$('ana').scrollTop=1e6},
 sil(){D={...bos(),r:Date.now()};D.cur={ts:0};deste=null;kaydet();git('ilerleme')}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b&&!b.disabled)F[b.dataset.f]({v:b.dataset.v,k:b.dataset.k,s:b.dataset.s})});
document.addEventListener('keydown',e=>{if(ekran.ad!=='soru'||ekran.palet||e.metaKey||e.ctrlKey||e.altKey)return;const c=oturum(),i='abcde'.indexOf(e.key.toLowerCase());
 if(i>=0&&e.key.length===1)F.isaret({v:i});else if(e.key==='ArrowRight'&&c.i<c.q.length-1)F.sonraki();else if(e.key==='ArrowLeft'&&c.i)F.onceki()});
ciz();
}
