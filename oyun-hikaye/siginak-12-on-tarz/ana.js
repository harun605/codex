import{motor}from'./motor.js';
import{TARZ}from'./tarz.js';
const $=i=>document.getElementById(i),cv=$('c'),kis=(v,a,b)=>Math.min(b,Math.max(a,v)),q=new URLSearchParams(location.search),mobil=matchMedia('(pointer:coarse)').matches,az=matchMedia('(prefers-reduced-motion:reduce)').matches;
let no=0,M=null,olc=mobil?.8:1,kirli=true,bas=0;try{no=kis((localStorage.siginakTarz|0),0,9);}catch{}
$('sec').innerHTML=TARZ.map((t,i)=>`<button data-i="${i}"><img src="kucuk/${i+1}.jpg" alt=""><b>${i+1}</b>${t.ad}</button>`).join('');
const YER={oda:{ad:'Bütün oda',h:[0,1.5,1.27],u:9.4,y:-.07,p:.045},kesit:{ad:'Dışarıdan',h:[0,1.4,1.75],u:15.5,y:-.12,p:.1},ipek:{ad:'İpek'},yusuf:{ad:'Yusuf'},murat:{ad:'Murat'},halil:{ad:'Halil'},sevgi:{ad:'Sevgi'}};
$('kim').innerHTML=Object.entries(YER).map(([k,v])=>`<button data-k="${k}">${v.ad}</button>`).join('');
let hed={...YER.oda},K={...YER.oda,h:[...YER.oda.h]},kim='oda';
function bakis(k){kim=k;const v=YER[k],en=cv.clientWidth/cv.clientHeight||1.6;if(v.h){const dar=Math.max(1,1.45/en);hed={h:[...v.h],u:v.u*(k==='oda'?kis(dar,1,1.75):dar),y:v.y,p:v.p};if(k==='oda'&&en<1.1)hed.h[0]=.05;}else if(M){const b=M.yer[k].bas,s={ipek:-.28,yusuf:-.22,murat:.12,halil:.22,sevgi:-.3}[k];hed={h:[b[0],b[1],b[2]-.1],u:2.5*Math.max(1,1.1/en),y:s,p:.03};}
 document.querySelectorAll('#kim button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));kirli=true;}
function sec(i){no=i;const t=TARZ[i];$('ad').children[0].textContent=`${i+1}. ${t.ad}`;$('ad').children[1].textContent=t.ne;$('ad').children[2].textContent=`${t.oyun} Cihaz yükü: ${t.yuk}`;$('alt').textContent=`${t.oyun} Cihaz yükü: ${t.yuk}`;document.querySelectorAll('#sec button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));{const x=$('sec'),b=x.children[i];if(b&&x.scrollWidth>x.clientWidth+4)x.scrollTo({left:b.offsetLeft-(x.clientWidth-b.offsetWidth)/2,behavior:az?'auto':'smooth'});}try{localStorage.siginakTarz=i;}catch{}kirli=true;}
$('sec').onclick=e=>{const b=e.target.closest('button');if(b)sec(+b.dataset.i);};$('kim').onclick=e=>{const b=e.target.closest('button');if(b)bakis(b.dataset.k);};
addEventListener('keydown',e=>{if(e.target.closest('input'))return;if(e.key==='ArrowRight')sec((no+1)%10);else if(e.key==='ArrowLeft')sec((no+9)%10);});
const L=$('lam');L.onpointerdown=e=>{L.setPointerCapture(e.pointerId);bas=1;L.classList.add('bas');};L.onpointerup=L.onpointercancel=()=>{bas=0;L.classList.remove('bas');};L.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){bas=1;L.classList.add('bas');}};L.onkeyup=L.onblur=()=>{bas=0;L.classList.remove('bas');};L.oncontextmenu=e=>e.preventDefault();
/* döndürme ve yakınlaştırma */
const pt=new Map();let ar=0;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);ar=0;};cv.onpointerup=cv.onpointercancel=e=>{pt.delete(e.pointerId);ar=0;};
const zum=k=>{hed.u=kis(hed.u*k,1.1,19);};
cv.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1){hed.y=kis(hed.y-dx*.0042,-.62,.62);hed.p=kis(hed.p+dy*.0035,-.06,.5);}else if(pt.size===2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ar)zum(ar/d);ar=d;const s=hed.u*.0004;hed.h[0]=kis(hed.h[0]-dx*s,-3.4,3.4);hed.h[2]=kis(hed.h[2]+dy*s,.3,3.6);}};
cv.addEventListener('wheel',e=>{e.preventDefault();zum(Math.exp(e.deltaY*.0011));},{passive:false});
function boy(){const r=Math.min(devicePixelRatio||1,mobil?2:1.75),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}}
const goz=K=>({h:K.h,g:[K.h[0]+Math.sin(K.y)*Math.cos(K.p)*K.u,K.h[1]-Math.cos(K.y)*Math.cos(K.p)*K.u,K.h[2]+Math.sin(K.p)*K.u],fov:K.f||.42});
let son=0,ka=1,kb=1,top=0,say=0;
function dongu(z){requestAnimationFrame(dongu);if(document.hidden)return;const dt=Math.min(.1,(z-son)/1000);if(z-son<(mobil?31:15))return;son=z;boy();const s=az?1:1-Math.exp(-dt*4.2);for(const k of['u','y','p'])K[k]+=(hed[k]-K[k])*s;K.h=K.h.map((v,i)=>v+(hed.h[i]-v)*s);
 const t=az?0:z/1000,ti=az?1:1-.05*Math.max(0,Math.sin(t*17)*Math.sin(t*5.3)*Math.sin(t*2.1))-.02*Math.sin(t*31);ka+=((bas?1.75:1)-ka)*Math.min(1,dt*9);kb+=((bas?.25:1)-kb)*Math.min(1,dt*6);const a=performance.now();M.ciz(TARZ[no],goz(K),t,{a:ka*ti,b:kb},olc);
 top+=dt;if(++say===24){const o=top/24;if(o>.045&&olc>.5)olc=Math.max(.5,olc*.85);else if(o<.02&&olc<1&&!mobil)olc=Math.min(1,olc*1.08);top=say=0;}}
sec(no);
(async()=>{try{M=await motor(cv,mobil,v=>{$('yb').style.width=v*100+'%';});
 if(q.has('cek')){window.cek=(i,k,w,h,a=1)=>{cv.style.width=w+'px';cv.style.height=h+'px';cv.width=w;cv.height=h;const e=YER[k];bakis(k);if(!e.h){}const d=goz({...hed});M.ciz(TARZ[i],d,3.2,{a,b:a>1?.25:1},1);M.ciz(TARZ[i],d,3.2,{a,b:a>1?.25:1},1);return cv.toDataURL('image/png');};window.TARZ=TARZ;window.hazir=1;$('yuk').hidden=true;return;}
 bakis('oda');K={...hed,h:[...hed.h],u:hed.u*1.35};$('yuk').classList.add('git');requestAnimationFrame(dongu);
}catch(e){$('yz').textContent=e.message;console.error(e);window.hata=e.message;}})();
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('yuk').classList.remove('git');$('yb').parentNode.hidden=true;$('yz').textContent='Cihazın grafik belleği doldu. Sayfayı yenile.';});
addEventListener('resize',()=>M&&bakis(kim));
