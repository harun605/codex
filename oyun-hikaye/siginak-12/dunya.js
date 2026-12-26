// Dünyanın durumu: gün, saat, kaynaklar, sağlık, güven, ilişkiler, hafıza. Kayıt bu nesneden yazılır.
import{KIM,AD}from'./yasam.js';
const kis=(v,a,b)=>Math.min(b,Math.max(a,v));
const hep=v=>Object.fromEntries(KIM.map(k=>[k,v]));
export const YENI=()=>({surum:3,misafir:null,ruh:{},gunluk:{},geceBitti:false,seriKapali:false,son:[],isikler:null,gun:400,gece:1,saat:1230,uyku:false,kaynak:{yemek:40,su:12,yakit:14,ilac:0,pil:9},soba:true,suKesik:false,isi:17,ad:null,sayi:null,iddia:[],guven:hep(0),saglik:hep(9),iliski:{'halil-yusuf':-1,'ipek-sevgi':3,'ipek-yusuf':2,'halil-murat':1,'halil-sevgi':1},hal:{},gecUyari:false,not:[],say:{},temas:false,hafiza:[],sir:[],karar:{},esya:[],sayfa:[],gorunum:{},bitti:null,seri:0});
/** eski ya da eksik kaydı güvenle tamamlar */
export function kayitAc(s){try{const j=JSON.parse(s);if(!j||j.surum!==3||!Number.isFinite(j.gun))return null;const d=YENI();for(const k in d){const a=d[k],b=j[k];if(b===undefined)continue;if(Array.isArray(a)){if(Array.isArray(b))d[k]=b;}else if(a&&typeof a==='object'){if(b&&typeof b==='object')d[k]={...a,...b};}else if(a===null||typeof a===typeof b)d[k]=b;}return d;}catch{return null;}}
export const DILIM=s=>s<390?'gece':s<660?'sabah':s<1020?'öğle':s<1260?'akşam':'gece';
export const saatYaz=s=>{s=((s%1440)+1440)%1440;return`${String(s/60|0).padStart(2,'0')}.${String(s%60|0).padStart(2,'0')}`;};
export const cift=(a,b)=>[a,b].sort().join('-');
export const KAYNAK={yemek:['Yemek','gün'],su:['Su','gün'],yakit:['Yakıt','gün'],ilac:['İlaç','kutu'],pil:['Telsiz pili','kez']};
const SIN={yemek:90,su:40,yakit:60,ilac:12,pil:20};
export class Dunya{
 constructor(d,y){this.d=d;this.y=y;y.D=this;}
 kaynak(k,n){if(!(k in SIN)||!Number.isFinite(+n))return;this.d.kaynak[k]=kis(Math.round((this.d.kaynak[k]+ +n)*10)/10,0,SIN[k]);}
 guven(k,n){if(k in this.d.guven)this.d.guven[k]=kis(this.d.guven[k]+n,-6,6);}
 saglik(k,n){if(!(k in this.d.saglik))return;this.d.saglik[k]=kis(this.d.saglik[k]+n,k==='ipek'?1:0,10);if(this.d.saglik[k]>4&&this.d.hal[k]==='hasta')delete this.d.hal[k];}
 iliski(a,b,n){if(a===b||!KIM.includes(a)||!KIM.includes(b))return;const c=cift(a,b);this.d.iliski[c]=kis((this.d.iliski[c]||0)+n,-6,6);}
 bag(a,b){return this.d.iliski[cift(a,b)]||0;}
 kus(a,b){return this.bag(a,b)<=-3;}
 moral(k,n,g=0){const x=this.y.K[k];if(x){x.mod.moral=kis(x.mod.moral+n,-6,6);x.mod.gerilim=kis(x.mod.gerilim+g,0,8);}}
 hasta(k){return this.d.hal[k]==='hasta'||(this.d.saglik[k]??9)<=4;}
 olu(k){return this.d.hal[k]==='oldu';}
 /** saniyede bir: ısı, susuzluk ve açlığın yavaş etkisi */
 kare(dt){const d=this.d,h=d.soba&&d.kaynak.yakit>0?17+(this.sicak||0):7;d.isi+=(h-d.isi)*Math.min(1,dt/70);for(const k of KIM){if(d.isi<11)this.moral(k,-dt*.012,dt*.006);if(d.kaynak.su<=0||d.suKesik)this.moral(k,-dt*.008,dt*.004);if(d.kaynak.yemek<=0)this.moral(k,-dt*.01);}}
 /** gün biter: herkes yer, içer, yakar. Dönen satırlar deftere girer. */
 gunBitir(){const d=this.d,n=KIM.filter(k=>!this.olu(k)&&!this.y.K[k].disarida).length,L=[];this.kaynak('yemek',-n/5);if(!d.suKesik)this.kaynak('su',-n/5);if(d.soba)this.kaynak('yakit',-1);
  if(d.kaynak.yemek<=0){L.push('Yemek yok. Bugün kimse yemedi.');KIM.forEach(k=>this.saglik(k,-1.5));}else if(d.kaynak.yemek<8)L.push(`Yemek ${Math.ceil(d.kaynak.yemek)} günlük kaldı.`);
  if(d.kaynak.su<=0||d.suKesik){L.push('Su yok. Dudaklar çatladı.');KIM.forEach(k=>this.saglik(k,-2));}else if(d.kaynak.su<4)L.push(`Su ${Math.ceil(d.kaynak.su)} günlük kaldı.`);
  if(!d.soba||d.kaynak.yakit<=0){L.push(d.kaynak.yakit<=0?'Yakıt bitti. Soba soğuk.':'Soba bütün gece sönüktü.');KIM.forEach(k=>this.saglik(k,-1));}
  for(const k of KIM){if(this.olu(k))continue;if(d.saglik[k]<=4&&d.hal[k]!=='hasta'){d.hal[k]='hasta';L.push(`${AD[k]} hastalandı.`);}else if(d.hal[k]==='hasta'){if(d.kaynak.ilac>=1){this.kaynak('ilac',-1);this.saglik(k,4);L.push(`${AD[k]} ilaç aldı. Bir kutu eksildi.`);}else this.saglik(k,k==='ipek'?-.3:-.6);}else if(d.kaynak.yemek>0&&d.kaynak.su>0&&d.isi>12)this.saglik(k,.7);
   this.y.K[k].mod.gerilim*=.3;this.y.K[k].mod.moral*=.6;}
  return L;}
 hatirla(m){m=String(m||'').replace(/\s+/g,' ').trim().slice(0,170);if(!m||this.d.hafiza.includes(m))return;this.d.hafiza.push(m);if(this.d.hafiza.length>46)this.d.hafiza.splice(2,1);}
 hal(k){const d=this.d,x=this.y.K[k],m=x.mod;if(this.olu(k))return'öldü';if(x.disarida)return'sığınakta değil';const L=[];if(this.hasta(k))L.push('hasta');if(m.gerilim>4)L.push('çok korkuyor');else if(m.gerilim>2)L.push('tedirgin');if(m.moral>2)L.push('keyfi yerinde');else if(m.moral<-2)L.push('çok üzgün');else if(m.moral<-.8)L.push('morali bozuk');if(d.isi<11)L.push('üşüyor');if(d.kaynak.su<=0||d.suKesik)L.push('susuz');if(d.kaynak.yemek<=0)L.push('aç');return L.join(', ')||'sakin';}
 /** kişi kartı: kiminle nasıl */
 yakinlik(k){const L=[];for(const b of KIM){if(b===k||this.olu(b))continue;const n=this.bag(k,b);if(n<=-3)L.push([n,`${AD[b]} ile küs`]);else if(n>=3)L.push([-n,`${AD[b]} ile çok yakın`]);else if(n<=-2)L.push([n,`${AD[b]} ile arası gergin`]);}L.sort((a,b)=>a[0]-b[0]);const g=this.d.guven[k];if(this.d.temas)L.push([0,g>=3?'Sana güveniyor':g<=-3?'Sana hiç güvenmiyor':g<0?'Senden şüpheli':g>0?'Sana ısınıyor':'Seni tartıyor']);return L.map(x=>x[1]);}
}
