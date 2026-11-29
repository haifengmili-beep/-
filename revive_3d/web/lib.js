// 共享工具 + 体素风橘猫 + 体素风女生 (按用户给的两张参考图) + 小幽灵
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

// ------------------------------------------------------------------ 橘猫 (按用户给的方块橘猫图: 方耳朵、粉蝴蝶结、白鼻梁 + 白嘴套、黑方眼白高光)
export const CAT = { fur: '#f7993f', dark: '#d97a2b', white: '#fffcef', pink: '#ff8fa3', bow: '#ffa5bd', bowDk: '#f2738f' };
const vb = (w, h, d, c) => box(w, h, d, c, 0.015);   // 硬边方块 (体素风)

function drawCatFace(g, s) {
  const w = 520, h = 460; g.clearRect(0, 0, w, h);
  g.fillStyle = CAT.white; g.fillRect(205, 105, 110, 200);                   // 白鼻梁
  g.fillStyle = '#ffa0b4'; for (const x of [18, 442]) g.fillRect(x, 268, 60, 46);   // 腮红
  for (const [ex, sx] of [[140, -1], [380, 1]]) {
    const ey = 190, lx = s.look * 10, ly = s.lookY * 8;
    g.fillStyle = '#2e2019';
    if (s.eyes === 'happy') {
      g.fillRect(ex - 48, ey + 10, 24, 24); g.fillRect(ex - 24, ey - 14, 24, 24); g.fillRect(ex, ey - 14, 24, 24); g.fillRect(ex + 24, ey + 10, 24, 24);
      continue;
    }
    if (s.eyes === 'dot') { g.fillRect(ex - 22 + lx, ey - 22 + ly, 44, 44); g.fillStyle = '#fff'; g.fillRect(ex - 14 + lx, ey - 14 + ly, 12, 12); continue; }
    const open = s.open;
    if (open < 0.2) { g.fillRect(ex - 50, ey - 6, 100, 14); continue; }
    const half = s.eyes === 'half';
    const top = ey - 62 + (half ? 62 : 0) + (1 - open) * 60, hh = (half ? 62 : 124) * open;
    g.fillRect(ex - 50, top, 100, hh);
    if (half) { g.fillStyle = CAT.dark; g.fillRect(ex - 54, top - 8, 108, 10); continue; }
    if (open > 0.6) {
      g.fillStyle = '#ffffff'; g.fillRect(ex - 36 + lx, top + 14 + ly, 30, 30); g.fillRect(ex + 16 + lx, top + 82 + ly, 14, 14);
      if (s.shine) g.fillRect(ex + 20 + lx, top + 14, 8, 8);
    }
    if (s.cry) {   // 眼泪
      g.fillStyle = 'rgba(110,190,255,0.95)';
      const k = (s.t * 1.6) % 1;
      g.fillRect(ex + sx * 34 - 9, ey + 66 + k * 120, 18, 26); g.fillRect(ex + sx * 34 - 6, ey + 66, 12, 70);
    }
  }
}

export function makeCat() {
  const root = new THREE.Group();
  const fur = std(CAT.fur), white = std(CAT.white), pink = std(CAT.pink), ink = std('#2e2019');
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = vb(0.95, 0.8, 1.35, fur); body.position.set(0, 0.62, -0.5); bodyPivot.add(body);
  const belly = vb(0.6, 0.06, 0.9, white); belly.position.set(0, 0.22, -0.45); bodyPivot.add(belly);
  const legs = [];
  for (const [sx, z, sock] of [[-1, 0.02, false], [1, 0.02, true], [-1, -1.0, false], [1, -1.0, false]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.27, 0.45, z); bodyPivot.add(piv);
    const l = vb(0.3, 0.42, 0.3, fur); l.position.y = -0.21; piv.add(l);
    const p = vb(0.32, 0.12, 0.34, sock ? white : std('#e9e2d6')); p.position.set(0, -0.4, 0.02); piv.add(p);
    legs.push(piv);
  }
  // 尾巴: 一节一节, 白尾尖
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.9, -1.15); bodyPivot.add(tailBase);
  const tailSegs = []; { let p = tailBase;
    for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.y = i ? 0.2 : 0; const m = vb(0.17, 0.24, 0.17, i >= 5 ? white : fur); m.position.y = 0.1; s.add(m); p.add(s); p = s; tailSegs.push(s); } }
  // 项圈 + 铃铛牌
  const collar = vb(0.86, 0.1, 0.5, std('#7a4a2c')); collar.position.set(0, 0.86, 0.12); bodyPivot.add(collar);
  const tag = vb(0.14, 0.14, 0.05, std('#d9a53a', { metalness: 0.4, roughness: 0.4 })); tag.position.set(0, 0.76, 0.39); bodyPivot.add(tag);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.88, 0.12); bodyPivot.add(headPivot);
  const head = vb(1.3, 1.15, 1.0, fur); head.position.set(0, 0.52, 0.1); headPivot.add(head);
  const faceTex = canvasTex(520, 460, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.15), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.52, 0.605); headPivot.add(face);
  const muzzle = vb(0.68, 0.38, 0.16, white); muzzle.position.set(0, 0.22, 0.67); headPivot.add(muzzle);
  const nose = vb(0.22, 0.12, 0.06, ink); nose.position.set(0, 0.33, 0.76); headPivot.add(nose);
  const tongue = vb(0.16, 0.12, 0.06, pink); tongue.position.set(0, 0.01, 0.7); headPivot.add(tongue);
  const mouth = vb(0.2, 0.16, 0.04, std('#7a2a3a')); mouth.position.set(0, 0.12, 0.76); headPivot.add(mouth);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.46, 1.08, 0.12); headPivot.add(ep);
    const e = vb(0.26, 0.34, 0.14, fur); e.position.y = 0.17; ep.add(e);
    const ei = vb(0.13, 0.22, 0.04, pink); ei.position.set(sx * 0.02, 0.15, 0.08); ep.add(ei);
    ears.push(ep);
  }
  const bow = new THREE.Group(); bow.position.set(0, 1.12, 0.35); headPivot.add(bow);
  for (const sx of [-1, 1]) { const b = vb(0.2, 0.14, 0.08, std(CAT.bow)); b.position.x = sx * 0.13; bow.add(b); }
  bow.add(vb(0.08, 0.1, 0.09, std(CAT.bowDk)));

  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 0, cry: false, t: 0 };
  const api = {
    root, bodyPivot, headPivot, ears, legs, faceTex, st, tailBase,
    // o: yaw/pitch/tilt, ears (0..1 飞机耳), eyes normal|dot|half|happy, look, mouth w|o|flat, cry, walk, hop, dropY
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.3) * 0.015;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9), (o.yaw || 0) + 0.12 * Math.sin(t * 1.1), (o.tilt || 0) + 0.08 * Math.sin(t * 1.6));
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1;
        const flick = Math.max(0, Math.sin(t * (i ? 2.1 : 1.7) + i * 2.0)) ** 16, flat = o.ears || 0;
        ep.rotation.set(-0.12 * Math.sin(t * 1.3 + i) - 0.6 * flat - 0.3 * flick, sx * (0.2 * Math.sin(t * 0.9 + i * 1.7) + 0.5 * flick), -sx * (0.05 + 1.1 * flat + 0.2 * flick));
      });
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.55 * Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      tailBase.rotation.set(-0.35 + (o.ears ? 0.3 : 0), 0, 0.15 * Math.sin(t * 1.3));
      tailSegs.forEach((s, j) => { s.rotation.z = (o.ears ? 0.05 : 0.14) * Math.sin(2 * Math.PI * 1.2 * t - j * 0.6); s.rotation.x = j > 3 ? 0.15 : 0; });
      const hop = o.hop || 0;
      bodyPivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + (o.dropY || 0);
      const m = o.mouth ?? 'w';
      tongue.visible = m === 'w'; mouth.visible = m === 'o';
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, shine: (t % 1.8) < 0.9, cry: !!o.cry, t });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 2.7) < 0.12) st.open = Math.abs((t % 2.7) - 0.06) / 0.06;
      drawCatFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return api;
}

// ------------------------------------------------------------------ 主人: 体素风女生 (按用户给的图: 大方头、棕色双马尾、粉色发绳、粉色连衣裙两层裙摆)
function drawGirlFace(g, s) {
  const w = 320, h = 284; g.clearRect(0, 0, w, h);
  if (s.red > 0) { g.fillStyle = `rgba(240,60,70,${0.5 * s.red})`; g.fillRect(6, 60, 308, 220); }
  g.fillStyle = '#f57f9a'; g.fillRect(14, 172, 64, 24); g.fillRect(242, 172, 64, 24);   // 腮红
  const ink = '#2e1a14';
  for (const [ex, sx] of [[90, -1], [230, 1]]) {   // ex = 眼睛中心
    const ey = 128;
    g.fillStyle = ink;
    if (s.ko) { for (let i = -3; i <= 3; i++) { g.fillRect(ex + i * 9 - 5, ey + i * 9 - 5, 11, 11); g.fillRect(ex - i * 9 - 5, ey + i * 9 - 5, 11, 11); } continue; }
    if (s.happy) { for (let i = -3; i <= 3; i++) g.fillRect(ex + i * 10 - 6, ey - 12 + Math.abs(i) * 9, 12, 12); continue; }
    if (s.blink) { g.fillRect(ex - 40, ey + 4, 80, 12); g.fillRect(ex + sx * 36, ey - 4, 12, 10); continue; }
    // 粗睫毛线 (外侧上翘)
    g.fillRect(ex - 44, ey - 46, 88, 13); g.fillRect(sx > 0 ? ex + 36 : ex - 52, ey - 58, 16, 16);
    const k = s.shock ? 0.75 : 1;
    g.fillRect(ex - 36, ey - 34, 72, 74);                                     // 黑眼眶
    g.fillStyle = '#8a4f2e'; g.fillRect(ex - 28, ey + 4, 56 * k + (1 - k) * 28, 30);   // 棕色虹膜
    g.fillStyle = '#ffffff';
    g.fillRect(ex + 2 + s.look * 4, ey - 26, 22, 22);                         // 大高光
    g.fillRect(ex - 26 + s.look * 4, ey + 20, 10, 10);                        // 小高光
  }
  if (s.ko) { g.fillStyle = '#c0405a'; for (let i = 0; i < 5; i++) g.fillRect(132 + i * 12, 206 + (i % 2) * 8, 12, 8); }
  else if (s.shock) { g.fillStyle = '#9a2f48'; g.fillRect(146, 196, 28, 34); }
  else if (s.happy) { g.fillStyle = '#c0405a'; g.fillRect(138, 196, 44, 20); g.fillStyle = '#ff8fa8'; g.fillRect(146, 206, 28, 10); }
  else { g.fillStyle = '#c0405a'; g.fillRect(144, 198, 32, 18); g.fillStyle = '#ff8fa8'; g.fillRect(150, 208, 20, 8); }
}

const PEPPER = std('#e8333f', { roughness: 0.4 });
export function makePerson() {
  const root = new THREE.Group();
  const skin = std('#f9dcc4'), hair = std('#7a4a30'), hairDk = std('#4f2c1d'), rose = std('#d07a92'), white = std('#fffaf2');
  const skirtA = std('#ffb3c8'), skirtB = std('#ff8fb0'), shoe = std('#ff85a6'), sock = std('#ece6e2'), tie = std('#e86a90');
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.15, 0.74, 0); root.add(piv);
    const l = vb(0.2, 0.42, 0.22, skin); l.position.y = -0.24; piv.add(l);
    const so = vb(0.24, 0.14, 0.26, sock); so.position.y = -0.5; piv.add(so);
    const sh = vb(0.26, 0.16, 0.32, shoe); sh.position.set(0, -0.65, 0.03); piv.add(sh);
    legs.push(piv);
  }
  const hem = vb(0.88, 0.06, 0.66, white); hem.position.y = 0.77; root.add(hem);
  const skB = vb(0.84, 0.28, 0.62, skirtB); skB.position.y = 0.94; root.add(skB);
  const skA = vb(0.72, 0.24, 0.54, skirtA); skA.position.y = 1.2; root.add(skA);
  const torso = vb(0.62, 0.42, 0.4, rose); torso.position.y = 1.5; root.add(torso);
  const collar = vb(0.34, 0.07, 0.05, white); collar.position.set(0, 1.68, 0.2); root.add(collar);
  const cbow = new THREE.Group(); cbow.position.set(0, 1.59, 0.21); root.add(cbow);
  for (const sx of [-1, 1]) { const b = vb(0.11, 0.09, 0.04, std('#a83a62')); b.position.x = sx * 0.07; cbow.add(b); }
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.4, 1.66, 0); root.add(piv);
    const sl = vb(0.2, 0.2, 0.24, rose); sl.position.y = -0.06; piv.add(sl);
    const a = vb(0.14, 0.38, 0.16, skin); a.position.y = -0.32; piv.add(a);
    const hnd = vb(0.16, 0.13, 0.18, skin); hnd.position.y = -0.55; piv.add(hnd);
    arms.push(piv);
  }
  const umbrella = new THREE.Group(); arms[1].add(umbrella); let can;
  { const st_ = vb(0.05, 0.75, 0.05, std('#7a5a8a')); st_.position.y = -0.95; umbrella.add(st_);
    can = mesh(new THREE.ConeGeometry(0.85, 0.4, 4, 1), std('#ff8fb8', { side: THREE.DoubleSide, flatShading: true })); can.rotation.set(Math.PI, Math.PI / 4, 0); can.position.y = -1.45; umbrella.add(can);
    const tp = vb(0.08, 0.12, 0.08, '#ffe14a'); tp.position.y = -1.68; umbrella.add(tp); }
  const pepper = new THREE.Group(); pepper.position.set(0, -0.64, 0.1); arms[1].add(pepper);
  { const b = mesh(new THREE.ConeGeometry(0.13, 0.55, 4), PEPPER); b.rotation.x = Math.PI; b.position.y = -0.18; pepper.add(b);
    const s_ = vb(0.1, 0.12, 0.1, '#4fae5a'); s_.position.y = 0.12; pepper.add(s_); }
  { const nk = vb(0.18, 0.1, 0.16, skin); nk.position.y = 1.74; root.add(nk); }
  const headG = new THREE.Group(); headG.position.y = 1.76; root.add(headG);
  const hd = vb(1.1, 0.98, 0.95, skin); hd.position.y = 0.49; headG.add(hd);
  const faceTex = canvasTex(320, 284, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.92), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.45, 0.48); headG.add(face);
  // 头发: 头顶 + 锯齿刘海 + 两侧 + 双马尾 + 后脑
  const cap = vb(1.2, 0.32, 1.04, hair); cap.position.y = 1.0; headG.add(cap);
  const bangs = vb(1.06, 0.1, 0.08, hair); bangs.position.set(0, 0.86, 0.5); headG.add(bangs);
  [[-0.32, 0.2, 0.14], [-0.08, 0.16, 0.1], [0.12, 0.2, 0.16], [0.34, 0.18, 0.12]].forEach(([x, w_, h_]) => { const b = vb(w_, h_, 0.08, hair); b.position.set(x, 0.81 - h_ / 2, 0.5); headG.add(b); });
  const sides = [];
  for (const sx of [-1, 1]) {
    const sd = vb(0.18, 0.86, 0.72, hair); sd.position.set(sx * 0.62, 0.55, -0.04); headG.add(sd);
    const tail = new THREE.Group(); tail.position.set(sx * 0.66, 0.15, 0); headG.add(tail);   // 双马尾 (可晃)
    const t1 = vb(0.26, 0.52, 0.34, hair); t1.position.y = -0.24; tail.add(t1);
    const t2 = vb(0.24, 0.18, 0.3, hairDk); t2.position.y = -0.58; tail.add(t2);
    const tieG = new THREE.Group(); tieG.position.set(sx * 0.32, 0.75, 0.05); headG.add(tieG);   // 粉色发绳
    for (const [x, y, z] of [[0, 0, 0], [0, 0.12, 0], [sx * 0.08, 0.06, 0.06], [0, -0.12, 0], [0, 0.06, -0.08]]) { const c = vb(0.12, 0.12, 0.12, tie); c.position.set(x + sx * 0.36, y, z); tieG.add(c); }
    sides.push(tail);
  }
  const backH = vb(1.12, 1.0, 0.16, hair); backH.position.set(0, 0.5, -0.52); headG.add(backH);
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = vb(0.08, 0.4, 0.08, hair); s_.position.set(-0.3 + i * 0.15, 1.15, -0.2); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, ko: false, happy: false, red: 0 };
  return {
    root, headG, canopy: can,
    // o: wave, reach, hug, armsUp, eat, umbrella, walk, ko, happy, shock, red, blow, headYaw
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.ko = !!o.ko; st.happy = !!o.happy && !o.ko; st.red = o.red || 0;
      st.blink = (t % 2.9) < 0.12 && !o.shock && !o.ko; st.shock = !!o.shock && !o.ko; st.look = 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      let l = [-0.1 - 0.03 * Math.sin(t * 2.4), 0], r = [0.1 + 0.03 * Math.sin(t * 2.4), 0];
      if (o.wave) l = [-2.5 + 0.35 * Math.sin(t * 8), 0];
      if (o.reach) r = [1.25 + 0.1 * Math.sin(t * 6), 0];
      if (o.armsUp) { l = [-2.7 + 0.2 * Math.sin(t * 9), 0]; r = [2.7 - 0.2 * Math.sin(t * 9), 0]; }
      if (o.umbrella) r = [2.9, 0];
      if (o.eat) r = [-0.25, -2.25 + 0.12 * Math.sin(t * 14)];
      if (o.hug) { l = [0.4, -1.2]; r = [-0.4, -1.2]; }
      if (o.ko) { l = [-1.3, 0]; r = [1.3, 0]; }
      arms[0].rotation.set(l[1], 0, l[0]); arms[1].rotation.set(r[1], 0, r[0]);
      umbrella.visible = !!o.umbrella; pepper.visible = !!o.eat;
      const wk = o.walk || 0;
      legs.forEach((lg, i) => { lg.rotation.x = wk * 0.55 * Math.sin(t * 10 + i * Math.PI) + (o.ko ? (i ? 0.2 : -0.2) : 0); });
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1) + (o.ko ? 0.3 : 0));
      sides.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.5 : 0.06) * Math.sin(t * (o.blow ? 13 : 2.2) + i * 1.3) + (i ? -1 : 1) * (o.blow ? 0.6 : 0); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// ------------------------------------------------------------------ 小幽灵 (主人的灵魂: 白色半透明方块 + 刘海 + 光环 + 小翅膀)
const ghostFace = canvasTex(256, 220, (g) => {
  g.fillStyle = 'rgba(246,128,150,0.6)';
  for (const x of [52, 204]) { g.beginPath(); g.ellipse(x, 140, 24, 12, 0, 0, 7); g.fill(); }
  g.fillStyle = '#3a2230';
  for (const x of [82, 174]) { g.beginPath(); g.ellipse(x, 100, 16, 22, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const x of [76, 168]) { g.beginPath(); g.arc(x, 92, 6, 0, 7); g.fill(); }
  g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(128, 160, 12, 14, 0, 0, 7); g.fill();
});
export function makeGhost() {
  const root = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e8f0ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.5 });
  const b = mesh(rbox(0.9, 0.95, 0.8, 0.22), body, false, false); b.position.y = 0.55; root.add(b);
  const frills = [];
  for (let i = 0; i < 3; i++) { const f = mesh(rbox(0.26, 0.3, 0.7, 0.1), body, false, false); f.position.set(-0.3 + i * 0.3, 0.06, 0); root.add(f); frills.push(f); }
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.62), new THREE.MeshBasicMaterial({ map: ghostFace, transparent: true }));
  fm.position.set(0, 0.55, 0.405); root.add(fm);
  const hair = new THREE.MeshStandardMaterial({ color: '#6b4134', transparent: true, opacity: 0.9 });
  const bang = mesh(rbox(0.86, 0.2, 0.76, 0.08), hair, false, false); bang.position.y = 1.0; root.add(bang);
  const bowM = new THREE.MeshStandardMaterial({ color: '#ff7aa6', transparent: true, opacity: 0.95 });
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.1, 0.18, 4), bowM, false, false); w_.rotation.z = sx * Math.PI / 2; w_.position.set(0.28 + sx * 0.08, 1.12, 0.2); root.add(w_); }
  const halo = mesh(new THREE.TorusGeometry(0.32, 0.06, 10, 32), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffc93a', emissiveIntensity: 1.2, transparent: true }), false, false);
  halo.rotation.x = Math.PI / 2; halo.position.y = 1.38; root.add(halo);
  const wings = [];
  for (const sx of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(sx * 0.45, 0.65, -0.2); root.add(piv);
    const w_ = mesh(rbox(0.5, 0.36, 0.08, 0.1), body, false, false); w_.position.x = sx * 0.25; piv.add(w_); wings.push(piv); }
  const mats = [body, hair, bowM, halo.material, fm.material];
  return {
    root,
    update(t, alpha = 1, seed = 0) {
      root.visible = alpha > 0.01;
      mats.forEach(m => { m.opacity = alpha * (m === body ? 0.85 : 0.95); });
      frills.forEach((f, i) => { f.position.y = 0.06 + 0.05 * Math.sin(t * 8 + i * 1.6 + seed); });
      wings.forEach((w_, i) => { w_.rotation.y = (i ? -1 : 1) * (0.3 + 0.5 * Math.sin(t * 14 + seed)); });
      halo.position.y = 1.38 + 0.05 * Math.sin(t * 4 + seed); halo.rotation.z = t;
      root.rotation.z = 0.12 * Math.sin(t * 3 + seed);
    },
  };
}
