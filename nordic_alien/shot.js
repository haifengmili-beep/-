const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');const ROOT=__dirname;
const T={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
 p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('[page]',m.text()));
 await p.goto(`http://localhost:${srv.address().port}/web/index.html`);await p.waitForFunction('window.READY===true',null,{timeout:180000});
 const u=await p.evaluate('window.OUT');fs.writeFileSync(path.join(ROOT,'output','nordic_alien.png'),Buffer.from(u.split(',')[1],'base64'));await b.close();srv.close();console.log('ok');});
