/* UI/UX: a pool on a roof high above the night city. His screens from Behance hover over the black water: first a desktop and a tablet, then five phones come up out of the pool, from wireframe to finished app. */
(function () {
'use strict';
const { HEAD, FRAME, FULL, LENS, M } = Core, { mix, sat, step, along, unit, sub } = M;
const ROOF = HEAD + FRAME + LENS + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uPhoto, uA, uB, uNoise; uniform vec4 uStir[5]; uniform vec4 uTone[2]; uniform float uFlash; // rings in the water: place, strength, age | light of the screens: place, reach | colour
const float EDGE = 22.8, SIDE = 20.0;
vec3 pic(vec2 q, float l){ return textureLod(uPhoto, turn(q), l).rgb; }
/* the city far away, the lit edge of the pool, the gardens left and right */
vec3 sight(vec3 e, vec3 d, float deck){ float iz = max(-d.z, 1e-3), t; vec3 P, c; vec2 q = away(d); float up = smoothstep(0.02, 0.42, -q.y); if (q.y < 0.0) q.y = 0.16 * (1.0 - exp(q.y / 0.16)); c = textureLod(uB, turn(vec2(q.x, min(q.y, 0.72)) * vec2(1.0, 1.366)), max(0.0, uFine.x - 0.32)).rgb; c = mix(c, vec3(0.010, 0.016, 0.034), up * 0.85); /* above the photo the night goes on */ c += uFlash * vec3(0.45, 0.58, 1.0) * (0.05 + 1.1 * dot(c, vec3(0.33)));
  t = (EDGE + e.z) / iz; P = e + d * t; q = onto(P); float k = textureLod(uA, turn(q), 0.0).g * step(0.0, P.y); if (k > 0.0) c = mix(c, pic(q, fine(iz * t, EDGE)), k);
  t = (SIDE + e.z) / iz; P = e + d * t; q = onto(P); k = textureLod(uA, turn(q), 0.0).r * step(-deck, P.y) * step(0.0, q.y); if (k > 0.0) c = mix(c, pic(q, fine(iz * t, SIDE)), k); return c; }
void main(){ vec4 B = uIVP * vec4(vP * 2.0 - 1.0, 1.0, 1.0); vec3 e = uEye.xyz, d = normalize(B.xyz / B.w - e), c; float iz = max(-d.z, 1e-3), t = -e.y / min(d.y, -1e-5); vec3 P = e + d * t; vec2 q = onto(e + d * (SIDE + e.z) / iz); float deck = textureLod(uA, turn(q), 0.0).r * step(q.y, 1.0);
  if (d.y > -1e-5 || P.z < -EDGE || deck > 0.5) c = sight(e, d, 0.7);
  else { vec2 w = P.xz; float s = uFine.y, calm = exp(-t * 0.035); vec2 n = (textureLod(uNoise, w * vec2(0.10, 0.045) + s * vec2(0.006, 0.010), 1.0).rg - 0.5) * 0.030 + (textureLod(uNoise, w * vec2(0.37, 0.16) - s * vec2(0.013, 0.008), 1.0).gb - 0.5) * 0.020 * calm; for (int i = 0; i < 5; i++) { vec2 v = w - uStir[i].xy; float r = length(v) + 1e-3, a = uStir[i].w; n += v / r * sin(r * 11.0 - a * 7.0) * exp(-r * 0.9 - a * 0.5) * smoothstep(a * 2.2 + 0.6, a * 1.6, r) * uStir[i].z * 0.07; }
    vec3 R = reflect(d, normalize(vec3(n.x, 1.0, n.y))); R.y = max(R.y, 0.004); float f = 0.10 + 0.72 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0); c = sight(P, R, 0.0) * f + vec3(0.006, 0.010, 0.017); vec3 g = vec3(0.0); g += uTone[1].rgb / (1.0 + dot(P - uTone[0].xyz, P - uTone[0].xyz) * uTone[0].w); c = over(c, g * (0.05 + 0.9 * c)); }
  o = vec4(done(c), 1.0); }`;
const LEN = 2.6, STOP = 1.75;
const WAY = [[0, [-1.9, 2.7, 0.5], [0.4, 2.2, -14], 0.74], [1.0, [-0.5, 1.95, 0.1], [0, 2.05, -12], 0.70], [STOP, [0, 1.72, -0.1], [0, 1.95, -12], 0.68], [LEN, [0.3, 3.3, -1.5], [0, 3.4, -14], 0.66]];
/* the skyline, from the left: picture, place along the water, width, how high it floats (and the same for narrow screens: two rows) */
const ROW = [['tel', 0, -4.42, 0.76, 0.16], ['tel', 1, -3.50, 0.76, 0.34], ['tab', 0, -1.90, 2.02, 0.20], ['big', 0, 1.06, 3.30, 0.26], ['tel', 2, 3.34, 0.76, 0.34], ['tel', 3, 4.24, 0.76, 0.22], ['tel', 4, 5.14, 0.76, 0.12]];
const TALL = [['tel', 0, -1.56, 0.66, 0.16], ['tel', 1, -0.78, 0.66, 0.16], ['tab', 0, -0.98, 1.55, 2.02], ['big', 0, 0.0, 2.75, 3.42], ['tel', 2, 0.0, 0.66, 0.16], ['tel', 3, 0.78, 0.66, 0.16], ['tel', 4, 1.56, 0.66, 0.16]];

function Roof(E, W) {
  const gl = E.gl, P = {}, V = Core.Venue(E, W); E.program('roof', FULL, ROOF); V.lens = [0.70, 0.394, 0.549, 1.6]; V.water = 1; let photo, mask, far, big, tab, tel, list = [], flash = 0; const stir = new Float32Array(20), tone = new Float32Array(8), bolt = { from: [-60, 190, -420], glow: 0, reach: 0 };
  P.build = async pause => { photo = await V.picture('pool', { aniso: 4 }); await pause(); mask = await V.picture('pool-mask', {}); far = await V.picture('pool-far', { aniso: 4 }); await pause(); big = await V.picture('desktop'); await pause(); tab = await V.picture('tablet'); tel = await V.picture('phones'); return P; };
  const STEEL = [0.30, 0.31, 0.34], RIM = [0.62, 0.62, 0.66, 0.010], GLASS = [0.012, 0.013, 0.018];
  /* a long page under a window: it rests, glides down, rests, glides up again */
  const roll = (t, T) => { const u = (t / T) % 1; return u < 0.5 ? step(0.10, 0.44, u) : 1 - step(0.60, 0.94, u); };
  /* the golden line: over the water from left to right, past every screen, and on between the towers */
  const TO = [[0, [-1.2, 0.05, -2]], [0.22, [-3.4, 0.05, -5.5]], [0.40, [-5.2, 0.05, -9.2]], [0.52, [-4.2, 0.05, -12.4]], [0.74, [0.9, 0.05, -13.0]], [0.90, [5.0, 0.05, -12.4]], [1, [8.4, 0.3, -13.4]]];
  P.come = { rest: 0.50, near: 0.12, settle: 0.34, end: 1.5, to: s => mix(0.50, 1, step(0.34, 1.14, s)), from: s => step(0.56, 1.45, s), way: u => along(TO, u)[0] };
  P.pose = (F, c) => {
    const s = c.s, l = c.life, calm = E.quiet ? 0 : 1, [eye, at, tx] = along(WAY, s); F.eye = eye.slice(); F.eye[0] += calm * 0.03 * Math.sin(l * 0.45); F.eye[1] += calm * 0.02 * Math.sin(l * 0.7 + 1); W.film.fit(Math.min(tx, 0.69 * 1.7778 / Math.max(1.7778, E.w / E.h)), E.w / E.h < 1 ? 0.30 : 0.80); F.fwd = unit(sub(at, F.eye)); W.film.around([0, 1.8, -10], -c.look[0] * 0.05, c.look[1] * 0.02);
    const tall = E.w / E.h < 1; F.room = true; F.time = l; F.shift = [0, tall ? 0.20 : -0.13]; F.exposure = 1; F.bolt = [0, 1, 0, 0]; F.mood = [1, 1, 0, 0.4]; F.fx = { glow: 0, corners: 0.5, flash: 0, grain: 0.016 }; V.time = calm ? l : 3; flash = W.film.weather([bolt], c, 0.7); F.bolt[3] = 0; list = [];
    const bob = i => calm * 0.016 * Math.sin(l * 0.7 + i * 1.3);
    // one after the other they come up where the golden line runs past, each dark at first, then lit
    for (let i = 0; i < 7; i++) { const [what, n, x, w, lift] = (tall ? TALL : ROW)[i], t0 = 0.50 + i * 0.10, k = step(t0, t0 + 0.58, s), up = 1 - (1 - k) * (1 - k), on = step(t0 + 0.30, t0 + 0.55, s); if (k <= 0) continue; const o = { yaw: -x * 0.040, light: 0.93 * on, sheen: 0.55, rim: RIM, ink: GLASS }; let h;
      if (what === 'big') { h = w * 0.62; const win = 1400 * 0.62 / 2241, v = (1 - win) * 0.62 * (calm ? roll(l, 30) : 0.0); Object.assign(o, { tex: big, cut: [0, v, 1, v + win], round: 0.085, edge: 0.055, thick: 0.08, side: STEEL }); }
      else if (what === 'tab') { h = w * 0.74; const win = 1100 * 0.74 / 2153, v = (1 - win) * 0.34 * (calm ? roll(l + 8, 28) : 0); Object.assign(o, { tex: tab, cut: [0, v, 1, v + win], round: 0.085, edge: 0.055, thick: 0.06, side: STEEL }); }
      else { h = w * 2.1625; Object.assign(o, { tex: tel, cut: [n / 5 + 0.0008, 0, (n + 1) / 5 - 0.0008, 1], round: 0.118, edge: 0.032, thick: 0.07, side: [0.34, 0.31, 0.27], rim: [0.78, 0.66, 0.48, 0.010] }); const q = n, going = k > 0.01 && k < 0.99; stir[q * 4] = x; stir[q * 4 + 1] = -13.4; if (going) { stir[q * 4 + 2] = Math.min(1, stir[q * 4 + 2] + c.dt * 4); stir[q * 4 + 3] = 0.15; } else { stir[q * 4 + 3] += c.dt; stir[q * 4 + 2] *= Math.exp(-c.dt * 0.55); } if (!calm) stir[q * 4 + 2] = 0; }
      const y = lift + h / 2 + bob(i) * k; list.push(Object.assign(o, { at: [x, mix(-h * 0.56, y, up), -13.4 + 0.030 * x * x], w, h })); }
    { const g = step(0.7, 1.5, s); tone.set([0, 1.4, -10.9, 0.16, 0.36 * g, 0.40 * g, 0.48 * g, 0]); }
  };
  const set = { on: true, draw: (pass, F) => { if (pass !== 'back') return; const u = E.use('roof'); E.bind('uPhoto', photo); E.bind('uA', mask); E.bind('uB', far); V.look(u, F); gl.uniform4fv(u.uStir, stir); gl.uniform4fv(u.uTone, tone); gl.uniform1f(u.uFlash, flash); E.full(); V.panes(F, list, 0.50); } };
  P.sets = () => [set]; return P;
}
Core.PLACES.push({ id: 'ui-ux-design', name: 'The roof', set: 'roof', len: LEN, land: STOP, tag: [[1.25, 2.25]], create: Roof });
})();
