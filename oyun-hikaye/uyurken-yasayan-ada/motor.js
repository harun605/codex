/*
 * motor.js: "Uyurken yaşayan ada"nın tarih motoru.
 *
 * Kurallar KONTRAT.md dosyasında. Kısaca:
 *  - Klasik script, DOM yok, saat yok. Dışarıya yalnız globalThis.Motor açılır.
 *  - Bütün rastgelelik dunya.ic.r içindeki tam sayılı üreteçten gelir; dünya her an
 *    JSON'a çevrilip geri okunabilir ve kaldığı yerden aynen sürer.
 *  - Harita dünyanın içinde durmaz, tohumdan yeniden kurulur ve önbelleğe alınır.
 *
 * Dosyanın düzeni:
 *   1. Sayı üreteci ve Türkçe ekler
 *   2. Ad havuzları
 *   3. Harita
 *   4. Metin kalıpları (tarihin sesi)
 *   5. Nüfus, köyler, halklar, savaşlar, icatlar
 *   6. Olay yöneticisi, büyük sır, müdahaleler
 *   7. Özet ve dışa açılan yüz
 */
(function () {
  'use strict';

  const W = 80, H = 112, DENIZ = 0.35;

  // ------------------------------------------------------------------
  // 1. Sayı üreteci ve Türkçe ekler
  // ------------------------------------------------------------------

  function karma(a, b, c) {
    let h = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B)
      ^ Math.imul((b + 0x7F4A7C15) | 0, 0xC2B2AE35)
      ^ Math.imul((c + 0x165667B1) | 0, 0x27D4EB2F);
    h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D);
    h ^= h >>> 12; h = Math.imul(h, 0x297A2D39);
    h ^= h >>> 15;
    return h >>> 0;
  }

  // Tohum hangi tam sayı olursa olsun (2^32'den büyük de olabilir) 32 bite iner.
  function tohumKar(tohum, tuz) {
    let n = Math.floor(Number(tohum));
    if (!isFinite(n)) n = 0;
    const eksi = n < 0 ? 1 : 0;
    n = Math.abs(n);
    return karma(n >>> 0, Math.floor(n / 4294967296) >>> 0, tuz + eksi * 7919) | 0;
  }

  // Mulberry32. Durum nesnenin ic.r alanında; 0 .. 2^32-1 arası tam sayı döner.
  function zar(d) {
    let t = (d.ic.r = (d.ic.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  const tam = (d, a, b) => a + zar(d) % (b - a + 1);
  const sans = (d, yuzde) => zar(d) % 1000 < yuzde * 10;
  const birini = (d, dizi) => dizi[zar(d) % dizi.length];
  const kirp = (n, a, b) => (n < a ? a : n > b ? b : n);

  function agirlikliSec(d, dizi, agirlik) {
    let toplam = 0;
    const a = dizi.map((e) => { const v = Math.max(0, Math.round(agirlik(e) * 100)); toplam += v; return v; });
    if (toplam <= 0) return null;
    let r = zar(d) % toplam;
    for (let i = 0; i < dizi.length; i++) { r -= a[i]; if (r < 0) return dizi[i]; }
    return dizi[dizi.length - 1];
  }

  // --- harfler ---
  const KALIN = 'aıouâû', DUZ_DAR = { a: 'ı', 'ı': 'ı', 'â': 'ı', e: 'i', i: 'i', 'î': 'i', o: 'u', u: 'u', 'û': 'u', 'ö': 'ü', 'ü': 'ü' };
  const SERT = 'fstkçşhp';
  const kucukHarf = (h) => (h === 'I' ? 'ı' : h === 'İ' ? 'i' : h.toLowerCase());
  const buyukHarf = (h) => (h === 'i' ? 'İ' : h === 'ı' ? 'I' : h.toUpperCase());
  const kucuk = (s) => { let r = ''; for (const h of s) r += kucukHarf(h); return r; };
  const buyuk = (s) => { let r = ''; for (const h of s) r += buyukHarf(h); return r; };
  const ilkBuyuk = (s) => (s ? buyukHarf(s[0]) + s.slice(1) : s);

  // Başlıkta her sözcük büyük başlar, bağlaçlar hariç.
  const KUCUK_KALAN = { ve: 1, ile: 1, de: 1, da: 1, mi: 1, 'mı': 1, mu: 1, 'mü': 1, ki: 1, ya: 1 };
  const baslikYap = (s) => s.split(' ').map((k, i) => {
    if (i > 0 && KUCUK_KALAN[k.replace('?', '')]) return k;
    return k[0] === '“' ? '“' + ilkBuyuk(k.slice(1)) : ilkBuyuk(k);
  }).join(' ');

  function sonUnlu(s) {
    for (let i = s.length - 1; i >= 0; i--) if (DUZ_DAR[s[i]]) return s[i];
    return 'e';
  }
  const unluMu = (h) => DUZ_DAR[h] !== undefined;
  function heceSay(s) { let n = 0; for (const h of s) if (unluMu(h)) n++; return n; }

  // Kalın ünlüyle bitip ince ek alan sözcükler ile yumuşaması kurala uymayanlar.
  const INCE = { saat: 1, harf: 1, hayal: 1, kalp: 1 };
  const YUMUSAK = { 'kâğıt': 'kâğıd', cep: 'ceb', kilit: 'kilid', 'söğüt': 'söğüd', armut: 'armud', renk: 'reng', kap: 'kab', kalp: 'kalb', burun: 'burn' };
  const YUMUSAMAZ = { sepet: 1, bisiklet: 1, somun: 1 };

  // Sonunda iyelik eki taşıyan sözcükler: "Tuzburnu'na", "balık ağını".
  const IYELIK_SON = /(burnu|ağzı|dağı|deresi|köprüsü|savaşı|bayramı|yasası)$/;
  const IYELIK_SOZ = /(^|\s)(ağı|ocağı|tavası|tezgâhı|güvercini|kemeri|tahtası|şurubu|kazanı|feneri|kutusu|fıçısı|gölü|ormanı|çayı|ırmağı|koyu|korusu|tepesi|günü|kulesi|okulu|şenliği|barışı|gazetesi|çorbası|böreği|dolması|ezmesi|turşusu|tatlısı|kavurması|pilavı|köftesi|ekmeği|ağacı|saati|taşı|çiti|kuyusu|şapkası|ütüsü|çanı|itme|makinesi|düdüğü|kaşığı|merdiveni|kapanı|sandalyesi|yastığı|şemsiyesi|terliği|küreği|kepçesi|çevirici|çantası|aynası|horozu)$/;
  const iyelikMi = (s) => IYELIK_SON.test(s) || (IYELIK_SOZ.test(s) && s.indexOf(' ') >= 0);

  const ZINCIR = {
    deki: ['de', 'ki'], liler: ['li', 'ler'], lilerin: ['li', 'ler', 'in'], lilere: ['li', 'ler', 'e'],
    lileri: ['li', 'ler', 'i'], lilerden: ['li', 'ler', 'den'], lilerle: ['li', 'ler', 'le'], lilerde: ['li', 'ler', 'de'],
    lerin: ['ler', 'in'], lere: ['ler', 'e'], leri: ['ler', 'i'], lerden: ['ler', 'den'], lerle: ['ler', 'le'],
    sini: ['si', 'i'], sinin: ['si', 'in'], sine: ['si', 'e'], sinde: ['si', 'de'], sinden: ['si', 'den'], siyle: ['si', 'le'],
  };
  const KESMESIZ = { dahi: 1, li: 1, ler: 1, siz: 1, lik: 1 };

  // Tek bir eki, verilen köke göre biçimlendirir.
  function tekEk(kok, kod, iyelik, ince) {
    const son = kok[kok.length - 1], unluyle = unluMu(son);
    let u = sonUnlu(kok);
    if (ince) u = u === 'a' ? 'e' : 'ü';
    const dar = DUZ_DAR[u], gen = KALIN.indexOf(u) >= 0 ? 'a' : 'e';
    const sert = SERT.indexOf(son) >= 0;
    switch (kod) {
      case 'in': return (unluyle ? 'n' : '') + dar + 'n';
      case 'i': return (unluyle ? (iyelik ? 'n' : 'y') : '') + dar;
      case 'e': return (unluyle ? (iyelik ? 'n' : 'y') : '') + gen;
      case 'de': return (iyelik && unluyle ? 'nd' : sert ? 't' : 'd') + gen;
      case 'den': return (iyelik && unluyle ? 'nd' : sert ? 't' : 'd') + gen + 'n';
      case 'le': return (unluyle ? 'y' : '') + 'l' + gen;
      case 'li': return 'l' + dar;
      case 'siz': return 's' + dar + 'z';
      case 'ler': return 'l' + gen + 'r';
      case 'si': return (unluyle ? 's' : '') + dar;
      case 'dir': return (sert ? 't' : 'd') + dar + 'r';
      case 'ydi': return (unluyle ? 'yd' : sert ? 't' : 'd') + dar;
      case 'ki': return 'ki';
      case 'dahi': return ' d' + gen; // ayrı yazılan de/da
      default: throw new Error('bilinmeyen ek: ' + kod);
    }
  }

  // tip: 'ozel' kesme alır, 'halk' ve 'cins' almaz; 'cins' yumuşar.
  function ekle(ad, kod, tip) {
    if (!kod) return ad;
    const zincir = ZINCIR[kod] || [kod];
    let kok = kucuk(ad), iyelik = iyelikMi(kok);
    const sonSoz = kok.slice(kok.lastIndexOf(' ') + 1);
    let ince = tip === 'cins' && !!INCE[sonSoz];
    let govde = ad, ek = '';
    for (let i = 0; i < zincir.length; i++) {
      const k = zincir[i];
      if (k === 'si' && i === 0 && iyelik) continue; // "balık ağı" zaten iyelikli
      const parca = tekEk(kok, k, iyelik, ince);
      if (i === 0 && tip === 'cins' && unluMu(parca[0]) && !unluMu(kok[kok.length - 1])) {
        const yumusak = yumusat(sonSoz);
        if (yumusak !== sonSoz) govde = ad.slice(0, ad.length - sonSoz.length) + (ad[ad.length - sonSoz.length] === sonSoz[0] ? yumusak : ilkBuyuk(yumusak));
      }
      ek += parca; kok += parca; ince = false;
      iyelik = k === 'si';
    }
    return govde + (tip === 'ozel' && !KESMESIZ[zincir[0]] ? "'" : '') + ek;
  }

  function yumusat(s) {
    if (YUMUSAK[s]) return YUMUSAK[s];
    if (YUMUSAMAZ[s] || heceSay(s) < 2 || !unluMu(s[s.length - 2])) return s;
    const son = s[s.length - 1], bas = s.slice(0, -1);
    return son === 'k' ? bas + 'ğ' : son === 'ç' ? bas + 'c' : son === 'p' ? bas + 'b' : s;
  }

  // --- sayılar ---
  const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  function sayiYaz(n) {
    if (n === 0) return 'sıfır';
    const p = [];
    const bin = Math.floor(n / 1000), yuz = Math.floor(n / 100) % 10;
    if (bin) p.push(bin === 1 ? 'bin' : sayiYaz(bin) + ' bin');
    if (yuz) p.push(yuz === 1 ? 'yüz' : BIRLER[yuz] + ' yüz');
    if (Math.floor(n / 10) % 10) p.push(ONLAR[Math.floor(n / 10) % 10]);
    if (n % 10) p.push(BIRLER[n % 10]);
    return p.join(' ');
  }
  // 100'den küçükse yazıyla, değilse rakamla.
  const sayiKisa = (n) => (n < 100 ? sayiYaz(n) : binlik(n));
  function binlik(n) {
    const s = String(n); let r = '';
    for (let i = 0; i < s.length; i++) { if (i && (s.length - i) % 3 === 0) r += '.'; r += s[i]; }
    return r;
  }
  // "112'de", "190'da", "140'ta": ek, sayının okunuşuna uyar.
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu', 'Onuncu'];
  function yilEk(n, kod) {
    if (!kod) return String(n);
    const okunus = sayiYaz(n), son = okunus.slice(okunus.lastIndexOf(' ') + 1);
    let kok = son, ek = '';
    for (const k of ZINCIR[kod] || [kod]) { const p = tekEk(kok, k, false, false); ek += p; kok += p; }
    return n + "'" + ek;
  }

  // ------------------------------------------------------------------
  // 2. Ad havuzları (hepsi uydurma)
  // ------------------------------------------------------------------
  const boluk = (s) => s.split(',').map((e) => e.trim()).filter(Boolean);

  const KISI_ADLARI = boluk(`Benek, Yosun, Çakıl, Kırpık, Sümbül, Fındık, Kekik, Poyraz, Lodos, Ceviz, Pırtık, Gıcır, Tıngır,
    Boncuk, Düğme, Nane, Reyhan, Safran, Susam, Çörek, Lokum, Pelte, Tarhana, Bulgur, Kuskus, Ayaz, Kırağı, Bulut, Boran,
    Çisem, Tıfıl, Zembil, Kepir, Hoşaf, Zırnık, Çember, Pervane, Çomak, Mandal, Sakız, Tokmak, Tırmık, Çapa, Kandil, Fitil,
    Çıra, Köz, Tütsü, Zerde, Revani, Aşure, Keşkek, Erişte, Tarçın, Karanfil, Zencefil, Sumak, Çemen, Mahlep, Ihlamur, Ardıç,
    Kestane, Palamut, Ahlat, Alıç, Muşmula, Kızılcık, İğde, Hünnap, Böğürtlen, Çağla, Vişne, Turna, Kumru, Bıldırcın, Serçe,
    İspinoz, Saka, Yelve, Sığırcık, İbibik, Karabatak, Lüfer, İstavrit, Kefal, Zargana, Barbun, Mercan, Midye, Çinekop,
    Uskumru, Tirsi, İzmarit, Pavurya, Samur, Sansar, Gelincik, Porsuk, Köstebek, Kirpi, Tombak, Kalay, Bakraç, Güğüm, İbrik,
    Maşrapa, Kevgir, Oklava, Sini, Tepsi, Çuval, Heybe, Urgan, Kınnap, Çengel, Kanca, Dümen, Pruva, Güverte, Martaval,
    Gırgır, Şamata, Curcuna, Patırtı, Tıkırtı, Mırıltı, Pıtrak, Devedikeni, Ebegümeci, Semizotu, Kuzukulağı, Madımak,
    Dilber, Nazlı, Kısmet, Sevinç, Gülizar, Menevşe, Nergis, Zambak, Yonca, Çiriş, Kenger, Bıdık, Zıpır, Cimcime,
    Afacan, Tekir, Sarman, Pamuk, Duman, Karabaş, Boncukçu, Kösele, Tiftik, Keçe, Kilim, Yorgan, Sofra, Kepenek`);

  const LAKAPLAR = boluk(`Uykusuz, Sabırsız, Haklı, İnatçı, Aceleci, Geç Kalan, Dört Parmak, Uzun, Kısa, Sessiz, Gür Sesli, Unutkan,
    Tek Terlikli, Hep Aç, Yalınayak, Çok Bilmiş, Az Konuşan, İki Kere Düşünen, Erken Kalkan, Kararsız, Şüpheci, Çilli, Kepçe Kulak,
    Ters Yürüyen, Hıçkıran, Horlayan, Islık Çalan, Eli Açık, Gözü Tok, Son Gülen, Hep Haklı, Kapı Çarpan, Tuzsuz, Borçlu, Yarım,
    Alıngan, Küskün, Kaygılı, Neşeli, Dalgın, Meraklı, Sakar, Titiz, Pinti, Cömert, Kurnaz, Saf, Kambur, Sivri Dilli, Tok Sesli,
    Üşüyen, Terleyen, Kaşınan, Beklenen, Beklenmeyen, Yanlış Anlaşılan, Yolunu Şaşıran, Tavuktan Korkan, Uyurgezer, Vazgeçmeyen,
    Hemen Vazgeçen, Sayı Sayan, Kendi Kendine Konuşan, Yağmurda Yürüyen, Çorbasız, İki Şapkalı, Kırık Testi, Sarı Çizmeli,
    Kestirmeci, Öksüren, Gölgesiz, Tartışmasız, Nezaketli, Lafını Bitirmeyen, Sonradan Gelen, Yarın Yapan`);

  const KOY_ADLARI = boluk(`Tuzköy, Kumruca, Yelkovan, Taşlıca, Karabayır, Eğridere, Sazlıca, Çanaklı, Uykuluk, Yanıkkale, Ördekli, Ahlatlı,
    Kırkmerdiven, Dibekli, Gökçedam, Rüzgârlı, Yarımtepe, Balıkağzı, Değirmenli, Üçincir, Kuşkonmaz, Ballıca, Soğancık,
    Kuşburnu, Çorbalı, Tersyaka, Dümbelek, Kazankaya, Sarıkepçe, Yosunlu, Martılık, İğdeli, Çakıllı, Kabakdere, Kütüklü,
    Yamukçatı, Tenekeli, Çıngırak, Gıcırtılı, Bıldırcınlı, Oluklu, Fenerli, Yalıçapan, Mavikapı, Dörtyelken, Tavukçukur, Kepekli,
    Zeytinlik, Turnalı, Sislice, Kuytuca, Eğribaca, Çömlekli, Topalkaya, Esintili, Karaincir, Gümüşkazan, Ayranlı,
    Kestaneli, Şapkalı, Mırıltılı, Yediçınar, Bozkepez, Kaşıklı, Limonca, Salyangoz, Çatalyol, Sakızlı, Deliktaş, Bakraçlı,
    Akçakum, Kirpikli, Dağarcık, Yongalı, Pamukçayır, Kurukuyu, Üstükapalı, Azıcık, Nerdeyse, Şuracık, Birazdan,
    Kargalı, Güvercinlik, Sepetli, Pekmezli, Tandırlı, Ocakbaşı, Heybeli, Çekirdekli, Kovanlı, Bademce, Dikenli, Samanlı,
    Pabuçlu, Gölgelik, Yankılı, Tıngırtı, Hışırtılı, Lodosluk, Kürekli, Oymaktaş, Ortancalı, Sümbüllü, Yoncalı, Kıvrımca`);


  // Köye ad verirken kuruluş hikâyesine uyan küçük havuzlar.
  const KUSKUN_ADLARI = boluk('Küsköy, Darılca, Yeterköy, Başkayer, Uzakça, Gittikgeldik, Selamsız, Kapıçarpan');
  const INAT_ADLARI = boluk('Olurköy, İnatlı, Demedimmi, Bakköy, Tamdaburası, Gördünmü');

  const HALK_ADLARI = boluk(`Kepçeliler, Martıgiller, Çorbacılar, Lodoslular, Ters Yakalılar, Sandalcılar, Uykucular, Kazancılar,
    Tuzcular, Yıldızsayanlar, Kürekçiler, Sepetçiler, Rüzgârlılar, Çıngıraklılar, Fısıldayanlar, Dikenliler, Turnacılar, Kumcular,
    Çanakçılar, Şapkalılar, Merdivenliler, Pabuçsuzlar, Kovalılar, Sisliler, Kestaneliler, Bacalılar, İkindiciler, Halatçılar,
    Balcılar, Sarkaçlılar, Uçurtmacılar, Yamalılar, Çekirdekçiler, Geç Uyananlar, Düğmeciler, Fenerliler, Hırkalılar, Oltacılar,
    Tıkırtılılar, Keçeciler, Ayçiçekliler, Bozulmayanlar, Sabahçılar, Tokmaklılar, Terazililer, Güveççiler, Yankılılar,
    Dalgacılar, Pusulasızlar, Mırıldananlar, Kabakçılar, Ortancalılar, Zilliler, Bekleyenler, Kıyıcıklılar, Peşkirliler`);

  const INANCLAR = [
    // ad, kuruluş cümlesi
    { ad: 'Kutsal Kaşık', m: '{koy|li} {kisi} tarlada parlak bir kaşık buldu ve üç gün konuşmadı. Konuşmaya başladığında {halk} artık Kutsal Kaşık\'a inanıyordu.' },
    { ad: 'Suskun Kuyu', m: '{koy|li} {kisi} kuyuya bütün dertlerini anlattı, kuyu sözünü hiç kesmedi. {halk} bunu daha önce kimseden görmediği için Suskun Kuyu\'ya inandı.' },
    { ad: 'Sabırlı Kaplumbağa', m: 'Yolun ortasında duran bir kaplumbağa yüzünden {koy|de} üç gün kimse işe gidemedi. {halk} bunda bir bilgelik gördü ve Sabırlı Kaplumbağa\'ya inanmaya başladı.' },
    { ad: 'Büyük Esneme', m: '{kisi}, dünyanın büyük bir esnemeyle başladığını anlattı. Anlatırken bütün {koy} esnedi; {halk} bunu kanıt saydı.' },
    { ad: 'Dokuzuncu Dalga', m: '{kisi} kıyıda dalga saydı, dokuzuncusu terliğini götürdü. {halk} o günden beri Dokuzuncu Dalga\'ya hem inanıyor hem kızgın.' },
    { ad: 'Yarım Ekmek', m: '{koy|de} sofrada hep yarım ekmek arttığı fark edildi. {halk} bunun bir işaret olduğuna karar verdi, artık bütün ekmek pişirmiyor.' },
    { ad: 'Ocaktaki Kedi', m: '{koy|de} bir kedi yanan ocağın yanından altı ay kalkmadı. {halk} Ocaktaki Kedi\'ye inandı; kedi durumu yadırgamadı.' },
    { ad: 'Ters Rüzgâr', m: '{kisi} üç yıl boyunca rüzgâra karşı yürüdü ve vardığı yeri kimseye söylemedi. {halk} Ters Rüzgâr\'a inanmaya başladı.' },
    { ad: 'Gökteki Çatlak', m: '{kisi} şimşeğe bakıp göğün çatladığını ilan etti. {halk} çatlak büyümesin diye artık yüksek sesle hapşırmıyor.' },
    { ad: 'Uyuyan Taş', m: '{koy|deki} yuvarlak bir taşın uyuduğuna karar verildi. {halk} uyandırmamak için yanından parmak ucunda geçiyor.' },
    { ad: 'Tekrar Eden Horoz', m: '{koy|in} horozu aynı cümleyi her sabah tekrarlıyordu. {halk} bunun önemli olduğunu düşündü ve horozun ne dediğini aramaya başladı.' },
    { ad: 'Üç Buçuk Sütun', m: '{koy|deki} tapınağın dördüncü sütununa taş yetmedi. {halk} artık Üç Buçuk Sütun\'a inanıyor ve eksikliğin bilerek bırakıldığını söylüyor.' },
    { ad: 'Kayıp Çorap', m: '{kisi} yıkanan çorapların tekinin nereye gittiğini sordu, kimse cevap veremedi. {halk} böylece Kayıp Çorap\'a inanmaya başladı.' },
    { ad: 'Dönen Merdiven', m: '{kisi} rüyasında hiç bitmeyen bir merdiven çıktı, yorgun uyandı. {halk} Dönen Merdiven\'e inanıyor, ibadet çömelerek yapılıyor.' },
    { ad: 'Bilge Turşu', m: '{koy|de} on yıl açılmayan bir küp turşu açılınca “hah” diye ses çıkardı. {halk} Bilge Turşu\'ya inandı, küpü geri kapattı.' },
    { ad: 'Son Lokma', m: '{koy|de} son lokmayı kimse almak istemedi, tabak bir hafta ortada kaldı. {halk} artık Son Lokma\'ya inanıyor, tabak hâlâ ortada.' },
    { ad: 'Islık Çalan Kapı', m: '{koy|deki} eski bir kapı rüzgârda ıslık çaldı, {kisi} makamı tanıdı. {halk} Islık Çalan Kapı\'ya inanıyor ve kapıyı hiç kapatmıyor.' },
    { ad: 'Yavaş Bulut', m: 'Bir bulut {koy|in} üstünde dört gün durdu. {halk} onun bir şey söylemek için uygun anı beklediğine inandı; bulut söylemeden gitti.' },
    { ad: 'Dünkü Güneş', m: '{kisi}, dünkü güneşin bugünkünden iyi olduğunu savundu. {halk} Dünkü Güneş\'e inanıyor ve her sabah biraz hayal kırıklığı yaşıyor.' },
    { ad: 'Unutulan Ad', m: '{kisi} çok önemli bir şeyin adını dilinin ucuna getirdi ama söyleyemedi. {halk} Unutulan Ad\'a inandı; dua ederken parmak şıklatılıyor.' },
  ];

  const HAYVANLAR = boluk('keçi, koyun, eşek, kaz, horoz, ördek, katır, kedi, hindi, inek, tavuk, öküz');
  const ESYALAR = boluk('merdiven, kepçe, tencere, kürek, sandalye, şapka, yorgan, terazi, sepet, havan, fıçı, tırpan, testi, kevgir');
  const YEMEKLER = boluk('ısırgan çorbası, deniz böreği, yosun dolması, ceviz ezmesi, kabak tatlısı, nane çorbası, incir turşusu, balık köftesi, ekşi pilav, karpuz kavurması, soğan tatlısı, süt böreği');
  const AGACLAR = boluk('çınar, ceviz, dut, meşe, ıhlamur, kestane, incir, zeytin');
  const OYUNLAR = boluk('taş itme, kabak yuvarlama, yumurta kaçırma, kıpırdamadan durma, ters koşma, çuval taşıma, terlik fırlatma');
  const MODALAR = boluk('ters hırka, üç düğmeli şapka, çan küpe, tek çorap, yeşil kaş, uzun atkı, delikli kepenek, iki kat kuşak');
  const GEMILER = boluk('Yarın Döner, Tahtakurusu, Sabırlı Martı, İkinci Deneme, Biraz Eğik, Kuru Kalan, Deli Balkabağı, Ne Olur Ne Olmaz, Ufkun Ötesi, Kaynanam Bilmez, Son Çivi, Küçük Israr');
  const SARKILAR = boluk('Bizim Kapının Gıcırtısı, Uzun Lafın Kısası, Keçim Beni Dinlemez, Yağmur Altında Çorba, Nasırlı Ayak Türküsü, Komşunun Bacası, Of Merdiven, Ayrılık ve Turşu, Dereden Geçerken Düştüm, Ninni Değil Uyarı, Ben Demiştim, Elma Yuvarlanırken');
  const KITAPLAR = boluk(`Keçiler ve Ben, Çorbanın Kısa Tarihi, Ada Kaç Adım, Uyumanın İncelikleri, Neden Geç Kaldım, Kuyudan Notlar,
    Taşlarla Sohbet, Unutmadan Yazayım, Komşularıma Mektuplar, Rüzgâra Karşı Konuşmalar, Yanlış Bilinen Mantarlar, Sessizlik Üzerine Gürültü,
    Balıkların Bize Bakışı, Az Bilinen Merdivenler, Haklı Olmanın Zararları, Turşu Kurma ve Hayat, Dalga Nasıl Sayılır, Bir Eşeğin Hatıraları`);
  const DAVALAR = boluk('ceviz ağacı, sınır çiti, ortak kuyu, eğik baca, bahçe kapısı, öksüz tavuk, gölgelik');
  const SOZLER = boluk('çeşme, köprü, hamam, pazar yeri, gölgelik, rıhtım, okul bahçesi');
  const SALGINLAR = [
    { ad: 'hıçkırık salgını', m: '{koy|de} hıçkırık salgını çıktı; meclis {#3-6} ay boyunca tek cümle bitiremedi. Alınan kararların hepsi ikişer kez geçerli sayıldı.', s: '{yil} yılındaki hıçkırık salgınını atlatanların torunları {koy|de} dernek kurdu. Üyelik için korkutulunca hıçkırmamak gerekiyor.' },
    { ad: 'kahkaha salgını', m: '{koy|de} kahkaha salgını başladı, kimse neye gülündüğünü bilmiyordu. Hekim {kisi} sebebi buldu ama anlatırken o da güldü.', s: '{yil} yılındaki kahkaha salgınının sebebi olan şaka {koy|de} bulundu. Okuyan ilk bilgin iyi, ikincisi hâlâ karnını tutuyor.' },
    { ad: 'kaşıntı salgını', m: '{koy|de} kaşıntı salgını çıktı. Sırt kaşıma yüzünden köyde herkes herkesle ilk kez bu kadar yakın oldu.', s: '{yil} yılındaki kaşıntı salgınından kalma sırt kaşıma halkası {koy|de} halk oyunu oldu. Gençler ritmi, yaşlılar rahatlamayı övüyor.' },
    { ad: 'unutkanlık salgını', m: '{koy|de} unutkanlık salgını çıktı, herkes başkasının evinde uyandı. Üç aile yeni düzenden memnun kalıp hatırlamadı.', s: '{yil} yılındaki unutkanlık salgınında karışan evlerin tapusu {koy|de} hâlâ çözülemedi. Çözmekle görevli kurul da ne için kurulduğunu unuttu.' },
    { ad: 'uyku salgını', m: '{koy} ahalisi {#5-12} gün boyunca uyudu. Uyandıklarında işlerin çoğunun kendiliğinden hallolduğunu görüp tedirgin oldular.', s: '{koy|liler} {yil} yılındaki uyku salgınını özlemle anıyor. Her yıl aynı hafta hastalanmış gibi yapmak artık gelenek.' },
    { ad: 'inatlaşma salgını', m: '{koy|de} inatlaşma salgını görüldü, hastalar hasta olmadığını söylüyordu. Hekim {kisi} ısrar etti ve o da yakalandı.', s: '{yil} yılındaki inatlaşma salgınının bittiği, {koy|de} hâlâ resmen kabul edilmiyor. Bittiğini söyleyenlere karşı çıkılıyor.' },
  ];

  // Haritadaki adlı yerler.
  const YER_ADLARI = {
    dag: boluk('Uyuyan Dağ, Horlayan Dağ, Kambur Dağ, Şapkalı Dağ, Somurtkan Dağ, Bekleyen Dağ, Dumanlı Kel, Keçidağı, Omuzsuz Dağ, Sırtını Dönen Dağ, Tencere Dağı, Alıngan Dağ'),
    orman: boluk('Fısıltı Ormanı, Kayıp Terlik Ormanı, Sincap Korusu, Gıcırdayan Orman, Uğultu Ormanı, Mantar Korusu, Dolambaç Ormanı, Kestane Korusu, Yankı Ormanı, Dalgın Orman, Örümcek Korusu, Yeşil Karışıklık'),
    gol: boluk('Kaşık Gölü, Ters Göl, Ayna Gölü, Esneyen Göl, Terlik Gölü, Suskun Göl, Dipsiz Tabak, Kurbağa Gölü, Yarım Göl, Bulanık Göl'),
    nehir: boluk('Acelesiz Çay, Gıcır Dere, Dolanbaç Çayı, Unutkan Dere, Kıvrık Irmak, Şırıltı Deresi, Telaşlı Dere, Kaz Deresi, İkiyüzlü Çay, Soğuk Dere, Mırıl Dere, Dönek Irmak'),
    koy: boluk('Martı Koyu, Sessiz Liman, Yengeç Koyu, Kırık Kürek Koyu, Midye Koyu, Uykulu Liman, Ters Dalga Koyu, Hamsi Koyu, Çanak Koyu'),
    burun: boluk('Tuzburnu, İnatçı Burun, Keçiburnu, Sivri Burun, Kuru Burun, Hapşıran Burun, Kancaburnu, Rüzgâr Burnu, Kırık Burun, Balıkçıl Burnu'),
  };

  // Alay edilen icatlar için parça parça ad üretimi.
  const ALET_SIFAT = boluk('ayakla çalışan, iki kişilik, kendi kendine duran, tersine dönen, cepte taşınan, rüzgârla susan, katlanabilen, yalnız kışın çalışan, solaklar için, üç kollu, uzaktan bakılan, su geçirmeyen');
  const ALET_AD = boluk('çorba karıştırıcı, yumurta ütüsü, kaşık, terlik, kapı zili, sandalye, tarak, merdiven, düdük, yelpaze, çuval, uyku şapkası, ceviz kırıcı, turşu presi, sakal askısı, lamba');

  // ------------------------------------------------------------------
  // 3. Harita
  // ------------------------------------------------------------------
  const T = { DERIN: 0, SIG: 1, KUM: 2, CAYIR: 3, ORMAN: 4, TEPE: 5, DAG: 6, SU: 7 };
  const KOMSU4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const icinde = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const uzak2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

  // Kareden kareye büyüyen uzaklık haritası (yalnız tam sayı).
  function uzaklik(kaynakMi) {
    const u = new Int16Array(W * H).fill(-1), sira = [];
    for (let i = 0; i < W * H; i++) if (kaynakMi(i)) { u[i] = 0; sira.push(i); }
    for (let b = 0; b < sira.length; b++) {
      const i = sira[b], x = i % W, y = (i - x) / W;
      for (const [dx, dy] of KOMSU4) {
        if (!icinde(x + dx, y + dy)) continue;
        const j = i + dx + dy * W;
        if (u[j] < 0) { u[j] = u[i] + 1; sira.push(j); }
      }
    }
    return u;
  }

  function haritaKur(tohum) {
    const z = { ic: { r: tohumKar(tohum, 101) } };
    const g = tohumKar(tohum, 202);
    const n = W * H, yuk = new Float64Array(n), tur = new Uint8Array(n);

    const kafes = (ix, iy, tuz) => karma(ix + tuz * 131, iy, g) / 4294967296;
    const gurultu = (x, y, olcek, tuz) => {
      const fx = x / olcek, fy = y / olcek, ix = Math.floor(fx), iy = Math.floor(fy);
      let u = fx - ix, v = fy - iy;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = kafes(ix, iy, tuz), b = kafes(ix + 1, iy, tuz), c = kafes(ix, iy + 1, tuz), e = kafes(ix + 1, iy + 1, tuz);
      return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
    };
    const katli = (x, y, olcek, tuz) => (gurultu(x, y, olcek, tuz) * 8 + gurultu(x, y, olcek / 2, tuz + 1) * 4
      + gurultu(x, y, olcek / 4, tuz + 2) * 2 + gurultu(x, y, olcek / 8, tuz + 3)) / 15;

    // Ana ada: üstü oval, altı köşeli (geniş kumsala yer kalsın diye).
    const cx = 40 + tam(z, -2, 2), cy = 52 + tam(z, -1, 2), rx = 30 + tam(z, 0, 3), ry = 42 + tam(z, 0, 3);
    const dagX = cx + tam(z, -11, 11), dagY = cy + tam(z, -24, -4), dagR = tam(z, 14, 17);
    let dag2 = null;
    for (let i = 0; i < 12 && !dag2; i++) {
      const x = cx + tam(z, -16, 16), y = cy + tam(z, -28, 16);
      if (uzak2(x, y, dagX, dagY) > 21 * 21) dag2 = { x, y, R: tam(z, 9, 12) };
    }

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      const u = dy > 0 ? Math.sqrt(Math.sqrt(dx * dx * dx * dx + dy * dy * dy * dy)) : Math.sqrt(dx * dx + dy * dy);
      let k = 1 - u + (katli(x, y, 17, 10) - 0.5) * 0.62;
      const kenar = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (kenar < 5) k -= (5 - kenar) * 0.12;
      let h;
      if (k <= 0) h = DENIZ + k * 0.55;
      else {
        const ic = Math.min(1, k * 4);
        h = DENIZ + Math.min(k, 0.25) * 0.48 + k * 0.14 + (katli(x, y, 13, 30) - 0.5) * 0.17 * ic;
        const m1 = 1 - Math.sqrt(uzak2(x, y, dagX, dagY)) / dagR;
        if (m1 > 0) h += m1 * (0.62 + (gurultu(x, y, 4, 50) - 0.5) * 0.25) * ic;
        if (dag2) { const m2 = 1 - Math.sqrt(uzak2(x, y, dag2.x, dag2.y)) / dag2.R; if (m2 > 0) h += m2 * 0.42 * ic; }
      }
      yuk[y * W + x] = kirp(h, 0, 1);
    }
    yuk[dagY * W + dagX] = Math.max(yuk[dagY * W + dagX], 0.97);

    // Güney kumsalı: düz, geniş, yazı yazmaya elverişli.
    const kumsal = { x: kirp(cx - 16 + tam(z, -3, 3), 8, W - 41), y: Math.min(H - 17, cy + ry - 7), w: 32, h: 7 };
    const kSag = kumsal.x + kumsal.w, kAlt = kumsal.y + kumsal.h;
    for (let y = kumsal.y - 6; y < H; y++) for (let x = kumsal.x - 5; x < kSag + 5; x++) {
      if (!icinde(x, y)) continue;
      const i = y * W + x, p = gurultu(x, y, 5, 70);
      const yan = x < kumsal.x ? kumsal.x - x : x >= kSag ? x - kSag + 1 : 0; // dikdörtgenin dışına taşma
      if (y >= kAlt) {
        const derin = y - kAlt + yan * 0.5 - p * 2;
        yuk[i] = Math.min(yuk[i], derin < 0 && yan === 0 ? 0.352 : DENIZ - 0.012 - Math.max(0, derin) * 0.016);
      } else if (y >= kumsal.y) {
        if (yan === 0) yuk[i] = 0.383 - (y - kumsal.y) * 0.0045;
        else if (yan <= 1 + p * 4) yuk[i] = 0.36;
      } else if (yan === 0) {
        const ust = kumsal.y - y;
        yuk[i] = Math.max(yuk[i], ust < 1 + p * 2 ? 0.383 : 0.40 + ust * 0.004);
      }
    }

    // Kopuk parçaları denize ver, sonra bir iki adacık koy.
    const kara = (i) => yuk[i] >= DENIZ;
    const ana = new Uint8Array(n), yigin = [dagY * W + dagX];
    ana[yigin[0]] = 1;
    while (yigin.length) {
      const i = yigin.pop(), x = i % W, y = (i - x) / W;
      for (const [dx, dy] of KOMSU4) {
        if (!icinde(x + dx, y + dy)) continue;
        const j = i + dx + dy * W;
        if (!ana[j] && kara(j)) { ana[j] = 1; yigin.push(j); }
      }
    }
    for (let i = 0; i < n; i++) if (kara(i) && !ana[i]) yuk[i] = DENIZ - 0.03;
    const anaUzak = uzaklik((i) => ana[i]);
    const koseler = [[9, 10], [70, 11], [8, 99], [71, 98], [6, 30], [73, 30]];
    let adacik = tam(z, 1, 2);
    while (adacik > 0 && koseler.length) {
      const [ox, oy] = koseler.splice(zar(z) % koseler.length, 1)[0];
      const R = tam(z, 3, 4);
      if (anaUzak[oy * W + ox] < R + 4) continue;
      for (let y = oy - 6; y <= oy + 6; y++) for (let x = ox - 6; x <= ox + 6; x++) {
        if (!icinde(x, y) || Math.min(x, y, W - 1 - x, H - 1 - y) < 2) continue;
        const u = 1 - Math.sqrt(uzak2(x, y, ox, oy)) / R + (gurultu(x, y, 3, 90) - 0.5) * 0.7, i = y * W + x;
        if (u > 0) yuk[i] = 0.36 + Math.min(0.14, u * 0.16); else yuk[i] = Math.max(yuk[i], DENIZ - 0.05 + u * 0.05);
      }
      adacik--;
    }

    // Karelerin türü.
    const ormanlar = [];
    for (let i = 0; i < 60 && ormanlar.length < 3; i++) {
      const x = cx + tam(z, -22, 22), y = cy + tam(z, -30, 30), j = y * W + x;
      if (!ana[j] || yuk[j] < 0.43 || yuk[j] > 0.66 || y > kumsal.y - 8) continue;
      if (ormanlar.some((o) => uzak2(o.x, o.y, x, y) < 17 * 17)) continue;
      ormanlar.push({ x, y, R: tam(z, 6, 9) });
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, h = yuk[i];
      if (h < DENIZ) { tur[i] = h < 0.27 ? T.DERIN : T.SIG; continue; }
      if (h < 0.385) { tur[i] = T.KUM; continue; }
      if (h >= 0.80) { tur[i] = T.DAG; continue; }
      if (h >= 0.66) { tur[i] = T.TEPE; continue; }
      let nem = katli(x, y, 10, 60) - 0.6;
      for (const o of ormanlar) { const u = 1 - Math.sqrt(uzak2(x, y, o.x, o.y)) / o.R; if (u > 0) nem += u * 0.6; }
      tur[i] = nem > 0 && !(y >= kumsal.y - 4) ? T.ORMAN : T.CAYIR;
    }
    for (let y = kumsal.y; y < kAlt; y++) for (let x = kumsal.x; x < kSag; x++) tur[y * W + x] = T.KUM;

    // Göl: denizden, dağdan ve kumsaldan uzak bir düzlükte.
    let denizUzak = uzaklik((i) => !kara(i));
    const kumsaldanUzak = (x, y, pay) => x < kumsal.x - pay || x >= kSag + pay || y < kumsal.y - pay || y >= kAlt + pay;
    let gol = null, golPuan = -1e9;
    for (let y = 16; y < kumsal.y - 6; y++) for (let x = 10; x < W - 10; x++) {
      const i = y * W + x;
      if (!ana[i] || tur[i] === T.DAG || tur[i] === T.TEPE) continue;
      const puan = Math.min(denizUzak[i], 13) * 3 - yuk[i] * 40 + Math.min(20, Math.sqrt(uzak2(x, y, dagX, dagY))) + gurultu(x, y, 6, 110) * 22;
      if (puan > golPuan) { golPuan = puan; gol = { x, y }; }
    }
    const golRx = 3.4 + tam(z, 0, 14) / 10, golRy = 2.6 + tam(z, 0, 12) / 10;
    for (let y = gol.y - 7; y <= gol.y + 7; y++) for (let x = gol.x - 7; x <= gol.x + 7; x++) {
      if (!icinde(x, y) || !ana[y * W + x]) continue;
      const a = (x - gol.x) / golRx, b = (y - gol.y) / golRy;
      if (a * a + b * b + (gurultu(x, y, 3, 120) - 0.5) * 0.9 < 1) { tur[y * W + x] = T.SU; yuk[y * W + x] = Math.min(yuk[y * W + x], 0.42); }
    }

    // Irmaklar: en ucuz yoldan denize. Biri dağdan doğuya, biri gölden batıya (ya da tersi).
    const irmakCiz = (bas, taraf, kacin) => {
      const mal = new Int32Array(n).fill(1e9), geri = new Int32Array(n).fill(-1), kova = [];
      const ekleKova = (i, m) => { (kova[m] = kova[m] || []).push(i); };
      mal[bas] = 0; ekleKova(bas, 0);
      for (let m = 0; m < kova.length; m++) {
        const k = kova[m]; if (!k) continue;
        for (let s = 0; s < k.length; s++) {
          const i = k[s]; if (mal[i] !== m) continue;
          const x = i % W, y = (i - x) / W;
          if (!kara(i) && (taraf < 0 ? x < cx : x >= cx)) {
            const yol = []; let j = geri[i];
            while (j >= 0) { yol.push(j); j = geri[j]; }
            return yol.reverse();
          }
          if (!kara(i)) continue;
          for (const [dx, dy] of KOMSU4) {
            const nx = x + dx, ny = y + dy; if (!icinde(nx, ny)) continue;
            const j = i + dx + dy * W;
            let b = 3 + Math.floor(Math.max(0, yuk[j] - yuk[i]) * 160) + Math.floor(gurultu(nx, ny, 4, 130) * 16);
            if (!kumsaldanUzak(nx, ny, 4)) b += 400;
            if (kacin && kacin[j]) b += 60;
            if (mal[i] + b < mal[j]) { mal[j] = mal[i] + b; geri[j] = i; ekleKova(j, mal[j]); }
          }
        }
      }
      return [];
    };
    const yonA = sans(z, 50) ? 1 : -1;
    const irmaklar = [], izli = new Uint8Array(n);
    const golKenari = gol.y * W + gol.x;
    // Dağın eteğinden, zirvenin biraz altından başlar.
    let etek = dagY * W + dagX;
    for (let i = 0; i < n; i++) if (ana[i] && tur[i] === T.TEPE && uzak2(i % W, (i - i % W) / W, dagX, dagY) < 90 && gurultu(i % W, (i - i % W) / W, 5, 140) > 0.45) { etek = i; break; }
    for (const [bas, yon] of [[golKenari, yonA], [etek, -yonA]]) {
      const yol = irmakCiz(bas, yon, izli).filter((i) => kara(i));
      for (const i of yol) { izli[i] = 1; tur[i] = T.SU; if (yuk[i] > 0.7) yuk[i] = 0.7; }
      irmaklar.push(yol);
    }

    // Adlı yerler.
    const yerler = [], koyZ = z;
    const adAl = (t) => { const a = YER_ADLARI[t].filter((e) => !yerler.some((y) => y.ad === e)); return birini(koyZ, a); };
    const yerEkle = (t, x, y) => yerler.push({ ad: adAl(t), x, y, tur: t });
    yerEkle('dag', dagX, dagY);
    if (dag2 && ana[dag2.y * W + dag2.x] && yuk[dag2.y * W + dag2.x] >= 0.66) yerEkle('dag', dag2.x, dag2.y);
    yerEkle('gol', gol.x, gol.y);
    for (const o of ormanlar.slice(0, 2)) yerEkle('orman', o.x, o.y);
    for (const yol of irmaklar) if (yol.length) { const m = yol[Math.floor(yol.length * 0.6)]; yerEkle('nehir', m % W, (m - m % W) / W); }
    // Burun: çevresinde en az kara olan kıyı. Koy: en çok kara olan kıyı.
    let burun = null, koyak = null, enAz = 1e9, enCok = -1;
    for (let y = 6; y < kumsal.y - 4; y++) for (let x = 4; x < W - 4; x++) {
      const i = y * W + x; if (!ana[i] || tur[i] === T.SU || denizUzak[i] !== 1) continue;
      let s = 0;
      for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (icinde(x + a, y + b) && a * a + b * b <= 36 && kara((y + b) * W + x + a)) s++;
      if (s < enAz && s > 14) { enAz = s; burun = { x, y }; }
      if (s > enCok) { enCok = s; koyak = { x, y }; }
    }
    if (burun) yerEkle('burun', burun.x, burun.y);
    if (koyak) yerEkle('koy', koyak.x, koyak.y);

    // Köy kurulabilecek yerler.
    const tatliUzak = uzaklik((i) => tur[i] === T.SU && ana[i]);
    denizUzak = uzaklik((i) => !kara(i));
    const uygunKare = (i) => ana[i] && tur[i] >= T.KUM && tur[i] <= T.TEPE;
    const adaylar = [];
    for (let y = 8; y < kumsal.y - 3; y++) for (let x = 6; x < W - 6; x++) {
      const i = y * W + x;
      if (!uygunKare(i) || tur[i] === T.KUM || !kumsaldanUzak(x, y, 4)) continue;
      let s = 0;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (icinde(x + a, y + b) && uygunKare(i + a + b * W)) s++;
      if (s < 52) continue;
      adaylar.push({ x, y, puan: s + (tatliUzak[i] <= 5 ? 14 : 0) + (denizUzak[i] <= 5 ? 14 : 0) + (tur[i] === T.CAYIR ? 8 : 0) });
    }

    const yuk32 = new Float32Array(n);
    for (let i = 0; i < n; i++) yuk32[i] = yuk[i];
    return { tohum, tur, yuk: yuk32, yerler, kumsal, ana, irmaklar, adaylar, tatliUzak, denizUzak, uygunKare };
  }

  // Dünya kendi haritasını bununla bulur; sonuç yalnız tohuma bağlıdır.
  const HARITALAR = [];
  function harita(tohum) {
    for (const h of HARITALAR) if (h.tohum === tohum) return h;
    const h = haritaKur(tohum);
    HARITALAR.push(h);
    if (HARITALAR.length > 6) HARITALAR.shift();
    return h;
  }

  // ------------------------------------------------------------------
  // 4. Metin kalıpları: tarihin sesi
  // ------------------------------------------------------------------
  //
  // K(id, tur, onem, secenek, metinler, etki)
  //   metinler: [[başlık, metin, koşul?], ...]  Aynı kalıp yeniden çıkarsa başka metnini kullanır.
  //   Yuvalar:  {koy|de}  {kisi|in}  {#3-9} (yazıyla sayı)  {~a/b/c} (birini seç)
  //   Seçenekler:
  //     ag      ağırlık (10)                 yil    [en erken, en geç]
  //     icat    gereken icat(lar)            yok    henüz bilinmemesi gereken icat
  //     sev     köyün en düşük seviyesi      kiyi   köy denize yakın olmalı
  //     tatli   köy suya yakın olmalı        cag    izinli çağlar
  //     ani     dayandığı anı türü           as     anının aşaması (0)
  //     yas     anının yaşı [en az, en çok]  sag    anıdaki kişi hâlâ yaşıyor olmalı
  //     olu     anının köyü yok olmuş olabilir (en yakın köy anlatır)
  //     sonra   anının yeni aşaması; 'sil' anıyı bitirir (verilmezse bir artar)
  //     iki     başka bir köy daha: 1 başka halktan, 2 fark etmez
  //     savas   süren bir savaş gerekir      gok    büyük sırrın aşaması [en az, en çok]
  //     yaz     {tip, al:[yuvalar]} yeni bir anı bırakır
  //     nuf     köyün nüfusuna yüzde etki    hal    [hal, süre(tick)]
  //     yapi    köye eklenecek yapı          grup   yalnız özel çağrıyla kullanılır
  //     hazir   (d, c) => false dönerse olay vazgeçer; yuvaları doldurabilir
  //
  // {yil} her zaman anının gerçek yılıdır. Metinde bir geçmiş yıl geçerse olayın
  // sebepYil alanına yazılır; testler bu yılın gerçekten yaşandığını denetler.

  const KALIPLAR = [], KALIP = Object.create(null);
  function K(id, tur, onem, secenek, metinler, etki) {
    if (KALIP[id]) throw new Error('aynı kalıp iki kez: ' + id);
    const k = Object.assign({ id, tur, onem, ag: 10, metinler, etki: etki || null }, secenek);
    if (k.ani && !Array.isArray(k.as)) k.as = [k.as || 0];
    if (k.icat && !Array.isArray(k.icat)) k.icat = [k.icat];
    KALIP[id] = k;
    KALIPLAR.push(k);
  }
  const grubu = (ad) => KALIPLAR.filter((k) => k.grup === ad);

  // Yuva adlarının türü. Sondaki rakam atılır (koy2 -> koy).
  const TIP = {};
  for (const a of boluk('kisi, yeni, eski, soy, koy, yeniKoy, eskiKoy, onder, dag, gol, orman, burun, koyak, nehir, yer, savas, bayram, kopru, inanc, k, kaptan, yasa, usta')) TIP[a] = 'ozel';
  for (const a of boluk('halk, yenihalk')) TIP[a] = 'halk';
  for (const a of boluk('yil, sonyil, y, vade')) TIP[a] = 'sayi';
  const tipBul = (anahtar) => TIP[anahtar.replace(/\d+$/, '')] || 'cins';

  // İlk kullanıldığında üretilen, sonra aynı kalan yuvalar.
  const URET = {
    kisi: (c) => kisiUret(c.d, 30), kisi2: (c) => kisiUret(c.d, 15), yeni: (c) => kisiUret(c.d, 25), k: (c) => kisiUret(c.d, 0),
    koy: (c) => c.koyO.ad, koy2: (c) => c.koy2O && c.koy2O.ad,
    halk: (c) => c.halkO.ad, halk2: (c) => c.halk2O && c.halk2O.ad,
    onder: (c) => onderAdi(c.halkO), onder2: (c) => c.halk2O && onderAdi(c.halk2O),
    inanc: (c) => c.halkO.inanc,
    dag: (c) => yerBul(c, 'dag'), gol: (c) => yerBul(c, 'gol'), orman: (c) => yerBul(c, 'orman'), burun: (c) => yerBul(c, 'burun'),
    koyak: (c) => yerBul(c, 'koy'), nehir: (c) => yakinIrmak(c), yer: (c) => yakinYer(c).ad,
    hayvan: (c) => birini(c.d, HAYVANLAR), esya: (c) => birini(c.d, ESYALAR), yemek: (c) => birini(c.d, YEMEKLER), agac: (c) => birini(c.d, AGACLAR),
    oyun: (c) => birini(c.d, OYUNLAR), moda: (c) => birini(c.d, MODALAR), gemi: (c) => birini(c.d, GEMILER), sarki: (c) => birini(c.d, SARKILAR),
    kitap: (c) => birini(c.d, KITAPLAR), dava: (c) => birini(c.d, DAVALAR), soz: (c) => birini(c.d, SOZLER),
    alet: (c) => birini(c.d, ALET_SIFAT) + ' ' + birini(c.d, ALET_AD),
    nufus: (c) => binlik(c.d.nufus), koynufus: (c) => binlik(c.koyO.nufus),
    cocuk: (c) => (sans(c.d, 50) ? 'kızı' : 'oğlu'),
    soy: (c) => soyAdi(c),
    nesil: (c) => (c.d.yil - c.a.yil < 38 ? 'çocukları' : 'torunları'),
  };

  // Geçen süreye göre akrabalık: "Benek'in torunu Yosun".
  function soyAdi(c) {
    const fark = c.d.yil - c.a.yil, cocuk = sans(c.d, 50) ? 'kızı' : 'oğlu';
    const yeni = yuva(c, 'yeni');
    const bag = fark < 45 ? cocuk : fark < 85 ? 'torunu' : fark < 125 ? 'torununun ' + cocuk : 'soyundan';
    return ekle(c.s.kisi, 'in', 'ozel') + ' ' + bag + ' ' + yeni;
  }

  function yuva(c, anahtar) {
    if (c.s[anahtar] === undefined) {
      const u = URET[anahtar] || URET[anahtar.replace(/\d+$/, '')];
      const v = u ? u(c) : undefined;
      if (v === undefined || v === null || v === '') { c.eksik = anahtar; return ''; }
      c.s[anahtar] = v;
    }
    return c.s[anahtar];
  }

  function doldur(c, kalip) {
    const r = kalip.replace(/\{([^{}]+)\}/g, (_, ic) => {
      if (ic[0] === '~') return birini(c.d, ic.slice(1).split('/'));
      const [ad, ek] = ic.split('|');
      if (ad[0] === '#') { const [a, b] = ad.slice(1).split('-').map(Number); return sayiYaz(tam(c.d, a, b)); }
      const deger = yuva(c, ad), tip = tipBul(ad);
      if (c.eksik) return '';
      if (tip === 'sayi') { if (ad !== 'vade') c.sebep = deger; return yilEk(deger, ek); }
      return ekle(String(deger), ek, tip);
    });
    // Cümle başları büyük harf.
    return r.replace(/(^“?|[.!?…] “?|: “)([a-zçğıöşü])/g, (m, once, h) => once + buyukHarf(h));
  }

  const BASLIK_SINIR = 42, METIN_SINIR = 170;

  // Kalıbın uygun metinlerinden birini doldurur; sığmazsa ötekini dener.
  function metinSec(d, k, c) {
    const son = d.ic.sog[k.id];
    let liste = k.metinler.map((m, i) => i).filter((i) => {
      const kosul = k.metinler[i][2];
      return !kosul || (typeof kosul === 'string' ? biliniyor(d, kosul) : kosul(c));
    });
    if (liste.length > 1 && son) { const l = liste.filter((i) => i !== son[1]); if (l.length) liste = l; }
    const ilk = Object.assign({}, c.s);
    while (liste.length) {
      const i = liste.splice(zar(d) % liste.length, 1)[0];
      c.eksik = null; c.sebep = undefined;
      const metin = doldur(c, c.m || k.metinler[i][1]);
      const sebep = c.sebep;
      const baslik = baslikYap(doldur(c, k.metinler[i][0]));
      if (sebep !== undefined) c.sebep = sebep;
      if (!c.eksik && metin.length <= METIN_SINIR && baslik.length <= BASLIK_SINIR) return { i, metin, baslik };
      if (Motor.gunluk) Motor.gunluk.push(k.id + '#' + i + ' ' + (c.eksik ? 'eksik ' + c.eksik : metin.length + '/' + baslik.length + ' ' + baslik + ' | ' + metin));
      c.s = Object.assign({}, ilk);
    }
    return null;
  }

  // --- 4a. Karaya çıkış, köyler, harabeler, halklar -----------------------

  K('ilk_ayak', 'kurulus', 3, { grup: 'baslangic' }, [
    ['Karaya Vuran {aile} Aile', '{aile} aile güney kumsalına çıktı. Yanlarında iki kazan, bir keçi ve buraya gelmenin kimin fikri olduğuna dair bitmemiş bir tartışma vardı.'],
    ['{aile} Aile, Bir Ada', '{aile} aile dalgaların arasından kumsala yürüdü. Kaptan {kisi} “Tam burayı hedeflemiştim” dedi, kimse yüzüne bakmadı.'],
    ['Karaya Çıkış', 'Tekne kumsala oturdu ve {aile} aile indi. Önce keçi atladı; adanın keşfi bu yüzden hâlâ tartışmalıdır.'],
  ]);
  K('ilk_aksam', 'kurulus', 2, { grup: 'baslangic' }, [
    ['İlk Akşam, İlk Küslük', 'Çorbanın tuzunda anlaşamayan aileler daha ilk akşam iki ayrı ateş yaktı. Birine {koy}, ötekine {koy2} dendi.', (c) => c.s.nesne === 'tuz'],
    ['İki Ateş', 'Çadır kapısının denize mi dağa mı bakacağı ilk akşam çözülemedi. Denize bakanlar {koy|i}, dağa bakanlar {koy2|i} kurdu.', (c) => c.s.nesne === 'kapı'],
    ['Keçi Kimin?', 'Gemideki tek keçiyi iki taraf da kendisinin sandı. Keçi {koy|de} kaldı, sütü akşamları {koy2|e} bakarak içiliyor.', (c) => c.s.nesne === 'keçi'],
    ['Önce Kim İndi?', 'Karaya önce kimin bastığı tartışması gece yarısına kadar sürdü. Sabah iki kamp vardı: {koy} ve {koy2}.', (c) => c.s.nesne === 'ayak izi'],
  ]);

  // Yeni köyler. {koy}: çıkılan köy, {yeniKoy}: kurulan, {goc}: giden kişi sayısı.
  K('kur_kuskun', 'kurulus', 2, { grup: 'koykur', adlar: 'kuskun' }, [
    ['{yeniKoy} Kuruldu', 'Sandalye sırası yüzünden {koy|e} küsen {goc} kişi yürümeye başladı. Yorulunca durdular ve durdukları yere {yeniKoy} dediler.'],
    ['Kapıyı Çekip Gidenler', '{koy|de} “Ya ben giderim ya bu kapı” diyen {kisi} gitti. Peşinden {goc} kişi, onların peşinden kapı geldi; {yeniKoy} kuruldu.'],
  ]);
  K('kur_hayvan', 'kurulus', 2, { grup: 'koykur' }, [
    ['Kaçan {hayvan} Köy Kurdu', '{kisi} kaçan {hayvan|sini} {yer} yakınında buldu, {hayvan} dönmeyi reddetti. {goc} kişi eşyasını oraya taşıdı, {yeniKoy} kuruldu.'],
    ['{yeniKoy|in} Asıl Kurucusu', '{koy|li} {kisi|in} {hayvan|si} {yer} yakınında yere yattı ve kalkmadı. {goc} kişi bunu işaret saydı, {yeniKoy} öyle kuruldu.'],
  ]);
  K('kur_horoz', 'kurulus', 2, { grup: 'koykur' }, [
    ['Sessizlik Arayanlar', '{koy|in} horozlarını fazla erken bulan {goc} kişi sessiz bir yere, {yeniKoy|e} yerleşti. Horozlardan birinin de geldiği ertesi sabah anlaşıldı.'],
    ['Gürültüden Kaçış', '{koy|in} gürültüsünden bıkan {goc} kişi {yer} yakınında {yeniKoy|i} kurdu. İlk gece sessizlikten kimse uyuyamadı.'],
  ]);
  K('kur_kayip', 'kurulus', 2, { grup: 'koykur' }, [
    ['Yolunu Kaybeden Köy', '{kisi} kestirme diye {yer} tarafına saptı, yol sormayı gururuna yediremedi. Peşindeki {goc} kişiyle orada kaldı; köyün adı {yeniKoy} oldu.'],
    ['Kestirme Yol Köy Oldu', '{koy|den} pazara giden {goc} kişi {kisi|in} kestirmesine uydu. Üçüncü gün pazarı aramaktan vazgeçip {yeniKoy|i} kurdular.'],
  ]);
  K('kur_genc', 'kurulus', 2, { grup: 'koykur' }, [
    ['Gençlerin Köyü', '{koy} kalabalıklaşınca gençler {yer} yakınında {yeniKoy|i} kurdu. İlk yaptıkları şey, büyüklerin öğütlerine karşı bir çit oldu.'],
    ['{yeniKoy}: Büyükler Giremez', '{goc} genç {koy|den} ayrılıp {yeniKoy|i} kurdu. Köy üç hafta sonra kirli çamaşırlarını {koy|e} yolladı.'],
  ]);
  K('kur_uzak', 'kurulus', 2, { grup: 'koykur' }, [
    ['{yeniKoy}: Komşusu Uzak', '{yeniKoy} kuruldu: suyu güzel, toprağı yumuşak, komşusu uzak. Kurucusu {kisi} en çok üçüncüsünü övdü.'],
    ['Yeni Köy, Eski Komşu', '{kisi} komşusundan kaçmak için {goc} kişiyle {yeniKoy|i} kurdu. Komşusunun da o {goc} kişinin arasında olduğu akşam yemeğinde fark edildi.'],
  ]);
  K('kur_inat', 'kurulus', 2, { grup: 'koykur', adlar: 'inat' }, [
    ['Orada Köy Olmaz', '“Orada köy olmaz” dediler, {kisi} gidip {goc} kişiyle {yeniKoy|i} kurdu. Oldu; {kisi} bunu ömrünün sonuna kadar her sabah söyledi.'],
    ['Bir İnat Köyü', '{koy} meclisi {yer} yakınına yerleşmeyi yasakladı. Yasağı duyana kadar oraya gitmeyi düşünmeyen {goc} kişi {yeniKoy|i} kurdu.'],
  ]);
  K('kur_ruya', 'kurulus', 2, { grup: 'koykur' }, [
    ['Rüyada Görülen Yer', '{kisi} rüyasında bir tavuğun yumurtladığı yeri gördü, gidip {yer} yakınında buldu. Tavuk yoktu ama manzara iyiydi: {yeniKoy} kuruldu.'],
    ['Rüya Üzerine Göç', '{kisi} aynı rüyayı üç gece gördü, dördüncüsünde {goc} kişi onunla {yer} yakınına taşındı. Rüyanın sonunu {yeniKoy|de} bekliyorlar.'],
  ]);
  K('kur_sarki', 'kurulus', 2, { grup: 'koykur' }, [
    ['Şarkısı Yüzünden', 'Şarkı söylemesi yasaklanan {kisi} {koy|den} ayrıldı. Peşinden gelen {goc} kişiyle {yeniKoy|i} kurdu; yasak orada da aynen kabul edildi.'],
  ]);
  K('kur_harabe', 'kurulus', 2, { grup: 'koykur_harabe', ani: 'harabe', olu: 1, as: [0, 1, 2, 3], sonra: 'sil' }, [
    ['Harabeye Yerleşenler', '{koy|den} çıkan {goc} kişi {yil} yılında terk edilen {eski} harabesine yerleşti. Yeni köye {yeniKoy} dediler; eski tencereler hâlâ iş görüyor.'],
    ['Eski Taş, Yeni Köy', '{yil} yılında boşalan {eski|in} taşlarından {yeniKoy} doğdu. İlk gece {goc} kişi, duvarların ne kadar çok şey bildiğini düşünüp az konuştu.'],
    ['{eski|in} Yerine {yeniKoy}', '{goc} kişi {eski|in} yıkıntılarına {yeniKoy|i} kurdu. {yil} yılında neden terk edildiğini soran olmadı, akşama doğru sivrisinekler anlattı.'],
  ]);

  // Terk edilen köyler. {kalan}: kalan kişi, {koy2}: gittikleri köy.
  K('terk_paspas', 'felaket', 2, { grup: 'terk' }, [
    ['{koy} Boşaldı', '{koy|in} son {kalan} sakini kapıları kilitleyip {koy2|e} taşındı. Anahtarları paspasın altına bıraktılar, paspasları yanlarına aldılar.'],
    ['Son Kapı Kapandı', '{koy|de} kalan {kalan} kişi {koy2|e} göçtü. En son çıkan geri dönüp ocağı kontrol etti, sonra bir daha kontrol etti.'],
  ]);
  K('terk_sinek', 'felaket', 2, { grup: 'terk' }, [
    ['Sivrisinekler Kazandı', '{koy} ile sivrisinekler arasındaki uzun anlaşmazlık bitti: insanlar gitti. Kalan {kalan} kişi {koy2|e} yerleşti ve hâlâ kaşınıyor.'],
  ]);
  K('terk_piknik', 'felaket', 2, { grup: 'terk' }, [
    ['Pikniğe Gidip Dönmeyenler', '{koy} ahalisi {koy2} yakınına pikniğe gitti ve orayı daha çok sevdi. Köyde, ocağın üstünde bir çorba kaldı.'],
  ], (d, c) => { c.harabe = { corba: 1 }; });
  K('terk_tuz', 'felaket', 2, { grup: 'terk' }, [
    ['Karar Verilmeden Boşalan Köy', '{koy|den} ayrılmaya kimse karar vermedi. Herkes sırayla {koy2|e} tuz istemeye gitti, sonuncusu kapıyı çekti.'],
  ]);
  K('terk_kuyu', 'felaket', 2, { grup: 'terk' }, [
    ['{koy|in} Kuyusu Kurudu', '{koy|in} kuyusu kuruyunca kalan {kalan} kişi {koy2|e} göçtü. Ertesi gün yağmur yağdı, kimse dönüp bakmaya cesaret edemedi.'],
  ]);
  K('terk_sandalye', 'felaket', 2, { grup: 'terk' }, [
    ['Üç Sandalye Kaldı', '{koy|in} gençleri {koy2|e}, yaşlıları gençlerin yanına taşındı. Köyde kapı önünde üç sandalye ve yarım bir dedikodu kaldı.'],
  ]);
  K('terk_kestane', 'felaket', 2, { grup: 'terk', cag: ['cokus', 'karanlik'] }, [
    ['{koy|dahi} Sustu', '{koy|in} pazarı, okulu ve en son dedikodusu kapandı. Kalan {kalan} kişi {koy2|e} doğru yürüdü, kimse önden gitmek istemedi.'],
    ['Işıkları Sönen Köy', 'Bir akşam {koy|de} yalnız bir ocak yandı, ertesi akşam o da yanmadı. Son {kalan} kişi {koy2|e} varmıştı.'],
  ]);

  // Harabeler yıllar sonra bulunur ve yanlış anlaşılır.
  K('har_kepce', 'kesif', 2, { ani: 'harabe', as: [0, 1, 2], yas: [35, 900], olu: 1, ag: 14 }, [
    ['Kayıp Köy Bulundu', '{koy|li} {kisi} mantar ararken {yil} yılında terk edilen {eski|i} buldu. Bilginler oradan çıkan kepçeyi önderlik asası ilan etti.'],
    ['{eski} Kazısı', '{koy|liler} {eski|i} kazdı ve {yil} yılından kalma bir elek buldu. Üç bilgin bunun şapka olduğunda anlaştı, biri de taktı.'],
  ]);
  K('har_terlik', 'kesif', 2, { ani: 'harabe', as: [0, 1, 2], yas: [60, 900], olu: 1 }, [
    ['Tek Terlik', '{eski} harabesinden tek bir terlik çıktı. {koy|li} bilginler, köyün boşaldığı {yil} yılına dek orada tek ayaklıların yaşadığına karar verdi.'],
    ['Eskilerin Boyu', '{yil} yılında terk edilen {eski|de} çok alçak bir kapı bulundu. Eskilerin kısa olduğu yazıldı; kapı kümese aitti.'],
  ]);
  K('har_yazi', 'kesif', 2, { ani: 'harabe', as: [0, 1, 2], yas: [50, 900], olu: 1, icat: 'yazi', ag: 14, hazir: (d, c) => !!c.a.s.yazili }, [
    ['Duvardaki Yazı', '{yil} yılında boşalan {eski|in} duvarındaki yazı çözüldü: “Kapıyı ört, soğuk geliyor.” {koy|de} o günden beri kutsal metin diye okunuyor.'],
    ['Eskilerin Son Sözü', '{eski} harabesinde {yil} yılından kalma bir not bulundu: “Birazdan dönerim.” {koy|liler} ne olur ne olmaz diye kapıyı açık bıraktı.'],
  ]);
  K('har_ses', 'tuhaf', 2, { ani: 'harabe', as: [0, 1, 2], yas: [20, 400], olu: 1 }, [
    ['Harabedeki Ses', '{eski} harabesinden geceleri ses geldiği söylendi. Ses, köyün boşaldığı {yil} yılından beri çarpan bir kapıydı; yağlanınca efsane bitti.'],
    ['Hayalet Meselesi', '{koy|li} gençler {eski} harabesinde geceledi. {yil} yılından kalma tek hayalet bir keçiydi ve gençlerden daha çok korktu.'],
  ]);
  K('har_corba', 'kesif', 2, { ani: 'harabe', as: [0, 1, 2], yas: [15, 600], olu: 1, ag: 40, hazir: (d, c) => !!c.a.s.corba && !c.a.s.tadildi }, [
    ['Ocakta Unutulan Çorba', '{yil} yılında terk edilen {eski|de} ocağın üstünde bir tencere bulundu. {koy|li} {kisi} tadına baktı ve “Tuzu eksik” dedi.'],
  ], (d, c) => { c.a.s.tadildi = 1; });
  K('har_anahtar', 'kesif', 2, { ani: 'harabe', as: [0, 1, 2], yas: [40, 900], olu: 1 }, [
    ['{sayi} Anahtar', '{eski} harabesinde {yil} yılından kalma {sayi} anahtar bulundu. Kapılar çoktan çürümüştü ama {koy} anahtarları ne olur ne olmaz diye sakladı.'],
  ]);
  K('har_mirasci', 'tuhaf', 2, { ani: 'harabe', as: [0, 1, 2], yas: [50, 300], olu: 1 }, [
    ['Harabenin Mirasçısı', '{koy|li} {kisi}, {yil} yılında terk edilen {eski|in} kendisine kaldığını iddia etti. Kanıt olarak annesinin de çabuk sıkıldığını gösterdi.'],
    ['Eve Dönüş', '{eski|i} {yil} yılında terk edenlerin torunları geri geldi. Bir gece kaldılar, büyüklerine hak verip {koy|e} döndüler.'],
  ]);

  // Halkların bölünmesi. {koy} ayrılan köy, {halk} ana halk, {kisi} yeni önder.
  K('bol_ekmek', 'kurulus', 2, { grup: 'halkbol' }, [
    ['Ekmek Meselesi', '{koy|liler} ekmeğin kesilmesine karşı çıktı, koparılmasını savundu ve {halk|den} ayrıldı. Artık adları {yenihalk}, fırınları hâlâ ortak.'],
  ]);
  K('bol_selam', 'kurulus', 2, { grup: 'halkbol' }, [
    ['Sol Elle Selam', '{koy|liler} sağ elle selam vermeyi reddedip {halk|den} ayrıldı. Adları {yenihalk}, önderleri {kisi}, selamları soldan.'],
  ]);
  K('bol_dua', 'inanc', 3, { grup: 'halkbol' }, [
    ['Bağıranlar Ayrıldı', '{inanc|e} inananlar ikiye bölündü: fısıldayarak dua edenler ve bağıranlar. Bağıranlar {koy|de} {yenihalk} adını aldı, kararı bütün ada duydu.'],
  ]);
  K('bol_yazim', 'kurulus', 3, { grup: 'halkbol', icat: 'yazi' }, [
    ['Yazım Yanlışından Doğan Halk', '{koy|e} giden fermanda “ayıklayın” yerine “ayrılın” yazıyordu. Ferman uygulandı ve {yenihalk} doğdu; kâtip hâlâ susuyor.'],
  ]);
  K('bol_vergi', 'kurulus', 2, { grup: 'halkbol' }, [
    ['Kendi Vergimiz', '{koy|liler} {halk|in} vergisini ağır bulup ayrı bir halk oldu. {yenihalk} ilk iş kendi vergisini koydu: aynı miktar, ama gururla.'],
  ]);
  K('bol_ruzgar', 'kurulus', 2, { grup: 'halkbol' }, [
    ['Ayrı Baş, Ayrı Şapka', '{kisi} meclise şapkasıyla girdi, çıkarması istendi, çıktı ama şapkayla. {koy} onun peşinden gitti; adları artık {yenihalk}.'],
  ]);

  // Halkların birleşmesi. {halk2} tarihe karışır.
  K('bir_dugun', 'kurulus', 2, { grup: 'halkbir' }, [
    ['İki Halk Bir Oldu', '{halk} ile {halk2} öyle çok düğün yaptı ki kimin kimden olduğu karıştı. Saymak yerine birleştiler, ortak ad {halk} oldu.'],
  ]);
  K('bir_aday', 'kurulus', 2, { grup: 'halkbir' }, [
    ['Aday Bulunamadı', '{halk2|in} önderi {onder2} görevi bıraktı, kimse yerine geçmek istemedi. Meclis {halk|e} katılmaya karar verdi ve erken dağıldı.'],
  ]);
  K('bir_bayrak', 'kurulus', 2, { grup: 'halkbir' }, [
    ['Bayraklar Aynı Çıktı', '{halk2|in} bayrağının {halk|in} bayrağıyla aynı olduğu fark edildi. Yeni kumaş almaktansa birleştiler.'],
  ]);

  // Büyüyen köyler.
  K('buyu_kasaba', 'kurulus', 1, { grup: 'buyu2' }, [
    ['{koy} Artık Kasaba', '{koy} kasaba oldu. Bunu, birbirini tanımayan iki kişi ilk kez karşılaşınca anladılar.'],
    ['Kasaba Olduk', '{koy|de} ikinci bir fırın açıldı ve ilki ilk kez iyi ekmek yapmaya başladı. Kasaba olmak buymuş.'],
    ['{koy} Büyüdü', '{koy} kasaba sayıldı. Köy meydanına “kasaba meydanı” demeyi reddeden yaşlılar için meydan ikiye bölündü.'],
  ]);
  K('buyu_sehir', 'kurulus', 2, { grup: 'buyu3' }, [
    ['{koy} Şehir Oldu', '{koy|de} artık {koynufus} kişi yaşıyor ve herkesin işi acele. Nereye yetiştiklerini soran bir çiftçi gürültü yüzünden cevabı duyamadı.'],
    ['Şehir Hayatı', '{koy} şehir oldu, ilk iş olarak bir sıra kuruldu. Sıranın neyin sırası olduğu {#2-6} ay sonra belirlendi.'],
    ['{koy} Köylükten Çıktı', '{koy|de} tavuklar sokaktan kaldırıldı ve köy resmen şehir sayıldı. Tavuklar kararı tanımıyor.'],
  ]);
  K('buyu_buyuk', 'kurulus', 2, { grup: 'buyu4' }, [
    ['Büyük Şehir {koy}', '{koy} {koynufus} kişiye ulaştı. Gece bekçisi bütün sokakları dolaşıp bitirdiğinde artık sabah oluyor, görevi gündüz bekçisine karıştı.'],
    ['{koy} Taştı', '{koy} o kadar büyüdü ki bir ucunda yağmur yağarken öbür ucunda çamaşır asılıyor. İki uç birbirine yalancı diyor.'],
  ]);

  // --- 4b. Kırgınlık, savaş, barış, bayram ----------------------------------
  // Kin anısı: {nesne} meselenin adı ("keçi"), savaş da adını oradan alır ("Keçi Savaşı").

  const kinYaz = { tip: 'kin', al: ['nesne', 'kisi', 'kisi2'] };
  const nesneKoy = (n) => (d, c) => { c.s.nesne = n; };

  K('kin_hayvan', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: (d, c) => { c.s.nesne = yuva(c, 'hayvan'); } }, [
    ['Ödünç {hayvan}', '{koy2|li} {kisi2}, {koy|li} {kisi|in} {hayvan|sini} ödünç aldı. {hayvan} geri gelmedi; {koy} bunu unutmayacağını ilan etti.'],
    ['{hayvan} Kimin?', '{koy|li} {kisi|in} kayıp {hayvan|si} {koy2|de}, {kisi2|in} bahçesinde bulundu. {kisi2} hayvanın kendi isteğiyle geldiğini söylüyor.'],
  ]);
  K('kin_merdiven', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('merdiven') }, [
    ['Dört Basamak Eksik', '{koy|in} {koy2|e} ödünç verdiği merdiven dört basamak eksik döndü. {koy2|liler} böyle aldıklarını söylüyor; çatıda kalan {kisi} aynı fikirde değil.'],
  ]);
  K('kin_corba', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('çorba') }, [
    ['“İlginç” Denen Çorba', '{koy2|li} elçi {koy|in} çorbasını tattı ve “İlginç” dedi. {koy} bunu savaş sebebi saymadı ama kimin dediğini bir kenara yazdı.', 'yazi'],
    ['“İlginç” Denen Çorba', '{koy2|li} elçi {koy|in} çorbasını tattı ve “İlginç” dedi. {koy} o akşam başka hiçbir şey konuşmadı.'],
  ]);
  K('kin_horoz', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('horoz') }, [
    ['Horozun Yönü', '{koy2|in} horozunun bile bile {koy|e} dönük öttüğü saptandı. Horozun çevrilmesi resmen istendi, {onder2} horoza danışacağını söyledi.'],
  ]);
  K('kin_tas', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('sınır taşı') }, [
    ['Yürüyen Sınır Taşı', '{koy} ile {koy2} arasındaki sınır taşı bir gecede üç adım kaydı. İki köy de taşın kendi kendine yürüdüğüne inanmıyor.'],
  ]);
  K('kin_dugun', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('düğün') }, [
    ['Unutulan Davetliler', '{koy|deki} düğüne {koy2} çağrılmadı. Sonradan “Unuttuk” dendi; bu, çağrılmamaktan beter bulundu.'],
  ]);
  K('kin_sarki', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('şarkı') }, [
    ['Beşinci Kıta', '{koy2|li} {kisi2} {koy} hakkında yedi kıtalık bir şarkı yaptı. Beşinci kıtadaki burun benzetmesi hiç affedilmedi.'],
  ]);
  K('kin_koku', 'tuhaf', 2, { iki: 1, baris: 1, kiyi2: 1, yaz: kinYaz, hazir: nesneKoy('balık kokusu') }, [
    ['Rüzgâr {koy2|den} Esince', '{koy2} balıklarını tam {koy|in} rüzgâr üstünde kurutmaya başladı. {koy} şikâyet etti, cevap balıkla birlikte geldi.'],
  ]);
  K('kin_ceviz', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('ceviz') }, [
    ['Yana Eğilen Ağaç', '{koy|in} ceviz ağacı büyüdükçe {koy2} tarafına eğildi, cevizler de oraya düşüyor. {koy2} toplamıyor, sadece eğiliyormuş.'],
  ]);
  K('kin_kabak', 'tuhaf', 2, { iki: 1, baris: 1, yaz: kinYaz, hazir: nesneKoy('kabak') }, [
    ['Taş Dolu Kabak', 'En ağır kabak yarışmasını {koy2|li} {kisi2} kazandı. Kabağın içinin taş dolu olduğunu {koy|liler} onu pişirmeye kalkınca öğrendi.'],
  ]);
  K('kin_heykel', 'tuhaf', 2, { iki: 1, baris: 1, ani: 'heykel', as: [0, 1, 2], yas: [1, 80], ag: 14, yaz: kinYaz, hazir: nesneKoy('heykel') }, [
    ['Heykelin Sırtı', '{koy|deki} {yil} yapımı {k} heykelinin {koy2|e} sırtını döndüğü fark edildi. {koy2} heykelin çevrilmesini istiyor, {koy|dahi} {koy2|in} taşınmasını.'],
  ]);

  // Kin savaşa dönmeden önce.
  K('kin_ozur', 'baris', 2, { ani: 'kin', yas: [15, 120], iki: 'ani', ag: 9, sonra: 'sil' }, [
    ['Gecikmiş Özür', '{koy2|liler} {yil} yılındaki {nesne} meselesi için özür diledi. {koy} özrü kabul etti, sonra bir de yazılı istedi.', 'yazi'],
    ['Üç Katı İade', '{koy2|liler} {yil} yılındaki {nesne} meselesini kapatmak için {koy|e} üç sepet balık yolladı. {koy} balıkları yedi, meseleyi sakladı.'],
  ]);
  K('kin_yildonumu', 'tuhaf', 2, { ani: 'kin', yas: [8, 60], iki: 'ani', ag: 8, sonra: 'kal', hazir: (d, c) => !c.a.s.anildi }, [
    ['Unutmadık', '{koy|de} {yil} yılındaki {nesne} meselesinin yıldönümü anıldı. Bir dakika sessiz duruldu, sonra bir saat söylenildi.'],
    ['Küsler Pazarı', '{koy} ile {koy2} {yil} yılındaki {nesne} meselesinden beri konuşmuyor. Alışveriş, aradaki tek bir satıcıyla sürüyor; o ikisini de haklı buluyor.'],
  ], (d, c) => { c.a.s.anildi = 1; });
  K('ask_kacis', 'ask', 2, { ani: 'kin', yas: [3, 90], iki: 'ani', ag: 13, sonra: 'kal', yaz: { tip: 'ask', al: ['kisi', 'kisi2', 'nesne'] }, hazir: (d, c) => { if (c.a.s.asik) return false; delete c.s.kisi; delete c.s.kisi2; c.s.kinyil = c.a.yil; } }, [
    ['Düşman Köyden Gelin', '{koy|li} {kisi} ile {koy2|li} {kisi2} âşık oldu. Aileler {yil} yılındaki {nesne} meselesini hatırlattı; çift ödünç bir kayıkla kaçtı.'],
    ['Küs Köylerin Âşıkları', '{kisi} ile {kisi2}, köyleri {yil} yılındaki {nesne} meselesinden beri küs olduğu için gizlice evlendi. Düğüne yalnız iki kişi geldi, ikisi de casustu.'],
  ], (d, c) => { c.a.s.asik = 1; });

  // Savaşın başlaması. {savas}: savaşın adı.
  const savasSecenek = (o) => Object.assign({ ani: 'kin', yas: [6, 140], iki: 'ani', baris: 1, sonra: 'sil', savasci: 1 }, o);
  K('sav_dondu', 'savas', 3, savasSecenek({ ag: 26, yil: [50, 1e9] }), [
    ['{savas} Başladı', '{yil} yılındaki {nesne} meselesi sonunda savaşa döndü. {halk|in} ve {halk2|in} orduları yola çıktı, birbirini ancak ikinci gün bulabildi.'],
    ['{savas}', '{halk}, {yil} yılındaki {nesne} meselesinin hesabını sormak için {halk2|e} savaş açtı. İki taraf da öğle arasında anlaştı, gerisinde anlaşamadı.'],
    ['{nesne} Yüzünden', '{halk2} “O {nesne} meselesi kapandı” dedi, {halk} “Kapanmadı” dedi. {yil} yılından beri biriken her şey {savas} oldu.'],
  ]);
  K('sav_torun', 'savas', 2, savasSecenek({ ag: 20, yas: [35, 200] }), [
    ['{savas}', '{halk} {halk2|e} savaş açtı; sebep {yil} yılındaki {nesne} meselesiydi. Meseleyi hatırlayan tek yaşlı da başka bir şey anlatıyordu.'],
    ['Dededen Kalma Savaş', '{yil} yılındaki {nesne} meselesini çocukken dinleyenler büyüyüp {savas|i} başlattı. Büyükleri “Biz öyle demek istememiştik” diyor.'],
  ]);
  K('sav_davul', 'savas', 2, savasSecenek({ ag: 18 }), [
    ['{savas} İlan Edildi', '{onder}, {yil} yılındaki {nesne} meselesi için {halk2|e} savaş ilan etti. İlanı götüren ulak yolda dinlendi; {halk2} dört ay sonra şaşırdı.'],
    ['Savaş Davulu', '{halk} {yil} yılının {nesne} meselesi için savaş davulunu çaldı, {halk2} oynamaya başladı. Yanlış anlaşılma iki gün sürdü, savaş daha uzun.'],
  ]);

  // Savaş sürerken. {yil}: savaşın başladığı yıl.
  K('mid_sis', 'savas', 2, { savas: 1 }, [
    ['Sis Muharebesi', '{savas|de} iki ordu sis yüzünden birbirini bulamadı. Yine de çatışma sert geçti: iki taraf da kendi kendini yendi.'],
  ]);
  K('mid_kusatma', 'savas', 2, { savas: 1 }, [
    ['Yanlış Kuşatma', '{halk|in} ordusu gece baskınına çıktı ve karanlıkta kendi köyünü kuşattı. {koy} sabaha karşı onurlu şartlarla teslim oldu.'],
  ]);
  K('mid_corba', 'savas', 2, { savas: 1 }, [
    ['Cephede Çorba', '{savas} sürerken {halk|in} cephesinden karşıya yanlışlıkla çorba gitti. Kap ertesi gün yıkanmış ve içi tatlı dolu geri geldi; komutanlar endişeli.'],
  ]);
  K('mid_hasat', 'savas', 1, { savas: 1 }, [
    ['Hasat Arası', '{halk} ile {halk2} hasat için savaşa ara verdi. Aranın ilk günü, savaşın en kalabalık günü oldu.'],
  ]);
  K('mid_davul', 'savas', 1, { savas: 1 }, [
    ['Çalınan Davullar', '{halk2|in} ordusunun bütün davulları çalındı. Ordu {#2-6} hafta ritimsiz yürüdü ve üç ayrı yere vardı.'],
  ]);
  K('mid_pusu', 'savas', 2, { savas: 1 }, [
    ['Uyuyan Pusu', '{kisi} komutasındaki {halk|in} birliği pusuya yattı ve uyuyakaldı. {halk2} askerleri uyandırmaya kıyamadı, üstlerini örtüp geçti.'],
  ]);
  K('mid_casus', 'savas', 2, { savas: 1 }, [
    ['Fazla İyi Bir Casus', '{halk|in} casusu {koy2|de} yakalandı ama köyün işlerini herkesten iyi bildiği anlaşıldı. Muhtar yardımcısı yapıldı, raporlarını hâlâ iki tarafa birden yolluyor.'],
  ]);
  K('mid_sira', 'savas', 1, { savas: 1 }, [
    ['Önce Kim Bağıracak?', '{halk} ile {halk2|in} orduları meydanda karşılaştı. Önce kimin bağıracağı konusunda anlaşılamadı, herkes evine döndü.'],
  ]);
  K('mid_uniforma', 'savas', 2, { savas: 1, icat: 'dokuma' }, [
    ['Aynı Terziye Gitmişler', '{halk} ile {halk2} yeni üniformalarını aynı terziye diktirdiğini savaş alanında öğrendi. Kimse kime vuracağını bilemeyince gün selamlaşarak geçti.'],
  ]);
  K('mid_mektup', 'savas', 1, { savas: 1, icat: 'yazi' }, [
    ['Tehdit Mektubu', '{onder}, {onder2|e} çok ağır bir tehdit mektubu yazdı. Mektup imla düzeltmeleriyle geri geldi.'],
  ]);
  K('mid_balon', 'savas', 2, { savas: 1, icat: 'balon' }, [
    ['Havadan Keşif', '{halk} düşmanı balondan gözetledi. Gözcü {kisi} indiğinde yalnız manzarayı anlattı, iki ordu da gün batımını izlemeye çıktı.'],
  ]);

  // Barış. {sure}: savaşın kaç yıl sürdüğü, {nesne}: baştaki mesele.
  K('bar_masa', 'baris', 2, { grup: 'baris' }, [
    ['{savas} Bitti', '{savas} {sure} yıl sonra bitti. Barış masasında {nesne} kimsenin aklına gelmedi, asıl pazarlık masanın kimde kalacağıydı.'],
    ['Barış Masası', '{savas|i} bitiren masanın bir ayağı kısaydı. Altına {yil} yılındaki savaş ilanı katlanıp kondu, masa da barış da o günden beri sallanmıyor.', 'yazi'],
  ]);
  K('bar_yagmur', 'baris', 2, { grup: 'baris' }, [
    ['Yağmur Yüzünden Barış', '{savas} yağmur nedeniyle ertelendi ve bir daha kimse hatırlamadı. Bittiği, sonraki hasatta biri sorunca fark edildi.'],
  ]);
  K('bar_ikizafer', 'baris', 2, { grup: 'baris' }, [
    ['İki Taraf da Kazandı', '{halk} ve {halk2} {savas|i} aynı gün kazandığını ilan etti. Zafer alayları köprü başında karşılaştı ve birbirine yol verdi.', (c) => c.koyO.tatli],
    ['İki Taraf da Kazandı', '{halk} ve {halk2} {savas|i} aynı gün kazandığını ilan etti. Kutlamalar karışınca geriye sadece düğün havası kaldı.'],
  ]);
  K('bar_asci', 'baris', 2, { grup: 'baris' }, [
    ['Aynı Kazan, Aynı Tuz', '{savas}, iki ordunun aşçıları karanlıkta aynı kazana tuz atınca bitti. Çorba içilemedi ama barış tuttu.'],
  ]);
  K('bar_dugun', 'ask', 2, { grup: 'baris' }, [
    ['Savaş Düğünle Bitti', '{sure} yıl süren {savas}, {halk|den} {kisi} ile {halk2|den} {kisi2|in} düğünüyle bitti. İlk aile kavgası aynı akşam çıktı, barış bozulmadı.'],
  ]);
  K('bar_oyun', 'baris', 2, { grup: 'baris' }, [
    ['Tek El Oyun', '{onder} ile {onder2} savaşı tek el taş oyunuyla çözdü. {onder} kaybetti, “Bu ısınmaydı” dedi; {savas} yine de bitti.'],
  ]);
  K('bar_kalem', 'baris', 2, { grup: 'baris', icat: 'yazi' }, [
    ['Kalem Kimde Kaldı', '{onder2} barışı imzalarken {onder|in} kalemini cebine attı. {onder} gördü ama yeni bir savaş çıkarmamak için sustu; {savas} bitti.'],
  ]);
  K('bar_ayakkabi', 'baris', 2, { grup: 'baris' }, [
    ['Ayakkabılar Eskidi', '{savas} {sure} yıl sonra iki ordunun da ayakkabısı eskiyince durdu. Tek ayakkabıcı {kisi} barış şartlarını tek başına yazdı.', 'yazi'],
    ['Ayakkabılar Eskidi', '{savas} {sure} yıl sonra iki ordunun da ayakkabısı eskiyince durdu. Barışı, ortak ayakkabıcı {kisi} ilan etti.'],
  ]);
  K('bar_sarki', 'baris', 3, { grup: 'baris', enAzSure: 6 }, [
    ['Büyük Barış', '{sure} yıllık {savas} bir gece bitti: iki ordu karanlıkta aynı şarkıyı söylediğini duydu. Nakaratta silahlar bırakıldı, eller alkışa lazımdı.'],
  ]);
  K('bar_koy', 'baris', 2, { grup: 'baris', toprak: 1 }, [
    ['{koy2} El Değiştirdi', '{savas} bitti, {koy2} {halk|e} geçti. Köylüler bunu üç hafta sonra, vergiyi iki kez ödeyince öğrendi.'],
    ['{koy2} Artık {halk}', '{sure} yıllık {savas|in} sonunda {koy2} {halk|e} verildi. Köyün horozu eski önderi selamlamayı sürdürüyor.'],
  ], (d, c) => { c.koy2O.halk = c.halkO.id; });

  // Savaştan sonra: bayram olur, anlamı kayar, yeni kavga çıkarır.
  K('bay_kur', 'senlik', 2, { ani: 'baris', yas: [8, 90], olu: 1, ag: 22, hal: ['senlik', 4], sonra: 'sil', yaz: { tip: 'bayram', al: ['bayram', 'savas', 'nesne'] }, hazir: (d, c) => bayramAdi(d, c) }, [
    ['İlk {bayram}', '{yil} yılında biten {savas} artık bayram. İki tarafın {nesil} {nesne} meselesini baştan canlandırıyor, sonunda herkes özür diliyor.'],
    ['{bayram} İlan Edildi', '{savas|in} bittiği {yil} yılının anısına {bayram} ilan edildi. Törende savaş temsilî yapılıyor; geçen seferden iyi bir savaş.'],
  ]);
  K('bay_unut', 'senlik', 2, { ani: 'bayram', as: 0, yas: [40, 700], olu: 1, ag: 14 }, [
    ['{bayram} Neden Kutlanıyor?', '{bayram|in} neden kutlandığı unutuldu. Üç bilgin dört sebep buldu, {yil} yılında ilan edildiğini belgeleyen dördüncüsü sıkıcı diye elendi.'],
    ['Bayramın Aslı', '{koy|li} {kisi} {bayram|in} {yil} yılında {savas} için başlatıldığını kanıtladı. Kalabalık onu alkışladı ve {nesne} böreğine geri döndü.', (c) => ['tuz', 'ceviz', 'kabak'].indexOf(c.s.nesne) >= 0],
  ]);
  K('bay_uza', 'senlik', 2, { ani: 'bayram', as: [0, 1, 2], yas: [15, 400], olu: 1, hal: ['senlik', 4], sonra: 'kal', hazir: (d, c) => !c.a.s.uzadi }, [
    ['On Bir Günlük Bayram', '{yil} yılından beri bir gün süren {bayram} on bir güne çıkarıldı. On ikinci gün işe giden {kisi} yalnızlıktan geri döndü.'],
  ], (d, c) => { c.a.s.uzadi = 1; });
  K('bay_kavga', 'tuhaf', 2, { ani: 'bayram', as: [0, 1, 2], yas: [20, 500], iki: 1, baris: 1, olu: 1, sonra: 'kal', yaz: kinYaz, hazir: (d, c) => !c.a.s.kavga }, [
    ['Bayramda Kavga', '{bayram|de} {nesne} rolünü kimin oynayacağı yüzünden {koy} ile {koy2} birbirine girdi. {yil} yılında ilan edilen barış bayramı erken dağıldı.', (c) => HAYVANLAR.concat(['kabak', 'merdiven', 'heykel']).indexOf(c.s.nesne) >= 0],
    ['Bayram Pastası', '{yil} yılından beri kutlanan {bayram|de} son dilimi {koy2|li} {kisi2} aldı. {koy} bunun eski {nesne} meselesinin devamı olduğunu ilan etti.'],
  ], (d, c) => { c.a.s.kavga = 1; });
  K('bay_yasak', 'senlik', 2, { ani: 'bayram', as: [0, 1, 2], yas: [30, 500], olu: 1, sonra: 'kal', hazir: (d, c) => !c.a.s.yasak }, [
    ['{bayram} Yasaklandı', '{onder} {yil} yılından beri kutlanan {bayram|i} gürültülü bulup yasakladı. O yıl yasağa rağmen değil, yasak yüzünden iki kat kalabalık oldu.'],
  ], (d, c) => { c.a.s.yasak = 1; });
  K('bay_gazi', 'savas', 1, { ani: 'baris', as: [0], yas: [10, 38], olu: 1, sonra: 'kal', hazir: (d, c) => !c.a.s.gazi }, [
    ['Eski Asker Anlatıyor', '{koy|li} {kisi}, {yil} yılında biten {savas|de} tek başına bir tepeyi tuttuğunu anlattı. Tepenin bundan haberi olmamış.'],
  ], (d, c) => { c.a.s.gazi = 1; });
  K('bay_anit', 'yapi', 2, { ani: 'baris', as: [0], yas: [12, 120], olu: 1, sev: 1, sonra: 'kal', yapi: 'heykel', hazir: (d, c) => !c.a.s.anit }, [
    ['Barış Anıtı', '{koy|de} {yil} yılında biten {savas} için anıt dikildi. Anıtta iki taraf el sıkışıyor, ikisi de biraz fazla sıkıyor.'],
  ], (d, c) => { c.a.s.anit = 1; });

  // --- 4c. İcatlar ---------------------------------------------------------
  // I(id, ad, önkoşullar, en erken yıl, önem, metinler, seçenek)
  //   kalici: karanlık çağda unutulmaz    sir: büyük sırla birlikte gelir

  const ICATLAR = [], ICAT = Object.create(null);
  function I(id, ad, on, yil, onem, metinler, secenek) {
    ICATLAR.push(ICAT[id] = { id, ad, on, yil, onem, kalici: !!(secenek && secenek.kalici), sir: !!(secenek && secenek.sir) });
    K('icat_' + id, 'icat', onem, Object.assign({ grup: 'icat', serbest: 1 }, secenek), metinler, secenek && secenek.etki);
  }
  const KAL = { kalici: 1 };

  I('ocak', 'ateş ocağı', [], 1, 2, [
    ['Ateş Bir Yere Bağlandı', '{koy|li} {kisi} taşları halka yapıp ateşi ortasına koydu. O güne kadar ateşin peşinden koşuyorlardı.'],
  ], KAL);
  I('merdiven', 'merdiven', [], 5, 2, [
    ['Merdiven', '{koy|li} {kisi} merdiveni icat etti. İlk gün bütün köy çatıya çıktı; merdiveni de yukarı aldıkları için ertesi gün hâlâ oradaydılar.'],
  ], KAL);
  I('ag', 'balık ağı', [], 8, 2, [
    ['Boşlukları Bağlamak', '{koy|li} {kisi} delikleri iple birbirine bağladı, adına balık ağı dedi. “Bunun çoğu boşluk” diyenler akşam balık yedi.'],
  ], KAL);
  I('sal', 'sal', [], 6, 2, [
    ['Üç Kütük Bir Arada', 'Geldikleri tekneyi çoktan yakacak yapmışlardı. {koy|li} {kisi} üç kütüğü bağlayıp salı buldu; sal yalnız sola gidiyor.'],
  ], KAL);
  I('comlek', 'çömlek', ['ocak'], 9, 2, [
    ['Ateşte Unutulan Çamur', '{koy|li} {kisi} çamuru ateşte unuttu, sabah çömleği icat etmiş olarak uyandı. Çorba ilk kez avuçtan başka bir şeyden içildi.'],
  ], KAL);
  I('peynir', 'peynir', ['comlek'], 16, 2, [
    ['Unutkanlığın Faydası', '{koy|li} {kisi} sütü unuttu, dokuz gün sonra hatırladı ve adına peynir dedi. Unutkanlık ilk kez bir işe yaradı.'],
  ]);
  I('tuz', 'tuz tavası', ['comlek'], 14, 2, [
    ['Deniz Kurudu, Tuz Kaldı', '{koy|li} {kisi} deniz suyunu ateşte unuttu ve tuz tavasını bulmuş oldu. Çorba tartışmaları yeni bir döneme girdi.'],
  ], { kiyi: 1 });
  I('dokuma', 'dokuma tezgâhı', ['ag'], 18, 2, [
    ['İlk Kumaş', '{koy|li} {kisi} dokuma tezgâhını kurdu, ilk gömlek yamuk çıktı. {koy|de} o yıl omuzlar gömleğe uyduruldu.'],
  ], KAL);
  I('tekerlek', 'tekerlek', ['merdiven'], 20, 3, [
    ['Tekerlek Bulundu', '{koy|li} {kisi} tekerleği buldu. Ne işe yaradığını {kacyil} yıl sonra buldular.'],
  ], { kalici: 1, hazir: (d, c) => { c.n = tam(d, 7, 14); c.s.kacyil = sayiYaz(c.n); }, etki: (d, c) => {
    planla(d, 'teker_is', aniOzel(d, c, { kisi: yuva(c, 'kisi') }), d.tick + c.n * YIL);
  } });
  I('saz', 'saz', ['dokuma'], 26, 2, [
    ['Gergin İp', '{koy|li} {kisi} gergin bir ipe dokununca sazı buldu. {koy} önce sevindi, sonra {kisi|in} tek şarkı bildiğini öğrendi.'],
  ]);
  I('sabun', 'sabun', ['comlek'], 34, 2, [
    ['Sabun', '{koy|li} {kisi} külle yağı karıştırıp sabunu buldu. {koy|de} akrabalar birbirini ilk kez tam olarak gördü.'],
  ]);
  I('kemer', 'taş kemer', ['tekerlek'], 40, 2, [
    ['Ayakta Duran Eğri', '{koy|li} {kisi} taşları eğri dizip ayakta tuttu, adına kemer dedi. Altından geçmek iki hafta boyunca cesaret sayıldı.'],
  ]);
  I('degirmen', 'değirmen', ['tekerlek'], 46, 2, [
    ['Suya İş Verildi', '{koy|li} {kisi} suya iş verip değirmeni kurdu. Un bollaştı, artık herkesin yarı beyaz bir görüşü var.'],
  ]);
  I('lamba', 'yağ lambası', ['comlek'], 52, 2, [
    ['Geceler Uzadı', '{koy|li} {kisi} yağ lambasını yaptı. Erken yatanlarla geç yatanlar aynı evde yaşadıklarını o kış öğrendi.'],
  ]);
  I('dugme', 'düğme', ['dokuma'], 58, 2, [
    ['Düğme', '{koy|li} {kisi} düğmeyi buldu, ilik için dört yıl daha beklendi. O arada düğmeler çok beğenildi.'],
  ]);
  I('yazi', 'yazı', ['comlek'], 60, 3, [
    ['Yazı Bulundu', '{koy|li} {kisi} yazıyı buldu. Adanın ilk yazılı metni bir alacak listesi, ikincisi bir itirazdır.'],
  ], KAL);
  I('cep', 'cep', ['dokuma'], 70, 2, [
    ['Ellerin Yeri', '{koy|li} {kisi} gömleğine küçük bir torba dikip cebi buldu. O güne kadar kimse ellerini ne yapacağını bilmiyordu.'],
  ]);
  I('takvim', 'takvim', ['yazi'], 72, 2, [
    ['Takvim', '{koy|li} {kisi} takvimi yaptı. {onder} doğum gününü öğrenince kaçırdığı bütün kutlamaları geriye dönük istedi.'],
  ]);
  I('yelken', 'yelken', ['sal', 'dokuma'], 74, 3, [
    ['Denize Açılan Çarşaf', '{koy|li} {kisi} kurusun diye çarşafı direğe astı ve yelkeni bulmuş oldu. Bunu anladığında kumsal çoktan küçülmüştü.'],
  ], { kiyi: 1 });
  I('para', 'kabuk para', ['yazi'], 80, 2, [
    ['Kabuk Para', '{koy|de} {kisi|in} önerisiyle deniz kabuğu para yerine geçti. Kumsalda dalgın dalgın yürümek bir gecede meslek oldu.'],
  ]);
  I('vinc', 'vinç', ['kemer'], 84, 2, [
    ['Ağır İşler', '{koy|li} {kisi} vinci yaptı. İlk kaldırılan şey bir inekti; inek yukarıdan bakınca köyü pek beğenmedi.'],
  ]);
  I('kagit', 'kâğıt', ['yazi', 'dokuma'], 88, 2, [
    ['Kâğıt', '{koy|li} {kisi} eski gömleklerden kâğıt yaptı. Uzun yazarlar o kış çok üşüdü.'],
  ]);
  I('can', 'çan', ['tekerlek'], 92, 2, [
    ['İlk Çan', '{koy|li} {kisi} ilk çanı döktü, sesine herkes hayran kaldı. Gece çalmaması gerektiği ona ikinci gece anlatıldı.'],
  ]);
  I('ucurtma', 'uçurtma', ['dokuma'], 96, 2, [
    ['Uçurtma', '{koy|li} {kisi} uçurtmayı buldu. Rüzgârlı günlerde ipin hangi ucunun çocuk olduğu karışıyor.'],
  ]);
  I('semsiye', 'şemsiye', ['dokuma'], 100, 2, [
    ['Şemsiye İşe Yaradı', '{koy|li} {kisi} şemsiyeyi icat etti. O yıl hiç yağmur yağmadı, {kisi} bunu da şemsiyenin başarısı saydı.'],
  ]);
  I('kilit', 'kilit', ['tekerlek'], 104, 2, [
    ['Kilit Hazır', '{koy|li} {kisi} kilidi yaptı, anahtarı ertesi hafta yapacaktı. {koy} ambarı hiç o hafta kadar iyi korunmadı.'],
  ]);
  I('posta', 'posta güvercini', ['yazi'], 108, 2, [
    ['Uçan Mektuplar', '{koy|li} {kisi} güvercinlere mektup taşımayı öğretti. Cevaplar gecikince kuşların mektupları okuduğundan şüphelenildi.'],
  ]);
  I('fener', 'deniz feneri', ['lamba', 'yelken'], 112, 2, [
    ['Kıyıdaki Işık', '{koy|li} {kisi} kıyıya deniz feneri yaptı. Gemiler artık kayaları çok net görerek çarpıyor.'],
  ], { kiyi: 1, yapi: 'fener' });
  I('pusula', 'pusula', ['yelken'], 116, 2, [
    ['Pusula', '{koy|li} {kisi} hep aynı yönü gösteren huysuz bir iğne buldu. Kaptanlar artık hangi yöne kaybolduklarını biliyor.'],
  ]);
  I('hesap', 'hesap tahtası', ['para'], 120, 2, [
    ['Hesaplar Yeniden Yapıldı', '{koy|li} {kisi} hesap tahtasını yaptı. İlk gün üç alacağın aslında borç olduğu çıktı ve pazar iki gün kapandı.'],
  ]);
  I('cam', 'cam', ['ocak', 'tuz'], 124, 2, [
    ['Kum Fazla Pişince', '{koy|li} {kisi} kumu fazla pişirip camı buldu. O hafta üç kişi, orada olmadığına yemin ettiği bir kapıya çarptı.'],
  ]);
  I('surup', 'öksürük şurubu', ['comlek', 'yazi'], 128, 2, [
    ['Öksürük Bitti', '{koy|li} hekim {kisi} öksürük şurubunu buldu. Tadı o kadar kötü ki {koy|de} artık kimse öksürmüyor.'],
  ]);
  I('dondurma', 'dondurma', ['tuz', 'peynir'], 132, 2, [
    ['Kış Özlendi', '{koy|li} {kisi} karı sütle karıştırıp dondurmayı buldu. {koy|de} tarihte ilk kez biri kışı özledi.'],
  ]);
  I('kahve', 'kahve', ['ocak', 'degirmen'], 138, 2, [
    ['Uyumayan Keçi', '{koy|li} {kisi|in} keçisi bir çalıyı yiyip üç gün uyumadı, kahve böyle bulundu. Meclis toplantıları o günden beri daha uzun.'],
  ]);
  I('sukemeri', 'su kemeri', ['kemer', 'vinc'], 142, 2, [
    ['Su Eve Geldi', '{koy|e} {kisi|in} yaptığı su kemeriyle su geldi. Kuyu başında toplanmak için artık yeni bir bahane gerekiyor.'],
  ], { tatli: 1 });
  I('gozluk', 'gözlük', ['cam'], 150, 2, [
    ['Gözlük', '{koy|li} {kisi} iki cam parçasını burnuna oturttu. Gözlük yayılınca üç nişan ve bir heykel yeniden değerlendirildi.'],
  ]);
  I('saat', 'saat', ['takvim', 'degirmen'], 156, 3, [
    ['Saat Kuruldu', '{koy|li} {kisi} dişlilerden saati yaptı. Böylece adada tarihte ilk kez biri geç kaldı.'],
  ]);
  I('catal', 'çatal', ['tekerlek'], 164, 2, [
    ['Çatal', '{koy|li} {kisi} çatalı icat etti ve çorbayla denedi. Buluşun değeri bir kuşak sonra anlaşıldı.'],
  ]);
  I('susuzcan', 'sessiz çan', ['can'], 170, 2, [
    ['Kimseyi Rahatsız Etmeyen Çan', '{koy|li} {kisi} sessiz çanı icat etti. Çaldığını kimse duymadığı için çok başarılı bulunuyor.'],
  ]);
  I('matbaa', 'matbaa', ['kagit', 'can'], 182, 3, [
    ['Matbaa', '{koy|li} {kisi} matbaayı kurdu. İlk kitapta bir yazım yanlışı çıktı; ikinci kitap, birinciden özür diliyor.'],
  ]);
  I('mercek', 'mercek', ['cam'], 176, 2, [
    ['Büyüten Cam', '{koy|li} {kisi} ortası şişkin bir cam döktü ve merceği buldu. Bir karıncaya bakıp özür diledi, sonra bütün karıncalardan.'],
  ], { sir: 1 });
  I('teleskop', 'teleskop', ['mercek'], 198, 2, [
    ['Teleskop', '{koy|li} {kisi} iki merceği bir boruya dizip teleskopu buldu. İlk baktığı yer komşunun mutfağıydı, gök ikinci sırada.'],
  ], { sir: 1 });
  I('gecesaati', 'gece güneş saati', ['takvim', 'lamba'], 190, 2, [
    ['Güneş Saatinin Gecesi', '{koy|li} {kisi} güneş saatinin gece modelini yaptı. Kullanmak için elde lambayla çevresinde dönmek gerekiyor.'],
  ]);
  I('havaifisek', 'havai fişek', ['kagit', 'tuz'], 196, 2, [
    ['Bir Gecelik Gündüz', '{koy|li} {kisi} baharat ararken havai fişeği buldu. {koy|in} horozları o geceden beri kendine gelemedi.'],
  ], { hal: ['senlik', 3] });
  I('ikisapka', 'iki kişilik şapka', ['dugme'], 210, 2, [
    ['İki Kişilik Şapka', '{koy|li} {kisi} iki kişilik şapkayı icat etti. Alan ilk çift barıştı, ikincisi ayrı yönlere yürüdü.'],
  ]);
  I('balon', 'balon', ['ucurtma', 'lamba'], 238, 3, [
    ['Havalanan Sepet', '{koy|li} {kisi} sıcak havayla dolan bir çuvala sepet bağladı ve havalandı. Yükselmeyi iyi hesaplamıştı, inmeyi yolda düşündü.'],
  ]);
  I('buhar', 'buhar kazanı', ['saat', 'vinc'], 268, 3, [
    ['Buhar Kazanı', '{koy|li} {kisi} çorba kapağının neden zıpladığını araştırıp buhar kazanını yaptı. Kazan çalışıyor; neye yaradığı için yarışma açıldı.'],
  ]);
  I('bisiklet', 'bisiklet', ['saat', 'tekerlek'], 286, 2, [
    ['İki Tekerlek Arka Arkaya', '{koy|li} {kisi} bisikleti yaptı ve düşmemenin sırrını buldu: durmamak. Üç köy ötede hâlâ sürüyor.'],
  ]);
  I('dalis', 'dalış fıçısı', ['cam', 'vinc'], 296, 2, [
    ['Denizin Dibinde', '{koy|li} {kisi} camlı bir fıçıyla denizin dibine indi. Gördüklerini herkese anlattı; balıklar da onu anlatıyor olmalı.'],
  ], { kiyi: 1 });
  I('telli', 'telli haber', ['can', 'buhar'], 312, 3, [
    ['Telle Konuşma', '{koy|li} {kisi} iki köy arasına tel gerip haber yolladı. İlk mesaj “Duyuyor musun”, gelen ilk cevap “Ne” oldu.'],
  ]);
  I('isikkutu', 'ışık kutusu', ['mercek', 'kagit'], 326, 2, [
    ['Yüzü Kâğıda Çıkaran Kutu', '{koy|li} {kisi} yüzleri kâğıda geçiren bir ışık kutusu yaptı. Kimse kendini beğenmedi; {kisi} kutuyu değil yüzleri suçladı.'],
  ]);
  I('planor', 'planör', ['balon'], 340, 2, [
    ['Kanatla İnmek', '{koy|li} {kisi} tepeden kanatla atladı ve epey uçtu. İniş, ambarın çatısına göre yumuşaktı.'],
  ]);

  // Teker teker gelen devam: tekerleğin ne işe yaradığı.
  K('teker_is', 'icat', 2, { grup: 'teker_is', ani: 'ozel', olu: 1, serbest: 1 }, [
    ['Tekerleğin İşi Anlaşıldı', '{kisi|in} {yil} yılında bulduğu tekerleğin ne işe yaradığı anlaşıldı: yükün üstüne değil, altına konuyormuş.'],
  ]);

  // Karanlık çağda unutulan ve yeniden bulunan icatlar.
  K('unut_usta', 'tuhaf', 2, { grup: 'unut' }, [
    ['Unutulan: {icat}', 'Son ustası ölünce {icat|i} bilen kalmadı. {yil} yılında {kisi|in} bulduğu şey artık {koy|de} kapı tutuyor.'],
    ['Bir Bilen Vardı', 'Herkes {icat|i} bir başkası biliyor sanıyordu, kimse bilmiyormuş. {yil} yılının büyük buluşu {koy|de} sessizce unutuldu.'],
  ]);
  K('unut_kilavuz', 'tuhaf', 2, { grup: 'unut' }, [
    ['Kılavuz Çorba Altlığı Oldu', '{yil} yılında bulunan {icat|in} yapım kılavuzu {koy|de} sıcak tencere altında bulundu. Yalnız son cümlesi okunuyor: “Sakın unutmayın.”'],
  ]);
  K('unut_muze', 'tuhaf', 2, { grup: 'unut' }, [
    ['Ne Olduğu Bilinmiyor', '{koy|de} çocuklar tavan arasında {icat|e} benzer bir şey buldu, büyükler de tanımadı. {yil} yılının gururu bir hafta top niyetine kullanıldı.'],
  ]);
  const YEN = { grup: 'yeniden' };
  K('yen_harabe', 'icat', 2, YEN, [
    ['Yeniden Bulundu: {icat}', '{koy|li} {yeni} {icat|i} yeniden icat etti. {yil} yılında {kisi|in} bulduğu hatırlatılınca “O deneme olmuş” dedi.'],
  ]);
  K('yen_dede', 'icat', 2, YEN, [
    ['{icat} Geri Döndü', '{koy|li} {yeni}, {yil} yılında bulunup sonra unutulan {icat|i} bir sandık dibinde buldu. Tozunu aldı ve kendi buluşu olarak sundu.'],
  ]);
  K('yen_tesaduf', 'icat', 2, YEN, [
    ['İkinci Kez İlk Kez', '{icat} {koy|de} ikinci kez ilk kez bulundu. {yeni} kutlandı, {yil} yılındaki {kisi} için de bir dakika mahcup duruldu.'],
  ]);
  K('yen_cocuk', 'icat', 2, YEN, [
    ['Çocuk Oyuncağıymış', '{yil} yılının unutulan buluşu {icat|i} {koy|li} küçük {yeni} oynarken yaptı. Bilginler tebrik edip odadan yavaşça çıktı.'],
  ]);
  K('yen_kitap', 'icat', 2, Object.assign({ icat: 'yazi' }, YEN), [
    ['Tarif Eksik Çıktı', '{koy|li} {yeni} {yil} yılından kalma tarifle {icat|i} yeniden yaptı. Tarifin altındaki “gerisini biliyorsunuz” notu iki yıl aldı.'],
  ]);
  K('yen_kavga', 'icat', 2, YEN, [
    ['Biz Zaten Biliyorduk', '{koy|li} {yeni} unutulmuş {icat|i} yeniden yapınca bütün köy “Biz biliyorduk” dedi. {yil} yılından kalma tarif her evden çıktı, hepsi okunmamıştı.'],
  ]);

  function aniOzel(d, c, s) {
    return { id: d.ic.kimlik++, tip: 'ozel', yil: d.yil, son: d.yil, as: 0, koy: c.koyO.id, koy2: 0, x: c.koyO.x, y: c.koyO.y, olum: d.yil + 40, s };
  }

  // --- 4d. Çağlar, önderler, büyük sır, müdahaleler -------------------------

  K('altin_gurur', 'bereket', 3, { grup: 'altin' }, [
    ['Altın Çağ', '{koy} adanın gözbebeği oldu, ambarlar kapanmıyor. İnsanlar artık yalnız acıktığı için değil, canı sıkıldığı için de tartışıyor.'],
    ['Bolluk Yılları', 'Ada hiç olmadığı kadar kalabalık ve tok: {nufus} kişi. {koy|de} şiir yazanların sayısı okuyanları geçti.'],
  ]);
  K('altin_isik', 'bereket', 3, { grup: 'altin' }, [
    ['Parlak Çağ Başladı', '{onder} çağın adını “Parlak” koydu ve başladığını ilan etti. İlk iş olarak bir önceki çağın kusurları sergilendi, bilet kuyruğu üç gün sürdü.'],
  ]);
  K('cokus_toplanti', 'felaket', 3, { grup: 'cokus' }, [
    ['Büyük Toplantı', '{onder} herkesi önemli bir konu için topladı. Toplantı üç yıl sürdü, tarlalar ekilmedi, köyler dağıldı; konunun ne olduğu tutanakta yok.'],
  ]);
  K('cokus_kabuk', 'felaket', 3, { grup: 'cokus', icat: 'para' }, [
    ['Büyük Kabuk Çöküşü', 'Biri yüksek sesle kumsalın bedava deniz kabuğu dolu olduğunu söyledi. Adanın parası o öğleden sonra bitti, pazarlar ertesi sabah açılmadı.'],
  ]);
  K('cokus_kus', 'felaket', 3, { grup: 'cokus' }, [
    ['Büyük Küslük', 'Bütün köyler aynı yıl birbirine küstü. Yollar otlandı, pazarlar kapandı; herkes önce ötekinin konuşmasını bekliyor.'],
  ]);
  K('cokus_kul', 'felaket', 3, { grup: 'cokus' }, [
    ['Külden Kış', '{dag} uyandı ve gök iki yıl gri kaldı. Çorbaya bile kül düştü; ekin tutmayınca şehirler sessizce boşalmaya başladı.'],
  ]);
  K('cokus_usta', 'felaket', 3, { grup: 'cokus' }, [
    ['Ustalar Emekli Oldu', 'Adanın bütün ustaları aynı bahar emekli oldu, çırakların not almadığı o zaman anlaşıldı. Önce saatler durdu, sonra değirmenler, sonra pazar.', 'saat'],
    ['Ustalar Emekli Oldu', 'Adanın bütün ustaları aynı bahar emekli oldu, çırakların not almadığı o zaman anlaşıldı. Önce değirmenler durdu, sonra pazar.'],
  ]);
  K('cokus_yagmur', 'felaket', 3, { grup: 'cokus', hava: 'kurak' }, [
    ['Üç Yağmursuz Yıl', 'Üç yıl yağmur yağmadı, {gol} bir tabağa döndü. Büyük köyler küçüldü, küçükler unutuldu, şemsiyeciler ilk giden oldu.', 'semsiye'],
    ['Üç Yağmursuz Yıl', 'Üç yıl yağmur yağmadı, {gol} bir tabağa döndü. Büyük köyler küçüldü, küçükler unutuldu.'],
  ], (d) => { d.ic.kurak = d.tick + 12; });
  const DOGUS = { grup: 'dogus', hazir: (d, c) => { const g = d.ic.cagIzi; if (!g) return false; c.s.yil = g[0]; } };
  K('dogus_tarla', 'bereket', 3, DOGUS, [
    ['Yeniden Başlamak', '{koy|de} biri, {yil} yılından beri ilk kez gelecek yıl için plan yaptı. Haber duyulunca bütün ada tohum istemeye geldi.'],
  ]);
  K('dogus_fener', 'bereket', 3, DOGUS, [
    ['Işıklar Geri Geldi', '{yil} yılındaki çöküşten sonra ilk kez iki köy birbirinin ışığını gördü. {koy} el salladı, öbürü de; kim olduklarını sormak ertesi güne kaldı.'],
  ]);
  K('dogus_pazar', 'bereket', 3, DOGUS, [
    ['Pazar Yeniden Kuruldu', '{koy|de}, {yil} yılındaki çöküşten beri kapalı duran pazar açıldı. İlk satılan şey, pazarın nasıl kurulduğunu anlatan bir hatıraydı.'],
  ]);

  // Önder değişimi. {eski}: giden, {yeni}: gelen, {sure}: kaç yıl kaldı.
  const O = { grup: 'onder' };
  K('ond_minder', 'onder', 1, O, [['Yeni Önder: {yeni}', '{halk|in} önderi {eski} {sure} yıl sonra yaşlılıktan öldü. Yerine geçen {yeni} ilk iş koltuğun minderini değiştirdi.']]);
  K('ond_susma', 'onder', 1, O, [['En Uzun Susan', '{halk} yeni önderini susma yarışmasıyla seçti. {yeni} kazandı; bunu ona dört gün sonra söyleyebildiler.']]);
  K('ond_balik', 'onder', 1, O, [['Önder Balığa Gitti', '{eski} önderlikten sıkıldığını söyleyip balığa gitti. {yeni} vekâleten başa geçti, asıl konusu bir daha açılmadı.']]);
  K('ond_sandalye', 'onder', 2, O, [['Sandalye Kırıldı', '{eski|in} makam sandalyesi {sure} yıl sonra kırıldı, {halk} bunu işaret saydı. Yerine sandalyeyi yapan marangoz {yeni} seçildi.'], ['Koltuk Dar Geldi', '{eski} {sure} yılda koltuğa sığmaz oldu. {halk} koltuğu değiştirmek pahalı diye önderi değiştirdi; {yeni} gayet ince biri.']]);
  K('ond_iptal', 'onder', 1, O, [['Yeni Dönem', '{yeni} {halk|in} başına geçti ve {eski|in} bütün kararlarını iptal etti. Sonra aynılarını tek tek yeniden çıkardı.']]);
  K('ond_kura', 'onder', 1, O, [['Kurayla Önder', '{halk} önderini kurayla belirledi, {yeni} çıktı. Torbada başka isim olmadığı sonradan anlaşıldı.']]);
  K('ond_kapi', 'onder', 2, O, [['Kapıdan Geçerken Seçildi', '{halk|in} önderliği için iki aday berabere kaldı, orta yol olarak {yeni} seçildi. Aday değildi, kapının önünden geçiyordu.'], ['Yanlışlıkla Önder', '{yeni} {halk|in} meclisine komşusunu şikâyete gitti, önder olarak çıktı. Komşusu o akşam kendiliğinden özür diledi.']]);
  K('ond_kahvalti', 'onder', 2, O, [['Koltuk Kapan Kazandı', '{yeni} erken kalkıp önder koltuğuna oturdu. {eski} kahvaltıdan dönünce yer bulamadı ve {halk|in} yönetimi böylece değişti.'], ['Kahvaltı Darbesi', '{eski} “Birazdan gelirim” deyip çıktı, mührü masada kaldı. {yeni} mührü kullanmayı biliyordu; {halk} akşama yeni önderine alışmıştı.']]);
  K('ond_uzun', 'onder', 2, { grup: 'onder', enAzSure: 34 }, [['{sure} Yıllık Önder', '{eski} {sure} yıl sonra koltuktan ayrıldı. {halk} başka önder adı bilmediği için {yeni|i} hâlâ {eskiad} diye çağırıyor.']]);
  K('ond_cocuk', 'onder', 2, O, [['Yedi Yaşında Önder', '{yeni} yedi yaşında {halk|in} başına geçti. İlk fermanı öğle uykusunu kaldırdı, akşamüstü çıkan ikincisi geri getirdi.'], ['Küçük Önder', '{halk|in} başına küçük {yeni} geçti. Meclis kararları artık resimli, ıspanak ise ada sınırları dışına çıkarıldı.']]);
  K('ond_vasiyet', 'onder', 1, O, [['“Siz Anlarsınız”', '{eski} yerine kimi bıraktığı sorulunca “Siz anlarsınız” dedi ve öldü. Anlaşılmadı; {halk} erken gelen {yeni|i} seçti.']]);
  K('ond_agac', 'onder', 1, O, [['Yüksekten Yönetim', '{halk|in} yeni önderi {yeni} törende bir ağaca çıktı. İnemediği için ilk ay adayı oradan yönetti, sonraki ay alıştı.']]);
  K('ond_ses', 'onder', 1, O, [['Sesi En Gür Olan', '{eski} öldü, {halk} meydanda yeni önder tartıştı. {yeni} yalnızca “Yemek hazır” diye bağırmıştı ama herkes ona baktı.']]);
  K('ond_emekli', 'onder', 1, O, [['Önder Emekli Oldu', '{eski} {sure} yıl sonra önderliği bıraktı ve bahçesine çekildi. Oradan her sabah {yeni|e} ne yapmaması gerektiğini bağırıyor.']]);
  K('ond_ikiz', 'onder', 1, O, [['Aynısından Bir Tane Daha', '{yeni} {halk|in} başına geçti. {eski|e} çok benzediği için halk değişikliği üçüncü ayda fark etti.']]);

  // Büyük sır, beş aşama ve sonrası. {y1}, {k1}: birinci aşamanın yılı ve kişisi.
  const SIR = { gok: [0, 5] };
  const sirK = (id, onem, grup, metinler, ek) => K(id, 'sir', onem, Object.assign({ grup }, SIR, ek), metinler);
  sirK('sir_parmak', 3, 'sir1', [
    ['Gökte Parmak İzi', '{koy|li} {k1} ve arkadaşları gökte kocaman bir parmak izi gördüklerini söyledi. Büyükler “Buluttur” deyip onları yemeğe çağırdı.'],
    ['Çocukların Gördüğü', '{koy|de} çocuklar göğün lekeli olduğunu söyledi, {k1} lekeyi kuma çizdi: bir parmak izi. Kimse inanmadı, çizime basıp geçtiler.'],
  ], { serbest: 1 });
  sirK('sir_karardi', 3, 'sir2', [
    ['Gök Karardı ve Yandı', '{koy|li} bilgin {k2}, göğün bazen birden karardığını, sonra yandığını yazdı. Kenarda bir not var: “{y1} yılındaki çocuklara bir sorsaydık.”'],
    ['Göğün Göz Kırpması', 'Rahip {k2} gök kararıp yeniden yanınca saati not etti, aynı şey ertesi gün de oldu. {y1} yılında {k1|e} gülenlerin torunları da gülmeyi bıraktı.'],
  ], { serbest: 1 });
  sirK('sir_yuz', 3, 'sir3', [
    ['Gökteki Yüz', '{k3} teleskopu göğe çevirdi: ışıklı bir dikdörtgen, içinde kocaman bir yüz. “Bize bakıyor” dedi, “ağzı da biraz açık.”'],
    ['Bakan Biri Var', '{koy|li} {k3} teleskopta ışıklı bir dikdörtgen ve bir yüz gördü. {y1} yılının parmak izi böylece sahibini buldu; {k1|den} özür dilemek için geç kalındı.'],
  ], { serbest: 1 });
  sirK('sir_ikiye', 3, 'sir4', [
    ['Ada İkiye Bölündü', '{y3} yılında görülen yüz için ne yapılacağında anlaşılamadı. El Sallayanlar her sabah göğe el sallıyor, Saklananlar şapkayla geziyor.'],
    ['El Sallayanlar ve Saklananlar', '{k3|in} {y3} yılında gördüğü yüz adayı ikiye ayırdı. Yarısı el sallıyor, yarısı çalı taklidi yapıyor; aynı evde ikisi de var.'],
  ], { serbest: 1 });
  sirK('sir_gunaydin', 3, 'sir5', [
    ['Kumsalda Dev Harfler', 'Bütün ada kumsala indi ve göktekine kocaman harflerle GÜNAYDIN yazdı. Ü harfinin noktaları için iki tekne feda edildi.'],
    ['GÜNAYDIN', '{y3} yılından beri bakan yüze ilk kez bir şey söylendi: kumsala GÜNAYDIN yazıldı. Saklananlar da yardım etti, ama çalı kılığında.'],
  ], { serbest: 1 });
  sirK('gok_yasa', 2, 'yasa_gok', [
    ['El Sallama Yasası', '{onder} sabahları göğe el sallamayı zorunlu kıldı. Yorulanlar için tahta kol serbest; {koy|de} rüzgârlı günlerde herkes çok nazik görünüyor.'],
    ['Şapka Yasası', '{onder}, {y3} yılından beri izlendikleri için geniş şapkayı zorunlu kıldı. {koy|de} kimse kimseyi tanıyamadı, iki toplantı yanlış kişilerle yapıldı.'],
  ], { serbest: 1 });
  sirK('gok_sakla', 2, 'sakla_gok', [
    ['Ağaç Kılığında Yedi Ay', '{koy|li} Saklananlar görünmemek için yedi ay ağaç kılığında yaşadı. Üçüne kuş yuva yaptı, biri baharda yaprak açtığını iddia ediyor.'],
    ['Boyalı Damlar', '{koy|de} Saklananlar bütün damları çimen rengine boyadı. Gökteki yüz kandı mı bilinmiyor, keçiler kandı.'],
  ], { serbest: 1 });
  sirK('gok_baris', 2, 'baris_gok', [
    ['El Sallayanlarla Barış', '{y4} yılından beri süren tartışma bitti: el sallamak serbest, isteyen çalının arkasından sallar. Belgeyi iki taraf da göğe göstererek imzaladı.'],
    ['Göğün Altında Barış', 'El Sallayanlar ile Saklananlar {y4} yılındaki ayrılığı kapattı. Ortak karar: Gökteki yüz bakıyorsa ayıp olmasın, meydan süpürülsün.'],
  ], { serbest: 1 });

  // Kumsaldaki yazı değiştikçe. Her yazı kendi kalıbıdır.
  const kum = (yazi, baslik, metin, ek) => K('kum_' + yazi.replace(/ /g, '_'), 'sir', 2, Object.assign({ grup: 'kum', kum: yazi }, SIR, ek), [[baslik, metin]]);
  kum('UYUDUN MU', 'Kumsala Bir Soru', 'Gökteki yüz haftalardır görünmüyordu. Kumsala UYUDUN MU yazıldı, soru işaretine kum yetmedi.');
  kum('BİZ İYİYİZ', 'Merak Etmesin Diye', 'Göktekinin merak etmiş olabileceği düşünüldü ve kumsala BİZ İYİYİZ yazıldı. {koy|de} iki kişi buna itiraz etti.');
  kum('KEÇİ NEREDE', 'Yukarıdan Daha İyi Görülür', '{koy|li} {kisi|in} keçisi kayboldu. Yukarıdan daha iyi görülür diye kumsala KEÇİ NEREDE yazıldı; keçi N harfinin üstünde bulundu.');
  kum('ÇORBA HAZIR', 'Göğe Davet', 'Kumsala ÇORBA HAZIR yazıldı ve bir tabak ayrıldı. Gelen olmadı, tabağı her akşam biri boşaltıyor ama kimse üstüne alınmıyor.');
  kum('SEN KİMSİN', 'Nihayet Soruldu', '{y3} yılından beri izleyen yüzün adını kimsenin sormadığı fark edildi. Kumsala SEN KİMSİN yazıldı, cevap için defter de açıldı.');
  kum('CAMI SİL', 'Göğe Temizlik Uyarısı', 'Gökteki parmak izinin {y1} yılından beri silinmediği hesaplandı. Kumsala kibarca CAMI SİL yazıldı.');
  kum('SU İÇTİN Mİ', 'Hekimden Göğe', 'Gökteki yüzün saatlerdir kıpırdamadan baktığı görüldü. Hekim {kisi|in} tavsiyesiyle kumsala SU İÇTİN Mİ yazıldı.');
  kum('ARKANA BAK', 'Çocukların Şakası', '{koy|li} çocuklar gece gizlice kumsala ARKANA BAK yazdı. Yüz gerçekten arkasına baktı; ada dokuz gün güldü.');
  kum('KEDİN Mİ O', 'Tüylü Gölge', 'Gökteki yüzün önünden kocaman, tüylü bir şey geçti. Tapınaklar kapandı, kumsala KEDİN Mİ O yazıldı.');
  kum('KİM KAZANDI', 'Yukarıdan Gören Bilir', '{savas|i} kimin kazandığı {yil} yılından beri tartışılıyordu. Yukarıdan görmüştür diye kumsala KİM KAZANDI yazıldı.', { ani: 'baris', olu: 1, sonra: 'kal', yas: [1, 200], ag: 16 });
  kum('BAYRAM VAR', 'Gök de Davetli', '{yil} yılından beri kutlanan {bayram} için kumsala BAYRAM VAR yazıldı. Gökteki yüz gülümsedi ya da esnedi, iki görüş var.', { ani: 'bayram', olu: 1, sonra: 'kal', yas: [5, 400], as: [0, 1, 2] });
  kum('NE YİYORSUN', 'Göktekinin Yemeği', 'Gözlemevi yüzün bir şey çiğnediğini bildirdi. Kumsala NE YİYORSUN yazıldı, aşçılar cevabı üç yıl bekledi.', { icat: 'teleskop' });
  kum('SAÇIN GÜZEL', 'Göğe İltifat', '{koy|li} {kisi} “Hep bir şey istiyoruz, ayıp” dedi. Kumsala SAÇIN GÜZEL yazıldı; o hafta hava çok açıktı.');
  kum('İYİ GECELER', 'Adaya da Uyku Lazım', 'Yüzün gündüzleri yok olup geceleri geldiği anlaşıldı. Kumsala İYİ GECELER yazıldı ve bütün ada bir geceliğine onu bekledi.');
  kum('ESNEDİN GÖRDÜK', 'Bulaşıcı Esneme', 'Gökteki yüz esnedi, ardından bütün ada esnedi. Kumsala ESNEDİN GÖRDÜK yazıldı, ertesi sabah herkes geç kalktı.');
  kum('DEVAMI YARIN', 'Uzun Mektup', 'Kumsala adanın bütün tarihi yazılmak istendi, yer daha 4 yılında bitti. Sona DEVAMI YARIN kondu ve konu kapandı.');
  kum('SES ÇIKARMA', 'Bebek Uyudu', '{koy|de} üç gün ağlayan bir bebek sonunda uyudu. Ne olur ne olmaz diye kumsala, göktekine de SES ÇIKARMA yazıldı.');
  kum('HARFLER KAYDI', 'Dalgalar Karıştı', 'Gece dalga gelip yazıyı bozdu, sabah okunan şey ayıptı. Özür olarak kumsala HARFLER KAYDI yazıldı.');
  kum('DAHA SOLA', 'Yağmur İçin Tarif', 'Yağmur hep yanlış tarlaya düşüyordu. Kumsala DAHA SOLA yazıldı; {koy} şimdi de solun kime göre olduğunu tartışıyor.');
  kum('ÖZLEDİK', 'Uzun Sessizlik', 'Gök aylarca karanlık kaldı. Saklananların torunları bile kumsala indi ve hep birlikte ÖZLEDİK yazıldı.');
  kum('BURASI DOLU', 'Misafir Endişesi', '{onder}, göktekinin inip yerleşebileceğini hesapladı. Kumsala BURASI DOLU yazıldı, altına küçük harflerle “ama sen gel” eklendi.');
  kum('CEVAP YAZ', 'Sabır Taştı', '{y5} yılından beri yazıyorlar, tek satır cevap yok. {koy|liler} kumsala CEVAP YAZ yazdı, sonra fazla sert buldu ama silmedi.');
  kum('PARDON', 'Göğe Özür', '{kisi} dün geceki yazıyı fazla sert buldu. Kumsala PARDON yazıldı; neyin özrü olduğu yazılmadığı için herkes üstüne alındı.');
  kum('GÜNAYDIN', 'Eski Yazıya Dönüş', 'Bir kuşak süren harf denemelerinden sonra {y5} yılındaki ilk yazıya dönüldü: GÜNAYDIN. Yaşlılar ağladı, gençler harfleri biraz eğik buldu.', { hazir: (d) => d.kumYazisi !== 'GÜNAYDIN' });
  kum('İKİ KİŞİ MİSİN', 'Dikdörtgende Kalabalık', 'Gökte bir yüzün yanına bir yüz daha eğildi. Ada saçını düzeltti ve kumsala İKİ KİŞİ MİSİN yazdı.');
  kum('BİZDE KIŞ', 'Mevsim Bilgisi', 'Göktekinin incecik giyindiği görüldü. Üşümesin diye kumsala BİZDE KIŞ yazıldı, yanına çizilen atkı daha çok beğenildi.');
  kum('HATIRLA BİZİ', 'Kısa Bir Rica', '{koy|li} {kisi} “Ya bir gün bakmazsa?” diye sordu. O akşam kimse konuşmadı, ertesi sabah kumsalda HATIRLA BİZİ yazıyordu.');
  kum('BİZ SEÇTİK', 'Gurur Meselesi', 'Rahipler bütün iyi işlerin gökten geldiğini söyleyince {koy|liler} alındı. Kumsala BİZ SEÇTİK yazıldı, kötü işler için bir şey yazılmadı.');
  kum('SAYIM', 'Göğe Rapor', '{onder} sayım yaptırdı ve sonucu göktekine de bildirdi: {nufus} kişi. Rakamı görmek için yüzün biraz yaklaştığı söyleniyor.', { hazir: (d, c) => { c.s.kum = 'NÜFUS ' + d.nufus; } });
  KALIP.kum_SAYIM.kum = null;

  // Büyük sırdan sonra gündelik hayat.
  const gok = (id, onem, tur, metinler, ek, etki) => K(id, tur, onem, Object.assign({ gecmis: 1 }, ek), metinler, etki);
  gok('gok_cevap', 2, 'sir', [
    ['Okudu Ama Yazmadı', '{y5} yılındaki yazıya hâlâ cevap yok. {koy|li} {kisi} “Okudu ama yazmadı” dedi ve ada bir hafta kendini kötü hissetti.'],
  ], { gok: [5, 5], ag: 30 });
  gok('gok_sessiz', 2, 'sir', [
    ['Herkes Alçak Sesle', 'Gökteki dikdörtgen kararınca uyuduğuna karar verildi. {koy|de} horozlara çorap giydirildi, düğünler fısıltıyla yapılıyor.'],
    ['Uyuyana Saygı', '{onder} göktekinin uyku saatlerinde çekiç kullanmayı yasakladı. Saatler belli olmadığı için {koy|de} üç yıldır hiçbir şey çakılamadı.'],
  ], { gok: [5, 5], ag: 16 });
  gok('gok_goster', 2, 'sir', [
    ['Başkasına Gösteriyor', 'Gözlemevi, göktekinin adayı birine gösterdiğini bildirdi. {koy|de} herkes saçını düzeltti, iki köy de kavgasına ara verdi.'],
  ], { gok: [3, 5], icat: 'teleskop', ag: 14 });
  gok('gok_heykel', 2, 'yapi', [
    ['Parmak Heykeli', '{koy|e}, {y1} yılında {k1|in} gördüğü ize saygı için dev bir parmak heykeli dikildi. Neyi gösterdiği konusunda üç görüş var.'],
  ], { gok: [3, 5], sev: 1, yapi: 'heykel', ag: 14 });
  gok('gok_ozur', 2, 'sir', [
    ['Geç Kalan Özür', '{koy|liler}, {y1} yılında gökte parmak izi gören {k1|e} inanmadıkları için torunlarından özür diledi. Torunlar “Biz de inanmamıştık” dedi.'],
  ], { gok: [3, 5], ag: 14 });
  gok('gok_bilim', 2, 'sir', [
    ['Gökte Ne Var Kurulu', '{y2} yılında göğün karardığını yazan {k2|in} defteri yeniden okundu. Kararmanın hep iki parmak aralığında bittiği ortaya çıktı.'],
  ], { gok: [3, 5], icat: 'yazi' });
  gok('gok_unutuldu', 2, 'sir', [
    ['Harfleri Tazeleyenler', 'Kumsaldaki harfleri her yıl düzeltenler artık ne yazdığını bilmiyor. {y5} yılından beri böyle yapılırmış, onlar da yapıyor.'],
  ], { gok: [5, 5], cag: ['karanlik'], ag: 60 });
  gok('gok_kucuk', 1, 'sir', [
    ['Gökyüzü Saati', '{koy|de} hava tahmini bırakıldı, artık gökteki yüzün keyfine bakılıyor. Bugün hafif kaşları çatık.'],
    ['Selam Verildi', '{koy|li} {kisi} gökteki yüzle göz göze geldiğini söylüyor. Kırk yıllık evliliğinde böyle bakılmamış.'],
  ], { gok: [3, 5], icat: 'teleskop' });
  gok('gok_kucuk2', 1, 'sir', [
    ['Göğe Karşı Çamaşır', '{koy|de} iç çamaşırı artık arka bahçeye asılıyor. {y3} yılından önce asılanlar için yapılacak bir şey yok.'],
  ], { gok: [3, 5] });
  gok('gok_ayin', 2, 'inanc', [
    ['Göğe Bakma Günü', '{halk} her yıl bir günü göğe bakmaya ayırdı, o gün iş yok. {inanc|e} inananlar da katılıyor ama yere bakarak.'],
  ], { gok: [3, 5], hal: ['senlik', 4] });
  gok('gok_sahte', 2, 'tuhaf', [
    ['Sahte Yüz', '{koy|li} {kisi} balona dev bir yüz çizip havalandırdı. Halk üç gün ona yazı yazdı; gerçek yüzün buna biraz bozulduğu sanılıyor.'],
  ], { gok: [5, 5], icat: 'balon' });
  gok('gok_torun', 2, 'sir', [
    ['Çalı Köyü', '{y4} yılındaki Saklananların torunları {koy|de} hâlâ çalı kılığında geziyor. Neden saklandıklarını unuttular ama kıyafet rahatmış.'],
  ], { gok: [5, 5], yil: [300, 1e9], ag: 13 });
  gok('gok_yanit', 3, 'sir', [
    ['Gök Cevap Verdi mi?', 'Gökteki dikdörtgen üç kez yanıp söndü, ada bunu cevap saydı. {y5} yılından beri beklenen cevap üç heceymiş; hangi üç hece olduğu tartışılıyor.'],
  ], { gok: [5, 5], yil: [330, 1e9], ag: 14 });
  gok('gok_defter', 3, 'sir', [
    ['Bizi Bir Yazan Var', '{koy|li} {kisi}, göktekinin kendi defterlerini okuduğunu öne sürdü. O günden beri kâtipler {y3} yılını biraz daha güzel anlatıyor.'],
  ], { gok: [5, 5], icat: 'yazi', yil: [310, 1e9], ag: 12 });

  // Müdahaleler. Koşullar: yakın köy var mı, denize mi düştü, ada izlendiğini biliyor mu.
  const yk = (c) => c.yakin && c.d.gokyuzu < 3, yg = (c) => c.yakin && c.d.gokyuzu >= 3, dn = (c) => c.denizde, uz = (c) => !c.yakin && !c.denizde;
  const M = (grup) => ({ grup, serbest: 1 });
  K('m_yagmur', 'mudahale', 2, M('m_yagmur'), [
    ['Durup Dururken Yağmur', 'Gökte tek bulut yokken {koy|e} yağmur yağdı. {kisi} tam da o an yıkanmak istediğini söyledi ve ermiş ilan edildi.', yk],
    ['Yalnız Buraya Yağdı', 'Yağmur yalnız {koy|in} üstüne yağdı, yolun karşısı kuru kaldı. Karşıda duran {kisi} bunu kişisel algıladı.', yk],
    ['Dua Tuttu mu?', '{koy|e} beklenmedik bir yağmur indi. Üç ayrı kişi kendi duasının tuttuğunu söylüyor, biri güneş istemişti.', yk],
    ['Gökten İkram', '{koy|e} yağmur yağdı, herkes göğe bakıp teşekkür etti. Sonra {kisi} “Ama tarla öbür tarafta” diye bağırdı.', yg],
    ['Yüz Yağmur Gönderdi', '{koy|e} açık havada yağmur indi. Gökteki yüzün üflediği mi, güldüğü mü, bir şey mi döktüğü tartışılıyor.', yg],
    ['Sulanan Köy', '{koy|liler} tepelerine inen yağmurdan sonra saksı muamelesi gördüklerini düşündü. {kisi} bir hafta güneşe dönük oturdu.', yg],
    ['Denize Yağan Yağmur', 'Denizin ortasına tek bir bulut gelip yağmur yağdırdı. {koy|li} balıkçılar “Orası zaten ıslaktı” diye rapor verdi.', dn],
    ['{yer} Islandı', '{yer} yakınına kimse yokken yağmur yağdı. {koy|li} {kisi} bunu gördü ama kimseye boşa gittiğini söyleyemedi.', uz],
    ['Boşa Yağan Yağmur', '{yer} çevresine tek başına bir yağmur indi. {koy} meclisi bulutun adres sormuş olabileceğini düşündü.', uz],
  ]);
  K('m_yildirim', 'mudahale', 2, M('m_yildirim'), [
    ['Açık Havada Yıldırım', '{koy|e} açık havada yıldırım düştü. Tam o sırada yalan söylemekte olan {kisi} bir daha konuşmadı, komşuları memnun.', yk],
    ['Yıldırım Kümese Düştü', 'Yıldırım {koy|in} kümesine düştü. Tavuklar iyi ama artık hepsi aynı yöne bakıyor.', yk],
    ['Tek Yıldırım', '{koy|de} bir ev yıldırımdan tutuştu. Ev {kisi|in} değildi ama {kisi} suçluluk duyarak her şeyi anlattı.', yk],
    ['Gökten Uyarı', '{koy|e} yıldırım düştü, ada göğe bakıp “Ne yaptık?” diye sordu. Cevap gelmeyince herkes kendine göre bir suç buldu.', yg],
    ['Parmak Kaydı mı?', '{koy|e} inen yıldırımdan sonra gökteki yüzün eli kaydı mı, kızdı mı, oylama yapıldı. “Kızdı” diyenler evlerini süpürdü.', yg],
    ['Hedef Kimdi?', 'Yıldırım {koy|de} {kisi|in} bacasına indi. {kisi} masum olduğunu söylüyor, gök ise yorum yapmadı.', yg],
    ['Denize Düşen Yıldırım', 'Denize yıldırım düştü ve kıyıya hazır pişmiş balık vurdu. {koy} bu yöntemi geliştirmek için kurul oluşturdu.', dn],
    ['{yer|de} Yanık İz', '{yer} yakınına yıldırım düştü, yerde yuvarlak bir iz kaldı. {koy|li} {kisi} izin ortasında bir saat durdu, bir şey olmadı.', uz],
    ['Yıldırım Iskaladı', 'Yıldırım {yer} yakınındaki boşluğa düştü. {koy|liler} hangi suçun oraya denk geldiğini araştırıyor.', uz],
  ]);
  K('m_bereket', 'mudahale', 2, M('m_bereket'), [
    ['Sebepsiz Bereket', '{koy|de} ekinler bir gecede diz boyu uzadı. {kisi} sırrın toprakla konuşmak olduğunu söyledi, köy şimdi toprağın dedikodusunu yapıyor.', yk],
    ['Ambarlar Taştı', '{koy|in} ambarı doldu, komşunun ambarı doldu, sonra yataklar kaldırıldı. Kimse şikâyet edecek bir cümle kuramadı.', yk],
    ['Herkes Haklı', '{koy|in} tarlaları coştu. Dört ayrı çiftçi dört ayrı yöntemle bunu başardığını açıkladı; ikisi o yıl ekin ekmemişti.', yk],
    ['Gökten Hediye', '{koy|e} beklenmedik bir bolluk geldi. Ada göğe teşekkür etti ve nezaketen “Ne gerek vardı” dedi.', yg],
    ['Şımartılan Köy', '{koy|de} her şey iki kat bol. Öbür köyler gökteki yüzün bir gözdesi olduğundan şüpheleniyor, {koy} inkâr ederken gülüyor.', yg],
    ['Balık Kendi Geldi', 'Denizde balık kaynadı, tekneler kürek çekmeden dolup döndü. {koy|li} {kisi} oltasını atmaya utandı.', dn],
    ['{yer} Çiçek Açtı', '{yer} çevresi mevsimsiz çiçek açtı. {koy|li} arılar üç gün mesaiye kaldı, bal biraz yorgun.', uz],
    ['Kimsesiz Bolluk', '{yer} yakınında kimsenin ekmediği bir tarla başak verdi. {koy|den} on bir kişi tarlayı ektiğini şimdi hatırladı.', uz],
  ]);
  K('m_fisilti', 'mudahale', 2, M('m_fisilti'), [
    ['Fısıltı', '{koy|li} {kisi} kulağına bir şey fısıldandığını söyledi: “{~Kaşığı ters tut/Kapıyı arala/Üçüncüyü bekle/Çorbayı soğut}.” {halk} bunun üstüne bir inanç kurdu: {inanc}.', (c) => c.yakin && c.s.inanc],
    ['Duyulan Ses', '{koy|li} {kisi} bir ses duydu, arkasına baktı, kimse yoktu. Sesin ne dediğini üç kişiye anlattı; akşama dört ayrı söz vardı.', yk],
    ['Kulağa Kaçan Söz', '{koy|de} {kisi} “Tamam, tamam” diyerek uyandı. Neye tamam dediğini bilmiyor ama sözünü tutmaya kararlı.', yk],
    ['Gökten Fısıltı', 'Gökteki yüz dudaklarını oynattı, {koy|li} {kisi} duydu: “{~Şimdi değil/Az tuz/O senin değil/Ötekine sor}.” Herkes bunu başkası için söylenmiş saydı.', yg],
    ['Anlaşılmayan Öğüt', '{koy|li} {kisi} gökten bir öğüt işitti ama rüzgâr sonunu götürdü. Köy, cümleyi “{~…ma sakın/…meden önce/…den daha iyi}” kısmıyla uyguluyor.', yg],
    ['Balıklara Fısıltı', 'Denizin üstünde bir fısıltı dolaştı. {koy|li} balıkçılar balıkların o gün birbirine manalı baktığını söylüyor.', dn],
    ['{yer|de} Yankı', '{yer} yakınında kimse yokken bir söz duyuldu, yankısı {koy|e} vardı. {kisi} yankıya “Sensin o” diye cevap verdi.', uz],
  ]);
  K('m_kaya', 'mudahale', 2, M('m_kaya'), [
    ['Gökten Taş Düştü', '{koy|in} ortasına gökten bir taş düştü, kimseye bir şey olmadı. {kisi} taşı kaldırmaya çalıştı, sonra taşa sırtını dayayıp oturdu.', yk],
    ['Davetsiz Taş', 'Gökten düşen bir taş {koy|de} pazar yerine saplandı. Pazarcılar yerini beğendi, taştan yer parası istendi.', yk],
    ['Yeni Komşu', '{koy|e} gökten bir taş indi. Yaşlılar selam verdi, çocuklar ad taktı, {kisi} geceleri taşın üşüdüğünü söyleyip örttü.', yk],
    ['Göktekinin Taşı', 'Gökteki yüz {koy|e} bir taş yolladı. Hediye mi, uyarı mı, düşürdü mü belli değil; ne olur ne olmaz taşa kurdele bağlandı.', yg],
    ['Bir Şey Düşürdü', '{koy|e} gökten taş düştü. {kisi} taşı yukarı uzatıp “Bu senin mi?” diye sordu, kolu yorulana kadar bekledi.', yg],
    ['Denize Düşen Taş', 'Gökten düşen taş denize gömüldü, dalgası {koy|in} çamaşırlarını yeniden yıkadı. İki leke bu kez çıktı.', dn],
    ['{yer|de} Çukur', '{yer} yakınına gökten bir taş düşüp çukur açtı. {koy|li} {kisi} çukuru kendisinin kazdığını söylemek için geç kaldı.', uz],
    ['Uzağa Düşen Taş', 'Gökten düşen bir taş {yer} yakınına indi. {koy|liler} bakmaya gitti, taş da onlara baktı, konu orada kapandı.', uz],
  ]);
  KALIP.m_fisilti.hazir = (d, c) => { if (c.yakin && sans(d, 45)) c.s.inanc = birini(d, INANCLAR.filter((i) => i.ad !== c.halkO.inanc)).ad; else delete c.s.inanc; };

  // Müdahalelerin yıllar sonraki sonucu. {yil}: müdahalenin yılı, {nere}: nereye.
  const kr = (c) => c.a.s.nere !== 'açık denize', dz = (c) => !kr(c);
  const S = (grup, ek) => Object.assign({ grup, serbest: 1, ani: 'mudahale', olu: 1 }, ek);
  K('s_yagmur', 'mudahale', 2, S('s_yagmur'), [
    ['Yağmur Bayramı', '{yil} yılında {nere} yağan sebepsiz yağmurun anısına {koy|de} bayram ilan edildi. Kutlama ıslanarak yapılıyor, kuru gelenler ayıplanıyor.'],
    ['O Yağmurun Ağacı', '{yil} yılında {nere} yağan yağmurla çimlenen bir fidan koca ağaç oldu. {koy|liler} altına oturup o yağmuru kimin istediğini tartışıyor.', kr],
    ['Eksik Dua', '{koy|li} {yeni} {yil} yılındaki yağmuru getiren duayı bulduğunu söyledi. Denediler: rüzgâr çıktı, bir kelime yanlışmış.'],
    ['Yağmurun Faturası', '{yil} yılında {nere} yağan yağmuru kendisinin getirdiğini söyleyen {kisi|in} ailesinden hâlâ yağmur isteniyor. Aile taşınmayı düşünüyor.'],
  ]);
  K('s_yildirim', 'mudahale', 2, S('s_yildirim'), [
    ['Fırtınada Tabakla', '{yil} yılında denize düşen yıldırımın pişirdiği balıkların tadı unutulmadı. {koy|liler} o günden beri fırtınada kıyıya tabakla iniyor.', dz],
    ['Yıldırım Kuşağı', '{yil} yılında {nere} düşen yıldırımın yılında doğanlar toplandı. Hiçbirinin saçı yatmıyor, hepsi bunu bir üstünlük sayıyor.'],
    ['Yanık Taşın Sırrı', '{yil} yılında {nere} düşen yıldırımın izinde camlaşmış bir taş bulundu. {koy|de} üç aile taşın kendilerine düştüğünü savunuyor.', kr],
    ['Yıldırım Nöbeti', '{koy|liler}, {yil} yılındaki yıldırım bir daha gelirse görülsün diye nöbet tutuyor. Nöbetçi {yeni} şimdiye dek dört kedi yakaladı.'],
    ['Doğruluk Yasası', '{yil} yılında {nere} düşen yıldırımı yalana bağlayan {koy}, yalanı açık havada yasakladı. Pazarlıklar artık çatı altında yapılıyor.'],
  ]);
  K('s_bereket', 'mudahale', 2, S('s_bereket'), [
    ['Balıklara Teşekkür', '{yil} yılındaki balık bolluğundan beri {koy|de} olta teşekkür edilerek atılıyor. Balıklar o günden beri daha temkinli.', dz],
    ['O Yılın Tohumu', '{yil} yılındaki sebepsiz bolluktan saklanan tohumlar {koy|de} ekildi. Çıkan kabak ayrı bir köy sayılsın mı diye oylandı.', kr],
    ['Bolluk Yılının Çocukları', '{yil} yılındaki bollukta doğanlar {koy|de} büyüdü ve hiçbiri tabağını bitirmiyor. Yaşlılar “Siz kıtlık görmediniz” demek için sıraya girdi.'],
    ['Bereket Yöntemi', '{yil} yılında {nere} gelen bolluğun yöntemini {yeni} buldu: hiçbir şey yapmamak. {koy|de} yöntem coşkuyla karşılandı.'],
  ], (d, c) => { nufusDegis(d, c.koyO, yuzde(c.koyO.nufus, 3)); });
  K('s_fisilti', 'mudahale', 2, S('s_fisilti'), [
    ['Fısıltı Okulu', '{yil} yılında duyulan fısıltının anlamı için {koy|de} okul açıldı. Mezunlar sözü anlamıyor ama çok güzel fısıldıyor.'],
    ['İkinci Bir Görüş', '{yil} yılında {kisi|in} duyduğu fısıltıyı bir de {yeni} yorumladı: “Belki de bana söylenmemiştir.” {koy} derin bir nefes aldı.'],
    ['Yanlış Duyulmuş', '{kisi|in} {yil} yılında duyduğu fısıltıyı torunları defterde buldu, yanında bir not vardı: “Kulağıma su kaçmış da olabilir.”', 'yazi'],
    ['Fısıltıdan Kalan', '{yil} yılında {nere} gelen fısıltı {koy|de} atasözü oldu. Her durumda söyleniyor, hiçbir durumda uymuyor.'],
  ]);
  K('s_kaya', 'mudahale', 2, S('s_kaya'), [
    ['Denizden Çıkan Ada', '{yil} yılında gökten denize düşen taşın yerinde küçücük bir ada baş verdi. {koy} adaya sahip çıktı, gelgitte vazgeçti.', dz],
    ['Taşın Yeri', '{yil} yılında gökten açık denize düşen taşı {koy|li} {yeni} hâlâ arıyor. Şimdiye dek iki çapa, bir çizme ve sabrının sonunu buldu.', dz],
    ['Taşın Yeni İşi', '{yil} yılında gökten {nere} düşen taş, {koy|in} başka bir köyle sınır anlaşmazlığında hakem seçildi. Kararı bekleniyor.', kr],
    ['Taş Çatladı', '{yil} yılında gökten {nere} düşen taş ortadan çatladı, içinden bir taş daha çıktı. {koy|li} {yeni} devamının geleceğini söylüyor.', kr],
    ['Taşa Kiracı', '{yil} yılında gökten {nere} düşen taşın dibinde bir karınca devleti kuruldu. {koy} onları tanıdı, karıncalar {koy|i} henüz tanımadı.', kr],
    ['Taş Bilezik Oldu', '{yil} yılında gökten {nere} düşen taştan yapılan yüzükler {koy|de} moda oldu. Takanların parmağı hep yukarıyı gösteriyor.', kr],
  ]);

  // --- 4e. Kuşaktan kuşağa süren hikâyeler ----------------------------------

  // Köprü
  K('kopru_yap', 'yapi', 2, { icat: 'kemer', tatli: 1, ag: 14, yapi: 'kopru', yaz: { tip: 'kopru', al: ['kopru', 'kisi'] }, hazir: (d, c) => { c.s.kopru = birini(d, ['Sabır', 'Eğri', 'Kavuşma', 'Gıcırtı', 'Üç Eşek', 'Acele', 'Yarım Taş', 'Komşu']) + ' Köprüsü'; return !d.ic.anilar.some((a) => a.tip === 'kopru' && a.s.kopru === c.s.kopru); } }, [
    ['{kopru} Açıldı', '{koy|li} {kisi} {nehir} üstüne {kopru|i} kurdu. Karşıya ilk geçen kişi orada işi olmadığını fark edip geri döndü.'],
    ['{kopru}', '{koy|de} {kisi|in} yaptığı {kopru} iki kıyıdan aynı anda başladığı için ortasında bir basamak var. Köy buna özellik diyor.'],
  ]);
  K('kopru_ucret', 'tuhaf', 2, { ani: 'kopru', as: 0, yas: [8, 120], sonra: 'kal', hazir: (d, c) => !c.a.s.ucret }, [
    ['Geçiş Ücreti: Bir Yumurta', '{koy|liler} {yil} yılında yapılan {kopru|den} geçenlerden birer yumurta almaya başladı. Bir ay sonra bütün ada yüzme biliyordu.'],
  ], (d, c) => { c.a.s.ucret = 1; });
  K('kopru_yikil', 'felaket', 2, { ani: 'kopru', as: 0, yas: [45, 260], ag: 20 }, [
    ['{kopru} Çöktü', '{kisi|in} {yil} yılında yaptığı {kopru} çöktü. Üstünde yalnız bir eşek vardı; kıyıya, bunu yıllardır söylemiş gibi bir yüzle çıktı.'],
    ['{kopru} Artık Yok', '{yil} yılından beri ayakta duran {kopru} bir sabah yerinde yoktu. {koy|de} iki kişi onu dün gece çok yorgun gördüğünü söyledi.'],
  ]);
  K('kopru_yeni', 'yapi', 2, { ani: 'kopru', as: 1, yas: [4, 90], ag: 22, yapi: 'kopru', sonra: 0 }, [
    ['{kopru} Yeniden', '{sonyil} yılında çöken {kopru|i} {soy} yeniden yaptı. Altına da kazıdı: “Büyüğüme inat.”'],
    ['Köprünün İkinci Hayatı', '{kopru} yeniden kuruldu. {soy} ortadaki eski hatayı da aynen tekrarladı, çünkü köy {yil} yılından beri ona alışmıştı.'],
  ]);

  // Reddedilen mucit ve torunu
  const MAKINELER = { yelken: 'rüzgârla yürüyen bir sal', degirmen: 'suyun çevirdiği bir taş', saat: 'zamanı dişlilerle sayan bir kutu', matbaa: 'harfleri mühür gibi basan bir tezgâh', balon: 'sıcak havayla şişen bir çuval',
    buhar: 'kendi kendine fokurdayan bir araba', pusula: 'hep aynı yeri gösteren bir iğne', telli: 'tıkırtı taşıyan uzun bir tel', bisiklet: 'arka arkaya iki tekerlek', semsiye: 'yağmura karşı bezden bir çatı', cam: 'içinden bakılan bir duvar', takvim: 'yılı kutulara bölen bir tablo', vinc: 'inek kaldıran bir kol', planor: 'kolla çırpılmayan bir çift kanat' };
  K('mucit_red', 'icat', 2, { yil: [15, 1e9], ag: 26, yaz: { tip: 'mucit', al: ['kisi', 'icat', 'icatId'] }, hazir: (d, c) => {
    const l = ICATLAR.filter((i) => MAKINELER[i.id] && !d.ic.icat[i.id] && !d.ic.kayip[i.id] && i.yil <= d.yil + 45 && !d.ic.anilar.some((a) => a.tip === 'mucit' && a.s.icatId === i.id));
    if (!l.length) return false;
    const i = birini(d, l); c.s.icatId = i.id; c.s.icat = i.ad; c.s.makine = MAKINELER[i.id];
  } }, [
    ['Güzel Ama Bize Ne?', '{koy|li} {kisi} meydanda {makine} gösterdi. Meclis “Güzel ama bize ne?” dedi; {kisi} çizimleri sandığa kaldırdı.'],
    ['Gülünen Buluş', '{koy|li} {kisi} {makine} yaptığını söyledi, köy üç gün güldü. {kisi} çizimleri duvara gömdü ve üstüne tarih attı.'],
  ]);
  const mucitTorun = { ani: 'mucit', as: 0, yas: [28, 112], ag: 34, hazir: (d, c) => { const i = ICAT[c.a.s.icatId]; return !d.ic.icat[i.id] && i.on.every((o) => d.ic.icat[o]); } };
  const mucitEtki = (d, c) => { icatOgren(d, c.a.s.icatId, c.halkO, c.s.yeni); c.a.koy = c.koyO.id; };
  K('mucit_torun', 'icat', 3, mucitTorun, [
    ['Sandıktaki Çizimler', '{soy}, {yil} yılında gülünen çizimleri sandıkta bulup {icat|i} tamamladı. Meclis bu fikri başından beri desteklediğini açıkladı.'],
    ['Sonunda {icat}', '{yil} yılında gülünen {icat} fikri tuttu, yapan {soy} oldu. İlk denemeye gülenlerin {nesil} en önde alkışladı.'],
  ], mucitEtki);
  K('mucit_torun2', 'icat', 2, Object.assign({}, mucitTorun, { ag: 22 }), [
    ['Duvardan Çıkan {icat}', '{soy} evin duvarını yıkarken {yil} yılının çizimlerini buldu ve {icat|i} yaptı. Duvar da ev de bir daha eski hâline gelmedi.'],
  ], mucitEtki);
  K('mucit_heykel', 'yapi', 2, { ani: 'mucit', as: 1, yas: [5, 90], ag: 20, yapi: 'heykel', sonra: 'sil', yaz: { tip: 'heykel', al: ['k'] }, hazir: (d, c) => { c.s.k = c.a.s.kisi; } }, [
    ['Gülünen Mucide Heykel', '{yil} yılında {icat} fikrine gülünen {kisi} için {koy|e} heykel dikildi. Açılış konuşmasını, o gün en çok gülen aile yaptı.'],
  ]);

  // Heykeller: {k} heykeldeki kişi
  K('heykel_dik', 'yapi', 2, { yil: [35, 1e9], sev: 1, ag: 11, yapi: 'heykel', yaz: { tip: 'heykel', al: ['k'] }, hazir: (d, c) => { c.s.k = onderAdi(c.halkO); } }, [
    ['{k} Heykeli', '{koy|e} önder {k} için heykel dikildi. {k} burnun büyük yapıldığını söyledi, heykeltıraş ölçüyü bir daha aldı ve sustu.'],
    ['Taştan Önder', '{koy|de} {k} heykeli açıldı. Taş yetmediği için heykel oturuyor; {k} o günden beri toplantılarda ayağa kalkmıyor.'],
  ]);
  K('heykel_burun', 'tuhaf', 2, { ani: 'heykel', as: 0, yas: [15, 200], ag: 13 }, [
    ['Burun Düştü', '{koy|deki} {yil} yapımı {k} heykelinin burnu düştü, yerine daha küçüğü takıldı. {k} hayatta olsa ilk kez memnun olurdu.', (c) => c.d.yil - c.a.yil > 45],
    ['Heykelde Güvercin', '{yil} yılında dikilen {k} heykelinin başına bir güvercin yuva yaptı. {koy} yumurtalar çatlayana kadar saygı duruşunu uzattı.'],
  ]);
  K('heykel_unut', 'tuhaf', 2, { ani: 'heykel', as: [0, 1], yas: [70, 600], ag: 16, sonra: 2 }, [
    ['Bu Heykel Kimin?', '{koy|de} {yil} yılında dikilen heykelin kim olduğu unutuldu. Oylamayla Hasat Dede olduğuna karar verildi, kendisi itiraz etmedi.'],
  ]);
  K('heykel_kanit', 'kesif', 2, { ani: 'heykel', as: 2, yas: [15, 400], ag: 18, sonra: 'sil' }, [
    ['Hasat Dede Meselesi', 'Bir bilgin, {koy|deki} Hasat Dede heykelinin {yil} yılında {k} için dikildiğini kanıtladı. Köy kanıtı inceledi ve bilgini nazikçe yolcu etti.'],
  ]);

  // Kehanetler: gününde gerçekleşir, bir bakıma.
  const KEHANETLER = [
    ['gökten balık yağacağını', 'Gün geldi, bir martı {koy} meydanına balık düşürdü. {kisi|in} {yil} yılındaki kehaneti tutmuş sayıldı, balık paylaşılamadı.'],
    ['adanın biraz sola kayacağını', '{koy} ahalisi {kisi|in} {yil} yılında söylediği gece adanın kaymasını bekledi. Ada kaymadı; sabah herkes birbirinden biraz uzaktaydı.'],
    ['bir tavuğun önder olacağını', '{kisi|in} {yil} yılında dediği oldu: bir tavuk önder koltuğuna yumurtladı. {onder} kalkmasını bekledi, kehanet bir öğleden sonra sürdü.'],
    ['denizin bir günlüğüne tatlı olacağını', '{yil} kehanetinin günü geldi, bütün {koy} denizi tattı. Tuzluydu; suç, ilk tadan ve hepsini içtiği düşünülen {yeni|e} kaldı.'],
    ['herkesin aynı anda hapşıracağını', '{kisi|in} {yil} yılındaki kehaneti tuttu: pazarda bir biber çuvalı patladı ve bütün {koy} aynı anda hapşırdı. Çuvalı kimin deldiği araştırılıyor.'],
    ['büyük bir şeyin düşeceğini', '{kisi} {yil} yılında büyük bir şeyin düşeceğini söylemişti. Gün geldi, {koy|de} ekmeğin fiyatı düştü; kâhinin ailesi bunu yeterli buluyor.'],
    ['kayıp olanın döneceğini', '{kisi|in} {yil} yılında verdiği tarihte {koy|e} bir yabancı geldi. Kayıp olan o değildi ama herkes çok sevindi, o da bozuntuya vermedi.'],
    ['taşların konuşacağını', '{kisi|in} {yil} yılında dediği gün bütün {koy} taşlara kulağını dayadı. Taşlar konuşmadı; “Dinledi ama” diyenler ayrı bir masaya oturdu.'],
  ];
  K('kehanet', 'inanc', 2, { ag: 12, yil: [12, 1e9], hazir: (d, c) => { c.n = tam(d, 24, 90); c.s.vade = d.yil + c.n; c.ix = zar(d) % KEHANETLER.length; c.s.ne = KEHANETLER[c.ix][0]; } }, [
    ['{kisi|in} Kehaneti', '{koy|li} kâhin {kisi}, {vade} yılında {ne} söyledi. O yıla kadar yaşamayacağı hatırlatılınca “İşte bu yüzden rahatım” dedi.', (c) => c.n > 45],
    ['Tarihli Kehanet', '{koy|li} {kisi}, {vade} yılında {ne} ilan etti. Köy takvime işaret koydu, sonra takvimi kaybetti.', 'takvim'],
    ['Bir Kehanet', '{koy|li} {kisi} transa geçip {vade} yılında {ne} söyledi. Uyanınca kendisi de çok şaşırdı.'],
  ], (d, c) => planla(d, 'kehanet_' + c.ix, aniOzel(d, c, { kisi: yuva(c, 'kisi') }), d.tick + c.n * YIL));
  KEHANETLER.forEach((k, i) => K('kehanet_' + i, 'inanc', 2, { grup: 'kehanet_' + i, ani: 'ozel', olu: 1, serbest: 1 }, [['Kehanet Günü', k[1]]]));

  // Yüz yıllık küp
  K('kup_gom', 'tuhaf', 2, { yil: [18, 1e9], ag: 11 }, [
    ['Yüz Yıl Açılmayacak', '{koy|li} {kisi} meydana bir küp gömdü ve “Yüz yıl açmayın” dedi. {koy} o gece meraktan uyumadı.'],
  ], (d, c) => planla(d, 'kup_ac', aniOzel(d, c, { kisi: yuva(c, 'kisi') }), d.tick + 100 * YIL));
  K('kup_ac', 'kesif', 2, { grup: 'kup_ac', ani: 'ozel', olu: 1 }, [
    ['Küp Açıldı', '{kisi|in} {yil} yılında gömdüğü küp tam yüz yıl sonra açıldı. İçinden bir not çıktı: “Merak kötü şey, değil mi?”', 'yazi'],
    ['Yüz Yılın Sonunda', '{yil} yılında gömülen küp törenle açıldı, içinden daha küçük bir küp çıktı. {koy} bir yüz yıl daha bekleyip beklememeyi oyluyor.'],
    ['Küpün İçindekiler', '{kisi|in} {yil} yılında gömdüğü küpten komşusundan ödünç aldığı kaşık çıktı. İki aile de yüz yıl sonra rahatladı.'],
  ]);

  // Ağaçlar
  K('agac_dik', 'tuhaf', 1, { ag: 14, yaz: { tip: 'agac', al: ['agac', 'kisi'] } }, [
    ['Bir Fidan', '{koy|li} {kisi} meydana bir {agac} fidanı dikti ve “Gölgesinde oturursunuz” dedi. Fidan o sırada diz boyuydu.'],
  ]);
  K('agac_meclis', 'tuhaf', 2, { ani: 'agac', as: 0, yas: [45, 220], ag: 14 }, [
    ['Ağacın Altındaki Meclis', '{kisi|in} {yil} yılında diktiği {agac} artık {koy} meclisini gölgesine alıyor. Yaprak kimin başına düşerse o konuşuyor.'],
    ['Gölge Sırası', '{yil} yılında dikilirken gülünen {agac} büyüdü, {koy} gölgesi için sıra oluyor. {soy} her gün “Söylemişti” diyor.'],
  ]);
  K('agac_devrildi', 'felaket', 2, { ani: 'agac', as: 1, yas: [20, 260], ag: 16, sonra: 'sil' }, [
    ['Yaşlı {agac} Devrildi', '{yil} yılında dikilen {agac} fırtınada devrildi. {koy|liler} “odun” ve “anıt” diye ikiye ayrıldı, kışın anıtçılar da üşüdü.'],
    ['Ağaçtan Kalanlar', '{kisi|in} {yil} yılında diktiği {agac} devrildi. Odunundan kırk kaşık, bir kapı ve {koy|de} epey uzun bir sessizlik çıktı.'],
  ]);

  // Ufka gidenler
  K('sefer_cik', 'kesif', 2, { icat: 'sal', kiyi: 1, ag: 13, yaz: { tip: 'sefer', al: ['kisi', 'gemi'] } }, [
    ['Ufkun Arkasına', '{koy|li} Kaptan {kisi} “{gemi}” adlı tekneyle ufkun arkasına bakmaya gitti. Akşam yemeğine döneceğini söyledi, tabağı ayrıldı.'],
  ]);
  K('sefer_don', 'kesif', 2, { ani: 'sefer', as: 0, yas: [2, 16], sag: 1, ag: 16, sonra: 'sil' }, [
    ['Kaptan Döndü', '{yil} yılında ufka giden Kaptan {kisi} adanın öbür yanından çıkageldi. “Dünya yuvarlak” dedi, yemeği ısıtıldı.'],
  ]);
  K('sefer_tabak', 'tuhaf', 2, { ani: 'sefer', as: 0, yas: [18, 140], ag: 10, sonra: 'kal', hazir: (d, c) => !c.a.s.tabak }, [
    ['Kaptanın Tabağı', '{koy|de} {yil} yılından beri dönmeyen Kaptan {kisi} için her akşam bir tabak konuyor. Yemek sabaha bitiyor, kedi konuyu açmıyor.'],
  ], (d, c) => { c.a.s.tabak = 1; });
  K('sefer_mektup', 'kesif', 2, { ani: 'sefer', as: 0, yas: [15, 120], ag: 13, icat: 'yazi' }, [
    ['Kıyıya Vuran Testi', '{yil} yılında ufka giden “{gemi}” teknesinden mühürlü bir testi {koy} kıyısına vurdu. İçindeki notta “Yemeğe geç kalacağım” yazıyordu.'],
  ]);
  const seferTorun = [
    ['Ufuktan Gelen Torunlar', 'Ufukta beliren teknelerden {yil} yılında giden Kaptan {kisi|in} torunları indi. İlk soruları yemeğin hâlâ sıcak olup olmadığıydı.'],
    ['“{gemi}” Geri Döndü', '{yil} yılında ayrılan “{gemi}” bu kez on iki tekneyle döndü. Kaptan {kisi|in} soyu karşı adacıkta yaşamış, {koy|i} hep masal sanmış.'],
  ];
  K('sefer_torun', 'kesif', 3, { ani: 'sefer', as: [0, 1], yas: [55, 260], ag: 40, nuf: 9, hal: ['senlik', 5], sonra: 'sil' }, seferTorun);

  // Konuşan kuyu, göl canavarı, hayvan önder
  K('kuyu_ses', 'tuhaf', 2, { ag: 10, yaz: { tip: 'kuyu', al: ['kisi'] } }, [
    ['Kuyuda Biri Var', '{koy|in} kuyusundan ses geldiği söylendi. {kisi} eğilip “Kim var orada?” diye bağırdı, kuyu da aynısını merak ediyormuş.'],
  ]);
  K('kuyu_danis', 'inanc', 2, { ani: 'kuyu', as: 0, yas: [8, 90], ag: 15 }, [
    ['Danışman Kuyu', '{koy} önemli kararları {yil} yılında konuşmaya başlayan kuyuya danışıyor. Kuyu her öneriyi tekrar ediyor, {onder} bunu destek sayıyor.'],
  ]);
  K('kuyu_kuru', 'felaket', 2, { ani: 'kuyu', as: 1, yas: [15, 160], ag: 15, sonra: 'sil' }, [
    ['Kuyu Sustu', '{koy|in} {yil} yılından beri danıştığı kuyu kurudu. Dibinden yüzlerce dilek taşı ve “Bana sormayın” diye kazınmış bir tuğla çıktı.', 'yazi'],
    ['Kuyu Sustu', '{yil} yılından beri konuşan kuyu kurudu ve sustu. {koy|de} kararlar artık gecikiyor, çünkü kimse kimseyi tekrar etmiyor.'],
  ]);
  K('canavar_gor', 'tuhaf', 2, { ag: 10, yaz: { tip: 'canavar', al: ['gol', 'kisi'] } }, [
    ['Göldeki Canavar', '{koy|li} {kisi} {gol|de} uzun boyunlu bir canavar gördü. Canavarın da kendisini gördüğünü ve pek etkilenmediğini söyledi.'],
  ]);
  K('canavar_kutuk', 'kesif', 2, { ani: 'canavar', as: 0, yas: [25, 160], ag: 15 }, [
    ['Canavar Kütük Çıktı', '{gol} çekilince {yil} yılından beri korkulan canavarın bir kütük olduğu anlaşıldı. {koy|liler} biraz bakıp kütüğü yerine geri koydu.'],
  ]);
  K('canavar_gercek', 'tuhaf', 3, { ani: 'canavar', as: 1, yas: [20, 300], ag: 30, sonra: 'sil' }, [
    ['Canavar Çorba İçti', '{sonyil} yılında kütük olduğu ispatlanan {gol} canavarı kıyıya çıkıp oturdu. {koy|liler} ne yapacağını bilemeyip çorba verdi, bitirdi ve gitti.'],
  ]);
  K('keci_sec', 'onder', 2, { yil: [25, 1e9], ag: 10, yaz: { tip: 'hayvanbas', al: ['hayvan'] } }, [
    ['Başkan Bir {hayvan}', '{koy} meclisi anlaşamayınca köyün başına bir {hayvan} seçildi. İlk yılında tek bir yanlış karar almadı.'],
  ]);
  K('keci_torun', 'tuhaf', 2, { ani: 'hayvanbas', as: 0, yas: [25, 200], ag: 15, sonra: 'sil' }, [
    ['Hanedan Geri Döndü', '{yil} yılında {koy|e} başkan seçilen {hayvan|in} soyundan bir {hayvan} meclise girdi. Kapı açık kalmıştı ama çıkarmaya kimse cesaret edemedi.'],
    ['Eski Güzel Günler', '{koy|de} yaşlılar {yil} yılındaki {hayvan} başkanı özlemle anıyor. Yeni bir {hayvan} bulundu ama siyasete girmek istemedi.'],
  ]);

  // Kitaplar ve şarkılar
  K('kitap_yaz', 'tuhaf', 2, { icat: ['yazi', 'kagit'], ag: 12, yaz: { tip: 'kitap', al: ['kitap', 'kisi'] }, hazir: (d, c) => !d.ic.anilar.some((a) => a.tip === 'kitap' && a.s.kitap === yuva(c, 'kitap')) }, [
    ['Yeni Kitap: {kitap}', '{koy|li} {kisi} “{kitap}” adlı kitabını bitirdi. Son bölüm, önceki bölümlerin neden yanlış olduğunu anlatıyor.'],
    ['“{kitap}”', '{koy|li} {kisi} “{kitap}” adlı kitabı yazdı ve herkese okudu. Yarısında çıkmaya çalışanlar kapının kilitli olduğunu gördü.', 'kilit'],
  ]);
  K('kitap_yasak', 'tuhaf', 2, { ani: 'kitap', as: 0, yas: [5, 120], ag: 13 }, [
    ['Yasak Kitap', '{onder}, {yil} yılında yazılan “{kitap}” adlı kitabı yasakladı. Bir hafta içinde {koy|de} okuma bilmeyen kalmadı.'],
  ]);
  K('kitap_baski', 'tuhaf', 2, { ani: 'kitap', as: [0, 1], yas: [10, 300], ag: 15, icat: 'matbaa', sonra: 2 }, [
    ['Tek Harf Yüzünden', '{yil} yılının kitabı “{kitap}” basılırken “sabır” sözcüğü her yerde “sarı” çıktı. {koy} o yıl bütün evleri sarıya boyadı.'],
  ]);
  K('kitap_ders', 'tuhaf', 2, { ani: 'kitap', as: [1, 2], yas: [15, 400], ag: 14, sonra: 'sil' }, [
    ['Şakayı Ders Yaptılar', '{kisi|in} {yil} yılında şaka olsun diye yazdığı “{kitap}” okullarda ders kitabı oldu. Gülen öğrenci sınıfta kalıyor.'],
    ['İkinci Cilt', '{soy}, {yil} yılında yazılan “{kitap}” için ikinci cildi çıkardı. İlk cildi okumadığını önsözde gururla belirtiyor.'],
  ]);
  K('kutuphane', 'yapi', 3, { ani: 'kitap', as: [0, 1, 2], yas: [25, 300], sev: 2, ag: 30, sonra: 'kal', hazir: (d, c) => !c.a.s.kutup }, [
    ['Büyük Kütüphane', '{koy|de} adanın en büyük kütüphanesi açıldı, yüz otuz rafı var. İlk gün tek kitap vardı: {yil} yılından “{kitap}”, o da ödünç verilmişti.'],
  ], (d, c) => { c.a.s.kutup = 1; });
  K('sarki_yap', 'tuhaf', 1, { ag: 12, yaz: { tip: 'sarki', al: ['sarki', 'kisi'] }, hazir: (d, c) => !d.ic.anilar.some((a) => a.tip === 'sarki' && a.s.sarki === yuva(c, 'sarki')) }, [
    ['Dile Dolanan Şarkı', '{koy|li} {kisi} “{sarki}” diye bir şarkı yaptı. Köy üç gün boyunca başka hiçbir şey mırıldanamadı.'],
  ]);
  K('sarki_mars', 'senlik', 2, { ani: 'sarki', as: 0, yas: [25, 220], ag: 15 }, [
    ['Marş Oldu', '{halk}, {kisi|in} {yil} yılında eşeği için yazdığı “{sarki}” şarkısını marş yaptı. Herkes ayakta dinliyor, eşekler oturuyor.'],
  ]);
  K('sarki_kita', 'kesif', 2, { ani: 'sarki', as: 1, yas: [15, 260], ag: 15, sonra: 'sil' }, [
    ['Kayıp Kıta', '“{sarki}” marşının kayıp son kıtası bulundu: “Buraya kadar şakaydı.” {halk} marşı {yil} yılından beri ağlayarak söylüyordu, devam etme kararı aldı.'],
  ]);

  // Borç, dava, elçi, söz, vergi: ağır işleyen işler
  K('borc_al', 'tuhaf', 1, { iki: 2, ag: 13, yaz: { tip: 'borc', al: ['kisi', 'kisi2'] } }, [
    ['Üç Balık Borç', '{koy|li} {kisi}, {koy2|li} {kisi2|den} üç balık borç aldı. “Haftaya veririm” dedi.'],
  ]);
  K('borc_faiz', 'tuhaf', 2, { ani: 'borc', as: 0, yas: [45, 260], iki: 'ani2', ag: 17, hazir: (d, c) => { const y = d.yil - c.a.yil; c.s.balik = binlik(3 * y * y + y * 7 + 11); } }, [
    ['Üç Balığın Faizi', '{yil} yılında {kisi|in} aldığı üç balığın faizi hesaplandı: {koy}, {koy2|e} {balik} balık borçlu. Denize bakıldı, yetmiyor.'],
  ]);
  K('borc_ode', 'baris', 2, { ani: 'borc', as: 1, yas: [4, 120], iki: 'ani2', ag: 18, sonra: 'sil' }, [
    ['Borç Kapandı', '{koy}, {yil} yılından kalan balık borcunu tek ama çok büyük bir balıkla kapattı. {koy2} balığın bakışlarından rahatsız olduğunu bildirdi.'],
  ]);
  K('dava_ac', 'tuhaf', 2, { yil: [30, 1e9], ag: 11, yaz: { tip: 'dava', al: ['dava', 'kisi', 'kisi2'] } }, [
    ['Dava Açıldı', '{koy|li} {kisi} ile {kisi2} aralarındaki {dava} yüzünden mahkemelik oldu. Yargıç düşünmek için biraz süre istedi.'],
  ]);
  K('dava_sonuc', 'tuhaf', 2, { ani: 'dava', as: 0, yas: [48, 220], ag: 20 }, [
    ['Dava Sonuçlandı', '{yil} yılında açılan {dava} davası karara bağlandı. Davacı, davalı ve yargıç çoktan öldüğü için {dava} kendi kendisine verildi.'],
  ]);
  K('dava_hak', 'tuhaf', 2, { ani: 'dava', as: 1, yas: [6, 200], ag: 17, sonra: 'sil' }, [
    ['Kendi Kendinin Sahibi', '{sonyil} yılında kendi kendisine verilen {dava} için {koy|den} vergi istendi. Cevap gelmeyince haciz memuru yanına oturup bekledi.'],
  ]);
  K('elci_yola', 'tuhaf', 2, { iki: 1, baris: 1, ag: 10, yaz: { tip: 'elci', al: ['kisi'] } }, [
    ['Elçi Yola Çıktı', '{onder}, acele bir haber için {kisi|i} {koy2|e} yolladı. {kisi} kestirme bir yol bildiğini söyledi.'],
  ]);
  K('elci_var', 'tuhaf', 2, { ani: 'elci', as: 0, yas: [8, 24], sag: 1, iki: 'ani2', ag: 20, sonra: 'sil' }, [
    ['Elçi Vardı', '{yil} yılında yola çıkan elçi {kisi} {koy2|e} vardı. Haberi unutmuştu ama yolu dokuz gece anlattı.'],
    ['Acele Haber Ulaştı', 'Elçi {kisi} {yil} yılının acele haberini {koy2|e} ulaştırdı: “Yarın misafirliğe geliyoruz.” {koy2} hemen süpürmeye başladı.'],
  ]);
  K('soz_ver', 'onder', 2, { yil: [20, 1e9], ag: 10, yaz: { tip: 'soz', al: ['soz', 'k'] }, hazir: (d, c) => { c.s.k = onderAdi(c.halkO); } }, [
    ['Söz Verildi', 'Önder {k} {koy|e} bir {soz} sözü verdi. Halk alkışladı, sonra herkes sözün verildiği yere bakıp evine döndü.'],
  ]);
  K('soz_tut', 'yapi', 2, { ani: 'soz', as: 0, yas: [18, 160], ag: 17, sonra: 'sil' }, [
    ['Söz Tutuldu', '{k|in} {yil} yılında {koy|e} söz verdiği {soz} nihayet açıldı. İhtiyaç kalmamıştı ama kurdele çok güzeldi.'],
    ['Temel Atıldı', '{yil} yılında söz verilen {soz} için {koy|de} temel atıldı. Temelden, daha önce atılmış iki temel çıktı.'],
  ]);
  K('vergi_koy', 'tuhaf', 2, { yil: [35, 1e9], ag: 11, yaz: { tip: 'vergi', al: ['vergi'] }, hazir: (d, c) => { c.s.vergi = birini(d, ['yumurta', 'pencere', 'soğan', 'gölge', 'kepçe', 'dedikodu']); } }, [
    ['Yeni Vergi', '{onder}, {koy|e} {vergi} vergisi koydu. Toplayan memur ilk gün kendi borcunu hesaplayıp istifa etti.'],
  ]);
  K('vergi_isyan', 'savas', 3, { ani: 'vergi', as: 0, yas: [6, 70], ag: 30, sonra: 'sil' }, [
    ['{vergi} İsyanı', '{yil} yılında konan {vergi} vergisi isyan çıkardı. Halk bütün borcunu bir seferde ödedi: sarayın penceresinden içeri.', (c) => ['yumurta', 'soğan', 'kepçe'].indexOf(c.s.vergi) >= 0],
    ['{vergi} İsyanı', '{yil} yılında konan {vergi} vergisine karşı {koy} ayaklandı. {onder} vergiyi kaldırdı ve bunun kendi fikri olduğunu ilan etti; onun da vergisi varmış.'],
  ]);
  K('vergi_uygulama', 'tuhaf', 2, { ani: 'vergi', as: 0, yas: [2, 30], ag: 10, sonra: 'kal', hazir: (d, c) => !c.a.s.uyg }, [
    ['Vergiden Kaçış', '{yil} yılının {vergi} vergisinden kaçmak için {koy|liler} ambara gizli kapı yaptı. Kapıyı en çok vergi memuru kullanıyor.'],
  ], (d, c) => { c.a.s.uyg = 1; });

  // Aşk, çocuklar, okul
  K('ask_teklif', 'ask', 2, { ag: 10, yaz: { tip: 'teklif', al: ['kisi', 'kisi2'] } }, [
    ['Düşüneceğim', '{koy|li} {kisi}, {kisi2|e} evlenme teklif etti. {kisi2} biraz düşünmek istediğini söyledi.'],
  ]);
  K('ask_cevap', 'ask', 2, { ani: 'teklif', as: 0, yas: [18, 44], sag: 1, ag: 26, sonra: 'sil' }, [
    ['Cevap Geldi', '{kisi|in} {yil} yılındaki evlenme teklifine cevap geldi: evet. {kisi} önce soruyu hatırlamaya çalıştı, sonra çok sevindi.'],
  ]);
  K('ask_cocuk', 'ask', 2, { ani: 'ask', as: 0, yas: [18, 60], ag: 18, sonra: 'sil' }, [
    ['Kaçanların Çocuğu', '{yil} yılında kaçan {kisi} ile {kisi2|in} çocuğu {yeni} iki köyün arabulucusu oldu. Her iki taraf da burnunun kendilerinden geldiğini söylüyor.'],
  ]);
  K('ask_mektup', 'ask', 2, { icat: 'yazi', iki: 2, ag: 9 }, [
    ['Yanlış Adres', '{koy|li} {kisi|in} aşk mektubu yanlışlıkla {koy2|li} {kisi2|e} gitti. {kisi2} düzeltmeler yapıp geri yolladı, düğün baharda.'],
  ]);
  K('cocuk_neden', 'dogum', 2, { ag: 9, yaz: { tip: 'cocuk', al: ['kisi'] } }, [
    ['İlk Sözü “Neden?”', '{koy|de} {kisi} doğdu ve ilk sözü “Neden?” oldu. Köy o günden beri cevap arıyor.'],
  ]);
  K('cocuk_okul', 'yapi', 2, { ani: 'cocuk', as: 0, yas: [18, 42], sag: 1, ag: 22, yapi: 'okul', sonra: 'sil' }, [
    ['“Neden” Okulu', '{yil} yılında “Neden?” diyerek konuşmaya başlayan {kisi} {koy|de} okul açtı. İlk ders sürüyor.'],
  ]);
  K('okul_ac', 'yapi', 2, { icat: 'yazi', sev: 1, ag: 9, yapi: 'okul', yaz: { tip: 'okul', al: ['kisi'] } }, [
    ['Okul Açıldı', '{koy|e} okul açıldı. Öğretmen {kisi} ilk gün üç şey öğretti, öğrenciler ona dört.'],
  ]);
  K('okul_tembel', 'tuhaf', 2, { ani: 'okul', as: 0, yas: [15, 60], ag: 17, sonra: 'sil' }, [
    ['En Tembel Öğrenci', '{yil} yılında açılan okulun en tembel öğrencisi {yeni} uzanarak yönetilen bir değirmen yaptı. {koy} tembelliği seçmeli ders saydı.', 'degirmen'],
    ['Eski Öğrenciden Ders', '{kisi|in} {yil} yılında {koy|de} açtığı okula, sınıfta kalan {yeni} müdür oldu. İlk işi sınıfta kalmayı kaldırmaktı.'],
  ]);

  // Oyunlar, haritalar, mezar taşı, moda, yemek, yüzük
  K('mac_basla', 'senlik', 2, { iki: 2, ag: 10, yaz: { tip: 'mac', al: ['oyun'] } }, [
    ['Büyük Maç', '{koy} ile {koy2} arasında {oyun} maçı başladı. Bitiş kuralı konmadığı ikinci gün fark edildi.'],
  ]);
  K('mac_biter', 'senlik', 2, { ani: 'mac', as: 0, yas: [38, 150], iki: 'ani2', ag: 18, sonra: 1 }, [
    ['Maç Bitti: Berabere', '{koy} ile {koy2} arasında {yil} yılında başlayan {oyun} maçı berabere bitti. Uzatma öneren hakem, oyuncuların torunlarınca susturuldu.'],
  ]);
  K('mac_oyunlar', 'senlik', 3, { ani: 'mac', as: 1, yas: [5, 160], ag: 32, olu: 1, hal: ['senlik', 5], sonra: 'sil' }, [
    ['Ada Oyunları', '{yil} yılında başlayıp bir kuşak süren {oyun} maçının anısına Ada Oyunları kuruldu. Açılış töreni uzayınca yarışmalar gelecek yıla kaldı.'],
  ]);
  K('harita_ciz', 'kesif', 2, { icat: 'yazi', ag: 10, yaz: { tip: 'harita', al: ['kisi'] } }, [
    ['Adanın Haritası', '{koy|li} {kisi} adayı baştan başa yürüyüp haritasını çizdi. Bir yağ damlası yüzünden haritada fazladan bir göl var.'],
  ]);
  K('harita_gol', 'tuhaf', 2, { ani: 'harita', as: 0, yas: [12, 140], ag: 17 }, [
    ['Olmayan Göle Gidenler', '{kisi|in} {yil} yılında çizdiği haritadaki yağ damlasını göl sanan on dokuz kişi yüzmeye gitti. Dönünce suyun çok güzel olduğunu söylediler.'],
  ]);
  K('harita_kaz', 'yapi', 2, { ani: 'harita', as: 1, yas: [8, 160], ag: 17, sonra: 'sil' }, [
    ['Harita Haklı Çıkarıldı', '{onder}, {yil} yılının haritasını düzeltmek yerine yağ damlasının olduğu yere gölet kazdırdı. Şimdi harita doğru, bütçe yanlış.'],
  ]);
  K('mezar_yazi', 'tuhaf', 1, { icat: 'yazi', ag: 12, yaz: { tip: 'mezar', al: ['kisi'] } }, [
    ['Dalgın Taş Ustası', '{koy|de} dalgın bir usta {kisi|in} mezar taşına “Burada yaşıyor” yazdı. Aile düzeltmeye kıyamadı.'],
  ]);
  K('mezar_ziyaret', 'tuhaf', 2, { ani: 'mezar', as: 0, yas: [25, 260], iki: 1, ag: 17, sonra: 'sil' }, [
    ['Dört Gün Bekleyen Elçi', '{koy2|li} bir elçi, {yil} yılından kalma taşta “Burada yaşıyor” yazdığını görünce {kisi} ile görüşmek için dört gün bekledi. Çok saygılı buldu.'],
  ]);
  K('moda_cik', 'tuhaf', 1, { icat: 'dokuma', ag: 11, yaz: { tip: 'moda', al: ['moda'] } }, [
    ['Yılın Modası', '{koy|de} bu yıl herkes {moda} takıyor. Neden sorulunca “Herkes takıyor” deniyor.'],
  ]);
  K('moda_don', 'tuhaf', 2, { ani: 'moda', as: 0, yas: [30, 260], ag: 15, sonra: 'sil' }, [
    ['Eski Moda Geri Geldi', '{yil} yılının {moda} modası {koy|de} geri döndü. Yaşlılar “Biz bunu saklamıştık” deyip sandıkları açtı, güveler de saklamış.'],
  ]);
  K('yemek_bul', 'tuhaf', 1, { icat: 'comlek', ag: 11, yaz: { tip: 'yemek', al: ['yemek', 'kisi'] } }, [
    ['Yanlışlıkla Bir Tarif', '{koy|li} {kisi} tencereyi unutunca {yemek} ortaya çıktı. Tarif kısa: unut, sonra hatırla.'],
  ]);
  K('yemek_kavga', 'tuhaf', 2, { ani: 'yemek', as: 0, yas: [15, 200], iki: 1, baris: 1, ag: 13, yaz: { tip: 'kin', al: ['nesne', 'kisi', 'kisi2'] }, hazir: (d, c) => { c.s.nesne = 'tarif'; } }, [
    ['{yemek} Kimin?', '{koy|dahi} {koy2|dahi} {yemek|i} kendisinin bulduğunu söylüyor. {kisi|in} {yil} yılındaki tarifini iki köy de beğenmiyor, o ayrı.'],
  ]);
  K('yemek_tarif', 'kesif', 2, { ani: 'yemek', as: [0, 1], yas: [30, 300], icat: 'yazi', ag: 14, sonra: 'sil' }, [
    ['Asıl Tarif Bulundu', '{yemek|in} {yil} yılından kalma asıl tarifi {koy|de} bulundu. {kisi} altına not düşmüş: “Tutmadı, bir daha denemeyin.”'],
  ]);
  K('yuzuk', 'tuhaf', 1, { ag: 9, kiyi: 1, yaz: { tip: 'yuzuk', al: ['kisi'] } }, [
    ['Denize Düşen Yüzük', '{koy|li} {kisi} yüzüğünü denize düşürdü. Kıyıda bir süre bekledi, deniz geri vermedi.'],
  ]);
  K('yuzuk_balik', 'tuhaf', 2, { ani: 'yuzuk', as: 0, yas: [12, 220], ag: 16, sonra: 'sil' }, [
    ['Balığın Yüzüğü', '{kisi|in} {yil} yılında denize düşürdüğü yüzük bir balığın karnından çıktı. {koy|liler} balığın ona daha iyi baktığına karar verip suya geri attı.'],
  ]);
  K('saat_kule', 'yapi', 2, { icat: 'saat', sev: 2, ag: 13, yapi: 'saatkulesi', yaz: { tip: 'kule', al: ['kisi'] } }, [
    ['Yedi Dakika İleri', '{koy|e} {kisi} ustanın saat kulesi dikildi. Kule yedi dakika ileri; köy artık her yere erken varıp bekliyor.'],
  ]);
  K('saat_duzelt', 'tuhaf', 2, { ani: 'kule', as: 0, yas: [18, 200], ag: 18, sonra: 'sil' }, [
    ['Saat Düzeltildi, Köy Bozuldu', '{yil} yılından beri yedi dakika ileri giden {koy} saati düzeltildi. Köy o günden beri her yere geç kalıyor ve ustayı arıyor.'],
  ]);
  K('gazete', 'tuhaf', 2, { icat: 'matbaa', sev: 2, ag: 12, yaz: { tip: 'gazete', al: ['kisi'] } }, [
    ['Gazete Çıktı', '{koy|de} {kisi} haftalık gazete çıkardı. İlk manşet “Gazete Çıktı”, ikinci haftanınki “Yine Çıktı” oldu.'],
  ]);
  K('gazete_tekzip', 'tuhaf', 2, { ani: 'gazete', as: 0, yas: [15, 160], icat: 'matbaa', ag: 16, sonra: 'sil' }, [
    ['İlk Düzeltme', '{koy} gazetesi {yil} yılındaki ilk sayısı için düzeltme yayımladı: “O gün çıkmamıştık, ertesi gün çıkmıştık.” Okurlar sarsıldı.'],
  ]);
  K('balon_git', 'kesif', 2, { icat: 'balon', iki: 2, ag: 12, yaz: { tip: 'balonyolcu', al: ['kisi'] } }, [
    ['Balonla Misafirlik', '{koy|li} {kisi} balonla {koy2|e} gitmek için havalandı ve {koy2} üstünden el sallayarak geçti. Durma kısmı çizimlerde yokmuş.'],
  ]);
  K('balon_don', 'kesif', 2, { ani: 'balonyolcu', as: 0, yas: [2, 25], sag: 1, ag: 22, sonra: 'sil' }, [
    ['Balon İndi', '{yil} yılında havalanan {kisi} nihayet {koy|e} indi. Yukarıdan bakınca bütün sınırların çok komik göründüğünü söyledi, sonra sınırı geçemedi.'],
  ]);

  // Alay edilen aletler
  K('alet_yap', 'icat', 2, { yil: [40, 1e9], ag: 9, yaz: { tip: 'alet', al: ['alet', 'kisi'] } }, [
    ['Kimsenin İstemediği Buluş', '{koy|li} {kisi} şunu icat etti: {alet}. Denemeye gelen altı kişi teşekkür edip evine kadar koştu.'],
    ['Yeni Bir Alet', '{koy|li} {kisi} yıllardır üstünde çalıştığı aleti tanıttı: {alet}. “Neden?” sorusuna hazırlıklı değildi.'],
  ]);
  K('alet_ise', 'icat', 2, { ani: 'alet', as: 0, yas: [15, 220], ag: 15, sonra: 'sil' }, [
    ['Alay Edilen Alet İşe Yaradı', '{yil} yılında {kisi|in} yaptığı alet ({alet}) kuşları tarladan kaçırıyormuş. {koy} özür dilemek için tarlada tören yaptı.'],
    ['Müzelik', '{kisi|in} {yil} yılından kalma aleti {koy|de} sergiye kondu: {alet}. Ziyaretçiler ne olduğunu bilmeden çok duygulanıyor.'],
  ]);

  // Dağ, felaketler ve onlardan alınan yanlış dersler
  K('dag_homur', 'felaket', 2, { ag: 10, yaz: { tip: 'dag', al: ['dag'] } }, [
    ['Dağ Homurdandı', '{dag} bütün gece homurdandı. {koy} üç kazan çorba götürdü, dağ sustu; kazanları geri istemeye kimse gitmedi.'],
  ]);
  K('dag_uyan', 'felaket', 3, { ani: 'dag', as: 0, yas: [15, 220], ag: 30, nuf: -7, yaz: { tip: 'afet', al: ['afet'] }, sonra: 'sil', hazir: (d, c) => { c.s.afet = 'kül yağmuru'; } }, [
    ['{dag} Uyandı', '{yil} yılında homurdanan {dag} bu kez uyandı ve {koy|e} bir hafta kül yağdı. Külün altından, o yıl götürülen çorba kazanları çıktı.'],
  ]);
  const afetYaz = (ad) => ({ yaz: { tip: 'afet', al: ['afet'] }, hazir: (d, c) => { c.s.afet = ad; } });
  K('sel', 'felaket', 2, Object.assign({ tatli: 1, ag: 9, nuf: -6 }, afetYaz('sel')), [
    ['{nehir} Taştı', '{nehir} taştı, {koy} üç gün suyun içinde kaldı. Eşyalar evden eve göç etti; bazıları yeni yerini daha çok sevdi.'],
  ], (d) => { d.hava = 'yagmur'; d.ic.havaKilit = d.tick + 2; });
  K('yangin', 'felaket', 2, Object.assign({ icat: 'ocak', ag: 9, nuf: -4, hal: ['yangin', 3] }, afetYaz('yangın')), [
    ['Tencere Unutuldu', '{koy|li} {kisi|in} ocakta unuttuğu tencere yüzünden on bir ev yandı. Yemeğin de yandığı ayrıca kayda geçti.'],
  ], (d, c) => { yapiSil(c.koyO, 'ev'); });
  K('buyuk_yangin', 'felaket', 3, Object.assign({ yil: [80, 1e9], sev: 2, ag: 12, nuf: -10, hal: ['yangin', 5] }, afetYaz('yangın')), [
    ['Büyük Yangın', '{koy} üç gün yandı, geriye bacalar kaldı. Kimsenin canı yanmadı ama herkes komşusunun ne sakladığını gördü.'],
  ], (d, c) => { for (let i = 0; i < 4; i++) yapiSil(c.koyO, 'ev'); });
  K('deprem', 'felaket', 2, Object.assign({ ag: 8, nuf: -4 }, afetYaz('deprem')), [
    ['Ada Silkindi', 'Ada üç kez silkindi. {koy|de} dört ev yıkıldı, yıllardır eğri duran iki ev de düzeldi.'],
  ]);
  K('kitlik', 'felaket', 2, Object.assign({ ag: 9, nuf: -7, hal: ['kitlik', 6] }, afetYaz('kuraklık')), [
    ['Tek Damla Düşmedi', 'Yaz boyu yağmur yağmadı. {koy} dua için tepeye çıktı ve rüzgâr geldi; duanın metni gözden geçiriliyor.', 'yazi'],
    ['Tek Damla Düşmedi', 'Yaz boyu yağmur yağmadı. {koy} dua için tepeye çıktı ve rüzgâr geldi, hem de ters yönden.'],
  ], (d) => { d.ic.kurak = d.tick + 5; });
  K('cekirge', 'felaket', 2, Object.assign({ ag: 7, nuf: -5, hal: ['kitlik', 4] }, afetYaz('çekirge')), [
    ['Çekirge Ziyareti', 'Çekirgeler {koy|in} tarlalarını üç günde bitirdi. Giderken biri geri dönüp kalan tek başağı da aldı.'],
  ]);
  K('dersli_sel', 'yapi', 2, { ani: 'afet', as: 0, yas: [2, 40], ag: 18, sonra: 'sil', hazir: (d, c) => c.a.s.afet === 'sel' }, [
    ['Direk Üstünde Evler', '{yil} yılındaki selden ders alan {koy} bütün evlerini direk üstüne taşıdı. O günden beri su gelmedi, herkes merdivenden düşüyor.'],
  ]);
  K('dersli_yangin', 'tuhaf', 2, { ani: 'afet', as: 0, yas: [2, 50], ag: 18, sonra: 'sil', hazir: (d, c) => c.a.s.afet === 'yangın' }, [
    ['Ocak Nöbeti', '{yil} yangınından beri {koy|de} herkes gece komşusunun ocağını kontrol ediyor. Yangın çıkmadı ama saklı kalan hiçbir şey de kalmadı.'],
  ]);
  K('dersli_deprem', 'yapi', 2, { ani: 'afet', as: 0, yas: [2, 60], ag: 18, sonra: 'sil', hazir: (d, c) => c.a.s.afet === 'deprem' }, [
    ['Sallanmayan Ev', '{koy|de} {yil} depreminden ders alan {kisi} sallanmayan bir ev yaptı. Ev gerçekten sallanmıyor, kapısı da açılmıyor.'],
  ]);
  K('dersli_kurak', 'tuhaf', 2, { ani: 'afet', as: 0, yas: [3, 60], ag: 18, sonra: 'sil', hazir: (d, c) => c.a.s.afet === 'kuraklık' || c.a.s.afet === 'çekirge' }, [
    ['Kıtlık Sandığı', '{yil} yılındaki kıtlığı unutmayan {koy|liler} ambara bir sandık kuru ekmek kilitledi. Sandığı bekleyen iki kişi en iyi beslenenler.'],
  ]);
  K('dersli_kul', 'bereket', 2, { ani: 'afet', as: 0, yas: [2, 60], ag: 24, sonra: 'sil', hazir: (d, c) => c.a.s.afet === 'kül yağmuru' }, [
    ['Kül İyi Geldi', '{yil} yılında yağan kül {koy|in} tarlalarını coşturdu. Köy, dağa bir teşekkür ve “Ama yavaş yavaş” notu yolladı.'],
  ]);
  SALGINLAR.forEach((s, i) => {
    K('salgin_' + i, 'felaket', 2, { ag: 4, hal: ['salgin', 3], nuf: -3, yaz: { tip: 'salgin' + i, al: [] } }, [[ilkBuyuk(s.ad), s.m]]);
    K('salgin_son_' + i, 'tuhaf', 2, { ani: 'salgin' + i, as: 0, yas: [25, 200], ag: 13, sonra: 'sil' }, [['Eski ' + ilkBuyuk(s.ad), s.s]]);
  });
  K('hastalik', 'felaket', 2, { yil: [25, 1e9], ag: 7, hal: ['salgin', 5], nuf: -8, yaz: { tip: 'hekim', al: ['kisi'] } }, [
    ['Kırmızı Benek Yılı', '{koy|de} kırmızı benek hastalığı yayıldı, kış çok sessiz geçti. Hekim {kisi} her hastaya çorba verdi; bilimden değil, inattan.'],
  ]);
  K('hekim_anma', 'inanc', 2, { ani: 'hekim', as: 0, yas: [15, 200], ag: 16, sonra: 'sil' }, [
    ['Hekimin Reçetesi', '{yil} yılındaki hastalıkta hekim {kisi|in} yazdığı reçete çözüldü: “Çorba. Olmazsa yine çorba.” {koy|de} şifa evinin kapısına asıldı.', 'yazi'],
    ['Çorba Günü', '{yil} yılının hekimi {kisi} için {koy|de} yılda bir gün herkes komşusuna çorba götürüyor. Aynı çorba akşama sahibine dönüyor.'],
  ]);

  // Bolluk, sayım, tuhaflık
  K('balik_akin', 'bereket', 2, { kiyi: 1, ag: 9, nuf: 4, hal: ['senlik', 3] }, [
    ['Balık Akını', '{burun} önüne o kadar çok balık geldi ki ağ atmak ayıp sayıldı. {koy} yedi hafta balık yedi, sonra keçilerden özür diledi.'],
  ]);
  K('dev_kabak', 'bereket', 2, { ag: 9, nuf: 2, yaz: { tip: 'kabak', al: ['kisi'] } }, [
    ['Kayık Kadar Kabak', '{koy|li} {kisi} kayık büyüklüğünde bir kabak yetiştirdi. Köy içini yedi, dışıyla balığa çıktı.'],
  ]);
  K('kabak_yaris', 'senlik', 2, { ani: 'kabak', as: 0, yas: [10, 200], ag: 16, sonra: 'sil', hal: ['senlik', 3] }, [
    ['Kabak Kayık Yarışı', '{kisi|in} {yil} yılındaki kabağının anısına {koy|de} kabak kayık yarışı yapıldı. Birinci gelen battı, ikinci gelen yendi.'],
  ]);
  K('hasat', 'bereket', 2, { ag: 8, nuf: 4, hal: ['senlik', 3], yapi: 'ambar' }, [
    ['Ambar Yetmedi', '{koy|de} hasat öyle bol oldu ki ekmekler yastık yerine kullanıldı. Kış boyunca herkes hafif acıkmış uyandı.'],
  ]);
  K('sayim', 'tuhaf', 2, { yil: [30, 1e9], ag: 9, yaz: { tip: 'sayim', al: ['nufus', 'kisi'] } }, [
    ['Sayım Yapıldı', '{onder} adayı saydırdı, {nufus} kişi çıktı. Sayımı yapan {kisi} kendini unuttu; ertesi yıl bir kişilik artış kutlandı.'],
  ]);
  K('sayim_yeni', 'tuhaf', 2, { ani: 'sayim', as: 0, yas: [25, 160], ag: 14, sonra: 'sil', hazir: (d, c) => { c.s.simdi = binlik(d.nufus); return c.s.simdi !== c.a.s.nufus; } }, [
    ['İkinci Sayım', '{yil} yılında {nufus} çıkan ada bu kez {simdi} çıktı. Aradaki farkı {onder} kendi başarısı, muhalifler sayım hatası saydı.', (c) => c.d.nufus > Number(c.a.s.nufus.replace('.', ''))],
    ['İkinci Sayım', '{yil} yılında {nufus} çıkan ada bu kez {simdi} çıktı. {onder} aradakilerin o gün evde olmadığını açıkladı.', (c) => c.d.nufus < Number(c.a.s.nufus.replace('.', ''))],
  ]);
  K('olcu', 'tuhaf', 3, { yil: [70, 420], ag: 12, yaz: { tip: 'olcu', al: ['k'] }, hazir: (d, c) => { c.s.k = onderAdi(c.halkO); } }, [
    ['Ada Ölçüsü', 'Bütün halklar ortak ölçüde anlaştı: önder {k|in} ayağı. {k} o yıldan sonra pazara davet edilmeden gidemez oldu.'],
  ]);
  K('olcu_bozul', 'tuhaf', 2, { ani: 'olcu', as: 0, yas: [20, 200], ag: 18, sonra: 'sil' }, [
    ['Ayak Şişmiş', '{yil} yılında ölçü alınan {k|in} ayağının o gün şiş olduğu anlaşıldı. {koy|de} bütün tarlalar bir parmak küçüldü, komşular selamı kesti.'],
  ]);
  K('buyuk_soz', 'baris', 3, { ani: 'baris', as: 0, yas: [5, 90], olu: 1, ag: 26, icat: 'yazi', sonra: 'kal', hazir: (d, c) => !c.a.s.sozlesme && !d.savaslar.length }, [
    ['Büyük Sözleşme', '{yil} yılında biten {savas} bir daha yaşanmasın diye halklar ortak yasa yazdı. İlk madde şu: “Önce yemek yenir, sonra küsülür.”'],
  ], (d, c) => { c.a.s.sozlesme = 1; });
  K('kayip_sehir', 'kesif', 3, { ani: 'harabe', as: [1, 2, 3], yas: [30, 900], olu: 1, ag: 26, sonra: 'kal', hazir: (d, c) => !c.a.s.efsane }, [
    ['Efsane {eski}', '{yil} yılında boşalan {eski} artık masal: sokakları bal, damları gümüşmüş. {koy|li} bir nine orada büyüdüğünü ve yalnız sivrisinek hatırladığını söyledi.', (c) => c.d.yil - c.a.yil < 75],
    ['Efsane {eski}', '{yil} yılında boşalan {eski} artık masal: sokakları bal, damları gümüşmüş. {koy|den} aramaya giden kırk kişi, üstünde piknik yapıp döndü.'],
  ], (d, c) => { c.a.s.efsane = 1; });
  K('ruya_ortak', 'tuhaf', 3, { yil: [60, 1e9], ag: 8 }, [
    ['Herkes Aynı Rüyayı Gördü', 'Bütün ada bir gece aynı rüyayı gördü: herkes bir şey arıyordu. Sabah {koy|de} {kisi} anahtarlarını buldu, konu kapandı.'],
  ]);
  K('buyuk_yol', 'yapi', 3, { yil: [55, 1e9], sev: 1, iki: 2, ag: 11 }, [
    ['Büyük Yol', '{koy} ile {koy2} arasına taş yol döşendi. İki köy birbirine ne kadar yakın olduğunu öğrendi ve ikisi de biraz bozuldu.'],
  ], (d, c) => yolEkle(d, c.koyO.id, c.koy2O.id));
  K('ortak_dil', 'tuhaf', 3, { yil: [90, 1e9], iki: 1, baris: 1, ag: 9 }, [
    ['Aynı Dili Konuşuyorlarmış', '{halk} ile {halk2} arasındaki çevirmen {kisi} emekli olurken itiraf etti: iki halk baştan beri aynı dili konuşuyormuş. Geçimini sağlıyormuş.'],
  ]);

  // İnanç
  K('inanc_degis', 'inanc', 2, { ag: 11, yil: [8, 1e9], yaz: { tip: 'inanc', al: ['inanc', 'kisi'] }, hazir: (d, c) => {
    const i = birini(d, INANCLAR); if (canliHalklar(d).some((h) => h.inanc === i.ad)) return false;
    c.s.inanc = i.ad; c.m = i.m;
  } }, [['Yeni İnanç: {inanc}', '{inanc}']], (d, c) => { c.halkO.inanc = c.s.inanc; });
  K('inanc_dua', 'inanc', 2, { ani: 'inanc', as: 0, yas: [25, 250], ag: 15 }, [
    ['Unutulan Dua', '{yil} yılında başlayan {inanc} inancının duası unutuldu. Başrahip iki yıldır mırıldanıyor, cemaat hiç bu kadar etkilenmemişti.'],
  ]);
  K('inanc_ic', 'inanc', 2, { ani: 'inanc', as: [0, 1], yas: [35, 400], ag: 13, sonra: 'sil' }, [
    ['Kurucunun Sözü', '{inanc} inancını {yil} yılında başlatan {kisi|in} asıl sözü bulundu: “Ben öyle demek istemedim.” {koy|de} sözün derin anlamı aranıyor.'],
  ]);
  K('inanc_tapinak', 'yapi', 2, { yil: [25, 1e9], sev: 1, ag: 9, yapi: 'tapinak' }, [
    ['Yeni Tapınak', '{koy|e} {inanc} için tapınak yapıldı. Mimar girişi unuttuğu için ibadet şimdilik çevresinde dönerek yapılıyor.'],
    ['Tapınakta Sessizlik', '{koy|de} {inanc} tapınağı açıldı. Yankısı o kadar güçlü ki ilk hapşırık hâlâ içeride.'],
  ]);

  // Yasalar: [ad, çıkış, yan etki, kaldırılış]. Üç ayrı yılda üç ayrı olay.
  const YASALAR = [
    ['Gölge Yasası', '{onder} Gölge Yasası\'nı çıkardı: başkasının gölgesine basmak izne bağlandı. Öğle vakti, gölgeler kısa diye resmî ziyaret saati oldu.',
      '{yil} yılından beri gölgeye basmanın yasak olduğu {koy|de} iki komşu akşamüstü yolda karşılaştı. Gölgeler uzundu, güneş batana kadar beklediler.',
      '{yil} yılında çıkan Gölge Yasası bulutlu bir günde kaldırıldı. Kimse farkı görmedi, ertesi gün güneş açınca bir an herkes durdu.'],
    ['Islık Yasası', '{onder} gün battıktan sonra ıslık çalmayı yasakladı. Bekçiler suçluları ıslıkla uyardığı için ilk hafta yedi bekçi ceza aldı.',
      '{yil} yılındaki Islık Yasası yüzünden {koy|de} kuşlara da tebligat yapıldı. Bülbül imzadan kaçındı.',
      '{yil} yılından beri yasak olan ıslık {koy|de} serbest bırakıldı. Herkes meydanda toplandı, kimse nasıl çalındığını hatırlamıyordu.'],
    ['Kapı Yasası', '{onder} kapıların üç kez çalınmadan açılmamasını emretti. İki kez çalan bir misafir, kanunda yeri olmadığı için iki gün eşikte kaldı.',
      '{koy|de} {kisi} evine hırsız girdiğini ama kapıyı üç kez çaldığını bildirdi. {yil} yılının Kapı Yasası gereği hırsıza çorba verildi.',
      '{yil} yılında çıkan Kapı Yasası kaldırıldı. Haberi {koy|e} getiren ulak alışkanlıkla üç kez çaldı ve cezadan son anda kurtuldu.'],
    ['Esneme Yasası', '{onder} mecliste esnemeyi yasakladı. Yasa okunurken bütün meclis esnedi, karar oy birliğiyle çiğnendi.',
      '{yil} yılının Esneme Yasası yüzünden {koy|de} toplantılar ayakta ve soğuk suyla yapılıyor. Kararlar hızlandı, kötüleşti.',
      '{yil} yılından beri esnemeyen meclis yasayı kaldırdı ve hep birlikte esnedi. Oturum ertesi gün öğlene kadar sürdü.'],
    ['Tavuk Yasası', '{onder} yolda karşılaşılan her tavuğa yol verilmesini emretti. {koy} pazarı ertesi sabah tavuklarca kapatıldı.',
      '{yil} yılındaki Tavuk Yasası\'ndan beri {koy|de} acelesi olan herkes koltuğunun altında bir tavuk taşıyor. Tavuk kiralamak iyi bir iş.',
      '{yil} yılının Tavuk Yasası kaldırıldı. Tavuklar bunu bilmediği için {koy|in} ana caddesi hâlâ onların.'],
    ['Soru Yasası', '{onder} önderin sorusuna soruyla cevap vermeyi yasakladı. “Neden?” diyen ilk kişi cezalandırıldı, “Ben mi?” diyen ikinci.',
      '{koy|li} {kisi} {yil} yılının Soru Yasası\'na uymak için on yıldır yalnız “Olabilir” diyor. Son sayımda önderliğe aday gösterildi.',
      '{yil} yılında yasaklanan sorular serbest kaldı. İlk soruyu {koy|li} bir çocuk sordu, meclis yasayı geri getirmeyi konuşuyor.'],
    ['Kedi Yasası', '{onder} kedileri vergiden muaf tuttu. Yıl sonunda {koy|de} dört ev kendini kedi olarak yazdırdı.',
      '{yil} yılından beri kedilerin vergi vermediği {koy|de} memur bir evin kapısını çaldı. İçeriden, pek inandırıcı olmayan bir miyavlama geldi.',
      '{yil} yılının Kedi Yasası kaldırıldı ve kedilere geriye dönük vergi çıktı. {koy} kedileri belgenin üstünde uyuyor.'],
    ['Pazartesi Yasası', '{onder} haftanın ilk gününü kimse sevmiyor diye kaldırdı. {koy} şimdi haftanın ikinci gününden nefret ediyor.',
      '{yil} yılında haftanın ilk günü kaldırıldığından beri {koy|de} o gün doğanlar yaş almıyor. Emeklilik kurulu zor durumda.',
      '{yil} yılında kaldırılan gün haftaya geri kondu. {koy|de} aradan geçen sürenin çalışılmamış günleri için hesap çıkarıldı.'],
    ['Şarkı Söyleme Yasası', '{onder} işte şarkı söylemeyi zorunlu kıldı, verim artsın diye. {koy|de} mezarcılar uygun bir şey bulana kadar iş bıraktı.',
      '{yil} yılından beri işte şarkı zorunlu olan {koy|de} gece bekçisi görevden alındı. Hırsızlar sesine göre yol seçiyormuş.',
      '{yil} yılında zorunlu olan iş şarkıları kaldırıldı. {koy} bir gün boyunca sustu, ertesi gün herkes gizlice mırıldanıyordu.'],
    ['Hava Yasası', '{onder} yağmurun yalnız geceleri yağmasını kararlaştırdı. Yağmur karara on iki gün uydu, bu da {onder|i} tehlikeli biri yaptı.',
      '{yil} yılının Hava Yasası\'nı çiğneyen bir bulut {koy|in} üstünde görüldü. Tebligat için tepeye çıkan memur ıslanarak döndü.',
      '{yil} yılında yağmura konan saat yasağı kaldırıldı. O gün {koy|e} dolu yağdı, dolu yasada hiç geçmiyordu.'],
  ];
  YASALAR.forEach((y, i) => {
    K('yasa_' + i, 'onder', 2, { yil: [22, 1e9], ag: 4, yaz: { tip: 'yasa' + i, al: [] } }, [[y[0], y[1]]]);
    K('yasa_etki_' + i, 'tuhaf', 2, { ani: 'yasa' + i, as: 0, yas: [2, 60], ag: 11 }, [[y[0] + ' İş Başında', y[2]]]);
    K('yasa_kalk_' + i, 'onder', 2, { ani: 'yasa' + i, as: [0, 1], yas: [12, 220], ag: 11, sonra: 'sil' }, [[y[0] + ' Kalktı', y[3]]]);
  });

  // --- 4f. Aradaki küçük günler ----------------------------------------------
  const R = (id, tur, baslik, metin, ek) => K('r_' + id, tur, 1, ek || {}, [[baslik, metin]]);
  R('ucuz', 'dogum', 'Üçüz', '{koy|de} üçüz doğdu, üçüne de {k} adı verildi. Aile karışıklığı baştan kabul etti.');
  R('yuz', 'dogum', 'Yüz Yaşında', '{koy|li} {kisi} yüz yaşına girdi. Sırrı soruldu, “Ölmemek” dedi.');
  R('uyku', 'tuhaf', 'Uyku Rekoru', '{koy|li} {kisi} iki gün iki gece uyudu ve rekor kırdı. Uyandırılıp haber verilince rekor bozuldu.');
  R('kapi', 'tuhaf', 'Yanlış Ev', '{koy|li} {kisi} akşam yanlış eve girdi, yemeğini yedi, sabah gitti. Ev sahibi hâlâ kim olduğunu bilmiyor.');
  R('sis', 'tuhaf', 'Sisli Sabah', '{koy|e} öyle bir sis çöktü ki herkes elini uzatarak yürüdü. Üç el sıkışma, bir nişan oldu.');
  R('hayvan', 'tuhaf', 'Çatıdaki {hayvan}', '{koy|de} bir {hayvan} çatıya çıktı. Nasıl çıktığı araştırılırken indi, dosya açık kaldı.');
  R('kaybol', 'tuhaf', 'Kayıp Bulundu', '{koy|li} {kisi} üç gün arandı. Üçüncü gün arayanların arasında olduğu fark edildi.');
  R('gokkusagi', 'tuhaf', 'Gökkuşağı', '{koy|in} üstünde gökkuşağı çıktı. Ucuna giden iki kişi birbirinden farklı yerlere vardı.');
  R('inat', 'tuhaf', 'Dar Yolda İki Kişi', '{koy|de} dar bir yolda karşılaşan iki kişi birbirine yol vermedi. Akşama yanlarına bir de çorbacı kuruldu.');
  R('kar', 'tuhaf', 'Kardan Önder', '{koy|li} çocuklar kardan {onder} yaptı. Benzerlik övüldü, erimesi üstüne konuşulmadı.', { hazir: (d) => d.mevsim === 3 });
  R('balikci', 'tuhaf', 'Kaçan Balık', '{koy|li} {kisi} kolu kadar bir balık kaçırdığını anlattı. Akşama doğru balık iki kol olmuştu.', { kiyi: 1 });
  R('kaplumba', 'tuhaf', 'Kaplumbağa Yarışı', '{koy|de} dün başlayan kaplumbağa yarışı sürüyor. Öndeki, start çizgisini kokluyor.');
  R('corba', 'tuhaf', 'Çorba Yarışması', '{koy|de} çorba yarışmasını jüriden başka kimse beğenmedi. Kazanan {kisi}, jüri başkanıydı.', { icat: 'comlek' });
  R('hap', 'tuhaf', 'Uzun Hapşırık', '{koy|li} {kisi} hapşıracak gibi oldu, bütün köy bekledi. Gelmedi; herkes dağılırken geldi.');
  R('nisan', 'ask', 'Nişan', '{koy|li} {kisi} ile {kisi2} nişanlandı. İkisi de karşısındakinin çorba yapmayı bildiğini sanıyor.');
  R('dugun', 'ask', 'Yağmurlu Düğün', '{koy|de} düğün yağmura yakalandı. Davulun sesi kesilince damadın türküsü ilk kez duyuldu, yağmur sevildi.');
  R('barisma', 'ask', 'Barışan Çift', '{koy|li} {kisi} ile {kisi2} altı yıllık küslüğü bitirdi. Sebebini hatırlamaya çalışırken yeniden küstüler.');
  R('hirsiz', 'tuhaf', 'Dürüst Hırsız', '{koy|de} bir hırsız {kisi|in} evine girdi, dağınıklığa dayanamayıp topladı ve gitti. Bir daha gelsin diye kapı açık bırakılıyor.');
  R('dusunur', 'tuhaf', 'Derin Bir Söz', '{koy|li} {kisi} “Her şey bir yerde” dedi. Söz çok derin bulundu, sonra gözlüğünü aradığı anlaşıldı.', { icat: 'gozluk' });
  R('sandal', 'tuhaf', 'Ters Oturan Kürekçi', '{koy|li} {kisi} sandalda ters oturduğu için sabah çıktığı kıyıya akşam geri vardı. Yolculuğu çok öğretici buldu.', { icat: 'sal', kiyi: 1 });
  R('bekci', 'tuhaf', 'Bekçiyi Bekleyen', '{koy|in} gece bekçisi uyuyakaldı. Onu gözetmesi için ikinci bir bekçi tutuldu, birlikte uyuyorlar.');
  R('ders', 'tuhaf', 'Ezber Dersi', '{koy} okulunda çocuklar adanın bütün önderlerini ezberledi. Öğretmen kontrol edemedi, geçer not verdi.', { icat: 'yazi', sev: 2 });
  R('pazar', 'tuhaf', 'Pazarlık', '{koy} pazarında {kisi} bir sepet için o kadar çok pazarlık etti ki satıcı sonunda üste sepet verdi.', { sev: 2 });
  R('hasat', 'bereket', 'Eğri Havuç', '{koy|de} bu yıl bütün havuçlar eğri çıktı. {kisi} toprağın yamuk olduğunu söylüyor.');
  R('yumurta', 'bereket', 'Çift Sarılı', '{koy|de} bir tavuk üst üste yedi çift sarılı yumurta yaptı. Köy tavuğa unvan vermeyi görüşüyor.');
  R('sus', 'tuhaf', 'Sessizlik Günü', '{koy|de} bir gün boyunca kimse konuşmadı. Ertesi gün herkesin herkese küs olduğunu sandığı anlaşıldı.');
  R('dedikodu', 'tuhaf', 'Dedikodu Geri Döndü', '{koy|de} çıkan bir dedikodu köyü dolaşıp sahibine döndü. {kisi} kendi haberine inandı ve çok üzüldü.');
  R('ayna', 'tuhaf', 'Suda Görülen', '{koy|li} {kisi} suya bakıp “Bu adamı bir yerden tanıyorum” dedi. Öğleden sonra hatırladı.', { tatli: 1 });
  R('ruzgar', 'tuhaf', 'Çamaşırlar Gitti', 'Sert bir rüzgâr {koy|in} çamaşırlarını alıp götürdü. Üç köy ötede birinin gardırobu çok zenginleşti.');
  R('karinca', 'tuhaf', 'Karınca Yolu', '{koy|de} karıncalar evin içinden yol geçirdi. {kisi} yolun kendi mutfağına değer kattığını düşünüyor.');
  R('okuma', 'tuhaf', 'Mektup Geldi', '{koy|li} {kisi} hayatının ilk mektubunu aldı: “Bu mektup sana değil.” Çerçeveletti.', { icat: 'yazi' });
  R('saatci', 'tuhaf', 'Saat Kaç?', '{koy|de} saat takan üç kişi buluştu, üç ayrı vakit çıktı. Ortalamasını aldılar, gece oldu.', { icat: 'saat' });
  R('kayik', 'tuhaf', 'Adsız Gemi', '{koy|de} yeni bir tekneye ad bulunamadı, “Sonra Bakarız” yazıldı. Tekne bu adla ünlendi.', { icat: ['yelken', 'yazi'], kiyi: 1 });
  R('kahveci', 'tuhaf', 'Beşinci Fincan', '{koy|li} {kisi} beşinci fincan kahveden sonra evin çatısını, komşunun çatısını ve ahırı onardı.', { icat: 'kahve' });
  R('bisiklet', 'tuhaf', 'Bisikletli Postacı', '{koy|in} postacısı bisiklete geçti. Mektuplar artık hem erken hem buruşuk geliyor.', { icat: ['bisiklet', 'yazi'] });
  R('telden', 'tuhaf', 'Telden Gelen Haber', '{koy|e} telle “Geliyorum” haberi geldi. Kimin yazdığı belli değil, herkes evini topladı.', { icat: 'telli' });
  R('foto', 'tuhaf', 'Kıpırdama', '{koy|de} toplu resim için herkes dört dakika kıpırdamadı. Yalnız arkadaki eşek net çıktı.', { icat: 'isikkutu' });
  R('buharli', 'tuhaf', 'Kazan Islık Çaldı', '{koy|deki} buhar kazanı ıslık çalınca herkes ayağa kalktı. Oturmaları için de çalması bekleniyor.', { icat: 'buhar' });
  R('balonda', 'tuhaf', 'Yukarıdan Selam', '{koy|in} üstünden geçen balondan biri “Kapınız açık” diye bağırdı. Yirmi ev birden kapısına koştu.', { icat: 'balon' });
  R('yaz', 'tuhaf', 'Sıcak Dalgası', '{koy|de} öyle sıcak oldu ki {onder} toplantıyı {nehir} içinde yaptı. Alınan kararlar akıp gitti.', { hazir: (d) => d.mevsim === 1, tatli: 1 });
  R('misafir', 'tuhaf', 'Kalkmayan Misafir', '{koy|li} {kisi|in} misafiri “Ben artık kalkayım” dedi. Bunu söyleyeli dört gün oldu.');
  R('tarif', 'tuhaf', 'Yol Tarifi', '{koy|de} yol soran bir yabancıya sekiz kişi sekiz ayrı yol tarif etti. Yabancı köye yerleşti.');
  R('heykelci', 'yapi', 'Yeni Çeşme', '{koy|e} yeni bir çeşme yapıldı. Suyu sola akıyor, testiler ona göre tutuluyor.', { icat: 'comlek' });
  R('cati', 'yapi', 'Akan Dam', '{koy|li} {kisi} damındaki deliği kapattı. Yağmur yağınca suyun içeride kaldığı anlaşıldı.');
  R('kus', 'tuhaf', 'Kuş Göçü', 'Kuşlar göç yolunda {koy|e} uğradı ve gürültüyü beğenmedi. Bir daha uğramayacaklarmış.');
  R('ruya', 'inanc', 'Rüya Tabircisi', '{koy|li} {kisi} rüya yorumlamaya başladı. Bütün rüyalar bir yolculuğa çıkıyor, kendisi araba kiralıyor.', { icat: 'tekerlek' });

  // ------------------------------------------------------------------
  // 5. Nüfus, köyler, halklar, savaşlar, icatlar
  // ------------------------------------------------------------------
  const YIL = 4; // tick
  const hrt = (d) => harita(d.tohum);
  const canliKoyler = (d) => d.koyler.filter((k) => k.hal !== 'terk');
  const koyBul = (d, id) => d.koyler.find((k) => k.id === id);
  const halkBul = (d, id) => d.halklar.find((h) => h.id === id);
  const canliHalklar = (d) => d.halklar.filter((h) => h.canli);
  const halkKoyleri = (d, id) => canliKoyler(d).filter((k) => k.halk === id);
  const savasiVar = (d, id) => d.savaslar.some((s) => s.a === id || s.b === id);
  const savasta = (d, a, b) => d.savaslar.some((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a));
  const biliniyor = (d, id) => !!d.ic.icat[id];
  const onderAdi = (h) => (h.onder.lakap ? h.onder.lakap + ' ' : '') + h.onder.ad;
  const enBuyuk = (l) => l.reduce((a, b) => (b.nufus > a.nufus ? b : a));

  function enYakinKoy(d, x, y, haric) {
    let iyi = null, u = 1e9;
    for (const k of canliKoyler(d)) { if (k.id === haric) continue; const v = uzak2(k.x, k.y, x, y); if (v < u) { u = v; iyi = k; } }
    return iyi;
  }

  // Son kullanılanları tutan halka: aynı ad kısa sürede yeniden çıkmasın.
  function tazeSec(d, anahtar, havuz, sinir) {
    const son = d.ic.son[anahtar] || (d.ic.son[anahtar] = []);
    let a = birini(d, havuz);
    for (let i = 0; i < 40 && son.indexOf(a) >= 0; i++) a = birini(d, havuz);
    son.push(a);
    if (son.length > sinir) son.shift();
    return a;
  }
  function kisiUret(d, lakapYuzde) {
    const ad = tazeSec(d, 'kisi', KISI_ADLARI, 110);
    return sans(d, lakapYuzde) ? tazeSec(d, 'lakap', LAKAPLAR, 45) + ' ' + ad : ad;
  }
  const koyAdiVar = (d, ad) => d.koyler.some((k) => k.ad === ad) || d.ic.anilar.some((a) => a.tip === 'harabe' && a.s.eski === ad);
  function koyAdiUret(d, tur) {
    const ozel = tur === 'kuskun' ? KUSKUN_ADLARI : tur === 'inat' ? INAT_ADLARI : null;
    if (ozel) for (let i = 0; i < 4; i++) { const a = birini(d, ozel); if (!koyAdiVar(d, a) && d.ic.son.koy.indexOf(a) < 0) { d.ic.son.koy.push(a); return a; } }
    let ad = tazeSec(d, 'koy', KOY_ADLARI, 70);
    for (let i = 0; i < 30 && koyAdiVar(d, ad); i++) ad = tazeSec(d, 'koy', KOY_ADLARI, 70);
    return ad;
  }

  function yerBul(c, tur) {
    const k = c.koyO; let iyi = null, u = 1e9;
    for (const y of hrt(c.d).yerler) if (y.tur === tur) { const v = uzak2(y.x, y.y, k.x, k.y); if (v < u) { u = v; iyi = y; } }
    return iyi ? iyi.ad : null;
  }
  function yakinYer(c) {
    const p = c.xy || c.koyO; let iyi = null, u = 1e9;
    for (const y of hrt(c.d).yerler) { const v = uzak2(y.x, y.y, p.x, p.y); if (v < u) { u = v; iyi = y; } }
    return iyi;
  }
  function yakinIrmak(c) {
    const h = hrt(c.d), k = c.koyO, adlar = h.yerler.filter((y) => y.tur === 'nehir');
    let iyi = null, u = 1e9, n = 0;
    for (const yol of h.irmaklar) { if (!yol.length) continue; const y = adlar[n++]; for (const i of yol) { const v = uzak2(i % W, (i - i % W) / W, k.x, k.y); if (v < u) { u = v; iyi = y; } } }
    return iyi && iyi.ad;
  }

  // --- nüfus ---
  function nufusDegis(d, k, fark) {
    if (fark < 0) fark = -Math.min(-fark, Math.max(0, k.nufus - 4), Math.max(0, d.nufus - 24));
    if (fark > 0) fark = Math.min(fark, Math.max(0, 5900 - d.nufus));
    k.nufus += fark; d.nufus += fark;
    if (fark > 0) d.sayac.dogan += fark; else d.sayac.olen -= fark;
    return fark;
  }
  const yuzde = (n, y) => (y < 0 ? -Math.ceil(n * -y / 100) : Math.ceil(n * y / 100));

  const CAG_CARPAN = { genc: 1, altin: 1.75, cokus: 0.34, karanlik: 0.36, yukselis: 1.15 };
  function hedefNufus(d) {
    const n = Object.keys(d.ic.icat).length;
    const g = d.ic.cag, carpan = g.tur === 1 && CAG_CARPAN[g.ad] < 0.5 ? 0.6 : CAG_CARPAN[g.ad]; // ilk çöküş daha hafif geçer
    return kirp(Math.floor((44 + n * n * 1.35) * carpan), 70, 5300);
  }
  const SEVIYE_ESIK = [0, 30, 120, 350, 800];

  function nufusYili(d) {
    const kl = canliKoyler(d), T_ = hedefNufus(d), cag = d.ic.cag.ad;
    const ag = kl.map((k) => 12 + Math.min(40, (d.yil - k.kurulus) * 0.3) + k.sansi + (k.kiyi ? 5 : 0) + (k.tatli ? 5 : 0));
    const top = ag.reduce((a, b) => a + b, 0);
    kl.forEach((k, i) => {
      const hedef = T_ * ag[i] / top;
      let oran = k.nufus < hedef ? Math.min(0.04, 0.014 + (hedef / k.nufus - 1) * 0.02) : -Math.min(cag === 'cokus' ? 0.075 : 0.022, (k.nufus / hedef - 1) * 0.1);
      if (k.hal === 'salgin') oran -= 0.05; else if (k.hal === 'kitlik') oran -= 0.035; else if (k.hal === 'senlik') oran += 0.01;
      const fark = Math.floor(k.nufus * oran + (zar(d) % 1000) / 1000);
      nufusDegis(d, k, fark);
      // Doğal devinim: doğanlar ile ölenler birbirini götürür.
      const devir = Math.floor(k.nufus * 0.022 + (zar(d) % 1000) / 1000);
      d.sayac.dogan += devir; d.sayac.olen += devir;
      let s = k.seviye;
      if (s < 4 && k.nufus >= SEVIYE_ESIK[s + 1]) { s++; if (s >= 2) d.ic.bekle.push({ grup: 'buyu' + s, koy: k.id }); }
      else if (s > 0 && k.nufus < SEVIYE_ESIK[s] * 0.6) s--;
      k.seviye = s;
    });
  }

  // --- yapılar ---
  const HALKA = [];
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) if ((x || y) && x * x + y * y <= 64) HALKA.push([x, y, x * x + y * y]);
  HALKA.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);

  const DOLU = new Uint8Array(W * H); // her çağrıda sıfırlanan geçici alan
  function yapiKur(d, k, tur) {
    const h = hrt(d), dolu = DOLU.fill(0);
    for (const o of d.koyler) { dolu[o.y * W + o.x] = 1; for (const y of o.yapilar) dolu[y.y * W + y.x] = 1; }
    const enAz = tur === 'tarla' ? 9 : tur === 'mezarlik' ? 12 : tur === 'ev' ? 1 : tur === 'sur' ? 14 : 1;
    const adaylar = [];
    for (const [dx, dy, u] of HALKA) {
      const x = k.x + dx, y = k.y + dy; if (u < enAz || !icinde(x, y)) continue;
      const i = y * W + x;
      if (dolu[i] || !h.uygunKare(i)) continue;
      if (h.tur[i] === T.KUM && tur !== 'iskele' && tur !== 'fener') continue;
      if (x >= h.kumsal.x - 1 && x <= h.kumsal.x + h.kumsal.w && y >= h.kumsal.y - 1 && y <= h.kumsal.y + h.kumsal.h) continue;
      if (tur === 'iskele' && h.denizUzak[i] !== 1) continue;
      if (tur === 'fener' && h.denizUzak[i] > 2) continue;
      if ((tur === 'kopru') && h.tatliUzak[i] !== 1) continue;
      if (tur === 'tarla' && h.tur[i] === T.TEPE) continue;
      adaylar.push([x, y]);
      if (adaylar.length >= (tur === 'gozlemevi' ? 60 : 7)) break;
    }
    if (!adaylar.length) return null;
    let [x, y] = birini(d, adaylar);
    if (tur === 'gozlemevi') for (const [a, b] of adaylar) if (h.yuk[b * W + a] > h.yuk[y * W + x]) { x = a; y = b; }
    const yp = { tur, x, y, yil: d.yil };
    k.yapilar.push(yp);
    return yp;
  }
  const yapiSay = (k, tur) => { let n = 0; for (const y of k.yapilar) if (y.tur === tur) n++; return n; };
  function yapiSil(k, tur) { for (let i = k.yapilar.length - 1; i >= 0; i--) if (k.yapilar[i].tur === tur) return k.yapilar.splice(i, 1)[0]; return null; }

  function yapiYili(d, k) {
    const s = k.seviye, ev = yapiSay(k, 'ev'), gerek = Math.min(26, Math.ceil(k.nufus / (7 + s * 5)));
    const yas = d.yil - k.kurulus, var_ = (t) => yapiSay(k, t) > 0;
    if (k.yapilar.length > 52) return;
    if (ev < gerek) { if (!yapiKur(d, k, 'ev')) yapiSil(k, 'harabe'); if (gerek - ev > 4) yapiKur(d, k, 'ev'); }
    else if (ev > gerek + 2) {
      const e = yapiSil(k, 'ev');
      if (e && yapiSay(k, 'harabe') < 4 && sans(d, 50)) k.yapilar.push({ tur: 'harabe', x: e.x, y: e.y, yil: d.yil });
    } else if (var_('harabe') && sans(d, 6)) yapiSil(k, 'harabe');
    if (sans(d, 55)) return;
    const b = (id) => biliniyor(d, id);
    const liste = [
      ['kuyu', k.nufus >= 15], ['tarla', yapiSay(k, 'tarla') < Math.min(8, 1 + Math.floor(k.nufus / 45))], ['ambar', s >= 1],
      ['iskele', k.kiyi && b('sal')], ['mezarlik', yas > 25], ['tapinak', s >= 1 && d.yil > 30], ['degirmen', b('degirmen') && s >= 1],
      ['atolye', b('tekerlek') && s >= 2], ['pazar', s >= 2], ['okul', b('yazi') && s >= 2], ['sur', s >= 2 && d.sayac.savas > 1],
      ['fener', k.kiyi && b('fener') && s >= 2], ['gozlemevi', b('teleskop') && s >= 2], ['saray', s >= 3], ['saatkulesi', b('saat') && s >= 3],
    ];
    for (const [t, olur] of liste) if (olur && (t === 'tarla' || !var_(t))) { yapiKur(d, k, t); return; }
  }

  // --- köy ve halk işlemleri ---
  function koyEkle(d, ad, x, y, halk, nufus) {
    const h = hrt(d), i = y * W + x;
    const k = { id: d.ic.kimlik++, ad, x, y, kurulus: d.yil, nufus, halk, seviye: 0, yapilar: [], hal: 'normal', halBitis: 0,
      kiyi: h.denizUzak[i] <= 6, tatli: h.tatliUzak[i] <= 7, sansi: tam(d, 0, 24) };
    d.koyler.push(k);
    yapiKur(d, k, 'ev'); yapiKur(d, k, 'ev');
    return k;
  }
  function koySil(d, k) {
    d.koyler.splice(d.koyler.indexOf(k), 1);
    d.yollar = d.yollar.filter((y) => y.a !== k.id && y.b !== k.id);
  }
  function yolEkle(d, a, b) {
    if (a === b || d.yollar.some((y) => (y.a === a && y.b === b) || (y.a === b && y.b === a))) return;
    d.yollar.push({ a, b, yil: d.yil });
  }
  function yeniYer(d, ana) {
    const h = hrt(d);
    for (const ara of [11, 9, 8]) {
      const l = h.adaylar.filter((a) => d.koyler.every((k) => uzak2(k.x, k.y, a.x, a.y) >= ara * ara));
      if (!l.length) continue;
      // Birkaç rastgele aday arasından yakın ve verimli olanı.
      let iyi = null, p = -1e9;
      for (let i = 0; i < 14; i++) { const a = birini(d, l), v = a.puan - Math.sqrt(uzak2(a.x, a.y, ana.x, ana.y)) * 1.6; if (v > p) { p = v; iyi = a; } }
      return iyi;
    }
    return null;
  }
  function hedefKoy(d) { return Math.min(11, 2 + Math.floor(Math.sqrt(d.nufus) / 5)); }

  function halkEkle(d, ad, onder, inanc, icatlar) {
    const renkler = canliHalklar(d).map((h) => h.renk);
    let renk = tam(d, 0, 5);
    for (let i = 0; i < 6 && renkler.indexOf(renk) >= 0; i++) renk = (renk + 1) % 6;
    const h = { id: d.ic.kimlik++, ad, renk, onder, inanc, icatlar: icatlar.slice(), canli: true, onderSon: d.tick + tam(d, 60, 150) };
    d.halklar.push(h);
    return h;
  }
  function onderUret(d) {
    return { ad: tazeSec(d, 'kisi', KISI_ADLARI, 110), lakap: tazeSec(d, 'lakap', LAKAPLAR, 45), bas: d.yil };
  }
  function halkTemizle(d) {
    for (const h of d.halklar) if (h.canli && !canliKoyler(d).some((k) => k.halk === h.id)) h.canli = false;
    while (d.halklar.length > 14) {
      const i = d.halklar.findIndex((h) => !h.canli && !d.koyler.some((k) => k.halk === h.id));
      if (i < 0) break;
      d.halklar.splice(i, 1);
    }
  }

  // --- savaş ---
  function savasAdi(d, nesne) {
    const n = (d.ic.savasSay[nesne] || 0) + 1;
    return (n > 1 ? (SIRA[n] || 'Bilmem Kaçıncı') + ' ' : '') + baslikYap(nesne) + ' Savaşı';
  }
  function savasBaslat(d, c) {
    const n = c.s.nesne;
    d.ic.savasSay[n] = (d.ic.savasSay[n] || 0) + 1;
    d.savaslar.push({ a: c.halkO.id, b: c.halk2O.id, bas: d.yil, ad: c.s.savas, nesne: n, son: d.tick + YIL * tam(d, 2, 13) });
    d.sayac.savas++; d.ic.savasT = d.tick;
    for (const k of canliKoyler(d)) if (k.halk === c.halkO.id || k.halk === c.halk2O.id) if (sans(d, 40)) nufusDegis(d, k, yuzde(k.nufus, -3));
  }

  // --- icatlar ---
  function icatOgren(d, id, halk, kisi, sessiz) {
    d.ic.icat[id] = { y: d.yil, k: kisi, s: sessiz ? 1 : 0 };
    const ilk = !d.ic.kayip[id], ad = ICAT[id].ad;
    delete d.ic.kayip[id];
    if (halk && halk.icatlar.indexOf(ad) < 0) halk.icatlar.push(ad);
    d.sayac.icat++;
    if (ilk) d.ic.gecmis.icat.push([ad, d.yil]);
    if (d.ic.gecmis.icat.length > 90) d.ic.gecmis.icat.shift();
  }
  function icatUnut(d, id) {
    const e = d.ic.icat[id]; if (!e) return;
    d.ic.kayip[id] = { y: e.y, k: e.k, z: d.yil, s: e.s };
    delete d.ic.icat[id];
    for (const h of d.halklar) h.icatlar = h.icatlar.filter((a) => a !== ICAT[id].ad);
  }
  function icatAdaylari(d) {
    const ayrilan = {};
    for (const a of d.ic.anilar) if (a.tip === 'mucit' && a.as === 0 && d.yil - a.yil < 115) ayrilan[a.s.icatId] = 1;
    return ICATLAR.filter((i) => !d.ic.icat[i.id] && !ayrilan[i.id] && i.yil <= d.yil && i.on.every((o) => d.ic.icat[o])
      && !(i.sir && !d.ic.kayip[i.id] && d.gokyuzu < 3));
  }
  function icatYayil(d) {
    for (const h of canliHalklar(d)) {
      if (!sans(d, 22)) continue;
      const eksik = ICATLAR.filter((i) => d.ic.icat[i.id] && h.icatlar.indexOf(i.ad) < 0);
      if (eksik.length) h.icatlar.push(birini(d, eksik).ad);
    }
  }

  // --- anılar ---
  function aniYaz(d, tip, c, al, ek) {
    const s = {};
    for (const a of al || []) s[a] = yuva(c, a);
    const a = { id: d.ic.kimlik++, tip, yil: d.yil, son: d.yil, as: 0, koy: c.koyO ? c.koyO.id : 0, koy2: c.koy2O ? c.koy2O.id : 0,
      x: c.koyO ? c.koyO.x : 40, y: c.koyO ? c.koyO.y : 60, olum: d.yil + tam(d, 26, 52), s: Object.assign(s, ek) };
    const ayni = d.ic.anilar.filter((e) => e.tip === tip);
    if (ayni.length >= 6) d.ic.anilar.splice(d.ic.anilar.indexOf(ayni[0]), 1);
    d.ic.anilar.push(a);
    if (d.ic.anilar.length > 150) d.ic.anilar.shift();
    return a;
  }
  const aniSil = (d, a) => { const i = d.ic.anilar.indexOf(a); if (i >= 0) d.ic.anilar.splice(i, 1); };

  function bayramAdi(d, c) {
    c.s.bayram = baslikYap(c.s.nesne) + ' Bayramı';
    return !d.ic.anilar.some((a) => a.tip === 'bayram' && a.s.bayram === c.s.bayram);
  }

  // --- mevsimler ---
  function havaDegis(d) {
    if (d.ic.havaKilit > d.tick) return;
    if (d.ic.kurak > d.tick) { d.hava = d.mevsim === 3 ? 'acik' : 'kuraklik'; return; }
    const r = zar(d) % 100, m = d.mevsim;
    d.hava = m === 0 ? (r < 58 ? 'acik' : r < 94 ? 'yagmur' : 'firtina') : m === 1 ? (r < 84 ? 'acik' : r < 96 ? 'yagmur' : 'firtina')
      : m === 2 ? (r < 44 ? 'acik' : r < 88 ? 'yagmur' : 'firtina') : (r < 38 ? 'acik' : r < 88 ? 'kar' : 'firtina');
  }

  function yillikIsler(d) {
    nufusYili(d);
    for (const k of canliKoyler(d)) yapiYili(d, k);
    icatYayil(d);
    const b = (id) => biliniyor(d, id), kiyi = canliKoyler(d).filter((k) => k.kiyi).length;
    const gemi = !b('sal') ? 0 : kirp((b('yelken') ? 3 : 1) + Math.floor(d.nufus / 260), 1, b('yelken') ? 12 : 3) * (kiyi ? 1 : 0);
    d.gemiler += d.gemiler < gemi ? 1 : d.gemiler > gemi ? -1 : 0;
    const balon = b('balon') ? kirp(1 + Math.floor(d.nufus / 900), 1, 4) : 0;
    d.balonlar += d.balonlar < balon ? 1 : d.balonlar > balon ? -1 : 0;
    if (d.yil % 6 === 0) {
      const l = canliKoyler(d), k = birini(d, l), y = enYakinKoy(d, k.x, k.y, k.id);
      if (y && uzak2(k.x, k.y, y.x, y.y) < 30 * 30) yolEkle(d, k.id, y.id);
    }
  }

  // ------------------------------------------------------------------
  // 6. Olay yöneticisi, büyük sır, müdahaleler
  // ------------------------------------------------------------------
  const SOGUMA = 40 * YIL + 1;
  const GRUPLAR = {}, GENEL = { 1: [], 2: [], 3: [] };
  for (const k of KALIPLAR) if (k.grup) (GRUPLAR[k.grup] = GRUPLAR[k.grup] || []).push(k); else GENEL[k.onem].push(k);

  function aniUygun(d, k, a) {
    const yas = d.yil - a.son;
    return k.as.indexOf(a.as) >= 0 && (!k.yas || (yas >= k.yas[0] && yas <= k.yas[1])) && (!k.sag || d.yil <= a.olum)
      && (k.olu || d.koyler.some((o) => o.id === a.koy && o.hal !== 'terk'));
  }
  function temelUygun(d, k, endeks) {
    const s = d.ic.sog[k.id];
    if (s && !k.serbest && d.tick - s[0] < (k.grup === 'onder' ? (k.onem === 2 ? 130 : 70) * YIL : k.grup || k.onem === 1 ? SOGUMA : (k.savasci ? 90 : k.onem === 3 ? 300 : 125) * YIL)) return false;
    if (k.yil && (d.yil < k.yil[0] || d.yil > k.yil[1])) return false;
    if (k.gok && (d.gokyuzu < k.gok[0] || d.gokyuzu > k.gok[1])) return false;
    if (k.cag && k.cag.indexOf(d.ic.cag.ad) < 0) return false;
    if (k.icat && !k.icat.every((i) => d.ic.icat[i])) return false;
    if (k.yok && d.ic.icat[k.yok]) return false;
    if (k.savas && !d.savaslar.length) return false;
    if (k.savasci && (d.savaslar.length > 1 || d.tick - d.ic.savasT < 22 * YIL)) return false;
    if (k.ani && endeks && !(endeks[k.ani] || []).some((a) => aniUygun(d, k, a))) return false;
    return true;
  }
  // Uzun süredir anlatılmayan kalıp öne geçer.
  function tazelik(d, k) {
    const s = d.ic.sog[k.id]; if (!s) return k.ag * 1.7;
    const y = (d.tick - s[0]) / YIL;
    return k.ag * (y < 110 ? 0.12 : y < 220 ? 0.45 : 1);
  }
  function aniEndeksi(d) { const e = {}; for (const a of d.ic.anilar) (e[a.tip] = e[a.tip] || []).push(a); return e; }

  // Kalıbın sahnesini kurar: köyler, halklar, anı. Uymazsa null.
  function sahne(d, k, on, endeks) {
    const c = { d, k, s: {}, a: null, koyO: null, koy2O: null, halkO: null, halk2O: null, sebep: undefined, eksik: null };
    if (on) { for (const a in on) if (a !== 's') c[a] = on[a]; }
    if (k.gok || k.gecmis) Object.assign(c.s, d.ic.sir.s);
    if (k.ani && !c.a) {
      const l = (endeks[k.ani] || []).filter((a) => aniUygun(d, k, a));
      if (!l.length) return null;
      c.a = birini(d, l);
    }
    if (c.a) {
      Object.assign(c.s, c.a.s); c.s.yil = c.a.yil; c.s.sonyil = c.a.son;
      const koy = d.koyler.find((o) => o.id === c.a.koy && o.hal !== 'terk');
      c.koyO = c.koyO || koy || (k.olu || k.serbest ? enYakinKoy(d, c.a.x, c.a.y) : null);
      if (!c.koyO) return null;
    }
    if (on && on.s) Object.assign(c.s, on.s);
    if (k.savas) {
      const s = birini(d, d.savaslar); let a = s.a, b = s.b;
      if (sans(d, 50)) { a = s.b; b = s.a; }
      const ka = halkKoyleri(d, a), kb = halkKoyleri(d, b); if (!ka.length || !kb.length) return null;
      c.koyO = birini(d, ka); c.koy2O = birini(d, kb); c.s.savas = s.ad; c.s.yil = s.bas;
    }
    const olur = (o) => (!k.sev || o.seviye >= k.sev) && (!k.kiyi || o.kiyi) && (!k.tatli || o.tatli);
    if (!c.koyO) { const l = canliKoyler(d).filter(olur); if (!l.length) return null; c.koyO = birini(d, l); } else if (!k.grup && !olur(c.koyO)) return null;
    c.halkO = halkBul(d, c.koyO.halk);
    if (k.iki && !c.koy2O) {
      if (k.iki === 'ani' || k.iki === 'ani2') c.koy2O = d.koyler.find((o) => o.id === c.a.koy2 && o.hal !== 'terk') || null;
      else { const l = canliKoyler(d).filter((o) => o !== c.koyO && (k.iki === 2 || o.halk !== c.koyO.halk) && (!k.kiyi2 || o.kiyi)); if (l.length) c.koy2O = birini(d, l); }
      if (!c.koy2O || c.koy2O === c.koyO || (k.iki !== 2 && k.iki !== 'ani2' && c.koy2O.halk === c.koyO.halk)) return null;
    }
    if (c.koy2O) c.halk2O = halkBul(d, c.koy2O.halk);
    if (k.iki && savasta(d, c.koyO.halk, c.koy2O.halk)) return null;
    if (k.savasci) c.s.savas = savasAdi(d, c.s.nesne);
    if (k.hazir && k.hazir(d, c) === false) return null;
    return c;
  }

  function olayYaz(d, k, c, m, yeni) {
    const p = c.xy || c.koyO;
    const o = { id: d.ic.olayNo++, tick: d.tick, yil: d.yil, mevsim: d.mevsim, tur: k.tur, onem: c.onem || k.onem, baslik: m.baslik, metin: m.metin, x: p.x, y: p.y, kalip: k.id };
    if (c.sebep !== undefined && c.sebep < d.yil) o.sebepYil = c.sebep;
    d.olaylar.push(o); yeni.push(o);
    const n = d.ic.adet; n[o.onem]++;
    if (o.onem === 1 && n[1] > 60) { d.olaylar.splice(d.olaylar.findIndex((e) => e.onem === 1), 1); n[1]--; }
    if (o.onem === 2 && n[2] > 400) { d.olaylar.splice(d.olaylar.findIndex((e) => e.onem === 2), 1); n[2]--; }
    return o;
  }

  function isle(d, k, c, m, yeni) {
    const o = olayYaz(d, k, c, m, yeni);
    d.ic.sog[k.id] = [d.tick, m.i];
    if (k.ani && c.a && k.sonra !== 'kal') {
      if (k.sonra === 'sil') aniSil(d, c.a);
      else { c.a.as = typeof k.sonra === 'number' ? k.sonra : c.a.as + 1; c.a.son = d.yil; }
    }
    if (k.yaz) aniYaz(d, k.yaz.tip, c, k.yaz.al, k.yaz.ek);
    if (k.nuf) nufusDegis(d, c.koyO, yuzde(c.koyO.nufus, k.nuf));
    if (k.hal) { c.koyO.hal = k.hal[0]; c.koyO.halBitis = d.tick + k.hal[1]; }
    if (k.yapi) yapiKur(d, c.koyO, k.yapi);
    if (k.savasci) savasBaslat(d, c);
    if (k.etki) k.etki(d, c, o);
    return o;
  }

  function listedenAnlat(d, liste, on, yeni, endeks, deneme) {
    for (let i = 0; i < deneme && liste.length; i++) {
      const k = agirlikliSec(d, liste, (e) => tazelik(d, e)); if (!k) return null;
      const c = sahne(d, k, on, endeks);
      const m = c && metinSec(d, k, c);
      if (m) return isle(d, k, c, m, yeni) && c;
      liste.splice(liste.indexOf(k), 1);
    }
    return null;
  }
  // Belirli bir iş için ayrılmış kalıplardan biri (köy kuruluşu, barış, önder değişimi...).
  function grupAnlat(d, grup, on, yeni, suz) {
    const l = (GRUPLAR[grup] || []).filter((k) => temelUygun(d, k, null) && (!suz || suz(k)));
    return listedenAnlat(d, l, on, yeni, aniEndeksi(d), 12);
  }
  // Serbest olay: geçmişe dayananlar önceliklidir.
  function genelAnlat(d, onem, yeni) {
    const endeks = aniEndeksi(d);
    const l = GENEL[onem].filter((k) => temelUygun(d, k, endeks));
    const bagli = l.filter((k) => k.ani || k.savas || k.gecmis);
    if (onem > 1 && bagli.length && sans(d, 72)) { const c = listedenAnlat(d, bagli, null, yeni, endeks, 10); if (c) return c; }
    return listedenAnlat(d, l, null, yeni, endeks, 12);
  }

  // --- zorunlu işler ---
  function koyKur(d, yeni) {
    const l = canliKoyler(d); if (l.length >= hedefKoy(d) || l.length >= 11) return false;
    const ana = enBuyuk(l); if (ana.nufus < 22) return false;
    const goc = Math.max(8, Math.floor(ana.nufus * tam(d, 18, 32) / 100));
    if (ana.nufus - goc < 8) return false;
    let grup = 'koykur', yer = null, a = null, eskiKoy = null;
    const harabe = d.ic.anilar.filter((e) => e.tip === 'harabe' && d.yil - e.yil > 12 && l.every((k) => uzak2(k.x, k.y, e.x, e.y) >= 64));
    if (harabe.length && sans(d, 45)) { a = birini(d, harabe); yer = { x: a.x, y: a.y }; grup = 'koykur_harabe'; eskiKoy = d.koyler.find((k) => k.hal === 'terk' && k.x === a.x && k.y === a.y); }
    else yer = yeniYer(d, ana);
    if (!yer) return false;
    if (!a && d.koyler.some((k) => k.x === yer.x && k.y === yer.y)) return false;
    const adlar = {};
    const c = grupAnlat(d, grup, { koyO: ana, a, xy: yer, s: { goc: sayiKisa(goc) }, adVer: 1 }, yeni);
    if (!c) return false;
    if (eskiKoy) koySil(d, eskiKoy);
    while (d.koyler.length >= 14) { const t = d.koyler.find((k) => k.hal === 'terk'); if (!t) break; koySil(d, t); }
    ana.nufus -= goc;
    const k = koyEkle(d, c.s.yeniKoy, yer.x, yer.y, ana.halk, goc);
    yolEkle(d, ana.id, k.id);
    d.ic.gecmis.koy.push([k.ad, d.yil, 0]); if (d.ic.gecmis.koy.length > 60) d.ic.gecmis.koy.shift();
    return true;
  }
  URET.yeniKoy = (c) => koyAdiUret(c.d, c.k.adlar);
  URET.yenihalk = (c) => { const v = c.d.halklar.map((h) => h.ad); let a = tazeSec(c.d, 'halk', HALK_ADLARI, 30); for (let i = 0; i < 20 && v.indexOf(a) >= 0; i++) a = tazeSec(c.d, 'halk', HALK_ADLARI, 30); return a; };
  URET.sayi = (c) => sayiYaz(tam(c.d, 9, 37));

  function koyTerk(d, yeni) {
    const l = canliKoyler(d); if (l.length <= 3) return false;
    const fazla = l.length > hedefKoy(d) + (d.ic.cag.ad === 'genc' ? 2 : 1);
    if (!fazla && d.tick < d.ic.terkT) return false;
    const aday = l.filter((k) => d.yil - k.kurulus > 18 && !(savasiVar(d, k.halk) && halkKoyleri(d, k.halk).length < 2) && (canliHalklar(d).length > 2 || halkKoyleri(d, k.halk).length > 1));
    if (!aday.length) return false;
    const k = aday.reduce((a, b) => (b.nufus < a.nufus ? b : a));
    if (k.nufus > 110 && d.ic.cag.ad !== 'cokus' && d.ic.cag.ad !== 'karanlik') return false;
    const hedef = enYakinKoy(d, k.x, k.y, k.id);
    const c = grupAnlat(d, 'terk', { koyO: k, koy2O: hedef, s: { kalan: sayiKisa(k.nufus) } }, yeni);
    if (!c) return false;
    d.ic.terkT = d.tick + YIL * tam(d, 45, 90);
    hedef.nufus += k.nufus; k.nufus = 0;
    k.hal = 'terk'; k.halBitis = 0; k.seviye = 0;
    k.yapilar = k.yapilar.filter((y, i) => y.tur === 'heykel' || i % 3 === 0).slice(0, 9).map((y) => (y.tur === 'heykel' ? y : { tur: 'harabe', x: y.x, y: y.y, yil: d.yil }));
    aniYaz(d, 'harabe', c, [], Object.assign({ eski: k.ad, yazili: biliniyor(d, 'yazi') ? 1 : 0 }, c.harabe));
    const terk = d.koyler.filter((o) => o.hal === 'terk'); if (terk.length > 3) koySil(d, terk[0]);
    const g = d.ic.gecmis.koy.find((e) => e[0] === k.ad && !e[2]); if (g) g[2] = d.yil;
    halkTemizle(d);
    return true;
  }

  function halkBol(d, yeni) {
    const l = canliKoyler(d).filter((k) => halkKoyleri(d, k.halk).length > 1 && !savasiVar(d, k.halk) && k !== enBuyuk(halkKoyleri(d, k.halk)));
    if (!l.length) return false;
    const k = birini(d, l), onder = onderUret(d);
    const c = grupAnlat(d, 'halkbol', { koyO: k, s: { kisi: onder.lakap + ' ' + onder.ad } }, yeni);
    const ana = halkBul(d, k.halk), ad = c ? yuva(c, 'yenihalk') : URET.yenihalk({ d });
    if (!c && canliHalklar(d).length > 1) return false;
    k.halk = halkEkle(d, ad, onder, ana.inanc, ana.icatlar).id;
    return true;
  }
  function halkBirles(d, yeni) {
    const l = canliHalklar(d).filter((h) => !savasiVar(d, h.id)); if (l.length < 2 || canliHalklar(d).length < 3) return false;
    l.sort((a, b) => halkKoyleri(d, a.id).length - halkKoyleri(d, b.id).length || a.id - b.id);
    const kucuk_ = l[0], kk = birini(d, halkKoyleri(d, kucuk_.id));
    const diger = canliKoyler(d).filter((k) => k.halk !== kucuk_.id && !savasiVar(d, k.halk)); if (!diger.length) return false;
    diger.sort((a, b) => uzak2(a.x, a.y, kk.x, kk.y) - uzak2(b.x, b.y, kk.x, kk.y) || a.id - b.id);
    if (!grupAnlat(d, 'halkbir', { koyO: diger[0], koy2O: kk }, yeni)) return false;
    for (const k of halkKoyleri(d, kucuk_.id)) k.halk = diger[0].halk;
    halkTemizle(d);
    return true;
  }

  function savasBitir(d, s, yeni) {
    const ka = halkKoyleri(d, s.a), kb = halkKoyleri(d, s.b), sure = Math.max(1, d.yil - s.bas);
    d.savaslar.splice(d.savaslar.indexOf(s), 1);
    if (!ka.length || !kb.length) return false;
    const on = { koyO: birini(d, ka), koy2O: birini(d, kb), s: { savas: s.ad, sure: sayiKisa(sure), nesne: s.nesne, yil: s.bas } };
    const c = grupAnlat(d, 'baris', on, yeni, (k) => (!k.toprak || kb.length > 1) && (!k.enAzSure || sure >= k.enAzSure));
    if (c) aniYaz(d, 'baris', Object.assign({ s: {} }, on, { s: Object.assign({}, on.s) }), ['savas', 'nesne']);
    d.ic.gecmis.savas.push([s.ad, s.bas, d.yil]); if (d.ic.gecmis.savas.length > 40) d.ic.gecmis.savas.shift();
    return !!c;
  }

  function onderDegis(d, h, yeni) {
    const koyler = halkKoyleri(d, h.id); if (!koyler.length) return;
    const eski = h.onder, sure = Math.max(1, d.yil - eski.bas), yeniO = onderUret(d);
    grupAnlat(d, 'onder', { koyO: enBuyuk(koyler), s: { eski: (eski.lakap ? eski.lakap + ' ' : '') + eski.ad, eskiad: eski.ad, yeni: yeniO.lakap + ' ' + yeniO.ad, sure: sayiKisa(sure) } }, yeni, (k) => !k.enAzSure || sure >= k.enAzSure);
    if (sure > (d.ic.enUzunOnder ? d.ic.enUzunOnder[1] : 0)) d.ic.enUzunOnder = [eski.lakap + ' ' + eski.ad, sure, d.yil];
    h.onder = yeniO; h.onderSon = d.tick + tam(d, 40, 170); d.sayac.onder++;
  }

  function icatAnlat(d, id, yeni, koyO) {
    const i = ICAT[id], kayip = d.ic.kayip[id];
    let c;
    if (kayip && !kayip.s) {
      c = grupAnlat(d, 'yeniden', { s: { icat: i.ad, yil: kayip.y, sonyil: kayip.z, kisi: kayip.k } }, yeni);
      if (!c) { icatOgren(d, id, halkBul(d, enBuyuk(canliKoyler(d)).halk), kayip.k); d.ic.icat[id].y = kayip.y; return false; } // sessizce hatırlandı
      icatOgren(d, id, c.halkO, c.s.yeni || kayip.k);
      return true;
    }
    c = sahne(d, KALIP['icat_' + id], koyO ? { koyO } : null, null) || sahne(d, KALIP['icat_' + id], { koyO: enBuyuk(canliKoyler(d)) }, null);
    const m = c && metinSec(d, KALIP['icat_' + id], c);
    if (!m) return false;
    icatOgren(d, id, c.halkO, yuva(c, 'kisi'));
    isle(d, KALIP['icat_' + id], c, m, yeni);
    d.ic.icatT = d.tick;
    return true;
  }
  // Önkoşullarıyla birlikte sessizce öğrenilmesi gerekenler (büyük sır yılına yetişsin diye).
  function onkosulla(d, id) {
    for (const o of ICAT[id].on) if (!d.ic.icat[o]) { onkosulla(d, o); icatOgren(d, o, birini(d, canliHalklar(d)), kisiUret(d, 0), true); }
  }

  // --- çağlar ---
  function cagDegis(d, yeni) {
    const g = d.ic.cag, ilk = g.tur === 0;
    const gec = (ad, a, b) => { d.ic.cag = { ad, bas: d.yil, bit: d.tick + YIL * tam(d, a, b), tur: g.tur + (ad === 'altin' ? 1 : 0) }; };
    if (g.ad === 'genc' || g.ad === 'yukselis') {
      if (!grupAnlat(d, 'altin', { koyO: enBuyuk(canliKoyler(d)) }, yeni)) return false;
      gec('altin', ilk ? 38 : 60, ilk ? 54 : 130);
    } else if (g.ad === 'altin') {
      if (!grupAnlat(d, 'cokus', { koyO: enBuyuk(canliKoyler(d)) }, yeni)) return false;
      gec('cokus', 13, 22);
      d.ic.cagIzi = [d.yil, d.ic.cag.ad];
      const l = Object.keys(d.ic.icat).filter((i) => !ICAT[i].kalici);
      const kaybedilen = l.filter(() => sans(d, 42));
      d.ic.kayipSira = kaybedilen; // yavaş yavaş unutulur
    } else if (g.ad === 'cokus') gec('karanlik', g.tur === 1 ? 16 : 45, g.tur === 1 ? 30 : 100);
    else {
      if (!grupAnlat(d, 'dogus', { koyO: enBuyuk(canliKoyler(d)) }, yeni)) return false;
      gec('yukselis', 90, 240);
    }
    return true;
  }

  // --- büyük sır ---
  function sirAdim(d, yeni) {
    const s = d.ic.sir, t = d.tick;
    for (const [id, tt] of s.icat) if (tt === t && !d.ic.icat[id]) { onkosulla(d, id); icatAnlat(d, id, yeni); ertele(d, 5); }
    for (let i = d.gokyuzu; i < 5; i++) {
      if (s.t[i] !== t) continue;
      const l = canliKoyler(d), c = grupAnlat(d, 'sir' + (i + 1), { koyO: birini(d, l) }, yeni);
      s.s['y' + (i + 1)] = d.yil;
      if (c) s.s['k' + (i + 1)] = c.s['k' + (i + 1)] || c.s.kisi || kisiUret(d, 0);
      d.gokyuzu = i + 1;
      if (i === 3) for (const [grup, n] of [['yasa_gok', 6], ['sakla_gok', 13], ['baris_gok', 22]]) d.ic.plan.push({ t: t + n + tam(d, 0, 4), grup });
      if (i === 4) { d.kumYazisi = 'GÜNAYDIN'; s.kum = t + YIL * tam(d, 9, 18); }
      ertele(d, 8); d.ic.t3 = Math.max(d.ic.t3, t + tam(d, 32, 52));
    }
    if (d.gokyuzu === 5 && t >= s.kum) {
      const c = grupAnlat(d, 'kum', null, yeni);
      if (c) { d.kumYazisi = c.k.kum || c.s.kum; ertele(d, 5); }
      s.kum = t + YIL * tam(d, 11, 26);
    }
  }
  const ertele = (d, n) => { d.ic.t2 = Math.max(d.ic.t2, d.tick + n); };

  // --- planlı olaylar (kehanet günü, yüz yıllık küp, müdahalelerin sonucu) ---
  function planla(d, grup, a, tick) { d.ic.plan.push({ t: tick, grup, a }); if (d.ic.plan.length > 80) d.ic.plan.shift(); }
  function planCalistir(d, yeni) {
    const simdi = d.ic.plan.filter((p) => p.t <= d.tick); if (!simdi.length) return;
    d.ic.plan = d.ic.plan.filter((p) => p.t > d.tick);
    for (const p of simdi) { if (grupAnlat(d, p.grup, p.a ? { a: p.a } : null, yeni) && p.grup[1] !== '_') ertele(d, 4); }
  }

  // --- müdahaleler ---
  const MUDAHALELER = [
    { tur: 'yagmur', ad: 'Yağmur', aciklama: 'Seçtiğin yere yağmur yağdırır. Kime dua edildiği sonradan tartışılır.' },
    { tur: 'yildirim', ad: 'Yıldırım', aciklama: 'Seçtiğin yere tek bir yıldırım düşürür. Mutlaka birine mesaj sanılır.' },
    { tur: 'bereket', ad: 'Bereket', aciklama: 'Toprağı ve denizi bir süre cömert yapar. Herkes kendi başarısı bilir.' },
    { tur: 'fisilti', ad: 'Fısıltı', aciklama: 'Birinin kulağına belli belirsiz bir şey fısıldarsın. Yanlış anlayacak.' },
    { tur: 'kaya', ad: 'Gök taşı', aciklama: 'Gökten bir taş düşürür. Taş bir gün işe yarar, ama kimin işine belli olmaz.' },
  ];
  function mudahaleEt(d, m, yeni) {
    if (!m || !MUDAHALELER.some((e) => e.tur === m.tur)) return;
    const x = kirp(Math.round(Number(m.x)) || 0, 0, W - 1), y = kirp(Math.round(Number(m.y)) || 0, 0, H - 1);
    const h = hrt(d), i = y * W + x, koy = enYakinKoy(d, x, y), uzakta = uzak2(koy.x, koy.y, x, y) > 100;
    const deniz = h.tur[i] <= T.SIG, xy = { x, y };
    const c = grupAnlat(d, 'm_' + m.tur, { koyO: koy, xy, yakin: !uzakta && !deniz, denizde: deniz }, yeni);
    if (!c) return;
    d.sayac.mudahale++;
    if (m.tur === 'yagmur') { d.hava = 'yagmur'; d.ic.kurak = 0; d.ic.havaKilit = d.tick + 2; if (koy.hal === 'kitlik' || koy.hal === 'yangin') koy.hal = 'normal'; if (!uzakta) nufusDegis(d, koy, yuzde(koy.nufus, 2)); }
    else if (m.tur === 'yildirim') { d.hava = 'firtina'; d.ic.havaKilit = d.tick + 1; if (!uzakta && !deniz) { koy.hal = 'yangin'; koy.halBitis = d.tick + 3; yapiSil(koy, 'ev'); nufusDegis(d, koy, yuzde(koy.nufus, -2)); } }
    else if (m.tur === 'bereket') { d.hava = 'acik'; d.ic.kurak = 0; d.ic.havaKilit = d.tick + 2; koy.hal = 'senlik'; koy.halBitis = d.tick + 4; nufusDegis(d, koy, yuzde(koy.nufus, 6)); }
    else if (m.tur === 'fisilti') { if (c.s.inanc && !uzakta) c.halkO.inanc = c.s.inanc; else koy.sansi = Math.min(30, koy.sansi + 5); }
    else if (m.tur === 'kaya' && !uzakta && !deniz) { nufusDegis(d, koy, yuzde(koy.nufus, -1)); koy.sansi = Math.min(30, koy.sansi + 3); }
    const yer = deniz ? 'açık denize' : uzakta ? ekle(yakinYer(c).ad, 'in', 'ozel') + ' yakınına' : ekle(koy.ad, 'e', 'ozel');
    const a = { id: d.ic.kimlik++, tip: 'mudahale', yil: d.yil, son: d.yil, as: 0, koy: koy.id, koy2: 0, x, y, olum: d.yil + 40,
      s: { kisi: c.s.kisi || kisiUret(d, 0), nere: yer } };
    planla(d, 's_' + m.tur, a, d.tick + tam(d, 3 * YIL + 1, 60 * YIL - 3));
  }

  // --- her tick ---
  function anlat(d, yeni) {
    const ic = d.ic, t = d.tick;
    planCalistir(d, yeni);
    sirAdim(d, yeni);
    if (ic.kayipSira.length && t % 3 === 0) { // çöküşte bilgi azar azar yiter
      const id = ic.kayipSira.shift();
      if (ic.icat[id]) { if (ic.unutT < t && !ic.icat[id].s) { if (grupAnlat(d, 'unut', { s: { icat: ICAT[id].ad, yil: ic.icat[id].y, kisi: ic.icat[id].k } }, yeni)) { ic.unutT = t + 20; ertele(d, 6); } } icatUnut(d, id); }
    }
    for (const h of canliHalklar(d)) if (t >= h.onderSon) { onderDegis(d, h, yeni); break; }
    if (t >= ic.t3 || (t >= ic.cag.bit)) {
      let oldu = false;
      if (t >= ic.cag.bit && d.gokyuzu === 5) oldu = cagDegis(d, yeni);
      if (!oldu && t >= ic.t3) {
        const buyukIcat = icatAdaylari(d).filter((i) => i.onem === 3 && !ic.kayip[i.id]);
        if (buyukIcat.length && (sans(d, 55) || d.yil < 60)) oldu = icatAnlat(d, birini(d, buyukIcat).id, yeni);
        if (!oldu) oldu = !!genelAnlat(d, 3, yeni);
      }
      if (oldu) { ic.t3 = t + tam(d, 46, 72); ertele(d, 6); return; }
      if (t >= ic.t3) ic.t3 = t + 3;
    }
    if (t >= ic.t2) {
      if (ikinciOnem(d, yeni)) ic.t2 = t + tam(d, 7, 12); else ic.t2 = t + 2;
      return;
    }
    if (t >= ic.t1) { genelAnlat(d, 1, yeni); ic.t1 = t + tam(d, 4, 9); }
  }

  function ikinciOnem(d, yeni) {
    const ic = d.ic, t = d.tick, n = canliHalklar(d).length, kn = canliKoyler(d).length;
    const biten = d.savaslar.find((s) => t >= s.son); if (biten) return savasBitir(d, biten, yeni);
    if (n < 2 && halkBol(d, yeni)) return true;
    while (ic.bekle.length) { const b = ic.bekle.shift(), k = koyBul(d, b.koy); if (k && k.hal !== 'terk' && grupAnlat(d, b.grup, { koyO: k }, yeni) && b.grup !== 'buyu2') return true; }
    if (sans(d, 60) && koyTerk(d, yeni)) return true;
    if (sans(d, 70) && koyKur(d, yeni)) return true;
    const istenen = Math.min(5, 2 + Math.floor(kn / 4));
    if (n < istenen && d.yil > 30 && sans(d, 25) && halkBol(d, yeni)) return true;
    if (n > istenen && sans(d, 25) && halkBirles(d, yeni)) return true;
    // İcat: son icattan beri ne kadar çok zaman geçtiyse o kadar olası.
    const aday = icatAdaylari(d).filter((i) => i.onem === 2 || ic.kayip[i.id]);
    if (aday.length && sans(d, kirp((t - ic.icatT) * (ic.cag.ad === 'karanlik' || ic.cag.ad === 'cokus' ? 0.4 : 2), d.yil < 60 ? 38 : 6, 66))) {
      const i = agirlikliSec(d, aday, (e) => 1 + Math.min(4, (d.yil - e.yil) / 25)); ic.icatT = t;
      if (icatAnlat(d, i.id, yeni)) return true;
    }
    return !!genelAnlat(d, 2, yeni);
  }

  function yarat(tohum) {
    const d = { tohum, tick: 0, yil: 0, mevsim: 0, nufus: 0, koyler: [], halklar: [], yollar: [], savaslar: [], hava: 'acik', gemiler: 0, balonlar: 0,
      gokyuzu: 0, kumYazisi: null, olaylar: [], sayac: { dogan: 0, olen: 0, savas: 0, icat: 0, onder: 0, mudahale: 0 },
      ic: { r: tohumKar(tohum, 303), kimlik: 1, olayNo: 1, adet: { 1: 0, 2: 0, 3: 0 }, son: { koy: [] }, sog: {}, anilar: [], plan: [], bekle: [], icat: {}, kayip: {}, kayipSira: [],
        savasSay: {}, gecmis: { savas: [], koy: [], icat: [] }, t1: 3, t2: 6, t3: 60, icatT: 0, unutT: 0, savasT: -99, terkT: 0, kurak: 0, havaKilit: 0, cagIzi: null, enUzunOnder: null, cag: null, sir: null } };
    const ic = d.ic, h = hrt(d);
    const yt = (a, b) => tam(d, a, b) * YIL + tam(d, 0, 3);
    const t = [yt(90, 118), yt(150, 178), yt(203, 228), yt(236, 253), yt(266, 283)];
    ic.sir = { t, s: {}, kum: 0, icat: [['yazi', yt(68, 86)], ['cam', t[1] - tam(d, 20, 60)], ['mercek', t[2] - tam(d, 26, 50)], ['teleskop', t[2] - tam(d, 4, 9)]] };
    ic.cag = { ad: 'genc', bas: 0, bit: t[4] + YIL * tam(d, 5, 20), tur: 0 };
    ic.terkT = YIL * tam(d, 65, 105);
    // Kumsala en yakın iki uygun yer.
    const ox = h.kumsal.x + h.kumsal.w / 2, oy = h.kumsal.y;
    const sirali = h.adaylar.slice().sort((a, b) => uzak2(a.x, a.y, ox, oy) - uzak2(b.x, b.y, ox, oy) || a.x - b.x);
    const y1 = sirali[tam(d, 0, 30)], y2 = sirali.find((a) => uzak2(a.x, a.y, y1.x, y1.y) >= 121);
    const aile = tam(d, 3, 4), n1 = tam(d, 14, 16), n2 = tam(d, 11, 13);
    const inanclar = [birini(d, INANCLAR).ad]; inanclar.push(birini(d, INANCLAR.filter((i) => i.ad !== inanclar[0])).ad);
    const halkAd = () => URET.yenihalk({ d });
    const h1 = halkEkle(d, halkAd(), onderUret(d), inanclar[0], []), h2 = halkEkle(d, halkAd(), onderUret(d), inanclar[1], []);
    const k1 = koyEkle(d, koyAdiUret(d), y1.x, y1.y, h1.id, n1), k2 = koyEkle(d, koyAdiUret(d), y2.x, y2.y, h2.id, n2);
    d.nufus = n1 + n2;
    ic.gecmis.koy.push([k1.ad, 0, 0], [k2.ad, 0, 0]);
    yolEkle(d, k1.id, k2.id);
    const kum = { x: Math.floor(ox), y: oy + 3 };
    grupAnlat(d, 'baslangic', { koyO: k1, xy: kum, s: { aile: sayiYaz(aile) } }, [], (k) => k.id === 'ilk_ayak');
    const nesne = birini(d, ['tuz', 'kapı', 'keçi', 'ayak izi']);
    const c = grupAnlat(d, 'baslangic', { koyO: k1, koy2O: k2, s: { nesne } }, [], (k) => k.id === 'ilk_aksam');
    aniYaz(d, 'kin', c, ['nesne', 'kisi', 'kisi2']);
    return d;
  }

  function adim(d, mudahaleler) {
    d.tick++; d.yil = d.tick >> 2; d.mevsim = d.tick & 3;
    const yeni = [];
    havaDegis(d);
    for (const k of d.koyler) if (k.hal !== 'terk' && k.hal !== 'normal' && d.tick >= k.halBitis) k.hal = 'normal';
    if (d.mevsim === 1) yillikIsler(d);
    for (const m of mudahaleler || []) mudahaleEt(d, m, yeni);
    anlat(d, yeni);
    return yeni;
  }

  // ------------------------------------------------------------------
  // 7. Özet ve dışa açılan yüz
  // ------------------------------------------------------------------
  const SEVILEN = ['dava_sonuc', 'mezar_ziyaret', 'heykel_kanit', 'har_corba', 'har_yazi', 'sarki_kita', 'ask_cevap', 'elci_var', 'canavar_kutuk', 'kopru_yeni', 'yemek_tarif', 'balon_don', 'harita_gol', 'kup_ac'];
  function ozet(d, bas, son) {
    const y0 = Math.max(0, bas) >> 2, y1 = Math.max(bas, son) >> 2, fark = y1 - y0;
    const araligi = (y) => y > y0 && y <= y1;
    const ol = d.olaylar.filter((o) => o.tick > bas && o.tick <= son);
    const g = d.ic.gecmis, cumleler = [];
    const l = canliKoyler(d), buyukKoy = enBuyuk(l);
    const savas = g.savas.filter((s) => araligi(s[2])), kurulan = g.koy.filter((k) => araligi(k[1])), terk = g.koy.filter((k) => k[2] && araligi(k[2])), icat = g.icat.filter((i) => araligi(i[1]));
    const s = d.ic.sir.s, tarih = (o) => o.yil + ' yılı: ' + o.metin;
    const baslik = fark < 1 ? 'Göz açıp kapayana kadar' : ilkBuyuk(sayiKisa(fark)) + ' yıl uyumuşsun';

    if (fark < 1) cumleler.push('Ada yerinde duruyor, keçiler de öyle.');
    else {
      const p = [];
      if (kurulan.length) p.push(sayiKisa(kurulan.length) + ' köy kuruldu');
      if (terk.length) p.push(sayiKisa(terk.length) + ' köy terk edildi');
      if (icat.length) p.push(sayiKisa(icat.length) + ' icat yapıldı');
      if (savas.length) p.push(sayiKisa(savas.length) + ' savaş bitti');
      cumleler.push('Sen uyurken adada ' + sayiKisa(fark) + ' yıl geçti' + (p.length ? ': ' + p.join(', ') + '.' : ' ve kimse acele etmedi.'));
    }
    const simdi = d.tick === son && d.kumYazisi ? '; şu an kumda ' + d.kumYazisi + ' yazıyor' : '';
    // En unutulmazlar: önce büyük sır, sonra çağ açanlar, sonra tuhaflar.
    if (s.y3 !== undefined && araligi(s.y3)) cumleler.push('Bir de şu var: ' + yilEk(s.y3, 'de') + ' teleskopla göğe baktılar ve seni gördüler.' + (s.y5 !== undefined && araligi(s.y5) ? ' ' + yilEk(s.y5, 'den') + ' beri sana kumsaldan yazıyorlar' + simdi + '.' : ''));
    else if (s.y5 !== undefined && araligi(s.y5)) cumleler.push('Bir de şu var: ' + yilEk(s.y5, 'den') + ' beri sana kumsaldan yazıyorlar' + simdi + '.');
    if (savas.length) {
      const u = savas.reduce((a, b) => (b[2] - b[1] > a[2] - a[1] ? b : a));
      if (savas.length > 1) cumleler.push('Savaşların en uzunu ' + (u[2] - u[1] > 0 ? sayiKisa(u[2] - u[1]) + ' yıl süren ' : 'yılını doldurmayan ') + ekle(u[0], 'ydi', 'ozel') + '; sebebi adında yazıyor.');
    }
    const sirDisi = ol.filter((o) => o.tur !== 'sir' && o.kalip.indexOf('icat_') !== 0);
    const buyukler = sirDisi.filter((o) => o.onem === 3 && ['cokus', 'dogus', 'altin'].indexOf((KALIP[o.kalip] || {}).grup) >= 0);
    const tuhaf = sirDisi.filter((o) => o.onem === 2 && o.sebepYil !== undefined && ['tuhaf', 'kesif', 'ask', 'senlik'].indexOf(o.tur) >= 0);
    if (buyukler.length) cumleler.push(tarih(buyukler[buyukler.length - 1]));
    if (tuhaf.length) { // önce en sevilen hikâyelerden biri
      const iyi = tuhaf.filter((o) => SEVILEN.indexOf(o.kalip) >= 0), l2 = iyi.length ? iyi : tuhaf;
      cumleler.push(tarih(l2[(son * 7 + d.nufus) % l2.length]));
    }
    if (cumleler.length < 5 && terk.length) { const e = terk[terk.length - 1]; cumleler.push(ekle(e[0], 'i', 'ozel') + ' arama: ' + yilEk(e[2], 'den') + ' beri harabe, keçiler memnun.'); }
    if (cumleler.length < 3) { const o = sirDisi[sirDisi.length - 1]; if (o) cumleler.push(tarih(o)); }
    if (cumleler.length < 3) cumleler.push('En kalabalık yer hâlâ ' + buyukKoy.ad + ', kendileri de sık sık söylüyor.');
    if (cumleler.length < 3) cumleler.push('Bunun dışında hava konuşuldu.');
    if (cumleler.length > 5) cumleler.length = 5;

    const enler = [{ ad: 'En kalabalık yer', deger: buyukKoy.ad + ', ' + binlik(buyukKoy.nufus) + ' kişi' }];
    if (savas.length) { const u = savas.reduce((a, b) => (b[2] - b[1] > a[2] - a[1] ? b : a)); enler.push({ ad: 'En uzun savaş', deger: u[0] + ', ' + sayiKisa(Math.max(1, u[2] - u[1])) + ' yıl' }); }
    const u = d.ic.enUzunOnder; if (u && araligi(u[2])) enler.push({ ad: 'Koltuktan kalkmayan', deger: u[0] + ', ' + sayiKisa(u[1]) + ' yıl' });
    const eskiKoy = l.reduce((a, b) => (b.kurulus < a.kurulus ? b : a)); enler.push({ ad: 'En yaşlı köy', deger: eskiKoy.ad + ', ' + sayiKisa(d.yil - eskiKoy.kurulus) + ' yaşında' });
    if (icat.length) enler.push({ ad: 'Son icat', deger: ilkBuyuk(icat[icat.length - 1][0]) + ', ' + icat[icat.length - 1][1] });
    return { baslik, cumleler, enler };
  }

  const Motor = {
    harita(tohum) { const h = harita(tohum); return { W, H, tur: h.tur.slice(), yuk: h.yuk.slice(), yerler: h.yerler.map((y) => Object.assign({}, y)), kumsal: Object.assign({}, h.kumsal) }; },
    yarat, adim, ozet, MUDAHALELER,
    // Geliştirme için: dizi verilirse sığmayan metinler buraya yazılır. Dünyayı etkilemez.
    gunluk: null,
    kalipSayisi: KALIPLAR.length,
  };
  globalThis.Motor = Motor;
})();
