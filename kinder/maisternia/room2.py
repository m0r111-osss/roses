"""Друга половина кімнати: полиця, комод, двері, фото, диван, камін, ялинка, крісло, світло."""
from room import *

def fontpath():
    p = os.path.join(TMP, 'pen.ttf')
    if not os.path.exists(p):
        import re, base64
        from fontTools.ttLib import TTFont
        css = open(os.path.join(os.path.dirname(__file__), '..', 'shryft.css')).read()
        for name, d in re.findall(r"font-family:\s*['\"]?(\w+)['\"]?.*?base64,([A-Za-z0-9+/=]+)", css, re.S):
            q = os.path.join(TMP, name + '.woff2'); open(q, 'wb').write(base64.b64decode(d)); f = TTFont(q); f.flavor = None; f.save(os.path.join(TMP, name + '.ttf'))
            if ord('Е') in f.getBestCmap(): f.save(p)
    return p
def text(body, size, loc, rot, mat, extrude=.002, bevel=.0008, font=None, res=6, offset=0.):
    c = bpy.data.curves.new('txt', 'FONT'); c.body = body; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = extrude; c.bevel_depth = bevel; c.bevel_resolution = 2; c.resolution_u = res; c.offset = offset
    if font: c.font = bpy.data.fonts.load(font, check_existing=True)
    c.materials.append(mat); o = link(bpy.data.objects.new('txt', c)); o.location = loc; o.rotation_euler = rot; return o

R1 = (math.pi / 2, 0, -math.pi / 2)   # лицем від стіни 1 у кімнату
def string(points, sag, n, seed=0, z=0, le=2, pw=.05, mat=None):
    """дріт із вогниками між точками"""
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b); f = lambda k: a.lerp(b, k) - Vector((0, 0, sag * 4 * k * (1 - k))); tube('wire', [f(k / 14) for k in range(15)], .0011, mat or paint('#1c2a1c', .5), 5)
        for i in range(n): p = f((i + .5) / n); lathe('sock', [(0, 0), (.0026, 0), (.0030, -.008), (0, -.008)], p, paint('#1c2a1c', .5), 10); bulb(p - Vector((0, 0, .014)), light_every=le, pw=pw)

def shelf():
    S = SHELF; x = HX; w, d = S['w'], S['d']; wy, wz = wood('walnut', 'Y', .32, .2), wood('walnut', 'Z', .32, .2); t = .018; lo, hi = S['z'][0] - t, S['top']
    for i in range(7): q = w / 7; rbox('bk', (.008, q - .0009, hi - lo), (x - .005, S['y'] - w / 2 + q * (i + .5), (hi + lo) / 2), wz, .0014, 2)
    for z in S['z']: rbox('sh', (d, w, t), (x - d / 2, S['y'], z - t / 2), wy, .0028, 3)
    rbox('top', (d + .024, w + .076, .022), (x - d / 2 - .012, S['y'], hi + .011), wy, .005, 4); rbox('bot', (d + .012, w + .056, .016), (x - d / 2 - .006, S['y'], lo - .008), wy, .004, 3)
    for s in (-1, 1): rbox('sd', (d, t, hi - lo), (x - d / 2, S['y'] + s * (w / 2 + t / 2), (hi + lo) / 2), wz, .0028, 3)
    for s in (-1, 1): # кронштейни
        P = smoothpath([(x - .004, 0, lo - .13), (x - .03, 0, lo - .10), (x - .05, 0, lo - .05), (x - .12, 0, lo - .018)], 6); o = tube('kr', P, .008, wz, 10, flat=1.6); o.location.y = S['y'] + s * w * .36
    for z in S['z'][1:] + [hi + t]: string([(x - d + .012, S['y'] - w / 2 + .01, z - t - .003), (x - d + .012, S['y'] - w / 6, z - t - .003), (x - d + .012, S['y'] + w / 6, z - t - .003), (x - d + .012, S['y'] + w / 2 - .01, z - t - .003)], .018, 4, pw=.045)
    p = []; W = w + .10
    for i in range(3): a, b = -W / 2 + i * W / 3, -W / 2 + (i + 1) * W / 3; p += [(x - d - .012, S['y'] + a + (b - a) * k, hi + .036 - .022 * 4 * k * (1 - k)) for k in np.linspace(0, 1, 9)[:-1]]
    garland(p + [(x - d - .012, S['y'] + W / 2, hi + .036)], .036, 210, 17, 9, Vector((-1, 0, 0)), seed=51, berries=24, cones=3, need=.013, pw=.05)
    # ім'я неоном
    f = fontpath(); neon = M('neon'); neon.p(Base_Color=(0, 0, 0, 1), Emission_Color=(1, .50, .15, 1), Emission_Strength=2.0); neon.m.cycles.emission_sampling = 'NONE'
    text('Ельфійка', .185, (x - .030, S['y'], 2.375), R1, neon.m, .003, .0022, f); text('Ельфійка', .185, (x - .022, S['y'], 2.375), R1, glossy('#2a1a0c', .5), .003, .0040, f, offset=.001)
    for k in np.linspace(-.27, .27, 9): light('neon', (x - .060, S['y'] + k, 2.375), (1, .62, .30), .165, .03, 'bulbs')

def commode():
    x = HX; w, d, h = 1.08, .42, .80; y0 = 0; wy, wz = wood('walnut', 'Y', .28, .3), wood('walnut', 'Z', .28, .3); cx = x - d / 2 - .012
    rbox('ct', (d + .034, w + .05, .026), (cx - .012, y0, h - .013), wy, .008, 4); rbox('ct2', (d + .016, w + .02, .012), (cx - .006, y0, h - .032), wy, .005, 3); rbox('body', (d, w, h - .16), (cx, y0, (h - .038 + .12) / 2), wy, .004, 3); rbox('bs', (d + .012, w + .014, .05), (cx - .004, y0, .125), wy, .012, 4)
    for a in (-1, 1):
        for b in (-1, 1): lathe('ft', [(.012, 0), (.018, .004), (.022, .03), (.030, .07), (.024, .085), (.034, .10)], (cx + a * (d / 2 - .04), b * (w / 2 - .05), 0), wz, 32)
    face = cx - d / 2; br = metal('#a87432', .30)
    for r, (z, hh) in enumerate(((.655, .155), (.470, .175), (.270, .185))):
        for s in ((-1, 1) if r == 0 else (0,)):
            ww = (w - .10) / 2 if r == 0 else w - .07; yy = s * (ww / 2 + .012); rbox('gap', (.004, ww + .010, hh + .010), (face - .0004, yy, z), glossy('#0d0704', .9, 0), 0); rbox('dr', (.018, ww, hh), (face - .006, yy, z), wy, .006, 4); rbox('in', (.006, ww - .05, hh - .05), (face - .0165, yy, z), wy, .0045, 3)
            for k in ((0,) if r == 0 else (-.27, .27)): lathe('kn', [(0, 0), (.013, 0), (.012, .003), (.005, .006), (.005, .014), (.012, .020), (.0145, .026), (.011, .032), (0, .034)], (face - .019, yy + k, z), br, 28, (0, -math.pi / 2, 0))
    # лампа з тканинним абажуром, книжки, гілки у вазі
    L = (cx - .01, .405, h); lathe('lb', [(0, 0), (.062, 0), (.064, .006), (.050, .014), (.030, .020), (.020, .032), (.034, .060), (.052, .092), (.050, .125), (.030, .158), (.014, .176), (.011, .20), (.011, .235), (0, .235)], L, glossy('#123f36', .16, .8), 56)
    shade('sh', (L[0], L[1], h + .205), .075, .125, .165, 9., 'lamp')
    books_up(cx - .02, -.485, h, [(.028, .205, .14, '#6d1f22'), (.022, .185, .13, '#c2a878'), (.034, .215, .145, '#1d3b34'), (.020, .195, .135, '#7a5a34'), (.026, .180, .13, '#3a2a3c'), (.030, .210, .14, '#8a4a22')], lean=0)
    vz = (cx, -.255, h); lathe('vase', [(0, 0), (.030, 0), (.038, .008), (.052, .05), (.050, .085), (.030, .125), (.022, .145), (.028, .160), (.024, .160), (.018, .145), (0, .14)], vz, ceramic('#c3b08c'), 48); r = random.Random(8)
    for i in range(7): a = i * 2.4; q = Matrix.Translation((vz[0] - .005, vz[1], h + .13)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(-r.uniform(.8, 1.25), 4, 'Y') @ Matrix.Scale(r.uniform(.9, 1.25), 4); inst(twig(1 + i % 5), q, 'vt')
    dl = cloth('#cdbc98', 2200); lathe('nap', [(0, .0022), (.095, .0022), (.115, .003), (.118, .0015), (.112, .0)], (cx - .015, .06, h), dl, 72)
    for i in range(26): a = TAU * i / 26; tube('lace', [(cx - .015 + (.121 + .008 * math.cos(b)) * math.cos(a + .10 * math.sin(b)), .06 + (.121 + .008 * math.cos(b)) * math.sin(a + .10 * math.sin(b)), h + .0018) for b in np.linspace(0, TAU, 13)[:-1]], .0013, dl, 5, True)
    book((cx - .02, .07, h + .003), .15, .21, .028, '#1d3b34', math.pi + .15); book((cx - .02, .075, h + .031), .135, .19, .022, '#7a5a34', math.pi - .12)

@once
def shademat():
    m = M('shade'); t = m.t; v = m.coord((1, 1, 1), 'UV'); w = m.n('TexWave', {'bands_direction': 'X'}, Vector=v, Scale=36., Distortion=.4).outputs[1]; c = m.mix(w, lin('#c79a5c'), lin('#e8cf9e')); a = m.n('BsdfDiffuse', Color=c); b = m.n('BsdfTranslucent', Color=c); x = m.n('MixShader', Fac=.62); t.links.new(a.outputs[0], x.inputs[1]); t.links.new(b.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], m.out.inputs[0]); return m.m
def shade(name, p, r0, r1, h, power, group):
    x, y, z = p; n = 72; grid(name, lambda u, v: (x + (r1 + (r0 - r1) * v) * math.cos(u * TAU) * (1 + .004 * math.cos(u * TAU * 36)), y + (r1 + (r0 - r1) * v) * math.sin(u * TAU) * (1 + .004 * math.cos(u * TAU * 36)), z + v * h), n * 3, 8, shademat(), (TAU * r1, h))
    for (q, zz) in ((r1, 0), (r0, h)): tube('rim', [(x + q * math.cos(a), y + q * math.sin(a), z + zz) for a in np.linspace(0, TAU, 65)[:-1]], .0028, cloth('#a9823f', 1500), 8, True)
    ball('lb', .026, (x, y, z + h * .42), emit('#ffc27a', 20., 'lampb'), 20); light('lamp', (x, y, z + h * .42), (1, .66, .36), power, .035, group)

def door():
    y, w, h = 1.28, .82, 2.06; g = paint('#17382e', .38); f = paint('#8b7a5c', .5); x = HX; rbox('leaf', (.044, w, h), (x - .012, y, h / 2 + .004), g, .003)
    st = .105; rows = ((.16, .72), (.86, 1.42), (1.56, h - .11))
    for (a, b) in rows:
        for s in (-1, 1): ww = (w - 3 * st) / 2; yy = y + s * (ww / 2 + st / 2); rbox('p', (.010, ww + .016, b - a + .016), (x - .0345, yy, (a + b) / 2), g, .0048, 3); rbox('p2', (.012, ww - .035, b - a - .035), (x - .040, yy, (a + b) / 2), g, .0055, 3); rbox('dk', (.002, ww - .006, b - a - .006), (x - .0396, yy, (a + b) / 2), paint('#0c211b', .5), 0)
    for s in (-1, 1): rbox('cs', (.034, .085, h + .05), (x - .017, y + s * (w / 2 + .045), (h + .05) / 2), f, .008, 4); rbox('cs2', (.044, .030, h + .05), (x - .022, y + s * (w / 2 + .075), (h + .05) / 2), f, .008, 4)
    rbox('ct', (.040, w + .20, .095), (x - .020, y, h + .055), f, .008, 4); rbox('ct', (.060, w + .24, .028), (x - .030, y, h + .115), f, .009, 4)
    br = metal('#b9853a', .24); yy = y - w / 2 + .055; rbox('pl', (.006, .042, .20), (x - .037, yy, 1.02), br, .003, 3); lathe('kn', [(0, 0), (.012, 0), (.010, .02), (.012, .032), (.024, .042), (.028, .056), (.022, .068), (0, .072)], (x - .040, yy, 1.05), br, 36, (0, -math.pi / 2, 0)); ball('kh', .006, (x - .041, yy, .965), glossy('#0a0604', .8), 12)
    wreath((x - .062, y, 1.60), .155, Vector((-1, 0, 0)), 61)
def wreath(c, r, out, seed, bow_=True):
    c = Vector(c); u = Vector((0, 0, 1)).cross(out).normalized(); p = [c + (u * math.cos(a) + Vector((0, 0, 1)) * math.sin(a)) * r for a in np.linspace(0, TAU, 41)]; garland(p, r * .34, 125, 12, 8, out, seed=seed, berries=18, cones=4, pw=.05)
    if bow_: bow(c + out * (r * .30) - Vector((0, 0, r * .98)), r * .62, velvet('#8c1319'), (0, 0, math.atan2(u.y, u.x) + math.pi))

def photo():
    F = FRAME; y = -HY; w, h = F['w'], F['h']; wx, wz = wood('walnut', 'X', .30, .3), wood('walnut', 'Z', .30, .3); b = .042
    rbox('bk', (w, .008, h), (0, y + .006, F['z']), wood('dark', 'X', .6), 0)
    for s in (-1, 1): rbox('f', (w + 2 * b, .034, b), (0, y + .017, F['z'] + s * (h / 2 + b / 2)), wx, .008, 4); rbox('f', (b, .034, h + .002), (s * (w / 2 + b / 2), y + .0165, F['z']), wz, .008, 4)
    for s in (-1, 1): rbox('g', (w + .010, .030, .006), (0, y + .017, F['z'] + s * (h / 2 + .001)), metal('#b9853a', .3), .002, 2); rbox('g', (.006, .030, h), (s * (w / 2 + .001), y + .017, F['z']), metal('#b9853a', .3), .002, 2)
    rows = [3, 4, 4, 3]; order = [11, 3, 13, 0, 6, 12, 2, 7, 10, 1, 8, 9, 4, 5]; tiles = [(x / n, 1 - (r + 1) / 4, (x + 1) / n, 1 - r / 4) for r, n in enumerate(rows) for x in range(n)]; f = fontpath()
    for i, (a, c, d, e) in enumerate(tiles):
        day = order.index(i); lab = str(25 + day if day < 7 else day - 6); X, Z = -((a + d) / 2 - .5) * w, F['z'] + ((c + e) / 2 - .5) * h
        rbox('t', ((d - a) * w - .005, .008, (e - c) * h - .005), (X, y + .013, Z), wood('dark', 'X', .42, .1), .0028, 3); text(lab, .080, (X, y + .0182, Z), (math.pi / 2, 0, math.pi), metal('#c8963f', .30), .0006, .0004, os.path.join(TMP, 'CvL.ttf'))
    # поличка для шматочків, які ще не поставлені
    rbox('ld', (.70, .062, .016), (0, y + .031, 1.165), wx, .004, 3); rbox('ld', (.70, .010, .026), (0, y + .062, 1.174), wx, .003, 3)
    # лампа над рамкою
    br = metal('#b9853a', .24); z = F['z'] + h / 2 + b; tube('a', smoothpath([(0, y, z + .055), (0, y + .06, z + .095), (0, y + .13, z + .075)], 8), .0055, br, 12); lathe('ro', [(0, 0), (.022, 0), (.020, .006), (0, .008)], (0, y, z + .055), br, 28, (-math.pi / 2, 0, 0)); o = lathe('hd', [(.018, -.15), (.020, -.148), (.020, .148), (.018, .15), (0, .15)], (0, y + .135, z + .070), br, 28, (0, math.pi / 2, 0)); light('pic', (0, y + .135, z + .044), (1, .66, .36), 1.45, .01, 'lamp', 'AREA', (.26, .02), (math.radians(-32), 0, 0))
    # картинки довкола: вишивка, гербарій, дрібні рамки
    st = star_chart(); q = np.zeros((40, 34), int); q[8:31, 5:28] = st; img, hh = cross(q, ('#a3161c', '#1f1b18'), 12); p1 = save('emb1', img); ph = save('emb1h', hh)
    from PIL import Image, ImageDraw
    def art(name, fn, W=420, H=520):
        im = Image.new('RGB', (W, H), '#d8c8a4'); fn(ImageDraw.Draw(im), W, H); p = os.path.join(TMP, name + '.png'); im.save(p); return p
    def heart(g, W, H):
        P = [(W / 2 + 7.2 * 16 * math.sin(t) ** 3 * .95, H / 2 - 7.2 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, TAU, 90)]; g.line(P, '#8e2a22', 9)
    def fern(g, W, H):
        for i in range(26):
            k = i / 25; x = W / 2 + 26 * math.sin(k * 2.2); yy = H * .88 - k * H * .74; l = 120 * math.sin(math.pi * (.12 + .86 * k)) ** .8 * (1 - k * .45) + 6
            for s in (-1, 1): a = .55; dx, dy = math.cos(a) * l, math.sin(a) * l; g.polygon([(x, yy), (x + s * dx * .45 - s * 3, yy - dy * .45 - 6), (x + s * dx, yy - dy), (x + s * dx * .5 + s * 3, yy - dy * .5 + 6)], fill='#3f5236' if i % 2 else '#4c5f3e')
            g.line((x, yy, W / 2 + 26 * math.sin((k + .04) * 2.2), yy - H * .030), '#3a4a30', 5)
    def moon(g, W, H):
        g.rectangle((0, 0, W, H), '#1c2a38'); g.ellipse((W * .28, H * .16, W * .72, H * .16 + W * .44), '#d9c08c'); r = random.Random(3)
        for l in range(4): yb = H * (.62 + .10 * l); g.polygon([(0, H)] + [(x, yb + 22 * math.sin(x / 47 + l * 2) - 14 * (l % 2)) for x in range(0, W + 9, 8)] + [(W, H)], fill=['#33465a', '#26384a', '#1a2937', '#111c26'][l])
        for _ in range(60): x, yy = r.random() * W, r.random() * H * .55; g.ellipse((x, yy, x + 3, yy + 3), '#e6d6ae')
    small = [(.545, 1.80, .20, .24, p1, ph), (.50, 1.47, .15, .19, art('a1', heart), None), (-.51, 1.76, .19, .24, art('a2', fern), None), (-.57, 1.44, .22, .18, art('a3', moon, 520, 420), None), (.80, 1.60, .15, .19, art('a4', fern), None), (-.80, 1.70, .14, .18, art('a5', heart), None)]
    for i, (X, Z, a, c, p, hp) in enumerate(small):
        k = .016 + .004 * (i % 2); mt = [wood('dark', 'X', .3, .3), metal('#a87f3c', .36), wood('walnut', 'X', .3, .3)][i % 3]; pic = M('pic%d' % i); im = pic.image(p, pic.coord((1, 1, 1), 'UV')).outputs[0]; pic.p(Base_Color=im, Roughness=.8)
        if hp: pic.p(Normal=pic.bump(pic.image(hp, pic.coord((1, 1, 1), 'UV'), True).outputs[0], .5, .001))
        grid('pc', lambda u, v: (X + a / 2 - u * a, y + .006, Z - c / 2 + v * c), 1, 1, pic.m)
        for s in (-1, 1): rbox('f', (a + 2 * k, .018, k), (X, y + .009, Z + s * (c / 2 + k / 2)), mt, .004, 3); rbox('f', (k, .018, c), (X + s * (a / 2 + k / 2), y + .009, Z), mt, .004, 3)
    string([(-1.02, y + .012, 2.20), (-.35, y + .012, 2.25), (.35, y + .012, 2.25), (1.02, y + .012, 2.20)], .07, 9, pw=.06)

def linen(): return cloth('#a08d6c', 1900, .95, .5)
def sofa():
    y = -HY + .06; W, D = 1.62, .80; mt = linen(); pip = cloth('#7d6a4a', 1900); cy = y + D / 2
    A = .135; iw = W - 2 * A
    rbox('base', (W - .02, D - .10, .17), (0, cy + .01, .215), mt, .022, 5); cushion('back', (W - .03, .17, .60), (0, y + .10, .50), mt, .24, .02, .002, (-.05, 0, 0), n=26)
    for s in (-1, 1):
        cushion('seat', (iw / 2 - .004, D - .20, .155), (s * iw / 4, cy + .070, .375), mt, .26, .26, .005, seed=3 + s, piping=pip); cushion('arm', (A, D - .03, .50), (s * (W - A) / 2, cy + .005, .375), mt, .34, .05, .003, seed=8 + s, piping=None)
        o = cushion('bc', (iw / 2 - .010, .17, .43), (s * iw / 4, y + .235, .645), mt, .42, .42, .008, (-.19, 0, 0), 12 + s)
        for b in (-1, 1): lathe('ft', [(.012, 0), (.022, .02), (.026, .07), (.022, .10), (.030, .132)], (s * (W / 2 - .09), cy + b * (D / 2 - .10), 0), wood('dark', 'Z', .3, .3), 24)
    kn = textured('knitc', knit_height(True), .95, knit_height(True), .9, .012, .3, uv=(4.2, 4.2, 1)); 
    def knit(c, k=7., cable=False, name='k'):
        m = M('knit' + c + name); h = m.image(knit_height(cable), m.coord((k, k, 1), 'UV'), True).outputs[0]; a = lin(c); m.p(Base_Color=m.mix(m.ramp(h, [(.05, 0.), (.75, 1.)]).outputs[0], tuple(x * .42 for x in a), a), Roughness=.95, Sheen_Weight=.35, Normal=m.bump(h, 1., .006 if cable else .003)); return m.m
    global KNIT; KNIT = knit
    pillow('p1', .46, .46, .17, (-.52, y + .36, .70), knit('#c9b792', 3.4, True), (math.radians(66), .10, .22), 3); pillow('p2', .42, .42, .16, (.50, y + .36, .69), velvet('#6b1a1e'), (math.radians(68), -.12, -.16), 5, uv=2)
    rt, rh = runner_texture('cushionemb', (36, 36)) if False else (None, None)
    pillow('p3', .40, .28, .13, (.20, y + .44, .62), velvet('#17483c'), (math.radians(60), .06, .10), 9, uv=2)

def drape(name, w, h, loc, mat, colliders, frames=70, res=.018, thick=.006, rot=(0, 0, 0), pin=None, uv=1., stiff=6.):
    """плед: справжня симуляція тканини поверх меблів"""
    nx, ny = int(w / res), int(h / res); R = Euler(rot).to_matrix(); o = grid(name, lambda u, v: Vector(loc) + R @ Vector(((u - .5) * w, (v - .5) * h, .010 * math.sin(u * 9) * math.sin(v * 7))), nx, ny, mat, (w * uv, h * uv))
    for c in colliders:
        if not any(m.type == 'COLLISION' for m in c.modifiers): c.modifiers.new('col', 'COLLISION'); c.collision.thickness_outer = .006; c.collision.cloth_friction = 40
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 8; s.mass = .5; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 6; s.bending_stiffness = stiff; s.air_damping = 2.5; m.collision_settings.collision_quality = 4; m.collision_settings.distance_min = .006; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .004
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = thick; q = o.modifiers.new('ss', 'SUBSURF'); q.levels = q.render_levels = 1; sc.frame_set(1); return o
def near(c, r): return [o for o in bpy.context.scene.objects if o.type == 'MESH' and len(o.data.polygons) > 200 and (o.matrix_world.translation - Vector(c)).length < r]

# ---------- камін ----------
def fireplace():
    F = FIRE; x = -HX; y0 = F['y']; W, D, H, ow, oh = F['w'], F['deep'], F['mantel'], F['ow'], F['oh']; r = random.Random(17); bl, bh, bd, j = .205, .062, .10, .010
    bm_ = M('brick'); v = bm_.coord((1, 1, 1), rand=20); q = bm_.n('ObjectInfo').outputs['Random']; c = bm_.ramp(q, [(0., lin('#5e2a1c')), (.35, lin('#7c3a26')), (.7, lin('#8d4a31')), (1., lin('#a0654a'))]).outputs[0]; n = bm_.noise(v, 34., 6, .65); c = bm_.mix(bm_.ramp(n, [(.35, 0.), (.75, .8)]).outputs[0], c, lin('#4a2418')); bm_.p(Base_Color=c, Roughness=.88, Normal=bm_.bump(bm_.mix(.5, n, bm_.noise(v, 120., 3)), .55, .004)); mort = plaster('#8c7a62', .97, 2.); soot = plaster('#1c1512', .97, 2.)
    base = []
    for k in range(5):
        o = rbox('br', (bd, bl, bh), (0, 0, 0), bm_.m, .005, 3)
        for v_ in o.data.vertices: v_.co += Vector([r.uniform(-.0022, .0022) for _ in range(3)])
        base.append(join([o], 'brick%d' % k))
    def lay(orig, along, out, w, h, skip=None, dark=0, scale=1.):
        o, a, n = Vector(orig), Vector(along), Vector(out); rows = int(round(h / (bh + j))); sz = h / rows
        for i in range(rows):
            z = (i + .5) * sz; s = -bl / 2 if i % 2 else 0; 
            while s < w - .001:
                e0, e1 = max(s, 0), min(s + bl + j, w); L = e1 - e0 - j
                if L > .02 and not (skip and skip(e0 + j / 2, e1 - j / 2, z)):
                    p = o + a * ((e0 + e1) / 2) + Vector((0, 0, z)) - n * (bd / 2 - r.uniform(0, .004)); m = Matrix((n, a, Vector((0, 0, 1)))).transposed().to_4x4(); inst(base[r.randrange(5)], Matrix.Translation(p) @ m @ Matrix.Diagonal((1, L / bl, (sz - j) / bh, 1)), 'brick')
                s += bl + j
    fx = x + D; hz = .05; ya, yb = y0 - W / 2, y0 + W / 2; oa, ob = y0 - ow / 2, y0 + ow / 2; top = H - .10
    for (a, b) in ((ya, oa), (ob, yb)): lay((fx, a, hz), (0, 1, 0), (1, 0, 0), b - a, top - hz); rbox('mr', (D - .012, b - a - .012, top - hz), (x + (D - .012) / 2, (a + b) / 2, (top + hz) / 2), mort, 0)
    lay((fx, oa, hz + oh + .212), (0, 1, 0), (1, 0, 0), ow, top - hz - oh - .212); rbox('mr', (D - .012, ow, top - hz - oh), (x + (D - .012) / 2, y0, (top + hz + oh) / 2), mort, 0)
    n = 12
    for i in range(n): p = Vector((fx + .004 - bd / 2, oa + ow * (i + .5) / n, hz + oh + .104)); inst(base[i % 5], Matrix.Translation(p) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Diagonal((1.0, 1.0, (ow / n - j) / bh, 1)), 'sold')
    for s, yy, nn in ((-1, ya, (0, -1, 0)), (1, yb, (0, 1, 0))): lay((x if s < 0 else fx, yy, hz), ((1, 0, 0) if s < 0 else (-1, 0, 0)), nn, D, top - hz)
    # топка
    for (a, al, nn, w) in (((x + .02, ob, hz), (0, -1, 0), (1, 0, 0), ow), ((x + .02, oa, hz), (1, 0, 0), (0, 1, 0), D - .02 - bd), ((fx - bd, ob, hz), (-1, 0, 0), (0, -1, 0), D - .02 - bd)): lay(a, al, nn, w, oh)
    rbox('sb', (.004, ow + .02, oh + .02), (x + .002, y0, hz + oh / 2), soot, 0); rbox('sc', (D - .02, ow, .02), (x + D / 2 - .01, y0, hz + oh + .008), soot, 0)
    st = M('stone'); v = st.coord(); st.p(Base_Color=st.mix(st.noise(v, 7., 6, .65), lin('#5c5145'), lin('#8a7b67')), Roughness=.62, Normal=st.bump(st.noise(v, 30., 6, .7), .35, .003)); rbox('hearth', (D + .40, W + .22, .05), (x + (D + .40) / 2, y0, .025), st.m, .010, 4); rbox('fl', (D - .02, ow, .006), (x + D / 2, y0, hz + .003), soot, 0)
    wy = wood('beam', 'Y', .5); b = rbox('mantel', (D + .10, W + .22, .105), (x + (D + .10) / 2, y0, H - .0525), wy, .014, 4); m = b.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = m.render_levels = 3; t = bpy.data.textures.new('w', 'CLOUDS'); t.noise_scale = .22; m = b.modifiers.new('d', 'DISPLACE'); m.texture = t; m.strength = .010
    for s in (-1, 1): rbox('cr', (.16, .07, .13), (fx + .06, y0 + s * (W / 2 - .09), H - .17), wy, .010, 4)
    rbox('chim', (D - .06, W - .10, HZ - H), (x + (D - .06) / 2, y0, (HZ + H) / 2), plaster('#c2ab80'), .012, 4)
    # дрова, жар
    bark = M('bark'); v = bark.coord((22, 22, 5), rand=9); n1 = bark.noise(v, 1., 6, .7, .6); bark.p(Base_Color=bark.mix(n1, lin('#1c120c'), lin('#5a4231')), Roughness=.95, Normal=bark.bump(n1, .9, .010)); char = M('char'); v = char.coord((26, 26, 12)); n2 = char.noise(v, 1., 6, .7); hot = char.ramp(n2, [(.56, 0.), (.70, 1.)]).outputs[0]; char.p(Base_Color=(*lin('#0e0a08'), 1), Roughness=.95, Emission_Color=(1, .20, .025, 1), Emission_Strength=char.math('MULTIPLY', hot, 2.6), Normal=char.bump(n2, .9, .008)); char.m.cycles.emission_sampling = 'NONE'
    ends = M('ends'); v = ends.coord((1, 1, 1)); rg = ends.n('TexWave', {'wave_type': 'RINGS', 'rings_direction': 'Z'}, Vector=v, Scale=26., Distortion=1.2, Detail=2.).outputs[1]; ends.p(Base_Color=ends.mix(rg, lin('#7a5430'), lin('#b88d58')), Roughness=.9)
    global log
    def log(p, q, rr, mt, em=None):
        a, b = Vector(p), Vector(q); d = b - a; R = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); n, k = 28, 14; V = []; 
        for jx in range(k + 1):
            for i in range(n): an = TAU * i / n; w = 1 + .10 * vnoise((math.cos(an) * 1.6, math.sin(an) * 1.6, jx * .22), 1., int(rr * 9999)); V.append((rr * w * math.cos(an), rr * w * math.sin(an), d.length * jx / k))
        o = obj('log', V, [(jx * n + i, jx * n + (i + 1) % n, (jx + 1) * n + (i + 1) % n, (jx + 1) * n + i) for jx in range(k) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(k * n, k * n + n))], mt, True); o.data.materials.append(em or ends.m)
        for f in list(o.data.polygons)[-2:]: f.material_index = 1; f.use_smooth = False
        o.matrix_world = Matrix.Translation(a) @ R; return o
    fxm = x + .18
    for s in (-1, 1): rbox('and', (.24, .014, .014), (fxm, y0 + s * .17, hz + .045), glossy('#14100d', .6, .1), .003); rbox('and', (.018, .018, .16), (fxm + .125, y0 + s * .17, hz + .08), glossy('#14100d', .6, .1), .004); ball('an', .018, (fxm + .125, y0 + s * .17, hz + .172), metal('#8a6430', .4), 20)
    for a in (((-.04, -.25, .085), (-.03, .24, .090), .046), ((.055, -.23, .083), (.045, .25, .085), .042), ((.0, -.21, .160), (.02, .20, .150), .043), ((.06, -.10, .150), (-.05, .14, .225), .034)): log((fxm + a[0][0], y0 + a[0][1], hz + a[0][2]), (fxm + a[1][0], y0 + a[1][1], hz + a[1][2]), a[2], char.m, char.m)
    for i in range(90): a, b = r.uniform(-.09, .10), r.uniform(-.24, .24); ball('em', r.uniform(.008, .020), (fxm + a, y0 + b, hz + .012), char.m, 8, (1, 1, .7), (r.random() * 6, r.random() * 6, 0))
    fc = (1., .40, .10)
    for (a, b, z, p) in ((.02, -.12, .28, 4.), (.02, .11, .30, 4.), (.03, .0, .42, 5.)): light('fire', (fxm + a, y0 + b, hz + z), fc, p, .055, 'fire')
    light('fire2', (x + D + .06, y0, hz + .30), fc, 30., .12, 'fire', 'AREA', (.5, .45), (0, math.radians(-90), 0)); OUT['fire'] = [fxm, y0, hz + .10, ow, oh]
    # полиця: гірлянда, свічки, шкарпетки, картина-вінок
    gy0, gy1 = y0 - W / 2 - .10, y0 + W / 2 + .10; p = []
    for i in range(3): a, b_ = gy0 + (gy1 - gy0) * i / 3, gy0 + (gy1 - gy0) * (i + 1) / 3; p += [(fx + .105, a + (b_ - a) * k, H + .008 - .075 * 4 * k * (1 - k)) for k in np.linspace(0, 1, 12)[:-1]]
    garland(p + [(fx + .105, gy1, H + .008)], .060, 125, 13, 6, Vector((1, 0, 0)), seed=71, pw=.08)
    for (yy, h, rr) in ((-.50, .13, .026), (-.42, .085, .024), (.46, .15, .026), (.55, .10, .024)): candle((x + .20, y0 + yy, H), rr, h, 1.0)
    wreath((x + D - .035, y0, 1.80), .20, Vector((1, 0, 0)), 81)
    for (yy, c, c2) in ((-.43, '#7e1a1d', '#c9b792'), (-.22, '#c9b792', '#7e1a1d'), (.42, '#1d4a3d', '#c9b792')): stocking((fx + .128, y0 + yy, H - .075), c, c2)
    for i in range(8): # поліна в кошику поруч
        pass
def stocking(p, c, c2):
    k = KNIT(c, 13., False, 's'); k2 = KNIT(c2, 11., False, 's'); x, y, z = p
    B = [(-.050, 0), (-.049, -.07), (-.046, -.14), (-.049, -.19), (-.047, -.232), (-.026, -.264), (.014, -.276), (.060, -.279), (.104, -.276), (.138, -.262)]; Fr = [(.050, 0), (.049, -.07), (.047, -.13), (.051, -.160), (.066, -.180), (.086, -.190), (.106, -.194), (.128, -.202), (.146, -.218), (.150, -.240)]
    b3, f3 = [smoothpath([(0, *q) for q in P], 6) for P in (B, Fr)]; N = len(b3) - 1; run = [0.]
    for i in range(N): run.append(run[-1] + ((b3[i + 1] + f3[i + 1]) / 2 - (b3[i] + f3[i]) / 2).length)
    n = 40; V, U = [], []
    for i in range(N + 1):
        t = i / N; m = (b3[i] + f3[i]) / 2; h = (f3[i] - b3[i]) / 2; T = .027 + .010 * math.exp(-((t - .5) / .2) ** 2); T *= math.sqrt(max(.02, 1 - max(0, (t - .82) / .18) ** 2)); 
        for j in range(n + 1): a = TAU * j / n; V.append(m + h * math.cos(a) * (1.0 if t < .97 else .75) + Vector((math.sin(a) * T, 0, 0))); U.append((j / n * .24, run[i]))
    F = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(N) for j in range(n)] + [tuple(N * (n + 1) + j for j in range(n))]
    o = obj('st', V, F, k, True, U); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-5; m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; o.location = p; o.rotation_euler = (rnd.uniform(-.07, .07), 0, rnd.uniform(-.12, .12))
    ring = lambda t, r=1.: [Vector((math.sin(a) * .031 * r, math.cos(a) * .054 * r, 0)) for a in np.linspace(0, TAU, n + 1)]
    def cuff(u, v): a = u * TAU; q = 1 + .10 * math.sin(math.pi * v) + .012 * math.sin(a * 22); return (math.sin(a) * .032 * q, math.cos(a) * .0545 * q, .022 - .075 * v)
    q = grid('cf', cuff, 176, 10, k2, (.28, .075), thick=.008); q.location = p; q.rotation_euler = o.rotation_euler; ball('toe', .001, p, k2, 8)
    tube('lp', [(x - .006, y - .035, z + .015), (x - .004, y - .042, z + .050), (x - .010, y - .034, z + .080)], .003, k2, 8)

# ---------- ялинка ----------
DRESS = False  # іграшки на ялинку вішає вона сама, у сцені
def tree():
    T = TREE; x, y, H, R = T['x'], T['y'], T['h'], T['r']; r = random.Random(23); z0 = .30; tr = tube('trunk', [(x, y, .0), (x, y, .9), (x, y, H)], lambda t: .032 * (1 - .85 * t), wood('beam', 'Z'), 14)
    lathe('pot', [(0, 0), (.13, 0), (.14, .01), (.165, .20), (.175, .215), (.172, .235), (.158, .235), (.15, .20), (0, .19)], (x, y, 0), wood('walnut', 'Z', .4), 48); 
    for zz in (.05, .17): tube('hoop', [(x + (.146 + zz * .10) * math.cos(a), y + (.146 + zz * .10) * math.sin(a), zz) for a in np.linspace(0, TAU, 49)[:-1]], .006, metal('#7a5a2c', .4), 8, True)
    prof = lambda t: R * (1 - t) ** .88 * (1 - .08 * math.sin(t * 40)) + .035; tips = []; n = 330
    for i in range(n):
        t = (i / n) ** .92; z = z0 + (H - z0 - .06) * t; a = i * 2.39996 + r.uniform(-.15, .15); L = prof(t) * r.uniform(.84, 1.06); pitch = .30 - .75 * t + r.uniform(-.10, .10); m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'Y') @ Matrix.Rotation(r.uniform(-.3, .3), 4, 'X') @ Matrix.Scale(L / .5, 4); m = m @ Matrix.Diagonal((1, .92 + .3 * t, 1, 1)); inst(bough(1 + i % 6), m, 'bough'); tips.append((t, a, m @ Vector((.5, 0, .012)), m @ Vector((.36, 0, -.02))))
    kinds = ['red', 'gold', 'cream', 'matte', 'green', 'red', 'gold']; used = []
    for (t, a, p, q) in sorted(tips, key=lambda k: hash(round(k[1] * 1000)) % 997):
        if len(used) >= 58: break
        s = p.lerp(q, .35) - Vector((0, 0, .012))
        if DRESS and t < .95 and all((s - u).length > .125 - .05 * t for u in used): used.append(s); hang(kinds[len(used) % 7], s, (.036 - .013 * t) * r.uniform(.85, 1.12))
    # вогники спіраллю
    N = 170
    for i in range(N): t = (i + .5) / N; k = 1 - (1 - t) ** 1.0; tt = 1 - math.sqrt(1 - k * .97); a = i * .62; rr = prof(tt) * .93; bulb((x + rr * math.cos(a), y + rr * math.sin(a), z0 + .02 + (H - z0 - .10) * tt + r.uniform(-.02, .02)), light_every=4, pw=.055)
    # стрічка
    rb = velvet('#8c1319'); 
    # зірка
    st = M('star'); st.p(Base_Color=(*lin('#d8a03e'), 1), Metallic=1., Roughness=.24, Emission_Color=(1, .55, .16, 1), Emission_Strength=1.1); V = [(0, -.022, 0), (0, .022, 0)] + [((.105 if i % 2 == 0 else .043) * math.sin(TAU * i / 10), 0, (.105 if i % 2 == 0 else .043) * math.cos(TAU * i / 10)) for i in range(10)]; o = obj('star', V, [(0, 2 + (i + 1) % 10, 2 + i) for i in range(10)] + [(1, 2 + i, 2 + (i + 1) % 10) for i in range(10)], st.m, False); o.location = (x, y, H + .085); o.rotation_euler = (0, 0, math.radians(35)); OUT['star'] = [x, y, H + .085]; light('star', (x + .12, y - .12, H + .09), (1, .60, .22), .5, .04, 'bulbs')
    grid('skirt', lambda u, v: (x + (.17 + .33 * v) * math.cos(u * TAU) * (1 + .03 * v * math.sin(u * TAU * 9)), y + (.17 + .33 * v) * math.sin(u * TAU) * (1 + .03 * v * math.sin(u * TAU * 9)), .012 + .07 * (1 - v) ** 2 + .016 * v * (1 + math.sin(u * TAU * 9 + 1)) * (1 - v * .4)), 160, 14, KNIT('#c9b792', 6., True, 'sk'), (2.4, .4), thick=.008)
    gifts()
def gifts():
    from PIL import Image, ImageDraw
    def paper(name, bg, fn):
        im = Image.new('RGB', (512, 512), bg); fn(ImageDraw.Draw(im)); p = os.path.join(TMP, name + '.png'); im.save(p); m = M(name); v = m.coord((4.2, 4.2, 1), 'UV'); m.p(Base_Color=m.image(p, v).outputs[0], Roughness=.46, Coat_Weight=.15, Normal=m.bump(m.noise(m.coord(), 14., 3), .10, .004)); return m.m
    dots = lambda c, k: (lambda g: [g.ellipse((x * 128 + (y % 2) * 64 - k, y * 64 - k, x * 128 + (y % 2) * 64 + k, y * 64 + k), c) for x in range(5) for y in range(9)]); stripes = lambda c: (lambda g: [g.rectangle((x * 64, 0, x * 64 + 14, 512), c) for x in range(8)])
    def check(g):
        for i in range(4): g.rectangle((i * 128, 0, i * 128 + 40, 512), '#5f1518'); 
        for i in range(4): g.rectangle((0, i * 128, 512, i * 128 + 40), '#5f1518')
        for i in range(4):
            for j in range(4): g.rectangle((i * 128, j * 128, i * 128 + 40, j * 128 + 40), '#3a0c0e')
    P = [paper('pp0', '#7c1c1f', dots('#cdb98f', 9)), paper('pp1', '#b59b6d', lambda g: None), paper('pp2', '#1b3e33', stripes('#a9853f')), paper('pp3', '#7c2023', check)]; R = [velvet('#c0a878'), velvet('#8c1319'), velvet('#8c1319'), velvet('#17483c')]; T = TREE
    for (dx, dy, w, d, h, k, a, z) in ((.40, -.42, .30, .24, .17, 1, .25, 0), (.62, -.12, .22, .22, .22, 0, -.3, 0), (.10, -.58, .24, .20, .12, 2, -.15, 0), (.38, -.44, .18, .15, .09, 3, .6, .17), (.80, -.38, .17, .13, .08, 2, .9, 0), (-.28, -.60, .20, .26, .15, 3, .1, 0)):
        root = link(bpy.data.objects.new('gift', None)); root.location = (T['x'] + dx, T['y'] + dy, z + .008); root.rotation_euler = (0, 0, a); rbox('g', (w, d, h), (0, 0, h / 2), P[k], .004, 3, parent=root)
        for (s, o) in (((.024, d + .003, h + .003), (0, 0, h / 2)), ((w + .003, .024, h + .003), (0, 0, h / 2))): rbox('r', s, o, R[k], .0008, 1, parent=root)
        b = bow((0, 0, h + .012), .105 * (w / .22) ** .5, R[k], (0, 0, .3), .45); b.parent = root; b.rotation_euler = (math.radians(-68), 0, .4)

# ---------- крісло ----------
def armchair():
    c = (-1.20, -1.18); a = math.radians(48); root = link(bpy.data.objects.new('ac', None)); root.location = (*c, 0); root.rotation_euler = (0, 0, a + math.pi / 2)  # лицем до каміна
    mt = velvet('#5b1c20'); pip = velvet('#3c0f12'); k = dict(parent=root)
    cushion('b', (.66, .62, .17), (0, 0, .255), mt, .26, .03, .002, **k); cushion('s', (.53, .58, .15), (0, -.035, .405), mt, .40, .42, .005, seed=2, piping=pip, **k)
    cushion('bk', (.60, .15, .72), (0, .285, .74), mt, .50, .20, .004, (-.17, 0, 0), 4, **k); cushion('bk2', (.46, .12, .50), (0, .205, .72), mt, .50, .40, .005, (-.17, 0, 0), 5, **k)
    for s in (-1, 1):
        cushion('ar', (.12, .60, .34), (s * .325, -.01, .43), mt, .46, .08, .003, seed=6 + s, **k); lathe('rl', [(0, -.30), (.052, -.30), (.066, -.290), (.069, -.275), (.069, .26), (.05, .28), (0, .28)], (s * .335, -.012, .615), mt, 36, (math.pi / 2, 0, 0), root); cushion('wing', (.10, .22, .46), (s * .305, .215, .86), mt, .48, .14, .003, (-.17, 0, s * .22), 9 + s, **k); ball('bt', .011, (s * .335, -.315, .615), metal('#a87432'), 16, parent=root)
        for b in (-1, 1): lathe('ft', [(.010, 0), (.012, .01), (.020, .10), (.026, .15), (.022, .17)], (s * .27, b * .24, 0), wood('dark', 'Z', .28, .4), 24, (b * .08, s * -.08, 0), root)
    for i in range(3):
        for j in range(3): ball('tu', .010, ((i - 1) * .13 + (.065 if j % 2 else 0) * (1 if i < 2 else 0), .150 + .030 * j, .60 + j * .13), pip, 12, parent=root)
    bpy.context.view_layer.update(); o = pillow('pl', .40, .40, .15, (0, 0, 0), KNIT('#b9a47c', 3.6, True, 'pl'), seed=11); o.matrix_world = root.matrix_world @ Matrix.LocRotScale(Vector((.06, .10, .625)), Euler((math.radians(72), .10, .12)), None)

def rug():
    t, h = rug_texture(); m = M('rug'); v = m.coord((1, 1, 1), 'UV'); hh = m.image(h, v, True).outputs[0]; m.p(Base_Color=m.mix(.4, m.image(t, v).outputs[0], m.ramp(m.noise(m.coord(), 3.5, 5), [(.3, .55), (.7, 1.)]).outputs[0], 'MULTIPLY'), Roughness=.97, Sheen_Weight=.35, Normal=m.bump(hh, .8, .004)); w, d = 2.0, 1.42; cx, cy = .10, -.18
    grid('rug', lambda u, v: (cx + (u - .5) * w, cy + (v - .5) * d, .009 + .0022 * vnoise((u * 5, v * 4, 0), 1.) + .004 * max(0, vnoise((u * 2, v * 2, 5), 1.))), 90, 60, m.m, thick=.008); r = random.Random(9); fr = cloth('#c9b590', 1500)
    for s in (-1, 1):
        for i in range(150): yy = cy - d / 2 + d * (i + .5) / 150; X = cx + s * w / 2; tube('fr', [(X, yy, .010), (X + s * .022, yy + r.uniform(-.004, .004), .008), (X + s * .050, yy + r.uniform(-.009, .009), .003)], .0016, fr, 5)
def sheepskin(cx, cy, rx, ry, rot, n=90000):
    r = np.random.default_rng(4); a = r.random(n) * TAU; q = np.sqrt(r.random(n)); shp = lambda a: 1 + .13 * np.cos(2 * a) ** 3 * .6 + .10 * np.sin(a * 3 + 1) + .06 * np.sin(a * 5 + 2) - .16 * np.exp(-((np.mod(a - 1.2, TAU) - .4) / .25) ** 2); X = np.cos(a) * q * shp(a) * rx; Y = np.sin(a) * q * shp(a) * ry; c, s = math.cos(rot), math.sin(rot); P = np.stack([cx + X * c - Y * s, cy + X * s + Y * c, np.full(n, .020)], 1)
    m = M('fur'); it = m.n('HairInfo').outputs['Intercept']; m.p(Base_Color=m.mix(it, lin('#a58f6c'), lin('#e6d8ba')), Roughness=.7, Sheen_Weight=.2); fur('skin', P, .046, m.m, .00042, 6, 1500, 4, .6); t = np.linspace(0, TAU, 73)[:-1]; e = shp(t) * .95; obj('sk', [(cx + math.cos(w) * k * rx * c - math.sin(w) * k * ry * s, cy + math.cos(w) * k * rx * s + math.sin(w) * k * ry * c, .021) for w, k in zip(t, e)], [tuple(range(72))], cloth('#b09a74'), False)

def basket():
    cx, cy = -1.78, -.98; wk = M('wicker'); v = wk.coord(); wk.p(Base_Color=wk.mix(wk.noise(v, 30., 4), lin('#5e4020'), lin('#a5793f')), Roughness=.6); R = lambda z: .135 + .10 * z
    for i in range(11): z = .012 + i * .021; tube('w', [(cx + (R(z) + .007 * math.sin(k * math.pi / 2 * 1 + (math.pi if i % 2 else 0))) * math.cos(TAU * k / 48), cy + (R(z) + .007 * math.sin(k * math.pi / 2 + (math.pi if i % 2 else 0))) * math.sin(TAU * k / 48), z) for k in range(48)], .0098, wk.m, 8, True)
    for i in range(24): a = TAU * i / 24; tube('v', [(cx + R(z) * math.cos(a), cy + R(z) * math.sin(a), z) for z in (.0, .12, .245)], .005, wk.m, 6)
    tube('rim', [(cx + R(.25) * math.cos(TAU * k / 64), cy + R(.25) * math.sin(TAU * k / 64), .25 + .004 * math.sin(k * 1.4)) for k in range(64)], .013, wk.m, 10, True); bark = bpy.data.materials['bark']; r = random.Random(6)
    for i in range(9): a = i * 2.4; q = .085 * math.sqrt(i / 9); X, Y = cx + q * math.cos(a), cy + q * math.sin(a); log((X, Y, .02), (X + r.uniform(-.05, .05), Y + r.uniform(-.05, .05), .36 + r.uniform(-.05, .06)), r.uniform(.026, .038), bark)

def floorlamp():
    x, y = 1.12, -1.60; br = metal('#a87432', .28); lathe('fl', [(0, 0), (.13, 0), (.135, .008), (.12, .018), (.03, .026), (.012, .04), (.0095, .06), (.0095, 1.38), (0, 1.38)], (x, y, 0), br, 48); lathe('kn', [(.0095, -.02), (.018, -.008), (.018, .008), (.0095, .02)], (x, y, .75), br, 28); shade('fs', (x, y, 1.30), .13, .22, .25, 26., 'lamp')
    # столик із книжками й чашкою
    tx, ty = 1.10, -1.18; w = wood('walnut', 'X', .3, .3); lathe('tt', [(0, .505), (.19, .505), (.20, .512), (.20, .522), (.195, .528), (0, .528)], (tx, ty, 0), w, 64); lathe('tl', [(.02, .06), (.026, .10), (.016, .16), (.022, .30), (.030, .36), (.018, .42), (.030, .49), (.05, .505)], (tx, ty, 0), wood('walnut', 'Z', .3, .3), 32)
    for i in range(3): a = TAU * i / 3 + .5; tube('tf', smoothpath([(tx, ty, .10), (tx + .08 * math.cos(a), ty + .08 * math.sin(a), .10), (tx + .15 * math.cos(a), ty + .15 * math.sin(a), .04), (tx + .19 * math.cos(a), ty + .19 * math.sin(a), .010)], 6), .012, wood('walnut', 'Z', .3, .3), 12)
    book((tx + .02, ty - .02, .528), .15, .21, .026, '#1d3b34', .4); book((tx + .015, ty - .015, .554), .14, .20, .020, '#6d1f22', .15); mug((tx - .085, ty + .075, .528), '#7d2a26', rot=2.2)

def treelight():
    # ліхтарик на ялинку: без нього хвоя майже чорна
    from mathutils import Vector as V3
    p = V3((-1.02, .30, 2.12)); d = V3((-1.50, 1.27, 1.12)) - p
    light('treelight', p, (1, .66, .36), 10.0, .1, 'bulbs', 'AREA', (.5, .3), d.to_track_quat('-Z', 'Y').to_euler())

def lights():
    treelight()
    # слабке загальне світло, щоб тіні були теплі, а не чорні
    light('fill', (0, 0, HZ - .25), (1, .70, .45), 11.0, .3, 'rest', 'AREA', (2.6, 2.2), (0, 0, 0))
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .08, .20, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35; w.lightgroup = 'night'

def build(soft=True):
    import time
    t = time.time()
    for f in (shell, window, curtains, table, eggbox, tablestuff, chair, sofa, shelf, commode, door, photo, fireplace, tree, armchair, rug, basket, floorlamp, lights):
        f(); print('%-10s %5.1f c  об\'єктів %d' % (f.__name__, time.time() - t, len(bpy.data.objects)), flush=True)
    sheepskin(-1.28, -.18, .33, .50, .25)
    for o in bpy.data.objects:   # світіння самих речей теж належить до своєї групи світла
        for m in (o.data.materials if o.type in ('MESH', 'FONT') else []):
            if m: o.lightgroup = o.lightgroup or next((g for k, g in (('neon', 'bulbs'), ('star', 'bulbs'), ('emitlampb', 'lamp'), ('char', 'fire'), ('wax', 'rest')) if m.name.startswith(k)), '')
    if soft:
        bpy.context.view_layer.update(); drape('throw', .95, 1.15, (.62, -HY + .50, 1.02), KNIT('#c9b792', 2.6, True, 'th'), near((.5, -HY + .35, .5), .75), 60, .022, .012, (0, 0, .2)); drape('throw2', .70, .95, (-1.02, -1.30, 1.12), KNIT('#8f7a55', 3.2, True, 'th'), near((-1.2, -1.18, .6), .62), 60, .020, .010, (0, 0, .9)); print('пледи', time.time() - t, flush=True)
