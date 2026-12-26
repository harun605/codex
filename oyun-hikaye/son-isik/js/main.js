// Sayfa: yükleme, oynatma, sesle eş zaman, altyazılar, uyarlanan kalite.
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const I = { oyna: 'M7 4l14 8-14 8z', dur: 'M6 4h4v16H6zM14 4h4v16h-4z', ses: 'M4 9v6h4l6 5V4L8 9zM16.5 8a5 5 0 010 8l1.2 1.5a7 7 0 000-11z', sus: 'M4 9v6h4l6 5V4L8 9zM16 9l1.4-1.4L20 10.2l2.6-2.6L24 9l-2.6 2.6L24 14.2l-1.4 1.4L20 13l-2.6 2.6L16 14.2l2.6-2.6z', tam: 'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z' };
const icon = (b, n) => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`; };
const muzik = $('muzik'), sahne = $('sahne'), yazi = $('yazi'), perde = $('perde'), kol = $('kol'), cub = $('cub');
const fail = m => { $('yuk').hidden = true; $('basla').hidden = true; $('not').textContent = ''; $('soz').textContent = m; $('kapak').classList.remove('git'); kol.classList.remove('ac'); };
const stage = (n, k) => { $('asama').textContent = n; $('dolu').style.width = Math.round(k * 100) + '%'; return new Promise(r => setTimeout(r, 20)); };

try {
  await stage('Kamera kuruluyor', .02);
  const THREE = await import('three'), { Film, DUR, CAPS } = await import('./film.js');
  const canvas = document.createElement('canvas'); let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch { throw Object.assign(Error('webgl'), { say: 'Bu tarayıcı 3B grafik (WebGL 2) açamadı. Filmi güncel bir Chrome, Edge, Firefox ya da Safari ile açmayı dene.' }); }
  sahne.prepend(canvas); const small = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;
  const Q = small ? { msaa: 2, refl: .4, cloud: .34, shadow: 2048, snow: 5000, sdf: .016 } : { msaa: 4, refl: .6, cloud: .5, shadow: 4096, snow: 14000, sdf: .011 };
  const film = new Film(r, Q, stage); await film.build();

  // boyut ve kalite
  const steps = [1, .85, .72, .6, .5, .4]; let level = small ? 2 : 0;
  function fit() { const W = innerWidth, H = innerHeight, a = clamp(W / H, 1, 2.39), w = Math.min(W, H * a), h = w / a; canvas.style.width = perde.style.width = w + 'px'; canvas.style.height = perde.style.height = h + 'px'; let k = Math.min(devicePixelRatio || 1, 2); k = Math.min(k, Math.sqrt(3.7e6 / (w * h))) * steps[level]; film.size(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); }

  // müzik belleğe alınır: her sunucuda ileri geri sarılabilsin
  const sesIste = fetch('ses.mp4').then(x => { if (!x.ok) throw Error('ses ' + x.status); return x.blob(); }).then(b => { muzik.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); }).catch(e => { console.warn(e); muzik.src = 'ses.mp4'; });

  // bütün gölgelendiriciler film başlamadan derlensin
  film.size(320, 180); const W = [5, 20, 34, 58, 72, 86, 104, 126, 137, 150, 168]; for (let i = 0; i < W.length; i++) { await stage('Işıklar yakılıyor', .86 + .13 * i / W.length); film.update(W[i]); film.render(false); }
  fit(); film.update(4); film.render(false); await stage('Müzik yükleniyor', .99); await sesIste; await stage('Hazır', 1); $('yuk').hidden = true; $('basla').hidden = false; window.__hazir = true;

  // oynatma
  let t = 0, last = 0, playing = false, started = false, over = false, cap = null, hold = 0, dirty = false, idle = 0; const recent = [], look = [0, 0], want = [0, 0];
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const ui = () => { icon($('oyna'), playing ? 'dur' : 'oyna'); $('oyna').setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat'); icon($('ses'), muzik.muted ? 'sus' : 'ses'); $('ses').setAttribute('aria-label', muzik.muted ? 'Sesi aç' : 'Sesi kapat'); icon($('tam'), 'tam'); };
  const show = () => { if (!started || over) return; kol.classList.add('ac'); sahne.classList.remove('sakin'); idle = performance.now() + 2600; };
  const caption = () => { const c = CAPS.find(c => t >= c[0] && t < c[1]) || null; if (c === cap) return; cap = c; yazi.classList.remove('ac'); if (c) { yazi.className = c[3] || ''; yazi.textContent = c[2]; void yazi.offsetWidth; yazi.classList.add('ac'); } };
  function play() { if (playing) return; playing = true; last = performance.now(); hold = last + 1500; recent.length = 0; try { muzik.currentTime = Math.min(t, DUR - .05); } catch {} muzik.play().catch(() => {}); requestAnimationFrame(frame); ui(); }
  function pause() { playing = false; muzik.pause(); ui(); if (started && !over) show(); }
  function seek(x) { t = clamp(x, 0, DUR - .1); try { muzik.currentTime = t; } catch {} film.clouds.frame = 0; film.post.has = false; if (!playing && !dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; draw(); }); } }
  function draw() { film.look = [look[0], look[1]]; film.update(t); film.render(false); caption(); cub.value = t; $('sure').textContent = fmt(t) + ' / ' + fmt(DUR); }
  function end() { over = true; playing = false; muzik.pause(); kol.classList.remove('ac'); sahne.classList.remove('sakin'); $('soz').textContent = 'Eve hoş geldin.'; $('not').textContent = 'Gördüğün her şey, müziği de dahil, kodla üretildi. Görüntü ekran kartında o anda çizildi.'; $('basla').textContent = 'Baştan izle'; $('kapak').classList.remove('git'); $('basla').focus({ preventScroll: true }); }
  function frame(now) { if (!playing) return; const dt = (now - last) / 1000; last = now; t += Math.min(dt, .25);
    if (!muzik.paused && muzik.readyState > 2) { const e = muzik.currentTime - t; t += Math.abs(e) > .22 ? e : e * .06; } if (t >= DUR - .05) { t = DUR - .05; draw(); return end(); }
    if (now > hold) { recent.push(dt); if (recent.length >= 50) { recent.sort((a, b) => a - b); if (recent[20] > .0215 && level < steps.length - 1) { level++; fit(); hold = now + 900; } recent.length = 0; } }
    const q = 1 - Math.exp(-dt * 7); look[0] += (want[0] - look[0]) * q; look[1] += (want[1] - look[1]) * q; if (!drag) { const b = Math.exp(-dt * .9); want[0] *= b; want[1] *= b; }
    draw(); if (idle && now > idle) { idle = 0; kol.classList.remove('ac'); sahne.classList.add('sakin'); } requestAnimationFrame(frame); }

  // denetimler
  $('basla').onclick = () => { if (over) { t = 0; over = false; } started = true; $('kapak').classList.add('git'); film.clouds.frame = 0; film.post.has = false; play(); };
  $('oyna').onclick = () => playing ? pause() : play(); $('ses').onclick = () => { muzik.muted = !muzik.muted; ui(); show(); }; const full = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {}); }; $('tam').onclick = full; if (!document.fullscreenEnabled) $('tam').hidden = true;
  cub.oninput = () => { seek(+cub.value); show(); };
  let drag = null; sahne.onpointerdown = e => { if (!started) return; drag = [e.clientX, e.clientY, want[0], want[1], performance.now(), 0]; sahne.setPointerCapture(e.pointerId); sahne.classList.add('tut'); show(); };
  sahne.onpointermove = e => { show(); if (!drag) return; const k = 1.7 / innerHeight, dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag[5] = Math.max(drag[5], Math.hypot(dx, dy)); want[0] = clamp(drag[2] - dx * k, -1.1, 1.1); want[1] = clamp(drag[3] - dy * k, -.5, .5); if (!playing) { look[0] = want[0]; look[1] = want[1]; if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; draw(); }); } } };
  sahne.onpointerup = sahne.onpointercancel = () => { if (drag && drag[5] < 6 && performance.now() - drag[4] < 350) playing ? pause() : play(); drag = null; sahne.classList.remove('tut'); };
  addEventListener('keydown', e => { if (!started || over || e.target.closest?.('button,input')) return; if (e.key === ' ') { e.preventDefault(); playing ? pause() : play(); } if (e.key === 'ArrowRight') seek(t + 5); if (e.key === 'ArrowLeft') seek(t - 5); if (e.key === 'f') full(); show(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fit(); if (!playing && started && !over) draw(); }, 120); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); started = false; fail('Ekran kartı filmi yarıda bıraktı. Sayfayı yenileyip yeniden başlatabilirsin.'); }); ui();
  window.__film = { film, seek, play, pause, get t() { return t; }, get level() { return level; }, get playing() { return playing; }, get ses() { return muzik.currentTime; } };
} catch (e) { console.error(e); fail(e.say || 'Film bu cihazda açılamadı. Sayfayı yenilemeyi ya da bilgisayarda güncel bir tarayıcıyla açmayı dene.'); }
