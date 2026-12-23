"""Ліпить дві мармурові руки й пакує їх у ../hands.js: python3 sculpt.py [тека для перегляду]
Кисті: generic-hand з пакета @webxr-input-profiles/assets (MIT, ліцензія поруч), їх зігнуто в позу, згладжено й доліплено
кісточки, сухожилля, вени, нігті та передпліччя. Одиниці: сантиметри, y вгору, z до глядача, пальці сходяться в нулі."""
import numpy as np, io, json, struct, base64, igl, trimesh, sys, os, time
here = os.path.dirname(os.path.abspath(__file__)); t0 = time.time(); D2 = np.pi / 180
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def spin(axis, a): x, y, z = unit(np.asarray(axis, float)); c, s, o = np.cos(a), np.sin(a), 1 - np.cos(a); return np.array([[c + x * x * o, x * y * o - z * s, x * z * o + y * s], [y * x * o + z * s, c + y * y * o, y * z * o - x * s], [z * x * o - y * s, z * y * o + x * s, c + z * z * o]])
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(B, {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4'}[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c)
    p = j['meshes'][0]['primitives'][0]; A = p['attributes']; sk = j['skins'][0]; names = [j['nodes'][i]['name'] for i in sk['joints']]
    V, F = acc(A['POSITION']).astype(float) * 100, acc(p['indices']).reshape(-1, 3).astype(int); W = np.zeros((len(V), len(names))); np.add.at(W, (np.arange(len(V))[:, None], acc(A['JOINTS_0']).astype(int)), acc(A['WEIGHTS_0']).astype(float))
    J = np.linalg.inv(acc(sk['inverseBindMatrices']).astype(float).reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3] * 100
    _, first, inv = np.unique(np.round(V, 3), axis=0, return_index=True, return_inverse=True); F = inv.ravel()[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]; W = W[first]; return V[first], F, W / W.sum(1, keepdims=True), dict(zip(names, J)), names
FING = ['index', 'middle', 'ring', 'pinky']; PH = ['proximal', 'intermediate', 'distal']
def boundary(F):
    e = {(a, b) for f in F for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; nxt = {a: b for a, b in e if (b, a) not in e}; out = []
    while nxt:
        a = next(iter(nxt)); L = [a]; b = nxt.pop(a)
        while b != a and b in nxt: L.append(b); b = nxt.pop(b)
        out.append(L)
    return out
def hand(side, bends, thumb, wrist, spread):
    V, F, W, J, names = load(f'{here}/{side}.glb'); s = 1 if side == 'left' else -1; palm = np.array([s, 0, 0.]); fj = lambda f, k: J[f'{f}-finger-phalanx-{k}']
    # зняти кришку зап'ястка й витягнути передпліччя
    top = V[:, 1].max(); cut = np.array([(V[f, 1] > 5.6).all() for f in F]); F = F[~cut]; L = max(boundary(F), key=len); c = V[L].mean(0); ring = list(L); arm = np.zeros(len(names)); arm[names.index('wrist')] = 1; W = np.hstack([W, np.zeros((len(W), 1))])
    base = V[L] - c; ang = np.arctan2(base[:, 0], base[:, 2]); up = np.array([0, 1, 0.]); steps = 13; armW = np.zeros(W.shape[1]); armW[-1] = 1
    for i in range(1, steps + 1):
        k = i / steps; y = c[1] + 30 * k ** 1.15; g = smooth(0, .22, k); rx, rz = 2.15 + 1.9 * smooth(.05, .7, k), 2.85 + 1.75 * smooth(.05, .65, k); el = np.stack([np.sin(ang) * rx, np.zeros(len(L)), np.cos(ang) * rz], 1); flat = base * [1, 0, 1]
        P = c * [1, 0, 1] + [-s * .5 * k, y, 0] + flat * (1 - g) + el * g + np.outer((1 - g) * base[:, 1], up) * (1 - min(1, 3 * k)); st = len(V); V = np.vstack([V, P]); blend = smooth(0, .10, k); W = np.vstack([W, W[L] * (1 - blend) + armW * blend]); new = list(range(st, st + len(L)))
        F = np.vstack([F] + [[[ring[a], new[a], ring[(a + 1) % len(L)]], [ring[(a + 1) % len(L)], new[a], new[(a + 1) % len(L)]]] for a in range(len(L))]); ring = new
    used = np.unique(F); back_ = np.full(len(V), -1); back_[used] = np.arange(len(used)); V, W, F = V[used], W[used], back_[F]; M = trimesh.Trimesh(V, F, process=False)
    if np.einsum('ij,ij->i', M.face_normals, M.triangles_center - V.mean(0)).mean() < 0: F = F[:, ::-1]
    n = 2; Vs, Fs = igl.loop(V, F, n); Ws = np.hstack([igl.loop(np.pad(W[:, i:i + 3], ((0, 0), (0, max(0, 3 - W[:, i:i + 3].shape[1])))), F, n)[0] for i in range(0, W.shape[1], 3)])[:, :W.shape[1]]; Ws = np.clip(Ws, 0, 1); Ws /= Ws.sum(1, keepdims=True)
    # --- доліпити в спокійній позі: пальці вниз, тильний бік дивиться від долоні
    N = np.asarray(trimesh.Trimesh(Vs, Fs, process=False).vertex_normals); back = np.clip(-(N @ palm), 0, 1); d = np.zeros(len(Vs)); ink = np.ones(len(Vs)); yz = Vs[:, 1:]
    def ridge(a, b, w, h, wob=0, ph=0):
        a, b = np.asarray(a)[1:], np.asarray(b)[1:]; ab = b - a; l = np.linalg.norm(ab); t = np.clip((yz - a) @ ab / l ** 2, 0, 1); q = a + t[:, None] * ab; perp = np.array([-ab[1], ab[0]]) / l; q = q + (wob * np.sin(t * 7 + ph) * np.sin(np.pi * t))[:, None] * perp; return h * np.exp(-((yz - q) ** 2).sum(1) / w ** 2) * smooth(0, .12, t) * smooth(1, .85, t)
    wr = J['wrist']
    for i, f in enumerate(FING):
        a, b, e, tip = fj(f, 'proximal'), fj(f, 'intermediate'), fj(f, 'distal'), J[f'{f}-finger-tip']; w = Ws[:, [names.index(f'{f}-finger-phalanx-{k}') for k in PH] + [names.index(f'{f}-finger-tip'), names.index(f'{f}-finger-metacarpal')]].sum(1)
        r2 = lambda p: ((yz - p[1:]) ** 2).sum(1)
        d += back * (.26 * np.exp(-r2(a + [0, .25, 0]) / .62 ** 2) + w * .13 * np.exp(-r2(b) / .55 ** 2) + w * .07 * np.exp(-r2(e) / .45 ** 2)); d -= w * .06 * (np.exp(-r2((a + b) / 2) / .9 ** 2) + np.exp(-r2((b + e) / 2) / .6 ** 2))
        d += back * smooth(5, 3, Vs[:, 1]) * ridge(a + [0, .3, 0], wr + [0, .8, (a[2] - wr[2]) * .28], .26, .17) - back * .10 * sum(np.exp(-r2(a + [0, .1, (fj(FING[i + 1], 'proximal')[2] - a[2]) / 2]) / .5 ** 2) for _ in range(i < 3))
        for o in (-.20, .02, .24): g = w * back * np.exp(-((yz[:, 0] - b[1] - o) / .055) ** 2) * np.exp(-((yz[:, 1] - b[2]) / .6) ** 2); d -= .05 * g; ink -= .22 * g
        nx = unit(tip - e); m = e + (tip - e) * .62; u, v = (Vs - m) @ nx, yz[:, 1] - m[2]; rad = np.sqrt((u / .62) ** 2 + (v / .46) ** 2 + .25 * np.clip(u / .62, -1, 0) ** 4); on = w * smooth(.25, .6, back); d += on * (.05 * smooth(1, .82, rad) - .09 * np.exp(-((rad - 1.06) / .13) ** 2)); ink -= .55 * on * np.exp(-((rad - 1.06) / .14) ** 2)
    for a, b, w, h, wob, ph in [((0, -1.5, .8), (0, 4.6, 1.6), .16, .10, .5, 0), ((0, -.6, 2.6), (0, 3.2, 1.2), .15, .09, .35, 2), ((0, 1.2, 1.35), (0, 9, -.4), .19, .11, .6, 1), ((0, 5, 1.8), (0, 17, 1.0), .22, .12, .7, 3), ((0, 8, -.6), (0, 21, -1.6), .24, .11, .8, .5)]: d += back * ridge(a, b, w, h, wob, ph)
    Vs = Vs + N * d[:, None]
    # --- поза: згини від зап'ястка до кінчиків
    def pose(bends, thumb, wrist, spread):
        T = {n: np.eye(4) for n in names + ['arm']}; at = lambda R, p: np.block([[R, (p - R @ p)[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]])
        for f, (a, b, c), sp in zip(FING, bends, spread):
            A = np.eye(4)
            for k, an in zip(PH, (a, b, c)):
                p = fj(f, k); nxt = J[f'{f}-finger-tip'] if k == 'distal' else fj(f, PH[PH.index(k) + 1]); ax = np.cross(unit(nxt - p), palm); R = spin(ax, an * D2)
                if k == 'proximal': R = R @ spin(palm, sp * D2 * s)
                A = A @ at(R, p); T[f'{f}-finger-phalanx-{k}'] = A
            T[f'{f}-finger-tip'] = A
        A = np.eye(4); m, p1, p2, tp = J['thumb-metacarpal'], J['thumb-phalanx-proximal'], J['thumb-phalanx-distal'], J['thumb-tip']
        for nm, p, q, (fx, ad) in (('thumb-metacarpal', m, p1, thumb[0]), ('thumb-phalanx-proximal', p1, p2, thumb[1]), ('thumb-phalanx-distal', p2, tp, thumb[2])):
            dr = unit(q - p); A = A @ at(spin(np.cross(dr, palm), fx * D2) @ spin(np.cross(dr, [0, -1, 0]), ad * D2), p); T[nm] = A
        T['thumb-tip'] = A; G = at(spin(np.cross([0, -1, 0], palm), wrist * D2), wr); T = {k: (v if k == 'arm' else G @ v) for k, v in T.items()}
        TT = np.stack([T[n] for n in names + ['arm']]); P = np.einsum('vj,jab,vb->va', Ws, TT, np.hstack([Vs, np.ones((len(Vs), 1))]))[:, :3]; tipv = np.argmin(((Vs - J['index-finger-tip'] - [0, -.55, 0]) ** 2).sum(1)); return P, P[tipv], TT
    return Vs, Fs, np.clip(ink, .2, 1), pose, s
def place(P, tip, s, d, roll): # передпліччя вздовж d, долоня донизу, тильний бік трохи до глядача
    d = unit(np.array(d, float)); down = unit(np.array([0, -1, 0.]) - d * -d[1]); side = np.cross(d, down); p = down * np.cos(roll) + np.array([0, 0, -1.]) * np.sin(roll); p = unit(p - d * (p @ d)); A = np.stack([[0, -1, 0.], [s, 0, 0.], np.cross([0, -1, 0.], [s, 0, 0.])]); B = np.stack([d, p, np.cross(d, p)]); return (P - tip) @ (A.T @ B)
def make(side, A, B, d, roll, gap):
    Vs, Fs, ink, pose, s = hand(side, *B); out = []
    for q in (A, B): P, tip, _ = pose(*q); out.append(place(P, tip, s, d, roll) - unit(np.array(d, float)) * gap)
    return Vs, Fs, ink, out, s
deg = 33 * D2
SETS = [ # ліва рука знизу: млява, прокидається; права згори: вказує
  ('left', ([(18, 34, 18), (36, 40, 22), (44, 44, 24), (42, 42, 22)], [(12, 26), (10, 16), (16, 6)], 30, (-2, 0, 2, 5)), ([(-3, 15, 8), (24, 34, 18), (34, 40, 22), (33, 38, 20)], [(8, 20), (6, 12), (10, 4)], 14, (-4, 0, 2, 5)), (np.cos(deg), np.sin(deg), 0), 8 * D2, .16),
  ('right', ([(10, 16, 9), (44, 52, 28), (54, 58, 30), (52, 54, 28)], [(22, 28), (16, 16), (20, 8)], 8, (0, 0, 0, 2)), ([(-5, 6, 3), (40, 50, 26), (52, 57, 30), (50, 54, 28)], [(22, 28), (16, 16), (20, 8)], -4, (0, 0, 0, 2)), (-np.cos(deg), -np.sin(deg), 0), 20 * D2, .16)]
H = [make(*x) for x in SETS]; print('пози', [len(h[1]) for h in H], round(time.time() - t0, 1))
parts = []; off = 0
for hi, (Vs, Fs, ink, (PA, PB), s) in enumerate(H):
    MA, MB = (trimesh.Trimesh(P, Fs, process=False) for P in (PA, PB))
    N = np.nan_to_num(np.asarray(MB.vertex_normals)); R = 48; k = np.arange(R) + .5; ph = np.arccos(1 - 2 * k / R); th = np.pi * (1 + 5 ** .5) * k; dirs = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], -1); hit, tot = np.zeros(len(N)), np.zeros(len(N)) + 1e-6
    for d in dirs: c = N @ d; i = np.where(c > .05)[0]; b = MB.ray.intersects_any(PB[i] + N[i] * .05, np.repeat(d[None], len(i), 0)); hit[i] += c[i] * ~b; tot[i] += c[i]
    parts.append((PA, PB, np.nan_to_num(np.asarray(MA.vertex_normals)), N, np.clip(hit / tot, 0, 1) * ink, np.linalg.norm(PB, axis=1), Fs + off, hi)); off += len(PA)
PA, PB, NA, NB, ao, far, _, _ = (np.concatenate([p[i] if i < 6 else [0] for p in parts]) for i in range(8)); F = np.vstack([p[6] for p in parts]); print('затінення', round(time.time() - t0, 1), 'точок', len(PA), 'межі', PB.min(0).round(1), PB.max(0).round(1), 'далечінь', far.max().round(1))
with io.BytesIO() as o:
    S = 64; o.write(np.array([len(PA), len(F), len(parts[0][0]), S], np.uint32).tobytes())
    for P in (PA, PB): o.write(np.round(P / S * 32767).astype(np.int16).tobytes())
    for n in (NA, NB): o.write((n * 127).astype(np.int8).tobytes())
    o.write((ao * 255).astype(np.uint8).tobytes()); o.write(b'\0' * (-o.tell() % 4)); o.write(F.astype(np.uint16 if len(PA) < 65536 else np.uint32).tobytes()); data = o.getvalue()
open(here + '/../hands.js', 'w').write('/* Кисті вирощено з моделі generic-hand (@webxr-input-profiles/assets).\n' + open(here + '/LICENSE-hands.md').read().strip() + ' */\nwindow.HANDS="' + base64.b64encode(data).decode() + '"'); print('готово', len(data) // 1024, 'КБ', round(time.time() - t0, 1))
if len(sys.argv) > 1: # швидкий перегляд без браузера
    from PIL import Image
    def view(P, N, yaw, W, Hh, sc, cx=0, cy=0):
        Q = trimesh.Trimesh(P, F, process=False); c, sn = np.cos(yaw), np.sin(yaw); R_ = np.array([[c, 0, sn], [0, 1, 0], [-sn, 0, c]]); gx, gy = np.meshgrid((np.arange(W) - W / 2) / sc + cx, cy - (np.arange(Hh) - Hh / 2) / sc)
        o = np.stack([gx, gy, np.full_like(gx, 60)], -1).reshape(-1, 3) @ R_; d = np.repeat(np.array([[0, 0, -1.]]) @ R_, len(o), 0); im = np.zeros(len(o)); loc, ri, ti = Q.ray.intersects_location(o, d, multiple_hits=False); bc = trimesh.triangles.points_to_barycentric(Q.triangles[ti], loc); nn = np.einsum('ij,ijk->ik', bc, N[F[ti]]); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        k = unit(np.array([-.5, .75, .5])); sh = Q.ray.intersects_any(loc + nn * .08, np.repeat(k[None], len(loc), 0)); A = np.einsum('ij,ij->i', bc, ao[F[ti]]); im[ri] = np.clip(nn @ k, 0, 1) * .85 * ~sh + .33 * A * A + .02; return im.reshape(Hh, W)
    out = np.vstack([np.hstack([view(PA, NA, 0, 560, 560, 14), view(PB, NB, 0, 560, 560, 14)]), np.hstack([view(PB, NB, 0, 560, 560, 24), view(PB, NB, .7, 560, 560, 14)])]); Image.fromarray((np.clip(out, 0, 1) ** .7 * 255).astype(np.uint8)).save(sys.argv[1] + '/s.png')
