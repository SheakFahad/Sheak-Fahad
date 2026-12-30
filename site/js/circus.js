/* Where it begins: the round place in the west of London and the long street behind it. */
(function () {
'use strict';
const { M, City } = Core;

/* the two sides of the street; walking with the street always on the right hand */
const R = 110, HALF = 14, BEND = 95, left = City.track([['line', -84, -15, -22, -15], ['arc', -22, -23, 8, 90, 0], ['line', -14, -23, -14, -BEND], ['arc', R, -BEND, R + HALF, 180, 252]]), right = City.track([['arc', R, -BEND, R - HALF, 252, 180], ['line', 14, -BEND, 14, -23], ['arc', 22, -23, 8, 180, 90], ['line', 22, -15, 84, -15]]);
const isCorner = (x, z) => Math.abs(x) < 23 && Math.abs(x) > 13.5 && z > -24 && z < -14;

function Circus(E, city) {
  const S = { ready: false };
  S.build = async pause => { pause = pause || (async () => {});
    const list = { regent: [], regentFar: [], brick: [], brickFar: [] };
    const lay = (side, seed) => { const pick = s => { const p = side.at(Math.min(side.len, s + 3)); return isCorner(p[0], p[1]) ? ['regent', 4.18, 7.4] : ['regent', 7.4, 7.4]; }; for (const h of City.row(side.at, 0, side.len, pick, seed)) { const d = Math.hypot(h.x, h.z), near = d < 62; list[near ? h.name : h.name + 'Far'].push([h.x, 0, h.z, h.dir - Math.PI / 2, h.seed, h.w, h.bl, h.br]); } };
    lay(left, 11); lay(right, 23); await pause();
    for (const n in list) if (list[n].length) await city.add(n, list[n], { fine: n.endsWith('Far') ? 0 : 1, mirror: n.endsWith('Far') }), await pause();
    if (list.regent.length) await city.add('regentFar', list.regent, { fine: 0, main: false }); if (list.brick.length) await city.add('brickFar', list.brick, { fine: 0, main: false });
    await city.add('dome', [[-19.4, 23.6, -20.4, 0.6, 3], [19.4, 23.6, -20.4, -0.6, 5]], { fine: 1, wet: 1 });
    S.bus = await city.add('bus', [[-5.4, 0, -59, -Math.PI / 2, 3, 1]], { fine: 1, lit: 1 }); S.cab = await city.add('cab', [[5.6, 0, -50, Math.PI / 2, 7, 1]], { fine: 1, lit: 1 });
    const lamps = [], halos = [], put = (x, z) => { const y = 5.4 + Math.sin(x * 3.1 + z) * 0.12; lamps.push([x, y, z, x * 0.4 + z, 1, 1]); halos.push([x, y, z, 1.7, 1.5, 0.84, 0.36, 26]); }; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put(s * 9.5, -22.2 - i * 14.8); for (const s of [-1, 1]) { put(s * 24, -9); put(s * 39, -9); }
    await city.add('lamp', lamps, { fine: 0, lit: 1 });
    const P = S.props = Core.Props(E, city);
    const R2 = M.rng(5), far = []; for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (R2() - 0.5) * 2.7, d = 330 + R2() * 420, h = 70 + Math.pow(R2(), 2.2) * 230; far.push([Math.cos(a) * d, 0, Math.sin(a) * d, 0, 20 + R2() * 20, h, 20 + R2() * 16, R2()]); } P.horizon(far);
    await pause(); P.glows = P.halo(halos); S.ride = P.halo([[0, 0, 0, 1, 0, 0, 0, -1], [0, 0, 0, 1, 0, 0, 0, -1]]); P.extra.push(S.ride); S.air = P.air;
    city.ground(-120, -320, 120, 30); city.lane = [BEND, R, 8.6, HALF]; S.ready = true; return S;
  };
  return S;
}
Core.Circus = Circus;
})();
