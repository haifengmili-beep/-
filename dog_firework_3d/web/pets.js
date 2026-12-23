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

// 和 D 搭档的第二只狗: 黑白长毛 (炭黑 + 奶白, 柠檬黄星星领巾, 头顶一个柠檬黄小蝴蝶结)
PETS.D2 = { ...PETS.D, dogHead: 'tuft', longHair: true, collar: '#ffd76a', tag: '#c9b3ee',
  bones: ['#ffffff', '#c9b3ee', '#ffd76a', '#ffffff'], scarf: ['star', '#ffd76a', ['#ffffff', '#a98fdc']],
  pal: { fur: '#3a3440', furDk: '#2b2631', white: '#fff6ea', earIn: '#f2a9b8', nose: '#1d1a22', brow: '#fff6ea', mask: '#fff6ea', boneLine: '#1d1a22' } };
// 老狗: 毛色变浅, 眉毛和嘴边发白; 小奶狗: 和主角同色, 头顶一撮呆毛
PETS.OLD = { ...PETS.D, dogHead: 'tuft', collar: '#86bdf0', tag: '#ffd76a', scarf: ['dots', '#c9e2f8', ['#ffffff', '#86bdf0']], pal: { fur: '#d3c6b6', furDk: '#ab9c8a', white: '#ffffff', brow: '#ffffff', lid: ['#f6ede0', '#ffffff'] } };
PETS.PUP = { ...PETS.D, dogHead: 'tuft', collar: '#ff9fb8', scarf: ['dots', '#ffd3e0', ['#ffffff', '#ff9fb8']], pal: { fur: '#fbdcb0', furDk: '#edc08a' } };
PETS.E2 = { ...PETS.E, accent: '#3f7fd6' };   // 狗狗也戴同款蓝帽子
PETS.M = { ...PETS.F, accent: '#ff8fab', tag: '#ff8fab', collar: '#4fae8c',   // 薄荷绿 + 樱花粉 (配主人冬装)
  fish: ['#5fbf98', '#ffffff', '#ff9fb8', '#a8e2c8'], bones: ['#ffffff', '#a8e2c8', '#ff9fb8', '#ffffff'],
  scarf: ['dots', '#c8f0de', ['#ffffff', '#ff9fb8']], bowTex: ['#ffd3e0', ['#f08fb2', '#ffffff']] };
PETS.F2 = { ...PETS.F, accent: '#a8789a', tag: '#a8789a', collar: '#7a4f63',
  fish: ['#a8789a', '#ffffff', '#ecd3df', '#c99ab3'], bones: ['#ffffff', '#ecd3df', '#a8789a', '#ffffff'],
  scarf: ['dots', '#ecd3df', ['#ffffff', '#b8869f']], bowTex: ['#dcbccd', ['#9a6a86', '#ffffff']] };
PETS.F2 = { ...PETS.F, accent: '#a8789a', tag: '#a8789a', collar: '#7a4f63',
  fish: ['#a8789a', '#ffffff', '#ecd3df', '#c99ab3'], bones: ['#ffffff', '#ecd3df', '#a8789a', '#ffffff'],
  scarf: ['dots', '#ecd3df', ['#ffffff', '#b8869f']], bowTex: ['#dcbccd', ['#9a6a86', '#ffffff']] };
PETS.F3 = { ...PETS.F, accent: '#4a7fc8', tag: '#4a7fc8', collar: '#2f4470',
  fish: ['#4a7fc8', '#ffffff', '#a6c6ea', '#2f4470'], bones: ['#ffffff', '#a6c6ea', '#4a7fc8', '#ffffff'],
  scarf: ['dots', '#d3e5f8', ['#ffffff', '#5b8fd1']], bowTex: ['#bcd5f1', ['#355f9e', '#ffffff']] };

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
function bow(tex, s, knot = '#f08fb2') {    // 格纹蝴蝶结
  const g = new THREE.Group(), m = std('#ffffff', { map: tex });
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.24, 4), m); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.11; g.add(w_); }
  g.add(box(0.09, 0.09, 0.09, std(knot), 0.03));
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
export function makeCatFor(key) {
  const P = PETS[key], cat = makeCat();
  const fish = fishTex(P.fish);
  cat.root.traverse(o => { if (o.isMesh && o.material.map === speckTex) { o.material = o.material.clone(); o.material.map = fish; } });
  const sTex = patTex(...P.scarf);
  const bd = bandana(sTex, P.scarf[1], 0.48, 0.5); bd.position.set(0, 0.5, 0.66); cat.bodyPivot.add(bd);
  const neck = box(0.86, 0.08, 0.5, std(P.collar), 0.03); neck.position.set(0, 0.74, 0.36); cat.bodyPivot.add(neck);
  let head = null;
  if (P.catHead === 'cap') { head = cap(P.accent, 0.62, 0.6); head.position.set(0, 1.02, 0.12); head.rotation.z = -0.12; cat.headPivot.add(head); }
  if (P.catHead === 'star') { head = new THREE.Group(); head.position.set(0.42, 0.86, 0.6); cat.headPivot.add(head); head.add(star(P.accent, 1.5)); const s2 = star('#ffffff', 0.9); s2.position.set(-0.17, 0.1, 0); head.add(s2); }
  if (P.catHead === 'bow') { const bt = P.bowTex || ['#ffd3e0', ['#f08fb2', '#ffffff']]; head = bow(patTex('plaid', bt[0], bt[1]), 1.5, bt[1][0]); head.position.set(-0.36, 1.0, 0.36); head.rotation.z = 0.3; cat.headPivot.add(head); }
  if (P.catHead === 'headband') {   // 同款樱桃红发箍, 横跨两只耳朵之间
    head = new THREE.Group(); cat.headPivot.add(head);
    const hb = std(P.accent);
    const topB = box(1.32, 0.12, 0.2, hb, 0.04); topB.position.set(0, 1.04, 0.2); head.add(topB);
    const ch = makeCherry(1.6); ch.position.set(0.0, 1.1, 0.26); head.add(ch); head.userData.cherry = ch;
  }
  cat.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root: cat.root, raw: cat,
    update(t, o = {}) {
      cat.update(t, o);
      bd.rotation.z = 0.06 * Math.sin(t * 4);
      if (head && head.userData.cherry) head.userData.cherry.rotation.z = 0.25 * Math.sin(t * 4.2);
      else if (head && P.catHead !== 'cap') head.rotation.z = (P.catHead === 'bow' ? 0.3 : 0) + 0.12 * Math.sin(t * 3.2);
    },
  };
}

// ---------------- 小狗
export function makeDogFor(key) {
  const P = PETS[key];
  const dog = makeDog({ boneCols: P.bones, scarfTex: patTex(...P.scarf), scarfC: P.scarf[1], collarC: P.collar, tagC: P.tag, pal: P.pal, longHair: P.longHair });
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
    const bt = P.bowTex || ['#ffd3e0', ['#f08fb2', '#ffffff']];
    const tex = patTex('plaid', bt[0], bt[1]);
    dog.ears.forEach((e, i) => { const b = bow(tex, 0.9, bt[1][0]); b.position.set((i ? 1 : -1) * 0.06, -0.02, 0.17); e.add(b); });
  }
  if (P.dogHead === 'headband') {     // 同款樱桃红发箍 + 一对小樱桃
    dog.tuft.visible = false;
    const hb = std(P.accent);
    const band = box(0.94, 0.12, 0.2, hb, 0.04); band.position.set(0, 0.74, 0.16); dog.headPiv.add(band);
    const ch = makeCherry(1.3); ch.position.set(0.22, 0.8, 0.22); dog.headPiv.add(ch); extras.push(ch); ch.userData.cherry = true;
  }
  dog.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root: dog.root, raw: dog,
    update(t, o = {}) {
      dog.update(t, o);
      extras.forEach((g, i) => { g.rotation.z = g.userData.cherry ? 0.25 * Math.sin(t * 4.2) : (i ? -1 : 1) * 0.5 + 0.18 * Math.sin(t * 5 + i); });
    },
  };
}
