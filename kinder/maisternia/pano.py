"""pano.py <вид,вид> [частка розміру] [проб]: панорами з готової room.blend, кожен шар світла окремо очищений від шуму.
Кадр: рівнокутна проєкція від ока eye, вісь уздовж (yaw, pitch); лон ±A, лат ±B градусів."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render import *
VIEWS = {  # око, курс, нахил, ±лон, лат від..до, пікселів на градус; s здалеку, n зблизька, c посеред повороту
 's0': ((0, -1.45, 1.42), 90, 0, 84, -58, 46, 14.), 's1': ((-1.45, 0, 1.42), 0, 0, 84, -58, 46, 14.), 's2': ((0, 1.40, 1.42), -90, 0, 84, -58, 46, 14.), 's3': ((1.45, -.1, 1.42), 180, 0, 84, -58, 46, 14.),
 'n0': ((0, .60, 1.52), 90, -30, 52, -40, 40, 18.), 'n1': ((.72, 0, 1.76), 0, 0, 52, -42, 42, 18.), 'n2': ((0, -.72, 1.60), -90, 0, 52, -40, 40, 18.), 'n3': ((-.40, -.10, 1.0), 180, -2, 52, -42, 42, 18.),
    'c0': ((-.725, -.725, 1.42), 45, 0, 72, -52, 46, 11.), 'c1': ((-.725, .70, 1.42), -45, 0, 72, -52, 46, 11.), 'c2': ((.725, .65, 1.42), -135, 0, 72, -52, 46, 11.), 'c3': ((.725, -.775, 1.42), 135, 0, 84, -58, 46, 14.),
    'n4': ((-1.16, .04, 1.30), 104, -4, 58, -46, 42, 18.)}  # c3 це ще й вигляд на ялинку здалеку, n4 біля ялинки
GROUPS = ['fire', 'bulbs', 'lamp', 'night', 'rest']
def compositor():
    """кожна група світла йде через знешумлення з альбедо й нормалями"""
    sc = bpy.context.scene; vl = bpy.context.view_layer
    for g in GROUPS:
        if g not in [q.name for q in vl.lightgroups]: vl.lightgroups.add(name=g)
    vl.use_pass_z = True; vl.cycles.denoising_store_passes = True; sc.cycles.use_denoising = False
    t = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); sc.compositing_node_group = t; sc.render.use_compositing = True; sc.render.compositor_device = 'CPU'; r = t.nodes.new('CompositorNodeRLayers'); f = t.nodes.new('CompositorNodeOutputFile'); f.format.media_type = 'MULTI_LAYER_IMAGE'; f.format.file_format = 'OPEN_EXR_MULTILAYER'; f.format.color_depth = '16'; f.directory = TMP; f.file_name = 'layer'
    outs = {o.name: o for o in r.outputs}
    for g in GROUPS:
        d = t.nodes.new('CompositorNodeDenoise'); t.links.new(outs['Combined_' + g], d.inputs['Image']); t.links.new(outs['Denoising Albedo'], d.inputs['Albedo']); t.links.new(outs['Denoising Normal'], d.inputs['Normal']); f.file_output_items.new('RGBA', g); t.links.new(d.outputs[0], f.inputs[g])
    f.file_output_items.new('FLOAT', 'depth'); t.links.new(outs['Depth'], f.inputs['depth']); return f
def pano(name, k=1.):
    eye, yaw, pitch, A, b0, b1, px = VIEWS[name]; o = camera(eye, yaw, pitch, 60, name); c = o.data; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.longitude_min, c.longitude_max = math.radians(-A), math.radians(A); c.latitude_min, c.latitude_max = math.radians(b0), math.radians(b1); r = bpy.context.scene.render; r.resolution_x, r.resolution_y = int(2 * A * px * k) // 2 * 2, int((b1 - b0) * px * k) // 2 * 2; return r
if __name__ == '__main__':
    bpy.ops.wm.open_mainfile(filepath=os.environ.get('BLEND', os.path.join(TMP, 'room.blend'))); k = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; setup(int(sys.argv[3]) if len(sys.argv) > 3 else 64); f = compositor(); bpy.context.scene.cycles.use_auto_tile = False
    for v in sys.argv[1].split(','):
        t = time.time(); r = pano(v, k); f.file_name = 'pano_' + v; r.filepath = os.path.join(TMP, 'tmp_' + v); bpy.ops.render.render(write_still=False); print(v, r.resolution_x, r.resolution_y, 'с', round(time.time() - t), flush=True)
