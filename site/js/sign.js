/* The city carries his name: golden letters under his crown, as they stand on the roofs, hang over the avenue and lie in the marble. One drawing for all of them; the towers in the photos have the same one (tools/next/signs.py). */
(function () {
'use strict';
const GOLD = [[0, '#fffaf0'], [0.45, '#ffe9bd'], [1, '#ffc566']];
/* o.text; o.as: 'row' (crown above), 'line' (no crown), 'stack' (one letter under the other), 'seal' (in the round), 'crown'; o.em: size of the letters in the picture; o.string: lights on strings left and right
   two pictures, one below the other: the letters, and their light */
Core.SignCanvas = o => {
  const em = o.em || 120, as = o.as || 'row', text = (o.text || 'Sheak Fahad').toUpperCase(), c = document.createElement('canvas'), g = c.getContext('2d'), font = `${em}px Caslon, Georgia, serif`, gap = em * 0.15, pad = Math.round(em * 0.75); g.font = font;
  const wide = [...text].map(t => t === ' ' ? em * 0.34 : g.measureText(t).width), run = wide.reduce((a, b) => a + b + gap, -gap), cap = em * 0.70, kw = em * (as === 'stack' ? 0.95 : 1.15), kh = kw * 0.75, step = em * 0.94, R = em * 2.35;
  const size = { row: [run, kh + em * 0.28 + cap], line: [run, cap], stack: [em * 0.95, kh + em * 0.20 + step * (text.length - 1) + cap], seal: [R * 2 + em * 1.5, R * 2 + em * 1.5], crown: [kw, kh] }[as], side = o.string ? em * 9.5 : 0, W = Math.ceil(size[0] + 2 * pad + 2 * side), H = Math.ceil(size[1] + 2 * pad); c.width = W; c.height = H * 2;
  const mark = [...document.querySelectorAll('#crown path, #crown circle')].map(e => { const p = new Path2D(e.tagName === 'path' ? e.getAttribute('d') : undefined), a = n => +e.getAttribute(n); if (e.tagName !== 'path') p.arc(a('cx'), a('cy'), a('r'), 0, 7); return [p, e.getAttribute('fill')]; });
  const crown = (x, y, w, q) => { q.save(); q.translate(x - w / 2, y); q.scale(w / 48, w / 48); for (const [p, f] of mark) { q.fillStyle = f; q.fill(p); } q.restore(); };
  const letter = (t, x, y, q, deep) => { if (t === ' ') return; if (deep) { q.fillStyle = '#5d3a12'; for (let i = Math.ceil(em * 0.045); i > 0; i--) q.fillText(t, x + i * 0.4, y + i); } const l = q.createLinearGradient(0, y - cap, 0, y); for (const [a, f] of GOLD) l.addColorStop(a, f); q.fillStyle = q.strokeStyle = l; q.lineWidth = em * 0.034; q.lineJoin = 'round'; /* stronger than in print: it has to be read from far away */ q.strokeText(t, x, y); q.fillText(t, x, y); };
  const words = (x, y, q, deep) => { [...text].forEach((t, i) => { letter(t, x, y, q, deep); x += wide[i] + gap; }); };
  const all = (q, deep) => { q.font = font; q.textAlign = 'left'; q.textBaseline = 'alphabetic'; const m = W / 2;
    if (as === 'row') { crown(m, pad, kw, q); words(m - run / 2, pad + size[1], q, deep); } else if (as === 'line') words(m - run / 2, pad + cap, q, deep); else if (as === 'crown') crown(m, pad, kw, q);
    else if (as === 'stack') { crown(m, pad, kw, q); [...text].forEach((t, i) => letter(t, m - wide[i] / 2, pad + kh + em * 0.20 + cap + step * i, q, deep)); }
    else { const h = H / 2; q.strokeStyle = '#ffd78f'; for (const [r, w] of [[R + em * 0.68, 0.050], [R - em * 0.52, 0.030]]) { q.lineWidth = em * w; q.beginPath(); q.arc(m, h, r, 0, 7); q.stroke(); } crown(m, h - em * 1.05, em * 2.5, q); const t2 = text + ' · ' + text + ' · ', n = t2.length; q.textAlign = 'center'; [...t2].forEach((t, i) => { q.save(); q.translate(m, h); q.rotate((i - 5) / n * 2 * Math.PI); q.font = `${em * 0.86}px Caslon, Georgia, serif`; letter(t, 0, -(R - em * 0.22), q, false); q.restore(); }); }
    if (o.string) for (const s of [-1, 1]) for (const [y0, sag, n] of [[pad * 0.7, 1.5, 30], [pad * 0.7 + kh * 0.9, 1.15, 26]]) for (let i = 0; i <= n; i++) { const u = i / n, x = m + s * (size[0] * 0.5 * (y0 > pad ? 1.06 : 0.16) + u * (W / 2 - pad * 0.5 - size[0] * 0.5 * (y0 > pad ? 1.06 : 0.16))), y = y0 + sag * em * 4 * u * (1 - u) * 0.42; q.fillStyle = '#ffe2a8'; q.beginPath(); q.arc(x, y, em * (i % 4 ? 0.028 : 0.046), 0, 7); q.fill(); } };
  all(g, as !== 'seal');
  /* the light: the same once more, out of focus */
  const b = document.createElement('canvas'); b.width = W; b.height = H; all(b.getContext('2d'), false); g.save(); g.beginPath(); g.rect(0, H, W, H); g.clip(); for (const [r, a] of [[0.10, 0.55], [0.30, 0.65], [0.62, 0.75]]) { g.shadowColor = `rgba(255,${r > 0.2 ? 168 : 196},${r > 0.2 ? 72 : 110},${a})`; g.shadowBlur = em * r * 2; g.shadowOffsetX = 0; g.shadowOffsetY = 3 * H; g.drawImage(b, 0, -2 * H); } g.restore();
  return { canvas: c, ratio: W / H, part: size[0] / W, pad: pad / H };
};
/* as a thing in a place: V of Core.Venue; on(at, w, o): the panes for it, w: width of the letters in metres */
Core.Sign = async (E, V, o) => {
  if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('60px Caslon', 'SHEAKFD'), new Promise(r => setTimeout(r, 1500))]).catch(() => 0);
  const S = Core.SignCanvas(o), tex = E.image(S.canvas, { aniso: 8, pre: true });
  return (at, w, k) => { k = k || {}; const a = k.a === undefined ? 1 : k.a, W = w / S.part, base = { at, w: W, h: W / S.ratio, yaw: k.yaw || 0, tilt: k.tilt || 0, kind: 3, tex, a, mirror: k.mirror || 0, z: k.z || 0 }; return [Object.assign({}, base, { cut: [0, 0.5, 1, 1], ink: k.glow || [1, 0.86, 0.66], light: k.halo === undefined ? 0.8 : k.halo, sheen: 1 }), Object.assign({}, base, { cut: [0, 0, 1, 0.5], ink: k.ink || [1, 1, 1], light: k.light || 1 })]; };
};
})();
