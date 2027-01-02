/* The photos as living bodies: a relief from measured depth, breath, wind, weight, and the light of the scene on them.
   From the place where the photo was taken the picture is exactly the photo; the face only ever gets a little brighter or darker. */
(function () {
'use strict';
const { HEAD, FRAME, LIGHTS, M } = Core;
const COMMON = `
uniform sampler2D uPhotoB; // six grey maps: depth, normal x, normal y | gloss, lamps, sway
uniform vec4 uSize;  // width, height, focal length, 1 = seen in the wet road
uniform vec4 uMid;   // principal point, nearest, farthest
uniform mat4 uModel; // from the photo's own camera to the world
uniform vec4 uLife;  // breath, wind, how deep the weight sits, time
uniform vec4 uBody;  // left, right, waist, neck
uniform vec4 uFace;  // centre, 1 / radius
vec2 tile(vec2 q, float i){ q = clamp(q, vec2(0.004), vec2(0.996)); return vec2((q.x + mod(i, 3.0)) / 3.0, (q.y + floor(i / 3.0)) * 0.5); }
`;
const VS = HEAD + FRAME + COMMON + `
layout(location=0) in vec2 aUV; out vec2 vQ; out vec3 vW, vEnv; out float vZ; uniform sampler2D uTex;
void main(){
  float dp = 0.0, dw = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float k = exp(-0.28 * float(x * x + y * y)); dp += k * textureLod(uPhotoB, tile(aUV + vec2(x, y) * 9.0 / uSize.xy, 0.0), 0.0).r; dw += k; } // calm depth, so that outlines stay straight when the camera moves
  float z = mix(uMid.z, uMid.w, dp / dw), sway = textureLod(uPhotoB, tile(aUV, 5.0), 0.0).r, t = uLife.w;
  vec3 p = vec3((aUV.x * uSize.x - uMid.x) / uSize.z * z, -(aUV.y * uSize.y - uMid.y) / uSize.z * z, -z);
  float in_ = smoothstep(uBody.x - 0.03, uBody.x + 0.04, aUV.x) * smoothstep(uBody.y + 0.03, uBody.y - 0.04, aUV.x), up = smoothstep(uBody.z, uBody.w, aUV.y) * in_, chest = up * smoothstep(uBody.w - 0.02, uBody.w + 0.08, aUV.y);
  p.y += uLife.x * 0.0021 * up; p.z += uLife.x * 0.0030 * chest * (1.0 - smoothstep(uBody.w + 0.05, uBody.z, aUV.y)); p.x += uLife.x * 0.0010 * chest * (aUV.x - (uBody.x + uBody.y) * 0.5) * 2.0;
  float g = 0.55 + 0.45 * sin(t * 0.7 + aUV.x * 2.0) * sin(t * 0.43 + 1.3), w1 = sin(t * 5.1 + aUV.y * 21.0 + aUV.x * 9.0), w2 = sin(t * 7.7 - aUV.y * 13.0 + aUV.x * 17.0);
  p += vec3(0.0042 * w1 + 0.0020 * w2, 0.0016 * w2, 0.0050 * w1) * sway * g * uLife.y; p.y -= uLife.z * (1.0 - smoothstep(0.62, 0.93, aUV.y));
  vec4 w = uModel * vec4(p, 1.0); vW = w.xyz; vZ = z; vQ = aUV; gl_Position = uVP * w;
  // the colour of the place around him, seen from here
  vec2 sp = gl_Position.xy / max(gl_Position.w, 1e-3) * 0.5 + 0.5; vec3 e = vec3(0); for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, r = 0.06 + 0.032 * float(i); e += min(textureLod(uTex, clamp(sp + vec2(cos(a) * r, sin(a) * r * 1.6), 0.01, 0.99), 0.0).rgb, vec3(1.2)); } vEnv = e / 10.0;
}`;
const FS = HEAD + FRAME + LIGHTS + COMMON + `
in vec2 vQ; in vec3 vW, vEnv; in float vZ; layout(location=0) out vec4 o; uniform sampler2D uTex; uniform vec4 uBlend; // light of the place round his outline, its colour on him, dark corners | uKey: where the strongest light is, how much
uniform vec4 uKey;
uniform sampler2D uPhoto, uNoise; uniform vec4 uShow; // how much is there, light of the photo itself, lamps, wetness
uniform vec4 uCut;    // golden drawing: how much has turned into light, width of the burning edge, strength of the line | 1: a fine film, looked at four times
uniform vec3 uAmb;    // light of the sky and street around
uniform vec3 uRim;    // fire behind him, along the outline
uniform vec4 uLamp;   // headlight: centre, 1 / radius, strength
uniform sampler2D uDepth; uniform vec4 uPix; // 1 / size of the canvas, 1: things of the scene may stand in front of him
/* how much of this point is free, soft over two points of the scene, without the small shake */
float clear(){ vec2 s = (gl_FragCoord.xy * uPix.xy + uProj.zw * 0.5) * uRes.xy, b = floor(s), f = s - b - 0.5; float m = lin(gl_FragCoord.z), r = 0.0; vec2 w[3] = vec2[3](0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f)); ivec2 hi = ivec2(uRes.xy) - 1; for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) r += w[x].x * w[y].y * step(m, lin(texelFetch(uDepth, clamp(ivec2(b) + ivec2(x - 1, y - 1), ivec2(0), hi), 0).r) + 0.004 * m); return r; }
/* light from behind runs along the outline: o points outwards, e says how near the edge is */
vec3 rim(vec3 P, vec3 o, vec3 V){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec3 k = uLC[i].rgb; if (k.r + k.g + k.b < 1e-4) continue; vec3 q = uLP[i].xyz - P; float w = uLC[i].w, d2; q.x += clamp(o.x * abs(q.z) * 0.8 - q.x, -w, w); d2 = dot(q, q); vec3 L = q * inversesqrt(d2 + 1e-5); c += k * smoothstep(0.35, -0.65, dot(L, V)) * (0.18 + 0.82 * max(0.0, dot(o, L) * 0.75 + 0.25)) / (d2 + uLP[i].w * uLP[i].w); } return c + vec3(0.62, 0.74, 1.0) * uBolt.w * smoothstep(0.35, -0.65, dot(uBolt.xyz, V)) * max(0.0, dot(o, uBolt.xyz)); }
/* rain on leather and paint: every bead is a small lens with its own slope */
vec3 beads(vec2 q, float t){ vec3 r = vec3(0); for (int i = 0; i < 2; i++) { float fi = float(i); vec2 u = q * (1.0 + fi * 1.35) + vec2(fi * 7.3, 0.0); u.y -= t * 0.0; vec2 g = floor(u); float h = h21(g + fi * 31.0), h2 = fract(h * 37.7), run = step(0.86, h) * fract(t * (0.04 + 0.07 * h2) + h * 7.0); vec2 f = fract(u) - vec2(0.30 + 0.40 * h2, 0.80 - 0.60 * run); f.y *= mix(1.0, 0.62, step(0.86, h)); float R = mix(0.07, 0.20, h2 * h2) * step(0.52, h), d = length(f) / max(R, 1e-3); if (R > 0.0 && d < 1.0 && r.z < 0.5) r = vec3(f / R, 1.0); } return r; }
/* a small picture of a big film: four looks into every point of the screen, so that fine edges stay fine and do not break into steps */
vec4 four(vec2 q){ vec2 x = dFdx(q), y = dFdy(q); return 0.25 * (texture(uPhoto, q + 0.125 * x + 0.375 * y, -1.0) + texture(uPhoto, q - 0.375 * x + 0.125 * y, -1.0) + texture(uPhoto, q + 0.375 * x - 0.125 * y, -1.0) + texture(uPhoto, q - 0.125 * x - 0.375 * y, -1.0)); }
void main(){
  vec4 t = uCut.w > 0.5 ? four(vQ) : texture(uPhoto, vQ, mix(-1.15, -0.7, smoothstep(0.80, 1.25, length((vQ - uFace.xy) * uFace.zw)))); if (t.a < (uCut.w > 0.5 ? 0.008 : 0.03)) discard; vec3 c = t.rgb / t.a; { vec4 b = texture(uPhoto, vQ, 1.3); vec3 d = c - b.rgb / max(b.a, 0.05); float f = 1.0 - smoothstep(0.80, 1.25, length((vQ - uFace.xy) * uFace.zw)); c = clamp(c + clamp(d * (uCut.w > 0.5 ? mix(0.45, 0.30, f) : mix(0.75, 0.50, f)), -0.09, 0.09) * smoothstep(0.75, 0.98, b.a), 0.0, 1.0); } float a = uCut.w > 0.5 ? t.a : smoothstep(0.34, 0.92, t.a); // the film knows how much its smoke covers
  { float g = dot(c, vec3(0.30, 0.59, 0.11)); c = mix(c, vec3(g) * vec3(1.02, 1.0, 0.97), uBlend.w * smoothstep(0.0, 0.10, c.b - c.r)); } vec3 L = unfilm(c); float nx = texture(uPhotoB, tile(vQ, 1.0)).r * 2.0 - 1.0, ny = texture(uPhotoB, tile(vQ, 2.0)).r * 2.0 - 1.0, gl = texture(uPhotoB, tile(vQ, 3.0)).r, lamp = texture(uPhotoB, tile(vQ, 4.0)).r;
  float keep = 1.0 - smoothstep(0.80, 1.25, length((vQ - uFace.xy) * uFace.zw)), wet = uShow.w * step(0.3, gl) * smoothstep(1.3, 0.55, length(dFdx(vQ * uSize.xy))); vec3 bd = wet > 0.0 && uSize.w < 0.5 ? beads(vQ * uSize.xy / 15.0, uLife.w) : vec3(0); bd *= wet; nx += bd.x * 0.75; ny -= bd.y * 0.75; { float l2 = nx * nx + ny * ny; if (l2 > 0.96) { float s = 0.98 / sqrt(l2); nx *= s; ny *= s; } }
  vec3 n = vec3(nx, ny, sqrt(max(0.03, 1.0 - nx * nx - ny * ny))); n = normalize(mix(n, vec3(0.0, 0.1, 1.0), keep * 0.85));
  mat3 R3 = mat3(uModel); vec3 N = normalize(R3 * n), V = normalize(uEye.xyz - vW), k = L * uShow.y; k *= mix(1.0, 0.42 + 1.0 * max(0.0, (dot(N, uKey.xyz) + 0.45) / 1.45), uKey.w * mix(1.0, 0.35, keep)); float bright = dot(L, vec3(0.3, 0.6, 0.1));
  // what falls on him now: soft light follows the photo's own shading, so folds and skin stay what they are
  vec3 e = shine(vW, N, 0.30) + uAmb * (0.65 + 0.35 * N.y); vec3 body = mix(vec3(0.022), L * 1.25 + 0.008, 0.78); e = mix(e, min(e, vec3(0.9)), keep); k += body * e * mix(1.0, 0.45, keep);
  float seam = 0.30 + 2.4 * min(bright, 0.35); if (gl > 0.02) { float r = mix(0.50, 0.24, gl) - 0.08 * uShow.w; r = mix(r, 0.16, bd.z); k += min(glint(vW, N, V, r, vec3(0.05)), vec3(6.0)) * gl * mix(seam, 0.9, bd.z) * 1.5; float f = pow(1.0 - max(0.0, dot(N, V)), 5.0); k += (uAmb + uSkyC.rgb) * f * gl * 0.16 * seam; k *= 1.0 - 0.25 * bd.z * step(0.35, length(bd.xy)); }
  { vec2 px = 1.0 / uSize.xy, d = px * 7.0; vec2 g = vec2(textureLod(uPhoto, vQ + vec2(d.x, 0), 2.5).a - textureLod(uPhoto, vQ - vec2(d.x, 0), 2.5).a, textureLod(uPhoto, vQ + vec2(0, d.y), 2.5).a - textureLod(uPhoto, vQ - vec2(0, d.y), 2.5).a); float e1 = length(g); if (e1 > 0.03) { vec3 o3 = normalize(R3 * vec3(-g.x, g.y, 0.0)); k += rim(vW, o3, V) * e1 * e1 * (0.05 + 0.55 * min(bright, 0.6) + 0.05 * gl) * (1.0 - keep) * smoothstep(1.0, 0.97, vQ.y); } }
  if (uRim.r > 0.0) { vec2 px = 1.0 / uSize.xy; float e2 = 0.0; vec2 g2 = vec2(0); for (int i = 0; i < 2; i++) { vec2 d = px * (i == 0 ? 5.0 : 15.0); float lo = i == 0 ? 2.0 : 3.6; vec2 g = vec2(textureLod(uPhoto, vQ + vec2(d.x, 0), lo).a - textureLod(uPhoto, vQ - vec2(d.x, 0), lo).a, textureLod(uPhoto, vQ + vec2(0, d.y), lo).a - textureLod(uPhoto, vQ - vec2(0, d.y), lo).a); float l = length(g); e2 += l * l * (i == 0 ? 0.75 : 0.35); g2 += g; } vec2 o2 = vec2(-g2.x, g2.y) / (length(g2) + 0.02); float side = max(0.0, dot(o2, vec2(0.80, 0.60)) * 0.80 + 0.20) + 0.30 * max(0.0, -o2.x) * smoothstep(-0.3, 0.4, o2.y); k += uRim * e2 * side * (0.035 + 1.25 * min(bright, 0.5) + 0.075 * gl) * (1.0 - keep) * smoothstep(1.0, 0.95, vQ.y); }
  if (uShow.z > 0.0) { float d = 0.30 + 0.70 * smoothstep(0.10, 0.80, c.g), warm = smoothstep(0.10, 0.35, c.r - c.b), seen = uCut.w > 0.5 ? smoothstep(0.13, 0.32, dot(textureLod(uPhoto, vQ, 3.0).rgb, vec3(0.34))) : 1.0, m = length((vQ - uLamp.xy) * vec2(uSize.x / uSize.y, 1.0)) * uLamp.z; k += mix(vec3(1.0, 0.95, 0.86) * (0.55 * d + 5.0 * exp(-m * m * 7.0)), vec3(1.0, 0.38, 0.05) * 0.45, warm) * lamp * uShow.z * seen; }  if (uSize.w > 0.5) { if (a < 0.5) discard; o = vec4(fogged(k, vW) * uShow.x, 1.0); return; } // for the wet road
  { // the place takes him in: its colour lies on him, and the light behind him creeps a little over his outline
    vec3 h = vEnv / (dot(vEnv, vec3(0.30, 0.59, 0.11)) + 0.004); h = mix(vec3(1), clamp(h, 0.55, 1.7), uBlend.y * mix(1.0, 0.45, keep)); k *= h / dot(h, vec3(0.30, 0.59, 0.11));
    float in_ = textureLod(uPhoto, vQ, 2.4).a, e = smoothstep(0.95, 0.45, in_) * smoothstep(1.0, 0.96, vQ.y); if (e > 0.01) { vec2 sp = gl_FragCoord.xy * uPix.xy; vec3 b = vec3(0); for (int i = 0; i < 8; i++) { float q = float(i) * 2.4, r = 0.004 + 0.0022 * float(i); b += min(textureLod(uTex, sp + vec2(cos(q) * r, sin(q) * r * 1.7), 0.0).rgb, vec3(1.6)); } k = mix(k, max(k * 0.6 + b / 8.0 * 0.8, b / 8.0), e * uBlend.x * mix(1.0, 0.6, keep)); } }
  if (uCut.x > 0.0) { // he goes back into the golden drawing: the light eats along the noise from below
    float v = texture(uNoise, vQ * vec2(1.3, 1.9)).r * 0.36 + (1.0 - vQ.y) * 0.64, d = v - uCut.x * 1.10 + 0.04; float gone = smoothstep(-0.02, 0.0, d), edge = smoothstep(uCut.y, 0.0, abs(d)); float la = texture(uPhoto, vQ, 2.0).a, ln = 1.0 - smoothstep(0.0, 0.40, abs(la - 0.5)), dl = length(vec2(dFdx(bright), dFdy(bright)));
    k = k * gone + vec3(3.2, 1.55, 0.42) * edge * uCut.z; a = max(a * gone, max(edge * a, ln * 0.0)); }
  vec3 y = film(k * uFwd.w); y = mix(y, y * y * (3.0 - 2.0 * y), 0.20 * (1.0 - keep)); { vec2 v = gl_FragCoord.xy * uPix.xy - 0.5; y *= 1.0 - dot(v, v) * uBlend.z; float l = dot(y, vec3(0.30, 0.59, 0.11)); y += vec3(0.004, 0.007, 0.016) * (1.0 - l) * (1.0 - l); } y += (still(gl_FragCoord.xy + 17.0 * mod(uFrame.x, 7.0)) - 0.5) * 0.016 * (0.35 + 0.65 * sqrt(max(0.0, dot(y, vec3(0.33))))) * (1.0 - 0.6 * keep); a *= uShow.x; if (uPix.z > 0.5) a *= clear(); o = vec4(clamp(y, 0.0, 1.0) * a, a);
}`;

/* one photo in the world. at: mat4 from the photo's camera to the world */
function Rider(E, data) {
  const gl = E.gl, r = { on: true, ready: false, d: data, at: null, show: 1, base: 1, lamps: 0, wet: 0, breath: 0, wind: 1, sink: 0, cut: [0, 0.05, 1], amb: [0.02, 0.026, 0.04], rim: [0, 0, 0], wrap: 0.55, tint: 0.35, key: [0, 0, 1, 0], mirror: true, look: true }; if (!E.riderMade) { E.riderMade = true; E.program('rider', VS, FS); }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
  r.load = () => r.wait || (r.wait = Promise.all([load(data.col), load(data.aux)]).then(([a, b]) => {
    const nx = Math.round(data.w / 9), ny = Math.round(data.h / 9), c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(a, 0, 0, nx, ny); const px = g.getImageData(0, 0, nx, ny).data, full = (x, y) => { if (data.whole) return true; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < nx && Y < ny && px[(Y * nx + X) * 4 + 3] > 4) return true; } return false; };
    const id = new Int32Array((nx + 1) * (ny + 1)).fill(-1), V = [], I = [], at = (x, y) => { const k = y * (nx + 1) + x; if (id[k] < 0) { id[k] = V.length / 2; V.push(x / nx, y / ny); } return id[k]; };
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (full(x, y)) { const p = at(x, y), q = at(x + 1, y), s = at(x, y + 1), t = at(x + 1, y + 1); if ((x + y) & 1) I.push(p, s, q, q, s, t); else I.push(p, s, t, p, t, q); }
    r.mesh = E.mesh(new Float32Array(V), 8, [[0, 2, gl.FLOAT, false, 0]], V.length / 2 > 65535 ? new Uint32Array(I) : new Uint16Array(I)); let pic = a; if (data.wipe) { pic = document.createElement('canvas'); pic.width = data.w; pic.height = data.h; const q = pic.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'destination-out'; for (const [x, y, R] of data.wipe) { const s = q.createRadialGradient(x, y, R * 0.7, x, y, R); s.addColorStop(0, '#000'); s.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = s; q.fillRect(x - R, y - R, 2 * R, 2 * R); } } r.col = E.image(pic, { pre: true, aniso: 4 }); r.aux = E.image(b, { mips: false }); r.ready = true; return r; }));
  const set = (u, mir) => { if (E.seen) E.bind('uTex', E.seen); gl.uniform4f(u.uBlend, mir ? 0 : r.wrap, mir ? 0 : r.tint, mir ? 0 : r.corners || 0, r.cool || 0); gl.uniform4fv(u.uKey, r.key); gl.uniform4f(u.uSize, data.w, data.h, data.f, mir ? 1 : 0); gl.uniform4f(u.uMid, data.cx, data.cy, data.near, data.far); gl.uniformMatrix4fv(u.uModel, false, r.at); gl.uniform4f(u.uLife, r.breath, r.wind, r.sink, r.time || 0); gl.uniform4f(u.uBody, data.body[0], data.body[1], data.waist, data.neck); gl.uniform4f(u.uFace, data.face[0], data.face[1], 1 / data.face[2], 1 / data.face[3]); gl.uniform4f(u.uShow, mir && r.glass !== undefined ? r.glass : r.show, r.base, r.lamps, r.wet); gl.uniform4f(u.uCut, r.cut[0], r.cut[1], r.cut[2], r.fine && !mir ? 1 : 0); gl.uniform3fv(u.uAmb, r.amb); gl.uniform3fv(u.uRim, r.rim); gl.uniform4f(u.uPix, 1 / E.w, 1 / E.h, r.hide && !mir ? 1 : 0, 0); const l = data.lamp && data.lamp[0]; gl.uniform4f(u.uLamp, l ? l[0] : 9, l ? l[1] : 9, 11 / (l ? l[2] : 1), 1); };
  r.draw = (pass, F) => { if (!r.ready || r.show < 0.004 || !r.at || (pass === 'mirror' ? !r.mirror : pass !== 'photo')) return; const u = E.use('rider'); r.corners = F.fx ? F.fx.corners : 0; E.bind('uPhoto', r.col); E.bind('uPhotoB', r.aux); set(u, pass === 'mirror'); const cf = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE); r.mesh.draw(); if (cf) gl.enable(gl.CULL_FACE); };
  /* the photo's camera put at a place: eye, turn left or right, tilt down, size */
  r.place = (eye, yaw, pitch, s) => { s = s || 1; r.at = Rider.matrix(eye, yaw, pitch, s); r.eye = eye; r.yaw = yaw; r.scale = s; return r; };
  /* where a point of the picture is in the world (0..1 each way) */
  r.point = (u, v, z) => { const d = data, m = r.at, p = [(u * d.w - d.cx) / d.f * z, -(v * d.h - d.cy) / d.f * z, -z]; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; };
  /* calm breath of a sitting man: about fourteen a minute, a little uneven */
  r.live = (t, dt) => { r.time = t; const p = t * 0.235 + 0.018 * Math.sin(t * 0.31), f = p - Math.floor(p); r.breath = f < 0.42 ? M.soft(f / 0.42) * 2 - 1 : 1 - 2 * M.soft((f - 0.42) / 0.58); return r; };
  return r;
}
Rider.matrix = (eye, yaw, pitch, s) => { const c = Math.cos(yaw), n = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch); return new Float32Array([c * s, 0, -n * s, 0, -n * b * s, a * s, -c * b * s, 0, n * a * s, b * s, c * a * s, 0, eye[0], eye[1], eye[2], 1]); };
Core.Rider = Rider;
})();
