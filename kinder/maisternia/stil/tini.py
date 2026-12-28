"""tini.py <день>: м'які тіні між деталями (шия, лапки, капелюх) на ту саму розкладку -> out<день>/tini.png"""
import bpy, sys, os, numpy as np; HERE = os.environ.get('STIL_TMP', '/tmp/stil'); day = sys.argv[1]; Z = np.load(f'{HERE}/out{day}/sitka.npz'); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
P, T, U, b = [], [], [], 0
for i in range(int(Z['n'])):
    if Z['lid'][i]: continue
    m = Z[f'm{i}'][0]
    if np.isnan(m[0, 0]): continue
    p = Z[f'p{i}'] @ m[:3, :3].T + m[:3, 3]; P.append(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)); T.append(Z[f't{i}'] + b); U.append(Z[f'u{i}']); b += len(p)
P, T, U = map(np.concatenate, (P, T, U)); me = bpy.data.meshes.new('t'); me.from_pydata(P.tolist(), [], T.tolist()); uv = me.uv_layers.new(name='u'); uv.data.foreach_set('uv', U[T.ravel()].astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(T)); o = bpy.data.objects.new('t', me); S.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, float(Z['foot']) - .01)); im = bpy.data.images.new('ao', 1024, 1024, float_buffer=True); m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; me.materials.append(m)
S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.device = 'CPU'; S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = .85; S.render.bake.margin = 6; S.render.bake.margin_type = 'EXTEND'; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
a = np.array(im.pixels[:], np.float32).reshape(1024, 1024, 4)[::-1, :, 0]; np.save(f'{HERE}/out{day}/tini.npy', a); print('тіні', a.min(), a.mean())
