/* The street behind the car: one large picture of a city after the rain (tools/next/plaza.py), laid over the distances that were measured in it, so that it stands in depth when the camera moves.
   The clouds drift, lightning lights them from inside, the windows wake one house after the other, and the wet road mirrors whatever stands on it. */
(function () {
'use strict';
const { HEAD, FRAME, FULL } = Core;
const ROOM = `
uniform sampler2D uA, uC; uniform vec4 uCam; // half widths of the picture, its horizon, height it was taken from
const vec3 O = vec3(0.0, 1.3, 2.1); vec2 turn(vec2 q){ q.x = abs(mod(q.x + 1.0, 2.0) - 1.0); if (q.y > 1.0) q.y = 2.0 - q.y; return q; } // beyond its edges the picture goes on in a mirror
/* nearer than the picture shows, the road repeats itself: folded at its front edge, in metres, so nothing gets stretched */
vec2 road(vec3 P){ vec3 q = P - O; float z = -q.z, b = O.y / (2.0 * uCam.y * (1.0 - uCam.z)) * 1.02; if (z < b) z = 2.0 * b - z; z = max(z, 0.05); float x = q.x / z / (2.0 * uCam.x); return vec2(0.5 + x, uCam.z - q.y / z / (2.0 * uCam.y)); }
vec2 onto(vec3 P){ vec3 q = P - O; float z = max(0.05, -q.z); return vec2(0.5 + q.x / z / (2.0 * uCam.x), uCam.z - q.y / z / (2.0 * uCam.y)); }
float deep(vec2 q){ q = turn(q); return exp2(textureLod(uC, (clamp(q, 0.0, 1.0) * vec2(136.0, 77.0) + 0.5) / vec2(137.0, 78.0), 0.0).r); }
/* which part of the picture one look meets: x, y in the picture, distance, 0 house 1 ground */
vec4 meets(vec3 e, vec3 d){ float z = 70.0, t = 0.0; vec2 q = vec2(0); for (int i = 0; i < 4; i++) { t = (O.z - z - e.z) / min(d.z, -1e-3); q = onto(e + d * t); z = deep(q); } if (d.y < -1e-4) { float g = -e.y / d.y; vec3 G = e + d * g; vec2 r = road(G); if (O.z - G.z < 4.5 || O.z - G.z < deep(r)) return vec4(r, g, 1.0); } return vec4(q, t, 0.0); }
vec3 look(vec2 p){ vec4 a = uIVP * vec4(p * 2.0 - 1.0, 1.0, 1.0); return normalize(a.xyz / a.w - uEye.xyz); }`;
/* into the picture of light: only how far everything is, so that houses hide the lightning */
const DEEP = HEAD + FRAME + ROOM + `in vec2 vP; layout(location=0) out vec4 o; void main(){ vec3 d = look(vP); vec4 m = meets(uEye.xyz, d); o = vec4(0, 0, 0, 1); float a = m.w > 0.5 ? 1.0 : m.y < 0.0 ? 0.0 : textureLod(uA, turn(m.xy), 1.0).a; if (a < 0.5) { gl_FragDepth = 1.0; return; } vec4 c = uVP * vec4(uEye.xyz + d * m.z, 1.0); gl_FragDepth = clamp(c.z / c.w * 0.5 + 0.5, 0.0, 1.0); }`;
const VIEW = HEAD + FRAME + ROOM + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uB, uNoise, uMirror, uDepth;
uniform vec4 uLit;   // the lamps of the city: how far they are on, how bright the night itself is, darkness at the side, where it begins
uniform vec4 uPix;   // 1 / canvas, corners, grain
uniform vec4 uSpot, uSpotB, uMan; // shade under the car: centre, length, width | its direction, strength | under him: x, z, size, strength
uniform vec4 uLamp;  // headlights: place on the road, strength
vec3 warm(vec3 c, float on, float night){ float b = c.b, w = clamp((c.r - c.b) * 2.6, 0.0, 1.0); vec3 off = vec3(0.62, 0.80, 1.16) * b / (1.0 + 1.7 * b * (0.4 + w)) * night; return mix(off, c, on); }
float wake(vec2 q, float d){ float n = h21(floor(q * vec2(46.0, 34.0))); return clamp(uLit.x * 1.7 - 0.55 * n - 0.15 * smoothstep(20.0, 200.0, d), 0.0, 1.0); }
void main(){
  vec3 d = look(vP), e = uEye.xyz; vec4 m = meets(e, d); float T = uEye.w, flash = uBolt.w; vec3 c; float dist = m.z;
  if (m.w > 0.5) { // the wet road
    vec3 P = e + d * m.z; vec2 w = P.xz; float near = smoothstep(26.0, 3.0, dist);
    vec3 n1 = texture(uNoise, w * 0.21).rgb, n2 = texture(uNoise, w * 0.83 + 0.3).rgb; float pool = smoothstep(0.40, 0.62, textureLod(uNoise, w * 0.061 + 0.2, 1.0).g + 0.10 * (n1.r - 0.5)); vec2 rip = (n1.xy - 0.5) * 0.5 + (n2.xy - 0.5) * 0.5; rip *= mix(1.0, 0.25, pool) * 0.5;
    { vec2 g = w * 2.3, c0 = floor(g); for (int i = 0; i < 2; i++) { vec2 k = c0 + float(i) * 17.0; float h = h21(k), t = fract(T * (0.5 + 0.4 * h) + h * 7.0); vec2 r = fract(g) - 0.5 - (vec2(h21(k + 3.0), h21(k + 9.0)) - 0.5) * 0.5; float l = length(r), a = sin((l - t * 0.5) * 46.0) * exp(-abs(l - t * 0.5) * 26.0) * (1.0 - t); rip += r / max(l, 0.02) * a * 0.55 * near * uMood.y; } }
    vec2 q = m.xy + rip * vec2(0.010, 0.030) * near; c = textureLod(uA, turn(q), min(1.6, log2(1.0 + 1.3 * length(fwidth(m.xy) * vec2(textureSize(uA, 0))) * 0.7))).rgb; float k = wake(m.xy, 60.0); c = warm(c, uLit.x, uLit.y); c *= mix(0.86, 1.12, n2.b) * mix(0.90, 1.08, n1.b);
    // the shade of what stands here
    vec2 u = w - uSpot.xy; u = vec2(u.x * uSpotB.x + u.y * uSpotB.y, u.y * uSpotB.x - u.x * uSpotB.y); float sh = uSpotB.z * exp(-pow(max(0.0, abs(u.x) - uSpot.z * 0.62) / 0.34, 2.0) - pow(u.y / uSpot.w, 2.0) * 1.3), v = uMan.w * exp(-dot((w - uMan.xy) * vec2(1.0, 1.7), (w - uMan.xy) * vec2(1.0, 1.7)) / (uMan.z * uMan.z)); c *= (1.0 - 0.90 * sh) * (1.0 - 0.72 * v);
    // and its mirror picture
    float j = still(gl_FragCoord.xy), fr = 0.10 + 0.90 * pow(1.0 - max(0.0, -d.y), 5.0); vec3 r = vec3(0); for (int i = 0; i < 3; i++) { float t = (float(i) + j) / 3.0; r += min(textureLod(uMirror, clamp(vP + rip * vec2(0.05, 0.11) - vec2((fract(j * 7.0 + float(i) * 0.61) - 0.5) * 0.008, t * t * 0.045) * (1.3 - pool), 0.002, 0.998), 0.8 + t * 1.5).rgb, vec3(6.0)); } c += film(min(r / 3.0 * fr, vec3(0.26)) * mix(0.75, 1.25, pool));
    { vec2 g = (w - uLamp.xy) * vec2(1.0, 0.55); c += vec3(1.0, 0.93, 0.80) * uLamp.z * (0.10 * exp(-dot(g, g) * 0.55) + 0.07 * exp(-dot(g, g) * 0.10)) * (0.5 + 1.0 * n2.r); } c = min(c, vec3(1.0));
    c *= 1.0 + flash * vec3(0.9, 1.05, 1.35) * (0.35 + 0.65 * pool);
  } else {
    // the sky: clouds that go on forming while they move
    vec2 s = onto(e + d * (4000.0 / max(0.05, -d.z))), a = vec2(0.0); { /* above its upper edge the sky goes on folded, pushed sideways so that nobody sees the fold */ float up = max(0.0, -s.y) / 0.7147; s.x += 0.75 * up; s.y = up > 0.0 ? 0.55 - abs(mod(up, 1.10) - 0.55) : s.y / 0.7147; } float sl = T * 0.018; vec3 sky = vec3(0); for (int i = 0; i < 2; i++) { float f = fract(sl + float(i) * 0.5), g = 1.0 - abs(2.0 * f - 1.0); vec2 b = (textureLod(uNoise, s * vec2(0.55, 0.42) + float(i) * 0.37, 2.0).rg - 0.5) * 0.11; vec2 q = s + (vec2(0.060, 0.008) + b) * (f - 0.5); q.x = abs(mod(q.x + 1.0, 2.0) - 1.0); sky += texture(uB, clamp(q, 0.001, 0.999)).rgb * g; }
    float l = dot(sky, vec3(0.3, 0.5, 0.2)); sky = mix(sky, sky * vec3(0.80, 0.92, 1.18), 0.5) * mix(0.62, 1.0, uLit.y) * 1.06; { float c0 = max(0.0, dot(d, normalize(uBolt.xyz))); sky += flash * (vec3(0.50, 0.62, 1.0) * (0.10 + 1.5 * l) * (0.22 + 0.78 * pow(c0, 14.0)) + vec3(0.60, 0.70, 1.0) * 0.35 * pow(c0, 120.0)); }
    c = sky; if (m.y > 0.0) { vec2 q = turn(m.xy); vec2 g = fwidth(m.xy) * vec2(textureSize(uA, 0)); vec4 h = textureLod(uA, q, clamp(log2(max(1e-3, min(g.x, g.y))), 0.0, 1.0)); float k = wake(m.xy, dist); vec3 b = h.rgb; { float i = h21(floor(q * vec2(340.0, 230.0))); b *= 1.0 + 0.10 * step(0.965, i) * sin(T * (0.6 + i) + i * 90.0) * smoothstep(0.25, 0.6, b.r - b.b); } b = warm(b, k, uLit.y); b += flash * vec3(0.55, 0.68, 1.0) * (0.05 + 0.55 * dot(b, vec3(0.33))); c = mix(c, b, h.a); }
  }
  // the dark side: there the lamps are still off, and he comes out of it
  { float s = vP.x + 0.05 * (textureLod(uNoise, vec2(vP.y * 0.5, 0.3), 3.0).r - 0.5), x = smoothstep(uLit.w - 0.30, uLit.w - 0.005, s); x = mix(x * x, x, 0.35); x = max(x, smoothstep(uLit.w - 0.05, uLit.w - 0.005, vP.x)) * (1.0 - 0.10 * smoothstep(uLit.w + 0.02, uLit.w + 0.22, vP.x)); c *= 1.0 - uLit.z * x; }
  c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); vec2 v = vP - 0.5; c *= 1.0 - dot(v, v) * uPix.z; float L = dot(c, vec3(0.30, 0.59, 0.11)); c += (still(gl_FragCoord.xy + 17.0 * mod(uFrame.x, 7.0)) - 0.5) * (uPix.w * (0.35 + 0.65 * sqrt(max(L, 0.0))) + 1.0 / 255.0);
  // what flies in front of it (the pen) hides it
  { float z = lin(texture(uDepth, vP).r), h = dot(uFwd.xyz, d) * dist; c *= 1.0 - step(z, min(h * 0.82, 11.0)) * step(0.02, h); }
  o = vec4(max(c, 0.0), 0.0); }`;
const HALO = HEAD + FRAME + `in vec2 vP; layout(location=0) out vec4 o; uniform vec4 uAt, uInk; void main(){ vec2 p = (vP - uAt.xy) * vec2(uAt.w, 1.0) / uAt.z; float r = length(p), a = 0.55 * exp(-r * r * 9.0) + 0.16 * exp(-r * 2.6) + 0.20 * exp(-abs(p.y) * 46.0 - abs(p.x) * 1.5); vec3 c = uInk.rgb * a * uInk.a; o = vec4(max(vec3(0), c - 0.002), 0.0); }`;

Core.Plaza = E => {
  const gl = E.gl, D = window.PLAZA, S = { on: true, lit: 1, night: 1, side: 0, edge: 0.8, spot: [0, 0, 0, 1], spotB: [1, 0, 0, 0], man: [0, 0, 0.5, 0], lamp: [0, 0, 0], halos: [], city: null }; let sky = null, far = null;
  E.program('deep', FULL, DEEP); E.program('street', FULL, VIEW); E.program('halo2', FULL, HALO);
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
  S.load = async () => { const [a, b] = await Promise.all([load('img/hero/city.webp'), load('img/hero/sky.webp')]); S.city = E.image(a, { aniso: 8, fit: true }); sky = E.image(b, {});
    const s = atob(D.z), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const q = new Uint16Array(u.buffer), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] / 4096; far = gl.createTexture(); E.bind('uC', far); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, D.nx + 1, D.ny + 1, 0, gl.RED, gl.FLOAT, f); E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return S; };
  const base = u => { E.bind('uA', S.city); E.bind('uC', far); gl.uniform4f(u.uCam, D.tx, D.ty, D.sky, D.eye); };
  S.draw = (pass, F) => { if (!S.city) return;
    if (pass === 'main') { const cf = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.ALWAYS); base(E.use('deep')); E.full(); gl.depthFunc(gl.LEQUAL); if (cf) gl.enable(gl.CULL_FACE); return; }
    if (pass === 'back') { const u = E.use('street'); base(u); E.bind('uB', sky); gl.uniform4f(u.uLit, S.lit, S.night, S.side, S.edge); gl.uniform4f(u.uPix, 1 / E.w, 1 / E.h, F.fx.corners, F.fx.grain); gl.uniform4fv(u.uSpot, S.spot); gl.uniform4fv(u.uSpotB, S.spotB); gl.uniform4fv(u.uMan, S.man); gl.uniform4f(u.uLamp, S.lamp[0], S.lamp[1], S.lamp[2], 0); E.full(); return; }
    if (pass === 'front') for (const h of S.halos) { if (h.k < 0.004) continue; const s = E.screen(h.p); if (s[2] <= 0.1) continue; const u = E.use('halo2'); gl.uniform4f(u.uAt, s[0], s[1], h.r / (s[2] * F.ty * 2), E.w / E.h); gl.uniform4f(u.uInk, ...h.c, h.k); E.full(); } };
  return S;
};
})();
