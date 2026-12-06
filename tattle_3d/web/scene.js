// 《假如你家猫学会了告状》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主角: D 套配套小猫 "芋圆" (浅粉小鱼猫 + 薰衣草紫星星领巾 + 柠檬黄星星发夹); 主人: D 套女生 (双马尾 + 星星卫衣 + 短裤);
// 配角: D 套小狗 "豆豆" (被告专业户). 全片在一个客厅里: 告状次数 1 → 3 → 7 → 15 → 28 → 50 → 99+, 越告越离谱.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor, makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 告状次数, 字幕, 英文, 被告, 罪名, 红标签]
const SCENES = [
  [3.0, 'title', 0, '', '', '', '', ''],
  [3.8, 'snack', 1, '第 1 次：狗狗偷吃你的零食\n它第一时间跑来报告', '#1: The dog stole your snack. The cat reports it at once.', '豆豆', '偷吃零食', '证据确凿'],
  [3.2, 'bowl', 3, '第 3 次：碗里明明还有粮\n可它看到了碗底', '#3: The bowl is still half full, but it can see the bottom.', '你', '碗见底了', '十万火急'],
  [3.2, 'bed', 7, '第 7 次：狗狗睡了它的窝', '#7: The dog fell asleep in its bed.', '豆豆', '霸占猫窝', '要求赔偿'],
  [3.0, 'look', 15, '第 15 次：狗狗只是\n看了它一眼', '#15: The dog just looked at it. Once.', '豆豆', '看了我一眼', '罪名成立？'],
  [3.4, 'phone', 28, '第 28 次：你在刷别人家的猫\n它跑去找狗狗告你的状', '#28: You were watching someone else\'s cat. It went to tell the dog.', '你', '看别的猫', '严重背叛'],
  [3.2, 'late', 50, '第 50 次：你晚回家 10 分钟\n它骂了你 10 分钟', '#50: You came home 10 minutes late. It scolded you for 10 minutes.', '你', '晚归', '从严处理'],
  [3.8, 'storm', 99, '第 99+ 次：它把今天发生的事\n全都告了一遍', '#99+: It reports everything that happened today. All of it.', '全家', '全部', '受理不过来'],
  [4.6, 'why', 99, '为什么猫这么爱“告状”？\n因为“喵”本来就是说给你听的', 'Why do cats "tattle"? Because meowing is mostly meant for humans.', '', '', ''],
  [4.6, 'calm', 0, '可你难过的那天\n它一句状都没告', 'But on the day you were sad, it did not complain once.', '', '', ''],
  [4.0, 'end', 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家猫也这样', '小嘴叭叭的', '狗狗：我冤枉啊', '猫界纪检委', '碗底 = 没粮', '哈哈哈哈哈', '笑死', '这是我家猫没错了',
  '一天能告八百次', '全家的事它都管', '它在骂我吗', '狗：我只是路过', '被告席常驻嘉宾', '喵喵喵喵喵', '主人：我听着呢', '投诉成功'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', LAV = '#8464c4', RED = '#e8455f', GOLD = '#f2b33d';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.003, maxblur: 0.01 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const warmLight = new THREE.PointLight('#ffc07a', 0, 7, 1.2); scene.add(warmLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 沙发(左后) + 挂钟 + 飘窗(右后) + 猫窝 + 大门(最左) + 茶几 + 猫碗
const room = new THREE.Group(); scene.add(room);
const add = (o, x, y, z, parent = room) => { o.position.set(x, y, z); parent.add(o); return o; };
let glassMat;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 3.5);
  const floor = mesh(new THREE.PlaneGeometry(24, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; add(floor, 0, 0, 3);
  add(mesh(new THREE.PlaneGeometry(24, 9), std('#e7a3c4'), false, true), 0, 4.5, -3.4);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(14, 9), std('#c3a5e8'), false, true); w.rotation.y = -sx * Math.PI / 2; add(w, sx * 6.6, 4.5, 3.6); }
  add(box(24, 0.18, 0.06, '#ffffff', 0.02), 0, 0.09, -3.37);
  const cols = ['#ffd76a', '#c9b3ee', '#ffffff', '#f08fb2'];
  for (let i = 0; i < 9; i++) { const f = mesh(new THREE.ConeGeometry(0.16, 0.32, 3), std(cols[i % 4])); f.rotation.set(Math.PI, 0, 0); f.scale.z = 0.2; add(f, -3.4 + i * 0.5, 4.75 - 0.18 * Math.sin(Math.PI * i / 8), -3.33); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat), 2.6, 2.45, -3.38);
  for (const [w, h, x, y] of [[2.7, 0.16, 2.6, 3.45], [0.16, 2.1, 1.3, 2.45], [0.16, 2.1, 3.9, 2.45], [0.1, 1.9, 2.6, 2.45]]) add(box(w, h, 0.14, '#ffffff', 0.03), x, y, -3.33);
  add(box(3.0, 0.9, 1.2, '#fff6ea', 0.06), 2.6, 0.45, -2.8);
  add(box(2.9, 0.16, 1.1, '#e3d6fa', 0.07), 2.6, 0.98, -2.8);
  add(box(0.5, 0.42, 0.2, '#ffd76a', 0.1), 1.5, 1.25, -3.2).rotation.z = 0.15;
  // 绿植
  add(box(0.7, 0.7, 0.7, '#f6c77a', 0.08), 4.9, 0.35, -2.6);
  for (let i = 0; i < 5; i++) { const l = box(0.18, 0.9, 0.06, '#6fbf7f', 0.05); l.rotation.z = (i - 2) * 0.35; add(l, 4.9 + (i - 2) * 0.12, 1.1, -2.6); }
}
const curtains = [];
for (const x of [1.0, 4.2]) { const g = new THREE.Group(); add(g, x, 3.75, -3.2); const c = box(0.5, 2.5, 0.12, '#f4889c', 0.05); c.position.y = -1.2; g.add(c); curtains.push(g); }
// 沙发 (面向 +z)
const sofa = new THREE.Group(); add(sofa, -1.3, 0, -2.3);
{
  const sofaM = std('#86bdf0');
  add(box(3.2, 0.7, 1.2, sofaM, 0.12), 0, 0.45, 0, sofa);
  add(box(3.2, 1.0, 0.4, sofaM, 0.12), 0, 1.2, -0.5, sofa);
  for (const x of [-1.65, 1.65]) add(box(0.4, 1.1, 1.2, sofaM, 0.12), x, 0.55, 0, sofa);
  for (const x of [-0.75, 0.75]) add(box(1.4, 0.25, 1.0, '#b6d6f6', 0.1), x, 0.92, 0.05, sofa);
  add(box(0.55, 0.55, 0.18, '#ffd3e0', 0.1), 1.1, 1.3, -0.25, sofa).rotation.z = -0.2;
  add(box(0.5, 0.5, 0.18, '#fff0b8', 0.1), -1.15, 1.28, -0.25, sofa).rotation.z = 0.2;
}
// 挂钟 (沙发正上方)
const clockG = new THREE.Group(); add(clockG, -1.3, 3.55, -3.32);
const hands = {};
{
  const face = canvasTex(256, 256, (g) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-4, -12, 8, i % 3 ? 14 : 24); g.restore(); }
  });
  add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 40), std('#c9b3ee')), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.54, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })), 0, 0, 0.056, clockG);
  for (const sx of [-1, 1]) add(mesh(new THREE.ConeGeometry(0.17, 0.34, 4), std('#c9b3ee')), sx * 0.42, 0.55, 0, clockG).rotation.z = -sx * 0.5;
  const mk = (len, w, c, z) => { const p = new THREE.Group(); add(p, 0, 0, z, clockG); const b = box(w, len, 0.02, c, 0.01); b.position.y = len / 2 - 0.04; p.add(b); return p; };
  hands.h = mk(0.3, 0.06, INK, 0.07); hands.m = mk(0.44, 0.04, INK, 0.08);
  add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), std(RED)), 0, 0, 0.1, clockG).rotation.x = Math.PI / 2;
}
function setClock(h, m) { hands.m.rotation.z = -m / 60 * Math.PI * 2; hands.h.rotation.z = -(h + m / 60) / 12 * Math.PI * 2; }
const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#c9b3ee'), false, true); add(rug, 0.2, 0.015, 0.3);
const rugIn = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.034, 48), std('#fff6ea'), false, true); add(rugIn, 0.2, 0.015, 0.3);
// 大门 (后墙最左边, 往里开)
const door = new THREE.Group(); add(door, -4.95, 0, -3.3);
{
  for (const [w, h, x, y] of [[1.6, 0.16, 0.65, 2.66], [0.16, 2.7, -0.15, 1.35], [0.16, 2.7, 1.45, 1.35]]) add(box(w, h, 0.18, '#ffffff', 0.03), x, y, 0.02, door);
  add(mesh(new THREE.PlaneGeometry(1.44, 2.58), new THREE.MeshBasicMaterial({ color: '#ffe9b8' })), 0.65, 1.29, -0.03, door);   // 门外楼道的暖光
  const leaf = new THREE.Group(); add(leaf, 0, 0, 0.04, door); door.userData.leaf = leaf;
  add(box(1.42, 2.56, 0.1, '#f6c77a', 0.04), 0.71, 1.28, 0, leaf);
  for (const y of [0.75, 1.85]) add(box(1.0, 0.7, 0.03, '#ffd99a', 0.03), 0.71, y, 0.06, leaf);
  add(mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#ffd76a', { metalness: 0.4, roughness: 0.3 })), 1.25, 1.25, 0.12, leaf);
  add(box(1.1, 0.04, 0.6, '#ff8fab', 0.02), 0.65, 0.02, 0.5, door);   // 门垫
}
// 猫窝 (飘窗前)
const catBed = new THREE.Group(); add(catBed, 2.5, 0, -0.6);
{
  add(mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 32), std('#a98fdc')), 0, 0.08, 0, catBed);
  const ring = mesh(new THREE.TorusGeometry(0.85, 0.24, 14, 32), std('#c9b3ee')); ring.rotation.x = Math.PI / 2; add(ring, 0, 0.3, 0, catBed);
  add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32), std('#fff6ea')), 0, 0.2, 0, catBed);
}
// 茶几 + 零食盘 (曲奇)
const table = new THREE.Group(); add(table, 0.55, 0, -0.75);
const cookies = [];
{
  add(box(1.5, 0.12, 0.9, '#fff6ea', 0.05), 0, 0.62, 0, table);
  for (const [x, z] of [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]]) add(box(0.1, 0.58, 0.1, '#b98252', 0.03), x, 0.29, z, table);
  add(mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.05, 28), std('#ffffff')), 0.2, 0.71, 0.05, table);
  for (let i = 0; i < 5; i++) { const c = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 18), std('#e0a35c')); add(c, 0.2 + Math.sin(i * 1.3) * 0.17, 0.76 + (i % 2) * 0.03, 0.05 + Math.cos(i * 1.3) * 0.12, table); cookies.push(c); }
  const bag = box(0.3, 0.42, 0.12, '#ff8fab', 0.03); bag.rotation.z = 0.25; add(bag, -0.4, 0.9, -0.1, table);
  const lbl = box(0.2, 0.16, 0.02, '#ffd76a', 0.01); lbl.rotation.z = 0.25; add(lbl, -0.39, 0.92, -0.035, table);
}
const stolen = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 18), std('#e0a35c')); scene.add(stolen);   // 狗嘴里的那块
// 猫碗: 一圈猫粮, 中间露出碗底 (画着小鱼)
const bowl = new THREE.Group(); add(bowl, -3.0, 0, 0.75);
{
  add(mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.24, 32), std('#c9b3ee')), 0, 0.12, 0, bowl);
  const top = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.fillStyle = '#ffd76a'; g.beginPath(); g.ellipse(128, 128, 30, 16, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(98, 128); g.lineTo(78, 112); g.lineTo(78, 144); g.fill();
    const r = rng(5);
    for (let i = 0; i < 260; i++) { const a = r() * 7, d = 70 + r() * 56; g.fillStyle = ['#b8743f', '#9a5a30', '#d08a4c'][i % 3]; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 7 + r() * 4, 0, 7); g.fill(); }
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshStandardMaterial({ map: top, roughness: 0.8 })); disc.rotation.x = -Math.PI / 2; add(disc, 0, 0.245, 0, bowl);
}
const phone = box(0.12, 0.22, 0.03, '#c9b3ee', 0.02);

// 角色
const cat = makeCatFor('D', { maxTails: 1 }); scene.add(cat.root);
const dog = makeDogFor('D'); scene.add(dog.root);
const girl = makeGirl('D'); scene.add(girl.root);
girl.arms[1].add(phone); phone.position.set(0, -1.0, 0.12); phone.rotation.x = -Math.PI / 2;
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const motes = makeSparkles(90, [6, 5, 5], '#ffd89a', 1.4, 21, 0.35); scene.add(motes);
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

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
function bubble(s, x, y, size, age, tailDir = 1, o = {}) {
  if (age < 0) return;
  const k = back(age / 0.3) * (o.scale || 1); y += 6 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.9;
  ctx.fillStyle = o.bg || '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30);
  if (tailDir) { ctx.moveTo(tailDir * 20, h / 2 - 2); ctx.lineTo(tailDir * 60, h / 2 + 46); ctx.lineTo(tailDir * 70, h / 2 - 2); ctx.closePath(); }
  ctx.stroke(); ctx.fill(); txt(s, 0, 2, size, o.fg || INK); ctx.restore();
}
// 吵架气泡: 锯齿边
function yell(s, x, y, size, age, o = {}) {
  if (age < 0) return;
  const k = back(age / 0.25) * (1 + 0.05 * Math.sin(age * 30));
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width / 2 + size * 0.9, h = size * 1.25;
  ctx.beginPath();
  const N = 22; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = i % 2 ? 1 : 1.18; const px = Math.cos(a) * w * r, py = Math.sin(a) * h * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fillStyle = o.bg || '#fff36b'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fill(); ctx.stroke();
  txt(s, 0, 2, size, o.fg || RED, '#ffffff', 6); ctx.restore();
}
// 怒气符号 / 感叹号
function anger(x, y, s, a) { if (a < 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s * back(a / 0.25), s * back(a / 0.25)); ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(8, 8); ctx.quadraticCurveTo(10, 24, 26, 22); ctx.moveTo(8, 8); ctx.quadraticCurveTo(24, 10, 22, 26); ctx.stroke(); } ctx.restore(); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, gt) {
  const [, name, n, , , who, what, tag] = sc;
  if (['title', 'why', 'end'].includes(name)) return;
  const x = 34, y = 196;
  txt('告状次数', x, y, 44, '#fff', INK, 8, 'left');
  txt('C O M P L A I N T S', x, y + 36, 20, '#fff', INK, 4, 'left');
  let num = String(n);
  if (name === 'storm') { const k = Math.floor(lerp(50, 99, smooth(lt / 2.2))); num = lt > 2.2 ? '99+' : String(k); }
  const ns = 120 * (0.7 + 0.3 * back(lt / 0.4)) * (name === 'storm' ? 1 + 0.06 * Math.sin(gt * 30) : 1);
  txt(num, x, y + 116, ns, name === 'storm' ? '#ffe14a' : name === 'calm' ? '#bdf7c6' : '#fff', INK, 10, 'left');
  if (name === 'calm') {
    txt('今天：一句都没告', x, y + 196, 32, '#fff', INK, 7, 'left');
    txt('正在：陪着你', x, y + 238, 32, '#fff', INK, 7, 'left');
  } else {
    txt(`被告：${who}`, x, y + 196, 32, '#fff', INK, 7, 'left');
    txt(`罪名：${what}`, x, y + 238, 32, '#fff', INK, 7, 'left');
  }
  const t2 = name === 'calm' ? '今日休庭' : tag;
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(t2).width + 40;
  const ta = back(clamp((lt - 0.3) / 0.35));
  ctx.save(); ctx.translate(x, y + 300); ctx.scale(ta, ta);
  ctx.fillStyle = name === 'calm' ? MINT : RED; ctx.beginPath(); ctx.roundRect(0, 0, tw, 48, 24); ctx.fill();
  txt(t2, tw / 2, 25, 30, '#fff'); ctx.restore();
}
function nameTag(lt) {   // 右上角名字牌
  const a = back(clamp(lt / 0.4));
  ctx.save(); ctx.translate(W - 190, 120); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-150, -46, 300, 92, 46); ctx.fill();
  ctx.fillStyle = '#a98fdc'; ctx.beginPath(); ctx.arc(-102, -2, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; for (const [dx, dy, r] of [[-102, 6, 11], [-114, -10, 5.5], [-102, -16, 5.5], [-90, -10, 5.5]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
  txt('芋圆', 10, 2, 50, INK); txt('★', 102, 0, 40, GOLD);
  ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.late] + 1.6, end = STARTS[IDX.storm] + SCENES[IDX.storm][0];
  if (gt < start || gt > end) return;
  const dens = 0.15 + 0.3 * clamp((gt - STARTS[IDX.storm]) / 1.5), r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 240 + r() * 160, y = 640 + Math.floor(r() * 9) * 54;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    ctx.globalAlpha = 0.92; txt(s, x, y, 38, col, INK, 6, 'left'); ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(clamp(lt / 0.7))) * 5;
const faceTo = (dx, dz) => Math.atan2(dx, dz);
const meowM = (lt, on = true) => on && (lt * 5) % 1 < 0.55 ? 'o' : 'w';
let CAM;
function shot(pos, tgt, o = {}) { CAM = { pos, tgt, fov: 38, roll: 0, hand: 1, punch: true, dof: null, ap: 0.0025, shake: 0, sunOff: null, ...o }; }
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const SEAT = [-1.75, -0.26, -2.3];
function sitGirl(lt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...SEAT); girl.root.rotation.set(0, 0, 0);
  girl.update(lt, { sit: true, ...o });
  girl.root.position.y += SEAT[1] - 0.02 * Math.sin(lt * 2.4);
}
function standGirl(x, z, ry, lt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, ry, 0); girl.update(lt, o); girl.root.position.x = x; girl.root.position.z = z;
}
function kneelGirl(x, z, ry, lt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, ry, 0);
  girl.update(lt, { kneel: true, ...o });
  girl.root.position.set(x, -1.12 + girl.root.position.y, z);
}
function placeCat(x, y, z, ry) { cat.root.visible = true; cat.root.position.set(x, y, z); cat.root.rotation.set(0, ry, 0); }
function placeDog(x, y, z, ry) { dog.root.visible = true; dog.root.position.set(x, y, z); dog.root.rotation.set(0, ry, 0); }
// 猫在 a→b 之间跑 (u: 0..1), 返回是否在跑
function runCat(a, b, u, ry) { const e = smooth(u); placeCat(lerp(a[0], b[0], e), Math.abs(Math.sin(u * Math.PI * 4)) * 0.12 * (u > 0 && u < 1), lerp(a[2], b[2], e), ry ?? faceTo(b[0] - a[0], b[2] - a[2])); return u > 0 && u < 1; }
const CS = 0.66, DS = 0.95;   // 猫 / 狗 缩放

const _wv = new THREE.Vector3();
function wp(obj, p) { obj.updateMatrixWorld(true); _wv.set(...p); obj.localToWorld(_wv); return [_wv.x, _wv.y, _wv.z]; }
// 以角色自身坐标取景 (随角色朝向/缩放): tgt / cam 都是角色本地坐标
function frame(obj, tgt, cam, o = {}) { shot(wp(obj, cam), wp(obj, tgt), o); }
const sub = (lt, cuts) => { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return k; };   // 当前是第几个镜头
function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; sofa.visible = true;
  cat.root.visible = true; dog.root.visible = false; girl.root.visible = false; hearts.forEach(h => h.visible = false);
  phone.visible = false; motes.visible = false; stolen.visible = false; cookies.forEach(c => c.visible = true);
  cat.root.scale.setScalar(CS); cat.bodyPivot.rotation.set(0, 0, 0); dog.root.scale.setScalar(DS);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(0.85);
  door.userData.leaf.rotation.y = 0;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  warmLight.intensity = 0; bloom.strength = 0.18;
  setSky('#79b6f0', '#cfe6fb'); glassMat.color.set('#ffffff');
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 1.7 + i); });
  setClock(4, 30 + gt * 0.6);
  shot([0.5, 3.0, 9.5], [0, 1.3, -0.5]);
  switch (name) {
    case 'title': {   // 【建立镜头】大摇臂: 从高处俯瞰全家 → 降到猫的高度仰拍, 芋圆从天而降 (英雄式低机位, 给“检察官”登场)
      sitGirl(lt, { phone: true, headPitch: 0.3, look: 0.3 }); phone.visible = true;
      placeDog(1.4, 0, 0.2, -0.5); dog.update(gt, { headYaw: -0.4 });
      placeCat(0.1, drop(lt - 0.3), 0.9, 0.15);
      cat.update(gt, { pitch: lt > 1.1 ? -0.25 : 0, yaw: lt > 1.3 ? 0.6 * Math.sin((lt - 1.3) * 2.2) : 0, eyes: 'normal', look: Math.sin(lt * 2.2) });
      const e = smooth(lt / 2.4);
      shot(lerp3([0.6, 6.5, 7.5], [0.5, 0.45, 3.4], e), lerp3([0, 0.6, -0.5], [0.1, 1.3, 0.6], e), { punch: false, fov: lerp(46, 40, e), hand: 0.4, shake: lt > 0.95 && lt < 1.2 ? 0.05 : 0 });
      break;
    }
    case 'snack': {   // 4 个镜头: 特写·偷吃 → 反应特写·快速推焦 → 侧面跟拍·奔跑 → 猫视角低机位仰拍“法官”, 镜头弧移带出背景里的被告
      const k = sub(lt, [0.9, 1.5, 2.0]);
      sitGirl(lt, { phone: k < 3, headPitch: k < 3 ? 0.3 : 0.25, look: lt > 2.8 ? 0.9 : 0.1, shock: lt > 2.8 && lt < 3.2, headYaw: lt > 2.8 ? 0.35 : 0 }); phone.visible = k < 3;
      placeDog(1.45, 0, -0.55, -Math.PI / 2 + 0.2);
      const caught = lt > 2.8;
      dog.update(gt, { headYaw: caught ? -1.0 : 0.0, lookUp: !caught, look: caught ? -0.8 : 0, tongue: false, excited: !caught });
      cookies[0].visible = false; stolen.visible = true;
      const sp = wp(dog.raw.headPiv, [0, 0.16 + 0.02 * Math.sin(gt * 14), 0.66]); stolen.position.set(...sp); stolen.rotation.set(Math.PI / 2, 0, 0.3);
      if (k < 2) { placeCat(-0.9, 0, 1.2, k ? faceTo(1.2, -0.3) : faceTo(2.2, -1.7)); cat.update(gt, { pitch: -0.1, ears: 0, yaw: k ? 0 : 0.2 * Math.sin(lt * 3), eyes: 'normal', look: 1, mouth: k ? 'o' : 'w' }); }
      else {
        const run = runCat([-0.9, 0, 1.2], [-1.45, 0, -1.05], (lt - 1.5) / 0.5, Math.PI);
        const at = lt > 2.05;
        cat.update(gt * (run ? 1.6 : 1), { walk: run ? 1 : 0, paw: at ? 1.3 + 0.15 * Math.sin(gt * 10) : 0, yaw: at ? 1.1 : 0, pitch: -0.4, ears: 0.15, mouth: meowM(lt, at), look: at ? 1 : 0, lookY: -1 });
      }
      if (k === 0) frame(dog.root, [0, 1.15, 0.7], lerp3([2.6, 1.5, 1.5], [2.2, 1.45, 1.3], lt / 0.9), { fov: 34, dof: wp(dog.root, [0, 1.1, 0.8]), ap: 0.003, hand: 0.5 });
      else if (k === 1) frame(cat.root, [0, 1.2, 0.5], [0.6, 1.5, 5.6], { fov: lerp(52, 36, smooth((lt - 0.95) / 0.18)), punch: false, hand: 0.3 });   // snap zoom
      else if (k === 2) { const c = cat.root.position; shot([c.x + 1.9, 0.75, c.z + 0.9], [c.x, 0.55, c.z], { fov: 42, punch: false, hand: 0.6 }); }
      else { const g = wp(girl.root, [0, 2.6, 0]), u = smooth((lt - 2.0) / 1.8); shot([-1.45 + lerp(0.5, 1.3, u), 0.55, -1.05 + 1.7], g, { fov: 48, punch: false, hand: 0.5, dof: g, ap: 0.001 }); }
      L(() => { if (k === 0) { const [x, y] = proj(dog.root, [0, 1.6, 0.6]); pill('嘎吱嘎吱', x, y - 60, 40, 'rgba(255,255,255,0.92)', INK, lt - 0.2); } });
      L(() => { if (k === 1) pop('！', 760, 560, 180, RED, lt - 1.0); });
      L(() => { if (k === 3) { const [x, y] = proj(cat.root, [0, 2.2, 0]); bubble('喵喵喵！他偷吃！', Math.min(x + 60, 760), Math.min(y - 120, 1100), 46, lt - 2.05, -1); } });
      L(() => { if (caught) { const [x, y] = proj(dog.root, [0, 1.8, 0]); pop('？！', Math.min(x, 980), y, 80, LAV, lt - 2.8); } });
      break;
    }
    case 'bowl': {    // 2 个镜头: 正俯拍“证物” (碗底) 慢推 → 主人视角高机位俯拍, 芋圆仰头控诉, 推焦 + 荷兰角
      const k = sub(lt, [1.2]);
      placeCat(-3.0, drop(lt - 0.35), -0.35, 0.1);
      const yelling = lt > 1.2;
      cat.update(gt, { pitch: yelling ? -0.55 : 0.4, yaw: yelling ? 0.05 * Math.sin(gt * 8) : 0.15 * Math.sin(lt * 2), ears: yelling ? 0.2 : 0, mouth: meowM(lt, yelling), eyes: 'normal', lookY: yelling ? -1 : 1, paw: yelling && lt > 1.9 ? 0.9 + 0.3 * Math.sin(gt * 9) : 0, hop: yelling ? 0.25 : 0 });
      if (k === 0) shot([-3.0, lerp(2.9, 2.2, smooth(lt / 1.2)), 1.25], [-3.0, 0.2, 0.7], { fov: 40, hand: 0.3 });
      else { const h = wp(cat.root, [0, 1.25, 0.4]); shot(lerp3([-2.75, 3.4, 3.4], [-2.8, 3.1, 2.8], smooth((lt - 1.2) / 2)), h, { fov: lerp(46, 36, smooth((lt - 1.2) / 0.25)), roll: 0.06, punch: false, hand: 1.0 }); }
      L(() => { if (k === 0) { const [x, y] = proj(bowl, [0, 0.25, 0]); pill('证物：碗底', x, y - 260, 44, RED, '#fff', lt - 0.4); } });
      L(() => { if (yelling) { const [x, y] = proj(cat.root, [0, 2.6, 0]); yell('碗！见！底！了！', Math.min(x + 60, 720), y - 40, 58, lt - 1.25, { rot: -0.05 }); } });
      L(() => { if (k === 1) { const [x, y] = proj(bowl, [0, 0.3, 0]); pill('↓ 其实还有大半碗', Math.min(x + 120, 760), y + 120, 38, 'rgba(66,38,63,0.85)', '#fff', lt - 2.0); } });
      break;
    }
    case 'bed': {     // 2 个镜头: 对称正面固定中景 (安静, 豆豆打呼) → 芋圆猛回头, 近景快速推 + 荷兰角
      const k = sub(lt, [1.3]);
      placeDog(2.5, 0.22, -0.6, -0.4); dog.update(gt * 0.6, { lie: 1, closed: true, tongue: false, headYaw: 0.1 });
      dog.raw.bodyPivot.scale.y *= 1 + 0.03 * Math.sin(gt * 2);
      placeCat(1.3, drop(lt - 0.2), 0.25, faceTo(1.2, -0.85));
      const turn = smooth((lt - 1.3) / 0.25);
      cat.update(gt, { yaw: lerp(0, -1.3, turn), pitch: lerp(0.15, -0.15, turn), ears: lerp(0.2, 0.8, turn), mouth: meowM(lt, lt > 1.55), eyes: lt < 1.3 ? 'half' : 'normal', look: lerp(0.5, -0.3, turn), paw: lt > 1.9 ? 1.1 + 0.2 * Math.sin(gt * 9) : 0 });
      if (k === 0) shot([2.05, 1.5, 4.3], [2.05, 0.7, -0.5], { fov: 38, hand: 0.15 });
      else { const c = cat.root.position; shot(lerp3([c.x - 0.1, 1.0, c.z + 2.3], [c.x - 0.1, 0.95, c.z + 1.9], smooth((lt - 1.3) / 1.9)), [c.x + 0.05, 0.85, c.z], { fov: lerp(44, 34, smooth((lt - 1.3) / 0.2)), roll: -0.09, punch: false, hand: 0.6 }); }
      L(() => { if (k === 0) { const [x, y] = proj(dog.root, [0, 1.4, 0]); ['Z', 'z', 'Z'].forEach((s, i) => { const u = (gt * 0.6 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(s, x + 30 + u * 80, y - u * 130, 44 + i * 10, '#ffffff', LAV, 8); ctx.globalAlpha = 1; }); } });
      L(() => { if (k === 1) { yell('这是我的窝！！', 560, 600, 60, lt - 1.55, { rot: 0.04 }); anger(840, 820, 1.4, lt - 1.9); } });
      break;
    }
    case 'look': {    // 西部片对峙: 豆豆眼睛大特写 ↔ 芋圆眼睛大特写 (正反打) → 全景: 芋圆冲到主人脚边 "他看我！"
      const k = sub(lt, [0.5, 1.0]);
      standGirl(-1.55, -0.6, 0.15, lt, { look: lt > 1.7 ? 0.8 : 0.2, headYaw: lt > 1.7 ? 0.45 : 0, headTilt: lt > 1.7 ? -0.15 : 0, shock: lt > 1.7 && lt < 2.0 });
      placeDog(2.0, 0, 0.45, -1.45);
      dog.update(gt, { headYaw: 0, look: -0.6, tilt: lt > 2.1 ? 0.35 : 0, tongue: lt > 2.1 });
      const run = runCat([0.0, 0, 0.7], [-0.9, 0, -0.05], (lt - 1.05) / 0.45, lt < 1.05 ? faceTo(1, 0) : undefined);
      if (lt >= 1.5) cat.root.rotation.y = faceTo(1, 0.15);
      cat.update(gt * (run ? 1.6 : 1), { walk: run ? 1 : 0, ears: lt > 0.75 ? 0.9 : 0, eyes: lt > 0.75 && lt < 1.0 ? 'half' : 'normal', mouth: meowM(lt, lt > 1.5), yaw: lt > 1.5 ? -0.9 : 0, pitch: lt > 1.5 ? -0.25 : 0, look: lt > 1.5 ? -1 : 0, tilt: lt > 1.5 ? -0.2 : 0 });
      if (k === 0) frame(dog.root, [0, 1.25, 0.6], lerp3([-0.9, 1.5, 4.2], [-0.9, 1.5, 3.8], lt / 0.5), { fov: 32, hand: 0.15 });
      else if (k === 1) frame(cat.root, [0, 1.25, 0.6], lerp3([-1.7, 1.5, 3.5], [-1.6, 1.5, 3.2], (lt - 0.5) / 0.5), { fov: 34, hand: 0.15, punch: false });
      else shot(lerp3([0.5, 2.2, 7.9], [0.4, 2.1, 7.1], smooth((lt - 1) / 2)), [0.3, 1.2, -0.1], { fov: 42, punch: false });
      L(() => { if (k === 0) pill('盯——', 540, 1180, 48, 'rgba(66,38,63,0.85)', '#fff', lt - 0.1); });
      L(() => { if (k === 1) pop('……', 540, 1180, 90, '#ffffff', lt - 0.6); });
      L(() => { if (lt > 1.5) { const [x, y] = proj(cat.root, [0, 2.2, 0]); bubble('他看我！他看我！', x + 70, y - 70, 46, lt - 1.5, -1); } });
      L(() => { if (lt > 2.1) { const [x, y] = proj(dog.root, [0, 1.8, 0]); pop('？', x, y, 90, LAV, lt - 2.1); } });
      break;
    }
    case 'phone': {   // 2 个镜头: 中近景 (主人笑着刷手机 + 手机画面插入), 芋圆从画框边探进来 → 宠物高度低机位双人镜头, 焦点从芋圆转到背景里毫不知情的主人 (反讽)
      const k = sub(lt, [1.5]);
      sitGirl(lt, { phone: true, headPitch: 0.3, look: 0.1, joy: true }); phone.visible = true;
      if (k === 0) {
        const peek = smooth((lt - 0.4) / 0.35);
        placeCat(lerp(-0.1, -0.75, peek), 0.62, -2.15, -1.3);
        cat.update(gt, { pitch: 0.15, yaw: -0.2, ears: lt > 0.8 ? 0.8 : 0, mouth: lt > 0.8 ? 'o' : 'w', eyes: 'normal', look: -1, lookY: 0.5 });
        placeDog(1.3, 0, 0.6, -0.9); dog.update(gt, {});
        shot(lerp3([0.6, 2.5, 2.0], [0.45, 2.45, 1.6], lt / 1.5), [-1.35, 1.6, -2.2], { fov: 40, hand: 0.5 });
      } else {
        placeDog(1.2, 0, 0.1, -1.35);
        const run = runCat([-0.6, 0, -0.9], [-0.1, 0, 0.45], (lt - 1.5) / 0.45);
        if (!run) cat.root.rotation.y = faceTo(1, 0.4);
        const at = lt > 1.95;
        cat.update(gt * (run ? 1.6 : 1), { walk: run ? 1 : 0, paw: at ? 1.25 + 0.15 * Math.sin(gt * 10) : 0, mouth: meowM(lt, at && lt < 2.9), yaw: at ? 0.6 * Math.sin((lt - 2) * 2.5) : 0, ears: 0.4, look: 0.5 });
        dog.update(gt, { headYaw: 0.1, tilt: lt > 2.3 ? 0.4 * Math.sin((lt - 2.3) * 3) : 0, look: 0.6 });
        const rack = smooth((lt - 2.75) / 0.4), gh = wp(girl.root, [0, 2.8, 0.3]);
        shot(lerp3([1.9, 0.75, 3.4], [1.7, 0.75, 3.1], smooth((lt - 1.5) / 1.9)), lerp3([0.2, 0.8, 0.3], [-0.5, 1.2, -0.6], rack), { fov: 40, dof: lerp3([-0.1, 0.7, 0.45], gh, rack), ap: 0.003, punch: false, hand: 0.5 });
      }
      L(() => { if (k === 0) {   // 手机画面插入 (2D)
        const a = back(clamp((lt - 0.1) / 0.35)); if (a <= 0) return;
        ctx.save(); ctx.translate(760, 700); ctx.rotate(0.06); ctx.scale(a, a);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-150, -260, 300, 520, 40); ctx.fill();
        ctx.fillStyle = '#fff3e0'; ctx.beginPath(); ctx.roundRect(-134, -240, 268, 480, 28); ctx.fill();
        ctx.fillStyle = '#f5a54a'; ctx.beginPath(); ctx.roundRect(-90, -120, 180, 150, 22); ctx.fill();
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 85, -100); ctx.lineTo(sx * 70, -175); ctx.lineTo(sx * 25, -118); ctx.fill(); }
        ctx.fillStyle = '#2b1c1c'; for (const sx of [-1, 1]) ctx.fillRect(sx * 42 - 16, -80, 32, 40);
        ctx.fillStyle = '#fff'; for (const sx of [-1, 1]) ctx.fillRect(sx * 42 - 12, -76, 12, 12);
        ctx.fillStyle = '#ff8fab'; ctx.fillRect(-12, -30, 24, 14);
        ctx.fillStyle = '#f5a54a'; ctx.beginPath(); ctx.roundRect(-70, 30, 140, 80, 20); ctx.fill();
        txt('别人家的猫', 0, 160, 34, INK); txt('♥ 10w+', 0, 206, 30, RED); ctx.restore();
        const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('！！', x - 20, y - 30, 100, RED, lt - 0.8);
      } });
      L(() => { if (k === 1 && lt < 2.9) { const [x, y] = proj(cat.root, [0, 2.2, 0]); bubble('喵！她在看别的猫！', clamp(x, 330, 750), y - 90, 44, lt - 1.95, 1); } });
      L(() => { if (lt > 2.4) { const [x, y] = proj(dog.root, [0, 1.6, 0]); pop('……关我啥事', clamp(x, 300, 800), y - 10, 44, LAV, lt - 2.4); } });
      L(() => { if (lt > 2.9) pill('主人：哈哈哈好可爱～（完全没发现）', 540, 600, 36, 'rgba(255,255,255,0.94)', INK, lt - 2.9); });
      break;
    }
    case 'late': {    // 2 个镜头: 猫背影低机位对着门, 门开了逆光 (等了很久的人回来了) → 反打: 过主人肩膀俯拍, 芋圆仰头一顿输出
      const k = sub(lt, [1.3]);
      setClock(9, 10);
      const open = smooth((lt - 0.15) / 0.5);
      door.userData.leaf.rotation.y = -1.6 * open;
      const w = clamp((lt - 0.4) / 0.9);
      standGirl(lerp(-4.3, -3.85, w), lerp(-3.5, -2.3, w), 0.25, lt, { walk: w < 1, headTilt: lt > 1.3 ? -0.2 : 0, nod: lt > 1.5, look: 0.2, shock: lt > 1.1 && lt < 1.5, headPitch: lt > 1.3 ? 0.35 : 0 });
      if (lt > 1.3) girl.arms[0].rotation.set(-1.9, 0, 0.6);
      placeCat(-3.25, 0, -1.25, faceTo(-0.6, -1.1));
      cat.update(gt, { mouth: meowM(lt, lt > 1.3), pitch: k ? -0.55 : -0.2, ears: k ? 0.3 : 0, eyes: 'normal', hop: k ? 0.5 : 0, paw: lt > 1.9 ? 1.0 + 0.3 * Math.sin(gt * 11) : 0, yaw: k ? 0.15 * Math.sin(gt * 6) : 0 });
      bloom.strength = k ? 0.18 : 0.18 + 0.5 * open;
      if (k === 0) shot(lerp3([-1.8, 0.6, 1.9], [-2.0, 0.6, 1.5], lt / 1.3), [-4.25, 1.4, -3.2], { fov: 38, hand: 0.3, dof: [-4.2, 1.4, -3.2], ap: 0.0012 });
      else { const c = wp(cat.root, [0, 1.0, 0.2]); shot(lerp3([-2.5, 3.4, -3.1], [-2.6, 3.2, -2.9], smooth((lt - 1.3) / 1.9)), c, { fov: 46, punch: false, hand: 0.7 }); }
      L(() => pill('21:10 · 晚归 10 分钟', W - 220, 240, 40, RED, '#fff', lt - 0.3));
      L(() => { if (k === 0 && lt > 0.7) pop('……终于回来了', 540, 560, 50, '#ffffff', lt - 0.7); });
      const words = ['喵！', '喵喵喵！', '去哪了！', '几点了！', '喵——！', '饿死了！'];
      words.forEach((s, i) => L(() => { if (k !== 1) return; const [x, y] = proj(cat.root, [0, 2.0, 0]); const a = lt - 1.35 - i * 0.27; if (a > 0) bubble(s, clamp(x + [150, -170, 210, -130, 120, -200][i], 200, 880), y - 60 - (i % 3) * 110, 42, a, i % 2 ? 1 : -1); }));
      break;
    }
    case 'storm': {   // 高潮蒙太奇: 每 0.4 秒一刀, 近景/特写在猫 · 主人 · 狗之间来回切, 荷兰角越来越大 → 最后猛拉成全景, 满屏气泡
      const k = sub(lt, [0.45, 0.85, 1.25, 1.6, 1.95, 2.3, 2.65, 2.9]);
      sitGirl(lt, { shock: true, headPitch: 0.2, look: 0.3 * Math.sin(gt * 9) });
      placeDog(0.9, 0, 0.6, -0.6); dog.update(gt, { lie: 1, closed: true, tongue: false });
      dog.raw.ears.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * 0.9);
      placeCat(-1.1, 0, -0.85, faceTo(0.35, 1) + 0.05 * Math.sin(gt * 7));
      cat.update(gt * 1.4, { mouth: meowM(lt * 1.6), pitch: -0.35, ears: 0.2, hop: 0.6, paw: 1.0 + 0.4 * Math.sin(gt * 13), yaw: 0.3 * Math.sin(gt * 5), look: Math.sin(gt * 4), lookY: -1 });
      const sh = 0.015 + 0.03 * smooth(lt / dur), o = { punch: false, hand: 0.8, shake: sh };
      const cuts = [
        () => frame(cat.root, [0, 1.2, 0.5], [2.4, 1.5, 5.0], { ...o, fov: 36, roll: 0.08 }),
        () => frame(girl.root, [0, 2.85, 0.3], [0.5, 2.9, 2.4], { ...o, fov: 30, roll: -0.08 }),
        () => frame(cat.root, [0, 1.2, 0.5], [-2.4, 0.8, 4.8], { ...o, fov: 36, roll: -0.12 }),
        () => frame(dog.root, [0, 0.9, 0.5], [0.9, 1.6, 4.2], { ...o, fov: 34, roll: 0.1 }),
        () => frame(cat.root, [0, 1.1, 0.6], [0.6, 1.1, 4.6], { ...o, fov: 34, roll: 0.15 }),
        () => frame(girl.root, [0, 2.9, 0.4], [0.2, 2.95, 1.6], { ...o, fov: 28, roll: -0.15 }),
        () => frame(cat.root, [0, 1.2, 0.5], [1.8, 3.4, 4.4], { ...o, fov: 36, roll: 0.18 }),
        () => frame(girl.root, [0, 2.85, 0.3], [-0.6, 2.7, 2.2], { ...o, fov: 32, roll: -0.18 }),
        () => { const z = smooth((lt - 2.9) / 0.25); shot(lerp3([-0.8, 1.0, 1.4], [1.2, 2.8, 4.6], z), [-1.2, 1.4, -1.3], { ...o, fov: lerp(30, 48, z), shake: 0.05 }); },
      ];
      cuts[k]();
      const list = ['他看我！', '碗空了！', '鸟在笑我！', '门关着！', '下雨了！', '狗狗放屁！', '你不理我！', '沙发是我的！', '水不新鲜！', '窗外有猫！', '你出门了！', '喵喵喵喵！'];
      const pos = [[300, 600], [780, 560], [520, 420], [230, 820], [840, 800], [560, 700], [300, 1020], [800, 1030], [520, 940], [240, 1230], [820, 1240], [540, 1150]];
      list.forEach((s, i) => L(() => { const a = lt - 0.15 - i * 0.2; if (a > 0) yell(s, pos[i][0], pos[i][1], 44, a, { rot: (i % 3 - 1) * 0.08, bg: ['#fff36b', '#ffffff', '#ffd3e0', '#d8ccff'][i % 4] }); }));
      vigNext = 0.25;
      break;
    }
    case 'why': {     // 科普: 紫色台子, 芋圆冲主人喵喵叫 + 声波, 卡片逐条弹出
      room.visible = false; stage.visible = true; stage.material.color.set('#b79be6'); setSky('#8e6fd6', '#d6c6ff');
      kneelGirl(0.95, -0.2, -0.5, lt, { look: -0.6, joy: lt > 2.5, nod: true, headYaw: -0.25 });
      placeCat(-0.95, drop(lt), 0.15, 0.7);
      cat.update(gt, { mouth: meowM(lt, lt > 0.8 && (lt % 1.4) < 0.8), yaw: 0.35, pitch: -0.2, eyes: lt > 3.2 ? 'happy' : 'normal', look: 0.8 });
      { const a = lerp(-0.3, 0.25, smooth(lt / dur)); shot([7.4 * Math.sin(a), 1.9, 7.4 * Math.cos(a)], [0.0, 1.2, 0.0], { fov: 40, hand: 0.3 }); }
      L(() => { if (lt > 0.8) { const [x, y] = proj(cat.root, [0.4, 1.6, 0.5]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const u = (gt * 1.2 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, 40 + u * 120, -0.6, 0.6); ctx.stroke(); } ctx.globalAlpha = 1; } });
      ['成年猫之间很少用“喵”交流', '“喵”主要是说给人听的', '它会记住：哪种叫声你回应最快', '你越回应，它就越爱“说”']
        .forEach((s, i) => L(() => pill(s, 540, 330 + i * 104, 40, i === 3 ? RED : 'rgba(255,255,255,0.94)', i === 3 ? '#fff' : INK, lt - 0.3 - i * 0.6)));
      break;
    }
    case 'calm': {    // 傍晚, 主人坐在地毯上难过; 芋圆没有叫, 走过来靠着她趴下打呼, 豆豆也趴在另一边 → 她笑了
      setSky('#f6a37a', '#ffd2a8'); glassMat.color.set('#ffc9a8'); sun.color.set('#ffb47a'); hemi.color.set('#ffd9c4');
      warmLight.position.set(0.2, 2.2, 1.2); warmLight.intensity = 3 + 2 * smooth(lt / dur); bloom.strength = 0.3;
      const smile = lt > 2.8;
      kneelGirl(0.2, 0.0, 0, lt, { sad: !smile, cry: smile ? 0 : 0.8, joy: smile, headPitch: smile ? 0.15 : 0.45, look: smile ? 0.6 : 0, pet: smile, sob: !smile && lt < 1.4 });
      const wk = clamp(lt / 1.3);
      placeCat(lerp(2.2, 0.95, smooth(wk)), 0, lerp(1.4, 0.75, smooth(wk)), wk < 1 ? faceTo(-1.25, -0.65) : lerp(faceTo(-1.25, -0.65), -0.55, smooth((lt - 1.3) / 0.4)));
      cat.update(gt * (wk < 1 ? 1 : 0.6), { walk: wk < 1 ? 0.6 : 0, lie: smooth((lt - 1.4) / 0.5) * 0.9, eyes: lt > 2.0 ? 'closed' : 'normal', pitch: lt > 1.4 ? 0.1 : 0, yaw: lt > 1.4 ? -0.3 : 0, tilt: lt > 2.0 ? 0.35 : 0, look: -0.6, lookY: -0.6 });
      placeDog(-1.05, 0, 0.35, 1.3); dog.update(gt * 0.6, { lie: 1, closed: lt > 1.0, tongue: false });
      motes.visible = true; motes.position.set(0.2, 0, 0.4);
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = smile; const u = ((lt - 2.8) * 0.35 + i / 7) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.3, 1.6 + u * 2.4, 0.4 + Math.cos(i) * 0.4); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot(lerp3([0.7, 2.6, 7.8], [0.45, 2.0, 4.2], e), lerp3([0.3, 1.0, 0.3], [0.25, 1.3, 0.2], e), { fov: 38, hand: 0.25, punch: false, dof: [0.25, 1.3, 0.2], ap: 0.0012, sunOff: [6, 4, 3] }); }
      L(() => { if (lt > 2.0) { ctx.globalAlpha = clamp((lt - 2.0) / 0.5); txt('呼噜……呼噜……', 540, 1240, 54, '#ffffff', '#b0567d', 10); ctx.globalAlpha = 1; } });
      L(() => pill('只是安静地，陪着你', 540, 520, 46, 'rgba(255,255,255,0.94)', PINK, lt - 3.0));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      kneelGirl(-0.85, -0.3, 0.35, lt, { joy: true, look: 0.3, headYaw: 0.2, wave: true });
      placeCat(0.35, 0, 0.55, -0.3 + 0.2 * Math.sin(lt * 1.2));
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      placeDog(1.45, 0, -0.1, -0.5); dog.update(gt, { hop: true, happy: true, excited: true });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.4, 0.3 + u * 4.0, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot([0, lerp(1.6, 3.0, e), lerp(7.0, 9.6, e)], [0, lerp(2.2, 2.7, e), 0], { hand: 0.3 }); }
      break;
    }
  }
}

let vigNext = 0;
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = []; vigNext = 0;
  setup(name, lt, dur, gt);
  const C = CAM, tgt = new THREE.Vector3(...C.tgt);
  const so = C.sunOff || [5, 9, 6];
  sun.target.position.set(C.tgt[0], 0, C.tgt[2]); sun.position.set(C.tgt[0] + so[0], so[1], C.tgt[2] + so[2]);
  const push = C.punch ? 1 - 0.12 * (1 - back(lt / 0.45)) : 1;
  const pos = tgt.clone().add(new THREE.Vector3(...C.pos).sub(tgt).multiplyScalar(push));
  const hh = 0.06 * C.hand, sh = C.shake;
  pos.x += hh * Math.sin(lt * 0.9 + i) + 0.4 * hh * Math.sin(lt * 2.3 + i * 3) + sh * Math.sin(gt * 53);
  pos.y += 0.6 * hh * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = C.fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt);
  camera.rotateZ(C.roll + 0.004 * C.hand * Math.sin(lt * 1.1 + i));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  bokeh.enabled = !!C.dof;
  if (C.dof) { bokeh.uniforms.focus.value = pos.distanceTo(new THREE.Vector3(...C.dof)); bokeh.uniforms.aperture.value = C.ap; bokeh.uniforms.maxblur.value = 0.012; }
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; motes.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (vigNext) { const g = ctx.createRadialGradient(540, 900, 380, 540, 900, 1200); g.addColorStop(0, 'rgba(232,69,95,0)'); g.addColorStop(1, `rgba(232,69,95,${vigNext * (0.7 + 0.3 * Math.sin(gt * 12))})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 500); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -190, 860, 380, 36); ctx.fill();
    txt('假如你家猫', 0, -110, 70, INK); txt('学会了告状', 0, -10, 96, LAV); txt('会发生什么？', 0, 100, 70, INK); ctx.restore();
    if (lt > 0.9) txt('全家的事，它都要管', 540, 790, 54 * back((lt - 0.9) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它什么都跟你说', 540, 420, 70, '#ffffff', '#c23f74', 12);
    txt('因为在它心里，你最可靠', 540, 520, 72, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今天，记得回它一句“嗯嗯” ♥', 540, 650, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.4);
    txt('你家猫都告过什么状？评论区说说 ↓', 540, 760, 42, '#a2285e', '#ffffff', 9);
    ctx.globalAlpha = 1;
  }
  if (!['title', 'why', 'end'].includes(name)) nameTag(lt + (i > 1 ? 1 : 0));
  drawHUD(sc, lt, gt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
