/* Smoke he walks out of. The film brings the thick smoke round him; here are the dark room it stands in, and the mist that carries the
   smoke on over the edge of the film: one sheet behind him, one in front of him, never over his face, and slowly gone when he leans on the car. */
(function () {
'use strict';
const { HEAD, FRAME } = Core;
const VS = HEAD + FRAME + `
layout(location=0) in vec2 aP; out vec2 vP; uniform vec4 uAt; // middle on the ground and depth of the sheet, half width
void main(){ vP = vec2(aP.x * uAt.w, mix(-0.55, 4.4, aP.y * 0.5 + 0.5)); gl_Position = uVP * vec4(uAt.x + vP.x, vP.y, uAt.z, 1.0); vP.x += uAt.x; }`;
const FS = HEAD + FRAME + `
in vec2 vP; out vec4 o; uniform sampler2D uNoise;
uniform vec4 uAt;
uniform vec4 uMan;   // his head, how far it is open (0..1, then 1..2: how thin it has become), how much smoke there is
uniform vec4 uLay;   // 1: in front of him, time, lamp of the car: place
uniform vec4 uShine;  // light of the lamp, of the street, 1 / size of the canvas
float fine(vec2 q, float t){ return texture(uNoise, q).r * 0.58 + texture(uNoise, q * 2.3 + vec2(0.31, 0.17) + t * vec2(0.008, -0.010)).r * 0.28 + texture(uNoise, q * 5.1 + vec2(0.73, 0.41) + t * vec2(0.014, -0.022)).r * 0.14; }
float rough(vec2 q, float t){ return texture(uNoise, q).r * 0.64 + texture(uNoise, q * 2.3 + vec2(0.31, 0.17) + t * vec2(0.008, -0.010)).r * 0.36; }
void main(){
  float t = uLay.y, front = uLay.x, op = min(uMan.z, 1.0), thin = max(uMan.z - 1.0, 0.0); vec2 p = vP, h = p - uMan.xy, w = (textureLod(uNoise, p * 0.050 + t * vec2(0.0035, -0.0050), 2.0).rg - 0.5);
  // where it hangs: a long bank round him, high behind and thin over his shoes, and a low layer along the road
  float side = h.x > 0.0 ? 0.30 : mix(0.40, 0.95, front); vec2 e = vec2(h.x * side, (h.y + 0.30) * (h.y > -0.30 ? 0.62 : 0.50)) + w * 0.5; float bank = exp(-dot(e, e) * 1.15), low = exp(-max(p.y, 0.0) * 2.7) * exp(-h.x * h.x * 0.022), legs = smoothstep(-1.65, -0.45, h.y);
  // it opens from the face outwards, in curls, not as a circle
  float big = textureLod(uNoise, p * 0.17 + t * vec2(0.010, -0.010), 1.5).r - 0.5, mid = textureLod(uNoise, p * 0.45 + w * 0.4 + t * vec2(0.020, -0.018), 1.0).r - 0.5, r = length(h * vec2(0.92, 0.66)) + big * 1.0 + mid * 0.55, R = op * 4.3 - 0.75, hole = smoothstep(R, R + 1.15, r);
  float keep = mix(1.0, front > 0.5 ? hole : mix(0.74, 1.0, hole), step(0.001, op)), want = bank * keep * mix(1.0, mix(0.16, 0.62, legs), front);
  // sheets of it, one behind the other: each hides a part of the next, and each gets less of the light
  vec2 lp = p - uLay.zw; float halo = exp(-dot(h * vec2(0.34, 0.42), h * vec2(0.34, 0.42))), lamp = uShine.x / (1.0 + dot(lp, lp) * 1.5), a = 0.0; vec3 k = vec3(0);
  for (int i = 0; i < 3; i++) { float f = float(i); vec2 q = p * vec2(0.115, 0.150) * (1.0 + f * 0.17) + w * (0.16 + 0.05 * f) + vec2(f * 0.37, f * 0.59) + t * vec2(0.0100 - 0.0035 * f, -0.0065 - 0.0015 * f);
    float n = fine(q, t), d = (smoothstep(0.66, 1.34, n + want * 0.78 - thin * 0.42) * 0.62 + smoothstep(0.52, 0.95, n + low * 0.20 - thin * 0.34) * low * 0.26) * (1.0 - thin * 0.55), up = rough(q + vec2(0.040, 0.062), t), to = rough(q + vec2(-0.050, -0.012), t);
    float s1 = clamp(0.48 + (n - up) * 2.1, 0.0, 1.0), s2 = clamp(0.48 + (n - to) * 2.1, 0.0, 1.0), deep = 1.0 - 0.13 * f;
    vec3 c = vec3(0.070, 0.080, 0.110) + vec3(0.115, 0.125, 0.155) * (0.35 + 0.65 * s1) * (0.45 + 0.55 * halo) + vec3(0.46, 0.365, 0.265) * s1 * halo * uShine.y * mix(0.95, 0.66, front) * deep + vec3(0.50, 0.52, 0.53) * s2 * lamp * deep;
    k += c * d * (1.0 - a); a += d * (1.0 - a); }
  { vec2 g = (h + vec2(-0.10, 0.35)) * vec2(0.95, 0.72); k += vec3(0.50, 0.47, 0.42) * exp(-dot(g, g)) * a * a * (0.72 + big * 0.9 + mid * 0.7) * uShine.y * mix(1.0, 0.10, front) * mix(1.0, 0.30, op); }
  k /= 1.0 + max(0.0, max(k.r, k.g) - 0.60); vec2 v = gl_FragCoord.xy * uShine.zw - 0.5; k *= 1.0 - dot(v, v) * 0.6;
  float m = uMan.w * smoothstep(1.0, 0.72, thin) * smoothstep(-0.52, 0.10, p.y) * smoothstep(4.35, 2.3, p.y) * smoothstep(uAt.w, uAt.w * 0.5, abs(p.x - uAt.x)); o = vec4(max(k, 0.0) * m, a * m);
}`;
/* the lights of the street go out: a dark room, and a floor that is a little lighter where the car stands (the room of the film) */
const ROOM_VS = HEAD + FRAME + `
layout(location=0) in vec2 aP; out vec3 vW; out vec2 vS; uniform vec4 uRoom; // 1: floor, how dark it is, middle of the floor
void main(){ vS = aP; vW = vec3(uRoom.z + aP.x * 30.0, 0.0, uRoom.w + aP.y * 30.0); gl_Position = uRoom.x > 0.5 ? uVP * vec4(vW, 1.0) : vec4(aP, 0.0, 1.0); }`;
const ROOM_FS = HEAD + FRAME + `
in vec3 vW; in vec2 vS; out vec4 o; uniform vec4 uRoom; uniform sampler2D uNoise;
void main(){ vec3 c; float a = uRoom.y;
  if (uRoom.x > 0.5) { vec2 d = (vW.xz - uRoom.zw) * vec2(0.36, 0.46); float n = texture(uNoise, vW.xz * vec2(0.9, 1.7)).r - 0.5, k = exp(-dot(d, d)); c = vec3(0.238, 0.252, 0.244) * k * (1.0 + 0.22 * n) + vec3(0.040, 0.045, 0.052); a *= smoothstep(-16.0, -8.5, vW.z); }
  else { vec2 d = (vS - vec2(-0.02, 0.10)) * vec2(0.95, 1.25); c = mix(vec3(0.020, 0.024, 0.032), vec3(0.098, 0.116, 0.142), exp(-dot(d, d) * 2.2)); }
  c += (still(gl_FragCoord.xy) - 0.5) * 0.012; o = vec4(max(c, 0.0) * a, a); }`;
/* S.man: [x, y] of his head in the world, S.open 0..1 and then to 2 until it is gone, S.show 0..1, S.z depth of his body, S.lamp [x, y] */
Core.Smoke = E => {
  const gl = E.gl, S = { man: [1, 1.7], open: 0, show: 0, z: -3.9, x: 0.8, lamp: [0, 0.7], glow: [0, 1], time: 0, dark: 0, room: [0.3, -4.3], over: 1 }; let quad = null; E.program('smoke', VS, FS); E.program('room', ROOM_VS, ROOM_FS);
  E.program('mist', Core.FULL, HEAD + FRAME + `in vec2 vP; out vec4 o; uniform sampler2D uTex; void main(){ o = texture(uTex, vP); o.rgb = max(o.rgb + (still(gl_FragCoord.xy) - 0.5) / 160.0 * o.a, 0.0); }`);
  /* mist is soft: it is painted small, one sheet per picture in turn, and laid over the scene large */
  const small = [null, null]; let turn = 0;
  S.draw = pass => { if ((S.show < 0.004 && S.dark < 0.004) || (pass !== 'back' && pass !== 'front')) return; quad = quad || E.mesh(new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1]), 8, [[0, 2, gl.FLOAT, false, 0]]);
    if (pass === 'back' && S.dark > 0.004) { const r = E.use('room'); gl.disable(gl.CULL_FACE); for (const k of [0, 1]) { gl.uniform4f(r.uRoom, k, S.dark, S.room[0], S.room[1]); quad.draw(); } } if (S.show < 0.004) { small.fresh = true; return; }
    const fr = pass === 'front' ? 1 : 0, w = Math.min(384, Math.round(E.w / 2.5)), h = Math.max(8, Math.round(w * E.h / E.w)); let m = small[fr]; if (!m || m.w !== w || m.h !== h) { if (m) { gl.deleteFramebuffer(m.f); gl.deleteTexture(m.c[0]); } m = small[fr] = E.target(w, h, [E.tex(w, h, gl.RGBA16F, gl.LINEAR, gl.CLAMP_TO_EDGE)]); m.seen = false; }
    if (!fr) turn++; const cull = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE);
    if (!m.seen || small.fresh || turn % 2 === fr) { m.seen = true; if (fr) small.fresh = false; E.to(m); gl.disable(gl.BLEND); const u = E.use('smoke'); gl.uniform4f(u.uAt, S.x, 0, S.z - (fr ? 0 : 0.7), 8); gl.uniform4f(u.uMan, S.man[0], S.man[1], S.open, S.show * (fr ? S.over : 1)); gl.uniform4f(u.uLay, fr, S.time + (fr ? 0 : 37), S.lamp[0], S.lamp[1]); gl.uniform4f(u.uShine, S.glow[0], S.glow[1], 1 / w, 1 / h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); quad.draw(); E.to(null); gl.enable(gl.BLEND); }
    E.bind('uTex', m.c[0]); E.use('mist'); E.full(); if (cull) gl.enable(gl.CULL_FACE); };
  return S;
};
})();
