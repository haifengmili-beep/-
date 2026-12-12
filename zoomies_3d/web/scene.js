// 《猫半夜跑酷，真的是疯了吗？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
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

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 电量起, 电量止, 字幕, 英文, 时间, 状态行, 圈数起, 圈数止, 章节牌]
const SCENES = [
  [3.5, 'hook', 0, 0, '凌晨3点\n我家猫……疯了？', '3 AM. Has my cat gone crazy?', '', '', 0, 0, ''],
  [3.0, 'title', 0, 0, '', '', '', '', 0, 0, ''],
  [4.0, 'day', 20, 70, '白天：睡、睡、还是睡\n一天能睡12–16小时', 'Daytime: sleep, sleep, and more sleep. 12–16 hours a day.', '14:00', '睡觉中', 0, 0, '第一章 · 白天'],
  [4.0, 'dusk', 70, 100, '傍晚：它推来一个球\n你在看手机', 'Evening: it rolls a ball over. You are on your phone.', '19:00', '想玩', 0, 0, ''],
  [3.2, 'dash', 100, 100, '02:00 毫无征兆\n突然起跑', '2 AM. No warning. Off it goes.', '02:00', '', 0, 8, '第二章 · 凌晨'],
  [3.2, 'sofa', 100, 100, '跳沙发、蹬墙\n像在拍动作片', 'Sofa jumps and wall kicks, like an action movie.', '02:15', '', 8, 20, ''],
  [3.0, 'tree', 100, 99, '三秒冲上猫爬架\n顶层晃了三晃', 'Top of the cat tree in three seconds. It wobbles.', '02:40', '', 20, 36, ''],
  [3.2, 'bed', 99, 99, '从熟睡的你身上\n踩了过去', 'Straight across you while you sleep.', '03:00', '', 36, 60, ''],
  [3.6, 'wall', 99, 98, '直接跑上了墙\n跑了999圈，电量还剩98%？！', 'Up the wall. 999 laps, and still 98% battery?!', '03:00', '', 60, 999, ''],
  [3.4, 'light', 98, 98, '“你是不是疯了？”\n它没疯，只是没地方用力气', '"Are you crazy?" It isn\'t. It just has nowhere to put that energy.', '03:01', '被发现了', 999, 999, ''],
  [5.5, 'why', 0, 0, '这叫 FRAPs“疯跑时间”\n很多猫都有', 'It is called FRAPs: frenetic random activity periods. Many cats do it.', '', '', 0, 0, '第三章 · 真相'],
  [5.5, 'hunt', 98, 3, '睡前陪它“打猎”15分钟\n追 → 扑 → 抓到 → 吃一顿', 'Before bed, 15 minutes of "hunting": chase, pounce, catch, then dinner.', '21:30', '打猎中', 0, 0, ''],
  [4.0, 'callback', 3, 3, '同一个凌晨3点\n这次只有呼噜声', 'Same 3 AM. This time, only purring.', '03:00', '安心睡觉', 0, 0, ''],
  [3.5, 'end', 0, 0, '', '', '', '', 0, 0, ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1)[0];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';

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
// 地上的球 + 食盆 + 逗猫棒 + 手机
const balls = [['#ff6b7a', 1.0, 0.18, 1.4], ['#5aa0f0', -1.4, 0.18, 1.2], ['#ffd34d', -0.9, 0.15, 0.0]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); b.userData.home = [x, r, z]; room.add(b); return b;
});
const bowl = new THREE.Group(); room.add(bowl);
{ const b = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#ff8fab')); b.position.y = 0.1; bowl.add(b);
  const food = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 32), std('#d9915a')); food.position.y = 0.19; bowl.add(food); bowl.userData.food = food; }
bowl.position.set(1.55, 0, 1.75);
const wand = new THREE.Group(); scene.add(wand);
const stick = box(0.05, 0.05, 1.3, '#c58a5a', 0.02); stick.position.z = 0.65; wand.add(stick);
const feather = new THREE.Group(); scene.add(feather);
for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(0.06, 0.38, 6), std(['#ff7aa8', '#ffd34d', '#7fd0ff', '#ff7aa8', '#fff0b8'][i])); f.rotation.z = (i - 2) * 0.35; f.position.y = 0.16; feather.add(f); }
const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: '#ffffff' })); scene.add(string);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCatFor('F'); scene.add(cat.root);
const ghosts = [0.45, 0.3, 0.18].map(op => {   // 残影猫: 半透明, 不投影
  const g = makeCatFor('F'); scene.add(g.root);
  g.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = false;
    if (o.material.emissive) { o.material.emissive = new THREE.Color('#ff9fd0'); o.material.emissiveIntensity = 0.35; } o.castShadow = false; o.receiveShadow = false; } });
  return g;
});
const girl = makeGirl('F'); scene.add(girl.root);
const phone = new THREE.Group(); girl.arms[1].add(phone); phone.position.set(0, -0.9, 0.12);
{ const p = box(0.26, 0.4, 0.05, '#ff8fab', 0.03); phone.add(p); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.25), new THREE.MeshBasicMaterial({ color: '#bfe6ff' })); scr.position.z = -0.025; scr.rotation.y = Math.PI; phone.add(scr); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [14, 8, 10], '#fff4c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const LOOP = { c: [1.0, 3.2, -3.0], r: 1.5 };
const loopRing = new THREE.Mesh(new THREE.TorusGeometry(LOOP.r - 0.05, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.8 }));
loopRing.position.set(LOOP.c[0], LOOP.c[1], -3.33); scene.add(loopRing);

// ------------------------------------------------------------------ 猫的路径: [t, x, y, z, 跳跃高度]
function path(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) { const a = keys[0], b = keys[1]; return { p: [a[1], a[2], a[3]], d: [b[1] - a[1], b[3] - a[3]], air: false }; }
  for (let i = 0; i < n - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0] || i === n - 2) {
      const u = clamp((t - a[0]) / (b[0] - a[0])), h = b[4] || 0;
      let d = [b[1] - a[1], b[3] - a[3]];
      if (Math.hypot(...d) < 0.05 && i + 2 < n) d = [keys[i + 2][1] - b[1], keys[i + 2][3] - b[3]];
      return { p: [lerp(a[1], b[1], u), lerp(a[2], b[2], u) + h * 4 * u * (1 - u), lerp(a[3], b[3], u)], d, air: h > 0 && u > 0 && u < 1 };
    }
  }
}
const PATHS = {
  sofa: [[0, 1.0, 0, 1.0], [0.55, -0.6, 0, 0.2], [0.95, -1.6, SEAT_Y, -2.35, 0.9], [1.3, -2.3, BACK_Y, -2.95, 0.6],
         [1.65, -3.0, 2.6, -3.15, 0.5], [2.35, -0.4, 0, 0.6, 1.0], [3.2, 1.6, 0, 1.2]],
  tree: [[0, 1.6, 0, 1.1], [0.55, 0.3, 0, -1.5], [0.95, TREE.x + 0.25, 0.85, TREE.z, 0.6], [1.35, TREE.x - 0.5, 1.65, TREE.z, 0.6],
         [1.75, TREE.x + 0.15, 2.45, TREE.z, 0.6], [2.4, TREE.x + 0.15, 2.45, TREE.z], [3.0, 0.6, 0, 0.7, 1.0]],
  bed: [[0, 0.6, 0, 0.9], [0.45, 2.3, 0, 0.6], [0.8, 2.3, BLANKET_Y, -0.4, 0.7], [1.3, 2.3, BLANKET_Y, -2.3], [1.75, 0.5, 0, -1.4, 0.8], [3.2, -1.6, 0, 1.2]],
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const RUN = { run: 1, ears: 0.55, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -1.0, amp: 0.3, hz: 3, curl: 0.02 } };
function loopPose(lt) {   // 后墙上绕大圈: 脚朝外, 头顶朝圆心
  const a = 0.4 + lt * 3.2 + lt * lt * 0.7, [cx, cy, cz] = LOOP.c, r = LOOP.r;
  const f = new THREE.Vector3(Math.cos(a), Math.sin(a), 0), u = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
  _m.makeBasis(new THREE.Vector3().crossVectors(u, f), u, f);
  return { pos: [cx + r * Math.sin(a), cy - r * Math.cos(a), cz], q: _q.clone().setFromRotationMatrix(_m), opt: RUN };
}
function catPose(name, lt) {
  switch (name) {
    case 'dash': {
      const w = 2.4, x = 1.35 * Math.sin(lt * w), z = 0.7 + 0.55 * Math.sin(lt * w * 2);
      if (lt < 0.45) return { pos: [0, 0, 0.7], yaw: 0, opt: { ears: lt > 0.15 ? 0 : 0.3, eyes: 'normal', yaw: lt > 0.15 ? 0.25 * Math.sin(lt * 30) : 0, pitch: -0.2, tails: { mode: 'single' } } };
      return { pos: [x, 0, z], yaw: Math.atan2(1.35 * w * Math.cos(lt * w), 0.55 * 2 * w * Math.cos(lt * w * 2)), opt: RUN };
    }
    case 'sofa': case 'tree': case 'bed': {
      const P = path(PATHS[name], lt), top = name === 'tree' && lt > 1.75 && lt < 2.4;
      return { pos: P.p, yaw: Math.atan2(P.d[0], P.d[1]), opt: { ...RUN, run: P.air ? 0.25 : top ? 0 : 1, pitch: P.air ? -0.2 : 0, yaw: top ? 0.6 * Math.sin(lt * 9) : 0, look: top ? Math.sin(lt * 9) : 0 } };
    }
    case 'hook': return loopPose(lt + 0.9);
    case 'wall': return loopPose(lt);
  }
  return null;
}
function placeCat(c, pose, t, scale = 1) {
  c.root.visible = true; c.root.position.set(...pose.pos); c.root.scale.setScalar(scale);
  if (pose.q) c.root.quaternion.copy(pose.q); else c.root.rotation.set(0, pose.yaw, 0);
  c.update(t, pose.opt);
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
function battery(x, y, v) {   // 电池图标
  const w = 120, h = 54;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = INK; ctx.fillRect(x + w + 2, y + 16, 10, 22);
  const col = v > 60 ? '#45c486' : v > 20 ? '#ffc23d' : '#ff5a6e';
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 7, y + 7, Math.max(6, (w - 14) * v / 100), h - 14, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}
function drawHUD(sc, lt, dur) {
  const [, name, e0, e1, , , time, status, l0, l1] = sc;
  if (!time) return;
  const k = smooth(clamp(lt / (dur * 0.85)));
  const v = Math.round(lerp(e0, e1, name === 'hunt' ? smooth(clamp(lt / 3.6)) : k)), laps = Math.round(lerp(l0, l1, k));
  const x = 34, y = 520;
  txt('猫咪电量', x, y, 46, '#fff', INK, 8, 'left');
  txt('B A T T E R Y', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 100 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, v >= 98 ? '#ffe14a' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  battery(x, y + 172, v);
  const lines = [`时间: ${time}`, l1 ? `跑酷圈数: ${laps}` : `状态: ${status}`];
  lines.forEach((l, i) => txt(l, x, y + 268 + i * 42, 32, '#fff', INK, 7, 'left'));
  const tag = { day: ['充电中', SKY], dusk: ['充满了', SKY], light: ['???', LAV], hunt: ['放电中', MINT], callback: ['安心睡觉', MINT] }[name] || ['+1 疯狂等级', '#e8587e'];
  ctx.fillStyle = tag[1]; ctx.beginPath(); ctx.roundRect(x, y + 340, 240, 48, 24); ctx.fill();
  txt(tag[0], x + 120, y + 365, 30, '#fff');
}
function drawCaption(sc, lt, delays) {
  const [, , , , cap, en] = sc; if (!cap) return;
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
    night: { hemi: ['#d9c8ff', '#8a5aa0', 1.35], sun: ['#c4ccff', 1.5], lamp: 7, win: 'night', sky: ['#232a78', '#6f58c0'], bloom: 0.3 },
    lit:   { hemi: ['#fff0e2', '#c99bb8', 1.6], sun: ['#ffe2c4', 1.9], lamp: 9, win: 'night', sky: ['#232a78', '#6f58c0'], bloom: 0.25 },
    day:   { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], lamp: 0, win: 'day', sky: ['#79b6f0', '#cfe6fb'], bloom: 0.18 },
    dusk:  { hemi: ['#ffe2d0', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], lamp: 4, win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], bloom: 0.22 },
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
// 主人的两种床上状态: 躺着睡 / 坐起来
function girlLie(gt, o = {}) { girl.root.visible = true; girl.root.position.set(2.3, BED_TOP + 0.18, -0.25); girl.root.rotation.set(-Math.PI / 2, 0, 0); girl.update(gt, { s: 0.7, keepPos: true, headYaw: 0, ...o }); }
function girlSit(gt, o = {}) { girl.root.visible = true; girl.root.position.set(2.4, BED_TOP - 0.62, -1.95); girl.root.rotation.set(-0.12, -0.35, 0); girl.update(gt, { s: 0.7, keepPos: true, ...o }); }

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false; phone.visible = false;
  ghosts.forEach(g => g.root.visible = false); loopRing.visible = false;
  wand.visible = feather.visible = string.visible = false; hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1); girl.headG.rotation.x = 0;
  camera.fov = 30; capDelays = null;
  lighting(name === 'day' ? 'day' : name === 'dusk' ? 'dusk' : name === 'hunt' || (name === 'light' && lt > 0.35) ? 'lit' : 'night', gt);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  tree.rotation.set(0, 0, 0); nightstand.rotation.set(0, 0, 0); pillow.position.y = BED_TOP + 0.11; pillow.rotation.set(0, 0, 0);
  balls.forEach((b, i) => { const [x, r, z] = b.userData.home; b.position.set(x, r + 0.04 * Math.abs(Math.sin(gt * 3 + i)), z); b.rotation.set(0, 0, 0); });
  bowl.userData.food.scale.set(1, 1, 1);
  const clk = { hook: [3, 0], title: [3, 0], day: [2, 0], dusk: [7, 0], dash: [2, 0], sofa: [2, 15], tree: [2, 40], bed: [3, 0], wall: [3, 0], light: [3, 1], hunt: [9, 30], callback: [3, 0] }[name];
  if (clk) setClock(...clk);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  const ghostTrail = (scale = 1, dt = 0.1) => ghosts.forEach((g, k) => placeCat(g, catPose(name, lt - (k + 1) * dt), gt - (k + 1) * dt, scale));
  const chaos = () => {   // 东西乱跳
    balls.forEach((b, i) => { b.position.y = b.userData.home[1] + 0.5 * Math.abs(Math.sin(gt * 7 + i * 1.7)); });
    pillow.position.y = BED_TOP + 0.11 + 0.3 * Math.abs(Math.sin(gt * 6)); pillow.rotation.z = 0.3 * Math.sin(gt * 6);
    nightstand.rotation.z = 0.06 * Math.sin(gt * 18); tree.rotation.z = 0.04 * Math.sin(gt * 15);
    loopRing.visible = true; loopRing.material.opacity = 0.55 + 0.35 * Math.sin(gt * 20); loopRing.scale.setScalar(1);
  };
  switch (name) {
    case 'hook': {   // 冷开场: 直接放高潮
      placeCat(cat, catPose(name, lt), gt, 0.95); ghostTrail(0.95); chaos();
      girlSit(gt, { shock: lt > 0.6, armsUp: lt > 0.6, headYaw: -0.6 });
      camPos = [0.9, 2.9, 10.5]; camTgt = [1.3, 2.5, -2.0]; camera.fov = 44; shake = 0.05;
      L(() => speedLines(gt, 1, 9));
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); pop('？！', clamp(x, 200, 880), y, 76, RED, lt - 0.7); });
      break;
    }
    case 'title': {  // 若无其事
      cat.root.visible = true; cat.root.position.set(0.1, 0, 0.9); cat.root.rotation.y = -0.25;
      const lick = (lt % 1.5) < 0.9;
      cat.update(gt, { tilt: 0.25 * Math.sin(lt * 2), yaw: 0.2 * Math.sin(lt * 1.3), pitch: lick ? 0.25 : 0, eyes: lick ? 'happy' : 'normal', tails: { mode: 'fan', n: 1, a0: 0.3, a1: 0.3, lean: -0.6, amp: 0.4, hz: 1.4, curl: 0.15 } });
      if (lick) cat.raw.legs[0].rotation.x = -1.1 + 0.15 * Math.sin(gt * 14);
      girlLie(gt, { sleep: true });
      camPos = [0, 1.9, 8.5]; camTgt = [0.2, 1.3, 0.4]; camera.fov = 36;
      L(() => pill('（若无其事）', 540, 1400, 42, 'rgba(66,38,63,0.8)', '#fff', lt - 1.2));
      break;
    }
    case 'day': {    // 沙发上睡一整天
      cat.root.visible = true; cat.root.position.set(-2.1, SEAT_Y, -2.35); cat.root.rotation.y = 0.5 + 0.06 * Math.sin(lt * 0.8);
      cat.update(gt, { lie: true, eyes: 'closed', pitch: 0.3, tilt: 0.25 + 0.05 * Math.sin(lt * 1.5), ears: 0.1, tails: { mode: 'fan', n: 1, a0: 1.3, a1: 1.3, lean: -1.45, amp: 0.06, hz: 0.5, curl: 0.2 } });
      cat.raw.bodyPivot.scale.y *= 1 + 0.04 * Math.sin(gt * 2.2);
      camPos = [0.2, 3.3, 3.2]; camTgt = [-1.9, 1.35, -2.4]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 1.9, 0]); zzz(x + 30, y, gt); });
      L(() => pill('翻个身，接着睡', 540, 1300, 42, SKY, '#fff', lt - 2.0));
      break;
    }
    case 'dusk': {   // 推球 → 抬头 → 被忽视 → 耳朵耷拉
      girl.root.visible = true; girl.root.position.set(0.15, 0, -0.5); girl.root.rotation.y = 0.15;
      girl.update(lt, { armRX: -1.35, armRZ: -0.25, headYaw: 0, look: 0 }); girl.headG.rotation.x = 0.5; phone.visible = true;
      const k = smooth(lt / 1.5), b = balls[0];
      b.position.set(lerp(2.4, 0.45, k), b.userData.home[1], lerp(1.6, 0.45, k)); b.rotation.set(-k * 6, 0, k * 6);
      cat.root.visible = true;
      cat.root.position.set(lerp(3.0, 1.15, smooth(lt / 1.6)), 0, lerp(1.6, 0.3, smooth(lt / 1.6))); cat.root.rotation.y = lt < 1.6 ? -2.0 : lerp(-2.0, -0.45, smooth((lt - 1.6) / 0.4));
      const sad = smooth((lt - 2.6) / 0.6);
      cat.update(gt, { walk: lt < 1.6 ? 1 : 0, pitch: lt < 1.6 ? 0.2 : lerp(-0.25, 0.3, sad), yaw: lt < 1.6 ? 0 : -0.45, look: -0.6, lookY: -1 + sad,
        ears: sad * 0.9, eyes: sad > 0.5 ? 'half' : 'normal', mouth: lt > 1.8 && lt < 2.4 ? 'o' : 'w', tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: lerp(-0.2, -1.3, sad), amp: 0.12, hz: 1.2, curl: 0.1 } });
      camPos = [0.7, 1.35, 8.2]; camTgt = [0.65, 1.55, 0.0]; camera.fov = 44;
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('喵～', x, y, 56, PINK, lt - 1.8, 0.9); });
      L(() => { const [x, y] = proj(girl.root, [0.3, 2.3, 0.4]); pop('嗯嗯…', clamp(x, 200, 880), y, 44, INK, lt - 2.4, 1.6); });
      L(() => pill('没人陪它玩', 540, 1300, 42, LAV, '#fff', lt - 3.0));
      break;
    }
    case 'dash': {
      placeCat(cat, catPose(name, lt), gt); girlLie(gt, { sleep: true });
      if (lt > 0.45) { ghostTrail(1, 0.05); ghosts[2].root.visible = false; }
      camPos = [0, 2.6, 12.5]; camTgt = [0, 1.0, 0.6]; camera.fov = 34;
      L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('！', x, y, 110, RED, lt - 0.15, 0.5); });
      L(() => pop('嗖——', 280, 1200, 72, LAV, lt - 0.9));
      L(() => pop('嗖——', 800, 980, 72, PINK, lt - 1.8));
      break;
    }
    case 'sofa': {
      placeCat(cat, catPose(name, lt), gt); girlLie(gt, { sleep: true });
      camPos = [-1.0, 3.0, 11.5]; camTgt = [-1.9, 2.2, -1.8]; camera.fov = 40;
      if (Math.abs(lt - 2.4) < 0.25) shake = 0.05;
      L(() => { const [x, y] = projP([-3.0, 3.4, -3.1]); pop('蹬墙跳！', clamp(x, 260, 820), y - 40, 66, RED, lt - 1.62); });
      L(() => { const [x, y] = projP([-0.4, 0, 0.6]); pop('咚', x, y - 60, 70, LAV, lt - 2.35, 0.8); });
      break;
    }
    case 'tree': {
      placeCat(cat, catPose(name, lt), gt); girlLie(gt, { sleep: true });
      const land = [0.95, 1.35, 1.75, 3.0].filter(t => lt >= t).pop();
      const wob = lt > 1.75 ? 0.07 * Math.exp(-(lt - 1.75) * 1.6) * Math.sin((lt - 1.75) * 16) : land ? 0.03 * Math.exp(-(lt - land) * 5) * Math.sin((lt - land) * 20) : 0;
      tree.rotation.z = wob;
      if (lt > 1.75 && lt < 2.4) { const top = TREE.levels[2]; cat.root.position.set(TREE.x + top[0] * Math.cos(wob) - top[1] * Math.sin(wob), top[1] * Math.cos(wob), TREE.z); cat.root.rotation.z = wob; }
      if (lt > 1.75 && lt < 2.1) shake = 0.04;
      camPos = [1.0, 3.0, 9.8]; camTgt = [0.1, 2.4, -1.8]; camera.fov = 42;
      ['咚', '咚', '咚'].forEach((s, k) => L(() => { const lv = TREE.levels[k]; const [x, y] = projP([TREE.x + lv[0], lv[1], TREE.z]); pop(s, x + 120, y, 60, LAV, lt - [0.95, 1.35, 1.75][k], 0.7); }));
      L(() => { const [x, y] = projP([TREE.x, 4.3, TREE.z]); pop('晃～晃～', x, y, 62, PINK, lt - 1.9); });
      break;
    }
    case 'bed': {
      placeCat(cat, catPose(name, lt), gt);
      const woke = lt > 1.15;
      girlLie(gt, { sleep: !woke, shock: woke });
      pillow.position.y = BED_TOP + 0.11 + (woke ? 0.05 * Math.abs(Math.sin(lt * 18)) * Math.exp(-(lt - 1.15) * 3) : 0);
      if (lt > 1.15 && lt < 1.5) shake = 0.05;
      camPos = [-1.6, 8.2, 5.6]; camTgt = [1.6, 0.9, -1.2]; camera.fov = 42;
      L(() => { if (!woke) { const [x, y] = projP([2.3, 1.6, -2.5]); zzz(x + 30, y, gt, 0.9); } });
      L(() => { const [x, y] = projP([2.3, 1.4, -2.3]); pop('踩！', x - 150, y - 80, 70, RED, lt - 1.0, 0.9); });
      L(() => { const [x, y] = projP([2.3, 1.5, -2.6]); pop('嗷——！', clamp(x, 200, 880), y - 160, 78, PINK, lt - 1.4); });
      break;
    }
    case 'wall': {   // 高潮: 和开头同一机位, 这次看全
      placeCat(cat, catPose(name, lt), gt, 0.95); ghostTrail(0.95); chaos(); loopRing.scale.setScalar(smooth(lt / 0.5) + 0.001);
      girlSit(gt, { shock: true, armsUp: true, headYaw: -0.6 });
      camPos = [0.9, 2.9, 10.5]; camTgt = [1.3, 2.5, -2.0]; camera.fov = 44; shake = 0.06;
      L(() => speedLines(gt, 1, 9));
      L(() => pill('电量还剩 98%？！', 540, 1300, 50, RED, '#fff', lt - 1.6));
      capDelays = [0, 1.4];
      break;
    }
    case 'light': {  // 开灯 → 僵住 → 特写 “喵？”
      const on = lt > 0.35;
      girlSit(gt, { reach: lt < 0.8, headYaw: -0.6, shock: on && lt < 1.6 });
      const k = smooth(lt / 0.35);
      cat.root.visible = true;
      cat.root.position.set(lerp(-0.6, 0.2, k), on ? 0.25 * Math.max(0, Math.sin(Math.PI * clamp((lt - 0.35) / 0.3))) : 0, 0.9); cat.root.rotation.y = on ? 0.55 : 1.4;
      cat.update(gt, { run: on ? 0 : 1, ears: on ? 1 : 0.5, eyes: lt > 2.5 && lt < 2.65 ? 'closed' : 'normal', pitch: -0.1, yaw: on ? 0.35 : 0, look: on ? 0.6 : 0,
        mouth: lt > 2.2 && lt < 2.9 ? 'o' : 'flat', tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.15, amp: 0.02, hz: 6, curl: 0 } });
      if (on && lt < 1.6) { cat.raw.legs[0].rotation.x = -0.9; cat.raw.legs[1].rotation.x = 0.5; }   // 定格在半步
      if (lt < 1.6) { camPos = [0.6, 2.6, 9.5]; camTgt = [1.0, 1.5, -0.8]; camera.fov = 42; }
      else { shot = 1.6; camPos = [0.9, 1.6, 5.8]; camTgt = [0.25, 1.35, 0.9]; camera.fov = 34; cat.root.rotation.y = 0.15; }
      L(() => { if (lt > 0.35 && lt < 0.9) { ctx.fillStyle = `rgba(255,248,220,${0.6 * (1 - (lt - 0.35) / 0.55)})`; ctx.fillRect(0, 0, W, H); } });
      L(() => pop('啪', 860, 560, 90, '#ffb030', lt - 0.35, 0.9));
      L(() => { if (lt < 1.6) { const [x, y] = proj(girl.root, [0, 3.6, 0]); pop('你是不是疯了？', clamp(x, 300, 780), y, 54, INK, lt - 0.7); } });
      L(() => { if (lt > 1.6) pop('喵？', 760, 640, 96, PINK, lt - 2.2); });
      capDelays = [0.7, 2.4];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.visible = true; cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['晨昏型动物：天黑、天亮最来劲', '白天睡太多，电攒满了', '家里没猎物，捕猎本能没处用', '偶尔疯跑正常；突然变频繁就看兽医']
        .forEach((s, i) => L(() => pill(s, 540, 470 + i * 112, 38, '#ffffff', INK, lt - 1.2 - i * 0.8)));
      camPos = [0, 2.5, 11.5]; camTgt = [0, 2.3, 0];
      break;
    }
    case 'hunt': {   // 追 → 扭屁股 → 扑 → 抓到 → 吃
      girl.root.visible = true; girl.root.position.set(-0.75, 0, -0.5); girl.root.rotation.y = 0.55;
      const steps = [0, 1.5, 2.3, 2.9, 3.7];
      const ph = steps.filter(s => lt >= s).length - 1;
      girl.update(lt, { reach: ph < 4, headYaw: 0.35, nod: ph === 3 });
      let fx, fy, fz;
      if (ph === 0) { fx = 0.9 + 0.8 * Math.sin(lt * 3.2); fy = 0.08 + 0.3 * Math.abs(Math.sin(lt * 5)); fz = 0.9 + 0.3 * Math.cos(lt * 2.4); }
      else if (ph === 1) { fx = 1.4 + 0.05 * Math.sin(lt * 20); fy = 0.08; fz = 1.0; }
      else { fx = 1.4; fy = 0.06; fz = 1.0; }
      if (ph < 4) {
        feather.position.set(fx, fy, fz); feather.rotation.z = ph < 2 ? 0.6 * Math.sin(lt * 7) : 1.4;
        wand.visible = feather.visible = string.visible = true;
        girl.root.updateMatrixWorld(true);
        const hand = girl.hand(1, new THREE.Vector3());
        wand.position.copy(hand); wand.lookAt(fx, fy + 1.2, fz); wand.updateMatrixWorld();
        const tip = new THREE.Vector3(0, 0, 1.3).applyMatrix4(wand.matrixWorld);
        stringGeo.setFromPoints([tip, feather.position.clone().add(new THREE.Vector3(0, 0.3, 0))]);
      }
      cat.root.visible = true;
      if (ph === 0) {
        const dir = Math.cos(lt * 3.2) > 0 ? 1 : -1;
        cat.root.position.set(fx - dir * 0.55, 0, fz + 0.5); cat.root.rotation.y = dir * 1.3;
        cat.update(gt, { ...RUN, run: 0.7, ears: 0.2 });
      } else if (ph === 1) {
        cat.root.position.set(0.8, 0, 1.45); cat.root.rotation.y = 0.9;
        cat.update(gt, { dropY: -0.12, pitch: -0.1, look: 0.4, ears: 0.15, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -1.3, amp: 0.5, hz: 4, curl: 0 } });
        cat.raw.bodyPivot.rotation.y = 0.18 * Math.sin(gt * 20);
      } else if (ph === 2) {
        const u = clamp((lt - 2.3) / 0.6);
        cat.root.position.set(lerp(0.8, 1.25, u), 0.9 * 4 * u * (1 - u), lerp(1.45, 1.15, u)); cat.root.rotation.y = 0.9;
        cat.update(gt, { run: 0.2, pitch: -0.3, mouth: 'o', ears: 0.3 });
        cat.raw.legs.forEach(l => l.rotation.x = -1.3);
      } else if (ph === 3) {
        cat.root.position.set(1.25, 0, 1.15); cat.root.rotation.y = 0.6;
        cat.update(gt, { eyes: 'happy', pitch: 0.35, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.3, amp: 0.3, hz: 2.5, curl: 0.15 } });
        cat.raw.legs.forEach(l => l.rotation.x = -0.6);
      } else {
        cat.root.position.set(1.55, 0, 0.97); cat.root.rotation.y = 0;
        cat.update(gt, { pitch: 0.45 + 0.08 * Math.sin(gt * 12), eyes: 'happy', mouth: 'o', ears: 0, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.3, amp: 0.2, hz: 1.5, curl: 0.15 } });
        const e = 1 - 0.4 * clamp((lt - 3.7) / 1.8); bowl.userData.food.scale.set(e, 1, e);
      }
      if (ph !== 1) cat.raw.bodyPivot.rotation.y = 0;
      camPos = [0.6, 2.5, 10.8]; camTgt = [0.45, 1.45, 0.3]; camera.fov = 38;
      if (ph === 2 && lt < 2.6) shake = 0.03;
      L(() => {   // 打猎进度条
        const names = ['追', '扑', '抓到', '吃'], idx = [0, 1, 1, 2, 3][ph];
        names.forEach((s, i) => {
          const on = i <= idx;
          pill(on && i < idx ? `${s} ✓` : s, 210 + i * 220, 1300, i === idx ? 46 : 38, on ? (i === idx ? PINK : MINT) : 'rgba(66,38,63,0.55)', '#fff', lt - 0.2 - i * 0.05);
        });
      });
      L(() => pop('扑！', 540, 760, 110, RED, lt - 2.3, 0.7));
      capDelays = [0, 0.4];
      break;
    }
    case 'callback': {   // 同一个凌晨3点: 升降镜头慢慢降下来
      lampLight.intensity = 3; hemi.intensity = 1.25;
      girlLie(gt, { sleep: true });
      cat.root.visible = true; cat.root.position.set(2.15, BLANKET_Y - 0.05, -0.45); cat.root.rotation.y = 2.6; cat.root.scale.setScalar(0.85);
      cat.update(gt, { lie: true, eyes: 'closed', pitch: 0.3, tilt: 0.3, ears: 0.1, tails: { mode: 'fan', n: 1, a0: 1.4, a1: 1.4, lean: -1.45, amp: 0.05, hz: 0.5, curl: 0.2 } });
      cat.raw.bodyPivot.scale.y *= 1 + 0.04 * Math.sin(gt * 2.2);
      hearts.forEach((h, i) => { h.visible = true; const u = ((lt * 0.35) + i / 14) % 1; h.position.set(2.2 + Math.sin(i * 2.1) * 1.3, 1.6 + u * 2.6, -0.8 + Math.cos(i) * 0.6); h.scale.setScalar(0.28 * Math.sin(Math.PI * u) + 0.01); });
      const c = smooth(lt / 3.6);
      camPos = [lerp(0.2, -0.2, c), lerp(5.6, 3.6, c), lerp(9.5, 5.6, c)]; camTgt = [lerp(2.3, 2.2, c), lerp(2.6, 1.3, c), -1.4]; camera.fov = 42;
      L(() => { const [x, y] = proj(cat.root, [0, 1.8, 0]); zzz(x + 20, y, gt); });
      L(() => { const [x, y] = projP([3.15, 4.35, -3.3]); pill('03:00', clamp(x, 140, 940), y, 36, 'rgba(66,38,63,0.8)', '#fff', lt - 0.4); });
      capDelays = [0.3, 1.4];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.visible = true; cat.root.position.set(0.8, 0, 0.4); cat.root.scale.setScalar(0.75); cat.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(lt, { wave: true, s: 0.8 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.0, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 手持晃动 (回扣段是升降镜头, 不推)
  const st = lt - shot, crane = name === 'callback';
  const push = crane ? 1 : 1 - 0.05 * (st / dur) - 0.14 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = crane ? 0.05 : 0.18;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'light' && lt > 2.9) { ctx.fillStyle = `rgba(30,16,40,${0.35 * smooth((lt - 2.9) / 0.5)})`; ctx.fillRect(0, 0, W, H); }   // 情绪低谷: 压暗
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -150, 820, 300, 36); ctx.fill();
    txt('猫半夜跑酷', 0, -58, 80, INK); txt('真的是疯了吗？', 0, 52, 84, '#ee7a3c'); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是疯了，是想和你玩', 540, 520, 66, '#ffffff', '#c23f74', 12);
    txt('你家猫几点开始跑酷？', 540, 650, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 760, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc[10], lt);
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = TOTAL;
window.READY = true;
