"""The six small framed films of the arcade in one file: python frames.py   ->  site/img/city/frames.mp4 + frames-still.webp
Top row flat (2D), bottom row 3D; every picture 320 x 400. The last one shows how a 3D film is made: wire, clay, light, finished (taken from source/steps.mp4, which venues.py makes)."""
import cv2, numpy as np, subprocess
from pathlib import Path
R = Path(__file__).resolve().parents[2]; A = R.parent; OUT = R / 'site/img/city'; W, H, FPS, N, X = 320, 400, 24, 244, 14
J = A / 'graphic-design/jobs'; S = R / 'tools/next/source/steps.mp4'
# film, second it begins, part of the picture kept: middle x, middle y, height (of its own height)
SRC = [(A / 'Fahad pr/App of 2028.mp4', 3.9, .5, .5, 1), (A / 'Vdieo Nfc card/ALL_SHEBA_NFC_Ad_v7.mp4', 4.3, .5, .50, .66), (A / 'Software vdieo/ALL_SHEBA_TECHNICAL_VIDEO/ALL SHEBA Technical Services Reel.mp4', 15.2, .5, .46, .60),
       (J / 'allsheba-new-year-2027-3d-film/export/AllSheba-New-Year-2027-3D-DRAFT.mp4', 5.0, .5, .5, 1), (J / 'allsheba-ai-eng-l1-ai-mode-on-3d-film/export/AllSheba-AI-Mode-On-2027-3D-Film-1600x1200.mp4', 2.6, .5, .5, 1)]
def tile(im, cx, cy, k):
    h, w = im.shape[:2]; b = int(h * k); a = int(b * W / H); x = int(np.clip(w * cx - a / 2, 0, w - a)); y = int(np.clip(h * cy - b / 2, 0, h - b)); return cv2.resize(im[y:y + b, x:x + a], (W, H), interpolation=cv2.INTER_AREA)
def read(f, t0, cx, cy, k):
    c = cv2.VideoCapture(str(f)); fps = c.get(5); c.set(1, int(t0 * fps)); i, out, j = -1, [], 0; im = None
    while len(out) < N + X:
        want = int(len(out) * fps / FPS)
        while i < want:
            ok = c.grab(); i += 1
            if not ok: break
        ok, q = c.retrieve(); im = tile(q, cx, cy, k) if ok else im; out.append(im)
    for m in range(X): a = m / X; out[m] = cv2.addWeighted(out[m], a, out[N + m], 1 - a, 0) # the end flows into the beginning
    return out[:N]
def built():
    c = cv2.VideoCapture(str(S)); q = []
    while True:
        ok, im = c.read()
        if not ok: break
        h, w = im.shape[0] // 2, im.shape[1] // 2; q.append([tile(im[y:y + h, x:x + w], .5, .5, 1) for y in (0, h) for x in (0, w)])
    out = []; n = len(q); P = N / 4
    for m in range(N):
        a = int(m // P) % 4; f = (m % P); im = q[m % n][a].copy(); k = (f - (P - 20)) / 20
        if k > 0: k = k * k * (3 - 2 * k); x = int(round(W * k)); im[:, :x] = q[m % n][(a + 1) % 4][:, :x]; im[:, max(0, x - 1):x + 1] = (110, 190, 240)
        out.append(im)
    return out
F = [read(*s) for s in SRC] + [built()]
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W*3}x{H*2}', '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart', str(OUT / 'frames.mp4')], stdin=subprocess.PIPE)
sheet = []
for m in range(N):
    im = np.vstack([np.hstack([F[i][m] for i in r]) for r in ((0, 1, 2), (3, 4, 5))]); p.stdin.write(im.tobytes())
    if m == 60: cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 80])[1].tofile(str(OUT / 'frames-still.webp'))
    if m % 31 == 8: sheet.append(im)
p.stdin.close(); p.wait(); print((OUT / 'frames.mp4').stat().st_size, N / FPS); cv2.imwrite(str(R / 'tools/next/source/frames-sheet.jpg'), np.hstack([cv2.resize(s, None, fx=.33, fy=.33, interpolation=cv2.INTER_AREA) for s in sheet]))
