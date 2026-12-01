// 《狗狗认定的主人》 3D 科普短片 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makePinkGirl, makeSimplePerson, makeDog, makeSock } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 剧本时间线
// [时长, 名字, 偏心值起, 偏心值止, 字幕, 英文, 证据, 表现]
const SCENES = [
  [3.5, 'title', 0, 0, '', '', '', ''],
  [4.5, 'family', 0, 10, '全家好几口人\n狗狗却总黏着同一个', 'A whole family, yet the dog always sticks to one person.', '直奔你', '其他人被无视'],
  [5.0, 'peek', 10, 30, '信号1：偷看成瘾\n总用余光瞄你，你一动它就知道', 'Sign 1: Side-eye all day. It tracks your every move.', '偷看', '眼神跟着你转'],
  [5.0, 'walk', 30, 50, '信号2：遛弯总回头\n走两步就确认你还在不在', 'Sign 2: On walks it keeps looking back to check on you.', '回头', '怕把你弄丢'],
  [5.0, 'belly', 50, 70, '信号3：一摸就躺\n肯把最软的肚皮亮给你', 'Sign 3: One touch and it flops over, belly up.', '翻肚皮', '秒躺'],
  [5.0, 'sock', 70, 90, '信号4：专偷你的臭袜子\n因为上面全是你的味道', 'Sign 4: It steals your smelly socks. They smell like you.', '偷袜子', '袜子总少一只'],
  [5.0, 'all', 90, 100, '四条全中？\n恭喜，你就是它认定的那个人', 'All four? Congrats, you are its person.', '四条全中', '偏心实锤'],
  [6.0, 'why1', 0, 0, '研究发现：狗对主人的依恋\n很像小朋友对爸爸妈妈', "Studies find a dog's bond with its owner resembles a child's bond with a parent.", '', ''],
  [6.5, 'why2', 0, 0, '“头狼”“臣服”是老说法了\n它盯着你，是在找安全感', '"Alpha" and "submission" are outdated ideas. It watches you for reassurance.', '', ''],
  [5.5, 'who', 0, 0, '谁喂饭、谁陪玩、谁常陪着它\n谁就更容易成为“那个人”', 'Whoever feeds it, plays with it and stays with it tends to become "the one".', '', ''],
  [6.0, 'warm', 100, 100, '它不是把你当老大\n是把你当成了家', "It doesn't see you as the boss. It sees you as home.", '认定你', '离不开你'],
  [4.0, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家狗就是这样', '它只瞄我妈', '袜子小偷实锤', '翻肚皮太可爱了', '原来我是那个人', '狗：别拆穿我', 'awsl', '+1',
  '哈哈哈哈哈', '偷看被抓包', '我家狗只认我爸', '汪！', '四条全中！', '我的袜子去哪了', '破防了', '我是它的家'];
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
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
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
let glassMat, curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping;
  plank.repeat.set(5, 7); const floor = mesh(new THREE.PlaneGeometry(30, 40), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 12; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(18, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.6, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.4, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.4], [2.9, 0.16, 1.4, 2.4], [0.16, 2.1, 0.0, 3.4], [0.16, 2.1, 2.8, 3.4], [0.1, 1.9, 1.4, 3.4]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.25, 3.05]) { const c = box(0.5, 2.6, 0.08, '#fff3c9', 0.04); c.position.set(x, 3.2, -3.2); room.add(c); curtains.push(c); }
  const sofaM = std('#f08a8f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.0, 0.45, -2.6); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.0, 1.2, -3.1); room.add(sr);
  for (const x of [-3.55, -0.45]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.6); room.add(a); }
  for (const x of [-2.7, -1.3]) { const c = box(1.2, 0.25, 1.0, '#ffd27a', 0.1); c.position.set(x, 0.92, -2.5); room.add(c); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.4, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.28 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#a9d3f2'), false, true); rug.position.set(0, 0.015, 0.5); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.02, 48), std('#fbe3a8'), false, true); rug2.position.set(0, 0.01, 0.5); room.add(rug2);
}
// 狗窝
const dogBed = new THREE.Group(); room.add(dogBed); dogBed.position.set(-2.4, 0, 0.6);
{
  const base = box(1.6, 0.16, 1.3, '#9cc3f0', 0.08); base.position.y = 0.08; dogBed.add(base);
  for (const [w, d, x, z] of [[1.6, 0.22, 0, -0.56], [1.6, 0.22, 0, 0.56], [0.22, 1.3, -0.7, 0], [0.22, 1.3, 0.7, 0]]) {
    const r = box(w, 0.36, d, '#7aa8e6', 0.1); r.position.set(x, 0.24, z); dogBed.add(r);
  }
  const cush = box(1.2, 0.1, 0.9, '#ffe0ea', 0.05); cush.position.y = 0.2; dogBed.add(cush);
}
// 袜子们
const SOCK_COLORS = ['#f0789c', '#6fa6ea', '#ffd34d', '#8fd3a6', '#b28cff', '#f0789c', '#6fa6ea', '#ffd34d'];
const socks = SOCK_COLORS.map(c => { const s = makeSock(c); scene.add(s); return s; });
const spareShoe = box(0.3, 0.16, 0.42, '#ee6b86', 0.06); scene.add(spareShoe);
const ball = mesh(new THREE.SphereGeometry(0.22, 32, 20), std('#ffd34d', { roughness: 0.5 })); scene.add(ball);

// ------------------------------------------------------------------ 公园
const park = new THREE.Group(); scene.add(park);
const clouds = [];
{
  const grass = mesh(new THREE.PlaneGeometry(80, 40), std('#86d07a'), false, true); grass.rotation.x = -Math.PI / 2; grass.position.set(8, 0, -5); park.add(grass);
  const path = mesh(new THREE.PlaneGeometry(80, 2.2), std('#f6dcae'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(8, 0.01, 0); park.add(path);
  const r = rng(77), leafC = ['#5cbf6a', '#79d27f', '#4fae6b', '#f39cb4'];
  for (let x = -8; x < 26; x += 2.1 + r() * 1.2) {
    const z = -2.4 - r() * 2.5, s = 0.8 + r() * 0.5;
    const tr = box(0.3 * s, 1.4 * s, 0.3 * s, '#b07a4f', 0.05); tr.position.set(x, 0.7 * s, z); park.add(tr);
    const c1 = box(1.5 * s, 1.1 * s, 1.5 * s, leafC[Math.floor(r() * 4)], 0.25); c1.position.set(x, 1.8 * s, z); park.add(c1);
    const c2 = box(1.0 * s, 0.8 * s, 1.0 * s, leafC[Math.floor(r() * 3)], 0.2); c2.position.set(x + 0.1, 2.6 * s, z); park.add(c2);
    if (r() < 0.6) { const b = box(0.8, 0.5, 0.6, '#5cbf6a', 0.2); b.position.set(x + 1, 0.25, -1.6); park.add(b);
      for (let k = 0; k < 3; k++) { const f = box(0.12, 0.12, 0.12, ['#ff7aa8', '#ffd34d', '#ffffff'][k], 0.03); f.position.set(x + 0.8 + k * 0.2, 0.52, -1.35); park.add(f); } }
  }
  const hc = ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea', '#ffb38a'];
  for (let i = 0; i < 14; i++) {
    const hgt = 3 + r() * 4, hx = -10 + i * 3.2;
    const hs = box(2.6, hgt, 2.0, hc[i % 5], 0.1); hs.position.set(hx, hgt / 2, -10 - r() * 2); park.add(hs);
    const roof = mesh(new THREE.ConeGeometry(1.9, 1.3, 4), std(['#e8588a', '#7aa8e6', '#ee7a3c'][i % 3])); roof.rotation.y = Math.PI / 4; roof.position.set(hx, hgt + 0.65, hs.position.z); park.add(roof);
  }
  for (let i = 0; i < 26; i++) { const p = box(0.12, 0.6, 0.12, '#ffffff', 0.03); p.position.set(-8 + i * 1.3, 0.3, 1.6); park.add(p); }
  const rail = box(34, 0.1, 0.08, '#ffffff', 0.03); rail.position.set(8.9, 0.5, 1.6); park.add(rail);
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = box(1.4 - k * 0.3, 0.7 - k * 0.1, 0.8, '#ffffff', 0.3); b.position.set(k * 0.8 - 0.8, k === 1 ? 0.25 : 0, 0); c.add(b); }
    c.position.set(-6 + i * 5, 7 + (i % 3), -14); park.add(c); clouds.push(c);
  }
}
const leash = new THREE.Mesh(new THREE.BufferGeometry(), std('#e8588a')); leash.castShadow = true; scene.add(leash);

const stage = mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const girl = makePinkGirl(); scene.add(girl.root);
const dog = makeDog(); scene.add(dog.root);
const dad = makeSimplePerson({ shirt: '#7aa8e6', pants: '#56607a', hair: '#2e2430', glasses: true });
const granny = makeSimplePerson({ shirt: '#b28cff', pants: '#7a6a8a', hair: '#d9d4dc', bun: true, scale: 0.92 });
const bro = makeSimplePerson({ shirt: '#ffd34d', pants: '#6fa6ea', hair: '#3a2a22', scale: 0.72 });
const family = [dad, granny, bro]; family.forEach(p => scene.add(p.root));
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparks = makeSparkles(90, [16, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparks);
const petals = makeSparkles(50, [16, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
function bubble(s, x, y, size, age, fg = INK, bg = '#ffffff') {   // 对话气泡 (尾巴朝下)
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.3)); y += 5 * Math.sin(age * 3.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 16, y + h / 2 - 3); ctx.lineTo(x, y + h / 2 + 24); ctx.lineTo(x + 16, y + h / 2 - 3); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 16, y + h / 2); ctx.lineTo(x, y + h / 2 + 24); ctx.lineTo(x + 16, y + h / 2); ctx.stroke();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , ev, side] = sc;
  if (!ev) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 34, y = 190;
  txt('偏心值', x, y, 46, '#fff', INK, 8, 'left');
  txt('W H O \' S   M Y   H U M A N', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`证据：${ev}`, `表现：${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const fin = name === 'warm' || name === 'all';
  ctx.fillStyle = fin ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 250, 48, 24); ctx.fill();
  txt(name === 'warm' ? '认定：就是你' : name === 'all' ? '偏心认证 ✓' : '+1 偏心证据', x + 125, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.all], end = STARTS[IDX.why1] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 560 + Math.floor(r() * 9) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function stink(x, y, t, a = 1) {   // 袜子上的“臭味”波浪线
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#8fcf6a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.8 + k / 3) % 1, x0 = x + (k - 1) * 34, y0 = y - u * 120;
    ctx.globalAlpha = a * Math.sin(Math.PI * u);
    ctx.beginPath(); for (let j = 0; j <= 10; j++) { const yy = y0 - j * 6; const xx = x0 + 10 * Math.sin(j * 0.9 + t * 6); j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function hideAll() {
  room.visible = park.visible = stage.visible = false; leash.visible = false; ball.visible = false; spareShoe.visible = false;
  girl.root.visible = dog.root.visible = false; family.forEach(p => p.root.visible = false);
  socks.forEach(s => { s.visible = false; s.rotation.set(0, 0, 0); s.scale.setScalar(1); }); hearts.forEach(h => h.visible = false);
  for (const o of [girl.root, dog.root, ...family.map(p => p.root)]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
}
function heartBurst(lt, cx, cy, cz, n = 14, spread = 1.4) {
  hearts.slice(0, n).forEach((h, i) => {
    h.visible = true; const u = (lt * 0.45 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), cy + u * 3.2, cz + Math.cos(i * 1.3) * 0.5);
    h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01);
  });
}
function sockInMouth() {   // 把袜子挂到狗嘴上
  dog.root.updateMatrixWorld(true);
  const s = socks[0]; s.visible = true;
  dog.mouthAnchor.getWorldPosition(tmpV); dog.mouthAnchor.getWorldQuaternion(tmpQ);
  s.position.copy(tmpV); s.quaternion.copy(tmpQ); s.rotateZ(Math.PI / 2); s.rotateY(0.3); s.translateY(-0.25);
  s.scale.setScalar(0.9);
}
function lineup(lt, gt, o = {}) {   // 一家四口站成一排
  const xs = [-2.5, -1.2, -0.05];
  family.forEach((p, i) => { p.root.position.set(xs[i], 0, -0.3 + (i === 2 ? 0.3 : 0)); p.root.rotation.y = 0.15 - i * 0.05; });
  girl.root.position.set(2.0, 0, -0.1); girl.root.rotation.y = -0.25;
}

function setup(name, lt, dur, gt) {
  hideAll();
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0);
  dogBed.position.x = -2.4;
  curtains.forEach((c, i) => { c.rotation.z = 0.03 * Math.sin(gt * 1.6 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  const S = 0.85;   // 狗狗缩放
  switch (name) {
    case 'title': {
      room.visible = true;
      girl.root.position.set(-0.75, 0, 0); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true });
      dog.root.position.set(0.95, 0, 0.5); dog.root.scale.setScalar(S); dog.root.rotation.y = -0.45;
      dog.update(gt, { hop: 1, wag: 1, tongue: true, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.2 * Math.sin(lt * 2.6), eyes: 'happy', dropY: drop(lt) });
      camPos = [0, 1.6, 12]; camTgt = [0, 2.5, 0];
      break;
    }
    case 'family': { fov = 38;   // 全家都在叫它, 它直奔“我”
      room.visible = true; lineup(lt, gt);
      const run = smooth((lt - 1.3) / 1.4);
      family.forEach((p, i) => p.update(gt, { wave: lt < 2.8, call: lt > 0.5 && lt < 2.6 && Math.sin(gt * 9 + i) > 0, sad: lt > 2.9, headYaw: lerp(0.2, 0.8, run) }));
      girl.update(gt, { happy: lt > 2.8, reach: lt > 2.6, headYaw: -0.4 });
      dog.root.scale.setScalar(S);
      dog.root.position.set(lerp(-1.0, 1.0, run), 0, lerp(1.3, 1.0, run));
      dog.root.rotation.y = run > 0 && run < 1 ? Math.PI / 2 : (run >= 1 ? 0.6 : 0.2 * Math.sin(lt * 3));
      dog.update(gt, { dropY: drop(lt), walk: run > 0 && run < 1 ? 1 : 0, speed: 14, wag: run >= 1 ? 1 : 0.4, hop: run >= 1 ? 1 : 0,
        yaw: lt < 1.3 ? 0.5 * Math.sin(lt * 4) : 0, eyes: run >= 1 ? 'happy' : 'normal', tongue: run > 0.3, look: lt < 1.3 ? Math.sin(lt * 4) : 0 });
      ['爸爸', '奶奶', '弟弟'].forEach((n, i) => L(() => { const [x, y] = proj(family[i].root, [0, i === 2 ? 2.4 : 3.2, 0]); bubble(['来这儿！', '乖乖~', '过来呀'][i], x, y - 30, 34, lt - 0.4 - i * 0.2); }));
      L(() => { const [x, y] = proj(girl.root, [0, 0.2, 0.4]); pill('我', x, y + 40, 40, PINK, '#fff', lt - 0.2); });
      L(() => { const [x, y] = proj(dog.root, [0, 2.3, 0]); pop('嗖——', x - 60, y, 60, LAV, run > 0.1 && run < 0.9 ? lt - 1.5 : -1); });
      L(() => { if (lt > 3.0) { const [x, y] = proj(dad.root, [0, 3.4, 0]); pop('???', x + 40, y - 70, 64, LAV, lt - 3.0); } });
      camPos = [0, 2.4, 16]; camTgt = [-0.25, 2.0, 0];
      break;
    }
    case 'peek': { fov = 40;     // 趴着, 眼珠跟着你转; 你一回头, 立刻移开
      room.visible = true;
      const caught = lt > 3.3;
      const gx = caught ? lerp(1.5 * Math.sin(3.3 * 1.15), 0.5, smooth((lt - 3.3) / 0.4)) : 1.5 * Math.sin(lt * 1.15);
      const vx = Math.cos(lt * 1.15);
      girl.root.position.set(gx, 0, -1.6); girl.root.rotation.y = caught ? 0 : (vx > 0 ? 1.3 : -1.3);
      girl.update(gt, { walk: caught ? 0 : 1, headYaw: caught ? 0 : 0.2, shock: caught && lt < 4.2, look: caught ? -0.4 : 0 });
      dog.root.scale.setScalar(S); dog.root.position.set(-0.2, 0, 1.6); dog.root.rotation.y = 0.15;
      const look = caught ? lerp(1, -1, smooth((lt - 3.3) / 0.15)) : clamp(gx / 1.4, -1, 1);
      dog.update(gt, { lie: 1, eyes: 'side', look, yaw: caught ? -0.35 : 0.18 * look, wag: caught ? 0.2 : 0.6, brow: caught ? 1 : 0 });
      L(() => {   // 视线虚线
        if (caught) return;
        const [ax, ay] = proj(dog.headPivot, [0, 0.55, 0.5]), [bx, by] = proj(girl.headG, [0, 0.5, 0.4]);
        ctx.save(); ctx.setLineDash([18, 16]); ctx.lineDashOffset = -gt * 80; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
      });
      L(() => { const [x, y] = proj(dog.root, [0, 1.9, 0]); bubble('偷看中…', x + 120, y - 20, 38, caught ? -1 : lt - 0.6); });
      L(() => pop('被抓包！', 540, 640, 92, PINK, lt - 3.4));
      L(() => { const [x, y] = proj(dog.root, [0.6, 1.6, 0]); pop('（吹口哨）', x + 150, y, 40, LAV, lt - 3.7); });
      camPos = [0.3, 1.9, 9.0]; camTgt = [0.1, 1.75, 0];
      break;
    }
    case 'walk': { fov = 40;     // 公园遛弯: 走两步就回头
      park.visible = true; setSky('#6fb2f0', '#d6ecff');
      const gx = -1.0 + lt * 1.15, dx = gx + 2.0;
      girl.root.position.set(gx, 0, 0.1); girl.root.rotation.y = Math.PI / 2;
      const lookBack = Math.max(...[0.8, 2.2, 3.6].map(t0 => smooth((lt - t0) / 0.25) * (1 - smooth((lt - t0 - 0.75) / 0.25))));
      girl.update(gt, { walk: 1, leash: true, headYaw: 0, wave: lookBack > 0.5 && lt > 2 && lt < 3.2, happy: lookBack > 0.5 });
      dog.root.scale.setScalar(S); dog.root.position.set(dx, 0, 0.1); dog.root.rotation.y = Math.PI / 2 - 0.35 * lookBack;
      dog.update(gt, { walk: 1, speed: 11, yaw: -1.25 * lookBack, tilt: 0.15 * lookBack, wag: 0.5 + 0.5 * lookBack, tongue: true, look: -lookBack });
      // 牵引绳
      leash.visible = true;
      girl.root.updateMatrixWorld(true); dog.root.updateMatrixWorld(true);
      const a = girl.handWorld(0, tmpV.clone()), b = dog.bodyPivot.localToWorld(tmpV2.set(0, 1.0, 0.1));
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.35;
      leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 20, 0.025, 6);
      clouds.forEach((c, i) => { c.position.x = -6 + i * 5 + gt * 0.3; });
      [0.8, 2.2, 3.6].forEach((t0, k) => L(() => { if (lt > t0 + 1.1) return; const [x, y] = proj(dog.root, [0, 2.4, 0]); bubble(['你还在吧？', '还在吗？', '在就好~'][k], x, y - 20, 38, lt - t0 - 0.1); }));
      L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); bubble('在呢~', x, y - 20, 36, lt > 2.4 && lt < 3.3 ? lt - 2.4 : -1, PINK); });
      L(() => pill(`回头次数 ×${lt > 3.6 ? 3 : lt > 2.2 ? 2 : lt > 0.8 ? 1 : 0}`, 760, 1250, 40, SKY, '#fff', lt - 0.9));
      camPos = [gx + 1.4, 2.2, 12.5]; camTgt = [gx + 1.1, 2.0, 0];
      sun.position.set(gx + 4, 9, 6); sun.target.position.set(gx, 0, 0);
      break;
    }
    case 'belly': { fov = 38;    // 一摸就翻肚皮
      room.visible = true;
      girl.root.position.set(-1.1, 0, 0.0); girl.root.rotation.y = 0.75;
      girl.update(gt, { sit: true, pet: lt > 0.6, happy: lt > 1.8, headYaw: 0.2, headPitch: 0.15 });
      dog.root.scale.setScalar(S); dog.root.position.set(0.55, 0, 0.75); dog.root.rotation.y = -Math.PI / 2 + 0.25;
      const roll = smooth((lt - 1.0) / 0.45);
      dog.update(gt, { roll, kick: 1, wag: 1, tongue: roll > 0.5, eyes: roll > 0.5 ? 'happy' : 'normal', yaw: roll > 0.5 ? 0.3 * Math.sin(lt * 3) : -0.3, tilt: 0.1 });
      if (roll > 0.6) heartBurst(lt, 0.4, 0.8, 0.8, 10, 1.0);
      L(() => pop('翻！', 760, 760, 110, PINK, lt - 1.05));
      L(() => pill('肚皮 = 最怕受伤的地方', 540, 1270, 42, LAV, '#fff', lt - 2.0));
      L(() => pill('放松又信任，才敢亮出来', 540, 1360, 40, MINT, '#fff', lt - 2.9));
      camPos = [0.2, 1.9, 10.0]; camTgt = [-0.2, 1.55, 0.3];
      break;
    }
    case 'sock': { fov = 38;     // 叼走主人的臭袜子, 回窝里珍藏
      room.visible = true; dogBed.position.x = -1.5;
      girl.root.position.set(1.7, 0, -1.4); girl.root.rotation.y = -0.4;
      const grabbed = lt > 1.45;
      girl.update(gt, { shock: lt > 1.9, headYaw: lt > 1.9 ? -0.5 : 0.2, reach: lt > 2.1 && lt < 3.5 });
      dog.root.scale.setScalar(S);
      let x, ry, walk = 0, lie = 0, pitch = 0, chew = false;
      if (lt < 1.2) { x = lerp(-2.6, 0.6, smooth(lt / 1.2)); ry = Math.PI / 2; walk = 1; }
      else if (lt < 1.7) { x = 0.6; ry = Math.PI / 2; pitch = 0.5 * Math.sin(Math.PI * clamp((lt - 1.2) / 0.5)); }
      else if (lt < 2.1) { x = 0.6; ry = lerp(Math.PI / 2, -Math.PI / 2 - 0.3, smooth((lt - 1.7) / 0.4)); walk = 0.6; }
      else if (lt < 3.3) { x = lerp(0.6, -1.5, smooth((lt - 2.1) / 1.2)); ry = -Math.PI / 2 - 0.3; walk = 1; }
      else { x = -1.5; ry = lerp(-Math.PI / 2 - 0.3, 0.3, smooth((lt - 3.3) / 0.4)); lie = smooth((lt - 3.4) / 0.3); chew = lt > 3.6; }
      dog.root.position.set(x, lie > 0 ? 0.24 : (lt > 2.1 && x < -0.8 ? 0.24 * smooth((-0.8 - x) / 0.5) : 0), 0.6); dog.root.rotation.y = ry;
      dog.update(gt, { walk, speed: 13, lie, pitch, chew, wag: 1, eyes: lt > 3.3 ? 'happy' : 'normal', yaw: walk > 0 ? 0.1 * Math.sin(lt * 6) : 0 });
      const s0 = socks[0];
      if (!grabbed) { s0.visible = true; s0.position.set(1.45, 0.1, 0.65); s0.rotation.set(-Math.PI / 2, 0, 0.6); }
      else sockInMouth();
      for (let k = 1; k <= 3; k++) { const s = socks[k]; s.visible = true; s.position.set(-1.7 + k * 0.28, 0.32, 0.25 + (k % 2) * 0.2); s.rotation.set(-Math.PI / 2, 0, k * 1.3); }
      spareShoe.visible = true; spareShoe.position.set(1.85, 0.08, 1.0); spareShoe.rotation.y = 0.4;
      L(() => { const [x, y] = proj(s0, [0, 0, 0]); stink(x, y - 20, gt, 1); });
      L(() => { if (grabbed) return; const [x, y] = proj(s0, [0, 0, 0]); pill('主人的袜子', x, y + 70, 34, 'rgba(66,38,63,0.8)', '#fff', lt - 0.3); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.8, 0]); bubble('我的袜子！', x, y, 40, lt - 2.0, PINK); });
      L(() => { const [x, y] = proj(dogBed, [0, 1.6, 0]); pill('收藏 +1', x + 40, y - 120, 42, ORANGE, '#fff', lt - 3.6); });
      L(() => pill('主人味道 MAX', 540, 1270, 42, MINT, '#fff', lt - 2.7));
      camPos = [-0.3, 2.4, 11]; camTgt = [-0.3, 1.6, 0];
      break;
    }
    case 'all': { fov = 36;      // 高潮: 绕着主人转圈 + 一地袜子 + 翻肚皮
      room.visible = true;
      girl.root.position.set(0, 0, -0.4); girl.update(gt, { cheer: lt > 3.6, happy: lt > 3.6, wave: lt < 3.6, headYaw: 0 });
      dog.root.scale.setScalar(S);
      const circ = lt < 3.4;
      const ang = lt * 3.4;
      if (circ) {
        dog.root.position.set(1.7 * Math.sin(ang), 0, -0.2 + 1.3 * Math.cos(ang)); dog.root.rotation.y = ang + Math.PI / 2;
        dog.update(gt, { walk: 1, speed: 16, hop: 0.6, wag: 1.5, tongue: true, yaw: -0.7, eyes: (lt % 0.9) < 0.45 ? 'side' : 'happy', look: -1 });
      } else {
        dog.root.position.set(0.6, 0, 1.1); dog.root.rotation.y = -Math.PI / 2 + 0.25;
        dog.update(gt, { roll: smooth((lt - 3.5) / 0.35), wag: 1.5, tongue: true, eyes: 'happy' });
      }
      for (let k = 1; k < 8; k++) { const s = socks[k]; s.visible = true; const a = k * 0.9; s.position.set(-0.9 + Math.cos(a) * 0.5 + k * 0.08, 0.1 + (k % 3) * 0.05, 0.4 + Math.sin(a) * 0.4); s.rotation.set(-Math.PI / 2, 0, k * 1.7); }
      spareShoe.visible = true; spareShoe.position.set(-0.4, 0.08, 0.9); spareShoe.rotation.y = 1.0;
      heartBurst(lt, 0, 0.6, 0.5, 16, 2.0);
      [['偷看 ✓', 250, 0.3], ['回头 ✓', 830, 0.7], ['翻肚皮 ✓', 250, 1.1], ['偷袜子 ✓', 830, 1.5]].forEach(([s, x, t0], i) =>
        L(() => pill(s, x, 1220 + (i >> 1) * 100, 44, [PINK, SKY, LAV, ORANGE][i], '#fff', lt - t0)));
      L(() => pop('认定你了！', 540, 560, 104, PINK, lt - 3.5));
      camPos = [0, 2.8, 11.5]; camTgt = [0, 1.5, 0];
      break;
    }
    case 'why1': {     // 安全基地: 跑出去玩, 回头看, 再跑回来
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      girl.root.position.set(-1.0, 0, -0.3); girl.root.rotation.y = 0.35; girl.update(gt, { headYaw: 0.4, happy: lt > 4.3, pet: lt > 4.3 });
      ball.visible = true; ball.position.set(1.45, 0.22 + 0.05 * Math.abs(Math.sin(gt * 4)), 0.9);
      dog.root.scale.setScalar(0.8);
      let x, ry, walk = 0, yaw = 0, look = 0;
      if (lt < 1.4) { x = lerp(-0.1, 0.9, smooth(lt / 1.4)); ry = Math.PI / 2; walk = 1; }
      else if (lt < 3.0) { x = 0.9; ry = Math.PI / 2 - 0.4; const lb = smooth((lt - 2.0) / 0.3) * (1 - smooth((lt - 2.8) / 0.2)); yaw = -1.3 * lb; look = -lb; }
      else if (lt < 4.2) { x = lerp(0.9, 0.0, smooth((lt - 3.0) / 1.2)); ry = -Math.PI / 2; walk = 1; }
      else { x = 0.0; ry = -0.6; }
      dog.root.position.set(x, 0, 0.7); dog.root.rotation.y = ry;
      dog.update(gt, { walk, speed: 12, yaw, look, wag: lt > 4.2 ? 1.2 : 0.6, hop: lt > 4.2 ? 0.8 : 0, eyes: lt > 4.2 ? 'happy' : 'normal', pitch: lt > 1.4 && lt < 2 ? 0.4 : 0 });
      if (lt > 4.3) heartBurst(lt, -0.7, 1.0, 0.5, 8, 0.8);
      [['主人在：更敢出去探索', SKY], ['玩一会：回头确认你还在', LAV], ['跑回来：你是它的“安全基地”', MINT]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 250 + i * 110, 40, '#ffffff', c, lt - 0.3 - i * 1.4)));
      camPos = [0, 2.0, 14]; camTgt = [0, 2.0, 0];
      break;
    }
    case 'why2': {     // 纠正老说法
      stage.visible = true; stage.material.color.set('#b9a3ea'); setSky('#9b7fd8', '#d3c2f4');
      dog.root.scale.setScalar(0.95); dog.root.rotation.y = 0.25 * Math.sin(lt * 0.8);
      dog.update(gt, { dropY: drop(lt), tilt: lt < 2.2 ? 0.35 * Math.sin(lt * 2.5) : 0, eyes: lt > 2.2 ? 'happy' : 'normal', wag: lt > 2.2 ? 1 : 0.4, tongue: lt > 2.2, look: Math.sin(lt * 1.5) });
      L(() => {
        const a = back(clamp((lt - 0.2) / 0.4));
        if (lt < 0.2) return;
        ctx.save(); ctx.translate(540, 300); ctx.scale(a, a);
        txt('“头狼” “臣服”', 0, 0, 72, '#ffffff', INK, 12);
        const k = smooth((lt - 1.1) / 0.4);
        if (k > 0) { ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-300, 6); ctx.lineTo(-300 + 600 * k, 6); ctx.stroke(); }
        ctx.restore();
        pop('过时啦', 880, 220, 52, '#ff3d6e', lt - 1.4);
      });
      L(() => pill('✓ 依靠   ✓ 安全感', 540, 440, 56, MINT, '#fff', lt - 2.0));
      L(() => pill('翻肚皮：紧张时也会，要看全身放不放松', 540, 1240, 34, 'rgba(66,38,63,0.85)', '#fff', lt - 3.2));
      L(() => pill('老啃袜子：可能是无聊或分离焦虑', 540, 1330, 34, 'rgba(66,38,63,0.85)', '#fff', lt - 4.2));
      camPos = [0, 2.0, 9.5]; camTgt = [0, 1.4, 0];
      break;
    }
    case 'who': { fov = 38;      // 谁会成为“那个人”: 陪伴条
      room.visible = true; lineup(lt, gt);
      family.forEach((p, i) => p.update(gt, { headYaw: 0.4, sad: lt > 3.2 && i !== 1 }));
      girl.update(gt, { happy: lt > 3.0, pet: lt > 3.4, headYaw: -0.3 });
      dog.root.scale.setScalar(S);
      const go = smooth((lt - 2.6) / 0.8);
      dog.root.position.set(lerp(-0.1, 1.05, go), 0, lerp(1.5, 0.95, go)); dog.root.rotation.y = go > 0 && go < 1 ? Math.PI / 2 : lerp(0, -0.5, go);
      dog.update(gt, { walk: go > 0 && go < 1 ? 1 : 0, speed: 13, wag: go >= 1 ? 1.2 : 0.5, hop: go >= 1 ? 0.6 : 0, eyes: go >= 1 ? 'happy' : 'normal',
        yaw: go <= 0 ? 0.5 * Math.sin(lt * 2.4) : 0, look: go <= 0 ? Math.sin(lt * 2.4) : 0, tongue: go > 0.5 });
      const bars = [[dad, '偶尔喂饭', 0.3, 3.2], [granny, '给零食', 0.45, 3.0], [bro, '偶尔逗逗', 0.22, 2.4], [girl, '喂饭·遛弯·陪玩', 0.95, 3.6]];
      bars.forEach(([p, lab, v, hh], i) => L(() => {
        const [x, y] = proj(p.root, [0, hh + 0.2, 0]);
        const k = smooth((lt - 0.4 - i * 0.25) / 1.0) * v, bh = 220, bw = 54, top = y - 40 - bh;
        if (lt < 0.4 + i * 0.25) return;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(x - bw / 2, top, bw, bh, 14); ctx.fill();
        ctx.fillStyle = i === 3 ? PINK : '#9cbcf0'; ctx.beginPath(); ctx.roundRect(x - bw / 2 + 6, top + bh - 6 - (bh - 12) * k, bw - 12, (bh - 12) * k, 10); ctx.fill();
        ctx.font = `${i === 3 ? 34 : 28}px ${FONT}`; const lw = ctx.measureText(lab).width / 2; txt(lab, clamp(x, lw + 16, W - lw - 16), top - 32, i === 3 ? 34 : 28, '#fff', INK, 6);
      }));
      L(() => pill('陪伴时间', 160, 380, 38, INK, '#fff', lt - 0.3));
      L(() => { const [x, y] = proj(girl.root, [0, 0, 0.4]); pop('就是你！', x - 60, y - 640, 70, PINK, lt - 3.0); });
      camPos = [0, 2.2, 16.5]; camTgt = [-0.25, 2.3, 0];
      break;
    }
    case 'warm': {     // 温暖反转: 叼着袜子回来, 趴在你身边
      room.visible = true;
      hemi.color.set('#ffe6d0'); sun.color.set('#ffc89a'); sun.intensity = 2.0; glassMat.color.set('#ffc6a0');
      girl.root.position.set(-0.6, 0, -0.2); girl.root.rotation.y = 0.45;
      girl.update(gt, { sit: true, happy: lt > 2.4, pet: lt > 2.6, headPitch: 0.2, headYaw: 0.3 });
      dog.root.scale.setScalar(S);
      const w = smooth(lt / 2.0);
      const settled = lt > 2.2;
      dog.root.position.set(lerp(2.6, 0.75, w), 0, lerp(1.4, 0.9, w)); dog.root.rotation.y = settled ? lerp(-Math.PI / 2, -0.55, smooth((lt - 2.2) / 0.5)) : -Math.PI / 2;
      dog.update(gt, { walk: settled ? 0 : 1, speed: 10, lie: smooth((lt - 2.6) / 0.5), wag: 0.8, eyes: lt > 2.8 ? 'happy' : 'normal', pitch: lt > 3.0 ? 0.15 : 0, tilt: lt > 3.0 ? -0.25 : 0 });
      if (lt < 2.2) sockInMouth();
      else { const s = socks[0]; s.visible = true; s.position.set(0.15, 0.1, 1.35); s.rotation.set(-Math.PI / 2, 0, 0.8); }
      heartBurst(lt, 0.1, 1.2, 0.5, 12, 1.2);
      L(() => { const [x, y] = proj(dog.root, [0, 2.1, 0]); bubble('给你~', x, y, 38, lt < 2.4 ? lt - 0.6 : -1); });
      L(() => pill('你在哪，它就想待在哪', 540, 1280, 42, '#ffffff', PINK, lt - 3.4));
      camPos = [0.3, 2.0, 10.5]; camTgt = [0.0, 1.65, 0.3];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      girl.root.position.set(-0.7, 0, 0); girl.root.rotation.y = 0.25; girl.root.scale.setScalar(0.85); girl.update(gt, { wave: true, happy: (lt % 2) < 1 });
      dog.root.position.set(0.85, 0, 0.5); dog.root.rotation.y = -0.4; dog.root.scale.setScalar(0.75);
      dog.update(gt, { hop: 0.7, wag: 1.2, eyes: 'happy', tongue: true, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      heartBurst(lt, 0, 1.0, 0.3, 12, 1.6);
      camPos = [0, 1.6, 11]; camTgt = [0, 2.6, 0];
      break;
    }
  }
  camera.fov = fov;
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { all: 0.035 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'belly' && lt > 1.0 && lt < 1.3 ? 0.06 : 0) + (name === 'peek' && lt > 3.3 && lt < 3.6 ? 0.05 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparks.position.set(camTgt[0], 0, 0); petals.position.set(camTgt[0], 0, 0);
  sparks.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 450); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -150, 880, 300, 36); ctx.fill();
    txt('假如家里那么多人', 0, -60, 70, INK); txt('狗狗只认一个主人', 0, 48, 80, ORANGE); ctx.restore();
    txt('会发生什么？', 540, 680, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('被狗狗偏心的人', 540, 430, 66, '#ffffff', '#c23f74', 12);
    txt('是它全世界的安全感', 540, 530, 66, '#ffffff', '#c23f74', 12);
    txt('你家狗狗认谁当“那个人”？', 540, 660, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 760, 56, '#a2285e', '#ffffff', 10);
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
