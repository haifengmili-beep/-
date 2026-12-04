#!/usr/bin/env node
// 出两张角色单人图: node portrait.js  -> output/dog.png, output/girl.png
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
  for (const who of ['dog', 'girl']) {
    const url = await page.evaluate(w => window.shot(w), who);
    fs.writeFileSync(path.join(ROOT, 'output', `${who}.png`), Buffer.from(url.split(',')[1], 'base64')); console.log(who, 'ok');
  }
  await browser.close(); srv.close();
})();
