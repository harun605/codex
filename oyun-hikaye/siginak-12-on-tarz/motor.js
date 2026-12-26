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
 const vao=(d,org)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const s=org?24:16,A=(i,n,t,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,true,s,d.v+o);};A(0,4,gl.UNSIGNED_SHORT,0);A(1,4,gl.BYTE,8);if(org){A(2,4,gl.UNSIGNED_BYTE,12);A(3,4,gl.UNSIGNED_BYTE,16);A(4,4,gl.UNSIGNED_BYTE,20);}else A(2,2,gl.UNSIGNED_SHORT,12);gl.bindVertexArray(null);d.a=v;d.t=d.u32?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;};
 J.esya.forEach(d=>vao(d));J.org.forEach(d=>vao(d,1));const bos=gl.createVertexArray();
 const KIM=['cevre','ipek','yusuf','murat','halil','sevgi'],yer=Object.fromEntries(J.org.filter(d=>d.bas).map(d=>[d.kim,d]));
 /* ---- programlar ---- */
 const P={};for(const[k,v,f]of[['esya',G.VS_ESYA,G.FS_ESYA],['cik',G.VS_ESYA,G.FS_CIK],['org',G.VS_ORG,G.FS_ORG],['toz',G.VS_TOZ,G.FS_TOZ],...['HAVA','KUC','BUY','DOF','TON','SON'].map(k=>[k,G.VS_T,G['FS_'+k]])]){const p=gl.createProgram(),q=[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].map(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);return o;});gl.linkProgram(p);P[k]={p,q};}
 await new Promise(r=>setTimeout(r));
 for(const k in P){const o=P[k];if(!gl.getProgramParameter(o.p,gl.LINK_STATUS))throw new Error(k+': '+gl.getProgramInfoLog(o.p)+o.q.map(s=>gl.getShaderInfoLog(s)).join());o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i);o.u[a.name]=[gl.getUniformLocation(o.p,a.name),a.type];}}
 let ak,bi;const kul=k=>{ak=P[k];bi=0;gl.useProgram(ak.p);};
 const U=o=>{for(const k in o){const u=ak.u[k],v=o[k];if(!u||v===undefined)continue;const[l,t]=u;if(t===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+bi);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,bi++);}else if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.INT)gl.uniform1i(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,v);else gl.uniformMatrix4fv(l,false,v);}};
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
 let kare=0;
 // S: tarz, K: {g göz, h hedef, fov}, t: süre, I: {a lamba gücü, b tavan gücü}
 function ciz(S,K,t,I,olcek=1){
  kare++;const W=cv.width,Y=cv.height,ps=S.ps||0;let w=Math.round(W*olcek),h=Math.round(Y*olcek);if(ps){h=Math.round(Math.min(ps*Math.max(1,Y/W*.9),Y));w=Math.round(h*W/Y);}kur(w,h,ps);
  const n=.4,f=60,z=nor(sub(K.g,K.h)),x=nor(cap([0,0,1],z)),u=cap(z,x),c=1/Math.tan(K.fov/2),en=W/Y;const Vm=new Float32Array([x[0],u[0],z[0],0,x[1],u[1],z[1],0,x[2],u[2],z[2],0,-nok(x,K.g),-nok(u,K.g),-nok(z,K.g),1]),Pm=new Float32Array([c/en,0,0,0,0,c,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]),VP=mul(Pm,Vm),IV=ters(VP);
  const kt=(r,k)=>r.map(v=>v*k),RA=kt(S.A,I.a),RB=kt(S.B,I.b),RC=S.C;
  const or={uVP:VP,uG:K.g,uT:t,uV:[w,h],uPS:ps?1:0,uRA:RA,uRB:RB,uRC:RC,uLamba:LAMBA,uTup:TUP,uMal:S.mal||0,uIsik:(S.isik??1)*(.35+.65*I.a),uDet:S.det??.5,uDol:S.dol||0,uIV:IV,uNF:[n,f],uKare:kare};
  gl.bindFramebuffer(gl.FRAMEBUFFER,H.ms?H.ms.f:H.g.f);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.COLOR,1,[.5,.5,.5,0]);gl.clearBufferfv(gl.COLOR,2,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);
  const cz=d=>{gl.bindVertexArray(d.a);gl.drawElements(gl.TRIANGLES,d.n,d.t,d.i);};
  kul('esya');U({...or,uOlc:J.olc});const b0=bi;J.esya.forEach(d=>{if(d.ad!=='kabuk'&&d.ad!=='esya')return;bi=b0;const q=d.ad;U({tC:tex[q+'_renk'],tN:tex[q+'_norm'],tR:tex[q+'_puruz'],tA:tex[q+'_A'],tB:tex[q+'_B'],tD:tex[q+'_C'],uBmin:d.lo,uBmax:d.hi,uId:q==='kabuk'?.1:.2});cz(d);});
  kul('org');U({...or,uOlc:J.olc});J.org.forEach(d=>{const i=KIM.indexOf(d.kim);U({uBmin:d.lo,uBmax:d.hi,uKisi:d.bas?[d.bas[0],d.bas[1],d.ust,i]:[0,0,0,0],uId:.3+i*.12});cz(d);});
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);kul('cik');U(or);J.esya.forEach(d=>{const q=d.ad.replace(/^res|\.png.*$/g,'');if(!CIK.includes(q))return;bi=0;U({tC:tex[q],uBmin:d.lo,uBmax:d.hi,uCik:d.isik,uId:.1});cz(d);});
  const tz=S.toz||[[0,0,0,0],[0,0,0,0]];if(!ps){gl.blendFunc(gl.ONE,gl.ONE);kul('toz');U({...or,uPx:h*c*.5,uRk0:[RA[0]*tz[0][0],RA[1]*tz[0][1],RA[2]*tz[0][2],tz[0][3]],uRk1:tz[1]});gl.bindVertexArray(bos);gl.drawArrays(gl.POINTS,0,1500);}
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
 return{ciz,yer,gl};
}
