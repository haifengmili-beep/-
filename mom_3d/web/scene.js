// 《假如妈妈的时间可以倒流》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makePerson, makeMom, makeKid, makeBaby } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 妈妈年龄, 字幕, 英文, HUD 两行, HUD 标签]
const SCENES = [
  [3.2, 'title', 58, '', '', [], ''],
  [4.0, 'a58', 58, '58岁，你每次回家\n她都把你的箱子塞得满满的', 'Age 58: every time you visit, she stuffs your suitcase full.', ['白发：一大半', '在忙：给你装吃的'], '她说：我不累'],
  [4.2, 'a50', 50, '50岁，她送你去外地工作\n火车开远了，她还在挥手', 'Age 50: she sees you off to a job far away, and keeps waving after the train is gone.', ['白发：冒出来了', '在忙：送你上火车'], '她说：到了报平安'],
  [4.0, 'a46', 46, '46岁，你上高三\n她每晚陪你熬到12点，端来一碗热汤', 'Age 46: your last year of high school. She stays up till midnight with a bowl of soup.', ['白发：还没几根', '在忙：陪你熬夜'], '她说：趁热喝'],
  [4.2, 'a35', 35, '35岁，下雨天接你放学\n伞总往你那边歪，她半边肩膀都湿了', 'Age 35: rainy days after school. The umbrella leans your way; half of her gets soaked.', ['白发：没有', '在忙：给你打伞'], '她说：妈不冷'],
  [4.0, 'a28', 28, '28岁，你出生了\n她学会了整夜整夜不睡觉', 'Age 28: you were born. She learned to go whole nights without sleep.', ['睡觉：断断续续', '在忙：哄你睡觉'], '她说：宝宝不哭'],
  [4.8, 'a22', 22, '22岁，她还不是谁的妈妈\n爱漂亮、爱跳舞，也怕黑、怕疼', "Age 22: she wasn't anyone's mom yet. She loved dresses and dancing, and was afraid of the dark.", ['白发：0 根', '梦想：很多很多'], '她也是个女孩'],
  [5.2, 'why', 58, '如果一年回家两次、每次住五天\n往后30年，能陪她的日子加起来不到一年', "Home twice a year, five days each time: over the next 30 years, that's less than a year together.", ['时间重新往前走', ''], '能陪她的日子'],
  [5.8, 'back', 58, '时间没法倒流\n但你可以现在就回家，抱抱她', "Time can't run backwards. But you can go home now and give her a hug.", ['白发：一大半', '最开心：你回来了'], '她说：回来就好'],
  [4.4, 'end', 58, '', '', [], ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const AGE_SCENES = ['a58', 'a50', 'a46', 'a35', 'a28', 'a22'];
const REWIND = 0.9;   // 每段开头倒带时长
const DANMAKU = ['原来妈妈也是小女孩', '破防了', '妈妈年轻时好美', '谁在切洋葱', '想妈妈了', '她也怕黑啊', '我哭了', '明天就回家',
  '妈妈辛苦了', '眼泪止不住', '马上给妈妈打电话', '这谁顶得住', '妈妈我爱你', '泪目'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', CORAL = '#ee7a3c';
// 每个年龄的衣服
const OUTFIT = {
  58: { top: '#b6536b', bottom: '#5b5470', apron: true }, 50: { top: '#7b6fc8', bottom: '#4d4a63' },
  46: { top: '#e58a6a', bottom: '#6a5a78' }, 35: { top: '#4fa39a', bottom: '#3f4a6e' },
  28: { top: '#f2a2b8', bottom: '#f2a2b8' }, 22: { top: '#fff3c4', skirt: true, short: true },
};
const outfitFor = age => OUTFIT[age < 25 ? 22 : age < 31 ? 28 : age < 40 ? 35 : age < 48 ? 46 : age < 54 ? 50 : 58];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lamp = new THREE.PointLight('#ffc27a', 0, 7, 1.5); scene.add(lamp);
const moon = new THREE.PointLight('#9fb4ff', 0, 12); moon.position.set(1.4, 3.4, -2.4); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家 (卧室/客厅)
const home = new THREE.Group(); scene.add(home);
const skylineTex = night => canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, night ? '#2b2f6e' : '#8fc6f5'); gr.addColorStop(1, night ? '#5a4c94' : '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (night) { g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(400, 80, 38, 0, 7); g.fill(); g.fillStyle = '#2f3374'; g.beginPath(); g.arc(384, 70, 34, 0, 7); g.fill();
    const r = rng(4); g.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) g.fillRect(r() * w, r() * 180, 3, 3); }
  const r = rng(9), cols = night ? ['#6a5aa8', '#4f62a8', '#7a5a9a', '#5a6fb0', '#6c5296'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = night ? (r() < 0.5 ? '#ffd77a' : '#3a3a70') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
});
const dayWin = skylineTex(false), nightWin = skylineTex(true);
let glassMat;
const clockHands = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; home.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); home.add(backW);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); w_.rotation.y = -sx * Math.PI / 2; w_.position.set(sx * 3.8, 4.5, 1.6); home.add(w_); }
  glassMat = new THREE.MeshBasicMaterial({ map: dayWin });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); home.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); home.add(f);
  }
  // 挂钟
  const clock = new THREE.Group(); clock.position.set(0.55, 4.95, -3.3); clock.scale.setScalar(0.85); home.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 40), std('#ff8fb1')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.47, 40), std('#fffaf2')); dial.position.z = 0.065; clock.add(dial);
  for (let i = 0; i < 12; i++) { const tk = box(0.04, i % 3 ? 0.06 : 0.11, 0.02, INK, 0.01); const a = i * Math.PI / 6;
    tk.position.set(0.38 * Math.sin(a), 0.38 * Math.cos(a), 0.075); tk.rotation.z = -a; clock.add(tk); }
  for (const [len, wd] of [[0.24, 0.06], [0.36, 0.04]]) { const p = new THREE.Group(); p.position.z = 0.09; clock.add(p);
    const hnd = box(wd, len, 0.02, INK, 0.01); hnd.position.y = len / 2 - 0.03; p.add(hnd); clockHands.push(p); }
  // 全家福相框
  const photo = canvasTex(256, 200, (g) => {
    g.fillStyle = '#fff4d6'; g.fillRect(0, 0, 256, 200);
    g.fillStyle = '#9fd3f5'; g.fillRect(16, 16, 224, 168);
    g.fillStyle = '#89cf86'; g.fillRect(16, 140, 224, 44);
    const person = (x, h, hair, dress) => { g.fillStyle = dress; g.fillRect(x - 18, 140 - h * 0.55, 36, h * 0.55); g.fillStyle = '#f5cfb5'; g.fillRect(x - 16, 140 - h, 32, 30); g.fillStyle = hair; g.fillRect(x - 18, 140 - h - 6, 36, 12); };
    person(100, 110, '#4a2c22', '#e58a6a'); person(150, 70, '#3a2420', '#ffd34d');
    g.fillStyle = '#ff6f9e'; g.font = '30px sans-serif'; g.fillText('♥', 196, 60);
  });
  const frame = box(0.95, 0.78, 0.06, '#c58a5a', 0.03); frame.position.set(-2.7, 3.0, -3.33); home.add(frame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.65), new THREE.MeshBasicMaterial({ map: photo })); pic.position.set(-2.7, 3.0, -3.29); home.add(pic);
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); home.add(rug);
  const cab = box(1.6, 1.1, 0.7, '#c9b3f0', 0.06); cab.position.set(-2.6, 0.55, -2.9); home.add(cab);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.0, 0.25, -2.6); home.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.88 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; home.add(l); }
}
function setClock(h, m) { clockHands[0].rotation.z = -(h + m / 60) / 12 * Math.PI * 2; clockHands[1].rotation.z = -m / 60 * Math.PI * 2; }

// 厨房桌 + 行李袋 (58岁)
const kitchen = new THREE.Group(); home.add(kitchen);
const bagItems = [];
{
  const top = box(3.0, 0.12, 1.1, '#f6e3c8', 0.04); top.position.set(0, 1.12, 0.75); kitchen.add(top);
  const front = box(2.9, 1.0, 0.08, '#e9b98f', 0.03); front.position.set(0, 0.56, 1.28); kitchen.add(front);
  const bagCols = ['#ff8fb1', '#7fb6ec', '#ffd34d'];
  bagCols.forEach((c, i) => { const b = box(0.7, 0.62, 0.5, c, 0.08); b.position.set(-0.95 + i * 0.95, 1.49, 0.75); kitchen.add(b);
    const rim = box(0.72, 0.06, 0.52, '#ffffff', 0.02); rim.position.set(-0.95 + i * 0.95, 1.8, 0.75); kitchen.add(rim); });
  const itemCols = ['#e8676f', '#f39a5d', '#fff3dc', '#7cc47e', '#c58a5a', '#e8333f'];
  for (let i = 0; i < 6; i++) { const it = box(0.2, 0.26, 0.2, itemCols[i], 0.05); kitchen.add(it); bagItems.push(it); }
  const jar = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16), std('#e8333f')); jar.position.set(1.35, 1.33, 0.55); kitchen.add(jar);
  const egg = box(0.36, 0.14, 0.26, '#ffe9b8', 0.05); egg.position.set(-1.35, 1.25, 0.6); kitchen.add(egg);
}
// 书桌 + 台灯 + 汤碗 (46岁)
const desk = new THREE.Group(); home.add(desk);
const soup = new THREE.Group(); scene.add(soup);
let steam;
{
  const top = box(2.6, 0.12, 1.0, '#f6e3c8', 0.04); top.position.set(-0.3, 1.3, 0.95); desk.add(top);
  const front = box(2.5, 1.2, 0.08, '#c9b3f0', 0.03); front.position.set(-0.3, 0.65, 1.42); desk.add(front);
  for (let i = 0; i < 5; i++) { const b = box(0.62, 0.12, 0.44, ['#7fb6ec', '#ff8fb1', '#ffd34d', '#89cfa6', '#bba3ea'][i], 0.03); b.position.set(-1.15, 1.42 + i * 0.12, 0.8); b.rotation.y = 0.1 * (i % 2 ? 1 : -1); desk.add(b); }
  const paper = box(0.6, 0.02, 0.45, '#ffffff', 0.01); paper.position.set(-0.3, 1.37, 1.05); desk.add(paper);
  const base = box(0.3, 0.06, 0.3, '#ff8fb1', 0.03); base.position.set(0.65, 1.39, 0.7); desk.add(base);
  const arm = box(0.05, 0.7, 0.05, '#ff8fb1', 0.02); arm.position.set(0.65, 1.75, 0.7); desk.add(arm);
  const shade = mesh(new THREE.ConeGeometry(0.28, 0.3, 20, 1, true), std('#ffe28a', { emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0.9, side: THREE.DoubleSide }));
  shade.position.set(0.55, 2.12, 0.8); shade.rotation.z = 0.35; desk.add(shade);
  const bowl = mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.15, 24), std('#ffffff')); soup.add(bowl);
  const broth = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24), std('#f6c06a')); broth.position.y = 0.065; soup.add(broth);
  steam = makeSparkles(16, [0.35, 0.8, 0.35], '#ffffff', 0.55, 3, 0.45); steam.position.set(0, 0.08, 0); soup.add(steam);
}
// 婴儿床 (28岁)
const crib = new THREE.Group(); home.add(crib);
{
  const c = '#fff4f8';
  const bed = box(1.7, 0.3, 0.9, '#ffc2d6', 0.06); bed.position.set(0, 0.75, 0); crib.add(bed);
  for (const sz of [-1, 1]) { const rail = box(1.8, 0.08, 0.08, c, 0.03); rail.position.set(0, 1.5, sz * 0.48); crib.add(rail);
    for (let i = 0; i < 9; i++) { const b = box(0.06, 0.8, 0.06, c, 0.02); b.position.set(-0.8 + i * 0.2, 1.1, sz * 0.48); crib.add(b); } }
  for (const sx of [-1, 1]) { const end = box(0.1, 1.6, 1.0, c, 0.04); end.position.set(sx * 0.9, 0.8, 0); crib.add(end); }
  const mob = new THREE.Group(); mob.position.set(0, 2.4, 0); crib.add(mob); crib.userData.mob = mob;
  for (let i = 0; i < 4; i++) { const s = mesh(new THREE.OctahedronGeometry(0.1), std(['#ffd34d', '#7fb6ec', '#ff8fb1', '#89cfa6'][i])); s.position.set(0.35 * Math.cos(i * 1.57), -0.3, 0.35 * Math.sin(i * 1.57)); mob.add(s); }
  crib.position.set(-1.6, 0, -1.7);
}

// ------------------------------------------------------------------ 户外
const outdoor = new THREE.Group(); scene.add(outdoor);
const ground = mesh(new THREE.PlaneGeometry(80, 80), std('#8fd37a'), false, true); ground.rotation.x = -Math.PI / 2; outdoor.add(ground);
{
  const winTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,70,140,0.35)';
    for (let y = 16; y < h - 10; y += 40) for (let x = 14; x < w - 10; x += 36) g.fillRect(x, y, 20, 26); });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const r = rng(77), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9f7a'];
  for (let i = 0; i < 16; i++) {
    const h = 3 + r() * 5, w = 1.6 + r() * 1.2;
    const b = mesh(new THREE.BoxGeometry(w, h, 1.6), std(cols[i % 6], { map: winTex }));
    b.position.set(-16 + i * 2.2, h / 2, -12 - r() * 3); outdoor.add(b);
  }
}
// 车站 (50岁)
const station = new THREE.Group(); outdoor.add(station);
const train = new THREE.Group(); station.add(train);
const girlTrain = makePerson(); train.add(girlTrain.root);
{
  const plat = box(16, 0.5, 2.8, '#d9cfe8', 0.04); plat.position.set(0, 0.25, 1.4); station.add(plat);
  const edge = box(16, 0.04, 0.3, '#ffd34d', 0.01); edge.position.set(0, 0.52, 0.15); station.add(edge);
  for (const z of [-0.8, -1.8]) { const rail = box(30, 0.08, 0.1, '#8a8aa8', 0.02); rail.position.set(0, 0.04, z); station.add(rail); }
  const sign = canvasTex(256, 96, (g) => { g.fillStyle = '#3f7fc8'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff'; g.font = `52px ${FONT}`; g.textAlign = 'center'; g.fillText('家乡站', 128, 66); });
  const pole = box(0.1, 2.6, 0.1, '#8a8aa8', 0.02); pole.position.set(-2.4, 1.8, 2.2); station.add(pole);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(-2.4, 3.1, 2.26); station.add(sg);
  // 火车: 车窗处镂空, 里面站着长大的你
  const wht = std('#fdfcf8'), stripe = std('#3fb0a0'), pinkS = std('#ff8fb1');
  const lower = mesh(new THREE.BoxGeometry(12, 1.7, 1.8), wht); lower.position.set(0, 1.05, 0); train.add(lower);
  const roof = mesh(new THREE.BoxGeometry(12, 0.6, 1.8), wht); roof.position.set(0, 3.55, 0); train.add(roof);
  const s1 = mesh(new THREE.BoxGeometry(12.02, 0.2, 1.82), stripe); s1.position.set(0, 1.6, 0); train.add(s1);
  const s2 = mesh(new THREE.BoxGeometry(12.02, 0.1, 1.82), pinkS); s2.position.set(0, 1.35, 0); train.add(s2);
  for (let i = 0; i <= 8; i++) { const p = mesh(new THREE.BoxGeometry(i % 4 === 0 ? 0.5 : 0.25, 1.36, 1.8), wht); p.position.set(-6 + i * 1.5, 2.57, 0); train.add(p); }
  const inner = mesh(new THREE.BoxGeometry(12, 1.36, 0.1), std('#e9e2f5')); inner.position.set(0, 2.57, -0.82); train.add(inner);
  const nose = mesh(new THREE.SphereGeometry(0.9, 24, 16), wht); nose.scale.set(1.6, 1.4, 1); nose.position.set(6, 1.9, 0); train.add(nose);
  train.position.set(0, 0.06, -1.3);
  girlTrain.root.position.set(-0.75, -0.06, 0.1);
}
// 下雨的上学路 (35岁)
const street = new THREE.Group(); outdoor.add(street);
const umbrella = new THREE.Group(); scene.add(umbrella);
const kid = makeKid(); scene.add(kid.root);
{
  const road = mesh(new THREE.PlaneGeometry(6, 40), std('#8d9ccf'), false, true); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; street.add(road);
  for (let i = 0; i < 6; i++) { const pd = mesh(new THREE.CircleGeometry(0.4 + (i % 3) * 0.2, 24), std('#b8d4ff', { roughness: 0.1, metalness: 0.2 }), false, true);
    pd.rotation.x = -Math.PI / 2; pd.position.set(-2 + (i * 1.7) % 4.5, 0.02, -4 + i * 1.3); street.add(pd); }
  const gateSign = canvasTex(320, 96, (g) => { g.fillStyle = '#e8676f'; g.fillRect(0, 0, 320, 96); g.fillStyle = '#fff'; g.font = `56px ${FONT}`; g.textAlign = 'center'; g.fillText('阳光小学', 160, 68); });
  for (const sx of [-1, 1]) { const p = box(0.5, 3.4, 0.5, '#f6cf78', 0.05); p.position.set(sx * 2.4, 1.7, -5); street.add(p); }
  const beam = box(5.4, 0.8, 0.4, '#e8676f', 0.05); beam.position.set(0, 3.6, -5); street.add(beam);
  const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.75), new THREE.MeshBasicMaterial({ map: gateSign })); gs.position.set(0, 3.6, -4.78); street.add(gs);
  const canopy = mesh(new THREE.ConeGeometry(1.5, 0.55, 12, 1, true), std('#ff6f91', { side: THREE.DoubleSide })); canopy.position.y = 1.75; umbrella.add(canopy);
  const tipU = box(0.06, 0.16, 0.06, '#ffffff', 0.02); tipU.position.y = 2.08; umbrella.add(tipU);
  const poleU = box(0.05, 1.8, 0.05, '#ffffff', 0.02); poleU.position.y = 0.9; umbrella.add(poleU);
  umbrella.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
// 花园 (22岁)
const garden = new THREE.Group(); outdoor.add(garden);
const flowers = [];
{
  const r = rng(31), cols = ['#ff6f91', '#ffd34d', '#ffffff', '#bba3ea', '#ff9f7a', '#7fb6ec'];
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 14, z = -6 + r() * 8; if (Math.abs(x) < 1.4 && z > -1.5) continue;
    const f = new THREE.Group(); f.position.set(x, 0, z); garden.add(f);
    const stem = box(0.05, 0.4, 0.05, '#4f9e5f', 0.01); stem.position.y = 0.2; f.add(stem);
    const head = mesh(new THREE.OctahedronGeometry(0.13 + r() * 0.06), std(cols[i % 6])); head.position.y = 0.44; f.add(head);
    flowers.push(f);
  }
  for (const [x, z, s] of [[-4.2, -4, 1.2], [4.5, -5, 1.4], [-6.5, -8, 1.6], [6.8, -9, 1.5]]) {
    const tr = box(0.4, 1.6 * s, 0.4, '#b98252', 0.05); tr.position.set(x, 0.8 * s, z); garden.add(tr);
    const cn = box(2.0 * s, 1.6 * s, 2.0 * s, '#6cc28a', 0.3); cn.position.set(x, 2.2 * s, z); garden.add(cn);
    const cn2 = box(1.4 * s, 1.0 * s, 1.4 * s, '#8fd8a0', 0.25); cn2.position.set(x + 0.2, 3.1 * s, z + 0.2); garden.add(cn2);
  }
  for (let i = 0; i < 14; i++) { const p = box(0.12, 0.8, 0.12, '#ffffff', 0.03); p.position.set(-6.5 + i, 0.4, -6.5); garden.add(p); }
  const rl = box(14, 0.1, 0.08, '#ffffff', 0.02); rl.position.set(0, 0.6, -6.5); garden.add(rl);
}

const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const mom = makeMom(); scene.add(mom.root);
const girl = makePerson(); scene.add(girl.root);
const teen = makeKid(); scene.add(teen.root);
const baby = makeBaby(); scene.add(baby.root);
const suitcase = new THREE.Group(); scene.add(suitcase);
{ const b = box(0.62, 0.8, 0.3, '#7fb6ec', 0.08); b.position.y = 0.48; suitcase.add(b);
  const st = box(0.64, 0.08, 0.32, '#ff8fb1', 0.02); st.position.y = 0.55; suitcase.add(st);
  for (const sx of [-1, 1]) { const w_ = box(0.1, 0.08, 0.1, '#42263f', 0.03); w_.position.set(sx * 0.22, 0.04, 0); suitcase.add(w_); }
  const hd = box(0.05, 0.4, 0.05, '#8a8aa8', 0.02); hd.position.y = 1.05; suitcase.add(hd);
  suitcase.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparks = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparks);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡, 尾巴朝下指向 (x, y)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; if (size < 4) return;
  const by = y - size * 1.6 + 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.6;
  const bx = clamp(x, w / 2 + 30, W - w / 2 - 30);
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(bx - w / 2 + 6, by - h / 2 + 8, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(bx - w / 2, by - h / 2, w, h, h / 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, by + h / 2 - 2); ctx.lineTo(x, by + h / 2 + 22 * k); ctx.lineTo(x + 14 * k, by + h / 2 - 2); ctx.fill();
  txt(s, bx, by + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function ageAt(i, lt) {
  const name = SCENES[i][1], cur = SCENES[i][2];
  const k = AGE_SCENES.indexOf(name);
  if (k > 0) return lerp(SCENES[IDX[AGE_SCENES[k - 1]]][2], cur, smooth(lt / REWIND));
  if (name === 'why') return lerp(22, 58, smooth((lt - 0.3) / 1.8));
  return cur;
}
function drawHUD(sc, i, lt, dur) {
  const [, name, , , , lines, tag] = sc;
  if (!tag) return;
  const age = Math.round(ageAt(i, lt));
  const x = 34, y = 330;
  txt('妈妈的年龄', x, y, 46, '#fff', INK, 8, 'left');
  txt("M O M ' S   A G E", x, y + 36, 20, '#fff', INK, 4, 'left');
  const rolling = (AGE_SCENES.indexOf(name) > 0 && lt < REWIND) || (name === 'why' && lt < 2.1);
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4)) * (rolling ? 1 + 0.06 * Math.sin(lt * 40) : 1);
  txt(String(age), x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(age)).width;
  txt('岁', x + w + 10, y + 132, 46, '#fff', INK, 8, 'left');
  lines.forEach((l, j) => { if (l) txt(l, x, y + 192 + j * 44, 33, '#fff', INK, 7, 'left'); });
  ctx.font = `30px ${FONT}`; const pw = ctx.measureText(tag).width + 40;
  const s = back(clamp((lt - 0.4) / 0.35));
  if (s > 0) {
    ctx.save(); ctx.translate(x + pw / 2, y + 302); ctx.scale(s, s);
    ctx.fillStyle = name === 'back' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-pw / 2, -24, pw, 48, 24); ctx.fill();
    txt(tag, 0, 1, 30, '#fff'); ctx.restore();
  }
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1010) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.15 - i * 0.18; if (u > 0) txt(l, 540, y0 + i * 82, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 19 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.4) txt(en, 540, y0 + lines.length * 82 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.a22] + 1.2, end = STARTS[IDX.why] + 1.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6) * clamp((end - gt) / 0.8), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 52; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 260 + r() * 160, row = Math.floor(r() * 8), y = row < 4 ? 110 + row * 54 : 1150 + (row - 4) * 64;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}
// 倒带效果: 扫描线 + 偏蓝 + “时间倒流” + 倒转的钟
function drawRewind(k, gt, forward = false) {
  if (k <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(120,150,255,${0.16 * k})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) { const y = ((i * 97 + gt * (forward ? -900 : 900)) % (H + 40) + H + 40) % (H + 40) - 20; ctx.fillRect(0, y, W, 2 + (i % 3)); }
  const band = ((gt * 1400) % (H + 300)) - 150; ctx.globalAlpha = 0.25 * k; ctx.fillRect(0, band, W, 60);
  ctx.globalAlpha = k;
  const cx = W - 170, cy = 330, R = 62;
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, 7); ctx.stroke();
  const a = (forward ? 1 : -1) * gt * 14;
  ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 40 * Math.sin(a), cy - 40 * Math.cos(a)); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 26 * Math.sin(a / 12), cy - 26 * Math.cos(a / 12)); ctx.stroke();
  // ◀◀ / ▶▶ 图标
  ctx.fillStyle = '#ff4d6d';
  for (const dx of [0, 34]) { ctx.beginPath(); const x0 = cx - 60 + dx;
    if (forward) { ctx.moveTo(x0, cy + 86); ctx.lineTo(x0 + 34, cy + 106); ctx.lineTo(x0, cy + 126); }
    else { ctx.moveTo(x0 + 34, cy + 86); ctx.lineTo(x0, cy + 106); ctx.lineTo(x0 + 34, cy + 126); } ctx.fill(); }
  txt(forward ? '时间往前走' : '时间倒流', cx + 52, cy + 106, 32, '#fff', INK, 7, 'center');
  ctx.restore();
}
function drawRain(gt, cover) {
  const r = rng(555);
  ctx.save(); ctx.strokeStyle = 'rgba(235,245,255,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 170; i++) {
    const bx = r() * 1400 - 100, sp = 1700 + r() * 500, off = r() * 2300;
    const y = (off + gt * sp) % 2300 - 150, x = bx - y * 0.12;
    if (cover && Math.hypot((x - cover[0]) / cover[2], (y - cover[1]) / cover[3]) < 1 && y > cover[1] - cover[3] * 0.3) continue;
    if (cover && y > cover[1] && Math.abs(x - cover[0]) < cover[2] * 0.95) continue;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 56); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) { const u = (gt * 1.6 + r()) % 1, x = r() * W, y = 1250 + r() * 600;
    ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, y, 10 + 40 * u, 4 + 12 * u, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const P = new THREE.Vector3(), Q = new THREE.Vector3();

function setup(name, i, lt, dur, gt) {
  home.visible = outdoor.visible = stage.visible = false;
  kitchen.visible = desk.visible = crib.visible = false;
  station.visible = street.visible = garden.visible = false;
  [mom.root, girl.root, teen.root, baby.root, kid.root, umbrella, soup, suitcase].forEach(o => o.visible = false);
  hearts.forEach(h => h.visible = false);
  mom.root.position.set(0, 0, 0); mom.root.rotation.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  lamp.intensity = 0; moon.intensity = 0; glassMat.map = dayWin; scene.fog = null;
  setSky('#79b6f0', '#cfe6fb');
  const age = ageAt(i, lt);
  const momO = (o = {}) => mom.update(gt, { age, ...outfitFor(age), ...o });
  // 挂钟: 倒带时指针飞快倒转
  const rw = AGE_SCENES.indexOf(name) > 0 && lt < REWIND;
  const night = n => { hemi.intensity = 0.8; hemi.color.set('#b9b2ff'); hemi.groundColor.set('#6a4a8a'); sun.intensity = 0.25; sun.color.set('#9fb4ff'); glassMat.map = nightWin; moon.intensity = 2.5 * n; };
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.6, 0];
  switch (name) {
    case 'title': {
      home.visible = true; setClock(10, 10 + gt * 4);
      mom.root.position.set(0.4, 0, 0.2); mom.root.rotation.y = -0.15;
      momO({ headYaw: 0.35 + 0.1 * Math.sin(lt), look: 0.6 });
      camPos = [0, 2.0, 14]; camTgt = [0, 2.6, 0];
      break;
    }
    case 'a58': {      // 往你的包里塞吃的
      home.visible = kitchen.visible = true; setClock(7, 30 + lt * 3);
      mom.root.position.set(0.1, 0, -0.2);
      momO({ pose: 'pack', headPitch: 0.25, look: 0.2, eyes: lt > 2.6 ? 'smile' : 'normal' });
      bagItems.forEach((it, j) => {   // 东西一件一件飞进包里
        const u = clamp((lt - 0.3 - j * 0.5) / 0.6), bag = j % 3;
        const x0 = -1.3 + j * 0.5, x1 = -0.95 + bag * 0.95;
        it.position.set(lerp(x0, x1, u), 1.32 + Math.sin(Math.PI * u) * 0.7 - (u >= 1 ? 0.2 : 0), lerp(0.55, 0.75, u));
        it.rotation.set(u * 3, u * 2, 0); it.visible = u < 1 || lt < 3.6;
      });
      ['腊肠', '辣椒酱', '土鸡蛋'].forEach((s, j) => L(() => { const [x, y] = projW([-0.95 + j * 0.95, 2.05, 0.75]); pill(s, x, y, 34, ['#ff8fb1', '#e8676f', '#f2b84c'][j], '#fff', lt - 0.8 - j * 0.45); }));
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('再带点，路上吃！', x, y, 40, lt - 2.3); });
      camPos = [0.0, 2.8, 12]; camTgt = [-0.3, 1.8, 0];
      break;
    }
    case 'a50': {      // 车站送别
      outdoor.visible = station.visible = true; setSky('#7fb8f2', '#ffd9e6');
      const tx = 0.9 + 1.9 * Math.max(0, lt - 1.5) ** 2;
      train.position.x = tx; train.visible = true;
      girlTrain.update(gt, { wave: true, headYaw: 0.2, tear: lt > 2 ? lt * 0.5 : 0 });
      const follow = smooth((lt - 1.6) / 2.2);
      mom.root.position.set(-0.9 + 1.3 * follow, 0.5, 1.3); mom.root.rotation.y = 0.15 - 0.3 * follow;
      momO({ pose: 'wave', walk: follow > 0 && follow < 1 ? 1 : 0, headYaw: 0.2 + 0.3 * follow, tear: lt > 2.6 ? (lt - 2.6) * 0.6 : 0 });
      L(() => { const [x, y] = proj(girlTrain.root, [0, 3.4, 0]); if (lt < 2.3) bubble('妈，回去吧！', x, y, 38, lt - 0.6); });
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('到了给妈打电话！', x + 60, y, 40, lt - 2.2); });
      camPos = [-0.6, 2.9, 16]; camTgt = [0.4, 2.3, 0];
      break;
    }
    case 'a46': {      // 半夜端汤
      home.visible = desk.visible = true; night(1);
      lamp.intensity = 6; lamp.position.set(0.5, 2.0, 1.0);
      if (rw) setClock(12, -lt / REWIND * 600); else setClock(0, (lt - REWIND) * 2);
      teen.root.position.set(-0.3, 0.12, 0.35); teen.root.scale.setScalar(1.05);
      const up = lt > 2.9;
      teen.update(gt, { top: '#ffffff', bottom: '#3d5aa8', pack: false, sit: true, write: !up, headPitch: up ? -0.1 : 0.35, headYaw: up ? 0.5 : 0, happy: up });
      const wk = smooth((lt - 0.4) / 1.6);
      mom.root.position.set(lerp(3.0, 1.3, wk), 0, lerp(0.9, 0.7, wk)); mom.root.rotation.y = lerp(-1.2, -0.5, wk);
      const placed = lt > 2.3;
      momO({ pose: placed ? '' : 'bowl', walk: wk > 0 && wk < 1 ? 1 : 0, headYaw: -0.2, headPitch: 0.15, eyes: placed ? 'smile' : 'normal' });
      soup.visible = true;
      if (placed) soup.position.set(0.15, 1.44, 1.05);
      else { mom.root.updateMatrixWorld(true); mom.hands[0].getWorldPosition(P); mom.hands[1].getWorldPosition(Q); soup.position.copy(P.add(Q).multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.12, 0)); }
      steam.material.uniforms.uTime.value = gt;
      L(() => { const [x, y] = projW([0.55, 4.95, -3.3]); pop('12:00', x, y + 120, 52, LAV, lt - REWIND); });
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('趁热喝，别熬太晚', x, y, 38, lt - 2.4); });
      camPos = [0.2, 3.0, 13.5]; camTgt = [0.0, 1.9, 0];
      break;
    }
    case 'a35': {      // 雨天打伞
      outdoor.visible = street.visible = true; setSky('#7d9fdc', '#c7d6f5');
      hemi.color.set('#e4ecff'); hemi.intensity = 1.35; sun.intensity = 1.2; sun.color.set('#dfe8ff');
      const z = lerp(-1.2, 0.6, lt / dur);
      kid.root.position.set(-0.75, 0, z); kid.update(gt, { hood: true, walk: 1, headYaw: 0.35, look: 0.5, happy: lt > 2.2 });
      mom.root.position.set(0.5, 0, z); mom.root.rotation.y = -0.12;
      momO({ pose: 'umbrella', walk: 1, wet: lt > 0.6, headYaw: -0.45, headPitch: 0.15, eyes: lt > 2.4 ? 'smile' : 'normal' });
      mom.root.updateMatrixWorld(true); mom.hands[0].getWorldPosition(P);
      umbrella.visible = true; umbrella.position.copy(P).add(new THREE.Vector3(0, -0.05, 0)); umbrella.rotation.set(0.05, 0, 0.26);
      umbrella.updateMatrixWorld(true);
      L(() => { const [x, y] = proj(mom.root, [0.7, 2.0, 0]); pill('湿透了', x + 40, y, 36, SKY, '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(kid.root, [0, 2.9, 0]); pill('一滴没淋到', x - 20, y - 300, 36, PINK, '#fff', lt - 1.8); });
      L(() => { const [x, y] = proj(mom.headG, [0, 1.1, 0]); bubble('妈不冷', x + 120, y + 40, 38, lt - 2.6); });
      camPos = [0.4, 2.6, 14.5]; camTgt = [-0.5, 2.1, z];
      break;
    }
    case 'a28': {      // 凌晨三点哄睡
      home.visible = crib.visible = true; night(1); lamp.intensity = 5; lamp.position.set(1.4, 2.6, 1.8);
      crib.userData.mob.rotation.y = gt * 0.8;
      if (rw) setClock(3, -lt / REWIND * 600); else setClock(3, (lt - REWIND) * 2);
      const sway = Math.sin(lt * 2.2);
      mom.root.position.set(0.35 + 0.08 * sway, 0, 0.3); mom.root.rotation.set(0, -0.15, 0.04 * sway);
      momO({ pose: 'cradle', headPitch: 0.35, headTilt: 0.12 * sway, headYaw: -0.1, eyes: lt > 2.6 ? 'smile' : 'tired', look: -0.3 });
      mom.root.updateMatrixWorld(true); mom.hands[0].getWorldPosition(P); mom.hands[1].getWorldPosition(Q);
      baby.root.position.copy(P.add(Q).multiplyScalar(0.5)).add(new THREE.Vector3(0.05, 0.16, 0.05)); baby.root.rotation.set(0, 0, 0.06 * sway); baby.update(gt);
      L(() => { const [x, y] = projW([0.55, 4.95, -3.3]); pop('凌晨3:00', x, y + 120, 52, LAV, lt - REWIND); });
      L(() => { for (let k = 0; k < 4; k++) { const u = ((lt - 1 + k * 0.6) % 2.4) / 2.4; if (lt < 1 + k * 0.6) continue;
        const [x, y] = proj(baby.root, [0, 0.4, 0]); ctx.globalAlpha = Math.sin(Math.PI * u); txt('♪', x + 80 + 40 * Math.sin(u * 6 + k), y - 40 - u * 320, 64, ['#ffe14a', '#ffb3cf', '#a9e4ff', '#ffffff'][k], INK, 6); ctx.globalAlpha = 1; } });
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('宝宝乖，妈妈在', x, y, 38, lt - 2.2); });
      camPos = [0.0, 2.6, 12]; camTgt = [-0.3, 2.0, 0];
      break;
    }
    case 'a22': {      // 她还是个女孩
      outdoor.visible = garden.visible = true; setSky('#6fb4f5', '#ffe0ec');
      ground.material.color.set('#8fd37a'); hemi.color.set('#fff4f0'); hemi.intensity = 1.6;
      flowers.forEach((f, j) => { f.rotation.z = 0.12 * Math.sin(gt * 2 + j); });
      const spin = smooth((lt - 1.6) / 1.2) * Math.PI * 2;
      mom.root.position.set(0.3, 0.08 * Math.abs(Math.sin(lt * 3)), 0); mom.root.rotation.y = 0.25 * Math.sin(lt * 1.4) + spin;
      momO({ pose: lt > 1.2 ? 'dance' : '', blow: true, eyes: lt > 0.9 ? 'smile' : 'normal', mouth: lt > 1.2 ? 'grin' : 'smile', headTilt: 0.12 * Math.sin(lt * 2) });
      [['爱穿裙子', 1.3, 4.0], ['想去看海', 1.8, 3.3], ['怕打雷', 1.6, 2.5], ['爱吃糖', -1.1, 1.2]].forEach(([s, x, y], j) =>
        L(() => { const [px, py] = projW([x + 0.3, y, 0]); pill(s, px, py, 38, ['#ff8fb1', '#7fb6ec', '#bba3ea', '#f6a85a'][j], '#fff', lt - 1.0 - j * 0.45); }));
      camPos = [0.2, 2.2, 10.5 - 1.2 * lt / dur]; camTgt = [0.3, 1.9, 0];
      break;
    }
    case 'why': {      // 时间重新往前走 + 算一算
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      mom.root.position.set(-0.75, 0, 0); mom.root.rotation.y = 0.25 + 0.1 * Math.sin(lt);
      momO({ headYaw: 0.25, look: 0.5, eyes: lt > 4.3 ? 'smile' : 'normal', tear: lt > 4.3 ? (lt - 4.3) * 0.6 : 0 });
      [['一年回家 2 次', '#ffffff', INK], ['每次住 5 天', '#ffffff', INK], ['往后 30 年', '#ffffff', INK], ['加起来 ≈ 300 天', PINK, '#fff']]
        .forEach(([s, bg, fg], j) => L(() => pill(s, 790, 720 + j * 110, 42, bg, fg, lt - 2.0 - j * 0.55)));
      L(() => pop('不到一年', 790, 1200, 84, '#ff3d6e', lt - 4.3));
      camPos = [0.2, 2.3, 11.5]; camTgt = [0.2, 1.7, 0];
      break;
    }
    case 'back': {     // 回家, 拥抱
      home.visible = true; setClock(5, 40 + lt * 2);
      hemi.color.set('#ffe6d6'); sun.color.set('#ffd2a8');
      const walkIn = smooth((lt - 0.2) / 1.6), meet = smooth((lt - 2.2) / 0.7), hug = smooth((lt - 2.7) / 0.6);
      const turn = smooth((lt - 1.2) / 0.5);
      mom.root.position.set(lerp(-0.9, -0.55, meet), 0, 0.2); mom.root.rotation.y = lerp(-0.7, 0.85, turn);
      const shocked = lt > 1.3 && lt < 2.3;
      momO({ pose: lt > 2.2 ? 'hug' : '', hugK: hug, eyes: shocked ? 'shock' : lt > 2.3 ? 'smile' : 'normal', mouth: shocked ? 'open' : lt > 2.3 ? 'grin' : 'smile',
        headYaw: lerp(-0.4, 0, turn), tear: lt > 2.5 ? (lt - 2.5) * 0.7 : 0, walk: meet > 0 && meet < 1 ? 1 : 0 });
      girl.root.position.set(lerp(3.4, lerp(1.25, 0.6, meet), walkIn), 0, 0.35); girl.root.rotation.y = lerp(-1.3, -0.85, walkIn);
      girl.update(gt, { walk: walkIn < 1 || (meet > 0 && meet < 1), carry: lt < 2.2, hug, happy: lt > 2.3, tear: lt > 2.6 ? (lt - 2.6) * 0.7 : 0, headYaw: -0.1 });
      suitcase.visible = true;
      if (lt < 2.2) { girl.root.updateMatrixWorld(true); girl.hands[1].getWorldPosition(P); suitcase.position.set(P.x + 0.1, 0, P.z + 0.15); }
      suitcase.rotation.y = -0.4;
      hearts.forEach((h, j) => { if (lt < 2.9) return; h.visible = true; const u = ((lt - 2.9) * 0.4 + j / 16) % 1;
        h.position.set(0.1 + Math.sin(j * 2.1) * 1.8 + 0.2 * Math.sin(lt * 2 + j), 1.2 + u * 3.8, 0.4 + Math.cos(j) * 0.5); h.scale.setScalar(0.38 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); if (lt < 2.8) bubble('妈，我回来了', x, y, 40, lt - 1.0, '#ffe1ec'); });
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('回来就好，回来就好', x, y, 40, lt - 3.3); });
      camPos = [-0.2, 2.6, 12.5]; camTgt = [-0.5, 2.0, 0];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      mom.root.position.set(-0.55, 0, 0); mom.root.rotation.y = 0.2;
      momO({ eyes: 'smile', headTilt: -0.1, headYaw: 0.2 });
      girl.root.position.set(0.6, 0, 0.1); girl.root.rotation.y = -0.2;
      girl.update(gt, { happy: true, headTilt: 0.15, headYaw: -0.3 });
      hearts.forEach((h, j) => { h.visible = true; const u = (lt * 0.35 + j / 16) % 1;
        h.position.set(Math.sin(j * 2.1) * 2.2, 0.5 + u * 4.5, -0.5 + Math.cos(j) * 0.6); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.6, 11]; camTgt = [0, 2.6, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  camera.fov = 30;
  const { camPos, camTgt } = setup(name, i, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.06 * (lt / dur) - 0.12 * (1 - back(lt / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  // 背景粒子: 倒带时花瓣往上飘
  const rw = AGE_SCENES.indexOf(name) > 0 && lt < REWIND;
  sparks.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  petals.material.uniforms.uRise.value = rw ? 1.6 : -0.35;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'a35') { const c = new THREE.Vector3(0, 2.0, 0); umbrella.localToWorld(c); c.project(camera);
    drawRain(gt, [(c.x + 1) / 2 * W, (1 - c.y) / 2 * H, 270, 110]); }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 420); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如妈妈的时间', 0, -58, 76, INK); txt('可以倒流', 0, 52, 92, CORAL); ctx.restore();
    txt('会发生什么？', 540, 650, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('她把最好的年纪给了你', 540, 470, 70, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.6);
    txt('这一次，换你陪她慢慢变老', 540, 600, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.5);
    txt('今天给妈妈打个电话吧', 520, 1560, 58, '#a2285e', '#ffffff', 10);
    const hs = 1 + 0.12 * Math.sin(lt * 6);
    ctx.drawImage(heartTex.userData.canvas, 840 - 36 * hs, 1560 - 36 * hs, 72 * hs, 72 * hs);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, i, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (rw) drawRewind(1 - smooth(lt / REWIND), gt);
  if (name === 'why' && lt > 0.2 && lt < 2.3) drawRewind(Math.min(smooth((lt - 0.2) / 0.3), 1 - smooth((lt - 1.9) / 0.4)), gt, true);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
