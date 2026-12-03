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

// ------------------------------------------------------------------ 人物: 同一家人的三个样子 (1986 年轻妈妈 / 2026 老妈妈 / 长大的安娜)
// 脸是贴图: 眼睛(睁/闭/空洞/睁大), 高光强弱 spark (失去记忆时眼里没有光, 认出来时光回来), 眼泪, 皱纹, 眼镜
export function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = s.old ? 'rgba(236,128,146,0.42)' : 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  const ink = '#2b1820', look = s.look * 5, lookY = s.lookY * 5;
  const eyes = s.blink ? 'closed' : s.eyes;
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (eyes === 'closed' || eyes === 'soft') {   // 闭眼: 向下弯的线 + 睫毛 (soft = 唱歌时温柔地闭眼)
      g.strokeStyle = ink; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey - 8, 27, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
      g.lineWidth = 4;
      for (const k of [0.25, 0.5, 0.75]) { const a = (0.12 + 0.76 * k) * Math.PI; g.beginPath(); g.moveTo(ex + 27 * Math.cos(a), ey - 8 + 27 * Math.sin(a)); g.lineTo(ex + 36 * Math.cos(a), ey - 8 + 36 * Math.sin(a)); g.stroke(); }
    } else if (eyes === 'happy') {
      g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey + 12, 26, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    } else {
      const k = (eyes === 'wide' ? 1.14 : 1) * (s.old ? 0.86 : 1), blank = eyes === 'blank';
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
      g.fillStyle = blank ? '#9d8c86' : (s.old ? '#6d4a3e' : '#7a4a3a'); g.beginPath(); g.ellipse(ex + look, ey + 4 + lookY, 24 * k, 32 * k, 0, 0, 7); g.fill();
      g.fillStyle = blank ? '#5a4a4c' : ink; g.beginPath(); g.ellipse(ex + look, ey + 6 + lookY, (eyes === 'wide' ? 10 : 14) * k, (eyes === 'wide' ? 13 : 19) * k, 0, 0, 7); g.fill();
      const sp = s.spark;
      if (sp > 0.02) {
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(ex - 9 + look, ey - 10 + lookY, 2 + 8 * sp, 2 + 10 * sp, 0, 0, 7); g.fill();
        g.beginPath(); g.arc(ex + 10 + look, ey + 18 + lookY, 1 + 4 * sp, 0, 7); g.fill();
      }
      g.strokeStyle = ink; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      if (s.old) {   // 微微下垂的眼皮
        g.fillStyle = s.skin; g.beginPath(); g.ellipse(ex, ey - 30 * k, 34 * k, 14, 0, 0, 7); g.fill();
        g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 30 * k, ey - 22 * k); g.quadraticCurveTo(ex, ey - 34 * k, ex + 30 * k, ey - 22 * k); g.stroke();
      }
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(ex + sx * 26 * k, ey - 28 * k); g.lineTo(ex + sx * 40 * k, ey - 40 * k); g.stroke();
      g.beginPath(); g.moveTo(ex + sx * 30 * k, ey - 18 * k); g.lineTo(ex + sx * 44 * k, ey - 24 * k); g.stroke();
    }
    if (s.tears > 0.01) {   // 眼泪: 泪光 + 顺着脸颊滑下的泪滴
      g.fillStyle = `rgba(150,205,255,${0.55 * s.tears})`;
      g.beginPath(); g.ellipse(ex, ey + 30, 26, 8, 0, 0, 7); g.fill();
      const ty = ey + 40 + ((s.t * 55 + (sx > 0 ? 30 : 0)) % 80);
      g.fillStyle = `rgba(140,200,255,${0.9 * s.tears})`;
      g.beginPath(); g.moveTo(ex + sx * 18, ty - 14); g.quadraticCurveTo(ex + sx * 26, ty + 6, ex + sx * 18, ty + 8); g.quadraticCurveTo(ex + sx * 10, ty + 6, ex + sx * 18, ty - 14); g.fill();
      g.fillStyle = `rgba(255,255,255,${0.9 * s.tears})`; g.beginPath(); g.arc(ex + sx * 16, ty + 1, 2.5, 0, 7); g.fill();
    }
  }
  if (s.old) {   // 皱纹: 眼角鱼尾纹 + 法令纹
    g.strokeStyle = 'rgba(150,95,85,0.55)'; g.lineWidth = 3.5; g.lineCap = 'round';
    for (const [ex, sx] of [[95, -1], [205, 1]]) for (const dy of [-8, 4, 16]) { g.beginPath(); g.moveTo(ex + sx * 44, ey0(dy)); g.lineTo(ex + sx * 56, ey0(dy) + dy * 0.4); g.stroke(); }
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(150 + sx * 70, 206, 24, sx > 0 ? -0.2 : Math.PI - 0.9, sx > 0 ? 0.9 : Math.PI + 0.2); g.stroke(); }
  }
  // 眉毛
  g.strokeStyle = s.old ? '#a99a9c' : '#6b4134'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const up = s.brows === 'up' ? -10 : 0;
    const inner = s.brows === 'sad' ? -12 : 0;   // 难过: 眉头往上
    g.beginPath(); g.moveTo(ex + sx * 22, 80 + up); g.quadraticCurveTo(ex, 72 + up + inner * 0.4, ex - sx * 22, 80 + up + inner); g.stroke();
  }
  // 眼镜 (老妈妈)
  if (s.glasses) {
    g.strokeStyle = '#a0705c'; g.lineWidth = 5;
    for (const ex of [95, 205]) { g.beginPath(); g.roundRect(ex - 42, 100, 84, 80, 26); g.stroke(); }
    g.beginPath(); g.moveTo(137, 130); g.quadraticCurveTo(150, 122, 163, 130); g.stroke();
  }
  // 嘴
  const m = s.mouth;
  if (m === 'sing') {
    const o = 0.45 + 0.55 * Math.abs(Math.sin(s.t * 5.2));
    g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 14, 6 + 11 * o, 0, 0, 7); g.fill();
    g.fillStyle = '#f08ca0'; g.beginPath(); g.ellipse(150, 226 + 5 * o, 8, 3 + 4 * o, 0, 0, 7); g.fill();
  } else if (m === 'o') {
    g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill();
  } else if (m === 'open') {   // 开心张嘴笑
    g.fillStyle = '#c8506a'; g.beginPath(); g.moveTo(124, 206); g.quadraticCurveTo(150, 250, 176, 206); g.closePath(); g.fill();
    g.fillStyle = '#f08ca0'; g.beginPath(); g.ellipse(150, 228, 10, 6, 0, 0, 7); g.fill();
  } else if (m === 'sad') {
    g.strokeStyle = '#c0506a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(150, 238, 18, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  } else if (m === 'flat') {
    g.strokeStyle = '#c0506a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(136, 220); g.lineTo(164, 220); g.stroke();
  } else if (m === 'polite') {   // 客气的浅笑
    g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(150, 200, 22, 0.3 * Math.PI, 0.7 * Math.PI); g.stroke();
  } else {
    g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  }
  function ey0(dy) { return 140 + dy; }
}

// style: 'long' 长发 / 'pony' 马尾 / 'bun' 盘发;  clip: 'bow' 粉色蝴蝶结 / 'bird' 小鸟发卡
export function makePerson(opt = {}) {
  const P = { hair: '#6b4134', hairHi: '#85533f', dress: '#3fb0a0', dressDk: '#2f9384', skin: '#f7d3bd', leg: null, shoe: '#f27aa0',
              style: 'long', clip: 'bow', old: false, glasses: false, collar: '#ffffff', skirtLen: 0.8, ...opt };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const dress = std(P.dress), dressDk = std(P.dressDk), skin = std(P.skin), hair = std(P.hair), hairHi = std(P.hairHi);
  const white = std(P.collar), shoe = std(P.shoe), legM = std(P.leg || P.skin);
  // 腿: 胯 + 膝盖两节, 可以坐下
  const hips = [], knees = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.17, 0.85, 0); body.add(hp);
    const th = box(0.2, 0.44, 0.22, legM, 0.06); th.position.y = -0.2; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.39; hp.add(kn);
    const sh = box(0.2, 0.42, 0.22, legM, 0.06); sh.position.y = -0.19; kn.add(sh);
    const so = box(0.26, 0.14, 0.34, shoe, 0.05); so.position.set(0, -0.39, 0.05); kn.add(so);
    hips.push(hp); knees.push(kn);
  }
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.72, P.skirtLen, 8, 1), dress); skirt.rotation.y = Math.PI / 8; skirt.position.y = 1.55 - P.skirtLen / 2; body.add(skirt);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; belt.position.y = 1.56; body.add(belt);
  // 上半身 (腰部可前倾)
  const upper = new THREE.Group(); upper.position.y = 1.56; body.add(upper);
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 0.34; upper.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 0.62, 0.23); c.rotation.z = -sx * 0.35; upper.add(c); }
  if (P.old) for (let i = 0; i < 3; i++) { const b = box(0.06, 0.06, 0.03, '#ffffff', 0.02); b.position.set(0, 0.48 - i * 0.14, 0.235); upper.add(b); }  // 开衫纽扣
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 0.69; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 0.56, 0); upper.add(piv);
    const sl = box(0.28, 0.28, 0.3, dress, 0.1); sl.position.y = -0.08; piv.add(sl);
    const a = box(0.16, 0.62, 0.18, P.old ? dress : skin, 0.06); a.position.y = -0.48; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 0.74; upper.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // 头发
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(b); }
  const side = [];
  const sideH = P.style === 'long' ? 0.95 : 0.6;
  for (const sx of [-1, 1]) { const s_ = box(0.14, sideH, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.85 - sideH / 2 - 0.02, -0.04); headG.add(s_); side.push(s_); }
  const swing = new THREE.Group(); headG.add(swing);   // 会晃的那部分头发 (长发 / 马尾)
  if (P.style === 'long') {
    swing.position.set(0, 0.9, -0.38);
    const lh = box(0.94, 1.35, 0.24, hair, 0.08); lh.position.y = -0.68; swing.add(lh);
    const tp = box(0.8, 0.2, 0.22, hairHi, 0.08); tp.position.y = -1.38; swing.add(tp);
  } else if (P.style === 'pony') {
    const bk = box(0.9, 0.62, 0.2, hair, 0.08); bk.position.set(0, 0.55, -0.37); headG.add(bk);
    swing.position.set(0, 0.78, -0.5);
    const tie = box(0.16, 0.12, 0.16, '#f4c542', 0.04); swing.add(tie);
    const pt = box(0.24, 0.7, 0.24, hair, 0.09); pt.position.set(0, -0.36, -0.08); swing.add(pt);
    const pt2 = box(0.18, 0.2, 0.18, hairHi, 0.07); pt2.position.set(0, -0.74, -0.1); swing.add(pt2);
  } else {   // bun
    const bk = box(0.92, 0.66, 0.2, hair, 0.08); bk.position.set(0, 0.52, -0.37); headG.add(bk);
    swing.position.set(0, 0.92, -0.36);
    const bun = box(0.4, 0.36, 0.34, hair, 0.14); bun.position.set(0, 0.06, -0.08); swing.add(bun);
    const bh = box(0.2, 0.06, 0.2, hairHi, 0.03); bh.position.set(0.04, 0.23, -0.08); swing.add(bh);
  }
  const clipG = new THREE.Group(); clipG.position.set(0.3, 0.98, 0.18); clipG.rotation.z = -0.3; headG.add(clipG);
  if (P.clip === 'bow') {
    const bow = std('#ff7aa6');
    for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; clipG.add(w_); }
    clipG.add(box(0.08, 0.08, 0.08, bow, 0.02));
  } else if (P.clip === 'bird') {
    const b = makeBird('#ffd54a', 0.55); b.root.rotation.y = 0.5; clipG.add(b.root); clipG.userData.bird = b;
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, eyes: 'open', look: 0, lookY: 0, spark: 1, mouth: 'smile', brows: 'normal', tears: 0, t: 0, old: P.old, glasses: P.glasses, skin: P.skin };
  return {
    root, headG, upper, arms, P,
    // o: sit 0..1, lean, sway, head:[yaw,pitch,tilt], armL/armR:[rx,rz], walk, eyes, spark, mouth, brows, tears, look, lookY
    update(t, o = {}) {
      root.visible = true;
      const sit = o.sit || 0;
      body.position.y = -0.42 * sit + (sit ? 0 : 0.015 * Math.sin(t * 2.4));
      hips.forEach((hp, i) => { hp.rotation.x = -Math.PI / 2 * sit + (o.walk ? 0.45 * Math.sin(t * 8 + i * Math.PI) : 0); });
      knees.forEach((k, i) => { k.rotation.x = Math.PI / 2 * sit + (o.walk ? 0.25 * Math.max(0, Math.sin(t * 8 + i * Math.PI)) : 0); });
      skirt.scale.y = 1 - 0.35 * sit; skirt.position.y = 1.55 - P.skirtLen * skirt.scale.y / 2;
      const br = 0.012 * Math.sin(t * 2.4);
      upper.scale.set(1 + br * 0.5, 1 + br, 1 + br * 0.5);
      upper.rotation.set(o.lean || 0, 0, (o.sway || 0) + 0.015 * Math.sin(t * 1.3));
      const hd = o.head || [0.12 * Math.sin(t * 0.8), 0, 0];
      headG.rotation.set(hd[1] + 0.02 * Math.sin(t * 1.7), hd[0], (hd[2] || 0) + 0.04 * Math.sin(t * 1.1));
      const aL = o.armL || [0, -0.1 - 0.03 * Math.sin(t * 2.4)], aR = o.armR || [0, 0.1 + 0.03 * Math.sin(t * 2.4)];
      arms[0].rotation.set(aL[0], 0, aL[1]); arms[1].rotation.set(aR[0], 0, aR[1]);
      swing.rotation.x = 0.05 * Math.sin(t * 1.7) + (o.walk ? 0.08 * Math.sin(t * 8) : 0);
      swing.rotation.z = (P.style === 'pony' ? 0.12 : 0.03) * Math.sin(t * 2.1);
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
      clipG.rotation.y = 0.12 * Math.sin(t * 3);
      if (clipG.userData.bird) clipG.userData.bird.update(t, 0.15);
      Object.assign(st, { t, eyes: o.eyes || 'open', spark: o.spark ?? 1, mouth: o.mouth || 'smile', brows: o.brows || 'normal', tears: o.tears || 0,
                          look: o.look ?? 0.5 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = st.eyes !== 'closed' && st.eyes !== 'soft' && !o.noBlink && (t % (o.blinkEvery || 3.1)) < 0.12;
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 小宝宝 (躺着, 脸朝上)
export function makeBaby() {
  const root = new THREE.Group();
  const blanketTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffc6d9'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let y = 16; y < h; y += 48) for (let x = 16 + (y / 48 % 2) * 24; x < w; x += 48) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.fillStyle = '#ffe48a';
    for (const [x, y] of [[60, 80], [180, 170], [120, 230]]) { g.beginPath(); g.ellipse(x, y, 14, 10, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 22, y - 5); g.lineTo(x + 22, y + 5); g.fill(); }
  });
  const skin = std('#f9dcc8');
  const blanket = box(0.62, 0.26, 0.78, std('#ffffff', { map: blanketTex }), 0.1); blanket.position.set(0, 0.13, 0.12); root.add(blanket);
  const head = box(0.5, 0.4, 0.48, skin, 0.14); head.position.set(0, 0.2, -0.46); root.add(head);
  const tuft = box(0.14, 0.1, 0.16, '#8a5a44', 0.04); tuft.position.set(0, 0.36, -0.66); tuft.rotation.x = 0.4; root.add(tuft);
  const faceTex = canvasTex(200, 200, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.rotation.x = -Math.PI / 2; face.position.set(0, 0.405, -0.46); root.add(face);
  const hand = new THREE.Group(); hand.position.set(0.2, 0.26, -0.12); root.add(hand);
  const arm = box(0.12, 0.26, 0.12, std('#ffc6d9'), 0.05); arm.position.y = 0.1; hand.add(arm);
  const fist = box(0.14, 0.12, 0.14, skin, 0.05); fist.position.y = 0.26; hand.add(fist);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root, faceTex,
    update(t, o = {}) {
      root.visible = true;
      root.scale.set(1, 1 + 0.03 * Math.sin(t * 3.2), 1);
      hand.rotation.set(-0.3 + 0.25 * Math.sin(t * 1.4), 0, -0.4 + 0.15 * Math.sin(t * 2.1));
      const g = faceTex.userData.g; g.clearRect(0, 0, 200, 200);
      g.fillStyle = 'rgba(246,128,150,0.6)'; for (const x of [40, 160]) { g.beginPath(); g.ellipse(x, 130, 20, 11, 0, 0, 7); g.fill(); }
      g.strokeStyle = '#3a2230'; g.lineWidth = 6; g.lineCap = 'round';
      for (const ex of [62, 138]) {
        if (o.awake) { g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex, 96, 13, 16, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 4, 90, 5, 0, 7); g.fill(); }
        else { g.beginPath(); g.arc(ex, 90, 15, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      }
      g.strokeStyle = '#d2556f'; g.beginPath(); g.arc(100, 128, 12, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 特写用的手 (手心朝下, 手指朝 +x, curl 让手指往下弯)
export function makeHand({ skin = '#f7d3bd', sleeve = '#3fb0a0', ring = false, spots = false } = {}) {
  const root = new THREE.Group(); const sk = std(skin);
  const slv = box(0.5, 0.42, 0.62, sleeve, 0.12); slv.position.x = -0.72; root.add(slv);
  const wrist = box(0.36, 0.2, 0.42, sk, 0.08); wrist.position.x = -0.36; root.add(wrist);
  const palm = box(0.52, 0.18, 0.5, sk, 0.08); root.add(palm);
  const fingers = [];
  [-0.18, -0.06, 0.06, 0.18].forEach((z, i) => {
    const len = [0.24, 0.3, 0.32, 0.29][i];
    const f1 = new THREE.Group(); f1.position.set(0.24, 0, z); root.add(f1);
    const b1 = box(len, 0.13, 0.11, sk, 0.05); b1.position.x = len / 2; f1.add(b1);
    const f2 = new THREE.Group(); f2.position.x = len; f1.add(f2);
    const b2 = box(0.18, 0.12, 0.105, sk, 0.05); b2.position.x = 0.08; f2.add(b2);
    const nail = box(0.05, 0.012, 0.065, '#f8d2cf', 0.005); nail.position.set(0.12, 0.058, 0); f2.add(nail);
    if (ring && i === 1) { const r = mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), std('#f2c14e', { metalness: 0.7, roughness: 0.3 })); r.rotation.y = Math.PI / 2; r.position.x = len * 0.55; f1.add(r); }
    fingers.push([f1, f2]);
  });
  const th = new THREE.Group(); th.position.set(0.0, -0.02, 0.26); th.rotation.y = -0.8; root.add(th);
  const tb = box(0.26, 0.13, 0.13, sk, 0.05); tb.position.x = 0.13; th.add(tb);
  if (spots) for (const [x, z] of [[-0.05, -0.1], [0.1, 0.12], [-0.3, 0.05]]) { const s = box(0.05, 0.01, 0.05, '#d9a88f', 0.01); s.position.set(x, x < -0.2 ? 0.105 : 0.095, z); root.add(s); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root,
    curl(arr, thumb = 0) { fingers.forEach(([a, b], i) => { const c = Array.isArray(arr) ? arr[i] : arr; a.rotation.z = -c; b.rotation.z = -c * 1.1; }); th.rotation.z = -thumb; },
  };
}

// ------------------------------------------------------------------ 小鸟 (摇篮上方的挂饰 / 发卡 / 窗外飞的鸟)
export function makeBird(color = '#ffd54a', s = 1) {
  const root = new THREE.Group(); root.scale.setScalar(s);
  const c = std(color), w = std(new THREE.Color(color).offsetHSL(0, 0, -0.08)), beak = std('#ff9a3d'), ink = std('#2a1a22');
  const b = box(0.34, 0.28, 0.4, c, 0.12); root.add(b);
  const hd = box(0.26, 0.24, 0.24, c, 0.09); hd.position.set(0, 0.2, 0.18); root.add(hd);
  const bk = mesh(new THREE.ConeGeometry(0.06, 0.14, 4), beak); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.18, 0.36); root.add(bk);
  for (const sx of [-1, 1]) { const e = box(0.03, 0.06, 0.04, ink, 0.01); e.position.set(sx * 0.13, 0.24, 0.24); root.add(e); }
  const tail = box(0.18, 0.06, 0.18, w, 0.03); tail.position.set(0, 0.06, -0.26); tail.rotation.x = -0.4; root.add(tail);
  const wings = [];
  for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.17, 0.08, 0); root.add(p); const wg = box(0.3, 0.05, 0.26, w, 0.02); wg.position.x = sx * 0.14; p.add(wg); wings.push(p); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, update(t, flap = 1) { wings.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * flap * 0.7 * Math.sin(t * 9); }); } };
}
