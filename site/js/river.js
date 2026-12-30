/* The river: the clock tower and the long palace on one bank, the low bridge, the water, and the far bank where the wheel stands.
   The water lies at height 0, the land four metres above it. Looking along -z one looks across the river. */
(function () {
'use strict';
const { MODELS, Kit, M } = Core, T = Kit.MAT, { mix } = M, LAND = 4, WEST = -46, EAST = -216, WHEEL = [-128, 69, -196];
MODELS.proof = { density: 0.4, lamps: [], around: [], make: k => { k.quad([0, 26, 7.2], [228, 26, 7.2], [228, 26, -7.2], [0, 26, -7.2], T.slate, { cell: [40, 4] }); for (let i = 0; i < 9; i++) { k.turn(12 + i * 25.5, 0, [[1.6, 26], [1.6, 29], [1.9, 29.4], [1.1, 30], [0.9, 33.5], [0.1, 38]], 8, T.stone, { cell: [6, 3] }); } } };
MODELS.slab = { density: 0.2, lamps: [], around: [], make: k => { k.quad([-260, 0, 190], [420, 0, 190], [420, 0, -59], [-260, 0, -59], T.granite, { cell: [60, 30] }); } };

Core.River = (E, W) => W.river || (W.river = (() => {
  const city = Core.City(E), R = { city, props: null, wait: null, WHEEL, LAND, WEST, EAST };
  R.build = pause => R.wait || (R.wait = (async () => {
    city.prepare(); city.power = 0.115; await pause(); R.tower = await city.add('bigben', [[0, LAND, 0, 0, 3, 1]], { fine: 1 }); await pause(); R.loft = await city.add('loft', [[0, LAND, 0, 0, 5, 1]], { fine: 1, lit: 0, mirror: false, wet: 0, dim: 0.30 }); await pause();
    const out = R.out = [], put = async (n, l, o) => { const p = await city.add(n, l, o); out.push(p); return p; };
    { const b = []; for (let i = 0; i < 38; i++) { b.push([13 + i * 6, LAND, -4, 0, i * 3 + 1, 1], [13 + i * 6, LAND, -30, Math.PI, i * 5 + 2, 1]); } await put('pbay', b, { fine: 0.7, lit: 0.42 }); await put('proof', [[10, LAND, -17, 0, 1, 1]], { fine: 0.4 }); await put('vtower', [[252, LAND, -17, 0, 2, 1]], { fine: 0.4, lit: 0.3 }); await pause(); }
    { const q = []; for (let i = -8; i < 9; i++) q.push([i * 40, 0, WEST, Math.PI, i + 9, 1], [i * 40 - 20, 0, EAST, 0, i + 30, 1]); await put('quay', q, { fine: 0.5 }); await put('slab', [[0, LAND + 0.01, 0, 0, 1, 1]], { fine: 0.2, mirror: false }); }
    { const s = []; for (let i = 0; i < 5; i++) s.push([-40, 0, WEST - 17 - i * 34, Math.PI / 2, i, 1]); R.bridge = await put('wspan', s, { fine: 0.6 }); await pause(); }
    { const s = []; for (let i = 0; i < 13; i++) s.push([-62, LAND, 52 - i * 7.4, Math.PI / 2, i * 5, 1]); for (let i = 0; i < 24; i++) s.push([-32 + i * 7.4, LAND, EAST - 20, 0, i * 7 + 3, 1]); for (let i = 0; i < 16; i++) s.push([-330 + i * 7.4, LAND, EAST - 58, 0, i * 11 + 5, 1]); await put('regentFar', s, { fine: 0, lit: 0.36 }); await pause(); }
    const props = R.props = Core.Props(E, city), halos = []; { const r = M.rng(41), far = []; for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.9, d = 420 + r() * 520; far.push([Math.cos(a) * d - 40, 0, Math.sin(a) * d - 120, 0, 20 + r() * 22, 60 + Math.pow(r(), 2.4) * 250, 20 + r() * 18, r()]); } for (let i = 0; i < 10; i++) { const a = 0.3 + r() * 2.5, d = 380 + r() * 300; far.push([Math.cos(a) * d, 0, Math.sin(a) * d, 0, 20 + r() * 20, 50 + r() * 110, 20 + r() * 14, r()]); } props.horizon(far); }
    for (let i = -8; i < 9; i++) for (const x of [-14, 0, 14]) halos.push([i * 40 + x, 7.2, WEST + 2, 2.0, 1.4, 0.80, 0.36, 24], [i * 40 - 20 + x, 7.2, EAST - 2, 2.6, 1.6, 0.92, 0.42, 20]); for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) halos.push([-40 + s * 8.3, 12.4, WEST - 34 * i, 1.9, 1.5, 0.86, 0.38, 24]); halos.push([0, 87.8, 0, 6.5, 0.9, 0.55, 0.22, 12]); { const l = []; for (const p of halos) if (p[1] < 8) l.push([p[0], p[1], p[2], 0, 1, 1]); await put('lamp', l, { fine: 0, lit: 1 }); } props.glows = props.halo(halos);
    city.ground(-900, EAST, 900, WEST); city.lane = [-2, 110, 34, 58]; city.fogTop = 8; await pause(); return R;
  })());
  /* what need not be drawn while the camera is inside the tower */
  R.show = on => { for (const p of R.out) p.on = on; R.props.on = on; R.tower.on = on; R.water = R.water || city.road; city.road = on ? R.water : null; };
  return R;
})());
})();
