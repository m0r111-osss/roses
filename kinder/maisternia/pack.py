"""pack.py <тека-виходу> <вид...>: шари світла -> webp для сцени + пробний кадр із тією самою проявкою, що й у браузері.
<вид>.webp   колір: (c / 6) ^ (1/2.6)
<вид>-m.webp пів розміру (для чітких чверть), зліва частки вогню, гірлянд, ламп (rgb); справа відстань (r: 1 - .35 / (d + .35))"""
import sys, os, numpy as np, OpenEXR
from PIL import Image
TMP = os.environ['KIN_TMP']; G = ['fire', 'bulbs', 'lamp', 'night', 'rest']; MIX = dict(fire=1., bulbs=1., lamp=.85, night=.55, rest=1.)  # місяць слабший, щоб біле лишалось теплим
L = np.array([.2126, .7152, .0722])
def load(v):
    p = OpenEXR.File(os.path.join(TMP, 'pano_%s.exr' % v)).parts; ch = {}
    for q in p:
        for k, c in q.channels.items(): ch[(q.name() + '.' if len(p) > 1 else '') + k] = c.pixels
    return ch
def rgb(ch, g):
    k = [n for n in ch if g in n.split('.')]; a = ch[k[0]][..., :4] if len(k) == 1 else np.stack([next(ch[n] for n in k if n.endswith('.' + c)) for c in 'RGBA'], -1); return np.nan_to_num(a.astype(np.float32)) * np.array([MIX[g]] * 3 + [1.], np.float32)
def fill(img, a):
    """за краєм віконного отвору продовжити колір рами"""
    from scipy import ndimage
    i = ndimage.distance_transform_edt(a < .999, return_distances=False, return_indices=True); return img[i[0], i[1]]
def tone(c, ex=1.):
    c = c * ex; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return np.clip(c, 0, 1) ** (1 / 2.2)
def save(im, out, v):
    """<вид>.webp для великого екрана, -t для телефона, -s легка: вона є одразу, поки їде чітка"""
    im.save(os.path.join(out, v + '.webp'), quality=84, method=6)
    for tail, w, q in (('-t', 3200, 82), ('-s', 1120, 78)):
        i = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); i.save(os.path.join(out, v + tail + '.webp'), quality=q, method=6)
def small(a, h, w): return np.stack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.BOX)) for i in range(a.shape[-1])], -1)
def sh(im, al):
    """світло навколо точки: дев'ять чисел на колір (уже згорнуті з косинусом і поділені на пі). Осі сцени: x праворуч, y вгору, z до глядача"""
    H, W = al.shape; la = (np.arange(H)[::-1] + .5) / H * np.pi - np.pi / 2; lo = (np.arange(W) + .5) / W * 2 * np.pi - np.pi; lo, la = np.meshgrid(lo, la); x, y, z = np.cos(la) * np.sin(lo), np.sin(la), -np.cos(la) * np.cos(lo); dw = np.cos(la) * (np.pi / H) * (2 * np.pi / W)
    B = [.282095 * np.ones_like(x), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; A = [1, 2 / 3, 2 / 3, 2 / 3] + [1 / 4] * 5
    return [[round(float((im[..., c] * b * dw).sum() * a), 5) for c in range(3)] for a, b in zip(A, B)]
def probes(out, names):
    """маленькі сфери для відблисків і числа для м'якого світла"""
    import json
    J = {}
    for v in names:
        ch = load(v); q = {g: rgb(ch, g) for g in G}; al = q['rest'][..., 3]; q['night'][..., :3] += (1 - al[..., None]) * np.array([.012, .016, .042]); J[v] = {g: sh(q[g][..., :3], al) for g in G}; tot = sum(q[g][..., :3] for g in G).clip(0); Image.fromarray((np.clip(tot / 6, 0, 1) ** (1 / 2.6) * 255 + .5).astype(np.uint8)).save(os.path.join(out, v + '.webp'), quality=90, method=6)
    open(os.path.join(out, 'svitlo.js'), 'w').write('/* зібрано maisternia/pack.py: м\'яке світло довкола столу, полиці, фото й подушки, кожен шар окремо */\nKIMNATA.light = ' + json.dumps(J, separators=(',', ':')) + ';\n'); print('зонди', {v: [round(x, 3) for x in np.sum([J[v][g][0] for g in G], 0) * .282] for v in names})
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    if [v for v in sys.argv[2:] if v[0] == 'p']: probes(out, [v for v in sys.argv[2:] if v[0] == 'p'])
    for v in [v for v in sys.argv[2:] if v[0] != 'p']:
        ch = load(v); q = {g: rgb(ch, g) for g in G}; al = q['rest'][..., 3]; tot = sum(q[g][..., :3] for g in G).clip(0); H, W = al.shape
        if (al < .999).any(): tot = fill(tot, al)
        enc = np.clip(tot / 6, 0, 1) ** (1 / 2.6); r = np.random.default_rng(1).uniform(-.5, .5, enc.shape); full = Image.fromarray(np.clip(enc * 255 + r * .8 + .5, 0, 255).astype(np.uint8)); save(full, out, v)
        n = 4 if W > 3000 else 2; h, w = H // n, W // n; lum = {g: small((q[g][..., :3] @ L)[..., None].astype(np.float32), h, w)[..., 0] for g in G}; s = sum(lum.values()) + 1e-4; m = np.stack([lum[g] / s for g in ('fire', 'bulbs', 'lamp')], -1); d = [ch[n] for n in ch if 'depth' in n.lower()][0].astype(np.float32); d = d[..., 0] if d.ndim == 3 else d; d = np.asarray(Image.fromarray(np.where(np.isfinite(d) & (d < 90), d, 90)).resize((w, h), Image.NEAREST)); dd = np.repeat((1 - .35 / (d + .35))[..., None], 3, -1)
        Image.fromarray((np.clip(np.concatenate([m, dd], 1), 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(out, v + '-m.webp'), quality=86, method=6)
        Image.fromarray((tone(tot, float(os.environ.get('EX', 1.))) * 255).astype(np.uint8)).save(os.path.join(TMP, 'look_%s.png' % v)); print(v, W, H, {g: round(float((q[g][..., :3] @ L).mean()), 4) for g in G}, os.path.getsize(os.path.join(out, v + '.webp')) // 1024, 'КБ', os.path.getsize(os.path.join(out, v + '-m.webp')) // 1024, 'КБ')
