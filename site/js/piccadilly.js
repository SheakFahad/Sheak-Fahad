/* First place: a golden pen asks a question over the road; its line lets go, becomes a car in the dark, and he walks up to it. */
(function () {
'use strict';
const { M, Kit } = Core, { mix, sat, step, along, unit, sub, add, cross, len } = M;
/* seconds of the opening */
const DRAW = [0.7, 4.35], HIT = 4.95, LAND = 6.9, GO = 7.7, PACE = 1.2, SLOW = [11.6, 12.8], END = 13.1;
const ease = t => { t = sat(t); return 1 - Math.pow(1 - t, 3); };
/* how much time has passed for falling and flying things: normal, then almost none */
const slowed = t => { const [a, b] = SLOW, q = 0.012; if (t < a) return t; const x = Math.min(1, (t - a) / (b - a)), w = b - a; return a + w * (x - (1 - q) * (x * x * x - x * x * x * x / 2)) + Math.max(0, t - b) * q; };

/* the walk: one film, colours above, outline below. Every picture of it is put together into the photo the rider shows */
Core.Walk = (E, ride) => {
  const gl = E.gl, d = ride.d, still = ride.col, v = document.createElement('video'), K = { v, ok: false }; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline']) v.setAttribute(a, ''); let src = null, to = null, seen = -1, past = 0, end1 = 0; // past: seconds since the opening is over, end1: how far the last picture has come over the film
  E.program('walk', Core.FULL, Core.HEAD + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uPhotoB; uniform float uEnd; void main(){ vec2 e = 0.75 / vec2(textureSize(uTex, 0)); float a = texture(uTex, vec2(vP.x, clamp(2.0 / 3.0 + vP.y / 3.0, 2.0 / 3.0 + e.y, 1.0 - e.y))).r; a = clamp((a - 0.03) / 0.94, 0.0, 1.0); o = vec4(texture(uTex, vec2(vP.x, clamp(vP.y * 2.0 / 3.0, e.y, 2.0 / 3.0 - e.y))).rgb * a, a); if (uEnd > 0.0) o = mix(o, texture(uPhotoB, vP), uEnd); }`);
  K.load = () => new Promise(done => { const end = () => { clearTimeout(late); done(); }, late = setTimeout(end, 9000); v.onloadeddata = () => { K.ok = true; end(); }; v.onerror = end; v.src = d.film; v.load(); });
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

/* the street is used by the first two places */
Core.Street = (E, W) => W.street || (W.street = (() => { const city = Core.City(E), circus = Core.Circus(E, city); return { city, circus, wait: null, build: pause => W.street.wait || (W.street.wait = (async () => { city.prepare(); await pause(); await circus.build(pause); })()) }; })());

function Piccadilly(E, W) {
  const { city, circus } = Core.Street(E, W), { storm } = W, P = {}; let ban, art, marks, pen, fly, from, home, walk, far, ride, head, gold, split, others;
  P.build = async pause => {
    await W.street.build(pause); ban = Core.Banner(E, city); ban.prepare(); await pause(); ride = W.rider('car'); await ride.load(); ride.place([0, 1.2, 1.95], 0, 0.0483); walk = Core.Walk(E, ride); await walk.load();
    const S = LINES.car, d = PHOTOS.car, o = ban.o, hh = 4.6, ww = hh * LINES.askWide, u0 = 0.507 - ww / 2 / o.w, on = (p, dp) => [...ban.at(u0 + p[0] * ww / o.w, 0.22 + (1 - p[1]) * hh / o.h, dp), 1], ask = LINES.ask.map(s => s.map(p => on(p, 0.35)));
    art = Core.Line(E, ask, { width: 0.034, ink: [1.75, 0.95, 0.30] });
    const nodes = []; let run = 0; LINES.ask.forEach(s => { s.forEach((p, i) => { if (++run % 13 || nodes.length > 40) return; const c = on(p, 0.42), q = 0.095; nodes.push([[c[0] - q, c[1] - q, c[2], 1], [c[0] + q, c[1] - q, c[2], 1], [c[0] + q, c[1] + q, c[2], 1], [c[0] - q, c[1] + q, c[2], 1], [c[0] - q, c[1] - q, c[2], 1]]); if (nodes.length % 7 === 2) { const n = s[Math.min(s.length - 1, i + 1)], e = on(n, 0.42), a = unit(sub(e, c)); nodes.push([[...add(c, a, -1.5), 0.5], [...add(c, a, 1.5), 0.5]]); } }); });
    marks = Core.Line(E, nodes, { width: 0.012, ink: [0.95, 0.88, 0.76] }); pen = await city.add('pen', [[0, 0, 0, 0, 1, 1]], { fine: 0, wet: 0, mirror: true });
    // what stands on the road: the shade under the car
    { const a = Math.atan2(0.73, 0.68); city.spot = [-0.2, -6.0, 2.25, 0.95]; city.spotB = [Math.cos(a), Math.sin(a), 0, 1]; } { const L = d.lamp[0]; head = ride.point(L[0], L[1], 5.9); }
    // every point of the car has its own point in the writing: from there it flies to where the car stands
    home = S.map(s => s.map(p => [...ride.point(p[0], p[1], mix(d.near, d.far, p[2]) - 0.01), p[3]])); { let n = 0, k = 0; for (const s of S) n += s.length; from = S.map(s => s.map(() => { const q = k++ / (n - 1), a = art.head(q); return [a[0], a[1], a[2], q]; })); } fly = Core.Line(E, from.map(s => s.map(p => [p[0], p[1], p[2], 1])), { width: 0.03, ink: [2.6, 1.42, 0.46] }); fly.on = false; fly.now = -1;
    await pause();
    // his own drawing in the air where he sits, and from there the way down the street
    { const own = home, way = Core.WAY.map(p => [...p, 2.2]), all = [...own, way], L1 = own.reduce((a, s) => a + s.reduce((b, p, i) => b + (i ? len(sub(p, s[i - 1])) : 0), 0), 0), L2 = way.reduce((b, p, i) => b + (i ? len(sub(p, way[i - 1])) : 0), 0); split = L1 / (L1 + L2); gold = W.gold = Core.Line(E, all, { width: 0.0050, ink: [2.6, 1.42, 0.46] }); gold.split = split; }
    others = [[41, [-240, 330, -760], [-170, 20, -760], 1.5], [58, [150, 300, -520], [215, 10, -560], 1.2], [77, [-30, 340, -900], [40, 20, -880], 1.6]].map(b => storm.bolt(...b));
    far = storm.bolt(31, [-60, 260, -420], [-36, 8, -400], 0.7); return P;
  };
  const CAM = [[0, [-4.6, 2.6, -11.5], [1.2, 8.3, -34], 0.80], [2.4, [-1.6, 4.6, -13.6], [0.5, 8.6, -34], 0.80], [4.7, [0.6, 4.2, -10.5], [0, 8.6, -34], 0.84], [6.0, [0.5, 2.3, -0.4], [0, 5.0, -34], 0.86], [LAND, [0.1, 1.25, 3.2], [0, 1.6, -12], 0.70], [8.6, [-0.35, 1.18, 3.0], [0, 1.1, -8], 0.64], [END, [0, 1.30, 2.1], [0, 1.02, -6], 0.58]];
  /* everything as it stands t seconds after the start; more: how far time has been let go again by scrolling (0..1) */

  P.pose = (F, c) => {
    const q = c.q, t = c.t, more = step(0.02, 0.55, q), run = step(0.01, 0.14, q), amb = W.film.amb += c.dt * run, w = slowed(t) + more * 4.2; let eye, at, tx; if (q > 0 && t >= END) { const k = Core.streetcam(c.s); eye = k.eye; F.fwd = k.dir; tx = k.tx; } else { [eye, at, tx] = along(CAM, Math.min(t, END)); F.fwd = unit(sub(at, eye)); } F.eye = eye; W.film.fit(tx, t < 5 ? mix(0.80, 0.42, step(4.6, 6.6, t)) : 0.42); F.shift = [0, 0]; { const wide = E.w / E.h, k = step(LAND - 0.4, GO + 1.2, t) * (1 - step(0.05, 0.45, q)); F.shift = [(wide < 1.2 ? 0.10 * step(1.2, 0.6, wide) : -0.05) * k, 0]; } if (t > 8.3 && q < 0.4) { const k = step(8.3, 9.6, t) * (1 - step(0.05, 0.35, q)); W.film.around([0, 0.8, -4.75], (-c.look[0] * 0.11 + Math.sin(c.life * 0.21) * 0.022) * k, (c.look[1] * 0.035 + Math.sin(c.life * 0.17 + 1) * 0.008) * k); }
    F.time = w + amb; storm.time = w + amb + 20; storm.speed = M.clamp((slowed(t + 0.02) - slowed(t)) / 0.02 + run, 0, 1); if (storm.speed < 0.1) storm.speed = 0; storm.rain = 1; F.keep = 0.90;
    // the drawing
    const dr = sat((t - DRAW[0]) / (DRAW[1] - DRAW[0])), s = dr < 1 ? 0.03 * step(0, 0.05, dr) + 0.97 * (dr * 0.72 + 0.28 * step(0, 1, dr)) : 1; const dim = 1 - 0.75 * step(HIT + 0.1, HIT + 1.5, t); ban.roll = step(HIT + 0.35, HIT + 1.6, t); ban.gone = ban.roll >= 1; art.on = marks.on = t < HIT; art.to = s; art.power = 1; art.heat = step(HIT - 0.22, HIT, t) * 0.35; art.width = 0.034; marks.to = sat(s * 1.06 - 0.03); marks.power = 0.7 * (1 - step(HIT - 0.4, HIT, t));
    ban.stage = [step(0.5, 1.4, t), step(2.6, 3.4, t), step(1.6, 3.0, t), (0.25 + 0.75 * step(0.15, 0.9, t)) * dim]; ban.cards = sat((t - 1.5) / 1.9); const tip = art.head(s); ban.burst = [0.5 + (tip[0] - ban.o.x) / ban.o.w, (tip[1] - ban.o.y) / ban.o.h, -1];
    { const p = ease((t - 0.1) / 0.7), away = step(DRAW[1] + 0.05, HIT + 0.1, t) * (1 + 3 * step(HIT, HIT + 0.9, t)), lift = [tip[0] + away * 0.5, tip[1] + 0.02 + away * 0.55, tip[2] + 0.05 + away * 0.5], y = unit([0.52 + 0.10 * Math.sin(t * 2.3), 0.80, 0.34 + 0.08 * Math.sin(t * 1.7)]), z = unit(sub([0.1, 0.2, 1], y.map(v => v * M.dot([0.1, 0.2, 1], y)))), x = cross(y, z), k = 1.75 * p * (1 - step(HIT + 0.2, HIT + 0.9, t)); pen.on = t < HIT + 0.9 && p > 0.01; pen.base = new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, lift[0], lift[1], lift[2], 1]); }
    // lightning: far away, it shows the city once
    { const p1 = storm.pulse(t - 0.25), calm = E.quiet ? 0.12 : 1; far.reach = sat((t - 0.25) / 0.07); far.glow = p1 * 1.2; F.bolt = [...unit([-0.25, 0.42, -0.85]), p1 * 0.95 * calm]; if (t >= END) W.film.weather(others, c, 0.9); }
    // the writing lets go and flies down to the road as the drawing of a car
    const u = sat((t - HIT) / (LAND - HIT)), there = step(LAND - 0.15, GO + 0.25, t); fly.on = t >= HIT && t < GO + 1.3;
    if (fly.on && Math.abs(fly.now - u) > 1e-5) { fly.now = u; fly.reshape(home.map((s, i) => s.map((h, j) => { const a = from[i][j], f = a[3], k = sat(u * 1.55 - 0.55 * f), e = k * k * k * (k * (k * 6 - 15) + 10), w = Math.sin(Math.PI * e); return [mix(a[0], h[0], e) + w * Math.sin(f * 9 + 1) * 1.5, mix(a[1], h[1], e) - w * (1.1 + 0.9 * Math.cos(f * 7)), mix(a[2], h[2], e) + w * Math.sin(f * 5) * 1.6, mix(1, h[3], e)]; }))); }
    fly.width = mix(0.034, 0.0078, step(0.1, 0.95, u)); fly.power = 1 - 0.96 * step(GO - 0.3, GO + 1.2, t); fly.heat = 0;
    // the car comes out of the dark inside its own drawing, then the lamps wake
    { const g = step(0.05, 0.40, q), lit = t > GO + 0.1 && !(t > GO + 0.18 && t < GO + 0.27) ? 1 : 0; walk.at(t, c.dt, (t - GO) * PACE, t >= END); ride.live(c.life); ride.show = t > LAND - 0.2 ? 1 - step(0.42, 0.72, g) : 0; ride.glass = there * (1 - g); ride.cut = [Math.max(g, 1 - there), 0.05, 1]; ride.on = g < 0.995; ride.lamps = lit * (0.95 + 1.3 * Math.exp(-Math.max(0, t - GO - 0.27) * 2.2)); ride.wet = 0; ride.wind = 0; ride.sink = 0; ride.base = 0.96; ride.tint = 0.07; ride.wrap = 0.35; ride.amb = [0.016, 0.018, 0.024]; ride.rim = [0, 0, 0]; ride.mirror = ride.glass > 0.01;
      gold.on = q > 0.03; gold.power = step(0.03, 0.10, q); gold.width = mix(0.0062, 0.0062, step(0.3, 0.6, q)); gold.from = split * step(0.20, 0.52, q); gold.to = mix(split, 1, step(0.10, 0.92, q));
      P.headlight = null; const h = circus.ride, k = lit * (1 - g) * (0.10 + 0.8 * Math.exp(-Math.max(0, t - GO - 0.27) * 2.0)); if (h) { h.d.set([head[0], head[1], head[2], 0.42, 9 * k, 8.8 * k, 8.4 * k, -34], 0); h.d.set([head[0], head[1], head[2], 1.6, 0.55 * k, 0.54 * k, 0.52 * k, -5], 8); h.m.move(h.d); }
      city.pool = [-0.15, -4.2, 4.2, 1]; city.spot[3] = 0.95; city.spotB[2] = 0.95 * there * (1 - step(0.10, 0.30, q));
      // light: the red panel, then only the golden line, then two lamps that nobody sees
      const on2 = there * (1 - step(0.25, 0.55, q)), m = mix(0, 1, step(0, 0.9, u)), mid = [mix(0, -0.1, m), mix(8.5, 0.9, m), mix(-32, -5.4, m)]; F.lights = [{ p: [0, 9, -32.5], c: [1, 0.13, 0.10], k: 15 * ban.stage[3] * (1 - ban.roll), s: 2, w: 11 }]; if (t < HIT) F.lights.push({ p: add(tip, [0, 0, 0.7]), c: [1, 0.62, 0.24], k: 3 * (dr > 0 && dr < 1 ? 1 : 0.3), s: 0.4 }); else if (fly.power > 0.05) F.lights.push({ p: mid, c: [1, 0.62, 0.24], k: 6 * fly.power * step(0, 0.1, u), s: 1.2 });
      F.lights.push({ p: [-5.2, 4.2, -10.2], c: [1, 0.62, 0.30], k: 13 * on2, s: 1.2 }, { p: [5.4, 4.6, -9.8], c: [0.55, 0.70, 1], k: 11 * on2, s: 1.2 }, { p: [head[0] + 0.25, head[1] - 0.15, head[2] + 0.9], c: [1, 0.96, 0.88], k: 1.1 * lit * on2, s: 0.5 }); }
    // the street wakes a little when the car is there, with a faint blue light in the clouds; all of it when somebody goes on
    { const k = step(0.03, 0.55, q); const dawn = step(HIT + 0.6, GO + 1.6, t), far1 = step(LAND - 0.4, GO + 1.9, t); F.wave = [0, 0, -4, t >= END ? 1e4 : 320 * far1 * far1]; F.mood = [mix(mix(1, 0.27, step(HIT - 0.1, LAND - 0.4, t)), 1, k), 1, 0, 0.45]; if (dawn > 0 && F.bolt[3] < 0.2) F.bolt = [...unit([0.12, 0.40, -0.9]), Math.max(F.bolt[3], 0.085 * dawn * (1 - k))]; F.exposure = mix(1.35, 1, step(HIT, LAND, t)); } F.fog = [0.012, 0.0145, 0.0225, 0.0044]; { const k = 1 + 0.9 * step(HIT + 0.6, GO + 1.6, t) * (1 - step(0.03, 0.55, q)); F.sky = [0.036 * k, 0.052 * k, 0.098 * k, 45]; } F.fx = { glow: 0.080, corners: 0.60, flash: 0, grain: 0.022 }; if (t > END - 2 && q < 0.4) { const d = ride.d, z = 5.85, p = ride.point(d.face[0], d.face[1], z), s = E.VP && E.screen(p); if (s && s[2] > 0) { const r = d.face[3] * d.h / d.f * z / s[2]; storm.face = [s[0] * 2 - 1, s[1] * 2 - 1, r / F.tx * 1.5, r / F.ty * 1.5]; } }
  };
  P.sets = () => [circus.props, ban, city, storm.sky, gold, art, marks, fly, circus.air, ride, storm]; return P;
}
/* the golden line's way down the street, from the bike to where the letters wait */
Core.WAY = (() => { const K = [[0.44, 0.5, -3.9], [0.9, 0.30, -6], [1.6, 0.42, -11], [0.7, 0.9, -18], [-1.5, 1.5, -26], [-1.2, 1.1, -35], [1.3, 1.6, -44], [1.6, 2.4, -53], [-0.2, 2.0, -60], [-0.95, 1.5, -66], [-0.72, 0.75, -69.9]], out = []; for (let i = 0; i <= 160; i++) out.push(along(K.map((p, j) => [j / (K.length - 1), p]), i / 160)[0]); return out; })();
Core.Piccadilly = Piccadilly; Piccadilly.END = END; Piccadilly.AFTER = slowed(END) + 4.2; Core.PLACES.push({ id: 'creative-design', name: 'Piccadilly Circus', set: 'street', len: 2.6, land: 0, tag: [[0, 1.15]], create: Piccadilly });
})();
