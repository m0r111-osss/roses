"""Тваринка для камери айфона, по черзі (STIL_TMP: робоча тека): vytiah.js 1 8.2 .35; zbir.py 1; tini.py 1 (bpy); holos.js 1; ffmpeg zvuk.wav -> zvuk.m4a; usd.py 1 begemotyk (usd-core)
zbir.py <день> [розмір текстури] [висота, м]: t<день>.json -> <назва>.usdz"""
import sys, os, json, math, numpy as np; from PIL import Image; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); HERE = os.environ.get('STIL_TMP', '/tmp/stil'); import viazka as V
day = sys.argv[1]; SZ = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; TALL = float(sys.argv[3]) if len(sys.argv) > 3 else .17; D = json.load(open(f'{HERE}/t{day}.json')); OUT = f'{HERE}/out{day}'; os.makedirs(OUT, exist_ok=True); PAD = 4
srgb = lambda c: np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
F = [s for g in D['geos'] for s in g['surfs']]
for s in F: ring, way = V.lengths(np.asarray(s['P'], float).reshape(-1, 3), s['nu'], s['nv']); s['a'] = (max(ring.max(), .02), max(way[-1], .02))
def pack(k):
    """розкладка по полицях; дрібним деталям трохи більше місця"""
    R = []
    for i, s in enumerate(F): b = max(1., min(2.2, .9 / max(s['a']))) if s['w'] == 1 else 1.; R.append([max(14, round(s['a'][0] * k * b)), max(14, round(s['a'][1] * k * b)), i])
    R.sort(key=lambda r: (-r[1], -r[0])); x = y = row = 0; at = {}
    for w, h, i in R:
        if w + 2 * PAD > SZ: return None
        if x + w + 2 * PAD > SZ: x = 0; y += row; row = 0
        if y + h + 2 * PAD > SZ: return None
        at[i] = (x + PAD, y + PAD, w, h); x += w + 2 * PAD; row = max(row, h + 2 * PAD)
    return at
lo, hi = 20., 3000.
for _ in range(30): k = (lo + hi) / 2; lo, hi = (k, hi) if pack(k) else (lo, k)
GL = {j for j, g in enumerate(sum([[g['name']] * len(g['surfs']) for g in D['geos']], [])) if day == '4' and g == 'p0l0'}  # дзеркало ящірки
at = pack(lo); print('поверхонь', len(F), 'пікселів на одиницю', round(lo), 'на петлю', round(lo * .125))
A = np.zeros((SZ, SZ, 3)); N = np.zeros((SZ, SZ, 3)); N[..., 2] = 1; Rg = np.ones((SZ, SZ)) * .9; Mt = np.zeros((SZ, SZ))
def put(T, x, y, w, h, q):
    """з запасом довкола: по u замкнено, по v край продовжено, щоб дрібні рівні не тягли чужий колір"""
    e = np.concatenate([q[:, -PAD:], q, q[:, :PAD]], 1); e = np.concatenate([np.repeat(e[:1], PAD, 0), e, np.repeat(e[-1:], PAD, 0)]); T[y - PAD:y + h + PAD, x - PAD:x + w + PAD] = e
for i, s in enumerate(F):
    x, y, w, h = at[i]; z, tone, rough, dx, dy = V.surface(s, w, h); C = np.asarray(s['C'], float).reshape(s['h'], s['w'], 3)
    if s['w'] > 1: C = C[np.clip(((np.arange(h) + .5) / h * s['h']).astype(int), 0, s['h'] - 1)][:, np.clip(((np.arange(w) + .5) / w * s['w']).astype(int), 0, s['w'] - 1)]
    put(A, x, y, w, h, np.clip(np.broadcast_to(C, (h, w, 3)) * tone[..., None], 0, 1)); put(N, x, y, w, h, V.normals(z, dx, dy)); put(Rg, x, y, w, h, rough)
    if i in GL: put(A, x, y, w, h, np.ones((h, w, 3)) * [.90, .93, .95]); put(N, x, y, w, h, np.ones((h, w, 3)) * [0, 0, 1]); put(Rg, x, y, w, h, np.full((h, w), .03)); put(Mt, x, y, w, h, np.ones((h, w)))
# ---- сітки в метрах, рух: місце, поворот, розмір окремо ----
M = [{int(k): np.array(m, float).reshape(4, 4).T for k, m in f.items()} for f in D['frames']]; n = len(M); G = D['geos']; lid = [g['name'].startswith('lid') for g in G]
pts = [np.concatenate([np.asarray(s['P'], float).reshape(-1, 3) for s in g['surfs']]) for g in G]; nrm = [np.concatenate([np.asarray(s['N'], float).reshape(-1, 3) for s in g['surfs']]) for g in G]
def world(f, i): m = M[f][i]; return pts[i] @ m[:3, :3].T + m[:3, 3]
allp = np.concatenate([world(0, i) for i in M[0] if not lid[i]]); foot, top = allp[:, 1].min(), allp[:, 1].max(); mid = (allp[:, [0, 2]].min(0) + allp[:, [0, 2]].max(0)) / 2; U = TALL / (top - foot); print('одиниця', round(U * 100, 2), 'см; ширина', round(np.ptp(allp[:, 0]) * U * 100, 1), 'см')
uvs, tris = [], []; j = 0
for g in G:
    a, b, base = [], [], 0
    for s in g['surfs']:
        x, y, w, h = at[j]; j += 1; nu, nv = s['nu'], s['nv']; gu, gv = np.meshgrid(np.arange(nu + 1) / nu, np.arange(nv + 1) / nv); a.append(np.stack([(x + gu * w) / SZ, 1 - (y + gv * h) / SZ], -1).reshape(-1, 2)); q = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)[None]).ravel() + base; t = np.stack([q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1], 1).reshape(-1, 3); b.append(t); base += (nu + 1) * (nv + 1)
    uvs.append(np.concatenate(a)); tris.append(np.concatenate(b))
for i in range(len(G)):  # грані дивляться назовні, без вироджених
    P, T = pts[i], tris[i]; c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ar = np.linalg.norm(c, axis=1); T, c = T[ar > 1e-9], c[ar > 1e-9]; flip = (c * nrm[i][T].mean(1)).sum(1) < 0; T[flip] = T[flip][:, ::-1]; tris[i] = T
if day == '4':  # спинка дзеркала: зі зворотного боку крізь скло було б видно
    i = [g['name'] for g in G].index('p0l0'); x, y, w, h = at[0]; m = len(pts[i]); d = nrm[i].mean(0); d /= np.linalg.norm(d); pts[i] = np.concatenate([pts[i], pts[i] - d * .06]); nrm[i] = np.concatenate([nrm[i], -nrm[i]]); uvs[i] = np.concatenate([uvs[i], np.tile([(x + w * .5) / SZ, 1 - (y + h * .5) / SZ], (m, 1))]); tris[i] = np.concatenate([tris[i], tris[i][:, ::-1] + m])
print('трикутників', sum(len(t) for t in tris))
np.savez(f'{OUT}/sitka.npz', A=A, N=N, R=Rg, Mt=Mt, U=U, foot=foot, mid=mid, n=len(G), lid=lid, **{f'p{i}': pts[i] for i in range(len(G))}, **{f'n{i}': nrm[i] for i in range(len(G))}, **{f'u{i}': uvs[i] for i in range(len(G))}, **{f't{i}': tris[i] for i in range(len(G))}, **{f'm{i}': np.stack([M[f].get(i, np.full((4, 4), np.nan)) for f in range(n)]) for i in range(len(G))})
Image.fromarray((srgb(A) * 255).astype(np.uint8)).save(f'{OUT}/kolir0.png'); Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(f'{OUT}/relief.png')
