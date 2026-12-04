#!/usr/bin/env node
// 出角色单人图: node portrait.js [gold|silver ...]  -> output/<dog|girl|cat|pair>[_silver].png (金色无后缀; WHO=cat,pair 只出部分)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname, TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 720 } });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/web/portrait.html`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const sets = process.argv.slice(2).length ? process.argv.slice(2) : ['gold', 'silver'];
  for (const set of sets) for (const who of (process.env.WHO || 'dog,girl,cat,pair').split(',')) {
    const url = await page.evaluate(([w, s]) => window.shot(w, s), [who, set]);
    fs.writeFileSync(path.join(ROOT, 'output', `${who}${set === 'gold' ? '' : '_' + set}.png`), Buffer.from(url.split(',')[1], 'base64')); console.log(set, who, 'ok');
  }
  await browser.close(); srv.close();
})();
