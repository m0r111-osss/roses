/* Записує сцену кадрами для живих шпалер: node spilne/tools/film.js <сцена> <тека> [перший] [останній] [ширина] [висота]
   Кадри замикаються в петлю. Далі: ffmpeg -framerate 30 -i <тека>/%04d.jpg -pix_fmt yuv420p <сцена>.mp4 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const [, , scene, dir, a = 0, z = 0, w = 1080, h = 2400] = process.argv, FPS = 30;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  p.on('pageerror', e => { console.error(e.message); process.exit(1); }); fs.mkdirSync(dir, { recursive: true });
  await p.goto('file://' + path.join(__dirname, '../..', scene, 'index.html?kadr')); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { polling: 200 });
  const n = await p.evaluate(() => LOOP) * FPS, last = +z || n, shot = i => p.evaluate(t => { kod.at(t); return kod.K.cv.toDataURL('image/jpeg', .95); }, (i % n + n) % n / FPS);
  for (let i = +a - 4; i < a; i++) await shot(i); // розігрів: символи звикають до попереднього кадру
  for (let i = +a; i < last; i++) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from((await shot(i)).split(',')[1], 'base64'));
  await b.close();
})();
