// 正常人形版主人 (圆润造型, 不是方块): 胶囊四肢 + 车削(Lathe)躯干/裙摆 + 球形头 + 曲面贴图脸.
// 接口与 lib.js 的 makePerson() 相同: update(t, { wave, reach, shock, blow, headYaw }), 可直接替换.
import * as THREE from 'three';
import { canvasTex, std, mesh } from './lib.js';

const V = (x, y) => new THREE.Vector2(x, y);
const lathe = (pts, mat, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(p => V(p[0], p[1])), seg), mat);
const ball = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 32, 20), mat); m.scale.set(sx, sy, sz); return m; };
const cap = (r, len, mat) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat);

// 比较写实的脸: 杏仁眼 + 双眼皮 + 睫毛, 细眉, 鼻梁阴影, 嘴唇
function drawFace(g, s, male = false) {
  const w = 512, h = 512; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(244,140,150,0.32)';
  if (!male) for (const x of [150, 362]) { const gr = g.createRadialGradient(x, 318, 0, x, 318, 52); gr.addColorStop(0, 'rgba(244,130,145,0.45)'); gr.addColorStop(1, 'rgba(244,130,145,0)'); g.fillStyle = gr; g.fillRect(x - 60, 260, 120, 120); }
  const ey = 248, k = s.shock ? 1.2 : 1;
  for (const [ex, sx] of [[184, -1], [328, 1]]) {
    if (s.blink) {
      g.strokeStyle = '#3a2228'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - 36, ey); g.quadraticCurveTo(ex, ey + 14, ex + 36, ey); g.stroke();
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(ex + i * 13, ey + 8); g.lineTo(ex + i * 15, ey + 18); g.lineWidth = 3; g.stroke(); }
      continue;
    }
    // 杏仁形眼白
    g.save(); g.beginPath();
    g.moveTo(ex - 38, ey + 2); g.bezierCurveTo(ex - 20, ey - 26 * k, ex + 22, ey - 26 * k, ex + 38, ey - 2);
    g.bezierCurveTo(ex + 20, ey + 18 * k, ex - 20, ey + 18 * k, ex - 38, ey + 2); g.closePath();
    g.fillStyle = '#fbf7f5'; g.fill(); g.clip();
    const lx = ex + s.look * 8;
    g.fillStyle = '#6b3f2e'; g.beginPath(); g.arc(lx, ey - 2, 19 * (s.shock ? 0.9 : 1), 0, 7); g.fill();
    g.fillStyle = '#8a5638'; g.beginPath(); g.arc(lx, ey + 2, 13, 0, 7); g.fill();
    g.fillStyle = '#1c1014'; g.beginPath(); g.arc(lx, ey - 1, s.shock ? 6 : 8.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(lx - 6, ey - 8, 5, 0, 7); g.fill(); g.beginPath(); g.arc(lx + 7, ey + 6, 2.4, 0, 7); g.fill();
    g.restore();
    // 上眼线 + 双眼皮 + 睫毛
    g.strokeStyle = '#2a171c'; g.lineCap = 'round'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(ex - 40, ey + 3); g.bezierCurveTo(ex - 20, ey - 27 * k, ex + 22, ey - 27 * k, ex + 42, ey - 4); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(120,70,60,0.7)';
    g.beginPath(); g.moveTo(ex - 30, ey - 16 * k); g.bezierCurveTo(ex - 12, ey - 36 * k, ex + 18, ey - 36 * k, ex + 36, ey - 16 * k); g.stroke();
    g.strokeStyle = '#2a171c'; g.lineWidth = 3;
    if (!male) for (let i = 0; i < 3; i++) { const bx = ex + sx * (28 + i * 6), by = ey - 12 * k + i * 6; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + sx * 11, by - 9); g.stroke(); }
    g.strokeStyle = 'rgba(90,50,50,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ex - 28, ey + 12); g.quadraticCurveTo(ex, ey + 22 * k, ex + 30, ey + 8); g.stroke();
  }
  // 眉毛 (男生: 粗平眉)
  g.strokeStyle = male ? '#33221d' : '#5a372c'; g.lineWidth = male ? 15 : 8; g.lineCap = 'round';
  for (const [ex, sx] of [[184, -1], [328, 1]]) {
    const lift = s.shock ? -14 : 0;
    if (male) { g.beginPath(); g.moveTo(ex - sx * 34, ey - 50 + lift); g.quadraticCurveTo(ex + sx * 6, ey - 62 + lift, ex + sx * 46, ey - 56 + lift); g.stroke(); continue; }
    g.beginPath(); g.moveTo(ex - sx * 36, ey - 54 + lift); g.quadraticCurveTo(ex + sx * 4, ey - 70 + lift, ex + sx * 44, ey - 56 + lift); g.stroke();
  }
  // 鼻子: 浅阴影 + 鼻尖高光
  g.strokeStyle = 'rgba(190,120,105,0.45)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(244, 334); g.quadraticCurveTo(248, 340, 254, 338); g.moveTo(258, 338); g.quadraticCurveTo(264, 340, 268, 334); g.stroke();
  // 嘴唇
  if (s.shock) {
    g.fillStyle = '#b8485e'; g.beginPath(); g.ellipse(256, 390, 20, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#7d2a3c'; g.beginPath(); g.ellipse(256, 394, 13, 16, 0, 0, 7); g.fill();
  } else if (male) {   // 男生: 浅色嘴唇 + 微笑
    g.fillStyle = '#d98b84';
    g.beginPath(); g.moveTo(222, 382); g.quadraticCurveTo(256, 412, 290, 382); g.quadraticCurveTo(256, 392, 222, 382); g.fill();
    g.strokeStyle = '#8f4a44'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(214, 374); g.quadraticCurveTo(256, 396, 298, 374); g.stroke();
  } else {
    g.fillStyle = '#e8707f';
    g.beginPath(); g.moveTo(214, 378); g.quadraticCurveTo(238, 370, 256, 376); g.quadraticCurveTo(274, 370, 298, 378);
    g.quadraticCurveTo(256, 388, 214, 378); g.fill();
    g.fillStyle = '#de6274'; g.beginPath(); g.moveTo(216, 380); g.quadraticCurveTo(256, 418, 296, 380); g.quadraticCurveTo(256, 392, 216, 380); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(264, 398, 10, 3, 0, 0, 7); g.fill();
    g.strokeStyle = '#a8404f'; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(210, 374); g.quadraticCurveTo(256, 394, 302, 374); g.stroke();
  }
}

// 把球体下半部收窄成鹅蛋脸 (头和脸贴图用同一个变形, 才能贴合)
function eggify(geo, ry) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / ry;
    if (y < 0) { const k = 1 - 0.2 * y * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 - 0.1 * y * y)); }
  }
  geo.computeVertexNormals(); return geo;
}
// 有下巴的脸型: 下半脸收窄, 下巴尖往下/往前伸, 下巴底和下颌线往上收 (就不是一颗蛋了)
// jaw: 0 = 女生 (V 形小下巴), 1 = 男生 (下颌更方更宽, 下巴更明显)
function shapeHead(geo, r, jaw = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    if (y < 0) {
      const t = -y, front = Math.min(1, Math.max(0, (z + 0.15) / 0.95)), back = 1 - front;
      // 两腮收窄 (女生更收, 男生下颌角保留宽度)
      const side = Math.min(1, Math.abs(x) / 0.9);
      x *= jaw ? 1 - 0.05 * t * t - 0.12 * front * t ** 4 : 1 - 0.15 * t * t - 0.16 * front * t ** 3;
      // 下巴往下拉长、往前翘; 后面/下巴底往上收, 形成下颌线
      y *= 1 + (jaw ? 0.14 : 0.12) * front * t * (1 - 0.5 * side) - (jaw ? 0.34 : 0.3) * back * t;
      z += (jaw ? 0.05 : 0.04) * front * t * t * t * (1 - side);
      z *= 1 - 0.08 * t * t;
    }
    p.setXYZ(i, x * r, y * r, z * r);
  }
  geo.computeVertexNormals(); return geo;
}
// 比例: 'chibi' (默认, 参考用户给的抖音视频: 大头 + 短腿 + 粗壮短身, 约 4 头身) | 'tall' (原来的正常 6.5 头身)
const PROPS = { chibi: { leg: 0.62, head: 1.62, arm: 0.8, body: 1.32, limb: 1.4, torso: 0.8, neck: 0.09 }, tall: { leg: 1, head: 1, arm: 1, body: 1, limb: 1, torso: 1, neck: 0 } };
function applyProps(root, legs, arms, headG, P) {
  const hipY = legs[0].hip.position.y, drop = (hipY - 0.09) * (1 - P.leg);
  const armSet = new Set(arms.map(a => a.sho)), legSet = new Set(legs.map(l => l.hip));
  for (const c of root.children) {
    if (legSet.has(c)) { c.position.y -= drop; c.position.x *= P.body; c.scale.set(P.limb, P.leg, P.limb); continue; }
    // 上身也压短 (以胯为基准), 再整体下移
    c.position.y = hipY + P.torso * (c.position.y - hipY) - drop; c.position.x *= P.body; c.position.z *= P.body;
    if (c !== headG && !armSet.has(c)) c.scale.y *= P.torso;
    if (c === headG) { c.scale.setScalar(P.head); c.position.y -= P.neck; }   // 头往下压: 脖子几乎看不见
    else if (armSet.has(c)) c.scale.set(P.limb, P.arm, P.limb);
    else { c.scale.x *= P.body; c.scale.z *= P.body; }
  }
}
// 有粗细变化的一节肢体 (车削): prof = [[半径, y], ...] 从上往下
const limb = (prof, mat) => lathe(prof.slice().reverse().map(([r, y]) => [r, y]), mat, 24);

// 爱心 T 恤贴图 (蓝底 + 白/粉小爱心)
function heartShirtTex(base) {
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const heart = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9);
      g.bezierCurveTo(x - s * 1.3, y + s * 0.1, x - s * 0.6, y - s * 0.9, x, y - s * 0.25);
      g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.3, y + s * 0.1, x, y + s * 0.9); g.fill(); };
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) heart(c * 64 + (r % 2) * 32 + 16, r * 86 + 40, 14, (r + c) % 3 ? '#fff6fa' : '#f4708f');
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// outfit: 'dress' (默认: 青绿连衣裙 + 棕色长直发 + 蝴蝶结) | 'E' (长卷发 + 棒球帽 + 爱心大T + 牛仔短裤 + 小白鞋)
export function makeHuman({ outfit = 'dress', hat = false, prop = 'chibi' } = {}) {
  const PR = PROPS[prop];
  const E = outfit === 'E';
  const root = new THREE.Group();
  const skin = std('#f6d2bf', { roughness: 0.65 }), dress = std('#3fb0a0', { roughness: 0.75, side: THREE.DoubleSide }), dressDk = std('#2f9384');
  const hair = std(E ? '#8a5232' : '#5e3a2e', { roughness: 0.45, side: THREE.DoubleSide }), white = std('#ffffff'), shoe = std('#f27aa0', { roughness: 0.4 }), bow = std('#ff7aa6');

  // ---------- 腿: 大腿(上粗下细) + 膝盖 + 小腿(有腿肚) + 鞋
  const denim = std('#8fb0dc', { roughness: 0.9 }), denimDk = std('#6d92c6', { roughness: 0.9 });
  const shirt = std('#ffffff', { map: E ? heartShirtTex('#7fa6dc') : null, roughness: 0.85, side: THREE.DoubleSide });
  if (E) shirt.map.repeat.set(2, 2.4);
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.11, 1.62, 0); root.add(hip);
    hip.add(ball(0.1, skin));
    hip.add(limb([[0.1, 0], [0.098, -0.2], [0.085, -0.5], [0.068, -0.76]], skin));
    const knee = new THREE.Group(); knee.position.y = -0.76; hip.add(knee);
    knee.add(ball(0.068, skin));
    knee.add(limb([[0.066, 0], [0.072, -0.18], [0.058, -0.45], [0.042, -0.68], [0.045, -0.72]], skin));
    if (E) {   // 小白鞋: 鞋身 + 粉色条纹 + 鞋底
      const sh = ball(0.078, white, 0.98, 0.62, 1.9); sh.position.set(0, -0.72, 0.06); knee.add(sh);
      const sole = ball(0.08, std('#f27aa0'), 1.0, 0.18, 1.95); sole.position.set(0, -0.76, 0.06); knee.add(sole);
      const stripe = ball(0.03, std('#f27aa0'), 0.4, 0.5, 1.4); stripe.position.set(sx * 0.07, -0.71, 0.06); knee.add(stripe);
      // 牛仔短裤裤腿 + 卷边
      hip.add(limb([[0.118, 0.1], [0.12, -0.1], [0.118, -0.2]], denim));
      const cuff = mesh(new THREE.TorusGeometry(0.115, 0.022, 10, 32), denimDk); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.2; hip.add(cuff);
    } else { const sh = ball(0.075, shoe, 0.95, 0.6, 1.9); sh.position.set(0, -0.73, 0.06); knee.add(sh); }
    legs.push({ hip, knee });
  }
  // ---------- 躯干 (收腰) + 裙摆 + 腰带 + 白领
  const torso = E
    ? lathe([[0, 1.6], [0.235, 1.6], [0.24, 1.68], [0.225, 1.9], [0.225, 2.15], [0.235, 2.32], [0.21, 2.42], [0.12, 2.48], [0, 2.49]], shirt)
    : lathe([[0, 1.9], [0.2, 1.9], [0.17, 2.0], [0.165, 2.08], [0.2, 2.2], [0.22, 2.32], [0.2, 2.42], [0.12, 2.48], [0, 2.49]], dress);
  torso.scale.set(1, 1, 0.72); root.add(torso);
  const skirt = new THREE.Group(); skirt.position.y = 2.0; root.add(skirt);
  if (E) {
    const band = mesh(new THREE.TorusGeometry(0.238, 0.02, 10, 48), std('#5f8ccc')); band.rotation.x = Math.PI / 2; band.scale.set(1, 0.72, 1); band.position.y = 1.615; root.add(band);
    const neckband = mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 32), std('#5f8ccc')); neckband.rotation.x = Math.PI / 2 - 0.25; neckband.scale.set(1, 0.8, 1); neckband.position.set(0, 2.475, 0.01); root.add(neckband);
    const seat = ball(0.2, denim, 1.18, 0.55, 0.78); seat.position.y = 1.64; root.add(seat);
  } else {
  const sk = lathe([[0.49, -0.87], [0.5, -0.84], [0.47, -0.78], [0.36, -0.42], [0.24, -0.12], [0.17, 0]], dress, 64);
  sk.scale.set(1, 1, 0.85); skirt.add(sk);
  const hem = mesh(new THREE.TorusGeometry(0.495, 0.018, 8, 64), white); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.85, 1); hem.position.y = -0.86; skirt.add(hem);
  const belt = mesh(new THREE.TorusGeometry(0.17, 0.025, 10, 40), dressDk); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.74, 1); belt.position.y = 2.0; root.add(belt);
  const bb = ball(0.035, bow, 1.4, 0.8, 0.5); bb.position.set(0, 2.0, 0.135); root.add(bb);
  for (const sx of [-1, 1]) { const c = ball(0.075, white, 1, 0.45, 0.35); c.position.set(sx * 0.065, 2.455, 0.1); c.rotation.set(-0.5, 0, sx * 0.35); root.add(c); }
  }
  const neck = limb([[0.052, 2.64], [0.054, 2.55], [0.064, 2.46]], skin); root.add(neck);

  // ---------- 手臂: 泡泡袖 + 上臂 + 肘 + 前臂 + 手
  const arms = [];
  for (const sx of [-1, 1]) {
    const sho = new THREE.Group(); sho.position.set(sx * 0.25, 2.4, 0); root.add(sho);
    if (E) { const sl = ball(0.085, shirt, 1, 0.8, 1); sl.position.y = -0.02; sho.add(sl); sho.add(limb([[0.082, -0.02], [0.078, -0.16], [0.074, -0.2]], shirt)); }
    else { const puff = ball(0.09, dress, 1, 0.9, 1); puff.position.y = -0.03; sho.add(puff); }
    sho.add(limb([[0.052, -0.02], [0.05, -0.15], [0.04, -0.42]], skin));
    const elb = new THREE.Group(); elb.position.y = -0.42; sho.add(elb);
    elb.add(ball(0.04, skin));
    elb.add(limb([[0.04, 0], [0.042, -0.08], [0.028, -0.36]], skin));
    const hand = ball(0.05, skin, 0.7, 1.25, 0.42); hand.position.y = -0.42; elb.add(hand);
    const th = ball(0.018, skin, 1, 2, 1); th.position.set(0, -0.4, 0.025); th.rotation.x = 0.5; elb.add(th);
    arms.push({ sho, elb });
  }

  // ---------- 头: 鹅蛋形 + 耳朵 + 小鼻子 + 曲面脸贴图
  const headG = new THREE.Group(); headG.position.y = 2.575; root.add(headG);
  const R = 0.2, SX = 0.92, SY = 1.06, SZ = 1.0, HY = 0.2;
  const skull = mesh(shapeHead(new THREE.SphereGeometry(R, 64, 48), R), skin); skull.scale.set(SX, SY, SZ); skull.position.y = HY; headG.add(skull);
  for (const sx of [-1, 1]) { const e = ball(0.035, skin, 0.45, 1, 0.75); e.position.set(sx * 0.18, HY, -0.01); headG.add(e); }
  const nose = ball(0.011, skin, 1.0, 1.1, 0.9); nose.position.set(0, HY - 0.07, 0.19); headG.add(nose);
  const faceTex = canvasTex(512, 512, () => {});
  const face = mesh(shapeHead(new THREE.SphereGeometry(R * 1.004, 64, 48, Math.PI / 2 - 1.1, 2.2, 0.47, 2.3), R * 1.004),
    new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), false, false);
  face.scale.set(SX, SY, SZ); face.position.y = HY; headG.add(face);

  // ---------- 头发: 头顶发壳 + 弧形齐刘海 + 两侧 + 背后长直发 (分段, 会飘) + 蝴蝶结
  const hairCap = mesh(new THREE.SphereGeometry(R * 1.08, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairCap.scale.set(SX * 1.02, SY, SZ * 1.02); hairCap.position.y = HY; hairCap.rotation.x = -0.55; headG.add(hairCap);
  const bangs = new THREE.Group(); bangs.position.y = HY; headG.add(bangs);
  const fringe = mesh(new THREE.SphereGeometry(R * 1.1, 48, 12, Math.PI / 2 - 1.15, 2.3, 0.12, 0.92), hair);
  fringe.scale.set(SX, SY, SZ); bangs.add(fringe);
  const sides = [], curls = [];
  if (E) {
    // 长卷发: 每一绺是一串螺旋排列的小球, 一节一节挂着会摆
    const N = 13;
    for (let i = 0; i < N; i++) {
      const a = Math.PI * (-0.1 + 1.2 * i / (N - 1));            // 从左侧绕到背后再到右侧
      const g0 = new THREE.Group(); g0.position.set(Math.cos(a) * 0.165, HY + 0.07, -Math.sin(a) * 0.15 - 0.02); headG.add(g0);
      let par = g0; const chain = [];
      const len = 9 + (i % 3);
      for (let k = 0; k < len; k++) {
        const p = new THREE.Group(); p.position.y = k ? -0.055 : 0; par.add(p);
        const r_ = 0.037 - k * 0.0016, ph = k * 1.9 + i;
        const b_ = ball(r_, hair, 1.0, 1.15, 1.0); b_.position.set(Math.cos(ph) * 0.016, -0.025, Math.sin(ph) * 0.016); p.add(b_);
        chain.push(p); par = p;
      }
      curls.push({ g0, chain, a, i });
    }
  } else
  for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sx * 0.165, HY + 0.08, 0.0); headG.add(p);
    const s_ = cap(0.045, 0.42, hair); s_.scale.set(0.7, 1, 1.5); s_.position.y = -0.25; p.add(s_); sides.push(p);
  }
  const backHair = []; let parent = headG;
  for (let i = 0; i < (E ? 1 : 4); i++) {
    const p = new THREE.Group(); p.position.set(0, i === 0 ? HY + 0.05 : -0.2, i === 0 ? -0.1 : 0); parent.add(p);
    const seg = cap(0.17 - i * 0.012, 0.08, hair); seg.scale.set(1.05, 1.2, 0.45); seg.position.y = -0.1; p.add(seg);
    backHair.push(p); parent = p;
  }
  if (E) {
    fringe.scale.set(SX * 1.01, SY, SZ * 1.01); fringe.rotation.z = -0.12;   // 斜刘海
    if (hat) { hairCap.scale.multiplyScalar(0.97); hairCap.rotation.x = -0.25; }
    else {
      // 不戴帽子: 头顶也是一圈圈小卷 (球面上撒蓬松的小球), 头顶更蓬
      hairCap.scale.set(SX * 1.05, SY * 1.04, SZ * 1.05);
      const rr = (k) => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
      for (let k = 0; k < 46; k++) {
        const th = 0.15 + rr(k) * 1.25, ph = rr(k + 100) * Math.PI * 2;
        const front = Math.cos(ph) > 0.35 && th > 0.75;          // 留出额头/刘海位置
        if (front) continue;
        const rad = R * 1.1;
        const b_ = ball(0.032 + rr(k + 7) * 0.012, hair);
        b_.position.set(Math.sin(th) * Math.sin(ph) * rad * SX, HY + Math.cos(th) * rad * SY * 1.02, Math.sin(th) * Math.cos(ph) * rad * SZ - 0.01);
        headG.add(b_);
      }
    }
    // 棒球帽: 帽顶 + 半圆帽檐 + 顶扣 + 正面白色小标 + 粉色菱形
    const capG = new THREE.Group(); capG.visible = hat; capG.position.y = HY + 0.025; capG.rotation.x = -0.34; headG.add(capG);
    const capM = std('#f27a9a', { roughness: 0.7, side: THREE.DoubleSide });
    const dome = mesh(new THREE.SphereGeometry(R * 1.13, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), capM); dome.scale.set(SX * 1.03, SY * 1.02, SZ * 1.05); capG.add(dome);
    const rim = mesh(new THREE.TorusGeometry(R * 1.13, 0.011, 8, 48), capM); rim.rotation.x = Math.PI / 2; rim.scale.set(SX * 1.03, SZ * 1.05, 1); capG.add(rim);
    const brim = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.014, 40, 1, false, -Math.PI / 2, Math.PI), capM);
    brim.scale.set(1.0, 1, 1.0); brim.position.set(0, 0.0, 0.13); brim.rotation.x = 0.1; capG.add(brim);
    const btn = ball(0.016, capM); btn.position.y = R * 1.1; capG.add(btn);
    const patch = mesh(new THREE.BoxGeometry(0.075, 0.05, 0.01), white); patch.position.set(0, 0.085, R * 1.1); patch.rotation.x = -0.42; capG.add(patch);
    const dia = mesh(new THREE.BoxGeometry(0.025, 0.025, 0.012), std('#ec5c86')); dia.rotation.z = Math.PI / 4; dia.position.z = 0.004; patch.add(dia);
  }
  const bowG = new THREE.Group(); bowG.visible = !E; bowG.position.set(0.12, HY + 0.2, 0.06); bowG.rotation.set(0.3, 0.4, -0.4); headG.add(bowG);
  for (const sx of [-1, 1]) { const w_ = ball(0.045, bow, 1.3, 0.9, 0.45); w_.position.x = sx * 0.05; w_.rotation.z = sx * 0.4; bowG.add(w_); }
  bowG.add(ball(0.022, bow));
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = cap(0.018, 0.22, hair); s_.position.set(-0.12 + i * 0.06, HY + 0.18, -0.05); headG.add(s_); strands.push(s_); }

  applyProps(root, legs, arms, headG, PR);
  root.traverse(o => { if (o.isMesh && o !== face) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, head: headG,
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.4);
      root.position.y = 0.006 * br;
      torso.scale.set((1 + 0.012 * br) * PR.body, PR.torso, 0.72 * (1 + 0.02 * br) * PR.body);
      st.blink = (t % 3.3) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.8 * Math.sin(t * 0.7);
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      // 重心左右轻轻移动, 一条腿微屈
      const sway = 0.03 * Math.sin(t * 1.2);
      legs[0].hip.rotation.z = sway; legs[1].hip.rotation.z = sway;
      legs[0].knee.rotation.x = 0.06 + 0.04 * Math.sin(t * 1.2); legs[0].hip.rotation.x = -0.03;
      skirt.rotation.z = sway * 0.6; skirt.rotation.y = 0.05 * Math.sin(t * 1.6);
      // 手臂: 自然下垂 / 挥手 / 伸手
      const [L, Rr] = arms;
      if (o.wave) { L.sho.rotation.set(0, 0, -2.6); L.elb.rotation.set(0, 0, -0.5 + 0.45 * Math.sin(t * 8)); }
      else { L.sho.rotation.set(0.05, 0, -0.12 - 0.02 * br); L.elb.rotation.set(-0.25, 0, 0.05); }
      if (o.reach) { Rr.sho.rotation.set(-1.25 + 0.08 * Math.sin(t * 6), 0, 0.25); Rr.elb.rotation.set(-0.15, 0, 0); }
      else { Rr.sho.rotation.set(0.05, 0, 0.12 + 0.02 * br); Rr.elb.rotation.set(-0.25, 0, -0.05); }
      headG.rotation.set(0.04 * Math.sin(t * 0.9), o.headYaw ?? 0.2 * Math.sin(t * 0.8), 0.07 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.4 + 0.15 * Math.sin(t * 3);
      const blow = o.blow ? 1 : 0;
      backHair.forEach((p, i) => { p.rotation.x = (i === 0 ? 0.08 : 0.04) + 0.03 * Math.sin(t * 1.7 - i * 0.6) + blow * (0.25 + 0.12 * Math.sin(t * 12 - i)); });
      sides.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * (0.03 + blow * 0.5) * (1 + 0.5 * Math.sin(t * (blow ? 13 : 1.5) + i)); });
      bangs.rotation.x = blow * (-0.35 + 0.1 * Math.sin(t * 14));
      curls.forEach(({ chain, i }) => chain.forEach((p, k) => {
        p.rotation.x = (k ? 0.02 : 0.12) + 0.035 * Math.sin(t * 1.7 - k * 0.5 + i) + blow * (0.12 + 0.08 * Math.sin(t * 12 - k + i));
        p.rotation.z = 0.03 * Math.sin(t * 1.3 - k * 0.6 + i * 0.7);
      }));
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 男主 (和蓝色 E 款女生是情侣搭配)
// 白T (胸口一颗粉色爱心, 和女生爱心T呼应) + 牛仔长裤 (女生短裤同色) + 小白鞋 (蓝色条纹, 女生是粉色)
// 深棕短发: 头顶蓬松 + 斜刘海 + 短鬓角; 脸型下颌更方, 粗眉. 接口同 makeHuman: update(t, { wave, reach, shock, blow, headYaw })
export function makeGuy({ prop = 'chibi' } = {}) {
  const PR = PROPS[prop];
  const root = new THREE.Group();
  const skin = std('#f0c8ae', { roughness: 0.65 }), hair = std('#3b2721', { roughness: 0.5, side: THREE.DoubleSide });
  const tee = std('#fbfbfd', { roughness: 0.85, side: THREE.DoubleSide }), jeans = std('#7f9fd0', { roughness: 0.9 }), jeansDk = std('#5f82bd', { roughness: 0.9 });
  const white = std('#ffffff'), blue = std('#4f86d6'), pink = std('#f2668e');

  // ---------- 腿: 牛仔长裤 + 小白鞋
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.125, 1.64, 0); root.add(hip);
    hip.add(ball(0.12, jeans));
    hip.add(limb([[0.12, 0], [0.115, -0.3], [0.098, -0.78]], jeans));
    const knee = new THREE.Group(); knee.position.y = -0.78; hip.add(knee);
    knee.add(ball(0.097, jeans));
    knee.add(limb([[0.095, 0], [0.092, -0.4], [0.09, -0.66]], jeans));
    const cuff = mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 32), jeansDk); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.66; knee.add(cuff);
    const sh = ball(0.088, white, 0.98, 0.6, 1.95); sh.position.set(0, -0.72, 0.07); knee.add(sh);
    const sole = ball(0.09, std('#dfe6f2'), 1.0, 0.18, 2.0); sole.position.set(0, -0.765, 0.07); knee.add(sole);
    const stripe = ball(0.034, blue, 0.4, 0.5, 1.4); stripe.position.set(sx * 0.08, -0.715, 0.07); knee.add(stripe);
    legs.push({ hip, knee });
  }
  // ---------- 上身: 宽肩直筒白T + 胸口粉色爱心 + 领口
  const torso = lathe([[0, 1.56], [0.255, 1.56], [0.262, 1.62], [0.25, 1.9], [0.262, 2.12], [0.29, 2.3], [0.285, 2.42], [0.15, 2.5], [0, 2.51]], tee);
  torso.scale.set(1, 1, 0.7); root.add(torso);
  const hem = mesh(new THREE.TorusGeometry(0.258, 0.014, 8, 48), std('#eceff5')); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.7, 1); hem.position.y = 1.575; root.add(hem);
  const neckband = mesh(new THREE.TorusGeometry(0.1, 0.016, 8, 32), std('#e3e7ef')); neckband.rotation.x = Math.PI / 2 - 0.25; neckband.scale.set(1, 0.8, 1); neckband.position.set(0, 2.49, 0.01); root.add(neckband);
  const hs = new THREE.Shape(); hs.moveTo(0, -0.04); hs.bezierCurveTo(-0.055, 0, -0.03, 0.045, 0, 0.022); hs.bezierCurveTo(0.03, 0.045, 0.055, 0, 0, -0.04);
  const heart = mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), pink, false);
  heart.position.set(0.1, 2.25, 0.192); heart.rotation.y = 0.35; root.add(heart);
  const seat = ball(0.23, jeans, 1.15, 0.5, 0.75); seat.position.y = 1.62; root.add(seat);
  const neck = limb([[0.064, 2.68], [0.067, 2.56], [0.08, 2.47]], skin); root.add(neck);

  // ---------- 手臂: 短袖 + 结实一点的手臂 + 手
  const arms = [];
  for (const sx of [-1, 1]) {
    const sho = new THREE.Group(); sho.position.set(sx * 0.3, 2.4, 0); root.add(sho);
    const sl = ball(0.095, tee, 1, 0.85, 1); sl.position.y = -0.02; sho.add(sl);
    sho.add(limb([[0.094, -0.02], [0.09, -0.2], [0.086, -0.24]], tee));
    sho.add(limb([[0.062, -0.02], [0.06, -0.18], [0.048, -0.45]], skin));
    const elb = new THREE.Group(); elb.position.y = -0.45; sho.add(elb);
    elb.add(ball(0.048, skin));
    elb.add(limb([[0.048, 0], [0.051, -0.1], [0.036, -0.38]], skin));
    const hand = ball(0.06, skin, 0.75, 1.2, 0.45); hand.position.y = -0.45; elb.add(hand);
    const th = ball(0.021, skin, 1, 2, 1); th.position.set(0, -0.42, 0.03); th.rotation.x = 0.5; elb.add(th);
    arms.push({ sho, elb });
  }
  // ---------- 头: 方一点的下颌 + 耳朵 + 鼻子 + 脸贴图
  const headG = new THREE.Group(); headG.position.y = 2.59; root.add(headG);
  const R = 0.205, SX = 0.92, SY = 1.06, SZ = 1.0, HY = 0.2;
  const skull = mesh(shapeHead(new THREE.SphereGeometry(R, 64, 48), R, 1), skin); skull.scale.set(SX, SY, SZ); skull.position.y = HY; headG.add(skull);
  for (const sx of [-1, 1]) { const e = ball(0.038, skin, 0.45, 1, 0.75); e.position.set(sx * 0.185, HY, -0.01); headG.add(e); }
  const nose = ball(0.013, skin, 0.9, 1.3, 0.85); nose.position.set(0, HY - 0.07, 0.195); headG.add(nose);
  const faceTex = canvasTex(512, 512, () => {});
  const face = mesh(shapeHead(new THREE.SphereGeometry(R * 1.004, 64, 48, Math.PI / 2 - 1.1, 2.2, 0.47, 2.3), R * 1.004, 1),
    new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), false, false);
  face.scale.set(SX, SY, SZ); face.position.y = HY; headG.add(face);
  // ---------- 短发: 发壳 (前高后低) + 头顶蓬松的几簇 + 斜刘海 + 鬓角
  const hairCap = mesh(new THREE.SphereGeometry(R * 1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), hair);
  hairCap.scale.set(SX * 1.03, SY * 1.03, SZ * 1.04); hairCap.position.y = HY + 0.005; hairCap.rotation.x = -0.4; headG.add(hairCap);
  const tufts = new THREE.Group(); tufts.position.y = HY; headG.add(tufts);
  const TUFT = [[-0.08, 0.19, 0.09, 0.5], [-0.02, 0.205, 0.105, 0.3], [0.045, 0.2, 0.1, 0.1], [0.1, 0.175, 0.07, -0.2],
                [-0.06, 0.215, 0.02, 0.4], [0.02, 0.222, 0.02, 0.1], [0.09, 0.2, -0.02, -0.3], [-0.11, 0.17, -0.05, 0.6], [0, 0.2, -0.08, 0]];
  for (const [x, y, z, rz] of TUFT) { const b_ = ball(0.045, hair, 1.3, 0.55, 1.1); b_.position.set(x, y, z); b_.rotation.set(0.3, 0, rz); tufts.add(b_); }
  const fringe = mesh(new THREE.SphereGeometry(R * 1.09, 40, 10, Math.PI / 2 - 0.95, 1.9, 0.15, 0.6), hair);
  fringe.scale.set(SX, SY, SZ); fringe.position.y = HY; fringe.rotation.z = -0.2; headG.add(fringe);
  for (const sx of [-1, 1]) { const sb = ball(0.028, hair, 0.45, 1.5, 0.9); sb.position.set(sx * 0.176, HY + 0.03, 0.035); headG.add(sb); }
  const strands = [];
  for (let i = 0; i < 4; i++) { const s_ = cap(0.016, 0.12, hair); s_.position.set(-0.08 + i * 0.055, HY + 0.22, 0.02); headG.add(s_); strands.push(s_); }

  applyProps(root, legs, arms, headG, PR);
  root.traverse(o => { if (o.isMesh && o !== face) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, head: headG,
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.2 + 1);
      root.position.y = 0.006 * br;
      torso.scale.set((1 + 0.012 * br) * PR.body, PR.torso, 0.7 * (1 + 0.02 * br) * PR.body);
      st.blink = ((t + 1.4) % 3.7) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.8 * Math.sin(t * 0.6 + 1);
      drawFace(faceTex.userData.g, st, true); faceTex.needsUpdate = true;
      const sway = 0.025 * Math.sin(t * 1.1 + 0.5);
      legs[0].hip.rotation.z = sway; legs[1].hip.rotation.z = sway;
      legs[1].knee.rotation.x = 0.05 + 0.04 * Math.sin(t * 1.1); legs[1].hip.rotation.x = -0.03;
      const [L, Rr] = arms;
      if (o.wave) { Rr.sho.rotation.set(0, 0, 2.6); Rr.elb.rotation.set(0, 0, 0.5 - 0.45 * Math.sin(t * 8)); }
      else { Rr.sho.rotation.set(0.05, 0, 0.1 + 0.02 * br); Rr.elb.rotation.set(-0.2, 0, -0.05); }
      if (o.reach) { L.sho.rotation.set(-1.25 + 0.08 * Math.sin(t * 6), 0, -0.25); L.elb.rotation.set(-0.15, 0, 0); }
      else { L.sho.rotation.set(0.05, 0, -0.1 - 0.02 * br); L.elb.rotation.set(-0.2, 0, 0.05); }
      headG.rotation.set(0.03 * Math.sin(t * 0.8), o.headYaw ?? 0.18 * Math.sin(t * 0.7 + 2), 0.05 * Math.sin(t * 1.0 + 1));
      const blow = o.blow ? 1 : 0;
      tufts.rotation.x = 0.03 * Math.sin(t * 1.6) + blow * (-0.12 + 0.06 * Math.sin(t * 13));
      fringe.rotation.x = blow * (-0.25 + 0.08 * Math.sin(t * 14));
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}
