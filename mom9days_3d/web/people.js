// 妈妈 / 小时候的妈妈 / 外婆: 带手肘、膝盖关节和眼泪的角色 (来自 mom_tears_3d/web/lib.js 的 makePerson)
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex, std, mesh, box } from './lib.js';

// ------------------------------------------------------------------ 人物: 女生 (妈妈) / 外婆 — 表情 + 眼泪 + 手肘关节
// 脸贴图 600x560 (坐标按 300x280 设计, 放大 2 倍画, 特写也清楚)
function drawPersonFace(g, s) {
  const S = 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 560); g.setTransform(S, 0, 0, S, 0, 0);
  const elder = s.elder, male = s.male, m = s.mood || 'smile', k0 = elder ? 0.78 : male ? 0.82 : 1;
  const red = clamp(s.red || 0);
  // 腮红 (哭的时候更红)
  g.fillStyle = male ? `rgba(225,120,110,${m === 'angry' ? 0.6 : 0.25})` : `rgba(240,110,135,${0.45 + 0.3 * red})`;
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 192, 30, 15, 0, 0, 7); g.fill(); }
  if (elder) {   // 皱纹: 眼角鱼尾纹 + 法令纹
    g.strokeStyle = 'rgba(150,95,85,0.55)'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (const [ex, sx] of [[95, -1], [205, 1]]) for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(ex + sx * 36, 138 + i * 9); g.lineTo(ex + sx * 50, 132 + i * 13); g.stroke();
    }
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(150 + sx * 42, 205, 26, sx < 0 ? 0.6 * Math.PI : 0.1 * Math.PI, sx < 0 ? 0.9 * Math.PI : 0.4 * Math.PI); g.stroke(); }
  }
  const brow = { laugh: -0.2, smile: 0, sad: 1, cry: 1.3, fake: 0.7, sleep: 0.2, shock: -0.6, angry: 0 }[m] ?? 0;
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    // 眼眶红
    if (red > 0) { g.fillStyle = `rgba(235,105,125,${0.35 * red})`; g.beginPath(); g.ellipse(ex, ey + 8, 40 * k0, 46 * k0, 0, 0, 7); g.fill(); }
    const closed = s.blink || m === 'sleep' || m === 'cry' || m === 'laugh';
    if (closed) {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      if (m === 'laugh') { g.beginPath(); g.arc(ex, ey + 12, 26 * k0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
      else if (m === 'cry') {   // 紧闭: 弯向上的线 + 挤出的皱
        g.beginPath(); g.arc(ex, ey + 22, 26 * k0, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(ex - sx * 30, ey + 16); g.lineTo(ex - sx * 40, ey + 8); g.stroke();
      } else { g.beginPath(); g.arc(ex, ey - 6, 26 * k0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    } else {
      const k = (m === 'shock' ? 1.15 : 1) * k0, lx = s.look * 5, ly = (s.lookY || 0) * 6;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
      g.fillStyle = elder ? '#5a3b30' : '#7a4a3a'; g.beginPath(); g.ellipse(ex + lx, ey + 4 + ly, 24 * k, 32 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6 + ly, 14 * k, 19 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(ex - 9 * k + lx, ey - 10 + ly, 9 * k, 11 * k, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 10 * k + lx, ey + 18 + ly, 4.5 * k, 0, 7); g.fill();
      const wet = Math.max(m === 'fake' || m === 'sad' ? 0.6 : 0, clamp(s.tears || 0));
      if (wet > 0) {   // 含泪: 下眼睑一汪水光 + 额外高光
        g.fillStyle = `rgba(190,225,255,${0.75 * wet})`; g.beginPath(); g.ellipse(ex, ey + 30 * k, 27 * k, 9 * k, 0, 0, Math.PI); g.fill();
        g.fillStyle = `rgba(255,255,255,${0.9 * wet})`; g.beginPath(); g.arc(ex - 14 * k + lx, ey + 8 + ly, 5 * k, 0, 7); g.fill();
        g.beginPath(); g.arc(ex + 12 * k + lx, ey - 4 + ly, 3.5 * k, 0, 7); g.fill();
      }
      // 难过时上眼皮压下来一点
      const lid = m === 'sad' ? 14 : m === 'fake' ? 6 : 0;
      if (lid) { g.fillStyle = elder ? '#f3cdb4' : '#f7d3bd'; g.fillRect(ex - 34 * k, ey - 42 * k, 68 * k, lid + 6); }
      g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.ellipse(ex, ey + lid * 0.5, 31 * k, 39 * k - lid * 0.5, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      if (!elder && !male) {
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(ex + sx * 26, ey - 28 + lid); g.lineTo(ex + sx * 40, ey - 40 + lid); g.stroke();
        g.beginPath(); g.moveTo(ex + sx * 30, ey - 18 + lid); g.lineTo(ex + sx * 44, ey - 24 + lid); g.stroke();
      }
    }
    // 眉毛: brow>0 时内侧上扬 (难过), <0 吃惊整体抬高
    g.strokeStyle = elder ? '#8d8086' : male ? '#2b1820' : '#6b4134'; g.lineWidth = male ? 11 : 6; g.lineCap = 'round';
    if (m === 'angry') { g.beginPath(); g.moveTo(ex - sx * 8, 92); g.lineTo(ex + sx * 30, 70); g.stroke(); continue; }
    const by = brow < 0 ? 68 : 80, inner = -sx * 22, outer = sx * 22;
    g.beginPath(); g.moveTo(ex + inner, by - Math.max(0, brow) * 14 + Math.min(0, brow) * 10);
    g.quadraticCurveTo(ex, by - 8 - Math.max(0, brow) * 4, ex + outer, by + Math.max(0, brow) * 4); g.stroke();
  }
  // 眼泪: 从眼角流到下巴, 一滴一滴往下走
  const tr = clamp(s.tears || 0);
  if (tr > 0) {
    for (const [ex, sx] of [[95, -1], [205, 1]]) {
      const x0 = ex + sx * 8, y0 = 172, len = 95 * tr;
      g.strokeStyle = `rgba(170,215,255,${0.85})`; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - sx * 6, y0 + len * 0.5, x0 - sx * 2, y0 + len); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x0 - 2, y0 + 4); g.quadraticCurveTo(x0 - sx * 6 - 2, y0 + len * 0.5, x0 - sx * 2 - 2, y0 + len - 4); g.stroke();
      const u = ((s.t || 0) * 0.9 + (sx > 0 ? 0.45 : 0)) % 1, dy = y0 + len + u * 60;   // 水珠
      if (tr > 0.5 && dy < 278) {
        g.fillStyle = `rgba(170,215,255,${1 - u})`; g.beginPath(); g.moveTo(x0 - sx * 2, dy - 12); g.quadraticCurveTo(x0 - sx * 2 + 9, dy + 4, x0 - sx * 2, dy + 8); g.quadraticCurveTo(x0 - sx * 2 - 9, dy + 4, x0 - sx * 2, dy - 12); g.fill();
      }
    }
  }
  if (elder) {   // 老花镜
    g.strokeStyle = '#8a3a4a'; g.lineWidth = 4;
    for (const ex of [95, 205]) { g.beginPath(); g.roundRect(ex - 40, 106, 80, 72, 22); g.stroke(); }
    g.beginPath(); g.moveTo(135, 132); g.quadraticCurveTo(150, 124, 165, 132); g.stroke();
  }
  // 嘴
  g.lineCap = 'round';
  if (m === 'angry') {   // 吼: 张大的方嘴 + 牙
    const o = 4 * Math.sin((s.t || 0) * 16);
    g.fillStyle = '#7a2a3a'; g.beginPath(); g.roundRect(118, 206 - o, 64, 38 + 2 * o, 10); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(124, 208 - o, 52, 8);
  } else if (m === 'shock') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (m === 'laugh') {   // 大笑: 张开的 D 嘴 + 小舌头
    g.fillStyle = '#a83a56'; g.beginPath(); g.moveTo(118, 204); g.quadraticCurveTo(150, 256, 182, 204); g.closePath(); g.fill();
    g.fillStyle = '#ff8fa6'; g.beginPath(); g.ellipse(150, 228, 16, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(126, 204, 48, 7);
  }
  else if (m === 'cry') {   // 张开的哭嘴, 嘴角往下
    g.fillStyle = '#b5445e'; g.beginPath(); g.moveTo(124, 236); g.quadraticCurveTo(150, 200, 176, 236); g.quadraticCurveTo(150, 226, 124, 236); g.fill();
    g.strokeStyle = '#b5445e'; g.lineWidth = 6; g.beginPath(); g.moveTo(124, 236); g.quadraticCurveTo(150, 204 + 3 * Math.sin((s.t || 0) * 18), 176, 236); g.stroke();
  } else if (m === 'sad' || m === 'sleep') {
    g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 236, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  } else if (m === 'fake') {   // 勉强的笑, 嘴角微微发抖
    g.strokeStyle = '#d2556f'; g.lineWidth = 6; const w = 1.5 * Math.sin((s.t || 0) * 23);
    g.beginPath(); g.moveTo(132, 212 + w); g.quadraticCurveTo(150, 226, 168, 212 - w); g.stroke();
  } else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// 手臂姿势: [肩前后 x, 往里收, 手肘弯]
export const POSE = {
  idle: [0, -0.1, -0.15], wave: [0, -2.5, -0.3], reach: [-1.25, 0.15, -0.2],
  hug: [-1.35, 0.55, -0.9], phone: [-0.55, 0.35, -1.35], wipe: [-0.75, 0.55, -2.15], knee: [-0.35, 0.3, -0.2], point: [-1.45, 0.25, 0], fist: [-0.9, 0.2, -1.6], cover: [-0.85, 0.42, -2.0],
  pull: [-0.25, -0.05, -0.1], tap: [-1.0, 0.25, -0.6], back: [-1.15, 0.7, -0.85],
};
export const mixPose = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// ------------------------------------------------------------------ 造型
// mom: 妈妈 (深棕短发波波 + 珍珠发夹, 珊瑚色上衣 + 奶白围裙 + 薰衣草紫长裙)
// young: 年轻时的外婆 (旧照片里: 黑发发髻, 玫红上衣 + 围裙)
// kid: 小时候的妈妈 (旧照片里: 两个小揪揪, 柠檬黄上衣 + 粉裙子)
// elder: 外婆 (灰发发髻 + 老花镜)
const LOOK = {
  mom:   { top: '#f59a8c', topDk: '#e07c70', skirt: '#a487d0', skirtDk: '#8a6cbc', apron: '#fff4e4', pocket: '#ff8fab', skin: '#f7d3bd', hair: '#4e3029', hairHi: '#6b4134', shoe: '#8a5a8e', hairStyle: 'bob', acc: '#ffffff' },
  young: { top: '#e0607a', topDk: '#c24a64', skirt: '#6a5a9a', skirtDk: '#54477e', apron: '#fff4e4', pocket: '#ffd95a', skin: '#f5cfb6', hair: '#3a2626', hairHi: '#523636', shoe: '#5a3e52', hairStyle: 'bun', acc: '#e04a5e' },
  kid:   { top: '#ffd95a', topDk: '#f2c13a', skirt: '#ff8fab', skirtDk: '#f2768f', apron: null, skin: '#f9d6c0', hair: '#4e3029', hairHi: '#6b4134', shoe: '#e0607a', hairStyle: 'tufts', acc: '#ff6f9e' },
  elder: { top: '#b65a78', topDk: '#8f3f5d', skirt: '#6a4a72', skirtDk: '#54395c', apron: '#f6e9cf', pocket: '#f2b8c6', skin: '#f3cdb4', hair: '#b7b0b6', hairHi: '#d2ccd0', shoe: '#5a3e52', hairStyle: 'bun', acc: '#e04a5e' },
};

export function makePerson(opt = {}) {
  const kind = opt.kind || 'mom', elder = kind === 'elder', kid = kind === 'kid';
  const C = { ...LOOK[kind], ...(opt.colors || {}) };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const top = std(C.top), topDk = std(C.topDk), skirtM = std(C.skirt), skirtDk = std(C.skirtDk), skin = std(C.skin), hair = std(C.hair), hairHi = std(C.hairHi);
  const white = std('#ffffff'), shoe = std(C.shoe), acc = std(C.acc);
  // 腿: 髋 → 大腿 → 膝盖 → 小腿 + 鞋 (能坐下)
  const legs = [], knees = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.17, 0.86, 0); body.add(hip);
    const th = box(0.21, 0.46, 0.23, skin, 0.06); th.position.y = -0.2; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    const sh_ = box(0.2, 0.38, 0.22, skin, 0.06); sh_.position.y = -0.17; knee.add(sh_);
    const sock = box(0.23, 0.12, 0.25, white, 0.05); sock.position.y = -0.25; knee.add(sock);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.37, 0.05); knee.add(sh);
    legs.push(hip); knees.push(knee);
  }
  const upper = new THREE.Group(); upper.position.y = 1.0; body.add(upper);   // 上半身 (弯腰 / 抽泣时抖)
  const U = (o, y) => { o.position.y = y - 1.0; upper.add(o); return o; };
  // 裙子: 从腰往下, 坐下时变短 + 盖住大腿的 "裙摆"
  const skirtG = new THREE.Group(); U(skirtG, 1.6);
  const skLen = kid ? 0.55 : 0.82;
  const sk = mesh(new THREE.CylinderGeometry(0.43, 0.56, skLen, 8, 1), skirtM); sk.rotation.y = Math.PI / 8; sk.position.y = -skLen / 2; skirtG.add(sk);
  const skHem = mesh(new THREE.CylinderGeometry(0.565, 0.57, 0.07, 8, 1), skirtDk); skHem.rotation.y = Math.PI / 8; skHem.position.y = -skLen + 0.03; skirtG.add(skHem);
  const lap = box(0.78, 0.18, 0.62, skirtM, 0.06); lap.position.set(0, 0.88 - 1.0, 0.3); upper.add(lap); lap.visible = false;
  let apron = null;
  if (C.apron) {
    apron = new THREE.Group(); U(apron, 1.6);
    const ap = box(0.6, 0.78, 0.04, C.apron, 0.03); ap.position.set(0, -0.38, 0.33); apron.add(ap);
    const pk = box(0.26, 0.18, 0.03, C.pocket, 0.03); pk.position.set(0.08, -0.45, 0.36); apron.add(pk);
    if (kind === 'mom') { const hrt = box(0.07, 0.07, 0.02, '#ffffff', 0.01); hrt.position.set(0.08, -0.44, 0.38); hrt.rotation.z = Math.PI / 4; apron.add(hrt); }
    const bib = box(0.44, 0.38, 0.04, C.apron, 0.03); bib.position.set(0, 0.22, 0.25); apron.add(bib);
    for (const sx of [-1, 1]) { const st_ = box(0.05, 0.5, 0.04, C.apron, 0.01); st_.position.set(sx * 0.2, 0.55, 0.12); st_.rotation.x = -0.3; apron.add(st_); }
  }
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), C.apron ? std(C.apron) : skirtDk); belt.rotation.y = Math.PI / 8; U(belt, 1.58);
  const torso = box(0.78, 0.62, 0.46, top, 0.12); U(torso, 1.9);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 0, 0.23); c.rotation.z = -sx * 0.35; U(c, 2.18); }
  U(box(0.18, 0.14, 0.16, skin, 0.04), 2.25);
  // 手臂: 肩 → 上臂 → 手肘 → 前臂 + 手
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 0, 0); U(piv, 2.12);
    const sl = box(0.3, 0.34, 0.32, top, 0.1); sl.position.y = -0.1; piv.add(sl);
    const cuff = box(0.31, 0.05, 0.33, topDk, 0.02); cuff.position.y = -0.27; piv.add(cuff);
    const a = box(0.16, 0.36, 0.18, elder ? top : skin, 0.06); a.position.y = -0.24; piv.add(a);
    const elbow = new THREE.Group(); elbow.position.y = -0.4; piv.add(elbow);
    const fa = box(0.15, 0.34, 0.17, skin, 0.06); fa.position.y = -0.15; elbow.add(fa);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.4; elbow.add(hnd);
    const hp = new THREE.Group(); hp.position.y = -0.42; elbow.add(hp); hands.push(hp);
    arms.push({ piv, elbow, sx });
  }
  // 头
  const headG = new THREE.Group(); U(headG, 2.3);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(600, 560, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const crown = box(0.94, 0.26, 0.86, hair, 0.1); crown.position.y = 0.86; headG.add(crown);
  const side = [], swing = [];
  if (C.hairStyle === 'bob') {   // 妈妈: 侧分刘海 + 齐肩波波头 (发尾内扣) + 珍珠发夹
    const b1 = box(0.6, 0.2, 0.1, hair, 0.05); b1.position.set(-0.14, 0.76, 0.4); b1.rotation.z = -0.25; headG.add(b1);
    const b2 = box(0.28, 0.12, 0.1, hairHi, 0.04); b2.position.set(0.26, 0.8, 0.4); b2.rotation.z = -0.3; headG.add(b2);
    for (const sx of [-1, 1]) {
      const g_ = new THREE.Group(); g_.position.set(sx * 0.48, 0.86, -0.04); headG.add(g_);
      const s_ = box(0.14, 0.92, 0.62, hair, 0.06); s_.position.y = -0.44; g_.add(s_);
      const tip = box(0.18, 0.14, 0.62, hairHi, 0.06); tip.position.set(-sx * 0.04, -0.88, 0); tip.rotation.z = -sx * 0.35; g_.add(tip);
      side.push(g_);
    }
    const bk = new THREE.Group(); bk.position.set(0, 0.86, -0.4); headG.add(bk);
    const bkb = box(0.94, 0.92, 0.18, hair, 0.08); bkb.position.y = -0.44; bk.add(bkb);
    const bkt = box(0.9, 0.14, 0.24, hairHi, 0.06); bkt.position.set(0, -0.88, 0.04); bkt.rotation.x = 0.4; bk.add(bkt);
    swing.push(bk);
    for (let i = 0; i < 2; i++) { const p = mesh(new THREE.SphereGeometry(0.05, 12, 8), std('#ffffff', { roughness: 0.25, metalness: 0.1 })); p.position.set(0.33 + i * 0.1, 0.72 + i * 0.04, 0.44); headG.add(p); }
  } else if (C.hairStyle === 'bun') {   // 外婆 / 年轻外婆: 侧分短刘海 + 脑后发髻 + 发簪
    for (let i = 0; i < 3; i++) { const b = box(0.32, 0.16, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.28 + i * 0.27, 0.75 + i * 0.02, 0.4); b.rotation.z = -0.25; headG.add(b); }
    for (const sx of [-1, 1]) { const s_ = box(0.12, 0.55, 0.6, hair, 0.05); s_.position.set(sx * 0.47, 0.6, -0.04); headG.add(s_); side.push(s_); }
    const back_ = box(0.9, 0.7, 0.18, hair, 0.08); back_.position.set(0, 0.6, -0.4); headG.add(back_);
    const bun = mesh(new THREE.SphereGeometry(0.24, 20, 14), hair); bun.position.set(0, 0.86, -0.56); headG.add(bun);
    const pin = box(0.5, 0.05, 0.05, C.acc, 0.02); pin.position.set(0.05, 0.92, -0.6); pin.rotation.z = 0.4; headG.add(pin);
  } else {   // 小时候的妈妈: 齐刘海 + 两个小揪揪 (粉色发圈)
    const b = box(0.86, 0.22, 0.1, hair, 0.05); b.position.set(0, 0.76, 0.4); headG.add(b);
    for (const sx of [-1, 1]) { const s_ = box(0.12, 0.6, 0.6, hair, 0.05); s_.position.set(sx * 0.47, 0.58, -0.04); headG.add(s_); }
    const back_ = box(0.9, 0.62, 0.16, hair, 0.08); back_.position.set(0, 0.6, -0.4); headG.add(back_);
    for (const sx of [-1, 1]) {
      const g_ = new THREE.Group(); g_.position.set(sx * 0.5, 0.82, -0.1); headG.add(g_);
      const ring = mesh(new THREE.TorusGeometry(0.08, 0.04, 6, 12), acc); ring.rotation.y = Math.PI / 2; g_.add(ring);
      const tuft = box(0.22, 0.3, 0.2, hair, 0.08); tuft.position.set(sx * 0.14, -0.06, 0); tuft.rotation.z = sx * 0.6; g_.add(tuft);
      swing.push(g_);
    }
  }
  if (elder) root.scale.set(1.04, 0.92, 1.04);
  if (kid) { root.scale.setScalar(0.66); headG.scale.setScalar(1.22); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, mood: 'smile', look: 0, lookY: 0, tears: 0, red: 0, elder, male: false, t: 0 };
  return {
    root, hands, headG, upper, face, legs, knees,
    // o: mood, tears, red, look, lookY, armL/armR ([x,in,elbow]), headYaw/Pitch/Tilt, sob, lean, walk, sit (0..1 坐椅子/床边), floor (坐地上)
    update(t, o = {}) {
      root.visible = true;
      const sob = o.sob || 0, sit = o.sit || 0, fl = o.floor || 0;
      body.position.y = 0.02 * Math.sin(t * 2.4);
      upper.rotation.x = (o.lean || 0) + sob * 0.05 * Math.abs(Math.sin(t * 7.5));
      upper.position.y = 1.0 + sob * 0.025 * Math.abs(Math.sin(t * 7.5));
      upper.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      const per = 3.3 + (elder ? 0.7 : 0);
      Object.assign(st, { mood: o.mood || 'smile', tears: o.tears || 0, red: o.red || 0, t, look: o.look ?? 0.5 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = (t % per) < 0.13 && st.mood !== 'shock' && !o.noBlink;
      drawPersonFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const L = o.armL || (o.wave ? POSE.wave : POSE.idle), R = o.armR || (o.reach ? POSE.reach : POSE.idle);
      [L, R].forEach((p, i) => {
        const a = arms[i], idle = 0.03 * Math.sin(t * 2.4) + (o.wave && i === 0 ? 0.35 * Math.sin(t * 8) : 0);
        a.piv.rotation.set(p[0], 0, -a.sx * (p[1] + idle)); a.elbow.rotation.x = p[2];
      });
      const seat = Math.max(sit, fl);
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.45 * Math.sin(t * 7 + i * Math.PI) - 1.5 * seat; });
      knees.forEach((k, i) => { k.rotation.x = (o.walk ? 0.25 * Math.max(0, Math.sin(t * 7 + i * Math.PI)) : 0) + 1.5 * sit + (o.kneeBend ?? 0.25) * fl; });
      body.position.y -= 0.8 * fl;
      skirtG.scale.y = 1 - 0.62 * seat; lap.visible = seat > 0.5;
      if (apron) apron.scale.y = 1 - 0.3 * seat;
      if (o.walk) body.position.y += 0.03 * Math.abs(Math.sin(t * 7));
      headG.rotation.set((o.headPitch || 0) + sob * 0.06 * Math.sin(t * 7.5), o.headYaw ?? 0.12 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.05 * Math.sin(t * 1.1));
      side.forEach((s_, i) => { s_.rotation.z = (i ? -1 : 1) * 0.02 + 0.03 * Math.sin(t * 1.5 + i); });
      swing.forEach((s_, i) => { s_.rotation.x = 0.03 * Math.sin(t * 1.7 + i) - (o.headPitch || 0) * 0.4; if (kid) s_.rotation.z = 0.15 * Math.sin(t * 6 + i * 2); });
    },
  };
}
