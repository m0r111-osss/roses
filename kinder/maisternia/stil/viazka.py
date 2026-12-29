"""viazka.py: висота, колір і шорсткість в'язки для однієї поверхні. Петлі справжні: у кожному ряду стільки, скільки вміщається по колу, тому біля верхівки їх менше, а не вужчі"""
import numpy as np
TAU = 2 * np.pi
def lengths(P, nu, nv):
    """довжина кола в кожному ряді сітки й пройдений шлях уздовж v"""
    G = P.reshape(nv + 1, nu + 1, 3); ring = np.linalg.norm(np.diff(G, axis=1), axis=2).sum(1); side = np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1); return ring, np.concatenate([[0], np.cumsum(side)])
def rnd(a, b, s=0):
    x = np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return x - np.floor(x)
def fbm(x, y, s=0):
    o = 0; k = .5
    for i in range(4):
        X, Y = np.floor(x), np.floor(y); f, g = x - X, y - Y; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); o = o + k * ((rnd(X, Y, s) * (1 - f) + rnd(X + 1, Y, s) * f) * (1 - g) + (rnd(X, Y + 1, s) * (1 - f) + rnd(X + 1, Y + 1, s) * f) * g); x, y, k = x * 2.03 + 5, y * 2.03 + 9, k / 2
    return o
def surface(s, W, H):
    """-> висота (в одиницях іграшки), множник кольору, шорсткість, фізичні розміри текселя (dx на рядок, dy на рядок)"""
    P = np.asarray(s['P'], float).reshape(-1, 3); nu, nv, mat, sh = s['nu'], s['nv'], int(round(s['mat'])), s['shine']; ring, way = lengths(P, nu, nv)
    u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H; L = np.interp(v * nv, np.arange(nv + 1), ring); S = np.interp(v * nv, np.arange(nv + 1), way); dy = np.maximum(np.gradient(S), 1e-6); dx = np.maximum(L, .01) / W
    U, _ = np.meshgrid(u, v); Lm = L[:, None]; Sm = S[:, None]; h = np.zeros((H, W)); tone = np.ones((H, W)); rough = np.full((H, W), .92); big = max(ring.max(), 1e-3)
    if mat in (0, 1) and way[-1] > .16 and big > .2:
        ch, cw = (.100, .122) if mat == 0 else (.105, .140); rows = max(2, round(way[-1] / ch)); ch = way[-1] / rows; hl, hw, lean, off = (.081, .0415, .52, .030) if mat == 0 else (.088, .041, .58, .033); amp = .030 if mat == 0 else .034
        y = Sm / ch; r0 = np.floor(y); best = np.full((H, W), -1.); sid = np.zeros((H, W)); ply = np.zeros((H, W)); full = max(3, round(big / cw))
        for dr in (-1, 0, 1):
            r = r0 + dr; Lr = np.interp((np.clip(r, 0, rows - 1) + .5) * ch, way, ring); n = np.maximum(3, np.round(Lr / cw)) if mat == 0 else np.where(Lr > .52 * big, full, np.maximum(3, np.round(full / 2))); ok = (r >= 0) & (r < rows); gx = U * n + (.5 * (r % 2) if mat == 0 else 0); px = Lm / n
            for dc in (-1, 0, 1):
                c = np.floor(gx) + dc; X = (gx - c - .5) * px; Y = Sm - (r + .5) * ch; k = np.mod(c, n); a = rnd(k, r + 0 * k, 1) - .5; q = np.minimum(1, px / cw)
                for side in (-1, 1):
                    x_ = X - side * off * q; an = side * (lean + .10 * a); t = x_ * np.sin(an) + Y * np.cos(an); w = (x_ * np.cos(an) - Y * np.sin(an)) / np.maximum(q, .3); e = 1 - (t / hl) ** 2 - (w / hw) ** 2; z = np.where(ok, np.sqrt(np.maximum(e, 0)) * (1 + .12 * a) - .10 * (side > 0), -1.); m = z > best; best = np.where(m, z, best); sid = np.where(m, k * 7.3 + r * 3.1 + side, sid); ply = np.where(m, np.cos(TAU * (t / .0265 + side * w / .034 * .55)), ply)
        z = np.clip(best, 0, 1.1); h = amp * (z + .13 * ply * np.minimum(1, z * 1.6)); fz = fbm(U * Lm * 60, Sm * 60, 3) - .47; h = h + .0022 * fz
        tone = (.60 + .46 * z ** .70) * (1 + .055 * ply * z) * (1 + .10 * (rnd(sid, sid * 0 + 2) - .5)) * (1 + .16 * fz); rough = np.full((H, W), .95)
    elif mat == 4:
        f = fbm(U * Lm * 22, Sm * 22, 5); h = .030 * f; tone = .62 + .75 * f; rough = np.full((H, W), .97)
    elif mat == 2:
        g = fbm(U * Lm * 5, Sm * 34, 7); tone = .78 + .42 * g; h = .004 * g; rough = np.full((H, W), .6)
    elif mat == 10:  # клубок: шари нитки, намотані навхрест
        a, b = U * Lm, Sm; lay = np.floor(fbm(a * 2.2 + 3, b * 2.2, 11) * 7); an = lay * 1.9 + .4; y = (a * np.sin(an) + b * np.cos(an)) / .058; f = np.mod(y, 1) - .5; z = np.sqrt(np.maximum(0, 1 - 4 * f * f)); tw = np.cos(TAU * ((a * np.cos(an) - b * np.sin(an)) / .035 + f * .8)); h = .020 * z + .003 * tw * z; tone = (.52 + .50 * z ** .8) * (1 + .09 * tw); rough = np.full((H, W), .95)
    elif mat == 12:  # сніг
        f = fbm(U * Lm * 9, Sm * 9, 13); h = .030 * f; tone = .90 + .14 * f; rough = np.full((H, W), .72)
    elif mat == 6:  # дощечки діжки: волокно вздовж
        g = fbm(U * Lm * 24, Sm * 2.4, 17); tone = .82 + .34 * g; h = .004 * g; rough = np.full((H, W), .64)
    elif mat == 8:  # шкірка мандаринки: дрібні пори
        f = fbm(U * Lm * 46, Sm * 46, 19); e = np.clip((f - .50) * 6, 0, 1); h = -.006 * e; tone = 1 - .14 * e; rough = np.full((H, W), .40)
    elif sh < 0: rough = np.full((H, W), .5)
    elif mat in (0, 1): f = fbm(U * Lm * 55, Sm * 55, 3) - .47; tone = 1 + .22 * f; h = .004 * f; rough = np.full((H, W), .93)
    else: rough = np.full((H, W), float(np.interp(sh, [.28, .6, 1.4, 2.2], [.55, .36, .18, .05])))
    return h, tone, rough, dx, dy
def normals(h, dx, dy):
    """нахил по кроку текселя; по u поверхня замкнена"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * dx[:, None]); gy = np.gradient(h, axis=0) / dy[:, None]; n = np.stack([-gx, -gy, np.ones_like(h)], -1); n[..., :2] = np.clip(n[..., :2], -2.2, 2.2); return n / np.linalg.norm(n, axis=2, keepdims=True)
