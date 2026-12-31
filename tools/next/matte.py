"""Cuts the person out of every frame of source/walk.mp4: python matte.py <out folder> <part> <parts>. Uses the two models of rembg on this computer."""
import sys, cv2, numpy as np, onnxruntime as ort
from pathlib import Path
out, part, parts = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); H = Path.home() / '.rembg/models'
so = ort.SessionOptions(); so.intra_op_num_threads = 3
isn, hum = (ort.InferenceSession(str(H / n / (n + '.onnx')), so) for n in ('isnet-general-use', 'u2net_human_seg'))
def run(s, im, size, mean, std):
    x = cv2.cvtColor(cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; y = s.run(None, {s.get_inputs()[0].name: ((x - mean) / std).transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    return cv2.resize((y - y.min()) / (y.max() - y.min() + 1e-6), im.shape[1::-1], interpolation=cv2.INTER_CUBIC).clip(0, 1)
v = cv2.VideoCapture(str(Path(__file__).parent / 'source/walk.mp4')); i = -1; first = None
while True:
    ok, f = v.read(); i += 1
    if not ok: break
    if first is None: first = f.astype(np.float32)
    if i < 14 or (i != 191 if part < 0 else i % parts != part) or Path(f'{out}/{i:03d}.png').exists(): continue
    d = cv2.GaussianBlur(np.abs(f.astype(np.float32) - first).max(2), (0, 0), 3); m = np.zeros(f.shape[:2], np.float32); xs = np.where((d > 14).sum(0) > 40)[0]
    if len(xs) > 4:
        x0 = max(0, min(920, int(np.median(xs)) - 500)); c = np.clip((f[80:1080, x0:x0 + 1000] / 255.) ** 0.55 * 255, 0, 255).astype(np.uint8)
        h = run(hum, c, 320, np.array([.485, .456, .406]), np.array([.229, .224, .225])); a = run(isn, c, 1024, 0.5, 1.0); near = cv2.GaussianBlur(cv2.dilate((h > .4).astype(np.float32), np.ones((23, 23))), (0, 0), 4); m[80:1080, x0:x0 + 1000] = a * near
    cv2.imwrite(f'{out}/{i:03d}.png', (m * 255).astype(np.uint8))
print('done', part)
