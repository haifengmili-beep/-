// 女主人 · 可换装版: 发型 / 上衣 / 下装 / 配色 都可以自由组合. makeGirl('D' | 'E' | 'F') 或 makeGirl({...自定义})
import * as THREE from 'three';
import { clamp, rng, canvasTex, std, mesh, box, drawGirlFace } from './lib.js';

// ------------------------------------------------------------------ 花纹贴图 (无缝平铺)
const texCache = {};
export function patTex(kind, base, cols) {
  const key = kind + base + cols.join();
  if (texCache[key]) return texCache[key];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(kind.length * 7 + 3);
    const tile = (fn, n = 3) => {
      for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
        const s_ = w / n, x = gx * s_ + s_ * 0.35 + (gy % 2) * s_ * 0.45 + r() * 10, y = gy * s_ + s_ * 0.35 + r() * 10, a = (r() - 0.5) * 0.7, k = gx + gy;
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h], [w, -h], [-w, h]]) fn(x + dx, y + dy, a, k);
      }
    };
    const dot = (x, y, rr, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); };
    if (kind === 'tulip') tile((x, y, a, k) => {
      if (k % 2) return dot(x, y, 4.5, 'rgba(255,255,255,0.8)');
      g.save(); g.translate(x, y); g.rotate(a); g.scale(2, 2);
      g.strokeStyle = '#7cc98f'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 18); g.stroke();
      g.fillStyle = '#7cc98f'; g.beginPath(); g.ellipse(5, 13, 6, 2.6, -0.6, 0, 7); g.fill();
      g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(-9, -8); g.lineTo(-4.5, -3); g.lineTo(0, -10); g.lineTo(4.5, -3); g.lineTo(9, -8); g.quadraticCurveTo(10, 4, 0, 5); g.quadraticCurveTo(-10, 4, -9, -8); g.fill();
      g.restore();
    });
    if (kind === 'strawberry') tile((x, y, a, k) => {
      if (k % 2) return dot(x, y, 4, 'rgba(255,255,255,0.85)');
      g.save(); g.translate(x, y); g.rotate(a); g.scale(1.9, 1.9);
      g.fillStyle = cols[0]; g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(0, -10, 10, -4); g.quadraticCurveTo(8, 10, 0, 14); g.quadraticCurveTo(-8, 10, -10, -4); g.fill();
      g.fillStyle = '#5fbf7a'; for (const dx of [-6, 0, 6]) { g.beginPath(); g.ellipse(dx, -7, 4, 2.4, dx * 0.08, 0, 7); g.fill(); }
      g.fillStyle = '#ffe9a8'; for (const [sx, sy] of [[-4, 0], [3, 1], [-1, 6], [5, 6], [-5, 6]]) { g.beginPath(); g.ellipse(sx, sy, 1, 1.5, 0, 0, 7); g.fill(); }
      g.restore();
    });
    if (kind === 'stripe') { g.fillStyle = cols[0]; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 14); }
    if (kind === 'star') tile((x, y, a, k) => {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cols[k % cols.length]; g.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 17, an = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      g.closePath(); g.fill(); g.restore();
    });
    if (kind === 'heart') tile((x, y, a, k) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(2, 2); g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-10, -2, -6, -10, 0, -4); g.bezierCurveTo(6, -10, 10, -2, 0, 6); g.fill(); g.restore();
    });
    if (kind === 'dots') tile((x, y, a, k) => dot(x, y, 9, cols[k % cols.length]), 4);
    if (kind === 'plaid') {
      g.globalAlpha = 0.45; g.fillStyle = cols[0];
      for (let i = 0; i < w; i += 64) { g.fillRect(i, 0, 26, h); g.fillRect(0, i, w, 26); }
      g.globalAlpha = 0.9; g.fillStyle = cols[1]; for (let i = 0; i < w; i += 64) { g.fillRect(i + 40, 0, 4, h); g.fillRect(0, i + 40, w, 4); }
      g.globalAlpha = 1;
    }
    if (kind === 'pleat') { g.fillStyle = cols[0]; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 5, h); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache[key] = t; return t;
}

// ------------------------------------------------------------------ 六套造型
export const LOOKS = {
  D: { name: '双马尾 · 星星卫衣 + 短裤', sub: '薰衣草紫 + 奶白', hair: 'twintails', bangs: 'air', hairC: ['#3c2a2e', '#5c4048'], acc: '#ffd76a',
       top: 'sweat', topC: '#c9b3ee', topDk: '#a98fdc', pat: ['star', ['#ffffff', '#ffd76a']], trim: '#fff6ea',
       bottom: 'shorts', botC: '#fff6ea', botDk: '#ecdcc4', socks: 'knee', shoe: 'sneaker', shoeC: '#86bdf0' },
  E: { name: '长卷发 + 棒球帽 · 爱心大T + 牛仔短裤', sub: '天空蓝 + 玫瑰粉', hair: 'wavy', bangs: 'side', hat: 'cap', hatC: '#ff8fab', hairC: ['#9a6448', '#bb8464'], acc: '#ff8fab',
       top: 'tee', topC: '#86bdf0', topDk: '#5f9fdf', pat: ['heart', ['#ffffff', '#ff8fab']], trim: '#ffffff', long: true,
       bottom: 'shorts', botC: '#9cc4ea', botDk: '#7aa9d8', socks: 'ankle', shoe: 'sneaker', shoeC: '#ffffff' },
  F: { name: '低麻花辫 · 波点开衫 + 格纹裙', sub: '奶油黄 + 樱花粉', hair: 'braids', bangs: 'air', hairC: ['#6b4134', '#8a5a46'], acc: '#ff8fab',
       top: 'cardigan', topC: '#fff0b8', topDk: '#f2d97a', pat: ['dots', ['#ffffff', '#ffc2d6']], trim: '#ffffff',
       bottom: 'pleated', botC: '#ffd3e0', botDk: '#f5a9c2', botPat: ['plaid', ['#f08fb2', '#ffffff']], socks: 'knee', shoe: 'mary', shoeC: '#8a5a42' },
};

export function makeGirl(look = 'E') {
  const L = typeof look === 'string' ? LOOKS[look] : look;
  const root = new THREE.Group();
  const skin = std('#f9d6c0'), white = std('#ffffff');
  const hair = std(L.hairC[0]), hairHi = std(L.hairC[1]), acc = std(L.acc);
  const cloth = std('#ffffff', { map: patTex(L.pat[0], L.topC, L.pat[1]) }), clothDk = std(L.topDk), trim = std(L.trim);
  const bot = L.botPat ? std('#ffffff', { map: patTex(L.botPat[0], L.botC, L.botPat[1]) }) : std(L.botC), botDk = std(L.botDk);
  const shoeM = std(L.shoeC);
  const swingers = [];   // 会晃的东西: [group, axis, amp, speed, phase]
  // ---------------- 腿 + 袜子 + 鞋
  const legs = [];
  const longPants = L.bottom === 'jeans' || L.bottom === 'overalls';
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 1.3, 0); root.add(piv);
    if (longPants) {
      const l = box(0.25, 1.02, 0.27, bot, 0.05); l.position.y = -0.55; piv.add(l);
      const roll = box(0.27, 0.09, 0.29, botDk, 0.03); roll.position.y = -1.04; piv.add(roll);
    } else {
      const l = box(0.2, 1.06, 0.22, skin, 0.06); l.position.y = -0.6; piv.add(l);
      if (L.bottom === 'shorts') { const sh_ = box(0.27, 0.3, 0.29, bot, 0.05); sh_.position.y = -0.1; piv.add(sh_); const cf = box(0.28, 0.06, 0.3, botDk, 0.02); cf.position.y = -0.25; piv.add(cf); }
      if (L.socks === 'knee') { const so = box(0.22, 0.46, 0.24, white, 0.05); so.position.y = -0.92; piv.add(so); const band = box(0.23, 0.05, 0.25, acc, 0.02); band.position.y = -0.72; piv.add(band); }
    }
    if (L.socks === 'ankle' && !longPants) { const so = box(0.22, 0.12, 0.24, white, 0.04); so.position.y = -1.1; piv.add(so); }
    if (longPants) { const ank = box(0.16, 0.06, 0.16, skin, 0.03); ank.position.y = -1.11; piv.add(ank); }
    if (L.shoe === 'sneaker') {
      const sh = box(0.27, 0.15, 0.38, L.shoeC === '#ffffff' ? std('#f4f4f8') : white, 0.05); sh.position.set(0, -1.21, 0.05); piv.add(sh);
      const sole = box(0.28, 0.04, 0.39, L.shoeC === '#ffffff' ? std('#ff8fab') : shoeM, 0.02); sole.position.set(0, -1.27, 0.05); piv.add(sole);
      const lace = box(0.12, 0.03, 0.12, L.shoeC === '#ffffff' ? std('#ff8fab') : shoeM, 0.01); lace.position.set(0, -1.13, 0.14); piv.add(lace);
    } else {
      const sh = box(0.26, 0.13, 0.36, shoeM, 0.05); sh.position.set(0, -1.22, 0.05); piv.add(sh);
      const strap = box(0.27, 0.03, 0.06, shoeM, 0.01); strap.position.set(0, -1.13, 0.06); piv.add(strap);
    }
    legs.push(piv);
  }
  // ---------------- 下装 (腰/裙子/背带)
  if (L.bottom === 'jeans' || L.bottom === 'shorts') { const hips = box(0.74, 0.2, 0.44, bot, 0.06); hips.position.y = 1.32; root.add(hips); }
  let skirt = null;
  if (L.bottom === 'pleated') {
    skirt = mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.5, 16, 1, true), bot); skirt.material.side = THREE.DoubleSide;
    skirt.scale.z = 0.78; skirt.position.y = 1.22; root.add(skirt);
    const wb = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 16), botDk); wb.scale.z = 0.78; wb.position.y = 1.47; root.add(wb);
  }
  if (L.bottom === 'overalls') {
    const hips = box(0.76, 0.24, 0.46, bot, 0.06); hips.position.y = 1.32; root.add(hips);
    const bib = box(0.5, 0.46, 0.06, bot, 0.04); bib.position.set(0, 1.62, 0.27); root.add(bib);
    const pk = box(0.24, 0.14, 0.03, botDk, 0.02); pk.position.set(0, 1.62, 0.31); root.add(pk);
    for (const sx of [-1, 1]) {
      const strap = box(0.1, 0.62, 0.05, bot, 0.02); strap.position.set(sx * 0.2, 2.0, 0.24); root.add(strap);
      const strapB = box(0.1, 0.7, 0.05, bot, 0.02); strapB.position.set(sx * 0.2, 1.85, -0.27); root.add(strapB);
      const btn = box(0.07, 0.07, 0.04, std('#ffffff', { metalness: 0.3, roughness: 0.4 }), 0.02); btn.position.set(sx * 0.2, 1.8, 0.29); root.add(btn);
    }
  }
  // ---------------- 上衣
  const tuck = L.bottom === 'pleated' || L.bottom === 'overalls';
  const tH = tuck ? 0.72 : 0.86, tY = tuck ? 1.9 : 1.83;
  const torso = box(0.84, tH, 0.5, cloth, 0.12); torso.position.y = tY; root.add(torso);
  if (!tuck) { const hem = box(0.86, 0.1, 0.52, L.top === 'tee' ? clothDk : trim, 0.04); hem.position.y = tY - tH / 2 + 0.03; root.add(hem); }
  const strings = [];
  if (L.top === 'hoodie') {
    const pocket = box(0.5, 0.2, 0.04, clothDk, 0.03); pocket.position.set(0, 1.6, 0.26); root.add(pocket);
    const hood = box(0.7, 0.3, 0.2, cloth, 0.1); hood.position.set(0, 2.2, -0.3); hood.rotation.x = 0.3; root.add(hood);
    const rim = box(0.62, 0.08, 0.36, trim, 0.04); rim.position.set(0, 2.25, -0.12); root.add(rim);
    for (const sx of [-1, 1]) {
      const sp = new THREE.Group(); sp.position.set(sx * 0.11, 2.2, 0.27); root.add(sp);
      const s_ = box(0.035, 0.26, 0.03, trim, 0.01); s_.position.y = -0.13; sp.add(s_);
      const tip = box(0.05, 0.06, 0.05, acc, 0.015); tip.position.y = -0.28; sp.add(tip);
      strings.push(sp);
    }
  } else if (L.top === 'cardigan') {
    const inner = box(0.24, tH - 0.06, 0.04, white, 0.02); inner.position.set(0, tY, 0.25); root.add(inner);
    for (const sx of [-1, 1]) { const edge = box(0.04, tH - 0.04, 0.05, trim, 0.01); edge.position.set(sx * 0.13, tY, 0.26); root.add(edge); }
    for (let i = 0; i < 3; i++) { const b_ = box(0.05, 0.05, 0.04, acc, 0.015); b_.position.set(0.17, tY + 0.2 - i * 0.2, 0.27); root.add(b_); }
    const collar = box(0.5, 0.08, 0.3, trim, 0.03); collar.position.set(0, 2.24, 0.06); root.add(collar);
  } else {
    const collar = box(0.36, 0.06, 0.06, L.top === 'tee' ? clothDk : trim, 0.02); collar.position.set(0, 2.22, 0.24); root.add(collar);
  }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.28; root.add(neck);
  // ---------------- 手臂
  const arms = [];
  const shortSleeve = L.top === 'tee';
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.12, 0); root.add(piv);
    if (shortSleeve) {
      const sl = box(0.3, L.long ? 0.42 : 0.3, 0.34, cloth, 0.08); sl.position.y = L.long ? -0.17 : -0.1; piv.add(sl);
      const a = box(0.16, 0.6, 0.18, skin, 0.05); a.position.y = -0.52; piv.add(a);
    } else {
      const sl = box(0.26, 0.74, 0.3, cloth, 0.08); sl.position.y = -0.36; piv.add(sl);
      const cuff = box(0.24, 0.1, 0.28, trim, 0.03); cuff.position.y = -0.76; piv.add(cuff);
    }
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.88; piv.add(hnd);
    arms.push(piv);
  }
  // ---------------- 头 + 脸
  const headG = new THREE.Group(); headG.position.y = 2.33; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // ---------------- 头发: 通用底 (头顶 + 后脑 + 两侧)
  const top = box(0.92, 0.2, 0.84, hair, 0.09); top.position.y = 0.88; headG.add(top);
  const backLen = L.hair === 'bob' ? 0.92 : L.hair === 'wavy' ? 0.9 : 0.72;
  const backH = box(0.94, backLen, 0.14, hair, 0.05); backH.position.set(0, 0.88 - backLen / 2 + 0.02, -0.42); headG.add(backH);
  const sideLen = L.hair === 'bob' ? 0.86 : 0.6;
  for (const sx of [-1, 1]) { const sd = box(0.09, sideLen, 0.66, hair, 0.04); sd.position.set(sx * 0.47, 0.86 - sideLen / 2, -0.05); headG.add(sd); }
  // 刘海
  if (L.bangs === 'air') {
    [[-0.27, 0.18], [-0.09, 0.15], [0.09, 0.17], [0.27, 0.13]].forEach(([x, hh], i) => {
      const b = box(0.16, hh, 0.06, i % 2 ? hairHi : hair, 0.03); b.position.set(x, 0.84 - hh / 2, 0.4); b.rotation.z = 0.1 * (i % 2 ? 1 : -1); headG.add(b);
    });
  } else if (L.bangs === 'blunt') {
    const b = box(0.86, 0.24, 0.08, hair, 0.04); b.position.set(0, 0.74, 0.4); headG.add(b);
    const b2 = box(0.5, 0.05, 0.09, hairHi, 0.02); b2.position.set(-0.1, 0.8, 0.41); headG.add(b2);
  } else if (L.bangs === 'side') {
    const b = box(0.62, 0.17, 0.08, hair, 0.04); b.position.set(-0.12, 0.76, 0.4); b.rotation.z = -0.22; headG.add(b);
    const b2 = box(0.3, 0.1, 0.09, hairHi, 0.03); b2.position.set(0.25, 0.79, 0.4); b2.rotation.z = -0.3; headG.add(b2);
  }
  // 脸旁两缕 (外翘)
  const side = [];
  if (L.hair !== 'bob') for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.4, 0.8, 0.36); headG.add(piv);
    const s1 = box(0.09, 0.46, 0.07, hairHi, 0.035); s1.position.y = -0.23; piv.add(s1);
    const s2 = box(0.09, 0.13, 0.07, hairHi, 0.035); s2.position.set(sx * 0.035, -0.5, 0); s2.rotation.z = sx * 0.6; piv.add(s2);
    side.push(piv);
  }
  // 方块链 (马尾/双马尾/麻花辫/卷发) 工具
  const chain = (parent, n, len, w0, w1, mats, zig = 0) => {
    const segs = []; let p = parent;
    for (let i = 0; i < n; i++) {
      const g_ = new THREE.Group(); g_.position.y = i ? -len : 0; p.add(g_);
      const w_ = w0 + (w1 - w0) * i / Math.max(1, n - 1);
      const s_ = box(w_, len * 1.08, w_ * 0.9, mats[i % mats.length], Math.min(0.06, w_ * 0.3)); s_.position.set(zig ? (i % 2 ? zig : -zig) : 0, -len / 2, 0); g_.add(s_);
      segs.push(g_); p = g_;
    }
    return segs;
  };
  const scrunchie = (parent, r = 0.11) => { const s_ = mesh(new THREE.TorusGeometry(r, 0.05, 8, 16), acc); s_.rotation.x = Math.PI / 2; parent.add(s_); return s_; };
  const chains = [];   // {piv, segs, base:[x,z], amp}
  if (L.hair === 'buns') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.96, -0.08); piv.rotation.z = -sx * 0.25; headG.add(piv);
      scrunchie(piv, 0.12).position.y = 0.02;
      const bun = box(0.3, 0.28, 0.3, hair, 0.12); bun.position.y = 0.17; piv.add(bun);
      const hi = box(0.12, 0.06, 0.06, hairHi, 0.02); hi.position.set(-0.05, 0.25, 0.14); piv.add(hi);
      swingers.push({ g: piv, bun: true, ph: sx });
    }
  }
  if (L.hair === 'ponytail') {   // 高马尾: 从头顶后方翘出来, 甩到身后, 侧面能看到
    const piv = new THREE.Group(); piv.position.set(0, 0.95, -0.36); headG.add(piv);
    scrunchie(piv, 0.12);
    const segs = chain(piv, 7, 0.21, 0.28, 0.12, [hair, hairHi]);
    chains.push({ piv, segs, bx: 1.7, bz: 0.55, amp: 0.3, curl: 0.2 });
  }
  if (L.hair === 'twintails') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.48, 0.86, -0.1); headG.add(piv);
      scrunchie(piv, 0.1).rotation.y = Math.PI / 2;
      const segs = chain(piv, 6, 0.19, 0.22, 0.1, [hair, hairHi]);
      chains.push({ piv, segs, bx: 0.15, bz: sx * 0.75, amp: 0.22, curl: -sx * 0.1, sideways: sx });
    }
  }
  if (L.hair === 'braids') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.42, 0.2, -0.12); headG.add(piv);
      const segs = chain(piv, 7, 0.13, 0.16, 0.12, [hair, hairHi], 0.025);
      const tie = mesh(new THREE.TorusGeometry(0.06, 0.035, 6, 12), acc); tie.rotation.x = Math.PI / 2; tie.position.y = -0.14; segs[6].add(tie);
      const tuft = box(0.12, 0.12, 0.12, hairHi, 0.04); tuft.position.y = -0.22; segs[6].add(tuft);
      chains.push({ piv, segs, bx: -0.35, bz: sx * 0.12, amp: 0.08, curl: 0 });
    }
  }
  if (L.hair === 'wavy') {   // 长卷发: 背后宽宽一片波浪 + 两侧垂到胸前
    for (const sx of [-1, 0, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.42, sx === 0 ? -0.46 : -0.36); headG.add(piv);
      const segs = chain(piv, 5, 0.2, 0.34, 0.24, [hair, hairHi], 0.035);
      chains.push({ piv, segs, bx: 0.05, bz: 0, amp: 0.06, curl: 0 });
    }
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.45, 0.32, 0.12); headG.add(piv);
      const segs = chain(piv, 5, 0.18, 0.18, 0.12, [hairHi, hair], 0.03);
      chains.push({ piv, segs, bx: -0.12, bz: sx * 0.1, amp: 0.07, curl: 0 });
    }
  }
  if (L.hair === 'bob') {   // 波波头: 发尾内扣
    for (const sx of [-1, 1]) { const e = box(0.16, 0.12, 0.62, hairHi, 0.05); e.position.set(sx * 0.43, 0.0, -0.06); e.rotation.z = -sx * 0.4; headG.add(e); }
    const eb = box(0.9, 0.12, 0.18, hairHi, 0.05); eb.position.set(0, 0.0, -0.38); eb.rotation.x = 0.4; headG.add(eb);
  }
  // 帽子
  let hat = null;
  if (L.hat === 'beret') {
    hat = new THREE.Group(); hat.position.set(0.12, 1.02, -0.02); hat.rotation.z = -0.22; headG.add(hat);
    const cap = mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.16, 20), std(L.hatC)); hat.add(cap);
    const nub = box(0.06, 0.1, 0.06, std(L.hatC), 0.02); nub.position.y = 0.12; hat.add(nub);
  }
  if (L.hat === 'cap') {
    hat = new THREE.Group(); hat.position.set(0, 0.92, 0); headG.add(hat);
    const crown = box(0.96, 0.26, 0.9, std(L.hatC), 0.14); crown.position.y = 0.06; hat.add(crown);
    const brim = box(0.78, 0.05, 0.42, std(L.hatC), 0.03); brim.position.set(0, -0.05, 0.6); brim.rotation.x = 0.1; hat.add(brim);
    const btn = box(0.08, 0.05, 0.08, white, 0.02); btn.position.y = 0.21; hat.add(btn);
    const logo = box(0.2, 0.14, 0.02, white, 0.02); logo.position.set(0, 0.08, 0.455); hat.add(logo);
    const heart = box(0.08, 0.08, 0.02, std(L.acc), 0.02); heart.position.set(0, 0.08, 0.465); heart.rotation.z = Math.PI / 4; hat.add(heart);
  }
  // 发夹 (没戴帽子时): 白色小雏菊
  let clip = null;
  {
    clip = new THREE.Group(); clip.position.set(0.36, 0.78, 0.42); clip.scale.setScalar(0.75); headG.add(clip);
    for (let k = 0; k < 5; k++) { const p = box(0.08, 0.13, 0.05, white, 0.03); const a = k / 5 * Math.PI * 2; p.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0); p.rotation.z = -a; clip.add(p); }
    const ctr = box(0.07, 0.07, 0.07, std('#ffd76a'), 0.02); ctr.position.z = 0.02; clip.add(ctr);
  }
  // 卷起的报纸 (拿在右手 arms[0])
  const paper = new THREE.Group(); paper.visible = false; arms[0].add(paper); paper.position.set(0, -0.92, 0.05);
  { const pm = std('#f4efe2'), pl = std('#9a9488');
    const roll = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.9, 12), pm); roll.rotation.x = Math.PI / 2; roll.position.z = 0.28; paper.add(roll);
    for (const z of [0.0, 0.5]) { const ln = mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.04, 12), pl); ln.rotation.x = Math.PI / 2; ln.position.z = z + 0.05; paper.add(ln); } }
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.45, 0.08, hair, 0.03); s_.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (clip) clip.visible = !hat;
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, look: L, headG, arms, legs, paper, hat, clip,
    update(t, o = {}) {
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      st.mood = o.mood || 'normal'; st.blink = st.blink && st.mood !== 'angry' && !o.noBlink; st.tears = o.tears || 0; st.red = o.red || 0; st.t = t;
      drawGirlFace2(faceTex.userData.g, st, t); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      paper.visible = !!o.paper;
      if (o.slap !== undefined) arms[0].rotation.set(-0.6 - 1.6 * o.slap, 0, -0.15);     // 0 = 举高 ... 1 = 拍下
      if (o.palm !== undefined) { for (const a of arms) a.rotation.set(-1.3 + 0.5 * o.palm, 0, 0); }   // 双手前伸, palm 越大越低
      if (o.hug !== undefined) { arms[0].rotation.set(-1.1, 0, 0.5 * o.hug); arms[1].rotation.set(-1.1 - 0.25 * o.hug, 0, -0.5 * o.hug); }
      if (o.armL) arms[0].rotation.set(...o.armL);
      if (o.armR) arms[1].rotation.set(...o.armR);
      const wk = o.walk ? Math.sin(t * 7) * 0.4 : 0;
      const cr = o.crouch || 0;
      legs[0].rotation.x = wk + 1.0 * cr - 1.5 * (o.sit || 0); legs[1].rotation.x = -wk + 1.0 * cr - 1.5 * (o.sit || 0);
      if (o.knees) { legs[0].rotation.x = legs[1].rotation.x = o.knees; }
      root.position.y += -0.66 * cr;
      const yaw = o.headYaw ?? 0.15 * Math.sin(t * 0.8);
      headG.rotation.set((o.headPitch ?? 0) + (o.nod ? 0.12 * Math.sin(t * 6) : 0), yaw, (o.headTilt ?? 0) + 0.06 * Math.sin(t * 1.1));
      if (skirt) skirt.rotation.y = 0.05 * Math.sin(t * 2.6);
      if (clip) clip.rotation.z = 0.08 * Math.sin(t * 3);
      if (hat) hat.rotation.x = 0.03 * Math.sin(t * 2);
      strings.forEach((sp, i) => { sp.rotation.z = 0.12 * Math.sin(t * 3.2 + i * 1.3); sp.rotation.x = -0.05 + 0.06 * Math.sin(t * 2.4 + i); });
      const lively = (o.walk || o.wave || o.nod) ? 2 : 1, blow = !!o.blow, sp = blow ? 12 : 3.2;
      swingers.forEach(s_ => { const k = Math.sin(t * sp + s_.ph * 1.2); const b = 0.04 * lively; s_.g.scale.set(1 + b * 0.5 * k, 1 - b * k, 1 + b * 0.5 * k); });
      // 发辫/马尾: 根部朝向 + 惯性甩动 (头转时反向甩)
      chains.forEach((c, ci) => {
        const amp = c.amp * lively * (blow ? 2.5 : 1);
        c.piv.rotation.set(c.bx + (blow ? 0.6 : 0) + 0.05 * Math.sin(t * sp * 0.6 + ci), 0, c.bz + amp * Math.sin(t * sp + ci) - yaw * 0.3);
        c.segs.forEach((g_, i) => { if (i) { g_.rotation.x = -(c.curl || 0) * (c.sideways ? 0 : 1) + 0.04 * Math.sin(t * sp - i); g_.rotation.z = (c.sideways ? c.curl : 0) + amp * 0.35 * Math.sin(t * sp - i * 0.7 + ci); } });
      });
      side.forEach((s_, i) => { s_.rotation.z = (i ? -1 : 1) * 0.04 + (blow ? 0.4 : 0.04) * Math.sin(t * (blow ? 13 : 1.8) + i); });
      strands.forEach((s_, i) => { s_.visible = blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// 带情绪的脸: normal / angry(鼓腮) / soft(心软) / shock / sad
export function drawGirlFace2(g, s, t = 0) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  const m = s.mood, red = s.red || 0;
  const puff = m === 'angry' ? 1 : 0;
  g.fillStyle = m === 'angry' ? 'rgba(240,96,120,0.75)' : 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30 + 10 * puff, 15 + 9 * puff, 0, 0, 7); g.fill(); }
  if (puff) { g.strokeStyle = 'rgba(200,70,100,0.8)'; g.lineWidth = 3; for (const x of [52, 248]) for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * 12 - 4, 182); g.lineTo(x + k * 12 + 4, 198); g.stroke(); } }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (red > 0) { g.fillStyle = `rgba(235,105,125,${0.35 * red})`; g.beginPath(); g.ellipse(ex, ey + 8, 40, 46, 0, 0, 7); g.fill(); }
    if (m === 'laugh' || m === 'cry' || (m === 'sleep' && !s.blink)) {   // 笑眯眼 ^ ^ / 哭着紧闭 / 睡着
      g.strokeStyle = '#3a2230'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
      if (m === 'laugh') g.arc(ex, ey + 14, 28, 1.15 * Math.PI, 1.85 * Math.PI);
      else if (m === 'cry') { g.arc(ex, ey + 22, 26, 1.2 * Math.PI, 1.8 * Math.PI); }
      else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    if (s.blink || m === 'soft') {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      if (m === 'soft' && !s.blink) { // 温柔的半眯眼: 下弯月 + 瞳孔一半
        g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex, ey + 8, 24, 20, 0, 0, Math.PI); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 8, ey + 14, 5, 0, 7); g.fill();
        g.beginPath(); g.moveTo(ex - 30, ey + 6); g.quadraticCurveTo(ex, ey - 6, ex + 30, ey + 6); g.stroke();
      } else { g.beginPath(); g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      continue;
    }
    const k = s.shock || m === 'shock' ? 1.15 : 1, lk = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + lk, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lk, ey + 6, 14, 19, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + lk, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + lk, ey + 18, 4.5, 0, 7); g.fill();
    if (m === 'sad' || m === 'tired' || s.tears > 0) { g.fillStyle = 'rgba(150,210,255,0.85)'; g.beginPath(); g.ellipse(ex, ey + 34, 24, 7, 0, 0, Math.PI); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(ex - 12 + lk, ey + 10, 5, 0, 7); g.fill(); }
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
    if (m === 'tired' || m === 'sad') {   // 上眼皮压下来 (哭肿 / 没精神)
      const ly = m === 'tired' ? ey - 12 : ey - 24;
      g.fillStyle = '#f9d6c0'; g.fillRect(ex - 46, ey - 50, 92, ly - (ey - 50));
      g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.beginPath(); g.moveTo(ex - 31, ly + 4); g.quadraticCurveTo(ex, ly - 3, ex + 31, ly + 4); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(ex + sx * 30, ly + 2); g.lineTo(ex + sx * 42, ly - 4); g.stroke();
    }
    if (m === 'angry') { g.fillStyle = 'rgba(249,214,192,1)'; g.beginPath(); g.moveTo(ex - 40, ey - 52); g.lineTo(ex + 40, ey - 52); g.lineTo(ex - sx * 40, ey - 18); g.closePath(); g.fill(); }
  }
  g.strokeStyle = '#6b4134'; g.lineWidth = 7; g.lineCap = 'round';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    g.beginPath();
    if (m === 'angry') { g.moveTo(ex + sx * 26, 64); g.lineTo(ex - sx * 24, 86); }
    else if (m === 'sad' || m === 'soft' || m === 'tired' || m === 'cry') { g.moveTo(ex - sx * 22, 74); g.quadraticCurveTo(ex, 66, ex + sx * 24, 82); }
    else if (m === 'shock' || s.shock) { g.moveTo(ex - 22, 66); g.quadraticCurveTo(ex, 56, ex + 22, 66); }
    else { g.moveTo(ex - 22, 80); g.quadraticCurveTo(ex, 72, ex + 22, 80); }
    g.stroke();
  }
  if (m === 'angry') { // 鼓腮 + 嘟嘴
    g.fillStyle = '#d2556f'; g.beginPath(); g.ellipse(150, 222, 10, 7, 0, 0, 7); g.fill();
    g.strokeStyle = '#b8405a'; g.lineWidth = 5; g.beginPath(); g.moveTo(138, 222); g.lineTo(162, 222); g.stroke();
  } else if (m === 'shock' || s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (m === 'laugh') {
    g.fillStyle = '#a83a56'; g.beginPath(); g.moveTo(116, 202); g.quadraticCurveTo(150, 258, 184, 202); g.closePath(); g.fill();
    g.fillStyle = '#ff8fa6'; g.beginPath(); g.ellipse(150, 228, 17, 9, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(124, 202, 52, 7);
  } else if (m === 'cry') {
    g.fillStyle = '#b5445e'; g.beginPath(); g.moveTo(124, 236); g.quadraticCurveTo(150, 200 + 3 * Math.sin(t * 18), 176, 236); g.quadraticCurveTo(150, 226, 124, 236); g.fill();
  } else if (m === 'tiny') { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.moveTo(136, 214); g.quadraticCurveTo(150, 222, 164, 212); g.stroke(); }
  else if (m === 'sad' || m === 'tired' || m === 'sleep') { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 236, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, m === 'soft' ? 22 : 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  const tr = clamp(s.tears || 0);   // 眼泪: 从眼角流到下巴, 水珠往下走
  if (tr > 0) for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const x0 = ex + sx * 8, y0 = 172, len = 90 * tr;
    g.strokeStyle = 'rgba(170,215,255,0.9)'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - sx * 6, y0 + len * 0.5, x0 - sx * 2, y0 + len); g.stroke();
    const u = (t * 0.9 + (sx > 0 ? 0.45 : 0)) % 1, dy = y0 + len + u * 50;
    if (tr > 0.5 && dy < 272) { g.fillStyle = `rgba(170,215,255,${1 - u})`; g.beginPath(); g.ellipse(x0 - sx * 2, dy, 7, 10, 0, 0, 7); g.fill(); }
  }
}
