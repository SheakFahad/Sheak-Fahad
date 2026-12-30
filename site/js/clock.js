/* The great clock: twelve leaves of iron and milk glass that open like a flower, hands that know the time in London, and wheels of gold in one rhythm.
   Lengths of single parts are in millimetres, places in metres. */
(function () {
'use strict';
const { M, extrude, sweep, geo } = Core, { mix, sat, step, unit, add, qaxis, qmul, qrot } = M, TAU = Math.PI * 2, LEAF = Math.PI / 12, RIM = 3450;
const ray = (r, a) => [Math.sin(a) * r, Math.cos(a) * r], arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => ray(r, mix(a, b, i / n))), band = (r0, r1, a, b, n) => [...arc(r1, a, b, n), ...arc(r0, b, a, n)].flat();
const bend = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]); });
/* a line gets a width; w: half of it, one number or one for each point */
const strip = (p, w) => { const n = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = unit([b[0] - a[0], b[1] - a[1], 0]), k = Array.isArray(w) ? w[i] : w; return [d[1] * k, -d[0] * k]; }); return [...p.map((q, i) => [q[0] + n[i][0], q[1] + n[i][1]]), ...p.map((q, i) => [q[0] - n[i][0], q[1] - n[i][1]]).reverse()].flat(); };
/* a pointed arch between two rays */
const lancet = (a, b, r0, r1, r2) => { const m = (a + b) / 2, side = s => [ray(r0, s), ray(r1, s), ...bend(ray(r1, s), ray(mix(r1, r2, 0.72), s), ray(r2, m), 5).slice(1)]; return [side(a), side(b)]; };
const RINGS = [[1050, 17], [1900, 15], [2470, 24], [3140, 24], [3425, 25]];
const TRACE = [...lancet(-LEAF, LEAF, 340, 560, 1040), ...lancet(-LEAF, 0, 1060, 1360, 1760), ...lancet(0, LEAF, 1060, 1360, 1760), [ray(1060, 0), ray(1890, 0)], [ray(1750, -LEAF / 2), ray(1890, -LEAF / 2)], [ray(1750, LEAF / 2), ray(1890, LEAF / 2)], ...[-1, 0, 1].flatMap(i => lancet((i - 0.5) * LEAF * 2 / 3, (i + 0.5) * LEAF * 2 / 3, 1910, 2130, 2440))];

/* roman numbers from straight strokes, their middle on the ring */
const LETTER = { I: [116, [[0, 250, 0, -250, 33]], [[0, 1], [0, -1]]], V: [282, [[-104, 250, 6, -250, 34], [112, 250, 6, -250, 15]], [[-104, 1], [112, 1]]], X: [282, [[-106, 250, 106, -250, 34], [106, 250, -106, -250, 15]], [[-106, 1], [106, 1], [-106, -1], [106, -1]]] };
const NUMBERS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const number = text => { const w = [...text].reduce((a, c) => a + LETTER[c][0], 0), out = { fat: [], line: [] }; let x = -w / 2; for (const c of text) { const [adv, bars, feet] = LETTER[c], m = x + adv / 2; x += adv; for (const [x0, y0, x1, y1, h] of bars) { out.fat.push([m + x0 - h, 2806 + y0, m + x1 - h, 2806 + y1, m + x1 + h, 2806 + y1, m + x0 + h, 2806 + y0]); out.line.push([[m + x0, 2806 + y0], [m + x1, 2806 + y1]]); } for (const [fx, s] of feet) out.fat.push([m + fx - 58, 2806 + s * 252, m + fx - 58, 2806 + s * 226, m + fx + 58, 2806 + s * 226, m + fx + 58, 2806 + s * 252]); } return out; };

/* one of the twelve leaves */
const leaf = () => { const G = geo(), iron = (p, d, z) => extrude([p], { into: G, depth: d, bevel: 5, z, part: [4, 5, 6, 7] }), e = 11;
  extrude([[0, 0, ...arc(RIM, -LEAF, LEAF, 6).flat()]], { into: G, depth: 26, bevel: 2, z: 10, part: [0, 1, 2, 3] });
  for (const s of [-1, 1]) { const a = s * LEAF, c = Math.cos(a) * e * s, n = Math.sin(a) * e * s; iron([330, 3440].flatMap((r, i) => [[-2, 0], [0, -2]][i].map(k => { const q = ray(r, a); return [q[0] + c * k, q[1] - n * k]; })).flat(), 130, 62); }
  for (const [r, w] of RINGS) iron(band(r - w, r + w, -LEAF, LEAF, 6), r > 3000 ? 150 : 120, r > 3000 ? 74 : 58); for (const t of TRACE) iron(strip(t, 8), 84, 42);
  for (let i = -2; i <= 2; i++) iron(strip([ray(3150, i * LEAF * 0.4), ray(3410, i * LEAF * 0.4)], i ? 9 : 24), 96, 50); extrude([[0, 0, ...arc(338, -LEAF, LEAF, 4).flat()]], { into: G, depth: 170, bevel: 10, z: 92, part: [5, 5, 6, 7] }); return G; };
const hand = prof => extrude([[...prof.map(p => [p[1], p[0]]), ...prof.slice().reverse().map(p => [-p[1], p[0]])].flat()], { depth: 46, bevel: 13 });
const HOUR = [[-430, 46], [-400, 96], [-230, 74], [-120, 120], [120, 130], [260, 78], [1180, 66], [1420, 150], [1640, 214], [1800, 150], [1920, 60], [2230, 5]], MINUTE = [[-720, 60], [-690, 116], [-420, 84], [-110, 96], [110, 100], [280, 62], [2300, 42], [2470, 92], [2600, 44], [3230, 4]];

/* the same clock as a flat golden drawing: strokes in millimetres, in the order a hand would draw them */
const drawing = () => { const turn = (p, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[1] * s, p[1] * c - p[0] * s]; }, o = [arc(3425, 0, TAU, 96), arc(3140, 0, TAU, 90), arc(2470, 0, TAU, 80)]; for (let i = 0; i < 60; i++) o.push([ray(3150, i * TAU / 60), ray(3410, i * TAU / 60)]); for (let i = 0; i < 12; i++) for (const l of number(NUMBERS[i]).line) o.push(l.map(p => turn(p, i))); o.push(arc(1900, 0, TAU, 60), arc(1050, 0, TAU, 48)); for (let i = 0; i < 12; i++) { for (const t of TRACE) o.push(t.map(p => turn(p, i))); o.push([ray(340, i * TAU / 12 + LEAF), ray(3420, i * TAU / 12 + LEAF)]); } o.push(arc(338, 0, TAU, 28)); return o; };

/* the time in London, in hours; asked once a minute, counted on in between */
let base = null; const london = () => { const now = performance.now(); if (!base || now - base[1] > 60000) { let h; try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()), v = k => +p.find(x => x.type === k).value; h = v('hour') + v('minute') / 60 + (v('second') + (Date.now() % 1000) / 1000) / 3600; } catch (e) { const d = new Date(); h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600; } base = [h, now]; } return base[0] + (now - base[1]) / 3.6e6; };

const INK = [[0.010, 0.020, 0.052], 0, [0, 0, 0], 0.22], EDGE = [[1.0, 0.70, 0.30], 1, [0.030, 0.014, 0.003], 0.24];
/* four dials round a tower. mid: middle of the tower at the height of the dials, out: how far out they stand */
function Dials(E, mid, out) {
  const S = Core.Solid(E), glass = (l, r) => [[0.30, 0.28, 0.24], 0, l, r], D = { S, on: true, draw: (pass, F) => S.draw(pass, F) }, face = [0, 1, 2, 3].map(d => qaxis([0, 1, 0], d * Math.PI / 2)), roll = Array.from({ length: 12 }, (_, i) => qaxis([0, 0, 1], -i * Math.PI / 6));
  const petals = S.add(leaf(), 48, [glass([0.46, 0.355, 0.195], 0.24), glass([0.35, 0.26, 0.13], 0.3), glass([0.35, 0.26, 0.13], 0.3), glass([0.36, 0.250, 0.115], 0.4), INK, EDGE, INK, [[0.012, 0.012, 0.016], 0, [0, 0, 0], 0.4]], { milk: 1 }), nums = NUMBERS.map(t => { const G = geo(); for (const p of number(t).fat) extrude([p], { into: G, depth: 78, bevel: 8, z: 66, back: true }); return S.add(G, 4, [INK, EDGE, INK, INK]); }), hands = [hand(HOUR), hand(MINUTE)].map(G => S.add(G, 5, [INK, EDGE, INK, INK])), cap = S.add(sweep((u, v) => { const a = u * TAU, p = [[0, 96], [70, 90], [112, 60], [124, 20], [124, -60]], j = v * 4, i = Math.min(3, Math.floor(j)), r = mix(p[i][0], p[i + 1][0], j - i); return [Math.cos(a) * r, Math.sin(a) * r, mix(p[i][1], p[i + 1][1], j - i)]; }, 20, 4, 1), 5, ['gold', 'gold', 'gold', 'gold']); for (const h of hands) h.two = true; cap.two = true;
  /* swell(i): how far leaf i is a real thing; light(i); open(d, i): 0 shut, 1 wide open; hours: what the hands show, one for each dial */
  D.set = o => { for (let d = 0; d < 4; d++) { const f = face[d], z = [Math.sin(d * Math.PI / 2) * out, 0, Math.cos(d * Math.PI / 2) * out], at = p => add(add(mid, z), qrot(f, p)); let top = null; for (let i = 0; i < 12; i++) { const w = o.open(d, i), sw = Math.max(0.02, o.swell(i)), q = qmul(roll[i], qaxis([1, 0, 0], -w * 1.98)), h = [0, RIM / 1000, 0], p = add(qrot(roll[i], h), qrot(q, h), -1), Q = qmul(f, q), P = at(p); if (!i) top = [p, q]; petals.put(d * 12 + i, P, Q, [0.001, 0.001, 0.001 * sw], null, [o.light(i), 1, i * 0.37 + d, 0]); nums[i].put(d, P, Q, [0.001, 0.001, 0.001 * sw], null, [1, 1, 0, 0]); }
      const a = o.hands(d), sw = Math.max(0.02, o.swell(0)); hands.forEach((h, k) => { const q = qmul(top[1], qaxis([0, 0, 1], -a[k])); h.put(d, at(add(top[0], qrot(top[1], [0, 0, (k ? 0.235 : 0.170) * sw]))), qmul(f, q), [0.001, 0.001, 0.001 * sw], null, [1, 1, 0, 0]); if (d === 2) h.put(4, at(add(top[0], qrot(top[1], [0, 0, k ? -0.16 : -0.11]))), qmul(f, q), 0.001, null, [1, 1, 0, 0]); }); cap.put(d, at(add(top[0], qrot(top[1], [0, 0, 0.24 * sw]))), qmul(f, top[1]), 0.001, null, [1, 1, 0, 0]); if (d === 2) cap.put(4, at(add(top[0], qrot(top[1], [0, 0, -0.16]))), qmul(f, qmul(top[1], qaxis([0, 1, 0], Math.PI))), 0.001, null, [1, 1, 0, 0]); } };
  return D;
}

/* ---- wheels ---- */
/* the outline of n teeth of size m, counted against the clock; inside: they point to the middle */
const TOOTH = [[-0.300, -1.20], [-0.240, -0.10], [-0.160, 0.78], [-0.110, 1.0], [0.110, 1.0], [0.160, 0.78], [0.240, -0.10], [0.300, -1.20]];
const teeth = (n, m, inside) => { const p = []; for (let i = 0; i < n; i++) for (const [a, r] of TOOTH) { const t = (i + a) / n * TAU, R = n * m / 2 + (inside ? -r : r) * m; p.push([Math.cos(t) * R, Math.sin(t) * R, t]); } return p; };
/* everything between an outer and an inner outline with as many points */
const hoop = (A, B, o) => { const G = o.into || geo(), n = A.length, S = o.part || [0, 1, 2, 3], b = o.bevel, D = o.depth, z = o.z || 0; let hi = 0; for (const p of A) hi = Math.max(hi, p[1]); const put = (x, y, zz, N, s, u, v) => { G.d.push(x, y, zz + z, N[0], N[1], N[2], s, u, v, y / hi / 2 + 0.5); return G.d.length / 10 - 1; };
  const wall = (P, k) => { const e = P.map((p, i) => { const q = P[(i + 1) % n]; return unit([(q[1] - p[1]) * k, (p[0] - q[0]) * k, 0]); }), nm = (i, s) => { const a = e[i], c = e[(i + s + n) % n]; return a[0] * c[0] + a[1] * c[1] > 0.75 ? unit([a[0] + c[0], a[1] + c[1], 0]) : a; }, In = P.map((p, i) => { const a = e[(i + n - 1) % n], c = e[i], m = unit([a[0] + c[0], a[1] + c[1], 0]), t = Math.max(0.5, m[0] * c[0] + m[1] * c[1]); return [p[0] - m[0] * b / t, p[1] - m[1] * b / t]; }), tri = (a, c, d, f) => k > 0 ? G.I.push(a, c, d, a, d, f) : G.I.push(a, d, c, a, f, d), up = v => unit([v[0], v[1], 0.9]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = P[i], q = P[j], n0 = nm(i, -1), n1 = nm(i, 1); tri(put(p[0], p[1], -D, n0, S[2], i, 0), put(q[0], q[1], -D, n1, S[2], i + 1, 0), put(q[0], q[1], -b, n1, S[2], i + 1, 1), put(p[0], p[1], -b, n0, S[2], i, 1)); tri(put(p[0], p[1], -b, up(n0), S[1], i, 0), put(q[0], q[1], -b, up(n1), S[1], i + 1, 0), put(In[j][0], In[j][1], 0, up(n1), S[1], i + 1, 1), put(In[i][0], In[i][1], 0, up(n0), S[1], i, 1)); } return In; };
  const a = wall(A, 1), c = wall(B, -1), N = [0, 0, 1], fa = a.map(p => put(p[0], p[1], 0, N, S[0], p[0], p[1])), fc = c.map(p => put(p[0], p[1], 0, N, S[0], p[0], p[1])); for (let i = 0; i < n; i++) { const j = (i + 1) % n; G.I.push(fa[i], fa[j], fc[j], fa[i], fc[j], fc[i]); } return G; };
const like = (P, r) => P.map(p => [Math.cos(p[2]) * r, Math.sin(p[2]) * r, p[2]]);
/* turned on a lathe round z: [radius, height] from the middle outwards */
const lathe = (prof, n, part, G) => sweep((u, v) => { const j = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(j + 1e-6)), t = j - i, a = u * TAU, r = mix(prof[i][0], prof[i + 1][0], t); return [Math.cos(a) * r, Math.sin(a) * r, mix(prof[i][1], prof[i + 1][1], t)]; }, n, prof.length - 1, part, G);
/* a whole wheel. o: rim (width of the rim), arms, hub, plate (filled), depth */
const wheel = (n, m, o) => { const G = geo(), A = teeth(n, m), rp = n * m / 2, d = o.depth || 110, ri = rp - m * 1.2 - (o.rim || m * 1.6); hoop(A, like(A, ri), { into: G, depth: d, bevel: o.bevel || 9 }); const h = o.hub || rp * 0.2;
  if (o.plate) hoop(like(teeth(24, 1), ri + 4), like(teeth(24, 1), 20), { into: G, depth: 30, bevel: 4, z: -26, part: [o.plate, 1, 2, 3] });
  if (o.arms) for (let i = 0; i < o.arms; i++) { const a = i / o.arms * TAU, k = 8, P = [], w = []; for (let j = 0; j <= k; j++) { const t = j / k, r = mix(h * 0.8, ri + m * 0.35, t), b = a + (o.sway === undefined ? 0.22 : o.sway) * Math.sin(Math.PI * t) * (1 - t * 0.4); P.push([Math.cos(b) * r, Math.sin(b) * r]); w.push(mix(h * 0.30, m * 0.42, Math.sin(Math.PI * Math.min(1, t * 0.72))) + (t > 0.85 ? (t - 0.85) * m * 4 : 0)); } extrude([strip(P, w)], { into: G, depth: d * 0.62, bevel: 7, z: -d * 0.14 }); }
  if (h > 0) { lathe([[h * 0.34, 46], [h * 0.62, 46], [h * 0.70, 34], [h * 0.70, 8], [h * 0.98, 4], [h * 1.06, -14], [h * 1.06, -d * 0.8]], 36, 1, G); lathe([[0.01, 62], [h * 0.14, 59], [h * 0.26, 49], [h * 0.33, 36], [h * 0.35, 30]], 24, 4, G); } return G; };
/* how wheel b must stand so that its teeth fall into the gaps of wheel a; way: direction from a to b */
const mesh = (ta, na, nb, way) => way + Math.PI - Math.PI / nb + (way - ta) * na / nb;
Object.assign(Core, { Clock: { Dials, drawing, london, wheel, hoop, teeth, like, lathe, mesh, strip, band, arc, bend, LEAF, RIM } });
})();
