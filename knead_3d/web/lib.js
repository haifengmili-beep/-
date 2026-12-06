// 共享工具 + 3D 方块猫 (黄色, 小鱼花纹) + 金发麻花辫女孩 — 造型参考用户给的截图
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


// ------------------------------------------------------------------ 方块猫 (配色可换: 默认是用户截图里的金黄色猫)
export const CAT_GOLD = { head: '#f7c552', body: '#f5bd48', ear: '#f0a024', earIn: '#fde6b4', tail: '#f3b440', tip: '#e8962a',
  muzzle: '#f7dcb4', nose: '#ee6d8c', cheek: 'rgba(240,104,118,0.8)' };
// 造型 F「低麻花辫 · 小猫」: 樱花粉 + 奶油黄 (格纹蝴蝶结 + 奶油色三角围巾)
export const CAT_SAKURA = { head: '#f4c9d5', body: '#f5c2d1', ear: '#ef85a3', earIn: '#fbdde6', tail: '#f2a6bd', tip: '#ec7f9f',
  muzzle: '#e9967f', nose: '#d4446e', cheek: 'rgba(226,92,128,0.75)', fish: ['#ec6f93', '#ffffff', '#f2b62a', '#f39ab4'], bow: true, scarf: true };
export const CAT_CREAM = { head: '#fbe6c4', body: '#f9ddb4', ear: '#e9b77a', earIn: '#fff1dc', tail: '#f2d2a2', tip: '#e2ad74',
  muzzle: '#fff3e2', nose: '#ee7d96', cheek: 'rgba(240,120,140,0.6)' };

export function drawFace(g, s, P) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  g.fillStyle = P.cheek;
  for (const x of [52, 398]) { g.beginPath(); g.roundRect(x, 292, 72, 32, 10); g.fill(); }
  const ink = '#1b1218';
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 190, lx = s.look * 14, ly = s.lookY * 10;
    g.strokeStyle = ink; g.lineCap = 'square'; g.lineJoin = 'miter'; g.lineWidth = 22;
    if (s.eyes === 'happy' || (s.eyes === 'wink' && sx < 0)) { g.beginPath(); g.moveTo(ex - 52, ey + 30); g.lineTo(ex, ey - 22); g.lineTo(ex + 52, ey + 30); g.stroke(); continue; }
    if (s.eyes === 'heart') {   // 爱心眼, 一跳一跳
      const k = 1 + 0.12 * Math.abs(Math.sin(s.t * 6)); g.save(); g.translate(ex, ey); g.scale(k, k);
      g.fillStyle = '#ff4f86'; g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(-90, 0, -50, -70, 0, -26); g.bezierCurveTo(50, -70, 90, 0, 0, 58); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-36, -30, 18, 18); g.restore(); continue;
    }
    if (s.eyes === 'sleep') { g.lineCap = 'round'; g.lineWidth = 16; g.beginPath(); g.arc(ex, ey - 10, 50, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); continue; }
    if (s.eyes === 'squint') {   // > <
      g.beginPath(); g.moveTo(ex - sx * 46, ey - 40); g.lineTo(ex + sx * 40, ey); g.lineTo(ex - sx * 46, ey + 40); g.stroke(); continue;
    }
    const open = s.open;
    const eh = 150 * open, top = ey - 75 + (s.eyes === 'half' ? 50 : 0) + (1 - open) * 70;
    const hh = s.eyes === 'half' ? Math.max(4, eh - 50) : eh;
    if (hh < 12) { g.fillStyle = ink; g.fillRect(ex - 62, ey - 6, 124, 14); continue; }
    g.fillStyle = ink; g.fillRect(ex - 62, top, 124, hh);
    if (s.eyes !== 'half' && open > 0.6) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 44 + lx, top + 18 + ly, 40, 40);
      g.fillRect(ex + 14 + lx, top + 86 + ly, 24, 24);
      g.fillRect(ex - 18 + lx, top + 96 + ly, 14, 14);
      if (s.shine > 0) { g.globalAlpha = s.shine; g.fillRect(ex + 30 + lx, top + 14, 10, 10); g.globalAlpha = 1; }
    }
  }
  g.fillStyle = P.muzzle; g.beginPath(); g.roundRect(198, 300, 124, 74, 10); g.fill();
  g.fillStyle = P.nose; g.beginPath(); g.roundRect(226, 290, 68, 34, 8); g.fill();
  g.strokeStyle = '#a3466c'; g.lineWidth = 7; g.lineCap = 'round';
  if (s.mouth === 'w') { g.beginPath(); g.moveTo(228, 344); g.lineTo(244, 356); g.lineTo(260, 344); g.lineTo(276, 356); g.lineTo(292, 344); g.stroke(); }
  else if (s.mouth === 'o') { g.fillStyle = '#a3466c'; g.beginPath(); g.roundRect(240, 336, 40, 34, 10); g.fill(); }
  else if (s.mouth === 'open') { g.fillStyle = '#a3466c'; g.beginPath(); g.roundRect(232, 336, 56, 30, [4, 4, 22, 22]); g.fill(); g.fillStyle = '#ff8fa8'; g.beginPath(); g.roundRect(246, 352, 28, 14, 7); g.fill(); }
  else if (s.mouth === 'blep') { g.fillStyle = '#ff7f9f'; g.beginPath(); g.roundRect(250, 348, 22, 30, [2, 2, 11, 11]); g.fill();
    g.beginPath(); g.moveTo(228, 344); g.lineTo(244, 356); g.lineTo(260, 344); g.lineTo(276, 356); g.lineTo(292, 344); g.stroke(); }
  else if (s.mouth === 'flat') { g.beginPath(); g.moveTo(236, 350); g.lineTo(284, 350); g.stroke(); }
}

// 身体花纹: 小鱼 (深粉/白/浅蓝/珊瑚, 方向各不相同) + 小气泡
function fishTex(base, fishCols) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(5), cols = fishCols || ['#e0709a', '#ffffff', '#6fa8e8', '#f07a5a'];
    const fish = (x, y, s, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = c;
      g.beginPath(); g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(11, 0); g.lineTo(24, -9); g.lineTo(24, 9); g.closePath(); g.fill();
      g.fillStyle = 'rgba(70,30,60,0.8)'; g.beginPath(); g.arc(-7, -2, 2.2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(-1, 0, 6, -1.2, 1.2); g.stroke();
      g.restore();
    };
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 128 + 40 + (gy % 2) * 50 + r() * 20, y = gy * 128 + 40 + r() * 40, s = 1.5 + r() * 0.3, a = (r() - 0.5) * 1.6 + (r() < 0.5 ? Math.PI : 0);
      const c = cols[(gx + gy * 2) % cols.length];
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) fish(x + dx, y + dy, s, a, c);
    }
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 4, 0, 7); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// 踩奶节奏: 两只前爪交替; s=第一次踩下的时间, rate=每秒踩几下
export function kneadState(lt, s, rate) {
  if (s == null) return { lift: [0, 0], press: 0, k: -1 };
  const u = Math.max(-1, (lt - s) * rate), k = Math.floor(u), f = u - k;
  const lift = [0, 0]; lift[(((k + 1) % 2) + 2) % 2] = Math.sin(Math.PI * f) * (u < -1 + 1e-6 ? 0 : 1);
  return { lift, press: k >= 0 && f < 0.25 ? 1 - f / 0.25 : 0, k };
}

export function makeCat(P = CAT_SAKURA) {
  let api_bow = null;
  const root = new THREE.Group();
  const tex = fishTex(P.body, P.fish);
  const bodyMat = std('#ffffff', { map: tex });
  const headMat = std(P.head, { emissive: new THREE.Color(P.head), emissiveIntensity: 0.12 });
  const earMat = std(P.ear), earInMat = std(P.earIn), pawMat = std('#ffffff', { map: tex });
  const padMat = std('#f58aa6', { roughness: 0.5 }), clawMat = std('#ffffff', { roughness: 0.3 });
  const tailMat = std(P.tail), tipMat = std(P.tip);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(1.0, 0.82, 1.45, 0.08), bodyMat); body.position.set(0, 0.47, -0.5); bodyPivot.add(body);
  const legs = [], claws = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.25, 0.42, 0.12); bodyPivot.add(piv);
    const l = mesh(rbox(0.28, 0.44, 0.32, 0.05), pawMat); l.position.set(0, -0.2, 0.02); piv.add(l);
    // 肉垫 (爪子底部) + 爪子
    const pad = mesh(rbox(0.16, 0.03, 0.14, 0.012), padMat); pad.position.set(0, -0.42, -0.02); piv.add(pad);
    for (let k = -1; k <= 1; k++) { const b = mesh(rbox(0.06, 0.03, 0.06, 0.012), padMat); b.position.set(k * 0.08, -0.42, 0.12); piv.add(b); }
    const cg = new THREE.Group(); cg.position.set(0, -0.4, 0.18); piv.add(cg);
    for (let k = -1; k <= 1; k++) { const c = mesh(new THREE.ConeGeometry(0.025, 0.13, 6), clawMat); c.rotation.x = Math.PI / 2 + 0.5; c.position.set(k * 0.08, 0, 0.04); cg.add(c); }
    claws.push(cg);
    legs.push(piv);
    const hch = mesh(rbox(0.3, 0.42, 0.62, 0.08), bodyMat); hch.position.set(sx * 0.42, 0.22, -0.92); bodyPivot.add(hch);
  }
  // 尾巴: 一节一节的方块链
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.72, -1.18); bodyPivot.add(tailBase);
  let p = tailBase; const segs = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Group(); s.position.y = i === 0 ? 0 : 0.2; const ww = 0.16 * (1 - i * 0.05);
    const m = mesh(rbox(ww, 0.25, ww, 0.05), i >= 5 ? tipMat : tailMat); m.position.y = 0.1; s.add(m); p.add(s); p = s; segs.push(s);
  }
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
  if (P.bow) {   // 头上的粉色格纹蝴蝶结 (左边)
    const pl = canvasTex(64, 64, (g) => { g.fillStyle = '#f59ab3'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,0.6)'; for (const p of [10, 42]) { g.fillRect(p, 0, 7, 64); g.fillRect(0, p, 64, 7); } });
    const bm = std('#ffffff', { map: pl }), bg = new THREE.Group(); bg.position.set(-0.5, 1.0, 0.15); bg.rotation.set(0, 0.2, 0.45); bg.scale.setScalar(1.3); headPivot.add(bg);
    for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.2, 0.36, 4), bm); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.17; bg.add(w_); }
    bg.add(box(0.13, 0.13, 0.13, '#ef7f9f', 0.03)); api_bow = bg;
  }
  if (P.scarf) {   // 奶油色三角围巾 + 棕色系带
    const sc = canvasTex(64, 64, (g) => { g.fillStyle = '#f2d9a6'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,0.7)'; for (const [x, y] of [[14, 14], [44, 24], [24, 44], [52, 54]]) { g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0, 7); g.fill(); } });
    const shape = new THREE.Shape(); shape.moveTo(-0.56, 0); shape.lineTo(0.56, 0); shape.lineTo(0, -0.6); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.6);
    const scarf = mesh(geo, std('#ffffff', { map: sc, side: THREE.DoubleSide })); scarf.position.set(0, 0.02, 0.5); scarf.rotation.x = 0.3; headPivot.add(scarf);
    const strap = box(0.9, 0.08, 0.8, '#7a4a2e', 0.03); strap.position.set(0, -0.02, 0.06); headPivot.add(strap);
  }
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root, bodyPivot, headPivot, legs, faceTex, st,
    // o: yaw/pitch/tilt, ears(0..1 飞机耳), eyes, look, mouth, walk, hop, dropY,
    //    knead:{s,rate} 踩奶, claws 0..1, lie 0..1 (趴下睡), tailAmp
    update(t, o = {}) {
      root.visible = true;
      const lie = o.lie || 0;
      const br = Math.sin(t * (lie ? 1.4 : 2.3)) * (lie ? 0.025 : 0.015);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + 0.25 * lie, (o.yaw || 0) + 0.12 * Math.sin(t * 1.1) * (1 - lie * 0.8), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const flat = Math.max(o.ears || 0, lie * 0.3);
        ep.rotation.set(-0.15 * Math.sin(t * 1.3 + i) - 0.5 * flat - 0.35 * flick,
                        sx * (0.18 * Math.sin(t * 0.9 + i * 1.7) + 0.5 * flick),
                        -sx * (0.12 + 0.9 * flat + 0.25 * flick));
      });
      // 踩奶: 前爪交替抬起-踩下, 身体跟着前后轻晃
      const K = o.knead ? kneadState(o.kt ?? t, o.knead.s, o.knead.rate) : { lift: [0, 0], press: 0 };
      legs.forEach((l, i) => {
        const a = K.lift[i];
        l.rotation.x = (o.walk || 0) * 0.5 * Math.sin(t * 9 + i * Math.PI) - 0.75 * a;
        l.position.y = 0.42 + 0.1 * a;
        l.scale.y = 1 - 0.55 * lie;
      });
      claws.forEach(c => { const s = o.claws || 0; c.scale.setScalar(Math.max(0.001, s)); c.visible = s > 0.02; });
      bodyPivot.rotation.x = 0.04 * (K.lift[0] + K.lift[1]) - 0.06 * K.press;
      bodyPivot.rotation.z = 0.05 * (K.lift[0] - K.lift[1]);
      const amp = o.tailAmp ?? (lie ? 0.05 : 0.12);
      segs.forEach((s, j) => { s.rotation.z = amp * Math.sin(2 * Math.PI * 1.1 * t - j * 0.6); s.rotation.x = j > 3 ? 0.1 * (j - 3) : 0; });
      tailBase.rotation.set(-0.25 - 1.0 * lie, 0, lie * 0.9);
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + (o.dropY || 0) - 0.2 * lie;
      Object.assign(st, { t, eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, mouth: o.mouth ?? 'w', shine: (t % 1.8) < 0.9 ? 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawFace(faceTex.userData.g, st, P); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 女孩: 造型 F「低麻花辫」(用户截图)
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,120,140,0.5)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 188, 28, 15, 0, 0, 7); g.fill(); }
  const ink = '#3a2230';
  for (const [ex, sx] of [[98, -1], [202, 1]]) {
    const ey = 132;
    g.strokeStyle = ink; g.lineCap = 'round';
    if (s.eyes === 'closed') {   // 闭眼 / 睡觉: 下弯的线 + 睫毛
      g.lineWidth = 6; g.beginPath(); g.arc(ex, ey - 4, 24, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
      g.lineWidth = 4; for (const a of [0.25, 0.5, 0.75]) { const an = a * Math.PI; g.beginPath(); g.moveTo(ex + 24 * Math.cos(an), ey - 4 + 24 * Math.sin(an)); g.lineTo(ex + 32 * Math.cos(an), ey - 4 + 32 * Math.sin(an)); g.stroke(); }
      continue;
    }
    if (s.eyes === 'happy') { g.lineWidth = 7; g.beginPath(); g.arc(ex, ey + 10, 24, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); continue; }
    if (s.eyes === 'wince') { g.lineWidth = 7; g.beginPath(); g.moveTo(ex - sx * 24, ey - 20); g.lineTo(ex + sx * 16, ey); g.lineTo(ex - sx * 24, ey + 20); g.stroke(); continue; }
    const k = s.eyes === 'shock' ? 1.15 : 1, lx = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 26 * k, 34 * k, 0, 0, 7); g.fill();
    const ir = g.createLinearGradient(0, ey - 30, 0, ey + 34); ir.addColorStop(0, '#4a2414'); ir.addColorStop(1, '#a8673c');
    g.fillStyle = ir; g.beginPath(); g.ellipse(ex + lx, ey + 4, 21 * k, 29 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#26120a'; g.beginPath(); g.ellipse(ex + lx, ey + 6, s.eyes === 'shock' ? 7 : 11, s.eyes === 'shock' ? 10 : 15, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 8 + lx, ey - 9, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 16, 4, 0, 7); g.fill();
    g.lineWidth = 6; g.beginPath(); g.ellipse(ex, ey, 27 * k, 35 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(ex + sx * 22, ey - 26); g.lineTo(ex + sx * 36, ey - 38); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 27, ey - 16); g.lineTo(ex + sx * 41, ey - 22); g.stroke();
  }
  g.strokeStyle = '#7a4a30'; g.lineWidth = 5; g.lineCap = 'round';
  const by = s.eyes === 'shock' ? 66 : s.eyes === 'wince' ? 80 : 76;
  for (const [ex, sx] of [[98, -1], [202, 1]]) { g.beginPath(); g.moveTo(ex - 20, by + (s.eyes === 'wince' ? sx * 6 : 0)); g.quadraticCurveTo(ex, by - 9, ex + 20, by - (s.eyes === 'wince' ? sx * 6 : 0)); g.stroke(); }
  if (s.mouth === 'o') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 12, 16, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'laugh') { g.fillStyle = '#c8506a'; g.beginPath(); g.moveTo(128, 206); g.quadraticCurveTo(150, 246, 172, 206); g.closePath(); g.fill(); g.fillStyle = '#ff9bb0'; g.beginPath(); g.ellipse(150, 226, 9, 6, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'wave') { g.strokeStyle = '#d2556f'; g.lineWidth = 5; g.beginPath(); g.moveTo(132, 214); for (let i = 1; i <= 4; i++) g.lineTo(132 + i * 9, 214 + (i % 2 ? -6 : 0)); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 200, 16, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke(); }
}

export function makeGirl() {
  // 造型 F「低麻花辫」: 深棕发齐刘海 + 两条低麻花辫 (粉色发圈) + 小雏菊发夹; 棕色大眼睛;
  // 奶油黄波点开衫 (粉/白波点, 白色门襟 + 粉扣子, 白领子, 白袖口) + 粉色格纹百褶裙; 白色及膝袜 (粉边) + 棕色鞋
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const dots = canvasTex(128, 128, (g) => {
    g.fillStyle = '#f3dc9c'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#f39ab4'; g.beginPath(); g.arc(x * 32 + 16 + (y % 2) * 16, y * 32 + 16, 5, 0, 7); g.fill(); }
  });
  dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.repeat.set(2, 2);
  const plaid = canvasTex(128, 128, (g) => {
    g.fillStyle = '#f5a3bd'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,255,255,0.55)'; for (const p of [20, 84]) { g.fillRect(p, 0, 10, 128); g.fillRect(0, p, 128, 10); }
    g.fillStyle = 'rgba(232,96,140,0.35)'; for (const p of [50, 114]) { g.fillRect(p, 0, 6, 128); g.fillRect(0, p, 128, 6); }
  });
  plaid.wrapS = plaid.wrapT = THREE.RepeatWrapping; plaid.repeat.set(3, 1);
  const knit = std('#ffffff', { map: dots }), skirtM = std('#ffffff', { map: plaid }), pinkB = std('#f0839f');
  const skin = std('#f6cdb6'), hair = std('#6e3a22'), hairHi = std('#84492d'), hairDk = std('#5a2e1a');
  const white = std('#fbf6f4'), shoe = std('#7a4a2e'), tie = std('#ef6f93');
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 0.85, 0); root.add(piv);
    const l = box(0.2, 0.4, 0.22, skin, 0.06); l.position.y = -0.2; piv.add(l);
    const sk = box(0.23, 0.42, 0.25, white, 0.06); sk.position.y = -0.55; piv.add(sk);
    const band = box(0.24, 0.05, 0.26, pinkB, 0.02); band.position.y = -0.34; piv.add(band);
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.78, 0.05); piv.add(sh);
    legs.push(piv);
  }
  const skirtG = new THREE.Group(); root.add(skirtG);
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.7, 0.62, 16, 1), skirtM); skirt.position.y = 1.22; skirtG.add(skirt);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 16, 1), pinkB); belt.position.y = 1.56; root.add(belt);
  const torso = box(0.78, 0.66, 0.46, knit, 0.12); torso.position.y = 1.88; root.add(torso);
  const placket = box(0.2, 0.62, 0.04, white, 0.02); placket.position.set(0, 1.88, 0.235); root.add(placket);
  for (const y of [2.06, 1.9, 1.74]) { const b = box(0.06, 0.06, 0.04, tie, 0.02); b.position.set(0.14, y, 0.25); root.add(b); }
  const collar = box(0.6, 0.06, 0.4, white, 0.03); collar.position.set(0, 2.22, 0.02); root.add(collar);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.12, 0); root.add(piv);
    const a = box(0.24, 0.66, 0.26, knit, 0.08); a.position.y = -0.33; piv.add(a);
    const cuff = box(0.27, 0.08, 0.29, white, 0.03); cuff.position.y = -0.68; piv.add(cuff);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.8; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = box(0.22, 0.2 + (i % 2) * 0.04, 0.1, i % 2 ? hairHi : hair, 0.05); b.position.set(-0.32 + i * 0.21, 0.72 - (i % 2) * 0.02, 0.4); headG.add(b); }
  for (const sx of [-1, 1]) {   // 两侧鬓发 (到下巴, 末端往里卷)
    const s_ = box(0.14, 0.62, 0.3, hair, 0.06); s_.position.set(sx * 0.47, 0.5, 0.22); headG.add(s_);
    const c_ = box(0.16, 0.14, 0.16, hairHi, 0.06); c_.position.set(sx * 0.43, 0.17, 0.3); c_.rotation.z = sx * 0.5; headG.add(c_);
    const r_ = box(0.14, 0.8, 0.5, hair, 0.06); r_.position.set(sx * 0.48, 0.48, -0.16); headG.add(r_);
  }
  const back_ = box(0.92, 0.85, 0.16, hair, 0.08); back_.position.set(0, 0.45, -0.4); headG.add(back_);
  // 两条低麻花辫: 从耳后低处垂到胸前, 粉色发圈
  const braids = [];
  for (const sx of [-1, 1]) {
    const bg = new THREE.Group(); bg.position.set(sx * 0.46, 0.08, -0.22); headG.add(bg);
    let pp = bg; const links = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Group(); s.position.y = i ? -0.16 : 0; pp.add(s); pp = s;
      const m = box(0.19 - i * 0.008, 0.19, 0.19, i % 2 ? hairDk : hairHi, 0.07); m.position.set((i % 2 ? 0.03 : -0.03) * sx, -0.08, 0); m.rotation.z = (i % 2 ? 0.3 : -0.3); s.add(m);
      links.push(s);
    }
    const tg = new THREE.Group(); tg.position.y = -0.17; pp.add(tg);
    tg.add(box(0.2, 0.06, 0.2, tie, 0.02));
    const end = box(0.14, 0.16, 0.14, hair, 0.05); end.position.y = -0.1; tg.add(end);
    braids.push(links);
  }
  // 小雏菊发夹 (右上)
  const bowG = new THREE.Group(); bowG.position.set(0.28, 0.78, 0.44); headG.add(bowG);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.06, 10, 8), white); p.scale.set(1, 1.6, 0.5); const a = i * 2 * Math.PI / 5; p.position.set(0.08 * Math.sin(a), 0.08 * Math.cos(a), 0); p.rotation.z = -a; bowG.add(p); }
  const ctr = box(0.07, 0.07, 0.06, std('#f2c230'), 0.02); ctr.position.z = 0.02; bowG.add(ctr);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'open', mouth: 'smile', look: 0 };
  return {
    root, headG, arms, legs, skirtG,
    // o: eyes(open/closed/happy/shock/wince), mouth(smile/o/laugh/wave), wave, reach, pet, hug, sit, lie, headYaw, headPitch, look
    update(t, o = {}) {
      root.visible = true;
      const lie = !!o.lie;
      root.scale.set(1, 1 + (lie ? 0 : 0.008 * Math.sin(t * 2.4)), 1);
      st.eyes = o.eyes || 'open';
      if (st.eyes === 'open' && (t % 2.9) < 0.12) st.eyes = 'closed';
      st.mouth = o.mouth || 'smile'; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const breath = Math.sin(t * (o.eyes === 'closed' ? 1.5 : 2.4));
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * breath);
      arms[1].rotation.set(0, 0, 0.1 + 0.03 * breath);
      if (o.reach) arms[1].rotation.set(-1.3 + 0.08 * Math.sin(t * 5), 0, 0.1);
      if (o.pet) arms[1].rotation.set(-0.95 + 0.18 * Math.sin(t * 4), -0.25, 0.35 + 0.1 * Math.sin(t * 4));
      if (o.hug) { arms[0].rotation.set(-1.1, 0, -0.45); arms[1].rotation.set(-1.1, 0, 0.45); }
      if (lie) { arms[0].rotation.set(0, 0, -0.05); arms[1].rotation.set(0, 0, 0.05); }
      legs.forEach(l => l.rotation.x = o.sit ? -Math.PI / 2 : 0);
      skirtG.scale.set(1, o.sit || lie ? 0.75 : 1, o.sit || lie ? 0.6 : 1);
      skirtG.position.y = o.sit || lie ? 0.28 : 0;
      headG.rotation.set((o.headPitch || 0) + (lie ? 0 : 0.03 * breath), o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      braids.forEach((links, i) => links.forEach((s, j) => { s.rotation.z = (lie ? 0 : 0.05) * Math.sin(t * 2 + i + j * 0.5); s.rotation.x = lie ? 0.12 : 0.03 * Math.sin(t * 1.7 + j); }));
    },
  };
}
