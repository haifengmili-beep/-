// node dbg.js out.jpg t px,py,pz,tx,ty,tz,fov [t cam ...]  -> 调试机位
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright'); const ROOT = __dirname;
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/json' }); fs.createReadStream(f).pipe(r); }).listen(0, () => res(s)); });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage();
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/web/index.html`); await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const a = process.argv.slice(2); const out = a.shift();
  for (let i = 0; i < a.length; i += 2) { const cam = a[i + 1] === '-' ? null : a[i + 1].split(',').map(Number);
    const url = await p.evaluate(([t, c, H]) => { window.HOLD = H; window.DEBUGCAM = c; return window.renderAt(t); }, [+a[i], cam, JSON.parse(process.env.HOLD || '{}')]);
    fs.writeFileSync(`${out}_${i / 2}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
  if (process.env.HEADS) for (const t of process.env.HEADS.split(",")) console.log(t, await p.evaluate(([t, H]) => { window.HOLD = H; window.DEBUGCAM = null; window.renderAt(+t); const P = window.__P, v = new P.THREE.Vector3();
    const g = P.gma, f = o => o.toArray().slice(0, 3).map(n => n.toFixed(2)).join(','); return 'gmaHead ' + f(g.headG.rotation) + ' upper ' + f(g.upper.rotation) + ' | ' + Object.entries(P).filter(([k, x]) => x.headG && x.root.visible).map(([k, x]) => { x.headG.updateMatrixWorld(true); x.headG.localToWorld(v.set(0, 0.42, 0)); return k + ':' + v.toArray().map(n => n.toFixed(2)).join(','); }).join("  "); }, [t, JSON.parse(process.env.HOLD || "{}")]));
  await b.close(); srv.close();
})();
