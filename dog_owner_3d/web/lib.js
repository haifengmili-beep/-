// 共享工具 + 粉色樱花裙女主人 + 3D 方块狗狗 (造型参考用户给的截图, 颜色一套搭配)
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


// 无缝平铺的小图案贴图
function tileTex(base, draw, seed) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    draw((fn, x, y, ...a) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(g, x + dx, y + dy, ...a); }, r, w, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function flower(g, x, y, s, petal = '#ffffff', mid = '#ffd34d') {
  g.fillStyle = petal;
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.45, 0, 7); g.fill(); }
  g.fillStyle = mid; g.beginPath(); g.arc(x, y, s * 0.3, 0, 7); g.fill();
}
function heart2d(g, x, y, s, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 1.5, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y, x, y + s); g.fill();
}
function bone2d(g, x, y, s, a, c) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
  g.fillRect(-s, -s * 0.22, 2 * s, s * 0.44);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.arc(sx * s, sy * s * 0.28, s * 0.3, 0, 7); g.fill(); }
  g.restore();
}

// ------------------------------------------------------------------ 主人: 粉色樱花裙女生 (蓝腰带蝴蝶结 + 白领 + 白袜玫粉鞋)
export const GIRL = { dress: '#f9b8cf', skin: '#f6cdb3', hair: '#6a3b22', hairHi: '#7e4a2c', white: '#fff7f0', belt: '#6fa6ea', shoe: '#ee6b86' };
const floralTex = tileTex(GIRL.dress, (rep, r) => {
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
    rep(flower, gx * 85 + 28 + (gy % 2) * 30 + r() * 10, gy * 85 + 30 + r() * 14, 12);
    rep(heart2d, gx * 85 + 70 + r() * 8, gy * 85 + 72 + r() * 8, 6, '#6f9fe6');
  }
}, 21);

export function makePinkGirl() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fl = std('#ffffff', { map: floralTex }), skin = std(GIRL.skin), hair = std(GIRL.hair), hairHi = std(GIRL.hairHi);
  const white = std(GIRL.white), blue = std(GIRL.belt), shoe = std(GIRL.shoe);
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.2, 0.92, 0); body.add(piv);
    const l = box(0.24, 0.8, 0.26, skin, 0.06); l.position.y = -0.4; piv.add(l);
    const so = box(0.28, 0.14, 0.3, white, 0.05); so.position.y = -0.72; piv.add(so);
    const sh = box(0.3, 0.14, 0.4, shoe, 0.05); sh.position.set(0, -0.85, 0.05); piv.add(sh);
    legs.push(piv);
  }
  const skirt = box(1.0, 0.62, 0.68, fl, 0.06); skirt.position.y = 1.2; body.add(skirt);
  const hem = box(1.04, 0.1, 0.72, white, 0.04); hem.position.y = 0.91; body.add(hem);
  const torso = box(0.92, 0.6, 0.6, fl, 0.08); torso.position.y = 1.78; body.add(torso);
  const belt = box(0.98, 0.2, 0.66, blue, 0.04); belt.position.y = 1.52; body.add(belt);
  const bowG = new THREE.Group(); bowG.position.set(0.24, 1.52, 0.35); body.add(bowG);
  for (const sx of [-1, 1]) {
    const w_ = mesh(new THREE.ConeGeometry(0.11, 0.22, 4), blue); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.11; bowG.add(w_);
    const tl = box(0.06, 0.22, 0.03, blue, 0.01); tl.position.set(sx * 0.05, -0.15, 0); tl.rotation.z = sx * 0.3; bowG.add(tl);
  }
  bowG.add(box(0.08, 0.08, 0.06, blue, 0.02));
  for (const sx of [-1, 1]) { const c = box(0.08, 0.5, 0.04, white, 0.02); c.position.set(sx * 0.12, 1.84, 0.31); c.rotation.z = sx * 0.5; body.add(c); }
  const neck = box(0.2, 0.16, 0.2, skin, 0.04); neck.position.y = 2.12; body.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.58, 1.98, 0); body.add(piv);
    const sl = box(0.32, 0.36, 0.38, fl, 0.1); sl.position.y = -0.1; piv.add(sl);
    const cuff = box(0.3, 0.06, 0.36, white, 0.02); cuff.position.y = -0.3; piv.add(cuff);
    const a = box(0.18, 0.46, 0.2, skin, 0.06); a.position.y = -0.52; piv.add(a);
    const hnd = box(0.22, 0.2, 0.24, skin, 0.07); hnd.position.y = -0.82; piv.add(hnd);
    piv.userData.hand = hnd; arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 2.18; body.add(headG);
  const h = box(1.0, 0.96, 0.86, skin, 0.1); h.position.y = 0.5; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.47, 0.435); headG.add(face);
  const top = box(1.1, 0.28, 0.98, hair, 0.1); top.position.y = 1.0; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = box(0.27, 0.2 + (i % 2) * 0.05, 0.12, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.39 + i * 0.26, 0.86 - (i % 2) * 0.02, 0.45); headG.add(b); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.16, 1.08, 0.84, hair, 0.06); s_.position.set(sx * 0.56, 0.42, -0.04); headG.add(s_); side.push(s_); }
  const longHair = box(1.1, 1.2, 0.22, hair, 0.08); longHair.position.set(0, 0.36, -0.46); headG.add(longHair);
  const clip = new THREE.Group(); clip.position.set(-0.26, 1.18, 0.16); clip.rotation.z = 0.3; headG.add(clip);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.ConeGeometry(0.09, 0.17, 4), white); w_.rotation.z = sx * Math.PI / 2; w_.position.x = sx * 0.08; clip.add(w_); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, shock: false, look: 0 };
  return {
    root, arms, headG,
    handWorld(i, v) { arms[i].userData.hand.getWorldPosition(v); return v; },
    // o: wave, reach (右手往前伸), pet (摸狗: 右手往前下, 轻轻抚), leash (左手往前), walk, sit, shock, happy, headYaw, look
    update(t, o = {}) {
      root.visible = true;
      const sit = o.sit ? 1 : 0;
      body.position.y = 0.02 * Math.sin(t * 2.4) - 0.8 * sit;
      body.scale.set(1, 1 + 0.008 * Math.sin(t * 2.4), 1);
      const wk = o.walk || 0;
      legs.forEach((l, i) => { l.rotation.x = sit ? -1.5 : wk * 0.5 * Math.sin(t * 7 + i * Math.PI); });
      st.blink = (!!o.happy) || ((t % 2.9) < 0.12 && !o.shock); st.shock = !!o.shock; st.look = o.look ?? 0.6 * Math.sin(t * 0.7);
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(wk * 0.4 * Math.sin(t * 7), 0, -0.1 - 0.03 * Math.sin(t * 2.4));
      arms[1].rotation.set(-wk * 0.4 * Math.sin(t * 7), 0, 0.1 + 0.03 * Math.sin(t * 2.4));
      if (o.leash) arms[0].rotation.set(-0.7, 0, -0.15);
      if (o.wave) arms[1].rotation.set(0, 0, 2.5 + 0.35 * Math.sin(t * 8));
      if (o.reach) arms[1].rotation.set(-1.3 + 0.08 * Math.sin(t * 5), 0, 0.15);
      if (o.pet) arms[1].rotation.set(-0.9 + 0.18 * Math.sin(t * 7), 0.2 * Math.sin(t * 3.5), 0.1);
      if (o.cheer) { arms[0].rotation.set(0, 0, -2.6 - 0.3 * Math.sin(t * 9)); arms[1].rotation.set(0, 0, 2.6 + 0.3 * Math.sin(t * 9)); }
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.15 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      clip.rotation.y = 0.15 * Math.sin(t * 3);
      longHair.rotation.x = 0.04 * Math.sin(t * 1.7) + wk * 0.08;
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
    },
  };
}

// ------------------------------------------------------------------ 家人配角 (爸爸 / 奶奶 / 弟弟): 简单方块人
function drawSimpleFace(g, s) {
  const w = 200, h = 190; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,120,140,0.5)'; for (const x of [42, 158]) { g.beginPath(); g.ellipse(x, 128, 18, 10, 0, 0, 7); g.fill(); }
  for (const ex of [65, 135]) {
    if (s.blink) { g.strokeStyle = '#2b1820'; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 12, 92); g.lineTo(ex + 12, 92); g.stroke(); }
    else { g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + s.look * 4, 92, 11, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 3 + s.look * 4, 87, 4, 0, 7); g.fill(); }
    if (s.glasses) { g.strokeStyle = '#3a3040'; g.lineWidth = 5; g.beginPath(); g.roundRect(ex - 26, 72, 52, 40, 10); g.stroke(); }
  }
  if (s.glasses) { g.beginPath(); g.moveTo(91, 90); g.lineTo(109, 90); g.stroke(); }
  g.strokeStyle = '#b8506a'; g.lineWidth = 6; g.lineCap = 'round';
  if (s.sad) { g.beginPath(); g.arc(100, 160, 16, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (s.call) { g.fillStyle = '#b8506a'; g.beginPath(); g.ellipse(100, 146, 12, 14, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(100, 134, 16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
export function makeSimplePerson({ shirt, pants, hair, skin = '#f3cbb0', scale = 1, glasses = false, bun = false }) {
  const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(scale); root.add(body);
  const sh = std(shirt), pa = std(pants), sk = std(skin), ha = std(hair);
  for (const sx of [-1, 1]) {
    const l = box(0.3, 0.9, 0.32, pa, 0.06); l.position.set(sx * 0.19, 0.45, 0); body.add(l);
    const f = box(0.32, 0.14, 0.42, '#5a4a5a', 0.05); f.position.set(sx * 0.19, 0.07, 0.05); body.add(f);
  }
  const torso = box(0.92, 0.9, 0.56, sh, 0.1); torso.position.y = 1.35; body.add(torso);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.56, 1.72, 0); body.add(piv);
    const a = box(0.22, 0.72, 0.26, sh, 0.06); a.position.y = -0.32; piv.add(a);
    const hnd = box(0.2, 0.2, 0.22, sk, 0.06); hnd.position.y = -0.76; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 1.82; body.add(headG);
  const hd = box(0.86, 0.82, 0.76, sk, 0.1); hd.position.y = 0.42; headG.add(hd);
  const faceTex = canvasTex(200, 190, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.76), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  const top = box(0.94, 0.22, 0.84, ha, 0.08); top.position.y = 0.86; headG.add(top);
  const bk = box(0.94, 0.5, 0.16, ha, 0.06); bk.position.set(0, 0.62, -0.36); headG.add(bk);
  for (const sx of [-1, 1]) { const s_ = box(0.1, 0.4, 0.7, ha, 0.04); s_.position.set(sx * 0.45, 0.62, -0.02); headG.add(s_); }
  if (bun) { const b = box(0.36, 0.3, 0.36, ha, 0.12); b.position.set(0, 1.08, -0.15); headG.add(b); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, look: 0, glasses, sad: false, call: false };
  return {
    root, headG,
    update(t, o = {}) {
      root.visible = true;
      body.position.y = 0.02 * Math.sin(t * 2.2 + scale * 5);
      st.blink = (t % 3.1) < 0.12; st.look = o.look ?? 0.5 * Math.sin(t * 0.6); st.sad = !!o.sad; st.call = !!o.call;
      drawSimpleFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      arms[0].rotation.set(0, 0, -0.08);
      arms[1].rotation.set(0, 0, o.wave ? 2.4 + 0.4 * Math.sin(t * 9 + scale) : 0.08);
      headG.rotation.set(0, o.headYaw ?? 0.12 * Math.sin(t * 0.9 + scale), 0.05 * Math.sin(t * 1.3));
    },
  };
}

// ------------------------------------------------------------------ 3D 方块狗狗 (奶油杏毛色 + 小骨头花纹 + 粉色小方巾)
export const DOG = { fur: '#f2c48f', furDk: '#d9995a', cream: '#fff3e2', nose: '#4a2a22', tongue: '#f0657f', band: '#f7a9c4' };
const boneTex = tileTex(DOG.fur, (rep, r) => {
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++)
    rep(bone2d, gx * 128 + 50 + (gy % 2) * 40 + r() * 20, gy * 128 + 50 + r() * 30, 22, (r() - 0.5) * 1.8, (gx + gy) % 2 ? '#ffffff' : '#7fb0ee');
}, 33);
const bandTex = canvasTex(256, 140, (g, w, h) => {
  g.fillStyle = DOG.band; g.fillRect(0, 0, w, h);
  flower(g, 128, 40, 22, '#ffffff', '#ffd34d');
  heart2d(g, 128, 96, 12, '#ffd34d');
  bone2d(g, 50, 30, 14, 0.4, '#ffffff'); bone2d(g, 206, 30, 14, -0.4, '#ffffff');
});
function drawDogFace(g, s) {
  const w = 400, h = 336; g.clearRect(0, 0, w, h);
  g.fillStyle = DOG.furDk;                                                 // 豆豆眉
  for (const x of [130, 270]) { g.beginPath(); g.ellipse(x, 44 - s.brow * 8, 24, 13, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(240,110,140,0.65)';
  for (const x of [30, 310]) { g.beginPath(); g.roundRect(x, 178, 60, 28, 8); g.fill(); }
  for (const ex of [128, 272]) {
    const ey = 112, lx = s.look * 16, ly = s.lookY * 8;
    g.fillStyle = '#1b1218'; g.strokeStyle = '#1b1218';
    if (s.eyes === 'happy') {
      g.lineWidth = 16; g.lineCap = 'square'; g.lineJoin = 'miter';
      g.beginPath(); g.moveTo(ex - 38, ey + 18); g.lineTo(ex, ey - 18); g.lineTo(ex + 38, ey + 18); g.stroke(); continue;
    }
    const open = s.open;
    if (open < 0.15) { g.fillRect(ex - 36, ey - 4, 72, 10); continue; }
    const side = s.eyes === 'side';
    const eh = (side ? 44 : 86) * open, top = side ? ey - 6 : ey - eh / 2;
    g.fillRect(ex - 36, top, 72, eh);
    g.fillStyle = '#ffffff';
    const hx = ex - 26 + lx + (side ? 10 : 0), hy = top + (side ? 8 : 12) + ly;
    g.fillRect(hx, hy, side ? 18 : 26, side ? 18 : 26);
    if (!side) g.fillRect(ex + 10 + lx, top + eh - 26 + ly * 0.5, 13, 13);
    if (side) { g.fillStyle = DOG.fur; g.fillRect(ex - 40, top - 14, 80, 14); }  // 眯眯眼的上眼皮
  }
}

export function makeSock(stripe = '#f0789c') {
  const g = new THREE.Group();
  const m = std('#f4f1ee'), st_ = std(stripe);
  const leg = box(0.2, 0.42, 0.12, m, 0.04); leg.position.y = 0.21; g.add(leg);
  const foot = box(0.2, 0.16, 0.36, m, 0.05); foot.position.set(0, 0.04, 0.12); g.add(foot);
  for (const y of [0.32, 0.4]) { const s = box(0.21, 0.04, 0.13, st_, 0.01); s.position.y = y; g.add(s); }
  const heel = box(0.21, 0.12, 0.1, '#c9c0c6', 0.03); heel.position.set(0, 0.04, -0.03); g.add(heel);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makeDog() {
  const root = new THREE.Group();
  const rollPiv = new THREE.Group(); rollPiv.position.y = 0.78; root.add(rollPiv);
  const bodyPivot = new THREE.Group(); bodyPivot.position.y = -0.78; rollPiv.add(bodyPivot);
  const fur = std(DOG.fur), furDk = std(DOG.furDk), cream = std(DOG.cream), boneM = std('#ffffff', { map: boneTex });
  const body = mesh(rbox(0.78, 0.6, 1.2, 0.09), boneM); body.position.set(0, 0.78, -0.35); bodyPivot.add(body);
  const belly = box(0.6, 0.05, 0.95, cream, 0.02); belly.position.set(0, 0.475, -0.35); bodyPivot.add(belly);
  const legs = [];
  for (const [sx, z] of [[-1, 0.08], [1, 0.08], [-1, -0.78], [1, -0.78]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.24, 0.5, z); bodyPivot.add(piv);
    const l = box(0.22, 0.42, 0.24, fur, 0.06); l.position.y = -0.2; piv.add(l);
    const p = box(0.25, 0.12, 0.29, cream, 0.05); p.position.set(0, -0.44, 0.02); piv.add(p);
    legs.push(piv);
  }
  const tailPiv = new THREE.Group(); tailPiv.position.set(0, 0.98, -0.92); bodyPivot.add(tailPiv);
  const tl = box(0.13, 0.32, 0.13, fur, 0.05); tl.position.y = 0.16; tailPiv.add(tl);
  const tt = box(0.14, 0.12, 0.14, cream, 0.05); tt.position.y = 0.36; tailPiv.add(tt);
  // 粉色小方巾 (三角) + 项圈
  const collar = box(0.84, 0.1, 0.56, DOG.band, 0.04); collar.position.set(0, 1.0, 0.02); bodyPivot.add(collar);
  const tri = new THREE.Shape([new THREE.Vector2(-0.42, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0, -0.46)]);
  const tg = new THREE.ShapeGeometry(tri); const pa = tg.attributes.position, uv = tg.attributes.uv;
  for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + 0.42) / 0.84, 1 + pa.getY(i) / 0.46);
  const band = mesh(tg, new THREE.MeshStandardMaterial({ map: bandTex, side: THREE.DoubleSide, roughness: 0.8 })); band.position.set(0, 1.0, 0.27); band.rotation.x = -0.12; bodyPivot.add(band);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.0, 0.2); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.0, 0.84, 0.84, 0.08), std(DOG.fur, { emissive: new THREE.Color(DOG.fur), emissiveIntensity: 0.1 })); head.position.set(0, 0.42, 0); headPivot.add(head);
  const faceTex = canvasTex(400, 336, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.84), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.425); headPivot.add(face);
  const muzzle = box(0.54, 0.3, 0.26, cream, 0.07); muzzle.position.set(0, 0.2, 0.53); headPivot.add(muzzle);
  const nose = box(0.2, 0.13, 0.08, DOG.nose, 0.04); nose.position.set(0, 0.31, 0.68); headPivot.add(nose);
  const mouthTex = canvasTex(160, 64, (g) => {
    g.strokeStyle = '#6a3a30'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(80, 6); g.lineTo(80, 24); g.stroke();
    g.beginPath(); g.arc(62, 24, 18, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.beginPath(); g.arc(98, 24, 18, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
  });
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), new THREE.MeshBasicMaterial({ map: mouthTex, transparent: true }));
  mouth.position.set(0, 0.17, 0.664); headPivot.add(mouth);
  const tongue = box(0.14, 0.22, 0.06, DOG.tongue, 0.03); tongue.position.set(0.05, 0.0, 0.62); headPivot.add(tongue);
  const mouthAnchor = new THREE.Object3D(); mouthAnchor.position.set(0, 0.06, 0.66); headPivot.add(mouthAnchor);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.5, 0.8, 0.02); headPivot.add(ep);
    const e = box(0.16, 0.5, 0.42, furDk, 0.06); e.position.set(sx * 0.04, -0.2, 0); ep.add(e);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, brow: 0 };
  return {
    root, bodyPivot, headPivot, mouthAnchor,
    // o: yaw/pitch/tilt, eyes(normal/happy/side), look, walk(0..1), speed, wag(0..1+), tongue, hop, lie, roll(0..1), kick, chew, brow, dropY
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.015;
      bodyPivot.scale.set(1 + br, 1 - br, 1 + br);
      const lie = o.lie || 0, roll = o.roll || 0, wk = o.walk || 0, hz = o.speed || 9;
      // 走路 / 趴下 / 翻肚皮蹬腿
      legs.forEach((l, i) => {
        const front = i < 2, ph = (i === 0 || i === 3) ? 0 : Math.PI;
        let a = wk * 0.55 * Math.sin(t * hz + ph);
        a = lerp(a, front ? -1.45 : 1.45, lie);
        if (roll > 0.5) a += (o.kick ?? 1) * 0.5 * Math.sin(t * 11 + i * 1.7) * roll;
        l.rotation.set(a, 0, roll > 0.5 ? (i % 2 ? 0.25 : -0.25) * roll : 0);
      });
      const hop = o.hop || 0;
      const jy = hop * Math.abs(Math.sin(t * Math.PI * 1.8)) * 0.32 + wk * 0.04 * Math.abs(Math.sin(t * hz));
      bodyPivot.position.y = -0.78 + jy + (o.dropY || 0) - 0.3 * lie;
      rollPiv.rotation.z = roll * Math.PI * 0.5 + (roll > 0.9 ? 0.12 * Math.sin(t * 4) : 0);
      rollPiv.position.y = 0.78 - 0.3 * roll;
      // 头: 扭头/歪头/啃东西甩头
      const chew = o.chew ? 0.35 * Math.sin(t * 14) : 0;
      headPivot.rotation.set((o.pitch || 0) + 0.04 * Math.sin(t * 1.9) + (o.chew ? 0.1 * Math.sin(t * 9) : 0) - lie * 0.15,
        (o.yaw || 0) + 0.1 * Math.sin(t * 1.2) + chew, (o.tilt || 0) + 0.07 * Math.sin(t * 1.7));
      // 耳朵: 一直轻轻晃 + 时不时甩一下
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2)) ** 16;
        ep.rotation.set(0.1 * Math.sin(t * 1.5 + i), 0, sx * (0.1 + 0.08 * Math.sin(t * 2.1 + i) + 0.4 * flick + 0.25 * hop * Math.abs(Math.sin(t * 5.6)) + (o.ears || 0)));
      });
      // 尾巴: 摇
      const wag = o.wag ?? 0.5;
      tailPiv.rotation.set(-0.45, 0, (0.25 + 0.5 * wag) * Math.sin(t * (6 + 14 * wag)));
      tongue.visible = !!o.tongue;
      tongue.scale.y = 1 + 0.15 * Math.sin(t * 9);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, brow: o.brow || 0 });
      st.open = 1;
      if (st.eyes === 'normal' && ((t + 0.7) % 2.9) < 0.12) st.open = Math.abs(((t + 0.7) % 2.9) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}
