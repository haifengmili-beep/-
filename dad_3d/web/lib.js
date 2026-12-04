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
  if (s.tear) {   // 含泪: 眼眶下沿一条水光 + 一颗往下流的方块泪珠
    for (const ex of [150, 370]) {
      g.fillStyle = 'rgba(150,215,255,0.9)'; g.fillRect(ex - 62, 262, 124, 12);
      const ty = 280 + ((s.tearT + (ex > 200 ? 0.5 : 0)) % 1) * 90;
      g.fillStyle = 'rgba(150,215,255,0.95)'; g.fillRect(ex + 34, ty, 22, 28); g.fillStyle = '#ffffff'; g.fillRect(ex + 38, ty + 4, 7, 7);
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
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0, tear: !!o.tear, tearT: t * 0.8 });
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
    if (s.blink || s.closed) {   // 闭眼: 弯弯的线 + 睫毛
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
  if (s.tear) {
    for (const ex of [95, 205]) {
      g.fillStyle = 'rgba(140,205,255,0.9)';
      const ty = 178 + ((s.tearT + (ex > 150 ? 0.45 : 0)) % 1) * 70;
      g.beginPath(); g.moveTo(ex + 18, ty - 14); g.quadraticCurveTo(ex + 30, ty + 6, ex + 18, ty + 10); g.quadraticCurveTo(ex + 6, ty + 6, ex + 18, ty - 14); g.fill();
      g.fillStyle = 'rgba(140,205,255,0.55)'; g.fillRect(ex - 26, 174, 52, 6);
    }
  }
  // 眉毛 + 嘴
  g.strokeStyle = '#6b4134'; g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, s.shock ? 70 : 80); g.quadraticCurveTo(ex, s.shock ? 60 : 72, ex + 22, s.shock ? 70 : 80); g.stroke(); }
  if (s.shock || s.talk) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, s.talk ? 16 : 13, s.talk ? 6 + 10 * s.talk : 17, 0, 0, 7); g.fill(); }
  else if (s.sad) { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.moveTo(134, 216); g.lineTo(166, 216); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makePerson() {
  const root = new THREE.Group();
  const dress = std('#3fb0a0'), dressDk = std('#2f9384'), skin = std('#f7d3bd'), hair = std('#6b4134'), hairHi = std('#85533f');
  const white = std('#ffffff'), shoe = std('#f27aa0'), bow = std('#ff7aa6');
  // 腿 + 鞋
  const legs = [];
  for (const sx of [-1, 1]) {   // 腿在胯部可转 (坐下时向前抬)
    const lp = new THREE.Group(); lp.position.set(sx * 0.17, 0.85, 0); root.add(lp); legs.push(lp);
    const l = box(0.2, 0.78, 0.22, skin, 0.06); l.position.set(0, -0.39, 0); lp.add(l);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.78, 0.05); lp.add(sh);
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
  const st = { blink: false, shock: false, look: 0, closed: false, talk: 0, sad: false };
  return {
    root, arms, legs, headG,
    update(t, o = {}) {
      root.visible = true;
      if (!o.keepPos) root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      st.closed = !!o.closed; st.tear = !!o.tear; st.tearT = t * 0.7; st.sad = !!o.sad; st.talk = o.talk ? 0.5 + 0.5 * Math.sin(t * 16) : 0;
      legs.forEach((l, i) => { l.rotation.x = o.sit ? -1.45 : (o.walk || 0) * 0.45 * Math.sin(t * 8 + i * Math.PI); });
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.z = o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4);
      arms[1].rotation.z = o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4);
      arms[0].rotation.x = 0; arms[1].rotation.x = 0;
      if (o.armL) { arms[0].rotation.x = o.armL[0]; arms[0].rotation.z = o.armL[1]; }   // [前抬, 侧抬]
      if (o.armR) { arms[1].rotation.x = o.armR[0]; arms[1].rotation.z = o.armR[1]; }
      headG.rotation.set(o.headPitch ?? 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt ?? 0) + 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + (o.blow ? 0.35 + 0.1 * Math.sin(t * 12) : 0);
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.4 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 爸爸 / 小时候的你 / 长大的你 (方块风人物)
const HUMAN = {
  dad: { top: '#3b5a8c', shirt: '#f4f1ea', pants: '#5d5f6e', shoe: '#6b4a35', hair: '#2b2326', skin: '#efc6a6' },
  kid: { top: '#ffcf4a', shirt: '#ffffff', pants: '#4a8fe0', shoe: '#e8484f', hair: '#2b2326', skin: '#f7d3bd' },
  son: { top: '#8cc0ea', shirt: '#ffffff', pants: '#3d3f55', shoe: '#f4f4f4', hair: '#2b2326', skin: '#f3cdb3' },
};
function drawManFace(g, s, kind) {
  g.clearRect(0, 0, 300, 280);
  const big = kind === 'kid' ? 1.15 : kind === 'son' ? 1.0 : 0.82;
  g.fillStyle = kind === 'kid' ? 'rgba(246,128,150,0.5)' : 'rgba(230,130,130,0.28)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 188, 28, 13, 0, 0, 7); g.fill(); }
  if (kind === 'dad') {   // 胡茬 + 眼角细纹
    g.fillStyle = 'rgba(70,50,50,0.28)'; const r = rng(3);
    for (let i = 0; i < 70; i++) { const a = r() * Math.PI, d = 70 + r() * 40; g.fillRect(150 + Math.cos(a) * d * 1.1 - 2, 170 + Math.sin(a) * d * 0.75, 4, 4); }
  }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 136;
    if (s.closed || s.blink || s.yawn) {
      g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey - 6, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else {
      const k = (s.shock ? 1.18 : 1) * big;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 24 * k, 30 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#3a2420'; g.beginPath(); g.ellipse(ex + s.look * 4, ey + 3, 18 * k, 24 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 6 + s.look * 4, ey - 8, 7 * k, 8 * k, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 8 + s.look * 4, ey + 12, 3.5 * k, 0, 7); g.fill();
      if (s.tired) { g.fillStyle = s.skin; g.fillRect(ex - 34, ey - 40, 68, 34); g.strokeStyle = '#2b1820'; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 26, ey - 6); g.lineTo(ex + 26, ey - 6); g.stroke(); }
    }
    if (kind === 'dad' || s.tired) {   // 眼袋 / 鱼尾纹
      g.strokeStyle = 'rgba(120,70,70,0.45)'; g.lineWidth = 3.5;
      g.beginPath(); g.arc(ex, ey + 18, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      if (kind === 'dad') for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(ex + sx * 34, ey + j * 9); g.lineTo(ex + sx * 46, ey + j * 13); g.stroke(); }
    }
  }
  if (s.tear) {
    for (const ex of [95, 205]) {
      g.fillStyle = 'rgba(140,205,255,0.6)'; g.fillRect(ex - 24, 166, 48, 6);
      const ty = 180 + ((s.tearT + (ex > 150 ? 0.45 : 0)) % 1) * 70;
      g.fillStyle = 'rgba(140,205,255,0.95)';
      g.beginPath(); g.moveTo(ex + 16, ty - 14); g.quadraticCurveTo(ex + 28, ty + 6, ex + 16, ty + 10); g.quadraticCurveTo(ex + 4, ty + 6, ex + 16, ty - 14); g.fill();
    }
  }
  // 眉毛 (爸爸粗一点, 难过时八字眉)
  g.strokeStyle = '#2b2326'; g.lineWidth = kind === 'dad' ? 11 : 7; g.lineCap = 'round';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const y0 = s.shock ? 70 : 82, tilt = s.sad || s.tear ? 10 : 0;
    g.beginPath(); g.moveTo(ex - 24, y0 + (sx < 0 ? tilt : -tilt) * 0 + (sx < 0 ? tilt : 0)); g.lineTo(ex + 24, y0 + (sx > 0 ? tilt : 0)); g.stroke();
  }
  const my = 218;
  if (s.yawn) { g.fillStyle = '#a8404f'; g.beginPath(); g.ellipse(150, my + 6, 20, 26, 0, 0, 7); g.fill(); }
  else if (s.shock || s.talk) { g.fillStyle = '#a8404f'; g.beginPath(); g.ellipse(150, my, s.talk ? 16 : 13, s.talk ? 5 + 10 * s.talk : 16, 0, 0, 7); g.fill(); }
  else if (s.sad) { g.strokeStyle = '#a8505f'; g.lineWidth = 6; g.beginPath(); g.arc(150, my + 22, 18, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else { g.strokeStyle = '#b8505f'; g.lineWidth = 7; g.beginPath(); g.arc(150, my - 16, 22, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export function makeHuman(kind = 'dad') {
  const C = HUMAN[kind];
  const root = new THREE.Group();
  const top = std(C.top), pants = std(C.pants), skin = std(C.skin), shoe = std(C.shoe), shirt = std(C.shirt);
  const hairM = std(C.hair);
  const legs = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.19, 0.85, 0); root.add(lp); legs.push(lp);
    if (kind === 'kid') {
      const a = box(0.27, 0.38, 0.28, pants, 0.06); a.position.y = -0.18; lp.add(a);
      const b = box(0.2, 0.44, 0.22, skin, 0.06); b.position.y = -0.56; lp.add(b);
    } else { const l = box(0.26, 0.8, 0.28, pants, 0.06); l.position.y = -0.4; lp.add(l); }
    const sh = box(0.3, 0.14, 0.4, shoe, 0.05); sh.position.set(0, -0.78, 0.06); lp.add(sh);
  }
  const torso = box(0.88, 0.98, 0.52, top, 0.1); torso.position.y = 1.36; root.add(torso);
  if (kind !== 'kid') {   // 敞开的外套 + 衬衫
    const st_ = box(0.24, 0.86, 0.04, shirt, 0.02); st_.position.set(0, 1.4, 0.26); root.add(st_);
    for (const sx of [-1, 1]) { const c = box(0.24, 0.1, 0.06, shirt, 0.03); c.position.set(sx * 0.15, 1.84, 0.25); c.rotation.z = -sx * 0.4; root.add(c); }
  } else { const star = box(0.2, 0.2, 0.03, '#ff7a45', 0.04); star.rotation.z = Math.PI / 4; star.position.set(0, 1.45, 0.27); root.add(star); }
  const pack = new THREE.Group(); root.add(pack);
  { const b = box(0.7, 0.8, 0.3, '#e8484f', 0.12); b.position.set(0, 1.4, -0.4); pack.add(b); const p = box(0.5, 0.3, 0.08, '#ff8a8a', 0.05); p.position.set(0, 1.2, -0.58); pack.add(p); }
  const neck = box(0.2, 0.12, 0.18, skin, 0.04); neck.position.y = 1.9; root.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.55, 1.76, 0); root.add(piv);
    if (kind === 'kid') {
      const sl = box(0.28, 0.3, 0.3, top, 0.08); sl.position.y = -0.1; piv.add(sl);
      const a = box(0.18, 0.42, 0.2, skin, 0.06); a.position.y = -0.45; piv.add(a);
    } else { const sl = box(0.26, 0.66, 0.28, top, 0.08); sl.position.y = -0.32; piv.add(sl); }
    const h = box(0.2, 0.18, 0.22, skin, 0.06); h.position.y = -0.74; piv.add(h);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 1.95; root.add(headG);
  if (kind === 'kid') headG.scale.setScalar(1.22);
  const head = box(0.86, 0.82, 0.78, skin, 0.1); head.position.y = 0.42; headG.add(head);
  for (const sx of [-1, 1]) { const e = box(0.08, 0.2, 0.14, skin, 0.03); e.position.set(sx * 0.45, 0.4, 0); headG.add(e); }
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.395); headG.add(face);
  const hairT = box(0.94, kind === 'dad' ? 0.18 : 0.24, 0.86, hairM, 0.08); hairT.position.y = 0.88; headG.add(hairT);
  const hb = box(0.92, 0.5, 0.14, hairM, 0.05); hb.position.set(0, 0.64, -0.38); headG.add(hb);
  for (const sx of [-1, 1]) { const s_ = box(0.08, 0.3, 0.62, hairM, 0.03); s_.position.set(sx * 0.46, 0.72, -0.04); headG.add(s_); }
  if (kind === 'dad') { const f = box(0.88, 0.1, 0.1, hairM, 0.03); f.position.set(0, 0.82, 0.38); headG.add(f); }
  else for (let i = 0; i < 4; i++) { const f = box(0.24, 0.14 + (i % 2) * 0.05, 0.1, hairM, 0.04); f.position.set(-0.33 + i * 0.22, 0.78 - (i % 2) * 0.02, 0.4); headG.add(f); }
  if (kind === 'kid') { const c = box(0.08, 0.2, 0.08, hairM, 0.03); c.position.set(0.1, 1.05, 0); c.rotation.z = -0.5; headG.add(c); }
  const hat = new THREE.Group(); headG.add(hat);   // 安全帽
  { const d = mesh(new THREE.SphereGeometry(0.52, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#f6c445')); d.position.y = 0.82; hat.add(d);
    const b = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 24), std('#f6c445')); b.position.set(0, 0.84, 0.06); hat.add(b); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const gray = new THREE.Color(C.hair), grayTo = new THREE.Color('#a4a2a6');
  const st = { look: 0, skin: C.skin };
  return {
    root, arms, legs, headG, kind,
    update(t, o = {}) {
      root.visible = true;
      if (!o.keepPos) root.position.y = 0.02 * Math.sin(t * 2.4);
      hat.visible = !!o.hat; pack.visible = !!o.pack;
      hairM.color.copy(gray).lerp(grayTo, o.gray || 0);
      Object.assign(st, { blink: (t % 3.1) < 0.12 && !o.shock, closed: !!o.closed, shock: !!o.shock, sad: !!o.sad, tired: !!o.tired,
        yawn: !!o.yawn, tear: !!o.tear, tearT: t * 0.7, talk: o.talk ? 0.5 + 0.5 * Math.sin(t * 15) : 0, look: o.look ?? 0.5 * Math.sin(t * 0.7) });
      drawManFace(faceTex.userData.g, st, kind); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.08 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(0, 0, 0.08 + 0.03 * Math.sin(t * 2.4));
      if (o.armL) { arms[0].rotation.x = o.armL[0]; arms[0].rotation.z = o.armL[1]; }
      if (o.armR) { arms[1].rotation.x = o.armR[0]; arms[1].rotation.z = o.armR[1]; }
      if (o.strum) arms[0].rotation.x += 0.18 * Math.sin(t * 13);
      legs.forEach((l, i) => {
        l.rotation.set(o.sit ? -1.45 : (o.walk || 0) * 0.5 * Math.sin(t * 8 + i * Math.PI), 0, o.straddle ? (i ? 1 : -1) * 0.9 : 0);
        if (o.straddle) l.rotation.x = -0.3;
      });
      headG.rotation.set(o.headPitch ?? 0.03 * Math.sin(t * 1.3), o.headYaw ?? 0.12 * Math.sin(t * 0.8), (o.headTilt ?? 0) + 0.05 * Math.sin(t * 1.1));
    },
  };
}

// ------------------------------------------------------------------ 道具
export function makeGuitar(body = '#b5652f', topC = '#e6a75c') {
  const g = new THREE.Group();
  const lo = box(0.66, 0.6, 0.16, body, 0.12); g.add(lo);
  const up = box(0.52, 0.46, 0.16, body, 0.1); up.position.y = 0.44; g.add(up);
  for (const [w, h, y] of [[0.6, 0.54, 0], [0.46, 0.4, 0.44]]) { const f = box(w, h, 0.02, topC, 0.08); f.position.set(0, y, 0.08); g.add(f); }
  const hole = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), std('#3a2218')); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.28, 0.09); g.add(hole);
  const neck = box(0.1, 0.8, 0.07, '#7a4426', 0.02); neck.position.set(0, 1.05, 0.02); g.add(neck);
  const hd = box(0.16, 0.22, 0.08, '#3a2218', 0.03); hd.position.set(0, 1.55, 0.02); g.add(hd);
  const br = box(0.24, 0.05, 0.04, '#3a2218', 0.01); br.position.set(0, -0.12, 0.1); g.add(br);
  for (let i = 0; i < 4; i++) { const s = box(0.008, 1.55, 0.008, '#f4f0e6', 0.002); s.position.set(-0.03 + i * 0.02, 0.66, 0.1); g.add(s); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeTaxi() {
  const g = new THREE.Group();
  const b = box(2.8, 0.7, 1.35, '#f6c445', 0.14); b.position.y = 0.65; g.add(b);
  const stripe = box(2.82, 0.12, 1.37, '#2f9a6a', 0.04); stripe.position.y = 0.62; g.add(stripe);
  const cab = box(1.6, 0.6, 1.25, '#f6c445', 0.14); cab.position.set(-0.1, 1.25, 0); g.add(cab);
  const win = box(1.45, 0.42, 1.27, '#2a3550', 0.08); win.position.set(-0.1, 1.27, 0); g.add(win);
  const sign = canvasTex(256, 96, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#e2394f'; c.font = '64px "WenQuanYi Zen Hei"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('出 租', 128, 52); });
  const sg = mesh(rbox(0.6, 0.22, 0.3, 0.05), new THREE.MeshStandardMaterial({ map: sign, emissive: new THREE.Color('#ffffff'), emissiveMap: sign, emissiveIntensity: 0.9 }));
  sg.position.set(-0.1, 1.66, 0); g.add(sg);
  for (const x of [-0.95, 0.95]) for (const z of [-0.62, 0.62]) { const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 20), std('#26222a')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w); }
  for (const z of [-0.45, 0.45]) {
    const hl = box(0.06, 0.16, 0.26, new THREE.MeshStandardMaterial({ color: '#fffbe0', emissive: '#fff3b0', emissiveIntensity: 2 }), 0.03); hl.position.set(1.41, 0.72, z); g.add(hl);
    const tl = box(0.06, 0.14, 0.24, new THREE.MeshStandardMaterial({ color: '#ff4d5a', emissive: '#ff2a3a', emissiveIntensity: 1.5 }), 0.03); tl.position.set(-1.41, 0.72, z); g.add(tl);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeSneaker(main = '#ffffff', accent = '#e8484f') {
  const g = new THREE.Group();
  const sole = box(0.34, 0.08, 0.62, '#f8f8f8', 0.03); sole.position.y = 0.04; g.add(sole);
  const up = box(0.32, 0.18, 0.5, main, 0.07); up.position.set(0, 0.16, -0.04); g.add(up);
  const ank = box(0.3, 0.16, 0.26, main, 0.06); ank.position.set(0, 0.3, -0.14); g.add(ank);
  const sw = box(0.33, 0.07, 0.3, accent, 0.03); sw.position.set(0, 0.17, 0.02); sw.rotation.x = 0.35; g.add(sw);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function makeLeatherShoe() {   // 鞋底前端开胶 (sole 可转)
  const g = new THREE.Group();
  const up = box(0.32, 0.2, 0.56, '#6b4a35', 0.08); up.position.set(0, 0.16, 0); g.add(up);
  const cr = box(0.3, 0.04, 0.3, '#86603f', 0.02); cr.position.set(0, 0.27, 0.08); g.add(cr);
  for (let i = 0; i < 3; i++) { const c = box(0.25, 0.01, 0.02, '#4a3022', 0.005); c.position.set(0, 0.255, 0.0 + i * 0.07); c.rotation.y = 0.2 * (i - 1); g.add(c); }
  const sole = new THREE.Group(); sole.position.set(0, 0.05, -0.28); g.add(sole);
  const s = box(0.34, 0.06, 0.6, '#3a2a22', 0.02); s.position.z = 0.3; sole.add(s);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root: g, sole };
}
