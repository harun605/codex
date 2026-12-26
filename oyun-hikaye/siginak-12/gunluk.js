// Günlük hayat: kim ne yapar, kiminle ne konuşur. Metinler elle yazıldı.
import{KIM,AD,YER,RADYO,BORU,KAPI}from'./yasam.js';
const R=(a,b)=>a+Math.random()*(b-a),sec=L=>L[Math.random()*L.length|0];
/* ---------------- tek kişilik işler ---------------- */
// w: kişilere göre ağırlık. fn(c): c Bag. Süreler oyun saniyesi.
export const ISLER=[
 {ad:'telsiz',ne:'Telsizi kurcalıyor',w:{yusuf:7,ipek:1},yer:'telsiz',async fn(c,y){await c.yer('telsiz');c.dur('telsiz',{masa:.74});c.bak('radyo');for(let i=0;i<3;i++){await c.bekleR(3,6);y.a.ses.kadran&&y.a.ses.kadran();c.bak(Math.random()<.4?'sen':'radyo');if(Math.random()<.22)await c.soyle(sec(['Yine cızırtı.','Bir an ses var sandım.','Bu bandın sonuna geldim.']),'uzgun','radyo');}}},
 {ad:'yaz',ne:'Defterine yazıyor',w:{murat:8},yer:'sandik',async fn(c){if(!await c.otur('sandik'))return;c.dur('otur',{});c.al('defter');for(let i=0;i<4;i++){c.k.B.yazBasla(R(4,7));c.bak([c.k.x+.15,c.k.y-.35,.55]);await c.bekleR(5,8);c.bak(sec(['tavan','halil','sevgi','ipek','radyo']));await c.bekleR(1,2.4);if(Math.random()<.2)await c.soyle(sec(['Dört yüz... Dört yüz bir mi yoksa?','Bezelye, on dokuz. Dün yirmiydi.','Bunu da yazayım.']),'suphe');}}},
 {ad:'say',ne:'Konserveleri sayıyor',w:{murat:4,halil:2},yer:'raf',async fn(c){await c.yer('raf');for(const z of[1.10,.68,1.5]){c.dur('uzan',{hd:[c.k.x+R(-.2,.25),3.02,z]});c.bak([c.k.x,3.1,z]);await c.bekleR(1.6,2.6);}c.dur('ayakta');await c.bekle(.6);if(Math.random()<.6)await c.soyle(c.k.ad==='murat'?sec(['Altmış iki. Hayır, altmış bir.','Et bitiyor. Bezelye hiç bitmiyor.']):sec(['Kırk günlük. İdare edersek elli.','Sıkı tutacağız.']),'suphe');}},
 {ad:'su',ne:'Su alıyor',w:{sevgi:3,ipek:2,yusuf:2,halil:1,murat:1},yer:'su',async fn(c,y){await c.yer('su');c.dur('uzan',{hd:[2.80,.80,.72]});y.a.ses.su&&y.a.ses.su(2.8);await c.bekle(2.4);c.dur('ayakta');c.al('kupa');await c.bekle(.5);c.bak([3.1,.9,1.4]);await c.bekle(1.2);const s=c.k.ad;if(s==='sevgi'&&await c.otur('ranza1')){c.dur('otur',{});await c.bekleR(16,22);}else{await c.git(R(1.6,2.1),R(.7,1.5),Math.PI*R(.8,1.2));c.dur('ayakta');await c.bekleR(13,17);}c.al(null);}},
 {ad:'dinlen',ne:'Ranzada oturuyor',w:{sevgi:4,yusuf:1.5,halil:1,ipek:1},yer:'ranza1',async fn(c){if(!await c.otur(c.k.oturak&&/ranza/.test(c.k.oturak.ad)?c.k.oturak.ad:Math.random()<.5?'ranza1':'ranza2'))return;c.dur('otur',{kucak:Math.random()<.5});for(let i=0;i<3;i++){c.bak(sec(['ipek','radyo','halil','tavan','sen']));await c.bekleR(4,8);}}},
 {ad:'uyku',ne:'Uzanmış, dinleniyor',w:{halil:1.6,yusuf:1.4,sevgi:1.4,ipek:.7,murat:.8},yer:'yatak',async fn(c){if(!await c.yat())return;c.bak('tavan');await c.bekle(3);c.k.B.kapa=1;await c.bekleR(18,32);c.k.B.kapa=0;await c.bekle(1.5);}},
 {ad:'volta',ne:'Volta atıyor',w:{halil:5,yusuf:1.5,murat:1},yer:'cetele',async fn(c){for(let i=0;i<4;i++){await c.git(i%2?-1.0:1.35,2.66,null);await c.don(Math.PI);c.bak(sec(['kapi','sen','radyo','ipek']));await c.bekleR(.8,2.4);}}},
 {ad:'kapi',ne:'Kapıyı yokluyor',w:{halil:4},yer:'kapi',async fn(c,y){await c.yer('kapi');c.dur('cark',{hd:KAPI});c.bak(KAPI);await c.bekle(2.5);y.a.ses.demir&&y.a.ses.demir(-2.6);await c.bekle(3);c.dur('ayakta');await c.bekle(1);if(Math.random()<.6)await c.soyle(sec(['Sağlam.','Mühür yerinde.','Dört yüz gündür aynı ses.']),'notr');}},
 {ad:'soba',ne:'Sobada ısınıyor',w:{sevgi:2,murat:2,halil:1.5,yusuf:1,ipek:1},yer:'soba',async fn(c){await c.yer('soba');c.dur('isin');c.bak([-3.1,.8,.7]);await c.bekleR(8,14);}},
 {ad:'resim',ne:'Halıda resim yapıyor',w:{ipek:8},yer:'hali',async fn(c,y){await c.yer('hali');c.dur('ciz');for(let i=0;i<4;i++){c.bak([c.k.x-.2,c.k.y-.4,.02]);await c.bekleR(4,7);c.bak(sec(['yusuf','sevgi','sen','murat']));await c.bekleR(.9,1.8);if(Math.random()<.22)await c.soyle(sec(['Güneş kaç köşeliydi?','Mavi bitti. Deniz siyah olsun.','Bu da sensin, kimsen.']),'umut','kamera');}}},
 {ad:'bakresim',ne:'Duvardaki resimlere bakıyor',w:{sevgi:2,ipek:2,yusuf:1,murat:1},yer:'resimler',async fn(c){await c.yer('resimler');c.bak([1.0,3.4,1.55]);c.duygu(c.k.ad==='sevgi'?'uzgun':'umut');await c.bekleR(5,9);if(c.k.ad==='ipek'&&Math.random()<.6)await c.soyle('Buraya bir tane daha sığar.','umut');}},
 {ad:'cetele',ne:'Duvardaki çentiklere bakıyor',w:{halil:2,murat:2,yusuf:1,sevgi:1},yer:'cetele',async fn(c){await c.yer('cetele');c.bak([.2,3.4,1.7]);await c.bekle(2.4);c.dur('uzan',{hd:[.28,3.30,1.62],f:[-.2,.7,.7]});await c.bekleR(2,4);c.dur('ayakta');c.duygu('uzgun');await c.bekleR(1.5,3);}},
 {ad:'dinle',ne:'Kulağını duvara dayamış',w:{yusuf:2,ipek:1.6},yer:'duvar',async fn(c){await c.yer('duvar');c.dur('dinle');c.duygu('suphe');await c.bekleR(6,10);c.dur('ayakta');if(Math.random()<.55)await c.soyle(sec(['Boş değil gibi.','Tık yok.','Kendi kalbimi duyuyorum.']),'fisilti');}},
 {ad:'dans',ne:'Kendi kendine dans ediyor',w:{ipek:1.6},yer:'on2',async fn(c){await c.yer('on2',{dy:-.15});c.duygu('gulus');c.dur('dans');await c.bekle(R(6,9));c.dur('ayakta');}},
 {ad:'dur',ne:'Dalmış gitmiş',w:{halil:2,murat:1.5,yusuf:1.5,sevgi:1.5,ipek:.6},yer:'sol',async fn(c){const n=sec(['sol','on1','on2']);await c.yer(n,{dx:R(-.1,.1),dy:R(-.08,.08)});if(Math.random()<.5&&c.k.ad!=='ipek')c.dur('kavustur');for(let i=0;i<3;i++){c.bak(sec(['sen','radyo','tavan','kapi',...KIM.filter(k=>k!==c.k.ad)]));await c.bekleR(2.5,5);}}},
 {ad:'dertli',ne:'Başını ellerinin arasına almış',w:{sevgi:.8,murat:.8,halil:.7,yusuf:.7},yer:'sandik',moral:-1,async fn(c){if(!await c.otur(sec(['sandik','ranza2'])))return;c.duygu('uzgun');c.dur('bastut');await c.bekleR(9,15);c.dur('otur');await c.bekle(2);}},
 {ad:'alet',ne:'Alet çantasını karıştırıyor',w:{yusuf:2.5},yer:'on2',async fn(c,y){await c.git(1.42,.45,.5);c.dur('comel',{hd:[1.05,.70,.24]});c.bak([1.05,.72,.12]);for(let i=0;i<3;i++){await c.bekleR(1.5,3);y.a.ses.alet&&y.a.ses.alet(1.05);}c.dur('ayakta');await c.bekle(.8);}},
 {ad:'masada',ne:'Masada oturuyor',w:{ipek:3,murat:1.2,yusuf:1.2,sevgi:1},yer:'sandalye',async fn(c){if(!await c.otur('sandalye'))return;c.dur('otur');for(let i=0;i<3;i++){c.bak(sec(['radyo','sen','yusuf','halil']));await c.bekleR(3,7);}}}];
/* ---------------- iki kişilik konuşmalar ----------------
 k: kişiler (ilki gelir), s: [kim(0/1), söz, duygu]; son: konuşma bitince yapılacak; et: moral etkisi */
export const SOHBET=[
 {k:['ipek','yusuf'],s:[[0,'Yusuf abi, dışarıda hâlâ kedi var mıdır?','umut'],[1,'Kediler bizden akıllı. Vardır.','gulus'],[0,'Bizimki de var mıdır?','uzgun'],[1,'O en akıllısıydı.','uzgun']]},
 {k:['ipek','sevgi'],s:[[0,'Annem de senin gibi mi kokardı?','uzgun'],[1,'Nasıl kokuyorum ben?','saskin'],[0,'Sabun gibi.','gulus'],[1,'Gel buraya.','uzgun']],son:'saril',et:1},
 {k:['halil','yusuf'],s:[[0,'Kaç pil kaldı?','suphe'],[1,'On bir. Dün de on birdi.','notr'],[0,'Dün on iki dedin.','ofke'],[1,'Dün on ikiydi, bugün on bir. Öyle oluyor.','suphe']],et:-1},
 {k:['murat','halil'],s:[[0,'Halil Bey, dün kaç kaşık şeker aldınız?','suphe'],[1,'Bir.','notr'],[0,'Ben bir buçuk yazmışım.','suphe'],[1,'O zaman yarımını sil, Murat.','ofke']],et:-1},
 {k:['sevgi','halil'],s:[[0,'Tansiyonuna bakacağım, kaçma.','notr'],[1,'Bir şeyim yok benim.','notr'],[0,'Elin titriyor.','uzgun'],[1,'Soğuktan.','fisilti']]},
 {k:['yusuf','murat'],s:[[0,'Hayatın boyunca hiç yanlış topladın mı?','gulus'],[1,'Bir kere. On dört kuruş.','uzgun'],[0,'E, n’oldu?','umut'],[1,'Üç gece uyuyamadım.','notr']],et:1},
 {k:['ipek','murat'],s:[[0,'Defterde ben de var mıyım?','umut'],[1,'Her gün. “İpek çorbayı bitirmedi.”','notr'],[0,'Bugün bitirdim ama!','ofke'],[1,'Onu da yazarım.','gulus']],et:1},
 {k:['ipek','halil'],s:[[0,'Halil amca, kapı içeriden de kilitli mi?','suphe'],[1,'Kapı hepimiz için kilitli.','notr'],[0,'Ama anahtarı sende.','suphe'],[1,'Hadi, git resmini yap.','uzgun']]},
 {k:['sevgi','yusuf'],s:[[0,'Üç gündür doğru dürüst uyumadın.','uzgun'],[1,'Ya ben uyurken biri konuşursa?','korku'],[0,'Uyandırırım seni. Söz.','umut']],et:1},
 {k:['sevgi','murat'],s:[[0,'İlaç dolabını saydın mı?','fisilti'],[1,'Saydım. Yazmadım.','suphe'],[0,'Yazma. Şimdilik yazma.','korku']],et:-1},
 {k:['yusuf','ipek'],s:[[0,'Bak, bu düğme sesi inceltiyor.','umut'],[1,'Bu ne yapıyor?','umut'],[0,'Ona dokunma.','saskin'],[1,'Dokundum bile.','gulus']],et:1},
 {k:['halil','murat'],s:[[0,'Kırk gün yeter mi?','fisilti'],[1,'Beş kişiye kırk. Dört kişiye elli.','notr'],[0,'Öyle hesap yapma bir daha.','ofke'],[1,'Hesap sordunuz.','uzgun']],et:-1},
 {k:['sevgi','ipek'],s:[[0,'Saçını yeniden örelim mi?','gulus'],[1,'Acıtmadan ama.','suphe'],[0,'Hiç acıttım mı?','saskin'],[1,'Her seferinde.','gulus']],et:1},
 {k:['yusuf','halil'],s:[[0,'Anteni yukarı çeksek daha uzağı duyarız.','umut'],[1,'Yukarı dediğin yer dışarısı.','suphe'],[0,'On dakika. Sadece on dakika.','umut'],[1,'O kapıdan on dakikalığına çıkan dönmedi.','uzgun']],et:-1},
 {k:['murat','ipek'],s:[[0,'Kırmızı kalemimi gördün mü?','suphe'],[1,'Hangi kırmızı?','saskin'],[0,'Elindeki.','notr'],[1,'Bu turuncu.','gulus']],et:1},
 {k:['halil','sevgi'],s:[[0,'Çocuk çok soru soruyor.','notr'],[1,'Sormazsa kork asıl.','uzgun'],[0,'Ne diyeceğimi bilmiyorum.','fisilti'],[1,'Doğruyu söyle. Küçük harflerle.','umut']]},
 {k:['murat','sevgi'],s:[[0,'Bugün benim doğum günüm sanırım.','notr'],[1,'Sanırım mı?','saskin'],[0,'Bir gün kaymış olabilir.','uzgun'],[1,'İyi ki doğdun Murat. Kaymış da olsa.','gulus']],son:'saril',et:2},
 {k:['yusuf','sevgi'],s:[[0,'Dün rüyamda yağmur yağıyordu.','umut'],[1,'Islandın mı?','gulus'],[0,'Sırılsıklam. Uyanmak istemedim.','uzgun']]},
 {k:['ipek','yusuf'],s:[[0,'Alo de bakayım.','gulus'],[1,'Alo.','notr'],[0,'Hayır, ciddi de.','ofke'],[1,'Alo, burası Sığınak on iki. Tamam mı?','gulus'],[0,'Tamam. Duydum.','gulus']],et:1},
 {k:['halil','ipek'],s:[[0,'Asker nasıl durur, göster.','notr'],[1,'Böyle mi?','umut'],[0,'Omuzlar geride. Aferin.','gulus'],[1,'Rahat!','gulus']],et:2},
 {k:['murat','yusuf'],s:[[0,'Cızırtının da bir düzeni var mı?','suphe'],[1,'Yok. Olsa delirirdim.','notr'],[0,'Ben saydım. On yedi saniyede bir çıtlıyor.','fisilti'],[1,'Sen zaten delirmişsin.','gulus']]},
 {k:['sevgi','halil'],s:[[0,'Kapıya bakıp duruyorsun.','uzgun'],[1,'Alışkanlık.','notr'],[0,'Oğlunu mu bekliyorsun?','fisilti'],[1,'O konuyu kapattık.','ofke']],et:-1},
 {k:['ipek','murat'],s:[[0,'Dört yüz çok mu?','suphe'],[1,'Neye göre?','notr'],[0,'Ölmeye göre.','korku'],[1,'Az. Ona göre çok az.','uzgun']]},
 {k:['yusuf','ipek'],s:[[0,'Taş, kâğıt, makas?','gulus'],[1,'Kaybeden bulaşığa.','gulus'],[0,'Taş!','saskin'],[1,'Kâğıt! Kolay gelsin.','gulus']],et:2}];
// temastan sonra, dışarıdaki ses hakkında
export const SOHBET2=[
 {k:['halil','yusuf'],s:[[0,'Sinyal nereden geliyor?','suphe'],[1,'Yakından. Fazla yakından.','fisilti'],[0,'Bunu çocuğa söyleme.','ofke']],et:-1},
 {k:['ipek','sevgi'],s:[[0,'Sesi iyi birine benziyor mu?','umut'],[1,'Yorgun birine benziyor.','uzgun'],[0,'Yorgunlar kötü olmaz.','gulus']],et:1},
 {k:['murat','halil'],s:[[0,'Her sözünü yazdım.','notr'],[1,'İyi. Bir gün okuruz ona.','suphe']]},
 {k:['yusuf','murat'],s:[[0,'Arkasında hiç ses yoktu. Rüzgâr bile.','suphe'],[1,'İçeridedir.','notr'],[0,'Bizim gibi bir içeride.','fisilti']]}];
/* kart yazıları */
export const KIMLIK={halil:'61 yaşında, emekli astsubay. Kapının anahtarı onda.',sevgi:'47 yaşında, hemşire. Herkesin nabzını bilir.',murat:'38 yaşında, muhasebeci. Her şeyi deftere yazar.',yusuf:'24 yaşında. Telsizi o ayakta tutuyor.',ipek:'9 yaşında. Doğum gününü iki kez burada kutladı.'};
export const ICSES={
 halil:{notr:'Sayılar tutuyor. Şimdilik.',kotu:'Biri bizimle oynuyor.',iyi:'Bu gece kimse ağlamadı.'},
 sevgi:{notr:'Kimse bana nasıl olduğumu sormuyor.',kotu:'Ellerim titremesin yeter.',iyi:'Çocuk güldü. Yeter bana.'},
 murat:{notr:'Yazmazsam olmamış gibi olur.',kotu:'Bu sayfayı yırtabilir miyim?',iyi:'Bugünü iki satır yazacağım.'},
 yusuf:{notr:'Bir sonraki frekansta. Kesin.',kotu:'Uyursam kaçırırım.',iyi:'Bu gece bir şey olacak.'},
 ipek:{notr:'Dışarıda olsam ilk ağaca sarılırım.',kotu:'Korkmuyorum. Azıcık.',iyi:'Bugün oyun gibiydi.'}};
export const yorum=(k)=>{const m=k.mod;return m.gerilim>2?'kotu':m.moral>1?'iyi':m.moral<-1?'kotu':'notr';};
export const HAL=(k)=>{const m=k.mod;if(k.hal)return k.hal;return m.gerilim>4?'Korkmuş':m.gerilim>2?'Tedirgin':m.moral>2?'Keyfi yerinde':m.moral>.8?'İyi':m.moral<-2?'Çok üzgün':m.moral<-.8?'Morali bozuk':'Sakin';};
const MIS={su:2,dinlen:3,soba:3,bakresim:2,cetele:1.5,dur:3,masada:2,uyku:.8};
/* ---------------- yönetmen: boşa çıkanlara iş, uygun çiftlere söz verir ---------------- */
export class Gunluk{
 constructor(y,o){this.y=y;this.o=o;this.son=new Map();this.sBek=6;this.isT=new Map();this.konus=0;}
 kare(dt){const y=this.y;if(!y.serbest)return;for(const k of y.L){k.mod.gerilim=Math.max(0,k.mod.gerilim-dt*.018);k.mod.moral*=1-dt*.0016;if(k.j)continue;if((k.bekT-=dt)>0)continue;this.isVer(k);}
  if(!this.sus&&(this.sBek-=dt)<0&&this.konus<2){this.sBek=this.sohbetKur()?R(9,18):3;}}
 isVer(k){const y=this.y,t=y.a.saat(),L=[];let top=0;const D=y.D,hs=D&&D.hasta(k.ad),kus=D?KIM.filter(b=>b!==k.ad&&D.kus(k.ad,b)&&!y.K[b].disarida):[];for(const i of ISLER){let w=i.w[k.ad]||0;if(k.ad==='yabanci')w=MIS[i.ad]||0;if(hs)w=i.ad==='uyku'?9:i.ad==='dinlen'?5:i.ad==='dertli'?2:0;if(!w)continue;if(D){if(D.d.isi<12&&i.ad==='soba')w*=D.d.soba?5:0;if(D.d.suKesik&&i.ad==='su')w*=.2;if(D.d.saat>1200&&i.ad==='uyku')w*=3;for(const b of kus)w*=Math.abs(YER[i.yer].x-y.K[b].x)>2?1.5:.25;}if(i.moral&&k.mod.moral>i.moral)w*=.15;if(this.o.gece&&i.ad==='uyku')w*=6;const s=k.son[i.ad];if(s!==undefined&&t-s<75)w*=.12;
   const Y=YER[i.yer];if(/ranza|yatak|sandik|sandalye/.test(i.yer)&&(y.dolu[i.yer]||i.yer==='yatak'&&(y.dolu.ranza1||y.dolu.ranza2)||/ranza/.test(i.yer)&&y.dolu.yatak))continue;if(y.L.some(b=>b!==k&&(b.isAd===i.ad||Math.hypot(b.x-Y.x,b.y-Y.y)<.6||b.gid&&Math.hypot(b.gid.x-Y.x,b.gid.y-Y.y)<.6)))continue;L.push([i,w]);top+=w;}
  let r=Math.random()*top;for(const[i,w]of L)if((r-=w)<0){k.son[i.ad]=t;k.isAd=i.ad;y.is(k.ad,i.ne,async c=>{if(k.elde&&!['yaz'].includes(i.ad))c.al(null);k.B.duygu(k.mod.gerilim>3?'korku':k.mod.moral<-1.5?'uzgun':'notr');await i.fn(c,y);}).finally(()=>{if(!k.j)k.isAd=null;});return;}k.bekT=2;}
 sohbetKur(){const y=this.y,t=y.a.saat();const H=(this.o.temas&&Math.random()<.45?SOHBET2:SOHBET).filter(s=>{const[a,b]=s.k.map(k=>y.K[k]);if(a.disarida||b.disarida||a.cansiz||b.cansiz||y.D&&(y.D.kus(s.k[0],s.k[1])||y.D.hasta(s.k[1])&&(s.et||0)<0))return false;const u=this.son.get(s);if(u!==undefined&&t-u<900)return false;for(const k of[a,b]){if(k.sohbette||k.kan||k.elde&&k.elde.ad==='mik')return false;if(k.dur==='yatak'||k.isAd==='uyku')return false;}return!a.yol;});if(!H.length)return false;const s=sec(H);this.son.set(s,t);this.sohbet(s);return true;}
 async sohbet(s){const y=this.y,[an,bn]=s.k,A=y.K[an],B=y.K[bn];this.konus++;let bit;const son=new Promise(r=>bit=r),vars={};vars.p=new Promise(r=>vars.r=r);const otur=!!B.oturak,yazar=B.isAd==='yaz';
  // B elindeki işi bırakıp döner; oturuyorsa oturduğu yerden konuşur
  y.is(bn,`${AD[an]} ile konuşuyor`,async c=>{B.sohbette=true;if(!otur){if(['ciz','telsiz'].includes(B.dur)===false)c.dur('ayakta');}else c.dur('otur',{});await Promise.race([vars.p,y.a.bekle(14)]);c.b();if(s.son==='saril'&&B.oturak){await c.kalk();c.dur('ayakta');await c.donBak(an);}else if(!otur&&B.dur!=='ciz'){c.dur('ayakta');await c.donBak(an);}else c.bak(an);await Promise.race([son,y.a.bekle(40)]);c.b();await c.bekle(.6);}).catch(()=>{});
  B.isAd='sohbet';const jb=B.j;
  try{await y.is(an,`${AD[bn]} ile konuşuyor`,async c=>{A.sohbette=true;A.isAd='sohbet';if(A.elde&&A.elde.ad!=='defter')c.al(null);if(!await c.yanina(bn))return;vars.r();await c.bekle(.5);
    for(const[i,m,d]of s.s){if(B.j!==jb)return;const k=i?bn:an,kr=i?an:bn;y.K[kr].B.bak(y.basi(k),.1);await y.soz(k,m,d,kr,c.j);if(Math.random()<.35)y.K[kr].B.basSalla(d==='uzgun'||d==='suphe'?0:1);await c.bekleR(.15,.7);}
    if(B.j!==jb)return;if(s.son==='saril'&&!B.oturak){if(await c.yanina(bn,.62)&&!B.kan)await sarilma(y,c,B);}
    if(y.D)y.D.iliski(an,bn,(s.et||0)*.3+(s.son==='saril'?.5:0));for(const k of[A,B]){k.mod.moral+=(s.et||0)*.6;if((s.et||0)<0)k.mod.gerilim+=.4;}});}catch{}
  finally{this.konus--;bit();vars.r();A.isAd=null;if(B.j===jb||!B.j)B.isAd=null;}}
}
export async function sarilma(y,c,B,sn=3.6){const A=c.k,d=Math.hypot(A.x-B.x,A.y-B.y)||1,h=.40*(A.d.S+B.d.S)/2;A.yakinIzin=B.ad;B.yakinIzin=A.ad;const ux=(A.x-B.x)/d,uy=(A.y-B.y)/d,mx=(A.x+B.x)/2,my=(A.y+B.y)/2;B.dur='saril';B.o={es:A.v};c.dur('saril',{es:B.v});const a=Math.atan2(ux,-uy);
 const g=(k,s,r)=>new Promise(q=>{k.kan={x0:k.x,y0:k.y,a0:k.v.kok.a,x1:mx+ux*s*h/2,y1:my+uy*s*h/2,a1:r,sr:.8,t:0,r:q};});await Promise.all([g(A,1,a),g(B,-1,a+Math.PI)]);A.B.duygu('uzgun');A.B.kapa=.9;B.B.kapa=.9;await y.a.bekle(sn);A.B.kapa=B.B.kapa=0;for(const k of[A,B]){if(k.dur==='saril'){k.dur='ayakta';k.o={};}k.mod.moral+=1;k.mod.gerilim=Math.max(0,k.mod.gerilim-1.2);}
 const e=(k,s,r)=>new Promise(q=>{k.kan={x0:k.x,y0:k.y,a0:r,x1:k.x+ux*s*.17,y1:k.y+uy*s*.17,a1:r,sr:.7,t:0,r:q};});await Promise.all([e(A,1,a),e(B,-1,a+Math.PI)]);A.yakinIzin=B.yakinIzin=null;c.b();}
