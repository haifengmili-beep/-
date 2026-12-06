// 和女主人造型配套的小猫 / 小狗: 花纹换成同色系, 再戴上同款配饰 (领巾 / 帽子 / 蝴蝶结 / 发圈)
import * as THREE from 'three';
import { std, mesh, box, makeCat, makeDog, fishTex, speckTex } from './lib.js';
import { patTex, makeCherry } from './girl.js';

export const PETS = {
  D: { // 双马尾 · 星星卫衣: 薰衣草紫 + 柠檬黄 + 奶白
    fish: ['#a98fdc', '#ffffff', '#ffd76a', '#c9b3ee'], bones: ['#ffffff', '#c9b3ee', '#ffd76a', '#ffffff'],
    scarf: ['star', '#c9b3ee', ['#ffffff', '#ffd76a']], collar: '#ffd76a', tag: '#a98fdc',
    catHead: 'star', dogHead: 'twintails', accent: '#ffd76a',
  },
  E: { // 长卷发 + 棒球帽 · 爱心大T: 天空蓝 + 玫瑰粉
    fish: ['#5f9fdf', '#ffffff', '#ff8fab', '#86bdf0'], bones: ['#ffffff', '#86bdf0', '#ff8fab', '#ffffff'],
    scarf: ['heart', '#86bdf0', ['#ffffff', '#ff8fab']], collar: '#7aa9d8', tag: '#ff8fab',
    catHead: 'cap', dogHead: 'cap', accent: '#ff8fab',
  },
  F: { // 低麻花辫 · 波点开衫 + 格纹裙: 奶油黄 + 樱花粉
    fish: ['#f08fb2', '#ffffff', '#f2c94c', '#ffc2d6'], bones: ['#ffffff', '#ffc2d6', '#ffd76a', '#ffffff'],
    scarf: ['dots', '#fff0b8', ['#ffffff', '#ffc2d6']], collar: '#8a5a42', tag: '#ff8fab',
    catHead: 'bow', dogHead: 'bows', accent: '#ff8fab',
  },
  G: { // 外翘短发 + 发箍 · 樱桃针织马甲: 抹茶绿 + 奶咖 + 樱桃红
    fish: ['#7dbb7a', '#ffffff', '#e8455f', '#c9a079'], bones: ['#ffffff', '#a8d5a2', '#e8455f', '#ffffff'],
    scarf: ['cherry', '#a8d5a2', ['#e8455f']], collar: '#e8455f', tag: '#ffffff',
    catHead: 'headband', dogHead: 'headband', accent: '#e8455f',
  },
};

// ---------------- 配饰零件
function bandana(tex, c, w, h) {
  const m = mesh(new THREE.ConeGeometry(w, h, 3), std('#ffffff', { map: tex, emissive: new THREE.Color(c), emissiveIntensity: 0.15 }));
  m.scale.z = 0.22; m.rotation.set(Math.PI, 0, 0); return m;
}
function cap(c, w, d) {   // 迷你棒球帽 + 白色爱心标
  const g = new THREE.Group(), m = std(c);
  const crown = box(w, w * 0.32, d, m, w * 0.14); crown.position.y = w * 0.1; g.add(crown);
  const brim = box(w * 0.8, w * 0.05, d * 0.5, m, 0.02); brim.position.set(0, -w * 0.03, d * 0.68); brim.rotation.x = 0.12; g.add(brim);
  const btn = box(w * 0.1, w * 0.06, w * 0.1, std('#ffffff'), 0.01); btn.position.y = w * 0.28; g.add(btn);
  const logo = box(w * 0.22, w * 0.16, 0.02, std('#ffffff'), 0.01); logo.position.set(0, w * 0.12, d / 2 + 0.005); g.add(logo);
  const hrt = box(w * 0.09, w * 0.09, 0.02, std(c), 0.01); hrt.position.set(0, w * 0.12, d / 2 + 0.015); hrt.rotation.z = Math.PI / 4; g.add(hrt);
  return g;
}
function bow(tex, s) {    // 格纹蝴蝶结
  const g = new THREE.Group(), m = std('#ffffff', { map: tex });
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.24, 4), m); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.11; g.add(w_); }
  g.add(box(0.09, 0.09, 0.09, std('#f08fb2'), 0.03));
  for (const sx of [-1, 1]) { const tl = box(0.05, 0.16, 0.03, m, 0.01); tl.position.set(sx * 0.05, -0.1, 0); tl.rotation.z = sx * 0.3; g.add(tl); }
  g.scale.setScalar(s); return g;
}
function star(c, s) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.045 : 0.11, a = i * Math.PI / 5 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), std(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.2 }));
  m.scale.setScalar(s); return m;
}

// ---------------- 小猫
const clamp01 = x => Math.max(0, Math.min(1, x));
export const ageScale = a => a < 1 ? 0.45 + 0.4 * a : a < 2 ? 0.85 + 0.15 * (a - 1) : 1;
export function makeCatFor(key, opts = {}) {
  const P = PETS[key], cat = makeCat(opts);
  const fish = fishTex(P.fish);
  cat.root.traverse(o => { if (o.isMesh && o.material.map === speckTex) { o.material = o.material.clone(); o.material.map = fish; } });
  // 变老: 记下身体材质的原色, 老了以后慢慢褪成灰白
  const aged = []; { const seen = new Set(); cat.root.traverse(o => { if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); aged.push([o.material, o.material.color.clone(), o.material.emissive ? o.material.emissive.clone() : null]); } }); }
  const OLD = new THREE.Color('#e9e3e6'), OLDB = new THREE.Color('#dcd6da'), tmpC = new THREE.Color();
  const sTex = patTex(...P.scarf);
  const bd = bandana(sTex, P.scarf[1], 0.48, 0.5); bd.position.set(0, 0.5, 0.66); cat.bodyPivot.add(bd);
  const neck = box(0.86, 0.08, 0.5, std(P.collar), 0.03); neck.position.set(0, 0.74, 0.36); cat.bodyPivot.add(neck);
  let head = null;
  if (P.catHead === 'cap') { head = cap(P.accent, 0.62, 0.6); head.position.set(0, 1.02, 0.12); head.rotation.z = -0.12; cat.headPivot.add(head); }
  if (P.catHead === 'star') { head = new THREE.Group(); head.position.set(0.42, 0.86, 0.6); cat.headPivot.add(head); head.add(star(P.accent, 1.5)); const s2 = star('#ffffff', 0.9); s2.position.set(-0.17, 0.1, 0); head.add(s2); }
  if (P.catHead === 'bow') { head = bow(patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']), 1.5); head.position.set(-0.36, 1.0, 0.36); head.rotation.z = 0.3; cat.headPivot.add(head); }
  if (P.catHead === 'headband') {   // 同款樱桃红发箍, 横跨两只耳朵之间
    head = new THREE.Group(); cat.headPivot.add(head);
    const hb = std(P.accent);
    const topB = box(1.32, 0.12, 0.2, hb, 0.04); topB.position.set(0, 1.04, 0.2); head.add(topB);
    const ch = makeCherry(1.6); ch.position.set(0.0, 1.1, 0.26); head.add(ch); head.userData.cherry = ch;
  }
  cat.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root: cat.root, raw: cat, bodyPivot: cat.bodyPivot, headPivot: cat.headPivot, legs: cat.legs, chains: cat.chains,
    update(t, o = {}) {
      // age: 0..16 岁. 小猫头大身子小, 老猫褪色 + 白眉毛白胡子 + 眼皮耷拉 + 动作变慢
      const age = o.age ?? 3, old = clamp01((age - 8) / 8);
      const tt = t * (age < 1 ? 1.25 : 1 - 0.4 * old);
      aged.forEach(([m, c0, e0]) => {
        m.color.copy(c0).lerp(c0.r > 0.99 && c0.g > 0.99 ? OLDB : OLD, old * 0.7);
        if (e0) m.emissive.copy(e0).lerp(tmpC.set('#000000'), old * 0.3);
      });
      cat.update(tt, { ...o, gray: Math.max(o.gray || 0, old), lid: Math.max(o.lid || 0, old * 0.9) });
      const hs = age < 2 ? 1 + 0.3 * (1 - clamp01(age / 1.6)) : 1;
      cat.headPivot.scale.setScalar(hs);
      cat.bodyPivot.scale.x *= 1 - 0.08 * old; cat.bodyPivot.scale.z *= 1 - 0.05 * old;
      // 趴下 (lie 0..1): 身体放低, 前爪往前伸
      if (o.lie) { cat.bodyPivot.position.y -= 0.3 * o.lie; cat.legs.forEach(l => l.rotation.x = -1.35 * o.lie); }
      t = tt;
      bd.rotation.z = 0.06 * Math.sin(t * 4);
      if (head && head.userData.cherry) head.userData.cherry.rotation.z = 0.25 * Math.sin(t * 4.2);
      else if (head && P.catHead !== 'cap') head.rotation.z = (P.catHead === 'bow' ? 0.3 : 0) + 0.12 * Math.sin(t * 3.2);
    },
  };
}

// ---------------- 小狗
export function makeDogFor(key) {
  const P = PETS[key];
  const dog = makeDog({ boneCols: P.bones, scarfTex: patTex(...P.scarf), scarfC: P.scarf[1], collarC: P.collar, tagC: P.tag });
  const extras = [];
  if (P.dogHead === 'cap') { dog.tuft.visible = false; const c = cap(P.accent, 0.72, 0.62); c.position.set(0, 0.72, 0.1); c.rotation.z = 0.12; dog.headPiv.add(c); }
  if (P.dogHead === 'twintails') {   // 头顶两撮小揪揪 + 柠檬黄发圈
    dog.tuft.visible = false;
    for (const sx of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(sx * 0.24, 0.68, 0.08); g.rotation.z = -sx * 0.5; dog.headPiv.add(g);
      const scr = mesh(new THREE.TorusGeometry(0.07, 0.035, 8, 14), std(P.accent)); scr.rotation.x = Math.PI / 2; scr.position.y = 0.04; g.add(scr);
      const tf = box(0.12, 0.22, 0.12, std('#e6b57e'), 0.05); tf.position.y = 0.14; g.add(tf);
      const tf2 = box(0.09, 0.1, 0.09, std('#f6d3a4'), 0.03); tf2.position.y = 0.27; g.add(tf2);
      extras.push(g);
    }
  }
  if (P.dogHead === 'bows') {        // 两只耳朵上各一个格纹蝴蝶结
    const tex = patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']);
    dog.ears.forEach((e, i) => { const b = bow(tex, 0.9); b.position.set((i ? 1 : -1) * 0.06, -0.02, 0.17); e.add(b); });
  }
  dog.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root: dog.root, raw: dog,
    update(t, o = {}) {
      dog.update(t, o);
      extras.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * 0.5 + 0.18 * Math.sin(t * 5 + i); });
    },
  };
}
