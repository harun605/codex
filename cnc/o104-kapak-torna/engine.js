// G kodu okuyucu + torna talaş kaldırma hesabı. r = yarıçap, z = eksen (mm)
(function(g){
const DZ=.05,N=520,ZT=3,zi=i=>ZT-(i+.5)*DZ; // z: +3 .. -23
const TOOLS={
 1:{k:'od',R:.8,th:5,L:12,name:'CNMG 120408'},
 2:{k:'od',R:.4,th:52,L:12,name:'VNMG 160404'},
 3:{k:'drill',D:28,name:'U-matkap Ø28'},
 4:{k:'id',R:.4,th:5,L:9,name:'CCMT 09T304'},
 6:{k:'gr',w:1.5,L:3,name:'Kanal 1,5 mm'}};
const HOME={r:125,z:120},RAPID=10000/60;
function parse(txt){
 const lines=txt.split('\n'),m=[];let G=0,F=.1,comp=0,x=HOME.r,z=HOME.z,T=0,css=false,S=0,cap=9999,p71=null,skip=-1,cl=null;
 const add=(nx,nz,ln,o={})=>{const mv={a:[z,x],b:[nz,nx],G:o.G??G,F:o.F??F,T,css,S,cap,ln,comp:o.comp??comp,cyc:!!o.cyc};m.push(mv);x=nx;z=nz};
 const block=l=>{const w={};l.replace(/\([^)]*\)/g,'').replace(/([A-Z])\s*(-?\d*\.?\d+)/g,(_,k,v)=>{(w[k]??=[]).push(+v)});return w};
 for(let i=0;i<lines.length;i++){
  const w=block(lines[i]);if(i<=skip)continue;const gs=w.G||[];
  if(w.T){T=Math.floor(w.T[0]/100);m.push({tool:T,ln:i,T});}
  if(gs.includes(28)){add(w.U?HOME.r:x,w.W?HOME.z:z,i,{G:0});continue}
  if(gs.includes(50)){cap=w.S[0];continue}
  if(gs.includes(96))css=true;if(gs.includes(97))css=false;if(w.S)S=w.S[0];
  if(gs.includes(71)){
   if(!w.P){p71={d:w.U[0],e:w.R[0]};continue}
   const P=w.P[0],Q=w.Q[0],u=w.U[0]/2,dw=w.W[0],f=w.F[0],pts=[];let cx=x,cz=z,j=i+1;
   for(;;j++){const b=block(lines[j]);if(b.X)cx=b.X[0]/2;if(b.Z)cz=b.Z[0];pts.push([cx,cz,j]);if(b.N&&b.N[0]===Q)break}
   const sx=x,sz=z,s=Math.sign(pts[0][0]-x),end=pts[0][0]+u,o={F:f,cyc:true};
   const zAt=r=>{for(let k=1;k<pts.length;k++){const[a,b]=pts[k-1],[c,d]=pts[k],ra=a+u,rc=c+u;if((r-ra)*(r-rc)<=1e-9&&ra!==rc)return b+(d-b)*(r-ra)/(rc-ra)+dw}return pts[pts.length-1][1]+dw};
   let r=sx;while(s*(end-r)>p71.d+1e-6){r+=s*p71.d;const ze=zAt(r);add(r,sz,i,{...o,G:0});add(r,ze,i,{...o,G:1});add(r-s*p71.e,ze+p71.e,i,{...o,G:0});add(r-s*p71.e,sz,i,{...o,G:0})}
   add(end,sz,pts[0][2],{...o,G:0});for(let k=1;k<pts.length;k++){const lst=k===pts.length-1;add(lst?pts[k][0]:pts[k][0]+u,pts[k][1]+dw,pts[k][2],{...o,G:1})}
   if(s>0||true){add(x,sz,i,{...o,G:0});add(sx,sz,i,{...o,G:0})}
   skip=j;continue}
  if(gs.includes(0))G=0;if(gs.includes(1))G=1;if(w.F)F=w.F[0];
  const was=comp;if(gs.includes(40))comp=0;if(gs.includes(41))comp=-1;if(gs.includes(42))comp=1;
  if(w.X||w.Z||w.U||w.W){const nx=w.X?w.X[0]/2:w.U?x+w.U[0]/2:x,nz=w.Z?w.Z[0]:w.W?z+w.W[0]:z;add(nx,nz,i)}
 }
 // uç radyüs telafisi
 for(let i=0;i<m.length;i++)if(m[i].comp){let j=i;while(m[j+1]&&m[j+1].comp)j++;
  const t=TOOLS[m[i].T],R=t.R,sd=m[i].comp,P=m.slice(i,j+1).map(q=>q.b),nm=[];
  for(let k=1;k<P.length;k++){const dz=P[k][0]-P[k-1][0],dr=P[k][1]-P[k-1][1],l=Math.hypot(dz,dr);nm.push([sd*dr/l,-sd*dz/l])}
  P.forEach((p,k)=>{const a=nm[Math.max(0,k-1)],b=nm[Math.min(nm.length-1,k)],q=1+a[0]*b[0]+a[1]*b[1];
   const c=[p[0]+R*(a[0]+b[0])/q,p[1]+R*(a[1]+b[1])/q];m[i+k].b=[c[0]-R,c[1]+(t.k==='id'?R:-R)]});
  for(let k=i+1;k<=j+1&&m[k];k++)m[k].a=m[k-1].b;i=j}
 let t=0;for(const q of m){q.t0=t;if(q.tool){q.dt=3}else{q.len=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]);
  if(q.G===0)q.dt=q.len/RAPID;else{q.dt=0;for(let k=0;k<20;k++){const r=q.a[1]+(q.b[1]-q.a[1])*(k+.5)/20;q.dt+=q.len/20/(q.F*rpm(q,r)/60)}}}t+=q.dt}
 return{moves:m,time:t,lines}}
function rpm(q,r){return q.css?Math.min(q.cap,1000*q.S/(Math.PI*2*Math.max(Math.abs(r),.5))):q.S}
// takım ucu [z,r] konumundayken kes; en büyük radyal pasoyu döndür
function cut(st,T,z,r){const t=TOOLS[T],o=st.o,n=st.n;let mx=0;if(!t)return 0;const I=v=>Math.round((ZT-v)/DZ-.5);
 if(t.k==='drill'){for(let i=Math.max(0,I(z+60));i<N&&zi(i)>=z;i++){const d=Math.min(o[i],14)-n[i];if(d>0){mx=Math.max(mx,d);n[i]=14}}return mx}
 if(t.k==='gr'){for(let i=Math.max(0,I(z+t.w));i<N;i++){const Z=zi(i);if(Z>z+t.w)continue;if(Z<z)break;if(o[i]>r&&o[i]>n[i]){mx=Math.max(mx,o[i]-Math.max(r,n[i]));o[i]=Math.max(r,0)}}return mx}
 const R=t.R,th=t.th*Math.PI/180,cz=z+R,sg=t.k==='id'?-1:1,cr=r+sg*R,tn=Math.tan(th),q=R/Math.cos(th),lim=R*Math.sin(th);
 for(let i=Math.max(0,I(z+t.L));i<N;i++){const d=zi(i)-cz;if(d<-R)break;const h=d<=lim?-Math.sqrt(R*R-d*d):d*tn-q,y=cr+sg*h;
  if(sg>0){if(o[i]>y&&o[i]>n[i]){mx=Math.max(mx,o[i]-Math.max(y,n[i]));o[i]=Math.max(y,0)}}
  else if(n[i]<y&&o[i]>n[i]){mx=Math.max(mx,Math.min(y,o[i])-n[i]);n[i]=y}}
 return mx}
function advance(st,q,f0,f1){if(q.tool)return 0;const n=Math.max(1,Math.ceil(q.len*(f1-f0)/.05));let mx=0;for(let k=1;k<=n;k++){const f=f0+(f1-f0)*k/n;mx=Math.max(mx,cut(st,q.T,q.a[0]+(q.b[0]-q.a[0])*f,q.a[1]+(q.b[1]-q.a[1])*f))}return mx}
const raw=()=>{const o=new Float32Array(N),n=new Float32Array(N);for(let i=0;i<N;i++)o[i]=zi(i)<2.5&&zi(i)>-22.5?55:0;return{o,n}};
const copy=s=>({o:s.o.slice(),n:s.n.slice()});
function flip(s){const e=raw(),at=(a,z)=>{const i=Math.round((ZT-z)/DZ-.5);return i>=0&&i<N?a[i]:0};for(let i=0;i<N;i++){const z=-20-zi(i);if(zi(i)<2.5&&zi(i)>-20){e.o[i]=at(s.o,z);e.n[i]=at(s.n,z)}else e.o[i]=0}return e}
function run(prog,st){prog.snap=[];prog.warn=[];for(const q of prog.moves){prog.snap.push(copy(st));q.ap=advance(st,q,0,1);if(!q.tool&&q.G===0&&q.ap>.02)prog.warn.push([q.ln+1,prog.lines[q.ln],q.ap])}prog.end=st;return copy(st)}
g.CNC={DZ,N,ZT,zi,TOOLS,HOME,parse,rpm,advance,raw,copy,flip,run};
})(typeof window==='undefined'?globalThis:window);
