/* What the three places after the poster building share: a photo one can walk into, panes of glass with a picture or a film on them, and the films themselves. (tools/next/venues.py) */
(function () {
'use strict';
const { HEAD, FRAME, FULL, M } = Core, { mix, sat, step } = M;
/* a photo taken from uO (height over the ground), half widths .xy, horizon .z: where a point of the world lies in it */
const LENS = `uniform vec4 uPix, uLens; // 1 / canvas, corners, grain | half widths, horizon, height it was taken from
uniform vec2 uFine; // how small the picture is shown, seconds
vec3 over(vec3 a, vec3 b){ return 1.0 - (1.0 - min(a, 1.0)) * (1.0 - min(b, 1.0)); }
vec2 turn(vec2 q){ q.x = abs(mod(q.x + 1.0, 2.0) - 1.0); q.y = abs(q.y); q.y = clamp(q.y > 1.0 ? 2.0 - q.y : q.y, 0.001, 0.999); return q; }
vec2 onto(vec3 P){ float z = max(0.5, -P.z); return vec2(0.5 + P.x / z / (2.0 * uLens.x), uLens.z - (P.y - uLens.w) / z / (2.0 * uLens.y)); }
vec2 away(vec3 d){ float z = max(0.02, -d.z); return vec2(0.5 + d.x / z / (2.0 * uLens.x), uLens.z - d.y / z / (2.0 * uLens.y)); }
vec3 done(vec3 c){ c = clamp(c, 0.0, 1.0); vec2 v = gl_FragCoord.xy * uPix.xy - 0.5; c *= 1.0 - dot(v, v) * uPix.z; float L = dot(c, vec3(0.30, 0.59, 0.11)); return max(vec3(0), c + (still(gl_FragCoord.xy + 17.0 * mod(uFrame.x, 7.0)) - 0.5) * (uPix.w * (0.35 + 0.65 * sqrt(L)) + 1.0 / 255.0)); }
float fine(float z, float z0){ return max(0.0, uFine.x + log2(max(z, 0.5) / max(z0, 0.5))); }
`;
/* ---- a pane ---- corner below on the left and two edges; kind .x: 0 picture, 1 one colour, 2 light around it, 3 writing (its own alpha; sheen 1: only its light) | the same pane once more, upside down in the floor */
const PANE_VS = HEAD + FRAME + `uniform vec3 uO, uU, uV; uniform vec4 uGrow; uniform vec2 uUp; out vec2 vQ; out vec3 vW; void main(){ vec2 q = mix(vec2(0.0), vec2(1.0), vec2(gl_VertexID & 1, gl_VertexID >> 1)); q = (q - 0.5) * (1.0 + 2.0 * uGrow.xy) + 0.5; vec3 P = uO + uU * q.x + uV * q.y; vQ = q; vW = P; if (uUp.x > 0.5) P.y = -P.y; gl_Position = uVP * vec4(P, 1.0); }`;
const PANE = HEAD + FRAME + LENS + `in vec2 vQ; in vec3 vW; layout(location=0) out vec4 o; uniform sampler2D uTex, uNoise;
uniform vec4 uCut, uForm, uInk, uRim, uKind; uniform vec2 uUp; // part of the picture | width, height, corner, border | border, brightness | outermost line, its width | kind, alpha, sheen, water
void main(){ vec2 s = uForm.xy, q = vQ; float a = uKind.y, shake = 0.0;
  if (uUp.x > 0.5) { vec3 e = uEye.xyz, P = vec3(vW.x, -vW.y, vW.z); vec2 g = mix(e.xz, P.xz, e.y / max(e.y - P.y, 1e-3)); float h = max(vW.y, 0.0); vec3 n = textureLod(uNoise, g * vec2(0.21, 0.09) + uFine.y * vec2(0.011, 0.017), 3.0).rgb + textureLod(uNoise, g * vec2(0.55, 0.22) - uFine.y * vec2(0.02, 0.013), 3.0).gbr * 0.5 - 0.75;
    float j = still(gl_FragCoord.xy + 31.0 * mod(uFrame.x, 5.0)) - 0.5; q += mix(vec2(0.0), vec2(n.x * 0.050, n.y * 0.06) * (0.25 + h), uKind.w) / s; a *= uUp.y * exp(-h * mix(0.42, 0.30, uKind.w)); shake = (j + 0.5) * 0.25; }
  a *= smoothstep(-0.004, 0.012, vW.y);
  if (uKind.x > 1.5 && uKind.x < 2.5) { vec2 d = max(abs(vQ - 0.5) * s - s * 0.5, 0.0); float l = length(d) / uForm.w; o = vec4(uInk.rgb * uInk.a * a * max(0.0, exp(-l * 3.2) - 0.0408), 0.0); return; }
  vec2 uv = mix(uCut.xy, uCut.zw, vec2(q.x, 1.0 - q.y)); if (uKind.x > 2.5) { vec4 t = texture(uTex, uv) * a; o = vec4(t.rgb * uInk.rgb * uInk.a, t.a * (1.0 - uKind.z)); return; }
  vec2 p = (q - 0.5) * s, e2 = abs(p) - s * 0.5 + uForm.z; float D = length(max(e2, 0.0)) + min(max(e2.x, e2.y), 0.0) - uForm.z, px = max(length(fwidth(vQ * s)) * 0.75, uUp.x > 0.5 ? mix(0.05 + 0.09 * max(vW.y, 0.0), 0.05 + 0.07 * max(vW.y, 0.0), uKind.w) : 1e-5), k = clamp(0.5 - D / px, 0.0, 1.0);
  vec2 z = s / max(s - 2.0 * uForm.w, vec2(1e-3)); uv = mix(uCut.xy, uCut.zw, clamp(vec2(0.5) + (vec2(q.x, 1.0 - q.y) - 0.5) * z, 0.002, 0.998)); vec3 c = uKind.x > 0.5 ? uInk.rgb : textureGrad(uTex, uv, dFdx(vQ) * z * (uCut.zw - uCut.xy), dFdy(vQ) * z * (uCut.zw - uCut.xy)).rgb * uInk.a;
  if (uUp.x > 0.5 && uKind.x < 0.5) { c = vec3(0.0); float b = (0.05 + 0.10 * max(vW.y, 0.0)) * (uCut.w - uCut.y) / s.y; for (int i = 0; i < 4; i++) { float f = (float(i) * 0.25 + shake - 0.5) * b; c += textureGrad(uTex, vec2(uv.x + f * 0.5, clamp(uv.y + f * 2.0, min(uCut.y, uCut.w) + 0.002, max(uCut.y, uCut.w) - 0.002)), dFdx(vQ) * z * (uCut.zw - uCut.xy) * 2.0, dFdy(vQ) * z * (uCut.zw - uCut.xy) * 2.0).rgb; } c *= 0.25 * uInk.a; }
  if (uKind.x < 0.5) { float gl = smoothstep(0.55, 0.0, abs(q.x * 0.75 + q.y * 0.5 - 0.95)) * uKind.z; c = over(c, vec3(0.85, 0.92, 1.0) * gl * 0.16); float r2 = max(uForm.z - uForm.w, uForm.z * 0.25); vec2 e3 = abs(p) - s * 0.5 + uForm.w + r2; float D3 = length(max(e3, 0.0)) + min(max(e3.x, e3.y), 0.0) - r2; c = mix(uInk.rgb, c, clamp(0.5 - D3 / px, 0.0, 1.0)); }
  if (uRim.w > 0.0) c = mix(c, uRim.rgb * (0.55 + 0.9 * smoothstep(-0.2, 1.0, q.y)), clamp(0.5 + (D + max(uRim.w, px * 1.3)) / px, 0.0, 1.0)); k *= a; o = vec4(done(c) * k, k); }`;

Core.Venue = (E, W) => {
  const gl = E.gl, V = { lens: [0.7, 0.394, 0.5, 1.6], wide: 2560, time: 0, water: 0 }; E.program('pane', PANE_VS, PANE);
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
  V.picture = async (name, o) => { const i = await load(`img/city/${name}.webp`); return E.image(i, Object.assign({ fit: true }, o || { aniso: 8 })); };
  const fine = F => Math.log2(V.wide * (E.small || 1) / (2 * V.lens[0]) * 2 * F.tx / E.w);
  V.look = (u, F) => { gl.uniform4f(u.uPix, 1 / E.w, 1 / E.h, F.fx.corners, F.fx.grain); gl.uniform4fv(u.uLens, V.lens); gl.uniform2f(u.uFine, fine(F), V.time); };
  /* a pane standing upright, turned by yaw, leaning by tilt. o: { at: middle, w, h, yaw, tilt, tex, cut, round, edge, ink, light, rim, kind, a, sheen, thick, mirror } */
  V.place = o => { const y = o.yaw || 0, t = o.tilt || 0, c = Math.cos(y), s = Math.sin(y), U = [c * o.w, 0, -s * o.w], n = [s * Math.cos(t), -Math.sin(t), c * Math.cos(t)], Y = [s * Math.sin(t) * o.h, Math.cos(t) * o.h, c * Math.sin(t) * o.h]; o.U = U; o.V = Y; o.n = n; o.O = [0, 1, 2].map(i => o.at[i] - U[i] / 2 - Y[i] / 2); return o; };
  const D0 = [0, 0, 1, 1], NO = [0, 0, 0, 0], DARK = [0.020, 0.022, 0.030];
  const quad = (u, o, back, up) => { gl.uniform3f(u.uO, o.O[0] - o.n[0] * back, o.O[1] - o.n[1] * back, o.O[2] - o.n[2] * back); gl.uniform3fv(u.uU, o.U); gl.uniform3fv(u.uV, o.V); gl.uniform2f(u.uUp, up ? 1 : 0, up || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const pane = (u, o, up) => { const a = o.a === undefined ? 1 : o.a; if (a < 0.004) return; const g = o.grow || 0; gl.uniform4f(u.uGrow, g / o.w, g / o.h, 0, 0); gl.uniform4f(u.uForm, o.w, o.h, o.round || 0, o.kind === 2 ? g : o.edge || 0); gl.uniform4fv(u.uCut, o.cut || D0);
    if (o.thick && !o.kind) { gl.uniform4f(u.uKind, 1, a, 0, V.water); gl.uniform4fv(u.uRim, NO); const m = o.side || [0.16, 0.165, 0.18], n = up ? 1 : 5; for (let i = n; i > 0; i--) { const k = 0.35 + 0.65 * (1 - i / n); gl.uniform4f(u.uInk, m[0] * k, m[1] * k, m[2] * k, 1); quad(u, o, o.thick * i / n, up); } }
    const i = o.ink || DARK; gl.uniform4f(u.uInk, i[0], i[1], i[2], o.light === undefined ? 1 : o.light); gl.uniform4fv(u.uRim, o.rim || NO); gl.uniform4f(u.uKind, o.kind || 0, a, o.sheen || 0, V.water); if (o.tex) E.bind('uTex', o.tex); quad(u, o, 0, up); };
  /* all panes, the far ones first; mirror: how much the floor gives back of them */
  V.panes = (F, list, mirror) => { const u = E.use('pane'), e = F.eye; V.look(u, F); gl.bindVertexArray(E.none); for (const o of list) { V.place(o); o.far = (o.at[0] - e[0]) ** 2 + (o.at[1] - e[1]) ** 2 + (o.at[2] - e[2]) ** 2; } const l = list.slice().sort((a, b) => a.z || b.z ? (a.z || 0) - (b.z || 0) : b.far - a.far); if (mirror) for (const o of l) if (o.mirror !== 0) pane(u, o, mirror * (o.mirror || 1)); for (const o of l) pane(u, o, 0); };
  /* some words as a picture: [lines], each its own cell below the other */
  V.words = (lines, size, face, color) => { const c = document.createElement('canvas'), g = c.getContext('2d'), h = Math.round(size * 1.5); g.font = `${size}px ${face}`; const w = Math.ceil(Math.max(...lines.map(t => g.measureText(t).width)) + size * 0.4); c.width = w; c.height = h * lines.length; g.font = `${size}px ${face}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = color; lines.forEach((t, i) => g.fillText(t, w / 2, h * (i + 0.52))); return { tex: E.image(c, { aniso: 8, pre: true }), ratio: w / h, n: lines.length }; };
  return V;
};

/* ---- a film on a pane ---- nothing is fetched before the visitor comes near; until it runs, a still picture stands there */
Core.clips = [];
Core.Clip = (E, name) => {
  const gl = E.gl, K = { name, t: 0, tex: null, tone: [0.3, 0.3, 0.35], length: 1, still: null }; let v = null, src = null, seen = -1, n = 0, bad = false; const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d', { willReadFrequently: true }), c2 = document.createElement('canvas'); c2.width = 32; c2.height = 18; const g2 = c2.getContext('2d'); K.soft = null; const blur = i => { try { g2.imageSmoothingQuality = 'high'; g2.globalAlpha = K.soft ? 0.5 : 1; g2.drawImage(i, 0, 0, 32, 18); const mine = !K.soft; if (mine) K.soft = gl.createTexture(); E.bind('uTex', K.soft); if (mine) E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2); } catch (e) { /* opened from the disk */ } };
  const tone = i => { try { g.drawImage(i, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data, s = [0, 0, 0]; for (let j = 0; j < 64; j += 4) for (let k = 0; k < 3; k++) s[k] += (d[j + k] / 255) ** 2 / 16; K.goal = s; } catch (e) { /* opened from the disk: the light keeps its first colour */ } };
  K.load = async () => { const i = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/city/${name}-still.webp`; }); K.still = K.tex = E.image(i, { aniso: 8 }); tone(i); if (name === 'reel') blur(i); K.tone = (K.goal || K.tone).slice(); };
  K.near = () => { if (v || E.quiet) return; v = K.v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = v.loop = true; v.preload = 'auto'; for (const a of ['muted', 'playsinline']) v.setAttribute(a, ''); v.onerror = () => { bad = true; }; v.src = `img/city/${name}.mp4${name === 'reel' ? '#t=29' : ''}`; /* begins with the work itself */ v.load(); };
  /* run: is it to be seen now? */
  K.run = (on, dt) => { K.on = on; if (K.goal) for (let i = 0; i < 3; i++) K.tone[i] += (K.goal[i] - K.tone[i]) * Math.min(1, (dt || 0) * 7); if (!v || bad) return; if (!on) { if (!v.paused) v.pause(); return; } if (v.duration) K.length = v.duration; if (!Core.hand && v.paused && v.readyState > 1) { const p = v.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') bad = true; }); }
    if (v.readyState < 2 || v.seeking || v.currentTime === seen) return; seen = K.t = v.currentTime; if (!src) { src = gl.createTexture(); E.bind('uTex', src); E.looks(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); }
    E.bind('uTex', src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); K.tex = src; if (n++ % 5 === 0) tone(v); else if (name === 'reel' && n % 5 === 3) blur(v); };
  Core.clips.push(K); return K;
};
Core.LENS = LENS;
})();
