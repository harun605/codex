// Sığınak 12 çizim motoru: ışığı önceden hesaplanmış sahneyi yükler, seçilen tarzda çizer.
import * as G from './golge.js';
const PI=Math.PI,kis=(v,a,b)=>Math.min(b,Math.max(a,v)),sub=(a,b)=>a.map((v,i)=>v-b[i]),nok=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nor=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},cap=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=a[k*4+j]*b[i*4+k];return o;};
function ters(m){const a=[...m],b=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let c=0;c<4;c++){let p=c;for(let r=c+1;r<4;r++)if(Math.abs(a[c*4+r])>Math.abs(a[c*4+p]))p=r;for(let k=0;k<4;k++){[a[k*4+c],a[k*4+p]]=[a[k*4+p],a[k*4+c]];[b[k*4+c],b[k*4+p]]=[b[k*4+p],b[k*4+c]];}const d=a[c*4+c];for(let k=0;k<4;k++){a[k*4+c]/=d;b[k*4+c]/=d;}for(let r=0;r<4;r++)if(r!==c){const f=a[c*4+r];for(let k=0;k<4;k++){a[k*4+r]-=f*a[k*4+c];b[k*4+r]-=f*b[k*4+c];}}}return new Float32Array(b);}
export const LAMBA=[.42,1.64,1.175],TUP=[1.95,1.62,2.27];

export async function motor(cv,mobil,ilerle){
 const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
 if(!gl||!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('Bu tarayıcı 3B çizimi desteklemiyor. Güncel bir Safari, Chrome ya da Edge ile aç.');
 gl.getExtension('OES_texture_float_linear');const AF=gl.getExtension('EXT_texture_filter_anisotropic');
 /* ---- yükleme ---- */
 const AD=['kabuk','esya'].flatMap(g=>['renk','norm','puruz','A','B','C'].map(k=>g+'_'+k)),CIK=['cetele','siginak','on2','su'];
 const J=await(await fetch('veri/sahne.json')).json();let al=0;const top=J.bayt;
 const oku=async u=>{const r=await fetch('veri/'+u);if(!r.ok)throw new Error('Dosya yüklenemedi: '+u);if(!r.body){const b=await r.arrayBuffer();al+=b.byteLength;ilerle(al/top);return new Uint8Array(b);}const p=[];const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);al+=value.length;ilerle(kis(al/top,0,1));}return new Uint8Array(await new Blob(p).arrayBuffer());};
 const tex={};
 async function resim(ad,uz='webp'){const b=new Blob([await oku(ad+'.'+uz)],{type:'image/'+uz});let im=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(mobil&&im.width>2048){const k=await createImageBitmap(im,{resizeWidth:2048,resizeHeight:2048,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});im.close();im=k;}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);const tek=/_(puruz|C)$/.test(ad);gl.texImage2D(gl.TEXTURE_2D,0,tek?gl.R8:gl.RGBA8,tek?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,mobil?4:8);im.close();tex[ad]=t;}
 const [bin]=await Promise.all([oku('sahne.bin'),...AD.map(a=>resim(a)),...CIK.map(a=>resim(a,'png'))]);
 /* ---- ağlar ---- */
 const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,bin,gl.STATIC_DRAW);gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bin,gl.STATIC_DRAW);
 const vao=(d,tur)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const s=[16,24,32][tur],A=(i,n,t,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,true,s,d.v+o);};A(0,4,gl.UNSIGNED_SHORT,0);A(1,4,gl.BYTE,8);
  if(!tur)A(2,2,gl.UNSIGNED_SHORT,12);else{A(2,4,gl.UNSIGNED_BYTE,12);A(3,4,gl.UNSIGNED_BYTE,16);A(4,4,gl.UNSIGNED_BYTE,20);}
  if(tur===2){gl.enableVertexAttribArray(5);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,s,d.v+24);A(6,4,gl.UNSIGNED_BYTE,28);}gl.bindVertexArray(null);d.a=v;d.t=d.u32?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;};
 J.esya.forEach(d=>vao(d,0));J.cevre.forEach(d=>vao(d,1));J.kisi.forEach(d=>vao(d,2));vao(J.el,2);const bos=gl.createVertexArray();
 /* ---- ışık ızgarası ---- */
 const IZ=J.izgara,iz3=o=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,IZ.b[0],IZ.b[1],IZ.b[2]*6,0,gl.RGBA,gl.UNSIGNED_BYTE,bin.subarray(o,o+IZ.n));for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);return t;};
 const IU={tIA:iz3(IZ.A),tIB:iz3(IZ.B),uIo:IZ.olc,uIlo:IZ.lo,uIb:IZ.b,uIa:IZ.a};
 /* ---- gölge atlası: 4x2 kare, 0-5 lamba yüzleri, 6 tavan ---- */
 const GB=mobil?384:512,gt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,gt);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,GB*4,GB*2,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 const gf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,gf);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,gt,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 const bakM=(g,yon,sag,ust,t,n,f)=>{const z=yon.map(v=>-v);return mul(new Float32Array([1/t,0,0,0,0,1/t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),new Float32Array([sag[0],ust[0],z[0],0,sag[1],ust[1],z[1],0,sag[2],ust[2],z[2],0,-nok(sag,g),-nok(ust,g),-nok(z,g),1]));};
 const YZ=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,1]],[[0,1,0],[-1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,-1,0]],[[0,0,-1],[1,0,0],[0,1,0]]].map(([y,s,u])=>bakM(LAMBA,y,s,u,1,.06,7));const TV=bakM(TUP,[0,0,-1],[1,0,0],[0,1,0],2.6,.12,2.6);
 const kap=[],kix=[];{const a=12,b=9;for(let j=0;j<=b;j++)for(let i=0;i<a;i++){const h=(j/b-.5)*PI,c=Math.cos(h);kap.push(c*Math.cos(i/a*2*PI),c*Math.sin(i/a*2*PI),Math.sin(h));}for(let j=0;j<b;j++)for(let i=0;i<a;i++){const p=j*a+i,q=j*a+(i+1)%a;kix.push(p,q,p+a,q,q+a,p+a);}}
 const GA=gl.createVertexArray(),gvb=gl.createBuffer();gl.bindVertexArray(GA);{const x=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,x);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(kap),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const y=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,y);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(kix),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,gvb);gl.bufferData(gl.ARRAY_BUFFER,128*32,gl.DYNAMIC_DRAW);for(const i of[1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-1)*16);gl.vertexAttribDivisor(i,1);}}gl.bindVertexArray(null);
 const GVB=new Float32Array(128*8);
 function golgeCiz(L){let n=0;for(const c of L){if(n>=128)break;GVB.set(c,n*8);n++;}if(!n)return;gl.bindBuffer(gl.ARRAY_BUFFER,gvb);gl.bufferSubData(gl.ARRAY_BUFFER,0,GVB,0,n*8);gl.bindFramebuffer(gl.FRAMEBUFFER,gf);gl.viewport(0,0,GB*4,GB*2);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearBufferfv(gl.DEPTH,0,[1]);kul('golge');gl.bindVertexArray(GA);
  for(let i=0;i<7;i++){gl.viewport((i%4)*GB,(i>>2)*GB,GB,GB);U({uVP:i<6?YZ[i]:TV});gl.drawElementsInstanced(gl.TRIANGLES,kix.length,gl.UNSIGNED_SHORT,0,n);}gl.bindVertexArray(null);}
 const KIM=['cevre','ipek','yusuf','murat','halil','sevgi','yabanci'],BIR=new Float32Array(256);for(let i=0;i<16;i++)for(let j=0;j<4;j++)BIR[i*16+j*5]=1;const elK=new Float32Array(256);
 /* ---- programlar ---- */
 const P={};for(const[k,v,f]of[['esya',G.VS_ESYA,G.FS_ESYA],['cik',G.VS_ESYA,G.FS_CIK],['org',G.VS_ORG,G.FS_ORG],['kisi',G.VS_KISI,G.FS_ORG],['golge',G.VS_GOLGE,G.FS_GOLGE],['toz',G.VS_TOZ,G.FS_TOZ],...['HAVA','KUC','BUY','DOF','TON','SON'].map(k=>[k,G.VS_T,G['FS_'+k]])]){const p=gl.createProgram(),q=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);return o;});gl.linkProgram(p);P[k]={p,q};}
 await new Promise(r=>setTimeout(r));
 for(const k in P){const o=P[k];if(!gl.getProgramParameter(o.p,gl.LINK_STATUS))throw new Error(k+': '+gl.getProgramInfoLog(o.p)+o.q.map(s=>gl.getShaderInfoLog(s)).join());o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i);o.u[a.name]=[gl.getUniformLocation(o.p,a.name),a.type];}}
 let ak,bi;const kul=k=>{ak=P[k];bi=0;gl.useProgram(ak.p);};
 const U=o=>{for(const k in o){const u=ak.u[k],v=o[k];if(!u||v===undefined)continue;const[l,t]=u;if(t===gl.SAMPLER_2D||t===gl.SAMPLER_2D_SHADOW||t===gl.SAMPLER_3D){gl.activeTexture(gl.TEXTURE0+bi);gl.bindTexture(t===gl.SAMPLER_3D?gl.TEXTURE_3D:gl.TEXTURE_2D,v);gl.uniform1i(l,bi++);}else if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.INT)gl.uniform1i(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,v);else gl.uniformMatrix4fv(l,false,v);}};
 /* ---- hedefler ---- */
 const doku=(w,h,i,f,t,fl)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,fl);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x;};
 const hd=(w,h,tur)=>{w=Math.max(1,w|0);h=Math.max(1,h|0);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const t=tur.map((k,i)=>{const x=k?doku(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR):doku(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0);return x;});gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));return{f,t,w,h};};
 const sil=h=>{h.t.forEach(x=>gl.deleteTexture(x));if(h.z)gl.deleteTexture(h.z);gl.deleteFramebuffer(h.f);(h.rb||[]).forEach(r=>gl.deleteRenderbuffer(r));(h.x||[]).forEach(f=>gl.deleteFramebuffer(f));};
 let H=null;const MS=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
 function kur(w,h,ps){if(H&&H.w===w&&H.h===h&&H.ps===ps)return;if(H)[H.g,H.ms,H.a,H.b,H.c,H.s,...H.m,...H.y].forEach(x=>x&&sil(x));const s=ps?0:MS;H={w,h,ps};
  const g=H.g=hd(w,h,[1,0,0]);g.z=doku(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,g.z,0);
  if(s){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const rb=[gl.RGBA16F,gl.RGBA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map((k,i)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,k,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,i<3?gl.COLOR_ATTACHMENT0+i:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);return r;});gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i));
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE){g.x=[0,1,2].map(i=>{const q=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,q);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,g.t[i],0);if(!i)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,g.z,0);return q;});H.ms={f,rb,t:[]};}else{rb.forEach(r=>gl.deleteRenderbuffer(r));gl.deleteFramebuffer(f);}}
  H.a=hd(w,h,[1]);H.b=hd(w,h,[1]);H.c=hd(w,h,[0]);H.s=null;H.m=[];H.y=[];for(let i=1;i<6;i++){H.m.push(hd(w>>i,h>>i,[1]));H.y.push(hd(w>>i,h>>i,[1]));}}
 const tam=(k,h,o)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,h?h.f:null);const w=h?h.w:cv.width,y=h?h.h:cv.height;gl.viewport(0,0,w,y);kul(k);U({uV:[w,y],...o});gl.bindVertexArray(bos);gl.drawArrays(gl.TRIANGLES,0,3);};
 let kare=0;const BEYAZ=[1,1,1],SIFIR=[0,0];
 /* ---- anlık eşya: basit şekillerden ağ. parça: {s:kutu|kure|silindir|koni|halka|kapsul, k:[x,y,z] merkez, b:[x,y,z] boy, d:[x,y,z] derece, r:'#renk', m:mat|parlak|metal|kumas|isik} ---- */
 const AG=new Map();
 function agYap(ad,P){const V=[],N=[],C=[],MM=[],X=[];const MT={mat:15,parlak:9,metal:7,kumas:14,isik:31,tuy:14};
  for(const p of P){const b=p.b,o=V.length,[ax,ay,az]=(p.d||[0,0,0]).map(v=>v*PI/180),don=v=>{let[x,y,z]=v,t;t=y*Math.cos(ax)-z*Math.sin(ax);z=y*Math.sin(ax)+z*Math.cos(ax);y=t;t=x*Math.cos(ay)+z*Math.sin(ay);z=-x*Math.sin(ay)+z*Math.cos(ay);x=t;t=x*Math.cos(az)-y*Math.sin(az);y=x*Math.sin(az)+y*Math.cos(az);return[t,y,z];};
   const h=/^#?([0-9a-f]{6})$/i.exec(p.r||'')?parseInt(p.r.replace('#',''),16):0x999999,mk=p.m==='metal'?.52:p.m==='isik'?.9:1,c=[(h>>16&255)*mk,(h>>8&255)*mk,(h&255)*mk],m=MT[p.m]||15,ek=(v,n)=>{const q=don(v),k=don(nor([n[0]/(b[0]||.01),n[1]/(b[1]||.01),n[2]/(b[2]||.01)]));V.push([q[0]+p.k[0],q[1]+p.k[1],q[2]+p.k[2]]);N.push(k);C.push(c);MM.push(m);};
   if(p.s==='kutu'){for(let e=0;e<3;e++)for(const s of[-1,1]){const u=(e+1)%3,w=(e+2)%3,i=V.length;for(const[a,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,0,0],n=[0,0,0];v[e]=s*b[e]/2;v[u]=a*b[u]/2;v[w]=q*b[w]/2;n[e]=s;ek(v,n);}X.push(i,i+1,i+2,i,i+2,i+3);}continue;}
   const A=18,R=[];if(p.s==='silindir'||p.s==='koni'){const u=p.s==='koni'?.02:1;R.push([0,-1,0,-1],[1,-1,0,-1],[1,-1,1,p.s==='koni'?.5:0],[u,1,1,p.s==='koni'?.5:0],[u,1,0,1],[0,1,0,1]);}
   else if(p.s==='halka'){const r=.28;for(let j=0;j<=10;j++)for(let i=0;i<=A;i++){const f=i/A*2*PI,t=j/10*2*PI,q=1-r+r*Math.cos(t);ek([q*Math.cos(f)*b[0]/2,q*Math.sin(f)*b[1]/2,Math.sin(t)*b[2]/2],[Math.cos(t)*Math.cos(f),Math.cos(t)*Math.sin(f),Math.sin(t)]);}for(let j=0;j<10;j++)for(let i=0;i<A;i++){const q=o+j*(A+1)+i;X.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1);}continue;}
   else if(p.s==='kapsul'){const w=Math.min(b[0],b[1])/Math.max(b[2],.001),k=Math.max(0,1-w);for(let j=0;j<=12;j++){const t=(j/12-.5)*PI,s=Math.sin(t);R.push([Math.cos(t),(s*w+Math.sign(s||1)*k),Math.cos(t),s]);}}
   else for(let j=0;j<=12;j++){const t=(j/12-.5)*PI;R.push([Math.cos(t),Math.sin(t),Math.cos(t),Math.sin(t)]);}
   for(const[r,z,nr,nz]of R)for(let i=0;i<=A;i++){const f=i/A*2*PI;ek([r*Math.cos(f)*b[0]/2,r*Math.sin(f)*b[1]/2,z*b[2]/2],[nr*Math.cos(f),nr*Math.sin(f),nz]);}
   for(let j=0;j<R.length-1;j++)for(let i=0;i<A;i++){const q=o+j*(A+1)+i;X.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1);}
   if(V.length>60000)break;}
  if(!V.length)return null;const lo=[0,1,2].map(i=>Math.min(...V.map(v=>v[i]))-.001),hi=[0,1,2].map(i=>Math.max(...V.map(v=>v[i]))+.001),bf=new ArrayBuffer(V.length*32),d=new DataView(bf);
  V.forEach((v,i)=>{const o=i*32;for(let k=0;k<3;k++){d.setUint16(o+k*2,kis((v[k]-lo[k])/(hi[k]-lo[k]),0,1)*65535,true);d.setInt8(o+8+k,kis(N[i][k],-1,1)*127);d.setUint8(o+12+k,C[i][k]);}d.setUint16(o+6,MM[i],true);d.setUint8(o+15,150+105*kis((v[2]-lo[2])/.12,0,1));d.setUint8(o+28,255);});
  const e=AG.get(ad);if(e){gl.deleteBuffer(e.vb);gl.deleteBuffer(e.ib);gl.deleteVertexArray(e.a);}const a=gl.createVertexArray(),q=gl.createBuffer(),w=gl.createBuffer();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,bf,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,w);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(X),gl.STATIC_DRAW);
  [[0,4,gl.UNSIGNED_SHORT,0],[1,4,gl.BYTE,8],[2,4,gl.UNSIGNED_BYTE,12],[3,4,gl.UNSIGNED_BYTE,16],[4,4,gl.UNSIGNED_BYTE,20],[6,4,gl.UNSIGNED_BYTE,28]].forEach(([i,n,t,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,true,32,o);});gl.enableVertexAttribArray(5);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,32,24);gl.bindVertexArray(null);const r={a,vb:q,ib:w,n:X.length,lo,hi};AG.set(ad,r);return r;}
 const agSil=ad=>{const e=AG.get(ad);if(e){gl.deleteBuffer(e.vb);gl.deleteBuffer(e.ib);gl.deleteVertexArray(e.a);AG.delete(ad);}};
 // S: tarz, K: {g göz, h hedef, fov}, t: süre, I: {a lamba gücü, b tavan gücü}
 function ciz(S,K,t,I,olcek=1){
  kare++;const W=cv.width,Y=cv.height,ps=S.ps||0;let w=Math.round(W*olcek),h=Math.round(Y*olcek);if(ps){h=Math.round(Math.min(ps*Math.max(1,Y/W*.9),Y));w=Math.round(h*W/Y);}kur(w,h,ps);
  const n=.4,f=60,z=nor(sub(K.g,K.h)),x=nor(cap([0,0,1],z)),u=cap(z,x),c=1/Math.tan(K.fov/2),en=W/Y;const Vm=new Float32Array([x[0],u[0],z[0],0,x[1],u[1],z[1],0,x[2],u[2],z[2],0,-nok(x,K.g),-nok(u,K.g),-nok(z,K.g),1]),Pm=new Float32Array([c/en,0,0,0,0,c,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),VP=mul(Pm,Vm),IV=ters(VP);
  const kt=(r,k)=>r.map(v=>v*k),RA=kt(S.A,I.a).map((v,i)=>v*(I.ta?I.ta[i]:1)),RB=kt(S.B,I.b).map((v,i)=>v*(I.tb?I.tb[i]:1)),RC=S.C;
  const or={uVP:VP,uG:K.g,uT:t,uV:[w,h],uPS:ps?1:0,uRA:RA,uRB:RB,uRC:RC,uLamba:LAMBA,uTup:TUP,uMal:S.mal||0,uIsik:(S.isik??1)*(.35+.65*I.a),uDet:S.det??.5,uDol:S.dol||0,uIV:IV,uNF:[n,f],uKare:kare,tG:gt,uTv:TV,uGk:I.golge?1:0};
  if(I.golge)golgeCiz(I.golge);
  gl.bindFramebuffer(gl.FRAMEBUFFER,H.ms?H.ms.f:H.g.f);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[.5,.5,.5,0]);gl.clearBufferfv(gl.COLOR,2,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);
  const cz=d=>{gl.bindVertexArray(d.a);gl.drawElements(gl.TRIANGLES,d.n,d.t,d.i);};
  kul('esya');U({...or,uOlc:J.olc});const b0=bi;J.esya.forEach(d=>{if(d.ad!=='kabuk'&&d.ad!=='esya')return;bi=b0;const q=d.ad;U({tC:tex[q+'_renk'],tN:tex[q+'_norm'],tR:tex[q+'_puruz'],tA:tex[q+'_A'],tB:tex[q+'_B'],tD:tex[q+'_C'],uOda:q==='kabuk'&&I.oda||BEYAZ,uBmin:d.lo,uBmax:d.hi,uId:q==='kabuk'?.1:.2});cz(d);});
  kul('org');U({...or,uOlc:J.olc,uId:.3});J.cevre.forEach(d=>{U({uBmin:d.lo,uBmax:d.hi});cz(d);});
  kul('kisi');U({...or,...IU,uDol:(S.dol||0)*1.5});const b1=bi;J.kisi.forEach(d=>{const u=I.kisi&&I.kisi[d.kim];if(!u)return;kisiCiz(d,u,d.kim);});if(I.misafir)kisiCiz(I.misafir.d,I.misafir,'yabanci');function kisiCiz(d,u,kim){bi=b1;U({uBoya:u.boya||BEYAZ,uBmin:d.lo,uBmax:d.hi,uYuz:1,uNk:d.N,uHs:d.hs,'uKm[0]':u.k,'uYz[0]':u.y,uId:.3+KIM.indexOf(kim)*.12*(5/6)});cz(d);}
  if(I.el&&I.el.length){U({uBoya:BEYAZ,uYuz:0,uId:.95});let bg=0;for(const[ad,m]of I.el){const y=AG.get(ad);if(y){if(bg!==y){bg=y;U({uBmin:y.lo,uBmax:y.hi});gl.bindVertexArray(y.a);}elK.set(m,0);U({'uKm[0]':elK});gl.drawElements(gl.TRIANGLES,y.n,gl.UNSIGNED_SHORT,0);continue;}const r=J.el.par[ad];if(!r)continue;if(bg!==1){bg=1;U({uBmin:J.el.lo,uBmax:J.el.hi});gl.bindVertexArray(J.el.a);}const i=J.el.ad.indexOf(ad);elK.set(m,i*16);U({'uKm[0]':elK});gl.drawElements(gl.TRIANGLES,r[1],J.el.t,J.el.i+r[0]*2);}}
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);kul('cik');U(or);const b2=bi;J.esya.forEach(d=>{const q=d.ad.replace(/^res|\.png.*$/g,'');if(!CIK.includes(q))return;bi=b2;U({tC:tex[q],uBmin:d.lo,uBmax:d.hi,uCik:d.isik,uId:.1});cz(d);});
  const tz=S.toz||[[0,0,0,0],[0,0,0,0]];if(!ps){gl.blendFunc(gl.ONE,gl.ONE);kul('toz');U({...or,uPx:h*c*.5,uRk0:[RA[0]*tz[0][0],RA[1]*tz[0][1],RA[2]*tz[0][2],tz[0][3]],uRk1:tz[1]});gl.bindVertexArray(bos);U({uYag:I.yag||SIFIR});gl.drawArrays(gl.POINTS,0,I.yag&&I.yag[1]>0?mobil?3000:3900:1500);}
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
  if(H.ms)for(let i=0;i<3;i++){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,H.ms.f);gl.readBuffer(gl.COLOR_ATTACHMENT0+i);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,H.g.x[i]);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|(i?0:gl.DEPTH_BUFFER_BIT),gl.NEAREST);}
  const g=H.g,D={...or,tN:g.t[1],tM:g.t[2],tZ:g.z};
  tam('HAVA',H.a,{...D,tX:g.t[0],uSis:S.sis??0,uDer:S.der||0,uDerR:S.derR||[0,0,0],uYans:S.yans||0,uZ0:S.z0,uZ1:S.z1});
  let k=H.a;H.m.forEach((m,i)=>{tam('KUC',m,{tX:k.t[0],uE:i?0:(S.esik??1.2),uT:t});k=m;});for(let i=4;i--;){const y=H.y[i];tam('BUY',y,{tX:(i===3?H.m[4]:H.y[i+1]).t[0],tY:H.m[i].t[0]});}
  const od=S.dof||0,uz=Math.hypot(...sub(K.g,K.h));tam('DOF',H.b,{tX:H.a.t[0],uOd:[uz,od*uz*uz*.0011,S.tilt||0]});
  tam('TON',H.c,{...D,tX:H.b.t[0],tY:H.y[0].t[0],uPoz:S.poz,uPar:S.par??.06,uDoy:S.doy??1,uKon:S.kon??0,uSB:S.sb||0,uVin:S.vin??.6,uGo:S.go||[0,0,0],uAc:S.ac||[1,1,1]});
  gl.bindTexture(gl.TEXTURE_2D,H.c.t[0]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,ps?gl.NEAREST:gl.LINEAR);
  tam('SON',null,{...D,uV:[w,h],uEk:[W,Y],tX:H.c.t[0],tH:H.y[1].t[0],uSon:S.son||0,uGren:S.gren||0,uOr:S.or||0});
 }
 return{ciz,gl,kisiler:J.kisi,agYap,agSil,ag:AG,iz(g,h,fov,w,y){const z=nor(sub(g,h)),x=nor(cap([0,0,1],z)),u=cap(z,x),c=1/Math.tan(fov/2);return p=>{const d=sub(p,g),q=-nok(z,d);return[(nok(x,d)*c/(w/y)/q*.5+.5)*w,(.5-nok(u,d)*c/q*.5)*y,q];};}};
}
