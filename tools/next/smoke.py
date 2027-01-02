"""The second film (source/smoke.mp4: he comes out of smoke and looks at us all the time) for the first place.
python smoke.py mattes <folder> <part> <parts>   his outline in every picture
python smoke.py film <folder> <out.jpg> <pictures>   looks at some pictures first
python smoke.py film <folder>                    writes site/img/hero/walk.mp4 and car.webp"""
import sys, subprocess, cv2, numpy as np
from pathlib import Path
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, np.float32) - a) / (b - a), 0, 1))
here = Path(__file__).parent; SRC = str(here / 'source/smoke.mp4'); hero = here.parent.parent / 'site/img/hero'; X0, Y0, W, H = 200, 40, 1720, 1020; CAR = here / 'source/car-matte.png'; FIRST, HEAD = 14, 38
crop = lambda m: m[Y0:Y0 + H, X0:X0 + W]
def pictures():
    v = cv2.VideoCapture(SRC); o = []
    while True:
        ok, f = v.read()
        if not ok: return o
        o.append(f if f.shape[1] == 1920 else cv2.resize(f, (1920, 1080), interpolation=cv2.INTER_CUBIC))
def mattes(out, part, parts):
    import onnxruntime as ort
    so = ort.SessionOptions(); so.intra_op_num_threads = 3; M = Path.home() / '.rembg/models'; isn, hum = (ort.InferenceSession(str(M / n / (n + '.onnx')), so) for n in ('isnet-general-use', 'u2net_human_seg'))
    def run(s, im, size, mean, std): x = cv2.cvtColor(cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; y = s.run(None, {s.get_inputs()[0].name: ((x - mean) / std).transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]; return cv2.resize((y - y.min()) / (y.max() - y.min() + 1e-6), im.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1)
    P = pictures()
    for i, f in enumerate(P):
        if i < 36 or i % parts != part: continue
        m = np.zeros(f.shape[:2], np.float32); x0 = 880; c = np.clip((f[60:1080, x0:1900] / 255.) ** 0.6 * 255, 0, 255).astype(np.uint8); h = run(hum, c, 320, np.array([.485, .456, .406]), np.array([.229, .224, .225]))
        # a second look, closer, where the first one found him
        ys, xs = np.where(h > .5)
        if len(xs) > 2000:
            cx = int(np.median(xs)); a0 = max(0, min(320, cx - 350)); d = c[:, a0:a0 + 700]; a = np.zeros(h.shape, np.float32); pad = cv2.copyMakeBorder(d, 0, 0, 160, 160, cv2.BORDER_CONSTANT); a[:, a0:a0 + 700] = run(isn, pad, 1024, 0.5, 1.0)[:, 160:860]; near = cv2.GaussianBlur(cv2.dilate((h > .4).astype(np.float32), np.ones((23, 23))), (0, 0), 4); m[60:1080, x0:1900] = np.dstack([a * near, h * near])[..., 0]
        cv2.imwrite(f'{out}/{i:03d}.png', (m * 255).astype(np.uint8)); cv2.imwrite(f'{out}/h{i:03d}.png', np.pad((h * 255).astype(np.uint8), ((60, 0), (x0, 20))))
    print('done', part)
AW, AH, AS, AY = 860, 608, 20 / 7, -637  # the air: smoke that goes on over the edge of the film, small and soft; AS film points each, its top in the film
def blur(m, r):  # wide soft blur, done small
    h, w = m.shape[:2]; q = cv2.resize(m, (w // 4, h // 4), interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(q, (0, 0), r / 4), (w, h), interpolation=cv2.INTER_LINEAR)
class Film:
    """puts one picture together: car, man and floor as they are, the real smoke of the film as a layer with its own cover, and the air round it"""
    def __init__(s, P, mats):
        s.B = crop(cv2.GaussianBlur(np.mean([p.astype(np.float32) for p in P[:8]], 0), (0, 0), 2)).copy(); s.mats = Path(mats); rd = lambda p: cv2.imread(str(p), 0)
        line = cv2.resize(cv2.imread(str(here / 'source/line.jpg')), (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32); gold = line[..., 2] - line[..., 0]; ink = gold - cv2.GaussianBlur(gold, (0, 0), 14); m = cv2.morphologyEx((ink > 20).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); c, _ = cv2.findContours(m, 0, 2); body = np.zeros((1080, 1920), np.uint8); cv2.drawContours(body, [max(c, key=cv2.contourArea)], -1, 255, -1)
        s.car = crop(cv2.GaussianBlur(np.minimum(rd(CAR), cv2.dilate(body, np.ones((5, 5), np.uint8))), (0, 0), 0.9)).astype(np.float32) / 255; s.solid = ss(.34, .92, s.car).astype(np.float32); Y, X = np.mgrid[Y0:Y0 + H, X0:X0 + W].astype(np.float32); s.right = ss(1895, 1780, X).astype(np.float32)
        s.edge = (ss(44, 150, Y) * ss(1056, 960, Y) * ss(1885, 1660, X) * ss(205, 400, X)).astype(np.float32); s.floor = (ss(600, 790, Y) * ss(230, 420, X) * ss(1880, 1600, X) * ss(1056, 930, Y)).astype(np.float32); s.bm = s.B.max(2)
        # where the air gets its smoke from: beyond the edge the film is folded back, leaning and bent more and more, so that nothing repeats to the eye
        y, x = np.mgrid[:AH, :AW].astype(np.float32); s.x, s.y = x * AS + X0, y * AS + AY; r = np.random.default_rng(4); n = lambda k: cv2.GaussianBlur(cv2.resize(r.standard_normal((k * 2 // 3 + 1, k)).astype(np.float32), (AW + 400, AH + 400), interpolation=cv2.INTER_CUBIC), (0, 0), 6); s.n = [n(9), n(9), n(23), n(23), n(12)]; s.n = [q / q.std() for q in s.n]
    born = staticmethod(lambda i: float(ss(FIRST, FIRST + 13, i)))  # the first smoke comes softly
    def matte(s, i): p = s.mats / f'{i:03d}.png'; return crop(cv2.imread(str(p), 0)).astype(np.float32) / 255 if p.exists() else np.zeros((H, W), np.float32)
    def man(s, i):
        m = (s.matte(max(0, i - 1)) * .5 + s.matte(i) * 2 + s.matte(min(191, i + 1)) * .5) / 3; p = s.mats / f'h{i:03d}.png'
        if i < 66 and p.exists():  # inside the smoke the close look takes smoke for clothes: there the wide look decides, but never round his head
            h = cv2.GaussianBlur(crop(cv2.imread(str(p), 0)), (0, 0), 3).astype(np.float32) / 255; k = float(ss(66, 54, i)) * ss(230, 330, np.arange(Y0, Y0 + H))[:, None]; m = m * (1 - k) + np.maximum(m * ss(.10, .45, h), ss(.55, .9, h)) * k
        return m.astype(np.float32)
    def one(s, i, f, air=True):
        full = f; f = crop(f).astype(np.float32); man = s.man(i); m = ss(.34, .92, man).astype(np.float32); a = np.maximum(s.car, man); so = np.maximum(s.solid, m) * s.right
        k = (a > .5).astype(np.float32)[..., None]; b = cv2.GaussianBlur(f * k, (13, 13), 0); n = cv2.GaussianBlur(k, (13, 13), 0)[..., None]; g = np.where(n > .02, b / np.maximum(n, .02), 14.0); t = np.clip(a[..., None] * 2 - .9, 0, 1); body = f * t + g * (1 - t)
        # smoke: what is brighter than the empty studio; the brighter, the more it covers
        fm = cv2.GaussianBlur(f, (5, 5), .8); up = np.clip((fm.max(2) - s.bm - 5) / (205 - s.bm), 0, 1) ** .78; sm = up * s.edge * s.born(i); v = np.maximum(up, .02)[..., None]; C = np.clip((fm - s.B * (1 - v)) / v, 0, 250)
        u = s.floor * float(ss(FIRST - 2, FIRST + 14, i)); al = sm + (1 - sm) * u; pre = C * (sm * (1 - u))[..., None] + f * u[..., None]; al = sm * (1 - u) + u; al2 = so + (1 - so) * al; pre = body * so[..., None] + pre * (1 - so)[..., None]; w = al2[..., None]
        col = pre / np.maximum(w, .02); q = blur(pre, 9) / np.maximum(blur(al2, 9), .02)[..., None]; t = np.clip(w * 12, 0, 1); col = np.clip(col * t + q * (1 - t), 0, 255)
        return (col, al2, *s.air(i, full)) if air else (col, al2)
    def air(s, i, f):
        # the whole picture of the film, small, without him: what hides the smoke is filled from round it
        q = cv2.resize(f, (round(1920 / AS), round(1080 / AS)), interpolation=cv2.INTER_AREA).astype(np.float32); B = s.B0 if hasattr(s, 'B0') else q; a = np.clip((q.max(2) - B.max(2) - 5) / (205 - B.max(2)), 0, 1) ** .78; p = s.mats / f'{i:03d}.png'; h = cv2.imread(str(p), 0) if p.exists() else None
        v = np.maximum(a, .02)[..., None]; C = np.clip((q - B * (1 - v)) / v, 0, 250); pre = C * a[..., None]
        if h is not None: k = 1 - np.clip(cv2.dilate(cv2.resize(h, q.shape[1::-1], interpolation=cv2.INTER_AREA), np.ones((9, 9))).astype(np.float32) / 128, 0, 1); n = np.maximum(cv2.GaussianBlur(k, (0, 0), 16), .01); z = (1 - k)[..., None]; pre = pre * (1 - z) + cv2.GaussianBlur(pre * k[..., None], (0, 0), 16) / n[..., None] * z; a = a * k + cv2.GaussianBlur(a * k, (0, 0), 16) / n * (1 - k)
        d = int(i * .55); N = [m[150 + d:150 + d + AH, 60 + d // 2:60 + d // 2 + AW] for m in s.n]; over = np.maximum(s.x - 1900, 0); top = np.maximum(-s.y, 0); far = np.clip((over + top) / 150, 0, 1)
        sx = np.where(s.x > 1900, 1900 - .50 * over, s.x) + .42 * top + far * (46 * N[0] + 26 * N[2]); sy = np.where(s.y < 0, .55 * top, s.y) - .50 * over + far * (44 * N[1] + 24 * N[3]); sy = np.abs(sy); sx = 1900 - np.abs(sx - 1900); M = ((sx / AS).astype(np.float32), (sy / AS).astype(np.float32)); g = lambda c: cv2.remap(c, *M, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        # only smoke that really leaves the picture goes on, softer the farther it is; to the right it is long only while he comes in
        calm = lambda v, lo=.02, hi=.22: ss(lo, hi, cv2.GaussianBlur(v.astype(np.float32).reshape(1, -1), (0, 0), 14)[0]); up, rt = calm(a[1:6].mean(0), .04, .30), calm(a[:, -12:-7].mean(1)); at = lambda v, q: v[np.clip(q / AS, 0, len(v) - 1).astype(int)]; on = (1 - ss(0, 90, top) * (1 - at(up, sx))) * (1 - ss(0, 90, over) * (1 - at(rt, sy)))
        L = 340 - 130 * float(ss(38, 60, i)); T = 90 + 330 * float(ss(62, 100, i)); fade = ss(1900 + L, 1880, s.x + np.clip(far * 2, 0, 1) * L * (.30 * N[4] + .20 * N[2])) * ss(-T, 25, s.y + np.clip(far * 2, 0, 1) * T * (.18 * N[2] + .14 * N[1])) * ss(1060, 960, s.y) * on * s.born(i); t = far[..., None] ** .7; a, pre = g(a) * fade, g(pre) * fade[..., None]
        a = a * (1 - t[..., 0]) + cv2.GaussianBlur(a, (0, 0), 9) * t[..., 0]; pre = pre * (1 - t) + cv2.GaussianBlur(pre, (0, 0), 9) * t
        e = ss(44, 150, s.y) * ss(1056, 960, s.y) * ss(1885, 1660, s.x) * ss(205, 400, s.x); left = (1 - e) / np.maximum(1 - a * e, .05); return pre * left[..., None], np.clip(a * left, 0, 1)
def taller():
    """car.js and car-aux.webp of car.py are made for a picture that begins at 100: this one begins higher, for his hair and the smoke"""
    import json, re
    js = here.parent.parent / 'site/js/car.js'; t = js.read_text('utf-8'); k = re.search(r'car = (\{.*?\});', t); d = json.loads(k.group(1))
    if d['h'] == H: return
    a = (H - d['h']) / H; b = d['h'] / H; v = lambda y: round(y * b + a, 5); up = H - d['h']; d.update(h=H, cy=d['cy'] + up, waist=v(d['waist']), neck=v(d['neck'])); d['face'][1] = v(d['face'][1]); d['face'][3] = round(d['face'][3] * b, 5); d['lamp'][0][1] = v(d['lamp'][0][1]); d['air'] = [0, round((AY - Y0) / H, 5), round(AW * AS / W, 5), round(AH * AS / H, 5)]; t = t.replace(k.group(1), json.dumps(d))
    i, j = t.index('LINES.car = ') + 12, t.index(';', t.index('LINES.car = ')); t = t[:i] + json.dumps([[[p[0], v(p[1]), *p[2:]] for p in q] for q in json.loads(t[i:j])], separators=(',', ':')) + t[j:]; js.write_text(t, 'utf-8')
    f = hero / 'car-aux.webp'; m = cv2.imread(str(f)); h = m.shape[0] // 2; n = round(h * up / (H - up)); m = np.vstack([cv2.copyMakeBorder(q, n, 0, 0, 0, cv2.BORDER_REPLICATE) for q in (m[:h], m[h:])]); cv2.imencode('.webp', m, [cv2.IMWRITE_WEBP_QUALITY, 101])[1].tofile(f); print('taller', d['h'], m.shape)
if __name__ == '__main__':
    what, mats = sys.argv[1], sys.argv[2]
    if what == 'mattes': mattes(mats, int(sys.argv[3]), int(sys.argv[4])); sys.exit()
    P = pictures()
    if what == 'film':
        import json, re
        from concurrent.futures import ThreadPoolExecutor
        film = Film(P, mats); only = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
        film.B0 = cv2.GaussianBlur(cv2.resize(np.mean([p.astype(np.float32) for p in P[:8]], 0), (round(1920 / AS), round(1080 / AS)), interpolation=cv2.INTER_AREA), (0, 0), 1); job = lambda i: film.one(i, P[i])
        if only:  # a few pictures over a street-dark ground, to look at
            o = []; mx = np.mgrid[:900, :1290].astype(np.float32); ux, uy = mx[1] * 2, mx[0] * 2 - 2 * (320 - (100 - Y0) // 2)  # two film points each
            oy = 320 - (100 - Y0) // 2
            for i in only: f, a, c, b = job(i); g = np.full((900, 1290, 3), (17, 14, 12), np.float32); M = ((ux / AS), ((uy + Y0 - AY) / AS)); b = cv2.remap(b.astype(np.float32), *M, 1)[..., None]; c = cv2.remap(c.astype(np.float32), *M, 1); g = c + g * (1 - b); p = f * a[..., None]; z = lambda m: cv2.resize(m, (W // 2, H // 2), interpolation=cv2.INTER_AREA); g[oy:oy + H // 2, :W // 2] = z(p) + g[oy:oy + H // 2, :W // 2] * (1 - z(a))[..., None]; o.append(cv2.resize(g.clip(0, 255).astype(np.uint8)[:820], (645, 410), interpolation=cv2.INTER_AREA))
            n = (len(o) + 1) // 2; o += [np.zeros_like(o[0])] * (2 * n - len(o)); cv2.imwrite(sys.argv[3], np.vstack([np.hstack(o[:n]), np.hstack(o[n:])])); sys.exit()
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H + H // 2 + AH}', '-r', '24', '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-g', '12', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', str(hero / 'walk.mp4')], stdin=subprocess.PIPE); cv2.setNumThreads(1)
        # one picture of the film: colours, under them the cover (half as high), under that the air: colours on black and cover side by side
        def raw(i): f, a, c, b = job(i); g3 = lambda m: np.repeat(m[..., None] * 255, 3, 2); return np.vstack([f, g3(cv2.resize(a, (W, H // 2), interpolation=cv2.INTER_AREA)), np.hstack([c, g3(b)])]).round().clip(0, 255).astype(np.uint8).tobytes()
        with ThreadPoolExecutor(5) as pool:
            for k in range(FIRST, 192, 10):
                for b in pool.map(raw, range(k, min(192, k + 10))): enc.stdin.write(b)
        enc.stdin.close(); enc.wait(); f, a = film.one(191, P[191], False); cv2.imencode('.webp', np.dstack([f, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])[1].tofile(hero / 'car.webp')
        # where his head is, for the page: second of the film, place in the picture
        taller(); js = here.parent.parent / 'site/js/car.js'; t = js.read_text('utf-8'); t = re.sub(r', "walk": \[\[.*?\]\]', '', t); w = []
        for i in list(range(HEAD, 191, 6)) + [191]:
            m = (cv2.imread(str(Path(mats) / f'h{i:03d}.png'), 0) > 128).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = lab == 1 + int(np.argmax(st[1:, 4])); y = np.where(m.sum(1) > 24)[0][0]; x = np.where(m[y + 12:y + 80].sum(0) > 20)[0].mean(); w.append([round((i - FIRST) / 24, 3), round(float((x + 6 - X0) / W), 4), round(float((y + 66 - Y0) / H), 4)])
        js.write_text(re.sub(r'("film": [^;]*?)\};', lambda k: k.group(1) + ', "walk": ' + json.dumps(w) + '};', t, count=1), 'utf-8'); print('film', (hero / 'walk.mp4').stat().st_size)
