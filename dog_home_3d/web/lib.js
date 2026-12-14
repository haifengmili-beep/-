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

export function makePerson(opt = {}) {
  const root = new THREE.Group();
  const dress = std(opt.dress || '#3fb0a0'), dressDk = std(opt.dressDk || '#2f9384'), skin = std('#f7d3bd');
  const hair = std(opt.hair || '#6b4134'), hairHi = std(opt.hairHi || '#85533f');
  const white = std('#ffffff'), shoe = std(opt.shoe || '#f27aa0'), bow = std(opt.bow || '#ff7aa6');
  // 腿 + 鞋 (胯部可转, 会走路)
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 0.86, 0); root.add(piv);
    const l = box(0.2, 0.78, 0.22, skin, 0.06); l.position.y = -0.4; piv.add(l);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.79, 0.05); piv.add(sh);
    legs.push(piv);
  }
  // 连衣裙: 伞形裙摆 + 上身 + 白领子 + 腰带
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.72, 0.8, 8, 1), dress); skirt.rotation.y = Math.PI / 8; skirt.position.y = 1.15; root.add(skirt);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; belt.position.y = 1.56; root.add(belt);
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 1.9; root.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 2.18, 0.23); c.rotation.z = -sx * 0.35; root.add(c); }
  if (opt.badge) {   // 兽医: 胸口红十字
    const a = box(0.16, 0.05, 0.03, '#e8475f', 0.01), b = box(0.05, 0.16, 0.03, '#e8475f', 0.01);
    a.position.set(-0.2, 1.95, 0.24); b.position.set(-0.2, 1.95, 0.24); root.add(a, b);
  }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  // 手臂: 泡泡袖 + 手臂 + 手 (hands[i] 可挂道具)
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.12, 0); root.add(piv);
    const sl = box(0.28, 0.28, 0.3, dress, 0.1); sl.position.y = -0.08; piv.add(sl);
    const a = box(0.16, 0.62, 0.18, skin, 0.06); a.position.y = -0.48; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    const hg = new THREE.Group(); hg.position.y = -0.92; piv.add(hg); hands.push(hg);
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
  for (const sx of [-1, 1]) { const s_ = box(0.14, opt.short ? 0.6 : 0.95, 0.56, hair, 0.06); s_.position.set(sx * 0.48, opt.short ? 0.55 : 0.38, -0.04); headG.add(s_); side.push(s_); }
  const longHair = box(0.94, opt.short ? 0.75 : 1.35, 0.24, hair, 0.08); longHair.position.set(0, opt.short ? 0.5 : 0.22, -0.38); headG.add(longHair);
  if (!opt.short) { const tip = box(0.8, 0.2, 0.22, hairHi, 0.08); tip.position.set(0, -0.48, -0.38); headG.add(tip); }
  const bowG = new THREE.Group(); bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; headG.add(bowG);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; bowG.add(w_); }
  const knot = box(0.08, 0.08, 0.08, bow, 0.02); bowG.add(knot);
  if (opt.glasses) {   // 兽医眼镜
    for (const sx of [-1, 1]) { const gl = mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 4), std('#4a3a5a')); gl.rotation.z = Math.PI / 4; gl.position.set(sx * 0.17, 0.48, 0.4); headG.add(gl); }
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, hands, arms, headG,
    // o: walk, wave, reach, hold (右手往前递), lift (右手举到胸前), shock, headYaw, nod, look
    update(t, o = {}) {
      root.visible = true;
      const wk = o.walk || 0;
      root.position.y += 0.02 * Math.sin(t * 2.4) + wk * 0.05 * Math.abs(Math.sin(t * 7));
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      legs.forEach((l, i) => { l.rotation.x = wk * 0.55 * Math.sin(t * 7 + i * Math.PI); });
      arms[0].rotation.set(wk * 0.4 * Math.sin(t * 7 + Math.PI), 0, o.wave ? -2.5 + 0.35 * Math.sin(t * (o.waveHz || 8)) : -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(wk * 0.4 * Math.sin(t * 7), 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      if (o.hold) arms[1].rotation.set(-1.35 + 0.04 * Math.sin(t * 3), 0, 0.15);
      if (o.lift) arms[1].rotation.set(-0.9 - 0.25 * o.lift, 0, -0.25);
      headG.rotation.set(o.nod ? 0.12 + 0.12 * Math.sin(t * 6) : (o.pitch || 0), o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + wk * 0.12;
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
    },
  };
}

// ------------------------------------------------------------------ 3D 方块狗 (奶杏色, 垂耳, 方眼白高光, 身上是小骨头+小爪印花纹)
export const DOG = { body: '#ecc08e', head: '#efc792', ear: '#d89a5e', earIn: '#e3a777', muzzle: '#fff3e0', paw: '#fff3e0', tail: '#e4b47e', collar: '#f6c94e' };

function drawDogEyes(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,110,135,0.6)';
  for (const x of [40, 408]) { g.beginPath(); g.roundRect(x, 300, 72, 30, 8); g.fill(); }
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 175, lx = s.look * 14, ly = s.lookY * 10;
    g.strokeStyle = '#1b1218'; g.lineCap = 'round';
    if (s.eyes === 'happy') {
      g.lineWidth = 22; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 50, ey + 28); g.lineTo(ex, ey - 20); g.lineTo(ex + 50, ey + 28); g.stroke();
      continue;
    }
    if (s.eyes === 'closed') {
      g.lineWidth = 18; g.beginPath(); g.moveTo(ex - 50, ey + 8); g.quadraticCurveTo(ex, ey + 44, ex + 50, ey + 8); g.stroke();
      continue;
    }
    const open = s.open, big = s.eyes === 'wide' ? 1.12 : 1;
    const eh = 140 * open * big, top = ey - 70 * big + (1 - open) * 66;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 58, ey - 6, 116, 14); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 58 * big, top, 116 * big, eh);
    if (open > 0.6) {
      g.fillStyle = '#d9d9de'; g.fillRect(ex - 42 + lx, top + 16 + ly, 44, 44);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 42 + lx, top + 16 + ly, 38, 38);
      g.fillRect(ex + 14 + lx, top + 80 + ly, 22, 22);
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex + 28 + lx, top + 12, 10, 10); g.globalAlpha = 1; }
    }
    if (s.eyes === 'worried') {   // 八字眉
      g.lineWidth = 16; g.beginPath(); g.moveTo(ex - sx * 50, ey - 92); g.lineTo(ex + sx * 30, ey - 112); g.stroke();
    }
  }
}
function drawDogMouth(g, s) {
  const w = 256, h = 170; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#6a3a3a'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 78); g.stroke();
  const m = s.mouth;
  if (m === 'w') {
    g.beginPath(); g.moveTo(80, 70); g.quadraticCurveTo(104, 100, 128, 78); g.quadraticCurveTo(152, 100, 176, 70); g.stroke();
  } else if (m === 'pant' || m === 'open' || m === 'bark') {
    const oh = m === 'bark' ? 70 : m === 'open' ? 54 : 44;
    g.fillStyle = '#7a2a3a'; g.beginPath(); g.roundRect(84, 74, 88, oh, 20); g.fill();
    g.strokeStyle = '#6a3a3a'; g.beginPath(); g.roundRect(84, 74, 88, oh, 20); g.stroke();
    if (m !== 'bark') {   // 舌头
      const tl = m === 'pant' ? 30 + 6 * Math.sin(s.t * 14) : 8;
      g.fillStyle = '#ff7f9a'; g.beginPath(); g.roundRect(100, 74 + oh - 26, 56, 26 + tl, 18); g.fill();
      g.strokeStyle = '#e0587a'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 74 + oh - 18); g.lineTo(128, 74 + oh + tl - 8); g.stroke();
    } else { g.fillStyle = '#ff7f9a'; g.beginPath(); g.roundRect(100, 74 + oh - 22, 56, 18, 9); g.fill(); }
  } else if (m === 'o') {
    g.fillStyle = '#7a2a3a'; g.beginPath(); g.ellipse(128, 112, 34, 46, 0, 0, 7); g.fill();
    g.fillStyle = '#ff7f9a'; g.beginPath(); g.ellipse(128, 138, 22, 14, 0, 0, 7); g.fill();
  } else if (m === 'flat') {
    g.beginPath(); g.moveTo(92, 86); g.quadraticCurveTo(128, 76, 164, 86); g.stroke();
  }
}
const dogCoat = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.body; g.fillRect(0, 0, w, h);
  const r = rng(17);
  const bone = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.fillRect(-14, -4, 28, 8);
    for (const bx of [-14, 14]) for (const by of [-5, 5]) { g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); }
    g.restore();
  };
  const paw = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 4, 9, 7, 0, 0, 7); g.fill();
    for (const [px, py] of [[-9, -6], [-3, -11], [3, -11], [9, -6]]) { g.beginPath(); g.arc(px, py, 3.4, 0, 7); g.fill(); }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 44 + (gy % 2) * 40 + r() * 20, y = gy * 128 + 44 + r() * 30, a = (r() - 0.5) * 1.2;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      bone(x + dx, y + dy, a, ['#b394e6', '#f6c94e', '#fffaf0', '#b394e6'][gx + gy * 2]);
    }
  }
});
dogCoat.wrapS = dogCoat.wrapT = THREE.RepeatWrapping;

export function makeDog() {
  const root = new THREE.Group();
  const coat = std('#ffffff', { map: dogCoat }), headMat = std(DOG.head, { emissive: new THREE.Color(DOG.head), emissiveIntensity: 0.12 });
  const earMat = std(DOG.ear), muzMat = std(DOG.muzzle), pawMat = std(DOG.paw), tailMat = std(DOG.tail), ink = std('#2a1c22', { roughness: 0.35 });
  const LEG = 0.44;
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.96, 0.74, 1.5, 0.1), coat); body.position.set(0, LEG + 0.34, -0.1); bodyPivot.add(body);
  const collar = mesh(rbox(0.86, 0.14, 0.2, 0.05), std(DOG.collar)); collar.position.set(0, LEG + 0.62, 0.55); bodyPivot.add(collar);
  
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.29, LEG + 0.08, sz * 0.5 - 0.1); bodyPivot.add(piv);
    const l = mesh(rbox(0.26, LEG + 0.02, 0.28, 0.06), coat); l.position.y = -LEG / 2; piv.add(l);
    const p = mesh(rbox(0.3, 0.14, 0.34, 0.05), pawMat); p.position.set(0, -LEG + 0.02, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节的方块链
  const tailRoot = new THREE.Group(); tailRoot.position.set(0, LEG + 0.62, -0.82); bodyPivot.add(tailRoot);
  const tsegs = []; { let p = tailRoot; for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.17 : 0; const m = mesh(rbox(0.16 - i * 0.012, 0.21, 0.16 - i * 0.012, 0.05), i === 4 ? muzMat : tailMat); m.position.y = 0.085; s.add(m); p.add(s); p = s; tsegs.push(s); } }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, LEG + 0.6, 0.6); bodyPivot.add(headPivot);
  headMat.map = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,120,60,0.45)'; for (const [x, y] of [[20, 20], [34, 12], [100, 18], [112, 30], [60, 10]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
  const head = mesh(rbox(1.22, 1.02, 0.96, 0.1), headMat); head.position.set(0, 0.4, 0.2); headPivot.add(head);
  const eyeTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.98), new THREE.MeshStandardMaterial({ map: eyeTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.685); headPivot.add(face);
  const snout = mesh(rbox(0.62, 0.4, 0.34, 0.1), muzMat); snout.position.set(0, 0.13, 0.82); headPivot.add(snout);
  const nose = mesh(rbox(0.24, 0.14, 0.1, 0.05), ink); nose.position.set(0, 0.27, 0.99); headPivot.add(nose);
  const nHi = mesh(rbox(0.07, 0.035, 0.02, 0.01), std('#ffffff'), false, false); nHi.position.set(-0.05, 0.31, 1.045); headPivot.add(nHi);
  const mouthTex = canvasTex(256, 170, () => {});
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouth.position.set(0, 0.1, 0.995); headPivot.add(mouth);
  // 头顶小揪揪 (黄色发圈)
  const tuft = new THREE.Group(); tuft.position.set(0.12, 0.9, 0.25); headPivot.add(tuft);
  { const t1 = mesh(rbox(0.16, 0.3, 0.16, 0.05), tailMat); t1.position.y = 0.15; tuft.add(t1);
    const t2 = mesh(rbox(0.12, 0.16, 0.12, 0.04), tailMat); t2.position.y = 0.36; tuft.add(t2);
    const rg = mesh(rbox(0.22, 0.07, 0.22, 0.03), std(DOG.collar)); rg.position.y = 0.1; tuft.add(rg); }
  // 紫色三角口水巾 (印小爱心)
  { const tex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#9b7fd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#6f4fae'; g.beginPath(); g.moveTo(64, 70); g.bezierCurveTo(30, 44, 44, 20, 64, 38); g.bezierCurveTo(84, 20, 98, 44, 64, 70); g.fill(); g.fillStyle = '#f6c94e'; g.fillRect(20, 30, 8, 3); g.fillRect(100, 26, 8, 3); });
    const sh = new THREE.Shape(); sh.moveTo(-0.42, 0); sh.lineTo(0.42, 0); sh.lineTo(0, -0.62); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv, ps = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + 0.42) / 0.84, 1 + ps.getY(i) / 0.62);
    const band = mesh(geo, std('#ffffff', { map: tex, side: THREE.DoubleSide })); band.position.set(0, LEG + 0.58, 0.7); band.rotation.x = 0.2; bodyPivot.add(band); }
  // 垂耳 (会甩, 竖起来 = 警觉, 往后贴 = 紧张)
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.84, 0.22); headPivot.add(ep);
    const e = mesh(rbox(0.16, 0.66, 0.44, 0.07), earMat); e.position.set(sx * 0.06, -0.28, 0); ep.add(e);
    ears.push(ep);
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w', t: 0 };
  root.traverse(o => { if (o.isMesh && o !== nHi) o.castShadow = true; });
  return {
    root, bodyPivot, headPivot, ears, legs, tsegs, nose,
    // o: lie (0..1 趴下), walk, hop, scratch, yaw/pitch/tilt, perk (竖耳), earsBack, tailAmp/tailHz/tailLow,
    //    eyes (normal/happy/closed/worried/wide), look, lookY, mouth (w/pant/open/bark/o/flat), sniff
    update(t, o = {}) {
      root.visible = true;
      const lie = o.lie || 0, sc = o.scratch || 0, wk = o.walk || 0;
      const br = Math.sin(t * (lie > 0.5 && o.eyes === 'closed' ? 1.4 : 2.4)) * 0.018 + (o.mouth === 'pant' ? 0.012 * Math.sin(t * 16) : 0);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br * 0.5);
      bodyPivot.position.set(0, -lie * LEG * 0.9 + sc * 0.22 + (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 2.2)) * 0.45 + (o.dropY || 0), 0);
      bodyPivot.rotation.set(-sc * 0.42, 0, 0);
      legs.forEach((l, i) => {
        const front = i < 2;
        let rx = wk * 0.55 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI));
        if (lie) rx = lerp(rx, front ? -1.45 : -1.25, lie);
        if (sc && front) rx = -1.2 - 0.55 * Math.sin(t * 13 + i * Math.PI);
        if (sc && !front) rx = 0.42;
        l.rotation.set(rx, 0, 0);
      });
      const sniff = o.sniff ? 0.04 * Math.sin(t * 22) : 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sniff, (o.yaw || 0) + 0.1 * Math.sin(t * 1.1), (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      this.nose.scale.set(1 + (o.sniff ? 0.12 * Math.sin(t * 22) : 0), 1, 1);
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const perk = o.perk || 0, back_ = o.earsBack || 0;
        const flap = (wk + (o.hop || 0)) * 0.25 * Math.sin(t * 9 + i);
        ep.rotation.set(-0.1 * Math.sin(t * 1.3 + i) + back_ * 0.9 - perk * 0.2 - 0.25 * flick,
                        sx * 0.12 * Math.sin(t * 0.9 + i * 1.7),
                        sx * (0.1 + perk * 1.05 + 0.3 * flick + flap - back_ * 0.05));
      });
      const amp = o.tailAmp ?? 0.3, hz = o.tailHz ?? 1.6;
      tailRoot.rotation.set(o.tailLow ? -2.4 : -0.55, 0, amp * Math.sin(2 * Math.PI * hz * t));
      tsegs.forEach((s, j) => { s.rotation.z = j ? amp * 0.5 * Math.sin(2 * Math.PI * hz * t - j * 0.7) : 0; s.rotation.x = j > 1 ? (o.tailLow ? 0.15 : -0.18) : 0; });
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0, t });
      st.open = 1;
      if ((st.eyes === 'normal' || st.eyes === 'worried') && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogEyes(eyeTex.userData.g, st); eyeTex.needsUpdate = true;
      drawDogMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 主人 (用户选的 D 款): 双马尾 + 小白花发卡, 紫色星星卫衣 + 米白短裤, 白长袜黄边
const hoodieTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c9b0ee'; g.fillRect(0, 0, w, h);
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } g.closePath(); g.fill(); };
  const r = rng(31);
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 30 + (gy % 2) * 40 + r() * 10, y = gy * 85 + 30 + r() * 10, c = (gx + gy) % 2 ? '#ffffff' : '#f6c94e';
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) star(x + dx, y + dy, 15, c);
  }
});
hoodieTex.wrapS = hoodieTex.wrapT = THREE.RepeatWrapping;
export function makeGirl() {
  const root = new THREE.Group();
  const hood = std('#ffffff', { map: hoodieTex }), cream = std('#f3e7da'), skin = std('#f7d3bd');
  const hair = std('#3b1f26'), hairHi = std('#4c2a32'), sock = std('#f4eef2'), yellow = std('#f6c94e'), shoeM = std('#f7f4f8');
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.18, 1.0, 0); root.add(piv);
    const thigh = box(0.24, 0.22, 0.26, cream, 0.05); thigh.position.y = -0.06; piv.add(thigh);
    const l = box(0.19, 0.5, 0.2, skin, 0.05); l.position.y = -0.38; piv.add(l);
    const s = box(0.21, 0.36, 0.22, sock, 0.05); s.position.y = -0.74; piv.add(s);
    const band = box(0.23, 0.05, 0.24, yellow, 0.02); band.position.y = -0.56; piv.add(band);
    const sh = box(0.26, 0.14, 0.34, shoeM, 0.05); sh.position.set(0, -0.92, 0.05); piv.add(sh);
    const sole = box(0.27, 0.03, 0.35, std('#8fc3f0'), 0.01); sole.position.set(0, -0.985, 0.05); piv.add(sole);
    legs.push(piv);
  }
  const shorts = box(0.72, 0.3, 0.44, cream, 0.08); shorts.position.y = 1.12; root.add(shorts);
  const hem = box(0.8, 0.12, 0.5, cream, 0.05); hem.position.y = 1.32; root.add(hem);
  const torso = box(0.8, 0.82, 0.48, hood, 0.12); torso.position.y = 1.78; root.add(torso);
  const neckline = box(0.34, 0.06, 0.05, cream, 0.02); neckline.position.set(0, 2.15, 0.23); root.add(neckline);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.5, 2.1, 0); root.add(piv);
    const sl = box(0.24, 0.72, 0.26, hood, 0.08); sl.position.y = -0.36; piv.add(sl);
    const cuff = box(0.25, 0.1, 0.27, cream, 0.03); cuff.position.y = -0.74; piv.add(cuff);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.86; piv.add(hnd);
    const hg = new THREE.Group(); hg.position.y = -0.94; piv.add(hg); hands.push(hg);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.24, 0.86, hair, 0.1); top.position.y = 0.88; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = box(0.2, 0.2 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.3 + i * 0.2, 0.72 - (i % 2) * 0.03, 0.4); headG.add(b); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.12, 0.7, 0.2, hair, 0.05); s_.position.set(sx * 0.44, 0.42, 0.28); headG.add(s_); side.push(s_);
    const back_ = box(0.12, 0.7, 0.5, hair, 0.05); back_.position.set(sx * 0.47, 0.5, -0.12); headG.add(back_); }
  const backHair = box(0.9, 0.7, 0.16, hair, 0.06); backHair.position.set(0, 0.55, -0.4); headG.add(backHair);
  // 双马尾 (黄色发圈, 会甩)
  const tails = [];
  for (const sx of [-1, 1]) {
    const tp = new THREE.Group(); tp.position.set(sx * 0.5, 0.82, -0.15); headG.add(tp);
    const tie = box(0.14, 0.14, 0.14, yellow, 0.04); tie.position.x = sx * 0.04; tp.add(tie);
    const t1 = box(0.26, 0.3, 0.26, hair, 0.1); t1.position.set(sx * 0.2, -0.02, 0); tp.add(t1);
    const t2 = box(0.22, 0.42, 0.22, hairHi, 0.09); t2.position.set(sx * 0.3, -0.32, 0); tp.add(t2);
    const t3 = box(0.16, 0.24, 0.16, hair, 0.07); t3.position.set(sx * 0.33, -0.6, 0); tp.add(t3);
    tails.push(tp);
  }
  // 小白花发卡
  const flower = new THREE.Group(); flower.position.set(0.34, 0.86, 0.38); headG.add(flower);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#ffffff')); const a = i / 5 * Math.PI * 2; p.position.set(0.07 * Math.cos(a), 0.07 * Math.sin(a), 0); p.scale.z = 0.5; flower.add(p); }
  const fc = mesh(new THREE.SphereGeometry(0.04, 10, 8), yellow); fc.position.z = 0.03; flower.add(fc);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, hands, arms, headG,
    update(t, o = {}) {
      root.visible = true;
      const wk = o.walk || 0;
      root.position.y += 0.02 * Math.sin(t * 2.4) + wk * 0.05 * Math.abs(Math.sin(t * 7));
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      legs.forEach((l, i) => { l.rotation.x = wk * 0.55 * Math.sin(t * 7 + i * Math.PI); });
      arms[0].rotation.set(wk * 0.4 * Math.sin(t * 7 + Math.PI), 0, o.wave ? -2.5 + 0.35 * Math.sin(t * (o.waveHz || 8)) : -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(wk * 0.4 * Math.sin(t * 7), 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      if (o.hold) arms[1].rotation.set(-1.35 + 0.04 * Math.sin(t * 3), 0, 0.15);
      if (o.lift) arms[1].rotation.set(-0.9 - 0.25 * o.lift, 0, -0.25);
      headG.rotation.set(o.nod ? 0.12 + 0.12 * Math.sin(t * 6) : (o.pitch || 0), o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      tails.forEach((tp, i) => { const sx = i ? 1 : -1; tp.rotation.set(0.08 * Math.sin(t * 2 + i), 0, sx * (0.15 + 0.1 * Math.sin(t * 2.6 + i) + wk * 0.15 * Math.sin(t * 7))); });
      flower.rotation.z = 0.1 * Math.sin(t * 2);
      side.forEach((s_, i) => { s_.rotation.z = 0.04 * Math.sin(t * 1.5 + i); });
    },
  };
}
