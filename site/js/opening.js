/* The opening: a golden pen writes a question into the night over a sleeping city; the writing lets go, becomes a car, the city wakes, and he steps out of the dark at the side, walks along the car and leans on it. */
(function () {
'use strict';
const { M } = Core, { mix, sat, step, along, unit, sub, add, cross, len } = M;
/* seconds of the opening */
const DRAW = [0.7, 4.35], HIT = 4.95, LAND = 6.9, GO = 7.7, PACE = 1.2, SLOW = [11.6, 12.8], END = 13.1;
const ease = t => { t = sat(t); return 1 - Math.pow(1 - t, 3); };
/* how much time has passed for falling things: normal, then slower */
const slowed = t => { const [a, b] = SLOW, q = 0.30; if (t < a) return t; const x = Math.min(1, (t - a) / (b - a)), w = b - a; return a + w * (x - (1 - q) * (x * x * x - x * x * x * x / 2)) + Math.max(0, t - b) * q; };

/* the walk: one film (tools/next/walk.py): colours above, under them what covers. Every picture of it is put together into the photo the rider shows */
Core.Walk = (E, ride) => {
  const gl = E.gl, d = ride.d, still = ride.col, v = document.createElement('video'), K = { v, ok: false }; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline']) v.setAttribute(a, ''); let src = null, to = null, seen = -1, past = 0, end1 = 0; const R1 = (2 / 3).toFixed(6), R2 = '1.0'; // R1: where the cover begins in the film | past: seconds since the opening is over, end1: how far the last picture has come over the film
  E.program('walk', Core.FULL, Core.HEAD + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uPhotoB; uniform float uEnd; void main(){ vec2 e = 0.75 / vec2(textureSize(uTex, 0)); float a = texture(uTex, vec2(vP.x, clamp(mix(${R1}, ${R2}, vP.y), ${R1} + e.y, ${R2} - e.y))).r; a = clamp((a - 0.03) / 0.94, 0.0, 1.0); o = vec4(texture(uTex, vec2(vP.x, clamp(vP.y * ${R1}, e.y, ${R1} - e.y))).rgb * a, a); if (uEnd > 0.0) o = mix(o, texture(uPhotoB, vP), uEnd); }`);
  K.load = () => new Promise(done => { const end = () => { clearTimeout(late); done(); }, late = setTimeout(end, 9000); v.onloadeddata = () => { K.ok = true; end(); }; v.onerror = end; v.src = d.film; v.load(); });
  /* which second of the walk is on the screen now; the still picture is its end */
  K.now = () => ride.col === still ? 99 : Math.max(0, v.currentTime);
  const take = () => { if (!end1 && (v.readyState < 2 || v.seeking || v.currentTime === seen)) return; seen = v.currentTime;
    if (!src) { src = gl.createTexture(); E.bind('uTex', src); E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); const t = E.tex(d.w, d.h, gl.RGBA8, gl.LINEAR, gl.CLAMP_TO_EDGE, 6); to = E.target(d.w, d.h, [t]); }
    E.bind('uTex', src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); E.to(to); E.bind('uPhotoB', still); gl.uniform1f(E.use('walk').uEnd, end1); E.full(); E.bind('uPhoto', to.c[0]); gl.generateMipmap(gl.TEXTURE_2D); };
  /* want: seconds into the walk. over: the opening is done. Who comes later or skips sees the last picture at once */
  K.at = (t, dt, want, over) => { if (!K.ok) { ride.col = still; return; } const end = v.duration - 0.05, w = Math.max(0, Math.min(end, want)), off = w - v.currentTime; if (over && off > 1.6) { v.pause(); ride.col = still; return; }
    if (Core.hand) { /* the pictures are asked for one by one */ } else if (want <= 0) { if (!v.paused) v.pause(); if (v.currentTime > 0.02 && !v.seeking) v.currentTime = 0; } else if (v.currentTime < end) { if (Math.abs(off) > 2.2 && !over && !v.seeking) v.currentTime = w; v.playbackRate = over ? PACE : Math.max(0.25, Math.min(4, PACE + off * 2)); if (v.paused && dt > 0.002) { const p = v.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') K.ok = false; }); } }
    /* a busy computer drops pictures and may never show the last one: so it always comes by itself, softly */
    if (over && !Core.hand) { past += dt; if ((v.ended || past > 1.3) && (end1 = Math.min(1, end1 + dt / 0.5)) >= 1) { v.pause(); ride.col = still; return; } } else past = end1 = 0;
    take(); ride.col = to ? to.c[0] : still; };
  return K;
};

/* the middle of the great sign over the road, on which the question is written */
const ASK = { x: 0, y: 8.5, z: -33 };
/* he is out of the dark after so many seconds of the walk; then the lamps on that side come on */
const OUT = [1.75, 3.1];
/* when his name lights up */
const NAME = 10.9;

function Opening(E, W) {
  const { storm } = W, P = {}, city = Core.City(E), plaza = P.plaza = Core.Plaza(E); city.bare = true; let ban, art, marks, pen, fly, from, home, walk, far, ride, head, gold, others, V, name, hung = [];
  P.build = async pause => {
    await plaza.load(); await pause(); ban = P.ban = Core.Banner(E, city); ban.prepare(); await pause(); ride = W.rider('car'); ride.fine = true; await ride.load(); ride.place([0, 1.2, 1.95], 0, 0.0483); walk = P.walk = Core.Walk(E, ride); await walk.load();
    const S = LINES.car, d = PHOTOS.car, o = ban.o, hh = 4.6, ww = hh * LINES.askWide, u0 = 0.507 - ww / 2 / o.w, on = (p, dp) => [...ban.at(u0 + p[0] * ww / o.w, 0.22 + (1 - p[1]) * hh / o.h, dp), 1], ask = LINES.ask.map(s => s.map(p => on(p, 0.35)));
    art = Core.Line(E, ask, { width: 0.034, ink: [1.75, 0.95, 0.30], pass: 'back' }); art.soft = 0.30; art.hides = true;
    const nodes = []; let run = 0; LINES.ask.forEach(s => { s.forEach((p, i) => { if (++run % 13 || nodes.length > 40) return; const c = on(p, 0.05), q = 0.065; nodes.push([[c[0] - q, c[1] - q, c[2], 1], [c[0] + q, c[1] - q, c[2], 1], [c[0] + q, c[1] + q, c[2], 1], [c[0] - q, c[1] + q, c[2], 1], [c[0] - q, c[1] - q, c[2], 1]]); if (nodes.length % 7 === 2) { const n = s[Math.min(s.length - 1, i + 1)], e = on(n, 0.05), a = unit(sub(e, c)); nodes.push([[...add(c, a, -1.1), 0.5], [...add(c, a, 1.1), 0.5]]); } }); });
    marks = Core.Line(E, nodes, { width: 0.008, ink: [0.95, 0.88, 0.76], pass: 'back' }); marks.hides = true; pen = await city.add('pen', [[0, 0, 0, 0, 1, 1]], { fine: 0, wet: 0, mirror: true });
    // the shade under the car
    { const a = Math.atan2(0.73, 0.68); plaza.spot = [-0.2, -6.0, 2.25, 0.95]; plaza.spotB = [Math.cos(a), Math.sin(a), 0, 1]; } { const L = d.lamp[0]; head = ride.point(L[0], L[1], 5.9); }
    // every point of the car has its own point in the writing: from there it flies to where the car stands
    home = S.map(s => s.map(p => [...ride.point(p[0], p[1], mix(d.near, d.far, p[2]) - 0.01), p[3]])); { // each stroke of the car begins as one unbroken piece of one letter, so nothing ever runs across from letter to letter
      const long = s => s.reduce((b, p, i) => b + (i ? len(sub(p, s[i - 1])) : 0), 0), at = (s, L, t) => { let r = sat(t) * L; for (let i = 1; i < s.length; i++) { const l = len(sub(s[i], s[i - 1])); if (r <= l || i === s.length - 1) return M.mix3(s[i - 1].slice(0, 3), s[i].slice(0, 3), l ? Math.min(1, r / l) : 0); r -= l; } return s[0].slice(0, 3); };
      const A = ask.map(long), T = A.reduce((a, b) => a + b, 0), B = home.map(s => long(s) + 0.05), U = B.reduce((a, b) => a + b, 0), cut = [0]; for (const l of A) cut.push(cut[cut.length - 1] + l / T); let run = 0;
      from = home.map((s, i) => { const a = run, b = run = run + B[i] / U; let best = 0, most = -1; for (let k = 0; k < A.length; k++) { const o = Math.min(b, cut[k + 1]) - Math.max(a, cut[k]); if (o > most) { most = o; best = k; } } const t0 = sat((a - cut[best]) * T / A[best] - 0.01), t1 = sat((b - cut[best]) * T / A[best] + 0.01); let r = 0; const L = long(s) || 1; return s.map((p, j) => { if (j) r += len(sub(p, s[j - 1])); const t = mix(t0, t1, r / L), q = at(ask[best], A[best], t); return [...q, mix(a, b, r / L)]; }); }); } fly = Core.Line(E, from.map(s => s.map(p => [p[0], p[1], p[2], 1])), { width: 0.022, ink: [2.6, 1.42, 0.46], pass: 'back' }); fly.soft = 0.25; fly.on = false; fly.now = -1;
    await pause();
    // his own drawing in the air where the car stands, and from there the way down the street
    gold = W.gold = Core.Line(E, home, { width: 0.0050, ink: [2.6, 1.42, 0.46] });
    others = [[41, [330, 520, -900], [265, 60, -900], 1.3], [58, [-250, 470, -900], [-215, 120, -900], 1.1], [77, [235, 500, -950], [190, 70, -950], 1.2]].map(b => storm.bolt(...b));
    far = storm.bolt(31, [40, 470, -900], [75, 50, -900], 1.5); V = Core.Venue(E, W); V.wide = 2560; name = await Core.Sign(E, V, { em: 110, string: true }); plaza.halos = [{ p: head, r: 1.5, c: [0.95, 0.93, 0.86], k: 0 }]; return P;
  };
  const CAM = [[0, [-4.6, 2.6, -11.5], [1.2, 8.3, -34], 0.80], [2.4, [-1.6, 4.6, -13.6], [0.5, 8.6, -34], 0.80], [4.7, [0.6, 4.2, -10.5], [0, 8.6, -34], 0.84], [6.0, [0.5, 2.3, -0.4], [0, 5.0, -34], 0.84], [LAND, [0.1, 1.35, 3.3], [0, 1.9, -12], 0.72], [8.8, [-0.35, 1.22, 2.9], [0, 1.25, -8], 0.66], [END, [0, 1.30, 2.1], [0, 1.10, -6], 0.62]];
  const AWAY = [[0, [0, 1.30, 2.1], [0, 1.10, -6], 0.62], [0.8, [0.15, 1.60, 1.1], [0.2, 2.1, -12], 0.60], [1.6, [0.35, 2.15, -0.5], [0.5, 4.6, -30], 0.56], [2.2, [0.5, 2.7, -2.0], [0.8, 7.5, -40], 0.52]];
  /* everything as it stands t seconds after the start */
  P.pose = (F, c) => {
    const q = c.q, t = c.t, s0 = c.s, run = step(0.02, 0.4, s0), amb = W.film.amb += c.dt * (t >= END ? 1 : 0) * mix(0.30, 1, run), w = Math.min(slowed(t), slowed(END)); const [eye, at, tx] = s0 > 0 && t >= END ? along(AWAY, s0) : along(CAM, Math.min(t, END)); F.eye = eye; F.fwd = unit(sub(at, eye)); W.film.fit(tx, t < 5 ? mix(0.80, 0.42, step(4.6, 6.6, t)) : 0.42);
    { const wide = E.w / E.h, k = step(LAND - 0.4, GO + 1.2, t) * (1 - step(0.1, 1.2, s0)); F.shift = [(wide < 1.2 ? 0.10 * step(1.2, 0.6, wide) : -0.05) * k, 0.055 * k * (wide < 1 ? 0 : 1)]; } if (t > 8.3 && s0 < 1) { const k = step(8.3, 9.6, t) * (1 - step(0.1, 0.9, s0)); W.film.around([0, 0.8, -4.75], (-c.look[0] * 0.07 + Math.sin(c.life * 0.21) * 0.016) * k, (c.look[1] * 0.022 + Math.sin(c.life * 0.17 + 1) * 0.006) * k); }
    F.time = w + amb; storm.time = w + amb + 20; storm.speed = M.clamp(t >= END ? mix(0.30, 1, run) : (slowed(t + 0.02) - slowed(t)) / 0.02, 0, 1); storm.rain = 0.55; F.keep = 0.90;
    // the writing
    const dr = sat((t - DRAW[0]) / (DRAW[1] - DRAW[0])), s = dr < 1 ? 0.03 * step(0, 0.05, dr) + 0.97 * (dr * 0.72 + 0.28 * step(0, 1, dr)) : 1; marks.on = t < HIT; art.on = t < HIT + 0.35; art.to = s; art.power = 1 - step(HIT, HIT + 0.3, t); art.heat = step(HIT - 0.22, HIT, t) * 0.35; marks.to = sat(s * 1.06 - 0.03); marks.power = 0.7 * (1 - step(HIT - 0.4, HIT, t)); const tip = art.head(s);
    { const dim = 1 - 0.75 * step(HIT + 0.1, HIT + 1.5, t); ban.roll = step(HIT + 0.35, HIT + 1.6, t); ban.gone = ban.roll >= 1; ban.stage = [step(0.5, 1.4, t), step(2.6, 3.4, t), step(1.6, 3.0, t), (0.25 + 0.75 * step(0.15, 0.9, t)) * dim]; ban.cards = sat((t - 1.5) / 1.9); ban.burst = [0.5 + (tip[0] - ban.o.x) / ban.o.w, (tip[1] - ban.o.y) / ban.o.h, -1]; }
    { const p = ease((t - 0.1) / 0.7), away = step(DRAW[1] + 0.05, HIT + 0.1, t) * (1 + 3 * step(HIT, HIT + 0.9, t)), lift = [tip[0] + away * 0.4, tip[1] + 0.02 + away * 0.45, tip[2] + 0.05 + away * 0.4], y = unit([0.52 + 0.10 * Math.sin(t * 2.3), 0.80, 0.34 + 0.08 * Math.sin(t * 1.7)]), z = unit(sub([0.1, 0.2, 1], y.map(v => v * M.dot([0.1, 0.2, 1], y)))), x = cross(y, z), k = 1.75 * p * (1 - step(HIT + 0.2, HIT + 0.9, t)); pen.on = t < HIT + 0.9 && p > 0.01; pen.base = new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, lift[0], lift[1], lift[2], 1]); }
    // lightning: once at the start, it shows the sleeping city; later now and then
    { const p1 = storm.pulse(t - 0.35), calm = E.quiet ? 0.12 : 1; far.reach = sat((t - 0.35) / 0.07); far.glow = p1 * 0.34; F.bolt = [...unit([0.06, 0.30, -0.95]), p1 * 1.0 * calm]; for (const b of others) b.glow = 0; if (t >= END) { W.film.weather(others, c, 1); for (const b of others) b.glow *= 0.34; F.bolt[3] = Math.min(1, F.bolt[3] * 1.5); } }
    // the writing lets go and flies down to the road as the drawing of a car
    const u = sat((t - HIT) / (LAND - HIT)), there = step(LAND - 0.15, GO + 0.25, t); fly.on = t >= HIT && t < GO + 1.3;
    if (fly.on && Math.abs(fly.now - u) > 1e-5) { fly.now = u; fly.reshape(home.map((s, i) => s.map((h, j) => { const a = from[i][j], g = a[3], k = sat(u * 1.62 - 0.62 * g), l = sat(k - (g - (from[i][0][3] + from[i][s.length - 1][3]) / 2) * 5), v = l * l * (3 - 2 * l), c = 2.4 + v * 8.2, r = mix(3.6, 1.7, v), th = ((i * 7) % 5 - 2) * 0.035 * (1 + 2 * v), p = [mix(ASK.x, -0.2, v) + Math.cos(c) * (r + th), Math.max(0.12, mix(ASK.y, 0.75, v) + Math.sin(c * 0.5 + 0.6) * 0.5 * (1 - v) + th), mix(ASK.z + 1.5, -5.0, v) + Math.sin(c) * (r + th) * 0.8], o = step(0.0, 0.42, k), n = step(0.50, 1, k); return [mix(mix(a[0], p[0], o), h[0], n), mix(mix(a[1], p[1], o), h[1], n), mix(mix(a[2], p[2], o), h[2], n), mix(1, h[3], n)]; }))); }
    fly.width = mix(0.024, 0.0078, step(0.1, 0.95, u)); fly.power = 1 - 0.96 * step(GO - 0.3, GO + 1.2, t); fly.heat = 0;
    // the car comes out of its own drawing, then its lamps wake; he walks by
    const g = step(0.12, 0.95, s0), lit = t > GO + 0.1 && !(t > GO + 0.18 && t < GO + 0.27) ? 1 : 0; walk.at(t, c.dt, (t - GO) * PACE, t >= END); const sec = walk.ok && ride.col && walk.now() < 90 ? walk.now() : t >= END ? 99 : Math.max(0, (t - GO) * PACE), man = along(ride.d.walk.map(p => [p[0], [p[1], p[2]]]), M.clamp(sec, 0, 7.2))[0];
    ride.live(c.life); ride.show = t > LAND - 0.2 ? 1 - step(0.42, 0.72, g) : 0; ride.glass = there * (1 - g); ride.cut = [Math.max(g, 1 - there), 0.05, 1]; ride.on = g < 0.995; const past = Math.abs(man[0] - ride.d.lamp[0][0]); ride.lamps = lit * step(0.075, 0.13, past) /* not while he walks past them */ * (0.95 + 1.3 * Math.exp(-Math.max(0, t - GO - 0.27) * 2.2)); ride.wet = 0; ride.wind = 0; ride.sink = 0; ride.base = 1.0; ride.tint = 0; ride.wrap = 0; ride.amb = [0.016, 0.019, 0.027]; ride.rim = [0, 0, 0]; ride.mirror = ride.glass > 0.01;
    gold.on = s0 > 0.05 && s0 < 1.5; gold.power = step(0.05, 0.25, s0); gold.width = 0.0062; gold.from = step(0.55, 1.45, s0) * 0.9999; gold.to = 1;
    // the city: asleep while the pen writes, awake when the car has landed; the side he comes from stays dark until he is out of it
    { const wake = step(LAND - 0.1, GO + 1.7, t), out = t >= END ? 1 : step(OUT[0], OUT[1], sec); plaza.lit = wake; plaza.night = mix(0.60, 1.0, step(HIT + 0.5, GO + 1.2, t)) * mix(0.75, 1, step(0, 0.8, t)); plaza.side = step(LAND - 0.9, LAND + 0.3, t) * (1 - out) * 0.985; const e = ride.point(0.985, 0.5, 5.85), v = E.VP && E.screen(e); plaza.edge = v && v[2] > 0 ? v[0] : 0.85; F.mood = [wake, 1, 0, 0.45];
      plaza.spotB[2] = 0.95 * there * (1 - step(0.3, 0.9, g)); const f = ride.point(man[0], 0.955, 5.85); plaza.man = [f[0], f[2], 0.42, (sec > 0.5 ? step(0.5, 1.1, sec) : 0) * (1 - step(0.3, 0.9, g))]; const k = lit * (1 - g) * (0.55 + 0.9 * Math.exp(-Math.max(0, t - GO - 0.27) * 2.0)) * step(0.075, 0.13, past); plaza.lamp = [head[0] + 0.35, head[2] + 1.5, k]; plaza.halos[0].k = k * 0.62; }
    // the answer: where the question stood, his name lights up over the avenue as he comes to the car
    { const on = t - NAME, k = on < 0 ? 0 : t >= END ? 1 : on < 0.10 ? 0.7 : on < 0.20 ? 0.12 : on < 0.30 ? 0.8 : on < 0.38 ? 0.3 : step(0.38, 0.9, on) * 0.7 + 0.3; hung = k > 0.01 ? name([0, 9.2, ASK.z], 8.4, { a: k, mirror: 1, halo: 0.75 }) : []; V.time = F.time; }
    F.lights = []; if (t < HIT) F.lights.push({ p: add(tip, [0, 0, 0.7]), c: [1, 0.62, 0.24], k: 3 * (dr > 0 && dr < 1 ? 1 : 0.3), s: 0.4 }, { p: [0, 9, -32.5], c: [1, 0.13, 0.10], k: 15 * ban.stage[3], s: 2, w: 11 }, { p: [5, 13, -26], c: [0.60, 0.74, 1], k: 160, s: 2 }, { p: [-5, 5, -26], c: [1, 0.72, 0.42], k: 60, s: 2 });
    F.exposure = mix(1.35, 1, step(HIT, LAND, t)); F.fog = [0, 0, 0, 0.0004]; F.sky = [0.036, 0.052, 0.098, 45]; F.fx = { glow: 0.085, corners: 0.60, flash: 0, grain: 0.020 }; F.tone = [0, 0, 0, 0]; F.room = false;
    if (t > GO && s0 < 1) { const d = ride.d, z = 5.85, p = ride.point(man[0], man[1], z), s = E.VP && E.screen(p); if (s && s[2] > 0) { const r = d.face[3] * d.h / d.f * z / s[2]; storm.face = [s[0] * 2 - 1, s[1] * 2 - 1, r / F.tx * 1.7, r / F.ty * 1.7]; } }
  };
  P.leave = () => { W.F.tone = null; };
  /* out of the car, over the wet road, down the avenue under his name */
  const DOWN = [[0, [0.55, 0.62, -4.0]], [0.10, [1.25, 0.22, -4.9]], [0.24, [1.75, 0.10, -8]], [0.42, [0.55, 0.10, -15]], [0.60, [-1.3, 0.10, -28]], [0.78, [-0.5, 0.25, -55]], [1, [0, 1.3, -150]]];
  P.go = { at: 0.34, to: s => step(0.34, 1.30, s), way: u => along(DOWN, u)[0] };
  const sign = { on: true, draw: (pass, F) => { if (pass === 'back' && hung.length) V.panes(F, hung, 0.55); } };
  P.sets = () => [plaza, ban, city, storm.sky, sign, gold, art, marks, fly, ride, storm]; return P;
}
Core.Opening = Opening; Opening.END = END; Core.PLACES.push({ id: 'creative-design', name: 'The opening', set: 'plaza', len: 2.2, land: 0, tag: [[0, 0.95]], create: Opening });
})();
