/* All posters of the building as a wall to look through, and each of them large. The small pictures are the ones the windows already show, so nothing extra is loaded for them. */
(function () {
'use strict';
const d = document.getElementById('posters'), D = window.POSTERS; if (!d || !D) return; const root = document.documentElement, $ = s => d.querySelector(s), wall = $('.forty'), big = $('.big'), img = $('.big img'), cap = $('.big figcaption'), L = D.list.map((p, i) => Object.assign({ i }, p)), shown = L.filter(p => p.file); let now = -1, back = null, made = false;
const make = () => { if (made) return; made = true; for (const p of L) { const li = document.createElement('li'), b = document.createElement(p.file ? 'button' : 'span'); b.className = 'pane'; b.style.setProperty('--x', p.i % 8); b.style.setProperty('--y', p.i >> 3); if (p.file) { b.type = 'button'; b.setAttribute('aria-label', p.name); b.addEventListener('click', () => one(p.i)); } else { b.setAttribute('role', 'img'); b.setAttribute('aria-label', p.name); } li.append(b); wall.append(li); } };
const one = i => { const p = L[i]; now = i; big.hidden = false; wall.hidden = true; $('.all').hidden = false; img.removeAttribute('src'); img.width = p.w; img.height = p.h; img.alt = p.name; img.src = p.file; cap.textContent = p.name; const k = shown.findIndex(x => x.i === i), n = shown[(k + 1) % shown.length]; new Image().src = n.file; }, all = () => { const was = now; now = -1; big.hidden = true; wall.hidden = false; $('.all').hidden = true; if (was >= 0 && wall.children[was]) { const b = wall.children[was].firstChild; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } };
const turn = k => { if (now < 0) return; const j = shown.findIndex(x => x.i === now); one(shown[(j + k + shown.length) % shown.length].i); };
const open = (i, from) => { make(); back = from || null; root.classList.add('busy'); if (!d.open) d.showModal(); if (i >= 0 && L[i].file) { one(i); $('.next').focus({ preventScroll: true }); } else { all(); $('h2').focus({ preventScroll: true }); } };
$('.prev').addEventListener('click', () => turn(-1)); $('.next').addEventListener('click', () => turn(1)); $('.all').addEventListener('click', all); d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); });
d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) d.close(); }); d.addEventListener('close', () => { root.classList.remove('busy'); if (back && back.isConnected) back.focus({ preventScroll: true }); });
for (const b of document.querySelectorAll('[data-posters]')) b.addEventListener('click', e => open(-1, e.currentTarget));

/* the windows themselves: which one lies under the pointer */
const at = (x, y) => { const f = Core.film, p = f && f.now; if (!p || p.id !== 'graphic-design' || p.state !== 2 || !f.c || root.classList.contains('busy') || root.classList.contains('past') || f.W.veil.amount > 0.25) return -1; const m = f.W.E.look && f.W.E.look(x / innerWidth, 1 - y / innerHeight), e = f.F.eye; if (!m || m[2] >= -1e-4) return -1; const t = -e[2] / m[2], X = (e[0] + m[0] * t + 13.6) * 100, Y = (14.46 - e[1] - m[1] * t) * 100; const c = D.x.findIndex(r => X >= r[0] && X <= r[1]), r = D.y.findIndex(r => Y >= r[0] && Y <= r[1]); return c < 0 || r < 0 || e[2] < 0 || p.it.on[r * 8 + c] < 0.6 ? -1 : r * 8 + c; };
const free = e => !(e.target.closest && e.target.closest('a,button,dialog,input,textarea,.proof,.item'));
let busy = false; addEventListener('pointermove', e => { if (e.pointerType === 'touch' || busy) return; busy = true; requestAnimationFrame(() => { busy = false; const f = Core.film, p = f && f.now; if (!p || p.id !== 'graphic-design' || !p.it) { if (root.style.cursor) root.style.cursor = ''; return; } const i = free(e) ? at(e.clientX, e.clientY) : -1; p.it.hover = i; root.style.cursor = i >= 0 && L[i].file ? 'pointer' : ''; }); }, { passive: true });
addEventListener('click', e => { if (!free(e)) return; const i = at(e.clientX, e.clientY); if (i >= 0 && L[i].file) open(i, document.querySelector('[data-posters]')); });
})();

/* the whole showreel with its sound, only fetched by the one who asks for it */
(function () {
'use strict';
const d = document.getElementById('showreel'); if (!d) return; const v = d.querySelector('video'), root = document.documentElement; let back = null;
for (const b of document.querySelectorAll('[data-reel]')) b.addEventListener('click', e => { back = e.currentTarget; root.classList.add('busy'); d.showModal(); if (!v.src) v.src = 'img/city/showreel.mp4'; const p = v.play(); if (p) p.catch(() => 0); });
d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) d.close(); }); d.addEventListener('close', () => { v.pause(); root.classList.remove('busy'); if (back && back.isConnected) back.focus({ preventScroll: true }); });
})();
