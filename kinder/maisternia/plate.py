"""plate.py <що,що> [частка] [проб]: p0..p3 — зонди світла (повна сфера навколо речі), k — подушка для яйця зблизька, b — голий дерев'яний стіл для чашки, кулі, клубка й мандаринки.
Світ сцени для кадру k: яйце в нулі, одиниця = U метра, око (0, EY, ED), кадр ±PX по x і PY0..PY1 по y у площині яйця."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pano import *
U = BOX['u']; EGG = (0., 1.24, TABLE['z'] + .0762); EY, ED, PX, PY0, PY1 = 2.6, 12., 6.7, -6.0, 4.5
PROBE = {'p0': (BOX['x'], BOX['y'], TABLE['z'] + .11), 'p1': (HX - .115, .0, 1.345 + .10), 'p2': (0., -HY + .10, 1.26), 'p3': EGG, 'p4': (-1.334, .672, 1.20)}; LOW = 1.75  # на скільки одиниць стіл нижчий за середину кадру b
def pad():
    """оксамитова подушка із золотим кантом і китицями, посередині ямка від яйця"""
    c = Vector((EGG[0], EGG[1], TABLE['z'] + .0045)); W, D, H = .152, .128, .040; vm = velvet('#7c1020'); gold = metal('#c8923c', .30); n = 90; V, F = [], []
    def P(a, b, s):
        k = max(0, 1 - abs(a) ** 3.2) * max(0, 1 - abs(b) ** 3.2); px = 1 - .10 * (1 - b * b) * a * a; py = 1 - .10 * (1 - a * a) * b * b; x, y = a * W / 2 * px, b * D / 2 * py; r = math.hypot(x, y); h = H / 2 * k ** .40; ang = math.atan2(b, a); f = .0011 * math.sin(ang * 17 + 1.3) * max(abs(a), abs(b)) ** 2.4 * k ** .25 + .0008 * vnoise((a * 2.6, b * 2.6, s), 1.4, 5)
        if s > 0: h -= .0085 * math.exp(-(r / .024) ** 2) + .0010 * math.sin(ang * 9) * math.exp(-((r - .034) / .012) ** 2); 
        return (x, y, H / 2 + s * h + f)
    for s in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1): V.append(P(math.sin((i / n * 2 - 1) * math.pi / 2), math.sin((j / n * 2 - 1) * math.pi / 2), s))
    N = (n + 1) ** 2
    for s in (0, 1):
        for j in range(n):
            for i in range(n): q = s * N + j * (n + 1) + i; f = (q, q + 1, q + n + 2, q + n + 1); F.append(f if s == 0 else f[::-1])
    o = obj('pad', V, F, vm); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-6; o.location = c; e = []
    for k in range(4):
        for i in range(40): t = math.sin((i / 40 * 2 - 1) * math.pi / 2); a, b = [(t, -1), (1, t), (-t, 1), (-1, -t)][k]; e.append(Vector(P(a, b, 1)) + c)
    for h in (0, 1): tube('cord', [p + Vector((.0011 * math.cos(i * 1.35 + h * math.pi), .0011 * math.sin(i * 1.35 + h * math.pi) * .4, .0013 * math.sin(i * 1.35 + h * math.pi))) for i, p in enumerate(e)], .0014, gold, 6, True)
    r = random.Random(3)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        q = Vector(P(a, b, 1)) + c; d = Vector((a, b * .8, 0)).normalized(); ball('knob', .0040, q + d * .003, gold, 20)
        for i in range(70): w = r.uniform(-.42, .42); g = Vector((d.x * math.cos(w) - d.y * math.sin(w), d.x * math.sin(w) + d.y * math.cos(w), 0)); L = r.uniform(.020, .026); s = q + d * .005; end = s + g * L; end.z = TABLE['z'] + .006 + r.uniform(0, .002); tube('tas', [s, s.lerp(end, .45) + Vector((0, 0, .0035)), end], .00055, gold, 5)
def plate(k, bare=False):
    egg = (EGG[0], EGG[1], TABLE['z'] + LOW * U) if bare else EGG
    for o in list(bpy.context.scene.objects):
        b = o.name.split('.')[0]; p = o.matrix_world.translation
        if b in ('side', 'back', 'front', 'print', 'insert', 'nest', 'flap', 'cuts', 'stand') and abs(p.x) < .4 and abs(p.y - BOX['y']) < .4 and p.z < 1.0 or b in ('nest', 'flap', 'print', 'insert', 'stand', 'cuts') + (('runner', 'mug', 'cocoa', 'hnd', 'mm') if bare else ()): bpy.data.objects.remove(o)
    if not bare: pad()
    r = random.Random(12)  # вогні міста за шибкою стають м'якими кружальцями
    for i in range(46):
        x = r.uniform(-1.5, 1.5); z = .86 + abs(r.gauss(0, .30)); c = r.choice(['#ffb45a', '#ffc987', '#ff8a3c', '#ffd9a8', '#ffb45a', '#9ab8ff']); m = emit(c, r.uniform(9, 34), 'bokeh' + str(i)); o = ball('bokeh', r.uniform(.008, .017), (x, HY + r.uniform(1.4, 2.8), z), m, 10); o.lightgroup = 'night'
    o = camera((egg[0], egg[1] - ED * U, egg[2] + EY * U), 90, 0, 60, 'plate'); c = o.data; c.type = 'PERSP'; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * ED / (2 * PX); c.shift_x = 0; c.shift_y = ((PY0 + PY1) / 2 - EY) / (2 * PX); c.dof.use_dof = True; c.dof.focus_distance = ED * U; c.dof.aperture_fstop = (c.lens / 1000) / .0125; bpy.context.scene.render.film_transparent = False
    R = bpy.context.scene.render; R.resolution_x = int(2 * PX * 160 * k) // 2 * 2; R.resolution_y = int((PY1 - PY0) * 160 * k) // 2 * 2; return R
def probe(v, k):
    o = camera(PROBE[v], 90, 0, 60, v); c = o.data; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.longitude_min, c.longitude_max, c.latitude_min, c.latitude_max = -math.pi, math.pi, -math.pi / 2, math.pi / 2; c.clip_start = .002; R = bpy.context.scene.render; R.film_transparent = True; R.resolution_x, R.resolution_y = int(512 * k), int(256 * k); return R
if __name__ == '__main__':
    bpy.ops.wm.open_mainfile(filepath=os.environ.get('BLEND', os.path.join(TMP, 'room.blend'))); k = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; setup(int(sys.argv[3]) if len(sys.argv) > 3 else 64); f = compositor(); bpy.context.scene.cycles.use_auto_tile = False; done = False
    for v in sys.argv[1].split(','):
        t = time.time(); R = plate(k, v == 'b') if v in 'kb' else probe(v, k); f.file_name = 'pano_' + v; bpy.ops.render.render(write_still=False); print(v, R.resolution_x, R.resolution_y, 'с', round(time.time() - t), flush=True)
