#!/usr/bin/env node
// node stickers_render.js preview          -> output/_pv/<id>_<k>.png (每个 3 帧检查图)
// node stickers_render.js frames <余数> <进程数> -> output/frames/st/<id>/00.png ... (32 帧)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = __dirname, N = 32, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff': 'font/woff', '.woff2': 'font/woff2' };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage(); page.on('pageerror', e => console.log('[pageerror]', e.message)); page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await page.goto(`http://localhost:${srv.address().port}/web/stickers.html?set=${process.env.SET || 1}`); await page.waitForFunction('window.READY === true', null, { timeout: 90000 });
  const list = await page.evaluate(() => window.LIST), [mode, r = 0, m = 1] = process.argv.slice(2), save = async (i, p, f) => fs.writeFileSync(f, Buffer.from((await page.evaluate(([i, p]) => window.renderSticker(i, p), [i, p])).split(',')[1], 'base64'));
  const base = path.join(ROOT, 'output', mode === 'preview' ? '_pv' : 'frames/st' + (process.env.SET || 1)); fs.mkdirSync(base, { recursive: true }); if (+r === 0) fs.writeFileSync(path.join(base, 'list.json'), JSON.stringify(list));
  for (let i = +r; i < list.length; i += +m) { const id = list[i].id; if (mode === 'preview') { let k = 0; for (const p of [0.08, 0.4, 0.7]) await save(i, p, path.join(base, `${id}_${k++}.png`)); } else { const d = path.join(base, id); fs.mkdirSync(d, { recursive: true }); for (let k = 0; k < N; k++) await save(i, k / N, path.join(d, String(k).padStart(2, '0') + '.png')); } }
  await b.close(); srv.close();
})();
