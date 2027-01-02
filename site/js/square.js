/* Motion graphics: a wide wet square at night, a building whose whole front is one screen, and on it his showreel. Then the desk it was cut on comes up in front: real cuts, real movement, real sound. */
(function () {
'use strict';
const { HEAD, FRAME, FULL, LENS, M } = Core, { mix, sat, step, along, unit, sub } = M;
const OPEN = HEAD + FRAME + LENS + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uPhoto, uA, uB, uTex, uNoise; uniform vec4 uTone, uShow; // colour of the film, lightning | the screen: left, right, bottom, top
const float Z = 61.7, X = 45.0, Y = 130.0;
vec3 pic(vec2 q, float l){ return textureLod(uPhoto, turn(q), l).rgb; }
void main(){ vec4 B = uIVP * vec4(vP * 2.0 - 1.0, 1.0, 1.0); vec3 e = uEye.xyz, d = normalize(B.xyz / B.w - e), c, P; float iz = max(-d.z, 1e-3), t; vec2 q;
  float l0 = max(0.0, uFine.x); q = away(d); { /* above its upper edge the sky goes on folded, pushed sideways so that nobody sees the fold */ float up = max(0.0, -q.y); q.x += 0.6 * up; if (up > 0.0) q.y = 0.28 - abs(mod(up, 0.56) - 0.28); } c = textureLod(uB, turn(q), 0.0).rgb; c += uTone.a * vec3(0.45, 0.58, 1.0) * (0.06 + 1.1 * dot(c, vec3(0.33)));
  if (d.y < -1e-5) { t = -e.y / d.y; P = e + d * t; { /* nearer than the photo shows, the ground is folded at its front edge, in metres: never so far that the houses come again */ float b = uLens.w / (2.0 * uLens.y * (1.0 - uLens.z)) * 1.02, z = -P.z; if (z < b) z = min(2.0 * b - z, 2.6 * b); q = onto(vec3(P.x, 0.0, -z)); } c = pic(vec2(onto(e + d * (Z + e.z) / iz).x, max(q.y, 0.7235)), fine(iz * t, -P.z)); // lights in wet stone always run straight towards the one who looks
    float near = smoothstep(26.0, 5.0, t); vec3 n1 = textureLod(uNoise, P.xz * 0.13, 0.0).rgb, n2 = textureLod(uNoise, P.xz * 0.61 + 0.3, 1.0).rgb; c *= 1.0 + near * 0.5 * (n2.g - 0.5);
    // the wet ground gives the screen back, drawn out towards the one who looks
    vec2 r = (n1.rg - 0.5) * 0.030 + (n2.gb - 0.5) * 0.020; vec3 R = normalize(reflect(d, normalize(vec3(r.x, 1.0, r.y)))); float k = (Z + P.z) / max(-R.z, 1e-3); vec3 Q = P + R * k, m = vec3(0.0); float fr = 0.10 + 0.90 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 5.0), wet = mix(0.55, 1.0, smoothstep(0.35, 0.65, n1.b)); if (k > 0.0) for (int i = 0; i < 4; i++) { float h = (float(i) - 1.5) * 1.1 + (still(gl_FragCoord.xy) - 0.5) * 0.3; vec2 v = vec2((Q.x - uShow.x) / (uShow.y - uShow.x), 1.0 - (Q.y + h - uShow.z) / (uShow.w - uShow.z)); vec2 w = smoothstep(vec2(-0.03), vec2(0.03), v) * smoothstep(vec2(1.03), vec2(0.97), v); m += textureLod(uTex, clamp(v, 0.0, 1.0), 0.0).rgb * w.x * w.y * 0.25; }
    c = over(c, m * fr * wet * 1.15); c = over(c, uTone.rgb * 0.16 * (0.4 + 2.0 * dot(c, vec3(0.33))) * exp(-abs(P.x) * 0.035)); c *= 1.0 + uTone.a * 0.6; }
  { t = (Y + e.z) / iz; P = e + d * t; q = onto(P); float k = textureLod(uA, turn(q), 0.0).b * step(q.y, 0.7228) * step(0.0, q.y); if (k > 0.0) c = mix(c, pic(q, fine(iz * t, Y)), k); }
  { float s = d.x > 0.0 ? 1.0 : -1.0; t = (s * X - e.x) / (abs(d.x) < 1e-4 ? s * 1e-4 : d.x); P = e + d * t; if (P.z < -8.0) { q = onto(P); float k = textureLod(uA, turn(q), 0.0).g * step(q.y, 0.7228) * step(0.0, q.y); if (k > 0.0) c = mix(c, pic(q, fine(iz * t, -P.z)) * (1.0 + uTone.a * 0.5), k); } }
  { t = (Z + e.z) / iz; P = e + d * t; q = onto(P); float k = textureLod(uA, turn(q), 0.0).r * step(-0.02, P.y) * step(0.0, q.y); if (k > 0.0) { vec3 h = pic(q, fine(iz * t, Z)); vec2 g = max(vec2(uShow.x - P.x, uShow.z - P.y), vec2(P.x - uShow.y, P.y - uShow.w)); h = over(h, uTone.rgb * (0.05 + 2.4 * h) * 0.55 * exp(-length(max(g, 0.0)) * 0.30)); c = mix(c, h, k); } }
  o = vec4(done(c), 1.0); }`;
const LEN = 2.4, STOP = 1.5, Z = 61.7, TX = 0.70, TY = 0.394, HOR = 0.685, EYE = 1.8;
const BOX = [(0.32096 - 0.5) * 2 * TX * Z, (0.67904 - 0.5) * 2 * TX * Z, EYE + (HOR - 0.62353) * 2 * TY * Z, EYE + (HOR - 0.28562) * 2 * TY * Z]; // the black screen of the photo, in metres
const WAY = [[0, [-3.4, 2.9, 0.6], [0.6, 11.5, -61], 0.80], [0.9, [-0.9, 2.05, 0.3], [0, 11.2, -61.7], 0.765], [STOP, [0, 1.8, 0], [0, 11.0, -61.7], 0.745], [LEN, [0.5, 2.6, -1.6], [0, 13.5, -61.7], 0.70]];

function Square(E, W) {
  const gl = E.gl, P = {}, V = Core.Venue(E, W), reel = Core.Clip(E, 'reel'); E.program('open', FULL, OPEN); V.lens = [TX, TY, HOR, EYE]; let photo, mask, sky, name, door, list = [], flash = 0; const bolt = { from: [30, 160, -420], glow: 0, reach: 0 };
  P.build = async pause => { photo = await V.picture('screen', { aniso: 4 }); await pause(); mask = await V.picture('screen-mask', {}); sky = await V.picture('screen-sky', {}); await pause(); await reel.load(); P.clips = [reel]; return P; };
  P.enter = () => reel.near(); P.leave = () => reel.run(false);
  const w = BOX[1] - BOX[0], h = BOX[3] - BOX[2], mid = [(BOX[0] + BOX[1]) / 2, (BOX[2] + BOX[3]) / 2, -Z + 0.05], cut = w / h / (16 / 9); // the film fills the screen, a little is lost above and below
  /* the golden line: over the wet stones to the doors, once round the screen */
  const R = [BOX[0] - 0.25, BOX[1] + 0.25, BOX[2] - 0.25, BOX[3] + 0.25], ZZ = -Z + 0.3, D = 0.40, TO = [[0, [0.6, 0.1, -6]], [0.35, [2.6, 0.1, -14]], [0.62, [-2.4, 0.1, -30]], [0.84, [-0.6, 0.3, -52]], [0.94, [0, 2.4, ZZ + 0.6]], [1, [0, R[2], ZZ]]], RIM = [[0, R[2]], [R[1], R[2]], [R[1], R[3]], [R[0], R[3]], [R[0], R[2]], [0, R[2]]], LONG = RIM.slice(1).map((p, i) => Math.abs(p[0] - RIM[i][0]) + Math.abs(p[1] - RIM[i][1])), SUM = LONG.reduce((a, b) => a + b, 0);
  P.come = { rest: 0.34, near: 0.10, settle: 0.34, end: 1.24, to: s => mix(0.34, 1, step(0.24, 1.02, s)), from: s => D * step(0.50, 1.02, s), power: s => 1 - step(0.98, 1.22, s), way: u => { if (u < D) return along(TO, u / D)[0]; let r = (u - D) / (1 - D) * SUM, i = 0; while (i < 4 && r > LONG[i]) r -= LONG[i++]; const k = Math.min(1, r / LONG[i]); return [mix(RIM[i][0], RIM[i + 1][0], k), mix(RIM[i][1], RIM[i + 1][1], k), ZZ]; } };
  P.pose = (F, c) => {
    const s = c.s, l = c.life, calm = E.quiet ? 0 : 1, [eye, at, tx] = along(WAY, s); F.eye = eye.slice(); F.eye[0] += calm * 0.05 * Math.sin(l * 0.5); F.eye[1] += calm * 0.025 * Math.sin(l * 0.71 + 1); W.film.fit(tx, 0.64); F.fwd = unit(sub(at, F.eye)); W.film.around([0, 8, -61.7], -c.look[0] * 0.010, c.look[1] * 0.006);
    F.room = true; F.time = l; F.shift = [0, 0]; F.exposure = 1; F.bolt = [0, 1, 0, 0]; F.mood = [1, 1, 0, 0.4]; F.sky = [0.036, 0.052, 0.098, 45]; F.fx = { glow: 0, corners: 0.5, flash: 0, grain: 0.016 }; V.time = l; flash = W.film.weather([bolt], c, 0.8); F.bolt[3] = 0; W.storm.time = l + 40; W.storm.speed = 1; W.storm.rain = 0.22;
    reel.run(true, c.dt); const t = E.quiet ? 33 : reel.t, T = reel.tone, top = Math.max(T[0], T[1], T[2], 0.05), bright = (T[0] + T[1] + T[2]) / 3 /* a white scene would drown the night */, glow = [T[0] + 0.02, T[1] + 0.02, T[2] + 0.03]; const on = step(0.84, 1.10, s); P.tone = glow.map(x => x * on); list = [];
    list.push({ at: mid, w, h, tex: reel.tex, cut: [0, 0.5 - 0.5 / Math.max(1, cut), 1, 0.5 + 0.5 / Math.max(1, cut)], light: (1 - 0.26 * bright * bright) * on, mirror: 0 }, { at: [mid[0], mid[1], mid[2] + 0.2], w, h, grow: 9, kind: 2, ink: glow, light: 0.55 / Math.max(0.6, top) * Math.max(0.15, 1 - 0.95 * bright) * on, mirror: 0 });
  };
  const set = { on: true, draw: (pass, F) => { if (pass !== 'back') return; const u = E.use('open'); E.bind('uPhoto', photo); E.bind('uA', mask); E.bind('uB', sky); E.bind('uTex', reel.soft || reel.tex); V.look(u, F); gl.uniform4f(u.uTone, ...P.tone, flash); gl.uniform4fv(u.uShow, BOX); E.full(); V.panes(F, list, 0.5); } };
  const rain = { on: true, draw: (pass, F) => { if (pass === 'front') W.storm.draw(pass, F); } };
  P.sets = () => [set, rain]; return P;
}
Core.PLACES.push({ id: 'motion-design', name: 'The square', set: 'square', len: LEN, land: STOP, tag: [[1.05, 2.05]], create: Square });
})();
