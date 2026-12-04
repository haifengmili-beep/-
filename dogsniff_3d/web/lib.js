// 共享工具 + 3D 方块狗 (参考用户给的方块狗造型: 大方头、方眼白高光、奶油色嘴套、垂耳、头顶小呆毛、爪印骨头花纹) + 两位主人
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

// ------------------------------------------------------------------ 方块狗
export const DOGS = {
  mango:  { fur: '#f2a536', dark: '#c8761c', light: '#f9dcae', brow: '#f9d49c', blush: '#ee7b5a', collar: '#e8587e', pat: 'rgba(255,255,255,0.85)' },
  sesame: { fur: '#a9a8b4', dark: '#6c6b79', light: '#f3ece7', brow: '#dcd9e2', blush: '#f2899f', collar: '#4f95e6', pat: 'rgba(255,255,255,0.8)' },
  milk:   { fur: '#f7f2ea', dark: '#d39b68', light: '#fffaf4', brow: '#e6d2bc', blush: '#f59ab0', collar: '#45b27c', pat: 'rgba(214,160,110,0.7)' },
  cocoa:  { fur: '#a4683f', dark: '#6b3f25', light: '#ecc9a0', brow: '#d9a878', blush: '#f08a78', collar: '#f6c945', pat: 'rgba(255,230,200,0.7)' },
  bean:   { fur: '#4c4655', dark: '#2e2a35', light: '#e0a868', brow: '#e0a868', blush: '#f08aa0', collar: '#ff7a59', pat: 'rgba(255,255,255,0.6)' },
  peach:  { fur: '#f6c9a2', dark: '#e08d6a', light: '#fff1e2', brow: '#ffe2c8', blush: '#f2819a', collar: '#9b7be0', pat: 'rgba(255,255,255,0.85)' },
};

function furTex(P) {   // 身体: 毛色 + 小爪印 + 小骨头
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = P.fur; g.fillRect(0, 0, w, h);
    const r = rng(P.fur.length * 7 + P.fur.charCodeAt(2));
    g.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h, 2 + r() * 10, 2);
    const paw = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = P.pat;
      g.beginPath(); g.ellipse(0, 4, 8, 7, 0, 0, 7); g.fill();
      for (const [dx, dy] of [[-8, -6], [-3, -11], [3, -11], [8, -6]]) { g.beginPath(); g.ellipse(dx, dy, 2.6, 3.4, 0, 0, 7); g.fill(); }
      g.restore(); };
    const bone = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = P.pat;
      g.fillRect(-10, -2.5, 20, 5); for (const dx of [-10, 10]) for (const dy of [-3, 3]) { g.beginPath(); g.arc(dx, dy, 3.6, 0, 7); g.fill(); }
      g.restore(); };
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
      const x = gx * 85 + 30 + r() * 25, y = gy * 85 + 30 + r() * 25, a = (r() - 0.5) * 1.4;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) ((gx + gy) % 2 ? bone : paw)(x + dx, y + dy, 1.5, a);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function drawDogFace(g, s, P) {
  const w = 480, h = 400; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = P.blush; g.globalAlpha = 0.85;
  for (const x of [34, 376]) { g.beginPath(); g.roundRect(x, 238, 70, 26, 8); g.fill(); }
  g.globalAlpha = 1;
  // 眉毛 (浅色小方块, 情绪会动)
  g.fillStyle = P.brow;
  for (const [ex, sx] of [[150, -1], [330, 1]]) {
    const up = s.brow * 14;  // brow>0 担心(内侧上扬), <0 生气(内侧下压)
    g.save(); g.translate(ex, 72 - Math.abs(s.brow) * 4); g.rotate(sx * s.brow * -0.35); g.beginPath(); g.roundRect(-36, -12 - up * 0.3, 72, 24, 9); g.fill(); g.restore();
  }
  for (const [ex] of [[150], [330]]) {
    const ey = 168, lx = s.look * 14, ly = s.lookY * 10;
    const dk = '#2a1416';
    if (s.eyes === 'happy') {
      g.strokeStyle = dk; g.lineWidth = 22; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 48, ey + 24); g.lineTo(ex, ey - 22); g.lineTo(ex + 48, ey + 24); g.stroke(); continue;
    }
    if (s.eyes === 'heart') {
      g.fillStyle = '#ff4f86'; g.save(); g.translate(ex, ey); const k = 1 + 0.12 * s.pulse; g.scale(k, k);
      g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-90, -10, -40, -70, 0, -26); g.bezierCurveTo(40, -70, 90, -10, 0, 50); g.fill();
      g.fillStyle = '#fff'; g.fillRect(-36, -30, 18, 18); g.restore(); continue;
    }
    if (s.eyes === 'shock') {   // 白眼框 + 小黑点
      g.fillStyle = dk; g.fillRect(ex - 58, ey - 64, 116, 128);
      g.fillStyle = '#ffffff'; g.fillRect(ex - 46, ey - 52, 92, 104);
      g.fillStyle = dk; g.fillRect(ex - 14 + lx, ey - 14 + ly, 28, 28); continue;
    }
    let top = ey - 64, hh = 128;
    if (s.open < 1) { const o = s.open; top = ey - 64 + (1 - o) * 58; hh = Math.max(12, 128 * o); }
    g.fillStyle = dk; g.fillRect(ex - 56, top, 112, hh);
    if (hh > 40) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 40 + lx, top + 16 + ly, 38, 38);
      g.fillRect(ex + 14 + lx, top + 78 + ly, 18, 18);
      if (s.shine) { g.fillRect(ex + 22 + lx, top + 14, 9, 9); }
    }
    if (s.eyes === 'half') {   // 半眯眼 (怀疑 / 吃醋): 上半被眼皮盖住
      g.fillStyle = P.fur; g.fillRect(ex - 62, ey - 70, 124, 70);
      g.fillStyle = dk; g.fillRect(ex - 60, ey - 6, 120, 12);
    }
  }
}
function drawMouth(g, s) {
  const w = 256, h = 160; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#6b2a1e'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 62); g.stroke();
  if (s.mouth === 'open' || s.mouth === 'bark') {
    const o = s.mouth === 'bark' ? 0.5 + 0.5 * s.barkK : 1;
    g.fillStyle = '#6b2a1e'; g.beginPath(); g.roundRect(84, 60, 88, 30 + 50 * o, 16); g.fill();
    g.fillStyle = '#ff7f9c'; g.beginPath(); g.roundRect(98, 70 + 36 * o, 60, 20 + 4 * o, 10); g.fill();
  } else if (s.mouth === 'flat') {
    g.beginPath(); g.moveTo(88, 76); g.lineTo(168, 76); g.stroke();
  } else if (s.mouth === 'o') {
    g.fillStyle = '#6b2a1e'; g.beginPath(); g.ellipse(128, 86, 20, 24, 0, 0, 7); g.fill();
  } else {
    g.beginPath(); g.arc(102, 60, 26, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.beginPath(); g.arc(154, 60, 26, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
  }
}

export function makeDog(P) {
  const root = new THREE.Group();
  const fur = std(P.fur), dark = std(P.dark), light = std(P.light), bodyMat = std('#ffffff', { map: furTex(P) });
  const nose = std('#1c1416', { roughness: 0.25 }), tongueM = std('#f2647f', { roughness: 0.5 });
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.86, 0.72, 1.36, 0.1), bodyMat); body.position.set(0, 0.84, -0.06); bodyPivot.add(body);
  const chest = mesh(rbox(0.56, 0.46, 0.06, 0.03), light); chest.position.set(0, 0.76, 0.63); bodyPivot.add(chest);
  const legs = [];
  for (const [sx, z] of [[-1, 0.4], [1, 0.4], [-1, -0.5], [1, -0.5]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.27, 0.56, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.26, 0.5, 0.28, 0.06), fur); l.position.y = -0.27; piv.add(l);
    const p = mesh(rbox(0.3, 0.12, 0.34, 0.05), light); p.position.set(0, -0.5, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴 (短短一节, 可以翘高 / 夹住 / 狂摇)
  const tailPiv = new THREE.Group(); tailPiv.position.set(0, 1.08, -0.7); bodyPivot.add(tailPiv);
  const tail = mesh(rbox(0.17, 0.42, 0.17, 0.07), fur); tail.position.y = 0.19; tailPiv.add(tail);
  const tailTip = mesh(rbox(0.18, 0.14, 0.18, 0.06), light); tailTip.position.y = 0.4; tailPiv.add(tailTip);
  // 项圈 + 金色吊牌
  const collar = mesh(rbox(0.72, 0.1, 0.62, 0.04), std(P.collar)); collar.position.set(0, 1.13, 0.42); bodyPivot.add(collar);
  const tag = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20), std('#f6c945', { metalness: 0.4, roughness: 0.35 }));
  tag.rotation.x = Math.PI / 2; tag.position.set(0, 1.03, 0.75); bodyPivot.add(tag);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.15, 0.42); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.22, 1.02, 0.98, 0.12), fur); head.position.set(0, 0.36, 0.22); headPivot.add(head);
  const faceTex = canvasTex(480, 400, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.36, 0.715); headPivot.add(face);
  const muzzle = mesh(rbox(0.62, 0.38, 0.3, 0.1), light); muzzle.position.set(0, 0.06, 0.82); headPivot.add(muzzle);
  const noseG = new THREE.Group(); noseG.position.set(0, 0.2, 0.98); headPivot.add(noseG);
  const nz = mesh(rbox(0.3, 0.15, 0.14, 0.06), nose); noseG.add(nz);
  const nh = mesh(rbox(0.09, 0.035, 0.02, 0.012), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 })); nh.position.set(-0.04, 0.05, 0.07); noseG.add(nh);
  const mouthTex = canvasTex(256, 160, () => {});
  const mouthP = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.375), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.8 }));
  mouthP.position.set(0, 0.06, 0.972); headPivot.add(mouthP);
  const tongue = new THREE.Group(); tongue.position.set(0.05, -0.08, 0.94); headPivot.add(tongue);
  const tg = mesh(rbox(0.15, 0.22, 0.06, 0.04), tongueM); tg.position.y = -0.09; tongue.add(tg);
  const tl = mesh(rbox(0.02, 0.12, 0.02, 0.008), std('#c23f5c')); tl.position.set(0, -0.09, 0.03); tongue.add(tl);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.72, 0.2); headPivot.add(ep);
    const e = mesh(rbox(0.2, 0.62, 0.46, 0.08), dark); e.position.set(sx * 0.06, -0.24, 0); ep.add(e);
    ears.push(ep);
  }
  const tuft = new THREE.Group(); tuft.position.set(0, 0.86, 0.22); headPivot.add(tuft);
  [[-0.1, 0.22, 0.25], [0, 0.28, 0], [0.1, 0.22, -0.25]].forEach(([x, hgt, a], i) => {
    const b = mesh(rbox(0.11, hgt, 0.11, 0.05), i === 1 ? light : fur); b.position.set(x, hgt / 2, 0); b.rotation.z = -a; tuft.add(b);
  });
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', open: 1, look: 0, lookY: 0, brow: 0, shine: 1, pulse: 0, mouth: 'smile', barkK: 0 };
  const api = {
    root, bodyPivot, headPivot, noseG, tailPiv, collar, legs, P,
    // o: yaw/pitch/tilt, walk, wag(速度), tail('up'|'high'|'tuck'), ears(0..1 往后贴), eyes, mouth, tongue, sniff(0..1), hop, dropY, brow, look
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.015;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const sn = o.sniff || 0;
      const sniffBob = sn * 0.05 * Math.sin(t * 34);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + sniffBob, (o.yaw || 0) + 0.1 * Math.sin(t * 1.2), (o.tilt || 0) + 0.07 * Math.sin(t * 1.5));
      noseG.scale.set(1 + sn * 0.12 * Math.max(0, Math.sin(t * 34)), 1 + sn * 0.08 * Math.max(0, Math.sin(t * 34)), 1);
      const walk = o.walk || 0;
      legs.forEach((l, i) => { l.rotation.x = walk * 0.55 * Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      // 耳朵: 一直轻轻晃 + 走路甩动 + 时不时抖一下; 害怕时往后贴
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16;
        const back_ = o.ears || 0;
        ep.rotation.set(-0.08 * Math.sin(t * 1.3 + i) - 0.7 * back_ + walk * 0.15 * Math.sin(t * 10 + i),
                        0, sx * (0.06 + 0.06 * Math.sin(t * 1.1 + i * 1.7) + 0.3 * flick + walk * 0.12 * Math.abs(Math.sin(t * 5)) - 0.25 * back_));
      });
      tuft.rotation.z = 0.12 * Math.sin(t * 3.1); tuft.rotation.x = 0.08 * Math.sin(t * 2.3);
      // 尾巴
      const tm = o.tail || 'up', wag = o.wag ?? 1;
      const tx = tm === 'tuck' ? -2.55 : tm === 'high' ? -0.15 : -0.55;
      tailPiv.rotation.set(tx + (tm === 'tuck' ? 0.05 * Math.sin(t * 2) : 0), 0, (tm === 'tuck' ? 0.05 : 0.5) * Math.sin(t * (4 + wag * 10)) * Math.min(1, wag + 0.2));
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.7)) * 0.32 + (o.dropY || 0) + walk * 0.03 * Math.abs(Math.sin(t * 10));
      tongue.visible = o.tongue ?? true;
      tongue.rotation.x = 0.15 * Math.sin(t * 6) + (o.pant ? 0.25 * Math.sin(t * 14) : 0);
      st.eyes = o.eyes || 'normal'; st.look = o.look || 0; st.lookY = o.lookY || 0; st.brow = o.brow || 0;
      st.shine = (t % 1.8) < 0.9; st.pulse = Math.abs(Math.sin(t * 6)); st.mouth = o.mouth || 'smile'; st.barkK = Math.abs(Math.sin(t * 9));
      st.open = 1; if (st.eyes === 'normal' && (t % 2.9) < 0.12) st.open = Math.abs((t % 2.9) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st, P); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
  return api;
}

// ------------------------------------------------------------------ 主人: 方块风女生 (两种造型)
// 低麻花辫主人 (参考用户截图): 棕色低麻花辫 + 粉色发圈 + 小雏菊发卡, 黄色波点开衫 + 白门襟粉扣子, 粉色格纹裙, 白长袜粉边, 棕鞋
export const GIRL_A = { hair: '#6e3b22', hairHi: '#86492a', dress: '#f3dc9e', dressDk: '#ee8fae', collar: '#ffffff', eye: '#7a4a3a', shoe: '#6e3b22', bow: '#ec6f96', brow: '#6e3b22',
  braids: true, low: true, flower: true, dots: true, plaid: true, placket: true, cuffs: true, sock: '#fbeef2', sockTrim: '#ec6f96', sockH: 0.42 };
const dotTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#f3dc9e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f59ab8' : '#ffffff'; g.beginPath(); g.ellipse(x * 32 + 16 + (y % 2) * 16, y * 32 + 16, 5, 7, 0, 0, 7); g.fill(); }
});
dotTex.wrapS = dotTex.wrapT = THREE.RepeatWrapping;
const plaidTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f4a3bd'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(236,111,150,0.55)'; for (let x = 0; x < w; x += 64) g.fillRect(x + 20, 0, 22, h); for (let y = 0; y < h; y += 32) g.fillRect(0, y + 8, w, 10);
  g.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = 0; x < w; x += 64) g.fillRect(x + 50, 0, 4, h); for (let y = 0; y < h; y += 32) g.fillRect(0, y + 24, w, 3);
});
plaidTex.wrapS = THREE.RepeatWrapping; plaidTex.repeat.set(2, 1);
export const GIRL_B = { hair: '#b9b8c6', hairHi: '#dddce6', dress: '#fbf6f4', dressDk: '#b9b8c6', collar: '#b9b8c6', eye: '#6b5fc7', shoe: '#ef5f8a', bow: '#ef4f7f',
  brow: '#8e8d9c', braids: true, freckles: true, buttons: true, sock: '#b9b8c6' };

function drawGirlFace(g, s, P) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  if (P.freckles) { g.fillStyle = 'rgba(190,110,90,0.7)'; for (const x of [40, 54, 66, 234, 246, 260]) { g.beginPath(); g.arc(x, 176 + (x % 3) * 3, 3.2, 0, 7); g.fill(); } }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink || s.laugh) {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath();
      if (s.laugh) g.arc(ex, ey + 8, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    const k = s.shock ? 1.15 : 1, lk = s.look * 5;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = P.eye; g.beginPath(); g.ellipse(ex + lk, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lk, ey + 6, s.shock ? 9 : 14, s.shock ? 12 : 19, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + lk, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + lk, ey + 18, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
  }
  g.strokeStyle = P.brow; g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { const y = s.shock ? 66 : 80; g.beginPath(); g.moveTo(ex - 22, y); g.quadraticCurveTo(ex, y - 9, ex + 22, y); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (s.laugh) { g.fillStyle = '#c8506a'; g.beginPath(); g.arc(150, 204, 22, 0, Math.PI); g.fill(); }
  else if (s.awk) { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.moveTo(132, 218); g.lineTo(142, 212); g.lineTo(152, 218); g.lineTo(162, 212); g.lineTo(170, 218); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  if (s.sweat) { g.fillStyle = 'rgba(120,190,255,0.9)'; g.beginPath(); g.moveTo(268, 60); g.quadraticCurveTo(284, 96, 268, 100); g.quadraticCurveTo(252, 96, 268, 60); g.fill(); }
}

export function makePerson(P = GIRL_A) {
  const root = new THREE.Group();
  const dress = P.dots ? std('#ffffff', { map: dotTex }) : std(P.dress), dressDk = std(P.dressDk), skin = std('#f7d3bd'), hair = std(P.hair), hairHi = std(P.hairHi);
  const white = std(P.collar), shoe = std(P.shoe), bow = std(P.bow);
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 0.86, 0); root.add(piv);
    const l = box(0.2, 0.78, 0.22, skin, 0.06); l.position.y = -0.4; piv.add(l);
    if (P.sock) { const sh_ = P.sockH || 0.18; const so = box(0.22, sh_, 0.24, P.sock, 0.05); so.position.y = -0.77 + sh_ / 2; piv.add(so);
      if (P.sockTrim) { const tr = box(0.235, 0.06, 0.255, P.sockTrim, 0.02); tr.position.y = -0.77 + sh_; piv.add(tr); } }
    const sh = box(0.26, 0.14, 0.34, shoe, 0.05); sh.position.set(0, -0.79, 0.05); piv.add(sh);
    legs.push(piv);
  }
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.72, 0.8, P.plaid ? 12 : 8, 1), P.plaid ? std('#ffffff', { map: plaidTex }) : dress); skirt.rotation.y = Math.PI / 8; skirt.position.y = 1.15; root.add(skirt);
  const belt = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 8, 1), dressDk); belt.rotation.y = Math.PI / 8; belt.position.y = 1.56; root.add(belt);
  const hem = mesh(new THREE.CylinderGeometry(0.725, 0.73, 0.06, 8, 1), dressDk); hem.rotation.y = Math.PI / 8; hem.position.y = 0.78; hem.visible = !!P.buttons; root.add(hem);
  const torso = box(0.78, 0.62, 0.46, dress, 0.12); torso.position.y = 1.9; root.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 2.18, 0.23); c.rotation.z = -sx * 0.35; root.add(c); }
  if (P.placket) { const pk = box(0.2, 0.58, 0.04, P.collar, 0.02); pk.position.set(0, 1.9, 0.235); root.add(pk);
    for (const y of [2.06, 1.9, 1.74]) { const b = box(0.06, 0.06, 0.04, P.bow, 0.02); b.position.set(0.14, y, 0.245); root.add(b); } }
  if (P.buttons) for (const y of [1.95, 1.75]) { const b = box(0.07, 0.07, 0.04, P.dressDk, 0.02); b.position.set(0, y, 0.24); root.add(b); }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.25; root.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.48, 2.12, 0); root.add(piv);
    const sl = box(0.28, 0.28, 0.3, dress, 0.1); sl.position.y = -0.08; piv.add(sl);
    const a = box(P.cuffs ? 0.2 : 0.16, 0.62, P.cuffs ? 0.22 : 0.18, P.cuffs ? dress : skin, 0.06); a.position.y = -0.48; piv.add(a);
    if (P.cuffs) { const cf = box(0.24, 0.1, 0.26, P.collar, 0.03); cf.position.y = -0.76; piv.add(cf); }
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv); hands.push(hnd);
  }
  const headG = new THREE.Group(); headG.position.y = 2.3; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.26, 0.86, hair, 0.1); top.position.y = 0.86; headG.add(top);
  const side = [], swing = [];
  let longHair = null;
  if (P.braids) {
    for (let i = 0; i < 5; i++) { const b_ = box(0.2, 0.2, 0.14, i % 2 ? hairHi : hair, 0.07); b_.position.set(-0.38 + i * 0.19, 0.72 - (i % 2) * 0.03, 0.39); headG.add(b_); }
    for (const sx of [-1, 1]) {
      const s_ = box(0.14, 0.7, 0.5, hair, 0.06); s_.position.set(sx * 0.48, 0.5, -0.04); headG.add(s_); side.push(s_);
      const br = new THREE.Group(); br.position.set(sx * 0.5, P.low ? -0.05 : 0.2, P.low ? -0.12 : 0.05); headG.add(br); swing.push(br);
      for (let k = 0; k < 7; k++) { const b_ = box(0.17, 0.17, 0.17, k % 2 ? hairHi : hair, 0.07); b_.position.set(sx * 0.02 * k, -0.15 * k, 0); br.add(b_); }
      const bb = new THREE.Group(); bb.position.set(sx * 0.14, -1.08, 0.02); br.add(bb);
      if (P.low) { const tie = box(0.21, 0.07, 0.21, P.bow, 0.03); tie.position.set(sx * 0.11, -0.84, 0); br.add(tie); const end = box(0.15, 0.2, 0.15, hair, 0.06); end.position.set(sx * 0.13, -1.0, 0); br.add(end); }
      else for (const s2 of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.07, 0.14, 4), bow); w_.rotation.z = s2 * Math.PI / 2; w_.position.x = s2 * 0.07; bb.add(w_); }
    }
    const back_ = box(0.9, 0.7, 0.2, hair, 0.08); back_.position.set(0, 0.5, -0.38); headG.add(back_);
  } else {
    for (let i = 0; i < 4; i++) { const bg_ = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? hairHi : hair, 0.04); bg_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); headG.add(bg_); }
    for (const sx of [-1, 1]) { const s_ = box(0.14, 0.95, 0.56, hair, 0.06); s_.position.set(sx * 0.48, 0.38, -0.04); headG.add(s_); side.push(s_); }
    longHair = box(0.94, 1.35, 0.24, hair, 0.08); longHair.position.set(0, 0.22, -0.38); headG.add(longHair);
    const tip = box(0.8, 0.2, 0.22, hairHi, 0.08); tip.position.set(0, -0.48, -0.38); headG.add(tip);
  }
  const bowG = new THREE.Group(); headG.add(bowG);
  if (P.braids) { bowG.position.set(-0.36, 1.02, 0.12); bowG.rotation.z = 0.35; bowG.scale.setScalar(1.25); } else { bowG.position.set(0.3, 0.98, 0.18); bowG.rotation.z = -0.3; }
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.12, 0.22, 4), bow); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.1; bowG.add(w_); }
  bowG.add(box(0.08, 0.08, 0.08, bow, 0.02));
  if (P.flower) {   // 小雏菊发卡代替蝴蝶结
    bowG.clear(); bowG.position.set(0.3, 0.86, 0.42); bowG.rotation.set(0, 0, 0.2); bowG.scale.setScalar(1);
    for (let i = 0; i < 5; i++) { const pg = new THREE.Group(); pg.rotation.z = i * 2 * Math.PI / 5; bowG.add(pg); const pe = box(0.07, 0.12, 0.03, '#ffffff', 0.03); pe.position.y = 0.075; pg.add(pe); }
    const c = box(0.06, 0.06, 0.05, '#f2c14e', 0.02); c.position.z = 0.02; bowG.add(c);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, laugh: false, awk: false, sweat: false };
  const tmp = new THREE.Vector3();
  return {
    root, hands, arms, headG,
    handPos(i) { return hands[i].getWorldPosition(tmp).clone(); },
    // o: wave, reach, shake, leash(手 index), walk, shock, laugh, awk, sweat, headYaw, headPitch, cheer
    update(t, o = {}) {
      root.visible = true;
      const walk = o.walk || 0;
      root.position.y = 0.02 * Math.sin(t * 2.4) + walk * 0.04 * Math.abs(Math.sin(t * 8));
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      legs.forEach((l, i) => { l.rotation.x = walk * 0.45 * Math.sin(t * 8 + i * Math.PI); });
      Object.assign(st, { blink: (t % 2.9) < 0.12 && !o.shock && !o.laugh, shock: !!o.shock, laugh: !!o.laugh, awk: !!o.awk, sweat: !!o.sweat, look: o.look ?? 0.6 * Math.sin(t * 0.7) });
      drawGirlFace(faceTex.userData.g, st, P); faceTex.needsUpdate = true;
      for (const a of arms) a.rotation.set(0, 0, 0);
      arms[0].rotation.z = -0.1 - 0.03 * Math.sin(t * 2.4) - walk * 0.0; arms[1].rotation.z = 0.1 + 0.03 * Math.sin(t * 2.4);
      arms[0].rotation.x = walk * 0.4 * Math.sin(t * 8 + Math.PI); arms[1].rotation.x = walk * 0.4 * Math.sin(t * 8);
      if (o.leash !== undefined) { arms[o.leash].rotation.x = -0.55 + 0.06 * Math.sin(t * 5); arms[o.leash].rotation.z *= 0.5; }
      if (o.wave) arms[0].rotation.set(0, 0, -2.5 + 0.35 * Math.sin(t * 8));
      if (o.reach) arms[1].rotation.set(-0.9, 0, 0.15 + 0.05 * Math.sin(t * 6));
      if (o.shake !== undefined) arms[o.shake].rotation.set(-1.15 + 0.16 * Math.sin(t * 14), 0, 0);
      if (o.cheer) { arms[0].rotation.set(0, 0, -2.6 + 0.3 * Math.sin(t * 9)); arms[1].rotation.set(0, 0, 2.6 - 0.3 * Math.sin(t * 9 + 1)); }
      if (o.cover) { arms[0].rotation.set(-2.3, 0, 0.35); arms[1].rotation.set(-2.3, 0, -0.35); }
      headG.rotation.set(o.headPitch ?? 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt ?? 0) + 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      if (longHair) longHair.rotation.x = 0.04 * Math.sin(t * 1.7);
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
      swing.forEach((b_, i) => { b_.rotation.z = (i ? 1 : -1) * 0.05 + 0.07 * Math.sin(t * 2.2 + i) + walk * 0.12 * Math.sin(t * 8 + i); b_.rotation.x = 0.05 * Math.sin(t * 1.8 + i); });
    },
  };
}
