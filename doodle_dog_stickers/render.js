// node render.js sheet out.jpg <id,id..> <n>   每个表情 n 张小图的预览拼图
// node render.js frames <r> <k>                渲染第 r, r+k.. 个: output/frames/<id>/{mp4,png}_%03d
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'); const R = __dirname, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), pg = await b.newPage(); pg.on('pageerror', e => console.log('ERR', e.message)); await pg.goto(`http://localhost:${srv.address().port}/web/index.html`);
  const L = await pg.evaluate(async () => { await document.fonts.load('80px "ZCOOL KuaiLe"', ST.map(s => s.n).join('') + '+ 关注哈叭Z?…'); return ST.map(s => [s.n, s.L]); }), [mode, a, x, n] = process.argv.slice(2);
  if (mode === 'sheet') { const u = await pg.evaluate(async ([ids, n]) => { const o = document.createElement('canvas'), z = 384; o.width = z * n; o.height = z * ids.length; const g = o.getContext('2d'); for (let j = 0; j < ids.length; j++) for (let i = 0; i < n; i++) { draw(ids[j], ST[ids[j]].L * i / n, 'mp4'); g.drawImage(cv, i * z, j * z, z, z); } return o.toDataURL('image/jpeg', 0.92); }, [x.split(',').map(Number), +n]); fs.writeFileSync(a, Buffer.from(u.split(',')[1], 'base64')); }
  else for (let id = +a; id < L.length; id += +x) { const d = path.join(R, 'output/frames', String(id)); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); for (const [m, fps, e] of [['mp4', 30, 'jpg'], ['png', 16, 'png']]) for (let i = 0; i < L[id][1] * fps; i++) { const u = await pg.evaluate(q => draw(...q), [id, i / fps, m]); fs.writeFileSync(path.join(d, `${m}_${String(i).padStart(3, '0')}.${e}`), Buffer.from(u.split(',')[1], 'base64')); } }
  await b.close(); srv.close();
})();
