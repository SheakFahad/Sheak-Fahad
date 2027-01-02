/* Graphic design: one building, forty small windows, filmed by a drone. One light after the other goes on, and in every lit window hangs one of his posters.
   Nothing here is a model: each point of the screen sends out one look and works out what it meets, so the posters stay as sharp as their files. (tools/next/posters.py, aerial.py) */
(function () {
'use strict';
const { HEAD, FRAME, FULL, M } = Core, { mix, sat, step, along, unit, sub, cross } = M;
const DIM = `const float W = 27.2, H = 13.6, TOP = 13.66, DEEP = 13.44; const vec3 O = vec3(0.0, 20.0, 75.0);
uniform vec4 uPix; // 1 / canvas, corners, grain
vec3 over(vec3 a, vec3 b){ return 1.0 - (1.0 - min(a, 1.0)) * (1.0 - min(b, 1.0)); } // light upon light
ivec2 cell(vec2 p){ return ivec2(clamp(int(floor((p.x - 1.82) / 3.363 + 0.5)), 0, 7), clamp(int(floor((11.36 - p.y) / 2.44 + 0.5)), 0, 4)); }
vec3 done(vec3 c){ c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.25); vec2 v = gl_FragCoord.xy * uPix.xy - 0.5; c *= 1.0 - dot(v, v) * uPix.z; float L = dot(c, vec3(0.30, 0.59, 0.11)); return max(vec3(0), c + (still(gl_FragCoord.xy + 17.0 * mod(uFrame.x, 7.0)) - 0.5) * (uPix.w * (0.35 + 0.65 * sqrt(L)) + 1.0 / 255.0)); }`;
const PANES = `uniform vec4 uOn[10]; uniform vec2 uCol[8], uRow[5]; uniform sampler2D uA, uB; // how bright each window is | openings: left and right, bottom and top, in metres
float lit(ivec2 w){ int i = w.y * 8 + w.x; return uOn[i >> 2][i & 3]; }`;
/* ---- the city and the wet square, all of the screen ---- */
const TOWN = HEAD + FRAME + DIM + PANES + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uC, uPhoto, uNoise;
uniform vec4 uCam;  // the city's picture: half widths, horizon, height it was taken from
uniform vec4 uLook; // softness of the city, seconds, how wet the ground is, lightning
vec2 onto(vec3 P){ vec3 q = P - O; float z = max(0.5, -q.z); return vec2(0.5 + q.x / z / (2.0 * uCam.x), uCam.z - q.y / z / (2.0 * uCam.y)); }
vec2 turn(vec2 q){ q.x = abs(mod(q.x + 1.0, 2.0) - 1.0); q.y = clamp(abs(q.y), 0.001, 0.999); return q; } // beyond its edges the picture goes on in a mirror
float deep(vec2 q){ q = turn(q); return exp2(textureLod(uC, (q * vec2(128.0, 72.0) + 0.5) / vec2(129.0, 73.0), 0.0).r); }
vec3 town(vec2 q, float l){ return textureLod(uPhoto, turn(q), l).rgb; }
/* the square is a room of houses: two rows 40 m to each side, one 156 m from where the picture was taken; what rises above their roofs stands far away */
vec3 city(vec3 e, vec3 d){ float t = ((d.x > 0.0 ? 40.0 : -40.0) - e.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), b = d.z < -1e-3 ? (-81.0 - e.z) / d.z : 1e5; vec3 P = e + d * min(t, b), q = P - O; float z = -q.z; if (z < 55.0) z = 110.0 - z; z = max(z, 30.0); vec2 v = vec2(0.5 + q.x / z / (2.0 * uCam.x), uCam.z - q.y / z / (2.0 * uCam.y)); vec2 w = onto(e + d * ((O.z - 900.0 - e.z) / min(d.z, -0.05))); w.y = min(w.y, max(v.y, 0.0)); float h = smoothstep(7.2, 7.8, log2(deep(v))); h = max(h, step(v.y, 0.3)); return mix(town(v, uLook.x), town(w, uLook.x), h); }
vec3 land(vec3 P, float l){ vec3 q = P - O; float z = -q.z, b = O.y / (2.0 * uCam.y * (1.0 - uCam.z)) * 1.02; z = max(z < b ? 2.0 * b - z : z, 1.0); return town(vec2(0.5 + q.x / z / (2.0 * uCam.x), uCam.z + O.y / z / (2.0 * uCam.y)), l); }
/* the front as the wet ground sees it */
vec3 mirrored(vec2 p, float l){ vec3 c = textureLod(uA, vec2(p.x / W, (14.46 - p.y) / 15.3), l).rgb * 0.72; ivec2 w = cell(p); vec2 X = uCol[w.x], Y = uRow[w.y]; float s = 0.022 * exp2(l); vec2 a = smoothstep(vec2(-s), vec2(s), p - vec2(X.x, Y.x)) * smoothstep(vec2(-s), vec2(s), vec2(X.y, Y.y) - p), f = clamp(vec2((p.x - X.x) / (X.y - X.x), (Y.y - p.y) / (Y.y - Y.x)), 0.04, 0.96); return mix(c, textureLod(uB, (vec2(w) + f) / vec2(8.0, 5.0), l + 0.6).rgb * 1.15, a.x * a.y * lit(w)); }
void main(){ vec4 A = uIVP * vec4(vP * 2.0 - 1.0, 1.0, 1.0); vec3 e = uEye.xyz, d = normalize(A.xyz / A.w - e), b; float t = -e.y / min(d.y, -1e-4); vec3 G = e + d * t; 
  if (d.y < -1e-4 && abs(G.x) < 40.0 && G.z > -81.0) {
    float near = smoothstep(90.0, 10.0, t), cs = clamp(-d.y, 0.0, 1.0); vec2 w = G.xz; vec3 n1 = textureLod(uNoise, w * 0.11, 0.0).rgb, n2 = textureLod(uNoise, w * 0.47 + 0.3, 1.0).rgb; float pool = smoothstep(0.42, 0.60, textureLod(uNoise, w * 0.037 + 0.2, 1.0).g); vec2 rip = ((n1.xy - 0.5) * 0.5 + (n2.xy - 0.5) * 0.5) * mix(0.10, 0.03, pool);
    b = land(G, max(0.0, uLook.x * 0.6)); b = mix(b, dot(b, vec3(0.33)) * vec3(0.86, 0.96, 1.16), 0.35 * near); vec2 f = max(abs(w - vec2(0.0, -DEEP * 0.5)) - vec2(H, DEEP * 0.5), 0.0); float l = length(f); b *= 1.0 - 0.72 * exp(-l * 0.55) - 0.15 * exp(-l * 0.12);
    if (w.y > 0.0) { float x = mod(w.x + H - 0.14 + 1.68, 3.363) - 1.68; b = over(b, vec3(1.0, 0.64, 0.32) * 0.42 * exp(-x * x * 2.6 - w.y * 1.1) * step(abs(w.x), H + 0.6)); }
    vec3 R = reflect(d, normalize(vec3(rip.x, 1.0, rip.y * 1.5))); float s = w.y / max(0.02, -R.z); vec3 Q = G + R * s; float m = step(0.0, w.y) * step(R.z, -0.02) * smoothstep(H + 0.3, H - 0.3, abs(Q.x)) * smoothstep(TOP + 0.5, TOP - 0.5, Q.y), fr = 0.05 + 0.95 * pow(1.0 - cs, 5.0), lv = clamp(2.6 + 0.9 * log2(1.0 + max(0.0, s) * 0.35) - 0.8 * pool, 1.0, 6.0); vec2 q = vec2(Q.x + H, Q.y); float k = 0.10 * (1.3 - pool); vec3 r = (mirrored(q * vec2(1.0, 1.0 - k), lv) + mirrored(q, lv) + mirrored(q * vec2(1.0, 1.0 + k), lv)) / 3.0; b = mix(b, over(b * 0.8, r * min(1.0, (fr * 1.6 + 0.30) * mix(0.75, 1.25, pool))), m);
    b *= 1.0 + uLook.w * vec3(0.5, 0.6, 0.8); }
  else { b = city(e, d); b += uLook.w * vec3(0.45, 0.58, 1.0) * (0.10 + 0.9 * dot(b, vec3(0.33))); }
  o = vec4(done(b), 1.0); }`;
/* ---- one flat side of the building ---- corner and two edges in space; vQ: metres along it */
const SIDE_VS = HEAD + FRAME + `uniform vec3 uO, uU, uV; uniform vec4 uMap; out vec2 vQ, vS; out vec3 vD; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 P = uO + uU * q.x + uV * q.y, d = P - uEye.xyz; vec3 u = normalize(uU), v = normalize(uV); vS = q * vec2(length(uU), length(uV)); vQ = uMap.xy + vS; vD = vec3(dot(d, u), dot(d, v), dot(d, cross(u, v))); gl_Position = uVP * vec4(P, 1.0); }`;
const EDGE = `uniform vec4 uEdge; uniform vec2 uLong; // which edges stand against the sky: left, right, bottom, top
float cover(vec2 s){ vec2 w = fwidth(s) * 1.1 + 1e-5; vec4 a = mix(vec4(1.0), clamp(vec4(s.x, uLong.x - s.x, s.y, uLong.y - s.y) / vec4(w.x, w.x, w.y, w.y), 0.0, 1.0), uEdge); return a.x * a.y * a.z * a.w; }`;
const WALL = HEAD + FRAME + DIM + PANES + EDGE + `in vec2 vQ, vS; in vec3 vD; layout(location=0) out vec4 o; uniform vec2 uHov; uniform vec4 uMap; // the window under the hand, how much | .., 1: the front, brightness
vec2 uv(vec2 p){ return vec2(p.x / W, (14.46 - p.y) / 15.3); } vec3 tone(ivec2 c){ return textureLod(uB, (vec2(c) + 0.5) / vec2(8.0, 5.0), 7.0).rgb; }
void main(){ vec3 d = vD; vec2 gx = dFdx(vQ), gy = dFdy(vQ), n = d.xy / max(0.04 * length(d), -d.z), p1 = vQ, p = p1, p0 = p1 - n * 0.22; const vec2 K = vec2(1.0 / W, -1.0 / 15.3); float side = 0.0;
  { float k = clamp(floor((p0.x - 0.14) / 3.363 + 0.5), 0.0, 8.0), c = 0.14 + 3.363 * k, sg = n.x > 0.0 ? 1.0 : -1.0, a = abs(p0.x - c), edge = (sg * (p0.x - c) < 0.0 ? c : c + sg * 3.363) - sg * 0.29, hit = step(a, 0.29), sd = (1.0 - hit) * step(0.0, (edge - p0.x) * sg) * step(0.0, (p1.x - edge) * sg), f = clamp((edge - p0.x) / (sg * max(abs(n.x) * 0.22, 1e-4)), 0.0, 1.0); p = mix(p, p0, hit); p = mix(p, vec2(edge, p0.y + n.y * 0.22 * f), sd); side = sd * (1.0 - 0.5 * f); } // the pillars stand out
  vec3 c = textureGrad(uA, uv(p), gx * K, gy * K).rgb * mix(0.92, 1.12, smoothstep(2.0, 12.0, p.y)); ivec2 w = cell(p); vec2 X = uCol[w.x], Y = uRow[w.y]; float on = lit(w) * uMap.z, warm = (1.0 - uMap.z) * step(0.68, h21(vec2(w) + 3.7)); vec2 r = max(vec2(X.x - p.x, Y.x - p.y), vec2(p.x - X.y, p.y - Y.y)); float far = length(max(r, 0.0)), px = max(length(gx), length(gy)); vec3 glow = mix(tone(w), vec3(0.92, 0.66, 0.40), 0.35);
  if (side > 0.0) c = over(c * (0.30 + 0.25 * side), glow * on * 0.34 * side * smoothstep(1.3, 0.2, max(0.0, r.y)));
  else { c = over(c, glow * on * 0.55 * max(0.0, exp(-far * 3.0) - 0.13) * (0.6 + 1.6 * dot(c, vec3(0.33)))); float hole = clamp(0.5 - max(r.x, r.y) / px, 0.0, 1.0);
    vec2 q = p + n * 0.30, L = vec2(X.y - X.x, Y.y - Y.x), f = vec2((q.x - X.x) / L.x, (Y.y - q.y) / L.y), m = clamp(f, 0.0, 1.0), s = vec2(0.125, -0.2) / L; vec3 g = over(c, warm * vec3(0.95, 0.62, 0.30) * 0.34 * smoothstep(1.2, 0.0, f.y));
    vec3 t = textureGrad(uB, (vec2(w) + clamp(f, 0.006, 0.994)) / vec2(8.0, 5.0), gx * s, gy * s).rgb; float b = min(min(f.x, 1.0 - f.x) * L.x, min(f.y, 1.0 - f.y) * L.y), fr = smoothstep(0.0, 0.035, b); vec3 a = t * (0.90 + 0.10 * smoothstep(0.0, 0.25, b)) * fr + vec3(0.10, 0.07, 0.04) * (1.0 - fr); a = mix(vec3(0.98, 0.72, 0.42) * (0.40 + 0.45 * (1.0 - m.y)), a, smoothstep(0.35, 0.95, on)); // first the room is lit, then the picture is there
    vec2 back = abs(f - m) * L / max(abs(n), vec2(1e-3)) / 0.30; vec3 v = mix(vec3(0.52, 0.38, 0.24), glow, 0.45) * (0.95 - 0.60 * clamp(max(back.x, back.y), 0.0, 1.0)) * (f.y > 1.0 ? 1.15 : f.y < 0.0 ? 0.55 : 0.8); a = mix(a, v, step(1e-5, abs(f.x - m.x) + abs(f.y - m.y)));
    a *= 1.0 + 0.35 * uHov.y * (abs(uHov.x - float(w.y * 8 + w.x)) < 0.5 ? 1.0 : -0.9); g = mix(g, a, smoothstep(0.0, 0.5, on)); g += vec3(0.08, 0.11, 0.17) * pow(1.0 - clamp(-d.z / length(d), 0.0, 1.0), 3.0); c = mix(c, g, hole); }
  c *= (0.62 + 0.38 * smoothstep(0.0, 0.9, p.y)) * uMap.w; float k = cover(vS); o = vec4(done(c) * k, k); }`;
const PLAIN = HEAD + FRAME + DIM + EDGE + `in vec2 vQ, vS; in vec3 vD; layout(location=0) out vec4 o; uniform sampler2D uA, uNoise; uniform vec4 uMap, uInk; // 1: stone from the picture, 2: roof, 0: one colour | colour, lit windows
void main(){ vec3 c; if (uMap.z > 1.5) { vec2 m = min(vS, uLong - vS); float rim = min(m.x, m.y), cs = clamp(-vD.z / length(vD), 0.0, 1.0), fw = length(fwidth(vS)); vec3 n = texture(uNoise, vS * 0.11).rgb; c = mix(vec3(0.20, 0.205, 0.22), vec3(0.052, 0.060, 0.078) * (0.95 + 0.25 * n.r) * (0.55 + 0.45 * smoothstep(0.44, 1.3, rim)), smoothstep(0.42, 0.46 + fw, rim)); c += vec3(0.10, 0.13, 0.19) * pow(1.0 - cs, 3.0) * (0.4 + 0.6 * smoothstep(0.45, 0.6, n.g)); }
  else if (uMap.z > 0.5) c = texture(uA, vec2(vQ.x / W, (14.46 - vQ.y) / 15.3)).rgb * uMap.w; else { c = uInk.rgb; c = over(c, uInk.a * vec3(1.0, 0.70, 0.38) * step(abs(vS.x / uLong.x - 0.5), 0.40) * step(abs(vS.y / uLong.y - 0.5), 0.28) * step(0.08, abs(fract(vS.x * 1.1) - 0.5))); }
  float k = cover(vS); o = vec4(done(c) * k, k); }`;

const LEN = 3.5, FLIGHT = 4.4;
/* the flight: [screen, eye, at, half width, how soft the city behind is] */
const FLY = [[0, [-24, 27, 54], [3, 4, -8], 0.62, 1.2], [0.5, [-18.5, 15.5, 27], [-4.5, 6.8, 0], 0.60, 2.0], [1.05, [-12.5, 9.6, 20.5], [-4.2, 7.2, 0], 0.60, 2.6], [2.05, [6.5, 8.6, 21], [4.6, 7.0, 0], 0.60, 2.6], [2.75, [17, 13.5, 34], [4.5, 6.8, -1], 0.56, 1.6], [3.5, [4.2, 19.6, 68], [1.2, 9.3, 0], 0.355, 0.0], [FLIGHT, [-7, 29, 80], [0, 10, 0], 0.37, 0.0]];

function Facade(E, W) {
  const gl = E.gl, P = {}, D = window.POSTERS, C = window.AERIAL; E.program('town', FULL, TOWN); E.program('wall', SIDE_VS, WALL); E.program('plain', SIDE_VS, PLAIN); const V = Core.Venue(E, W); let photo, wall, town, far, name; const on = P.on = new Float32Array(40), t0 = new Float32Array(40), goal = new Uint8Array(40); let more = 0, hov = 0; P.hover = -1;
  /* in which order the lights go on: along the way the drone flies, never two at once */
  const AT = []; for (let i = 0; i < 40; i++) { const c = i % 8, r = i >> 3, h = ((i * 0.6180339 + r * 0.37) % 1); AT[i] = 0.50 + c * 0.255 + (h - 0.5) * 0.34 + (r === 0 || r === 4 ? 0.10 : 0); }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
  P.build = async pause => { const [a, b, c] = await Promise.all(['facade', 'wall', 'city'].map(n => load(`img/work/${n}.webp`))); photo = E.image(a, { aniso: 8, fit: true }); await pause(); wall = E.image(b, { aniso: 8, fit: true }); await pause(); town = E.image(c, { aniso: 4, fit: true }); await pause();
    const s = atob(C.z), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const q = new Uint16Array(u.buffer), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / 4096; far = gl.createTexture(); E.bind('uC', far); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, C.nx + 1, C.ny + 1, 0, gl.RED, gl.FLOAT, f); E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); await pause(); name = await Core.Sign(E, V, { em: 120 }); return P; };
  const cols = new Float32Array(D.x.flatMap(x => x.map(v => v / 100))), rows = new Float32Array(D.y.flatMap(([t, b]) => [14.46 - b / 100, 14.46 - t / 100])); let lit = 1, soft = 0, wet = 1, flash = 0;
  /* the golden line: over the square to the corner of the house, up, along the roof to his name */
  const UP = [[0, [-19, 0.2, 20]], [0.30, [-17, 0.2, 9]], [0.46, [-14.6, 0.5, 2.0]], [0.56, [-14.1, 4.5, 0.75]], [0.72, [-14.05, 12.6, 0.7]], [0.80, [-12.4, 14.5, 0.6]], [0.90, [-7.2, 14.35, 0.5]], [1, [-5.6, 15.0, 0.3]]];
  P.come = { rest: 1, near: 0.42, settle: 0.30, end: 0.86, to: () => 1, from: s => step(0.26, 0.80, s), way: u => along(UP, u)[0] };
  P.pose = (F, c) => {
    const s = c.s * FLIGHT / LEN, calm = E.quiet ? 0 : 1, [eye, at, tx, bl] = along(FLY, s), l = c.life; soft = bl; lit = step(0.40, 0.62, c.s); F.eye = [eye[0] + calm * (0.10 * Math.sin(l * 0.53) + 0.05 * Math.sin(l * 1.31 + 1)), eye[1] + calm * (0.09 * Math.sin(l * 0.47 + 2) + 0.03 * Math.sin(l * 1.7)), eye[2] + calm * 0.08 * Math.sin(l * 0.39 + 4)];
    W.film.fit(tx, s > 2.6 ? 0.80 : 0.55); F.fwd = unit(sub(at, F.eye)); W.film.around([at[0], at[1], 0], -c.look[0] * 0.05, c.look[1] * 0.03);
    { const a = along(FLY, Math.max(0, s - 0.05))[0], b = along(FLY, Math.min(LEN, s + 0.05))[0], r = cross(F.fwd, [0, 1, 0]), v = ((b[0] - a[0]) * r[0] + (b[2] - a[2]) * r[2]) * 0.016; F.up = unit([r[0] * M.clamp(v, -0.06, 0.06), 1, r[2] * M.clamp(v, -0.06, 0.06)]); } // it leans into its curves
    F.room = true; F.time = l; F.shift = [E.w / E.h > 1.3 ? -0.20 * step(2.9, 3.4, s) : 0, 0]; F.exposure = 1; F.bolt = [0, 1, 0, 0]; F.mood = [1, 1, 0, 0.4]; F.sky = [0.036, 0.052, 0.098, 45]; F.fx = { glow: 0, corners: 0.55, flash: 0, grain: 0.018 }; W.storm.time = l + 20; W.storm.speed = 1; W.storm.rain = 0.30;
    // lights: what the way says, and some more by themselves while somebody stands still and looks
    if (s > 0.6 && s < 2.4) more = Math.min(0.55, more + c.dt * 0.085); const x = s + more, jump = !(c.dt > 0) || c.dt > 0.5; for (let i = 0; i < 40; i++) { const g = x > AT[i] ? 1 : 0; if (jump) { on[i] = g; goal[i] = g; t0[i] = l - 9; continue; } if (g !== goal[i]) { goal[i] = g; t0[i] = l; } const t = l - t0[i]; if (g) { const k = t < 0.06 ? 0.55 : t < 0.13 ? 0.10 : step(0.13, 0.75, t); on[i] = Math.max(on[i] * (t > 0.13 ? 1 : 0), E.quiet ? step(0, 0.5, t) : k); } else on[i] = Math.max(0, on[i] - c.dt * 3); }
    hov += ((P.hover >= 0 ? 1 : 0) - hov) * Math.min(1, c.dt * 8);
  };
  let last = 0; const H = 13.6, TOP = 13.66, DEEP = 13.44;
  /* one side: corner, two edges, where its metres begin in the picture of the front, kind, brightness, which edges stand free */
  const side = (u, o, a, b, map, edge, ink) => { gl.uniform3fv(u.uO, o); gl.uniform3fv(u.uU, a); gl.uniform3fv(u.uV, b); gl.uniform4fv(u.uMap, map); gl.uniform4fv(u.uEdge, edge); gl.uniform2f(u.uLong, Math.hypot(...a), Math.hypot(...b)); if (ink) gl.uniform4fv(u.uInk, ink); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  /* a box of one colour or of stone, only the sides that can be seen */
  const block = (u, a, b, e, map, top, inks) => { const [x0, y0, z0] = a, [x1, y1, z1] = b, X = x1 - x0, Y = y1 - y0, Z = z1 - z0, up = e[1] > y1 ? 0 : 1, l = e[0] < x0 ? 1 : 0, r = e[0] > x1 ? 1 : 0;
    if (e[1] < y0) { const k = [0.060, 0.058, 0.064, 0]; side(u, [x0, y0, 0], [X, 0, 0], [0, 0, z1], [0, 0, 0, 1], [0, 0, 0, 0], k); if (r) side(u, [H, y0, z0], [x1 - H, 0, 0], [0, 0, Z], [0, 0, 0, 1], [0, 0, 0, 0], k); if (l) side(u, [x0, y0, z0], [-H - x0, 0, 0], [0, 0, Z], [0, 0, 0, 1], [0, 0, 0, 0], k); } if (e[1] > y1) side(u, [x0, y1, z1], [X, 0, 0], [0, 0, -Z], [0, 0, top, 1], [1 - l, 1 - r, 0, 1], inks && inks[0]);
    if (r) side(u, [x1, y0, z1], [0, 0, -Z], [0, Y, 0], [0, y0, map, 0.5], [0, 1, 0, up], inks && inks[2]); if (l) side(u, [x0, y0, z0], [0, 0, Z], [0, Y, 0], [0, y0, map, 0.5], [1, 0, 0, up], inks && inks[2]); side(u, [x0, y0, z1], [X, 0, 0], [0, Y, 0], [0, y0, map, 0.86], [1 - l, 1 - r, 0, up], inks && inks[1]); };
  const set = { on: true, draw: (pass, F) => { if (pass !== 'back') return; if (P.hover >= 0) last = P.hover; const e = F.eye, pix = u => gl.uniform4f(u.uPix, 1 / E.w, 1 / E.h, F.fx.corners, F.fx.grain), panes = u => { gl.uniform4fv(u.uOn, on); gl.uniform2fv(u.uCol, cols); gl.uniform2fv(u.uRow, rows); }; E.bind('uA', photo); E.bind('uB', wall); E.bind('uC', far); E.bind('uPhoto', town);
    let u = E.use('town'); pix(u); panes(u); gl.uniform4f(u.uCam, C.tx, C.ty, C.sky, C.eye); gl.uniform4f(u.uLook, soft * Math.min(1.3, E.w / 1400), F.time, wet, flash); E.full();
    u = E.use('wall'); pix(u); panes(u); gl.uniform2f(u.uHov, last, hov); gl.bindVertexArray(E.none); if (e[0] > H) side(u, [H, 0, 0], [0, 0, -DEEP], [0, TOP, 0], [0, 0, 0, 0.62], [0, 1, 0, 0]); if (e[0] < -H) side(u, [-H, 0, -DEEP], [0, 0, DEEP], [0, TOP, 0], [0, 0, 0, 0.62], [1, 0, 0, 0]); side(u, [-H, 0, 0], [2 * H, 0, 0], [0, TOP, 0], [0, 0, 1, 1], [e[0] < -H ? 0 : 1, e[0] > H ? 0 : 1, 0, 0]);
    u = E.use('plain'); pix(u); block(u, [-H - 0.42, 12.5, -DEEP - 0.42], [H + 0.42, TOP, 0.42], e, 1, 2); if (e[1] > TOP) { const k = [[0.150, 0.165, 0.200, 0], [0.110, 0.122, 0.150, 0], [0.070, 0.077, 0.096, 0]], g = [k[0], [0.110, 0.122, 0.150, 0.34], k[2]]; for (const [a, b, q] of [[[1.6, TOP, -10.4], [6.4, TOP + 1.25, -7.4], k], [[-8.6, TOP, -9.6], [-3.6, TOP + 1.7, -5.6], g], [[8.6, TOP, -6.4], [10.4, TOP + 0.9, -4.2], k]]) block(u, a, b, e, 0, 0, q); }
    // his name on the roof, on its iron frame
    if (e[2] > 1) { const Y = TOP + 1.95, bar = (x, y, w, h) => ({ at: [x, y, 0.02], w, h, kind: 1, ink: [0.030, 0.032, 0.040], mirror: 0 }), l = [bar(0, TOP + 0.52, 12.6, 0.07), bar(0, TOP + 1.30, 12.6, 0.07)]; for (let i = 0; i < 9; i++) l.push(bar(-6.2 + i * 1.55, TOP + 0.66, 0.06, 1.36)); V.time = F.time; V.panes(F, l.concat(name([0, Y, 0.16], 12.4, { halo: 0.85, a: 0.10 + 0.90 * lit })), 0); } } };
  const rain = { on: true, draw: (pass, F) => { if (pass === 'front') W.storm.draw(pass, F); } };
  P.sets = () => [set, rain]; return P;
}
Core.PLACES.push({ id: 'graphic-design', name: 'The building', set: 'facade', len: LEN, land: 2.8, tag: [[2.3, 3.12]], create: Facade });
})();
