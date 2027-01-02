"""The film of the first place (source/side.mp4: he steps out of the dark at the right, walks past the car and leans on it).
python walk.py mattes <folder> <part> <parts>    his outline in every picture
python walk.py film <folder> <out.jpg> <pictures>   looks at some pictures first
python walk.py film <folder>                     writes site/img/hero/walk.mp4, car.webp and where his head is (site/js/car.js)"""
import sys, subprocess, json, re, cv2, numpy as np
from pathlib import Path
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, np.float32) - a) / (b - a), 0, 1))
here = Path(__file__).parent; SRC = str(here / 'source/side.mp4'); hero = here.parent.parent / 'site/img/hero'; X0, Y0, W, H = 200, 40, 1720, 1020; CAR = here / 'source/car-matte.png'; FIRST, HEAD = 18, 34
crop = lambda m: m[Y0:Y0 + H, X0:X0 + W]
def pictures():
    v = cv2.VideoCapture(SRC); o = []
    while True:
        ok, f = v.read()
        if not ok: return o
        o.append(f)
def mattes(out, part, parts):
    import onnxruntime as ort
    so = ort.SessionOptions(); so.intra_op_num_threads = 2; M = Path.home() / '.rembg/models'; isn, hum = (ort.InferenceSession(str(M / n / (n + '.onnx')), so) for n in ('isnet-general-use', 'u2net_human_seg'))
    def run(s, im, size, mean, std): x = cv2.cvtColor(cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; y = s.run(None, {s.get_inputs()[0].name: ((x - mean) / std).transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]; return cv2.resize((y - y.min()) / (y.max() - y.min() + 1e-6), im.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1)
    P = pictures()
    for i, f in enumerate(P):
        if i < 22 or i % parts != part or Path(f'{out}/h{i:03d}.png').exists(): continue
        m = np.zeros(f.shape[:2], np.float32); x0 = 880; c = np.clip((f[60:1080, x0:] / 255.) ** 0.6 * 255, 0, 255).astype(np.uint8); h = run(hum, c, 320, np.array([.485, .456, .406]), np.array([.229, .224, .225]))
        ys, xs = np.where(h > .5)
        if len(xs) > 1200:
            cx = int(np.median(xs)); a0 = max(0, min(340, cx - 350)); d = c[:, a0:a0 + 700]; a = np.zeros(h.shape, np.float32); pad = cv2.copyMakeBorder(d, 0, 0, 160, 160, cv2.BORDER_REPLICATE if a0 == 340 else cv2.BORDER_CONSTANT); a[:, a0:a0 + 700] = run(isn, pad, 1024, 0.5, 1.0)[:, 160:860]; near = cv2.GaussianBlur(cv2.dilate((h > .4).astype(np.float32), np.ones((23, 23))), (0, 0), 4); m[60:1080, x0:] = a * near
        cv2.imwrite(f'{out}/{i:03d}.png', (m * 255).astype(np.uint8)); cv2.imwrite(f'{out}/h{i:03d}.png', np.pad((h * 255).astype(np.uint8), ((60, 0), (x0, 0))))
    print('done', part)
if __name__ == '__main__':
    what, mats = sys.argv[1], sys.argv[2]
    if what == 'mattes': mattes(mats, int(sys.argv[3]), int(sys.argv[4])); sys.exit()
    v = pictures(); N = len(v); rd = lambda p: cv2.imread(str(p), cv2.IMREAD_GRAYSCALE)
    line = cv2.resize(cv2.imread(str(here / 'source/line.jpg')), (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32); gold = line[..., 2] - line[..., 0]; ink = gold - cv2.GaussianBlur(gold, (0, 0), 14); m = cv2.morphologyEx((ink > 20).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); c, _ = cv2.findContours(m, 0, 2); body = np.zeros((1080, 1920), np.uint8); cv2.drawContours(body, [max(c, key=cv2.contourArea)], -1, 255, -1)
    car = crop(cv2.GaussianBlur(np.minimum(rd(CAR), cv2.dilate(body, np.ones((5, 5), np.uint8))), (0, 0), 0.9)).astype(np.float32) / 255; car[850:, 902:1010] = 0; X = np.mgrid[Y0:Y0 + H, X0:X0 + W][1].astype(np.float32); light = ss(1908, 1740, X)  # at the right he still stands in the dark
    def solid(f, a): k = (a > .5).astype(np.float32)[..., None]; b = cv2.GaussianBlur(f * k, (0, 0), 6); n = cv2.GaussianBlur(k[..., 0], (0, 0), 6)[..., None]; g = np.where(n > .02, b / np.maximum(n, .02), 14.0); t = np.clip(a[..., None] * 2 - .9, 0, 1); return f * t + g * (1 - t)
    def man(i):
        o = []
        for j, w in ((i - 1, .5), (i, 2.), (i + 1, .5)):
            j = max(0, min(N - 1, j)); p = f'{mats}/{j:03d}.png'; o.append(crop(rd(p)).astype(np.float32) * w / 255 if j >= 22 and Path(p).exists() else np.zeros((H, W), np.float32))
        return ss(.10, .92, sum(o) / 3)
    def one(i):
        a = np.maximum(car, man(i)); f = crop(v[i]).astype(np.float32); f = solid(f, a) * light[..., None]; return f.round().clip(0, 255).astype(np.uint8), a
    def head(i):
        m = crop(rd(f'{mats}/h{i:03d}.png')); y, x = np.where(m > 140)
        if len(x) < 900: return None
        top = y.min(); k = y < top + 90; return round(float(np.median(x[k])) / W, 4), round(float(top + 66) / H, 4)
    if len(sys.argv) > 4:  # a look: on a bright and on a dark ground
        o = []
        for i in map(int, sys.argv[4].split(',')): f, a = one(i); g = np.full_like(f, (150, 120, 90)); o.append(cv2.resize((f * a[..., None] + g * (1 - a[..., None])).astype(np.uint8), (860, 510), interpolation=cv2.INTER_AREA))
        while len(o) % 2: o.append(o[-1] * 0)
        cv2.imwrite(sys.argv[3], np.vstack([np.hstack(o[k:k + 2]) for k in range(0, len(o), 2)])); sys.exit()
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H + H // 2}', '-r', '24', '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-g', '12', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', str(hero / 'walk.mp4')], stdin=subprocess.PIPE); cv2.setNumThreads(1)
    def both(i): f, a = one(i); al = cv2.resize(a, (W, H // 2), interpolation=cv2.INTER_AREA); return np.vstack([f, np.repeat((al[..., None] * 255).round().astype(np.uint8), 3, 2)]).tobytes()
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as ex:
        for b in ex.map(both, range(FIRST, N)): enc.stdin.write(b)
    enc.stdin.close(); enc.wait(); f, a = one(N - 1); cv2.imencode('.webp', np.dstack([f, (a * 255).round().astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 93])[1].tofile(hero / 'car.webp')
    way = [[round((i - FIRST) / 24, 3), *p] for i in [*range(HEAD, N, 6), N - 1] if (p := head(i))]; js = here.parent.parent / 'site/js/car.js'; t = js.read_text('utf-8'); t = re.sub(r'"air": \[[^\]]*\], ', '', t); t = re.sub(r'"walk": \[\[.*?\]\]', lambda _: '"walk": ' + json.dumps(way), t, count=1); js.write_text(t, 'utf-8'); print('film', (hero / 'walk.mp4').stat().st_size, 'last', (hero / 'car.webp').stat().st_size, way)
