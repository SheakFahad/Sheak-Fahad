/* The 3D hero: a golden line draws a car, the car rolls to the front, a figure of light walks up to it and becomes Sheak Fahad.
   Built into site/next/hero.js, see build.mjs. Edit this file, not the built one. */
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { Car, GOLD } from './car.js';
import { Walker } from './walker.js';

const WORK = [
  ['islamic-hub', 'Islamic Hub', 'Mobile app'],
  ['pos', 'POS System', 'Web app'],
  ['honey', 'Pure & Natural Honey', 'Product ad'],
  ['uninest', 'UniNest', 'Mobile app'],
  ['nfc-card', 'NFC Digital Card', 'Product design'],
  ['healthcare', 'HealthCare+', 'Web and mobile app'],
  ['school', 'School Management', 'Web app'],
  ['salon', 'Glamour Salon', 'Mobile app'],
];
const $ = s => document.querySelector(s);
const root = document.documentElement;
const quiet = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- the project viewer, works without 3D too ---- */
const dialog = $('#viewer'), picture = $('#viewer img');
let shown = 0;
const show = i => {
  shown = (i + WORK.length) % WORK.length;
  const [file, name, kind] = WORK[shown];
  picture.src = `img/${file}.webp`;
  picture.alt = `${name}, ${kind.toLowerCase()} designed by Sheak Fahad`;
  $('#viewer h2').textContent = name;
  $('#viewer p').textContent = kind;
  if (!dialog.open) dialog.showModal();
};
for (const b of document.querySelectorAll('[data-work]')) b.addEventListener('click', () => show(0));
$('#viewer .prev').addEventListener('click', () => show(shown - 1));
$('#viewer .next').addEventListener('click', () => show(shown + 1));
$('#viewer .close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(shown - 1); if (e.key === 'ArrowRight') show(shown + 1); });

/* ---- helpers ---- */
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });
const pixels = (img, sx, sy, sw, sh, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };

/* The photo's measured depth, kept calm and carried on past the outline so that the edge never tears */
function relief(photo, maps, w, h) {
  const a = pixels(photo, 0, 0, photo.width, photo.height, w, h), d = pixels(maps, 0, 0, maps.width / 3, maps.height / 2, w, h);
  let v = new Float32Array(w * h), m = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { m[i] = a[i * 4 + 3] > 245 ? 1 : 0; v[i] = d[i * 4] / 255 * m[i]; }
  const blur = (s, r) => { const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; for (let k = -r; k <= r; k++) n += s[y * w + Math.min(w - 1, Math.max(0, x + k))]; t[y * w + x] = n; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; for (let k = -r; k <= r; k++) n += t[Math.min(h - 1, Math.max(0, y + k)) * w + x]; o[y * w + x] = n; } return o; };
  const out = new Float32Array(w * h).fill(-1);
  for (const r of [2, 6, 16, 50]) { const bv = blur(v, r), bm = blur(m, r); for (let i = 0; i < w * h; i++) if (out[i] < 0 && bm[i] > 0.5) out[i] = bv[i] / bm[i]; }
  for (let i = 0; i < w * h; i++) if (out[i] < 0) out[i] = 0.5;
  return out;
}

async function person(aniso, rise) {
  const P = { w: 856, h: 1535, f: 3000, cx: 400, cy: 800, near: 1.925, far: 2.3808 }, MID = 2.12, W = 150, H = 269;
  const [photo, maps] = await Promise.all([image('img/fahad.webp'), image('img/fahad-relief.webp')]);
  const depth = relief(photo, maps, W, H), geo = new THREE.PlaneGeometry(1, 1, W - 1, H - 1), pos = geo.attributes.position;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, z = P.near + (P.far - P.near) * depth[i], u = x / (W - 1), v = y / (H - 1);
    pos.setXYZ(i, (u * P.w - P.cx) / P.f * z, -(v * P.h - P.cy) / P.f * z, MID - z);
  }
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const map = new THREE.Texture(photo); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso; map.needsUpdate = true;
  const rel = new THREE.Texture(maps); rel.generateMipmaps = false; rel.minFilter = THREE.LinearFilter; rel.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.35, toneMapped: false });
  /* The photo stays the photo. The studio only makes the suit a little lighter or darker; the face is left almost alone. */
  mat.onBeforeCompile = s => {
    s.uniforms.uRelief = { value: rel }; s.uniforms.uRise = rise;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uRelief; uniform float uRise; varying float vHigh;
      float relief(vec2 q, float i){ q = clamp(vec2(q.x, 1.0 - q.y), 0.004, 0.996); return texture2D(uRelief, vec2((q.x + i) / 3.0, 1.0 - q.y * 0.5)).r * 2.0 - 1.0; }`)
      .replace('#include <normal_fragment_maps>', `vec3 bump = vec3(relief(vMapUv, 1.0), relief(vMapUv, 2.0), 0.0); normal = normalize(normal * 0.35 + vec3(bump.xy, sqrt(max(0.05, 1.0 - dot(bump.xy, bump.xy)))));`)
      .replace('#include <opaque_fragment>', `
      vec3 lit = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.004));
      float face = 1.0 - smoothstep(0.8, 1.3, length((vec2(vMapUv.x, 1.0 - vMapUv.y) - vec2(0.455, 0.15)) / vec2(0.19, 0.125)));
      outgoingLight = diffuseColor.rgb * mix(vec3(1.0), clamp(lit, 0.35, 1.5), mix(0.75, 0.22, face)) * 0.96;
      if (vHigh > uRise) discard; outgoingLight += vec3(1.0, 0.62, 0.2) * 1.6 * smoothstep(0.035, 0.0, uRise - vHigh);
      diffuseColor.a = smoothstep(0.35, 0.9, diffuseColor.a);
      #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  return mesh;
}


/* ---- the light of the studio, seen only in the paint ---- */
function studio(renderer) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0.6, 0); s.add(m); };
  s.background = new THREE.Color('#06080d');
  box(9, 1.3, 0, 5, 1.5, '#ffffff', 9); box(8, 0.5, -1, 2.2, 6, '#dfe8ff', 5); box(1, 4, 7, 2, 2, '#ffe2b0', 7); box(1.2, 4, -7, 2, 0, '#b8caff', 5); box(10, 1.2, 0, 2.6, -7, '#ffd9a0', 4);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.015).texture; g.dispose(); return t;
}
const sat = x => Math.min(1, Math.max(0, x)), step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, out = (a, b, x) => 1 - Math.pow(1 - sat((x - a) / (b - a)), 3);

/* seconds: the line draws, the car fills, it rolls to the front, he walks in, he is there */
const T = { draw: [0.3, 3.7], fill: [3.4, 4.9], lamp: 4.9, roll: [5.1, 7.9], walk: [6.7, 9.5], rise: [9.5, 10.7], text: 10.2, end: 11.4 };

async function start() {
  const canvas = $('#stage'), hero = $('.hero'), dev = /[?&]dev/.test(location.search);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80), narrowShape = () => hero.clientWidth / hero.clientHeight < 0.95;
  scene.background = new THREE.Color('#07090e'); scene.environment = studio(renderer);

  const key = new THREE.DirectionalLight('#fff1dc', 2.6); key.position.set(-3.5, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 1, far: 16 }); scene.add(key, key.target, new THREE.HemisphereLight('#c9d6f2', '#3a2c1c', 1.5));

  /* the wall far behind: a low, wide glow that the roof line stands against */
  const glow = { value: 0 }, wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), new THREE.ShaderMaterial({ uniforms: { uGlow: glow }, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uGlow; void main(){ vec2 p = (vP - vec2(1.6, -10.6)) / vec2(9.0, 4.6); float g = exp(-dot(p, p)); vec3 c = vec3(0.0020, 0.0026, 0.0045) + (vec3(0.052, 0.058, 0.080) * g + vec3(0.10, 0.052, 0.018) * g * g * g) * uGlow; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - 0.5) / 700.0; gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment> }`.replace('#include', '\n#include').replace('fragment> }', 'fragment>\n}') }));
  wall.position.set(0, 11.6, -9); scene.add(wall);

  /* polished floor */
  const floor = new Reflector(new THREE.PlaneGeometry(60, 26), { textureWidth: 1024, textureHeight: 1024, multisample: 4, clipBias: 0.001, shader: { name: 'floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uGlow: glow },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv4; varying vec3 vW; void main(){ vUv4 = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uGlow; varying vec4 vUv4; varying vec3 vW; void main(){ vec2 q = vUv4.xy / vUv4.w; vec3 c = vec3(0.0); float n = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float k = exp(-0.3 * float(x * x + y * y)); c += k * min(texture2D(tDiffuse, q + vec2(x, y) * vec2(0.0011, 0.0026)).rgb, vec3(3.0)); n += k; }
      vec3 V = normalize(cameraPosition - vW); float f = 0.16 + 0.5 * pow(1.0 - V.y, 6.0); gl_FragColor = vec4(c / n * f + vec3(0.0022, 0.0026, 0.0040) * uGlow, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` } });
  floor.rotation.x = -Math.PI / 2; floor.position.z = 3; scene.add(floor);
  const dark = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(12px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(28, 30, 200, 68, 26); x.fill(); return new THREE.CanvasTexture(c); })();

  const { car, U, pen, spin, update } = Car(); scene.add(car);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.9), new THREE.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.004; car.add(shade);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.08, '#ffe9bd'); g.addColorStop(0.25, 'rgba(255,170,60,.32)'); g.addColorStop(1, 'rgba(255,150,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(spark);
  const torch = new THREE.PointLight(GOLD, 0, 6, 1.6); scene.add(torch);

  const rise = { value: 0 }, him = await person(Math.min(8, renderer.capabilities.getMaxAnisotropy()), rise); scene.add(him);
  const walker = Walker(rise); scene.add(walker.body);

  /* ---- the frame ---- */
  const look = {}; const resize = () => { const w = hero.clientWidth, h = hero.clientHeight, a = w / h; look.narrow = narrowShape(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = a;
    if (look.narrow) Object.assign(look, { yaw: -1.02, d: Math.max(9.4, 5.6 / a), x: 0.15, y: 1.42 }); else Object.assign(look, { yaw: -0.46, d: Math.max(6.9, 11.8 / a), x: -0.15, y: 1.12 }); look.d = Math.min(look.d, 16); camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  let t = quiet.matches ? T.end : 0, last = 0, seen = true, held = false; const aim = [0, 0], eye = [0, 0], spot = new THREE.Vector3(), way = new THREE.Vector3();
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(hero);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; aim[0] = e.clientX / innerWidth * 2 - 1; aim[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const skip = $('#skip'); skip.addEventListener('click', () => { if (t < T.end) t = T.end; else t = 0; });

  const pose = (t, dt) => {
    const d = step(...T.draw, t) * 0.35 + sat((t - T.draw[0]) / (T.draw[1] - T.draw[0])) * 0.65; U.uDraw.value = d; U.uSweep.value = mix(-2.5, 2.6, step(...T.fill, t)); U.uInk.value = 1 - step(4.5, 5.3, t); U.uLamp.value = t > T.lamp ? (t < T.lamp + 0.09 || t > T.lamp + 0.17 ? 1 : 0.2) : 0;
    const go = (1 - (r => r * r * r * (r * (6 * r - 15) + 10))(sat((t - T.roll[0]) / (T.roll[1] - T.roll[0])))) * -3.1; car.rotation.y = look.yaw; way.set(Math.cos(look.yaw), 0, -Math.sin(look.yaw)); car.position.copy(way).multiplyScalar(go); spin(go); update();
    shade.material.opacity = step(...T.fill, t) * 0.95; glow.value = 0.12 + 0.88 * step(3.4, 6.2, t);
    spark.visible = t < T.draw[1] + 0.25; spot.copy(pen(d)); car.localToWorld(spot); spark.position.copy(spot); spark.scale.setScalar(0.62 * (1 - step(T.draw[1] - 0.05, T.draw[1] + 0.25, t))); torch.position.copy(spot); torch.intensity = spark.visible ? 1.2 : 0;
    /* he stands on the far side of the bonnet, close to it */
    spot.set(look.narrow ? 0.75 : 1.02, 0, -1.2).applyAxisAngle(THREE.Object3D.DEFAULT_UP, look.yaw); him.position.set(spot.x, 1.19, spot.z); him.rotation.y = 0;
    rise.value = mix(0.4, 1.9, sat((t - T.rise[0]) / (T.rise[1] - T.rise[0]))); him.visible = t > T.rise[0];
    walker.body.visible = t > T.walk[0] && t < T.rise[1]; const w = sat((t - T.walk[0]) / (T.walk[1] - T.walk[0])), from = look.narrow ? 2.6 : 3.9, left = from * (1 - (w < 0.8 ? w * 1.111 : 1 - Math.pow((1 - w) / 0.2, 2) * 0.1112)); walker.pose(left, step(0.86, 1, w)); walker.body.position.set(spot.x + left, 0, spot.z - left * 0.12);
    /* the camera begins low and close to the line and ends still */
    const c = 1 - Math.pow(1 - sat(t / 7.6), 2.4), yaw = mix(0.34, 0, c) + eye[0] * 0.05, y = mix(0.62, look.y, c), dist = mix(look.d * 0.92, look.d, c), tx = mix(look.x - 1.7, look.x, c); camera.position.set(tx + Math.sin(yaw) * dist, y + 0.12 + eye[1] * -0.06, Math.cos(yaw) * dist); camera.lookAt(tx, y, 0);
    root.classList.toggle('told', t > T.text); root.classList.toggle('done', t >= T.end);
  };
  const draw = now => { requestAnimationFrame(draw); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen || document.hidden || held) return; t = Math.min(T.end, t + dt); for (const j of [0, 1]) eye[j] += ((quiet.matches ? 0 : aim[j]) - eye[j]) * (1 - Math.exp(-dt * 3)); pose(t, dt); renderer.render(scene, camera); };
  /* drawn once unseen, so that nothing sticks while it runs */
  for (const s of [1, 4.2, 8, 10, T.end]) { pose(s, 0); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 0)); } pose(t, 0);
  requestAnimationFrame(n => { last = n; root.classList.add('ready'); draw(n); });
  if (dev) window.HERO = { at(s) { held = true; pose(s, 0); renderer.render(scene, camera); return s; }, run(s = 0) { t = s; held = false; }, look, camera, renderer, scene };
}
start().catch(e => { console.error(e); root.classList.add('flat', 'ready', 'told', 'done'); });
