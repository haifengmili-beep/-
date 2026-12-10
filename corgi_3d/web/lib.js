// 共享工具 + 3D 方块柯基 (主角) + 粉色方块猫 (客串) + 主人女生 + 方块奶牛
// 原: 3D 粉色方块猫 (参考用户给的 3D 方块猫造型: 大方头、方眼睛白高光、四棱锥耳朵; 身体是小鱼花纹)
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


// ------------------------------------------------------------------ 3D 方块柯基 (主角)
// 橘黄色长身子 + 白肚皮/白围脖/白袜子 + 白色“蜜桃屁屁” + 超大四棱锥耳朵; 腿长 L 可以任意拉长
export const CORGI = { fur: '#f3a45f', furDk: '#e3874a', white: '#fff6ec', earIn: '#ffcdb8', nose: '#2a1a22' };

export function drawCorgiFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  // 白色额头条纹 (从头顶到嘴套)
  g.fillStyle = CORGI.white; g.beginPath(); g.moveTo(236, 0); g.lineTo(284, 0); g.lineTo(330, h); g.lineTo(190, h); g.closePath(); g.fill();
  // 腮红
  g.fillStyle = 'rgba(240,96,128,0.7)';
  for (const x of [48, 400]) { g.beginPath(); g.roundRect(x, 300, 72, 30, 8); g.fill(); }
  // 小眉毛 (浅色方点)
  g.fillStyle = '#ffd9b0'; for (const x of [132, 352]) { g.save(); g.translate(x + 18, s.eyes === 'dot' ? 80 : 98); if (s.eyes === 'sad') g.rotate(x < 260 ? -0.35 : 0.35); g.fillRect(-18, -10, 36, 20); g.restore(); }
  for (const ex of [150, 370]) {
    const ey = 200, lx = s.look * 12, ly = s.lookY * 8;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 46, ey + 26); g.lineTo(ex, ey - 20); g.lineTo(ex + 46, ey + 26); g.stroke(); continue;
    }
    if (s.eyes === 'dot') { g.fillStyle = '#1b1218'; g.fillRect(ex - 22 + lx, ey - 26 + ly, 44, 52); g.fillStyle = '#fff'; g.fillRect(ex - 12 + lx, ey - 18 + ly, 14, 14); continue; }
    if (s.eyes === 'sad') {   // 水汪汪: 大眼 + 闪光 + 眼泪
      g.fillStyle = '#1b1218'; g.fillRect(ex - 54, ey - 50, 108, 116);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 40 + lx, ey - 38 + ly, 40, 40); g.fillRect(ex + 6 + lx, ey + 10 + ly, 26, 26); g.fillRect(ex - 30 + lx, ey + 30 + ly, 14, 14);
      g.fillStyle = 'rgba(130,200,255,0.95)'; g.fillRect(ex + (ex < 260 ? -46 : 30), ey + 66, 18, 26 + 14 * Math.abs(s.look));
      continue;
    }
    const open = s.open, eh = 132 * open, top = ey - 66 + (1 - open) * 62;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 54, ey - 6, 108, 14); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 54, top, 108, eh);
    if (open > 0.6) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 38 + lx, top + 16 + ly, 36, 36);
      g.fillRect(ex + 12 + lx, top + 76 + ly, 20, 20); g.fillRect(ex - 14 + lx, top + 86 + ly, 12, 12);
    }
  }
}
function drawMuzzle(g, s) {   // 嘴套正面: 嘴巴 / 舌头
  const w = 256, h = 160; g.fillStyle = CORGI.white; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a3a4a'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 46); g.lineTo(128, 74); g.stroke();
  if (s.mouth === 'o') { g.fillStyle = '#7a3a4a'; g.beginPath(); g.roundRect(96, 78, 64, 56, 16); g.fill(); g.fillStyle = '#f2788f'; g.beginPath(); g.roundRect(104, 104, 48, 26, 10); g.fill(); return; }
  g.beginPath(); g.moveTo(84, 70); g.quadraticCurveTo(106, 96, 128, 74); g.quadraticCurveTo(150, 96, 172, 70); g.stroke();
  if (s.mouth === 'tongue') { g.fillStyle = '#f2788f'; g.beginPath(); g.roundRect(108, 84, 40, 70, 16); g.fill(); g.strokeStyle = '#d65a76'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 92); g.lineTo(128, 130); g.stroke(); }
}

// opt: { fur, furDk, longTail (卡迪根长尾巴), ear (耳朵大小) }
export function makeCorgi(opt = {}) {
  const root = new THREE.Group(), all = new THREE.Group(); root.add(all);
  const FUR = opt.fur || CORGI.fur, FURDK = opt.furDk || CORGI.furDk;
  const fur = std(FUR, { emissive: new THREE.Color(FUR), emissiveIntensity: 0.08 }), furDk = std(FURDK), white = std(CORGI.white);
  const earIn = std(CORGI.earIn), nose = std(CORGI.nose, { roughness: 0.3 });
  // 腿: 上段橘色 (可拉长) + 白袜子 (不拉长)
  const legGeo = rbox(0.27, 1, 0.29, 0.06), legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0, sz * 0.56); all.add(piv);
    const up = mesh(legGeo, fur); piv.add(up);
    const sock = mesh(rbox(0.3, 0.2, 0.34, 0.06), white); piv.add(sock);
    legs.push({ piv, up, sock });
  }
  const body = new THREE.Group(); all.add(body);
  const torso = mesh(rbox(0.96, 0.72, 1.75, 0.12), fur); torso.position.set(0, 0.36, 0); body.add(torso);
  const belly = mesh(rbox(0.86, 0.22, 1.5, 0.08), white); belly.position.set(0, 0.1, 0); body.add(belly);
  const bib = mesh(rbox(0.82, 0.62, 0.2, 0.1), white); bib.position.set(0, 0.36, 0.82); body.add(bib);
  const saddleMat = std(FURDK, { emissive: new THREE.Color('#ffd34d'), emissiveIntensity: 0 });
  const saddle = mesh(rbox(0.7, 0.06, 1.0, 0.03), saddleMat); saddle.position.set(0, 0.73, 0.25); body.add(saddle);
  const butt = mesh(rbox(0.92, 0.6, 0.22, 0.12), white); butt.position.set(0, 0.38, -0.86); body.add(butt);   // 蜜桃屁屁
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.95); body.add(tail);
  const tl = mesh(rbox(0.26, 0.24, 0.26, 0.1), fur); tl.position.z = -0.08; tail.add(tl); tl.visible = !opt.longTail;
  const ltail = []; { let p = tail; for (let k = 0; k < 7; k++) { const sg = new THREE.Group(); sg.position.z = k ? -0.2 : 0; p.add(sg);
    const m = mesh(rbox(0.22 - k * 0.012, 0.22 - k * 0.012, 0.24, 0.08), k >= 5 ? white : fur); m.position.z = -0.1; sg.add(m); ltail.push(sg); p = sg; } }
  ltail[0].visible = !!opt.longTail;
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.62, 0.8); body.add(headPivot);
  const head = mesh(rbox(1.12, 0.96, 0.9, 0.1), fur); head.position.set(0, 0.42, 0.1); headPivot.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.9), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.556); headPivot.add(face);
  const muzzle = mesh(rbox(0.56, 0.36, 0.3, 0.08), white); muzzle.position.set(0, 0.12, 0.66); headPivot.add(muzzle);
  const muzTex = canvasTex(256, 160, () => {});
  const muzFace = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), new THREE.MeshStandardMaterial({ map: muzTex, roughness: 0.7 }));
  muzFace.position.set(0, 0.11, 0.812); headPivot.add(muzFace);
  const nz = mesh(rbox(0.2, 0.12, 0.08, 0.04), nose); nz.position.set(0, 0.26, 0.8); headPivot.add(nz);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.33, 0.86, 0.08); headPivot.add(ep);
    ep.scale.setScalar(opt.ear || 1);
    const e = mesh(new THREE.ConeGeometry(0.34, 0.8, 4, 1), fur); e.rotation.y = Math.PI / 4; e.position.y = 0.36; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.2, 0.55, 4, 1), earIn); ei.rotation.y = Math.PI / 4; ei.position.set(0, 0.28, 0.13); ep.add(ei);
    ears.push(ep);
  }
  // 太空头盔
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(1.05, 40, 24), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, depthWrite: false }));
  helmet.position.set(0, 0.55, 0.2); headPivot.add(helmet);
  const ring = mesh(new THREE.TorusGeometry(0.72, 0.09, 10, 32), std('#e8e8f2', { metalness: 0.3, roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, -0.12, 0.15); headPivot.add(ring);

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, mouth: 'tongue' };
  const api = {
    root, all, body, headPivot, ears, legs, tail, faceTex, st, saddleMat,
    // o: L 腿长, walk (0..1, 可 >1 跑), hop, dropY, yaw/pitch/tilt, ears(飞机耳), eyes, look, mouth, wag, helmet
    update(t, o = {}) {
      root.visible = true;
      const L = o.L ?? 0.3, br = Math.sin(t * 2.6) * 0.015;
      body.position.y = L; body.scale.set(1 + br, 1 - br, 1 + br);
      const hz = o.run ? 14 : 9, wk = o.walk || 0;
      legs.forEach(({ piv, up, sock }, i) => {
        piv.position.y = L;
        const lu = Math.max(0.02, L - 0.18);
        up.scale.y = lu; up.position.y = -lu / 2;
        sock.position.y = -L + 0.1;
        const ph = (i === 0 || i === 3) ? 0 : Math.PI;
        piv.rotation.x = wk * (0.55 / Math.max(1, L / 0.6)) * Math.sin(t * hz / Math.max(1, Math.sqrt(L / 0.6)) + ph);
      });
      // 蹦跳
      const hop = o.hop || 0;
      all.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.7)) * 0.35 + (o.dropY || 0) + wk * 0.03 * Math.abs(Math.sin(t * hz));
      headPivot.rotation.set((o.pitch || 0) + 0.05 * Math.sin(t * 2.1), (o.yaw || 0) + 0.12 * Math.sin(t * 1.2), (o.tilt || 0) + 0.08 * Math.sin(t * 1.7));
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2.0)) ** 16, flat = o.ears || 0;
        ep.rotation.set(-0.12 * Math.sin(t * 1.4 + i) - 0.9 * flat - 0.3 * flick,
                        sx * (0.15 * Math.sin(t * 1.0 + i * 1.7) + 0.4 * flick),
                        -sx * (0.1 + 1.0 * flat + 0.2 * flick));
      });
      tail.rotation.y = 0.7 * Math.sin(t * (o.wag ?? 14));
      if (opt.longTail) { tail.rotation.y *= 0.5; ltail.forEach((sg, k) => { sg.rotation.x = k ? 0.12 : 0.45; sg.rotation.y = 0.12 * Math.sin(t * (o.wag ?? 14) * 0.5 - k * 0.7); }); }
      body.rotation.z = o.shake ? 0.3 * Math.sin(t * 40) * o.shake : 0;
      helmet.visible = ring.visible = !!o.helmet;
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'tongue' });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.5) < 0.12) st.open = Math.abs((t % 2.5) - 0.06) / 0.06;
      drawCorgiFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawMuzzle(muzTex.userData.g, st); muzTex.needsUpdate = true;
    },
  };
  root.traverse(m => { if (m.isMesh && m !== helmet) m.castShadow = true; });
  return api;
}

// ------------------------------------------------------------------ 方块奶牛 (牧牛段)
const cowTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#fbfbff'; g.fillRect(0, 0, w, h);
  const r = rng(21); g.fillStyle = '#3a3040';
  for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = 22 + r() * 22; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
});
export function makeCow() {
  const root = new THREE.Group(), coat = std('#ffffff', { map: cowTex }), pink = std('#f6a9bf'), ink = std('#2a1a22'), horn = std('#fff0c8'), hoof = std('#5a4050');
  const body = mesh(rbox(1.3, 1.0, 2.2, 0.14), coat); body.position.y = 1.55; root.add(body);
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.42, 1.2, sz * 0.8); root.add(piv);
    const l = mesh(rbox(0.3, 1.0, 0.3, 0.06), coat); l.position.y = -0.5; piv.add(l);
    const hf = mesh(rbox(0.32, 0.2, 0.34, 0.05), hoof); hf.position.y = -1.08; piv.add(hf);
    legs.push(piv);
  }
  const headG = new THREE.Group(); headG.position.set(0, 1.9, 1.15); root.add(headG);
  const hd = mesh(rbox(0.9, 0.8, 0.8, 0.12), coat); hd.position.set(0, 0, 0.3); headG.add(hd);
  const mz = mesh(rbox(0.82, 0.38, 0.3, 0.1), pink); mz.position.set(0, -0.2, 0.76); headG.add(mz);
  for (const sx of [-1, 1]) {
    const n = mesh(rbox(0.08, 0.1, 0.04, 0.02), ink); n.position.set(sx * 0.18, -0.15, 0.92); headG.add(n);
    const e = mesh(rbox(0.12, 0.16, 0.04, 0.03), ink); e.position.set(sx * 0.22, 0.12, 0.71); headG.add(e);
    const hn = mesh(new THREE.ConeGeometry(0.08, 0.3, 4), horn); hn.position.set(sx * 0.32, 0.5, 0.25); hn.rotation.z = -sx * 0.5; headG.add(hn);
    const ea = mesh(rbox(0.3, 0.12, 0.18, 0.04), pink); ea.position.set(sx * 0.58, 0.18, 0.2); ea.rotation.z = sx * 0.3; headG.add(ea);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.9, -1.1); root.add(tail);
  const tt = mesh(rbox(0.08, 0.9, 0.08, 0.03), coat); tt.position.y = -0.45; tail.add(tt);
  const tuft = mesh(rbox(0.18, 0.22, 0.18, 0.06), ink); tuft.position.y = -0.95; tail.add(tuft);
  tail.rotation.x = 0.25;
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root, legs,
    update(t, o = {}) {
      root.visible = true;
      const wk = o.walk || 0;
      legs.forEach((p, i) => { p.rotation.x = wk * 0.35 * Math.sin(t * 6 + ((i === 0 || i === 3) ? 0 : Math.PI)); });
      const kk = o.kick || 0;   // 后蹄往后上方踢 (抬腿 + 向后甩)
      for (const j of [2, 3]) { legs[j].position.y = 1.2 + 0.9 * kk; if (kk) legs[j].rotation.x = 1.55 * kk; }
      body.rotation.x = -0.12 * (o.kick || 0);
      headG.rotation.set(0.1 * Math.sin(t * 1.3), 0.2 * Math.sin(t * 0.9), 0);
      tail.rotation.z = 0.4 * Math.sin(t * 3);
    },
  };
}

// ------------------------------------------------------------------ 主人 D: 双马尾 + 星星卫衣 + 短裤 + 长筒袜 (方块风)
export const OWNER = { skin: '#f2c4aa', hair: '#3b1a22', hairHi: '#542632', hoodie: '#b99be2', cream: '#fbeadb', shorts: '#f1ddd2', sock: '#fbf3f0', band: '#f7c948', sole: '#8fc3ef' };
const starHoodie = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = OWNER.hoodie; g.fillRect(0, 0, w, h);
  const star = (x, y, r, c, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath();
    for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, an = k * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); g.restore(); };
  const r = rng(4);
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 30 + (gy % 2) * 40 + r() * 10, y = gy * 85 + 30 + r() * 15, c = (gx + gy) % 2 ? '#ffffff' : '#f7c948';
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) star(x + dx, y + dy, 15, c, r() * 0.6);
  }
});
starHoodie.wrapS = starHoodie.wrapT = THREE.RepeatWrapping;
function drawOwnerFace(g, s) {
  const w = 320, h = 300; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,120,130,0.5)';
  for (const x of [70, 250]) { g.beginPath(); g.ellipse(x, 205, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[105, -1], [215, 1]]) {
    const ey = 150, k = s.shock ? 1.18 : 1;
    if (s.blink || s.happy) {
      g.strokeStyle = '#3a1a22'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
      if (s.happy) g.arc(ex, ey + 12, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 24, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 27 * k, 33 * k, 0, 0, 7); g.fill();
    const lx = s.look * 5, ly = s.lookY * 5;
    g.fillStyle = '#7a3e26'; g.beginPath(); g.ellipse(ex + lx, ey + 3 + ly, 21 * k, 27 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2a1418'; g.beginPath(); g.ellipse(ex + lx, ey + 5 + ly, s.shock ? 8 : 12, s.shock ? 10 : 16, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 8 + lx, ey - 8 + ly, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 15 + ly, 4, 0, 7); g.fill();
    g.strokeStyle = '#2a1418'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 28 * k, 34 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 4;
    for (const [a, b] of [[[24, -24], [36, -34]], [[28, -14], [40, -18]]]) { g.beginPath(); g.moveTo(ex + sx * a[0], ey + a[1]); g.lineTo(ex + sx * b[0], ey + b[1]); g.stroke(); }
    if (s.sad) { g.fillStyle = 'rgba(140,200,255,0.9)'; g.beginPath(); g.ellipse(ex + 16, ey + 40, 6, 9, 0, 0, 7); g.fill(); }
  }
  g.strokeStyle = '#8a4a34'; g.lineWidth = 5; g.lineCap = 'round';
  for (const ex of [105, 215]) { const yb = s.shock ? 92 : s.sad ? 104 : 100; g.beginPath(); g.moveTo(ex - 22, yb + (s.sad ? (ex < 160 ? 6 : -6) : 0)); g.quadraticCurveTo(ex, yb - 10, ex + 22, yb + (s.sad ? (ex < 160 ? -6 : 6) : 0)); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 238, 12, 16, 0, 0, 7); g.fill(); }
  else if (s.talk) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 232, 14, 8 + 6 * Math.abs(s.talk), 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(160, 218, s.happy ? 20 : 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makeOwner() {
  const root = new THREE.Group();
  const skin = std(OWNER.skin), hair = std(OWNER.hair), hairHi = std(OWNER.hairHi), hood = std('#ffffff', { map: starHoodie });
  const cream = std(OWNER.cream), shorts = std(OWNER.shorts), sock = std(OWNER.sock), band = std(OWNER.band), sole = std(OWNER.sole), white = std('#ffffff');
  // 腿: 髋 (y=1.3) -> 膝 (-0.65) 两段, 能坐下
  const hips = [], knees = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.19, 1.3, 0); root.add(hp);
    const sh = box(0.34, 0.4, 0.4, shorts, 0.06); sh.position.y = -0.18; hp.add(sh);
    const sb = box(0.36, 0.06, 0.42, cream, 0.02); sb.position.y = -0.38; hp.add(sb);
    const th = box(0.24, 0.3, 0.26, skin, 0.05); th.position.y = -0.52; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.65; hp.add(kn);
    const sk = box(0.24, 0.12, 0.26, skin, 0.04); sk.position.y = -0.03; kn.add(sk);
    const so = box(0.27, 0.44, 0.29, sock, 0.05); so.position.y = -0.3; kn.add(so);
    const bd = box(0.29, 0.06, 0.31, band, 0.02); bd.position.y = -0.09; kn.add(bd);
    const shoe = box(0.32, 0.12, 0.42, white, 0.05); shoe.position.set(0, -0.58, 0.05); kn.add(shoe);
    const sl = box(0.33, 0.04, 0.43, sole, 0.015); sl.position.set(0, -0.645, 0.05); kn.add(sl);
    hips.push(hp); knees.push(kn);
  }
  const upper = new THREE.Group(); upper.position.y = 1.3; root.add(upper);   // 上半身可前倾
  const hem = box(0.86, 0.1, 0.5, cream, 0.04); hem.position.y = 0.05; upper.add(hem);
  const torso = box(0.82, 0.72, 0.48, hood, 0.1); torso.position.y = 0.46; upper.add(torso);
  const col = box(0.36, 0.05, 0.08, cream, 0.02); col.position.set(0, 0.8, 0.22); upper.add(col);
  const neck = box(0.2, 0.14, 0.18, skin, 0.04); neck.position.y = 0.86; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.53, 0.74, 0); upper.add(piv);
    const sl = box(0.24, 0.66, 0.26, hood, 0.07); sl.position.y = -0.3; piv.add(sl);
    const cf = box(0.26, 0.08, 0.28, cream, 0.03); cf.position.y = -0.66; piv.add(cf);
    const hd = box(0.2, 0.18, 0.22, skin, 0.06); hd.position.y = -0.78; piv.add(hd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 0.92; upper.add(headG);
  const hb = box(1.0, 0.9, 0.86, skin, 0.1); hb.position.y = 0.45; headG.add(hb);
  const faceTex = canvasTex(320, 300, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.435); headG.add(face);
  const cap = box(1.08, 0.24, 0.96, hair, 0.1); cap.position.set(0, 0.95, -0.02); headG.add(cap);
  for (let i = 0; i < 5; i++) { const b = box(0.2, 0.22 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.4 + i * 0.2, 0.8 - (i % 2) * 0.03, 0.45); headG.add(b); }
  for (const sx of [-1, 1]) { const s_ = box(0.1, 0.8, 0.5, hair, 0.04); s_.position.set(sx * 0.52, 0.5, 0.05); headG.add(s_); }
  const backH = box(1.04, 0.8, 0.12, hair, 0.05); backH.position.set(0, 0.5, -0.44); headG.add(backH);
  // 双马尾: 发圈 + 一节一节的发束
  const tails = [];
  for (const sx of [-1, 1]) {
    const base = new THREE.Group(); base.position.set(sx * 0.55, 0.82, -0.2); headG.add(base);
    const sc = mesh(new THREE.TorusGeometry(0.1, 0.05, 8, 16), band); sc.rotation.y = Math.PI / 2; base.add(sc);
    let p = base; const segs = [];
    for (let k = 0; k < 7; k++) {
      const sg = new THREE.Group(); sg.position.y = k === 0 ? 0 : -0.19; p.add(sg);
      const m = box(0.2 - k * 0.012, 0.22, 0.2 - k * 0.012, k % 2 ? hairHi : hair, 0.06); m.position.y = -0.1; sg.add(m);
      segs.push(sg); p = sg;
    }
    tails.push({ base, segs, sx });
  }
  // 小雏菊发卡
  const daisy = new THREE.Group(); daisy.position.set(0.32, 0.86, 0.47); headG.add(daisy);
  for (let k = 0; k < 5; k++) { const pt = box(0.07, 0.13, 0.03, white, 0.02); const g = new THREE.Group(); g.rotation.z = k * Math.PI * 2 / 5; pt.position.y = 0.07; g.add(pt); daisy.add(g); }
  const dc = box(0.06, 0.06, 0.05, band, 0.02); daisy.add(dc);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, happy: false, sad: false, talk: 0, look: 0, lookY: 0 };
  return {
    root, headG, upper, arms,
    // o: sit, wave, pat, reach, reachDown(0..1), hug, shock, happy, sad, talk, look, lookY, headYaw, headPitch, lean
    update(t, o = {}) {
      root.visible = true;
      const br = 0.012 * Math.sin(t * 2.4);
      upper.scale.set(1, 1 + br, 1);
      const sit = o.sit ? 1 : 0;
      hips.forEach((hp, i) => { hp.rotation.x = sit ? -Math.PI / 2 : (o.walk ? 0.5 * Math.sin(t * 8 + i * Math.PI) : 0); knees[i].rotation.x = sit ? Math.PI / 2 - 0.15 + 0.15 * Math.sin(t * 3 + i * 2) * (o.kick ? 1 : 0.3) : 0; });
      root.position.y = sit ? -0.13 : 0.015 * Math.sin(t * 2.4);
      upper.rotation.x = (o.lean || 0);
      Object.assign(st, { shock: !!o.shock, happy: !!o.happy, sad: !!o.sad, talk: o.talk ? Math.sin(t * 16) : 0, look: o.look ?? 0.5 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = (t % 3.1) < 0.12 && !o.shock && !o.happy;
      drawOwnerFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const [L_, R_] = arms;
      L_.rotation.set(0, 0, -0.12 - 0.03 * Math.sin(t * 2.4)); R_.rotation.set(0, 0, 0.12 + 0.03 * Math.sin(t * 2.4));
      if (o.walk) { L_.rotation.x = 0.5 * Math.sin(t * 8); R_.rotation.x = -0.5 * Math.sin(t * 8); }
      if (o.wave) L_.rotation.set(0, 0, -2.6 + 0.35 * Math.sin(t * 8));
      if (o.pat) R_.rotation.set(-0.3, 0, 0.9 + 0.25 * Math.abs(Math.sin(t * 7)));       // 拍拍旁边的座位
      if (o.reach) R_.rotation.set(-2.4 + 0.1 * Math.sin(t * 6), 0, 0.2);                 // 往上够
      if (o.reachDown != null) { const k = o.reachDown; for (const [a, s] of [[L_, -1], [R_, 1]]) a.rotation.set(-0.5 - 0.9 * k, 0, s * 0.18); }
      if (o.hug) { for (const [a, s] of [[L_, -1], [R_, 1]]) a.rotation.set(-1.0 + 0.05 * Math.sin(t * 3), 0, -s * 0.35); }
      headG.rotation.set((o.headPitch || 0) + 0.03 * Math.sin(t * 1.7), o.headYaw ?? 0.12 * Math.sin(t * 0.8), 0.07 * Math.sin(t * 1.1) + (o.headTilt || 0));
      daisy.rotation.z = 0.1 * Math.sin(t * 2);
      tails.forEach(({ base, segs, sx }, i) => {
        base.rotation.set(0.15, 0, sx * (0.35 + 0.08 * Math.sin(t * 2.2 + i)) + (o.blow ? sx * 0.9 : 0));
        segs.forEach((sg, k) => { if (k) sg.rotation.z = sx * (0.06 + 0.07 * Math.sin(t * 3 - k * 0.6 + i)); sg.rotation.x = 0.04 * Math.sin(t * 2.5 - k * 0.5); });
      });
    },
  };
}


// ------------------------------------------------------------------ 小精灵 (威尔士传说: 骑柯基的精灵)
export function makeFairy() {
  const root = new THREE.Group();
  const skin = std('#f7d3bd'), dress = std('#ff9fc8', { emissive: new THREE.Color('#ff9fc8'), emissiveIntensity: 0.35 }), hair = std('#ffe07a', { emissive: new THREE.Color('#ffd34d'), emissiveIntensity: 0.3 });
  const d = mesh(new THREE.ConeGeometry(0.16, 0.34, 8), dress); d.position.y = 0.17; root.add(d);
  const h = box(0.22, 0.2, 0.2, skin, 0.06); h.position.y = 0.44; root.add(h);
  const hr = box(0.26, 0.1, 0.24, hair, 0.04); hr.position.y = 0.56; root.add(hr);
  const bun = box(0.1, 0.1, 0.1, hair, 0.04); bun.position.set(0, 0.62, -0.08); root.add(bun);
  for (const sx of [-1, 1]) { const e = box(0.035, 0.05, 0.01, '#2a1a22', 0.01); e.position.set(sx * 0.05, 0.45, 0.101); root.add(e); }
  const wingTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(170,225,255,0.7)'); gr.addColorStop(1, 'rgba(255,170,230,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(64, 64, 62, 40, 0, 0, 7); g.fill(); });
  const wings = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(0, 0.32, -0.08); root.add(piv);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshBasicMaterial({ map: wingTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    w.position.x = sx * 0.2; w.rotation.z = sx * 0.4; piv.add(w); wings.push([piv, sx]);
  }
  const wand = box(0.02, 0.24, 0.02, '#ffffff', 0.01); wand.position.set(0.16, 0.32, 0.08); wand.rotation.z = -0.6; root.add(wand);
  const star = mesh(new THREE.OctahedronGeometry(0.05), std('#ffe14a', { emissive: new THREE.Color('#ffd34d'), emissiveIntensity: 1 })); star.position.set(0.26, 0.42, 0.08); root.add(star);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t) { root.visible = true; wings.forEach(([p, sx]) => { p.rotation.y = sx * (0.2 + 0.6 * Math.abs(Math.sin(t * 18))); }); star.rotation.y = t * 4; } };
}

// ------------------------------------------------------------------ 绵羊 (威尔士农场)
export function makeSheep() {
  const root = new THREE.Group(), wool = std('#fffaf2', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1 }), dark = std('#3a3040');
  const b = mesh(rbox(0.8, 0.6, 1.05, 0.25, 4), wool); b.position.y = 0.62; root.add(b);
  const top = mesh(rbox(0.6, 0.2, 0.8, 0.1, 3), wool); top.position.y = 0.95; root.add(top);
  const head = new THREE.Group(); head.position.set(0, 0.8, 0.55); root.add(head);
  const hd = box(0.32, 0.34, 0.36, dark, 0.08); hd.position.z = 0.12; head.add(hd);
  for (const sx of [-1, 1]) { const e = box(0.18, 0.08, 0.1, dark, 0.03); e.position.set(sx * 0.22, 0.08, 0.05); head.add(e); const ey = box(0.06, 0.06, 0.02, '#ffffff', 0.01); ey.position.set(sx * 0.08, 0.05, 0.305); head.add(ey); }
  for (const [x, z] of [[-0.25, 0.32], [0.25, 0.32], [-0.25, -0.32], [0.25, -0.32]]) { const l = box(0.12, 0.38, 0.12, dark, 0.03); l.position.set(x, 0.19, z); root.add(l); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t, ph = 0) { root.visible = true; head.rotation.x = 0.35 + 0.3 * Math.max(0, Math.sin(t * 1.3 + ph)); b.scale.y = 1 + 0.02 * Math.sin(t * 2.2 + ph); } };
}
