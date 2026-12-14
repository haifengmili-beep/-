// 《时差》人物: 女儿 (参考用户照片: 棕色短发 + 粉色遮阳帽 + 浅紫拉链外套 + 白T恤) 和 妈妈 (短卷发, 头发会慢慢变白)
import * as THREE from 'three';
import { clamp, smooth, lerp, rng, canvasTex, std, rbox, mesh, box } from './lib.js';

// ------------------------------------------------------------------ 脸 (画在头正面的贴图上)
function drawFace(g, s, mom, skin) {
  g.clearRect(0, 0, 300, 280);
  g.fillStyle = mom ? 'rgba(214,118,112,0.30)' : 'rgba(238,128,138,0.38)';
  for (const x of [58, 242]) { g.beginPath(); g.ellipse(x, 190, 28, 13, 0, 0, 7); g.fill(); }
  const ey = 138, ink = '#2a1a1a';
  const eyes = s.blink && (s.eyes === 'open' || s.eyes === 'wide' || s.eyes === 'down') ? 'closed' : s.eyes;
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    g.strokeStyle = ink; g.lineCap = 'round';
    if (eyes === 'closed') {
      g.lineWidth = 6; g.beginPath(); g.arc(ex, ey - 6, 22, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
    } else if (eyes === 'smile') {
      g.lineWidth = 6; g.beginPath(); g.arc(ex, ey + 14, 22, 1.18 * Math.PI, 1.82 * Math.PI); g.stroke();
    } else {
      const k = eyes === 'wide' ? 1.14 : 1, rx = (mom ? 21 : 24) * k, ry = (mom ? 21 : 27) * k;
      const lx = s.look * 6, ly = s.lookY * 5 + (eyes === 'down' ? 7 : 0);
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 7); g.clip();
      g.fillStyle = mom ? '#3d2a22' : '#55301f'; g.beginPath(); g.ellipse(ex + lx, ey + 3 + ly, rx * 0.78, ry * 0.86, 0, 0, 7); g.fill();
      g.fillStyle = '#160e0e'; g.beginPath(); g.ellipse(ex + lx, ey + 5 + ly, rx * 0.38, ry * 0.44, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 7 + lx, ey - 7 + ly, 6.5, 8, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 8 + lx, ey + 12 + ly, 3.2, 0, 7); g.fill();
      if (s.tears > 0.05) { g.fillStyle = `rgba(190,225,255,${0.45 * s.tears})`; g.fillRect(ex - rx, ey + ry * 0.35, rx * 2, ry); }
      g.restore();
      if (eyes === 'down' || eyes === 'half') {   // 眼皮垂下
        const cut = ey - ry + ry * (eyes === 'down' ? 1.05 : 0.75);
        g.fillStyle = skin; g.fillRect(ex - rx - 5, ey - ry - 8, rx * 2 + 10, cut - (ey - ry - 8));
        g.lineWidth = 5.5; g.beginPath(); g.moveTo(ex - rx, cut + 2); g.quadraticCurveTo(ex, cut - 3, ex + rx, cut + 2); g.stroke();
      } else {
        g.lineWidth = 5.5; g.beginPath(); g.ellipse(ex, ey, rx + 1, ry + 1, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
      }
      if (!mom) { g.lineWidth = 4; g.beginPath(); g.moveTo(ex + sx * (rx - 2), ey - ry * 0.55); g.lineTo(ex + sx * (rx + 10), ey - ry * 0.85); g.stroke(); }
    }
    if (mom) {   // 鱼尾纹 + 眼袋
      g.strokeStyle = 'rgba(120,70,50,0.45)'; g.lineWidth = 2.5;
      for (const dy of [-6, 4]) { g.beginPath(); g.moveTo(ex + sx * 30, ey + dy); g.lineTo(ex + sx * 42, ey + dy * 1.6); g.stroke(); }
      g.beginPath(); g.arc(ex, ey + 18, 18, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    }
    if (s.tears > 0.02) {   // 眼泪
      const L = 95 * s.tears;
      g.fillStyle = 'rgba(160,210,250,0.85)';
      g.beginPath(); g.roundRect(ex + sx * 8 - 3.5, ey + 22, 7, L, 3.5); g.fill();
      g.beginPath(); g.arc(ex + sx * 8, ey + 24 + L, 6, 0, 7); g.fill();
    }
  }
  // 眉毛
  g.strokeStyle = mom ? s.browCol : '#4e2e1e'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const inner = ex - sx * 22, outer = ex + sx * 22;
    const yi = s.brow === 'sad' ? 64 : s.brow === 'up' ? 60 : 76, yo = s.brow === 'sad' ? 80 : s.brow === 'up' ? 64 : 76;
    g.beginPath(); g.moveTo(inner, yi); g.quadraticCurveTo(ex, Math.min(yi, yo) - 7, outer, yo); g.stroke();
  }
  if (mom) {   // 法令纹 + 抬头纹
    g.strokeStyle = 'rgba(120,70,50,0.35)'; g.lineWidth = 3;
    g.beginPath(); g.arc(112, 196, 22, 0.7 * Math.PI, 1.05 * Math.PI); g.stroke();
    g.beginPath(); g.arc(188, 196, 22, -0.05 * Math.PI, 0.3 * Math.PI); g.stroke();
    for (const y of [30, 42]) { g.beginPath(); g.moveTo(110, y); g.quadraticCurveTo(150, y - 5, 190, y); g.stroke(); }
  }
  // 嘴
  const lip = mom ? '#b0605e' : '#cc5868';
  g.strokeStyle = lip; g.fillStyle = lip; g.lineWidth = 6; g.lineCap = 'round';
  const m = s.mouth;
  if (m === 'smile') { g.beginPath(); g.arc(150, 196, 24, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke(); }
  else if (m === 'big') { g.beginPath(); g.moveTo(124, 208); g.quadraticCurveTo(150, 246, 176, 208); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(132, 208, 36, 6); }
  else if (m === 'flat') { g.beginPath(); g.moveTo(134, 216); g.lineTo(166, 216); g.stroke(); }
  else if (m === 'sad') { g.beginPath(); g.arc(150, 236, 20, 1.22 * Math.PI, 1.78 * Math.PI); g.stroke(); }
  else if (m === 'o') { g.beginPath(); g.ellipse(150, 218, 10, 13, 0, 0, 7); g.fill(); }
  else if (m === 'talk') {
    const o = s.talkOpen;
    g.beginPath(); g.ellipse(150, 214, 16 + 4 * o, 3 + 13 * o, 0, 0, 7); g.fill();
    if (o > 0.4) { g.fillStyle = '#fff'; g.fillRect(140, 204 - 8 * o + 6, 20, 4); }
  }
  else if (m === 'tremble') { g.beginPath(); g.moveTo(132, 220); for (let i = 0; i <= 8; i++) g.lineTo(132 + i * 4.5, 218 + (i % 2 ? -3 : 3)); g.stroke(); }
}

// ------------------------------------------------------------------ 衣服花纹
const floralTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8e4b63'; g.fillRect(0, 0, w, h);
  const r = rng(17), cols = ['#f3d9df', '#f6c66b', '#f1a1ac'];
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, c = cols[i % 3], s = 6 + r() * 5;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      g.fillStyle = c;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(x + dx + Math.cos(a) * s, y + dy + Math.sin(a) * s, s * 0.62, 0, 7); g.fill(); }
      g.fillStyle = '#fff3c2'; g.beginPath(); g.arc(x + dx, y + dy, s * 0.45, 0, 7); g.fill();
    }
  }
  g.fillStyle = '#6f9a62'; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 6, 3, r() * 3, 0, 7); g.fill(); }
});
floralTex.wrapS = floralTex.wrapT = THREE.RepeatWrapping; floralTex.repeat.set(1.5, 1.5);
const fleeceTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#b79bcc'; g.fillRect(0, 0, w, h);
  const r = rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(80,50,100,0.08)'; g.fillRect(r() * w, r() * h, 2, 2); }
});
fleeceTex.wrapS = fleeceTex.wrapT = THREE.RepeatWrapping;

const HAIR_DARK = new THREE.Color('#2e2420'), HAIR_WHITE = new THREE.Color('#e9e7e4');

// ------------------------------------------------------------------ 道具: 手机 / 行李箱 / 辣酱
export function makePhone() {
  const g = new THREE.Group();
  const b = box(0.2, 0.38, 0.035, '#2a2a33', 0.03); g.add(b);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.34), new THREE.MeshBasicMaterial({ color: '#cfe6ff' }));
  scr.position.z = 0.019; g.add(scr);
  g.userData.screen = scr;
  return g;
}
export function makeSuitcase() {
  const g = new THREE.Group();
  const shell = std('#e7887f'), dk = std('#c76b66'), grey = std('#55525c');
  const body = box(0.78, 1.0, 0.2, shell, 0.06); body.position.set(0, 0.6, -0.1); g.add(body);
  const lidPiv = new THREE.Group(); lidPiv.position.set(0, 0.1, 0.0); g.add(lidPiv);    // 盖子 (底边铰链)
  const lid = box(0.78, 1.0, 0.16, shell, 0.06); lid.position.set(0, 0.5, 0.08); lidPiv.add(lid);
  for (const x of [-0.2, 0.2]) { const r_ = box(0.05, 0.98, 0.04, dk, 0.02); r_.position.set(x, 0.5, 0.16); lidPiv.add(r_); }
  const inner = box(0.7, 0.92, 0.02, std('#f4e9dd'), 0.01); inner.position.set(0, 0.6, 0.005); g.add(inner);
  const handleG = new THREE.Group(); g.add(handleG);
  const handle = box(0.32, 0.06, 0.06, grey, 0.02); handle.position.set(0, 1.45, -0.1); handleG.add(handle);
  for (const x of [-0.12, 0.12]) { const p = box(0.035, 0.42, 0.035, grey, 0.01); p.position.set(x, 1.24, -0.1); handleG.add(p); }
  for (const x of [-0.3, 0.3]) { const w = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), grey); w.rotation.z = Math.PI / 2; w.position.set(x, 0.06, -0.1); g.add(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root: g, lidPiv, handleG };
}
export function makeJar() {
  const g = new THREE.Group();
  const b = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 16), std('#b8322a', { roughness: 0.35 })); b.position.y = 0.085; g.add(b);
  const lab = mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.08, 16), std('#f4d36b')); lab.position.y = 0.08; g.add(lab);
  const cap = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16), std('#d9a12b', { metalness: 0.4, roughness: 0.4 })); cap.position.y = 0.19; g.add(cap);
  return g;
}

// ------------------------------------------------------------------ 人物骨架
// kind: 'daughter' | 'mom'
export function makeWoman(kind) {
  const mom = kind === 'mom';
  const skinC = mom ? '#ecc3a4' : '#f2cbb0';
  const skin = std(skinC), pants = std(mom ? '#4b4458' : '#5c5b68'), shoeM = std(mom ? '#3b3236' : '#f2f0ee');
  const top = mom ? std('#ffffff', { map: floralTex }) : std('#ffffff', { map: fleeceTex });
  const root = new THREE.Group();
  const extras = {};
  const hips = new THREE.Group(); hips.position.y = 1.04; root.add(hips);
  // 腿: 髋 -> 膝
  const legs = [], knees = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.16, 0, 0); hips.add(lp);
    const th = box(0.23, 0.56, 0.25, pants, 0.06); th.position.y = -0.26; lp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.52; lp.add(kn);
    const sh = box(0.21, 0.48, 0.23, pants, 0.06); sh.position.y = -0.22; kn.add(sh);
    const shoe = box(0.25, 0.12, 0.36, shoeM, 0.05); shoe.position.set(0, -0.46, 0.05); kn.add(shoe);
    legs.push(lp); knees.push(kn);
  }
  // 上身 (以髋为轴, 可弯腰)
  const torsoPiv = new THREE.Group(); hips.add(torsoPiv);
  const pelvis = box(0.66, 0.3, 0.42, pants, 0.08); pelvis.position.y = 0.05; torsoPiv.add(pelvis);
  const torso = box(0.76, mom ? 0.9 : 0.98, 0.46, top, 0.12); torso.position.y = mom ? 0.5 : 0.46; torsoPiv.add(torso);
  if (!mom) {
    const tee = box(0.3, 0.86, 0.02, std('#f7f6f3'), 0.01); tee.position.set(0, 0.48, 0.232); torsoPiv.add(tee);
    const coll = box(0.34, 0.12, 0.05, std('#f7f6f3'), 0.02); coll.position.set(0, 0.93, 0.2); torsoPiv.add(coll);
    for (const sx of [-1, 1]) {
      const z = box(0.025, 0.86, 0.025, std('#8f76a6'), 0.008); z.position.set(sx * 0.16, 0.48, 0.24); torsoPiv.add(z);
      const strap = box(0.09, 0.82, 0.05, std('#24222a'), 0.02); strap.position.set(sx * 0.27, 0.5, 0.245); torsoPiv.add(strap);
      (extras.straps = extras.straps || []).push(strap);
    }
    const pack = box(0.6, 0.68, 0.24, std('#2c2a33'), 0.07); pack.position.set(0, 0.5, -0.34); torsoPiv.add(pack);
    extras.pack = pack;
  } else {
    const coll = box(0.38, 0.1, 0.06, std('#f3e6ea'), 0.02); coll.position.set(0, 0.92, 0.21); torsoPiv.add(coll);
    for (let i = 0; i < 3; i++) { const b = box(0.04, 0.04, 0.02, std('#f3e6ea'), 0.01); b.position.set(0, 0.75 - i * 0.18, 0.235); torsoPiv.add(b); }
  }
  // 手臂: 肩 -> 肘
  const shoulders = [], elbows = [], hands = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(sx * 0.47, 0.86, 0); torsoPiv.add(sp);
    const ua = box(0.18, 0.48, 0.2, top, 0.07); ua.position.y = -0.22; sp.add(ua);
    const el = new THREE.Group(); el.position.y = -0.46; sp.add(el);
    const fa = box(0.16, 0.42, 0.18, top, 0.06); fa.position.y = -0.2; el.add(fa);
    const hd = new THREE.Group(); hd.position.y = -0.46; el.add(hd);
    const hm = box(0.15, 0.16, 0.17, skin, 0.06); hd.add(hm);
    shoulders.push(sp); elbows.push(el); hands.push(hd);
  }
  // 头
  const neck = box(0.18, 0.14, 0.17, skin, 0.04); neck.position.y = 0.98; torsoPiv.add(neck);
  const headPiv = new THREE.Group(); headPiv.position.y = 1.02; torsoPiv.add(headPiv);
  const head = box(0.8, 0.8, 0.74, skin, 0.12); head.position.y = 0.4; headPiv.add(head);
  for (const sx of [-1, 1]) { const ear = box(0.08, 0.18, 0.12, skin, 0.03); ear.position.set(sx * 0.41, 0.4, 0); headPiv.add(ear); }
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.69), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.38, 0.373); headPiv.add(face);
  const hairMats = [];
  if (!mom) {   // 棕色波波头 + 侧分刘海 + 粉色遮阳帽
    const hair = std('#6a4029'), hairHi = std('#8a5a3c');
    const t = box(0.88, 0.22, 0.8, hair, 0.08); t.position.y = 0.8; headPiv.add(t);
    const back = box(0.9, 0.72, 0.2, hair, 0.08); back.position.set(0, 0.46, -0.32); headPiv.add(back);
    for (const sx of [-1, 1]) {
      const s_ = box(0.13, 0.62, 0.64, hair, 0.06); s_.position.set(sx * 0.45, 0.47, -0.04); headPiv.add(s_);
      const tip = box(0.15, 0.14, 0.3, hairHi, 0.05); tip.position.set(sx * 0.46, 0.16, 0.12); tip.rotation.x = 0.3; headPiv.add(tip);
    }
    for (let i = 0; i < 4; i++) { const b = box(0.24, 0.16, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.3 + i * 0.2, 0.71 - i * 0.025, 0.37); b.rotation.z = -0.35; headPiv.add(b); }
    const hat = new THREE.Group(); hat.position.set(0, 0.78, 0.02); hat.rotation.set(0.08, 0, -0.06); headPiv.add(hat);
    const hatM = std('#efc8c8', { roughness: 0.95 });
    const crown = mesh(new THREE.CylinderGeometry(0.43, 0.48, 0.26, 28), hatM); crown.position.y = 0.13; hat.add(crown);
    const brim = mesh(new THREE.CylinderGeometry(0.56, 0.86, 0.14, 36, 1, true), std('#e9bcbd', { roughness: 0.95, side: THREE.DoubleSide })); brim.position.y = -0.03; hat.add(brim);
    const band = mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.06, 28), std('#e2abad')); band.position.y = 0.03; hat.add(band);
    for (const sx of [-1, 1]) { const st = box(0.025, 0.5, 0.025, std('#bdbcc4'), 0.01); st.position.set(sx * 0.36, -0.02, 0.18); st.rotation.z = sx * 0.25; st.rotation.x = 0.5; hat.add(st); }
    extras.hat = hat;
  } else {      // 短卷发 (颜色随 gray 变白)
    const r = rng(33);
    const mk = (w, h, d, x, y, z) => { const m_ = std('#2e2420', { roughness: 0.95 }); const b = box(w, h, d, m_, 0.06); b.position.set(x, y, z); headPiv.add(b); hairMats.push({ m: m_, k: r() }); };
    mk(0.88, 0.24, 0.8, 0, 0.8, 0);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) mk(0.22, 0.2, 0.22, -0.36 + i * 0.18, 0.92 + (r() - 0.5) * 0.05, -0.3 + j * 0.2);
    for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) mk(0.16, 0.22, 0.22, sx * 0.44, 0.7 - (j % 2) * 0.16, -0.28 + j * 0.16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mk(0.24, 0.22, 0.14, -0.33 + i * 0.22, 0.7 - j * 0.22, -0.36);
    for (let i = 0; i < 4; i++) mk(0.22, 0.14, 0.1, -0.3 + i * 0.2, 0.74 + (i % 2) * 0.03, 0.36);
  }
  const props = {};
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const st = { eyes: 'open', mouth: 'smile', brow: 'normal', tears: 0, look: 0, lookY: 0, blink: false, talkOpen: 0, browCol: '#3a2c26' };
  const v = new THREE.Vector3();
  const api = {
    root, hips, torsoPiv, headPiv, hands, shoulders, elbows, extras, props, kind,
    handWorld(i, out = new THREE.Vector3()) { root.updateMatrixWorld(true); return hands[i].getWorldPosition(out); },
    // o: walk, walkHz, sit, stoop, arms:[L,R] 姿势名 或 {x,z,e}, yaw/pitch/tilt (头), eyes, mouth, brow, tears, look, talk, gray
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.0) * 0.012;
      const walk = o.walk || 0, hz = o.walkHz || 1.6, ph = t * hz * Math.PI * 2;
      const sit = o.sit || 0, stoop = o.stoop || 0;
      hips.position.y = lerp(1.04, 0.56, sit) + walk * 0.03 * Math.abs(Math.sin(ph));
      legs.forEach((l, i) => {
        const sw = walk * 0.42 * Math.sin(ph + i * Math.PI);
        l.rotation.x = -Math.PI / 2 * sit + sw + (o.kneel || 0) * (i ? -1.2 : 0.1);
        knees[i].rotation.x = Math.PI / 2 * sit + walk * 0.5 * Math.max(0, Math.sin(ph + i * Math.PI + 1.2)) + (o.kneel || 0) * (i ? 1.2 : 1.5);
      });
      torsoPiv.rotation.set(0.28 * stoop + (o.lean || 0) + br * 0.5, o.twist || 0, walk * 0.03 * Math.sin(ph));
      torsoPiv.scale.set(1 + br, 1 - br * 0.5, 1 + br);
      headPiv.rotation.set((o.pitch || 0) - 0.18 * stoop + 0.03 * Math.sin(t * 1.3), (o.yaw || 0) + 0.06 * Math.sin(t * 0.7), (o.tilt || 0) + 0.03 * Math.sin(t * 1.1));
      // 手臂
      const arms = o.arms || ['rest', 'rest'];
      arms.forEach((a, i) => {
        const sx = i ? 1 : -1;
        let x = 0.04 * Math.sin(t * 2.0), z = -sx * 0.06, e = -0.12, y = 0;
        if (walk && a === 'rest') { x = -walk * 0.35 * Math.sin(ph + i * Math.PI); e = -0.25; }
        const P = typeof a === 'object' ? a : ({
          rest: null,
          phone: { x: -0.95, z: sx * 0.25, e: -1.05 },             // 举手机视频 (手在脸前)
          phoneLow: { x: -0.55, z: sx * 0.18, e: -1.3 },
          ear: { x: -0.35, z: -sx * 0.55, e: -2.5 },               // 贴耳
          reach: { x: -1.2, z: -sx * 0.1, e: -0.2 },
          hug: { x: -1.35, z: sx * 0.62, e: -1.15, y: 0 },
          wave: { x: -0.2, z: -sx * 2.5, e: -0.4 },
          table: { x: -0.85, z: sx * 0.12, e: -0.75 },              // 手放在桌上
          type: { x: -0.7, z: sx * 0.1, e: -0.95 },
          lap: { x: -0.35, z: sx * 0.2, e: -1.2 },
          back: { x: 0.6, z: -sx * 0.3, e: -0.8 },                // 扶腰
          drag: { x: 0.45, z: -sx * 0.18, e: -0.1 },                // 往后拖箱子
          wipe: { x: -0.85, z: sx * 0.45, e: -2.35 },               // 擦眼泪
          mouth: { x: -0.95, z: sx * 0.3, e: -2.25 },               // 捂嘴
          down: { x: -0.95, z: sx * 0.1, e: -0.4 },                 // 向下放东西
        })[a];
        if (P) { x = P.x + (P.jx || 0.03) * Math.sin(t * 2 + i); z = P.z; e = P.e; y = P.y || 0; }
        shoulders[i].rotation.set(x, y, -z);
        elbows[i].rotation.set(e, 0, 0);
      });
      // 脸
      st.eyes = o.eyes || 'open'; st.mouth = o.mouth || 'smile'; st.brow = o.brow || 'normal';
      st.tears = o.tears || 0; st.look = o.look ?? 0.3 * Math.sin(t * 0.5); st.lookY = o.lookY || 0;
      st.blink = (t % 3.1) < 0.13;
      if (o.talk) { st.mouth = 'talk'; st.talkOpen = clamp(0.5 + 0.5 * Math.sin(t * 17) * Math.sin(t * 6.3 + 1)); }
      if (mom) {
        const gr = clamp(o.gray ?? 0.2);
        hairMats.forEach(({ m, k }) => { const u = clamp(gr * 1.35 - k * 0.35); m.color.copy(HAIR_DARK).lerp(HAIR_WHITE, u); });
        st.browCol = '#' + HAIR_DARK.clone().lerp(HAIR_WHITE, gr * 0.8).getHexString();
      }
      drawFace(faceTex.userData.g, st, mom, skinC); faceTex.needsUpdate = true;
    },
  };
  return api;
}
