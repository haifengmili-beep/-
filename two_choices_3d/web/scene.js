// 《小狗这辈子最重要的两次选择》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 分镜见 ../STORYBOARD.md
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeDog, makePerson, makePasserby } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 第几天(起), 第几天(止), 字幕, 英文, 眼睛, 选择进度, 红标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.2, 'born', 0, 0, '刚出生的小狗\n看不见，也听不清', 'A newborn puppy can\'t see, and can barely hear.', '还没睁开', '0 / 2', '刚出生'],
  [3.6, 'choice1', 0, 0, '第一次选择：往哪边爬？\n一边凉凉的，一边暖暖的', 'Choice #1: which way to crawl? One side is cold, the other is warm.', '还没睁开', '0 / 2', '重要选择 ①'],
  [3.2, 'mom', 0, 0, '它选了温暖\n那是它认识这个世界的第一样东西', 'It chose warmth: the very first thing it knew about the world.', '还没睁开', '1 / 2', '找到妈妈 ✓'],
  [3.4, 'grow', 14, 56, '第2周，睁开了眼睛\n第8周，会跑会玩会摇尾巴', 'Week 2: eyes open. Week 8: running, playing, wagging.', '睁开啦', '1 / 2', '长大中'],
  [3.2, 'leave', 56, 56, '8周大，该去找自己的家了\n妈妈轻轻推了它一下', 'At 8 weeks, it is time to find a home. Mom gives it a gentle nudge.', '睁开啦', '1 / 2', '出发'],
  [3.4, 'adopt', 57, 57, '第二次选择：领养日\n好多人，好多手', 'Choice #2: adoption day. So many people, so many hands.', '睁开啦', '1 / 2', '重要选择 ②'],
  [3.4, 'kneel', 57, 57, '只有她，蹲了下来\n把手放低，安静地等', 'Only she knelt down, lowered her hand, and waited quietly.', '睁开啦', '1 / 2', '重要选择 ②'],
  [4.2, 'choice2', 57, 57, '它闭上眼睛，闻了闻\n和出生那天一样——是温暖', 'It closed its eyes and sniffed. Just like the day it was born: warmth.', '闭上了', '1 / 2', '重要选择 ②'],
  [4.0, 'chosen', 57, 57, '不是你选了它\n是它选了你', 'You didn\'t choose it. It chose you.', '睁开啦', '2 / 2', '选中了你 ✓'],
  [4.0, 'why', 0, 0, '小狗走向你\n是它自己做的决定', 'When a puppy walks to you, that is its own decision.', '', '', ''],
  [4.0, 'home', -1, -1, '它从出生那天起，就在找温暖\n现在，它找到了', 'Since the day it was born, it has been looking for warmth. Now it has found it.', '睡着了', '2 / 2', '到家第 1 天'],
  [3.4, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '是它选了你', '我家狗也是自己走过来的', '蹲下来那一下好戳', '被小狗选中的人好幸运', '和出生那天一样暖',
  '妈妈推它那一下哭了', '好治愈', '养狗的都懂', '+1', '眼泪不争气', '原来要蹲下来', '它闭眼那一下', '谢谢你选了我', 'awsl'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#f08a2c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb070', 0, 9, 1.4); lampLight.position.set(-2.9, 2.2, -2.2); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 (狗妈妈的家 / 结尾的新家): 白天 + 夜晚两套窗景
const room = new THREE.Group(); scene.add(room);
let curtains = [], backWall, sideWalls = [], glass, door;
const skyDay = canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#f7a58a', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
});
const skyNight = canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b2f74'); gr.addColorStop(1, '#7a5fb8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(5); g.fillStyle = '#fff6c8';
  for (let i = 0; i < 40; i++) { const s = 2 + r() * 4; g.fillRect(r() * w, r() * h * 0.6, s, s); }
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(380, 90, 46, 0, 7); g.fill();                         // 月亮
  g.fillStyle = '#2b2f74'; g.beginPath(); g.arc(400, 78, 40, 0, 7); g.fill();
  const cols = ['#7b5aa6', '#5a62a8', '#8b5c9e', '#6a6fb8', '#7d5a96'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = r() < 0.55 ? '#ffd98a' : 'rgba(255,255,255,0.15)'; g.fillRect(wx, wy, 7, 12); } }
});
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
  const floor = mesh(new THREE.PlaneGeometry(22, 22), std('#ffffff', { map: plank, roughness: 0.45 }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  backWall = mesh(new THREE.PlaneGeometry(22, 10), std('#f2a7c3'), false, true); backWall.position.set(0, 5, -3.4); room.add(backWall);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); w_.rotation.y = -sx * Math.PI / 2; w_.position.set(sx * 5.2, 5, 3.6); room.add(w_); sideWalls.push(w_); }
  glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyDay })); glass.position.set(0.9, 3.4, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0.9, 4.4], [2.9, 0.16, 0.9, 2.4], [0.16, 2.1, -0.5, 3.4], [0.16, 2.1, 2.3, 3.4], [0.1, 1.9, 0.9, 3.4]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.85, 2.65]) { const c = box(0.5, 2.6, 0.08, '#fff1a8', 0.04); c.position.set(x, 3.3, -3.25); room.add(c); curtains.push(c); }
  // 门 (第 6 段: 门外的阳光)
  door = new THREE.Group(); door.position.set(-2.6, 0, -3.36); room.add(door);
  const light_ = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshBasicMaterial({ color: '#fff4d6' })); light_.position.set(0, 1.15, 0.01); door.add(light_);
  for (const [w, h, x, y] of [[1.6, 0.16, 0, 2.38], [0.16, 2.4, -0.73, 1.2], [0.16, 2.4, 0.73, 1.2]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, 0.04); door.add(f); }
  const panel = box(1.2, 2.25, 0.08, '#f6cf78', 0.03); panel.position.set(0.62, 1.13, 0.55); panel.rotation.y = -1.25; door.add(panel);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.2), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.35, depthWrite: false }));
  beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.012, 1.6); door.add(beam);
  // 台灯
  const lamp = new THREE.Group(); lamp.position.set(-3.3, 0, -2.6); room.add(lamp);
  const tbl = box(1.0, 1.1, 0.8, '#c98b5e', 0.05); tbl.position.y = 0.55; lamp.add(tbl);
  const stem = box(0.1, 0.7, 0.1, '#ffffff', 0.03); stem.position.y = 1.45; lamp.add(stem);
  const shade = mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 8), std('#ffe6a8', { emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0.6 })); shade.position.y = 1.95; lamp.add(shade);
  const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.4); room.add(rug);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.7, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.58 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
// 狗窝 (藤编圆窝 + 粉垫子 + 格子小毯子)
const BX = 0.2, BZ = -0.6, CUSH = 0.2;
const basket = new THREE.Group(); basket.position.set(BX, 0, BZ); room.add(basket);
{
  const rim = mesh(new THREE.TorusGeometry(1.62, 0.22, 10, 40), std('#e2a86a', { roughness: 0.9 })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.24; basket.add(rim);
  const wall = mesh(new THREE.CylinderGeometry(1.7, 1.66, 0.28, 40, 1, true), std('#d39558', { side: THREE.DoubleSide })); wall.position.y = 0.12; basket.add(wall);
  const cush = mesh(new THREE.CylinderGeometry(1.5, 1.5, CUSH, 40), std('#f7b6c8'), false, true); cush.position.y = CUSH / 2; basket.add(cush);
  const check = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,143,176,0.45)';
    for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); } });
  const blanket = mesh(new THREE.BoxGeometry(1.5, 0.04, 1.1), std('#ffffff', { map: check }), false, true); blanket.position.set(-0.55, CUSH + 0.02, 0.3); blanket.rotation.y = 0.3; basket.add(blanket);
}
// 新家的小狗床 (结尾)
const ball = mesh(new THREE.SphereGeometry(0.14, 24, 16), std('#5fb0ff', { roughness: 0.4 })); room.add(ball);

// ------------------------------------------------------------------ 户外: 领养日公园
const park = new THREE.Group(); scene.add(park);
const clouds = [], flags = [];
{
  const grass = mesh(new THREE.PlaneGeometry(120, 120), std('#86cf5e'), false, true); grass.rotation.x = -Math.PI / 2; park.add(grass);
  const path_ = mesh(new THREE.PlaneGeometry(40, 1.8), std('#f6d79a'), false, true); path_.rotation.x = -Math.PI / 2; path_.position.set(0, 0.01, 1.3); park.add(path_);
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea', '#ff9f7a'];
  for (let i = 0; i < 9; i++) {
    const x = -14 + i * 3.6, z = -14 - (i % 2) * 3, h = 2.5 + (i * 37 % 5) * 0.6;
    const hb = box(2.6, h, 2.4, cols[i % 5], 0.1); hb.position.set(x, h / 2, z); park.add(hb);
    const rf = mesh(new THREE.ConeGeometry(2.0, 1.3, 4), std(['#e8588a', '#8464c4', '#468cd6'][i % 3])); rf.rotation.y = Math.PI / 4; rf.position.set(x, h + 0.65, z); park.add(rf);
    for (let k = 0; k < 2; k++) { const w_ = box(0.5, 0.6, 0.05, '#ffffff', 0.04); w_.position.set(x - 0.6 + k * 1.2, h * 0.6, z + 1.22); park.add(w_); }
  }
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = box(1.6 - k * 0.3, 0.8 - k * 0.1, 0.9, '#ffffff', 0.35); b.position.set(k * 0.9 - 0.9, (k === 1) * 0.3, 0); c.add(b); }
    c.position.set(-10 + i * 6, 7.5 + (i % 2) * 1.5, -12); park.add(c); clouds.push(c);
  }
  for (let i = 0; i < 30; i++) {
    const r = rng(40 + i), f = mesh(new THREE.SphereGeometry(0.08, 10, 8), std(['#ff7aa8', '#ffe14a', '#ffffff', '#b28cff'][i % 4]));
    f.position.set((r() - 0.5) * 12, 0.07, -1 - r() * 7); park.add(f);
  }
  // 彩旗串
  for (const sx of [-1, 1]) { const p = box(0.12, 3.6, 0.12, '#ffffff', 0.03); p.position.set(sx * 3.2, 1.8, -2.6); park.add(p); }
  const fc = ['#ff7aa8', '#ffd34d', '#7fd0ff', '#b28cff', '#ff9f7a'];
  for (let i = 0; i < 13; i++) {
    const x = -3.0 + i * 0.5, y = 3.4 - 0.5 * Math.sin(Math.PI * i / 12);
    const f = mesh(new THREE.ConeGeometry(0.18, 0.38, 3), std(fc[i % 5], { side: THREE.DoubleSide })); f.rotation.z = Math.PI; f.position.set(x, y - 0.2, -2.6); park.add(f); flags.push(f);
  }
  // 领养日牌子
  const signTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f08a2c'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#42263f'; g.font = `96px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('领养日', w / 2, 112);
    g.font = `40px ${FONT}`; g.fillStyle = '#e8588a'; g.fillText('给它一个家', w / 2, 200);
  });
  const sign = new THREE.Group(); sign.position.set(-1.9, 0, -1.6); sign.rotation.y = 0.35; park.add(sign);
  const post = box(0.12, 1.6, 0.12, '#b07650', 0.03); post.position.y = 0.8; sign.add(post);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: signTex })); board.position.set(0, 1.75, 0.07); sign.add(board);
  const bb = box(1.5, 0.8, 0.1, '#f08a2c', 0.03); bb.position.set(0, 1.75, 0); sign.add(bb);
  // 野餐垫
  const check = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,122,168,0.55)';
    for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); } });
  const mat = mesh(new THREE.BoxGeometry(1.8, 0.03, 1.4), std('#ffffff', { map: check }), false, true); mat.position.set(0, 0.015, -0.3); park.add(mat);
}

// ------------------------------------------------------------------ 舞台 / 角色
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const pup = makeDog(); scene.add(pup.root);                                                     // 主角
const mom = makeDog({ bow: false }); scene.add(mom.root);                                       // 狗妈妈 (同色, 没有蝴蝶结)
const sib1 = makeDog({ bow: false, tag: false, fur: '#f3d9a6', stripe: false }); scene.add(sib1.root);   // 奶油色兄弟
const sib2 = makeDog({ bow: false, tag: false, fur: '#b8774a' }); scene.add(sib2.root);                  // 棕色姐妹
const girl = makePerson(); scene.add(girl.root);
const crowd = [['#5b6fa8', '#9cc6f0', '#ffffff'], ['#3d3d55', '#f4a261', '#e85d75'], ['#8f6fbf', '#ffd166', '#ffffff'], ['#e07a5f', '#f2a7c3', '#3d3d55']]
  .map((c, i) => { const p = makePasserby(...c, i * 1.7); scene.add(p.root); return p; });
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(55, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 说话气泡 (带小尾巴)
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.3)); y += 5 * Math.sin(age * 4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.moveTo(x - 14, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 26); ctx.lineTo(x + 14, y + h / 2 - 2);
  ctx.fill(); ctx.stroke(); ctx.fillRect(x - 13, y + h / 2 - 8, 26, 8);
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// 新生小狗的“世界”: 一片黑, 只有一团跟着心跳的暖光 (主观镜头). memory=true 时偏暖褐色 (闪回)
function povDark(gt, lt, memory = false) {
  const beat = Math.pow(Math.max(0, Math.sin(gt * Math.PI * 2.2)), 8);
  ctx.fillStyle = memory ? '#1e130e' : '#0d0810'; ctx.fillRect(0, 0, W, H);
  const cx = 700 + 30 * Math.sin(lt * 0.8), cy = 900, r = 330 + 60 * beat + 40 * Math.sin(lt * 1.3);
  const gr = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
  gr.addColorStop(0, `rgba(255,190,110,${0.85 + 0.15 * beat})`); gr.addColorStop(0.45, 'rgba(255,130,80,0.45)'); gr.addColorStop(1, 'rgba(255,100,80,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(540, 960, 300, 540, 960, 1100);   // 暗角
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.35 + 0.65 * beat; txt('咚', cx + 260, cy - 240, 64 + 20 * beat, '#ffd7a8'); ctx.globalAlpha = 1;
  if (memory) {   // 胶片颗粒 + 边框 = 回忆
    const r_ = rng((gt * 30) | 0); ctx.fillStyle = 'rgba(255,230,200,0.08)';
    for (let i = 0; i < 160; i++) ctx.fillRect(r_() * W, r_() * H, 3, 3);
    ctx.strokeStyle = 'rgba(255,220,180,0.5)'; ctx.lineWidth = 14; ctx.strokeRect(40, 40, W - 80, H - 80);
  }
}
// 热浪 (暖) / 冷气 (凉) — 只是可视化效果
function heatWaves(x, y, lt, n = 3, col = 'rgba(255,140,60,0.85)') {
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const ox = x + (k - (n - 1) / 2) * 46, ph = (lt * 0.9 + k * 0.33) % 1, yy = y - ph * 150;
    ctx.globalAlpha = Math.sin(Math.PI * ph); ctx.beginPath();
    for (let j = 0; j <= 12; j++) { const py = yy - j * 9, px = ox + 10 * Math.sin(j * 0.9 + lt * 6 + k); j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function coldAir(x, y, lt) {
  ctx.strokeStyle = 'rgba(120,190,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const ph = (lt * 0.5 + k * 0.2) % 1, px = x + 40 * Math.sin(k * 2.3) + 18 * Math.sin(lt * 2 + k), py = y - 40 + k * 26 + ph * 40, s = 14;
    ctx.globalAlpha = Math.sin(Math.PI * ph);
    for (let a = 0; a < 3; a++) { const an = a * Math.PI / 3 + lt; ctx.beginPath(); ctx.moveTo(px - s * Math.cos(an), py - s * Math.sin(an)); ctx.lineTo(px + s * Math.cos(an), py + s * Math.sin(an)); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}

function drawHUD(sc, lt, dur) {
  const [, name, d0, d1, , , eye, choice, badge] = sc;
  if (!badge) return;
  const x = 34, y = 500;
  txt('小狗的一生', x, y, 46, '#fff', INK, 8, 'left');
  txt('A  P U P P Y \' S  L I F E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 92 * (0.7 + 0.3 * back(lt / 0.4));
  if (d0 < 0) {   // 到家
    txt('到家', x, y + 110, 64, '#fff', INK, 9, 'left');
  } else {
    const v = Math.round(lerp(d0, d1, smooth(clamp(lt / (dur * 0.85)))));
    txt('第', x, y + 120, 44, '#fff', INK, 8, 'left');
    txt(String(v), x + 54, y + 110, ns, '#fff', INK, 10, 'left');
    ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
    txt('天', x + 64 + w, y + 120, 44, '#fff', INK, 8, 'left');
  }
  [`眼睛：${eye}`, `选择：${choice}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const good = badge.includes('✓') || name === 'home';
  ctx.font = `30px ${FONT}`; const bw = Math.max(200, ctx.measureText(badge).width + 50);
  ctx.fillStyle = good ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, bw, 48, 24); ctx.fill();
  txt(badge, x + bw / 2, y + 301, 30, '#fff');
}
const CAP_DELAY = { choice2: 2.3, born: 0.4, chosen: 0.5 };
function drawCaption(sc, lt) {
  const [, name, , , cap, en] = sc; if (!cap) return;
  lt -= CAP_DELAY[name] || 0.15;
  if (lt < 0) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.chosen], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#ffd2a8'];
  for (let i = 0; i < 34; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 260 + r() * 140, y = 130 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [], overlay = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const NEWBORN = 0.3, PUP = 0.5;
const place = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s); };
const MOM_P = [BX + 0.55, CUSH, BZ - 0.45], SNUG = [BX - 0.1, CUSH, BZ + 0.62];
function night() {
  glass.material.map = skyNight; setSky('#2b2f74', '#7a5fb8');
  hemi.color.set('#ffd9c8'); hemi.groundColor.set('#8a6aa8'); hemi.intensity = 1.25; sun.color.set('#ffc28a'); sun.intensity = 1.5; lampLight.intensity = 6;
}
function momInBasket(gt, o = {}) {   // 狗妈妈趴在窝里 + 两只兄弟姐妹靠着她睡
  place(mom, ...MOM_P, -0.75, 0.78); mom.update(gt, { lie: 1, eyes: 'happy', ears: 0, wag: 0.2, ...o });
  place(sib1, BX + 0.95, CUSH, BZ + 0.35, -1.9, NEWBORN); sib1.update(gt + 1, { lie: 1, sleep: true, eyes: 'closed', ears: -1, pitch: 0.25, wag: 0, tongue: false, still: true });
  place(sib2, BX + 1.25, CUSH, BZ - 0.05, -2.2, NEWBORN); sib2.update(gt + 2, { lie: 1, sleep: true, eyes: 'closed', ears: -1, pitch: 0.25, wag: 0, tongue: false, still: true });
}

function setup(name, lt, dur, gt) {
  room.visible = true; park.visible = false; stage.visible = false; basket.visible = true; door.visible = false; ball.visible = false;
  for (const c of [pup, mom, sib1, sib2, girl, ...crowd]) c.root.visible = false;
  hearts.forEach(h => h.visible = false);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0'); lampLight.intensity = 0;
  glass.material.map = skyDay; backWall.material.color.set('#f2a7c3'); sideWalls.forEach(w => w.material.color.set('#b99ae6'));
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 36; bloom.strength = 0.18;
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i * 2); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {   // 夜晚, 高位俯拍狗窝: 狗妈妈和刚出生的小狗们 (结尾同机位回扣)
      night();
      momInBasket(gt);
      place(pup, SNUG[0] - 0.45, CUSH, SNUG[2] + 0.15, 0.6, NEWBORN);
      pup.update(gt, { lie: 1, eyes: 'closed', ears: -1, crawl: 0.3, sniff: 0.6, tongue: false, wag: 0.3 });
      camPos = [0.6, 5.6, 7.6]; camTgt = [0.3, 0.4, -0.5];
      break;
    }
    case 'born': {
      night();
      momInBasket(gt);
      place(pup, SNUG[0] - 0.45, CUSH, SNUG[2] + 0.15, 0.25, NEWBORN);
      pup.update(gt, { lie: 1, eyes: 'closed', ears: -1, crawl: 0.25, sniff: 1, yaw: 0.55 * Math.sin(lt * 2.2), pitch: 0.1, tongue: false, wag: 0.2, still: true });
      if (lt < 1.4) {   // ① 主观镜头: 它的世界一片黑
        overlay = () => { povDark(gt, lt); pill('它的世界：一片漆黑', 540, 1250, 42, 'rgba(255,255,255,0.15)', '#fff', lt - 0.3); };
        return { camPos: [0, 1, 3], camTgt: [0, 0.5, 0], shot: lt };
      }
      // ② 特写: 闭着眼, 鼻子一抽一抽, 头左右找
      const [px, , pz] = SNUG;
      L(() => { const [x, y] = proj(pup.headPivot, [0, 1.6, 0.4]); pop('嗅嗅', x + 120, y - 40, 56, ORANGE, lt - 1.7); });
      L(() => pill('只能靠鼻子和身体去感觉', 540, 1250, 42, PINK, '#fff', lt - 1.9));
      return { camPos: [px - 0.1, 0.95, pz + 1.9], camTgt: [px - 0.42, 0.33, pz + 0.12], shot: lt - 1.4, still: true };
    }
    case 'choice1': {   // 左: 窝边 (凉)  右: 妈妈 (暖). 先左看右看, 停半拍, 再朝妈妈爬
      night();
      momInBasket(gt, { pitch: 0.2, yaw: -0.3 });
      const sx = SNUG[0] - 0.45, sz = SNUG[2] + 0.15, tc = 2.2;
      const k = smooth((lt - tc) / (dur - tc - 0.15));
      const x = lerp(sx, SNUG[0], k), z = lerp(sz, SNUG[2], k);
      const look = 0.8 * smooth((lt - 0.5) / 0.3) - 1.6 * smooth((lt - 1.1) / 0.3) + 0.8 * smooth((lt - 1.8) / 0.3);   // 先往左(凉), 再往右(暖)
      place(pup, x, CUSH, z, lerp(0.25, 1.3, k), NEWBORN);
      pup.update(gt, { lie: 1, eyes: 'closed', ears: -1, crawl: lt > tc ? 1 : 0.15, sniff: lt > 1.8 && lt < tc ? 1 : 0.3, yaw: look, tongue: false, still: true });
      const leftP = [BX - 1.45, 0.45, BZ + 0.75], warmP = [MOM_P[0] - 0.2, 0.9, MOM_P[2] + 0.2];
      L(() => { const [cx, cy] = projP(...leftP); coldAir(cx, cy, lt); pill('凉凉的窝边', cx + 40, cy - 150, 40, SKY, '#fff', lt - 0.6); });
      L(() => { const [wx, wy] = projP(...warmP); heatWaves(wx, wy, lt); pill('暖暖的妈妈', wx, wy - 210, 40, ORANGE, '#fff', lt - 1.2); });
      if (lt > 1.8 && lt < tc) {   // ② 插入特写: 鼻子用力嗅 (停半拍)
        L(() => pop('……', 540, 760, 80, LAV, lt - 1.85));
        return { camPos: [sx + 0.05, 0.62, sz + 1.05], camTgt: [sx + 0.05, 0.34, sz + 0.1], shot: lt - 1.8, still: true };
      }
      L(() => { if (lt > tc) pop('往暖的地方爬！', 620, 1250, 58, ORANGE, lt - tc); });
      return { camPos: [BX - 0.2, 4.4, BZ + 6.2], camTgt: [BX - 0.2, 0.4, BZ - 0.1], shot: lt < 1.8 ? lt : lt - tc };
    }
    case 'mom': {   // 钻进妈妈怀里, 妈妈低头蹭它 → 高位全景, 爱心
      night();
      momInBasket(gt, { pitch: 0.35 + 0.08 * Math.sin(lt * 3), yaw: -0.55, tilt: 0.15 });
      place(pup, SNUG[0], CUSH, SNUG[2], 1.3, NEWBORN);
      pup.update(gt, { lie: 1, sleep: true, eyes: 'closed', ears: -1, yaw: -0.3, tilt: 0.2, pitch: 0.15, tongue: false, wag: 0.6, still: true });
      hearts.forEach((h, i) => { h.visible = lt > 0.6; const uu = (lt * 0.4 + i / 14) % 1; h.position.set(SNUG[0] + 0.3 + Math.sin(i * 2.1) * 0.9, 0.5 + uu * 1.6, SNUG[2] + Math.cos(i) * 0.4); h.scale.setScalar(0.18 * Math.sin(Math.PI * uu) + 0.01); });
      if (lt < 1.7) {
        L(() => { const [x, y] = proj(pup.root, [0, 1.8, 0]); pop('暖暖的', x - 40, y - 60, 56, ORANGE, lt - 0.5); });
        return { camPos: [SNUG[0] - 0.7, 1.9, SNUG[2] + 4.0], camTgt: [SNUG[0] + 0.3, 0.6, SNUG[2] - 0.35], shot: lt, still: true };
      }
      L(() => pill('这个姿势，记住它', 540, 1250, 42, PINK, '#fff', lt - 2.0));
      return { camPos: [0.6, 5.0, 6.6], camTgt: [0.3, 0.4, -0.4], shot: lt - 1.7 };
    }
    case 'grow': {   // ① 大特写: 睁眼  ② 白天: 追球, 和兄弟姐妹玩
      if (lt < 1.2) {
        place(pup, 0, 0, 1.2, 0, PUP);
        const open = smooth((lt - 0.35) / 0.35);
        pup.update(gt, { eyes: open > 0.5 ? 'big' : 'closed', open: open > 0.5 ? open : undefined, ears: lerp(-1, 0.6, open), still: true, tilt: 0.15 * open, sit: true });
        L(() => { if (open > 0.6) { const [x, y] = proj(pup.headPivot, [0, 1.5, 0.5]); pop('哇——', x, y - 100, 72, ORANGE, lt - 0.7); } });
        L(() => pill('第14天：第一次看见世界', 540, 1250, 42, PINK, '#fff', lt - 0.75));
        bloom.strength = 0.18 + 0.25 * (1 - smooth((lt - 0.5) / 0.6)) * (lt > 0.5 ? 1 : 0);
        return { camPos: [0, 0.9, 3.35], camTgt: [0, 0.8, 1.2], shot: lt, still: true };
      }
      const u = lt - 1.2;
      place(mom, ...MOM_P, -0.4, 0.78); mom.update(gt, { lie: 1, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.5), wag: 1 });
      const bx = -0.2 + 0.9 * Math.sin(u * 1.6), bz = 1.3 + 0.25 * Math.cos(u * 2.3);
      ball.visible = true; ball.position.set(bx, 0.14, bz); ball.rotation.z = -bx / 0.14;
      place(pup, bx - 0.55, 0, bz - 0.05, Math.PI / 2 * Math.sign(Math.cos(u * 1.6)) || 1, PUP);
      pup.update(gt, { hop: 1, walk: 1, walkHz: 14, wag: 1.6, ears: 0.6, mouth: 'open', eyes: 'normal' });
      place(sib1, bx + 0.7, 0, bz - 0.6, -0.8, 0.46); sib1.update(gt + 0.4, { hop: 0.8, walk: 1, wag: 1.5, ears: 0.6, mouth: 'open' });
      place(sib2, -1.3, 0, 0.2, 0.9, 0.46); sib2.update(gt + 1.1, { hop: 0.6, wag: 1.5, ears: 0.6, mouth: 'smile', sit: true, yaw: 0.4 * Math.sin(lt * 3) });
      L(() => { const [x, y] = proj(pup.root, [0, 2.4, 0]); pop('汪！', x, y - 30, 60, ORANGE, u - 0.4); });
      L(() => pill('第8周：会跑、会玩、会摇尾巴', 540, 1250, 42, PINK, '#fff', u - 0.5));
      return { camPos: [-0.3, 3.0, 9.0], camTgt: [-0.3, 0.7, 0.4], shot: u };
    }
    case 'leave': {   // 门口: 门外是阳光. 妈妈用鼻子轻推 → 小狗回头看 → 妈妈摇尾巴 → 朝光走
      door.visible = true; basket.visible = false;
      const DX = door.position.x, nudge = Math.max(0, Math.sin(clamp((lt - 0.3) / 0.7) * Math.PI));
      const go = smooth((lt - 2.3) / 0.9), lookBack = lt > 1.1 && lt < 2.3;
      place(pup, DX + 0.05, 0, -1.55 - 0.12 * smooth((lt - 0.55) / 0.3) - 0.8 * go, Math.PI, PUP);
      pup.update(gt, { ears: lookBack ? -0.4 : 0.2, mouth: lookBack ? 'flat' : 'smile', walk: lt > 2.3 ? 1 : 0, wag: lt > 2.3 ? 1 : 0.2,
        yaw: lookBack ? -1.5 * smooth((lt - 1.1) / 0.35) * (1 - smooth((lt - 2.0) / 0.3)) : 0, tilt: lookBack ? -0.15 : 0, look: lookBack ? -1 : 0 });
      place(mom, DX + 0.35, 0, -0.35 - 0.2 * nudge, Math.PI - 0.2, 0.78);
      mom.update(gt, { pitch: 0.4 * nudge + (lt > 1.6 ? 0.1 : 0), eyes: lt > 1.6 ? 'happy' : 'normal', wag: lt > 1.6 ? 1.6 : 0.3, ears: 0.2, yaw: lt > 1.5 ? 0.3 : 0 });
      L(() => { if (lt > 0.4 && lt < 1.3) { const [x, y] = proj(mom.root, [0, 2.6, 0.6]); pop('去吧', x + 80, y - 30, 58, ORANGE, lt - 0.45); } });
      if (lt < 1.1) return { camPos: [DX + 5.2, 2.0, -0.2], camTgt: [DX + 0.1, 0.9, -1.2], shot: lt };
      L(() => { if (lt > 1.4 && lt < 2.4) { const [x, y] = proj(pup.root, [0, 2.6, 0]); pop('……', x + 60, y - 30, 60, LAV, lt - 1.4); } });
      L(() => pill('回头看了妈妈最后一眼', 540, 1250, 42, PINK, '#fff', lt - 1.5));
      return { camPos: [DX + 2.5, 1.15, -0.7], camTgt: [DX + 0.05, 0.75, -1.6], shot: lt - 1.1, still: true };
    }
    case 'adopt': {   // 狗的视线高度: 只看得见腿, 大手从上面伸下来
      room.visible = false; park.visible = true; setSky('#5fa8f0', '#c3e3ff'); hemi.color.set('#fff6e8');
      clouds.forEach((c, i) => { c.position.x = -10 + i * 6 + ((gt * 0.4) % 6); });
      flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(gt * 3 + i); });
      const back_ = smooth((lt - 0.9) / 0.6);
      place(pup, 0, 0, -0.1 + 0.35 * back_, 0.25 + 0.2 * Math.sin(lt * 2.5), PUP);
      pup.update(gt, { ears: -1, eyes: 'normal', lookY: -1, look: Math.sin(lt * 3), mouth: 'flat', wag: 0, pitch: -0.25, yaw: 0.4 * Math.sin(lt * 2.7) });
      pup.root.scale.setScalar(PUP * (1 - 0.08 * back_));
      const walkers = [[-1, 1.9, 1.4, 0.0], [1, 1.6, -1.6, 0.4], [-1, 1.4, -2.2, 1.1]];
      walkers.forEach(([dir, sp, z, t0], i) => { const p = crowd[i]; place(p, -dir * 3.5 + dir * sp * (lt + t0 * 2) - dir * 1.5, 0, z, dir * Math.PI / 2, 1); p.update(gt, {}); });
      const reacher = crowd[3]; place(reacher, 0.75, 0, -1.25, -0.4, 1); reacher.update(gt, { walk: 0, reachDown: lt > 0.6 });
      reacher.root.rotation.x = 0; reacher.arms[1].rotation.z = 0.2;
      L(() => bubble('好可爱！', 300, 330, 52, lt - 0.3));
      L(() => bubble('快看快看！', 780, 470, 48, lt - 0.7));
      L(() => bubble('摸摸！', 520, 640, 52, lt - 1.1, '#ffe14a'));
      L(() => pill('小狗眼里：每个人都好高、好大声', 540, 1390, 40, PINK, '#fff', lt - 1.5));
      L(() => { const [x, y] = proj(pup.root, [0, 2.6, 0]); pop('……', x + 40, y - 20, 60, LAV, lt - 1.2); });
      return { camPos: [0.35, 0.55, 3.4], camTgt: [0.05, 1.25, -0.2], shot: lt, still: false };
    }
    case 'kneel': {   // ① 低机位: 她走进来 → 蹲下, 脸降进画面  ② 过肩: 手放低, 安静地等
      room.visible = false; park.visible = true; setSky('#5fa8f0', '#c3e3ff'); hemi.color.set('#fff6e8');
      clouds.forEach((c, i) => { c.position.x = -10 + i * 6 + ((gt * 0.4) % 6); });
      flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(gt * 3 + i); });
      const GZ = -1.45, arrive = smooth(lt / 0.9), kn = smooth((lt - 0.9) / 0.6);
      place(girl, lerp(2.6, 0.05, arrive), 0, GZ, lt < 0.9 ? -Math.PI / 2 + 0.3 + (Math.PI / 2 - 0.3) * arrive : 0, 1);
      girl.update(gt, { walk: lt < 0.9 ? 1 : 0, kneel: kn, handLow: smooth((lt - 1.5) / 0.5), headPitch: 0.25 * kn, happy: lt > 2.6, lookY: 1 });
      const turn = smooth((lt - 0.5) / 0.7);
      place(pup, 0, 0, 0.25, lerp(0.25, Math.PI, turn), PUP);
      const up = smooth((lt - 2.0) / 0.8);
      pup.update(gt, { ears: lerp(-1, 0.4, up), eyes: 'normal', tilt: 0.3 * up, mouth: 'flat', wag: 0.3 * up, lookY: -0.5 });
      if (lt < 1.6) {
        L(() => { if (kn > 0.5) pill('她蹲了下来', 540, 1250, 42, PINK, '#fff', lt - 1.25); });
        return { camPos: [2.6, 1.0, 7.4], camTgt: [0.4, 1.55, -0.6], shot: lt };
      }
      L(() => { const [x, y] = proj(pup.root, [0, 2.7, 0]); pop('？', x + 20, y - 30, 96, LAV, lt - 2.2); });
      L(() => pill('不靠近，不伸手去抓，让它自己决定', 540, 1250, 38, MINT, '#fff', lt - 1.8));
      return { camPos: [1.9, 2.3, 6.9], camTgt: [0.05, 1.75, -1.1], shot: lt - 1.6, still: true };
    }
    case 'choice2': {   // ① 特写: 闭眼闻  ② 闪回: 出生时的主观镜头  ③ 侧面: 把下巴放进她手心
      room.visible = false; park.visible = true; setSky('#5fa8f0', '#c3e3ff'); hemi.color.set('#fff3e0');
      clouds.forEach((c, i) => { c.position.x = -10 + i * 6 + ((gt * 0.4) % 6); });
      flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(gt * 3 + i); });
      const GZ = -1.45;
      place(girl, 0.05, 0, GZ, 0, 1);
      const walk = smooth((lt - 2.3) / 0.8), rest = lt > 3.1;
      girl.update(gt, { kneel: 1, handLow: 1, headPitch: 0.2, happy: lt > 3.0, lookY: 1, look: 0 });
      place(pup, 0, 0, 0.25 - 0.32 * walk, Math.PI, PUP);
      pup.update(gt, { ears: lt < 1.2 ? 0.3 : 0.7, eyes: lt < 2.3 ? (lt > 0.35 ? 'closed' : 'normal') : rest ? 'happy' : 'normal', sniff: lt < 1.2 ? 1 : 0,
        walk: lt > 2.3 && lt < 3.1 ? 1 : 0, wag: rest ? 1.8 : 0.6, pitch: rest ? -0.18 : 0, tilt: rest ? 0.2 : 0, mouth: rest ? 'smile' : 'flat', still: lt < 1.2 });
      if (lt < 1.2) {
        L(() => pop('嗅……', 760, 700, 60, ORANGE, lt - 0.4));
        return { camPos: [1.45, 1.05, -1.2], camTgt: [0, 0.75, 0.15], shot: lt, still: true };
      }
      if (lt < 2.3) {
        overlay = () => { povDark(gt, lt - 1.2, true); txt('第 0 天', 540, 330, 54, '#ffd7a8'); pill('这个味道……好熟悉', 540, 1250, 42, 'rgba(255,255,255,0.18)', '#fff', lt - 1.5); };
        return { camPos: [0, 1, 3], camTgt: [0, 0.5, 0], shot: lt - 1.2 };
      }
      hearts.forEach((h, i) => { h.visible = rest; const uu = ((lt - 3.1) * 0.5 + i / 14) % 1; h.position.set((i % 2 ? 1 : -1) * (0.95 + 0.35 * Math.abs(Math.sin(i * 2.1))), 0.6 + uu * 2.0, -0.6 + Math.cos(i) * 0.3); h.scale.setScalar(0.2 * Math.sin(Math.PI * uu) + 0.01); });
      L(() => { if (rest) pop('它选了她 ♥', 640, 1250, 66, PINK, lt - 3.2); });
      return { camPos: [4.8, 2.3, 5.8], camTgt: [0, 1.75, -0.7], shot: lt - 2.3 };
    }
    case 'chosen': {   // 抱起来: 和依偎妈妈同一个蜷缩姿势 → 拉开全景, 弹幕
      room.visible = false; park.visible = true; setSky('#ff9fc0', '#ffd9b8'); hemi.color.set('#ffe6d6');
      clouds.forEach((c, i) => { c.position.x = -10 + i * 6 + ((gt * 0.4) % 6); });
      flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(gt * 3 + i); });
      const GZ = -1.45, lift = smooth(lt / 0.8);
      place(girl, 0.05, 0, GZ, 0, 1);
      girl.root.rotation.z = 0.05 * Math.sin(lt * 2.2) * lift;
      girl.update(gt, { kneel: 1, hold: lift, headPitch: 0.2, headTilt: 0.15 * Math.sin(lt * 2.2), happy: true });
      place(pup, lerp(0, 0.28, lift), lerp(0, 0.62, lift), lerp(-0.07, GZ + 0.52, lift), lerp(Math.PI, Math.PI / 2, lift), PUP * lerp(1, 0.92, lift));
      pup.update(gt, { lie: lift, sleep: lift > 0.9, eyes: lift > 0.5 ? 'closed' : 'happy', ears: lerp(0.5, -1, lift), yaw: -0.5 * lift, tilt: 0.25 * lift, pitch: 0.15 * lift, tongue: false, wag: 1.2, still: true });
      hearts.forEach((h, i) => { h.visible = true; const uu = (lt * 0.4 + i / 14) % 1; h.position.set((i % 2 ? 1 : -1) * (1.15 + 0.5 * Math.abs(Math.sin(i * 2.1))), 0.5 + uu * 3.2, GZ + 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * uu) + 0.01); });
      if (lt < 2.0) {
        L(() => pill('和依偎妈妈时，一模一样的姿势', 540, 1250, 40, PINK, '#fff', lt - 0.9));
        return { camPos: [1.0, 2.2, 4.6], camTgt: [0.1, 1.9, GZ], shot: lt, still: true };
      }
      return { camPos: [0.1, 2.6, 7.8], camTgt: [0.05, 1.75, GZ], shot: lt - 2.0 };
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      place(girl, 0.55, 0, 0.0, -0.35, 0.8); girl.update(gt, { headYaw: -0.3, look: -0.6, pet: 0, y: 0 });
      girl.root.position.y = Math.max(0, drop(lt - 0.2)) * 0.4;
      place(pup, -0.75, 0, 0.6, 0.45, PUP); pup.update(gt, { dropY: drop(lt) * 0.6, wag: 1.5, ears: 0.5, yaw: 0.35 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), sit: true });
      ['刚出生：眼睛耳朵都闭着，靠嗅觉和触觉', '头几周还不会自己保暖，会往暖处钻', '约2周睁眼，一般8周以后才去新家', '蹲低、侧身、轻声，手放低让它先闻']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 112, 38, '#ffffff', INK, lt - 0.3 - i * 0.6)));
      camPos = [0, 2.1, 9.5]; camTgt = [0, 1.5, 0];
      break;
    }
    case 'home': {   // 与开场同机位: 夜晚, 同一扇有月亮的窗. 她坐在地毯上, 小狗在她腿上睡着
      night(); basket.visible = false;
      backWall.material.color.set('#f6b59e'); sideWalls.forEach(w => w.material.color.set('#c7a2e0'));
      place(girl, BX, 0, BZ + 0.2, 0.15, 1);
      girl.update(gt, { kneel: 1, lean: 0.4, hold: 0.55, pet: 0.6, headPitch: 0.4, happy: true, headTilt: 0.12 });
      place(pup, BX + 0.28, 0.38, BZ + 0.75, Math.PI / 2 + 0.15, PUP * 0.92);
      pup.update(gt, { lie: 1, sleep: true, eyes: 'closed', ears: -0.6, yaw: -0.5, tilt: 0.25, pitch: 0.2, tongue: false, wag: 0.4, still: true });
      L(() => { const [x, y] = proj(pup.root, [0, 2.0, 0]); pop('z z z', x + 170, y + 20, 52, LAV, lt - 1.0); });
      camPos = [0.6, 6.2, 8.8]; camTgt = [0.3, 0.6, -0.4];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      place(girl, 0.6, 0, 0.1, -0.3, 0.85); girl.update(gt, { wave: true, happy: lt > 0.8, headYaw: -0.2 });
      place(pup, -0.8, 0, 0.7, 0.4, PUP); pup.update(gt, { hop: 0.6, eyes: 'happy', wag: 1.8, ears: 0.5, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), mouth: 'open' });
      hearts.forEach((h, i) => { h.visible = true; const uu = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.3 + uu * 4, 0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.35 * Math.sin(Math.PI * uu) + 0.01); });
      camPos = [0, 1.8, 11.5]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  return { camPos, camTgt };
}

const SHAKE = {};
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = []; overlay = null;
  const { camPos, camTgt, shot, still } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (镜头内切时从新镜头起算; still = 锁机位, 晃动很小)
  const st_ = shot ?? lt;
  const push = 1 - 0.07 * (st_ / dur) - 0.12 * (1 - back(st_ / 0.45));
  const sh = SHAKE[name] || 0, hand = still ? 0.25 : 1;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const dist = dir.length();
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = Math.min(1, dist / 8) * hand;
  pos.x += amp * 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (overlay) overlay();
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 360); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('小狗这辈子', 0, -58, 80, INK); txt('最重要的两次选择', 0, 58, 84, ORANGE); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('第一次，在它出生那天', 540, 1560, 62, '#ffe14a', '#6e3a3c', 14);
    ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它这辈子只做两次重要的选择', 540, 470, 58, '#ffffff', '#c23f74', 12);
    txt('第二次，选了你', 540, 590, 86, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('你家毛孩子是怎么选中你的？', 540, 1480, 52, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1580, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.DUR = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1][0];
window.READY = true;
