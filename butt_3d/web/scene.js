// 《狗狗为啥总把屁股对着你》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 用户要求: 画面清晰 (不用景深, bloom 很轻), 不要弹幕, 不要左侧计数器. 造型 E2 (蓝色棒球帽).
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
  [3.2, 'hook', '我家狗……\n又把屁股怼我脸上了', 'My dog just shoved its butt in my face. Again.', ''],
  [3.0, 'title', '', '', ''],
  [3.4, 'door', '我一进门，它就冲过来\n然后……转身，屁股对着我', 'I walk in, it rushes over... then turns around. Butt first.', '第一章 · 屁股警告'],
  [3.0, 'sofa', '我坐沙发，它跳上来\n屁股对着我坐下', 'I sit on the sofa. It hops up and sits with its back to me.', ''],
  [3.0, 'turn', '我把它转过来\n它“唰”地又转回去', 'I turn it around. It spins right back.', ''],
  [3.0, 'reverse', '它还会倒着走过来\n一步一步，越靠越近', 'Then it starts walking backwards toward me. Step by step.', ''],
  [3.4, 'bump', '最后——\n直接怼到了我脸上', 'And finally: right in my face.', ''],
  [4.6, 'sulk', '她背过身，不理它了\n它没走，背靠背贴了过来', 'She turns her back on it. It doesn\'t leave. It leans back against her.', ''],
  [6.4, 'why', '屁股对着你\n是它最放心你的样子', 'A dog showing you its rear means it feels safe with you.', '第二章 · 真相'],
  [4.6, 'scratch', '原来它是在说\n“帮我挠挠这里”', 'What it was really saying: "Scratch right here, please."', '第三章 · 和好'],
  [3.8, 'callback', '下次它把屁股对着你\n别躲，挠挠它吧', 'Next time it backs up to you, don\'t dodge. Give it a scratch.', ''],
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


// ------------------------------------------------------------------ 角色: 造型 E2 (蓝色棒球帽)
const dog = makeDogFor('E2'); scene.add(dog.root); dog.root.rotation.order = 'YXZ';   // x = 本地俯仰 (前倾 / 后靠)
const girl = makeGirl('E2'); const girlPiv = new THREE.Group(); girlPiv.rotation.order = 'YXZ'; scene.add(girlPiv); girlPiv.add(girl.root);
const bag = new THREE.Group(); girl.root.add(bag);   // 下班回家的小斜挎包
{ const b = box(0.34, 0.3, 0.12, '#ff8fab', 0.05); b.position.set(0.42, 1.45, 0.2); bag.add(b);
  const st_ = box(0.05, 1.1, 0.03, '#ff8fab', 0.01); st_.position.set(0.05, 1.95, 0.27); st_.rotation.z = -0.68; bag.add(st_);
  const fl = box(0.34, 0.12, 0.13, '#f07a9a', 0.04); fl.position.set(0.42, 1.55, 0.21); bag.add(fl); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4c8', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 主人摆姿势: 以髋为支点 (前倾 lean>0 / 仰倒 lean<0). p 地面位置, yaw 面朝, sit 0..1 坐地, seat 坐的高度 (沙发)
const HIP = 1.3, SITD = 1.16;
function poseGirl(p, yaw, gt, o = {}, sit = 1, lean = 0, seat = 0) {
  girlPiv.visible = true;
  girlPiv.position.set(p[0], HIP - SITD * sit + seat, p[2]); girlPiv.rotation.set(lean, yaw, 0);
  girl.root.position.set(0, -HIP + SITD * sit, 0); girl.root.rotation.set(0, 0, 0);
  girl.update(gt, { sitFloor: sit, keepPos: true, armLX: -0.5 * sit, armRX: -0.5 * sit, ...o });
  girlPiv.updateMatrixWorld(true);
}
function placeDog(p, yaw, gt, o = {}, pitch = 0) {
  dog.root.visible = true; dog.root.position.set(...p); dog.root.rotation.set(pitch, yaw, 0);
  dog.update(gt, o); dog.root.updateMatrixWorld(true);
}
const bv = new THREE.Vector3();
const buttW = () => dog.raw.tailPiv.localToWorld(bv.set(0, 0.0, -0.06)).clone();
// 挠痒反射: 一条后腿自己蹬 (朝镜头那条)
function legKick(gt, k = 1) { const l = dog.raw.legs[2]; l.rotation.x = -0.6 * k + 0.55 * k * Math.sin(gt * 30); l.rotation.z = -0.5 * k; }
// 一步一停的倒车: s 0..1 → 0..1, 分 n 步
const steps = (s, n = 4) => { s = clamp(s) * n; const i = Math.min(n - 1, Math.floor(s)); return (i + smooth(s - i)) / n; };

// 3/4 机位: 主人坐在 G, 面朝 GY (朝镜头右前方); 狗在她正前方 d 处, 也面朝 GY → 屁股对着她, 脸朝镜头
const G = [-1.35, 0, 0.1], GY = 0.9, FX = Math.sin(GY), FZ = Math.cos(GY);
const at = (d, y = 0) => [G[0] + FX * d, y, G[2] + FZ * d];
const R90 = GY;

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


// 屁股距离: 一条跟着走的虚线 (狗屁股 ↔ 主人的脸) + 读数
function buttMeter(label, age, col = RED) {
  if (age < 0) return;
  const b = buttW(); const [ax, ay] = projP([b.x, b.y, b.z]); const [bx, by] = proj(girl.headG, [0, 0.4, 0.35]);
  const k = smooth(age / 0.25);
  ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 7; ctx.setLineDash([14, 12]); ctx.lineDashOffset = -age * 60;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
  for (const [x, y] of [[ax, ay], [bx, by]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.restore();
  pill('屁股距离 ' + label, clamp((ax + bx) / 2, 230, 850), clamp(Math.min(ay, by) - 110, 380, 1250), 44, col, '#fff', age);
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const HOOKCAM = { camPos: [-0.35, 1.75, 9.8], camTgt: [-0.45, 1.0, 1.0], fov: 40 };

// 怼脸: u 是动作时间. 倒车 → 1.1s 一屁股怼上去 → 她仰倒 → 狗坐下回头得意
function bumpAct(u, gt, soft = false) {
  const XC = 1.6, X0 = 3.3;
  const back_ = steps(u / 1.1, 3);
  const after = clamp((u - 1.1) / 0.5);
  const x = u < 1.1 ? lerp(X0, XC, back_) : XC - 0.12 * Math.sin(Math.PI * after);
  const hopY = 0.3 * Math.sin(Math.PI * clamp((u - 0.92) / 0.36));
  const sitK = smooth((u - 1.7) / 0.4);
  placeDog(at(x, hopY), R90, gt, { walk: u < 1.1 ? 1 : 0, walkHz: 14, sit: sitK, wag: u > 1.2 ? 3.5 : 1.5, eyes: u > 1.4 ? 'happy' : 'normal', perk: 0.6,
    headYaw: u > 1.5 ? -0.5 * smooth((u - 1.5) / 0.4) : 0.15 * Math.sin(gt * 2), look: u > 1.5 ? -0.8 : 0 });
  const fall = back(clamp((u - 1.1) / 0.4), 1.2);
  const lean = u < 1.1 ? 0.3 * smooth(u / 0.6) : lerp(0.3, -0.95, fall);
  poseGirl(G, R90, gt, { shock: u > 1.05 && u < 2.0, happy: u >= 2.0, armsUp: u > 1.15 && u < 1.9, armLX: -0.7, armRX: -0.7, headYaw: 0 }, 1, lean);
  return { hit: u > 1.05 && u < 1.6 };
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girlPiv.visible = false; bag.visible = false;
  hearts.forEach(h => h.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girlPiv.position.set(0, 0, 0); girlPiv.rotation.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null; doorLight.intensity = 0; doorPanel.rotation.y = 0;
  lighting('day', gt); setClock(18, 30);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  const girlMouth = () => proj(girl.headG, [0, 0.3, 0.4]);
  const hcam = () => { camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov; };
  switch (name) {
    case 'hook': case 'bump': {   // 钩子 = 高潮提前放 (从 0.45s 处开始, 一上来就在倒车)
      const u = name === 'hook' ? lt + 0.45 : lt - 0.3;
      const r = bumpAct(Math.max(0, u), gt);
      hcam(); if (r.hit) shake = 0.05;
      L(() => { if (u < 1.1 && u > 0) { const [x, y] = proj(dog.root, [0, 1.6, -0.6]); pop('哔——哔——', x, y, 50, LAV, u, 1.1); } });
      L(() => { const b = buttW(); const [x, y] = projP([b.x - 0.3, b.y + 0.5, b.z]); pop('噗！', x, y - 40, 110, RED, u - 1.1, 1.3); });
      L(() => buttMeter(u < 1.05 ? `${Math.max(0, Math.round(lerp(30, 0, clamp(u / 1.05))))} 厘米` : '0！', (name === 'hook' ? lt : u) - 0.1));
      L(() => speedLines(gt, smooth((u - 1.0) / 0.15) * (1 - smooth((u - 1.7) / 0.4)), 9));
      if (name === 'bump') L(() => pill('正中脸部', 540, 1340, 46, RED, '#fff', u - 1.8));
      capDelays = name === 'hook' ? [0, 0.8] : [0, 1.0];
      break;
    }
    case 'title': {   // 屁股对着镜头摇尾巴, 回头看
      placeDog([0.2, 0, 0.9], 2.3, gt, { wag: 2.5, headYaw: -1.25 + 0.15 * Math.sin(lt * 2), tilt: 0.25 * Math.sin(lt * 2.2), perk: 0.5, look: 0.8, eyes: 'happy', hop: 0.25 });
      camPos = [0.3, 1.7, 6.8]; camTgt = [0.0, 1.25, 0.6]; camera.fov = 40;
      break;
    }
    case 'door': {   // 进门张开手 → 狗冲过来 → 原地转身, 屁股对着她坐下
      const open = smooth(lt / 0.4); doorPanel.rotation.y = -1.25 * open; doorLight.intensity = 3 * open;
      const GP = [lerp(DOOR.x, 1.95, smooth(lt / 0.9)), 0, lerp(-3.0, -1.55, smooth(lt / 0.9))];
      const DA = [1.05, 0, -0.65];
      const toG = Math.atan2(GP[0] - DA[0], GP[2] - DA[2]);
      bag.visible = true;
      const welcome = lt > 0.8 && lt < 2.1;
      poseGirl(GP, Math.atan2(DA[0] - GP[0], DA[2] - GP[2]) * smooth((lt - 0.4) / 0.6) + 0.2 * (1 - smooth((lt - 0.4) / 0.6)), gt,
        { walk: lt < 0.9, happy: welcome, shock: lt > 2.15, armLX: welcome ? -1.3 : 0, armRX: welcome ? -1.3 : 0, talk: lt > 0.6 && lt < 1.3 }, 0);
      // 狗: 从左前冲过来 (0.3→1.4), 到她面前 → 转 180° (1.55→1.95) → 坐下
      const run = smooth((lt - 0.3) / 1.1);
      const p = [lerp(-1.6, DA[0], run), 0, lerp(1.0, DA[2], run)];
      const runYaw = Math.atan2(DA[0] + 1.6, DA[2] - 1.0);
      const turn = smooth((lt - 1.55) / 0.4);
      const yaw = lt < 1.4 ? runYaw : lerp(toG, toG + Math.PI, turn);
      placeDog(p, yaw, gt, { run: lt > 0.3 && lt < 1.4 ? 1 : 0, sit: smooth((lt - 1.95) / 0.3), wag: 3, eyes: 'happy', perk: 0.6, hop: lt > 1.4 && lt < 1.55 ? 0.6 : 0, headYaw: lt > 2.1 ? 0.9 : 0 });
      camPos = [0.0, 2.2, 6.2]; camTgt = [1.25, 1.15, -1.1]; camera.fov = 42;
      L(() => { if (lt > 0.6) { const [mx, my] = girlMouth(); bubble('宝贝我回来啦～', mx - 40, my - 200, mx, my, lt - 0.6, 48, 1.1); } });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.1, 0]); pop('？', x + 40, y, 90, LAV, lt - 2.2, 1.2); });
      L(() => buttMeter('1 米', lt - 2.2));
      capDelays = [0, 1.6];
      break;
    }
    case 'sofa': {   // 她坐沙发拍拍旁边 → 狗跳上来 → 背对她坐下
      const GP = [-2.75, 0, -2.35];
      poseGirl(GP, 0.75, gt, { talk: lt < 0.8, happy: lt < 1.3, shock: lt > 1.75, armRX: lt < 0.9 ? -0.9 + 0.3 * Math.sin(gt * 10) : -0.5, headYaw: 0.2 }, 1, 0, 0.98);
      const jump = smooth((lt - 0.35) / 0.55), hgt = 0.7 * Math.sin(Math.PI * jump);
      const DP = [lerp(-0.6, -1.6, jump), lerp(0, 1.05, jump) + hgt, lerp(-0.6, -2.3, jump)];
      const jumpYaw = Math.atan2(-1.0, -1.7);
      const away = Math.atan2(DP[0] - GP[0], DP[2] - GP[2]);   // 背对她 = 面朝远离她的方向
      const turn = smooth((lt - 1.1) / 0.4);
      const yaw = lt < 0.9 ? jumpYaw : lt < 1.1 ? lerp(jumpYaw, away - Math.PI, smooth((lt - 0.9) / 0.2)) : lerp(away - Math.PI, away, turn);
      placeDog(DP, yaw, gt, { hop: lt > 0.35 && lt < 0.9 ? 0 : 0, sit: smooth((lt - 1.5) / 0.3), wag: 2.5, eyes: lt > 1.2 ? 'happy' : 'normal', perk: 0.5, headYaw: lt > 1.9 ? -0.7 : 0 });
      camPos = [-1.05, 2.15, 3.4]; camTgt = [-2.05, 1.35, -2.3]; camera.fov = 42;
      L(() => { const [mx, my] = girlMouth(); bubble('来，坐这儿～', mx + 60, my - 200, mx, my, lt - 0.05, 48, 1.2); });
      L(() => buttMeter('50 厘米', lt - 1.8));
      capDelays = [0, 1.4];
      break;
    }
    case 'turn': {   // 把它转过来面对面 → 一秒后“唰”地转一圈半又背过去
      const DX = 1.75;
      const t1 = smooth((lt - 0.25) / 0.6), spin = smooth((lt - 1.45) / 0.4);
      const yaw = lt < 1.45 ? lerp(R90, -R90, t1) : lerp(-R90, -R90 - 3 * Math.PI, spin);
      const holding = lt > 0.15 && lt < 1.0;
      poseGirl(G, R90, gt, { armLX: holding ? -1.35 : -0.5, armRX: holding ? -1.35 : -0.5, happy: lt > 0.9 && lt < 1.5, shock: lt > 1.9, headYaw: 0 }, 1, holding ? 0.35 : 0.1 * smooth((lt - 1.0) / 0.3));
      placeDog(at(DX, lt > 1.45 && lt < 1.85 ? 0.25 * Math.sin(Math.PI * spin) : 0), yaw, gt, { sit: lt < 1.45 || lt > 1.85 ? 1 : 0, wag: 2.5, eyes: lt > 0.9 && lt < 1.45 ? 'wide' : 'happy', perk: 0.5, headYaw: 0, look: lt > 2.0 ? -0.8 : 0 });
      camPos = [0.1, 1.6, 7.6]; camTgt = [-0.1, 1.0, 1.0]; camera.fov = 40;
      L(() => { const [x, y] = proj(dog.root, [0, 2.0, 0]); pop('唰！', x + 60, y, 96, LAV, lt - 1.5, 1.0); });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.15, 0]); pop('？？', x, y, 84, RED, lt - 1.95, 1.2); });
      L(() => buttMeter('30 厘米', lt - 2.1));
      capDelays = [0, 1.45];
      break;
    }
    case 'reverse': {   // 一步一停地倒车
      const s = steps((lt - 0.2) / 2.4, 5);
      const DX = lerp(3.7, 1.8, s);
      const moving = ((lt - 0.2) / 2.4 * 5) % 1 < 0.75 && lt > 0.2 && lt < 2.6;
      placeDog(at(DX), R90, gt, { walk: moving ? 1 : 0, walkHz: 12, wag: 2, perk: 0.4, headYaw: -0.3 + 0.2 * Math.sin(gt * 2), look: -0.8 });
      poseGirl(G, R90, gt, { shock: lt > 1.4, headYaw: 0 }, 1, -0.25 * smooth((lt - 1.2) / 1.2));
      camPos = [0.6, 1.3, 9.2]; camTgt = [0.2, 1.0, 1.4]; camera.fov = 42;
      L(() => { if (moving) { const [x, y] = proj(dog.root, [0, 1.7, -0.5]); txt('哔', x, y - 10 * Math.sin(gt * 20), 56, LAV, '#fff', 10); } });
      L(() => pill('倒车，请注意', 760, 640, 46, LAV, '#fff', lt - 0.5));
      L(() => buttMeter('10 厘米', lt - 2.2));
      capDelays = [0, 1.2];
      break;
    }
    case 'sulk': {   // 情绪低谷: “你是不是嫌弃我？” 她背过身 → 狗退过来, 背靠背贴住她
      const away = smooth((lt - 1.5) / 0.6);
      const SY = 1.3, SG = [-1.05, 0, 0.55], sat = d => [SG[0] + Math.sin(SY) * d, 0, SG[2] + Math.cos(SY) * d];
      const gyaw = lerp(SY, SY - Math.PI, away);
      poseGirl(SG, gyaw, gt, { talk: lt > 0.2 && lt < 1.3, armLX: lerp(-0.5, -1.0, away), armRX: lerp(-0.5, -1.0, away), headDown: 0.25 * away - 0.15 * smooth((lt - 3.7) / 0.4),
        headYaw: lt > 3.7 ? 0.9 * smooth((lt - 3.7) / 0.5) : 0, happy: lt > 4.0 }, 1, -0.1 * smooth((lt - 3.3) / 0.4));
      const back_ = smooth((lt - 2.6) / 1.0);
      const DX = lerp(1.75, 0.98, back_);
      const droop = smooth((lt - 1.8) / 0.6) * (1 - smooth((lt - 3.6) / 0.5));
      placeDog(sat(DX), SY, gt, { sit: 1, walk: lt > 2.6 && lt < 3.6 ? 1 : 0, walkHz: 8, wag: lerp(2, 0.2, smooth((lt - 1.5) / 0.5)) + 1.5 * smooth((lt - 3.8) / 0.4),
        perk: 0.5 * (1 - droop), eyes: lt > 3.9 ? 'happy' : lt > 1.7 ? 'worried' : 'normal', headYaw: lt < 2.4 ? -0.6 * smooth((lt - 1.7) / 0.4) : -0.6 * (1 - back_), look: -0.8 }, -0.18 * smooth((lt - 3.4) / 0.4));
      dog.raw.ears.forEach(e => { e.rotation.z *= 1 - 0.7 * droop; });
      camPos = [-0.45, 1.45, 7.6]; camTgt = [-0.55, 0.95, 0.7]; camera.fov = 40;
      L(() => { const [mx, my] = girlMouth(); bubble('你是不是嫌弃我？', mx + 80, my - 210, mx, my, lt - 0.15, 52, 1.3); });
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.1, 0]); pop('？', x, y, 90, LAV, lt - 2.0, 1.0); });
      L(() => { const p_ = sat(0.5); p_[1] = 2.0; const [x, y] = projP(p_); pop('♥', x, y, 80, RED, lt - 4.0); });
      L(() => pill('背靠背', 540, 1340, 46, PINK, '#fff', lt - 3.6));
      capDelays = [1.6, 3.2];
      break;
    }
    case 'why': {   // 紫色科普台: 狗背对镜头, 回头看
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      placeDog([0.25, drop(lt), -0.2], 2.3 + 0.12 * Math.sin(lt * 0.8), gt, { wag: 2.5, headYaw: -1.25 + 0.15 * Math.sin(lt * 1.4), perk: 0.6, look: 0.8, eyes: lt > 1.2 ? 'happy' : 'normal' });
      ['把后背交给你：不防着你，信任你', '狗狗打招呼，本来就先闻屁股', '尾巴根自己够不着：求你挠挠', '推测：背靠着你，脸朝外帮你放哨']
        .forEach((s, i) => L(() => pill(s, 540, 400 + i * 125, 42, '#ffffff', INK, lt - 1.2 - i * 0.9)));
      L(() => { if (lt > 4.9) { ctx.globalAlpha = smooth((lt - 4.9) / 0.4); txt('（要是总在地上蹭屁股，可能是肛门腺问题，记得看兽医）', 540, 920, 30, '#ffffff', INK, 7); ctx.globalAlpha = 1; } });
      camPos = [0, 2.1, 7.2]; camTgt = [0, 1.65, 0];
      capDelays = [0.4, 0.7];
      break;
    }
    case 'scratch': {   // 和好: 她转回来挠尾巴根, 狗后腿自己蹬起来
      const back_ = smooth(lt / 0.6), gyaw = lerp(GY - Math.PI, GY, back_);
      const reach = smooth((lt - 0.7) / 0.4);
      poseGirl(G, gyaw, gt, { happy: lt > 1.0, armRX: lerp(-0.5, -1.25, reach), armLX: -0.6, headYaw: 0 }, 1, 0.25 * reach);
      const hand = girl.hand(1, new THREE.Vector3());
      girl.arms[1].rotation.x += lt > 1.1 ? 0.13 * Math.sin(gt * 16) : 0;   // 挠挠
      const DX = 1.75 - 0.15 * reach;
      placeDog(at(DX), R90, gt, { wag: lt > 1.1 ? 4.5 : 1.5, eyes: lt > 1.1 ? 'happy' : 'normal', tongue: true, perk: 0.4, pitch: lt > 1.2 ? -0.25 : 0, headYaw: lt > 1.1 ? -0.4 : -0.6, look: -0.8 });
      if (lt > 1.3) legKick(gt, smooth((lt - 1.3) / 0.2));
      hearts.forEach((h, i) => { if (lt < 1.6) return; h.visible = true; const u = ((lt - 1.6) * 0.45 + i / 14) % 1; h.position.set(-0.4 + Math.sin(i * 2.1) * 1.3, 0.8 + u * 2.4, 0.7 + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [-0.1, 1.5, 7.4]; camTgt = [-0.3, 0.95, 0.8]; camera.fov = 40;
      L(() => { const [x, y] = proj(dog.raw.legs[2], [0, -0.3, 0.3]); pop('哒哒哒', x + 80, y + 30, 50, MINT, lt - 1.4, 3); });
      L(() => pill('挠痒反射：后腿自己蹬起来了', 540, 1340, 42, MINT, '#fff', lt - 1.9));
      capDelays = [0.4, 1.3];
      break;
    }
    case 'callback': {   // 回扣: 同开头机位. 它又倒着走过来, 这次她笑着接住挠挠
      const s = steps((lt - 0.1) / 1.2, 3);
      const DX = lerp(3.3, 1.75, s);
      const reach = smooth((lt - 0.9) / 0.4);
      poseGirl(G, R90, gt, { happy: true, armRX: lerp(-0.5, -1.25, reach), armLX: lerp(-0.5, -1.0, reach), headYaw: 0, tilt: -0.2 * smooth((lt - 1.6) / 0.4) }, 1, 0.25 * reach);
      girl.arms[1].rotation.x += lt > 1.4 ? 0.13 * Math.sin(gt * 16) : 0;
      placeDog(at(DX), R90, gt, { walk: lt < 1.3 ? 1 : 0, walkHz: 12, wag: lt > 1.4 ? 4.5 : 2, eyes: lt > 1.4 ? 'happy' : 'normal', tongue: true, perk: 0.5, pitch: lt > 1.5 ? -0.2 : 0, headYaw: -0.3, look: -0.8 });
      if (lt > 1.6) legKick(gt, smooth((lt - 1.6) / 0.2));
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-0.2 + Math.sin(i * 2.1) * 1.6, 0.6 + u * 2.6, 0.9 + Math.cos(i) * 0.5); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
      hcam();
      L(() => { if (lt < 1.3) { const [x, y] = proj(dog.root, [0, 1.6, -0.6]); pop('哔～', x, y, 50, LAV, lt - 0.1, 1.2); } });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('接住啦', clamp(x, 220, 860), y - 20, 50, PINK, lt - 1.3); });
      capDelays = [0.3, 1.2];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      placeDog([0.85, 0, 0.4], -0.4 + 0.15 * Math.sin(lt * 1.2), gt, { hop: 0.7, eyes: 'happy', tilt: 0.3 * Math.sin(lt * 2), wag: 3, perk: 0.5 });
      dog.root.scale.setScalar(0.9);
      poseGirl([-0.8, 0, 0], 0.3, gt, { wave: true, happy: true }, 0);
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
  const hand = 0.08;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'sulk') { const k = smooth((lt - 1.6) / 0.6) * (1 - 0.6 * smooth((lt - 3.6) / 0.6)); ctx.fillStyle = `rgba(30,16,40,${0.36 * k})`; ctx.fillRect(0, 0, W, H); }   // 情绪低谷: 压暗
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 500); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -150, 900, 300, 36); ctx.fill();
    txt('狗狗为啥总把屁股对着你？', 0, -58, 70, INK); txt('是嫌弃你吗？', 0, 54, 86, '#3f7fd6'); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它把屁股对着你', 540, 470, 74, '#ffffff', '#c23f74', 12);
    txt('是把后背交给了你', 540, 580, 74, '#ffffff', '#c23f74', 12);
    txt('你家狗也爱怼屁股吗？', 540, 720, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 825, 56, '#3f7fd6', '#ffffff', 10);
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
