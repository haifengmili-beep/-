// 共享工具 + 浅粉色 3D 方块猫 (小鱼花纹) + 体素风女生 (按用户给的参考图) + 小幽灵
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

const vb = (w, h, d, c) => box(w, h, d, c, 0.015);   // 硬边方块 (体素风)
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
  if (s.cry) {   // 眼泪
    g.fillStyle = 'rgba(110,190,255,0.95)'; const k = (s.t * 1.6) % 1;
    for (const ex of [150, 370]) { g.fillRect(ex + 40, 262 + k * 120, 20, 28); g.fillRect(ex + 44, 262, 12, 70); }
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
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0, cry: !!o.cry, t });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}

// ------------------------------------------------------------------ 主人: 体素风女生 (按用户给的图: 大方头、棕色双马尾、粉色发绳、粉色连衣裙两层裙摆)
function drawGirlFace(g, s) {
  const w = 320, h = 284; g.clearRect(0, 0, w, h);
  if (s.red > 0) { g.fillStyle = `rgba(240,60,70,${0.5 * s.red})`; g.fillRect(6, 60, 308, 220); }
  g.fillStyle = '#f57f9a'; g.fillRect(14, 172, 64, 24); g.fillRect(242, 172, 64, 24);   // 腮红
  const ink = '#2e1a14';
  for (const [ex, sx] of [[90, -1], [230, 1]]) {   // ex = 眼睛中心
    const ey = 128;
    g.fillStyle = ink;
    if (s.ko) { for (let i = -3; i <= 3; i++) { g.fillRect(ex + i * 9 - 5, ey + i * 9 - 5, 11, 11); g.fillRect(ex - i * 9 - 5, ey + i * 9 - 5, 11, 11); } continue; }
    if (s.happy) { for (let i = -3; i <= 3; i++) g.fillRect(ex + i * 10 - 6, ey - 12 + Math.abs(i) * 9, 12, 12); continue; }
    if (s.blink) { g.fillRect(ex - 40, ey + 4, 80, 12); g.fillRect(ex + sx * 36, ey - 4, 12, 10); continue; }
    // 粗睫毛线 (外侧上翘)
    g.fillRect(ex - 44, ey - 46, 88, 13); g.fillRect(sx > 0 ? ex + 36 : ex - 52, ey - 58, 16, 16);
    const k = s.shock ? 0.75 : 1;
    g.fillRect(ex - 36, ey - 34, 72, 74);                                     // 黑眼眶
    g.fillStyle = '#8a4f2e'; g.fillRect(ex - 28, ey + 4, 56 * k + (1 - k) * 28, 30);   // 棕色虹膜
    g.fillStyle = '#ffffff';
    g.fillRect(ex + 2 + s.look * 4, ey - 26, 22, 22);                         // 大高光
    g.fillRect(ex - 26 + s.look * 4, ey + 20, 10, 10);                        // 小高光
  }
  if (s.ko) { g.fillStyle = '#c0405a'; for (let i = 0; i < 5; i++) g.fillRect(132 + i * 12, 206 + (i % 2) * 8, 12, 8); }
  else if (s.shock) { g.fillStyle = '#9a2f48'; g.fillRect(146, 196, 28, 34); }
  else if (s.happy) { g.fillStyle = '#c0405a'; g.fillRect(138, 196, 44, 20); g.fillStyle = '#ff8fa8'; g.fillRect(146, 206, 28, 10); }
  else { g.fillStyle = '#c0405a'; g.fillRect(144, 198, 32, 18); g.fillStyle = '#ff8fa8'; g.fillRect(150, 208, 20, 8); }
}

const PEPPER = std('#e8333f', { roughness: 0.4 });
export function makePerson() {
  const root = new THREE.Group();
  const skin = std('#f9dcc4'), hair = std('#7a4a30'), hairDk = std('#4f2c1d'), rose = std('#d07a92'), white = std('#fffaf2');
  const skirtA = std('#ffb3c8'), skirtB = std('#ff8fb0'), shoe = std('#ff85a6'), sock = std('#ece6e2'), tie = std('#e86a90');
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.15, 0.74, 0); root.add(piv);
    const l = vb(0.2, 0.42, 0.22, skin); l.position.y = -0.24; piv.add(l);
    const so = vb(0.24, 0.14, 0.26, sock); so.position.y = -0.5; piv.add(so);
    const sh = vb(0.26, 0.16, 0.32, shoe); sh.position.set(0, -0.65, 0.03); piv.add(sh);
    legs.push(piv);
  }
  const hem = vb(0.88, 0.06, 0.66, white); hem.position.y = 0.77; root.add(hem);
  const skB = vb(0.84, 0.28, 0.62, skirtB); skB.position.y = 0.94; root.add(skB);
  const skA = vb(0.72, 0.24, 0.54, skirtA); skA.position.y = 1.2; root.add(skA);
  const torso = vb(0.62, 0.42, 0.4, rose); torso.position.y = 1.5; root.add(torso);
  const collar = vb(0.34, 0.07, 0.05, white); collar.position.set(0, 1.68, 0.2); root.add(collar);
  const cbow = new THREE.Group(); cbow.position.set(0, 1.59, 0.21); root.add(cbow);
  for (const sx of [-1, 1]) { const b = vb(0.11, 0.09, 0.04, std('#a83a62')); b.position.x = sx * 0.07; cbow.add(b); }
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.4, 1.66, 0); root.add(piv);
    const sl = vb(0.2, 0.2, 0.24, rose); sl.position.y = -0.06; piv.add(sl);
    const a = vb(0.14, 0.38, 0.16, skin); a.position.y = -0.32; piv.add(a);
    const hnd = vb(0.16, 0.13, 0.18, skin); hnd.position.y = -0.55; piv.add(hnd);
    arms.push(piv);
  }
  const umbrella = new THREE.Group(); arms[1].add(umbrella); let can;
  { const st_ = vb(0.05, 0.75, 0.05, std('#7a5a8a')); st_.position.y = -0.95; umbrella.add(st_);
    can = mesh(new THREE.ConeGeometry(0.85, 0.4, 4, 1), std('#ff8fb8', { side: THREE.DoubleSide, flatShading: true })); can.rotation.set(Math.PI, Math.PI / 4, 0); can.position.y = -1.45; umbrella.add(can);
    const tp = vb(0.08, 0.12, 0.08, '#ffe14a'); tp.position.y = -1.68; umbrella.add(tp); }
  const pepper = new THREE.Group(); pepper.position.set(0, -0.64, 0.1); arms[1].add(pepper);
  { const b = mesh(new THREE.ConeGeometry(0.13, 0.55, 4), PEPPER); b.rotation.x = Math.PI; b.position.y = -0.18; pepper.add(b);
    const s_ = vb(0.1, 0.12, 0.1, '#4fae5a'); s_.position.y = 0.12; pepper.add(s_); }
  { const nk = vb(0.18, 0.1, 0.16, skin); nk.position.y = 1.74; root.add(nk); }
  const headG = new THREE.Group(); headG.position.y = 1.76; root.add(headG);
  const hd = vb(1.1, 0.98, 0.95, skin); hd.position.y = 0.49; headG.add(hd);
  const faceTex = canvasTex(320, 284, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.92), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.45, 0.48); headG.add(face);
  // 头发: 头顶 + 锯齿刘海 + 两侧 + 双马尾 + 后脑
  const cap = vb(1.2, 0.32, 1.04, hair); cap.position.y = 1.0; headG.add(cap);
  const bangs = vb(1.06, 0.1, 0.08, hair); bangs.position.set(0, 0.86, 0.5); headG.add(bangs);
  [[-0.32, 0.2, 0.14], [-0.08, 0.16, 0.1], [0.12, 0.2, 0.16], [0.34, 0.18, 0.12]].forEach(([x, w_, h_]) => { const b = vb(w_, h_, 0.08, hair); b.position.set(x, 0.81 - h_ / 2, 0.5); headG.add(b); });
  const sides = [];
  for (const sx of [-1, 1]) {
    const sd = vb(0.18, 0.86, 0.72, hair); sd.position.set(sx * 0.62, 0.55, -0.04); headG.add(sd);
    const tail = new THREE.Group(); tail.position.set(sx * 0.66, 0.15, 0); headG.add(tail);   // 双马尾 (可晃)
    const t1 = vb(0.26, 0.52, 0.34, hair); t1.position.y = -0.24; tail.add(t1);
    const t2 = vb(0.24, 0.18, 0.3, hairDk); t2.position.y = -0.58; tail.add(t2);
    const tieG = new THREE.Group(); tieG.position.set(sx * 0.32, 0.75, 0.05); headG.add(tieG);   // 粉色发绳
    for (const [x, y, z] of [[0, 0, 0], [0, 0.12, 0], [sx * 0.08, 0.06, 0.06], [0, -0.12, 0], [0, 0.06, -0.08]]) { const c = vb(0.12, 0.12, 0.12, tie); c.position.set(x + sx * 0.36, y, z); tieG.add(c); }
    sides.push(tail);
  }
  const backH = vb(1.12, 1.0, 0.16, hair); backH.position.set(0, 0.5, -0.52); headG.add(backH);
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = vb(0.08, 0.4, 0.08, hair); s_.position.set(-0.3 + i * 0.15, 1.15, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, ko: false, happy: false, red: 0 };
  return {
    root, headG, canopy: can,
    // o: wave, reach, hug, armsUp, eat, umbrella, walk, ko, happy, shock, red, blow, headYaw
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.ko = !!o.ko; st.happy = !!o.happy && !o.ko; st.red = o.red || 0;
      st.blink = (t % 2.9) < 0.12 && !o.shock && !o.ko; st.shock = !!o.shock && !o.ko; st.look = 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      let l = [-0.1 - 0.03 * Math.sin(t * 2.4), 0], r = [0.1 + 0.03 * Math.sin(t * 2.4), 0];
      if (o.wave) l = [-2.5 + 0.35 * Math.sin(t * 8), 0];
      if (o.reach) r = [1.25 + 0.1 * Math.sin(t * 6), 0];
      if (o.armsUp) { l = [-2.7 + 0.2 * Math.sin(t * 9), 0]; r = [2.7 - 0.2 * Math.sin(t * 9), 0]; }
      if (o.umbrella) r = [2.9, 0];
      if (o.eat) r = [-0.25, -2.25 + 0.12 * Math.sin(t * 14)];
      if (o.hug) { l = [0.4, -1.2]; r = [-0.4, -1.2]; }
      if (o.ko) { l = [-1.3, 0]; r = [1.3, 0]; }
      arms[0].rotation.set(l[1], 0, l[0]); arms[1].rotation.set(r[1], 0, r[0]);
      umbrella.visible = !!o.umbrella; pepper.visible = !!o.eat;
      const wk = o.walk || 0;
      legs.forEach((lg, i) => { lg.rotation.x = wk * 0.55 * Math.sin(t * 10 + i * Math.PI) + (o.ko ? (i ? 0.2 : -0.2) : 0); });
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1) + (o.ko ? 0.3 : 0));
      sides.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.5 : 0.06) * Math.sin(t * (o.blow ? 13 : 2.2) + i * 1.3) + (i ? -1 : 1) * (o.blow ? 0.6 : 0); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 小幽灵 (主人的灵魂: 白色半透明方块 + 刘海 + 光环 + 小翅膀)
const ghostFace = canvasTex(256, 220, (g) => {
  g.fillStyle = 'rgba(246,128,150,0.6)';
  for (const x of [52, 204]) { g.beginPath(); g.ellipse(x, 140, 24, 12, 0, 0, 7); g.fill(); }
  g.fillStyle = '#3a2230';
  for (const x of [82, 174]) { g.beginPath(); g.ellipse(x, 100, 16, 22, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const x of [76, 168]) { g.beginPath(); g.arc(x, 92, 6, 0, 7); g.fill(); }
  g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(128, 160, 12, 14, 0, 0, 7); g.fill();
});
export function makeGhost() {
  const root = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e8f0ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.5 });
  const b = mesh(rbox(0.9, 0.95, 0.8, 0.22), body, false, false); b.position.y = 0.55; root.add(b);
  const frills = [];
  for (let i = 0; i < 3; i++) { const f = mesh(rbox(0.26, 0.3, 0.7, 0.1), body, false, false); f.position.set(-0.3 + i * 0.3, 0.06, 0); root.add(f); frills.push(f); }
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.62), new THREE.MeshBasicMaterial({ map: ghostFace, transparent: true }));
  fm.position.set(0, 0.55, 0.405); root.add(fm);
  const hair = new THREE.MeshStandardMaterial({ color: '#6b4134', transparent: true, opacity: 0.9 });
  const bang = mesh(rbox(0.86, 0.2, 0.76, 0.08), hair, false, false); bang.position.y = 1.0; root.add(bang);
  const bowM = new THREE.MeshStandardMaterial({ color: '#ff7aa6', transparent: true, opacity: 0.95 });
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.1, 0.18, 4), bowM, false, false); w_.rotation.z = sx * Math.PI / 2; w_.position.set(0.28 + sx * 0.08, 1.12, 0.2); root.add(w_); }
  const halo = mesh(new THREE.TorusGeometry(0.32, 0.06, 10, 32), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc93a', emissiveIntensity: 1.2, transparent: true }), false, false);
  halo.rotation.x = Math.PI / 2; halo.position.y = 1.38; root.add(halo);
  const wings = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.45, 0.65, -0.2); root.add(piv);
    const w_ = mesh(rbox(0.5, 0.36, 0.08, 0.1), body, false, false); w_.position.x = sx * 0.25; piv.add(w_); wings.push(piv); }
  const mats = [body, hair, bowM, halo.material, fm.material];
  return {
    root,
    update(t, alpha = 1, seed = 0) {
      root.visible = alpha > 0.01;
      mats.forEach(m => { m.opacity = alpha * (m === body ? 0.85 : 0.95); });
      frills.forEach((f, i) => { f.position.y = 0.06 + 0.05 * Math.sin(t * 8 + i * 1.6 + seed); });
      wings.forEach((w_, i) => { w_.rotation.y = (i ? -1 : 1) * (0.3 + 0.5 * Math.sin(t * 14 + seed)); });
      halo.position.y = 1.38 + 0.05 * Math.sin(t * 4 + seed); halo.rotation.z = t;
      root.rotation.z = 0.12 * Math.sin(t * 3 + seed);
    },
  };
}
