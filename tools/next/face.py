"""The generated film changed his face. So: his real head, straight from his own photo (source/fahad.jpg), goes back into every picture where he looks at us;
until then he walks in the dark, only a thin light on his edge. python face.py <preview.jpg> <matte folder>"""
import sys, cv2, numpy as np
from pathlib import Path
here = Path(__file__).parent; Q = 3; BX, BY, BW, BH = 1260, 90, 260, 220  # the box round the head in the last picture; the head is kept Q times as big
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Face:
    def __init__(s, frames):  # frames: number -> picture, 122..191
        ref = cv2.imread(str(here / 'source/fahad.jpg')); al = cv2.imread(str(here / 'source/fahad-matte.png'), 0).astype(np.float32) / 255; s.last = frames[191]
        jaw = np.array([(-90, -60), (540, -60), (540, 330), (424, 330), (418, 395), (388, 420), (370, 424), (357, 455), (332, 495), (296, 523), (252, 538), (235, 539), (205, 535), (170, 517), (135, 482), (113, 440), (99, 420), (62, 418), (42, 330), (-90, 330)], float) / 1.5 + (600, 280)
        k = 0.413 * Q; ex, ey = 754, 475; vx, vy = (1402.5 - 3 - BX) * Q, (204.5 - BY) * Q; A = np.array([[k, 0, vx - k * ex], [0, k, vy - k * ey]]); wh = (BW * Q, BH * Q); up = lambda m: cv2.warpAffine(m, A, wh, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        z = np.zeros(ref.shape[:2], np.float32); cv2.fillPoly(z, [jaw.astype(np.int32)], 1.0, cv2.LINE_AA); s.m = np.clip(cv2.GaussianBlur(up(np.minimum(z, al)), (0, 0), 1.6), 0, 1); s.m = ss(.12, .88, s.m).astype(np.float32); soft = cv2.GaussianBlur(s.m, (0, 0), 5); under = ss(vy + 118, vy + 150, np.arange(wh[1]))[:, None]; s.m = (s.m * (1 - under) + np.clip(soft * 2 - 1, 0, 1) * under).astype(np.float32); hd = up(ref).astype(np.float32)
        # the light of the film falls on his real face: only the soft light and its colour come from the film (what is wider than a cheek), every feature stays his own
        raw = cv2.resize(s.last[BY:BY + BH, BX:BX + BW], wh, interpolation=cv2.INTER_CUBIC); old = np.roll(raw, -3 * Q, 1).astype(np.float32); cx, cy = int(vx), int(vy); xx, yy = np.meshgrid(np.arange(wh[0]), np.arange(wh[1])); lg = lambda c: np.log(np.clip(c, 2, 255) / 255)
        def skin(c, lo):  # clean skin: no hair, no glasses, no lips
            c = c.clip(0, 255).astype(np.uint8); hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV); r = c[..., 2].astype(int); g = c[..., 1].astype(int); return ((r > lo) & (r - g > 12) & (hsv[..., 0] < 22)).astype(np.float32)
        lips = np.exp(-((xx - cx) / 52.) ** 4 - ((yy - cy - 108) / 34.) ** 4) > .4; eyes = (np.abs(yy - cy) < 52) & (np.abs(xx - cx) < 132); face = (((xx - cx) / 150.) ** 2 + ((yy - cy - 20) / 178.) ** 2 < 1) & ~lips & ~eyes
        ma, mb = (skin(hd, 120) * face, skin(old, 45) * face); ma, mb = (cv2.erode(m, np.ones((5, 5))) for m in (ma, mb)); SG = 26
        def wide(c, m): w = cv2.GaussianBlur(m, (0, 0), SG)[..., None]; t = (c * m[..., None]).sum((0, 1)) / m.sum(); return (cv2.GaussianBlur(c * m[..., None], (0, 0), SG) + t * .02) / (w + .02)
        la, lb = lg(hd), lg(old); A0, B0 = wide(la, ma), wide(lb, mb); det = la - A0; sd = lambda l, m, w: float(np.std((l - w).mean(2)[m > .5])); con = np.clip(sd(lb, mb, B0) / sd(la, ma, A0), 1.0, 1.35); print('contrast', round(con, 2))
        lit = 255 * np.exp(B0 + det * con); lum = la.mean(2); blue = ss(-6, 10, hd[..., 0] - hd[..., 2]); hair = cv2.GaussianBlur(np.maximum(1 - ss(-1.75, -1.05, lum), blue) * ((yy < cy - 48) | ((np.abs(xx - cx) > 118) & (yy < cy - 14))).astype(np.float32), (0, 0), 1.5)[..., None]
        lp = cv2.GaussianBlur((np.exp(-((xx - cx) / 58.) ** 4 - ((yy - cy - 112) / 30.) ** 4)).astype(np.float32), (0, 0), 5)[..., None]; g3 = lit.mean(2, keepdims=True); base = 255 * np.exp(B0); warm = base / base.mean(2, keepdims=True) * g3 * np.array([.97, .95, 1.05]); lit = lit * (1 - .6 * lp) + warm * .6 * lp  # lips in the same warm light
        gray3 = lambda c: c.mean(2, keepdims=True); hh = gray3(hd); up1 = ((yy < cy - 90) & (np.abs(xx - cx) < 120)); q = lambda c, m: np.percentile(gray3(c)[..., 0][m], [15, 92]); a0, a1 = q(hd, up1 & (hair[..., 0] > .8) & (s.m > .95)); b0, b1 = q(old, up1 & (gray3(old)[..., 0] < 95)); hr = np.clip((hh - a0) / max(a1 - a0, 1), 0, 2.2) * (b1 - b0) * .8 + b0; hr = hr * np.array([1.0, .985, .98]); print('hair', a0, a1, b0, b1)
        hd = lit * (1 - hair) + hr * hair
        # his edge turns away from the light, as his shoulders do
        inn = cv2.GaussianBlur(s.m, (0, 0), 6); hd = np.clip(hd * (0.62 + 0.38 * ss(.5, .97, inn))[..., None], 0, 255)
        # the black sunglasses of the film, on his own eyes
        g = cv2.cvtColor(old.clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY); w = np.zeros(g.shape, np.uint8); w[cy - 44:cy + 44, cx - 124:cx + 114] = 1; d = ((g < 74) & (w > 0)).astype(np.uint8); d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(d); big = 1 + int(np.argmax(st[1:, 4])); d = (lab == big).astype(np.uint8); c, _ = cv2.findContours(d, 0, 2); d[:] = 0; cv2.drawContours(d, c, -1, 1, -1); s.g = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 1.5)[..., None]; sh = cv2.GaussianBlur(np.roll(d, 9, 0).astype(np.float32), (0, 0), 7)[..., None]
        s.h = (hd * (1 - .16 * sh)) * (1 - s.g) + old * s.g; s.c = (cx, cy)
        # he is small on the screen: his own features get a firmer edge there, nothing is drawn or moved
        l = s.h.mean(2).astype(np.float32); d = (l - cv2.GaussianBlur(l, (0, 0), 2.6 * Q)) * .34 + .30 * (l - cv2.GaussianBlur(l, (0, 0), 1.0 * Q)); s.h = np.clip(s.h * (1 + np.clip(d / (l + 12), -.22, .22) * ss(.85, 1, inn) * (1 - s.g[..., 0]))[..., None], 0, 255); s.track(frames)
        z2 = np.zeros(ref.shape[:2], np.float32); cv2.fillPoly(z2, [(np.array([(-150, -90), (600, -90), (600, 446), (362, 446), (332, 495), (296, 523), (252, 538), (235, 539), (205, 535), (170, 517), (135, 482), (113, 446), (-150, 446)]) / 1.5 + (600, 280)).astype(np.int32)], 1.0); s.z = cv2.GaussianBlur(up(z2), (0, 0), 3)
    def track(s, frames):
        gray = lambda f: cv2.GaussianBlur(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (0, 0), 1.2); ox, oy = 1200, 40; cut = lambda f: gray(f[oy:400, ox:1600]); T = cut(s.last)[BY + 25 - oy:BY + 180 - oy, BX + 60 - ox:BX + 222 - ox]; T0 = np.eye(3); T0[0, 2], T0[1, 2] = BX + 60 - ox, BY + 25 - oy; G = np.array([[1, 0, ox], [0, 1, oy], [0, 0, 1.]]); W = T0[:2].astype(np.float32); s.M = {}
        for i in range(191, min(frames) - 1, -1):
            try: cc, W = cv2.findTransformECC(T, cut(frames[i]), W, cv2.MOTION_EUCLIDEAN, (3, 60, 1e-5), None, 5)
            except cv2.error: cc = 0
            s.M[i] = (G @ np.vstack([W, [0, 0, 1]]) @ np.linalg.inv(T0) @ np.linalg.inv(G))[:2]; s.M[i] = np.append(s.M[i].ravel(), cc)
        ks = sorted(s.M); a = np.array([s.M[k] for k in ks]); b = np.array([[np.average(a[max(0, j - 2):j + 3, c], weights=np.array([1, 3, 4, 3, 1])[max(0, 2 - j):5 - max(0, j + 3 - len(a))]) for c in range(6)] for j in range(len(a))]); s.cc = dict(zip(ks, a[:, 6])); s.M = {k: b[j].reshape(2, 3) for j, k in enumerate(ks)}
    def put(s, i, f, man):  # f: picture 0..255 float, man: his outline 0..1
        k = float(ss(127, 137, i)); f = f.astype(np.float32)
        if k > 0:
            U = np.array([[1 / Q, 0, BX], [0, 1 / Q, BY], [0, 0, 1]]); A = (np.vstack([s.M[i], [0, 0, 1]]) @ U)[:2]; w = lambda m, b=1.1: cv2.warpAffine(cv2.GaussianBlur(m, (0, 0), b), A, f.shape[1::-1], flags=cv2.INTER_LINEAR); m, z, h = w(s.m), w(s.z), w(s.h, .75); f = f * (1 - (m * k)[..., None]) + h * (m * k)[..., None]; man = man * (1 - z * k) + np.maximum(m, 0) * z * k
            # a soft light on face and neck together, so that both stay one skin
            c = A @ np.array([s.c[0], s.c[1] + 30, 1]); yy, xx = np.mgrid[:f.shape[0], :f.shape[1]].astype(np.float32); g = np.exp(-((xx - c[0]) / 74) ** 4 - ((yy - c[1]) / 88) ** 4) * k * man; warm = ss(4, 26, f[..., 2] - f[..., 0]); v = f.clip(0, 255) / 255; f = f * (1 - (g * warm)[..., None]) + 255 * (1 - (1 - v) ** 1.24) * (g * warm)[..., None]
        # the light: a thin edge while he comes, all of him when he looks up
        L = 0.30 + 0.70 * float(ss(124, 152, i)); ys = np.where((man > .5).sum(1) > 12)[0]; top = ys[0] if len(ys) else 0; L = L * (1 - 0.56 * (1 - ss(top + 125, top + 165, np.arange(len(man)))) * (1 - float(ss(128, 140, i))))[:, None, None]; b = cv2.GaussianBlur(man.astype(np.float32), (0, 0), 7); gx = cv2.Sobel(b, cv2.CV_32F, 1, 0) ; edge = np.clip(-gx * 5.5 - .05, 0, 1) * man; edge = cv2.GaussianBlur(edge, (0, 0), 1.5)[..., None]; lit = L + (1 - L) * .9 * edge; p = man[..., None]; f = f * (1 - p) + 255 * ((f / 255) ** 2.2 * lit) ** (1 / 2.2) * p
        return f, man
if __name__ == '__main__':
    v = cv2.VideoCapture(str(here / 'source/walk.mp4')); F = {}; want = [40, 70, 100, 122, 128, 132, 137, 145, 160, 191]; i = 0; o = []
    while True:
        ok, f = v.read()
        if not ok: break
        if i >= 122 or i in want: F[i] = f
        i += 1
    face = Face({k: x for k, x in F.items() if k >= 122}); print('fit', {k: round(face.cc[k], 2) for k in range(122, 192, 6)})
    for i in want:
        p = Path(sys.argv[2]) / f'{i:03d}.png'; man = cv2.imread(str(p), 0) if p.exists() else None
        if man is None: g = F[i].max(2); man = np.where(cv2.GaussianBlur(g, (0, 0), 2) > 24, 255, 0).astype(np.uint8)
        man = man.astype(np.float32) / 255; f, a = face.put(i, F[i], man); a = a[..., None]; f = f * a + np.array([16, 14, 13]) * (1 - a); x = 1290 if i > 120 else {40: 1630, 70: 1480, 100: 1300}[i]; o.append(cv2.resize(np.clip(f[90:390, x:x + 270], 0, 255).astype(np.uint8), None, fx=1.4, fy=1.4, interpolation=cv2.INTER_CUBIC))
    cv2.imwrite(sys.argv[1], np.vstack([np.hstack(o[:5]), np.hstack(o[5:])]))
    f, a = face.put(191, F[191], np.ones((1080, 1920), np.float32)); r = cv2.imread(str(here / 'source/fahad.jpg')); cv2.imwrite(sys.argv[1].replace('.jpg', '-big.jpg'), np.hstack([cv2.resize(r[280:700, 580:930], (750, 900)), cv2.resize(np.clip(f[115:305, 1323:1481], 0, 255).astype(np.uint8), (750, 900), interpolation=cv2.INTER_CUBIC), cv2.resize(F[191][115:305, 1323:1481], (750, 900), interpolation=cv2.INTER_CUBIC)]))
