// 《今天你家猫又犯什么错了？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主角: D 套配套小猫 "芋圆" (浅粉小鱼猫 + 薰衣草紫星星领巾 + 柠檬黄星星发夹); 主人: D 套女生 (双马尾 + 星星卫衣 + 短裤).
// 全片在一个客厅里: 今日犯错 1 → 2 → 4 → 8 → 16 → 32 → 99+, 每个错都翻一倍, 越来越离谱.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 犯错次数, 字幕, 英文, 罪名, 现场, 红标签]
const SCENES = [
  [3.0, 'title', 0, '', '', '', '', ''],
  [3.6, 'cup', 1, '第 1 个错：盯着你的眼睛\n把杯子推下了桌', 'Mistake #1: It looked you in the eye and pushed your mug off the table.', '推杯子', '茶几', '故意的'],
  [3.0, 'plant', 2, '第 2 个错：把你的绿植啃秃了', 'Mistake #2: It chewed your plant bald.', '啃绿植', '窗边', '还在嚼'],
  [3.2, 'tissue', 4, '第 4 个错：一整卷纸巾\n被它拆成了雪', 'Mistake #4: A whole roll of tissue, turned into snow.', '拆纸巾', '客厅', '下雪了'],
  [3.0, 'laptop', 8, '第 8 个错：在你的键盘上睡着了\n方案多了 3000 个 g', 'Mistake #8: It fell asleep on your keyboard. Your report gained 3000 g\'s.', '压键盘', '茶几', '明天要交'],
  [3.0, 'sofa', 16, '第 16 个错：把新沙发\n抓成了流苏款', 'Mistake #16: It turned the new sofa into a fringe sofa.', '抓沙发', '沙发', '刚买的'],
  [3.4, 'night', 32, '第 32 个错：凌晨 4 点踩你脸\n叫你起来陪它玩', 'Mistake #32: 4 a.m. Paw on your face. Time to play.', '踩脸', '你脸上', '凌晨四点'],
  [3.8, 'storm', 99, '第 99+ 个错：\n今天的错已经数不过来了', 'Mistake #99+: Too many to count today.', '全部', '全屋', '数不过来'],
  [4.8, 'why', 0, '它真的是在故意气你吗？\n其实大多是猫的天性', 'Is it trying to annoy you? Mostly, it is just being a cat.', '', '', ''],
  [5.0, 'calm', 0, '可你打碎杯子、哭着坐在地上那天\n它一点都没怪你', 'But the day you broke your mug and cried, it did not blame you at all.', '', '', ''],
  [4.2, 'end', 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家猫也这样', '杯子：我做错了什么', '它还看着你推', '纸巾杀手', '键盘侠本侠', '沙发已阵亡', '凌晨四点的闹钟', '哈哈哈哈哈',
  '笑死', '这就是我家猫', '罪大恶极但好可爱', '原谅它了', '打它？舍不得', '主人：算了算了', '一天八百个错', '它：我做错了什么？'];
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
const catBed = new THREE.Group(); add(catBed, 4.6, 0, -1.4);
{
  add(mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 32), std('#a98fdc')), 0, 0.08, 0, catBed);
  const ring = mesh(new THREE.TorusGeometry(0.85, 0.24, 14, 32), std('#c9b3ee')); ring.rotation.x = Math.PI / 2; add(ring, 0, 0.3, 0, catBed);
  add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32), std('#fff6ea')), 0, 0.2, 0, catBed);
}
// 茶几 (空桌面, 道具按场景摆)
const table = new THREE.Group(); add(table, 0.55, 0, -0.75);
const TOP = 0.68;
{
  add(box(1.5, 0.12, 0.9, '#fff6ea', 0.05), 0, 0.62, 0, table);
  for (const [x, z] of [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.32], [0.62, 0.32]]) add(box(0.1, 0.58, 0.1, '#b98252', 0.03), x, 0.29, z, table);
}
// 主人最爱的柠檬黄马克杯 (白色小星星)
function makeMug() {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.22, 24), std('#ffd76a')); body.position.y = 0.11; g.add(body);
  const hd = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), std('#ffd76a')); hd.position.set(0.12, 0.11, 0); g.add(hd);
  const tea = mesh(new THREE.CircleGeometry(0.095, 20), std('#b98a5a')); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.2; g.add(tea);
  const st = box(0.05, 0.05, 0.01, '#ffffff', 0.005); st.position.set(0, 0.12, 0.108); st.rotation.z = 0.78; g.add(st);
  return g;
}
const mug = makeMug(); scene.add(mug);
const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshStandardMaterial({ color: '#b98a5a', transparent: true, opacity: 0.75, roughness: 0.1 }));
puddle.rotation.x = -Math.PI / 2; puddle.receiveShadow = true; scene.add(puddle);
// 碎杯子 (反转段: 主人自己打碎的)
const shards = [];
for (let i = 0; i < 7; i++) { const s = box(0.06 + (i % 3) * 0.03, 0.03, 0.05 + (i % 2) * 0.04, i % 3 ? '#ffd76a' : '#ffffff', 0.01); scene.add(s); shards.push(s); }
// 绿植 (窗边)
const plant = new THREE.Group(); add(plant, 1.25, 0, -2.15);
const leaves = [];
{
  add(box(0.6, 0.55, 0.6, '#f6c77a', 0.08), 0, 0.275, 0, plant);
  add(box(0.5, 0.04, 0.5, '#8a5a42', 0.02), 0, 0.56, 0, plant);
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Group(); add(p, Math.sin(i * 2.4) * 0.12, 0.56, Math.cos(i * 2.4) * 0.12, plant);
    const l = box(0.2, 0.8, 0.05, i % 2 ? '#6fbf7f' : '#58ab6c', 0.04); l.position.y = 0.4; p.add(l);
    p.rotation.set(Math.cos(i * 2.4) * 0.45, i * 0.7, -Math.sin(i * 2.4) * 0.45); leaves.push(p);
  }
}
const leafBits = [];
for (let i = 0; i < 12; i++) { const b = box(0.09, 0.02, 0.06, i % 2 ? '#6fbf7f' : '#58ab6c', 0.01); scene.add(b); leafBits.push(b); }
// 纸巾卷 + 拉出来的长条 + 满天飞的纸屑
const roll = new THREE.Group(); scene.add(roll);
{
  const r = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 24), std('#ffffff')); r.rotation.z = Math.PI / 2; roll.add(r);
  const core = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.31, 16), std('#d9c3a5')); core.rotation.z = Math.PI / 2; roll.add(core);
}
const strip = [];
for (let i = 0; i < 46; i++) { const s = box(0.26, 0.012, 0.15, '#ffffff', 0.004); scene.add(s); strip.push(s); }
const paperMat = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.9 });
const confetti = [];
for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.11), paperMat); m.castShadow = true; scene.add(m); confetti.push(m); }
// 笔记本电脑 (屏幕是 canvas, 每帧重画)
const laptop = new THREE.Group(); scene.add(laptop);
const screenTex = canvasTex(512, 320, () => {});
const lid = new THREE.Group();
{
  add(box(0.8, 0.04, 0.54, '#c9b3ee', 0.02), 0, 0.02, 0, laptop);
  add(box(0.66, 0.01, 0.3, '#a98fdc', 0.005), 0, 0.045, 0.03, laptop);
  add(lid, 0, 0.04, -0.26, laptop);
  add(box(0.8, 0.52, 0.03, '#c9b3ee', 0.02), 0, 0.26, 0, lid);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), new THREE.MeshBasicMaterial({ map: screenTex })), 0, 0.26, 0.017, lid);
  lid.rotation.x = -0.25;
}
function drawScreen(nG, save) {
  const g = screenTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#8464c4'; g.fillRect(0, 0, 512, 34); g.fillStyle = '#fff'; g.font = `20px ${FONT}`; g.textBaseline = 'middle'; g.fillText('方案_最终版_v9.doc', 14, 18);
  g.fillStyle = '#42263f'; g.font = `22px ${FONT}`;
  ['一、项目背景', '本季度用户增长目标为', '二、执行计划'].forEach((s, i) => g.fillText(s, 20, 62 + i * 32));
  g.font = 'bold 24px monospace'; g.fillStyle = '#42263f';
  const s = 'g'.repeat(Math.floor(nG)); for (let r = 0; r * 34 < s.length; r++) g.fillText(s.slice(r * 34, r * 34 + 34), 20, 162 + r * 28);
  if (save) { g.fillStyle = '#2ea47c'; g.font = `18px ${FONT}`; g.fillText('✓ 已自动保存', 380, 304); }
  screenTex.needsUpdate = true;
}
// 沙发抓痕 (贴在沙发正面的透明 canvas) + 掏出来的棉花
const scratchTex = canvasTex(512, 256, () => {});
const scratchPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.64), new THREE.MeshStandardMaterial({ map: scratchTex, transparent: true, roughness: 0.9 }));
add(scratchPlane, 0, 0.45, 0.605, sofa);
function drawScratch(k) {
  const g = scratchTex.userData.g; g.clearRect(0, 0, 512, 256);
  const r = rng(77), n = Math.floor(k * 26);
  for (let i = 0; i < n; i++) {
    const x = 285 + (r() - 0.5) * 170, y = 20 + r() * 110, len = 70 + r() * 90;
    g.strokeStyle = 'rgba(60,80,150,0.85)'; g.lineWidth = 8; g.lineCap = 'round';
    for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x + j * 12, y); g.lineTo(x + j * 12 + 6, y + len); g.stroke(); }
    if (i % 3 === 0) { g.fillStyle = '#ffffff'; for (let j = 0; j < 4; j++) g.fillRect(x + j * 10 - 4, y + len, 6, 40 + r() * 30); }   // 流苏
  }
  scratchTex.needsUpdate = true;
}
const stuffing = [];
for (let i = 0; i < 10; i++) { const s = mesh(new THREE.SphereGeometry(0.07 + (i % 3) * 0.025, 10, 8), std('#ffffff')); scene.add(s); stuffing.push(s); }
// 夜里: 枕头 + 小被子
const pillow = box(0.9, 0.2, 0.55, '#ffd3e0', 0.1); scene.add(pillow);
const blanket = box(1.15, 0.14, 1.5, '#c9b3ee', 0.06); scene.add(blanket);
const moon = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); add(moon, 3.2, 3.0, -3.36);

// 角色
const cat = makeCatFor('D', { maxTails: 1 }); scene.add(cat.root);
const girl = makeGirl('D'); scene.add(girl.root);
const phone = box(0.12, 0.22, 0.03, '#c9b3ee', 0.02);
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
  const [, name, n, , , what, where, tag] = sc;
  if (['title', 'why', 'end'].includes(name)) return;
  const x = 34, y = 196, calm = name === 'calm';
  txt(calm ? '它怪你的次数' : '今日犯错', x, y, 44, '#fff', INK, 8, 'left');
  txt(calm ? 'B L A M E' : 'M I S T A K E S', x, y + 36, 20, '#fff', INK, 4, 'left');
  let num = String(n);
  if (name === 'storm') { const k = Math.floor(lerp(32, 99, smooth(lt / 2.2))); num = lt > 2.2 ? '99+' : String(k); }
  const ns = 120 * (0.7 + 0.3 * back(lt / 0.4)) * (name === 'storm' ? 1 + 0.06 * Math.sin(gt * 30) : 1);
  txt(num, x, y + 116, ns, name === 'storm' ? '#ffe14a' : calm ? '#bdf7c6' : '#fff', INK, 10, 'left');
  if (calm) {
    txt('你今天：打碎了杯子', x, y + 196, 32, '#fff', INK, 7, 'left');
    txt('它：只是来陪你', x, y + 238, 32, '#fff', INK, 7, 'left');
  } else {
    txt(`罪名：${what}`, x, y + 196, 32, '#fff', INK, 7, 'left');
    txt(`现场：${where}`, x, y + 238, 32, '#fff', INK, 7, 'left');
  }
  const t2 = calm ? '一点都不怪你' : tag;
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(t2).width + 40;
  const ta = back(clamp((lt - 0.3) / 0.35));
  ctx.save(); ctx.translate(x, y + 300); ctx.scale(ta, ta);
  ctx.fillStyle = calm ? MINT : RED; ctx.beginPath(); ctx.roundRect(0, 0, tw, 48, 24); ctx.fill();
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
  const start = STARTS[IDX.night] + 1.6, end = STARTS[IDX.storm] + SCENES[IDX.storm][0];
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
function runCat(a, b, u, ry) { const e = smooth(u); placeCat(lerp(a[0], b[0], e), Math.abs(Math.sin(u * Math.PI * 4)) * 0.12 * (u > 0 && u < 1), lerp(a[2], b[2], e), ry ?? faceTo(b[0] - a[0], b[2] - a[2])); return u > 0 && u < 1; }
const CS = 0.66;
const _wv = new THREE.Vector3();
function wp(obj, p) { obj.updateMatrixWorld(true); _wv.set(...p); obj.localToWorld(_wv); return [_wv.x, _wv.y, _wv.z]; }
function frame(obj, tgt, cam, o = {}) { shot(wp(obj, cam), wp(obj, tgt), o); }
const sub = (lt, cuts) => { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return k; };

// ---- 道具状态
const MUG_FLOOR = [1.62, 0.11, -0.55];
function mugOnFloor() { mug.visible = true; mug.position.set(...MUG_FLOOR); mug.rotation.set(0, 0.4, -Math.PI / 2); mug.children[2].visible = false; puddle.visible = true; puddle.position.set(1.75, 0.012, -0.35); puddle.scale.setScalar(1); }
function chewLeaves(k) { leaves.forEach((l, i) => { const e = clamp(k * 1.4 - i * 0.05); l.scale.set(1, lerp(1, i % 3 ? 0.3 : 0.55, e), 1); }); }
function leafBitsOn(n) { const r = rng(31); leafBits.forEach((b, i) => { b.visible = i < n; b.position.set(0.75 + (r() - 0.5) * 1.1, 0.012, -1.55 + (r() - 0.5) * 0.7); b.rotation.set(0, r() * 6, 0); }); }
const stripPos = s => [-0.35 + 0.5 * s, 0.045, 0.75 + 0.3 * s + 0.28 * Math.sin(s * 2.4)];
function layStrip(n) {
  strip.forEach((p, i) => {
    p.visible = i < n; if (!p.visible) return;
    const s = i * 0.11, a = stripPos(s), b = stripPos(s + 0.05);
    p.position.set(...a); p.rotation.set(0, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, 0);
  });
  const e = stripPos(n * 0.11); roll.visible = true; roll.position.set(e[0], 0.16, e[2]); roll.rotation.set(0, Math.atan2(1, 0.3) + Math.PI / 2, n * 0.4);
}
function flatPaper(n, cx = 0.4, cz = 0.9, rad = 2.2) {   // 地上散落的纸屑
  const r = rng(55); confetti.forEach((m, i) => { m.visible = i < n; const a = r() * 7, d = Math.sqrt(r()) * rad; m.position.set(cx + Math.cos(a) * d, 0.04 + i * 0.0003, cz + Math.sin(a) * d * 0.8); m.rotation.set(-Math.PI / 2, 0, r() * 6); });
}
function snow(lt, cx, cz, n, spread = 1.6, h = 2.4) {   // 纸屑满天飞
  const r = rng(91);
  confetti.forEach((m, i) => {
    if (i >= n) return;
    const a = r() * 7, d = (0.3 + r()) * spread, sp = 0.45 + r() * 0.4, ph = r();
    const u = (lt * sp + ph) % 1;
    m.visible = true;
    m.position.set(cx + Math.cos(a) * d * u + 0.1 * Math.sin(lt * 5 + i), 0.2 + h * Math.sin(Math.PI * Math.min(1, u * 1.3)) * (1 - u * 0.4), cz + Math.sin(a) * d * u);
    m.rotation.set(lt * (2 + r() * 3) + i, lt * 1.7 + i, lt * 2.3);
  });
}
function messFrom(i) {   // 累积的“案发现场”: 前面犯的错留在屋里
  if (i > IDX.cup && i <= IDX.storm) mugOnFloor();
  if (i > IDX.plant && i <= IDX.storm) { chewLeaves(1); leafBitsOn(12); }
  if (i > IDX.tissue && i <= IDX.storm) { layStrip(46); flatPaper(40); }
  if (i > IDX.sofa && i <= IDX.storm) drawScratch(1);
}

function setup(name, lt, dur, gt, si) {
  room.visible = true; stage.visible = false; sofa.visible = true; table.visible = true;
  cat.root.visible = true; girl.root.visible = false; hearts.forEach(h => h.visible = false);
  phone.visible = false; motes.visible = false; moon.visible = false;
  mug.visible = false; mug.children[2].visible = true; puddle.visible = false; shards.forEach(s => s.visible = false);
  chewLeaves(0); leafBits.forEach(b => b.visible = false); roll.visible = false; strip.forEach(s => s.visible = false); confetti.forEach(c => c.visible = false);
  laptop.visible = false; drawScratch(0); stuffing.forEach(s => s.visible = false); pillow.visible = false; blanket.visible = false;
  cat.root.scale.setScalar(CS); cat.bodyPivot.rotation.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(0.85);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  warmLight.intensity = 0; bloom.strength = 0.18;
  setSky('#79b6f0', '#cfe6fb'); glassMat.color.set('#ffffff');
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 1.7 + i); });
  setClock(9 + si * 1.2, 10 + gt * 0.6);
  messFrom(si);
  shot([0.5, 3.0, 9.5], [0, 1.3, -0.5]);
  switch (name) {
    case 'title': {   // 大摇臂: 高处俯瞰安静整洁的客厅 → 降到猫的高度, 芋圆从天而降 (“嫌疑猫”登场)
      sitGirl(lt, { phone: true, headPitch: 0.3, look: 0.3 }); phone.visible = true;
      mug.visible = true; mug.position.set(1.05, TOP, -0.7); mug.rotation.set(0, 0.4, 0);
      placeCat(0.1, drop(lt - 0.3), 0.9, 0.15);
      cat.update(gt, { pitch: lt > 1.1 ? -0.25 : 0, yaw: lt > 1.3 ? 0.6 * Math.sin((lt - 1.3) * 2.2) : 0, eyes: 'normal', look: Math.sin(lt * 2.2) });
      const e = smooth(lt / 2.4);
      shot(lerp3([0.6, 6.5, 7.5], [0.5, 0.45, 3.4], e), lerp3([0, 0.6, -0.5], [0.1, 1.3, 0.6], e), { punch: false, fov: lerp(46, 40, e), hand: 0.4, shake: lt > 0.95 && lt < 1.2 ? 0.05 : 0 });
      break;
    }
    case 'cup': {     // 3 个镜头: 中景·芋圆盯着镜头 (主人) 慢慢推杯子 → 低机位插入·杯子掉落 → 反打: 主人崩溃, 芋圆一脸无辜
      const k = sub(lt, [1.45, 2.2]);
      const look = lt > 2.2;
      sitGirl(lt, { phone: lt < 1.0, headPitch: lt < 1.0 ? 0.3 : 0.05, look: 0.9, shock: lt > 2.2, headYaw: lt > 1.0 ? 0.5 : 0 }); phone.visible = lt < 1.0;
      if (lt > 2.2) girl.arms.forEach((a, i) => { a.rotation.x = -2.3; a.rotation.z = (i ? 1 : -1) * 0.5; });
      placeCat(0.42, TOP, -0.72, Math.PI / 2);
      const push = clamp((lt - 0.3) / 1.1);
      cat.update(gt, { paw: lt < 1.5 ? 0.9 + 0.35 * Math.sin(lt * 6) * (lt > 0.3) : 0, yaw: k === 0 ? -1.1 : k === 1 ? 0.2 : lerp(0.2, -1.2, smooth((lt - 2.4) / 0.3)), pitch: k === 1 ? 0.35 : -0.05, eyes: 'normal', look: k === 0 ? -1 : 0.5, lookY: k === 1 ? 1 : 0, tilt: k === 2 ? 0.25 : 0, mouth: 'w' });
      mug.visible = true;
      const f = clamp((lt - 1.45) / 0.42);
      if (f <= 0) { mug.position.set(lerp(1.12, 1.27, smooth(push)), TOP, -0.62); mug.rotation.set(0, 0.4, -0.05 * push); }
      else if (f < 1) { mug.position.set(1.27 + 0.32 * f, Math.max(0.11, TOP + 0.05 - TOP * f * f), lerp(-0.62, -0.55, f)); mug.rotation.set(0, 0.4, -f * Math.PI * 0.5 - f * 1.2); mug.children[2].visible = false; }
      else { mugOnFloor(); const pk = clamp((lt - 1.87) / 0.5); puddle.scale.setScalar(Math.max(0.01, back(pk))); mug.position.x += 0.08 * smooth(pk); mug.rotation.y = 0.4 + 0.3 * smooth(pk); }
      if (k === 0) shot(lerp3([2.5, 1.95, 2.9], [2.3, 1.9, 2.6], lt / 1.45), [0.95, 1.2, -0.72], { fov: 38, hand: 0.35 });
      else if (k === 1) shot(lerp3([2.4, 0.35, 0.9], [2.3, 0.3, 0.75], (lt - 1.45) / 0.75), [1.45, 0.4, -0.65], { fov: 40, punch: false, hand: 0.25 });
      else shot(lerp3([2.9, 1.8, 1.7], [2.7, 1.7, 1.5], smooth((lt - 2.2) / 1.4)), [-0.5, 1.3, -1.4], { fov: 44, punch: false, hand: 0.6 });
      L(() => { if (k === 0) pill('盯——', 540, 560, 50, 'rgba(66,38,63,0.85)', '#fff', lt - 0.25); });
      L(() => { if (k === 0 && lt > 0.7) { const [x, y] = proj(mug, [0, 0.2, 0]); pop('一点…一点…', clamp(x, 260, 820), y - 120, 46, LAV, lt - 0.7); } });
      L(() => { if (k === 1 && lt > 1.85) pop('啪！', 560, 760, 170, RED, lt - 1.87); });
      L(() => { if (k === 2) { const [x, y] = proj(girl.root, [0, 3.4, 0]); yell('我的杯子！！', clamp(x + 80, 300, 760), y - 30, 52, lt - 2.3, { rot: -0.05 }); } });
      L(() => { if (k === 2 && lt > 2.75) { const [x, y] = proj(cat.root, [0, 2.0, 0]); bubble('喵？（不是我）', clamp(x + 40, 300, 800), y - 60, 42, lt - 2.75, -1); } });
      break;
    }
    case 'plant': {   // 2 个镜头: 叶子缝里的芋圆 (前景虚化的绿叶) 啃得正香 → 近景: 被发现了, 嘴里还叼着叶子
      const k = sub(lt, [1.5]);
      placeCat(0.3, drop(lt - 0.1) * 0.3, -2.0, Math.PI / 2);
      const chew = clamp(lt / 2.6); chewLeaves(chew); leafBitsOn(Math.floor(chew * 12));
      cat.update(gt, { chew: k === 0 || lt > 2.3, pitch: k === 0 ? -0.15 : 0.0, yaw: k === 1 ? lerp(0, -1.0, smooth((lt - 1.5) / 0.3)) : 0.15 * Math.sin(lt * 3), eyes: k === 0 ? 'happy' : 'normal', look: k === 1 ? 1 : 0, ears: 0, tilt: k === 1 ? -0.15 : 0 });
      if (k === 0) shot(lerp3([2.4, 1.7, 1.7], [2.2, 1.6, 1.4], lt / 1.5), [0.85, 0.95, -2.05], { fov: 40, hand: 0.4 });
      else shot(lerp3([0.75, 1.55, 1.9], [0.7, 1.5, 1.5], smooth((lt - 1.5) / 1.5)), [0.6, 1.15, -2.0], { fov: lerp(46, 36, smooth((lt - 1.5) / 0.2)), punch: false, hand: 0.4 });
      L(() => { if (k === 0) { const [x, y] = proj(cat.root, [0, 1.7, 0.4]); pill('咔嚓咔嚓', clamp(x - 140, 200, 860), y - 140, 44, 'rgba(255,255,255,0.92)', INK, lt - 0.3); } });
      L(() => { if (k === 1) { const [x, y] = proj(cat.root, [0, 2.0, 0]); bubble('我在帮你修剪～', clamp(x + 30, 320, 760), y - 70, 46, lt - 1.75, -1); } });
      L(() => { if (k === 1) pill('⚠ 很多绿植对猫有毒，要放好哦', 540, 1290, 36, 'rgba(66,38,63,0.88)', '#fff', lt - 2.1); });
      break;
    }
    case 'tissue': {  // 2 个镜头: 低机位·芋圆扑纸巾卷, 纸巾越拉越长 → 正俯拍: 一条长长的纸巾路 + 纸屑像下雪
      const k = sub(lt, [1.6]);
      const n = Math.floor(lerp(4, 46, smooth(lt / 2.6)));
      layStrip(n);
      const e = stripPos(n * 0.11);
      const cp = [lerp(-0.8, e[0] - 0.75, 0.6), 0, lerp(0.4, e[2] - 0.3, 0.6)];
      placeCat(cp[0], Math.abs(Math.sin(lt * 9)) * 0.18, cp[2], faceTo(e[0] - cp[0], e[2] - cp[2]));
      cat.update(gt * 1.3, { hop: 0.6, paw: 1.1 + 0.4 * Math.sin(gt * 12), pitch: -0.05, eyes: 'normal', mouth: (lt * 3) % 1 < 0.3 ? 'o' : 'w', look: 0.3 * Math.sin(gt * 4), ears: 0.3 });
      snow(lt, cp[0], cp[2], k ? 60 : 30, 1.6, 2.0);
      if (k === 0) shot(lerp3([2.6, 1.1, 4.0], [2.3, 1.05, 3.6], lt / 1.6), [cp[0] + 0.6, 0.55, cp[2] + 0.3], { fov: 42, hand: 0.6 });
      else shot(lerp3([0.9, 6.8, 3.9], [0.9, 6.0, 3.5], smooth((lt - 1.6) / 1.6)), [0.6, 0, 1.0], { fov: 44, punch: false, hand: 0.4 });
      L(() => { if (k === 0) pop('嘶啦——', 600, 380, 110, LAV, lt - 0.2); });
      L(() => { if (k === 1) pill('一整卷，没了', 540, 620, 52, RED, '#fff', lt - 1.8); });
      L(() => { if (k === 1) { const [x, y] = proj(cat.root, [0, 1.6, 0]); bubble('下雪啦！', clamp(x + 60, 300, 780), y - 40, 46, lt - 2.2, -1); } });
      break;
    }
    case 'laptop': {  // 2 个镜头: 越过猫背看屏幕, g 一行一行变多 → 全景: 主人端着水回来, 当场石化
      const k = sub(lt, [1.4]);
      laptop.visible = true; laptop.position.set(0.55, TOP, -0.72); laptop.rotation.set(0, 0, 0); laptop.scale.setScalar(1.5);
      drawScreen(lt * 40, lt > 2.2);
      placeCat(0.5, TOP + 0.02, -0.52, Math.PI / 2 + 0.15);
      cat.update(gt * 0.6, { lie: 1, eyes: 'closed', pitch: 0.25, yaw: 0.2, tilt: 0.3 });
      cat.bodyPivot.scale.y *= 1 + 0.03 * Math.sin(gt * 2);
      const w = clamp((lt - 1.4) / 0.6);
      standGirl(lerp(2.9, 2.1, smooth(w)), lerp(-1.9, -1.2, smooth(w)), faceTo(-1.4, 0.5), lt, { walk: w > 0 && w < 1, shock: lt > 2.0, look: -0.8, headPitch: 0.25 });
      if (lt > 2.0) girl.arms.forEach((a, i) => { a.rotation.x = -2.3; a.rotation.z = (i ? 1 : -1) * 0.5; });
      if (k === 0) shot(lerp3([2.0, 2.4, 3.6], [1.8, 2.3, 3.3], lt / 1.4), [0.6, 1.0, -0.7], { fov: 40, hand: 0.25 });
      else shot(lerp3([2.3, 2.9, 5.6], [2.1, 2.8, 5.2], smooth((lt - 1.4) / 1.6)), [1.0, 1.7, -1.0], { fov: 46, punch: false, hand: 0.5 });
      L(() => { if (k === 0) {   // 屏幕画面插入 (2D)
        const a = back(clamp((lt - 0.1) / 0.35)); if (a <= 0) return;
        ctx.save(); ctx.translate(600, 760); ctx.rotate(-0.04); ctx.scale(a, a);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-330, -220, 660, 440, 30); ctx.fill();
        ctx.drawImage(screenTex.userData.canvas, -306, -196, 612, 382); ctx.restore();
        pill('方案 明天交', 640, 500, 44, RED, '#fff', lt - 0.4);
      } });
      L(() => { const [x, y] = proj(cat.root, [0, 1.3, 0]); ['Z', 'z', 'Z'].forEach((s, i) => { const u = (gt * 0.6 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(s, x + 30 + u * 80, y - u * 130, 44 + i * 10, '#ffffff', LAV, 8); ctx.globalAlpha = 1; }); });
      L(() => { if (k === 1 && lt > 2.0) { const [x, y] = proj(girl.root, [0, 3.4, 0]); yell('我的方案！！', clamp(x - 40, 300, 760), y - 20, 50, lt - 2.05, { rot: 0.05 }); } });
      L(() => { if (k === 1 && lt > 2.3) pill('✓ 已自动保存（保存了 3000 个 g）', 540, 1290, 34, 'rgba(66,38,63,0.88)', '#fff', lt - 2.3); });
      break;
    }
    case 'sofa': {    // 2 个镜头: 低机位过肩·芋圆疯狂挠沙发, 棉花往外飞 → 反打全景: 主人进门看到“流苏款”沙发
      const k = sub(lt, [1.5]);
      drawScratch(clamp(lt / 2.4));
      placeCat(-1.8, 0, -0.85, Math.PI);
      cat.update(gt * 1.3, { paw: 1.3 + 0.45 * Math.sin(gt * 15), hop: 0.3, pitch: -0.25, ears: 0.15, eyes: 'normal', mouth: 'w', yaw: k ? lerp(0, -0.9, smooth((lt - 2.3) / 0.3)) : 0, look: k ? -1 : 0 });
      stuffing.forEach((s, i) => { const t0 = 0.3 + i * 0.22, u = clamp((lt - t0) / 0.7); s.visible = lt > t0; const r = rng(i + 5);
        s.position.set(-1.0 + (r() - 0.5) * 1.4 * u, Math.max(0.07, 0.5 + 0.9 * u - 1.6 * u * u), -1.62 + (0.3 + r() * 0.6) * u); });
      standGirl(0.45, -0.2, faceTo(-1.5, -0.5), lt, { shock: lt > 1.8, look: -0.6, headPitch: 0.15, sad: lt > 2.2 });
      if (k === 0) shot(lerp3([0.7, 1.5, 1.8], [0.55, 1.45, 1.5], lt / 1.5), [-1.5, 0.6, -1.5], { fov: 42, hand: 0.6, shake: 0.008 });
      else shot(lerp3([-0.1, 2.4, 4.4], [-0.2, 2.3, 4.0], smooth((lt - 1.5) / 1.5)), [-0.4, 1.2, -1.2], { fov: 44, punch: false, hand: 0.5 });
      L(() => { if (k === 0) pop('嚓嚓嚓嚓！', 540, 600, 96, LAV, lt - 0.15); });
      L(() => { if (k === 1) { const [x, y] = proj(sofa, [0, 1.9, 0]); pill('新沙发 · 刚到货', clamp(x, 300, 780), y - 40, 40, RED, '#fff', lt - 1.6); } });
      L(() => { if (k === 1 && lt > 1.9) { const [x, y] = proj(girl.root, [0, 3.4, 0]); yell('我的沙发——', clamp(x, 300, 800), y - 20, 48, lt - 1.95, { rot: -0.05 }); } });
      L(() => { if (k === 1 && lt > 2.5) { const [x, y] = proj(cat.root, [0, 1.9, 0]); bubble('流苏款，不谢', clamp(x + 40, 300, 780), y - 50, 42, lt - 2.5, -1); } });
      break;
    }
    case 'night': {   // 夜里 4 点: 俯拍主人熟睡, 芋圆落在她胸口 → 近景: 爪子一下一下拍脸, 她睁开一只眼
      setSky('#1c2350', '#3a3f7a'); glassMat.color.set('#4a4f9a'); moon.visible = true;
      hemi.color.set('#8a9ae0'); hemi.intensity = 0.75; sun.color.set('#aab8ff'); sun.intensity = 0.9; bloom.strength = 0.3;
      warmLight.color.set('#ffc07a'); warmLight.position.set(-0.9, 1.6, 0.6); warmLight.intensity = 1.5;
      setClock(4, 0);
      table.visible = false;
      const k = sub(lt, [1.6]);
      const awake = lt > 2.3;
      girl.update(lt * 0.4, { closed: !awake, sad: awake, look: 0.4, headYaw: 0 });
      girl.root.visible = true; girl.root.rotation.set(-Math.PI / 2, 0, 0); girl.root.position.set(-0.9, 0.34, 1.75);
      pillow.visible = true; pillow.position.set(-0.9, 0.1, -1.0);
      blanket.visible = true; blanket.position.set(-0.9, 0.42, 1.0);
      placeCat(-1.8, drop(lt - 0.15) * 0.6, -0.5, Math.PI / 2 - 0.15); cat.root.scale.setScalar(0.55);
      const tap = lt > 0.8 ? Math.max(0, Math.sin((lt - 0.8) * 9)) : 0;
      cat.update(gt, { paw: 0.6 + 1.0 * tap, pitch: 0.2, yaw: -0.2, ears: 0, eyes: 'normal', mouth: meowM(lt, lt > 0.9), look: 0.6, lookY: 1 });
      if (k === 0) shot(lerp3([1.0, 5.6, 3.2], [0.9, 5.2, 2.9], lt / 1.6), [-1.0, 0.3, 0.1], { fov: 44, hand: 0.3, sunOff: [3, 9, 2] });
      else shot(lerp3([-0.5, 3.3, 1.9], [-0.6, 3.0, 1.6], smooth((lt - 1.6) / 1.8)), [-1.15, 0.6, -0.6], { fov: 40, punch: false, hand: 0.4, sunOff: [3, 9, 2] });
      L(() => pill('04:00', W - 160, 240, 44, LAV, '#fff', lt - 0.2));
      L(() => { if (lt > 0.9) { const [x, y] = proj(cat.root, [0, 2.0, 0.4]); ['啪', '啪', '喵！'].forEach((s, i) => { const a = lt - 0.95 - i * 0.35; if (a > 0) pop(s, clamp(x + [-160, 150, 0][i], 140, 940), y - 40 - i * 70, 64, i === 2 ? RED : '#ffffff', a); }); } });
      L(() => { if (awake) { const [x, y] = proj(girl.headG, [0, 0.4, 0.5]); bubble('……现在？凌晨四点？', clamp(x, 320, 760), y + 170, 40, lt - 2.35, 0); } });
      break;
    }
    case 'storm': {   // 高潮蒙太奇: 每 0.4 秒一刀, 芋圆满屋跑酷, 纸屑满天飞, 主人抱头 → 最后猛拉全景
      const k = sub(lt, [0.45, 0.85, 1.25, 1.6, 1.95, 2.3, 2.65, 2.9]);
      standGirl(-2.1, 0.5, faceTo(1, 0.1), lt, { shock: true, look: 0.4 * Math.sin(gt * 8), headYaw: 0.5 * Math.sin(gt * 3) });
      girl.arms.forEach((a, i) => { a.rotation.x = -2.6 + 0.15 * Math.sin(gt * 9 + i); a.rotation.z = (i ? 1 : -1) * 0.45; });
      const ang = gt * 3.0, R = 1.3;
      placeCat(0.3 + Math.cos(ang) * R, Math.abs(Math.sin(gt * 12)) * 0.25, 0.4 + Math.sin(ang) * R * 0.8, faceTo(-Math.sin(ang), Math.cos(ang) * 0.8));
      cat.update(gt * 1.8, { walk: 1, mouth: meowM(lt * 1.6), ears: 0.35, pitch: -0.1, look: Math.sin(gt * 4), hop: 0.4 });
      snow(lt, 0.3, 0.5, 60, 2.6, 2.8);
      const sh = 0.015 + 0.03 * smooth(lt / dur), o = { punch: false, hand: 0.8, shake: sh };
      const cuts = [
        () => frame(cat.root, [0, 1.0, 0.5], [1.6, 1.3, 4.0], { ...o, fov: 40, roll: 0.08 }),
        () => frame(girl.root, [0, 2.85, 0.3], [0.5, 2.9, 2.4], { ...o, fov: 32, roll: -0.08 }),
        () => shot([2.6, 0.5, 0.9], [1.6, 0.3, -0.5], { ...o, fov: 40, roll: -0.12 }),
        () => frame(cat.root, [0, 1.0, 0.5], [-1.6, 0.8, 3.6], { ...o, fov: 38, roll: 0.1 }),
        () => shot([-0.4, 0.9, 0.2], [-1.4, 0.5, -1.7], { ...o, fov: 40, roll: 0.15 }),
        () => frame(girl.root, [0, 2.9, 0.4], [0.2, 2.95, 1.6], { ...o, fov: 30, roll: -0.15 }),
        () => frame(cat.root, [0, 1.1, 0.5], [1.4, 3.0, 3.6], { ...o, fov: 40, roll: 0.18 }),
        () => shot([1.6, 1.3, -0.7], [1.2, 0.8, -2.1], { ...o, fov: 40, roll: -0.18 }),
        () => { const z = smooth((lt - 2.9) / 0.25); shot(lerp3([0.4, 1.4, 2.4], [1.2, 3.6, 6.6], z), [0, 0.9, -0.4], { ...o, fov: lerp(32, 50, z), shake: 0.05 }); },
      ];
      cuts[k]();
      const list = ['杯子掉了！', '纸巾没了！', '键盘乱码！', '沙发烂了！', '绿植秃了！', '4点踩脸！', '袜子丢了！', '打翻水碗！', '吐毛球了！', '窗帘挂了！', '咬耳机线！', '喵～（无辜）'];
      const pos = [[300, 600], [780, 560], [520, 420], [230, 820], [840, 800], [560, 700], [300, 1020], [800, 1030], [520, 940], [240, 1230], [820, 1240], [540, 1150]];
      list.forEach((s, i) => L(() => { const a = lt - 0.15 - i * 0.2; if (a > 0) yell(s, pos[i][0], pos[i][1], 44, a, { rot: (i % 3 - 1) * 0.08, bg: ['#fff36b', '#ffffff', '#ffd3e0', '#d8ccff'][i % 4] }); }));
      vigNext = 0.25;
      break;
    }
    case 'why': {     // 科普: 紫色台子, 芋圆在台子上又开始推杯子, 主人跪坐着笑; 卡片逐条弹出
      room.visible = false; stage.visible = true; stage.material.color.set('#b79be6'); setSky('#8e6fd6', '#d6c6ff');
      kneelGirl(1.0, -0.3, -0.5, lt, { look: -0.6, joy: lt > 3.0, nod: true, headYaw: -0.25 });
      placeCat(-0.85, drop(lt), 0.2, 0.9);
      mug.visible = true; mug.position.set(-0.1 + 0.1 * smooth(clamp((lt - 1) / 2)), 0, 0.55); mug.rotation.set(0, 0.3, 0);
      cat.update(gt, { paw: lt > 0.8 ? 0.8 + 0.3 * Math.sin(lt * 5) : 0, yaw: -0.7, pitch: -0.1, eyes: lt > 3.4 ? 'happy' : 'normal', look: -1 });
      { const a = lerp(-0.3, 0.25, smooth(lt / dur)); shot([7.4 * Math.sin(a), 1.9, 7.4 * Math.cos(a)], [0.0, 1.2, 0.0], { fov: 40, hand: 0.3 }); }
      ['推杯子：好奇 + 狩猎本能，也想让你看它', '抓沙发：磨爪子，爪垫还会留下气味记号', '凌晨闹你：猫天生在清晨和黄昏最活跃', '它不是在报复你，只是在做一只猫']
        .forEach((s, i) => L(() => pill(s, 540, 330 + i * 104, 38, i === 3 ? RED : 'rgba(255,255,255,0.94)', i === 3 ? '#fff' : INK, lt - 0.3 - i * 0.7)));
      break;
    }
    case 'calm': {    // 傍晚, 主人手滑打碎了最爱的杯子, 坐在地毯上哭; 芋圆走过来蹭她, 靠着她趴下打呼 → 她笑了
      setSky('#f6a37a', '#ffd2a8'); glassMat.color.set('#ffc9a8'); sun.color.set('#ffb47a'); hemi.color.set('#ffd9c4');
      warmLight.color.set('#ffc07a'); warmLight.position.set(0.2, 2.2, 1.2); warmLight.intensity = 3 + 2 * smooth(lt / dur); bloom.strength = 0.3;
      setClock(6, 30);
      const smile = lt > 3.0;
      kneelGirl(0.2, 0.0, 0, lt, { sad: !smile, cry: smile ? 0 : 0.8, joy: smile, headPitch: smile ? 0.15 : 0.45, look: smile ? 0.6 : 0, pet: smile, sob: !smile && lt < 1.6 });
      const r = rng(8); shards.forEach((s, i) => { s.visible = true; s.position.set(0.2 + (r() - 0.5) * 0.9, 0.05, 0.95 + (r() - 0.3) * 0.5); s.rotation.set(0, r() * 6, (r() - 0.5) * 0.4); });
      const wk = clamp(lt / 1.5);
      placeCat(lerp(2.3, 0.95, smooth(wk)), 0, lerp(1.6, 0.75, smooth(wk)), wk < 1 ? faceTo(-1.35, -0.85) : lerp(faceTo(-1.35, -0.85), -0.55, smooth((lt - 1.5) / 0.4)));
      const rub = lt > 1.5 && lt < 2.3;
      cat.update(gt * (wk < 1 ? 1 : 0.6), { walk: wk < 1 ? 0.6 : 0, lie: smooth((lt - 2.2) / 0.5) * 0.9, eyes: lt > 1.5 ? (lt > 2.4 ? 'closed' : 'happy') : 'normal', pitch: lt > 1.5 ? 0.1 : 0, yaw: rub ? -0.5 + 0.2 * Math.sin(lt * 8) : lt > 2.3 ? -0.3 : 0, tilt: rub ? 0.4 * Math.sin(lt * 6) : lt > 2.3 ? 0.35 : 0, look: -0.6, lookY: -0.6 });
      motes.visible = true; motes.position.set(0.2, 0, 0.4);
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = smile; const u = ((lt - 3.0) * 0.35 + i / 7) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.3, 1.6 + u * 2.4, 0.4 + Math.cos(i) * 0.4); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot(lerp3([0.7, 2.6, 7.8], [0.45, 2.0, 4.2], e), lerp3([0.3, 1.0, 0.4], [0.25, 1.3, 0.2], e), { fov: 38, hand: 0.25, punch: false, dof: [0.25, 1.3, 0.2], ap: 0.0012, sunOff: [6, 4, 3] }); }
      L(() => { if (lt < 1.6) pill('手滑了……最喜欢的杯子', 540, 560, 42, 'rgba(66,38,63,0.85)', '#fff', lt - 0.3); });
      L(() => { if (rub) { const [x, y] = proj(cat.root, [0, 1.8, 0]); pop('蹭蹭', clamp(x + 60, 200, 880), y - 30, 56, PINK, lt - 1.55); } });
      L(() => { if (lt > 2.5) { ctx.globalAlpha = clamp((lt - 2.5) / 0.5); txt('呼噜……呼噜……', 540, 1240, 54, '#ffffff', '#b0567d', 10); ctx.globalAlpha = 1; } });
      L(() => pill('“没关系，我在。”', 540, 560, 48, 'rgba(255,255,255,0.94)', PINK, lt - 3.2));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      kneelGirl(-0.6, -0.3, 0.35, lt, { joy: true, look: 0.3, headYaw: 0.2, wave: true });
      placeCat(0.75, 0, 0.45, -0.4 + 0.2 * Math.sin(lt * 1.2));
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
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
  setup(name, lt, dur, gt, i);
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
    txt('今天你家猫', 0, -110, 70, INK); txt('又犯什么错了？', 0, -10, 96, LAV); txt('假如每次都翻一倍……', 0, 100, 60, INK); ctx.restore();
    if (lt > 0.9) txt('芋圆的今日“犯罪”记录 ↓', 540, 790, 52 * back((lt - 0.9) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它犯的错，你说“算了”', 540, 420, 70, '#ffffff', '#c23f74', 12);
    txt('你犯的错，它从来不记', 540, 520, 72, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今天也互相原谅一下吧 ♥', 540, 650, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.4);
    txt('你家猫今天犯了什么错？评论区说说 ↓', 540, 760, 42, '#a2285e', '#ffffff', 9);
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
