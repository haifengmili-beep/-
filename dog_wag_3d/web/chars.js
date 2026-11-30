// 外星人 + 金毛 + 飞碟 + 卧室 (圆角方块风, 造型参考用户给的两张插画)
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex, std, rbox, mesh, box } from './lib.js';

// ------------------------------------------------------------------ 北欧外星人
// 浅蓝皮肤、白色长发、尖耳朵、额头绿钻、两根天线 + 光环; 白色宇航服 + 绿条纹 + 星星徽章, 手里抱着头盔
function drawAlienFace(g, s) {
  const w = 300, h = 320; g.clearRect(0, 0, w, h);
  // 额头绿钻
  g.fillStyle = '#5fc79a'; g.beginPath(); g.moveTo(150, 38); g.lineTo(166, 62); g.lineTo(150, 86); g.lineTo(134, 62); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(150, 46); g.lineTo(158, 60); g.lineTo(150, 62); g.closePath(); g.fill();
  // 腮红 (淡紫, 被舔后变粉)
  g.fillStyle = s.blush > 0.5 ? `rgba(255,120,170,${0.4 + 0.5 * s.blush})` : 'rgba(176,160,240,0.75)';
  for (const x of [62, 238]) { g.beginPath(); g.ellipse(x, 200, 30 + 8 * s.blush, 14 + 4 * s.blush, 0, 0, 7); g.fill(); }
  // 眉毛
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 7; g.lineCap = 'round';
  for (const ex of [92, 208]) { const up = s.shock ? 16 : 0; g.beginPath(); g.moveTo(ex - 28, 112 - up); g.quadraticCurveTo(ex, 100 - up, ex + 28, 110 - up); g.stroke(); }
  // 眼睛: 杏仁形深蓝眼 + 绿色虹膜 + 高光
  for (const ex of [92, 208]) {
    const ey = 152;
    if (s.blink || s.happy) {
      g.strokeStyle = '#2b2366'; g.lineWidth = 8;
      g.beginPath(); if (s.happy) g.arc(ex, ey + 10, 26, 1.15 * Math.PI, 1.85 * Math.PI); else { g.moveTo(ex - 34, ey); g.quadraticCurveTo(ex, ey + 12, ex + 34, ey); } g.stroke();
      continue;
    }
    const k = s.shock ? 1.35 : 1;
    g.fillStyle = '#2b2366'; g.beginPath();
    g.moveTo(ex - 38, ey); g.quadraticCurveTo(ex, ey - 30 * k, ex + 38, ey); g.quadraticCurveTo(ex, ey + 26 * k, ex - 38, ey); g.fill();
    const lx = s.look * 8;
    g.fillStyle = '#5fd6a0'; g.beginPath(); g.arc(ex + lx, ey, 12 * k, 0, 7); g.fill();
    g.fillStyle = '#1a1540'; g.beginPath(); g.arc(ex + lx, ey, 5 * k, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + lx - 5, ey - 5, 4.5, 0, 7); g.fill();
  }
  // 鼻子 (小弯线) + 嘴
  g.strokeStyle = '#6f8fd8'; g.lineWidth = 5; g.beginPath(); g.arc(156, 200, 9, 0.6 * Math.PI, 1.4 * Math.PI); g.stroke();
  if (s.shock) { g.fillStyle = '#6a5ab8'; g.beginPath(); g.ellipse(150, 262, 14, 18, 0, 0, 7); g.fill(); }
  else if (s.tongue) {
    g.strokeStyle = '#8a7ad8'; g.lineWidth = 6; g.beginPath(); g.arc(150, 240, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.fillStyle = '#ff8fb0'; g.beginPath(); g.roundRect(138, 256, 24, 34, 12); g.fill();
  } else { g.strokeStyle = '#8a7ad8'; g.lineWidth = 6; g.beginPath(); g.arc(150, 236, s.happy ? 26 : 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makeAlien() {
  const root = new THREE.Group();
  const suit = std('#e9e8f2'), green = std('#6fcf9f'), grey = std('#b9b5c9'), navy = std('#2f2778'), skin = std('#cfe0f7'),
        hair = std('#f2efe2'), hairSh = std('#e2dcc6'), glow = std('#8ff0bf', { emissive: new THREE.Color('#5fe0a0'), emissiveIntensity: 0.9 });
  const legs = [];
  for (const sx of [-1, 1]) {   // 腿 (胯处可转)
    const piv = new THREE.Group(); piv.position.set(sx * 0.2, 1.5, 0); root.add(piv);
    const l = box(0.3, 1.42, 0.32, suit, 0.06); l.position.y = -0.72; piv.add(l);
    const st = box(0.04, 1.3, 0.05, green, 0.015); st.position.set(sx * 0.14, -0.72, 0.13); piv.add(st);
    const kn = box(0.32, 0.22, 0.1, grey, 0.04); kn.position.set(0, -0.62, 0.17); piv.add(kn);
    const bt = box(0.32, 0.16, 0.4, grey, 0.05); bt.position.set(0, -1.38, 0.04); piv.add(bt);
    legs.push(piv);
  }
  const hips = box(0.74, 0.42, 0.42, suit, 0.08); hips.position.y = 1.62; root.add(hips);
  const belt = box(0.78, 0.12, 0.46, navy, 0.04); belt.position.y = 1.86; root.add(belt);
  const buckle = box(0.14, 0.14, 0.05, green, 0.02); buckle.position.set(0, 1.86, 0.24); root.add(buckle);
  const torso = box(0.8, 0.86, 0.44, suit, 0.1); torso.position.y = 2.33; root.add(torso);
  for (const sx of [-1, 1]) { const v = box(0.05, 0.72, 0.03, green, 0.01); v.position.set(sx * 0.12, 2.36, 0.225); v.rotation.z = sx * 0.38; root.add(v); }
  const zip = box(0.015, 0.8, 0.02, grey, 0.005); zip.position.set(0, 2.33, 0.226); root.add(zip);
  const badgeTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#2f2778'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
    g.fillStyle = '#f5c84c'; g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 42, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(64 + r * Math.cos(a), 66 + r * Math.sin(a)); }
    g.fill();
  });
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), new THREE.MeshStandardMaterial({ map: badgeTex })); badge.position.set(0.22, 2.52, 0.228); root.add(badge);
  const panel = box(0.16, 0.08, 0.03, grey, 0.01); panel.position.set(-0.22, 2.52, 0.228); root.add(panel);
  for (const [x, c] of [[-0.26, '#5fd6a0'], [-0.2, '#ff7a9a']]) { const d = mesh(new THREE.SphereGeometry(0.018, 8, 6), std(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.6 })); d.position.set(x, 2.52, 0.248); root.add(d); }
  const collar = box(0.42, 0.14, 0.34, green, 0.05); collar.position.y = 2.8; root.add(collar);
  for (const sx of [-1, 1]) { const p = box(0.3, 0.14, 0.42, grey, 0.06); p.position.set(sx * 0.42, 2.74, 0); root.add(p); }
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.66, 0); root.add(piv);
    const a = box(0.22, 0.95, 0.24, suit, 0.07); a.position.y = -0.48; piv.add(a);
    const st = box(0.04, 0.85, 0.04, green, 0.015); st.position.set(sx * 0.105, -0.48, 0.05); piv.add(st);
    const cf = box(0.25, 0.08, 0.27, green, 0.03); cf.position.y = -0.95; piv.add(cf);
    const hnd = mesh(new THREE.SphereGeometry(0.14, 16, 12), navy); hnd.position.y = -1.08; piv.add(hnd);
    arms.push(piv);
  }
  // 头盔 (抱在左手 / 戴在头上)
  const helmet = new THREE.Group();
  const bubble = mesh(new THREE.SphereGeometry(0.3, 32, 20), new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0, clearcoat: 1 }), false, false);
  helmet.add(bubble);
  const ring = box(0.38, 0.08, 0.38, grey, 0.03); ring.position.y = -0.27; helmet.add(ring);
  const shine = box(0.04, 0.12, 0.02, '#ffffff', 0.01); shine.position.set(0.1, 0.15, 0.27); shine.rotation.z = -0.5; helmet.add(shine);
  root.add(helmet);
  const neck = box(0.2, 0.16, 0.18, skin, 0.05); neck.position.y = 2.92; root.add(neck);
  // 头
  const headG = new THREE.Group(); headG.position.y = 2.98; root.add(headG);
  const head = box(0.8, 0.9, 0.74, skin, 0.24); head.position.y = 0.46; headG.add(head);
  const faceTex = canvasTex(300, 320, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.81), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.46, 0.375); headG.add(face);
  for (const sx of [-1, 1]) {   // 尖耳朵 + 绿耳环
    const e = mesh(new THREE.ConeGeometry(0.09, 0.42, 4), skin); e.position.set(sx * 0.52, 0.62, 0); e.rotation.z = -sx * 1.05; headG.add(e);
    const er = mesh(new THREE.SphereGeometry(0.045, 10, 8), green); er.position.set(sx * 0.42, 0.3, 0.05); headG.add(er);
  }
  // 白色长发: 头顶 + 中分 + 两侧垂到腰 + 背后
  const top = box(0.92, 0.3, 0.84, hair, 0.14); top.position.y = 0.94; headG.add(top);
  for (const sx of [-1, 1]) { const f = box(0.34, 0.16, 0.12, hair, 0.05); f.position.set(sx * 0.22, 0.86, 0.36); f.rotation.z = sx * 0.25; headG.add(f); }
  const sides = [];
  for (const sx of [-1, 1]) {
    const sg = new THREE.Group(); sg.position.set(sx * 0.46, 0.86, 0.02); headG.add(sg);
    const s1 = box(0.12, 1.9, 0.44, hair, 0.06); s1.position.y = -0.95; sg.add(s1);
    const s2 = box(0.02, 1.5, 0.02, hairSh, 0.005); s2.position.set(sx * 0.07, -0.9, 0.2); sg.add(s2);
    sides.push(sg);
  }
  const backHair = new THREE.Group(); backHair.position.set(0, 0.9, -0.36); headG.add(backHair);
  const bh = box(0.92, 2.0, 0.18, hair, 0.08); bh.position.y = -1.0; backHair.add(bh);
  // 天线 + 发光球
  const antennas = [];
  for (const sx of [-1, 1]) {
    const ap = new THREE.Group(); ap.position.set(sx * 0.16, 1.02, 0); headG.add(ap);
    const st = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.55, 8), skin); st.position.y = 0.27; ap.add(st);
    const tip = mesh(new THREE.SphereGeometry(0.07, 14, 10), glow); tip.position.y = 0.58; ap.add(tip);
    antennas.push(ap);
  }
  const halo = mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 48), std('#c9d6f0', { emissive: new THREE.Color('#bcd0ff'), emissiveIntensity: 0.5 }), false, false);
  halo.rotation.x = Math.PI / 2; halo.position.y = 1.3; headG.add(halo);
  const halo2 = mesh(new THREE.TorusGeometry(0.36, 0.015, 8, 48), std('#9fb0d8'), false, false); halo2.rotation.x = Math.PI / 2; halo2.position.y = 1.3; headG.add(halo2);
  root.traverse(o => { if (o.isMesh && o !== bubble) o.castShadow = true; });
  const st = { blink: false, shock: false, happy: false, look: 0, blush: 0, tongue: false };
  return {
    root, headG, antennas, arms, helmet, halo,
    // o: wave, reach, holdUp(举起), walk, tilt, yaw, shock, happy, blush, tongue, helmetOn, ant: {mode:'sync', phase} 或 spin, scan
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.2);
      root.position.y = 0.015 * br + (o.dropY || 0);
      st.blink = (t % 3.1) < 0.12 && !o.shock && !o.happy; st.shock = !!o.shock; st.happy = !!o.happy;
      st.look = o.look ?? 0.5 * Math.sin(t * 0.8); st.blush = o.blush || 0; st.tongue = !!o.tongue;
      drawAlienFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      headG.rotation.set(o.pitch || 0, (o.yaw ?? 0.12 * Math.sin(t * 0.7)), (o.tilt || 0) + 0.05 * Math.sin(t * 1.1));
      const wk = o.walk || 0;
      legs.forEach((l, i) => { l.rotation.x = wk * 0.45 * Math.sin(t * 7 + i * Math.PI); });
      if (wk) root.position.y += wk * 0.04 * Math.abs(Math.sin(t * 7));
      arms[0].rotation.set(wk * -0.4 * Math.sin(t * 7), 0, -0.08 - 0.03 * br);   // 左手 (身体右侧 x<0)
      arms[1].rotation.set(wk * 0.4 * Math.sin(t * 7), 0, 0.08 + 0.03 * br);
      // 左手抱头盔 (默认)
      if (o.helmetOn) { helmet.position.set(0, 3.45, 0); helmet.rotation.set(0, 0, 0); helmet.scale.setScalar(2.0); helmet.visible = true; }
      else if (o.noHelmet) helmet.visible = false;
      else { helmet.visible = true; helmet.scale.setScalar(1); arms[1].rotation.set(-0.5, 0, 0.35); helmet.position.set(0.72, 1.72, 0.32); helmet.rotation.set(0, 0, 0.2); }
      if (o.wave) arms[0].rotation.set(0, 0, -2.5 + 0.35 * Math.sin(t * 8));
      if (o.reach) arms[0].rotation.set(-1.3 + 0.08 * Math.sin(t * 5), 0, -0.15);
      if (o.reach2) arms[1].rotation.set(-1.3 + 0.08 * Math.sin(t * 5 + 1), 0, 0.15);
      if (o.throwA != null) arms[0].rotation.set(lerp(0.6, -2.8, o.throwA), 0, -0.2);
      if (o.scan) { arms[0].rotation.set(-1.4, 0.2 * Math.sin(t * 4), -0.1); }
      // 天线: 平时轻轻摆; 同步模式下跟狗尾巴一起摆
      antennas.forEach((a, i) => {
        const sx = i ? 1 : -1;
        let z = -sx * 0.32 + 0.08 * Math.sin(t * 1.8 + i), x = 0.06 * Math.sin(t * 1.3 + i * 2);
        if (o.ant != null) z = -sx * 0.32 + o.ant;
        if (o.antDroop) { z = -sx * 1.1; x = 0.4; }
        a.rotation.set(x, 0, z);
      });
      halo.position.y = 1.3 + 0.05 * Math.sin(t * 2); halo.rotation.z = t * 0.6; halo2.position.y = halo.position.y;
      halo.material.emissiveIntensity = 0.5 + (o.haloGlow || 0);
      sides.forEach((s_, i) => { s_.rotation.z = (i ? -1 : 1) * 0.03 * Math.sin(t * 1.4 + i) + (o.blow ? 0.2 * Math.sin(t * 12 + i) : 0); });
      backHair.rotation.x = 0.04 * Math.sin(t * 1.6) + (o.blow ? 0.5 + 0.1 * Math.sin(t * 11) : 0);
    },
  };
}

// ------------------------------------------------------------------ 金毛 (红项圈 + 金色小牌子)
export const DOG = { fur: '#dba45e', dark: '#b97b3c', light: '#f1d29c', snout: '#e8bd7e' };
function drawDogFace(g, s) {
  const w = 300, h = 200; g.clearRect(0, 0, w, h);
  for (const [ex, sx] of [[80, -1], [220, 1]]) {
    const ey = 100;
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 8; g.lineCap = 'round';   // 眉毛
    const lift = s.wide ? 14 : 0;
    g.beginPath(); g.moveTo(ex - 26, ey - 46 - lift + sx * 4); g.quadraticCurveTo(ex, ey - 58 - lift, ex + 26, ey - 46 - lift - sx * 4); g.stroke();
    if (s.happy) { g.strokeStyle = '#1e1410'; g.lineWidth = 10; g.beginPath(); g.arc(ex, ey + 8, 22, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); continue; }
    if (s.blink) { g.strokeStyle = '#1e1410'; g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 22, ey); g.lineTo(ex + 22, ey); g.stroke(); continue; }
    const r = s.wide ? 30 : 24;
    g.fillStyle = '#1e1410'; g.beginPath(); g.arc(ex + s.look * 6, ey, r, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + s.look * 6 - 8, ey - 9, r * 0.32, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + s.look * 6 + 9, ey + 9, r * 0.14, 0, 7); g.fill();
  }
}
function drawDogMouth(g, s) {
  g.clearRect(0, 0, 200, 120);
  g.strokeStyle = '#5a3418'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(100, 10); g.lineTo(100, 40); g.stroke();
  g.beginPath(); g.arc(70, 40, 30, 0.1 * Math.PI, 0.9 * Math.PI, false); g.stroke();
  g.beginPath(); g.arc(130, 40, 30, 0.1 * Math.PI, 0.9 * Math.PI, false); g.stroke();
}
const furTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
  const r = rng(12);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,230,180' : '170,110,50'},0.22)`; g.lineWidth = 3; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 10, x + 2, y + 22); g.stroke(); }
});
furTex.wrapS = furTex.wrapT = THREE.RepeatWrapping;

export function makeDog() {
  const root = new THREE.Group();
  const fur = std('#ffffff', { map: furTex }), dark = std(DOG.dark), light = std(DOG.light), snoutM = std(DOG.snout),
        black = std('#1e1410', { roughness: 0.35 }), red = std('#e2474f'), gold = std('#f2c14e', { metalness: 0.5, roughness: 0.35 }), tongueM = std('#f07a9a');
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.9, 0.78, 1.55, 0.18), fur); body.position.set(0, 0.95, -0.25); bodyPivot.add(body);
  const belly = box(0.7, 0.12, 1.1, light, 0.05); belly.position.set(0, 0.57, -0.25); bodyPivot.add(belly);
  const stripe = box(0.06, 0.04, 0.9, light, 0.02); stripe.position.set(0.3, 1.32, -0.25); bodyPivot.add(stripe);
  const legs = [];
  for (const [x, z] of [[-0.26, 0.32], [0.26, 0.32], [-0.26, -0.8], [0.26, -0.8]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.75, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.22, 0.62, 0.24, 0.07), z > 0 ? fur : std(DOG.dark)); l.position.y = -0.36; piv.add(l);
    const p = box(0.26, 0.1, 0.32, dark, 0.04); p.position.set(0, -0.68, 0.04); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节的方块链, 根部可左右摇 (rotation.y) ; ghost = 高速时的残影
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, 1.22, -1.0); bodyPivot.add(tailRoot);
  const mkTail = (mat) => {
    const lean = new THREE.Group(); let p = lean; const segs = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Group(); s.position.y = i ? 0.17 : 0;
      const ww = 0.16 * (1 - i * 0.09); const m = mesh(rbox(ww, 0.21, ww, 0.05), mat); m.position.y = 0.09; s.add(m);
      if (i > 1) { const tuft = mesh(rbox(0.04, 0.12, ww * 1.4, 0.015), mat); tuft.position.set(0, 0.06, -ww * 0.3); tuft.rotation.x = 0.6; s.add(tuft); }
      p.add(s); p = s; segs.push(s);
    }
    return { lean, segs };
  };
  const wagG = new THREE.Group(); tailRoot.add(wagG);
  const tail = mkTail(std(DOG.fur)); wagG.add(tail.lean);
  const ghosts = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); tailRoot.add(g);
    const tl = mkTail(new THREE.MeshStandardMaterial({ color: DOG.fur, transparent: true, opacity: 0.3, depthWrite: false }));
    tl.lean.traverse(o => { if (o.isMesh) o.castShadow = false; });
    g.add(tl.lean); ghosts.push({ g, ...tl });
  }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  blur.rotation.x = -Math.PI / 2; blur.position.y = 0.55; tailRoot.add(blur);
  // 头 (脖子处可歪头)
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.25, 0.45); bodyPivot.add(headPivot);
  const head = mesh(rbox(0.82, 0.78, 0.76, 0.2), fur); head.position.set(0, 0.32, 0.12); headPivot.add(head);
  const faceTex = canvasTex(300, 200, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.49), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.47, 0.505); headPivot.add(face);
  const snout = mesh(rbox(0.5, 0.32, 0.4, 0.1), snoutM); snout.position.set(0, 0.16, 0.62); headPivot.add(snout);
  const nose = mesh(rbox(0.2, 0.14, 0.12, 0.05), black); nose.position.set(0, 0.29, 0.82); headPivot.add(nose);
  const noseHi = box(0.05, 0.03, 0.02, '#ffffff', 0.01); noseHi.position.set(-0.04, 0.33, 0.88); headPivot.add(noseHi);
  const mouthTex = canvasTex(200, 120, (g) => drawDogMouth(g, {}));
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true })); mouth.position.set(0, 0.12, 0.825); headPivot.add(mouth);
  const tongueP = new THREE.Group(); tongueP.position.set(0.04, 0.02, 0.74); headPivot.add(tongueP);
  const tongue = mesh(rbox(0.16, 0.3, 0.06, 0.03), tongueM); tongue.position.y = -0.13; tongueP.add(tongue);
  const tline = box(0.015, 0.2, 0.01, '#c04a6c', 0.003); tline.position.set(0, -0.14, 0.032); tongueP.add(tline);
  const ears = [];
  for (const sx of [-1, 1]) {   // 耷拉的大耳朵
    const ep = new THREE.Group(); ep.position.set(sx * 0.42, 0.62, 0.1); headPivot.add(ep);
    const e = mesh(rbox(0.12, 0.56, 0.4, 0.06), dark); e.position.set(sx * 0.04, -0.26, 0); ep.add(e);
    ears.push(ep);
  }
  // 红项圈 + 金牌子
  const collar = mesh(rbox(0.72, 0.12, 0.66, 0.05), red); collar.position.set(0, 0.0, 0.1); headPivot.add(collar);
  const tagP = new THREE.Group(); tagP.position.set(0, -0.04, 0.44); headPivot.add(tagP);
  const tag = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 20), gold); tag.rotation.x = Math.PI / 2; tag.position.y = -0.08; tagP.add(tag);
  root.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  const st = { blink: false, happy: false, wide: false, look: 0 };
  let angle = 0;
  const api = {
    root, headPivot, tailRoot, bodyPivot,
    // o: hz (摇尾频率, 次/秒), amp, bias (+ 往狗自己的右边偏), spin (螺旋桨角速度), tongue 0..1, tilt, yaw, pitch,
    //    walk, run, hop, dropY, eyes: 'normal'|'happy'|'wide', fly (耳朵飘), sit, lick 0..1, look
    update(t, o = {}) {
      root.visible = true;
      const pant = o.tongue ?? 0.7;
      const br = Math.sin(t * (pant > 0.5 ? 9 : 2.4)) * (pant > 0.5 ? 0.012 : 0.02);
      bodyPivot.scale.set(1 + br, 1 - br * 0.5, 1);
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.35 + (o.dropY || 0);
      bodyPivot.rotation.x = o.sit ? -0.45 : 0;
      const wk = o.walk || 0, run = o.run || 0;
      legs.forEach((l, i) => {
        const ph = (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0);
        l.rotation.x = wk * 0.5 * Math.sin(t * 9 + ph) + run * 0.9 * Math.sin(t * 14 + ph) + (o.fly ? (i < 2 ? -0.6 : 0.6) : 0);
        if (o.sit && i > 1) l.rotation.x = -1.1;
        if (o.sit && i < 2) l.rotation.x = 0.45;
      });
      if (run) bodyPivot.position.y += run * 0.12 * Math.abs(Math.sin(t * 14));
      // 尾巴
      const hz = o.hz ?? 1.2, amp = o.amp ?? 0.55, bias = o.bias || 0;
      tail.lean.rotation.x = -0.75; tail.segs.forEach((s, j) => { s.rotation.x = j ? 0.12 : 0; s.rotation.z = 0.12 * Math.sin(2 * Math.PI * hz * t - j * 0.8); });
      blur.visible = false; ghosts.forEach(g => g.g.visible = false);
      if (o.spin) {   // 螺旋桨: 尾巴平放, 绕竖轴转
        tail.lean.rotation.x = -1.45; tail.segs.forEach(s => { s.rotation.x = 0.02; s.rotation.z = 0; });
        angle = t * o.spin; wagG.rotation.y = angle;
        blur.visible = true; blur.material.opacity = 0.45;
        ghosts.forEach((g, i) => { g.g.visible = true; g.g.rotation.y = angle + (i + 1) * Math.PI / 3.5; g.lean.rotation.x = -1.45; g.segs.forEach(s => { s.rotation.x = 0.02; s.rotation.z = 0; }); });
      } else {
        wagG.rotation.y = bias + amp * Math.sin(2 * Math.PI * hz * t);
        const nG = hz >= 3.5 ? Math.min(6, Math.round(hz / 3)) : 0;   // 摇得太快: 残影
        ghosts.forEach((g, i) => {
          g.g.visible = i < nG; if (i >= nG) return;
          const u = nG > 1 ? i / (nG - 1) : 0.5;
          g.g.rotation.y = bias + amp * (2 * u - 1) * (0.9 + 0.1 * Math.sin(t * 40 + i));
          g.lean.rotation.x = -0.75; g.segs.forEach((s, j) => { s.rotation.x = j ? 0.12 : 0; s.rotation.z = 0; });
        });
      }
      // 头
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.7) + (o.sit ? 0.45 : 0), (o.yaw || 0) + 0.1 * Math.sin(t * 0.9), (o.tilt || 0) + 0.06 * Math.sin(t * 1.3));
      ears.forEach((e, i) => {
        const sx = i ? 1 : -1;
        e.rotation.z = sx * (0.12 + 0.06 * Math.sin(t * 2 + i)) + (o.fly ? sx * (1.2 + 0.3 * Math.sin(t * 20 + i)) : 0) + (o.tilt ? -o.tilt * 0.4 : 0);
        e.rotation.x = 0.05 * Math.sin(t * 1.5 + i);
      });
      tagP.rotation.x = 0.25 * Math.sin(t * 4.5); tagP.rotation.z = 0.2 * Math.sin(t * 3.3);
      const lk = o.lick || 0;
      tongueP.visible = pant > 0.05 || lk > 0;
      tongueP.scale.set(1, Math.max(pant, 0.1) * (1 + lk * 1.6), 1);
      tongueP.rotation.x = 0.15 * Math.sin(t * 9) - lk * 1.1;
      Object.assign(st, { happy: o.eyes === 'happy', wide: o.eyes === 'wide', look: o.look || 0 });
      st.blink = !st.happy && (t % 2.6) < 0.12;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  return api;
}

// ------------------------------------------------------------------ 飞碟 (带光柱)
export function makeUFO(seed = 1) {
  const root = new THREE.Group();
  const hull = std('#c9c2d6', { metalness: 0.35, roughness: 0.4 });
  const top = mesh(new THREE.CylinderGeometry(0.75, 1.5, 0.28, 40), hull); top.position.y = 0.14; root.add(top);
  const bot = mesh(new THREE.CylinderGeometry(1.5, 0.8, 0.22, 40), hull); bot.position.y = -0.11; root.add(bot);
  const dome = mesh(new THREE.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#7fe0b4', transparent: true, opacity: 0.75, roughness: 0.1, clearcoat: 1 }));
  dome.position.y = 0.26; root.add(dome);
  const lights = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    const l = mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffd76a', emissive: new THREE.Color('#ffc24a'), emissiveIntensity: 1 }), false, false);
    l.position.set(Math.cos(a) * 1.32, 0.0, Math.sin(a) * 1.32); root.add(l); lights.push(l);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.6, 4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#9ff0c8', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = -2.1; root.add(beam);
  root.traverse(o => { if (o.isMesh && o !== beam) o.castShadow = true; });
  return {
    root, beam,
    update(t, o = {}) {
      root.visible = true;
      root.rotation.y = t * 0.8 + seed;
      root.rotation.z = 0.06 * Math.sin(t * 1.4 + seed);
      lights.forEach((l, i) => { l.material.emissiveIntensity = ((Math.floor(t * 6) + i) % 3 === 0) ? 2.2 : 0.5; });
      beam.visible = (o.beam || 0) > 0.01;
      beam.material.opacity = 0.35 * (o.beam || 0) * (0.85 + 0.15 * Math.sin(t * 9));
      if (o.beamLen) { beam.scale.y = o.beamLen / 4; beam.position.y = -o.beamLen / 2 - 0.1; }
    },
  };
}

// ------------------------------------------------------------------ 卧室 (粉紫墙 + 焦糖地板 + 窗外马卡龙小城)
export function makeRoom() {
  const room = new THREE.Group();
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 窗帘 (会飘)
  const curtains = [];
  for (const x of [-0.1, 2.9]) { const c = box(0.5, 2.4, 0.08, '#ffd36e', 0.04); c.position.set(x, 3.1, -3.25); room.add(c); curtains.push(c); }
  // 沙发 + 猫爬架换成狗窝 + 绿植 + 地毯 + 门
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  const cushions = [];
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); cushions.push(c); }
  const bed = mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.3, 32), std('#7fb6ec')); bed.position.set(2.5, 0.15, -2.2); room.add(bed);
  const bedIn = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.32, 32), std('#fff1c9')); bedIn.position.set(2.5, 0.17, -2.2); room.add(bedIn);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.25, -0.6); room.add(pot);
  const leaves = [];
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.08 + i * 0.05, 0.85, -0.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); leaves.push(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  const door = box(0.12, 2.6, 1.3, '#f6d7a8', 0.04); door.position.set(-3.52, 1.3, 0.8); room.add(door);
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#f2c14e', { metalness: 0.5, roughness: 0.3 })); knob.position.set(-3.43, 1.25, 1.25); room.add(knob);
  // 纸张 / 玩具 (被风吹)
  const papers = [];
  for (let i = 0; i < 8; i++) { const p = box(0.32, 0.01, 0.42, i % 2 ? '#ffffff' : '#fff3b8', 0.005); room.add(p); papers.push(p); }
  const toys = [['#ff6b8b', 0.18], ['#5aa9f0', 0.16], ['#ffd34d', 0.14]].map(([c, r]) => { const b = mesh(new THREE.SphereGeometry(r, 24, 16), std(c, { roughness: 0.5 })); room.add(b); return b; });
  return {
    room, glassMat, papers, toys, curtains,
    // wind: 0..1 风力
    update(t, wind = 0) {
      curtains.forEach((c, i) => { c.rotation.x = -wind * (0.6 + 0.2 * Math.sin(t * 10 + i)) + 0.03 * Math.sin(t * 1.3 + i); c.position.z = -3.25 + wind * 0.4; });
      leaves.forEach((l, i) => { l.rotation.x = 0.05 * Math.sin(t * 2 + i) + wind * 0.5 * Math.sin(t * 15 + i); });
      papers.forEach((p, i) => {
        const r = rng(i + 3); const x0 = -1.5 + r() * 3, z0 = -0.5 + r() * 2;
        const lift = wind * (1.5 + r() * 2.5);
        p.position.set(x0 + wind * Math.sin(t * 2 + i) * 1.4, 0.03 + lift * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)), z0 - wind * 1.2 * r());
        p.rotation.set(wind * t * (3 + i), wind * t * 2, wind * Math.sin(t * 5 + i));
      });
      toys.forEach((b, i) => {
        const r0 = b.geometry.parameters.radius;
        b.position.set(-0.9 + i * 0.7 + wind * 1.5 * Math.sin(t * 1.5 + i), r0 + wind * 0.8 * Math.abs(Math.sin(t * 4 + i)), 1.6 - i * 0.3 - wind * 1.5);
      });
    },
  };
}
