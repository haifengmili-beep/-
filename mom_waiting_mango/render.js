#!/usr/bin/env node
// 无头 Chromium 渲染猫 + 背景 (字幕由 comp.py 画)。
//   node render.js preview <帧...>  ;  node render.js frames <起> <止> <步>  ;  node render.js still <名字...>   (kitten / av_mom / av_son / cover)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
(async () => {
  const [mode, ...a] = process.argv.slice(2);
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 540, height: 960 } });
  pg.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); }); pg.on('pageerror', e => { console.log('[pageerror]', e.message, (e.stack || '').slice(0, 500)); process.exit(1); });
  await pg.goto(`http://localhost:${srv.address().port}/web/index.html?ss=${process.env.SS || 1.5}`); await pg.waitForFunction('window.READY === true', null, { timeout: 180000 });
  const put = (url, f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.part', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(f + '.part', f); };
  const frame = (i, d) => pg.evaluate(t => window.renderAt(t), i / 24).then(u => put(u, path.join(ROOT, 'out', d, String(i).padStart(4, '0') + '.jpg')));
  if (mode === 'still') for (const n of a) put(await pg.evaluate(n => window.still(n), n), path.join(ROOT, 'out', 'still', n + '.jpg'));
  else if (mode === 'preview') for (const i of a) { const t = Date.now(); await frame(+i, 'pv'); console.log(i, Date.now() - t, 'ms'); }
  else for (let i = +a[0]; i < +a[1]; i += +a[2] || 1) { if (fs.existsSync(path.join(ROOT, 'out', 'cat', String(i).padStart(4, '0') + '.jpg'))) continue; await frame(i, 'cat'); if (i % 50 < 4) console.log(i); }
  await br.close(); srv.close();
})();
