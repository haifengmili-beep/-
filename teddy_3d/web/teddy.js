// 泰迪「豆豆」: 杏色卷毛方块小狗 (泰迪 = 贵宾犬剪成泰迪熊样子的造型).
// 圆脸 (腮帮子 + 头顶毛球), 一串串垂下来的卷毛耳朵, 粉色蝴蝶结, 毛球短尾巴, 四只“毛靴子”.
// 关键参数 fluff: 0 = 刚剪完 (很小一只) … 1 = 三个月 … 1.6 = 半年; ball 0..1 = 一年不剪, 变成一朵云.
import * as THREE from 'three';
import { rng, canvasTex, std, rbox, mesh } from './lib.js';

export const TEDDY = { fur: '#b5773f', furLt: '#c98d55', furDk: '#94592c', muzzle: '#ecc89c',   // 深一点的棕 (跟泰迪熊玩偶一个色)
  nose: '#3a2028', bow: '#ff8fab', bowDk: '#f0668f', mat: '#6e4022' };

// 卷毛贴图: 底色 + 一圈圈小卷 (无缝平铺)
function curlTex(base, lt, dk, seed) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 0; i++) {   // 不画小圈圈: 用户觉得乱、显脏, 毛团保持干净的纯色
      const x = r() * w, y = r() * h, s = 7 + r() * 8, a = r() * 6.28;
      g.strokeStyle = r() < 0.55 ? lt : dk; g.lineWidth = 3.2; g.lineCap = 'round';
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        g.beginPath(); g.arc(x + dx, y + dy, s, a, a + 4.6); g.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const furTex = curlTex(TEDDY.fur, 'rgba(240,200,150,0.6)', 'rgba(110,62,30,0.55)', 21);
const ltTex = curlTex(TEDDY.furLt, 'rgba(250,215,170,0.65)', 'rgba(130,78,40,0.5)', 22);
const matTex = canvasTex(128, 128, (g, w, h) => {   // 打结的毛: 深色 + 乱糟糟的线
  g.fillStyle = TEDDY.mat; g.fillRect(0, 0, w, h); const r = rng(4);
  g.strokeStyle = 'rgba(90,50,30,0.8)'; g.lineWidth = 3;
  for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(r() * w, r() * h); g.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); g.stroke(); }
});

function drawFace(g, s) {
  const w = 520, h = 450; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,110,140,0.65)';
  for (const x of [46, 406]) { g.beginPath(); g.roundRect(x, 268, 68, 30, 10); g.fill(); }
  for (const [ex, sx] of [[140, -1], [380, 1]]) {
    const ey = 168, lx = s.look * 14, ly = s.lookY * 10;
    g.strokeStyle = '#1b1218'; g.lineCap = 'round'; g.lineJoin = 'round';
    if (s.eyes === 'happy') { g.lineWidth = 20; g.beginPath(); g.moveTo(ex - 44, ey + 24); g.quadraticCurveTo(ex, ey - 34, ex + 44, ey + 24); g.stroke(); continue; }
    if (s.eyes === 'pain') { g.lineWidth = 18; g.beginPath(); g.moveTo(ex - sx * 40, ey - 30); g.lineTo(ex + sx * 34, ey); g.lineTo(ex - sx * 40, ey + 30); g.stroke(); continue; }
    if (s.eyes === 'sleep') { g.lineWidth = 14; g.beginPath(); g.arc(ex, ey - 10, 40, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); continue; }
    const k = s.eyes === 'big' ? 1.2 : 1, open = s.open, eh = 118 * open * k, ew = 104 * k;
    const top = ey - 59 * k + (1 - open) * 56;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - ew / 2, ey - 6, ew, 14); continue; }
    g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(ex - ew / 2, top, ew, eh, 30); g.fill();
    if (s.eyes === 'sad') { g.fillStyle = TEDDY.fur; g.beginPath(); g.moveTo(ex - ew / 2 - 4, top - 4); g.lineTo(ex + ew / 2 + 4, top - 4); g.lineTo(ex + ew / 2 + 4, top + (sx > 0 ? 40 : 12)); g.lineTo(ex - ew / 2 - 4, top + (sx > 0 ? 12 : 40)); g.fill(); }
    if (open > 0.6) {
      g.fillStyle = '#ffffff';
      g.fillRect(ex - 34 + lx, top + 16 + ly, 34 * k, 34 * k);
      g.fillRect(ex + 14 + lx, top + 70 * k + ly, 18, 18);
      if (s.eyes === 'big') g.fillRect(ex - 10 + lx, top + 84 + ly, 12, 12);
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex + 22 + lx, top + 12, 10, 10); g.globalAlpha = 1; }
    }
  }
}
function drawMouth(g, s) {
  const w = 240, h = 150; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#8a4a3c'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(120, 30); g.lineTo(120, 62); g.stroke();
  if (s.mouth === 'w') { g.beginPath(); g.moveTo(72, 66); g.quadraticCurveTo(96, 96, 120, 62); g.quadraticCurveTo(144, 96, 168, 66); g.stroke(); }
  else if (s.mouth === 'open') {
    g.fillStyle = '#7a2f3a'; g.beginPath(); g.moveTo(66, 62); g.quadraticCurveTo(120, 160, 174, 62); g.closePath(); g.fill();
    g.fillStyle = '#ff8fa6'; g.beginPath(); g.ellipse(120, 112, 30, 22, 0, 0, 7); g.fill();
  } else if (s.mouth === 'o') { g.fillStyle = '#7a2f3a'; g.beginPath(); g.ellipse(120, 92, 24, 26, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(86, 78); g.quadraticCurveTo(120, 66, 154, 78); g.stroke(); }
}

export function makeTeddy() {
  const root = new THREE.Group();
  const furM = std('#ffffff', { map: furTex }), ltM = std('#ffffff', { map: ltTex });
  const headM = std('#ffffff', { map: furTex, emissive: new THREE.Color(TEDDY.fur), emissiveIntensity: 0.08 });
  const muzM = std(TEDDY.muzzle), ink = std(TEDDY.nose, { roughness: 0.4 }), matM = std('#ffffff', { map: matTex });
  const bowM = std(TEDDY.bow), bowDk = std(TEDDY.bowDk);
  const r = rng(77);
  const blob = (s, m) => mesh(rbox(s, s * (0.85 + r() * 0.2), s, s * 0.42), m);
  const curls = [];   // 会随 fluff 鼓出来的卷毛团: {m, base, n, s, head}
  const addCurl = (parent, p, n, s, m) => {
    const c = blob(s, m); c.rotation.set(r() * 3, r() * 3, r() * 3); parent.add(c);
    curls.push({ m: c, base: new THREE.Vector3(...p), n: new THREE.Vector3(...n).normalize(), s, ph: r() * 7, body: parent === bodyPivot && p[2] > -0.4 });
  };

  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const core = new THREE.Group(); bodyPivot.add(core);   // 身体本体 (fluff 时一起变胖)
  const body = mesh(rbox(0.9, 0.78, 1.2, 0.26), furM); body.position.set(0, 0.8, -0.38); core.add(body);
  const chest = mesh(rbox(0.8, 0.66, 0.4, 0.2), ltM); chest.position.set(0, 0.8, 0.18); core.add(chest);
  // 身上的卷毛团: 背上 + 两侧 + 屁股
  for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) addCurl(bodyPivot, [j * 0.28, 1.18, 0.1 - i * 0.33], [j * 0.4, 1, 0], 0.3, (i + j) % 2 ? ltM : furM);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) addCurl(bodyPivot, [sx * 0.45, 0.62 + j * 0.3, 0.12 - i * 0.33], [sx, 0.15, 0], 0.28, (i + j) % 2 ? furM : ltM);
  for (let j = -1; j <= 1; j++) for (let k = 0; k < 2; k++) addCurl(bodyPivot, [j * 0.28, 0.66 + k * 0.32, -0.98], [j * 0.3, 0.1, -1], 0.28, furM);
  for (let j = -1; j <= 1; j++) addCurl(bodyPivot, [j * 0.26, 0.6, 0.38], [j * 0.3, -0.2, 1], 0.26, ltM);
  // 四条腿 + 毛靴子
  const legs = [], boots = [];
  for (const [x, z] of [[-0.26, 0.08], [0.26, 0.08], [-0.26, -0.82], [0.26, -0.82]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.56, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.22, 0.4, 0.24, 0.08), furM); l.position.y = -0.18; piv.add(l);
    const bt = mesh(rbox(0.34, 0.24, 0.38, 0.11), ltM); bt.position.set(0, -0.44, 0.02); piv.add(bt); boots.push(bt);
    legs.push(piv);
  }
  // 毛球短尾巴
  const tail = new THREE.Group(); tail.position.set(0, 1.1, -0.95); bodyPivot.add(tail);
  const stub = mesh(rbox(0.14, 0.3, 0.14, 0.06), furM); stub.position.y = 0.12; tail.add(stub);
  const pom = new THREE.Group(); pom.position.y = 0.34; tail.add(pom);
  for (let i = 0; i < 5; i++) { const b = blob(0.26, i % 2 ? ltM : furM); const a = i / 5 * 6.28; b.position.set(Math.cos(a) * 0.1, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.1); pom.add(b); }

  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.12, 0.2); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.0, 0.92, 0.84, 0.28), headM); head.position.set(0, 0.42, 0.06); headPivot.add(head);
  const faceTex = canvasTex(520, 450, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.485); headPivot.add(face);
  // 圆脸: 腮帮子 + 下巴 + 头顶毛球 (泰迪熊式修剪)
  for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) addCurl(headPivot, [sx * 0.55, 0.15 + j * 0.3, 0.2], [sx, 0, 0.2], 0.32, j % 2 ? ltM : headM);
  for (let j = -1; j <= 1; j++) addCurl(headPivot, [j * 0.3, -0.06, 0.28], [j * 0.2, -1, 0.3], 0.3, ltM);
  const topknot = new THREE.Group(); topknot.position.set(0, 0.92, 0.0); headPivot.add(topknot);
  for (let j = -1; j <= 1; j++) for (let k = 0; k < 2; k++) addCurl(topknot, [j * 0.3, 0.02 + (j === 0 ? 0.08 : 0), 0.18 - k * 0.38], [j * 0.4, 1, k ? -0.4 : 0.2], 0.36, (j + k) % 2 ? ltM : headM);
  for (let j = -1; j <= 1; j++) addCurl(headPivot, [j * 0.3, 0.5, -0.38], [j * 0.2, 0, -1], 0.3, headM);
  // 嘴套 + 鼻子 + 嘴
  const muzzleG = new THREE.Group(); muzzleG.position.set(0, 0.16, 0.5); headPivot.add(muzzleG);
  const muzzle = mesh(rbox(0.52, 0.34, 0.3, 0.14), muzM); muzzle.position.z = 0.08; muzzleG.add(muzzle);
  const nose = mesh(rbox(0.22, 0.15, 0.12, 0.06), ink); nose.position.set(0, 0.12, 0.25); muzzleG.add(nose);
  const noseHi = mesh(rbox(0.07, 0.03, 0.02, 0.01), std('#ffffff')); noseHi.position.set(-0.04, 0.17, 0.31); muzzleG.add(noseHi);
  const mouthTex = canvasTex(240, 150, () => {});
  const mouthP = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouthP.position.set(0, -0.04, 0.235); muzzleG.add(mouthP);
  const tongue = mesh(rbox(0.14, 0.05, 0.2, 0.02), std('#ff7d98')); tongue.position.set(0, -0.14, 0.28); muzzleG.add(tongue);
  // 垂下来的卷毛耳朵: 一串毛团, 会晃
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.72, -0.02); headPivot.add(ep);
    let p = ep; const segs = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Group(); s.position.y = i ? -0.24 : 0; p.add(s);
      const b = blob(0.32 - i * 0.02, i % 2 ? ltM : furM); b.position.y = -0.12; s.add(b);
      segs.push(s); p = s;
    }
    ears.push({ ep, segs, sx });
  }
  // 粉色蝴蝶结 (头顶毛球上)
  const bow = new THREE.Group(); bow.position.set(0.28, 0.32, 0.22); bow.rotation.z = -0.3; topknot.add(bow);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.13, 0.24, 4), bowM); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.11; bow.add(w); }
  bow.add(mesh(rbox(0.09, 0.09, 0.09, 0.03), bowDk));
  // 刘海 (挡眼睛): 从额头垂下来的一排毛团
  const bangs = new THREE.Group(); headPivot.add(bangs);
  const bangBits = [];
  for (let i = 0; i < 5; i++) { const b = blob(0.3, i % 2 ? ltM : headM); bangs.add(b); bangBits.push({ b, x: -0.36 + i * 0.18, ph: i * 1.3 }); }
  // 打结: 身上几块深色乱毛疙瘩
  const mats = [];
  for (const [x, y, z, s] of [[0.46, 0.9, -0.1, 0.3], [-0.48, 0.75, -0.55, 0.34], [0.2, 1.25, -0.6, 0.28], [-0.45, 1.0, 0.1, 0.26], [0.42, 0.6, -0.75, 0.3]]) {
    const m = mesh(rbox(s, s * 0.8, s, 0.08), matM); m.position.set(x, y, z); m.rotation.set(x * 3, y * 2, z); bodyPivot.add(m); mats.push(m);
  }
  // 一年不剪: 整只狗变成一朵云 (大毛球壳 + 表面一圈卷毛团)
  const ball = new THREE.Group(); ball.position.set(0, 1.05, -0.25); root.add(ball);
  const ballCore = mesh(new THREE.SphereGeometry(1.25, 32, 20), std('#ffffff', { map: furTex })); ball.add(ballCore);
  furTex.repeat.set(1, 1);
  const ballBits = [];
  for (let i = 0; i < 90; i++) {
    const y = 1 - 2 * (i + 0.5) / 90, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const b = blob(0.5 + r() * 0.2, i % 3 ? furM : ltM); b.position.copy(n).multiplyScalar(1.22); ball.add(b); ballBits.push({ b, n, ph: r() * 7 });
  }
  const ballNose = new THREE.Group(); ball.add(ballNose);    // 毛球里探出来的鼻子
  { const n = mesh(rbox(0.26, 0.18, 0.14, 0.07), ink); ballNose.add(n); const hi = mesh(rbox(0.08, 0.03, 0.02, 0.01), std('#ffffff')); hi.position.set(-0.05, 0.06, 0.07); ballNose.add(hi); }
  const ballTail = new THREE.Group(); ball.add(ballTail);
  for (let i = 0; i < 3; i++) { const b = blob(0.3, i % 2 ? ltM : furM); b.position.y = 0.1 + i * 0.05; b.position.x = (i - 1) * 0.1; ballTail.add(b); }
  // 藏在毛里的东西 (挂在身上, 剪毛时掉出来)
  const stash = new THREE.Group(); stash.scale.setScalar(1.5); bodyPivot.add(stash);
  const remote = new THREE.Group(); stash.add(remote);
  { const b = mesh(rbox(0.16, 0.06, 0.52, 0.03), std('#3b3446')); remote.add(b);
    for (let i = 0; i < 3; i++) for (const x of [-0.04, 0.04]) { const k = mesh(rbox(0.05, 0.03, 0.05, 0.01), std(i === 0 && x < 0 ? '#ff5d73' : '#d8d2e6')); k.position.set(x, 0.04, 0.15 - i * 0.1); remote.add(k); } }
  const sock = new THREE.Group(); stash.add(sock);
  { const t = canvasTex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#86bdf0'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 16, 64, 7); });
    const a = mesh(rbox(0.16, 0.4, 0.12, 0.05), std('#ffffff', { map: t })); a.position.y = 0.1; sock.add(a);
    const f = mesh(rbox(0.16, 0.14, 0.26, 0.06), std('#ffffff', { map: t })); f.position.set(0, -0.12, 0.08); sock.add(f); }
  const toyBall = mesh(new THREE.SphereGeometry(0.13, 16, 12), std('#7fd0a8', { roughness: 0.5 })); stash.add(toyBall);
  const stashItems = { remote, sock, toyBall };
  remote.position.set(0.32, 1.38, -0.5); remote.rotation.set(0.9, 0.3, 0.5);
  sock.position.set(-0.5, 1.2, -0.1); sock.rotation.set(0.2, 0, 1.1);
  toyBall.position.set(0.1, 1.4, 0.0);


  // 粉格格小裙子 (用户给的商品图: 细格纹 + 衍缝线 + 荷叶边裙摆 + 白色滚边, 立领, 短袖)
  const dressTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fcdfe7'; g.fillRect(0, 0, w, h);   // 很浅的浅粉 (对照商品图)
    g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < w; i += 16) { g.fillRect(i, 0, 5, h); g.fillRect(0, i, w, 5); }
    g.fillStyle = 'rgba(240,165,188,0.35)'; for (let i = 8; i < w; i += 16) { g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); }
    g.strokeStyle = 'rgba(236,160,182,0.5)'; g.lineWidth = 3;   // 衍缝线 (波浪)
    for (let y = 32; y < h; y += 64) { g.beginPath(); for (let x = 0; x <= w; x += 4) { const yy = y + 10 * Math.sin(x / w * Math.PI * 4); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
  });
  dressTex.wrapS = dressTex.wrapT = THREE.RepeatWrapping;
  const dressM = std('#ffffff', { map: dressTex, roughness: 0.9 }), pipeM = std('#ffffff');
  const dress = new THREE.Group(); bodyPivot.add(dress);
  const dTop = mesh(rbox(1.04, 0.88, 0.9, 0.26), dressM); dTop.position.set(0, 0.84, 0.0); dress.add(dTop);
  const collar = mesh(rbox(0.86, 0.2, 0.5, 0.08), dressM); collar.position.set(0, 1.2, 0.18); dress.add(collar);
  const collarPipe = mesh(rbox(0.88, 0.04, 0.52, 0.02), pipeM); collarPipe.position.set(0, 1.3, 0.18); dress.add(collarPipe);
  for (const sx of [-1, 1]) {   // 短袖
    const sl = mesh(rbox(0.32, 0.26, 0.36, 0.1), dressM); sl.position.set(sx * 0.3, 0.52, 0.14); dress.add(sl);
  }
  const ruffle = new THREE.Group(); ruffle.position.set(0, 0.86, -0.4); dress.add(ruffle);   // 荷叶边裙摆: 一圈褶子
  const pleats = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const pg = new THREE.Group(); pg.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.47, 0); pg.rotation.z = a - Math.PI / 2; ruffle.add(pg);
    const pl = mesh(rbox(0.28, 0.1, 0.36, 0.04), dressM); pl.position.set(0, -0.08, -0.1); pl.rotation.x = 0.75; pg.add(pl);
    const pp = mesh(rbox(0.3, 0.06, 0.07, 0.02), pipeM); pp.position.set(0, -0.21, -0.25); pg.add(pp);
    pleats.push(pg);
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  const V = new THREE.Vector3();
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root, dress, bodyPivot, headPivot, muzzleG, legs, ears, bow, tail, ball, ballNose, ballTail, stash, stashItems, st,
    // o: fluff(0..1.8), bangs(0..1), mats(0..1), ball(0..1), yaw/pitch/tilt, ears(0..1 往后贴), eyes(normal/happy/big/sad/pain/sleep),
    //    look, mouth(w/open/o/flat), tongue, wag(Hz), wagAmp, walk, walkHz, hop, dropY, shake(0..1), sniff, stash(0..1 露出来的东西)
    update(t, o = {}) {
      root.visible = true;
      const f = o.fluff ?? 0.35, B = o.ball || 0;
      const pant = o.tongue ? 1 : 0, br = Math.sin(t * (pant ? 9 : 2.3)) * (pant ? 0.02 : 0.014);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const sh = o.shake || 0;
      bodyPivot.rotation.set(0, 0, sh * 0.2 * Math.sin(t * 38));
      core.scale.set(1 + 0.12 * f, 1 + 0.08 * f, 1 + 0.06 * f);
      // 卷毛团: 往外鼓 + 变大 + 轻轻起伏 (毛长了更蓬)
      curls.forEach(c => {
        const k = f * 0.34 + sh * 0.1;
        c.m.position.copy(c.base).addScaledVector(c.n, k + 0.015 * Math.sin(t * 2.5 + c.ph));
        c.m.scale.setScalar((0.55 + 0.9 * f) * (1 + 0.04 * Math.sin(t * 3 + c.ph) + sh * 0.2));
      });
      boots.forEach(b => b.scale.set(1 + 0.6 * f, 1 + 0.5 * f, 1 + 0.6 * f));
      ears.forEach(e => e.segs.forEach(s => s.scale.setScalar(1 + 0.5 * f)));
      pom.scale.setScalar(1 + 0.8 * f);
      // 刘海: 从额头往下盖住眼睛
      const bg = o.bangs || 0; bangs.visible = bg > 0.01;
      bangBits.forEach(({ b, x, ph }) => { b.position.set(x, lerp(0.86, 0.46, bg) + 0.03 * Math.sin(t * 3 + ph), 0.56); b.scale.set(1 + 0.3 * bg, 1 + 1.1 * bg, 1); b.rotation.z = 0.15 * Math.sin(t * 2 + ph); });
      mats.forEach((m, i) => { const k = clamp01((o.mats || 0) * 5 - i * 0.8); m.visible = k > 0.01; m.scale.setScalar(k * (1 + 0.05 * Math.sin(t * 4 + i))); });
      // 一朵云
      ball.visible = B > 0.01;
      if (ball.visible) {
        ball.scale.setScalar(0.4 + 0.6 * B); ball.position.y = 1.05 + 0.25 * B;
        ballCore.scale.set(1 + 0.03 * Math.sin(t * 2.3), 1 - 0.03 * Math.sin(t * 2.3), 1 + 0.03 * Math.sin(t * 2.3));
        ballBits.forEach(({ b, n, ph }) => { b.position.copy(n).multiplyScalar(1.22 + 0.04 * Math.sin(t * 2.6 + ph)); });
        const pk = o.peek || 0;   // 鼻子探出来
        ballNose.position.set(0, -0.15, 1.2 + 0.25 * pk); ballNose.scale.setScalar(pk);
        ballTail.position.set(1.25 + 0.4 * (o.tailPeek || 0), 0.6, -0.55); ballTail.rotation.x = 0; ballTail.rotation.y = 0; ballTail.scale.setScalar(o.tailPeek || 0);
        ballTail.rotation.z = -0.9 + 0.6 * Math.sin(t * 2 * Math.PI * 3);
      }
      core.visible = B < 0.85; headPivot.visible = B < 0.85; curls.forEach(c => c.m.visible = B < 0.85);
      legs.forEach(l => l.visible = B < 0.85); tail.visible = B < 0.85;
      stash.visible = (o.stash || 0) > 0;
      const dr = o.dress || 0; dress.visible = dr > 0.01;
      if (dress.visible) {
        dress.scale.setScalar(dr);
        curls.forEach(c => { if (c.body) c.m.visible = false; });
        pleats.forEach((pg, i) => { pg.scale.set(1, 1, 1 + 0.08 * Math.sin(t * 6 + i) + (o.twirl || 0) * 0.3); });
        ruffle.rotation.z = (o.twirl || 0) * 0.3 * Math.sin(t * 8);
      }
      const sniff = o.sniff || 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sniff * (0.25 + 0.05 * Math.sin(t * 20)),
        (o.yaw || 0) + 0.12 * Math.sin(t * 1.1) + sh * 0.5 * Math.sin(t * 38 + 1), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      muzzleG.scale.set(1, 1 + sniff * 0.06 * Math.sin(t * 34), 1);
      // 耳朵: 垂着晃, 跑起来甩, 害怕时往后贴
      const lively = (o.walk ? 2.2 : 1) + (o.hop ? 1.5 : 0) + sh * 3;
      ears.forEach(({ ep, segs, sx }, i) => {
        ep.rotation.set(-0.15 - (o.ears || 0) * 0.8 + 0.08 * lively * Math.sin(t * 4 + i), 0, sx * (0.12 + 0.07 * lively * Math.sin(t * 3.2 + i * 1.7) + sh * 0.5 * Math.sin(t * 38)));
        segs.forEach((s, j) => { if (j) s.rotation.z = sx * 0.06 * lively * Math.sin(t * 4 - j); });
      });
      const wk = o.walk || 0, sp = o.walkHz || 10;
      legs.forEach((l, i) => { const ph = (i === 0 || i === 3) ? 0 : Math.PI; l.rotation.x = wk * 0.6 * Math.sin(t * sp + ph) + (o.sit && i > 1 ? 1.3 : 0); });
      const hz = o.wag ?? 2, amp = o.wagAmp ?? 0.4;
      tail.rotation.set(-0.35 + (o.tailDown ? 1.4 : 0), 0, amp * Math.sin(2 * Math.PI * hz * t));
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * (o.hopHz || 1.8))) * 0.35 + (o.dropY || 0) - (o.sit ? 0.18 : 0);
      if (o.sit) bodyPivot.rotation.x = -0.25;
      tongue.visible = !!o.tongue; tongue.rotation.x = 0.5 + 0.15 * Math.sin(t * 9);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? (o.tongue ? 'open' : 'w'), shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = o.open ?? 1;
      if (o.open === undefined && (st.eyes === 'normal' || st.eyes === 'sad') && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}
const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
