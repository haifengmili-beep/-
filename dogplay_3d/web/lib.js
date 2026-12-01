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


// ------------------------------------------------------------------ 奶油杏色方块狗 (参考用户的 owner_dog_showcase: 大方头、白嘴套、粉舌头、垂耳、骨头花纹、粉色三角巾)
export const DOG = { fur: '#e8b27c', furDk: '#cf935b', ear: '#c98a52', paw: '#fbeeee', muzzle: '#fff8f2', nose: '#3a2228', tongue: '#ec5f80', scarf: '#f6b3cb', collar: '#6fa3e6' };

function drawDogFace(g, s) {
  const w = 512, h = 440; g.clearRect(0, 0, w, h);
  // 腮红
  g.fillStyle = 'rgba(240,110,140,0.55)';
  for (const x of [62, 382]) { g.beginPath(); g.roundRect(x, 262, 68, 30, 10); g.fill(); }
  for (const [ex, sx] of [[156, -1], [356, 1]]) {
    const ey = 178 + s.lookY * 8, lx = s.look * 10;
    // 眉毛点 (柴犬式小豆豆眉, 害怕时往里往上斜)
    g.save(); g.translate(ex + sx * 6, 92 - (s.eyes === 'scared' ? 8 : 0)); g.rotate(s.eyes === 'scared' ? sx * 0.45 : s.eyes === 'grr' ? -sx * 0.35 : 0);
    g.fillStyle = DOG.furDk; g.beginPath(); g.ellipse(0, 0, 26, 13, 0, 0, 7); g.fill(); g.restore();
    if (s.eyes === 'happy') {
      g.strokeStyle = '#21151b'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - 38, ey + 18); g.lineTo(ex, ey - 18); g.lineTo(ex + 38, ey + 18); g.stroke();
      continue;
    }
    const big = s.eyes === 'sparkle' ? 1.18 : s.eyes === 'scared' ? 0.8 : 1;
    let eh = 86 * big * s.open; const ew = 60 * big;
    if (eh < 10) { g.fillStyle = '#21151b'; g.fillRect(ex - ew / 2, ey - 5, ew, 10); continue; }
    g.fillStyle = '#21151b'; g.beginPath(); g.roundRect(ex - ew / 2 + lx, ey - eh / 2, ew, eh, 12); g.fill();
    if (s.open > 0.6) {
      g.fillStyle = '#ffffff';
      const hs = s.eyes === 'scared' ? 30 : 24;
      g.fillRect(ex - ew / 2 + 10 + lx, ey - eh / 2 + 10, hs, hs);
      g.fillRect(ex + 6 + lx, ey + eh / 2 - 24, 12, 12);
      if (s.eyes === 'sparkle') { g.fillRect(ex + 10 + lx, ey - eh / 2 + 12, 10, 10); }
    }
    if (s.eyes === 'scared' && s.tear > 0) {   // 泪珠
      g.fillStyle = 'rgba(120,190,255,0.95)'; const ty = ey + 50 + s.tear * 40;
      g.beginPath(); g.moveTo(ex + sx * 30, ty - 22); g.quadraticCurveTo(ex + sx * 30 + 16, ty, ex + sx * 30, ty + 10); g.quadraticCurveTo(ex + sx * 30 - 16, ty, ex + sx * 30, ty - 22); g.fill();
    }
  }
}
const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.fur; g.fillRect(0, 0, w, h);
  const r = rng(12), cols = ['#f08cb0', '#ffffff', '#6f9fe0', '#ffffff'];
  const bone = (x, y, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
    g.fillRect(-18, -5, 36, 10);
    for (const [bx, by] of [[-18, -6], [-18, 6], [18, -6], [18, 6]]) { g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); }
    g.restore();
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 44 + (gy % 2) * 40 + r() * 20, y = gy * 128 + 50 + r() * 30, a = (r() - 0.5) * 2.4;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, a, cols[(gx + gy * 2) % 4]);
  }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;
const scarfTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.scarf; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w / 2, h); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, w, 14);
  g.fillStyle = '#f4c43c'; g.beginPath(); g.moveTo(128, 150);       // 黄色小爱心
  g.bezierCurveTo(90, 120, 100, 80, 128, 100); g.bezierCurveTo(156, 80, 166, 120, 128, 150); g.fill();
});

export function makeDog() {
  const root = new THREE.Group();
  const fur = std('#ffffff', { map: boneTex }), plain = std(DOG.fur), earM = std(DOG.ear), pawM = std(DOG.paw);
  const headM = std(DOG.fur, { emissive: new THREE.Color(DOG.fur), emissiveIntensity: 0.1 });
  const hip = new THREE.Group(); hip.position.set(0, 0.53, -0.42); root.add(hip);
  const body = mesh(rbox(0.82, 0.6, 1.12, 0.08), fur); body.position.set(0, 0, 0.42); hip.add(body);
  const legs = [];
  for (const [sx, z] of [[-1, 0.76], [1, 0.76], [-1, 0.1], [1, 0.1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.24, -0.1, z); hip.add(piv);
    const l = mesh(rbox(0.22, 0.4, 0.24, 0.05), fur); l.position.y = -0.2; piv.add(l);
    const p = mesh(rbox(0.26, 0.1, 0.3, 0.04), pawM); p.position.set(0, -0.38, 0.02); piv.add(p);
    legs.push(piv);
  }
  // 项圈 + 粉色三角巾
  const collar = mesh(rbox(0.86, 0.1, 0.2, 0.04), std(DOG.collar)); collar.position.set(0, 0.2, 0.92); hip.add(collar);
  const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.62), new THREE.MeshStandardMaterial({ map: scarfTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }));
  scarf.position.set(0, -0.08, 1.0); scarf.rotation.x = 0.12; scarf.castShadow = true; hip.add(scarf);
  // 尾巴: 一节一节, 尖端白色
  const tailBase = new THREE.Group(); tailBase.position.set(0, 0.2, -0.12); hip.add(tailBase);
  const tail = []; { let p = tailBase;
    for (let i = 0; i < 6; i++) { const s = new THREE.Group(); s.position.y = i ? 0.12 : 0; const m = mesh(rbox(0.13 - i * 0.008, 0.15, 0.13 - i * 0.008, 0.04), i === 5 ? pawM : plain); m.position.y = 0.06; s.add(m); p.add(s); p = s; tail.push(s); } }
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.22, 0.92); hip.add(headPivot);
  const head = mesh(rbox(0.98, 0.85, 0.86, 0.1), headM); head.position.set(0, 0.4, 0.2); headPivot.add(head);
  const faceTex = canvasTex(512, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.81), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.634); headPivot.add(face);
  const muzzle = mesh(rbox(0.42, 0.2, 0.2, 0.06), std(DOG.muzzle)); muzzle.position.set(0, 0.24, 0.7); headPivot.add(muzzle);
  const nose = mesh(rbox(0.15, 0.09, 0.06, 0.03), std(DOG.nose, { roughness: 0.3 })); nose.position.set(0, 0.32, 0.81); headPivot.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, 0.16, 0.62); headPivot.add(jaw);
  const jawM = mesh(rbox(0.36, 0.08, 0.2, 0.03), std(DOG.muzzle)); jawM.position.set(0, -0.02, 0.1); jaw.add(jawM);
  const tongue = mesh(rbox(0.13, 0.04, 0.16, 0.02), std(DOG.tongue)); tongue.position.set(0, 0.0, 0.17); jaw.add(tongue);
  const tuft = mesh(rbox(0.08, 0.2, 0.08, 0.03), earM); tuft.position.set(0.05, 0.9, 0.25); tuft.rotation.z = -0.25; headPivot.add(tuft);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.5, 0.72, 0.22); headPivot.add(ep);
    const e = mesh(rbox(0.1, 0.48, 0.32, 0.04), earM); e.position.set(sx * 0.03, -0.2, 0); ep.add(e);
    ears.push(ep);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { open: 1, eyes: 'normal', look: 0, lookY: 0, tear: 0 };
  return {
    root, hip, headPivot, jaw, tongue, legs, tail, ears, muzzle, head,
    // o: yaw/pitch/tilt, eyes(normal/happy/sparkle/scared/grr), look, ears(0..1 贴后), earFlap, wag(速度), tailLean, bow(0..1 玩耍弓),
    //    crouch(0..1 缩起来), shiver, jaw(张嘴角), tongue(bool), hop, walk, wiggle(屁股左右晃), dropY, paddle(前爪扒拉)
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 3.1) * 0.02 + (o.pant ? 0.03 * Math.sin(t * 14) : 0);
      const bow = o.bow || 0, crouch = o.crouch || 0, shiver = o.shiver || 0;
      hip.scale.set(1 + br, 1 - br, 1);
      hip.rotation.set(bow * 0.42 - crouch * 0.08, 0, (o.wiggle || 0) * 0.16 * Math.sin(t * 9));
      const hop = (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * (o.hopHz || 1.6))) * 0.3;
      hip.position.set(shiver * 0.02 * Math.sin(t * 61) + (o.wiggle || 0) * 0.06 * Math.sin(t * 9), 0.53 + hop + (o.dropY || 0) - crouch * 0.2, -0.42);
      // 腿: 走路 / 玩耍弓前腿趴下 / 缩起 / 扒拉
      legs.forEach((l, i) => {
        const front = i < 2;
        let rx = (o.walk || 0) * 0.5 * Math.sin(t * 10 + (i === 0 || i === 3 ? 0 : Math.PI));
        if (front) { rx += -bow * 1.45; if (o.paddle) rx += -0.6 * o.paddle * Math.max(0, Math.sin(t * 12 + i * Math.PI)); }
        else rx += -bow * 0.42 + crouch * 0.25;
        l.rotation.set(rx, 0, 0);
        l.scale.y = front ? 1 - crouch * 0.35 : 1 - crouch * 0.45;
      });
      // 头
      headPivot.rotation.set((o.pitch || 0) - bow * 0.25 + 0.04 * Math.sin(t * 2.1) + (o.shake ? 0 : 0),
        (o.yaw || 0) + 0.1 * Math.sin(t * 1.2) + (o.shake || 0) * 0.35 * Math.sin(t * 22),
        (o.tilt || 0) + 0.07 * Math.sin(t * 1.7) + shiver * 0.03 * Math.sin(t * 47));
      // 垂耳: 一直轻轻甩, 时不时抖一下; 害怕时往后贴
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.9) + i * 2)) ** 14;
        const flap = (o.earFlap || 0) * Math.abs(Math.sin(t * 9 + i));
        ep.rotation.set(0.1 * Math.sin(t * 1.4 + i) + (o.ears || 0) * 0.9 + 0.25 * flick,
                        0, sx * (0.12 + 0.06 * Math.sin(t * 2 + i) + 0.35 * flick + 0.7 * flap - (o.ears || 0) * 0.15));
      });
      // 嘴 + 舌头
      jaw.rotation.x = (o.jaw ?? 0.12) + (o.chomp ? o.chomp * 0.25 * Math.max(0, Math.sin(t * 11)) : 0);
      tongue.visible = o.tongue ?? true; tongue.position.z = 0.17 + 0.03 * Math.sin(t * 6);
      // 尾巴: 摇 / 夹起来
      const lean = o.tailLean ?? -0.35, wag = o.wag ?? 1;
      tail.forEach((s, j) => {
        s.rotation.x = j === 0 ? lean : (lean < -1.5 ? 0.05 : -0.22);
        s.rotation.z = (j === 0 ? 1 : 0.35) * (wag > 0 ? 0.55 * Math.sin(t * (4 + wag * 10) - j * 0.5) * Math.min(1, wag) : 0.05 * Math.sin(t * 2));
      });
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, tear: o.tear ? (t * 1.2) % 1 : 0 });
      st.open = 1;
      if (st.eyes === 'normal' && (t % 3.1) < 0.12) st.open = Math.abs((t % 3.1) - 0.06) / 0.06;
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 主人: 粉色郁金香卫衣 + 牛仔裤 + 棕色齐肩发 (参考 owner_dog_showcase)
function drawOwnerFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(246,120,140,0.5)';
  for (const x of [56, 244]) { g.beginPath(); g.ellipse(x, 186, 26, 14, 0, 0, 7); g.fill(); }
  const e = s.expr;
  for (const [ex, sx] of [[96, -1], [204, 1]]) {
    const ey = 130;
    // 眉毛
    g.strokeStyle = '#5a3326'; g.lineWidth = 6; g.lineCap = 'round';
    const by = e === 'shock' ? 62 : 72, tilt = e === 'frown' ? -sx * 10 : e === 'sad' ? sx * 8 : 0;
    g.beginPath(); g.moveTo(ex - 22, by - tilt); g.quadraticCurveTo(ex, by - 8, ex + 22, by + tilt); g.stroke();
    if (s.blink || e === 'gentle') {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7;
      g.beginPath(); if (e === 'gentle') g.arc(ex, ey + 10, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 24, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      continue;
    }
    const k = e === 'shock' ? 1.15 : 1, lx = s.look * 5;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, 27 * k, 34 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4a3a'; g.beginPath(); g.ellipse(ex + lx, ey + 4, 21 * k, 28 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6, e === 'shock' ? 8 : 12, e === 'shock' ? 11 : 16, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex - 8 + lx, ey - 8, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 16, 4, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(ex, ey, 28 * k, 35 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(ex + sx * 24, ey - 24); g.lineTo(ex + sx * 36, ey - 34); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 28, ey - 14); g.lineTo(ex + sx * 40, ey - 18); g.stroke();
  }
  g.lineCap = 'round';
  if (e === 'shock') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 218, 12, 16, 0, 0, 7); g.fill(); }
  else if (e === 'frown') { g.strokeStyle = '#c8506a'; g.lineWidth = 7; g.beginPath(); g.arc(150, 228, 18, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
  else if (e === 'sad') { g.strokeStyle = '#c8506a'; g.lineWidth = 6; g.beginPath(); g.moveTo(134, 216); g.lineTo(166, 216); g.stroke(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, 196, e === 'gentle' ? 24 : 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
const tulipTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f7a9c4'; g.fillRect(0, 0, w, h);
  const r = rng(21), cols = ['#ffffff', '#f6c945', '#6f9fe0', '#ffffff', '#f37a9a'];
  for (let i = 0; i < 9; i++) {
    const x = (i % 3) * 86 + 30 + r() * 20, y = Math.floor(i / 3) * 86 + 30 + r() * 20;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      g.strokeStyle = '#6ab86f'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + dx, y + dy + 8); g.lineTo(x + dx, y + dy + 30); g.stroke();
      g.fillStyle = '#6ab86f'; g.beginPath(); g.ellipse(x + dx + 6, y + dy + 22, 7, 3, -0.6, 0, 7); g.fill();
      g.fillStyle = cols[i % 5]; g.beginPath(); g.moveTo(x + dx - 10, y + dy - 8); g.lineTo(x + dx - 5, y + dy); g.lineTo(x + dx, y + dy - 9);
      g.lineTo(x + dx + 5, y + dy); g.lineTo(x + dx + 10, y + dy - 8); g.lineTo(x + dx + 10, y + dy + 4); g.quadraticCurveTo(x + dx, y + dy + 14, x + dx - 10, y + dy + 4); g.fill();
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 26; i++) g.fillRect(r() * w, r() * h, 3, 3);
});
tulipTex.wrapS = tulipTex.wrapT = THREE.RepeatWrapping;

export function makeOwner() {
  const root = new THREE.Group(), lower = new THREE.Group(); root.add(lower);
  const hood = std('#ffffff', { map: tulipTex }), hoodDk = std('#ec6f98'), cuff = std('#fbe3ea'), jean = std('#7fa6db'), jeanDk = std('#6b93c9');
  const skin = std('#f7d3bd'), hair = std('#5e3320'), hairHi = std('#7a4428'), shoe = std('#ffffff'), sole = std('#f28aa8');
  const legs = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.2, 1.18, 0); root.add(piv);
    const l = mesh(rbox(0.32, 1.02, 0.34, 0.06), jean); l.position.y = -0.51; piv.add(l);
    const c = mesh(rbox(0.34, 0.12, 0.36, 0.04), jeanDk); c.position.y = -0.98; piv.add(c);
    const s1 = mesh(rbox(0.34, 0.14, 0.44, 0.05), shoe); s1.position.set(0, -1.08, 0.05); piv.add(s1);
    const s2 = mesh(rbox(0.36, 0.05, 0.46, 0.02), sole); s2.position.set(0, -1.16, 0.05); piv.add(s2);
    legs.push(piv);
  }
  const upper = new THREE.Group(); upper.position.y = 1.18; root.add(upper);   // 腰以上 (可弯腰)
  const torso = mesh(rbox(0.96, 0.9, 0.52, 0.1), hood); torso.position.y = 0.5; upper.add(torso);
  const hem = mesh(rbox(1.0, 0.13, 0.56, 0.05), cuff); hem.position.y = 0.04; upper.add(hem);
  const pocket = mesh(rbox(0.5, 0.18, 0.04, 0.03), hoodDk); pocket.position.set(0, 0.3, 0.27); upper.add(pocket);
  for (const sx of [-1, 1]) {
    const s_ = mesh(rbox(0.04, 0.28, 0.03, 0.01), cuff); s_.position.set(sx * 0.12, 0.78, 0.275); upper.add(s_);
    const tp = mesh(rbox(0.06, 0.06, 0.04, 0.02), std('#6f9fe0')); tp.position.set(sx * 0.12, 0.62, 0.28); upper.add(tp);
  }
  const hoodBack = mesh(rbox(0.7, 0.3, 0.2, 0.08), hood); hoodBack.position.set(0, 0.95, -0.22); upper.add(hoodBack);
  const neck = mesh(rbox(0.2, 0.14, 0.18, 0.04), skin); neck.position.y = 0.98; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.62, 0.86, 0); upper.add(piv);
    const sl = mesh(rbox(0.28, 0.8, 0.3, 0.08), hood); sl.position.y = -0.36; piv.add(sl);
    const cf = mesh(rbox(0.3, 0.12, 0.32, 0.04), cuff); cf.position.y = -0.8; piv.add(cf);
    const hnd = mesh(rbox(0.2, 0.18, 0.22, 0.06), skin); hnd.position.y = -0.94; piv.add(hnd);
    arms.push({ piv, hnd });
  }
  const headG = new THREE.Group(); headG.position.y = 1.04; upper.add(headG);
  const h = mesh(rbox(0.9, 0.84, 0.8, 0.1), skin); h.position.y = 0.44; headG.add(h);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.76), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.405); headG.add(face);
  const top = mesh(rbox(1.0, 0.26, 0.9, 0.1), hair); top.position.y = 0.9; headG.add(top);
  for (let i = 0; i < 4; i++) { const b = mesh(rbox(0.25, 0.22 + (i % 2) * 0.06, 0.1, 0.04), i === 1 ? hairHi : hair); b.position.set(-0.34 + i * 0.23, 0.76 - (i % 2) * 0.03, 0.42); headG.add(b); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = mesh(rbox(0.16, 1.0, 0.7, 0.06), hair); s_.position.set(sx * 0.52, 0.36, -0.02); headG.add(s_); side.push(s_); }
  const back = mesh(rbox(1.0, 1.0, 0.2, 0.08), hair); back.position.set(0, 0.36, -0.42); headG.add(back);
  const clip = mesh(rbox(0.16, 0.06, 0.06, 0.02), std('#ffffff')); clip.position.set(-0.3, 1.04, 0.2); clip.rotation.z = 0.3; headG.add(clip);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, expr: 'smile', look: 0 };
  return {
    root, arms, headG, upper, legs,
    // o: armL/armR [x,z] 肩膀转角, bend 弯腰, expr(smile/shock/frown/sad/gentle), headYaw, headPitch, legL/legR, wobble
    update(t, o = {}) {
      root.visible = true;
      upper.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      upper.rotation.set((o.bend || 0) + 0.02 * Math.sin(t * 2.4), 0, (o.wobble || 0) * Math.sin(t * 8));
      st.expr = o.expr || 'smile'; st.blink = (t % 2.9) < 0.12 && st.expr !== 'shock'; st.look = o.look ?? 0.5 * Math.sin(t * 0.7);
      drawOwnerFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const [lx, lz] = o.armL || [0.02 * Math.sin(t * 2.4), -0.08], [rx, rz] = o.armR || [-0.02 * Math.sin(t * 2.4), 0.08];
      arms[0].piv.rotation.set(lx, 0, lz); arms[1].piv.rotation.set(rx, 0, rz);
      legs[0].rotation.set(o.legL || 0, 0, 0); legs[1].rotation.set(o.legR || 0, 0, 0);
      headG.rotation.set(o.headPitch || 0, o.headYaw ?? 0.12 * Math.sin(t * 0.8), 0.05 * Math.sin(t * 1.1));
      side.forEach((s_, i) => { s_.rotation.z = 0.03 * Math.sin(t * 1.5 + i); });
      back.rotation.x = 0.03 * Math.sin(t * 1.7);
    },
  };
}
