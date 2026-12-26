// STEP (AP203/214/242) dosyasından dönel parçanın kademelerini çıkarır. Yüzeyler matematiksel okunur, ağ kullanılmaz.
(function(g){
const rd=(v,n=3)=>Math.round(v*10**n)/10**n,tr=v=>String(rd(v,3)).replace('.',',');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),nrm=a=>{const l=len(a)||1;return a.map(v=>v/l)};
function args(s){let i=0;const val=()=>{while(/\s/.test(s[i]))i++;const c=s[i];if(c==='('){i++;const a=[];for(;;){while(/[\s,]/.test(s[i]))i++;if(s[i]===')'||i>=s.length){i++;return a}a.push(val())}}
  if(c==="'"){let t='';i++;while(i<s.length){if(s[i]==="'"){if(s[i+1]==="'"){t+="'";i+=2;continue}i++;break}t+=s[i++]}return{s:t}}
  let j=i;while(j<s.length&&!/[,()]/.test(s[j]))j++;const t=s.slice(i,j).trim();i=j;if(s[i]==='('&&/^[A-Z_]+$/.test(t))return val();return t[0]==='#'?t:t[0]==='.'||t==='$'||t==='*'?t:+t};return val()}
function parse(txt){
 if(!/ISO-10303-21/.test(txt.slice(0,2000)))throw Error('Bu dosya STEP değil.');
 const E=new Map(),d=txt.search(/(^|[;\s])DATA\s*(\([^;]*\))?\s*;/);let i=d<0?0:d,q=false,st=i;const T=txt;for(;i<T.length;i++){const c=T[i];if(c==="'")q=!q;else if(!q&&c==='/'&&T[i+1]==='*'){const e=T.indexOf('*/',i);if(e<0)break;const n=e+2;const pre=T.slice(st,i);if(!pre.trim())st=n;i=n-1}else if(!q&&c===';'){const m=/^\s*(#\d+)\s*=\s*([A-Z0-9_]*)\s*([\s\S]*)$/.exec(T.slice(st,i));if(m)E.set(m[1],{t:m[2],raw:m[3]});st=i+1}}
 return E}
// STEP yazısında ASCII dışı harfler kodlanır (X2 015E X0 gibi)
const uns=t=>String(t).replace(/\\X2\\([0-9A-F]*)\\X0\\/gi,(m,h)=>(h.match(/.{4}/g)||[]).map(c=>String.fromCharCode(parseInt(c,16))).join('')).replace(/\\X4\\([0-9A-F]*)\\X0\\/gi,(m,h)=>(h.match(/.{8}/g)||[]).map(c=>{const v=parseInt(c,16);return v<=0x10ffff?String.fromCodePoint(v):''}).join('')).replace(/\\X\\([0-9A-F]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/\\P[A-I]\\/g,'').replace(/\\\\/g,'\\').normalize('NFC').trim();
// Gövdenin parça adı: katı → şekil gösterimi → ürün tanımı → ürün
function names(E,get,solids){const id_=new Set(solids.map(q=>q.id)),rep=new Map(),lk=new Map(),pr=new Map(),add=(a,b)=>lk.set(a,[...(lk.get(a)||[]),b]);
 for(const[id,e]of E){if(e.t==='SHAPE_REPRESENTATION_RELATIONSHIP'){const a=get(id).a;add(a[2],a[3]);add(a[3],a[2])}else if(/SHAPE_REPRESENTATION$/.test(e.t)&&e.t!=='CONTEXT_DEPENDENT_SHAPE_REPRESENTATION'){for(const q of get(id).a[1]||[])if(id_.has(q))rep.set(q,id)}
  else if(e.t==='SHAPE_DEFINITION_REPRESENTATION'){const a=get(id).a,d=get(get(a[0])?.a[2]);if(!d||!/^PRODUCT_DEFINITION/.test(d.t))continue;const v=get(get(d.a[2])?.a[2]);const n=v?.t==='PRODUCT'?uns(v.a[1]?.s||v.a[0]?.s||''):'';if(n&&!/^open cascade/i.test(n))pr.set(a[1],n)}}
 const N=solids.map(q=>{const st=[rep.get(q.id)],seen=new Set();while(st.length){const c=st.shift();if(!c||seen.has(c))continue;seen.add(c);if(pr.has(c))return pr.get(c);st.push(...(lk.get(c)||[]))}return''}),ct={};
 solids.forEach((q,i)=>{const n=N[i];if(!n)return;const m=N.filter(v=>v===n).length;ct[n]=(ct[n]||0)+1;q.name=m>1?`${n} (${ct[n]})`:n})}
const bodies=(E,get)=>{const o=[];for(const[id,e]of E)if(e.t==='MANIFOLD_SOLID_BREP'||e.t==='BREP_WITH_VOIDS')o.push({id,name:uns(get(id).a[0]?.s||''),shell:get(id).a[1]});try{names(E,get,o)}catch{}return o};
const getter=E=>k=>{const e=E.get(k);if(!e)return null;e.a??=e.t?args(e.raw.replace(/\/\*[\s\S]*?\*\//g,'')):[];return e};
const nameOf=t=>{const E=parse(t);return bodies(E,getter(E)).map(q=>q.name)};
function read(txt,pick){
 const E=parse(txt),get=k=>{const e=E.get(k);if(!e)return null;e.a??=e.t?args(e.raw.replace(/\/\*[\s\S]*?\*\//g,'')):[];return e};
 const SI={EXA:1e18,PETA:1e15,TERA:1e12,GIGA:1e9,MEGA:1e6,KILO:1e3,HECTO:100,DECA:10,DECI:.1,CENTI:.01,MILLI:.001,MICRO:1e-6,NANO:1e-9,PICO:1e-12};let badU='';
 const uk=(e,dep=0)=>{if(!e||!/LENGTH_UNIT/.test(e.t+' '+e.raw))return 0;const t=(e.t+e.raw).replace(/\/\*[\s\S]*?\*\//g,'');let m=/CONVERSION_BASED_UNIT\s*\(\s*'([^']*)'\s*,\s*(#\d+)/i.exec(t);if(m){const r=E.get(m[2]),v=/LENGTH_MEASURE\s*\(\s*([-+.\dEe]+)\s*\)\s*,\s*(#\d+)/.exec(r?r.t+r.raw:'');const b=v&&dep<4?uk(E.get(v[2]),dep+1):0;if(b)return+v[1]*b;const k=/^inch(es)?$|^in$/i.test(m[1])?25.4:/^f(oo|ee)?t$/i.test(m[1])?304.8:0;if(!k)badU=m[1];return k}
  m=/SI_UNIT\s*\(\s*(?:\.(\w+)\.|\$)\s*,\s*\.METRE\./.exec(t);if(!m){return 0}if(m[1]&&!SI[m[1]]){badU=m[1];return 0}return 1000*(m[1]?SI[m[1]]:1)};
 let k=0;for(const[id,e]of E)if(!k&&/SHAPE_REPRESENTATION$/.test(e.t)&&/BREP/.test(e.t)){const c=E.get(get(id).a[2]);for(const r of c?.raw.match(/#\d+/g)||[])k||=uk(E.get(r))}
 if(!k)for(const e of E.values())if(k||=uk(e))break;if(!k&&badU)throw Error(`Dosyadaki uzunluk birimi (${badU}) tanınmadı. Parçayı mm birimiyle yeniden kaydet.`);const noU=!k;k||=1;
 const P=id=>get(id).a[1].map(v=>v*k),V=id=>nrm(get(id).a[1]),ax=id=>{const a=get(id).a;return{o:P(a[1]),d:a[2]&&a[2][0]==='#'?V(a[2]):[0,0,1]}};
 const solids=bodies(E,get);
 if(!solids.length)throw Error('Dosyada katı gövde yok. SolidWorks’te katı olarak STEP AP214 kaydet.');
 const faces=S=>(get(S.shell).a[1]||[]).map(f=>{const a=get(f).a,s=get(a[2]);if(!s)return null;const pts=[];for(const b of a[1]){const l=get(get(b).a[1]);if(l.t==='VERTEX_LOOP')pts.push(P(get(l.a[1]).a[1]));else if(l.t==='EDGE_LOOP')for(const oe of l.a[1]){const ec=get(get(oe).a[3]).a;for(const v of[ec[1],ec[2]])pts.push(P(get(v).a[1]))}}
  const o={t:s.t==='DEGENERATE_TOROIDAL_SURFACE'?'TOROIDAL_SURFACE':s.t,pts,same:a[3]!=='.F.'};if(['CYLINDRICAL_SURFACE','CONICAL_SURFACE','PLANE','TOROIDAL_SURFACE','DEGENERATE_TOROIDAL_SURFACE'].includes(s.t)){Object.assign(o,ax(s.a[1]));if(s.t[0]!=='P')o.r=s.a[2]*k;if(o.t[0]==='T')o.rm=s.a[3]*k}else if(s.t==='SURFACE_OF_REVOLUTION'){const x=get(s.a[2]).a,c=get(s.a[1]);o.o=P(x[1]);o.d=V(x[2]);o.rev=c.t==='LINE'?{l:1}:c.t==='CIRCLE'?{c:P(get(c.a[1]).a[1]),R:c.a[2]*k}:null}return o}).filter(Boolean);
 const axis=F=>{let b=null;const C=F.filter(f=>f.t==='CYLINDRICAL_SURFACE'||f.t==='CONICAL_SURFACE');for(const c of C){let w=0;for(const f of C)if(co(c,f)&&f.pts.length){const z=f.pts.map(p=>dot(sub(p,c.o),c.d));w+=(Math.max(...z)-Math.min(...z))*Math.max(...f.pts.map(p=>rad(p,c)))}if(!b||w>b.w+1e-6)b={o:c.o,d:c.d,w}}return b};
 const rad=(p,c)=>{const v=sub(p,c.o),z=dot(v,c.d);return len(v.map((q,i)=>q-z*c.d[i]))},co=(c,f)=>Math.abs(Math.abs(dot(c.d,f.d))-1)<1e-5&&rad(f.o,c)<.005;
 for(const S of solids){S.F=faces(S);S.ax=axis(S.F)}
 const cand=solids.map((s,i)=>({i,s})).filter(q=>q.s.ax&&q.s.ax.w>0);if(!cand.length)throw Error('Dosyada dönel yüzey bulunamadı. Bu parça tornalık görünmüyor.');
 const ch=pick!=null&&solids[pick]?.ax?{i:pick,s:solids[pick]}:cand.sort((a,b)=>b.s.ax.w-a.s.ax.w)[0],{F,ax:A}=ch.s,zr=p=>[dot(sub(p,A.o),A.d),rad(p,A)];
 const out=[],inn=[],tor=[],feat={},notes=[];let flat=0,free=0;const blend=[];if(noU)notes.push('Dosyada uzunluk birimi yazmıyor, mm kabul edildi; toplam boyu kontrol et.');
 for(const f of F){const Z=f.pts.map(zr);
  if(f.t==='CYLINDRICAL_SURFACE'||f.t==='CONICAL_SURFACE'){if(co(A,f)&&Z.length){const s=Z.slice().sort((a,b)=>a[0]-b[0]),p=s[0],q=s[s.length-1];if(q[0]-p[0]<1e-4)continue;const cy=f.t[1]==='Y';(f.same?out:inn).push({a:p[0],b:q[0],r1:cy?f.r:p[1],r2:cy?f.r:q[1]})}
   else if(f.t[1]==='Y'){const key=(f.same?'k':'d')+rd(f.r*2,2);(feat[key]??=[]).push(f)}else free++}
  else if(f.t==='SURFACE_OF_REVOLUTION'&&f.rev?.l&&co(A,f)&&Z.length){const s=Z.slice().sort((a,b)=>a[0]-b[0]),p=s[0],q=s[s.length-1];if(q[0]-p[0]>1e-4)out.push({a:p[0],b:q[0],r1:p[1],r2:q[1]})}
  else if(f.t==='TOROIDAL_SURFACE'||(f.t==='SURFACE_OF_REVOLUTION'&&f.rev?.R)){if(f.rev){f.rm=f.rev.R;const c=sub(f.rev.c,A.o);f.o=f.rev.c.map((v,i)=>A.o[i]+dot(c,A.d)*A.d[i]);f.r=rad(f.rev.c,A)}if(co(A,{...f,d:f.d,o:f.o})){let b=[0];for(const p of Z)for(const q of Z){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>b[0])b=[d,p,q]}if(b[0]>1e-4){const zc=dot(sub(f.o,A.o),A.d),tan=p=>[-(p[1]-f.r),p[0]-zc],[,p,q]=b,u=tan(p),v=tan(q),D=u[0]*v[1]-u[1]*v[0];if(Math.abs(D)<f.rm*f.rm*.03)notes.push(`Yarım daire kesitli R${tr(f.rm)} kanal okunmadı, elle gir.`);else{const t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/D;tor.push({p,q,v:[p[0]+t*u[0],p[1]+t*u[1]],R:f.rm})}}}else free++}
  else if(f.t==='PLANE'){if(Math.abs(Math.abs(dot(f.d,A.d))-1)>1e-5)flat++}else if(Z.length)blend.push(Z);else free++}
 // her radyüsü keskin köşeye aç
 const near=(s,p)=>Math.hypot(s.a-p[0],s.r1-p[1])<.01||Math.hypot(s.b-p[0],s.r2-p[1])<.01;const cor={o:[],i:[]};
 const flats=F.filter(f=>f.t==='PLANE'&&Math.abs(Math.abs(dot(f.d,A.d))-1)<1e-5).map(f=>f.pts.map(zr));
 for(const Z of blend){let b=[0];for(const p of Z)for(const q of Z){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>b[0])b=[d,p,q]}const on=p=>{const s=[...out,...inn].find(s=>near(s,p));if(s)return[s.b-s.a,s.r2-s.r1];return flats.some(f=>f.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.01))?[0,1]:null},[,p,q]=b,u=p&&on(p),v=q&&on(q),two=p&&Z.every(z=>Math.hypot(z[0]-p[0],z[1]-p[1])<.01||Math.hypot(z[0]-q[0],z[1]-q[1])<.01);
  const D=u&&v?(u[0]*v[1]-u[1]*v[0])/Math.hypot(...u)/Math.hypot(...v):0;if(!two||Math.abs(D)<.01){free++;continue}const t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/(u[0]*v[1]-u[1]*v[0]),w=[p[0]+t*u[0],p[1]+t*u[1]],k1=Math.hypot(w[0]-p[0],w[1]-p[1]),k2=Math.hypot(w[0]-q[0],w[1]-q[1]);if(Math.abs(k1-k2)>.02+.02*k1){free++;continue}const ph=Math.PI-2*Math.asin(Math.min(1,b[0]/2/k1));tor.push({p,q,v:w,R:k1/Math.tan(ph/2)})}
 for(const t of tor){const o=out.some(s=>near(s,t.p)||near(s,t.q)),L=o?out:inn.some(s=>near(s,t.p)||near(s,t.q))?inn:out;for(const e of[t.p,t.q]){const[x,y]=e[0]<t.v[0]?[e,t.v]:[t.v,e];if(y[0]-x[0]>1e-4)L.push({a:x[0],b:y[0],r1:x[1],r2:y[1]})}(L===out?cor.o:cor.i).push({z:t.v[0],r:t.v[1],R:t.R})}
 if(!out.length)throw Error('Dış dönel yüzey bulunamadı.');
 // sıralı, birleşik kademeler
 const slope=s=>(s.r2-s.r1)/(s.b-s.a),merge=(L,n)=>{L.sort((a,b)=>a.a-b.a||b.b-a.b);const M=[];for(const s of L){const l=M.slice().reverse().find(m=>s.a<=m.b+.002&&Math.abs(slope(m)-slope(s))<2e-3&&Math.abs(m.r1+slope(m)*(s.a-m.a)-s.r1)<.003);if(l){if(s.b>l.b){l.b=s.b;l.r2=s.r2}}else M.push({...s})}
  M.sort((a,b)=>a.a-b.a);const R=[];for(const s of M){const l=R[R.length-1];if(l&&s.a<l.b-.002){const big=n==='dış'?Math.max(s.r1,s.r2)>Math.max(l.r1,l.r2):Math.max(s.r1,s.r2)>Math.max(l.r1,l.r2);notes.push(`${n} yüzeyde ${tr(s.b-s.a)} mm’lik Ø${tr(2*s.r1)} ile Ø${tr(2*l.r1)} üst üste; alın kanalı olabilir, elle kontrol et.`);if(!big||s.b<=l.b)continue;const c=l.b;s.r1+=slope(s)*(c-s.a);s.a=c}R.push(s)}return R};
 const O=merge(out,'dış'),I=merge(inn,'iç');
 if(F.some(f=>f.pts.some(p=>rad(p,A)>Math.max(...O.flatMap(s=>[s.r1,s.r2]))*1.02+.05)))throw Error('Parçanın dönel yüzeylerin dışına taşan bölümleri var. Bu katı tornalık görünmüyor.');
 const pl=F.filter(f=>f.t==='PLANE'&&Math.abs(Math.abs(dot(f.d,A.d))-1)<1e-5).flatMap(f=>f.pts.map(p=>zr(p)[0])),z0=Math.min(O[0].a,...pl),z1=Math.max(O[O.length-1].b,...pl),L=z1-z0,mx=Math.max(...O.flatMap(s=>[s.r1,s.r2]));
 const bg=O.filter(s=>Math.max(s.r1,s.r2)>mx-1e-6),cz=(bg[0].a+bg[bg.length-1].b)/2,rev=cz<(z0+z1)/2; // A yüzü en büyük çaptan uzak uç
 const conv=(M,C,inner)=>{let S=M.map(s=>rev?{a:z1-s.b,b:z1-s.a,r1:s.r2,r2:s.r1}:{a:s.a-z0,b:s.b-z0,r1:s.r1,r2:s.r2});if(rev)S.reverse();const Q=[];let p=0;const row=(to,d1,d2,r='')=>Q.push({to:rd(to),d1,d2,hi:'',lo:'',r});
  if(inner&&!S.length)return[];
  S.forEach((s,i)=>{if(s.a-p>.003){if(inner)row(s.a,0,'');else{row(s.a,'','');notes.push(`Dış yüzeyde ${tr(p)}–${tr(s.a)} mm arası dönel değil, çapı elle gir.`)}}
   if(inner&&Math.min(s.r1,s.r2)<.01){notes.push(`Ø${tr(2*Math.max(s.r1,s.r2))} deliğin dibinde matkap ucu konisi var, düz dip sayıldı.`);row(s.b,0,'');p=s.b;return}
   const d1=rd(2*s.r1),d2=rd(2*s.r2),pr=S[i-1],r0=pr&&s.a-p<.003?pr.r2:null;let r='';for(const c of C){const z=rev?z1-c.z:c.z-z0;if(Math.abs(z-s.a)>.004)continue;if(r0==null||Math.abs(r0-s.r1)<.003||Math.abs(c.r-Math.min(r0,s.r1))<.004!==inner){if(!inner||c.used==null){r=rd(c.R,2);c.used=1}}}
   row(s.b,d1,Math.abs(d1-d2)<.002?'':d2,r);p=s.b});
  if(L-p>.003){if(inner)row(L,0,'');else{row(L,'','');notes.push(`Dış yüzeyde ${tr(p)}–${tr(L)} mm arası okunamadı.`)}}else Q[Q.length-1].to=rd(L);return Q};
 const outer=conv(O,cor.o,false);let inner=conv(I,cor.i,true);if(inner.every(q=>!q.d1))inner=[];
 const lost=[...new Set([...cor.o.filter(c=>!c.used),...cor.i].map(c=>`R${tr(c.R)}`))];if(lost.length)notes.push(`Şu köşe radyüsleri tabloya sığmadı, keskin kenar kırma uygulanır: ${lost.join(', ')}.`);
 const ft=[];for(const[key,fs]of Object.entries(feat)){const axs=[];for(const f of fs)if(!axs.some(a=>Math.abs(Math.abs(dot(a.d,f.d))-1)<1e-5&&rad(f.o,a)<.01))axs.push(f);ft.push(`${axs.length} adet Ø${key.slice(1).replace('.',',')} ${key[0]==='d'?'eksen dışı delik ya da kanal':'eksen dışı yuvarlak yüzey'}`)}
 if(flat)ft.push(`${flat} düz frezeli yüzey`);if(free)notes.push(`${free} serbest biçimli ya da eksen dışı yüzey okunmadı; diş modellenmişse çapını elle gir.`);
 return{L:rd(L),outer,inner,features:ft.join(', '),notes:[...new Set(notes)],solids:solids.map((s,i)=>({i,name:s.name||'Gövde '+(i+1),ok:!!s.ax})),pick:ch.i,name:ch.s.name}}
// yapay zekâ yorumu için: dosya bilgisi ve seçilen gövdenin eş eksenli yüzeyleri (ölçüler yine dosyadan)
function info(txt,pick){const E=parse(txt),h=txt.slice(0,Math.max(0,txt.indexOf('DATA;'))),q=(t,n)=>[...E.values()].filter(e=>e.t===t).slice(0,n).map(e=>{try{return args(e.raw).filter(a=>a&&a.s).map(a=>a.s).join(' ')}catch{return''}}).filter(Boolean),tx=[...new Set([...q('PRODUCT',10),...q('DESCRIPTIVE_REPRESENTATION_ITEM',30),...q('PROPERTY_DEFINITION',20),...q('SHAPE_ASPECT',30)])].map(t=>t.slice(0,120)),pmi=[...E.values()].some(e=>/TOLERANCE|DIMENSIONAL_SIZE/.test(e.t));return{sistem:(/FILE_NAME\s*\(([\s\S]*?)\)\s*;/.exec(h)?.[1]||'').replace(/\s+/g,' ').slice(0,300),yazilar:tx.slice(0,40),pmi}}
g.STEP={nameOf,read,info};
})(globalThis);
