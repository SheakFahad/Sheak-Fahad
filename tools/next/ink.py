"""Makes site/next/img/car.webp and ink.webp from the two Flow pictures in source/.
ink.webp: red = the golden lines, green = when the pen reaches each point, blue = the shape of the car (for depth)."""
import heapq, sys
from pathlib import Path
import cv2, numpy as np
here = Path(__file__).parent; out = here.parent.parent / 'site/next/img'
W, H = 1920, 1080
read = lambda n: cv2.resize(cv2.imdecode(np.fromfile(here / 'source' / n, np.uint8), 1), (W, H), interpolation=cv2.INTER_AREA)
def save(name, im, q): cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(out / name)
car, line = read('car.jpg'), read('line.jpg').astype(np.float32)
gold = line[..., 2] - line[..., 0]; soft = cv2.GaussianBlur(gold, (0, 0), 14)
ink = np.clip((gold - soft - 10) / 70, 0, 1)
# the line comes in over the floor from the left and climbs up the tail
way = np.array([[-20, 1010], [90, 985], [170, 940], [215, 860], [228, 760], [236, 640], [248, 548]], np.float32)
t = np.linspace(0, 1, 400); k = np.linspace(0, 1, len(way)); poly = np.polyfit(k, way, 4); pts = np.stack([np.polyval(poly[:, i], t) for i in (0, 1)], 1)
lead = np.zeros((H, W), np.float32); cv2.polylines(lead, [np.round(pts * 16).astype(np.int32)], False, 1, 2, cv2.LINE_AA, 4) if False else [cv2.line(lead, tuple(int(v) for v in np.round(a * 16)), tuple(int(v) for v in np.round(b * 16)), 1.0, 2, cv2.LINE_8, 4) for a, b in zip(pts[:-1], pts[1:])]
ink = np.maximum(ink, cv2.GaussianBlur(lead, (0, 0), 0.8))
w, h = W // 2, H // 2; small = cv2.resize(ink, (w, h), interpolation=cv2.INTER_AREA) > 0.16
cost = np.where(small, 1.0, 14.0).ravel().tolist(); dist = [1e18] * (w * h); s = (h - 38) * w + 0
s = int(np.argmin(np.where(small[:, 0], 0, 1))) * w; dist[s] = 0; q = [(0.0, s)]
while q:
    d, i = heapq.heappop(q)
    if d > dist[i]: continue
    x = i % w
    for j, g, ok in ((i - 1, 1, x > 0), (i + 1, 1, x < w - 1), (i - w, 1, i >= w), (i + w, 1, i < w * (h - 1)), (i - w - 1, 1.414, x > 0 and i >= w), (i - w + 1, 1.414, x < w - 1 and i >= w), (i + w - 1, 1.414, x > 0 and i < w * (h - 1)), (i + w + 1, 1.414, x < w - 1 and i < w * (h - 1))):
        if ok:
            n = d + cost[j] * g
            if n < dist[j]: dist[j] = n; heapq.heappush(q, (n, j))
D = np.array(dist, np.float32).reshape(h, w); vals = np.sort(D[small]); top = vals[int(len(vals) * 0.995)]
even = np.searchsorted(vals, D) / len(vals); order = np.clip(0.55 * D / top + 0.45 * even, 0, 1)
_, lab = cv2.distanceTransformWithLabels((~small).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
lut = np.zeros(lab.max() + 1, np.float32); lut[lab[small]] = order[small]; order = cv2.resize(lut[lab].astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
m = (np.clip((gold - soft - 10) / 70, 0, 1) > 0.15).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); body = np.zeros((H, W), np.uint8); cv2.drawContours(body, [max(c, key=cv2.contourArea)], -1, 255, -1); body = cv2.GaussianBlur(body, (0, 0), 9)
save('ink.webp', np.dstack([body, (order * 255).astype(np.uint8), (ink * 255).astype(np.uint8)]), 92); save('car.webp', car, 88)
print('start', s // w, 'range', D[small].max(), 'corner', car[20:60, 20:60].mean((0, 1)), 'top mid', car[5:30, 800:1100].mean((0, 1)))
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], cv2.resize(np.hstack([cv2.applyColorMap((order * 255).astype(np.uint8), cv2.COLORMAP_TURBO) * (ink[..., None] > .1), np.dstack([body] * 3)]), (1920, 540)))
