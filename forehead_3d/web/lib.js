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
    if (s.eyes === 'closed') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 56, ey + 4); g.quadraticCurveTo(ex, ey + 44, ex + 56, ey + 4); g.stroke();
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
  const chains = []; for (let i = 0; i < 1; i++) { const c = makeChain(); tailBase.add(c.root); chains.push(c); }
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

  // 配饰: 歪戴的粉色棒球帽 + 蓝色小鱼领巾
  const cap = makeCap('#f27c9b', '#e5658a'); cap.position.set(0.02, 1.0, 0.0); cap.rotation.set(0.0, 1.15, 0.2); cap.scale.setScalar(0.95); headPivot.add(cap);
  const band = mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshStandardMaterial({ map: bandanaTex, transparent: true, side: THREE.DoubleSide, roughness: 0.85, alphaTest: 0.5 }));
  band.position.set(0, 0.47, 0.64); band.rotation.x = -0.12; bodyPivot.add(band);
  const collar = mesh(rbox(1.02, 0.1, 0.9, 0.04), std('#5b86c9')); collar.position.set(0, 0.8, 0.12); bodyPivot.add(collar);
  // 额头 / 脸颊 / 下巴 锚点 (气味腺位置)
  const anchors = {};
  for (const [k, p] of Object.entries({ forehead: [0, 0.82, 0.6], cheekL: [-0.6, 0.26, 0.35], cheekR: [0.6, 0.26, 0.35], chin: [0, -0.02, 0.5], templeL: [-0.42, 0.86, 0.6], templeR: [0.42, 0.86, 0.6], nose: [0, 0.3, 0.62] })) {
    const a = new THREE.Object3D(); a.position.set(...p); headPivot.add(a); anchors[k] = a;
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  const api = {
    root, bodyPivot, headPivot, ears, legs, chains, anchors, cap, knot, prop, rotor, faceTex, st, tailBase,
    // o: yaw/pitch/tilt (头), ears (0..1 飞机耳), eyes, look, mouth, tails:{mode,...}, walk, hop
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.3) * 0.015;
      const pr = (o.purr || 0) * 0.006 * Math.sin(t * 157);
      bodyPivot.scale.set(1 + br + pr, 1 - br - pr, 1 + br);
      headPivot.position.set(0, 0.78 + (o.headUp || 0), 0.12 + (o.push || 0));
      // 扭头: 自然摆动 + 指定角度
      const idle = o.still ? 0.25 : 1;
      headPivot.rotation.set((o.pitch || 0) + idle * 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + idle * 0.12 * Math.sin(t * 1.1), (o.tilt || 0) + idle * 0.08 * Math.sin(t * 1.6));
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
      legs.forEach((l, i) => { l.rotation.x = o.lie ? -1.35 : (o.walk || 0) * 0.5 * Math.sin(t * (o.walkHz || 9) + i * Math.PI); });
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
        if (tm === 'single') { lean = o.tailLean ?? -0.25; amp = o.tailAmp ?? 0.12; side = o.tailSide || 0; curl = o.tailCurl ?? 0.1; hz = o.tailHz ?? 1.2; }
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
      bodyPivot.position.y = jy + (o.dropY || 0) - (o.lie ? 0.3 : 0);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = o.open ?? 1;
      if (o.open == null && st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}


// ------------------------------------------------------------------ 配饰: 棒球帽 (主人和 Moer 同款) / 小鱼领巾
export function makeCap(col = '#f27c9b', dk = '#e5658a') {
  const g = new THREE.Group(), m = std(col), md = std(dk);
  const dome = mesh(rbox(0.66, 0.26, 0.6, 0.12), m); dome.position.y = 0.11; g.add(dome);
  const top = mesh(rbox(0.52, 0.08, 0.46, 0.04), m); top.position.y = 0.26; g.add(top);
  const btn = box(0.08, 0.05, 0.08, '#ffffff', 0.02); btn.position.y = 0.32; g.add(btn);
  const brim = mesh(rbox(0.6, 0.045, 0.36, 0.02), md); brim.position.set(0, 0.0, 0.42); brim.rotation.x = 0.08; g.add(brim);
  const badge = box(0.2, 0.15, 0.03, '#ffffff', 0.015); badge.position.set(0, 0.13, 0.305); g.add(badge);
  const dia = box(0.08, 0.08, 0.03, '#e8507c', 0.01); dia.rotation.z = Math.PI / 4; dia.position.set(0, 0.13, 0.322); g.add(dia);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export const bandanaTex = canvasTex(400, 248, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#5b86c9'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w / 2, h); g.closePath(); g.fill();
  g.save(); g.clip();
  for (const [x, y, c, a] of [[200, 50, '#f08aa6', 0.1], [120, 30, '#ffffff', -0.2], [280, 34, '#ffffff', 0.25], [200, 140, '#ffffff', 0.1], [150, 95, '#f08aa6', -0.4], [250, 100, '#f08aa6', 0.3]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 0, 26, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(22, 0); g.lineTo(40, -12); g.lineTo(40, 12); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(40,70,130,0.5)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.stroke();
  g.restore();
});

// ------------------------------------------------------------------ 主人: 长卷发 + 粉色棒球帽 + 爱心大T + 牛仔短裤 (参考图 E)
const SKIN = '#f3cdb3';
function drawOwnerFace(g, s) {
  const w = 320, h = 300; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(244,128,150,0.5)';
  for (const x of [62, 258]) { g.beginPath(); g.ellipse(x, 196, 32, 16, 0, 0, 7); g.fill(); }
  const shut = s.eyes === 'closed' || s.blink;
  for (const [ex, sx] of [[100, -1], [220, 1]]) {
    const ey = 142;
    // 细眉毛
    g.strokeStyle = '#5a3322'; g.lineWidth = 5; g.lineCap = 'round';
    const by = s.shock ? 70 : s.eyes === 'closed' ? 86 : 80;
    g.beginPath(); g.moveTo(ex - 24, by + 4); g.quadraticCurveTo(ex, by - 8, ex + 24, by + 4); g.stroke();
    if (shut) {   // 闭眼: 弯弯的笑眼 + 睫毛
      g.strokeStyle = '#3a2028'; g.lineWidth = 7;
      g.beginPath(); g.arc(ex, ey - 4, 26, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(ex + sx * 24, ey + 6); g.lineTo(ex + sx * 34, ey); g.stroke();
      continue;
    }
    const k = s.shock ? 1.15 : 1, lx = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 31 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#5c3020'; g.beginPath(); g.ellipse(ex + lx, ey + 4, 25 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#8b5236'; g.beginPath(); g.ellipse(ex + lx, ey + 10, 18 * k, 22 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#24131a'; g.beginPath(); g.ellipse(ex + lx, ey + 6, s.shock ? 8 : 12, s.shock ? 11 : 16, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + lx, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 11 + lx, ey + 18, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#24131a'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 32 * k, 39 * k, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    g.lineWidth = 4;
    for (const [a, b] of [[-26, -30], [-16, -22], [-6, -14]]) { g.beginPath(); g.moveTo(ex + sx * 28, ey + a + 4); g.lineTo(ex + sx * 42, ey + b - 8); g.stroke(); }
  }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(160, 232, 12, 15, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d24a6a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(160, 210, 18, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke(); }
}
const heartShirt = (base, seed) => {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const heart = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9);
      g.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.6, y - s * 0.9, x, y - s * 0.3);
      g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.2, y + s * 0.1, x, y + s * 0.9); g.fill(); };
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++)
      heart(gx * 85 + 30 + (gy % 2) * 40 + r() * 10, gy * 85 + 35 + r() * 10, 15, (gx + gy) % 2 ? '#f07898' : '#ffffff');
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export function makeOwner() {
  const root = new THREE.Group();
  const skin = std(SKIN), shirt = std('#ffffff', { map: heartShirt('#6d98d4', 3) }), hem = std('#4f7cc4');
  const denim = std('#93b2da'), cuff = std('#7398cd'), hair = std('#8b4e2b'), hairHi = std('#a5643b'), hairDk = std('#6e3a1f');
  // 下半身: 胯 + 两条腿 (可坐下)
  const hip = new THREE.Group(); hip.position.y = 1.22; root.add(hip);
  const shortsTop = mesh(rbox(0.74, 0.24, 0.46, 0.06), denim); shortsTop.position.y = 0.02; hip.add(shortsTop);
  const legs = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.x = sx * 0.17; hip.add(lp);
    const sh = mesh(rbox(0.34, 0.34, 0.44, 0.06), denim); sh.position.y = -0.14; lp.add(sh);
    const cf = mesh(rbox(0.36, 0.08, 0.46, 0.03), cuff); cf.position.y = -0.3; lp.add(cf);
    const lg = mesh(rbox(0.22, 0.74, 0.24, 0.06), skin); lg.position.y = -0.68; lp.add(lg);
    const shoe = box(0.3, 0.18, 0.42, '#fbf5f6', 0.06); shoe.position.set(0, -1.12, 0.05); lp.add(shoe);
    const stripe = box(0.31, 0.04, 0.2, '#f27c9b', 0.01); stripe.position.set(0, -1.08, 0.1); lp.add(stripe);
    legs.push(lp);
  }
  // 上半身 (腰部可前倾)
  const upper = new THREE.Group(); upper.position.y = 1.22; root.add(upper);
  const hemB = mesh(rbox(0.88, 0.12, 0.54, 0.05), hem); hemB.position.y = 0.14; upper.add(hemB);
  const torso = mesh(rbox(0.84, 0.82, 0.5, 0.1), shirt); torso.position.y = 0.58; upper.add(torso);
  const neckB = box(0.36, 0.05, 0.12, hem, 0.02); neckB.position.set(0, 0.98, 0.2); upper.add(neckB);
  const neck = box(0.2, 0.16, 0.18, skin, 0.05); neck.position.y = 1.04; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 0.9, 0); upper.add(piv);
    const sl = mesh(rbox(0.32, 0.32, 0.34, 0.08), shirt); sl.position.y = -0.1; piv.add(sl);
    const a = box(0.17, 0.6, 0.19, skin, 0.06); a.position.y = -0.5; piv.add(a);
    const hnd = box(0.21, 0.21, 0.23, skin, 0.07); hnd.position.y = -0.86; piv.add(hnd);
    const ha = new THREE.Object3D(); ha.position.y = -0.92; piv.add(ha);
    arms.push({ piv, hand: ha });
  }
  // 头
  const head = new THREE.Group(); head.position.y = 1.1; upper.add(head);
  const hb = box(0.9, 0.86, 0.8, skin, 0.1); hb.position.y = 0.44; head.add(hb);
  const faceTex = canvasTex(320, 300, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.79), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.405); head.add(face);
  const fa = new THREE.Object3D(); fa.position.set(0, 0.68, 0.43); head.add(fa);
  // 头发: 头顶 + 斜刘海 + 两侧卷发链 + 背后卷发
  const top = box(1.0, 0.2, 0.9, hair, 0.08); top.position.y = 0.88; head.add(top);
  const bangs = [[-0.3, 0.76, 0.3, 0.2, 0.0], [-0.05, 0.74, 0.32, 0.22, 0.15], [0.22, 0.78, 0.36, 0.16, 0.25]];
  for (const [x, y, w, h, rz] of bangs) { const b = box(w, h, 0.1, hairHi, 0.04); b.position.set(x, y, 0.42); b.rotation.z = rz; head.add(b); }
  const side = box(0.1, 0.5, 0.7, hair, 0.04);
  for (const sx of [-1, 1]) { const s_ = side.clone(); s_.position.set(sx * 0.48, 0.6, -0.02); head.add(s_); }
  const back = box(0.96, 0.75, 0.16, hair, 0.06); back.position.set(0, 0.55, -0.44); head.add(back);
  const curls = [];
  const curlChain = (x, z, n, mat2) => {
    const r0 = new THREE.Group(); r0.position.set(x, 0.62, z); head.add(r0); let p = r0; const segs = [];
    for (let i = 0; i < n; i++) {
      const s_ = new THREE.Group(); s_.position.y = i ? -0.22 : 0; p.add(s_);
      const c = box(0.2, 0.24, 0.2, i % 2 ? mat2 : hair, 0.06); c.position.set((i % 2 ? 0.035 : -0.035) * Math.sign(x || 1), -0.11, 0); s_.add(c);
      s_.rotation.z = (i % 2 ? 0.12 : -0.12); p = s_; segs.push(s_);
    }
    curls.push({ r0, segs, ph: x * 3 + z * 5 }); return r0;
  };
  for (const sx of [-1, 1]) { curlChain(sx * 0.5, 0.18, 5, hairHi); curlChain(sx * 0.52, -0.15, 6, hairDk); }
  for (const x of [-0.33, -0.11, 0.11, 0.33]) curlChain(x, -0.46, 6, x < 0 ? hairHi : hairDk);
  // 粉色棒球帽 (在家反戴, 好让额头空出来)
  const cap = makeCap(); cap.position.set(0, 0.86, 0); cap.rotation.y = Math.PI; cap.scale.set(1.45, 1.15, 1.45); head.add(cap);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, eyes: 'normal' };
  return {
    root, head, upper, hip, arms, legs, forehead: fa, cap,
    // o: sit, lean, pitch, yaw, tilt, eyes('normal'|'closed'), shock, look, armL/armR {x,z}, lie
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.4);
      upper.scale.set(1, 1 + 0.008 * br, 1);
      st.eyes = o.eyes || 'normal'; st.shock = !!o.shock; st.look = o.look ?? 0.5 * Math.sin(t * 0.7);
      st.blink = st.eyes === 'normal' && (t % 3.1) < 0.12 && !o.shock;
      drawOwnerFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const still = o.still ? 0.2 : 1;
      legs.forEach((l, i) => { l.rotation.set(o.sit ? -Math.PI / 2 : 0, 0, o.sit ? (i ? -0.12 : 0.12) : 0); });
      upper.rotation.set((o.lean || 0) + still * 0.015 * br, 0, 0);
      head.rotation.set((o.pitch || 0) + still * 0.03 * Math.sin(t * 1.3), (o.yaw ?? 0) + still * 0.08 * Math.sin(t * 0.8), (o.tilt || 0) + still * 0.04 * Math.sin(t * 1.1));
      const A = [o.armL || { x: 0, z: -0.12 }, o.armR || { x: 0, z: 0.12 }];
      arms.forEach((a, i) => { a.piv.rotation.set(A[i].x + 0.03 * br, A[i].y || 0, A[i].z); });
      curls.forEach(c => { c.r0.rotation.x = 0.06 * Math.sin(t * 1.6 + c.ph) - (o.lean || 0) * 0.6; c.segs.forEach((s_, j) => { s_.rotation.x = 0.05 * Math.sin(t * 2 + j + c.ph); }); });
    },
  };
}

// 气味粒子池 (小发光点)
export function makeMotes(n, scene) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#ff9fc4', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.visible = false; scene.add(s); arr.push(s);
  }
  return arr;
}
