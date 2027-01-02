/* The film: one camera from the first drop of rain to the first light of the day. Scrolling is its time. */
(function () {
'use strict';
const { M, HEAD, FRAME, FULL } = Core, { mix, sat, step, sub, add, cross, unit, len } = M;

/* ---- the cloud between two places ---- it closes, the camera flies on inside it, it opens somewhere else */
const VEIL_FS = HEAD + FRAME + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uNoise; uniform vec4 uVeil; // how closed, way flown, dawn, width / height
vec3 puffs(vec2 p, float z, float k){ float s = mix(1.9, 0.30, z); vec2 q = p * s * 0.42 + vec2(k * 0.37, k * 0.61); float a = textureLod(uNoise, q, 3.0).g, b = textureLod(uNoise, q * 2.7 + 0.13, 2.0).r, c = texture(uNoise, q * 6.1 + 0.4).b; return vec3(a * 0.62 + b * 0.32 + c * 0.06, a, c); }
void main(){ vec2 p = (vP - 0.5) * vec2(uVeil.w, 1.0); float n = 0.0, w = 0.0, top = 0.0; for (int i = 0; i < 4; i++) { float f = uVeil.y * 0.32 + float(i) * 0.25, z = fract(f), k = float(i) + floor(f) * 4.0, e = sin(3.14159 * z); e *= e; vec3 v = puffs(p, z, k); n += v.x * e; top += (v.x - textureLod(uNoise, p * mix(1.9, 0.30, z) * 0.42 + vec2(k * 0.37, k * 0.61) + vec2(0.006, -0.018), 3.0).g * 0.58 - 0.21) * e; w += e; }
  n /= w; top = top / w * 5.0; float c = uVeil.x, a = smoothstep(0.0, 0.62, c * 1.62 - (1.0 - n) * 0.92 - length(p) * 0.10 * (1.0 - c)); a = mix(a, 1.0, smoothstep(0.86, 1.0, c));
  vec3 night = mix(vec3(0.012, 0.017, 0.030), vec3(0.060, 0.076, 0.115), smoothstep(0.10, 0.98, n + top * 0.10)) + vec3(0.070, 0.040, 0.018) * smoothstep(0.35, -0.55, p.y) * n, dawn = mix(vec3(0.200, 0.120, 0.135), vec3(0.95, 0.52, 0.33), smoothstep(0.12, 0.95, n + top * 0.18 + p.y * 0.12)); vec3 col = mix(night, dawn, uVeil.z); col += vec3(0.50, 0.60, 0.95) * uBolt.w * (0.15 + 0.85 * smoothstep(0.35, 0.8, n)) * exp(-dot(p - vec2(0.25, 0.22), p - vec2(0.25, 0.22)) * 2.2);
  vec3 y = film(col * uFwd.w); y += (still(gl_FragCoord.xy) - 0.5) / 255.0; o = vec4(y * a, a); }`;

/* ---- the golden line ---- one line from the car to the last place, never cut: it runs out of the picture's lower edge to where the eye goes, through every cloud,
   and in each place it ends at something and brings it to light. A place may say where: it.come / it.go = { way(u): a point of the world, head, to, from, far } */
function Thread(E) {
  const N = 360, pts = [new Array(N)]; for (let i = 0; i < N; i++) pts[0][i] = [i & 1 ? 0.5 : 0, i * 0.01, -5, 1]; const L = Core.Line(E, pts, { width: 1, pass: 'front', mirror: false, even: true, ink: [1.25, 0.68, 0.21] }); L.tip = 0.05; const T = { on: false, line: L, to: 1, from: 0, power: 1 };
  /* how it lies before the camera: from below the picture in one calm bend to a point far away */
  const free = (u, t, F) => { const v = 1 - u, w = Math.pow(v, 1.15), x = (0.46 * Math.sin(u * 3.0 + 0.42 + 0.22 * Math.sin(t * 0.5)) * w + 0.10 * v) * Math.min(1, F.tx / F.ty / 0.9 + 0.35), y = mix(0.07, -1.12, Math.pow(v, 1.75)), z = 2.0 / (1 - 0.972 * u); return [x * z * F.tx, y * z * F.ty, z]; };
  /* way: where it lies in this place, k: how far it has settled there; near: from which part of it on */
  T.lay = (F, t, way, k, rest, near) => { const e = F.eye, d = F.fwd || unit(sub(F.at, e)), z = d.map(v => -v), r = unit(cross(F.up || [0, 1, 0], z)), y = cross(z, r), h = (F.shift || [0, 0]); for (let i = 0; i < N; i++) { const u = i / (N - 1), a = free(Math.min(1, u / rest), t, F); a[0] -= h[0] * a[2] * F.tx * 0.5; let p = [0, 1, 2].map(j => e[j] + r[j] * a[0] + y[j] * a[1] + d[j] * a[2]); if (way && k > 0) { const q = way(u), m = k * (near ? step(0, near, u) : 1); p = [0, 1, 2].map(j => mix(p[j], q[j], m)); } const D = Math.max(0.3, (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1] + (p[2] - e[2]) * d[2]); pts[0][i] = [p[0], p[1], p[2], D * F.ty * mix(0.0036, 0.0016, step(1.5, 14, D))]; } L.reshape(pts); };
  T.draw = F => { if (!T.on || T.power < 0.01 || T.to <= T.from) return; L.from = T.from; L.to = T.to; L.power = T.power; L.draw('front', F); };
  return T;
}

function Veil(E) {
  const gl = E.gl, V = { on: true, amount: 0, fly: 0, dawn: 0, thread: null }; E.program('veil', FULL, VEIL_FS);
  V.draw = (pass, F) => { if (pass === 'last') return V.thread.draw(F); if (pass === 'front' && V.amount > 0.003) { const u = E.use('veil'); gl.uniform4f(u.uVeil, V.amount, V.fly, V.dawn, E.w / E.h); E.full(); } };
  V.thread = Thread(E);
  return V;
}

/* ---- the film ---- */
function Film(E, o) {
  o = o || {}; E.quiet = !!o.quiet;
  const F = { eye: [0, 1.5, 0], at: [0, 1.5, -10], tx: 0.8, ty: 0.45, near: 0.1, far: 1500, shift: [0, 0], time: 0, exposure: 1, bolt: [0.3, 0.8, -0.5, 0], mood: [1, 1, 0, 0.5], fog: [0.012, 0.0145, 0.0225, 0.0044], sky: [0.036, 0.052, 0.098, 45], wave: [0, 0, 0, 1e4], lights: [], lines: 0, mirror: true, still: false, fx: { glow: 0.08, corners: 0.6, flash: 0, grain: 0.022 } };
  const riders = {}, W = { E, F, quiet: E.quiet, storm: Core.Storm(E), blast: Core.Blast(E), veil: Veil(E), rider: n => riders[n] || (riders[n] = Core.Rider(E, PHOTOS[n])) };
  const P = (o.places || Core.PLACES).map((p, i) => Object.assign({ i, state: 0, from: 0 }, p)); let sum = 0; for (const p of P) { p.from = sum; sum += p.len; }
  const film = { F, W, places: P, total: sum, now: null, look: [0, 0], amb: 0, strike: { at: 3, seed: 1 }, bolts: null };
  W.film = film;

  /* one place is made ready: its files, its models, its programs. pause() gives the page time to breathe in between */
  film.make = async (i, load, pause) => { const p = P[i]; if (p.state) return p.wait; p.state = 1; p.wait = (async () => { if (load) for (const f of p.files || []) await load(f); await pause(); p.it = p.create(E, W); await p.it.build(pause); while (!E.ready()) await pause(); p.state = 2; return p; })(); return p.wait; };
  film.where = pos => { let i = 0; while (i < P.length - 1 && pos >= P[i].from + P[i].len) i++; return [i, sat((pos - P[i].from) / P[i].len)]; };
  /* how far the visitor can go now: up to the end of the last place that stands */
  film.open = () => { let i = 0; while (i < P.length && P[i].state === 2) i++; return i >= P.length ? sum : Math.max(0, P[i].from - 0.001); };

  /* the picture's shape: wide screens see more street, narrow ones keep the middle and see more sky and water. need: how much of the width must stay */
  film.fit = (tx, need) => { const a = E.w / E.h, ty = tx * 0.5625; if (a >= 1.7778) { F.ty = ty; F.tx = ty * a; } else { const x = Math.max(ty * a, tx * (need || 0.42)); F.tx = x; F.ty = Math.min(x / a, 1.35); F.tx = F.ty * a; } };
  /* the visitor's hand moves the camera a little around what matters, so that everything shows its depth */
  film.around = (p, yaw, pitch) => { const d = sub(F.eye, p), r = len(d), a = Math.atan2(d[0], d[2]) + yaw, b = M.clamp(Math.asin(d[1] / r) + pitch, -0.2, 1.4), e = add(p, [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r]), f = F.fwd, c = Math.cos(yaw), s = Math.sin(yaw); F.eye = e; if (f) F.fwd = unit([f[0] * c + f[2] * s, f[1] - pitch * 0.9, f[2] * c - f[0] * s]); };

  /* everything for one moment. pos: screens scrolled, t: seconds of the opening, dt: seconds since the last picture */
  film.set = (pos, t, dt) => {
    const [i, q] = film.where(pos), p = P[i], c = film.c = { q, t, dt, life: film.life = (film.life || 0) + dt, look: film.look, film, s: q * p.len, len: p.len }; W.storm.face = [9, 9, 1, 1];
    if (film.now !== p) { const was = film.now; film.now = p; if (was && was.it.leave) was.it.leave(); E.sets.length = 0; E.sets.push(...p.it.sets(), W.veil); if (p.it.enter) p.it.enter(was); if (!was || was.set !== p.set) E.fresh = true; }
const L = p.len, first = p.set !== (P[i - 1] || p).set, last = p.set !== (P[i + 1] || p).set, a = first ? 1 - step(0.06, 0.56, c.s) : 0, b = last ? step(L - 0.56, L - 0.06, c.s) : 0; W.veil.amount = Math.max(a, b, film.cover || 0); W.veil.fly = pos * 0.9 + film.life * 0.12; F.lights = []; F.fwd = null; F.up = null; F.mirror = true; F.bolt = [0.3, 0.8, -0.5, 0]; F.wave = [0, 0, 0, 1e4]; F.exposure = 1; F.keep = 0.9;
    F.room = false; for (const b of W.storm.bolts) b.glow = 0; /* every place lights its own lightning */ p.it.pose(F, c); F.hide = W.veil.amount > 0.998; F.veiled = W.veil.amount > 0.003; thread(p.it, c, L, first, last); return c;
  };
  /* where the golden line is now */
  const thread = (it, c, L, first, last) => { const T = W.veil.thread, s = c.s, come = first && it.come, go = last && it.go, out = go && go.at !== undefined ? go.at : Math.max(L - 0.95, (film.now.land || 0) + 0.06), t = film.life; T.on = true; T.power = 1;
    if (last && s >= out) { const to = go && go.to ? go.to(s) : step(out, L - 0.22, s); T.to = to > 0.999 ? 1 : to; T.from = 0; T.lay(F, t, go && go.way, go ? 1 - step(L - 0.62, L - 0.16, s) : 0, 1, 0); }
    else if (first && s < (come ? come.end : 0.53)) { const rest = come ? come.rest : 1; T.to = come ? Math.max(rest, come.to(s)) : 1; if (T.to > 0.999) T.to = 1; T.from = come ? come.from(s) : step(0.10, 0.52, s); T.power = come && come.power ? come.power(s) : 1; T.lay(F, t, come && come.way, come ? step(0, come.settle || 0.34, s) : 0, rest, come ? come.near : 0); }
    else if (film.cover > 0.02) { T.to = 1; T.from = 0; T.power = step(0.35, 0.9, film.cover); T.lay(F, t, null, 0, 1, 0); } else T.on = false; };
  film.draw = () => E.frame(F);

  /* lightning that comes by itself while somebody is looking: seldom, never twice in a row, never when motion is unwelcome */
  film.weather = (bolts, c, strength) => {
    const S = W.storm, k = film.strike; for (const b of bolts) b.glow = 0; if (E.quiet) return 0; if (c.life > k.at + 1.6) { k.at = c.life + 5.5 + 6 * ((k.seed * 0.618) % 1); k.seed++; } const g = S.pulse(c.life - k.at) * (strength === undefined ? 1 : strength); if (g <= 0.002) return 0; const b = bolts[k.seed % bolts.length]; b.reach = sat((c.life - k.at) / 0.07); b.glow = g; const d = unit(sub(b.from, F.eye)); if (g * 0.55 > F.bolt[3]) F.bolt = [d[0], Math.max(0.25, d[1]), d[2], g * 0.55]; return g;
  };
  return film;
}
Core.Film = Film; Core.PLACES = Core.PLACES || [];
})();
