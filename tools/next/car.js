/* A luxury coupe made of curves, no brand. Front is +x, up is +y, metres. Everything is laid on one body surface, so the golden
   drawing and the finished car are the same shape. */
import * as THREE from 'three';

export const GOLD = new THREE.Color('#ffbe55');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* smooth curve through points [x, y] that never overshoots */
const curve = pts => { const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };

const top = curve([[-2.34, 0.70], [-2.28, 0.86], [-2.1, 0.935], [-1.5, 0.955], [-0.5, 0.925], [0.6, 0.905], [1.2, 0.865], [1.7, 0.79], [2.05, 0.70], [2.24, 0.61], [2.34, 0.48]]);
const bottom = curve([[-2.34, 0.46], [-2.2, 0.31], [-1.8, 0.21], [-1, 0.17], [1.5, 0.16], [2.1, 0.17], [2.28, 0.21], [2.34, 0.30]]);
const wide = curve([[-2.34, 0.66], [-2.26, 0.79], [-2, 0.90], [-1.4, 0.965], [-0.7, 0.915], [0.1, 0.885], [0.8, 0.91], [1.4, 0.95], [1.85, 0.89], [2.15, 0.74], [2.28, 0.56], [2.34, 0.36]]);
const roof = curve([[-2.0, 0.94], [-1.5, 1.09], [-1, 1.225], [-0.45, 1.305], [-0.05, 1.31], [0.25, 1.255], [0.65, 1.08], [1.08, 0.88]]);
const cabin = curve([[-2.0, 0.50], [-1.5, 0.66], [-0.8, 0.755], [0.1, 0.775], [0.6, 0.74], [0.9, 0.66], [1.08, 0.50]]);
/* half a cross-section, from under the floor round the side to the middle of the bonnet: [how wide, how high] */
const ring = new THREE.CatmullRomCurve3([[0, 0], [0.55, 0], [0.86, 0.005], [0.955, 0.06], [0.975, 0.2], [0.955, 0.38], [0.965, 0.55], [1, 0.71], [0.985, 0.775], [0.90, 0.86], [0.72, 0.935], [0.42, 0.985], [0, 1]].map(p => V(p[0], p[1], 0)), false, 'centripetal');
const dome = new THREE.CatmullRomCurve3([[1, -0.12], [0.985, 0.12], [0.94, 0.4], [0.87, 0.68], [0.79, 0.86], [0.66, 0.955], [0.36, 0.992], [0, 1]].map(p => V(p[0], p[1], 0)), false, 'centripetal');
export const skin = (x, s, side = 1) => { const p = ring.getPoint(s), b = bottom(x); return V(x, b + (top(x) - b) * p.y, side * wide(x) * p.x); };
export const glass = (x, s, side = 1) => { const p = dome.getPoint(s), b = top(x) - 0.03; return V(x, b + Math.max(0.004, roof(x) - b) * p.y, side * cabin(x) * p.x); };

function loft(fn, x0, x1, nx, ns) {
  const pos = [], tag = [], index = [], cols = ns * 2 + 1;
  for (let i = 0; i <= nx; i++) { const u = i / nx, e = u + Math.sin(u * Math.PI * 2) * -0.11, x = x0 + (x1 - x0) * e; for (let j = 0; j < cols; j++) { const k = j / ns, side = k <= 1 ? 1 : -1, s = k <= 1 ? k : 2 - k, p = fn(x, s, side); pos.push(p.x, p.y, p.z); tag.push(s); } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + cols; index.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [i, flip] of [[0, 0], [nx, 1]]) { const o = i * cols, c = pos.length / 3, x = pos[o * 3]; let y = 0; for (let j = 0; j < cols; j++) y += pos[(o + j) * 3 + 1]; pos.push(x, y / cols, 0); tag.push(0.5); for (let j = 0; j < cols; j++) { const p = o + j, q = o + (j + 1) % cols; flip ? index.push(c, q, p) : index.push(c, p, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(tag, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}

const AXLES = [1.42, -1.40], R = 0.355;
export function Car() {
  const car = new THREE.Group(), U = { uCar: { value: new THREE.Matrix4() }, uSweep: { value: 3 }, uDraw: { value: 0 }, uInk: { value: 1 }, uLamp: { value: 0 } };
  /* every material appears along a burning edge that runs from the tail to the nose */
  const dress = (mat, extra = {}) => { mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform mat4 uCar; varying vec3 vCar; varying float vS; ${extra.tag ? 'attribute float aS;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\nvCar = (uCar * modelMatrix * vec4(transformed, 1.0)).xyz; vS = ${extra.tag ? 'aS' : '0.0'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSweep, uLamp; varying vec3 vCar; varying float vS;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vCar.x > uSweep) discard; ${extra.cut || ''}`).replace('#include <color_fragment>', `#include <color_fragment>\n${extra.color || ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra.rough || ''}`)
      .replace('#include <opaque_fragment>', `${extra.end || ''}\noutgoingLight += vec3(3.0, 1.7, 0.55) * smoothstep(0.10, 0.0, uSweep - vCar.x);\n#include <opaque_fragment>`); }; mat.customProgramCacheKey = () => JSON.stringify(extra); return mat; };

  const arch = AXLES.map(x => `if (abs(vCar.z) > 0.45 && distance(vCar.xy, vec2(${x.toFixed(2)}, ${R})) < 0.402) discard;`).join(' ');
  const paint = dress(new THREE.MeshPhysicalMaterial({ color: '#0b1020', metalness: 0.62, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.25, side: THREE.DoubleSide }), { tag: 1, cut: arch,
    color: `float under = smoothstep(0.30, 0.25, vCar.y); diffuseColor.rgb *= 1.0 - under * 0.9;
      float mouth = smoothstep(2.10, 2.13, vCar.x) * smoothstep(0.255, 0.27, vCar.y) * smoothstep(0.455, 0.44, vCar.y) * smoothstep(0.50, 0.485, abs(vCar.z)); float slat = step(0.45, fract(vCar.y * 34.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.002) + slat * 0.03, mouth);
      float seam = 0.0; for (int i = 0; i < 2; i++) { float sx = i == 0 ? 0.70 - 0.10 * smoothstep(0.5, 0.2, vCar.y) : -0.62 + 0.10 * smoothstep(0.5, 0.2, vCar.y); seam = max(seam, smoothstep(0.0065, 0.003, abs(vCar.x - sx)) * step(0.25, vCar.y) * step(0.55, abs(vCar.z))); }
      seam = max(seam, smoothstep(0.0055, 0.0025, abs(abs(vCar.z) - 0.66 + 0.10 * smoothstep(1.0, 2.1, vCar.x))) * step(0.98, vCar.x) * step(vCar.x, 2.06) * step(0.6, vS));`,
    end: `if (!gl_FrontFacing) outgoingLight = vec3(0.0); outgoingLight *= 1.0 - seam * 0.92; outgoingLight *= 1.0 - mouth * 0.75;` });
  const house = dress(new THREE.MeshPhysicalMaterial({ color: '#05070c', metalness: 0.1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.15 }), { tag: 1,
    color: `float rail = smoothstep(0.655, 0.665, vS) * smoothstep(0.765, 0.755, vS), lid = smoothstep(0.755, 0.765, vS) * smoothstep(-1.02, -1.0, vCar.x) * smoothstep(0.20, 0.18, vCar.x), solid = max(rail, lid); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0035, 0.0055, 0.014), solid);` });
  const add = (g, m, shadow = true) => { const x = new THREE.Mesh(g, m); x.castShadow = shadow; x.frustumCulled = false; car.add(x); return x; };
  add(loft(skin, -2.34, 2.34, 150, 56), paint); add(loft(glass, -2.0, 1.08, 90, 34), house);

  const chrome = dress(new THREE.MeshStandardMaterial({ color: '#cfd3da', metalness: 1, roughness: 0.18 })), black = dress(new THREE.MeshStandardMaterial({ color: '#07080a', metalness: 0.2, roughness: 0.75 })), rimMat = dress(new THREE.MeshStandardMaterial({ color: '#8f949e', metalness: 1, roughness: 0.24, envMapIntensity: 1.3 })), gold = dress(new THREE.MeshStandardMaterial({ color: '#e2b04a', metalness: 1, roughness: 0.25 }));
  const lamp = (c, k) => { const m = dress(new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), { end: `outgoingLight *= 0.05 + ${k.toFixed(1)} * uLamp;` }); return m; }, white = lamp('#fff3dc', 1.6), red = lamp('#ff2a1c', 1.1);
  const line = (fn, a, b, r, m, n = 40) => { const p = []; for (let i = 0; i <= n; i++) p.push(fn(a + (b - a) * i / n)); return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n * 2, r, 8), m, false); };
  for (const side of [1, -1]) {
    line(x => skin(x, 0.60, side).multiply(V(1.001, 1, 1.004)), 1.86, 2.26, 0.011, white); line(x => skin(x, 0.565, side).multiply(V(1.001, 1, 1.004)), 2.02, 2.27, 0.005, white);
    line(x => glass(x, 0.135, side).multiply(V(1, 1, 1.004)), -1.62, 0.84, 0.006, chrome); line(x => skin(x, 0.245, side).multiply(V(1, 1, 1.003)), -0.92, 0.95, 0.006, chrome);
    const m = add(new THREE.SphereGeometry(0.1, 32, 20), paint); m.geometry.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count), 1)); m.scale.set(0.85, 0.62, 1.05); m.position.set(0.62, 1.005, side * 0.955);
    const arm = add(new THREE.CylinderGeometry(0.014, 0.02, 0.2, 10), black); arm.rotation.x = Math.PI / 2; arm.position.set(0.63, 0.965, side * 0.85);
  }
  line(z => { const p = V(-2.325, 0.745, z); p.x += Math.pow(Math.abs(z) / 0.8, 3) * 0.13; return p; }, -0.76, 0.76, 0.012, red);

  /* wheels */
  const wheels = [];
  const tyre = new THREE.LatheGeometry([[0.262, -0.115], [0.300, -0.128], [0.338, -0.122], [R, -0.095], [R, 0.095], [0.338, 0.122], [0.300, 0.128], [0.262, 0.115]].map(p => new THREE.Vector2(p[0], p[1])), 72), barrel = new THREE.CylinderGeometry(0.262, 0.262, 0.2, 56, 1, true), lip = new THREE.TorusGeometry(0.264, 0.008, 12, 80), disc = new THREE.CylinderGeometry(0.17, 0.17, 0.02, 48), hub = new THREE.CylinderGeometry(0.036, 0.042, 0.03, 32);
  const spoke = (() => { const s = new THREE.Shape(); s.moveTo(-0.012, 0.02).lineTo(-0.017, 0.262).lineTo(0.017, 0.262).lineTo(0.012, 0.02); return new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 2 }); })();
  const well = dress(new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide }));
  for (const x of AXLES) for (const side of [1, -1]) {
    const w = new THREE.Group(), spin = new THREE.Group(); w.position.set(x, R, side * 0.815); if (side < 0) w.rotation.y = Math.PI; w.add(spin); car.add(w); wheels.push({ spin, side });
    const put = (g, m, z = 0, up = false) => { const k = new THREE.Mesh(g, m); k.position.z = z; if (up) k.rotation.x = Math.PI / 2; k.frustumCulled = false; k.castShadow = true; spin.add(k); return k; };
    put(tyre, black, 0, true); const b = put(barrel, dress(new THREE.MeshStandardMaterial({ color: '#15171b', metalness: 0.8, roughness: 0.5, side: THREE.DoubleSide })), 0, true); b.castShadow = false; put(lip, rimMat, 0.108); put(disc, chrome, -0.02, true); put(hub, gold, 0.105, true);
    for (let i = 0; i < 10; i++) for (const o of [-0.075, 0.075]) { const k = put(spoke, rimMat, 0.074); k.rotation.z = i / 10 * Math.PI * 2 + o; }
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.5, 48, 1, true), well); hole.rotation.x = Math.PI / 2; hole.position.set(x, R, side * 0.62); car.add(hole); const end = new THREE.Mesh(new THREE.CircleGeometry(0.41, 48), well); end.position.set(x, R, side * 0.44); car.add(end);
  }

  /* ---- the golden drawing: one pen, stroke after stroke ---- */
  const strokes = [], arc = (x, r, z) => Array.from({ length: 49 }, (_, i) => V(x + Math.cos(-Math.PI / 2 + i / 48 * Math.PI * 2) * r, R + Math.sin(-Math.PI / 2 + i / 48 * Math.PI * 2) * r, z)), span = (fn, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => fn(a + (b - a) * i / n));
  const ridge = x => V(x, Math.max(top(x), x > -2 && x < 1.08 ? roof(x) : 0) + 0.004, 0);
  strokes.push([V(-13, 0.012, -5.5), V(-9, 0.012, -1.2), V(-6, 0.012, 0.9), V(-4, 0.05, 0.6), V(-2.8, 0.42, 0.15), ...span(ridge, -2.34, 2.34, 110)]);
  strokes.push([...span(x => skin(x, 0.60, 1), 2.34, -2.34)]);
  strokes.push([...span(x => skin(x, 0.24, 1), -2.3, 2.3)]);
  strokes.push(arc(AXLES[0], 0.40, 0.955), arc(AXLES[0], 0.262, 0.925), arc(AXLES[1], 0.40, 0.965), arc(AXLES[1], 0.262, 0.925));
  strokes.push([...span(x => glass(x, 0.13, 1), -1.75, 0.95), ...span(x => glass(x, 0.66, 1), 0.92, -1.72)]);
  const ends = [...span(x => skin(x, 0.60, -1), 2.34, -2.34)]; strokes.push(ends, [...span(x => glass(x, 0.66, -1), -1.72, 0.92)]);
  const paths = strokes.map(p => new THREE.CatmullRomCurve3(p, false, 'centripetal')), lens = paths.map(p => p.getLength()), all = lens.reduce((a, b) => a + b); let run = 0;
  const ink = paths.map((p, i) => { const a = run / all, b = (run += lens[i]) / all, m = new THREE.ShaderMaterial({ uniforms: { uDraw: U.uDraw, uInk: U.uInk, uSpan: { value: new THREE.Vector2(a, b) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying float vA; uniform vec2 uSpan; void main(){ vA = mix(uSpan.x, uSpan.y, uv.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; uniform float uDraw, uInk; void main(){ if (vA > uDraw) discard; float hot = exp(-(uDraw - vA) * 60.0); vec3 c = mix(vec3(1.0, 0.62, 0.20), vec3(1.0, 0.93, 0.78), hot); gl_FragColor = vec4(c * uInk * (0.85 + hot), 1.0); }' });
    const t = new THREE.Mesh(new THREE.TubeGeometry(p, Math.max(60, Math.round(lens[i] * 40)), 0.0075, 6), m); t.frustumCulled = false; car.add(t); return { a, b, p, t }; });
  const pen = d => { const k = ink.find(q => d <= q.b) || ink[ink.length - 1]; return k.p.getPointAt(Math.min(1, Math.max(0, (d - k.a) / (k.b - k.a)))); };
  return { car, U, pen, ink, spin(d) { for (const w of wheels) w.spin.rotation.z = -d / R * w.side; }, update() { car.updateMatrixWorld(); U.uCar.value.copy(car.matrixWorld).invert(); for (const k of ink) k.t.visible = U.uInk.value > 0.003; } };
}
