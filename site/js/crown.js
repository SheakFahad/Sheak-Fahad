/* His crown in solid gold. It begins as a flat strip, as one would cut it out of sheet gold, bends into a ring and turns: out of a drawing becomes a thing. Six stones, one for every part of this page.
   It is drawn into a picture of its own, twice as fine as the screen shows it, and hangs in the room as a pane, so its edges are clean and the floor gives it back. */
(function () {
'use strict';
const { HEAD, M } = Core, { sat, step, mix } = M, TAU = Math.PI * 2, N = 7, BAND = 0.30, TIP = 1.0, T = 0.045;
const VS = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aM; uniform vec4 uBend, uEyeP, uSize; out vec3 vN, vW; out vec2 vM; out float vH;
float sinc(float a){ return abs(a) < 1e-3 ? 1.0 - a * a / 6.0 : sin(a) / a; }
void main(){ float k = uBend.x, a = aP.x * k, c = cos(a), s = sin(a), h = sinc(a * 0.5); vec3 P = vec3(aP.x * sinc(a) + aP.z * s, aP.y, -aP.x * a * 0.5 * h * h + aP.z * c + k), n = vec3(aN.x * c + aN.z * s, aN.y, aN.z * c - aN.x * s); float b = uBend.y, cb = cos(b), sb = sin(b); P = vec3(P.x * cb + P.z * sb, P.y, P.z * cb - P.x * sb) * uBend.z; n = vec3(n.x * cb + n.z * sb, n.y, n.z * cb - n.x * sb); P.y -= uSize.z;
  vN = n; vW = P; vM = aM; vH = aP.y; vec3 e = uEyeP.xyz; float w = (e.z - P.z) / e.z; gl_Position = vec4((P.x - e.x + e.x * w) / uSize.x, (P.y - e.y + e.y * w) / uSize.y, -P.z / 4.0 * w, w); }`;
/* the hall as the gold sees it: lamps in two rows, the glass roof, the lit floor, one soft light from above in front */
const FS = HEAD + `in vec3 vN, vW; in vec2 vM; in float vH; layout(location=0) out vec4 o; uniform vec4 uEyeP, uBend; uniform vec2 uShine;
vec3 room(vec3 r){ vec3 c = mix(vec3(0.050, 0.034, 0.022), vec3(0.16, 0.20, 0.30), smoothstep(0.15, 0.95, r.y)); c = mix(c, vec3(0.34, 0.21, 0.10), smoothstep(-0.05, -0.65, r.y)); float a = atan(r.x, r.z), l = pow(0.5 + 0.5 * cos(a * 7.0 + 0.6), 14.0) * smoothstep(-0.34, -0.10, r.y) * smoothstep(0.52, 0.24, r.y); c += vec3(3.4, 2.1, 1.05) * l;
  c += vec3(4.6, 4.1, 3.5) * smoothstep(0.80, 0.97, dot(r, normalize(vec3(-0.38, 0.62, 0.70)))) + vec3(1.5, 1.7, 2.2) * smoothstep(0.86, 0.98, dot(r, normalize(vec3(0.80, 0.34, 0.45)))); return c; }
const vec3 STONE[9] = vec3[9](vec3(0), vec3(1.0, 0.03, 0.08), vec3(0.02, 0.80, 0.30), vec3(0.95, 0.90, 0.82), vec3(1.0, 0.50, 0.05), vec3(0.06, 0.26, 1.0), vec3(0.80, 0.93, 1.0), vec3(0.84, 0.94, 1.0), vec3(1.0, 0.86, 0.62));
void main(){ vec3 v = normalize(vW - uEyeP.xyz), n = normalize(vN); if (dot(n, v) > 0.0) n = -n; float nv = max(0.0, -dot(n, v)), f = pow(1.0 - nv, 5.0); vec3 r = reflect(v, n), c; int m = int(vM.x + 0.5);
  if (m == 0) { float g = vM.y, line = smoothstep(0.012, 0.0, abs(g - 0.062)) * step(0.34, vH); vec3 F = mix(vec3(1.0, 0.66, 0.25), vec3(1.0, 0.93, 0.78), f); c = room(r) * F; c += room(reflect(r, vec3(0.0, 1.0, 0.0))) * F * F * 0.10; c *= 1.0 - 0.62 * line; c *= mix(1.0, 0.55, step(g, -0.5)); c += vec3(0.060, 0.032, 0.010); }
  else if (m == 8 || m == 3) { c = STONE[m] * (0.10 + 0.62 * max(0.0, dot(n, normalize(vec3(-0.38, 0.62, 0.70)))) + 0.16 * max(0.0, n.y)) + room(r) * (0.07 + 0.6 * f); }
  else { vec3 q = refract(v, n, 0.62), s = STONE[m]; float w = fract(sin(dot(floor(n * 9.0 + 0.5), vec3(12.9, 78.2, 37.7))) * 43758.5); c = s * (0.10 + 0.55 * w + 0.75 * room(reflect(q, vec3(0.0, 0.0, 1.0)))) + s * s * 0.30 + room(r) * (0.10 + 0.9 * f); }
  c += vec3(1.0, 0.62, 0.24) * uShine.x; c = 1.0 - exp(-c * 1.18); c = pow(c, vec3(1.0 / 2.2)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.30); o = vec4(c, 1.0) * uShine.y; }`;
/* the upper edge of the strip: seven points, hollow between them */
const top = s => { const x = s / TAU * N, r = Math.abs(x - Math.round(x)) * 2; return BAND + 0.035 + (TIP - BAND - 0.035) * Math.pow(1 - r, 1.62); };

const model = () => {
  const V = [], I = []; let n = 0; const v = (p, q, m, g) => { V.push(p[0], p[1], p[2], q[0], q[1], q[2], m, g); return n++; }, norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], df = (a, b) => a.map((x, i) => x - b[i]);
  const grid = (a, b, f) => { const at = n; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) f(i / a, j / b); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = at + i * (b + 1) + j; I.push(p, p + b + 1, p + 1, p + 1, p + b + 1, p + b + 2); } };
  // the sheet itself, in front and behind, its edge rounded
  for (const side of [1, -1]) { const P = (s, t) => { const H = top(s), h = H * t, sl = (top(s + 0.004) - top(s - 0.004)) / 0.008, e = (H - h) / Math.sqrt(1 + sl * sl), q = sat(e / 0.05); return [s, h, side * T * Math.sqrt(Math.max(0, 1 - (1 - q) * (1 - q))), e]; };
    grid(N * 44, 13, (x, y) => { const s = (x - 0.5) * TAU, t = 1 - Math.pow(1 - y, 1.7), p = P(s, t), a = df(P(s + 0.002, t), P(s - 0.002, t)), b = df(P(s, Math.min(1, t + 0.003)), P(s, Math.max(0, t - 0.003))), q = norm(cr(a.slice(0, 3), b.slice(0, 3)).map(z => z * side)); v(p, q, 0, side > 0 ? p[3] : -1); }); }
  const tube = (h, r, flat) => grid(N * 26, 12, (x, y) => { const s = (x - 0.5) * TAU, a = y * TAU; v([s, h + Math.sin(a) * r * (flat || 1), Math.cos(a) * r], [0, Math.sin(a), Math.cos(a)], 0, 1); }); tube(0.035, 0.064); tube(BAND, 0.052);
  const ball = (s, h, d, r, m, k) => grid(k, Math.round(k * 0.7), (x, y) => { const a = x * TAU, b = (y - 0.5) * Math.PI, q = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; v([s + q[0] * r, h + q[1] * r, d + q[2] * r], q, m, 1); });
  const stone = (s, h, a, b, d, m, k) => { const R = [[1, 0.0], [0.80, 0.62], [0.50, 0.86]], at = (l, i) => { const g = (i + (l & 1) * 0.5) / k * TAU; return [s + Math.cos(g) * a * R[l][0], h + Math.sin(g) * b * R[l][0], T + R[l][1] * d]; }, tri = (p, q, r) => { let u = norm(cr(df(q, p), df(r, p))); if (u[2] < 0) u = u.map(z => -z); const i = [p, q, r].map(z => v(z, u, m, 1)); I.push(...i); };
    for (let l = 0; l < 2; l++) for (let i = 0; i < k; i++) { const j = l & 1 ? i + 1 : i; tri(at(l, i), at(l, i + 1), at(l + 1, l & 1 ? i + 1 : i)); tri(at(l + 1, l & 1 ? i : i - 1), at(l + 1, l & 1 ? i + 1 : i), at(l, i)); } for (let i = 1; i < k - 1; i++) tri(at(2, 0), at(2, i), at(2, i + 1));
    grid(28, 7, (x, y) => { const g = x * TAU, c = y * TAU, w = 0.013; v([s + Math.cos(g) * (a + Math.cos(c) * w), h + Math.sin(g) * (b + Math.cos(c) * w), T + Math.sin(c) * w], [Math.cos(g) * Math.cos(c), Math.sin(g) * Math.cos(c), Math.sin(c)], 0, 1); }); };
  for (let i = -3; i <= 3; i++) { const s = i * TAU / N; ball(s, TIP + 0.045, 0, 0.066, 8, 16); stone(s, 0.60, 0.036, 0.085, 0.030, 7, 6); stone(s, 0.168, 0.034, 0.046, 0.026, 7, 6); ball(s + Math.PI / N, BAND + 0.085, 0, 0.034, 0, 10); }
  for (let i = 0; i < 6; i++) stone((i - 2.5) * TAU / N, 0.168, 0.135, 0.082, 0.060, i + 1, 10);
  for (let i = 0; i < 126; i++) for (const h of [0.108, 0.240]) { const s = ((i + 0.5) / 126 - 0.5) * TAU; ball(s, h, T + 0.004, 0.0125, 0, 6); } return [new Float32Array(V), n > 65535 ? new Uint32Array(I) : new Uint16Array(I)]; };

Core.Crown = E => {
  const gl = E.gl, C = { bend: 0, spin: 0, glow: 0, a: 1 }; E.program('crown', VS, FS); const [d, i] = model(), mesh = E.mesh(d, 32, [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.FLOAT, false, 12], [2, 2, gl.FLOAT, false, 24]], i); let to = null, tw = 0;
  /* at: where its middle hangs, size: radius of the ring. Gives a pane for the room */
  C.pane = (at, size, more) => Object.assign({ at, w: size * 3.7, h: size * 1.85, size, kind: 3, tex: to && to.c[0], cut: [0, 1, 1, 0], ink: [1, 1, 1] }, more);
  /* before the room is drawn. small: how large the flat strip is beside the ring */
  C.draw = (p, F) => { if (C.a < 0.004) return; const px = Math.min(1400, Math.max(360, Math.ceil(p.w / (2 * F.tx * Math.max(0.5, F.eye[2] - p.at[2])) * E.w * 2 / 64) * 64)); if (!to || px > tw || px < tw * 0.6) { if (to) { gl.deleteFramebuffer(to.f); gl.deleteTexture(to.c[0]); gl.deleteTexture(to.d); } tw = px; to = E.target(px, px / 2, [E.tex(px, px / 2, gl.RGBA8, gl.LINEAR, gl.CLAMP_TO_EDGE)], E.tex(px, px / 2, gl.DEPTH_COMPONENT24, gl.NEAREST)); } p.tex = to.c[0];
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); E.to(to); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const u = E.use('crown'), e = [0, 1, 2].map(k => (F.eye[k] - p.at[k])), k = p.size * mix(0.56, 1, C.bend);
    gl.uniform4f(u.uBend, C.bend, C.spin, k, 0); gl.uniform4f(u.uEyeP, e[0], e[1], e[2], 1); gl.uniform4f(u.uSize, p.w / 2, p.h / 2, 0.56 * k, 0); gl.uniform2f(u.uShine, C.glow, 1); mesh.draw(); E.to(null); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  return C;
};
/* the drawing of the flat strip as one line, in the same measure as the pane: middle, radius */
Core.Crown.outline = (at, size) => { const k = size * 0.56, out = [], p = (s, h) => out.push([at[0] + s * k, at[1] + (h - 0.56) * k, at[2] + 0.02, 1]), n = N * 24; for (let i = 0; i <= n; i++) { const s = (i / n - 0.5) * TAU; p(s, top(s)); } for (let j = 1; j <= 6; j++) p(Math.PI, top(Math.PI) * (1 - j / 6)); for (let i = 1; i <= 60; i++) p((0.5 - i / 60) * TAU, 0); for (let j = 1; j <= 6; j++) p(-Math.PI, top(Math.PI) * j / 6); return out; };
})();
