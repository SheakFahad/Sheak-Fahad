"""The street behind the car (source/city.jpg) made ready for the page: python plaza.py [look.jpg]
site/img/hero/city.webp: the houses and the road, clear where the sky is; sky.webp: the clouds, also behind the houses; site/js/plaza-data.js: how far away everything is"""
import sys, json, base64, cv2, numpy as np
from pathlib import Path
here = Path(__file__).parent; root = here.parent.parent / 'site'; im = cv2.imread(str(here / 'source/city.jpg')); H, W = im.shape[:2]
# the line between houses and sky, left to right
SKY = [(0, 325), (318, 518), (324, 392), (385, 389), (465, 388), (483, 392), (553, 446), (551, 565), (585, 576), (615, 600), (628, 302), (690, 300), (735, 297), (770, 302), (819, 358), (806, 768), (810, 642), (835, 641), (850, 652), (884, 670), (884, 768), (900, 768), (903, 630), (911, 628), (914, 580), (920, 578), (922, 550), (930, 548), (932, 531), (1015, 529), (1022, 542), (1040, 580), (1041, 600), (1050, 603), (1047, 778), (1110, 777), (1118, 785), (1120, 676), (1135, 672), (1200, 671), (1219, 690), (1221, 785), (1292, 785), (1296, 795), (1297, 892), (1333, 892), (1336, 905), (1337, 946), (1380, 946), (1382, 873), (1425, 873), (1427, 753), (1499, 753), (1513, 830), (1515, 610), (1542, 595), (1560, 593), (1613, 605), (1616, 732), (1683, 740), (1685, 795), (1702, 795), (1702, 630), (1745, 578), (1848, 578), (1850, 725), (1868, 728), (1870, 696), (1888, 694), (1885, 660), (1882, 380), (1890, 375), (1890, 230), (1910, 197), (1952, 197), (1975, 161), (2053, 161), (2055, 197), (2072, 197), (2075, 305), (2095, 307), (2103, 610), (2105, 485), (2140, 455), (2188, 455), (2188, 340), (2200, 335), (2200, 260), (2245, 220), (2288, 220), (2312, 197), (2408, 197), (2412, 218), (2425, 218), (2427, 267), (2458, 268), (2461, 332), (2500, 305), (2660, 188), (2720, 143)]
# the roofs of the near houses: what rises behind them stands far away
ROOF = [(0, 325), (350, 540), (551, 565), (585, 576), (700, 655), (785, 720), (806, 768), (900, 768), (985, 880), (1230, 885), (1290, 900), (1337, 975), (1440, 975), (1500, 830), (1560, 860), (1705, 876), (1760, 810), (1870, 745), (1888, 740), (2040, 620), (2190, 612), (2200, 580), (2265, 470), (2461, 332), (2660, 188), (2720, 143)]
FOOT = [(0, 1137), (412, 1122), (415, 1113), (855, 1107), (985, 1097), (1290, 1092), (1440, 1092), (1710, 1099), (2205, 1118), (2720, 1138)]
HORIZON, TX, EYE = 1084, 0.75, 1.3; TY = TX * H / W
a = np.zeros((H * 2, W * 2), np.uint8); cv2.fillPoly(a, [np.array(SKY + [(W, H), (0, H)]) * 2], 255); rough = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA)
# the drawn line is good to a few points, the picture itself knows the rest
gc = np.where(rough > 127, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8); k = np.ones((3, 3), np.uint8); gc[cv2.erode(rough, k, iterations=5) > 250] = cv2.GC_FGD; gc[cv2.dilate(rough, k, iterations=6) < 5] = cv2.GC_BGD
A = cv2.GaussianBlur(rough, (0, 0), 0.9)
far = lambda y: EYE / np.maximum((y - HORIZON) / H * 2 * TY, 1e-4)
NX, NY = 136, 77; u = np.linspace(0, W, NX + 1); v = np.linspace(0, H, NY + 1); foot = np.interp(u, *zip(*FOOT)); roof = np.interp(u, *zip(*ROOF)); near = far(foot); z = np.zeros((NY + 1, NX + 1))
for j, y in enumerate(v): z[j] = np.where(y > roof - 4, near, 520.)
q = np.round(np.log2(z) * 4096).astype('<u2'); js = f"/* made by tools/next/plaza.py: how far away the street behind the car is, seen from where its picture was taken */\nwindow.PLAZA = {json.dumps(dict(nx=NX, ny=NY, tx=TX, ty=round(TY, 5), sky=round(HORIZON / H, 5), eye=EYE))}; PLAZA.z = '{base64.b64encode(q.tobytes()).decode()}';\n"; (root / 'js/plaza-data.js').write_text(js, 'utf-8')
# houses and road
w = 2560; h = round(w * H / W); f = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA); al = cv2.resize(A, (w, h), interpolation=cv2.INTER_AREA); cv2.imencode('.webp', np.dstack([f, al]), [cv2.IMWRITE_WEBP_QUALITY, 84])[1].tofile(root / 'img/hero/city.webp')
# clouds: what the houses hide is filled from beside it, softer and softer
b = im[:round(HORIZON) + 10].astype(np.float32); m = (cv2.erode(255 - A[:b.shape[0]], k, iterations=5) > 250).astype(np.float32); lv = [(b * m[..., None], m)]
while min(lv[-1][1].shape) > 4: p, n = lv[-1]; s = (max(1, n.shape[1] // 2), max(1, n.shape[0] // 2)); lv.append((cv2.resize(p, s, interpolation=cv2.INTER_AREA), cv2.resize(n, s, interpolation=cv2.INTER_AREA)))
c = lv[-1][0] / np.maximum(lv[-1][1], 1e-4)[..., None]
for p, n in lv[-2::-1]: c = cv2.GaussianBlur(cv2.resize(c, n.shape[::-1], interpolation=cv2.INTER_LINEAR), (0, 0), 1); t = np.clip(n, 0, 1)[..., None]; c = p / np.maximum(n, 1e-4)[..., None] * t + c * (1 - t)
s = cv2.resize(c, (1600, round(1600 * b.shape[0] / W)), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8); cv2.imencode('.webp', s, [cv2.IMWRITE_WEBP_QUALITY, 88])[1].tofile(root / 'img/hero/sky.webp')
print('city', (root / 'img/hero/city.webp').stat().st_size, 'sky', (root / 'img/hero/sky.webp').stat().st_size, 'depth', len(js))
if len(sys.argv) > 1: t = A[..., None] / 255.; o = im * t + np.array([200, 60, 255.]) * (1 - t); o = np.clip((o / 255) ** .7 * 255, 0, 255).astype(np.uint8); cv2.polylines(o, [np.array(ROOF)], False, (0, 255, 0), 2); cv2.polylines(o, [np.array(FOOT)], False, (0, 255, 255), 2); cv2.imwrite(sys.argv[1], np.vstack([cv2.resize(o[130:1150], (1600, 600), interpolation=cv2.INTER_AREA), cv2.resize(s, (1600, 600))]))
