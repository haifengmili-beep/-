#!/usr/bin/env node
// node comp.js <proud|market|phone> <背景目录> <猫帧目录> <输出目录> [k n | 名字,名字 | cover:名字]
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [mv, pd, cd, od, a, n] = process.argv.slice(2), R = { e: __dirname, p: pd, c: cd };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const m = q.url.match(/^\/([epc])\/([\w.-]+)$/), f = m && path.join(R[m[1]], m[2]); if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  fs.mkdirSync(od, { recursive: true }); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 540, height: 960 } }); p.on('pageerror', e => { console.log('[pageerror]', e.message); process.exit(1); });
  await p.goto(`http://localhost:${srv.address().port}/e/page.html`); await p.waitForFunction('window.READY === true');
  const cover = a?.startsWith('cover:') ? a.slice(6) : null; let L = fs.readdirSync(cd).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(); if (cover) L = [cover]; else if (n) L = L.filter((_, i) => i % +n === +a); else if (a) L = a.split(',');
  for (const f of L) { const u = await p.evaluate(([m, f, c]) => window.comp(m, f, c), [mv, f, cover ? mv : null]); fs.writeFileSync(path.join(od, (cover ? '_cover' : f) + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); srv.close();
});
