// 《墨尔本打工猫》角色: 芒果 (站立的 G 套浅粉方块猫: 樱桃红发箍 + 抹茶樱桃领巾 + 小鱼花纹) / Steve (戴眼镜的袋熊) / 黄雨衣小兔子 / 考拉客人 / 道具
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex, std, rbox, mesh, box } from './util.js';
import { makeSuit, sleeve, makeBeard, makeSantaHat, makeUmbrella, makeFluff } from './chars5.js';

// ------------------------------------------------------------------ 芒果配色
export const MANGO = { fur: '#fbd3e0', head: '#fde0e9', stripe: '#f094b4', tail: '#f9c3d5', white: '#fde0e9', ear: '#f294b5', earIn: '#ffe1ea', apron: '#2a2430',
  cherry: '#e8455f', matcha: '#a8d5a2' };

// 身体花纹: 小鱼 (G 套: 抹茶绿 / 白 / 樱桃红 / 奶咖) + 小气泡
const fishTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = MANGO.fur; g.fillRect(0, 0, w, h);
  const r = rng(5), cols = ['#7dbb7a', '#ffffff', '#e8455f', '#c9a079'];
  const fish = (x, y, sc, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(sc, sc); g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(11, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.fill();
    g.fillStyle = 'rgba(70,30,60,0.8)'; g.beginPath(); g.arc(-7, -2, 2.2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(-1, 0, 6, -1.2, 1.2); g.stroke();
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 40 + (gy % 2) * 50 + r() * 20, y = gy * 128 + 40 + r() * 40, sc = 1.6 + r() * 0.3, a = (r() - 0.5) * 1.6 + (r() < 0.5 ? Math.PI : 0);
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) fish(x + dx, y + dy, sc, a, cols[(gx + gy * 2) % 4]);
  }
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 4, 0, 7); g.stroke(); }
});
fishTex.wrapS = fishTex.wrapT = THREE.RepeatWrapping;
// 抹茶绿樱桃领巾贴图
const cherryTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = MANGO.matcha; g.fillRect(0, 0, w, h);
  const r = rng(24);
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 30 + (gy % 2) * 38 + r() * 10, y = gy * 85 + 30 + r() * 10, a = (r() - 0.5) * 0.7;
    if ((gx + gy) % 2) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); continue; }
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1.8, 1.8);
    g.strokeStyle = '#4f8a4a'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-3, -6, 2, -12); g.moveTo(6, 5); g.quadraticCurveTo(5, -4, 2, -12); g.stroke();
    g.fillStyle = '#5fae5a'; g.beginPath(); g.ellipse(7, -12, 6, 2.6, -0.4, 0, 7); g.fill();
    g.fillStyle = MANGO.cherry; for (const [cx, cy] of [[-5, 7], [6, 8]]) { g.beginPath(); g.arc(cx, cy, 5.5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.7)'; for (const [cx, cy] of [[-7, 5], [4, 6]]) { g.beginPath(); g.arc(cx, cy, 1.6, 0, 7); g.fill(); }
    g.restore();
  }
});
function makeCherry(sc = 1) {   // 发箍上的一对小樱桃
  const g = new THREE.Group(), red = std(MANGO.cherry, { emissive: new THREE.Color(MANGO.cherry), emissiveIntensity: 0.15, roughness: 0.4 }), green = std('#4f8a4a');
  for (const [x, rz] of [[-0.06, 0.35], [0.07, -0.3]]) {
    const c = mesh(new THREE.SphereGeometry(0.065, 14, 10), red); c.position.set(x, -0.05, 0.02); g.add(c);
    const st_ = box(0.02, 0.14, 0.02, green, 0.005); st_.position.set(x * 0.5, 0.03, 0.02); st_.rotation.z = rz; g.add(st_);
  }
  const leaf = box(0.1, 0.04, 0.02, std('#5fae5a'), 0.015); leaf.position.set(0.06, 0.1, 0.02); leaf.rotation.z = 0.4; g.add(leaf);
  g.scale.setScalar(sc); return g;
}

// 脸贴图 (520x440): 大黑方眼 + 白色方形高光, 粉色方腮红, 桃色嘴套 + 粉鼻子, 表情眉毛
function drawMangoFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(238,92,138,0.75)';                                                      // 腮红
  for (const x of [52, 398]) { g.beginPath(); g.roundRect(x, 292, 72, 32, 8); g.fill(); }
  // 眉毛 (只在有表情时出现)
  g.strokeStyle = '#5a2a40'; g.lineWidth = 12; g.lineCap = 'round';
  if (s.brow !== 'none') for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const b = s.brow;   // 'up' 吃惊 / 'worry' 担心 / 'flat' 累 / 'angry'
    let y1 = 62, y2 = 62;
    if (b === 'up') { y1 = y2 = 34; }
    else if (b === 'worry') { y1 = 50; y2 = 80; }   // 内侧高
    else if (b === 'flat') { y1 = y2 = 78; }
    else if (b === 'angry') { y1 = 82; y2 = 52; }
    g.beginPath(); g.moveTo(ex - sx * 50, y1); g.lineTo(ex + sx * 50, y2); g.stroke();
  }
  for (const ex of [150, 370]) {
    const ey = 188, lx = s.look * 14, ly = s.lookY * 10;
    const e = s.eyes;
    g.lineCap = 'round';
    if (e === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.beginPath(); g.moveTo(ex - 50, ey + 26); g.lineTo(ex, ey - 22); g.lineTo(ex + 50, ey + 26); g.stroke(); continue;
    }
    if (e === 'closed' || s.open < 0.15) { g.strokeStyle = '#1b1218'; g.lineWidth = 16; g.beginPath(); g.moveTo(ex - 52, ey + 10); g.quadraticCurveTo(ex, ey + 34, ex + 52, ey + 10); g.stroke(); continue; }
    if (e === 'spiral') {
      g.fillStyle = '#fff'; g.fillRect(ex - 64, ey - 64, 128, 128);
      g.strokeStyle = '#1b1218'; g.lineWidth = 9; g.beginPath();
      const rot = s.t * 9 * (ex < 260 ? 1 : -1);
      for (let a = 0; a < 18; a += 0.2) { const r = a * 3.2; const x = ex + r * Math.cos(a + rot), y = ey + r * Math.sin(a + rot); a ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); continue;
    }
    if (s.twitch && ex > 260) { g.save(); g.translate(5 * Math.sin(s.t * 60), 0); }
    const wide = e === 'wide';
    const half = e === 'half';
    const eh = 140 * s.open, top = ey - 70 + (1 - s.open) * 66;
    const K = wide ? 1.12 : 1;
    g.fillStyle = '#1b1218'; g.fillRect(ex - 62 * K, top - 6, 124 * K, eh + 12);   // 大黑方眼
    if (s.open > 0.6) {   // 白色方形高光 (一大一小, 跟着眼神动)
      const hs = wide ? 0.75 : 1;
      g.fillStyle = '#d9d9de'; g.fillRect(ex - 44 + lx, top + 12 + ly, 46 * hs, 46 * hs);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 44 + lx, top + 12 + ly, 40 * hs, 40 * hs);
      g.fillRect(ex + 14 + lx, top + 80 + ly, 24 * hs, 24 * hs); g.fillRect(ex - 18 + lx, top + 90 + ly, 14 * hs, 14 * hs);
      if (s.sparkle) { g.fillRect(ex + 28, top + 8, 12, 12); g.fillRect(ex - 50, top + 100, 10, 10); }
    }
    if (half) { g.fillStyle = MANGO.head; g.fillRect(ex - 68, top - 8, 136, eh * 0.48); g.fillStyle = '#1b1218'; g.fillRect(ex - 66, top - 8 + eh * 0.48, 132, 10); }
    if (s.teary) { g.fillStyle = 'rgba(150,215,255,0.95)'; g.beginPath(); g.ellipse(ex, ey + 66, 46, 15 + 4 * Math.sin(s.t * 5), 0, 0, 7); g.fill(); }
    if (s.twitch && ex > 260) g.restore();
  }
  // 鼻子 + 嘴
  g.fillStyle = '#f5b39c'; g.beginPath(); g.roundRect(198, 300, 124, 74, 10); g.fill();       // 桃色嘴套
  g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(226, 290, 68, 34, 8); g.fill();          // 粉鼻子
  g.strokeStyle = '#a3466c'; g.lineWidth = 7; g.lineCap = 'round'; g.fillStyle = '#a3466c';
  const m = s.mouth;
  if (m === 'w') { g.beginPath(); g.moveTo(222, 340); g.lineTo(241, 354); g.lineTo(260, 340); g.lineTo(279, 354); g.lineTo(298, 340); g.stroke(); }
  else if (m === 'o') { g.beginPath(); g.roundRect(240, 330, 40, 40, 14); g.fill(); }
  else if (m === 'yawn') { g.beginPath(); g.roundRect(222, 322, 76, 92, 30); g.fill(); g.fillStyle = '#ef8f9a'; g.beginPath(); g.roundRect(236, 376, 48, 30, 12); g.fill(); }
  else if (m === 'hiss') { g.beginPath(); g.roundRect(204, 318, 112, 78, 18); g.fill(); g.fillStyle = '#ef8f9a'; g.beginPath(); g.roundRect(228, 370, 64, 24, 12); g.fill();
    g.fillStyle = '#fff'; for (const x of [216, 280]) { g.beginPath(); g.moveTo(x, 318); g.lineTo(x + 24, 318); g.lineTo(x + 12, 348); g.fill(); } }
  else if (m === 'grin') { g.beginPath(); g.roundRect(206, 328, 108, 44, 14); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(214, 334, 92, 30, 8); g.fill(); g.strokeStyle = '#a3466c'; g.lineWidth = 4; for (let x = 237; x < 300; x += 23) { g.beginPath(); g.moveTo(x, 334); g.lineTo(x, 364); g.stroke(); } }
  else if (m === 'flat') { g.beginPath(); g.moveTo(232, 348); g.lineTo(288, 348); g.stroke(); }
  else if (m === 'wobble') { g.beginPath(); for (let i = 0; i <= 6; i++) { const x = 222 + i * 12.6, y = 348 + (i % 2 ? -7 : 7); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else if (m === 'smile') { g.beginPath(); g.arc(260, 330, 30, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  else if (m === 'tongue') { g.beginPath(); g.moveTo(232, 346); g.lineTo(288, 346); g.stroke(); g.fillStyle = '#ef7f8e'; g.beginPath(); g.roundRect(262, 346, 22, 24, 10); g.fill(); }
  if (s.sweat) { g.fillStyle = '#9fd4ff'; g.beginPath(); g.moveTo(470, 40); g.quadraticCurveTo(500, 90, 470, 104); g.quadraticCurveTo(440, 90, 470, 40); g.fill(); }
}

const tagTex = canvasTex(256, 96, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9b48f'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#2b2b33'; g.font = 'bold 58px "Comic Sans MS", "WenQuanYi Zen Hei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(w / 2, h / 2 + 4); g.rotate(-0.05); g.fillText('MANGO 芒果', 0, 0, w * 0.9); g.restore();
});

export function makeMango() {
  const root = new THREE.Group();
  const furM = std('#ffffff', { map: fishTex }), plainFur = std(MANGO.tail), whiteM = std(MANGO.white), earIn = std(MANGO.earIn), earM = std(MANGO.ear);
  const glove = std('#ffd23a', { roughness: 0.4 });
  const headM = std(MANGO.head, { emissive: new THREE.Color(MANGO.head), emissiveIntensity: 0.14 });
  const hips = new THREE.Group(); root.add(hips);
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.22, 0.56, 0); hips.add(piv);
    const l = mesh(rbox(0.28, 0.46, 0.3, 0.07), furM); l.position.y = -0.2; piv.add(l);
    const f = mesh(rbox(0.32, 0.14, 0.4, 0.06), whiteM); f.position.set(0, -0.48, 0.05); piv.add(f);
    legs.push(piv);
  }
  const torsoG = new THREE.Group(); torsoG.position.y = 0.56; hips.add(torsoG);   // 以胯部为轴, 可前倾
  const torso = mesh(rbox(0.86, 0.84, 0.64, 0.12), furM); torso.position.y = 0.4; torsoG.add(torso);
  // 抹茶绿樱桃领巾 + 樱桃红领圈
  const bandana = mesh(new THREE.ConeGeometry(0.4, 0.46, 3), std('#ffffff', { map: cherryTex, emissive: new THREE.Color(MANGO.matcha), emissiveIntensity: 0.15 }));
  bandana.scale.z = 0.22; bandana.rotation.set(Math.PI, 0, 0); bandana.position.set(0, 0.62, 0.4); torsoG.add(bandana);
  const collar = mesh(rbox(0.9, 0.08, 0.68, 0.03), std(MANGO.cherry)); collar.position.y = 0.84; torsoG.add(collar);
  // 围裙
  const apron = new THREE.Group(); torsoG.add(apron);
  const apM = std(MANGO.apron, { roughness: 0.7 });
  const bib = mesh(rbox(0.5, 0.34, 0.04, 0.02), apM); bib.position.set(0, 0.5, 0.345); apron.add(bib);
  const skirt = mesh(rbox(0.8, 0.52, 0.05, 0.02), apM); skirt.position.set(0, 0.06, 0.35); apron.add(skirt);
  const pocket = mesh(rbox(0.36, 0.14, 0.02, 0.01), std('#3c3442')); pocket.position.set(0, 0.06, 0.38); apron.add(pocket);
  for (const sx of [-1, 1]) { const s = mesh(rbox(0.05, 0.34, 0.05, 0.02), apM); s.position.set(sx * 0.2, 0.78, 0.25); s.rotation.x = -0.6; apron.add(s); }
  const belt = mesh(rbox(0.9, 0.06, 0.68, 0.02), apM); belt.position.y = 0.3; apron.add(belt);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.105), std('#ffffff', { map: tagTex, roughness: 0.6 })); tag.position.set(0.09, 0.53, 0.37); tag.rotation.z = -0.06; apron.add(tag);
  // 白 T 恤
  const tee = new THREE.Group(); torsoG.add(tee);
  const teeM = std('#fbfbff', { roughness: 0.9 });
  const pjT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9db8'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 30, h); }), pjM = std('#ffffff', { map: pjT });
  const teeBody = mesh(rbox(0.94, 0.66, 0.72, 0.1), teeM); teeBody.position.y = 0.5; tee.add(teeBody);
  // 手臂 (肩膀处可转)
  const arms = [], paws = [], sleeves = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 0.72, 0); torsoG.add(piv);
    const elbow = new THREE.Group(); piv.add(elbow);
    const a = mesh(rbox(0.21, 0.5, 0.23, 0.07), furM); a.position.y = -0.22; elbow.add(a);
    const p = mesh(rbox(0.25, 0.19, 0.27, 0.08), whiteM); p.position.y = -0.5; elbow.add(p);
    const sl = mesh(rbox(0.28, 0.22, 0.3, 0.07), teeM); sl.position.y = -0.04; elbow.add(sl);
    arms.push(piv); paws.push(p); sleeves.push(sl);
  }
  // 尾巴
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, 0.12, -0.3); torsoG.add(tailRoot);
  const tailSegs = []; { let par = tailRoot; for (let i = 0; i < 7; i++) { const s = new THREE.Group(); s.position.y = i ? 0.17 : 0; const m = mesh(rbox(0.15, 0.21, 0.15, 0.05), i >= 5 ? std(MANGO.stripe) : plainFur); m.position.y = 0.09; s.add(m); par.add(s); par = s; tailSegs.push(s); } }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.84, 0.02); torsoG.add(headPivot);
  const headG = new THREE.Group(); headPivot.add(headG);
  const head = mesh(rbox(1.22, 1.0, 0.96, 0.12), headM); head.position.y = 0.47; headG.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.965), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true }));
  face.position.set(0, 0.47, 0.485); headG.add(face);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.36, 0.94, 0.06); headG.add(ep);
    const e = mesh(new THREE.ConeGeometry(0.27, 0.52, 4, 1), earM); e.rotation.y = Math.PI / 4; e.position.y = 0.24; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.15, 0.34, 4, 1), earIn); ei.rotation.y = Math.PI / 4; ei.position.set(0, 0.18, 0.11); ep.add(ei);
    ears.push(ep);
  }
  // 樱桃红发箍 (横跨两耳之间, 两侧垂下) + 一对小樱桃
  const hbM = std(MANGO.cherry, { roughness: 0.5 });
  const hbTop = mesh(rbox(1.3, 0.12, 0.22, 0.05), hbM); hbTop.position.set(0, 1.0, 0.16); headG.add(hbTop);
  for (const sx of [-1, 1]) { const sd = mesh(rbox(0.12, 0.3, 0.22, 0.05), hbM); sd.position.set(sx * 0.62, 0.86, 0.16); headG.add(sd); }
  const cherry = makeCherry(1.7); cherry.position.set(-0.08, 1.12, 0.24); headG.add(cherry);
  // 嘴边的一丝鸡肉 (第四集伏笔)
  const shred = new THREE.Group(); shred.position.set(0.17, 0.24, 0.52); headG.add(shred); { const sm = std('#ffe2b8'); const a = box(0.05, 0.16, 0.035, sm, 0.015); a.position.set(0, -0.07, 0); a.rotation.z = 0.25; const b = box(0.04, 0.12, 0.03, sm, 0.012); b.position.set(0.035, -0.17, 0); b.rotation.z = -0.35; shred.add(a, b); }
  // 第二集道具: 巫师帽 / 一大串钥匙 / 奶泡胡子 / 糊脸吐司
  const hat = new THREE.Group(); hat.position.set(0, 1.0, 0.05); headG.add(hat);
  { const hm = std('#5b46b8'); const br_ = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 28), hm); hat.add(br_); const c1 = mesh(new THREE.CylinderGeometry(0.26, 0.46, 0.5, 20), hm); c1.position.y = 0.27; hat.add(c1);
    const c2 = mesh(new THREE.ConeGeometry(0.26, 0.6, 20), hm); c2.position.set(0.09, 0.76, 0); c2.rotation.z = -0.32; hat.add(c2); const bd = mesh(new THREE.CylinderGeometry(0.455, 0.475, 0.1, 20), std('#ffd23a')); bd.position.y = 0.08; hat.add(bd);
    const r = rng(9); for (let i = 0; i < 9; i++) { const a = r() * 6.28, s_ = box(0.07, 0.07, 0.02, '#ffe98f', 0.01); const y = 0.16 + r() * 0.3, rad = 0.46 - y * 0.36 + 0.03; s_.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad); s_.rotation.set(0, a, 0.78); hat.add(s_); } }
  const keys = new THREE.Group(); keys.position.set(0, 0.62, 0.56); torsoG.add(keys);
  { const gold = std('#f2c230', { metalness: 0.6, roughness: 0.3 }), silver = std('#cfd5de', { metalness: 0.7, roughness: 0.3 }); const rg = mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 24), silver); keys.add(rg);
    for (let i = 0; i < 6; i++) { const k = new THREE.Group(); k.rotation.z = (i - 2.5) * 0.36; const m_ = i % 2 ? gold : silver; const hd = mesh(new THREE.TorusGeometry(0.06, 0.022, 6, 14), m_); hd.position.y = -0.22; k.add(hd); const st1 = box(0.035, 0.26, 0.025, m_, 0.01); st1.position.y = -0.4; k.add(st1); const t1 = box(0.08, 0.035, 0.025, m_, 0.01); t1.position.set(0.04, -0.5, 0); k.add(t1); k.position.z = i * 0.012; keys.add(k); } }
  const foam = new THREE.Group(); headG.add(foam);
  { const fm = std('#ffffff', { roughness: 0.95 }); for (const [x, y, r_] of [[-0.3, 0.2, 0.12], [-0.14, 0.12, 0.15], [0.04, 0.09, 0.16], [0.2, 0.13, 0.14], [0.33, 0.22, 0.11], [-0.05, 0.98, 0.17], [0.14, 1.0, 0.13], [0.45, 0.72, 0.09]]) { const b = mesh(new THREE.SphereGeometry(r_, 14, 10), fm); b.position.set(x, y, 0.5); b.scale.z = 0.6; foam.add(b); } }
  const toast = new THREE.Group(); toast.position.set(0, 0.52, 0.56); headG.add(toast);
  { const c = box(0.8, 0.72, 0.1, '#c98246', 0.06), i_ = box(0.68, 0.6, 0.04, '#f8d596', 0.04), av = box(0.52, 0.42, 0.05, '#9ccb5a', 0.05); i_.position.z = 0.05; av.position.z = 0.08; toast.add(c, i_, av); toast.rotation.z = 0.12; }
  // 炸毛: 一圈小尖刺
  const spikes = new THREE.Group(); torsoG.add(spikes);
  { const r = rng(4); for (let i = 0; i < 46; i++) { const c = mesh(new THREE.ConeGeometry(0.07, 0.26, 4), plainFur); const a = r() * Math.PI * 2, y = r() * 1.9;
      const rad = y > 0.85 ? 0.62 : 0.48; c.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad * 0.8); c.lookAt(c.position.x * 3, y + (y > 0.85 ? 0.6 : 0), c.position.z * 3); c.rotateX(Math.PI / 2); spikes.add(c); } }
  // 帆布包 (挂在左肩)
  const tote = new THREE.Group(); tote.position.set(0.56, 0.68, 0.02); torsoG.add(tote);
  { const tm = std('#e6d6b6', { roughness: 0.95 }); const b = mesh(rbox(0.12, 0.52, 0.5, 0.04), tm); b.position.set(0.1, -0.42, 0); tote.add(b);
    const st_ = mesh(rbox(0.04, 0.5, 0.05, 0.015), tm); st_.position.set(0.02, -0.1, 0.12); tote.add(st_);
    const p = mesh(rbox(0.02, 0.18, 0.22, 0.01), std('#d2bf98')); p.position.set(0.17, -0.42, 0.04); tote.add(p); }
  // 第五集: 方块圣诞服 / 圣诞帽 / 胡子 / 炸毛球
  const suit = makeSuit(); suit.root.position.set(0, -0.44, 0); torsoG.add(suit.root); const sSl = arms.map(a => { const s = sleeve(0.4, 0.46, 0.42); a.children[0].add(s); return s; });
  const sHat = makeSantaHat(); sHat.root.position.set(0, 0.98, 0.03); headG.add(sHat.root); const beard = makeBeard(); beard.root.position.set(0, 0.02, 0.56); headG.add(beard.root);
  const fluff = makeFluff(MANGO.tail); fluff.position.set(0, -0.06, 0); torsoG.add(fluff);
  root.traverse(o => { if (o.isMesh && o !== face) o.castShadow = true; });

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, mouth: 'w', brow: 'none', sweat: false, sparkle: false, t: 0 };
  const api = {
    root, hips, suit, sHat, beard, torsoG, headPivot, headG, arms, paws, legs, ears, tote, tailSegs, faceTex, hat, toast,
    // o: walk, hop, yaw/tilt/pitch, eyes, mouth, brow, look, outfit ('apron'|'tee'), tote, puff, ears (飞机耳), gloves,
    //    arm: [{x,z,bend}, {x,z,bend}] (左/右, x<0 向前抬), lean (身体前倾), sit, tremble, sweat, sparkle
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.4) * 0.012;
      torsoG.scale.set(1 + br, 1 - br, 1 + br);
      const walk = o.walk || 0;
      const step = Math.sin(t * 10);
      hips.position.y = walk * Math.abs(step) * 0.06 + (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 1.7)) * 0.3 + (o.dropY || 0);
      legs.forEach((l, i) => { l.rotation.x = o.sit ? -1.45 : walk * 0.6 * Math.sin(t * 10 + i * Math.PI); });
      hips.position.y -= o.sit ? 0.32 : 0;
      torsoG.rotation.set((o.lean || 0) + walk * 0.04, 0, 0.03 * walk * step);
      if (o.tremble) torsoG.position.x = o.tremble * 0.015 * Math.sin(t * 61);
      else torsoG.position.x = 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + 0.1 * Math.sin(t * 1.1), (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      const puff = o.puff || 0;
      const sq = o.squash || 0; headG.scale.set((1 + 0.12 * puff) * (1 + 0.25 * sq), (1 + 0.12 * puff) * (1 - 0.4 * sq), 1 + 0.12 * puff); spikes.visible = puff > 0.05; spikes.scale.setScalar(0.7 + 0.4 * puff);
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2)) ** 16, flat = o.ears || 0;
        const swivel = o.swivel ? Math.sin(t * 7 + i * 2) * 0.9 : 0;
        ep.rotation.set(-0.12 * Math.sin(t * 1.3 + i) - 0.5 * flat - 0.3 * flick, sx * (0.16 * Math.sin(t * 0.9 + i * 1.7) + 0.5 * flick) + swivel, -sx * (0.1 + 0.95 * flat + 0.2 * flick));
      });
      const A = o.arm || [];
      arms.forEach((a, i) => {
        const sx = i ? 1 : -1, d = A[i] || {};
        a.rotation.set((d.x ?? walk * -0.5 * Math.sin(t * 10 + i * Math.PI)) + 0.03 * Math.sin(t * 2.4), d.y || 0, sx * (d.z ?? 0.12));
        a.children[0].rotation.x = d.bend || 0; a.scale.y = 1 + (o.armStretch || 0); a.children[0].children[1].scale.y = 1 / a.scale.y;
        torso.scale.y = 1 + (o.bodyStretch || 0);
      });
      const santa = o.outfit === 'santa', fl_ = o.fluff || 0; suit.root.visible = santa; suit.set(0, 0); suit.frag.visible = !!o.frag; sSl.forEach(s => s.visible = santa); arms.forEach((a, i) => a.position.set((i ? 1 : -1) * (santa ? 0.98 : lerp(0.52, 1.12, fl_)), santa ? 0.66 : lerp(0.72, 0.42, fl_), santa ? 0.1 : 0.12 * fl_));
      sHat.root.visible = !!o.santaHat; sHat.root.rotation.z = -0.07; if (o.santaHat) sHat.set(t, o.wind || 0); hbTop.visible = cherry.visible = !o.santaHat; beard.root.visible = o.beard != null; if (o.beard != null) beard.set(o.beard, t); beard.root.rotation.z = o.beardTilt || 0;
      fluff.visible = fl_ > 0.02; fluff.scale.setScalar(Math.max(0.02, fl_)); if (fl_) { apron.position.z = 0.98 * fl_; apron.scale.setScalar(1 - 0.12 * fl_); } else { apron.position.z = 0; apron.scale.setScalar(1); } belt.visible = fl_ < 0.1; keys.visible = false;
      const outfit = o.outfit || 'apron';
      apron.visible = outfit === 'apron'; tee.visible = outfit === 'tee' || outfit === 'pj'; sleeves.forEach(s => { s.visible = tee.visible; s.material = outfit === 'pj' ? pjM : teeM; }); teeBody.material = outfit === 'pj' ? pjM : teeM; shred.visible = !!o.shred; shred.rotation.z = 0.25 * Math.sin(t * 3.3);
      tote.visible = !!o.tote;
      if (o.toteHug) { tote.position.set(0.0, 0.35, 0.45); tote.rotation.set(0, Math.PI / 2, 0); } else { tote.position.set(0.56, 0.68, 0.02); tote.rotation.set(0, 0, 0); }
      const flap = o.flap || 0; tee.scale.set(1 + 0.06 * flap * Math.sin(t * 21), 1, 1 + 0.14 * flap * Math.abs(Math.sin(t * 17)));
      paws.forEach(p => { p.material = o.gloves ? glove : whiteM; p.scale.setScalar(o.gloves ? 1.6 : (o.wrinkly ? 1.05 : 1)); });
      cherry.rotation.z = 0.25 * Math.sin(t * 4.2) * (1 - (o.droop || 0)) + 1.5 * (o.droop || 0); hat.visible = !!o.hat; keys.visible = !!o.keys; keys.rotation.z = 0.12 * Math.sin(t * 5); foam.visible = !!o.foam; toast.visible = !!o.toast; bandana.rotation.z = 0.06 * Math.sin(t * 4);
      tailSegs.forEach((s, j) => { s.rotation.x = j ? -0.18 : -0.55 + (o.tailUp ? 0.5 : 0); s.rotation.z = (o.tailAmp ?? 0.14) * Math.sin(t * (o.tailHz || 2) * 3.1 - j * 0.6); });
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', brow: o.brow || 'none', sweat: !!o.sweat, sparkle: !!o.sparkle, twitch: !!o.twitch, teary: !!o.teary, t });
      st.open = o.open ?? 1;
      if ((st.eyes === 'normal' || st.eyes === 'half') && o.open == null && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawMangoFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  return api;
}

// ------------------------------------------------------------------ Steve: 灰棕色袋熊老板 (圆眼镜 + 大胡子 + 皮围裙)
function drawSteveFace(g, s) {
  const w = 400, h = 340; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,140,140,0.4)'; for (const x of [70, 330]) { g.beginPath(); g.ellipse(x, 210, 30, 16, 0, 0, 7); g.fill(); }
  for (const ex of [130, 270]) {
    if (s.blink) { g.strokeStyle = '#2a1e18'; g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 18, 130); g.lineTo(ex + 18, 130); g.stroke(); continue; }
    g.fillStyle = '#2a1e18'; g.beginPath(); g.roundRect(ex - 17, 112, 34, 38, 12); g.fill();
    g.fillStyle = '#fff'; g.fillRect(ex - 9, 118, 11, 11);
  }
  g.strokeStyle = '#4a3a30'; g.lineWidth = 10; g.lineCap = 'round';
  for (const ex of [130, 270]) { g.beginPath(); g.moveTo(ex - 26, s.brow ? 84 : 92); g.lineTo(ex + 26, 92); g.stroke(); }
  g.fillStyle = '#3a2c26'; g.beginPath(); g.roundRect(150, 168, 100, 62, 26); g.fill();     // 大鼻子
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(176, 184, 14, 8, -0.3, 0, 7); g.fill();
  g.fillStyle = '#c9c2bb';                                                               // 大胡子
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(200, 232); g.quadraticCurveTo(200 + sx * 70, 220, 200 + sx * 118, 262); g.quadraticCurveTo(200 + sx * 60, 262, 200, 258); g.fill(); }
  g.fillStyle = '#6d4038';
  if (s.talk) { g.beginPath(); g.roundRect(182, 268, 36, 16 + 18 * s.talk, 10); g.fill(); }
  else { g.strokeStyle = '#6d4038'; g.lineWidth = 7; g.beginPath(); g.arc(200, 262, 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
export function makeSteve() {
  const root = new THREE.Group();
  const fur = std('#8b7766'), furDk = std('#6f5d50'), shirt = std('#9fc0de'), leather = std('#8a5634', { roughness: 0.55 }), dark = std('#3a2c26');
  for (const sx of [-1, 1]) { const l = box(0.36, 0.4, 0.42, furDk, 0.1); l.position.set(sx * 0.34, 0.2, 0); root.add(l); }
  const bodyG = new THREE.Group(); bodyG.position.y = 0.36; root.add(bodyG);
  const body = box(1.36, 1.2, 1.0, shirt, 0.24); body.position.y = 0.6; bodyG.add(body);
  const belly = box(1.0, 1.0, 0.06, leather, 0.04); belly.position.set(0, 0.5, 0.51); bodyG.add(belly);
  for (const sx of [-1, 1]) { const s_ = box(0.07, 0.5, 0.07, leather, 0.02); s_.position.set(sx * 0.3, 1.1, 0.42); s_.rotation.x = -0.4; bodyG.add(s_); }
  const pkt = box(0.42, 0.2, 0.03, std('#74462a'), 0.02); pkt.position.set(0, 0.35, 0.55); bodyG.add(pkt);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.74, 0.95, 0); bodyG.add(piv);
    const up = box(0.36, 0.28, 0.38, shirt, 0.1); up.position.y = -0.06; piv.add(up);
    const roll = box(0.38, 0.08, 0.4, std('#e6eef8'), 0.03); roll.position.y = -0.22; piv.add(roll);
    const fa = box(0.28, 0.42, 0.3, fur, 0.1); fa.position.y = -0.45; piv.add(fa);
    const hnd = box(0.3, 0.18, 0.32, furDk, 0.08); hnd.position.y = -0.72; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.set(0, 1.22, 0.05); bodyG.add(headG);
  const head = box(1.12, 0.86, 0.9, fur, 0.2); head.position.y = 0.42; headG.add(head);
  const faceTex = canvasTex(400, 340, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.85), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true }));
  face.position.set(0, 0.4, 0.455); headG.add(face);
  for (const sx of [-1, 1]) { const e = box(0.26, 0.22, 0.14, furDk, 0.08); e.position.set(sx * 0.42, 0.9, -0.05); headG.add(e); }
  // 小圆眼镜
  const glassM = std('#c8a24a', { metalness: 0.6, roughness: 0.3 });
  const lensM = new THREE.MeshStandardMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.25, roughness: 0.05, emissive: '#ffffff', emissiveIntensity: 0 });
  const glasses = new THREE.Group(); glasses.position.set(0, 0.53, 0.49); headG.add(glasses);
  for (const sx of [-1, 1]) {
    const r = mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 24), glassM); r.position.x = sx * 0.14; glasses.add(r);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), lensM); l.position.set(sx * 0.14, 0, 0.005); glasses.add(l);
  }
  const bridge = box(0.08, 0.02, 0.02, glassM, 0.005); glasses.add(bridge);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const suit = makeSuit(); suit.root.position.y = -0.2; bodyG.add(suit.root); const sSl = arms.map(a => { const s = sleeve(0.46, 0.5, 0.48); a.add(s); return s; }); const beard = makeBeard(); beard.root.position.set(0, 0.02, 0.56); beard.root.scale.setScalar(0.92); headG.add(beard.root);
  const st = { blink: false, talk: 0, brow: false };
  return {
    root, arms, headG, bodyG,
    // o: wave, toss (0..1 扔东西), give (伸手递), thumb, nod, talk, walk, yaw, carry
    update(t, o = {}) {
      root.visible = true;
      const br = 0.015 * Math.sin(t * 2.1); bodyG.scale.set(1 + br, 1 - br, 1 + br);
      bodyG.position.y = 0.36 + (o.walk ? Math.abs(Math.sin(t * 8)) * 0.05 : 0);
      bodyG.rotation.z = o.walk ? 0.05 * Math.sin(t * 8) : 0;
      headG.rotation.set((o.nod ? 0.18 * Math.max(0, Math.sin(t * 7)) : 0) + 0.03 * Math.sin(t * 1.4), o.yaw ?? 0.1 * Math.sin(t * 0.7), 0.04 * Math.sin(t * 1.2));
      const R = arms[1], Lf = arms[0]; suit.root.visible = beard.root.visible = !!o.santa; suit.set(0, 0); beard.set(0.75, t); sSl.forEach(s => s.visible = !!o.santa); arms.forEach((a, i) => a.position.x = (i ? 1 : -1) * (o.santa ? 0.98 : 0.74)); if (o.pitch) headG.rotation.x += o.pitch;
      Lf.rotation.set(o.carry ? -1.2 : 0.03 * Math.sin(t * 2), 0, -0.15);
      if (o.wave) R.rotation.set(0, 0, 2.5 + 0.3 * Math.sin(t * 8));
      else if (o.toss != null) R.rotation.set(lerp(0.6, -2.0, o.toss), 0, 0.3);
      else if (o.give) R.rotation.set(-1.3 * o.give, 0, 0.2);
      else if (o.thumb) R.rotation.set(-0.6, 0, 1.7 + 0.1 * Math.sin(t * 5));
      else R.rotation.set(o.carry ? -1.2 : 0.03 * Math.sin(t * 2 + 1), 0, 0.15);
      if (o.arm) arms.forEach((a, i) => { const d = o.arm[i]; if (d) a.rotation.set(d.x || 0, 0, (i ? 1 : -1) * (d.z ?? 0.15)); });
      lensM.emissiveIntensity = Math.max(0, Math.sin(t * 1.3)) ** 30 * 1.5;
      st.blink = (t % 3.3) < 0.12; st.talk = o.talk ? 0.5 + 0.5 * Math.sin(t * 16) : 0; st.brow = !!o.brow;
      drawSteveFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 黄雨衣小兔子
function drawBunnyFace(g, s) {
  const w = 300, h = 260; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,140,170,0.6)'; for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 168, 26, 14, 0, 0, 7); g.fill(); }
  for (const ex of [100, 200]) {
    if (s.blink) { g.strokeStyle = '#2a1a22'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(ex, 110, 20, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); continue; }
    const k = s.wow ? 1.2 : 1;
    g.fillStyle = '#2a1a22'; g.beginPath(); g.ellipse(ex, 116, 22 * k, 28 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex - 7, 104, 8, 10, 0, 0, 7); g.fill(); g.beginPath(); g.arc(ex + 8, 130, 4, 0, 7); g.fill();
    if (s.wow) { g.beginPath(); g.moveTo(ex + 12, 92); g.lineTo(ex + 16, 100); g.lineTo(ex + 24, 104); g.lineTo(ex + 16, 108); g.lineTo(ex + 12, 116); g.lineTo(ex + 8, 108); g.lineTo(ex, 104); g.lineTo(ex + 8, 100); g.fill(); }
  }
  g.fillStyle = '#ff8fab'; g.beginPath(); g.moveTo(138, 160); g.lineTo(162, 160); g.lineTo(150, 174); g.fill();
  g.strokeStyle = '#c05a78'; g.lineWidth = 6; g.lineCap = 'round';
  if (s.wow) { g.fillStyle = '#c05a78'; g.beginPath(); g.ellipse(150, 196, 12, 14, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(150, 174); g.quadraticCurveTo(136, 192, 126, 182); g.moveTo(150, 174); g.quadraticCurveTo(164, 192, 174, 182); g.stroke(); }
}
export function makeBunny() {
  const root = new THREE.Group();
  const white = std('#fbf7f7'), coat = std('#ffd02e', { roughness: 0.35 }), coatDk = std('#f2b41c', { roughness: 0.35 }), pink = std('#ffb3c6');
  for (const sx of [-1, 1]) { const l = box(0.2, 0.34, 0.24, std('#ffd02e', { roughness: 0.35 }), 0.06); l.position.set(sx * 0.15, 0.17, 0); root.add(l); }
  const coatB = mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.8, 8), coat); coatB.rotation.y = Math.PI / 8; coatB.position.y = 0.72; root.add(coatB);
  for (let i = 0; i < 3; i++) { const b = box(0.06, 0.06, 0.04, std('#ffffff'), 0.02); b.position.set(0, 0.95 - i * 0.18, 0.4 - i * 0.03); root.add(b); }
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.38, 1.0, 0); root.add(piv);
    const a = box(0.18, 0.46, 0.2, coatDk, 0.07); a.position.y = -0.2; piv.add(a);
    const p = box(0.16, 0.14, 0.18, white, 0.06); p.position.y = -0.48; piv.add(p);
    arms.push(piv);
  }
  const phone = new THREE.Group(); phone.position.set(0.0, 1.0, 0.6); root.add(phone);
  { const b = box(0.24, 0.4, 0.04, std('#40384a'), 0.03); phone.add(b); const cam = box(0.05, 0.05, 0.02, std('#111'), 0.01); cam.position.set(-0.06, 0.13, -0.03); phone.add(cam); }
  const headG = new THREE.Group(); headG.position.set(0, 1.12, 0); root.add(headG);
  const head = box(0.78, 0.66, 0.66, white, 0.18); head.position.y = 0.33; headG.add(head);
  const faceTex = canvasTex(300, 260, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.62), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true }));
  face.position.set(0, 0.32, 0.335); headG.add(face);
  const hood = box(0.9, 0.42, 0.74, coat, 0.16); hood.position.set(0, 0.62, -0.06); headG.add(hood);
  const hoodBack = box(0.9, 0.7, 0.2, coat, 0.1); hoodBack.position.set(0, 0.32, -0.36); headG.add(hoodBack);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.18, 0.8, 0); headG.add(ep);
    const e = box(0.16, 0.7, 0.1, white, 0.06); e.position.y = 0.35; ep.add(e);
    const ei = box(0.08, 0.52, 0.02, pink, 0.02); ei.position.set(0, 0.36, 0.055); ep.add(ei);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const umb = makeUmbrella(); umb.root.position.set(0.42, 1.02, 0.4); root.add(umb.root);
  const st = { blink: false, wow: false };
  return {
    root, phone, headG, umb,
    update(t, o = {}) {
      root.visible = true; umb.root.visible = o.umb != null; umb.set(o.umb ?? 1); const U = o.umbAt || [0.42, 1.02, 0.4, 0]; umb.root.position.set(U[0], U[1], U[2]); umb.root.rotation.z = U[3] + 0.02 * Math.sin(t * 2);
      root.scale.y = 1 + 0.01 * Math.sin(t * 2.6);
      const ph = o.phoneUp || 0;
      arms.forEach((a, i) => a.rotation.set(lerp(-0.9, -1.75, ph), 0, (i ? 1 : -1) * lerp(-0.35, -0.25, ph)));
      if (o.wave) arms[1].rotation.set(0, 0, 2.5 + 0.35 * Math.sin(t * 9)); if (o.umb != null) { arms[0].rotation.set(0.5 * (o.walk || 0) * Math.sin(t * 7), 0, -0.12); arms[1].rotation.set(o.umbArm ? o.umbArm[0] : -1.0, 0, o.umbArm ? o.umbArm[1] : 0.05); } if (o.walk) root.position.y = 0.05 * o.walk * Math.abs(Math.sin(t * 7));
      phone.visible = o.phone !== false;
      phone.position.set(0, lerp(0.72, 1.28, ph), lerp(0.48, 0.62, ph)); phone.rotation.x = lerp(-1.0, 0, ph);
      ears.forEach((e, i) => { e.rotation.set(-0.1 + 0.08 * Math.sin(t * 2 + i), 0, (i ? -1 : 1) * (0.15 + 0.1 * Math.sin(t * 1.5 + i)) + (o.wow ? (i ? -0.2 : 0.2) : 0)); });
      headG.rotation.set(o.pitch || 0, o.yaw ?? 0.12 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.3));
      st.blink = (t % 2.8) < 0.12 && !o.wow; st.wow = !!o.wow;
      drawBunnyFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 考拉 (点单客人 / 巷子里的路人)
function drawKoalaFace(g, s) {
  const w = 300, h = 260; g.clearRect(0, 0, w, h);
  for (const ex of [90, 210]) { if (s.blink) { g.fillStyle = '#222'; g.fillRect(ex - 14, 104, 28, 6); } else { g.fillStyle = '#222'; const q = s.wow ? 1.35 : 1.15; g.beginPath(); g.roundRect(ex - 12 * q, 106 - 15 * q, 24 * q, 30 * q, 10); g.fill(); g.fillStyle = '#fff'; g.fillRect(ex - 8 * q, 106 - 10 * q, 9 * q, 9 * q); } }
  g.fillStyle = '#2c2a2e'; g.beginPath(); g.roundRect(118, 112, 64, 76, 26); g.fill();
  g.fillStyle = '#7a4048';
  if (s.talk) { g.beginPath(); g.roundRect(134, 200, 32, 10 + 18 * s.talk, 10); g.fill(); }
  else { g.strokeStyle = '#7a4048'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(150, 196, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
export function makeKoala(shirtCol = '#7cc39a') {
  const root = new THREE.Group();
  const fur = std('#a9a6b2'), furL = std('#e9e6ee'), shirt = std(shirtCol);
  for (const sx of [-1, 1]) { const l = box(0.26, 0.4, 0.3, fur, 0.08); l.position.set(sx * 0.2, 0.2, 0); root.add(l); }
  const bodyG = new THREE.Group(); root.add(bodyG);
  const body = box(0.9, 0.86, 0.7, shirt, 0.16); body.position.y = 0.82; bodyG.add(body);
  const arms = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.5, 1.1, 0); bodyG.add(piv); const a = box(0.22, 0.52, 0.24, fur, 0.08); a.position.y = -0.24; piv.add(a); arms.push(piv); }
  const headG = new THREE.Group(); headG.position.y = 1.25; bodyG.add(headG);
  const head = box(0.92, 0.78, 0.74, fur, 0.2); head.position.y = 0.38; headG.add(head);
  const faceTex = canvasTex(300, 260, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.72), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true }));
  face.position.set(0, 0.36, 0.375); headG.add(face);
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.28, 16, 12), fur); e.scale.set(1, 1, 0.5); e.position.set(sx * 0.52, 0.66, 0); headG.add(e);
    const ei = mesh(new THREE.SphereGeometry(0.18, 12, 10), furL); ei.scale.set(1, 1, 0.4); ei.position.set(sx * 0.52, 0.64, 0.08); headG.add(ei);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, talk: 0 };
  return {
    root, headG, bodyG,
    update(t, o = {}) {
      root.visible = true;
      bodyG.scale.y = 1 + 0.012 * Math.sin(t * 2.2 + 1);
      headG.rotation.set(o.pitch || 0, o.yaw ?? 0.15 * Math.sin(t * 0.6), (o.tilt || 0) + (o.talk ? 0.08 * Math.sin(t * 6) : 0.04 * Math.sin(t)));
      arms.forEach((a, i) => a.rotation.set(o.talk ? -0.5 + 0.3 * Math.sin(t * 7 + i * 2) : (o.cup && i ? -1.2 : 0.03 * Math.sin(t * 2)), 0, (i ? 1 : -1) * 0.12)); if (o.arm) arms.forEach((a, i) => { const d = o.arm[i]; if (d) a.rotation.set(d.x || 0, 0, (i ? 1 : -1) * (d.z ?? 0.12)); });
      st.blink = ((t % 3.0) < 0.12 && !o.wow) || !!o.shut; st.wow = !!o.wow; st.talk = o.talk ? 0.5 + 0.5 * Math.sin(t * 18) : 0;
      drawKoalaFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 道具
// 咖啡杯 + 拉花贴图 (art: 'heart'/'cat' 的混合 k: 0=爱心, 1=猫脸)
function drawLatte(g, k, wob) {
  const w = 256; g.fillStyle = '#9a5b32'; g.fillRect(0, 0, w, w);
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#b87842'); gr.addColorStop(1, '#7a4422'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
  g.fillStyle = '#fff4e2';
  g.save(); g.translate(128, 128); g.rotate(wob * 0.15);
  if (k < 0) {     // 老板的天鹅: 一气呵成
    g.beginPath(); g.moveTo(-70, 40); g.bezierCurveTo(-40, -20, 30, -10, 60, 30); g.bezierCurveTo(20, 60, -40, 60, -70, 40); g.fill();   // 身体
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-30 + i * 22, 10 - i * 4, 20 - i * 3, 8, -0.5, 0, 7); g.fill(); }        // 翅膀纹
    g.lineWidth = 16; g.strokeStyle = '#fff4e2'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(40, 20); g.bezierCurveTo(70, -20, 20, -60, 30, -80); g.stroke();                                    // 脖子
    g.beginPath(); g.ellipse(36, -84, 16, 12, 0.3, 0, 7); g.fill();
  } else if (k < 0.5) {   // 爱心 (还没成形)
    const s = 1 - k * 1.2;
    g.beginPath(); g.moveTo(0, 52 * s); g.bezierCurveTo(-90 * s, -10 * s, -40 * s, -76 * s, 0, -30 * s); g.bezierCurveTo(40 * s, -76 * s, 90 * s, -10 * s, 0, 52 * s); g.fill();
  } else {         // 歪歪扭扭的猫脸
    g.rotate(-0.12);
    g.beginPath(); g.ellipse(4, 10, 74, 62, 0.1, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-62, -20); g.lineTo(-52, -88); g.lineTo(-18, -44); g.fill();
    g.beginPath(); g.moveTo(30, -48); g.lineTo(70, -80); g.lineTo(72, -16); g.fill();
    g.fillStyle = '#8a4e2a';
    g.beginPath(); g.ellipse(-26, 0, 11, 15, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(30, 8, 15, 10, -0.2, 0, 7); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#8a4e2a'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-14, 34); g.quadraticCurveTo(-2, 44, 6, 32); g.quadraticCurveTo(14, 46, 26, 36); g.stroke();
    g.beginPath(); g.moveTo(-60, 22); g.lineTo(-96, 16); g.moveTo(60, 30); g.lineTo(98, 34); g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(255,240,220,0.5)'; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(128, 128, 96 + i * 8 + wob * 3, 0.3 + i, 1.6 + i); g.stroke(); }
}
export function makeCup() {
  const root = new THREE.Group();
  const cer = std('#ffffff', { roughness: 0.25 });
  const c = mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.34, 32, 1, true), cer); c.position.y = 0.17; root.add(c);
  const bot = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), cer); bot.position.y = 0.015; root.add(bot);
  const rim = mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 40), cer); rim.rotation.x = Math.PI / 2; rim.position.y = 0.34; root.add(rim);
  const handle = mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 20, Math.PI * 1.3), cer); handle.position.set(0.3, 0.19, 0); handle.rotation.z = -Math.PI * 0.65; root.add(handle);
  const saucer = mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.04, 40), cer); saucer.position.y = -0.01; root.add(saucer);
  const tex = canvasTex(256, 256, () => {});
  const foam = new THREE.Mesh(new THREE.CircleGeometry(0.29, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  foam.rotation.x = -Math.PI / 2; foam.position.y = 0.32; root.add(foam);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, foam, update(k, wob = 0) { root.visible = true; drawLatte(tex.userData.g, k, wob); tex.needsUpdate = true; } };
}
export function makeJug() {
  const root = new THREE.Group(); const steel = std('#d9dde6', { metalness: 0.85, roughness: 0.22 });
  const b = mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.38, 24, 1), steel); b.position.y = 0.19; root.add(b);
  const sp = mesh(new THREE.ConeGeometry(0.06, 0.16, 12), steel); sp.rotation.z = -Math.PI / 2.4; sp.position.set(0.17, 0.36, 0); root.add(sp);
  const h = mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 16, Math.PI), steel); h.position.set(-0.19, 0.2, 0); h.rotation.z = Math.PI / 2; root.add(h);
  return root;
}
export function makePaperBag() {
  const root = new THREE.Group();
  const b = box(0.34, 0.42, 0.22, std('#d8b27c', { roughness: 0.95 }), 0.02); b.position.y = 0.21; root.add(b);
  const fold = box(0.34, 0.06, 0.23, std('#c79e66'), 0.02); fold.position.y = 0.42; root.add(fold);
  const croM = std('#e8a04a', { roughness: 0.55 });   // 方块可颂: 弯成月牙的一串圆角块
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, s = i === 2 ? 1 : i % 4 ? 0.8 : 0.6; const c = mesh(rbox(0.12 * s, 0.11 * s, 0.11 * s, 0.04 * s), croM); c.position.set(Math.sin(a) * 0.15, 0.5 + Math.cos(a) * 0.06, 0.02); c.rotation.z = -a; root.add(c); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return root;
}
// 视频电话里的芒果妈妈 (画在手机屏幕上)
export function drawMomCall(g, t, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd9a8'); gr.addColorStop(1, '#f4a77a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(w * 0.62, h * 0.08, w * 0.3, h * 0.22);           // 家里的窗
  g.fillStyle = '#a86d4a'; g.fillRect(w * 0.06, h * 0.12, w * 0.24, h * 0.04);                        // 小柜子上的花
  g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(w * 0.18, h * 0.1, w * 0.05, 0, 7); g.fill();
  const cx = w / 2, cy = h * 0.55 + Math.sin(t * 1.6) * 4, s = w / 300;
  g.fillStyle = '#c95f7e'; g.beginPath(); g.roundRect(cx - 120 * s, cy + 70 * s, 240 * s, 200 * s, 50 * s); g.fill();   // 毛衣开衫
  g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx, cy + (110 + i * 40) * s, 7 * s, 0, 7); g.fill(); }
  g.fillStyle = '#f6c6d4'; g.beginPath(); g.roundRect(cx - 100 * s, cy - 80 * s, 200 * s, 170 * s, 36 * s); g.fill();      // 头
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * 96 * s, cy - 40 * s); g.lineTo(cx + sx * 80 * s, cy - 130 * s); g.lineTo(cx + sx * 30 * s, cy - 78 * s); g.fill(); }
  g.fillStyle = '#ec97b2'; for (const x of [-20, 0, 20]) { g.beginPath(); g.roundRect(cx + x * s - 5 * s, cy - 80 * s, 10 * s, 34 * s, 5 * s); g.fill(); }
  g.fillStyle = '#f5b39c'; g.beginPath(); g.roundRect(cx - 50 * s, cy + 10 * s, 100 * s, 70 * s, 24 * s); g.fill();
  const blink = (t % 3.4) < 0.14;
  for (const sx of [-1, 1]) {
    g.fillStyle = '#1b1218';
    if (blink) g.fillRect(cx + sx * 42 * s - 14 * s, cy - 18 * s, 28 * s, 5 * s);
    else { g.beginPath(); g.roundRect(cx + sx * 42 * s - 12 * s, cy - 32 * s, 24 * s, 30 * s, 6 * s); g.fill(); }
    g.strokeStyle = '#7a5a3a'; g.lineWidth = 5 * s; g.beginPath(); g.arc(cx + sx * 42 * s, cy - 16 * s, 24 * s, 0, 7); g.stroke();   // 老花镜
  }
  g.beginPath(); g.moveTo(cx - 18 * s, cy - 16 * s); g.lineTo(cx + 18 * s, cy - 16 * s); g.stroke();
  g.strokeStyle = '#d8d0c8'; g.lineWidth = 3 * s; for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(cx + sx * 50 * s, cy + (30 + k * 14) * s); g.lineTo(cx + sx * 110 * s, cy + (24 + k * 20) * s); g.stroke(); }  // 灰胡须
  g.fillStyle = '#ef7f8e'; g.beginPath(); g.roundRect(cx - 14 * s, cy + 14 * s, 28 * s, 16 * s, 6 * s); g.fill();
  g.fillStyle = '#8a3b3b'; const talk = 0.5 + 0.5 * Math.sin(t * 12); g.beginPath(); g.roundRect(cx - 12 * s, cy + 40 * s, 24 * s, (8 + 14 * talk) * s, 8 * s); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(w * 0.66, h * 0.72, w * 0.28, h * 0.2, 12); g.fill();      // 小窗里的自己
  g.fillStyle = '#fbd3e0'; g.beginPath(); g.roundRect(w * 0.7, h * 0.76, w * 0.2, h * 0.12, 8); g.fill();
  g.fillStyle = '#ff5a6a'; g.beginPath(); g.arc(w / 2, h * 0.94, w * 0.07, 0, 7); g.fill();
}

// ------------------------------------------------------------------ 第二集: 排队的客人 (同一套骨架, 换耳朵/毛色/配饰). 表情贴图懒加载, 只画一次
function drawCustomerFace(g, c, expr) {
  const w = 300, h = 260; g.clearRect(0, 0, w, h); const ink = '#2a1a22';
  if (c.patch) { g.fillStyle = c.patch; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(150 + sx * 62, 108, 36, 42, sx * 0.4, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(255,120,150,0.5)'; for (const x of [44, 256]) { g.beginPath(); g.ellipse(x, 160, 22, 12, 0, 0, 7); g.fill(); }
  for (const sx of [-1, 1]) { const ex = 150 + sx * 60;
    if (expr === 'blink') { g.fillStyle = c.patch ? '#fff' : ink; g.fillRect(ex - 16, 106, 32, 7); }
    else if (expr === 'happy') { g.strokeStyle = c.patch ? '#fff' : ink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(ex, 118, 17, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
    else { const k = expr === 'gasp' ? 1.45 : 1;
      if (expr === 'gasp' || c.patch) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, 108, 22 * k, 24 * k, 0, 0, 7); g.fill(); }
      g.fillStyle = ink; g.beginPath(); g.ellipse(ex, 108, expr === 'gasp' ? 11 : 15, expr === 'gasp' ? 13 : 20, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 4, 101, 5, 0, 7); g.fill();
      if (expr === 'frown') { g.strokeStyle = ink; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex + sx * 28, 66); g.lineTo(ex - sx * 20, 82); g.stroke(); }
      if (expr === 'gasp') { g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - 20, 56); g.lineTo(ex + 20, 56); g.stroke(); } } }
  if (c.snout) { g.fillStyle = c.snout; g.beginPath(); g.ellipse(150, 180, 58, 42, 0, 0, 7); g.fill(); }
  if (c.bill) { g.fillStyle = c.bill; g.beginPath(); g.roundRect(94, 150, 112, 36, 18); g.fill(); }
  else if (c.pig) { g.fillStyle = '#ef8fa6'; g.beginPath(); g.roundRect(112, 140, 76, 46, 22); g.fill(); g.fillStyle = '#b8536f'; for (const x of [134, 166]) { g.beginPath(); g.ellipse(x, 163, 7, 10, 0, 0, 7); g.fill(); } }
  else if (!c.frog) { g.fillStyle = ink; g.beginPath(); g.roundRect(132, 146, 36, 24, 12); g.fill(); }
  g.strokeStyle = '#7a3040'; g.lineWidth = 7; g.lineCap = 'round'; g.fillStyle = '#7a3040';
  if (expr === 'gasp') { g.beginPath(); g.ellipse(150, 214, 34, 38, 0, 0, 7); g.fill(); g.fillStyle = '#ef8f9a'; g.beginPath(); g.ellipse(150, 236, 20, 12, 0, 0, 7); g.fill(); }
  else if (expr === 'talk') { g.beginPath(); g.ellipse(150, 204, 18, 16, 0, 0, 7); g.fill(); }
  else if (expr === 'frown') { g.beginPath(); g.arc(150, 218, 18, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.beginPath(); g.arc(150, 186, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
export const CUSTOMERS = [
  { fur: '#f08a4b', shirt: '#4f8fd6', ear: 'point', snout: '#fff1e2', acc: 'glasses' },          // 狐狸
  { fur: '#fbfbfb', shirt: '#f2748c', ear: 'round', earCol: '#3b3440', patch: '#3b3440' },          // 熊猫
  { fur: '#8ed081', shirt: '#ffd23a', ear: 'frog', frog: true },                                     // 青蛙
  { fur: '#f7b4c0', shirt: '#5bbfa5', ear: 'small', pig: true, acc: 'cap' },                        // 小猪
  { fur: '#c98f5a', shirt: '#b58cf2', ear: 'long', snout: '#f2d6b4' },                              // 袋鼠
  { fur: '#ffe06a', shirt: '#ff8a4c', ear: 'none', bill: '#ff9a3c', acc: 'beanie' },                // 鸭子
  { fur: '#a9714b', shirt: '#8fe0c0', ear: 'round', snout: '#e8c9a4', acc: 'scarf' },               // 熊
  { fur: '#c9c4d4', shirt: '#ff9fbd', ear: 'big', snout: '#f3eff6' },                               // 老鼠
  { fur: '#fff6ea', shirt: '#6fa8ec', ear: 'floppy', wool: true, snout: '#f0d9c4' },                // 绵羊
  { fur: '#9aa0ae', shirt: '#f2b84b', ear: 'point', snout: '#f3f3f6', acc: 'shades' },              // 灰狼
];
export function makeCustomer(c) {
  const root = new THREE.Group(), fur = std(c.fur), earM = std(c.earCol || c.fur), shirt = std(c.shirt);
  for (const sx of [-1, 1]) { const l = box(0.26, 0.4, 0.3, earM, 0.08); l.position.set(sx * 0.2, 0.2, 0); root.add(l); }
  const bodyG = new THREE.Group(); root.add(bodyG);
  const body = box(0.9, 0.86, 0.7, shirt, 0.16); body.position.y = 0.82; bodyG.add(body);
  const arms = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.5, 1.1, 0); bodyG.add(p); const a = box(0.22, 0.52, 0.24, earM, 0.08); a.position.y = -0.24; p.add(a); arms.push(p); }
  const headG = new THREE.Group(); headG.position.y = 1.25; bodyG.add(headG);
  const head = box(0.96, 0.8, 0.76, fur, 0.18); head.position.y = 0.39; headG.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.745), new THREE.MeshLambertMaterial({ transparent: true })); face.position.set(0, 0.38, 0.386); headG.add(face);
  const tex = {}; const setExpr = e => { tex[e] ||= canvasTex(300, 260, g => drawCustomerFace(g, c, e)); if (face.material.map !== tex[e]) { const first = !face.material.map; face.material.map = tex[e]; if (first) face.material.needsUpdate = true; } };
  const ears = [];
  const ear = (sx, m, x, y, rz = 0) => { const p = new THREE.Group(); p.position.set(sx * x, y, 0); p.rotation.z = -sx * rz; p.userData.rz = -sx * rz; p.add(m); headG.add(p); ears.push(p); };
  for (const sx of [-1, 1]) {
    if (c.ear === 'point' || c.ear === 'small') { const k = c.ear === 'small' ? 0.7 : 1; const m = mesh(new THREE.ConeGeometry(0.2 * k, 0.44 * k, 4), earM); m.rotation.y = Math.PI / 4; m.position.y = 0.18 * k; ear(sx, m, 0.3, 0.76, 0.12); }
    if (c.ear === 'round' || c.ear === 'big') { const r = c.ear === 'big' ? 0.3 : 0.19; const m = mesh(new THREE.SphereGeometry(r, 16, 12), earM); m.scale.z = 0.5; m.position.y = r * 0.6; ear(sx, m, 0.36, 0.72, 0.3); }
    if (c.ear === 'long') { const m = box(0.17, 0.56, 0.12, earM, 0.07); m.position.y = 0.26; ear(sx, m, 0.24, 0.74, 0.25); }
    if (c.ear === 'floppy') { const m = box(0.34, 0.16, 0.14, earM, 0.07); m.position.x = sx * 0.14; ear(sx, m, 0.46, 0.56, 0.3); }
    if (c.ear === 'frog') { const m = mesh(new THREE.SphereGeometry(0.17, 16, 12), earM); m.position.y = 0.04; ear(sx, m, 0.27, 0.8, 0); }
  }
  if (c.wool) { const r = rng(3), wm = std('#ffffff', { roughness: 1 }); for (let i = 0; i < 13; i++) { const b = mesh(new THREE.SphereGeometry(0.15 + r() * 0.05, 12, 8), wm); b.position.set((r() - 0.5) * 0.8, 0.78 + r() * 0.12, (r() - 0.5) * 0.6); headG.add(b); } }
  if (c.acc === 'glasses') for (const sx of [-1, 1]) { const m = mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 24), std('#5a3a2a')); m.position.set(sx * 0.172, 0.45, 0.41); headG.add(m); }
  if (c.acc === 'shades') { const m = box(0.7, 0.16, 0.06, std('#222', { roughness: 0.2 }), 0.04); m.position.set(0, 0.76, 0.38); m.rotation.x = -0.4; headG.add(m); }
  if (c.acc === 'cap') { const m = box(0.8, 0.2, 0.7, '#e2574c', 0.1); m.position.set(0, 0.84, 0); const v = box(0.6, 0.05, 0.36, '#e2574c', 0.02); v.position.set(0, 0.78, 0.48); headG.add(m, v); }
  if (c.acc === 'beanie') { const m = box(0.86, 0.3, 0.72, '#4f8fd6', 0.14); m.position.set(0, 0.84, 0); const b = mesh(new THREE.SphereGeometry(0.12, 12, 8), std('#ffffff')); b.position.y = 1.05; headG.add(m, b); }
  if (c.acc === 'elf') { const m = box(0.98, 0.18, 0.78, '#ffffff', 0.08); m.position.set(0, 0.8, 0); headG.add(m); let y = 0.9; for (let i = 0; i < 3; i++) { const w = 0.62 - i * 0.17, b = box(w, 0.24, w, '#e0344a', 0.08); b.position.set(i * i * 0.06, y + 0.06, 0); b.rotation.z = -i * 0.22; y += 0.18; headG.add(b); } const q = mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#ffd23a')); q.position.set(0.34, y + 0.04, 0); headG.add(q); }
  if (c.acc === 'scarf') { const m = box(0.86, 0.16, 0.76, '#e2574c', 0.07); m.position.y = 1.24; const d = box(0.2, 0.46, 0.08, '#e2574c', 0.03); d.position.set(0.22, 1.02, 0.38); bodyG.add(m, d); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, headG, arms, bodyG, cfg: c,
    update(t, o = {}) {
      root.visible = true; bodyG.scale.y = 1 + 0.012 * Math.sin(t * 2.2 + 1); bodyG.position.y = o.hop ? 0.14 * Math.abs(Math.sin(t * 6)) * o.hop : 0;
      headG.rotation.set(o.pitch || 0, o.yaw ?? 0.2 * Math.sin(t * 0.6), (o.talk ? 0.08 * Math.sin(t * 6) : 0.05 * Math.sin(t)));
      const A = o.arm; arms.forEach((a, i) => { const d = A && A[i]; a.rotation.set(d ? d.x : o.talk ? -0.5 + 0.3 * Math.sin(t * 7 + i * 2) : 0.05 * Math.sin(t * 2), 0, (i ? 1 : -1) * (d ? d.z : 0.12)); });
      ears.forEach((e, i) => e.rotation.z = e.userData.rz + 0.1 * Math.sin(t * 2.3 + i * 2));
      const e = o.expr || 'idle'; setExpr(o.talk && Math.sin(t * 16) > 0 ? 'talk' : e === 'idle' && (t % 3) < 0.12 ? 'blink' : e);
    } };
}

// ------------------------------------------------------------------ 金毛客人: 又大又蓬, 吐舌头, 红领巾, 尾巴狂摇
function drawGoldenFace(g, s) {
  const w = 400, h = 340; g.clearRect(0, 0, w, h);
  for (const sx of [-1, 1]) { const ex = 200 + sx * 98;
    g.fillStyle = '#b8762c'; g.beginPath(); g.roundRect(ex - 24, s.gasp ? 34 : 52, 48, 14, 7); g.fill();
    g.strokeStyle = '#2a1a12'; g.fillStyle = '#2a1a12'; g.lineWidth = 14; g.lineCap = 'round';
    if (s.happy) { g.beginPath(); g.arc(ex, 128, 26, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); continue; }
    if (s.blink) { g.beginPath(); g.moveTo(ex - 24, 116); g.lineTo(ex + 24, 116); g.stroke(); continue; }
    if (s.gasp) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, 112, 40, 44, 0, 0, 7); g.fill(); g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(ex, 112, 17, 0, 7); g.fill(); continue; }
    g.beginPath(); g.ellipse(ex, 114, 27, 33, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 8, 101, 11, 0, 7); g.arc(ex + 9, 128, 5, 0, 7); g.fill(); }
}
export function makeGolden() {
  const root = new THREE.Group(), fur = std('#eab05a'), lt = std('#f8d596'), dk = std('#d1893a'), red = std('#e2433f'), tongueM = std('#f27d92', { roughness: 0.4 });
  for (const sx of [-1, 1]) { const l = box(0.38, 0.5, 0.46, fur, 0.12); l.position.set(sx * 0.3, 0.25, 0.02); root.add(l); const f = box(0.42, 0.16, 0.56, lt, 0.07); f.position.set(sx * 0.3, 0.08, 0.08); root.add(f); }
  const bodyG = new THREE.Group(); bodyG.position.y = 0.44; root.add(bodyG);
  const body = box(1.24, 1.16, 0.96, fur, 0.26); body.position.y = 0.56; bodyG.add(body);
  const chest = box(0.86, 0.86, 0.16, lt, 0.08); chest.position.set(0, 0.52, 0.44); bodyG.add(chest);
  const r = rng(12); for (let i = 0; i < 26; i++) { const a = r() * 6.28, y = 0.1 + r() * 0.9, k = mesh(new THREE.ConeGeometry(0.12, 0.28, 5), i % 3 ? fur : lt); k.position.set(Math.sin(a) * 0.62, y, Math.cos(a) * 0.48); k.rotation.set(Math.cos(a) * 2.4, 0, -Math.sin(a) * 2.4); bodyG.add(k); }
  const collar = box(1.0, 0.14, 0.9, red, 0.06); collar.position.y = 1.13; bodyG.add(collar);
  const ban = mesh(new THREE.ConeGeometry(0.5, 0.6, 3), red); ban.scale.z = 0.2; ban.rotation.x = Math.PI; ban.position.set(0, 0.86, 0.54); bodyG.add(ban);
  const arms = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.6, 0.92, 0.1); bodyG.add(p); const a = box(0.32, 0.66, 0.34, fur, 0.12); a.position.y = -0.28; p.add(a); const pw = box(0.36, 0.24, 0.38, lt, 0.1); pw.position.y = -0.64; p.add(pw); arms.push(p); }
  const headG = new THREE.Group(); headG.position.set(0, 1.18, 0.08); bodyG.add(headG);
  const head = box(1.2, 0.98, 0.96, fur, 0.24); head.position.y = 0.46; headG.add(head);
  const tuft = box(0.4, 0.16, 0.4, lt, 0.07); tuft.position.set(0, 0.97, 0.08); headG.add(tuft);
  const faceTex = canvasTex(400, 340, () => {}); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.935), new THREE.MeshLambertMaterial({ map: faceTex, transparent: true })); face.position.set(0, 0.46, 0.487); headG.add(face);
  const muz = box(0.6, 0.36, 0.44, lt, 0.14); muz.position.set(0, 0.32, 0.62); headG.add(muz);
  const nose = box(0.24, 0.16, 0.12, std('#2a1a12', { roughness: 0.3 }), 0.06); nose.position.set(0, 0.45, 0.84); headG.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.16, 0.44); headG.add(jaw); const jw = box(0.46, 0.12, 0.38, lt, 0.05); jw.position.set(0, -0.02, 0.16); jaw.add(jw);
  const mouthIn = box(0.4, 0.04, 0.34, '#8a2f3c', 0.02); mouthIn.position.set(0, 0.05, 0.16); jaw.add(mouthIn);
  const tongue = new THREE.Group(); tongue.position.set(0, 0.07, 0.3); jaw.add(tongue); const tg = box(0.24, 0.06, 0.4, tongueM, 0.03); tg.position.z = 0.18; tongue.add(tg);
  const ears = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.6, 0.82, 0); headG.add(p); const e = box(0.2, 0.66, 0.44, dk, 0.09); e.position.set(sx * 0.05, -0.28, 0); p.add(e); ears.push(p); }
  const tailR = new THREE.Group(); tailR.position.set(0, 0.24, -0.46); bodyG.add(tailR); const segs = []; { let par = tailR; for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.2 : 0; const m = box(0.24 + 0.04 * Math.sin(i), 0.28, 0.24, i > 3 ? lt : fur, 0.09); m.position.y = 0.12; s.add(m); par.add(s); par = s; segs.push(s); } }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, headG, arms, tongue, tailR, segs,
    // onCounter: 前爪搭台面; lick 0..1 舌头伸长; wag 摇尾速度
    update(t, o = {}) {
      root.visible = true; const wag = o.wag ?? 1; bodyG.scale.y = 1 + 0.015 * Math.sin(t * 5);
      bodyG.rotation.set(o.lean || 0, 0, 0.03 * wag * Math.sin(t * 11));
      headG.rotation.set(o.pitch || 0, o.yaw ?? 0.1 * Math.sin(t * 1.3), (o.tilt || 0) + 0.05 * Math.sin(t * 2.6));
      arms.forEach((a, i) => { const d = o.arm?.[i]; a.rotation.set(d ? d.x : o.onCounter ? -1.5 + 0.06 * Math.sin(t * 8 + i * 3) : 0.05 * Math.sin(t * 3), 0, (i ? 1 : -1) * (d ? d.z : 0.08)); });
      jaw.rotation.x = o.gasp ? 0.75 : o.shut ? 0.02 : 0.32 + 0.1 * Math.sin(t * 9);
      tongue.visible = !o.gasp && !o.shut; const L_ = o.lick || 0; tongue.scale.z = 1 + 2.2 * L_; tongue.rotation.x = L_ ? -0.9 * L_ : 0.75 + 0.1 * Math.sin(t * 9);
      ears.forEach((e, i) => e.rotation.z = (i ? 1 : -1) * (0.12 + 0.08 * Math.sin(t * 9 + i) + (o.gasp ? 0.7 : 0)));
      segs.forEach((s, j) => { s.rotation.x = j ? -0.12 : -0.8; s.rotation.z = 0.24 * wag * Math.sin(t * 14 - j * 0.5); });
      drawGoldenFace(faceTex.userData.g, { happy: o.happy, gasp: o.gasp, blink: (t % 2.9) < 0.12 }); faceTex.needsUpdate = true;
    } };
}

// 视频电话里的 Steve: 乡下草地 + 小羊 + 大拇指 (thumb 0..1)
export function drawSteveCall(g, t, w, h, thumb, talk) {
  const s = w / 300; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb8f2'); gr.addColorStop(0.55, '#d3ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const x = ((i * 130 + t * 12) % 380 - 40) * s; g.beginPath(); g.ellipse(x, (60 + i * 26) * s, 40 * s, 14 * s, 0, 0, 7); g.fill(); }
  g.fillStyle = '#8fcf6e'; g.beginPath(); g.ellipse(70 * s, h * 0.66, 220 * s, 100 * s, 0, 0, 7); g.fill(); g.fillStyle = '#74bd58'; g.beginPath(); g.ellipse(250 * s, h * 0.72, 220 * s, 110 * s, 0, 0, 7); g.fill(); g.fillRect(0, h * 0.7, w, h * 0.3);
  g.strokeStyle = '#a8744a'; g.lineWidth = 6 * s; for (const y of [0.55, 0.59]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); } for (let x = 20; x < 300; x += 65) { g.beginPath(); g.moveTo(x * s, h * 0.52); g.lineTo(x * s, h * 0.63); g.stroke(); }
  for (const [x, y] of [[48, 0.49], [262, 0.51]]) { const hop = Math.abs(Math.sin(t * 3 + x)) * 8 * s; g.fillStyle = '#fff'; for (const [dx, dy] of [[-12, 0], [0, -8], [12, 0], [0, 6]]) { g.beginPath(); g.arc(x * s + dx * s, h * y + dy * s - hop, 13 * s, 0, 7); g.fill(); } g.fillStyle = '#3a3038'; g.beginPath(); g.arc((x + 20) * s, h * y - 4 * s - hop, 8 * s, 0, 7); g.fill(); }
  const cx = w * 0.46, cy = h * 0.52 + 4 * Math.sin(t * 3);
  g.fillStyle = '#9fc0de'; g.beginPath(); g.roundRect(cx - 105 * s, cy + 66 * s, 210 * s, 260 * s, 50 * s); g.fill(); g.fillStyle = '#8a5634'; g.beginPath(); g.roundRect(cx - 66 * s, cy + 110 * s, 132 * s, 220 * s, 12 * s); g.fill();
  g.fillStyle = '#6f5d50'; for (const sx of [-1, 1]) { g.beginPath(); g.roundRect(cx + sx * 74 * s - 24 * s, cy - 96 * s, 48 * s, 44 * s, 16 * s); g.fill(); }
  g.fillStyle = '#8b7766'; g.beginPath(); g.roundRect(cx - 98 * s, cy - 78 * s, 196 * s, 160 * s, 38 * s); g.fill();
  g.fillStyle = '#e0c169'; g.beginPath(); g.roundRect(cx - 118 * s, cy - 82 * s, 236 * s, 18 * s, 9 * s); g.roundRect(cx - 70 * s, cy - 122 * s, 140 * s, 46 * s, 18 * s); g.fill();   // 草帽
  for (const sx of [-1, 1]) { g.strokeStyle = '#2a1e18'; g.lineWidth = 7 * s; g.lineCap = 'round'; g.beginPath(); g.arc(cx + sx * 40 * s, cy - 12 * s, 12 * s, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); g.strokeStyle = '#c8a24a'; g.lineWidth = 5 * s; g.beginPath(); g.arc(cx + sx * 40 * s, cy - 16 * s, 26 * s, 0, 7); g.stroke(); }
  g.fillStyle = '#3a2c26'; g.beginPath(); g.roundRect(cx - 24 * s, cy + 2 * s, 48 * s, 30 * s, 13 * s); g.fill(); g.fillStyle = '#c9c2bb'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy + 34 * s); g.quadraticCurveTo(cx + sx * 40 * s, cy + 26 * s, cx + sx * 66 * s, cy + 50 * s); g.quadraticCurveTo(cx + sx * 30 * s, cy + 54 * s, cx, cy + 48 * s); g.fill(); }
  g.fillStyle = '#6d3038'; const tk = talk ? 0.5 + 0.5 * Math.sin(t * 15) : 0.4; g.beginPath(); g.roundRect(cx - 16 * s, cy + 52 * s, 32 * s, (6 + 16 * tk) * s, 8 * s); g.fill();
  if (thumb > 0) { const ty = h * 0.86 - 110 * s * thumb; g.save(); g.translate(w * 0.82, ty); g.rotate(0.1 * Math.sin(t * 7)); g.fillStyle = '#6f5d50'; g.beginPath(); g.roundRect(-34 * s, 0, 68 * s, 60 * s, 18 * s); g.roundRect(-30 * s, -46 * s, 28 * s, 70 * s, 13 * s); g.fill(); g.fillStyle = '#9fc0de'; g.fillRect(-26 * s, 58 * s, 52 * s, 160 * s); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3 * s; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(2 * s, i * 20 * s); g.lineTo(30 * s, i * 20 * s); g.stroke(); } g.restore(); }
}
// 小兔子画在纸巾上的猫 (手绘蜡笔感, 画的是芒果: 粉猫 + 樱桃发箍)
export function drawNapkin(g, w, h, prog = 1) {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#efe6d6'; g.lineWidth = w * 0.012; g.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  const s = w / 300; g.save(); g.translate(w / 2, h * 0.44); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = 'rgba(248,160,190,0.75)'; g.beginPath(); g.moveTo(-80, -30); g.lineTo(-72, -92); g.lineTo(-30, -56); g.lineTo(34, -58); g.lineTo(74, -90); g.lineTo(82, -26); g.quadraticCurveTo(92, 52, 2, 60); g.quadraticCurveTo(-92, 54, -80, -30); g.fill();
  g.strokeStyle = '#d2527e'; g.lineWidth = 6; g.stroke();
  g.strokeStyle = '#e8455f'; g.lineWidth = 11; g.beginPath(); g.moveTo(-62, -52); g.quadraticCurveTo(0, -74, 64, -52); g.stroke(); g.fillStyle = '#e8455f'; g.beginPath(); g.arc(-10, -82, 11, 0, 7); g.arc(14, -80, 11, 0, 7); g.fill(); g.strokeStyle = '#4f8a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-10, -90); g.lineTo(6, -108); g.lineTo(14, -90); g.stroke();
  g.fillStyle = '#3a2030'; g.fillRect(-46, -18, 22, 26); g.fillRect(26, -18, 22, 26); g.fillStyle = '#fff'; g.fillRect(-42, -14, 8, 8); g.fillRect(30, -14, 8, 8);
  g.strokeStyle = '#a3466c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-16, 22); g.quadraticCurveTo(-8, 34, 0, 22); g.quadraticCurveTo(8, 34, 16, 22); g.stroke(); g.beginPath(); g.moveTo(-60, 18); g.lineTo(-104, 12); g.moveTo(-60, 30); g.lineTo(-102, 36); g.moveTo(62, 18); g.lineTo(106, 10); g.moveTo(62, 30); g.lineTo(104, 38); g.stroke();
  g.restore();
  g.fillStyle = '#468cd6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.8); g.rotate(-0.05); g.font = `bold ${40 * s}px "Comic Sans MS", "WenQuanYi Zen Hei", sans-serif`; g.fillText('thank you ♥', 0, -6 * s); g.font = `bold ${30 * s}px "WenQuanYi Zen Hei", sans-serif`; g.fillText('谢谢你', 0, 30 * s); g.restore();
}
