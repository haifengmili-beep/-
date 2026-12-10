// 共享工具 + 3D 方块雪纳瑞 (主角) + 粉色方块猫 (客串) + 主人 F2 (低麻花辫) + 小老鼠 + 道具
// 粉色方块猫: 大方头、方眼睛白高光、四棱锥耳朵; 身体是小鱼花纹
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

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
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
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}


// ------------------------------------------------------------------ 3D 方块雪纳瑞 (主角)
// 方方正正的身子 + 长方脸 + 银白大胡子 / 大眉毛 / 腿毛裙边 + 往前折的小耳朵 + 往上翘的尾巴
export const COATS = {
  sp:    { fur: '#a39fb4', dk: '#6f6a83', fleck: ['#938fa6', '#b6b2c6', '#9a96ad'], silver: '#f3eff6' },   // 椒盐色
  black: { fur: '#3e3848', dk: '#2b2633', fleck: ['#4b4456', '#332e3b'], silver: '#6a6277', dark: true },             // 纯黑
  bs:    { fur: '#3e3848', dk: '#2b2633', fleck: ['#4b4456', '#332e3b'], silver: '#ece8f1', dark: true },             // 黑银
  white: { fur: '#faf7f2', dk: '#ebe5de', fleck: ['#f1ece5', '#ffffff'], silver: '#ffffff' },             // 白色
};
function coatTex(c, seed) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = c.fur; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 160; i++) { g.fillStyle = c.fleck[i % c.fleck.length]; g.fillRect(r() * w, r() * h, 6 + r() * 8, 14 + r() * 16); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function drawSchFace(g, s) {
  const w = 400, h = 340; g.clearRect(0, 0, w, h);
  for (const ex of [104, 296]) {
    const ey = 112, lx = s.look * 10, ly = s.lookY * 6;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 18; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 40, ey + 22); g.lineTo(ex, ey - 16); g.lineTo(ex + 40, ey + 22); g.stroke(); continue;
    }
    if (s.eyes === 'dot') { g.fillStyle = '#1b1218'; g.fillRect(ex - 20 + lx, ey - 24 + ly, 40, 46); g.fillStyle = '#fff'; g.fillRect(ex - 10 + lx, ey - 16 + ly, 12, 12); continue; }
    if (s.eyes === 'sad') {   // 水汪汪的“狗狗眼”
      g.fillStyle = '#1b1218'; g.fillRect(ex - 48, ey - 44, 96, 104);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 36 + lx, ey - 34 + ly, 36, 36); g.fillRect(ex + 6 + lx, ey + 10 + ly, 22, 22); g.fillRect(ex - 26 + lx, ey + 28 + ly, 12, 12);
      g.fillStyle = 'rgba(130,200,255,0.95)'; g.fillRect(ex + (ex < 200 ? -40 : 24), ey + 60, 16, 24 + 12 * Math.abs(Math.sin(s.t * 3)));
      continue;
    }
    const open = s.open, eh = 116 * open, top = ey - 58 + (1 - open) * 54;
    if (s.dark) { g.fillStyle = '#8d84a0'; g.fillRect(ex - 54, top - 8, 108, eh + 16); }
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 46, ey - 6, 92, 12); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 46, top, 92, eh);
    if (open > 0.6) { g.fillStyle = '#ffffff'; g.fillRect(ex - 32 + lx, top + 14 + ly, 32, 32); g.fillRect(ex + 10 + lx, top + 66 + ly, 18, 18); g.fillRect(ex - 12 + lx, top + 76 + ly, 10, 10); }
  }
}
function drawSchMuzzle(g, s) {   // 嘴套正面: 胡须纹理 + 嘴巴 + 腮红
  const w = 256, h = 170; g.fillStyle = s.silver; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.07)'; for (let i = 0; i < 14; i++) g.fillRect(14 + i * 17, 70 + (i % 3) * 6, 5, 70);
  g.fillStyle = 'rgba(240,96,128,0.55)'; for (const x of [6, 208]) { g.beginPath(); g.roundRect(x, 40, 42, 22, 8); g.fill(); }
  g.strokeStyle = '#6a4a5a'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 50); g.lineTo(128, 76); g.stroke();
  if (s.mouth === 'o') { g.fillStyle = '#6a3a4a'; g.beginPath(); g.roundRect(94, 80, 68, 64, 18); g.fill(); g.fillStyle = '#f2788f'; g.beginPath(); g.roundRect(102, 112, 52, 28, 10); g.fill(); return; }
  g.beginPath(); g.moveTo(84, 72); g.quadraticCurveTo(106, 98, 128, 76); g.quadraticCurveTo(150, 98, 172, 72); g.stroke();
  if (s.mouth === 'tongue') { g.fillStyle = '#f2788f'; g.beginPath(); g.roundRect(110, 86, 36, 62, 14); g.fill(); }
}

// opt: { coat: 'sp' | 'black' | 'bs' | 'white' }
export function makeSchnauzer(opt = {}) {
  const C = COATS[opt.coat || 'sp'];
  const root = new THREE.Group(), all = new THREE.Group(); root.add(all);
  const fur = std('#ffffff', { map: coatTex(C, 5), emissive: new THREE.Color(C.fur), emissiveIntensity: 0.06 });
  const dk = std(C.dk), silver = std(C.silver, { emissive: new THREE.Color(C.silver), emissiveIntensity: opt.coat === 'black' ? 0 : 0.08 });
  const nose = std('#231820', { roughness: 0.3 }), pad = std('#3a2a34');
  // 腿: 上段 (可拉长) + 银白色蓬蓬腿毛 + 小脚
  const legGeo = rbox(0.24, 1, 0.26, 0.06), legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.28, 0, sz * 0.48); all.add(piv);
    const up = mesh(legGeo, fur); piv.add(up);
    const fl = mesh(rbox(0.32, 0.34, 0.34, 0.1), silver); piv.add(fl);
    const paw = mesh(rbox(0.3, 0.1, 0.36, 0.04), silver); piv.add(paw);
    legs.push({ piv, up, fl, paw });
  }
  const body = new THREE.Group(); all.add(body);
  const torso = mesh(rbox(0.86, 0.66, 1.34, 0.14), fur); torso.position.set(0, 0.36, 0); body.add(torso);
  const back_ = mesh(rbox(0.62, 0.06, 1.1, 0.03), dk); back_.position.set(0, 0.7, -0.02); body.add(back_);
  // 肚皮下的银色裙边 (一排小方块, 参差不齐)
  const skirt = mesh(rbox(0.8, 0.16, 1.16, 0.06), silver); skirt.position.set(0, 0.06, 0.02); body.add(skirt);
  for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) { const f = mesh(rbox(0.14, 0.12 + (k % 2) * 0.05, 0.18, 0.04), silver); f.position.set(sx * 0.34, -0.04 - (k % 2) * 0.03, -0.45 + k * 0.18); body.add(f); }
  const bib = mesh(rbox(0.72, 0.58, 0.2, 0.1), silver); bib.position.set(0, 0.3, 0.6); body.add(bib);
  // 尾巴: 往上翘 (天然尾巴)
  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.64); body.add(tail);
  const tsegs = []; { let p = tail; for (let k = 0; k < 4; k++) { const sg = new THREE.Group(); sg.position.y = k ? 0.16 : 0; p.add(sg);
    const m = mesh(rbox(0.16 - k * 0.015, 0.2, 0.16 - k * 0.015, 0.06), k === 3 ? dk : fur); m.position.y = 0.09; sg.add(m); tsegs.push(sg); p = sg; } }
  // 头 (长方脸)
  const neck = mesh(rbox(0.56, 0.5, 0.46, 0.12), fur); neck.position.set(0, 0.74, 0.5); body.add(neck);
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.76, 0.6); body.add(headPivot);
  const head = mesh(rbox(0.82, 0.74, 0.8, 0.12), fur); head.position.set(0, 0.5, 0.1); headPivot.add(head);
  const faceTex = canvasTex(400, 340, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.663), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.5, 0.506); headPivot.add(face);
  const muzzle = mesh(rbox(0.64, 0.42, 0.46, 0.1), silver); muzzle.position.set(0, 0.29, 0.66); headPivot.add(muzzle);
  const muzTex = canvasTex(256, 170, () => {});
  const muzFace = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.385), new THREE.MeshStandardMaterial({ map: muzTex, roughness: 0.7 }));
  muzFace.position.set(0, 0.28, 0.892); headPivot.add(muzFace);
  const nz = mesh(rbox(0.24, 0.14, 0.1, 0.04), nose); nz.position.set(0, 0.46, 0.88); headPivot.add(nz);
  // 大胡子: 挂在嘴套下面, 底部参差不齐; 叫的时候下巴张开
  const beard = new THREE.Group(); beard.position.set(0, 0.12, 0.66); headPivot.add(beard);
  const bm = mesh(rbox(0.62, 0.34, 0.42, 0.1), silver); bm.position.set(0, -0.12, 0.02); beard.add(bm);
  for (let k = 0; k < 5; k++) { const b = mesh(rbox(0.12, 0.16 + (k % 2) * 0.06, 0.3, 0.04), silver); b.position.set(-0.24 + k * 0.12, -0.32 - (k % 2) * 0.03 - (k === 2 ? 0.05 : 0), 0.06); beard.add(b); }
  const food = new THREE.Group(); beard.add(food);   // 粘在胡子上的饭粒
  { const r = rng(17), cols = ['#c98a4a', '#e8b46a', '#f28fa0', '#a8d870']; for (let k = 0; k < 9; k++) { const f = mesh(rbox(0.06, 0.06, 0.05, 0.02), std(cols[k % 4])); f.position.set((r() - 0.5) * 0.5, -0.1 - r() * 0.3, 0.24); food.add(f); } }
  // 大眉毛: 银白色, 往前探
  const brows = [];
  for (const sx of [-1, 1]) { const b = mesh(rbox(0.32, 0.12, 0.26, 0.05), silver); b.position.set(sx * 0.19, 0.76, 0.52); headPivot.add(b); brows.push([b, sx]); }
  // 耳朵: 小三角耳朵往前折
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.3, 0.86, 0.22); headPivot.add(ep);
    const flap = mesh(rbox(0.26, 0.06, 0.3, 0.03), dk); flap.position.set(0, 0.03, 0.12); ep.add(flap);
    const tip = mesh(rbox(0.14, 0.06, 0.12, 0.03), dk); tip.position.set(0, 0.03, 0.3); ep.add(tip);
    ears.push(ep);
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, mouth: 'w', silver: C.silver, t: 0, dark: !!C.dark };
  const api = {
    root, all, body, headPivot, beard, ears, legs, tail, st,
    // o: L 腿长, walk, run, hop, dropY, yaw/pitch/tilt, ears(1 竖起警觉 / -1 耷拉), eyes, look, lookY, mouth, wag,
    //    brows (-1 皱 .. 1 挑), puff (胡子炸开), bark (张嘴), food (胡子沾饭), shake, sit
    update(t, o = {}) {
      root.visible = true;
      const L = o.L ?? 0.55, br = Math.sin(t * 2.6) * 0.015;
      body.position.y = L; body.scale.set(1 + br, 1 - br, 1 + br);
      const hz = o.run ? 14 : 9, wk = o.walk || 0, sit = o.sit || 0;
      legs.forEach(({ piv, up, fl, paw }, i) => {
        const back = i >= 2, Ls = back ? L * (1 - 0.55 * sit) : L;
        piv.position.y = Ls;
        const lu = Math.max(0.02, Ls - 0.2);
        up.scale.y = lu; up.position.y = -lu / 2;
        fl.position.y = -Ls + 0.2; paw.position.y = -Ls + 0.05;
        const ph = (i === 0 || i === 3) ? 0 : Math.PI;
        piv.rotation.x = wk * 0.55 * Math.sin(t * hz + ph);
      });
      body.rotation.x = -0.35 * sit; body.position.y = L - 0.12 * sit;
      const hop = o.hop || 0;
      all.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.7)) * 0.35 + (o.dropY || 0) + wk * 0.03 * Math.abs(Math.sin(t * hz));
      headPivot.rotation.set((o.pitch || 0) + 0.35 * sit + 0.05 * Math.sin(t * 2.1), (o.yaw || 0) + 0.12 * Math.sin(t * 1.2), (o.tilt || 0) + 0.08 * Math.sin(t * 1.7));
      const perk = o.ears || 0;
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2.0)) ** 16;
        ep.rotation.set(0.55 - 0.45 * perk + 0.08 * Math.sin(t * 1.4 + i) - 0.35 * flick, sx * 0.1 * Math.sin(t + i), -sx * (0.25 - 0.15 * perk));
      });
      brows.forEach(([b, sx]) => { const k = o.brows || 0; b.position.y = 0.76 + 0.06 * k + 0.012 * Math.sin(t * 3); b.rotation.z = sx * (-0.18 * k) + sx * 0.05; });
      const bark = o.bark ? Math.abs(Math.sin(t * 14)) : 0;
      beard.rotation.x = 0.28 * bark; beard.scale.setScalar(1 + (o.puff || 0) * 0.35);
      beard.rotation.z = 0.05 * Math.sin(t * 2.3);
      food.visible = !!o.food;
      tail.rotation.x = -0.35 + 0.08 * Math.sin(t * 2); tail.rotation.z = 0.5 * Math.sin(t * (o.wag ?? 12));
      tsegs.forEach((sg, k) => { if (k) sg.rotation.x = -0.18; });
      body.rotation.z = o.shake ? 0.3 * Math.sin(t * 40) * o.shake : 0;
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.bark ? (bark > 0.3 ? 'o' : 'w') : (o.mouth ?? 'w'), t });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawSchFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawSchMuzzle(muzTex.userData.g, st); muzTex.needsUpdate = true;
    },
  };
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return api;
}

// ------------------------------------------------------------------ 小老鼠 (谷仓)
export function makeRat() {
  const root = new THREE.Group(), grey = std('#b3a9bd'), pink = std('#f6a9bf'), ink = std('#2a1a22');
  const body = new THREE.Group(); root.add(body);
  const b = mesh(rbox(0.32, 0.26, 0.46, 0.1), grey); b.position.y = 0.2; body.add(b);
  const hd = mesh(rbox(0.24, 0.22, 0.26, 0.08), grey); hd.position.set(0, 0.24, 0.3); body.add(hd);
  const nz = mesh(rbox(0.07, 0.06, 0.05, 0.02), pink); nz.position.set(0, 0.24, 0.45); body.add(nz);
  for (const sx of [-1, 1]) {
    const e = mesh(rbox(0.14, 0.14, 0.03, 0.03), pink); e.position.set(sx * 0.12, 0.4, 0.24); body.add(e);
    const ey = mesh(rbox(0.04, 0.05, 0.02, 0.01), ink); ey.position.set(sx * 0.07, 0.29, 0.43); body.add(ey);
  }
  const feet = []; for (const [x, z] of [[-0.1, 0.14], [0.1, 0.14], [-0.1, -0.14], [0.1, -0.14]]) { const f = mesh(rbox(0.07, 0.08, 0.1, 0.02), pink); f.position.set(x, 0.04, z); body.add(f); feet.push(f); }
  const tail = []; { let p = new THREE.Group(); p.position.set(0, 0.16, -0.23); body.add(p); for (let k = 0; k < 6; k++) { const sg = new THREE.Group(); sg.position.z = k ? -0.1 : 0; p.add(sg); const m = mesh(rbox(0.04, 0.04, 0.11, 0.015), pink); m.position.z = -0.05; sg.add(m); tail.push(sg); p = sg; } }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, body, update(t, o = {}) {
    root.visible = true; const r = o.run ? 1 : 0;
    feet.forEach((f, i) => { f.position.y = 0.04 + r * 0.05 * Math.max(0, Math.sin(t * 30 + i * 1.6)); });
    body.position.y = r * 0.03 * Math.abs(Math.sin(t * 30));
    tail.forEach((sg, k) => { sg.rotation.y = 0.35 * Math.sin(t * (r ? 18 : 5) - k * 0.8); sg.rotation.x = k ? -0.08 : 0.2; });
  } };
}

// ------------------------------------------------------------------ 主人 F2: 低麻花辫 + 波点开衫 + 格纹裙 (方块风)
export const OWNER2 = { skin: '#f3c3a8', hair: '#6c3820', hairHi: '#83472a', card: '#efc6d6', dot: '#b07a9c', placket: '#f5e4ea', btn: '#a8628c',
  skirt: '#c98aa8', sock: '#f8e9ef', band: '#8e4a74', shoe: '#7a3152', tie: '#a85d8a' };
const cardTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = OWNER2.card; g.fillRect(0, 0, w, h);
  const r = rng(6);
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
    const x = gx * 64 + 20 + (gy % 2) * 30 + r() * 8, y = gy * 64 + 24 + r() * 8;
    g.fillStyle = (gx + gy) % 2 ? '#ffffff' : OWNER2.dot; g.beginPath(); g.ellipse(x, y, 9, 11, 0, 0, 7); g.fill();
  }
});
cardTex.wrapS = cardTex.wrapT = THREE.RepeatWrapping;
const plaidTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = OWNER2.skirt; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) { g.fillStyle = '#e2aec6'; g.fillRect(0, y + 4, w, 14); g.fillStyle = '#ab6e8e'; g.fillRect(0, y + 20, w, 4); }
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (const y of [60, 190]) g.fillRect(0, y, w, 5);
  for (const x of [40, 170]) g.fillRect(x, 0, 6, h);
});
function taper(wTop, wBot, h, dTop, dBot) {   // 上窄下宽的方台 (伞裙)
  const geo = new THREE.BoxGeometry(1, h, 1, 1, 1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setX(i, p.getX(i) * (top ? wTop : wBot)); p.setZ(i, p.getZ(i) * (top ? dTop : dBot)); }
  geo.computeVertexNormals(); return geo;
}
function drawOwner2Face(g, s) {
  const w = 320, h = 300; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(236,110,130,0.55)';
  for (const x of [70, 250]) { g.beginPath(); g.ellipse(x, 200, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[105, -1], [215, 1]]) {
    const ey = 148, k = s.shock ? 1.18 : 1;
    if (s.blink || s.happy) {
      g.strokeStyle = '#3a1a22'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
      if (s.happy) g.arc(ex, ey + 12, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 24, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 27 * k, 33 * k, 0, 0, 7); g.fill();
    const lx = s.look * 5, ly = s.lookY * 5;
    g.fillStyle = '#7a3e22'; g.beginPath(); g.ellipse(ex + lx, ey + 3 + ly, 21 * k, 27 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2a1418'; g.beginPath(); g.ellipse(ex + lx, ey + 5 + ly, s.shock ? 8 : 12, s.shock ? 10 : 16, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 8 + lx, ey - 8 + ly, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 15 + ly, 4, 0, 7); g.fill();
    g.strokeStyle = '#2a1418'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 28 * k, 34 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 4;
    for (const [a, b] of [[[24, -24], [36, -34]], [[28, -14], [40, -18]]]) { g.beginPath(); g.moveTo(ex + sx * a[0], ey + a[1]); g.lineTo(ex + sx * b[0], ey + b[1]); g.stroke(); }
    if (s.sad) { g.fillStyle = 'rgba(140,200,255,0.9)'; g.beginPath(); g.ellipse(ex + 16, ey + 40, 6, 9, 0, 0, 7); g.fill(); }
  }
  g.strokeStyle = '#7a4028'; g.lineWidth = 5; g.lineCap = 'round';
  for (const ex of [105, 215]) { const yb = s.shock ? 90 : s.sad ? 102 : 98; g.beginPath(); g.moveTo(ex - 22, yb + (s.sad ? (ex < 160 ? 6 : -6) : 0)); g.quadraticCurveTo(ex, yb - 10, ex + 22, yb + (s.sad ? (ex < 160 ? -6 : 6) : 0)); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 236, 12, 16, 0, 0, 7); g.fill(); }
  else if (s.talk) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 230, 14, 8 + 6 * Math.abs(s.talk), 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(160, 216, s.happy ? 20 : 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makeOwner2() {
  const root = new THREE.Group();
  const skin = std(OWNER2.skin), hair = std(OWNER2.hair), hairHi = std(OWNER2.hairHi), card = std('#ffffff', { map: cardTex });
  const placket = std(OWNER2.placket), btn = std(OWNER2.btn), skirtM = std('#ffffff', { map: plaidTex }), sock = std(OWNER2.sock), band = std(OWNER2.band), shoe = std(OWNER2.shoe), white = std('#ffffff'), tie = std(OWNER2.tie);
  // 腿: 髋 (y=1.3) -> 膝 (-0.65); 每条腿上带半边格纹裙, 坐下时裙子盖在腿上
  const hips = [], knees = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.19, 1.3, 0); root.add(hp);
    const sk = mesh(taper(0.44, 0.6, 0.5, 0.5, 0.66), skirtM); sk.position.set(sx * 0.04, -0.2, 0); hp.add(sk);
    const th = box(0.22, 0.5, 0.24, skin, 0.05); th.position.y = -0.4; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.65; hp.add(kn);
    const so = box(0.26, 0.46, 0.28, sock, 0.05); so.position.y = -0.3; kn.add(so);
    const bd = box(0.28, 0.07, 0.3, band, 0.02); bd.position.y = -0.07; kn.add(bd);
    const sh = box(0.32, 0.14, 0.42, shoe, 0.05); sh.position.set(0, -0.58, 0.05); kn.add(sh);
    hips.push(hp); knees.push(kn);
  }
  const upper = new THREE.Group(); upper.position.y = 1.3; root.add(upper);
  const waist = box(0.84, 0.1, 0.5, std(OWNER2.skirt), 0.04); waist.position.y = 0.04; upper.add(waist);
  const torso = box(0.84, 0.74, 0.5, card, 0.1); torso.position.y = 0.46; upper.add(torso);
  const pk = box(0.22, 0.7, 0.04, placket, 0.02); pk.position.set(0, 0.45, 0.25); upper.add(pk);
  for (let k = 0; k < 4; k++) { const b = box(0.05, 0.05, 0.03, btn, 0.015); b.position.set(0.13, 0.72 - k * 0.17, 0.27); upper.add(b); }
  const col = box(0.5, 0.06, 0.12, white, 0.02); col.position.set(0, 0.82, 0.2); upper.add(col);
  const neck = box(0.2, 0.14, 0.18, skin, 0.04); neck.position.y = 0.88; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.54, 0.76, 0); upper.add(piv);
    const sl = box(0.26, 0.66, 0.28, card, 0.08); sl.position.y = -0.3; piv.add(sl);
    const cf = box(0.28, 0.1, 0.3, white, 0.03); cf.position.y = -0.66; piv.add(cf);
    const hd = box(0.2, 0.18, 0.22, skin, 0.06); hd.position.y = -0.8; piv.add(hd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 0.94; upper.add(headG);
  const hb = box(1.0, 0.9, 0.86, skin, 0.1); hb.position.y = 0.45; headG.add(hb);
  const faceTex = canvasTex(320, 300, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.435); headG.add(face);
  const cap = box(1.08, 0.24, 0.96, hair, 0.1); cap.position.set(0, 0.95, -0.02); headG.add(cap);
  for (let i = 0; i < 4; i++) { const b = box(0.22, 0.24 + (i % 2) * 0.04, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.36 + i * 0.24, 0.79 - (i % 2) * 0.02, 0.45); headG.add(b); }
  // 两侧鬓发 (到下巴, 末端往里卷)
  for (const sx of [-1, 1]) {
    const s_ = box(0.12, 0.66, 0.5, hair, 0.04); s_.position.set(sx * 0.53, 0.56, 0.1); headG.add(s_);
    const c_ = box(0.16, 0.14, 0.2, hairHi, 0.05); c_.position.set(sx * 0.5, 0.2, 0.28); headG.add(c_);
  }
  const backH = box(1.04, 0.86, 0.12, hair, 0.05); backH.position.set(0, 0.48, -0.44); headG.add(backH);
  // 低麻花辫: 一节一节交错的发束 + 紫色发圈 + 发尾
  const braids = [];
  for (const sx of [-1, 1]) {
    const base = new THREE.Group(); base.position.set(sx * 0.5, 0.2, -0.22); headG.add(base);
    let p = base; const segs = [];
    for (let k = 0; k < 8; k++) {
      const sg = new THREE.Group(); sg.position.y = k === 0 ? 0 : -0.15; p.add(sg);
      const isTie = k === 6, isEnd = k === 7;
      const m = box(isTie ? 0.17 : 0.19, isTie ? 0.07 : 0.17, isTie ? 0.17 : 0.19, isTie ? tie : (k % 2 ? hairHi : hair), 0.06);
      m.position.set(isTie || isEnd ? 0 : (k % 2 ? 0.035 : -0.035) * sx, -0.08, 0); sg.add(m);
      segs.push(sg); p = sg;
    }
    braids.push({ base, segs, sx });
  }
  // 小雏菊发卡 (右边)
  const daisy = new THREE.Group(); daisy.position.set(0.3, 0.86, 0.48); headG.add(daisy);
  for (let k = 0; k < 6; k++) { const pt = box(0.07, 0.14, 0.03, white, 0.02); const g = new THREE.Group(); g.rotation.z = k * Math.PI / 3; pt.position.y = 0.075; g.add(pt); daisy.add(g); }
  const dc = box(0.06, 0.06, 0.05, '#f2b632', 0.02); daisy.add(dc);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, happy: false, sad: false, talk: 0, look: 0, lookY: 0 };
  return {
    root, headG, upper, arms,
    // o: sit, walk, wave, pat, reach, reachDown(0..1), hug, give (递东西), wipe (擦胡子), cover (捂耳朵), shock, happy, sad, talk,
    //    look, lookY, headYaw, headPitch, headTilt, no (摇头), lean, kneel
    update(t, o = {}) {
      root.visible = true;
      const br = 0.012 * Math.sin(t * 2.4);
      upper.scale.set(1, 1 + br, 1);
      const sit = o.sit ? 1 : 0, kneel = o.kneel ? 1 : 0;
      hips.forEach((hp, i) => {
        hp.rotation.x = sit ? -Math.PI / 2 : kneel ? -1.1 : (o.walk ? 0.5 * Math.sin(t * 8 + i * Math.PI) : 0);
        knees[i].rotation.x = sit ? Math.PI / 2 - 0.15 + 0.05 * Math.sin(t * 3 + i * 2) : kneel ? 2.2 : 0;
      });
      root.position.y = sit ? -0.13 : kneel ? -0.62 : 0.015 * Math.sin(t * 2.4);
      upper.rotation.x = (o.lean || 0);
      Object.assign(st, { shock: !!o.shock, happy: !!o.happy, sad: !!o.sad, talk: o.talk ? Math.sin(t * 16) : 0, look: o.look ?? 0.5 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = (t % 3.1) < 0.12 && !o.shock && !o.happy;
      drawOwner2Face(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const [L_, R_] = arms;
      L_.rotation.set(0, 0, -0.12 - 0.03 * Math.sin(t * 2.4)); R_.rotation.set(0, 0, 0.12 + 0.03 * Math.sin(t * 2.4));
      if (o.walk) { L_.rotation.x = 0.5 * Math.sin(t * 8); R_.rotation.x = -0.5 * Math.sin(t * 8); }
      if (o.wave) L_.rotation.set(0, 0, -2.6 + 0.35 * Math.sin(t * 8));
      if (o.pat) R_.rotation.set(-0.3, 0, 0.9 + 0.25 * Math.abs(Math.sin(t * 7)));
      if (o.reach) R_.rotation.set(-2.4 + 0.1 * Math.sin(t * 6), 0, 0.2);
      if (o.reachDown != null) { const k = o.reachDown; for (const [a, s] of [[L_, -1], [R_, 1]]) a.rotation.set(-0.5 - 0.9 * k, 0, s * 0.18); }
      if (o.give != null) R_.rotation.set(-0.6 - 0.8 * o.give, 0, 0.1);
      if (o.wipe) { R_.rotation.set(-1.25 + 0.12 * Math.sin(t * 14), 0, -0.25 + 0.25 * Math.sin(t * 14)); L_.rotation.set(-1.15, 0, 0.3); }
      if (o.cover) { L_.rotation.set(0, 0, -2.75); R_.rotation.set(0, 0, 2.75); }
      if (o.hug) { for (const [a, s] of [[L_, -1], [R_, 1]]) a.rotation.set(-1.0 + 0.05 * Math.sin(t * 3), 0, -s * 0.35); }
      const no = o.no ? 0.35 * Math.sin(t * 12) : 0;
      headG.rotation.set((o.headPitch || 0) + 0.03 * Math.sin(t * 1.7), (o.headYaw ?? 0.12 * Math.sin(t * 0.8)) + no, 0.07 * Math.sin(t * 1.1) + (o.headTilt || 0));
      daisy.rotation.z = 0.1 * Math.sin(t * 2);
      braids.forEach(({ base, segs, sx }, i) => {
        base.rotation.set(0.12 + 0.04 * Math.sin(t * 2 + i), 0, sx * (0.06 + 0.04 * Math.sin(t * 2.2 + i)));
        segs.forEach((sg, k) => { if (k) { sg.rotation.z = sx * 0.03 * Math.sin(t * 3 - k * 0.6 + i); sg.rotation.x = 0.03 * Math.sin(t * 2.5 - k * 0.5); } });
      });
    },
  };
}

// ------------------------------------------------------------------ 道具: 马车 (拉货去赶集)
export function makeCart() {
  const root = new THREE.Group(), wood = std('#c58a5a'), dark = std('#8a5a3a');
  const bed = box(1.9, 0.18, 3.0, wood, 0.05); bed.position.y = 0.9; root.add(bed);
  for (const sx of [-1, 1]) { const s = box(0.1, 0.45, 3.0, wood, 0.03); s.position.set(sx * 0.92, 1.2, 0); root.add(s); }
  for (const sz of [-1, 1]) { const s = box(1.9, 0.45, 0.1, wood, 0.03); s.position.set(0, 1.2, sz * 1.45); root.add(s); }
  for (const sx of [-1, 1]) { const p = box(0.08, 0.08, 1.8, dark, 0.02); p.position.set(sx * 0.5, 0.85, 2.3); root.add(p); }
  const wheels = [];
  for (const [sx, sz] of [[-1, 0.9], [1, 0.9], [-1, -0.9], [1, -0.9]]) {
    const w = new THREE.Group(); w.position.set(sx * 1.05, 0.55, sz); root.add(w);
    const rim = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 20), dark); rim.rotation.y = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 4; k++) { const sp = box(0.05, 0.95, 0.05, wood, 0.01); sp.rotation.x = k * Math.PI / 4; w.add(sp); }
    wheels.push(w);
  }
  // 货: 卷心菜 + 箱子 + 萝卜
  const r = rng(3);
  for (let k = 0; k < 3; k++) { const c = mesh(new THREE.SphereGeometry(0.24, 14, 10), std(['#8fd46a', '#a6e07c'][k % 2])); c.position.set(-0.6, 1.22, -0.5 + k * 0.5); root.add(c); }
  for (let k = 0; k < 2; k++) { const b = box(0.7, 0.5, 0.55, '#e8b46a', 0.05); b.position.set(-0.4 + k * 0.8, 1.25, -1.1); root.add(b); }
  for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(0.07, 0.36, 6), std('#ff8a3c')); c.rotation.x = Math.PI / 2 + (r() - 0.5) * 0.4; c.position.set(0.55 + (k % 2) * 0.14, 1.1 + Math.floor(k / 2) * 0.08, 0.4 + k * 0.1); root.add(c); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, wheels };
}
