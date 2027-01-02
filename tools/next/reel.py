"""Takes the film for weak phones out of the live film: python reel.py <out folder> film | stills [place 1-6 ...]
film: 30 pictures a second, 1.25 seconds (K in reel.js) for one screen of scrolling, there (f) and back (r); place 1 begins with the opening. stills: the sharp pictures where the page rests (s1...) and the ones of the page without a film (still-, tall-).
Lengths and resting points come from the page itself (PAGE, else http://localhost:4180). Time is where one stands: there and back show the same second of every film inside a place. Whole again after a stop: what is there is not taken twice. Then pack.sh"""
import os, sys, time, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
out, what, only = Path(sys.argv[1]), sys.argv[2], [int(a) - 1 for a in sys.argv[3:]]; out.mkdir(parents=True, exist_ok=True); PAGE = os.environ.get('PAGE', 'http://localhost:4180')
CLIPS = {'frames': 0.2, 'reel': 31.6}  # the second of each film at the start of its place
JS = """async ([list, go]) => { const f = Core.film, cv = document.querySelector('canvas'), out = [], END = Core.Opening.END, to = async (v, want) => { if (Math.abs(v.currentTime - want) > 0.004) for (let n = 0; n < 4; n++) { let late = false; await new Promise(r => { v.onseeked = r; setTimeout(() => { late = true; r(); }, 1500); v.currentTime = want + n * 0.002; }); if (!late) break; } };
  for (const [p, t, dt, keep] of list) { const at = f.places.find(q => p < q.from + q.len) || f.places[f.places.length - 1];
    if (!at.i) { const v = window.VIDS.find(v => (v.currentSrc || v.src || '').includes('hero/walk')); window.WANT = 0; if (f.now !== at) f.set(p, t, 0); await to(v, Math.max(0, Math.min(v.duration - 0.05, (t - window.WALK[0]) * window.WALK[1]))); }
    else { f.life = 100 + p - dt; if (f.now !== at) f.set(p, t, 0); for (const k of Core.clips || []) { const c = k.v; if (!c || !c.duration || !at.it.clips || !at.it.clips.includes(k)) continue; await to(c, ((go[k.name] || 0) + p - at.from) % (c.duration - 0.05)); } f.life = 100 + p - dt; }
    f.set(p, t, dt); f.draw(); if (!keep) continue; const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.95)); out.push(await new Promise(r => { const d = new FileReader(); d.onload = () => r(d.result.split(',')[1]); d.readAsDataURL(b); })); } return out; }"""
MAKE = "async i => { const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); for (const k of [1, i - 1, i, i + 1]) if (k > 0 && k < Core.film.places.length && Core.film.places[k].state !== 2) await Core.film.make(k, load, () => new Promise(r => setTimeout(r, 0))); }"
def page(b, w, h, k, i):
    g = b.new_page(viewport=dict(width=w, height=h), device_scale_factor=k); g.on('pageerror', lambda e: print('ERR', str(e)[:300], flush=True)); g.add_init_script("window.VIDS = []; const mk = document.createElement.bind(document); document.createElement = (n, ...a) => { const e = mk(n, ...a); if (n === 'video') VIDS.push(e); return e; };")
    g.goto(PAGE + '/?dev&live'); g.wait_for_function("window.FILM && !document.documentElement.classList.contains('loading')", timeout=60000); g.evaluate("w => { window.WALK = w; Core.hand = true; FILM.still(0, 0); FILM.level = 4; FILM.still(0, 0); }", WALK); g.evaluate(MAKE, i); return g
import re; T = (Path(__file__).resolve().parents[2] / 'site/js/opening.js').read_text(encoding='utf-8'); num = lambda n: float(re.search(r'\b' + n + r' = ([0-9.]+)', T)[1]); WALK = [num('GO'), num('PACE')]
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']); t0 = time.time(); g = page(b, 360, 720, 2, 0)
    P, REST, END = g.evaluate("[Core.film.places.map(p => [p.id, p.from, p.len]), Core.REST, Core.Opening.END]"); print(P, REST, END, WALK, flush=True); n = 1
    for i, (name, a, l) in enumerate(P):
        rest = [n + j for j in range(len(REST[name]))]; n += len(rest)
        if only and i not in only: continue
        if what == 'stills':
            for f, w, h, k, at in [(f's{m}', 1080, 2160, 1, r) for m, r in zip(rest, REST[name])] + [(f'still-{i + 1}', 1440, 810, 1, REST[name][-1]), (f'tall-{i + 1}', 380, 640, 2, REST[name][-1])]:
                if (out / (f + '.jpg')).exists(): continue
                g.close(); g = page(b, w, h, k, i); L = [(a + at * q / 30, END, 1 / 30, 0) for q in range(30)] + [(a + at, END, 1 / 60, 0)] * 24 + [(a + at, END, 1 / 60, 1)]; g.evaluate(JS, [L[:31], CLIPS]); g.wait_for_function('(Core.clips || []).every(k => !k.v || k.v.readyState > 1)', timeout=15000); (out / (f + '.jpg')).write_bytes(base64.b64decode(g.evaluate(JS, [L[31:], CLIPS])[0])); print(f, round(time.time() - t0), flush=True)
            continue
        g.evaluate(MAKE, i); S = [(a + min(l - .0005, q / 37.5), END, 1 / 30) for q in range(round(l * 37.5) + 1)]
        for k in 'fr':
            L = S if k == 'f' else S[::-1]
            if k == 'f' and not i: L = [(0, min(END, q / 30), 1 / 30) for q in range(round(END * 30))] + L
            done = len(list(out.glob(f'{k}{i + 1}-*.jpg'))); done -= done % 12
            if done >= len(L) - 12 and len(list(out.glob(f'{k}{i + 1}-*.jpg'))) == len(L): continue
            g.evaluate(JS, [[(*q, 0) for q in (L[max(0, done - 20):done] or [L[0]] * (0 if k == 'f' and not i else 15))], CLIPS])
            for q in range(done, len(L), 12):
                for j, d in enumerate(g.evaluate(JS, [[(*x, 1) for x in L[q:q + 12]], CLIPS])): (out / f'{k}{i + 1}-{q + j:04d}.jpg').write_bytes(base64.b64decode(d))
            print(k, i + 1, len(L), round(time.time() - t0), 's', flush=True)
    b.close()
