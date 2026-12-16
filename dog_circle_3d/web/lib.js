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

// ------------------------------------------------------------------ 主人脸 (大眼睛女生)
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

// 棒球帽 (玫瑰粉 + 白色徽章 + 粉色菱形), 用在主人和狗狗身上
const badgeTex = canvasTex(128, 96, (g) => {
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(6, 6, 116, 84, 10); g.fill();
  g.fillStyle = '#e8507c'; g.beginPath(); g.moveTo(64, 14); g.lineTo(96, 48); g.lineTo(64, 82); g.lineTo(32, 48); g.closePath(); g.fill();
});
export function makeCap(s = 1) {
  const g = new THREE.Group(), pink = std('#f07a9a'), pinkDk = std('#e2607f');
  const dome = box(0.96 * s, 0.26 * s, 0.9 * s, pink, 0.12 * s); dome.position.y = 0.13 * s; g.add(dome);
  const brim = box(0.92 * s, 0.05 * s, 0.42 * s, pinkDk, 0.02 * s); brim.position.set(0, 0.02 * s, 0.58 * s); brim.rotation.x = 0.1; g.add(brim);
  const btn = box(0.12 * s, 0.06 * s, 0.12 * s, std('#ffffff'), 0.02 * s); btn.position.y = 0.28 * s; g.add(btn);
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * s, 0.22 * s), new THREE.MeshStandardMaterial({ map: badgeTex, transparent: true, roughness: 0.6 }));
  bd.position.set(0, 0.15 * s, 0.452 * s); g.add(bd);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ 方块狗狗 (奶油白 + 焦糖垂耳, 戴粉色棒球帽 + 天蓝三角巾)
export const DOG = { body: '#fbf0e4', ear: '#b9784f', muzzle: '#fff8f0', nose: '#5a3440', tail: '#f3dcc6' };
export const WOLF = { body: '#a9a2a8', ear: '#7d7480', muzzle: '#e3dde0', nose: '#2e2630', tail: '#938b94' };
function patternTex(base, seed) {   // 身上花纹: 小骨头 + 小爪印 (粉 / 天蓝 / 白)
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (seed < 0) return;
    const r = rng(seed), cols = ['#f07a9a', '#7fb6ec', '#ffffff', '#f6a6bd'];
    const bone = (x, y, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
      g.fillRect(-14, -4, 28, 8); for (const sx of [-14, 14]) for (const sy of [-5, 5]) { g.beginPath(); g.arc(sx, sy, 6, 0, 7); g.fill(); }
      g.restore();
    };
    const paw = (x, y, a, c) => {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
      g.beginPath(); g.ellipse(0, 4, 9, 7, 0, 0, 7); g.fill();
      for (const [px, py] of [[-10, -6], [-3, -11], [4, -11], [11, -6]]) { g.beginPath(); g.arc(px, py, 3.6, 0, 7); g.fill(); }
      g.restore();
    };
    for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 128 + 40 + (gy % 2) * 46 + r() * 20, y = gy * 128 + 40 + r() * 40, a = (r() - 0.5) * 1.6, c = cols[(gx + gy * 2) % 4];
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) ((gx + gy) % 2 ? bone : paw)(x + dx, y + dy, a, c);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const bandanaTex = canvasTex(256, 200, (g, w, h) => {
  g.fillStyle = '#6f9fd8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w / 2, h); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(110, 150, 36, 8, -0.1, 0, 7); g.fill();
  g.fillStyle = '#f39ab4'; g.beginPath(); g.ellipse(140, 52, 46, 10, 0.05, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; for (const [x, y] of [[60, 30], [196, 30], [128, 100]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});

function drawDogFace(g, s) {
  const w = 440, h = 380; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(238,92,138,0.6)';
  for (const x of [40, 336]) { g.beginPath(); g.roundRect(x, 236, 64, 28, 8); g.fill(); }
  for (const ex of [128, 312]) {
    const ey = 150, lx = s.look * 12, ly = s.lookY * 8;
    // 小眉毛 (担心时八字眉)
    g.fillStyle = '#6b4134';
    g.save(); g.translate(ex, ey - 92); g.rotate((ex < 220 ? 1 : -1) * (s.worried ? -0.35 : 0.08)); g.fillRect(-26, -6, 52, 12); g.restore();
    if (s.eyes === 'happy' || s.eyes === 'closed') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 18; g.lineCap = 'square';
      g.beginPath();
      if (s.eyes === 'happy') { g.moveTo(ex - 44, ey + 24); g.lineTo(ex, ey - 18); g.lineTo(ex + 44, ey + 24); }
      else { g.moveTo(ex - 46, ey + 6); g.lineTo(ex, ey + 26); g.lineTo(ex + 46, ey + 6); }
      g.stroke(); continue;
    }
    const open = s.open, eh = 124 * open, top = ey - 62 + (1 - open) * 58;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 52, ey - 6, 104, 12); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 52, top, 104, eh);
    if (open > 0.6) {
      g.fillStyle = '#d9d9de'; g.fillRect(ex - 36 + lx, top + 14 + ly, 40, 40);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 36 + lx, top + 14 + ly, 34, 34);
      g.fillRect(ex + 12 + lx, top + 72 + ly, 20, 20); g.fillRect(ex - 14 + lx, top + 80 + ly, 12, 12);
    }
  }
}
function drawMouth(g, s) {
  const w = 200, h = 120; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#a3466c'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  if (s.mouth === 'o') { g.fillStyle = '#a3466c'; g.beginPath(); g.ellipse(100, 62, 22, 26, 0, 0, 7); g.fill(); return; }
  if (s.mouth === 'flat') { g.beginPath(); g.moveTo(70, 56); g.lineTo(130, 56); g.stroke(); return; }
  if (s.mouth === 'tongue') { g.fillStyle = '#f2738f'; g.beginPath(); g.roundRect(80, 50, 40, 62, 18); g.fill(); g.strokeStyle = '#d4567a'; g.lineWidth = 4; g.beginPath(); g.moveTo(100, 60); g.lineTo(100, 96); g.stroke(); g.strokeStyle = '#a3466c'; g.lineWidth = 8; }
  g.beginPath(); g.moveTo(52, 40); g.lineTo(76, 60); g.lineTo(100, 40); g.lineTo(124, 60); g.lineTo(148, 40); g.stroke();
}

export function makeDog(opts = {}) {
  const C = opts.wolf ? WOLF : DOG;
  const root = new THREE.Group();
  const bodyTex = patternTex(C.body, opts.wolf ? -1 : 7);
  const bodyMat = std('#ffffff', { map: bodyTex });
  const headMat = std(C.body, { emissive: new THREE.Color(C.body), emissiveIntensity: 0.1 });
  const earMat = std(C.ear), muzMat = std(C.muzzle), noseMat = std(C.nose), tailMat = std(C.tail);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.9, 0.72, 1.3, 0.08), bodyMat); body.position.set(0, 0.78, -0.35); bodyPivot.add(body);
  const legs = [];
  for (const [sx, z] of [[-1, 0.1], [1, 0.1], [-1, -0.82], [1, -0.82]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.27, 0.5, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.24, 0.5, 0.26, 0.05), bodyMat); l.position.y = -0.24; piv.add(l);
    const paw = mesh(rbox(0.27, 0.1, 0.3, 0.04), muzMat); paw.position.set(0, -0.45, 0.02); piv.add(paw);
    legs.push(piv);
  }
  // 尾巴: 4 节方块
  const tailBase = new THREE.Group(); tailBase.rotation.order = 'YXZ'; tailBase.position.set(0, 1.0, -0.98); bodyPivot.add(tailBase);
  const tsegs = []; { let p = tailBase; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.position.y = i ? 0.2 : 0; const m = mesh(rbox(0.16 - i * 0.015, 0.24, 0.16 - i * 0.015, 0.05), i === 3 ? muzMat : tailMat); m.position.y = 0.1; s.add(m); p.add(s); p = s; tsegs.push(s); } }
  // 三角巾
  if (!opts.wolf) {
    const tri = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.66), new THREE.MeshStandardMaterial({ map: bandanaTex, transparent: true, side: THREE.DoubleSide, roughness: 0.7, alphaTest: 0.5 }));
    tri.position.set(0, 0.68, 0.315); tri.rotation.x = -0.12; tri.castShadow = true; bodyPivot.add(tri);
    const band = box(0.94, 0.1, 0.6, std('#6f9fd8'), 0.04); band.position.set(0, 1.0, 0.05); bodyPivot.add(band);
  }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.02, 0.22); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.05, 0.9, 0.9, 0.08), headMat); head.position.set(0, 0.32, 0.12); headPivot.add(head);
  const faceTex = canvasTex(440, 380, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.846), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.34, 0.575); headPivot.add(face);
  const snout = new THREE.Group(); snout.position.set(0, 0.1, 0.6); headPivot.add(snout);
  const muz = mesh(rbox(0.46, 0.3, 0.26, 0.07), muzMat); muz.position.z = 0.1; snout.add(muz);
  const nose = mesh(rbox(0.2, 0.11, 0.08, 0.03), noseMat); nose.position.set(0, 0.11, 0.24); snout.add(nose);
  const mouthTex = canvasTex(200, 120, () => {});
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.216), new THREE.MeshBasicMaterial({ map: mouthTex, transparent: true }));
  mouth.position.set(0, -0.04, 0.232); snout.add(mouth);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); headPivot.add(ep);
    if (opts.wolf) {
      ep.position.set(sx * 0.3, 0.76, 0.05);
      const e = mesh(new THREE.ConeGeometry(0.2, 0.42, 4, 1), earMat); e.rotation.y = Math.PI / 4; e.position.y = 0.2; ep.add(e);
    } else {
      ep.position.set(sx * 0.56, 0.7, 0.12);
      const e = mesh(rbox(0.11, 0.44, 0.3, 0.05), earMat); e.position.set(sx * 0.02, -0.2, 0); ep.add(e);
    }
    ears.push(ep);
  }
  let cap = null;
  if (!opts.wolf) { cap = makeCap(0.8); cap.position.set(-0.08, 0.76, 0.08); cap.rotation.set(-0.08, 0.25, 0.12); headPivot.add(cap); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, worried: false, mouth: 'w' };
  return {
    root, bodyPivot, headPivot, legs, tailBase, snout,
    // o: walk, lie(0..1), dig, sniff, curl, yaw/pitch/tilt, wag, eyes, mouth, worried, look
    update(t, o = {}) {
      root.visible = true;
      const lie = o.lie || 0, curl = o.curl || 0;
      const br = Math.sin(t * (lie > 0.9 ? 1.4 : 2.3)) * (lie > 0.9 ? 0.025 : 0.015);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      bodyPivot.position.y = -0.36 * lie + (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.3 + (o.dropY || 0);
      const wk = (o.walk || 0) * (1 - lie);
      legs.forEach((l, i) => {
        const front = i < 2;
        let a = wk * 0.55 * Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI));
        if (front && o.dig && i === 0) a += -0.9 * (0.5 + 0.5 * Math.sin(t * 14)) * o.dig;
        if (front && o.dig && i === 1) a += -0.9 * (0.5 + 0.5 * Math.sin(t * 14 + Math.PI)) * o.dig;
        l.rotation.x = lerp(a, front ? -1.5 : 1.5, lie);
      });
      const sniff = o.sniff || 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sniff * (0.25 + 0.06 * Math.sin(t * 22)) + lie * 0.12,
        (o.yaw || 0) + 0.1 * Math.sin(t * 1.1) + curl * 1.2, (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      headPivot.position.set(curl * 0.25, 1.02 - curl * 0.12, 0.22 - curl * 0.1);
      snout.scale.setScalar(1 + sniff * 0.04 * Math.sin(t * 30));
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        if (opts.wolf) ep.rotation.set(-0.15 * Math.sin(t * 1.3 + i) - 0.3 * flick, sx * 0.15 * Math.sin(t * 0.9 + i), -sx * (0.12 + 0.2 * flick));
        else ep.rotation.set(0.1 * Math.sin(t * 1.4 + i), 0, sx * (0.12 + 0.1 * Math.sin(t * 2.2 + i) + 0.35 * (o.walk || 0) * Math.abs(Math.sin(t * 10)) + 0.3 * flick));
      });
      const wag = o.wag ?? 0.5;
      tailBase.rotation.set(lerp(-0.55, -1.5, Math.max(lie * 0.6, curl)), curl * 2.0, 0);
      tsegs.forEach((s, j) => { s.rotation.z = wag * 0.5 * Math.sin(t * 12 - j * 0.5) + curl * 0.35; s.rotation.x = 0.08 * j; });
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, worried: !!o.worried, mouth: o.mouth || 'w' });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 主人 (造型 E): 长卷发 + 粉色棒球帽, 爱心大T + 牛仔短裤
const heartShirt = (() => { const t = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7ea7dc'; g.fillRect(0, 0, w, h);
  const hrt = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.2, y, x - s * 0.6, y - s * 0.9, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.2, y, x, y + s * 0.9); g.fill(); };
  const r = rng(4);
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) hrt(gx * 64 + 32 + (gy % 2) * 18 - 9, gy * 64 + 32 + r() * 8, 11, (gx + gy) % 2 ? '#f06e8e' : '#ffffff');
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const phoneTex = canvasTex(120, 220, () => {});
function drawPhone(t) {
  const g = phoneTex.userData.g; g.fillStyle = '#fbe3ec'; g.fillRect(0, 0, 120, 220);
  g.fillStyle = '#8fd0f7'; g.fillRect(8, 20, 104, 160);
  g.fillStyle = '#f9c9d8'; g.beginPath(); g.ellipse(60, 140, 40, 14, 0, 0, 7); g.fill();
  const a = t * 4; g.fillStyle = '#fbf0e4'; g.fillRect(60 + 22 * Math.cos(a) - 12, 120 + 8 * Math.sin(a) - 10, 24, 18);   // 屏幕里转圈的小狗
  g.fillStyle = '#ff4d6d'; if ((t % 1) < 0.6) { g.beginPath(); g.arc(22, 34, 6, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(60, 200, 10, 0, 7); g.fill();
  phoneTex.needsUpdate = true;
}
export function makeOwner() {
  const root = new THREE.Group();
  const skin = std('#f7d3bd'), hair = std('#8a4f2e'), hairHi = std('#a5643c'), denim = std('#8fb3dd'), denimDk = std('#6f95c8');
  const shirt = std('#ffffff', { map: heartShirt }), hem = std('#4f82c6'), white = std('#fbf7f8'), pinkS = std('#f07a9a');
  for (const sx of [-1, 1]) {
    const l = box(0.2, 0.86, 0.22, skin, 0.06); l.position.set(sx * 0.17, 0.52, 0); root.add(l);
    const sh = box(0.28, 0.16, 0.38, white, 0.05); sh.position.set(sx * 0.17, 0.08, 0.05); root.add(sh);
    const sole = box(0.3, 0.04, 0.4, pinkS, 0.02); sole.position.set(sx * 0.17, 0.02, 0.05); root.add(sole);
    const stripe = box(0.14, 0.04, 0.02, pinkS, 0.01); stripe.position.set(sx * 0.17, 0.12, 0.25); root.add(stripe);
    const cuff = box(0.32, 0.12, 0.38, denimDk, 0.04); cuff.position.set(sx * 0.18, 0.98, 0); root.add(cuff);
    const leg = box(0.3, 0.24, 0.36, denim, 0.04); leg.position.set(sx * 0.18, 1.12, 0); root.add(leg);
  }
  const shorts = box(0.74, 0.22, 0.44, denim, 0.06); shorts.position.y = 1.3; root.add(shorts);
  const hemB = box(0.86, 0.1, 0.52, hem, 0.04); hemB.position.y = 1.45; root.add(hemB);
  const torso = box(0.82, 0.72, 0.48, shirt, 0.1); torso.position.y = 1.85; root.add(torso);
  const col = box(0.36, 0.05, 0.06, hem, 0.02); col.position.set(0, 2.2, 0.23); root.add(col);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.5, 2.1, 0); root.add(piv);
    const sl = box(0.3, 0.32, 0.34, shirt, 0.08); sl.position.y = -0.1; piv.add(sl);
    const a = box(0.16, 0.6, 0.18, skin, 0.06); a.position.y = -0.52; piv.add(a);
    const hnd = box(0.2, 0.18, 0.22, skin, 0.07); hnd.position.y = -0.88; piv.add(hnd);
    arms.push(piv);
  }
  const phone = new THREE.Group(); phone.position.set(0, -0.98, 0.12); arms[1].add(phone);
  { const b = box(0.2, 0.36, 0.04, '#f07a9a', 0.02); phone.add(b);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.31), new THREE.MeshBasicMaterial({ map: phoneTex })); scr.position.z = -0.022; scr.rotation.y = Math.PI; phone.add(scr); }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.92, 0.2, 0.84, hair, 0.08); top.position.y = 0.82; headG.add(top);
  for (let i = 0; i < 3; i++) { const b = box(0.32, 0.18, 0.1, i % 2 ? hairHi : hair, 0.05); b.position.set(-0.28 + i * 0.28, 0.72, 0.39); b.rotation.z = 0.25 - i * 0.18; headG.add(b); }
  const backH = box(0.9, 0.9, 0.2, hair, 0.08); backH.position.set(0, 0.38, -0.36); headG.add(backH);
  // 卷发: 一节一节交错的小方块链
  const curls = [];
  for (const [x, z, n] of [[-0.48, 0.15, 6], [-0.5, -0.12, 7], [0.48, 0.15, 6], [0.5, -0.12, 7], [-0.3, -0.42, 7], [0, -0.44, 7], [0.3, -0.42, 7]]) {
    const c = new THREE.Group(); c.position.set(x, 0.62, z); headG.add(c);
    for (let k = 0; k < n; k++) { const b = box(0.17, 0.2, 0.17, k % 2 ? hairHi : hair, 0.06); b.position.set((k % 2 ? 0.035 : -0.035) * Math.sign(x || 1), -k * 0.18, 0); c.add(b); }
    curls.push(c);
  }
  const cap = makeCap(1.0); cap.position.set(0, 0.86, 0.02); cap.rotation.z = 0.06; headG.add(cap);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      phone.visible = !!o.phone; if (o.phone) drawPhone(t);
      arms[0].rotation.set(0, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4));
      if (o.phone) arms[1].rotation.set(-1.35 + 0.03 * Math.sin(t * 2), 0, 0.15);
      else arms[1].rotation.set(0, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4));
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      curls.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(t * 1.6 + i); c.rotation.x = 0.04 * Math.sin(t * 1.3 + i * 0.7); });
    },
  };
}

// ------------------------------------------------------------------ 兽医: 白大褂 + 薄荷绿, 深色短发, 听诊器
export function makeVet() {
  const root = new THREE.Group();
  const skin = std('#f3cdb2'), hair = std('#3b2a30'), coat = std('#ffffff'), mint = std('#7fd3b8');
  for (const sx of [-1, 1]) {
    const l = box(0.22, 0.9, 0.24, mint, 0.06); l.position.set(sx * 0.17, 0.5, 0); root.add(l);
    const sh = box(0.28, 0.14, 0.36, std('#5a6aa0'), 0.05); sh.position.set(sx * 0.17, 0.07, 0.05); root.add(sh);
  }
  const torso = box(0.86, 1.2, 0.5, coat, 0.1); torso.position.y = 1.6; root.add(torso);
  const scrub = box(0.3, 0.3, 0.04, mint, 0.02); scrub.position.set(0, 2.0, 0.25); root.add(scrub);
  const steth = mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24, Math.PI), std('#5a6aa0')); steth.position.set(0, 2.05, 0.27); steth.rotation.z = Math.PI; root.add(steth);
  const disc = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), std('#c9d2e0')); disc.rotation.x = Math.PI / 2; disc.position.set(0.22, 1.82, 0.28); root.add(disc);
  const cross = box(0.14, 0.04, 0.02, '#f07a9a', 0.01); cross.position.set(-0.24, 1.95, 0.26); root.add(cross);
  const cross2 = box(0.04, 0.14, 0.02, '#f07a9a', 0.01); cross2.position.set(-0.24, 1.95, 0.26); root.add(cross2);
  const arms = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.1, 0); root.add(piv);
    const a = box(0.2, 0.8, 0.22, coat, 0.06); a.position.y = -0.4; piv.add(a); const hd = box(0.18, 0.16, 0.2, skin, 0.06); hd.position.y = -0.88; piv.add(hd); arms.push(piv); }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.92, 0.24, 0.84, hair, 0.08); top.position.y = 0.84; headG.add(top);
  const bang = box(0.86, 0.14, 0.1, hair, 0.04); bang.position.set(0, 0.74, 0.38); headG.add(bang);
  const bob = box(0.94, 0.62, 0.5, hair, 0.08); bob.position.set(0, 0.5, -0.2); headG.add(bob);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return { root, update(t, o = {}) {
    root.visible = true; root.position.y = 0.02 * Math.sin(t * 2.2 + 1);
    st.blink = (t % 3.3) < 0.12; st.look = o.look ?? 0; drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    headG.rotation.set(o.nod ? 0.15 * Math.max(0, Math.sin(t * 5)) : 0, o.headYaw || 0, 0.05 * Math.sin(t * 1.2));
    arms[0].rotation.z = -0.1; arms[1].rotation.set(o.point ? -1.2 : 0, 0, 0.1);
  } };
}
