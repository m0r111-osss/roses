"""Кімната: 4.3 x 3.9 x 2.7 м. Стіни: 0 вікно (+y), 1 поличка (+x), 2 фото (-y), 3 камін (-x)."""
from lib import *
HX, HY, HZ = 2.15, 1.95, 2.70; WALL = '#bfae92'
OUT = {'bulbs': [], 'flames': []}           # те, що потрібно сцені: вогники, свічки
WIN = dict(x=0., w=1.24, z0=.84, z1=2.24, deep=.24)
TABLE = dict(x=0., y=1.40, w=1.30, d=.74, z=.765)
BOX = dict(x=0., y=1.31, u=.030, w=.43, d=.255, h=.036)
SHELF = dict(y=0., w=.64, d=.17, z=[1.10, 1.345, 1.59, 1.835], top=2.085)
FRAME = dict(x=0., z=1.60, h=.66, w=.528)
FIRE = dict(y=-.10, w=1.36, deep=.34, mantel=1.16, ow=.66, oh=.64)
TREE = dict(x=-1.50, y=1.27, h=2.06, r=.56)

def bulb(p, hue='#ffb45a', r=.0052, light_every=0, pw=.05, group='bulbs'):
    i = len(OUT['bulbs']); OUT['bulbs'].append([round(q, 4) for q in p]); o = inst(bulbmesh(), Matrix.LocRotScale(Vector(p), Euler((rnd.random() * 6, rnd.random() * 6, 0)), Vector((r, r, r * 1.5)) / .005), 'bulb'); o.lightgroup = group
    if light_every and i % light_every == 0: light('bl', Vector(p) + Vector((0, 0, -.01)), (1, .62, .30), pw * 2.2 * light_every, .012, group)
_bm = []
def bulbmesh():
    if not _bm: o = ball('bulb0', .005, (0, 0, 0), emit('#ffc46a', 11., 'bulb'), 10); _bm.append(join([o], 'bulb'))
    return _bm[0]

# ---------- хвоя ----------
@once
def firmat():
    m = M('fir'); n = m.noise(m.coord(), 9., 3); r = m.n('ObjectInfo').outputs['Random']; c = m.mix(n, lin('#16301c'), lin('#3b6238')); c = m.mix(m.math('MULTIPLY', r, .5), c, lin('#28503c')); m.p(Base_Color=c, Roughness=.48, Subsurface_Weight=.0); return m.m
def needles(P, L=.017, per=2300, seed=1, w=.00075):
    """голки вздовж шляху P"""
    r = np.random.default_rng(seed); V, F = [], []; P = [Vector(p) for p in P]; run = 0
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; t = (b - a); l = t.length; t.normalize(); u = t.orthogonal().normalized(); v = t.cross(u)
        for _ in range(int(l * per)):
            k = r.random(); base = a.lerp(b, k); w0 = r.random() * TAU; side = u * math.cos(w0) + v * math.sin(w0); prog = (i + k) / (len(P) - 1); d = (t * r.uniform(.45, 1.) + side * r.uniform(.75, 1.05)).normalized(); ln = L * r.uniform(.72, 1.15) * (1 - .35 * prog ** 6); e = base + d * ln + Vector((0, 0, -.05 * ln)); s1 = d.orthogonal().normalized() * w; s2 = d.cross(s1); n = len(V)
            mid = base + d * ln * .55; V += [base + s1 * .7, base - s1 * .35 + s2 * .6, base - s1 * .35 - s2 * .6, mid + s1, mid - s1 * .5 + s2 * .87, mid - s1 * .5 - s2 * .87, e]; F += [(n, n + 1, n + 4, n + 3), (n + 1, n + 2, n + 5, n + 4), (n + 2, n, n + 3, n + 5), (n + 3, n + 4, n + 6), (n + 4, n + 5, n + 6), (n + 5, n + 3, n + 6)]
    return V, F
def merge(parts):
    V, F = [], []
    for v, f in parts: n = len(V); V += v; F += [tuple(q + n for q in g) for g in f]
    return V, F
@once
def twig(seed, L=.13, side=2, needle=.017, per=2100):
    """гілочка вздовж +x із бічними пагонами"""
    r = random.Random(seed); main = smoothpath([(0, 0, 0), (L * .5, r.uniform(-.01, .01), r.uniform(-.006, .01)), (L, r.uniform(-.02, .02), r.uniform(-.015, .015))], 5); parts = [needles(main, needle, per, seed)]; stems = [main]
    for k in range(side):
        s = 1 if k % 2 else -1; a = main[int(len(main) * (.25 + .5 * k / max(1, side)))]; l = L * r.uniform(.40, .62); q = smoothpath([a, a + Vector((l * .5, s * l * .42, r.uniform(-.01, .01))), a + Vector((l * .95, s * l * .72, r.uniform(-.02, .01)))], 4); parts.append(needles(q, needle, per, seed * 7 + k)); stems.append(q)
    V, F = merge(parts); o = [obj('tw', V, F, firmat(), True)] + [tube('st', q, lambda k: .0022 * (1 - .6 * k), wood('beam', 'X'), 5) for q in stems]; return join(o, 'twig%d' % seed)
@once
def bough(seed, L=.50):
    """лапа ялинки вздовж +x: плоска, з багатьма пагонами, кінці трохи вгору"""
    r = random.Random(seed); main = smoothpath([(0, 0, 0), (L * .35, 0, -.012), (L * .7, r.uniform(-.02, .02), -.018), (L, r.uniform(-.03, .03), .012)], 7); parts = [needles(main, .019, 1500, seed)]; stems = [(main, .0045)]; n = 11
    for k in range(n * 2):
        s = 1 if k % 2 else -1; f = .16 + .78 * (k // 2) / n; a = main[min(len(main) - 1, int(len(main) * f))]; l = L * .46 * (1 - f) ** .75 * r.uniform(.8, 1.15) + .035; dz = r.uniform(-.03, .012); q = smoothpath([a, a + Vector((l * .42, s * l * .50, dz * .4)), a + Vector((l * .85, s * l * .82, dz))], 4); parts.append(needles(q, .019, 1700, seed * 31 + k)); stems.append((q, .0022))
        if l > .10:
            for j in (.4, .68): b = q[int(len(q) * j)]; l2 = l * .36; q2 = [b, b + Vector((l2, s * l2 * (.1 if j < .5 else .9), r.uniform(-.015, .01)))]; parts.append(needles(q2, .018, 1800, seed * 77 + k * 3 + int(j * 10)))
    V, F = merge(parts); o = [obj('b', V, F, firmat(), True)] + [tube('st', q, lambda k, w=w: w * (1 - .7 * k), wood('beam', 'X'), 5) for q, w in stems]; return join(o, 'bough%d' % seed)

@once
def bauble(kind):
    if kind == 'red': m = M('bred'); m.p(Base_Color=(*lin('#8e0f16'), 1), Metallic=.65, Roughness=.12, Coat_Weight=1., Coat_Roughness=.03); mt = m.m
    elif kind == 'gold': m = M('bgold'); m.p(Base_Color=(*lin('#c98d35'), 1), Metallic=1., Roughness=.16, Coat_Weight=.6); mt = m.m
    elif kind == 'cream': m = M('bcream'); m.p(Base_Color=(*lin('#d9c8a8'), 1), Roughness=.35, Coat_Weight=.7, Sheen_Weight=.3); mt = m.m
    elif kind == 'green': m = M('bgreen'); m.p(Base_Color=(*lin('#0f4a38'), 1), Metallic=.7, Roughness=.14, Coat_Weight=1.); mt = m.m
    else: m = M('bmatte'); m.p(Base_Color=(*lin('#7d1218'), 1), Roughness=.42, Metallic=.3); mt = m.m
    cap = metal('#c8923c'); a = ball('b', .03, (0, 0, -.034), mt, 40); c = lathe('c', [(.0085, -.006), (.0085, .0), (.007, .002), (0, .002)], (0, 0, -.004), cap, 20); q = tube('l', [(.004 * math.cos(t), 0, .004 + .005 * math.sin(t)) for t in np.linspace(0, TAU, 13)[:-1]], .0007, cap, 6, True); return join([a, c, q], 'bauble-' + kind)
def hang(kind, p, r=.03): return inst(bauble(kind), Matrix.LocRotScale(Vector(p), Euler((rnd.uniform(-.12, .12), rnd.uniform(-.12, .12), rnd.random() * 6)), Vector((1, 1, 1)) * r / .03), 'ball')
@once
def berry(): return join([ball('b', .0055, (0, 0, 0), glossy('#a3121a', .22, .8), 14)], 'berry')
@once
def cone():
    """шишка: луски по спіралі"""
    parts = []; mt = wood('beam', 'Z')
    for i in range(70):
        k = i / 69; a = i * 2.39996; R = .017 * math.sin(math.pi * (.16 + .80 * k)) ** .8 + .002; z = -.03 + .06 * k; V = [(0, 0, 0), (.011, -.006, .003), (.0145, 0, .0055), (.011, .006, .003), (.008, 0, -.002)]; o = obj('s', V, [(0, 1, 2, 3), (0, 4, 1), (4, 2, 1), (4, 3, 2), (0, 3, 4)], mt, False); o.matrix_world = Matrix.Translation((0, 0, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((R * .45, 0, 0)) @ Matrix.Rotation(-.5 + 1.0 * k, 4, 'Y'); parts.append(o)
    bpy.context.view_layer.update(); parts.append(ball('c', .010, (0, 0, 0), mt, 12, (1, 1, 2.7))); bpy.context.view_layer.update(); return join(parts, 'cone')

def garland(path, r=.05, dens=95, lights=11, balls=5, out=Vector((0, -1, 0)), seed=1, berries=14, cones=2, need=.017, pw=.05, le=3, kinds=('red', 'gold', 'cream')):
    """ялинова гірлянда вздовж шляху; dens гілочок на метр"""
    OUT.setdefault('garlands', []).append([round(r, 4), [[round(c, 4) for c in p] for p in path]]); q = random.Random(seed); P = [Vector(p) for p in path]; S = [0.]
    for a, b in zip(P, P[1:]): S.append(S[-1] + (b - a).length)
    T = S[-1]
    def at(s):
        i = max(0, min(len(P) - 2, next((j for j in range(len(S) - 1) if S[j + 1] >= s), len(P) - 2))); k = (s - S[i]) / max(1e-6, S[i + 1] - S[i]); return P[i].lerp(P[i + 1], k), (P[i + 1] - P[i]).normalized()
    for i in range(int(T * dens)):
        s = q.random() * T; p, t = at(s); u = t.cross(out).normalized(); w = q.uniform(-1.9, 1.9); d = (t * q.choice((-1, 1)) * q.uniform(.9, 1.9) + (out * math.cos(w) + u * math.sin(w)) * q.uniform(.5, 1.0)).normalized(); x = d; z = (Vector((0, 0, 1)) - x * x.z); z = z.normalized() if z.length > .1 else out; y = z.cross(x); sc = q.uniform(.75, 1.15) * r / .05 * .62
        m = Matrix((x, y, z)).transposed().to_4x4(); m = Matrix.Translation(p + out * .004) @ m @ Matrix.Rotation(q.random() * TAU, 4, 'X') @ Matrix.Scale(sc, 4); inst(twig(1 + i % 5), m, 'gtwig')
    def surf(s, k=.8, ang=None):
        p, t = at(s); u = t.cross(out).normalized(); a = q.uniform(-1.2, 1.2) if ang is None else ang; return p + (out * math.cos(a) + u * math.sin(a)) * r * k
    for i in range(int(T * lights)): bulb(surf((i + .3 + .4 * q.random()) / lights, .95), light_every=le, pw=pw)
    for i in range(int(T * balls)): p = surf((i + .5 + .3 * q.uniform(-1, 1)) / balls, .85, q.uniform(-.7, .7)); hang(kinds[i % len(kinds)], p, r * q.uniform(.38, .52))
    for i in range(int(T * berries / 3)):
        p = surf(q.random() * T, .9)
        for _ in range(3): inst(berry(), Matrix.Translation(p + Vector([q.uniform(-.009, .009) for _ in range(3)])), 'berry')
    for i in range(int(T * cones)): p = surf((i + .5) / cones, .75, q.uniform(-.5, .5)); inst(cone(), Matrix.LocRotScale(p, Euler([q.random() * 6 for _ in range(3)]), Vector((1, 1, 1)) * r / .05), 'cone')

def bow(p, s, mt, rot=(0, 0, 0), tails=.9):
    """бант зі стрічки, площина xz, лицем до -y"""
    root = link(bpy.data.objects.new('bow', None)); root.location = p; root.rotation_euler = rot; root.scale = (s, s, s)
    for k in (-1, 1):
        def loop(u, v, k=k): a = u * TAU; x = k * (.52 * (1 - math.cos(a)) * .95); z = .34 * math.sin(a) * (.35 + .65 * (1 - math.cos(a)) / 2) + .10 * (1 - math.cos(a)) / 2; return (x, (v - .5) * .34 * (.32 + .68 * math.sin(a / 2) ** .7) - .05 * (1 - math.cos(a)), z)
        grid('loop', loop, 48, 6, mt, (1, .3), thick=.012, parent=root)
        def tail(u, v, k=k): x = k * (.06 + .42 * u ** .8 + .05 * math.sin(u * 5)); return (x + (v - .5) * .24 * (.4 + .6 * min(1, u * 3)), -.03 - .06 * math.sin(u * 6 + k), -.05 - tails * u + (.10 * abs(v - .5) * 2 if u > .99 else 0) * -1)
        grid('tail', tail, 30, 4, mt, (1, .3), thick=.012, parent=root)
    cushion('knot', (.20, .17, .22), (0, -.02, .02), mt, .5, .2, .004, parent=root, n=8); return root

def candle(p, r=.022, h=.09, power=1.6, group='bulbs', dish=True, wax='#e8d8b4'):
    x, y, z = p; m = M('wax' + str(h)); g = m.t.nodes.new('ShaderNodeTexCoord'); sep = m.n('SeparateXYZ'); m.t.links.new(g.outputs['Object'], sep.inputs[0]); k = m.ramp(m.math('DIVIDE', sep.outputs[2], h), [(.35, 0.), (1., 1.)]).outputs[0]
    m.p(Base_Color=(*lin(wax), 1), Roughness=.42, Subsurface_Weight=.6, Subsurface_Scale=.02, Emission_Color=(1, .42, .12, 1), Emission_Strength=m.math('MULTIPLY', k, .55)); m.m.cycles.emission_sampling = 'NONE'
    lathe('candle', [(r * .98, 0), (r, .003), (r * .985, h * .5), (r, h - .004), (r * .93, h), (r * .72, h - .003), (r * .4, h - .007), (0, h - .008)], (x, y, z), m.m, 36, sub=0)
    if dish: lathe('dish', [(0, -.004), (r * 1.4, -.004), (r * 1.9, .004), (r * 1.95, .006), (r * 1.5, .001), (0, .0)], (x, y, z + .004), metal('#b9853a', .25), 40)
    tube('wick', [(x, y, z + h - .008), (x + .001, y, z + h + .004), (x + .003, y, z + h + .008)], .0009, glossy('#120a06', .8), 6); f = (x + .002, y, z + h + .018); OUT['flames'].append([round(q, 4) for q in f] + [round(r / .022, 2)]); light('cl', (x, y, z + h + .028), (1, .56, .24), power * 1.8, .008, group)

# ---------- коробка кімнати ----------
def shell():
    wall = plaster(WALL); W = WIN; t = .30
    # стіна 0 з отвором
    for (x0, x1, z0, z1) in ((-HX, W['x'] - W['w'] / 2, 0, HZ), (W['x'] + W['w'] / 2, HX, 0, HZ), (W['x'] - W['w'] / 2, W['x'] + W['w'] / 2, 0, W['z0']), (W['x'] - W['w'] / 2, W['x'] + W['w'] / 2, W['z1'], HZ)): rbox('wall0', (x1 - x0, t, z1 - z0), ((x0 + x1) / 2, HY + t / 2, (z0 + z1) / 2), wall, 0)
    rbox('wall1', (t, 2 * HY + 2 * t, HZ), (HX + t / 2, 0, HZ / 2), wall, 0); rbox('wall2', (2 * HX + 2 * t, t, HZ), (0, -HY - t / 2, HZ / 2), wall, 0); rbox('wall3', (t, 2 * HY + 2 * t, HZ), (-HX - t / 2, 0, HZ / 2), wall, 0)
    rbox('ceil', (2 * HX + 1, 2 * HY + 1, .2), (0, 0, HZ + .1), plaster('#c9bda4', .95, .6), 0); rbox('sub', (2 * HX + 1, 2 * HY + 1, .1), (0, 0, -.075), glossy('#120a06', .9, 0), 0)
    for i in range(4):  # балки
        y = -1.35 + i * .92; rbox('beam', (2 * HX + .1, .13, .15), (0, y, HZ - .07), wood('beam', 'X', .6), .010, 3)
    # паркет ялинкою
    q = random.Random(11); L, B = .36, .072; mt = wood('oak', 'X', .34, .25); me = []
    for k in range(3): o = rbox('pl', (L - .0012, B - .0012, .02), (0, 0, 0), mt, .0014, 2); me.append(join([o], 'plank%d' % k))
    c45 = math.sqrt(.5)
    for n in range(-6, 7):
        for i in range(-70, 71):
            for (X, Y, a) in ((i * B + L / 2 + n * 2 * L, i * B + B / 2, 45), (i * B + L + B / 2 + n * 2 * L, (i + 1) * B - L / 2, 135)):
                x, y = (X - Y) * c45, (X + Y) * c45
                if abs(x) < HX + .3 and abs(y) < HY + .3: inst(me[q.randrange(3)], Matrix.LocRotScale(Vector((x, y, -.01 + q.uniform(-.0003, .0003))), Euler((0, 0, math.radians(a) + (math.pi if q.random() < .5 else 0))), None), 'plank')
    # плінтус і карниз
    sk = paint('#8b7a5c', .5); pr = [(0, 0), (.018, 0), (.018, .075), (.014, .085), (.014, .098), (.006, .108), (0, .110)]; co = [(0, 0), (.012, 0), (.018, .012), (.040, .040), (.046, .055), (.060, .060), (.060, .075), (0, .075)]
    P = [(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)]
    for i in range(4):
        a, b = P[i], P[(i + 1) % 4]; extrude('skirt', pr, (*a, 0), (*b, 0), sk); extrude('corn', co, (*a, HZ - .075), (*b, HZ - .075), plaster('#c9bda4', .95, .6))

def window():
    W = WIN; x0, x1, z0, z1 = W['x'] - W['w'] / 2, W['x'] + W['w'] / 2, W['z0'], W['z1']; fr = paint('#cbbd9d', .40); y = HY + .17; b = .052
    def bar(a, c, d=.05, yy=y, bv=.006): rbox('fr', (abs(c[0] - a[0]), d, abs(c[1] - a[1])), ((a[0] + c[0]) / 2, yy, (a[1] + c[1]) / 2), fr, bv, 3)
    bar((x0, z0), (x0 + b, z1)); bar((x1 - b, z0), (x1, z1)); bar((x0 + .002, z1 - b), (x1 - .002, z1), .048); bar((x0 + .002, z0), (x1 - .002, z0 + b), .048)
    cx = W['x']; bar((cx - .045, z0), (cx + .045, z1), .062, y - .006, .010); T = z1 - .40; bar((x0, T - .032), (x1, T + .032), .060, y - .005, .010)
    for s in (-1, 1):  # стулки
        a, c = (x0 + b, cx - .045) if s < 0 else (cx + .045, x1 - b)
        for (lo, hi) in ((z0 + b, T - .032), (T + .032, z1 - b)):
            k = .030; bar((a, lo), (a + k, hi), .036); bar((c - k, lo), (c, hi), .036); bar((a + .002, lo), (c - .002, lo + k), .034); bar((a + .002, hi - k), (c - .002, hi), .034)
        mz = (z0 + b + T - .032) / 2; bar((a, mz - .010), (c, mz + .010), .024, y, .004)
    for s in (-1, 1): tube('h', [(cx + s * .022, y - .04, 1.42), (cx + s * .022, y - .055, 1.42), (cx + s * .022, y - .058, 1.36)], .006, metal(), 10)
    rbox('sill', (W['w'] + .16, .33, .036), (W['x'], HY + .055, z0 - .008), fr, .012, 4)
    # сніг знадвору: на відливі й у кутах шибок
    sn = M('snow'); sn.p(Base_Color=(.80, .85, .95, 1), Roughness=.8, Subsurface_Weight=.3); snow = sn.m
    grid('snow', lambda u, v: (x0 + u * W['w'], y + .03 + v * .11, z0 + .012 + (.050 + .022 * vnoise((u * 5, v * 2, 0), 1.7, 3)) * math.sin(math.pi * min(1, v * 1.15 + .12)) ** .6), 60, 12, snow)
    for s in (-1, 1):
        a, c = (x0 + b + .03, cx - .045 - .03) if s < 0 else (cx + .045 + .03, x1 - b - .03)
        for lo in (z0 + b + .03, T + .062, (z0 + b + T - .032) / 2 + .010): grid('sn', lambda u, v: (a + (c - a) * u, y + .012 + .016 * (1 - v), lo + v * (.020 + .050 * abs(u * 2 - 1) ** 3 + .010 * vnoise((u * 6, lo * 9, 1), 1.3))), 40, 4, snow)
    # ніч знадвору: холодне світло
    light('moon', (W['x'] + .7, HY + 1.3, 2.7), (.40, .55, 1.), 45., group='night', kind='AREA', size=(1.6, 1.4), rot=(math.radians(-58), 0, math.radians(18)))

def curtains():
    W = WIN; rod = 2.43; half = W['w'] / 2 + .40; mt = velvet('#0d3b30', '#2a7a62'); br = metal('#b9853a')
    tube('rod', [(-half - .06, HY - .10, rod), (0, HY - .10, rod), (half + .06, HY - .10, rod)], .012, br, 16)
    for s in (-1, 1): lathe('fin', [(0, -.02), (.014, -.02), (.018, -.012), (.012, 0), (.024, .014), (.026, .026), (.018, .040), (0, .048)], (s * (half + .06), HY - .10, rod), br, 24, (0, s * math.pi / 2, 0)); tube('br', [(s * (half - .02), HY, rod), (s * (half - .02), HY - .10, rod)], .008, br, 10)
    tie = 1.16
    for s in (-1, 1):
        N = 8.5
        def f(u, v, s=s):
            z = .015 + (rod - .02 - .015) * v; k = z
            def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
            w = .20 + (.60 - .20) * sm(tie - .02, rod - .1, z) ** 1.25 + (.14) * (1 - sm(.1, tie - .05, z)); gather = math.exp(-((z - tie) / .10) ** 2); out = half - .012 * gather
            uu = u + .018 * math.sin(z * 3.1 + u * 9 + s) + .012 * vnoise((u * 4, z * 1.2, s), 1.); amp = (.030 + .018 * (1 - sm(.6, 2.2, z))) * (1 - .45 * gather) * (.72 + .5 * abs(math.sin(u * 7.3 + s * 2))); ph = uu * N * TAU
            y = HY - .10 - .010 + amp * math.sin(ph) + .010 * math.sin(ph * .5 + z * 2) + .006 * vnoise((u * 9, z * 3, s), 1.3) - .02 * gather; x = s * (out - uu * w - .012 * math.sin(ph * 1. + 1.2)); 
            return (x, y, z)
        grid('curtain', f, 300, 110, mt, (1.4, 2.4), thick=.004)
        c = [(s * half, HY - .02, tie + .06), (s * (half - .02), HY - .17, tie + .02), (s * (half - .12), HY - .182, tie - .025), (s * (half - .215), HY - .15, tie - .01), (s * (half - .22), HY - .06, tie + .02)]; P = smoothpath(c, 10)
        for k in (0, 1): tube('cord', [p + Vector((0, .004 * math.cos(i * 1.1 + k * math.pi), .005 * math.sin(i * 1.1 + k * math.pi))) for i, p in enumerate(P)], .0052, cloth('#b98a3e', 1500), 10)
        q = P[22] + Vector((0, -.012, -.02)); ball('tk', .017, q, cloth('#b98a3e', 1500), 20)
        r = random.Random(5 + int(s))
        for i in range(46): a = i / 46 * TAU; rr = .011 * math.sqrt(r.random()); tube('fr', [q + Vector((rr * math.cos(a), rr * math.sin(a), -.010)), q + Vector((rr * 1.3 * math.cos(a), rr * 1.3 * math.sin(a), -.05)), q + Vector((rr * 1.45 * math.cos(a), rr * 1.45 * math.sin(a), -.092 - .005 * r.random()))], .0010, cloth('#b98a3e', 1500), 5)
    # гірлянда на карнизі
    p = []
    for i in range(3): a, b = -half - .04 + i * (2 * half + .08) / 3, -half - .04 + (i + 1) * (2 * half + .08) / 3; p += [(a + (b - a) * k, HY - .135, rod + .035 - .085 * 4 * k * (1 - k)) for k in np.linspace(0, 1, 14)[:-1]]
    garland(p + [(half + .04, HY - .135, rod + .035)], .058, 120, 12, 5, seed=21, pw=.09)

def table():
    T = TABLE; x, y, w, d, z = T['x'], T['y'], T['w'], T['d'], T['z']; wd = wood('walnut', 'X', .30, .25); wz = wood('walnut', 'Z', .32, .2)
    for i in range(5): q = d / 5; rbox('top', (w, q - .0008, .032), (x, y - d / 2 + q * (i + .5), z - .016), wd, .0035, 3)
    for s in (-1, 1): rbox('apr', (w - .20, .020, .085), (x, y + s * (d / 2 - .055), z - .032 - .042), wd, .003); rbox('apr', (.020, d - .16, .085), (x + s * (w / 2 - .075), y, z - .074), wood('walnut', 'Y', .3, .2), .003)
    p = [(.014, 0), (.020, .006), (.021, .03), (.015, .05), (.017, .07), (.022, .20), (.027, .36), (.030, .46), (.024, .50), (.033, .515), (.034, .53), (.026, .545), (.030, .56)]
    for a in (-1, 1):
        for b in (-1, 1): L = (x + a * (w / 2 - .075), y + b * (d / 2 - .055)); lathe('leg', p, (*L, 0), wz, 40); rbox('blk', (.062, .062, .175), (*L, z - .032 - .0875), wz, .004)
    # рушник: звисає спереду
    rt, rh = runner_texture('runner', (64, 108)); mt = textured('runner', rt, .95, rh, .7, .0012, .2); rw = .52; f0 = y - d / 2; back = y + d / 2 - .06; drop = .27; total = back - f0 + drop
    def run(u, v):
        s = v * total; X = x + (u - .5) * rw
        if s < drop: h = drop - s; return (X * 1 + .004 * math.sin(u * 14) * h / drop, f0 - .008 - .010 * math.sin(u * 11 + 1) * (h / drop) - .004, z - h + .002)
        return (X, f0 + (s - drop) - .006 * math.exp(-(s - drop) / .01), z + .0022)
    grid('runner', run, 90, 160, mt, (1, 1), thick=.0014); r = random.Random(3)
    for i in range(130): X = x - rw / 2 + rw * (i + .5) / 130; tube('fr', [(X, f0 - .012, z - drop + .002), (X + r.uniform(-.002, .002), f0 - .013, z - drop - .018), (X + r.uniform(-.004, .004), f0 - .012, z - drop - .036)], .0008, cloth('#d8c8a6', 1500), 4)

def eggbox():
    """картонна коробка з гніздами: 4-5-4, попереду смуга кольору фольги"""
    B = BOX; x, y, z, u = B['x'], B['y'], TABLE['z'] + .003, B['u']; w, d, h = B['w'], B['d'], B['h']; kr = M('kraft'); v = kr.coord(); n = kr.noise(v, 60., 5, .7); fib = kr.noise(kr.coord((40, 400, 400)), 1., 2); kr.p(Base_Color=kr.mix(n, lin('#8a633c'), lin('#b88d5c')), Roughness=.82, Normal=kr.bump(fib, .15, .0005)); K = kr.m
    from PIL import Image, ImageDraw
    pw, ph = 1720, 150; im = Image.new('RGB', (pw, ph), '#efe2c6'); g = ImageDraw.Draw(im)
    for X in range(pw):
        yy = 62 + 16 * math.sin(X / 95); g.line((X, 0, X, yy), '#c8501c'); g.line((X, yy, X, yy + 9), '#d99a35'); g.line((X, yy + 9, X, yy + 13), '#a81c18')
    p = os.path.join(TMP, 'boxprint.png'); im.save(p); pm = M('print'); pm.p(Base_Color=pm.image(p, pm.coord((1, 1, 1), 'UV')).outputs[0], Roughness=.34, Coat_Weight=.35)
    th = .0035
    for s in (-1, 1): rbox('side', (th, d, h), (x + s * (w / 2 - th / 2), y, z + h / 2), K, .0008)
    rbox('back', (w, th, h), (x, y + d / 2 - th / 2, z + h / 2), K, .0008); rbox('front', (w, th, h), (x, y - d / 2 + th / 2, z + h / 2), K, .0008); grid('print', lambda a, b: (x - w / 2 + a * w, y - d / 2 - .0004, z + .0006 + b * (h - .0012)), 1, 1, pm.m)
    cells = cells_(); ins = z + h * .72; N = 40
    # вкладка з отворами: навколо кожного гнізда заглибина
    o = rbox('insert', (w - 2 * th, d - 2 * th, .003), (x, y, ins - .0015), K, 0); cut = [lathe('cut', [(0, -.02), (.0262, -.02), (.0262, .02), (0, .02)], (cx, cy, ins), None, N) for cx, cy in cells]; me = join(cut, 'cuts'); q = link(bpy.data.objects.new('cuts', me)); q.hide_render = True; o.data.polygons.foreach_set('use_smooth', [False] * 6); m = o.modifiers.new('b', 'BOOLEAN'); m.object = q; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    for cx, cy in cells: lathe('nest', [(0, z + .004), (.012, z + .005), (.020, z + .011), (.0245, ins - .003), (.0262, ins + .0006), (.0285, ins + .0012), (.0292, ins)], (cx, cy, 0), K, 40)
    for s in (-1, 1): grid('flap', lambda a, b, s=s: (x + s * (w / 2 + b * .055), y - d / 2 + .012 + a * (d - .024), z + h - .001 - b * b * .012 + .002 * math.sin(a * 3)), 20, 8, K, thick=.0016)
    # кришка притулена ззаду ліворуч? натомість підставка для останнього яйця
    lathe('stand', [(0, 0), (.040, 0), (.043, .004), (.041, .010), (.020, .014), (.013, .022), (.013, .030), (.022, .037), (.031, .041), (.033, .046), (.029, .046), (.018, .043), (0, .041)], (x, LAST[1], z), metal('#b9853a', .22), 48)
def cells_():
    B = BOX; u = B['u']; rows = [4, 5, 4]; return [(B['x'] + (i - (n - 1) / 2) * 2.66 * u, B['y'] + B['d'] / 2 - .043 - r * 2.80 * u) for r, n in enumerate(rows) for i in range(n)]
LAST = (0., BOX['y'] + BOX['d'] / 2 + .062)

@once
def ceramic(c='#d9ccb0'):
    m = M('cer' + c); v = m.coord(); sp = m.ramp(m.noise(v, 260., 1, .5), [(.70, 0.), (.76, 1.)]).outputs[0]; m.p(Base_Color=m.mix(m.math('MULTIPLY', sp, .55), lin(c), lin('#5a4630')), Roughness=.24, Coat_Weight=.5, Coat_Roughness=.06, Normal=m.bump(m.noise(v, 18., 3), .12, .002)); return m.m
def mug(p, c='#d9ccb0', rot=0, cocoa=True):
    x, y, z = p; R, h = .041, .088; o = lathe('mug', [(0, 0), (R * .80, 0), (R * .92, .004), (R, .014), (R * 1.01, h * .55), (R, h - .003), (R * .97, h), (R * .93, h - .002), (R * .915, h * .5), (R * .86, .012), (0, .009)], (x, y, z), ceramic(c), 56)
    a = [(R * .96, 0, h * .80), (R * 1.35, 0, h * .84), (R * 1.70, 0, h * .60), (R * 1.52, 0, h * .33), (R * .98, 0, h * .24)]; t = tube('hnd', smoothpath(a, 8), .0062, ceramic(c), 14, flat=1.4); t.location = (x, y, z); t.rotation_euler = (0, 0, rot)
    if cocoa:
        lathe('cocoa', [(0, h * .84), (R * .925, h * .84)], (x, y, z), glossy('#4a2410', .18, .6), 40); r = random.Random(int(x * 100)); mm = M('marsh' + str(x)); mm.p(Base_Color=(.86, .80, .72, 1), Roughness=.75, Subsurface_Weight=.5, Subsurface_Scale=.006)
        for i in range(7): a = i * 2.4; rr = R * .62 * math.sqrt(i / 7); cushion('mm', (.0165, .0165, .0145), (x + rr * math.cos(a), y + rr * math.sin(a), z + h * .84 + .003 + .003 * r.random()), mm.m, .5, .1, .0003, (r.uniform(-.4, .4), r.uniform(-.4, .4), r.random() * 6), n=6)

def book(p, w, d, h, c, rot=0, title='#c9a56c'):
    x, y, z = p; root = link(bpy.data.objects.new('book', None)); root.location = (x, y, z); root.rotation_euler = (0, 0, rot); cl = cloth(c, 2600, .8, .3); pg = M('pages' + c + str(w)); v = pg.coord((1, 1, 1)); st = pg.n('TexWave', {'bands_direction': 'Z'}, Vector=v, Scale=90., Distortion=.8).outputs[1]; pg.p(Base_Color=pg.mix(st, lin('#b79f74'), lin('#dccba4')), Roughness=.9)
    rbox('p', (w - .006, d - .008, h - .006), (.002, 0, h / 2), pg.m, .001, 2, parent=root); rbox('c', (w, d, .0028), (0, 0, .0014), cl, .001, 2, parent=root); rbox('c', (w, d, .0028), (0, 0, h - .0014), cl, .001, 2, parent=root); rbox('s', (.004, d, h), (-w / 2 + .001, 0, h / 2), cl, .0018, 3, parent=root)
    for q in (-.32, .32): rbox('g', (.0046, .005, h * .98), (-w / 2 + .0006, q * d, h / 2), metal(title, .35), .0005, 1, parent=root)
def books_up(x, y, z, seq, axis='y', lean=0):
    """книжки стоять корінцем у кімнату (-x)"""
    r = random.Random(int(abs(y) * 1000)); t = 0
    for (th, h, dp, c) in seq:
        root = link(bpy.data.objects.new('bk', None)); root.location = (x, y + t + th / 2, z); root.rotation_euler = (lean if t else 0, 0, 0); cl = cloth(c, 2600, .75, .3); rbox('c', (dp, th, h), (0, 0, h / 2), cl, .0022, 3, parent=root); rbox('p', (dp - .004, th - .006, .002), (.003, 0, h), paint('#cdbb95', .9), 0, parent=root)
        for q in (.14, .20, .82): rbox('g', (.0006, th * .98, .0022 if q != .82 else .012), (-dp / 2 - .0002, 0, h * q), metal('#c9a56c', .35), 0, parent=root)
        t += th + .0012
    return t

def tablestuff():
    z = TABLE['z']; mug((-.335, 1.60, z), rot=2.5); candle((.355, 1.62, z), .024, .105, 1.5); candle((.445, 1.545, z), .021, .065, 1.1)
    # гілочки, шишки, кілька горіхів
    r = random.Random(4)
    for i in range(9): inst(twig(1 + i % 5), Matrix.LocRotScale(Vector((.40 + r.uniform(-.09, .09), 1.60 + r.uniform(-.07, .05), z + .010)), Euler((0, 0, r.random() * 6)), Vector((1, 1, 1)) * r.uniform(.7, 1.)), 'tw')
    for (a, b) in ((.29, 1.665), (.50, 1.63)): inst(cone(), Matrix.LocRotScale(Vector((a, b, z + .019)), Euler((1.4, .2, a * 9)), Vector((1, 1, 1)) * .95), 'cone')
    # тарілка з пряниками
    lathe('plate', [(0, .004), (.045, .004), (.062, .008), (.082, .016), (.084, .0175), (.080, .0175), (.060, .0105), (0, .0075)], (-.475, 1.42, z), ceramic('#cfc0a0'), 64); gb = M('ginger'); v = gb.coord(); gb.p(Base_Color=gb.mix(gb.noise(v, 90., 4), lin('#7a4319'), lin('#a8672e')), Roughness=.78, Normal=gb.bump(gb.noise(v, 160., 4), .3, .001)); ic = glossy('#e6dcc8', .5, .2)
    def cookie(p, kind, s, rot):
        n = 60; pts = []
        for i in range(n):
            a = TAU * i / n; R = (1 + .26 * abs(math.cos(a * 2.5)) ** 1.5) * .8 if kind == 'star' else 1. ; X, Y = R * math.cos(a), R * math.sin(a)
            if kind == 'heart': t = a; X = 1.0 * math.sin(t) ** 3; Y = (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 15
            pts.append((X * s, Y * s))
        V = [(*q, 0) for q in pts] + [(*q, .007) for q in pts]; o = obj('ck', V, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], gb.m, True); m = o.modifiers.new('b', 'BEVEL'); m.width = .0022; m.segments = 3; m.limit_method = 'ANGLE'; o.location = p; o.rotation_euler = rot
        tube('ic', [(q[0] * .80, q[1] * .80, .0076) for q in pts], .0009, ic, 6, True, o); 
        for i in range(5): ball('d', .0014, (s * .30 * math.cos(i * TAU / 5), s * .30 * math.sin(i * TAU / 5), .0076), ic, 8, parent=o)
    for (a, b, k, s, h, t) in ((-.50, 1.43, 'star', .034, .0125, .1), (-.452, 1.405, 'heart', .031, .013, -.12), (-.478, 1.445, 'heart', .031, .021, .22), (-.468, 1.40, 'star', .032, .0275, .10)): cookie((a, b, z + h), k, s, (t * .5, t, a * 60))

def chair():
    """віденський стілець із подушкою й накинутим пледом"""
    root = link(bpy.data.objects.new('chair', None)); root.location = (-.80, .86, 0); root.rotation_euler = (0, 0, math.radians(52)); wz, wx = wood('dark', 'Z', .28, .3), wood('dark', 'X', .28, .3); s = .21; sh = .455
    leg = [(.010, 0), (.014, .01), (.013, .06), (.018, .22), (.015, .25), (.019, .27), (.019, .40), (.014, .44)]
    for a in (-1, 1): o = lathe('l', leg, (a * s * .92, -s * .92, 0), wz, 28, (.05, a * .05, 0), root)
    for a in (-1, 1): tube('b', smoothpath([(a * s * .98, .27, 0), (a * s * .92, .215, .30), (a * s * .90, .205, .47), (a * s * .93, .235, .72), (a * s * .86, .285, .96)], 8), .0135, wz, 14, parent=root)
    tube('t', smoothpath([(-s * .86, .285, .95), (-s * .5, .305, .99), (0, .315, 1.0), (s * .5, .305, .99), (s * .86, .285, .95)], 8), .019, wx, 14, parent=root, flat=.7); tube('t2', smoothpath([(-s * .92, .225, .62), (0, .25, .63), (s * .92, .225, .62)], 8), .012, wx, 12, parent=root)
    for i in range(5): a = (i - 2) / 2 * .13; tube('sp', [(a, .236, .625), (a * 1.02, .268, .80), (a * 1.05, .305, .98)], .0065, wz, 10, parent=root)
    cushion('seat', (.44, .43, .034), (0, 0, sh), wx, .5, .0, 0, parent=root, n=16)
    for (p, q) in (((-s * .85, -s * .85, .20), (s * .85, -s * .85, .20)), ((-s * .87, -s * .85, .15), (-s * .93, .24, .15)), ((s * .87, -s * .85, .15), (s * .93, .24, .15))): tube('r', [p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2]), q], .008, wx, 10, parent=root)
    cushion('pad', (.40, .39, .055), (0, -.005, sh + .045), cloth('#7d1f22', 1800), .42, .35, .004, piping=cloth('#b98a3e', 1500), parent=root)
