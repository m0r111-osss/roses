"""Ліпить бюст і пакує його в ../bust.js: python3 sculpt.py [тека для перегляду]
Обличчя: canonical_face_model з Google MediaPipe (Apache License 2.0), трохи змінене; ліцензія поруч. Решта (череп, волосся, шия,
плечі, тканина) задана формулами відстані. Одиниці: сантиметри, y вгору, z до глядача."""
import numpy as np, io, base64, igl, trimesh, fast_simplification, sys, os, time
from skimage import measure
here = os.path.dirname(os.path.abspath(__file__)); t0 = time.time()
V, F = [], []
for l in open(here + '/face.obj'):
    s = l.split()
    if s and s[0] == 'v': V.append([float(x) for x in s[1:4]])
    if s and s[0] == 'f': F.append([int(x.split('/')[0]) - 1 for x in s[1:4]])
V, F = np.array(V), np.array(F)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

# --- риси: важчі повіки, повніші губи, тонша нижня щелепа
UP = {1: [246, 161, 160, 159, 158, 157, 173], -1: [466, 388, 387, 386, 385, 384, 398]}
LO = {1: [7, 163, 144, 145, 153, 154, 155], -1: [249, 390, 373, 374, 380, 381, 382]}
eyes = []
for s, (a, b) in {1: (33, 133), -1: (263, 362)}.items():
    gap = V[UP[s]] - V[LO[s]]; low = V[LO[s]].copy()
    V[UP[s]] = low + gap * .42
    eyes.append((V[a] + V[b]) / 2)
m = np.exp(-((V[:, 0] / 3.2) ** 2 + ((V[:, 1] + 4.35) / 1.5) ** 2))
V[:, 1] += m * (V[:, 1] + 4.3) * .16; V[:, 2] += m * .22
jaw = smooth(-2.5, -8.5, V[:, 1]); V[:, 0] *= 1 - .09 * jaw
nose = np.exp(-((V[:, 1] + 1) / 2.6) ** 2) * smooth(4.2, 6, V[:, 2]); V[:, 0] *= 1 - .14 * nose
# --- замкнути маску: очі, рот і задня стінка
def loops(F):
    e = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): e[(a, b)] = 1
    nxt = {a: b for a, b in e if (b, a) not in e}; out = []
    while nxt:
        a = next(iter(nxt)); L = [a]; b = nxt.pop(a)
        while b != a and b in nxt: L.append(b); b = nxt.pop(b)
        out.append(L)
    return out
open_loops = sorted(loops(F), key=len, reverse=True); print('отвори', [len(l) for l in open_loops])
def cap(V, F, L, c):
    V = np.vstack([V, c]); k = len(V) - 1
    return V, np.vstack([F, [[L[(i + 1) % len(L)], L[i], k] for i in range(len(L))]])
S = trimesh.Trimesh(V, F, process=False)
Vs, Fs = igl.loop(V, F, 3)
for i, L in enumerate(sorted(loops(Fs), key=len, reverse=True)):
    c = Vs[L].mean(0)
    Vs, Fs = cap(Vs, Fs, L, [0, -1, -6.] if i == 0 else c - [0, 0, .75 if abs(c[0]) > 1 else .5])
print('маска', len(Vs), 'точок', round(time.time() - t0, 1))

# --- поле відстаней
h = .2; lo, hi = np.array([-23, -34, -19.]), np.array([23, 17, 12.])
n = ((hi - lo) / h).astype(int); ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
X, Y, Z = np.meshgrid(*ax, indexing='ij'); X, Y, Z = (a.astype(np.float32) for a in (X, Y, Z))
def rot(ax_, a): c, s = np.cos(a), np.sin(a); return {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax_]
D2 = np.pi / 180; HEAD = np.array(rot('y', 13 * D2)) @ np.array(rot('z', -7 * D2)) @ np.array(rot('x', 9 * D2)); PIV = np.array([0, -8, -4.])
q = np.stack([X - PIV[0], Y - PIV[1], Z - PIV[2]], -1) @ HEAD.astype(np.float32); x, y, z = (q[..., i] + PIV[i] for i in range(3)); del q
def ell(p, c, r): k0 = np.sqrt(sum(((p[i] - c[i]) / r[i]) ** 2 for i in range(3))); k1 = np.sqrt(sum(((p[i] - c[i]) / r[i] ** 2) ** 2 for i in range(3))) + 1e-6; return k0 * (k0 - 1) / k1
def cone(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / (d @ d), 0, 1)
    return np.sqrt(sum((p[i] - a[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
P, H = (X, Y, Z), (x, y, z)
face = np.full(X.shape, 9., np.float32); near = (abs(x) < 9.5) & (y > -11.5) & (y < 10.5) & (z > -5) & (z < 9.5)
pts = np.stack([x[near], y[near], z[near]], -1).astype(np.float64); sd = igl.signed_distance(pts, Vs, Fs, sign_type=igl.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER)[0]; face[near] = sd
print('обличчя', near.sum(), round(time.time() - t0, 1))
for e in eyes: # заплющені очі: опукла повіка, лінія вій, складка над нею
    sg = np.sign(e[0]); c = np.array([e[0] * .99, e[1] + .02, e[2] - .84]); dx, dy, dz = (x - c[0]) * sg, y - c[1], z - c[2]; d = np.sqrt(dx * dx + dy * dy + dz * dz); front = smooth(-.2, .6, dz)
    hollow = np.exp(-((dx / 1.9) ** 2 + ((dy - .25) / 1.15) ** 2)); face = np.where(near, face + .42 * hollow * front, face)
    w = np.clip(1 - (dx / 1.62) ** 2, 0, 1); lash = -.62 * w + .10 - .05 * dx; fold = .62 * w ** .8 + .06
    ball = d - 1.58 - .16 * np.exp(-((dy - lash - .13) / .12) ** 2) * smooth(0, .3, w) * front
    ball += .44 * np.exp(-((dy - lash + .10) / .13) ** 2) * smooth(0, .25, w) * front + .26 * np.exp(-((dy - fold) / .12) ** 2) * smooth(0, .3, w) * front
    face = smin(face, ball, .22)
skull = ell(H, (0, 4.3, -3.7), (7.35, 9.2, 8.6))
head = smin(face, skull, .9); head = smin(head, ell(H, (0, -3.2, -2.2), (6.0, 5.4, 5.4)), 1.6)
# волосся: проділ посередині, пасма хвилями йдуть назад
zh = np.interp(y, [-6, -4, -1, 2, 5, 7.4, 8.8, 9.8, 13], [-4.8, -3.4, -1.2, .1, 1.0, 1.6, 2, 2.5, 3]); yh = 9.3 - 6.2 * np.clip(abs(x) / 7, 0, 1.3) ** 2.4 + .25 * np.sin(abs(x) * 2.2); b = -smin(-(y - yh) * .75, -(zh - z), .8)
side = np.arctan2(abs(x), np.maximum(y - 1, .3) + 2.5); g = z - .42 * y + .75 * np.sin(side * 7.5 + .5 * z * .3) + .25 * np.sin(side * 15 + 1)
lock = np.abs(np.sin(g * 1.45)) ** .75 * .85 + np.abs(np.sin(g * 4.1 + side * 3)) * .22
part = 1 - .8 * np.exp(-(x / .5) ** 2) * smooth(5, 7, y)
hair = head - (-.55 + 1.35 * smooth(-.35, .75, b) + (.35 * smooth(.2, 3, b) + lock * smooth(-.1, 1.3, b)) * part * smooth(-6.5, -3.5, y)) # де волосся немає, шар ховається під шкіру
bun = np.sqrt(x ** 2 + (y - 4.5) ** 2 + (z + 14.2) ** 2) - 3.7 - .35 * np.abs(np.sin(np.arctan2(y - 4.5, x) * 4 + (z + 14) * 1.2))
head = smin(head, smin(hair, bun, 1.2), .12)
# шия, ключиці, плечі
PP = P; P = (X, Y - 2.6, Z)
neck = cone(P, (.3, -7, -4.2), (0, -21, -6), 4.6, 5.3)
for s in (-1, 1): neck = smin(neck, cone(P, (s * 5.2, -5, -5.5), (s * 1.3, -20.6, -.9), 1.15, .95), 1.6)
torso = ell(P, (0, -32.5, -7), (19.5, 12.4, 8.8)); torso = smin(torso, cone(P, (-15.5, -27, -7.5), (15.5, -27, -7.5), 5.2, 5.2), 3.5)
for s in (-1, 1): torso = smin(torso, cone(P, (s * 1.6, -21.7, .4), (s * 13.5, -20.4, -5.2), .62, .8), 1.5)
body = smin(neck, torso, 3.6)
body = smax(body, -(np.sqrt((X / 1.1) ** 2 + ((P[1] + 21.3) / 1.) ** 2 + ((Z - 1.9) / 1.) ** 2) - 1.05), 1.2)
# тканина через плече
u = X * .62 + Y * .78; w = .9 * np.sin(X * .21 + 1) + .5 * np.sin(Y * .4 + X * .1); fold = np.abs(np.sin((u + w) * .62)) ** 1.3 * 1.15 + .3 * np.abs(np.sin((u + w) * 1.7 + 1))
edge = -21.2 - .30 * X + .5 * np.sin(X * .5) - Y; cloth = body - (.25 + fold * .8) * smooth(-.4, 1.2, edge) + .4 * smooth(.4, -.6, edge)
body = smin(body, cloth, .15)
solid = smin(head, body, 1.3); solid = smax(solid, -(Y + 33.2), .2)
print('поле', round(time.time() - t0, 1))
v, f, _, _ = measure.marching_cubes(solid, 0, spacing=(h,) * 3); v += lo
M = trimesh.Trimesh(v, f[:, ::-1], process=False); M = max(M.split(only_watertight=False), key=lambda m: len(m.faces))
if M.volume < 0: M.invert()
v, f = fast_simplification.simplify(M.vertices.astype(np.float32), M.faces, target_count=56000, agg=5)
v = np.asarray(v)
M = trimesh.Trimesh(v, f, process=True); trimesh.smoothing.filter_taubin(M, iterations=2)
print('сітка', len(M.vertices), len(M.faces), round(time.time() - t0, 1))
# --- затінення западин
N = np.asarray(M.vertex_normals); R = 72; k = np.arange(R) + .5; ph = np.arccos(1 - 2 * k / R); th = np.pi * (1 + 5 ** .5) * k
dirs = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], -1); hit = np.zeros(len(N)); tot = np.zeros(len(N))
for d in dirs:
    c = N @ d; i = np.where(c > .05)[0]; o = M.vertices[i] + N[i] * .06; blocked = M.ray.intersects_any(o, np.repeat(d[None], len(i), 0))
    hit[i] += c[i] * ~blocked; tot[i] += c[i]
ao = hit / np.maximum(tot, 1e-6); N = np.nan_to_num(N)
qv = (np.asarray(M.vertices) - PIV) @ HEAD + PIV # лінія вій темніша, щоб око читалось навіть дрібними символами
for e in eyes:
    dx, dy, dz = (qv[:, 0] - e[0] * .99) * np.sign(e[0]), qv[:, 1] - e[1] - .02, qv[:, 2] - e[2] + .84; w = np.clip(1 - (dx / 1.62) ** 2, 0, 1); lash = -.62 * w + .10 - .05 * dx; on = smooth(0, .3, w) * smooth(0, .4, dz)
    ao *= 1 - .92 * np.exp(-((dy - lash + .06) / .17) ** 2) * on - .5 * np.exp(-((dy - .62 * w ** .8 - .1) / .16) ** 2) * on
ao = np.clip(ao, 0, 1)
# --- вінок: кільце точок на голові, для троянд
ring = []
for a in np.linspace(0, 2 * np.pi, 24, endpoint=False):
    d = np.array([np.sin(a) * 1.0, .30 + .42 * np.cos(a) * .55 + .16, np.cos(a)]); d /= np.linalg.norm(d); o = np.array([0, 5.2, -3.4]) + d * 30
    o2, d2 = HEAD @ (o - PIV) + PIV, HEAD @ -d; loc, _, _ = M.ray.intersects_location([o2], [d2], multiple_hits=False); ring.append([*loc[0], *(-d2)] if len(loc) else [*o2, *(-d2)])
ring = np.array(ring, np.float32)
order = np.argsort(np.floor((M.vertices[:, 1] + 40) / 4) * 1e4 + np.floor((M.vertices[:, 0] + 30) / 4) * 100 + M.vertices[:, 2]); inv = np.empty_like(order); inv[order] = np.arange(len(order))
v, N, ao, f = M.vertices[order], N[order], ao[order], inv[M.faces]
with io.BytesIO() as o:
    o.write(np.array([len(v), len(f), len(ring)], np.uint32).tobytes()); o.write((v / 40 * 32767).astype(np.int16).tobytes()); o.write((N * 127).astype(np.int8).tobytes()); o.write((ao * 255).astype(np.uint8).tobytes())
    o.write(b'\0' * (-o.tell() % 4)); o.write(ring.tobytes()); o.write(f.astype(np.uint16 if len(v) < 65536 else np.uint32).tobytes())
    data = o.getvalue()
open(here + '/../bust.js', 'w').write('window.BUST="' + base64.b64encode(data).decode() + '"') # рядком, щоб відкривалось і без сервера
print('готово', len(data) // 1024, 'КБ', round(time.time() - t0, 1))
if len(sys.argv) > 1: # швидкий перегляд без браузера
    from PIL import Image
    Q = trimesh.Trimesh(v, f, process=False)
    def view(yaw, W, Hh, s, cx, cy):
        c, sn = np.cos(yaw), np.sin(yaw); R_ = np.array([[c, 0, sn], [0, 1, 0], [-sn, 0, c]]); gx, gy = np.meshgrid((np.arange(W) - W / 2) / s + cx, cy - (np.arange(Hh) - Hh / 2) / s)
        o = np.stack([gx, gy, np.full_like(gx, 60)], -1).reshape(-1, 3) @ R_; d = np.repeat((np.array([[0, 0, -1.]]) @ R_), len(o), 0); im = np.zeros(len(o))
        loc, ri, ti = Q.ray.intersects_location(o, d, multiple_hits=False); bc = trimesh.triangles.points_to_barycentric(Q.triangles[ti], loc); nn = np.einsum('ij,ijk->ik', bc, N[f[ti]]) @ R_.T; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; A = np.einsum('ij,ij->i', bc, ao[f[ti]])
        k = np.array([-.62, .62, .48]); sh = Q.ray.intersects_any(loc + (np.einsum('ij,ijk->ik', bc, N[f[ti]])) * .08, np.repeat((k @ R_)[None], len(loc), 0)); im[ri] = np.clip(nn @ k, 0, 1) * .85 * ~sh + .33 * A * A + .02; return im.reshape(Hh, W)
    out = np.hstack([view(-.1, 420, 640, 13.5, 0, -6), view(.75, 420, 640, 13.5, 0, -6), view(-.2, 640, 640, 32, 0, 0)]); Image.fromarray((np.clip(out, 0, 1) ** .7 * 255).astype(np.uint8)).save(sys.argv[1] + '/bust.png')
