// 共享工具 + 3D 方块狗狗 + 双马尾女生 (造型参考用户截图: 星星卫衣 + 短裤, 骨头花纹狗狗 + 紫色三角巾)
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

// ------------------------------------------------------------------ 方块狗狗 (焦糖色 + 骨头花纹 + 紫色三角巾)
export const DOG = { fur: '#eebd8a', dark: '#d08a52', cream: '#fff1df', nose: '#3a2228', tongue: '#ee6f86', scarf: '#9a78d0' };

function drawDogFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  // 额头小雀斑
  g.fillStyle = 'rgba(190,120,70,0.75)';
  for (const [x, y, r] of [[96, 56, 13], [138, 34, 10], [148, 78, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // 腮红
  g.fillStyle = 'rgba(240,110,130,0.6)';
  for (const x of [70, 450]) { g.beginPath(); g.ellipse(x, 268, 40, 20, 0, 0, 7); g.fill(); }
  const ink = '#2a1820';
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 168, lx = s.look * 16, ly = s.lookY * 12;
    // 眉毛: brow=1 时内侧抬高 (狗狗眼)
    const bi = 32 * s.brow, bo = -6 * s.brow;
    g.strokeStyle = '#9c5a32'; g.lineWidth = 16; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ex - sx * 52, ey - 92 - bo + (s.eyes === 'intense' ? 14 : 0)); g.lineTo(ex + sx * -10 + sx * 0, ey - 92 - bi - (s.eyes === 'intense' ? -18 : 0)); g.stroke();
    if (s.eyes === 'happy') {
      g.strokeStyle = ink; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - 46, ey + 22); g.lineTo(ex, ey - 24); g.lineTo(ex + 46, ey + 22); g.stroke();
      continue;
    }
    let eh = 120, ew = 104;
    if (s.eyes === 'puppy') { eh = 150; ew = 132; }
    if (s.eyes === 'intense') { eh = 160; ew = 140; }
    if (s.eyes === 'shock') { eh = 96; ew = 96; }
    const hh = eh * s.open;
    if (hh < 14) { g.fillStyle = ink; g.fillRect(ex - ew / 2, ey - 6, ew, 12); continue; }
    g.fillStyle = ink; g.beginPath(); g.roundRect(ex - ew / 2, ey - hh / 2, ew, hh, 26); g.fill();
    if (s.open > 0.6) {
      g.fillStyle = '#ffffff';
      if (s.eyes === 'intense') {   // 星星高光
        const star = (cx, cy, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); };
        star(ex - 16 + lx, ey - 20 + ly, 34 + 4 * s.pulse); star(ex + 28 + lx, ey + 38 + ly, 14);
      } else {
        const big = s.eyes === 'puppy' ? 52 : 38;
        g.beginPath(); g.roundRect(ex - ew / 2 + 14 + lx, ey - hh / 2 + 14 + ly, big, big, 12); g.fill();
        g.beginPath(); g.roundRect(ex + ew / 2 - 38 + lx, ey + hh / 2 - 44 + ly, 22, 22, 6); g.fill();
        if (s.eyes === 'puppy') {   // 水汪汪: 下眼眶一排亮点 + 一滴泪光
          g.globalAlpha = 0.85;
          g.beginPath(); g.roundRect(ex - ew / 2 + 12, ey + hh / 2 - 22, ew - 24, 10, 5); g.fill();
          g.globalAlpha = 1;
          g.fillStyle = '#9fd6ff'; g.beginPath(); g.ellipse(ex + sx * (ew / 2 - 4), ey + hh / 2 + 8 + 10 * s.tear, 10, 15, 0, 0, 7); g.fill();
        }
      }
    }
  }
}

const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
  const r = rng(12), cols = ['#ffffff', '#f6c64a', '#a98ae0', '#ffffff'];
  const bone = (x, y, s, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.fillStyle = c; g.strokeStyle = 'rgba(120,80,60,0.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(-16, -4.5, 32, 9, 4); g.fill();
    for (const [bx, by] of [[-17, -5], [-17, 5], [17, -5], [17, 5]]) { g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 50 + (gy % 2) * 30 + r() * 20, y = gy * 128 + 48 + r() * 30, a = (r() - 0.5) * 2.4;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, 1.5, a, cols[(gx + gy * 2) % 4]);
  }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;

const scarfTex = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = DOG.scarf; g.beginPath(); g.moveTo(8, 8); g.lineTo(248, 8); g.lineTo(128, 250); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (const [x, y] of [[60, 40], [180, 46], [128, 150]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 5 : 12; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
  g.fillStyle = '#6f4fa8'; g.beginPath(); g.moveTo(128, 112); g.bezierCurveTo(96, 86, 104, 56, 128, 72); g.bezierCurveTo(152, 56, 160, 86, 128, 112); g.fill();
});

export function makeDog() {
  const root = new THREE.Group();
  const furM = std('#ffffff', { map: boneTex }), headM = std(DOG.fur, { emissive: new THREE.Color(DOG.fur), emissiveIntensity: 0.1 });
  const darkM = std(DOG.dark), creamM = std(DOG.cream), noseM = std(DOG.nose, { roughness: 0.35 }), tongueM = std(DOG.tongue, { roughness: 0.5 });
  const pawM = std(DOG.cream), legM = std(DOG.fur);
  const pivot = new THREE.Group(); root.add(pivot);                    // 整体 (蹦跳/呼吸)
  const hip = new THREE.Group(); hip.position.set(0, 0.42, -0.95); pivot.add(hip);   // 坐下时绕屁股转
  const body = mesh(rbox(1.0, 0.78, 1.4, 0.1), furM); body.position.set(0, 0.33, 0.5); hip.add(body);
  const belly = mesh(rbox(0.7, 0.1, 1.1, 0.04), creamM); belly.position.set(0, -0.07, 0.5); hip.add(belly);
  // 前腿: 坐着时变长、保持竖直
  const fronts = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.28, 0.02, 0.98); hip.add(lp);
    const leg = mesh(rbox(0.26, 1, 0.28, 0.06), legM); lp.add(leg);
    const paw = mesh(rbox(0.32, 0.16, 0.38, 0.06), pawM); lp.add(paw);
    fronts.push({ lp, leg, paw });
  }
  // 后腿: 坐着时折成大腿块
  const backs = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.36, 0.1, 0.12); hip.add(lp);
    const leg = mesh(rbox(0.3, 0.5, 0.42, 0.08), legM); leg.position.y = -0.2; lp.add(leg);
    const paw = mesh(rbox(0.32, 0.14, 0.38, 0.06), pawM); paw.position.set(0, -0.42, 0.06); lp.add(paw);
    backs.push(lp);
  }
  // 尾巴: 方块链
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.6, -0.18); hip.add(tailBase);
  const tail = []; { let p = tailBase; for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.y = i ? 0.17 : 0; const m = mesh(rbox(0.17 - i * 0.01, 0.21, 0.17 - i * 0.01, 0.05), i === 5 ? creamM : legM); m.position.y = 0.09; s.add(m); p.add(s); p = s; tail.push(s); } }
  // 项圈 + 三角巾
  const collar = new THREE.Group(); collar.position.set(0, 0.62, 1.12); hip.add(collar);
  const band = mesh(rbox(0.86, 0.12, 0.3, 0.05), std('#f6c64a')); collar.add(band);
  const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: scarfTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  scarf.position.set(0, -0.4, 0.17); collar.add(scarf); scarf.castShadow = true;
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.64, 1.02); hip.add(headPivot);
  const headG = new THREE.Group(); headPivot.add(headG);
  const head = mesh(rbox(1.22, 1.0, 1.0, 0.12), headM); head.position.set(0, 0.42, 0.26); headG.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.92), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7 }));
  face.position.set(0, 0.42, 0.762); headG.add(face);
  const muzzle = mesh(rbox(0.56, 0.34, 0.34, 0.1), creamM); muzzle.position.set(0, 0.17, 0.86); headG.add(muzzle);
  const nose = mesh(rbox(0.24, 0.15, 0.12, 0.05), noseM); nose.position.set(0, 0.3, 1.04); headG.add(nose);
  const noseHi = mesh(rbox(0.07, 0.04, 0.02, 0.01), std('#ffffff')); noseHi.position.set(-0.05, 0.34, 1.1); headG.add(noseHi);
  const tongueP = new THREE.Group(); tongueP.position.set(0.06, 0.04, 0.98); headG.add(tongueP);
  const tongue = mesh(rbox(0.15, 0.24, 0.05, 0.03), tongueM); tongue.position.y = -0.1; tongueP.add(tongue);
  const drool = mesh(new THREE.SphereGeometry(0.06, 16, 12), std('#bfe6ff', { roughness: 0.1, transparent: true, opacity: 0.85 })); headG.add(drool);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.82, 0.24); headG.add(ep);
    const e = mesh(rbox(0.14, 0.62, 0.46, 0.06), darkM); e.position.set(sx * 0.05, -0.28, 0); ep.add(e);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', open: 1, look: 0, lookY: 0, brow: 0, tear: 0, pulse: 0 };
  return {
    root, headPivot, headG, fronts, nose, drool, faceTex, tongueP,
    // o: sit(0..1), yaw/pitch/tilt, eyes, look, lookY, brow, wag(Hz), earUp, paw(0..1 抬右前爪), drool(0..1), hop, dropY, walk, lean
    update(t, o = {}) {
      root.visible = true;
      const sit = o.sit ?? 1, br = Math.sin(t * 2.6) * 0.018;
      pivot.scale.set(1 + br, 1 - br, 1 + br);
      hip.rotation.x = -0.55 * sit + (o.lean || 0);
      const comp = 0.55 * sit - (o.lean || 0);
      const legLen = lerp(0.42, 0.94, sit) - (o.lean || 0) * 0.9;
      fronts.forEach((f, i) => {
        f.lp.rotation.x = comp + (o.walk || 0) * 0.5 * Math.sin(t * 10 + i * Math.PI);
        let L = legLen;
        if (i === 1 && o.paw) { f.lp.rotation.x -= 1.6 * o.paw; L = lerp(legLen, 0.5, o.paw); }
        f.leg.scale.y = L; f.leg.position.y = -L / 2; f.paw.position.set(0, -L + 0.06, 0.05);
      });
      backs.forEach((b, i) => { b.rotation.x = lerp((o.walk || 0) * 0.5 * Math.sin(t * 10 + i * Math.PI + 1.5), o.backRot ?? -0.95, sit); });
      // 头
      headPivot.rotation.set(comp + (o.pitch || 0) + 0.03 * Math.sin(t * 2.1), (o.yaw || 0) + 0.06 * Math.sin(t * 1.2), (o.tilt || 0) + 0.04 * Math.sin(t * 1.7));
      // 耳朵: 一直轻轻甩, 时不时抖; earUp 时向外翘
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2)) ** 14;
        ep.rotation.set(0.08 * Math.sin(t * 1.4 + i), 0, sx * (0.06 + 0.06 * Math.sin(t * 2 + i) + 0.35 * flick + 0.9 * (o.earUp || 0)));
      });
      // 尾巴
      const hz = o.wag ?? 1.5, amp = o.wagAmp ?? 0.35;
      tailBase.rotation.set(-0.9 - 0.3 * sit, 0, 0);
      tail.forEach((s, j) => { s.rotation.z = amp * Math.sin(2 * Math.PI * hz * t - j * 0.5); s.rotation.x = j > 1 ? 0.12 : 0; });
      // 舌头 / 口水
      tongueP.rotation.x = 0.15 * Math.sin(t * 6); tongueP.visible = o.tongue ?? true;
      const dr = o.drool || 0; drool.visible = dr > 0.02;
      drool.scale.set(0.8 + 0.4 * dr, 0.6 + 2.2 * dr, 0.8 + 0.4 * dr); drool.position.set(0.12, -0.1 - 0.12 * dr, 0.98);
      const hop = o.hop || 0;
      pivot.position.y = hop * Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.3 + (o.dropY || 0);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, brow: o.brow || 0, tear: (t * 0.8) % 1, pulse: Math.sin(t * 12) });
      st.open = 1;
      if ((st.eyes === 'normal' || st.eyes === 'puppy') && !o.noBlink && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 双马尾女生: 星星卫衣 + 短裤 + 白袜, 黑棕发 + 小雏菊发卡
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 192, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[96, -1], [204, 1]]) {
    const ey = 138;
    if (s.eyes === 'blink' || s.eyes === 'happy') {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath();
      if (s.eyes === 'happy') g.arc(ex, ey + 10, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    const k = s.eyes === 'shock' ? 1.15 : 1, half = s.eyes === 'side' ? 0.55 : 1;
    const lx = s.look * 9;
    g.save(); g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.clip();
    g.fillStyle = '#ffffff'; g.fillRect(ex - 40, ey - 50, 80, 100);
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + lx, ey + 4, 22 * k, 30 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6, s.eyes === 'shock' ? 8 : 13, s.eyes === 'shock' ? 11 : 18, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 8 + lx, ey - 10, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 16, 4, 0, 7); g.fill();
    if (half < 1) { g.fillStyle = '#f2c9b0'; g.fillRect(ex - 40, ey - 50, 80, 50 + (1 - half) * 50 - 24); }   // 半眯 (斜眼)
    g.restore();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    const top = half < 1 ? ey - 8 : ey - 39 * k;
    if (half < 1) { g.beginPath(); g.moveTo(ex - 30, top); g.lineTo(ex + 30, top); g.stroke(); }
    else { g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, top + 10); g.lineTo(ex + sx * 40, top - 2); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, top + 20); g.lineTo(ex + sx * 44, top + 14); g.stroke();
  }
  // 眉毛
  g.strokeStyle = '#4a2a26'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [ex, sx] of [[96, -1], [204, 1]]) {
    const up = s.eyes === 'shock' ? -12 : 0, worry = s.brow || 0;
    g.beginPath(); g.moveTo(ex - 22, 80 + up + (sx < 0 ? 0 : -8 * worry)); g.quadraticCurveTo(ex, 72 + up, ex + 22, 80 + up + (sx < 0 ? -8 * worry : 0)); g.stroke();
  }
  // 嘴
  if (s.mouth === 'o') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'chew') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 214, 16, 4 + 9 * s.chew, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'flat') { g.strokeStyle = '#c8506a'; g.lineWidth = 6; g.beginPath(); g.moveTo(134, 214); g.lineTo(166, 212); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 6; g.beginPath(); g.arc(150, 200, 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  if (s.sweat) { g.fillStyle = '#8fd0ff'; g.beginPath(); g.moveTo(268, 60); g.quadraticCurveTo(284, 92, 268, 98); g.quadraticCurveTo(252, 92, 268, 60); g.fill(); }
}

const starShirtTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c2a4ec'; g.fillRect(0, 0, w, h);
  const r = rng(21);
  const star = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    const x = gx * 85 + 30 + (gy % 2) * 40 + r() * 10, y = gy * 85 + 32 + r() * 12;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) star(x + dx, y + dy, 13, (gx + gy) % 2 ? '#ffffff' : '#f6c64a');
  }
});
starShirtTex.wrapS = starShirtTex.wrapT = THREE.RepeatWrapping;

export function makeGirl() {
  const root = new THREE.Group();
  const shirt = std('#ffffff', { map: starShirtTex }), cream = std('#f4e4d8'), skin = std('#f6d2bb'), hair = std('#3e2026'), hairHi = std('#58303a');
  const white = std('#ffffff'), yellow = std('#f6c64a'), sole = std('#8cc3ee'), lav = std('#c2a4ec');
  const pivot = new THREE.Group(); root.add(pivot);
  // 腿 (髋 + 膝)
  const legs = [];
  for (const sx of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(sx * 0.17, 0.88, 0); pivot.add(hp);
    const cuff = box(0.27, 0.2, 0.28, cream, 0.05); cuff.position.y = -0.08; hp.add(cuff);
    const th = box(0.2, 0.3, 0.21, skin, 0.05); th.position.y = -0.3; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
    const sh = box(0.19, 0.2, 0.2, skin, 0.05); sh.position.y = -0.08; kn.add(sh);
    const sock = box(0.21, 0.2, 0.22, white, 0.05); sock.position.y = -0.26; kn.add(sock);
    const sb = box(0.22, 0.04, 0.23, yellow, 0.015); sb.position.y = -0.16; kn.add(sb);
    const shoe = box(0.25, 0.1, 0.34, white, 0.04); shoe.position.set(0, -0.37, 0.05); kn.add(shoe);
    const so = box(0.25, 0.03, 0.34, sole, 0.01); so.position.set(0, -0.425, 0.05); kn.add(so);
    legs.push({ hp, kn });
  }
  const shorts = box(0.62, 0.26, 0.42, cream, 0.08); shorts.position.y = 0.98; pivot.add(shorts);
  const torsoG = new THREE.Group(); torsoG.position.y = 1.05; pivot.add(torsoG);
  const hem = box(0.82, 0.1, 0.52, cream, 0.04); hem.position.y = 0.07; torsoG.add(hem);
  const torso = box(0.78, 0.66, 0.48, shirt, 0.1); torso.position.y = 0.44; torsoG.add(torso);
  const collar = box(0.36, 0.05, 0.12, cream, 0.02); collar.position.set(0, 0.75, 0.2); torsoG.add(collar);
  const neck = box(0.17, 0.12, 0.15, skin, 0.04); neck.position.y = 0.82; torsoG.add(neck);
  // 手臂 (肩 + 肘)
  const arms = [];
  for (const sx of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(sx * 0.49, 0.68, 0); torsoG.add(sp);
    const up = box(0.21, 0.4, 0.22, shirt, 0.07); up.position.y = -0.18; sp.add(up);
    const el = new THREE.Group(); el.position.y = -0.38; sp.add(el);
    const fo = box(0.2, 0.28, 0.21, shirt, 0.07); fo.position.y = -0.12; el.add(fo);
    const cf = box(0.21, 0.07, 0.22, cream, 0.02); cf.position.y = -0.28; el.add(cf);
    const hn = box(0.16, 0.15, 0.17, skin, 0.05); hn.position.y = -0.38; el.add(hn);
    const hand = new THREE.Group(); hand.position.y = -0.4; el.add(hand);
    arms.push({ sp, el, hand });
  }
  // 头
  const headG = new THREE.Group(); headG.position.y = 0.86; torsoG.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const cap = box(0.92, 0.22, 0.84, hair, 0.1); cap.position.y = 0.88; headG.add(cap);
  for (let i = 0; i < 5; i++) { const b = box(0.17, 0.2 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.34 + i * 0.17, 0.72 - (i % 2) * 0.025, 0.4); headG.add(b); }
  const locks = [];
  for (const sx of [-1, 1]) {
    const lk = box(0.1, 0.62, 0.12, hair, 0.04); lk.position.set(sx * 0.44, 0.5, 0.3); headG.add(lk); locks.push(lk);
    const sd = box(0.1, 0.7, 0.52, hair, 0.05); sd.position.set(sx * 0.46, 0.55, -0.06); headG.add(sd);
  }
  const back = box(0.9, 0.82, 0.14, hair, 0.06); back.position.set(0, 0.5, -0.38); headG.add(back);
  // 双马尾: 发圈 + 三节方块链
  const tails = [];
  for (const sx of [-1, 1]) {
    const tp = new THREE.Group(); tp.position.set(sx * 0.5, 0.86, -0.12); headG.add(tp);
    const tie = box(0.12, 0.16, 0.16, yellow, 0.04); tie.rotation.z = sx * 0.6; tp.add(tie);
    let p = tp; const segs = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Group(); s.position.set(i ? 0 : sx * 0.04, i ? -0.26 : 0, 0); if (!i) s.rotation.z = sx * 0.95;
      const m = box(0.24 - i * 0.03, 0.3, 0.24 - i * 0.03, i === 1 ? hairHi : hair, 0.08); m.position.y = -0.14; s.add(m);
      p.add(s); p = s; segs.push(s);
    }
    tails.push(segs);
  }
  // 发卡: 右边小雏菊, 左边小月亮
  const flower = new THREE.Group(); flower.position.set(0.33, 0.83, 0.42); headG.add(flower);
  for (let i = 0; i < 5; i++) { const pt = box(0.07, 0.1, 0.03, white, 0.02); const a = i * Math.PI * 2 / 5; pt.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0); pt.rotation.z = -a; flower.add(pt); }
  const fc = box(0.06, 0.06, 0.04, yellow, 0.02); fc.position.z = 0.01; flower.add(fc);
  const moonClip = box(0.12, 0.05, 0.04, yellow, 0.02); moonClip.position.set(-0.3, 0.84, 0.43); moonClip.rotation.z = 0.5; headG.add(moonClip);
  // 鸡腿道具
  const drum = new THREE.Group();
  const bone = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), std('#fff7ee')); bone.position.y = -0.04; drum.add(bone);
  for (const sx of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.04, 10, 8), std('#fff7ee')); k.position.set(sx * 0.03, -0.16, 0); drum.add(k); }
  const meat = mesh(new THREE.SphereGeometry(0.14, 20, 14), std('#c9782f', { roughness: 0.55 })); meat.scale.set(1, 1.35, 1); meat.position.y = 0.18; drum.add(meat);
  const crisp = mesh(new THREE.SphereGeometry(0.1, 12, 8), std('#e09a4a', { roughness: 0.5 })); crisp.position.set(0.05, 0.24, 0.07); drum.add(crisp);
  arms[1].hand.add(drum); drum.position.set(0, -0.04, 0.06);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { eyes: 'normal', look: 0, mouth: 'smile', chew: 0, sweat: false, brow: 0 };
  const api = {
    root, headG, arms, drum, meat, torsoG,
    // o: sit, eyes, look, mouth, chew, sweat, brow, headYaw/headPitch/headTilt, armR:{sx,sz,el}, armL:{...}, drum(显示鸡腿), bite(0..1 剩余量), wave, lean
    update(t, o = {}) {
      root.visible = true;
      const sit = o.sit ?? 0;
      pivot.position.y = 0.012 * Math.sin(t * 2.4) + (o.dropY || 0);
      legs.forEach((l, i) => { l.hp.rotation.x = -Math.PI / 2 * sit + (o.kick ? 0.15 * Math.sin(t * 5 + i * 3) * sit : 0); l.kn.rotation.x = Math.PI / 2 * sit + (o.kick ? 0.25 * Math.sin(t * 5 + i * 3) : 0); });
      torsoG.rotation.x = (o.lean || 0); torsoG.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      const def = { sx: 0.05 * Math.sin(t * 2.4), sz: 0.08, el: -0.1 };
      [[0, o.armL], [1, o.armR]].forEach(([i, a]) => {
        const sx = i ? 1 : -1; a = Object.assign({}, def, a || {});
        if (o.wave && i === 0) { a.sz = 2.5 + 0.3 * Math.sin(t * 8); a.sx = 0; a.el = -0.4; }
        arms[i].sp.rotation.set(a.sx, a.sy || 0, sx * a.sz); arms[i].el.rotation.set(a.el, 0, 0);
      });
      drum.visible = o.drum ?? false;
      const b = o.bite ?? 1; meat.scale.set(lerp(0.6, 1, b), lerp(0.7, 1.35, b), lerp(0.6, 1, b)); crisp.visible = b > 0.6;
      headG.rotation.set((o.headPitch || 0) + 0.03 * Math.sin(t * 1.3), (o.headYaw ?? 0) + 0.06 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.04 * Math.sin(t * 1.1));
      tails.forEach((segs, i) => segs.forEach((s, j) => { s.rotation.x = 0.1 * Math.sin(t * 2.2 + j + i); if (j) s.rotation.z = (i ? 1 : -1) * (-0.4 + 0.12 * Math.sin(t * 2.6 + j * 0.8 + i)); }));
      locks.forEach((l, i) => { l.rotation.z = 0.05 * Math.sin(t * 2 + i); });
      flower.rotation.z = 0.12 * Math.sin(t * 2.5);
      st.eyes = o.eyes || 'normal'; st.look = o.look ?? 0.4 * Math.sin(t * 0.7); st.mouth = o.mouth || 'smile';
      st.chew = 0.5 + 0.5 * Math.sin(t * 16); st.sweat = !!o.sweat; st.brow = o.brow || 0;
      if (st.eyes === 'normal' && (t % 2.9) < 0.12) st.eyes = 'blink';
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
  return api;
}
