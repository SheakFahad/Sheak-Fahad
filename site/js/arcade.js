/* Animation: a night walk through a glass-roofed arcade. The golden line comes down the hall and draws his crown, flat: that is 2D. Then the strip bends into a ring of solid gold and turns: that is 3D.
   Beside it stand six small screens in brass, on the left his flat films, on the right those built in space. Everything stands whole in one view. */
(function () {
'use strict';
const { HEAD, FRAME, FULL, LENS, M } = Core, { mix, sat, step, along, unit, sub } = M;
const HALL = HEAD + FRAME + LENS + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uPhoto, uNoise; uniform vec2 uBay; uniform vec4 uLamp[3], uTone[3]; // the hall repeats itself every 4.98 m, so he who walks on stays as near to the sharp part of the photo: bays gone, way into the next | what stands in the hall lights it: place, reach | colour
const float A = 3.95, S = 6.4, END = 54.8, BAY = 4.98;
/* what the photo does not show so near is taken from the next bays, which look the same */
/* one bay melts into the next, so that the floor shows no edge */
vec3 hall(vec3 P, float far){ float z = -P.z, m = max(max((P.y - 1.6) / 0.462, (1.6 - P.y) / 0.318), abs(P.x) / 0.695); if (z < m) z += BAY * ceil((m - z) / BAY); float g = z - m; vec3 c = textureLod(uPhoto, turn(onto(vec3(P.xy, -z))), fine(far, z)).rgb; if (g < 1.8) c = mix(textureLod(uPhoto, turn(onto(vec3(P.xy, -z - BAY))), fine(far, z + BAY)).rgb, c, smoothstep(0.0, 1.8, g)); return c; }
void main(){ vec4 B = uIVP * vec4(vP * 2.0 - 1.0, 1.0, 1.0); vec3 e = uEye.xyz, d = normalize(B.xyz / B.w - e), n = vec3(0.0, 1.0, 0.0); float t = 1e4, sx = d.x > 0.0 ? 1.0 : -1.0, tw = (sx * A - e.x) / (abs(d.x) < 1e-4 ? sx * 1e-4 : d.x); if (d.y < -1e-5) t = -e.y / d.y;
  if (tw < t) { t = tw; n = vec3(-sx, 0.0, 0.0); if (e.y + d.y * t > S) { vec2 c = vec2(e.x, e.y - S), v = d.xy; float a = dot(v, v), b = dot(c, v); t = (-b + sqrt(max(b * b - a * (dot(c, c) - A * A), 0.0))) / a; n = vec3(-(c + v * t) / A, 0.0); } }
  float te = d.z < -1e-4 ? (-END - uBay.x * 4.98 - e.z) / d.z : 1e4; if (te < t) { t = te; n = vec3(0.0, 0.0, 1.0); } vec3 P = e + d * t; vec3 c = hall(P + vec3(0.0, 0.0, uBay.x * BAY), -d.z * t); if (uBay.y > 0.0) c = mix(c, hall(P + vec3(0.0, 0.0, (uBay.x + 1.0) * BAY), -d.z * t), uBay.y); float near = smoothstep(9.0, 2.0, t) * step(0.5, n.y); c *= 1.0 + near * 0.35 * (textureLod(uNoise, P.xz * 0.9, 0.0).g - 0.5);
  vec3 s = vec3(0.0); for (int i = 0; i < 3; i++) { vec3 L = uLamp[i].xyz - P; float r = dot(L, L); s += uTone[i].rgb * (0.25 + 0.75 * max(dot(n, L) / sqrt(r), 0.0)) / (1.0 + r * uLamp[i].w); } c = over(c, s * (0.035 + 1.5 * c)); o = vec4(done(c), 1.0); }`;
const LEN = 3.0, STOP = 2.15, D = 0.36; // D: which part of the line is the way to the crown
/* the walk: [screen, eye, at, half width] */
const WAY = [[0, [0.55, 2.7, -0.4], [0.1, 2.3, -12], 0.70], [1.1, [0.18, 2.0, -1.7], [0, 2.12, -12], 0.66], [STOP, [0, 1.78, -2.6], [0, 2.05, -12], 0.64], [LEN, [0, 2.9, -5.2], [0, 3.6, -20], 0.62]];
const BRASS = [0.86, 0.66, 0.38, 0.014], GLASS = [0.016, 0.014, 0.014];

function Arcade(E, W) {
  const gl = E.gl, P = {}, V = Core.Venue(E, W), film = Core.Clip(E, 'frames'); E.program('hall', FULL, HALL); V.lens = [0.70, 0.394, 0.591, 1.6]; let hall, names, name, seal, crown, way = null, shape = null, body = null, list = []; const lamp = new Float32Array(12), tone = new Float32Array(12);
  P.build = async pause => { hall = await V.picture('arcade', { aniso: 4 }); await pause(); await film.load(); await pause(); if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('40px Caslon', '23D'), new Promise(r => setTimeout(r, 1500))]).catch(() => 0); P.clips = [film]; crown = P.crown = Core.Crown(E); await pause(); names = V.words(['2D', '3D'], 96, 'Caslon, serif', '#f3d9a4'); return P; };
  P.enter = () => film.near(); P.leave = () => film.run(false);
  /* the golden line: over the marble, up, and round the crown. Narrow screens show the crown a little higher, so the way is made anew when the shape changes */
  const draw = (at, size) => { const key = at.join() + size; if (shape === key) return; shape = key; const o = Core.Crown.outline(at, size), a = o[0], K = [[0.5, 0.9, 0.6], [0.95, 0.10, -2.4], [-0.55, 0.07, -5.0], [-1.55, 0.16, -7.4], [-2.05, 0.55, -9.3], [a[0] - 0.34, a[1] - 0.50, a[2]], [a[0] - 0.02, a[1] - 0.06, a[2]], a]; way = u => { if (u < D) return along(K.map((p, j) => [j / (K.length - 1), p.slice(0, 3)]), u / D)[0]; const x = (u - D) / (1 - D) * (o.length - 1), i = Math.min(o.length - 2, Math.floor(x)); return [0, 1, 2].map(k => mix(o[i][k], o[i + 1][k], x - i)); }; };
  P.come = { rest: 0.26, near: 0.10, settle: 0.34, end: 1.32, to: s => mix(0.26, 1, step(0.26, 1.16, s)), from: s => D * step(0.55, 1.18, s), power: s => 1 - step(1.08, 1.30, s), way: u => way(u) };
  P.pose = (F, c) => {
    const s = c.s, l = c.life, calm = E.quiet ? 0 : 1, [eye, at, tx] = along(WAY, s), tall = sat((1.15 - E.w / E.h) / 0.5); F.eye = eye.slice(); F.eye[0] += calm * 0.02 * Math.sin(l * 0.6); F.eye[1] += calm * 0.014 * Math.sin(l * 0.83 + 1); W.film.fit(tx, mix(0.90, 0.64, tall)); at[1] -= 0.30 * tall; F.fwd = unit(sub(at, F.eye)); W.film.around([0, 1.9, -10.5], -c.look[0] * 0.045, c.look[1] * 0.02);
    F.room = true; F.time = l; F.shift = [0, mix(-0.06, 0.16, tall)]; F.exposure = 1; F.bolt = [0, 1, 0, 0]; F.mood = [1, 1, 0, 0.4]; F.fx = { glow: 0, corners: 0.5, flash: 0, grain: 0.016 }; V.time = l; film.run(s < LEN - 0.3, c.dt); list = [];
    const C = [0, mix(1.92, 3.05, tall), -10.5], size = mix(0.90, 0.74, tall); draw(C, size);
    // the line draws, the gold takes its place, the strip closes to a ring and turns
    const solid = step(1.06, 1.30, s), bend = step(1.22, 1.95, s); crown.a = solid; crown.bend = bend; crown.spin = (bend * bend * (calm ? l * 0.42 : 0.35)) % (Math.PI * 2); crown.glow = 0.9 * (1 - step(1.1, 1.5, s)); body = solid > 0 ? crown.pane(C, size, { a: solid }) : null; if (body) list.push(body);
    if (solid > 0) list.push({ at: [C[0], C[1], C[2] - 0.5], w: 0.5, h: 0.3, kind: 2, grow: 2.3, round: 0, ink: [0.60, 0.36, 0.13], light: 0.34 * solid, mirror: 0 });
    // the six screens, lit one after the other: flat ones while it is flat, the others when it has become a thing
    for (let i = 0; i < 6; i++) { const side = i < 3 ? -1 : 1, j = i % 3, x = side * mix([2.72, 2.80, 2.74][j], [1.02, 1.24, 1.42][j], tall), z = mix([-8.0, -10.9, -14.2][j], [-9.4, -12.2, -15.6][j], tall), yaw = -side * mix(0.34, 0.20, tall), w = mix(0.74, 0.70, tall), h = w * 1.25, Y = 1.62, on = step(0, 0.22, s - (i < 3 ? 0.86 : 1.62) - j * 0.13), flick = calm && on > 0 && on < 1 ? 0.75 + 0.25 * Math.sin(on * 40) : 1, sn = Math.sin(yaw), cs = Math.cos(yaw), q = (up, d) => [x + sn * d, up, z + cs * d], foot = Y - h / 2 - 0.06;
      list.push({ at: q(foot / 2, -0.06), w: 0.034, h: foot, yaw, kind: 1, ink: [0.50, 0.37, 0.20], rim: [0.95, 0.74, 0.44, 0.006] }, { at: q(0.022, 0.10), w: 0.42, h: 0.34, yaw, tilt: -Math.PI / 2, kind: 1, ink: [0.34, 0.25, 0.13], rim: [0.95, 0.74, 0.44, 0.012], round: 0.17, mirror: 0 },
        { at: q(Y, 0), w: w + 0.11, h: h + 0.11, yaw, kind: 1, ink: GLASS, rim: BRASS, round: 0.02 }, { at: q(Y, 0.014), w, h, yaw, tex: film.tex, cut: [j / 3 + 0.002, i < 3 ? 0.002 : 0.502, (j + 1) / 3 - 0.002, i < 3 ? 0.498 : 0.998], round: 0.008, light: 0.90 * on * flick, sheen: 0.4 }, { at: q(foot - 0.14, 0.02), w: 0.25, h: 0.17, yaw, kind: 1, ink: [0.030, 0.024, 0.018], rim: BRASS, round: 0.012, mirror: 0.4 }, { at: q(foot - 0.14, 0.035), w: 0.15 * names.ratio, h: 0.15, yaw, kind: 3, tex: names.tex, cut: [0, side < 0 ? 0 : 0.5, 1, side < 0 ? 0.5 : 1], ink: [1, 1, 1], a: on, mirror: 0.4 }); }
    const L = (i, p, r, q, k) => { lamp.set([...p, r], i * 4); tone.set([q[0] * k, q[1] * k, q[2] * k, 0], i * 4); }; L(0, [-2.0, 1.5, -10.2], 0.22, film.tone, 0.9 * step(0.9, 1.3, s)); L(1, [0, 1.6, -10.4], 0.26, [1.0, 0.64, 0.28], 0.95 * solid); L(2, [2.0, 1.5, -10.2], 0.22, film.tone, 0.9 * step(1.66, 2.05, s));
  };
  const set = { on: true, draw: (pass, F) => { if (pass !== 'back') return; if (body) crown.draw(body, F); const u = E.use('hall'); E.bind('uPhoto', hall); V.look(u, F); { const b = Math.max(0, -F.eye[2] / 4.98), n = Math.floor(b); gl.uniform2f(u.uBay, n, step(0.62, 0.98, b - n)); } gl.uniform4fv(u.uLamp, lamp); gl.uniform4fv(u.uTone, tone); E.full(); V.panes(F, list, 0.42); } };
  P.sets = () => [set]; return P;
}
Core.PLACES.push({ id: 'animation', name: 'The arcade', set: 'arcade', len: LEN, land: STOP, tag: [[1.35, 2.6]], create: Arcade });
})();
