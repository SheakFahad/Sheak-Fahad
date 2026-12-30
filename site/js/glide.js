/* One small push is enough: the page then travels by itself, slowly, to the next moment worth standing still for.
   A push the other way turns round at any time, a second push goes faster. The scroll bar, links and the keys Home and End work as always. */
(function () {
'use strict';
const root = document.documentElement, foot = document.querySelector('.end'), bar = document.getElementById('bar');
/* where the film rests, in screens inside each place */
const REST = { 'creative-design': [0], 'graphic-design': [1.0, 2.8], 'animation': [1.1, 2.95], 'motion-design': [1.95, 3.9], 'ui-ux-design': [0.95, 3.4], 'vibe-coding': [2.2, 4.75], 'design-in-3d': [1.3, 3.2] }; Core.REST = REST;

Core.Glide = o => { // o.open(): how far the film stands, in points of the page; o.hurry(): the opening shall end sooner
  const G = { y: null, to: null }; let to = null, v = 0, fast = 1, far = 1, mine = -1;
  const film = () => foot.offsetTop - innerHeight * 0.5, stops = () => {
    const l = []; for (const s of document.querySelectorAll('.place')) for (const r of REST[s.id] || [s.offsetHeight / innerHeight * 0.6]) l.push(s.offsetTop + r * s.offsetHeight / parseFloat(s.style.getPropertyValue('--len')));
    const head = bar.offsetHeight + 12, view = innerHeight - head, max = document.documentElement.scrollHeight - innerHeight, e = [];
    for (const s of foot.children) { const top = s.getBoundingClientRect().top + scrollY - head, h = s.offsetHeight; for (let a = 0; a === 0 || a + 120 < h; a += Math.max(200, view - 90)) e.push(Math.min(max, top + a)); }
    e.push(max); for (const y of e) if (y - l[l.length - 1] > 90) l.push(y); else if (y === max) l[l.length - 1] = max; return l; };
  G.tick = dt => { // called once for every picture, with the clock of the film
    G.to = to; if (to === null) return;
    if (G.y < film() && to > G.y && G.y > o.open() - 2) { v = 0; return; } // the next place is still being built
    const slow = Math.max(0, Math.min(1, (G.y - film()) / (innerHeight * 0.5))), top = innerHeight * (0.60 * far + 0.65 * slow) * fast, a = top / 0.75, d = to - G.y, want = Math.sign(d) * Math.min(top, Math.sqrt(2 * a * 0.8 * Math.abs(d)));
    v += Math.max(-a * dt, Math.min(a * dt, want - v)); if (Math.abs(d) < 0.6 || (Math.abs(d) < 3 && Math.abs(v) < 12)) { G.y = to; go(); stop(); return; } G.y += v * dt; go(); };
  const go = () => { scrollTo({ top: G.y, behavior: 'instant' }); mine = G.y; }, stop = G.stop = () => { to = null; G.to = null; G.y = null; v = 0; fast = 1; };
  /* dir: 1 onwards, -1 back */
  G.push = dir => {
    if (!root.classList.contains('ready')) { o.hurry(); return; } const l = stops(), from = to !== null ? to : scrollY, same = to !== null && Math.sign(to - G.y) === dir; if (same) { fast = 2.3; return; }
    const here = to !== null ? G.y : scrollY, n = dir > 0 ? l.find(y => y > here + 12) : l.slice().reverse().find(y => y < here - 12); if (n === undefined) return; fast = 1; far = Math.min(1.8, Math.max(1, Math.abs(n - here) / innerHeight / 2)); // a long way is not slower to wait for
    if (root.classList.contains('quiet')) { scrollTo({ top: n, behavior: 'instant' }); return; } if (to === null) { G.y = scrollY; v = 0; mine = G.y; to = n; } else to = n; G.to = to; };

  const off = e => root.classList.contains('busy') || root.classList.contains('still') || e.defaultPrevented || (e.target.closest && e.target.closest('dialog,input,textarea,select'));
  /* one push of the wheel or the touch pad is one gesture, however many small messages it sends */
  let at = 0, big = 0, sum = 0; addEventListener('wheel', e => {
    if (off(e) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); const t = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d), fresh = t - at > 170 || a > big * 1.7 + 12 || Math.sign(d) !== Math.sign(sum); at = t; big = fresh ? a : Math.max(a, big * 0.94);
    if (fresh) sum = 0; const was = Math.abs(sum); sum += d; if (was < 8 && Math.abs(sum) >= 8) G.push(Math.sign(d)); }, { passive: false });
  addEventListener('keydown', e => { if (off(e) || e.altKey || e.ctrlKey || e.metaKey) return; const b = e.target.closest && e.target.closest('a,button'), k = e.key, dir = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey && !b) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey && !b) ? -1 : 0; if (dir) { e.preventDefault(); if (!e.repeat) G.push(dir); } });
  /* a finger: in the film a short swipe is a push; below it the page scrolls as people know it */
  let y0 = null, done = false; addEventListener('touchstart', e => { y0 = e.touches.length === 1 && !off(e) && (to !== null || scrollY < film()) ? e.touches[0].clientY : null; done = false; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 === null || e.touches.length !== 1) return; if (e.cancelable) e.preventDefault(); const d = y0 - e.touches[0].clientY; if (!done && Math.abs(d) > 26) { done = true; G.push(Math.sign(d)); } }, { passive: false });
  let idle = 0; addEventListener('scroll', () => { if (to !== null) { if (Math.abs(scrollY - mine) > 40) stop(); return; } clearTimeout(idle); /* a finger that scrolled up into the film is taken to its last moment */ if (matchMedia('(pointer: coarse)').matches && root.classList.contains('past') === false && scrollY > film() - innerHeight * 0.45 && scrollY < foot.offsetTop - bar.offsetHeight - 20) idle = setTimeout(() => { if (to === null) G.push(-1); }, 180); }, { passive: true });
  G.stops = stops; return G;
};
})();
