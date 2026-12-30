/* First place: a drawing over the road is struck by lightning and becomes a man on a motorbike. */
(function () {
'use strict';
const { M, Kit } = Core, { mix, sat, step, along, unit, sub, add, cross, len } = M;
/* seconds of the opening */
const DRAW = [0.7, 4.35], HIT = 4.75, SLOW = [7.0, 8.1], END = 9.6;
const ease = t => { t = sat(t); return 1 - Math.pow(1 - t, 3); };
/* how much time has passed for falling and flying things: normal, then almost none */
const slowed = t => { const [a, b] = SLOW, q = 0.012; if (t < a) return t; const x = Math.min(1, (t - a) / (b - a)), w = b - a; return a + w * (x - (1 - q) * (x * x * x - x * x * x * x / 2)) + Math.max(0, t - b) * q; };

/* the street is used by the first two places */
Core.Street = (E, W) => W.street || (W.street = (() => { const city = Core.City(E), circus = Core.Circus(E, city); return { city, circus, wait: null, build: pause => W.street.wait || (W.street.wait = (async () => { city.prepare(); await pause(); await circus.build(pause); })()) }; })());

function Piccadilly(E, W) {
  const { city, circus } = Core.Street(E, W), { storm, blast } = W, P = {}; let ban, art, marks, pen, track, sparks, strike, far, ride, head, gold, split, others;
  P.build = async pause => {
    await W.street.build(pause); await blast.load(); await pause(); ban = Core.Banner(E, city); ban.prepare(); await pause(); ride = W.rider('p8'); await ride.load(); ride.place([0, 1.571, 0], 0, 0.07);
    const S = Core.strokes(LINES.p8), d = PHOTOS.p8, hh = 8.7, ww = hh * d.w / d.h, o = ban.o, u0 = 0.5 - ww / 2 / o.w, on = (p, dp) => [...ban.at(u0 + p[0] * ww / o.w, 0.035 + (1 - p[1]) * hh / o.h, dp + (1 - p[2]) * 0.7), p[3] > 0.8 ? 1 : 0.55];
    art = Core.Line(E, S.map(s => s.map(p => on(p, 0.35))), { width: 0.024, ink: [1.75, 0.95, 0.30] });
    const nodes = []; let run = 0; S.forEach(s => { if (s[0][3] < 0.8) return; s.forEach((p, i) => { if (++run % 5 || nodes.length > 46) return; const c = on(p, 0.42), q = 0.095; nodes.push([[c[0] - q, c[1] - q, c[2], 1], [c[0] + q, c[1] - q, c[2], 1], [c[0] + q, c[1] + q, c[2], 1], [c[0] - q, c[1] + q, c[2], 1], [c[0] - q, c[1] - q, c[2], 1]]); if (nodes.length % 5 === 2) { const n = s[Math.min(s.length - 1, i + 1)], e = on(n, 0.42), a = unit(sub(e, c)); nodes.push([[...add(c, a, -1.5), 0.5], [...add(c, a, 1.5), 0.5]]); } }); });
    marks = Core.Line(E, nodes, { width: 0.012, ink: [0.95, 0.88, 0.76] }); pen = await city.add('pen', [[0, 0, 0, 0, 1, 1]], { fine: 0, wet: 0, mirror: true });
    // the way of the bike: out of the fire, one long swing, and it stands
    const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = [1.2, -33], b = [4.6, -20], c = [3.3, -7.2], e = [-0.40, -2.93], k = 1 - t; pts.push([k * k * k * a[0] + 3 * k * k * t * b[0] + 3 * k * t * t * c[0] + t * t * t * e[0], k * k * k * a[1] + 3 * k * k * t * b[1] + 3 * k * t * t * c[1] + t * t * t * e[1]]); }
    { const a = Math.atan2(-1.025, 0.901); city.spot = [-0.01, -3.37, 0.86, 0.30]; city.spotB = [Math.cos(a), Math.sin(a), 0, 1]; }
    track = blast.track(pts, 80); sparks = [blast.burst([0, 9.2, -33], [18, 5, 1.5, 1], 30, 620, 2), blast.burst([0.4, 0.1, -3.7], [0.3, 0.1, 0.3, 0.7], 5.5, 90, 5)]; for (const s of sparks) s.t = -1; const L = d.lamp[0]; head = ride.point(L[0], L[1], mix(d.near, d.far, 0.02) + 0.05);
    await pause();
    // his own drawing in the air where he sits, and from there the way down the street
    { const own = S.map(s => s.map(p => [...ride.point(p[0], p[1], mix(d.near, d.far, p[2]) - 0.01), p[3] > 0.8 ? 1 : 0.6])), way = Core.WAY.map(p => [...p, 2.2]), all = [...own, way], L1 = own.reduce((a, s) => a + s.reduce((b, p, i) => b + (i ? len(sub(p, s[i - 1])) : 0), 0), 0), L2 = way.reduce((b, p, i) => b + (i ? len(sub(p, way[i - 1])) : 0), 0); split = L1 / (L1 + L2); gold = W.gold = Core.Line(E, all, { width: 0.0050, ink: [2.6, 1.42, 0.46] }); gold.split = split; }
    others = [[41, [-240, 330, -760], [-170, 20, -760], 1.5], [58, [150, 300, -520], [215, 10, -560], 1.2], [77, [-30, 340, -900], [40, 20, -880], 1.6]].map(b => storm.bolt(...b));
    strike = storm.bolt(12, [26, 190, -150], [0, 10, -34], 0.15); far = storm.bolt(31, [-60, 260, -420], [-36, 8, -400], 0.7); return P;
  };
  const CAM = [[0, [-4.6, 2.6, -11.5], [1.2, 8.3, -34], 0.80], [2.4, [-1.6, 4.6, -13.6], [0.5, 8.6, -34], 0.80], [4.5, [0.6, 4.2, -10.5], [0, 8.6, -34], 0.84], [5.5, [0.7, 2.5, -2.2], [0, 6.6, -34], 0.92], [6.9, [0.15, 1.15, 3.3], [0, 2.15, -12], 0.84], [8.3, [0, 1.22, 2.7], [0, 0.85, -8], 0.60], [END, [0, 1.30, 2.1], [0, 0.36, -6], 0.46]];
  /* everything as it stands t seconds after the start; more: how far time has been let go again by scrolling (0..1) */

  P.pose = (F, c) => {
    const q = c.q, t = c.t, more = step(0.02, 0.55, q), run = step(0.01, 0.14, q), amb = W.film.amb += c.dt * run, w = slowed(t) + more * 4.2, b = w - HIT; let eye, at, tx; if (q > 0 && t >= END) { const k = Core.streetcam(c.s); eye = k.eye; F.fwd = k.dir; tx = k.tx; } else { [eye, at, tx] = along(CAM, Math.min(t, END)); F.fwd = unit(sub(at, eye)); } F.eye = eye; W.film.fit(tx, t < 5 ? mix(0.80, 0.42, step(4.6, 6.6, t)) : 0.42); F.shift = [0, 0]; if (t > 8.3 && q < 0.4) { const k = step(8.3, 9.6, t) * (1 - step(0.05, 0.35, q)); W.film.around([0, 1.0, -3.3], (-c.look[0] * 0.11 + Math.sin(c.life * 0.21) * 0.022) * k, (c.look[1] * 0.035 + Math.sin(c.life * 0.17 + 1) * 0.008) * k); }
    { const k = t > HIT + 0.05 && t < HIT + 1.3 ? Math.exp(-(t - HIT) * 3.4) * 0.09 : 0; if (k) F.eye = [eye[0] + Math.sin(t * 61) * k, eye[1] + Math.sin(t * 47 + 1) * k, eye[2] + k]; }
    F.time = w + amb; storm.time = w + amb + 20; storm.speed = M.clamp((slowed(t + 0.02) - slowed(t)) / 0.02 + run, 0, 1); if (storm.speed < 0.1) storm.speed = 0; storm.rain = 1; F.keep = 0.90;
    // the drawing
    const dr = sat((t - DRAW[0]) / (DRAW[1] - DRAW[0])), s = dr < 1 ? 0.03 * step(0, 0.05, dr) + 0.97 * (dr * 0.72 + 0.28 * step(0, 1, dr)) : 1; ban.gone = b > 7; art.on = marks.on = b < 0.7; art.to = s; art.power = b < 0 ? 1 : Math.max(0, 1 - b * 2.2); art.heat = b < -0.01 ? step(HIT - 0.12, HIT, t) * 0.4 : 1; art.width = b < 0 ? 0.024 : 0.024 + b * 0.12; marks.to = sat(s * 1.06 - 0.03); marks.power = art.power * 0.8;
    ban.stage = [step(0.5, 1.4, t), step(2.6, 3.4, t), step(1.6, 3.0, t), 0.25 + 0.75 * step(0.15, 0.9, t) + (b > 0 ? 1.2 * Math.exp(-b * 6) : 0)]; ban.cards = sat((t - 1.5) / 1.9); const tip = art.head(s); ban.burst = [0.5 + (tip[0] - ban.o.x) / ban.o.w, (tip[1] - ban.o.y) / ban.o.h, b];
    { const p = ease((t - 0.1) / 0.7), away = step(DRAW[1] - 0.05, HIT - 0.02, t), lift = [tip[0] + away * 0.5, tip[1] + 0.02 + away * 0.55, tip[2] + 0.05 + away * 0.5], y = unit([0.52 + 0.10 * Math.sin(t * 2.3), 0.80, 0.34 + 0.08 * Math.sin(t * 1.7)]), z = unit(sub([0.1, 0.2, 1], y.map(v => v * M.dot([0.1, 0.2, 1], y)))), x = cross(y, z), k = 1.75 * p; pen.on = b < 0.02 && p > 0.01; pen.base = new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, lift[0], lift[1], lift[2], 1]); strike.tip = lift; }
    // lightning: one far away that shows the city, one that finds the pen
    const p1 = storm.pulse(t - 0.25), p2 = storm.pulse(t - HIT + 0.07); far.reach = sat((t - 0.25) / 0.07); far.glow = p1 * 1.2; strike.reach = sat((t - HIT + 0.07) / 0.07); strike.glow = p2 * 1.6; const calm = E.quiet ? 0.12 : 1; F.bolt = p2 > p1 ? [...unit([0.12, 0.55, -0.75]), p2 * 0.95 * calm] : [...unit([-0.25, 0.42, -0.85]), p1 * 0.95 * calm]; if (t >= END) W.film.weather(others, c, 0.9);
    // fire
    blast.puffs.length = 0; blast.front.length = 0; const thin = 1 - 0.60 * step(8.2, 11.5, t); const fr = x => x <= 0 ? -1 : 17 * (1 - Math.exp(-3.4 * x)) + 6.1 * x, puff = (x, y, z, size, t0, turn, k, amb, l) => { const f = fr(b - t0); if (f < 0 || f > 54) return; (l || blast.puffs).push([x + (b - t0) * 0.2, y + (b - t0) * 0.55, z + (b - t0) * 0.6, size * (0.75 + 0.25 * ease((b - t0) * 2)), f, turn, k * step(54, 46, f) * thin, amb === undefined ? 1 : amb]); };
    if (b > 0 && b < 9) { puff(0.2, 9.2, -31.5, 13, 0, 0.1, 1); puff(-7.2, 8.4, -32, 9.5, 0.10, 0.9, -1); puff(7.4, 8.8, -31.5, 9.8, 0.14, -0.6, 1); puff(-3.4, 10.8, -30.5, 8, 0.30, 2.2, 1); puff(3.8, 7.0, -29.5, 7.6, 0.42, -1.9, -1); puff(-10.5, 6.6, -31, 6.4, 0.62, 1.4, 1); puff(10.6, 10.4, -31, 6.6, 0.72, 2.7, -1); puff(-1.5, 5.2, -28.5, 6.8, 1.0, 0.5, 1); puff(5.6, 11.6, -31, 6.0, 1.25, -2.4, 1); puff(-6.4, 12.0, -31, 6.2, 1.5, 1.9, -1); }
    sparks[0].t = b; sparks[0].stretch = Math.max(0.08, storm.speed);
    // the bike comes: burning line on the road, light through the smoke
    const go = sat((t - 5.55) / 1.62), path = 1 - Math.pow(1 - go, 2.1), hp = track.at(path * 0.985 + 0.015), stop = t - 7.17; track.to = go > 0 ? path : 0; track.heat = go > 0 ? Math.exp(-Math.max(0, w - 7.1) * 0.35) : 0; track.flames = track.heat; track.speed = 1; const arr = step(0.93, 1, path); const lp = [mix(hp[0], head[0], arr), mix(0.86, head[1], arr), mix(hp[1], head[2], arr)]; P.headlight = go > 0 && stop < 0.35 ? [...lp, 1] : null;
    { const g = circus.ride, k = go > 0 ? step(0, 0.06, go) * (1 - step(0.05, 0.45, stop)) : 0; if (g) { const near = sat((len(sub(lp, F.eye)) - 3) / 16), s = mix(0.42, 1.5, near); g.d.set([lp[0], lp[1], lp[2], s, 9 * k, 8.6 * k, 7.6 * k, -34], 0); g.d.set([lp[0], lp[1], lp[2], s * 3.6, 0.55 * k, 0.52 * k, 0.46 * k, -5], 8); g.m.move(g.d); } }
    ride.show = step(6.85, 7.25, t); ride.live(c.life); { const g = step(0.05, 0.40, q); ride.cut = [g, 0.05, 1]; ride.on = g < 0.995; gold.on = q > 0.03; gold.power = step(0.03, 0.10, q); gold.width = mix(0.0050, 0.0062, step(0.3, 0.6, q)); gold.from = split * step(0.20, 0.52, q); gold.to = mix(split, 1, step(0.10, 0.92, q)); } ride.lamps = 1.0; ride.wet = 1; ride.wind = 0.25 + 1.1 * Math.exp(-Math.max(0, stop) * 1.2); ride.sink = stop > 0 ? 0.032 * Math.exp(-stop * 3.4) * Math.cos(stop * 11) : 0.03; ride.base = 0.82; ride.tint = 0.4; ride.wrap = 0.6; ride.amb = [0.060, 0.046, 0.034]; ride.mirror = ride.show > 0.5; { const k = b > 0 ? 0.55 + 1.6 * Math.exp(-b * 0.5) : 0; ride.rim = [2.6 * k, 1.05 * k, 0.30 * k]; } city.pool = [-0.15, -1.9, 3.3, 1]; sparks[1].t = w - 7.0; sparks[1].stretch = Math.max(0.08, storm.speed);
    if (go > 0) {
      const sm = (t0, x, z, size, turn, k, l) => { const a = w - t0; if (a <= 0 || a > 7) return; (l || blast.puffs).push([x + a * 0.10 * Math.sign(x || 1), 0.55 + a * 0.30, z, size * (0.45 + 0.55 * ease(a * 1.1)), 37.5 + a * 2.6, turn, k * step(0, 0.16, a) * Math.exp(-a * 0.62) * (l ? 0.85 : 1), l ? 1.3 : 1.5]); };
      for (let i = 0; i < 9; i++) { const s0 = 0.30 + i * 0.075, tt = 5.55 + 1.62 * (1 - Math.pow(1 - s0, 1 / 2.1)), q2 = track.at(s0); sm(tt, q2[0] + 0.3, q2[1], 1.7 + (i % 3) * 0.5, i * 1.7, i % 2 ? 0.55 : -0.55); }
      const v = 1 - step(7.30, 8.3, t) * 0.999; for (let i = 0; i < 6; i++) sm(6.62 + i * 0.07, [-0.9, 0.7, 0.0, 1.3, -1.4, 0.3][i], [-2.5, -2.4, -2.2, -3.0, -3.2, -2.6][i], [1.5, 1.6, 1.7, 1.5, 1.4, 1.3][i], i * 1.3, (i % 2 ? -1.5 : 1.5) * v, blast.front);
    }
    // light: the fire, the panel, the headlight; the golden wave wakes the street
    const blaze = b > 0 ? 330 * Math.exp(-b * 1.9) + 95 * Math.exp(-b * 0.10) * (1 + 0.10 * Math.sin(w * 23) * Math.sin(w * 17)) * sat(b * 20) : 0; F.lights = b > 0 ? [{ p: [0, 9.5, -28], c: [1, 0.44, 0.13], k: blaze, s: 5, w: 9 }] : [{ p: [0, 9, -32.5], c: [1, 0.13, 0.10], k: 15 * ban.stage[3], s: 2, w: 11 }];
    F.lights.push(P.headlight ? { p: add(lp, [0, 0, 0.5]), c: [1, 0.95, 0.86], k: 5 * step(0, 0.1, go), s: 0.5 } : { p: [head[0] - 0.15, head[1] - 0.10, head[2] + 0.62], c: [1, 0.95, 0.86], k: ride.show > 0.5 ? 1.25 : 0, s: 0.42 }); if (b <= 0 && pen.on) F.lights.push({ p: add(tip, [0, 0, 0.7]), c: [1, 0.62, 0.24], k: 3 * (dr > 0 && dr < 1 ? 1 : 0.3), s: 0.4 }); if (ride.show > 0.01) F.lights.push({ p: [-4.2, 2.4, -5.4], c: [1, 0.60, 0.28], k: 7, s: 1 }, { p: [4.4, 2.6, -5.8], c: [1, 0.56, 0.24], k: 8, s: 1 });
    F.wave = [0, 6, -34, b > 0 ? 6 + b * 62 : 0]; F.mood = [1, 1, 0, 0.45 + (b > 0 ? 1.7 * Math.exp(-b * 0.9) : 0)]; F.exposure = mix(1.35, 1, step(HIT, HIT + 0.3, t)) * (b > 0 ? 1 - 0.30 * Math.exp(-b * 2.2) : 1); F.fog = [0.012, 0.0145, 0.0225, 0.0044]; F.sky = [0.036, 0.052, 0.098, 45]; F.fx = { glow: 0.080, corners: 0.60, flash: 0, grain: 0.022 }; city.spot[3] = 0.30; city.spotB[2] = 0.9 * ride.show * (1 - step(0.10, 0.30, q)); if (ride.show > 0.3 && q < 0.4) { const d = ride.d, z = mix(d.near, d.far, 0.5), p = ride.point(d.face[0], d.face[1], z), s = E.VP && E.screen(p); if (s && s[2] > 0) { const r = d.face[3] * d.h / d.f * z / s[2]; storm.face = [s[0] * 2 - 1, s[1] * 2 - 1, r / F.tx * 1.5, r / F.ty * 1.5]; } }
  };
  P.sets = () => [circus.props, ban, city, storm.sky, gold, blast, art, marks, circus.air, ride, storm]; return P;
}
/* the golden line's way down the street, from the bike to where the letters wait */
Core.WAY = (() => { const K = [[0.44, 0.5, -3.9], [0.9, 0.30, -6], [1.6, 0.42, -11], [0.7, 0.9, -18], [-1.5, 1.5, -26], [-1.2, 1.1, -35], [1.3, 1.6, -44], [1.6, 2.4, -53], [-0.2, 2.0, -60], [-0.95, 1.5, -66], [-0.72, 0.75, -69.9]], out = []; for (let i = 0; i <= 160; i++) out.push(along(K.map((p, j) => [j / (K.length - 1), p]), i / 160)[0]); return out; })();
Core.Piccadilly = Piccadilly; Piccadilly.END = END; Piccadilly.AFTER = slowed(END) + 4.2; Core.PLACES.push({ id: 'creative-design', name: 'Piccadilly Circus', set: 'street', len: 2.6, land: 0, tag: [[0, 1.15]], create: Piccadilly });
})();
