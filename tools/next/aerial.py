"""The city around the poster building (source/aerial.jpg, seen from a drone) made ready for the page: python aerial.py [look.jpg]
site/img/work/city.webp: the picture; site/js/aerial-data.js: how far away everything in it is"""
import sys, json, base64, cv2, numpy as np
from pathlib import Path
here = Path(__file__).parent; root = here.parent.parent / 'site'; im = cv2.imread(str(here / 'source/aerial.jpg')); H, W = im.shape[:2]
# a gate that belongs to one real city becomes two plain towers
def copy(x0, x1, y0, y1, dx, flip=False):
    a = [int(x0 * W), int(x1 * W), int(y0 * H), int(y1 * H)]; s = im[a[2]:a[3], a[0]:a[1]].copy(); s = s[:, ::-1] if flip else s; m = np.zeros(s.shape[:2], np.float32); m[3:, 4:-4] = 1; m = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None]; o = im[a[2]:a[3], a[0] + int(dx * W):a[1] + int(dx * W)]; o[:] = (s * m + o * (1 - m)).astype(np.uint8)
copy(.439, .487, .425, .503, .047, True)
EYE, AT, TX, HOR = 20., 75., .75, .495; TY = TX * H / W
FOOT = [(0, .93), (.188, .778), (.192, .745), (.325, .650), (.47, .645), (.485, .575), (.5, .53), (.515, .575), (.53, .645), (.675, .650), (.808, .745), (.812, .778), (1, .925)]
ROOF = [(0, .525), (.115, .525), (.15, .575), (.188, .60), (.20, .56), (.315, .56), (.33, .55), (.47, .55), (.485, .54), (.515, .54), (.53, .55), (.67, .55), (.685, .56), (.80, .56), (.812, .60), (.85, .575), (.885, .525), (1, .525)]
far = lambda y: EYE / np.maximum((y - HOR) * 2 * TY, 1e-4); NX, NY = 128, 72; u = np.linspace(0, 1, NX + 1); v = np.linspace(0, 1, NY + 1); foot = np.interp(u, *zip(*FOOT)); roof = np.interp(u, *zip(*ROOF)); z = np.zeros((NY + 1, NX + 1))
for j, y in enumerate(v): z[j] = np.where(y > roof - .004, far(foot), np.where(y > HOR, np.minimum(1400, 260 + 1140 * np.clip((roof - y) / np.maximum(roof - HOR, .01), 0, 1)), 1400))
q = np.round(np.log2(z) * 4096).astype('<u2'); js = f"/* made by tools/next/aerial.py: how far away the city around the poster building is, seen from where its picture was taken */\nwindow.AERIAL = {json.dumps(dict(nx=NX, ny=NY, tx=TX, ty=round(TY, 5), sky=HOR, eye=EYE, at=AT))}; AERIAL.z = '{base64.b64encode(q.tobytes()).decode()}';\n"; (root / 'js/aerial-data.js').write_text(js, 'utf-8')
w = 2560; f = cv2.resize(im, (w, round(w * H / W)), interpolation=cv2.INTER_AREA); cv2.imencode('.webp', f, [cv2.IMWRITE_WEBP_QUALITY, 80])[1].tofile(root / 'img/work/city.webp'); print('city', (root / 'img/work/city.webp').stat().st_size, 'depth', len(js))
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], im[int(.36 * H):int(.56 * H), int(.36 * W):int(.66 * W)])
