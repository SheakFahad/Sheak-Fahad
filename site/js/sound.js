/* The sound of the night, made on the spot: rain, wind, thunder that comes after the light, an engine, a great bell, and one quiet chord for every place. Silent until somebody asks for it. */
(function () {
'use strict';
const CHORDS = [[55, 82.4, 130.8, 164.8], [49, 73.4, 116.5, 174.6], [58.3, 87.3, 146.8, 174.6], [43.7, 65.4, 110, 164.8], [51.9, 77.8, 130.8, 196], [46.2, 69.3, 103.8, 174.6], [55, 82.4, 138.6, 207.7]];
Core.Sound = () => {
  const S = { on: false }; let A = null, out, noise, rain, drops, wind, eng, engF, pads, lapse, last = null, flash = 0, struck = null, pos0 = 0, speed = 0, away = 1;
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to || out); return g; }, filt = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; b.connect(to); return b; }, hiss = (to, rate) => { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate || 1; s.connect(to); s.start(0, Math.random() * 3); return s; }, ease = (p, v, t) => p.setTargetAtTime(v, A.currentTime, t);
  const build = () => {
    A = new (window.AudioContext || window.webkitAudioContext)(); const lim = A.createDynamicsCompressor(); lim.connect(A.destination); out = A.createGain(); out.gain.value = 0; out.connect(lim);
    { const n = A.sampleRate * 4 | 0; noise = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = b * 0.97 + w * 0.03; d[i] = w * 0.35 + b * 2.2; } for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000); } }
    rain = gain(0); hiss(filt('highpass', 900, 0.4, filt('lowpass', 7200, 0.4, rain))); drops = gain(0); hiss(filt('bandpass', 420, 0.5, drops), 0.6); wind = gain(0); hiss(filt('bandpass', 260, 0.9, wind), 0.35); lapse = gain(0); { const g = gain(0.6, lapse), o = A.createOscillator(), k = gain(0.4, g.gain); o.frequency.value = 0.17; o.connect(k); o.start(); hiss(filt('lowpass', 520, 0.5, g), 0.5); }
    // two cylinders, not quite even
    eng = gain(0); engF = filt('lowpass', 210, 1.1, eng); { const am = gain(0.55, engF), o = A.createOscillator(), k = gain(0.45, am.gain); o.type = 'sawtooth'; o.frequency.value = 11.6; o.connect(k); o.start(); for (const [f, v] of [[46.4, 0.7], [69.8, 0.32], [93.1, 0.2]]) { const s = A.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.connect(gain(v, am)); s.start(); } hiss(gain(0.35, am), 0.4); }
    pads = gain(0.05); const pf = filt('lowpass', 620, 0.3, pads); pads.v = CHORDS[0].map((f, i) => [-3, 4].map(d => { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d + i; o.connect(gain(0.30 / (1 + i * 0.35), pf)); o.start(); return o; }));
  };
  const thunder = power => { const t = A.currentTime + 0.35 + Math.random() * 0.9, g = gain(0), f = filt('lowpass', 900, 0.4, g), s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.30; s.connect(f); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.5 * power, t + 0.05); g.gain.exponentialRampToValueAtTime(0.45 * power, t + 0.5); g.gain.exponentialRampToValueAtTime(0.75 * power, t + 0.9); g.gain.exponentialRampToValueAtTime(0.001, t + 5.2); f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(110, t + 3.4); s.start(t); s.stop(t + 5.4); s.onended = () => g.disconnect(); };
  const bell = () => { const t = A.currentTime + 1.1, g = gain(0.20); for (const [r, v, d] of [[0.5, 0.7, 9], [1, 1, 7], [1.19, 0.6, 5], [1.5, 0.35, 4], [2, 0.6, 3.4], [2.74, 0.3, 2], [4.1, 0.16, 1.1]]) { const o = A.createOscillator(), k = gain(0, g); o.frequency.value = 164.8 * r; o.connect(k); k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(v, t + 0.012); k.gain.exponentialRampToValueAtTime(0.0002, t + d); o.start(t); o.stop(t + d + 0.1); } setTimeout(() => g.disconnect(), 11500); };
  const level = () => { if (A) ease(out.gain, S.on ? 0.55 * away : 0, S.on ? 0.5 : 0.12); };
  S.set = on => { S.on = on; try { if (on && !A) build(); } catch (e) { S.on = false; return false; } if (!A) return false; if (on) A.resume(); level(); if (!on) setTimeout(() => { if (!S.on) A.suspend(); }, 900); return S.on; };
  S.away = v => { away = v; level(); };
  document.addEventListener('visibilitychange', () => { if (A && S.on) { if (document.hidden) A.suspend(); else A.resume(); } });
  /* told every picture what the film shows */
  S.update = (film, pos, c) => { if (!A || !S.on) { pos0 = pos; return; } const st = film.W.storm, p = film.now, i = p.i, dawn = film.F.mood[2]; speed += (Math.abs(pos - pos0) * 60 - speed) * 0.05; pos0 = pos; const wet = (st.rain === undefined ? 0.8 : st.rain) * (film.F.mood[1] > 0.1 ? 1 : 0) * Math.max(0.12, Math.min(1, st.speed === undefined ? 1 : st.speed));
    ease(rain.gain, 0.15 * wet, 0.4); ease(drops.gain, 0.10 * wet, 0.4); ease(wind.gain, 0.10 + Math.min(0.5, speed * 0.25), 0.3); ease(lapse.gain, p.set === 'river' || p.set === 'bridge' ? 0.10 + 0.10 * dawn : 0, 0.8); ease(eng.gain, i === 0 && c.t > 6.4 ? 0.26 * (1 - Math.min(1, c.q / 0.45)) : 0, 0.35); ease(engF.frequency, 170 + 420 * Math.max(0, 1 - Math.abs(c.t - 6.9) / 1.1), 0.15); ease(pads.gain, 0.05 + 0.05 * dawn, 1);
    if (last !== i) { last = i; const h = CHORDS[i % CHORDS.length]; pads.v.forEach((v, k) => v.forEach(o => ease(o.frequency, h[k], 1.3))); struck = p.it.struck; }
    let g = 0; for (const b of st.bolts) g = Math.max(g, b.glow || 0); if (g > 0.5 && flash <= 0.5) thunder(Math.min(1, g * 0.55)); flash = g; if (p.it.struck !== struck) { struck = p.it.struck; if (p.id === 'motion-design') bell(); } };
  return S;
};
})();
