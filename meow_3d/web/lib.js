// 共享工具 + 3D 粉色方块猫 + 女生(我) + 妈妈. 《假如妈妈每天多问你一句》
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


// ------------------------------------------------------------------ 人物脸: 女生(我) / 妈妈 共用画法, 表情可切换
// expr: smile | annoyed | roll | shout | sad | guilty | happy | shock ; talk: 0..1 张嘴
const SKIN = '#f7d3bd';
const BROW = { soft: [-8, 3], smile: [0, 0], annoyed: [12, -2], roll: [4, -2], shout: [16, -4], sad: [-14, 6], guilty: [-11, 4], happy: [-4, -4], shock: [-12, -12] };
function drawHumanFace(g, s, st) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 560); g.setTransform(2, 0, 0, 2, 0, 0);   // 2 倍分辨率, 特写也清楚
  const e = s.expr || 'smile';
  g.fillStyle = st.blush;
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  const closedUp = e === 'happy', squeeze = e === 'shout';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140, k = st.k * (e === 'shock' ? 1.15 : 1);
    g.strokeStyle = '#2b1820'; g.lineCap = 'round';
    if (closedUp) {   // ^ ^ 笑眼
      g.lineWidth = 8; g.beginPath(); g.arc(ex, ey + 10, 24 * k, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      if (st.glasses) { g.lineWidth = 3; g.beginPath(); g.moveTo(ex + sx * 34, ey + 14); g.lineTo(ex + sx * 44, ey + 20); g.stroke(); }
    } else if (squeeze) {   // > <
      g.lineWidth = 8; g.beginPath(); g.moveTo(ex - sx * 22, ey - 18); g.lineTo(ex + sx * 18, ey); g.lineTo(ex - sx * 22, ey + 18); g.stroke();
    } else if (s.blink) {
      g.lineWidth = 7; g.beginPath(); g.arc(ex, ey - 6, 26 * k, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else {
      const rx = 30 * k, ry = 38 * k, lx = (s.look || 0) * 6, ly = (s.lookY || 0) * 10;
      const lid = e === 'annoyed' ? 0.45 : e === 'roll' ? 0.3 : e === 'sad' || e === 'guilty' ? 0.25 : e === 'soft' ? 0.12 : 0;
      g.save(); g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 7); g.clip();
      g.fillStyle = '#ffffff'; g.fillRect(ex - rx, ey - ry, rx * 2, ry * 2);
      g.fillStyle = st.iris; g.beginPath(); g.ellipse(ex + lx, ey + 4 + ly, 24 * k, 32 * k, 0, 0, 7); g.fill();
      const pr = e === 'shock' ? 0.6 : 1;
      g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6 + ly, 14 * k * pr, 19 * k * pr, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(ex - 9 * k + lx, ey - 10 * k + ly, 9 * k, 11 * k, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 10 * k + lx, ey + 18 * k + ly, 4.5 * k, 0, 7); g.fill();
      if (lid > 0) { g.fillStyle = SKIN; g.fillRect(ex - rx - 2, ey - ry - 2, rx * 2 + 4, lid * ry * 2 + 2); }
      g.restore();
      g.strokeStyle = '#2b1820'; g.lineWidth = 7;
      if (lid > 0) { const yy = ey - ry + lid * ry * 2; g.beginPath(); g.moveTo(ex - rx, yy + (e === 'sad' || e === 'guilty' ? -sx * 4 : 0)); g.lineTo(ex + rx, yy + (e === 'sad' || e === 'guilty' ? sx * 4 : 0)); g.stroke(); }
      else { g.beginPath(); g.ellipse(ex, ey, rx + 1, ry + 1, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
      if (st.lashes) {
        g.lineWidth = 5; const top = ey - ry + lid * ry * 2;
        g.beginPath(); g.moveTo(ex + sx * 26 * k, top + 10); g.lineTo(ex + sx * 40 * k, top - 2); g.stroke();
        g.beginPath(); g.moveTo(ex + sx * 30 * k, top + 20); g.lineTo(ex + sx * 44 * k, top + 14); g.stroke();
      }
    }
    if (st.glasses) {   // 妈妈的眼镜
      g.strokeStyle = '#c0786a'; g.lineWidth = 5;
      g.beginPath(); g.roundRect(ex - 44, ey - 40, 88, 80, 22); g.stroke();
    }
    // 眉毛 [内侧下压, 外侧] -> 外端/内端高度
    const [dIn, dOut] = BROW[e] || BROW.smile;
    g.strokeStyle = st.brow; g.lineWidth = 6;
    const by = 76, ox = ex + sx * 24, ix = ex - sx * 22;
    g.beginPath(); g.moveTo(ox, by + dOut * 0.4 + 4); g.quadraticCurveTo(ex, by - 8 + (dIn + dOut) * 0.3, ix, by + dIn); g.stroke();
  }
  if (st.glasses) { g.strokeStyle = '#c0786a'; g.lineWidth = 5; g.beginPath(); g.moveTo(139, 132); g.quadraticCurveTo(150, 124, 161, 132); g.stroke(); }
  // 嘴
  const tk = s.talk || 0;
  g.lineCap = 'round';
  const openMouth = (rx, ry, y) => {
    g.fillStyle = '#b8445f'; g.beginPath(); g.ellipse(150, y, rx, ry, 0, 0, 7); g.fill();
    if (ry > 9) { g.fillStyle = '#f2899c'; g.beginPath(); g.ellipse(150, y + ry * 0.45, rx * 0.6, ry * 0.4, 0, 0, 7); g.fill(); }
  };
  if (e === 'shout') {
    g.fillStyle = '#9c3550'; g.beginPath(); g.roundRect(122, 204, 56, 44, 16); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(130, 206, 40, 8);
    g.fillStyle = '#f2899c'; g.beginPath(); g.ellipse(150, 238, 16, 7, 0, 0, 7); g.fill();
  } else if (e === 'happy') {
    g.fillStyle = '#b8445f'; g.beginPath(); g.moveTo(124, 206); g.quadraticCurveTo(150, 254, 176, 206); g.closePath(); g.fill();
    g.fillStyle = '#f2899c'; g.beginPath(); g.ellipse(150, 228, 12, 6, 0, 0, 7); g.fill();
  } else if (e === 'shock') openMouth(13, 17, 226);
  else if (tk > 0.05) openMouth(14 + tk * 3, 4 + tk * 13, 220);
  else if (e === 'soft') { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.moveTo(136, 222); g.quadraticCurveTo(150, 228, 164, 222); g.stroke(); }
  else if (e === 'annoyed' || e === 'roll') { g.strokeStyle = '#c24f69'; g.lineWidth = 7; g.beginPath(); g.moveTo(134, 224); g.quadraticCurveTo(150, 216, 166, 226); g.stroke(); }
  else if (e === 'sad' || e === 'guilty') {
    g.strokeStyle = '#c24f69'; g.lineWidth = 7; g.beginPath();
    if (e === 'sad') g.arc(150, 240, 18, 1.2 * Math.PI, 1.8 * Math.PI);
    else { g.moveTo(134, 226); g.lineTo(142, 220); g.lineTo(150, 226); g.lineTo(158, 220); g.lineTo(166, 226); }
    g.stroke();
  } else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
const GIRL_STYLE = { iris: '#7a4a3a', k: 1, lashes: true, glasses: false, brow: '#6b4134', blush: 'rgba(246,128,150,0.55)' };
const MOM_STYLE = { iris: '#4b2c22', k: 0.82, lashes: false, glasses: true, brow: '#4a2f28', blush: 'rgba(240,120,120,0.4)' };

// 四肢 + 头的通用骨架
function rig(root, { legCol, shoeCol, sleeveCol, skin, armX = 0.48, shoulderY = 2.12, sleeveLen = 0.28 }) {
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 0.86, 0); root.add(piv);
    const l = box(0.2, 0.8, 0.22, legCol, 0.06); l.position.y = -0.4; piv.add(l);
    const sh = box(0.26, 0.14, 0.34, shoeCol, 0.05); sh.position.set(0, -0.79, 0.05); piv.add(sh);
    legs.push(piv);
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * armX, shoulderY, 0); root.add(piv);
    const sl = box(0.28, sleeveLen, 0.3, sleeveCol, 0.1); sl.position.y = -0.08 - (sleeveLen - 0.28) / 2; piv.add(sl);
    const a = box(0.16, 0.62, 0.18, skin, 0.06); a.position.y = -0.48; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const hd = box(0.84, 0.8, 0.76, skin, 0.1); hd.position.y = 0.42; headG.add(hd);
  const faceTex = canvasTex(600, 560, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.8 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  return { legs, arms, headG, faceTex };
}
// 手臂姿势 [左 x, 左 z, 右 x, 右 z]
function armPose(t, o) {
  let p = [0, -0.1 - 0.03 * Math.sin(t * 2.4), 0, 0.1 + 0.03 * Math.sin(t * 2.4)];
  if (o.wave) { p[0] = 0; p[1] = -2.5 + 0.35 * Math.sin(t * 8); }
  if (o.reach) { p[2] = -1.2 + 0.06 * Math.sin(t * 5); p[3] = 0.05; }
  if (o.hold) { p = [-1.15, 0.12, -1.15, -0.12]; p[0] += 0.04 * Math.sin(t * 4); p[2] += 0.04 * Math.sin(t * 4); }
  if (o.point) { p[2] = -1.75 + 0.15 * Math.sin(t * 9); p[3] = -0.1; }
  if (o.phone) { p[2] = -1.1; p[3] = -0.3; }
  if (o.dismiss) { p[2] = -0.6; p[3] = 0.9 + 0.5 * Math.sin(t * 14); }
  if (o.ears) { p = [-0.25, -3.3 + 0.04 * Math.sin(t * 9), -0.25, 3.3 - 0.04 * Math.sin(t * 9)]; }
  if (o.fists) { p = [-0.3, -0.35 + 0.05 * Math.sin(t * 20), -0.3, 0.35 - 0.05 * Math.sin(t * 20)]; }
  if (o.hug) { p = [-1.25, 0.35, -1.25, -0.35]; }
  if (o.pat) { p[2] = -1.25 + 0.12 * Math.sin(t * 7); p[3] = -0.15; }
  if (o.armL) { p[0] = o.armL[0]; p[1] = o.armL[1]; }
  if (o.armR) { p[2] = o.armR[0]; p[3] = o.armR[1]; }
  return p;
}
function animRig(r, t, o, face, style, phase) {
  const p = armPose(t, o);
  r.arms[0].rotation.set(p[0], 0, p[1]); r.arms[1].rotation.set(p[2], 0, p[3]);
  r.legs.forEach((l, i) => { l.rotation.x = (o.sit ? -1.5 : 0) + (o.walk || 0) * 0.55 * Math.sin(t * 9 + i * Math.PI); });
  const shake = o.shake ? 0.35 * Math.sin(t * 22) : 0;
  r.headG.rotation.set((o.pitch || 0) + 0.03 * Math.sin(t * 1.7 + phase), (o.headYaw ?? 0.12 * Math.sin(t * 0.8 + phase)) + shake, (o.tilt || 0) + 0.06 * Math.sin(t * 1.1 + phase));
  const ex = o.expr || 'smile';
  face.expr = ex; face.look = o.look ?? 0.6 * Math.sin(t * 0.7 + phase); face.lookY = o.lookY || 0;
  face.blink = o.sleep || (!['happy', 'shout', 'shock'].includes(ex) && ((t + phase) % 2.9) < 0.12);
  face.talk = o.talk ? 0.5 + 0.5 * Math.sin(t * 17) : 0;
  drawHumanFace(r.faceTex.userData.g, face, style); r.faceTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 女生(我): 棕色长发 + 齐刘海 + 粉色蝴蝶结 + 青绿连衣裙
export function makePerson() {
  const root = new THREE.Group();
  // 粉色波点连衣裙: 两层荷叶裙摆 + 白色蕾丝花边 + 小圆领 + 胸前蝴蝶结 + 腰间缎带, 白袜子 + 玛丽珍鞋
  const dots = (bg, dot, rep) => { const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = dot;
    for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]].slice(0, 2)) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return std('#ffffff', { map: t }); };
  const dress = dots('#ff7fae', '#ffffff', [3, 2]), dressTop = dots('#ff7fae', '#ffffff', [2, 2]), ruffle = std('#ffb3d0'), dressDk = std('#f0558f');
  const skin = std(SKIN), hair = std('#6b4134'), hairHi = std('#85533f');
  const white = std('#ffffff'), bow = std('#ff4f8b'), lace = std('#fffaf5');
  const r = rig(root, { legCol: skin, shoeCol: '#ff4f8b', sleeveCol: dressTop, skin });
  r.legs.forEach(l => { const sock = box(0.23, 0.26, 0.25, white, 0.06); sock.position.y = -0.62; l.add(sock);
    const strap = box(0.27, 0.04, 0.12, std('#ff4f8b'), 0.01); strap.position.set(0, -0.69, 0.1); l.add(strap); });
  r.arms.forEach(a => { const cuff = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 12), lace); cuff.position.y = -0.24; a.add(cuff); });
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.66, 0.5, 16, 1), dress); skirt.position.y = 1.3; root.add(skirt);
  const tier = mesh(new THREE.CylinderGeometry(0.64, 0.8, 0.32, 16, 1), ruffle); tier.position.y = 0.92; root.add(tier);
  const hem = mesh(new THREE.TorusGeometry(0.8, 0.035, 6, 32), lace); hem.rotation.x = Math.PI / 2; hem.position.y = 0.76; root.add(hem);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const sc = mesh(new THREE.SphereGeometry(0.06, 8, 6), lace); sc.scale.y = 0.7; sc.position.set(0.81 * Math.sin(a), 0.73, 0.81 * Math.cos(a)); root.add(sc); }
  const trim = mesh(new THREE.TorusGeometry(0.655, 0.025, 6, 32), lace); trim.rotation.x = Math.PI / 2; trim.position.y = 1.06; root.add(trim);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 16, 1), dressDk); belt.position.y = 1.56; root.add(belt);
  const waistBow = new THREE.Group(); waistBow.position.set(0.22, 1.56, 0.4); root.add(waistBow);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.08, 0.16, 4), dressDk); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.07; waistBow.add(w); }
  for (const sx of [-1, 1]) { const tl = box(0.05, 0.22, 0.03, dressDk, 0.01); tl.position.set(sx * 0.04, -0.12, 0); tl.rotation.z = sx * 0.25; waistBow.add(tl); }
  const torso = box(0.78, 0.62, 0.46, dressTop, 0.12); torso.position.y = 1.9; root.add(torso);
  for (const sx of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 16, 1, false, 0, Math.PI), lace); c.rotation.set(Math.PI / 2, 0, sx > 0 ? Math.PI : 0); c.position.set(sx * 0.12, 2.18, 0.235); root.add(c); }
  const chestBow = new THREE.Group(); chestBow.position.set(0, 2.08, 0.26); root.add(chestBow);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.07, 0.14, 4), bow); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.06; chestBow.add(w); }
  chestBow.add(box(0.05, 0.05, 0.05, bow, 0.015));
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const headG = r.headG;
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(b); }
  const side = [];
  for (const sx of [-1, 1]) { const s = box(0.14, 0.95, 0.56, hair, 0.06); s.position.set(sx * 0.48, 0.38, -0.04); headG.add(s); side.push(s); }
  const longHair = box(0.94, 1.35, 0.24, hair, 0.08); longHair.position.set(0, 0.22, -0.38); headG.add(longHair);
  const tip = box(0.8, 0.2, 0.22, hairHi, 0.08); tip.position.set(0, -0.48, -0.38); headG.add(tip);
  const bowG = new THREE.Group(); bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; headG.add(bowG);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.16, 0.3, 4), bow); w.rotation.z = sx * Math.PI / 2; w.position.x = sx * 0.14; bowG.add(w); }
  bowG.add(box(0.1, 0.1, 0.1, white, 0.03));
  // 耳机
  const phones = new THREE.Group(); headG.add(phones);
  const cup = std('#ffffff'), band = std('#ff8fb4');
  for (const sx of [-1, 1]) { const c = box(0.16, 0.3, 0.3, cup, 0.07); c.position.set(sx * 0.57, 0.45, 0.02); phones.add(c); const c2 = box(0.06, 0.22, 0.22, band, 0.03); c2.position.set(sx * 0.66, 0.45, 0.02); phones.add(c2); const s = box(0.08, 0.5, 0.1, band, 0.03); s.position.set(sx * 0.56, 0.82, 0.02); s.rotation.z = sx * 0.35; phones.add(s); }
  const bandTop = box(0.6, 0.08, 0.1, band, 0.03); bandTop.position.set(0, 1.02, 0.02); phones.add(bandTop);
  // 手机 (右手前方) / 包 (右手)
  const phone = new THREE.Group(); phone.position.set(0.23, 1.86, 0.74); phone.rotation.x = -0.7; root.add(phone);
  phone.add(box(0.15, 0.26, 0.035, '#ff9fbf', 0.02));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22), new THREE.MeshBasicMaterial({ color: '#cfe9ff' })); scr.position.z = -0.019; scr.rotation.y = Math.PI; phone.add(scr);
  const bag = new THREE.Group(); bag.position.set(0.62, 1.05, 0.05); root.add(bag);
  bag.add(box(0.42, 0.34, 0.16, '#f6c453', 0.06)); const flap = box(0.43, 0.12, 0.17, '#e8a93a', 0.04); flap.position.y = 0.12; bag.add(flap);
  const strap = box(0.04, 0.5, 0.04, '#e8a93a', 0.01); strap.position.set(-0.08, 0.38, 0); strap.rotation.z = 0.35; bag.add(strap);
  const strands = [];
  for (let i = 0; i < 5; i++) { const s = box(0.08, 0.45, 0.08, hair, 0.03); s.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s); strands.push(s); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scr.castShadow = false;
  const face = {};
  return {
    root, headG,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = (o.y || 0) + 0.02 * Math.sin(t * 2.4) + (o.hop ? 0.25 * Math.abs(Math.sin(t * 5)) : 0);
      const sc = o.scale || 0.97;   // 小时候的我: scale ≈ 0.58
      root.scale.set(sc, sc * (1 + 0.008 * Math.sin(t * 2.4)), sc);
      animRig(r, t, o, face, GIRL_STYLE, 0);
      phones.visible = !!o.headphones; phone.visible = !!o.phone; bag.visible = !!o.bag;
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + (o.blow ? 0.35 + 0.1 * Math.sin(t * 12) : 0);
      side.forEach((s, i) => { s.rotation.z = (o.blow ? 0.4 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
      strands.forEach((s, i) => { s.visible = !!o.blow; s.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 妈妈: 盘发 + 短发 + 眼镜, 珊瑚色毛衣 + 奶白围裙
export function makeMom() {
  const root = new THREE.Group();
  const sweater = std('#ef8a74'), skin = std(SKIN), hair = std('#4a2f28'), hairHi = std('#634034'), apron = std('#fff4e4');
  const r = rig(root, { legCol: '#8c7bb8', shoeCol: '#f6c453', sleeveCol: sweater, skin, sleeveLen: 0.5 });
  const hips = box(0.6, 0.32, 0.42, '#8c7bb8', 0.08); hips.position.y = 0.98; root.add(hips);
  const torso = box(0.86, 1.08, 0.5, sweater, 0.14); torso.position.y = 1.66; root.add(torso);
  const ap = box(0.62, 0.95, 0.05, apron, 0.03); ap.position.set(0, 1.42, 0.26); root.add(ap);
  const bib = box(0.42, 0.34, 0.05, apron, 0.03); bib.position.set(0, 1.98, 0.26); root.add(bib);
  for (const sx of [-1, 1]) { const s = box(0.06, 0.3, 0.05, apron, 0.02); s.position.set(sx * 0.17, 2.18, 0.24); root.add(s); }
  const pocket = box(0.26, 0.2, 0.03, '#ff9fbf', 0.03); pocket.position.set(0, 1.3, 0.3); root.add(pocket);
  const heartP = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: heartTex, transparent: true }));
  heartP.position.set(0, 1.31, 0.32); root.add(heartP);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const headG = r.headG;
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  // 侧分刘海
  for (let i = 0; i < 3; i++) { const b = box(0.36 - i * 0.06, 0.16, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.22 + i * 0.28, 0.76 - i * 0.02, 0.4); b.rotation.z = -0.25; headG.add(b); }
  for (const sx of [-1, 1]) { const s = box(0.14, 0.62, 0.6, hair, 0.06); s.position.set(sx * 0.48, 0.55, -0.04); headG.add(s); }
  const backH = box(0.94, 0.72, 0.22, hair, 0.08); backH.position.set(0, 0.5, -0.38); headG.add(backH);
  const bun = new THREE.Group(); bun.position.set(0, 0.98, -0.34); headG.add(bun);
  const bunM = box(0.42, 0.38, 0.38, hairHi, 0.16); bunM.position.y = 0.12; bun.add(bunM);
  const tie = box(0.46, 0.08, 0.42, '#ff7aa6', 0.03); bun.add(tie);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // 道具: 一碗饭 (右手) / 围巾 (双手)
  const bowl = new THREE.Group(); bowl.position.set(0.5, 1.92, 0.82); root.add(bowl);
  const bw = mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 24), std('#ffffff')); bowl.add(bw);
  const rim = mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 24), std('#7fb6ec')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; bowl.add(rim);
  const rice = mesh(new THREE.SphereGeometry(0.17, 16, 10), std('#fffaf0')); rice.scale.y = 0.45; rice.position.y = 0.08; bowl.add(rice);
  const scarfTex = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#ff6f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let x = 10; x < w; x += 40) g.fillRect(x, 0, 12, h); });
  const scarfM = std('#ffffff', { map: scarfTex });
  const scarf = new THREE.Group(); scarf.position.set(0, 1.78, 0.84); root.add(scarf);
  const sc1 = mesh(rbox(1.05, 0.2, 0.08, 0.03), scarfM); scarf.add(sc1);
  for (const sx of [-1, 1]) { const e = mesh(rbox(0.2, 0.5, 0.07, 0.03), scarfM); e.position.set(sx * 0.42, -0.3, 0.02); scarf.add(e); }
  const face = {};
  return {
    root, headG, bowl, scarf,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.2 + 1) + (o.hop ? 0.2 * Math.abs(Math.sin(t * 5)) : 0);
      root.scale.set(1.02, 1.02 * (1 + 0.008 * Math.sin(t * 2.2 + 1)), 1.02);
      animRig(r, t, o, face, MOM_STYLE, 1.3);
      bowl.visible = !!o.bowl; scarf.visible = !!o.scarf;
      scarf.rotation.z = 0.05 * Math.sin(t * 4);
      bun.rotation.z = 0.05 * Math.sin(t * 2.6);
    },
  };
}
