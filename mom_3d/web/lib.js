// 共享工具 + 角色: 妈妈 (年龄可变 22~58 岁)、女儿 (成年 / 小学生 / 高中生 / 婴儿)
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

const mixC = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k));

// ------------------------------------------------------------------ 成年女儿 (女主 E 款): 脸部贴图
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,128,150,0.55)';
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, 30, 15, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink || s.happy) {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath();
      if (s.happy) g.arc(ex, ey + 14, 26, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    const k = s.shock ? 1.15 : 1;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 38 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 4, 24 * k, 32 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 6, s.shock ? 9 : 14, s.shock ? 12 : 19, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 9 + s.look * 5, ey - 10, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 10 + s.look * 5, ey + 18, 4.5, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 39 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 28); g.lineTo(ex + sx * 40, ey - 40); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 18); g.lineTo(ex + sx * 44, ey - 24); g.stroke();
  }
  if (s.tear > 0) drawTears(g, s.tear, [95, 205], 178);
  g.strokeStyle = '#6b4134'; g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, s.shock ? 70 : 80); g.quadraticCurveTo(ex, s.shock ? 60 : 72, ex + 22, s.shock ? 70 : 80); g.stroke(); }
  if (s.shock) { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 226, 13, 17, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 206, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
// 眼泪: 从眼睛下面流下来的水滴
function drawTears(g, k, xs, y0) {
  for (const [i, ex] of xs.entries()) {
    const u = (k * 0.8 + i * 0.37) % 1, y = y0 + u * 70, a = Math.sin(Math.PI * u);
    g.globalAlpha = a; g.fillStyle = '#7cc6ff';
    g.beginPath(); g.moveTo(ex + 18, y - 16); g.quadraticCurveTo(ex + 30, y + 4, ex + 18, y + 10); g.quadraticCurveTo(ex + 6, y + 4, ex + 18, y - 16); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + 15, y + 1, 3, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
}

// 女主 E 款 (参考 ref_heroine_E.png): 长卷发 + 粉色棒球帽 + 浅蓝爱心大T + 牛仔短裤 + 白球鞋
const heartTee = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#6f9bd1'; g.fillRect(0, 0, w, h);
  const r = rng(21);
  const heart = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.6, y - s * 0.8, x, y - s * 0.2);
    g.bezierCurveTo(x + s * 0.6, y - s * 0.8, x + s * 1.2, y + s * 0.1, x, y + s * 0.9); g.fill(); };
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
    const x = gx * 64 + 32 + (gy % 2) * 18 + (r() - 0.5) * 10, y = gy * 64 + 32 + (r() - 0.5) * 10;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0]]) heart(x + dx, y + dy, 12, (gx + gy) % 2 ? '#ff7c9c' : '#ffffff');
  }
});
heartTee.wrapS = heartTee.wrapT = THREE.RepeatWrapping;
export function makePerson() {
  const root = new THREE.Group();
  const tee = std('#ffffff', { map: heartTee }), hem = std('#3f7fc8'), denim = std('#8fb0d8'), denimDk = std('#6f93c4');
  const skin = std('#f3c9ae'), hair = std('#8a4f2c'), hairHi = std('#a5653b'), white = std('#fbf7f7'), pinkS = std('#f27a9a');
  const cap = std('#f27a9a'), capDk = std('#e8638a');
  for (const sx of [-1, 1]) {   // 腿 + 白球鞋(粉条纹)
    const l = box(0.22, 0.98, 0.24, skin, 0.06); l.position.set(sx * 0.17, 0.62, 0); root.add(l);
    const sh = box(0.28, 0.16, 0.38, white, 0.06); sh.position.set(sx * 0.17, 0.08, 0.05); root.add(sh);
    const sp = box(0.12, 0.05, 0.02, pinkS, 0.01); sp.position.set(sx * 0.17, 0.1, 0.245); root.add(sp);
    const sole = box(0.29, 0.03, 0.39, pinkS, 0.01); sole.position.set(sx * 0.17, 0.015, 0.05); root.add(sole);
  }
  // 牛仔短裤 + 卷边
  const shorts = box(0.74, 0.34, 0.46, denim, 0.06); shorts.position.y = 1.32; root.add(shorts);
  for (const sx of [-1, 1]) {
    const sl = box(0.34, 0.26, 0.42, denim, 0.05); sl.position.set(sx * 0.18, 1.06, 0); root.add(sl);
    const cf = box(0.36, 0.07, 0.44, denimDk, 0.03); cf.position.set(sx * 0.18, 0.94, 0); root.add(cf);
  }
  // 爱心大T + 深蓝下摆 + 领口
  const torso = box(0.86, 0.78, 0.5, tee, 0.1); torso.position.y = 1.86; root.add(torso);
  const hemB = box(0.9, 0.1, 0.54, hem, 0.04); hemB.position.y = 1.47; root.add(hemB);
  const collar = box(0.36, 0.05, 0.04, hem, 0.02); collar.position.set(0, 2.2, 0.255); root.add(collar);
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.28; root.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.12, 0); root.add(piv);
    const sl = box(0.3, 0.34, 0.32, tee, 0.08); sl.position.y = -0.1; piv.add(sl);
    const a = box(0.17, 0.62, 0.19, skin, 0.06); a.position.y = -0.52; piv.add(a);
    const hnd = box(0.19, 0.17, 0.21, skin, 0.06); hnd.position.y = -0.88; piv.add(hnd);
    arms.push(piv); hands.push(hnd);
  }
  // 头 + 脸
  const headG = new THREE.Group(); headG.position.y = 2.33; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // 头发: 发顶 + 斜刘海 + 两侧和背后一节一节的卷发
  const top = box(0.92, 0.2, 0.84, hair, 0.08); top.position.y = 0.82; headG.add(top);
  const fr1 = box(0.56, 0.17, 0.1, hair, 0.05); fr1.position.set(-0.12, 0.74, 0.4); fr1.rotation.z = -0.12; headG.add(fr1);
  const fr2 = box(0.3, 0.13, 0.1, hairHi, 0.04); fr2.position.set(0.24, 0.77, 0.405); fr2.rotation.z = -0.3; headG.add(fr2);
  const backH = box(0.92, 0.8, 0.16, hair, 0.06); backH.position.set(0, 0.46, -0.38); headG.add(backH);
  const curls = [];
  const curlChain = (x, z, n, seed) => {
    const root_ = new THREE.Group(); root_.position.set(x, 0.72, z); headG.add(root_);
    let p = root_; const segs = [];
    for (let i = 0; i < n; i++) {
      const s = new THREE.Group(); s.position.set((i % 2 ? 1 : -1) * 0.045, i === 0 ? 0 : -0.2, 0); p.add(s);
      const m = box(0.17, 0.23, 0.17, (i + seed) % 3 === 0 ? hairHi : hair, 0.06); m.position.y = -0.1; s.add(m);
      p = s; segs.push(s);
    }
    curls.push({ root: root_, segs, seed }); return root_;
  };
  for (const sx of [-1, 1]) { curlChain(sx * 0.48, 0.2, 7, 0); curlChain(sx * 0.48, -0.1, 8, 1); }
  for (let i = 0; i < 5; i++) curlChain(-0.34 + i * 0.17, -0.42, 7 + (i % 2), i);
  // 粉色棒球帽: 帽顶 + 帽檐 + 白色徽章(粉菱形) + 顶扣
  const capG = new THREE.Group(); capG.position.set(0, 0.92, 0.02); capG.rotation.z = 0.04; headG.add(capG);
  const crown = box(1.0, 0.28, 0.94, cap, 0.13); crown.position.y = 0.05; capG.add(crown);
  const brim = box(0.96, 0.05, 0.3, capDk, 0.03); brim.position.set(0, -0.06, 0.55); brim.rotation.x = 0.08; capG.add(brim);
  const badge = box(0.22, 0.15, 0.03, white, 0.02); badge.position.set(0, 0.06, 0.475); capG.add(badge);
  const dia = box(0.08, 0.08, 0.02, cap, 0.01); dia.rotation.z = Math.PI / 4; dia.position.set(0, 0.06, 0.495); capG.add(dia);
  const btn = box(0.08, 0.05, 0.08, white, 0.02); btn.position.y = 0.21; capG.add(btn);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0, happy: false, tear: 0 };
  return {
    root, arms, hands, headG,
    // o: wave, reach, hug(0..1), carry, headYaw, headPitch, headTilt, happy, tear, shock, walk
    update(t, o = {}) {
      root.visible = true;
      root.position.y = 0.02 * Math.sin(t * 2.4) + (o.walk ? 0.05 * Math.abs(Math.sin(t * 7)) : 0);
      root.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      st.blink = (t % 2.9) < 0.12 && !o.shock; st.shock = !!o.shock; st.look = 0.6 * Math.sin(t * 0.7);
      st.happy = !!o.happy; st.tear = o.tear || 0;
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const hug = o.hug || 0;
      arms[0].rotation.set(-1.35 * hug, 0, o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : lerp(-0.1 - 0.03 * Math.sin(t * 2.4), 0.55, hug));
      arms[1].rotation.set(-1.35 * hug, 0, o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : lerp(0.1 + 0.03 * Math.sin(t * 2.4), -0.55, hug));
      if (o.carry) arms[1].rotation.set(0, 0, 0.12);
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      // 卷发轻轻晃
      curls.forEach(c => c.segs.forEach((s, j) => { s.rotation.z = 0.05 * Math.sin(t * 1.8 + c.seed + j * 0.5); s.rotation.x = 0.03 * Math.sin(t * 1.4 + j); }));
    },
  };
}

// ------------------------------------------------------------------ 妈妈: 年龄 22~58 岁连续可变
// 头发由黑棕慢慢变白, 发型 长发(年轻) → 齐肩 → 盘发(年纪大); 皱纹、老花镜随年龄出现
function drawMomFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  const age = s.age, old = smooth((age - 38) / 20), young = smooth((32 - age) / 8);
  g.fillStyle = `rgba(240,120,140,${0.5 - 0.15 * old})`;
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 192, 30, 14, 0, 0, 7); g.fill(); }
  const eyeK = 1 - 0.14 * old;   // 年纪大眼睛小一点
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.eyes === 'smile' || s.blink) {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
      if (s.eyes === 'smile') g.arc(ex, ey + 14, 25, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 25, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else {
      const k = (s.eyes === 'shock' ? 1.12 : 1) * eyeK;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 29 * k, 36 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#6b4032'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 4, 23 * k, 30 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 5, ey + 6, 13 * k, 18 * k, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(ex - 8 + s.look * 5, ey - 9, 8, 10, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ex + 9 + s.look * 5, ey + 17, 4, 0, 7); g.fill();
      if (s.eyes === 'tired') {   // 困: 眼皮耷拉
        g.fillStyle = '#f5cfb5'; g.fillRect(ex - 36, ey - 46, 72, 40);
        g.strokeStyle = '#2b1820'; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 30, ey - 6); g.quadraticCurveTo(ex, ey - 12, ex + 30, ey - 6); g.stroke();
      } else {
        g.strokeStyle = '#2b1820'; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.ellipse(ex, ey, 30 * k, 37 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
        if (young > 0) { g.globalAlpha = young; g.lineWidth = 5; g.beginPath(); g.moveTo(ex + sx * 25, ey - 27); g.lineTo(ex + sx * 39, ey - 38); g.stroke();
          g.beginPath(); g.moveTo(ex + sx * 29, ey - 17); g.lineTo(ex + sx * 43, ey - 22); g.stroke(); g.globalAlpha = 1; }
      }
    }
    if (old > 0) {   // 眼角细纹
      g.strokeStyle = `rgba(150,90,80,${0.75 * old})`; g.lineWidth = 3;
      for (const dy of [-8, 2, 12]) { g.beginPath(); g.moveTo(ex + sx * 38, ey + dy); g.lineTo(ex + sx * 52, ey + dy * 1.6); g.stroke(); }
    }
  }
  if (s.tear > 0) drawTears(g, s.tear, [95, 205], 176);
  // 眉毛
  g.strokeStyle = mixC('#4a2c22', '#9b928c', smooth((age - 46) / 14)).getStyle(); g.lineWidth = 6; g.lineCap = 'round';
  for (const ex of [95, 205]) { g.beginPath(); g.moveTo(ex - 22, 80); g.quadraticCurveTo(ex, 70, ex + 22, 80); g.stroke(); }
  // 额头纹 + 法令纹
  if (old > 0) {
    g.strokeStyle = `rgba(150,90,80,${0.55 * old})`; g.lineWidth = 3;
    g.beginPath(); g.moveTo(110, 42); g.quadraticCurveTo(150, 36, 190, 42); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(150 + sx * 38, 186); g.quadraticCurveTo(150 + sx * 48, 210, 150 + sx * 40, 230); g.stroke(); }
  }
  // 嘴
  if (s.mouth === 'open') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 14, 17, 0, 0, 7); g.fill(); }
  else if (s.mouth === 'grin') { g.fillStyle = '#c8506a'; g.beginPath(); g.arc(150, 204, 26, 0.05 * Math.PI, 0.95 * Math.PI); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(132, 204, 36, 7); }
  else { g.strokeStyle = '#cc5a70'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(150, 204, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
  // 老花镜
  if (age >= 48) {
    g.globalAlpha = clamp((age - 48) / 3); g.strokeStyle = '#9a6a3a'; g.lineWidth = 6;
    for (const ex of [95, 205]) { g.beginPath(); g.roundRect(ex - 44, 104, 88, 74, 18); g.stroke(); }
    g.beginPath(); g.moveTo(139, 128); g.quadraticCurveTo(150, 118, 161, 128); g.stroke(); g.globalAlpha = 1;
  }
}

export function makeMom() {
  const root = new THREE.Group();
  const skinC = '#f5cfb5';
  const skin = std(skinC), topM = std('#b6536b'), botM = std('#5b5470'), shoe = std('#8a5a4a'), white = std('#ffffff');
  const hairM = std('#4a2c22'), streakM = std('#5a372b'), apronM = std('#f6d36b'), flowerM = std('#ffd84d'), flowerC = std('#ff8fb1');
  // 腿 (可走路)
  const legs = [], legMeshes = [];
  for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sx * 0.18, 1.36, 0); root.add(p);
    const l = box(0.24, 1.26, 0.26, botM, 0.06); l.position.y = -0.65; p.add(l); legMeshes.push(l);
    const sh = box(0.27, 0.14, 0.36, shoe, 0.05); sh.position.set(0, -1.29, 0.05); p.add(sh);
    legs.push(p);
  }
  const skirt = mesh(new THREE.CylinderGeometry(0.42, 0.76, 0.86, 8, 1), topM); skirt.rotation.y = Math.PI / 8; skirt.position.y = 1.14; root.add(skirt);
  const hips = box(0.74, 0.32, 0.46, botM, 0.1); hips.position.y = 1.5; root.add(hips);
  const upper = new THREE.Group(); upper.position.y = 1.62; root.add(upper);   // 上半身 (年纪大微微驼背)
  const torso = box(0.8, 0.66, 0.48, topM, 0.12); torso.position.y = 0.28; upper.add(torso);
  for (const sx of [-1, 1]) { const c = box(0.26, 0.1, 0.06, white, 0.03); c.position.set(sx * 0.13, 0.56, 0.24); c.rotation.z = -sx * 0.35; upper.add(c); }
  const apron = new THREE.Group(); root.add(apron);
  { const a1 = box(0.62, 0.62, 0.04, apronM, 0.03); a1.position.set(0, 1.8, 0.26); apron.add(a1);
    const a2 = box(0.7, 0.78, 0.04, apronM, 0.03); a2.position.set(0, 1.22, 0.42); a2.rotation.x = -0.18; apron.add(a2);
    const pk = box(0.3, 0.18, 0.03, std('#ff9f7a'), 0.02); pk.position.set(0, 1.2, 0.46); pk.rotation.x = -0.18; apron.add(pk); }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 0.62; upper.add(neck);
  const arms = [], hands = [], sleeves = [], forearms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.5, 0.5, 0); upper.add(piv);
    const sl = box(0.28, 0.3, 0.3, topM, 0.1); sl.position.y = -0.08; piv.add(sl); sleeves.push(sl);
    const a = box(0.17, 0.62, 0.19, topM, 0.06); a.position.y = -0.48; piv.add(a); forearms.push(a);
    const hnd = box(0.18, 0.16, 0.2, skin, 0.06); hnd.position.y = -0.84; piv.add(hnd);
    arms.push(piv); hands.push(hnd);
  }
  const wet = box(0.34, 0.86, 0.34, std('#2d5e74', { transparent: true, opacity: 0.55, roughness: 0.2 }), 0.08); wet.position.y = -0.36; arms[1].add(wet);
  const wet2 = box(0.3, 0.5, 0.5, std('#2d5e74', { transparent: true, opacity: 0.5, roughness: 0.2 }), 0.08); wet2.position.set(0.28, 0.32, 0); upper.add(wet2);
  // 头
  const headG = new THREE.Group(); headG.position.y = 0.68; upper.add(headG);
  const hd = box(0.84, 0.8, 0.76, skin, 0.1); hd.position.y = 0.42; headG.add(hd);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // 头发
  const top = box(0.94, 0.24, 0.86, hairM, 0.1); top.position.y = 0.86; headG.add(top);
  const streaks = [];
  for (let i = 0; i < 4; i++) { const s_ = box(0.14, 0.03, 0.72, streakM, 0.012); s_.position.set(-0.3 + i * 0.2, 0.975, 0); headG.add(s_); streaks.push(s_); }
  const bangsY = new THREE.Group(); headG.add(bangsY);          // 年轻: 齐刘海
  for (let i = 0; i < 4; i++) { const b_ = box(0.24, 0.2 + (i % 2) * 0.06, 0.1, i % 2 ? streakM : hairM, 0.04); b_.position.set(-0.33 + i * 0.22, 0.72 - (i % 2) * 0.03, 0.4); bangsY.add(b_); }
  const bangsS = new THREE.Group(); headG.add(bangsS);          // 后来: 侧分
  { const b1 = box(0.62, 0.2, 0.1, hairM, 0.05); b1.position.set(-0.13, 0.76, 0.4); b1.rotation.z = -0.22; bangsS.add(b1);
    const b2 = box(0.22, 0.16, 0.1, streakM, 0.04); b2.position.set(0.3, 0.8, 0.4); bangsS.add(b2); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.14, 0.9, 0.56, hairM, 0.06); s_.position.set(sx * 0.48, 0.84, -0.04); headG.add(s_); side.push(s_); }
  const longHair = box(0.94, 1.45, 0.24, hairM, 0.08); longHair.position.set(0, 0.2, -0.38); headG.add(longHair);
  const bob = box(0.96, 0.7, 0.24, hairM, 0.08); bob.position.set(0, 0.5, -0.38); headG.add(bob);
  const bun = box(0.42, 0.36, 0.3, hairM, 0.14); bun.position.set(0, 0.62, -0.52); headG.add(bun);
  const back_ = box(0.94, 0.62, 0.16, hairM, 0.06); back_.position.set(0, 0.6, -0.36); headG.add(back_);
  const flower = new THREE.Group(); flower.position.set(-0.36, 0.95, 0.2); headG.add(flower);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.075, 10, 8), flowerM); p.position.set(0.1 * Math.cos(i * 1.257), 0.1 * Math.sin(i * 1.257), 0); flower.add(p); }
  flower.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), flowerC));
  const strands = [];
  for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.5, 0.08, hairM, 0.03); s_.position.set(-0.3 + i * 0.15, 0.4, -0.42); headG.add(s_); strands.push(s_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  wet.castShadow = wet2.castShadow = false;
  const hairMats = [hairM, streakM];
  const st = { age: 58, eyes: 'normal', blink: false, look: 0, mouth: 'smile', tear: 0 };
  return {
    root, arms, hands, headG, upper,
    // o: age, top, bottom, skirt, apron, short(短袖), pose, walk, eyes, mouth, tear, headYaw, headPitch, blow, wet
    update(t, o = {}) {
      root.visible = true;
      const age = o.age ?? 58;
      // 头发颜色: 先是几缕先白, 再整体变白
      const gMain = smooth((age - 44) / 16) * 0.92, gStreak = smooth((age - 36) / 14);
      hairM.color.copy(mixC('#4a2c22', '#d8d2cc', gMain)); streakM.color.copy(mixC('#5a372b', '#eeeae6', gStreak));
      const longK = smooth((30 - age) / 4), bunK = age >= 44;
      bangsY.visible = age < 30; bangsS.visible = age >= 30; flower.visible = age < 30;
      longHair.visible = age < 30; bob.visible = age >= 30 && age < 44; bun.visible = bunK; back_.visible = age >= 30;
      side.forEach(s_ => { const len = age < 30 ? 1.0 : age < 44 ? 0.72 : 0.5; s_.scale.y = len; s_.position.y = 0.84 - 0.45 * len; });
      // 衣服
      topM.color.set(o.top || '#b6536b'); botM.color.set(o.bottom || '#5b5470');
      skirt.visible = !!o.skirt; hips.visible = !o.skirt; apron.visible = !!o.apron;
      legMeshes.forEach(l => { l.material = o.skirt ? skin : botM; });
      forearms.forEach(a => { a.material = o.short ? skin : topM; });
      wet.visible = wet2.visible = !!o.wet;
      // 呼吸 + 驼背
      const hunch = smooth((age - 48) / 10) * 0.1;
      root.position.y = (o.walk ? 0.04 * Math.abs(Math.sin(t * 6)) : 0);
      upper.scale.set(1, 1 + 0.01 * Math.sin(t * 2.2), 1);
      upper.rotation.x = hunch + (o.bend || 0);
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.45 * Math.sin(t * 6 + i * Math.PI); });
      // 手臂姿势
      const A0 = arms[0].rotation, A1 = arms[1].rotation, br = 0.03 * Math.sin(t * 2.2);
      A0.set(0, 0, -0.1 - br); A1.set(0, 0, 0.1 + br);
      switch (o.pose) {
        case 'pack': A0.set(-1.0 + 0.25 * Math.sin(t * 5), 0, 0.25); A1.set(-0.9 + 0.3 * Math.sin(t * 5 + 2), 0, -0.25); break;
        case 'wave': A1.set(0, 0, 2.5 + 0.35 * Math.sin(t * 7)); break;
        case 'bowl': A0.set(-1.25, 0, 0.32); A1.set(-1.25, 0, -0.32); break;
        case 'umbrella': A0.set(-0.55, 0, -0.75); break;
        case 'cradle': A0.set(-1.05, 0, 0.62); A1.set(-0.85, 0, -0.5); break;
        case 'dance': A0.set(0, 0, -1.9 - 0.3 * Math.sin(t * 4)); A1.set(0, 0, 1.9 + 0.3 * Math.sin(t * 4 + 1)); break;
        case 'hug': { const k = o.hugK ?? 1; A0.set(-1.35 * k, 0, lerp(-0.1, 0.5, k)); A1.set(-1.35 * k, 0, lerp(0.1, -0.5, k)); break; }
        case 'reach': A1.set(-1.2, 0, -0.1); break;
      }
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.12 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.05 * Math.sin(t * 1.1));
      flower.rotation.z = 0.2 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + (o.blow ? 0.3 + 0.1 * Math.sin(t * 9) : 0);
      side.forEach((s_, i) => { s_.rotation.z = (o.blow ? 0.25 : 0.03) * Math.sin(t * (o.blow ? 9 : 1.5) + i); });
      strands.forEach((s_, i) => { s_.visible = !!o.blow && age < 30; s_.rotation.x = 1.0 + 0.3 * Math.sin(t * 10 + i); });
      Object.assign(st, { age, eyes: o.eyes || 'normal', look: o.look ?? 0.5 * Math.sin(t * 0.7), mouth: o.mouth || 'smile', tear: o.tear || 0 });
      st.blink = st.eyes === 'normal' && (t % 3.1) < 0.12;
      drawMomFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 小时候的“你”: 小学生 / 高中生 (缩小的人)
function drawKidFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(250,120,140,0.6)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 196, 30, 16, 0, 0, 7); g.fill(); }
  for (const ex of [98, 202]) {
    const ey = 150;
    if (s.happy || s.blink) { g.strokeStyle = '#2b1820'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
      if (s.happy) g.arc(ex, ey + 12, 22, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 4, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); continue; }
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 4, ey, 22, 28, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 7 + s.look * 4, ey - 9, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 8 + s.look * 4, ey + 12, 4, 0, 7); g.fill();
  }
  g.strokeStyle = '#cc5a70'; g.lineWidth = 7; g.lineCap = 'round';
  if (s.mouth === 'o') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 10, 12, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(150, 206, 16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
export function makeKid() {
  const root = new THREE.Group();
  const skin = std('#f7d3bd'), topM = std('#ffd34d'), botM = std('#5b7fd6'), hair = std('#3a2420'), shoe = std('#ff6f7d'), bag = std('#ff6f7d'), white = std('#ffffff');
  const legs = [];
  for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(sx * 0.16, 0.8, 0); root.add(p);
    const l = box(0.22, 0.74, 0.24, botM, 0.06); l.position.y = -0.37; p.add(l);
    const sh = box(0.25, 0.14, 0.32, shoe, 0.05); sh.position.set(0, -0.74, 0.05); p.add(sh);
    legs.push(p);
  }
  const torso = box(0.72, 0.7, 0.46, topM, 0.12); torso.position.y = 1.12; root.add(torso);
  const collar = box(0.4, 0.08, 0.06, white, 0.03); collar.position.set(0, 1.44, 0.23); root.add(collar);
  const pack = box(0.6, 0.66, 0.26, bag, 0.1); pack.position.set(0, 1.12, -0.34); root.add(pack);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.44, 1.4, 0); root.add(piv);
    const a = box(0.18, 0.6, 0.2, topM, 0.06); a.position.y = -0.28; piv.add(a);
    const hnd = box(0.17, 0.15, 0.19, skin, 0.06); hnd.position.y = -0.62; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 1.46; root.add(headG);
  const hd = box(0.9, 0.84, 0.78, skin, 0.12); hd.position.y = 0.45; headG.add(hd);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.76), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.395); headG.add(face);
  const top = box(0.98, 0.26, 0.88, hair, 0.1); top.position.y = 0.92; headG.add(top);
  const fr = box(0.9, 0.16, 0.1, hair, 0.04); fr.position.set(0, 0.8, 0.4); headG.add(fr);
  const backH = box(0.96, 0.7, 0.18, hair, 0.06); backH.position.set(0, 0.55, -0.38); headG.add(backH);
  const tails = [];
  for (const sx of [-1, 1]) { const tl = box(0.16, 0.42, 0.16, hair, 0.06); tl.position.set(sx * 0.56, 0.6, -0.1); headG.add(tl); tails.push(tl);
    const tie = box(0.14, 0.08, 0.14, shoe, 0.03); tie.position.set(sx * 0.53, 0.84, -0.1); headG.add(tie); }
  // 雨衣帽子
  const hood = new THREE.Group(); headG.add(hood);
  { const h1 = box(1.04, 0.2, 0.96, topM, 0.1); h1.position.y = 1.0; hood.add(h1);
    for (const sx of [-1, 1]) { const h2 = box(0.12, 0.8, 0.9, topM, 0.06); h2.position.set(sx * 0.52, 0.5, 0); hood.add(h2); }
    const h3 = box(1.0, 0.9, 0.12, topM, 0.06); h3.position.set(0, 0.5, -0.46); hood.add(h3); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { happy: false, blink: false, look: 0, mouth: 'smile' };
  return {
    root, arms, headG,
    // o: top, bottom, hood, pack, walk, sit, write, happy, look, headYaw, headPitch
    update(t, o = {}) {
      root.visible = true;
      topM.color.set(o.top || '#ffd34d'); botM.color.set(o.bottom || '#5b7fd6');
      hood.visible = !!o.hood; tails.forEach(x => x.visible = !o.hood); pack.visible = o.pack !== false;
      root.position.y = o.walk ? 0.05 * Math.abs(Math.sin(t * 7)) : 0;
      legs.forEach((l, i) => { l.rotation.x = o.sit ? -1.5 : (o.walk || 0) * 0.5 * Math.sin(t * 7 + i * Math.PI); });
      arms[0].rotation.set(o.write ? -1.1 : -(o.walk || 0) * 0.4 * Math.sin(t * 7), 0, o.write ? 0.25 : -0.12);
      arms[1].rotation.set(o.write ? -1.2 + 0.08 * Math.sin(t * 14) : (o.walk || 0) * 0.4 * Math.sin(t * 7), 0, o.write ? -0.2 + 0.05 * Math.sin(t * 9) : (o.wave ? 2.5 + 0.35 * Math.sin(t * 8) : 0.12));
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 1.1), 0.06 * Math.sin(t * 1.5));
      Object.assign(st, { happy: !!o.happy, blink: (t % 2.6) < 0.12, look: o.look ?? 0, mouth: o.mouth || 'smile' });
      drawKidFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 婴儿: 粉色襁褓
export function makeBaby() {
  const root = new THREE.Group();
  const blanket = std('#ffc2d6'), skin = std('#fbd9c4');
  const b = box(0.92, 0.42, 0.46, blanket, 0.18); root.add(b);
  const hoodB = box(0.5, 0.52, 0.52, blanket, 0.18); hoodB.position.set(-0.4, 0.08, 0); root.add(hoodB);
  const hd = box(0.36, 0.36, 0.1, skin, 0.08); hd.position.set(-0.4, 0.08, 0.24); root.add(hd);
  const faceTex = canvasTex(160, 160, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true }));
  face.position.set(-0.4, 0.08, 0.295); root.add(face);
  const hand = box(0.12, 0.12, 0.12, skin, 0.05); hand.position.set(-0.1, 0.2, 0.22); root.add(hand);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root,
    update(t, o = {}) {
      root.visible = true;
      const g = faceTex.userData.g; g.clearRect(0, 0, 160, 160);
      g.fillStyle = 'rgba(250,120,140,0.6)'; for (const x of [34, 126]) { g.beginPath(); g.ellipse(x, 100, 16, 9, 0, 0, 7); g.fill(); }
      g.strokeStyle = '#3a2230'; g.lineWidth = 6; g.lineCap = 'round';
      for (const x of [52, 108]) { g.beginPath(); g.arc(x, 70, 14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      g.beginPath(); g.arc(80, 112, 8 + Math.sin(t * 2) * 1.5, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
      faceTex.needsUpdate = true;
      hand.position.y = 0.2 + 0.04 * Math.sin(t * 3);
    },
  };
}
