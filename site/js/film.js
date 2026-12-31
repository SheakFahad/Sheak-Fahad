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

function Veil(E) {
  const gl = E.gl, V = { on: true, amount: 0, fly: 0, dawn: 0, line: null }; E.program('veil', FULL, VEIL_FS);
  const N = 70, pts = [new Array(N)]; for (let i = 0; i < N; i++) pts[0][i] = [0, 0, -1 - i, 1]; const line = V.line = Core.Line(E, pts, { width: 0.018, pass: 'front', mirror: false, ink: [1.05, 0.56, 0.17] });
  V.draw = (pass, F) => { if (pass !== 'front' || V.amount < 0.003) return; const u = E.use('veil'); gl.uniform4f(u.uVeil, V.amount, V.fly, V.dawn, E.w / E.h); E.full(); const k = step(0.25, 0.9, V.amount); if (k < 0.01) return;
    // the line lives in front of the camera, so it stays where it is when the place behind the cloud changes
    const t = V.fly; for (let i = 0; i < N; i++) { const s = i / (N - 1), z = 0.34 + 46 * s * s, sway = z * 0.10; pts[0][i] = [Math.sin(s * 4.4 - t * 1.6) * sway * (0.4 + s) + 0.10 * (1 - s), -0.36 * (1 - s) * (0.8 + z * 0.10) + Math.sin(s * 4.6 - t * 1.1 + 1) * sway * 0.55, -z, 1]; } line.reshape(pts);
    const r = F.right, y = F.upv, d = F.dir; line.at = new Float32Array([r[0], r[1], r[2], 0, y[0], y[1], y[2], 0, -d[0], -d[1], -d[2], 0, F.eye[0], F.eye[1], F.eye[2], 1]); line.power = k; line.width = 0.014; line.tip = 0.035; line.draw('front', F); };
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
    const a = p.set !== (P[i - 1] || p).set ? 1 - step(0, 0.85, c.s) : 0, b = p.set !== (P[i + 1] || p).set ? step(p.len - 0.85, p.len, c.s) : 0; W.veil.amount = Math.max(a, b, film.cover || 0); W.veil.fly = pos * 0.9 + film.life * 0.12; F.lights = []; F.fwd = null; F.up = null; F.mirror = true; F.bolt = [0.3, 0.8, -0.5, 0]; F.wave = [0, 0, 0, 1e4]; F.exposure = 1; F.keep = 0.9;
    p.it.pose(F, c); F.hide = W.veil.amount > 0.998; return c;
  };
  film.draw = () => E.frame(F);

  /* lightning that comes by itself while somebody is looking: seldom, never twice in a row, never when motion is unwelcome */
  film.weather = (bolts, c, strength) => {
    const S = W.storm, k = film.strike; for (const b of bolts) b.glow = 0; if (E.quiet) return 0; if (c.life > k.at + 1.6) { k.at = c.life + 5.5 + 6 * ((k.seed * 0.618) % 1); k.seed++; } const g = S.pulse(c.life - k.at) * (strength === undefined ? 1 : strength); if (g <= 0.002) return 0; const b = bolts[k.seed % bolts.length]; b.reach = sat((c.life - k.at) / 0.07); b.glow = g; const d = unit(sub(b.from, F.eye)); if (g * 0.55 > F.bolt[3]) F.bolt = [d[0], Math.max(0.25, d[1]), d[2], g * 0.55]; return g;
  };
  return film;
}
Core.Film = Film; Core.PLACES = Core.PLACES || [];
})();
