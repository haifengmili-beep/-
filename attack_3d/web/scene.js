// 《猫突然攻击你，是为什么？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 偷袭起, 偷袭止, 字幕, 英文, 原因, 信号]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.6, 'feet', 0, 1, '原因1：你的脚在动\n在猫眼里像一只小猎物', 'Reason 1: Moving feet look like prey to a cat.', '捕猎本能', '屁股扭一扭'],
  [3.6, 'pet', 1, 3, '原因2：摸太久了\n舒服慢慢变成了烦', 'Reason 2: Too much petting. Nice turns into annoying.', '摸过头了', '尾巴猛甩'],
  [3.4, 'belly', 3, 6, '原因3：露肚子不等于让你摸\n一摸就抱住蹬腿', 'Reason 3: A belly-up cat is not asking for a belly rub.', '防御反射', '翻身露肚子'],
  [3.6, 'window', 6, 10, '原因4：看到窗外的野猫\n打不着它，就打你', "Reason 4: Redirected aggression. Can't reach that cat, so it swats you.", '转移攻击', '盯窗外+炸毛'],
  [3.2, 'scare', 10, 15, '原因5：被吓到了\n先出手保护自己', 'Reason 5: Scared. Defend first, think later.', '害怕自卫', '飞机耳+哈气'],
  [3.4, 'pain', 15, 21, '原因6：身上哪里疼\n一碰到就咬', 'Reason 6: Something hurts. Touch it and it bites.', '身体疼痛', '碰某处就咬'],
  [3.8, 'energy', 21, 99, '原因7：精力太多没处用\n你就是最好的玩具', "Reason 7: Too much energy, and you're the best toy around.", '精力过剩', '半夜跑酷'],
  [4.8, 'why', 0, 0, '大多数“突然”攻击，之前都有信号\n甩尾、飞机耳、瞳孔放大、身体僵住', 'Most "sudden" attacks come with warnings: tail lashing, flat ears, big pupils, a stiff body.', '', ''],
  [4.8, 'back', 99, 99, '用逗猫棒陪它玩够，别用手脚逗它\n它扑的是玩具，蹭的是你', 'Play with a wand toy, not your hands. It pounces the toy and cuddles you.', '和好啦', '陪玩够了'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家猫天天偷袭我脚', '摸着摸着就咬', '肚子陷阱！', '原来是这样', '半夜跑酷+1', '被咬过的举手', '猫：我只是在玩',
  '哈哈哈哈哈', 'awsl', '涨知识了', '脚踝已阵亡', '突然袭击！', '我家那只一模一样', '下次不用手逗了'];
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
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#9fb4ff', 0, 14); moon.position.set(1.4, 3.2, -1.6); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 + 道具
const room = new THREE.Group(); scene.add(room);
const windowTex = canvasTex(512, 384, () => {});
const glassMat = new THREE.MeshBasicMaterial({ map: windowTex });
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
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sill = box(2.9, 0.14, 0.9, '#ffffff', 0.04); sill.position.set(1.4, 2.08, -2.95); room.add(sill);
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.0); room.add(sr);
  for (const x of [-3.15, -0.05]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.3, -0.9]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 (撑着窗台) + 绿植
  for (const x of [2.3, 3.2]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.0); room.add(p); }
  const pl = box(1.4, 0.18, 0.9, '#c9b3f0', 0.05); pl.position.set(2.75, 0.09, -2.0); room.add(pl);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.0, 0.25, 0.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.12 + i * 0.05, 0.85, 0.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 窗外: 马卡龙小城 + 来挑衅的橘色野猫
function drawWindow(t, stranger) {
  const g = windowTex.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let k = 0; k < 3; k++) { const cx = ((k * 190 + t * 18) % 640) - 60; g.beginPath(); g.ellipse(cx, 60 + k * 26, 50, 18, 0, 0, 7); g.fill(); }
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  if (stranger > 0) {   // 橘猫从窗台下探出头
    const y = lerp(h + 20, h - 150, smooth(stranger)), x = 300 + 10 * Math.sin(t * 3);
    g.fillStyle = '#f0a040';
    g.beginPath(); g.moveTo(x - 70, y - 40); g.lineTo(x - 52, y - 100); g.lineTo(x - 20, y - 50); g.fill();
    g.beginPath(); g.moveTo(x + 70, y - 40); g.lineTo(x + 52, y - 100); g.lineTo(x + 20, y - 50); g.fill();
    g.beginPath(); g.roundRect(x - 80, y - 60, 160, 150, 22); g.fill();
    g.fillStyle = '#d07a24'; for (const dx of [-30, 0, 30]) g.fillRect(x + dx - 6, y - 60, 12, 30);
    g.fillStyle = '#2a1a10'; g.fillRect(x - 50, y - 10, 30, 20); g.fillRect(x + 20, y - 10, 30, 20);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 20, y + 40); g.lineTo(x, y + 30); g.lineTo(x + 20, y + 40); g.stroke();
  }
  windowTex.needsUpdate = true;
}
// 书 (被吓到那段从手里掉下来)
const book = box(0.5, 0.12, 0.38, '#5c8fe0', 0.03); scene.add(book);
// 一只手 (近景: 摸猫/摸肚子/摸到疼的地方); 掌心在原点, 手臂往 -z 伸
const hand = new THREE.Group(); scene.add(hand);
{
  const skin = std('#f7d3bd');
  const palm = box(0.36, 0.14, 0.38, skin, 0.06); hand.add(palm);
  for (let i = 0; i < 4; i++) { const f = box(0.075, 0.09, 0.26, skin, 0.03); f.position.set(-0.13 + i * 0.087, -0.01, 0.29 - Math.abs(i - 1.5) * 0.03); hand.add(f); }
  const th = box(0.08, 0.09, 0.2, skin, 0.03); th.position.set(-0.22, 0, 0.08); th.rotation.y = 0.6; hand.add(th);
  const arm = box(0.26, 0.22, 1.6, skin, 0.08); arm.position.z = -0.95; hand.add(arm);
  const cuff = box(0.34, 0.3, 0.6, '#a8d5a2', 0.1); cuff.position.z = -1.9; hand.add(cuff);
  const cuffW = box(0.36, 0.32, 0.08, '#ffffff', 0.03); cuffW.position.z = -1.6; hand.add(cuffW);
}
// 逗猫棒
const wand = new THREE.Group(); scene.add(wand);
wand.add(box(0.05, 0.05, 1.3, '#c58a5a', 0.02));
const feather = new THREE.Group(); scene.add(feather);
for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(0.06, 0.38, 6), std(['#ff7aa8', '#ffd34d', '#7fd0ff', '#ff7aa8', '#b28cff'][i])); f.rotation.z = (i - 2) * 0.35; f.position.y = 0.16; feather.add(f); }
const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: '#ffffff' })); scene.add(string);
// 疼痛提示: 一团红光
const ouch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff3355', transparent: true, opacity: 0.6, depthWrite: false }));
scene.add(ouch);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 造型 G: 外翘短发 + 樱桃发箍 · 樱桃卫衣 + 阔腿裤; 小猫戴同款发箍 + 樱桃领巾
const catG = makeCatFor('G'); scene.add(catG.root);
const cat = { root: catG.root, bodyPivot: catG.raw.bodyPivot, legs: catG.raw.legs, tailBase: catG.raw.tailBase, update: (t, o) => catG.update(t, o) };
const girl = makeGirl('G'); scene.add(girl.root);
const person = { root: girl.root, update(t, o) { girl.root.visible = true; girl.update(t, o); } };
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// 猫的额外姿势 (在 cat.update 之后叠加)
function crouch(t, k, wiggle = 0) {          // 压低身子 + 屁股扭扭
  cat.bodyPivot.position.y -= 0.22 * k;
  cat.bodyPivot.rotation.x = -0.12 * k;
  cat.bodyPivot.position.x = wiggle * 0.07 * Math.sin(t * 22);
  cat.bodyPivot.rotation.y = wiggle * 0.08 * Math.sin(t * 22);
}
function swipe(t, k, side = 0) {             // 抬爪拍
  cat.legs[side].rotation.x = -k * (1.5 + 0.45 * Math.sin(t * 24));
}
function puff(k) {                           // 炸毛弓背
  cat.bodyPivot.scale.multiplyScalar(1 + 0.12 * k);
  cat.bodyPivot.position.y += 0.12 * k;
  cat.tailBase.scale.setScalar(1 + 0.7 * k);
}
const lash = (amp, hz) => ({ mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.5, amp, hz, curl: 0.04 });
function resetCat() {
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  cat.bodyPivot.rotation.set(0, 0, 0); cat.bodyPivot.position.set(0, 0, 0); cat.tailBase.scale.setScalar(1);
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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function burst(x, y, age, col = RED) {      // 冲击线
  if (age < 0 || age > 0.6) return;
  const a = 1 - age / 0.6; ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5 + 0.3, r0 = 60 + age * 160, r1 = r0 + 60;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , why, sign] = sc;
  if (!why) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('被偷袭次数', x, y, 46, '#fff', INK, 8, 'left');
  txt('S N E A K   A T T A C K S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('次', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`原因: ${why}`, `信号: ${sign}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 220, 48, 24); ctx.fill();
  txt(isBack ? '和好啦' : '+1 偷袭', x + 110, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.energy], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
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
let shakeExtra = 0;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  wand.visible = feather.visible = string.visible = false; hearts.forEach(h => h.visible = false);
  hand.visible = false; book.visible = false; ouch.visible = false;
  resetCat(); shakeExtra = 0;
  camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; moon.intensity = 0; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  drawWindow(gt, 0);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      cat.root.position.set(0.85, 0, 0.6); cat.root.rotation.y = -0.35;
      cat.update(gt, { dropY: drop(lt), yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), look: Math.sin(lt * 1.5) });
      crouch(gt, smooth((lt - 1.2) / 0.4), lt > 1.6 ? 1 : 0);
      person.root.position.set(-0.95, 0, 0.2); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'feet': {   // 主人走过, 猫从沙发后埋伏, 扑脚踝
      const walk = clamp(lt / 2.0);
      const px = lerp(-2.4, 0.3, walk);
      person.root.position.set(px, 0, 0.6); person.root.rotation.y = lt < 2.05 ? 1.2 : 0.4;
      const hit = lt > 2.25;
      person.update(lt, { shock: hit, headYaw: hit ? -0.5 : 0.1, walk: lt < 2.0 });
      if (lt < 2.0) person.root.position.y += 0.06 * Math.abs(Math.sin(lt * 9));
      const leap = smooth((lt - 1.85) / 0.4);
      const cx = lerp(1.8, px + 0.75, leap), cz = lerp(-1.2, 0.75, leap);
      cat.root.position.set(cx, Math.sin(Math.PI * leap) * 1.0, cz);
      cat.root.rotation.y = lt < 1.85 ? -1.0 - 0.3 * walk : -1.5;
      cat.update(gt, { tails: lash(0.35, 2.6), yaw: lt < 1.85 ? -0.3 + 0.2 * walk : 0, look: lt < 1.85 ? -1 : 0, ears: lt < 1.85 ? 0.3 : 0 });
      if (lt < 1.85) crouch(gt, 1, lt > 0.9 ? 1 : 0);
      if (hit) { swipe(gt, 1, 0); swipe(gt + 0.1, 1, 1); }
      camPos = [0.2, 2.6, 12.5]; camTgt = [-0.4, 1.2, 0];
      L(() => { if (lt > 0.4 && lt < 1.85) { const [x, y] = proj(cat.root, [0, 2.1, 0]); pill('埋伏中…', x, y, 40, LAV, '#fff', lt - 0.4); } });
      L(() => { if (lt > 0.9 && lt < 1.85) { const [x, y] = proj(cat.root, [0.3, 0.9, -1.2]); pop('扭扭', x + 40, y, 50, PINK, lt - 0.9); } });
      L(() => { if (hit) { const [x, y] = proj(person.root, [0, 0.4, 0]); burst(x, y, lt - 2.25); pop('偷袭！', 540, 700, 120, RED, lt - 2.25); } });
      if (hit) shakeExtra = 0.05 * (1 - clamp((lt - 2.25) / 0.5));
      break;
    }
    case 'pet': {    // 摸头: 先舒服, 尾巴越甩越快, 耳朵后压, 咬一口
      cat.root.position.set(0, 0, 0); cat.root.rotation.y = 0.35;
      const annoy = smooth((lt - 0.9) / 1.3), bite = lt > 2.35;
      cat.update(gt, { eyes: lt < 0.9 ? 'happy' : 'normal', ears: annoy, tails: lash(0.12 + 0.5 * annoy, 1.2 + 3.5 * annoy),
        yaw: bite ? 0.7 : 0.05, pitch: bite ? -0.1 : 0.12 * Math.sin(lt * 4) * (1 - annoy), mouth: bite ? 'o' : (annoy > 0.5 ? 'flat' : 'w'), look: bite ? 1 : 0 });
      hand.visible = true;
      const pull = smooth((lt - 2.45) / 0.25);
      const stroke = lt < 2.35 ? 0.18 * Math.sin(lt * 5) : 0;
      hand.position.set(0.35 + pull * 1.8, 1.92 + 0.03 * Math.abs(Math.sin(lt * 5)) + pull * 0.6, 0.05 + stroke + pull * 0.8);
      hand.rotation.set(0.15, 1.9, 0);
      camPos = [1.8, 2.9, 10.5]; camTgt = [0.4, 1.5, 0];
      L(() => { if (lt > 0.1) { const [x, y] = proj(cat.root, [0, 2.3, 0.2]); pill('舒服~', x - 180, y - 40, 40, MINT, '#fff', lt < 1.0 ? lt - 0.1 : -1); } });
      L(() => { const [x, y] = proj(cat.root, [0, 1.0, -1.6]); pill('尾巴甩得越来越快', x, y + 120, 38, PINK, '#fff', lt - 1.0); });
      L(() => pill('耳朵往后压', 760, 1000, 38, LAV, '#fff', lt - 1.6));
      L(() => { if (bite) { const [x, y] = proj(hand, [0, 0, 0]); burst(x, y, lt - 2.35); pop('嗷呜！', 540, 640, 120, RED, lt - 2.35); } });
      if (bite) shakeExtra = 0.04 * (1 - clamp((lt - 2.35) / 0.4));
      break;
    }
    case 'belly': {  // 翻身露肚子 → 手伸过去 → 抱住蹬腿
      const roll = smooth(lt / 0.6);
      cat.root.position.set(0, 0.52 * roll, 0); cat.root.rotation.set(0, 0.4, 1.75 * roll);
      const grab = lt > 1.7;
      cat.update(gt, { eyes: grab ? 'normal' : 'happy', ears: grab ? 0.8 : 0, tails: lash(grab ? 0.6 : 0.15, grab ? 4 : 1.2),
        yaw: grab ? 0.4 : 0, pitch: 0, tilt: -0.3, mouth: grab ? 'o' : 'w' });
      hand.visible = true;
      const reach = smooth((lt - 0.7) / 0.9), kick = grab ? 1 : 0;
      hand.position.set(-0.75 + 0.05 * kick * Math.sin(gt * 30), lerp(2.6, 1.05, reach), lerp(2.2, 0.15, reach));
      hand.rotation.set(1.0, 0.25, 0);
      if (grab) { cat.legs.forEach((l, i) => { l.rotation.x = -1.2 + 0.5 * Math.sin(gt * 26 + i * 2); }); }
      camPos = [-0.8, 4.6, 8.5]; camTgt = [-0.3, 0.9, 0];
      L(() => pill('露肚子 = 信任你', 540, 1250, 42, MINT, '#fff', lt < 2.0 ? lt - 0.5 : -1));
      L(() => { if (grab) { const [x, y] = proj(hand, [0, 0, 0]); burst(x, y, lt - 1.7); pop('陷阱！', 540, 640, 120, RED, lt - 1.7); } });
      L(() => pill('≠ 想让你摸肚子', 540, 1250, 42, PINK, '#fff', lt - 2.1));
      if (grab) shakeExtra = 0.03;
      break;
    }
    case 'window': { // 猫在窗台盯着野猫炸毛, 手伸过来就被拍
      const s = smooth((lt - 0.2) / 0.6); drawWindow(gt, s);
      const angry = smooth((lt - 0.8) / 0.5), hit = lt > 2.3;
      cat.root.position.set(1.4, 2.15, -2.85); cat.root.rotation.y = hit ? 0.2 : Math.PI - 0.25;
      cat.root.scale.setScalar(0.62);
      cat.update(gt, { ears: angry, tails: lash(0.2 + 0.5 * angry, 1.5 + 3 * angry), mouth: hit || angry > 0.6 ? 'o' : 'w', yaw: hit ? -0.4 : 0.1 * Math.sin(lt * 3) });
      puff(angry);
      if (hit) swipe(gt, 1, 1);
      hand.visible = lt > 1.6;
      const reach = smooth((lt - 1.6) / 0.6), pull = smooth((lt - 2.45) / 0.25);
      hand.position.set(lerp(-0.6, 0.85, reach) - pull * 0.8, 2.6, lerp(0.2, -2.35, reach) + pull * 1.0);
      hand.rotation.set(0.2, 2.4, 0);
      const look = smooth((lt - 0.6) / 0.6);
      camPos = [lerp(1.4, 3.6, look), 3.2, lerp(3.8, 2.4, look)]; camTgt = [1.4, 2.8, -2.9];
      camera.fov = 42;
      L(() => { const v = new THREE.Vector3(1.75, 2.75, -3.38); v.project(camera); pop('喵？', (v.x + 1) / 2 * W, (1 - v.y) / 2 * H - 60, 64, '#f0a040', lt - 0.7); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.8, 0]); pop('哈——！', x - 40, y, 64, RED, lt - 1.1); });
      L(() => { if (hit) { const [x, y] = proj(hand, [0, 0, 0]); burst(x, y, lt - 2.3); pop('啪！', x, y - 120, 110, RED, lt - 2.3); } });
      L(() => pill('火气还没消，转到你身上', 540, 1250, 40, PINK, '#fff', lt - 2.6));
      if (hit) shakeExtra = 0.04 * (1 - clamp((lt - 2.3) / 0.4));
      break;
    }
    case 'scare': {  // 书掉地上, 猫吓得跳起来炸毛哈气
      person.root.position.set(-1.2, 0, 0.0); person.root.rotation.y = 0.5;
      const fall = clamp((lt - 0.4) / 0.4), bang = lt > 0.8;
      person.update(lt, { shock: bang, reach: !bang, headYaw: bang ? 0.4 : 0.2 });
      book.visible = true; book.position.set(-0.35, lerp(1.9, 0.06, fall * fall), 0.55); book.rotation.set(fall * 1.6, 0.3, fall * 0.8);
      if (bang) book.rotation.set(0, 0.3, 0);
      const jump = clamp((lt - 0.85) / 0.45);
      cat.root.position.set(1.1, Math.sin(Math.PI * jump) * 1.1, 0.6); cat.root.rotation.y = -0.8;
      const scared = smooth((lt - 0.85) / 0.25);
      cat.update(gt, { ears: scared, eyes: lt > 0.85 && lt < 1.3 ? 'dot' : 'normal', mouth: scared > 0.5 ? 'o' : 'w', tails: lash(0.3, 3), yaw: -0.2 });
      puff(scared);
      if (lt > 1.9) swipe(gt, 1, 0);
      camPos = [0, 2.4, 11.5]; camTgt = [0, 1.2, 0.3];
      L(() => { if (bang) { const [x, y] = projW(-0.35, 0.1, 0.55); burst(x, y, lt - 0.8, '#ffb000'); pop('啪嗒！', x, y - 120, 90, '#ffb000', lt - 0.8); } });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('哈——！', x, y, 80, RED, lt - 1.3); });
      L(() => pill('先拍了再说', 540, 1250, 42, PINK, '#fff', lt - 2.0));
      if (bang) shakeExtra = 0.05 * (1 - clamp((lt - 0.8) / 0.5));
      break;
    }
    case 'pain': {   // 手摸到后腿, 那里疼 → 回头就咬
      cat.root.position.set(0, 0, 0); cat.root.rotation.y = -0.6;
      const touch = smooth((lt - 0.4) / 0.8), bite = lt > 1.7;
      cat.update(gt, { ears: bite ? 0.9 : 0.2, yaw: bite ? -1.05 : 0, pitch: bite ? 0.15 : 0, mouth: bite ? 'o' : 'flat', look: bite ? -1 : 0, tails: lash(0.3, 2.4) });
      cat.root.updateMatrixWorld();
      const hip = new THREE.Vector3(0.56, 0.7, -0.85).applyMatrix4(cat.root.matrixWorld);
      ouch.visible = lt > 1.2; ouch.position.copy(hip); ouch.scale.setScalar(1 + 0.25 * Math.sin(gt * 12)); ouch.material.opacity = 0.35 + 0.25 * Math.sin(gt * 12);
      hand.visible = true;
      const pull = smooth((lt - 1.85) / 0.25);
      hand.position.set(lerp(2.4, hip.x + 0.25, touch) + pull * 1.2, hip.y + 0.15 + pull * 0.4, lerp(1.4, hip.z + 0.35, touch) + pull * 0.6);
      hand.lookAt(hip.x - 0.4, hip.y - 0.1, hip.z - 0.2);
      camPos = [1.6, 2.8, 9.8]; camTgt = [0.3, 1.1, -0.3];
      L(() => { if (lt > 1.2) { const [x, y] = projW(hip.x, hip.y + 0.5, hip.z); pill('这里疼', x + 40, y - 40, 40, RED, '#fff', lt - 1.2); } });
      L(() => { if (bite) { const [x, y] = proj(hand, [0, 0, 0]); burst(x, y, lt - 1.7); pop('咬！', 540, 660, 120, RED, lt - 1.7); } });
      L(() => pill('平时很乖却突然爱咬人？带去看兽医', 540, 1250, 36, SKY, '#fff', lt - 2.2));
      if (bite) shakeExtra = 0.04 * (1 - clamp((lt - 1.7) / 0.4));
      break;
    }
    case 'energy': { // 半夜: 猫绕圈跑酷, 躲沙发后, 扑主人
      const night = smooth(lt / 0.4);
      hemi.intensity = lerp(1.5, 0.35, night); hemi.color.set('#b8b4ff'); sun.intensity = lerp(2.3, 0.2, night); moon.intensity = 6 * night;
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#2a3a70'), night));
      setSky('#2a2d6b', '#5a4c9a');
      person.root.position.set(-0.3, 0, -0.6); person.root.rotation.y = 0.2;
      const jump = lt > 2.6;
      person.update(lt, { shock: jump, headYaw: jump ? 0.5 : -0.2 });
      if (lt < 2.2) {   // 绕地毯跑圈
        const a = lt * 4.2;
        cat.root.position.set(0.4 + 1.9 * Math.cos(a), 0.12 * Math.abs(Math.sin(lt * 14)), 0.9 + 1.0 * Math.sin(a));
        cat.root.rotation.y = -a; cat.root.rotation.z = 0.15;
        cat.update(gt, { walk: 2.2, tails: lash(0.5, 3), ears: 0.4, look: 1 });
        cat.legs.forEach((l, i) => { l.rotation.x = 1.0 * Math.sin(gt * 22 + i * Math.PI); });
      } else {
        const leap = smooth((lt - 2.3) / 0.35);
        cat.root.position.set(lerp(1.9, 0.45, leap), Math.sin(Math.PI * leap) * 1.3, lerp(1.0, -0.1, leap)); cat.root.rotation.y = -1.6;
        cat.update(gt, { tails: lash(0.6, 4), ears: 0.3 });
        if (lt < 2.3) crouch(gt, 1, 1);
        if (jump) { swipe(gt, 1, 0); swipe(gt + 0.1, 1, 1); }
      }
      camPos = [0.4, 2.6, 12.5]; camTgt = [0.3, 1.2, 0.3];
      shakeExtra = 0.015 + (jump ? 0.04 : 0);
      L(() => pop('凌晨3点', 760, 470, 64, '#c8b8ff', lt - 0.3));
      L(() => { if (lt < 2.2) { const [x, y] = proj(cat.root, [0, 2.1, 0]); pop('冲冲冲', x, y, 54, '#ffe14a', lt - 0.6); } });
      L(() => { if (jump) { const [x, y] = proj(person.root, [0, 0.5, 0]); burst(x, y, lt - 2.6); pop('又来！', 540, 680, 130, RED, lt - 2.6); } });
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), tails: lash(0.3, 1.5) });
      ['会动的东西 → 想扑', '不舒服 → 先发警告', '警告没被看懂 → 出手', '看到信号 → 停手、后退']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {   // 用逗猫棒陪玩, 扑的是羽毛; 玩够了来蹭你
      person.root.position.set(-0.9, 0, -0.6); person.root.rotation.y = 0.35;
      const play = lt < 2.8;
      person.update(lt, { reach: play, headYaw: 0.3 });
      if (play) {
        const fx = 0.6 + 0.7 * Math.sin(lt * 3.1), fy = 0.35 + 0.4 * Math.abs(Math.sin(lt * 4.3)), fz = 0.7 + 0.25 * Math.cos(lt * 2.4);
        feather.position.set(fx, fy, fz); feather.rotation.z = 0.6 * Math.sin(lt * 7);
        wand.visible = feather.visible = string.visible = true;
        wand.position.set(0.15, 1.75, -0.4); wand.lookAt(fx, fy + 0.8, fz);
        wand.updateMatrixWorld();
        const tip = new THREE.Vector3(0, 0, 0.65).applyMatrix4(wand.matrixWorld);
        stringGeo.setFromPoints([tip, feather.position.clone().add(new THREE.Vector3(0, 0.3, 0))]);
        const pounce = Math.max(0, Math.sin(lt * 3.1 * 0.5 * 2));
        cat.root.position.set(fx + 0.1, 0.25 * pounce, fz + 1.2); cat.root.rotation.y = Math.PI - 0.2 * Math.cos(lt * 3.1);
        cat.update(gt, { hop: 0.5, tails: lash(0.3, 2), look: Math.sin(lt * 3.1), lookY: 1 });
        swipe(gt, pounce, 0);
      } else {
        const w = clamp((lt - 2.8) / 1.2);
        cat.root.position.set(lerp(0.9, -0.1, smooth(w)), 0, lerp(1.6, 0.0, w)); cat.root.rotation.y = lerp(Math.PI, -0.9, smooth(w * 1.5));
        cat.update(gt, { eyes: 'happy', walk: w < 1 ? 1 : 0, yaw: -0.3, tilt: 0.3 * Math.sin(lt * 3), tails: lash(0.15, 1) });
        hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-0.4 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.3 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
        hemi.color.set('#ffe6d6');
      }
      camPos = [0.6, 2.6, 12]; camTgt = [0, 1.2, 0.3];
      L(() => { if (play) { const [x, y] = proj(feather, [0, 0.3, 0]); pill('扑这个！', x, y - 80, 40, MINT, '#fff', lt - 0.3); } });
      L(() => { if (!play) { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('蹭蹭', x, y, 64, PINK, lt - 3.2); } });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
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
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 震屏
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = shakeExtra;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * 8 * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * 8 * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如你家猫', 0, -55, 72, INK); txt('突然偷袭你', 0, 50, 88, '#e8455f'); ctx.restore();
    txt('到底是为什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是坏，只是在跟你说话', 540, 560, 62, '#ffffff', '#c23f74', 12);
    txt('你家猫偷袭过你哪里？', 540, 690, 58, INK, '#ffffff', 10);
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
