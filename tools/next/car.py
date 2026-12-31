"""Makes site/js/car.js, site/img/hero/car.webp, car-aux.webp and walk.mp4 out of source/ and the mattes: python car.py <matte folder> [preview]"""
import sys, json, subprocess, cv2, numpy as np
from pathlib import Path
from strokes import thin, trace, smooth
from words import words
from face import Face
here = Path(__file__).parent; site = here.parent.parent / 'site'; out = site / 'img/hero'; mats = Path(sys.argv[1]); X0, Y0, W, H = 200, 100, 1720, 960; crop = lambda m: m[Y0:Y0 + H, X0:X0 + W]
rd = lambda p, k=1: cv2.imdecode(np.fromfile(p, np.uint8), k)
# how far away things are, seen from the photo's camera (metres), along the car from tail to nose and round the corner
F, CX, CY, NEAR, FAR = 3000, 960 - X0, 540 - Y0, 5.4, 9.2; far = lambda x: np.interp(x, [240, 314, 963, 1286, 1690, 1920], [8.9, 8.3, 6.37, 5.75, 6.3, 6.6])
line = cv2.resize(rd(here / 'source/line.jpg'), (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32); gold = line[..., 2] - line[..., 0]; ink = gold - cv2.GaussianBlur(gold, (0, 0), 14)
m = cv2.morphologyEx((ink > 20).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); c, _ = cv2.findContours(m, 0, 2); body = np.zeros((1080, 1920), np.uint8); cv2.drawContours(body, [max(c, key=cv2.contourArea)], -1, 255, -1)
seg = rd(mats / 'car.png', 0); car = cv2.GaussianBlur(np.minimum(seg, cv2.dilate(body, np.ones((5, 5), np.uint8))), (0, 0), 0.9)
fade = np.clip((1890 - np.arange(1920)) / 150, 0, 1)[None].astype(np.float32); fade = fade * fade * (3 - 2 * fade)
got = sorted(int(p.stem) for p in mats.glob('*.png') if p.stem.isdigit()); matte = lambda j: rd(mats / f'{min(got, key=lambda g: abs(g - j)):03d}.png', 0).astype(np.float32); print('mattes', len(got), 'of 178')
def late():  # the pictures in which he turns to us
    v = cv2.VideoCapture(str(here / 'source/walk.mp4')); F = {}; n = 0
    while True:
        ok, f = v.read()
        if not ok: return F
        if n >= 122: F[n] = f
        n += 1
face = Face(late()); v = cv2.VideoCapture(str(here / 'source/walk.mp4')); i = -1; enc = None
def solid(f, a):  # colours run on behind the outline, so that no dark or bright seam shows
    k = (a > .5).astype(np.float32)[..., None]; b = cv2.GaussianBlur(f * k, (0, 0), 6); n = cv2.GaussianBlur(k[..., 0], (0, 0), 6)[..., None]; g = np.where(n > .02, b / np.maximum(n, .02), 14.0); t = np.clip(a[..., None] * 2 - .9, 0, 1); return f * t + g * (1 - t)
quick = 'quick' in sys.argv  # only the last picture, no film
enc = None if quick else subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H + H // 2}', '-r', '24', '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-g', '12', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', str(out / 'walk.mp4')], stdin=subprocess.PIPE)
def one(job):
    i, f = job
    man = np.mean([matte(j) * w for j, w in ((max(14, i - 1), .6), (i, 1.8), (min(191, i + 1), .6))], 0) / 255; f, man = face.put(i, f, man); a = np.maximum(car / 255., man).astype(np.float32) * fade; f = solid(f.astype(np.float32), a); al = cv2.resize(crop(a), (W, H // 2), interpolation=cv2.INTER_AREA)
    return np.vstack([crop(f), np.repeat(al[..., None] * 255, 3, 2)]).round().clip(0, 255).astype(np.uint8).tobytes(), f, a
def jobs():
    i = -1
    while True:
        ok, f = v.read(); i += 1
        if not ok: return
        if i >= 14 and not (quick and i < 191): yield i, f
from concurrent.futures import ThreadPoolExecutor
from itertools import islice
cv2.setNumThreads(1); src = jobs()
with ThreadPoolExecutor(5) as pool:
    while part := list(islice(src, 10)):
        for raw, f, a in pool.map(one, part):
            if enc: enc.stdin.write(raw)
            keep = (f, a)
if enc: enc.stdin.close(); enc.wait()
f, a = keep; cv2.imencode('.webp', np.dstack([crop(f), crop(a) * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])[1].tofile(out / 'car.webp')
# six grey maps: depth, normals, gloss | lamps, sway
tw, th = 430, 240; xs = np.arange(1920); dep = np.repeat(far(xs)[None], 1080, 0); dep = np.clip((dep - NEAR) / (FAR - NEAR), 0, 1).astype(np.float32); lamp = np.zeros((1080, 1920), np.float32)
for cx, cy, rx, ry in ((1190, 650, 140, 52), (1636, 636, 48, 56)): cv2.ellipse(lamp, (cx, cy), (rx, ry), 24, 0, 360, 1, -1)
bright = cv2.cvtColor(rd(here / 'source/car.jpg'), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; lamp = cv2.GaussianBlur(lamp, (0, 0), 8) * np.clip((bright - .35) / .4, 0, 1)
t = lambda m: cv2.resize(crop(m), (tw, th), interpolation=cv2.INTER_AREA) * 255; z = np.zeros((1080, 1920), np.float32); aux = np.vstack([np.hstack([t(dep), t(z + .5), t(z + .5)]), np.hstack([t(z), t(lamp), t(z)])]); cv2.imencode('.webp', aux.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 101])[1].tofile(out / 'car-aux.webp')
# the car as strokes, from the tail to the nose
sk = thin(cv2.resize((np.clip(ink, 0, 80) * (cv2.dilate(body, np.ones((9, 9), np.uint8)) > 0)).astype(np.float32), (960, 540), interpolation=cv2.INTER_AREA) > 13); st = [smooth(s, 0.75, 2) * 2 for s in trace(sk, 14)]
def cut(s):  # long straight pieces get points in between, so that they can bend while they fly
    o = [s[0]]
    for p, q in zip(s[:-1], s[1:]): n = max(1, int(np.hypot(*(q - p)) / 40)); o += [p + (q - p) * k / n for k in range(1, n + 1)]
    return o
st = [cut(s) for s in st]; st.sort(key=lambda s: min(p[0] for p in s)); size = lambda s: sum(np.hypot(*(b - a)) for a, b in zip(s[:-1], s[1:]))
LC = [[[round(float((p[0] - X0) / W), 4), round(float((p[1] - Y0) / H), 4), round(float((far(p[0]) - NEAR) / (FAR - NEAR)), 3), 1 if size(s) > 150 else .55] for p in s] for s in st]
ask, ratio = words('segoesc.ttf', ['Find a', 'creative', 'person?']); LA = [[[round(x, 4), round(y, 4)] for x, y in s] for s in ask]
D = dict(w=W, h=H, f=F, cx=CX, cy=CY, near=NEAR, far=FAR, face=[.698, .083, .035, .062], body=[2, 3], waist=.9, neck=.1, lamp=[[(1190 - X0) / W, (650 - Y0) / H, 1]], col='img/hero/car.webp', aux='img/hero/car-aux.webp', film='img/hero/walk.mp4', whole=1)
(site / 'js/car.js').write_text('/* made by tools/next/car.py: the car, the man who walks up to it, the car as one golden drawing, and the question the pen writes */\n(window.PHOTOS = window.PHOTOS || {}).car = ' + json.dumps(D) + ';\nwindow.LINES = window.LINES || {}; LINES.car = ' + json.dumps(LC, separators=(',', ':')) + ';\nLINES.ask = ' + json.dumps(LA, separators=(',', ':')) + '; LINES.askWide = ' + str(round(ratio, 4)) + ';\n', encoding='utf-8')
print('strokes', len(LC), 'points', sum(map(len, LC)), 'ask', len(LA), sum(map(len, LA)), ratio)
if len(sys.argv) > 2:
    im = np.zeros((H, W, 3), np.uint8); [cv2.polylines(im, [np.array([[p[0] * W, p[1] * H] for p in s]).astype(np.int32)], False, (90, 190, 255), 2 if s[0][3] > .8 else 1, cv2.LINE_AA) for s in LC]
    g = np.full((H, W, 3), (90, 60, 40), np.float32); al = crop(a)[..., None]; g = crop(f) * al + g * (1 - al); w = np.zeros((H, W, 3), np.uint8); [cv2.polylines(w, [np.array([[100 + p[0] * 900 * ratio, 30 + p[1] * 900] for p in s]).astype(np.int32)], False, (90, 190, 255), 6, cv2.LINE_AA) for s in LA]; cv2.imwrite(sys.argv[2], cv2.resize(np.vstack([np.hstack([im, g.astype(np.uint8)]), np.hstack([w, cv2.cvtColor(cv2.resize(aux.astype(np.uint8), (W, H)), cv2.COLOR_GRAY2BGR)])]), (1720, 960)))
