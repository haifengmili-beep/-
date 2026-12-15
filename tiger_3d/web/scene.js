// 《假如猫梦里变成了老虎，会发生什么？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (和 make_audio.py 的 DURS 保持一致)
// d 时长, n 名字, s0/s1 体型倍数, cap 字幕, en 英文, time 时间/地点, title 称号, ch 章节牌, tag 红色标签
const DREAM = new Set(['hook', 'grow', 'throne', 'feast', 'vacuum', 'climax']);
const SCENES = [
  { d: 3.5, n: 'hook', s0: 99, s1: 99, cap: '我家猫……\n怎么变成老虎了？！', en: 'Wait... when did my cat become a tiger?!', time: '地点: 梦里', title: '全家之王', tag: ['称王中', '#e8587e'] },
  { d: 3.0, n: 'title' },
  { d: 3.6, n: 'dream', s0: 1, s1: 1, cap: '午睡时，爪子一抽一抽\n它在做梦', en: 'Afternoon nap. Little paws twitching. It is dreaming.', time: '时间: 14:00', title: '小猫咪', ch: '第一章 · 入梦', tag: ['做梦中', '#8464c4'] },
  { d: 3.6, n: 'grow', s0: 1, s1: 3, cap: '梦里：我变大了！\n额头上还写着“王”', en: 'In the dream: I got BIG! With "King" on my forehead.', time: '地点: 梦里', title: '小老虎', tag: ['变身！', '#ee7a3c'] },
  { d: 3.2, n: 'throne', s0: 3, s1: 8, cap: '沙发？不，\n这是朕的王座', en: 'A sofa? No. This is MY throne.', time: '地点: 梦里', title: '王座大王', tag: ['+1 威风', '#e8587e'] },
  { d: 3.2, n: 'feast', s0: 8, s1: 20, cap: '铲屎官：双手奉上大鱼\n一口！没了', en: 'The human serves a giant fish. One bite. Gone.', time: '地点: 梦里', title: '吃货大王', tag: ['+1 威风', '#e8587e'] },
  { d: 3.2, n: 'vacuum', s0: 20, s1: 50, cap: '平时最怕的扫地机器人\n吼一声：当场翻车', en: 'The robot vacuum it always fears? One roar. Flipped.', time: '地点: 梦里', title: '扫地机克星', tag: ['+1 威风', '#e8587e'] },
  { d: 3.6, n: 'climax', s0: 50, s1: 99, cap: '这个家，我说了算！\n嗷呜———！', en: 'I rule this house! ROOOAR!', time: '地点: 梦里', title: '全家之王', tag: ['威风拉满', '#e8587e'] },
  { d: 3.4, n: 'wake', s0: 99, s1: 1, cap: '醒来，想再吼一声\n结果：“咪～”', en: 'Awake. One more roar... "mew~"', time: '时间: 14:20', title: '小猫咪', ch: '第二章 · 醒来', tag: ['梦醒了', '#468cd6'] },
  { d: 3.4, n: 'paw', s0: 1, s1: 1, cap: '低头一看\n还是巴掌大', en: 'It looks down. Still palm-sized.', time: '时间: 14:20', title: '巴掌大', tag: ['???', '#8464c4'] },
  { d: 3.6, n: 'lick', s0: 1, s1: 1, cap: '默默舔爪子\n刚才吼的那个……不是我', en: 'Quietly licks its paw. "That roar? Not me."', time: '时间: 14:21', title: '装没事', tag: ['演技满分', '#2ea47c'] },
  { d: 2.8, n: 'startle', s0: 1, s1: 1, cap: '扫地机器人一响\n“扫地机克星”原地起飞', en: 'The vacuum starts. The "vacuum slayer" takes off.', time: '时间: 14:22', title: '前·扫地机克星', tag: ['露馅了', '#ee7a3c'] },
  { d: 6.0, n: 'why', cap: '梦里称王是想象\n但猫会做梦是真的', en: 'Ruling the house was a dream. But cats really do dream.', ch: '第三章 · 真相' },
  { d: 4.6, n: 'crown', s0: 1, s1: 1, cap: '她给你戴上纸王冠\n在这个家，你一直是大王', en: 'She gives you a paper crown. In this home, you were always king.', time: '时间: 17:30', title: '家里的大王', tag: ['被宠成王', '#e8588a'] },
  { d: 3.6, n: 'end' },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.d; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1).d;
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.2); lampLight.position.set(0.95, 1.55, -2.7); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
const SEAT_Y = 1.05, BACK_Y = 1.72, BED_TOP = 0.65, BLANKET_Y = 1.42;
const TREE = { x: -0.15, z: -2.7, levels: [[0.25, 0.85], [-0.5, 1.65], [0.15, 2.45]] };   // [x 偏移, 顶面高度]
const WIN = {};
let windowMat, curtains = [], tree, lampShade, pillow, blanket, nightstand, hourHand, minHand;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallTex = (base) => canvasTex(256, 256, (g, w, h) => {   // 粉紫墙 + 小星星墙纸
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(base.length * 7);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 5; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.sin(a), y - rr * Math.cos(a)); } g.fill(); }
  });
  const bw = wallTex('#f2a7c3'); bw.wrapS = bw.wrapT = THREE.RepeatWrapping; bw.repeat.set(5, 3);
  const sw = wallTex('#b99ae6'); sw.wrapS = sw.wrapT = THREE.RepeatWrapping; sw.repeat.set(3, 3);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: bw }), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const wl = mesh(new THREE.PlaneGeometry(10, 9), std('#ffffff', { map: sw }), false, true); wl.rotation.y = -sx * Math.PI / 2; wl.position.set(sx * 3.8, 4.5, 1.6); room.add(wl); }
  // 窗外: 白天 / 傍晚 / 夜里 三张
  const drawWindow = (mode) => canvasTex(512, 420, (g, w, h) => {
    const night = mode === 'night', gr = g.createLinearGradient(0, 0, 0, h);
    const sky = { night: ['#2b2f86', '#8a6cd0'], day: ['#7fc0f5', '#d6ecfb'], dusk: ['#ff8f7a', '#ffd38a'] }[mode];
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (night) {
      g.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.55, 3, 3); } g.globalAlpha = 1;
      g.shadowColor = '#fff3b0'; g.shadowBlur = 40; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(380, 90, 46, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#2b2f86'; g.beginPath(); g.arc(400, 78, 40, 0, 7); g.fill();
    } else if (mode === 'day') {
      g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[300, 80], [420, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 270, 60, 0, 7); g.fill(); }
    const cols = night ? ['#c86a9a', '#6a7fd0', '#c99a58', '#5aa088', '#8b72c8'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { const lit = r() < 0.55; g.fillStyle = night ? (lit ? '#ffe27a' : 'rgba(40,30,80,0.6)') : mode === 'dusk' && lit ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  for (const m of ['night', 'day', 'dusk']) WIN[m] = drawWindow(m);
  windowMat = new THREE.MeshBasicMaterial({ map: WIN.night });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 猫耳朵挂钟 (开头和回扣都是 3:00)
  const clock = new THREE.Group(); clock.position.set(3.15, 3.75, -3.34); room.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), std('#ff8fab')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const faceT = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.fillStyle = '#6b4134'; g.font = `bold 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [[12, 0], [3, 1], [6, 2], [9, 3]].forEach(([n, k]) => { const a = k * Math.PI / 2; g.fillText(String(n), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); });
    for (let k = 0; k < 12; k++) { if (k % 3 === 0) continue; const a = k * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, 6, 0, 7); g.fill(); }
  });
  const cface = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.7 })); cface.position.z = 0.055; clock.add(cface);
  hourHand = new THREE.Group(); hourHand.position.z = 0.07; clock.add(hourHand);
  const hh = box(0.05, 0.2, 0.02, '#42263f', 0.01); hh.position.y = 0.09; hourHand.add(hh);
  minHand = new THREE.Group(); minHand.position.z = 0.08; clock.add(minHand);
  const mh = box(0.035, 0.3, 0.02, '#e8588a', 0.01); mh.position.y = 0.14; minHand.add(mh);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.13, 0.22, 4), std('#ff8fab')); ear.position.set(sx * 0.27, 0.42, 0); ear.rotation.z = -sx * 0.4; clock.add(ear); }
  // 珊瑚色沙发
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 (底座处可晃)
  tree = new THREE.Group(); tree.position.set(TREE.x, 0, TREE.z); room.add(tree);
  const base_ = box(1.2, 0.14, 1.0, '#c9b3f0', 0.05); base_.position.y = 0.07; tree.add(base_);
  const post = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 16), std('#d8b07a')); post.position.y = 1.25; tree.add(post);
  for (let i = 0; i < 14; i++) { const ring = mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), std('#b98a52')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25 + i * 0.16; tree.add(ring); }
  TREE.levels.forEach(([ox, y], i) => {
    const pl = box(0.85, 0.14, 0.8, ['#f7a6c4', '#9fd0f2', '#ffd36e'][i], 0.05); pl.position.set(ox, y - 0.07, 0); tree.add(pl);
    if (ox !== 0) { const arm = box(Math.abs(ox), 0.08, 0.12, '#d8b07a', 0.03); arm.position.set(ox / 2, y - 0.18, 0); tree.add(arm); }
  });
  const tball = mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#ff7aa8')); tball.position.set(0.55, 2.05, 0.2); tree.add(tball);
  // 床 + 枕头 + 小被子 (樱花粉波点)
  const bedBase = box(2.0, 0.4, 2.9, '#c98a5e', 0.06); bedBase.position.set(2.3, 0.2, -1.55); room.add(bedBase);
  const matt = box(1.92, 0.25, 2.8, '#ffffff', 0.08); matt.position.set(2.3, 0.53, -1.55); room.add(matt);
  const head = box(2.1, 1.4, 0.2, '#f39ab8', 0.08); head.position.set(2.3, 0.9, -3.05); room.add(head);
  pillow = box(1.0, 0.22, 0.5, '#fff6fa', 0.1); pillow.position.set(2.3, BED_TOP + 0.11, -2.55); room.add(pillow);
  const blTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffd3e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (let y = 16; y < h; y += 48) for (let x = 16 + (y / 48 % 2) * 24; x < w; x += 48) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(242,201,76,0.7)'; for (let y = 40; y < h; y += 48) for (let x = 40 + (y / 48 % 2) * 24; x < w; x += 96) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  blanket = box(1.98, 0.78, 1.55, std('#ffffff', { map: blTex }), 0.18); blanket.position.set(2.3, BED_TOP + 0.38, -0.9); room.add(blanket);
  // 床头柜 + 台灯
  nightstand = new THREE.Group(); nightstand.position.set(0.95, 0, -2.75); room.add(nightstand);
  const ns = box(0.55, 0.75, 0.55, '#ffffff', 0.05); ns.position.y = 0.375; nightstand.add(ns);
  const lb = mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.38, 12), std('#f2c14e')); lb.position.y = 0.94; nightstand.add(lb);
  lampShade = mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 16, 1, true), std('#ffe7a8', { emissive: new THREE.Color('#ffb85c'), emissiveIntensity: 1.2, side: THREE.DoubleSide }));
  lampShade.position.y = 1.25; nightstand.add(lampShade);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#fff0b8'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.035, 48), std('#ffd3e0'), false, true); rug2.position.set(0.0, 0.018, 0.6); room.add(rug2);
}
function setClock(h, m) { minHand.rotation.z = -m / 60 * Math.PI * 2; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }

// ------------------------------------------------------------------ 道具
const balls = [['#ff6b7a', 1.9, 0.18, 1.9], ['#5aa0f0', -1.9, 0.18, 1.5], ['#ffd34d', -0.9, 0.15, -0.6]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); b.userData.home = [x, r, z]; room.add(b); return b;
});
// 猫垫子 (现实里它睡午觉的地方)
const cushion = new THREE.Group(); cushion.position.set(0, 0, 0.7); room.add(cushion);
{ const c1 = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.26, 40), std('#f7a6c4')); c1.position.y = 0.13; cushion.add(c1);
  const c2 = mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 40), std('#ffe3ec')); c2.position.y = 0.27; cushion.add(c2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#ffffff')); d.position.set(Math.cos(a) * 0.86, 0.15, Math.sin(a) * 0.86); cushion.add(d); } }
const CUSH_Y = 0.27;

// 扫地机器人: 白色圆盘 + 蓝灯 + 小眼睛; 翻车后露出轮子, 举小白旗
const vac = new THREE.Group(); scene.add(vac);
const vacLed = mesh(new THREE.SphereGeometry(0.05, 12, 10), std('#4fc3ff', { emissive: new THREE.Color('#4fc3ff'), emissiveIntensity: 1.5 }));
let vacFlag, vacBrush;
{
  const body = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 48), std('#f6f5fa', { roughness: 0.4 })); body.position.y = 0.11; vac.add(body);
  const bump = mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 48), std('#6a6478')); bump.position.y = 0.07; vac.add(bump);
  const top = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 40), std('#d9d3ea', { roughness: 0.3 })); top.position.y = 0.2; vac.add(top);
  vacLed.position.set(0, 0.2, 0.38); vac.add(vacLed);
  for (const sx of [-1, 1]) { const e = box(0.07, 0.03, 0.07, '#42263f', 0.01); e.position.set(sx * 0.13, 0.205, 0.22); vac.add(e); }
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16), std('#2e2a36')); w_.rotation.z = Math.PI / 2; w_.position.set(sx * 0.3, 0.02, 0); vac.add(w_); }
  vacBrush = new THREE.Group(); vacBrush.position.set(-0.3, 0.02, 0.32); vac.add(vacBrush);
  for (let i = 0; i < 3; i++) { const b = box(0.02, 0.02, 0.22, '#ffd34d', 0.005); b.position.z = 0.11; const g = new THREE.Group(); g.rotation.y = i * 2.1; g.add(b); vacBrush.add(g); }
  vacFlag = new THREE.Group(); vacFlag.position.set(0.12, 0, 0); vac.add(vacFlag);   // 挂在底面, 翻车后朝上
  const stk = box(0.025, 0.6, 0.025, '#c58a5a', 0.01); stk.position.y = -0.3; vacFlag.add(stk);
  const flag = mesh(new THREE.PlaneGeometry(0.32, 0.22), std('#ffffff', { side: THREE.DoubleSide })); flag.position.set(0.17, -0.5, 0); vacFlag.add(flag); vacFlag.userData.cloth = flag;
}
function placeVac(x, z, yaw, o = {}) {
  vac.visible = true; vac.position.set(x, o.y || 0, z); vac.rotation.set(0, yaw, o.flip || 0);
  vacBrush.rotation.y = (o.t || 0) * 18;
  vacFlag.visible = !!o.flag; vacFlag.scale.setScalar(Math.max(0.001, o.flag || 0)); vacFlag.rotation.x = 0.25 * Math.sin((o.t || 0) * 9);
  vacLed.material.color.set(o.flip ? '#ff4f6e' : '#4fc3ff'); vacLed.material.emissive.set(o.flip ? '#ff4f6e' : '#4fc3ff');
  vacLed.material.emissiveIntensity = 1 + Math.sin((o.t || 0) * (o.flip ? 14 : 4));
}

// 王冠: 金王冠 (梦里) / 纸王冠 (现实, 同一个形状)
const paperTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#ffe58f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8fab';
  for (let x = 12; x < w; x += 32) { g.beginPath(); g.moveTo(x, 28); g.bezierCurveTo(x - 10, 18, x - 6, 8, x, 15); g.bezierCurveTo(x + 6, 8, x + 10, 18, x, 28); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 44, w, 6);
});
function makeCrown(kind) {
  const g = new THREE.Group(), gold = kind === 'gold';
  const m = gold ? std('#ffc83d', { metalness: 0.45, roughness: 0.35, emissive: new THREE.Color('#ffa000'), emissiveIntensity: 0.3, side: THREE.DoubleSide })
                 : std('#ffffff', { map: paperTex, roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color('#ffe58f'), emissiveIntensity: 0.15 });
  const band = mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.2, 10, 1, true), m); band.position.y = 0.1; g.add(band);
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2, sp = mesh(new THREE.ConeGeometry(0.075, 0.2, 4), m); sp.position.set(Math.sin(a) * 0.28, 0.3, Math.cos(a) * 0.28); g.add(sp);
    const gem = mesh(new THREE.SphereGeometry(0.04, 12, 10), std(gold ? ['#ff4f7a', '#5ab0ff'][k % 2] : '#ff8fab', { emissive: new THREE.Color(gold ? '#ff4f7a' : '#ff8fab'), emissiveIntensity: gold ? 0.4 : 0.1 }));
    gem.position.set(Math.sin(a) * 0.28, 0.42, Math.cos(a) * 0.28); g.add(gem);
  }
  const front = mesh(new THREE.SphereGeometry(0.065, 14, 12), std(gold ? '#ff3d6e' : '#ff8fab', { emissive: new THREE.Color(gold ? '#ff3d6e' : '#ff6f9e'), emissiveIntensity: gold ? 0.5 : 0.2 }));
  front.position.set(0, 0.1, 0.3); g.add(front);
  g.userData.mat = m; return g;
}

// 红色天鹅绒王座 (梦里)
const throne = new THREE.Group(); throne.position.set(0, 0, -1.75); scene.add(throne);
{
  const red = std('#e2405f'), gold = std('#ffc83d', { metalness: 0.4, roughness: 0.4 });
  const base = box(3.0, 0.3, 2.1, gold, 0.06); base.position.y = 0.15; throne.add(base);
  const seat = box(2.7, 0.7, 1.9, red, 0.18); seat.position.y = 0.65; throne.add(seat);
  const bk = box(2.7, 3.1, 0.5, red, 0.18); bk.position.set(0, 2.05, -0.75); throne.add(bk);
  const trim = box(2.95, 0.24, 0.6, gold, 0.08); trim.position.set(0, 3.62, -0.75); throne.add(trim);
  for (const sx of [-1, 1]) {
    const arm = box(0.36, 1.05, 2.0, gold, 0.1); arm.position.set(sx * 1.45, 0.95, -0.05); throne.add(arm);
    const fin = mesh(new THREE.SphereGeometry(0.2, 20, 14), gold); fin.position.set(sx * 1.38, 3.88, -0.75); throne.add(fin);
  }
  const emb = makeCrown('gold'); emb.scale.setScalar(2.2); emb.position.set(0, 3.72, -0.75); throne.add(emb);
}

// 大鱼 (贡品)
const fish = new THREE.Group(); scene.add(fish);
{
  const b = mesh(new THREE.SphereGeometry(0.5, 24, 16), std('#7fc4ff')); b.scale.set(1.5, 0.75, 0.45); fish.add(b);
  const belly = mesh(new THREE.SphereGeometry(0.45, 20, 12), std('#e8f6ff')); belly.scale.set(1.2, 0.45, 0.4); belly.position.y = -0.12; fish.add(belly);
  const tl = mesh(new THREE.ConeGeometry(0.35, 0.5, 4), std('#5aa6f0')); tl.rotation.z = Math.PI / 2; tl.position.x = 0.9; tl.scale.z = 0.3; fish.add(tl);
  for (const sz of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.07, 12, 10), std('#ffffff')); e.position.set(-0.45, 0.1, sz * 0.2); fish.add(e);
    const p = mesh(new THREE.SphereGeometry(0.04, 10, 8), std('#2a1a2a')); p.position.set(-0.5, 0.1, sz * 0.24); fish.add(p); }
}

// ------------------------------------------------------------------ 角色
const cat = makeCatFor('F'); scene.add(cat.root);
const crownP = makeCrown('paper'); scene.add(crownP);
// 梦里的老虎猫: 同一只猫, 换成杏橘色 + 巧克力虎纹, 额头写“王”, 戴金王冠, 领巾保留
const tigerTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffb877'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7a3e2e';
  const stripe = (x, y0, dir, len, wd) => {
    g.beginPath(); g.moveTo(x - wd, y0);
    for (let k = 0; k <= 10; k++) { const u = k / 10; g.lineTo(x + 10 * Math.sin(u * 4 + x) - wd * (1 - u), y0 + dir * len * u); }
    for (let k = 10; k >= 0; k--) { const u = k / 10; g.lineTo(x + 10 * Math.sin(u * 4 + x) + wd * (1 - u), y0 + dir * len * u); }
    g.fill();
  };
  for (let i = 0; i < 5; i++) { const x = 26 + i * 52; for (const dx of [0, w, -w]) { stripe(x + dx, 0, 1, 100 + (i % 2) * 30, 8); stripe(x + 26 + dx, h, -1, 70 + (i % 3) * 20, 6); } }
});
tigerTex.wrapS = tigerTex.wrapT = THREE.RepeatWrapping;
function makeTiger() {
  const t = makeCatFor('F');
  t.root.traverse(o => { if (o.isMesh && o.material.map === t.fish) o.material.map = tigerTex; });
  if (t.acc) t.acc.visible = false;
  const hp = t.raw.headPivot, dark = std('#7a3e2e'), orange = std('#ffb877');
  const head = hp.children[0]; head.material = head.material.clone(); head.material.color.set('#ffc489'); head.material.emissive.set('#ffae6a'); head.material.emissiveIntensity = 0.12;
  t.raw.ears.forEach(ep => { ep.children[0].material = std('#f59a52'); ep.children[1].material = std('#fff0e0'); });
  t.raw.chains.forEach(c => c.segs.forEach((s, j) => { s.children[0].material = j % 2 ? dark : orange; }));
  for (const [x, l] of [[-0.3, 0.45], [0, 0.6], [0.3, 0.45]]) { const s = box(0.1, 0.03, l, dark, 0.012); s.position.set(x, 0.995, 0.12); hp.add(s); }
  for (const sx of [-1, 1]) for (const k of [0, 1, 2]) { const s = box(0.03, 0.06, 0.36 - k * 0.06, dark, 0.01); s.position.set(sx * 0.645, 0.36 + k * 0.16, 0.12); s.rotation.x = 0.15 * (k - 1); hp.add(s); }
  const wangT = canvasTex(128, 128, (g) => { g.fillStyle = '#7a3e2e'; g.font = `bold 108px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('王', 64, 70); });
  const wang = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: wangT, transparent: true, roughness: 0.7 }));
  wang.position.set(0, 0.83, 0.59); hp.add(wang);
  const crown = makeCrown('gold'); crown.position.set(0.05, 1.03, 0.1); crown.rotation.z = -0.1; hp.add(crown);
  t.crown = crown;
  return t;
}
const tiger = makeTiger(); scene.add(tiger.root);
const girl = makeGirl('F'); scene.add(girl.root); girl.root.rotation.order = 'YXZ';
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [14, 8, 10], '#fff4c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const sparkDream = makeSparkles(130, [14, 9, 10], '#ffc8ff', 1.4, 23, 0.25); scene.add(sparkDream);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const TAIL_UP = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.35, amp: 0.35, hz: 1.6, curl: 0.12 };
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function crownOnCat(c, extra = 0) {   // 纸王冠戴在猫头顶 (跟着扭头)
  c.root.updateMatrixWorld(true);
  c.raw.headPivot.localToWorld(_v.set(0.05, 1.03 + extra, 0.1)); crownP.position.copy(_v);
  c.raw.headPivot.getWorldQuaternion(_q); crownP.quaternion.copy(_q); crownP.rotateZ(-0.1);
  crownP.scale.setScalar(c.root.scale.x);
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
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function speedLines(gt, k, seed = 3) {   // 漫画速度线
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2, r0 = 620 + r() * 300, r1 = r0 + 260 + r() * 300;
    ctx.lineWidth = 3 + r() * 6;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 1000 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 1000 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function zzz(x, y, gt, s = 1) { ['Z', 'z', 'z'].forEach((c, k) => txt(c, x + k * 40 * s + 10 * Math.sin(gt * 2 + k), y - k * 50 * s - ((gt * 30) % 30), (52 - k * 9) * s, '#ffffff', INK, 6)); }
function dreamFrame(gt, k = 1) {   // 梦境: 一圈柔软的云朵暗角
  if (k <= 0) return;
  const g = ctx.createRadialGradient(540, 960, 520, 540, 960, 1150);
  g.addColorStop(0, 'rgba(255,226,250,0)'); g.addColorStop(1, `rgba(255,222,248,${0.8 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(21); ctx.fillStyle = `rgba(255,240,252,${0.5 * k})`;
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2 + 0.03 * Math.sin(gt * 0.7 + i), rr = 1 + 0.03 * Math.sin(gt * 1.3 + i * 2);
    const x = 540 + Math.cos(a) * 660 * rr, y = 960 + Math.sin(a) * 1100 * rr, s = 80 + r() * 60 + 10 * Math.sin(gt * 1.7 + i);
    ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  }
}
function starBurst(x, y, age, col = '#fff27a') {   // 变身 / 落地的星星爆开
  if (age < 0 || age > 0.8) return;
  const u = age / 0.8;
  ctx.globalAlpha = 1 - u;
  ctx.globalAlpha = 0.6 * (1 - u); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 40 + 160 * smooth(u * 1.6), 0, 7); ctx.fill(); ctx.globalAlpha = 1 - u;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, d = 80 + 420 * smooth(u), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d, s = 36 * (1 - u * 0.5);
    ctx.fillStyle = i % 2 ? col : '#ff9fd0'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const b = k * Math.PI / 5, q = k % 2 ? s * 0.45 : s; ctx.lineTo(sx + q * Math.sin(b), sy - q * Math.cos(b)); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function sizeBar(x, y, v) {   // 体型条: 巴掌 → 老虎 (对数刻度)
  const w = 250, h = 30, f = Math.log(v) / Math.log(99);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.fill();
  const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#ff9fc2'); gr.addColorStop(1, '#ff8a3d');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, Math.max(20, (w - 10) * f), h - 10, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.stroke();
  txt('巴掌', x, y + 52, 26, '#fff', INK, 5, 'left'); txt('老虎', x + w, y + 52, 26, '#fff', INK, 5, 'right');
}
function drawHUD(sc, lt, dur) {
  if (!sc.title) return;
  const k = sc.n === 'wake' ? smooth((lt - 0.45) / 0.6) : smooth(clamp(lt / (dur * 0.85)));
  const v = Math.max(1, Math.round(lerp(sc.s0, sc.s1, k)));
  const x = 34, y = 500;
  txt('猫咪体型', x, y, 46, '#fff', INK, 8, 'left');
  txt('S I Z E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 100 * (0.7 + 0.3 * back(lt / 0.4));
  txt('×', x, y + 120, 56, '#fff', INK, 8, 'left');
  txt(String(v), x + 46, y + 110, ns, v >= 50 ? '#ffe14a' : '#fff', INK, 10, 'left');
  sizeBar(x, y + 178, v);
  [`称号: ${sc.title}`, sc.time].forEach((l, i) => txt(l, x, y + 290 + i * 42, 32, '#fff', INK, 7, 'left'));
  ctx.fillStyle = sc.tag[1]; ctx.beginPath(); ctx.roundRect(x, y + 360, 240, 48, 24); ctx.fill();
  txt(sc.tag[0], x + 120, y + 385, 30, '#fff');
}
function drawCaption(sc, lt, delays) {
  const { cap, en } = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - (delays ? delays[i] : i * 0.12); if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a4a', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2 + (delays ? delays.at(-1) : 0)) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode, gt) {
  const L = {
    dream: { hemi: ['#f3dcff', '#a070c8', 1.45], sun: ['#ffd8f0', 2.0], lamp: 6, win: 'night', sky: ['#4b3aa8', '#b88ae0'], bloom: 0.38 },
    day:   { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], lamp: 0, win: 'day', sky: ['#79b6f0', '#cfe6fb'], bloom: 0.18 },
    dusk:  { hemi: ['#ffe2d0', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], lamp: 5, win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], bloom: 0.24 },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  lampLight.intensity = L.lamp ? L.lamp + 0.4 * Math.sin(gt * 3) : 0; lampShade.material.emissiveIntensity = L.lamp ? 1.3 : 0.1;
  windowMat.map = WIN[L.win]; setSky(...L.sky); bloom.strength = L.bloom;
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null, overlays = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const SLEEP_TAIL = { mode: 'fan', n: 1, a0: 1.3, a1: 1.3, lean: -1.45, amp: 0.06, hz: 0.5, curl: 0.2 };
function sleepingCat(gt, twitch = 1) {   // 垫子上睡午觉, 爪子一抽一抽 (在做梦)
  cat.root.visible = true; cat.root.position.set(0, CUSH_Y, 0.75); cat.root.rotation.y = -0.45; cat.root.scale.setScalar(0.55);
  const tw = Math.max(0, Math.sin(gt * 7)) ** 6 * twitch;
  cat.update(gt, { lie: true, eyes: 'closed', pitch: 0.3, tilt: 0.25, ears: 0.1, tails: { ...SLEEP_TAIL, amp: 0.06 + 0.2 * tw, hz: 2 } });
  cat.raw.bodyPivot.scale.y *= 1 + 0.04 * Math.sin(gt * 2.2);
  cat.raw.legs[0].rotation.x += 0.45 * tw; cat.raw.legs[1].rotation.x += 0.3 * Math.max(0, Math.sin(gt * 7 + 1.5)) ** 6 * twitch;
}
function placeTiger(x, y, z, yaw, s, gt, o = {}) {
  tiger.root.visible = true; tiger.root.position.set(x, y, z); tiger.root.rotation.set(o.rx || 0, yaw, 0); tiger.root.scale.setScalar(s);
  tiger.update(gt, { tails: TAIL_UP, ...o });
  tiger.crown.visible = o.crown !== false;
}
function chaos(gt) {   // 东西乱跳
  balls.forEach((b, i) => { b.position.y = b.userData.home[1] + 0.5 * Math.abs(Math.sin(gt * 7 + i * 1.7)); });
  pillow.position.y = BED_TOP + 0.11 + 0.3 * Math.abs(Math.sin(gt * 6)); pillow.rotation.z = 0.3 * Math.sin(gt * 6);
  nightstand.rotation.z = 0.06 * Math.sin(gt * 18); tree.rotation.z = 0.04 * Math.sin(gt * 15);
}
function worship(gt, x, z, yaw, s = 0.6) {   // 主人在脚边举手拜
  girl.root.visible = true; girl.root.position.set(x, 0, z); girl.root.rotation.set(0.12 + 0.14 * Math.sin(gt * 6), yaw, 0);
  girl.update(gt, { s, keepPos: true, armsUp: true, nod: true, headYaw: 0 });
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; tiger.root.visible = false; girl.root.visible = false;
  vac.visible = false; vac.scale.setScalar(1); throne.visible = false; fish.visible = false; crownP.visible = false; tree.visible = true; cushion.visible = true;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1); girl.headG.rotation.x = 0;
  camera.fov = 30; capDelays = null;
  const dream = DREAM.has(name);
  lighting(dream ? 'dream' : name === 'crown' ? 'dusk' : 'day', gt);
  sparkDream.visible = dream;
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  tree.rotation.set(0, 0, 0); nightstand.rotation.set(0, 0, 0); pillow.position.y = BED_TOP + 0.11; pillow.rotation.set(0, 0, 0);
  balls.forEach((b, i) => { const [x, r, z] = b.userData.home; b.position.set(x, r + 0.04 * Math.abs(Math.sin(gt * 3 + i)), z); b.rotation.set(0, 0, 0); });
  if (dream) { const a = gt * 2.2; minHand.rotation.z = -a * 6; hourHand.rotation.z = -a; }   // 梦里挂钟乱转
  else setClock(...({ wake: [2, 20], paw: [2, 20], lick: [2, 21], startle: [2, 22], crown: [5, 30] }[name] || [2, 0]));
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  switch (name) {
    case 'hook': {   // 冷开场: 梦里最威风的一刻
      const s = 2.9;
      placeTiger(-0.6, 0, 0.6, 0.55, s, gt, { pitch: -0.35 + 0.05 * Math.sin(gt * 9), yaw: -0.2 + 0.08 * Math.sin(gt * 11), mouth: 'roar', ears: 0, tails: { ...TAIL_UP, amp: 0.5, hz: 2.5 } });
      worship(gt, 1.75, 2.7, -0.7, 0.55); chaos(gt);
      placeVac(-1.9, 2.5, 0.6, { flip: Math.PI, flag: 1, t: gt, y: 0.22 });
      camPos = [0.8, 1.2, 14.5]; camTgt = [0, 3.2, 0]; camera.fov = 50; shake = 0.06;
      L(() => speedLines(gt, 1, 9));
      L(() => pop('嗷呜——！', 540, 330, 120, ORANGE, lt - 0.3));
      break;
    }
    case 'title': {  // 揭晓: 其实是一小团猫在睡午觉
      sleepingCat(gt, 0.7);
      placeVac(-2.5, -0.4, 0.8, { t: 0 });
      camPos = [0.2, 2.2, 7.4]; camTgt = [0, 1.2, 0.6]; camera.fov = 36;
      L(() => { const [x, y] = proj(cat.root, [0, 1.6, 0]); zzz(x + 30, y + 120, gt, 0.8); });
      L(() => pill('（其实它在睡午觉）', 540, 1400, 44, 'rgba(66,38,63,0.8)', '#fff', lt - 1.1));
      break;
    }
    case 'dream': {  // 近景: 爪子抽动 → 梦泡泡 → 撑满全屏
      sleepingCat(gt, 1.2);
      placeVac(-2.5, -0.4, 0.8, { t: 0 });
      camPos = [1.5, 3.0, 4.9]; camTgt = [0, 0.75, 0.7]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0.4, 0.5, 0.6]); if (Math.sin(gt * 7) > 0.7) pop('抽', x - 160, y + 40, 46, PINK, 0.5); });
      L(() => {
        const [hx, hy] = proj(cat.root, [0, 1.7, 0]);
        [[0.5, 40, -70, 16], [0.75, 90, -150, 26], [1.0, 150, -250, 38]].forEach(([t0, dx, dy, r]) => {
          if (lt < t0) return; const s = r * back((lt - t0) / 0.3);
          ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(hx + dx, hy + dy, s, 0, 7); ctx.fill();
          ctx.strokeStyle = '#d6b8f5'; ctx.lineWidth = 5; ctx.stroke();
        });
        if (lt < 1.3) return;
        const bx = clamp(hx + 220, 330, 750), by = hy - 520;
        const grow = lt > 2.5 ? smooth((lt - 2.5) / 0.9) : 0;
        const R = lerp(230 * back((lt - 1.3) / 0.45), 2300, grow);
        const gr = ctx.createRadialGradient(bx, by, 0, bx, by, R);
        gr.addColorStop(0, '#fff6ff'); gr.addColorStop(0.75, '#f1dcff'); gr.addColorStop(1, '#d9b8f8');
        ctx.fillStyle = gr; ctx.beginPath();
        for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, rr = R * (1 + 0.06 * Math.sin(a * 7 + gt * 2)); ctx.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.8); }
        ctx.fill();
        if (grow < 0.3) {
          ctx.globalAlpha = 1 - grow / 0.3;
          txt('王', bx, by - 20, 150 * clamp(R / 230), '#7a3e2e', '#ffb877', 16);
          txt('嗷～', bx + 120, by + 90, 50, ORANGE, '#ffffff', 8);
          ctx.globalAlpha = 1;
        }
      });
      capDelays = [0, 0.8];
      break;
    }
    case 'grow': {   // 变身: 砰 → 虎纹 → 一步步变大
      const pre = lt < 0.8;
      if (pre) {
        cat.root.visible = true; cat.root.position.set(0, 0, 0.9); cat.root.scale.setScalar(0.85); cat.root.rotation.y = 0.15 * Math.sin(lt * 3);
        cat.update(gt, { tilt: 0.25 * Math.sin(lt * 5), look: Math.sin(lt * 4), eyes: 'normal', tails: TAIL_UP });
      }
      const k = smooth((lt - 0.8) / 2.4), pulse = 1 + 0.05 * Math.max(0, Math.sin((lt - 0.8) * 12)) * (1 - k);
      const s = lerp(1.0, 1.95, k) * pulse;
      if (!pre) {
        const lookPaw = lt > 2.1 && lt < 3.0;
        placeTiger(0, 0, 0.9, 0.2, s, gt, { pitch: lookPaw ? 0.4 : -0.15, lookY: lookPaw ? 1 : 0, eyes: lt > 3.0 ? 'happy' : 'normal', crown: false, tilt: lt > 3.0 ? 0.2 : 0 });
        if (lookPaw) tiger.raw.legs[0].rotation.x = -1.0;
      }
      const cs = pre ? 0.85 : s;
      camPos = [0.3, 1.2 + cs * 0.7, 5.8 + cs * 2.6]; camTgt = [0, 0.85 * cs + 0.3, 0.6]; camera.fov = 40;
      L(() => { const [x, y] = projP([0, 1.0, 0.9]); starBurst(x, y, lt - 0.8); });
      L(() => pop('砰！', 540, 520, 110, ORANGE, lt - 0.8, 1.2));
      L(() => { if (!pre) { const [x, y] = proj(tiger.root, [0.9, 1.6, 0.4]); pop('王', clamp(x, 220, 860), y - 90, 76, '#7a3e2e', lt - 1.6, 1.0); } });
      capDelays = [0.9, 1.8];
      break;
    }
    case 'throne': { // 王座 + 金王冠从天而降
      throne.visible = true; tree.visible = false; cushion.visible = false;
      const landed = lt > 1.0;
      placeTiger(0, 1.0, -1.15, 0, 1.3, gt, { rx: -0.22, pitch: landed ? -0.25 : -0.45, lookY: landed ? 0 : -1, eyes: landed ? 'happy' : 'normal', tilt: landed ? 0.15 * Math.sin(lt * 3) : 0,
        tails: { ...TAIL_UP, amp: 0.45, hz: 1.2 } });
      tiger.crown.position.y = 1.03 + (1 - bounce(clamp(lt / 1.0))) * 4;
      tiger.crown.rotation.y = lt < 1.0 ? lt * 6 : 0;
      worship(gt, 1.95, 0.9, -0.6, 0.5);
      camPos = [0.2, 0.7, 9.2]; camTgt = [0, 2.5, -1.3]; camera.fov = 46;
      if (lt > 0.95 && lt < 1.2) shake = 0.03;
      L(() => { if (landed) { const [x, y] = proj(tiger.root, [0, 3.2, 0]); starBurst(x, y, lt - 1.0, '#ffe14a'); pop('叮！', clamp(x + 200, 200, 880), y, 70, '#f2a900', lt - 1.0, 1.4); } });
      L(() => pill('王冠到账', 540, 1300, 44, '#f2a900', '#fff', lt - 1.4));
      capDelays = [0, 0.7];
      break;
    }
    case 'feast': {  // 主人奉上大鱼 → 抛 → 一口没了
      const s = 2.1, tx = -1.0, tz = 0.0, tyaw = 0.75;
      const bite = lt > 1.75 && lt < 2.1, chew = lt >= 2.1;
      placeTiger(tx, 0, tz, tyaw, s, gt, { pitch: bite ? 0.1 : chew ? 0.15 : -0.1, yaw: chew ? 0.08 * Math.sin(gt * 10) : 0.15, mouth: bite ? 'roar' : chew ? (Math.sin(gt * 18) > 0 ? 'o' : 'w') : 'w',
        eyes: chew ? 'happy' : 'normal', look: 0.8 });
      const wk = smooth(lt / 1.2);
      girl.root.visible = true; girl.root.position.set(lerp(3.0, 1.2, wk), 0, lerp(1.9, 1.5, wk)); girl.root.rotation.set(lt > 1.2 ? 0.18 + 0.1 * Math.sin(gt * 6) : 0, -0.85, 0);
      girl.update(gt, { s: 0.6, keepPos: true, armsUp: lt < 1.6, walk: lt < 1.2, walkHz: 12, nod: lt > 1.2, headYaw: 0 });
      if (lt < 2.0) {
        fish.visible = true; girl.root.updateMatrixWorld(true);
        const hp = girl.hand(0, new THREE.Vector3()).add(girl.hand(1, new THREE.Vector3())).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.25, 0));
        if (lt < 1.55) { fish.position.copy(hp); fish.rotation.set(0, 0, 0.1 * Math.sin(gt * 8)); fish.scale.setScalar(0.8); }
        else {
          const u = clamp((lt - 1.55) / 0.4); tiger.root.updateMatrixWorld(true);
          const mouth = tiger.raw.headPivot.localToWorld(new THREE.Vector3(0, 0.3, 0.7));
          fish.position.set(lerp(hp.x, mouth.x, u), lerp(hp.y, mouth.y, u) + 1.2 * 4 * u * (1 - u), lerp(hp.z, mouth.z, u)); fish.rotation.set(0, 0, u * 6); fish.scale.setScalar(0.8 * (1 - 0.5 * u));
        }
      }
      camPos = [0.6, 2.3, 11.0]; camTgt = [0.2, 2.0, 0.3]; camera.fov = 42;
      if (lt > 1.95 && lt < 2.15) shake = 0.04;
      L(() => { const [x, y] = proj(girl.root, [0, 4.4, 0]); pop('大王请用～', clamp(x - 60, 230, 850), y, 48, INK, lt - 0.5, 1.3); });
      L(() => { const [x, y] = proj(tiger.root, [0, 2.6, 0]); pop('啊呜！', clamp(x + 60, 200, 880), y, 92, ORANGE, lt - 1.95, 1.0); });
      L(() => { const [x, y] = proj(tiger.root, [0.6, 1.8, 0.8]); pop('嚼嚼', clamp(x + 120, 200, 880), y, 56, PINK, lt - 2.3); });
      capDelays = [0.2, 1.95];
      break;
    }
    case 'vacuum': { // 宿敌: 嗡嗡开过来 → 一吼 → 转圈翻车 → 举白旗
      const roar = lt > 0.95 && lt < 2.0;
      placeTiger(-1.45, 0, -0.4, 0.95, 2.2, gt, { pitch: roar ? -0.25 + 0.04 * Math.sin(gt * 30) : 0.1, mouth: roar ? 'roar' : 'flat', ears: 0, look: 0.9, eyes: lt > 2.3 ? 'happy' : 'normal',
        tails: { ...TAIL_UP, amp: roar ? 0.6 : 0.3, hz: roar ? 3 : 1.4 } });
      const m = smooth(lt / 0.95);
      let vx = lerp(2.6, 0.75, m), vz = lerp(1.9, 1.3, m), yaw = -1.8, flip = 0, vy = 0;
      if (lt > 1.05) { const u = clamp((lt - 1.05) / 0.7); yaw += u * u * 14; vy = 0.25 * Math.abs(Math.sin(u * 9)); }
      if (lt > 1.75) { const u = clamp((lt - 1.75) / 0.4); flip = Math.PI * smooth(u); vy = 0.9 * 4 * u * (1 - u) + 0.22 * smooth(u); vx = 0.75 + 0.35 * u; }
      placeVac(vx, vz, yaw, { flip, y: vy, t: gt, flag: lt > 2.2 ? back((lt - 2.2) / 0.4) : 0 });
      vac.scale.setScalar(1.7);
      camPos = [1.0, 1.6, 9.6]; camTgt = [0.1, 1.5, 0.4]; camera.fov = 44;
      if (roar) shake = 0.05;
      L(() => pop('嗡嗡嗡～', 760, 1180, 54, SKY, lt - 0.1, 0.9));
      L(() => { if (roar) speedLines(gt, 0.8, 5); });
      L(() => { const [x, y] = proj(tiger.root, [0, 2.6, 0.4]); pop('嗷！', clamp(x, 200, 880), y, 110, ORANGE, lt - 1.0, 1.1); });
      L(() => { const [x, y] = projP([vx, 1.2, vz]); pop('？！', clamp(x, 200, 880), y - 40, 70, RED, lt - 1.1, 0.7); });
      L(() => { const [x, y] = projP([1.1, 2.2, 1.3]); pop('嘀嘀…投降', clamp(x, 260, 820), y - 60, 60, SKY, lt - 2.25); });
      capDelays = [0, 1.0];
      break;
    }
    case 'climax': { // 高潮: 和开头同一机位, 越变越大
      const s = lerp(2.5, 3.2, smooth(lt / 3.0));
      placeTiger(-0.6, 0, 0.6, 0.55, s, gt, { pitch: lt > 1.2 ? -0.4 + 0.05 * Math.sin(gt * 9) : -0.1, yaw: lt > 1.2 ? 0.08 * Math.sin(gt * 11) : 0.3 * Math.sin(lt * 3), mouth: lt > 1.2 ? 'roar' : 'w', ears: 0,
        eyes: lt > 1.2 ? 'normal' : 'happy', tails: { ...TAIL_UP, amp: 0.55, hz: 2.6 } });
      tiger.crown.userData.mat.emissiveIntensity = 0.3 + 0.3 * Math.abs(Math.sin(gt * 6));
      worship(gt, 1.75, 2.7, -0.7, 0.55); chaos(gt);
      placeVac(-1.9, 2.5, 0.6, { flip: Math.PI, flag: 1, t: gt, y: 0.22 });
      camPos = [0.8, 1.2, 14.5]; camTgt = [0, 3.2, 0]; camera.fov = 50; shake = lt > 1.2 ? 0.07 : 0.02;
      L(() => speedLines(gt, lt > 1.2 ? 1 : 0.3, 9));
      L(() => { const [x, y] = proj(girl.root, [0, 4.6, 0]); pop('大王威武！', clamp(x - 40, 240, 840), y, 50, INK, lt - 0.4, 1.0); });
      capDelays = [0, 1.2];
      break;
    }
    case 'wake': {   // 梦泡破了 → 回到午后 → 想吼, 结果“咪～”
      const up = lt > 1.05;
      cat.root.visible = true; cat.root.position.set(0, CUSH_Y, 0.75); cat.root.scale.setScalar(0.55); cat.root.rotation.y = up ? lerp(-0.45, -0.1, smooth((lt - 1.05) / 0.3)) : -0.45;
      const roar = lt > 1.5 && lt < 2.5;
      if (!up) { cat.update(gt, { lie: true, eyes: lt > 0.75 ? 'normal' : 'closed', pitch: lt > 0.75 ? 0 : 0.3, tilt: lt > 0.75 ? 0 : 0.25, ears: 0.1, tails: SLEEP_TAIL }); }
      else cat.update(gt, { pitch: roar ? -0.4 : -0.1, mouth: roar ? 'roar' : 'w', ears: 0, eyes: lt > 2.6 ? 'normal' : 'normal', tails: TAIL_UP, dropY: lt < 1.3 ? -0.1 * (1 - smooth((lt - 1.05) / 0.25)) : 0 });
      girl.root.visible = true; girl.root.position.set(1.15, 0, -0.7); girl.root.rotation.set(0.1, -0.5, 0);
      girl.update(gt, { s: 0.85, keepPos: true, headYaw: -0.2, look: -0.5 });
      placeVac(-2.5, -0.4, 0.8, { t: 0 });
      camPos = [0.1, 1.5, 6.2]; camTgt = [0.3, 1.3, 0.3]; camera.fov = 38;
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('咪～', x + 20, y, 40, PINK, lt - 1.6); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pill('（超小声）', x + 20, y - 70, 30, 'rgba(66,38,63,0.75)', '#fff', lt - 1.9); });
      L(() => {   // 梦泡破裂: 圆形划出 + 碎片
        if (lt > 0.55) return;
        const u = smooth(lt / 0.5), R = 1300 * u;
        ctx.fillStyle = '#d9b8f8'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(540, 900, R, 0, Math.PI * 2, true); ctx.fill('evenodd');
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 14; ctx.lineCap = 'round';
        for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, r0 = R + 40, r1 = R + 140; ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 900 + Math.sin(a) * r0); ctx.lineTo(540 + Math.cos(a) * r1, 900 + Math.sin(a) * r1); ctx.stroke(); }
      });
      L(() => pop('啵！', 540, 820, 140, LAV, lt - 0.0, 0.7));
      capDelays = [1.2, 1.7];
      break;
    }
    case 'paw': {    // 低头看爪子 → 仰拍主人 → 耳朵压平 → ……
      const up = lt > 1.6;
      cat.root.visible = true; cat.root.position.set(0, CUSH_Y, 0.75); cat.root.scale.setScalar(0.55); cat.root.rotation.y = up ? 0.2 : -0.25;
      const flat = smooth((lt - 2.0) / 1.0);
      cat.update(gt, { pitch: up ? -0.5 : 0.35, yaw: up ? 0.45 : -0.55, lookY: up ? -1 : 1, look: up ? 0.6 : -0.2, ears: up ? flat * 0.95 : 0, eyes: up && lt > 2.4 ? 'half' : 'normal',
        mouth: up ? 'flat' : 'o', tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: lerp(-0.4, -1.4, flat), amp: 0.06, hz: 0.8, curl: 0.05 } });
      if (!up) cat.raw.legs[0].rotation.set(-0.7 + 0.08 * Math.sin(gt * 5), 0, -1.05);
      girl.root.visible = true; girl.root.position.set(0.55, 0, -0.75); girl.root.rotation.set(0.12, -0.15, 0);
      girl.update(gt, { s: 0.95, keepPos: true, headYaw: -0.1, look: 0 });
      if (!up) { camPos = [-0.9, 0.95, 3.4]; camTgt = [-0.15, 0.7, 0.75]; camera.fov = 38; }
      else { shot = 1.6; camPos = [-0.55, 0.65, 3.4]; camTgt = [0.35, 2.0, -0.6]; camera.fov = 50; }
      L(() => { if (!up) { cat.root.updateMatrixWorld(true); const [x, y] = proj(cat.raw.legs[0], [0, -0.42, 0.05]); const a = lt - 0.4; if (a > 0) { ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 70 * back(a / 0.3), 0, 7); ctx.stroke(); } pill('小肉垫', x - 40, y + 130, 40, LAV, '#fff', lt - 0.6); } });
      ['·', '·', '·'].forEach((d, k) => L(() => { if (up) { const [x, y] = proj(cat.root, [0, 2.3, 0]); const a = lt - 2.1 - k * 0.3; if (a > 0) { ctx.fillStyle = INK; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x - 70 + k * 70, y - 30, 16 * back(a / 0.3), 0, 7); ctx.fill(); ctx.stroke(); } } }));
      break;
    }
    case 'lick': {   // 装没事: 扭头舔爪子, 偷瞄一眼镜头
      cat.root.visible = true; cat.root.position.set(0, CUSH_Y, 0.75); cat.root.scale.setScalar(0.55); cat.root.rotation.set(0, 0.55, 0);
      const peek = lt > 2.55 && lt < 3.05;
      cat.update(gt, { pitch: peek ? -0.05 : 0.15, yaw: peek ? -0.7 : -0.35, tilt: peek ? 0 : -0.3 + 0.1 * Math.sin(gt * 7), look: peek ? -1 : 0, eyes: peek ? 'normal' : 'half', mouth: peek ? 'flat' : 'o',
        tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.6, amp: 0.3, hz: 0.9, curl: 0.15 } });
      if (!peek) cat.raw.legs[0].rotation.set(-2.15 + 0.2 * Math.sin(gt * 14), 0, -0.5);
      girl.root.visible = true; girl.root.position.set(1.25, 0, -0.85); girl.root.rotation.set(0.05, -0.4, 0);
      girl.update(gt, { s: 0.85, keepPos: true, sleep: lt > 1.0, nod: lt > 1.0, headYaw: -0.25 });
      camPos = [-0.6, 1.4, 4.4]; camTgt = [0.3, 0.95, 0.4]; camera.fov = 40;
      [0.3, 0.8, 1.3, 1.8].forEach((t0, k) => L(() => { if (!peek) { const [x, y] = proj(cat.root, [-0.5, 1.2, 0.6]); pop('舔', x - 90 - k * 18, y - k * 26, 46, PINK, lt - t0, 0.45); } }));
      L(() => { const [x, y] = proj(girl.root, [0, 4.0, 0]); pop('噗——', clamp(x, 220, 860), y, 54, INK, lt - 1.1, 1.3); });
      L(() => pill('（无事发生）', 540, 1300, 46, 'rgba(66,38,63,0.85)', '#fff', lt - 1.6));
      L(() => { if (peek) { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('（偷瞄）', x, y, 40, LAV, lt - 2.55, 0.5); } });
      capDelays = [0, 0.9];
      break;
    }
    case 'startle': { // 扫地机器人一响 → 原地起飞 → 躲到主人脚后
      const m = smooth(lt / 1.0);
      placeVac(lerp(-2.8, -0.95, m), lerp(1.9, 1.35, m), 1.9, { t: gt });
      girl.root.visible = true; girl.root.position.set(1.35, 0, -0.5); girl.root.rotation.set(0, -0.45, 0);
      girl.update(gt, { s: 0.85, keepPos: true, sleep: lt > 1.6, nod: lt > 1.6, headYaw: -0.3 });
      cat.root.visible = true; cat.root.scale.setScalar(0.55);
      const u = clamp((lt - 0.85) / 0.65);
      if (lt < 0.85) { cat.root.position.set(0, CUSH_Y, 0.75); cat.root.rotation.y = 0.6 - smooth(lt / 0.5) * 1.6; cat.update(gt, { pitch: 0.2, eyes: lt > 0.5 ? 'normal' : 'half', look: -1, ears: lt > 0.5 ? 0.3 : 0, tails: TAIL_UP }); }
      else {
        cat.root.position.set(lerp(0, 1.0, u), lerp(CUSH_Y, 0, u) + 1.7 * 4 * u * (1 - u), lerp(0.75, -0.15, u)); cat.root.rotation.y = u < 1 ? -1.0 + u * 0.4 : -0.7;
        cat.update(gt, { eyes: u < 1 ? 'dot' : 'normal', mouth: u < 1 ? 'o' : 'flat', ears: 1, look: -1, pitch: u < 1 ? -0.3 : 0, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.1, amp: 0.15, hz: 6, curl: 0 } });
        if (u < 1) { cat.raw.bodyPivot.scale.multiplyScalar(1.15); cat.raw.legs.forEach(l => l.rotation.x = -0.9); }
      }
      camPos = [0.3, 1.9, 7.6]; camTgt = [0.1, 1.0, 0.4]; camera.fov = 40;
      L(() => pop('嗡——', 300, 1180, 64, SKY, lt - 0.05, 1.2));
      L(() => { if (lt > 0.85) { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('！！', x, y, 96, RED, lt - 0.85, 0.8); } });
      L(() => pill('（扫地机克星？）', 540, 1300, 44, ORANGE, '#fff', lt - 1.6));
      capDelays = [0, 0.85];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.visible = true; cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['猫也有快速眼动睡眠，很可能会做梦', '睡着时爪子抽动、胡须抖，很正常', '家猫和老虎同属猫科，是亲戚', '尴尬时突然舔毛，是在“压压惊”']
        .forEach((s, i) => L(() => pill(s, 540, 470 + i * 112, 38, '#ffffff', INK, lt - 1.2 - i * 0.9)));
      L(() => pill('梦的内容没人知道 · 梦里称王纯属想象', 540, 1330, 30, 'rgba(66,38,63,0.7)', '#fff', lt - 4.8));
      camPos = [0, 2.5, 11.5]; camTgt = [0, 2.3, 0];
      capDelays = [0.4, 1.0];
      break;
    }
    case 'crown': {  // 温暖反转: 主人亲手戴上纸王冠
      cushion.visible = true;
      cat.root.visible = true; cat.root.position.set(0, CUSH_Y, 0.75); cat.root.scale.setScalar(0.55); cat.root.rotation.y = 0.35;
      const on = lt > 1.55;
      cat.update(gt, { pitch: on ? 0.05 : -0.35, lookY: on ? 0 : -1, look: on ? 0 : -0.6, yaw: on ? 0.1 * Math.sin(lt * 2) : -0.35, tilt: on ? 0.18 + 0.06 * Math.sin(lt * 1.6) : 0, eyes: on ? 'happy' : 'normal', ears: 0,
        tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.15, amp: 0.2, hz: 1.1, curl: 0.25 } });
      girl.root.visible = true; girl.root.position.set(-1.0, 0, 0.45); girl.root.rotation.set(lt < 2.0 ? 0.22 : lerp(0.22, 0.06, smooth((lt - 2.0) / 0.6)), 1.05, 0);
      girl.update(gt, { s: 0.85, keepPos: true, reach: lt < 2.0, headYaw: 0.1, look: 0.6 });
      crownP.visible = true;
      if (on) crownOnCat(cat, 0.04 * Math.max(0, 1 - (lt - 1.55) / 0.3));
      else {
        girl.root.updateMatrixWorld(true); const hp = girl.hand(1, new THREE.Vector3()).add(new THREE.Vector3(0, 0.15, 0));
        crownOnCat(cat); const tgt = crownP.position.clone();
        const u = smooth((lt - 0.4) / 1.15);
        crownP.position.set(lerp(hp.x, tgt.x, u), lerp(hp.y, tgt.y, u) + 0.5 * 4 * u * (1 - u), lerp(hp.z, tgt.z, u));
      }
      hearts.forEach((h, i) => { if (lt < 1.7) return; h.visible = true; const u = ((lt - 1.7) * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.3, 0.8 + u * 2.6, 0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.5, 1.6, 5.6]; camTgt = [-0.25, 1.15, 0.45]; camera.fov = 40;
      L(() => { if (on) { const [x, y] = proj(cat.root, [0, 2.4, 0]); starBurst(x, y, lt - 1.55, '#ffe14a'); } });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('呼噜呼噜', clamp(x + 140, 220, 860), y - 40, 50, PINK, lt - 2.0); });
      capDelays = [0.3, 2.0];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.visible = true; cat.root.position.set(0.85, 0, 0.4); cat.root.scale.setScalar(0.7); cat.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), tails: TAIL_UP });
      crownP.visible = true; crownOnCat(cat);
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(lt, { wave: true, s: 0.8 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.0, 0];
      break;
    }
  }
  if (name !== 'climax') tiger.crown.userData.mat.emissiveIntensity = 0.3;
  if (name !== 'throne') { tiger.crown.position.y = 1.03; tiger.crown.rotation.y = 0; }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake, dream };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.n, dur = sc.d, lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake, dream } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 手持晃动
  const st = lt - shot;
  const push = 1 - 0.05 * (st / dur) - 0.14 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.12;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; sparkDream.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (dream) dreamFrame(gt);
  if (name === 'paw' && lt > 2.3) { ctx.fillStyle = `rgba(30,16,40,${0.3 * smooth((lt - 2.3) / 0.6)})`; ctx.fillRect(0, 0, W, H); }   // 情绪低谷: 压暗
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如猫梦里变成了老虎', 0, -58, 72, INK); txt('会发生什么？', 0, 52, 84, ORANGE); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('小小一只，也是家里的王', 540, 520, 66, '#ffffff', '#c23f74', 12);
    txt('你家猫醒来会装没事吗？', 540, 650, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 760, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc.ch, lt);
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.15 && i > 0 && name !== 'wake') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = TOTAL;
window.READY = true;
