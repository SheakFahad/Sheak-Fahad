"""The question the pen writes, as single strokes -> prints how it looks."""
import sys, json, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from strokes import thin, trace, smooth
def pen(m):
    n, lab, stat, mid = cv2.connectedComponentsWithStats(m.astype(np.uint8)); out = []
    for i in range(1, n):  # dots become a small ring, everything else its middle line
        x, y, w, h, area = stat[i]
        if max(w, h) < 40: out.append([(mid[i][0] + 7 * np.cos(a), mid[i][1] + 7 * np.sin(a)) for a in np.linspace(0, 7, 12)])
        else: out += [[(p[0] + x - 3, p[1] + y - 3) for p in l] for l in trace(thin(np.pad(lab[y:y + h, x:x + w] == i, 3)), 5)]
    return out
def words(font, lines, size=260):
    f = ImageFont.truetype('C:/Windows/Fonts/' + font, size); out = []; y = 0; wide = [f.getlength(l) for l in lines]
    for l, w in zip(lines, wide):
        x = (max(wide) - w) / 2
        for i, ch in enumerate(l):
            if ch != ' ':
                im = Image.new('L', (size * 2, size * 2)); ImageDraw.Draw(im).text((size // 2, size // 3), ch, font=f, fill=255); st = pen(np.array(im) > 110); st.sort(key=lambda s: (len(s) < 40, min(p[0] for p in s)))
                for s in st: out.append([(float(a) + x - size // 2, float(b) + y - size // 3) for a, b in smooth(s, 0.5, 3)])
            x = (max(wide) - w) / 2 + f.getlength(l[:i + 1])
        y += size * 0.98
    a = np.concatenate([np.array(s) for s in out]); lo, hi = a.min(0), a.max(0); return [[((p[0] - lo[0]) / (hi[0] - lo[0]), (p[1] - lo[1]) / (hi[1] - lo[1])) for p in s] for s in out], (hi[0] - lo[0]) / (hi[1] - lo[1])
