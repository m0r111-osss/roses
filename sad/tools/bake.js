/* Готує atlas.js: node tools/bake.js (потрібен playwright).
 * 64 клітинки 8×8 по 256 px, окремо для ночі й дня:
 *   0–39  троянди: 5 кольорів × (5 кадрів розкриття + 3 інші квітки)
 *   40–47 гілки з листям,  48–53 трава */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), COLORS = ['crimson', 'blush', 'ivory', 'coral', 'mauve'], jobs = [];
COLORS.forEach((color, c) => {
  const flower = { color, stem: 1.9, leaves: 0, zoom: 1.95, lookY: .3, side: -1, pitch: .2 };
  [0, .2, .42, .66, .9].forEach((open, k) => jobs.push([c * 8 + k, { ...flower, seed: 21 + c, open, turn: .25, nod: .7 }]));
  jobs.push([c * 8 + 5, { ...flower, seed: 40 + c, open: .95, turn: -.6, nod: 1.1 }]);
  jobs.push([c * 8 + 6, { ...flower, seed: 60 + c, open: .82, turn: .9, nod: .95 }]);
  jobs.push([c * 8 + 7, { ...flower, seed: 80 + c, open: .58, turn: -1.1, nod: .6 }]);
});
for (let k = 0; k < 8; k++) jobs.push([40 + k, { kind: 'sprig', seed: 100 + k, zoom: 1.62, lookY: -.03, pitch: .1, side: -1 }]);
for (let k = 0; k < 6; k++) jobs.push([48 + k, { kind: 'grass', seed: 200 + k, zoom: 1.8, lookY: 0, pitch: .05, side: -1 }]);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const part = async (night, jobs) => {
    const p = await b.newPage(); p.on('pageerror', e => { throw e; });
    await p.setContent('<body>'); await p.addScriptTag({ path: path.join(root, 'rose.js') });
    return p.evaluate(({ jobs, night }) => {
      const C = 256, out = document.createElement('canvas'); out.width = out.height = C * 8; const g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
      const r = new Rose(document.createElement('canvas'));
      for (const [i, o] of jobs) g.drawImage(r.bake({ ...o, night }, 512, 512), i % 8 * C + 3, (i / 8 | 0) * C + 3, C - 6, C - 6);
      return out.toDataURL('image/png');
    }, { jobs, night });
  };
  const N = 3, split = n => Array.from({ length: N }, (_, k) => part(n, jobs.filter((_, i) => i % N === k))), all = await Promise.all([...split(1), ...split(0)]);
  const join = await b.newPage(), merge = parts => join.evaluate(async parts => {
    const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
    for (const src of parts) { const i = new Image(); i.src = src; await i.decode(); g.drawImage(i, 0, 0); }
    return c.toDataURL('image/webp', .9);
  }, parts);
  const night = await merge(all.slice(0, N)), day = await merge(all.slice(N)); await b.close();
  fs.writeFileSync(path.join(root, 'atlas.js'), `/* Згенеровано tools/bake.js із rose.js */\nwindow.ATLAS=${JSON.stringify({ night, day })};\n`);
  for (const [n, d] of [['night', night], ['day', day]]) if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], n + '.webp'), Buffer.from(d.split(',')[1], 'base64'));
  console.log('atlas.js', fs.statSync(path.join(root, 'atlas.js')).size >> 10, 'KB');
})();
