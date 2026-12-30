/* What lies over the film: the line with its stones, the menu, the golden ticket. Everything here also works from the keyboard. */
(function () {
'use strict';
const root = document.documentElement, $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
const bar = $('#bar'), way = $('#index .way'), menu = $('#menu'), book = $('#book'), ticket = $('.ticket'), foot = $('.end'), PHONE = '8801794506663', MAIL = 'fahadsheak222@gmail.com';

/* ---- the chapters and the ways to reach him stand once in the page, the rail, the panel and the menu show the same ---- */
for (const li of $$('li', way)) { const id = $('a', li).hash.slice(1); if (!document.getElementById(id)) li.hidden = true; }
$('.rail').append(way.cloneNode(true)); $('#reach').append($('.end .links').cloneNode(true)); menu.append(way.cloneNode(true), $('.end .links').cloneNode(true), $('.bar .sound').cloneNode(true), $('.bar .book').cloneNode(true));
const golds = $$('.gold'), lists = [way, $('.rail .way'), $('.way', menu)], stones = lists.map(l => $$('li:not([hidden]) a', l));
const tabs = $$('.tab').map(b => ({ b, d: document.getElementById(b.getAttribute('aria-controls')) })), fold = (t, back) => { if (t.d.hidden) return; t.d.hidden = true; t.b.setAttribute('aria-expanded', 'false'); if (back) t.b.focus({ preventScroll: true }); };
for (const t of tabs) { t.b.addEventListener('click', () => { if (!t.d.hidden) return fold(t); tabs.forEach(o => fold(o)); t.d.hidden = false; t.b.setAttribute('aria-expanded', 'true'); }); t.b.parentNode.addEventListener('focusout', e => { if (e.relatedTarget && !t.b.parentNode.contains(e.relatedTarget)) fold(t); }); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') tabs.forEach(t => fold(t, true)); }); document.addEventListener('pointerdown', e => { for (const t of tabs) if (!t.b.parentNode.contains(e.target)) fold(t); });
/* ---- the letters of a skill ---- */
const tags = {}; for (const s of $$('.place')) { const g = tags[s.id] = $('.tag', s), h = $('h2', g), text = h.textContent; let n = 0; h.setAttribute('aria-label', text); h.innerHTML = text.split(' ').map(w => '<span class="w" aria-hidden="true">' + [...w].map(c => '<i style="--i:' + n++ + '">' + c + '</i>').join('') + '</span>').join(' '); }
/* ---- to a place ---- the page lands where the cloud has just opened */
const spot = id => { const s = document.getElementById(id), p = Core.PLACES.find(p => p.id === id); return !s ? null : p && !root.classList.contains('still') ? s.offsetTop + (p.land === undefined ? 0.9 : p.land) * s.offsetHeight / p.len : root.classList.contains('still') || foot.contains(s) ? s.getBoundingClientRect().top + scrollY - (root.classList.contains('still') ? 100 : document.getElementById('bar').offsetHeight + 12) : null; };
const go = (id, quietly) => { const y = id === 'top' ? 0 : spot(id); if (y === null) return false; scrollTo({ top: y, behavior: 'instant' }); if (!quietly) { history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id); const h = $('#' + id + ' h2'); if (h) h.focus({ preventScroll: true }); } return true; };
const shut = d => { if (d.open) d.close(); };

/* ---- dialogs ---- */
let back = null; const show = (d, from) => { if (d.open) return; back = from || document.activeElement; root.classList.add('busy'); d.showModal(); };
for (const d of [menu, book]) { d.addEventListener('close', () => { if (!menu.open && !book.open) root.classList.remove('busy'); if (d === book && location.hash === '#book') history.replaceState(null, '', location.pathname + location.search); if (back && back.isConnected && !book.open && !menu.open) back.focus({ preventScroll: true }); }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) shut(d); }); }
$('.more').addEventListener('click', e => show(menu, e.currentTarget));
const openBook = from => { shut(menu); show(book, from); date(); const h = $('#book-title'); h.focus({ preventScroll: true }); };
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; const id = a.getAttribute('href').slice(1); if (id === 'book') { e.preventDefault(); openBook(a.closest('dialog') ? $('.more') : a); } else if (id === 'top' || spot(id) !== null) { e.preventDefault(); shut(menu); tabs.forEach(t => fold(t)); go(id); } });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id === 'book') openBook($('.bar .book')); else go(id, true); });

/* ---- the ticket ---- */
const gems = $('.gems', book), won = $('.won', book), nm = $('[data-name]', book), dt = $('[data-date]', book), said = $('.said', book), idea = $('#b-idea'), who = $('#b-name');
const names = $$('li[data-skill]', way).map((li, i) => { const a = $('a', li), t = $('span', a).textContent, col = a.style.getPropertyValue('--g'), l = document.createElement('label'); l.style.setProperty('--g', col); l.innerHTML = '<input type="checkbox" name="place">'; const s = $('svg', a).cloneNode(true), n = document.createElement('span'); n.textContent = t; l.append(s, n); l.firstChild.value = t; gems.append(l); const w = s.cloneNode(true); w.style.color = col; won.append(w); l.firstChild.addEventListener('change', e => { w.classList.toggle('on', e.target.checked); said.textContent = ''; }); return t; });
{ const icons = $$('.end .links svg'), b = $$('.send svg', book); b[0].innerHTML = icons[0].innerHTML; b[1].innerHTML = icons[1].innerHTML; }
const date = () => { dt.textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
const sync = () => { nm.textContent = who.value.trim() || '\u2003'; nm.style.setProperty('--n', Math.max(9, nm.textContent.length)); }; who.addEventListener('input', sync); sync();
const wrong = (el, text) => { const x = $('#' + el.id + '-x'); x.textContent = text; if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); return !!text; };
const check = el => wrong(el, el.value.trim() ? '' : el === who ? 'Please write your name, so the answer can start with it.' : 'A few words are enough: a brand, a film, a site, an idea.');
for (const el of [idea, who]) { el.addEventListener('input', () => { said.textContent = ''; ticket.classList.remove('done'); if (el.getAttribute('aria-invalid')) check(el); }); el.addEventListener('blur', () => { if (el.getAttribute('aria-invalid')) check(el); }); }
const letter = () => { const f = new FormData(ticket), liked = f.getAll('place'); return ['Hello Fahad,', 'my name is ' + who.value.trim() + '.', '', 'About it: ' + idea.value.trim(), 'When: ' + f.get('when'), liked.length ? 'What I need: ' + liked.join(', ') : ''].filter((l, i) => l || i === 2).join('\n'); };
ticket.addEventListener('submit', async e => {
  e.preventDefault(); const how = (e.submitter && e.submitter.value) || 'whatsapp', bad = [idea, who].filter(check); if (bad.length) { bad[0].focus(); said.textContent = ''; return; }
  const text = letter(); if (how === 'copy') { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (x) { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; ticket.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (y) { /* said below */ } a.remove(); } said.textContent = ok ? 'Copied. Paste it wherever you like to write.' : 'This browser does not allow copying. WhatsApp or email will open with the message ready.'; if (ok) ticket.classList.add('done'); return; }
  const url = how === 'email' ? 'mailto:' + MAIL + '?subject=' + encodeURIComponent('A booking from ' + who.value.trim()) + '&body=' + encodeURIComponent(text.replace(/\n/g, '\r\n')) : 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text); ticket.classList.add('done'); said.textContent = how === 'email' ? 'Your message is ready in your email. It goes out when you press send there.' : 'Your message is ready in WhatsApp. It goes out when you press send there.'; if (how === 'email') location.href = url; else open(url, '_blank', 'noopener');
});
/* it lies in the hand: a little turn towards the pointer */
book.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || root.classList.contains('quiet')) return; ticket.style.setProperty('--ry', ((e.clientX / innerWidth - 0.5) * 7).toFixed(2) + 'deg'); ticket.style.setProperty('--rx', ((0.5 - e.clientY / innerHeight) * 5).toFixed(2) + 'deg'); ticket.style.setProperty('--sx', (e.clientX / innerWidth * 100).toFixed(1) + '%'); }, { passive: true });

/* ---- the bar comes as soon as somebody reaches for the page ---- */
for (const k of ['pointermove', 'pointerdown', 'keydown']) addEventListener(k, () => root.classList.add('awake'), { passive: true, once: true });

/* ---- plates, hoop and book turn as the page moves and lean towards the pointer ---- */
{ const parts = $$('.wall li, .alum figure, .thesis'), end = $('.end'); let mx = 0, my = 0, tx = 0, ty = 0, on = false; const still = () => root.classList.contains('quiet');
  const turn = () => { on = false; if (still() || end.getBoundingClientRect().top > innerHeight) return; mx += (tx - mx) * 0.09; my += (ty - my) * 0.09; end.style.setProperty('--mx', mx.toFixed(4)); end.style.setProperty('--my', my.toFixed(4)); if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.002) ask(); };
  const ask = () => { if (!on) { on = true; requestAnimationFrame(turn); } }, tops = () => { if (still() || end.getBoundingClientRect().top > innerHeight * 1.2) return; const r = parts.map(e => e.getBoundingClientRect().top); parts.forEach((e, i) => { const q = Math.min(1, Math.max(0, (innerHeight * 0.98 - r[i]) / (innerHeight * 0.52))); e.style.setProperty('--p', (1 - Math.pow(1 - q, 3)).toFixed(4)); }); };
  addEventListener('scroll', tops, { passive: true }); addEventListener('resize', tops); addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; ask(); }, { passive: true }); }

/* ---- the written part has reached the bar ---- */
{ let was = null; const see = () => { const v = foot.getBoundingClientRect().top < bar.offsetHeight + 12; if (v !== was) root.classList.toggle('past', was = v); }; addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); see(); }

/* ---- sound, only when somebody wants it ---- */
const sound = Core.Sound ? Core.Sound() : null; for (const b of $$('.sound')) b.addEventListener('click', () => { const v = sound && sound.set(!sound.on); for (const x of $$('.sound')) x.setAttribute('aria-pressed', String(!!v)); }); if (sound && window.IntersectionObserver) new IntersectionObserver(l => sound.away(l[0].isIntersecting ? 0.3 : 1), { rootMargin: '-60% 0px 0px 0px' }).observe(foot);

/* ---- told by the film where we are ---- */
Core.UI = film => {
  let i0 = -1, pr = null, w0 = -1, h0 = null, x0 = null, on = null; const ids = stones[0].map(a => a.hash.slice(1)), n = ids.length, id = location.hash.slice(1); if (id === 'book') setTimeout(() => openBook($('.bar .book')), 400); else if (id && go(id, true)) { let moved = false; for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, () => { moved = true; }, { once: true, passive: true }); const again = () => { if (!moved) go(id, true); }; if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(again, 60)); document.fonts.ready.then(() => setTimeout(again, 60)); setTimeout(again, 700); } // measured once more when pictures and letters are in
  return { awake() { root.classList.add('awake'); }, update(f, pos, c) { if (sound) sound.update(f, pos, c);
    const past = scrollY + innerHeight * 0.45 > foot.offsetTop, p = f.now, h = pos < 0.12 && scrollY < 40; let i = Math.max(0, ids.indexOf(p.id)), q = c.q; if (past) { q = 0; for (let k = i + 1; k < n; k++) if (spot(ids[k]) < scrollY + innerHeight * 0.5) i = k; }
    const w = Math.round(1000 * Math.min(1, (i + q) / Math.max(1, n - 1))) / 1000; if (w !== w0) { w0 = w; for (const l of lists) l.style.setProperty('--way', w); } if (h !== h0) { h0 = h; root.classList.toggle('begun', !h); }
    if (i !== i0) { i0 = i; for (const s of stones) s.forEach((a, k) => { a.classList.toggle('lit', k <= i); if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }
    const x = Math.round(((scrollY / innerHeight * 0.8) % 1) * 160 - 30); if (x !== x0) { x0 = x; for (const g of golds) g.style.setProperty('--x', x + '%'); }
    const t = root.classList.contains('ready') && !past && !(f.cover > 0.4) && (p.tag || [[0.8, p.len - 0.8]]).some(r => c.s >= r[0] && c.s <= r[1]) ? tags[p.id] : null; { const g = root.classList.contains('ready') && !past && !(f.cover > 0.4) && p.proof && c.s >= p.proof[0] && c.s <= p.proof[1] ? $('#' + p.id + ' .proof') : null; if (g !== pr) { if (pr) pr.classList.remove('on'); if (g) g.classList.add('on'); pr = g; } } if (t !== on) { if (on) on.classList.remove('on'); if (t) { t.classList.toggle('aside', !!p.aside && c.s > p.aside); t.classList.add('on'); } on = t; }
  } };
};
})();
