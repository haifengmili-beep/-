// 横屏 3D《狗狗尾巴往左摇和往右摇，意思不一样？》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeGirlE, makePerson, makeCat } from './lib.js';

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
const dogBed = new THREE.Group(); room.add(dogBed); dogBed.position.set(-3.4, 0, -1.6);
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


// ------------------------------------------------------------------ 公园草地 (开头 / 分清左右 / 机器狗 / 日常)
const park = new THREE.Group(); scene.add(park);
const clouds = [];
{
  const ground = mesh(new THREE.CircleGeometry(70, 64), std('#8fd27a'), false, true); ground.rotation.x = -Math.PI / 2; park.add(ground);
  const path_ = mesh(new THREE.PlaneGeometry(3.2, 70), std('#efd9b4'), false, true); path_.rotation.x = -Math.PI / 2; path_.rotation.z = 0.5; path_.position.set(6, 0.005, 0); park.add(path_);
  const r = rng(21), col = new THREE.Color();
  const N = 900, tufts = new THREE.InstancedMesh(rbox(0.06, 0.3, 0.06, 0.025), std('#ffffff'), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = 3.2 + r() * 12;
    e.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(Math.cos(a) * d, 0.12, Math.sin(a) * d), q, new THREE.Vector3(1, 0.6 + r() * 0.8, 1)); tufts.setMatrixAt(i, m4);
    tufts.setColorAt(i, col.set(['#5fb35a', '#74c464', '#4ea44f', '#8ed26f'][i % 4]));
  }
  tufts.castShadow = true; park.add(tufts);
  for (const [x, z, s, c] of [[-14, -24, 9, '#7cc46a'], [8, -28, 11, '#6db85f'], [24, -20, 8, '#86cc72'], [-30, -18, 10, '#79c368'], [-10, 26, 10, '#7cc46a'], [16, 24, 9, '#86cc72']]) {
    const hl = mesh(new THREE.SphereGeometry(s, 24, 16), std(c), false, true); hl.scale.y = 0.45; hl.position.set(x, -1, z); park.add(hl);
  }
  for (const [x, z, s] of [[-6.5, -6, 1.2], [6, -7.5, 1.5], [-9, -12, 1.8], [10, -4, 1.0], [3, -12, 1.4], [-7, 7, 1.3], [7, 8, 1.6], [0, 11, 1.2]]) {
    const tr = box(0.4 * s, 1.6 * s, 0.4 * s, '#a8724e', 0.05); tr.position.set(x, 0.8 * s, z); park.add(tr);
    const lv = box(1.7 * s, 1.5 * s, 1.7 * s, '#4fae62', 0.2); lv.position.set(x, 2.1 * s, z); park.add(lv);
    const lv2 = box(1.1 * s, 0.9 * s, 1.1 * s, '#67c473', 0.15); lv2.position.set(x + 0.2 * s, 3.0 * s, z); park.add(lv2);
  }
  const fr = rng(5);
  for (let i = 0; i < 70; i++) { const a = fr() * 6.28, d = 3.0 + fr() * 8; const f = box(0.14, 0.14, 0.14, ['#ff8fb1', '#ffd34d', '#ffffff', '#b28cff'][i % 4], 0.05); f.position.set(Math.cos(a) * d, 0.3 + fr() * 0.2, Math.sin(a) * d); park.add(f); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = box(2.2 - k * 0.5, 0.9, 1.2, '#ffffff', 0.4); b.castShadow = false; b.position.set(k * 1.1 - 1, k === 1 ? 0.4 : 0, 0); c.add(b); } c.userData.z = i % 2 ? -24 : 24; c.position.set(-20 + i * 8, 9 + (i % 3) * 1.5, c.userData.z); park.add(c); clouds.push(c); }
}
// 地上的左右箭头 (狗的右 = 世界 -x, 狗的左 = 世界 +x; 狗面朝 +z)
const RIGHT_C = '#2ea47c', LEFT_C = '#e8763c';
function arrowMesh(color) {
  const sh = new THREE.Shape(); sh.moveTo(0, -0.18); sh.lineTo(0.9, -0.18); sh.lineTo(0.9, -0.4); sh.lineTo(1.45, 0); sh.lineTo(0.9, 0.4); sh.lineTo(0.9, 0.18); sh.lineTo(0, 0.18); sh.closePath();
  const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), std(color), true, true);
  m.rotation.x = -Math.PI / 2; return m;
}
const arrows = new THREE.Group(); scene.add(arrows);
const arrowR = arrowMesh(RIGHT_C); arrowR.rotation.z = Math.PI; arrowR.position.set(-1.0, 0.02, 0.2); arrows.add(arrowR);   // 指向 -x
const arrowL = arrowMesh(LEFT_C); arrowL.position.set(1.0, 0.02, 0.2); arrows.add(arrowL);                                    // 指向 +x

// ------------------------------------------------------------------ 实验室 (2007: 笼子 + 摄像机; 刺激物在笼子前方 +z)
const lab = new THREE.Group(); scene.add(lab);
const recLight = mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3355' }), false, false);
{
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = '#efe6fa'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ddd0ef'; g.lineWidth = 4; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(10, 10);
  const f = mesh(new THREE.PlaneGeometry(40, 40), std('#ffffff', { map: tile }), false, true); f.rotation.x = -Math.PI / 2; lab.add(f);
  const bw = mesh(new THREE.PlaneGeometry(40, 12), std('#c9b5f2'), false, true); bw.position.set(0, 6, 9); bw.rotation.y = Math.PI; lab.add(bw);   // 刺激物身后的墙
  const bw2 = mesh(new THREE.PlaneGeometry(40, 12), std('#b99ae6'), false, true); bw2.position.set(0, 6, -9); lab.add(bw2);
  // 笼子: 底座 + 前/左右三面栏杆 + 顶框 (背面敞开, 方便从后面看尾巴)
  const cage = new THREE.Group(); lab.add(cage);
  const base = box(2.4, 0.12, 2.8, '#ffffff', 0.04); base.position.y = 0.06; cage.add(base);
  const barM = std('#8fa3c9', { roughness: 0.4, metalness: 0.3 });
  const W2 = 1.2, D2 = 1.4, HH = 2.2;
  for (let i = 0; i <= 10; i++) { const b = mesh(rbox(0.05, HH, 0.05, 0.02), barM); b.position.set(-W2 + i * 0.24, HH / 2, D2); cage.add(b); }
  for (const sx of [-1, 1]) for (let i = 0; i <= 11; i++) { const b = mesh(rbox(0.05, HH, 0.05, 0.02), barM); b.position.set(sx * W2, HH / 2, -D2 + i * 0.255); cage.add(b); }
  for (const [w, d, x, z] of [[2.45, 0.08, 0, D2], [2.45, 0.08, 0, -D2], [0.08, 2.85, W2, 0], [0.08, 2.85, -W2, 0]]) { const b = mesh(rbox(w, 0.08, d, 0.03), barM); b.position.set(x, HH, z); cage.add(b); }
  // 三脚架摄像机 (在笼子后方偏一侧, 对着尾巴)
  const cam = new THREE.Group(); cam.position.set(-2.0, 0, -2.2); cam.rotation.y = 0.6; lab.add(cam);
  for (let i = 0; i < 3; i++) { const l = box(0.05, 1.5, 0.05, '#3a3340', 0.02); const a = i / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.22, 0.72, Math.sin(a) * 0.22); l.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); cam.add(l); }
  const body = box(0.42, 0.32, 0.6, '#3a3340', 0.05); body.position.y = 1.55; cam.add(body);
  const lens = mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 20), std('#222', { roughness: 0.3 })); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.55, 0.4); cam.add(lens);
  recLight.position.set(0.14, 1.75, 0.2); cam.add(recLight);
  // 刺激物站的小台子
  const spot = mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.04, 40), std('#ffe3ef'), false, true); spot.position.set(1.7, 0.02, 3.4); lab.add(spot);
}

// ------------------------------------------------------------------ 科普台 (大脑 / 推测)
const stageG = new THREE.Group(); scene.add(stageG);
const brain = new THREE.Group(); scene.add(brain);
const brainL = [], brainR = [];   // 狗的左脑在 +x, 右脑在 -x
{
  const st_ = mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.4, 48), std('#c7b2f0'), false, true); st_.position.y = -0.18; stageG.add(st_);
  const fl = mesh(new THREE.CircleGeometry(50, 48), std('#e2d6f7'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.4; stageG.add(fl);
  const gyri = canvasTex(256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(190,90,130,0.55)'; g.lineWidth = 7; g.lineCap = 'round';
    const r = rng(4); for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; g.quadraticCurveTo(x + 20, y - 20, x, y); } g.stroke(); } });
  for (const sx of [1, -1]) {
    const m = mesh(rbox(0.95, 0.85, 1.4, 0.3), std('#f7a8c4', { map: gyri, emissive: new THREE.Color('#000000') }));
    m.position.set(sx * 0.52, 0, 0); brain.add(m); (sx > 0 ? brainL : brainR).push(m);
  }
}
const qMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { g.font = `bold 220px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = '#ffffff'; g.strokeText('?', 128, 136); g.fillStyle = '#8464c4'; g.fillText('?', 128, 136); }), transparent: true }));
qMark.scale.setScalar(1.3); scene.add(qMark);

// ------------------------------------------------------------------ 看视频 (2013): 电视里是一只狗的背影, 尾巴偏左或偏右
const tvs = [];
function makeTV() {
  const g = new THREE.Group(); scene.add(g);
  const tex = canvasTex(512, 320, () => {});
  const frame = box(2.5, 1.65, 0.16, '#3a3340', 0.06); frame.position.y = 1.45; g.add(frame);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 1.45, 0.085); g.add(scr);
  const stand = box(0.2, 0.65, 0.2, '#6b5a72', 0.04); stand.position.y = 0.32; g.add(stand);
  const foot = box(1.0, 0.08, 0.5, '#6b5a72', 0.03); foot.position.y = 0.04; g.add(foot);
  const tv = { g, tex }; tvs.push(tv); return tv;
}
// side: -1 偏左, +1 偏右 (视频里的狗背对观众, 画面右 = 它的右)
function drawTV(tv, side, t) {
  const g = tv.tex.userData.g, w = 512, h = 320;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd0f5'); gr.addColorStop(1, '#e6f4ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8fd27a'; g.fillRect(0, 220, w, 100);
  const cx = 256, by = 230;
  g.fillStyle = '#4a3a48';
  g.beginPath(); g.roundRect(cx - 70, by - 90, 140, 100, 22); g.fill();             // 身体 (背影)
  g.beginPath(); g.roundRect(cx - 60, by - 170, 120, 92, 22); g.fill();             // 头
  g.fillRect(cx - 72, by - 160, 22, 60); g.fillRect(cx + 50, by - 160, 22, 60);   // 垂耳
  for (const x of [-56, -20, 20, 56]) g.fillRect(cx + x - 12, by, 24, 30);       // 腿
  const a = side * 0.55 + 0.35 * Math.sin(t * 2 * Math.PI * 2.6);
  g.save(); g.translate(cx, by - 80); g.rotate(a); g.lineCap = 'round'; g.strokeStyle = '#4a3a48'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -95); g.stroke(); g.restore();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.roundRect(14, 14, 150, 54, 14); g.fill();
  g.font = `34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = side < 0 ? LEFT_C : RIGHT_C; g.fillText(side < 0 ? '偏左摇' : '偏右摇', 89, 43);
  g.fillStyle = (t % 1) < 0.5 ? '#ff3355' : 'rgba(0,0,0,0)'; g.beginPath(); g.arc(w - 34, 34, 12, 0, 7); g.fill();
  tv.tex.needsUpdate = true;
}
const tvMain = makeTV(), tvA = makeTV(), tvB = makeTV();

// ------------------------------------------------------------------ 角色
const dog = makeDog('doudou', 0); scene.add(dog.root);          // 主角豆豆
const dog2 = makeDog('doudou', 2); scene.add(dog2.root);        // 分屏用第二只 (同款)
const bigDog = makeDog('big', 3); scene.add(bigDog.root);       // 陌生大狗
const robot = makeDog('robot', 5); scene.add(robot.root);       // 机器狗
const honey = makeDog('honey', 7); scene.add(honey.root);       // 路上遇到的陌生狗
const girl = makeGirlE(); scene.add(girl.root);                 // 主人 (造型 E)
const stranger = makePerson(); scene.add(stranger.root);        // 陌生人
const cat = makeCat(); scene.add(cat.root);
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
// 右上角: 尾巴摆动角度仪 (按狗自己的左右; 指针 = 当前角度, 三角 = 摆动中心)
function gauge(a, side, age, title = '尾巴摆动角度') {
  if (age < 0) return;
  const k = ease(age / 0.5), cx = W - 270, cy = 300, R = 160;
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(cx - 220, cy - 230, 440, 330, 24); ctx.fill();
  txt(title, cx, cy - 196, 30, INK);
  txt('按狗狗自己的左右', cx, cy - 160, 22, '#9a7894');
  ctx.lineCap = 'butt';
  ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(232,118,60,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI * 1.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(46,164,124,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.5, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#d8c8de'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - R - 16); ctx.stroke(); ctx.setLineDash([]);
  txt('左', cx - R - 4, cy + 36, 34, LEFT_C); txt('右', cx + R + 4, cy + 36, 34, RIGHT_C);
  const ang = clamp(a * 1.1, -1.45, 1.45) - Math.PI / 2;
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (R - 10), cy + Math.sin(ang) * (R - 10)); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill();
  const sa = clamp(side * 1.1, -1.45, 1.45) - Math.PI / 2, col = side > 0.08 ? RIGHT_C : side < -0.08 ? LEFT_C : '#9a7894';
  ctx.save(); ctx.translate(cx + Math.cos(sa) * (R + 30), cy + Math.sin(sa) * (R + 30)); ctx.rotate(sa + Math.PI / 2);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-14, -10); ctx.lineTo(14, -10); ctx.fill(); ctx.restore();
  txt(side > 0.08 ? '摆动中心：偏右' : side < -0.08 ? '摆动中心：偏左' : '摆动中心：居中', cx, cy + 78, 30, col);
  ctx.globalAlpha = 1;
}
// 心跳曲线 (bpm 越高越密, 线条颜色表示紧张/放松)
function ecg(x, y, w, h, bpm, gt, color, label, age = 1) {
  if (age < 0) return;
  ctx.globalAlpha = ease(age / 0.5);
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  txt(label, x + 24, y + 34, 28, INK, null, 0, 'left');
  txt(`♥ ${Math.round(bpm)}`, x + w - 24, y + 34, 30, color, null, 0, 'right');
  ctx.save(); ctx.beginPath(); ctx.rect(x + 12, y + 56, w - 24, h - 66); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
  const per = 60 / bpm * 150, base = y + h - 40;
  for (let px = 0; px <= w - 24; px += 3) {
    const u = ((px + gt * 150) % per) / per;
    let v = 0; if (u > 0.3 && u < 0.36) v = -Math.sin((u - 0.3) / 0.06 * Math.PI) * 0.2; else if (u > 0.4 && u < 0.44) v = 0.15; else if (u > 0.44 && u < 0.5) v = -1; else if (u > 0.5 && u < 0.55) v = 0.35; else if (u > 0.62 && u < 0.74) v = -Math.sin((u - 0.62) / 0.12 * Math.PI) * 0.25;
    const yy = base + v * (h - 90);
    if (px === 0) ctx.moveTo(x + 12 + px, yy); else ctx.lineTo(x + 12 + px, yy);
  }
  ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
}
function walkIn(d, from, to, lt, T) {
  const k = smooth(lt / T);
  d.root.position.set(lerp(from[0], to[0], k), from[1], lerp(from[2], to[2], k));
  d.root.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return k < 1;
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);
// 2007 实验结果: 左侧卡片逐条累积
const RESULTS = [['owner', '主人：用力摇，偏右', RIGHT_C], ['stranger', '陌生人：偏右，幅度小', RIGHT_C], ['cat', '猫：偏右，摇得慢', RIGHT_C], ['bigdog', '陌生大狗：偏左', LEFT_C]];
// 各种情况下豆豆尾巴的参数 (wagSide 正 = 狗自己的右边)
const WAG = {
  owner:    { wag: 1.0, wagHz: 3.6, wagSide: 0.42 },
  stranger: { wag: 0.45, wagHz: 2.6, wagSide: 0.28 },
  cat:      { wag: 0.22, wagHz: 1.2, wagSide: 0.25 },
  bigdog:   { wag: 0.35, wagHz: 2.2, wagSide: -0.42 },
};

// 每个镜头: 机位从 cam0 缓慢运动到 cam1, lt 为镜头内时间, B 为该镜头内每句口播的起点
function setup(name, lt, dur, gt, B) {
  room.visible = park.visible = lab.visible = stageG.visible = brain.visible = arrows.visible = false;
  qMark.visible = false; tvs.forEach(t => t.g.visible = false);
  for (const c of [dog, dog2, bigDog, robot, honey, girl, stranger, cat]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 32;
  curtains.forEach((c, i) => { c.rotation.z = 0.03 * Math.sin(gt * 1.3 + i); c.scale.x = 1 + 0.06 * Math.sin(gt * 1.7 + i * 2); });
  clouds.forEach((c, i) => c.position.x = ((-20 + i * 8 + gt * 0.6) % 48 + 48) % 48 - 24);
  const p = lt / dur;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(p);
  const b = k => (B[k] ?? 1e9);
  const outdoors = () => { park.visible = true; setSky('#6fb3f2', '#e3f2ff'); hemi.color.set('#fffaf0'); hemi.groundColor.set('#8fc07a'); };
  switch (name) {
    case 'open': {      // 草地上开心摇尾巴; 狗在左三分之一, 右侧留字
      outdoors();
      dog.root.rotation.y = 0.5;
      dog.update(gt, { wag: 1, wagHz: 3.4, eyes: 'happy', tongue: 'pant', hop: 0.5, yaw: 0.2 });
      cam0 = [0.8, 2.0, 8.2]; cam1 = [0.6, 1.8, 7.0]; tgt0 = [2.0, 1.1, 0]; tgt1 = [1.7, 1.0, 0];
      L(() => { const u = lt - 0.6; if (u < 0) return; const k = ease(u / 0.6); ctx.globalAlpha = k;
        txt('摇尾巴 ＝ 开心？', 1380, 420 - 20 * (1 - k), 96, '#ffffff', INK, 14); ctx.globalAlpha = 1; });
      L(() => { if (lt > 2.4) pill('还真不一定', 1380, 560, 48, PINK, '#fff', lt - 2.4); });
      break;
    }
    case 'compare': {   // 从狗正后方略俯拍: 先偏右摇, 再偏左摇 (慢动作)
      outdoors();
      const right = lt < dur * 0.5, o = right ? { wag: 0.5, wagHz: 1.3, wagSide: 0.35 } : { wag: 0.5, wagHz: 1.3, wagSide: -0.35 };
      dog.update(gt, { ...o, yaw: 0.1 * Math.sin(lt), eyes: 'normal' });
      cam0 = [0, 3.6, -5.8]; cam1 = [0, 3.2, -5.0]; tgt0 = [0, 1.1, 0.2];
      L(() => gauge(dog.tailAngle(gt, o), o.wagSide, lt - 0.3));
      L(() => { const [x, y] = proj(dog.tailBase, [0, 0.9, 0]); pill(right ? '偏右摇' : '偏左摇', x + (right ? 180 : -180), y - 40, 48, right ? RIGHT_C : LEFT_C, '#fff', right ? lt - 0.5 : lt - dur * 0.5); });
      L(() => card('往右摇和往左摇，不一样？', lt - 0.8, 0, LAV));
      break;
    }
    case 'behind': {    // 镜头绕到狗身后, 地上出现"狗的左/右"两个箭头
      outdoors(); arrows.visible = true;
      const ak = ease((lt - 1.0) / 0.8); arrowR.scale.setScalar(Math.max(0.01, ak)); arrowL.scale.setScalar(Math.max(0.01, ak));
      const o = { wag: 0.4, wagHz: 2.0, wagSide: lt > b(1) + 2 ? 0.45 : 0 };
      dog.update(gt, { ...o, yaw: 0.12 * Math.sin(lt * 0.8) });
      const orb = lerp(-1.1, 0, smooth(lt / 3.5));   // 从侧后方绕到正后方
      L(() => { const [x, y] = projW(-1.9, 0.05, 0.2); pill('狗的右', x, y + 60, 46, RIGHT_C, '#fff', lt - 1.4); });
      L(() => { const [x, y] = projW(1.9, 0.05, 0.2); pill('狗的左', x, y + 60, 46, LEFT_C, '#fff', lt - 1.4); });
      L(() => card('左右按狗狗自己的身体算', lt - 0.8, 0, LAV));
      L(() => card('站在它身后：它的右 ＝ 你的右', lt - b(1) - 0.5, 1, RIGHT_C));
      L(() => { if (lt > b(1) + 2) gauge(dog.tailAngle(gt, o), o.wagSide, lt - b(1) - 2); });
      return { camPos: [Math.sin(orb) * 5.8, 3.2, -Math.cos(orb) * 5.8], camTgt: [0, 0.9, 0.3] };
    }
    case 'front': {     // 环绕 180 度转到正面: 箭头在画面里对调
      outdoors(); arrows.visible = true; arrowR.scale.setScalar(1); arrowL.scale.setScalar(1);
      const o = { wag: 0.45, wagHz: 2.0, wagSide: 0.45 };
      dog.update(gt, { ...o, yaw: 0.1 * Math.sin(lt * 0.8), look: 0.3 * Math.sin(lt * 0.7), eyes: lt > 6 && lt < 9 ? 'happy' : 'normal' });
      const k = smooth(lt / 4.0), orb = lerp(0, Math.PI, k);
      L(() => { const [x, y] = projW(-1.9, 0.05, 0.2); pill('狗的右', x, y + 60, 46, RIGHT_C, '#fff', 1); });
      L(() => { const [x, y] = projW(1.9, 0.05, 0.2); pill('狗的左', x, y + 60, 46, LEFT_C, '#fff', 1); });
      L(() => card('面对面看，方向正好相反', lt - 4.2, 0, LAV));
      L(() => { if (lt > 5.0) { const [x, y] = proj(dog.tailBase, [0, 0.8, 0]); pill('它往自己右边偏 → 你看是往左', x - 420, y + 40, 38, '#ffffff', INK, lt - 5.0); } });
      L(() => card('后面说的左右，都是狗狗自己的', lt - b(1) - 0.3, 1, PINK));
      return { camPos: [-Math.sin(orb) * 6.2, lerp(3.2, 2.2, k), -Math.cos(orb) * 6.2], camTgt: [0, 1.0, 0.3] };
    }
    case 'lab': case 'owner': case 'stranger': case 'cat': case 'bigdog': {   // 2007 实验: 笼子 + 依次出现的四种情况
      lab.visible = true; setSky('#c9b5f2', '#f3ecff'); hemi.color.set('#fff6fb');
      recLight.visible = (gt % 1) < 0.5;
      dog.root.position.set(0, 0.12, 0);
      const ri = RESULTS.findIndex(r => r[0] === name);
      if (name === 'lab') {
        dog.update(gt, { wag: 0.3, wagHz: 1.6, yaw: 0.5 * Math.sin(lt * 0.6), look: Math.sin(lt * 0.6) });
        // 第二句: 四种情况依次在台子上"闪现"成半透明预告 —— 这里用左侧卡片交代, 画面保持安静
        const s1 = b(1), s2 = b(2);
        if (lt < s1) { cam0 = [7.5, 6.5, -7.5]; cam1 = [6.2, 5.2, -6.2]; tgt0 = [0, 0.8, 1.2]; move = smooth(lt / s1); }
        else if (lt < s2) { cam0 = [-3.2, 3.6, -6.0]; cam1 = [-2.6, 3.2, -5.2]; tgt0 = [0.9, 1.0, 1.8]; move = smooth((lt - s1) / (s2 - s1)); }
        else { cam0 = [3.6, 2.4, -4.6]; cam1 = [2.9, 2.0, -3.3]; tgt0 = [0.6, 1.2, -0.4]; tgt1 = [0.2, 1.1, -0.2]; move = smooth((lt - s2) / (dur - s2)); }
        L(() => { if (lt < s1) { card('2007年 · 意大利', lt - 0.8, 0, LAV); card('巴里大学 ＋ 的里雅斯特大学', lt - 2.0, 1, LAV); card('期刊《当代生物学》', lt - 3.6, 2, LAV); } });
        const four = ['① 自己的主人', '② 一个陌生人', '③ 一只猫', '④ 一只陌生的强势大狗'];
        L(() => { if (lt >= s1) { card('30只家养狗 · 待在笼子里', lt - s1 - 0.3, 0, PINK); four.forEach((s, i) => card(s, lt - s1 - 3.2 - i * 1.7, i + 1, i === 3 ? LEFT_C : RIGHT_C, 34)); } });
        L(() => { if (lt >= s2) { const [x, y] = proj(recLight); pill('REC · 测尾巴摆动角度', x - 40, y - 70, 36, RED, '#fff', lt - s2 - 0.3); } });
      } else {
        const o = WAG[name];
        const ex = { owner: { eyes: 'happy', tongue: 'pant', hop: 0.5, ears: 0.3 }, stranger: { look: 0.2, tilt: 0.12 }, cat: { tilt: 0.3 * Math.sin(lt), look: -0.2 }, bigdog: { ears: -0.6, scared: 0.12, brow: 1 } }[name];
        dog.update(gt, { ...o, ...ex });
        // 刺激物: 从侧面走到台子上, 面对笼子 (-z)
        const enter = (c, from, upd) => { const w = walkIn(c, from, [1.7, 0, 3.4], lt, 1.3); if (!w) c.root.rotation.y = Math.PI + 0.45; upd(w); };
        if (name === 'owner') enter(girl, [-4, 0, 3.8], w => girl.update(gt, { walk: w ? 1 : 0, wave: !w, headYaw: 0 }));
        if (name === 'stranger') enter(stranger, [4, 0, 3.8], w => stranger.update(gt, { headYaw: 0.2 * Math.sin(lt) }));
        if (name === 'cat') { enter(cat, [4, 0, 3.8], w => {}); cat.root.scale.setScalar(0.8); cat.update(gt, { walk: lt < 1.3 ? 1 : 0, yaw: 0.3 * Math.sin(lt * 0.8), eyes: 'half', mouth: 'flat' }); }
        if (name === 'bigdog') { enter(bigDog, [-4.5, 0, 3.9], w => bigDog.update(gt, { walk: w ? 1 : 0, wag: 0.15, wagHz: 1, ears: 0.6, brow: -1, eyes: 'normal', pitch: -0.1 })); bigDog.root.scale.setScalar(1.45); }
        // 从笼子后方 (略偏一侧, 高机位) 看尾巴 + 前方刺激物; 狗在画面右侧, 左侧留给卡片
        cam0 = [2.9, 2.8, -6.6]; cam1 = [2.6, 2.6, -5.9]; tgt0 = [0.4, 1.45, 2.0]; tgt1 = [0.5, 1.4, 2.0];
        L(() => gauge(dog.tailAngle(gt, o), o.wagSide, lt - 0.6));
        RESULTS.forEach(([n, s, c], i) => { if (i <= ri) L(() => card(s, i < ri ? 1 : lt - 1.2, i, c)); });
      }
      break;
    }
    case 'brain': {     // 大脑示意: 从身后看, 狗的左脑 (画面左) 管"想靠近" → 交叉连到右半边 → 尾巴偏右
      stageG.visible = true; brain.visible = true; setSky('#a98ae0', '#e3d6fa');
      const s1 = b(1), phaseW = lt > s1 + (dur - s1) * 0.55;   // 第二句后半: 想后退
      const app = lt > s1 && !phaseW, wd = phaseW;
      const o = app ? { wag: 0.8, wagHz: 3, wagSide: 0.45 } : wd ? { wag: 0.35, wagHz: 2, wagSide: -0.45 } : { wag: 0.3, wagHz: 1.6 };
      dog.update(gt, { ...o, ears: wd ? -0.5 : 0, eyes: app ? 'happy' : 'normal' });
      brain.position.set(0, 3.1 + 0.08 * Math.sin(gt * 1.5), 0.5); brain.rotation.y = 0.1 * Math.sin(gt * 0.6);
      const glowL = lt < s1 ? 0.5 + 0.5 * smooth((lt - 2.5) / 0.8) * (0.5 + 0.5 * Math.sin(gt * 4)) : app ? 1 : 0.15;
      const glowR = lt < s1 ? 0.5 + 0.5 * smooth((lt - 4.5) / 0.8) * (0.5 + 0.5 * Math.sin(gt * 4 + 2)) : wd ? 1 : 0.15;
      brainL[0].material.emissive.set(RIGHT_C).multiplyScalar(0.55 * glowL); brainR[0].material.emissive.set(LEFT_C).multiplyScalar(0.55 * glowR);
      cam0 = [0, 3.0, -8.4]; cam1 = [0, 2.9, -7.6]; tgt0 = [0, 1.95, 0.4];
      L(() => { const [x, y] = proj(brainL[0], [0, 0.6, 0]); pill('左脑：想靠近', x - 120, y - 40, 40, RIGHT_C, '#fff', lt - 2.5); });
      L(() => { const [x, y] = proj(brainR[0], [0, 0.6, 0]); pill('右脑：想躲开', x + 120, y - 40, 40, LEFT_C, '#fff', lt - 4.5); });
      // 交叉连线: 左脑 → 身体右半边 (画面右)
      L(() => { if (lt < s1 + 0.4) return;
        const k = ease((lt - s1 - 0.4) / 1.2), from = app ? brainL[0] : brainR[0], col = app ? RIGHT_C : LEFT_C;
        const [x0, y0] = proj(from, [0, -0.3, 0]), [x1, y1] = projW(app ? -0.55 : 0.55, 1.1, -0.4);
        ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -gt * 60; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0, lerp(y0, y1, 0.5), x1, lerp(y0, y1, 0.5), lerp(x0, x1, k), lerp(y0, y1, k)); ctx.stroke(); ctx.setLineDash([]);
        const [tx, ty] = proj(dog.tailBase, [0, 0.8, 0]);
        pill(app ? '想靠近 → 尾巴偏右' : '想后退、紧张 → 尾巴偏左', tx + (app ? 260 : -260), ty + 40, 40, col, '#fff', lt - s1 - 1.4 - (wd ? (dur - s1) * 0.55 : 0));
      });
      L(() => card('一种推测', lt - 0.8, 0, '#9a7894'));
      L(() => card('大脑控制身体是交叉的', lt - s1 - 0.3, 1, LAV));
      L(() => { if (lt > s1) gauge(dog.tailAngle(gt, o), o.wagSide || 0, lt - s1 - 1.0); });
      break;
    }
    case 'doubt': {     // 推测: 大脑变暗淡出, 狗歪头, 头顶问号
      stageG.visible = true; setSky('#a98ae0', '#e3d6fa');
      dog.root.rotation.y = -0.5;
      dog.update(gt, { wag: 0.3, wagHz: 1.5, tilt: 0.35 * Math.sin(lt * 0.9), look: 0.4 * Math.sin(lt * 0.9) });
      qMark.visible = true; qMark.position.set(0.9, 2.5 + 0.1 * Math.sin(gt * 2), 0); qMark.material.rotation = 0.12 * Math.sin(gt * 1.7);
      cam0 = [-1.6, 2.2, 7.2]; cam1 = [-1.2, 2.0, 6.2]; tgt0 = [-1.4, 1.2, 0];
      L(() => card('只是推测', lt - 0.4, 0, '#9a7894'));
      L(() => card('研究没有直接测大脑', lt - 2.4, 1, RED));
      L(() => card('有学者觉得这个解释太简单', lt - 5.0, 2, RED));
      break;
    }
    case 'video': {     // 2013: 穿背心看屏幕, 过肩镜头
      room.visible = true; hemi.intensity = 1.3; sun.intensity = 1.8;
      tvMain.g.visible = true; tvMain.g.position.set(0, 0, -1.6);
      const side = Math.floor(lt / 3) % 2 ? 1 : -1; drawTV(tvMain, side, gt);
      dog.root.position.set(0, 0, 1.4); dog.root.rotation.y = Math.PI;
      dog.update(gt, { vest: true, wag: 0.3, wagHz: 1.8, yaw: 0.06 * Math.sin(lt), pitch: -0.05 });
      cam0 = [-2.6, 3.0, 7.6]; cam1 = [-2.2, 2.8, 6.8]; tgt0 = [0.1, 1.2, -0.8];
      L(() => card('2013年 · 同一个团队', lt - 0.5, 0, LAV));
      L(() => card('43只狗看视频', lt - 3.0, 1, PINK));
      L(() => card('视频里的狗：偏左摇 / 偏右摇', lt - 5.2, 2, PINK, 32));
      L(() => card('穿上测心跳的背心', lt - 8.0, 3, ORANGE));
      L(() => ecg(W - 520, 70, 440, 200, 92 + 10 * Math.sin(lt), gt, PINK, '心跳', lt - 8.2));
      break;
    }
    case 'splitv': {    // 左右分屏: 左边看偏左摇 → 心跳快、耳朵后贴; 右边看偏右摇 → 放松
      room.visible = true; hemi.intensity = 1.3; sun.intensity = 1.8;
      tvA.g.visible = tvB.g.visible = true; tvA.g.position.set(-2.4, 0, -1.6); tvB.g.position.set(2.4, 0, -1.6);
      drawTV(tvA, -1, gt); drawTV(tvB, 1, gt);
      dog.root.position.set(-2.4, 0, 1.4); dog.root.rotation.y = Math.PI;
      dog2.root.position.set(2.4, 0, 1.4); dog2.root.rotation.y = Math.PI;
      dog.update(gt, { vest: true, scared: 0.3, ears: -0.7, wag: 0.1, wagHz: 1, yaw: 0.25 * Math.sin(lt * 3.1) });
      dog2.update(gt, { vest: true, wag: 0.4, wagHz: 1.5, tongue: 'pant', eyes: (lt % 5) < 2 ? 'happy' : 'normal' });
      cam0 = [0, 3.4, 10.4]; cam1 = [0, 3.2, 9.6]; tgt0 = [0, 1.1, -0.4];
      L(() => { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(W / 2 - 3, 0, 6, 860); });
      L(() => ecg(140, 60, 420, 190, 128 + 6 * Math.sin(lt * 2), gt, LEFT_C, '看到偏左摇', lt - 0.4));
      L(() => ecg(W - 560, 60, 420, 190, 86 + 3 * Math.sin(lt), gt, RIGHT_C, '看到偏右摇', lt - 0.4));
      L(() => pill('心跳变快，更紧张', W * 0.25, 320, 38, LEFT_C, '#fff', lt - 1.5));
      L(() => pill('放松得多', W * 0.75, 320, 38, RIGHT_C, '#fff', lt - 3.5));
      L(() => { if (lt > b(1)) { const k = ease((lt - b(1) - 0.3) / 0.5); ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(W / 2 - 520, 400, 1040, 150, 26); ctx.fill();
        txt('不代表狗狗在故意用尾巴传话', W / 2, 448, 44, INK); txt('可能只是情绪带出来的身体反应', W / 2, 508, 36, '#9a7894'); ctx.globalAlpha = 1; } });
      break;
    }
    case 'robot': {     // 加拿大机器狗实验: 结果不太一样
      outdoors();
      robot.root.position.set(0.6, 0, 0); robot.root.rotation.y = -0.3;
      robot.update(gt, { wag: 0.6, wagHz: 2.6, wagSide: -0.45, eyes: 'normal' });
      const w = walkIn(honey, [-6.5, 0, 2.4], [6.0, 0, 2.0], lt, dur);
      honey.update(gt, { walk: 1, wag: 0.5, wagHz: 2.5, yaw: lt > 2 && lt < 4 ? 0.5 : 0, look: 0.5 });
      cam0 = [0.0, 2.6, 9.2]; cam1 = [0.6, 2.4, 8.2]; tgt0 = [0.8, 1.0, 0.5];
      L(() => { const [x, y] = proj(robot.root, [0, 2.4, 0]); pill('机器狗', x, y, 40, SKY, '#fff', lt - 0.5); });
      L(() => card('加拿大 · 机器狗实验', lt - 0.4, 0, SKY));
      L(() => card('结果不太一样', lt - 3.0, 1, ORANGE));
      L(() => card('还没有定论', lt - 5.0, 2, RED));
      break;
    }
    case 'whole': {     // 看整体: 尾巴高低 / 耳朵 / 身体, 依次标出
      outdoors();
      dog.root.rotation.y = -1.0;
      const s1 = b(1), seg = (dur - s1) / 3, st = lt < s1 ? -1 : Math.min(2, Math.floor((lt - s1) / seg));
      const tense = lt > s1 && ((lt - s1) % seg) > seg * 0.5;   // 每一项后半段换成"紧张"版
      const o = { wag: tense ? 0.15 : 0.6, wagHz: tense ? 1 : 2.6 };
      if (st === 0) o.tailUp = tense ? -0.9 : 0.25;
      if (st === 1) o.ears = tense ? -0.9 : 0.2;
      if (st === 2) o.scared = tense ? 0.35 : 0;
      dog.update(gt, { ...o, eyes: tense ? 'normal' : 'happy', tongue: tense ? 'in' : 'pant' });
      const focus = [[0, 1.6, -0.7], [0, 2.0, 0.8], [0, 1.0, 0]][Math.max(0, st)];
      if (lt < s1) { cam0 = [-5.6, 2.4, 5.0]; cam1 = [-5.0, 2.2, 4.4]; tgt0 = [-1.2, 1.0, 0]; move = smooth(lt / s1); }
      else { cam0 = [-4.8, 2.4, 4.4]; tgt0 = focus.map((v, i) => v + [-1.0, 0, 0][i]); move = 0; }
      L(() => card('别只盯着尾巴往哪边摇', lt - 0.5, 0, PINK));
      L(() => card('研究靠摄像机测角度，肉眼不一定看得出', lt - 3.5, 1, '#9a7894', 32));
      if (lt > s1) {
        const items = [['尾巴：放得高 还是 低', SKY], ['耳朵：放松 还是 后贴', SKY], ['身体：放松 还是 僵硬', SKY]];
        items.forEach(([s, c], i) => { if (i <= st) L(() => card(s, i < st ? 1 : lt - s1 - i * seg, i + 2, c)); });
        L(() => { const anchor = [[0, 1.4, -1.1], [0.55, 1.9, 0.75], [0, 0.9, 0]][st]; const [x, y] = proj(dog.root, anchor);
          pill(tense ? '紧张' : '放松', x, y - 60, 40, tense ? LEFT_C : RIGHT_C, '#fff', ((lt - s1) % seg) - (tense ? seg * 0.5 : 0) - 0.1); });
      }
      break;
    }
    case 'meet': {      // 遇到陌生狗: 就算在摇尾巴, 也先别急着伸手摸
      outdoors();
      girl.root.position.set(-1.2, 0, 0.2); girl.root.rotation.y = 1.2; girl.update(gt, { headYaw: -0.2, look: 0.4 });
      honey.root.position.set(1.0, 0, 0.6); honey.root.rotation.y = -1.6;
      honey.update(gt, { wag: 0.7, wagHz: 3, yaw: 0.2, look: -0.3 });
      cam0 = [0.2, 2.6, 8.6]; cam1 = [0.0, 2.3, 7.4]; tgt0 = [-0.6, 1.3, 0.3];
      L(() => card('陌生狗狗在摇尾巴', lt - 0.3, 0, SKY));
      L(() => card('先别急着伸手摸', lt - 2.0, 1, RED));
      L(() => { const [x, y] = proj(girl.hand, [0, 0.2, 0]); pill('✋ 先等等', x, y - 60, 36, '#ffffff', INK, lt - 2.4); });
      break;
    }
    case 'end': {       // 结尾: 主人和豆豆, 豆豆偏右摇着尾巴看镜头; 右侧留给结束语
      room.visible = true; hemi.color.set('#ffe6d6'); drawWindow(gt, 'day');
      girl.root.position.set(-2.6, 0, 0.0); girl.root.rotation.y = 0.5; girl.update(gt, { wave: lt > 1.0, headYaw: 0.1 });
      dog.root.position.set(-0.9, 0, 0.6); dog.root.rotation.y = 0.1;
      dog.update(gt, { wag: 0.9, wagHz: 3.2, wagSide: 0.35, eyes: (lt % 4) < 2 ? 'happy' : 'normal', tongue: 'pant', lookY: 0.3, hop: lt > 2 ? 0.3 : 0 });
      move = smooth(lt / dur);
      cam0 = [0.6, 2.0, 7.2]; cam1 = [1.0, 2.4, 8.6]; tgt0 = [0.8, 1.3, 0]; tgt1 = [1.2, 1.4, 0];
      hearts.forEach((h, i) => { if (i > 7) return; h.visible = lt > 1.5; const u = (lt * 0.25 + i / 8) % 1; h.position.set(-1.6 + Math.sin(i * 2.1) * 1.8, 0.6 + u * 3.5, 0.4 + Math.cos(i) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { const u = lt - 0.4; if (u < 0) return; const a = ease(u / 0.8); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(1080, 240, 760, 330, 30); ctx.fill();
        txt('你注意过狗狗尾巴', 1460, 320, 54, INK); txt('偏哪边吗？', 1460, 395, 54, INK);
        txt('评论区告诉我 · 关注我，一起读懂狗狗', 1460, 490, 34, '#c23f74');
        ctx.globalAlpha = 1; });
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}

function drawShot(i, gt) {
  const sh = SHOTS[i], dur = sh.t1 - sh.t0, lt = gt - sh.t0;
  labels = [];
  const r = setup(sh.name, lt, dur, gt, sh.beats);
  camera.updateProjectionMatrix();
  const pos = new THREE.Vector3(...r.camPos);
  const amp = pos.distanceTo(new THREE.Vector3(...r.camTgt)) * 0.004;   // 轻微的斯坦尼康浮动
  pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(...r.camTgt); camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
}
// 时间/空间跳转用叠化, 其余硬切
const DISSOLVE = { behind: 0.6, lab: 0.8, brain: 0.8, video: 0.8, robot: 0.6, whole: 0.6, end: 0.8 };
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
  txt('动画演绎，仅供科普参考', W - 30, 40, 24, 'rgba(255,255,255,0.92)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt < 0.4) { ctx.fillStyle = `rgba(255,255,255,${1 - smooth(gt / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  if (gt > TL.dur - 1.2) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.2) / 1.2)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
