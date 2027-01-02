"""His name on the towers of the city: python signs.py. Takes the clean pictures from tools/next/source/clean (put there on the first run) and writes the ones the site shows.
The signs are drawn by site/js/sign.js itself (needs the page on http://localhost:4180), here they only get their place, their light and the haze of the distance."""
import base64, shutil, cv2, numpy as np
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[2]; SITE = R / 'site/img'; CLEAN = R / 'tools/next/source/clean'; CLEAN.mkdir(parents=True, exist_ok=True)
read = lambda p: cv2.imdecode(np.fromfile(str(p), np.uint8), cv2.IMREAD_UNCHANGED)
def sign(g, **o):
    d = g.evaluate("async o => { await document.fonts.load('60px Caslon', 'SHEAKFD'); const s = Core.SignCanvas(o); return [s.canvas.toDataURL(), s.part, s.pad]; }", o); im = cv2.imdecode(np.frombuffer(base64.b64decode(d[0].split(',')[1]), np.uint8), -1).astype(np.float32) / 255; h = im.shape[0] // 2; return im[:h], im[h:], d[1], d[2]
# file: [(what, middle x, middle y, width of the letters, lean of the line (rise per pixel), dark behind, haze)]
PUT = {
 'hero/city.webp': [(dict(text='Sheak', **{'as': 'line'}), 657, 309, 104, -0.022, 0.5, 0.06), (dict(text='Fahad', **{'as': 'line'}), 1889, 333, 112, 0.0, 0.85, 0.06), (dict(**{'as': 'crown'}), 912, 590, 62, 0.0, 0.8, 0.05)],
 'city/pool-far.webp': [(dict(text='Sheak', **{'as': 'stack'}), 290, 368, 26, 0.0, 0.75, 0.16), (dict(text='Fahad', **{'as': 'stack'}), 553, 318, 32, 0.0, 0.75, 0.04)],
 'work/city.webp': [(dict(text='Fahad', **{'as': 'stack'}), 1932, 662, 19, 0.0, 0.7, 0.10)]}
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True); g = b.new_page(); g.goto('http://localhost:4180/?dev'); g.wait_for_function('!!(window.Core && Core.SignCanvas)')
    for f, L in PUT.items():
        c = CLEAN / f.replace('/', '-')
        if not c.exists(): shutil.copy2(SITE / f, c)
        src = read(c); a = src[:, :, 3:] if src.shape[2] == 4 else None; im = src[:, :, :3].astype(np.float32) / 255; H, W = im.shape[:2]
        for o, x, y, w, lean, dark, haze in L:
            ink, glow, part, pad = sign(g, em=150, **o); h0, w0 = ink.shape[:2]; k = w / part / w0; K = 4; hw, hh = w0 * k / 2, h0 * k / 2; X0, Y0, X1, Y1 = int(x - hw - 2), int(y - hh - 4), int(x + hw + 3), int(y + hh + 5)
            M = np.float32([[k * K, 0, (x - hw - X0) * K], [lean * k * K, k * K, (y - hh - lean * hw - Y0) * K]]); size = ((X1 - X0) * K, (Y1 - Y0) * K)
            def put(i): i = i.copy(); i[:, :, :3] *= i[:, :, 3:]; n = max(1, int(1 / (k * K))); i = cv2.blur(i, (n, n)) if n > 1 else i; return cv2.resize(cv2.warpAffine(i, M, size, flags=cv2.INTER_LINEAR), (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_AREA)
            l, q = put(ink), put(glow); s = im[Y0:Y1, X0:X1]; near = s.mean((0, 1)); back = cv2.GaussianBlur(cv2.dilate(l[:, :, 3], np.ones((3, 3), np.uint8), iterations=max(2, int(w / 24))), (0, 0), max(1.5, w / 40))[:, :, None]
            s *= 1 - dark * np.clip(back * 1.3, 0, 1); c3 = l[:, :, :3] * 1.06 * (1 - haze) + near * haze * l[:, :, 3:]; s[:] = s * (1 - l[:, :, 3:]) + c3; s[:] = 1 - (1 - np.clip(s, 0, 1)) * (1 - np.clip(q[:, :, :3] * 0.72 * (1 - haze), 0, 1))
        o = (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8); o = np.dstack([o, a]) if a is not None else o; cv2.imencode('.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 86])[1].tofile(str(SITE / f)); print(f, (SITE / f).stat().st_size)
    b.close()
