"""Takes the pieces of the film for phones out of the film itself: python reel.py <out folder> <what> [from] [to]
what: place <n> <f|r|s> (place 2-6) | open (the opening, 60 a second; can be made in parts) | f30 f60 (scrolling on) | r30 r60 (scrolling back) | stills. Needs the page on http://localhost:4180. From place 2 on, time is where one stands: on the way back, and in the sharp pictures, every film inside the place shows the same second as on the way there. CLIPS: the second of each of them at the start of its place"""
import sys, time, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
out, what = Path(sys.argv[1]), sys.argv[2]; out.mkdir(parents=True, exist_ok=True); END, LEN, TAIL = 13.1, 2.2, 0; GONE = [(0, END, 1 / 60), (0, END, 9)]; LENS = [2.2, 4.4, 3.7, 3.6, 3.8, 6.4]; REST = [[0], [1.05, 2.05, 3.5], [1.05, 2.6], [1.05, 2.5], [1.05, 2.7], [2.2, 4.75]]; FROM = [sum(LENS[:i]) for i in range(7)]
def shots():
    if what == 'open': return [(0, min(END, i / 60), 1 / 60) for i in range(round((END + TAIL) * 60) + 1)]
    K, fps = (1.25, 30) if what.endswith('30') else (1.0, 60); n = round(LEN * K * fps); s = [min(LEN - .0005, i / fps / K) for i in range(n + 1)]; return [(p, END, 1 / fps) for p in (s if what[0] == 'f' else s[::-1])]
JS = """async ([list, size, from]) => { const f = Core.film, cv = document.querySelector('canvas'), out = []; for (const [p, t, dt] of list) {
  const v = window.VIDS.find(v => (v.currentSrc || v.src || '').includes('hero/walk')); const want = Math.max(0, Math.min(v.duration - 0.05, (t - 7.7) * 1.2)); if (Math.abs(v.currentTime - want) > 0.004) for (let n = 0; n < 4; n++) { let late = false; await new Promise(r => { v.onseeked = r; setTimeout(() => { late = true; r(); }, 1500); v.currentTime = want + n * 0.002; }); if (!late) break; }
  if (p > 2.2 - 1e-6) { f.life = 100 + p - dt; const at = f.places.find(q => p < q.from + q.len) || f.places[5]; if (f.now !== at) f.set(p, t, 0); for (const k of Core.clips || []) { const c = k.v, go = { flat: 4, steps: 0, reel: 16.75 }[k.name]; if (!c || !c.duration || !at.it.clips || !at.it.clips.includes(k)) continue; const to = (go + p - at.from) % (c.duration - 0.05); if (Math.abs(c.currentTime - to) > 0.004) for (let n = 0; n < 4; n++) { let late = false; await new Promise(r => { c.onseeked = r; setTimeout(() => { late = true; r(); }, 1500); c.currentTime = to + n * 0.002; }); if (!late) break; } } f.life = 100 + p - dt; }
  f.set(p, t, dt); f.draw(); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.96)); out.push(await new Promise(r => { const d = new FileReader(); d.onload = () => r(d.result.split(',')[1]); d.readAsDataURL(b); })); } return out; }"""
def page(b, w, h, k):
    g = b.new_page(viewport=dict(width=w, height=h), device_scale_factor=k); g.on('pageerror', lambda e: print('ERR', str(e)[:300])); g.add_init_script("window.VIDS = []; const mk = document.createElement.bind(document); document.createElement = (n, ...a) => { const e = mk(n, ...a); if (n === 'video') VIDS.push(e); return e; };")
    g.goto('http://localhost:4180/?dev&live'); g.wait_for_function("window.FILM && !document.documentElement.classList.contains('loading')", timeout=60000); g.evaluate("Core.hand = true; FILM.still(0, 0); FILM.level = 4; FILM.still(0, 0)"); g.wait_for_timeout(500); print(what, g.evaluate("[document.querySelector('canvas').width, document.querySelector('canvas').height, ...FILM.level]"), flush=True); return g
def rest(g, p, late): # the camera sways a little: the pieces meet where it stands at the end of the opening
    g.evaluate('() => { window.L0 = window.L0 || Core.film.life; Core.hand = false; }'); g.evaluate(JS, [GONE, 0, 0]); # by now the photo itself stands there, sharper than the last picture of the walk
    g.evaluate('x => { Core.film.life = window.L0 + x; }', END + TAIL + late - 0.5); return g.evaluate(JS, [[(p, END, 1 / 60)] * 30, 0, 0])
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    if what == 'place':
        n, kind = int(sys.argv[3]) - 1, sys.argv[4]; MAKE = "async i => { const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); await Core.film.make(1, load, () => new Promise(r => setTimeout(r, 0))); for (const k of [i - 1, i, i + 1]) if (k > 1 && k < 6) await Core.film.make(k, load, () => new Promise(r => setTimeout(r, 0))); }"; run = lambda g, L: [base64.b64decode(x) for x in g.evaluate(JS, [L, 0, 0])]; t0 = time.time()
        if kind == 's':
            for name, w, h, k, at in [(f's{sum(map(len, REST[:n])) + j + 1}', 1080, 2160, 1, a) for j, a in enumerate(REST[n])] + [(f'still-{n + 1}', 1440, 810, 1, REST[n][-1]), (f'tall-{n + 1}', 380, 640, 2, REST[n][-1])]:
                g = page(b, w, h, k); g.evaluate(MAKE, n); L = [(FROM[n] + at * i / 40, END, 1 / 30) for i in range(40)] + [(FROM[n] + at, END, 1 / 60)] * 30; run(g, L[:35]); (out / (name + '.jpg')).write_bytes(run(g, L[35:])[-1]); g.close(); print(name, round(time.time() - t0), flush=True)
        else:
            g = page(b, 360, 720, 2); g.evaluate(MAKE, n); N = round(LENS[n] * 60); K = [min(LENS[n] - .0005, i / 60) for i in range(N + 1)]; N3 = round(LENS[n] * 1.25 * 30); K3 = [min(LENS[n] - .0005, i / 37.5) for i in range(N3 + 1)]
            for tag, ks, dt in (('60', K, 1 / 60), ('30', K3, 1 / 30)):
                ks = ks if kind == 'f' else ks[::-1]; run(g, [(FROM[n] + ks[0], END, dt)] * 20)
                for i in range(0, len(ks), 12):
                    for j, d in enumerate(run(g, [(FROM[n] + q, END, dt) for q in ks[i:i + 12]])): (out / f'p{n + 1}{kind}{tag}-{i + j:04d}.jpg').write_bytes(d)
                print(n + 1, kind, tag, len(ks), round(time.time() - t0), 's', flush=True)
    elif what == 'stills':
        for name, w, h, k in (('s1', 1080, 2160, 1), ('still-1', 1440, 810, 1), ('tall-1', 380, 640, 2)):
            g = page(b, w, h, k); r = rest(g, 0, 0); (out / (name + '.jpg')).write_bytes(base64.b64decode(r[-1])); g.close()
    else:
        L = shots(); a, z = int(sys.argv[3]) if len(sys.argv) > 3 else 0, int(sys.argv[4]) if len(sys.argv) > 4 else len(L); g = page(b, 360, 720, 2); t0 = time.time(); pre = L[max(0, a - 20):a]
        fps = 30 if what.endswith('30') else 60
        if what != 'open': rest(g, L[a][0], a / fps if what[0] == 'f' else (a + 1 - len(L)) / fps)
        elif pre: g.evaluate('x => { Core.film.life += x; }', (a - len(pre)) / 60); g.evaluate(JS, [pre, 0, 0])
        for i in range(a, min(z, len(L)), 12):
            for j, s in enumerate(g.evaluate(JS, [L[i:min(z, i + 12)], 0, 0])): (out / f'{what}-{i + j:04d}.jpg').write_bytes(base64.b64decode(s))
        print(what, a, z, round(time.time() - t0, 1), 's', flush=True)
    b.close()
