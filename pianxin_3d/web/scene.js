// 《假如你家猫开始偏心眼》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makePerson } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 偏心指数起, 止, 字幕, 英文, 她的待遇, 你的待遇]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.2, 'greet', 0, 15, '第1级：她一进门，猫就冲过去\n你回家？它眼皮都不抬', 'Level 1: She walks in, the cat rushes over. You? Not even a glance.', '门口迎接', '空气'],
  [3.2, 'food', 15, 30, '第2级：饭是你倒的\n吃完却跑去找她撒娇', 'Level 2: You fill the bowl. It eats, then goes to cuddle her.', '撒娇', '只负责倒饭'],
  [3.2, 'rub', 30, 45, '第3级：只蹭她的腿\n你的腿？绕着走', 'Level 3: It only rubs against her legs. Yours? It walks around them.', '蹭腿', '被绕开'],
  [3.0, 'blink', 45, 60, '第4级：看她慢慢眨眼\n看你只有“盯——”', 'Level 4: Slow blinks for her. For you, just a stare.', '慢眨眼', '盯——'],
  [3.0, 'tail', 60, 72, '第5级：见她，尾巴竖成问号\n见你，尾巴啪啪甩', 'Level 5: Tail up like a question mark for her. Thrashing for you.', '尾巴竖起', '尾巴甩甩'],
  [3.2, 'bed', 72, 86, '第6级：晚上只睡她枕头边\n你的枕头冷冷清清', "Level 6: At night it sleeps by her pillow. Yours stays empty.", '陪睡', '独守空枕'],
  [3.6, 'climax', 86, 100, '第7级：你买的豪华猫爬架\n它只爱她给的纸箱', 'Level 7: You bought the deluxe cat tree. It only loves her cardboard box.', '纸箱专宠', '爬架白买'],
  [4.6, 'why', 0, 0, '猫不一定最爱喂饭的人\n更爱让它安心、让它做主的人', "Cats don't always favor the feeder — they favor whoever makes them feel safe and in control.", '', ''],
  [4.8, 'back', 100, 100, '你也慢下来，对它慢慢眨眼\n等它自己走过来，它也会偏心你', 'Slow down, blink slowly, let it come to you — and it may pick you too.', '还是很爱', '也被偏心'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家猫也这样', '爬架白买+1', '纸箱yyds', '猫：我就偏心怎么了', '心碎了', '哈哈哈哈哈', '真实', '原来要慢慢眨眼',
  '我就是那个倒饭的', '偏心实锤', 'awsl', '今晚就去眨眼', '猫：你谁啊', '+1'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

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
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#a9bcff', 0, 14); moon.position.set(1.2, 3.4, 0.5); scene.add(moon);
const lamp = new THREE.PointLight('#ffc38a', 0, 6); lamp.position.set(-2.2, 1.8, -1.6); scene.add(lamp);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅
const room = new THREE.Group(); scene.add(room);
let glassMat; const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.35, 3.15]) { const c = box(0.5, 2.6, 0.08, '#fff3c9', 0.04); c.position.set(x, 3.0, -3.25); room.add(c); curtains.push(c); }
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 豪华猫爬架 (你买的)
const tree = new THREE.Group(); scene.add(tree);
{
  const post = std('#d8b07a'), plat = std('#c9b3f0'), plat2 = std('#9fd8f2');
  for (const [x, z, h] of [[-0.45, 0, 2.6], [0.45, 0.1, 1.7], [0, -0.35, 3.4]]) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 16), post); p.position.set(x, h / 2, z); tree.add(p); }
  for (const [x, y, z, w, m] of [[0, 0.09, 0, 1.6, plat], [0.45, 1.7, 0.1, 0.8, plat2], [-0.45, 2.6, 0, 0.9, plat], [0, 3.4, -0.35, 1.0, plat2]]) { const p = box(w, 0.16, 0.8, m, 0.05); p.position.set(x, y, z); tree.add(p); }
  const house = box(0.8, 0.6, 0.7, '#f39cb4', 0.08); house.position.set(-0.45, 2.98, 0); tree.add(house);
  const hole = mesh(new THREE.CircleGeometry(0.2, 24), std('#5a3050')); hole.position.set(-0.45, 2.95, 0.36); tree.add(hole);
  const bow = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 20), std('#ffd34d', { emissive: new THREE.Color('#ffd34d'), emissiveIntensity: 0.3 })); bow.position.set(0, 3.7, -0.35); tree.add(bow);
}
// 纸箱 (她给的)
const carton = new THREE.Group(); scene.add(carton);
{
  const cb = std('#d9a86c'), cbd = std('#c08f55');
  const b0 = box(1.3, 0.06, 1.9, cb, 0.02); b0.position.y = 0.03; carton.add(b0);
  for (const sx of [-1, 1]) { const s = box(0.06, 0.55, 1.9, cb, 0.02); s.position.set(sx * 0.65, 0.28, 0); carton.add(s);
    const f = box(0.06, 0.45, 1.9, cbd, 0.02); f.position.set(sx * 0.86, 0.66, 0); f.rotation.z = -sx * 0.9; carton.add(f); }
  for (const sz of [-1, 1]) { const s = box(1.3, 0.55, 0.06, cb, 0.02); s.position.set(0, 0.28, sz * 0.95); carton.add(s); }
}
// 食盆 + 猫粮袋
const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); room.add(bowl);
const kibble = []; for (let i = 0; i < 10; i++) { const k = box(0.07, 0.05, 0.07, '#c98a4a', 0.02); room.add(k); kibble.push(k); }
// 床 (晚上)
const bed = new THREE.Group(); scene.add(bed);
const pillows = [];
{
  const frame = box(3.4, 0.5, 3.4, '#b99ae6', 0.1); frame.position.y = 0.25; bed.add(frame);
  const head = box(3.4, 1.3, 0.2, '#a582dc', 0.08); head.position.set(0, 0.9, -1.7); bed.add(head);
  const mat = box(3.2, 0.25, 3.2, '#ffffff', 0.1); mat.position.y = 0.6; bed.add(mat);
  const quilt = box(3.3, 0.2, 1.8, '#f7a9c4', 0.1); quilt.position.set(0, 0.78, 0.75); bed.add(quilt);
  for (const x of [-0.8, 0.8]) { const p = box(1.3, 0.3, 0.7, x < 0 ? '#ffe3ec' : '#e3eeff', 0.14); p.position.set(x, 0.88, -1.1); bed.add(p); pillows.push(p); }
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 主人 + 小猫: 造型 E (长卷发 + 粉色棒球帽 + 爱心大T + 牛仔短裤 / 小猫戴同款帽子 + 爱心领巾)
const catE = makeCatFor('E'); const cat = { ...catE.raw, update: catE.update }; scene.add(cat.root);
const girl = makeGirl('E'); scene.add(girl.root);
{ const u = girl.update; girl.update = (t, o = {}) => { girl.root.visible = true; u(t, o); }; }
const boy = makePerson({ boy: true }); scene.add(boy.root);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
function heartFountain(lt, cx, cy, cz, spread = 0.8, n = 10) {
  for (let i = 0; i < n; i++) {
    const h = hearts[i]; h.visible = true; const u = (lt * 0.55 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.15 * Math.sin(lt * 2 + i), cy + u * 1.8, cz + Math.cos(i * 1.3) * 0.3);
    h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01);
  }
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
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, size, age) {   // 对话气泡
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.moveTo(x - 14, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 24 * k); ctx.lineTo(x + 14, y + h / 2 - 2);
  ctx.fill(); ctx.stroke(); ctx.fillRect(x - 12, y + h / 2 - 8, 24, 8);
  txt(s, x, y + 2, size, INK);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , her, you] = sc;
  if (!her) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('偏心指数', x, y, 50, '#fff', INK, 8, 'left');
  txt('F A V O R I T I S M', x, y + 38, 20, '#fff', INK, 4, 'left');
  const ns = 100 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 114, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 132, 44, '#fff', INK, 8, 'left');
  txt(`她：${her}`, x, y + 192, 32, '#ffe3ef', INK, 7, 'left');
  txt(`你：${you}`, x, y + 234, 32, '#fff', INK, 7, 'left');
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 220, 48, 24); ctx.fill();
  txt(isBack ? '你也有份 ♥' : '偏心 +1', x + 110, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.climax], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 64; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);   // 猫/人朝向 (默认朝 +z)

let ss = 0, roll = 0, amp = 0.18;   // 当前镜头起点(段内切镜) / 荷兰角 / 手持幅度
function setup(name, lt, dur, gt) {
  ss = 0; roll = 0; amp = 0.18;
  room.visible = true; stage.visible = false; tree.visible = false; carton.visible = false; bed.visible = false;
  cat.root.visible = girl.root.visible = boy.root.visible = false;
  bowl.visible = false; kibble.forEach(k => k.visible = false); hearts.forEach(h => h.visible = false);
  for (const p of [cat.root, girl.root, boy.root]) { p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); }
  camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; moon.intensity = 0; lamp.intensity = 0; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.6 + i * 2); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const dropY = drop(lt);
  switch (name) {
    case 'title': {
      cat.root.position.set(0, 0, 0.8); cat.root.scale.setScalar(0.75);
      cat.update(gt, { hop: 1, dropY, yaw: 0.5 * Math.sin(lt * 2.2), tilt: 0.15 * Math.sin(lt * 2.6), look: Math.sin(lt * 2.2) });
      girl.root.position.set(-1.6, 0, 0); girl.root.rotation.y = 0.35; girl.update(lt, { wave: true });
      boy.root.position.set(1.6, 0, 0); boy.root.rotation.y = -0.35; boy.update(lt + 1, { wave: true });
      { const u = smooth(lt / 2.2); camPos = [0, lerp(7.5, 2.8, u), lerp(21, 17, u)]; camTgt = [0, 1.7, 0]; }   // 摇臂下降: 交代全景
      break;
    }
    case 'greet': {
      const gw = smooth(lt / 1.2);
      girl.root.position.set(lerp(-4.2, -1.5, gw), 0, 0.2); girl.root.rotation.y = gw < 1 ? Math.PI / 2 * (1 - gw) + 0.3 * gw : 0.3;
      girl.update(lt, { walk: gw < 1 ? 1 : 0, wave: lt > 1.0 });
      boy.root.position.set(1.8, 0, 0); boy.root.rotation.y = -0.4;
      boy.update(lt, { wave: lt > 2.4 && lt < 2.8, sad: lt > 2.8, headYaw: -0.4 });
      const run = smooth((lt - 0.7) / 0.9);
      cat.root.position.set(lerp(0.9, -0.55, run), 0, lerp(0.8, 0.6, run));
      cat.root.rotation.y = run > 0 && run < 1 ? -Math.PI / 2 : run >= 1 ? -1.0 : 0.3; cat.root.scale.setScalar(0.7);
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, walk: run > 0 && run < 1 ? 1.5 : 0, hop: run >= 1 ? 0.6 : 0,
        yaw: run >= 1 ? -0.3 : -0.6, eyes: run >= 1 ? 'happy' : 'normal', tailPose: run >= 1 ? 'up' : undefined });
      if (run >= 1) heartFountain(lt, -1.0, 1.4, 0.5, 0.6, 8);
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('我回来啦~', x, y, 44, lt - 0.9); });
      L(() => { const [x, y] = proj(boy.root, [0, 3.6, 0]); bubble('我也回来了…', x, y, 42, lt - 2.45); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.1, 0]); if (lt > 1.6) pop('喵~♥', x, y, 64, PINK, lt - 1.6); });
      if (lt < 1.5) {          // A 跟拍她进门
        const x = lerp(-2.6, -0.7, smooth(lt / 1.4)); camPos = [x + 0.4, 2.5, 13.5]; camTgt = [x, 1.5, 0];
      } else if (lt < 2.4) {   // B 低机位: 猫冲向她 (主角时刻)
        ss = 1.5; camPos = [1.0, 0.8, 7.4]; camTgt = [-1.0, 1.5, 0.3]; camera.fov = 36; amp = 0.08;
      } else {                 // C 长焦反应镜头: 被无视的你
        ss = 2.4; camPos = [0.3, 2.9, 7.2]; camTgt = [1.8, 2.6, 0]; camera.fov = lerp(22, 19, (lt - 2.4) / 0.8); amp = 0.05;
      }
      break;
    }
    case 'food': {
      boy.root.position.set(1.9, 0, 0.2); boy.root.rotation.y = -0.9;
      boy.update(lt, { reach: lt < 1.4, sad: lt > 2.0, headYaw: lt > 2.0 ? 0.6 : 0 });
      girl.root.position.set(-1.9, 0, -0.2); girl.root.rotation.y = 0.5; girl.update(lt, {});
      bowl.visible = true; bowl.position.set(0.85, 0.1, 0.9);
      kibble.forEach((k, i) => {   // 猫粮从你手里落进碗
        k.visible = true; const u = clamp((lt - i * 0.06) / 0.5);
        k.position.set(lerp(1.4, 0.85 + 0.12 * Math.sin(i * 2.3), u), lerp(1.4, 0.22, u * u), lerp(0.6, 0.9 + 0.12 * Math.cos(i * 1.7), u));
        k.rotation.set(i, i * 2 + lt * 5 * (1 - u), 0);
      });
      const leave = smooth((lt - 1.7) / 0.9); cat.root.scale.setScalar(0.7);
      if (lt < 1.7) {
        cat.root.position.set(0.15, 0, 0.9); cat.root.rotation.y = Math.PI / 2;
        cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, pitch: 0.35 + 0.12 * Math.sin(gt * 12), eyes: 'happy' });
      } else {
        cat.root.position.set(lerp(0.15, -1.1, leave), 0, lerp(0.9, 0.5, leave)); cat.root.rotation.y = leave < 1 ? -Math.PI / 2 : -0.8;
        cat.update(gt, { walk: leave < 1 ? 1.2 : 0, eyes: leave >= 1 ? 'happy' : 'normal', tailPose: 'up', yaw: -0.2 });
        if (leave >= 1) heartFountain(lt, -1.5, 1.6, 0.3, 0.5, 6);
      }
      L(() => { const [x, y] = projW(0.85, 0.4, 0.9); pill('你倒的饭', x, y + 40, 40, SKY, '#fff', lt - 0.3); });
      L(() => pop('吃完就走', 560, 640, 76, LAV, lt - 1.8));
      L(() => { const [x, y] = proj(boy.root, [0, 3.6, 0]); bubble('谢都不谢一声', x, y, 40, lt - 2.2); });
      if (lt < 1.7) {          // A 过肩: 从你背后看猫吃你倒的饭
        camPos = [3.9, 3.4, 3.4]; camTgt = [0.4, 0.6, 0.8]; camera.fov = 34; amp = 0.1;
      } else {                 // B 拉开全景: 吃完就走
        ss = 1.7; const u = smooth((lt - 1.7) / 1.5); camPos = [0, 2.4, lerp(11.5, 14.5, u)]; camTgt = [-0.2, 1.4, 0];
      }
      break;
    }
    case 'rub': {
      girl.root.position.set(-1.0, 0, 0); girl.root.rotation.y = 0.2; girl.update(lt, { headYaw: 0.3 });
      boy.root.position.set(1.7, 0, 0.1); boy.root.rotation.y = -0.4; boy.update(lt, { reach: lt > 1.4, sad: lt > 2.3, headYaw: -0.3 });
      // 猫绕着她的腿走 8 字, 身子蹭过去
      const a = lt * 2.4;
      const cx = -1.0 + 0.85 * Math.sin(a), cz = 0.15 + 0.6 * Math.sin(2 * a) * 0.5 + 0.45;
      const dx = 0.85 * Math.cos(a), dz = 0.6 * Math.cos(2 * a);
      cat.root.position.set(cx, 0, cz); cat.root.rotation.y = Math.atan2(dx, dz); cat.root.rotation.z = 0.08 * Math.sin(a * 2);
      cat.root.scale.setScalar(0.62);
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, walk: 1, eyes: 'happy', tailPose: 'up', tilt: 0.3 * Math.sin(a * 2) });
      heartFountain(lt, -1.0, 1.0, 0.4, 0.8, 10);
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); pill('蹭蹭蹭', x, y, 46, PINK, '#fff', lt - 0.3); });
      L(() => { const [x, y] = proj(boy.root, [0.2, 0.6, 0.3]); pill('这边也有腿', x, y + 40, 44, 'rgba(66,38,63,0.8)', '#fff', lt - 2.3); });
      if (lt < 2.2) {          // A 低机位环绕: 绕着她的腿转
        const a = 0.75 - lt * 0.4; camPos = [-1.0 + 7.0 * Math.sin(a), 1.4, 0.3 + 7.0 * Math.cos(a)]; camTgt = [-0.9, 1.5, 0.3]; camera.fov = 38; amp = 0.08;
      } else {                 // B 长焦: 你伸着手, 没人理
        ss = 2.2; camPos = [0.6, 2.4, 6.2]; camTgt = [1.7, 1.9, 0.1]; camera.fov = 24; amp = 0.05;
      }
      break;
    }
    case 'blink': {   // 特写: 先看她慢眨眼, 再看你 盯——
      cat.root.position.set(0, 0, 0.6);
      girl.root.position.set(-2.6, 0, 1.2); girl.root.rotation.y = 1.8; girl.update(lt, { look: 1, headYaw: 0.4 });
      boy.root.position.set(2.6, 0, 1.2); boy.root.rotation.y = -1.8; boy.update(lt, { look: -1, headYaw: -0.4, sad: lt > 2.2 });
      if (lt < 1.5) {
        const b = Math.sin(Math.PI * clamp((lt - 0.4) / 0.9));
        cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, yaw: -0.85, tilt: 0.12, look: -1, open: 1 - 0.95 * b });
        L(() => pill('慢慢眨眼 = 我信任你', 540, 1250, 44, PINK, '#fff', lt - 0.6));
        hearts.slice(0, 4).forEach((h, i) => { h.visible = true; const u = (lt * 0.7 + i / 4) % 1; h.position.set(-0.8 - i * 0.2, 1.6 + u * 1.2, 1.2); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      } else {
        cat.update(gt, { yaw: 0.85, tilt: -0.05, eyes: 'dot', mouth: 'flat', look: 1 });
        L(() => pop('盯——', 540, 560, 110, INK, lt - 2.0));
        L(() => pill('（你：我做错了什么）', 540, 1250, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 2.1));
      }
      if (lt < 1.5) {          // A 过她的肩: 猫对她慢眨眼
        camPos = [-4.3, 3.3, 5.6]; camTgt = [-0.3, 1.5, 0.6]; camera.fov = 30; amp = 0.05;
      } else {                 // B 反打过你的肩 + 急推: 盯——
        ss = 1.5; camPos = [4.3, 3.3, 5.6]; camTgt = [0.3, 1.5, 0.6]; amp = 0.04;
        camera.fov = lerp(30, 22, smooth((lt - 2.0) / 0.25));
      }
      break;
    }
    case 'tail': {
      const turn = smooth((lt - 1.4) / 0.4);
      girl.root.position.set(-2.0, 0, -0.3); girl.root.rotation.y = 0.6; girl.update(lt, { reach: false, wave: lt < 1.4 });
      boy.root.position.set(2.0, 0, -0.3); boy.root.rotation.y = -0.6; boy.update(lt, { wave: lt > 1.6 && lt < 2.3, sad: lt > 2.3 });
      cat.root.position.set(0, 0, 0.6); cat.root.rotation.y = lerp(-1.45, 1.45, turn); cat.root.scale.setScalar(0.8);
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, tailPose: turn < 0.5 ? 'up' : 'flick', eyes: turn < 0.5 ? 'happy' : 'half', ears: turn < 0.5 ? 0 : 0.7, mouth: turn < 0.5 ? 'w' : 'flat' });
      if (turn < 0.5) heartFountain(lt, -0.5, 1.6, 0.0, 0.4, 5);
      L(() => { const [x, y] = proj(cat.root, [0, 3.0, -1.3]); if (lt < 1.4) pill('尾巴竖起 = 好开心', x, Math.max(y, 330), 40, PINK, '#fff', lt - 0.5); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, -1.3]); if (lt > 1.6) pill('尾巴甩甩 = 别烦我', x, Math.max(y, 330), 40, LAV, '#fff', lt - 1.7); });
      L(() => pop('啪！啪！', 800, 760, 70, '#ff3d6e', lt - 1.9));
      {                        // 从尾巴后面拍: 先看她(尾巴竖起), 甩镜到另一边看你(尾巴甩)
        const w = smooth((lt - 1.35) / 0.3);
        camPos = [lerp(2.6, -2.6, w), 1.5 + 0.6 * Math.sin(Math.PI * w), 4.2]; camTgt = [lerp(-0.9, 0.9, w), 1.5, 0.0]; camera.fov = 40; amp = 0.1;
        if (lt > 1.65) ss = 1.65;
      }
      break;
    }
    case 'bed': {
      bed.visible = true; bed.position.set(0, 0, 0.5);
      hemi.intensity = 0.6; hemi.color.set('#b7c4ff'); sun.intensity = 0.15; moon.intensity = 7; lamp.intensity = 4;
      glassMat.color.set('#203060'); setSky('#1d2550', '#3b3f80');
      cat.root.position.set(-0.8, 1.02, -0.45); cat.root.rotation.y = 0.5; cat.root.scale.setScalar(0.5);
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, eyes: 'sleep', pitch: 0.25, tilt: 0.25, ears: 0.2 });
      cat.bodyPivot.scale.y *= 0.85 + 0.04 * Math.sin(gt * 2.2);
      L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('Z', x + 60, y - 40 * ((lt * 0.8) % 1), 50, '#ffffff', 0.5); pop('z', x + 110, y - 50 - 40 * ((lt * 0.8 + 0.5) % 1), 38, '#ffffff', 0.5); });
      L(() => { const [x, y] = proj(pillows[0], [0, -0.5, 0.6]); pill('她的枕头 ♥', x, y + 60, 40, PINK, '#fff', lt - 0.6); });
      L(() => { const [x, y] = proj(pillows[1], [0, -0.5, 0.6]); pill('你的枕头 · 0 猫', x, y + 60, 40, SKY, '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(pillows[1], [0, 0.6, 0]); pop('嗖~', x + 30 * Math.sin(lt * 3), y - 40, 56, '#bfe3ff', lt - 1.8); });
      { const u = smooth(lt / 3.0);   // 俯拍摇臂: 从正上方慢慢降下来
        camPos = [0.4 + 0.8 * Math.sin(lt * 0.4), lerp(10.5, 6.0, u), lerp(3.0, 8.0, u)]; camTgt = [0, 0.9, 0.1]; amp = 0.06; }
      break;
    }
    case 'climax': {
      tree.visible = true; tree.position.set(1.9, 0, -1.0); tree.rotation.y = -0.3;
      carton.visible = true; carton.position.set(-1.2, 0, 0.6); carton.rotation.y = 0.2;
      boy.root.position.set(1.0, 0, 0.8); boy.root.rotation.y = -0.5; boy.update(lt, { reach: true, sad: lt > 2.2, headYaw: -0.5 });
      girl.root.position.set(-2.6, 0, -0.4); girl.root.rotation.y = 0.6; girl.update(lt, { headYaw: 0.3 });
      cat.root.position.set(-1.2, 0.04, 0.75); cat.root.scale.setScalar(0.7); cat.root.rotation.y = 0.4 + 0.15 * Math.sin(lt * 2);
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, eyes: 'happy', hop: 0.3, tailPose: 'up', yaw: -0.2 * Math.sin(lt * 3) });
      heartFountain(lt, -1.2, 1.5, 0.7, 0.9, 12);
      L(() => { const [x, y] = proj(tree, [0, 1.2, 0.5]); pill('豪华猫爬架 ¥899', x, y, 42, LAV, '#fff', lt - 0.4); });
      L(() => { const [x, y] = proj(carton, [0, 0.1, 1.0]); pill('纸箱 ¥0', x, Math.min(y + 50, 1380), 46, '#c08f55', '#fff', lt - 1.55); });
      L(() => pop('偏心到底！', 540, 1200, 110, '#ff3d6e', lt - 1.9));
      if (lt < 1.5) {          // A 仰拍爬架: 越拍越“贵”
        camPos = [3.6, 0.5, 4.2]; camTgt = [1.9, lerp(1.4, 3.0, smooth(lt / 1.4)), -1.0]; camera.fov = 42; amp = 0.08;
      } else if (lt < 1.9) {   // B 急甩到纸箱
        ss = 1.5; camPos = [-0.5, 1.4, 4.4]; camTgt = [-1.2, 0.8, 0.7]; camera.fov = 32; amp = 0.05;
      } else {                 // C 荷兰角全景 + 震屏
        ss = 1.9; camPos = [0, 2.9, 17]; camTgt = [0, 1.9, 0]; roll = 0.1 * smooth((lt - 1.9) / 0.4);
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['让它先靠近，不硬抱', '说话轻、动作慢', '对它慢慢眨眼', '看懂它的“别摸了”']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 42, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      { const a = -0.35 + lt * 0.15; camPos = [9.2 * Math.sin(a), 2.1, 9.2 * Math.cos(a)]; camTgt = [0, 1.3, 0]; }   // 弧形环绕
      break;
    }
    case 'back': {     // 你蹲下来慢慢眨眼, 猫自己走过来
      hemi.color.set('#ffe6d6');
      const w = smooth(clamp((lt - 1.6) / 1.6));
      girl.root.position.set(-2.4, 0, -0.6); girl.root.rotation.y = 0.5; girl.update(lt, { wave: lt > 3.2 });
      boy.root.position.set(1.4, 0, 0.2); boy.root.rotation.y = -0.6;
      boy.update(lt, { blink: (lt % 1.4) > 0.5 && (lt % 1.4) < 1.0, reach: lt > 2.6, headYaw: -0.3, look: -1 });
      cat.root.position.set(lerp(-1.3, 0.5, w), 0, lerp(0.9, 0.7, w)); cat.root.scale.setScalar(0.7); cat.root.rotation.y = w < 1 ? Math.PI / 2 - 0.3 : 0.9;
      cat.update(gt, { dropY: lt < 0.7 ? dropY : 0, walk: w > 0 && w < 1 ? 1 : 0, eyes: lt < 1.6 ? 'normal' : 'happy',
        open: lt < 1.6 ? 1 - 0.95 * Math.sin(Math.PI * clamp((lt - 0.6) / 0.8)) : undefined, tailPose: lt > 1.6 ? 'up' : undefined, yaw: 0.2 });
      if (w >= 1) heartFountain(lt, 0.8, 1.2, 0.6, 0.9, 16);
      L(() => { const [x, y] = proj(boy.root, [0, 3.7, 0]); bubble('（慢慢眨眼…）', x, y, 40, lt - 0.3); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('它回眨了！', x, y, 60, PINK, lt - 1.0); });
      L(() => pill('它自己走过来了 ♥', 540, 1250, 46, MINT, '#fff', lt - 3.2));
      if (lt < 1.6) {          // A 过猫的肩: 你在对它慢眨眼
        camPos = [-4.4, 2.2, 4.4]; camTgt = [1.2, 1.8, 0.2]; camera.fov = 34; amp = 0.06;
      } else if (lt < 3.2) {   // B 侧面跟拍: 它自己走过来
        ss = 1.6; const cx = cat.root.position.x; camPos = [cx - 0.2, 1.6, 8.2]; camTgt = [cx + 0.5, 1.3, 0.6]; camera.fov = 34; amp = 0.08;
      } else {                 // C 双人镜头: 慢推 + 微微升起
        ss = 3.2; const u = smooth((lt - 3.2) / 1.6); camPos = [0.5, lerp(1.8, 2.5, u), lerp(7.5, 6.2, u)]; camTgt = [0.9, 1.5, 0.4]; camera.fov = 34;
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), tailPose: 'up' });
      heartFountain(lt, 0, 1.6, 0, 1.6, 12);
      { const u = smooth(lt / 3.6); camPos = [0, lerp(1.6, 2.4, u), lerp(8.5, 11, u)]; camTgt = [0, 2.4, 0]; }   // 结尾拉远
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { climax: 0.03 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const sl = lt - ss;   // 每个镜头 (含段内切镜) 都先冲进去再回弹, 然后缓推
  const push = 1 - 0.05 * (sl / dur) - (ss > 0 ? 0.08 : 0.14) * (1 - back(sl / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'climax' && lt > 1.9 && lt < 2.6 ? 0.06 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); if (roll) camera.rotateZ(roll);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如你家猫', 0, -55, 72, INK); txt('开始偏心眼', 0, 50, 88, '#e8588a'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
    const [gx, gy] = proj(girl.root, [0, 0, 0.3]), [bx, by] = proj(boy.root, [0, 0, 0.3]);
    pill('她', gx, gy + 50, 44, PINK, '#fff', lt - 1.2); pill('你', bx, by + 50, 44, SKY, '#fff', lt - 1.5);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('猫的偏心，是处出来的', 540, 560, 68, '#ffffff', '#c23f74', 12);
    txt('你家猫最偏心谁？', 540, 690, 60, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
