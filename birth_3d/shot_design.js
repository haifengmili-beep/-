// node shot_design.js -> output/design_mom.png, output/design_duo.png
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = __dirname; const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const c of ['mom', 'duo']) { const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(`http://localhost:${srv.address().port}/web/design.html?card=${c}`); await p.waitForFunction('window.READY === true', null, { timeout: 60000 });
    const u = await p.evaluate(() => window.SHOT); fs.writeFileSync(path.join(ROOT, 'output', `design_${c}.png`), Buffer.from(u.split(',')[1], 'base64')); console.log(c); }
  await b.close(); srv.close(); });
