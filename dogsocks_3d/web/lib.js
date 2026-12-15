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
  g.strokeStyle = '#6b3a22'; g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, s.shock ? 70 : 80); g.quadraticCurveTo(ex, s.shock ? 60 : 72, ex + 22, s.shock ? 70 : 80); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makePerson() {
  const root = new THREE.Group();
  // 造型 E: 棕色长卷发 + 蓝色棒球帽 + 爱心大T + 牛仔短裤 + 白鞋粉鞋带
  const heartTee = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6fa3e0'; g.fillRect(0, 0, w, h);
    const r = rng(31);
    const ht = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0, 10);
      g.bezierCurveTo(-20, -4, -10, -18, 0, -8); g.bezierCurveTo(10, -18, 20, -4, 0, 10); g.fill(); g.restore(); };
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
      const x = gx * 85 + 30 + (gy % 2) * 40 + r() * 10, y = gy * 85 + 32 + r() * 18, c = (gx + gy) % 2 ? '#ff7fa0' : '#ffffff';
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) ht(x + dx, y + dy, 1.2, c);
    }
  });
  const tee = std('#ffffff', { map: heartTee }), teeHem = std('#4f86d6'), skin = std('#f4cdb4');
  const hair = std('#8a4f2c'), hairHi = std('#a3633a'), denim = std('#8fb6e6'), denimDk = std('#7aa3d8');
  const white = std('#ffffff'), pinkM = std('#ff7fa0'), capBlue = std('#2f6fd0'), capDk = std('#245cb3');
  const dress = tee, yellow = pinkM;
  // 腿 + 白鞋 (粉鞋带)
  const legP = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.17, 0.85, 0); root.add(lp); legP.push(lp);
    const l = box(0.19, 0.74, 0.21, skin, 0.06); l.position.set(0, -0.36, 0); lp.add(l);
    const sh = box(0.27, 0.16, 0.36, white, 0.05); sh.position.set(0, -0.77, 0.05); lp.add(sh);
    const lace = box(0.14, 0.03, 0.12, pinkM, 0.01); lace.position.set(0, -0.68, 0.12); lp.add(lace);
    const so = box(0.27, 0.035, 0.36, pinkM, 0.015); so.position.set(0, -0.845, 0.05); lp.add(so);
  }
  // 牛仔短裤 + 爱心大T
  const shorts = box(0.62, 0.3, 0.42, denim, 0.08); shorts.position.y = 1.0; root.add(shorts);
  for (const sx of [-1, 1]) { const leg = box(0.27, 0.14, 0.31, denim, 0.05); leg.position.set(sx * 0.17, 0.82, 0); root.add(leg);
    const cuff = box(0.28, 0.04, 0.32, denimDk, 0.02); cuff.position.set(sx * 0.17, 0.75, 0); root.add(cuff); }
  const torso = box(0.82, 0.86, 0.48, tee, 0.12); torso.position.y = 1.62; root.add(torso);
  const hem = box(0.84, 0.08, 0.5, teeHem, 0.04); hem.position.y = 1.2; root.add(hem);
  const neckline = box(0.36, 0.05, 0.06, teeHem, 0.02); neckline.position.set(0, 2.03, 0.24); root.add(neckline);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.1; root.add(neck);
  // 手臂: 短袖 + 手臂 + 手
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.5, 1.95, 0); root.add(piv);
    const sl = box(0.27, 0.32, 0.29, tee, 0.09); sl.position.y = -0.12; piv.add(sl);
    const a_ = box(0.16, 0.5, 0.18, skin, 0.06); a_.position.y = -0.5; piv.add(a_);
    const hnd = box(0.17, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.79; piv.add(hnd);
    arms.push(piv); hands.push(hnd);
  }
  // 头 + 脸贴图
  const headG = new THREE.Group(); headG.position.y = 2.16; root.add(headG);
  const h = box(0.9, 0.84, 0.78, skin, 0.1); h.position.y = 0.44; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.75), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.395); headG.add(face);
  // 头发: 头顶 + 斜刘海 + 后面长发 + 两边一节一节的卷发
  const top = box(0.98, 0.18, 0.86, hair, 0.08); top.position.y = 0.86; headG.add(top);
  const backH = box(0.98, 1.1, 0.2, hair, 0.08); backH.position.set(0, 0.36, -0.36); headG.add(backH);
  for (let i = 0; i < 3; i++) { const bg_ = box(0.3, 0.16, 0.1, i % 2 ? hairHi : hair, 0.05); bg_.position.set(-0.26 + i * 0.26, 0.76 - i * 0.03, 0.41); bg_.rotation.z = -0.12; headG.add(bg_); }
  const side = [];
  for (const sx of [-1, 1]) {
    const pt = new THREE.Group(); pt.position.set(sx * 0.5, 0.75, 0.05); headG.add(pt); side.push(pt);
    for (let k = 0; k < 6; k++) {   // 卷发: 左右交错的方块
      const c = box(0.2, 0.22, 0.22, k % 2 ? hairHi : hair, 0.07); c.position.set(sx * (0.02 + 0.05 * (k % 2)), -0.18 * k, -0.05 - 0.03 * (k % 2)); pt.add(c);
    }
    const bk = new THREE.Group(); bk.position.set(sx * 0.3, 0.0, -0.4); headG.add(bk);
    for (let k = 0; k < 5; k++) { const c = box(0.22, 0.22, 0.22, k % 2 ? hair : hairHi, 0.07); c.position.set(sx * 0.04 * (k % 2), -0.2 * k, 0); bk.add(c); }
  }
  // 蓝色棒球帽 (帽檐朝前, 正面白底粉色菱形标)
  const cap = new THREE.Group(); cap.position.set(0, 0.95, 0.0); headG.add(cap);
  const crown = box(1.0, 0.3, 0.9, capBlue, 0.12); crown.position.y = 0.08; cap.add(crown);
  const brim = box(0.9, 0.06, 0.42, capDk, 0.03); brim.position.set(0.0, -0.05, 0.58); cap.add(brim);
  const btn = box(0.1, 0.06, 0.1, capDk, 0.03); btn.position.y = 0.25; cap.add(btn);
  const patch = box(0.26, 0.18, 0.03, white, 0.03); patch.position.set(0, 0.1, 0.45); cap.add(patch);
  const dia = box(0.1, 0.1, 0.02, pinkM, 0.01); dia.rotation.z = Math.PI / 4; dia.position.set(0, 0.1, 0.47); cap.add(dia);
  const longHair = backH;
  const bowG = new THREE.Group(); headG.add(bowG);
  // 被风吹起的发丝
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.45, 0.08, hair, 0.03); s_.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  const _hv = new THREE.Vector3();
  return {
    root, arms, hands,
    // 手的世界坐标 (i: 0 左手 1 右手)
    hand(i, off = [0, -0.08, 0]) { _hv.set(...off); hands[i].updateWorldMatrix(true, false); return hands[i].localToWorld(_hv.clone()); },
    // o: wave, reach(侧举), reachF(右手前伸 0..1), bothF(双手前伸 0..1), kneel(0..1 蹲下), walk(0..1), shock, headYaw, headPitch, blow
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4) - 0.82 * (o.kneel || 0) + (o.walk ? 0.04 * Math.abs(Math.sin(t * 7)) : 0);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.z = o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4);
      arms[1].rotation.z = o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4);
      const w = o.walk || 0;
      arms[0].rotation.x = -1.3 * Math.max(o.bothF || 0, o.reachFL || 0) + 0.45 * w * Math.sin(t * 7) * (1 - (o.reachFL || 0));
      arms[1].rotation.x = -1.3 * Math.max(o.reachF || 0, o.bothF || 0) - 0.45 * w * Math.sin(t * 7) * (1 - Math.max(o.reachF || 0, o.bothF || 0));
      if (o.bothF) { arms[0].rotation.z = -0.25 * o.bothF; arms[1].rotation.z = 0.25 * o.bothF; }
      legP.forEach((l, i) => { l.rotation.x = 0.5 * w * Math.sin(t * 7 + i * Math.PI); });
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      bowG.rotation.z = 0.15 * Math.sin(t * 2);
      longHair.rotation.x = 0.02 * Math.sin(t * 1.7);
      side.forEach((s_, i) => { s_.rotation.z = (i ? 1 : -1) * 0.05 + (o.blow ? 0.4 : 0.06 + 0.1 * w) * Math.sin(t * (o.blow ? 13 : 1.8 + 6 * w) + i * 1.3); s_.rotation.x = 0.05 * Math.sin(t * 1.3 + i); });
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

// ------------------------------------------------------------------ 杏色方块狗 (大方头 + 方眼睛白高光 + 垂耳 + 奶油色嘴套; 身上是小骨头花纹)
export const DOG = { body: '#ecc08e', head: '#f0c898', ear: '#d99a62', cream: '#fbeee0', nose: '#3a2430', collar: '#4f86d6', tag: '#ff7fa0', scarf: '#6fa3e0' };

function drawDogFace(g, s) {
  const w = 520, h = 460; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(238,92,120,0.7)';
  for (const x of [34, 416]) { g.beginPath(); g.roundRect(x, 252, 70, 30, 8); g.fill(); }
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 168, lx = s.look * 12, ly = s.lookY * 8;
    // 眉毛
    g.fillStyle = '#b8703e';
    const brow = s.eyes === 'sad' ? 0.35 : s.eyes === 'half' ? 0.12 : -0.08;
    g.save(); g.translate(ex, ey - 96); g.rotate(sx * brow); g.fillRect(-40, -9, 80, 18); g.restore();
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 22; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 48, ey + 24); g.lineTo(ex, ey - 22); g.lineTo(ex + 48, ey + 24); g.stroke(); continue;
    }
    if (s.eyes === 'closed') { g.fillStyle = '#1b1218'; g.fillRect(ex - 52, ey + 10, 104, 16); continue; }
    const open = s.open, half = s.eyes === 'half' || s.eyes === 'sad';
    const eh = 128 * open, top = ey - 64 + (half ? 46 : 0) + (1 - open) * 60;
    const hh = half ? Math.max(4, eh - 46) : eh;
    if (hh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 54, ey - 4, 108, 14); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 54, top, 108, hh);
    if (open > 0.6) {
      g.fillStyle = '#ffffff';
      g.fillRect(ex - 38 + lx, top + 14 + ly, 36, Math.min(36, hh - 20));
      if (!half) { g.fillRect(ex + 12 + lx, top + 74 + ly, 22, 22); g.fillRect(ex - 16 + lx, top + 84 + ly, 12, 12); }
      if (s.shine > 0 && !half) { g.globalAlpha = s.shine; g.fillRect(ex + 26 + lx, top + 12, 9, 9); g.globalAlpha = 1; }
    }
    if (s.eyes === 'sad' && s.tear) { g.fillStyle = 'rgba(120,190,255,0.9)'; g.beginPath(); g.ellipse(ex + sx * 40, ey + 46 + 20 * s.tear, 9, 13, 0, 0, 7); g.fill(); }
  }
}
function drawDogMouth(g, s) {
  const w = 200, h = 130; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#7a3a3a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  if (s.mouth === 'open' || s.mouth === 'tongue') {
    g.fillStyle = '#7a2e3e'; g.beginPath(); g.roundRect(56, 62, 88, 48, 14); g.fill();
    g.fillStyle = '#ff7f9a'; g.beginPath(); g.roundRect(72, 82, 56, 28, 10); g.fill();
  } else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(66, 84); g.lineTo(134, 84); g.stroke(); }
  else if (s.mouth === 'frown') { g.beginPath(); g.moveTo(62, 96); g.quadraticCurveTo(100, 64, 138, 96); g.stroke(); }
  else { g.beginPath(); g.moveTo(100, 50); g.lineTo(100, 72); g.moveTo(58, 72); g.quadraticCurveTo(79, 96, 100, 72); g.quadraticCurveTo(121, 96, 142, 72); g.stroke(); }
}
const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.body; g.fillRect(0, 0, w, h);
  const r = rng(12);
  const bone = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.fillRect(-16, -5, 32, 10);
    for (const [bx, by] of [[-16, -6], [-16, 6], [16, -6], [16, 6]]) { g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); }
    g.restore();
  };
  const cols = ['#5f95dd', '#ff7fa0', '#fff7ee', '#5f95dd'];
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 50 + (gy % 2) * 30 + r() * 20, y = gy * 128 + 50 + r() * 30, a = (r() - 0.5) * 2;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, a, cols[(gx + gy * 2) % 4]);
  }
  g.fillStyle = 'rgba(255,240,220,0.5)';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 3, 0, 7); g.fill(); }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;

export function makeDog() {
  const root = new THREE.Group();
  const bodyMat = std('#ffffff', { map: boneTex }), headMat = std(DOG.head, { emissive: new THREE.Color(DOG.head), emissiveIntensity: 0.12 });
  const earMat = std(DOG.ear), cream = std(DOG.cream), noseMat = std(DOG.nose, { roughness: 0.35 }), legMat = std(DOG.body);
  // lean: 以后腿为支点前倾 (低头叼东西/玩耍鞠躬) 或后仰 (坐下)
  const lean = new THREE.Group(); lean.position.z = -1.0; root.add(lean);
  const bodyPivot = new THREE.Group(); bodyPivot.position.z = 1.0; lean.add(bodyPivot);
  const body = mesh(rbox(0.95, 0.78, 1.6, 0.1), bodyMat); body.position.set(0, 0.85, -0.45); bodyPivot.add(body);
  const belly = mesh(rbox(0.78, 0.2, 1.3, 0.08), cream); belly.position.set(0, 0.5, -0.4); bodyPivot.add(belly);
  const chest = mesh(rbox(0.6, 0.5, 0.12, 0.05), cream); chest.position.set(0, 0.82, 0.36); bodyPivot.add(chest);
  const legs = [];
  for (const [sx, z] of [[-1, 0.12], [1, 0.12], [-1, -1.0], [1, -1.0]]) {
    const p = new THREE.Group(); p.position.set(sx * 0.3, 0.62, z); bodyPivot.add(p);
    const l = mesh(rbox(0.26, 0.56, 0.28, 0.06), legMat); l.position.y = -0.28; p.add(l);
    const paw = mesh(rbox(0.3, 0.13, 0.36, 0.05), cream); paw.position.set(0, -0.56, 0.04); p.add(paw);
    legs.push(p);
  }
  // 尾巴 (一节一节)
  const tailBase = new THREE.Group(); tailBase.position.set(0, 1.12, -1.22); bodyPivot.add(tailBase);
  const tailSegs = []; { let p = tailBase;
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.17 : 0; const m = mesh(rbox(0.15 - i * 0.012, 0.22, 0.15 - i * 0.012, 0.05), i === 4 ? cream : legMat); m.position.y = 0.09; s.add(m); p.add(s); p = s; tailSegs.push(s); } }
  // 项圈
  const collar = mesh(rbox(0.84, 0.14, 0.7, 0.05), std(DOG.collar)); collar.position.set(0, 1.12, 0.18); bodyPivot.add(collar);
  // 紫色三角小围巾 (带爱心)
  const scarfTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = DOG.scarf; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff7fa0'; g.beginPath(); g.moveTo(128, 150); g.bezierCurveTo(70, 110, 90, 60, 128, 92); g.bezierCurveTo(166, 60, 186, 110, 128, 150); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; for (const [x, y] of [[60, 40], [200, 50], [150, 190]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  });
  const triG = new THREE.BufferGeometry();
  triG.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.5, 0.08], 3));
  triG.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); triG.computeVertexNormals();
  const scarf = mesh(triG, std('#ffffff', { map: scarfTex, side: THREE.DoubleSide })); scarf.position.set(0, 1.08, 0.55); scarf.rotation.x = -0.15; bodyPivot.add(scarf);

  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.15, 0.3); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.05, 0.92, 0.9, 0.09), headMat); head.position.set(0, 0.38, 0.12); headPivot.add(head);
  const faceTex = canvasTex(520, 460, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.88), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.575); headPivot.add(face);
  const snout = mesh(rbox(0.56, 0.36, 0.42, 0.08), cream); snout.position.set(0, 0.13, 0.72); headPivot.add(snout);
  const nose = mesh(rbox(0.22, 0.14, 0.1, 0.04), noseMat); nose.position.set(0, 0.27, 0.93); headPivot.add(nose);
  const noseHi = mesh(rbox(0.06, 0.03, 0.02, 0.01), std('#ffffff')); noseHi.position.set(-0.05, 0.31, 0.985); headPivot.add(noseHi);
  const mouthTex = canvasTex(200, 130, () => {});
  const mouthP = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouthP.position.set(0, 0.11, 0.932); headPivot.add(mouthP);
  const tongue = mesh(rbox(0.16, 0.22, 0.06, 0.03), std('#ff7f9a')); tongue.position.set(0, -0.08, 0.9); headPivot.add(tongue);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.52, 0.74, 0.1); headPivot.add(ep);
    const e = mesh(rbox(0.14, 0.64, 0.44, 0.06), earMat); e.position.set(sx * 0.03, -0.3, 0); ep.add(e);
    ears.push(ep);
  }
  const hold = new THREE.Group(); hold.position.set(0, -0.04, 0.86); headPivot.add(hold);
  { const capM = std('#2f6fd0'), capD = std('#245cb3');   // 同款蓝色棒球帽, 帽檐朝前
    const dc = new THREE.Group(); dc.position.set(0.0, 0.88, 0.1); dc.rotation.z = 0.08; headPivot.add(dc);
    const cr = mesh(rbox(0.86, 0.24, 0.8, 0.1), capM); cr.position.y = 0.06; dc.add(cr);
    const br = mesh(rbox(0.78, 0.05, 0.4, 0.02), capD); br.position.set(0, -0.04, 0.55); dc.add(br);
    const bt = mesh(rbox(0.1, 0.05, 0.1, 0.02), capD); bt.position.y = 0.2; dc.add(bt);
    const pa = mesh(rbox(0.22, 0.14, 0.03, 0.02), std('#ffffff')); pa.position.set(0, 0.08, 0.4); dc.add(pa);
    const di = mesh(rbox(0.08, 0.08, 0.02, 0.01), std('#ff7fa0')); di.rotation.z = Math.PI / 4; di.position.set(0, 0.08, 0.42); dc.add(di); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w', tear: 0 };
  const _v = new THREE.Vector3();
  return {
    root, lean, bodyPivot, headPivot, ears, legs, tailSegs, hold, tongue, st,
    mouth(off = [0, 0, 0]) { _v.set(...off); hold.updateWorldMatrix(true, false); return hold.localToWorld(_v.clone()); },
    // o: yaw/pitch/tilt, walk (0..1), run (0..1), wag (0..1+), ears (0..1 耷拉), flap, eyes, look, mouth, tongue,
    //    bow (0..1 前倾低头), sit (0..1), lie (0..1), hop, dropY, sniff (0..1)
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.015 * (1 + (o.tongue ? 1.5 : 0));
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const bow = o.bow || 0, sit = o.sit || 0, lie = o.lie || 0;
      lean.rotation.x = 0.36 * bow - 0.5 * sit;
      lean.position.y = -0.1 * bow - 0.12 * sit - 0.5 * lie;
      const sn = (o.sniff || 0) * 0.05 * Math.sin(t * 22);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sn + 0.5 * sit * 0.8 - 0.36 * bow * 0, (o.yaw || 0) + 0.1 * Math.sin(t * 1.1), (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      // 垂耳: 轻轻晃, 跑起来甩, 难过时贴紧
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const flap = (o.run || 0) * 0.45 * Math.sin(t * 16 + i) + (o.flap || 0) * 0.3 * Math.sin(t * 9 + i);
        ep.rotation.set(0.08 * Math.sin(t * 1.3 + i) + flap * 0.5, 0, sx * (0.12 + 0.2 * flick + Math.abs(flap) - 0.1 * (o.ears || 0)));
      });
      const sp = o.run ? 15 : 9, amp = Math.max(o.walk || 0, (o.run || 0) * 1.6);
      legs.forEach((l, i) => {
        const front = i < 2;
        let r = amp * 0.45 * Math.sin(t * sp + (i === 0 || i === 3 ? 0 : Math.PI));
        if (front) r += 0.5 * sit * 1.0 - 1.3 * lie - 0.2 * bow; else r += -1.25 * sit + 1.3 * lie;
        l.rotation.x = r;
      });
      // 尾巴: wag 越大摇得越快越开
      const wag = o.wag ?? 0.4;
      tailSegs.forEach((s, j) => {
        s.rotation.z = (0.12 + 0.35 * wag) * Math.sin(t * (4 + 10 * wag) - j * 0.5);
        s.rotation.x = j === 0 ? -0.5 + 0.3 * lie : -0.12;
      });
      const hop = o.hop || 0, run = o.run || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.35 + run * 0.12 * Math.abs(Math.sin(t * sp)) + (o.dropY || 0);
      tongue.visible = !!o.tongue;
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? (o.tongue ? 'open' : 'w'), shine: (t % 1.8) < 0.9 ? 1 : 0, tear: o.tear || 0 });
      st.open = 1;
      if ((st.eyes === 'normal' || st.eyes === 'half') && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawDogMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 道具
const sockTex = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff8fb1'; for (let y = 10; y < 90; y += 26) g.fillRect(0, y, w, 12);
  g.fillStyle = '#8fc8ff'; g.fillRect(0, 0, w, 6);
});
// 袜子: 原点在袜口, 袜筒往下 (-y), 袜底朝前 (+z)
export function makeSock(c1 = '#ffffff') {
  const g = new THREE.Group(), m = std(c1, { map: sockTex }), toe = std('#ff8fb1');
  const leg = mesh(rbox(0.17, 0.44, 0.13, 0.05), m); leg.position.y = -0.22; g.add(leg);
  const foot = mesh(rbox(0.17, 0.13, 0.34, 0.05), m); foot.position.set(0, -0.4, 0.12); g.add(foot);
  const tp = mesh(rbox(0.175, 0.135, 0.09, 0.045), toe); tp.position.set(0, -0.4, 0.27); g.add(tp);
  const hl = mesh(rbox(0.175, 0.1, 0.08, 0.04), toe); hl.position.set(0, -0.42, -0.02); g.add(hl);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export const sockMat = std('#ffffff', { map: sockTex });
export function makeSlipper(color = '#ff9ec0') {
  const g = new THREE.Group();
  const sole = box(0.26, 0.07, 0.62, '#ffffff', 0.03); g.add(sole);
  const top = box(0.28, 0.12, 0.3, color, 0.05); top.position.set(0, 0.08, 0.12); g.add(top);
  const pom = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#ffe36e')); pom.position.set(0, 0.16, 0.2); g.add(pom);
  return g;
}
export function makeSneaker(color = '#7fb6ec') {
  const g = new THREE.Group();
  const sole = box(0.3, 0.08, 0.66, '#ffffff', 0.03); sole.position.y = 0.04; g.add(sole);
  const up = box(0.28, 0.2, 0.5, color, 0.06); up.position.set(0, 0.18, -0.05); g.add(up);
  const toe = box(0.27, 0.12, 0.2, color, 0.05); toe.position.set(0, 0.13, 0.22); g.add(toe);
  for (let i = 0; i < 3; i++) { const l = box(0.2, 0.025, 0.04, '#ffffff', 0.01); l.position.set(0, 0.29 - i * 0.01, 0.0 + i * 0.08); g.add(l); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeTreat() {
  const g = new THREE.Group(), m = std('#e9a25a');
  const c = box(0.2, 0.07, 0.07, m, 0.03); g.add(c);
  for (const [x, y] of [[-0.1, -0.035], [-0.1, 0.035], [0.1, -0.035], [0.1, 0.035]]) { const s = mesh(new THREE.SphereGeometry(0.045, 10, 8), m); s.position.set(x, y, 0); g.add(s); }
  return g;
}
// 拔河绳 (同款造型): 黄色编织绳 + 一头黄色拉环 + 一头白色彩点小球, 每帧按两个端点沿曲线摆好
const ropeTex = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 3;
  for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 20, 0); g.lineTo(i * 20 + 32, h); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4;
  for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 20 + 9, 0); g.lineTo(i * 20 + 41, h); g.stroke(); }
});
const speckTex2 = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  const r = rng(44), cols = ['#ff5d73', '#4f9ef0', '#ffd23a', '#3fb07a', '#2a2a2a'];
  for (let i = 0; i < 90; i++) { g.fillStyle = cols[i % 5]; g.fillRect(r() * w, r() * h, 4 + r() * 4, 4 + r() * 4); }
});
export function makeRope(n = 16) {
  const g = new THREE.Group(), m = std('#ffffff', { map: ropeTex, roughness: 0.9 });
  const segs = [];
  for (let i = 0; i < n; i++) { const s = mesh(rbox(0.11, 0.11, 0.14, 0.045), m); g.add(s); segs.push(s); }
  const loop = mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 24), m); g.add(loop);                       // 拉环 (主人这头)
  const tipL = mesh(rbox(0.06, 0.06, 0.1, 0.02), std('#2a2230')); g.add(tipL);
  const ball = mesh(new THREE.SphereGeometry(0.15, 24, 16), std('#ffffff', { map: speckTex2, roughness: 0.6 })); g.add(ball);   // 彩点小球 (狗这头)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3();
  return {
    root: g,
    // p0 (主人/拉环端), p1 (狗/小球端) 世界坐标; sag 下垂, wig 抖动
    set(p0, p1, sag = 0.2, t = 0, wig = 0) {
      a.copy(p0); b.copy(p1); mid.addVectors(a, b).multiplyScalar(0.5); mid.y -= sag;
      const at = (u, out) => { const k = 1 - u; out.set(k * k * a.x + 2 * k * u * mid.x + u * u * b.x, k * k * a.y + 2 * k * u * mid.y + u * u * b.y, k * k * a.z + 2 * k * u * mid.z + u * u * b.z);
        out.y += wig * Math.sin(t * 14 + u * 9) * Math.sin(Math.PI * u); return out; };
      segs.forEach((s, i) => { const u = (i + 0.5) / n; at(u, p); at(Math.min(1, u + 0.02), q); s.position.copy(p); s.lookAt(q); s.rotateZ(u * 6); });
      at(0, p); at(0.03, q); d.subVectors(p, q).normalize();
      loop.position.copy(p).addScaledVector(d, 0.12); loop.lookAt(q); loop.rotateY(Math.PI / 2);
      tipL.position.copy(p); tipL.lookAt(q);
      at(1, p); at(0.97, q); d.subVectors(p, q).normalize();
      ball.position.copy(p).addScaledVector(d, 0.16); ball.rotation.set(t * 0.5, t * 0.8, 0);
    },
  };
}
