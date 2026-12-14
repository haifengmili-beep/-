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
  else if (s.mouth === 'sing') {   // 唱歌: 张嘴大小跟着音符
    const hgt = 10 + 46 * s.sing, wd = 34 + 26 * s.sing;
    g.fillStyle = '#8a2f55'; g.beginPath(); g.roundRect(260 - wd / 2, 334, wd, hgt, 12); g.fill();
    if (s.sing > 0.35) { g.fillStyle = '#ff8fb0'; g.beginPath(); g.roundRect(260 - wd * 0.3, 334 + hgt * 0.55, wd * 0.6, hgt * 0.4, 8); g.fill(); }
    g.strokeStyle = '#a3466c'; g.beginPath(); g.moveTo(228, 336); g.lineTo(244, 344); g.moveTo(292, 336); g.lineTo(276, 344); g.stroke();
  }
  else if (s.mouth === 'o') { g.fillStyle = '#a3466c'; g.beginPath(); g.roundRect(240, 336, 40, 34, 10); g.fill(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(236, 350); g.lineTo(284, 350); g.stroke(); }
}

// 身体花纹: 小鱼 (深粉/白/浅蓝, 方向各不相同)
export function fishTex(cols = ['#e0709a', '#ffffff', '#9fc8f2', '#f59a7a']) {
 const t_ = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = CAT.body; g.fillRect(0, 0, w, h);
  const r = rng(5);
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
t_.wrapS = t_.wrapT = THREE.RepeatWrapping; return t_;
}
export const speckTex = fishTex();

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

// 其他猫的毛色 (合唱团用): [头, 身体染色, 耳朵, 尾巴]
export const COATS = [
  ['#fde0e9', '#ffffff', '#f294b5', '#f9c3d5'], ['#ffe2bf', '#ffd9a8', '#f2a35e', '#f7b878'], ['#e6ecf7', '#d9e3f7', '#8fa6d6', '#b6c6ea'],
  ['#fff7ee', '#fff3e6', '#f0b6a0', '#f6d6c6'], ['#eadff9', '#e3d3fb', '#a98ae0', '#cdb8f2'], ['#e2f4e6', '#d6f1dc', '#7fc79b', '#aee0bf'],
];
const hatRed = std('#e8404f'), hatWhite = std('#ffffff');
export function makeHat() {   // 小圣诞帽 (戴在两只耳朵中间)
  const g = new THREE.Group();
  const brim = mesh(rbox(0.82, 0.18, 0.9, 0.08), hatWhite); brim.position.y = 0.09; g.add(brim);
  const cone = new THREE.Group(); cone.position.y = 0.2; g.add(cone);
  const c = mesh(new THREE.ConeGeometry(0.42, 0.85, 4, 1), hatRed); c.rotation.y = Math.PI / 4; c.position.y = 0.4; c.scale.set(1, 1, 0.95); cone.add(c);
  const tip = new THREE.Group(); tip.position.y = 0.8; cone.add(tip);
  const pom = mesh(rbox(0.22, 0.22, 0.22, 0.09), hatWhite); pom.position.set(0, 0.06, 0); tip.add(pom);
  return { g, cone, tip };
}
export function makeCat(opts = {}) {
  const coat = opts.coat || [CAT.head, '#ffffff', CAT.ear, CAT.tail], maxTails = opts.maxTails ?? 120;
  const root = new THREE.Group();
  const bodyMat = std(coat[1], { map: speckTex });
  const headMat = std(coat[0], { emissive: new THREE.Color(coat[0]), emissiveIntensity: 0.14 });
  const earMat = std(coat[2]), earInMat = std(CAT.earIn), pawMat = std(coat[1], { map: speckTex });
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
  const chains = []; for (let i = 0; i < maxTails; i++) { const c = makeChain(); tailBase.add(c.root); chains.push(c); }
  const knot = mesh(new THREE.TorusKnotGeometry(0.42, 0.14, 160, 20, 2, 5), std(CAT.tail));
  knot.position.set(0.55, 0.05, -0.75); tailBase.add(knot);
  // 头 (脖子处可扭头/歪头)
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.78, 0.12); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.28, 1.06, 1.0, 0.07), headMat); head.position.set(0, 0.46, 0.08); headPivot.add(head);
  const faceTex = opts.faces ? opts.faces[0] : canvasTex(520, 440, () => {});
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), faceMat);
  face.position.set(0, 0.45, 0.585); headPivot.add(face);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.38, 0.98, 0.1); headPivot.add(ep);
    const e = mesh(new THREE.ConeGeometry(0.3, 0.62, 4, 1), earMat); e.rotation.y = Math.PI / 4; e.position.y = 0.29; ep.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.17, 0.42, 4, 1), earInMat); ei.rotation.y = Math.PI / 4; ei.position.set(0, 0.22, 0.12); ep.add(ei);
    ears.push(ep);
  }
  const hat = makeHat(); hat.g.position.set(0, 0.98, 0.0); hat.g.rotation.z = 0.08; headPivot.add(hat.g); hat.g.visible = !!opts.hat;
  // 头顶螺旋桨 (第100天)
  const prop = new THREE.Group(); prop.position.set(0, 1.15, 0.08); headPivot.add(prop);
  const stem = mesh(rbox(0.14, 0.36, 0.14, 0.05), tailMat); stem.position.y = 0.18; prop.add(stem);
  const rotor = new THREE.Group(); rotor.position.y = 0.38; prop.add(rotor);
  for (let i = 0; i < 6; i++) { const b = mesh(rbox(0.16, 0.08, 1.2, 0.04), i % 2 ? tailMat : tipMat); b.position.z = 0.6; const g = new THREE.Group(); g.rotation.y = i * Math.PI / 3; g.add(b); rotor.add(g); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ color: '#ffd1e0', transparent: true, opacity: 0.35, depthWrite: false }));
  blur.rotation.x = -Math.PI / 2; rotor.add(blur);

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  const api = {
    root, bodyPivot, headPivot, ears, legs, chains, knot, prop, rotor, faceTex, st, tailBase, hat, faceMat,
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
      // 跑 (run: 0..1 狂奔, 前腿大幅摆 + 身体前后起伏) / 趴睡 (lie)
      const run = o.run || 0;
      legs.forEach((l, i) => { l.rotation.x = o.lie ? -1.45 : (o.walk || 0) * 0.5 * Math.sin(t * 9 + i * Math.PI) + run * 0.95 * Math.sin(t * 22 + i * 0.6); });
      bodyPivot.rotation.x = run * 0.14 * Math.sin(t * 22);
      // 尾巴
      const tm = (o.tails && o.tails.mode) || 'single';
      const n = Math.min(tm === 'single' ? 1 : tm === 'two' ? 2 : tm === 'knot' ? 8 : tm === 'prop' ? 0 : Math.min((o.tails.n) || 1, 120), maxTails);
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
      const sing = o.sing || 0;
      if (o.sing !== undefined) {   // 唱歌: 抬头 + 跟拍点头 + 身体一伸一缩
        headPivot.rotation.x += -0.22 * sing + (o.bob || 0);
        bodyPivot.scale.y *= 1 + 0.05 * sing; bodyPivot.scale.x *= 1 - 0.025 * sing;
      }
      const tip = o.tiptoe || 0;   // 踮脚: 整只猫往上伸, 前腿伸长, 抬头
      if (tip) { bodyPivot.scale.y *= 1 + 0.16 * tip; legs.forEach(l => l.scale.y = 1 + 0.7 * tip); headPivot.rotation.x -= 0.28 * tip; }
      else legs.forEach(l => l.scale.y = 1);
      hat.tip.rotation.set(0.5 + 0.25 * Math.sin(t * 3.1) - 0.3 * sing, 0, -0.35 + 0.2 * Math.sin(t * 2.3) + 0.4 * (o.bob || 0));
      const hop = o.hop || 0;
      const jy = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35;
      bodyPivot.position.y = jy + (o.dropY || 0) + (o.lie ? -0.24 : 0) + run * 0.06 * Math.abs(Math.sin(t * 22));
      bodyPivot.position.y += 0.22 * tip;
      if (opts.faces) { faceMat.map = opts.faces[sing < 0.15 ? 0 : sing < 0.55 ? 1 : (o.eyes === 'happy' ? 3 : 2)]; return; }
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? (o.sing !== undefined && sing > 0.04 ? 'sing' : 'w'), sing, shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (o.eyes === 'closed') { st.eyes = 'normal'; st.open = 0; }
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}

// 合唱团共享的 4 张脸: 0 闭嘴, 1 小张嘴, 2 大张嘴, 3 笑眼大张嘴
export function makeSharedFaces() {
  const mk = (st) => canvasTex(520, 440, g => drawFace(g, { open: 1, look: 0, lookY: 0, shine: 1, ...st }));
  return [mk({ eyes: 'normal', mouth: 'w' }), mk({ eyes: 'normal', mouth: 'sing', sing: 0.4 }), mk({ eyes: 'normal', mouth: 'sing', sing: 1 }), mk({ eyes: 'happy', mouth: 'sing', sing: 1 })];
}

// ------------------------------------------------------------------ 主人: 方块风女生 (长发 + 发卡 + 连衣裙, 大眼睛)
export function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.happy) {   // 笑眼: 弯弯的月牙
      g.strokeStyle = '#3a2230'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey + 14, 26, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      continue;
    }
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
  else if (s.talk > 0.15) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 214, 16, 4 + 14 * s.talk, 0, 0, 7); g.fill();
    g.fillStyle = '#ff9fb0'; g.beginPath(); g.ellipse(150, 218 + 6 * s.talk, 9, 3 + 4 * s.talk, 0, 0, 7); g.fill(); }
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

// ================================================================== 新女主人 (休闲风: 樱花粉郁金香卫衣 + 浅蓝牛仔裤 + 小白鞋) + 狗狗 (同款花纹领巾)
// 配色统一: 樱花粉 #ffc2d6 / 奶白 #fff6ea / 天空蓝 #86bdf0 / 柠檬黄 #ffd76a / 叶子绿 #7cc98f
export const OWNER = { main: '#ffc2d6', mainDk: '#f08fb2', trim: '#fff6ea', trimDk: '#f1e2cc', sash: '#86bdf0', sashDk: '#5f9fdf', heart: '#86bdf0',
  denim: '#9cc4ea', denimDk: '#7aa9d8', leaf: '#7cc98f',
  cream: '#fff6ea', skin: '#f9d6c0', hair: '#8a5a42', hairHi: '#a8765a', shoe: '#f4889c' };
export const DOG = { fur: '#f6d3a4', furDk: '#e6b57e', white: '#fff6ea', earIn: '#f7b0a0', nose: '#4a2c2c' };

// 郁金香 + 小圆点花纹 (无缝平铺): 奶白/天空蓝/柠檬黄三色郁金香, 绿色小叶子
export function tulipTex(base = OWNER.main, seed = 11) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed), cols = ['#ffffff', OWNER.sash, '#ffd76a'];
    const tulip = (x, y, s, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      g.strokeStyle = OWNER.leaf; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 18); g.stroke();                         // 茎
      g.fillStyle = OWNER.leaf; g.beginPath(); g.ellipse(5, 13, 6, 2.6, -0.6, 0, 7); g.fill(); // 叶子
      g.fillStyle = c;                                                                     // 杯形花朵 + 三个尖花瓣
      g.beginPath(); g.moveTo(-9, -8); g.lineTo(-4.5, -3); g.lineTo(0, -10); g.lineTo(4.5, -3); g.lineTo(9, -8);
      g.quadraticCurveTo(10, 4, 0, 5); g.quadraticCurveTo(-10, 4, -9, -8); g.fill();
      g.restore();
    };
    const dot = (x, y) => { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); };
    const pts = [];
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) pts.push([gx * 85 + 30 + (gy % 2) * 40 + r() * 14, gy * 85 + 26 + r() * 14, (gx + gy) % 2, (gx + gy * 2) % 3]);
    for (const [x, y, kind, ci] of pts) {
      const a = (r() - 0.5) * 0.7;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h]]) {
        if (kind) dot(x + dx, y + dy); else tulip(x + dx, y + dy, 2.0, a, cols[ci]);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// 女主人 (可换装) 在 girl.js: makeGirl('A'..'F')

// ------------------------------------------------------------------ 狗狗: 奶油杏色小狗, 领巾和主人衣服同款花纹, 天空蓝项圈 + 黄爱心牌
function drawDogFace(g, s) {
  const w = 320, h = 260; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.5)';
  for (const x of [50, 270]) { g.beginPath(); g.roundRect(x - 26, 168, 52, 24, 10); g.fill(); }
  for (const ex of [92, 228]) {
    const ey = 118, lx = s.look * 6, ly = s.lookY * 6;
    if (s.eyes === 'sleep') {   // 睡觉: 弯弯的下弧线
      g.strokeStyle = '#2b1c1c'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.arc(ex, ey - 8, 24, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); continue;
    }
    if (s.eyes === 'squint') {   // 打喷嚏: > <
      g.strokeStyle = '#2b1c1c'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round'; const d = ex < 160 ? 1 : -1;
      g.beginPath(); g.moveTo(ex - 22 * d, ey - 20); g.lineTo(ex + 22 * d, ey); g.lineTo(ex - 22 * d, ey + 20); g.stroke(); continue;
    }
    if (s.blink || s.eyes === 'happy') {   // 闭眼 / 笑眼: ^ ^
      g.strokeStyle = '#2b1c1c'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - 26, ey + 10); g.lineTo(ex, ey - 12); g.lineTo(ex + 26, ey + 10); g.stroke(); continue;
    }
    const k = s.eyes === 'wide' ? 1.18 : s.eyes === 'worried' ? 1.08 : 1;
    g.fillStyle = '#2b1c1c'; g.beginPath(); g.roundRect(ex - 30 * k, ey - 36 * k, 60 * k, 72 * k, 14); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.roundRect(ex - 22 * k + lx, ey - 28 * k + ly, 24 * k, 24 * k, 5); g.fill();
    g.beginPath(); g.roundRect(ex + 6 * k + lx, ey + 10 * k + ly, 12 * k, 12 * k, 3); g.fill();
    if (s.eyes === 'wide') { g.beginPath(); g.roundRect(ex - 6 + lx, ey + 18 + ly, 7, 7, 2); g.fill(); }
  }
  g.fillStyle = '#e6b57e';
  for (const ex of [92, 228]) {
    g.save(); g.translate(ex, 52 - (s.eyes === 'wide' || s.eyes === 'worried' ? 10 : 0));
    if (s.eyes === 'worried') g.rotate(ex < 160 ? -0.45 : 0.45);   // 八字眉: 担心
    g.beginPath(); g.ellipse(0, 0, 16, 9, 0, 0, 7); g.fill(); g.restore();
  }
}

// 狗狗身上的花纹: 小骨头 (奶白/樱花粉/天空蓝, 棕色描边, 方向各不相同), 无缝平铺
export function makeBoneTex(cols = ['#ffffff', OWNER.main, OWNER.sash, '#ffffff']) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
    const r = rng(31);
    const bone = (x, y, s, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      const path = () => {
        g.beginPath(); g.roundRect(-16, -5, 32, 10, 3);
        for (const [bx, by] of [[-17, -5], [-17, 5], [17, -5], [17, 5]]) { g.moveTo(bx + 6.5, by); g.arc(bx, by, 6.5, 0, 7); }
      };
      g.strokeStyle = '#b07a4e'; g.lineWidth = 4; path(); g.stroke();
      g.fillStyle = c; path(); g.fill();
      g.restore();
    };
    let k = 0;
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 128 + 50 + (gy % 2) * 30 + r() * 20, y = gy * 128 + 50 + r() * 30, sc = 1.5 + r() * 0.3, a = (r() - 0.5) * 1.8;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, sc, a, cols[k % 4]);
      k++;
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const boneTex = makeBoneTex();

export function makeDog(opt = {}) {
  const root = new THREE.Group();
  const fur = std(DOG.fur), furDk = std(DOG.furDk), whiteM = std(DOG.white), earIn = std(DOG.earIn), nose = std(DOG.nose);
  const collarM = std(opt.collarC || OWNER.sash), scarf = std('#ffffff', { map: opt.scarfTex || tulipTex(OWNER.main, 23), emissive: new THREE.Color(opt.scarfC || OWNER.main), emissiveIntensity: 0.15 });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const boneFur = std('#ffffff', { map: opt.boneCols ? makeBoneTex(opt.boneCols) : boneTex });
  const body = box(0.72, 0.62, 1.1, boneFur, 0.1); body.position.set(0, 0.66, -0.3); bodyPivot.add(body);
  const belly = box(0.56, 0.12, 0.8, whiteM, 0.05); belly.position.set(0, 0.36, -0.28); bodyPivot.add(belly);
  // 四条腿 + 白袜子爪
  const legs = [];
  for (const [sx, z] of [[-1, 0.08], [1, 0.08], [-1, -0.66], [1, -0.66]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.22, 0.48, z); bodyPivot.add(piv);
    const l = box(0.2, 0.34, 0.22, fur, 0.05); l.position.y = -0.16; piv.add(l);
    const paw = box(0.22, 0.14, 0.26, whiteM, 0.05); paw.position.set(0, -0.38, 0.02); piv.add(paw);
    legs.push(piv);
  }
  // 卷尾巴 (一节一节)
  const tailPiv = new THREE.Group(); tailPiv.position.set(0, 0.88, -0.84); bodyPivot.add(tailPiv);
  const tailSegs = []; let par = tailPiv;
  for (let i = 0; i < 5; i++) {
    const g_ = new THREE.Group(); g_.position.y = i ? 0.13 : 0; par.add(g_);
    const s_ = box(0.15 - i * 0.012, 0.15, 0.15 - i * 0.012, i === 4 ? whiteM : fur, 0.04); s_.position.y = 0.07; g_.add(s_);
    tailSegs.push(g_); par = g_;
  }
  // 头
  const headPiv = new THREE.Group(); headPiv.position.set(0, 0.96, 0.18); bodyPivot.add(headPiv);
  const head = box(0.86, 0.74, 0.7, fur, 0.1); head.position.set(0, 0.3, 0.12); headPiv.add(head);
  const faceTex = canvasTex(320, 260, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.65), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.32, 0.475); headPiv.add(face);
  const muzzle = box(0.4, 0.24, 0.2, whiteM, 0.07); muzzle.position.set(0, 0.12, 0.54); headPiv.add(muzzle);
  const nz = box(0.14, 0.09, 0.06, nose, 0.03); nz.position.set(0, 0.22, 0.65); headPiv.add(nz);
  const tongue = box(0.12, 0.14, 0.04, std('#f2788f'), 0.03); tongue.position.set(0, 0.0, 0.62); headPiv.add(tongue);
  // 软软的垂耳 (外杏色, 内粉)
  const ears = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.42, 0.62, 0.12); headPiv.add(piv);
    const e = box(0.12, 0.42, 0.3, furDk, 0.05); e.position.set(sx * 0.04, -0.18, 0); piv.add(e);
    const ei = box(0.04, 0.3, 0.2, earIn, 0.02); ei.position.set(-sx * 0.03, -0.18, 0); piv.add(ei);
    ears.push(piv);
  }
  // 头顶小呆毛
  const tuft = box(0.08, 0.16, 0.08, furDk, 0.03); tuft.position.set(0.06, 0.74, 0.12); tuft.rotation.z = -0.3; headPiv.add(tuft);
  // 项圈 + 爱心牌 + 三角领巾 (和主人同款花纹)
  const collar = box(0.78, 0.08, 0.6, collarM, 0.03); collar.position.set(0, 0.92, 0.12); bodyPivot.add(collar);
  const tag = mesh(new THREE.ShapeGeometry((() => { const p = new THREE.Shape(); p.moveTo(0, -0.06); p.bezierCurveTo(-0.1, 0.0, -0.06, 0.08, 0, 0.03); p.bezierCurveTo(0.06, 0.08, 0.1, 0.0, 0, -0.06); return p; })()), std(opt.tagC || '#ffd76a', { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.4 }));
  tag.position.set(0.2, 0.84, 0.6); bodyPivot.add(tag);
  const bandana = mesh(new THREE.ConeGeometry(0.5, 0.55, 3), scarf); bandana.scale.z = 0.22; bandana.rotation.set(Math.PI, 0, 0);
  bandana.position.set(0, 0.66, 0.5); bodyPivot.add(bandana);
  const collarPt = new THREE.Object3D(); collarPt.position.set(0, 0.9, 0.42); bodyPivot.add(collarPt);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, eyes: 'normal', look: 0, lookY: 0 };
  return {
    root, colors: DOG, headPiv, bodyPivot, ears, tuft, legs, body, tailPiv,
    collar(v = new THREE.Vector3()) { v.set(0, 0, 0); return collarPt.localToWorld(v); },
    // o: hop, walk, run, lie, sit, perk(0..1), wag(倍速), pitch/headYaw/tilt, eyes(normal/happy/wide/sleep), tongue, look
    update(t, o = {}) {
      const lie = o.lie || 0, sit = o.sit || 0, run = o.run || 0, perk = o.perk || 0;
      const hop = o.hop ? Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.35 * o.hop : 0;
      const gallop = run ? Math.abs(Math.sin(t * 8)) * 0.12 * run : 0;
      const breathe = Math.sin(t * (lie ? 1.6 : 3.2));
      bodyPivot.position.set(0, hop + gallop + 0.015 * breathe - 0.3 * lie + 0.12 * sit, 0);
      bodyPivot.rotation.set(-0.5 * sit + (run ? 0.08 * Math.sin(t * 8) : 0), 0, 0);
      body.scale.y = 1 + (lie ? 0.035 : 0.02) * breathe;
      const wk = o.walk ? Math.sin(t * (o.walkHz || 9)) * 0.5 : 0;
      legs.forEach((l, i) => {
        const front = i < 2;
        let r = (i === 0 || i === 3 ? 1 : -1) * wk + (o.hop ? -0.3 * Math.sin(t * Math.PI * 1.8) * o.hop : 0);
        if (run) r = run * 0.85 * Math.sin(t * 16 + (front ? 0 : Math.PI) + (i % 2) * 0.4);
        r = r * (1 - lie) + lie * (front ? -1.45 : 1.45);
        if (sit) r = r * (1 - sit) + sit * (front ? 0.5 : -1.1);
        l.rotation.x = r;
      });
      const wagSp = 12 * (o.wag ?? (o.excited ? 1.8 : 1)), wagA = lie ? 0.12 : 0.6;
      tailPiv.rotation.set(-0.5 + 0.4 * lie, 0, wagA * Math.sin(t * wagSp));
      tailSegs.forEach((s_, i) => { if (i) { s_.rotation.x = 0.4 - 0.25 * lie; s_.rotation.z = 0.15 * Math.sin(t * wagSp - i * 0.6); } });
      headPiv.rotation.set((o.pitch ?? (o.lookUp ? -0.25 : 0)) + 0.05 * Math.sin(t * 2) + 0.25 * lie,
        o.headYaw ?? 0.25 * Math.sin(t * 0.9), (o.tilt ?? 0) + 0.1 * Math.sin(t * 1.3));
      ears.forEach((e, i) => {
        const sx = i ? -1 : 1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        e.rotation.z = sx * (0.08 + 0.08 * Math.sin(t * 5 + i) + hop * 0.8 + perk * (1.15 + 0.12 * Math.sin(t * 9 + i)) + 0.25 * flick + (run ? 0.5 + 0.3 * Math.sin(t * 16 + i) : 0));
        e.rotation.x = 0.05 * Math.sin(t * 3 + i) - 0.35 * perk + (run ? 0.4 : 0);
      });
      tongue.position.y = 0.0 - 0.02 * Math.abs(Math.sin(t * 8)); tongue.visible = o.tongue ?? !lie;
      bandana.rotation.z = 0.06 * Math.sin(t * 4); tag.rotation.z = 0.3 * Math.sin(t * 5);
      st.eyes = o.eyes || (o.happy ? 'happy' : 'normal');
      st.blink = st.eyes === 'normal' && (t % 3.1) < 0.12; st.look = o.look ?? 0.5 * Math.sin(t * 0.7); st.lookY = o.lookY || 0;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}
