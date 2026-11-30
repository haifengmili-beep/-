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

// ------------------------------------------------------------------ 主人: 年轻可爱的女生 (双马尾 + 水手领上衣 + 粉色百褶裙, 闪亮大眼睛)
function drawGirlFace(g, s) {
  const w = 340, h = 320; g.clearRect(0, 0, w, h);
  // 腮红 + 小斜线
  for (const x of [62, 278]) {
    g.fillStyle = 'rgba(255,120,150,0.5)'; g.beginPath(); g.ellipse(x, 218, 34, 17, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * 12 - 4, 226); g.lineTo(x + k * 12 + 4, 210); g.stroke(); }
  }
  for (const [ex, sx] of [[100, -1], [240, 1]]) {
    const ey = 156;
    if (s.blink) {   // 笑眯眯: 弯弯的 ^
      g.strokeStyle = '#3a2033'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey + 14, 30, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      continue;
    }
    const k = s.shock ? 1.12 : 1, lx = s.look * 6;
    // 大眼睛: 深色外圈 + 紫棕渐变虹膜 + 高光 + 星星
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 40 * k, 50 * k, 0, 0, 7); g.fill();
    const gr = g.createLinearGradient(0, ey - 46, 0, ey + 46); gr.addColorStop(0, '#3b1f3f'); gr.addColorStop(0.55, '#8a4a7a'); gr.addColorStop(1, '#e79bc0');
    g.fillStyle = gr; g.beginPath(); g.ellipse(ex + lx, ey + 4, 34 * k, 44 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2a1530'; g.beginPath(); g.ellipse(ex + lx, ey + 2, s.shock ? 10 : 15, s.shock ? 14 : 21, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 12 + lx, ey - 16, 13, 16, -0.3, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 14 + lx, ey + 22, 6, 0, 7); g.fill();
    if (s.sparkle) {   // 星星闪光
      const cx = ex + 12 + lx, cy = ey - 22, r = 9 * s.sparkle;
      g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r); g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); g.fill();
    }
    // 上睫毛线 (粗) + 翘睫毛 + 下睫毛
    g.strokeStyle = '#2a1530'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey + 2, 42 * k, 52 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(ex + sx * 38, ey - 30); g.lineTo(ex + sx * 54, ey - 42); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 42, ey - 18); g.lineTo(ex + sx * 56, ey - 22); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.ellipse(ex, ey, 36, 48, 0, 0.3 * Math.PI, 0.7 * Math.PI); g.stroke();
  }
  // 眉毛 (细短)
  g.strokeStyle = '#8a5434'; g.lineWidth = 5; g.lineCap = 'round';
  for (const ex of [100, 240]) { const y = s.shock ? 72 : 84; g.beginPath(); g.moveTo(ex - 20, y + 2); g.quadraticCurveTo(ex, y - 6, ex + 20, y + 2); g.stroke(); }
  // 小鼻子 + 嘴
  g.fillStyle = 'rgba(214,120,120,0.7)'; g.beginPath(); g.ellipse(170, 214, 4, 3, 0, 0, 7); g.fill();
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(170, 258, 14, 18, 0, 0, 7); g.fill(); }
  else {   // 张嘴笑 (D 形) + 小舌头
    g.fillStyle = '#c8506a'; g.beginPath(); g.moveTo(150, 240); g.quadraticCurveTo(170, 246, 190, 240); g.quadraticCurveTo(186, 272, 170, 272); g.quadraticCurveTo(154, 272, 150, 240); g.fill();
    g.fillStyle = '#ff9eb4'; g.beginPath(); g.ellipse(170, 264, 10, 6, 0, 0, 7); g.fill();
  }
}

export function makePerson() {
  const root = new THREE.Group();
  const skin = std('#ffe0cf'), hair = std('#a0603a'), hairHi = std('#c8824e'), white = std('#ffffff'), sock = std('#fffaf5'),
        skirtM = std('#ff9cc3'), collarM = std('#8ec9ff'), bowM = std('#ff6f9e'), shoe = std('#ff7aa6'), scrunch = std('#ff8fb8'), star = std('#ffd54a', { emissive: new THREE.Color('#ffc83a'), emissiveIntensity: 0.4 });
  // 腿 + 白色长筒袜 + 粉色玛丽珍鞋
  for (const sx of [-1, 1]) {
    const l = box(0.17, 0.4, 0.19, skin, 0.06); l.position.set(sx * 0.14, 0.62, 0); root.add(l);
    const so = box(0.19, 0.4, 0.21, sock, 0.06); so.position.set(sx * 0.14, 0.27, 0); root.add(so);
    const sh = box(0.22, 0.12, 0.32, shoe, 0.05); sh.position.set(sx * 0.14, 0.06, 0.05); root.add(sh);
  }
  // 百褶裙 (12 片) + 白色裙边
  const skirt = mesh(new THREE.CylinderGeometry(0.34, 0.6, 0.48, 12, 1), skirtM); skirt.position.y = 0.98; root.add(skirt);
  const hem = mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.05, 12, 1, true), white); hem.position.y = 0.77; root.add(hem);
  skirtM.map = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(214,80,140,0.35)'; for (let x = 0; x < w; x += 21) g.fillRect(x, 0, 4, h); });
  // 白色上衣 + 天蓝水手领 + 胸前大蝴蝶结
  const torso = box(0.6, 0.5, 0.4, white, 0.12); torso.position.y = 1.43; root.add(torso);
  const collar = box(0.66, 0.08, 0.44, collarM, 0.03); collar.position.y = 1.68; root.add(collar);
  for (const sx of [-1, 1]) { const c = box(0.2, 0.18, 0.05, collarM, 0.03); c.position.set(sx * 0.12, 1.6, 0.2); c.rotation.z = -sx * 0.5; root.add(c); }
  const bowF = new THREE.Group(); bowF.position.set(0, 1.55, 0.23); root.add(bowF);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.09, 0.18, 4), bowM); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.08; bowF.add(w_); }
  bowF.add(box(0.07, 0.07, 0.07, bowM, 0.02));
  for (const sx of [-1, 1]) { const tl = box(0.05, 0.16, 0.03, bowM, 0.01); tl.position.set(sx * 0.04, -0.1, 0); tl.rotation.z = sx * 0.3; bowF.add(tl); }
  const neck = box(0.14, 0.1, 0.14, skin, 0.04); neck.position.y = 1.74; root.add(neck);
  // 手臂: 白色泡泡袖 + 手
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.38, 1.6, 0); root.add(piv);
    const sl = mesh(new THREE.SphereGeometry(0.15, 16, 12), white); sl.scale.set(1, 0.9, 1); sl.position.y = -0.04; piv.add(sl);
    const a = box(0.12, 0.42, 0.14, skin, 0.05); a.position.y = -0.3; piv.add(a);
    const hnd = box(0.15, 0.13, 0.16, skin, 0.06); hnd.position.y = -0.55; piv.add(hnd);
    arms.push(piv);
  }
  // 大头 (Q 版比例) + 脸贴图
  const headG = new THREE.Group(); headG.position.y = 1.78; root.add(headG);
  const hd = box(0.98, 0.92, 0.86, skin, 0.28); hd.position.y = 0.48; headG.add(hd);
  const faceTex = canvasTex(340, 320, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.44, 0.435); headG.add(face);
  // 头发: 圆头顶 + 斜刘海 + 鬓角 + 后发 + 高高的双马尾 (粉色发圈) + 星星发夹 + 一根呆毛
  const top = box(1.06, 0.4, 0.96, hair, 0.18); top.position.y = 0.92; headG.add(top);
  const back = box(1.04, 0.95, 0.3, hair, 0.12); back.position.set(0, 0.55, -0.35); headG.add(back);
  const fringe = box(1.0, 0.26, 0.14, hair, 0.1); fringe.position.set(0, 0.86, 0.41); headG.add(fringe);
  [[-0.36, 0.2], [-0.12, 0.05], [0.12, -0.05], [0.36, -0.2]].forEach(([x, rz], i) => {
    const c = mesh(new THREE.ConeGeometry(0.11, 0.22, 4), i % 2 ? hairHi : hair); c.rotation.set(Math.PI, Math.PI / 4, rz); c.scale.z = 0.5; c.position.set(x, 0.66, 0.42); headG.add(c);
  });
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.12, 0.62, 0.36, hair, 0.05); s_.position.set(sx * 0.5, 0.48, 0.12); headG.add(s_); side.push(s_); }
  const tails = [];
  for (const sx of [-1, 1]) {
    const tp = new THREE.Group(); tp.position.set(sx * 0.5, 0.95, -0.12); headG.add(tp);
    const ring = mesh(new THREE.TorusGeometry(0.1, 0.05, 8, 16), scrunch); ring.rotation.y = Math.PI / 2; tp.add(ring);
    let p = tp; const segs = [];
    for (let i = 0; i < 4; i++) {
      const sg = new THREE.Group(); sg.position.set(i ? 0 : sx * 0.06, i ? -0.24 : -0.02, 0); p.add(sg); p = sg; segs.push(sg);
      const ww = 0.3 - i * 0.05; const b = box(ww, 0.3, ww * 0.9, i % 2 ? hairHi : hair, 0.1); b.position.y = -0.12; sg.add(b);
    }
    tails.push({ tp, segs, sx });
  }
  const clip = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 5), star); clip.rotation.x = Math.PI / 2; clip.position.set(-0.34, 0.92, 0.45); headG.add(clip);
  const ahoge = box(0.05, 0.28, 0.05, hair, 0.02); ahoge.position.set(0.05, 1.2, 0.1); ahoge.rotation.z = -0.5; headG.add(ahoge);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, sparkle: 0 };
  return {
    root,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.025 * Math.abs(Math.sin(t * 2.4));
      root.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      st.blink = ((t % 2.9) < 0.14 || !!o.happy) && !o.shock; st.shock = !!o.shock; st.look = 0.6 * Math.sin(t * 0.7);
      st.sparkle = 0.6 + 0.4 * Math.sin(t * 6);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.12 - 0.04 * Math.sin(t * 2.4));
      arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.12 + 0.04 * Math.sin(t * 2.4));
      headG.rotation.set(0.04 * Math.sin(t * 1.9), o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.1 * Math.sin(t * 1.1));
      bowF.rotation.z = 0.08 * Math.sin(t * 3);
      skirt.rotation.y = 0.05 * Math.sin(t * 2);
      ahoge.rotation.z = -0.5 + 0.25 * Math.sin(t * 4) + (o.blow ? 0.6 * Math.sin(t * 15) : 0);
      tails.forEach(({ tp, segs, sx }, i) => {   // 双马尾: 甩来甩去, 风吹时飘起来
        const b = o.blow ? 1 : 0;
        tp.rotation.set(0.1 * Math.sin(t * 2.2 + i) + b * (0.9 + 0.15 * Math.sin(t * 13 + i)), 0, sx * (0.25 + 0.08 * Math.sin(t * 2.4 + i)) + b * sx * 0.4);
        segs.forEach((s_, j) => { s_.rotation.z = sx * 0.12 * Math.sin(t * 2.4 - j * 0.7) + (b ? 0.2 * Math.sin(t * 16 - j) : 0); s_.rotation.x = j ? 0.06 + b * 0.15 * Math.sin(t * 14 - j) : 0; });
      });
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.35 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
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
