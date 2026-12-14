// 共享工具 + 3D 方块狗狗 (焦糖色、骨头花纹、紫色三角巾) + 双马尾女生 (星星卫衣 + 短裤)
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

// ------------------------------------------------------------------ 方块狗狗
export const DOG = { head: '#eebd8a', body: '#eebd8a', ear: '#d6965a', snout: '#fbe8d4', nose: '#3a1f22', tongue: '#ea6680',
  paw: '#f8e6d6', tail: '#e6b07a', tip: '#fbe8d4', collar: '#f6c94a', bandana: '#9b7cc9', spot: '#cf9358', brow: '#9a5f36' };

// 身体花纹: 骨头 (白/紫/黄)
const boneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = DOG.body; g.fillRect(0, 0, w, h);
  const r = rng(12), cols = ['#ffffff', '#a688d6', '#f6c94a', '#ffffff'];
  const bone = (x, y, s, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.fillStyle = 'rgba(120,70,40,0.25)'; g.translate(1.5, 1.5); drawB(); g.translate(-1.5, -1.5);
    g.fillStyle = c; drawB(); g.restore();
    function drawB() { g.fillRect(-14, -4, 28, 8); for (const [bx, by] of [[-14, -5], [-14, 5], [14, -5], [14, 5]]) { g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); } }
  };
  for (let gy = 0; gy < 2; gy++) for (let gx = 0; gx < 2; gx++) {
    const x = gx * 128 + 40 + (gy % 2) * 40 + r() * 20, y = gy * 128 + 40 + r() * 40, a = (r() - 0.5) * 2.4;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) bone(x + dx, y + dy, 1.5, a, cols[(gx + gy * 2) % 4]);
  }
});
boneTex.wrapS = boneTex.wrapT = THREE.RepeatWrapping;

// 狗狗脸: 方眼睛 (多种眼神) + 眉毛斑点 + 腮红 + 额头小斑点
export function drawDogFace(g, s) {
  const w = 520, h = 440; g.clearRect(0, 0, w, h);
  g.fillStyle = DOG.spot;
  for (const [x, y, r] of [[96, 46, 18], [150, 30, 12], [430, 54, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(240,110,130,0.6)';
  for (const x of [40, 412]) { g.beginPath(); g.roundRect(x, 262, 68, 30, 10); g.fill(); }
  for (const [ex, sx] of [[150, -1], [370, 1]]) {
    const ey = 180;
    // 眉毛 (眉毛内侧抬起 = 狗狗眼; 皱眉 = 凶)
    g.save(); g.translate(ex + sx * -4, 84 - s.brow * 26 + (s.frown || 0) * 14); g.rotate(sx * 0.42 * s.brow - sx * 0.35 * (s.frown || 0));
    g.fillStyle = DOG.brow; g.beginPath(); g.roundRect(-40, -11, 80, 22, 11); g.fill(); g.restore();
    const lx = s.look * 16, ly = s.lookY * 10;
    if (s.eyes === 'happy') {
      g.strokeStyle = '#1b1218'; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ex - 46, ey + 26); g.lineTo(ex, ey - 20); g.lineTo(ex + 46, ey + 26); g.stroke();
      continue;
    }
    if (s.eyes === 'whale') {   // 鲸鱼眼: 眼白露出来, 黑眼珠挤到一边
      const ew = 128, eh = 122;
      g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1218'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(ex - ew / 2, ey - eh / 2, ew, eh, 26); g.fill(); g.stroke();
      const px = ex + s.look * 30;
      g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(px - 34, ey - 34, 68, 78, 14); g.fill();
      g.fillStyle = '#fff'; g.fillRect(px - 22, ey - 24, 20, 20);
      continue;
    }
    const big = s.eyes === 'puppy' ? 1.16 : 1;
    const ew = 104 * big, eh = 124 * big, top0 = ey - eh / 2;
    let lid = clamp(s.lid);
    if (s.eyes === 'soft') lid = Math.max(lid, 0.55);
    const top = top0 + eh * lid, vh = eh * (1 - lid);
    if (vh < 12) { g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(ex - ew / 2, ey + eh / 2 - 16, ew, 14, 7); g.fill(); continue; }
    g.fillStyle = '#1b1218'; g.beginPath(); g.roundRect(ex - ew / 2, top, ew, vh, Math.min(18, vh / 2)); g.fill();
    if (lid > 0.05) { g.fillStyle = '#b97a48'; g.fillRect(ex - ew / 2 - 4, top - 4, ew + 8, 12); }   // 眼皮
    g.save(); g.beginPath(); g.rect(ex - ew / 2, top, ew, vh); g.clip();
    const hx = ex - ew * 0.3 + lx, hy = top0 + 22 + ly;
    g.fillStyle = '#ffffff';
    if (vh > 40) {
      g.fillRect(hx, Math.max(hy, top + 8), 38 * big, 38 * big);
      g.fillRect(hx + 52 * big, top0 + 82 * big + ly, 20 * big, 20 * big);
    } else g.fillRect(ex - 20 + lx, top + 6, 26, Math.max(6, vh - 14));
    if (s.eyes === 'puppy') {   // 水汪汪: 底部一条反光 + 闪光
      g.globalAlpha = 0.55; g.fillRect(ex - ew / 2 + 12, top0 + eh - 30, ew - 24, 12); g.globalAlpha = 1;
      g.globalAlpha = s.shine; g.fillRect(hx + 60, top0 + 16, 12, 12); g.globalAlpha = 1;
    }
    g.restore();
  }
  if (s.sweat) {   // 汗珠
    g.fillStyle = '#8fd0ff'; g.beginPath(); g.moveTo(476, 40 + s.sweat * 30); g.quadraticCurveTo(500, 86 + s.sweat * 30, 476, 96 + s.sweat * 30);
    g.quadraticCurveTo(452, 86 + s.sweat * 30, 476, 40 + s.sweat * 30); g.fill();
  }
}

function makeChain(n, segLen, w, mat, tipMat) {
  const root = new THREE.Group(); let p = root; const segs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.position.y = i === 0 ? 0 : segLen;
    const ww = w * (1 - i * 0.04);
    const m = mesh(rbox(ww, segLen + 0.04, ww, 0.05), i === n - 1 ? tipMat : mat); m.position.y = segLen / 2;
    s.add(m); p.add(s); p = s; segs.push(s);
  }
  return { root, segs };
}

export function makeDog() {
  const root = new THREE.Group();
  const bodyMat = std('#ffffff', { map: boneTex });
  const headMat = std(DOG.head, { emissive: new THREE.Color(DOG.head), emissiveIntensity: 0.1 });
  const earMat = std(DOG.ear), pawMat = std(DOG.paw), legMat = std(DOG.head);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);
  const body = mesh(rbox(0.98, 0.74, 1.4, 0.1), bodyMat); body.position.set(0, 0.78, -0.15); bodyPivot.add(body);
  const legs = [];
  for (const [x, z] of [[-0.3, 0.38], [0.3, 0.38], [-0.3, -0.68], [0.3, -0.68]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.5, z); bodyPivot.add(piv);
    const l = mesh(rbox(0.26, 0.4, 0.28, 0.06), legMat); l.position.y = -0.2; piv.add(l);
    const p = mesh(rbox(0.3, 0.13, 0.34, 0.05), pawMat); p.position.set(0, -0.44, 0.03); piv.add(p);
    legs.push(piv);
  }
  // 项圈 + 紫色三角巾 (有爱心)
  const collar = mesh(rbox(1.0, 0.1, 0.62, 0.04), std(DOG.collar)); collar.position.set(0, 1.0, 0.42); bodyPivot.add(collar);
  const bTex = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = DOG.bandana; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.5)'; for (const [x, y] of [[60, 40], [200, 50], [120, 120]]) { g.font = '28px sans-serif'; g.fillText('★', x, y); }
    g.fillStyle = '#6f4fa6'; g.beginPath(); g.moveTo(128, 120); g.bezierCurveTo(80, 90, 96, 50, 128, 72); g.bezierCurveTo(160, 50, 176, 90, 128, 120); g.fill();
  });
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.5, 0], 3));
  triGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); triGeo.computeVertexNormals();
  const bandana = mesh(triGeo, std('#ffffff', { map: bTex, side: THREE.DoubleSide }));
  bandana.position.set(0, 0.98, 0.6); bandana.rotation.x = -0.12; bodyPivot.add(bandana);
  // 尾巴
  const tailBase = new THREE.Group(); tailBase.position.set(0, 1.05, -0.8); bodyPivot.add(tailBase);
  const tail = makeChain(6, 0.13, 0.15, std(DOG.tail), std(DOG.tip)); tailBase.add(tail.root);
  // 头
  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.0, 0.45); bodyPivot.add(headPivot);
  const head = mesh(rbox(1.16, 1.0, 1.0, 0.12), headMat); head.position.set(0, 0.36, 0.22); headPivot.add(head);
  const faceTex = canvasTex(520, 440, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.914), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.726); headPivot.add(face);
  const snout = mesh(rbox(0.52, 0.32, 0.34, 0.1), std(DOG.snout)); snout.position.set(0, 0.12, 0.86); headPivot.add(snout);
  const nose = mesh(rbox(0.22, 0.13, 0.12, 0.05), std(DOG.nose, { roughness: 0.3 })); nose.position.set(0, 0.25, 1.01); headPivot.add(nose);
  const mouthL = mesh(rbox(0.2, 0.03, 0.02, 0.01), std('#a0605a')); mouthL.position.set(0, 0.03, 1.03); headPivot.add(mouthL);
  const tongue = mesh(rbox(0.14, 0.2, 0.05, 0.04), std(DOG.tongue)); tongue.position.set(0.04, -0.06, 1.0); headPivot.add(tongue);
  const tuft = new THREE.Group(); tuft.position.set(0.12, 0.86, 0.3); headPivot.add(tuft);   // 头顶小揪揪
  { const a = mesh(rbox(0.14, 0.3, 0.14, 0.05), std(DOG.tail)); a.position.y = 0.15; tuft.add(a);
    const b = mesh(rbox(0.18, 0.06, 0.18, 0.02), std(DOG.collar)); b.position.y = 0.07; tuft.add(b); }
  const ears = [];
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.6, 0.78, 0.3); headPivot.add(ep);
    const e = mesh(rbox(0.1, 0.58, 0.46, 0.05), earMat); e.position.set(sx * 0.03, -0.26, 0); ep.add(e);
    ears.push(ep);
  }
  const st = { eyes: 'normal', look: 0, lookY: 0, brow: 0, frown: 0, lid: 0, shine: 0, sweat: 0 };
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {
    root, bodyPivot, headPivot, legs, faceTex, st,
    // o: yaw/pitch/tilt, eyes, look, lookY, brow, frown, lid, ears(0..1 往后贴), tongue, wag, tailDown, lie, paw, hop, dropY, walk, sweat
    update(t, o = {}) {
      root.visible = true;
      const br = Math.sin(t * 2.6) * 0.016;
      body.scale.set(1 + br, 1 - br, 1 + br);
      headPivot.rotation.set((o.pitch || 0) + 0.035 * Math.sin(t * 1.9), (o.yaw || 0) + 0.08 * Math.sin(t * 1.1), (o.tilt || 0) + 0.06 * Math.sin(t * 1.6));
      ears.forEach((ep, i) => {
        const sx = i ? 1 : -1, back_ = o.ears || 0;
        const flick = Math.max(0, Math.sin(t * (i ? 2.3 : 1.8) + i * 2)) ** 16;
        ep.rotation.set(0.1 * Math.sin(t * 1.4 + i) + 0.7 * back_, 0, sx * (0.18 + 0.12 * Math.sin(t * 2.1 + i) + 0.35 * flick - 0.1 * back_) + (o.hop ? sx * 0.3 * Math.abs(Math.sin(t * 5)) : 0));
      });
      const lie = o.lie || 0;
      bodyPivot.position.y = -0.38 * lie + (o.hop || 0) * Math.abs(Math.sin(t * Math.PI * 1.6)) * 0.35 + (o.dropY || 0);
      legs.forEach((l, i) => {
        const front = i < 2;
        l.rotation.x = (front ? -1.45 : 1.45) * lie + (o.walk || 0) * 0.5 * Math.sin(t * 9 + (i % 2 ? Math.PI : 0) + (front ? 0 : Math.PI));
        if (i === 1 && o.paw) l.rotation.x -= o.paw;
      });
      // 尾巴: wag 越大摇得越快越猛; tailDown 夹尾巴
      const wag = o.wag ?? 0.4, down = o.tailDown || 0;
      tail.root.rotation.set(lerp(-0.45, -2.3, down), 0, (0.2 + 0.35 * Math.min(wag, 1.5)) * Math.sin(t * (3 + 9 * wag)) * (1 - 0.7 * down));
      tail.segs.forEach((s, j) => { s.rotation.x = j > 0 ? lerp(-0.2, 0.05, down) : 0; s.rotation.z = 0.1 * wag * Math.sin(t * (3 + 9 * wag) - j * 0.6); });
      tongue.visible = !!o.tongue; tongue.scale.y = 1 + 0.15 * Math.sin(t * 12);
      Object.assign(st, { eyes: o.eyes || 'normal', look: o.look || 0, lookY: o.lookY || 0, brow: o.brow || 0, frown: o.frown || 0,
        lid: o.lid || 0, shine: (t % 1.2) < 0.6 ? 1 : 0.3, sweat: o.sweat ? (t * 0.8) % 1 : 0 });
      if ((st.eyes === 'normal' || st.eyes === 'puppy') && !o.noBlink && (t % 3.1) < 0.14) st.lid = Math.max(st.lid, 1 - Math.abs((t % 3.1) - 0.07) / 0.07);
      drawDogFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ 女生: 双马尾 + 小白花 + 星星卫衣 + 短裤
function drawGirlFace(g, s) {
  const w = 300, h = 280; g.clearRect(0, 0, w, h);
  g.fillStyle = `rgba(246,128,150,${s.mood === 'melt' ? 0.75 : 0.5})`;
  for (const x of [52, 248]) { g.beginPath(); g.ellipse(x, 190, s.mood === 'melt' ? 34 : 28, 14, 0, 0, 7); g.fill(); }
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    const ey = 140;
    if (s.blink || s.mood === 'melt') {
      g.strokeStyle = '#3a2230'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
      if (s.mood === 'melt') g.arc(ex, ey + 10, 24, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(ex, ey - 6, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke(); continue;
    }
    const k = s.mood === 'shock' ? 1.15 : 1, lx = s.look * 6;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30 * k, 36 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#7a4632'; g.beginPath(); g.ellipse(ex + lx, ey + 4 + s.lookY * 6, 23 * k, 30 * k, 0, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex + lx, ey + 6 + s.lookY * 6, s.mood === 'shock' ? 9 : 13, s.mood === 'shock' ? 12 : 18, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex - 8 + lx, ey - 8 + s.lookY * 6, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(ex + 9 + lx, ey + 16 + s.lookY * 6, 4, 0, 7); g.fill();
    g.strokeStyle = '#2b1820'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 31 * k, 37 * k, 0, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex + sx * 26, ey - 26); g.lineTo(ex + sx * 40, ey - 38); g.stroke();
    g.beginPath(); g.moveTo(ex + sx * 30, ey - 16); g.lineTo(ex + sx * 44, ey - 22); g.stroke();
  }
  g.strokeStyle = '#4a2a22'; g.lineWidth = 6; g.lineCap = 'round';
  for (const [ex, sx] of [[95, -1], [205, 1]]) {
    g.beginPath();
    if (s.mood === 'angry') { g.moveTo(ex + sx * 24, 70); g.lineTo(ex - sx * 20, 88); }
    else { const y = s.mood === 'shock' ? 62 : 78; g.moveTo(ex - 22, y + 6); g.quadraticCurveTo(ex, y - 6, ex + 22, y + 6); }
    g.stroke();
  }
  if (s.mood === 'shock') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 222, 13, 17, 0, 0, 7); g.fill(); }
  else if (s.mood === 'angry') { g.fillStyle = '#c8506a'; g.beginPath(); g.ellipse(150, 218, 14, 9, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d2556f'; g.lineWidth = 7; g.beginPath(); g.arc(150, s.mood === 'melt' ? 200 : 204, s.mood === 'melt' ? 24 : 18, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
}

const starTexCloth = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b9a1e8'; g.fillRect(0, 0, w, h);
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } g.fill(); };
  const r = rng(4);
  for (let i = 0; i < 9; i++) { const x = (i % 3) * 85 + 30 + r() * 20, y = Math.floor(i / 3) * 85 + 30 + r() * 20; star(x, y, 15, i % 2 ? '#f6c94a' : '#ffffff'); }
});
starTexCloth.wrapS = starTexCloth.wrapT = THREE.RepeatWrapping;

export function makeGirl() {
  const root = new THREE.Group();
  const shirt = std('#ffffff', { map: starTexCloth }), cream = std('#f4e2d6'), skin = std('#f7d3bd'), hair = std('#3b2024'), hairHi = std('#53302f');
  const white = std('#fbf7f4'), yellow = std('#f6c94a'), sole = std('#8fc3ea');
  // 腿: 大腿 / 膝盖 / 小腿 + 白袜黄边 + 白鞋
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.16, 0.86, 0); root.add(hip);
    const th = box(0.2, 0.44, 0.22, skin, 0.06); th.position.y = -0.21; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -0.43; hip.add(knee);
    const calf = box(0.19, 0.2, 0.21, skin, 0.05); calf.position.y = -0.08; knee.add(calf);
    const sock = box(0.22, 0.22, 0.24, white, 0.05); sock.position.y = -0.27; knee.add(sock);
    const band = box(0.23, 0.04, 0.25, yellow, 0.015); band.position.y = -0.16; knee.add(band);
    const shoe = box(0.26, 0.12, 0.36, white, 0.05); shoe.position.set(0, -0.37, 0.05); knee.add(shoe);
    const so = box(0.27, 0.03, 0.37, sole, 0.01); so.position.set(0, -0.43, 0.05); knee.add(so);
    legs.push({ hip, knee });
  }
  const shorts = box(0.6, 0.3, 0.44, cream, 0.08); shorts.position.y = 0.94; root.add(shorts);
  const hem = box(0.82, 0.1, 0.5, cream, 0.04); hem.position.y = 1.12; root.add(hem);
  const torso = box(0.8, 0.66, 0.48, shirt, 0.12); torso.position.y = 1.48; root.add(torso);
  const collarB = box(0.4, 0.05, 0.06, cream, 0.02); collarB.position.set(0, 1.8, 0.22); root.add(collarB);
  const neck = box(0.18, 0.12, 0.16, skin, 0.04); neck.position.y = 1.86; root.add(neck);
  const arms = [], hands = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.5, 1.72, 0); root.add(piv);
    const sl = box(0.21, 0.58, 0.23, shirt, 0.08); sl.position.y = -0.28; piv.add(sl);
    const cf = box(0.22, 0.08, 0.24, cream, 0.03); cf.position.y = -0.6; piv.add(cf);
    const hnd = box(0.16, 0.16, 0.18, skin, 0.06); hnd.position.y = -0.72; piv.add(hnd);
    const anchor = new THREE.Group(); anchor.position.y = -0.78; piv.add(anchor);
    arms.push(piv); hands.push(anchor);
  }
  const headG = new THREE.Group(); headG.position.y = 1.9; root.add(headG);
  const hd = box(0.9, 0.84, 0.8, skin, 0.1); hd.position.y = 0.42; headG.add(hd);
  const faceTex = canvasTex(300, 280, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.78), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.38, 0.405); headG.add(face);
  const top = box(1.0, 0.24, 0.9, hair, 0.1); top.position.y = 0.88; headG.add(top);
  for (let i = 0; i < 5; i++) { const b = box(0.18, 0.2 + (i % 2) * 0.05, 0.1, i % 2 ? hairHi : hair, 0.04); b.position.set(-0.36 + i * 0.18, 0.74 - (i % 2) * 0.025, 0.42); headG.add(b); }
  const side = [];
  for (const sx of [-1, 1]) { const s_ = box(0.1, 0.62, 0.12, hair, 0.04); s_.position.set(sx * 0.46, 0.48, 0.34); headG.add(s_); side.push(s_);
    const sb = box(0.12, 0.8, 0.7, hair, 0.05); sb.position.set(sx * 0.47, 0.52, -0.1); headG.add(sb); }
  const backH = box(0.96, 0.7, 0.14, hair, 0.06); backH.position.set(0, 0.5, -0.4); headG.add(backH);
  // 双马尾 (会甩)
  const tails = [];
  for (const sx of [-1, 1]) {
    const tp = new THREE.Group(); tp.position.set(sx * 0.5, 0.82, -0.25); headG.add(tp);
    const tie = box(0.14, 0.14, 0.14, yellow, 0.04); tp.add(tie);
    const a = box(0.24, 0.3, 0.24, hair, 0.08); a.position.set(sx * 0.16, -0.08, 0); tp.add(a);
    const b = box(0.2, 0.34, 0.2, hairHi, 0.08); b.position.set(sx * 0.24, -0.38, 0); tp.add(b);
    const c = box(0.15, 0.24, 0.15, hair, 0.06); c.position.set(sx * 0.26, -0.64, 0); tp.add(c);
    tails.push(tp);
  }
  // 小白花发卡
  const flower = new THREE.Group(); flower.position.set(0.36, 0.86, 0.36); headG.add(flower);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.06, 10, 8), white); const a = i * Math.PI * 2 / 5; p.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0); p.scale.z = 0.5; flower.add(p); }
  { const c = mesh(new THREE.SphereGeometry(0.04, 10, 8), yellow); c.position.z = 0.02; flower.add(c); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, mood: 'smile', look: 0, lookY: 0 };
  return {
    root, hands, headG,
    // o: mood (smile/melt/shock/angry), look, lookY, headYaw, headPitch, armL/armR: [x,z], sit, bob
    update(t, o = {}) {
      root.visible = true;
      torso.scale.set(1, 1 + 0.01 * Math.sin(t * 2.4), 1);
      st.mood = o.mood || 'smile'; st.blink = (t % 2.9) < 0.12; st.look = o.look ?? 0.4 * Math.sin(t * 0.7); st.lookY = o.lookY || 0;
      drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const aL = o.armL || [0, -0.1 - 0.03 * Math.sin(t * 2.4)], aR = o.armR || [0, 0.1 + 0.03 * Math.sin(t * 2.4)];
      arms[0].rotation.set(aL[0], 0, aL[1]); arms[1].rotation.set(aR[0], 0, aR[1]);
      headG.rotation.set((o.headPitch || 0) + 0.03 * Math.sin(t * 1.3), o.headYaw ?? 0.12 * Math.sin(t * 0.8), (o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      flower.rotation.z = 0.15 * Math.sin(t * 3);
      tails.forEach((tp, i) => { tp.rotation.set(0.15 * Math.sin(t * 2.2 + i), 0, (i ? 1 : -1) * (0.12 + 0.12 * Math.sin(t * 3.1 + i * 1.3)) + (o.swing || 0) * Math.sin(t * 9)); });
      side.forEach((s_, i) => { s_.rotation.z = 0.04 * Math.sin(t * 1.5 + i); });
      const sit = o.sit || 0;
      legs.forEach(({ hip, knee }, i) => { hip.rotation.x = -1.55 * sit + (o.walk || 0) * 0.5 * Math.sin(t * 8 + i * Math.PI); knee.rotation.x = o.knee ?? 1.55 * sit; });
    },
  };
}
