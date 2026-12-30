/* Starts the film, follows the scroll bar, keeps it smooth, and makes the later places ready while the first one is being watched. */
(function () {
'use strict';
const root = document.documentElement, cv = document.getElementById('scene'), line = document.getElementById('load'), quiet = matchMedia('(prefers-reduced-motion: reduce)'), { M } = Core, END = Core.Piccadilly.END;
const dev = /[?&]dev/.test(location.search);

/* canvas size in millions of points, and how fine the scene inside it is drawn. The canvas stays as fine as the screen, so he is always sharp; only the city behind him gets coarser on a slow computer */
const LEVELS = [[1.45, 0.34], [2.1, 0.34], [2.1, 0.40], [2.1, 0.46], [2.3, 0.52], [2.6, 0.58], [3.2, 0.68], [3.7, 0.80], [4.6, 1]];
let glide = null, level = 3, E = null, film = null, ui = null, pos = 0, t = -1, last = 0, unit = 1, jump = null, lost = false, started = false, slow = [], calm = 0, top = LEVELS.length - 1, timer = null, moving = 0;

const size = () => { if (!E) return; const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight), d = Math.min(window.devicePixelRatio || 1, 2), [mp, s] = LEVELS[level], k = Math.min(1, Math.sqrt(mp * 1e6 / (w * h * d * d))); E.resize(Math.round(w * d * k), Math.round(h * d * k), s); };
const measure = () => { const s = document.querySelector('.place'); unit = s ? Math.max(1, s.offsetHeight / Core.PLACES[0].len) : innerHeight; };
const foot = document.querySelector('.end'); const goal = () => { if (!film) return 0; return Math.min(film.total - 0.0001, Math.max(0, (glide && glide.y !== null ? glide.y : scrollY) / unit)); };
let busy = false; const loads = {}, load = src => loads[src] || (loads[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { loads[src] = null; s.remove(); no(new Error('missing ' + src)); }; document.head.append(s); }));
const rest = ms => new Promise(r => setTimeout(r, ms || 0)), soon = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

/* how long the graphics card really needs, where the browser tells */
const watch = () => { const gl = E.gl, x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!x) return null; let q = null, wait = 0; return { ms: 0, quick() { wait = 0; }, begin() { if (q || wait-- > 0) return; q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); this.on = true; }, end() { if (this.on) { gl.endQuery(x.TIME_ELAPSED_EXT); this.on = false; } else if (q && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(x.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.ms = this.ms ? M.mix(this.ms, v, 0.3) : v; } gl.deleteQuery(q); q = null; wait = 6; } } }; };
/* what counts is how many pictures come late. The fineness changes while the page rests, on the way only when it cannot be helped, and never up again after a step down: a change of fineness is itself a small jolt */
let bad = 0, cap = 0; let weak = 0; const adapt = ms => { if (rolls) return;
  if (ms > 120 || busy) { slow.length = 0; return; } slow.push(ms); if (slow.length < 30) return; const g = timer ? timer.ms : 0, held = cap > 26 && quick < 6 && g < 30, late = slow.filter(x => x > (held ? 44 : 22)).length, away = moves(); slow.length = 0;
  /* the coarsest picture and still most of them late: this phone sees the film better as video */ if (phone && level === 0 && ms > 45 && late > 20 && ++weak > 2) return failed('too slow: ' + Math.round(ms) + ' ms');
  if (late > 4) { calm = 0; if (level > 0 && (!away || ++bad > 1)) { level = Math.max(0, level - (g > 24 ? 2 : 1)); top = level; bad = 0; size(); } } else { bad = 0; if (!late && !away && g > 0 && g < (cap > 26 ? 13 : 8) && level < top && ++calm > 5) { level++; calm = 0; size(); } } };
const moves = () => !!(glide && glide.y !== null) || !!jump;
/* before the curtain opens the card shows what it can do, so that the film starts with the right fineness */
const weigh = async () => { { const d = []; let a = await new Promise(requestAnimationFrame); for (let i = 0; i < 14; i++) { const b = await new Promise(requestAnimationFrame); d.push(b - a); a = b; } d.sort((x, y) => x - y); cap = d[7]; /* how fast this screen can go with nothing to draw */ } if (!timer) return; const l = []; for (let i = 0; i < 26; i++) { film.set(0, 6.6 + i * 0.016, 0.016); timer.begin(); film.draw(); timer.end(); timer.quick(); if (timer.ms) l.push(timer.ms); await soon(); } if (!l.length) return; const g = Math.min(...l.slice(1)); level = Math.min(level, g < 12 ? 3 : g < 17 ? 2 : g < 32 ? 1 : 0); size(); };
let quick = 0, tick = 0, beat = 1 / 60, owed = 0; // six pictures in a row that came faster than thirty a second: then the screen can do more; counted also while nothing was drawn
const frame = now => {
  requestAnimationFrame(frame); if (quick < 6) quick = now - tick < 24 ? quick + 1 : 0; { const d = Math.min(0.05, (now - tick) / 1000); tick = now; /* the step of time is evened out, so that one late picture does not make everything jump */ owed = Math.max(-0.03, Math.min(0.06, owed + d - beat)); beat = Math.max(0.004, beat + (d - beat) * 0.12 + owed * 0.06); if (glide) glide.tick(beat); } if (document.hidden || lost || !started || (t >= END && foot && foot.getBoundingClientRect().top < 1)) { last = now; return; } const ms = now - last; last = now; if (!ms) return; const dt = beat;
  const g = goal(); if (t < END) { t += dt * (g > 0.05 || film.hurry ? 4.5 : 1); if (t >= END) { t = END; root.classList.add('ready'); if (ui) ui.awake(); later(); } }
  if (t >= END) {
    const far = Math.abs(g - pos), open = film.open(); if (!jump && far > 2.4 && !E.quiet) jump = { a: 0, b: -1 }; if (E.quiet && far > 0.02 && !jump) jump = { a: 0, b: -1 };
    if (jump) { jump.a += dt; if (jump.b < 0) { film.cover = M.step(0, 0.55, jump.a); if (jump.a > 0.62 && g <= open) { pos = g; jump.b = 0; } } else { jump.b += dt; film.cover = 1 - M.step(0.05, 0.85, jump.b); if (E.quiet) { if (Math.abs(g - pos) > 0.02) { jump = { a: 0.55, b: -1 }; } } else pos += (Math.min(g, open) - pos) * (1 - Math.exp(-dt * 5.5)); if (jump.b > 0.9) { jump = null; film.cover = 0; } } }
    else { const to = Math.min(g, open), d = (to - pos) * (1 - Math.exp(-dt * 5.5)); pos = Math.abs(to - pos) < 5e-5 ? to : pos + d; root.classList.toggle('waiting', g > open + 0.02); }
  }
  film.look[0] += (aim[0] - film.look[0]) * (1 - Math.exp(-dt * 3)); film.look[1] += (aim[1] - film.look[1]) * (1 - Math.exp(-dt * 3));
  if (timer) timer.begin(); const c = film.set(pos, t, dt); film.draw(); if (timer) timer.end(); if (ui) ui.update(film, pos, c); if (t > 0.5) adapt(ms);
};
const aim = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; aim[0] = e.clientX / innerWidth * 2 - 1; aim[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true }); document.addEventListener('pointerleave', () => { aim[0] = aim[1] = 0; });
addEventListener('resize', () => { measure(); size(); }); for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => { if (t >= 0 && t < END && !(e.target.closest && e.target.closest('a,button,input,textarea'))) film.hurry = true; }, { passive: true });

/* the other places, one after the other, in the quiet moments */
/* a new place is drawn a few times unseen, in a moment when nobody scrolls, so that arriving there never sticks */
let moved = 0; addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
const warm = async p => { if (rolls) return; for (const q of [0.22, 0.45, 0.62, 0.85]) { for (let i = 0; i < 40 && performance.now() - moved < 500; i++) await rest(100); if (lost || jump || film.now === p) return; const l = film.life, a = film.amb; film.set(p.from + p.len * q, END, 0.001); film.draw(); film.set(pos, t, 0.001); film.life = l; film.amb = a; E.fresh = true; film.draw(); await rest(120); } };
let going = false; const later = async () => { if (going) return; going = true; let tries = 0; for (let i = 1; i < film.places.length; i++) { try { busy = true; await film.make(i, load, async () => { await rest(20); for (let k = 0; k < 60 && moves() && glide && glide.to !== null && glide.to / unit < film.open() - 0.05; k++) await rest(60); }); await warm(film.places[i]); busy = false; } catch (e) { busy = false; console.error(e); film.places[i].state = 0; film.places[i].wait = null; if (lost) return; if (++tries > 3) return failed(); await rest(4000); i--; } } };

/* the graphics cannot draw the film: a phone then plays the same film from small video pieces (reel.js), remembered for a week. Only when that fails too: the page with pictures. ?check shows the reason */
const phone = matchMedia('(max-width: 760px), (pointer: coarse)').matches, REEL = 'fahad-reel', WEEK = 6048e5; let kept = null, rolls = false; try { kept = JSON.parse(localStorage.getItem(REEL)); if (kept && Date.now() - kept.at > WEEK) kept = null; } catch (e) { /* then without */ } if (/[?&]reel/.test(location.search)) kept = { why: 'asked for', at: Date.now() }; if (/[?&]live/.test(location.search)) { kept = null; try { localStorage.removeItem(REEL); } catch (e) { /* then without */ } }
const still = why => { lost = true; root.classList.add('still'); root.classList.remove('loading'); tell('pictures', why); }, tell = (how, why) => { if (why) console.error(why); if (!/[?&]check/.test(location.search)) return; const d = document.createElement('pre'); let g = ''; try { const x = document.createElement('canvas').getContext('webgl2'), i = x && x.getExtension('WEBGL_debug_renderer_info'); g = x ? x.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : x.RENDERER) : 'no WebGL2'; } catch (e) { g = String(e); } d.textContent = how + '\n' + String(why && why.message || why || '').slice(0, 600) + '\n' + g + '\n' + navigator.userAgent; d.style.cssText = 'position:fixed;z-index:99;left:8px;right:8px;top:90px;padding:12px;background:#000d;color:#fff;font:13px/1.4 monospace;white-space:pre-wrap;overflow-wrap:anywhere'; document.body.append(d); };
const failed = why => { if (rolls || !phone || !Core.Reel) return still(why); lost = true; if (kept) return still(why); const s = String(why && why.message || why || 'no graphics').slice(0, 600); try { localStorage.setItem(REEL, JSON.stringify({ why: s, at: Date.now() })); if (!localStorage.getItem(REEL)) throw 0; } catch (e) { return still(why); } console.error(s); location.reload(); };
/* phones: the system may take the graphics away. While somebody looks: the film goes on as video. While the page was out of sight: it simply starts again */
let seen = 0; document.addEventListener('visibilitychange', () => { seen = performance.now(); });
const begin = async () => {
  measure(); if (quiet.matches) root.classList.add('quiet'); if (kept && phone && Core.Reel) { rolls = true; root.classList.add('reel'); const r = Core.Reel({ quiet: quiet.matches }); E = r.E; film = Core.film = r.film; Core.reel = r; tell('video', kept.why); } else { setTimeout(() => { if (phone && !started && !document.hidden) failed('too slow to start'); }, 25000); E = cv.getContext && Core(cv, { dev }); } if (!E) return failed('no WebGL2 with float targets'); Core.engine = E; if (phone) level = 2; size(); if (!rolls) { if (!E.sound()) return failed('targets not complete'); E.noise(); timer = watch(); }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (document.hidden || performance.now() - seen < 3000) { lost = true; const wait = () => setTimeout(() => { if (document.hidden) document.addEventListener('visibilitychange', wait, { once: true }); else failed('graphics did not come back'); }, 4000); wait(); return; } failed('graphics were taken away'); }); cv.addEventListener('webglcontextrestored', () => location.reload());
  if (!rolls) film = Core.film = Core.Film(E, { quiet: quiet.matches }); if (Core.UI) ui = Core.UI(film); if (Core.Glide) glide = Core.glide = Core.Glide({ open: () => film.places.every(p => p.state === 2) ? Infinity : film.open() * unit, hurry: () => { film.hurry = true; } }); let n = 0; const pause = async () => { n++; line.style.setProperty('--p', Math.min(0.96, 1 - Math.pow(0.86, n)).toFixed(3)); await soon(); };
  try { await Promise.all([document.fonts.load('40px Caslon'), document.fonts.load('40px Hammersmith')]); } catch (e) { /* the page has other letters to fall back on */ }
  await film.make(0, load, pause); line.style.setProperty('--p', 1); const start = goal();
  // everything is drawn once unseen, so that nothing has to be prepared while it is running
  if (!rolls) for (const s of [0.3, 3, 5.2, 6.6, 7.4, END]) { film.set(0, s, 0.001); film.draw(); await soon(); } if (!rolls) await weigh(); E.fresh = true;
  t = quiet.matches || start > 0.3 ? END : 0; if (t >= END) { pos = 0; root.classList.add('ready'); if (ui) ui.awake(); later(); if (start > 0.3) { jump = { a: 0.6, b: -1 }; film.cover = 1; } } root.classList.remove('loading'); started = true;
};
root.classList.add('loading'); requestAnimationFrame(frame); begin().catch(failed);
/* for looking at single moments while building */
if (dev) window.FILM = { still: (p, s) => { started = false; pos = p; t = s === undefined ? END : s; for (let i = 0; i < 12; i++) { film.set(pos, t, 1 / 60); film.draw(); } return [pos, t]; }, run: () => { started = true; }, get level() { return [level, E.w, E.h, E.scale, timer && timer.ms.toFixed(1)]; }, set level(l) { level = l; top = l; size(); } };
})();
