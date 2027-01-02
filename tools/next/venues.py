"""The three places of the city after the poster building, made ready for the page: the arcade (animation), the giant screen (motion graphics), the roof with the pool (UI/UX).
venues.py scenes | venues.py films PASSES | venues.py desk | venues.py screens BEHANCE     (source/arcade.jpg, screen.jpg, pool.jpg; the pictures of the 3D film come from passes.py)"""
import sys, os, re, json, base64, io, subprocess, cv2, numpy as np
from pathlib import Path
here = Path(__file__).parent; root = here.parent.parent / 'site'; out = root / 'img/city'; out.mkdir(parents=True, exist_ok=True); reel = here / '../../../Fahad pr/Final_Showreel.mp4'; app = here / '../../../Fahad pr/App of 2028.mp4'; film = here / '../../../graphic-design/jobs/allsheba-ai-eng-l1-ai-mode-on-3d-film/export/AllSheba-AI-Mode-On-2027-3D-Film-1600x1200.mp4'
def put(name, im, q=80): cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(out / name); print(name, im.shape[1], im.shape[0], (out / name).stat().st_size)
def fill(im, hole):
    """what stands behind: every missing point gets the mean of the nearest ones that are there, in pictures of every size"""
    a = im.astype(np.float32); k = (1 - hole.astype(np.float32))[..., None]; L = [(a * k, k)]
    while min(L[-1][0].shape[:2]) > 2: c, w = L[-1]; L.append(tuple((lambda x: x if x.ndim == 3 else x[..., None])(cv2.pyrDown(x)) for x in (c, w)))
    c = L[-1][0] / np.maximum(L[-1][1], 1e-4)
    for a_, w in reversed(L[:-1]): up = cv2.pyrUp(c, dstsize=(a_.shape[1], a_.shape[0])); t = np.clip(w * 1.0, 0, 1); c = np.where(w > 1e-3, a_ / np.maximum(w, 1e-3), 0) * t + up * (1 - t)
    return np.clip(c, 0, 255).astype(np.uint8)
def poly(pts, w, h, grow=0):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.round(np.array(pts, float) * (w / 1360, h / 765) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.dilate(m, np.ones((grow * 2 + 1,) * 2, np.uint8)) if grow else m
if sys.argv[1] == 'scenes':
    rd = lambda n: cv2.imread(str(here / f'source/{n}.jpg')); sm = lambda a, w: cv2.resize(a, (w, round(w * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA)
    for n in ('arcade', 'screen', 'pool'): put(n + '.webp', sm(rd(n), 2560), 80)
    MW, MH = 1360, 765; flip = lambda P: [(1360 - x, y) for x, y in P]
    # the square: the building with the screen | the two rows of houses | what stands behind them
    B = [(356, 560), (356, 200), (365, 196), (364, 190), (404, 190), (392, 188), (368, 151), (368, 146), (451, 144), (451, 129), (909, 129), (909, 144), (991, 146), (991, 151), (970, 188), (957, 190), (996, 190), (996, 196), (1004, 200), (1004, 560)]
    L = [(-5, 562), (-5, 186), (18, 194), (30, 199), (98, 232), (104, 229), (140, 231), (142, 250), (164, 251), (186, 262), (208, 292), (229, 300), (230, 562)]; R = [(1365, 562), (1365, 192), (1318, 210), (1300, 212), (1282, 224), (1268, 228), (1232, 229), (1230, 240), (1196, 262), (1168, 276), (1150, 300), (1136, 322), (1134, 562)]
    F = [(228, 562), (160, 250), (160, 218), (246, 205), (246, 176), (316, 176), (358, 204), (358, 562)]; G = [(1000, 562), (1000, 330), (1020, 320), (1020, 278), (1054, 262), (1056, 234), (1119, 234), (1119, 300), (1160, 300), (1136, 562)]
    m = np.dstack([poly(F, MW, MH, 2) | poly(G, MW, MH, 2), poly(L, MW, MH, 2) | poly(R, MW, MH, 2), poly(B, MW, MH, 2)]); cv2.imencode('.webp', cv2.GaussianBlur(m, (0, 0), .8), [cv2.IMWRITE_WEBP_QUALITY, 101])[1].tofile(out / 'screen-mask.webp'); a = sm(rd('screen'), 1360)
    # right up to the roofs the sky is the one of the photo itself, so no line can show where the two meet; behind the houses it goes on softly
    hard = (poly(F, MW, MH) | poly(G, MW, MH) | poly(L, MW, MH) | poly(R, MW, MH) | poly(B, MW, MH)) > 0; hole = cv2.dilate(hard.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; hole[540:] = True; src = cv2.dilate(hole.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0; soft = cv2.GaussianBlur(fill(a, src), (0, 0), 9); d = np.clip(cv2.distanceTransform(hole.astype(np.uint8), cv2.DIST_L2, 5) / 10., 0, 1)[..., None]; near = fill(a, hole); put('screen-sky.webp', (near * (1 - d) + soft * d).astype(np.uint8), 88)
    # the roof: the two gardens with their walls | the lit edge of the pool | the city goes on behind them
    T = [(-5, 530), (-5, 190), (20, 196), (60, 200), (100, 232), (112, 268), (112, 296), (140, 292), (190, 296), (212, 330), (222, 368), (232, 396), (270, 399), (270, 462), (224, 472), (200, 490)]; U = [(1365, 530), (1365, 205), (1330, 205), (1296, 222), (1240, 262), (1232, 300), (1200, 292), (1160, 300), (1140, 340), (1138, 372), (1150, 394), (1092, 397), (1090, 462), (1138, 472), (1160, 490)]
    E = [(216, 496), (216, 464), (1144, 464), (1144, 496)]; G = poly(T, MW, MH, 1) | poly(U, MW, MH, 1); soft = np.clip(cv2.GaussianBlur(G, (0, 0), 11).astype(np.float32) * 2 - 255, 0, 255); k = np.clip((np.arange(MH)[:, None] - 372) / 22., 0, 1); m = np.dstack([np.zeros((MH, MW), np.uint8), poly(E, MW, MH), (soft * (1 - k) + G * k).astype(np.uint8)]); cv2.imencode('.webp', cv2.GaussianBlur(m, (0, 0), .8), [cv2.IMWRITE_WEBP_QUALITY, 101])[1].tofile(out / 'pool-mask.webp')
    a = rd('pool'); h, w = a.shape[:2]; k = w / 1360; y1 = int(462 * k); x0, x1 = int(274 * k), int(1088 * k); far = a.copy(); s0 = int(.430 * w); far[:, :x0] = a[:, s0:s0 + x0][:, ::-1]; far[:, x1:] = a[:, s0:s0 + w - x1]; # low houses, no tower twice; above them the photo's own sky
    tree = cv2.dilate(poly(T, w, h, 14) | poly(U, w, h, 14), np.ones((3, 3), np.uint8)) > 0; up = cv2.GaussianBlur(fill(a, tree), (0, 0), 14); z = np.clip((np.arange(h)[:, None, None] / k - 262) / 34., 0, 1); far = (up * (1 - z) + far * z).astype(np.uint8)
    far[y1:] = far[2 * y1 - h:y1][::-1]
    seam = np.zeros((h, w), np.float32); seam[:y1, :x0] = 1; seam[:y1, x1:] = 1; keep = poly(T, w, h, 14) | poly(U, w, h, 14); keep = cv2.GaussianBlur(keep, (0, 0), 10).astype(np.float32)[..., None] / 255; top = a * (1 - keep) + far * keep; far[:y1] = top[:y1].astype(np.uint8); put('pool-far.webp', sm(far[:int(560 * k)], 2048), 78)
if sys.argv[1] == 'films':
    P = Path(sys.argv[2]); run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True); enc = ['-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-g', '48']
    jobs = [['-i', app, '-vf', 'fps=24,scale=640:800:flags=lanczos', *enc, '-crf', '23', out / 'flat.mp4'], ['-i', reel, '-t', '58', '-vf', 'fps=24,scale=1024:576:flags=lanczos', *enc, '-crf', '25', out / 'reel.mp4'],
        ['-i', reel, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-crf', '26', '-c:a', 'aac', '-b:a', '112k', out / 'showreel.mp4']]
    N = 134; X = 12; pic = lambda n: ['-framerate', '24', '-i', P / (n + '%03d.png')]
    # four pictures of the same moment in one film; its end flows into its beginning
    g = f"[3:v]trim=start=4.4:duration={N / 24:.4f},setpts=PTS-STARTPTS,fps=24,scale=800:600:flags=lanczos,setpts=N/24/TB[f];[0:v]setsar=1[w];[1:v]setsar=1[c];[2:v]setsar=1[l];[f]setsar=1[f1];[w][c]hstack[a];[l][f1]hstack[b];[a][b]vstack,split[u][v];[u]trim=start_frame={X}:end_frame={N},setpts=PTS-STARTPTS[m];[v]trim=start_frame=0:end_frame={X},setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration={X / 24}:offset={(N - 2 * X) / 24:.4f}[o]"
    jobs.append([*pic('wire'), *pic('clay'), *pic('light'), '-i', film, '-filter_complex', g, '-map', '[o]', '-r', '24', *enc, '-crf', '22', out / 'steps.mp4'])
    for p in [subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-threads', '2', *map(str, j)]) for j in jobs]: p.wait()
    c = cv2.VideoCapture(str(app)); n = int(c.get(7)); fr = []
    for i in range(24): c.set(1, int((i + .5) * n / 24)); fr.append(cv2.resize(c.read()[1], (320, 400), interpolation=cv2.INTER_AREA))
    put('flat.webp', np.vstack([np.hstack(fr[r * 6:r * 6 + 6]) for r in range(4)]), 82)
    for f, t in (('flat', 2), ('steps', 3), ('reel', 33)): c = cv2.VideoCapture(str(out / (f + '.mp4'))); c.set(0, t * 1000); put(f + '-still.webp', c.read()[1], 78)
    for f in ('flat', 'steps', 'reel', 'showreel'): print(f, (out / (f + '.mp4')).stat().st_size, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(out / (f + '.mp4'))], capture_output=True, text=True).stdout.strip())
if sys.argv[1] in ('desk', 'screens'):
    from PIL import Image, ImageDraw, ImageFont; from fontTools.ttLib import TTFont
    face = re.findall(r'font-family:(\w+);src:url\(data:font/woff2;base64,([^)]+)\)', (root / 'css/fonts.css').read_text('utf-8')); ttf = {}
    for n, b in face: t = TTFont(io.BytesIO(base64.b64decode(b))); t.flavor = None; o = io.BytesIO(); t.save(o); ttf[n] = o.getvalue()
    F = lambda n, s: ImageFont.truetype(io.BytesIO(ttf[n]), s); bgr = lambda im: cv2.cvtColor(np.array(im.convert('RGB')), cv2.COLOR_RGB2BGR)
if sys.argv[1] == 'desk':
    # the showreel as it lies on the editing desk: its real cuts, its real sound
    W, H, T, X0, X1, Z = 1700, 330, 58., 96, 1684, 2; g = (X1 - X0) / T; im = Image.new('RGB', (W * Z, H * Z), (11, 14, 22)); d = ImageDraw.Draw(im); f1, f2, f3 = F('Hammersmith', 19 * Z), F('Hammersmith', 17 * Z), F('Hammersmith', 20 * Z); gold = (232, 190, 118)
    CUT = [(0, 'Not enough', 0), (4, 'People', 0), (8, 'Ideas', 0), (10, 'Brand', 0), (13, 'Sheak Fahad', 1), (20, '4+ years', 0), (25, '2,000+ works', 0), (32, 'Social posts', 2), (34, 'Banners', 2), (36, 'Carousels', 2), (38, 'Product', 2), (39, 'Identity', 2), (40, 'Marketing', 2), (42.3, 'UI/UX design', 1), (46, 'Website', 1), (47, 'App', 1), (48, 'Dashboard', 1), (49.6, 'User flow', 3), (52, 'Design system', 3), (54, 'Experiences', 3), (58, '', 0)]; ink = [(52, 66, 150), (64, 92, 226), (118, 96, 208), (28, 150, 168)]
    R = lambda a, **k: d.rounded_rectangle([v * Z for v in a], **{**k, 'radius': k.get('radius', 6) * Z}); x = lambda t: X0 + t * g
    for y0, y1 in ((44, 80), (88, 158), (166, 228), (236, 320)): R((X0, y0, X1, y1), fill=(17, 21, 32), radius=5)
    for t in range(0, 59):
        big = t % 5 == 0; d.line([x(t) * Z, (24 if big else 32) * Z, x(t) * Z, 39 * Z], fill=(150, 142, 126) if big else (70, 74, 86), width=Z)
        if big and t < 58: d.text(((x(t) + 6) * Z, 9 * Z), '00:%02d' % t, font=f2, fill=(176, 168, 152))
    for n, y in (('Titles', 62), ('Video', 123), ('Motion', 197), ('Sound', 278)): d.text((16 * Z, y * Z), n, font=f1, fill=(190, 184, 172), anchor='lm')
    cap = cv2.VideoCapture(str(out / 'reel.mp4')); pic = lambda t: (cap.set(0, t * 1000), cap.read()[1])[1]
    for (a, name, k), (b, *_) in zip(CUT, CUT[1:]):
        xa, xb = x(a) + 1.5, x(b) - 1.5; R((xa, 47, xb, 77), fill=ink[k]); s = d.textlength(name, f1) / Z
        if s < xb - xa - 14: d.text(((xa + 9) * Z, 62 * Z), name, font=f1, fill=(244, 244, 250), anchor='lm')
        w, h = xb - xa, 64; strip = Image.new('RGB', (round(w * Z), h * Z)); tw = h * 16 / 9; n = max(1, round(w / tw)); q = w / n
        for i in range(n): c = Image.fromarray(cv2.cvtColor(pic(min(a + (b - a) * (i + .62) / n, b - .2)), cv2.COLOR_BGR2RGB)); s2 = max(q / 1024, h / 576) * Z; c = c.resize((round(1024 * s2) + 1, round(576 * s2) + 1), Image.LANCZOS); ox = (c.width - q * Z) * .56; strip.paste(c.crop((int(ox), 0, int(ox + q * Z) + 1, h * Z)), (round(i * q * Z), 0))
        m = Image.new('L', strip.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, strip.width - 1, strip.height - 1], 6 * Z, fill=255); im.paste(strip, (round(xa * Z), 91 * Z), m); R((xa, 91, xb, 155), outline=(210, 180, 130), width=Z)
        # how each scene comes in and goes: fast away, soft landing
        y0, y1 = 220, 175; e = min(1.1, (b - a) * .42); P = []; 
        for i in range(25): u = i / 24; P.append(((x(a) + 4 + e * g * u) * Z, (y0 - (y0 - y1) * (1 - (1 - u) ** 3.2)) * Z))
        for i in range(25): u = i / 24; P.append(((x(b) - 4 - e * .55 * g * (1 - u)) * Z, (y1 + (y0 - y1) * u ** 2.6) * Z))
        d.line(P, fill=gold, width=round(1.7 * Z), joint='curve')
        for px, py in (P[0], P[24], P[25], P[-1]): r = 4.6 * Z; d.polygon([(px, py - r), (px + r, py), (px, py + r), (px - r, py)], fill=(255, 226, 170), outline=(60, 44, 20))
    raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(reel), '-t', '58', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float); N = int((X1 - X0) / 4); v = np.array([np.sqrt((c ** 2).mean()) for c in np.array_split(raw, N)]); v = (v / np.percentile(v, 99)).clip(0, 1) ** .75
    for i, a in enumerate(v): px = X0 + (i + .5) * 4; hh = 2 + a * 38; R((px - 1.3, 278 - hh, px + 1.3, 278 + hh), fill=tuple(int(c * (.55 + .45 * a)) for c in gold), radius=1.3)
    put('desk.webp', bgr(im), 84)
if sys.argv[1] == 'screens':
    B = Path(sys.argv[2]); rd = lambda n: cv2.imread(str(B / (n + '.webp')))
    # the phones: [picture, left, right, top, bottom of the glass]
    P = [('uni4', 58, 381, 1408, 2125), ('uni5', 106, 421, 398, 1099), ('paws2', 28, 423, 1189, 2044), ('rest3', 515, 883, 56, 896), ('sffood1', 555, 865, 135, 873)]; o = []
    for n, a, b, c, e in P: im = rd(n); im = np.vstack([im[c:784], im[813:e]]) if n == 'sffood1' else im[c:e]; o.append(cv2.resize(im[:, a:b], (408, 884), interpolation=cv2.INTER_CUBIC))
    put('phones.webp', np.hstack(o), 86)
    for n, f, w in (('pos2', 'desktop', 1400), ('isl2', 'tablet', 1100)): a = rd(n); put(f + '.webp', cv2.resize(a, (w, round(w * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA), 82)
