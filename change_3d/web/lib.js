// 共享工具 + 3D 角色: 粉色方块猫 / 主人 / 金色方块狗狗 / 金发麻花辫主人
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
export const CAT = { head: '#fde0e9', body: '#fbd3e0', ear: '#f294b5', earIn: '#ffe1ea', paw: '#fde0e9', tail: '#f9c3d5', tip: '#f094b4', muzzle: '#f5b39c', fish: ['#e0709a', '#ffffff', '#9fc8f2', '#f59a7a'], glow: 0.14 };
// 金色猫: 蜂蜜金身体 + 奶油色耳内/嘴套, 小鱼换成白/粉/蓝/深金
export const CAT_GOLD = { head: '#f9d77a', body: '#f4c860', ear: '#e09a2a', earIn: '#fff0c4', paw: '#f9d77a', tail: '#efbb4c', tip: '#d98f22', muzzle: '#fff0cc', fish: ['#ffffff', '#ff8fb0', '#8fc4f2', '#d98a1e'], glow: 0.16 };
// 银色猫: 银白身体 + 蓝灰耳朵/尾巴尖, 小鱼是白/浅蓝/粉/深银
export const CAT_SILVER = { head: '#e3e8f1', body: '#cfd7e5', ear: '#a3aec4', earIn: '#ffffff', paw: '#e3e8f1', tail: '#c0c9da', tip: '#97a2ba', muzzle: '#ffffff', fish: ['#ffffff', '#8fb8f0', '#f6a0bd', '#8d98b0'], glow: 0.18 };

export function drawFace(g, s, P = CAT) {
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
    if (s.eyes === 'sleep') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 52, ey); g.lineTo(ex, ey + 34); g.lineTo(ex + 52, ey); g.stroke();
      continue;
    }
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
  g.fillStyle = P.muzzle; g.beginPath(); g.roundRect(198, 300, 124, 74, 10); g.fill();
  g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(226, 290, 68, 34, 8); g.fill();
  g.strokeStyle = '#a3466c'; g.lineWidth = 7; g.lineCap = 'round';
  if (s.mouth === 'w') { g.beginPath(); g.moveTo(228, 344); g.lineTo(244, 356); g.lineTo(260, 344); g.lineTo(276, 356); g.lineTo(292, 344); g.stroke(); }
  else if (s.mouth === 'o') { g.fillStyle = '#a3466c'; g.beginPath(); g.roundRect(240, 336, 40, 34, 10); g.fill(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(236, 350); g.lineTo(284, 350); g.stroke(); }
}

// 身体花纹: 小鱼 (深粉/白/浅蓝, 方向各不相同)
const fishTex = CAT => { const speckTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = CAT.body; g.fillRect(0, 0, w, h);
  const r = rng(5), cols = CAT.fish;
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
speckTex.wrapS = speckTex.wrapT = THREE.RepeatWrapping; return speckTex; };

function makeChain(tailMat, tipMat, n = 7, segLen = 0.2, w = 0.16) {
  const root = new THREE.Group(); let p = root; const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.position.y = i === 0 ? 0 : segLen;
    const ww = w * (1 - i * 0.05);
    const m = mesh(rbox(ww, segLen + 0.05, ww, 0.05), i >= n - 2 ? tipMat : tailMat); m.position.y = segLen / 2;
    s.add(m); p.add(s); p = s; segs.push(s);
  }
  return { root, segs };
}

export function makeCat(CAT_ = CAT) {
  const CAT = CAT_, speckTex = fishTex(CAT), tailMat = std(CAT.tail), tipMat = std(CAT.tip);
  const root = new THREE.Group();
  const bodyMat = std('#ffffff', { map: speckTex });
  const headMat = std(CAT.head, { emissive: new THREE.Color(CAT.head), emissiveIntensity: CAT.glow });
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
  const chains = []; for (let i = 0; i < 120; i++) { const c = makeChain(tailMat, tipMat); tailBase.add(c.root); chains.push(c); }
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
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.5 * Math.sin(t * 9 + i * Math.PI)
        - (i === 1 ? (o.paw || 0) * 1.6 : 0) - (o.knead || 0) * 0.35 * Math.max(0, Math.sin(t * 7 + i * Math.PI)); });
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
      drawFace(faceTex.userData.g, st, CAT); faceTex.needsUpdate = true;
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

// ------------------------------------------------------------------ 金色方块狗狗 (金毛: 金色身体 + 奶油色嘴套/胸毛/爪子, 垂耳, 吐舌头, 摇尾巴)
export const DOG = { fur: '#f0b23e', light: '#ffe2a6', dark: '#d58f24', ear: '#cf8a22', nose: '#2a1a1c', tongue: '#ff7f9c', collar: '#e8587e', tag: '#ffd84a', tagGlow: '#ffb300', spec: 'rgba(200,130,30,0.14)', print: 'rgba(255,236,190,0.85)', glow: 0.1 };
// 银色狗狗: 银灰身体 + 白色嘴套/爪子, 深一点的灰耳朵, 浅蓝项圈 + 银牌
export const DOG_SILVER = { fur: '#d3dae6', light: '#ffffff', dark: '#aeb8ca', ear: '#9ea9bf', nose: '#2a2430', tongue: '#ff7f9c', collar: '#6fa8e8', tag: '#eef2f8', tagGlow: '#cfe0ff', spec: 'rgba(130,145,175,0.2)', print: 'rgba(255,255,255,0.95)', glow: 0.2 };

function drawDogFace(g, s, P) {
  const w = 480, h = 420; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(240,110,120,0.6)';
  for (const x of [40, 372]) { g.beginPath(); g.roundRect(x, 250, 68, 30, 8); g.fill(); }
  // 奶油色眉毛点 (金毛的小特征)
  g.fillStyle = P.light;
  for (const ex of [140, 340]) { g.beginPath(); g.roundRect(ex - 30 - (s.brow || 0) * 0, 54 - (s.brow || 0) * 14, 60, 26, 10); g.fill(); }
  for (const ex of [140, 340]) {
    const ey = 165, lx = s.look * 12, ly = s.lookY * 8;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#2a1a1c'; g.lineWidth = 20; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 46, ey + 26); g.lineTo(ex, ey - 18); g.lineTo(ex + 46, ey + 26); g.stroke();
      continue;
    }
    const open = s.open, eh = 130 * open, top = ey - 65 + (1 - open) * 60;
    if (eh < 12) { g.fillStyle = '#2a1a1c'; g.fillRect(ex - 54, ey - 6, 108, 13); continue; }
    g.fillStyle = '#2a1a1c'; g.beginPath(); g.roundRect(ex - 54, top, 108, eh, 14); g.fill();
    if (open > 0.6) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 36 + lx, top + 16 + ly, 36, 36);
      g.fillRect(ex + 12 + lx, top + 76 + ly, 20, 20);
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex - 14 + lx, top + 84 + ly, 11, 11); g.globalAlpha = 1; }
    }
  }
}
// 身体花纹: 奶油色小爪印 + 小骨头 (淡淡的, 不抢戏)
const furTex = P => { const t = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = P.fur; g.fillRect(0, 0, w, h);
  const r = rng(12);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : P.spec; g.fillRect(r() * w, r() * h, 2 + r() * 10, 2); }  // 毛丝
  const paw = (x, y, s, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = P.print;
    g.beginPath(); g.ellipse(0, 4, 9, 7, 0, 0, 7); g.fill();
    for (const [tx, ty] of [[-9, -6], [-3, -11], [3, -11], [9, -6]]) { g.beginPath(); g.ellipse(tx, ty, 3, 3.6, 0, 0, 7); g.fill(); }
    g.restore();
  };
  const bone = (x, y, s, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = 'rgba(255,248,230,0.9)';
    g.fillRect(-11, -3, 22, 6); for (const [bx, by] of [[-12, -4], [-12, 4], [12, -4], [12, 4]]) { g.beginPath(); g.arc(bx, by, 4.2, 0, 7); g.fill(); }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 40 + (gy % 2) * 50 + r() * 20, y = gy * 128 + 40 + r() * 40, a = (r() - 0.5) * 1.4;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) ((gx + gy) % 2 ? bone : paw)(x + dx, y + dy, 1.5, a);
  }
});
t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function makeDog(DOG_ = DOG) {
  const DOG = DOG_;
  const root = new THREE.Group();
  const fur = std('#ffffff', { map: furTex(DOG) }), furPlain = std(DOG.fur, { emissive: new THREE.Color(DOG.fur), emissiveIntensity: DOG.glow });
  const light = std(DOG.light), dark = std(DOG.dark), earMat = std(DOG.ear), ink = std(DOG.nose, { roughness: 0.35 });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.98, 0.74, 1.45, 0.1), fur); body.position.set(0, 0.86, -0.42); bodyPivot.add(body);
  const belly = box(0.82, 0.12, 1.2, light, 0.05); belly.position.set(0, 0.5, -0.42); bodyPivot.add(belly);
  const chest = box(0.7, 0.5, 0.2, light, 0.08); chest.position.set(0, 0.86, 0.3); bodyPivot.add(chest);
  // 四条腿 (髋/肩可转) + 奶油色爪子
  const legs = [];
  for (const [sx, z] of [[-1, 0.1], [1, 0.1], [-1, -0.95], [1, -0.95]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.62, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.26, 0.5, 0.28, 0.06), furPlain); l.position.y = -0.27; piv.add(l);
    const p = box(0.3, 0.12, 0.34, light, 0.05); p.position.set(0, -0.56, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节, 根部金色, 末端蓬松奶油色
  const tailPiv = new THREE.Group(); tailPiv.position.set(0, 1.12, -1.1); bodyPivot.add(tailPiv);
  const tsegs = []; { let p = tailPiv;
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Group(); s.position.y = i ? 0.17 : 0; p.add(s); p = s; tsegs.push(s);
      const ww = 0.15 + i * 0.018;
      const m = mesh(rbox(ww, 0.22, ww, 0.05), i >= 4 ? light : i % 2 ? furPlain : dark); m.position.y = 0.09; s.add(m);
    } }
  // 项圈 + 金色小牌
  const collar = box(0.86, 0.12, 0.74, DOG.collar, 0.05); collar.position.set(0, 1.18, 0.14); bodyPivot.add(collar);
  const tag = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20), std(DOG.tag, { metalness: 0.5, roughness: 0.3, emissive: new THREE.Color(DOG.tagGlow), emissiveIntensity: 0.25 }));
  tag.rotation.x = Math.PI / 2; tag.position.set(0, 1.06, 0.53); bodyPivot.add(tag);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.2, 0.22); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.14, 0.98, 0.92, 0.1), furPlain); head.position.set(0, 0.42, 0.06); headPivot.add(head);
  const faceTex = canvasTex(480, 420, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.945), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.525); headPivot.add(face);
  // 立体嘴套 + 黑鼻子 + 嘴 + 舌头
  const muzzle = box(0.6, 0.36, 0.34, light, 0.1); muzzle.position.set(0, 0.14, 0.66); headPivot.add(muzzle);
  const nose = box(0.26, 0.15, 0.12, ink, 0.05); nose.position.set(0, 0.29, 0.84); headPivot.add(nose);
  const noseHi = box(0.08, 0.04, 0.02, '#ffffff', 0.01); noseHi.position.set(-0.06, 0.33, 0.9); headPivot.add(noseHi);
  const mouthTex = canvasTex(240, 140, () => {});
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.33), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouth.position.set(0, 0.13, 0.832); headPivot.add(mouth);
  const tongueG = new THREE.Group(); tongueG.position.set(0, 0.04, 0.8); headPivot.add(tongueG);
  const tongue = box(0.18, 0.24, 0.06, DOG.tongue, 0.04); tongue.position.y = -0.1; tongueG.add(tongue);
  const tLine = box(0.02, 0.15, 0.065, '#e0566f', 0.008); tLine.position.y = -0.1; tongueG.add(tLine);
  // 垂耳 (会甩)
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.56, 0.78, 0.1); headPivot.add(ep);
    const e = mesh(rbox(0.2, 0.6, 0.46, 0.08), earMat); e.position.set(sx * 0.06, -0.26, 0); ep.add(e);
    ears.push(ep);
  }
  // 头顶一小撮毛
  const tuft = new THREE.Group(); tuft.position.set(0, 0.92, 0.1); headPivot.add(tuft);
  for (let i = 0; i < 3; i++) { const f = box(0.12, 0.2, 0.12, i === 1 ? DOG.light : DOG.fur, 0.04); f.position.set((i - 1) * 0.1, 0.06, 0); f.rotation.z = (1 - i) * 0.4; tuft.add(f); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, brow: 0 };
  const drawMouth = (g, open) => {
    g.clearRect(0, 0, 240, 140); g.strokeStyle = '#7a3a2c'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(120, 26); g.lineTo(120, 66); g.stroke();
    g.beginPath(); g.moveTo(60, 62); g.quadraticCurveTo(90, 96 + open * 20, 120, 66); g.quadraticCurveTo(150, 96 + open * 20, 180, 62); g.stroke();
  };
  return {
    root, bodyPivot, headPivot, ears, legs, tailPiv, tsegs, faceTex, st,
    // o: yaw/pitch/tilt, eyes (normal/happy), look, wag (摇尾巴强度 0..1), walk/run, hop, dropY, tongue (0..1), perk (耳朵竖起来)
    update(t, o = {}) {
      root.visible = true;
      const pant = o.tongue ?? 1;
      const br = Math.sin(t * (pant > 0.5 ? 7 : 2.3)) * (pant > 0.5 ? 0.012 : 0.015);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + 0.12 * Math.sin(t * 1.1), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      // 垂耳: 跟着头甩, 兴奋时往上翘
      const run = o.run || 0, walk = o.walk || 0;
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flap = 0.12 * Math.sin(t * 2.2 + i) + run * 0.35 * Math.sin(t * 16 + i) + walk * 0.15 * Math.sin(t * 9);
        ep.rotation.set(0.1 * Math.sin(t * 1.4 + i) - run * 0.5, 0, sx * (0.12 + (o.perk || 0) * 0.9 + flap));
      });
      // 腿: 走 / 跑
      const hz = run ? 16 : 9, amp = run ? 0.75 : walk * 0.5;
      legs.forEach((l, i) => { l.rotation.x = amp * Math.sin(t * hz + (i < 2 ? 0 : Math.PI) + (i % 2) * (run ? 0.6 : Math.PI)); });
      // 尾巴: 往上翘, 左右摇 (wag 越大越快)
      const wag = o.wag ?? 0.5, whz = 1.5 + wag * 5.5, wamp = 0.12 + wag * 0.32;
      tailPiv.rotation.set(-0.55 - wag * 0.25, wamp * 1.6 * Math.sin(2 * Math.PI * whz * t), 0);
      tsegs.forEach((s, j) => { s.rotation.z = wamp * Math.sin(2 * Math.PI * whz * t - j * 0.7); s.rotation.x = j > 2 ? -0.12 : 0; });
      // 舌头一伸一缩 (喘气)
      tongueG.visible = pant > 0.02; tongueG.scale.set(1, pant * (0.85 + 0.15 * Math.sin(t * 14)), 1); tongueG.rotation.x = 0.15 * Math.sin(t * 7);
      tuft.rotation.z = 0.15 * Math.sin(t * 3); tuft.rotation.x = run * 0.4;
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + run * 0.08 * Math.abs(Math.sin(t * 8)) + (o.dropY || 0);
      bodyPivot.rotation.x = run * 0.08 * Math.sin(t * 16);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, brow: o.brow || 0, shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st, DOG); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, pant); mouthTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 金发麻花辫主人 (金色长辫子 ×2 + 粉色发绳, 金黄色连衣裙, 蓝眼睛)
function drawBraidGirlFace(g, s, C) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  if (!C.hanfu) {   // 鼻尖小雀斑
    g.fillStyle = 'rgba(205,130,90,0.55)';
    for (const [x, y] of [[118, 178], [128, 186], [172, 178], [182, 186], [108, 188], [192, 188]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  } else {          // 额头花钿 (红色小花)
    g.fillStyle = '#e0354f';
    for (let k = 0; k < 3; k++) { g.save(); g.translate(150, 44); g.rotate((k - 1) * 0.55); g.beginPath(); g.ellipse(0, -10, 5, 11, 0, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.arc(150, 50, 4, 0, 7); g.fill();
  }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink || s.happy) {
      g.strokeStyle = '#4a2c1c'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); if (s.happy) g.arc(ex, ey + 12, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      continue;
    }
    const k = s.shock ? 1.15 : 1, lx = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    const iris = g.createLinearGradient(0, ey - 30, 0, ey + 34); iris.addColorStop(0, C.iris[0]); iris.addColorStop(1, C.iris[1]);
    g.fillStyle = iris; g.beginPath(); g.ellipse(ex + lx, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#1d2440'; g.beginPath(); g.ellipse(ex + lx, ey + 6, s.shock ? 9 : 13, s.shock ? 12 : 18, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + lx, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + lx, ey + 18, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#4a2c1c'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
  }
  g.strokeStyle = C.brow; g.lineWidth = C.hanfu ? 5 : 6; g.lineCap = 'round';
  if (C.hanfu && !s.sad && !s.shock) for (const [ex, sx] of [[95, -1], [205, 1]]) { g.beginPath(); g.moveTo(ex - sx * 22, 84); g.quadraticCurveTo(ex, 70, ex + sx * 30, 80); g.stroke(); }   // 柳叶眉
  else if (s.sad) for (const [ex, sx] of [[95, -1], [205, 1]]) { g.beginPath(); g.moveTo(ex + sx * 22, 84); g.lineTo(ex - sx * 20, 70); g.stroke(); }
  else for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, s.shock ? 70 : 80); g.quadraticCurveTo(ex, s.shock ? 60 : 72, ex + 22, s.shock ? 70 : 80); g.stroke(); }
  if (s.sad) { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 228, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (s.happy || s.laugh) { g.fillStyle = '#d2556f'; g.beginPath(); g.arc(150, 204, 22, 0, Math.PI); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(134, 204, 32, 6); }
  else if (C.hanfu) { g.fillStyle = '#d8394f'; g.beginPath(); g.ellipse(150, 212, 13, 7, 0, 0, Math.PI); g.fill(); g.beginPath(); g.ellipse(144, 211, 7, 4, 0, Math.PI, 7); g.ellipse(156, 211, 7, 4, 0, Math.PI, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}

export const GIRL_GOLD = { dress: '#fff4e0', dressDk: '#f0a830', sleeve: '#ffd86a', hair: '#e8ad35', hairHi: '#f8d36c', hairDk: '#c98c22', iris: ['#2f6fb8', '#69b8ee'], brow: '#c99230', glow: 0.08 };
// 银发主人: 银白麻花辫, 冰蓝连衣裙 + 蓝灰边, 紫蓝色眼睛
export const GIRL_SILVER = { dress: '#e3ecff', dressDk: '#8fa6d6', sleeve: '#c9d8f6', hair: '#d9dfea', hairHi: '#ffffff', hairDk: '#a9b2c6', iris: ['#5a4fb8', '#9fa8f0'], brow: '#8e96a8', glow: 0.18 };
// 嫦娥: 银白麻花辫 + 白色古装长裙 (交领、宽袖、腰封、纱质外裙、宫绦)
export const GIRL_CHANGE = { ...GIRL_SILVER, hair: '#2b2230', hairHi: '#3e3247', hairDk: '#1d1721', iris: ['#2a1a1a', '#6b4434'], brow: '#2b2230', glow: 0.04,
  dress: '#fbfbff', dressDk: '#f3a6c2', sleeve: '#f3f6ff', gauze: '#ffeef6', sash: '#9fd0f2', hanfu: true };
export function makeBraidGirl(C = GIRL_GOLD) {
  const root = new THREE.Group();
  const dress = std(C.dress), dressDk = std(C.dressDk), skin = std('#f9d8c2');
  const hair = std(C.hair, { emissive: new THREE.Color(C.hair), emissiveIntensity: C.glow }), hairHi = std(C.hairHi, { emissive: new THREE.Color(C.hairHi), emissiveIntensity: 0.1 }), hairDk = std(C.hairDk);
  const white = std('#ffffff'), shoe = std('#f27aa0'), bow = std('#ff6f9e');
  let skirtG; const arms = [], flow = [];
  if (!C.hanfu) {
  for (const sx of [-1, 1]) {
    const l = box(0.2, 0.78, 0.22, skin, 0.06); l.position.set(sx * 0.17, 0.46, 0); root.add(l);
    const sock = box(0.22, 0.14, 0.24, white, 0.05); sock.position.set(sx * 0.17, 0.2, 0); root.add(sock);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(sx * 0.17, 0.07, 0.05); root.add(sh);
  }
  // 连衣裙: 伞形裙摆 (下摆一圈白花边) + 上身 + 白领子 + 腰带 + 胸前小纽扣
  skirtG = new THREE.Group(); skirtG.position.y = 1.15; root.add(skirtG);
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.74, 0.8, 8, 1), dress); skirt.rotation.y = Math.PI / 8; skirtG.add(skirt);
  const hem = mesh(new THREE.CylinderGeometry(0.75, 0.77, 0.08, 8, 1), dressDk); hem.rotation.y = Math.PI / 8; hem.position.y = -0.38; skirtG.add(hem);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; belt.position.y = 1.56; root.add(belt);
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 1.9; root.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, dressDk, 0.03); c.position.set(sx * 0.13, 2.18, 0.23); c.rotation.z = -sx * 0.35; root.add(c); }
  for (let i = 0; i < 2; i++) { const b = box(0.07, 0.07, 0.03, dressDk, 0.02); b.position.set(0, 1.95 - i * 0.18, 0.235); root.add(b); }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.12, 0); root.add(piv);
    const sl = box(0.28, 0.28, 0.3, std(C.sleeve), 0.1); sl.position.y = -0.08; piv.add(sl);
    const a = box(0.16, 0.62, 0.18, skin, 0.06); a.position.y = -0.48; piv.add(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv);
  }
  } else {
    // 古装长裙: 裙摆一直拖到脚面, 外面罩一层半透明白纱; 宽腰封 + 交领 + 宽大的袖子 + 腰间垂下的宫绦
    for (const sx of [-1, 1]) { const sh = box(0.22, 0.12, 0.3, std('#f6a8c4'), 0.05); sh.position.set(sx * 0.17, 0.06, 0.32); root.add(sh); }
    skirtG = new THREE.Group(); skirtG.position.y = 1.62; root.add(skirtG);
    const sk = new THREE.CylinderGeometry(0.42, 0.98, 1.6, 12, 4); sk.translate(0, -0.8, 0);
    skirtG.add(mesh(sk, dress));
    const hemG = new THREE.CylinderGeometry(0.99, 1.0, 0.1, 12, 1); hemG.translate(0, -1.55, 0);
    skirtG.add(mesh(hemG, dressDk));
    const gz = new THREE.CylinderGeometry(0.46, 1.12, 1.45, 12, 4, true); gz.translate(0, -0.78, 0);
    const gauze = mesh(gz, std(C.gauze, { transparent: true, opacity: 0.42, side: THREE.DoubleSide, roughness: 0.4, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.15 }), false, false);
    skirtG.add(gauze); flow.push(gauze);
    const belt = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 12, 1), dressDk); belt.position.y = 1.62; root.add(belt);
    const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 1.95; root.add(torso);
    for (const sx of [-1, 1]) { const c = box(0.1, 0.5, 0.05, dressDk, 0.025); c.position.set(sx * 0.1, 2.02, 0.235); c.rotation.z = sx * 0.55; root.add(c); }   // 交领
    const sashMat = std(C.sash, { side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {   // 宫绦: 腰间垂下的两条飘带 + 小玉佩
      let p = new THREE.Group(); p.position.set(sx * 0.12, 1.55, 0.46); p.rotation.x = Math.PI; root.add(p);
      const segs = [p];
      for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.y = i ? 0.2 : 0; p.add(g); p = g; segs.push(g); const m = mesh(rbox(0.09, 0.22, 0.02, 0.01), sashMat); m.position.y = 0.1; g.add(m); }
      const jade = mesh(new THREE.TorusGeometry(0.06, 0.025, 8, 16), std('#bfe6d4')); jade.position.y = 0.26; p.add(jade);
      flow.push({ segs, sx });
    }
    const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.3; root.add(neck);
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.14, 0); root.add(piv);
      const sl = box(0.3, 0.3, 0.32, std(C.sleeve), 0.1); sl.position.y = -0.1; piv.add(sl);
      const wide = box(0.44, 0.8, 0.46, std(C.sleeve), 0.12); wide.position.set(0, -0.58, 0); piv.add(wide);   // 宽袖
      const cuff = box(0.46, 0.08, 0.48, dressDk, 0.03); cuff.position.y = -0.96; piv.add(cuff);
      const hnd = box(0.16, 0.16, 0.18, skin, 0.06); hnd.position.y = -1.04; piv.add(hnd);
      arms.push(piv);
    }
  }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // 头发: 头顶 + 中分刘海 + 两侧 + 后脑
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  if (C.hanfu) for (const sx of [-1, 1]) {   // 古风中分: 两片头发从发顶分开梳向两鬓
    const pt = box(0.48, 0.17, 0.1, sx < 0 ? hair : hairHi, 0.05); pt.position.set(sx * 0.23, 0.79, 0.4); pt.rotation.z = -sx * 0.32; headG.add(pt);
  }
  else   for (let i = 0; i < 4; i++) { const bg_ = box(0.22, 0.18 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.02, 0.4); bg_.rotation.z = (i < 2 ? 0.12 : -0.12); headG.add(bg_); }
  for (const sx of [-1, 1]) { const s_ = box(0.14, 0.7, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.5, -0.04); headG.add(s_); }
  const backHair = box(0.94, 0.86, 0.22, hair, 0.08); backHair.position.set(0, 0.48, -0.38); headG.add(backHair);
  // 两条麻花辫: 从耳朵后面垂到胸前, 一节一节左右交错 + 粉色发绳 + 辫梢
  const braids = [], buyao = [];
  if (!C.hanfu) for (const sx of [-1, 1]) {
    const root_ = new THREE.Group(); root_.position.set(sx * 0.46, 0.22, 0.02); headG.add(root_);
    let p = root_; const segs = [];
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Group(); s.position.y = i ? -0.16 : 0; p.add(s); p = s; segs.push(s);
      const ww = 0.21 - i * 0.012;
      const a = mesh(rbox(ww, 0.17, ww * 0.9, 0.06), i % 2 ? hairHi : hair); a.position.set(0.025 * (i % 2 ? 1 : -1), -0.08, 0); a.rotation.z = (i % 2 ? 0.35 : -0.35); s.add(a);
      const b = mesh(rbox(ww * 0.7, 0.12, ww * 0.85, 0.04), hairDk); b.position.set(-0.04 * (i % 2 ? 1 : -1), -0.15, 0.01); b.rotation.z = (i % 2 ? -0.4 : 0.4); s.add(b);
    }
    const end = new THREE.Group(); end.position.y = -0.2; p.add(end);
    const tie = box(0.15, 0.06, 0.15, bow, 0.025); end.add(tie);
    for (const bx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.07, 0.13, 4), bow); w_.rotation.z = bx * Math.PI / 2; w_.position.set(bx * 0.1, 0, 0.05); end.add(w_); }
    const tip = mesh(new THREE.ConeGeometry(0.09, 0.2, 4), hairHi); tip.rotation.x = Math.PI; tip.rotation.y = Math.PI / 4; tip.position.y = -0.12; end.add(tip);
    braids.push({ root: root_, segs, sx });
  }
  // 发卡: 金色头发上的粉色蝴蝶结
  const bowG = new THREE.Group(); bowG.position.set(-0.3, 0.98, 0.2); bowG.rotation.z = 0.3; headG.add(bowG);
  if (C.hanfu) {
    // 古代发髻 (飞仙髻): 头顶一个髻 + 两个高高的发环; 背后长发垂到腰
    bowG.visible = false;
    const longBack = box(0.9, 1.5, 0.2, hair, 0.08); longBack.position.set(0, 0.05, -0.42); headG.add(longBack);
    const bun = box(0.5, 0.34, 0.44, hair, 0.15); bun.position.set(0, 1.12, -0.08); headG.add(bun);
    for (const sx of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.2, 0.08, 12, 24), hairHi); ring.position.set(sx * 0.24, 1.42, -0.08); ring.rotation.z = -sx * 0.4; headG.add(ring);
    }
    // 首饰: 金色发带 + 月牙金饰 + 珍珠一排 + 粉色小花 + 金簪 + 会晃的步摇
    const gold = std('#f2c14e', { metalness: 0.5, roughness: 0.35, emissive: new THREE.Color('#f2b13e'), emissiveIntensity: 0.25 });
    const pearl = std('#ffffff', { roughness: 0.2, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2 });
    const pinkF = std('#ff8fb4', { emissive: new THREE.Color('#ff8fb4'), emissiveIntensity: 0.15 }), jade = std('#9fe0c8');
    const band = box(0.54, 0.07, 0.48, gold, 0.03); band.position.set(0, 0.97, -0.08); headG.add(band);
    const moon = mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 24, Math.PI * 1.25), gold); moon.position.set(0, 1.13, 0.16); moon.rotation.z = -0.3; headG.add(moon);
    for (let i = 0; i < 7; i++) { const pr = mesh(new THREE.SphereGeometry(0.036, 10, 8), pearl); const u = (i - 3) / 3; pr.position.set(u * 0.32, 1.0 + 0.03 * (1 - u * u), 0.38); headG.add(pr); }
    for (const [x, y, z, sc] of [[-0.38, 1.06, 0.12, 1], [0.36, 1.0, 0.18, 0.75]]) {
      const fl = new THREE.Group(); fl.position.set(x, y, z); fl.scale.setScalar(sc); headG.add(fl);
      for (let k = 0; k < 5; k++) { const pt = box(0.1, 0.1, 0.04, pinkF, 0.04); const a = k / 5 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0); pt.rotation.z = a; fl.add(pt); }
      const c = mesh(new THREE.SphereGeometry(0.045, 10, 8), std('#ffd84a')); c.position.z = 0.03; fl.add(c);
    }
    const pin = box(0.78, 0.04, 0.04, gold, 0.015); pin.position.set(0.02, 1.2, 0.02); pin.rotation.z = 0.22; headG.add(pin);
    for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.05, 10, 8), sx < 0 ? pearl : jade); e.position.set(0.02 + sx * 0.39 * Math.cos(0.22), 1.2 + sx * 0.39 * Math.sin(0.22), 0.02); headG.add(e); }
    const by = new THREE.Group(); by.position.set(0.4, 1.28, 0.04); headG.add(by);
    const leaf = mesh(new THREE.ConeGeometry(0.07, 0.12, 4), gold); leaf.rotation.x = Math.PI; leaf.position.y = -0.04; by.add(leaf);
    for (let k = 0; k < 3; k++) {
      const g = new THREE.Group(); g.position.set((k - 1) * 0.06, -0.08, 0); by.add(g);
      const ln = box(0.012, 0.3, 0.012, gold, 0.005); ln.position.y = -0.15; g.add(ln);
      [pearl, pinkF, jade].forEach((m, j) => { const b = mesh(new THREE.SphereGeometry(0.03, 8, 6), m); b.position.y = -0.1 - j * 0.1; g.add(b); });
      buyao.push(g);
    }
  }
  if (!C.hanfu) for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; bowG.add(w_); }
  bowG.add(box(0.08, 0.08, 0.08, bow, 0.02));
  const strands = [];
  for (let i = 0; i < 4; i++) { const s_ = box(0.08, 0.4, 0.08, hairHi, 0.03); s_.position.set(-0.25 + i * 0.16, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, happy: false, laugh: false, sad: false, look: 0 };
  return {
    root, headG, arms, braids,
    // o: wave, reach, throw (0..1 扔球动作), shock, happy, blow, headYaw, hop, dropY, spin
    update(t, o = {}) {
      root.visible = true;
      const hop = o.hop ? o.hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.3 : 0;
      root.position.y = 0.02 * Math.sin(t * 2.4) + hop + (o.dropY || 0);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = !!o.sleepy || ((t % 2.9) < 0.12 && !o.shock && !o.happy); st.shock = !!o.shock; st.happy = !!o.happy; st.laugh = !!o.laugh; st.sad = !!o.sad; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawBraidGirlFace(faceTex.userData.g, st, C); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : o.reach ? -1.1 + 0.08 * Math.sin(t * 6) : -0.1 - 0.03 * Math.sin(t * 2.4));
      if (o.throw != null) { const k = o.throw; arms[1].rotation.set(lerp(0, -2.8, smooth(k / 0.4)) + lerp(0, 2.4, smooth((k - 0.4) / 0.25)), 0, 0.15); }
      else arms[1].rotation.set(0, 0, o.reach ? 1.1 + 0.08 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      if (o.reach) { arms[0].rotation.x = -0.6; arms[1].rotation.x = -0.6; }
      if (o.hug) { const k = o.hug, hx = C.hanfu ? -0.62 : -1.15, hz = C.hanfu ? 0.55 : 0.25; arms.forEach((a, i) => a.rotation.set(hx * k + 0.04 * Math.sin(t * 2), (i ? -0.55 : 0.55) * k, lerp(a.rotation.z, (i ? hz : -hz), k))); }
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      buyao.forEach((g, i) => { g.rotation.z = 0.25 * Math.sin(t * 3.2 + i) + (o.hop ? 0.35 * Math.sin(t * 6) : 0); g.rotation.x = 0.15 * Math.sin(t * 2.6 + i * 1.3); });
      // 麻花辫: 平时轻轻晃, 跳/跑时一甩一甩, 被风吹时往后飘
      const swing = (o.hop ? 0.5 : 0) + (o.blow ? 0.5 : 0) + 0.08;
      braids.forEach((b, i) => {
        b.root.rotation.set(-0.42 + (o.blow ? 0.9 : 0) + swing * 0.3 * Math.sin(t * 5 + i * 0.8), 0, b.sx * (0.05 + 0.04 * Math.sin(t * 1.7 + i)) + swing * 0.25 * Math.sin(t * 4.3 + i * 1.3));
        b.segs.forEach((s, j) => { if (j) { s.rotation.x = 0.06 + swing * 0.12 * Math.sin(t * 5 - j * 0.6 + i); s.rotation.z = swing * 0.1 * Math.sin(t * 4.3 - j * 0.6 + i); } });
      });
      skirtG.rotation.y = 0.04 * Math.sin(t * 2) + (o.hop ? 0.1 * Math.sin(t * 6) : 0);
      if (flow.length) {   // 纱裙轻轻鼓动, 宫绦飘
        flow[0].scale.set(1 + 0.04 * Math.sin(t * 2.6) + (o.blow ? 0.1 : 0), 1, 1 + 0.04 * Math.sin(t * 2.2 + 1));
        flow[0].rotation.y = 0.15 * Math.sin(t * 1.3);
        for (const f of flow.slice(1)) f.segs.forEach((g, j) => { if (j > 1) { g.rotation.x = 0.08 * Math.sin(t * 2.8 - j * 0.6 + f.sx) - (o.blow ? 0.15 : 0); g.rotation.z = 0.06 * Math.sin(t * 2.1 - j * 0.5 + f.sx * 2); } });
      }
      skirtG.scale.set(1 + (o.hop ? 0.05 * Math.abs(Math.sin(t * Math.PI * 1.6)) : 0), 1, 1 + (o.hop ? 0.05 * Math.abs(Math.sin(t * Math.PI * 1.6)) : 0));
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}
