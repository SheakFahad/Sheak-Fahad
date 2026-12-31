/* A figure of light: only its outline shows, like the golden drawing. It walks along -x and at the end turns to the front. */
import * as THREE from 'three';
export function Walker(rise) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uRise: rise }, toneMapped: false,
    vertexShader: 'varying vec3 vN, vE; varying float vY; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); vE = -m.xyz; vN = normalMatrix * normal; vY = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float uRise; varying vec3 vN, vE; varying float vY; void main(){ if (vY < uRise && uRise > 0.41) discard; float f = 1.0 - abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(vec3(1.0, 0.60, 0.19) * (pow(f, 3.2) * 1.5 + 0.018), 1.0); }' });
  const body = new THREE.Group(), turn = new THREE.Group(); body.add(turn);
  const node = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }, mesh = (p, g, x, y, z, s = [1, 1, 1]) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.set(...s); p.add(m); return m; };
  const limb = (p, len, a, b) => mesh(p, new THREE.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const k = i / 20, r = a + (b - a) * k + Math.sin(k * Math.PI) * 0.008, e = Math.min(1, k / 0.12, (1 - k) / 0.12); return new THREE.Vector2(Math.max(0.0005, r * Math.sqrt(1 - (1 - e) * (1 - e))), k * len); }), 28), 0, -len, 0);
  /* forward is +z of the figure */
  const hips = node(turn, 0, 0.90, 0), chest = node(hips, 0, 0, 0);
  const trunk = [[0.001, -0.16], [0.135, -0.15], [0.172, -0.06], [0.165, 0.06], [0.158, 0.16], [0.180, 0.30], [0.205, 0.42], [0.200, 0.50], [0.135, 0.555], [0.060, 0.585], [0.055, 0.66], [0.001, 0.665]];
  mesh(chest, new THREE.LatheGeometry(new THREE.SplineCurve(trunk.map(p => new THREE.Vector2(...p))).getPoints(60), 48), 0, 0, 0, [1, 1, 0.62]);
  mesh(chest, new THREE.SphereGeometry(0.1, 36, 28), 0, 0.735, 0.015, [0.80, 1.18, 0.96]);
  const arms = [1, -1].map(s => { const up = node(chest, s * 0.212, 0.50, 0); limb(up, 0.30, 0.044, 0.056); const low = node(up, 0, -0.285, 0); limb(low, 0.27, 0.032, 0.043); mesh(low, new THREE.SphereGeometry(0.04, 20, 16), 0, -0.31, 0, [0.7, 1.5, 0.9]); up.rotation.z = s * 0.10; return { up, low, s }; });
  const legs = [1, -1].map(s => { const up = node(hips, s * 0.088, -0.03, 0); limb(up, 0.44, 0.058, 0.086); const low = node(up, 0, -0.42, 0); limb(low, 0.42, 0.040, 0.058); const foot = node(low, 0, -0.41, 0); mesh(foot, new THREE.SphereGeometry(0.05, 24, 16), 0, -0.012, 0.055, [0.8, 0.62, 2.3]); return { up, low, foot, s }; });
  return { body, pose(left, face) {
    const a = left / 1.42 * Math.PI * 2, k = 1 - face; turn.rotation.y = -Math.PI / 2 * k;
    for (const l of legs) { const p = a + (l.s > 0 ? 0 : Math.PI), s = Math.sin(p); l.up.rotation.x = s * 0.42 * k - 0.06 * k; l.low.rotation.x = (0.10 + 0.85 * Math.pow(Math.max(0, Math.cos(p + 0.35)), 1.6)) * k; l.foot.rotation.x = (-s * 0.25 - 0.05) * k; }
    for (const m of arms) { const s = Math.sin(a + (m.s > 0 ? Math.PI : 0)); m.up.rotation.x = s * 0.36 * k; m.low.rotation.x = -(0.22 + 0.16 * Math.max(0, -s)) * k - 0.12; }
    hips.position.y = 0.915 - Math.abs(Math.sin(a)) * 0.034 * k; chest.rotation.y = Math.sin(a) * 0.09 * k; chest.rotation.x = 0.035 * k; } };
}
