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
    if (s.eyes === 'x') {   // >< 难受
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square';
      const d = ex < 260 ? 1 : -1;
      g.beginPath(); g.moveTo(ex - 46 * d, ey - 40); g.lineTo(ex + 40 * d, ey); g.lineTo(ex - 46 * d, ey + 40); g.stroke();
      continue;
    }
    if (s.eyes === 'star') {  // 眼睛发亮: 黑方眼 + 大十字星
      g.fillStyle = '#1b1218'; g.fillRect(ex - 62, ey - 75, 124, 150);
      const k = 1 + 0.15 * Math.sin(s.t * 12);
      g.fillStyle = '#ffffff'; g.save(); g.translate(ex, ey - 5); g.scale(k, k);
      g.beginPath(); g.moveTo(0, -52); g.lineTo(12, -12); g.lineTo(52, 0); g.lineTo(12, 12); g.lineTo(0, 52); g.lineTo(-12, 12); g.lineTo(-52, 0); g.lineTo(-12, -12); g.fill();
      g.restore(); g.fillStyle = '#ffffff'; g.fillRect(ex + 30, ey + 40, 18, 18);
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
  else if (s.mouth === 'tongue') { g.beginPath(); g.moveTo(228, 344); g.lineTo(244, 356); g.lineTo(260, 344); g.lineTo(276, 356); g.lineTo(292, 344); g.stroke();
    g.fillStyle = '#ff7f9f'; g.beginPath(); g.roundRect(248, 352, 26, 22 + 10 * Math.abs(Math.sin(s.t * 14)), 10); g.fill(); }
  else if (s.mouth === 'wave') { g.beginPath(); g.moveTo(222, 352); for (let i = 1; i <= 6; i++) g.lineTo(222 + i * 13, i % 2 ? 342 : 358); g.stroke(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(236, 350); g.lineTo(284, 350); g.stroke(); }
  if (s.milk) { g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.roundRect(196, 326, 128, 26, 12); g.fill();
    for (const x of [214, 262, 300]) { g.beginPath(); g.roundRect(x, 340, 16, 22 + (x % 3) * 6, 8); g.fill(); } }
  if (s.drool > 0) { const L = 30 + 60 * s.drool; g.fillStyle = 'rgba(190,230,255,0.95)';
    g.beginPath(); g.roundRect(280, 352, 14, L, 7); g.fill(); g.beginPath(); g.arc(287, 352 + L, 12, 0, 7); g.fill(); }
  if (s.sweat) { g.fillStyle = '#8fd3ff'; g.beginPath(); g.moveTo(470, 40); g.quadraticCurveTo(500, 96, 470, 110); g.quadraticCurveTo(440, 96, 470, 40); g.fill(); }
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

export function makeCat(outfit = false) {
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
  if (outfit) {
    const cap = new THREE.Group(); cap.position.set(-0.18, 1.02, 0.12); cap.rotation.set(-0.05, 0.25, 0.22); headPivot.add(cap);
    const pk = std('#f2789a');
    cap.add(mesh(rbox(0.56, 0.18, 0.5, 0.08), pk));
    const br = mesh(rbox(0.5, 0.04, 0.24, 0.02), std('#ee6a8e')); br.position.set(-0.05, -0.07, 0.33); cap.add(br);
    const bd = mesh(rbox(0.16, 0.11, 0.03, 0.01), std('#ffffff')); bd.position.set(0, 0.01, 0.26); cap.add(bd);
    const dm = mesh(rbox(0.06, 0.06, 0.02, 0.005), std('#e8587e')); dm.position.set(0, 0.01, 0.28); dm.rotation.z = Math.PI / 4; cap.add(dm);
    const bt = mesh(rbox(0.07, 0.04, 0.07, 0.01), std('#ffffff')); bt.position.y = 0.1; cap.add(bt);
    const scarfTex = canvasTex(256, 192, (g, w, h) => {
      g.fillStyle = '#5b8fd0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w / 2, h); g.closePath(); g.fill();
      for (const [x, y, c] of [[110, 40, '#f2a0b8'], [140, 95, '#ffffff']]) {
        g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 22, 8, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(x + 18, y); g.lineTo(x + 32, y - 8); g.lineTo(x + 32, y + 8); g.fill();
      }
    });
    const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshStandardMaterial({ map: scarfTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
    scarf.position.set(0, 0.62, 0.42); scarf.rotation.x = -0.25; scarf.castShadow = true; bodyPivot.add(scarf);
    const band = mesh(rbox(0.96, 0.1, 0.7, 0.04), std('#4d82cf')); band.position.set(0, 0.9, 0.12); bodyPivot.add(band);
  }
  // 头顶螺旋桨 (第100天)
  const prop = new THREE.Group(); prop.position.set(0, 1.15, 0.08); headPivot.add(prop);
  const stem = mesh(rbox(0.14, 0.36, 0.14, 0.05), tailMat); stem.position.y = 0.18; prop.add(stem);
  const rotor = new THREE.Group(); rotor.position.y = 0.38; prop.add(rotor);
  for (let i = 0; i < 6; i++) { const b = mesh(rbox(0.16, 0.08, 1.2, 0.04), i % 2 ? tailMat : tipMat); b.position.z = 0.6; const g = new THREE.Group(); g.rotation.y = i * Math.PI / 3; g.add(b); rotor.add(g); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ color: '#ffd1e0', transparent: true, opacity: 0.35, depthWrite: false }));
  blur.rotation.x = -Math.PI / 2; rotor.add(blur);

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w', t: 0 };
  const api = {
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
      Object.assign(st, { t, milk: !!o.milk, drool: o.drool || 0, sweat: !!o.sweat, eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}


// ------------------------------------------------------------------ 主人: 方块风女生 (长发 + 发卡 + 连衣裙, 大眼睛)
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink || s.sleep || s.happy) {   // 闭眼 / 睡着 (弯线 + 睫毛) / 笑眯眯 (倒弯)
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath();
      if (s.happy) g.arc(ex, ey + 14, 26, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      if (!s.happy) { g.lineWidth = 4; for (const k of [0.3, 0.5, 0.7]) { const an = k * Math.PI; g.beginPath(); g.moveTo(ex + 26 * Math.cos(an), ey - 6 + 26 * Math.sin(an)); g.lineTo(ex + 36 * Math.cos(an), ey - 6 + 36 * Math.sin(an)); g.stroke(); } }
      continue;
    }
    const k = s.shock ? 1.15 : 1;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 6, s.shock ? 9 : 14, s.shock ? 12 : 19, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + s.look * 5, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + s.look * 5, ey + 18, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
  }
  // 眉毛: 吃惊上扬 / 懵 (一高一低)
  g.strokeStyle = '#6b4134'; g.lineWidth = 6; g.lineCap = 'round';
  [95, 205].forEach((ex, i) => {
    const y = s.shock ? 66 : s.puzzled ? (i ? 62 : 82) : 80;
    g.beginPath(); g.moveTo(ex - 22, y); g.quadraticCurveTo(ex, y - 9, ex + 22, y); g.stroke();
  });
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (s.puzzled) { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.moveTo(132, 222); g.quadraticCurveTo(150, 214, 170, 226); g.stroke(); }
  else if (s.sleep) { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 210, 12, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, s.happy ? 26 : 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

const _q = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0), _d = new THREE.Vector3();
export function makePerson() {
  const root = new THREE.Group();
  const heartT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6f9bd6'; g.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + 32 + (y % 2) * 18 + (r() - 0.5) * 10, cy = y * 64 + 32;
      g.fillStyle = (x + y) % 2 ? '#ffffff' : '#f2789a';
      g.save(); g.translate(cx, cy); g.rotate((r() - 0.5) * 0.6); g.scale(0.16, 0.16); g.translate(-64, -64);
      g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(-10, 60, 20, 6, 64, 38); g.bezierCurveTo(108, 6, 138, 60, 64, 112); g.fill(); g.restore();
    }
  });
  heartT.wrapS = heartT.wrapT = THREE.RepeatWrapping;
  const dress = std('#ffffff', { map: heartT }), dressDk = std('#4d82cf'), skin = std('#f7d3bd'), hair = std('#8a4f2c'), hairHi = std('#a0603a');
  const white = std('#ffffff'), shoe = std('#ffffff'), bow = std('#f2789a'), denim = std('#8fb0dc'), denimDk = std('#6f93c6');
  // 腿: 髋 -> 大腿 -> 膝 -> 小腿 + 鞋 (可以坐下)
  const hips = [], knees = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.17, 0.85, 0); root.add(hp);
    const th = box(0.21, 0.44, 0.23, skin, 0.06); th.position.y = -0.2; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.4; hp.add(kn);
    const sh_ = box(0.2, 0.4, 0.22, skin, 0.06); sh_.position.y = -0.18; kn.add(sh_);
    const s_ = box(0.26, 0.14, 0.34, shoe, 0.05); s_.position.set(0, -0.38, 0.05); kn.add(s_);
    const sole = box(0.27, 0.03, 0.35, bow, 0.01); sole.position.set(0, -0.45, 0.05); kn.add(sole);
    const stripe = box(0.1, 0.03, 0.12, bow, 0.01); stripe.position.set(0, -0.3, 0.16); kn.add(stripe);
    const sl_ = box(0.31, 0.24, 0.33, denim, 0.05); sl_.position.y = -0.06; hp.add(sl_);      // 短裤裤腿
    const cuff = box(0.33, 0.06, 0.35, denimDk, 0.02); cuff.position.y = -0.18; hp.add(cuff);
    hips.push(hp); knees.push(kn);
  }
  const skirt = box(0.74, 0.4, 0.46, denim, 0.06); skirt.position.y = 1.08; root.add(skirt);   // 短裤腰部
  // 上半身 (腰部可前倾/后靠)
  const upper = new THREE.Group(); upper.position.y = 1.56; root.add(upper);
  const U = y => y - 1.56;
  const torso = box(0.84, 0.92, 0.5, dress, 0.1); torso.position.y = U(1.74); upper.add(torso);       // 爱心大T
  const belt = box(0.86, 0.08, 0.52, dressDk, 0.03); belt.position.y = U(1.3); upper.add(belt);         // 下摆
  const collar = box(0.3, 0.05, 0.06, dressDk, 0.02); collar.position.set(0, U(2.17), 0.24); upper.add(collar);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = U(2.25); upper.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, U(2.12), 0); upper.add(piv);
    const sl = box(0.3, 0.34, 0.32, dress, 0.08); sl.position.y = -0.12; piv.add(sl);
    const a = box(0.16, 0.78, 0.18, skin, 0.06); a.position.y = -0.56; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.98; piv.add(hnd);
    arms.push(piv); hands.push(hnd);
  }
  const headG = new THREE.Group(); headG.position.y = U(2.3); upper.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  for (let i = 0; i < 4; i++) { const bg_ = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(bg_); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.14, 0.95, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.38, -0.04); headG.add(s_); side.push(s_); }
  const longHair = box(0.94, 1.25, 0.24, hair, 0.08); longHair.position.set(0, 0.25, -0.38); headG.add(longHair);
  const tip = new THREE.Group(); headG.add(tip);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {   // 两侧卷发: 一节一节左右错开
    const c = box(0.17, 0.2, 0.2, i % 2 ? hairHi : hair, 0.06);
    c.position.set(sx * (0.56 + (i % 2) * 0.05), 0.2 - i * 0.19, 0.02 - i * 0.02); c.rotation.z = sx * (i % 2 ? 0.25 : -0.15); tip.add(c);
  }
  for (let i = 0; i < 4; i++) { const c = box(0.22, 0.22, 0.2, i % 2 ? hairHi : hair, 0.06); c.position.set(-0.3 + i * 0.2, -0.45 - (i % 2) * 0.08, -0.4); tip.add(c); }
  const bowG = new THREE.Group(); bowG.position.set(0, 0.98, 0.02); bowG.rotation.set(-0.08, 0, 0.04); headG.add(bowG);   // 粉色棒球帽
  const dome = box(0.98, 0.24, 0.9, bow, 0.12); bowG.add(dome);
  const brim = box(0.9, 0.05, 0.36, std('#ee6a8e'), 0.03); brim.position.set(0, -0.11, 0.58); brim.rotation.x = 0.12; bowG.add(brim);
  const badge = box(0.24, 0.17, 0.04, white, 0.02); badge.position.set(0, 0.02, 0.46); bowG.add(badge);
  const dia = box(0.09, 0.09, 0.03, std('#e8587e'), 0.01); dia.position.set(0, 0.02, 0.48); dia.rotation.z = Math.PI / 4; bowG.add(dia);
  const btn = box(0.1, 0.06, 0.1, white, 0.02); btn.position.y = 0.14; bowG.add(btn);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, sleep: false, happy: false, puzzled: false };
  // 把手臂指向 target (世界坐标)
  function aim(arm, target) {
    arm.rotation.set(0, 0, 0); arm.parent.updateWorldMatrix(true, false);
    const local = arm.parent.worldToLocal(target.clone()).sub(arm.position).normalize();
    arm.quaternion.copy(_q.setFromUnitVectors(_down, local));
  }
  return {
    root, upper, hands, arms, headG,
    // o: sit, lean (+后靠), wave, reach, aimL/aimR (Vector3 世界坐标), sleep, happy, puzzled, shock, headYaw, headTilt, headPitch
    update(t, o = {}) {
      root.visible = true;
      const sit = o.sit || 0;
      hips.forEach(hp => { hp.rotation.set(-1.5 * sit, 0, 0); });
      knees.forEach(kn => { kn.rotation.set(o.floor ? 0 : 1.5 * sit, 0, 0); });
      skirt.position.set(0, 1.08 - 0.2 * sit, 0); skirt.scale.set(1, 1 - 0.5 * sit, 1);
      const br = o.sleep ? 0.03 * Math.sin(t * 1.6) : 0.008 * Math.sin(t * 2.4);
      upper.rotation.set(-(o.lean || 0) + br, 0, 0); upper.position.y = 1.56 - 0.35 * sit;
      upper.scale.set(1, 1 + br * 0.5, 1);
      root.position.y = (o.baseY || 0) + (o.floor ? -0.6 : 0) + (sit ? 0 : 0.02 * Math.sin(t * 2.4));
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      st.sleep = !!o.sleep; st.happy = !!o.happy; st.puzzled = !!o.puzzled;
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      if (o.sleep) headG.rotation.set(0.25 + 0.04 * Math.sin(t * 1.6), 0.1, 0.28 + 0.03 * Math.sin(t * 0.8));
      else headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      tip.rotation.z = 0.04 * Math.sin(t * 1.9); tip.position.y = 0.01 * Math.sin(t * 3.1);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7);
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
      if (o.rub) arms.forEach((a, i) => { a.rotation.set(-1.0 + 0.18 * Math.sin(t * 5 + i * 0.4), 0, (i ? 1 : -1) * (0.25 + 0.08 * Math.sin(t * 5))); });
      if (o.hold) arms.forEach((a, i) => { a.rotation.set(-1.3, 0, (i ? 1 : -1) * 0.15); });
      root.updateMatrixWorld(true);
      if (o.aimL) aim(arms[0], o.aimL);
      if (o.aimR) aim(arms[1], o.aimR);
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
