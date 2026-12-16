// 横屏 3D《狗狗为什么转几圈才趴下》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeOwner, makeVet } from './lib.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.shots.map(([t0, name, beats], i) => ({ t0, name, beats, t1: i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur }));
const shotStart = n => SHOTS.find(s => s.name === n).t0;
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';

// 口播字幕 / 章节都来自 timeline.json (timing.py 由 script.json 生成, 一句口播对应一个镜头)
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const BANNERS = TL.chapters;

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 (粉墙 + 焦糖地板 + 窗外小城 + 狗窝 + 蓝地毯)
const room = new THREE.Group(); scene.add(room);
const windowTex = canvasTex(512, 384, () => {});
const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 5);
  const floor = mesh(new THREE.PlaneGeometry(26, 26), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(26, 10), std('#f0a3c0'), false, true); backW.position.set(0, 5, -4); room.add(backW);
  const skirting = box(26, 0.25, 0.08, '#fff3f7', 0.02); skirting.position.set(0, 0.12, -3.95); room.add(skirting);
  const leftW = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-7.5, 5, 3); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(7.5, 5, 3); room.add(rightW);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.1), new THREE.MeshBasicMaterial({ map: windowTex })); glass.position.set(2.6, 3.0, -3.98); room.add(glass);
  for (const [w, h, x, y] of [[3.3, 0.16, 2.6, 4.1], [3.3, 0.16, 2.6, 1.9], [0.16, 2.3, 0.95, 3.0], [0.16, 2.3, 4.25, 3.0], [0.1, 2.1, 2.6, 3.0]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.92); room.add(f);
  }
  for (const sx of [-1, 1]) { const c = box(0.7, 2.7, 0.12, '#fbd1df', 0.05); c.position.set(2.6 + sx * 1.95, 2.95, -3.82); room.add(c); curtains.push(c); }
  const rod = box(4.6, 0.08, 0.08, '#c98bb0', 0.03); rod.position.set(2.6, 4.35, -3.8); room.add(rod);
  // 沙发 + 书架 + 绿植 + 墙上爪印画
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-4.4, 0.45, -3.0); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-4.4, 1.2, -3.5); room.add(sr);
  for (const x of [-5.95, -2.85]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -3.0); room.add(a); }
  for (const x of [-5.1, -3.7]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.9); room.add(c); }
  const shelf = box(1.6, 0.12, 0.5, '#fff3f7', 0.03); shelf.position.set(-1.2, 2.9, -3.75); room.add(shelf);
  ['#7fb6ec', '#f6cf78', '#89cfa6', '#f07a9a', '#bba3ea'].forEach((c, i) => { const b = box(0.18, 0.5 - (i % 2) * 0.1, 0.36, c, 0.02); b.position.set(-1.8 + i * 0.22, 3.2 - (i % 2) * 0.05, -3.72); room.add(b); });
  const frameTex = canvasTex(256, 256, (g) => { g.fillStyle = '#fff6e8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f07a9a';
    g.beginPath(); g.ellipse(128, 150, 44, 36, 0, 0, 7); g.fill(); for (const [x, y] of [[74, 96], [108, 70], [148, 70], [182, 96]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); } });
  const fr = box(1.0, 1.0, 0.08, '#c98bb0', 0.03); fr.position.set(-1.2, 4.2, -3.92); room.add(fr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), new THREE.MeshStandardMaterial({ map: frameTex })); pic.position.set(-1.2, 4.2, -3.87); room.add(pic);
  const pot = box(0.6, 0.6, 0.6, '#ec8a74', 0.06); pot.position.set(5.6, 0.3, -3.0); room.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.14, 0.95, 0.14, '#5aae73', 0.04); l.position.set(5.45 + i * 0.05, 1.0, -3.0); l.rotation.z = -0.7 + i * 0.23; room.add(l); }
  // 蓝色圆地毯 (奶油色描边)
  const rugB = mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.03, 64), std('#f1dcb0'), false, true); rugB.scale.z = 0.7; rugB.position.set(0, 0.015, 0.3); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.04, 64), std('#a9cbe6'), false, true); rug.scale.z = 0.7; rug.position.set(0, 0.025, 0.3); room.add(rug);
}
// 狗窝: 软垫 + 一圈靠枕
const dogBed = new THREE.Group(); room.add(dogBed);
{
  const base = mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.16, 40), std('#f6c2d3')); base.position.y = 0.1; dogBed.add(base);
  const rim = mesh(new THREE.TorusGeometry(1.15, 0.24, 14, 40), std('#f07a9a')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; dogBed.add(rim);
  const pad = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 40), std('#cfe3f6')); pad.position.y = 0.22; dogBed.add(pad);
  dogBed.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
const BED_Y = 0.27;
function drawWindow(t, mode) {
  const g = windowTex.userData.g, w = 512, h = 384;
  const cold = mode === 'cold';
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, cold ? '#3e4f8f' : '#8fc6f5'); gr.addColorStop(1, cold ? '#8da4d8' : '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) {
    const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.globalAlpha = cold ? 0.55 : 1; g.fillRect(x, h - bh, 42, bh); g.globalAlpha = 1;
    if (cold) { g.fillStyle = '#ffffff'; g.fillRect(x, h - bh - 8, 42, 10); }
    g.fillStyle = cold ? 'rgba(255,224,140,0.9)' : 'rgba(255,255,255,0.85)';
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12);
  }
  // 白云 / 雪花
  if (cold) { const rr = rng(77); g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const x = (rr() * w + 20 * Math.sin(t + i)) % w, y = (rr() * h + t * (30 + rr() * 30)) % h; g.beginPath(); g.arc(x, y, 2 + rr() * 3, 0, 7); g.fill(); } }
  else { g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 3; i++) { const x = ((t * 14 + i * 190) % (w + 160)) - 80, y = 50 + i * 36; g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 10, 30, 18, 0, 0, 7); g.fill(); } }
  windowTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 野外草地 (祖先的窝)
const wild = new THREE.Group(); scene.add(wild);
const NEST = new THREE.Vector3(0, 0, 0);
const N_GRASS = 1800;
const grass = new THREE.InstancedMesh(rbox(0.07, 0.6, 0.07, 0.03), std('#ffffff'), N_GRASS);
const grassData = [];
{
  const ground = mesh(new THREE.CircleGeometry(60, 64), std('#8fd27a'), false, true); ground.rotation.x = -Math.PI / 2; wild.add(ground);
  const r = rng(21), col = new THREE.Color();
  for (let i = 0; i < N_GRASS; i++) {
    const a = r() * Math.PI * 2, d = i < 700 ? Math.sqrt(r()) * 1.5 : 1.5 + r() * 6.5;
    const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9;
    grassData.push({ x, z, d, rot: r() * 3, lean: (r() - 0.5) * 0.4, h: 0.7 + r() * 0.6, ph: r() * 10, fa: r() * Math.PI * 2 });
    grass.setColorAt(i, col.set(['#5fb35a', '#74c464', '#4ea44f', '#8ed26f'][i % 4]));
  }
  grass.castShadow = true; grass.receiveShadow = true; wild.add(grass);
  for (const [x, z, s, c] of [[-14, -22, 9, '#7cc46a'], [8, -26, 11, '#6db85f'], [24, -20, 8, '#86cc72'], [-30, -18, 10, '#79c368']]) {
    const hl = mesh(new THREE.SphereGeometry(s, 24, 16), std(c), false, true); hl.scale.y = 0.45; hl.position.set(x, -1, z); wild.add(hl);
  }
  for (const [x, z, s] of [[-6.5, -6, 1.2], [6, -7.5, 1.5], [-9, -12, 1.8], [10, -4, 1.0], [3, -12, 1.4]]) {
    const tr = box(0.4 * s, 1.6 * s, 0.4 * s, '#a8724e', 0.05); tr.position.set(x, 0.8 * s, z); wild.add(tr);
    const lv = box(1.7 * s, 1.5 * s, 1.7 * s, '#4fae62', 0.2); lv.position.set(x, 2.1 * s, z); wild.add(lv);
    const lv2 = box(1.1 * s, 0.9 * s, 1.1 * s, '#67c473', 0.15); lv2.position.set(x + 0.2 * s, 3.0 * s, z); wild.add(lv2);
  }
  const fr = rng(5);
  for (let i = 0; i < 40; i++) { const a = fr() * 6.28, d = 3.4 + fr() * 5; const f = box(0.14, 0.14, 0.14, ['#ff8fb1', '#ffd34d', '#ffffff', '#b28cff'][i % 4], 0.05); f.position.set(Math.cos(a) * d, 0.5 + fr() * 0.3, Math.sin(a) * d * 0.9); wild.add(f); }
}
const clouds = [];
for (let i = 0; i < 5; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = box(2.2 - k * 0.5, 0.9, 1.2, '#ffffff', 0.4); b.position.set(k * 1.1 - 1, k === 1 ? 0.4 : 0, 0); c.add(b); } c.position.set(-20 + i * 10, 9 + (i % 2) * 2, -24); wild.add(c); clouds.push(c); }
const pebbles = [], bugs = [];
{
  const r = rng(31);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.2 + r() * 0.6; const p = i < 6 ? box(0.16 + r() * 0.1, 0.1, 0.14 + r() * 0.08, ['#b8b2b8', '#9d97a3', '#c9c0b8'][i % 3], 0.05) : box(0.5, 0.05, 0.05, '#8a5a3a', 0.02);
    p.position.set(Math.cos(a) * d, 0.06, Math.sin(a) * d); p.rotation.y = r() * 3; wild.add(p); pebbles.push({ m: p, a, d }); }
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); const shell = mesh(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e2445c', { roughness: 0.4 })); g.add(shell);
    const hd = box(0.08, 0.06, 0.06, '#2a1a22', 0.02); hd.position.set(0, 0.03, 0.1); g.add(hd);
    for (const [x, z] of [[0.04, 0.02], [-0.04, -0.04], [0.03, -0.05]]) { const dt = box(0.03, 0.02, 0.03, '#2a1a22', 0.01); dt.position.set(x, 0.085, z); g.add(dt); }
    g.scale.setScalar(1.4); const a = i * 1.05 + 0.3; wild.add(g); bugs.push({ g, a });
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// press: 窝的压平进度 0..1;  paw: 爪子位置 (近景踩草)
function updateGrass(t, press, paw = null) {
  grassData.forEach((b, i) => {
    let flat = b.d < 1.15 ? smooth(press * 1.4 - b.d * 0.35) : 0;
    if (paw) { const dd = Math.hypot(b.x - paw.x, b.z - paw.z); if (dd < 0.28) flat = Math.max(flat, paw.k); }
    const sw = 0.12 * Math.sin(t * 1.8 + b.ph + b.x * 0.4) * (1 - flat);
    _e.set(lerp(b.lean + sw, 1.45, flat) * Math.cos(b.fa), b.rot, lerp(b.lean * 0.5 + sw, 1.45, flat) * Math.sin(b.fa));
    _q.setFromEuler(_e); _s.set(1, b.h * lerp(1, 0.6, flat), 1); _p.set(b.x, 0.3 * b.h * lerp(1, 0.3, flat), b.z);
    _m4.compose(_p, _q, _s); grass.setMatrixAt(i, _m4);
  });
  grass.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ 摄影棚 (小实验 / 图表 / 地磁 / 结尾)
const studio = new THREE.Group(); scene.add(studio);
const studioFloor = mesh(new THREE.CircleGeometry(40, 64), std('#e9dcf7'), false, true); studioFloor.rotation.x = -Math.PI / 2; studio.add(studioFloor);
const pen = new THREE.Group(); studio.add(pen);
// 坑洼长毛地毯: 高度场
const lump = (x, z) => { let h = 0; for (const [cx, cz, a] of [[-0.8, -0.6, 0.22], [0.6, -0.9, 0.18], [0.2, 0.3, 0.25], [-0.9, 0.8, 0.2], [0.9, 0.7, 0.22], [-0.2, -1.2, 0.15], [1.3, -0.1, 0.16], [-1.4, 0, 0.18]]) h += a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.18); return h; };
const SHAG_X = 2.6, FLAT_X = -2.6;
{
  for (let i = 0; i < 28; i++) {   // 白色小围栏
    const a = i / 28 * Math.PI * 2, p = box(0.12, 0.7, 0.12, '#ffffff', 0.03); p.position.set(Math.cos(a) * 5.6, 0.35, Math.sin(a) * 3.4); pen.add(p);
  }
  const railG = new THREE.TorusGeometry(1, 0.04, 6, 64); const rail = mesh(railG, std('#ffffff')); rail.rotation.x = Math.PI / 2; rail.scale.set(5.6, 3.4, 1); rail.position.y = 0.62; pen.add(rail);
  const flat = box(3.6, 0.04, 3.0, '#f4dfc4', 0.02); flat.position.set(FLAT_X, 0.02, 0); pen.add(flat);
  const flatEdge = box(3.7, 0.03, 3.1, '#e6c7a2', 0.02); flatEdge.position.set(FLAT_X, 0.012, 0); pen.add(flatEdge);
  const shagTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c98fb0'; g.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 900; i++) { g.strokeStyle = ['#b37a9c', '#dca6c4', '#c48aac'][i % 3]; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + 8); g.stroke(); } });
  const sg = new THREE.PlaneGeometry(3.6, 3.0, 48, 40); sg.rotateX(-Math.PI / 2);
  const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, 0.04 + lump(pa.getX(i), pa.getZ(i))); sg.computeVertexNormals();
  const shag = mesh(sg, std('#ffffff', { map: shagTex, roughness: 1 }), true, true); shag.position.x = SHAG_X; pen.add(shag);
  const tufts = new THREE.InstancedMesh(rbox(0.05, 0.14, 0.05, 0.02), std('#c48aac', { roughness: 1 }), 700); const r = rng(12);
  for (let i = 0; i < 700; i++) { const x = (r() - 0.5) * 3.5, z = (r() - 0.5) * 2.9; _e.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); _q.setFromEuler(_e); _m4.compose(_p.set(x + SHAG_X, 0.08 + lump(x, z), z), _q, _s.set(1, 0.7 + r() * 0.8, 1)); tufts.setMatrixAt(i, _m4); }
  tufts.castShadow = true; pen.add(tufts);
}
const chart = new THREE.Group(); studio.add(chart);
const bars = [];
{
  const stage = mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.4, 48), std('#c7b2f0'), false, true); stage.position.y = -0.17; chart.add(stage);
  for (const [x, c] of [[-1.6, '#7fb6ec'], [1.6, '#f07a9a']]) { const b = box(1.4, 1, 1.0, c, 0.08); b.position.x = x; chart.add(b); bars.push(b); }
  const axis = box(6.0, 0.06, 1.2, '#ffffff', 0.02); axis.position.y = 0.06; chart.add(axis);
}
const compass = new THREE.Group(); studio.add(compass);
const qMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { g.font = `bold 220px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = '#ffffff'; g.strokeText('?', 128, 136); g.fillStyle = '#8464c4'; g.fillText('?', 128, 136); }), transparent: true }));
let needle;
{
  const face = canvasTex(512, 512, (g) => {
    g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.strokeStyle = '#c98bb0'; g.lineWidth = 16; g.stroke();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.strokeStyle = '#d8b8ca'; g.lineWidth = i % 4 ? 4 : 8; g.beginPath(); g.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); g.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236); g.stroke(); }
    g.font = `bold 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['N', 256, 110, '#e2445c'], ['S', 256, 402, INK], ['E', 402, 256, INK], ['W', 110, 256, INK]].forEach(([s, x, y, c]) => { g.fillStyle = c; g.fillText(s, x, y); });
  });
  const disc = mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.16, 48), [std('#c98bb0'), std('#ffffff', { map: face }), std('#c98bb0')]); disc.position.y = 0.08; compass.add(disc);
  needle = new THREE.Group(); needle.position.y = 0.2; compass.add(needle);
  const n1 = mesh(new THREE.ConeGeometry(0.16, 1.2, 4), std('#e2445c')); n1.rotation.x = Math.PI / 2; n1.position.z = -0.6; n1.scale.y = 1; needle.add(n1);
  const n2 = mesh(new THREE.ConeGeometry(0.16, 1.2, 4), std('#ffffff')); n2.rotation.x = -Math.PI / 2; n2.position.z = 0.6; needle.add(n2);
  const pin = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), std('#ffd34d')); pin.position.y = 0.05; needle.add(pin);
  qMark.scale.setScalar(1.6); compass.add(qMark);
}
// ------------------------------------------------------------------ 宠物医院
const clinic = new THREE.Group(); scene.add(clinic);
{
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = '#f7f3ff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ddd3f0'; g.lineWidth = 4; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(8, 8);
  const f = mesh(new THREE.PlaneGeometry(24, 24), std('#ffffff', { map: tile }), false, true); f.rotation.x = -Math.PI / 2; clinic.add(f);
  const bw = mesh(new THREE.PlaneGeometry(24, 10), std('#9edcc6'), false, true); bw.position.set(0, 5, -3.5); clinic.add(bw);
  const sign = box(1.4, 1.4, 0.1, '#ffffff', 0.2); sign.position.set(-2.6, 3.4, -3.4); clinic.add(sign);
  for (const [w, h] of [[0.9, 0.3], [0.3, 0.9]]) { const c = box(w, h, 0.06, '#f07a9a', 0.04); c.position.set(-2.6, 3.4, -3.33); clinic.add(c); }
  const table = box(2.4, 0.12, 1.3, '#e9eef7', 0.04); table.position.set(0.2, 1.0, -0.6); clinic.add(table);
  for (const sx of [-1, 1]) { const l = box(0.12, 1.0, 0.12, '#b7c1d6', 0.02); l.position.set(0.2 + sx * 1.0, 0.5, -0.6); clinic.add(l); }
  const cab = box(1.6, 2.2, 0.7, '#ffffff', 0.06); cab.position.set(3.6, 1.1, -3.0); clinic.add(cab);
  for (let i = 0; i < 3; i++) { const j = box(0.3, 0.4, 0.3, ['#f6cf78', '#7fb6ec', '#f07a9a'][i], 0.05); j.position.set(3.1 + i * 0.5, 2.4, -3.0); clinic.add(j); }
}

// ------------------------------------------------------------------ 角色
const dog = makeDog(); scene.add(dog.root);
const dog2 = makeDog(); scene.add(dog2.root);
const wolf = makeDog({ wolf: true }); scene.add(wolf.root);
const owner = makeOwner(); scene.add(owner.root);
const vet = makeVet(); scene.add(vet.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1, align = 'center') {
  if (age < 0) return;
  ctx.globalAlpha = ease(age / 0.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  const x0 = align === 'left' ? x : x - w / 2;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x0 + w / 2, y + 2, size, fg); ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

const ease = x => 1 - (1 - clamp(x)) ** 3;
// 统一的信息图语言: 左侧关键词卡片 (淡入 + 轻微滑入, 不弹跳)
function card(s, age, slot, accent = PINK, size = 36) {
  if (age < 0) return;
  const k = ease(age / 0.45), x = 80 - 30 * (1 - k), y = 330 + slot * 84;
  ctx.globalAlpha = k;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 64;
  ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(x, y - 32, w, 64, 14); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y - 32, 12, 64, [14, 0, 0, 14]); ctx.fill();
  txt(s, x + 36, y + 2, size, INK, null, 0, 'left');
  ctx.globalAlpha = 1;
}
// 右上角转圈计数器
function counter(n, lt, label = '转圈') {
  const x = W - 80, y = 150, k = ease(lt / 0.5);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x - 210, y - 66, 210, 132, 20); ctx.fill();
  txt(label, x - 105, y - 34, 26, '#9a7894');
  txt(`${n} 圈`, x - 105, y + 22, 58, PINK);
  ctx.globalAlpha = 1;
}
function drawCaption(gt) {
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const u = gt - c.t0;
  let fs = 56; ctx.font = `${fs}px ${FONT}`; while (fs > 40 && ctx.measureText(c.zh).width > 1500) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  txt(c.zh, W / 2, 948, fs, '#ffe14a', '#5e2f45', 13);
  let ew = 26; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(c.en).width > 1700) { ew--; ctx.font = `${ew}px ${FONT}`; }
  txt(c.en, W / 2, 1014, ew, '#fff', INK, 6);
}
function drawChapter(gt) {   // 章节标题: 左上角, 淡入淡出
  for (const [t0, title] of BANNERS) {
    const u = gt - t0; if (u < 0 || u > 4.2) continue;
    const k = Math.min(ease(u / 0.6), 1 - smooth((u - 3.5) / 0.7));
    ctx.globalAlpha = k;
    ctx.font = `52px ${FONT}`; const w = ctx.measureText(title).width;
    txt(title, 80, 150, 52, '#ffffff', INK, 10, 'left');
    ctx.fillStyle = PINK; ctx.fillRect(80, 192, w * ease((u - 0.2) / 0.6), 8);
    ctx.globalAlpha = 1;
  }
}
function dogIcons(lt, split) {   // 62 只小狗图标, 分成两组
  for (let i = 0; i < 62; i++) {
    const age = lt - 0.6 - i * 0.025; if (age < 0) continue;
    const grp = i < 31 ? 0 : 1, j = i % 31, col = j % 8, row = j / 8 | 0;
    const gx = lerp(300 + (i % 16) * 46, grp ? 1110 + col * 46 : 290 + col * 46, split), gy = lerp(250 + (i / 16 | 0) * 50, 250 + row * 50, split);
    const s = 34 * ease(age / 0.3);
    ctx.fillStyle = grp && split > 0.5 ? '#f07a9a' : '#7fb6ec';
    ctx.beginPath(); ctx.roundRect(gx - s / 2, gy - s / 2, s, s * 0.8, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - s * 0.25, gy - s * 0.15, s * 0.14, s * 0.14); ctx.fillRect(gx + s * 0.1, gy - s * 0.15, s * 0.14, s * 0.14);
    ctx.fillStyle = '#b9784f'; ctx.fillRect(gx - s / 2 - 4, gy - s / 2 + 2, 6, s * 0.5); ctx.fillRect(gx + s / 2 - 2, gy - s / 2 + 2, 6, s * 0.5);
  }
}


// ------------------------------------------------------------------ 动作工具
// 在 (cx,cz) 绕半径 r 逆时针转圈, 返回已转圈数
function circleAt(d, cx, cy, cz, r, lt, lapDur, laps = 99) {
  const a = Math.min(Math.max(lt, 0) / lapDur, laps) * Math.PI * 2 + Math.PI / 2;
  d.root.position.set(cx + r * Math.cos(a), cy, cz + r * Math.sin(a));
  d.root.rotation.y = -a;
  return Math.min(Math.max(lt, 0) / lapDur, laps);
}
// 走进画面: 从 from 走到 to (秒数 T 内), 返回是否在走
function walkIn(d, from, to, lt, T) {
  const k = smooth(lt / T);
  d.root.position.set(lerp(from[0], to[0], k), from[1], lerp(from[2], to[2], k));
  d.root.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return k < 1;
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);

// 每个镜头: 机位从 cam0 缓慢运动到 cam1 (动机明确的推/拉/摇), lt 为镜头内时间, B 为该镜头内每句口播的起点
function setup(name, lt, dur, gt, B) {
  room.visible = wild.visible = studio.visible = clinic.visible = false;
  pen.visible = chart.visible = compass.visible = false;
  for (const c of [dog, dog2, wolf, owner, vet]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 32;
  curtains.forEach((c, i) => { c.rotation.z = 0.03 * Math.sin(gt * 1.3 + i); c.scale.x = 1 + 0.06 * Math.sin(gt * 1.7 + i * 2); });
  drawWindow(gt, 'day');
  const p = lt / dur;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(p);
  const b = k => (B[k] ?? 1e9);
  switch (name) {
    case 'open': {      // 开门见山: 中景, 狗在窝里转圈, 机位缓推
      room.visible = true;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.9);
      dog.update(gt, { walk: 1, wag: 0.6, yaw: 0.2, look: 0.4 });
      cam0 = [-0.6, 3.0, 9.8]; cam1 = [-0.9, 2.4, 7.6]; tgt0 = [-1.8, 1.0, 0]; tgt1 = [-1.4, 0.9, 0];
      L(() => counter(Math.floor(laps), lt - 1.0));
      L(() => card('目前没有大型研究给出定论', lt - 3.6, 0, LAV));
      break;
    }
    case 'wild': case 'press': case 'pebble': case 'bugs': {   // 祖先: 远景建立 → 特写细节 → 回到远景
      wild.visible = true; setSky('#6fb3f2', '#e3f2ff'); hemi.color.set('#fffaf0'); hemi.groundColor.set('#8fc07a');
      clouds.forEach((c, i) => c.position.x = ((-20 + i * 10 + gt * 0.6) % 50 + 50) % 50 - 25);
      const T0 = shotStart('wild'), T = gt - T0, WT = shotStart('today') - T0;
      const walkT = 2.5, lieAt = WT - 2.6;
      if (T < walkT) { walkIn(wolf, [-5.5, 0, 2.2], [0.36 * Math.cos(Math.PI / 2), 0, 0.36], T, walkT); }
      else circleAt(wolf, 0, 0, 0, 0.36, T - walkT, 2.6);
      const press = clamp((T - walkT) / (lieAt - walkT));
      const lying = smooth((T - lieAt) / 1.2);
      let paw = null;
      if (name === 'press') { const ph = (lt * 1.6) % 1, step = Math.floor(lt * 1.6); paw = { x: 0.36 * Math.cos(step * 1.3), z: 0.45 * Math.sin(step * 1.3) + 0.2, k: smooth(ph * 2) }; }
      updateGrass(gt, press, paw);
      wolf.update(gt, { walk: 1 - lying, lie: lying, wag: 0.4, dig: name === 'pebble' ? 1 : 0, sniff: name === 'bugs' ? 0.6 : 0, eyes: lying > 0.9 ? 'closed' : 'normal' });
      const ps = shotStart('pebble'), bs = shotStart('bugs');
      pebbles.forEach((q, i) => {
        const k = smooth((gt - ps - 0.3 - i * 0.15) / 0.8);
        q.m.position.set(Math.cos(q.a) * lerp(q.d, 1.7 + (i % 3) * 0.2, k), 0.06 + 0.25 * Math.sin(Math.PI * k), Math.sin(q.a) * lerp(q.d, 1.7 + (i % 3) * 0.2, k));
        q.m.rotation.x = k * 4;
      });
      bugs.forEach((q, i) => {
        const k = clamp((gt - bs - 0.2 - i * 0.12) / 2.4), d = lerp(0.5, 2.8, k);
        q.g.position.set(Math.cos(q.a) * d, 0.02 + 0.02 * Math.abs(Math.sin(gt * 20 + i)), Math.sin(q.a) * d);
        q.g.rotation.y = -q.a + Math.PI / 2 + 0.2 * Math.sin(gt * 12 + i);
      });
      if (name === 'wild') {          // 远景 → 缓慢推近
        cam0 = [1.0, 4.6, 13]; cam1 = [0.6, 3.4, 9.0]; tgt0 = [-1.6, 1.4, 0]; tgt1 = [-1.3, 0.9, 0];
        L(() => card('野外：没有现成的窝', lt - (b(1) + 0.3), 0, MINT));
      } else if (name === 'press') {  // 特写: 爪子踩草
        cam0 = [2.6, 3.0, 3.6]; cam1 = [2.3, 2.6, 3.2]; tgt0 = [0, 0.1, 0.1]; camera.fov = 42;
        L(() => card('压平草', lt - 0.3, 0, MINT));
      } else if (name === 'pebble') { // 特写: 拨开石子
        cam0 = [-2.4, 3.0, 3.2]; cam1 = [-2.6, 2.7, 2.8]; tgt0 = [0, 0.1, 0.3]; camera.fov = 44;
        L(() => card('压平草', 1, 0, MINT)); L(() => card('拨开石子和小树枝', lt - 0.2, 1, ORANGE));
      } else {                        // 拉开: 虫子跑开, 祖先趴下
        cam0 = [0.2, 2.4, 3.6]; cam1 = [0.6, 3.8, 8.2]; tgt0 = [0, 0, 0.5]; tgt1 = [-1.0, 0.6, 0];
        L(() => card('压平草', 1, 0, MINT)); L(() => card('拨开石子和小树枝', 1, 1, ORANGE)); L(() => card('赶走虫子', lt - 0.2, 2, RED));
      }
      break;
    }
    case 'today': {     // 叠化回到今天: 和野外最后一个机位相同的构图 (匹配剪辑)
      room.visible = true;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.6, (dur - 1.6) / 1.6);
      const k = smooth((lt - (dur - 1.6)) / 0.9);
      dog.update(gt, { walk: 1 - k, lie: k, wag: 0.6, eyes: k > 0.9 ? 'happy' : 'normal' });
      cam0 = [0.6, 3.8, 8.2]; cam1 = [0.4, 3.0, 7.2]; tgt0 = [-1.0, 0.6, 0]; tgt1 = [-1.2, 0.8, 0];
      L(() => card('软垫上，动作照旧', lt - 0.8, 0, PINK));
      L(() => counter(Math.floor(laps), lt - 0.4));
      break;
    }
    case 'pen': {       // 实验设定: 俯视全景交代两块地毯 → 62 只狗分组
      studio.visible = true; pen.visible = true; setSky('#c9b5f2', '#f3ecff');
      walkIn(dog, [FLAT_X - 3.5, 0, 1.6], [FLAT_X + 0.3, 0.04, 0.2], lt - b(1), 2.2);
      walkIn(dog2, [SHAG_X + 3.5, 0, 1.6], [SHAG_X - 0.3, 0.2, 0.2], lt - b(1) - 0.3, 2.2);
      const w1 = lt - b(1) < 2.2, w2 = lt - b(1) - 0.3 < 2.2;
      dog.update(gt, { walk: w1 ? 1 : 0, sniff: w1 ? 0 : 0.7, pitch: w1 ? 0 : 0.3, wag: 0.6 });
      dog2.update(gt + 1, { walk: w2 ? 1 : 0, sniff: w2 ? 0 : 0.7, pitch: w2 ? 0 : 0.3, wag: 0.6, tilt: 0.15 });
      if (lt < b(1)) { dog.root.visible = dog2.root.visible = false; }
      cam0 = [0, 8.5, 9.0]; cam1 = [0, 6.0, 9.6]; tgt0 = [0, 0.6, 0]; tgt1 = [0, 1.3, 0.4];
      L(() => { if (lt < b(1)) card('斯坦利·科伦的小实验', lt - 1.5, 0, LAV); });
      L(() => dogIcons(lt - b(1) + 0.4, smooth((lt - b(1) - 3.0) / 1.0)));
      L(() => { const [x, y] = projW(FLAT_X, 0.1, 1.6); pill('平整薄地毯', x, y + 50, 40, SKY, '#fff', lt - b(1) - 4.5); });
      L(() => { const [x, y] = projW(SHAG_X, 0.1, 1.6); pill('坑洼长毛地毯', x, y + 50, 40, PINK, '#fff', lt - b(1) - 7.0); });
      break;
    }
    case 'chart': case 'caveat': {   // 结果: 柱状图; 随后加上"小规模测试"的限定
      studio.visible = true; chart.visible = true; setSky('#a98ae0', '#e3d6fa');
      const cav = name === 'caveat', g = cav ? 9 : lt;
      const g1 = 0.2 * 5 * ease((g - 1.2) / 1.2), g2 = 0.55 * 5 * ease((g - 4.2) / 1.4);
      bars[0].scale.y = Math.max(0.01, g1); bars[0].position.y = bars[0].scale.y / 2;
      bars[1].scale.y = Math.max(0.01, g2); bars[1].position.y = bars[1].scale.y / 2;
      bars.forEach(bb => bb.material.color.set(bb === bars[0] ? '#7fb6ec' : '#f07a9a'));
      if (cav) { const k = smooth((lt - 0.5) / 1.0); bars[0].material.color.lerp(new THREE.Color('#c9c2d8'), k * 0.6); bars[1].material.color.lerp(new THREE.Color('#c9c2d8'), k * 0.6); }
      dog.root.scale.setScalar(0.55); dog.root.position.set(-3.1, 0, 0.6); dog.root.rotation.y = 0.5;
      dog.update(gt, { lie: 1, eyes: 'happy', wag: 0.3 });
      dog2.root.scale.setScalar(0.55); circleAt(dog2, 3.2, 0, 0.6, 0.2, lt, 1.3);
      dog2.update(gt + 1, { walk: 1, wag: 1 });
      if (cav) { cam0 = [0, 2.6, 11.5]; cam1 = [0, 3.6, 14.5]; tgt0 = [0, 1.3, 0]; tgt1 = [0, 1.5, 0]; }
      else { cam0 = [-1.0, 2.4, 12.6]; cam1 = [0, 2.6, 11.5]; tgt0 = [-0.3, 1.3, 0]; tgt1 = [0, 1.3, 0]; }
      L(() => { const [x, y] = proj(bars[0], [0, 0.5, 0]); pill('约两成转圈', x, y - 50, 42, SKY, '#fff', cav ? 1 : g - 2.0); });
      L(() => { const [x, y] = proj(bars[1], [0, 0.5, 0]); pill('超过一半转圈', x, y - 50, 44, PINK, '#fff', cav ? 1 : g - 5.2); });
      L(() => { const [x, y] = projW(-1.6, 0, 0.8); txt('平整地毯', x, y + 40, 34, INK, '#fff', 8); });
      L(() => { const [x, y] = projW(1.6, 0, 0.8); txt('坑洼地毯', x, y + 40, 34, INK, '#fff', 8); });
      if (cav) {
        L(() => card('小规模测试', lt - 0.6, 0, '#9a7894'));
        L(() => card('没有发表在学术期刊', lt - 2.4, 1, '#9a7894'));
        L(() => card('铺床不一定是唯一原因', lt - b(0) - 6.0, 2, LAV));
      }
      break;
    }
    case 'split': {     // 分屏对照: 左直接趴, 右先刨再转圈
      studio.visible = true; pen.visible = true; setSky('#c9b5f2', '#f3ecff');
      dog.root.position.set(FLAT_X, 0.04, 0); dog.root.rotation.y = 0.3;
      dog.update(gt, { lie: smooth((lt - 1.0) / 0.9), wag: 0.3, eyes: lt > 2.2 ? 'happy' : 'normal' });
      const digEnd = 3.0, lieAt = dur - 1.8;
      let laps2 = 0;
      if (lt < digEnd) { dog2.root.position.set(SHAG_X, 0.05 + lump(0, 0.3) * 0.8, 0.3); dog2.root.rotation.y = -0.3; }
      else laps2 = circleAt(dog2, SHAG_X, 0.05 + lump(0, 0.3) * 0.8, 0.3, 0.36, lt - digEnd, 1.8, (lieAt - digEnd) / 1.8);
      const k2 = smooth((lt - lieAt) / 0.9);
      dog2.update(gt + 1, { dig: lt > 0.3 && lt < digEnd ? 1 : 0, walk: lt > digEnd ? 1 - k2 : 0, lie: k2, pitch: lt < digEnd ? 0.35 : 0, wag: 0.5, eyes: k2 > 0.9 ? 'happy' : 'normal' });
      cam0 = [0, 4.6, 10.2]; cam1 = [0, 4.0, 9.0]; tgt0 = [0, 0.6, 0];
      L(() => { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(W / 2 - 3, 0, 6, H); });
      L(() => pill('平整地毯', W * 0.25, 130, 42, SKY, '#fff', 1));
      L(() => pill('坑洼地毯', W * 0.75, 130, 42, PINK, '#fff', 1));
      L(() => pill(lt < digEnd ? '先刨几下' : `再转圈 · 第 ${Math.floor(laps2) + 1} 圈`, W * 0.75, 220, 34, '#ffffff', INK, lt - 0.5));
      L(() => pill('直接趴下', W * 0.25, 220, 34, '#ffffff', INK, lt - 1.6));
      break;
    }
    case 'safety': {    // 说法一: 低机位环绕, 停下来看看四周、闻一闻
      room.visible = true; hemi.color.set('#ffe9e0'); sun.color.set('#ffd9b0');
      const pause = Math.floor(lt / 3) % 2 === 1;
      const walkT = Math.floor(lt / 6) * 3 + (pause ? 3 : lt % 3);
      circleAt(dog, 0, BED_Y, 0.15, 0.32, walkT, 2.4);
      dog.update(gt, { walk: pause ? 0 : 1, sniff: pause ? 1 : 0, yaw: pause ? 0.9 * Math.sin(lt * 2.2) : 0, look: pause ? Math.sin(lt * 2.2) : 0, wag: 0.3 });
      const orb = -0.3 + p * 0.9;
      cam0 = cam1 = null;
      L(() => card('说法一：安全检查', lt - 1.5, 0, SKY));
      L(() => card('最后看一眼四周', lt - 5.0, 1, SKY));
      L(() => card('闻一闻有没有危险', lt - 7.5, 2, SKY));
      return { camPos: [Math.sin(orb) * 7.5 - 1.5, 1.8, Math.cos(orb) * 7.5], camTgt: [-1.4, 0.9, 0], free: true };
    }
    case 'warm': {      // 说法二: 窗外下雪 → 升到俯拍, 看它蜷成一团
      room.visible = true; drawWindow(gt, 'cold'); setSky('#3e4f8f', '#8da4d8');
      hemi.color.set('#cfdcff'); hemi.groundColor.set('#8c7fb0'); hemi.intensity = 1.2; sun.color.set('#cfe0ff'); sun.intensity = 1.6;
      dog.root.position.set(0.15, BED_Y, 0.35); dog.root.rotation.y = 0.4;
      const c = smooth((lt - 2.5) / 2.5);
      dog.update(gt, { lie: 1, curl: c, eyes: lt > 5 ? 'closed' : 'normal', wag: 0.1 });
      move = smooth((lt - 2.0) / 3.5);
      cam0 = [-1.6, 2.4, 7.8]; cam1 = [0.6, 7.2, 3.4]; tgt0 = [1.4, 1.8, -1.5]; tgt1 = [0.1, 0.3, 0.1]; camera.fov = 36;
      L(() => card('说法二：保暖', lt - 1.0, 0, SKY));
      L(() => card('鼻子埋进尾巴', lt - 5.5, 1, ORANGE));
      L(() => card('热量不容易散掉', lt - 8.0, 2, ORANGE));
      L(() => card('天冷蜷得更紧', lt - 11.0, 3, SKY));
      break;
    }
    case 'compass': {   // 说法三: 地磁 —— 用文字卡片纠正研究对象
      studio.visible = true; compass.visible = true; setSky('#9ec3f2', '#eef4ff');
      compass.position.set(-1.3, 0, 0);
      needle.rotation.y = 0.6 * Math.sin(lt * 1.3) + 0.25 * Math.sin(lt * 4.1);
      qMark.position.set(0.2, 2.6 + 0.12 * Math.sin(gt * 2), 0); qMark.material.rotation = 0.1 * Math.sin(gt * 1.7);
      dog.root.position.set(1.8, 0, 0.4); dog.root.rotation.y = -1.1;
      dog.update(gt, { lie: 0.45, tilt: 0.35 * Math.sin(lt * 1.1), yaw: -0.2, look: -0.6, wag: 0.2 });
      cam0 = [1.2, 3.0, 10]; cam1 = [0, 3.6, 8.6]; tgt0 = [0.4, 1.0, 0]; tgt1 = [0.2, 1.1, 0];
      L(() => card('说法三：地球磁场？', lt - 1.0, 0, LAV));
      L(() => card('研究对象：上厕所时的朝向', lt - dur * 0.38, 1, RED));
      L(() => card('没有研究趴下睡觉', lt - dur * 0.62, 2, RED));
      L(() => card('先听听就好', lt - dur * 0.82, 3, '#9a7894'));
      break;
    }
    case 'normal': {    // 正常: 转三圈就趴下
      room.visible = true;
      const lap = (dur - 1.6) / 3;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, lap, 3);
      const k = smooth((lt - 3 * lap) / 0.9);
      dog.update(gt, { walk: 1 - k, lie: k, wag: 0.6, eyes: k > 0.9 ? 'happy' : 'normal' });
      cam0 = [1.4, 2.8, 8.6]; cam1 = [1.2, 2.5, 7.8]; tgt0 = [-1.0, 0.9, 0];
      L(() => counter(Math.min(3, Math.floor(laps) + 1), lt - 0.4));
      L(() => card('1～4 圈：正常', lt - 1.6, 0, MINT));
      break;
    }
    case 'toomuch': {   // 异常: 转个不停, 蹲下又站起; 机位慢慢推近表情
      room.visible = true; hemi.color.set('#f6e4ec'); hemi.intensity = 1.3; sun.intensity = 1.9;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt * (1 + lt * 0.02), 1.4);
      const bob = Math.max(0, Math.sin(lt * 1.3 - 1)) * (lt > 4 ? 0.65 : 0);
      dog.update(gt, { walk: 1 - bob, lie: bob, worried: true, wag: 0.1, mouth: 'flat', tilt: lt > 10 ? 0.25 : 0 });
      cam0 = [1.8, 2.8, 8.6]; cam1 = [1.0, 2.0, 5.8]; tgt0 = [-0.9, 1.0, 0]; tgt1 = [-0.6, 0.9, 0];
      L(() => counter(Math.floor(laps), lt));
      const B1 = b(1), d0 = B1;
      [[0.06, '比平时转得多很多'], [0.24, '蹲下又站起，趴不下去'], [0.5, '最近突然出现'], [0.66, '走路不稳 · 歪头 · 精神变差']]
        .forEach(([f, s], i) => L(() => card(s, lt - f * d0, i, RED, 32)));
      L(() => card('可能：关节/背疼，神经或耳朵问题', lt - B1 - 0.8, 4, '#9a7894', 32));
      break;
    }
    case 'film': {      // 先录一段视频
      room.visible = true;
      circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.4);
      dog.update(gt, { walk: 1, worried: true, wag: 0.2 });
      owner.root.position.set(-2.0, 0, 1.4); owner.root.rotation.y = 2.0; owner.update(gt, { phone: true, headYaw: 0, headPitch: 0.2 });
      cam0 = [3.6, 3.0, 9.6]; cam1 = [3.2, 2.7, 8.6]; tgt0 = [-0.9, 1.4, 0.6];
      L(() => card('① 先录一段视频', lt - 0.3, 0, PINK));
      break;
    }
    case 'vet': {       // 再带去给兽医看
      clinic.visible = true; hemi.color.set('#f2fffa');
      dog.root.position.set(0.2, 1.06, -0.6); dog.root.rotation.y = 0.3; dog.root.scale.setScalar(0.8);
      dog.update(gt, { lie: 0.4, wag: 0.6, yaw: 0.4, look: 0.5 });
      owner.root.position.set(-1.9, 0, 0.6); owner.root.rotation.y = 0.9; owner.update(gt, { phone: true, headYaw: 0.2 });
      vet.root.position.set(2.1, 0, 0.5); vet.root.rotation.y = -0.9; vet.update(gt, { nod: lt > 1.5, look: -0.6, point: lt > 3.0 });
      cam0 = [0.6, 3.0, 9.4]; cam1 = [0, 2.8, 8.6]; tgt0 = [0, 1.6, 0];
      L(() => card('① 先录一段视频', 1, 0, PINK));
      L(() => card('② 带去给兽医看', lt - 0.2, 1, MINT));
      L(() => card('老年狗狗多注意', lt - b(0) - 3.2, 2, ORANGE));
      break;
    }
    case 'end': {       // 结尾: 趴好后抬头看镜头, 慢拉远, 留出右侧给结束语
      room.visible = true; hemi.color.set('#ffe6d6');
      dog.root.position.set(0.1, BED_Y, 0.2); dog.root.rotation.y = 0.15;
      dog.update(gt, { lie: 1, eyes: lt > 3 && lt < 7 ? 'happy' : 'normal', pitch: -0.15 + 0.05 * Math.sin(lt), wag: 0.9, lookY: 0.4 });
      owner.root.position.set(1.9, 0, -1.2); owner.root.rotation.y = -0.4; owner.update(gt, { headYaw: -0.2, look: -0.5 });
      move = smooth(lt / dur);
      cam0 = [-0.4, 1.4, 3.4]; cam1 = [-1.4, 2.8, 8.8]; tgt0 = [0.1, 0.8, 0]; tgt1 = [1.0, 1.3, 0];
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = lt > b(1); const u = (lt * 0.25 + i / 7) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 2.2, 0.6 + u * 3.5, 0.2 + Math.cos(i) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { const u = lt - b(1) - 0.3; if (u < 0) return; const a = ease(u / 0.8); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(1100, 250, 720, 300, 30); ctx.fill();
        txt('它只是在按祖传方法铺床', 1460, 340, 46, '#c23f74');
        txt('你家狗狗睡前转几圈？', 1460, 440, 52, INK);
        ctx.globalAlpha = 1; });
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}

// 渲染某个镜头某一时刻的 3D 画面 + 镜头内图文 到 ctx
function drawShot(i, gt) {
  const sh = SHOTS[i], dur = sh.t1 - sh.t0, lt = gt - sh.t0;
  labels = [];
  const r = setup(sh.name, lt, dur, gt, sh.beats);
  const pos = new THREE.Vector3(...r.camPos);
  // 轻微的"斯坦尼康"浮动, 不做冲镜和抖动
  const amp = pos.distanceTo(new THREE.Vector3(...r.camTgt)) * 0.004;
  pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(...r.camTgt); camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  petals.visible = sh.name !== 'warm';
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
}
// 时间/空间跳转用叠化, 其余硬切
const DISSOLVE = { wild: 0.8, today: 1.0, pen: 0.6, safety: 0.6, normal: 0.6, end: 0.8 };
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const sh = SHOTS[i], lt = gt - sh.t0, dz = DISSOLVE[sh.name] || 0;
  if (i > 0 && lt < dz) {
    drawShot(i - 1, gt); tctx.drawImage(out, 0, 0);
    drawShot(i, gt);
    ctx.globalAlpha = 1 - smooth(lt / dz); ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1;
  } else drawShot(i, gt);
  drawChapter(gt);
  txt('动画演绎，仅供科普参考', W - 30, 44, 24, 'rgba(255,255,255,0.92)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt < 0.5) { ctx.fillStyle = `rgba(255,255,255,${1 - smooth(gt / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  if (gt > TL.dur - 1.2) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.2) / 1.2)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
