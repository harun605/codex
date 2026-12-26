/*
 * goruntu.js : Uyurken yaşayan ada, çizim katmanı.
 *
 * globalThis.Goruntu = { kur(canvas, harita, tohum) -> g, RENKLER }
 *
 * Kural bilmez; yalnızca `harita` ve `dunya` okur, hiçbirini değiştirmez.
 * Çizim WebGL ile yapılır (WebGL yoksa sade bir 2D yedeği devreye girer):
 *   arazi   : yükseklik ızgarası, hafif eğik bakış, güneş/ay/pencere ışığı piksel piksel
 *   deniz   : derinlik, köpük, ay ışıltısı, köy ışıklarının sudaki yansıması
 *   nesneler: elle çizilmiş resim sayfasından (renk + yüzey yönü) dikilen kâğıt figürler
 *   canlılar: kendi tohumlu rastgeleliğiyle dolaşan insan, hayvan, tekne, kuş
 */
(function () {
'use strict';

// ------------------------------------------------------------------ yardımcılar
const TAU = Math.PI * 2;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
const kar = (a, b, t) => a + (b - a) * t;
const yum = (a, b, v) => { const t = kis((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const kesir = (v) => v - Math.floor(v);

function rasgele(tohum) {
  let t = tohum >>> 0;
  return function () {
    t = (t + 0x6D2B79F5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
// konumdan 0..1 değer: aynı yere hep aynı sonuç
function karma(a, b, c) {
  let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x7F4A7C15, 0xC2B2AE35) ^ Math.imul((c | 0) + 0x165667B1, 0x27D4EB2F);
  h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
function metinTohum(s) {
  s = String(s); let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
// yumuşak değer gürültüsü
function gurultu(tohum) {
  const kaf = (x, y) => karma(x, y, tohum);
  return function (x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = kaf(ix, iy), b = kaf(ix + 1, iy), c = kaf(ix, iy + 1), d = kaf(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const onalti = (r) => [parseInt(r.slice(1, 3), 16) / 255, parseInt(r.slice(3, 5), 16) / 255, parseInt(r.slice(5, 7), 16) / 255];
const rgb = (d, a) => 'rgba(' + Math.round(kis(d[0], 0, 1) * 255) + ',' + Math.round(kis(d[1], 0, 1) * 255) + ',' + Math.round(kis(d[2], 0, 1) * 255) + ',' + (a == null ? 1 : a) + ')';
const ton = (r, k) => { const c = typeof r === 'string' ? onalti(r) : r; return rgb([c[0] * k, c[1] * k, c[2] * k]); };
const karis = (a, b, t) => [kar(a[0], b[0], t), kar(a[1], b[1], t), kar(a[2], b[2], t)];

// halk renkleri (renk 0..5): bayraklar, giysiler, çatı tonları
const RENKLER = ['#b8432f', '#33618f', '#d9a02c', '#2f8069', '#8a3f5c', '#ddd3bd'];
const CATI = ['#b65a3c', '#526f86', '#c79a45', '#5c8069', '#8c4a52', '#8b857b'];

const DENIZ = 0, SIG = 1, KUM = 2, CAYIR = 3, ORMAN = 4, TEPE = 5, DAG = 6, SU = 7;

// ------------------------------------------------------------------ arazi hazırlığı
// Kare ızgarayı doğal kıyılara çevirir: B-spline yumuşatma + alan bükme + uzaklık alanı.
const R = 6; // kare başına doku noktası

function araziHazirla(h, tohum) {
  const W = (h && h.W) | 0 || 80, H = (h && h.H) | 0 || 112;
  const GW = W * R, GH = H * R, N = GW * GH;
  const tur = (h && h.tur) || new Uint8Array(W * H), yuk = (h && h.yuk) || new Float32Array(W * H);
  const K = 7, F = new Float32Array(W * H * K);
  for (let i = 0; i < W * H; i++) {
    const kx = i % W, ky = (i / W) | 0, t = kx < 2 || ky < 2 || kx > W - 3 || ky > H - 3 ? DENIZ : tur[i], o = i * K;
    F[o] = t >= KUM ? 1 : 0;
    F[o + 1] = t === KUM ? 1 : 0;
    F[o + 2] = t === ORMAN ? 1 : 0;
    F[o + 3] = t === DAG ? 1 : t === TEPE ? 0.5 : 0;
    F[o + 4] = t === SU ? 1 : 0;
    F[o + 5] = isFinite(yuk[i]) ? yuk[i] : 0.3;
    F[o + 6] = t === DENIZ ? 1 : 0;
  }
  const A = []; for (let k = 0; k < K; k++) A.push(new Float32Array(N));
  const n1 = gurultu(tohum + 11), n2 = gurultu(tohum + 12);
  const w = new Float32Array(8);
  const spline = (f, o) => {
    const f2 = f * f, f3 = f2 * f;
    w[o] = (1 - 3 * f + 3 * f2 - f3) / 6; w[o + 1] = (4 - 6 * f2 + 3 * f3) / 6;
    w[o + 2] = (1 + 3 * f + 3 * f2 - 3 * f3) / 6; w[o + 3] = f3 / 6;
  };
  for (let j = 0, p = 0; j < GH; j++) for (let i = 0; i < GW; i++, p++) {
    const x = (i + 0.5) / R, y = (j + 0.5) / R;
    const u = x + (n1(x * 0.42, y * 0.42) - 0.5) * 1.15 + (n1(x * 1.3 + 40, y * 1.3) - 0.5) * 0.42 - 0.5;
    const v = y + (n2(x * 0.42, y * 0.42) - 0.5) * 1.15 + (n2(x * 1.3 + 40, y * 1.3) - 0.5) * 0.42 - 0.5;
    const iu = Math.floor(u), iv = Math.floor(v);
    spline(u - iu, 0); spline(v - iv, 4);
    let a0 = 0, a1 = 0, a2 = 0, a3 = 0, a4 = 0, a5 = 0, a6 = 0;
    for (let b = 0; b < 4; b++) {
      const sy = kis(iv - 1 + b, 0, H - 1) * W, wy = w[4 + b];
      for (let a = 0; a < 4; a++) {
        const q = (sy + kis(iu - 1 + a, 0, W - 1)) * K, ww = wy * w[a];
        a0 += ww * F[q]; a1 += ww * F[q + 1]; a2 += ww * F[q + 2]; a3 += ww * F[q + 3];
        a4 += ww * F[q + 4]; a5 += ww * F[q + 5]; a6 += ww * F[q + 6];
      }
    }
    A[0][p] = a0; A[1][p] = a1; A[2][p] = a2; A[3][p] = a3; A[4][p] = a4; A[5][p] = a5; A[6][p] = a6;
  }
  const kara = isaretliUzaklik(A[0], 0.5, GW, GH, true);
  const tatli = isaretliUzaklik(A[4], 0.36, GW, GH, false);

  // yükselti (kare biriminde): dağlar görünür biçimde kalkar, kumsal düz kalır
  let enYuk = 0.5; for (let i = 0; i < W * H; i++) if (yuk[i] > enYuk) enYuk = yuk[i];
  const E = new Float32Array(N), E0 = new Float32Array(N);
  const n3 = gurultu(tohum + 13), n4 = gurultu(tohum + 14), dg = dagBicimi(tur, W, H, GW, GH, n3), doruk = new Float32Array(N);
  for (let j = 0, p = 0; j < GH; j++) for (let i = 0; i < GW; i++, p++) {
    const d = kara[p]; if (d <= -0.2) continue;
    const x = (i + 0.5) / R, y = (j + 0.5) / R;
    let e = Math.pow(Math.max(0, (A[5][p] - 0.35) / (enYuk - 0.35)), 1.2) * 2.3;
    const kaya = A[3][p], kum = yum(0.25, 0.75, A[1][p]);
    e += (n4(x * 0.3, y * 0.3) - 0.35) * 0.55 * (1 - kum) + (n4(x * 0.9 + 5, y * 0.9) - 0.5) * 0.22 * (1 - kum);
    e = Math.max(0, e) * yum(0, 2.2, d) * (1 - kum * 0.85);
    e += (1 - kum) * (0.40 + kaya * 0.9 * yum(3, 0.5, d)) * yum(-0.02, 0.42, d);       // yar
    if (dg.yuk[p] > 0) { e += dg.yuk[p] * yum(0.2, 3, d); doruk[p] = dg.oran[p]; }
    e += kum * 0.10 * yum(0, 1.6, d);
    e -= 0.24 * yum(-0.35, 0.35, tatli[p]) * yum(0.2, 1.2, d);        // yatak
    E0[p] = Math.max(0, e);
  }
  // hafif yumuşatma: basamak kalmasın
  bulanik(E0, E, GW, GH, 1);

  // çevre karartması, ufuk açıları (uzun gölgeler), yüzey yönü
  const genis = new Float32Array(N); bulanik(E, genis, GW, GH, 7);
  const T1 = new Uint8Array(N * 4), T2 = new Uint8Array(N * 4), T3 = new Uint8Array(N * 4);
  const adim = [1, 2, 3, 5, 7, 10, 14, 19, 26, 35, 47, 62];
  const b8 = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
  for (let j = 0, p = 0; j < GH; j++) for (let i = 0; i < GW; i++, p++) {
    const o = p * 4, d = kara[p];
    T1[o] = b8(d / 3 + 0.5); T1[o + 1] = b8(d / 24 + 0.5); T1[o + 2] = b8(tatli[p] / 3 + 0.5); T1[o + 3] = b8(A[1][p]);
    let nx = 0, ny = 0, ud = 0, ub = 0, ao = 1;
    if (d > -0.6) {
      const sol = i ? p - 1 : p, sag = i < GW - 1 ? p + 1 : p, ust = j ? p - GW : p, alt = j < GH - 1 ? p + GW : p;
      const gx = (E[sag] - E[sol]) * R * 0.5 * 1.25, gy = (E[alt] - E[ust]) * R * 0.5 * 1.25;
      const l = 1 / Math.sqrt(1 + gx * gx + gy * gy); nx = -gx * l; ny = -gy * l;
      const e = E[p];
      for (let k = 0; k < adim.length; k++) {
        const q = adim[k], m = R / q;
        if (i + q < GW) { const t = (E[p + q] - e) * m; if (t > ud) ud = t; }
        if (i - q >= 0) { const t = (E[p - q] - e) * m; if (t > ub) ub = t; }
      }
      ao = kis(1 - (genis[p] - e) * 0.85, 0.35, 1);
    }
    T2[o] = b8(nx * 0.5 + 0.5); T2[o + 1] = b8(ny * 0.5 + 0.5); T2[o + 2] = b8(ud / 1.6); T2[o + 3] = b8(ub / 1.6);
    T3[o] = b8(A[2][p]); T3[o + 1] = b8(A[3][p]); T3[o + 2] = b8(doruk[p]); T3[o + 3] = b8(ao);
  }

  const ornek = (D) => (x, y) => {
    const u = kis(x * R - 0.5, 0, GW - 1.001), v = kis(y * R - 0.5, 0, GH - 1.001);
    const i = u | 0, j = v | 0, fx = u - i, fy = v - j, q = j * GW + i;
    return (D[q] * (1 - fx) + D[q + 1] * fx) * (1 - fy) + (D[q + GW] * (1 - fx) + D[q + GW + 1] * fx) * fy;
  };
  const kiyi = ornek(kara), ykS = ornek(E), tatliS = ornek(tatli);

  // adanın sınır kutusu
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tur[y * W + x] >= KUM) {
    if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1; if (y < y0) y0 = y; if (y + 1 > y1) y1 = y + 1;
  }
  if (x1 <= x0) { x0 = 0; x1 = W; y0 = 0; y1 = H; }
  // ana ada: en büyük kara parçası (yakınlık 1 buna göre sığdırılır)
  const gor = new Uint8Array(W * H); let ana = { n: 0, x0, y0, x1, y1 };
  for (let i = 0; i < W * H; i++) if (tur[i] >= KUM && !gor[i]) { const q = [i], k = { n: 0, x0: W, y0: H, x1: 0, y1: 0 }; gor[i] = 1; while (q.length) { const a = q.pop(), x = a % W, y = (a / W) | 0; k.n++; k.x0 = Math.min(k.x0, x); k.x1 = Math.max(k.x1, x + 1); k.y0 = Math.min(k.y0, y); k.y1 = Math.max(k.y1, y + 1); for (const b of [x ? a - 1 : -1, x < W - 1 ? a + 1 : -1, a - W, a + W]) if (b >= 0 && b < W * H && tur[b] >= KUM && !gor[b]) { gor[b] = 1; q.push(b); } } if (k.n > ana.n) ana = k; }
  const turu = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= W || y >= H ? DENIZ : tur[y * W + x]; };
  return { W, H, GW, GH, tur, T1, T2, T3, kiyi, yukselti: ykS, tatli: tatliS, turu, kutu: { x0, y0, x1, y1 }, ana, kumsal: kumsalBul(tur, W, H), yerler: (h && h.yerler) || [] };
}

// Tepe ve dağ karelerinden sivrilen dağlar: kenardan uzaklık yüksekliği verir,
// doruğun çevresindeki açıya bağlı gürültü sırtları ve yarıkları açar.
function dagBicimi(tur, W, H, GW, GH, n) {
  const N = GW * GH, yuk = new Float32Array(N), oran = new Float32Array(N), bol = new Int32Array(W * H).fill(-1), L = [];
  for (let i = 0; i < W * H; i++) if (tur[i] === DAG && bol[i] < 0) {
    const q = [i]; bol[i] = L.length; const k = { n: 0, d: 0, x: 0, y: 0, dag: 0 };
    while (q.length) { const a = q.pop(), x = a % W; k.n++; if (tur[a] === DAG) k.dag++; for (const b of [x ? a - 1 : -1, x < W - 1 ? a + 1 : -1, a - W, a + W]) if (b >= 0 && b < W * H && bol[b] < 0 && (tur[b] === DAG || tur[b] === TEPE)) { bol[b] = L.length; q.push(b); } }
    L.push(k);
  }
  if (!L.length) return { yuk, oran };
  // uzaklık yarı çözünürlükte
  const w = W * 2, h = H * 2, D2 = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const b = bol[(j >> 1) * W + (i >> 1)]; D2[j * w + i] = b >= 0 ? 1e9 : 0; }
  edt(D2, w, h); for (let p = 0; p < D2.length; p++) D2[p] = Math.sqrt(D2[p]) / 2; const Y = new Float32Array(w * h); bulanik(D2, Y, w, h, 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const b = bol[(j >> 1) * W + (i >> 1)]; if (b >= 0 && Y[j * w + i] > L[b].d && tur[(j >> 1) * W + (i >> 1)] === DAG) { const k = L[b]; k.d = Y[j * w + i]; k.x = (i + 0.5) / 2; k.y = (j + 0.5) / 2; } }
  for (let j = 0, p = 0; j < GH; j++) for (let i = 0; i < GW; i++, p++) {
    const x = (i + 0.5) / R, y = (j + 0.5) / R, b = bol[Math.floor(y) * W + Math.floor(x)]; let en = b >= 0 ? L[b] : null;
    if (!en) { let d0 = 1e9; for (const k of L) { const q = Math.hypot(x - k.x, y - k.y) - k.d; if (q < d0) { d0 = q; en = k; } } if (d0 > 6) continue; }
    const u = kis(x * 2 - 0.5 + (n(x * 0.5, y * 0.5) - 0.5) * 3, 0, w - 1.01), v = kis(y * 2 - 0.5 + (n(x * 0.5 + 30, y * 0.5) - 0.5) * 3, 0, h - 1.01), iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv, q = iv * w + iu;
    const dt = (Y[q] * (1 - fu) + Y[q + 1] * fu) * (1 - fv) + (Y[q + w] * (1 - fu) + Y[q + w + 1] * fu) * fv; if (dt < 0.02) continue;
    const t = kis(dt / Math.max(1, en.d), 0, 1), r = Math.hypot(x - en.x, y - en.y) + 0.001, c = (x - en.x) / r, s = (y - en.y) / r, boy = Math.min(6.4, 0.62 * en.d);
    const a1 = 1 - Math.abs(n(c * 2.3 + 50, s * 2.3 + r * 0.10) * 2 - 1), a2 = 1 - Math.abs(n(c * 5.2 + 80, s * 5.2 + r * 0.26) * 2 - 1), a3 = n(x * 1.5, y * 1.5) - 0.5;
    const govde = Math.pow(t, 1.35), orta = Math.sin(Math.min(1, t * 1.08) * Math.PI * 0.86 + 0.02);
    yuk[p] = Math.max(0, boy * govde + boy * orta * ((a1 - 0.62) * 0.46 + (a2 - 0.6) * 0.20) * yum(0, 0.35, t) + a3 * 0.22 * t);
    oran[p] = kis(yuk[p] / boy, 0, 1) * (en.d > 6.5 ? 1 : 0.9);
  }
  return { yuk, oran };
}

// kutu bulanıklığı (yarıçap r), iki geçiş
function bulanik(G, C, w, h, r) {
  const T = new Float32Array(G.length), b = 1 / (2 * r + 1);
  for (let j = 0; j < h; j++) {
    const o = j * w; let s = 0;
    for (let i = -r; i <= r; i++) s += G[o + kis(i, 0, w - 1)];
    for (let i = 0; i < w; i++) { T[o + i] = s * b; s += G[o + Math.min(w - 1, i + r + 1)] - G[o + Math.max(0, i - r)]; }
  }
  for (let i = 0; i < w; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += T[kis(j, 0, h - 1) * w + i];
    for (let j = 0; j < h; j++) { C[j * w + i] = s * b; s += T[Math.min(h - 1, j + r + 1) * w + i] - T[Math.max(0, j - r) * w + i]; }
  }
}

// f=esik eğrisine işaretli uzaklık (kare). Yakında türevle pürüzsüz, uzakta tam EDT.
function isaretliUzaklik(f, esik, w, h, uzak) {
  const N = w * h, S = new Float32Array(N);
  let ic = null, dis = null;
  if (uzak) {
    ic = new Float32Array(N); dis = new Float32Array(N);
    for (let p = 0; p < N; p++) { if (f[p] > esik) { ic[p] = 1e9; } else { dis[p] = 1e9; } }
    edt(ic, w, h); edt(dis, w, h);
  }
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    const gx = (f[i < w - 1 ? p + 1 : p] - f[i ? p - 1 : p]) * R * 0.5, gy = (f[j < h - 1 ? p + w : p] - f[j ? p - w : p]) * R * 0.5;
    const yakin = kis((f[p] - esik) / Math.max(0.16, Math.sqrt(gx * gx + gy * gy)), -1.5, 1.5);
    if (!uzak) { S[p] = yakin; continue; }
    const t = f[p] > esik ? (Math.sqrt(ic[p]) - 0.5) / R : -(Math.sqrt(dis[p]) - 0.5) / R;
    S[p] = kar(yakin, t, yum(0.35, 0.9, Math.abs(t)));
  }
  return S;
}
function edt(D, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const gec = (o, s, m) => {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 0; q < m; q++) f[q] = D[o + q * s];
    for (let q = 1; q < m; q++) {
      let c;
      do { const r = v[k]; c = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (c <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = c; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const r = v[k]; D[o + q * s] = (q - r) * (q - r) + f[r]; }
  };
  for (let i = 0; i < w; i++) gec(i, w, h);
  for (let j = 0; j < h; j++) gec(j * w, 1, w);
}

// güneydeki en geniş kum dikdörtgeni (kum yazısı için)
function kumsalBul(tur, W, H) {
  const yk = new Int32Array(W); let en = null, puan = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    yk[x] = tur[y * W + x] === KUM ? yk[x] + 1 : 0;
    if (y < H * 0.5) continue;
    let m = yk[x];
    for (let a = x; a >= 0 && yk[a] > 0; a--) {
      if (yk[a] < m) m = yk[a];
      const g = x - a + 1, p = Math.min(g / 5.2, m) * (1 + 0.004 * g * Math.min(m, 7)) * (0.7 + 0.3 * y / H);
      if (g >= 6 && p > puan) { puan = p; en = { x: a, y: y - m + 1, w: g, h: m }; }
    }
  }
  return en;
}

// tekrarlanan gürültü dokusu: R geniş, G ince, B hücreli (su ağı), A çok yumuşak
function gurultuDokusu(tohum) {
  const n = 256, D = new Uint8Array(n * n * 4), rnd = rasgele(tohum + 77);
  const kat = (per, ofs) => {
    const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = rnd();
    return (x, y) => {
      const u = x / n * per, v = y / n * per, i = Math.floor(u), j = Math.floor(v);
      let fx = u - i, fy = v - j; fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const a = g[(j % per) * per + i % per], b = g[(j % per) * per + (i + 1) % per], c = g[((j + 1) % per) * per + i % per], d = g[((j + 1) % per) * per + (i + 1) % per];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  };
  const g1 = [kat(8), kat(16), kat(32), kat(64)], g2 = [kat(24), kat(48), kat(96), kat(128)], g3 = [kat(5), kat(11)];
  const hc = 14, nk = []; for (let i = 0; i < hc * hc; i++) nk.push([rnd(), rnd()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4;
    const a = g1[0](x, y) * 0.5 + g1[1](x, y) * 0.27 + g1[2](x, y) * 0.15 + g1[3](x, y) * 0.08;
    const b = g2[0](x, y) * 0.42 + g2[1](x, y) * 0.3 + g2[2](x, y) * 0.18 + g2[3](x, y) * 0.1;
    const cx = x / n * hc, cy = y / n * hc, ix = Math.floor(cx), iy = Math.floor(cy);
    let f1 = 9, f2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = nk[((iy + j + hc) % hc) * hc + (ix + i + hc) % hc], dx = ix + i + k[0] - cx, dy = iy + j + k[1] - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    D[o] = kis((a - 0.5) * 1.7 + 0.5, 0, 1) * 255; D[o + 1] = kis((b - 0.5) * 1.8 + 0.5, 0, 1) * 255;
    D[o + 2] = kis((f2 - f1) * 1.3, 0, 1) * 255; D[o + 3] = kis((g3[0](x, y) * 0.68 + g3[1](x, y) * 0.32 - 0.5) * 1.55 + 0.5, 0, 1) * 255;
  }
  return { n, D };
}

// ------------------------------------------------------------------ resim sayfası
// Her resim iki kez çizilir: A = renk, B = yüzey yönü (kırmızı: sağ-sol, yeşil: yukarı) + mavi maske
// (binada pencere ışığı, ağaçta yaprak, tarlada ekin). Işık bu ikisinden gölgelendiricide hesaplanır.
const SAYFA = 2048, KP = 64;           // kare başına nokta
const AGAC_G = 104, AGAC_Y = 124;      // yapraklı ağaç hücresi (sağında çıplak hali)

const yonRenk = (nx, up, em) => 'rgb(' + Math.round((nx * 0.5 + 0.5) * 255) + ',' + Math.round(kis(up, 0, 1) * 255) + ',' + Math.round((em || 0) * 255) + ')';

function kureDamgasi(em) {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d'), d = x.createImageData(48, 48);
  for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
    const o = (j * 48 + i) * 4; d.data[o] = i / 47 * 235 + 10; d.data[o + 1] = kis(1.05 - j / 47 * 0.98, 0, 1) * 255; d.data[o + 2] = em * 255; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); return c;
}

function Firca(a, b) { this.a = a; this.b = b; this.kure0 = kureDamgasi(0); this.kure1 = kureDamgasi(1); }
Firca.prototype = {
  yol(x, n, kapali) { x.beginPath(); x.moveTo(n[0], n[1]); for (let i = 2; i < n.length; i += 2) x.lineTo(n[i], n[i + 1]); if (kapali !== false) x.closePath(); },
  // düz yüz: n = [x,y,...], nx/up yön, em maske, cz = kontur
  yuz(n, renk, nx, up, em, cz) {
    const { a, b } = this;
    this.yol(a, n); a.fillStyle = renk; a.fill();
    if (cz !== 0) { a.strokeStyle = 'rgba(46,28,22,' + (cz || 0.45) + ')'; a.lineWidth = 1.3; a.lineJoin = 'round'; a.stroke(); }
    this.yol(b, n); b.fillStyle = yonRenk(nx || 0, up == null ? 0.12 : up, em); b.fill();
    if (cz !== 0) { b.strokeStyle = b.fillStyle; b.lineWidth = 1.3; b.lineJoin = 'round'; b.stroke(); }
  },
  dik(x, y, g, yk, renk, nx, up, em, cz) { this.yuz([x, y, x + g, y, x + g, y + yk, x, y + yk], renk, nx, up, em, cz); },
  cizgi(n, renk, kal, nx, up, em) {
    const { a, b } = this;
    for (const x of [a, b]) { this.yol(x, n, false); x.lineWidth = kal; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x === a ? renk : yonRenk(nx || 0, up == null ? 0.3 : up, em); x.stroke(); }
  },
  // yalnız renge çizilen ince ayrıntı
  iz(n, renk, kal) { const a = this.a; this.yol(a, n, false); a.lineWidth = kal; a.lineCap = 'round'; a.strokeStyle = renk; a.stroke(); },
  elips(cx, cy, rx, ry, renk, nx, up, em, cz) {
    const { a, b } = this;
    a.beginPath(); a.ellipse(cx, cy, rx, ry, 0, 0, TAU); a.fillStyle = renk; a.fill();
    if (cz) { a.strokeStyle = 'rgba(46,28,22,' + cz + ')'; a.lineWidth = 1.2; a.stroke(); }
    b.beginPath(); b.ellipse(cx, cy, rx, ry, 0, 0, TAU); b.fillStyle = yonRenk(nx || 0, up == null ? 0.4 : up, em); b.fill();
  },
  // yuvarlak hacim: ciz(ctx) yolu kurar, kutu = [x,y,g,yk]
  hacim(ciz, kutu, renk, em, cz) {
    const { a, b } = this;
    a.beginPath(); ciz(a); a.fillStyle = renk; a.fill();
    if (cz !== 0) { a.strokeStyle = 'rgba(46,28,22,' + (cz || 0.4) + ')'; a.lineWidth = 1.2; a.stroke(); }
    b.save(); b.beginPath(); ciz(b); b.clip(); b.drawImage(em ? this.kure1 : this.kure0, kutu[0], kutu[1], kutu[2], kutu[3]); b.restore();
  },
  kure(cx, cy, rx, ry, renk, em, cz) { this.hacim((x) => x.ellipse(cx, cy, rx, ry || rx, 0, 0, TAU), [cx - rx, cy - (ry || rx), rx * 2, (ry || rx) * 2], renk, em, cz); },
  // eğik bakışta kutu: ön yüz + sağ yan yüz
  kutu(x, y, g, yk, dx, dy, on, yan) {
    this.yuz([x + g, y, x + g + dx, y - dy, x + g + dx, y - dy - yk, x + g, y - yk], yan, 0.92, 0.05);
    this.yuz([x, y, x + g, y, x + g, y - yk, x, y - yk], on, 0, 0.08);
  },
  // sırtı enine beşik çatı: öne bakan eğim görünür
  catiEnine(x, y, g, yk, dx, dy, cy, renk, duvar, sac) {
    const o = sac == null ? 5 : sac;
    this.yuz([x + g, y - yk, x + g + dx, y - dy - yk, x + g + dx / 2, y - dy / 2 - yk - cy], duvar, 0.92, 0.1);
    const n = [x - o, y - yk + 3, x + g + o, y - yk + 3, x + g + dx / 2 + o * 0.7, y - dy / 2 - yk - cy, x + dx / 2 - o * 0.7, y - dy / 2 - yk - cy];
    this.yuz(n, renk, -0.05, 0.62);
    this.kiremit(n, renk, 4);
    this.iz([n[6], n[7] + 0.6, n[4], n[5] + 0.6], ton(renk, 1.45), 2);            // aydınlık sırt
    this.iz([n[0], n[1] - 0.6, n[2], n[3] - 0.6], 'rgba(35,18,14,.5)', 1.8);      // saçak gölgesi
    this.iz([x, y - yk + 6, x + g, y - yk + 6], 'rgba(40,22,18,.35)', 4);
  },
  // üçgen alınlı çatı: alın öne bakar, sağ eğim görünür
  catiBoyuna(x, y, g, yk, dx, dy, cy, renk, duvar, sac) {
    const o = sac == null ? 5 : sac, m = x + g / 2, t = y - yk - cy;
    this.yuz([x, y - yk + 1, x + g, y - yk + 1, m, t], duvar, 0, 0.08, 0, 0.2);
    const e = cy / (g / 2) * o;
    const n = [m, t - 1, x + g + o, y - yk + e, x + g + o + dx, y - yk - dy + e, m + dx, t - dy - 1];
    this.yuz(n, renk, 0.55, 0.62);
    this.kiremit([n[2], n[3], n[4], n[5], n[6], n[7], n[0], n[1]], renk, 4);
    this.cizgi([x - o, y - yk + e, m, t - 1.5], ton(renk, 0.86), 4.2, -0.6, 0.7);
    this.iz([x - o, y - yk + e - 1.6, m, t - 3], ton(renk, 1.4), 1.6);
    this.iz([m, t - 2.4, m + dx, t - dy - 2.4], ton(renk, 1.45), 2);
  },
  kiremit(n, renk, sira) {
    const a = this.a; a.save(); this.yol(a, n); a.clip();
    a.strokeStyle = 'rgba(40,16,10,.22)'; a.lineWidth = 1.1;
    for (let i = 1; i < sira; i++) {
      const t = i / sira; a.beginPath();
      a.moveTo(kar(n[0], n[6], t), kar(n[1], n[7], t)); a.lineTo(kar(n[2], n[4], t), kar(n[3], n[5], t)); a.stroke();
    }
    a.strokeStyle = 'rgba(255,235,200,.16)';
    for (let i = 1; i < 9; i++) { const t = i / 9; a.beginPath(); a.moveTo(kar(n[0], n[2], t), kar(n[1], n[3], t)); a.lineTo(kar(n[6], n[4], t), kar(n[7], n[5], t)); a.stroke(); }
    a.restore();
  },
  // ışıklı pencere (em: 0.6..1 her pencere ayrı eşikte yanar)
  pencere(x, y, g, yk, em, kemer) {
    const { a, b } = this, e = em || 0.8;
    a.fillStyle = '#5b3a26'; a.fillRect(x - 1.4, y - 1.4, g + 2.8, yk + 2.8);
    const ciz = (c) => { c.beginPath(); if (kemer) { c.moveTo(x, y + yk); c.lineTo(x, y + g / 2); c.arc(x + g / 2, y + g / 2, g / 2, Math.PI, 0); c.lineTo(x + g, y + yk); c.closePath(); } else c.rect(x, y, g, yk); };
    ciz(a); a.fillStyle = '#2f4350'; a.fill(); ciz(b); b.fillStyle = yonRenk(0, 0.1, e); b.fill();
    a.strokeStyle = 'rgba(70,42,26,.85)'; a.lineWidth = 1; a.beginPath(); a.moveTo(x + g / 2, y); a.lineTo(x + g / 2, y + yk); a.stroke();
    this.iz([x - 2, y + yk + 2, x + g + 2, y + yk + 2], 'rgba(255,240,210,.6)', 1.4);
  },
  kapi(x, y, g, yk, renk) {
    const a = this.a; a.fillStyle = renk || '#6b4327'; a.beginPath(); a.moveTo(x, y); a.lineTo(x, y - yk + g / 2); a.arc(x + g / 2, y - yk + g / 2, g / 2, Math.PI, 0); a.lineTo(x + g, y); a.closePath(); a.fill();
    a.strokeStyle = 'rgba(40,22,14,.7)'; a.lineWidth = 1.2; a.stroke();
  },
  baca(x, y, g, yk, renk) { this.dik(x, y - yk, g, yk, renk || '#8b7361', 0, 0.1); this.dik(x + g, y - yk + 1, 3, yk - 1, '#5f4c42', 0.9, 0.1, 0, 0); this.dik(x - 1.5, y - yk - 3, g + 6, 4, '#a58f7c', 0, 0.8); },
  taban(x0, x1, y) { // otla karışan temel
    const a = this.a; for (let x = x0; x < x1; x += 5) { a.fillStyle = 'rgba(70,62,40,.35)'; a.beginPath(); a.ellipse(x + 2, y, 4, 1.8, 0, 0, TAU); a.fill(); }
  }
};

function sayfaCiz(tohum) {
  const A = document.createElement('canvas'), B = document.createElement('canvas');
  A.width = B.width = A.height = B.height = SAYFA;
  const a = A.getContext('2d'), b = B.getContext('2d'), f = new Firca(a, b), S = {};
  const rnd = rasgele(tohum + 501);
  let cx = 6, cy = 6, raf = 0;
  // ad, hücre ölçüsü, ayak noktası, kare başına nokta
  function ekle(ad, g, yk, ax, ay, olcek, ciz) {
    if (cx + g + 6 > SAYFA) { cx = 6; cy += raf + 10; raf = 0; }
    if (cy + yk > SAYFA) return;
    for (const c of [a, b]) { c.save(); c.beginPath(); c.rect(cx - 2, cy - 2, g + 4, yk + 4); c.clip(); c.translate(cx + ax, cy + ay); }
    ciz(f);
    for (const c of [a, b]) c.restore();
    const o = olcek || KP;
    S[ad] = { u0: cx / SAYFA, v0: cy / SAYFA, u1: (cx + g) / SAYFA, v1: (cy + yk) / SAYFA, x0: -ax / o, x1: (g - ax) / o, y0: -ay / o, y1: (yk - ay) / o };
    cx += g + 10; if (yk > raf) raf = yk;
  }
  const DUVAR = ['#fbeccb', '#f3d3a0', '#fff6e6', '#efc896', '#f6dcc4', '#eee9dc'];

  // ---- evler: seviye 1..4, altı çatı tonu, iki biçim
  for (let c = 0; c < 6; c++) {
    const cat = CATI[c];
    for (let v = 0; v < 2; v++) {
      // çadır
      ekle('ev_0_' + c + '_' + v, 70, 62, 32, 54, KP, (f) => {
        const bez = v ? '#e6d3ac' : '#d9bf92', k = RENKLER[c];
        f.taban(-24, 24, 1);
        f.yuz([4, -38, 26, -3, 14, 2, -2, 0], ton(bez, 0.86), 0.75, 0.35);
        f.yuz([4, -38, -24, 1, -2, 1], bez, -0.35, 0.3);
        f.yuz([3, -36, -8, 1, -1, 1], '#4a3324', 0, 0.1, 0.75, 0.2);
        f.iz([-16, -10, -3, -10], k, 3); f.iz([2, -10, 20, -10], ton(k, 0.8), 3);
        f.cizgi([0, -44, 8, -33], '#6d4d33', 2, 0.3, 0.5); f.cizgi([9, -44, 0, -32], '#6d4d33', 2, 0.3, 0.5);
      });
      // kulübe: saz çatı
      ekle('ev_1_' + c + '_' + v, 82, 74, 36, 64, KP, (f) => {
        const d = DUVAR[(c + v * 2) % 6], saz = karis(onalti('#c9a25c'), onalti(cat), v ? 0.45 : 0.25), sr = rgb(saz);
        f.taban(-26, 34, 1);
        f.kutu(-24, 0, 42, 20, 12, 7, d, ton(d, 0.82));
        if (v) f.catiEnine(-24, 0, 42, 20, 12, 7, 26, sr, ton(d, 0.8), 6);
        else f.catiBoyuna(-24, 0, 42, 20, 12, 7, 24, sr, d, 6);
        for (let i = 0; i < 16; i++) { const x = -26 + rnd() * 50; f.iz([x, -20 - rnd() * 16, x + 1, -16 - rnd() * 10], 'rgba(110,76,34,.35)', 1); }
        f.kapi(-6, 0, 9, 14); f.pencere(-19, -14, 7, 7, 0.95); f.pencere(8, -14, 6, 7, 0.75);
      });
      // ahşap karkas ev
      ekle('ev_2_' + c + '_' + v, 92, 92, 40, 80, KP, (f) => {
        const d = DUVAR[(c + v) % 6];
        f.taban(-30, 38, 1);
        if (v) {
          f.baca(14, -40, 6, 18);
          f.kutu(-30, 0, 52, 26, 13, 8, d, ton(d, 0.8)); f.catiEnine(-30, 0, 52, 26, 13, 8, 28, cat, ton(d, 0.78));
          f.dik(-30, -4, 52, 4, '#a08c78', 0, 0.1, 0, 0);
          for (const x of [-29, -10, 8, 21]) f.iz([x, -4, x, -25], '#6b4a31', 2);
          f.kapi(-7, 0, 10, 17, '#7a3f2b'); f.pencere(-23, -18, 9, 9, 0.95); f.pencere(11, -18, 8, 9, 0.7);
        } else {
          f.kutu(-24, 0, 42, 28, 17, 10, d, ton(d, 0.8)); f.catiBoyuna(-24, 0, 42, 28, 17, 10, 28, cat, d); f.baca(16, -48, 6, 12);
          f.dik(-24, -4, 42, 4, '#a08c78', 0, 0.1, 0, 0);
          f.iz([-24, -28, 18, -28], '#6b4a31', 2.2); f.iz([-23, -4, -23, -27], '#6b4a31', 2); f.iz([17, -4, 17, -27], '#6b4a31', 2);
          f.kapi(-15, 0, 10, 17, '#7a3f2b'); f.pencere(3, -19, 10, 10, 0.92); f.pencere(-7, -40, 8, 8, 0.72, 1);
        }
      });
      // iki katlı taş-sıva
      ekle('ev_3_' + c + '_' + v, 96, 118, 42, 106, KP, (f) => {
        const d = DUVAR[(c * 2 + v) % 6];
        f.taban(-30, 40, 1);
        if (v) {
          f.baca(-20, -66, 7, 16);
          f.kutu(-28, 0, 50, 44, 14, 9, d, ton(d, 0.78)); f.catiEnine(-28, 0, 50, 44, 14, 9, 26, cat, ton(d, 0.76));
        } else { f.kutu(-25, 0, 43, 46, 18, 11, d, ton(d, 0.78)); f.catiBoyuna(-25, 0, 43, 46, 18, 11, 30, cat, d); f.baca(18, -66, 6, 13); }
        const x0 = v ? -28 : -25, g = v ? 50 : 43;
        f.dik(x0, -5, g, 5, '#9a8a7a', 0, 0.1, 0, 0);
        f.dik(x0 - 1, -25, g + 2, 3, ton(d, 0.7), 0, 0.5, 0, 0);
        f.kapi(x0 + g / 2 - 6, 0, 11, 18, '#4f5f4a');
        f.pencere(x0 + 4, -18, 8, 10, 0.95); f.pencere(x0 + g - 13, -18, 8, 10, 0.68);
        f.pencere(x0 + 4, -39, 8, 10, 0.88); f.pencere(x0 + g / 2 - 4, -39, 8, 10, 0.62); f.pencere(x0 + g - 13, -39, 8, 10, 0.98);
        if (!v) f.pencere(x0 + g / 2 - 4, -58, 7, 8, 0.75, 1);
        f.iz([x0 + 3, -7, x0 + 13, -7], RENKLER[(c + 2) % 6], 2.4);
      });
      // şehir evi: üç kat, cumba
      ekle('ev_4_' + c + '_' + v, 98, 150, 42, 138, KP, (f) => {
        const d = DUVAR[(c + v * 3 + 1) % 6], yk = v ? 60 : 68;
        f.taban(-28, 40, 1);
        if (v) { f.baca(12, -82, 7, 18); f.kutu(-27, 0, 48, yk, 15, 9, d, ton(d, 0.76)); f.catiEnine(-27, 0, 48, yk, 15, 9, 30, cat, ton(d, 0.74)); f.dik(-6, -84, 13, 12, d, 0, 0.1); f.pencere(-3, -82, 7, 8, 0.7); f.yuz([-9, -84, 10, -84, 1, -93], ton(cat, 1.1), 0, 0.5); }
        else { f.kutu(-23, 0, 38, yk, 18, 11, d, ton(d, 0.76)); f.catiBoyuna(-23, 0, 38, yk, 18, 11, 34, cat, d); }
        const x0 = v ? -27 : -23, g = v ? 48 : 38;
        f.dik(x0, -20, g, 20, ton(d, 0.8), 0, 0.08, 0, 0);
        f.dik(x0 - 1.5, -22, g + 3, 3.5, ton(d, 0.62), 0, 0.6, 0, 0); f.dik(x0 - 1.5, -43, g + 3, 3, ton(d, 0.66), 0, 0.6, 0, 0);
        f.kapi(x0 + 4, 0, 10, 17, '#3f5561'); f.pencere(x0 + 19, -15, g - 25, 11, 0.98);
        for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) f.pencere(x0 + 4 + i * (g - 16) / 2, -37 - k * 21, 8, 11, 0.62 + ((i * 7 + k * 5 + c) % 8) * 0.05, k);
        if (!v) f.pencere(x0 + g / 2 - 4, -yk - 13, 8, 9, 0.8, 1);
        f.iz([x0 + 18, -20, x0 + g - 3, -20], RENKLER[c], 4);
        for (let i = 0; i < 4; i++) f.iz([x0 + 19 + i * 6, -20, x0 + 20 + i * 6, -17], '#efe5cf', 2);
      });
    }
  }

  // ---- özel yapılar
  ekle('degirmen', 84, 122, 40, 112, KP, (f) => {
    f.taban(-24, 26, 1);
    f.hacim((x) => { x.moveTo(-23, 0); x.lineTo(-14, -66); x.lineTo(14, -66); x.lineTo(23, 0); x.closePath(); }, [-23, -70, 46, 130], '#efe4cd');
    for (let i = 0; i < 12; i++) { const y = -6 - rnd() * 54, x = -14 + rnd() * 26; f.iz([x, y, x + 6, y], 'rgba(120,96,70,.35)', 1.4); }
    f.hacim((x) => { x.moveTo(-19, -64); x.quadraticCurveTo(0, -104, 19, -64); x.closePath(); }, [-19, -96, 38, 40], '#9c5238');
    f.dik(-17, -66, 34, 4, '#6d4429', 0, 0.2, 0, 0);
    f.kapi(-6, 0, 12, 19); f.pencere(-4, -48, 8, 9, 0.9, 1);
  });
  // kanat: ortadan dönen, ayak ortada
  ekle('kanat', 116, 116, 58, 58, KP, (f) => {
    for (let i = 0; i < 4; i++) {
      for (const c of [f.a, f.b]) { c.save(); c.rotate(i * Math.PI / 2 + 0.2); }
      f.cizgi([0, 0, 0, -54], '#5a3a25', 3.4, 0, 0.5);
      f.yuz([2, -16, 14, -18, 14, -52, 2, -52], '#f2e6cc', 0.1, 0.45, 0, 0.5);
      for (let k = 0; k < 4; k++) f.iz([2, -22 - k * 8, 14, -23 - k * 8], 'rgba(90,60,40,.6)', 1.2);
      for (const c of [f.a, f.b]) c.restore();
    }
    f.elips(0, 0, 5, 5, '#6b4327', 0, 0.6, 0, 0.6);
  });
  ekle('kuyu', 52, 60, 24, 50, KP, (f) => {
    f.taban(-15, 17, 1);
    f.cizgi([-12, -8, -12, -34], '#6b4a31', 3, -0.3, 0.2); f.cizgi([13, -8, 13, -34], '#6b4a31', 3, 0.4, 0.2);
    f.hacim((x) => { x.rect(-15, -13, 31, 14); }, [-15, -13, 31, 26], '#a99c8c');
    f.elips(0.5, -13, 15.5, 6, '#8d8172', 0, 0.9, 0, 0.5); f.elips(0.5, -12.6, 11, 4, '#1c3441', 0, 0.9);
    f.yuz([-20, -31, 20, -31, 13, -44, -12, -44], '#9c5a3a', 0, 0.65); f.iz([-12, -43.5, 13, -43.5], '#d58b5e', 1.8);
    f.iz([0, -31, 0, -18], '#d8c49a', 1.2); f.elips(0, -17, 3, 3, '#7b5535', 0, 0.3);
  });
  ekle('ambar', 118, 104, 50, 92, KP, (f) => {
    f.taban(-40, 50, 1); const k = '#a5492f';
    f.kutu(-38, 0, 58, 34, 24, 14, k, ton(k, 0.72));
    for (let x = -34; x < 20; x += 7) f.iz([x, -1, x, -33], 'rgba(60,20,12,.35)', 1.2);
    f.catiBoyuna(-38, 0, 58, 34, 24, 14, 32, '#6c5a4d', k, 5);
    f.dik(-22, -24, 26, 24, '#7d3423', 0, 0.05); f.iz([-22, -24, 4, 0], '#efdcc0', 2); f.iz([4, -24, -22, 0], '#efdcc0', 2); f.iz([-22, -24, 4, -24], '#efdcc0', 2);
    f.pencere(-13, -47, 9, 8, 0.85); f.elips(34, -6, 8, 7, '#d2a950', 0.3, 0.6, 0, 0.5); f.elips(45, -8, 7, 6, '#c79c43', 0.3, 0.6, 0, 0.5);
  });
  ekle('tapinak', 134, 150, 62, 136, KP, (f) => {
    f.taban(-50, 58, 1);
    f.dik(-52, -6, 104, 7, '#b9ae9c', 0, 0.5); f.dik(-46, -12, 92, 7, '#cbc0ad', 0, 0.55);
    f.kutu(-38, -12, 72, 34, 10, 6, '#e5d9c0', '#b5a98f');
    for (const x of [-39, -23, -7, 9, 25]) { f.hacim((c) => c.rect(x, -45, 7, 33), [x, -60, 7, 96], '#f5ecd8'); f.dik(x - 1.5, -48, 10, 4, '#fbf4e4', 0, 0.5, 0, 0); }
    f.kapi(-7, -12, 14, 26, '#4b3a30'); f.pencere(-20, -34, 8, 14, 0.98, 1); f.pencere(11, -34, 8, 14, 0.98, 1);
    f.dik(-44, -56, 88, 9, '#efe4cc', 0, 0.35); f.iz([-44, -56, 44, -56], '#fffaf0', 1.6);
    f.dik(-26, -68, 52, 12, '#ddd0b5', 0, 0.2); for (let i = 0; i < 5; i++) f.pencere(-21 + i * 9.4, -66, 5, 8, 0.7 + i * 0.05, 1);
    f.hacim((x) => { x.moveTo(-27, -67); x.bezierCurveTo(-28, -98, -10, -106, 0, -110); x.bezierCurveTo(10, -106, 28, -98, 27, -67); x.closePath(); }, [-27, -110, 54, 50], '#4f8b83');
    for (const x of [-15, -5, 5, 15]) f.iz([x, -68, x * 0.4, -104], 'rgba(20,50,50,.3)', 1.2);
    f.cizgi([0, -108, 0, -124], '#d9a441', 2.6, 0, 0.6); f.elips(0, -124, 4, 4, '#f0c25a', 0, 0.8, 0.5, 0.4);
  });
  ekle('pazar', 122, 74, 58, 62, KP, (f) => {
    f.taban(-48, 50, 1);
    const tezgah = (x, y, r1, r2) => {
      f.cizgi([x - 15, y, x - 15, y - 26], '#6b4a31', 2.2); f.cizgi([x + 15, y, x + 15, y - 26], '#6b4a31', 2.2);
      f.dik(x - 14, y - 13, 28, 10, '#8a6442', 0, 0.15); f.elips(x, y - 13, 14, 3, '#b18a5d', 0, 0.8, 0.35);
      for (let i = 0; i < 6; i++) f.elips(x - 10 + i * 4, y - 15, 2.4, 2.2, ['#d2552f', '#e8b33d', '#7fa043', '#c94f55'][i % 4], 0, 0.6, 0.35);
      for (let i = 0; i < 6; i++) f.yuz([x - 19 + i * 6.4, y - 22, x - 12.6 + i * 6.4, y - 22, x - 10.8 + i * 5.2, y - 34, x - 15.8 + i * 5.2, y - 34], i % 2 ? r1 : r2, 0, 0.62, 0.22, 0.25);
    };
    tezgah(-28, -12, '#f2e4c6', '#b8432f'); tezgah(26, -10, '#f2e4c6', '#2f7f86'); tezgah(-2, 0, '#f2e4c6', '#d9a02c');
  });
  ekle('sur', 92, 98, 45, 86, KP, (f) => {
    f.taban(-42, 42, 1); const t = '#a69a8a';
    f.kutu(-42, 0, 84, 26, 0, 0, t, t);
    for (let x = -41; x < 40; x += 12) f.dik(x, -33, 7, 8, '#b5a999', 0, 0.4);
    f.hacim((x) => x.rect(-15, -52, 30, 53), [-15, -80, 30, 130], '#b3a797');
    for (let i = 0; i < 3; i++) f.dik(-17 + i * 12.4, -62, 8, 10, '#c0b4a3', (i - 1) * 0.4, 0.35);
    f.kapi(-6, 0, 12, 20, '#4c3628'); f.pencere(-3, -42, 6, 10, 0.9, 1);
    for (let i = 0; i < 12; i++) { const x = -38 + rnd() * 72, y = -4 - rnd() * 18; f.iz([x, y, x + 6, y], 'rgba(60,48,40,.35)', 1.3); }
    f.cizgi([0, -60, 0, -80], '#5a3a25', 1.8);
  });
  ekle('okul', 124, 116, 54, 104, KP, (f) => {
    f.taban(-44, 54, 1);
    f.kutu(-44, 0, 74, 32, 18, 11, '#ecd9b2', '#bfa77e'); f.catiEnine(-44, 0, 74, 32, 18, 11, 24, '#3f6c7d', '#b89f76');
    f.kutu(-15, 0, 18, 58, 7, 4, '#f3e6c8', '#c4ae86'); f.catiBoyuna(-15, 0, 18, 58, 7, 4, 18, '#3f6c7d', '#f3e6c8', 3);
    f.elips(-6, -50, 5, 5, '#3a2a1c', 0, 0.2); f.elips(-6, -49, 3, 3.4, '#e2b04c', 0, 0.6);
    f.kapi(-12, 0, 12, 20, '#8a3b2a');
    for (const [x, e] of [[-39, 0.95], [-27, 0.7], [9, 0.85], [20, 0.65]]) f.pencere(x, -21, 7, 12, e, 1);
  });
  ekle('saray', 206, 190, 98, 174, KP, (f) => {
    f.taban(-86, 92, 1); const d = '#eee0c4', y = '#bba98a', cat = '#3d6b78';
    f.kutu(-60, 0, 120, 52, 16, 10, d, y); f.catiEnine(-60, 0, 120, 52, 16, 10, 24, cat, y, 4);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) if (k || Math.abs(i - 4) > 1) f.pencere(-53 + i * 12, -44 + k * 21, 7, 12, 0.62 + ((i * 5 + k * 3) % 8) * 0.05, 1);
    f.dik(-61, -27, 122, 3, '#cdb88f', 0, 0.6, 0, 0);
    f.kutu(-24, 0, 48, 74, 10, 6, '#f6ebd2', '#c6b38f');
    f.hacim((x) => { x.moveTo(-26, -74); x.bezierCurveTo(-32, -104, -10, -114, 0, -124); x.bezierCurveTo(10, -114, 32, -104, 26, -74); x.closePath(); }, [-28, -122, 56, 56], '#d5a03c');
    for (const x of [-14, 0, 14]) f.iz([x, -76, x * 0.35, -116], 'rgba(110,60,10,.3)', 1.3);
    f.kapi(-9, 0, 18, 30, '#5a2f24'); for (const x of [-18, 11]) f.pencere(x, -62, 7, 14, 0.95, 1); f.pencere(-5, -64, 10, 18, 1, 1);
    f.cizgi([0, -122, 0, -146], '#5a3a25', 2); f.yuz([1, -146, 20, -141, 1, -134], '#b8432f', 0.2, 0.3);
    for (const x of [-76, 62]) {
      f.hacim((c) => c.rect(x, -88, 22, 88), [x, -150, 22, 220], '#f1e4c8');
      f.dik(x - 2, -92, 26, 6, '#d8c6a0', 0, 0.5);
      f.hacim((c) => { c.moveTo(x - 4, -91); c.lineTo(x + 11, -132); c.lineTo(x + 26, -91); c.closePath(); }, [x - 4, -132, 30, 60], cat);
      f.pencere(x + 7, -76, 7, 12, 0.9, 1); f.pencere(x + 7, -46, 7, 12, 0.72, 1);
      f.cizgi([x + 11, -132, x + 11, -142], '#d9a441', 2, 0, 0.7);
    }
  });
  ekle('heykel', 50, 88, 24, 78, KP, (f) => {
    f.taban(-15, 16, 1); f.dik(-16, -7, 32, 8, '#a99e8e', 0, 0.4); f.dik(-11, -20, 22, 14, '#beb2a1', 0, 0.3); f.dik(-13, -23, 26, 4, '#d2c7b6', 0, 0.7);
    const t = '#8fa39a';
    f.hacim((x) => { x.moveTo(-9, -23); x.lineTo(-6, -48); x.lineTo(6, -48); x.lineTo(9, -23); x.closePath(); }, [-9, -52, 18, 40], t);
    f.cizgi([5, -45, 13, -58], t, 5, 0.4, 0.5); f.cizgi([-5, -44, -10, -33], t, 4.4, -0.4, 0.4); f.kure(0, -54, 6.2, 6.6, ton(t, 1.1)); f.elips(14, -61, 3.4, 3.4, '#e0b352', 0.3, 0.7, 0.4);
  });
  ekle('fener', 84, 176, 38, 164, KP, (f) => {
    f.taban(-26, 32, 1);
    f.hacim((x) => { x.moveTo(-28, 2); x.quadraticCurveTo(-30, -10, -16, -13); x.lineTo(18, -13); x.quadraticCurveTo(32, -9, 30, 2); x.closePath(); }, [-30, -14, 60, 26], '#8c8377');
    f.kutu(8, -4, 20, 14, 5, 3, '#efe2c8', '#bfae90'); f.catiEnine(8, -4, 20, 14, 5, 3, 10, '#a8462f', '#bfae90', 2); f.pencere(14, -14, 6, 6, 0.9);
    const g = (t) => 15 - 6.5 * t;
    for (let i = 0; i < 6; i++) { const y0 = -12 - i * 17, y1 = y0 - 17, a0 = g(i / 6), a1 = g((i + 1) / 6); f.hacim((x) => { x.moveTo(-a0, y0); x.lineTo(-a1, y1); x.lineTo(a1, y1); x.lineTo(a0, y0); x.closePath(); }, [-a0, y0 - 60, a0 * 2, 130], i % 2 ? '#b8432f' : '#f3e9d6', 0, 0.3); }
    f.pencere(-3, -44, 6, 9, 0.75, 1); f.pencere(-3, -80, 5, 8, 0.65, 1); f.kapi(-5, -12, 10, 16, '#4c3628');
    f.dik(-14, -118, 28, 5, '#4b4038', 0, 0.6); f.dik(-7, -132, 14, 14, '#ffe6a4', 0, 0.3, 1);
    f.iz([-3, -132, -3, -118], '#4b4038', 1.4); f.iz([3, -132, 3, -118], '#4b4038', 1.4); f.iz([-13, -122, 13, -122], '#4b4038', 1.4);
    f.hacim((x) => { x.moveTo(-10, -131); x.quadraticCurveTo(0, -150, 10, -131); x.closePath(); }, [-10, -146, 20, 20], '#a53a29');
    f.cizgi([0, -143, 0, -152], '#4b4038', 2);
  });
  ekle('gozlemevi', 112, 124, 50, 112, KP, (f) => {
    f.taban(-36, 42, 1);
    f.kutu(-40, 0, 26, 24, 0, 0, '#e8d8b8', '#bfae8c'); f.catiEnine(-40, 0, 26, 24, 4, 3, 13, '#7d5a48', '#bfae8c', 3); f.pencere(-32, -17, 8, 9, 0.8);
    f.hacim((x) => x.rect(-18, -46, 56, 47), [-18, -80, 56, 120], '#ece0c8');
    f.dik(-21, -50, 62, 6, '#c8b792', 0, 0.6);
    f.hacim((x) => { x.moveTo(-19, -49); x.arc(10, -50, 29, Math.PI, 0); x.closePath(); }, [-19, -79, 58, 40], '#7d98a0');
    f.yuz([6, -50, 18, -50, 20, -78, 10, -79], '#1e2b38', 0, 0.3, 0.55);
    f.cizgi([12, -60, 34, -92], '#c79a45', 8, 0.5, 0.6); f.cizgi([31, -88, 36, -95], '#e8c676', 10, 0.5, 0.6);
    f.kapi(3, 0, 13, 22, '#5a3a2a'); f.pencere(-11, -36, 8, 12, 0.95, 1); f.pencere(24, -36, 8, 12, 0.7, 1);
  });
  ekle('mezarlik', 78, 84, 38, 74, KP, (f) => {
    const selvi = (x, y, k) => { f.cizgi([x, y, x, y - 8], '#5a4230', 3); f.hacim((c) => { c.moveTo(x, y - 52 * k); c.bezierCurveTo(x + 9 * k, y - 30 * k, x + 9 * k, y - 10, x, y - 5); c.bezierCurveTo(x - 9 * k, y - 10, x - 9 * k, y - 30 * k, x, y - 52 * k); }, [x - 8 * k, y - 52 * k, 16 * k, 50 * k], '#3f5f45'); };
    selvi(-24, -14, 1); selvi(24, -16, 0.86);
    const tas = (x, y, k) => { f.hacim((c) => { c.moveTo(x - 5 * k, y); c.lineTo(x - 5 * k, y - 11 * k); c.arc(x, y - 11 * k, 5 * k, Math.PI, 0); c.lineTo(x + 5 * k, y); c.closePath(); }, [x - 5 * k, y - 16 * k, 10 * k, 26 * k], '#c5bfb2'); f.iz([x - 2, y - 10 * k, x + 2, y - 10 * k], 'rgba(70,64,58,.6)', 1.2); };
    tas(-8, -16, 0.9); tas(7, -18, 0.9); tas(-14, -4, 1); tas(1, -5, 1.05); tas(15, -3, 1); f.taban(-26, 26, 0);
  });
  ekle('atolye', 112, 106, 50, 94, KP, (f) => {
    f.taban(-40, 48, 1);
    f.dik(20, -76, 12, 60, '#8f5743', 0, 0.1); f.dik(32, -76, 4, 60, '#5f392d', 0.9, 0.1, 0, 0); f.dik(17, -80, 21, 6, '#a86d57', 0, 0.7);
    f.kutu(-38, 0, 60, 30, 18, 11, '#c9a37c', '#93714f'); f.catiEnine(-38, 0, 60, 30, 18, 11, 20, '#5c6670', '#8b6a4a');
    f.dik(-32, -22, 26, 22, '#2d2320', 0, 0.05, 0.9); f.iz([-32, -22, -6, -22], '#6b4a31', 3); f.dik(-24, -8, 11, 6, '#4b4b50', 0, 0.6);
    f.pencere(2, -21, 12, 11, 0.72);
    f.elips(34, -4, 6, 4, '#77533a', 0.3, 0.6, 0, 0.5); f.elips(42, -5, 6, 4, '#8a6243', 0.3, 0.6, 0, 0.5);
  });
  ekle('saatkulesi', 74, 176, 34, 164, KP, (f) => {
    f.taban(-20, 28, 1); const d = '#dfc79c', y = '#a98c63';
    f.kutu(-19, 0, 34, 14, 11, 7, '#b7a68e', '#857663'); f.kutu(-16, -13, 28, 84, 10, 6, d, y);
    f.dik(-18, -99, 42, 5, '#c0a678', 0, 0.6);
    f.kutu(-17, -98, 30, 26, 10, 6, '#ecd9b4', '#b69a70');
    f.elips(-2, -111, 10.5, 10.5, '#5a3d28', 0, 0.2); f.elips(-2, -111, 8.6, 8.6, '#f9edcc', 0, 0.2, 0.98);
    f.iz([-2, -111, -2, -117], '#3a2a1c', 1.8); f.iz([-2, -111, 2.5, -109], '#3a2a1c', 1.8);
    f.hacim((x) => { x.moveTo(-21, -123); x.lineTo(1, -154); x.lineTo(28, -128); x.lineTo(16, -122); x.closePath(); }, [-21, -154, 49, 44], '#3f6c7d');
    f.cizgi([1, -153, 1, -161], '#d9a441', 2.4, 0, 0.7);
    f.kapi(-8, 0, 12, 20, '#5a3324'); f.pencere(-6, -50, 7, 11, 0.8, 1); f.pencere(-6, -78, 7, 11, 0.7, 1);
  });
  for (let v = 0; v < 3; v++) ekle('harabe_' + v, 92, 76, 42, 64, KP, (f) => {
    f.taban(-34, 38, 1); const t = ['#a49a8b', '#b3a691', '#9a9488'][v];
    if (v === 0) { f.yuz([-32, 0, 30, 0, 30, -12, 20, -16, 14, -30, 4, -26, -2, -14, -14, -18, -20, -40, -32, -36], t, 0, 0.12); f.yuz([30, 0, 40, -7, 40, -20, 30, -12], ton(t, 0.72), 0.9, 0.1); f.kapi(-6, 0, 10, 12, '#3d342c'); }
    if (v === 1) { for (const [x, h] of [[-28, 42], [-10, 22], [8, 34], [26, 12]]) { f.hacim((c) => c.rect(x - 4, -h, 9, h), [x - 4, -h - 20, 9, h * 2 + 20], t); f.dik(x - 6, -h - 4, 13, 5, ton(t, 1.1), 0, 0.6); } f.dik(-34, -4, 70, 5, ton(t, 0.9), 0, 0.6); }
    if (v === 2) { f.hacim((c) => { c.moveTo(-20, 0); c.lineTo(-20, -44); c.lineTo(-8, -38); c.lineTo(-2, -50); c.lineTo(6, -30); c.lineTo(16, -28); c.lineTo(18, 0); c.closePath(); }, [-20, -60, 38, 100], t); f.pencere(-10, -30, 8, 12, 0, 1); f.elips(28, -4, 7, 5, t, 0.4, 0.6, 0, 0.5); }
    for (let i = 0; i < 26; i++) { const x = -34 + rnd() * 70, y = -rnd() * rnd() * 34; f.elips(x, y, 2.5 + rnd() * 4, 2 + rnd() * 3, ['#5d7a3c', '#6f8c47', '#4c6a37'][i % 3], (rnd() - 0.5) * 1.2, 0.6); }
    f.cizgi([26, 0, 27, -26], '#5b4532', 2.6); for (let i = 0; i < 9; i++) f.elips(27 + (rnd() - 0.5) * 20, -30 + (rnd() - 0.5) * 16, 6, 5, ['#6b8a45', '#7d9b50', '#557540'][i % 3], (rnd() - 0.5) * 1.4, 0.4 + rnd() * 0.5);
  });

  // ---- yere serilenler: tarla (3), iskele, köprü
  for (let v = 0; v < 3; v++) ekle('tarla_' + v, 100, 84, 50, 42, KP, (f) => {
    const { a, b } = f, w = 46, h = 37;
    const cev = (c) => { c.beginPath(); c.moveTo(-w, -h + 3); c.quadraticCurveTo(0, -h - 3, w, -h + 2); c.quadraticCurveTo(w + 3, 0, w - 2, h - 2); c.quadraticCurveTo(0, h + 3, -w + 2, h - 1); c.quadraticCurveTo(-w - 3, 0, -w, -h + 3); };
    a.save(); cev(a); a.fillStyle = '#8a6a48'; a.fill(); a.clip(); b.save(); cev(b); b.fillStyle = yonRenk(0, 0.95, 0); b.fill(); b.clip();
    const ac = [0, Math.PI / 2, 0.5][v];
    for (const c of [a, b]) c.rotate(ac);
    for (let y = -64; y < 64; y += 8) {
      a.fillStyle = 'rgba(60,38,22,.20)'; a.fillRect(-70, y + 5, 140, 2.2);
      for (let x = -66; x < 66; x += 5) { const k = 0.88 + rnd() * 0.2, r = 3 + rnd() * 1.4; a.fillStyle = rgb([k * 0.9, k * 0.9, k * 0.9]); a.beginPath(); a.ellipse(x + rnd() * 2, y + rnd() * 1.6, r + 0.6, r * 0.9, 0, 0, TAU); a.fill(); b.fillStyle = yonRenk((rnd() - 0.5) * 0.8, 0.8, 1); b.beginPath(); b.ellipse(x + rnd() * 2, y + rnd() * 1.6, r + 0.6, r * 0.9, 0, 0, TAU); b.fill(); }
    }
    a.restore(); b.restore(); cev(a); for (let i = 0; i < 54; i++) { const u = i / 54 * 4, e = u % 1 * 2 - 1, q = Math.floor(u), x = [e * w, w, -e * w, -w][q], y = [-h, e * h, h, -e * h][q], k = 0.5 + rnd() * 0.3; if (rnd() < 0.8) f.elips(x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 3, 3 + rnd() * 2, 2.4 + rnd() * 1.4, rgb([k * 0.62, k * 0.78, k * 0.36]), 0, 0.7); }
  });
  ekle('iskele', 60, 132, 30, 8, KP, (f) => { // +y yönüne, denize uzanır
    f.a.fillStyle = 'rgba(20,20,30,.25)'; f.a.fillRect(-13, 0, 30, 122);
    f.dik(-14, -2, 28, 120, '#8d6b4a', 0, 0.85);
    for (let y = 4; y < 118; y += 7) f.iz([-13, y, 13, y], 'rgba(50,30,18,.5)', 1.3);
    for (const [x, y] of [[-14, 8], [14, 8], [-14, 46], [14, 46], [-14, 84], [14, 84], [-14, 118], [14, 118]]) { f.elips(x, y, 4, 4, '#5a4030', 0, 0.9, 0, 0.5); f.elips(x - 0.6, y - 0.8, 2.4, 2.4, '#a98763', 0, 0.9); }
  });
  ekle('kopru', 132, 56, 66, 28, KP, (f) => {
    f.a.fillStyle = 'rgba(16,24,34,.35)'; f.a.fillRect(-52, -6, 104, 26);
    f.dik(-60, -13, 120, 26, '#a89a86', 0, 0.85); for (let x = -56; x < 58; x += 8) f.iz([x, -12, x, 12], 'rgba(60,48,40,.35)', 1.3);
    f.dik(-60, -18, 120, 6, '#cfc2ac', 0, 0.8); f.dik(-60, 12, 120, 7, '#bdb09b', 0, 0.45);
    for (const x of [-60, 52]) { f.dik(x, -21, 9, 9, '#ddd1bb', 0, 0.8); f.dik(x, 9, 9, 12, '#cdbfa8', 0, 0.5); }
  });

  // ---- ağaçlar. Yapraklı: solda yapraklı, sağında çıplak hali
  const dal = (f, x, y, a0, boy, kal, n) => {
    const x2 = x + Math.cos(a0) * boy, y2 = y + Math.sin(a0) * boy; f.cizgi([x, y, x2, y2], '#6a4e3a', kal, Math.cos(a0) * 0.5, 0.45);
    if (n) { const m = n > 2 ? 3 : 2; for (let i = 0; i < m; i++) dal(f, x2, y2, a0 + (i - (m - 1) / 2) * 0.72 + (rnd() - 0.5) * 0.4, boy * (0.62 + rnd() * 0.2), kal * 0.62, n - 1); }
  };
  for (let v = 0; v < 4; v++) ekle('yaprak_' + v, AGAC_G * 2, AGAC_Y, AGAC_G / 2, AGAC_Y - 8, KP, (f) => {
    const gen = [31, 26, 35, 24][v], yuks = [31, 38, 25, 28][v], oy = [-64, -68, -56, -58][v];
    const govde = () => { f.yuz([-4, 0, 5, 0, 3, -34, -2, -34], '#6a4e3a', 0.2, 0.15, 0, 0.3); };
    govde(); f.cizgi([0, -26, -12, -46], '#6a4e3a', 3, 0, 0.3); f.cizgi([0, -26, 13, -48], '#6a4e3a', 3, 0, 0.3);
    // boya dabları: alttan üste, koyudan açığa
    const n = 74;
    for (let i = 0; i < n; i++) {
      const t = i / n, ac = rnd() * TAU, r = Math.sqrt(rnd()) * (1 - t * 0.25);
      const px = Math.cos(ac) * r, py = Math.sin(ac) * r * 0.86 + (0.32 - t * 0.62);
      const X = px * gen, Y = oy + py * yuks, k = 0.62 + (1 - (py + 1) / 2) * 0.42 + (rnd() - 0.5) * 0.2, s = 6.5 + rnd() * 5;
      f.a.fillStyle = rgb([k, k, k * 0.94]); f.b.fillStyle = yonRenk(kis(px * 1.05 + (rnd() - 0.5) * 0.4, -1, 1), kis(0.55 - py * 0.6 + (rnd() - 0.5) * 0.25, 0, 1), 1);
      for (const c of [f.a, f.b]) { c.save(); c.translate(X, Y); c.rotate(ac); c.beginPath(); c.ellipse(0, 0, s, s * 0.72, 0, 0, TAU); c.fill(); c.restore(); }
    }
    for (const c of [f.a, f.b]) { c.save(); c.translate(AGAC_G, 0); }
    govde(); dal(f, 0, -26, -Math.PI / 2 - 0.55, 17, 3.4, 3); dal(f, 1, -30, -Math.PI / 2 + 0.5, 18, 3.4, 3); dal(f, 0, -32, -Math.PI / 2 + 0.02, 20, 3.2, 3);
    for (const c of [f.a, f.b]) c.restore();
  });
  for (let v = 0; v < 4; v++) { const q = S['yaprak_' + v]; if (q) { q.u1 = q.u0 + AGAC_G / SAYFA; q.x1 = q.x0 + AGAC_G / KP; } }
  for (let v = 0; v < 3; v++) ekle('cam_' + v, 76, 128, 38, 120, KP, (f) => {
    const h = [106, 92, 114][v], g = [27, 30, 23][v], kat = [6, 5, 7][v];
    f.yuz([-3.5, 0, 4, 0, 3, -16, -2.5, -16], '#5d4433', 0.2, 0.15, 0, 0.3);
    for (let k = 0; k < kat; k++) {
      const t = k / kat, y = -10 - t * (h - 26), w = g * (1 - t * 0.82), yk = (h / kat) * 1.5;
      for (let i = 0; i < 9; i++) {
        const u = (i / 8) * 2 - 1, x = u * w, l = 0.66 + t * 0.3 + (rnd() - 0.5) * 0.16 + (u < 0 ? 0.04 : -0.04);
        f.a.fillStyle = rgb([l, l, l]); f.b.fillStyle = yonRenk(u * 0.85, 0.5 + 0.25 * (1 - Math.abs(u)) + rnd() * 0.15, 1);
        for (const c of [f.a, f.b]) { c.beginPath(); c.moveTo(x * 0.1, y - yk); c.quadraticCurveTo(x * 0.7, y - yk * 0.3, x, y + 5 - Math.abs(u) * 5 + rnd() * 3); c.lineTo(x - (u || 0.2) * 9, y - 1); c.closePath(); c.fill(); }
      }
    }
  });
  ekle('selvi', 44, 124, 22, 116, KP, (f) => {
    f.cizgi([0, 0, 0, -10], '#5d4433', 4);
    for (let i = 0; i < 60; i++) { const t = i / 60, w = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 14, u = rnd() * 2 - 1, k = 0.62 + t * 0.3 + (rnd() - 0.5) * 0.16; f.a.fillStyle = rgb([k, k, k]); f.b.fillStyle = yonRenk(u * 0.9, 0.35 + rnd() * 0.3, 1); for (const c of [f.a, f.b]) { c.beginPath(); c.ellipse(u * w, -8 - t * 98, 4, 7, 0, 0, TAU); c.fill(); } }
  });
  for (let v = 0; v < 2; v++) ekle('cali_' + v, 60, 42, 30, 36, KP, (f) => {
    for (let i = 0; i < 26; i++) { const u = rnd() * 2 - 1, t = rnd(), k = 0.66 + t * 0.36, s = 5 + rnd() * 4; f.a.fillStyle = rgb([k, k, k * 0.94]); f.b.fillStyle = yonRenk(u * 0.8, 0.35 + t * 0.5, 1); for (const c of [f.a, f.b]) { c.beginPath(); c.ellipse(u * 19, -5 - t * (v ? 18 : 13) * (1 - u * u * 0.5), s, s * 0.8, 0, 0, TAU); c.fill(); } }
  });
  for (let v = 0; v < 3; v++) ekle('kaya_' + v, 66, 52, 32, 44, KP, (f) => {
    const t = ['#958b80', '#867f78', '#a2968a'][v], g = 16 + v * 5, h = 18 + v * 8;
    f.yuz([-g, 0, -g * 0.7, -h * 0.7, 0, -h, g * 0.2, -h * 0.4, -g * 0.1, 1], ton(t, 1.08), -0.55, 0.45); f.yuz([0, -h, g * 0.8, -h * 0.62, g, 0, -g * 0.1, 1, g * 0.2, -h * 0.4], ton(t, 0.86), 0.6, 0.35);
    f.elips(g * 0.9, -3, 6, 4, ton(t, 0.95), 0.4, 0.6, 0, 0.4); f.iz([-g * 0.6, -h * 0.64, 0, -h * 0.95], ton(t, 1.3), 1.6);
  });
  ekle('saz', 46, 54, 22, 48, KP, (f) => { for (let i = 0; i < 15; i++) { const x = -15 + i * 2.2, h = 20 + rnd() * 20, e = (rnd() - 0.5) * 12; const k = 0.7 + rnd() * 0.3; f.cizgi([x, 0, x + e * 0.4, -h * 0.6, x + e, -h], rgb([k, k, k * 0.9]), 1.9, e / 14, 0.4, 1); if (i % 4 === 1) f.cizgi([x + e, -h, x + e * 1.1, -h - 7], '#7a4d2e', 3.4, 0.2, 0.4); } });
  for (let v = 0; v < 3; v++) ekle('cicek_' + v, 46, 30, 22, 25, KP, (f) => { const r = ['#f0b6be', '#f4e08a', '#e9e4f2'][v]; for (let i = 0; i < 9; i++) { const x = -17 + rnd() * 34, y = -2 - rnd() * 6, h = 6 + rnd() * 7; f.iz([x, y, x, y - h], '#5d7a3c', 1.4); f.b.fillStyle = yonRenk(0, 0.6); f.b.fillRect(x - 1, y - h, 2, h); f.elips(x, y - h, 2.7, 2.5, r, 0, 0.8); f.elips(x, y - h, 0.9, 0.9, '#c97f2c', 0, 0.8); } });

  // ---- insanlar: 6 giysi, 2 biçim, pozlar. Kare başına 96 nokta.
  const TEN = ['#eabf97', '#d29a6c', '#b27a50', '#f1cfae', '#c78c60', '#dcaa7e'], SAC = ['#3b2a20', '#5a3a22', '#22201f', '#8a5a2c', '#6d6660', '#c08a42'];
  const insan = (f, c, v, poz) => {
    const giysi = RENKLER[c], ten = TEN[(c + v * 2) % 6], sac = SAC[(c * 2 + v * 3) % 6], koyu = ton(giysi, 0.72), bak = poz === 'bak' || poz === 'el1' || poz === 'el2';
    const ay = poz === 'yur1' ? 3.4 : poz === 'yur2' ? -3.4 : 0, zip = poz === 'el2' ? -3 : poz === 'yur1' || poz === 'yur2' ? -1 : 0;
    f.a.fillStyle = 'rgba(20,16,24,.28)'; f.a.beginPath(); f.a.ellipse(0, 0, 11, 3.6, 0, 0, TAU); f.a.fill(); f.b.fillStyle = yonRenk(0, 0.5); f.b.beginPath(); f.b.ellipse(0, 0, 11, 3.6, 0, 0, TAU); f.b.fill();
    f.cizgi([-3.6, -10 + zip, -4 + ay, -1], '#4a3527', 4.4, -0.2, 0.2); f.cizgi([3.6, -10 + zip, 4 - ay, -1], '#4a3527', 4.4, 0.3, 0.2);
    const el = (x0, y0, x1, y1, x2, y2) => { f.cizgi([x0, y0, x1, y1, x2, y2], koyu, 6.4, x2 > 0 ? 0.4 : -0.4, 0.4); f.cizgi([x0, y0, x1, y1, x2, y2], giysi, 4.6, x2 > 0 ? 0.4 : -0.4, 0.5); f.elips(x2, y2, 3.3, 3.3, ten, x2 > 0 ? 0.3 : -0.3, 0.6, 0, 0.4); };
    const Y = zip;
    // arkada kalan kollar
    if (poz === 'dur' || poz === 'saklan') { el(-7, -27 + Y, -11, -20 + Y, -10, -14 + Y); el(7, -27 + Y, 11, -20 + Y, 10, -14 + Y); }
    if (poz === 'yur1' || poz === 'yur2') { el(-7, -27 + Y, -11, -20, -11 - ay, -15); el(7, -27 + Y, 11, -20, 11 - ay, -15); }
    if (poz === 'el1') { el(-7, -27 + Y, -14, -34, -18, -46); el(7, -27 + Y, 14, -34, 20, -44); }
    if (poz === 'el2') { el(-7, -27 + Y, -14, -38, -12, -54); el(7, -27 + Y, 14, -38, 13, -54); }
    const alt = v ? 13.5 : 10.5;
    f.hacim((x) => { x.moveTo(-7.5, -30 + Y); x.quadraticCurveTo(0, -34 + Y, 7.5, -30 + Y); x.quadraticCurveTo(alt - 1, -18 + Y, alt, -8 + Y); x.quadraticCurveTo(0, -4.5 + Y, -alt, -8 + Y); x.quadraticCurveTo(-alt + 1, -18 + Y, -7.5, -30 + Y); }, [-alt, -34 + Y, alt * 2, 40], giysi);
    f.iz([-8.6, -19 + Y, 0, -17.6 + Y, 8.6, -19 + Y], koyu, 2.4); if (v) f.iz([-alt + 2, -9.5 + Y, 0, -7.4 + Y, alt - 2, -9.5 + Y], ton(giysi, 1.4), 1.6);
    if (poz === 'kaz') { f.cizgi([-13, -36, 14, -4], '#7b5838', 3, 0.3, 0.5); f.yuz([10, -9, 18, -7, 17, 2, 12, 2], '#9aa1a4', 0.3, 0.6); el(-7, -27, -8, -20, -3, -22); el(7, -27, 8, -20, 4, -15); }
    if (poz === 'bayrak') { f.cizgi([12, 0, 12, -66], '#6b4a31', 2.6, 0.3, 0.4); el(7, -27, 11, -26, 12, -25); el(-7, -27, -11, -20, -10, -14); f.elips(-11, -18, 6.4, 7.4, koyu, -0.3, 0.4, 0, 0.6); f.elips(-11, -18, 2.4, 2.8, '#e6d3a8', -0.3, 0.6); }
    // baş
    const by = -40 + Y;
    if (bak) {
      // yukarı bakan yüz: kocaman, seyirciye dönük
      f.kure(0, by - 1.5, 10.6, 10.4, sac); f.kure(0, by - 0.4 - 1.2, 9.4, 9.2, ten, 0, 0.3);
      f.b.fillStyle = yonRenk(0, 0.75); f.b.beginPath(); f.b.ellipse(0, by - 1.6, 8.6, 8.4, 0, 0, TAU); f.b.fill();
      for (const s of [-1, 1]) { f.a.fillStyle = '#fffaf0'; f.a.beginPath(); f.a.ellipse(s * 3.8, by - 3.4, 2.5, 2.9, 0, 0, TAU); f.a.fill(); f.a.fillStyle = '#241a16'; f.a.beginPath(); f.a.arc(s * 3.8, by - 4, 1.55, 0, TAU); f.a.fill(); f.a.fillStyle = 'rgba(224,112,90,.55)'; f.a.beginPath(); f.a.arc(s * 6, by + 0.6, 1.9, 0, TAU); f.a.fill(); }
      if (poz === 'bak') { f.a.fillStyle = '#6a2a22'; f.a.beginPath(); f.a.ellipse(0, by + 3, 1.7, 2.1, 0, 0, TAU); f.a.fill(); el(7, -27 + Y, 14, -34, 8.4, by - 6); el(-7, -27 + Y, -11, -20, -10, -14); }
      else { f.a.fillStyle = '#7c2f26'; f.a.beginPath(); f.a.arc(0, by + 1.6, 3.4, 0.1, Math.PI - 0.1); f.a.closePath(); f.a.fill(); }
    } else if (poz === 'saklan') {
      // başına sepet geçirmiş: "beni göremez"
      f.hacim((x) => { x.moveTo(-14, by + 9); x.quadraticCurveTo(-14, by - 13, 0, by - 14); x.quadraticCurveTo(14, by - 13, 14, by + 9); x.closePath(); }, [-14, by - 14, 28, 30], '#c79a55');
      for (let i = 0; i < 4; i++) f.iz([-13, by + 6 - i * 5, 13, by + 6 - i * 5], 'rgba(90,56,22,.55)', 1.4); for (let i = -2; i <= 2; i++) f.iz([i * 5, by + 8, i * 4, by - 11], 'rgba(90,56,22,.4)', 1.2);
      f.a.fillStyle = '#241a16'; for (const s of [-1, 1]) { f.a.beginPath(); f.a.arc(s * 3.4, by + 4.4, 1.5, 0, TAU); f.a.fill(); }
    } else {
      f.kure(0, by, 8.8, 9, ten); f.a.fillStyle = '#2b1e18'; for (const s of [-1, 1]) { f.a.beginPath(); f.a.arc(s * 3.1, by + 1.4, 1.25, 0, TAU); f.a.fill(); }
      f.hacim((x) => { x.moveTo(-9.4, by + 1); x.bezierCurveTo(-11, by - 13, 11, by - 13, 9.4, by + 1); x.quadraticCurveTo(5, by - 5, 0, by - 4.6); x.quadraticCurveTo(-5, by - 5, -9.4, by + 1); }, [-10, by - 11, 20, 18], sac);
      if ((c + v) % 3 === 0) { f.elips(0, by - 4.6, 13, 4.2, '#d9b368', 0, 0.8, 0, 0.5); f.hacim((x) => { x.moveTo(-7, by - 5); x.quadraticCurveTo(0, by - 17, 7, by - 5); x.closePath(); }, [-7, by - 14, 14, 12], '#e3c17c'); }
      else if ((c + v) % 3 === 1 && v) f.hacim((x) => { x.moveTo(-10.4, by + 4); x.bezierCurveTo(-13, by - 15, 13, by - 15, 10.4, by + 4); x.quadraticCurveTo(6, by - 5, 0, by - 5.4); x.quadraticCurveTo(-6, by - 5, -10.4, by + 4); }, [-12, by - 12, 24, 20], ton(giysi, 1.25));
    }
  };
  for (let c = 0; c < 6; c++) for (let v = 0; v < 2; v++) for (const poz of ['dur', 'yur1', 'yur2', 'bak', 'el1', 'el2'].concat(v ? ['saklan'] : ['kaz', 'bayrak'])) ekle('insan_' + c + '_' + v + '_' + poz, 52, 78, 26, 72, 96, (f) => insan(f, c, v, poz));

  // ---- hayvanlar (sağa bakar)
  for (let k = 0; k < 2; k++) {
    ekle('koyun_' + k, 60, 50, 28, 45, 96, (f) => { for (const x of [-10, -4, 6, 12]) f.cizgi([x, -10, x + (k ? 2 : -2) * (x > 0 ? 1 : -1), 0], '#3d322c', 3.2); for (let i = 0; i < 15; i++) { const u = rnd() * 2 - 1; f.kure(u * 14, -17 + (rnd() - 0.5) * 11, 6.4, 6, i % 3 ? '#f1ead9' : '#dfd5c0', 0, 0.12); } f.kure(19, -21 + k * 3, 5.6, 6, '#4a3d36'); f.elips(15, -23 + k * 3, 3, 2, '#4a3d36', -0.4, 0.5); });
    ekle('inek_' + k, 78, 60, 34, 54, 96, (f) => { for (const x of [-16, -9, 10, 16]) f.cizgi([x, -14, x + (k ? 2.4 : -2.4) * (x > 0 ? 1 : -1), 0], '#6b4630', 4); f.hacim((x) => { x.moveTo(-20, -30); x.quadraticCurveTo(0, -36, 19, -31); x.quadraticCurveTo(24, -20, 18, -12); x.quadraticCurveTo(0, -8, -18, -12); x.quadraticCurveTo(-24, -22, -20, -30); }, [-22, -35, 44, 34], '#f0e4d0'); f.elips(-8, -25, 8, 6, '#8d5233', -0.2, 0.6); f.elips(9, -20, 6, 5, '#8d5233', 0.3, 0.4); f.kure(27, -31 + k * 4, 7, 7.4, '#8d5233'); f.elips(31, -28 + k * 4, 4.4, 3.4, '#e2bfa4', 0.5, 0.3); f.cizgi([23, -38 + k * 4, 21, -43 + k * 4], '#efe2c8', 2.4); f.cizgi([30, -38 + k * 4, 33, -43 + k * 4], '#efe2c8', 2.4); f.cizgi([-20, -28, -25, -14], '#6b4630', 2); });
    ekle('keci_' + k, 60, 56, 28, 50, 96, (f) => { for (const x of [-10, -5, 7, 11]) f.cizgi([x, -12, x + (k ? 2 : -2) * (x > 0 ? 1 : -1), 0], '#5b4636', 3); f.hacim((x) => x.ellipse(0, -18, 15, 8.4, 0, 0, TAU), [-15, -27, 30, 20], '#b69a78'); f.cizgi([11, -20, 17, -29], '#b69a78', 7, 0.3, 0.5); f.kure(20, -31, 5.4, 5, '#a98a66'); f.cizgi([18, -35, 13, -42], '#e4d6ba', 2.2); f.cizgi([20, -25, 20, -21], '#efe6d2', 2); });
    ekle('esek_' + k, 84, 62, 38, 56, 96, (f) => { for (const x of [-14, -8, 9, 14]) f.cizgi([x, -14, x + (k ? 3 : -3) * (x > 0 ? 1 : -1), 0], '#5e554e', 3.8); f.hacim((x) => x.ellipse(0, -21, 18, 9.6, 0, 0, TAU), [-18, -31, 36, 24], '#8f857b'); f.cizgi([15, -24, 23, -36], '#8f857b', 9, 0.4, 0.5); f.kure(27, -38, 7.4, 5.4, '#9c9187'); f.cizgi([22, -42, 19, -51], '#8f857b', 3.6); f.dik(-13, -38, 13, 15, '#a8462f', -0.2, 0.5); f.dik(1, -36, 11, 13, '#c79a45', 0.3, 0.5); });
  }
  for (let k = 0; k < 3; k++) ekle('kus_' + k, 48, 40, 24, 20, 96, (f) => { const h = [-13, -2, 9][k]; for (const s of [-1, 1]) f.yuz([0, -1, s * 9, h * 0.75 - 2, s * 20, h, s * 9, h * 0.6 + 4], '#f4efe4', s * 0.4, 0.7, 0, 0.15); f.elips(0, 0, 3.4, 7, '#fbf7ee', 0, 0.8); for (const s of [-1, 1]) f.elips(s * 18.6, h, 2.4, 1.6, '#4a4a52', 0, 0.6); });

  // ---- tekneler (sağa), balon, bayrak, oltacı
  for (let v = 0; v < 3; v++) ekle('tekne_' + v, 116, 118, 52, 100, 72, (f) => {
    const g = v === 2 ? 44 : 33, ye = ['#f1e6cf', '#d98a4a', '#efe0c0'][v], go = ['#8a4a30', '#3f6c7d', '#7a5136'][v];
    f.cizgi([-2, -14, -2, v === 2 ? -88 : -70], '#5e4230', 3, 0, 0.4);
    if (v === 2) { f.cizgi([20, -14, 20, -70], '#5e4230', 2.6); f.hacim((x) => { x.moveTo(22, -66); x.quadraticCurveTo(44, -44, 40, -20); x.lineTo(22, -20); x.closePath(); }, [18, -70, 26, 60], ye); }
    f.hacim((x) => { x.moveTo(0, v === 2 ? -84 : -67); x.quadraticCurveTo(30, -46, 24, -20); x.lineTo(0, -19); x.closePath(); }, [-6, -84, 34, 80], ye);
    f.hacim((x) => { x.moveTo(-4, v === 2 ? -80 : -60); x.quadraticCurveTo(-26, -38, -24, -20); x.lineTo(-4, -19); x.closePath(); }, [-26, -80, 30, 80], ton(ye, 0.9));
    f.iz([2, -34, 25, -34], RENKLER[[0, 5, 1][v]], 4);
    f.hacim((x) => { x.moveTo(-g, -15); x.lineTo(g + 5, -17); x.quadraticCurveTo(g - 6, 1, g - 16, 2); x.lineTo(-g + 9, 2); x.quadraticCurveTo(-g, -5, -g, -15); }, [-g, -18, g * 2 + 6, 26], go);
    f.iz([-g, -14, g + 4, -16], '#efdcb4', 2.6); f.iz([-g + 4, -6, g - 5, -7], 'rgba(30,16,10,.35)', 1.6);
    f.kure(-16, -22, 4.6, 5, '#d9a77c'); f.hacim((x) => x.rect(-21, -18, 10, 6), [-21, -20, 10, 14], '#33618f');
    f.cizgi([-g + 2, -16, -g + 2, -28], '#5e4230', 2); f.elips(-g + 2, -30, 3.6, 4, '#ffd98a', 0, 0.4, 1);
  });
  for (let v = 0; v < 4; v++) ekle('balon_' + v, 96, 136, 48, 128, KP, (f) => {
    const r1 = ['#b8432f', '#33618f', '#d9a02c', '#2f8069'][v], r2 = '#f3e6c8';
    f.iz([-22, -50, -8, -20], '#5a4030', 1.4); f.iz([22, -50, 8, -20], '#5a4030', 1.4); f.iz([-6, -44, -4, -20], '#5a4030', 1.2); f.iz([6, -44, 4, -20], '#5a4030', 1.2);
    const D = (x) => { x.moveTo(0, -122); x.bezierCurveTo(48, -122, 48, -78, 14, -46); x.lineTo(-14, -46); x.bezierCurveTo(-48, -78, -48, -122, 0, -122); };
    f.hacim(D, [-37, -124, 74, 84], r1); f.a.save(); f.a.beginPath(); D(f.a); f.a.clip();
    f.a.fillStyle = r2; for (const [x, w] of [[-24, 9], [0, 12], [24, 9]]) { f.a.beginPath(); f.a.ellipse(x, -86, w * 0.62, 46, 0, 0, TAU); f.a.fill(); }
    f.a.fillStyle = 'rgba(40,20,20,.2)'; f.a.fillRect(-40, -62, 80, 5); f.a.restore();
    f.b.save(); f.b.beginPath(); D(f.b); f.b.clip(); f.b.globalAlpha = 0.5; f.b.restore();
    f.dik(-9, -20, 18, 13, '#9a6b3f', 0, 0.2); f.iz([-9, -16, 9, -16], '#c99a5e', 1.4); f.dik(-10, -22, 20, 4, '#b98a52', 0, 0.7); f.elips(0, -38, 3.2, 5, '#ffcf7a', 0, 0.4, 1);
    f.kure(-3, -26, 3.4, 3.6, '#e3b48a'); f.kure(4, -25, 3.2, 3.4, '#b27a50');
  });
  for (let c = 0; c < 6; c++) for (let k = 0; k < 2; k++) ekle('bayrak_' + c + '_' + k, 58, 96, 8, 90, KP, (f) => { f.cizgi([0, 0, 0, -84], '#5e4230', 3, 0, 0.4); const d = k ? 4 : -4; f.hacim((x) => { x.moveTo(1, -83); x.quadraticCurveTo(14, -83 + d, 24, -80); x.quadraticCurveTo(34, -77 - d, 42, -74); x.lineTo(32, -66 - d * 0.4); x.lineTo(42, -56); x.quadraticCurveTo(28, -58 - d, 20, -56); x.quadraticCurveTo(10, -54 + d, 1, -55); x.closePath(); }, [-6, -92, 56, 60], RENKLER[c]); f.elips(16, -69, 5, 5, c === 5 ? '#b8432f' : '#f3e6c8', 0.1, 0.4); f.elips(0, -86, 3, 3, '#e0b352', 0, 0.7); });
  ekle('ates', 56, 72, 28, 64, KP, (f) => { const A = (r, k, em) => f.hacim((x) => { x.moveTo(0, -56 * k); x.bezierCurveTo(6 * k, -40 * k, 20 * k, -26 * k, 15 * k, -8 * k); x.quadraticCurveTo(8 * k, 0, 0, 0); x.quadraticCurveTo(-9 * k, 0, -15 * k, -9 * k); x.bezierCurveTo(-18 * k, -22 * k, -6 * k, -30 * k, 0, -56 * k); }, [-20, -56, 40, 56], r, 1, 0); A('#e2572a', 1); A('#f59a37', 0.74); A('#ffe08a', 0.44); });
  ekle('odun', 50, 30, 24, 24, KP, (f) => { f.cizgi([-14, 0, 12, -7], '#5b3b27', 6, 0, 0.5); f.cizgi([14, 0, -12, -8], '#6d4830', 6, 0, 0.5); for (const x of [-18, -8, 4, 16]) f.elips(x, 1, 4.4, 3.4, '#8f867a', 0, 0.6, 0, 0.4); });

  // ---- ışık ve buğu damgaları (yalnız renk)
  const damga = (ad, n, ciz) => ekle(ad, n, n, n / 2, n / 2, n, (f) => ciz(f.a, n / 2));
  damga('isik', 128, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.62)'); g.addColorStop(0.35, 'rgba(255,255,255,.2)'); g.addColorStop(0.7, 'rgba(255,255,255,.045)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
  damga('nokta', 32, (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); });
  damga('halka', 128, (x, r) => { x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(0, 0, r - 8, 0, TAU); x.stroke(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, r - 8, 0, TAU); x.stroke(); });
  damga('duman', 96, (x, r) => { for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = rnd() * r * 0.42, s = r * (0.3 + rnd() * 0.26), px = Math.cos(a) * d, py = Math.sin(a) * d; const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); } });
  ekle('isin', 256, 64, 0, 32, KP, (f) => { const x = f.a; for (let i = 0; i < 256; i += 2) { const t = i / 256, h = 3 + t * 28, al = Math.pow(1 - t, 1.5) * 0.9; const g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + al + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(i, -h, 2, h * 2); } });
  for (let v = 0; v < 2; v++) ekle('bulut_' + v, 300, 150, 150, 75, 40, (f) => { const x = f.a; for (let i = 0; i < 46; i++) { const u = rnd() * 2 - 1, px = u * 95, py = (rnd() - 0.5) * 54 * (1 - u * u * 0.7), s = 24 + rnd() * 26 * (1 - Math.abs(u) * 0.5), g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(0.55, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-150, -75, 300, 150); } });
  ekle('cizgi', 64, 16, 32, 8, KP, (f) => { const x = f.a, g = x.createLinearGradient(-32, 0, 32, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -2, 64, 4); });
  S._son = cy + raf;
  return { A, B, S };
}

// ------------------------------------------------------------------ günün ışığı
// gun/ay: doğrudan ışık, ort: gök ışığı, d1..d3: sığdan derine deniz, sis: sabah buğusu
const GUNLUK = [
  { s: 0, gun: [0, 0, 0], ort: [0.125, 0.172, 0.275], ay: 1, d1: [0.055, 0.185, 0.235], d2: [0.026, 0.115, 0.180], d3: [0.012, 0.054, 0.110], sis: [0.20, 0.28, 0.40], sm: 0.10, gece: 1 },
  { s: 4.7, gun: [0, 0, 0], ort: [0.130, 0.176, 0.285], ay: 0.9, d1: [0.065, 0.195, 0.250], d2: [0.028, 0.100, 0.165], d3: [0.013, 0.045, 0.095], sis: [0.26, 0.32, 0.46], sm: 0.22, gece: 1 },
  { s: 5.7, gun: [0.12, 0.06, 0.07], ort: [0.20, 0.20, 0.32], ay: 0.5, d1: [0.24, 0.32, 0.38], d2: [0.10, 0.17, 0.26], d3: [0.05, 0.09, 0.18], sis: [0.58, 0.47, 0.56], sm: 0.6, gece: 0.8 },
  { s: 6.5, gun: [1.05, 0.52, 0.32], ort: [0.40, 0.36, 0.47], ay: 0.1, d1: [0.66, 0.50, 0.49], d2: [0.33, 0.31, 0.40], d3: [0.14, 0.19, 0.32], sis: [0.97, 0.68, 0.62], sm: 0.95, gece: 0.46 },
  { s: 7.3, gun: [1.30, 0.82, 0.48], ort: [0.47, 0.45, 0.52], ay: 0, d1: [0.84, 0.76, 0.64], d2: [0.32, 0.60, 0.62], d3: [0.13, 0.41, 0.51], sis: [1.0, 0.80, 0.70], sm: 0.78, gece: 0.17 },
  { s: 8.7, gun: [1.06, 0.84, 0.57], ort: [0.49, 0.52, 0.56], ay: 0, d1: [0.52, 0.83, 0.74], d2: [0.13, 0.58, 0.62], d3: [0.05, 0.39, 0.50], sis: [1.0, 0.92, 0.83], sm: 0.20, gece: 0.02 },
  { s: 11, gun: [0.78, 0.71, 0.56], ort: [0.48, 0.54, 0.58], ay: 0, d1: [0.42, 0.80, 0.72], d2: [0.09, 0.55, 0.61], d3: [0.045, 0.325, 0.450], sis: [0.95, 0.97, 0.96], sm: 0.05, gece: 0 },
  { s: 15, gun: [0.80, 0.70, 0.52], ort: [0.48, 0.53, 0.57], ay: 0, d1: [0.44, 0.79, 0.70], d2: [0.10, 0.53, 0.58], d3: [0.045, 0.315, 0.435], sis: [0.96, 0.95, 0.90], sm: 0.05, gece: 0 },
  { s: 17.6, gun: [1.0, 0.70, 0.40], ort: [0.44, 0.44, 0.49], ay: 0, d1: [0.60, 0.68, 0.57], d2: [0.17, 0.42, 0.47], d3: [0.06, 0.24, 0.36], sis: [1.0, 0.84, 0.66], sm: 0.12, gece: 0.02 },
  { s: 19, gun: [1.40, 0.70, 0.30], ort: [0.46, 0.38, 0.47], ay: 0, d1: [0.80, 0.50, 0.38], d2: [0.34, 0.29, 0.39], d3: [0.11, 0.15, 0.29], sis: [1.0, 0.60, 0.44], sm: 0.26, gece: 0.34 },
  { s: 19.8, gun: [0.72, 0.28, 0.18], ort: [0.31, 0.27, 0.41], ay: 0.15, d1: [0.42, 0.32, 0.39], d2: [0.17, 0.18, 0.31], d3: [0.06, 0.09, 0.20], sis: [0.60, 0.40, 0.50], sm: 0.24, gece: 0.68 },
  { s: 20.8, gun: [0, 0, 0], ort: [0.135, 0.165, 0.275], ay: 0.65, d1: [0.10, 0.23, 0.30], d2: [0.04, 0.115, 0.19], d3: [0.02, 0.05, 0.11], sis: [0.26, 0.30, 0.45], sm: 0.14, gece: 0.94 },
  { s: 22, gun: [0, 0, 0], ort: [0.125, 0.172, 0.275], ay: 1, d1: [0.055, 0.185, 0.235], d2: [0.026, 0.115, 0.180], d3: [0.012, 0.054, 0.110], sis: [0.20, 0.28, 0.40], sm: 0.10, gece: 1 },
  { s: 24, gun: [0, 0, 0], ort: [0.125, 0.172, 0.275], ay: 1, d1: [0.055, 0.185, 0.235], d2: [0.026, 0.115, 0.180], d3: [0.012, 0.054, 0.110], sis: [0.20, 0.28, 0.40], sm: 0.10, gece: 1 }
];
// yanan pencere oranı
const PENCERE = [[0, 0.80], [1.5, 0.70], [4, 0.58], [5.6, 0.66], [6.4, 0.62], [7.2, 0.36], [8, 0.12], [8.6, 0], [17.4, 0], [18.4, 0.22], [19.4, 0.70], [20.6, 1], [22.6, 0.96], [24, 0.80]];
const egri = (T, s) => { for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return kar(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };

function gununIsigi(saat) {
  const s = ((saat % 24) + 24) % 24; let i = 1; while (i < GUNLUK.length - 1 && GUNLUK[i].s < s) i++;
  const a = GUNLUK[i - 1], b = GUNLUK[i], t = kis((s - a.s) / (b.s - a.s), 0, 1), o = {};
  for (const k of ['gun', 'ort', 'd1', 'd2', 'd3', 'sis']) o[k] = karis(a[k], b[k], t);
  for (const k of ['ay', 'sm', 'gece']) o[k] = kar(a[k], b[k], t);
  // güneş doğudan (sağdan) doğar, güneyden geçer, batıda batar
  const g = kis((s - 6.1) / 13.6, 0.02, 0.98) * Math.PI, gz = 0.13 + Math.sin(g) * 0.92, gx = Math.cos(g) * 0.95, gy = 0.16 + 0.34 * Math.sin(g);
  const gl = Math.hypot(gx, gy, gz); o.gunYon = [gx / gl, gy / gl, gz / gl];
  // ay kuzeyde, yavaşça doğudan batıya
  const m = kesir((s - 19.5) / 24) * 24 / 11.5, mx = kar(0.62, -0.62, kis(m, 0, 1)), my = -0.52, mz = 0.72, ml = Math.hypot(mx, my, mz);
  o.ayYon = [mx / ml, my / ml, mz / ml]; o.ayX = 0.5 + kar(0.36, -0.36, kis(m, 0, 1));
  o.pencere = egri(PENCERE, s); o.saat = s; o.gunX = 0.5 + 0.44 * Math.cos(kis((s - 6.1) / 13.6, 0, 1) * Math.PI); o.gunG = yum(5.9, 6.9, s) * yum(19.9, 19.1, s) * (0.55 + 0.45 * Math.abs(o.gunX - 0.5) / 0.44);
  o.sfkG = Math.max(yum(5.3, 6.7, s) * yum(9.8, 6.9, s), yum(17.0, 19.0, s) * yum(20.7, 19.5, s)) * 0.72;
  o.sfk = s < 13 ? karis([0.93, 0.52, 0.52], [1.0, 0.77, 0.62], yum(6.2, 8.4, s)) : karis([1.0, 0.70, 0.42], [0.84, 0.36, 0.38], yum(18.4, 20, s));
  return o;
}

// ------------------------------------------------------------------ gölgelendiriciler
const GLSL_ORTAK = `
precision highp float;
uniform sampler2D uG,uLm;
uniform vec2 uHar,uEk;
uniform float uT,uGece,uSis,uKar,uBulut,uKurak,uFenG,uLmG,uVin;
uniform vec3 uGun,uGunR,uAy,uAyR,uOrt,uSisR;
uniform vec4 uMev;
uniform vec4 uNL[4];
uniform vec3 uNR[4];
uniform vec4 uFen[2];
vec2 don(vec2 p){return vec2(p.x*.80-p.y*.60,p.x*.60+p.y*.80);} // eksen izi kalmasın
float bulutG(vec2 p){
  float n=texture2D(uG,don(p)*.0115+vec2(uT*.0019,uT*.0006)).a*.55+texture2D(uG,don(don(p))*.0190+vec2(uT*.0024,-uT*.0003)).a*.45;
  return 1.-uBulut*smoothstep(.46,.74,n);
}
vec3 ekIsik(vec2 p){
  vec3 L=texture2D(uLm,p/uHar).rgb*uLmG;
  for(int i=0;i<4;i++){vec2 q=p-uNL[i].xy;float k=max(0.,1.-dot(q,q)/(uNL[i].z*uNL[i].z+.001));L+=uNR[i]*(k*k*uNL[i].w);}
  for(int i=0;i<2;i++){vec2 q=p-uFen[i].xy;float r=length(q)+.001;float c=dot(q/r,uFen[i].zw);
    L+=vec3(1.,.86,.58)*(uFenG*smoothstep(.972,.9995,c)*smoothstep(34.,4.,r)*smoothstep(.2,1.6,r));}
  return L;
}
float sisM(vec2 p,float e){
  float n=texture2D(uG,don(p)*vec2(.0080,.0125)+vec2(uT*.0010,0.)).a*.60+texture2D(uG,(p+don(p))*vec2(.010,.017)-vec2(uT*.0017,uT*.0004)).a*.40;
  return clamp(uSis*(smoothstep(.36,.82,n)*.85+.08)*exp(-e*.50),0.,.72);
}
vec3 bitir(vec3 c){
  vec2 q=gl_FragCoord.xy/uEk-.5;
  c*=1.-uVin*dot(q,q)*1.25;
  return c+(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/160.;
}`;

const GLSL_SU = `
uniform vec3 uD1,uD2,uD3;
uniform vec4 uAyS;      // x: ekranda ay yolu, y: güç, z: gündüz ışıltısı
uniform vec2 uOkt;      // ayrıntı katmanı: frekans, geçiş
uniform vec4 uSfk;      // alacakaranlık yansıması: renk ve güç; uAyS.w güneş yolunun ekrandaki yeri
float suN(vec2 p,vec2 s,vec2 v){return mix(texture2D(uG,p*s*uOkt.x+v*uT).g,texture2D(uG,p*s*uOkt.x*2.+v*uT).g,uOkt.y);}
// ay yolu ve güneş yolu: enine uzayan ince çizgiler, yalnız yolun içinde
vec3 pirilti(vec2 p,out float bant){
  float a=suN(p,vec2(.050,.20),vec2(.0045,.010)),b=suN(p+7.3,vec2(.063,.255),vec2(-.0052,.0075));
  bant=a*.5+b*.5;
  vec2 f=gl_FragCoord.xy/uEk; float en=uEk.x/uEk.y*1.9;
  float x=(f.x-uAyS.x)*en,g=.17+.10*(1.-f.y);
  float yol=exp(-x*x/(g*g))*(.42+.58*smoothstep(.0,1.,f.y)),genis=exp(-x*x/(g*g*7.));
  float e=.660-yol*.150-genis*.030,s=smoothstep(e,e+.075,bant);
  vec3 c=mix(uAyR,vec3(dot(uAyR,vec3(.36)))*vec3(1.05,1.02,.95),.45)*(s*(yol*1.45+genis*.17)+yol*.075)*uAyS.y;
  float gx=(f.x-uAyS.w)*en,gy=exp(-gx*gx/.030)*(.35+.65*f.y);
  c+=vec3(1.,.94,.82)*(smoothstep(.665-gy*.075,.735-gy*.075,bant)*gy*.80+gy*gy*.05)*uAyS.z;
  return c;
}`;

const V_DENIZ = `attribute vec2 aP;uniform vec4 uKam;varying vec2 vP;void main(){vP=vec2(aP.x/uKam.z+uKam.x,-aP.y/uKam.w+uKam.y);gl_Position=vec4(aP,.99,1.);}`;
const F_DENIZ = GLSL_ORTAK + GLSL_SU + `
varying vec2 vP;
uniform sampler2D uT1;
void main(){
  vec2 p=vP,uv=p/uHar;
  vec4 m=texture2D(uT1,clamp(uv,.002,.998));
  float df=(m.r-.5)*3.,dk=(m.g-.5)*24.,d=mix(df,dk,smoothstep(.9,1.35,abs(dk)));
  vec2 dis=max(vec2(0.),max(-p,p-uHar)); d-=length(dis);
  if(d>.35){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec4 n1=texture2D(uG,don(p)*.026),n2=texture2D(uG,p*.17+vec2(uT*.002,0.));
  float k=clamp(-d*.080+(n1.a-.5)*.22,0.,1.);
  vec3 c=mix(uD1,uD2,smoothstep(.03,.34,k)); c=mix(c,uD3,smoothstep(.26,.95,k));
  // kabarma: geniş, yatay soluklar
  float s=texture2D(uG,(p+.35*don(p))*vec2(.0055,.0140)+vec2(uT*.0010,uT*.0018)).a,s2=texture2D(uG,p*vec2(.017,.085)+vec2(-uT*.0014,uT*.0050)).a;
  c*=.88+.17*s+.10*s2;
  float bant; vec3 pr=pirilti(p,bant);
  c*=.975+.05*smoothstep(.36,.66,bant);
  float bg=bulutG(p); c*=mix(1.,bg,.30);
  // sığda su ağı
  c+=uD1*(.30*smoothstep(-3.4,-.3,d)*smoothstep(.20,.02,texture2D(uG,p*.075*vec2(1.,1.25)+(n2.rg-.5)*.05+uT*.0012).b));
  if(uSfk.a>.005){ // alçak güneşin göğü suya yumuşakça yayılır
    vec2 f=gl_FragCoord.xy/uEk; float yn=mix(1.-f.x,f.x,step(.5,uAyS.w));
    float a=smoothstep(-.05,1.15,yn*.92+(f.y-.5)*.34+(s-.5)*.4)*uSfk.a; c=c*(1.-a*.55)+uSfk.rgb*(.92+.14*s2)*a*.80;
  }
  c+=pr*mix(.25,1.,smoothstep(-.4,-2.2,d))*bg;
  // kıyıya yürüyen köpük
  vec3 kopR=uOrt*1.15+uGunR*.42+uAyR*.62;
  float nk=n2.g*.6+n1.g*.4;
  float faz=fract(d*.78-uT*.105+n1.r*2.4), dl=smoothstep(.62,.97,faz)*smoothstep(1.,.985,faz);
  float dant=smoothstep(.40,.60,nk+.12*smoothstep(-1.6,-.3,d));
  float kop=dl*dant*smoothstep(-3.1,-.5,d)*.62;
  kop+=smoothstep(-.42,-.06,d+(nk-.5)*.42+sin(uT*.55+n1.r*16.)*.10)*.85;
  c=mix(c,kopR,clamp(kop,0.,.9));
  // köy ışıklarının suda uzayan yansıması
  if(d>-7.&&uLmG>.01){
    vec3 L=vec3(0.); float tit=(bant-.5);
    for(int i=0;i<6;i++){float o=.25+float(i)*.62; vec2 q=p+vec2(tit*(.5+o*.75),-o); L+=texture2D(uLm,q/uHar).rgb*(1.-float(i)*.135);}
    c+=L*uLmG*(.05+.62*smoothstep(.44,.62,bant))*.52*smoothstep(-7.,-1.,d);
  }
  c+=(uD1*.8+.05)*ekIsik(p)*(.55+.9*smoothstep(.45,.62,bant));
  c=mix(c,uSisR,sisM(p,0.)*mix(.30,.90,smoothstep(-5.,0.,d)));
  gl_FragColor=vec4(bitir(c),1.);
}`;

const V_ARAZI = `attribute vec3 aP;uniform vec4 uKam;varying vec2 vP;varying float vE;
void main(){vP=aP.xy;vE=aP.z;gl_Position=vec4((aP.x-uKam.x)*uKam.z,-(aP.y-aP.z-uKam.y)*uKam.w,.9-(aP.y+80.)/280.*1.8,1.);}`;
const F_ARAZI = GLSL_ORTAK + GLSL_SU + `
varying vec2 vP;varying float vE;
uniform sampler2D uT1,uT2,uT3,uBo,uYz;
uniform vec4 uYr; uniform float uYa,uPx;
vec3 mv(vec3 a,vec3 b,vec3 c,vec3 d){return a*uMev.x+b*uMev.y+c*uMev.z+d*uMev.w;}
void main(){
  vec2 p=vP,uv=p/uHar;
  vec4 m=texture2D(uT1,uv);
  float d=(m.r-.5)*3.,kap=smoothstep(-uPx*.7,uPx*.7,d);
  if(kap<.02)discard;
  vec4 nh=texture2D(uT2,uv),w=texture2D(uT3,uv); vec3 bo=texture2D(uBo,uv).rgb;
  vec4 g1=texture2D(uG,p*.037),g2=texture2D(uG,p*.19);
  float ince=mix(texture2D(uG,p*.11*uOkt.x).g,texture2D(uG,p*.22*uOkt.x).g,uOkt.y);
  vec3 n; n.xy=(nh.rg-.5)*2.; n.z=sqrt(max(.04,1.-dot(n.xy,n.xy)));
  // çayır: iki tonlu, mevsimle dönen
  float leke=smoothstep(.36,.64,g1.r*.6+g2.r*.4);
  vec3 ot=mix(mv(vec3(.43,.58,.28),vec3(.40,.53,.24),vec3(.60,.49,.24),vec3(.50,.49,.40)),
              mv(vec3(.60,.70,.36),vec3(.63,.64,.33),vec3(.74,.56,.27),vec3(.60,.57,.47)),leke);
  ot=mix(ot,vec3(.74,.64,.38),uKurak*(.45+.4*g2.r));
  ot*=.84+.32*ince;
  // ilkbahar çiçekleri
  float cc=smoothstep(.71,.76,g2.g)*uMev.x*smoothstep(.45,.6,g1.g);
  ot=mix(ot,mix(vec3(.96,.74,.78),vec3(.98,.92,.62),step(.4,g2.b)),cc*.75);
  vec3 alt=mv(vec3(.33,.45,.23),vec3(.26,.38,.18),vec3(.50,.35,.18),vec3(.44,.40,.34))*(.82+.36*ince);
  vec3 alb=mix(ot,alt,smoothstep(.22,.62,w.r+(g2.r-.5)*.3));
  // kaya
  float dik=1.-n.z,kaya=smoothstep(.54,.88,w.g+(g2.r-.5)*.42+(w.b-.30)*.7)+smoothstep(.26,.44,dik+(ince-.5)*.12)*.95; kaya=clamp(kaya,0.,1.);
  float kat=texture2D(uG,vec2(p.x*.05+g2.r*.05,vE*.34)).g;
  vec3 kr=mix(vec3(.33,.30,.31),vec3(.64,.56,.49),smoothstep(.25,.80,kat*.55+ince*.45));
  alb=mix(alb,kr,kaya);
  // kum ve ıslak kenar
  float kum=smoothstep(.34,.56,m.a+(g2.r-.5)*.22);
  vec3 kr2=mix(vec3(.87,.75,.54),vec3(.95,.86,.67),g1.g*.6+ince*.4);
  float dal=sin(uT*.55+texture2D(uG,p*.045).r*16.)*.10;
  float islak=smoothstep(.95,.18,d+(g2.r-.5)*.35+dal);
  kr2=mix(kr2,vec3(.57,.46,.34),islak*.72);
  alb=mix(alb,kr2,kum*(1.-kaya*.6));
  // çiğnenmiş toprak ve yollar
  float yol=smoothstep(.30,.52,bo.r+(g2.g-.5)*.20+(ince-.5)*.10);
  vec3 tp=mix(vec3(.66,.53,.36),vec3(.80,.68,.48),ince);
  alb=mix(alb,tp,yol*.86*(1.-kum*.5));
  alb=mix(alb,vec3(.20,.17,.16)*(.8+.5*ince),smoothstep(.2,.7,bo.b)*.75);
  // kar
  float dag=smoothstep(.60,.72,w.b+(g2.r-.5)*.26+(ince-.5)*.12)*.95;
  float karM=smoothstep(.10,.34,uKar*1.22-.10-dik*1.15-(g1.r*.45+g2.r*.55)*.62*(1.2-uKar)-yol*.42-kum*(.30+islak*.6));
  karM=max(karM,dag*smoothstep(.66,.38,dik));
  alb=mix(alb,vec3(.90,.93,.97)*(.93+.10*ince),karM);
  // kum yazısı: kazılmış oyuk, kenarında yığıntı
  vec2 yq=(p-uYr.xy)/uYr.zw;
  if(uYa>.001&&yq.x>0.&&yq.x<1.&&yq.y>0.&&yq.y<1.){
    vec4 y0=texture2D(uYz,yq); vec2 e=vec2(.0032,.0032*uYr.z/uYr.w);
    float ac=smoothstep(0.,.03,uYa*1.04-yq.x+(g2.g-.5)*.02);
    float gx=texture2D(uYz,yq+vec2(e.x,0.)).r-texture2D(uYz,yq-vec2(e.x,0.)).r,gy=texture2D(uYz,yq+vec2(0.,e.y)).r-texture2D(uYz,yq-vec2(0.,e.y)).r;
    float yx=texture2D(uYz,yq+vec2(e.x,0.)).g-texture2D(uYz,yq-vec2(e.x,0.)).g,yy=texture2D(uYz,yq+vec2(0.,e.y)).g-texture2D(uYz,yq-vec2(0.,e.y)).g;
    n.xy+=vec2(gx-yx*.7,gy-yy*.7)*1.5*ac; n=normalize(n);
    alb=mix(alb,vec3(.98,.91,.75),y0.g*(1.-y0.r)*.55*ac);
    alb=mix(alb,vec3(.30,.215,.15)*(.85+.3*ince),smoothstep(.12,.72,y0.r)*.93*ac);
    karM*=1.-y0.r*ac;
  }
  // tatlı su
  float ft=(m.b-.5)*3.-uKurak*.14,su=smoothstep(-uPx*1.2,uPx*1.2,ft);
  alb*=1.-.26*smoothstep(-.34,-.02,ft)*(1.-su);
  float bant=0.; vec3 pr=vec3(0.);
  // ışık
  float bg=bulutG(p);
  float ufuk=mix(nh.a,nh.b,smoothstep(-.2,.2,uGun.x))*1.6,egim=uGun.z/max(.08,length(uGun.xy));
  float acik=smoothstep(-.10,.10,egim-ufuk*abs(uGun.x)/max(.08,length(uGun.xy)));
  vec3 isik=uOrt*(.52+.48*w.a)*(.72+.28*n.z)+uGunR*(max(0.,dot(n,uGun))*1.12*acik*bg)+uAyR*(max(0.,dot(n,uAy))*mix(.55,1.,w.a)*mix(.45,1.,bg));
  vec3 ek=ekIsik(p);
  vec3 c=alb*(isik+ek*(.75+.35*n.z));
  if(su>.01){
    pr=pirilti(p*2.6,bant);
    vec3 s=mix(uD1*.92,uD2,smoothstep(.05,1.1,ft+(g2.r-.5)*.3));
    s*=.82+.42*smoothstep(.36,.66,bant); s*=mix(1.,bg,.4);
    s+=pr*1.05+uAyR*uAyS.y*.16*smoothstep(.56,.70,bant)+uGunR*.16*smoothstep(.57,.68,bant);
    vec3 L=vec3(0.);
    for(int i=0;i<4;i++){float o=.2+float(i)*.5;L+=texture2D(uLm,(p+vec2((bant-.5)*(.4+o*.6),-o))/uHar).rgb*(1.-float(i)*.2);}
    s+=L*uLmG*(.05+.55*smoothstep(.44,.62,bant))*.55+uD1*ek;
    // buz: göl kenarından içeri
    float buz=smoothstep(.0,.10,uKar*1.20-ft-(g2.g-.5)*.55-.16);
    vec3 br=vec3(.76,.85,.91)*(.90+.16*ince)-smoothstep(.07,.0,texture2D(uG,p*.09).b)*.16;
    s=mix(s,br*(isik+ek),buz*.93);
    s=mix(s,(uOrt*1.1+uGunR*.4+uAyR*.4),smoothstep(.16,.0,ft+(ince-.5)*.10)*.32*(1.-buz));
    // köprü ya da geçit: yol suyun üstünde tahta
    vec3 th=mix(vec3(.45,.32,.21),vec3(.62,.46,.31),step(.5,fract((p.x+p.y)*2.6)))*(isik+ek);
    s=mix(s,th,smoothstep(.40,.52,bo.r+bo.g*0.));
    c=mix(c,s,su);
  }
  c=mix(c,uSisR,sisM(p,vE));
  gl_FragColor=vec4(bitir(c)*kap,kap);
}`;

const V_NESNE = `
attribute vec3 aA;attribute vec2 aK;attribute vec2 aU;attribute vec4 aP;attribute vec4 aC;
uniform vec4 uKam,uBoy,uMevV;uniform float uGolge,uTv,uKurV;uniform vec4 uGy;
varying vec2 vU;varying vec4 vP;varying vec4 vC;varying vec3 vA;varying float vY;
vec3 yaprak(float t,float r){
  vec3 il,ya,gu,ki; float q=fract(r*7.31),h=fract(r*3.17);
  if(t<1.5){
    il=q<.20?vec3(1.,.72,.77):q<.32?vec3(1.,.95,.90):mix(vec3(.58,.74,.28),vec3(.72,.82,.36),h);
    ya=mix(vec3(.30,.48,.18),vec3(.48,.60,.24),h);
    gu=q<.36?mix(vec3(.80,.32,.12),vec3(.70,.22,.12),h):q<.75?mix(vec3(.94,.62,.18),vec3(.86,.48,.14),h):mix(vec3(.64,.54,.22),vec3(.78,.60,.24),h);
    ki=vec3(.52,.42,.34);
  }else if(t<2.5){
    il=mix(vec3(.24,.44,.26),vec3(.34,.52,.30),h);ya=mix(vec3(.18,.38,.24),vec3(.29,.46,.27),h);gu=mix(vec3(.24,.38,.22),vec3(.36,.42,.22),h);ki=mix(vec3(.20,.34,.28),vec3(.28,.40,.32),h);
  }else{
    il=mix(vec3(.50,.68,.28),vec3(.62,.74,.34),h);ya=mix(vec3(.62,.70,.26),vec3(.80,.74,.30),h);gu=mix(vec3(1.,.77,.30),vec3(.95,.66,.22),h);ki=vec3(.60,.50,.36);
  }
  vec3 c=il*uMevV.x+ya*uMevV.y+gu*uMevV.z+ki*uMevV.w;
  return mix(c,vec3(.72,.62,.34),uKurV*(t<1.5?.35:t<2.5?.12:.6));
}
void main(){
  float t=aP.x,b=t<.5?1.:t<2.5?uBoy.x:t<3.5?uBoy.y:t<4.5?uBoy.z:1.;
  vec2 k=aK*b; k.x+=sin(uTv*1.25+aA.x*1.9+aA.y*.7)*aP.w*max(0.,k.y);
  float y=aA.y; vec2 s;
  if(uGolge>.5){s=vec2(aA.x+k.x+uGy.x*k.y,aA.y-aA.z+uGy.y*k.y);y+=max(0.,uGy.y*k.y)+.2;}
  else{s=vec2(aA.x+k.x,aA.y-aA.z-k.y);y+=.35;}
  vU=aU;vP=aP;vC=aC;vA=vec3(aA.xy,aA.z);vY=k.y;
  if(t>.5&&t<2.5)vC.rgb*=yaprak(t,aP.y); if(t>4.5)vC.rgb*=yaprak(3.,aP.y);
  gl_Position=vec4((s.x-uKam.x)*uKam.z,-(s.y-uKam.y)*uKam.w,.9-(y+80.)/280.*1.8,1.);
}`;
const F_NESNE = GLSL_ORTAK + `
varying vec2 vU;varying vec4 vP;varying vec4 vC;varying vec3 vA;varying float vY;
uniform sampler2D uA,uB;
uniform float uGolgeF,uPen,uDu;
void main(){
  float t=vP.x; vec4 a=texture2D(uA,vU); vec4 gn=texture2D(uG,vU*9.+vA.xy*.13);
  bool ag=t>.5&&t<1.5;
  if(ag&&uMev.w+uMev.x*.0+uMev.z*.3>.02){
    // yapraklar tek tek dökülür, altından dallar çıkar
    float dok=uMev.w*1.25+uMev.z*.12; vec4 cb=texture2D(uA,vU+vec2(uDu,0.));
    a=mix(a,cb,smoothstep(gn.g-.06,gn.g+.06,dok*1.1-.10));
  }
  a*=vC.a;
  if(a.a<.30)discard;
  if(uGolgeF>.0){gl_FragColor=vec4(0.,0.,0.,uGolgeF*a.a);return;}
  vec3 alb=a.rgb*vC.a/a.a; vec4 nb=texture2D(uB,vU); nb.rgb/=max(nb.a,.02);
  float ms=nb.b; vec3 n=vec3(nb.r*2.-1.,0.,nb.g); n.y=sqrt(max(.03,1.-n.x*n.x*.85-n.z*n.z*.85)); n=normalize(n);
  float parl=0.;
  if(t>.5&&t<2.5)alb=mix(alb,alb*vC.rgb*1.16,smoothstep(.3,.7,ms));
  else if(t>4.5){alb=mix(alb,mix(alb,vec3(.66,.55,.40),vP.z)*mix(vC.rgb,vec3(1.),vP.z*.8),smoothstep(.3,.7,ms)*(1.-.0*vP.z));}
  else if(t>2.5&&t<3.5){
    alb*=vC.rgb; float pe=smoothstep(.45,.58,ms);
    if(vP.z>1.5)alb=mix(alb,vec3(.33,.40,.22),smoothstep(.45,.75,gn.r+nb.g*.25)*.75);                 // terk: yosun
    if(vP.z>.5){alb=mix(alb,vec3(.47,.36,.25)*(.8+.4*step(.5,fract(vU.y*340.))),pe);}                 // kapalı kepenk
    else parl=pe*smoothstep(.035,-.035,vP.y+(ms-.8)*.55-uPen);
  }else alb*=vC.rgb;
  alb*=.92+.16*gn.g;
  float kr=0.; if(t<3.5||t>4.5){kr=smoothstep(.50,.74,nb.g+(gn.r-.5)*.36)*smoothstep(.35,.85,uKar)*(t<.5?0.:1.); if(ag)kr*=.75; alb=mix(alb,vec3(.93,.95,.99),kr*(1.-parl));}
  float bg=bulutG(vA.xy);
  vec3 isik=uOrt*(.80+.28*n.z)+uGunR*(max(0.,dot(n,uGun))*1.12+.30)*bg+uAyR*(max(0.,n.z*uAy.z*.95+n.x*uAy.x*.75)*mix(.5,1.,bg)+.05);
  isik*=mix(.74,1.,smoothstep(-.02,.45,vY));
  vec3 ek=ekIsik(vA.xy+vec2(0.,.15));
  vec3 c=alb*(isik+ek*(.62+.25*n.y));
  if(t>3.5&&t<4.5)c+=alb*vec3(1.05,.70,.36)*vP.z;
  if(t<.5)c=mix(c,alb*1.15,smoothstep(.6,.9,ms)*max(uGece,.25));
  c=mix(c,mix(vec3(1.,.63,.25),vec3(1.,.86,.55),gn.g)*1.12,parl);
  c=mix(c,uSisR,sisM(vA.xy,vA.z+max(0.,vY)*.9)*(1.-parl*.7));
  gl_FragColor=vec4(bitir(c)*a.a,a.a);
}`;

const V_BASIT = `attribute vec2 aP;attribute vec2 aU;attribute vec4 aC;attribute float aE;varying vec2 vU;varying vec4 vC;varying float vE;uniform vec2 uE2;
void main(){vU=aU;vC=aC;vE=aE;gl_Position=vec4(aP.x/uE2.x*2.-1.,1.-aP.y/uE2.y*2.,-.95,1.);}`;
const F_BASIT = `precision mediump float;varying vec2 vU;varying vec4 vC;varying float vE;uniform sampler2D uA;
void main(){vec4 t=texture2D(uA,vU);gl_FragColor=vec4(t.rgb*vC.rgb*vC.a,t.a*vC.a*(1.-vE));}`;

// ------------------------------------------------------------------ kum harfleri
// Tek çizgilik harfler; birim ızgara: genişlik ~4, boy 6 (y aşağı). Şapka ve kuyruklar dışarı taşar.
const HARF = {
  A: [4, 'M0 6L2 0L4 6M.75 4H3.25'], B: [3.8, 'M0 0V6M0 0H1.8C4 0 4 2.8 1.8 2.8H0M1.8 2.8C4.6 2.8 4.6 6 1.8 6H0'], C: [3.8, 'M3.8 1C3 -.4 0 -.5 0 3C0 6.5 3 6.4 3.8 5'],
  D: [4, 'M0 0V6M0 0H1.4C5 0 5 6 1.4 6H0'], E: [3.3, 'M3.3 0H0V6H3.3M0 2.9H2.8'], F: [3.3, 'M3.3 0H0V6M0 2.9H2.8'], G: [4.1, 'M3.9 1C3 -.4 0 -.5 0 3C0 6.5 4.1 6.6 4.1 4V3.4H2.5'],
  H: [3.8, 'M0 0V6M3.8 0V6M0 3H3.8'], I: [0, 'M0 0V6'], J: [2.8, 'M2.8 0V4.2C2.8 6.5 .4 6.5 0 4.9'], K: [3.7, 'M0 0V6M3.6 0L0 3.4M1.2 2.4L3.7 6'], L: [3.1, 'M0 0V6H3.1'],
  M: [4.8, 'M0 6V0L2.4 3.8L4.8 0V6'], N: [3.9, 'M0 6V0L3.9 6V0'], O: [4.4, 'M2.2 0C-.7 0 -.7 6 2.2 6C5.1 6 5.1 0 2.2 0'], P: [3.6, 'M0 6V0H1.7C4.4 0 4.4 3.3 1.7 3.3H0'],
  Q: [4.4, 'M2.2 0C-.7 0 -.7 6 2.2 6C5.1 6 5.1 0 2.2 0M2.9 4.4L4.6 6.4'], R: [3.7, 'M0 6V0H1.7C4.4 0 4.4 3.1 1.7 3.1H0M1.6 3.1L3.7 6'], S: [3.5, 'M3.4 .9C2.6 -.4 0 -.3 0 1.5C0 3.4 3.5 2.6 3.5 4.5C3.5 6.4 .6 6.4 0 5'],
  T: [4, 'M0 0H4M2 0V6'], U: [3.9, 'M0 0V3.8C0 6.7 3.9 6.7 3.9 3.8V0'], V: [4, 'M0 0L2 6L4 0'], W: [5.6, 'M0 0L1.5 6L2.8 1.4L4.1 6L5.6 0'], X: [3.8, 'M0 0L3.8 6M3.8 0L0 6'], Y: [4, 'M0 0L2 3L4 0M2 3V6'], Z: [3.6, 'M0 0H3.6L0 6H3.6'],
  0: [3.8, 'M1.9 0C-.6 0 -.6 6 1.9 6C4.4 6 4.4 0 1.9 0'], 1: [1.6, 'M0 1.3L1.6 0V6'], 2: [3.5, 'M0 1.5C.2 -.6 3.5 -.5 3.4 1.7C3.3 3.4 0 4.6 0 6H3.5'], 3: [3.4, 'M0 .8C1 -.5 3.3 -.2 3.3 1.5C3.3 2.9 1.3 2.9 1.3 2.9C1.3 2.9 3.6 2.9 3.4 4.6C3.3 6.5 .7 6.4 0 5.1'],
  4: [3.8, 'M2.8 6V0L0 4.2H3.8'], 5: [3.4, 'M3.2 0H.4L.2 2.6C2 1.9 3.6 2.8 3.4 4.4C3.2 6.4 .6 6.4 0 5.1'], 6: [3.6, 'M3 .2C.6 .8 -.2 3 .1 4.4C.6 6.6 3.7 6.4 3.6 4.2C3.4 2.2 .7 2.2 .1 4'], 7: [3.4, 'M0 0H3.4L1.2 6'],
  8: [3.6, 'M1.8 2.8C-.2 2.7 0 0 1.8 0C3.6 0 3.8 2.7 1.8 2.8C-.6 2.9 -.6 6 1.8 6C4.2 6 4.2 2.9 1.8 2.8'], 9: [3.6, 'M3.5 2C3.4 -.6 0 -.5 0 1.9C.1 4.1 3 4 3.5 2C3.6 4 3 5.6 .8 6'],
  '!': [0, 'M0 0V3.9M0 5.95V6'], '?': [3, 'M0 1.2C.3 -.5 3 -.4 3 1.5C3 2.9 1.4 2.9 1.4 4.2M1.4 5.95V6'], '.': [0, 'M0 5.95V6'], ',': [0.5, 'M.5 5.7L0 7'], '-': [2.4, 'M0 3H2.4'], "'": [0, 'M0 0V1.4'], '’': [0, 'M0 0V1.4'], ':': [0, 'M0 2V2.05M0 5V5.05'], '+': [2.8, 'M0 3H2.8M1.4 1.6V4.4'], '♥': [4.4, 'M2.2 5.8C-1.2 3.2 0 .4 1.2 .5C2 .5 2.2 1.4 2.2 1.8C2.2 1.4 2.4 .5 3.2 .5C4.4 .4 5.6 3.2 2.2 5.8']
};
HARF['Ç'] = [3.8, HARF.C[1] + 'M2 6.2V7.1L1.4 7.7']; HARF['Ş'] = [3.5, HARF.S[1] + 'M1.8 6.2V7.1L1.2 7.7']; HARF['Ğ'] = [4.1, HARF.G[1] + 'M1 -2.3C1.3 -1.2 2.8 -1.2 3.1 -2.3'];
HARF['İ'] = [0, 'M0 0V6M0 -1.75V-1.7']; HARF['Ö'] = [4.4, HARF.O[1] + 'M1.2 -1.75V-1.7M3.2 -1.75V-1.7']; HARF['Ü'] = [3.9, HARF.U[1] + 'M1 -1.75V-1.7M2.9 -1.75V-1.7'];
HARF['Â'] = [4, HARF.A[1] + 'M1 -1.2L2 -2.2L3 -1.2'];
const buyut = (s) => String(s).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();

// yazının dokusu: kırmızı = oyuk derinliği, yeşil = kenardaki kum yığını
function kumYazisiCiz(metin, alan) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const h = Array.from(buyut(metin)).slice(0, 16), ara = 1.75; let g = 0, ust = -1.0, alt = 7.0;
  for (const k of h) { g += (HARF[k] ? HARF[k][0] : k === ' ' ? 1.3 : 0) + ara; if ('ĞÜÖİÂ'.includes(k)) ust = -2.95; if ('ÇŞ,'.includes(k)) alt = 8.7; }
  g -= ara; if (!(g > 0)) return null;
  const k = Math.min((alan.w - 1.2) / (g + 1.4), (alan.h - 0.1) / (alt - ust), 0.80);
  const w = (g + 2.1) * k, yk = (alt - ust) * k, x0 = alan.x + (alan.w - w) / 2, y0 = alan.y + (alan.h - yk) / 2 + 0.05;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256);
  x.lineCap = x.lineJoin = 'round';
  const yollar = [], rnd = rasgele(metinTohum(metin)); let cx = 1.05;
  for (const q of h) { const H = HARF[q]; if (H) yollar.push([cx, new Path2D(H[1]), (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.28]); cx += (H ? H[0] : q === ' ' ? 1.3 : 0) + ara; }
  const sx = 1024 / (g + 2.1), sy = 256 / (alt - ust);
  const gecis = (kal, renk, kip) => { x.globalCompositeOperation = kip; for (const [px, p, ac, dy] of yollar) { x.setTransform(sx, 0, 0, sy, px * sx, (-ust + dy) * sy); x.rotate(ac); x.lineWidth = kal; x.strokeStyle = renk; x.stroke(p); } x.setTransform(1, 0, 0, 1, 0, 0); };
  for (let i = 0; i < 16; i++) gecis(2.15 - i * 0.055, 'rgb(0,15,0)', 'lighter');
  for (let i = 0; i < 16; i++) gecis(1.5 - i * 0.055, 'rgb(16,0,0)', 'lighter');
  return { c, x: x0, y: y0, w, h: yk, metin };
}

// ------------------------------------------------------------------ WebGL araçları
function program(gl, v, f, nit) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('gölgelendirici: ' + gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
  nit.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('bağlama: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
  return { p, u };
}
function doku(gl, kaynak, g, h, o) {
  o = o || {}; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.carp);
  if (g) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, g, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, kaynak); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kaynak);
  const s = o.tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, s);
  if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}

// ------------------------------------------------------------------ köşe yığınları
// nesne köşesi: ayak(x,y,yükselti) köşe(ox,oy) uv(2) par(tip,rasgele,z,salınım) renk(4) = 15
const NB = 15, BB = 9;
function Yigin(kap, boy) { this.d = new Float32Array(kap * 4 * boy); this.boy = boy; this.n = 0; }
Yigin.prototype.yer = function () { if ((this.n + 1) * 4 * this.boy > this.d.length) { const y = new Float32Array(this.d.length * 2); y.set(this.d); this.d = y; } };
// ayakta duran figür
Yigin.prototype.dik = function (s, x, y, e, olcek, tip, r, z, salla, cr, cg, cb, ca, ters) {
  if (!s) return; this.yer(); const d = this.d; let o = this.n * 4 * NB;
  for (let i = 0; i < 4; i++) {
    const sag = i === 1 || i === 2, alt = i < 2;
    d[o] = x; d[o + 1] = y; d[o + 2] = e;
    d[o + 3] = (sag ? s.x1 : s.x0) * olcek * (ters ? -1 : 1); d[o + 4] = (alt ? -s.y1 : -s.y0) * olcek;
    d[o + 5] = sag ? s.u1 : s.u0; d[o + 6] = alt ? s.v1 : s.v0;
    d[o + 7] = tip; d[o + 8] = r; d[o + 9] = z; d[o + 10] = salla; d[o + 11] = cr; d[o + 12] = cg; d[o + 13] = cb; d[o + 14] = ca; o += NB;
  }
  this.n++;
};
// dönen figür (değirmen kanadı): merkez yerden mh yukarıda
Yigin.prototype.donen = function (s, x, y, e, mh, olcek, ac, tip, kis2) {
  if (!s) return; this.yer(); const d = this.d, c = Math.cos(ac), n = Math.sin(ac); let o = this.n * 4 * NB;
  for (let i = 0; i < 4; i++) {
    const sag = i === 1 || i === 2, alt = i < 2, a = (sag ? s.x1 : s.x0) * olcek, b = (alt ? -s.y1 : -s.y0) * olcek;
    d[o] = x; d[o + 1] = y; d[o + 2] = e; d[o + 3] = (a * c - b * n) * (kis2 || 1); d[o + 4] = mh + a * n + b * c; d[o + 5] = sag ? s.u1 : s.u0; d[o + 6] = alt ? s.v1 : s.v0;
    d[o + 7] = tip; d[o + 8] = 0; d[o + 9] = 0; d[o + 10] = 0; d[o + 11] = d[o + 12] = d[o + 13] = d[o + 14] = 1; o += NB;
  }
  this.n++;
};
// yere serilen parça: köşeleri araziye oturur
Yigin.prototype.yere = function (s, x, y, olcek, ac, tip, r, z, yk) {
  if (!s) return; this.yer(); const d = this.d, c = Math.cos(ac), n = Math.sin(ac); let o = this.n * 4 * NB;
  for (let i = 0; i < 4; i++) {
    const sag = i === 1 || i === 2, alt = i < 2, a = (sag ? s.x1 : s.x0) * olcek, b = (alt ? s.y1 : s.y0) * olcek, X = x + a * c - b * n, Y = y + a * n + b * c;
    d[o] = X; d[o + 1] = Y; d[o + 2] = yk(X, Y); d[o + 3] = 0; d[o + 4] = 0; d[o + 5] = sag ? s.u1 : s.u0; d[o + 6] = alt ? s.v1 : s.v0;
    d[o + 7] = tip; d[o + 8] = r; d[o + 9] = z; d[o + 10] = 0; d[o + 11] = d[o + 12] = d[o + 13] = d[o + 14] = 1; o += NB;
  }
  this.n++;
};
// ekran noktasında damga (ışık, duman, kıvılcım). ek = 1 ise üstüne ışık ekler
Yigin.prototype.damga = function (s, px, py, g, h, ac, r, gg, b, a, ek) {
  if (!s || a <= 0.003) return; this.yer(); const d = this.d, c = ac ? Math.cos(ac) : 1, n = ac ? Math.sin(ac) : 0; let o = this.n * 4 * BB;
  const x0 = s.x0 / (s.x1 - s.x0) * g, y0 = s.y0 / (s.y1 - s.y0) * h;
  for (let i = 0; i < 4; i++) {
    const sag = i === 1 || i === 2, alt = i < 2, X = x0 + (sag ? g : 0), Y = y0 + (alt ? h : 0);
    d[o] = px + X * c - Y * n; d[o + 1] = py + X * n + Y * c; d[o + 2] = sag ? s.u1 : s.u0; d[o + 3] = alt ? s.v1 : s.v0;
    d[o + 4] = r; d[o + 5] = gg; d[o + 6] = b; d[o + 7] = a; d[o + 8] = ek; o += BB;
  }
  this.n++;
};

// ------------------------------------------------------------------ yapıların görünüşü
// ad: resim, ol: ölçek, isik: gece ışığı boyu, yer: ağaçsız bırakılacak yarıçap
const YAPI = {
  ev: { ol: 0.95, isik: 0.9, yer: 0.9 }, degirmen: { ol: 0.95, isik: 0.7, yer: 1 }, kuyu: { ol: 0.8, isik: 0, yer: 0.8 }, ambar: { ol: 0.86, isik: 0.6, yer: 1.1 },
  tapinak: { ol: 0.88, isik: 1.5, yer: 1.3 }, pazar: { ol: 0.86, isik: 1.3, yer: 1.1 }, sur: { ol: 0.86, isik: 0.45, yer: 0.9 }, okul: { ol: 0.86, isik: 1.1, yer: 1.2 },
  saray: { ol: 0.86, isik: 2.3, yer: 1.8 }, heykel: { ol: 0.85, isik: 0.35, yer: 0.8 }, fener: { ol: 0.95, isik: 1.3, yer: 0.9 }, gozlemevi: { ol: 0.88, isik: 1, yer: 1.1 },
  mezarlik: { ol: 0.9, isik: 0, yer: 0.9 }, atolye: { ol: 0.86, isik: 1.25, yer: 1.1 }, saatkulesi: { ol: 0.88, isik: 1.1, yer: 0.8 }, harabe: { ol: 0.95, isik: 0, yer: 0.6 }
};
const SICAK = [1, 0.62, 0.28];

// ------------------------------------------------------------------ KUR
function kur(canvas, harita, tohum) {
  tohum = (typeof tohum === 'number' ? tohum : metinTohum(tohum)) >>> 0;
  const ar = araziHazirla(harita, tohum);
  const ayar = { alpha: false, antialias: false, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', ayar) || canvas.getContext('webgl', ayar); } catch (e) { gl = null; }
  if (gl && !(gl instanceof (globalThis.WebGL2RenderingContext || Function)) && !gl.getExtension('OES_element_index_uint')) gl = null;
  const g = { kamera: { x: (ar.ana.x0 + ar.ana.x1) / 2, y: (ar.ana.y0 + ar.ana.y1) / 2, z: 1 }, pay: { ust: 0, alt: 0 }, RENKLER };
  const rnd = rasgele(tohum + 9001);
  const { W, H, kiyi, yukselti, tatli, turu } = ar;

  // ---------------- ölçü ve kamera
  let dpr = 1, EW = 2, EH = 2, temel = 5, OL = 5, cx = 0, cy = 0, hw = 10, hh = 10, ucus = null, sonMs = null, sonCiz = -1e9, sonKam = '', etkin = 0, sonDokunus = -1e9;
  // g.pay: düğmelerin örttüğü üst/alt şerit (CSS px). Kamera merkezi boş alanın ortasıdır.
  const A0 = { x0: ar.ana.x0 - 1.2, x1: ar.ana.x1 + 1.2, y0: ar.ana.y0 - 1.8, y1: ar.ana.y1 + 1.2 };
  let bosH = 2, kay = 0, payImza = '';
  const B0 = { x0: ar.kutu.x0 - 1.6, x1: ar.kutu.x1 + 1.6, y0: ar.kutu.y0 - 3.2, y1: ar.kutu.y1 + 2 };
  function boyut() {
    const w = canvas.clientWidth || canvas.width || 390, h = canvas.clientHeight || canvas.height || 700;
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); EW = Math.max(2, Math.round(w * dpr)); EH = Math.max(2, Math.round(h * dpr));
    if (canvas.width !== EW) canvas.width = EW; if (canvas.height !== EH) canvas.height = EH;
    const p = g.pay || {}, u = Math.max(0, +p.ust || 0) * dpr, a = Math.max(0, +p.alt || 0) * dpr, t = u + a > EH * 0.65 ? EH * 0.65 / (u + a) : 1; bosH = EH - (u + a) * t; kay = (a - u) * t / 2; payImza = (p.ust || 0) + '|' + (p.alt || 0);
    temel = Math.min(EW / (A0.x1 - A0.x0), bosH / (A0.y1 - A0.y0)); sonKam = ''; etiketTaze = false; kameraSinirla();
  }
  function sinirla(k) {
    k.z = kis(+k.z || 1, 1, 7); const s = temel * k.z, w = EW / s / 2, h = bosH / s / 2, o = yum(1, 1.5, k.z), sx0 = kar(A0.x0, B0.x0 - 2, o), sx1 = kar(A0.x1, B0.x1 + 2, o), sy0 = kar(A0.y0, B0.y0 - 2, o), sy1 = kar(A0.y1, B0.y1 + 2, o), c = (v, a, b, y) => (b - a <= 2 * y ? (a + b) / 2 : kis(v, a + y, b - y));
    k.x = c(isFinite(k.x) ? k.x : (A0.x0 + A0.x1) / 2, sx0, sx1, w); k.y = c(isFinite(k.y) ? k.y : (A0.y0 + A0.y1) / 2, sy0, sy1, h);
    return k;
  }
  function kameraSinirla() { const k = sinirla(g.kamera); OL = temel * k.z; cx = k.x; cy = k.y + kay / OL; hw = EW / OL / 2; hh = EH / OL / 2; }
  const X = (x) => (x - cx) * OL + EW / 2, Y = (y, e) => (y - (e || 0) - cy) * OL + EH / 2;
  function kareye(px, py) {
    kameraSinirla(); const x = (px * dpr - EW / 2) / OL + cx, yy = (py * dpr - EH / 2) / OL + cy;
    // eğik bakış: öndeki yüksek yer arkasını örter, güneyden kuzeye tara
    for (let y = yy + 8; y > yy; y -= 0.1) if (y - yukselti(x, y) <= yy) return { x, y };
    return { x, y: yy };
  }
  function koyBul(px, py) {
    const a = px * dpr, b = py * dpr; let en = null, d0 = 1e9; kameraSinirla();
    for (const k of koyler) {
      const e = etiketler.get('k' + k.id);
      if (e && e.al > 0.4 && e.kx != null && Math.abs(a - e.kx) < e.kg / 2 + 8 * dpr && Math.abs(b - e.ky) < e.kh / 2 + 5 * dpr) return k.id;
      const d = Math.hypot(a - X(k.x), b - Y(k.y, k.e)), r = Math.max(24 * dpr, k.r * OL * 0.95);
      if (d < r && d / r < d0) { d0 = d / r; en = k.id; }
    }
    return en;
  }
  function git(x, y, z) {
    const h = sinirla({ x, y: y - yukselti(x, y) * 0.9, z: z == null ? g.kamera.z : z });
    ucus = { a: { ...g.kamera }, b: h, t: 0, s: 0.75 + Math.min(1.1, Math.hypot(h.x - g.kamera.x, h.y - g.kamera.y) / 45 + Math.abs(Math.log(h.z / g.kamera.z)) * 0.32) };
  }
  function surukle(dx, dy) { ucus = null; kameraSinirla(); g.kamera.x -= dx * dpr / OL; g.kamera.y -= dy * dpr / OL; kameraSinirla(); etkin = 1; }
  function yakinlas(c, px, py) {
    ucus = null; kameraSinirla(); const k = g.kamera; if (px == null) { px = EW / dpr / 2; py = EH / dpr / 2; }
    const x = (px * dpr - EW / 2) / OL + cx, y = (py * dpr - EH / 2) / OL + cy, z = kis(k.z * c, 1, 7), s = temel * z;
    k.z = z; k.x = x - (px * dpr - EW / 2) / s; k.y = y - (py * dpr - EH / 2) / s - kay / s; kameraSinirla(); etkin = 1;
  }

  // ---------------- ağaçlar ve süsler: bir kez dikilir, yapılaşınca seyrelir
  const bitkiler = [];
  (function dikim() {
    const nf = gurultu(tohum + 21), nt = gurultu(tohum + 22); let orman = 0;
    for (let i = 0; i < W * H; i++) if (ar.tur[i] === ORMAN) orman++;
    const yogun = Math.min(3.1, 6200 / Math.max(1, orman));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = ar.tur[y * W + x]; if (t < KUM) continue;
      let n = t === ORMAN ? yogun : t === CAYIR ? 0.16 + 0.75 * yum(0.62, 0.85, nf(x * 0.22, y * 0.22)) : t === TEPE ? 0.95 : t === DAG ? 0.10 : t === KUM ? 0.05 : 0;
      n = Math.floor(n + rnd());
      for (let k = 0; k < n; k++) {
        const px = x + rnd(), py = y + rnd(), r = rnd(), d = kiyi(px, py); if (d < 0.4 || tatli(px, py) > -0.32) continue;
        const e = yukselti(px, py), ig = nt(px * 0.13, py * 0.13) + e * 0.09 + (t === TEPE || t === DAG ? 0.35 : 0) > 0.60;
        if (t === DAG && e > 3.2) continue;
        let ad, tip = 1, s = 0.62 + rnd() * 0.34, sl = 0.014;
        if (t === KUM) { ad = rnd() < 0.5 ? 'saz' : 'cali_' + (r * 2 | 0); s = 0.5; tip = 2; }
        else if (ig) { ad = 'cam_' + (r * 3 | 0); tip = 2; s *= 0.96; sl = 0.008; }
        else if (r < 0.055) { ad = 'selvi'; tip = 2; s *= 0.9; } else ad = 'yaprak_' + (rnd() * 4 | 0);
        bitkiler.push({ ad, tip, x: px, y: py, e, s, r, sl });
      }
      if (t !== KUM && rnd() < (t === TEPE || t === DAG ? 0.34 : 0.13)) {
        const px = x + rnd(), py = y + rnd(); if (kiyi(px, py) > 0.4 && tatli(px, py) < -0.25) {
          const kaya = t >= TEPE && rnd() < 0.7; bitkiler.push(kaya ? { ad: 'kaya_' + (rnd() * 3 | 0), tip: 0, x: px, y: py, e: yukselti(px, py), s: 0.4 + rnd() * 0.5, r: rnd(), sl: 0, dekor: 1 } : rnd() < 0.55 ? { ad: 'cali_' + (rnd() * 2 | 0), tip: 1.2, x: px, y: py, e: yukselti(px, py), s: 0.5 + rnd() * 0.3, r: rnd(), sl: 0.01, dekor: 1 } : { ad: 'cicek_' + (rnd() * 3 | 0), tip: 0, x: px, y: py, e: yukselti(px, py), s: 0.55, r: rnd(), sl: 0.02, dekor: 1, cicek: 1 });
        }
      }
      if (t === SU && rnd() < 0.5) { const px = x + rnd(), py = y + rnd(), q = tatli(px, py); if (q > -0.3 && q < 0.12 && kiyi(px, py) > 0.5) bitkiler.push({ ad: 'saz', tip: 2, x: px, y: py, e: yukselti(px, py), s: 0.5 + rnd() * 0.25, r: rnd(), sl: 0.03, dekor: 1 }); }
    }
    // kıyı kayaları
    for (let i = 0; i < 900; i++) { const px = rnd() * W, py = rnd() * H, d = kiyi(px, py); if (d > -0.35 && d < 0.12 && turu(px, py) !== KUM && nf(px * 0.3, py * 0.3) > 0.5) bitkiler.push({ ad: 'kaya_' + (rnd() * 3 | 0), tip: 0, x: px, y: py, e: Math.max(0, yukselti(px, py) - 0.1), s: 0.35 + rnd() * 0.5, r: rnd(), sl: 0, dekor: 1 }); }
    bitkiler.sort((a, b) => a.y - b.y);
  })();
  const ormanNok = bitkiler.filter((b) => b.tip === 1 || b.tip === 2);

  // ---------------- dünyadan türetilen, önbelleklenen durum
  let koyler = [], isiklar = [], bacalar = [], degirmenler = [], fenerler = [], iskeleler = [], kampAtes = [], tarlalar = [];
  let duragan = new Yigin(7000, NB), duraganY = new Float32Array(0), zemin = new Yigin(256, NB);
  let imza = '', imzaTick = null, imzaDunya = null, sonKurma = -1e9, yollar = [], yolImza = '', yolOnbellek = new Map(), boyaTaze = false, lmTaze = false, lmPen = -1, etiketTaze = false, yazi = null, yaziMetin = null, yaziBas = 0;
  const halkRenk = new Map(), dolu = new Uint8Array(W * 2 * H * 2);
  const renkNo = (v) => (((v | 0) % 6) + 6) % 6;

  // bozuk ya da eksik alanlara dayanıklı, dunya'yı değiştirmeyen süzgeç
  let temiz = { koyler: [], yollar: [], savaslar: [] };
  const suz = (d) => { const L = (v) => (Array.isArray(v) ? v.filter((q) => q && typeof q === 'object') : []); return { koyler: L(d.koyler).filter((k) => isFinite(k.x) && isFinite(k.y)), yollar: L(d.yollar), savaslar: L(d.savaslar) }; };
  function imzaAl(d) {
    let h = 17; const k = (v) => { h = Math.imul(h ^ (v | 0), 16777619) ^ (h >>> 13); };
    for (const o of d.koyler || []) { k(metinTohum(o.id)); k(o.x * 8); k(o.y * 8); k(o.seviye); k(metinTohum(o.hal || '')); k(metinTohum(o.ad || '')); k(halkRenk.get(o.halk) || 0); for (const y of o.yapilar || []) if (y) { k(y.x * 8 + y.y * 1024); k(metinTohum(y.tur || '')); } }
    return h;
  }
  const isaretle = (x, y, r) => { for (let j = Math.floor((y - r) * 2); j <= (y + r) * 2; j++) for (let i = Math.floor((x - r) * 2); i <= (x + r) * 2; i++) if (i >= 0 && j >= 0 && i < W * 2 && j < H * 2 && Math.hypot((i + 0.5) / 2 - x, (j + 0.5) / 2 - y) <= r) dolu[j * W * 2 + i] = 1; };
  const tamMi = (v) => Math.abs(v - Math.round(v)) < 1e-6;

  function dunyayiKur(d) {
    koyler = []; isiklar = []; bacalar = []; degirmenler = []; fenerler = []; iskeleler = []; kampAtes = []; tarlalar = []; dolu.fill(0); zemin.n = 0;
    const dizi = [];
    for (const o of d.koyler || []) {
      if (!o || !isFinite(o.x) || !isFinite(o.y)) continue;
      const kx = o.x + 0.5, ky = o.y + 0.5, c = halkRenk.has(o.halk) ? halkRenk.get(o.halk) : renkNo(metinTohum(o.halk)), sv = kis(o.seviye | 0, 0, 4), hal = o.hal || 'normal', terk = hal === 'terk';
      const k = { id: o.id, ad: o.ad || '', x: kx, y: ky, e: yukselti(kx, ky), c, sv, hal, nufus: +o.nufus || 0, yapi: [], tarla: [], r: 1.6, terk };
      let r = 0, ku = 0;
      for (const b of o.yapilar || []) {
        if (!b || !isFinite(b.x) || !isFinite(b.y)) continue;
        const q = karma(b.x * 7, b.y * 7, tohum), bx = b.x + (tamMi(b.x) ? 0.5 : 0) + (q - 0.5) * 0.16, by = b.y + (tamMi(b.y) ? 0.86 : 0) + (karma(b.x, b.y, 3) - 0.5) * 0.12, tur = YAPI[b.tur] || b.tur === 'tarla' || b.tur === 'iskele' || b.tur === 'kopru' ? b.tur : 'ev';
        const e = yukselti(bx, by - 0.2); r += Math.hypot(bx - kx, by - ky); ku++;
        if (tur === 'tarla') { const t = { x: b.x + 0.5, y: b.y + 0.5, e }; k.tarla.push(t); tarlalar.push(t); isaretle(t.x, t.y, 0.85); zemin.yere(S['tarla_' + (q * 3 | 0)], t.x, t.y, 0.82, (karma(b.x, b.y, 5) - 0.5) * 0.12, 5, q, hal === 'kitlik' || terk ? 1 : 0, yukselti); continue; }
        if (tur === 'iskele') { const ac = denizeDogru(b.x + 0.5, b.y + 0.5); zemin.yere(S.iskele, b.x + 0.5, b.y + 0.5, 0.95, ac, 0, q, 0, (x, y) => Math.max(0.06, Math.min(0.16, yukselti(x, y)))); const ux = b.x + 0.5 - Math.sin(ac) * 1.5, uy = b.y + 0.5 + Math.cos(ac) * 1.5; iskeleler.push({ x: ux, y: uy, k }); if (!terk) isiklar.push({ x: ux, y: uy, e: 0.45, th: 0.2 + q * 0.3, g: 0.55, r: SICAK }); k.yapi.push({ x: bx, y: by, tur }); continue; }
        if (tur === 'kopru') { // motor köprüyü kıyıdaki kareye koyar: en yakın ırmak karesine oturt, akışa dik çevir
          let X0 = Math.floor(b.x), Y0 = Math.floor(b.y), d0 = 99; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) if (turu(b.x + u, b.y + v) === SU) { const en = (turu(b.x + u - 1, b.y + v) === SU) + (turu(b.x + u + 1, b.y + v) === SU) + (turu(b.x + u, b.y + v - 1) === SU) + (turu(b.x + u, b.y + v + 1) === SU), m = Math.hypot(u, v) + (en > 2 ? 2 : 0); if (m < d0) { d0 = m; X0 = Math.floor(b.x) + u; Y0 = Math.floor(b.y) + v; } }
          const dikey = turu(X0 - 1, Y0) === SU || turu(X0 + 1, Y0) === SU, kx2 = X0 + 0.5, ky2 = Y0 + 0.5, ek = Math.max(yukselti(kx2, ky2), dikey ? yukselti(kx2, ky2 - 1) : yukselti(kx2 - 1, ky2), dikey ? yukselti(kx2, ky2 + 1) : yukselti(kx2 + 1, ky2)) + 0.03; zemin.yere(S.kopru, kx2, ky2, 1.05, dikey ? Math.PI / 2 : 0, 0, q, 0, () => ek); isaretle(bx, by, 1); k.yapi.push({ x: bx, y: by, tur }); continue; }
        const Yp = YAPI[tur]; let ad = tur, lv = 0;
        if (tur === 'ev') { lv = kis(sv - (q < 0.2 && sv > 1 ? 1 : 0), 0, 4); ad = 'ev_' + lv + '_' + (karma(b.x, b.y, 9) < 0.86 ? c : (c + 1 + (q * 3 | 0)) % 6) + '_' + (karma(b.y, b.x, 11) < 0.5 ? 0 : 1); } else if (tur === 'harabe') ad = 'harabe_' + (q * 3 | 0);
        const th = kis(0.06 + 0.9 * karma(b.x, b.y, 21), 0, 1), kapali = terk ? 2 : hal === 'salgin' && q < 0.8 ? 1 : 0, ol = Yp.ol * (tur === 'ev' ? 0.93 + q * 0.16 : 1), tn = 0.94 + karma(b.x, b.y, 31) * 0.1;
        const par = tur === 'harabe' ? 0 : kapali;
        dizi.push({ s: S[ad], x: bx, y: by, e, ol, tip: 3, r: Yp.isik ? th : 2, z: par, sl: 0, a: tn, b: tn, c: tn });
        isaretle(bx, by - 0.25, Yp.yer); k.yapi.push({ x: bx, y: by, tur });
        if (Yp.isik && !kapali) isiklar.push({ x: bx, y: by + 0.1, e: e + (tur === 'fener' ? 1.7 : 0.35), th, g: Yp.isik * (tur === 'ev' ? 0.72 + lv * 0.13 : 1), r: tur === 'atolye' ? [1, 0.5, 0.2] : SICAK });
        if (tur === 'degirmen') degirmenler.push({ x: bx, y: by, e, ol, f: q * 6, terk });
        if (tur === 'fener' && !terk) fenerler.push({ x: bx, y: by, e, ol, f: q * 6 });
        if (!terk && ((tur === 'ev' && lv > 0 && q > 0.45) || tur === 'atolye')) bacalar.push({ x: bx + (tur === 'atolye' ? 0.34 : lv === 1 ? 0.05 : 0.22), y: by, e: e + (tur === 'atolye' ? 1.02 : [0.5, 0.62, 0.86, 1.05, 1.32][lv]) * ol, f: q * 9, b: tur === 'atolye' ? 1.5 : 1 });
      }
      if (sv === 0 && !terk) kampAtes.push({ x: kx, y: ky + 0.25, e: yukselti(kx, ky + 0.25), k, f: karma(o.x, o.y, 4) * 9 });
      k.r = ku ? Math.max(1.4, r / ku * 1.45 + 0.6) : 1.5; k.yapi.forEach((b) => { b.e = yukselti(b.x, b.y); }); koyler.push(k); isaretle(kx, ky, 0.9);
    }
    for (const y of yollar) if (y.p) for (let i = 0; i < y.p.length; i += 2) isaretle(y.p[i], y.p[i + 1], 0.42);
    if (yazi) for (let x = yazi.x; x < yazi.x + yazi.w; x += 0.5) for (let y = yazi.y; y < yazi.y + yazi.h; y += 0.5) isaretle(x, y, 0.6);
    // ağaçlarla yapıları y sırasında birleştir
    dizi.sort((a, b) => a.y - b.y); duragan.n = 0; const ys = []; let j = 0;
    const koy = (b) => { duragan.dik(b.s, b.x, b.y, b.e, b.ol, b.tip, b.r, b.z, b.sl, b.a, b.b, b.c, 1); ys.push(b.y); };
    for (const t of bitkiler) {
      if (dolu[Math.floor(t.y * 2) * W * 2 + Math.floor(t.x * 2)]) continue;
      while (j < dizi.length && dizi[j].y <= t.y) koy(dizi[j++]);
      duragan.dik(S[t.ad], t.x, t.y, t.e, t.s, t.tip === 1.2 ? 2 : t.tip, t.r, 0, t.sl, 1, 1, 1, 1); ys.push(t.y);
    }
    while (j < dizi.length) koy(dizi[j++]);
    duraganY = Float32Array.from(ys); lmTaze = false; boyaTaze = false; etiketTaze = false;
    if (gl) { gl.bindBuffer(gl.ARRAY_BUFFER, vDur); gl.bufferData(gl.ARRAY_BUFFER, duragan.d.subarray(0, duragan.n * 4 * NB), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, vZem); gl.bufferData(gl.ARRAY_BUFFER, zemin.d.subarray(0, zemin.n * 4 * NB), gl.STATIC_DRAW); indisSagla(Math.max(duragan.n, zemin.n)); }
    canliUyarla();
  }
  // +y yönündeki resmi en yakın denize çeviren açı
  function denizeDogru(x, y) { let en = 0, d0 = 1e9; if (kiyi(x, y) > 2.4 && tatli(x, y) > -1.45) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, t = -(tatli(x - Math.sin(a) * 1.5, y + Math.cos(a) * 1.5) + tatli(x - Math.sin(a) * 0.8, y + Math.cos(a) * 0.8)); if (t < d0) { d0 = t; en = a; } } return en; } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, dx = -Math.sin(a), dy = Math.cos(a), d = kiyi(x + dx * 1.7, y + dy * 1.7) + kiyi(x + dx * 0.9, y + dy * 0.9) + (i % 2 ? 0.12 : 0); if (d < d0) { d0 = d; en = a; } } return en; }

  // ---------------- yollar: araziyi gözeten en kısa yol, eski yollara katılır
  const maliyet = new Float32Array(W * H); for (let i = 0; i < W * H; i++) maliyet[i] = [1e6, 1e6, 1.5, 1, 1.7, 3.2, 11, 7][ar.tur[i]] || 1;
  const yolVar = new Uint8Array(W * H);
  function yolBul(ax, ay, bx, by) {
    ax = kis(Math.floor(ax), 0, W - 1); ay = kis(Math.floor(ay), 0, H - 1); bx = kis(Math.floor(bx), 0, W - 1); by = kis(Math.floor(by), 0, H - 1);
    const n = W * H, u = new Float32Array(n).fill(1e9), ge = new Int32Array(n).fill(-1), hp = [], hv = []; const bas = ay * W + ax, son = by * W + bx;
    const it = (i, v) => { let k = hp.length; hp.push(i); hv.push(v); while (k) { const p = (k - 1) >> 1; if (hv[p] <= hv[k]) break; [hp[p], hp[k]] = [hp[k], hp[p]]; [hv[p], hv[k]] = [hv[k], hv[p]]; k = p; } };
    const cek = () => { const r = hp[0], a = hp.pop(), b = hv.pop(); if (hp.length) { hp[0] = a; hv[0] = b; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hv[c + 1] < hv[c]) c++; if (hv[k] <= hv[c]) break; [hp[c], hp[k]] = [hp[k], hp[c]]; [hv[c], hv[k]] = [hv[k], hv[c]]; k = c; } } return r; };
    u[bas] = 0; it(bas, 0);
    while (hp.length) {
      const i = cek(); if (i === son) break; const x = i % W, y = (i / W) | 0;
      for (let q = 0; q < 8; q++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][q], dy = [0, 0, 1, -1, 1, -1, 1, -1][q], a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= W || b >= H) continue; const j = b * W + a, m = maliyet[j]; if (m > 1e5) continue; const v = u[i] + m * (q > 3 ? 1.42 : 1) * (yolVar[j] ? 0.5 : 1) * (0.9 + 0.35 * karma(a, b, 71)); if (v < u[j]) { u[j] = v; ge[j] = i; it(j, v + Math.hypot(a - bx, b - by) * 0.45); } }
    }
    if (ge[son] < 0) return null; let p = [], i = son; while (i >= 0) { yolVar[i] = 1; p.push((i % W) + 0.5 + (karma(i, 1, 5) - 0.5) * 0.5, ((i / W) | 0) + 0.6 + (karma(i, 2, 5) - 0.5) * 0.5); i = ge[i]; }
    for (let k = 0; k < 2; k++) { const s = [p[0], p[1]]; for (let q = 0; q + 3 < p.length; q += 2) s.push(p[q] * 0.75 + p[q + 2] * 0.25, p[q + 1] * 0.75 + p[q + 3] * 0.25, p[q] * 0.25 + p[q + 2] * 0.75, p[q + 1] * 0.25 + p[q + 3] * 0.75); s.push(p[p.length - 2], p[p.length - 1]); p = s; }
    return p;
  }
  function yollariGuncelle(d) {
    const im = (d.yollar || []).map((y) => y && y.a + '-' + y.b).join() + '|' + (d.koyler || []).map((k) => k.id + ':' + k.x + ',' + k.y).join();
    if (im === yolImza) return false; yolImza = im;
    const yer = new Map((d.koyler || []).map((k) => [k.id, k])); yollar = [];
    for (const y of (d.yollar || []).slice(0, 80)) { const a = y && yer.get(y.a), b = y && yer.get(y.b); if (!a || !b) continue; const an = a.x + ',' + a.y + '>' + b.x + ',' + b.y; yollar.push({ an, a, b, p: yolOnbellek.get(an) || null, sorgu: !yolOnbellek.has(an) }); }
    if (yolOnbellek.size > 260) { yolOnbellek = new Map(yollar.filter((y) => y.p).map((y) => [y.an, y.p])); }
    return true;
  }
  let boyaBekle = false;
  function yolIsle(adet) {
    let n = 0; for (const y of yollar) if (y.sorgu) { if (n >= adet) return; y.p = yolBul(y.a.x, y.a.y, y.b.x, y.b.y); y.sorgu = false; yolOnbellek.set(y.an, y.p); boyaBekle = true; n++; }
    if (boyaBekle) { boyaBekle = false; imza = ''; }
  }

  // ---------------- zemin boyası (yol, çiğnenmiş toprak, yanık) ve ışık haritası
  const boyaC = document.createElement('canvas'); boyaC.width = W * 8; boyaC.height = H * 8; const boyaX = boyaC.getContext('2d');
  const lmC = document.createElement('canvas'); lmC.width = W * 4; lmC.height = H * 4; const lmX = lmC.getContext('2d');
  const top = (renk) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, rgb(renk, 1)); q.addColorStop(0.25, rgb(renk, 0.55)); q.addColorStop(0.55, rgb(renk, 0.17)); q.addColorStop(1, rgb(renk, 0)); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; };
  const topSicak = top([1, 0.60, 0.25]), topToprak = top([1, 0, 0]), topYanik = top([0, 0, 1]), topSenlik = [top([1, 0.34, 0.22]), top([1, 0.74, 0.30]), top([0.25, 0.75, 0.62])];
  function boya() {
    boyaTaze = true; const x = boyaX; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, boyaC.width, boyaC.height); x.globalCompositeOperation = 'lighter';
    for (const k of koyler) for (const b of k.yapi) { if (b.tur === 'iskele' || b.tur === 'kopru') continue; const r = b.tur === 'harabe' ? 0.9 : 1.5; x.globalAlpha = k.terk || b.tur === 'harabe' ? 0.32 : 0.62; x.drawImage(topToprak, (b.x - r) * 8, (b.y + 0.05 - r * 0.8) * 8, r * 16, r * 12.8); if (k.hal === 'yangin' && karma(b.x * 9, b.y * 9, 6) < 0.5) { x.globalAlpha = 0.8; x.drawImage(topYanik, (b.x - 1.2) * 8, (b.y - 1.1) * 8, 19, 18); } }
    x.globalAlpha = 1; x.globalCompositeOperation = 'lighten'; x.lineCap = x.lineJoin = 'round'; x.setTransform(8, 0, 0, 8, 0, 0);
    for (const y of yollar) if (y.p) { x.beginPath(); x.moveTo(y.p[0], y.p[1]); for (let i = 2; i < y.p.length; i += 2) x.lineTo(y.p[i], y.p[i + 1]); x.strokeStyle = 'rgb(95,0,0)'; x.lineWidth = 0.66; x.stroke(); x.strokeStyle = 'rgb(175,0,0)'; x.lineWidth = 0.36; x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  function isikHaritasi(pen) {
    lmTaze = true; lmPen = pen; const x = lmX; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, lmC.width, lmC.height); x.globalCompositeOperation = 'lighter';
    const at = (c, X0, Y0, r, a) => { x.globalAlpha = a; x.drawImage(c, (X0 - r) * 4, (Y0 - r * 0.86) * 4, r * 8, r * 6.9); };
    for (const l of isiklar) { const y = yum(0.05, -0.05, l.th - pen); if (y > 0.01) at(topSicak, l.x, l.y + 0.25, 1.5 + l.g * 1.5, 0.34 * y * (0.7 + l.g * 0.3)); }
    for (const k of koyler) { if (k.hal === 'senlik') { const n = 9 + k.sv * 2; for (let i = 0; i < n; i++) { const a = i / n * TAU; at(topSenlik[i % 3], k.x + Math.cos(a) * k.r * 0.9, k.y + Math.sin(a) * k.r * 0.75, 2.5, 0.5); } } }
    for (const a of kampAtes) at(topSicak, a.x, a.y, 3.4, 0.8);
    if (yazi) for (const m of mesaleler()) at(topSicak, m[0], m[1], 2.7, 0.62);
  }
  const mesaleler = () => { const r = []; if (yazi) { const n = Math.max(3, Math.round(yazi.w / 4.2)); for (let i = 0; i <= n; i++) { r.push([yazi.x + yazi.w * i / n, yazi.y - 0.15 + (i % 2) * 0.1]); if (i < n) r.push([yazi.x + yazi.w * (i + 0.5) / n, yazi.y + yazi.h + 0.35]); } } return r; };

  // ---------------- canlılar (yalnız süs; dunya'ya dokunmaz)
  const insanlar = [], hayvanlar = [], tekneler = [], kuslar = [], balonlar = [];
  let bakisZamani = 0, sayimZamani = 0, isinma = true, gokyuzu = 0, geceDeg = 0, savaslar = [];
  const gecilir = (x, y) => { const t = turu(x, y); return t >= KUM && t !== DAG && t !== SU && kiyi(x, y) > 0.3 && tatli(x, y) < -0.12; };
  const yolAcik = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.5); for (let i = 1; i <= n; i++) if (!gecilir(kar(x0, x1, i / n), kar(y0, y1, i / n))) return false; return true; };
  const gorunur = (x, y, p) => x > cx - hw - p && x < cx + hw + p && y > cy - hh - p && y < cy + hh + p + 5;
  function hedefSec(k, i) {
    for (let d = 0; d < 7; d++) {
      let x, y; const tarlaci = i.rol === 'ciftci' && k.tarla.length, L = tarlaci ? k.tarla : k.yapi;
      if (L.length && rnd() < 0.86) { const b = L[rnd() * L.length | 0]; x = b.x + (rnd() - 0.5) * 1.5; y = b.y + (tarlaci ? (rnd() - 0.5) * 0.9 : 0.24 + rnd() * 0.5); } else { const a = rnd() * TAU, r = rnd() * k.r; x = k.x + Math.cos(a) * r; y = k.y + Math.sin(a) * r * 0.85; }
      if (gecilir(x, y) && (i.x == null || d > 4 || yolAcik(i.x, i.y, x, y))) return [x, y, tarlaci];
    }
    return null;
  }
  function insanEkle(k, rol) {
    const i = { k: k.id, koy: k, rol: rol || (rnd() < 0.24 ? 'ciftci' : 'koylu'), x: null, y: null, hiz: 0.34 + rnd() * 0.3, c: rnd() < 0.72 ? k.c : rnd() * 6 | 0, v: rnd() < 0.5 ? 0 : 1, f: rnd() * 10, al: isinma ? 1 : 0, durum: 'dur', t: rnd() * 3, yon: rnd() < 0.5 ? 1 : -1, boy: rnd() < 0.18 ? 0.74 : 0.94 + rnd() * 0.12, isikli: rnd() < 0.7, soguma: rnd() * 6 };
    const h = hedefSec(k, i); if (!h) return null; i.x = h[0]; i.y = h[1]; insanlar.push(i); return i;
  }
  const HALCARPAN = { salgin: 0.28, kitlik: 0.6, senlik: 1.7, terk: 0, yangin: 1.2 };
  function canliUyarla() {
    const yer = new Map(koyler.map((k) => [k.id, k]));
    for (const i of insanlar) { const k = yer.get(i.k); if (k) i.koy = k; else if (i.rol !== 'yolcu' && i.rol !== 'kum' && i.rol !== 'asker') i.git = true; }
    for (const h of hayvanlar) { const k = yer.get(h.k); if (k) h.koy = k; else h.git = true; }
    // yazıcılar
    for (const i of insanlar) if (i.rol === 'kum') i.git = true;
    if (yazi) { const n = 7; for (let q = 0; q < n; q++) { const x = yazi.x + yazi.w * (q + 0.3 + rnd() * 0.4) / n, y = q % 2 ? yazi.y + yazi.h + 0.25 + rnd() * 0.3 : yazi.y + 0.1; const c = koyler.length ? koyler[q % koyler.length].c : q % 6; if (kiyi(x, y) > 0.2) insanlar.push({ k: null, rol: 'kum', x, y, x0: x, hiz: 0.2, c, v: q % 3 === 2 ? 1 : 0, f: rnd() * 10, al: 1, durum: 'kaz', t: rnd() * 5, yon: q % 2 ? 1 : -1, boy: 1, isikli: q % 2 === 0, soguma: rnd() * 5 }); } }
    sayimZamani = 0;
  }
  function sayim() {
    const yakin = g.kamera.z > 1.9, ist = []; let top = 0; const gc = kar(1, 0.5, yum(0.5, 0.95, geceDeg));
    for (const k of koyler) { const go = gorunur(k.x, k.y - k.e, k.r + 1); let n = go || !yakin ? [4, 6, 10, 15, 22][k.sv] * gc * (HALCARPAN[k.hal] == null ? 1 : HALCARPAN[k.hal]) * (yakin ? 1.5 : 0.8) : 0; if (k.sv === 0) n = Math.max(n, k.terk ? 0 : 3); ist.push([k, n, go]); top += n; }
    const yer = 100 - insanlar.filter((i) => i.rol === 'kum').length - savaslar.length * 12, m = top > yer ? yer / top : 1, say = new Map();
    for (const i of insanlar) if (i.koy && !i.git) say.set(i.k, (say.get(i.k) || 0) + 1);
    for (const [k, n, go] of ist) {
      const hed = Math.round(n * m); let v = say.get(k.id) || 0;
      while (v < hed) { const i = insanEkle(k); if (!i) break; if (!go) i.al = 1; v++; }
      if (v > hed) for (const i of insanlar) { if (v <= hed) break; if (i.k === k.id && !i.git && i.rol !== 'yolcu') { i.git = true; if (!go) i.al = 0; v--; } }
    }
    // yolcular
    const gy = yollar.filter((y) => y.p && y.p.length > 6), istY = Math.min(12, gy.length * 1.3) * gc; let yv = insanlar.filter((i) => i.rol === 'yolcu').length;
    for (let d = 0; d < 12 && yv < istY; d++) { const y = gy[rnd() * gy.length | 0], q = isinma ? rnd() * (y.p.length / 2 - 2) | 0 : 0, tr = rnd() < 0.5, b = y.a; insanlar.push({ k: null, rol: 'yolcu', yol: y.p, q, tr, x: null, y: null, hiz: 0.42 + rnd() * 0.25, c: halkRenk.get(b.halk) || 0, v: rnd() < 0.5 ? 0 : 1, f: rnd() * 9, al: 0, durum: 'yuru', t: 0, yon: 1, boy: 1, isikli: true, soguma: rnd() * 6, esek: rnd() < 0.3 }); yv++; }
    // hayvanlar
    const hs = new Map(); let ht = 0; for (const h of hayvanlar) if (!h.git) { hs.set(h.k, (hs.get(h.k) || 0) + 1); ht++; }
    for (const [k, , go] of ist) { if (!go || k.terk || ht >= 18 || (hs.get(k.id) || 0) >= (yakin ? 5 : 2) || !k.yapi.length) continue; const L = k.tarla.length ? k.tarla : k.yapi, b = L[rnd() * L.length | 0], x = b.x + (rnd() - 0.5) * 3, y = b.y + (rnd() - 0.5) * 3; if (gecilir(x, y) && !dolu[Math.floor(y * 2) * W * 2 + Math.floor(x * 2)]) { hayvanlar.push({ k: k.id, koy: k, tur: ['koyun', 'koyun', 'inek', 'keci'][rnd() * 4 | 0], x, y, hx: x, hy: y, t: rnd() * 6, yon: rnd() < 0.5 ? 1 : -1, f: rnd() * 9, al: isinma ? 1 : 0, yuru: false }); ht++; } }
    for (const h of hayvanlar) if (yakin && !gorunur(h.x, h.y, 3)) h.git = true;
  }
  function yurut(i, dt, hx, hy, hiz) { const dx = hx - i.x, dy = hy - i.y, l = Math.hypot(dx, dy); if (l < 0.05) return true; const a = Math.min(l, hiz * dt); i.x += dx / l * a; i.y += dy / l * a; if (Math.abs(dx) > 0.03) i.yon = dx > 0 ? 1 : -1; return l - a < 0.05; }
  function canlilar(dt, dunya, az) {
    sayimZamani -= dt; if (sayimZamani <= 0) { sayimZamani = 0.7; sayim(); if (isinma && koyler.length) isinma = false; }
    const dik = g.kamera.z > 2.6, bakar = gokyuzu >= 3;
    for (let q = insanlar.length - 1; q >= 0; q--) {
      const i = insanlar[q]; i.f += dt; i.soguma -= dt; i.al = kis(i.al + (i.git ? -dt * 2.2 : dt * 2), 0, 1); if (i.git && i.al <= 0) { insanlar.splice(q, 1); continue; }
      if (i.rol === 'yolcu') {
        if (i.x == null) { const p = i.yol, n = p.length / 2 - 1, j = i.tr ? n - i.q : i.q; i.x = p[j * 2]; i.y = p[j * 2 + 1]; }
        if (i.durum === 'yuru') { const p = i.yol, n = p.length / 2 - 1; if (i.q >= n) { i.git = true; continue; } const j = i.tr ? n - i.q - 1 : i.q + 1; if (yurut(i, dt, p[j * 2] + 0.1, p[j * 2 + 1] + 0.1, i.hiz)) i.q++; }
      } else if (i.durum === 'yuru') {
        const w = i.hedef; if (!w || yurut(i, dt, w[0], w[1], i.hiz * (i.koy && i.koy.hal === 'yangin' ? 2.3 : 1))) { i.durum = w && w[2] ? 'kaz' : 'dur'; i.t = 1 + rnd() * (w && w[2] ? 7 : 4); }
      } else if (i.durum === 'dur' || i.durum === 'kaz') {
        i.t -= dt; if (i.t <= 0) { if (i.rol === 'kum') { i.t = 3 + rnd() * 5; i.yon = -i.yon; } else if (i.koy && i.koy.hal === 'senlik' && rnd() < 0.7) { i.durum = 'dans'; i.t = 5 + rnd() * 8; } else { i.hedef = hedefSec(i.koy, i); i.durum = 'yuru'; } }
      } else if (i.durum === 'dans') { i.t -= dt; if (i.t <= 0) i.durum = 'dur'; }
      else { i.t -= dt; if (i.t <= 0) { i.durum = i.once || 'dur'; i.t = 0.5; i.soguma = (dik ? 3.5 : 7) + rnd() * 7; } }
      // durup sana bakarlar
      if (bakar && i.soguma < 0 && !i.git && (i.durum === 'yuru' || i.durum === 'dur' || i.durum === 'kaz') && i.al > 0.9) {
        const orta = Math.hypot((i.x - cx) / hw, (i.y - cy) / hh) < 0.8;
        if (rnd() < dt * (0.10 + gokyuzu * 0.035) * (dik && orta ? 2.6 : 1)) {
          i.once = i.durum; const z = rnd();
          i.durum = gokyuzu === 4 && i.v && z < 0.42 ? 'saklan' : z < (gokyuzu >= 5 ? 0.88 : gokyuzu === 4 ? 0.75 : 0.62) ? 'el' : 'bak'; i.t = 2.8 + rnd() * 2.8;
        } else if (i.soguma < -1) i.soguma = -1;
      }
    }
    for (let q = hayvanlar.length - 1; q >= 0; q--) { const h = hayvanlar[q]; h.f += dt; h.al = kis(h.al + (h.git ? -dt * 2 : dt * 2), 0, 1); if (h.git && h.al <= 0) { hayvanlar.splice(q, 1); continue; } if (h.yuru) { if (yurut(h, dt, h.hx, h.hy, 0.22)) { h.yuru = false; h.t = 3 + rnd() * 9; } } else { h.t -= dt; if (h.t <= 0) { const x = h.x + (rnd() - 0.5) * 2.2, y = h.y + (rnd() - 0.5) * 1.6; if (yolAcik(h.x, h.y, x, y) && !dolu[Math.floor(y * 2) * W * 2 + Math.floor(x * 2)]) { h.hx = x; h.hy = y; h.yuru = true; } else h.t = 1; } } }
    // tekneler
    const gs = kis(dunya.gemiler | 0, 0, 12); while (tekneler.length > gs) tekneler.pop();
    while (tekneler.length < gs) { const n = tekneler.length, is = iskeleler.length ? iskeleler[n % iskeleler.length] : null; let x = 0, y = 0, ok = false; for (let d = 0; d < 60 && !ok; d++) { if (is && d < 40) { const a = rnd() * TAU, r = 1.5 + rnd() * 5; x = is.x + Math.cos(a) * r; y = is.y + Math.sin(a) * r; } else { x = ar.kutu.x0 - 2 + rnd() * (ar.kutu.x1 - ar.kutu.x0 + 4); y = ar.kutu.y0 + rnd() * (ar.kutu.y1 - ar.kutu.y0); } const k = kiyi(x, y); ok = k < -1.1 && k > -6; } if (!ok) break; tekneler.push({ x, y, hx: x, hy: y, t: rnd() * 5, yon: rnd() < 0.5 ? 1 : -1, v: n % 4 === 3 ? 2 : n % 2, f: rnd() * 9, hiz: 0.35 + rnd() * 0.35, gid: false }); }
    for (const t of tekneler) { t.f += dt; if (t.gid) { if (yurut(t, dt, t.hx, t.hy, t.hiz * (geceDeg > 0.8 ? 0.45 : 1))) { t.gid = false; t.t = 2 + rnd() * 9; } } else { t.t -= dt; if (t.t <= 0) { for (let d = 0; d < 10; d++) { const a = rnd() * TAU, r = 3 + rnd() * 9, x = kis(t.x + Math.cos(a) * r, ar.kutu.x0 - 3, ar.kutu.x1 + 3), y = kis(t.y + Math.sin(a) * r, ar.kutu.y0 - 3, ar.kutu.y1 + 3); let ok = true; for (let q = 1; q <= 14 && ok; q++) { const k = kiyi(kar(t.x, x, q / 14), kar(t.y, y, q / 14)); ok = k < -0.9 && k > -8; } if (ok) { t.hx = x; t.hy = y; t.gid = true; break; } } t.t = 1; } } }
    // kuşlar: gündüz iki sürü, birkaç martı
    const ks = az ? 6 : Math.round(16 * (1 - yum(0.3, 0.7, geceDeg))); while (kuslar.length > ks) kuslar.pop();
    while (kuslar.length < ks) { const n = kuslar.length; kuslar.push({ s: n < 7 ? 0 : n < 12 ? 1 : 2 + n, o: n < 7 ? n : n < 12 ? n - 7 : 0, f: rnd() * 9 }); }
    const bs = kis(dunya.balonlar | 0, 0, 4); while (balonlar.length > bs) balonlar.pop(); while (balonlar.length < bs) balonlar.push({ x: kar(ar.kutu.x0, ar.kutu.x1, rnd()), y: kar(ar.kutu.y0 + 10, ar.kutu.y1 - 10, (balonlar.length + 0.5) / 4), h: 4 + rnd() * 2.5, f: rnd() * 9, v: balonlar.length, hiz: 0.16 + rnd() * 0.12 });
    for (const b of balonlar) { b.f += dt; b.x += b.hiz * dt; b.y += Math.sin(b.f * 0.07) * 0.05 * dt; if (b.x > ar.kutu.x1 + 7) b.x = ar.kutu.x0 - 7; }
  }
  function savaslariBul(d) {
    savaslar = []; const L = d.koyler || [];
    for (const s of (d.savaslar || []).slice(0, 2)) {
      if (!s) continue; let en = null, d0 = 1e9; for (const a of L) if (a.halk === s.a) for (const b of L) if (b.halk === s.b) { const q = Math.hypot(a.x - b.x, a.y - b.y); if (q < d0) { d0 = q; en = [a, b]; } }
      if (!en) continue; const mx = (en[0].x + en[1].x) / 2 + 0.5, my = (en[0].y + en[1].y) / 2 + 0.5; let yer = null, p0 = 1e9;
      for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const X0 = mx + x, Y0 = my + y; let iyi = 0; for (let u = -2; u <= 2; u++) for (let v = -1; v <= 1; v++) if (gecilir(X0 + u, Y0 + v) && turu(X0 + u, Y0 + v) !== TEPE) iyi++; const p = Math.hypot(x, y) - iyi * 1.6; if (iyi > 9 && p < p0) { p0 = p; yer = [X0, Y0]; } }
      if (yer) savaslar.push({ x: yer[0], y: yer[1], a: halkRenk.get(s.a) || 0, b: halkRenk.get(s.b) || 0, sol: en[0].x <= en[1].x, f: karma(yer[0], yer[1], 2) * 9 });
    }
  }

  // ---------------- WebGL kaynakları (bağlam kaybolursa yeniden kurulur)
  let S = null, PD, PA, PN, PB, vDur, vZem, vDin, vBas, vTam, vAr, iAr, iQ, qKap = 0, satir = null, SN = 1, kayip = false;
  const D = {}, dyn = new Yigin(400, NB), bas = new Yigin(1200, BB), etY = new Yigin(60, BB);
  const etC = document.createElement('canvas'); let etX = null; const etiketler = new Map();
  function indisSagla(n) {
    if (n <= qKap) return; qKap = Math.max(n + 500, 8000); const a = new Uint32Array(qKap * 6);
    for (let i = 0, o = 0, v = 0; i < qKap; i++, v += 4) { a[o++] = v; a[o++] = v + 1; a[o++] = v + 2; a[o++] = v; a[o++] = v + 2; a[o++] = v + 3; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iQ); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW);
  }
  function glKur() {
    PD = program(gl, V_DENIZ, F_DENIZ, ['aP']); PA = program(gl, V_ARAZI, F_ARAZI, ['aP']);
    PN = program(gl, V_NESNE, F_NESNE, ['aA', 'aK', 'aU', 'aP', 'aC']); PB = program(gl, V_BASIT, F_BASIT, ['aP', 'aU', 'aC', 'aE']);
    const sy = sayfaCiz(tohum); S = sy.S;
    D.A = doku(gl, sy.A, 0, 0, { carp: true, mip: true }); D.B = doku(gl, sy.B, 0, 0, { carp: true, mip: true }); sy.A.width = sy.B.width = 1;
    D.T1 = doku(gl, ar.T1, ar.GW, ar.GH); D.T2 = doku(gl, ar.T2, ar.GW, ar.GH); D.T3 = doku(gl, ar.T3, ar.GW, ar.GH);
    const gd = gurultuDokusu(tohum); D.G = doku(gl, gd.D, gd.n, gd.n, { tekrar: true, mip: true });
    D.Bo = doku(gl, boyaC); D.Lm = doku(gl, lmC); const bos = document.createElement('canvas'); bos.width = bos.height = 4; D.Yz = doku(gl, bos); D.Et = doku(gl, bos);
    for (const f of [() => (vDur = gl.createBuffer()), () => (vZem = gl.createBuffer()), () => (vDin = gl.createBuffer()), () => (vBas = gl.createBuffer()), () => (vTam = gl.createBuffer()), () => (vAr = gl.createBuffer()), () => (iAr = gl.createBuffer()), () => (iQ = gl.createBuffer())]) f();
    gl.bindBuffer(gl.ARRAY_BUFFER, vTam); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    // arazi ızgarası: önden arkaya satırlar
    const n = 3, nx = W * n + 1, ny = H * n + 1, V = new Float32Array(nx * ny * 3), ic = new Uint8Array(nx * ny);
    for (let j = 0, p = 0; j < ny; j++) for (let i = 0; i < nx; i++, p++) { V[p * 3] = i / n; V[p * 3 + 1] = j / n; V[p * 3 + 2] = yukselti(i / n, j / n); ic[p] = kiyi(i / n, j / n) > -0.45 ? 1 : 0; }
    const I = []; satir = new Int32Array(ny + 1);
    for (let j = ny - 2, r = 0; j >= 0; j--, r++) { satir[r] = I.length; for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (ic[a] || ic[a + 1] || ic[a + nx] || ic[a + nx + 1]) I.push(a, a + nx, a + nx + 1, a, a + nx + 1, a + 1); } satir[r + 1] = I.length; }
    SN = n; gl.bindBuffer(gl.ARRAY_BUFFER, vAr); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iAr); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW);
    qKap = 0; indisSagla(8000); imza = ''; boyaTaze = lmTaze = etiketTaze = false; yaziYukle();
  }
  const kaybol = (e) => { e.preventDefault(); kayip = true; }, geriGel = () => { kayip = false; glKur(); };
  function yaziYukle() { if (gl && yazi) { gl.deleteTexture(D.Yz); D.Yz = doku(gl, yazi.c); } }

  // ---------------- etiketler
  function etiketCiz() {
    etiketTaze = true; etC.width = 1024; etC.height = 512; etX = etC.getContext('2d'); const x = etX; let px = 4, py = 4; const eski = new Map(etiketler); etiketler.clear();
    const koyul = (id, ad, boy, egik, o) => {
      if (!ad) return; const b = Math.round(boy * dpr), h = Math.ceil(b * 1.65);
      x.font = (egik ? 'italic 500 ' : '600 ') + b + 'px "Iowan Old Style","Palatino Linotype",Palatino,"Noto Serif",Georgia,serif'; try { x.letterSpacing = (egik ? 0.6 : 0.3) * dpr + 'px'; } catch (e) { /* eski tarayıcı */ }
      const g2 = Math.min(1000, Math.ceil(x.measureText(ad).width) + 12 * dpr); if (px + g2 > 1020) { px = 4; py += h + 4; } if (py + h > 508) return;
      x.textBaseline = 'middle'; x.lineJoin = 'round'; const tx = px + 6 * dpr, ty = py + h / 2;
      x.strokeStyle = 'rgba(8,18,28,.34)'; x.lineWidth = 5 * dpr; x.strokeText(ad, tx, ty); x.strokeStyle = 'rgba(8,18,28,.62)'; x.lineWidth = 2.4 * dpr; x.strokeText(ad, tx, ty);
      x.fillStyle = egik ? '#d9e6e2' : '#fbf0d6'; x.fillText(ad, tx, ty);
      const e = eski.get(id); etiketler.set(id, Object.assign(o, { s: { u0: px / 1024, v0: py / 512, u1: (px + g2) / 1024, v1: (py + h) / 512, x0: -0.5, x1: 0.5, y0: -0.5, y1: 0.5 }, g: g2, h, al: e ? e.al : 0 })); px += g2 + 4;
    };
    for (const k of koyler) if (!k.terk || k.yapi.length > 3) koyul('k' + k.id, k.ad, k.terk ? 9.5 : [10.5, 11, 12, 13, 14.5][k.sv], k.terk, { k, o: k.terk ? 0 : k.sv * 1e6 + k.nufus + 1 });
    ar.yerler.forEach((y, i) => { if (y && y.ad) koyul('y' + i, y.ad, 10.5, true, { yer: y, o: -i - 1 }); });
    if (gl) { gl.deleteTexture(D.Et); D.Et = doku(gl, etC, 0, 0, { carp: true }); }
  }
  function etiketYerlestir(dt) {
    etY.n = 0; const L = [...etiketler.values()].sort((a, b) => b.o - a.o), kutular = []; const z = g.kamera.z, enCok = z < 1.35 ? 9 : z < 2 ? 12 : 30; let n = 0;
    if (yazi) kutular.push([X(yazi.x + yazi.w / 2), Y(yazi.y + yazi.h / 2, 0.1), yazi.w * OL, yazi.h * OL]);
    const uyar = (x, y, w, h) => { for (const q of kutular) if (Math.abs(q[0] - x) < (q[2] + w) / 2 + 3 * dpr && Math.abs(q[1] - y) < (q[3] + h) / 2) return false; return true; };
    for (const e of L) {
      const w = e.g - 8 * dpr, h = e.h * 0.8; let x, y, ok = e.k ? n < enCok : z > 1.75;
      if (e.k) {
        const a = Y(e.k.y + e.k.r * 0.62 + 0.35, e.k.e) + e.h * 0.5, u = Y(e.k.y - e.k.r * 0.75 - 1.1, e.k.e) - e.h * 0.5; x = X(e.k.x); if (x > -w && x < EW + w) x = kis(x, w / 2 + 4 * dpr, EW - w / 2 - 4 * dpr);
        y = a; if (ok) { const once = e.ustte ? [u, a] : [a, u]; if (uyar(x, once[0], w, h)) y = once[0]; else if (uyar(x, once[1], w, h)) y = once[1]; else ok = false; e.ustte = ok && y === u; }
      } else { x = X(e.yer.x + 0.5); y = Y(e.yer.y + 0.5, yukselti(e.yer.x, e.yer.y)); ok = ok && uyar(x, y, w, h); }
      if (ok && x > -w && x < EW + w && y > -h && y < EH + h) { kutular.push([x, y, w, h]); if (e.k) n++; }
      e.al = kis(e.al + (ok ? dt * 3.5 : -dt * 5), 0, 1); e.kx = x; e.ky = y; e.kg = w; e.kh = h;
      if (e.al > 0.01) etY.damga(e.s, Math.round(x), Math.round(y), e.g, e.h, 0, 1, 1, 1, e.al * (e.k ? (e.k.terk ? 0.46 : 0.96) : 0.72) * (e.k && z > 5.2 ? 0.75 : 1), 0);
    }
  }

  // ---------------- tek seferlik etkiler
  const etkiler = []; const SURE = { yagmur: 5.2, yildirim: 2.2, bereket: 4.2, fisilti: 4.2, kaya: 3.6 };
  function efekt(tur, x, y) { if (!SURE[tur]) return; if (etkiler.length > 5) etkiler.shift(); etkiler.push({ tur, x: +x || 0, y: +y || 0, t: 0, s: SURE[tur], r: rnd() * 1e6 | 0, e: Math.max(0, yukselti(x, y)) }); etkin = 1; }
  const noktaL = [];
  function etkiCiz(dt, az) {
    const k = OL;
    for (let q = etkiler.length - 1; q >= 0; q--) {
      const f = etkiler[q]; f.t += dt; if (f.t > f.s) { etkiler.splice(q, 1); continue; }
      const t = f.t, u = t / f.s, x = X(f.x), y = Y(f.y, f.e), r = (i, j) => karma(f.r, i, j || 0);
      if (f.tur === 'yagmur') {
        const a = yum(0, 0.5, t) * yum(f.s, f.s - 1.1, t), kr = 0.35 + (1 - geceDeg) * 0.4;
        for (let i = 0; i < 46; i++) { const p = kesir(t * 1.7 + r(i)), rx = (r(i, 1) - 0.5) * 6.4, ry = (r(i, 2) - 0.5) * 3.4; bas.damga(S.cizgi, x + rx * k + p * 0.3 * k, y + ry * k - (1 - p) * 5.2 * k, 0.8 * k, 1.8 * dpr, 1.52, 0.72, 0.85, 0.95, 0.62 * a, 0); if (p > 0.82) bas.damga(S.halka, x + rx * k, y + ry * k, (p - 0.8) * 3 * k, (p - 0.8) * 1.6 * k, 0, 0.8, 0.9, 1, (1 - p) * 3 * a, 0.5); }
        for (let i = 0; i < 4; i++) bas.damga(S['bulut_' + i % 2], x + (r(i, 4) - 0.5) * 4 * k, y - (5.2 + r(i, 5) * 0.7) * k, 7 * k, 3.4 * k, 0, kr, kr * 1.04, kr * 1.12, 0.85 * a, 0);
      } else if (f.tur === 'yildirim') {
        const p = az ? 0.45 : 1, a = t < 0.09 ? 1 : t < 0.16 ? 0.25 : yum(0.55, 0.16, t);
        if (a > 0.01) { let bx = x - 1.3 * k, by = y - 11 * k; for (let i = 0; i < 9; i++) { const nx2 = kar(x - 1.3 * k, x, (i + 1) / 9) + (i < 8 ? (r(i) - 0.5) * 1.7 * k : 0), ny2 = kar(y - 11 * k, y, (i + 1) / 9), l = Math.hypot(nx2 - bx, ny2 - by), ac = Math.atan2(ny2 - by, nx2 - bx); bas.damga(S.cizgi, (bx + nx2) / 2, (by + ny2) / 2, l * 1.7, 0.9 * k, ac, 0.75, 0.82, 1, a * p, 1); bas.damga(S.cizgi, (bx + nx2) / 2, (by + ny2) / 2, l * 1.6, 0.34 * k, ac, 1, 1, 1, a * p, 1); bx = nx2; by = ny2; } bas.damga(S.isik, x, y, 9 * k, 7 * k, 0, 0.8, 0.86, 1, a * 0.8 * p, 1); noktaL.push([f.x, f.y, 15, 2.6 * a * p, 0.7, 0.8, 1]); }
        for (let i = 0; i < 6; i++) { const m = kis(t / 2.2, 0, 1); bas.damga(S.duman, x + (r(i, 7) - 0.5) * k + m * 0.5 * k, y - m * (1.2 + r(i, 8)) * k, (0.6 + m * 1.4) * k, (0.6 + m * 1.4) * k, r(i) * 6, 0.35, 0.34, 0.36, 0.5 * (1 - m) * yum(0.1, 0.3, t), 0); }
      } else if (f.tur === 'bereket') {
        const a = yum(0, 0.4, t) * yum(f.s, f.s - 1.4, t); noktaL.push([f.x, f.y, 7, 0.75 * a, 1, 0.82, 0.38]);
        for (let i = 0; i < 44; i++) { const p = kesir(t * 0.32 + r(i)), ac = r(i, 1) * TAU + t * 0.9, R0 = (0.5 + r(i, 2) * 2.7) * (1 - p * 0.45); bas.damga(S.isik, x + Math.cos(ac) * R0 * k, y + Math.sin(ac) * R0 * 0.5 * k - p * 3.2 * k, 0.34 * k, 0.34 * k, 0, 1, 0.82, 0.36, a * Math.sin(p * Math.PI) * 1.2, 0.85); }
        for (let i = 0; i < 12; i++) { const ac = i / 12 * TAU, R0 = 1.1 + (i % 3) * 0.65, b = yum(0.1 * i / 2, 0.1 * i / 2 + 0.7, t) * yum(f.s, f.s - 0.7, t); if (b > 0.02) dyn.dik(S['cicek_' + i % 3], f.x + Math.cos(ac) * R0, f.y + Math.sin(ac) * R0 * 0.8, yukselti(f.x + Math.cos(ac) * R0, f.y + Math.sin(ac) * R0 * 0.8), 0.95 * b, 0, 0, 0, 0.03, 1, 1, 1, 1); }
      } else if (f.tur === 'fisilti') {
        for (let i = 0; i < 5; i++) { const p = u * 1.7 - i * 0.16; if (p > 0 && p < 1) bas.damga(S.halka, x, y - 0.2 * k, p * 9 * k, p * 5.6 * k, 0, 0.82, 0.93, 0.92, (1 - p) * 0.8, 0.7); }
        const a = yum(0, 0.5, t) * yum(f.s, f.s - 1.5, t); noktaL.push([f.x, f.y, 6, 0.4 * a, 0.6, 0.85, 0.9]);
        for (let i = 0; i < 26; i++) { const p = kesir(t * 0.24 + r(i)); bas.damga(S.isik, x + (Math.sin(p * 7 + i) * 0.5 + (r(i, 1) - 0.5) * 2.2) * k, y + (1 - p) * -7 * k, 0.28 * k, 0.28 * k, 0, 0.8, 0.95, 0.95, a * Math.sin(p * Math.PI), 0.9); }
      } else if (f.tur === 'kaya') {
        const d = 0.8; if (t < d) { const p = t / d, q2 = p * p, mx = x - (1 - q2) * 11 * k, my = y - (1 - q2) * 19 * k, ac = Math.atan2(-19, -11); bas.damga(S.isin, mx, my, 9 * k, 1.7 * k, ac, 1, 0.62, 0.26, 0.95, 1); bas.damga(S.isik, mx, my, 3 * k, 3 * k, 0, 1, 0.8, 0.5, 1, 1); bas.damga(S.nokta, mx, my, 0.6 * k, 0.6 * k, 0, 0.35, 0.25, 0.22, 1, 0); noktaL.push([f.x, f.y, 10, q2 * 1.1, 1, 0.6, 0.3]); } else {
          const v = t - d, a = yum(0.9, 0, v); noktaL.push([f.x, f.y, 13, 2.2 * a * (az ? 0.5 : 1) + 0.35 * yum(2.8, 0.4, v), 1, 0.62, 0.3]); bas.damga(S.isik, x, y, (6 + v * 5) * k, (4 + v * 3) * k, 0, 1, 0.75, 0.42, a * 0.8, 1);
          bas.damga(S.halka, x, y, (1 + v * 9) * k, (0.7 + v * 5.4) * k, 0, 1, 0.86, 0.66, yum(1.1, 0, v) * 0.8, 0.5);
          for (let i = 0; i < 16; i++) { const ac = i / 16 * TAU + r(i), R0 = yum(0, 1.4, v) * (1.3 + r(i, 2) * 1.9), o = 0.42 + 0.3 * (1 - geceDeg); bas.damga(S.duman, x + Math.cos(ac) * R0 * k, y + Math.sin(ac) * R0 * 0.55 * k - v * 0.5 * k, (0.9 + v * 1.1) * k, (0.9 + v) * k, ac, o * 1.05, o * 0.92, o * 0.78, 0.7 * yum(2.7, 0.2, v), 0); const h = v * (2.6 + r(i, 3) * 2.4) - v * v * 3.6; if (h > -0.05) bas.damga(S.nokta, x + Math.cos(ac) * v * (1.4 + r(i, 4)) * k, y + Math.sin(ac) * v * 0.9 * k - h * k, 0.17 * k, 0.17 * k, 0, 0.3, 0.24, 0.2, 1, 0); }
        }
      }
    }
  }

  // ---------------- yumuşayan hava
  const hv = { kapali: 0, kurak: 0, yagmur: 0, kar: 0, ruzgar: 0 }; let simsek = 0, simsekT = 4, T = 0, sonDunya = null, mevTick = null, mevHiz = 0.3; const mev = [0, 0, 0, 0];
  const poz2 = ['yur1', 'dur', 'yur2', 'dur'];

  function ciz(dunya, o) {
    o = o || {}; dunya = dunya || {}; const ms = isFinite(o.ms) ? +o.ms : (sonMs || 0) + 16, az = !!o.azHareket;
    if (kayip || (gl && gl.isContextLost())) return false;
    if (!EW || canvas.width !== EW || canvas.height !== EH || payImza !== ((g.pay && g.pay.ust) || 0) + '|' + ((g.pay && g.pay.alt) || 0)) boyut();
    let dt = sonMs == null ? 0 : (ms - sonMs) / 1000; if (!(dt >= 0)) dt = 0;
    const kam = g.kamera.x.toFixed(4) + g.kamera.y.toFixed(4) + g.kamera.z.toFixed(4), acele = ucus || etkiler.length || etkin > 0 || kam !== sonKam;
    // beklerken saniyede ~30 kare: gece boyu açık kalan telefon ısınmasın
    if (!acele && ms >= sonMs && ms - sonCiz < 27 && sonMs != null) return false;
    sonMs = ms; dt = Math.min(dt, 0.12); sonCiz = ms; etkin = Math.max(0, etkin - dt * 3); T += dt * (az ? 0.22 : 1);
    if (ucus) { ucus.t += dt / ucus.s; const t = az ? 1 : kis(ucus.t, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, k = g.kamera; k.z = Math.exp(kar(Math.log(ucus.a.z), Math.log(ucus.b.z), e)); const w = Math.abs(ucus.a.z - ucus.b.z) < 0.05 ? e : (1 / k.z - 1 / ucus.a.z) / (1 / ucus.b.z - 1 / ucus.a.z); k.x = kar(ucus.a.x, ucus.b.x, w); k.y = kar(ucus.a.y, ucus.b.y, w); if (t >= 1) ucus = null; }
    kameraSinirla(); sonKam = g.kamera.x.toFixed(4) + g.kamera.y.toFixed(4) + g.kamera.z.toFixed(4);

    // dünya değişti mi?
    if ((dunya.tick !== imzaTick || dunya !== imzaDunya || imza === '') && !(imza !== '' && dunya === imzaDunya && Math.abs(dunya.tick - imzaTick) > 1 && ms - sonKurma < 140 && ms >= sonKurma)) {
      sonKurma = ms;
      imzaTick = dunya.tick; imzaDunya = dunya; halkRenk.clear(); for (const h of Array.isArray(dunya.halklar) ? dunya.halklar : []) if (h) halkRenk.set(h.id, renkNo(h.renk));
      gokyuzu = dunya.gokyuzu | 0; const ym = dunya.kumYazisi ? String(dunya.kumYazisi) : null;
      if (ym !== yaziMetin) { yaziMetin = ym; yazi = ym && ar.kumsal ? kumYazisiCiz(ym, ar.kumsal) : null; yaziBas = sonDunya === null || az ? -1e9 : ms; imza = ''; yaziYukle(); }
      temiz = suz(dunya); yollariGuncelle(temiz); savaslariBul(temiz); const im = imzaAl(temiz) + '|' + yollar.length + '|' + ym;
      if (im !== imza) { imza = im; dunyayiKur(temiz); } sonDunya = 1;
    }
    yolIsle(isinma ? 60 : 1); if (imza === '') { imza = imzaAl(temiz) + '|' + yollar.length + '|' + yaziMetin; dunyayiKur(temiz); }

    // ışık ve hava
    const L = gununIsigi(isFinite(o.saat) ? +o.saat : 12), hava = dunya.hava || 'acik', yak = (a, b, s) => a + (b - a) * (dt === 0 ? 1 : 1 - Math.exp(-dt / s)); geceDeg = L.gece;
    hv.kapali = yak(hv.kapali, { yagmur: 0.72, firtina: 1, kar: 0.55 }[hava] || 0, 1.6); hv.kurak = yak(hv.kurak, hava === 'kuraklik' ? 1 : 0, 2); hv.yagmur = yak(hv.yagmur, hava === 'yagmur' ? 0.7 : hava === 'firtina' ? 1 : 0, 0.9); hv.kar = yak(hv.kar, hava === 'kar' ? 1 : 0, 0.9); hv.ruzgar = yak(hv.ruzgar, hava === 'firtina' ? 1 : 0, 1.5);
    const kp = hv.kapali, gri = (c, m) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return karis(c, [l * 0.94, l, l * 1.07], m); };
    L.gun = gri(L.gun, kp * 0.6).map((v) => v * (1 - kp * 0.68)); L.ort = gri(L.ort, kp * 0.5).map((v) => v * (1 - kp * 0.05)); for (const q of ['d1', 'd2', 'd3']) L[q] = gri(L[q], kp * 0.45).map((v) => v * (1 - kp * 0.2)); L.ay *= 1 - kp * 0.6; L.gunG *= 1 - kp; L.sis = gri(L.sis, kp * 0.5);
    simsek = Math.max(0, simsek - dt * 4); simsekT -= dt; if (hv.ruzgar > 0.6 && simsekT < 0) { simsekT = 3 + rnd() * 8; simsek = az ? 0.2 : 1; } if (simsek > 0) L.ort = L.ort.map((v, i) => v + simsek * simsek * [0.28, 0.32, 0.42][i]);
    const mv = kis(dunya.mevsim | 0, 0, 3), tk = +dunya.tick || 0; if (mevTick == null || Math.abs(tk - mevTick) > 1) mevHiz = 0.3; else if (tk !== mevTick) mevHiz = 1.5; mevTick = tk;
    { const y = dt === 0 ? 1 : 1 - Math.exp(-dt / mevHiz); let t = 0; for (let i = 0; i < 4; i++) { mev[i] += ((i === mv ? 1 : 0) - mev[i]) * y; if (mev[i] < 0.002) mev[i] = 0; t += mev[i]; } for (let i = 0; i < 4; i++) mev[i] /= t; }
    const kar_ = kis(mev[3] + hv.kar * 0.2, 0, 1), pen = L.pencere, lmG = yum(0.06, 0.62, L.gece) * 0.95;
    if (!boyaTaze) { boya(); gl && (gl.deleteTexture(D.Bo), D.Bo = doku(gl, boyaC)); } if (!lmTaze || Math.abs(lmPen - pen) > 0.02) { isikHaritasi(pen); gl && (gl.deleteTexture(D.Lm), D.Lm = doku(gl, lmC)); } if (!etiketTaze) etiketCiz();

    canlilar(dt, dunya, az); dyn.n = 0; bas.n = 0; noktaL.length = 0;
    sahne(dunya, L, mev, pen, az, dt, ms); etkiCiz(dt, az); etiketYerlestir(dt || 1);
    if (gl) glCiz(L, mev, kar_, pen, lmG); else ciz2B(L, mev, kar_, pen);
    return true;
  }

  // ---------------- hareketli her şey
  function sahne(dunya, L, mev, pen, az, dt, ms) {
    const z = g.kamera.z, k = OL, gece = L.gece, ge = yum(0.25, 0.8, gece), bin = kar(1.5, 1, yum(1, 3.6, z)), ins = kar(1.75, 1, yum(1, 3.6, z)), gun = 1 - ge;
    const boyIsik = 0.45 + 0.55 * yum(1, 3, z);
    for (const d of degirmenler) if (gorunur(d.x, d.y, 2)) dyn.donen(S.kanat, d.x, d.y + 0.04, d.e, 1.02 * d.ol, 0.86 * d.ol, d.terk ? d.f : -(T * (0.55 + hv.ruzgar * 1.6) + d.f), 3, 0.92);
    // insanlar
    for (const i of insanlar) {
      if (i.x == null || i.al < 0.02 || !gorunur(i.x, i.y, 1)) continue; const e = yukselti(i.x, i.y) + 0.02; let p = 'dur', zip = 0, ol = i.boy;
      if (i.durum === 'yuru') { p = poz2[(i.f * 7 * (0.6 + i.hiz)) & 3]; zip = Math.abs(Math.sin(i.f * 5)) * 0.02; } else if (i.durum === 'kaz') p = i.v ? (Math.sin(i.f * 3) > 0 ? 'dur' : 'yur1') : Math.sin(i.f * 4) > -0.2 ? 'kaz' : 'dur';
      else if (i.durum === 'bak') { p = 'bak'; ol *= 1.16; } else if (i.durum === 'el') { p = Math.sin(i.f * 9) > 0 ? 'el1' : 'el2'; ol *= 1.18; zip = Math.max(0, Math.sin(i.f * 9)) * 0.05; } else if (i.durum === 'saklan') { p = 'saklan'; ol *= 1.05; } else if (i.durum === 'dans') { p = ['el1', 'yur1', 'el2', 'yur2'][(i.f * 5) & 3]; zip = Math.abs(Math.sin(i.f * 8)) * 0.09; }
      const s = S['insan_' + i.c + '_' + i.v + '_' + p] || S['insan_' + i.c + '_' + i.v + '_dur'], fn = i.isikli && ge > 0.05 ? ge : 0, bakis = i.durum === 'el' || i.durum === 'bak';
      dyn.dik(s, i.x, i.y, e + zip, ol * 1.16, 4, 0, fn * 0.85 + (bakis ? ge * 0.35 : 0), 0, 1, 1, 1, i.al, i.yon < 0);
      if (i.esek) dyn.dik(S['esek_' + ((i.f * 5 | 0) & 1)], i.x - i.yon * 0.75, i.y + 0.03, e, 0.95, 4, 0, fn * 0.6, 0, 1, 1, 1, i.al, i.yon < 0);
      const ax = X(i.x), ay = Y(i.y, e);
      if (fn) { const h = i.durum === 'el' ? 0.62 + Math.sin(i.f * 9) * 0.08 : 0.24, lx = ax + i.yon * 0.17 * ins * k, ly = ay - h * ins * k; bas.damga(S.isik, ax, ay - 0.05 * k, 1.9 * k * ins, 1.25 * k * ins, 0, 1, 0.62, 0.26, 0.42 * fn * i.al, 1); bas.damga(S.isik, lx, ly, 0.62 * k * ins, 0.62 * k * ins, 0, 1, 0.74, 0.36, 0.95 * fn * i.al, 1); bas.damga(S.nokta, lx, ly, 0.10 * k * ins, 0.12 * k * ins, 0, 1, 0.93, 0.7, fn * i.al, 0.3); }
      if (i.durum === 'el' && z > 2.4) for (let q = -1; q <= 1; q++) { const n = 0.13 + 0.05 * Math.sin(i.f * 9); bas.damga(S.cizgi, ax + q * 0.23 * k * ins, ay - (1.06 + (q ? 0 : 0.08) + n) * k * ins, 0.2 * k * ins, 0.13 * k * ins, -Math.PI / 2 + q * 0.6, 1, 0.95, 0.78, 0.9 * i.al * yum(2.4, 3.2, z), 0); }
    }
    for (const h of hayvanlar) if (gorunur(h.x, h.y, 1)) dyn.dik(S[h.tur + '_' + (h.yuru ? (h.f * 4 | 0) & 1 : 0)], h.x, h.y, yukselti(h.x, h.y), h.tur === 'inek' ? 0.92 : 0.86, 4, 0, 0, 0, 1, 1, 1, h.al, h.yon < 0);
    // tekneler
    for (const t of tekneler) { if (!gorunur(t.x, t.y, 2)) continue; const s = Math.sin(t.f * 1.3) * 0.03, x = X(t.x), y = Y(t.y, 0), b = kar(1.35, 1, yum(1, 3.4, z));
      if (t.gid) for (let q = 1; q < 4; q++) bas.damga(S.cizgi, x - t.yon * (0.35 + q * 0.42) * k * b, y + 0.03 * k, 0.9 * k, 0.22 * k, 0, 0.9, 0.96, 0.98, (0.42 - q * 0.1) * (0.35 + 0.65 * gun), 0);
      dyn.dik(S['tekne_' + t.v], t.x, t.y, s, 0.82 * b, 0, 0, 0, 0.02, 1, 1, 1, 1, t.yon < 0);
      if (ge > 0.02) { const lx = x - t.yon * 0.36 * k * b, ly = y - 0.36 * k * b; bas.damga(S.isik, lx, ly, 2.3 * k * b, 1.9 * k * b, 0, 1, 0.66, 0.3, 0.6 * ge, 1); bas.damga(S.isik, lx, y + 0.85 * k, 0.5 * k, 2.9 * k, Math.sin(t.f * 2) * 0.05, 1, 0.62, 0.28, 0.5 * ge, 1); bas.damga(S.nokta, lx, ly, 0.13 * k * b, 0.13 * k * b, 0, 1, 0.94, 0.75, ge, 0.3); } }
    // balonlar: yüksekte, en önde (ayak noktası ileri kaydırılır)
    for (const b of balonlar) { const h = b.h + Math.sin(b.f * 0.35) * 0.25, y = b.y; if (!gorunur(b.x, y, 9)) continue; bas.damga(S.duman, X(b.x + 0.6), Y(y, Math.max(0, yukselti(b.x, y))), 2.6 * k, 1.3 * k, 0, 0.03, 0.05, 0.1, 0.4 * (0.4 + gun * 0.6), 0); dyn.dik(S['balon_' + b.v % 4], b.x, y + 40, 40 + h, 1.25 * kar(1.5, 1, yum(1, 3.4, z)), 0, 0, 0, 0, 1, 1, 1, 1); if (ge > 0.02) bas.damga(S.isik, X(b.x), Y(y, h + 1.2), 4.4 * k, 4.4 * k, 0, 1, 0.6, 0.26, (0.36 + 0.12 * Math.sin(b.f * 3)) * ge, 1); }
    // kuşlar
    for (const q of kuslar) { const a = T * (q.s < 2 ? 0.045 : 0.09) + q.s * 2.1, ox = Math.cos(a) * (q.s < 2 ? 21 : 13) + (ar.kutu.x0 + ar.kutu.x1) / 2, oy = Math.sin(a * 1.37 + q.s) * (q.s < 2 ? 34 : 42) + (ar.kutu.y0 + ar.kutu.y1) / 2, d = q.o, sx = d ? ((d % 2 ? 1 : -1) * Math.ceil(d / 2) * 0.62) : 0, sy = d ? Math.ceil(d / 2) * 0.5 : 0, x = ox + sx + Math.sin(T * 0.7 + q.f) * 0.14, y = oy + sy, h = 5.5; if (!gorunur(x, y - h, 1)) continue; dyn.dik(S['kus_' + [0, 1, 2, 1][(T * (5 + q.f * 0.2) + q.f) & 3]], x, y + 40, 40 + h, kar(1.5, 1, yum(1, 3, z)), 0, 0, 0, 0, 1, 1, 1, 0.95 * (1 - ge)); }

    // pencerelerin hâlesi: köyleri uzaktan parlatır
    if (lmPen > 0.01 && ge > 0.01) for (const l of isiklar) { if (!gorunur(l.x, l.y, 2)) continue; const a = yum(0.05, -0.05, l.th - pen); if (a < 0.02) continue; const s = (1.6 + l.g * 1.3) * kar(1.3, 1, yum(1, 3, z)) * k; bas.damga(S.isik, X(l.x), Y(l.y, l.e), s, s * 0.88, 0, l.r[0], l.r[1], l.r[2], a * ge * kar(0.52, 0.26, yum(1, 4, z)), 1); }
    // baca dumanı
    let nb = 0; const dr = 0.5 + 0.45 * gun; for (const b of bacalar) { if (z < 1.6 && nb > 9) break; if (nb > 15) break; if (!gorunur(b.x, b.y, 1) || (gece > 0.9 && b.f % 1 > 0.45)) continue; nb++; for (let q = 0; q < 5; q++) { const p = kesir(T * 0.11 + b.f + q / 5), w = Math.sin(T * 0.5 + b.f + p * 4) * 0.16; bas.damga(S.duman, X(b.x) + (p * p * 1.5 + w * p) * k * bin, Y(b.y, b.e * bin) - p * 1.7 * k * bin, (0.26 + p * 0.95) * k * b.b * bin, (0.26 + p * 0.95) * k * b.b * bin, b.f + p, dr * (0.95 + L.gun[0] * 0.1), dr * 0.97, dr, 0.5 * yum(0, 0.12, p) * (1 - p) * b.b, 0); } }
    // kamp ateşi
    for (const a of kampAtes) if (gorunur(a.x, a.y, 2)) { const t = 0.8 + 0.2 * Math.sin(T * 11 + a.f) * Math.sin(T * 7.3); dyn.dik(S.odun, a.x, a.y, a.e, 0.8, 0, 0, 0, 0, 1, 1, 1, 1); dyn.dik(S.ates, a.x, a.y + 0.02, a.e + 0.06, 0.5 * t + 0.08, 0, 0, 0, 0.1, 1, 1, 1, 1); bas.damga(S.isik, X(a.x), Y(a.y, a.e + 0.25), 5 * k, 3.8 * k, 0, 1, 0.55, 0.2, 0.55 * t * ge + 0.08, 1); for (let q = 0; q < 4; q++) { const p = kesir(T * 0.4 + q / 4 + a.f); bas.damga(S.nokta, X(a.x) + Math.sin(p * 9 + q) * 0.18 * k, Y(a.y, a.e + 0.4 + p * 1.7), 0.07 * k, 0.07 * k, 0, 1, 0.7, 0.3, (1 - p) * ge, 1); } }
    // deniz feneri ışını
    for (const f of fenerler) if (ge > 0.02) { const a = T * 0.42 + f.f, lx = X(f.x), ly = Y(f.y, f.e + 1.93 * f.ol * bin), c = Math.cos(a), s = Math.sin(a); bas.damga(S.isin, lx, ly, 13 * k, 2.9 * k, Math.atan2(s, c), 1, 0.88, 0.62, 0.46 * ge, 1); bas.damga(S.isin, lx, ly, 6 * k, 1.5 * k, Math.atan2(-s, -c), 1, 0.88, 0.62, 0.16 * ge, 1); const y = 0.8 + 0.7 * Math.pow(Math.max(0, s), 6); bas.damga(S.isik, lx, ly, 3.2 * k * y, 3.2 * k * y, 0, 1, 0.86, 0.55, 0.85 * ge, 1); }
    // ateşböcekleri: yaz geceleri ormanda
    const ab = ge * mev[1] * (1 - hv.yagmur); if (ab > 0.02 && ormanNok.length) { const n = az ? 14 : z < 1.5 ? 42 : 64; let c = 0; for (let q = 0; q < 700 && c < n; q++) { const b = ormanNok[karma(q, 5, tohum) * ormanNok.length | 0], f = karma(q, 6, tohum) * 20; if (!gorunur(b.x, b.y, 1)) continue; c++; const pr = Math.pow(Math.max(0, Math.sin(T * 0.8 + f * 3)), 3), x = X(b.x + Math.sin(T * 0.31 + f) * 0.9), y = Y(b.y + Math.cos(T * 0.23 + f * 2) * 0.5, b.e + 0.35 + Math.sin(T * 0.5 + f) * 0.3), s = kar(0.8, 0.36, yum(1, 4, z)) * k; bas.damga(S.isik, x, y, s, s, 0, 0.82, 1, 0.38, pr * ab, 1); } }
    // köy halleri
    for (const o of koyler) {
      if (!gorunur(o.x, o.y, o.r + 4)) continue; const kx = X(o.x), ky = Y(o.y, o.e);
      if (o.hal === 'senlik') {
        const n = 9 + o.sv * 2, R0 = o.r * 0.9; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, x0 = o.x + Math.cos(a0) * R0, y0 = o.y + Math.sin(a0) * R0 * 0.8, x1 = o.x + Math.cos(a1) * R0, y1 = o.y + Math.sin(a1) * R0 * 0.8; for (let q = 0; q < 4; q++) { const u = q / 4, sark = Math.sin(u * Math.PI) * 0.22, x = X(kar(x0, x1, u)), y = Y(kar(y0, y1, u), o.e + 1.25 - sark + Math.sin(T * 1.6 + i + q) * 0.025), c = [[1, 0.36, 0.24], [1, 0.78, 0.34], [0.36, 0.86, 0.74], [1, 0.95, 0.8]][(i + q) % 4], b = kar(1.7, 1, yum(1, 3, z)); bas.damga(S.nokta, x, y, 0.17 * k * b, 0.21 * k * b, 0, c[0], c[1], c[2], 0.95, 0.1); if (ge > 0.05) bas.damga(S.isik, x, y, 1.0 * k * b, 1.0 * k * b, 0, c[0], c[1], c[2], 0.5 * ge, 1); } }
        for (let q = 0; q < (az ? 1 : 3); q++) { const per = 2.7, tt = T / per + q * 0.37 + o.x, nn = Math.floor(tt), p = tt - nn, rr = (i, j) => karma(nn * 13 + i, q * 7 + j, tohum), fx = o.x + (rr(0, 1) - 0.5) * o.r * 1.8, fh = 5.5 + rr(0, 2) * 3, c = [[1, 0.5, 0.28], [1, 0.84, 0.45], [0.45, 0.9, 0.8], [0.95, 0.42, 0.5], [0.96, 0.95, 0.85]][rr(0, 3) * 5 | 0], px = X(fx), py = Y(o.y, o.e + fh); const gorn = 0.35 + 0.65 * ge;
          if (p < 0.3) { const u = p / 0.3; bas.damga(S.isik, px, Y(o.y, o.e + fh * (1 - (1 - u) * (1 - u))), 0.5 * k, 0.9 * k, 0, 1, 0.85, 0.55, gorn, 1); } else { const u = (p - 0.3) / 0.7, yay = 1 - Math.pow(1 - u, 2.4), a = Math.pow(1 - u, 1.3) * gorn, m = az ? 14 : 34; if (u < 0.35 && ge > 0.3) noktaL.push([fx, o.y - 1, 11, 0.9 * (1 - u / 0.35) * ge, c[0], c[1], c[2]]); bas.damga(S.isik, px, py, 7 * k * (1 - u), 7 * k * (1 - u), 0, c[0], c[1], c[2], 0.42 * (1 - u) * ge, 1); for (let i = 0; i < m; i++) { const a0 = i / m * TAU + rr(1, 1), r0 = (1.7 + (i % 3) * 0.55) * yay, sx = px + Math.cos(a0) * r0 * k, sy = py + Math.sin(a0) * r0 * k + u * u * 1.5 * k; bas.damga(S.cizgi, sx, sy, (0.75 * (1 - u) + 0.15) * k, 0.24 * k, a0, c[0], c[1], c[2], a, ge > 0.3 ? 1 : 0); bas.damga(S.nokta, sx, sy, 0.12 * k, 0.12 * k, 0, 1, 0.96, 0.85, a, ge > 0.3 ? 1 : 0); } } }
      } else if (o.hal === 'yangin') {
        let n = 0; for (const b of o.yapi) { if (n >= 5 || b.tur === 'iskele') continue; const q = karma(b.x * 9, b.y * 9, 6); if (q > 0.5) continue; n++; for (let i = 0; i < 3; i++) dyn.dik(S.ates, b.x + (i - 1) * 0.3, b.y + 0.05, b.e + (i === 1 ? 0.55 : 0.2), (0.75 + 0.22 * Math.sin(T * 9 + i * 2 + q * 40)) * bin, 0, 0, 0, 0.06, 1, 1, 1, 1); bas.damga(S.isik, X(b.x), Y(b.y, b.e + 0.7), 6.5 * k, 5 * k, 0, 1, 0.42, 0.14, (0.55 + 0.12 * Math.sin(T * 13 + q * 9)) * (0.4 + 0.6 * ge), 1); for (let i = 0; i < 7; i++) { const p = kesir(T * 0.13 + i / 7 + q), d = 0.16 + 0.12 * gun; bas.damga(S.duman, X(b.x) + (p * p * 3.2 + Math.sin(p * 5 + i) * 0.25) * k, Y(b.y, b.e + 1 + p * 5), (0.8 + p * 2.6) * k, (0.8 + p * 2.4) * k, i + p, d + (1 - p) * 0.3 * ge, d * 0.95 + (1 - p) * 0.1 * ge, d, 0.72 * (1 - p) * yum(0, 0.1, p), 0); } }
        if (n) noktaL.push([o.x, o.y, o.r + 5, 0.75 + 0.15 * Math.sin(T * 12), 1, 0.42, 0.14]);
      } else if (o.hal === 'salgin') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T * 0.04, q = 0.55 + 0.3 * gun; bas.damga(S.duman, kx + Math.cos(a) * o.r * 0.75 * k, ky + Math.sin(a) * o.r * 0.5 * k - 0.3 * k, o.r * 1.7 * k, o.r * 1.0 * k, a, 0.80 * q, 0.86 * q, 0.62 * q, 0.30 + 0.08 * Math.sin(T * 0.6 + i), 0); }
    }
    // savaş: karşılıklı iki sıra, bolca bayrak, çok gürültü
    for (const s of savaslar) if (gorunur(s.x, s.y, 5)) for (let t = 0; t < 2; t++) { const c = t ? s.b : s.a, yn = (t ? -1 : 1) * (s.sol ? 1 : -1), hm = Math.sin(T * 0.5 + s.f + t * 2.6), ile = Math.max(0, hm) * 0.5; for (let i = 0; i < 6; i++) { const x = s.x - yn * (1.35 + (i % 2) * 0.5 - ile), y = s.y + (i - 2.5) * 0.44, e = yukselti(x, y), hop = hm > 0 ? Math.abs(Math.sin(T * 7 + i)) * 0.07 : 0; dyn.dik(S['insan_' + c + '_0_bayrak'], x, y, e + hop, 1.05, 4, 0, ge * 0.6, 0, 1, 1, 1, 1, yn < 0); if (i % 3 === 1) { dyn.dik(S['bayrak_' + c + '_' + ((T * 3 + i | 0) & 1)], x - yn * 0.42, y + 0.02, e, 1.15 * kar(1.4, 1, yum(1, 3, z)), 0, 0, 0, 0, 1, 1, 1, 1); if (ge > 0.05) bas.damga(S.isik, X(x - yn * 0.42), Y(y, e + 0.9), 3.2 * k, 2.6 * k, 0, 1, 0.6, 0.25, 0.5 * ge, 1); } if (hm > 0) bas.damga(S.duman, X(x - yn * 0.3 * kesir(T + i * 0.3)), Y(y, e + 0.05), 0.8 * k, 0.4 * k, i, 0.7, 0.62, 0.5, 0.22 * hm * (0.35 + gun * 0.65), 0); } }
    // kum yazısının meşaleleri
    if (yazi && ge > 0.03) for (const m of mesaleler()) if (gorunur(m[0], m[1], 2)) { const t = 0.85 + 0.15 * Math.sin(T * 10 + m[0] * 3), e = yukselti(m[0], m[1]); dyn.dik(S.ates, m[0], m[1], e + 0.18, 0.26 * t * ins, 0, 0, 0, 0.1, 1, 1, 1, 1); bas.damga(S.isik, X(m[0]), Y(m[1], e + 0.3), 2.3 * k, 1.9 * k, 0, 1, 0.62, 0.27, 0.5 * t * ge, 1); }
    // bulutlar: alçaktan kayan birkaç yumak, yaklaşınca açılır
    const ba = kar(0.66, 0.9, hv.kapali) * yum(2.7, 1.3, z); if (ba > 0.01) { const r = [0, 1, 2].map((i) => kis(L.ort[i] * 1.25 + L.gun[i] * 0.60 + L.ay * [0.10, 0.13, 0.19][i], 0, 1)), n = hv.kapali > 0.3 ? 9 : 5; for (let i = 0; i < n; i++) { const gen = ar.kutu.x1 - ar.kutu.x0 + 44, q = karma(i, 41, tohum), x = kesir(q + T * (0.0011 + q * 0.0008) * (1 + hv.ruzgar * 2)) * gen + ar.kutu.x0 - 22, y = ar.kutu.y0 - 4 + (i + 0.5) / n * (ar.kutu.y1 - ar.kutu.y0 + 6) + (karma(i, 42, tohum) - 0.5) * 9, w = 15 + karma(i, 43, tohum) * 11; if (gorunur(x, y - 5, w / 2)) { bas.damga(S.duman, X(x + 2), Y(y, 0), w * 0.9 * k, w * 0.36 * k, 0, 0, 0.02, 0.06, ba * 0.13, 0); bas.damga(S['bulut_' + i % 2], X(x), Y(y, 5), w * k, w * 0.48 * k, 0, r[0], r[1], r[2], ba, 0); } } }
    // yağış
    const es = 0.4 + 0.6 * gun; if (hv.yagmur > 0.02) { const n = az ? 40 : 130; for (let i = 0; i < n; i++) { const p = kesir(T * (1.25 + karma(i, 1, 8) * 0.5) + karma(i, 2, 8)); bas.damga(S.cizgi, (karma(i, 3, 8) * 1.3 - 0.1 - p * 0.10 * (1 + hv.ruzgar)) * EW, (p * 1.2 - 0.1) * EH, 25 * dpr, 1.5 * dpr, 1.72 + hv.ruzgar * 0.2, 0.72 * es, 0.84 * es, 0.95 * es, 0.5 * hv.yagmur, 0); } }
    if (hv.kar > 0.02 || mev[3] > 0.7) { const y = Math.max(hv.kar, yum(0.7, 1, mev[3]) * 0.22), n = Math.round((az ? 40 : 120) * y); for (let i = 0; i < n; i++) { const h = karma(i, 4, 8), p = kesir(T * (0.06 + h * 0.06) + karma(i, 2, 8)), s = (2.2 + h * 3) * dpr; bas.damga(S.nokta, (karma(i, 3, 8) + Math.sin(T * 0.6 + i) * 0.02) * EW, (p * 1.1 - 0.05) * EH, s, s, 0, es, es, es, 0.8, 0); } }
  }

  // ---------------- kareyi WebGL ile bas
  const nL = new Float32Array(16), nR = new Float32Array(12), fL = new Float32Array(8);
  function ortak(P, L, mev, kar_, lmG) {
    const u = P.u; gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.G); gl.uniform1i(u.uG, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, D.Lm); gl.uniform1i(u.uLm, 1);
    gl.uniform2f(u.uHar, W, H); gl.uniform2f(u.uEk, EW, EH); gl.uniform4f(u.uKam, cx, cy, 2 * OL / EW, 2 * OL / EH);
    gl.uniform1f(u.uT, T); gl.uniform1f(u.uGece, L.gece); gl.uniform1f(u.uSis, L.sm * (1 - 0.45 * yum(3, 7, g.kamera.z)) + hv.kapali * 0.12); gl.uniform1f(u.uKar, kar_); gl.uniform1f(u.uBulut, kar(0.42, 0.62, hv.kapali)); gl.uniform1f(u.uKurak, hv.kurak); gl.uniform1f(u.uLmG, lmG); gl.uniform1f(u.uVin, 0.32 + 0.38 * L.gece);
    gl.uniform3fv(u.uGun, L.gunYon); gl.uniform3fv(u.uGunR, L.gun); gl.uniform3fv(u.uAy, L.ayYon); const a = L.ay; gl.uniform3f(u.uAyR, 0.34 * a, 0.46 * a, 0.64 * a); gl.uniform3fv(u.uOrt, L.ort); gl.uniform3fv(u.uSisR, L.sis); gl.uniform4fv(u.uMev, mev);
    gl.uniform4fv(u.uNL, nL); gl.uniform3fv(u.uNR, nR); gl.uniform4fv(u.uFen, fL); gl.uniform1f(u.uFenG, fenerler.length ? 0.95 * yum(0.25, 0.8, L.gece) : 0);
    if (u.uD1) { gl.uniform3fv(u.uD1, L.d1); gl.uniform3fv(u.uD2, L.d2); gl.uniform3fv(u.uD3, L.d3); gl.uniform4f(u.uAyS, L.ayX, L.ay, L.gunG, L.gunX); gl.uniform4f(u.uSfk, L.sfk[0], L.sfk[1], L.sfk[2], L.sfkG * (1 - hv.kapali * 0.8)); const lz = Math.log2(Math.max(4, OL) / 10), f = Math.floor(lz); gl.uniform2f(u.uOkt, Math.pow(2, f), yum(0.15, 0.85, lz - f)); }
  }
  function nesneBagla(buf) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); const b = NB * 4; for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, b, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, b, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, b, 20); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, b, 28); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, b, 44); }
  const tekli = () => { for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); };
  function sira(v) { let a = 0, b = duraganY.length; while (a < b) { const m = (a + b) >> 1; if (duraganY[m] < v) a = m + 1; else b = m; } return a; }
  const bagla = (P, ad, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[ad], i); };
  function basitCiz(y, t) { if (!y.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, vBas); gl.bufferData(gl.ARRAY_BUFFER, y.d.subarray(0, y.n * 4 * BB), gl.DYNAMIC_DRAW); indisSagla(y.n); const b = BB * 4; for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); gl.disableVertexAttribArray(4); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, b, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, b, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, b, 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, b, 32); bagla(PB, 'uA', 0, t); gl.drawElements(gl.TRIANGLES, y.n * 6, gl.UNSIGNED_INT, 0); }
  function glCiz(L, mev, kar_, pen, lmG) {
    nL.fill(0); nR.fill(0); fL.fill(0); noktaL.sort((a, b) => b[3] - a[3]); for (let i = 0; i < 4 && i < noktaL.length; i++) { const q = noktaL[i]; nL[i * 4] = q[0]; nL[i * 4 + 1] = q[1]; nL[i * 4 + 2] = q[2]; nL[i * 4 + 3] = q[3]; nR[i * 3] = q[4]; nR[i * 3 + 1] = q[5]; nR[i * 3 + 2] = q[6]; }
    for (let i = 0; i < 2; i++) { const f = fenerler[i], a = f ? T * 0.42 + f.f : 0; fL[i * 4] = f ? f.x : -999; fL[i * 4 + 1] = f ? f.y : -999; fL[i * 4 + 2] = Math.cos(a); fL[i * 4 + 3] = Math.sin(a); }
    const z = g.kamera.z; gl.viewport(0, 0, EW, EH); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.stencilMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.STENCIL_TEST);
    // deniz
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); ortak(PD, L, mev, kar_, lmG); bagla(PD, 'uT1', 2, D.T1); tekli(); gl.bindBuffer(gl.ARRAY_BUFFER, vTam); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // arazi
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); ortak(PA, L, mev, kar_, lmG); bagla(PA, 'uT1', 2, D.T1); bagla(PA, 'uT2', 3, D.T2); bagla(PA, 'uT3', 4, D.T3); bagla(PA, 'uBo', 5, D.Bo); bagla(PA, 'uYz', 6, D.Yz);
    gl.uniform1f(PA.u.uPx, 1 / OL); if (yazi) { gl.uniform4f(PA.u.uYr, yazi.x, yazi.y, yazi.w, yazi.h); gl.uniform1f(PA.u.uYa, kis((sonMs - yaziBas) / 7000, 0.02, 1)); } else { gl.uniform4f(PA.u.uYr, 0, 0, 1, 1); gl.uniform1f(PA.u.uYa, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vAr); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iAr);
    const ny = H * SN, r0 = kis(ny - Math.ceil((cy + hh + 8.5) * SN), 0, ny), r1 = kis(ny - Math.floor((cy - hh - 0.5) * SN), 0, ny); if (r1 > r0) gl.drawElements(gl.TRIANGLES, satir[r1] - satir[r0], gl.UNSIGNED_INT, satir[r0] * 4);
    // nesneler
    const P = PN, u = P.u; ortak(P, L, mev, kar_, lmG); bagla(P, 'uA', 2, D.A); bagla(P, 'uB', 3, D.B); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iQ);
    const q = yum(1, 3.6, z); gl.uniform4f(u.uBoy, kar(1.12, 1, q), kar(1.5, 1, q), kar(1.75, 1, q), 1); gl.uniform4fv(u.uMevV, mev); gl.uniform1f(u.uKurV, hv.kurak); gl.uniform1f(u.uTv, T * (1 + hv.ruzgar)); gl.uniform1f(u.uPen, pen); gl.uniform1f(u.uDu, AGAC_G / SAYFA); gl.uniform1f(u.uGolge, 0); gl.uniform1f(u.uGolgeF, 0); gl.uniform4f(u.uGy, 0, 0, 0, 0);
    gl.depthMask(false); if (zemin.n) { nesneBagla(vZem); gl.drawElements(gl.TRIANGLES, zemin.n * 6, gl.UNSIGNED_INT, 0); }
    const a0 = sira(cy - hh - 1), a1 = sira(cy + hh + 11), say = (a1 - a0) * 6;
    if (say > 0) {
      nesneBagla(vDur);
      // gölgeler: şablonla tek kat; güneş alçakken uzar
      const gs = L.gun[0] + L.gun[1], as = L.ay * 0.6, gu = gs > as, y = gu ? L.gunYon : L.ayYon, m = Math.min(2.6 / Math.hypot(y[0], y[1]), 1 / y[2]), al = gu ? kis(gs * 0.30, 0, 0.40) * (1 - hv.kapali * 0.75) : as * 0.42;
      if (al > 0.02) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.uniform1f(u.uGolge, 1); gl.uniform1f(u.uGolgeF, al); gl.uniform4f(u.uGy, -y[0] * m, -y[1] * m, 0, 0); gl.drawElements(gl.TRIANGLES, say, gl.UNSIGNED_INT, a0 * 24); gl.disable(gl.STENCIL_TEST); gl.uniform1f(u.uGolge, 0); gl.uniform1f(u.uGolgeF, 0); }
      gl.depthMask(true); gl.drawElements(gl.TRIANGLES, say, gl.UNSIGNED_INT, a0 * 24);
    }
    if (dyn.n) { nesneBagla(vDin); gl.bufferData(gl.ARRAY_BUFFER, dyn.d.subarray(0, dyn.n * 4 * NB), gl.DYNAMIC_DRAW); gl.depthMask(true); gl.drawElements(gl.TRIANGLES, dyn.n * 6, gl.UNSIGNED_INT, 0); }
    // ışık, duman, yağış, etiket
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(PB.p); gl.uniform2f(PB.u.uE2, EW, EH); basitCiz(bas, D.A); basitCiz(etY, D.Et);
  }

  // ---------------- WebGL yoksa: aynı sahnenin sade 2D basımı
  let y2 = null;
  function yedekKur() { const sy = sayfaCiz(tohum); S = sy.S; y2 = { x: canvas.getContext('2d'), A: sy.A, yr: document.createElement('canvas'), ag: document.createElement('canvas'), an: '' }; y2.yr.width = ar.GW; y2.yr.height = ar.GH; }
  function ciz2B(L, mev, kar_, pen) {
    const x = y2.x, m = mev.indexOf(Math.max(...mev)), an = m + '|' + Math.round(L.saat * 5) + '|' + imza + boyaC.width;
    const ISIK = [0, 1, 2].map((i) => kis(L.ort[i] * 1.05 + L.gun[i] * 0.75 + L.ay * [0.06, 0.09, 0.14][i], 0, 1.1));
    if (y2.an !== an) {
      y2.an = an; const c = y2.yr.getContext('2d'), I = c.createImageData(ar.GW, ar.GH), b = boyaX.getImageData(0, 0, boyaC.width, boyaC.height).data, OT = [[0.52, 0.64, 0.32], [0.50, 0.58, 0.28], [0.66, 0.52, 0.25], [0.86, 0.89, 0.93]][m], AL = [[0.33, 0.45, 0.23], [0.26, 0.38, 0.18], [0.50, 0.35, 0.18], [0.70, 0.73, 0.76]][m];
      for (let j = 0, p = 0; j < ar.GH; j++) for (let i = 0; i < ar.GW; i++, p++) {
        const o = p * 4, dv = ar.T1[o + 1] / 255 * 24 - 12, d = Math.abs(dv) > 1.2 ? dv : ar.T1[o] / 85 - 1.5; let r;
        if (d < 0) { const k = kis(-d * 0.105, 0, 1); r = karis(karis(L.d1, L.d2, yum(0.02, 0.26, k)), L.d3, yum(0.18, 0.82, k)); if (d > -0.16) r = karis(r, ISIK, 0.6); } else {
          r = karis(OT, AL, yum(0.22, 0.62, ar.T3[o] / 255)); r = karis(r, [0.56, 0.5, 0.46], yum(0.4, 0.66, ar.T3[o + 1] / 255)); r = karis(r, [0.91, 0.80, 0.60], yum(0.34, 0.56, ar.T1[o + 3] / 255) * 0.95); r = karis(r, [0.72, 0.60, 0.42], yum(0.3, 0.5, b[((j * 8 / R | 0) * boyaC.width + (i * 8 / R | 0)) * 4] / 255) * 0.8);
          const nx = ar.T2[o] / 127.5 - 1, ny = ar.T2[o + 1] / 127.5 - 1, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), g1 = Math.max(0, nx * L.gunYon[0] + ny * L.gunYon[1] + nz * L.gunYon[2]) * 1.1, a1 = Math.max(0, nx * L.ayYon[0] + ny * L.ayYon[1] + nz * L.ayYon[2]) * L.ay;
          r = [0, 1, 2].map((q) => r[q] * (L.ort[q] + L.gun[q] * g1 + [0.3, 0.41, 0.56][q] * a1)); if (ar.T1[o + 2] > 128) r = L.d1.map((v, q) => kar(v, L.d2[q], 0.5));
        }
        I.data[o] = kis(r[0], 0, 1) * 255; I.data[o + 1] = kis(r[1], 0, 1) * 255; I.data[o + 2] = kis(r[2], 0, 1) * 255; I.data[o + 3] = 255;
      }
      c.putImageData(I, 0, 0);
      // ağaç resimleri mevsim rengine, tümü günün ışığına boyanır
      const a = y2.ag; a.width = a.height = SAYFA; const q = a.getContext('2d'); q.drawImage(y2.A, 0, 0); q.globalCompositeOperation = 'source-atop';
      for (const ad in S) if (/^(yaprak|cam|selvi|cali|saz|tarla)/.test(ad)) { const s = S[ad], r = /^(cam|selvi)/.test(ad) ? [0.26, 0.42, 0.27] : /^tarla/.test(ad) ? [0.85, 0.7, 0.32] : [[0.62, 0.72, 0.34], [0.40, 0.54, 0.22], [0.80, 0.46, 0.18], [0.80, 0.80, 0.82]][m]; q.globalCompositeOperation = 'multiply'; q.fillStyle = rgb(r); q.fillRect(s.u0 * SAYFA, s.v0 * SAYFA, (s.u1 - s.u0) * SAYFA, (s.v1 - s.v0) * SAYFA); }
      q.globalCompositeOperation = 'multiply'; q.fillStyle = rgb(ISIK); q.fillRect(0, 0, SAYFA, S._son); q.globalCompositeOperation = 'destination-in'; q.drawImage(y2.A, 0, 0);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = rgb(L.d3); x.fillRect(0, 0, EW, EH); x.imageSmoothingEnabled = true; x.drawImage(y2.yr, X(0), Y(0, 0), W * OL, H * OL);
    const q0 = yum(1, 3.6, g.kamera.z), bas2 = (yg, a, b) => { const d = yg.d; for (let i = a; i < b; i++) { const o = i * 4 * NB, t = d[o + 7], ol = t < 0.5 || t > 4.5 ? 1 : t < 2.5 ? kar(1.12, 1, q0) : t < 3.5 ? kar(1.5, 1, q0) : kar(1.75, 1, q0), dz = d[o + 3] === 0 && d[o + 4] === 0, o2 = o + 2 * NB; let x0, y0, x1, y1; if (dz) { x0 = X(d[o]); y1 = Y(d[o + 1], d[o + 2]); x1 = X(d[o2]); y0 = Y(d[o2 + 1], d[o2 + 2]); } else { const w = Math.abs(d[o2 + 3] - d[o + 3]) * ol * OL; x0 = X(d[o]) + Math.min(d[o + 3], d[o2 + 3]) * ol * OL; x1 = x0 + w; y0 = Y(d[o + 1], d[o + 2]) - d[o2 + 4] * ol * OL; y1 = Y(d[o + 1], d[o + 2]) - d[o + 4] * ol * OL; } if (x1 < 0 || x0 > EW || y1 < 0 || y0 > EH || x1 - x0 < 1) continue; x.globalAlpha = kis(d[o + 14], 0, 1); x.drawImage(y2.ag, d[o + 5] * SAYFA, d[o2 + 6] * SAYFA, (d[o2 + 5] - d[o + 5]) * SAYFA, (d[o + 6] - d[o2 + 6]) * SAYFA, x0, y0, x1 - x0, y1 - y0); } };
    bas2(zemin, 0, zemin.n); bas2(duragan, sira(cy - hh - 1), sira(cy + hh + 9)); bas2(dyn, 0, dyn.n);
    if (L.gece > 0.1) { x.globalCompositeOperation = 'lighter'; for (const l of isiklar) if (l.th < pen) { const s = (2 + l.g * 1.6) * OL; x.globalAlpha = 0.5 * L.gece; x.drawImage(topSicak, X(l.x) - s, Y(l.y, l.e) - s, s * 2, s * 2); } x.globalCompositeOperation = 'source-over'; }
    if (yazi) { x.globalAlpha = 0.85; x.strokeStyle = rgb(ISIK.map((v) => v * 0.32)); x.fillStyle = x.strokeStyle; x.font = '800 ' + yazi.h * OL * 0.8 + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(buyut(yazi.metin), X(yazi.x + yazi.w / 2), Y(yazi.y + yazi.h / 2, 0.1), yazi.w * OL); }
    for (const e of etiketler.values()) if (e.al > 0.05) { x.globalAlpha = e.al; x.drawImage(etC, e.s.u0 * 1024, e.s.v0 * 512, e.g, e.h, e.kx - e.g / 2, e.ky - e.h / 2, e.g, e.h); } x.globalAlpha = 1;
  }

  // ---------------- başlat
  g.boyut = boyut; g.ciz = ciz; g.git = git; g.surukle = surukle; g.yakinlas = yakinlas; g.kareye = kareye; g.koyBul = koyBul; g.efekt = efekt;
  g.yokEt = function () {
    kayip = true; canvas.removeEventListener('webglcontextlost', kaybol); canvas.removeEventListener('webglcontextrestored', geriGel);
    if (gl) { for (const k in D) gl.deleteTexture(D[k]); for (const b of [vDur, vZem, vDin, vBas, vTam, vAr, iAr, iQ]) gl.deleteBuffer(b); for (const p of [PD, PA, PN, PB]) p && gl.deleteProgram(p.p); }
    for (const c of [boyaC, lmC, etC]) c.width = c.height = 1; insanlar.length = hayvanlar.length = 0;
  };
  if (gl) { canvas.addEventListener('webglcontextlost', kaybol); canvas.addEventListener('webglcontextrestored', geriGel); glKur(); } else yedekKur();
  boyut();
  return g;
}

globalThis.Goruntu = { kur, RENKLER };
})();
