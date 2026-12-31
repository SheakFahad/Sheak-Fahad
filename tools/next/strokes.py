"""Turns pictures of lines into pen strokes: thin(mask), trace(skeleton) -> list of [(x, y), ..]."""
import cv2, numpy as np
def thin(m):
    m = np.pad((m > 0).astype(np.uint8), 1)
    while True:
        gone = 0
        for step in (0, 1):
            p = [np.roll(m, s, (0, 1)) for s in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            B = sum(x.astype(int) for x in p); A = sum(((p[i] == 0) & (p[(i + 1) % 8] == 1)).astype(int) for i in range(8))
            a, b = ((p[0] & p[2] & p[4]), (p[2] & p[4] & p[6])) if not step else ((p[0] & p[2] & p[6]), (p[0] & p[4] & p[6]))
            k = (m == 1) & (B >= 2) & (B <= 6) & (A == 1) & (a == 0) & (b == 0); gone += int(k.sum()); m[k] = 0
        if not gone: return m[1:-1, 1:-1]
N8 = [(-1, 0), (0, -1), (0, 1), (1, 0), (-1, -1), (-1, 1), (1, -1), (1, 1)]
def trace(sk, least=6, start=None):
    pts = set(map(tuple, np.argwhere(sk))); deg = lambda p: sum((p[0] + a, p[1] + b) in pts for a, b in N8); ends = {p for p in pts if deg(p) == 1}; left = set(pts); out = []; key = start or (lambda p: (p[1], p[0]))
    while left:
        e = [p for p in left if p in ends]; p = min(e or left, key=key); left.discard(p); path = [p]; d = np.zeros(2)
        while True:
            nb = [(p[0] + a, p[1] + b) for a, b in N8 if (p[0] + a, p[1] + b) in left]
            if not nb: break
            n = max(nb, key=lambda q: float(np.dot(np.subtract(q, p) / np.hypot(*np.subtract(q, p)), d))); left.discard(n); path.append(n); u = np.subtract(path[-1], path[max(0, len(path) - 7)]).astype(float); d = u / (np.hypot(*u) + 1e-6); p = n
        if len(path) >= least: out.append([(q[1], q[0]) for q in path])
    return out
def smooth(path, tol, s=2.0):
    a = np.array(path, float)
    if len(a) > 6:
        n = int(3 * s); q = np.concatenate([np.repeat(a[:1], n, 0), a, np.repeat(a[-1:], n, 0)]); k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); k /= k.sum(); b = np.stack([np.convolve(q[:, i], k, 'valid') for i in (0, 1)], 1); b[0] = a[0]; b[-1] = a[-1]; a = b
    return cv2.approxPolyDP(a.astype(np.float32).reshape(-1, 1, 2), tol, False).reshape(-1, 2)
