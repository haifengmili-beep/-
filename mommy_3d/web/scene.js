// 《假如妈妈每分钟想你一次》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 次数起, 次数止, 字幕, 英文, 时钟, 妈妈状态]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'leave', 0, 1, '第1分钟：刚走出家门\n就开始想你了', 'Minute 1: She just left home — and already misses you.', '08:01', '回头看家'],
  [3.4, 'photos', 1, 10, '第10分钟：上班偷偷翻相册\n手机里全是你的照片', 'Minute 10: A secret peek at the album. Every photo is you.', '08:10', '偷看照片'],
  [3.4, 'meeting', 10, 60, '第60分钟：开会讲报告\n白板上画满了你', 'Minute 60: In the meeting, the whiteboard fills up with you.', '09:00', '开会走神'],
  [3.6, 'street', 60, 240, '第4小时：午休出门\n想你的泡泡飘满整条街', 'Hour 4: Lunch break. Missing-you bubbles fill the street.', '12:00', '泡泡溢出'],
  [3.8, 'rush', 240, 480, '第8小时：终于下班了！\n一路狂奔回家', 'Hour 8: Finally off work! She sprints all the way home.', '17:00', '冲刺回家'],
  [4.8, 'why', 0, 0, '想念，是大脑在回放和你的回忆\n每想一次，心里就暖一下', 'Missing someone is the brain replaying memories with them.', '', ''],
  [5.0, 'home', 480, 480, '原来你也一直在家等她\n猫能听出主人的声音', "Turns out you were waiting too. Cats can recognize their owner's voice.", '17:30', '到家啦'],
  [3.8, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我妈也这样', '全是猫哈哈哈', '想你+1', '下班冲刺！', '破防了', '泪目', '这就是爱', '我也想我家猫了',
  '给妈妈打电话了', 'awsl', '+1', '泡泡好可爱', '满城都是你', '跑起来了！', '猫：快回来'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';
const countAt = (sc, lt) => lerp(sc[2], sc[3], clamp(lt / (sc[0] * 0.8)));

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 小图标: 方块猫脸 / 妈妈脸 (泡泡里、思考云里用)
function miniCat(g, cx, cy, s) {
  g.fillStyle = '#f294b5';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * s * 0.95, cy - s * 0.55); g.lineTo(cx + sx * s * 0.75, cy - s * 1.25); g.lineTo(cx + sx * s * 0.2, cy - s * 0.75); g.fill(); }
  g.fillStyle = '#fde0e9'; g.strokeStyle = '#e07aa0'; g.lineWidth = s * 0.08;
  g.beginPath(); g.roundRect(cx - s, cy - s * 0.8, s * 2, s * 1.65, s * 0.18); g.fill(); g.stroke();
  for (const sx of [-1, 1]) {
    const ex = cx + sx * s * 0.45, ey = cy - s * 0.12;
    g.fillStyle = '#1b1218'; g.fillRect(ex - s * 0.22, ey - s * 0.28, s * 0.44, s * 0.52);
    g.fillStyle = '#fff'; g.fillRect(ex - s * 0.15, ey - s * 0.21, s * 0.15, s * 0.15); g.fillRect(ex + s * 0.04, ey + s * 0.06, s * 0.08, s * 0.08);
    g.fillStyle = 'rgba(238,92,138,0.75)'; g.fillRect(cx + sx * s * 0.72 - s * 0.14, cy + s * 0.3, s * 0.28, s * 0.13);
  }
  g.fillStyle = '#f5b39c'; g.fillRect(cx - s * 0.24, cy + s * 0.26, s * 0.48, s * 0.3);
  g.fillStyle = '#ea6e93'; g.fillRect(cx - s * 0.13, cy + s * 0.22, s * 0.26, s * 0.13);
  g.strokeStyle = '#a3466c'; g.lineWidth = s * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - s * 0.18, cy + s * 0.42); g.lineTo(cx - s * 0.09, cy + s * 0.48); g.lineTo(cx, cy + s * 0.42); g.lineTo(cx + s * 0.09, cy + s * 0.48); g.lineTo(cx + s * 0.18, cy + s * 0.42); g.stroke();
}
function miniMom(g, cx, cy, s) {
  g.fillStyle = '#6b4134'; g.beginPath(); g.roundRect(cx - s * 1.05, cy - s * 1.0, s * 2.1, s * 2.2, s * 0.35); g.fill();
  g.fillStyle = '#f7d3bd'; g.beginPath(); g.roundRect(cx - s * 0.8, cy - s * 0.65, s * 1.6, s * 1.5, s * 0.3); g.fill();
  g.fillStyle = '#6b4134'; g.beginPath(); g.roundRect(cx - s * 0.85, cy - s * 0.85, s * 1.7, s * 0.45, s * 0.15); g.fill();
  for (const sx of [-1, 1]) {
    const ex = cx + sx * s * 0.36, ey = cy + s * 0.05;
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex, ey, s * 0.15, s * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - s * 0.05, ey - s * 0.07, s * 0.06, 0, 7); g.fill();
    g.fillStyle = 'rgba(246,128,150,0.6)'; g.beginPath(); g.ellipse(cx + sx * s * 0.55, cy + s * 0.38, s * 0.15, s * 0.08, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#d2556f'; g.lineWidth = s * 0.08; g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy + s * 0.35, s * 0.18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  g.fillStyle = '#ff7aa6';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.55, cy - s * 0.85); g.lineTo(cx + s * 0.55 + sx * s * 0.32, cy - s * 1.05); g.lineTo(cx + s * 0.55 + sx * s * 0.32, cy - s * 0.65); g.fill(); }
}
// 想你泡泡贴图 (4 种底色 + 爱心款)
const BUB_COLS = ['#ffffff', '#ffe1ec', '#dff0ff', '#fff5c8'];
const bubTex = BUB_COLS.map(c => canvasTex(256, 256, (g) => {
  g.fillStyle = c; g.globalAlpha = 0.94; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = '#f27aa6'; g.lineWidth = 9; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(70, 66, 22, 12, -0.7, 0, 7); g.fill();
  miniCat(g, 128, 140, 56);
}));
bubTex.push(heartTex);

// ------------------------------------------------------------------ 卧室 (后墙中间留门洞)
const room = new THREE.Group(); scene.add(room);
let doorPivot;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallM = std('#f2a7c3');
  for (const [w, h, x, y] of [[8, 9, -4.0, 4.5], [7, 9, 4.5, 4.5], [1.0, 6.6, 0.5, 5.7]]) {
    const p = mesh(new THREE.PlaneGeometry(w, h), wallM, false, true); p.position.set(x, y, -3.4); room.add(p);
  }
  const hall = mesh(new THREE.PlaneGeometry(3, 3), std('#ffe7b8', { emissive: new THREE.Color('#ffe7b8'), emissiveIntensity: 0.4 }), false, true);
  hall.position.set(0.5, 1.5, -5.2); room.add(hall);
  for (const [w, h, x, y] of [[0.14, 2.5, -0.05, 1.2], [0.14, 2.5, 1.05, 1.2], [1.24, 0.14, 0.5, 2.43]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.36); room.add(f); }
  doorPivot = new THREE.Group(); doorPivot.position.set(0.0, 0, -3.4); room.add(doorPivot);
  const door = box(1.0, 2.3, 0.08, '#c9a3ec', 0.03); door.position.set(0.5, 1.15, 0); doorPivot.add(door);
  const pane = box(0.6, 0.7, 0.1, '#e4d0fa', 0.03); pane.position.set(0.5, 1.6, 0); doorPivot.add(pane);
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#f2c14e', { metalness: 0.4, roughness: 0.4 })); knob.position.set(0.88, 1.1, 0.07); doorPivot.add(knob);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(2.3, 2.5, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.2, 0.14, 2.3, 3.33], [2.2, 0.14, 2.3, 1.67], [0.14, 1.8, 1.25, 2.5], [0.14, 1.8, 3.35, 2.5], [0.08, 1.6, 2.3, 2.5]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.0, 0.45, -2.5); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.0, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.65]) { const a = box(0.36, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.6, -1.4]) { const c = box(1.0, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.08 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.4, 0.015, 0.6); room.add(rug);
  const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(-1.4, 0.1, 1.6); room.add(bowl);
}

// ------------------------------------------------------------------ 办公室 (桃色墙 + 落地窗 + 白板 + 桌子)
const office = new THREE.Group(); scene.add(office);
const wbTex = canvasTex(640, 400, () => {}), monTex = canvasTex(320, 200, () => {});
let cityGlass, papers = [];
{
  const carpet = mesh(new THREE.PlaneGeometry(16, 16), std('#9fd6c4'), false, true); carpet.rotation.x = -Math.PI / 2; office.add(carpet);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffb59a'), false, true); backW.position.set(0, 4.5, -3.4); office.add(backW);
  for (const sx of [-1, 1]) { const s_ = mesh(new THREE.PlaneGeometry(10, 9), std('#c3a6ee'), false, true); s_.rotation.y = -sx * Math.PI / 2; s_.position.set(sx * 3.8, 4.5, 1.6); office.add(s_); }
  const city = canvasTex(1024, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb2f2'); gr.addColorStop(1, '#cfe7fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9e80'];
    g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 6; i++) { const x = r() * w, y = 40 + r() * 90; g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 34, 20, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 54) { const bh = 110 + r() * 200; g.fillStyle = cols[(x / 54) % 6 | 0]; g.fillRect(x, h - bh, 50, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 7; wx < x + 44; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  city.wrapS = THREE.RepeatWrapping; city.repeat.set(0.6, 1);
  cityGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: city }));
  cityGlass.position.set(-1.6, 3.0, -3.38); office.add(cityGlass);
  for (const [w, h, x, y] of [[3.7, 0.16, -1.6, 4.25], [3.7, 0.16, -1.6, 1.75], [0.16, 2.6, -3.4, 3.0], [0.16, 2.6, 0.2, 3.0], [0.1, 2.4, -1.6, 3.0]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); office.add(f);
  }
  // 白板
  const wbF = box(2.5, 1.65, 0.08, '#ffffff', 0.04); wbF.position.set(1.9, 2.75, -3.34); office.add(wbF);
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.5), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.5 })); wb.position.set(1.9, 2.75, -3.29); office.add(wb);
  const tray = box(2.2, 0.06, 0.14, '#b9b3c9', 0.02); tray.position.set(1.9, 1.9, -3.25); office.add(tray);
  // 桌子 + 显示器 + 杯子 + 绿植
  const top = box(2.6, 0.1, 1.1, '#ffffff', 0.03); top.position.set(0, 1.12, 0.35); office.add(top);
  const front = box(2.5, 0.9, 0.06, '#f7d36b', 0.03); front.position.set(0, 0.6, 0.88); office.add(front);
  for (const sx of [-1, 1]) { const l = box(0.08, 1.08, 1.0, '#f7d36b', 0.02); l.position.set(sx * 1.22, 0.56, 0.35); office.add(l); }
  const mon = box(1.0, 0.62, 0.06, '#3a3048', 0.03); mon.position.set(-0.75, 1.62, 0.25); mon.rotation.y = 0.5; office.add(mon);
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.54), new THREE.MeshBasicMaterial({ map: monTex })); ms.position.set(0, 0, 0.035); mon.add(ms);
  const mst = box(0.1, 0.3, 0.1, '#3a3048', 0.02); mst.position.set(-0.75, 1.3, 0.22); office.add(mst);
  const mug = mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 20), std('#7fb6ec')); mug.position.set(0.95, 1.27, 0.5); office.add(mug);
  const pot = box(0.5, 0.55, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.28, -2.6); office.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.14, 1.0, 0.14, '#5aae73', 0.04); l.position.set(3.05 + i * 0.05, 1.0, -2.6); l.rotation.z = -0.7 + i * 0.23; office.add(l); }
  const pm = std('#ffffff', { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const p = mesh(new THREE.PlaneGeometry(0.32, 0.42), pm); office.add(p); papers.push(p); }
}
function drawMonitor(t) {
  const g = monTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#8fc6f5'; g.fillRect(0, 0, 320, 26);
  const r = rng(4);
  for (let i = 0; i < 7; i++) { g.fillStyle = ['#f39cb4', '#89cfa6', '#f6cf78'][i % 3]; const bh = 30 + r() * 100 + 10 * Math.sin(t * 2 + i); g.fillRect(24 + i * 40, 190 - bh, 26, bh); }
  miniCat(g, 270, 60 + 4 * Math.sin(t * 3), 22);      // 桌面角落也是猫
  monTex.needsUpdate = true;
}
function drawWhiteboard(n, t) {   // 报告图表 + 越来越多的猫涂鸦
  const g = wbTex.userData.g; g.fillStyle = '#fbfbff'; g.fillRect(0, 0, 640, 400);
  g.strokeStyle = '#4a6fd0'; g.lineWidth = 5; g.lineCap = 'round';
  g.font = `40px ${FONT}`; g.fillStyle = '#4a6fd0'; g.textAlign = 'left'; g.fillText('季度报告', 30, 56);
  g.beginPath(); g.moveTo(40, 360); g.lineTo(40, 100); g.moveTo(40, 360); g.lineTo(330, 360); g.stroke();
  g.beginPath(); g.moveTo(60, 320); g.lineTo(130, 260); g.lineTo(200, 290); g.lineTo(300, 150); g.stroke();
  const r = rng(77);
  for (let i = 0; i < n; i++) {
    const x = 60 + r() * 540, y = 70 + r() * 300, s = 20 + r() * 22, a = clamp((n - i) / 2);
    g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.6);
    g.strokeStyle = ['#e8588a', '#8464c4', '#2ea47c', '#e8588a'][i % 4]; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-s, -s * 0.5); g.lineTo(-s * 0.75, -s * 1.15); g.lineTo(-s * 0.2, -s * 0.7);   // 耳朵
    g.lineTo(s * 0.2, -s * 0.7); g.lineTo(s * 0.75, -s * 1.15); g.lineTo(s, -s * 0.5); g.lineTo(s, s * 0.7); g.lineTo(-s, s * 0.7); g.closePath(); g.stroke();
    g.fillStyle = g.strokeStyle; g.fillRect(-s * 0.55, -s * 0.15, s * 0.26, s * 0.3); g.fillRect(s * 0.29, -s * 0.15, s * 0.26, s * 0.3);
    g.beginPath(); g.moveTo(-s * 0.2, s * 0.35); g.lineTo(-s * 0.1, s * 0.45); g.lineTo(0, s * 0.35); g.lineTo(s * 0.1, s * 0.45); g.lineTo(s * 0.2, s * 0.35); g.stroke();
    if (i % 5 === 2) { g.fillStyle = '#ff6f9e'; g.font = `${s}px ${FONT}`; g.fillText('♥', s * 1.1, -s * 0.6); }
    g.restore(); g.globalAlpha = 1;
  }
  wbTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 街道 (马卡龙楼房 + 草地 + 云)
const street = new THREE.Group(); scene.add(street);
const clouds = [];
{
  const grass = mesh(new THREE.PlaneGeometry(240, 240), std('#86cf67'), false, true); grass.rotation.x = -Math.PI / 2; grass.position.z = -40; street.add(grass);
  const roadTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#b4a3d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y, 10, 64); });
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 20);
  const road = mesh(new THREE.PlaneGeometry(3.4, 160), std('#ffffff', { map: roadTex }), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -50); street.add(road);
  for (const sx of [-1, 1]) { const sw = box(1.3, 0.14, 160, '#f7b6c8', 0.03); sw.position.set(sx * 2.35, 0.07, -50); street.add(sw); }
  const winMask = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let y = 16; y < h - 20; y += 40) for (let x = 14; x < w - 10; x += 36) g.fillRect(x, y, 20, 26); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9e80'];
  const r = rng(31);
  for (const sx of [-1, 1]) for (let k = 0; k < 18; k++) {
    const h = 4 + r() * 8, z = 10 - k * 3.6, c = cols[(k + (sx > 0 ? 3 : 0)) % 6];
    const b = mesh(rbox(2.8, h, 3.0, 0.12), std(c, { emissive: new THREE.Color('#ffffff'), emissiveMap: winMask, emissiveIntensity: 0.55 }));
    b.position.set(sx * 4.6, h / 2, z); street.add(b);
    const roof = box(3.0, 0.3, 3.2, '#ffffff', 0.08); roof.position.set(sx * 4.6, h + 0.15, z); street.add(roof);
    if (k % 2 === 0) {
      const tr = box(0.2, 1.1, 0.2, '#b98252', 0.04); tr.position.set(sx * 2.6, 0.65, z + 1.8); street.add(tr);
      const lf = box(0.9, 0.9, 0.9, '#4fbf6a', 0.3); lf.position.set(sx * 2.6, 1.5, z + 1.8); street.add(lf);
    }
  }
  const cm = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) { const p = mesh(rbox(1.6 + j * 0.3, 0.9 + (j % 2) * 0.5, 1.2, 0.4), cm, false, false); p.position.set(j * 1.1 - 1.6, (j % 2) * 0.4, 0); c.add(p); }
    c.userData = { x: (r() - 0.5) * 40, y: 14 + r() * 10, z: -20 - r() * 50, sp: 0.6 + r() * 0.6 };
    street.add(c); clouds.push(c);
  }
}

// ------------------------------------------------------------------ 舞台 + 角色 + 泡泡池
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const cat = makeCat(); scene.add(cat.root);
const mom = makePerson(); scene.add(mom.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const NB = 340;
const bubbles = []; { const r = rng(55); for (let i = 0; i < NB; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex[i % 9 === 4 ? 4 : i % 4], transparent: true, depthWrite: false }));
  s.userData = { a: r(), b: r(), c: r(), ph: r() * 10 }; scene.add(s); bubbles.push(s);
} }
const giant = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex[1], transparent: true, depthWrite: false })); scene.add(giant);
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// 手机屏幕: 相册里一张张都是猫 (向左滑)
function drawPhone(lt) {
  const g = mom.holdTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 180, 320);
  const k = lt / 0.45, idx = Math.floor(k), f = smooth((k % 1) * 2.2 - 1.2);
  const bgs = ['#ffd6e4', '#d6ecff', '#fff1b8', '#d9f5df', '#e8dcff'];
  for (const j of [0, 1]) {
    const x = (j - f) * 180;
    g.fillStyle = bgs[(idx + j) % 5]; g.fillRect(x + 8, 40, 164, 200);
    miniCat(g, x + 90, 150 + 6 * Math.sin(lt * 4 + j), 46 - ((idx + j) % 3) * 6);
  }
  g.fillStyle = '#f27aa6'; g.fillRect(0, 0, 180, 30);
  g.fillStyle = '#fff'; g.font = `20px ${FONT}`; g.textAlign = 'center'; g.fillText('相册', 90, 22);
  for (let i = 0; i < 6; i++) { g.fillStyle = bgs[i % 5]; g.fillRect(10 + i * 27, 256, 22, 22); }
  g.fillStyle = '#ff6f9e'; g.font = `30px ${FONT}`; g.fillText('♥', 90, 306);
  mom.holdTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 思考云: 从 (sx,sy) 冒出三个小圆点, 上面一朵云, 云里是猫脸 / 妈妈脸
function thought(sx, sy, cx, cy, age, who = 'cat', sc = 1) {
  if (age < 0) return;
  const k = back(age / 0.45); cy += 8 * Math.sin(age * 3);
  ctx.save();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#f27aa6'; ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) / 4, a = clamp((age - i * 0.08) / 0.2);
    if (a <= 0) continue;
    ctx.beginPath(); ctx.arc(lerp(sx, cx, u), lerp(sy, cy + 110 * sc, u), (8 + i * 7) * a * sc, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.translate(cx, cy); ctx.scale(k * sc, k * sc);
  ctx.beginPath();
  for (const [x, y, r] of [[-95, 10, 70], [-40, -45, 75], [45, -45, 75], [100, 10, 68], [50, 60, 70], [-45, 60, 70]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
  ctx.stroke(); ctx.fill();
  if (who === 'cat') miniCat(ctx, 0, 14, 62); else miniMom(ctx, 0, 14, 58);
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [dur, name, , , , , clock, state] = sc;
  if (!clock) return;
  const v = name === 'home' ? '∞' : String(Math.floor(countAt(sc, lt)));
  const x = 34, y = 560;
  txt('妈妈想你', x, y, 48, '#fff', INK, 8, 'left');
  txt('M I S S I N G   Y O U', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(v, x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(v).width;
  txt('次', x + w + 12, y + 130, 44, '#fff', INK, 8, 'left');
  [`时间: ${clock}`, `状态: ${state}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isHome = name === 'home';
  ctx.fillStyle = isHome ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 220, 48, 24); ctx.fill();
  txt(isHome ? '见到你了' : '+1 想你', x + 110, y + 305, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.rush], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 泡泡布置
const headPos = new THREE.Vector3();
// n 个泡泡: 编号 < c0 的已经在场, 之后的按次数逐个从妈妈头顶冒出来, 飞到区域里的目标位置后漂浮
function placeBubbles(sc, lt, area, size, rise = 0) {
  const [dur, , c0, c1] = sc, n = Math.min(NB, Math.floor(countAt(sc, lt)) + (sc[1] === 'rush' ? 100 : 0));
  mom.headG.getWorldPosition(headPos); headPos.y += 0.9;
  for (let i = 0; i < n; i++) {
    const b = bubbles[i], u = b.userData;
    const born = i < c0 ? -9 : ((i - c0) / Math.max(1, c1 - c0)) * dur * 0.8;
    const age = lt - born;
    const tx = lerp(area[0], area[1], u.a), ty = lerp(area[2], area[3], u.b) + rise * (age + 9) * (0.5 + u.c), tz = lerp(area[4], area[5], u.c);
    const k = age < 0 ? 0 : back(age / 0.7, 1.2);
    b.position.set(lerp(headPos.x, tx, k) + 0.15 * Math.sin(lt * 1.3 + u.ph), lerp(headPos.y, ty, k) + 0.12 * Math.sin(lt * 1.7 + u.ph * 2), lerp(headPos.z, tz, k));
    const s = size * (0.75 + 0.5 * u.a) * clamp(age / 0.25) * (1 + 0.05 * Math.sin(lt * 3 + u.ph));
    b.scale.setScalar(Math.max(0.001, s)); b.visible = age >= 0;
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(sc, lt, gt) {
  const [dur, name] = sc;
  room.visible = office.visible = street.visible = stage.visible = false;
  cat.root.visible = false; mom.root.visible = false; giant.visible = false;
  hearts.forEach(h => h.visible = false); bubbles.forEach(b => b.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  mom.root.position.set(0, 0, 0); mom.root.rotation.set(0, 0, 0);
  doorPivot.rotation.y = 0; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      room.visible = true;
      cat.root.position.set(0.9, 0, 0.7); cat.root.rotation.y = -0.35;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      mom.root.position.set(-0.9, 0, 0.2); mom.root.rotation.y = 0.35; mom.update(lt, { wave: true, headYaw: 0.3 });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'leave': {    // 早上出门, 走两步回头 — 第一个想你
      street.visible = true; setSky('#8cc8f6', '#e4f2fd');
      const walkK = clamp(1 - (lt - 0.9) / 0.3) + clamp((lt - 2.3) / 0.3);
      const z = -1.4 + 0.9 * Math.min(lt, 0.9) + 0.9 * Math.max(0, lt - 2.3);
      mom.root.position.set(0.3, 0, z);
      const think = smooth((lt - 0.9) / 0.4) * (1 - smooth((lt - 2.1) / 0.3));
      mom.update(lt, { walk: clamp(walkK), headYaw: 0.1 + 0.35 * think, headPitch: -0.3 * think, headTilt: 0.2 * think, wave: think > 0.5 });
      camPos = [1.2, 2.6, z + 10.5]; camTgt = [0.3, 2.3, z];
      L(() => { const [x, y] = proj(mom.headG, [0, 1.0, 0]); thought(x + 40, y, clamp(x + 200, 300, 800), Math.max(330, y - 290), lt - 1.2, 'cat'); });
      L(() => pop('才走了10步', 300, 470, 58, LAV, lt - 0.4));
      break;
    }
    case 'photos': {   // 工位偷看手机, 10 个想你泡泡
      office.visible = true; drawMonitor(gt);
      mom.root.position.set(0, 0, -0.45); mom.update(lt, { phone: true, headPitch: 0.25, headYaw: 0 }); drawPhone(lt);
      placeBubbles(sc, lt, [-2.2, 2.2, 2.6, 4.6, -2.0, 0.2], 0.55);
      camPos = [0.4, 2.4, 6.0]; camTgt = [0, 2.3, -0.4];
      L(() => { const [x, y] = proj(mom.root, [0, 1.9, 0.8]); pill('相册 9999 张', clamp(x + 230, 260, 840), y + 60, 40, PINK, '#fff', lt - 0.8); });
      L(() => pop('嘿嘿', 790, 520, 70, PINK, lt - 1.6));
      break;
    }
    case 'meeting': {  // 白板上越画越多的猫
      office.visible = true; drawMonitor(gt);
      drawWhiteboard(Math.floor(lerp(0, 40, clamp(lt / 2.8))), gt);
      mom.root.position.set(-0.4, 0, -1.6); mom.root.rotation.y = 0.15; mom.update(lt, { reach: true, headYaw: 0.5 + 0.1 * Math.sin(lt * 3) });
      placeBubbles(sc, lt, [-3.0, 3.0, 2.8, 5.2, -3.0, 0.5], 0.5);
      papers.forEach((p, i) => { const u = (lt * 0.25 + i / 7) % 1; p.position.set(-2.4 + i * 0.8 + 0.3 * Math.sin(lt * 2 + i), 0.4 + u * 3.2, -0.4 + 0.5 * Math.cos(i)); p.rotation.set(lt * 2 + i, lt * 1.5 + i * 2, lt + i); });
      camPos = [0.6, 2.6, 7.8]; camTgt = [0.5, 2.3, -1.4];
      L(() => pop('报告呢？', 820, 460, 60, LAV, lt - 1.9));
      break;
    }
    case 'street': {   // 午休走在街上, 泡泡飘满整条街
      street.visible = true; setSky('#6fb0f2', '#d3ebfc');
      const z = -1.0 + 0.6 * lt;
      mom.root.position.set(-0.3, 0, z); mom.root.rotation.y = 0.2; mom.update(lt, { walk: 1, blow: true, headYaw: 0.3 * Math.sin(lt * 1.5) });
      placeBubbles(sc, lt, [-5.5, 5.5, 2.5, 11, -26, z + 1.5], 1.0, 0.25);
      camPos = [2.0, 2.0, z + 8.5]; camTgt = [0, 3.0, z - 2];
      L(() => pop('哇——', 780, 470, 76, SKY, lt - 1.8));
      break;
    }
    case 'rush': {     // 下班狂奔, 满城泡泡 + 大泡泡
      street.visible = true; setSky('#f7a6c4', '#ffe0c8'); hemi.color.set('#ffe6e0');
      const z = lerp(-18, -2, lt / dur);
      mom.root.position.set(0, 0, z); mom.update(gt, { run: 1, blow: true, headYaw: 0 });
      placeBubbles(sc, lt, [-6, 6, 2.5, 13, z - 28, z + 3], 1.0, 0.3);
      giant.visible = true; giant.position.set(0, 13 + 0.5 * Math.sin(lt * 1.4), z - 26); giant.scale.setScalar(lerp(6, 14, smooth(lt / 2.5)));
      camPos = [1.1, 1.9, z + 7]; camTgt = [0, 2.6, z];
      L(() => pop('冲呀！！', 540, 470, 110, '#ff3d6e', lt - 0.5));
      break;
    }
    case 'why': {
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      bubbles.slice(0, 18).forEach((b, i) => { const u = b.userData, a = i / 18 * 6.28 + lt * 0.4;
        b.visible = true; b.position.set(2.6 * Math.cos(a), 1.2 + 2.2 * u.b + 0.2 * Math.sin(lt * 2 + i), 2.6 * Math.sin(a) - 0.5); b.scale.setScalar(0.5 + 0.2 * u.a); });
      ['看到你的照片：大脑里管情感的区域变活跃', '摸摸你：“亲密激素”催产素会升高', '每分钟一次？是夸张啦，想念是真的']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 120, 36, '#ffffff', INK, lt - 0.3 - i * 0.9)));
      camPos = [0, 2.1, 9.6]; camTgt = [0, 1.4, 0];
      break;
    }
    case 'home': {     // 猫在家等, 想着妈妈 → 门开了 → 扑过去
      room.visible = true; hemi.color.set('#ffe6d6');
      const open = smooth((lt - 1.5) / 0.5), walkIn = clamp((lt - 1.8) / 1.3), run = clamp((lt - 2.3) / 0.9);
      doorPivot.rotation.y = -1.5 * open;
      mom.root.position.set(0.5, 0, lerp(-4.4, -1.6, smooth(walkIn)));
      mom.update(lt, { walk: walkIn > 0 && walkIn < 1 ? 1 : 0, reach: walkIn >= 1, headYaw: walkIn >= 1 ? 0.45 : 0.1 });
      const cx = lerp(1.7, 1.65, smooth(run)), cz = lerp(-0.1, -1.1, smooth(run));
      cat.root.position.set(cx, 0, cz); cat.root.rotation.y = lerp(-0.6, -1.5, smooth(run));
      const perk = lt > 1.2;
      cat.update(gt, { yaw: run > 0 ? 0 : -0.75, pitch: 0.05, ears: 0, eyes: run >= 1 ? 'happy' : 'normal', look: -0.8, hop: run > 0 && run < 1 ? 1.5 : (run >= 1 ? 0.5 : 0), tilt: perk && lt < 1.6 ? 0.3 : 0 });
      if (lt > 2.8) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 2.8) * 0.45 + i / 14) % 1; h.position.set(0.9 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, -0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [1.0, 2.6, 10.8]; camTgt = [0.8, 1.6, -1.2];
      L(() => { if (lt > 1.9) return; const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); thought(x - 20, y, clamp(x - 180, 260, 820), y - 280, lt - 0.3, 'mom', 0.9); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pop('！', x + 60, y - 30, 110, '#ff3d6e', lt - 1.25); });
      L(() => { const v = new THREE.Vector3(0.9, 2.0, -3.3).project(camera); pop('咔哒', (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, 60, LAV, lt - 1.5); });
      L(() => pop('妈妈回来啦！', 560, 470, 70, PINK, lt - 2.6));
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.7); cat.root.position.set(0.7, 0, 0.5); cat.root.rotation.y = -0.4 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      mom.root.scale.setScalar(0.75); mom.root.position.set(-0.6, 0, 0.1); mom.root.rotation.y = 0.35; mom.update(lt, { wave: true, headYaw: 0.4 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 12.5]; camTgt = [0, 3.2, 0];
      break;
    }
  }
  if (name !== 'end') mom.root.scale.setScalar(1);
  // 云和窗外的城市一直在动
  clouds.forEach(c => { const u = c.userData; c.position.set(((u.x + gt * u.sp + 25) % 50) - 25, u.y, u.z); });
  cityGlass.material.map.offset.x = gt * 0.01;
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { rush: 0.03 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(sc, lt, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  // 阳光、星星、花瓣跟着镜头目标走
  sun.target.position.set(camTgt[0], 0, camTgt[2]); sun.position.set(camTgt[0] + 4, 9, camTgt[2] + 6);
  sparkRoom.position.set(camTgt[0], 0, camTgt[2]); petals.position.set(camTgt[0], 0, camTgt[2]);
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如妈妈', 0, -55, 72, INK); txt('每分钟想你一次', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('妈妈的每一分钟', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('都偷偷留了一点给你', 540, 570, 70, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('你今天想妈妈了吗？', 540, 700, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.4) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 54, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
