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
      if (s.sparkle > 0) {   // 越来越可爱: 眼睛里出现粉色爱心 + 星星闪光
        const k = s.sparkle, hx = ex + 16 + lx, hy = top + 92 + ly, hs = 26 * k;
        g.fillStyle = '#ff8fb8'; g.beginPath(); g.moveTo(hx, hy + hs * 0.9);
        g.bezierCurveTo(hx - hs * 1.3, hy + hs * 0.1, hx - hs * 0.6, hy - hs * 0.9, hx, hy - hs * 0.25);
        g.bezierCurveTo(hx + hs * 0.6, hy - hs * 0.9, hx + hs * 1.3, hy + hs * 0.1, hx, hy + hs * 0.9); g.fill();
        g.fillStyle = '#ffffff'; const sx_ = ex - 40 + lx, sy_ = top + 100 + ly, a = 12 * k * (0.7 + 0.3 * s.twinkle);
        g.beginPath(); g.moveTo(sx_, sy_ - a); g.lineTo(sx_ + a * 0.3, sy_ - a * 0.3); g.lineTo(sx_ + a, sy_); g.lineTo(sx_ + a * 0.3, sy_ + a * 0.3);
        g.lineTo(sx_, sy_ + a); g.lineTo(sx_ - a * 0.3, sy_ + a * 0.3); g.lineTo(sx_ - a, sy_); g.lineTo(sx_ - a * 0.3, sy_ - a * 0.3); g.fill();
      }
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
  const chains = []; for (let i = 0; i < 2; i++) { const c = makeChain(); tailBase.add(c.root); chains.push(c); }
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

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w', sparkle: 0, twinkle: 0 };
  // 太空头盔 (火星/宇宙段)
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(1.08, 40, 24), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false }));
  helmet.position.set(0, 0.62, 0.08); headPivot.add(helmet); helmet.visible = false;
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.08, 10, 32), std('#ffffff')); ring.rotation.x = Math.PI / 2; ring.position.set(0, -0.12, 0.08); headPivot.add(ring); ring.visible = false;
  const api = {
    root, bodyPivot, headPivot, ears, legs, chains, knot, prop, rotor, faceTex, st, tailBase, helmet, ring,
    // o: yaw/pitch/tilt (头), ears (0..1 飞机耳), eyes, look, mouth, tails:{mode,...}, walk, hop
    update(t, o = {}) {
      root.visible = true; helmet.visible = ring.visible = !!o.helmet;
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
      Object.assign(st, { sparkle: o.sparkle || 0, twinkle: 0.5 + 0.5 * Math.sin(t * 9), eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}

// ------------------------------------------------------------------ 主人: 方块风女生 (长发 + 发卡 + 浅蓝连衣裙, 大眼睛)
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  // 大腮红 + 小亮点
  g.fillStyle = 'rgba(255,120,150,0.6)';
  for (const x of [48, 252]) { g.beginPath(); g.ellipse(x, 198, 34, 18, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (const x of [36, 240]) { g.beginPath(); g.arc(x, 192, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14, 200, 2.5, 0, 7); g.fill(); }
  for (const [ex, sx] of [[92, -1], [208, 1]]) {
    const ey = 146;
    g.save(); g.translate(ex, ey); g.scale(1.22, 1.22); g.translate(-ex, -ey);
    drawGirlEye(g, s, ex, ey, sx); g.restore();
  }
  function drawGirlEye(g, s, ex, ey, sx) {
    if (s.blink) {   // 笑眯眯的弯眼
      g.strokeStyle = '#3a2230'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey + 12, 30, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      return;
    }
    const k = s.shock ? 1.12 : 1, lx = s.look * 5;
    // 大眼睛: 眼白 + 渐变棕色瞳孔 + 黑瞳 + 三个高光
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 36 * k, 46 * k, 0, 0, 7); g.fill();
    const gr = g.createLinearGradient(0, ey - 40, 0, ey + 44); gr.addColorStop(0, '#4a2a22'); gr.addColorStop(0.6, '#8a5440'); gr.addColorStop(1, '#d99a6a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(ex + lx, ey + 4, 31 * k, 41 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 2, s.shock ? 10 : 16, s.shock ? 13 : 22, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 12 + lx, ey - 14, 12, 14, -0.3, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 12 + lx, ey + 22, 6, 0, 7); g.fill();
    g.beginPath(); g.arc(ex - 4 + lx, ey + 30, 3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,190,220,0.55)'; g.beginPath(); g.ellipse(ex + lx, ey + 30, 18, 8, 0, 0, 7); g.fill();
    // 粗上眼线 + 翘睫毛 + 下睫毛
    g.strokeStyle = '#2b1820'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 37 * k, 47 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 6;
    for (const [a, b, c, d] of [[30, -34, 46, -48], [35, -22, 52, -30], [36, -8, 50, -10]]) { g.beginPath(); g.moveTo(ex + sx * a, ey + b); g.lineTo(ex + sx * c, ey + d); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.moveTo(ex + sx * 22, ey + 44); g.lineTo(ex + sx * 28, ey + 52); g.stroke();
  }
  // 细眉毛 + 小猫嘴/张嘴笑
  g.strokeStyle = '#7a4a3a'; g.lineWidth = 5; g.lineCap = 'round';
  for (const ex of [92, 208]) { g.beginPath(); g.moveTo(ex - 20, s.shock ? 66 : 76); g.quadraticCurveTo(ex, s.shock ? 56 : 68, ex + 20, s.shock ? 66 : 76); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 230, 13, 16, 0, 0, 7); g.fill(); }
  else {
    g.fillStyle = '#d2506e'; g.beginPath(); g.moveTo(132, 214); g.quadraticCurveTo(150, 252, 168, 214); g.closePath(); g.fill();
    g.fillStyle = '#ff9fb4'; g.beginPath(); g.ellipse(150, 232, 9, 6, 0, 0, 7); g.fill();
  }
}

export function makePerson() {
  const root = new THREE.Group();
  const dress = std('#7fbcf0'), dressDk = std('#5a9ad8'), skin = std('#f7d3bd'), hair = std('#6b4134'), hairHi = std('#85533f');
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
  const headG = new THREE.Group(); headG.position.y = 2.28; headG.scale.setScalar(1.22); root.add(headG);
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
  const bowG = new THREE.Group(); bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; bowG.scale.setScalar(1.5); headG.add(bowG);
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

// ------------------------------------------------------------------ 路人 (被萌到: 爱心眼) / 车 / 电动车 / 火星车
const crushFace = canvasTex(256, 224, (g) => {
  const heart = (x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.3, y + s * 0.1, x - s * 0.6, y - s * 0.9, x, y - s * 0.25);
    g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.3, y + s * 0.1, x, y + s * 0.9); g.fill(); };
  g.fillStyle = 'rgba(246,128,150,0.6)'; for (const x of [40, 216]) { g.beginPath(); g.ellipse(x, 150, 26, 14, 0, 0, 7); g.fill(); }
  g.fillStyle = '#ff3f7c'; heart(78, 96, 38); heart(178, 96, 38);
  g.fillStyle = 'rgba(255,255,255,0.8)'; for (const x of [64, 164]) { g.beginPath(); g.ellipse(x, 86, 8, 6, -0.6, 0, 7); g.fill(); }
  g.fillStyle = '#c8506a'; g.beginPath(); g.arc(128, 160, 24, 0, Math.PI); g.fill();
  g.fillStyle = '#ff9fb0'; g.beginPath(); g.ellipse(128, 174, 11, 6, 0, 0, 7); g.fill();
});
const crushMat = new THREE.MeshStandardMaterial({ map: crushFace, transparent: true, roughness: 0.6 });
const phoneScr = canvasTex(64, 112, (g) => { g.fillStyle = '#ffd0e0'; g.fillRect(0, 0, 64, 112); g.fillStyle = '#fbd3e0'; g.fillRect(12, 34, 40, 34);
  g.fillStyle = '#1b1218'; g.fillRect(18, 44, 8, 10); g.fillRect(38, 44, 8, 10); g.fillStyle = '#ff6f9e'; g.fillRect(26, 92, 12, 12); });
const phoneMat = new THREE.MeshBasicMaterial({ map: phoneScr });
const SKINS = ['#f7d3bd', '#eec1a2', '#d9a582', '#f3cdb4', '#c98d6b'];
const HAIRS = ['#3b2a26', '#6b4134', '#2a2230', '#8a5a3c', '#c9895a'];
const SHIRTS = ['#6ec3e8', '#f6a04d', '#8ad18a', '#b48ae6', '#f27aa0', '#f2cf4a', '#5fb7a5', '#e8676f'];
export function makeExtra(seed, o = {}) {
  const r = rng(seed * 7 + 3), pick = a => a[Math.floor(r() * a.length)];
  const root = new THREE.Group();
  const skin = std(o.skin || pick(SKINS)), shirt = std(o.shirt || pick(SHIRTS)), pants = std(o.pants || pick(['#5a6aa8', '#4a4a64', '#7a6050', '#3f5f8a'])), hair = std(pick(HAIRS));
  const body = new THREE.Group(); root.add(body);
  for (const sx of [-1, 1]) { const l = box(0.24, 0.7, 0.26, pants, 0.05); l.position.set(sx * 0.15, 0.35, 0); body.add(l); }
  const torso = box(0.7, 0.8, 0.42, shirt, 0.1); torso.position.y = 1.1; body.add(torso);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.46, 1.42, 0); body.add(piv);
    const a = box(0.18, 0.66, 0.2, shirt, 0.06); a.position.y = -0.3; piv.add(a);
    const h = box(0.17, 0.15, 0.18, skin, 0.05); h.position.y = -0.68; piv.add(h);
    arms.push(piv);
  }
  const phone = new THREE.Group(); phone.position.set(0, -0.78, 0.06); arms[1].add(phone);
  { const p = box(0.2, 0.34, 0.05, '#2a2232', 0.03); phone.add(p); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.28), phoneMat); sc.position.z = -0.03; sc.rotation.y = Math.PI; phone.add(sc); }
  phone.rotation.x = Math.PI / 2;
  const headG = new THREE.Group(); headG.position.y = 1.52; body.add(headG);
  const hd = box(0.72, 0.66, 0.62, skin, 0.09); hd.position.y = 0.33; headG.add(hd);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.58), crushMat); face.position.set(0, 0.31, 0.315); headG.add(face);
  const top = box(0.78, 0.2, 0.68, hair, 0.07); top.position.y = 0.7; headG.add(top);
  const bk = box(0.78, 0.5, 0.14, hair, 0.05); bk.position.set(0, 0.45, -0.3); headG.add(bk);
  if (o.cap) { const c = box(0.8, 0.2, 0.72, o.cap, 0.07); c.position.y = 0.78; headG.add(c); const b = box(0.6, 0.05, 0.34, o.cap, 0.02); b.position.set(0, 0.7, 0.46); headG.add(b); }
  if (o.tie) { const t = box(0.12, 0.5, 0.04, o.tie, 0.02); t.position.set(0, 1.2, 0.22); body.add(t); }
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  const ph = r() * 10;
  return {
    root, headG,
    // o: phone (0..1 举手机), jump, wave, yaw (头朝向)
    update(t, o = {}) {
      root.visible = true; t += ph;
      const j = (o.jump || 0) * Math.abs(Math.sin(t * 6)) * 0.3;
      body.position.y = j + 0.02 * Math.sin(t * 2.4);
      body.rotation.z = (o.sway || 0) * 0.12 * Math.sin(t * 3);
      const pr = o.phone || 0;
      arms[1].rotation.set(-1.45 * pr + (o.wave ? 0 : 0), 0, pr ? -0.25 * pr : 0.08 + 0.03 * Math.sin(t * 2.4));
      arms[0].rotation.set(o.clap ? -1.2 : 0, 0, o.wave ? -2.6 + 0.35 * Math.sin(t * 9) : o.clap ? 0.5 + 0.25 * Math.sin(t * 14) : -0.08);
      phone.visible = pr > 0.05;
      headG.rotation.set(-0.08 * pr, (o.yaw || 0) + 0.08 * Math.sin(t * 1.3), 0.1 * Math.sin(t * 1.8));
    },
  };
}
export function makeCar(color) {
  const root = new THREE.Group(); const c = std(color, { roughness: 0.4 });
  const b = box(2.2, 0.6, 1.1, c, 0.14); b.position.y = 0.5; root.add(b);
  const cab = box(1.2, 0.5, 1.0, '#ffffff', 0.12); cab.position.set(-0.1, 1.02, 0); root.add(cab);
  const glass = std('#9fd6f7', { roughness: 0.1, emissive: '#6fb6e8', emissiveIntensity: 0.25 });
  const gl = box(1.24, 0.34, 0.9, glass, 0.08); gl.position.set(-0.1, 1.04, 0); root.add(gl);
  for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) { const w = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 20), std('#2e2838')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.24, z); root.add(w); }
  const lights = [];
  for (const z of [-0.33, 0.33]) { const l = box(0.06, 0.14, 0.24, std('#fff3b0', { emissive: '#fff3b0', emissiveIntensity: 0.6 }), 0.02); l.position.set(1.11, 0.58, z); root.add(l); lights.push(l); }
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, lights };
}
export function makeScooter(boxColor) {
  const root = new THREE.Group();
  const deck = box(1.1, 0.14, 0.34, '#3d3550', 0.05); deck.position.y = 0.3; root.add(deck);
  const stem = box(0.08, 0.9, 0.08, '#3d3550', 0.03); stem.position.set(0.5, 0.75, 0); stem.rotation.z = -0.2; root.add(stem);
  const bar = box(0.08, 0.08, 0.6, '#3d3550', 0.03); bar.position.set(0.6, 1.2, 0); root.add(bar);
  for (const x of [-0.45, 0.5]) { const w = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 18), std('#2e2838')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.2, 0); root.add(w); }
  const bx = box(0.62, 0.56, 0.6, boxColor, 0.06); bx.position.set(-0.35, 0.68, 0); root.add(bx);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root };
}
export function makeRover() {
  const root = new THREE.Group(); const wht = std('#eeeaf2'), dk = std('#4a4458'), gold = std('#e8b84e', { metalness: 0.4, roughness: 0.4 });
  const b = box(1.6, 0.5, 1.1, wht, 0.08); b.position.y = 0.9; root.add(b);
  const deck = box(1.9, 0.06, 1.4, std('#5a7fd0', { roughness: 0.3 }), 0.02); deck.position.y = 1.2; root.add(deck);
  const foil = box(0.6, 0.4, 0.5, gold, 0.05); foil.position.set(-0.4, 0.9, 0.35); root.add(foil);
  for (const x of [-0.7, 0, 0.7]) for (const z of [-0.65, 0.65]) { const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 18), dk); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, z); root.add(w);
    const s = box(0.08, 0.5, 0.08, dk, 0.02); s.position.set(x, 0.62, z * 0.85); root.add(s); }
  const mast = new THREE.Group(); mast.position.set(0.55, 1.2, 0.3); root.add(mast);
  const pole = box(0.1, 0.9, 0.1, wht, 0.03); pole.position.y = 0.45; mast.add(pole);
  const camHead = new THREE.Group(); camHead.position.y = 0.95; mast.add(camHead);
  const ch = box(0.5, 0.26, 0.26, wht, 0.05); camHead.add(ch);
  for (const x of [-0.12, 0.12]) { const lens = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14), std('#1b1828', { roughness: 0.1 })); lens.rotation.x = Math.PI / 2; lens.position.set(x, 0, 0.15); camHead.add(lens); }
  const flash = new THREE.PointLight('#ffffff', 0, 8); flash.position.set(0, 0, 0.5); camHead.add(flash);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, mast, camHead, flash, wheels: root.children.filter(m => m.geometry && m.geometry.type === 'CylinderGeometry') };
}
