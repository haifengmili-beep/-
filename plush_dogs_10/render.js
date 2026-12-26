#!/usr/bin/env node
// node render.js [编号...]  -> output/<品种>.png (2160x2880, 无文字; 成品另存为 jpg)
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', e => console.log('[pageerror]', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await p.goto(`http://localhost:${srv.address().port}/web/index.html`); await p.waitForFunction('window.READY === true', null, { timeout: 60000 });
  const ids = process.argv.slice(2).map(Number), all = ids.length ? ids : Array.from({ length: await p.evaluate('COUNT') }, (_, i) => i + 1);
  for (const i of all) { const u = await p.evaluate(i => window.shot(i), i - 1), n = await p.evaluate(i => window.NAME(i), i - 1); fs.writeFileSync(path.join(__dirname, 'output', n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n); }
  await b.close(); srv.close();
});
