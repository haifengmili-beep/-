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
  // 下蹲: 腿缩短, 上身整体下移并前倾
  const legG = new THREE.Group(), up = new THREE.Group();
  const kids = root.children.slice(); kids.slice(0, 4).forEach(c => legG.add(c)); kids.slice(4).forEach(c => up.add(c));
  root.add(legG, up);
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
      const ck = o.crouch || 0;
      legG.scale.y = 1 - 0.55 * ck; up.position.y = -0.45 * ck; up.rotation.x = 0.22 * ck;
      if (o.reachLow) { arms[1].rotation.x = -0.95 * o.reachLow + 0.05 * Math.sin(t * 3); arms[1].rotation.z = 0.15; }
      if (o.pet) { arms[1].rotation.x = -1.0 + 0.12 * Math.sin(t * 7); arms[1].rotation.z = 0.15; }
      // 双手捧在胸前 (hug: 抱猫 / cup: 捧星光) / 双手举起放飞 (release)
      const hg = o.hug || 0, cp = o.cup || 0, rl = o.release || 0;
      if (hg || cp) { const k = Math.max(hg, cp); arms.forEach((a, i) => { const sx = i ? 1 : -1; a.rotation.x = -(cp ? 1.25 : 1.05) * k; a.rotation.z = sx * 0.5 * k + (i ? 0.1 : -0.1) * (1 - k); }); }
      if (rl) arms.forEach((a, i) => { const sx = i ? 1 : -1; a.rotation.x = -2.6 * rl; a.rotation.z = sx * 0.35 * rl; });
      // 走路: 腿前后交替 + 身体起伏
      const wk = o.walk || 0;
      legG.children.forEach((c, i) => { c.position.z = (i < 2 ? 1 : -1) * 0.16 * wk * Math.sin(t * 7) + (i % 2 ? 0.05 : 0); });
      if (wk) { root.position.y += 0.05 * wk * Math.abs(Math.sin(t * 7)); if (!hg && !cp && !rl) { arms[0].rotation.x = 0.4 * wk * Math.sin(t * 7); arms[1].rotation.x = -0.4 * wk * Math.sin(t * 7); } }
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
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

// ------------------------------------------------------------------ 3D 方块狗 (同猫一样的方块风: 大方头、方眼睛白高光、垂耳、嘴套 + 会张的下巴)
export const DOGS = {
  honey: { body: '#f4c27f', ear: '#d98a4c', light: '#fff1de', collar: '#ff5d8f', tag: '#ffd34d', pat: ['#ffffff', '#e8945a', '#ff8fb0'] },
  sky:   { body: '#bcd6f2', ear: '#7ea4d8', light: '#ffffff', collar: '#ffcf3f', tag: '#ff7aa8', pat: ['#ffffff', '#86aee3', '#ffb3cc'] },
  // 豆豆: 参考用户给的造型图 E (奶茶色 + 蓝/粉/白骨头 + 蓝帽子 + 爱心蓝领巾)
  doudou: { body: '#eec08f', ear: '#d4935a', light: '#fff4e8', collar: '#3f7fd6', tag: '#ff7aa0', pat: ['#5b93dc', '#ff7aa0', '#ffffff'], bones: true, cap: true, bandana: true },
  choco: { body: '#c4906a', ear: '#8a5a3e', light: '#fff1e2', collar: '#ff6f9e', tag: '#ffd34d', pat: ['#ffffff', '#f2b38a', '#ffb3cc'] },
};
function drawDogFace(g, s) {
  const w = 440, h = 380; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,96,140,0.6)';
  for (const x of [40, 340]) { g.beginPath(); g.roundRect(x, 228, 60, 28, 8); g.fill(); }
  for (const ex of [128, 312]) {
    const ey = 150, lx = s.look * 14, ly = s.lookY * 10;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 44, ey + 24); g.lineTo(ex, ey - 20); g.lineTo(ex + 44, ey + 24); g.stroke(); continue;
    }
    if (s.eyes === 'closed' || s.open < 0.15) { g.fillStyle = '#1b1218'; g.fillRect(ex - 48, ey + 4, 96, 14); continue; }
    const eh = 116 * s.open, top = ey - 58 + (1 - s.open) * 58;
    g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(ex - 50, top, 100, eh, 14); g.fill();
    if (s.open > 0.6) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 34 + lx, top + 14 + ly, 32, 32);
      g.fillRect(ex + 12 + lx, top + 66 + ly, 18, 18);
      if (s.shine) g.fillRect(ex - 12 + lx, top + 74 + ly, 10, 10);
    }
  }
  // 眉毛小点 (狗狗的“豆豆眉”)
  g.fillStyle = 'rgba(120,70,40,0.55)';
  for (const ex of [128, 312]) { g.beginPath(); g.roundRect(ex - 22, 56 - s.brow * 12, 44, 18, 9); g.fill(); }
}
const _patCache = {};
function dogPattern(key, base, cols, bonesOnly = false, outline = false) {
  if (_patCache[key]) return _patCache[key];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(key.length * 7 + 3);
    const bone = (x, y, a, c) => {   // 小骨头 (带描边)
      g.save(); g.translate(x, y); g.rotate(a);
      const shape = () => { g.beginPath(); g.roundRect(-14, -4, 28, 8, 4); for (const [dx, dy] of [[-14, -5], [-14, 5], [14, -5], [14, 5]]) { g.moveTo(dx + 6, dy); g.arc(dx, dy, 6, 0, 7); } };
      if (outline) { g.lineWidth = 5; g.strokeStyle = c === '#ffffff' ? '#a86b45' : '#ffffff'; shape(); g.stroke(); }
      g.fillStyle = c; shape(); g.fill();
      g.restore();
    };
    const paw = (x, y, a, c) => {    // 小爪印
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
      g.beginPath(); g.ellipse(0, 4, 10, 8, 0, 0, 7); g.fill();
      for (const [dx, dy] of [[-11, -8], [-4, -13], [4, -13], [11, -8]]) { g.beginPath(); g.arc(dx, dy, 4, 0, 7); g.fill(); }
      g.restore();
    };
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 128 + 40 + r() * 40, y = gy * 128 + 40 + r() * 40, a = (r() - 0.5) * 1.6, c = cols[(gx + gy * 2) % cols.length];
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) ((gx + gy) % 2 && !bonesOnly ? paw : bone)(x + dx, y + dy, a, c);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (_patCache[key] = t);
}

export function makeDog(kind = 'honey', seed = 0) {
  const C = DOGS[kind];
  const root = new THREE.Group();
  const pat = dogPattern(kind, C.body, C.pat, !!C.bones, !!C.bones);
  const bodyMat = std('#ffffff', { map: pat }), furMat = std(C.body), earMat = std(C.ear), lightMat = std(C.light);
  const headMat = std(C.body, { emissive: new THREE.Color(C.body), emissiveIntensity: 0.1 });
  const ink = std('#2a1c24', { roughness: 0.35 }), mouthMat = std('#9b3a58'), tongueMat = std('#ff7d9c', { roughness: 0.45 });
  const tiltG = new THREE.Group(); tiltG.position.set(0, 0.72, -0.62); root.add(tiltG);
  const bodyPivot = new THREE.Group(); bodyPivot.position.set(0, -0.72, 0.62); tiltG.add(bodyPivot);
  const body = mesh(rbox(0.92, 0.74, 1.5, 0.12), bodyMat); body.position.set(0, 0.84, -0.05); bodyPivot.add(body);
  const chest = mesh(rbox(0.62, 0.52, 0.12, 0.05), lightMat); chest.position.set(0, 0.84, 0.71); bodyPivot.add(chest);
  const legs = [];
  for (const [sx, z] of [[-1, 0.48], [1, 0.48], [-1, -0.58], [1, -0.58]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.27, 0.58, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.24, 0.5, 0.26, 0.06), furMat); l.position.y = -0.25; piv.add(l);
    const p = mesh(rbox(0.28, 0.13, 0.32, 0.05), lightMat); p.position.set(0, -0.52, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴 (方块链, 会摇)
  const tailBase = new THREE.Group(); tailBase.position.set(0, 1.1, -0.78); bodyPivot.add(tailBase);
  const tailSegs = []; { let p = tailBase;
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.15 : 0; const m = mesh(rbox(0.15 - i * 0.012, 0.19, 0.15 - i * 0.012, 0.05), i === 4 ? lightMat : furMat); m.position.y = 0.08; s.add(m); p.add(s); p = s; tailSegs.push(s); } }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.08, 0.62); bodyPivot.add(headPivot);
  const collar = mesh(rbox(0.78, 0.14, 0.64, 0.06), std(C.collar)); collar.position.set(0, 0.02, 0.0); headPivot.add(collar);
  const tag = C.bandana ? new THREE.Group() : mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 20), std(C.tag, { metalness: 0.3, roughness: 0.4 })); if (tag.isMesh) { tag.rotation.x = Math.PI / 2; tag.position.set(0, -0.1, 0.33); headPivot.add(tag); }
  const head = mesh(rbox(1.04, 0.9, 0.86, 0.1), headMat); head.position.set(0, 0.42, 0.1); headPivot.add(head);
  const faceTex = canvasTex(440, 380, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.44, 0.535); headPivot.add(face);
  const muz = new THREE.Group(); muz.position.set(0, 0.2, 0.52); headPivot.add(muz);
  const muzzle = mesh(rbox(0.56, 0.24, 0.36, 0.08), lightMat); muzzle.position.set(0, 0.05, 0.14); muz.add(muzzle);
  const nose = mesh(rbox(0.24, 0.14, 0.1, 0.04), ink); nose.position.set(0, 0.15, 0.32); muz.add(nose);
  const noseHi = mesh(rbox(0.07, 0.04, 0.02, 0.01), std('#ffffff')); noseHi.position.set(-0.05, 0.19, 0.37); muz.add(noseHi);
  const mouthTex = canvasTex(256, 100, (g) => {
    g.strokeStyle = '#7a3348'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(128, 8); g.lineTo(128, 40); g.moveTo(68, 40); g.quadraticCurveTo(98, 72, 128, 40); g.quadraticCurveTo(158, 72, 188, 40); g.stroke();
  });
  const mouthLine = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true })); mouthLine.position.set(0, 0.0, 0.325); muz.add(mouthLine);
  const inner = mesh(rbox(0.46, 0.05, 0.3, 0.02), mouthMat); inner.position.set(0, -0.07, 0.14); muz.add(inner);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.08, -0.02); muz.add(jaw);
  const jawM = mesh(rbox(0.5, 0.1, 0.34, 0.04), lightMat); jawM.position.set(0, -0.05, 0.17); jaw.add(jawM);
  const tongueBed = mesh(rbox(0.32, 0.03, 0.26, 0.01), tongueMat); tongueBed.position.set(0, 0.005, 0.16); jaw.add(tongueBed);
  const tongueP = new THREE.Group(); tongueP.position.set(0, 0.01, 0.3); jaw.add(tongueP);
  const tongue = mesh(rbox(0.2, 0.05, 0.28, 0.025), tongueMat); tongue.position.set(0, 0, 0.12); tongueP.add(tongue);
  if (C.cap) {   // 蓝色棒球帽, 帽檐朝前偏一点
    const capG = new THREE.Group(); capG.position.set(0, 0.88, 0.06); capG.rotation.set(-0.05, 0.35, 0.06); headPivot.add(capG);
    const capM = std('#2f6fd0', { roughness: 0.6 });
    const crown = mesh(rbox(0.86, 0.24, 0.78, 0.1), capM); crown.position.y = 0.1; capG.add(crown);
    const brim = mesh(rbox(0.72, 0.05, 0.46, 0.02), std('#1f55ad')); brim.position.set(0, 0.0, 0.55); brim.rotation.x = 0.08; capG.add(brim);
    const btn = mesh(rbox(0.1, 0.06, 0.1, 0.02), capM); btn.position.y = 0.25; capG.add(btn);
  }
  if (C.bandana) {   // 爱心蓝领巾: 三角形垂在胸前
    const bt = canvasTex(256, 256, (g) => {
      g.fillStyle = '#4f86d6'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, 256); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (const [x, y] of [[60, 40], [190, 50], [128, 150]]) { g.beginPath(); g.ellipse(x, y, 16, 5, 0, 0, 7); g.fill(); }
      g.fillStyle = '#ff6f98'; g.beginPath(); g.moveTo(128, 120); g.bezierCurveTo(70, 80, 100, 30, 128, 60); g.bezierCurveTo(156, 30, 186, 80, 128, 120); g.fill();
    });
    const tri = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.62), new THREE.MeshStandardMaterial({ map: bt, transparent: true, side: THREE.DoubleSide, roughness: 0.7 }));
    tri.castShadow = true; tri.position.set(0, -0.32, 0.36); tri.rotation.x = -0.25; headPivot.add(tri);
  }
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.5, 0.8, 0.12); headPivot.add(ep);
    const e = mesh(rbox(0.12, 0.46, 0.3, 0.05), earMat); e.position.set(sx * 0.02, -0.21, 0); ep.add(e);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', open: 1, look: 0, lookY: 0, shine: 1, brow: 0 };
  const api = {
    root, headPivot, tiltG, bodyPivot,
    // o: walk, wag(0..1), wagHz, yaw/pitch/tilt, eyes, look, lookY, jaw(0..1), tongue('in'|'pant'|'lick'), lick(0..1), bow(0..1), ears(-1..1 抬起), hop, dropY, brow
    update(t, o = {}) {
      root.visible = true;
      const T = t + seed * 1.37;
      const br = Math.sin(T * 2.6) * 0.018;
      body.scale.set(1 + br, 1 + br, 1);
      const bow = o.bow || 0, sc = o.scared || 0;
      tiltG.rotation.x = 0.42 * bow - 0.16 * sc;
      bodyPivot.position.z = 0.62 - 0.25 * sc;
      // 走路: 对角腿同相
      const wk = o.walk || 0, run = o.run || 0;
      legs.forEach((l, i) => {
        const ph = run ? (i < 2 ? 0 : Math.PI * 0.8) + (i % 2) * 0.4 : (i === 0 || i === 3) ? 0 : Math.PI;
        l.rotation.x = (wk * 0.55 + run * 0.9) * Math.sin(T * (10 + 8 * run) + ph) - (i < 2 ? 1.05 * bow : -0.35 * bow) + (i < 2 ? -0.25 : 0.1) * sc;
      });
      if (run) tiltG.rotation.x += 0.08 * run * Math.sin(T * 18);
      headPivot.rotation.set((o.pitch || 0) - 0.55 * bow + 0.15 * sc + 0.04 * Math.sin(T * 1.9), (o.yaw || 0) + 0.1 * Math.sin(T * 1.1), (o.tilt || 0) + 0.07 * Math.sin(T * 1.5));
      // 垂耳: 一直轻轻晃, 时不时甩一下
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(T * (i ? 2.0 : 1.6) + i * 2)) ** 16;
        const up = (o.ears || 0) - 0.9 * sc;
        ep.rotation.set(0.1 * Math.sin(T * 1.4 + i) - 0.2 * up + 0.9 * sc, 0, sx * (0.12 + 0.08 * Math.sin(T * 2.2 + i) + 0.4 * flick + 0.5 * up + 0.25 * wk * Math.abs(Math.sin(T * 10))));
      });
      // 尾巴: 左右摇
      const wag = o.wag ?? 0.5, hz = o.wagHz ?? 2.5;
      tailBase.rotation.set(lerp(-0.55 - 0.3 * wag, 1.3, sc), 0, 0);
      tailSegs.forEach((s, j) => { s.rotation.z = (0.1 + 0.5 * wag) * Math.sin(2 * Math.PI * hz * T - j * 0.5) * (j ? 0.6 : 1); s.rotation.x = -0.12; });
      // 嘴: 下巴 + 舌头
      const tm = o.tongue || 'in';
      let jo = o.jaw || 0;
      if (tm === 'pant') jo = Math.max(jo, 0.45 + 0.1 * Math.sin(T * 14));
      if (tm === 'lick') jo = Math.max(jo, 0.3);
      if (o.bark) jo = Math.max(jo, o.bark * Math.abs(Math.sin(T * 11)) * 0.9);
      jaw.rotation.x = 0.75 * jo;
      mouthLine.visible = jo < 0.08;
      tongueP.visible = tm !== 'in';
      if (tm === 'pant') { tongueP.rotation.x = 0.9 + 0.1 * Math.sin(T * 14); tongue.scale.set(1, 1, 1); }
      if (tm === 'lick') { const k = o.lick || 0; tongueP.rotation.x = lerp(0.6, -2.4, k); tongue.scale.set(1, 1, lerp(0.8, 1.2, k)); }
      // 蹦跳 / 下落
      const hop = o.hop || 0;
      root.position.y = (o.baseY || 0) + hop * Math.abs(Math.sin(T * Math.PI * 1.8)) * 0.35 + (o.dropY || 0);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, shine: (T % 1.8) < 0.9, brow: o.brow || 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (T % 2.9) < 0.14) st.open = Math.abs((T % 2.9) - 0.07) / 0.07;
      if (o.blink) st.open = 1 - o.blink;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  return api;
}

// ------------------------------------------------------------------ 小E: 长卷发 + 蓝色棒球帽, 爱心蓝大T + 牛仔短裤, 白粉运动鞋 (参考用户造型图 E)
const heartTee = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7fa9e0'; g.fillRect(0, 0, w, h);
  const heart = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.6, y - s * 0.9, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.2, y + s * 0.1, x, y + s * 0.9); g.fill(); };
  let k = 0;
  for (let y = 24; y < h; y += 64) for (let x = (y / 64 % 2) * 32 + 24; x < w + 32; x += 64) heart(x % w, y, 13, k++ % 2 ? '#ff6f98' : '#ffffff');
});
heartTee.wrapS = heartTee.wrapT = THREE.RepeatWrapping;
const capBadge = canvasTex(128, 96, (g) => {
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(4, 4, 120, 88, 12); g.fill();
  g.fillStyle = '#ff5f86'; g.beginPath(); g.moveTo(64, 14); g.lineTo(98, 48); g.lineTo(64, 82); g.lineTo(30, 48); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(64, 24); g.lineTo(78, 38); g.lineTo(64, 44); g.fill();
});
export function makeGirlE(opt = {}) {
  const root = new THREE.Group();
  const pinkCap = opt.cap === 'pink';
  const skin = std('#f6cdb3'), hair = std('#8b5233'), hairHi = std('#a2663f'), tee = std('#ffffff', { map: heartTee }), teeDk = std('#4f86d6');
  const denim = std('#8fb3e0'), denimDk = std('#6f97cc'), shoeW = std('#fbf7f8'), shoeP = std('#ff7f9e'), capM = std(pinkCap ? '#f47ea0' : '#2f6fd0', { roughness: 0.6 });
  const legG = new THREE.Group(), up = new THREE.Group(); root.add(legG, up);
  for (const sx of [-1, 1]) {
    const sh = box(0.27, 0.17, 0.38, shoeW, 0.06); sh.position.set(sx * 0.17, 0.085, 0.04); legG.add(sh);
    const st_ = box(0.28, 0.04, 0.2, shoeP, 0.01); st_.position.set(sx * 0.17, 0.1, 0.02); legG.add(st_);
    const l = box(0.18, 0.66, 0.2, skin, 0.06); l.position.set(sx * 0.17, 0.5, 0); legG.add(l);
  }
  // 牛仔短裤 + 爱心大T
  const hip = box(0.66, 0.26, 0.44, denim, 0.06); hip.position.y = 0.98; up.add(hip);
  for (const sx of [-1, 1]) {
    const lg = box(0.27, 0.2, 0.36, denim, 0.05); lg.position.set(sx * 0.17, 0.8, 0); up.add(lg);
    const cf = box(0.29, 0.06, 0.38, denimDk, 0.02); cf.position.set(sx * 0.17, 0.71, 0); up.add(cf);
  }
  const torso = box(0.86, 0.8, 0.5, tee, 0.1); torso.position.y = 1.5; up.add(torso);
  const hem = box(0.88, 0.08, 0.52, teeDk, 0.03); hem.position.y = 1.11; up.add(hem);
  const neckBand = box(0.36, 0.05, 0.08, teeDk, 0.02); neckBand.position.set(0, 1.88, 0.2); up.add(neckBand);
  const neck = box(0.18, 0.12, 0.16, skin, 0.04); neck.position.y = 1.94; up.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 1.8, 0); up.add(piv);
    const sl = box(0.3, 0.32, 0.34, tee, 0.08); sl.position.y = -0.1; piv.add(sl);
    const a = box(0.15, 0.58, 0.17, skin, 0.06); a.position.y = -0.5; piv.add(a);
    const hnd = box(0.17, 0.16, 0.19, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv);
  }
  // 头
  const headG = new THREE.Group(); headG.position.y = 1.98; up.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.36, 0.385); headG.add(face);
  // 头发: 后脑 + 刘海 + 两侧和背后的长卷发 (错开的小方块串)
  const backH = box(0.92, 0.7, 0.3, hair, 0.08); backH.position.set(0, 0.5, -0.3); headG.add(backH);
  for (const [x, w_, r] of [[-0.25, 0.42, 0.25], [0.2, 0.5, -0.12]]) { const b = box(w_, 0.16, 0.12, hairHi, 0.05); b.position.set(x, 0.72, 0.38); b.rotation.z = r; headG.add(b); }
  const curls = [];
  for (const sx of [-1, 1]) for (const zz of [0.12, -0.18]) {
    const chain = new THREE.Group(); chain.position.set(sx * 0.47, 0.62, zz); headG.add(chain);
    for (let i = 0; i < 7; i++) {
      const c = box(0.17 - i * 0.005, 0.17, 0.17, i % 2 ? hairHi : hair, 0.05);
      c.position.set(sx * (0.03 + 0.05 * Math.sin(i * 1.7)), -i * 0.15, 0.03 * Math.cos(i * 1.7)); chain.add(c);
    }
    curls.push(chain);
  }
  const backCurls = new THREE.Group(); backCurls.position.set(0, 0.2, -0.38); headG.add(backCurls);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const c = box(0.22, 0.18, 0.16, (i + j) % 2 ? hairHi : hair, 0.05); c.position.set(-0.33 + j * 0.22 + 0.04 * Math.sin(i * 2), -i * 0.18, 0); backCurls.add(c);
  }
  // 蓝色棒球帽
  const capG = new THREE.Group(); capG.position.set(0, 0.86, 0.02); headG.add(capG);
  const crown = box(0.98, 0.28, 0.88, capM, 0.12); crown.position.y = 0.06; capG.add(crown);
  const brim = box(0.86, 0.05, 0.42, std(pinkCap ? '#e8668c' : '#1f55ad'), 0.02); brim.position.set(0, -0.06, 0.6); capG.add(brim);
  const btn = box(0.1, 0.06, 0.1, capM, 0.02); btn.position.y = 0.22; capG.add(btn);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.21), new THREE.MeshStandardMaterial({ map: capBadge, transparent: true })); badge.position.set(0, 0.08, 0.445); capG.add(badge);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, headG, hand: arms[1].children[2],
    // o: wave, reachOver(0..1 弯腰从头顶伸手), reachLow, pet, crouch, shock, headYaw, walk
    update(t, o = {}) {
      root.visible = true;
      const wk = o.walk || 0;
      root.position.y = 0.02 * Math.sin(t * 2.4) + wk * 0.04 * Math.abs(Math.sin(t * 7));
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      // 走路: 腿前后交替 (鞋+腿一起摆)
      legG.children.forEach((c, i) => { const side = (i < 3) ? 1 : -1; c.position.z = (c.userData.z0 ??= c.position.z) + side * 0.16 * wk * Math.sin(t * 7); });
      legG.rotation.x = 0;
      const ck = o.crouch || 0, ro = o.reachOver || 0;
      legG.scale.y = 1 - 0.55 * ck; up.position.y = -0.45 * ck; up.rotation.x = 0.22 * ck + 0.38 * ro;
      if (o.reachLow) { arms[1].rotation.x = -0.95 * o.reachLow + 0.05 * Math.sin(t * 3); arms[1].rotation.z = 0.15; }
      if (o.pet) { arms[1].rotation.x = -1.0 + 0.12 * Math.sin(t * 7); arms[1].rotation.z = 0.15; }
      if (ro) { arms[1].rotation.x = -1.7 * ro + 0.06 * Math.sin(t * 6); arms[0].rotation.x = -1.2 * ro; arms[1].rotation.z = 0.12; arms[0].rotation.z = -0.12; }
      // 双手捧在胸前 (hug / cup) / 双手举起放飞 (release)
      const hg = o.hug || 0, cp = o.cup || 0, rl = o.release || 0;
      if (hg || cp) { const k = Math.max(hg, cp); arms.forEach((a, i) => { const sx = i ? 1 : -1; a.rotation.x = -(cp ? 1.25 : 1.05) * k; a.rotation.z = sx * 0.5 * k + (i ? 0.1 : -0.1) * (1 - k); }); }
      if (rl) arms.forEach((a, i) => { const sx = i ? 1 : -1; a.rotation.x = -2.6 * rl; a.rotation.z = sx * 0.35 * rl; });
      if (wk && !hg && !cp && !rl && !o.wave) { arms[0].rotation.x = 0.4 * wk * Math.sin(t * 7); arms[1].rotation.x = -0.4 * wk * Math.sin(t * 7); }
      headG.rotation.set((o.headPitch || 0) - 0.2 * ro, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      curls.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(t * 2 + i) + wk * 0.12 * Math.sin(t * 7 + i) + (o.blow ? 0.3 * Math.sin(t * 12 + i) : 0); c.rotation.x = 0.04 * Math.sin(t * 1.7 + i); });
      backCurls.rotation.x = 0.04 * Math.sin(t * 1.6) + 0.3 * ro;
    },
  };
}


// ------------------------------------------------------------------ 回忆里的“他”: 半透明发光的方块男生 (全息感)
export function makeBoy() {
  const root = new THREE.Group();
  const mk = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const mats = [];
  const add = (w, h, d, c, x, y, z, parent = root) => { const m = new THREE.Mesh(rbox(w, h, d, 0.06), mk(c)); mats.push(m.material); m.position.set(x, y, z); parent.add(m); return m; };
  const legs = [add(0.22, 0.85, 0.24, '#7fb8ff', -0.17, 0.43, 0), add(0.22, 0.85, 0.24, '#7fb8ff', 0.17, 0.43, 0)];
  add(0.84, 0.95, 0.5, '#9fd0ff', 0, 1.35, 0);                   // 卫衣
  add(0.5, 0.25, 0.1, '#c8e6ff', 0, 1.3, 0.26);                  // 口袋
  const arms = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.52, 1.75, 0); root.add(p); add(0.2, 0.85, 0.22, '#9fd0ff', 0, -0.4, 0, p); arms.push(p); }
  const head = new THREE.Group(); head.position.y = 1.85; root.add(head);
  add(0.82, 0.78, 0.74, '#ffd9ef', 0, 0.42, 0, head);
  add(0.9, 0.24, 0.82, '#c7a8ff', 0, 0.86, -0.02, head);        // 短发
  add(0.9, 0.18, 0.12, '#c7a8ff', 0, 0.72, 0.38, head);         // 刘海
  // 粒子 (消散用)
  const n = 160, pos = new Float32Array(n * 3), r = rng(31);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 0.9; pos[i * 3 + 1] = r() * 2.7; pos[i * 3 + 2] = (r() - 0.5) * 0.5; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ map: starTex, color: '#bfe2ff', size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, pm); root.add(pts);
  const base = pos.slice();
  return {
    root,
    // a: 显现程度 0..1, dissolve: 0..1 消散 (粒子飘向 drift 方向)
    update(t, o = {}) {
      const a = o.a ?? 1, dz = o.dissolve || 0;
      root.visible = a > 0.01;
      mats.forEach(m => m.opacity = 0.42 * a * (1 - dz) * (0.85 + 0.15 * Math.sin(t * 5)));
      arms[0].rotation.z = o.wave ? -2.4 + 0.3 * Math.sin(t * 6) : -0.1; arms[1].rotation.z = 0.1;
      head.rotation.set(0, o.headYaw || 0, 0.08 * Math.sin(t * 1.3));
      root.position.y = 0.03 * Math.sin(t * 2);
      pm.opacity = a * (0.35 + 0.65 * dz) * (dz > 0.98 ? (1 - (dz - 0.98) * 50) : 1);
      const p = geo.attributes.position.array, dr = o.drift || [0, 1, -3];
      for (let i = 0; i < n; i++) {
        const k = dz * (0.6 + 0.4 * ((i * 37) % 10) / 10);
        p[i * 3] = base[i * 3] + dr[0] * k * 3 + 0.1 * Math.sin(t * 2 + i);
        p[i * 3 + 1] = base[i * 3 + 1] + dr[1] * k * 3 + 0.08 * Math.sin(t * 3 + i * 0.7);
        p[i * 3 + 2] = base[i * 3 + 2] + dr[2] * k * 3;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 路人: 简化方块人 (延时快速走过)
export function makeWalker(seed) {
  const r = rng(seed), root = new THREE.Group();
  const coats = ['#6c5aa8', '#3d6fb0', '#a0507a', '#4f8f88', '#8a6a4a', '#5a5f8f'], skin = std('#f3cdb5');
  const coat = std(coats[Math.floor(r() * coats.length)]), pants = std(['#2f3350', '#4a3a5a', '#3a4a60'][Math.floor(r() * 3)]);
  const s = 0.85 + r() * 0.25; root.scale.setScalar(s);
  const legs = [];
  for (const sx of [-1, 1]) { const l = box(0.22, 0.85, 0.24, pants, 0.05); l.position.set(sx * 0.16, 0.43, 0); root.add(l); legs.push(l); }
  const b = box(0.78, 1.0, 0.46, coat, 0.1); b.position.y = 1.35; root.add(b);
  const h = box(0.7, 0.68, 0.64, skin, 0.1); h.position.y = 2.2; root.add(h);
  const hair = box(0.76, 0.26, 0.7, std(['#3a2a2a', '#5a3a2a', '#222'][Math.floor(r() * 3)]), 0.08); hair.position.y = 2.5; root.add(hair);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t) { legs.forEach((l, i) => { l.position.z = (i ? 1 : -1) * 0.2 * Math.sin(t * 9); }); b.position.y = 1.35 + 0.03 * Math.abs(Math.sin(t * 9)); } };
}

// ------------------------------------------------------------------ 男主 “他”: 实体方块男生 (黑短发, 白T + 藏青夹克, 牛仔裤, 白球鞋)
function drawBoyFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,140,140,0.35)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 192, 26, 12, 0, 0, 7); g.fill(); }
  for (const ex of [97, 203]) {
    const ey = 142;
    if (s.blink) { g.strokeStyle = '#2a1e22'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(ex, ey - 6, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); continue; }
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 25, 30, 0, 0, 7); g.fill();
    g.fillStyle = '#4a3226'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 3, 20, 26, 0, 0, 7); g.fill();
    g.fillStyle = '#1c1418'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 5, 11, 15, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 7 + s.look * 5, ey - 8, 7, 8, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 8 + s.look * 5, ey + 14, 3.5, 0, 7); g.fill();
    g.strokeStyle = '#1c1418'; g.lineWidth = 6; g.beginPath(); g.ellipse(ex, ey, 26, 31, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
  }
  // 粗一点的直眉 + 温柔的微笑
  g.strokeStyle = '#2a2026'; g.lineWidth = 10; g.lineCap = 'round';
  for (const ex of [97, 203]) { g.beginPath(); g.moveTo(ex - 24, 88); g.lineTo(ex + 22, 82 + (ex > 150 ? 6 : 0) - (ex > 150 ? 0 : 0)); g.stroke(); }
  g.strokeStyle = '#a0464e'; g.lineWidth = 6; g.beginPath(); g.arc(150, 206, 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
}
export function makeMan() {
  const root = new THREE.Group(), mats = [];
  const M = (c, o = {}) => { const m = std(c, o); mats.push(m); return m; };
  const B = (w, h, d, m, r) => mesh(rbox(w, h, d, r), m);
  const skin = M('#f3c9ae'), hair = M('#2b2228'), hairHi = M('#3d3036'), jacket = M('#2f3f73'), jacketDk = M('#26335e'), tee = M('#f7f4f2');
  const jeans = M('#4f6f9e'), jeansDk = M('#41608c'), shoe = M('#fbfafa'), sole = M('#d9d4d6');
  const legG = new THREE.Group(), up = new THREE.Group(); root.add(legG, up);
  for (const sx of [-1, 1]) {
    const sh = B(0.29, 0.16, 0.4, shoe, 0.06); sh.position.set(sx * 0.18, 0.08, 0.04); legG.add(sh);
    const so = B(0.3, 0.04, 0.42, sole, 0.01); so.position.set(sx * 0.18, 0.02, 0.04); legG.add(so);
    const l = B(0.24, 0.86, 0.26, jeans, 0.06); l.position.set(sx * 0.18, 0.58, 0); legG.add(l);
  }
  const hip = B(0.66, 0.24, 0.42, jeansDk, 0.06); hip.position.y = 1.08; up.add(hip);
  const torso = B(0.9, 0.86, 0.5, jacket, 0.1); torso.position.y = 1.6; up.add(torso);
  const shirt = B(0.3, 0.74, 0.04, tee, 0.02); shirt.position.set(0, 1.62, 0.25); up.add(shirt);
  for (const sx of [-1, 1]) { const lap = B(0.08, 0.6, 0.05, jacketDk, 0.02); lap.position.set(sx * 0.19, 1.68, 0.26); lap.rotation.z = sx * 0.12; up.add(lap); }
  const neck = B(0.2, 0.12, 0.18, skin, 0.04); neck.position.y = 2.08; up.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.56, 1.94, 0); up.add(piv);
    const a = B(0.22, 0.78, 0.26, jacket, 0.07); a.position.y = -0.36; piv.add(a);
    const cf = B(0.23, 0.06, 0.27, jacketDk, 0.02); cf.position.y = -0.74; piv.add(cf);
    const hnd = B(0.17, 0.17, 0.19, skin, 0.06); hnd.position.y = -0.86; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 2.12; up.add(headG);
  const h = B(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const fm = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }); mats.push(fm);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), fm); face.position.set(0, 0.38, 0.385); headG.add(face);
  // 短发: 头顶 + 后脑 + 鬓角 + 侧分刘海
  const top = B(0.92, 0.24, 0.84, hair, 0.1); top.position.set(0, 0.86, -0.01); headG.add(top);
  const back = B(0.9, 0.5, 0.18, hair, 0.06); back.position.set(0, 0.62, -0.33); headG.add(back);
  for (const sx of [-1, 1]) { const sd = B(0.08, 0.36, 0.5, hair, 0.03); sd.position.set(sx * 0.44, 0.66, -0.08); headG.add(sd); }
  for (const [x, w_, r, y] of [[-0.22, 0.46, 0.18, 0.74], [0.2, 0.42, -0.08, 0.77]]) { const b = B(w_, 0.15, 0.12, hairHi, 0.05); b.position.set(x, y, 0.38); b.rotation.z = r; headG.add(b); }
  const tuft = B(0.16, 0.12, 0.2, hair, 0.04); tuft.position.set(0.12, 1.0, 0.05); tuft.rotation.z = -0.4; headG.add(tuft);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, look: 0 };
  return {
    root, headG,
    // o: a(不透明度 0..1), walk, reach, hug, wave, headYaw/headPitch/headTilt, look
    update(t, o = {}) {
      const a = o.a ?? 1; root.visible = a > 0.01;
      mats.forEach(m => { m.transparent = true; m.opacity = a; m.depthWrite = a > 0.95; });
      const wk = o.walk || 0;
      root.position.y = 0.02 * Math.sin(t * 2.2 + 1) + wk * 0.05 * Math.abs(Math.sin(t * 7));
      st.blink = (t % 3.3) < 0.12; st.look = o.look ?? 0.5 * Math.sin(t * 0.6);
      drawBoyFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      legG.children.forEach((c, i) => { const side = i < 3 ? 1 : -1; c.position.z = (c.userData.z0 ??= c.position.z) + side * 0.18 * wk * Math.sin(t * 7); });
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.08 - 0.03 * Math.sin(t * 2.2));
      arms[1].rotation.set(0, 0, o.reach ? 1.2 + 0.06 * Math.sin(t * 4) : 0.08 + 0.03 * Math.sin(t * 2.2));
      const hg = o.hug || 0;
      if (hg) arms.forEach((p, i) => { const sx = i ? 1 : -1; p.rotation.x = -1.1 * hg; p.rotation.z = sx * 0.45 * hg; });
      if (wk && !hg && !o.wave) { arms[0].rotation.x = 0.4 * wk * Math.sin(t * 7); arms[1].rotation.x = -0.4 * wk * Math.sin(t * 7); }
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.12 * Math.sin(t * 0.7), (o.headTilt || 0) + 0.05 * Math.sin(t * 1.2));
    },
  };
}
