/* The same film, for phones whose graphics cannot draw it live: seven short pieces, taken from the film itself, once forwards and once backwards.
   They follow the finger exactly like the live film. main.js sees the same doors here as in core.js and film.js. */
(function () {
'use strict';
const { sat } = Core.M, K = 1.25; // seconds of picture for one screen of scrolling

Core.Reel = o => {
  const END = Core.Piccadilly.END, box = document.createElement('div'); box.id = 'reel'; box.setAttribute('aria-hidden', 'true'); document.getElementById('scene').after(box);
  const P = Core.PLACES.map((p, i) => Object.assign({ i, state: 0, from: 0, it: {} }, p)); let sum = 0; for (const p of P) { p.from = sum; sum += p.len; }
  const film = { places: P, total: sum, now: null, look: [0, 0], cover: 0, strike: { at: 1e9, seed: 1 }, life: 0, W: { storm: { rain: 0.8, speed: 1, bolts: [] } }, F: { bolt: [0, 1, 0, 0], mood: [1, 1, 0, 0.5] } }, urls = {}, slots = [];
  const get = name => urls[name] || (urls[name] = fetch('img/film/' + name + '.mp4').then(r => { if (!r.ok) throw new Error('missing ' + name); return r.blob(); }).then(b => { const u = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); has[name] = u; return u; }).catch(e => { urls[name] = null; throw e; })), has = {};
  const make = () => { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline', 'disableremoteplayback']) v.setAttribute(a, ''); v.tabIndex = -1; box.append(v); const s = { v, name: '', used: 0, rate: 1 }; slots.push(s); return s; };
  for (let i = 0; i < 3; i++) make();

  /* pos -> piece and second in it */
  const place = pos => { let i = 0; while (i < P.length - 1 && pos >= P[i].from + P[i].len) i++; return i; };
  const spotOf = (i, dir, pos, t) => dir > 0 ? { name: 'f' + (i + 1), at: (i ? 0 : t < END ? t : END) + Math.max(0, pos - P[i].from) * K } : { name: 'r' + (i + 1), at: Math.max(0, P[i].from + P[i].len - pos) * K };
  let shown = null, dir = 1, old = 0, vel = 0, want = null, wide = true, clock = 0, frozen = false;
  const last = s => (s.v.duration || 1e9) - 0.02, seek = (s, at) => { at = Math.max(0.001, Math.min(last(s), at)); if (!s.v.seeking && Math.abs(s.v.currentTime - at) > 0.02) s.v.currentTime = at; };
  const stop = s => { if (!s.v.paused) s.v.pause(); }, hold = (name, at, keep) => { // this piece lies ready at this second
    if (!has[name]) return null; let s = slots.find(x => x.name === name); if (!s) { s = slots.filter(x => x !== shown && !keep.includes(x.name)).sort((a, b) => a.used - b.used)[0]; if (!s) return null; stop(s); s.name = name; s.v.src = has[name]; s.v.load(); } s.used = clock; if (s !== shown) { stop(s); if (s.v.readyState >= 1) seek(s, at); } return s; };
  const show = s => { if (shown === s) return; for (const x of slots) x.v.classList.toggle('on', x === s); if (shown) stop(shown); shown = s; };

  film.make = async (i, load, pause) => { const p = P[i]; p.state = 1; await get('f' + (i + 1)); if (!i) { const s = hold('f1', 0.001, []); for (let k = 0; k < 200 && s.v.readyState < 2; k++) await new Promise(r => setTimeout(r, 50)); if (s.v.readyState < 2) throw new Error('video'); show(s); } p.state = 2;
    if (i === P.length - 1) (async () => { for (const q of P) try { await get('r' + (q.i + 1)); } catch (e) { /* then the way back is looked up picture by picture */ } })(); return p; };
  film.open = () => { let i = 0; while (i < P.length && P[i].state === 2) i++; return i >= P.length ? sum : Math.max(0, P[i].from - 0.001); };
  film.set = (pos, t, dt) => { const i = place(pos), p = film.now = P[i]; film.life += dt; clock++; const v = dt > 0 ? (pos - old) / dt : 0; old = pos; vel += (v - vel) * 0.35; if (vel > 0.03) dir = 1; else if (vel < -0.03) dir = -1; want = { i, pos, t, open: t < END, dt }; return film.c = { q: sat((pos - p.from) / p.len), t, dt, life: film.life, look: film.look, film, s: pos - p.from, len: p.len }; };
  film.draw = () => {
    const { i, pos, t } = want, back = dir < 0 && t >= END && has['r' + (i + 1)], d = back ? -1 : 1, a = spotOf(i, d, pos, t), rest = Math.abs(vel) < 0.03 && t >= END, keep = [a.name];
    box.style.opacity = String(1 - (film.cover || 0));
    let s = shown && shown.name === a.name ? shown : hold(a.name, a.at, keep);
    if (s && s !== shown && s.v.readyState >= 2 && !s.v.seeking && (Math.abs(s.v.currentTime - a.at) < 0.3 || rest)) { if (!rest || shown.name.slice(1) !== a.name.slice(1)) show(s); }
    if (s && s === shown) follow(s, a.at, t < END ? (film.hurry ? 4 : 1) : Math.abs(vel) * K); else if (shown) stop(shown);
    /* what may be needed next */
    if (t >= END) { const o2 = spotOf(i, -d, pos, t); keep.push(o2.name); if (!shown || shown.name !== o2.name) hold(o2.name, o2.at, keep); const n = i + d; if (n >= 0 && n < P.length) { const name = (d > 0 ? 'f' : 'r') + (n + 1); if (!rest || slots.some(x => !x.name || x.name === name)) hold(name, d > 0 && !n ? END : 0.001, keep.slice(0, 1)); } }
  };
  const follow = (s, at, speed) => { const v = s.v, e = at - v.currentTime; if (v.seeking) return;
    if (frozen || e > 1.4 || e < -0.35) { stop(s); seek(s, at); return; } // too far away to walk there
    if (speed < 0.04 && e < 0.05 || e < -0.06) { stop(s); return; }
    const r = Math.max(0.3, Math.min(4, speed + e * 3)); if (Math.abs(r - s.rate) > s.rate * 0.08 || v.paused) { s.rate = r; try { v.playbackRate = r; } catch (x) { /* its own speed then */ } } if (v.paused) { const p = v.play(); if (p) p.catch(x => { if (x.name === 'NotAllowedError') frozen = true; }); } };
  addEventListener('pointerdown', () => { frozen = false; }, { passive: true });
  return { E: { reel: true, quiet: !!o.quiet, w: 1, h: 1, scale: 1, resize() {} }, film, slots, get shown() { return shown; } };
};
})();
