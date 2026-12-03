// 七只方块狗: 都是用户选的 F 款小狗 (方块身体 + 小骨头花纹 + 格纹蝴蝶结 + 奶黄波点领巾 + 棕项圈),
// 品种只靠 毛色 / 耳朵 / 尾巴 / 脸上花色 区分. makeBreed('golden'|'lab'|'shiba'|'corgi'|'collie'|'husky'|'teddy')
import * as THREE from 'three';
import { rng, canvasTex, std, mesh, box, clamp, lerp } from './lib.js';
import { patTex } from './girl.js';

export const BREEDS = {
  golden: { name: '金毛', fur: '#efb562', dk: '#d8913c', white: '#fff0d2', ear: 'flop', tail: 'feather' },
  lab:    { name: '拉布拉多', fur: '#9a6748', dk: '#7a4c34', white: '#d4a888', ear: 'flop', tail: 'otter', dark: true },
  shiba:  { name: '柴犬', fur: '#eea25a', dk: '#d4803a', white: '#fff6ea', ear: 'prick', tail: 'curl', cheeks: true },
  corgi:  { name: '柯基', fur: '#f29a4c', dk: '#d97c30', white: '#fff6ea', ear: 'big', tail: 'stub', short: true, blaze: true },
  collie: { name: '边牧', fur: '#3b3337', dk: '#262024', white: '#fff6ea', ear: 'semi', tail: 'brush', blaze: true, dark: true, chest: true },
  husky:  { name: '哈士奇', fur: '#8e94a8', dk: '#62687a', white: '#fbfbff', ear: 'prick', tail: 'curl', mask: true, eyes: ['#6cc4ff', '#8a5a2e'] },
  fdog:   { name: '奶杏', fur: '#f6d3a4', dk: '#e6b57e', white: '#fff6ea', ear: 'flop', tail: 'feather' },
  teddy:  { name: '泰迪', fur: '#c98a5a', dk: '#ad6d40', white: '#dfa77c', ear: 'poodle', tail: 'pom', fluffy: true },
};

const BOW_TEX = () => patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']);
const SCARF_TEX = () => patTex('dots', '#fff0b8', ['#ffffff', '#ffc2d6']);

function boneTex(base, seed) {
  const cols = ['#ffffff', '#ffc2d6', '#ffd76a', '#ffffff'];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const bone = (x, y, s, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      const path = () => { g.beginPath(); g.roundRect(-16, -5, 32, 10, 3); for (const [bx, by] of [[-17, -5], [-17, 5], [17, -5], [17, 5]]) { g.moveTo(bx + 6.5, by); g.arc(bx, by, 6.5, 0, 7); } };
      g.strokeStyle = 'rgba(110,70,45,0.8)'; g.lineWidth = 4; path(); g.stroke(); g.fillStyle = c; path(); g.fill(); g.restore();
    };
    let k = 0;
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 128 + 50 + (gy % 2) * 30 + r() * 20, y = gy * 128 + 50 + r() * 30, sc = 1.4 + r() * 0.3, a = (r() - 0.5) * 1.8;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, sc, a, cols[k % 4]);
      k++;
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function bow(tex, s) {
  const g = new THREE.Group(), m = std('#ffffff', { map: tex });
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.24, 4), m); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.11; g.add(w_); }
  g.add(box(0.09, 0.09, 0.09, std('#f08fb2'), 0.03));
  for (const sx of [-1, 1]) { const tl = box(0.05, 0.16, 0.03, m, 0.01); tl.position.set(sx * 0.05, -0.1, 0); tl.rotation.z = sx * 0.3; g.add(tl); }
  g.scale.setScalar(s); return g;
}

// ---------------------------------------------------------------- 脸 (贴图): 眼睛 + 花色
function drawFace(g, B, s) {
  const w = 320, h = 260; g.clearRect(0, 0, w, h);
  if (B.mask) { // 哈士奇: 白色面罩 + 眉心的灰色箭头
    g.fillStyle = B.white; g.beginPath(); g.roundRect(10, 70, 300, 190, 40); g.fill();
    g.fillStyle = B.fur; g.beginPath(); g.moveTo(130, 70); g.lineTo(190, 70); g.lineTo(160, 140); g.closePath(); g.fill();
  }
  if (B.cheeks) { g.fillStyle = B.white; for (const x of [40, 280]) { g.beginPath(); g.roundRect(x - 36, 150, 72, 110, 24); g.fill(); } }
  if (B.blaze) { g.fillStyle = B.white; g.beginPath(); g.moveTo(140, 0); g.lineTo(180, 0); g.lineTo(196, 260); g.lineTo(124, 260); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(246,128,150,0.5)';
  for (const x of [50, 270]) { g.beginPath(); g.roundRect(x - 26, 172, 52, 24, 10); g.fill(); }
  const e = s.expr;
  for (const [ex, side] of [[92, -1], [228, 1]]) {
    const ey = 118, lx = s.look * 7;
    const ink = '#2b1c1c';
    if (B.dark) { g.fillStyle = 'rgba(255,246,234,0.9)'; g.beginPath(); g.roundRect(ex - 36, ey - 42, 72, 84, 18); g.fill(); }
    if (s.blink || e === 'happy') {
      g.strokeStyle = ink; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - 26, ey + 10); g.lineTo(ex, ey - 12); g.lineTo(ex + 26, ey + 10); g.stroke(); continue;
    }
    if (e === 'squint') { // 眯成一条缝, 中间露一点颜色
      g.fillStyle = ink; g.beginPath(); g.roundRect(ex - 32, ey - 6, 64, 16, 6); g.fill();
      if (B.eyes) { g.fillStyle = B.eyes[side < 0 ? 0 : 1]; g.fillRect(ex - 10 + lx, ey - 3, 20, 10); }
      g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - side * 30, ey - 36); g.lineTo(ex + side * 26, ey - 18); g.stroke();
      continue;
    }
    const big = e === 'puppy' || e === 'tear' ? 1.15 : 1;
    const ew = 60 * big, eh = 72 * big;
    g.fillStyle = ink; g.beginPath(); g.roundRect(ex - ew / 2, ey - eh / 2, ew, eh, 14); g.fill();
    if (B.eyes) { g.fillStyle = B.eyes[side < 0 ? 0 : 1]; g.beginPath(); g.roundRect(ex - 22 + lx, ey - 26, 44, 52, 10); g.fill(); g.fillStyle = ink; g.beginPath(); g.roundRect(ex - 10 + lx, ey - 12, 20, 26, 6); g.fill(); }
    g.fillStyle = '#ffffff';
    const hs = e === 'puppy' || e === 'tear' ? 1.35 : 1;
    g.beginPath(); g.roundRect(ex - 22 + lx, ey - 28, 24 * hs, 24 * hs, 5); g.fill();
    g.beginPath(); g.roundRect(ex + 6 + lx, ey + 10, 12 * hs, 12 * hs, 3); g.fill();
    if (e === 'puppy' || e === 'tear') { g.beginPath(); g.roundRect(ex - 14 + lx, ey + 16, 8, 8, 2); g.fill(); }
    if (e === 'side') { // 斜眼: 上眼皮压下来一半
      g.fillStyle = B.mask ? B.white : B.fur; g.fillRect(ex - 34, ey - 44, 68, 44);
      g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.moveTo(ex - 32, ey); g.lineTo(ex + 32, ey); g.stroke();
    }
    if (e === 'tear') { // 眼泪汪汪: 下眼眶蓄满泪 + 滑下来的泪滴
      g.fillStyle = 'rgba(160,215,255,0.9)'; g.beginPath(); g.roundRect(ex - ew / 2 - 2, ey + eh / 2 - 18, ew + 4, 22, 10); g.fill();
      const d = (s.t * 0.9 + (side > 0 ? 0.5 : 0)) % 1;
      g.beginPath(); g.ellipse(ex + side * 22, ey + eh / 2 + 10 + d * 80, 7, 10, 0, 0, 7); g.fill();
    }
    // 眉毛
    g.fillStyle = B.dark ? '#c9a58a' : B.dk;
    g.save(); g.translate(ex, 50);
    if (e === 'puppy' || e === 'tear' || e === 'sad') g.rotate(side * 0.35);
    if (e === 'side' || e === 'grump') g.rotate(-side * 0.3);
    g.beginPath(); g.ellipse(0, 0, 18, 9, 0, 0, 7); g.fill(); g.restore();
  }
}
// 嘴 (贴在嘴套正面): smile / frown / open(嚎叫) / grin(咧嘴)
function drawMouth(g, s) {
  const w = 160, h = 100; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#4a2c2c'; g.lineWidth = 7; g.lineCap = 'round';
  const m = s.mouth;
  if (m === 'open') { g.fillStyle = '#5a2c34'; g.beginPath(); g.ellipse(80, 66, 30, 28 + 4 * Math.sin(s.t * 20), 0, 0, 7); g.fill(); g.fillStyle = '#f2788f'; g.beginPath(); g.ellipse(80, 84, 18, 10, 0, 0, 7); g.fill(); return; }
  if (m === 'frown') { g.beginPath(); g.arc(80, 86, 22, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); return; }
  if (m === 'flat') { g.beginPath(); g.moveTo(58, 66); g.lineTo(102, 66); g.stroke(); return; }
  if (m === 'wobble') { g.beginPath(); g.moveTo(50, 66); for (let x = 50; x <= 110; x += 10) g.lineTo(x, 66 + ((x / 10) % 2 ? 6 : -6)); g.stroke(); return; }
  g.beginPath(); g.arc(64, 52, 16, 0.1 * Math.PI, 0.9 * Math.PI); g.arc(96, 52, 16, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
}

export function makeBreed(key) {
  const B = BREEDS[key];
  const root = new THREE.Group();
  const fur = std(B.fur), dk = std(B.dk), white = std(B.white), pawW = std(B.dark ? '#fff6ea' : B.white), earIn = std('#f7b0a0'), nose = std('#3e2626');
  const legLen = B.short ? 0.16 : 0.34;
  const body = new THREE.Group(); body.position.y = B.short ? -0.18 : 0; root.add(body);   // 整体 (蹲/趴时下沉)
  const bodyPivot = new THREE.Group(); body.add(bodyPivot);
  const boneM = std('#ffffff', { map: boneTex(B.fur, key.length * 13 + 7) });
  const torso = box(0.72, 0.62, 1.1, boneM, 0.1); torso.position.set(0, 0.66, -0.3); bodyPivot.add(torso);
  const belly = box(0.56, 0.12, 0.8, B.dark ? std('#fff6ea') : white, 0.05); belly.position.set(0, 0.36, -0.28); bodyPivot.add(belly);
  if (B.chest) { const ch = box(0.6, 0.4, 0.1, std('#fff6ea'), 0.05); ch.position.set(0, 0.62, 0.26); bodyPivot.add(ch); }
  if (B.fluffy) { // 泰迪: 身上一圈卷毛小方块
    const r = rng(5);
    for (let i = 0; i < 22; i++) { const s_ = 0.16 + r() * 0.08; const c = box(s_, s_, s_, i % 3 ? fur : dk, 0.06); const side = i % 4; c.position.set(side === 0 ? -0.37 : side === 1 ? 0.37 : (r() - 0.5) * 0.6, side < 2 ? 0.45 + r() * 0.4 : 0.98, -0.75 + r() * 0.9); bodyPivot.add(c); }
  }
  const legs = [];
  for (const [sx, z] of [[-1, 0.08], [1, 0.08], [-1, -0.66], [1, -0.66]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.22, 0.48, z); bodyPivot.add(piv);
    const l = box(0.2, legLen, 0.22, B.fluffy ? dk : fur, 0.05); l.position.y = -legLen / 2 + 0.01; piv.add(l);
    const paw = box(0.22, 0.14, 0.26, pawW, 0.05); paw.position.set(0, -legLen - 0.04, 0.02); piv.add(paw);
    legs.push(piv);
  }
  // ---- 尾巴
  const tailPiv = new THREE.Group(); tailPiv.position.set(0, 0.88, -0.84); bodyPivot.add(tailPiv);
  const tailSegs = []; let par = tailPiv;
  const tl = { curl: [5, 0.13, 0.15, 0.4], feather: [5, 0.14, 0.17, 0.05], otter: [5, 0.14, 0.17, 0.03], brush: [6, 0.14, 0.18, 0.06], stub: [1, 0.12, 0.2, 0], pom: [2, 0.1, 0.2, 0.2] }[B.tail];
  for (let i = 0; i < tl[0]; i++) {
    const g_ = new THREE.Group(); g_.position.y = i ? tl[1] : 0; par.add(g_);
    const last = i === tl[0] - 1;
    const wd = B.tail === 'otter' ? tl[2] - i * 0.02 : B.tail === 'pom' && last ? 0.26 : tl[2] - i * 0.01;
    const tipWhite = (B.tail === 'curl' || B.tail === 'brush') && last;
    const s_ = box(wd, tl[1] * 1.1, wd, tipWhite ? std('#fff6ea') : (i % 2 && B.tail === 'feather' ? dk : fur), Math.min(0.05, wd * 0.35)); s_.position.y = tl[1] / 2; g_.add(s_);
    tailSegs.push(g_); par = g_;
  }
  // ---- 头
  const headPiv = new THREE.Group(); headPiv.position.set(0, 0.96, 0.18); bodyPivot.add(headPiv);
  const head = box(0.86, 0.74, 0.7, fur, 0.1); head.position.set(0, 0.3, 0.12); headPiv.add(head);
  const faceTex = canvasTex(320, 260, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.65), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.32, 0.475); headPiv.add(face);
  const muzzle = box(0.4, 0.24, 0.2, B.mask || B.cheeks || B.blaze ? std('#fff6ea') : white, 0.07); muzzle.position.set(0, 0.12, 0.54); headPiv.add(muzzle);
  const nz = box(0.14, 0.09, 0.06, nose, 0.03); nz.position.set(0, 0.22, 0.65); headPiv.add(nz);
  const mouthTex = canvasTex(160, 100, () => {});
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouth.position.set(0, 0.1, 0.645); headPiv.add(mouth);
  const tongue = box(0.12, 0.14, 0.04, std('#f2788f'), 0.03); tongue.position.set(0, -0.02, 0.62); headPiv.add(tongue);
  if (B.fluffy) { const r = rng(9); for (let i = 0; i < 9; i++) { const s_ = 0.2 + r() * 0.08; const c = box(s_, s_, s_, i % 2 ? fur : dk, 0.07); c.position.set(-0.32 + (i % 5) * 0.16, 0.72 + r() * 0.06, -0.1 + Math.floor(i / 5) * 0.3); headPiv.add(c); } }
  // ---- 耳朵
  const ears = [], bowTex = BOW_TEX();
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); headPiv.add(piv);
    let bw;
    if (B.ear === 'flop' || B.ear === 'poodle') {
      piv.position.set(sx * 0.42, 0.62, 0.12);
      if (B.ear === 'poodle') { for (let i = 0; i < 3; i++) { const c = box(0.2, 0.2, 0.26, i % 2 ? fur : dk, 0.08); c.position.set(sx * 0.05, -0.1 - i * 0.16, 0); piv.add(c); } }
      else { const e = box(0.12, 0.42, 0.3, dk, 0.05); e.position.set(sx * 0.04, -0.18, 0); piv.add(e); const ei = box(0.04, 0.3, 0.2, earIn, 0.02); ei.position.set(-sx * 0.03, -0.18, 0); piv.add(ei); }
      bw = bow(bowTex, 0.85); bw.position.set(sx * 0.06, -0.02, 0.17);
    } else {
      const big = B.ear === 'big' ? 1.35 : 1;
      piv.position.set(sx * 0.27, 0.64, 0.1);
      const cone = mesh(new THREE.ConeGeometry(0.17 * big, 0.36 * big, 4), B.ear === 'semi' ? fur : fur); cone.rotation.y = Math.PI / 4; cone.scale.z = 0.55; cone.position.y = 0.17 * big; piv.add(cone);
      const inn = mesh(new THREE.ConeGeometry(0.1 * big, 0.24 * big, 4), earIn); inn.rotation.y = Math.PI / 4; inn.scale.z = 0.3; inn.position.set(0, 0.13 * big, 0.06); piv.add(inn);
      if (B.ear === 'semi') { const tip = box(0.12, 0.1, 0.08, dk, 0.03); tip.position.set(0, 0.3, 0.07); tip.rotation.x = 0.9; piv.add(tip); cone.scale.y = 0.85; }
      bw = bow(bowTex, 0.7); bw.position.set(sx * 0.02, 0.05, 0.12);
    }
    piv.add(bw); ears.push(piv);
  }
  // ---- 项圈 + 爱心牌 + 波点领巾
  const collar = box(0.78, 0.08, 0.6, std('#8a5a42'), 0.03); collar.position.set(0, 0.92, 0.12); bodyPivot.add(collar);
  const tag = mesh(new THREE.ShapeGeometry((() => { const p = new THREE.Shape(); p.moveTo(0, -0.06); p.bezierCurveTo(-0.1, 0.0, -0.06, 0.08, 0, 0.03); p.bezierCurveTo(0.06, 0.08, 0.1, 0.0, 0, -0.06); return p; })()), std('#ff8fab', { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 }));
  tag.position.set(0.2, 0.84, 0.6); bodyPivot.add(tag);
  const bandana = mesh(new THREE.ConeGeometry(0.5, 0.55, 3), std('#ffffff', { map: SCARF_TEX(), emissive: new THREE.Color('#fff0b8'), emissiveIntensity: 0.15 }));
  bandana.scale.z = 0.22; bandana.rotation.set(Math.PI, 0, 0); bandana.position.set(0, 0.66, 0.5); bodyPivot.add(bandana);
  // 嘴里叼的东西挂点
  const mouthSlot = new THREE.Group(); mouthSlot.position.set(0, 0.04, 0.72); headPiv.add(mouthSlot);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, expr: 'normal', look: 0, mouth: 'smile', t: 0 };
  return {
    root, B, headPiv, bodyPivot, ears, mouthSlot, legs,
    // o: { pose:'stand'|'sit'|'lie'|'crouch', walk, run, hop, wag(0..2), tuck, earsBack, expr, mouth, tongue, headYaw, headPitch, headTilt, look, tremble, howl }
    update(t, o = {}) {
      const pose = o.pose || 'stand';
      st.t = t;
      const run = o.run ? 1 : 0, walk = o.walk || run ? 1 : 0;
      const sp = run ? 14 : 9;
      const hop = o.hop ? Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.35 : 0;
      const gal = run ? Math.abs(Math.sin(t * sp)) * 0.12 : 0;
      const trem = o.tremble ? 0.025 * Math.sin(t * 70) : 0;
      body.position.y = (B.short ? -0.18 : 0) + (pose === 'lie' ? -0.28 : pose === 'crouch' ? -0.18 : 0);
      bodyPivot.position.set(trem, hop + gal + 0.015 * Math.sin(t * 3.2), 0);
      // 坐: 身体后仰, 前腿竖直, 后腿收起
      const sit = pose === 'sit' ? 1 : 0;
      bodyPivot.rotation.set(-0.5 * sit + (pose === 'crouch' ? 0.08 : 0) + (run ? 0.06 * Math.sin(t * sp) : 0), 0, 0);
      bodyPivot.position.y += sit * 0.12; bodyPivot.position.z = -sit * 0.15;
      torso.scale.y = 1 + 0.03 * Math.sin(t * (o.tremble ? 9 : 3.2));
      const wk = walk ? Math.sin(t * sp) * (run ? 0.8 : 0.5) : 0;
      legs.forEach((l, i) => {
        const front = i < 2;
        let a = (i === 0 || i === 3 ? 1 : -1) * wk + (o.hop ? -0.3 * Math.sin(t * Math.PI * 1.8) : 0);
        if (sit) a = front ? 0.5 : -1.2;
        if (pose === 'lie') a = front ? -1.35 : 1.35;
        if (pose === 'crouch') a = front ? -0.5 : 0.6;
        // 搭爪: paw = 右前爪 (0..1 抬起前伸), pawL = 左前爪
        const pw = i === 1 ? (o.paw || 0) : i === 0 ? (o.pawL || 0) : 0;
        if (pw) { a = lerp(a, (sit ? 0.5 : 0) - 1.75 - (o.pawReach || 0), pw); }
        l.rotation.x = a;
      });
      const wagAmp = o.tuck ? 0.05 : (o.wag ?? 1) * 0.6, wagSp = (o.wag ?? 1) > 1.3 ? 22 : 12;
      const tailUp = { curl: -0.5, feather: 1.9, otter: 1.7, brush: 2.4, stub: -0.9, pom: -0.6 }[B.tail];
      tailPiv.rotation.set(o.tuck ? 2.7 : tailUp - (sit ? 0.5 : 0), 0, wagAmp * Math.sin(t * wagSp));
      tailSegs.forEach((s_, i) => { if (i) { s_.rotation.x = B.tail === 'curl' ? (o.tuck ? 0.1 : 0.55) : (o.tuck ? 0.05 : -0.12); s_.rotation.z = wagAmp * 0.25 * Math.sin(t * wagSp - i * 0.6); } });
      headPiv.rotation.set((o.headPitch ?? 0) + (sit ? 0.5 : 0) + (o.howl ? -0.9 : 0) + 0.04 * Math.sin(t * 2), o.headYaw ?? 0.2 * Math.sin(t * 0.9), (o.headTilt ?? 0) + 0.08 * Math.sin(t * 1.3));
      const back_ = o.earsBack ? 1 : 0;
      ears.forEach((e, i) => {
        const sx = i ? 1 : -1;
        if (B.ear === 'flop' || B.ear === 'poodle') { e.rotation.set(-0.5 * back_ + 0.05 * Math.sin(t * 3 + i), 0, -sx * (0.08 + 0.1 * Math.sin(t * 5 + i) + hop * 0.8 + (run ? 0.5 + 0.4 * Math.sin(t * sp + i) : 0)) * (1 - 0.6 * back_)); }
        else { e.rotation.set(-1.1 * back_ + 0.06 * Math.sin(t * 3 + i), 0, sx * (-0.12 - 0.8 * back_ - 0.05 * Math.sin(t * 4 + i) - (Math.sin(t * 1.7 + i * 2) > 0.97 ? 0.25 : 0))); }
      });
      tongue.visible = o.tongue ?? (st.expr === 'happy');
      tongue.position.y = -0.02 - 0.02 * Math.abs(Math.sin(t * 8));
      bandana.rotation.z = 0.06 * Math.sin(t * 4) + (run ? 0.15 * Math.sin(t * sp) : 0); tag.rotation.z = 0.3 * Math.sin(t * 5);
      st.expr = o.expr || 'normal'; st.blink = (t % 3.1) < 0.12 && st.expr !== 'squint'; st.look = o.look ?? 0.5 * Math.sin(t * 0.7);
      st.mouth = o.mouth || (o.howl ? 'open' : 'smile');
      drawFace(faceTex.userData.g, B, st); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}
