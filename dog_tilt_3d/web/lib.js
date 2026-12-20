// 共享工具 + 3D 奶油色方块狗 + 主人女生 (从 catvision_3d/web/lib.js 复制并扩展)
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
  t.anisotropy = 16; t.userData = { canvas: c, g };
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


// ------------------------------------------------------------------ 浅棕方块狗 (造型 E2: 大方头 + 方眼白高光 + 垂耳 + 白嘴套; 身上是白/天蓝/粉色小骨头)
export const DOG = { head: '#f6d3a4', body: '#f6d3a4', ear: '#e6b57e', earIn: '#f7b0a0', muzzle: '#fff6ea', tail: '#f6d3a4', tip: '#e6b57e', paw: '#fff6ea', nose: '#4a2c2c' };

function drawDogFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,120,140,0.7)';                    // 腮红
  for (const x of [40, 408]) { g.beginPath(); g.roundRect(x, 250, 72, 30, 8); g.fill(); }
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 150, lx = s.look * 14, ly = s.lookY * 10;
    // 眉毛: 担心时内侧上挑
    g.fillStyle = '#c98a62';
    g.save(); g.translate(ex, ey - 98); g.rotate(s.brow === 'worry' ? sx * 0.35 : s.brow === 'angry' ? -sx * 0.3 : 0);
    g.fillRect(-40, -9, 80, 18); g.restore();
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 22; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 50, ey + 28); g.lineTo(ex, ey - 20); g.lineTo(ex + 50, ey + 28); g.stroke();
      continue;
    }
    if (s.eyes === 'x') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'square';
      g.beginPath(); g.moveTo(ex - 40, ey - 40); g.lineTo(ex + 40, ey + 40); g.moveTo(ex + 40, ey - 40); g.lineTo(ex - 40, ey + 40); g.stroke();
      continue;
    }
    const big = s.eyes === 'scared' ? 1.08 : 1;
    const open = s.open, eh = 140 * open * big, top = ey - 70 * big + (1 - open) * 66;
    if (eh < 12) { g.fillStyle = '#1b1218'; g.fillRect(ex - 58, ey - 6, 116, 14); continue; }
    g.fillStyle = '#1b1218'; g.fillRect(ex - 58 * big, top, 116 * big, eh);
    if (open > 0.6) {
      if (s.eyes === 'scared') {   // 害怕: 高光变小、抖
        g.fillStyle = '#ffffff'; g.fillRect(ex - 14 + lx, top + 40 + ly, 26, 26); g.fillRect(ex + 16 + lx, top + 82 + ly, 12, 12);
      } else {
        g.fillStyle = '#d9d9de'; g.fillRect(ex - 42 + lx, top + 16 + ly, 44, 44);
        g.fillStyle = '#ffffff'; g.fillRect(ex - 42 + lx, top + 16 + ly, 38, 38);
        g.fillRect(ex + 14 + lx, top + 80 + ly, 22, 22); g.fillRect(ex - 16 + lx, top + 90 + ly, 13, 13);
        if (s.shine > 0) g.fillRect(ex + 28 + lx, top + 12, 10, 10);
      }
    }
    if (s.tear) { g.fillStyle = '#8fd0ff'; g.beginPath(); g.roundRect(ex + sx * 50 - 10, ey + 70 + s.tear * 60, 20, 30, 10); g.fill(); }
  }
}
function drawMouth(g, s) {   // 嘴套正面: 嘴 + 舌头
  const w = 256, h = 128; g.clearRect(0, 0, w, h);
  g.strokeStyle = '#7a4a3a'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(128, 6); g.lineTo(128, 40); g.stroke();
  if (s.mouth === 'pant' || s.mouth === 'smile') {
    g.fillStyle = '#a8455f'; g.beginPath(); g.roundRect(78, 40, 100, s.mouth === 'pant' ? 52 : 30, 14); g.fill();
    g.fillStyle = '#ff7f9a'; g.beginPath(); g.roundRect(100, 58, 56, s.mouth === 'pant' ? 66 + 6 * Math.sin(s.t * 14) : 44, 22); g.fill();
    g.strokeStyle = '#e0607e'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 66); g.lineTo(128, 100); g.stroke();
  } else if (s.mouth === 'flat') {
    g.beginPath(); g.moveTo(80, 52); g.lineTo(176, 52); g.stroke();
  } else if (s.mouth === 'wobble') {          // 害怕: 波浪嘴
    g.beginPath(); g.moveTo(70, 50); for (let i = 0; i <= 6; i++) g.lineTo(70 + i * 19, 50 + (i % 2 ? -10 : 10)); g.stroke();
  } else if (s.mouth === 'o') {
    g.fillStyle = '#a8455f'; g.beginPath(); g.roundRect(104, 38, 48, 50, 16); g.fill();
  } else {                                     // 'w'
    g.beginPath(); g.moveTo(84, 40); g.quadraticCurveTo(106, 70, 128, 40); g.quadraticCurveTo(150, 70, 172, 40); g.stroke();
  }
}
// 身体花纹: 小骨头 + 小爪印
const dogTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.body; g.fillRect(0, 0, w, h);
  const r = rng(12), cols = ['#ffffff', '#86bdf0', '#ff8fab', '#ffffff'];
  const bone = (x, y, a, c) => {   // 带深色描边的小骨头
    g.save(); g.translate(x, y); g.rotate(a);
    const shape = () => { g.beginPath(); g.rect(-15, -4.5, 30, 9); for (const bx of [-15, 15]) for (const by of [-5.5, 5.5]) { g.moveTo(bx + 6.5, by); g.arc(bx, by, 6.5, 0, 7); } };
    g.fillStyle = '#b98a68'; g.save(); g.scale(1.14, 1.3); shape(); g.fill(); g.restore();
    g.fillStyle = c; shape(); g.fill();
    g.restore();
  };
  const paw = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.beginPath(); g.ellipse(0, 4, 10, 8, 0, 0, 7); g.fill();
    for (const [px, py] of [[-11, -8], [-4, -14], [4, -14], [11, -8]]) { g.beginPath(); g.arc(px, py, 4.2, 0, 7); g.fill(); }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 40 + (gy % 2) * 46 + r() * 20, y = gy * 128 + 44 + r() * 36, a = (r() - 0.5) * 1.8;
    const c = cols[(gx + gy * 2) % cols.length], fn = bone;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) fn(x + dx, y + dy, a, c);
  }
});
dogTex.wrapS = dogTex.wrapT = THREE.RepeatWrapping;

export function makeDog(c = {}) {
  const C = { ...DOG, ...c };
  const root = new THREE.Group();
  const bodyMat = c.body ? std(C.body) : std('#ffffff', { map: dogTex });
  const headMat = std(C.head, { emissive: new THREE.Color(C.head), emissiveIntensity: 0.12 });
  const earMat = std(C.ear), muzMat = std(C.muzzle), pawMat = std(C.paw), tailMat = std(C.tail), tipMat = std(C.tip);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.9, 0.72, 1.45, 0.1), bodyMat); body.position.set(0, 0.86, -0.45); bodyPivot.add(body);
  const chest = mesh(rbox(0.7, 0.5, 0.2, 0.08), muzMat); chest.position.set(0, 0.86, 0.29); bodyPivot.add(chest);
  // 四条腿: 肩/胯处可转
  const legs = [];
  for (const [sx, z] of [[-1, 0.08], [1, 0.08], [-1, -0.98], [1, -0.98]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.27, 0.62, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.24, 0.5, 0.26, 0.06), bodyMat); l.position.y = -0.25; piv.add(l);
    const p = mesh(rbox(0.28, 0.14, 0.32, 0.05), pawMat); p.position.set(0, -0.55, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节
  const tail = new THREE.Group(); tail.position.set(0, 1.12, -1.15); bodyPivot.add(tail);
  const tsegs = []; { let p = tail;
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.y = i ? 0.16 : 0; const m = mesh(rbox(0.15 - i * 0.012, 0.2, 0.15 - i * 0.012, 0.05), i >= 3 ? tipMat : tailMat); m.position.y = 0.08; s.add(m); p.add(s); p = s; tsegs.push(s); } }
  // 项圈 / 胸背带
  const collar = new THREE.Group(); bodyPivot.add(collar);
  const col = mesh(rbox(0.82, 0.14, 0.72, 0.06), std(c.collar || '#7aa9d8')); col.position.set(0, 1.18, 0.08); collar.add(col);
  const tag = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), std('#ffd24a', { metalness: 0.4, roughness: 0.3 })); tag.rotation.x = Math.PI / 2; tag.position.set(0, 1.06, 0.45); collar.add(tag);
  const anchor = new THREE.Object3D(); anchor.position.set(0, 1.22, 0.1); bodyPivot.add(anchor);
  const harness = new THREE.Group(); bodyPivot.add(harness);
  for (const z of [-0.05, -0.55]) { const b = mesh(rbox(0.96, 0.78, 0.14, 0.08), std('#ff8fab')); b.position.set(0, 0.86, z); harness.add(b); }
  const hb = mesh(rbox(0.3, 0.06, 0.64, 0.03), std('#ff8fab')); hb.position.set(0, 1.24, -0.3); harness.add(hb);
  const ring = mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), std('#ffd24a', { metalness: 0.4 })); ring.position.set(0, 1.3, -0.3); harness.add(ring);
  harness.visible = false;
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.15, 0.22); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.1, 0.95, 0.9, 0.1), headMat); head.position.set(0, 0.42, 0.05); headPivot.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.88), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.502); headPivot.add(face);
  const muz = mesh(rbox(0.56, 0.36, 0.34, 0.08), muzMat); muz.position.set(0, 0.16, 0.62); headPivot.add(muz);
  const nose = mesh(rbox(0.24, 0.14, 0.1, 0.04), std(C.nose, { roughness: 0.3 })); nose.position.set(0, 0.29, 0.79); headPivot.add(nose);
  const mouthTex = canvasTex(256, 128, () => {});
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: mouthTex, transparent: true, roughness: 0.6 }));
  mouth.position.set(0, 0.1, 0.792); headPivot.add(mouth);
  const ears = [];
  for (const sx of [-1, 1]) {   // 垂耳 (顶端可转)
    const ep = new THREE.Group(); ep.position.set(sx * 0.55, 0.8, 0.05); headPivot.add(ep);
    const e = mesh(rbox(0.14, 0.66, 0.44, 0.06), earMat); e.position.set(sx * 0.05, -0.28, 0); ep.add(e);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, brow: '', mouth: 'smile', tear: 0, t: 0 };
  return {
    root, bodyPivot, headPivot, legs, ears, collar, tag, harness, anchor, st, muz, nose, mouth,
    // o: yaw/pitch/tilt, eyes, brow, mouth, look, ears(0..1 后压), wag(0..1), tuck(0..1 夹尾巴), walk, hop, dropY,
    //    crouch(0..1 趴下), shake(发抖), pawLift(热地面抬脚), limp(瘸), harness(true=胸背带), tug(被拽 0..1)
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * (o.mouth === 'pant' ? 7 : 2.3)) * (o.mouth === 'pant' ? 0.02 : 0.014);
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const cr = o.crouch || 0, sh = o.shake || 0, tug = o.tug || 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) - 0.25 * tug, (o.yaw || 0) + 0.1 * Math.sin(t * 1.1), (o.tilt || 0) + 0.07 * Math.sin(t * 1.6));
      headPivot.position.z = 0.22 + 0.12 * tug;
      // 垂耳: 一直轻轻晃, 时不时甩一下; 害怕时贴到脑后
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16, flat = o.ears || 0;
        ep.rotation.set(0.1 * Math.sin(t * 1.3 + i) + 0.9 * flat, 0, sx * (0.18 + 0.08 * Math.sin(t * 2 + i) + 0.5 * flick - 0.15 * flat + (o.hop ? 0.3 * Math.abs(Math.sin(t * 5)) : 0)));
      });
      // 腿
      const wk = o.walk || 0;
      legs.forEach((l, i) => {
        const front = i < 2;
        let rx = wk * 0.55 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI));
        if (cr) rx = lerp(rx, front ? -1.45 : 1.45, cr);                       // 趴下: 前腿往前伸, 后腿往后
        if (o.pawLift && front) rx += -0.9 * Math.max(0, Math.sin(t * 9 + i * Math.PI));
        if (o.pawLift && !front) rx += 0.6 * Math.max(0, Math.sin(t * 9 + i * Math.PI + 1.5));
        if (o.limp && i === 2) rx = 0.9;                                          // 左后腿疼, 提起来
        if (tug && front) rx += -0.45 * tug;                                      // 被拽: 前腿撑住
        l.rotation.x = rx;
      });
      // 尾巴: 开心猛摇, 害怕夹起来
      const wag = o.wag ?? 0.5, tuck = o.tuck || 0;
      tail.rotation.set(lerp(-0.55, 2.5, tuck), 0, 0);
      tsegs.forEach((s, j) => { s.rotation.z = (0.08 + 0.42 * wag) * (1 - 0.7 * tuck) * Math.sin(2 * Math.PI * (1 + 3.5 * wag) * t - j * 0.5); s.rotation.x = j > 1 ? 0.12 : 0; });
      collar.visible = !o.harness; harness.visible = !!o.harness;
      collar.scale.set(1 - 0.12 * tug, 1, 1 - 0.12 * tug);
      const hop = o.hop || 0;
      bodyPivot.position.set(sh * 0.025 * Math.sin(t * 70), hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + (o.dropY || 0) - 0.5 * cr
        + (o.limp ? 0.05 * Math.abs(Math.sin(t * 4.5)) : 0) + (o.pawLift ? 0.08 * Math.abs(Math.sin(t * 9)) : 0) + wk * 0.04 * Math.abs(Math.sin(t * 9)), 0);
      bodyPivot.rotation.set(0.08 * tug + (o.limp ? 0.06 * Math.sin(t * 4.5) : 0), 0, o.limp ? 0.05 * Math.sin(t * 4.5) : 0);
      Object.assign(st, { eyes: o.eyes || 'normal', look: (o.look || 0) + (o.eyes === 'scared' ? 0.15 * Math.sin(t * 40) : 0), lookY: o.lookY || 0,
                          brow: o.brow || '', mouth: o.mouth ?? 'smile', tear: o.tear ? (t * 0.8) % 1 : 0, shine: (t % 1.8) < 0.9 ? 1 : 0, t });
      st.open = 1;
      if ((st.eyes === 'normal' || st.eyes === 'scared') && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      drawMouth(mouthTex.userData.g, st); mouthTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 主人: 方块风女生 (长发 + 发卡 + 连衣裙, 大眼睛)
export function drawGirlFace(g, s) {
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

export function makePerson(c = {}) {
  const root = new THREE.Group();
  const dress = std(c.dress || '#3fb0a0'), dressDk = std(c.dressDk || '#2f9384'), skin = std(c.skin || '#f7d3bd'), hair = std(c.hair || '#6b4134'), hairHi = std(c.hairHi || '#85533f');
  const white = std('#ffffff'), shoe = std(c.shoe || '#f27aa0'), bow = std(c.bow || '#ff7aa6');
  // 腿 + 鞋
  const legs = [];
  for (const sx of [-1, 1]) {   // 腿 (胯部可转, 走路)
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
    const anchor = new THREE.Object3D(); anchor.position.y = -0.9; piv.add(anchor); piv.userData.hand = anchor;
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
    root, hand: arms[1].userData.hand,
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.z = o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4);
      arms[1].rotation.z = o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4);
      arms[0].rotation.x = 0; arms[1].rotation.x = 0;
      if (o.hold) { arms[1].rotation.z = 0.2; arms[1].rotation.x = -0.75 + (o.pull || 0) * 0.5 + 0.05 * Math.sin(t * 3); }
      if (o.worry) { arms[0].rotation.z = -0.5; arms[0].rotation.x = -1.1 + 0.08 * Math.sin(t * 4); }
      const wk = o.walk || 0;
      legs.forEach((l, i) => { l.rotation.x = wk * 0.45 * Math.sin(t * 8 + i * Math.PI); });
      if (wk) { root.position.y += wk * 0.04 * Math.abs(Math.sin(t * 8)); if (!o.hold) arms[1].rotation.x = -wk * 0.35 * Math.sin(t * 8); if (!o.wave && !o.worry) arms[0].rotation.x = wk * 0.35 * Math.sin(t * 8); }
      root.rotation.x = -(o.pull || 0) * 0.12;
      headG.rotation.set(0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      bowG.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + (o.blow ? 0.35 + 0.1 * Math.sin(t * 12) : 0);
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.4 : 0.03) * Math.sin(t * (o.blow ? 13 : 1.5) + i); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

