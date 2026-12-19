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


// ------------------------------------------------------------------ 人物: 女生 (妈妈) / 外婆 — 表情 + 眼泪 + 手肘关节
// 脸贴图 600x560 (坐标按 300x280 设计, 放大 2 倍画, 特写也清楚)
export function drawPersonFace(g, s) {
  const S = 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 560); g.setTransform(S, 0, 0, S, 0, 0);
  const elder = s.elder, male = s.male, m = s.mood || 'smile', k0 = elder ? 0.78 : male ? 0.82 : 1;
  const red = clamp(s.red || 0);
  // 腮红 (哭的时候更红)
  g.fillStyle = male ? `rgba(225,120,110,${m === 'angry' ? 0.6 : 0.25})` : `rgba(240,110,135,${0.45 + 0.3 * red})`;
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 192, 30, 15, 0, 0, 7); g.fill(); }
  if (elder) {   // 皱纹: 眼角鱼尾纹 + 法令纹
    g.strokeStyle = 'rgba(150,95,85,0.55)'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (const [ex, sx] of [[95, -1], [205, 1]]) for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(ex + sx * 36, 138 + i * 9); g.lineTo(ex + sx * 50, 132 + i * 13); g.stroke();
    }
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(150 + sx * 42, 205, 26, sx < 0 ? 0.6 * Math.PI : 0.1 * Math.PI, sx < 0 ? 0.9 * Math.PI : 0.4 * Math.PI); g.stroke(); }
  }
  const brow = { smile: 0, sad: 1, cry: 1.3, fake: 0.7, sleep: 0.2, hum: 0.5, shock: -0.6, angry: 0, pain: 1.4, tired: 0.6 }[m] ?? 0;
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    // 眼眶红
    if (red > 0) { g.fillStyle = `rgba(235,105,125,${0.35 * red})`; g.beginPath(); g.ellipse(ex, ey + 8, 40 * k0, 46 * k0, 0, 0, 7); g.fill(); }
    if (m === 'pain') {   // 疼: 眼睛挤成 > <
      g.strokeStyle = '#3a2230'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - sx * 24, ey - 18); g.lineTo(ex + sx * 18, ey); g.lineTo(ex - sx * 24, ey + 18); g.stroke();
    }
    const closed = s.blink || m === 'sleep' || m === 'cry' || m === 'hum';
    if (m === 'pain') {} else if (closed) {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      if (m === 'cry') {   // 紧闭: 弯向上的线 + 挤出的皱
        g.beginPath(); g.arc(ex, ey + 22, 26 * k0, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(ex - sx * 30, ey + 16); g.lineTo(ex - sx * 40, ey + 8); g.stroke();
      } else { g.beginPath(); g.arc(ex, ey - 6, 26 * k0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    } else {
      const k = (m === 'shock' ? 1.15 : 1) * k0, lx = s.look * 5, ly = (s.lookY || 0) * 6;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
      g.fillStyle = elder ? '#5a3b30' : '#7a4a3a'; g.beginPath(); g.ellipse(ex + lx, ey + 4 + ly, 24 * k, 32 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6 + ly, 14 * k, 19 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(ex - 9 * k + lx, ey - 10 + ly, 9 * k, 11 * k, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 10 * k + lx, ey + 18 + ly, 4.5 * k, 0, 7); g.fill();
      const wet = Math.max(m === 'fake' || m === 'sad' ? 0.6 : 0, clamp(s.tears || 0));
      if (wet > 0) {   // 含泪: 下眼睑一汪水光 + 额外高光
        g.fillStyle = `rgba(190,225,255,${0.75 * wet})`; g.beginPath(); g.ellipse(ex, ey + 30 * k, 27 * k, 9 * k, 0, 0, Math.PI); g.fill();
        g.fillStyle = `rgba(255,255,255,${0.9 * wet})`; g.beginPath(); g.arc(ex - 14 * k + lx, ey + 8 + ly, 5 * k, 0, 7); g.fill();
        g.beginPath(); g.arc(ex + 12 * k + lx, ey - 4 + ly, 3.5 * k, 0, 7); g.fill();
      }
      // 难过时上眼皮压下来一点
      const lid = m === 'sad' || m === 'tired' ? 14 : m === 'fake' ? 6 : 0;
      if (lid) { g.fillStyle = elder ? '#f3cdb4' : '#f7d3bd'; g.fillRect(ex - 34 * k, ey - 42 * k, 68 * k, lid + 6); }
      g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.ellipse(ex, ey + lid * 0.5, 31 * k, 39 * k - lid * 0.5, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      if (!elder && !male) {
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(ex + sx * 26, ey - 28 + lid); g.lineTo(ex + sx * 40, ey - 40 + lid); g.stroke();
        g.beginPath(); g.moveTo(ex + sx * 30, ey - 18 + lid); g.lineTo(ex + sx * 44, ey - 24 + lid); g.stroke();
      }
    }
    // 眉毛: brow>0 时内侧上扬 (难过), <0 吃惊整体抬高
    g.strokeStyle = elder ? '#8d8086' : male ? '#2b1820' : '#6b4134'; g.lineWidth = male ? 11 : 6; g.lineCap = 'round';
    if (m === 'angry') { g.beginPath(); g.moveTo(ex - sx * 8, 92); g.lineTo(ex + sx * 30, 70); g.stroke(); continue; }
    const by = brow < 0 ? 68 : 80, inner = -sx * 22, outer = sx * 22;
    g.beginPath(); g.moveTo(ex + inner, by - Math.max(0, brow) * 14 + Math.min(0, brow) * 10);
    g.quadraticCurveTo(ex, by - 8 - Math.max(0, brow) * 4, ex + outer, by + Math.max(0, brow) * 4); g.stroke();
  }
  // 眼泪: 从眼角流到下巴, 一滴一滴往下走
  const tr = clamp(s.tears || 0);
  if (tr > 0) {
    for (const [ex, sx] of [[95, -1], [205, 1]]) {
      const x0 = ex + sx * 8, y0 = 172, len = 95 * tr;
      g.strokeStyle = `rgba(170,215,255,${0.85})`; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 - sx * 6, y0 + len * 0.5, x0 - sx * 2, y0 + len); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x0 - 2, y0 + 4); g.quadraticCurveTo(x0 - sx * 6 - 2, y0 + len * 0.5, x0 - sx * 2 - 2, y0 + len - 4); g.stroke();
      const u = ((s.t || 0) * 0.9 + (sx > 0 ? 0.45 : 0)) % 1, dy = y0 + len + u * 60;   // 水珠
      if (tr > 0.5 && dy < 278) {
        g.fillStyle = `rgba(170,215,255,${1 - u})`; g.beginPath(); g.moveTo(x0 - sx * 2, dy - 12); g.quadraticCurveTo(x0 - sx * 2 + 9, dy + 4, x0 - sx * 2, dy + 8); g.quadraticCurveTo(x0 - sx * 2 - 9, dy + 4, x0 - sx * 2, dy - 12); g.fill();
      }
    }
  }
  if (elder && s.glasses !== false) {   // 老花镜
    g.strokeStyle = '#8a3a4a'; g.lineWidth = 4;
    for (const ex of [95, 205]) { g.beginPath(); g.roundRect(ex - 40, 106, 80, 72, 22); g.stroke(); }
    g.beginPath(); g.moveTo(135, 132); g.quadraticCurveTo(150, 124, 165, 132); g.stroke();
  }
  if (s.sweat > 0) {   // 额头的汗珠
    for (const [x, y, r] of [[60, 70, 9], [236, 86, 8], [150, 46, 7]]) { g.fillStyle = `rgba(185,225,255,${0.9 * s.sweat})`; g.beginPath(); g.moveTo(x, y - r * 1.6); g.quadraticCurveTo(x + r, y, x, y + r); g.quadraticCurveTo(x - r, y, x, y - r * 1.6); g.fill(); }
  }
  // 嘴
  g.lineCap = 'round';
  if (m === 'angry') {   // 吼: 张大的方嘴 + 牙
    const o = 4 * Math.sin((s.t || 0) * 16);
    g.fillStyle = '#7a2a3a'; g.beginPath(); g.roundRect(118, 206 - o, 64, 38 + 2 * o, 10); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(124, 208 - o, 52, 8);
  } else if (m === 'shock') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (m === 'pain') {   // 咬牙喊疼
    const o = 3 * Math.sin((s.t || 0) * 9);
    g.fillStyle = '#9a3a52'; g.beginPath(); g.roundRect(126, 212 - o, 48, 26 + o, 12); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(132, 214 - o, 36, 6);
  }
  else if (m === 'cry') {   // 张开的哭嘴, 嘴角往下
    g.fillStyle = '#b5445e'; g.beginPath(); g.moveTo(124, 236); g.quadraticCurveTo(150, 200, 176, 236); g.quadraticCurveTo(150, 226, 124, 236); g.fill();
    g.strokeStyle = '#b5445e'; g.lineWidth = 6; g.beginPath(); g.moveTo(124, 236); g.quadraticCurveTo(150, 204 + 3 * Math.sin((s.t || 0) * 18), 176, 236); g.stroke();
  } else if (m === 'hum') {   // 闭着眼哼歌: 小小的圆嘴一开一合
    const o = 1 + 0.35 * Math.sin((s.t || 0) * 5.5); g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 8, 7 * o, 0, 0, 7); g.fill();
  } else if (m === 'sad' || m === 'sleep') {
    g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 236, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  } else if (m === 'fake') {   // 勉强的笑, 嘴角微微发抖
    g.strokeStyle = '#d2556f'; g.lineWidth = 6; const w = 1.5 * Math.sin((s.t || 0) * 23);
    g.beginPath(); g.moveTo(132, 212 + w); g.quadraticCurveTo(150, 226, 168, 212 - w); g.stroke();
  } else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// 手臂姿势: [肩前后 x, 往里收, 手肘弯]
export const POSE = {
  idle: [0, -0.1, -0.15], wave: [0, -2.5, -0.3], reach: [-1.25, 0.15, -0.2],
  hug: [-1.35, 0.55, -0.9], phone: [-0.55, 0.35, -1.35], wipe: [-0.75, 0.55, -2.15], knee: [-0.35, 0.3, -0.2], point: [-1.45, 0.25, 0], fist: [-0.9, 0.2, -1.6], cover: [-0.85, 0.42, -2.0],
  pull: [-0.25, -0.05, -0.1], tap: [-1.0, 0.25, -0.6], back: [-1.15, 0.7, -0.85],
};
export const mixPose = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// 女儿的衣服: 樱花粉碎花 (白色五瓣小花 + 天空蓝小爱心), 用户给的参考图配色
const SAKURA = { pink: '#ffc4da', cream: '#fff4e4', sky: '#86bdf0', lemon: '#ffd95a', rose: '#f2768f' };
const floralTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = SAKURA.pink; g.fillRect(0, 0, w, h);
  const flower = (x, y, r) => {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.4, a, 0, 7); g.fill(); }
    g.fillStyle = SAKURA.lemon; g.beginPath(); g.arc(x, y, r * 0.32, 0, 7); g.fill();
  };
  const heart = (x, y, r) => { g.fillStyle = SAKURA.sky; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.5, y - r * 1.2, x, y - r * 0.35);
    g.bezierCurveTo(x + r * 0.5, y - r * 1.2, x + r * 1.4, y - r * 0.2, x, y + r); g.fill(); };
  const r = rng(12);
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 30 + (gy % 2) * 40 + r() * 10, y = gy * 85 + 30 + r() * 12;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { flower(x + dx, y + dy, 15); heart(x + 40 + dx, y + 38 + dy, 6); }
  }
});
floralTex.wrapS = floralTex.wrapT = THREE.RepeatWrapping; floralTex.repeat.set(1.4, 1.4);

export function makePerson(opt = {}) {
  const elder = !!opt.elder, male = !!opt.male, girl = !elder && !male;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const C = elder
    ? { dress: '#b65a78', dressDk: '#8f3f5d', skirt: '#6a4a72', skin: '#f3cdb4', hair: '#b7b0b6', hairHi: '#d2ccd0', shoe: '#5a3e52', bow: '#e04a5e' }
    : { dress: '#f47c7c', dressDk: '#d85f66', skirt: '#f47c7c', skin: '#f7d3bd', hair: '#6b4134', hairHi: '#85533f', shoe: SAKURA.rose, bow: '#ff7aa6' };
  if (male) Object.assign(C, { dress: '#56607a', dressDk: '#3d4256', skin: '#f1c7a8', hair: '#2b2228', hairHi: '#3a2e34', shoe: '#2b2228' });
  if (opt.coat) Object.assign(C, { dress: opt.coat, dressDk: opt.coatDk || opt.coat, skirt: opt.skirt || opt.coat });
  if (opt.hair) Object.assign(C, { hair: opt.hair, hairHi: opt.hairHi || opt.hair });
  if (opt.bow) C.bow = opt.bow;
  const dress = girl && !opt.coat ? std('#ffffff', { map: floralTex, emissive: '#ffffff', emissiveMap: floralTex, emissiveIntensity: 0.22 }) : std(C.dress), dressDk = std(C.dressDk), skirtM = std(C.skirt), skin = std(C.skin), hair = std(C.hair), hairHi = std(C.hairHi);
  const white = std('#ffffff'), shoe = std(C.shoe), bow = std(C.bow);
  // 腿 (髋关节可转, 会走路)
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.17, 0.86, 0); body.add(hip);
    const legM = male || opt.pants ? dressDk : skin;
    const th = box(male ? 0.26 : 0.2, 0.44, male ? 0.28 : 0.22, legM, 0.06); th.position.y = -0.2; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -0.4; hip.add(knee); hip.userData.knee = knee;   // 膝盖: 坐下时小腿垂下来
    const l = box(male ? 0.26 : 0.2, 0.42, male ? 0.28 : 0.22, legM, 0.06); l.position.y = -0.19; knee.add(l);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.39, 0.05); knee.add(sh);
    if (girl && !opt.pants) { const sock = box(0.23, 0.12, 0.25, SAKURA.cream, 0.05); sock.position.y = -0.26; knee.add(sock); }
    legs.push(hip);
  }
  const upper = new THREE.Group(); upper.position.y = 1.0; body.add(upper);   // 上半身 (弯腰 / 抽泣时抖)
  const U = (o, y) => { o.position.y = y - 1.0; upper.add(o); return o; };
  if (male) {
    const hips = box(0.66, 0.5, 0.44, dressDk, 0.1); U(hips, 1.2);
    const tie = box(0.1, 0.5, 0.04, '#c8323f', 0.02); tie.position.z = 0.24; U(tie, 1.92);
  } else if (elder) {
    const skirt = mesh(new THREE.CylinderGeometry(0.46, 0.6, 0.95, 8, 1), skirtM); skirt.rotation.y = Math.PI / 8; U(skirt, 1.08);
    const apron = box(0.62, 0.9, 0.04, '#f6e9cf', 0.03); apron.position.z = 0.52; U(apron, 1.2);
    apron.position.z = 0.5;
    const pocket = box(0.3, 0.2, 0.03, '#f2b8c6', 0.03); pocket.position.z = 0.53; U(pocket, 1.08);
  } else {
    const skirt = box(0.84, 0.66, 0.58, dress, 0.1); U(skirt, 1.22);
    const hem = box(0.9, 0.1, 0.62, SAKURA.cream, 0.04); U(hem, 0.86);
  }
  if (girl) {   // 天空蓝腰带 + 右前方的蝴蝶结 (带两条飘带)
    U(box(0.84, 0.17, 0.52, SAKURA.sky, 0.05), 1.62);
    const bw = new THREE.Group(); bw.position.set(0.2, 0, 0.28); U(bw, 1.62);
    for (const sx of [-1, 1]) { const l = mesh(new THREE.ConeGeometry(0.1, 0.2, 4), std(SAKURA.sky)); l.rotation.z = sx * Math.PI / 2; l.position.x = sx * 0.1; bw.add(l);
      const t = box(0.06, 0.2, 0.03, SAKURA.sky, 0.02); t.position.set(sx * 0.05, -0.14, 0); t.rotation.z = sx * 0.3; bw.add(t); }
    bw.add(box(0.08, 0.08, 0.06, '#6aa8e6', 0.02));
  } else {
    const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; U(belt, 1.56);
  }
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); U(torso, 1.9);
  if (elder) { for (let i = 0; i < 3; i++) { const b = box(0.06, 0.06, 0.03, '#f6e9cf', 0.02); b.position.z = 0.235; U(b, 2.08 - i * 0.16); } }
  if (girl) for (const sx of [-1, 1]) { const c = box(0.08, 0.5, 0.04, SAKURA.cream, 0.02); c.position.set(sx * 0.1, 0, 0.235); c.rotation.z = -sx * 0.42; U(c, 1.98); }
  else for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 0, 0.23); c.rotation.z = -sx * 0.35; U(c, 2.18); }
  U(box(0.18, 0.14, 0.16, skin, 0.04), 2.25);
  // 手臂: 肩 → 上臂 → 手肘 → 前臂 + 手
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 0, 0); U(piv, 2.12);
    const sl = box(0.3, 0.34, 0.32, dress, 0.1); sl.position.y = -0.1; piv.add(sl);
    if (girl) { const cuff = box(0.31, 0.05, 0.33, SAKURA.cream, 0.02); cuff.position.y = -0.27; piv.add(cuff); }
    const a = box(0.16, 0.36, 0.18, elder ? dress : skin, 0.06); a.position.y = -0.24; piv.add(a);
    const elbow = new THREE.Group(); elbow.position.y = -0.4; piv.add(elbow);
    const fa = box(0.15, 0.34, 0.17, skin, 0.06); fa.position.y = -0.15; elbow.add(fa);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.4; elbow.add(hnd);
    const hp = new THREE.Group(); hp.position.y = -0.42; elbow.add(hp); hands.push(hp);
    arms.push({ piv, elbow, sx });
  }
  // 头
  const headG = new THREE.Group(); U(headG, 2.3);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(600, 560, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  const side = []; let longHair = null, bowG = null; const strands = [];
  if (male) {   // 老板: 短发
    const fr = box(0.92, 0.2, 0.14, hair, 0.05); fr.position.set(0, 0.78, 0.36); headG.add(fr);
    for (const sx of [-1, 1]) { const s_ = box(0.1, 0.4, 0.6, hair, 0.04); s_.position.set(sx * 0.46, 0.66, -0.05); headG.add(s_); side.push(s_); }
    const bk = box(0.9, 0.55, 0.12, hair, 0.05); bk.position.set(0, 0.64, -0.38); headG.add(bk);
  } else if (elder) {   // 外婆: 侧分短刘海 + 脑后发髻 + 红发簪
    for (let i = 0; i < 3; i++) { const b = box(0.32, 0.16, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.28 + i * 0.27, 0.75 + i * 0.02, 0.4); b.rotation.z = -0.25; headG.add(b); }
    for (const sx of [-1, 1]) { const s_ = box(0.12, 0.55, 0.6, hair, 0.05); s_.position.set(sx * 0.47, 0.6, -0.04); headG.add(s_); side.push(s_); }
    const back_ = box(0.9, 0.7, 0.18, hair, 0.08); back_.position.set(0, 0.6, -0.4); headG.add(back_);
    const bun = mesh(new THREE.SphereGeometry(0.24, 20, 14), hair); bun.position.set(0, 0.86, -0.56); headG.add(bun);
    const pin = box(0.5, 0.05, 0.05, C.bow, 0.02); pin.position.set(0.05, 0.92, -0.6); pin.rotation.z = 0.4; headG.add(pin);
  } else {
    for (let i = 0; i < 4; i++) { const bg_ = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(bg_); }
    for (const sx of [-1, 1]) { const s_ = box(0.14, 0.95, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.38, -0.04); headG.add(s_); side.push(s_); }
    longHair = box(0.94, 1.35, 0.24, hair, 0.08); longHair.position.set(0, 0.22, -0.38); headG.add(longHair);
    const tip = box(0.8, 0.2, 0.22, hairHi, 0.08); tip.position.set(0, -0.68, 0); longHair.add(tip);
    bowG = new THREE.Group(); bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; headG.add(bowG);
    for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; bowG.add(w_); }
    bowG.add(box(0.08, 0.08, 0.08, bow, 0.02));
    for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.45, 0.08, hair, 0.03); s_.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  }
  if (elder) root.scale.set(1.04, 0.92, 1.04);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, mood: 'smile', look: 0, lookY: 0, tears: 0, red: 0, elder, male, t: 0, glasses: !opt.noGlasses };
  return {
    root, hands, headG, upper, face, body,
    // o: mood, tears, red, look, lookY, armL/armR ([x,in,elbow]), headYaw/Pitch/Tilt, sob, lean, walk, blow
    update(t, o = {}) {
      root.visible = true;
      const sob = o.sob || 0;
      body.position.y = 0.02 * Math.sin(t * 2.4);
      upper.rotation.x = (o.lean || 0) + sob * 0.05 * Math.abs(Math.sin(t * 7.5));
      upper.position.y = 1.0 + sob * 0.025 * Math.abs(Math.sin(t * 7.5));
      upper.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      const per = 3.3 + (elder ? 0.7 : 0);
      Object.assign(st, { mood: o.mood || 'smile', tears: o.tears || 0, red: o.red || 0, sweat: o.sweat || 0, pale: o.pale || 0, t, look: o.look ?? 0.5 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = (t % per) < 0.13 && st.mood !== 'shock' && !o.noBlink;
      drawPersonFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const L = o.armL || (o.wave ? POSE.wave : POSE.idle), R = o.armR || (o.reach ? POSE.reach : POSE.idle);
      [L, R].forEach((p, i) => {
        const a = arms[i], idle = 0.03 * Math.sin(t * 2.4) + (o.wave && i === 0 ? 0.35 * Math.sin(t * 8) : 0);
        a.piv.rotation.set(p[0], 0, -a.sx * (p[1] + idle)); a.elbow.rotation.x = p[2];
      });
      const sit = o.sit || 0;
      legs.forEach((l, i) => { const w = (o.walk || 0) * 0.45 * Math.sin(t * 7 + i * Math.PI);
        l.rotation.x = w - 1.5 * sit; l.userData.knee.rotation.x = 1.5 * sit + (o.walk ? 0.35 * Math.max(0, -Math.sin(t * 7 + i * Math.PI)) : 0); });
      body.position.y -= 0.4 * sit;
      if (o.walk) body.position.y += 0.03 * Math.abs(Math.sin(t * 7));
      headG.rotation.set((o.headPitch || 0) + sob * 0.06 * Math.sin(t * 7.5), o.headYaw ?? 0.12 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.05 * Math.sin(t * 1.1));
      if (bowG) bowG.rotation.y = 0.15 * Math.sin(t * 3);
      if (longHair) longHair.rotation.x = 0.04 * Math.sin(t * 1.7) - (o.headPitch || 0) * 0.6 + (o.blow ? 0.35 + 0.1 * Math.sin(t * 12) : 0);
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.4 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 外婆家的小狗 (用户参考图: 奶油杏方头, 焦糖垂耳, 白嘴套 + 粉舌头, 骨头花纹, 粉色三角巾)
const DOG = { fur: '#f3cf9c', ear: '#d9a066', paw: '#fff6ea', nose: '#5a3324', tongue: '#f2768f', scarf: '#f7b6cf' };
const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
  const bone = (x, y, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(-16, -4, 32, 8);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.arc(sx * 17, sy * 5, 6, 0, 7); g.fill(); } g.restore(); };
  const r = rng(31);
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 40 + (gy % 2) * 30, y = gy * 85 + 40 + r() * 10, a = (r() - 0.5) * 2;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, a, (gx + gy) % 2 ? '#ffffff' : '#86bdf0');
  }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;
function drawDogFace(g, s) {
  g.clearRect(0, 0, 400, 340);
  g.fillStyle = 'rgba(240,120,140,0.6)'; for (const x of [70, 330]) { g.beginPath(); g.ellipse(x, 215, 34, 16, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(200,140,80,0.55)'; for (const x of [130, 270]) { g.beginPath(); g.ellipse(x, 70, 14, 9, 0, 0, 7); g.fill(); }   // 小眉毛点
  g.strokeStyle = '#2b1820'; g.fillStyle = '#2b1820'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const ex of [125, 275]) {
    const ey = 150;
    if (s.eyes === 'happy') { g.beginPath(); g.moveTo(ex - 34, ey + 16); g.lineTo(ex, ey - 16); g.lineTo(ex + 34, ey + 16); g.stroke(); continue; }
    if (s.blink) { g.beginPath(); g.moveTo(ex - 30, ey); g.lineTo(ex + 30, ey); g.stroke(); continue; }
    g.beginPath(); g.roundRect(ex - 26, ey - 30 + (s.sad ? 10 : 0), 52, 60 - (s.sad ? 10 : 0), 16); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(ex - 14 + s.look * 8, ey - 20 + (s.sad ? 10 : 0), 18, 18, 5); g.fill(); g.fillStyle = '#2b1820';
    if (s.sad) { g.lineWidth = 8; g.beginPath(); g.moveTo(ex - 30, ey - 46); g.lineTo(ex + 22, ey - 58 + (ex < 200 ? 0 : 24)); g.stroke(); g.lineWidth = 14; }
  }
}
export function makeDog() {
  const root = new THREE.Group(), bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const fur = std(DOG.fur), furB = std('#ffffff', { map: boneTex }), ear = std(DOG.ear), paw = std(DOG.paw);
  const body = mesh(rbox(0.9, 0.78, 1.25, 0.1), furB); body.position.set(0, 0.68, -0.45); bodyPivot.add(body);
  const legs = [];
  for (const [x, z] of [[-0.28, 0.0], [0.28, 0.0], [-0.28, -0.85], [0.28, -0.85]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.42, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.24, 0.36, 0.26, 0.05), fur); l.position.y = -0.18; piv.add(l);
    const p = mesh(rbox(0.27, 0.12, 0.3, 0.05), paw); p.position.set(0, -0.37, 0.02); piv.add(p);
    legs.push(piv);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -1.05); bodyPivot.add(tail);
  const tm = mesh(rbox(0.14, 0.38, 0.14, 0.06), std(DOG.ear)); tm.position.y = 0.17; tail.add(tm);
  // 三角巾
  const scarfTex = canvasTex(128, 128, (g) => { g.fillStyle = DOG.scarf; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.ellipse(64 + Math.cos(a) * 12, 40 + Math.sin(a) * 12, 10, 7, a, 0, 7); g.fill(); }
    g.fillStyle = '#ffd95a'; g.beginPath(); g.arc(64, 40, 6, 0, 7); g.fill();
    g.beginPath(); g.moveTo(64, 96); g.bezierCurveTo(46, 82, 52, 68, 64, 76); g.bezierCurveTo(76, 68, 82, 82, 64, 96); g.fill(); });
  const tri = new THREE.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, -0.55); tri.closePath();
  const scarf = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ map: scarfTex, side: THREE.DoubleSide, roughness: 0.8 }));
  scarf.geometry.computeBoundingBox(); { const uv = scarf.geometry.attributes.uv, pos = scarf.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i) + 1); }
  scarf.position.set(0, 1.02, 0.24); scarf.rotation.x = -0.12; bodyPivot.add(scarf);
  const knot = mesh(rbox(0.94, 0.1, 0.06, 0.03), std(DOG.scarf)); knot.position.set(0, 1.03, 0.2); bodyPivot.add(knot);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.0, 0.15); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.12, 0.92, 0.9, 0.1), fur); head.position.set(0, 0.42, 0.1); headPivot.add(head);
  const faceTex = canvasTex(400, 340, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.9), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.42, 0.556); headPivot.add(face);
  const muzzle = mesh(rbox(0.5, 0.3, 0.24, 0.08), paw); muzzle.position.set(0, 0.16, 0.62); headPivot.add(muzzle);
  const nose = mesh(rbox(0.18, 0.12, 0.08, 0.04), std(DOG.nose)); nose.position.set(0, 0.26, 0.74); headPivot.add(nose);
  const tongue = mesh(rbox(0.14, 0.2, 0.05, 0.04), std(DOG.tongue)); tongue.position.set(0.05, -0.02, 0.7); headPivot.add(tongue);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.58, 0.78, 0.1); headPivot.add(ep);
    const e = mesh(rbox(0.16, 0.5, 0.42, 0.06), ear); e.position.y = -0.22; ep.add(e); ears.push(ep);
  }
  const tuft = mesh(rbox(0.1, 0.24, 0.1, 0.04), ear); tuft.position.set(0.05, 0.95, 0.05); tuft.rotation.z = -0.2; headPivot.add(tuft);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', blink: false, sad: false, look: 0 };
  return {
    root, headPivot, bodyPivot, legs,
    // o: eyes ('normal'|'happy'), sad, yaw/pitch/tilt, wag (摇尾巴快慢), walk, hop, sit, look
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.015; bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 2.1), (o.yaw || 0) + 0.1 * Math.sin(t * 1.2), (o.tilt || 0) + 0.06 * Math.sin(t * 1.7));
      const wag = o.wag ?? 1;
      tail.rotation.set(-0.3, 0, wag * 0.6 * Math.sin(t * (6 + 8 * wag)));
      ears.forEach((ep, i) => { const sx = i ? 1 : -1; ep.rotation.set(0.1 * Math.sin(t * 2 + i), 0, sx * ((o.sad ? 0.05 : 0.25) + 0.08 * Math.sin(t * 3 + i) + (o.hop ? 0.3 * Math.abs(Math.sin(t * 5)) : 0))); });
      tongue.visible = !o.sad; tongue.scale.y = 1 + 0.15 * Math.sin(t * 9);
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.55 * Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      const sit = o.sit || 0;   // 坐下: 后半身下沉
      bodyPivot.rotation.x = -0.35 * sit; legs[2].rotation.x += 1.1 * sit; legs[3].rotation.x += 1.1 * sit;
      bodyPivot.position.y = (o.hop ? 0.3 * Math.abs(Math.sin(t * Math.PI * 1.8)) : 0) + 0.12 * sit;
      Object.assign(st, { eyes: o.eyes || 'normal', sad: !!o.sad, look: o.look || 0 });
      st.blink = st.eyes === 'normal' && (t % 3.1) < 0.12;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}
