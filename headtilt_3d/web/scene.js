// 《狗狗歪头听你说话，不是卖萌》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 用户要求: 画面清晰 (不用景深, bloom 很轻), 不要弹幕, 不要左侧计数器.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 字幕, 英文, 章节牌]
const SCENES = [
  [3.2, 'hook', '我只说了两个字\n我家狗的头……歪到了90度', 'I said two words. My dog tilted its head 90 degrees.', ''],
  [3.0, 'title', '', '', ''],
  [3.4, 'gibber', '先说一句它听不懂的\n“阿巴阿巴？”……没反应', 'First, something it doesn\'t understand. "Abba abba?" Nothing.', '第一章 · 实验'],
  [3.0, 'name', '叫它名字：“豆豆～”\n耳朵竖起来，歪了一点', 'Its name: "Doudou~" Ears up, a small tilt.', ''],
  [3.0, 'ball', '“球球呢？”\n歪得更多了', '"Where\'s the ball?" A bigger tilt.', ''],
  [3.0, 'treat', '“零食！”\n眼睛都亮了', '"Treats!" Its eyes light up.', ''],
  [3.4, 'walk', '说到“散步”\n头歪到90度，整只狗都歪倒了', 'Then "walk": 90 degrees. The whole dog tips over.', ''],
  [3.0, 'fetch', '三秒叼来牵引绳\n尾巴摇成了螺旋桨', 'Leash fetched in three seconds. Tail like a propeller.', ''],
  [4.4, 'leave', '“我要上班啦，你在家乖乖的”\n这句话，它听不懂', '"I\'m off to work, be good." It doesn\'t know these words.', ''],
  [6.0, 'why', '歪头常常出现在\n它认真听、努力理解你的时候', 'Head tilts often show up when a dog is listening hard, trying to understand you.', '第二章 · 真相'],
  [5.0, 'home', '这一次，她蹲下来\n认真说给它听：“走，去散步！”', 'This time she crouches down and means it: "Let\'s go for a walk!"', '第三章 · 傍晚'],
  [3.6, 'callback', '它歪头的时候\n多跟它说几句吧', 'When it tilts its head, keep talking to it.', ''],
  [3.6, 'end', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1)[0];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';
const D2R = Math.PI / 180;

// ------------------------------------------------------------------ renderer (清晰: 无景深, bloom 很轻)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 0.97); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const doorLight = new THREE.PointLight('#ffd9a0', 0, 7, 1.2); doorLight.position.set(2.4, 1.6, -2.6); scene.add(doorLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 粉紫墙 + 焦糖木地板 + 窗 + 门 + 门边的牵引绳 + 玩具筐
const room = new THREE.Group(); scene.add(room);
const WIN = {}, DOOR = { x: 2.45, w: 1.1, h: 2.25 }, HOOK = [1.45, 1.95, -3.3];
let windowMat, curtains = [], doorPanel, hourHand, minHand;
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
  const skirting = box(16, 0.16, 0.06, '#ffffff', 0.02); skirting.position.set(0, 0.08, -3.37); room.add(skirting);
  // 窗外: 早上 / 傍晚
  const drawWindow = (mode) => canvasTex(512, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    const sky = { day: ['#7fc0f5', '#d6ecfb'], dusk: ['#ff8f7a', '#ffd38a'] }[mode];
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (mode === 'day') {
      g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[300, 80], [420, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 270, 60, 0, 7); g.fill(); }
    const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { const lit = r() < 0.55; g.fillStyle = mode === 'dusk' && lit ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  for (const m of ['day', 'dusk']) WIN[m] = drawWindow(m);
  windowMat = new THREE.MeshBasicMaterial({ map: WIN.day });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 门 (后墙右边): 门框 + 可开的门板 + 门后走廊的暖光
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }));
  hall.position.set(DOOR.x, DOOR.h / 2, -3.39); room.add(hall);
  for (const [w, h, x, y] of [[DOOR.w + 0.3, 0.14, DOOR.x, DOOR.h + 0.07], [0.14, DOOR.h, DOOR.x - DOOR.w / 2 - 0.08, DOOR.h / 2], [0.14, DOOR.h, DOOR.x + DOOR.w / 2 + 0.08, DOOR.h / 2]]) {
    const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  doorPanel = new THREE.Group(); doorPanel.position.set(DOOR.x - DOOR.w / 2, 0, -3.33); room.add(doorPanel);
  const dp = box(DOOR.w, DOOR.h, 0.08, '#9fd0f2', 0.03); dp.position.set(DOOR.w / 2, DOOR.h / 2, 0); doorPanel.add(dp);
  for (const y of [0.65, 1.6]) { const inset = box(DOOR.w - 0.3, 0.7, 0.03, '#bfe0f7', 0.02); inset.position.set(DOOR.w / 2, y, 0.05); doorPanel.add(inset); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 10), std('#ffd76a', { metalness: 0.3, roughness: 0.4 })); knob.position.set(DOOR.w - 0.14, 1.05, 0.08); doorPanel.add(knob);
  const hrt = mesh(new THREE.CircleGeometry(0.12, 20), std('#ff8fab')); hrt.position.set(DOOR.w / 2, 1.95, 0.05); doorPanel.add(hrt);
  // 门边的挂钩 (牵引绳挂在这里)
  const hookB = box(0.3, 0.08, 0.08, '#ffffff', 0.02); hookB.position.set(HOOK[0], HOOK[1] + 0.06, -3.35); room.add(hookB);
  // 挂钟 (早上 8:00 / 傍晚 18:30)
  const clock = new THREE.Group(); clock.position.set(0.55, 3.75, -3.34); room.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), std('#ffd76a')); rim.rotation.x = Math.PI / 2; clock.add(rim);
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
  const mh = box(0.035, 0.3, 0.02, '#a98fdc', 0.01); mh.position.y = 0.14; minHand.add(mh);
  for (const sx of [-1, 1]) { const ear = box(0.2, 0.36, 0.08, '#e6b57e', 0.05); ear.position.set(sx * 0.4, 0.22, 0); ear.rotation.z = sx * 0.35; clock.add(ear); }   // 狗耳朵挂钟
  // 珊瑚色沙发 (左后)
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 玩具筐 (左前): 球 + 骨头玩具
  const basket = new THREE.Group(); basket.position.set(-2.7, 0, -0.9); room.add(basket);
  const bk = box(0.9, 0.5, 0.7, '#f6cf78', 0.06); bk.position.y = 0.25; basket.add(bk);
  const rimB = box(0.95, 0.08, 0.75, '#e8b85a', 0.03); rimB.position.y = 0.5; basket.add(rimB);
  const bl = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#ff6b7a', { roughness: 0.5 })); bl.position.set(-0.15, 0.6, 0); basket.add(bl);
  const bone = new THREE.Group(); bone.position.set(0.2, 0.62, 0.05); bone.rotation.z = 0.5; basket.add(bone);
  bone.add(box(0.36, 0.09, 0.09, '#ffffff', 0.04));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#ffffff')); k.position.set(sx * 0.19, sy * 0.05, 0); bone.add(k); }
  // 地毯
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#fff0b8'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#d9ccf5'), false, true); rug2.position.set(0.0, 0.018, 0.6); room.add(rug2);
  // 绿植 (右前)
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -1.2); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -1.2); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
function setClock(h, m) { minHand.rotation.z = -m / 60 * Math.PI * 2; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }

// ------------------------------------------------------------------ 牵引绳: 挂在墙上 / 叼在嘴里 / 掉在地上 / 拿在主人手里
const LEASH_C = '#a98fdc';
function makeLeash(len = 0.9, segs = 7) {
  const g = new THREE.Group(), m = std(LEASH_C), clip = std('#ffd76a', { metalness: 0.3, roughness: 0.4 });
  const loop = mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), m); loop.position.y = -0.1; g.add(loop);
  const strap = []; let par = g;
  for (let i = 0; i < segs; i++) {
    const s = new THREE.Group(); s.position.y = i ? -len / segs : -0.23; par.add(s);
    const b = box(0.06, len / segs + 0.02, 0.03, m, 0.01); b.position.y = -len / segs / 2; s.add(b);
    strap.push(s); par = s;
  }
  const c = box(0.1, 0.14, 0.06, clip, 0.02); c.position.y = -len / segs - 0.06; par.add(c);
  g.userData.strap = strap; return g;
}
const leashWall = makeLeash(); leashWall.position.set(...HOOK); room.add(leashWall);
const leashFloor = new THREE.Group(); room.add(leashFloor);
{ const l = makeLeash(); l.rotation.x = -Math.PI / 2; l.position.y = 0.04; l.userData.strap.forEach((s, i) => { s.rotation.z = 0.25 * Math.sin(i * 1.3); }); leashFloor.add(l); }
const leashHand = makeLeash(0.75, 6); scene.add(leashHand);

const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色: 造型 D
const dog = makeDogFor('D'); scene.add(dog.root);
const leashMouth = makeLeash(0.6, 5); leashMouth.rotation.set(0, 0, Math.PI / 2); leashMouth.position.set(-0.36, 0.06, 0.62); dog.raw.headPiv.add(leashMouth);
const girl = makeGirl('D'); scene.add(girl.root);
const bag = new THREE.Group(); girl.root.add(bag);   // 上班的小斜挎包
{ const b = box(0.34, 0.3, 0.12, '#ffd76a', 0.05); b.position.set(0.42, 1.45, 0.2); bag.add(b);
  const st_ = box(0.05, 1.1, 0.03, '#ffd76a', 0.01); st_.position.set(0.05, 1.95, 0.27); st_.rotation.z = -0.68; bag.add(st_);
  const fl = box(0.34, 0.12, 0.13, '#f2c14e', 0.04); fl.position.set(0.42, 1.55, 0.21); bag.add(fl); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4c8', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);

const GIRL_SIT = [-0.8, 0, 0.45], DOG_SIT = [0.55, 0, 0.8];

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 说话气泡: 白底深紫描边, 尾巴指向说话的人
function bubble(s, x, y, tx, ty, age, size = 54, life = 9) {
  if (age < 0 || age > life) return;
  const k = back(age / 0.3) * (age > life - 0.2 ? smooth((life - age) / 0.2) : 1);
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const bx = clamp(0, -x + 30 + w / 2, W - x - 30 - w / 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(bx - w / 2, -h / 2, w, h, h / 2);
  const ax = clamp(tx - x, bx - w / 2 + 50, bx + w / 2 - 50);
  ctx.moveTo(ax - 22, h / 2 - 2); ctx.lineTo(ax + (tx - x) * 0.25, h / 2 + 46); ctx.lineTo(ax + 22, h / 2 - 2);
  ctx.stroke(); ctx.fill();
  ctx.fillRect(ax - 20, h / 2 - 12, 40, 14);
  txt(s, bx, 3, size, INK);
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// 歪头量角器: 跟着狗头走, 竖直参考线 + 头顶方向线 + 弧 + 读数
function tiltMeter(deg, age, col = PINK) {
  if (age < 0) return;
  const hp = dog.raw.headPiv;
  const [cx, cy] = proj(hp, [0, 0.32, 0.1]), [ux, uy] = proj(hp, [0, 1.0, 0.1]);
  const L = Math.hypot(ux - cx, uy - cy) * 1.25, a1 = Math.atan2(uy - cy, ux - cx), a0 = -Math.PI / 2;
  const k = smooth(age / 0.3);
  ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - L); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = col; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a1) * L, cy + Math.sin(a1) * L); ctx.stroke();
  if (Math.abs(a1 - a0) > 0.05) { ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, L * 0.55, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); }
  const am = (a0 + a1) / 2, tx = cx + Math.cos(am) * L * 0.95, ty = cy + Math.sin(am) * L * 0.95;
  txt(`${Math.round(Math.abs(deg))}°`, clamp(tx + (a1 < a0 ? -40 : 40), 110, W - 110), clamp(ty - 30, 150, 1250), 64, col, '#ffffff', 12);
  ctx.restore();
}
function speedLines(gt, k, seed = 3) {   // 漫画速度线
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, r0 = 640 + r() * 300, r1 = r0 + 240 + r() * 280;
    ctx.lineWidth = 3 + r() * 5;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 960 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function soundWaves(x, y, dir, gt, n = 4, col = 'rgba(255,255,255,0.9)') {   // 声波: 一圈圈往外传
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((gt * 0.9) + i / n) % 1, r = 30 + u * 170;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.lineWidth = 9 - 5 * u;
    ctx.beginPath(); ctx.arc(x, y, r, dir - 0.6, dir + 0.6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawCaption(sc, lt, delays) {
  const [, , cap, en] = sc; if (!cap) return;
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
  ctx.save(); ctx.translate(540, 300); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#a98fdc'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode, gt) {
  const L = {
    day:  { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], win: 'day', sky: ['#79b6f0', '#cfe6fb'] },
    dusk: { hemi: ['#ffe6d6', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'] },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  windowMat.map = WIN[L.win]; setSky(...L.sky);
}

// ------------------------------------------------------------------ 小狗的动作
// 歪头: 从 a0 歪到 a1 (度), 歪到位时轻轻回弹
const tiltTo = (lt, t0, a0, a1, d = 0.45) => -lerp(a0, a1, back(clamp((lt - t0) / d), 1.4)) * D2R;
// 高潮: 头一路歪到 90 度 → 整只狗侧倒 → 四脚朝天蹬两下
function climax(u) {
  const tilt = -lerp(0, 90, smooth(clamp(u / 1.3))) * D2R;   // 豆豆总是往同一边歪
  const fall = smooth(clamp((u - 1.25) / 0.35)), roll = -(fall * 1.45 + (u > 1.6 ? 0.12 * Math.exp(-(u - 1.6) * 4) * Math.sin((u - 1.6) * 18) : 0));
  return { tilt, roll, kick: u > 1.6, fall };
}
function sitDog(pos, yaw, gt, o = {}, roll = 0) {
  dog.root.visible = true; dog.root.position.set(pos[0], pos[1] + Math.abs(Math.sin(roll)) * 0.36, pos[2]); dog.root.rotation.set(0, yaw, roll);
  dog.update(gt, { sit: 1, ...o });
}
function sitGirl(gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...GIRL_SIT); girl.root.rotation.set(0, 0.95, 0);
  girl.update(gt, { sitFloor: 1, keepPos: true, armLX: -0.5, armRX: -0.5, ...o });
}
// 路径: [t, x, y, z, 跳跃高度]
function path(keys, t) {
  const n = keys.length;
  for (let i = 0; i < n - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0] || i === n - 2) {
      const u = clamp((t - a[0]) / (b[0] - a[0])), h = b[4] || 0;
      let d = [b[1] - a[1], b[3] - a[3]];
      if (Math.hypot(...d) < 0.05 && i + 2 < n) d = [keys[i + 2][1] - b[1], keys[i + 2][3] - b[3]];
      return { p: [lerp(a[1], b[1], u), lerp(a[2], b[2], u) + h * 4 * u * (1 - u), lerp(a[3], b[3], u)], d, moving: u > 0 && u < 1 && Math.hypot(...d) > 0.05 };
    }
  }
}
const FETCH = [[0, 0.55, 0, 0.8], [0.25, 0.55, 0, 0.8], [1.05, 1.45, 0, -2.6], [1.35, 1.45, 0, -2.6], [2.15, 0.7, 0, 0.9], [3.0, 0.7, 0, 0.9]];

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const HOOKCAM = { camPos: [0.45, 2.1, 10.2], camTgt: [0.2, 1.0, 0.6], fov: 40 };

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false; bag.visible = false;
  hearts.forEach(h => h.visible = false);
  leashWall.visible = true; leashFloor.visible = false; leashHand.visible = false; leashMouth.visible = false;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null; doorLight.intensity = 0; doorPanel.rotation.y = 0;
  lighting(name === 'home' || name === 'callback' ? 'dusk' : 'day', gt);
  setClock(...(name === 'home' || name === 'callback' ? [18, 30] : [8, 0]));
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  leashWall.rotation.z = 0.04 * Math.sin(gt * 1.7); leashWall.userData.strap.forEach((s, i) => { s.rotation.z = 0.03 * Math.sin(gt * 2 - i * 0.5); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  const girlMouth = () => proj(girl.headG, [0, 0.3, 0.4]);
  switch (name) {
    case 'hook': case 'walk': {   // 钩子 = 高潮提前放 (从 0.35s 处开始, 一上来就在歪)
      const u = name === 'hook' ? lt + 0.35 : lt - 0.5;
      const c = climax(Math.max(0, u));
      sitGirl(gt, { talk: u < 0.9, happy: c.fall > 0.5, headYaw: -0.15, armLX: c.fall > 0.5 ? -1.0 : -0.5, armRX: c.fall > 0.5 ? -1.0 : -0.5 });
      if (c.fall > 0.5) girl.headG.rotation.z += 0.08 * Math.sin(gt * 12);   // 笑得前仰后合
      sitDog(DOG_SIT, -0.85, gt, { tilt: c.tilt, perk: 1, eyes: c.kick ? 'happy' : 'wide', walk: c.kick ? 1 : 0, walkHz: 16, wag: 3, sit: 1 - c.fall }, c.roll);
      Object.assign(HOOKCAM, {}); camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      if (c.fall > 0.2 && c.fall < 1) shake = 0.04;
      L(() => { const [mx, my] = girlMouth(); bubble(name === 'hook' ? '散步？' : '散——步——？', mx + 60, my - 210, mx, my, name === 'hook' ? lt : lt - 0.05, 60, 2.2); });
      L(() => { if (c.fall < 0.3) tiltMeter(c.tilt / D2R, (name === 'hook' ? lt : lt - 0.5) - 0.05, RED); });
      L(() => { if (c.fall > 0.6) { const [x, y] = proj(dog.root, [0, 0.5, 0]); pop('咚！', x + 40, y - 330, 90, RED, u - 1.6, 1.2); } });
      if (name === 'walk') {
        L(() => speedLines(gt, smooth((u - 0.2) / 0.4) * (1 - smooth((u - 2.0) / 0.4)), 9));
        L(() => pill('90°！整只狗都歪了', 540, 1340, 46, RED, '#fff', u - 1.7));
        capDelays = [0, 1.3];
      } else { L(() => speedLines(gt, 0.8 * (1 - smooth((u - 1.6) / 0.6)), 9)); capDelays = [0, 1.2]; }
      break;
    }
    case 'title': {
      sitDog([0.0, 0, 0.9], -0.15, gt, { tilt: 0.32 * Math.sin(lt * 2.4), headYaw: 0.15 * Math.sin(lt * 1.3), perk: 0.4 + 0.3 * Math.sin(lt * 2.4), wag: 1 });
      camPos = [0, 1.7, 7.6]; camTgt = [0.0, 1.3, 0.6]; camera.fov = 40;
      break;
    }
    case 'gibber': {  // 听不懂: 0°, 门和牵引绳在后景
      sitGirl(gt, { talk: lt > 0.3 && lt < 1.3, headYaw: -0.1 });
      sitDog(DOG_SIT, -0.85, gt, { tilt: 0, headYaw: 0, look: 0, tongue: true, perk: 0, wag: 0.4 });
      camPos = [-2.0, 1.7, 6.4]; camTgt = [0.75, 1.1, -0.4]; camera.fov = 42;
      L(() => { const [mx, my] = girlMouth(); bubble('阿巴阿巴？', mx + 80, my - 220, mx, my, lt - 0.3, 56, 2.6); });
      L(() => tiltMeter(0, lt - 1.2, '#8a7a9a'));
      L(() => { const [x, y] = proj(dog.root, [0, 2.2, 0]); pop('……', x, y, 72, INK, lt - 1.6); });
      L(() => pill('牵引绳挂在门边', 790, 1330, 36, 'rgba(66,38,63,0.72)', '#fff', lt - 2.2));
      capDelays = [0, 1.4];
      break;
    }
    case 'name': case 'ball': case 'treat': {   // 越在乎的词, 歪得越多; 景别越来越紧
      const P = { name: [15, '豆豆～', 4.6, 0.6, 'normal', 1.2], ball: [30, '球球呢？', 4.0, 0.85, 'normal', 1.6], treat: [50, '零食！', 3.4, 1.0, 'wide', 2.6] }[name];
      const [deg, word, dist, perk, eyes, wag] = P;
      const yaw = -0.85, t0 = 0.7;
      const look = name === 'ball' && lt > 1.6 ? 1 : 0;
      sitGirl(gt, { talk: lt > 0.1 && lt < 0.7 });
      sitDog(DOG_SIT, yaw, gt, { tilt: tiltTo(lt, t0, 0, deg), perk: lt > 0.5 ? perk : 0, eyes, wag: lt > 0.6 ? wag : 0.5, headYaw: look * 0.55, look: look ? -0.8 : 0.4 });
      const fx = Math.sin(yaw), fz = Math.cos(yaw), d = dist * (1 - 0.06 * smooth(lt / dur));
      camPos = [DOG_SIT[0] + fx * d + 0.35, 1.55, DOG_SIT[2] + fz * d + 0.25]; camTgt = [DOG_SIT[0] - 0.05, 1.32, DOG_SIT[2]]; camera.fov = 40;
      L(() => bubble(word, 330, 470, 60, 760, lt - 0.1, 60, 2.4));
      L(() => tiltMeter(lerp(0, deg, back(clamp((lt - t0) / 0.45), 1.4)), lt - t0));
      if (name === 'name') L(() => pill('耳朵竖起来', 540, 1340, 40, SKY, '#fff', lt - 1.5));
      if (name === 'ball') { L(() => pill('往玩具筐看', 540, 1340, 40, LAV, '#fff', lt - 1.7)); }
      if (name === 'treat') { L(() => pill('尾巴摇得更快了', 540, 1340, 40, MINT, '#fff', lt - 1.6)); L(() => { const [x, y] = proj(dog.raw.headPiv, [0.5, 0.9, 0.3]); pop('✨', x, y, 70, '#ffb030', lt - 1.0); }); }
      capDelays = [0, 1.1];
      break;
    }
    case 'fetch': {   // 冲去门口叼绳 → 冲回来 → 原地蹦, 尾巴螺旋桨
      sitGirl(gt, { happy: lt > 2.2, headYaw: lerp(-0.3, 0.4, smooth((lt - 0.3) / 1.0)) - (lt > 1.5 ? 0.6 * smooth((lt - 1.5) / 0.6) : 0) });
      const P = path(FETCH, lt), has = lt > 1.2;
      dog.root.visible = true;
      dog.root.position.set(...P.p);
      const yaw = lt < 0.25 ? -0.85 : lt > 2.15 ? lerp(Math.atan2(-1.5, 0), -0.9, smooth((lt - 2.15) / 0.3)) : Math.atan2(P.d[0], P.d[1]);
      dog.root.rotation.set(0, yaw, 0);
      const hop = lt > 2.15 ? 1 : 0;
      dog.update(gt, { run: P.moving ? 1 : 0, hop, wag: 4.5, eyes: 'happy', perk: 0.6, sit: lt < 0.25 ? 1 : 0, pitch: lt > 1.05 && lt < 1.35 ? -0.4 : 0 });
      leashWall.visible = !has; leashMouth.visible = has;
      leashMouth.userData.strap.forEach((s, i) => { s.rotation.z = 0.25 * Math.sin(gt * 12 - i * 0.7); });
      camPos = [1.4, 2.6, 8.6]; camTgt = [0.7, 1.0, -0.6]; camera.fov = 44;
      L(() => pop('嗖——', 820, 700, 70, LAV, lt - 0.3, 0.9));
      L(() => { if (lt > 2.2) { const [x, y] = proj(dog.root, [0, 0.9, -1.0]); pop('呼呼呼', clamp(x + 140, 160, 920), y, 54, PINK, lt - 2.2); } });
      L(() => { if (lt > 2.2) { const [x, y] = proj(dog.root, [0, 2.1, 0]); pop('汪！', x, y, 76, RED, lt - 2.3); } });
      break;
    }
    case 'leave': {   // 情绪转折: 她要出门. ① 双人 ② 狗的特写, 绳子掉下来, 门关上
      const shot2 = lt > 2.0;
      const stand = smooth(lt / 0.5);
      leashMouth.visible = lt < 3.0; leashFloor.visible = lt >= 3.0;
      leashMouth.userData.strap.forEach((s, i) => { s.rotation.z = 0.05 * Math.sin(gt * 3 - i * 0.7); });
      const deg = lt < 0.9 ? 0 : lerp(0, 35, smooth((lt - 0.9) / 0.7)) + (shot2 ? lerp(0, 8, smooth((lt - 2.0) / 2.0)) : 0);
      const droop = smooth((lt - 2.6) / 0.8);
      sitDog([0.7, 0, 0.9], shot2 ? -0.25 : -0.9, gt, { tilt: -deg * D2R, perk: 0.5 * (1 - droop), eyes: shot2 ? 'worried' : 'normal', wag: lerp(1.2, 0.1, smooth(lt / 1.4)), tongue: false, pitch: 0.18 * droop, look: shot2 ? -0.2 : 0.5 });
      dog.raw.ears.forEach((e, i) => { e.rotation.z *= 1 - 0.7 * droop; });
      if (lt >= 3.0) { leashFloor.position.set(0.9, 0, 1.55); leashFloor.rotation.y = 0.4; }
      if (!shot2) {
        girl.root.visible = true; bag.visible = lt > 0.35;
        girl.root.position.set(lerp(GIRL_SIT[0], -0.4, stand), 0, lerp(GIRL_SIT[2], 0.2, stand)); girl.root.rotation.set(0, lerp(0.95, 0.6, stand), 0);
        girl.update(gt, { sitFloor: 1 - stand, keepPos: true, talk: lt > 0.6 && lt < 1.8, wave: lt > 1.0, headYaw: 0.25 });
        camPos = [0.3, 2.1, 7.0]; camTgt = [0.1, 1.5, 0.5]; camera.fov = 42;
        L(() => { const [mx, my] = girlMouth(); bubble('我要上班啦，你在家乖乖的～', mx + 120, my - 200, mx, my, lt - 0.55, 46, 1.45); });
      } else {
        shot = 2.0;
        const close = smooth((lt - 2.3) / 0.6);   // 门在后景关上
        doorPanel.rotation.y = lerp(-1.25, 0, close); doorLight.intensity = 3 * (1 - close);
        camPos = [0.45, 1.6, 5.0]; camTgt = [1.0, 1.15, -0.8]; camera.fov = 40;
        L(() => { const [x, y] = proj(dog.raw.headPiv, [0.5, 1.0, 0]); pop('？', x, y, 90, LAV, lt - 2.2, 1.2); });
        L(() => { const [x, y] = projP([DOOR.x, 1.2, -3.3]); pop('咔哒', x, y - 40, 54, INK, lt - 2.85, 0.9); });
        L(() => pill('它还在努力听', 540, 1340, 42, LAV, '#fff', lt - 3.3));
      }
      capDelays = [0.6, 2.3];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.visible = true; dog.root.position.set(0.35, 0, 0); dog.root.rotation.y = -0.35 + 0.15 * Math.sin(lt * 0.7);
      dog.update(gt, { sit: 1, dropY: drop(lt), tilt: 0.45 + 0.08 * Math.sin(lt * 1.6), perk: 0.7, headYaw: 0.15 * Math.sin(lt * 1.1), look: -0.5, wag: 1 });
      dog.root.position.y = drop(lt);
      ['研究发现：听到认识的词，歪得更多', '推测：转动耳朵，听清声音从哪来', '推测：嘴巴不挡视线，看清你的脸', '被夸奖了，可能会歪得更勤']
        .forEach((s, i) => L(() => pill(s, 540, 390 + i * 130 + (i ? 40 : 0), 44, '#ffffff', INK, lt - 1.4 - i * 0.85)));
      L(() => { if (lt > 1.8) txt('（记得住玩具名字的狗：约 43%　普通狗：约 2%）', 540, 470, 32, '#ffffff', INK, 7); });
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0.45, 0.65, 0]); soundWaves(x - 330, y + 20, 0, gt, 4); });
      camPos = [0, 2.3, 11.0]; camTgt = [0, 2.2, 0];
      capDelays = [0.4, 0.6];
      break;
    }
    case 'home': {    // 傍晚: 狗趴在门口等 → 门开 → 她回来, 蹲下认真说 → 狗歪头 → 开心蹦 → 她拿起绳子
      const open = smooth(lt / 0.6);
      doorPanel.rotation.y = -1.25 * open; doorLight.intensity = 3 * open;
      const DP = [1.25, 0, -1.6];
      const up = smooth((lt - 0.4) / 0.4);
      leashFloor.visible = lt < 3.4; leashFloor.position.set(1.15, 0, -1.2); leashFloor.rotation.y = 1.3;
      // 主人: 从门口走进来 (0.3 → 1.6), 蹲坐下 (1.6 → 2.0)
      const w = smooth((lt - 0.3) / 1.3), sit = smooth((lt - 1.6) / 0.4);
      girl.root.visible = true; bag.visible = true;
      girl.root.position.set(lerp(DOOR.x, 3.0, w), 0, lerp(-3.0, -0.85, w)); girl.root.rotation.set(0, lerp(0.2, -1.05, smooth((lt - 1.2) / 0.5)), 0);
      girl.update(gt, { walk: lt > 0.3 && lt < 1.6, sitFloor: sit, keepPos: true, talk: lt > 2.0 && lt < 2.9, happy: lt > 3.2, reach: lt > 3.3 && lt < 3.9, headYaw: 0, armLX: -0.5 * sit, armRX: -0.5 * sit });
      if (lt > 3.6) {
        girl.root.updateMatrixWorld(true);
        leashHand.visible = true; leashHand.position.copy(girl.hand(1, new THREE.Vector3())); leashHand.rotation.set(0, 0, 0);
        leashHand.userData.strap.forEach((s, i) => { s.rotation.z = 0.15 * Math.sin(gt * 4 - i * 0.6); });
      }
      // 小狗
      const tilt = lt > 2.2 && lt < 3.1 ? tiltTo(lt, 2.2, 0, 35) : lt >= 3.1 ? lerp(35, 0, smooth((lt - 3.1) / 0.3)) * D2R : 0;
      const happy = lt > 3.1;
      dog.root.visible = true; dog.root.position.set(...DP);
      dog.root.rotation.set(0, lerp(0.2, 0.95, up), 0);
      dog.update(gt, { lie: 1 - up, sit: up * (happy ? 0 : 1), hop: happy ? 1 : 0, eyes: happy ? 'happy' : up > 0.5 ? 'wide' : 'worried', tilt, perk: up, wag: happy ? 4 : up * 1.5, headYaw: up < 1 ? 0.3 * up : 0 });
      camPos = [1.3, 2.1, 7.0]; camTgt = [2.1, 1.1, -1.3]; camera.fov = 40;
      hearts.forEach((h, i) => { if (lt < 3.2) return; h.visible = true; const u = ((lt - 3.2) * 0.45 + i / 14) % 1; h.position.set(2.1 + Math.sin(i * 2.1) * 1.0, 1.0 + u * 2.4, -1.1 + Math.cos(i) * 0.5); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { if (lt > 2.0) { const [mx, my] = girlMouth(); bubble('走，我们去散步！', mx - 60, my - 210, mx, my, lt - 2.0, 52, 1.6); } });
      L(() => { if (lt > 0.4 && lt < 1.4) { const [x, y] = proj(dog.raw.headPiv, [0, 1.0, 0]); pop('！', x, y, 100, RED, lt - 0.45, 0.9); } });
      L(() => { if (lt > 3.2) { const [x, y] = proj(dog.raw.headPiv, [0, 1.1, 0]); pop('汪汪！', x, y, 76, RED, lt - 3.25); } });
      capDelays = [0.2, 1.9];
      break;
    }
    case 'callback': {   // 回扣: 和开头同一机位, 这次两个人一起歪头
      sitGirl(gt, { happy: lt > 1.8, tilt: -smooth((lt - 0.9) / 0.5) * 0.32, headYaw: -0.1, armRX: -0.9 });
      girl.root.updateMatrixWorld(true);
      leashHand.visible = true; leashHand.position.copy(girl.hand(1, new THREE.Vector3())); leashHand.rotation.set(0, 0, 0.3);
      leashHand.userData.strap.forEach((s, i) => { s.rotation.z = 0.12 * Math.sin(gt * 3 - i * 0.6); });
      sitDog(DOG_SIT, -0.85, gt, { tilt: tiltTo(lt, 0.3, 0, 28), perk: 0.6, eyes: lt > 1.8 ? 'happy' : 'normal', wag: 2 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.6, 1.0 + u * 2.8, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.26 * Math.sin(Math.PI * u) + 0.01); });
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      L(() => { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('（她也歪了）', clamp(x, 220, 860), y - 30, 44, LAV, lt - 1.3); });
      capDelays = [0.3, 1.2];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.visible = true; dog.root.position.set(0.85, 0, 0.4); dog.root.scale.setScalar(0.9); dog.root.rotation.y = -0.4 + 0.15 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.7, eyes: 'happy', tilt: 0.3 * Math.sin(lt * 2), wag: 3, perk: 0.5 });
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true, happy: true, s: 0.8 });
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
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 很轻的手持晃动 (保持画面清晰)
  const st = lt - shot;
  const push = 1 - 0.05 * (st / dur) - 0.12 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.1;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'leave' && lt > 2.9) { ctx.fillStyle = `rgba(30,16,40,${0.38 * smooth((lt - 2.9) / 0.8)})`; ctx.fillRect(0, 0, W, H); }   // 情绪低谷: 压暗
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('狗狗歪头听你说话', 0, -58, 78, INK); txt('真的是在卖萌吗？', 0, 52, 82, '#a06ad8'); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它歪头不是卖萌', 540, 470, 72, '#ffffff', '#c23f74', 12);
    txt('是在认真听你说话', 540, 580, 72, '#ffffff', '#c23f74', 12);
    txt('你家狗听到哪个词会歪头？', 540, 720, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 825, 56, '#7a3fb0', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc[4], lt);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.TOTAL = TOTAL;
window.READY = true;
