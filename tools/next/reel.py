"""Takes the pieces of the film for phones out of the film itself: python reel.py <out folder> <what> [from] [to]
what: places <n> <f|r|s> (place 2-7, both sets come from the 60 a second pictures) | open (the opening, 60 a second) | f30 f60 (scrolling on) | r30 r60 (scrolling back) | stills. Needs the page on http://localhost:4180"""
import sys, time, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
out, what = Path(sys.argv[1]), sys.argv[2]; out.mkdir(parents=True, exist_ok=True); END, LEN = 13.1, 2.6; LENS = [2.6, 4, 4, 5.5, 4.9, 6.4, 4.7]; REST = [[0], [1.0, 2.8], [1.1, 2.95], [1.95, 3.9], [0.95, 3.4], [2.2, 4.75], [1.3, 3.2]]; FROM = [sum(LENS[:i]) for i in range(8)]
def shots():
    if what == 'open': return [(0, i / 60, 1 / 60) for i in range(int(END * 60) + 1)]
    K, fps = (1.25, 30) if what.endswith('30') else (1.0, 60); n = round(LEN * K * fps); s = [min(LEN - .0005, i / fps / K) for i in range(n + 1)]; return [(p, END, 1 / fps) for p in (s if what[0] == 'f' else s[::-1])]
JS = """async ([list, size, from]) => { const f = Core.film, cv = document.querySelector('canvas'), out = []; for (const [p, t, dt] of list) {
  const v = window.VIDS.find(v => (v.currentSrc || v.src || '').includes('hero/walk')); const want = Math.max(0, Math.min(v.duration - 0.05, (t - 7.7) * 1.2)); if (Math.abs(v.currentTime - want) > 0.004) for (let n = 0; n < 4; n++) { let late = false; await new Promise(r => { v.onseeked = r; setTimeout(() => { late = true; r(); }, 1500); v.currentTime = want + n * 0.002; }); if (!late) break; }
  f.set(p, t, dt); f.draw(); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.96)); out.push(await new Promise(r => { const d = new FileReader(); d.onload = () => r(d.result.split(',')[1]); d.readAsDataURL(b); })); } return out; }"""
def page(b, w, h, k):
    g = b.new_page(viewport=dict(width=w, height=h), device_scale_factor=k); g.on('pageerror', lambda e: print('ERR', str(e)[:300])); g.add_init_script("window.VIDS = []; const mk = document.createElement.bind(document); document.createElement = (n, ...a) => { const e = mk(n, ...a); if (n === 'video') VIDS.push(e); return e; };")
    g.goto('http://localhost:4180/?dev&live'); g.wait_for_function("window.FILM && !document.documentElement.classList.contains('loading')", timeout=60000); g.evaluate("Core.hand = true; FILM.still(0, 0); FILM.level = 4; FILM.still(0, 0)"); g.wait_for_timeout(500); print(what, g.evaluate("[document.querySelector('canvas').width, document.querySelector('canvas').height, ...FILM.level]"), flush=True); return g
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    if what == 'place':
        n, kind = int(sys.argv[3]) - 1, sys.argv[4]; MAKE = "async i => { const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); await Core.film.make(1, load, () => new Promise(r => setTimeout(r, 0))); for (const k of [i - 1, i, i + 1]) if (k > 1 && k < 7) await Core.film.make(k, load, () => new Promise(r => setTimeout(r, 0))); }"; run = lambda g, L: [base64.b64decode(x) for x in g.evaluate(JS, [L, 0, 0])]; t0 = time.time()
        if kind == 's':
            for name, w, h, k, at in [(f's{sum(map(len, REST[:n])) + j + 1}', 1080, 2160, 1, a) for j, a in enumerate(REST[n])] + [(f'still-{n + 1}', 1440, 810, 1, REST[n][1]), (f'tall-{n + 1}', 380, 640, 2, REST[n][1])]:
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
            g = page(b, w, h, k); g.evaluate("FILM.still(0, 9)"); r = g.evaluate(JS, [[(0, END, 1 / 60)] * 30, 0, 0]); (out / (name + '.jpg')).write_bytes(base64.b64decode(r[-1])); g.close()
    else:
        L = shots(); a, z = int(sys.argv[3]) if len(sys.argv) > 3 else 0, int(sys.argv[4]) if len(sys.argv) > 4 else len(L); g = page(b, 360, 720, 2); t0 = time.time(); pre = L[max(0, a - 20):a]
        if what != 'open': g.evaluate("([p]) => { for (let i = 0; i < 30; i++) { Core.film.set(p, 13.1, 1 / 60); Core.film.draw(); } }", [L[a][0]])
        elif pre: g.evaluate('x => { Core.film.life += x; }', (a - len(pre)) / 60); g.evaluate(JS, [pre, 0, 0])
        for i in range(a, min(z, len(L)), 12):
            for j, s in enumerate(g.evaluate(JS, [L[i:min(z, i + 12)], 0, 0])): (out / f'{what}-{i + j:04d}.jpg').write_bytes(base64.b64decode(s))
        print(what, a, z, round(time.time() - t0, 1), 's', flush=True)
    b.close()
