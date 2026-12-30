/* Suara Kantorku: semuanya disintesis di perangkat, tanpa berkas audio.
   makeSound(world) -> {start(), stop(), on, level(musik, efek), ting(jenis), peak()} */
window.makeSound = function (world) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1 || window.__ios; let trk = '', made = '', mk = 0;
  let ac, mus, fx, out, an, nb, timer = 0, on = false, lm = .5, le = .8, next = 0, beat = 0, bird = 0; const mem = new Map(), R = Math.random;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function boot() {
    ac = new AC(); out = ac.createDynamicsCompressor(); out.threshold.value = -18; out.ratio.value = 14; out.attack.value = .001; out.release.value = .12; an = ac.createAnalyser(); an.fftSize = 2048; const pot = ac.createGain(); pot.gain.value = .75; out.connect(pot); pot.connect(an); an.connect(ac.destination);
    mus = ac.createGain(); fx = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; mus.connect(lp); lp.connect(out); fx.connect(out); set();
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1
  }
  // iPhone membisukan Web Audio saat mode senyap; sesi 'playback' dan trek hening membuatnya diperlakukan seperti pemutar musik
  let keep = null;
  function unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { }
    if (!keep) { const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i) }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); let t = ''; for (const x of b) t += String.fromCharCode(x); keep = new Audio('data:audio/wav;base64,' + btoa(t)); keep.loop = true; keep.setAttribute('playsinline', '') }
    keep.play().then(() => { if (IOS) track() }, e => { trk = 'ditolak: ' + e.name }); const q = ac.createBufferSource(); q.buffer = ac.createBuffer(1, 1, ac.sampleRate); q.connect(ac.destination); q.start(0); return ac.resume().catch(() => { })
  }
  // iPhone: musik dan suasana direkam dulu jadi satu trek, lalu diputar lewat pemutar media biasa
  async function track() {
    const key = lm + '|'; if (made === key) return; const id = ++mk; trk = trk === 'main' ? 'main' : 'menyiapkan';
    try {
      const T0 = 128 * S8, SR = 24000, live = ac, lb = beat, ln = next, O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let off; try { off = new O(1, Math.ceil(T0 * SR), SR) } catch { off = new O(1, Math.ceil(T0 * 44100), 44100) }
      const g = off.createGain(), f = off.createBiquadFilter(), k = off.createDynamicsCompressor(), e = off.createGain(); f.type = 'lowpass'; f.frequency.value = 2300; k.threshold.value = -16; k.ratio.value = 5; g.gain.value = lm * 5; e.gain.value = 5; g.connect(f); f.connect(k); e.connect(k); k.connect(off.destination);
      ac = off; try { beat = 64; next = 0; if (lm > 0) music(T0 - 1.5, g); if (le > 0) room(T0 - 1, e) } finally { ac = live; beat = lb; next = ln }
      const buf = await new Promise((y, n) => { off.oncomplete = v => y(v.renderedBuffer); const p = off.startRendering(); p?.then?.(y, n) }); if (id !== mk) return;
      const d = buf.getChannelData(0), n = d.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)) }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); let pk = .01; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const q = Math.min(1.6, .9 / pk) * 32767; for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, d[i] * q, true);
      const old = keep.src; keep.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); keep.loop = true; made = key; if (old.startsWith('blob:')) URL.revokeObjectURL(old); if (on) await keep.play(); trk = 'main'
    } catch (e) { trk = 'gagal: ' + (e.name || e) }
  }
function room(end, bus) { const b = bird; for (let t = 1; t < end;) { alam(t, bus); t = bird } bird = b } // suara alam untuk trek iPhone
  const set = () => { if (ac) { mus.gain.setTargetAtTime(lm * 3, ac.currentTime, .05); fx.gain.setTargetAtTime(le * 9, ac.currentTime, .05) } };
  function env(g, t, d, v, a = .005) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .02)) }
  function tone(f, t, d, v, type = 'sine', to, bus = fx, a) { if (v < .0008) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, d, v, a); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05) }
  function hiss(t, d, f, v, o = {}) { if (v < .0008) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = o.q || 1; if (o.flat) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .2); g.gain.setValueAtTime(v, t + d - .3); g.gain.linearRampToValueAtTime(.0001, t + d) } else env(g, t, d, v, o.a); s.connect(b); b.connect(g); g.connect(o.bus || fx); s.start(t, R()); s.stop(t + d + .05) }
  // yang terdengar = yang terlihat: di tengah layar jelas, di pinggir pelan, di luar layar hampir hilang
  const ear = c => { const m = world.cam, d = Math.hypot(c.x - m.x, c.z - m.z), q = Math.max(0, 1 - d / (m.d * .3 + 2)); return q * q * Math.min(1, Math.max(.16, 24 / m.d)) };
  const night = () => { const h = world.hour ?? new Date().getHours(); return h < 5 || h >= 18 };
  const lantai = c => c.x > 32.5 && c.z > 7 ? 'ubin' : c.x > 24 && c.z > 7 && c.z < 18 ? 'kayu' : c.x < 6 && c.z < 6 || c.x > 6 && c.x < 14 && c.z < 6 ? 'ubin' : c.z > 18 && c.x > 20 ? 'beton' : 'papan';
  const suara = (c, t, v) => { const b = c.tk ? 118 : 190 + (c.ph * 47 % 170); for (let i = 0, n = 2 + R() * 3 | 0; i < n; i++) tone(b * (1 + (R() - .4) * .5), t + i * .1, .085, v * .11, 'triangle', b * (1 + (R() - .5) * .4)) };
  // satu bunyi pendek per gerakan, dipanggil tepat saat gerakannya terjadi
  const FX = {
    langkah(t, v, c) { const l = lantai(c); if (l === 'ubin') { hiss(t, .025, 1500, v * .3, { q: 2 }); tone(240, t, .03, v * .1, 'sine', 140) } else if (l === 'beton') hiss(t, .07, 700, v * .28, { q: .8 }); else { hiss(t, .05, l === 'kayu' ? 300 : 230, v * .6, { type: 'lowpass' }); tone(l === 'kayu' ? 135 : 105, t, .06, v * .2, 'sine', 62) } },
    ketik(t, v) { hiss(t, .012, 3200 + R() * 1400, v * .95, { q: 1.4 }); hiss(t + .004, .03, 420 + R() * 160, v * 1.1, { type: 'lowpass' }); if (R() < .1) hiss(t + .05, .045, 330, v * .75, { type: 'lowpass' }) },
    ketuk(t, v) { tone(1050 + R() * 250, t, .03, v * .1, 'sine', 800); hiss(t, .01, 2600, v * .12) },
    spidol(t, v) { tone(1500 + R() * 500, t, .12, v * .035, 'sawtooth', 2000 + R() * 500); hiss(t, .13, 3400, v * .13, { q: 5, a: .03 }) },
    kunyah(t, v) { [0, .16, .33].forEach(k => hiss(t + k, .05, 1100 + R() * 700, v * .28, { q: 1.6 })) }, seruput(t, v) { hiss(t, .34, 900, v * .22, { to: 2600, q: 3, a: .2 }); tone(230, t + .5, .09, v * .1, 'sine', 120) },
    ngobrol(t, v, c) { suara(c, t, v) }, dengkur(t, v, c) { hiss(t, 1.5, 190, v * .5, { type: 'lowpass', a: .9 }); tone(74, t + .2, 1.1, v * .07, 'triangle', 60, fx, .5); hiss(t + 2.3, 1.3, 620, v * .1, { q: .7, a: .3 }) },
    halaman(t, v) { hiss(t, .28, 1700, v * .3, { to: 5200, q: .8, a: .08 }) },
    palu(t, v) { tone(880, t, .09, v * .3, 'triangle', 620); tone(2350, t, .05, v * .12, 'sine'); hiss(t, .025, 2600, v * .6, { q: 1 }); hiss(t, .09, 240, v * .9, { type: 'lowpass' }) },
    gergaji(t, v) { hiss(t, .3, 1700 + R() * 300, v * .5, { to: 2900, q: 1.6, a: .07 }); hiss(t, .28, 520, v * .24, { q: 2, a: .06 }) },
    sekop(t, v) { hiss(t, .32, 1300, v * .6, { to: 700, q: .7, a: .05 }); tone(1250, t, .06, v * .06, 'triangle'); hiss(t + .85, .3, 850, v * .4, { q: .6, a: .04 }) },
    gowes(t, v) { hiss(t, .02, 2600, v * .3, { q: 3 }); hiss(t + .09, .015, 3400, v * .18, { q: 4 }) }, kring(t, v) { [0, .16].forEach(k => { tone(2350, t + k, .5, v * .3, 'sine'); tone(3520, t + k, .3, v * .12, 'sine') }) },
    bata(t, v) { tone(520, t, .05, v * .16, 'triangle', 330); hiss(t, .04, 1500, v * .5, { q: 2 }); hiss(t + .5, .3, 2100, v * .16, { q: 1, a: .1 }) }, kuas(t, v) { hiss(t, .5, 2400, v * .17, { q: .8, a: .2 }) },
    buka(t, v) { tone(170, t, .32, v * .09, 'sawtooth', 260, fx, .1); hiss(t, .3, 700, v * .2, { a: .1 }) }, tutup(t, v) { hiss(t + .25, .09, 230, v * .9, { type: 'lowpass' }); hiss(t + .25, .02, 1900, v * .25) }
  };
  world.fx = (k, c) => { if (!on || !ac || ac.state !== 'running' || le <= 0 || document.hidden) return; const v = ear(c); if (v > .012) FX[k]?.(ac.currentTime + .005, v, c) };
  // bunyi panjang: menyala selama kegiatannya berlangsung, berhenti saat selesai
  const loops = new Map();
  function loop(id, v, mk) { let l = loops.get(id); if (!l) { if (v < .01) return; const g = ac.createGain(); g.gain.value = 0; g.connect(fx); l = { g, n: mk(g) }; loops.set(id, l) } l.g.gain.setTargetAtTime(v, ac.currentTime, .09); l.seen = tikke }
  const ns = (g, f, q, vol, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), k = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = vol; s.connect(b); b.connect(k); k.connect(g); s.start(0, R()); return s }, os = (g, f, type, vol) => { const o = ac.createOscillator(), k = ac.createGain(); o.type = type; o.frequency.value = f; k.gain.value = vol; o.connect(k); k.connect(g); o.start(); return o };
  const LP = {
    kopi: g => [ns(g, 850, .7, .22), ns(g, 3600, .6, .08), os(g, 100, 'triangle', .07)], wash: g => [ns(g, 2700, .5, .3), ns(g, 600, .8, .12)], gelas: g => [ns(g, 2500, .5, .24), ns(g, 700, .8, .1)], siram: g => [ns(g, 4200, .8, .16), ns(g, 1500, 1.5, .08)], kulkas: g => [os(g, 100, 'triangle', .09), os(g, 50, 'sine', .14)],
    gowes: g => [ns(g, 520, .6, .07), ns(g, 3800, 2, .02)], mobil: g => [os(g, 62, 'sawtooth', .05), ns(g, 300, .6, .3, 'lowpass'), ns(g, 1100, .5, .06)], giling: g => [os(g, 150, 'sawtooth', .05), ns(g, 1900, 1, .16), ns(g, 420, 1, .12)],
    bor: g => [os(g, 185, 'sawtooth', .09), os(g, 372, 'square', .035), ns(g, 2900, 1.2, .16)], molen: g => [os(g, 41, 'sawtooth', .1), ns(g, 420, 1.1, .16), ns(g, 160, .8, .3, 'lowpass')], api: g => [ns(g, 380, .5, .16, 'lowpass')], vakum: g => [os(g, 210, 'triangle', .02), ns(g, 1400, .5, .035)]
  };
  let tikke = 0;
  const END = { antar: (t, v) => { tone(1750, t, .16, v * .2, 'triangle'); tone(2300, t + .07, .14, v * .12, 'triangle') }, pesan: (t, v) => tone(1320, t, .25, v * .15), wc: (t, v) => { hiss(t, 2.8, 1500, v * .7, { to: 300, q: .6, a: .15 }); tone(210, t + .9, 1.3, v * .1, 'sine', 80) }, kopi: (t, v) => [1320, 1760].forEach((f, i) => tone(f, t + i * .12, .25, v * .12)), kulkas: (t, v) => hiss(t, .13, 170, v, { type: 'lowpass' }) };
  const BEGIN = { wc: (t, v) => { hiss(t + .2, .07, 260, v * .8, { type: 'lowpass' }); tone(620, t + .3, .04, v * .12, 'square') }, kulkas: (t, v) => hiss(t, .1, 1300, v * .5), sofa: (t, v) => hiss(t, .35, 260, v * .5, { type: 'lowpass', a: .05 }), nonton: (t, v) => hiss(t, .35, 260, v * .5, { type: 'lowpass', a: .05 }), kasur: (t, v) => { hiss(t, .5, 420, v * .4, { type: 'lowpass', a: .1 }); tone(210, t + .15, .2, v * .05, 'sawtooth', 160) } };
  function office(t) {
    tikke++;
    for (const c of [...world.chars, ...(world.tukang || []), ...(world.khusus || [])]) {
      const v = ear(c), k = c.path.length ? 'jalan' : c.go?.k, m = mem.get(c.id) || { k, st: c.state }; mem.set(c.id, m);
      if (k !== m.k) { if (k !== 'jalan') BEGIN[k]?.(t, v); END[m.k]?.(t, v); m.k = k }
      if (c.state !== m.st) { if (c.state === 'butuh') ting('butuh'); m.st = c.state }
      if (LP[k]) loop(c.id + k, v, LP[k]);
      if (k === 'print' && tikke % 5 === 0) { hiss(t, .3, tikke % 10 ? 1500 : 1000, v * .3, { q: 3, a: .03 }); tone(tikke % 10 ? 250 : 205, t, .3, v * .07, 'sawtooth') }
      if (c.ride) loop('gowes', v * Math.min(1, c.ride.v / 3), LP.gowes);
      if ((k === 'game' || k === 'ogame') && R() < .3) tone([523, 659, 784, 988, 1175][R() * 5 | 0], t, .08, v * .1, 'square');
      if (k === 'buku' && R() < .06) FX.halaman(t, v)
    }
    if (!world.malam) loop('molen', ear({ x: 30.3, z: 20.2 }) * .8, LP.molen); else { const p = ear({ x: 28, z: 13 }), q = ear({ x: 28, z: 1 }); loop('api', p, LP.api); if (R() < .5) hiss(t + R() * .1, .01 + R() * .03, 1200 + R() * 2600, p * (.2 + R() * .5), { q: 2 }); if (tikke % 3 === 0 && R() < .8) tone([262, 330, 392, 440, 523][R() * 5 | 0], t, .24, q * .1, 'triangle') }
    (world.mobil || []).forEach((m, i) => { const d = Math.hypot(m.x - world.cam.x, m.z - world.cam.z), v = Math.max(0, 1 - d / (world.cam.d * .45 + 8)); if (v > 0) loop('mobil' + i, v * v * .55, LP.mobil) });
    if (world.vac) loop('vakum', ear(world.vac), LP.vakum);
    for (const [id, l] of loops) if (l.seen !== tikke) { l.g.gain.setTargetAtTime(0, ac.currentTime, .08); l.n.forEach(n => { try { n.stop(ac.currentTime + .5) } catch { } }); loops.delete(id) }
    if (t > bird && trk !== 'main') alam(t, fx);
    const q = world.cat; if (q && q.path.length && R() < .006) { const v = ear(q); tone(620, t, .42, v * .22, 'triangle', 480, fx, .08); tone(1240, t, .36, v * .06, 'triangle', 900, fx, .08) }
  }
  function alam(t, bus) { if (night()) { bird = t + 1.2 + R() * 2; for (let i = 0; i < 4; i++) tone(4300, t + i * .06, .04, .005, 'sine', 0, bus) } else { bird = t + 4 + R() * 8; const b = 2300 + R() * 1400; for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) tone(b * (1 + R() * .2), t + i * .13, .1, .009, 'sine', b * (1.25 - R() * .5), bus) } }
  // musik generatif: akor hangat, bas, dan petikan acak dari tangga nada yang sama
  const CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 58, 62, 65], [53, 57, 60, 64], [57, 60, 64, 67], [58, 62, 65, 69], [48, 55, 58, 64]], PEN = [65, 67, 69, 72, 74, 77, 79], S8 = 60 / 76 / 2; let last = 3;
  function music(end, m) {
    const mus2 = m || mus; while (next < (end || ac.currentTime + .35)) {
      const s = beat % 8, c = CH[(beat / 8 | 0) % 8], t = next + (s % 2 ? S8 * .14 : 0), sec = (beat / 64 | 0) % 4;
      if (s === 0 || s === 5) c.forEach((n, i) => { tone(hz(n), t + i * .018, s ? 1 : 1.9, .05, 'triangle', 0, mus2, .02); tone(hz(n + 12), t + i * .018, .7, .012, 'sine', 0, mus2) });
      if (s === 0 || s === 3 || s === 6) tone(hz(c[0] - (c[0] > 52 ? 12 : 0) + (s === 6 ? 7 : 0)), t, .5, .12, 'sine', 0, mus2, .012);
      if (sec) { if (s === 0 || s === 5) tone(110, t, .16, .16, 'sine', 45, mus2); if (s === 2 || s === 6) hiss(t, .12, 1500, .05, { bus: mus2 }); if (s % 2) hiss(t, .035, 6500, .025, { bus: mus2, type: 'highpass' }) }
      if (R() < (sec === 3 ? .2 : .42)) { last = Math.max(0, Math.min(6, last + (R() * 5 | 0) - 2)); tone(hz(PEN[last]), t, .8, .045, 'sine', 0, mus2, .008); tone(hz(PEN[last] + 12), t, .25, .01, 'sine', 0, mus2) }
      next += S8; beat++
    }
  }
  function ting(k) { if (!on) return; const t = ac.currentTime; (k === 'butuh' ? [784, 988, 784] : [659, 784, 988, 1319]).forEach((f, i) => { tone(f, t + i * .13, .6, .1, 'sine'); tone(f * 2, t + i * .13, .3, .025, 'sine') }) }
  const tick = () => { if (ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .06; if (lm > 0 && trk !== 'main') music(); if (le > 0) office(ac.currentTime + .02); else if (loops.size) { loops.forEach(l => { l.g.gain.value = 0; l.n.forEach(n => { try { n.stop() } catch { } }) }); loops.clear() } };
  const api = {
    get on() { return on }, async start() { if (ac && ac.state === 'closed') ac = null; if (!ac) boot(); on = true; mem.clear(); clearInterval(timer); timer = setInterval(tick, 110); await Promise.race([unlock(), new Promise(r => setTimeout(r, 900))]); return ac.state === 'running' },
    stop() { on = false; clearInterval(timer); keep?.pause(); loops.forEach(l => l.n.forEach(n => { try { n.stop() } catch { } })); loops.clear(); ac?.suspend() }, get state() { return ac ? ac.state : 'none' }, wake() { if (on && !document.hidden && ac.state !== 'running') unlock() }, test() { const t = ac.currentTime + .05; [523, 659, 784, 1047].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; env(g, t + i * .22, .5, .6); o.connect(g); g.connect(out); o.start(t + i * .22); o.stop(t + i * .22 + .6) }) }, level(m, e) { lm = m; le = e; set(); if (IOS && on) { clearTimeout(api.lt); api.lt = setTimeout(track, 700) } }, get track() { return IOS ? trk : null }, ting, peak() { const b = new Float32Array(2048); an.getFloatTimeDomainData(b); return b.reduce((a, v) => Math.max(a, Math.abs(v)), 0) }
  };
  document.addEventListener('visibilitychange', () => { if (on) { if (document.hidden) { keep?.pause(); ac.suspend() } else api.wake() } }); return api
};
