#!/usr/bin/env node
// node render.js preview [id ...] -> output/_sheet.png   (4 个时间点的检查图)
// node render.js shard <k> <m>     -> 只渲染第 k/m 份 (并行用)
// node render.js                 -> output/frames/<id>/00.png ... + output/png/<编号_文字>.png
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname, OUT = path.join(ROOT, 'output'), N = 32;
const KEY = { there: 0.5, yay: 0.2, sorry: 0.3, cheer: 0.1, go: 0.06, thanks: 0.05, love: 0.62 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0, () => res(s)); });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/web/index.html`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const list = await page.evaluate(() => window.LIST);
  const save = async (i, p, f, text = true) => fs.writeFileSync(f, Buffer.from((await page.evaluate(([i, p, t]) => window.renderSticker(i, p, t), [i, p, text])).split(',')[1], 'base64'));
  const [mode, ...ids] = process.argv.slice(2);
  if (mode === 'preview') {
    const d = path.join(OUT, 'frames', '_pv'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    let k = 0; for (let i = 0; i < list.length; i++) if (!ids.length || ids.includes(list[i].id)) for (const p of ids.length ? [0, 0.3, 0.55, 0.8] : [KEY[list[i].id] ?? 0.2]) await save(i, p, path.join(d, String(k++).padStart(3, '0') + '.png'));
  } else {
    const [sk, sm] = mode === 'shard' ? ids.map(Number) : [0, 1];
    fs.mkdirSync(path.join(OUT, 'png'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
    for (let i = sk; i < list.length; i += sm) {
      const { id, text } = list[i], d = path.join(OUT, 'frames', id); fs.mkdirSync(d, { recursive: true });
      for (let k = 0; k < N; k++) await save(i, k / N, path.join(d, String(k).padStart(2, '0') + '.png'));
      const nm = `${String(i + 1).padStart(2, '0')}_${text.replace(/[！？]/g, '')}`;
      await save(i, KEY[id] ?? 0.2, path.join(OUT, 'png', nm + '.png')); await save(i, KEY[id] ?? 0.2, path.join(OUT, 'frames', id + '_notext.png'), false);
      console.log(nm);
    }
    fs.writeFileSync(path.join(OUT, 'frames', 'list.json'), JSON.stringify(list));
  }
  await browser.close(); srv.close();
})();
