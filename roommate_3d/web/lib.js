// 共享工具 + 3D 粉色方块猫 (参考用户给的 3D 方块猫造型: 大方头、方眼睛白高光、四棱锥耳朵; 身体是小鱼花纹)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ------------------------------------------------------------------ helpers
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const back = (x, c = 1.9) => { x = clamp(x); return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export function bounce(x) {
  x = clamp(x);
  if (x < 1 / 2.75) return 7.5625 * x * x;
  if (x < 2 / 2.75) { x -= 1.5 / 2.75; return 7.5625 * x * x + 0.75; }
  if (x < 2.5 / 2.75) { x -= 2.25 / 2.75; return 7.5625 * x * x + 0.9375; }
  x -= 2.625 / 2.75; return 7.5625 * x * x + 0.984375;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.userData = { canvas: c, g };
  return t;
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
const _rb = new Map();
export const rbox = (w, h, d, r = 0.06, seg = 3) => {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join();
  if (!_rb.has(k)) _rb.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)));
  return _rb.get(k);
};
export function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
export function box(w, h, d, color, r = 0.04) { return mesh(rbox(w, h, d, r), typeof color === 'string' ? std(color) : color); }

export const starTex = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 22);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[128, 6], [6, 128]]) {
    const l = g.createLinearGradient(w > h ? 0 : 64, w > h ? 64 : 0, w > h ? 128 : 64, w > h ? 64 : 128);
    l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.fillRect(64 - w / 2, 64 - h / 2, w, h);
  }
});
export const heartTex = canvasTex(128, 128, (g) => {
  g.fillStyle = '#ff6f9e'; g.beginPath(); g.moveTo(64, 112);
  g.bezierCurveTo(-10, 60, 20, 6, 64, 38); g.bezierCurveTo(108, 6, 138, 60, 64, 112); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(42, 46, 10, 7, -0.6, 0, 7); g.fill();
});
// 闪光星星 / 花瓣 (点精灵): rise>0 上飘, rise<0 下落
export function makeSparkles(n, boxSize, color, size, seed, rise = 0.12) {
  const r = rng(seed), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (r() - 0.5) * boxSize[0]; pos[i * 3 + 1] = r() * boxSize[1]; pos[i * 3 + 2] = (r() - 0.5) * boxSize[2];
    ph[i] = r() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTex: { value: starTex }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uRise: { value: rise }, uH: { value: boxSize[1] } },
    vertexShader: `attribute float phase; uniform float uTime, uSize, uRise, uH; varying float vTw;
      void main(){ vec3 p = position; p.y = mod(p.y + uTime*uRise + phase*0.01, uH);
        p.x += sin(uTime*0.8 + phase)*0.15; p.z += cos(uTime*0.6 + phase)*0.1;
        vTw = 0.3 + 0.7*pow(0.5+0.5*sin(uTime*2.6 + phase*3.0), 2.0);
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = uSize * (0.6+0.4*vTw) * (300.0 / -mv.z); }`,
    fragmentShader: `uniform sampler2D uTex; uniform vec3 uColor; varying float vTw;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(uColor*1.4, t.a*vTw); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false;
  return p;
}

// ------------------------------------------------------------------ 粉色方块猫
export const CAT = { head: '#fde0e9', body: '#fbd3e0', ear: '#f294b5', earIn: '#ffe1ea', paw: '#fde0e9', tail: '#f9c3d5', tip: '#f094b4' };

export function drawFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(238,92,138,0.75)';
  for (const x of [52, 398]) { g.beginPath(); g.roundRect(x, 292, 72, 32, 8); g.fill(); }
  // 眼睛: 大黑方块 + 两块白色方形高光
  for (const ex of [150, 370]) {
    const ey = 190, lx = s.look * 14, ly = s.lookY * 10;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 22; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 52, ey + 30); g.lineTo(ex, ey - 22); g.lineTo(ex + 52, ey + 30); g.stroke();
      continue;
    }
    if (s.eyes === 'dot') { g.fillStyle = '#1b1218'; g.fillRect(ex - 22 + lx, ey - 22 + ly, 44, 44); continue; }
    const open = s.open;
    const eh = 150 * open, top = ey - 75 + (s.eyes === 'half' ? 50 : 0) + (1 - open) * 70;
    const hh = s.eyes === 'half' ? Math.max(4, eh - 50) : eh;
    if (hh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 62, ey - 6, 124, 14); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 62, top, 124, hh);
    if (s.eyes !== 'half' && open > 0.6) {
      g.fillStyle = '#d9d9de'; g.fillRect(ex - 44 + lx, top + 18 + ly, 46, 46);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 44 + lx, top + 18 + ly, 40, 40);
      g.fillRect(ex + 14 + lx, top + 86 + ly, 24, 24);
      g.fillRect(ex - 18 + lx, top + 96 + ly, 14, 14);
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex + 30 + lx, top + 14, 10, 10); g.globalAlpha = 1; }
    }
  }
  // 鼻子 + 嘴套 + 嘴
  g.fillStyle = '#f5b39c'; g.beginPath(); g.roundRect(198, 300, 124, 74, 10); g.fill();
  g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(226, 290, 68, 34, 8); g.fill();
  g.strokeStyle = '#a3466c'; g.lineWidth = 7; g.lineCap = 'round';
  if (s.mouth === 'w') { g.beginPath(); g.moveTo(228, 344); g.lineTo(244, 356); g.lineTo(260, 344); g.lineTo(276, 356); g.lineTo(292, 344); g.stroke(); }
  else if (s.mouth === 'o') { g.fillStyle = '#a3466c'; g.beginPath(); g.roundRect(240, 336, 40, 34, 10); g.fill(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(236, 350); g.lineTo(284, 350); g.stroke(); }
}

// 身体花纹: 小鱼 (深粉/白/浅蓝, 方向各不相同)
const speckTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = CAT.body; g.fillRect(0, 0, w, h);
  const r = rng(5), cols = ['#e0709a', '#ffffff', '#9fc8f2', '#f59a7a'];
  const fish = (x, y, s, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2); g.fill();          // 身体
    g.beginPath(); g.moveTo(11, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.fill();  // 尾巴
    g.fillStyle = 'rgba(70,30,60,0.8)'; g.beginPath(); g.arc(-7, -2, 2.2, 0, 7); g.fill();     // 眼睛
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(-1, 0, 6, -1.2, 1.2); g.stroke(); // 鱼鳃
    g.restore();
  };
  // 网格散点, 跨边缘再画一次以保证无缝平铺
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {   // 4 条鱼一格, 鱼少一点
    const x = gx * 128 + 40 + (gy % 2) * 50 + r() * 20, y = gy * 128 + 40 + r() * 40, s = 1.6 + r() * 0.3, a = (r() - 0.5) * 1.6 + (r() < 0.5 ? Math.PI : 0);
    const c = cols[(gx + gy * 2) % cols.length];
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) fish(x + dx, y + dy, s, a, c);
  }
  // 小气泡
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 4, 0, 7); g.stroke(); }
});
speckTex.wrapS = speckTex.wrapT = THREE.RepeatWrapping;

const tailMat = std(CAT.tail), tipMat = std(CAT.tip);
function makeChain(n = 7, segLen = 0.2, w = 0.16) {
  const root = new THREE.Group(); let p = root; const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.position.y = i === 0 ? 0 : segLen;
    const ww = w * (1 - i * 0.05);
    const m = mesh(rbox(ww, segLen + 0.05, ww, 0.05), i >= n - 2 ? tipMat : tailMat); m.position.y = segLen / 2;
    s.add(m); p.add(s); p = s; segs.push(s);
  }
  return { root, segs };
}

export function makeCat() {
  const root = new THREE.Group();
  const bodyMat = std('#ffffff', { map: speckTex });
  const headMat = std(CAT.head, { emissive: new THREE.Color(CAT.head), emissiveIntensity: 0.14 });
  const earMat = std(CAT.ear), earInMat = std(CAT.earIn), pawMat = std(CAT.paw, { map: speckTex });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(1.0, 0.82, 1.45, 0.08), bodyMat); body.position.set(0, 0.47, -0.5); bodyPivot.add(body);
  const legs = [];
  for (const sx of [-1, 1]) {   // 前腿 (肩膀处可转)
    const piv = new THREE.Group(); piv.position.set(sx * 0.25, 0.42, 0.12); bodyPivot.add(piv);
    const l = mesh(rbox(0.28, 0.44, 0.32, 0.05), pawMat); l.position.set(0, -0.2, 0.02); piv.add(l);
    legs.push(piv);
    const hch = mesh(rbox(0.3, 0.42, 0.62, 0.08), bodyMat); hch.position.set(sx * 0.42, 0.22, -0.92); bodyPivot.add(hch);
  }
  // 尾巴池: 最多 120 条
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.72, -1.18); bodyPivot.add(tailBase);
  const chains = []; for (let i = 0; i < 120; i++) { const c = makeChain(); tailBase.add(c.root); chains.push(c); }
  const knot = mesh(new THREE.TorusKnotGeometry(0.42, 0.14, 160, 20, 2, 5), std(CAT.tail));
  knot.position.set(0.55, 0.05, -0.75); tailBase.add(knot);
  // 头 (脖子处可扭头/歪头)
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.78, 0.12); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.28, 1.06, 1.0, 0.07), headMat); head.position.set(0, 0.46, 0.08); headPivot.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.45, 0.585); headPivot.add(face);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.38, 0.98, 0.1); headPivot.add(ep);
    const e = mesh(new THREE.ConeGeometry(0.3, 0.62, 4, 1), earMat); e.rotation.y = Math.PI / 4; e.position.y = 0.29; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.17, 0.42, 4, 1), earInMat); ei.rotation.y = Math.PI / 4; ei.position.set(0, 0.22, 0.12); ep.add(ei);
    ears.push(ep);
  }
  // 头顶螺旋桨 (第100天)
  const prop = new THREE.Group(); prop.position.set(0, 1.15, 0.08); headPivot.add(prop);
  const stem = mesh(rbox(0.14, 0.36, 0.14, 0.05), tailMat); stem.position.y = 0.18; prop.add(stem);
  const rotor = new THREE.Group(); rotor.position.y = 0.38; prop.add(rotor);
  for (let i = 0; i < 6; i++) { const b = mesh(rbox(0.16, 0.08, 1.2, 0.04), i % 2 ? tailMat : tipMat); b.position.z = 0.6; const g = new THREE.Group(); g.rotation.y = i * Math.PI / 3; g.add(b); rotor.add(g); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ color: '#ffd1e0', transparent: true, opacity: 0.35, depthWrite: false }));
  blur.rotation.x = -Math.PI / 2; rotor.add(blur);

  // 小蜜蜂卫衣 (带货同款): 黄黑条纹身体 + 黄色帽子 + 黑色触角带黄球 + 抽绳
  const bee = new THREE.Group(); bodyPivot.add(bee);
  const yel = std('#ffc928'), blk = std('#2a2226'), ant = [];
  for (let k = 0; k < 6; k++) { const r_ = mesh(rbox(1.1, 0.92, 0.25, 0.1), k % 2 ? blk : yel); r_.position.set(0, 0.5, 0.2 - k * 0.235); bee.add(r_); }
  const hood = new THREE.Group(); headPivot.add(hood); bee.userData.hood = hood;
  const hTop = mesh(rbox(1.42, 0.14, 1.12, 0.06), yel); hTop.position.set(0, 1.04, 0.06); hood.add(hTop);
  const hBack = mesh(rbox(1.42, 1.1, 0.14, 0.06), yel); hBack.position.set(0, 0.48, -0.48); hood.add(hBack);
  for (const sx of [-1, 1]) {
    const sd = mesh(rbox(0.1, 1.06, 0.8, 0.05), yel); sd.position.set(sx * 0.7, 0.5, -0.1); hood.add(sd);
    const ap = new THREE.Group(); ap.position.set(sx * 0.26, 1.1, 0.18); hood.add(ap); ant.push(ap);
    const stk = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.62, 8), blk); stk.position.y = 0.3; ap.add(stk);
    const bl = mesh(new THREE.SphereGeometry(0.11, 16, 12), yel); bl.position.y = 0.66; ap.add(bl);
    const cd = mesh(rbox(0.04, 0.28, 0.04, 0.015), blk); cd.position.set(sx * 0.18, 0.62, 0.3); bee.add(cd);
    const pp = mesh(new THREE.SphereGeometry(0.06, 10, 8), yel); pp.position.set(sx * 0.18, 0.46, 0.3); bee.add(pp);
  }
  legs.forEach((piv) => { for (let k = 0; k < 2; k++) { const sl = mesh(rbox(0.34, 0.14, 0.38, 0.05), k ? blk : yel); sl.position.y = -0.03 - k * 0.14; piv.add(sl); } });
  bee.visible = hood.visible = false;
  // 粉色仿羊绒蓬蓬裙 (带货同款): 针织上身 + 蕾丝领 + 小玫瑰 + 牵引D环 + 纱裙
  const dress = new THREE.Group(); bodyPivot.add(dress);
  const knit = std('#f4ab9e'), lace = std('#f6ead2'), rose = std('#fbf3e4'), leaf = std('#7fae6a'), metal = std('#d9dce4', { metalness: 0.8, roughness: 0.25 });
  const tulle = new THREE.MeshStandardMaterial({ color: '#f9b9ae', roughness: 0.9, transparent: true, opacity: 0.72, depthWrite: false });
  { const kb = mesh(rbox(1.1, 0.92, 0.85, 0.12), knit); kb.position.set(0, 0.5, -0.17); dress.add(kb);
    for (let i = 0; i < 4; i++) { const cb = mesh(rbox(0.06, 0.04, 0.8, 0.015), std('#e8978a')); cb.position.set(-0.3 + i * 0.2, 0.965, -0.17); dress.add(cb); }   // 麻花纹
    const lc = mesh(rbox(1.16, 0.12, 0.14, 0.05), lace); lc.position.set(0, 0.9, 0.24); dress.add(lc);
    for (let i = 0; i < 9; i++) { const sc = mesh(new THREE.SphereGeometry(0.055, 8, 6), lace); sc.position.set(-0.52 + i * 0.13, 0.82, 0.3); dress.add(sc); }
    for (const [x, z] of [[-0.28, 0.0], [0.28, 0.0], [0, -0.32]]) {
      const r_ = mesh(new THREE.SphereGeometry(0.075, 12, 10), rose); r_.position.set(x, 0.99, z); dress.add(r_);
      const lf = mesh(rbox(0.1, 0.03, 0.05, 0.01), leaf); lf.position.set(x + 0.07, 0.97, z - 0.05); lf.rotation.y = 0.6; dress.add(lf);
    }
    const strap = mesh(rbox(0.12, 0.03, 0.22, 0.01), knit); strap.position.set(0, 0.975, -0.55); dress.add(strap);
    const dr = mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 20), metal); dr.position.set(0, 1.03, -0.6); dress.add(dr);
    // 纱裙: 两层半透明蓬蓬的“泡泡”围在腰上
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + layer * 0.22, y = 0.5 + Math.sin(a) * 0.55;
      if (y < 0.14) continue;
      const pf = mesh(new THREE.SphereGeometry(0.34, 14, 10), tulle, false, false);
      pf.scale.set(1, 0.85, 0.75); pf.position.set(Math.cos(a) * (0.66 + layer * 0.08), y, -0.72 - layer * 0.18); dress.add(pf);
    }
    legs.forEach(piv => { const sl = mesh(rbox(0.34, 0.18, 0.38, 0.06), knit); sl.position.y = -0.04; sl.userData.dress = true; piv.add(sl); });
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  const api = {
    setBee(on) { bee.visible = bee.userData.hood.visible = on; legs.forEach(p => p.children.slice(1).forEach(c => { if (!c.userData.dress) c.visible = on; })); },
    setDress(on) { dress.visible = on; legs.forEach(p => p.children.forEach(c => { if (c.userData.dress) c.visible = on; })); },
    root, bodyPivot, headPivot, ears, legs, chains, knot, prop, rotor, faceTex, st, tailBase,
    // o: yaw/pitch/tilt (头), ears (0..1 飞机耳), eyes, look, mouth, tails:{mode,...}, walk, hop
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.3) * 0.015;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      // 扭头: 自然摆动 + 指定角度
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + 0.12 * Math.sin(t * 1.1), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      // 耳朵: 一直轻轻转动 + 时不时抖一下
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const flat = o.ears || 0;
        ep.rotation.set(-0.15 * Math.sin(t * 1.3 + i) - 0.5 * flat - 0.35 * flick,
                        sx * (0.18 * Math.sin(t * 0.9 + i * 1.7) + 0.5 * flick),
                        -sx * (0.12 + 0.9 * flat + 0.25 * flick));
      });
      // 走路
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.5 * Math.sin(t * 9 + i * Math.PI); });
      // 尾巴
      const tm = (o.tails && o.tails.mode) || 'single';
      const n = tm === 'single' ? 1 : tm === 'two' ? 2 : tm === 'knot' ? 8 : tm === 'prop' ? 0 : Math.min((o.tails.n) || 1, 120);
      knot.visible = tm === 'knot'; prop.visible = tm === 'prop'; if (tm !== 'knot') knot.scale.setScalar(1);
      if (tm === 'knot') knot.rotation.set(t * 0.8, t * 1.1, 0);
      if (tm === 'prop') rotor.rotation.y = t * 18;
      chains.forEach((c, i) => {
        c.root.visible = i < n;
        if (i >= n) return;
        let lean = -0.3, side = 0, amp = 0.14, hz = 1.2, curl = 0.1, ph = i * 0.7;
        if (tm === 'single') { lean = -0.25; amp = 0.12; }
        else if (tm === 'two') { if (i === 0) { lean = -0.2; amp = 0.1; } else { lean = -1.0; side = -1.0; amp = 0.55; hz = 3.2; curl = 0.02; } }
        else if (tm === 'knot') { lean = -1.2; side = 0.5 + i * 0.12; amp = 0.05; curl = 0.25; }
        else if (tm === 'fan') {
          const T = o.tails, u = n > 1 ? i / (n - 1) : 0.5;
          side = lerp(T.a0, T.a1, u); lean = T.lean ?? -0.35; amp = T.amp ?? 0.15; hz = T.hz ?? 1.2; curl = T.curl ?? 0.06;
        }
        c.root.rotation.set(lean, 0, side);
        c.segs.forEach((s, j) => {
          s.rotation.z = amp * Math.sin(2 * Math.PI * hz * t - j * 0.6 + ph);
          s.rotation.x = j > 3 ? curl * (j - 3) : 0;
        });
      });
      // 蹦跳
      const hop = o.hop || 0;
      const jy = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35;
      bodyPivot.position.y = jy + (o.dropY || 0);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      ant.forEach((ap, i) => { const sx = i ? 1 : -1; ap.rotation.set(-0.15 + 0.15 * Math.sin(t * 5 + i), 0, -sx * (0.35 + 0.18 * Math.sin(t * 4.3 + i * 1.7))); });
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  api.setBee(false); api.setDress(false);
  return api;
}

// ------------------------------------------------------------------ 主人: 方块风女生 (长发 + 发卡 + 连衣裙, 大眼睛)
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink) {   // 闭眼: 弯弯的线 + 睫毛
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      continue;
    }
    const k = s.shock ? 1.15 : 1;
    // 眼白 + 棕色瞳孔 + 黑瞳 + 两个高光
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 6, s.shock ? 9 : 14, s.shock ? 12 : 19, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + s.look * 5, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + s.look * 5, ey + 18, 4.5, 0, 7); g.fill();
    // 上眼线 + 睫毛
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
  }
  // 眉毛 + 嘴
  g.strokeStyle = '#6b4134'; g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, s.shock ? 70 : 80); g.quadraticCurveTo(ex, s.shock ? 60 : 72, ex + 22, s.shock ? 70 : 80); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makePerson() {
  const root = new THREE.Group();
  const dress = std('#3fb0a0'), dressDk = std('#2f9384'), skin = std('#f7d3bd'), hair = std('#6b4134'), hairHi = std('#85533f');
  const white = std('#ffffff'), shoe = std('#f27aa0'), bow = std('#ff7aa6');
  // 腿 + 鞋
  for (const sx of [-1, 1]) {
    const l = box(0.2, 0.78, 0.22, skin, 0.06); l.position.set(sx * 0.17, 0.46, 0); root.add(l);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(sx * 0.17, 0.07, 0.05); root.add(sh);
  }
  // 连衣裙: 伞形裙摆 + 上身 + 白领子 + 腰带
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.72, 0.8, 8, 1), dress); skirt.rotation.y = Math.PI / 8; skirt.position.y = 1.15; root.add(skirt);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; belt.position.y = 1.56; root.add(belt);
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 1.9; root.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 2.18, 0.23); c.rotation.z = -sx * 0.35; root.add(c); }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  // 手臂: 泡泡袖 + 手臂 + 手
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.12, 0); root.add(piv);
    const sl = box(0.28, 0.28, 0.3, dress, 0.1); sl.position.y = -0.08; piv.add(sl);
    const a = box(0.16, 0.62, 0.18, skin, 0.06); a.position.y = -0.48; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv);
  }
  // 头 + 脸贴图
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // 头发: 头顶 + 刘海 + 两侧 + 背后长发 + 发卡蝴蝶结
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  for (let i = 0; i < 4; i++) { const bg_ = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(bg_); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.14, 0.95, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.38, -0.04); headG.add(s_); side.push(s_); }
  const longHair = box(0.94, 1.35, 0.24, hair, 0.08); longHair.position.set(0, 0.22, -0.38); headG.add(longHair);
  const tip = box(0.8, 0.2, 0.22, hairHi, 0.08); tip.position.set(0, -0.48, -0.38); headG.add(tip);
  const bowG = new THREE.Group(); bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; headG.add(bowG);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; bowG.add(w_); }
  const knot = box(0.08, 0.08, 0.08, bow, 0.02); bowG.add(knot);
  // 被风吹起的发丝
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.45, 0.08, hair, 0.03); s_.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.z = o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4);
      arms[1].rotation.z = o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4);
      arms[0].rotation.x = 0; arms[1].rotation.x = 0;
      headG.rotation.set(0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + (o.blow ? 0.35 + 0.1 * Math.sin(t * 12) : 0);
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.4 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 孔雀 / 九尾狐
export function makePeacock() {
  const root = new THREE.Group(), fan = new THREE.Group(); fan.position.set(0, 0.9, -0.2); root.add(fan);
  const feather = std('#4fb8a6'), eye = std('#3c6fd0'), blue = std('#5b8fe0'), gold = std('#f2c14e');
  const feathers = [];
  for (let i = 0; i < 11; i++) {
    const g = new THREE.Group(); g.rotation.z = -1.4 + 2.8 * i / 10; fan.add(g);
    const f = mesh(new THREE.SphereGeometry(0.26, 16, 12), feather); f.scale.set(1, 1.6, 0.25); f.position.y = 1.0; g.add(f);
    const e = mesh(new THREE.SphereGeometry(0.11, 12, 8), eye); e.scale.set(1, 1.3, 0.3); e.position.set(0, 1.08, 0.06); g.add(e);
    const q = box(0.05, 0.8, 0.05, '#8fd3c3', 0.02); q.position.y = 0.45; g.add(q);
    feathers.push(g);
  }
  const b = box(0.6, 0.6, 0.7, blue, 0.12); b.position.y = 0.75; root.add(b);
  const n = box(0.2, 0.75, 0.22, blue, 0.06); n.position.set(0, 1.35, 0.22); root.add(n);
  const hd = box(0.32, 0.3, 0.36, blue, 0.08); hd.position.set(0, 1.8, 0.3); root.add(hd);
  const bk = mesh(new THREE.ConeGeometry(0.07, 0.22, 4), gold); bk.rotation.x = Math.PI / 2; bk.position.set(0, 1.78, 0.56); root.add(bk);
  for (let i = -1; i <= 1; i++) { const c = mesh(new THREE.SphereGeometry(0.05, 8, 6), blue); c.position.set(i * 0.08, 2.1, 0.3); root.add(c); }
  for (const sx of [-1, 1]) { const l = box(0.06, 0.5, 0.06, gold, 0.02); l.position.set(sx * 0.14, 0.25, 0); root.add(l); }
  for (const sx of [-1, 1]) { const e = box(0.05, 0.06, 0.02, '#1b1218', 0.01); e.position.set(sx * 0.1, 1.84, 0.49); root.add(e); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t) { root.visible = true; feathers.forEach((g, i) => { g.rotation.x = 0.05 * Math.sin(t * 3 + i); }); fan.scale.setScalar(1 + 0.03 * Math.sin(t * 4)); } };
}
export function makeFox() {
  const root = new THREE.Group(); const fur = std('#f39a5d'), white = std('#fff6ee'), ink = std('#2a1a22');
  const tails = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); g.position.set(0, 0.5, -0.4); g.rotation.set(-0.5, 0, -1.3 + 2.6 * i / 8); root.add(g);
    const t1 = box(0.22, 0.9, 0.22, fur, 0.08); t1.position.y = 0.45; g.add(t1);
    const t2 = box(0.22, 0.25, 0.22, white, 0.08); t2.position.y = 0.98; g.add(t2);
    tails.push(g);
  }
  const b = box(0.7, 0.6, 0.9, fur, 0.1); b.position.y = 0.4; root.add(b);
  const h = box(0.7, 0.6, 0.6, fur, 0.1); h.position.set(0, 1.0, 0.25); root.add(h);
  const m = box(0.36, 0.2, 0.2, white, 0.05); m.position.set(0, 0.88, 0.6); root.add(m);
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.ConeGeometry(0.16, 0.36, 4), fur); e.rotation.y = Math.PI / 4; e.position.set(sx * 0.22, 1.46, 0.25); root.add(e);
    const ey = box(0.14, 0.035, 0.02, ink, 0.01); ey.position.set(sx * 0.16, 1.06, 0.56); ey.rotation.z = sx * 0.15; root.add(ey);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t) { root.visible = true; tails.forEach((g, i) => { g.rotation.x = -0.5 + 0.08 * Math.sin(t * 2 + i); }); } };
}

// ------------------------------------------------------------------ 金毛: 圆角方块搭的大狗 (垂耳、羽状尾巴、吐舌头、珊瑚色项圈)
export const DOG = { fur: '#e8ad4c', light: '#f8d993', dark: '#cf8c33', nose: '#3a2420', tongue: '#f27a92', collar: '#ff6f8f' };
function drawDogFace(g, s) {
  const w = 400, h = 200; g.clearRect(0, 0, w, h);
  for (const ex of [104, 296]) {
    const ey = 112, lx = s.look * 8;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#2b1810'; g.lineWidth = 16; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey + 18, 34, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); continue;
    }
    if (s.blink) { g.fillStyle = '#2b1810'; g.fillRect(ex - 36, ey - 5, 72, 12); continue; }
    g.fillStyle = '#2b1810'; g.beginPath(); g.ellipse(ex + lx, ey, 36, 40, 0, 0, 7); g.fill();
    g.fillStyle = '#6b3b20'; g.beginPath(); g.ellipse(ex + lx, ey + 8, 22, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0e08'; g.beginPath(); g.ellipse(ex + lx, ey + 8, 12, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 12 + lx, ey - 14, 12, 13, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 13 + lx, ey + 16, 5, 0, 7); g.fill();
  }
  // 眉毛小肉点 (浅色)
  g.fillStyle = 'rgba(255,236,190,0.9)';
  for (const ex of [104, 296]) { g.beginPath(); g.ellipse(ex - 6, 46, 20, 9, 0, 0, 7); g.fill(); }
}

export function makeDog() {
  const root = new THREE.Group();
  const fur = std(DOG.fur), light = std(DOG.light), dark = std(DOG.dark), noseM = std(DOG.nose, { roughness: 0.3 });
  const tongueM = std(DOG.tongue, { roughness: 0.4 }), collarM = std(DOG.collar), tagM = std('#ffd34d', { metalness: 0.3, roughness: 0.3 });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.94, 0.84, 1.78, 0.2), fur); body.position.set(0, 1.12, -0.22); bodyPivot.add(body);
  const belly = mesh(rbox(0.7, 0.2, 1.3, 0.08), light); belly.position.set(0, 0.72, -0.2); bodyPivot.add(belly);
  const chest = mesh(rbox(0.8, 0.72, 0.34, 0.14), light); chest.position.set(0, 1.0, 0.62); bodyPivot.add(chest);
  const neck = mesh(rbox(0.62, 0.6, 0.52, 0.14), fur); neck.position.set(0, 1.44, 0.55); neck.rotation.x = -0.4; bodyPivot.add(neck);
  const collar = mesh(rbox(0.68, 0.12, 0.58, 0.05), collarM); collar.position.set(0, 1.42, 0.6); collar.rotation.x = -0.4; bodyPivot.add(collar);
  const tag = mesh(rbox(0.14, 0.14, 0.04, 0.03), tagM); tag.position.set(0, 1.3, 0.92); bodyPivot.add(tag);
  // 腿: 前腿 / 后腿 (后腿带浅色羽毛)
  const legs = [];
  for (const [x, z, backLeg] of [[-0.3, 0.45, 0], [0.3, 0.45, 0], [-0.3, -0.85, 1], [0.3, -0.85, 1]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.85, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.27, 0.8, 0.3, 0.08), fur); l.position.y = -0.38; piv.add(l);
    const p = mesh(rbox(0.31, 0.14, 0.38, 0.06), light); p.position.set(0, -0.78, 0.04); piv.add(p);
    if (backLeg) { const f = mesh(rbox(0.22, 0.4, 0.14, 0.06), light); f.position.set(0, -0.2, -0.17); piv.add(f); }
    legs.push(piv);
  }
  // 尾巴: 一节一节 + 下面的浅色羽毛
  const tailBase = new THREE.Group(); tailBase.position.set(0, 1.35, -1.08); bodyPivot.add(tailBase);
  const tailSegs = []; { let p = tailBase;
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Group(); s.position.y = i === 0 ? 0 : 0.2; p.add(s); p = s; tailSegs.push(s);
      const ww = 0.17 - i * 0.012;
      const m = mesh(rbox(ww, 0.25, ww, 0.06), i === 5 ? light : fur); m.position.y = 0.1; s.add(m);
      const f = mesh(rbox(0.07, 0.22, 0.14 + (i < 4 ? i * 0.03 : 0.08), 0.03), light); f.position.set(0, 0.1, -0.12 - i * 0.012); s.add(f);
    } }
  // 头 (脖子处可扭头/歪头/低头)
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.58, 0.72); bodyPivot.add(headPivot);
  const head = mesh(rbox(0.84, 0.76, 0.8, 0.18), fur); head.position.set(0, 0.36, 0.2); headPivot.add(head);
  const faceTex = canvasTex(400, 200, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.38), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.5, 0.605); headPivot.add(face);
  const muzzle = mesh(rbox(0.48, 0.28, 0.4, 0.1), light); muzzle.position.set(0, 0.2, 0.74); headPivot.add(muzzle);
  const nose = mesh(rbox(0.2, 0.13, 0.1, 0.04), noseM); nose.position.set(0, 0.31, 0.94); headPivot.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.07, 0.58); headPivot.add(jaw);
  const jm = mesh(rbox(0.4, 0.1, 0.34, 0.04), light); jm.position.set(0, -0.02, 0.17); jaw.add(jm);
  const tongue = new THREE.Group(); tongue.position.set(0, 0.03, 0.28); jaw.add(tongue);
  const tm = mesh(rbox(0.17, 0.04, 0.24, 0.02), tongueM); tm.position.set(0, 0, 0.1); tongue.add(tm);
  const mouthSlot = new THREE.Group(); mouthSlot.position.set(0, 0.08, 0.98); headPivot.add(mouthSlot);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.42, 0.64, 0.24); headPivot.add(ep);
    const e = mesh(rbox(0.14, 0.5, 0.38, 0.06), dark); e.position.set(sx * 0.04, -0.22, 0); ep.add(e);
    ears.push(ep);
  }
  const tuft = mesh(rbox(0.3, 0.12, 0.3, 0.05), fur); tuft.position.set(0, 0.78, 0.2); tuft.rotation.y = 0.5; headPivot.add(tuft);
  // 拉链外套 (带货同款): 白/浅灰衣身 + 藏青罗纹领口/袖口 + 两侧条纹 + 胸前拉链
  const jacket = new THREE.Group(); bodyPivot.add(jacket);
  const red = std('#e9e9ef'), navy = std('#263a6e'), blueS = std('#3f6fd0'), zip = std('#2f5fc8', { metalness: 0.2 });
  { const jb = mesh(rbox(1.02, 0.92, 1.45, 0.2), red); jb.position.set(0, 1.14, -0.06); jacket.add(jb);
    const jc = mesh(rbox(0.88, 0.78, 0.38, 0.14), red); jc.position.set(0, 1.03, 0.64); jacket.add(jc);
    const zz = mesh(rbox(0.05, 0.72, 0.03, 0.01), zip); zz.position.set(0, 1.05, 0.83); jacket.add(zz);
    const zs = mesh(rbox(0.1, 0.06, 0.04, 0.01), zip); zs.position.set(0, 1.38, 0.84); jacket.add(zs);
    const cl = mesh(rbox(0.74, 0.22, 0.64, 0.08), navy); cl.position.set(0, 1.48, 0.58); cl.rotation.x = -0.4; jacket.add(cl);
    const hemB = mesh(rbox(1.04, 0.12, 0.12, 0.05), navy); hemB.position.set(0, 1.12, -0.76); jacket.add(hemB);
    for (const sx of [-1, 1]) for (const [y, m] of [[1.3, navy], [1.18, blueS]]) { const sp = mesh(rbox(0.02, 0.07, 1.36, 0.01), m); sp.position.set(sx * 0.515, y, -0.06); jacket.add(sp); }
    legs.slice(0, 2).forEach(piv => { const sl = mesh(rbox(0.34, 0.44, 0.37, 0.08), red); sl.position.y = -0.2; piv.add(sl); const cf = mesh(rbox(0.35, 0.1, 0.38, 0.04), navy); cf.position.y = -0.45; piv.add(cf); sl.userData.jk = cf.userData.jk = true; });
  }
  const setJacket = on => { jacket.visible = on; collar.visible = tag.visible = !on; legs.forEach(p => p.children.forEach(c => { if (c.userData.jk) c.visible = on; })); };
  setJacket(false);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', blink: false, look: 0 };
  return {
    root, bodyPivot, headPivot, mouthSlot, tailBase, tongue, ears, setJacket,
    // o: wag (摇尾速度 0..1+), pant, eyes, look, yaw/pitch/tilt, walk, lie, hop, shake, lick, dropY
    update(t, o = {}) {
      root.visible = true;
      const wag = o.wag ?? 0.6, lie = o.lie || 0;
      const br = Math.sin(t * (o.pant === false ? 2.2 : 7)) * (o.pant === false ? 0.012 : 0.02);
      bodyPivot.scale.set(1 + br, 1 - br * 0.5, 1);
      const shake = o.shake || 0;
      bodyPivot.rotation.set(0, 0, shake * 0.22 * Math.sin(t * 38));
      headPivot.rotation.set((o.pitch || 0) + 0.05 * Math.sin(t * 2.1) + (o.lick || 0) * 0.35 * Math.max(0, Math.sin(t * 9)),
                             (o.yaw || 0) + 0.1 * Math.sin(t * 1.2) - shake * 0.35 * Math.sin(t * 38),
                             (o.tilt || 0) + 0.1 * Math.sin(t * 1.5));
      // 垂耳随头甩动
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        ep.rotation.set(0.12 * Math.sin(t * 3 + i), 0, sx * (0.12 + 0.1 * Math.sin(t * 2.4 + i * 1.3) + shake * 0.7 * Math.abs(Math.sin(t * 38)) + (o.hop || 0) * 0.3 * Math.abs(Math.sin(t * 5))));
      });
      // 尾巴: 越热情摇得越快越大
      tailBase.rotation.set(-0.75 + 0.2 * Math.min(wag, 1), 0, (0.25 + 0.35 * wag) * Math.sin(t * (4 + 10 * wag)));
      tailSegs.forEach((s, j) => { s.rotation.z = (0.1 + 0.12 * wag) * Math.sin(t * (4 + 10 * wag) - j * 0.5); s.rotation.x = j > 1 ? -0.12 : 0; });
      // 舌头: 喘气 / 舔
      const pant = o.pant !== false;
      jaw.rotation.x = pant ? 0.25 + 0.08 * Math.sin(t * 14) : 0.02;
      tongue.visible = pant || !!o.lick;
      tongue.rotation.x = 0.5 + 0.1 * Math.sin(t * 14) - (o.lick || 0) * 0.6 * Math.max(0, Math.sin(t * 9));
      tongue.scale.set(1, 1, 1 + (o.lick || 0) * 1.4 * Math.max(0, Math.sin(t * 9)));
      // 走路 / 趴下 / 蹦跳
      legs.forEach((l, i) => {
        const fold = i < 2 ? -1.45 : 1.3;
        l.rotation.x = lie * fold + (1 - lie) * (o.walk || 0) * 0.55 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI));
      });
      const jy = (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35;
      bodyPivot.position.y = jy - lie * 0.62 + (o.dropY || 0);
      st.eyes = o.eyes || 'normal'; st.look = o.look || 0; st.blink = (t % 3.1) < 0.12;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 主人 (新版): 双马尾女生 + 星星卫衣 + 短裤 (按用户给的截图)
function drawOwnerFace(g, s) {
  const w = 320, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(232,120,130,0.55)';
  for (const x of [62, 258]) { g.beginPath(); g.ellipse(x, 196, 32, 17, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[100, -1], [220, 1]]) {
    const ey = 130, k = s.shock ? 1.15 : 1, lx = s.look * 5;
    // 眉毛
    g.strokeStyle = '#7a3e2a'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex - 24, s.shock ? 62 : 72); g.quadraticCurveTo(ex, s.shock ? 52 : 62, ex + 24, s.shock ? 64 : 72); g.stroke();
    if (s.blink) { g.strokeStyle = '#2b1418'; g.lineWidth = 7; g.beginPath(); g.arc(ex, ey - 8, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); continue; }
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 36 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#8a4a26'; g.beginPath(); g.ellipse(ex + lx, ey + 3, 24 * k, 30 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1418'; g.beginPath(); g.ellipse(ex + lx, ey + 6, s.shock ? 9 : 13, s.shock ? 12 : 17, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 8 + lx, ey - 8, 9, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + lx, ey + 15, 4, 0, 7); g.fill();
    // 上眼线 + 外侧三根睫毛
    g.strokeStyle = '#2b1418'; g.lineWidth = 7;
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 37 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 4;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(ex + sx * (22 + i * 4), ey - 26 + i * 9); g.lineTo(ex + sx * (38 + i * 4), ey - 38 + i * 10); g.stroke(); }
  }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 222, 13, 16, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2456a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(160, 200, 16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
const starHoodieTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b79ad8'; g.fillRect(0, 0, w, h);
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } g.fill(); };
  const pts = [[40, 40, '#ffd54a'], [130, 30, '#ffffff'], [215, 50, '#ffd54a'], [85, 120, '#ffffff'], [175, 125, '#ffd54a'], [30, 200, '#ffffff'], [120, 210, '#ffd54a'], [210, 205, '#ffffff']];
  for (const [x, y, c] of pts) for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) star(x + dx, y + dy, 17, c);
});
starHoodieTex.wrapS = starHoodieTex.wrapT = THREE.RepeatWrapping;

export function makeOwner() {
  const root = new THREE.Group();
  const skin = std('#f2c2aa'), hair = std('#3b1a1f', { roughness: 0.6 }), hairHi = std('#4d2329', { roughness: 0.6 });
  const hood = std('#ffffff', { map: starHoodieTex }), cream = std('#f7e7dc'), shorts = std('#eedfd6'), sock = std('#f6eef0');
  const band = std('#f2c23a'), shoe = std('#fbf3f3'), sole = std('#8ec5f0'), daisy = std('#ffffff'), daisyC = std('#f2c23a');
  // 腿 + 袜子 + 鞋
  for (const sx of [-1, 1]) {
    const l = box(0.22, 0.5, 0.24, skin, 0.05); l.position.set(sx * 0.17, 0.78, 0); root.add(l);
    const so = box(0.25, 0.42, 0.27, sock, 0.06); so.position.set(sx * 0.17, 0.36, 0); root.add(so);
    const b = box(0.27, 0.06, 0.29, band, 0.02); b.position.set(sx * 0.17, 0.57, 0); root.add(b);
    const sh = box(0.3, 0.16, 0.38, shoe, 0.06); sh.position.set(sx * 0.17, 0.11, 0.05); root.add(sh);
    const sl = box(0.31, 0.05, 0.39, sole, 0.02); sl.position.set(sx * 0.17, 0.025, 0.05); root.add(sl);
    const hm = box(0.3, 0.07, 0.32, cream, 0.02); hm.position.set(sx * 0.17, 1.02, 0); root.add(hm);
  }
  const sh = box(0.72, 0.3, 0.42, shorts, 0.06); sh.position.y = 1.18; root.add(sh);
  // 星星卫衣: 衣身 + 下摆罗纹 + 领口
  const torso = box(0.86, 0.78, 0.5, hood, 0.1); torso.position.y = 1.7; root.add(torso);
  const hem = box(0.9, 0.12, 0.54, cream, 0.05); hem.position.y = 1.31; root.add(hem);
  const col = box(0.36, 0.06, 0.1, cream, 0.03); col.position.set(0, 2.06, 0.22); root.add(col);
  const neck = box(0.2, 0.14, 0.18, skin, 0.04); neck.position.y = 2.12; root.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.55, 2.0, 0); root.add(piv);
    const sl_ = box(0.26, 0.72, 0.28, hood, 0.08); sl_.position.y = -0.36; piv.add(sl_);
    const cf = box(0.28, 0.1, 0.3, cream, 0.03); cf.position.y = -0.76; piv.add(cf);
    const hnd = box(0.2, 0.18, 0.22, skin, 0.06); hnd.position.y = -0.9; piv.add(hnd);
    arms.push(piv);
  }
  // 头 + 脸
  const headG = new THREE.Group(); headG.position.y = 2.18; root.add(headG);
  const hd = box(0.96, 0.84, 0.8, skin, 0.1); hd.position.y = 0.44; headG.add(hd);
  const faceTex = canvasTex(320, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.74), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.405); headG.add(face);
  // 头发: 头顶 + 后脑 + 一块块的刘海 + 脸两侧的长发
  const top = box(1.06, 0.22, 0.9, hair, 0.08); top.position.y = 0.92; headG.add(top);
  const bk = box(1.04, 0.9, 0.2, hair, 0.08); bk.position.set(0, 0.48, -0.38); headG.add(bk);
  for (let i = 0; i < 5; i++) { const bg_ = box(0.19, 0.2 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.38 + i * 0.19, 0.76 - (i % 2) * 0.03, 0.41); headG.add(bg_); }
  const locks = [];
  for (const sx of [-1, 1]) {
    const lk = new THREE.Group(); lk.position.set(sx * 0.5, 0.85, 0.3); headG.add(lk);
    for (let j = 0; j < 4; j++) { const seg = box(0.1, 0.22, 0.12, j % 2 ? hairHi : hair, 0.04); seg.position.set(0, -0.12 - j * 0.2, 0); lk.add(seg); }
    locks.push(lk);
    const sd = box(0.12, 0.6, 0.55, hair, 0.05); sd.position.set(sx * 0.5, 0.55, -0.08); headG.add(sd);
  }
  // 双马尾: 一节一节的方块链, 会甩
  const tails = [];
  for (const sx of [-1, 1]) {
    const base = new THREE.Group(); base.position.set(sx * 0.52, 0.82, -0.2); headG.add(base);
    const tie = mesh(new THREE.TorusGeometry(0.09, 0.045, 8, 16), band); tie.rotation.y = Math.PI / 2; base.add(tie);
    let p = base; const segs = [];
    for (let j = 0; j < 7; j++) {
      const s_ = new THREE.Group(); s_.position.y = j === 0 ? 0 : -0.19; p.add(s_); p = s_; segs.push(s_);
      const ww = 0.2 - j * 0.012; const m = box(ww, 0.22, ww, j % 2 ? hairHi : hair, 0.05); m.position.y = -0.1; s_.add(m);
    }
    tails.push({ base, segs, sx });
  }
  // 小雏菊发卡
  const dz = new THREE.Group(); dz.position.set(0.3, 0.86, 0.43); headG.add(dz);
  for (let i = 0; i < 5; i++) { const pt = box(0.07, 0.13, 0.03, daisy, 0.02); const g_ = new THREE.Group(); g_.rotation.z = i * Math.PI * 2 / 5; pt.position.y = 0.07; g_.add(pt); dz.add(g_); }
  const dc = box(0.06, 0.06, 0.05, daisyC, 0.02); dc.position.z = 0.02; dz.add(dc);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.6 * Math.sin(t * 0.7);
      drawOwnerFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : o.salute ? -2.3 : o.reachL ? -1.25 - 0.1 * Math.sin(t * 6) : -0.08 - 0.03 * Math.sin(t * 2.4));
      if (o.salute) arms[0].rotation.x = -0.5;
      arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.08 + 0.03 * Math.sin(t * 2.4));
      headG.rotation.set(0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      dz.rotation.z = 0.15 * Math.sin(t * 2.5);
      const sw = o.blow ? 1 : 0;
      tails.forEach(({ base, segs, sx }, i) => {
        base.rotation.set(0.1 * Math.sin(t * 1.7 + i), 0, sx * (0.45 + 0.08 * Math.sin(t * 2.2 + i) + sw * 0.6));
        segs.forEach((s_, j) => { s_.rotation.z = sx * ((j > 0 ? 0.06 : 0) + (0.05 + sw * 0.15) * Math.sin(t * (2.4 + sw * 9) - j * 0.6 + i)); s_.rotation.x = 0.04 * Math.sin(t * 1.9 - j * 0.5); });
      });
      locks.forEach((lk, i) => { lk.rotation.z = 0.04 * Math.sin(t * 1.8 + i); });
    },
  };
}

// 黄色 EVA 咬咬圈 (带货同款): 圆环 + 一圈凸起花纹
export function makeRing(R = 0.32) {
  const g = new THREE.Group(), m = std('#ffd23a', { roughness: 0.45 });
  g.add(mesh(new THREE.TorusGeometry(R, R * 0.22, 14, 40), m));
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = mesh(rbox(R * 0.16, R * 0.08, R * 0.3, 0.01), std('#f2be1c')); b.position.set(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2, 0); b.rotation.z = a + 0.4; g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ 柯基 (彭布罗克, 红白色): 大立耳、小短腿、圆屁股、短尾巴
export const CORGI = { fur: '#ec9447', white: '#fff6ec', earIn: '#ffc6b8', nose: '#2b1a16', tongue: '#f27a92', scarf: '#5fb6f0' };
function drawCorgiFace(g, s) {
  const w = 400, h = 220; g.clearRect(0, 0, w, h);
  // 额头白色条纹 (blaze)
  g.fillStyle = CORGI.white; g.beginPath(); g.moveTo(170, 0); g.lineTo(230, 0); g.lineTo(250, 220); g.lineTo(150, 220); g.closePath(); g.fill();
  for (const ex of [100, 300]) {
    const ey = 122, lx = s.look * 8;
    if (s.eyes === 'happy') { g.strokeStyle = '#2b1810'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(ex, ey + 16, 30, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); continue; }
    if (s.blink) { g.fillStyle = '#2b1810'; g.fillRect(ex - 32, ey - 5, 64, 11); continue; }
    const k = s.eyes === 'big' ? 1.2 : 1;
    g.fillStyle = '#2b1810'; g.beginPath(); g.ellipse(ex + lx, ey, 32 * k, 36 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#5e3420'; g.beginPath(); g.ellipse(ex + lx, ey + 7, 19 * k, 21 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 10 + lx, ey - 12, 11 * k, 12 * k, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 12 + lx, ey + 14, 4.5, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(255,230,200,0.95)';   // 眉毛小点
  for (const ex of [92, 308]) { g.beginPath(); g.ellipse(ex, 58, 16, 8, 0, 0, 7); g.fill(); }
}

export function makeCorgi() {
  const root = new THREE.Group();
  const fur = std(CORGI.fur), white = std(CORGI.white), earIn = std(CORGI.earIn), noseM = std(CORGI.nose, { roughness: 0.3 });
  const tongueM = std(CORGI.tongue, { roughness: 0.4 }), scarfM = std(CORGI.scarf);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.9, 0.66, 1.62, 0.2), fur); body.position.set(0, 0.64, -0.2); bodyPivot.add(body);
  const belly = mesh(rbox(0.7, 0.2, 1.3, 0.08), white); belly.position.set(0, 0.34, -0.2); bodyPivot.add(belly);
  const chest = mesh(rbox(0.8, 0.62, 0.34, 0.15), white); chest.position.set(0, 0.6, 0.58); bodyPivot.add(chest);
  const neck = mesh(rbox(0.6, 0.48, 0.46, 0.14), white); neck.position.set(0, 0.92, 0.52); neck.rotation.x = -0.35; bodyPivot.add(neck);
  const neckSide = mesh(rbox(0.64, 0.4, 0.3, 0.12), fur); neckSide.position.set(0, 0.98, 0.38); neckSide.rotation.x = -0.35; bodyPivot.add(neckSide);
  const scarf = mesh(rbox(0.66, 0.1, 0.5, 0.04), scarfM); scarf.position.set(0, 0.86, 0.55); scarf.rotation.x = -0.35; bodyPivot.add(scarf);
  // 圆滚滚的屁股: 两团白色“裤子”毛
  const butt = new THREE.Group(); butt.position.set(0, 0.62, -1.0); bodyPivot.add(butt);
  for (const sx of [-1, 1]) { const b = mesh(new THREE.SphereGeometry(0.33, 20, 14), white); b.scale.set(1, 1, 0.75); b.position.set(sx * 0.2, -0.04, 0); butt.add(b); }
  const buttTop = mesh(new THREE.SphereGeometry(0.36, 20, 14), fur); buttTop.scale.set(1.25, 0.8, 0.7); buttTop.position.set(0, 0.16, 0.06); butt.add(buttTop);
  const nub = mesh(rbox(0.16, 0.13, 0.12, 0.05), fur); nub.position.set(0, 0.3, -0.18); butt.add(nub);   // 天生短尾
  // 小短腿 (白袜子)
  const legs = [];
  for (const [x, z] of [[-0.27, 0.45], [0.27, 0.45], [-0.27, -0.78], [0.27, -0.78]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.36, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.24, 0.3, 0.27, 0.08), z > 0 ? white : fur); l.position.y = -0.15; piv.add(l);
    const p = mesh(rbox(0.27, 0.11, 0.33, 0.05), white); p.position.set(0, -0.3, 0.04); piv.add(p);
    legs.push(piv);
  }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.05, 0.66); bodyPivot.add(headPivot);
  const head = mesh(rbox(0.84, 0.7, 0.72, 0.17), fur); head.position.set(0, 0.3, 0.16); headPivot.add(head);
  const cheeks = mesh(rbox(0.86, 0.3, 0.5, 0.12), white); cheeks.position.set(0, 0.08, 0.3); headPivot.add(cheeks);
  const faceTex = canvasTex(400, 220, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.44), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.525); headPivot.add(face);
  const muzzle = mesh(rbox(0.44, 0.26, 0.36, 0.1), white); muzzle.position.set(0, 0.14, 0.64); headPivot.add(muzzle);
  const nose = mesh(rbox(0.18, 0.12, 0.1, 0.04), noseM); nose.position.set(0, 0.24, 0.82); headPivot.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.02, 0.5); headPivot.add(jaw);
  const jm = mesh(rbox(0.36, 0.09, 0.3, 0.04), white); jm.position.set(0, -0.02, 0.15); jaw.add(jm);
  const tongue = new THREE.Group(); tongue.position.set(0, 0.02, 0.24); jaw.add(tongue);
  const tm = mesh(rbox(0.15, 0.04, 0.22, 0.02), tongueM); tm.position.set(0, 0, 0.09); tongue.add(tm);
  // 大立耳
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.27, 0.6, 0.12); headPivot.add(ep);
    const e = mesh(new THREE.ConeGeometry(0.27, 0.72, 4, 1), fur); e.rotation.y = Math.PI / 4; e.scale.set(1, 1, 0.45); e.position.y = 0.34; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.17, 0.5, 4, 1), earIn); ei.rotation.y = Math.PI / 4; ei.scale.set(1, 1, 0.3); ei.position.set(0, 0.28, 0.07); ep.add(ei);
    ears.push(ep);
  }
  const crownSlot = new THREE.Group(); crownSlot.position.set(0, 0.68, 0.16); headPivot.add(crownSlot);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', blink: false, look: 0 };
  return {
    root, bodyPivot, headPivot, butt, legs, crownSlot,
    // o: wiggle (屁股扭), pant, eyes, look, yaw/pitch/tilt, walk, run, sploot, hop, lick, dropY, paw (抬前爪), lie
    update(t, o = {}) {
      root.visible = true;
      const run = o.run || 0, walk = o.walk || 0, sp = o.sploot || 0, lie = o.lie || 0;
      const br = Math.sin(t * (o.pant === false ? 2.2 : 7)) * 0.018;
      bodyPivot.scale.set(1 + br, 1 - br * 0.5, 1);
      const wig = o.wiggle ?? 0.4;
      butt.rotation.set(0, wig * 0.3 * Math.sin(t * (6 + 8 * wig)), wig * 0.18 * Math.sin(t * (6 + 8 * wig)));
      nub.rotation.z = wig * 0.6 * Math.sin(t * 18);
      headPivot.rotation.set((o.pitch || 0) + 0.05 * Math.sin(t * 2.1) + (o.lick || 0) * 0.3 * Math.max(0, Math.sin(t * 9)),
                             (o.yaw || 0) + 0.1 * Math.sin(t * 1.2), (o.tilt || 0) + 0.1 * Math.sin(t * 1.5));
      ears.forEach((ep, i) => { const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2)) ** 14;
        ep.rotation.set(-0.08 + 0.06 * Math.sin(t * 1.6 + i) - run * 0.45 - 0.3 * flick, 0, sx * (-0.12 - 0.05 * Math.sin(t * 2 + i) - run * 0.2 - 0.25 * flick)); });
      const pant = o.pant !== false;
      jaw.rotation.x = pant ? 0.22 + 0.08 * Math.sin(t * 14) : 0.02;
      tongue.visible = pant || !!o.lick;
      tongue.rotation.x = 0.5 + 0.1 * Math.sin(t * 14) - (o.lick || 0) * 0.6 * Math.max(0, Math.sin(t * 9));
      tongue.scale.set(1, 1, 1 + (o.lick || 0) * 1.4 * Math.max(0, Math.sin(t * 9)));
      // 腿: 走 / 跑 / 青蛙趴 / 趴
      const fq = run ? 22 : 10, amp = run ? 0.9 : 0.6 * walk;
      legs.forEach((l, i) => {
        const front = i < 2, ph = i === 0 || i === 3 ? 0 : Math.PI;
        let rx = amp * Math.sin(t * fq + ph);
        rx = lerp(rx, front ? -1.4 : 1.45, Math.max(sp, lie));
        l.rotation.x = rx;
      });
      if (o.paw) legs[1].rotation.x = -1.1 - 0.15 * Math.sin(t * 8);
      const jy = (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.3 + run * 0.08 * Math.abs(Math.sin(t * fq));
      bodyPivot.position.y = jy - Math.max(sp, lie) * 0.3 + (o.dropY || 0);
      bodyPivot.rotation.x = run * 0.05 * Math.sin(t * fq);
      st.eyes = o.eyes || 'normal'; st.look = o.look || 0; st.blink = (t % 3.3) < 0.12;
      drawCorgiFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}
// 皇冠道具
export function makeCrown() {
  const g = new THREE.Group(), gold = std('#ffcf3a', { metalness: 0.6, roughness: 0.3, emissive: new THREE.Color('#ffb000'), emissiveIntensity: 0.15 });
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.12, 8, 1, true), gold));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = mesh(new THREE.ConeGeometry(0.06, 0.18, 4), gold); c.position.set(Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24); g.add(c);
    const gem = mesh(new THREE.SphereGeometry(0.035, 8, 6), std(['#ff4d6d', '#4d9bff', '#5fd38a'][i % 3], { roughness: 0.2 })); gem.position.set(Math.cos(a) * 0.255, 0.0, Math.sin(a) * 0.255); g.add(gem); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ 小土松: 奶油色蓬松方块狗
// 土松: 中华田园犬里的长毛型, 毛蓬松 (双层毛), 立耳, 尾巴卷在背上. 颜色/花纹是我们自己的.
export const TUS = { fur: '#f4d3a0', furDk: '#e4b47a', furLt: '#fff4e2', ear: '#e9b070', earIn: '#ffd6c6', nose: '#2b1b20', collar: '#ff6f9e', bell: '#ffd34d' };

function drawTusFace(g, s) {
  const w = 520, h = 450; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(240,110,140,0.7)';
  for (const x of [40, 412]) { g.beginPath(); g.roundRect(x, 262, 68, 30, 8); g.fill(); }
  // 豆豆眉 (土松常见的“四眼”小眉点)
  g.fillStyle = '#c98a4e';
  for (const [ex, sx] of [[132, -1], [388, 1]]) {
    const dy = s.eyes === 'sad' ? sx * -10 : 0;
    g.save(); g.translate(ex, 46 + (s.eyes === 'big' ? -10 : 0)); g.rotate(s.eyes === 'sad' ? sx * -0.35 : 0);
    g.beginPath(); g.roundRect(-30, -12 + dy * 0, 60, 24, 10); g.fill(); g.restore();
  }
  for (const ex of [132, 388]) {
    const ey = 150, lx = s.look * 14, ly = s.lookY * 10;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 46, ey + 26); g.lineTo(ex, ey - 20); g.lineTo(ex + 46, ey + 26); g.stroke(); continue;
    }
    if (s.eyes === 'sleep') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 14; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey - 10, 40, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); continue;
    }
    const k = s.eyes === 'big' ? 1.18 : 1;
    const open = s.open, eh = 128 * open * k, ew = 108 * k;
    let top = ey - 64 * k + (1 - open) * 60;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - ew / 2, ey - 6, ew, 14); continue; }
    g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(ex - ew / 2, top, ew, eh, 18); g.fill();
    if (s.eyes === 'sad') {   // 下垂的上眼皮
      g.fillStyle = TUS.fur; g.beginPath();
      const sx = ex < 260 ? -1 : 1;
      g.moveTo(ex - ew / 2 - 4, top - 4); g.lineTo(ex + ew / 2 + 4, top - 4);
      g.lineTo(ex + ew / 2 + 4, top + (sx > 0 ? 44 : 14)); g.lineTo(ex - ew / 2 - 4, top + (sx > 0 ? 14 : 44)); g.fill();
    }
    if (open > 0.6) {
      g.fillStyle = '#ffffff';
      const t2 = s.eyes === 'sad' ? top + 30 : top;
      g.fillRect(ex - 38 + lx, t2 + 16 + ly, 36 * k, 36 * k);
      g.fillRect(ex + 14 + lx, t2 + 76 * k + ly, 20, 20);
      if (s.eyes === 'big') { g.fillRect(ex - 12 + lx, t2 + 90 + ly, 12, 12); }
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex + 24 + lx, top + 12, 10, 10); g.globalAlpha = 1; }
    }
  }
}
function drawTusMouth(g, s) {
  const w = 240, h = 150; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#8a4a3c'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(120, 30); g.lineTo(120, 62); g.stroke();   // 人中
  if (s.mouth === 'w') { g.beginPath(); g.moveTo(70, 66); g.quadraticCurveTo(95, 96, 120, 62); g.quadraticCurveTo(145, 96, 170, 66); g.stroke(); }
  else if (s.mouth === 'open') {
    g.fillStyle = '#7a2f3a'; g.beginPath(); g.moveTo(64, 62); g.quadraticCurveTo(120, 160, 176, 62); g.closePath(); g.fill();
    g.fillStyle = '#ff8fa6'; g.beginPath(); g.ellipse(120, 112, 30, 22, 0, 0, 7); g.fill();
  } else if (s.mouth === 'o') { g.fillStyle = '#7a2f3a'; g.beginPath(); g.ellipse(120, 92, 24, 26, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(84, 76); g.quadraticCurveTo(120, 64, 156, 76); g.stroke(); }
}
// 身上的毛: 一簇簇小卷毛 + 几个白色小爪印
const tusFurTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = TUS.fur; g.fillRect(0, 0, w, h);
  const r = rng(17);
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = r() * h, s = 8 + r() * 10;
    g.strokeStyle = r() < 0.55 ? 'rgba(255,246,228,0.75)' : 'rgba(214,160,100,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      g.beginPath(); g.moveTo(x + dx - s, y + dy); g.quadraticCurveTo(x + dx - s / 2, y + dy + s * 0.8, x + dx, y + dy); g.quadraticCurveTo(x + dx + s / 2, y + dy + s * 0.8, x + dx + s, y + dy); g.stroke();
    }
  }
  const paw = (x, y, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(0, 6, 11, 9, 0, 0, 7); g.fill();
    for (const [px, py] of [[-12, -8], [-4, -14], [4, -14], [12, -8]]) { g.beginPath(); g.ellipse(px, py, 4.5, 5.5, 0, 0, 7); g.fill(); }
    g.restore();
  };
  for (const [x, y, a] of [[60, 70, -0.4], [190, 120, 0.5], [100, 200, 0.2]]) paw(x, y, a);
});
tusFurTex.wrapS = tusFurTex.wrapT = THREE.RepeatWrapping;

export function makeTusong() {
  const root = new THREE.Group();
  const furMat = std('#ffffff', { map: tusFurTex });
  const headMat = std(TUS.fur, { emissive: new THREE.Color(TUS.fur), emissiveIntensity: 0.1 });
  const lt = std(TUS.furLt), dk = std(TUS.furDk), earMat = std(TUS.ear), earInMat = std(TUS.earIn), ink = std(TUS.nose, { roughness: 0.4 });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.95, 0.78, 1.35, 0.16), furMat); body.position.set(0, 0.66, -0.45); bodyPivot.add(body);
  const chest = mesh(rbox(0.82, 0.62, 0.34, 0.14), lt); chest.position.set(0, 0.68, 0.18); bodyPivot.add(chest);
  // 身上蓬起来的毛簇 (会跟着抖)
  const tufts = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const tf = mesh(rbox(0.14, 0.22, 0.26, 0.06), i === 1 ? lt : furMat); tf.position.set(sx * 0.5, 0.62 + (i % 2) * 0.12, -0.1 - i * 0.38); tf.rotation.z = sx * 0.4; bodyPivot.add(tf); tufts.push(tf);
  }
  for (let i = 0; i < 3; i++) { const tf = mesh(rbox(0.3, 0.14, 0.26, 0.06), i % 2 ? lt : furMat); tf.position.set(0, 1.06, -0.25 - i * 0.36); bodyPivot.add(tf); tufts.push(tf); }
  // 四条腿 (白袜子)
  const legs = [];
  for (const [x, z] of [[-0.27, 0.06], [0.27, 0.06], [-0.27, -0.95], [0.27, -0.95]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.44, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.26, 0.36, 0.28, 0.08), furMat); l.position.y = -0.14; piv.add(l);
    const sock = mesh(rbox(0.29, 0.15, 0.33, 0.06), lt); sock.position.set(0, -0.36, 0.02); piv.add(sock);
    legs.push(piv);
  }
  // 卷尾巴 (蓬松, 白尾尖) + 螺旋桨模式
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.98, -1.08); bodyPivot.add(tailBase);
  const tailSpin = new THREE.Group(); tailBase.add(tailSpin);
  const tailRoot = new THREE.Group(); tailSpin.add(tailRoot);
  const segs = []; { let p = tailRoot;
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Group(); s.position.y = i === 0 ? 0 : 0.17;
      const ww = [0.24, 0.3, 0.33, 0.32, 0.28, 0.22][i];
      const m = mesh(rbox(ww, 0.24, ww, 0.09), i >= 4 ? lt : furMat); m.position.y = 0.09; s.add(m); p.add(s); p = s; segs.push(s);
    } }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), new THREE.MeshBasicMaterial({ color: '#fff0d8', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  blur.position.z = -0.05; tailBase.add(blur);
  // 毛领子 + 项圈 + 小铃铛
  const ruff = [];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * Math.PI * 1.9 / 8;
    const tf = mesh(rbox(0.34, 0.34, 0.34, 0.12), i % 2 ? lt : headMat); tf.position.set(Math.sin(a) * 0.58, 0.98 + Math.cos(a) * 0.44, 0.08); tf.rotation.z = -a * 0.5; bodyPivot.add(tf); ruff.push(tf);
  }
  const collar = mesh(rbox(0.86, 0.12, 0.5, 0.05), std(TUS.collar)); collar.position.set(0, 0.97, 0.22); bodyPivot.add(collar);
  const bell = mesh(new THREE.SphereGeometry(0.08, 16, 12), std(TUS.bell, { roughness: 0.3, metalness: 0.3 })); bell.position.set(0, 0.86, 0.5); bodyPivot.add(bell);
  const collarAnchor = new THREE.Object3D(); collarAnchor.position.set(0, 1.0, -0.05); bodyPivot.add(collarAnchor);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.0, 0.22); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.15, 0.98, 0.95, 0.2), headMat); head.position.set(0, 0.45, 0.1); headPivot.add(head);
  for (const sx of [-1, 1]) {   // 蓬蓬的腮帮子毛
    const c = mesh(rbox(0.3, 0.42, 0.52, 0.13), lt); c.position.set(sx * 0.58, 0.24, 0.12); c.rotation.z = sx * 0.25; headPivot.add(c);
    const c2 = mesh(rbox(0.22, 0.26, 0.4, 0.1), headMat); c2.position.set(sx * 0.66, 0.5, 0.05); c2.rotation.z = sx * 0.4; headPivot.add(c2);
  }
  const forelock = mesh(rbox(0.36, 0.16, 0.34, 0.07), headMat); forelock.position.set(0.06, 0.98, 0.2); forelock.rotation.z = 0.25; headPivot.add(forelock);
  const faceTex = canvasTex(520, 450, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.45, 0.582); headPivot.add(face);
  const muzzleG = new THREE.Group(); muzzleG.position.set(0, 0.2, 0.62); headPivot.add(muzzleG);
  const muzzle = mesh(rbox(0.58, 0.38, 0.34, 0.13), lt); muzzle.position.z = 0.08; muzzleG.add(muzzle);
  const nose = mesh(rbox(0.22, 0.14, 0.1, 0.05), ink); nose.position.set(0, 0.13, 0.27); muzzleG.add(nose);
  const noseHi = mesh(rbox(0.07, 0.03, 0.02, 0.01), std('#ffffff')); noseHi.position.set(-0.04, 0.17, 0.32); muzzleG.add(noseHi);
  const mouthTex = canvasTex(240, 150, () => {});
  const mouthP = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouthP.position.set(0, -0.04, 0.255); muzzleG.add(mouthP);
  const tongue = mesh(rbox(0.15, 0.05, 0.2, 0.02), std('#ff7d98')); tongue.position.set(0, -0.15, 0.3); muzzleG.add(tongue);
  // 立耳
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.36, 0.9, 0.06); headPivot.add(ep);
    const e = mesh(new THREE.ConeGeometry(0.24, 0.46, 4, 1), earMat); e.rotation.y = Math.PI / 4; e.position.y = 0.21; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.13, 0.3, 4, 1), earInMat); ei.rotation.y = Math.PI / 4; ei.position.set(0, 0.16, 0.1); ep.add(ei);
    ears.push(ep);
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  const api = {
    root, bodyPivot, headPivot, muzzleG, ears, legs, collarAnchor, st,
    // o: yaw/pitch/tilt, ears(0..1 飞机耳), eyes(normal/happy/sad/big/sleep), look, mouth(w/open/o/flat), tongue,
    //    wag(Hz), wagAmp, tail('curl'/'spin'/'down'), walk, hop, dropY, lie(0..1), shake(0..1), sniff(0..1)
    update(t, o = {}) {
      root.visible = true;
      const pant = o.tongue ? 1 : 0;
      const br = Math.sin(t * (pant ? 9 : 2.3)) * (pant ? 0.022 : 0.015);
      const lie = o.lie || 0;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      // 抖毛: 身体左右快抖, 毛簇跟着甩
      const sh = o.shake || 0;
      bodyPivot.rotation.set(0, 0, sh * 0.22 * Math.sin(t * 38));
      tufts.forEach((tf, i) => { tf.scale.setScalar(1 + sh * 0.35 + 0.05 * Math.sin(t * 3 + i)); });
      ruff.forEach((tf, i) => { tf.scale.setScalar(1 + 0.05 * Math.sin(t * 2.3 + i) + sh * 0.25); });
      const sniff = o.sniff || 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sniff * (0.25 + 0.05 * Math.sin(t * 20)) + lie * 0.15,
        (o.yaw || 0) + 0.12 * Math.sin(t * 1.1) + sh * 0.5 * Math.sin(t * 38 + 1), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      muzzleG.scale.set(1, 1 + sniff * 0.06 * Math.sin(t * 34), 1);
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const flat = o.ears || 0;
        ep.rotation.set(-0.12 * Math.sin(t * 1.3 + i) - 0.7 * flat - 0.35 * flick,
                        sx * (0.18 * Math.sin(t * 0.9 + i * 1.7) + 0.5 * flick),
                        -sx * (0.1 + 0.8 * flat + 0.25 * flick));
      });
      // 腿: 走路 / 趴下
      const wk = o.walk || 0, sp = o.walkHz || 9;
      legs.forEach((l, i) => {
        const ph = (i === 0 || i === 3) ? 0 : Math.PI;
        l.rotation.x = (1 - lie) * wk * 0.6 * Math.sin(t * sp + ph) + lie * (i < 2 ? -1.45 : 1.4);
      });
      // 尾巴
      const mode = o.tail || 'curl', hz = o.wag ?? 1.6, amp = o.wagAmp ?? 0.35;
      blur.visible = mode === 'spin';
      if (mode === 'spin') {
        tailSpin.rotation.set(0, 0, t * 26); tailRoot.rotation.set(0, 0, 0);
        segs.forEach(s => s.rotation.set(0, 0, 0));
        tailBase.rotation.set(-1.5, 0, 0); tailBase.position.set(0, 0.85, -1.1);
      } else {
        tailBase.rotation.set(0, 0, 0); tailBase.position.set(0, 0.98, -1.08);
        tailSpin.rotation.set(0, 0, 0);
        const down = mode === 'down';
        tailRoot.rotation.set(down ? -2.3 : -0.35, 0, amp * Math.sin(2 * Math.PI * hz * t) + (o.wagBias || 0));
        segs.forEach((s, j) => {
          s.rotation.x = j ? (down ? 0.15 : 0.42) : 0;
          s.rotation.z = j ? amp * 0.4 * Math.sin(2 * Math.PI * hz * t - j * 0.7) : 0;
        });
      }
      const hop = o.hop || 0;
      const jy = hop * Math.abs(Math.sin(t * Math.PI * (o.hopHz || 1.6))) * 0.35;
      bodyPivot.position.y = jy + (o.dropY || 0) - lie * 0.3;
      tongue.visible = !!o.tongue; tongue.rotation.x = 0.5 + 0.15 * Math.sin(t * 9); tongue.position.y = -0.15 - 0.03 * Math.sin(t * 9);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? (o.tongue ? 'open' : 'w'), shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if ((st.eyes === 'normal' || st.eyes === 'sad') && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawTusFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawTusMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}
