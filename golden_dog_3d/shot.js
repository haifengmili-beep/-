const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = __dirname, TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/web/index.html`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  for (const n of (process.argv[2] || "1,2,3,4").split(",").map(Number)) { const url = await page.evaluate(n => window.renderPic(n), n);
    fs.writeFileSync(path.join(ROOT, 'output', `golden_owner_dog_${n}.jpg`), Buffer.from(url.split(',')[1], 'base64')); console.log('pic', n); }
  await browser.close(); srv.close();
})();
