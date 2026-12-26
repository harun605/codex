// Fanuc torna kodu okuyucu ve talaş kaldırma hesabı. r = yarıçap, z = eksen, mm.
// Takım: {no,type:'od'|'drill'|'bore'|'groove',R,th,D,w,tmax}
(function(g){
const HOME={r:140,z:140};
const OKG=[0,1,2,3,4,18,21,28,40,41,42,50,54,55,56,57,58,59,70,71,72,74,75,76,96,97,98,99],OKM=[0,1,2,3,4,5,8,9,30,99];
const words=l=>{const w={};l.toUpperCase().replace(/\([^)]*\)/g,'').replace(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g,(_,k,v)=>{(w[k]??=[]).push(+v)});return w};
// yayı kısa doğrulara böl; R uygun değilse null
function arc(x,z,nx,nz,R,G){const dz=nz-z,dr=nx-x,h=Math.hypot(dz,dr)/2,s=G===3?1:-1;if(!(R>=h-.002)||h<1e-6)return null;const k=Math.sqrt(Math.max(0,R*R-h*h))/(2*h),cz=(z+nz)/2-s*dr*k,cr=(x+nx)/2+s*dz*k,a0=Math.atan2(x-cr,z-cz),sw=2*Math.asin(Math.min(1,h/R))*s,n=Math.max(2,Math.ceil(Math.abs(sw)/.1)),o=[];for(let j=1;j<=n;j++){const a=a0+sw*j/n;o.push(j===n?[nx,nz]:[cr+R*Math.sin(a),cz+R*Math.cos(a)])}return o}
function parse(txt,TL,opt={}){
 const rapid=(opt.rapid||10000)/60,tc=opt.tc||3,smax=opt.smax||4000,acc=(+opt.acc||0)*1000,sup=+opt.sup||0;
 const lines=txt.replace(/\r/g,'').split('\n'),m=[],err=[],modal=[];let G=0,F=0,fm=99,comp=0,x=HOME.r,z=HOME.z,T=0,of=0,css=false,S=0,cap=smax,sp=0,cool=false,wcs=54,p71=null,p74=null,p76=null,tail=false,skip=-1,end=-1;
 const E=(i,t)=>{if(!err.some(e=>e[0]===i+1&&e[1]===t))err.push([i+1,t])};
 const add=(nx,nz,ln,o={})=>{const g=o.G??G,f=o.F??F;if(g){if(!(f>0))E(ln,f<0?'ilerleme (F) negatif':'ilerleme (F) verilmemiş ya da sıfır');if(!sp)E(ln,'fener mili dönmeden kesme hareketi var');if(!(S>0))E(ln,'devir (S) verilmemiş')}
  m.push({a:[z,x],b:[nz,nx],G:g,F:f,fm:o.thr?99:fm,T,of,css:o.thr?false:css,S,cap,ln,comp:o.G===undefined||o.dw!==undefined?comp:0,tail,thr:o.thr||0,dw:o.dw||0});x=nx;z=nz;if(m.length>9000)throw Error('Program çok uzun')};
 // yazım denetimi: çevrim konturu içindeki satırlar da dahil her satıra uygulanır
 const lint=(i,U,w)=>{const gs=w.G||[],ms=w.M||[];for(const q of gs)if(!OKG.includes(q))E(i,'G'+q+' simülasyonda tanınmıyor');
  for(const q of ms)if(!OKM.includes(q)&&!(opt.mok||[]).includes(q))E(i,'M'+q+(q===98?' alt program çağrısı simülasyonda açılmıyor':' tezgâh ayarlarında tanımlı değil'));
  for(const k of['X','Z','U','W'])if((w[k]||[]).length>1)E(i,k+' aynı satırda iki kez yazılmış');
  for(const k of['X','Z','U','W','R','F'])U.replace(/\([^)]*\)/g,'').replace(new RegExp(k+'\\s*[-+]?\\d+(?![\\d.])','g'),q=>{if(!/[A-Z]\s*[-+]?0+$/.test(q))E(i,q+' noktasız yazılmış; tezgâh bunu binde bir olarak okuyabilir')})};
 for(let i=0;i<lines.length;i++){
  if(i<=skip){lint(i,lines[i].toUpperCase(),words(lines[i].toUpperCase()));modal[i]=modal[i-1];continue}
  const U=lines[i].toUpperCase();if(/PUNTA ILERI/.test(U))tail=true;if(/PUNTA GERI/.test(U))tail=false;const w=words(U),gs=w.G||[],ms=w.M||[];
  const mod=()=>modal[i]={G,F,fm,comp,x,z,T,of,css,S,cap,sp,cool,wcs,tail};
  lint(i,U,w);
  if(ms.includes(3)||ms.includes(4))sp=ms.includes(4)?4:3;if(ms.includes(8))cool=true;if(ms.includes(9))cool=false;
  if(w.T){T=Math.floor(w.T[0]/100);of=w.T[0]%100;if(!TL[T])E(i,'T'+T+' kütüphanede yok');if(!of&&T)E(i,'T'+w.T[0]+' ofset numarası 00');m.push({tool:T,ln:i,T,of,G:0,S:0})}
  for(const q of gs)if(q>=54&&q<=59)wcs=q;
  if(gs.includes(98))fm=98;if(gs.includes(99))fm=99;
  if(gs.includes(4)){const sec=w.P?w.P[0]/1000:(w.X||w.U||[0])[0];if(!(sec>=0))E(i,'G04 bekleme süresi uygun değil');add(x,z,i,{G:0,dw:Math.max(0,sec||0)});if(ms.includes(5))sp=0;mod();continue}
  if(gs.includes(28)){const hx=w.U||w.X,hz=w.W||w.Z,ax=w.X?w.X[0]/2:w.U?x+w.U[0]/2:x,az=w.Z?w.Z[0]:w.W?z+w.W[0]:z;if(!hx&&!hz)E(i,'G28 satırında eksen yok');if(ax!==x||az!==z)add(ax,az,i,{G:0});add(hx?HOME.r:x,hz?HOME.z:z,i,{G:0});if(ms.includes(5))sp=0;mod();continue}
  if(gs.includes(50)){cap=Math.min(smax,w.S?w.S[0]:cap);if(ms.includes(5))sp=0;mod();continue}
  if(gs.includes(96))css=true;if(gs.includes(97))css=false;if(w.S)S=w.S[0];if(w.S&&!(w.S[0]>=0))E(i,'devir (S) negatif');
  if(gs.includes(76)){
   if(!w.X){p76={q:(w.Q?.[0]||100)/1000,R:w.R?.[0]||0};mod();continue}if(w.R&&w.R[0]!==0)E(i,'G76 ikinci satırındaki R konik diş ister; konik diş desteklenmiyor');if(p76&&(p76.R<0||p76.R>=(w.P?.[0]||0)/1000))E(i,'G76 finiş payı (birinci satır R) diş yüksekliğinden küçük olmalı');
   const xf=w.X[0]/2,ze=(w.Z||[NaN])[0],h=(w.P?.[0]||0)/1000,q1=(w.Q?.[0]||0)/1000,P=w.F?.[0]||0,sx=x,sz=z,s=Math.sign(xf-sx)||1;if(!(h>0&&q1>0&&P>0&&isFinite(ze))){E(i,'G76 satırında Z, P, Q ya da F eksik');mod();continue}
   const n=Math.min(30,Math.ceil((h/q1)**2)),o={F:P,thr:P};for(let k=1;k<=n+2;k++){const r=xf-s*h*(1-Math.sqrt(Math.min(1,k/n)));add(r,sz,i,{...o,G:0});add(r,ze,i,{...o,G:1});add(sx,ze,i,{...o,G:0});add(sx,sz,i,{...o,G:0})}mod();continue}
  // G70–G75, Fanuc 0i-F torna kılavuzu B-64604EN-1 bölüm 4.2 (G kodu sistemi A)
  const cyc=[70,71,72,74,75].find(q=>gs.includes(q));if(cyc){const hasDot=k=>new RegExp('(^|[^A-Z])'+k+'\\s*-?\\d*\\.').test(U.replace(/\([^)]*\)/g,'')),bad=t=>{E(i,`G${cyc}: ${t}`);mod()};
   if(comp&&cyc!==70){bad('uç radyüsü telafisi açıkken çevrim simüle edilemiyor, önce G40 yaz');continue}
   // P–Q arasındaki kontur
   const shape=()=>{if(!w.P||!w.Q){bad('P ya da Q yok');return null}const P0=w.P[0],Q0=w.Q[0];if(!(P0>0&&Q0>0)){bad('P ve Q pozitif satır numarası olmalı');return null}let j=lines.findIndex((l,k)=>(cyc===70||k>i)&&words(l).N?.[0]===P0);if(j<0){bad(`N${P0} satırı bulunamadı`);return null}const j0=j,pts=[];let cx=x,cz=z,cg=-1,fin=false;
    for(;j<lines.length;j++){const b=words(lines[j]);for(const g of b.G||[])if(![0,1,2,3,4].includes(g))E(j,[40,41,42].includes(g)?`G${g} çevrim konturu içinde kullanılamaz (PS0325)`:`G${g} çevrim konturu içinde kullanılamaz`);if((b.G||[]).includes(4)){if(b.N?.[0]===Q0){fin=true;break}continue}const bg=(b.G||[]).filter(g=>g<4);if(bg.length)cg=bg[bg.length-1];
     if(j===j0&&cg!==0&&cg!==1){bad('kontur G00 ya da G01 ile başlamalı (PS0065)');return null}
     const nx=b.X?b.X[0]/2:b.U?cx+b.U[0]/2:cx,nz=b.Z?b.Z[0]:b.W?cz+b.W[0]:cz,at=(q)=>pts.push({x:q[0],z:q[1],ln:j,g:cg>0?1:0,F:b.F?.[0],S:b.S?.[0],hx:!!(b.X||b.U),hz:!!(b.Z||b.W)});
     if(cg>1&&(nx!==cx||nz!==cz)){const A=arc(cx,cz,nx,nz,b.R?.[0]||0,cg);if(A)A.forEach(at);else{E(j,'G0'+cg+' yayının R değeri uygun değil');at([nx,nz])}}else at([nx,nz]);cx=nx;cz=nz;if(b.N?.[0]===Q0){fin=true;break}}
    if(!fin){bad(`N${Q0} satırı bulunamadı`);return null}return{pts,j0,j1:j}};
   if(cyc===70){const c=shape();if(!c)continue;const sx=x,sz=z,F0=F;for(const q of c.pts){if(q.F!==undefined)F=q.F;if(q.S!==undefined)S=q.S;const g=G;G=q.g;add(q.x,q.z,q.ln);G=g}add(sx,sz,i,{G:0});F=F0;mod();continue}
   if(cyc===71||cyc===72){const A=cyc===72?'W':'U';
    if(!w.P&&!w.Q){const d=w[A]?.[0],e=w.R?.[0];p71=null;if(d===undefined){bad(`paso (${A}) yazılmamış; tezgâh parametresindeki değer bilinmiyor`);continue}if(!(d>0)){bad(`paso (${A}) sıfırdan büyük olmalı (PS0062)`);continue}if(e!==undefined&&e<0){bad('geri çekme (R) negatif olamaz');continue}if(e===undefined){bad('geri çekme (R) yazılmamış; tezgâh parametresindeki değer bilinmiyor');continue}p71={d,e,c:cyc};mod();continue}
    const c=shape();if(!c)continue;if(!p71||p71.c!==cyc){bad(`birinci satır (${A}, R) yok ya da geçersiz`);skip=c.j1;continue}
    const u=(w.U?.[0]||0)/2,dw=w.W?.[0]||0,f=w.F?w.F[0]:F,p=c.pts,sx=x,sz=z,o={F:f},p0=p[0];if(w.S)S=w.S[0];
    if(cyc===71&&p0.hz){E(p0.ln,'G71 ilk kontur satırında yalnız X olmalı')}if(cyc===72&&p0.hx){E(p0.ln,'G72 ilk kontur satırında yalnız Z olmalı')}
    const lead=cyc===71?p0.x-sx:p0.z-sz;if(Math.abs(lead)<1e-9){bad('ilk kontur satırında kesme ekseni hareket etmiyor (PS0325)');skip=c.j1;continue}
    const s=Math.sign(lead);let mono=true;for(let k=1;k<p.length;k++){const dx=p[k].x-p[k-1].x,dz=p[k].z-p[k-1].z;if(cyc===71?(s*dx>.0005||dz>.0005):(s*dz>.0005||dx*(sx>=p[p.length-1].x?1:-1)>.0005)){E(p[k].ln,`G${cyc} tip I konturu tek yönlü artmalı ya da azalmalı (PS0064/PS0329)`);mono=false;break}}
    if(!mono){skip=c.j1;mod();continue}if(cyc===71?s*u>1e-9:s*dw>1e-9)E(i,`finiş payının işareti ters, kontur derin kesilir`);
    if(cyc===71){const endr=p0.x+u,n=Math.abs(endr-sx)/p71.d;if(n>1500){bad('paso çok küçük, çevrim tamamlanamaz');skip=c.j1;continue}const zAt=r=>{for(let k=1;k<p.length;k++){const ra=p[k-1].x+u,rc=p[k].x+u;if((r-ra)*(r-rc)<=1e-9&&ra!==rc)return p[k-1].z+(p[k].z-p[k-1].z)*(r-ra)/(rc-ra)+dw}return p[p.length-1].z+dw};
     for(let k=1;k<n-1e-6;k++){const r=sx+s*p71.d*k,ze=zAt(r);if(ze>=sz-.01)continue;add(r,sz,i,{...o,G:0});add(r,ze,i,{...o,G:1});add(r-s*p71.e,Math.min(sz,ze+p71.e),i,{...o,G:1});add(r-s*p71.e,sz,i,{...o,G:0})}
     add(endr,sz,p0.ln,{...o,G:0});for(let k=1;k<p.length;k++){const L=k===p.length-1;add(L?p[k].x:p[k].x+u,p[k].z+dw,p[k].ln,{...o,G:1})}add(x,sz,i,{...o,G:0});add(sx,sz,i,{...o,G:0})}
    else{const endz=p0.z+dw,n=Math.abs(endz-sz)/p71.d,sr=Math.sign(p[p.length-1].x-sx)||-1;if(n>1500){bad('paso çok küçük, çevrim tamamlanamaz');skip=c.j1;continue}const xAt=v=>{for(let k=1;k<p.length;k++){const a=p[k-1].z+dw,b=p[k].z+dw;if((v-a)*(v-b)<=1e-9&&a!==b)return p[k-1].x+(p[k].x-p[k-1].x)*(v-a)/(b-a)+u}return p[p.length-1].x+u};
     for(let k=1;k<n-1e-6;k++){const v=sz+s*p71.d*k,xe=xAt(v);if((xe-sx)*sr<=.01)continue;add(sx,v,i,{...o,G:0});add(xe,v,i,{...o,G:1});add(xe-sr*p71.e,v-s*p71.e,i,{...o,G:1});add(sx,v-s*p71.e,i,{...o,G:0})}
     add(sx,endz,p0.ln,{...o,G:0});for(let k=1;k<p.length;k++)add(p[k].x+u,p[k].z+dw,p[k].ln,{...o,G:1});add(x,sz,i,{...o,G:0});add(sx,sz,i,{...o,G:0})}
    skip=c.j1;mod();continue}
   // G74 alından gagalama, G75 çaptan kanal
   {const pk=cyc===74,first=!w.X&&!w.Z&&!w.U&&!w.W;if(first){const e=w.R?.[0];p74=null;if(e===undefined||e<0){bad(e===undefined?'geri çekme (R) yok':'geri çekme (R) negatif olamaz');continue}p74={e,c:cyc};mod();continue}
    if(!p74||p74.c!==cyc){bad('birinci satır (R) yok; geri çekme miktarı bilinmiyor');continue}for(const k of['P','Q'])if(hasDot(k)){bad(`${k} noktasız ve mikron olarak yazılmalı`);p74.x=1}if(p74.x)continue;
    const xe=w.X?w.X[0]/2:w.U?x+w.U[0]/2:x,ze=w.Z?w.Z[0]:w.W?z+w.W[0]:z,P=(w.P?.[0]??0)/1000,Q=(w.Q?.[0]??0)/1000,rd=w.R?.[0]||0,f=w.F?w.F[0]:F,o={F:f},sx=x,sz=z,main=pk?Q:P,sh=pk?P:Q,span=pk?Math.abs(xe-sx):Math.abs(ze-sz),dep=pk?Math.abs(ze-sz):Math.abs(xe-sx);
    if(P<0||Q<0){bad('P ve Q işaretsiz olmalı (PS0062)');continue}if(!(main>0)){bad(`${pk?'Q':'P'} (gaga boyu) sıfırdan büyük olmalı (PS0062)`);continue}if(!(dep>0)){bad('kesme derinliği yok');continue}if(span>1e-9&&!(sh>0)){bad(`${pk?'P':'Q'} (yana kayma) yok`);continue}
    const np=dep/main,ns=span>1e-9?Math.ceil(span/sh-1e-9):0;if(np*(ns+1)>1500){bad('gaga sayısı çok fazla');continue}const dm=pk?Math.sign(ze-sz):Math.sign(xe-sx),dq=pk?Math.sign(xe-sx)||1:Math.sign(ze-sz)||1;
    const at=(m,q,o2)=>pk?add(q,m,i,o2):add(m,q,i,o2),m0=pk?sz:sx,q0=pk?sx:sz,me=pk?ze:xe,qe=pk?xe:ze;
    for(let k=0;k<=ns;k++){const q=k===ns&&ns?qe:q0+dq*sh*k;if(k)at(m0,q,{...o,G:0});for(let g=1;;g++){const m=m0+dm*Math.min(dep,main*g);at(m,q,{...o,G:1});if(main*g>=dep-1e-9)break;at(m-dm*p74.e,q,{...o,G:0})}let r=q;if(rd&&(k||!ns)){r=q-dq*rd;at(me,r,{...o,G:0})}at(m0,r,{...o,G:0})}
    at(m0,q0,{...o,G:0});mod();continue}}
  for(const q of gs)if(q<4)G=q;if(w.F)F=w.F[0];
  if(gs.includes(40))comp=0;if(gs.includes(41))comp=-1;if(gs.includes(42))comp=1;
  if(w.X||w.Z||w.U||w.W){const nx=w.X?w.X[0]/2:w.U?x+w.U[0]/2:x,nz=w.Z?w.Z[0]:w.W?z+w.W[0]:z;
   if(G>1){const A=arc(x,z,nx,nz,w.R?.[0]||0,G);if(!A){E(i,'G0'+G+' yayının R değeri uygun değil');add(nx,nz,i,{G:1});m[m.length-1].comp=comp}else for(const q of A){add(q[0],q[1],i,{G:1});m[m.length-1].comp=comp}}
   else add(nx,nz,i)}
  if(ms.includes(5))sp=0;mod();
  if(ms.includes(30)||ms.includes(2)||ms.includes(99)){end=i;break}
 }
 if(end<0)E(Math.max(0,lines.length-1),'program sonu (M30 ya da M99) yok');for(let i=0;i<lines.length;i++)modal[i]??=modal[i-1];
 for(let i=0;i<m.length;i++)if(m[i].comp){let j=i;while(m[j+1]&&m[j+1].comp===m[i].comp)j++;
  const t=TL[m[i].T];if(!t||!t.R){i=j;continue}const R=t.R,sd=m[i].comp,ix_=[];for(let k=i;k<=j;k++)if(!m[k].dw&&(k===i||Math.hypot(m[k].b[0]-m[k].a[0],m[k].b[1]-m[k].a[1])>1e-6))ix_.push(k);const P=ix_.map(k=>m[k].b),nm=[];
  for(let k=1;k<P.length;k++){const dz=P[k][0]-P[k-1][0],dr=P[k][1]-P[k-1][1],l=Math.hypot(dz,dr);nm.push(l<1e-6?(nm[nm.length-1]||[0,1]):[sd*dr/l,-sd*dz/l])}
  if(nm.length)P.forEach((p,k)=>{const a=nm[Math.max(0,k-1)],b=nm[Math.min(nm.length-1,k)],q=Math.max(.2,1+a[0]*b[0]+a[1]*b[1]);m[ix_[k]].b=[p[0]+R*(a[0]+b[0])/q-R,p[1]+R*(a[1]+b[1])/q+(t.type==='bore'?R:-R)]});
  for(let k=i+1;k<=j+1&&m[k];k++)if(m[k].a){m[k].a=m[k-1].b;if(k<=j&&!ix_.includes(k))m[k].b=m[k].a}i=j}
 let t=0,ls=0;for(const q of m){q.t0=t;if(q.tool)q.dt=tc;else if(q.dw){q.dt=q.dw;q.len=0}else{q.len=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]);
  if(!q.G){q.dt=q.len/rapid;if(acc)q.dt=q.len>rapid*rapid/acc?q.len/rapid+rapid/acc:2*Math.sqrt(q.len/acc)}
  else{q.dt=0;const f=Math.max(.001,q.F);if(q.fm===98)q.dt=q.len/(f/60);else for(let k=0;k<20;k++){const r=q.a[1]+(q.b[1]-q.a[1])*(k+.5)/20;q.dt+=q.len/20/(f*Math.max(1,rpm(q,r))/60)}
   if(sup){const n=rpm(q,q.a[1]);if(Math.abs(n-ls)>smax*.02)q.dt+=Math.abs(n-ls)/smax*sup;ls=rpm(q,q.b[1])}}}t+=q.dt}
 return{moves:m,time:t,lines,err,modal,end}}
function rpm(q,r){return q.css?Math.min(q.cap,1000*q.S/(Math.PI*2*Math.max(Math.abs(r),.5))):Math.min(q.S,q.cap||q.S)}
const zi=(s,i)=>s.zt-(i+.5)*s.dz,ix=(s,z)=>Math.round((s.zt-z)/s.dz-.5);
function raw(D,zf,zb){const zt=zf+.5,len=zt-zb+.5,dz=Math.max(.05,len/1100),N=Math.ceil(len/dz),s={zt,dz,N,o:new Float32Array(N),n:new Float32Array(N),co:new Uint8Array(N),cn:new Uint8Array(N)};for(let i=0;i<N;i++){const z=zi(s,i);s.o[i]=z<zf&&z>zb?D/2:0}return s}
const copy=s=>({...s,o:s.o.slice(),n:s.n.slice(),co:s.co.slice(),cn:s.cn.slice()});
function flip(s,L,zf){const e=raw(1,zf,-L);for(let i=0;i<e.N;i++){const z=zi(e,i),j=ix(s,-L-z);if(z<zf&&z>-L&&j>=0&&j<s.N){e.o[i]=s.o[j];e.n[i]=s.n[j];e.co[i]=s.co[j];e.cn[i]=s.cn[j]}else e.o[i]=0}return e}
function cut(st,t,z,r,mv){if(!t||t.type==='stop')return 0;const{o,n,co,cn,N}=st;let mx=0;
 if(t.type==='thr'||t.type==='thri'){const P=mv?.thr||1.5,zr=mv?mv.b[0]:z,inn=t.type==='thri';for(let i=Math.max(0,ix(st,z+P/2));i<N;i++){const Z=zi(st,i);if(Z<z-P/2)break;const f=(Z-zr)/P,h=Math.abs(f-Math.round(f))*P*1.732;if(!inn){const y=r+h;if(o[i]>y+1e-4&&o[i]>n[i]){mx=Math.max(mx,o[i]-y);o[i]=Math.max(y,0);co[i]=t.no}}else{const y=r-h;if(n[i]<y-1e-4&&o[i]>n[i]){mx=Math.max(mx,Math.min(y,o[i])-n[i]);n[i]=y;cn[i]=t.no}}}return mx}
 if(t.type==='center'){const l=t.D1*1.27;for(let i=Math.max(0,ix(st,z+30));i<N;i++){const d=zi(st,i)-z;if(d<0)break;const R=Math.min(t.D/2,d<l?t.D1/2:t.D1/2+(d-l)*.57735),k=Math.min(o[i],R)-n[i];if(k>1e-5){mx=Math.max(mx,k);n[i]=Math.min(o[i],R);cn[i]=t.no}}return mx}
 if(t.type==='igr'){for(let i=Math.max(0,ix(st,z+t.w));i<N;i++){const Z=zi(st,i);if(Z>z+t.w)continue;if(Z<z)break;if(n[i]<r&&o[i]>n[i]){mx=Math.max(mx,Math.min(r,o[i])-n[i]);n[i]=Math.min(r,o[i]);cn[i]=t.no}}return mx}
 if(t.type==='drill'){const R=t.D/2;for(let i=Math.max(0,ix(st,z+(t.len||80)));i<N;i++){if(zi(st,i)<z)break;const d=Math.min(o[i],R)-n[i];if(d>0){mx=Math.max(mx,d);n[i]=R;cn[i]=t.no}}return mx}
 if(t.type==='groove'){for(let i=Math.max(0,ix(st,z+t.w));i<N;i++){const Z=zi(st,i);if(Z>z+t.w)continue;if(Z<z)break;if(o[i]>r&&o[i]>n[i]){mx=Math.max(mx,o[i]-Math.max(r,n[i]));o[i]=Math.max(r,0);co[i]=t.no}}return mx}
 const R=t.R,th=t.th*Math.PI/180,cz=z+R,inn=t.type==='bore',cr=inn?r-R:r+R,tn=Math.tan(th),q=R/Math.cos(th),lim=R*Math.sin(th);
 for(let i=Math.max(0,ix(st,z+(inn?9:12)));i<N;i++){const d=zi(st,i)-cz;if(d<-R)break;const h=d<=lim?-Math.sqrt(Math.max(0,R*R-d*d)):d*tn-q,y=inn?cr-h:cr+h;
  if(!inn){if(o[i]>y+1e-4&&o[i]>n[i]){mx=Math.max(mx,o[i]-Math.max(y,n[i]));o[i]=Math.max(y,0);co[i]=t.no}}
  else if(n[i]<y-1e-4&&o[i]>n[i]){mx=Math.max(mx,Math.min(y,o[i])-n[i]);n[i]=y;cn[i]=t.no}}
 return mx}
// boşta hareket talaş kaldırmaz; force yalnız çarpma ölçümü içindir
function advance(st,q,t,f0,f1,force){if(q.tool||q.dw||f1<=f0||(!q.G&&!force))return 0;const n=Math.max(1,Math.ceil(q.len*(f1-f0)/.06));let mx=0;for(let k=1;k<=n;k++){const f=f0+(f1-f0)*k/n;mx=Math.max(mx,cut(st,t,q.a[0]+(q.b[0]-q.a[0])*f,q.a[1]+(q.b[1]-q.a[1])*f,q))}return mx}
// Kater gövdesi parçaya, taret aynaya değiyor mu? Kesen uçtan sonraki gövde, tutucu ölçülerinden kurulur.
function body(st,t,z,r){if(r>HOME.r-1||z>HOME.z-1||(r>st.rm&&['od','groove','thr'].includes(t.type)))return null;const{o,n,N}=st,at=Z=>{const i=ix(st,Z);return i<0||i>=N?null:i},k=.05;let i;
 if(t.type==='od'){const h=Math.min(12*Math.tan(t.th*Math.PI/180),14);for(let d=12.5;d<=32;d++)if((i=at(z+d))!=null&&o[i]>n[i]&&o[i]>r+Math.min(14,Math.max(h,d*Math.tan(t.th*Math.PI/180)))+k)return'kater gövdesi parçaya değiyor'}
 else if(t.type==='groove'){for(let d=.4;d<=25;d++)if((i=at(z+d))!=null&&o[i]>n[i]&&o[i]>r+(+t.tmax||0)+k)return'kater gövdesi parçaya değiyor, kanal derinliği yetmiyor'}
 else if(t.type==='thr'){for(let d=4;d<=25;d++)if((i=at(z+d))!=null&&o[i]>n[i]&&o[i]>r+6+k)return'kater gövdesi parçaya değiyor'}
 else if(['bore','igr','thri','drill','center'].includes(t.type)){let f=0;while(f<N&&!(o[f]>n[f]))f++;if(f>=N)return null;const zf=zi(st,f),dep=zf-z;if(dep<=0)return null;const L=+(t.reach||t.len)||0;if(L&&dep>L+k&&r<o[f])return`${t.type==='drill'?'matkap':'kater'} boyu yetmiyor (${dep.toFixed(1).replace('.',',')} mm derine giriyor)`;
  if(t.dmin){const far=t.dmin-r,near=t.type==='igr'?r-(+t.tmax||0):t.type==='thri'?r-2.5:r-9;for(let d=(t.w||t.R||0)+.6;d<=Math.min(dep,L||dep);d++)if((i=at(z+d))!=null&&o[i]>n[i]){if(n[i]<far-k)return'kater sapı deliğin karşı yüzüne değiyor';if(n[i]<near-k)return'kater sapı deliğe değiyor'}}}
 return null}
function turret(t,z,r,jaw,m){const c=+m?.chD,v=+m?.ovh,l=+m?.turL;return c>0&&v>0&&l>0&&jaw&&['od','groove','thr'].includes(t.type)&&z-l<jaw.z&&r+v<c/2+1}
// jaw:{z,r} ayna ağzı; bir dış takım bunun gerisine inerse uyarı
// Kritik çarpmada hesap durur: sonraki hareketler talaş kaldırmaz, p.halt nerede durduğunu söyler
function run(p,st,TL,jaw,mc,dead){const said={},W=(q,t,x)=>p.warn.push({ln:q.ln+1,t,...x});p.start=copy(st);p.snap=[];p.warn=p.err.map(e=>({ln:e[0],t:e[1]}));p.halt=null;st.rm=0;for(let i=0;i<st.N;i++)if(st.o[i]>st.rm)st.rm=st.o[i];
 const crash=(q,t,x)=>{q.crash=true;W(q,t,x);p.halt={ln:q.ln+1,t,time:q.t0+q.dt}};let frozen=dead?copy(st):null;
 for(const q of p.moves){if(frozen){p.snap.push(frozen);q.ap=0;q.skip=true;continue}const sn=copy(st);p.snap.push(sn);const t=TL[q.T];if(q.tool||!t||q.dw){q.ap=0;continue}q.ap=advance(st,q,t,0,1,true);
  if(!q.G&&q.ap>0){st.o.set(sn.o);st.n.set(sn.n);st.co.set(sn.co);st.cn.set(sn.cn);if(q.ap>.03)crash(q,`T${q.T} boşta harekette (G00) parçaya ${q.ap.toFixed(2).replace('.',',')} mm giriyor`)}
  if(!p.halt&&jaw&&['od','groove','thr'].includes(t.type)&&Math.min(q.a[0],q.b[0])<jaw.z+.2&&Math.min(q.a[1],q.b[1])<jaw.r)crash(q,`T${q.T} aynaya 0,2 mm’den fazla yaklaşıyor`);
  if(!p.halt&&q.tail&&jaw?.tc&&t.type!=='center'&&Math.min(q.a[1],q.b[1])<40&&Math.min(q.a[0],q.b[0])<80){const c=jaw.tc,rc=z=>z<0?0:Math.min(c.D/2,c.d2/2+z*.57735),ns=Math.max(6,Math.ceil(q.len));let hit=false;const two=!q.G&&Math.abs(q.a[0]-q.b[0])>1e-6&&Math.abs(q.a[1]-q.b[1])>1e-6,W_=[[q.a,q.b],...(two?[[q.a,[q.b[0],q.a[1]]],[[q.b[0],q.a[1]],q.b],[q.a,[q.a[0],q.b[1]]],[[q.a[0],q.b[1]],q.b]]:[])];for(const[A,B]of W_)for(let k=0;k<=ns&&!hit;k++){const z=A[0]+(B[0]-A[0])*k/ns,r=A[1]+(B[1]-A[1])*k/ns;for(let d=0;d<=25;d+=1){const y=t.type==='od'?r+(d<14?d*Math.tan(t.th*Math.PI/180):Math.min(14*Math.tan(t.th*Math.PI/180),14)):t.type==='groove'?r+(d>t.w?t.tmax:0):r+(d>4?6:d*1.7);if(y<rc(z+d)-.02){hit=true;break}}}if(hit)crash(q,`T${q.T} puntaya çarpıyor`)}
  if(!p.halt&&q.G&&t.type==='groove'&&q.ap>t.tmax)crash(q,`T${q.T} kanal derinliği ucun sınırını aşıyor`);
  // gövde, hareket yolu boyunca en çok 1 mm arayla denetlenir
  if(!p.halt){let e=null;const ns=Math.max(1,Math.min(400,Math.ceil(q.len)));for(let k=0;k<=ns&&!e;k++)e=body(st,t,q.a[0]+(q.b[0]-q.a[0])*k/ns,q.a[1]+(q.b[1]-q.a[1])*k/ns);if(e)crash(q,`T${q.T} ${e}`,{hold:1})}
  if(!said['t'+q.T]&&(turret(t,q.a[0],q.a[1],jaw,mc)||turret(t,q.b[0],q.b[1],jaw,mc))){said['t'+q.T]=1;crash(q,`T${q.T} çalışırken taret aynaya çarpabilir; kater çıkma boyunu artır ya da bağlamayı değiştir`)}
  if(p.halt)frozen=copy(st)}
 p.end=copy(st);return st}
g.CNC={HOME,parse,rpm,raw,copy,flip,advance,run,zi,ix,words};
})(globalThis);
