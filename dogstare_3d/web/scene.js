// 《狗为什么总在你吃饭时盯着你》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeGirl } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 剧本 / 时间线
// [时长, 名字, 盯饭指数起, 止, 字幕, 英文, 招式, 主人防线]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.3, 'track', 1, 10, '第1口：鸡腿往哪走\n它的头就往哪转', 'Bite 1: Wherever the drumstick goes, the head follows.', '头部追踪', '100%'],
  [3.2, 'tilt', 10, 60, '第2口：歪头杀\n头一歪，你的心软一半', 'Bite 2: The head tilt. Half your willpower is gone.', '歪头杀', '80%'],
  [3.6, 'puppy', 60, 300, '第3口：狗狗眼\n眉毛一抬，眼睛又大又委屈', 'Bite 3: Puppy eyes. One brow raise, maximum sadness.', '狗狗眼', '55%'],
  [3.3, 'chin', 300, 1200, '第4口：下巴搁你腿上\n口水开始自动播放', 'Bite 4: Chin on your knee. Drool on autoplay.', '下巴攻击', '30%'],
  [3.2, 'paw', 1200, 5000, '第5口：伸出爪子拍拍你\n“你是不是忘了什么？”', 'Bite 5: The paw tap. "Forgetting something?"', '爪爪提醒', '10%'],
  [3.8, 'max', 5000, 9999, '最终形态：你把鸡腿藏到背后\n它的头也跟到背后', 'Final form: hide it behind your back — the head follows.', '全神贯注', '0%'],
  [5.0, 'why', 0, 0, '它盯的不只是饭：\n闻得到、记得住，还特别会看你', "It's not just the food: it smells it, remembers it, and reads you.", '', ''],
  [5.2, 'back', 9999, 9999, '其实它也爱看你\n你们对视时，彼此的催产素都会升高', 'Looking into each other’s eyes raises oxytocin — in both of you.', '对视', '双向沦陷'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.14, 0.4, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff4f2', '#c99bb8', 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const rim = new THREE.DirectionalLight('#ffd6f0', 0.8); rim.position.set(-5, 4, -4); scene.add(rim);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅餐角
const room = new THREE.Group(); scene.add(room);
const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d4955f'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,85,50,${0.18 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(18, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(18, 10), std('#e98fb3'), false, true); backW.position.set(0, 5, -3.4); room.add(backW);
  const skirt = box(18, 0.22, 0.08, '#fff2f6', 0.02); skirt.position.set(0, 0.11, -3.35); room.add(skirt);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(12, 10), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 4.2, 5, 2); room.add(sw); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.5, 3.1, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.5, 4.05], [2.7, 0.16, 1.5, 2.15], [0.16, 2.0, 0.2, 3.1], [0.16, 2.0, 2.8, 3.1], [0.1, 1.8, 1.5, 3.1]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.05, 3.05]) { const c = new THREE.Group(); c.position.set(x, 4.2, -3.2); room.add(c); const m = box(0.45, 2.3, 0.1, '#fff0a8', 0.04); m.position.y = -1.15; c.add(m); curtains.push(c); }
  // 墙上相框 (骨头 / 爪印)
  const frameTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8945a';
    g.beginPath(); g.ellipse(128, 150, 46, 38, 0, 0, 7); g.fill();
    for (const [x, y] of [[70, 90], [106, 62], [150, 62], [186, 90]]) { g.beginPath(); g.ellipse(x, y, 18, 22, 0, 0, 7); g.fill(); }
  });
  const fr = box(1.0, 1.0, 0.08, '#ffffff', 0.03); fr.position.set(-2.0, 3.3, -3.34); room.add(fr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.82), new THREE.MeshBasicMaterial({ map: frameTex })); pic.position.set(-2.0, 3.3, -3.29); room.add(pic);
  // 柜子 + 绿植
  const cab = box(1.8, 1.0, 0.7, '#fff2f6', 0.06); cab.position.set(-2.4, 0.5, -2.9); room.add(cab);
  for (const x of [-2.85, -1.95]) { const k = box(0.08, 0.08, 0.06, '#f6c64a', 0.02); k.position.set(x, 0.65, -2.53); room.add(k); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.13, 0.9, 0.13, '#5aae73', 0.04); l.position.set(3.05 + i * 0.05, 0.9, -2.6); l.rotation.z = -0.7 + i * 0.23; room.add(l); }
  // 蓝色圆地毯 + 奶油色边 (参考截图)
  const rugB = mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.02, 64), std('#f2dfb4'), false, true); rugB.position.set(0, 0.01, 0.4); room.add(rugB);
  const rugT = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.03, 64), std('#a9cfe6'), false, true); rugT.position.set(0, 0.015, 0.4); room.add(rugT);
}
// 凳子 + 小圆桌 + 一盘鸡腿 + 狗碗
const stool = new THREE.Group(); room.add(stool);
{ const s = box(0.7, 0.36, 0.62, '#f7b3c8', 0.1); s.position.y = 0.18; stool.add(s); const c = box(0.74, 0.08, 0.66, '#fff2f6', 0.04); c.position.y = 0.39; stool.add(c); }
const table = new THREE.Group(); room.add(table);
const plateDrums = [];
{
  const top = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 40), std('#fff6ea')); top.position.y = 0.86; table.add(top);
  const leg = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.84, 16), std('#d9a6e8')); leg.position.y = 0.43; table.add(leg);
  const ft = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.05, 32), std('#d9a6e8')); ft.position.y = 0.025; table.add(ft);
  const plate = mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.05, 40), std('#ffffff', { roughness: 0.35 })); plate.position.y = 0.93; table.add(plate);
  const rimP = mesh(new THREE.TorusGeometry(0.34, 0.02, 8, 40), std('#8fc6f5')); rimP.rotation.x = Math.PI / 2; rimP.position.y = 0.955; table.add(rimP);
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Group(); d.position.set(-0.12 + i * 0.12, 1.0, -0.05 + (i % 2) * 0.1); d.rotation.set(Math.PI / 2 - 0.2, 0, 0.6 - i * 0.5); table.add(d);
    const m = mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#c9782f', { roughness: 0.55 })); m.scale.set(1, 1.35, 1); d.add(m);
    const b = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8), std('#fff7ee')); b.position.y = -0.18; d.add(b);
    plateDrums.push(d);
  }
  const cup = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 20), std('#f6c64a')); cup.position.set(0.32, 1.0, 0.18); table.add(cup);
}
const dogBowl = new THREE.Group(); room.add(dogBowl);
{ const b = mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.18, 32), std('#9a78d0')); b.position.y = 0.09; dogBowl.add(b);
  const f = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 32), std('#c98a52')); f.position.y = 0.17; dogBowl.add(f); }
// 狗饼干 (骨头形) — 回到温暖段给狗狗
const biscuit = new THREE.Group();
{ const m = std('#e8b070', { roughness: 0.7 }); const b = box(0.24, 0.07, 0.07, m, 0.03); biscuit.add(b);
  for (const [x, y] of [[-0.13, -0.04], [-0.13, 0.04], [0.13, -0.04], [0.13, 0.04]]) { const k = mesh(new THREE.SphereGeometry(0.05, 12, 8), m); k.position.set(x, y, 0); biscuit.add(k); } }
// 口水滩
const puddle = mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshStandardMaterial({ color: '#bfe6ff', roughness: 0.05, transparent: true, opacity: 0.8 }), false, false);
puddle.rotation.x = -Math.PI / 2; scene.add(puddle);
// 科普台子 + 巨型鸡腿
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const bigDrum = new THREE.Group(); scene.add(bigDrum);
{ const m = mesh(new THREE.SphereGeometry(0.42, 24, 16), std('#c9782f', { roughness: 0.5 })); m.scale.set(1, 1.35, 1); m.position.y = 0.5; bigDrum.add(m);
  const b = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 12), std('#fff7ee')); b.position.y = -0.2; bigDrum.add(b);
  for (const sx of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.11, 12, 8), std('#fff7ee')); k.position.set(sx * 0.08, -0.52, 0); bigDrum.add(k); } }

const dog = makeDog(); scene.add(dog.root);
const girl = makeGirl(); scene.add(girl.root);
girl.arms[1].hand.add(biscuit); biscuit.position.set(0, -0.06, 0.06);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(80, [14, 8, 10], '#fff4fa', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);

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
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 4, y - size * 0.78 + 6, w, size * 1.56, size * 0.78); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 12); }
// 狗狗内心 OS 气泡 (白底圆角 + 小尾巴指向说话者)
function bubble(lines, x, y, age, tailX, tailY, size = 46) {
  if (age < 0) return;
  const k = back(age / 0.35); y += 7 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`;
  const w = Math.max(...lines.map((l, i) => { ctx.font = `${i ? size * 0.62 : size}px ${FONT}`; return ctx.measureText(l).width; })) + 70;
  const h = size * 1.5 + (lines.length - 1) * size * 0.85;
  ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -h / 2 + 8, w, h, 34); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.fill();
  const tx = (tailX - x) / k, ty = (tailY - y) / k;
  ctx.beginPath(); ctx.moveTo(-26, h / 2 - 4); ctx.lineTo(clamp(tx * 0.35, -w / 2 + 20, w / 2 - 20), Math.max(h / 2 + 46, ty * 0.35)); ctx.lineTo(26, h / 2 - 4); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.stroke();
  lines.forEach((l, i) => txt(l, 0, -h / 2 + size * 0.78 + i * size * 0.95 + (i ? -size * 0.08 : 0), i ? size * 0.62 : size, i ? '#9a7a94' : INK));
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function speedLines(gt, a) {   // 漫画式集中线
  if (a <= 0) return;
  const r = rng(Math.floor(gt * 15)); ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(66,38,63,0.55)';
  for (let i = 0; i < 70; i++) {
    const ang = r() * Math.PI * 2, r0 = 380 + r() * 220, wd = 0.006 + r() * 0.012;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(ang) * r0, 900 + Math.sin(ang) * r0 * 1.2);
    ctx.lineTo(540 + Math.cos(ang - wd) * 1600, 900 + Math.sin(ang - wd) * 1900); ctx.lineTo(540 + Math.cos(ang + wd) * 1600, 900 + Math.sin(ang + wd) * 1900); ctx.fill();
  }
  ctx.restore();
}
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , move, def] = sc;
  if (!move) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 40, y = 200;
  txt('盯饭指数', x, y, 46, '#fff', INK, 9, 'left');
  txt('S T A R E   L E V E L', x, y + 38, 20, '#fff', INK, 5, 'left');
  const big = name === 'back' ? '♥' : (v >= 9999 ? 'MAX' : String(v));
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  const col = name === 'max' ? '#ffe14a' : '#fff';
  txt(big, x, y + 118, ns, name === 'back' ? '#ff7aa6' : col, INK, 11, 'left');
  [`招式: ${move}`, `主人防线: ${def}`].forEach((l, i) => txt(l, x, y + 196 + i * 44, 34, '#fff', INK, 8, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 268, 230, 50, 25); ctx.fill();
  txt(isBack ? '双向奔赴' : '+1 乞食技能', x + 115, y + 294, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 88, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5b2a4a', 15); });
  let ew = 29; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 88 - 20, ew, '#fff', INK, 7);
}

// ------------------------------------------------------------------ 动作小工具
const HOLD = { sx: -0.75, sz: 0.2, el: -1.25 };
const MOUTH = { sx: -1.2, sz: -0.42, el: -1.85 };
const mixPose = (a, b, k) => ({ sx: lerp(a.sx, b.sx, k), sz: lerp(a.sz, b.sz, k), el: lerp(a.el, b.el, k), sy: lerp(a.sy || 0, b.sy || 0, k) });
// 咬一口: lt 在 [t0, t0+0.9] 内抬到嘴边再放下
const biteK = (lt, t0) => smooth((lt - t0) / 0.25) * (1 - smooth((lt - t0 - 0.6) / 0.3));
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const SIT_Y = -0.38;
let labels = [];
const L = fn => labels.push(fn);
const wp = new THREE.Vector3();

// 标准站位: 女生坐凳子 (左), 狗狗坐地上 (右) 抬头看她
function stdStage() {
  girl.root.position.set(-0.75, 0, 0); girl.root.rotation.y = 0.45;
  stool.position.set(-0.75 - 0.0, 0, -0.08); stool.rotation.y = 0.45; stool.visible = true;
  table.position.set(-1.95, 0, -0.35); table.visible = true;
  dog.root.position.set(0.85, 0, 0.75); dog.root.rotation.y = -0.75; dog.root.scale.setScalar(0.8);
  dogBowl.position.set(1.9, 0, 1.6); dogBowl.visible = true;
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; bigDrum.visible = false; puddle.visible = false;
  dog.root.visible = false; girl.root.visible = false; girl.headG.visible = true; biscuit.visible = false;
  hearts.forEach(h => h.visible = false);
  girl.root.scale.setScalar(1);
  stdStage();
  camera.fov = 30;
  hemi.intensity = 1.55; sun.intensity = 2.3; hemi.color.set('#fff4f2');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i); c.rotation.x = 0.03 * Math.sin(gt * 1.7 + i); });
  let camPos = [0.2, 2.2, 8.4], camTgt = [-0.05, 1.35, 0.2], shake = 0, lines = 0;
  switch (name) {
    case 'title': {
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, armR: HOLD, armL: { sz: 0.15, sx: -0.3, el: -0.8 }, headYaw: 0.15, eyes: 'normal', kick: true });
      dog.update(gt, { dropY: drop(lt - 0.6), yaw: 0.2 * Math.sin(lt * 2), wag: 3, eyes: lt > 1.4 ? 'normal' : 'happy', pitch: -0.15, earUp: lt < 1.3 ? 0.6 : 0 });
      camPos = [0.1, 2.3, 13.5]; camTgt = [0.0, 1.55, 0.2];
      break;
    }
    case 'track': {   // 鸡腿左右晃, 狗头像看网球一样跟着转
      const b = biteK(lt, 0.15);
      const sw = lt > 1.0 ? Math.sin((lt - 1.0) * 3.6) : 0;
      const pose = mixPose({ sx: -1.0, sz: 0.25 + 0.55 * sw, el: -1.0 }, MOUTH, b);
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.92, armR: pose, armL: { sz: 0.15, sx: -0.3, el: -0.8 },
        mouth: b > 0.3 || (lt > 0.4 && lt < 1.0) ? 'chew' : 'smile', headYaw: lt > 1.2 ? 0.55 : 0.1, eyes: lt > 1.2 ? 'side' : 'normal', look: lt > 1.2 ? 1 : 0 });
      const swLag = lt > 1.0 ? Math.sin((lt - 1.0) * 3.6 - 0.45) : 0;
      dog.update(gt, { yaw: -0.05 + 0.5 * swLag, tilt: 0.12 * swLag, pitch: -0.28, look: 0.9 * swLag, lookY: -0.6, wag: 2, noBlink: true });
      camPos = [0.5, 1.9, 10.8]; camTgt = [0.05, 1.35, 0.25];
      L(() => { if (lt > 1.1) { const [x, y] = proj(dog.headG, [0, 1.3, 0.3]); txt(swLag > 0 ? '→' : '←', x + 30, y - 10, 90, LAV, '#fff', 12); } });
      L(() => { const [x, y] = proj(dog.headG, [0, 1.2, 0.3]); bubble(['我就看看'], clamp(x + 120, 260, 820), y - 150, lt - 1.6, x, y); });
      break;
    }
    case 'tilt': {    // 歪头杀
      const b = biteK(lt, 0.1);
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.82, armR: mixPose(HOLD, MOUTH, b), armL: { sz: 0.15, sx: -0.3, el: -0.8 }, mouth: b > 0.3 || (lt > 0.35 && lt < 0.9) ? 'chew' : 'smile', headYaw: 0.4, look: 0.8 });
      const tk = lt > 0.8 ? Math.sin((lt - 0.8) * 2.6) : 0;
      dog.update(gt, { tilt: 0.42 * tk, yaw: 0.25, pitch: -0.3, earUp: Math.max(0, tk) * 0.8, lookY: -0.5, look: -0.3, wag: 2.5, eyes: 'normal' });
      dog.headG.getWorldPosition(wp);
      camPos = [wp.x + 0.6, 1.35, wp.z + 6.4]; camTgt = [wp.x - 0.45, wp.y + 0.1, wp.z - 0.3];
      L(() => { const [x, y] = proj(dog.headG, [0.55, 1.0, 0.2]); pop('？', x, y, 110, LAV, lt - 1.0); });
      L(() => { const [x, y] = proj(dog.headG, [-0.55, 1.0, 0.2]); if (lt > 2.0) pop('？', x, y, 90, PINK, lt - 2.0); });
      L(() => { const [x, y] = proj(dog.headG, [0, 1.3, 0.3]); bubble(['就……一口？'], clamp(x, 300, 780), y - 190, lt - 1.4, x, y); });
      break;
    }
    case 'puppy': {   // 狗狗眼特写
      dog.update(gt, { brow: smooth((lt - 0.4) / 0.6), eyes: lt > 0.4 ? 'puppy' : 'normal', pitch: -0.1, yaw: -0.35, tilt: 0.12 * Math.sin(lt * 1.5), earUp: 0, wag: 0.8, wagAmp: 0.2, tongue: false, lookY: -0.2 });
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.72, armR: HOLD, mouth: 'flat', headYaw: 0.5, look: 1 });
      dog.headG.getWorldPosition(wp);
      // 镜头正对狗脸, 慢慢推
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(dog.headG.getWorldQuaternion(new THREE.Quaternion()));
      const dist = lerp(5.6, 4.6, smooth(lt / dur));
      camPos = [wp.x + fwd.x * dist, wp.y + 0.15, wp.z + fwd.z * dist]; camTgt = [wp.x, wp.y + 0.15, wp.z];
      L(() => pill('冷知识：狗有专门抬眉毛的小肌肉', 540, 1290, 38, SKY, '#fff', lt - 1.9));
      L(() => { if (lt > 2.1) txt('（狼几乎没有）', 540, 1365, 32, '#fff', INK, 7); });
      L(() => bubble(['我已经三天没吃饭了', '（5 分钟前刚吃完）'], 700, 420, lt - 0.9, 600, 700, 48));
      break;
    }
    case 'chin': {    // 狗狗走到膝盖边, 下巴搁上去, 女生把鸡腿举高, 口水往下滴
      table.visible = true;
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.62, armR: HOLD, armL: { sx: -0.6, sz: 0.1, el: -0.9 },
        headPitch: 0.3, headYaw: 0.35, eyes: 'side', look: 1, mouth: 'flat', brow: 1, sweat: lt > 1.8 });
      dog.root.position.set(0.32, 0, 0.42); dog.root.rotation.y = -1.25;
      const dr = smooth((lt - 0.8) / 2.2);
      dog.update(gt, { sit: 0, lean: 0.2, pitch: -0.45, yaw: 0.15, eyes: 'puppy', brow: 1, drool: dr, lookY: -0.9, wag: 2.2, tongue: false });
      dog.drool.getWorldPosition(wp);
      puddle.visible = dr > 0.5; puddle.position.set(wp.x, 0.05, wp.z); puddle.scale.setScalar(smooth((dr - 0.5) / 0.5) * 0.7 + 0.01);
      camPos = [0.6, 1.8, 9.2]; camTgt = [-0.15, 1.5, 0.3];
      L(() => { const [x, y] = proj(dog.drool); pop('滴…', x + 70, y + 60, 64, SKY, lt - 1.6); });
      L(() => { const [x, y] = proj(dog.headG, [0, 1.2, 0.3]); bubble(['腿借我靠一下'], clamp(x + 120, 300, 800), y - 170, lt - 0.7, x, y); });
      break;
    }
    case 'paw': {     // 爪子拍拍膝盖
      table.visible = true;
      const taps = lt > 0.6 ? Math.abs(Math.sin((lt - 0.6) * 5.5)) : 0;
      const shocked = lt > 0.9;
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.52, armR: HOLD, armL: { sx: -0.4, sz: 0.1, el: -0.6 },
        eyes: shocked ? 'shock' : 'normal', mouth: shocked ? 'o' : 'flat', headPitch: 0.3, headYaw: 0.4, sweat: shocked, look: 1 });
      dog.root.position.set(0.5, 0, 0.45); dog.root.rotation.y = -1.25;
      dog.update(gt, { sit: 1, pitch: -0.4, yaw: 0.1, paw: lt > 0.5 ? 0.55 + 0.45 * taps : smooth(lt / 0.5) * 0.5, eyes: 'normal', lookY: -0.8, wag: 3, earUp: 0.3 });
      camPos = [1.1, 1.9, 9.8]; camTgt = [0.0, 1.5, 0.3];
      L(() => { const [x, y] = proj(dog.fronts[1].paw); if (lt > 0.7 && taps > 0.8) pop('拍拍', x, y + 90, 64, ORANGE, 0.3); });
      L(() => { const [x, y] = proj(dog.headG, [0, 1.2, 0.3]); bubble(['你是不是忘了什么？'], clamp(x + 60, 330, 750), y - 170, lt - 1.2, x, y); });
      break;
    }
    case 'max': {
      if (lt < 1.5) {   // 极限特写: 星星眼 + 集中线 + 震屏
        dog.update(gt, { eyes: 'intense', brow: 0, yaw: -0.3, pitch: -0.05, noBlink: true, wag: 6, wagAmp: 0.5, earUp: 0.9, tongue: false });
        girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.5, armR: HOLD });
        dog.headG.getWorldPosition(wp);
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(dog.headG.getWorldQuaternion(new THREE.Quaternion()));
        const dist = lerp(8, 3.6, back(lt / 0.5, 1.2));
        camPos = [wp.x + fwd.x * dist, wp.y + 0.3, wp.z + fwd.z * dist]; camTgt = [wp.x, wp.y + 0.28, wp.z];
        shake = 0.03; lines = smooth(lt / 0.3);
        hemi.color.set('#ffe0f0');
        L(() => pop('盯——', 540, 1280, 150, '#ff3d6e', lt - 0.25));
      } else {          // 鸡腿藏背后, 狗头跟过去
        const u = lt - 1.5;
        girl.root.position.set(-0.3, 0, 0); girl.root.rotation.y = 0; stool.position.set(-0.3, 0, -0.08); stool.rotation.y = 0; table.position.set(-1.6, 0, -0.6);
        const hide = smooth(u / 0.4);
        girl.update(gt, { sit: 1, dropY: SIT_Y, drum: true, bite: 0.5, armR: mixPose(HOLD, { sx: 0.9, sz: 0.25, el: -0.2 }, hide), armL: { sx: -0.3, sz: 0.2, el: -0.6 },
          eyes: 'side', look: 1, headYaw: 0.25 + 0.25 * smooth((u - 1.0) / 0.4), sweat: u > 0.9, mouth: 'flat', brow: 1 });
        const k = smooth((u - 0.35) / 1.2);
        dog.root.position.set(lerp(1.15, 0.95, k), 0, lerp(1.0, -0.15, k)); dog.root.rotation.y = lerp(-0.6, -1.5, k);
        dog.update(gt, { sit: lerp(1, 0.3, k), lean: 0.1 * k, walk: k > 0.02 && k < 0.98 ? 1 : 0, yaw: lerp(0.1, 0.55, k), tilt: 0.25 * k, pitch: -0.1, eyes: 'intense', noBlink: true, wag: 5, earUp: 0.6 });
        camPos = [0.4, 1.9, 10.5]; camTgt = [0.15, 1.3, 0.1];
        L(() => { const [x, y] = proj(dog.headG, [0, 1.2, 0.3]); bubble(['我看到了'], clamp(x + 60, 260, 820), y - 160, u - 1.5, x, y); });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); pop('…', x, y, 90, INK, u - 0.9); });
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(-0.55, 0, 0.3); dog.root.rotation.y = 0.55 + 0.1 * Math.sin(lt * 0.8);
      dog.update(gt, { dropY: drop(lt), yaw: 0.25, pitch: -0.1, tilt: 0.12 * Math.sin(lt * 1.6), eyes: 'normal', look: 0.6, wag: 2.5, earUp: 0.3 });
      bigDrum.visible = true; bigDrum.position.set(1.35, 2.0 + 0.12 * Math.sin(lt * 2), 0.2); bigDrum.rotation.set(0, lt * 0.8, -0.4);
      ['鼻子：嗅觉细胞是人的几十倍', '记性：被喂过一次，就会一直等', '读心：特别会看人的脸和眼神', '长相：抬眉肌让人很难拒绝']
        .forEach((s, i) => L(() => pill(s, 540, 250 + i * 112, 40, '#ffffff', INK, lt - 0.3 - i * 0.75)));
      L(() => {   // 香味飘向鼻子
        const [x0, y0] = proj(bigDrum, [0, 0.5, 0]); const [x1, y1] = proj(dog.nose);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          for (let s = 0; s <= 30; s++) { const u = s / 30, ph = gt * 6 + j * 2;
            const x = lerp(x0, x1, u), y = lerp(y0, y1, u) + (j - 1) * 40 * Math.sin(u * Math.PI) + 18 * Math.sin(u * 12 - ph);
            const vis = clamp((lt - 0.4) * 2 - u * 1.5 + 1); if (vis <= 0) break; s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
          ctx.stroke();
        }
      });
      camPos = [0.2, 2.2, 13.2]; camTgt = [0.3, 1.25, 0];
      break;
    }
    case 'back': {    // 收起鸡腿, 给它自己的狗饼干; 然后对视, 摸摸头, 爱心
      const give = smooth((lt - 0.6) / 0.6), eat = lt > 1.6;
      biscuit.visible = lt > 0.3 && lt < 1.6;
      plateDrums[1].visible = true;
      const petK = smooth((lt - 2.4) / 0.6);
      const armR = lt < 1.6 ? mixPose({ sx: -0.4, sz: 0.25, el: -0.6 }, { sx: -1.25, sz: 0.65, el: -0.35 }, give)
                            : mixPose({ sx: -0.5, sz: 0.3, el: -0.6 }, { sx: -1.55, sz: 0.7, el: -0.6 + 0.12 * Math.sin(gt * 9) }, petK);
      girl.update(gt, { sit: 1, dropY: SIT_Y, drum: false, armR, armL: { sx: -0.3, sz: 0.15, el: -0.7 }, headYaw: 0.55, headPitch: 0.15, look: 0.8,
        eyes: lt > 2.4 ? 'happy' : 'normal', lean: 0.15 * petK });
      dog.root.position.set(lerp(0.95, 0.65, petK), 0, lerp(0.75, 0.55, petK));
      dog.update(gt, { eyes: eat ? 'happy' : 'normal', pitch: eat ? -0.35 : -0.25, wag: eat ? 6 : 3, wagAmp: 0.5, earUp: eat ? 0.4 : 0, hop: lt > 1.6 && lt < 2.4 ? 0.6 : 0 });
      if (lt > 2.4) hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(0.1 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1.2 + u * 3.2, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe9dc');
      camPos = [0.3, 1.95, 10.8]; camTgt = [0.0, 1.35, 0.25];
      L(() => pill('人的饭别乱喂：葡萄、巧克力、洋葱、骨头都危险', 540, 1350, 34, '#e8587e', '#fff', lt - 0.4));
      L(() => { if (lt > 1.6) { const [x, y] = proj(dog.headG, [0, 1.2, 0.3]); bubble(['好吃！'], clamp(x + 40, 260, 820), y - 150, lt - 1.7, x, y); } });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      stool.visible = false; table.visible = false; dogBowl.visible = false;
      girl.root.position.set(-0.75, 0, 0); girl.root.rotation.y = 0.35; girl.root.scale.setScalar(0.9);
      girl.update(gt, { wave: true, armR: { sx: -0.2, sz: 0.25, el: -0.4 }, eyes: 'normal', headYaw: 0.2 });
      dog.root.position.set(0.85, 0, 0.4); dog.root.rotation.y = -0.45; dog.root.scale.setScalar(0.8);
      dog.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), wag: 5, wagAmp: 0.5 });
      camPos = [0, 1.6, 13.5]; camTgt = [0, 2.35, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shake, lines };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shake, lines } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持轻晃
  const close = ['puppy', 'chin'].includes(name) || (name === 'max' && lt < 1.5);
  const push = 1 - 0.05 * (lt / dur) - (close ? 0.05 : 0.12) * (1 - back(lt / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = close ? 0.04 : 0.14;
  pos.x += amp * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (lines > 0) {
    speedLines(gt, lines);
    const vg = ctx.createRadialGradient(540, 900, 300, 540, 900, 1200); vg.addColorStop(0, 'rgba(90,30,80,0)'); vg.addColorStop(1, `rgba(90,30,80,${0.45 * lines})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 320, 40); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -165, 880, 320, 40); ctx.fill();
    txt('假如你每吃一口', 0, -95, 52, '#9a7a94');
    txt('狗狗的眼神就升一级', 0, -15, 74, INK);
    txt('会发生什么？', 0, 80, 84, ORANGE); ctx.restore();
    if (lt > 1.4) { const [x, y] = proj(dog.headG, [0, 1.25, 0.3]); bubble(['开饭了？'], clamp(x + 60, 260, 820), Math.max(y - 150, 760), lt - 1.5, x, y); }
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它盯着你的饭', 540, 470, 72, '#ffffff', '#c23f74', 13);
    txt('其实也一直盯着你', 540, 580, 72, '#ffffff', '#c23f74', 13);
    txt('你家狗狗吃饭时用哪一招？', 540, 720, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 820, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
