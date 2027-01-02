/* The same film, for phones whose graphics cannot draw it live: six short pieces, taken from the film itself, once forwards and once backwards.
   They follow the finger exactly like the live film. main.js sees the same doors here as in core.js and film.js. */
(function () {
'use strict';
const { sat } = Core.M, HQ = 'video/mp4; codecs="vp09.00.40.08"', POOR = 'fahad-film';

Core.Reel = o => {
  const END = Core.Opening.END, TAIL = 0 /* seconds of f1 after the opening in which something still moves (tools/next/reel.py) */, box = document.createElement('div'); box.id = 'reel'; box.setAttribute('aria-hidden', 'true'); document.getElementById('scene').after(box);
  const P = Core.PLACES.map((p, i) => Object.assign({ i, state: 0, from: 0, it: {} }, p)); let sum = 0; for (const p of P) { p.from = sum; sum += p.len; }
  const film = { places: P, total: sum, now: null, look: [0, 0], cover: 0, strike: { at: 1e9, seed: 1 }, life: 0, W: { storm: { rain: 0.8, speed: 1, bolts: [] } }, F: { bolt: [0, 1, 0, 0], mood: [1, 1, 0, 0.5] } }, urls = {}, slots = [];
  /* two sets: 60 pictures a second for phones that can show them on a good line, 30 for the others. K: seconds of picture for one screen of scrolling */
  let K = 1.25, set = '', speed = 0, first = ''; /* what the browser says about the line is often wrong: the first sharp picture is needed anyway, its second half shows how fast it really is (megabits a second) */
  const weigh = async () => { const r = await fetch('img/film/s1.webp', { cache: 'no-store' }); if (!r.ok) throw new Error('missing s1'); const all = +r.headers.get('content-length') || 240000, from = r.body.getReader(), parts = []; let n = 0, half = 0, at = 0; for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; if (!at && n > all * 0.4) { at = performance.now(); half = n; } } speed = n > half ? (n - half) * 8 / 1000 / Math.max(4, performance.now() - at) : 50; first = URL.createObjectURL(new Blob(parts, { type: 'image/webp' })); };
  const pick = async () => { try { await weigh(); } catch (e) { /* then the lighter set */ } if (speed < 5.5) return; const c = navigator.connection || {}, v = document.createElement('video'); let poor = null; try { poor = localStorage.getItem(POOR); } catch (e) { /* then without */ } if (poor || c.saveData || /2g|3g/.test(c.effectiveType || '') || (navigator.deviceMemory && navigator.deviceMemory < 2) || !v.canPlayType(HQ)) return;
    try { const i = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: HQ, width: 720, height: 1440, bitrate: 3600000, framerate: 60 } }); if (!i.supported || !i.smooth) return; } catch (e) { return; } K = 1; set = 'hq/'; };
  /* a sharp picture for every moment where the page rests: it comes softly over the video as soon as nothing moves */
  const stops = []; for (const p of P) for (const r of Core.REST[p.id] || []) stops.push(p.from + r); const cards = [0, 1, 2].map(() => { const m = document.createElement('img'); m.alt = ''; m.decoding = 'async'; return { m, n: -1, ok: false }; });
  const card = (n, near) => { if (n < 0 || n >= stops.length) return null; let c = cards.find(x => x.n === n); if (!c) { c = cards.slice().sort((a, b) => Math.abs(b.n < 0 ? 99 : b.n - near) - Math.abs(a.n < 0 ? 99 : a.n - near))[0]; c.n = n; c.ok = false; c.m.classList.remove('on'); c.m.src = !n && first || 'img/film/s' + (n + 1) + '.webp'; c.m.decode().then(() => { if (c.n === n) c.ok = true; }).catch(() => { /* the video stays */ }); } return c; };
  const get = name => urls[name] || (urls[name] = fetch('img/film/' + set + name + '.mp4').then(r => { if (!r.ok) throw new Error('missing ' + name); return r.blob(); }).then(b => { const u = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); has[name] = u; return u; }).catch(e => { urls[name] = null; throw e; })), has = {};
  const make = () => { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline', 'disableremoteplayback']) v.setAttribute(a, ''); v.tabIndex = -1; box.append(v); const s = { v, name: '', used: 0, rate: 1 }; slots.push(s); return s; };
  for (let i = 0; i < 3; i++) make(); for (const c of cards) box.append(c.m);

  /* pos -> piece and second in it */
  const place = pos => { let i = 0; while (i < P.length - 1 && pos >= P[i].from + P[i].len) i++; return i; };
  const spotOf = (i, dir, pos, t) => dir > 0 ? { name: 'f' + (i + 1), at: (i ? 0 : t < END ? t : END + tail) + Math.max(0, pos - P[i].from) * K } : { name: 'r' + (i + 1), at: Math.max(0, P[i].from + P[i].len - pos) * K };
  let shown = null, dir = 1, old = 0, vel = 0, want = null, still = 0, dim = 0, blind = 0, held = 0, clock = 0, frozen = false, tail = TAIL, was = 0;
  const last = s => (s.v.duration || 1e9) - 0.02, seek = (s, at) => { at = Math.max(0.001, Math.min(last(s), at)); if (!s.v.seeking && Math.abs(s.v.currentTime - at) > 0.02) s.v.currentTime = at; };
  const stop = s => { if (!s.v.paused) s.v.pause(); }, hold = (name, at, keep) => { // this piece lies ready at this second
    if (!has[name]) return null; let s = slots.find(x => x.name === name); if (!s) { s = slots.filter(x => x !== shown && !keep.includes(x.name)).sort((a, b) => a.used - b.used)[0]; if (!s) return null; stop(s); s.name = name; s.v.src = has[name]; s.v.load(); } s.used = clock; if (s !== shown) { stop(s); if (s.v.readyState >= 1) seek(s, at); } return s; };
  const show = s => { if (shown === s) return; for (const x of slots) x.v.classList.toggle('on', x === s); if (shown) stop(shown); shown = s; };

  /* the page never waits for a piece: until it is there, the sharp pictures stand in for it. First comes what lies nearest */
  const fill = async () => { let wait = 2000; for (;;) { const i = want ? place(want.pos) : 0, l = []; for (const { i: n } of P) l.push(['f' + (n + 1), n >= i ? (n - i) * 2 : 20 + i - n], ['r' + (n + 1), n <= i ? (i - n) * 3 + 5 : 30 + n]); const next = l.filter(x => !has[x[0]]).sort((a, b) => a[1] - b[1])[0]; if (!next) return; try { await get(next[0]); wait = 2000; } catch (e) { await new Promise(r => setTimeout(r, wait)); wait = Math.min(30000, wait * 2); } } };
  film.make = async i => { const p = P[i]; p.state = 1; if (!i) { await pick(); has.f1 = 'img/film/' + set + 'f1.mp4'; /* plays while it still arrives */ const s = hold('f1', 0.001, []), c = card(0, 0); try { await c.m.decode(); } catch (e) { /* the video alone */ }
      /* a line too slow for the opening: straight to the first place */ if (speed < 2) film.skip = true; else for (let k = 0; k < 160 && s.v.readyState < 4; k++) await new Promise(r => setTimeout(r, 50)); if (s.v.error) throw new Error('video'); if (s.v.readyState < 2) film.skip = true; show(s); } else if (i === 1) fill(); p.state = 2; return p; };
  film.open = () => { let i = 0; while (i < P.length && P[i].state === 2) i++; return i >= P.length ? sum : Math.max(0, P[i].from - 0.001); };
  film.set = (pos, t, dt) => { const i = place(pos), p = film.now = P[i]; film.life += dt; clock++; const v = dt > 0 ? (pos - old) / dt : 0; old = pos; vel += (v - vel) * 0.35; if (vel > 0.03) dir = 1; else if (vel < -0.03) dir = -1; tail = t < END ? 0 : pos > 0.002 || was < END - 0.25 ? TAIL : Math.min(TAIL, tail + dt); was = t; want = { i, pos, t, open: t < END, dt }; return film.c = { q: sat((pos - p.from) / p.len), t, dt, life: film.life, look: film.look, film, s: pos - p.from, len: p.len }; };
  film.draw = () => {
    const { i, pos, t, dt } = want, back = dir < 0 && t >= END && has['r' + (i + 1)], d = back ? -1 : 1, a = spotOf(i, d, pos, t), rest = Math.abs(vel) < 0.012 && t >= END && tail >= TAIL, keep = [a.name];
    let s = shown && shown.name === a.name ? shown : hold(a.name, a.at, keep); still = rest ? still + dt : 0;
    if (s && s !== shown && s.v.readyState >= 2 && !s.v.seeking && (Math.abs(s.v.currentTime - a.at) < 0.3 || rest)) { if (!rest || shown.name.slice(1) !== a.name.slice(1)) show(s); }
    if (s && s === shown) follow(s, a.at, t < END || tail < TAIL ? 1 : Math.abs(vel) * K, still); else if (shown) stop(shown);
    film.stall = t < END && !!shown && shown.v.readyState < 3; held = film.stall ? held + dt : 0; if (held > 4) film.hurry = true; // the opening waits for a slow line, but not for long
    blind = t >= END && (!s || s !== shown || s.v.readyState < 2 || s.v.seeking) ? blind + dt : 0; const lone = blind > 0.25; box.classList.toggle('lone', lone);
    /* somebody does not want to wait for the opening: it goes dark for a moment and the place stands there */
    if (t < END && film.hurry) { dim = Math.min(1, dim + dt * 4); if (dim === 1) film.skip = true; } else if (dim > 0 && (cards.some(c => c.m.classList.contains('on')) || s === shown && !s.v.seeking && Math.abs(s.v.currentTime - a.at) < 0.3)) dim = Math.max(0, dim - dt * 2.5);
    box.style.opacity = String(1 - Math.max(film.cover || 0, dim));
    /* what may be needed next is made ready while nothing moves; on the way only the next piece, once */
    if (t >= END) { let n = 0; while (n < stops.length - 1 && Math.abs(stops[n + 1] - pos) < Math.abs(stops[n] - pos)) n++; const on = lone || still > 0.08 && Math.abs(stops[n] - pos) < 0.006 && !(film.cover > 0.02) ? card(n, n) : null; if (!lone || on.ok) for (const c of cards) c.m.classList.toggle('on', c === on && c.ok);
      if (still > 0.3) { card(n + 1, n); card(n - 1, n); const o2 = spotOf(i, -d, pos, t); keep.push(o2.name); if (!shown || shown.name !== o2.name) hold(o2.name, o2.at, keep); }
      const m = i + d; if (m >= 0 && m < P.length) { const name = (d > 0 ? 'f' : 'r') + (m + 1); if (!slots.some(x => x.name === name) && (!rest || slots.some(x => !x.name))) hold(name, d > 0 && !m ? END + TAIL : 0.001, keep.slice(0, 1)); }
      if (still > 0.5 && still - dt <= 0.5) count(); }
  };
  /* a phone that loses many pictures gets the lighter set next time */
  let seen = 0, gone = 0; const count = () => { if (!set || !shown || !shown.v.getVideoPlaybackQuality) return; const q = shown.v.getVideoPlaybackQuality(); if (q.totalVideoFrames < 150) return; if (q.droppedVideoFrames / q.totalVideoFrames > 0.4) { if (++gone > 2) try { localStorage.setItem(POOR, 'std'); } catch (e) { /* then not */ } } else gone = 0; seen++; };
  const follow = (s, at, speed, quiet) => { const v = s.v, e = at - v.currentTime; if (v.seeking) return;
    if (frozen || e > 1.4 || e < -0.35) { stop(s); seek(s, at); return; } // too far away to walk there
    if (quiet > 0.6) { stop(s); if (Math.abs(e) > 0.03) seek(s, at); return; } // exactly to the resting place, unseen under the sharp picture
    if (e < 0.02 && speed + e * 2 < 0.1 || e < -0.05) { stop(s); return; }
    const r = Math.max(0.1, Math.min(4, speed + e * 2)); if (Math.abs(r - s.rate) > Math.max(0.03, s.rate * 0.04) || v.paused) { s.rate = r; try { v.playbackRate = r; } catch (x) { /* its own speed then */ } } if (v.paused) { const p = v.play(); if (p) p.catch(x => { if (x.name === 'NotAllowedError') frozen = true; }); } };
  addEventListener('pointerdown', () => { frozen = false; }, { passive: true });
  return { get set() { return set || 'std'; }, E: { reel: true, quiet: !!o.quiet, w: 1, h: 1, scale: 1, resize() {} }, film, slots, get shown() { return shown; } };
};
})();
