"""The building with his posters in its windows: python posters.py [look.jpg]
site/img/work/facade.webp: the building (source/facade.jpg, made in Flow); wall.webp: all forty windows in one picture, 8 x 5; 01.webp ...: every poster large, for the gallery; site/js/posters-data.js: where the windows are and what hangs in them"""
import sys, json, cv2, numpy as np
from pathlib import Path
here = Path(__file__).parent; root = here.parent.parent / 'site'; out = root / 'img/work'; out.mkdir(exist_ok=True); G = Path(r'C:\Users\Expert It Park\Music\graphic-design'); J = G / 'jobs'; F = Path(r'C:\Users\Expert It Park\Music\Fahad pr'); E1 = 'allsheba-ai-eng-l1-'; X = 'export'
A = lambda d, f: J / (E1 + d) / X / ('AllSheba-AI-Engineering-L1-' + f); N = lambda d, f: J / ('allsheba-new-year-2027-' + d) / X / ('AllSheba-' + f)
W = [  # from left to right, from the top floor down
 (N('notun-shopno', 'Notun-Bochor-Notun-Shopno-2027-1600x1200.jpg'), 'New year, grown from leaves'), (F / 'Extra - Rerouting map.png', 'Rerouting, a life as a map'), (J / 'allsheba-bijoy-dibosh-greeting' / X / 'AllSheba-Bijoy-Dibosh-Shubhechha-v4-Potaka-55-1600x1200.jpg', 'Victory Day, 55 years'), (N('web-slider', 'New-Year-2027-Web-Slider-v14-Shopner-Ghuri-1600x864.jpg'), 'Kites of 2027, web banner'), (J / 'allsheba-ai-course-poster' / X / 'AllSheba-AI-Course-FB-v3-kite-1080x1350.png', 'AI in your hand, the kite'), (A('first-class-tonight', 'First-Class-Tonight-v3-Dinner-1600x1200.jpg'), 'First class tonight, dinner'), (A('last-2-days', '76-Off-Last-2-Days-v4-train.jpg'), 'Last two days, the night train'), ('logo', G / 'brand/allsheba/logo/allsheba-logo-transparent.png', 'All Sheba Limited'),
 (J / 'allsheba-nodir-chithi' / X / 'Nodir-Chithi-Thumbnail-1920x1080.jpg', 'A letter from the river'), (A('connect-2027', 'Connect-2027-11-January-1600x1200.jpg'), 'Connect 2027'), (F / 'Tea shop post images/3 letter.png', 'Tea shop, one letter'), (A('egiye-nin-2027', 'x'), 'One move ahead'), (F / 'Everyone has AI.png', 'Everyone has AI, no one has you'), (A('gift-2027', 'Sera-Upohar-2027-11-January-1600x1200.jpg'), 'The best gift'), (A('floor-27', 'Next-Floor-2027-1600x1200.jpg'), 'Next floor, 27'), (A('prothom-surjo-2027', 'Prothom-Surjo-2027-1600x1200.jpg'), 'First sun of 2027'),
 (F / '9 versions later.png', 'Nine versions later'), (J / 'allsheba-victory-day-offer' / X / 'AllSheba-Bijoyer-Mash-AI-Offer-Shapla-1600x1200.jpg', 'Water lily at dusk'), (A('ai-mode-on-2027', 'AI-Mode-On-2027-11-January-1600x1200.jpg'), 'AI mode on'), (N('nakshi-kantha', 'New-Year-2027-Nakshi-Kantha-1600x1200.jpg'), 'Torn dreams can be sewn, nakshi kantha'), (A('egiye-nin-2027', 'Egiye-Nin-2027-1600x1200.jpg'), 'Step into 2027'), (F / 'Tea shop post images/2 rickshaw.png', 'Tea shop, rickshaw art'), (A('first-class-tonight', 'First-Class-Tonight-v4-Engine-Start-1600x1200.jpg'), 'Engine start'), (J / 'tesol-rampura-english-train' / X / 'TESOL-Kids-Center-Rampura-English-Train-1600x1200.jpg', 'The English train'),
 ('logo', root / 'img/logos/tesol.svg', 'TESOL Bangladesh'), (A('first-class-tonight', 'First-Class-Tonight-v2-Boarding-Pass-1600x1200.jpg'), 'Boarding pass'), (F / 'Tea shop post images/1 minimal.png', 'Tea shop, one cup'), (N('alo-chhorak', 'Alo-Chhorak-2027-1600x1200.jpg'), 'Let there be light, 2027'), (J / 'allsheba-digital-marketing-batch' / X / 'AllSheba-Digital-Marketing-Brishti-1600x1200.png', 'Rain under the roof'), (F / '8 design words.png', 'Eight design words that explain themselves'), (A('new-year-2027', 'New-Year-60-Off-11-January-1600x1200.jpg'), 'The missing piece'), (F / 'New Year 1 - 2026 at 1 percent.png', '2026 is at 1%'),
 (A('last-1-day', '76-Off-Last-1-Day-Hourglass.jpg'), 'Last day, the hourglass'), (F / 'Five layers.png', 'One screen, five layers'), (N('shat-ronger-cha', 'Notun-Bochorer-Shubhechha-2027-1600x1200.jpg'), 'Tea in seven colours'), (N('web-slider', 'New-Year-2027-Web-Slider-v8-Gold-Clock-1600x864.jpg'), 'Golden clock, web banner'), (F / 'Tea shop post images/4 night.png', 'Tea shop at night'), (J / 'allsheba-bijoy-dibosh-greeting' / X / 'AllSheba-Bijoy-Dibosh-Shubhechha-v2-Golap-1600x1200.jpg', 'A rose for Victory Day'), (A('last-2-days', '76-Off-Last-2-Days-v3-sunset.jpg'), 'Last two days, sunset'), ('logo', J / 'apon-partnership-meet/source/apon_logo_transparent.png', 'Apon')]
W[11] = (A('ek-ghor-egiye-2027', 'Ek-Ghor-Egiye-2027-1600x1200.jpg'), 'One move ahead')
def rd(p):
    p = Path(p)
    if p.suffix == '.svg':
        from playwright.sync_api import sync_playwright
        with sync_playwright() as q: b = q.chromium.launch(channel='msedge', headless=True); g = b.new_page(viewport=dict(width=1200, height=900)); g.set_content(f'<body style="margin:0;background:transparent"><img style="width:1100px" src="data:image/svg+xml;base64,{__import__("base64").b64encode(p.read_bytes()).decode()}">'); g.wait_for_timeout(300); d = g.locator('img').screenshot(omit_background=True); b.close(); return cv2.imdecode(np.frombuffer(d, np.uint8), cv2.IMREAD_UNCHANGED)
    im = cv2.imdecode(np.fromfile(p, np.uint8), cv2.IMREAD_UNCHANGED); assert im is not None, p; return im if im.ndim == 3 else cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
fit = lambda im, w, h: cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA if w < im.shape[1] else cv2.INTER_CUBIC); TW, TH = 512, 384
def wall(c=(150, 196, 236), dark=1.):  # a plastered wall with a warm lamp above
    y, x = np.mgrid[0:TH, 0:TW].astype(np.float32); d = ((x / TW - .5) / .62) ** 2 + ((y / TH - .05) / .95) ** 2; k = (.34 + .66 * np.exp(-d * 1.25)) * dark; return np.clip(k[..., None] * np.array(c, np.float32), 0, 255)
def hang(t, im, hh):  # a sheet on the wall with its shade
    h = round(TH * hh); w = round(h * im.shape[1] / im.shape[0]); x, y = (TW - w) // 2, (TH - h) // 2; s = np.zeros((TH, TW), np.float32); s[y + 7:min(TH, y + h + 9), x - 2:x + w + 2] = 1; s = cv2.GaussianBlur(s, (0, 0), 7); t = t * (1 - .62 * s[..., None]); t[y:y + h, x:x + w] = fit(im[..., :3], w, h); return t
def main():
    wallp = np.zeros((TH * 5, TW * 8, 3), np.uint8); L = []
    for i, w in enumerate(W):
        if w[0] == 'logo':
            im = rd(w[1]).astype(np.float32); ys, xs = np.where(im[..., 3] > 20); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; t = np.clip(wall((246, 250, 252)) * 1.10 + 12, 0, 255); k = min(TW * .72 / im.shape[1], TH * .56 / im.shape[0]); q = fit(im, round(im.shape[1] * k), round(im.shape[0] * k)); y, x = (TH - q.shape[0]) // 2, (TW - q.shape[1]) // 2; a = q[..., 3:] / 255; t[y:y + q.shape[0], x:x + q.shape[1]] = q[..., :3] * a + t[y:y + q.shape[0], x:x + q.shape[1]] * (1 - a); L.append(dict(name=w[2], logo=1))
            big = None
        else:
            im = rd(w[0]); r = im.shape[1] / im.shape[0]; t = fit(im[..., :3], TW, TH).astype(np.float32) if abs(r - TW / TH) < .03 else hang(wall(), im, .93 if r < 1 else .94 * (TW / TH) / r); hh = min(1400, round(1400 / max(r, 1))); big = fit(im[..., :3], round(hh * r), hh) if im.shape[0] > hh else im[..., :3]; L.append(dict(name=w[1], file=f'img/work/{i + 1:02d}.webp', w=big.shape[1], h=big.shape[0])); cv2.imencode('.webp', big, [cv2.IMWRITE_WEBP_QUALITY, 80])[1].tofile(out / f'{i + 1:02d}.webp')
        wallp[i // 8 * TH:(i // 8 + 1) * TH, i % 8 * TW:(i % 8 + 1) * TW] = t.round().clip(0, 255).astype(np.uint8)
    cv2.imencode('.webp', wallp, [cv2.IMWRITE_WEBP_QUALITY, 82])[1].tofile(out / 'wall.webp')
    f = cv2.imread(str(here / 'source/facade.jpg')); H, Wd = f.shape[:2]; g = cv2.GaussianBlur(f, (0, 0), 1).astype(np.float32).mean(2); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0) / 4; gy = cv2.Sobel(g, cv2.CV_32F, 0, 1) / 4; R = []
    for j in range(5):
        for i in range(8):  # the bright bronze frame: its inner edge on every side
            x0, x1, y0, y1 = (v * 1.7 for v in (46 + 197.7 * i, 170 + 197.7 * i, (137, 283, 427, 570, 712)[j], (229, 373, 517, 660, 803)[j])); m = slice(int(y0 + 30), int(y1 - 30)); n = slice(int(x0 + 40), int(x1 - 40)); pick = lambda a, o, s: o + int(np.argmax(a * s))
            # dark glass begins where the frame ends: bright to dark going in
            l = pick(gx[m, int(x0 - 6):int(x0 + 20)].mean(0), int(x0 - 6), -1); r = pick(gx[m, int(x1 - 20):int(x1 + 6)].mean(0), int(x1 - 20), 1); t = pick(gy[int(y0 - 6):int(y0 + 20), n].mean(1), int(y0 - 6), -1); b = pick(gy[int(y1 - 20):int(y1 + 6), n].mean(1), int(y1 - 20), 1); R.append([l, t, r, b])
    R = np.array(R, float); q = R.reshape(5, 8, 4)
    for k in (0, 2): q[..., k] = np.median(q[..., k], 0)[None]
    for k in (1, 3): q[..., k] = np.median(q[..., k], 1)[:, None]
    print(np.round(q[0, :, (0, 2)]), np.round(q[:, 0, (1, 3)])); cv2.imencode('.webp', f, [cv2.IMWRITE_WEBP_QUALITY, 84])[1].tofile(out / 'facade.webp')
    data = dict(w=Wd, h=H, x=[[round(float(v), 1) for v in q[0, i, (0, 2)]] for i in range(8)], y=[[round(float(v), 1) for v in q[j, 0, (1, 3)]] for j in range(5)], list=L); (root / 'js/posters-data.js').write_text('/* made by tools/next/posters.py: the windows of the building and what hangs in them */\nwindow.POSTERS = ' + json.dumps(data, ensure_ascii=False) + ';\n', 'utf-8')
    print('wall', (out / 'wall.webp').stat().st_size, 'facade', (out / 'facade.webp').stat().st_size, 'all', sum(p.stat().st_size for p in out.iterdir()))
    if len(sys.argv) > 1:
        v = np.clip((f / 255.) ** .6 * 255, 0, 255).astype(np.uint8)
        for a in q.reshape(-1, 4).astype(int): cv2.rectangle(v, tuple(a[:2]), tuple(a[2:]), (0, 255, 0), 2)
        cv2.imwrite(sys.argv[1], np.vstack([fit(v, 1600, 900), fit(wallp, 1600, 750)]))
main()
