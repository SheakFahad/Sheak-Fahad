/* The city: stone, brick, glass and wet road under a storm. Buildings come from kit.js, their light from light-*.js. */
(function () {
'use strict';
const { HEAD, FRAME, LIGHTS, FULL, M, Kit } = Core;

/* ---- what every surface may ask for ---- */
const WORLD = LIGHTS + `
uniform sampler2D uNoise; uniform vec3 uWarm;
/* the golden wave wakes the lights of the city as it passes */
float awake(vec3 P){ return uMood.x * (1.0 - smoothstep(uWave.w - 9.0, uWave.w, distance(P, uWave.xyz))); }
/* a cheap picture of the surroundings, for reflections */
vec3 env(vec3 R, float r){ float k = 0.25 + r; vec3 c = mix(vec3(0.050, 0.036, 0.022) * uMood.x, uSkyC.rgb, smoothstep(-k, k + 0.25, R.y)); float b = smoothstep(0.0, 0.15, R.y) * smoothstep(0.62, 0.40, R.y) * (1.0 - r); if (b > 0.01) { vec2 q = vec2(atan(R.x, R.z) * 5.0, R.y * 9.0); vec2 f = abs(fract(q) - 0.5); c += uWarm * 0.55 * uMood.x * b * step(0.45, h21(floor(q))) * smoothstep(0.34, 0.22, f.x) * smoothstep(0.42, 0.34, f.y); } return c + vec3(0.40, 0.50, 0.72) * uBolt.w * (0.35 + 0.65 * max(0.0, dot(R, uBolt.xyz))) * smoothstep(-0.1, 0.4, R.y); }
`;

/* ---- buildings ---- */
const STONE_VS = HEAD + FRAME + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aL; layout(location=3) in vec2 aQ; layout(location=4) in vec4 aM;
layout(location=5) in vec4 iP; layout(location=6) in vec4 iS; // place, turn | seed, width, bend at the left end, at the right end
out vec3 vW; out vec3 vO; out vec3 vN; out vec2 vL; out vec2 vQ; flat out vec4 vM; flat out vec4 vS; flat out vec3 vF; uniform mat4 uBase;
void main(){ float c = cos(iP.w), s = sin(iP.w); vec3 p = aP; p.x *= iS.y * (1.0 + p.z * (p.x < 0.0 ? iS.z : iS.w)); vW = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + iP.xyz; vec3 n = normalize(vec3(aN.x / iS.y, aN.yz)); vN = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); vO = aP; vL = aL; vQ = aQ / 256.0 * vec2(iS.y, 1.0); vM = aM; vS = iS; vF = aN; vW = (uBase * vec4(vW, 1.0)).xyz; vN = mat3(uBase) * vN; gl_Position = uVP * vec4(vW, 1.0); }`;
const STONE_FS = HEAD + FRAME + WORLD + `
in vec3 vW; in vec3 vO; in vec3 vN; in vec2 vL; in vec2 vQ; flat in vec4 vM; flat in vec4 vS; flat in vec3 vF; layout(location=0) out vec4 o;
uniform sampler2D uA; // sky seen, own light
uniform vec4 uKind;   // full strength of the own light, fine detail, rows of lit windows, wet
uniform vec4 uMake;   // a building being made: height of the clay, height of the real thing, strength of the golden lines, 1: switched on
float cut(float x, float w){ float d = abs(fract(x + 0.5) - 0.5), f = fwidth(x) + 1e-5; return clamp((w - d) / f + 0.5, 0.0, 1.0) * min(1.0, 2.5 * w / f + 0.2); }
/* a real room behind the glass: walls, ceiling, floor, a lamp, curtains */
vec3 room(vec2 q, vec2 s, vec3 d, float id, float on){
  vec3 h = h31(id * 0.137 + 3.1); float deep = 3.2 + 2.0 * h.x; vec2 lo = vec2(-0.5, -0.55), hi = s + vec2(0.5, 0.45); vec3 iv = 1.0 / (abs(d) + 1e-4); float tx = (d.x > 0.0 ? hi.x - q.x : q.x - lo.x) * iv.x, ty = (d.y > 0.0 ? hi.y - q.y : q.y - lo.y) * iv.y, tz = deep * iv.z, t = min(tx, min(ty, tz)); vec3 p = vec3(q, 0.0) + d * t, lamp = vec3(s.x * (0.3 + 0.4 * h.y), hi.y - 0.55, deep * 0.5);
  vec3 wall = mix(vec3(0.62, 0.50, 0.36), mix(vec3(0.34, 0.42, 0.40), vec3(0.55, 0.30, 0.22), step(0.5, h.z)), step(0.62, h.y)), c = wall; float dl = distance(p, lamp);
  if (t == tz) { vec2 f = abs((p.xy - vec2(s.x * (0.25 + 0.5 * h.z), s.y * 0.62)) / vec2(0.42, 0.30)); float m = max(f.x, f.y); c = m < 1.0 ? (m > 0.86 ? vec3(0.45, 0.32, 0.12) : h31(id + floor(p.x * 3.0)) * 0.45) : wall; if (p.y < s.y * 0.30) c = mix(c, vec3(0.14, 0.09, 0.06), step(0.25, h21(vec2(floor(p.x * 1.6), id)))); }
  else if (t == ty) c = d.y > 0.0 ? vec3(0.85, 0.80, 0.72) : vec3(0.16, 0.10, 0.07);
  vec3 tint = mix(vec3(1.0, 0.60, 0.28), vec3(1.0, 0.80, 0.56), h.x * h.x); vec3 r = c * tint * (0.35 / (0.30 + dl * dl) + 0.10) + tint * 2.2 * smoothstep(0.16, 0.05, length(cross(vec3(q, 0.0) - lamp, normalize(d))) ); r *= on;
  float cw = s.x * (0.10 + 0.22 * h.z), cu = min(q.x, s.x - q.x); if (h.y > 0.25 && cu < cw) { float f = 0.55 + 0.45 * sin(q.x * 46.0 + sin(q.y * 1.3) * 0.8); r = mix(vec3(0.75, 0.62, 0.46), vec3(0.45, 0.10, 0.08), step(0.7, h.x)) * tint * (0.05 + 0.17 * f) * on; } if (h.z > 0.80) r = mix(r, tint * vec3(0.30, 0.26, 0.20) * on * (0.85 + 0.15 * sin(q.y * 95.0)), step(s.y * (0.25 + 0.5 * h.x), q.y)); return r;
}
/* a shop at night: bright back wall, spots in the ceiling, things on plinths */
vec3 shop(vec2 q, vec2 s, vec3 d, float id, float on){
  vec3 h = h31(id * 0.31 + 9.7); float deep = 3.0; vec3 iv = 1.0 / (abs(d) + 1e-4); float tx = (d.x > 0.0 ? s.x + 0.2 - q.x : q.x + 0.2) * iv.x, ty = (d.y > 0.0 ? s.y + 0.1 - q.y : q.y) * iv.y, tz = deep * iv.z, t = min(tx, min(ty, tz)); vec3 p = vec3(q, 0.0) + d * t, tone = h.x < 0.4 ? vec3(1.0, 0.72, 0.42) : h.x < 0.7 ? vec3(1.0, 0.78, 0.52) : vec3(1.0, 0.64, 0.34), c;
  if (t == tz) { float g = 0.45 + 0.75 * exp(-pow((p.y - s.y * 0.55) * 0.9, 2.0)); vec2 f = fract(vec2(p.x * 0.62, p.y * 0.8)) - 0.5; c = tone * g * (0.75 + 0.25 * step(max(abs(f.x), abs(f.y)), 0.44)); float sh = step(abs(fract(p.y * 1.15) - 0.5), 0.46); c *= mix(0.55, 1.0, sh); float it = h21(vec2(floor(p.x * 3.1), floor(p.y * 1.15) + id)); vec2 u = vec2(fract(p.x * 3.1) - 0.5, fract(p.y * 1.15)); c = mix(c, mix(vec3(0.05, 0.035, 0.03), mix(vec3(0.75, 0.48, 0.16), vec3(0.36, 0.05, 0.05), step(0.7, fract(it * 23.0))), step(0.45, fract(it * 13.0))), step(0.42, it) * step(abs(u.x), 0.30 - 0.12 * u.y) * step(u.y, 0.25 + 0.45 * fract(it * 7.0)) * step(h.y, 0.62)); }
  else if (t == ty) { c = d.y > 0.0 ? tone * (0.32 + 3.0 * smoothstep(0.13, 0.08, length(fract(p.xz * vec2(0.8, 0.9)) - 0.5) )) : tone * 0.30 * (0.7 + 0.3 * step(0.5, fract(p.x * 0.8 + floor(p.z * 1.2) * 0.5))); } else c = tone * 0.42;
  float z1 = 0.75 * iv.z; if (z1 < t) { vec2 a = q + d.xy * z1; float n = max(1.0, floor(s.x / 1.55)), k = a.x / s.x * n, i = floor(k); vec2 u = vec2((fract(k) - 0.5) * s.x / n, a.y); vec3 g = h31(id + i * 3.7); float base = 0.35 + 0.35 * g.x; if (k > 0.0 && k < n) { if (abs(u.x) < 0.34 && u.y < base) c = tone * (0.16 + 0.10 * u.y); else if (g.y > 0.45) { float b = abs(u.x) - (0.20 * smoothstep(base + 1.55, base + 1.05, u.y) * (0.72 + 0.28 * cos((u.y - base) * 5.0)) + 0.02); if ((b < 0.0 && u.y > base && u.y < base + 1.35) || length(u - vec2(0.0, base + 1.50)) < 0.105) c = mix(vec3(0.05, 0.04, 0.05), g.z < 0.4 ? vec3(0.40, 0.03, 0.03) : g.z < 0.7 ? vec3(0.045, 0.040, 0.050) : vec3(0.52, 0.40, 0.24), step(u.y, base + 1.36)) * (0.5 + 1.2 * smoothstep(0.0, -0.10, b)) * tone; } else { vec2 w = abs(u - vec2(0.0, base + 0.30)) - vec2(0.22, 0.30 * g.z + 0.08); if (max(w.x, w.y) < 0.0 && u.y > base) c = tone * vec3(0.75, 0.52, 0.22) * (0.35 + 0.9 * smoothstep(0.0, -0.12, max(w.x, w.y))); } } } return c * on;
}
/* inside a bus or a cab: seats, a line of light under the ceiling, the dark of the other side */
vec3 cabin(vec2 q, float h, vec3 d, float on){ float zc = 1.15 / d.z, zb = 2.2 / d.z, zs = 0.5 / d.z, ty = (d.y > 0.0 ? h + 0.10 - q.y : q.y + 0.35) / (abs(d.y) + 1e-3); vec3 c; float t = min(zb, ty); vec3 p = vec3(q, 0.0) + d * t; if (t == ty) c = d.y > 0.0 ? vec3(1.0, 0.72, 0.42) * (0.20 + 2.4 * smoothstep(0.10, 0.05, abs(p.z - 1.15))) : vec3(0.10, 0.07, 0.05); else c = mix(vec3(0.26, 0.17, 0.09), vec3(0.036, 0.026, 0.018), step(0.10, p.y) * step(p.y, h - 0.12) * step(0.05, abs(fract(p.x / 1.6) - 0.5))); vec2 a = q + d.xy * zs; float u = (fract(a.x / 0.92) - 0.5) * 0.92, e = length(max(abs(vec2(u, a.y - 0.02)) - vec2(0.15, 0.34), 0.0)) - 0.07; if (zs < t && e < 0.0) c = vec3(0.085, 0.048, 0.022) * (0.55 + 0.6 * smoothstep(-0.10, 0.45, a.y)); return c * on; }
void main(){
  float make = 1.0; if (uMake.w > 0.5) { make = vW.y < uMake.y ? 1.0 : 0.0; if (vW.y > uMake.x + 0.02) { vec2 g = vQ; vec3 b = abs(fract(vO * 0.5) - 0.5); if (max(max(b.x * (1.0 - abs(vF.x)), b.y * (1.0 - abs(vF.y))), b.z * (1.0 - abs(vF.z))) < 0.485) discard; } }
  int m = int(vM.x + 0.5); vec2 lm = texture(uA, vL).rg; float sky = lm.r * lm.r, own = lm.g * lm.g * uKind.x, on = awake(vW), dist = distance(vW, uEye.xyz), fine = uKind.y * smoothstep(46.0, 24.0, dist);
  vec3 N = normalize(vN), V = normalize(uEye.xyz - vW), an = abs(vF), alb = vec3(0.3), emit = vec3(0); if (dot(N, V) < 0.0) N = -N; float rough = 0.62, f0 = 0.04, wet = uMood.y * uKind.w;
  vec2 st = (an.y > 0.7 ? vO.xz : an.x > an.z ? vO.zy : vO.xy) + vec2(vS.x * 7.31, 0.0); vec4 n1 = texture(uNoise, st * 0.085), n2 = texture(uNoise, vec2(st.x * 0.21, st.y * 0.020) + 0.3);
  if (m == 3 + 1 || m == 8) {
    vec2 s = vM.zw / 20.0 * vec2(vS.y, 1.0), q = vQ; vec3 T = normalize(cross(vec3(0, 1, 0), N)), D = -V, d = vec3(dot(D, T), D.y, max(0.02, -dot(D, N))); float id = vM.y + vS.x * 17.0, r1 = h11(id * 0.713 + 0.17), r2 = h11(id * 1.93 + 5.1), lit = on * step(r1, uKind.z) * (0.55 + 0.9 * r2); if (m == 8) lit = on * 0.36;
    // the glass of an old window is never quite flat
    vec3 Ng = normalize(N + T * (texture(uNoise, vW.zy * 0.23 + vW.x * 0.1).r - 0.5) * 0.035 + vec3(0, 1, 0) * (texture(uNoise, vW.yx * 0.19 + 0.4 + vW.z * 0.1).r - 0.5) * 0.035); float fr = 0.04 + 0.90 * pow(1.0 - max(0.0, dot(Ng, V)), 5.0);
    vec3 inside = lit > 0.001 ? (m == 8 ? shop(q, s, d, id, lit) : room(q, s, d, id, lit)) : vec3(0.0035, 0.0040, 0.0060); if (uKind.y < 0.5 || dist > 90.0) { vec3 far = (m == 8 ? vec3(1.0, 0.70, 0.38) * 0.55 : vec3(1.0, 0.64, 0.34) * 0.15) * lit + 0.003; inside = mix(inside, far, uKind.y < 0.5 ? 1.0 : smoothstep(90.0, 130.0, dist)); }
    float bar = 0.0; if (m == 8) { float n = max(1.0, floor(s.x / 1.9 + 0.5)); bar = max(cut(q.x / s.x * n, 0.030 * n / s.x), step(s.y - 0.95, q.y) * cut((q.y - s.y + 0.92) / 3.0, 0.012)); }
    else { float nx = max(1.0, floor(s.x / 0.42 + 0.5)), ny = max(2.0, 2.0 * floor(s.y / 1.15 + 0.5)); bar = max(max(cut(q.x / s.x * nx, 0.013 * nx / s.x), cut(q.y / s.y * ny, 0.013 * ny / s.y)), step(abs(q.y - s.y * 0.5), 0.045)); vec2 e = min(q, s - q); bar = max(bar, step(min(e.x, e.y), 0.055)); }
    vec3 c = inside * (1.0 - fr) * vec3(0.92, 0.97, 0.95) + env(reflect(-V, Ng), 0.0) * fr * mix(0.35, 1.0, sky) + min(glint(vW, Ng, V, 0.10, vec3(0.04)), vec3(8.0)) * fr * 4.0; c *= m == 8 ? vec3(1.06, 0.96, 0.80) : vec3(1.0); vec3 fb = (m == 8 ? vec3(0.030, 0.026, 0.022) : vec3(0.50, 0.48, 0.43)) * (uSkyC.rgb * sky + uWarm * own * on * 0.6 + shine(vW, N, 0.0) * 0.6); o = vec4(fogged(mix(c, fb, bar), vW), 1.0); return;
  }
  if (m == 16) { vec3 T = normalize(cross(vec3(0, 1, 0), N)), D = -V, d = vec3(dot(D, T), D.y, max(0.08, -dot(D, N))); float h = vM.z / 100.0, fr = 0.04 + 0.90 * pow(1.0 - max(0.0, dot(N, V)), 5.0), pil = max(cut(vQ.x / 1.62, 0.020), 1.0 - step(0.035, min(vQ.y, h - vQ.y))); vec3 c = cabin(vQ, h, d, 0.62) * (1.0 - fr) * vec3(0.95, 0.98, 0.92) + env(reflect(-V, N), 0.0) * fr * 1.2 + min(glint(vW, N, V, 0.10, vec3(0.05)), vec3(8.0)); o = vec4(fogged(mix(c, vec3(0.004), pil * 0.92), vW), 1.0); return; }
  // a wall of glass: whole floors at work, seen through the panes
  if (m == 21) { vec2 s = vM.zw / 20.0, q = vQ; vec3 T = normalize(cross(vec3(0, 1, 0), N)), D = -V, d = vec3(dot(D, T), D.y, max(0.06, -dot(D, N))); float n = max(2.0, floor(s.x / 1.35 + 0.5)), cell = floor(q.x / s.x * n * 0.5), id = vM.y + vS.x * 17.0 + cell * 3.7, r1 = h11(id * 0.713 + 0.17), r2 = h11(id * 1.93 + 5.1), rf = h11(floor((vO.y - 7.6) / 3.8) * 1.71 + 3.3), lit = on * mix(0.10, 0.62 + 0.5 * r2, step(r1, uKind.z * (0.45 + 1.1 * rf))), fr = 0.05 + 0.90 * pow(1.0 - max(0.0, dot(N, V)), 5.0); float ty = d.y > 0.0 ? (s.y - q.y) / max(d.y, 1e-3) : q.y / max(-d.y, 1e-3), tz = 6.5 / d.z, t = min(ty, tz); vec3 p = vec3(q, 0.0) + d * t; vec3 tint = mix(vec3(1.0, 0.70, 0.40), vec3(0.62, 0.82, 1.0), step(0.72, rf) * 0.8 + 0.12 * r2), c = tz < ty ? tint * (0.17 + 0.05 * smoothstep(0.3, 0.7, texture(uNoise, p.xy * 0.05 + id * 0.1).r)) : d.y > 0.0 ? tint * (0.26 + 2.2 * smoothstep(0.20, 0.12, abs(fract(p.z / 2.1) - 0.5)) * smoothstep(0.46, 0.38, abs(fract(p.x / 1.7) - 0.5)) * exp(-dist * 0.006)) : tint * vec3(0.11, 0.09, 0.08); c *= lit * exp(-min(t * d.z, 6.5) * 0.10) * mix(1.0, 0.6, smoothstep(1.2, 0.0, q.y)); c = (c + vec3(0.003, 0.004, 0.007)) * (1.0 - fr) + env(reflect(-V, N), 0.0) * fr * 1.6 + min(glint(vW, N, V, 0.10, vec3(0.05)), vec3(0.5)); float bar = max(cut(q.x / s.x * n, 0.022 * n / s.x), 1.0 - step(0.05, min(q.y, s.y - q.y))); o = vec4(fogged(mix(c, vec3(0.012, 0.015, 0.022), bar), vW), 1.0); if (uMake.w < 0.5 || make > 0.5) return; alb = vec3(0.3); }
  if (m == 17) { o = vec4(fogged(vec3(3.2, 0.06, 0.03) * vM.y / 255.0, vW), 1.0); return; }
  if (m == 18) { vec2 g = vQ * vec2(74.0, 13.0), f = fract(g) - 0.5; float on18 = step(0.42, h21(floor(g * vec2(0.5, 1.0)))) * step(2.0, g.y) * step(g.y, 11.0) * step(6.0, g.x) * step(g.x, 68.0) * step(0.18, abs(fract(g.x / 6.2) - 0.02)); o = vec4(fogged(vec3(0.006) + vec3(2.2, 0.95, 0.10) * on18 * smoothstep(0.45, 0.2, length(f)), vW), 1.0); return; }
  if (m == 20) { o = vec4(fogged(mix(vec3(0.01), vec3(2.4, 1.05, 0.14), step(0.25, abs(N.x)) * step(max(abs(vO.z) / 0.21, abs(vO.y - 1.875) / 0.055), 1.0)), vW), 1.0); return; }
  if (m == 0) { // Portland stone: pale, streaked by a century of rain
    alb = mix(vec3(0.600, 0.545, 0.460), vec3(0.440, 0.395, 0.330), smoothstep(0.30, 0.75, n1.g)); alb *= 1.0 - 0.34 * smoothstep(0.40, 0.75, n2.r) * (1.0 - 0.6 * sky); alb *= mix(0.62, 1.0, smoothstep(0.02, 0.35, sky + own * 0.05));
    if (fine > 0.01) { vec4 n3 = texture(uNoise, st * 0.9); alb *= 1.0 + fine * ((n3.b - 0.5) * 0.35 + (n3.a - 0.5) * 0.30); N = normalize(N + (n3.x - 0.5) * 0.22 * fine * vec3(1, 1, 1) + (n3.g - 0.5) * 0.18 * fine * vec3(-1, 1, 1)); if (an.y < 0.5 && an.z > 0.9) { float r = floor(st.y / 0.46), j = max(cut(st.y / 0.46, 0.012), cut(st.x / 1.05 + 0.5 * mod(r, 2.0), 0.006)); alb *= 1.0 - 0.38 * j * fine; alb *= 0.94 + 0.12 * h21(vec2(floor(st.x / 1.05 + 0.5 * mod(r, 2.0) + 0.5), r)); } if (vM.y > 0.5 && vM.y < 1.5) alb *= 0.72 + 0.28 * smoothstep(0.08, 0.30, abs(fract(atan(vF.x, vF.z) * 3.82) - 0.5) + 0.05); }
    rough = 0.66 - 0.20 * wet;
  } else if (m == 1) { alb = vec3(0.105, 0.098, 0.100) * (0.7 + 0.6 * texture(uNoise, st * 2.3).a); rough = 0.24; }
  else if (m == 2) { float r = floor(st.y / 0.24), k = h21(vec2(floor(st.x / 0.30 + 0.5 * mod(r, 2.0)), r)); alb = vec3(0.060, 0.064, 0.074) * (0.7 + 0.6 * k); alb *= 1.0 - 0.6 * cut(st.y / 0.24, 0.06) * fine; rough = 0.42 - 0.12 * wet; N = normalize(N + (k - 0.5) * 0.06); }
  else if (m == 3) { alb = vec3(0.150, 0.158, 0.170) * (0.75 + 0.5 * n1.g); rough = 0.45; }
  else if (m == 5) { alb = vec3(0.018); rough = 0.34; f0 = 0.10; }
  else if (m == 6) { alb = vec3(0.10, 0.06, 0.02); }
  else if (m == 7) { emit = uWarm * vec3(1.0, 1.05, 1.15) * vM.y / 255.0 * 9.0 * on; alb = vec3(0.4); }
  else if (m == 9) { alb = vec3(0.300, 0.010, 0.012); rough = 0.18; }
  else if (m == 10) { float r = floor(st.y / 0.075), x = st.x / 0.225 + 0.5 * mod(r, 2.0), k = h21(vec2(floor(x + 0.5), r)), j = max(cut(st.y / 0.075, 0.09), cut(x, 0.03)) * smoothstep(26.0, 12.0, dist); alb = mix(vec3(0.270, 0.098, 0.060), vec3(0.200, 0.070, 0.048), mix(0.5, k, smoothstep(30.0, 14.0, dist))) * (0.72 + 0.55 * n1.g); alb = mix(alb, vec3(0.32, 0.29, 0.25), j); alb *= 1.0 - 0.35 * smoothstep(0.45, 0.75, n2.r); rough = 0.72; }
  else if (m == 12) { alb = mix(vec3(0.030, 0.060, 0.022), vec3(0.070, 0.115, 0.035), texture(uNoise, st * 1.6).b); rough = 0.6; }
  else if (m == 13) { alb = vec3(0.16, 0.19, 0.22) * (0.85 + 0.3 * n1.r); rough = 0.36; f0 = 0.2; }
  else if (m == 14) { alb = vec3(0.70, 0.70, 0.68); rough = 0.4; }
  else if (m == 19) { alb = vec3(0.010, 0.010, 0.012); rough = 0.12; f0 = 0.06; }
  else { alb = vec3(0.028, 0.026, 0.026); rough = 0.4; }
  if (make < 0.5) { alb = vec3(0.46, 0.40, 0.33); rough = 0.8; emit = vec3(0); f0 = 0.03; }
  float open = mix(0.35, 1.0, sqrt(sky)); vec3 e = uSkyC.rgb * sky * (0.75 + 0.25 * N.y) + uWarm * own * on * (make < 0.5 ? 0.35 : 1.0) + shine(vW, N, 0.0) * open; vec3 c = alb * e + emit, R = reflect(-V, N);
  if (m == 6) { vec3 g = vec3(1.0, 0.64, 0.26); c = g * (env(R, 0.35) * 1.6 + uWarm * own * on * 0.35) + min(glint(vW, N, V, 0.32, g), vec3(9.0)); }
  else if (rough < 0.62) { float fr = f0 + (1.0 - f0) * pow(1.0 - max(0.0, dot(N, V)), 5.0) * (1.0 - rough); c += (env(R, rough) * (0.35 + 0.65 * sky) + uWarm * own * on * 0.12) * fr + min(glint(vW, N, V, rough, vec3(f0)), vec3(8.0)) * open; }
  if (uMake.w > 0.5) { float d1 = vW.y - uMake.x, d2 = vW.y - uMake.y; vec3 b = abs(fract(vO * 0.5) - 0.5); c += vec3(3.0, 1.5, 0.42) * uMake.z * (exp(-abs(d1) * 3.0) * 1.2 + exp(-abs(d2) * 2.0) * 0.8); if (d1 > 0.0) c = vec3(2.6, 1.35, 0.42) * uMake.z * smoothstep(9.0, 0.0, d1) + vec3(0.30, 0.16, 0.05) * uMake.z; }
  o = vec4(fogged(c, vW), 1.0);
}`;

/* ---- the sky over a storm, and over a new day ---- */
const SKY = `
vec3 heaven(vec3 d, float t){
  float y = max(d.y, 0.0); vec2 p = d.xz / (y + 0.14); float a = texture(uNoise, p * 0.043 + vec2(t, t * 0.35) * 0.0035).g, b = texture(uNoise, p * 0.121 - vec2(t, 0.0) * 0.006).r, e = texture(uNoise, p * 0.37 + a * 0.06).b, cl = smoothstep(0.26, 0.74, a * 0.62 + b * 0.34 + e * 0.10), edge = smoothstep(0.02, 0.10, y);
  vec3 c = mix(vec3(0.0075, 0.0115, 0.0250), vec3(0.0340, 0.0400, 0.0580), cl * cl) * mix(0.8, 1.0, edge); c += vec3(0.060, 0.040, 0.024) * exp(-y * 7.0) * uMood.x * (0.6 + 0.6 * cl);
  if (uBolt.w > 0.0) { float k = max(0.0, dot(d, uBolt.xyz)), g = pow(k, 6.0), h = pow(k, 60.0); c += vec3(0.46, 0.56, 0.92) * uBolt.w * (0.05 + (0.35 * g + 1.1 * h) * (0.25 + 1.3 * cl * cl) + 0.10 * cl); }
  if (uMood.z > 0.0) { float s = max(0.0, dot(d, normalize(vec3(0.10, 0.03, -1.0)))); vec3 m = mix(vec3(0.62, 0.30, 0.16), vec3(0.070, 0.110, 0.210), smoothstep(0.0, 0.42, y)); m += vec3(0.95, 0.42, 0.14) * pow(s, 7.0) * exp(-y * 4.0) + vec3(5.0, 2.6, 1.1) * pow(s, 900.0); float w = smoothstep(0.42, 0.72, a * 0.7 + b * 0.35); m = mix(m, mix(vec3(0.95, 0.40, 0.24), vec3(0.20, 0.16, 0.22), smoothstep(0.02, 0.5, y)) * (0.55 + 0.7 * pow(s, 3.0)), w * 0.62); c = mix(c, m, uMood.z); } return c;
}
`;
const SKY_FS = HEAD + FRAME + `uniform sampler2D uNoise; in vec2 vP; layout(location=0) out vec4 o; uniform float uFogTop;` + SKY + `
void main(){ vec4 h = uIVP * vec4(vP * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(h.xyz / h.w - uEye.xyz); d.y *= uFrame.y; d.y = abs(d.y); vec3 c = heaven(normalize(d), uEye.w); float f = exp(-max(d.y, 0.0) * uFogTop); o = vec4(mix(c, uFog.rgb, f * 0.85), 1.0); }`;

/* ---- the wet road ---- lane(): how far from the middle, how far along */
const ROAD_VS = HEAD + FRAME + `layout(location=0) in vec3 aP; out vec3 vW; void main(){ vW = aP; gl_Position = uVP * vec4(aP, 1.0); }`;
const ROAD_FS = HEAD + FRAME + WORLD + `
in vec3 vW; layout(location=0) out vec4 o; uniform sampler2D uMirror, uRoad; uniform vec4 uLane; // where the bend starts, its radius, half the road, half the street
uniform vec4 uSpot;  // what stands on the road: x, z, half length, half width
uniform vec4 uSpotB; // its turn (cos, sin), depth of the shade, light of the lamps above
uniform vec4 uWord;  // painted words: x, z, size, strength
uniform vec4 uPool;  // a still sheet of water: x, z, radius, how much
vec2 lane(vec2 p){ if (uLane.x < 0.0 || p.y > -uLane.x) return vec2(p.x, -p.y); vec2 v = p - vec2(uLane.y, -uLane.x); float r = length(v); return vec2(uLane.y - r, uLane.x + uLane.y * atan(-v.y, -v.x)); }
float band(float x, float a, float w, float f){ return smoothstep(w + f, w - f, abs(x - a)); }
/* rings of falling drops: slope of the water */
vec2 rings(vec2 p, float t){ vec2 r = vec2(0); for (int i = 0; i < 2; i++) { vec2 q = p * (3.6 + float(i) * 2.3) + float(i) * 5.3, g = floor(q), f = fract(q) - 0.5; float h = h21(g + float(i) * 17.0), k = t * (0.75 + 0.5 * h) + h * 9.0, a = fract(k), n = floor(k); vec2 c = (vec2(h21(g + n * 1.7), h21(g + n * 2.9 + 7.0)) - 0.5) * 0.5, d = f - c; float l = length(d), w = l - a * 0.46; r += d / (l + 1e-3) * sin(w * 58.0) * exp(-w * w * 420.0) * (1.0 - a) * (1.0 - a) * smoothstep(0.5, 0.38, l) * step(0.35, fract(h * 13.0 + n * 0.37)); } return r; }
void main(){
  vec3 V = uEye.xyz - vW; float dist = length(V); V /= dist; vec2 L = lane(vW.xz); float ax = abs(L.x), px = dist * uRes.w * 1.4 / max(0.12, V.y) * 0.5, pw = dist * uRes.w * 1.3; bool sq = uLane.x < 0.0, sea = uLane.x < -1.5, walk = sq || (ax > uLane.z && L.y > 16.0);
  vec4 a = texture(uRoad, vW.xz * 1.73), b = texture(uNoise, vW.xz * 0.23 + 0.37), n = texture(uNoise, vW.xz * 0.031), n2 = texture(uNoise, vW.xz * 0.011 + 0.21); float near = smoothstep(34.0, 6.0, dist);
  float pool = smoothstep(0.52, 0.66, n.g * 0.72 + n2.r * 0.36 + (walk ? -0.05 : 0.055 * band(ax, uLane.z - 0.3, 0.7, 0.5))) * uMood.y; if (uPool.w > 0.0) { float pd = length((vW.xz - uPool.xy) * vec2(0.80, 1.0)) / uPool.z + (texture(uNoise, vW.xz * 0.083 + 0.5).g - 0.5) * 1.3 + (b.b - 0.5) * 0.30; pool = max(pool, smoothstep(1.02, 0.86, pd) * uPool.w * uMood.y); }
  vec3 alb = mix(vec3(0.022, 0.023, 0.026), vec3(0.060, 0.061, 0.064), a.b * a.b) * (0.75 + 0.5 * n.r); vec2 sl = (a.rg - 0.5) * 0.95 * near + (b.rg - 0.5) * 0.085; float paint = 0.0, rough = 0.34;
  if (walk) { vec2 q = vec2(L.x, L.y) / (sq ? vec2(1.30, 0.85) : vec2(0.75, 0.55)); q.x += 0.5 * mod(floor(q.y), 2.0); float k = h21(floor(q)); vec2 e = abs(fract(q) - 0.5); float j = smoothstep(0.47, 0.49, max(e.x, e.y)) * smoothstep(40.0, 10.0, dist); alb = vec3(0.20, 0.185, 0.16) * (0.70 + 0.35 * k) * (0.7 + 0.6 * a.b) * (1.0 - 0.6 * j); sl = (a.rg - 0.5) * 0.45 * near + (vec2(k, fract(k * 7.0)) - 0.5) * 0.03; rough = 0.30; if (!sq && ax < uLane.z + 0.28) alb = vec3(0.24, 0.23, 0.215) * (0.8 + 0.4 * a.b); }
  else if (L.y > 16.0) { float f = max(0.01, pw); float dash = step(fract(L.y / 6.0), 0.45); paint = band(L.x, 0.0, 0.05, f) * dash; paint = max(paint, max(band(L.x, 4.6, 0.045, f), band(L.x, -4.6, 0.045, f)) * step(fract(L.y / 9.0), 0.35)); float y = max(band(ax, uLane.z - 0.32, 0.05, f), band(ax, uLane.z - 0.62, 0.05, f)); alb = mix(alb, vec3(0.42, 0.42, 0.40), paint * (0.55 + 0.45 * a.b)); alb = mix(alb, vec3(0.52, 0.31, 0.02), y * (0.6 + 0.4 * a.b)); paint = max(paint, y); }
  if (!sq && L.y < 19.0 && L.y > 13.0 && ax < uLane.z + 6.0) { vec2 q = vec2(vW.x, L.y); float s = band(q.y, 14.2, 0.06, pw) * step(abs(fract(q.x * 1.6) - 0.5), 0.2) + band(q.y, 16.8, 0.06, pw) * step(abs(fract(q.x * 1.6) - 0.5), 0.2) + band(q.y, 18.2, 0.12, pw) * step(ax, uLane.z); s = min(s, 1.0); alb = mix(alb, vec3(0.42), s * 0.8); paint = max(paint, s); }
  if (uWord.w > 0.0) { vec2 q = (vW.xz - uWord.xy) / uWord.z; if (abs(q.x) < 1.0 && abs(q.y) < 1.0) { float w = texture(uAdd2, q * vec2(0.5, 0.5) + 0.5).r * uWord.w; w *= 0.70 + 0.30 * smoothstep(0.35, 0.6, a.b + n.b * 0.3); alb = mix(alb, vec3(0.46, 0.46, 0.44), w); paint = max(paint, w); } }
  vec2 rg = near > 0.0 ? rings(vW.xz, uEye.w) * uMood.y : vec2(0); rg *= smoothstep(16.0, 5.0, dist); sl = mix(sl * mix(1.0, 0.55, uMood.y), rg * 0.20 + (n.rg - 0.5) * 0.012 + (b.rg - 0.5) * 0.010, pool); sl += rg * 0.10 * (1.0 - pool); if (sea) { float t = uEye.w; vec2 w1 = texture(uNoise, vW.xz * 0.013 + t * vec2(0.0040, 0.0026)).rg - 0.5, w2 = texture(uNoise, vW.xz * vec2(0.047, 0.062) - t * vec2(0.0070, 0.0110)).rg - 0.5, w3 = texture(uNoise, vW.xz * vec2(0.19, 0.24) + t * vec2(0.021, -0.017)).rg - 0.5; sl = w1 * 0.10 + w2 * 0.17 + w3 * 0.13 * smoothstep(170.0, 20.0, dist) + rg * 0.12; pool = 0.40; paint = 0.0; alb = vec3(0.0045, 0.0085, 0.0095); } vec3 N = normalize(vec3(sl.x, 1.0, sl.y)); rough = mix(mix(rough, 0.20, uMood.y * 0.5) - 0.06 * paint, 0.04, pool);
  // shade under what stands here
  vec2 u = vW.xz - uSpot.xy; u = vec2(u.x * uSpotB.x + u.y * uSpotB.y, u.y * uSpotB.x - u.x * uSpotB.y); float sh = uSpotB.z * exp(-pow(max(0.0, abs(u.x) - uSpot.z * 0.62) / 0.34, 2.0) - pow(u.y / uSpot.w, 2.0) * 1.3), up = 1.0 - sh * 0.86;
  // light of the floating lamps, shop windows and façades on the ground
  float on = awake(vW); vec3 lit = uSkyC.rgb * mix(0.55, 1.0, smoothstep(30.0, 4.0, L.y)); { float k = L.y / 14.8; vec2 q = vec2(ax - (uLane.z + 0.9), (fract(k) - 0.5) * 14.8); lit += uWarm * uSpotB.w * on * step(22.0, L.y) * 9.0 / (18.0 + dot(q, q) * 1.6) ; lit += uWarm * on * 0.34 * smoothstep(uLane.z - 5.0, uLane.w, ax) * step(20.0, L.y); }
  lit += shine(vW, N, 0.0); alb *= 1.0 - 0.62 * pool; vec3 c = alb * lit * up;
  // what the water shows: the same city, upside down, drawn long by the rough stones
  vec2 sc = gl_FragCoord.xy * uRes.zw; float fr = 0.022 + 0.978 * pow(1.0 - max(0.0, V.y), 5.0); fr = mix(fr, 0.55, (1.0 - pool) * 0.35 * smoothstep(0.5, 0.0, V.y)); vec2 off = N.xz * vec2(0.42, 0.95) * mix(0.55, 0.30, pool) * mix(1.0, 0.45, smoothstep(4.0, 60.0, dist)); float j = ign(gl_FragCoord.xy), lod = mix(2.6, 0.6, pool); vec3 r = vec3(0); float ws = 0.0; for (int i = 0; i < 4; i++) { float t = (float(i) + j) / 4.0, w = 1.0 - 0.55 * t; vec2 q = sc + off + vec2((fract(j * 7.0 + float(i) * 0.61) - 0.5) * 0.010, -(t * t) * 0.20) * (1.0 - pool); r += min(textureLod(uMirror, clamp(q, 0.002, 0.998), lod + t * 1.6 * (1.0 - pool)).rgb, vec3(9.0)) * w; ws += w; } r /= ws;
  c += r * fr * mix(0.55, 1.0, max(pool, uMood.y * 0.55)) * mix(1.0, 0.55, sh) + min(glint(vW, N, V, max(0.10, rough), vec3(0.03)), vec3(5.0)) * up * (0.4 + 0.6 * uMood.y) * (1.0 - pool);
  o = vec4(fogged(c, vW), 1.0);
}`.replace('uniform sampler2D uMirror, uRoad;', 'uniform sampler2D uMirror, uRoad, uAdd; ').replace('uAdd2', 'uAdd');

const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function City(E) {
  const gl = E.gl, C = { on: true, pieces: [], warm: [1.0, 0.63, 0.32], power: 0.20, road: null }; const first = !E.citySeen, G = E.citySeen || (E.citySeen = { road: null, words: null, made: {} });
  if (first) { E.program('stone', STONE_VS, STONE_FS); E.program('sky', FULL, SKY_FS); E.program('road', ROAD_VS, ROAD_FS); }
  /* the ground's grain: slopes and height, made once from noise and pebbles */
  if (first) E.program('grit', FULL, HEAD + `in vec2 vP; out vec4 o; uniform sampler2D uNoise; float h(vec2 p, float n){ p = mod(p, n); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float peb(vec2 p, float n){ vec2 g = floor(p), f = fract(p); float d = 9.0, r = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), k = vec2(h(g + c, n), h(g + c + 31.0, n)); float l = length(f - c - 0.15 - 0.7 * k) / (0.42 + 0.36 * h(g + c + 77.0, n)); if (l < d) { d = l; r = h(g + c + 13.0, n); } } return max(0.0, 1.0 - d * d) * (0.45 + 0.55 * r); }
float H(vec2 p){ return peb(p * 58.0, 58.0) * 0.62 + peb(p * 116.0 + 3.0, 116.0) * 0.30 + texture(uNoise, p * 3.0).r * 0.30; }
void main(){ float e = 1.0 / 1024.0, a = H(vP), x = H(vP + vec2(e, 0)), y = H(vP + vec2(0, e)); o = vec4(clamp(0.5 - vec2(x - a, y - a) * 2.6, 0.0, 1.0), a, 1.0); }`);
  C.prepare = () => { if (G.road) return; const t = E.tex(1024, 1024, gl.RGBA8, gl.LINEAR, gl.REPEAT, 11), f = E.target(1024, 1024, [t]); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); E.to(f); E.use('grit'); E.full(); E.bind('uTex', t); gl.generateMipmap(gl.TEXTURE_2D); E.sharpen(gl.TEXTURE_2D, 8); G.road = t; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [w, y] of [['LOOK', 128], ['RIGHT', 384]]) { g.save(); g.font = '700 200px "Arial Narrow", Arial, sans-serif'; const k = 460 / g.measureText(w).width; g.translate(256, y); g.scale(k, 1.12); g.fillText(w, 0, 8); g.restore(); } G.words = E.image(c, { aniso: 8 }); };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  /* a model many times: list of [x, y, z, turn, seed, width, bend] */
  const made = G.made; const model = async name => { if (made[name]) return made[name]; const m = Core.MODELS[name], K = Kit(m.density); m.make(K); const D = K.done(), l = Core.LIGHT && Core.LIGHT[name], o = made[name] = { D, top: 1, tex: null }; if (l) { const im = await load(l.src), w = l.w, h = l.h, c = document.createElement('canvas'); c.width = w * 2; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const p = g.getImageData(0, 0, w * 2, h).data, q = new Uint8Array(w * h * 2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { q[(y * w + x) * 2] = p[(y * w * 2 + x) * 4]; q[(y * w + x) * 2 + 1] = p[(y * w * 2 + x + w) * 4]; } o.top = l.top; o.tex = lightTex(w, h, q); } else o.tex = lightTex(2, 2, new Uint8Array([200, 60, 200, 60, 200, 60, 200, 60])); return o; };
  const lightTex = (w, h, q) => { const t = gl.createTexture(); E.bind('uTex', t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, q); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return t; };
  const AT = [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 2, gl.UNSIGNED_SHORT, true, 16], [3, 2, gl.SHORT, false, 20], [4, 4, gl.UNSIGNED_BYTE, false, 24]];
  C.add = async (name, list, o) => { o = o || {}; const m = await model(name), d = new Float32Array(list.length * 8); list.forEach((p, i) => d.set([p[0], p[1], p[2], p[3] || 0, p[4] || 0, p[5] || 1, p[6] || 0, p[7] || 0], i * 8)); const mesh = E.mesh(m.D.buf, m.D.stride, AT, m.D.idx, { data: d, stride: 32, attrs: [[5, 4, gl.FLOAT, false, 0], [6, 4, gl.FLOAT, false, 16]], count: list.length }); const p = Object.assign({ name, mesh, m, data: d, fine: 1, lit: 0.42, main: true, mirror: true, wet: 1, on: true, make: null, tris: m.D.idx.length / 3 * list.length }, o); C.pieces.push(p); return p; };
  /* the ground as one sheet, finer near the middle */
  C.ground = (x0, z0, x1, z1) => { const v = [x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z0]; C.road = E.mesh(new Float32Array(v), 12, [[0, 3, gl.FLOAT, false, 0]], new Uint16Array([0, 1, 2, 0, 2, 3])); };
  C.lane = [95, 110, 8.6, 14]; C.spot = [0, 0, 0, 1]; C.spotB = [1, 0, 0, 1]; C.word = [0, 0, 1, 0]; C.pool = [0, 0, 1, 0];
  C.draw = (pass, F) => { if (pass !== 'main' && pass !== 'mirror') return; const mir = pass === 'mirror';
    { const u = E.use('stone'); gl.uniform3f(u.uWarm, C.warm[0] * C.power, C.warm[1] * C.power, C.warm[2] * C.power); for (const p of C.pieces) { if (!p.on || !(mir ? p.mirror : p.main)) continue; E.bind('uA', p.m.tex); gl.uniform4f(u.uKind, p.m.top * (p.dim || 1), p.fine, p.lit, p.wet); gl.uniformMatrix4fv(u.uBase, false, p.base || ONE); const k = p.make; if (k) gl.uniform4f(u.uMake, k[0], k[1], k[2], 1); else gl.uniform4f(u.uMake, 0, 0, 0, 0); p.mesh.draw(p.count, 0); } }
    if (!mir && C.road) { const u = E.use('road'); E.bind('uRoad', G.road); E.bind('uAdd', G.words); gl.uniform3f(u.uWarm, C.warm[0] * C.power, C.warm[1] * C.power, C.warm[2] * C.power); gl.uniform4fv(u.uLane, C.lane); gl.uniform4fv(u.uSpot, C.spot); gl.uniform4fv(u.uSpotB, C.spotB); gl.uniform4fv(u.uWord, C.word); gl.uniform4fv(u.uPool, C.pool); C.road.draw(); }
    if (C.bare) return; // only the pieces, without ground and sky
    { const u = E.use('sky'); gl.uniform1f(u.uFogTop, C.fogTop || 9); gl.disable(gl.CULL_FACE); E.full(); gl.enable(gl.CULL_FACE); } };
  return C;
}
/* walks along a line of points and stands houses on it: at(s) gives [x, z], turning means the front bends with the street */
City.row = (at, from, to, widths, seed) => { const out = [], R = M.rng(seed || 7); let s = from, i = 0; while (s < to - 0.5) { const w = Array.isArray(widths) ? widths[i++ % widths.length] : widths(s, i++), W = w[1], a = at(s), b = at(Math.min(to, s + W)), c = at(Math.max(from, s - W)), d = at(Math.min(to, s + 2 * W)), t = Math.atan2(b[0] - a[0], b[1] - a[1]), t0 = Math.atan2(a[0] - c[0], a[1] - c[1]), t1 = Math.atan2(d[0] - b[0], d[1] - b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); const wrap = x => x - Math.PI * 2 * Math.round(x / Math.PI / 2), bl = s > from + 0.1 ? Math.tan(wrap(t - t0) / 2) / (L / 2) : 0, br = s + W < to - 0.1 ? Math.tan(wrap(t1 - t) / 2) / (L / 2) : 0; out.push({ name: w[0], x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, dir: t, w: L / w[2], bl, br, seed: Math.floor(R() * 97) }); s += W; } return out; };
/* a line made of straight pieces and arcs: ['line', x, z, x, z] or ['arc', cx, cz, r, from, to] (angles: 0 = +x, 90 = +z); gives at(s) and its length */
City.track = parts => { const P = parts.map(p => p[0] === 'line' ? { l: Math.hypot(p[3] - p[1], p[4] - p[2]), f: t => [M.mix(p[1], p[3], t), M.mix(p[2], p[4], t)] } : { l: Math.abs(p[5] - p[4]) * Math.PI / 180 * p[3], f: t => { const a = M.mix(p[4], p[5], t) * Math.PI / 180; return [p[1] + Math.cos(a) * p[3], p[2] + Math.sin(a) * p[3]]; } }), len = P.reduce((a, p) => a + p.l, 0); return { len, at: s => { for (let i = 0; i < P.length; i++) { if (s <= P[i].l || i === P.length - 1) return P[i].f(M.clamp(s / P[i].l, 0, 1)); s -= P[i].l; } } }; };
Core.City = City; City.SKY = SKY; City.WORLD = WORLD;
})();
