"""geom.py <вихід.js>: спрощена геометрія кімнати й місця речей для сцени (без світла й кольору, вони в панорамах)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render import *
import json, base64
bpy.ops.wm.open_mainfile(filepath=os.environ.get('BLEND', os.path.join(TMP, 'room.blend'))); O = json.load(open(os.path.join(TMP, 'out.json'))); SKIP = {'bulb', 'plank', 'gtwig', 'tw', 'vt', 'bough', 'berry', 'brick', 'sold', 'cuts', 'sub', 'txt', 'skin', 'wire', 'sock', 'em', 'lace', 'ball', 'cone', 'pl', 'ck', 'tuft'}
CAP = {'curtain': 5000, 'runner': 3000, 'throw': 7000, 'throw2': 5000, 'rug': 700, 'skirt': 2500, 'back': 900, 'seat': 900, 'bk': 900, 'arm': 800, 'st': 900, 'insert': 6000, 'snow': 700, 'nest': 260, 'flap': 200}
def base(n): return n.split('.')[0]
if __name__ == '__main__':
    dg = bpy.context.evaluated_depsgraph_get(); T = []; count = {}
    def add(me, mw, cap, name):
        me.calc_loop_triangles(); n = len(me.loop_triangles)
        if n > cap:
            t = bpy.data.meshes.new_from_object(me) if False else me.copy(); o = link(bpy.data.objects.new('dec', t)); m = o.modifiers.new('t', 'TRIANGULATE'); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = cap / n; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.calc_loop_triangles(); n = len(me.loop_triangles)
        v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); f = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); M_ = np.array(mw); v = v.reshape(-1, 3) @ M_[:3, :3].T + M_[:3, 3]; T.append(v[f].reshape(-1, 3, 3)); count[name] = count.get(name, 0) + n
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and base(o.name) not in SKIP]:
        if base(o.name) in ('mug', 'hnd', 'cocoa') and (o.matrix_world @ Vector(o.bound_box[0])).y > 1.4: continue  # чашка на столі жива, її малює сцена
        if o.name.startswith('wall') or base(o.name) in ('ceil', 'fl'): pass
        elif max(o.dimensions) < .07 and base(o.name) != 'nest': continue
        only = [m.type for m in o.modifiers]; me = o.data if only == ['BEVEL'] else bpy.data.meshes.new_from_object(o.evaluated_get(dg)); add(me, o.matrix_world, CAP.get(base(o.name), 420), base(o.name))
    Tr = TREE; k = 14; V, F = [], []
    for i in range(k + 1): t = i / k; r = .97 * (Tr['r'] * (1 - t) ** .88 + .035) if i < k else .01; V += [(Tr['x'] + r * math.cos(TAU * j / 20), Tr['y'] + r * math.sin(TAU * j / 20), .24 + (Tr['h'] - .26) * t) for j in range(20)]
    F = [(i * 20 + j, i * 20 + (j + 1) % 20, (i + 1) * 20 + (j + 1) % 20, (i + 1) * 20 + j) for i in range(k) for j in range(20)] + [tuple(range(20))[::-1]]; add(obj('cone', V, F).data, Matrix(), 9999, 'tree')
    for r, P in O['garlands']: o = tube('g', P, r * .75, None, 8); add(o.data, Matrix(), 600, 'garland')
    q = 2 * HX + .6; add(obj('f', [(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [(0, 1, 2, 3)]).data, Matrix(), 9, 'floor')
    T = np.concatenate(T); T = T[..., [0, 2, 1]] * [1, 1, -1]; Q = np.round(T.reshape(-1, 3) * 10000).clip(-32767, 32767).astype(np.int16); u, inv = np.unique(Q, axis=0, return_inverse=True); I = inv.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; print(len(I), 'трикутників', len(u), 'точок', sorted(count.items(), key=lambda k: -k[1])[:14])
    gl = lambda p: [round(p[0], 4), round(p[2], 4), round(-p[1], 4)]; from pano import VIEWS
    info = dict(win=WIN, table=TABLE, box=BOX, cells=[gl((*c, TABLE['z'] + .003)) for c in cells_()], last=gl((*LAST, TABLE['z'] + .046)), shelf=SHELF, frame=FRAME, half=[HX, HY, HZ], fire=gl(O['fire'][:3]), bulbs=[gl(b) for b in O['bulbs']], flames=[gl(f) + f[3:] for f in O['flames']], star=gl(O['star']), plate=dict(x=6.7, y=[-6., 4.5], eye=[2.6, 12.]), views={k: dict(eye=gl(v[0]), yaw=v[1], pitch=v[2], lon=v[3], lat=v[4:6]) for k, v in VIEWS.items()})
    b = lambda a: base64.b64encode(a.tobytes()).decode(); wide = len(u) > 65535
    open(sys.argv[1], 'w').write('/* зібрано maisternia/geom.py: спрощена кімната (десяті частки міліметра) і місця речей */\nconst KIMNATA = ' + json.dumps(info, separators=(',', ':')) + ';\nKIMNATA.points = "' + b(u.astype('<i2')) + '";\nKIMNATA.index = "' + b(I.astype('<u4' if wide else '<u2')) + '"; KIMNATA.wide = ' + str(wide).lower() + ';\n'); print(os.path.getsize(sys.argv[1]) // 1024, 'КБ')
