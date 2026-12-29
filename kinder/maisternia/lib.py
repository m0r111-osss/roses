"""Інструменти: форми, матеріали, текстури. Усе в метрах, z вгору."""
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix, Euler
TMP = os.environ.get('KIN_TMP', '/tmp/kinder-tmp'); os.makedirs(TMP, exist_ok=True)
TAU = math.tau
rnd = random.Random(7)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o

# ---------- матеріали ----------
class M:
    """маленький конструктор вузлів"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.bs = s.t.nodes.new('ShaderNodeBsdfPrincipled'); s.t.links.new(s.bs.outputs[0], s.out.inputs[0])
    def n(s, kind, props=None, **inp):
        q = s.t.nodes.new('ShaderNode' + kind)
        for k, v in (props or {}).items(): setattr(q, k, v)
        for k, v in inp.items(): s.set(q, k.replace('_', ' '), v)
        return q
    def set(s, q, k, v):
        i = q.inputs[int(k[1:])] if k[0] == '#' else q.inputs[k]
        if hasattr(v, 'outputs'): v = v.outputs[0]
        if hasattr(v, 'links') and hasattr(v, 'node'): s.t.links.new(v, i)
        else: i.default_value = v
    def p(s, **k):
        for a, v in k.items(): s.set(s.bs, a.replace('_', ' '), v)
        return s
    def ramp(s, fac, stops, mode='LINEAR'):
        q = s.t.nodes.new('ShaderNodeValToRGB'); e = q.color_ramp.elements; q.color_ramp.interpolation = mode
        while len(e) < len(stops): e.new(.5)
        for a, (x, c) in zip(e, stops): a.position = x; a.color = (*c, 1) if hasattr(c, '__len__') else (c, c, c, 1)
        s.set(q, '#0', fac); return q
    def mix(s, f, a, b, mode='MIX'):
        q = s.t.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = mode
        for i, v in ((0, f), (6, a), (7, b)): s.set(q, '#%d' % i, (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v)
        return q.outputs[2]
    def math(s, op, a, b=0.):
        q = s.t.nodes.new('ShaderNodeMath'); q.operation = op; s.set(q, '#0', a); s.set(q, '#1', b); return q.outputs[0]
    def coord(s, scale=(1, 1, 1), kind='Object', rot=(0, 0, 0), rand=0):
        c = s.t.nodes.new('ShaderNodeTexCoord'); m = s.t.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = scale; m.inputs['Rotation'].default_value = rot; s.t.links.new(c.outputs[kind], m.inputs[0])
        if rand:
            i = s.t.nodes.new('ShaderNodeObjectInfo'); v = s.t.nodes.new('ShaderNodeCombineXYZ'); k = s.math('MULTIPLY', i.outputs['Random'], rand)
            for j in range(3): s.t.links.new(k, v.inputs[j])
            s.t.links.new(v.outputs[0], m.inputs['Location'])
        return m.outputs[0]
    def noise(s, vec, scale, detail=4., rough=.55, dist=0.):
        return s.n('TexNoise', Vector=vec, Scale=scale, Detail=detail, Roughness=rough, Distortion=dist).outputs[0]
    def bump(s, h, strength=.3, dist=.002, normal=None):
        q = s.n('Bump', Height=h, Strength=strength, Distance=dist)
        if normal: s.set(q, 'Normal', normal)
        return q.outputs[0]
    def image(s, path, vec=None, data=False, interp='Cubic'):
        q = s.t.nodes.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(path, check_existing=True); q.interpolation = interp
        if data: q.image.colorspace_settings.name = 'Non-Color'
        if vec: s.t.links.new(vec, q.inputs[0])
        return q

_cache = {}
def once(f):
    def g(*a, **k):
        key = (f.__name__, a, tuple(sorted(k.items())))
        if key not in _cache: _cache[key] = f(*a, **k)
        return _cache[key]
    return g

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

@once
def wood(name='walnut', axis='X', gloss=.38, coat=0., scale=1.):
    """дерево: річні кільця, волокна вздовж осі, пори"""
    pal = {'walnut': ('#3a2113', '#6b4024', '#8a5a35'), 'oak': ('#6a4526', '#9a6b3e', '#b98a55'), 'dark': ('#24140c', '#402415', '#5a3620'), 'pine': ('#a87443', '#c99459', '#dcb27c'), 'cherry': ('#4c2010', '#7d3c1f', '#9d5630'), 'beam': ('#2c1a10', '#4a2e1c', '#664429')}[name]
    a, b, c = map(lin, pal); m = M('wood-' + name + axis); idx = 'XYZ'.index(axis)
    def V(al, ac): k = [ac * scale] * 3; k[idx] = al * scale; return m.coord(tuple(k), rand=37)
    flow = m.noise(V(.7, 4.5), 1.6, 3, .5, .4)                       # широкі світліші й темніші смуги
    ringv = V(.32, 5.); w = m.n('TexNoise', Vector=ringv, Scale=1.5, Detail=2., Roughness=.4, Distortion=.2).outputs[0]; ring = m.math('FRACT', m.math('MULTIPLY', w, 9.)); ring = m.ramp(ring, [(0., .15), (.55, .75), (.93, 1.), (1., .15)]).outputs[0]
    fib = m.noise(V(3., 130.), 1., 3, .6)
    f = m.math('ADD', m.math('ADD', m.math('MULTIPLY', flow, .55), m.math('MULTIPLY', ring, .22)), m.math('MULTIPLY', fib, .30))
    col = m.ramp(f, [(.34, a), (.56, b), (.80, c)]).outputs[0]
    pr = m.ramp(m.noise(V(9., 330.), 1., 2, .5), [(.34, .35), (.46, 1.)]).outputs[0]; col = m.mix(.45, col, pr, 'MULTIPLY')
    tone = m.n('ObjectInfo').outputs['Random']; hsv = m.n('HueSaturation', Color=col, Value=m.math('ADD', m.math('MULTIPLY', tone, .30), .85), Saturation=.94)
    ro = m.math('ADD', m.math('MULTIPLY', fib, .20), gloss - .10)
    m.p(Base_Color=hsv, Roughness=ro, Normal=m.bump(m.mix(.5, f, pr), .30, .0007), Coat_Weight=coat, Coat_Roughness=.18); return m.m

@once
def plaster(c='#c9b48c', rough=.93, grain=1.):
    m = M('plaster' + c); v = m.coord(); big = m.noise(v, 1.6, 5, .6); fine = m.noise(v, 42., 6, .62); trowel = m.noise(m.coord((3, 3, 1.3)), 5., 3, .5, 1.6)
    a = lin(c); col = m.mix(m.ramp(big, [(.3, 0.), (.7, 1.)]).outputs[0], tuple(x * .90 for x in a), tuple(min(1, x * 1.05) for x in a))
    m.p(Base_Color=col, Roughness=rough, Normal=m.bump(m.mix(.45, trowel, fine), .30 * grain, .004)); return m.m

@once
def paint(c, rough=.42, wear=0.):
    m = M('paint' + c); v = m.coord(); n = m.noise(v, 26., 5, .6); a = lin(c)
    m.p(Base_Color=m.mix(m.noise(v, 3., 4), tuple(x * .86 for x in a), a), Roughness=m.math('ADD', m.math('MULTIPLY', n, .2), rough - .1), Normal=m.bump(n, .12, .0012)); return m.m

@once
def metal(c='#c8923c', rough=.28):
    m = M('metal' + c); v = m.coord(); m.p(Base_Color=(*lin(c), 1), Metallic=1., Roughness=m.math('ADD', m.math('MULTIPLY', m.noise(v, 30., 4), .22), rough - .10)); return m.m

@once
def glossy(c, rough=.22, coat=.5, sss=0.):
    m = M('gloss' + c); m.p(Base_Color=(*lin(c), 1), Roughness=rough, Coat_Weight=coat, Coat_Roughness=.08, Subsurface_Weight=sss, Subsurface_Scale=.01); return m.m

@once
def velvet(c, c2=None):
    a = lin(c); m = M('velvet' + c); v = m.coord(); n = m.noise(v, 5., 4, .6); f = m.noise(v, 420., 2, .6); fold = m.n('LayerWeight', Blend=.55).outputs[1]
    col = m.mix(m.ramp(n, [(.35, 0.), (.65, 1.)]).outputs[0], tuple(x * .72 for x in a), a); col = m.mix(m.ramp(fold, [(.25, 0.), (.95, 1.)]).outputs[0], col, tuple(min(1, x * 2.1 + .015) for x in (lin(c2) if c2 else a)))
    m.p(Base_Color=col, Roughness=.86, Sheen_Weight=.75, Sheen_Roughness=.32, Sheen_Tint=(*[min(1, x * 2.6 + .10) for x in a], 1), Normal=m.bump(f, .22, .0012)); m.set(m.bs, 'Specular IOR Level', .15); return m.m

@once
def cloth(c, scale=900., rough=.95, bump=.5):
    a = lin(c); m = M('cloth' + c); uv = m.coord((1, 1, 1), 'UV'); w = [m.n('TexWave', {'bands_direction': d}, Vector=uv, Scale=scale / 20, Distortion=.6, Detail=1.).outputs[1] for d in ('X', 'Y')]
    h = m.math('MULTIPLY', w[0], w[1]); n = m.noise(m.coord(), 7., 4)
    m.p(Base_Color=m.mix(n, tuple(x * .80 for x in a), a), Roughness=rough, Sheen_Weight=.25, Normal=m.bump(h, bump, .0006)); return m.m

@once
def emit(c, power, name='e', nee=False):
    m = M('emit' + name + c); m.p(Base_Color=(0, 0, 0, 1), Emission_Color=(*lin(c), 1), Emission_Strength=power); m.m.cycles.emission_sampling = 'FRONT' if nee else 'NONE'; return m.m

@once
def glass(c='#ffffff', rough=0.):
    m = M('glass' + c); t = m.t; g = m.n('BsdfGlass', Color=(*lin(c), 1), Roughness=rough, IOR=1.45); tr = m.n('BsdfTransparent', Color=(*[.93 * x for x in lin(c)], 1)); lp = m.n('LightPath'); mx = m.n('MixShader', Fac=m.math('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']))
    t.links.new(g.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], m.out.inputs[0]); return m.m

def textured(name, path, rough=.9, height=None, hs=.6, hd=.002, sheen=.3, tint=None, uv=(1, 1, 1)):
    m = M(name); v = m.coord(uv, 'UV'); c = m.image(path, v).outputs[0]; n = m.noise(m.coord(), 6., 4)
    c = m.mix(.35, c, m.ramp(n, [(.3, .62), (.7, 1.)]).outputs[0], 'MULTIPLY'); m.p(Base_Color=c, Roughness=rough, Sheen_Weight=sheen)
    if height: m.p(Normal=m.bump(m.image(height, v, True).outputs[0], hs, hd))
    return m.m

# ---------- текстури, намальовані числами ----------
def save(name, a):
    from PIL import Image
    p = os.path.join(TMP, name + '.png'); a = np.clip(a, 0, 1); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(p); return p

@once
def knit_height(cable=False):
    """лицьова в'язка: косички з петель; cable додає товсту косу. Плитка безшовна."""
    n = 512; y, x = np.mgrid[0:n, 0:n] / n; k = 4 if cable else 8; X = x * k; Y = y * k * 1.25; h = np.zeros((n, n))
    fx = X % 1; s = np.where(fx < .5, fx * 2, (1 - fx) * 2); yy = Y + (.55 * s)
    fy = yy % 1.25 / 1.25; leg = np.exp(-((fy - .5) / .30) ** 2) * np.sin(np.pi * np.clip(s, .02, 1)) ** .5; strand = .10 * np.sin((fy * 3 + s * 2) * TAU); h = leg * (.86 + strand)
    if cable:
        for ph in (0, .5):
            cx = .5 + .15 * np.sin(TAU * (y + ph)); d = np.abs(x - cx) / .115; front = .75 + .35 * np.cos(TAU * (y + ph)); c = np.sqrt(np.clip(1 - d ** 2, 0, 1)) * front * (.86 + .14 * np.sin((y * 14 + (x - cx) * 16 * np.sign(front - .75)) * TAU)); h = np.maximum(h * .42, c)
    h = h - h.min(); return save('knit%d' % cable, h / h.max())

STAR = ["....#....#....", "...###..###...", "..#####.#####."]
def cross(chart, pal, px=14, ground='#e9ddc4'):
    """вишивка хрестиком: кожна клітинка чарту стає хрестиком на льоні"""
    H, W = chart.shape; g = np.array(lin(ground)); yy, xx = np.mgrid[0:H * px, 0:W * px]; fx = (xx % px + .5) / px; fy = (yy % px + .5) / px
    r = np.random.default_rng(3); weave = .90 + .06 * np.sin(xx * TAU / 3.5) + .06 * np.sin(yy * TAU / 3.5); img = g[None, None] * (weave[..., None] + r.normal(0, .02, weave.shape)[..., None]); hgt = .25 * (weave - .78) / .24
    a = np.abs(fx - fy); b = np.abs(fx + fy - 1); arm = np.maximum(np.clip(1 - a / .26, 0, 1), np.clip(1 - b / .26, 0, 1)) ** .6; edge = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)); arm = arm * np.clip(edge / .05, 0, 1)
    idx = np.kron(chart, np.ones((px, px), int))
    for i, c in enumerate(pal, 1):
        m = (idx == i) * np.clip(arm * 1.7, 0, 1); col = np.array(lin(c)); sh = (.62 + .5 * arm)[..., None]; img = img * (1 - m[..., None]) + col * sh * m[..., None]; hgt = np.maximum(hgt, m * (.45 + .55 * arm))
    img = np.clip(img, 0, 1); srgb = np.where(img < .0031308, img * 12.92, 1.055 * np.maximum(img, 1e-6) ** (1 / 2.4) - .055); return srgb, hgt

def star_chart(m=5):
    """восьмикутна ружа: вісім ромбів навколо центру"""
    n = 4 * m + 3; c = n // 2; q = np.zeros((n, n), int)
    for x in range(1, m + 1):
        for y in range(x + 1, x + m + 1):
            for (u, v) in ((x, y), (y, x)):
                for a in (-1, 1):
                    for b in (-1, 1): q[c + a * v, c + b * u] = 2 if (y - x == (m + 1) // 2 and 1 < x < m) else 1
    q[c, c] = 3
    for d in range(1, m + 1):
        for a in (-1, 1):
            for b in (-1, 1): q[c + a * d, c + b * d] = 3 if d % 2 else 0
    return q

def runner_texture(name, cells=(60, 96), pal=('#a3151c', '#2a1512', '#b98030')):
    W, H = cells; q = np.zeros((H, W), int); s = star_chart()
    def put(cx, cy):
        for y in range(23):
            for x in range(23):
                X, Y = cx + x - 11, cy + y - 11
                if 0 <= X < W and 0 <= Y < H and s[y, x]: q[Y, X] = s[y, x]
    for x in range(W):
        for (y, c) in ((2, 1), (3, 1), (H - 3, 1), (H - 4, 1)): q[y, x] = c
        t = x % 8; z = abs(t - 4)
        for b, d in ((6, 1), (H - 7, -1)):
            q[b + d * z, x] = 2 if z % 2 else 1
    n = max(1, W // 26)
    for r in range(2):
        cy = 24 if r == 0 else H - 25
        for i in range(n):
            cx = int((i + .5) * W / n); put(cx, cy)
        for i in range(n + 1):
            cx = int(i * W / n)
            for d in range(-5, 6):
                for e in range(-5, 6):
                    if abs(d) + abs(e) in (5, 3, 0) and 0 <= cx + d < W: q[cy + e, cx + d] = 2 if abs(d) + abs(e) == 5 else 3
    img, h = cross(q, pal); return save(name, img), save(name + '-h', h)

def rug_texture(name='rug', w=1500, h=1100):
    """килим: темно-червоне поле, кайма, ромби й зірки; трохи витертий"""
    r = np.random.default_rng(5); cw, ch = 250, 178; q = np.zeros((ch, cw), int); X, Y = np.meshgrid(np.arange(cw), np.arange(ch)); e = np.minimum(np.minimum(X, cw - 1 - X), np.minimum(Y, ch - 1 - Y))
    q[:] = 1; q[e < 27] = 2; q[e <= 2] = 4; q[(e == 4) | (e == 26) | (e == 23)] = 3; q[(e == 5) | (e == 22)] = 5
    S5, S3 = star_chart(5), star_chart(3)
    def put(cx, cy, S, c1, c2, c3):
        n = len(S); x0, y0 = cx - n // 2, cy - n // 2
        for y in range(n):
            for x in range(n):
                if S[y, x] and 0 <= x0 + x < cw and 0 <= y0 + y < ch: q[y0 + y, x0 + x] = (c1, c2, c3)[S[y, x] - 1]
    # поле: дрібна сітка ромбів, посередині медальйон зі ступінчастим краєм
    fx, fy = X - cw // 2, Y - ch // 2; inner = e > 27; g = (np.abs(fx) + np.abs(fy)) % 12; q[inner & (g == 0)] = 4; q[inner & ((np.abs(fx) % 12 == 0) & (np.abs(fy) % 12 == 6))] = 3
    st = np.abs(fx) / 76 + np.abs(fy) / 50
    for lim, c in ((1., 3), (.965, 2), (.86, 5), (.83, 1), (.50, 3), (.46, 2)): q[inner & (st < lim)] = c
    band = inner & (st < .83) & (st > .5); q[band & ((np.abs(fx) + np.abs(fy)) % 8 == 0)] = 4
    put(cw // 2, ch // 2, S5, 3, 1, 5)
    for a in (-1, 1): put(cw // 2 + a * 45, ch // 2, S3, 3, 5, 3); put(cw // 2, ch // 2 + a * 29, S3, 3, 5, 3)
    for a in (-1, 1):
        for b in (-1, 1): put(cw // 2 + a * 80, ch // 2 + b * 44, S5, 3, 2, 5); put(cw // 2 + a * 52, ch // 2 + b * 48, S3, 5, 3, 3); put(cw // 2 + a * 84, ch // 2 + b * 18, S3, 5, 3, 3)
    for i in range(16): put(int((i + .5) * cw / 16), 14, S3, 3 if i % 2 else 1, 5, 5); put(int((i + .5) * cw / 16), ch - 15, S3, 3 if i % 2 else 1, 5, 5)
    for i in range(11): put(14, int((i + .5) * ch / 11), S3, 3 if i % 2 else 1, 5, 5); put(cw - 15, int((i + .5) * ch / 11), S3, 3 if i % 2 else 1, 5, 5)
    pal = np.array([(0, 0, 0), lin('#6d1a1c'), lin('#25283a'), lin('#b8945c'), lin('#451013'), lin('#cbb892')]); k = 8; idx = np.kron(q, np.ones((k, k), int)); img = pal[idx]
    img = img * (1 + r.normal(0, .10, (ch, cw)).repeat(k, 0).repeat(k, 1))[..., None]; yy, xx = np.mgrid[0:ch * k, 0:cw * k]; knot = .74 + .26 * np.abs(np.sin((xx + .5) * np.pi / 8)) ** .5 * np.abs(np.sin((yy + .5) * np.pi / 8)) ** .5; lines = 1 - .10 * (np.sin(yy * .11 + 2 * np.sin(yy * .013)) > .8)
    img = np.clip(img * (knot * lines)[..., None], 0, 1); srgb = np.where(img < .0031308, img * 12.92, 1.055 * np.maximum(img, 1e-6) ** (1 / 2.4) - .055); return save(name, srgb), save(name + '-h', knot)

# ---------- форми ----------
def obj(name, verts, faces, mat=None, smooth=True, uvs=None, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.update()
    if uvs is not None:
        l = me.uv_layers.new(name='UV'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); u = np.asarray(uvs, float)
        l.data.foreach_set('uv', (u[vi] if len(u) == len(verts) else u).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    if mat: me.materials.append(mat)
    return link(o, parent)

def grid(name, f, nu, nv, mat, size=(1, 1), closed=False, thick=0, sub=0, parent=None):
    """поверхня f(u, v) -> точка; uv у метрах через size"""
    P = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; F = [(a, a + 1, a + nu + 2, a + nu + 1) for j in range(nv) for i in range(nu) for a in [j * (nu + 1) + i]]
    U = [(i / nu * size[0], j / nv * size[1]) for j in range(nv + 1) for i in range(nu + 1)]; o = obj(name, P, F, mat, True, U, parent)
    if closed: m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4
    if thick: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = 0
    if sub: m = o.modifiers.new('ss', 'SUBSURF'); m.levels = m.render_levels = sub
    return o

def rbox(name, size, loc, mat, bevel=.004, seg=3, rot=(0, 0, 0), parent=None):
    x, y, z = [s / 2 for s in size]; V = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(name, V, F, mat, True, None, parent); o.location = loc; o.rotation_euler = rot
    if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = min(bevel, min(size) * .49); m.segments = seg; m.harden_normals = True; m.limit_method = 'NONE'
    boxuv(o); return o

def boxuv(o):
    me = o.data; l = me.uv_layers.new(name='UV') if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i])); i, j = [(1, 2), (0, 2), (0, 1)][a]
        for k in p.loop_indices: v = me.vertices[me.loops[k].vertex_index].co; l.data[k].uv = (v[i], v[j])

def lathe(name, prof, loc, mat, n=48, rot=(0, 0, 0), parent=None, smooth=True, sub=0, sharp=40):
    V = [(r * math.cos(a), r * math.sin(a), z) for r, z in prof for a in [TAU * i / n for i in range(n)]]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    if prof[0][0] > 1e-5: F.append(tuple(reversed(range(n))))
    if prof[-1][0] > 1e-5: F.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
    s = [0]
    for a, b in zip(prof, prof[1:]): s.append(s[-1] + math.dist(a, b))
    R = max(p[0] for p in prof); o = obj(name, V, F, mat, smooth, [(i / n * TAU * R, s[j]) for j in range(len(prof)) for i in range(n)], parent); o.location = loc; o.rotation_euler = rot
    if sharp: 
        try: o.data.set_sharp_from_angle(angle=math.radians(sharp))
        except Exception: pass
    return o

def smoothpath(pts, n=8):
    """Кетмул-Ром через точки"""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]

def tube(name, pts, r, mat, n=12, closed=False, parent=None, flat=1., uvk=1.):
    """трубка вздовж шляху; r число або функція від 0..1; flat сплющує"""
    P = [Vector(p) for p in pts]; N = len(P); f = r if callable(r) else (lambda k: r); V, U, F = [], [], []; T = [(P[(i + 1) % N] - P[i - 1] if closed else P[min(i + 1, N - 1)] - P[max(i - 1, 0)]).normalized() for i in range(N)]
    a = T[0].orthogonal().normalized()
    if abs(T[0].z) < .9: a = T[0].cross(Vector((0, 0, 1))).normalized()
    s = 0
    for i in range(N):
        a = (a - T[i] * a.dot(T[i])).normalized(); b = T[i].cross(a); R = f(i / (N - 1)); s += (P[i] - P[i - 1]).length if i else 0
        for j in range(n + 1): w = TAU * j / n; V.append(P[i] + a * (math.cos(w) * R) + b * (math.sin(w) * R * flat)); U.append((j / n * TAU * (R if not callable(r) else f(.3)) * uvk, s * uvk))
    M_ = N if closed else N - 1
    for i in range(M_):
        for j in range(n): q = i * (n + 1) + j; w = (i + 1) % N * (n + 1) + j; F.append((q, q + 1, w + 1, w))
    if not closed: F.append(tuple(range(n, -1, -1))); F.append(tuple((N - 1) * (n + 1) + j for j in range(n + 1)))
    o = obj(name, V, F, mat, True, U, parent); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-5; return o

def ball(name, r, loc, mat, seg=32, scale=(1, 1, 1), rot=(0, 0, 0), parent=None):
    n = seg // 2; o = lathe(name, [(max(0, math.sin(math.pi * i / n)) * r, -math.cos(math.pi * i / n) * r) for i in range(n + 1)], loc, mat, seg, rot, parent, sharp=0); o.scale = scale; m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-6; return o

def vnoise(p, s, seed=0):
    from mathutils import noise; return noise.noise(Vector((p[0] * s + seed * 13.7, p[1] * s + seed * 5.3, p[2] * s - seed * 9.1)))

def cushion(name, size, loc, mat, e=.30, crown=.12, wrinkle=.004, rot=(0, 0, 0), seed=1, piping=None, parent=None, n=28, uv=1.):
    """набивна подушка меблів: заокруглений паралелепіпед, що трохи надутий"""
    X, Y, Z = [s / 2 for s in size]; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True); R = min(X, Y, Z) * min(1, e * 2.4)
    for v in bm.verts:
        c = v.co; q = Vector((c.x * X, c.y * Y, c.z * Z)); inn = Vector((max(-X + R, min(X - R, q.x)), max(-Y + R, min(Y - R, q.y)), max(-Z + R, min(Z - R, q.z)))); d = q - inn; p = inn + (d.normalized() * R if d.length > 1e-9 else d)
        bul = [1 - abs(c[i]) ** 2.2 for i in range(3)]; p.z += (1 if c.z > 0 else -1) * abs(c.z) ** 3 * crown * Z * bul[0] ** .6 * bul[1] ** .6; p.x += (1 if c.x > 0 else -1) * abs(c.x) ** 3 * crown * X * .30 * bul[1] * bul[2]; p.y += (1 if c.y > 0 else -1) * abs(c.y) ** 3 * crown * Y * .30 * bul[0] * bul[2]
        w = vnoise(p, 9, seed) * wrinkle + vnoise(p, 24, seed) * wrinkle * .35; v.co = p + d.normalized() * w if d.length > 1e-9 else p + Vector((0, 0, w))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(mat); o = link(bpy.data.objects.new(name, me), parent); boxuv(o); o.location = loc; o.rotation_euler = rot
    if uv != 1:
        for d in me.uv_layers[0].data: d.uv *= uv
    if piping:
        for s in (-1, 1):
            rr = R * .72; z = s * (Z - R * .30); a, b = X - R * .28, Y - R * .28; pts = []
            for cx, cy, a0 in ((a - rr, b - rr, 0), (-a + rr, b - rr, 1), (-a + rr, -b + rr, 2), (a - rr, -b + rr, 3)):
                for i in range(7): w = (a0 + i / 6) * TAU / 4; pts.append((cx + rr * math.cos(w), cy + rr * math.sin(w), z))
            dense = []
            for i in range(len(pts)):
                p, q = Vector(pts[i]), Vector(pts[(i + 1) % len(pts)]); k = max(1, int((q - p).length / .02)); dense += [p.lerp(q, j / k) for j in range(k)]
            tube(name + '-pip', dense, .0045, piping, 8, True, o)
    return o

def pillow(name, w, h, d, loc, mat, rot=(0, 0, 0), seed=1, sag=0., n=40, uv=1., parent=None):
    """диванна подушка: защіпнуті кути, пухкий центр, складки від країв"""
    V, U, F = [], [], []
    for s in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = i / n * 2 - 1, j / n * 2 - 1; k = (1 - abs(a) ** 2.6) * (1 - abs(b) ** 2.6); pin = 1 - .085 * (1 - abs(b) ** 2) * abs(a) ** 2 * 1; pin2 = 1 - .085 * (1 - abs(a) ** 2) * abs(b) ** 2
                z = s * d / 2 * max(0, k) ** .42; fold = math.sin(math.atan2(b, a) * 14 + seed) * .012 * d / .15 * (max(abs(a), abs(b)) ** 3) * k ** .3; z += s * fold + s * .006 * vnoise((a * 3, b * 3, s), 1.2, seed); V.append((a * w / 2 * pin, b * h / 2 * pin2 - sag * (1 - b) * abs(z), z)); U.append(((i / n) * w * uv, (j / n) * h * uv))
    N = (n + 1) ** 2
    for s in (0, 1):
        for j in range(n):
            for i in range(n): q = s * N + j * (n + 1) + i; f = (q, q + 1, q + n + 2, q + n + 1); F.append(f if s == 0 else f[::-1])
    o = obj(name, V, F, mat, True, U, parent); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-5; o.location = loc; o.rotation_euler = rot; return o

def extrude(name, prof, a, b, mat, parent=None):
    """профіль [(виступ від стіни, висота)] уздовж відрізка a→b; виступ ліворуч від напрямку"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); n = Vector((-d.y, d.x, 0)); V = [p + n * o + Vector((0, 0, z)) for p in (a, b) for o, z in prof]; k = len(prof)
    F = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k))]; return obj(name, V, F, mat, False, None, parent)

def light(name, loc, color, power, radius=.02, group='rest', kind='POINT', size=None, rot=(0, 0, 0)):
    l = bpy.data.lights.new(name, kind); l.color = color; l.energy = power
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
    else: l.shadow_soft_size = radius
    o = link(bpy.data.objects.new(name, l)); o.location = loc; o.rotation_euler = rot; o.lightgroup = group
    if kind == 'AREA': o.visible_camera = False
    return o

def fur(name, roots, length, mat, width=.0006, seg=6, clumps=900, seed=1, lay=.5):
    """пухнастий ворс справжніми волосками, зібраними в пасма"""
    from mathutils.kdtree import KDTree
    r = np.random.default_rng(seed); N = len(roots); c = bpy.data.hair_curves.new(name); c.add_curves([seg] * N); idx = r.choice(N, clumps, replace=False); C = roots[idx]; kd = KDTree(clumps); [kd.insert(q, i) for i, q in enumerate(C)]; kd.balance(); near = np.array([kd.find(q)[1] for q in roots])
    cd = np.stack([np.sin(C[:, 0] * 7 + C[:, 1] * 3), np.cos(C[:, 1] * 6 - C[:, 0] * 4), np.zeros(clumps)], 1) * lay + r.normal(0, .35, (clumps, 3)) + np.array([0, 0, .75]); cd /= np.linalg.norm(cd, axis=1, keepdims=True); cl = length * r.uniform(.7, 1.2, clumps); tip = C + cd * cl[:, None]; tip[:, 2] = np.maximum(tip[:, 2], C[:, 2] + .012)
    P = np.zeros((N, seg, 3)); T = tip[near] + r.normal(0, .0035, (N, 3)); mid = roots + np.array([0, 0, 1.]) * (cl[near] * .55)[:, None] + r.normal(0, .003, (N, 3)); ph = r.random(clumps)[near] * TAU
    for k in range(seg): t = k / (seg - 1); P[:, k] = roots * (1 - t) ** 2 + mid * 2 * t * (1 - t) + T * t * t; w = .0028 * t; P[:, k, 0] += w * np.sin(t * 7 + ph); P[:, k, 1] += w * np.cos(t * 7 + ph)
    c.attributes['position'].data.foreach_set('vector', P.ravel().astype(np.float32)); a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(np.linspace(1, .3, seg) * width, N).astype(np.float32)); c.materials.append(mat); return link(bpy.data.objects.new(name, c))

def join(objs, name):
    """злити об'єкти з модифікаторами в один меш (для хвої)"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); mats = []
    for o in objs:
        me = o.evaluated_get(dg).to_mesh(); idx = []
        for m in o.data.materials:
            if m not in mats: mats.append(m)
            idx.append(mats.index(m))
        n0 = len(bm.faces); me.transform(o.matrix_world); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: f.material_index = idx[f.material_index] if idx else 0
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for o in objs: bpy.data.objects.remove(o)
    return me

def inst(me, mat4, name='i', parent=None):
    o = link(bpy.data.objects.new(name, me), parent); o.matrix_world = mat4; return o
