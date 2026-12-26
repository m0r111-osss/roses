"""napys.py <вид,вид> <частка> <проб> <напис> [напис...]: перемалювати лише стіну над полицею з іншим неоновим написом.
Кладе pano_<вид>_<номер напису>.exr і поруч .json: який прямокутник повної панорами це заступає. Далі клеїть pack.py із LATKA=<тека>:<номер>."""
import sys, os, time, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pano import *
WIDE, TOP = .80, .185; Z = 2.375  # найбільша ширина напису й висота літер, метри
def neon(body):
    """той самий неон і ті самі вогники вздовж нього, лише слова інші"""
    T = [o for o in bpy.context.scene.objects if o.type == 'FONT' and abs(o.location.z - Z) < .01 and o.location.x > HX - .1]; assert len(T) == 2, len(T)
    for o in T: o.data.body = body; o.data.size = TOP
    bpy.context.view_layer.update(); w = max(o.dimensions.x for o in T); s = min(1, WIDE / w)
    for o in T: o.data.size = TOP * s
    w *= s; L = [o for o in bpy.context.scene.objects if o.type == 'LIGHT' and o.name.split('.')[0] == 'neon']; mid = T[0].location.y
    while len(L) < max(9, round(w / .0675)): c = L[0].copy(); c.data = L[0].data.copy(); bpy.context.scene.collection.objects.link(c); L.append(c)
    for i, o in enumerate(L): o.location.y = mid + w * .46 * (2 * i / (len(L) - 1) - 1)
    print(body, 'ширина', round(w, 3), 'вогників', len(L), 'висота', round(TOP * s, 3), flush=True); return w
def frame(v, box):
    """прямокутник стіни (y0, y1, z0, z1) у частках кадру панорами"""
    (ex, ey, ez), yaw, pitch, A, b0, b1, px = VIEWS[v]; assert pitch == 0 or v == 'n0'; X = []
    for i in range(21):
        for y, z in ((box[0] + (box[1] - box[0]) * i / 20, box[2]), (box[0] + (box[1] - box[0]) * i / 20, box[3]), (box[0], box[2] + (box[3] - box[2]) * i / 20), (box[1], box[2] + (box[3] - box[2]) * i / 20)):
            d = (HX - ex, y - ey, z - ez); lo = -((math.degrees(math.atan2(d[1], d[0])) - yaw + 180) % 360 - 180); la = math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]))); X.append(((lo + A) / (2 * A), (la - b0) / (b1 - b0)))
    return [min(p[0] for p in X), max(p[0] for p in X), min(p[1] for p in X), max(p[1] for p in X)]
if __name__ == '__main__':
    bpy.ops.wm.open_mainfile(filepath=os.environ['BLEND']); k = float(sys.argv[2]); setup(int(sys.argv[3])); f = compositor(); bpy.context.scene.cycles.use_auto_tile = False; ylo, yhi, zlo, zhi = map(float, os.environ.get('BOX', '-.80,.80,2.10,2.72').split(','))
    for n, body in enumerate(sys.argv[4:]):
        neon(body); y = [o for o in bpy.context.scene.objects if o.type == 'FONT' and abs(o.location.z - Z) < .01][0].location.y
        for v in sys.argv[1].split(','):
            t = time.time(); r = pano(v, k); b = frame(v, (y + ylo, y + yhi, zlo, zhi)); W, H = r.resolution_x, r.resolution_y; q = [max(0, math.floor(b[0] * W)), min(W, math.ceil(b[1] * W)), max(0, math.floor(b[2] * H)), min(H, math.ceil(b[3] * H))]
            r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (q[0] + .5) / W, min(1, (q[1] + .5) / W), (q[2] + .5) / H, min(1, (q[3] + .5) / H)  # Blender відкидає дріб
            f.file_name = 'pano_%s_%d' % (v, n); bpy.ops.render.render(write_still=False); json.dump(dict(W=W, H=H, x=q[0], y=H - q[3], w=q[1] - q[0], h=q[3] - q[2], body=body), open(os.path.join(TMP, 'pano_%s_%d.json' % (v, n)), 'w')); print(v, q, W, H, 'с', round(time.time() - t), flush=True)
