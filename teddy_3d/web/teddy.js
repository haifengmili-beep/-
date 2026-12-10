// 3D 泰迪狗 (圆滚滚版, 不用方块): 全部由球体 + 卷毛团组成, 卷毛有 5 种造型 (CURL_STYLES).
//   卷毛 = 一个底层椭球 + 表面撒满的小卷 (InstancedMesh, 每颗颜色略有深浅), 看起来毛茸茸一卷一卷.
import * as THREE from 'three';
import { rng, std, mesh, lerp } from './lib.js';

export const TEDDY = { fur: '#d99a68', furLt: '#e8b383', furDk: '#b97a4c', muzzle: '#f0c9a0', nose: '#2a1a1c',
  tongue: '#f07a94', bow: '#ff7aa6', collar: '#ff8fb3', bell: '#f6c84e' };

const SPH = new THREE.SphereGeometry(1, 14, 10);
const SPH_HI = new THREE.SphereGeometry(1, 28, 20);

// ------------------------------------------------------------------ 卷毛造型 (makeTeddy({ style }) 选择)
//   pom 小球卷 / ring 小圈圈卷 / spring 弹簧卷 / swirl 羊毛旋涡卷 / cloud 棉花糖蓬蓬卷
class Helix extends THREE.Curve {      // 弹簧: 沿 +Y 伸出 2.5 圈
  getPoint(u, v = new THREE.Vector3()) { const a = u * Math.PI * 5; return v.set(0.5 * Math.cos(a), u * 1.7, 0.5 * Math.sin(a)); }
}
class Swirl extends THREE.Curve {      // 旋涡: XY 平面里的蚊香圈, 中心微微鼓起 (法线 +Z)
  getPoint(u, v = new THREE.Vector3()) { const a = u * Math.PI * 4.4, r = 0.12 + 0.9 * u; return v.set(r * Math.cos(a), r * Math.sin(a), 0.3 * (1 - u)); }
}
export const CURL_STYLES = {
  pom:    { name: '小球卷',     en: 'Pom-pom',      geo: SPH,                                          density: 1,    size: 1,   orient: 'none' },
  ring:   { name: '小圈圈卷',   en: 'Ring curls',   geo: new THREE.TorusGeometry(0.72, 0.3, 6, 14),     density: 0.5,  size: 1.35, orient: 'normal' },
  spring: { name: '弹簧卷',     en: 'Spring curls', geo: new THREE.TubeGeometry(new Helix(), 36, 0.2, 5), density: 0.55, size: 1.15, orient: 'hang' },
  swirl:  { name: '羊毛旋涡卷', en: 'Lamb swirls',  geo: new THREE.TubeGeometry(new Swirl(), 44, 0.16, 5), density: 0.38, size: 1.5, orient: 'normal' },
  cloud:  { name: '棉花糖卷',   en: 'Cotton candy', geo: new THREE.SphereGeometry(1, 20, 14),             density: 0.2,  size: 2.1, orient: 'none', light: 0.35 },
};
let CUR = CURL_STYLES.pom;   // makeTeddy 构建时设置

// 卷毛团: 椭球 (rx,ry,rz) 表面撒 n 颗小卷 (半径 cr), 造型由 CUR 决定
export function fluff(rx, ry, rz, n, cr, seed, base = TEDDY.fur, skip = null) {
  const S = CUR, g = new THREE.Group();
  const baseC = new THREE.Color(base).lerp(new THREE.Color('#fff1e2'), S.light || 0);
  const core = mesh(SPH, std(baseC.clone().multiplyScalar(0.92), { roughness: 0.95 })); core.scale.set(rx * 0.97, ry * 0.97, rz * 0.97); g.add(core);
  n = Math.max(8, Math.round(n * S.density)); cr *= S.size;
  const im = new THREE.InstancedMesh(S.geo, std('#ffffff', { roughness: 0.92 }), n);
  im.castShadow = true; im.receiveShadow = true;
  const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), c = new THREE.Color(), c0 = new THREE.Color(TEDDY.furDk), c1 = new THREE.Color(TEDDY.furLt);
  const UP = new THREE.Vector3(0, 1, 0), FW = new THREE.Vector3(0, 0, 1), tgt = new THREE.Vector3();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * golden;
    const dir = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad);
    if (skip && skip(dir)) { m.makeScale(0, 0, 0); im.setMatrixAt(i, m); im.setColorAt(i, c); continue; }
    const k = cr * (0.75 + r() * 0.5);
    const p = new THREE.Vector3(dir.x * rx, dir.y * ry, dir.z * rz).addScaledVector(dir, (r() - 0.3) * cr * 0.35);
    q.identity();
    if (S.orient === 'normal') {          // 圈圈/旋涡: 平面朝外, 随机倾斜 + 随机转角
      tgt.copy(dir).add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7)).normalize();
      q.setFromUnitVectors(FW, tgt).multiply(q2.setFromAxisAngle(FW, r() * Math.PI * 2));
      if (S === CURL_STYLES.ring) p.addScaledVector(dir, -k * 0.25);
    } else if (S.orient === 'hang') {     // 弹簧: 头顶朝上翘, 其余往下垂
      tgt.copy(dir); if (dir.y < 0.55) tgt.add(new THREE.Vector3(0, -1.3, 0));
      tgt.add(new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.4)).normalize();
      q.setFromUnitVectors(UP, tgt).multiply(q2.setFromAxisAngle(UP, r() * Math.PI * 2));
      p.addScaledVector(dir, -k * 0.4);
    }
    m.compose(p, q, new THREE.Vector3(k, k, k)); im.setMatrixAt(i, m);
    c.copy(baseC).lerp(r() < 0.5 ? c0 : c1, r() * (S.light ? 0.3 : 0.6)); im.setColorAt(i, c);
  }
  g.add(im);
  return g;
}

export function makeTeddy({ style = 'pom' } = {}) {
  CUR = CURL_STYLES[style] || CURL_STYLES.pom;
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);          // 呼吸/蹦跳
  // 身体: 圆滚滚的椭球卷毛
  const torso = fluff(0.5, 0.46, 0.66, 900, 0.085, 1); torso.position.set(0, 0.86, -0.05); body.add(torso);
  const chest = fluff(0.4, 0.4, 0.34, 380, 0.08, 2, TEDDY.furLt); chest.position.set(0, 0.95, 0.42); body.add(chest);
  // 腿: 上段细一点 + 脚底蓬松的圆毛球 (泰迪经典造型)
  const legs = [];
  for (const [x, z, i] of [[-0.26, 0.38, 0], [0.26, 0.38, 1], [-0.28, -0.45, 2], [0.28, -0.45, 3]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.72, z); body.add(piv);
    const up = fluff(0.14, 0.3, 0.15, 160, 0.06, 10 + i); up.position.y = -0.22; piv.add(up);
    const pom = fluff(0.18, 0.15, 0.2, 160, 0.06, 20 + i, TEDDY.furLt); pom.position.set(0, -0.56, 0.03); piv.add(pom);
    legs.push(piv);
  }
  // 尾巴: 短短翘起来的小毛球
  const tail = new THREE.Group(); tail.position.set(0, 1.12, -0.62); body.add(tail);
  const tstem = mesh(SPH, std(TEDDY.furDk)); tstem.scale.set(0.07, 0.18, 0.07); tstem.position.y = 0.14; tail.add(tstem);
  const tpom = fluff(0.17, 0.17, 0.17, 140, 0.06, 30, TEDDY.furLt); tpom.position.y = 0.34; tail.add(tpom);
  // 项圈 + 小铃铛
  const collar = mesh(new THREE.TorusGeometry(0.3, 0.05, 12, 40), std(TEDDY.collar, { roughness: 0.5 }));
  collar.position.set(0, 1.28, 0.42); collar.rotation.x = Math.PI / 2 - 0.5; body.add(collar);
  const bell = mesh(SPH_HI, std(TEDDY.bell, { roughness: 0.25, metalness: 0.6 })); bell.scale.setScalar(0.08);
  bell.position.set(0, 1.12, 0.66); body.add(bell);

  // 头 (脖子处可扭头/歪头)
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.35, 0.45); body.add(headPivot);
  const head = fluff(0.5, 0.46, 0.46, 900, 0.08, 3, TEDDY.fur, d => d.z > 0.55 && d.y < 0.35 && Math.abs(d.x) < 0.7); head.position.set(0, 0.38, 0.05); headPivot.add(head);
  const topknot = fluff(0.34, 0.26, 0.3, 360, 0.075, 4, TEDDY.furLt); topknot.position.set(0, 0.8, 0.0); headPivot.add(topknot);
  const facePatch = mesh(SPH_HI, std(TEDDY.furLt, { roughness: 0.9 })); facePatch.scale.set(0.4, 0.34, 0.2); facePatch.position.set(0, 0.32, 0.36); headPivot.add(facePatch);
  // 嘴套: 短毛, 光滑一点的圆
  const muzzle = mesh(SPH_HI, std(TEDDY.muzzle, { roughness: 0.85 })); muzzle.scale.set(0.24, 0.18, 0.2); muzzle.position.set(0, 0.22, 0.5); headPivot.add(muzzle);
  const nose = mesh(SPH_HI, std(TEDDY.nose, { roughness: 0.2 })); nose.scale.set(0.085, 0.065, 0.06); nose.position.set(0, 0.3, 0.69); headPivot.add(nose);
  const noseHi = mesh(SPH, new THREE.MeshBasicMaterial({ color: '#ffffff' })); noseHi.scale.set(0.02, 0.014, 0.01); noseHi.position.set(-0.025, 0.325, 0.745); headPivot.add(noseHi);
  // 小嘴巴 (两条弧) + 吐舌头
  const mouthMat = std('#4a2a26');
  for (const sx of [-1, 1]) {
    const arc = mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16, Math.PI), mouthMat);
    arc.rotation.z = Math.PI; arc.position.set(sx * 0.045, 0.2, 0.685); arc.rotation.y = sx * 0.3; headPivot.add(arc);
  }
  const tongue = mesh(SPH_HI, std(TEDDY.tongue, { roughness: 0.4 })); tongue.scale.set(0.055, 0.075, 0.03); tongue.position.set(0, 0.13, 0.66); headPivot.add(tongue);
  // 眼睛: 黑亮圆眼 + 白高光 (一大一小) — 眨眼时压扁
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.19, 0.44, 0.52); headPivot.add(eg);
    const e = mesh(SPH_HI, std('#1a1214', { roughness: 0.15 })); e.scale.set(0.085, 0.095, 0.06); eg.add(e);
    const h1 = mesh(SPH, new THREE.MeshBasicMaterial({ color: '#ffffff' })); h1.scale.setScalar(0.03); h1.position.set(-0.025, 0.03, 0.05); eg.add(h1);
    const h2 = mesh(SPH, new THREE.MeshBasicMaterial({ color: '#ffffff' })); h2.scale.setScalar(0.014); h2.position.set(0.03, -0.03, 0.05); eg.add(h2);
    eyes.push(eg);
  }
  // 腮红
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), new THREE.MeshBasicMaterial({ color: '#ff8fae', transparent: true, opacity: 0.55, depthWrite: false }));
    b.position.set(sx * 0.3, 0.3, 0.52); b.rotation.y = sx * 0.6; headPivot.add(b);
  }
  // 耳朵: 长长下垂的卷毛耳 (从头两侧垂下来, 会甩)
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.44, 0.56, 0.02); headPivot.add(ep);
    const e1 = fluff(0.14, 0.22, 0.12, 150, 0.06, 40 + sx); e1.position.set(sx * 0.04, -0.16, 0); ep.add(e1);
    const e2 = fluff(0.16, 0.2, 0.13, 150, 0.065, 50 + sx, TEDDY.furDk); e2.position.set(sx * 0.07, -0.44, 0); ep.add(e2);
    ears.push(ep);
  }
  // 粉色蝴蝶结 (头顶毛球上)
  const bowG = new THREE.Group(); bowG.position.set(0.22, 0.98, 0.12); bowG.rotation.z = -0.35; headPivot.add(bowG);
  const bowMat = std(TEDDY.bow, { roughness: 0.5 });
  for (const sx of [-1, 1]) { const w = mesh(SPH_HI, bowMat); w.scale.set(0.11, 0.075, 0.05); w.position.x = sx * 0.1; w.rotation.z = sx * 0.3; bowG.add(w); }
  const knot = mesh(SPH_HI, bowMat); knot.scale.setScalar(0.045); bowG.add(knot);

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  return {
    root, body, headPivot, ears, legs, tail, eyes, tongue,
    // o: yaw/pitch/tilt (头), walk (0..1), hop (0..1), wag (尾巴速度倍数), pant (吐舌), happy (眯眼)
    update(t, o = {}) {
      const br = Math.sin(t * 2.6) * 0.018;
      body.scale.set(1 + br, 1 - br * 0.6, 1 + br);
      const hop = o.hop || 0, jy = hop * Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.4;
      body.position.y = jy + (o.dropY || 0);
      headPivot.rotation.set((o.pitch || 0) + 0.05 * Math.sin(t * 1.9), (o.yaw || 0) + 0.12 * Math.sin(t * 1.1), (o.tilt || 0) + 0.1 * Math.sin(t * 1.5));
      // 耳朵: 自然晃 + 跟着蹦跳甩起来
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        ep.rotation.set(0.08 * Math.sin(t * 2.2 + i), 0, sx * (0.06 + 0.08 * Math.sin(t * 1.7 + i * 1.3) + hop * 0.35 * Math.abs(Math.sin(t * Math.PI * 1.8 + 0.6))));
      });
      // 尾巴摇
      const wag = o.wag ?? 1;
      tail.rotation.set(-0.35, 0, 0.5 * Math.sin(t * 10 * wag));
      // 走路
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.45 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      // 吐舌头喘气
      const pant = o.pant ?? 1;
      tongue.visible = pant > 0.05;
      tongue.scale.set(0.055, lerp(0.05, 0.08, pant) + 0.01 * Math.sin(t * 14), 0.03);
      // 眨眼 / 开心眯眼
      const blink = (t % 3.1) < 0.12 ? Math.abs((t % 3.1) - 0.06) / 0.06 : 1;
      const open = o.happy ? 0.22 : blink;
      eyes.forEach(e => e.scale.set(1, Math.max(0.12, open), 1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
    },
  };
}
