#!/usr/bin/env node
// node render.js preview [id ...] -> output/_pv/NNN.png | node render.js shard k m -> output/frames/<编号_文字>/00.png .. 89.png + output/png/
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = __dirname, OUT = path.join(ROOT, 'output'), N = 90, TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror]', e.message)); page.on('console', m => m.type() === 'error' && console.log('[console]', m.text()));
  await page.goto(`http://localhost:${srv.address().port}/web/index.html`); await page.waitForFunction('window.READY === true', null, { timeout: 60000 });
  const list = await page.evaluate(() => window.LIST), save = async (i, p, f, t = true) => fs.writeFileSync(f, Buffer.from((await page.evaluate(a => window.renderSticker(...a), [i, p, t])).split(',')[1], 'base64'));
  const [mode, ...a] = process.argv.slice(2), mkdir = d => { fs.mkdirSync(d, { recursive: true }); return d; };
  if (mode === 'preview') { const d = path.join(OUT, '_pv'); fs.rmSync(d, { recursive: true, force: true }); mkdir(d); let k = 0; for (let i = 0; i < list.length; i++) if (!a.length || a.includes(list[i].id)) for (const p of a.length ? [0, 0.2, 0.45, 0.7] : [list[i].key, 0.66]) await save(i, p, path.join(d, String(k++).padStart(3, '0') + '.png')); }
  else for (let i = +a[0]; i < list.length; i += +a[1]) { const { text, key } = list[i], nm = `${String(i + 1).padStart(2, '0')}_${text.replace(/[！？～]/g, '')}`, d = mkdir(path.join(OUT, 'frames', nm)); for (let k = 0; k < N; k++) await save(i, k / N, path.join(d, String(k).padStart(2, '0') + '.png')); await save(i, key, path.join(mkdir(path.join(OUT, 'png')), nm + '.png')); console.log(nm); }
  await browser.close(); srv.close();
})();
