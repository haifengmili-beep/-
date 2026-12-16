// 《假如猫把你当成了妈咪，会发生什么？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 造型 E: 主人 = 长卷发 + 粉色棒球帽 + 爱心蓝色大T + 牛仔短裤; 小猫 = 同款粉色棒球帽 + 天蓝爱心领巾.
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
// d 时长, n 名字, m0/m1 妈咪指数, cap 字幕, en 英文, call 称呼, sign 表现, ch 章节牌, tag 红色标签
const SCENES = [
  { d: 3.2, n: 'hook', cap: '我家猫……\n是不是把我当妈了？', en: 'Wait... does my cat think I\'m its mom?' },
  { d: 3.0, n: 'title' },
  { d: 3.2, n: 'tail', m0: 0, m1: 15, cap: '你一回家\n它竖着尾巴小跑过来', en: 'You come home. It trots over, tail straight up.', call: '铲屎官', sign: '竖尾巴迎接', ch: '第一章 · 黏人', tag: ['打招呼', '#468cd6'] },
  { d: 3.2, n: 'rub', m0: 15, m1: 30, cap: '用脑袋蹭你的腿\n把自己的味道蹭到你身上', en: 'Head rubs: it puts its scent on you. "You\'re family."', call: '铲屎官', sign: '蹭蹭盖章', tag: ['+15 依赖', '#e8588a'] },
  { d: 3.2, n: 'meow', m0: 30, m1: 45, cap: '对你喵喵叫个不停\n猫和猫之间其实很少这样叫', en: 'It meows at you nonstop. Adult cats rarely meow at each other.', call: '饭票', sign: '喵喵喵', tag: ['+15 依赖', '#e8588a'] },
  { d: 3.4, n: 'knead', m0: 45, m1: 60, cap: '趴在你腿上踩奶\n这是小猫喝奶时的动作', en: 'Kneading on your lap: what kittens do while nursing.', call: '大猫', sign: '踩奶', ch: '第二章 · 撒娇', tag: ['+15 依赖', '#e8588a'] },
  { d: 3.2, n: 'groom', m0: 60, m1: 72, cap: '认真给你舔手\n猫只给亲近的“家人”理毛', en: 'It grooms your hand. Cats only groom close family.', call: '大猫', sign: '舔舔理毛', tag: ['+12 依赖', '#e8588a'] },
  { d: 3.0, n: 'follow', m0: 72, m1: 84, cap: '你走到哪，它跟到哪\n像小猫跟着猫妈妈', en: 'Wherever you go, it follows. Like a kitten after mom.', call: '猫妈妈?', sign: '小尾巴', tag: ['+12 依赖', '#e8588a'] },
  { d: 3.2, n: 'sleep', m0: 84, m1: 95, cap: '睡觉一定要贴着你\n呼噜开到最大声', en: 'It sleeps pressed against you, purring at full volume.', call: '猫妈妈?', sign: '贴贴睡', tag: ['+11 依赖', '#8464c4'] },
  { d: 3.6, n: 'climax', m0: 95, m1: 100, cap: '踩奶 + 喵喵 + 呼噜 一起上\n恭喜你，认证“猫妈咪”！', en: 'Kneading, meowing, purring, all at once. Certified Cat Mom!', call: '妈咪！', sign: '全都要', tag: ['认证成功', '#ff3d6e'] },
  { d: 6.0, n: 'why', cap: '这些都是小猫对妈妈的动作\n长大以后，它只对你做', en: 'These are things kittens do for mom. Now it does them only for you.', ch: '第三章 · 真相' },
  { d: 4.6, n: 'hug', m0: 100, m1: 100, cap: '其实不只是它把你当妈咪\n你也一直把它当宝宝呀', en: 'It\'s not just that it sees you as mom. You always saw it as your baby.', call: '妈咪', sign: '互相依赖', tag: ['双向奔赴', '#e8588a'] },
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

// ------------------------------------------------------------------ 角色
const cat = makeCatFor('E'); scene.add(cat.root);
const girl = makeGirl('E'); scene.add(girl.root); girl.root.rotation.order = 'YXZ';
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [14, 8, 10], '#fff4c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 门口的小地垫 + 包 (下班回家)
const doorMat = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 4), std('#86bdf0'), false, true); doorMat.rotation.y = Math.PI / 4; doorMat.scale.set(1.3, 1, 0.8); doorMat.position.set(-2.2, 0.016, 1.4); room.add(doorMat);
const bag = new THREE.Group(); scene.add(bag);
{ const b = box(0.42, 0.34, 0.16, '#ff8fab', 0.06); b.position.y = 0.17; bag.add(b);
  const h_ = mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 20, Math.PI), std('#ff8fab')); h_.position.y = 0.34; bag.add(h_);
  const hrt = box(0.08, 0.08, 0.02, '#ffffff', 0.01); hrt.rotation.z = Math.PI / 4; hrt.position.set(0, 0.18, 0.085); bag.add(hrt); }

const TAIL_UP = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.25, amp: 0.12, hz: 1.4, curl: 0.32 };   // 竖成问号
const TAIL_SOFT = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.35, amp: 0.3, hz: 1.2, curl: 0.12 };
const TAIL_CURL = { mode: 'fan', n: 1, a0: 1.3, a1: 1.3, lean: -1.45, amp: 0.06, hz: 0.5, curl: 0.2 };
const _v = new THREE.Vector3();

// 主人坐在地毯上 (两腿向前伸): 返回腿面中点的世界坐标
const GS = 0.85;
function sitGirl(x, z, yaw, gt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(o.lean || 0, yaw, 0); girl.root.position.set(x, -1.3 * GS + 0.11 * GS, z);
  girl.update(gt, { s: GS, keepPos: true, ...o });
  girl.legs.forEach((l, i) => { l.rotation.x = -Math.PI / 2 + 0.03 * i; l.rotation.z = (i ? -1 : 1) * 0.04; });
  girl.root.updateMatrixWorld(true);
}
const lapPoint = (fwd = 0.55, up = 0.13) => girl.root.localToWorld(_v.set(0, 1.3 + up, fwd)).clone();
function standGirl(x, z, yaw, gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(x, 0, z); girl.root.rotation.set(0, yaw, 0);
  girl.update(gt, { s: GS, ...o }); girl.root.updateMatrixWorld(true);
}
// 腿上踩奶: 前爪一左一右交替按下去
function knead(gt, hz = 6, amp = 1) {
  cat.raw.legs.forEach((l, i) => { const k = Math.max(0, Math.sin(gt * hz + i * Math.PI)); l.rotation.x = -0.35 - 0.55 * amp * k; l.position.y = 0.42 - 0.05 * k; });
  cat.raw.bodyPivot.rotation.x += 0.03 * Math.sin(gt * hz * 2);
}
function resetLegs() { cat.raw.legs.forEach(l => { l.position.y = 0.42; l.rotation.set(0, 0, 0); }); }
function catOnLap(gt, yawOff, o = {}) {
  const p = lapPoint(o.fwd ?? 0.6);
  cat.root.visible = true; cat.root.position.copy(p); cat.root.scale.setScalar(o.s || 0.48);
  cat.root.rotation.set(0, girl.root.rotation.y + yawOff, 0);
  cat.update(gt, o);
}
function floatHearts(lt, n, cx, cy, cz, spread = 1.2, rise = 2.6, sz = 0.24, sp = 0.35) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * sp + i / n) % 1; h.position.set(cx + Math.sin(i * 2.1) * spread, cy + u * rise, cz + Math.cos(i * 1.3) * 0.5); h.scale.setScalar(sz * Math.sin(Math.PI * u) + 0.01); });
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
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

function danmaku(gt, lt, k = 1) {   // 高潮满屏弹幕
  const msgs = ['我家也是！！', '每天早上喵喵叫醒我', '踩奶踩到腿上全是红印', '上厕所都要守在门口', '原来我是猫妈', '妈咪在这儿～', '被认证了哈哈哈',
    '羡慕哭了', '我家猫只把我当饭票', '呼噜声像拖拉机', '它真的好爱你', '喵喵喵喵喵', '谁懂啊被踩醒', '猫：妈！开饭！', '+1 已认证', '好想被踩奶'];
  const r = rng(77), cols = ['#ffffff', '#ffe14a', '#ffd3e0', '#bfe3ff', '#ffffff'];
  msgs.forEach((m, i) => {
    const lane = i % 11, sp = 380 + r() * 260, off = r() * 900, size = 40 + (i % 3) * 6;
    const x = W + 60 + off - (lt * sp * k);
    if (x < -700 || x > W + 400) return;
    txt(m, x, 180 + lane * 112 + (i > 10 ? 56 : 0), size, cols[i % cols.length], INK, 7, 'left');
  });
}
function momBar(x, y, v) {   // 妈咪指数条 + 小爱心
  const w = 250, h = 30, f = v / 100;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.fill();
  const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#9fd0ff'); gr.addColorStop(1, '#ff5f93');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, Math.max(20, (w - 10) * f), h - 10, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.stroke();
  txt('铲屎官', x, y + 52, 26, '#fff', INK, 5, 'left'); txt('妈咪', x + w, y + 52, 26, '#fff', INK, 5, 'right');
}
function drawHUD(sc, lt, dur) {
  if (sc.m0 === undefined) return;
  const k = smooth(clamp(lt / (dur * 0.85)));
  const v = Math.round(lerp(sc.m0, sc.m1, k));
  const x = 34, y = 480;
  txt('妈咪指数', x, y, 46, '#fff', INK, 8, 'left');
  txt('M O M  L E V E L', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 100 * (0.7 + 0.3 * back(lt / 0.4));
  ctx.font = `${ns}px ${FONT}`; const nw = ctx.measureText(String(v)).width;
  txt(String(v), x, y + 110, ns, v >= 95 ? '#ffe14a' : '#fff', INK, 10, 'left');
  txt('%', x + nw + 8, y + 126, 50, '#fff', INK, 8, 'left');
  momBar(x, y + 178, v);
  [`称呼: ${sc.call}`, `表现: ${sc.sign}`].forEach((l, i) => txt(l, x, y + 290 + i * 42, 32, '#fff', INK, 7, 'left'));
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
function bubble(s, x, y, size, age, col = PINK) {   // 白色对话气泡 + 小尾巴
  if (age < 0) return;
  const a = back(age / 0.3); y += 6 * Math.sin(age * 4);
  ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.0, h = size * 1.6;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.moveTo(-14, h / 2 - 2); ctx.lineTo(-30, h / 2 + 30); ctx.lineTo(12, h / 2 - 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, h / 2 - 8, 22, 10);
  txt(s, 0, 3, size, col); ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode, gt) {
  const L = {
    day:   { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], lamp: 0, win: 'day', sky: ['#79b6f0', '#cfe6fb'], bloom: 0.18 },
    dusk:  { hemi: ['#ffe2d0', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], lamp: 5, win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], bloom: 0.24 },
    night: { hemi: ['#e6dcff', '#9a78c0', 1.25], sun: ['#c8c0ff', 1.3], lamp: 8, win: 'night', sky: ['#3b3a98', '#8a6cd0'], bloom: 0.32 },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  lampLight.intensity = L.lamp ? L.lamp + 0.4 * Math.sin(gt * 3) : 0; lampShade.material.emissiveIntensity = L.lamp ? 1.3 : 0.1;
  windowMat.map = WIN[L.win]; setSky(...L.sky); bloom.strength = L.bloom;
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false; bag.visible = false; cushion.visible = name === 'title';
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); resetLegs(); cat.raw.bodyPivot.rotation.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1); girl.legs.forEach(l => l.rotation.set(0, 0, 0));
  camera.fov = 30; capDelays = null;
  lighting(name === 'sleep' ? 'night' : name === 'hug' ? 'dusk' : 'day', gt);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  tree.rotation.set(0, 0, 0);
  balls.forEach((b, i) => { const [x, r, z] = b.userData.home; b.position.set(x, r + 0.04 * Math.abs(Math.sin(gt * 3 + i)), z); });
  setClock(...({ tail: [6, 0], rub: [6, 2], meow: [6, 5], knead: [8, 30], groom: [8, 40], follow: [9, 0], sleep: [11, 30], climax: [9, 0], hug: [5, 30] }[name] || [9, 0]));
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  switch (name) {
    case 'hook': {   // 冷开场: 腿上踩奶 + 抬头喵
      cushion.visible = false;
      sitGirl(-0.2, 0.0, 0.3, gt, { headYaw: 0, look: lt > 2.2 ? 0 : 0.3, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3, shock: lt > 2.2 && lt < 2.9 });
      girl.headG.rotation.x = 0.22;
      const up = lt > 1.5;
      catOnLap(gt, 0.25, { fwd: 0.8, pitch: up ? -0.55 : 0.15, yaw: up ? 0.9 : 0, tilt: up ? 0.15 : 0, lookY: up ? -1 : 0.5, look: up ? -0.6 : 0, eyes: up ? 'normal' : 'half', mouth: up && lt < 2.4 ? 'o' : 'w', tails: TAIL_UP });
      if (!up) knead(gt, 7);
      camPos = [0.9, 2.5, 6.4]; camTgt = [0.0, 1.0, 0.45]; camera.fov = 40;
      [0.15, 0.55, 0.95, 1.35].forEach((t0, k) => L(() => { if (!up) { const [x, y] = proj(cat.root, [0, 0, 0.6]); pop('踩', x - 120 + (k % 2) * 220, y + 40 - k * 20, 52, PINK, lt - t0, 0.45); } }));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble('喵～（妈！）', clamp(x + 60, 260, 820), y - 40, 46, lt - 1.65); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.2, 0]); pop('？？', clamp(x - 40, 160, 900), y, 80, SKY, lt - 2.2); });
      break;
    }
    case 'title': {  // 白卡标题, 背后猫坐在垫子上歪头, 主人挥手
      cat.root.visible = true; cat.root.position.set(0.35, CUSH_Y, 0.8); cat.root.scale.setScalar(0.62); cat.root.rotation.y = -0.25;
      cat.update(gt, { tilt: 0.35 * Math.sin(lt * 2.2), yaw: 0.2 * Math.sin(lt * 1.4), look: Math.sin(lt * 2), tails: TAIL_UP, dropY: drop(lt) * 0.6 });
      standGirl(-1.15, -0.4, 0.35, gt, { wave: true });
      camPos = [0, 2.3, 8.0]; camTgt = [-0.2, 1.4, 0.2]; camera.fov = 38;
      break;
    }
    case 'tail': {   // 下班回家: 猫竖着尾巴小跑过来
      bag.visible = true; bag.position.set(-0.95, 0, 1.15); bag.rotation.y = 0.4;
      standGirl(-0.4, 0.55, 0.75 + 0.1 * Math.sin(lt), gt, { wave: lt < 1.5, look: 0.8, headYaw: 0.25 });
      const u = smooth(lt / 1.9);
      cat.root.visible = true; cat.root.scale.setScalar(0.6);
      cat.root.position.set(lerp(2.6, 0.75, u), Math.abs(Math.sin(lt * 9)) * 0.06 * (1 - u), lerp(1.6, 1.05, u)); cat.root.rotation.y = -1.5 + 0.2 * u;
      cat.update(gt, { walk: u < 1 ? 1.4 : 0, yaw: u < 1 ? 0.25 : 0.8, pitch: -0.2, look: -0.8, lookY: -0.6, mouth: lt > 2.0 ? 'o' : 'w', tails: { ...TAIL_UP, amp: u < 1 ? 0.2 : 0.12, hz: u < 1 ? 3 : 1.4 } });
      camPos = [-0.6, 2.2, 9.6]; camTgt = [-0.85, 1.2, 0.9]; camera.fov = 38;
      L(() => { cat.root.updateMatrixWorld(true); const [x, y] = proj(cat.raw.tailBase, [0, 1.3, -0.3]); pill('尾巴竖成“问号”', clamp(x + 60, 260, 820), y - 60, 38, SKY, '#fff', lt - 0.6); });
      L(() => pill('（小猫见到猫妈妈就这样）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.6));
      L(() => { const [x, y] = proj(girl.root, [0, 3.2, 0]); bubble('我回来啦～', clamp(x, 220, 860), y - 50, 42, lt - 0.2, SKY); });
      capDelays = [0, 0.7];
      break;
    }
    case 'rub': {    // 用脑袋蹭主人的小腿
      standGirl(-0.35, 0.3, 0.25, gt, { headYaw: 0.2, look: 0.6, armRX: -0.25 });
      girl.headG.rotation.x = 0.3;
      const s_ = Math.sin(lt * 3.2);
      cat.root.visible = true; cat.root.scale.setScalar(0.6);
      cat.root.position.set(0.55 + 0.3 * s_, 0, 0.75); cat.root.rotation.set(0, -Math.PI / 2 + 0.15 * Math.cos(lt * 3.2), 0.05 * s_);
      cat.update(gt, { walk: 0.5, yaw: 0.55 + 0.15 * s_, tilt: -0.4 - 0.15 * s_, eyes: 'happy', ears: 0.25, tails: TAIL_UP });
      camPos = [0.4, 1.6, 6.6]; camTgt = [0.0, 1.0, 0.5]; camera.fov = 40;
      [0.3, 1.2, 2.1].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('蹭蹭', x + (k % 2 ? 90 : -90), y - k * 30, 50, PINK, lt - t0, 0.9); }));
      L(() => { const [x, y] = proj(girl.root, [0, 1.1, 0]); pill('盖章：自家人', clamp(x - 150, 220, 860), y, 40, PINK, '#fff', lt - 1.3); });
      capDelays = [0, 0.8];
      break;
    }
    case 'meow': {   // 仰头对着主人喵喵叫
      standGirl(-0.85, -0.1, 0.7, gt, { headYaw: 0.15, look: 0.5, nod: lt > 1.8 });
      girl.headG.rotation.x = 0.25;
      cat.root.visible = true; cat.root.scale.setScalar(0.55); cat.root.position.set(0.55, 0, 0.9); cat.root.rotation.y = -1.1;
      const mo = (lt % 0.8) < 0.4;
      cat.update(gt, { pitch: -0.55, yaw: -0.25, lookY: -1, look: -0.4, mouth: mo ? 'o' : 'w', ears: 0, tails: TAIL_UP, hop: 0.15 });
      camPos = [0.6, 1.0, 6.8]; camTgt = [-0.1, 1.3, 0.3]; camera.fov = 42;
      ['喵～', '喵！', '喵喵？', '喵——'].forEach((s, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); bubble(s, clamp(x + 40 + (k % 2) * 150 - 60, 200, 880), y - 60 - k * 95, 44 + k * 4, lt - 0.1 - k * 0.65); }));
      L(() => pill('成年猫的“喵”，主要是叫给人听的', 540, 1330, 36, 'rgba(66,38,63,0.8)', '#fff', lt - 1.5));
      capDelays = [0, 0.8];
      break;
    }
    case 'knead': {  // 腿上踩奶
      cushion.visible = false;
      sitGirl(-0.2, 0.0, 0.3, gt, { headYaw: 0, look: 0.2, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3 });
      girl.headG.rotation.x = 0.08;
      catOnLap(gt, 0.15, { s: 0.42, fwd: 0.85, pitch: 0.25, yaw: 0.25, eyes: 'half', ears: 0.15, tails: TAIL_SOFT });
      knead(gt, 6.5);
      camPos = [0.7, 1.9, 5.4]; camTgt = [0.05, 0.95, 0.5]; camera.fov = 40;
      [0.2, 0.68, 1.16, 1.64, 2.12, 2.6].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 0.1, 0.6]); pop(k % 2 ? '踩' : '踩', x + (k % 2 ? 110 : -110), y + 20, 54, PINK, lt - t0, 0.45); }));
      L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('呼噜呼噜', clamp(x + 120, 220, 860), y - 30, 48, LAV, lt - 1.0); });
      L(() => pill('（小时候：踩妈妈肚子出奶）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.7));
      capDelays = [0, 0.9];
      break;
    }
    case 'groom': {  // 舔主人的手
      cushion.visible = false;
      sitGirl(-0.9, -0.1, 0.55, gt, { headYaw: 0.3, look: 0.7, armRX: -0.2, armRZ: 1.2, armLX: -0.3 });
      girl.headG.rotation.x = 0.15;
      const hp = girl.hand(1, new THREE.Vector3());
      cat.root.visible = true; cat.root.scale.setScalar(0.5);
      cat.root.position.set(hp.x + 0.5, 0, hp.z + 0.25); cat.root.rotation.y = -1.25;
      const lk = Math.max(0, Math.sin(gt * 9));
      cat.update(gt, { pitch: 0.25 + 0.15 * lk, yaw: 0.1, tilt: -0.2, eyes: 'half', mouth: lk > 0.5 ? 'o' : 'w', ears: 0.1, tails: TAIL_SOFT });
      camPos = [0.6, 1.6, 5.6]; camTgt = [0.0, 0.8, 0.3]; camera.fov = 40;
      [0.3, 0.75, 1.2, 1.65, 2.1].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 0.9, 0.9]); pop('舔', x - 60 - k * 22, y - 60 - k * 18, 48, PINK, lt - t0, 0.45); }));
      L(() => { const [x, y] = proj(girl.root, [0, 3.0, 0]); pop('有点扎…', clamp(x + 230, 200, 880), y, 46, INK, lt - 1.2, 2); });
      L(() => pill('（猫舌头上有倒刺）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.9));
      capDelays = [0, 0.8];
      break;
    }
    case 'follow': { // 你走到哪, 它跟到哪
      const gx = lerp(2.0, -1.6, clamp(lt / dur));
      standGirl(gx, 1.05, -Math.PI / 2, gt, { walk: true, walkHz: 7, headYaw: lt > 1.6 ? 0.9 : 0, look: 0.8 });
      girl.root.position.y = 0.04 * Math.abs(Math.sin(gt * 7));
      cat.root.visible = true; cat.root.scale.setScalar(0.55);
      cat.root.position.set(gx + 1.05 + 0.05 * Math.sin(gt * 4), Math.abs(Math.sin(gt * 9)) * 0.04, 1.35); cat.root.rotation.y = -Math.PI / 2;
      cat.update(gt, { walk: 1.6, pitch: -0.25, yaw: 0.1, lookY: -0.5, tails: { ...TAIL_UP, hz: 2.5 } });
      camPos = [gx + 0.6, 2.0, 9.4]; camTgt = [gx + 0.5, 1.1, 1.1]; camera.fov = 38;
      [0.3, 1.0, 1.7, 2.4].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('跟～', x, y - 20, 46, SKY, lt - t0, 0.6); }));
      L(() => { if (lt > 1.6) { const [x, y] = proj(girl.root, [0, 3.2, 0]); bubble('你又跟着我？', clamp(x, 220, 860), y - 50, 40, lt - 1.7, INK); } });
      L(() => pill('（寸步不离的小尾巴）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.0));
      capDelays = [0, 0.8];
      break;
    }
    case 'sleep': {  // 夜里: 主人靠着床打盹, 猫团在她腿上睡
      cushion.visible = false;
      sitGirl(1.05, 0.05, -0.25, gt, { sleep: true, headYaw: -0.1, armLX: -0.7, armLZ: 0.0, armRX: -0.6, armRZ: 0.0, lean: -0.05 });
      girl.headG.rotation.z = 0.2 + 0.02 * Math.sin(gt * 1.5);
      catOnLap(gt, 0.9, { s: 0.45, fwd: 0.7, lie: true, eyes: 'closed', pitch: 0.3, tilt: 0.3, ears: 0.1, tails: TAIL_CURL });
      cat.raw.bodyPivot.scale.y *= 1 + 0.05 * Math.sin(gt * 2.2);
      camPos = [-0.5, 2.0, 5.8]; camTgt = [0.5, 0.9, 0.4]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 1.6, 0]); zzz(x + 20, y, gt, 0.8); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); zzz(clamp(x - 60, 160, 860), y, gt + 0.7, 0.7); });
      L(() => { const [x, y] = proj(cat.root, [0, 1.0, 0]); pop('呼噜噜噜噜', clamp(x - 160, 200, 860), y + 120, 50, LAV, lt - 0.6); });
      L(() => pill('（就像小时候挤在妈妈身边）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.4));
      capDelays = [0, 0.8];
      break;
    }
    case 'climax': { // 全部一起上 + 满屏弹幕
      cushion.visible = false;
      sitGirl(-0.2, 0.0, 0.3, gt, { headYaw: 0.1 * Math.sin(gt * 3), look: 0.2, armsUp: lt > 2.2, shock: lt < 1.2, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3 });
      girl.headG.rotation.x = 0.15;
      const mo = (lt % 0.5) < 0.25;
      catOnLap(gt, 0.25, { fwd: 0.8, pitch: -0.3, yaw: 0.5 * Math.sin(gt * 4), tilt: 0.15 * Math.sin(gt * 5), lookY: -0.5, mouth: mo ? 'o' : 'w', eyes: lt > 2.2 ? 'happy' : 'normal', tails: { ...TAIL_UP, amp: 0.35, hz: 3 } });
      knead(gt, 11, 1.1);
      floatHearts(lt, 16, -0.1, 0.8, 0.6, 1.6, 3.2, 0.3, 0.6);
      camPos = [0.9, 2.3, 6.6]; camTgt = [0.0, 1.05, 0.45]; camera.fov = 44; shake = 0.035;
      L(() => speedLines(gt, 0.8, 5));
      L(() => danmaku(gt, lt));
      ['喵！', '踩踩', '呼噜'].forEach((s, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop(s, x + [-170, 170, 0][k], y - [0, 40, 140][k], 56, [PINK, ORANGE, LAV][k], (lt * 2.5 + k * 0.4) % 1.2, 1.2); }));
      L(() => { const a = lt - 2.2; if (a < 0) return; ctx.save(); ctx.translate(540, 1270); ctx.rotate(-0.12); ctx.scale(back(a / 0.35), back(a / 0.35));
        ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-250, -62, 500, 124, 22); ctx.stroke();
        txt('认证 · 猫妈咪', 0, 4, 66, RED); ctx.restore(); });
      capDelays = [0.1, 1.3];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.visible = true; cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), tails: TAIL_UP });
      ['踩奶、竖尾巴迎接，是小猫对妈妈做的事', '成年猫之间很少“喵”，喵主要叫给人听', '研究发现：多数猫对主人是“安全型依恋”', '和小宝宝依恋爸爸妈妈的方式很像']
        .forEach((s, i) => L(() => pill(s, 540, 470 + i * 112, 36, '#ffffff', INK, lt - 1.2 - i * 0.9)));
      L(() => pill('猫到底怎么看我们还没定论 · 但它真的很依赖你', 540, 1330, 30, 'rgba(66,38,63,0.7)', '#fff', lt - 4.8));
      camPos = [0, 2.5, 11.5]; camTgt = [0, 2.3, 0];
      capDelays = [0.4, 1.0];
      break;
    }
    case 'hug': {    // 温暖反转: 主人把它抱在怀里, 摸摸头
      cushion.visible = false;
      const pat = Math.max(0, Math.sin(gt * 4));
      sitGirl(-0.2, 0.1, 0.3, gt, { headYaw: 0, look: 0, armLX: -1.05, armLZ: -0.45, armRX: lt > 1.0 ? -1.75 + 0.3 * pat : -1.1, armRZ: -0.2 });
      girl.headG.rotation.x = 0.06; girl.headG.rotation.z = 0.12 * Math.sin(lt * 1.2);
      const p = girl.root.localToWorld(_v.set(0.05, 1.42, 0.6)).clone();
      cat.root.visible = true; cat.root.position.copy(p); cat.root.scale.setScalar(0.4); cat.root.rotation.set(0, girl.root.rotation.y + 0.35, 0);
      cat.update(gt, { pitch: 0.12 * pat, yaw: 0.15, tilt: 0.2 + 0.05 * Math.sin(lt * 1.5), eyes: lt > 1.0 ? 'happy' : 'normal', ears: lt > 1.0 ? 0.3 * pat : 0, tails: TAIL_SOFT });
      cat.raw.legs.forEach(l => l.rotation.x = -0.6);
      floatHearts(lt, 12, -0.1, 1.6, 0.6, 1.2, 2.4, 0.24);
      camPos = [0.6, 1.8, 5.8]; camTgt = [-0.1, 1.2, 0.4]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('呼噜呼噜', clamp(x + 160, 220, 860), y - 30, 50, PINK, lt - 1.2); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('我的宝宝～', clamp(x - 120, 220, 860), y - 40, 44, lt - 1.6, PINK); });
      capDelays = [0.3, 1.8];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.visible = true; cat.root.position.set(0.85, 0, 0.4); cat.root.scale.setScalar(0.7); cat.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), tails: TAIL_UP });
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(lt, { wave: true, s: 0.8 });
      floatHearts(lt, 16, 0, 0.3, 0, 2.2, 4.5, 0.4);
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.0, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.n, dur = sc.d, lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 手持晃动
  const st = lt - shot;
  const push = 1 - 0.06 * (st / dur) - 0.14 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.1;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -150, 880, 300, 36); ctx.fill();
    txt('假如猫把你当成了妈咪', 0, -58, 70, INK); txt('会发生什么？', 0, 52, 84, PINK); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('被一只猫选作妈咪', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('是很幸运的事', 540, 570, 70, '#ffffff', '#c23f74', 12);
    txt('你家猫对你踩过奶吗？', 540, 700, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 810, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc.ch, lt);
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = TOTAL;
window.READY = true;
