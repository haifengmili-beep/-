// 本片角色: 双马尾小狗 + 双马尾主人 + 吹风机 (造型按用户给的两张 3D 方块角色截图搭)
import * as THREE from 'three';
import { clamp, lerp, rng, canvasTex, std, rbox, mesh, box } from './lib.js';

// ------------------------------------------------------------------ 双马尾小狗
// 奶茶色方块狗: 大方头 ^ ^ 眼, 白色嘴套 + 深棕鼻子 + 粉舌头, 两侧耷拉的棕耳朵,
// 头顶两撮小辫 (黄色发圈), 身上骨头花纹, 薰衣草紫三角巾, 白爪子, 一节节的尾巴
export const DOG = { fur: '#e8b98c', furLt: '#f3d2ae', ear: '#b8743e', muzzle: '#f7e8de', nose: '#3a1818',
  paw: '#f6e4dc', tongue: '#e0566f', tie: '#f2c040', scarf: '#ad8fd6' };

function drawDogFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  // 额头两个小斑点
  g.fillStyle = 'rgba(190,120,70,0.55)';
  for (const [x, y] of [[205, 70], [325, 58]]) { g.beginPath(); g.ellipse(x, y, 20, 14, 0.2, 0, 7); g.fill(); }
  // 腮红
  g.fillStyle = 'rgba(236,110,130,0.6)';
  for (const x of [48, 404]) { g.beginPath(); g.roundRect(x, 262, 68, 30, 10); g.fill(); }
  const ink = '#2a1414';
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 168 + s.lookY * 8, lx = s.look * 12;
    // 眉毛: worried = 八字眉, angry = 倒八字
    if (s.brows) {
      g.strokeStyle = ink; g.lineWidth = 14; g.lineCap = 'round';
      // 外端 -> 内端; worried 内端高 (八字眉), angry 内端低 (倒八字)
      g.beginPath(); g.moveTo(ex + sx * 46, ey - 74); g.lineTo(ex - sx * 30, ey - 74 + (s.brows === 'worried' ? -22 : 20)); g.stroke();
    }
    if (s.eyes === 'happy' || s.blink) {
      g.strokeStyle = ink; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
      if (s.blink && s.eyes !== 'happy') { g.beginPath(); g.moveTo(ex - 40, ey + 4); g.lineTo(ex + 40, ey + 4); g.stroke(); continue; }
      g.beginPath(); g.moveTo(ex - 44, ey + 26); g.lineTo(ex, ey - 22); g.lineTo(ex + 44, ey + 26); g.stroke();
      continue;
    }
    if (s.eyes === 'squint') {      // > <
      g.strokeStyle = ink; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex + sx * 40, ey - 30); g.lineTo(ex - sx * 30, ey); g.lineTo(ex + sx * 40, ey + 30); g.stroke();
      continue;
    }
    const big = s.eyes === 'wide' ? 1.3 : 1;
    const ew = 64 * big, eh = 78 * big;
    g.fillStyle = ink; g.beginPath(); g.roundRect(ex - ew / 2 + lx, ey - eh / 2, ew, eh, 18); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.roundRect(ex - ew / 2 + 10 + lx * 1.2, ey - eh / 2 + 10, 24 * big, 24 * big, 6); g.fill();
    g.beginPath(); g.roundRect(ex + ew / 2 - 22 + lx * 1.2, ey + eh / 2 - 24, 11, 11, 3); g.fill();
    if (s.eyes === 'wide') {   // 惊恐: 眼睛里加一圈水光
      g.strokeStyle = 'rgba(140,200,255,0.9)'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(ex - ew / 2 + 8 + lx, ey + eh / 2 - 6); g.lineTo(ex + ew / 2 - 8 + lx, ey + eh / 2 - 6); g.stroke();
    }
  }
}

const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
  const r = rng(12), cols = ['#ffffff', '#9a7fd2', '#f2c040', '#d8c8f2'];
  const bone = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a);
    for (const [fill, k] of [['#8a5634', 4], [c, 0]]) {
      g.fillStyle = fill;
      g.beginPath(); g.roundRect(-22 - k / 2, -5 - k / 2, 44 + k, 10 + k, 4); g.fill();
      for (const [cx, cy] of [[-24, -7], [-24, 7], [24, -7], [24, 7]]) { g.beginPath(); g.arc(cx, cy, 8 + k / 2, 0, 7); g.fill(); }
    }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 50 + (gy % 2) * 30 + r() * 20, y = gy * 128 + 50 + r() * 30, a = 0.5 + (r() - 0.5) * 0.8 + (gx ? 0.3 : -0.2);
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, a, cols[(gx + gy * 2) % 4]);
  }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;

const scarfTex = canvasTex(256, 200, (g, w, h) => {
  g.fillStyle = DOG.scarf; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  const star = (x, y, s) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } g.fill(); };
  star(70, 50, 22); star(180, 70, 18); star(120, 120, 14);
  g.fillStyle = '#7d5cb8'; g.beginPath(); const hx = 190, hy = 34;
  g.moveTo(hx, hy + 26); g.bezierCurveTo(hx - 30, hy + 4, hx - 16, hy - 16, hx, hy); g.bezierCurveTo(hx + 16, hy - 16, hx + 30, hy + 4, hx, hy + 26); g.fill();
});

export function makeDog() {
  const root = new THREE.Group();
  const bodyMat = std('#ffffff', { map: boneTex });
  const headMat = std(DOG.fur, { emissive: new THREE.Color(DOG.fur), emissiveIntensity: 0.1 });
  const furMat = std(DOG.fur), furLt = std(DOG.furLt), earMat = std(DOG.ear), pawMat = std(DOG.paw);
  const muzzleMat = std(DOG.muzzle), noseMat = std(DOG.nose, { roughness: 0.35 }), tieMat = std(DOG.tie);
  const wetMats = [bodyMat, headMat, furMat, furLt, earMat];
  wetMats.forEach(m => { m.userData.base = m.color.clone(); });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const shakeG = new THREE.Group(); shakeG.position.y = 0.6; bodyPivot.add(shakeG);   // 甩水时绕脊柱转
  const inner = new THREE.Group(); inner.position.y = -0.6; shakeG.add(inner);
  const body = mesh(rbox(1.0, 0.72, 1.36, 0.1), bodyMat); body.position.set(0, 0.66, -0.45); inner.add(body);
  const legs = [];
  for (const [sx, z] of [[-1, 0.02], [1, 0.02], [-1, -0.92], [1, -0.92]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.42, z); inner.add(piv);
    const l = mesh(rbox(0.28, 0.34, 0.3, 0.06), furMat); l.position.y = -0.14; piv.add(l);
    const p = mesh(rbox(0.32, 0.15, 0.36, 0.06), pawMat); p.position.set(0, -0.34, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节
  const tail = new THREE.Group(); tail.position.set(0, 0.88, -1.08); inner.add(tail);
  const tailSegs = []; { let p = tail;
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.15 : 0; const m = mesh(rbox(0.17 - i * 0.012, 0.19, 0.17 - i * 0.012, 0.05), i >= 3 ? furLt : furMat); m.position.y = 0.08; s.add(m); p.add(s); p = s; tailSegs.push(s); } }
  // 三角巾 + 领圈
  const tri = new THREE.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, -0.66); tri.closePath();
  const tg = new THREE.ShapeGeometry(tri); { const uv = tg.attributes.uv, p = tg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 0.5, 1 + p.getY(i) / 0.66); }
  const scarf = mesh(tg, std('#ffffff', { map: scarfTex, side: THREE.DoubleSide, roughness: 0.9 }));
  scarf.position.set(0, 0.98, 0.33); scarf.rotation.x = -0.32; inner.add(scarf);
  const collar = mesh(rbox(1.04, 0.12, 0.6, 0.05), std(DOG.scarf)); collar.position.set(0, 0.97, 0.05); inner.add(collar);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.92, 0.12); inner.add(headPivot);
  const head = mesh(rbox(1.18, 1.0, 0.98, 0.12), headMat); head.position.set(0, 0.42, 0.12); headPivot.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.93), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.42, 0.615); headPivot.add(face);
  const muzzle = mesh(rbox(0.56, 0.36, 0.3, 0.1), muzzleMat); muzzle.position.set(0, 0.17, 0.7); headPivot.add(muzzle);
  const nose = mesh(rbox(0.24, 0.15, 0.1, 0.05), noseMat); nose.position.set(0, 0.3, 0.86); headPivot.add(nose);
  const mouth = mesh(rbox(0.3, 0.12, 0.06, 0.03), std('#5a1d2a')); mouth.position.set(0, 0.03, 0.84); headPivot.add(mouth);
  const tongue = mesh(rbox(0.15, 0.2, 0.05, 0.04), std(DOG.tongue, { roughness: 0.4 }));
  const tonguePiv = new THREE.Group(); tonguePiv.position.set(0.08, 0.04, 0.86); headPivot.add(tonguePiv); tongue.position.y = -0.08; tonguePiv.add(tongue);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.78, 0.2); headPivot.add(ep);
    const e = mesh(rbox(0.1, 0.52, 0.36, 0.05), earMat); e.position.set(sx * 0.02, -0.25, 0); ep.add(e);
    ears.push(ep);
  }
  // 头顶两撮小辫 (黄发圈)
  const tufts = [];
  for (const sx of [-1, 1]) {
    const tp = new THREE.Group(); tp.position.set(sx * 0.3, 0.9, 0.05); headPivot.add(tp);
    const ring = mesh(new THREE.TorusGeometry(0.12, 0.05, 10, 20), tieMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; tp.add(ring);
    const s1 = mesh(rbox(0.15, 0.28, 0.15, 0.05), furMat); s1.position.y = 0.18; tp.add(s1);
    const s2 = mesh(rbox(0.13, 0.13, 0.13, 0.05), furLt); s2.position.y = 0.37; tp.add(s2);
    tufts.push(tp);
  }
  // 炸毛: 身体和头外面一圈毛团, puff 0..1 慢慢长出来
  const fluff = [];
  { const r = rng(77), geo = rbox(0.26, 0.26, 0.26, 0.1);
    const add = (parent, c, ax, ay, az, n, skipFace) => {
      for (let i = 0; i < n; i++) {
        const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
        const d = new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th));
        if (skipFace && d.z > 0.35 && d.y < 0.75) { i--; continue; }
        if (!skipFace && d.y < -0.55) { i--; continue; }
        const m = mesh(geo, r() < 0.35 ? furLt : furMat); m.castShadow = true;
        m.userData = { c, d, ax, ay, az, k: 0.75 + r() * 0.6, ph: r() * 10 };
        m.rotation.set(r() * 3, r() * 3, r() * 3); parent.add(m); fluff.push(m);
      }
    };
    add(inner, new THREE.Vector3(0, 0.66, -0.45), 0.5, 0.36, 0.7, 70, false);
    add(headPivot, new THREE.Vector3(0, 0.45, 0.1), 0.6, 0.5, 0.5, 46, true);
  }
  const st = { eyes: 'happy', brows: null, look: 0, lookY: 0, blink: false };
  let lastFace = '';
  return {
    root, bodyPivot, headPivot, inner, legs, tail, faceTex, scarf, head,
    // o: wet 0..1, puff 0..1, eyes(happy/normal/wide/squint), brows(worried/angry), mouth(closed/tongue/open/bark),
    //    lick 0..1, ears 0..1 飞机耳, flap (风吹耳朵), yaw/pitch/tilt, look, walk, run, hop, dropY, shake, tremble, tail(wag/low/tuck)
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.015;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const tr = o.tremble || 0;
      bodyPivot.position.set(tr * 0.025 * Math.sin(t * 61), 0, tr * 0.02 * Math.sin(t * 47));
      shakeG.rotation.z = (o.shake || 0) * 0.55 * Math.sin(t * 34);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + 0.1 * Math.sin(t * 1.2) + (o.shake || 0) * 0.5 * Math.sin(t * 34 + 1), (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      // 耳朵: 平时轻轻晃, 风吹时往后飘, 害怕时压平贴着头
      const flap = o.flap || 0, flat = o.ears || 0;
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2)) ** 16;
        ep.rotation.set(-0.1 * Math.sin(t * 1.3 + i) - flap * (0.9 + 0.35 * Math.sin(t * 23 + i)) + 0.9 * flat,
          0, sx * (0.12 + 0.08 * Math.sin(t * 1.1 + i) + 0.3 * flick + flap * 0.5 * Math.abs(Math.sin(t * 19 + i)) - 0.12 * flat));
      });
      const wet = o.wet || 0;
      tufts.forEach((tp, i) => {
        const sx = i ? 1 : -1;
        tp.rotation.set(-0.15 * flap + 0.1 * Math.sin(t * 3 + i) - flap * 0.3 * Math.abs(Math.sin(t * 17 + i)), 0,
          sx * (0.25 + 0.12 * Math.sin(t * 2.4 + i * 1.3) + wet * 1.1 + flat * 0.6));
      });
      // 走 / 跑 / 蹦
      const walk = o.walk || 0, run = o.run || 0;
      legs.forEach((l, i) => { const ph = (i === 0 || i === 3) ? 0 : Math.PI; l.rotation.x = walk * 0.5 * Math.sin(t * 9 + ph) + run * 0.9 * Math.sin(t * 18 + (i < 2 ? 0 : 0.8) + (i % 2) * 0.4); });
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + run * Math.abs(Math.sin(t * 18)) * 0.12 + (o.dropY || 0) - flat * 0.06;
      inner.rotation.x = run * 0.06 * Math.sin(t * 18);
      // 尾巴
      const tm = o.tail || 'wag';
      const lean = tm === 'tuck' ? 2.3 : tm === 'low' ? 1.2 : wet > 0.5 ? 0.9 : -0.35;
      const amp = tm === 'wag' ? 0.45 : tm === 'low' ? 0.12 : 0.04, hz = tm === 'wag' ? 3.2 : 1.2;
      tail.rotation.set(lean, 0, 0);
      tailSegs.forEach((s, j) => { s.rotation.z = amp * Math.sin(2 * Math.PI * hz * t - j * 0.7); s.rotation.x = tm === 'tuck' ? 0.35 : 0.08 * j; });
      // 湿 = 颜色深一点 + 更亮
      wetMats.forEach(m => { m.color.copy(m.userData.base).multiplyScalar(1 - 0.28 * wet); m.roughness = 0.8 - 0.45 * wet; });
      // 炸毛
      const puff = o.puff || 0;
      fluff.forEach(m => {
        const u = m.userData, k = clamp(puff * 1.25 - (u.k - 0.75) * 0.6);
        m.visible = k > 0.02;
        if (!m.visible) return;
        const wob = 0.03 * Math.sin(t * (6 + flap * 18) + u.ph);
        const sc = (0.55 + 0.55 * k) * u.k;
        m.scale.setScalar(k * sc);
        m.position.set(u.c.x + u.d.x * (u.ax + 0.22 * k + wob), u.c.y + u.d.y * (u.ay + 0.22 * k + wob), u.c.z + u.d.z * (u.az + 0.22 * k + wob));
      });
      // 嘴: 舌头 / 张嘴 / 舔嘴
      const mo = o.mouth || 'tongue';
      const lick = o.lick || 0;
      const open = mo === 'open' ? 1 : mo === 'bark' ? Math.abs(Math.sin(t * 14)) : 0;
      mouth.visible = open > 0.05; mouth.scale.set(1, 0.3 + 1.6 * open, 1); mouth.position.y = 0.04 - 0.06 * open;
      tonguePiv.visible = mo === 'tongue' || lick > 0 || open > 0.3;
      tonguePiv.position.set(lick > 0 ? 0.08 * Math.sin(lick * Math.PI * 2) : 0.08, 0.04 - 0.04 * open, 0.86);
      tonguePiv.rotation.x = mo === 'tongue' ? 0.15 * Math.sin(t * 7) : lick > 0 ? -1.2 + 0.6 * Math.sin(lick * Math.PI) : 0;
      tonguePiv.scale.y = mo === 'tongue' ? 1 + 0.15 * Math.sin(t * 7) : lick > 0 ? 1 : 0.6;
      Object.assign(st, { eyes: o.eyes || 'happy', brows: o.brows || null, look: o.look || 0, lookY: o.lookY || 0 });
      st.blink = st.eyes === 'normal' && (t % 2.6) < 0.1;
      const key = `${st.eyes}|${st.brows}|${st.look.toFixed(2)}|${st.lookY.toFixed(2)}|${st.blink}`;
      if (key !== lastFace) { drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true; lastFace = key; }
    },
  };
}

// ------------------------------------------------------------------ 双马尾主人
// 深棕方块头发 + 齐刘海 + 两条一节节的马尾 (黄发圈) + 小雏菊发卡, 大眼睛;
// 薰衣草紫星星卫衣 (奶白袖口/下摆) + 奶白短裤 + 白袜 (黄边) + 白鞋蓝底
const starTexS = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b597dc'; g.fillRect(0, 0, w, h);
  const r = rng(31);
  const star = (x, y, s, c, a) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const an = a - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.cos(an), y + rr * Math.sin(an)); } g.fill(); };
  for (let i = 0; i < 9; i++) {
    const x = (i % 3) * 85 + 30 + r() * 25, y = Math.floor(i / 3) * 85 + 30 + r() * 25;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) star(x + dx, y + dy, 13, i % 2 ? '#f2c040' : '#ffffff', r());
  }
});
starTexS.wrapS = starTexS.wrapT = THREE.RepeatWrapping;

function drawTwinFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,120,130,0.55)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 186, 28, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[98, -1], [202, 1]]) {
    const ey = 132;
    if (s.blink || s.smile) {
      g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); if (s.smile) g.arc(ex, ey + 10, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 24, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      continue;
    }
    const k = s.shock ? 1.12 : 1, lx = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 28 * k, 34 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a3e22'; g.beginPath(); g.ellipse(ex + lx, ey + 3, 22 * k, 29 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1414'; g.beginPath(); g.ellipse(ex + lx, ey + 5, s.shock ? 8 : 12, s.shock ? 11 : 17, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 8 + lx, ey - 9, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 15, 4, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 29 * k, 35 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 4;   // 睫毛
    for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(ex + sx * (14 + j * 7), ey - 30 + j * 6); g.lineTo(ex + sx * (26 + j * 9), ey - 42 + j * 6); g.stroke(); }
  }
  g.strokeStyle = '#8a4a2c'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [ex, sx] of [[98, -1], [202, 1]]) {
    const y0 = s.shock ? 66 : s.worried ? 76 : 78;
    g.beginPath(); g.moveTo(ex - 22, y0 + (s.worried ? -sx * 6 : 0)); g.quadraticCurveTo(ex, y0 - 10, ex + 22, y0 + (s.worried ? sx * 6 : 0)); g.stroke();
  }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 12, 16, 0, 0, 7); g.fill(); }
  else if (s.smile) { g.fillStyle = '#c8506a'; g.beginPath(); g.arc(150, 204, 16, 0, Math.PI); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 200, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makeTwinGirl() {
  const root = new THREE.Group();
  const top = std('#ffffff', { map: starTexS }), cream = std('#f3e3d6'), skin = std('#f2c2a4'), hair = std('#3e1c20'), hairHi = std('#55282c');
  const white = std('#f6eeee'), tie = std('#f2c040'), sole = std('#7fb6ec');
  // 腿 + 袜子 + 鞋
  // 腿: 膝盖处可弯 (跪下时小腿往后平放)
  const shins = [], hips = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.17, 1.07, 0); root.add(hip); hips.push(hip);   // 髋关节: 跑步时摆腿
    const l = box(0.22, 0.5, 0.24, skin, 0.06); l.position.set(0, -0.25, 0); hip.add(l);
    const knee = new THREE.Group(); knee.position.set(0, -0.5, 0); hip.add(knee);
    const so = box(0.24, 0.42, 0.26, white, 0.06); so.position.set(0, -0.21, 0); knee.add(so);
    const band = box(0.26, 0.06, 0.28, tie, 0.03); band.position.set(0, 0, 0); knee.add(band);
    const sh = box(0.28, 0.14, 0.38, white, 0.05); sh.position.set(0, -0.47, 0.05); knee.add(sh);
    const sl = box(0.29, 0.04, 0.39, sole, 0.02); sl.position.set(0, -0.55, 0.05); knee.add(sl);
    shins.push(knee);
  }
  const shorts = box(0.7, 0.34, 0.44, cream, 0.08); shorts.position.y = 1.2; root.add(shorts);
  const hem = box(0.84, 0.12, 0.52, cream, 0.05); hem.position.y = 1.4; root.add(hem);
  const torso = box(0.8, 0.66, 0.48, top, 0.1); torso.position.y = 1.76; root.add(torso);
  const collar = box(0.36, 0.06, 0.06, cream, 0.03); collar.position.set(0, 2.06, 0.24); root.add(collar);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.14; root.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.0, 0); root.add(piv);
    const sl = box(0.24, 0.66, 0.26, top, 0.08); sl.position.y = -0.3; piv.add(sl);
    const cf = box(0.27, 0.1, 0.29, cream, 0.04); cf.position.y = -0.66; piv.add(cf);
    const hnd = box(0.2, 0.18, 0.22, skin, 0.06); hnd.position.y = -0.79; piv.add(hnd);
    const hg = new THREE.Group(); hg.position.y = -0.8; piv.add(hg);
    arms.push(piv); hands.push(hg);
  }
  // 头
  const headG = new THREE.Group(); headG.position.y = 2.2; root.add(headG);
  const h = box(0.9, 0.8, 0.8, skin, 0.1); h.position.y = 0.4; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.74), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.36, 0.405); headG.add(face);
  const cap = box(1.0, 0.24, 0.92, hair, 0.1); cap.position.y = 0.86; headG.add(cap);
  const back_ = box(0.98, 0.9, 0.2, hair, 0.08); back_.position.set(0, 0.42, -0.38); headG.add(back_);
  for (let i = 0; i < 5; i++) { const b = box(0.19, 0.2 + (i % 2) * 0.05, 0.12, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.38 + i * 0.19, 0.7 - (i % 2) * 0.03, 0.42); headG.add(b); }
  const locks = [];
  for (const sx of [-1, 1]) { const lk = box(0.14, 0.72, 0.16, hair, 0.05); lk.position.set(sx * 0.46, 0.38, 0.3); headG.add(lk); locks.push(lk);
    const sd = box(0.12, 0.8, 0.6, hair, 0.05); sd.position.set(sx * 0.48, 0.42, -0.05); headG.add(sd); }
  // 马尾: 一节一节的链
  const tails = [];
  for (const sx of [-1, 1]) {
    const base = new THREE.Group(); base.position.set(sx * 0.5, 0.82, -0.18); headG.add(base);
    const ring = box(0.2, 0.2, 0.2, tie, 0.06); base.add(ring);
    let p = base; const segs = [];
    for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.y = i ? -0.2 : -0.06; const m = box(0.2 - i * 0.012, 0.24, 0.2 - i * 0.012, i % 2 ? hairHi : hair, 0.06); m.position.y = -0.1; s.add(m); p.add(s); p = s; segs.push(s); }
    tails.push({ base, segs, sx });
  }
  // 小雏菊发卡
  const daisy = new THREE.Group(); daisy.position.set(0.3, 0.82, 0.46); headG.add(daisy);
  for (let i = 0; i < 5; i++) { const pg = new THREE.Group(); pg.rotation.z = i * Math.PI * 2 / 5; const pe = box(0.07, 0.13, 0.03, '#ffffff', 0.02); pe.position.y = 0.08; pg.add(pe); daisy.add(pg); }
  const dc = box(0.07, 0.07, 0.05, tie, 0.02); dc.position.z = 0.02; daisy.add(dc);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, smile: false, worried: false, look: 0 };
  let lastFace = '';
  return {
    root, arms, hands, headG,
    // o: armL/armR: [x, z] 手臂转角, headYaw, shock, smile, worried, blow 0..1 (风吹头发)
    update(t, o = {}) {
      root.visible = true;
      const kneel = o.kneel || 0;   // 0 站 .. 1 跪坐
      root.position.y = (o.y || 0) + 0.015 * Math.sin(t * 2.4) - 0.47 * kneel;
      const run = o.run || 0;   // 跑步: 摆腿、屈膝、身体上下颠
      hips.forEach((h, i) => { h.rotation.x = run * 0.75 * Math.sin(t * 13 + i * Math.PI); });
      shins.forEach((k, i) => { k.rotation.x = 1.57 * kneel + run * 0.6 * Math.max(0, Math.sin(t * 13 + i * Math.PI + 1.2)); });
      root.position.y += run * 0.08 * Math.abs(Math.sin(t * 13));
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      Object.assign(st, { shock: !!o.shock, smile: !!o.smile, worried: !!o.worried, look: o.look ?? 0.5 * Math.sin(t * 0.7) });
      st.blink = (t % 2.9) < 0.11 && !o.shock;
      const key = JSON.stringify(st);
      if (key !== lastFace) { drawTwinFace(faceTex.userData.g, st); faceTex.needsUpdate = true; lastFace = key; }
      const L_ = o.armL || [0, -0.12 - 0.03 * Math.sin(t * 2.4)], R_ = o.armR || [0, 0.12 + 0.03 * Math.sin(t * 2.4)];
      arms[0].rotation.set(L_[0] + (o.armL ? 0 : run * 0.7 * Math.sin(t * 13 + Math.PI)), 0, L_[1]); arms[1].rotation.set(R_[0], 0, R_[1]);
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.05 * Math.sin(t * 1.1));
      daisy.rotation.z = 0.2 * Math.sin(t * 2);
      const blow = o.blow || 0;
      tails.forEach(({ base, segs, sx }, k) => {
        // 平时: 左边那条往外翘, 右边垂着; 风吹: 往后甩
        base.rotation.set(-0.1 - blow * (1.2 + 0.25 * Math.sin(t * 14 + k)), 0, sx * (k === 0 ? -0.9 : -0.25) * -1 * (1 - blow * 0.4) + 0.08 * Math.sin(t * 2 + k));
        segs.forEach((s, j) => { s.rotation.z = (k === 0 ? 0.22 : 0.05) * -sx + (0.06 + blow * 0.25) * Math.sin(t * (2.2 + blow * 12) - j * 0.6 + k); s.rotation.x = -blow * 0.15 * Math.sin(t * 13 + j); });
      });
      locks.forEach((lk, i) => { lk.rotation.x = -blow * (0.6 + 0.2 * Math.sin(t * 15 + i)); lk.position.z = 0.3 - blow * 0.1; });
    },
  };
}

// ------------------------------------------------------------------ 吹风机 (原点 = 手握的地方, 风口朝 +z)
export function makeDryer() {
  const root = new THREE.Group();
  const pink = std('#ff8fb6', { roughness: 0.45 }), pinkDk = std('#e86f9a', { roughness: 0.5 }), yel = std('#ffd45a', { roughness: 0.5 });
  const handle = mesh(rbox(0.13, 0.42, 0.16, 0.05), yel); handle.position.set(0, 0.16, -0.05); root.add(handle);
  const barrel = mesh(rbox(0.3, 0.3, 0.6, 0.12), pink); barrel.position.set(0, 0.46, 0.02); root.add(barrel);
  const nozzle = mesh(rbox(0.22, 0.2, 0.16, 0.05), pinkDk); nozzle.position.set(0, 0.46, 0.38); root.add(nozzle);
  const grill = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20), std('#fff2e0')); grill.rotation.x = Math.PI / 2; grill.position.set(0, 0.46, -0.29); root.add(grill);
  const led = mesh(rbox(0.05, 0.05, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: '#7dffb0', emissive: '#3dff8a', emissiveIntensity: 2 }));
  led.position.set(0, 0.62, 0.05); root.add(led);
  // 风: 一束半透明的风线, 从风口往前飞
  const wind = new THREE.Group(); wind.position.set(0, 0.46, 0.46); root.add(wind);
  const r = rng(5), streaks = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    m.userData = { ph: r(), a: r() * Math.PI * 2, rr: r(), sp: 0.8 + r() * 0.5, lvl: 1 + Math.floor(r() * 5) };
    wind.add(m); streaks.push(m);
  }
  root.traverse(o => { if (o.isMesh && o.parent !== wind) o.castShadow = true; });
  return {
    root, wind,
    // level 0..5, len: 风能吹多远, warm: 暖风 (偏橙)
    update(t, level = 0, len = 2.4, warm = false) {
      root.visible = true;
      led.material.color.set(level >= 5 ? '#ff4d6d' : level >= 3 ? '#ffc94d' : '#7dffb0'); led.material.emissive.copy(led.material.color);
      root.position.x = level > 0 ? 0.004 * level * Math.sin(t * 70) : 0;
      streaks.forEach(m => {
        const u = m.userData, on = level > 0 && u.lvl <= Math.max(1, level + (level >= 5 ? 1 : 0)) ;
        m.visible = on; if (!on) return;
        const sp = 1.2 + level * 0.9;
        const f = (t * sp * u.sp + u.ph) % 1;
        const spread = 0.06 + f * (0.18 + level * 0.06) * u.rr;
        m.position.set(Math.cos(u.a) * spread, Math.sin(u.a) * spread, f * len * (0.7 + level * 0.12));
        m.scale.z = 0.6 + level * 0.25;
        m.material.color.set(warm ? '#ffd2a8' : '#ffffff');
        m.material.opacity = Math.sin(Math.PI * f) * (0.35 + level * 0.09);
      });
    },
  };
}
