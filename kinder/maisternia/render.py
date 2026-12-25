"""render.py <вид> <вихід.png> [ш в проби] : пробні кадри"""
import sys, json; sys.path.insert(0, __import__('os').path.dirname(__file__))
from room2 import *
STAND = {0: ((0, -1.45, 1.42), 90), 1: ((-1.45, 0, 1.42), 0), 2: ((0, 1.45, 1.42), -90), 3: ((1.45, -.1, 1.42), 180)}
NEAR = {0: ((0, .60, 1.52), 90, -33, 70), 1: ((.72, 0, 1.76), 0, 0, 68), 2: ((0, -.72, 1.60), -90, 0, 56), 3: ((-.40, -.10, 1.0), 180, -4, 68)}
def setup(samples=48, bounces=6):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: print('denoiser', e)
    c.max_bounces = bounces; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transmission_bounces = 6; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 12; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = float(os.environ.get('EXP', 0)); s.render.use_persistent_data = True; s.render.threads_mode = 'AUTO'
def camera(loc, yaw, pitch, vfov, name='cam'):
    c = bpy.data.cameras.new(name); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(vfov); c.clip_start = .02; o = link(bpy.data.objects.new(name, c)); o.location = loc; o.rotation_euler = (math.radians(90 + pitch), 0, math.radians(yaw - 90)); bpy.context.scene.camera = o; return o
def shot(path, w, h):
    r = bpy.context.scene.render; r.resolution_x, r.resolution_y = w, h; r.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    import time
    if os.path.exists(os.path.join(TMP, 'room.blend')) and '--old' in sys.argv: bpy.ops.wm.open_mainfile(filepath=os.path.join(TMP, 'room.blend'))
    else: reset(); build('--fast' not in sys.argv)
    setup(int(os.environ.get('SPP', 40))); out = sys.argv[1]
    for v in sys.argv[2].split(','):
        t = time.time()
        if v[0] == 's': k = int(v[1]); camera(STAND[k][0], STAND[k][1], -6, 68); shot(out + v + '.png', 390, 844)
        if v[0] == 'w': k = int(v[1]); camera(STAND[k][0], STAND[k][1], -6, 50); shot(out + v + '.png', 960, 540)
        if v[0] == 'c': loc, yaw, pitch, fov = NEAR[int(v[1])]; camera(loc, yaw, pitch, fov); shot(out + v + '.png', 390, 844)
        print(v, 'рендер', time.time() - t, flush=True)
    if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP, 'room.blend'))
