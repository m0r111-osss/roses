"""usd.py <день> <назва>: текстури, рух і дотик в один .usdz, готовий для «Швидкого перегляду» на iOS"""
import sys, os, numpy as np, shutil; from PIL import Image; from pxr import Usd, UsdGeom, UsdShade, UsdUtils, Sdf, Gf, Vt
HERE = os.environ.get('STIL_TMP', '/tmp/stil'); day, name = sys.argv[1], sys.argv[2]; O = f'{HERE}/out{day}'; Z = np.load(f'{O}/sitka.npz'); os.chdir(O); srgb = lambda c: np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
A, N, R = Z['A'], Z['N'], Z['R']; SZ = A.shape[0]; ao = np.asarray(Image.fromarray((np.clip(np.load('tini.npy'), 0, 1) * 255).astype(np.uint8)).resize((SZ, SZ), Image.BICUBIC)) / 255.; ao = np.maximum(ao, .02); ao = np.maximum(ao, Z['Mt']); A = np.clip(A, 0, 1) ** 1.28 * (.30 + .70 * ao ** .8)[..., None]
Image.fromarray((srgb(np.clip(A, 0, 1)) * 255 + .5).astype(np.uint8)).save('kolir.jpg', quality=90, subsampling=0); Image.fromarray((np.clip(N * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8)).save('relief.jpg', quality=88, subsampling=0); MT = Z['Mt'].max() > 0; Image.fromarray((np.dstack([R, Z['Mt'], R * 0]) * 255).astype(np.uint8) if MT else (R * 255).astype(np.uint8)).resize((SZ // 2, SZ // 2)).save('blysk.png')
U, foot, mid, n = float(Z['U']), float(Z['foot']), Z['mid'], int(Z['n']); FR = Z['m0'].shape[0]
def quat(R_):
    """матриця -> кватерніон (w, x, y, z)"""
    t = np.trace(R_)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [s / 4, (R_[2, 1] - R_[1, 2]) / s, (R_[0, 2] - R_[2, 0]) / s, (R_[1, 0] - R_[0, 1]) / s]
    else:
        i = int(np.argmax(np.diag(R_))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-12, R_[i, i] - R_[j, j] - R_[k, k] + 1)) * 2; q = [0] * 4; q[0] = (R_[k, j] - R_[j, k]) / s; q[i + 1] = s / 4; q[j + 1] = (R_[j, i] + R_[i, j]) / s; q[k + 1] = (R_[k, i] + R_[i, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
def trs(M):
    """місце, поворот, розмір на кожен кадр; де деталі нема, вона стискається в точку"""
    gone = np.isnan(M[:, 0, 0]); last = None; T, Q, S = [], [], []; first = M[~gone][0]
    for f in range(len(M)):
        m = first if last is None else last
        if not gone[f]: m = last = M[f]
        s = np.linalg.norm(m[:3, :3], axis=0); r = m[:3, :3] / s; u, _, v = np.linalg.svd(r); r = u @ v; q = quat(r)
        if Q and np.dot(q, Q[-1]) < 0: q = -q
        T.append((m[:3, 3] - [mid[0], foot, mid[1]]) * U); Q.append(q); S.append(s * (1e-3 if gone[f] else 1))
    T, Q, S = map(np.array, (T, Q, S)); K = 18
    for f in range(FR - K, FR):  # кінець плавно сходиться з початком
        k = (f - (FR - K) + 1) / K; k = k * k * (3 - 2 * k); q0 = Q[0] if np.dot(Q[0], Q[f]) > 0 else -Q[0]; T[f] = T[f] * (1 - k) + T[0] * k; Q[f] = Q[f] * (1 - k) + q0 * k; Q[f] /= np.linalg.norm(Q[f]); S[f] = S[f] * (1 - k) + S[0] * k
    return T, Q, S
st = Usd.Stage.CreateNew('tvar.usdc'); UsdGeom.SetStageUpAxis(st, UsdGeom.Tokens.y); UsdGeom.SetStageMetersPerUnit(st, 1.); st.SetTimeCodesPerSecond(24); st.SetFramesPerSecond(24); st.SetStartTimeCode(0); st.SetEndTimeCode(FR - 1); st.GetRootLayer().customLayerData = {'creator': 'kinder'}
root = UsdGeom.Xform.Define(st, '/Tvarynka'); st.SetDefaultPrim(root.GetPrim()); Usd.ModelAPI(root).SetKind('component'); toy = UsdGeom.Xform.Define(st, '/Tvarynka/Tilo')
mat = UsdShade.Material.Define(st, '/Tvarynka/Viazka'); sh = UsdShade.Shader.Define(st, '/Tvarynka/Viazka/Vyd'); sh.CreateIdAttr('UsdPreviewSurface'); rd = UsdShade.Shader.Define(st, '/Tvarynka/Viazka/St'); rd.CreateIdAttr('UsdPrimvarReader_float2'); rd.CreateInput('varname', Sdf.ValueTypeNames.String).Set('st'); rd.CreateOutput('result', Sdf.ValueTypeNames.Float2)
def tex(nm, f, space, out, ty):
    t = UsdShade.Shader.Define(st, '/Tvarynka/Viazka/' + nm); t.CreateIdAttr('UsdUVTexture'); t.CreateInput('file', Sdf.ValueTypeNames.Asset).Set(f); t.CreateInput('st', Sdf.ValueTypeNames.Float2).ConnectToSource(rd.ConnectableAPI(), 'result'); t.CreateInput('wrapS', Sdf.ValueTypeNames.Token).Set('clamp'); t.CreateInput('wrapT', Sdf.ValueTypeNames.Token).Set('clamp'); t.CreateInput('sourceColorSpace', Sdf.ValueTypeNames.Token).Set(space)
    if nm == 'Relief': t.CreateInput('scale', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(2, 2, 2, 1)); t.CreateInput('bias', Sdf.ValueTypeNames.Float4).Set(Gf.Vec4f(-1, -1, -1, 0))
    t.CreateOutput(out, ty); return t
sh.CreateInput('diffuseColor', Sdf.ValueTypeNames.Color3f).ConnectToSource(tex('Kolir', 'kolir.jpg', 'sRGB', 'rgb', Sdf.ValueTypeNames.Float3).ConnectableAPI(), 'rgb'); sh.CreateInput('normal', Sdf.ValueTypeNames.Normal3f).ConnectToSource(tex('Relief', 'relief.jpg', 'raw', 'rgb', Sdf.ValueTypeNames.Float3).ConnectableAPI(), 'rgb'); bl = tex('Blysk', 'blysk.png', 'raw', 'r', Sdf.ValueTypeNames.Float); sh.CreateInput('roughness', Sdf.ValueTypeNames.Float).ConnectToSource(bl.ConnectableAPI(), 'r'); me_ = sh.CreateInput('metallic', Sdf.ValueTypeNames.Float)
if MT: bl.CreateOutput('g', Sdf.ValueTypeNames.Float); me_.ConnectToSource(bl.ConnectableAPI(), 'g')
else: me_.Set(0.)
sh.CreateInput('useSpecularWorkflow', Sdf.ValueTypeNames.Int).Set(0); sh.CreateOutput('surface', Sdf.ValueTypeNames.Token); mat.CreateSurfaceOutput().ConnectToSource(sh.ConnectableAPI(), 'surface')
f3 = lambda a: Vt.Vec3fArray.FromNumpy(np.ascontiguousarray(a, np.float32))
for i in range(n):
    x = UsdGeom.Xform.Define(st, f'/Tvarynka/Tilo/D{i}'); T, Q, S = trs(Z[f'm{i}']); a, b, c = x.AddTranslateOp(), x.AddOrientOp(), x.AddScaleOp()
    for f in range(FR): a.Set(Gf.Vec3d(*map(float, T[f])), f); b.Set(Gf.Quatf(float(Q[f][0]), *map(float, Q[f][1:])), f); c.Set(Gf.Vec3f(*map(float, S[f])), f)
    p, t = Z[f'p{i}'] * U, Z[f't{i}']; me = UsdGeom.Mesh.Define(st, f'/Tvarynka/Tilo/D{i}/Sitka'); me.CreatePointsAttr(f3(p)); me.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(t), 3, np.int32))); me.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(np.ascontiguousarray(t.ravel(), np.int32))); q = Z[f'n{i}']; q = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6); me.CreateNormalsAttr(f3(q)); me.SetNormalsInterpolation('vertex'); me.CreateSubdivisionSchemeAttr('none'); me.CreateExtentAttr(f3(np.stack([p.min(0), p.max(0)]))); UsdGeom.PrimvarsAPI(me).CreatePrimvar('st', Sdf.ValueTypeNames.TexCoord2fArray, 'vertex').Set(Vt.Vec2fArray.FromNumpy(np.ascontiguousarray(Z[f'u{i}'], np.float32))); UsdShade.MaterialBindingAPI.Apply(me.GetPrim()).Bind(mat)
# дотик: підстрибує й пищить
if os.path.exists('zvuk.m4a'):
    st.SetMetadata('comment', '')
    def prim(p, t, **k):
        q = st.DefinePrim(p, t)
        for nm, (ty, v) in k.items(): q.CreateAttribute(nm.replace('__', ':'), ty, variability=Sdf.VariabilityUniform if ty == Sdf.ValueTypeNames.Token or nm == 'loops' else Sdf.VariabilityVarying).Set(v)
        return q
    B = '/Tvarynka/Dotyk'; V_ = Sdf.ValueTypeNames; be = prim(B, 'Preliminary_Behavior', exclusive=(V_.Bool, False)); tr = prim(B + '/Torknulys', 'Preliminary_Trigger', info__id=(V_.Token, 'TapGesture')); gr = prim(B + '/Razom', 'Preliminary_Action', info__id=(V_.Token, 'Group'), type=(V_.Token, 'parallel'), loops=(V_.Bool, False), performCount=(V_.Int, 1)); em = prim(B + '/Skok', 'Preliminary_Action', info__id=(V_.Token, 'Emphasize'), motionType=(V_.Token, 'bounce'), style=(V_.Token, 'basic'), duration=(V_.Double, .7), multiplePerformOperation=(V_.Token, 'ignore')); au = prim(B + '/Pysk', 'Preliminary_Action', info__id=(V_.Token, 'Audio'), type=(V_.Token, 'play'), auralMode=(V_.Token, 'spatial'), gain=(V_.Double, 1.), audio=(V_.Asset, Sdf.AssetPath('zvuk.m4a')), multiplePerformOperation=(V_.Token, 'ignore'))
    be.CreateRelationship('triggers').SetTargets([tr.GetPath()]); be.CreateRelationship('actions').SetTargets([gr.GetPath()]); gr.CreateRelationship('actions').SetTargets([em.GetPath(), au.GetPath()])
    for q in (tr, em, au): q.CreateRelationship('affectedObjects').SetTargets([toy.GetPath()])
st.GetRootLayer().Save(); dst = f'{HERE}/{name}.usdz'
if os.path.exists(dst): os.remove(dst)
print('спаковано', UsdUtils.CreateNewARKitUsdzPackage('tvar.usdc', dst), os.path.getsize(dst) // 1024, 'КБ', {f: os.path.getsize(f) // 1024 for f in ('tvar.usdc', 'kolir.jpg', 'relief.jpg', 'blysk.png')})
from pxr import UsdValidation as UV
c = UV.ValidationContext(UV.ValidationRegistry().GetOrLoadAllValidators() if hasattr(UV.ValidationRegistry(), 'GetOrLoadAllValidators') else UV.ValidationRegistry().GetOrLoadAllValidatorSuites()); e = c.Validate(Usd.Stage.Open(dst)); print('зауважень', len(e)); [print('  ', x.GetErrorAsString()[:200]) for x in e[:8]]
