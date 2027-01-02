/* The renderer's tools: plain WebGL2, no library. It knows how to draw, not what the story is. */
(function () {
'use strict';

/* ---- small mathematics, matrices column by column ---- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const inv = m => {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p, t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  return new Float32Array([(f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (o * F - p * E + q * D) * t, (k * E - j * F - l * D) * t, (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (p * C - n * F - q * B) * t, (i * F - k * C + l * B) * t, (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - o * C + q * A) * t, (j * C - i * E - l * A) * t, (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (o * B - n * D - p * A) * t, (i * D - j * B + k * A) * t]);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k) => { k = k === undefined ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const persp = (tx, ty, n, f, sx, sy) => new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, sx || 0, sy || 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
const view = (e, x, y, z) => new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, sat = x => clamp(x, 0, 1), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = t => t * t * t * (t * (t * 6 - 15) + 10), mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a smooth curve through keys [s, [..], [..]]: same speed on both sides of each key */
const along = (K, s) => { let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], t = sat((s - b[0]) / h), t2 = t * t, t3 = t2 * t; return b.slice(1).map((v, k) => { k++; const f = (x, j) => { const at = q => j === undefined ? q[k] : q[k][j], m0 = i ? (at(c) - at(a)) / (c[0] - a[0]) * h : 0, m1 = i < K.length - 2 ? (at(d) - at(b)) / (d[0] - b[0]) * h : 0; return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * at(c) + (t3 - t2) * m1; }; return Array.isArray(v) ? v.map(f) : f(v); }); };
const qaxis = (a, t) => { const l = len(a) || 1, s = Math.sin(t / 2) / l; return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => { const c = cross(q, v), d = cross(q, [c[0] + q[3] * v[0], c[1] + q[3] * v[1], c[2] + q[3] * v[2]]); return [v[0] + 2 * d[0], v[1] + 2 * d[1], v[2] + 2 * d[2]]; };
const M = { mul, inv, sub, add, dot, cross, len, unit, persp, view, clamp, sat, mix, step, soft, mix3, rng, along, qaxis, qmul, qrot };

/* ---- the words every shader starts with ---- */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray;
`;
const FRAME = `
layout(std140) uniform Frame {
  mat4 uVP;     // world to screen, with the small shake that smooths the edges
  mat4 uVPold;  // the same one frame ago, without it
  mat4 uIVP;    // screen to world, without it
  vec4 uEye;    // place, time
  vec4 uFwd;    // direction, exposure
  vec4 uRes;    // size of the scene, 1 / size
  vec4 uProj;   // near, far, shake
  vec4 uBolt;   // lightning: direction towards it, strength
  vec4 uMood;   // how much of the city is lit, rain, dawn, wind
  vec4 uFog;    // colour, density
  vec4 uSkyC;   // light of the night sky, height where the fog thins
  vec4 uWave;   // the golden wave: centre, radius
  vec4 uLP[6];  // lights: place, softness
  vec4 uLC[6];  // lights: colour, half width (0: a point)
  vec4 uFrame;  // count, mirrored (1 or -1), golden lines, free
};
const float PI = 3.14159265;
float ign(vec2 p){ p += 5.588238 * mod(uFrame.x, 64.0); return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float still(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h31(float n){ vec3 p = fract(vec3(n) * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
float lin(float z){ return uProj.x * uProj.y / (uProj.y - z * (uProj.y - uProj.x)); }
vec3 fogged(vec3 c, vec3 P){ vec3 v = P - uEye.xyz; float d = length(v), h = max(0.35, uSkyC.w), y = v.y / h, k = exp(-max(uEye.y, 0.0) / h) * (abs(y) > 1e-3 ? (1.0 - exp(-y)) / y : 1.0); return mix(uFog.rgb, c, exp(-d * uFog.w * k)); }
/* a curve that can be walked back exactly: what a photo sends in comes out with its own colours */
vec3 film(vec3 x){ return clamp(x / (x + 0.155) * 1.019, 0.0, 1.0); }
vec3 unfilm(vec3 y){ y = min(y, vec3(0.995)); return 0.155 * y / (1.019 - y); }
`;
/* lights that move: blast, banners, lamps, lightning */
const LIGHTS = `
vec3 shine(vec3 P, vec3 N, float wrap){ // light that arrives at a rough surface
  vec3 c = vec3(0);
  for (int i = 0; i < 6; i++) { vec3 k = uLC[i].rgb; if (k.r + k.g + k.b < 1e-4) continue; vec3 q = uLP[i].xyz - P; float w = uLC[i].w; q.x -= clamp(-q.x, -w, w) * -1.0 * step(1e-3, w); float d2 = dot(q, q); vec3 L = q * inversesqrt(d2 + 1e-5); c += k * max(0.0, (dot(N, L) + wrap) / (1.0 + wrap)) / (d2 + uLP[i].w * uLP[i].w); }
  return c + vec3(0.62, 0.74, 1.0) * uBolt.w * (max(0.0, (dot(N, uBolt.xyz) + 0.35) / 1.35) + 0.10);
}
vec3 glint(vec3 P, vec3 N, vec3 V, float r, vec3 f0){ // the same lights on something polished
  float a = max(r * r, 0.0025), a2 = a * a; vec3 c = vec3(0);
  for (int i = 0; i < 6; i++) { vec3 k = uLC[i].rgb; if (k.r + k.g + k.b < 1e-4) continue; vec3 q = uLP[i].xyz - P; float w = uLC[i].w; if (w > 0.0) { vec3 R = reflect(-V, N); float t = clamp(R.x / max(abs(R.z), 0.05) * abs(q.z) - q.x, -w, w); q.x += t; } float d2 = dot(q, q); vec3 L = q * inversesqrt(d2 + 1e-5), H = normalize(L + V); float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.0), d = nh * nh * (a2 - 1.0) + 1.0; c += k * f0 * (a2 / (d * d * (lh * lh + 0.1) * (4.0 * r + 2.0) * PI)) * max(dot(N, L), 0.0) / (d2 + uLP[i].w * uLP[i].w); }
  vec3 H = normalize(uBolt.xyz + V); float nh = max(dot(N, H), 0.0), d = nh * nh * (a2 - 1.0) + 1.0; return c + vec3(0.62, 0.74, 1.0) * uBolt.w * f0 * min(6.0, a2 / (d * d * 0.5 * (4.0 * r + 2.0) * PI)) * max(0.0, dot(N, uBolt.xyz));
}
`;
const FULL = HEAD + `out vec2 vP; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vP = p; gl_Position = vec4(p * 2.0 - 1.0, 1.0, 1.0); }`;

function Core(canvas, opt) {
  opt = opt || {};
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.dev });
  const wide = gl && gl.getExtension('EXT_color_buffer_float'); if (!gl || !(wide || gl.getExtension('EXT_color_buffer_half_float'))) return null; // some phones know only the second one
  const par = gl.getExtension('KHR_parallel_shader_compile'), aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('OES_texture_float_linear');
  const E = { gl, w: 0, h: 0, sw: 0, sh: 0, scale: 0.7, sets: [], frameNo: 0, dev: !!opt.dev }, T2 = gl.TEXTURE_2D;

  /* ---- programs ---- samplers always sit in the same place, by name */
  const progs = {}, UNITS = { uA: 0, uB: 1, uC: 2, uCone: 3, uNoise: 4, uNoise3: 5, uDepth: 6, uTex: 7, uAdd: 8, uGlow: 9, uSoft: 10, uMirror: 11, uPhoto: 12, uPhotoB: 13, uRoad: 14, uFlame: 15 };
  E.program = (name, vs, fs) => { const p = { name, id: gl.createProgram(), u: null }; progs[name] = p; p.sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p.id, s); return s; }); gl.linkProgram(p.id); return p; };
  const finish = p => {
    if (p.u) return p; p.u = {};
    if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) throw new Error('shader ' + p.name + ': ' + p.sh.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p.id));
    const n = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); gl.useProgram(p.id); bound = p;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p.id, i), nm = a.name.replace('[0]', ''), l = gl.getUniformLocation(p.id, a.name); if (!l) continue; p.u[nm] = l; if (UNITS[nm] !== undefined) gl.uniform1i(l, UNITS[nm]); }
    const b = gl.getUniformBlockIndex(p.id, 'Frame'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.id, b, 0); return p;
  };
  E.ready = names => { if (par) for (const k of names || Object.keys(progs)) if (!progs[k].u && !gl.getProgramParameter(progs[k].id, par.COMPLETION_STATUS_KHR)) return false; return true; };
  let bound = null; E.use = name => { const p = finish(progs[name]); if (bound !== p) { gl.useProgram(p.id); bound = p; } return p.u; };

  /* ---- textures and targets ---- */
  const bind = E.bind = (name, tex, target) => { gl.activeTexture(gl.TEXTURE0 + UNITS[name]); gl.bindTexture(target || T2, tex); };
  const looks = (target, min, mag, ws, wt) => { gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, ws); gl.texParameteri(target, gl.TEXTURE_WRAP_T, wt === undefined ? ws : wt); }; E.looks = looks;
  const tex = E.tex = (w, h, fmt, filter, wrap, levels) => { const t = gl.createTexture(); bind('uTex', t); gl.texStorage2D(T2, levels || 1, fmt, w, h); const f = filter || gl.LINEAR; looks(T2, levels > 1 ? (f === gl.LINEAR ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_NEAREST) : f, f, wrap || gl.CLAMP_TO_EDGE); return t; };
  const target = E.target = (w, h, cols, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); cols.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, T2, t, 0)); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T2, depth, 0); gl.drawBuffers(cols.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, w, h, c: cols, d: depth }; };
  /* E.ease: on the way the large surfaces are drawn with fewer points into a picture of their own and laid on the page softly; standing still it is 1 and everything is drawn as fine as the screen */
  let dest = null, out = null, blank = null; E.ease = 1;
  const to = E.to = t => { t = t || dest; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t && t !== dest ? t.w : E.w, t && t !== dest ? t.h : E.h); };
  const none = gl.createVertexArray(), full = E.full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }; E.none = none;
  E.image = (img, o) => { // a picture from a file: o.srgb, o.repeat, o.mips, o.pre (colours already multiplied by their alpha)
    o = o || {}; const t = gl.createTexture(); bind('uTex', t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!o.flip);
    gl.texImage2D(T2, 0, o.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (o.mips !== false) gl.generateMipmap(T2); looks(T2, o.mips === false ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (aniso && o.mips !== false) gl.texParameterf(T2, aniso.TEXTURE_MAX_ANISOTROPY_EXT, o.aniso || 2); return o.fit ? fit(t, img.naturalWidth || img.width, img.naturalHeight || img.height, o) : t;
  };
  /* a small screen never sees all the points of a large picture: it is kept in the size this screen needs, which saves a slow computer a lot of memory (o.fit) */
  let small = null; const fit = (t, w, h, o) => { const c = canvas.width, k = c <= 1500 ? 0.66 : c <= 2000 ? 0.84 : 1; if (w * h < 1.4e6) return t; if (w > 2400) E.small = k; if (k === 1) return t; const W = Math.round(w * k), H = Math.round(h * k), n = tex(W, H, gl.RGBA8, gl.LINEAR, gl.CLAMP_TO_EDGE, 1 + Math.floor(Math.log2(Math.max(W, H)))), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, n, 0); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind('uTex', t); E.use('small'); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); bind('uTex', n); gl.generateMipmap(T2); if (aniso) gl.texParameterf(T2, aniso.TEXTURE_MAX_ANISOTROPY_EXT, o.aniso || 2); return n; };
  E.sharpen = (target, k) => { if (aniso) gl.texParameterf(target, aniso.TEXTURE_MAX_ANISOTROPY_EXT, k); };

  /* ---- meshes ---- attributes: [[location, size, type, normalised, offset, whole], ..]; inst: the same, once per copy */
  E.mesh = (data, stride, attrs, idx, inst) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const put = (d, st, at, div) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, div ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (const [l, n, t, nz, off, whole] of at) { gl.enableVertexAttribArray(l); if (whole) gl.vertexAttribIPointer(l, n, t, st, off); else gl.vertexAttribPointer(l, n, t, !!nz, st, off); if (div) gl.vertexAttribDivisor(l, 1); } return b; };
    const o = { vao, n: 0, count: 0, type: 0 }; if (data) o.vb = put(data, stride, attrs, 0); if (inst) { o.ib = put(inst.data, inst.stride, inst.attrs, 1); o.count = inst.count; }
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); o.n = idx.length; o.type = idx.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; } else if (data) o.n = data.byteLength / stride; gl.bindVertexArray(null);
    o.move = d => { gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
    o.draw = (count, from, n) => { gl.bindVertexArray(vao); const c = count === undefined ? o.count : count, m = n || o.n; if (idx) { if (c || inst) gl.drawElementsInstanced(gl.TRIANGLES, m, o.type, (from || 0) * idx.BYTES_PER_ELEMENT, c); else gl.drawElements(gl.TRIANGLES, m, o.type, (from || 0) * idx.BYTES_PER_ELEMENT); } else if (c || inst) gl.drawArraysInstanced(o.strip ? gl.TRIANGLE_STRIP : gl.TRIANGLES, from || 0, m, c); else gl.drawArrays(o.strip ? gl.TRIANGLE_STRIP : gl.TRIANGLES, from || 0, m); }; return o;
  };
  E.copies = (nv, stride, attrs, count, strip) => { const o = E.mesh(null, 0, null, null, { data: new ArrayBuffer(stride * count), stride, attrs, count }); o.n = nv; o.strip = strip; return o; }; // a shape made in the shader, many times

  /* ---- noise, made once: flat (four kinds) and deep ---- */
  const GRAD = `vec2 g2(ivec2 i, int per, float s){ i = ((i % per) + per) % per; float h = fract(sin(float(i.x) * 127.1 + float(i.y) * 311.7 + s * 17.3) * 43758.5453) * 6.2832; return vec2(cos(h), sin(h)); }
float gn(vec2 p, int per, float s){ ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(dot(g2(i, per, s), f), dot(g2(i + ivec2(1, 0), per, s), f - vec2(1, 0)), u.x), mix(dot(g2(i + ivec2(0, 1), per, s), f - vec2(0, 1)), dot(g2(i + ivec2(1, 1), per, s), f - vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p, int per, float s, int oct){ float a = 0.5, r = 0.0; for (int i = 0; i < oct; i++) { r += a * gn(p, per, s + float(i)); p *= 2.0; per *= 2; a *= 0.5; } return r; }`;
  E.program('noise2', FULL, HEAD + GRAD + `in vec2 vP; out vec4 o; void main(){ vec2 p = vP, w = vec2(fbm(p * 4.0, 4, 1.0, 5), fbm(p * 4.0, 4, 9.0, 5)); o = clamp(vec4(0.5 + fbm(p * 4.0, 4, 3.0, 7) * 1.25, 0.5 + fbm(p * 4.0 + w * 1.6, 4, 23.0, 7) * 1.3, 0.5 + fbm(p * 16.0, 16, 41.0, 5) * 1.3, 0.5 + gn(p * 128.0, 128, 2.0) * 0.8 + gn(p * 256.0, 256, 4.0) * 0.5), 0.0, 1.0); }`);
  E.program('noise3', FULL, HEAD + `in vec2 vP; out vec4 o; uniform float uZ;
vec3 g3(ivec3 i, int per, float s){ i = ((i % per) + per) % per; vec3 p = vec3(i) + s * 7.7; p = fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); return p * 2.0 - 1.0; }
float gn(vec3 p, int per, float s){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * (3.0 - 2.0 * f); float r = 0.0; for (int k = 0; k < 8; k++) { ivec3 c = ivec3(k & 1, k >> 1 & 1, k >> 2); vec3 w = mix(1.0 - u, u, vec3(c)); r += w.x * w.y * w.z * dot(g3(i + c, per, s), f - vec3(c)); } return r; }
void main(){ vec3 p = vec3(vP, uZ); float n = gn(p * 3.0, 3, 1.0) * 0.55 + gn(p * 6.0, 6, 2.0) * 0.30 + gn(p * 12.0, 12, 3.0) * 0.17; o = vec4(clamp(0.5 + n * 0.95, 0.0, 1.0)); }`);
  E.noise = () => {
    let N = 1024, t = tex(N, N, gl.RGBA8, gl.LINEAR, gl.REPEAT, 11), f = target(N, N, [t]); to(f); E.use('noise2'); full(); bind('uNoise', t); gl.generateMipmap(T2); E.sharpen(T2, 4);
    N = 48; t = gl.createTexture(); bind('uNoise3', t, gl.TEXTURE_3D); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, N, N, N); f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, N, N); const u = E.use('noise3');
    for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z); gl.uniform1f(u.uZ, (z + 0.5) / N); full(); }
    looks(gl.TEXTURE_3D, gl.LINEAR, gl.LINEAR, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  /* ---- steps that work on the whole picture ---- */
  /* each frame looks a little beside the last one; put together they are smooth, and nothing flickers */
  E.program('calm', FULL, HEAD + FRAME + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uAdd, uDepth; uniform float uKeep;
vec3 sq(vec3 c){ c = clamp(c, vec3(0), vec3(6e4)); return c / (1.0 + max(c.r, max(c.g, c.b))); } vec3 un(vec3 c){ return c / max(1e-3, 1.0 - max(c.r, max(c.g, c.b))); }
void main(){
  ivec2 hi = ivec2(uRes.xy) - 1; vec2 at = (vP - uProj.zw * 0.5) * uRes.xy; ivec2 i = clamp(ivec2(floor(at)), ivec2(0), hi); vec2 off = at - vec2(i) - 0.5; vec3 m = sq(texelFetch(uTex, i, 0).rgb), lo = m, up = m, a = m, a2 = m * m; float z = texelFetch(uDepth, i, 0).r;
  const ivec2 K[8] = ivec2[8](ivec2(-1, 0), ivec2(1, 0), ivec2(0, -1), ivec2(0, 1), ivec2(-1, -1), ivec2(1, -1), ivec2(-1, 1), ivec2(1, 1)); vec3 cr = m * 4.0;
  for (int k = 0; k < 8; k++) { ivec2 j = clamp(i + K[k], ivec2(0), hi); vec3 c = sq(texelFetch(uTex, j, 0).rgb); a += c; a2 += c * c; if (k < 4) { z = min(z, texelFetch(uDepth, j, 0).r); lo = min(lo, c); up = max(up, c); cr += c; } }
  a /= 9.0; vec3 sd = sqrt(max(vec3(0), a2 / 9.0 - a * a)); lo = max(lo - 0.004, a - sd * 1.35); up = min(up + 0.004, a + sd * 1.35); lo = min(lo, m); up = max(up, m);
  vec4 w = uIVP * vec4(vP * 2.0 - 1.0, z * 2.0 - 1.0, 1.0), q = uVPold * vec4(w.xyz / w.w, 1.0); vec2 p = q.xy / q.w * 0.5 + 0.5;
  if (uKeep < 0.01 || q.w <= 0.0 || any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1)))) { o = vec4(un(mix(m, cr / 8.0, 0.5)), 1.0); return; }
  vec2 sz = vec2(textureSize(uAdd, 0)), s = p * sz, c1 = floor(s - 0.5) + 0.5, f = s - c1, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2, p0 = (c1 - 1.0) / sz, p3 = (c1 + 2.0) / sz, p12 = (c1 + w2 / w12) / sz;
  vec4 r = vec4(texture(uAdd, vec2(p12.x, p0.y)).rgb, 1.0) * w12.x * w0.y + vec4(texture(uAdd, vec2(p0.x, p12.y)).rgb, 1.0) * w0.x * w12.y + vec4(texture(uAdd, p12).rgb, 1.0) * w12.x * w12.y + vec4(texture(uAdd, vec2(p3.x, p12.y)).rgb, 1.0) * w3.x * w12.y + vec4(texture(uAdd, vec2(p12.x, p3.y)).rgb, 1.0) * w12.x * w3.y;
  vec3 h = clamp(sq(max(vec3(0), r.rgb / r.a)), lo, up); if (any(isnan(h)) || any(isinf(h))) h = m; /* one bad point must not stay and grow */ float mv = length((p - vP) * sz); float near = exp(-2.6 * dot(off, off)) * 1.35; o = vec4(un(mix(m, h, 1.0 - (1.0 - uKeep * mix(1.0, 0.90, min(1.0, mv * 0.08))) * near)), 1.0);
}`);
  E.program('down', FULL, HEAD + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uAdd; uniform float uFirst; void main(){ vec2 e = 1.0 / vec2(textureSize(uTex, 0)); vec3 c = texture(uTex, vP).rgb * 4.0 + texture(uTex, vP - e).rgb + texture(uTex, vP + e).rgb + texture(uTex, vP + vec2(e.x, -e.y)).rgb + texture(uTex, vP + vec2(-e.x, e.y)).rgb; c /= 8.0; if (uFirst > 0.5) { vec4 s = texture(uAdd, vP); c = c * (1.0 - s.a) + s.rgb; float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.55, 2.2, l) * min(1.0, 12.0 / max(l, 1e-3)); } o = vec4(c, 1.0); }`);
  E.program('up', FULL, HEAD + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uAdd; void main(){ vec2 e = 1.0 / vec2(textureSize(uTex, 0)); vec3 c = texture(uTex, vP + vec2(-e.x, 0)).rgb + texture(uTex, vP + vec2(e.x, 0)).rgb + texture(uTex, vP + vec2(0, e.y)).rgb + texture(uTex, vP - vec2(0, e.y)).rgb + 2.0 * (texture(uTex, vP + vec2(-e.x, e.y) * 0.5).rgb + texture(uTex, vP + e * 0.5).rgb + texture(uTex, vP - e * 0.5).rgb + texture(uTex, vP + vec2(e.x, -e.y) * 0.5).rgb); o = vec4(c / 12.0 * 0.92 + texture(uAdd, vP).rgb, 1.0); }`);
  E.program('small', FULL, HEAD + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uTex; void main(){ vec2 d = 0.25 / vec2(textureSize(uTex, 0)); o = 0.25 * (textureLod(uTex, vP + d, 0.0) + textureLod(uTex, vP - d, 0.0) + textureLod(uTex, vP + vec2(d.x, -d.y), 0.0) + textureLod(uTex, vP + vec2(-d.x, d.y), 0.0)); }`);
  E.program('lay', FULL, HEAD + `in vec2 vP; layout(location=0) out vec4 o; uniform sampler2D uTex; uniform vec4 uPart; void main(){ o = vec4(texture(uTex, min(vP * uPart.xy, uPart.xy - uPart.zw)).rgb, 1.0); }`);
  E.program('final', FULL, HEAD + FRAME + `in vec2 vP; out vec4 o; uniform sampler2D uTex, uGlow, uSoft; uniform vec4 uFx, uTone; // glow, corners, flash, grain | lift of the shadows, colour of the lights
void main(){
  vec2 sz = vec2(textureSize(uTex, 0)), s = vP * sz, c1 = floor(s - 0.5) + 0.5, f = s - c1; const float K = 0.72; vec2 w0 = f * (-K + f * (2.0 * K - K * f)), w1 = 1.0 + f * f * ((K - 3.0) + (2.0 - K) * f), w2 = f * (K + f * ((3.0 - 2.0 * K) - (2.0 - K) * f)), w3 = f * f * (-K + K * f), w12 = w1 + w2, p0 = (c1 - 1.0) / sz, p3 = (c1 + 2.0) / sz, p12 = (c1 + w2 / w12) / sz;
  vec4 r = vec4(texture(uTex, vec2(p12.x, p0.y)).rgb, 1.0) * w12.x * w0.y + vec4(texture(uTex, vec2(p0.x, p12.y)).rgb, 1.0) * w0.x * w12.y + vec4(texture(uTex, p12).rgb, 1.0) * w12.x * w12.y + vec4(texture(uTex, vec2(p3.x, p12.y)).rgb, 1.0) * w3.x * w12.y + vec4(texture(uTex, vec2(p12.x, p3.y)).rgb, 1.0) * w12.x * w3.y;
  vec3 c = max(vec3(0), r.rgb / r.a); vec4 so = texture(uSoft, vP); c = c * (1.0 - so.a) + so.rgb; c += texture(uGlow, vP).rgb * uFx.x; c += vec3(0.80, 0.88, 1.0) * uFx.z;
  c = film(c * uFwd.w); float l = dot(c, vec3(0.30, 0.59, 0.11)); c = mix(vec3(l), c, 1.06); c = mix(c, c * c * (3.0 - 2.0 * c), 0.42); c += uTone.rgb * (1.0 - l) * (1.0 - l);
  vec2 v = vP - 0.5; c *= 1.0 - dot(v, v) * uFx.y; float g = still(gl_FragCoord.xy + 17.0 * mod(uFrame.x, 7.0)) - 0.5; o = vec4(c + g * (uFx.w * (0.35 + 0.65 * sqrt(max(l, 0.0))) + 1.0 / 255.0), 1.0);
}`);

  /* ---- sizes ---- */
  let S = null; const H = wide ? gl.R11F_G11F_B10F : gl.RGBA16F, F16 = gl.RGBA16F;
  E.resize = (w, h, scale) => {
    const sw = Math.max(2, Math.round(w * scale)), sh = Math.max(2, Math.round(h * scale)); if (w === E.w && h === E.h && sw === E.sw && sh === E.sh) return;
    if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; E.w = w; E.h = h; E.sw = sw; E.sh = sh; E.scale = scale; E.fresh = true; E.seen = null;
    if (S) for (const k in S) { gl.deleteFramebuffer(S[k].f); S[k].c.forEach(t => gl.deleteTexture(t)); if (S[k].d) gl.deleteTexture(S[k].d); }
    const D = gl.DEPTH_COMPONENT24, mw = Math.max(2, Math.round(sw * 0.5)), mh = Math.max(2, Math.round(sh * 0.5)), lv = 1 + Math.floor(Math.log2(Math.max(mw, mh))); S = {};
    S.scene = target(sw, sh, [tex(sw, sh, H)], tex(sw, sh, D, gl.NEAREST)); const up = Math.min(1, scale * 1.5), pw = Math.max(sw, Math.round(w * up)), ph = Math.max(sh, Math.round(h * up)); S.h0 = target(pw, ph, [tex(pw, ph, F16)]); S.h1 = target(pw, ph, [tex(pw, ph, F16)]);
    S.mirror = target(mw, mh, [tex(mw, mh, H, gl.LINEAR, gl.CLAMP_TO_EDGE, Math.min(lv, 6))], tex(mw, mh, D, gl.NEAREST)); S.soft = target(mw, mh, [tex(mw, mh, F16)]);
    let a = sw, b = sh; for (let i = 0; i < 6; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); S['g' + i] = target(a, b, [tex(a, b, H)]); if (i < 5) S['u' + i] = target(a, b, [tex(a, b, H)]); } E.S = S;
  };

  E.sound = () => { for (const k in E.S) { gl.bindFramebuffer(gl.FRAMEBUFFER, E.S[k].f); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true; }; // can this card really draw into what was made for it?

  /* ---- one frame ---- the sets draw themselves: set.draw(pass, F), pass: 'mirror' | 'main' | 'soft' | 'back' | 'photo' | 'front' */
  const UB = new Float32Array(48 + 9 * 4 + 24 + 24 + 4), ubo = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferData(gl.UNIFORM_BUFFER, UB.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);
  const HAL = [[.5, .333], [.25, .667], [.75, .111], [.125, .444], [.625, .778], [.375, .222], [.875, .556], [.0625, .889]], MIR = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const TQ = opt.dev && gl.getExtension('EXT_disjoint_timer_query_webgl2'), run = []; E.prof = null; // time per step, only on the test page
  const mark = name => { if (!TQ || !E.prof) return; if (run.on) { gl.endQuery(TQ.TIME_ELAPSED_EXT); run.on = false; } if (name) { const q = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, q); run.push([name, q]); run.on = true; } while (run.length && gl.getQueryParameter(run[0][1], gl.QUERY_RESULT_AVAILABLE)) { const [k, q] = run.shift(), p = E.prof[k] = E.prof[k] || [0, 0]; p[0] += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; p[1]++; gl.deleteQuery(q); } };
  const fill = (F, VP, eye, mir) => {
    UB.set(VP, 0); UB.set([...eye, F.time, ...F.dir, F.exposure], 48); UB[59] = 0; UB.set([E.sw, E.sh, 1 / E.sw, 1 / E.sh, F.near, F.far, F.jx, F.jy, ...F.bolt, ...F.mood, ...F.fog, ...F.sky, ...F.wave], 56);
    for (let i = 0; i < 6; i++) { const l = F.lights[i]; if (l && l.k > 0) { UB.set([...l.p, l.s], 84 + i * 4); UB.set([l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k, l.w || 0], 108 + i * 4); } else { UB.set([0, 0, 0, 1], 84 + i * 4); UB.set([0, 0, 0, 0], 108 + i * 4); } }
    UB.set([E.frameNo, mir, F.lines || 0, F.free || 0], 132); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, UB);
  };
  const ease = () => { const k = E.ease; if (k > 0.985) return; if (!out || out.w !== E.w || out.h !== E.h) { if (out) { gl.deleteFramebuffer(out.f); gl.deleteTexture(out.c[0]); gl.deleteTexture(out.d); } out = target(E.w, E.h, [tex(E.w, E.h, gl.RGBA8)], tex(E.w, E.h, gl.DEPTH_COMPONENT24, gl.NEAREST)); } dest = out; E.w = Math.round(out.w * k); E.h = Math.round(out.h * k); };
  const lay = () => { if (!dest) return; const x = E.w / out.w, y = E.h / out.h, b = gl.isEnabled(gl.BLEND); dest = null; E.w = out.w; E.h = out.h; to(null); gl.disable(gl.BLEND); bind('uTex', out.c[0]); const u = E.use('lay'); gl.uniform4f(u.uPart, x, y, 0.5 / out.w, 0.5 / out.h); full(); bind('uTex', blank = blank || tex(1, 1, gl.RGBA8)); if (b) gl.enable(gl.BLEND); };
  let old = null, flip = 0;
  /* F: eye, at | fwd, up, tx, ty, near, far, shift, time, exposure, bolt, mood, fog, sky, wave, lights, lines, fx{glow, corners, flash, grain}, tone, mirror, still */
  E.frame = F => {
    const z = F.fwd ? F.fwd.map(x => -x) : unit(sub(F.eye, F.at)), x = unit(cross(F.up || [0, 1, 0], z)), y = cross(z, x), V = view(F.eye, x, y, z), sh = F.shift || [0, 0], smooth = F.still !== true; F.dir = z.map(v => -v); F.right = x; F.upv = y;
    const j = HAL[E.frameNo % 8]; F.jx = smooth ? (j[0] - 0.5) * 2 / E.sw : 0; F.jy = smooth ? (j[1] - 0.5) * 2 / E.sh : 0;
    const P0 = persp(F.tx, F.ty, F.near, F.far, sh[0], sh[1]), VP0 = mul(P0, V), VP = mul(persp(F.tx, F.ty, F.near, F.far, sh[0] + F.jx, sh[1] + F.jy), V); E.VP = VP0; if (!old || E.fresh) old = VP0;
    dest = null; ease();
    UB.set(old, 16); UB.set(inv(VP0), 32); fill(F, VP, F.eye, 1); bound = null; const all = p => { for (const s of E.sets) if (s.on !== false) s.draw(p, F); };
    if (F.hide) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); to(null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); all('front'); lay(); all('last'); gl.disable(gl.BLEND); gl.depthMask(true); E.fresh = true; E.frameNo++; return; }
    if (!F.room) { // F.room: a dark room hides the whole street, so nothing of it is drawn
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    if (F.mirror !== false) { // what the wet street sees
      mark('mirror'); fill(F, mul(VP0, MIR), [F.eye[0], -F.eye[1], F.eye[2]], -1); to(S.mirror); gl.clearColor(F.fog[0], F.fog[1], F.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); all('mirror'); gl.frontFace(gl.CCW); bind('uMirror', S.mirror.c[0]); gl.generateMipmap(T2); fill(F, VP, F.eye, 1);
    }
    mark('main'); to(S.scene); bind('uDepth', null); gl.clear(gl.DEPTH_BUFFER_BIT); all('main');
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); bind('uDepth', S.scene.d);
    mark('calm'); const hN = flip ? S.h1 : S.h0, hO = flip ? S.h0 : S.h1; flip ^= 1; to(hN); bind('uTex', S.scene.c[0]); bind('uAdd', hO.c[0]); { const u = E.use('calm'); gl.uniform1f(u.uKeep, E.fresh || !smooth ? 0 : (F.keep || 0.90)); } full(); E.fresh = false; old = VP0; E.seen = hN.c[0];
    mark('soft'); to(S.soft); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); all('soft'); gl.disable(gl.BLEND);
    mark('glow'); { const u = E.use('down'); let src = hN.c[0]; bind('uAdd', S.soft.c[0]); for (let i = 0; i < 6; i++) { to(S['g' + i]); bind('uTex', src); gl.uniform1f(u.uFirst, i ? 0 : 1); full(); src = S['g' + i].c[0]; } E.use('up'); for (let i = 4; i >= 0; i--) { to(S['u' + i]); bind('uTex', src); bind('uAdd', S['g' + i].c[0]); full(); src = S['u' + i].c[0]; } bind('uGlow', src); }
    mark('final'); to(null); bind('uTex', hN.c[0]); bind('uSoft', S.soft.c[0]); { const u = E.use('final'), fx = F.fx || {}; gl.uniform4f(u.uFx, fx.glow === undefined ? 0.10 : fx.glow, fx.corners === undefined ? 0.6 : fx.corners, fx.flash || 0, fx.grain === undefined ? 0.022 : fx.grain); gl.uniform4fv(u.uTone, F.tone || [0.004, 0.007, 0.016, 0]); } full();
    } else { mark('room'); E.fresh = true; to(null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); }
    mark('over'); UB.set(VP0, 0); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, UB, 0, 16); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); all('back'); if (!F.room && !F.veiled) lay();
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); all('photo'); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); all('front'); lay(); all('last'); gl.disable(gl.BLEND); gl.depthMask(true); mark(); E.frameNo++;
  };
  E.screen = p => { const m = E.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w + 1) / 2, ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w + 1) / 2, w]; };
  /* the way one looks through a point of the screen (0..1 from the left, 0..1 from below) */
  E.look = (x, y) => { const m = inv(E.VP), p = z => { const a = [x * 2 - 1, y * 2 - 1, z, 1], o = [0, 1, 2, 3].map(r => m[r] * a[0] + m[4 + r] * a[1] + m[8 + r] * a[2] + m[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }; return unit(sub(p(1), p(-1))); };
  return E;
}
Object.assign(Core, { M, HEAD, FRAME, LIGHTS, FULL }); window.Core = Core;
})();
