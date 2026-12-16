// 《你家的狗喜欢叼你的鞋和袜子吗》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeDog, makeSock, makeShoe, sockGeometry, cuffGeometry, SOCK_COLS } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 袜子数起, 袜子数止, 字幕, 英文, 鞋子数, 狗狗心情]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', 0, ''],
  [3.2, 'sock1', 0, 1, '第1天：叼走一只袜子\n只要左脚的', 'Day 1: One sock gone. Left foot only.', 0, '得意'],
  [3.2, 'shoe', 1, 2, '第2天：鞋也叼走了\n比它的脸还大', 'Day 2: A shoe, too. Almost as wide as its face.', 1, '超得意'],
  [3.2, 'pile', 2, 24, '第3天：狗窝变成袜子仓库\n一只都不还', 'Day 3: The dog bed is now a sock warehouse.', 2, '囤货中'],
  [3.4, 'chase', 24, 37, '你一追，它跑得更欢\n它以为你在陪它玩', 'You chase, it runs happier. It thinks it is a game.', 3, '太好玩了'],
  [3.8, 'mountain', 37, 999, '第7天：全家的袜子都在这了\n堆成了一座山', 'Day 7: Every sock in the house. A whole mountain.', 12, '山大王'],
  [4.6, 'why', 0, 0, '为什么偏偏是袜子和鞋？\n因为上面全是你的味道', 'Why socks and shoes? They smell the most like you.', 0, ''],
  [4.8, 'back', 999, 999, '你不在家的时候\n它就抱着你的味道等你', 'While you are away, it hugs your scent and waits.', 12, '等你回家'],
  [3.8, 'end', 0, 0, '', '', 0, ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家狗也是！', '袜子永远只剩一只', '破案了', '袜子山哈哈哈', '狗：味道是我的', '我的拖鞋呢', '+1', '每天早上找袜子',
  'awsl', '哈哈哈哈哈', '叼走了！', '原来是想我', '山大王', '笑死', '袜子小偷'];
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
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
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
const curtains = [];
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
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.0, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.0, 4.2], [2.9, 0.16, 1.0, 2.2], [0.16, 2.1, -0.4, 3.2], [0.16, 2.1, 2.4, 3.2], [0.1, 1.9, 1.0, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.75, 2.75]) {   // 窗帘 (会飘)
    const p = new THREE.Group(); p.position.set(x, 4.35, -3.2); room.add(p);
    const c = box(0.5, 2.5, 0.08, '#fff3c4', 0.04); c.position.y = -1.25; p.add(c); curtains.push(p);
  }
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.0, 0.45, -2.6); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.0, 1.2, -3.1); room.add(sr);
  for (const x of [-3.35, -0.65]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.6); room.add(a); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.25, 0.25, -2.8); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.13 + i * 0.05, 0.85, -2.8); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 狗窝 (右后方)
const BED = new THREE.Vector3(1.9, 0, -1.7);
{
  const base = mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.22, 40), std('#8fc6f5')); base.position.copy(BED).setY(0.11); room.add(base);
  const rim = mesh(new THREE.TorusGeometry(0.92, 0.2, 14, 40), std('#7ab3ea')); rim.rotation.x = Math.PI / 2; rim.position.copy(BED).setY(0.3); room.add(rim);
  const cush = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 40), std('#fff1c9')); cush.position.copy(BED).setY(0.25); room.add(cush);
}
// 鞋架 (左墙边), 中间少了一只鞋
const rack = new THREE.Group(); rack.position.set(-2.9, 0, 0.1); rack.rotation.y = Math.PI / 2; room.add(rack);
const rackShoes = [];
{
  for (const y of [0.05, 0.55, 1.05]) { const s = box(2.0, 0.08, 0.7, '#ffffff', 0.03); s.position.y = y; rack.add(s); }
  for (const x of [-1, 1]) { const s = box(0.08, 1.1, 0.7, '#ffffff', 0.03); s.position.set(x, 0.55, 0); rack.add(s); }
  const cols = ['#f27aa0', '#7fc4f5', '#ffd75e', '#9be0b0', '#c3a4f2', '#ff9f7a'];
  [[-0.65, 0.09], [-0.3, 0.09], [0.3, 0.09], [0.65, 0.09], [-0.65, 0.59], [-0.3, 0.59], [0.3, 0.59], [0.65, 0.59]].forEach(([x, y], i) => {
    const s = makeShoe(cols[(i >> 1) % cols.length]); s.position.set(x, y, 0); s.scale.setScalar(0.85); rack.add(s); rackShoes.push(s);
  });
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 袜子堆: InstancedMesh (袜子身体按颜色 + 白色袜口)
const SG = sockGeometry(), CG = cuffGeometry();
function makePile(n, R, Hh, seed) {
  const g = new THREE.Group();
  const a = new THREE.InstancedMesh(SG, std('#ffffff'), n), b = new THREE.InstancedMesh(CG, std('#ffffff'), n);
  a.castShadow = b.castShadow = true; a.receiveShadow = b.receiveShadow = true;
  const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = Hh * (1 - Math.cbrt(1 - (i + 0.5) / n)), rr = R * (1 - y / Hh) * Math.sqrt(r()), ang = r() * 7;
    e.set(r() * 7, r() * 7, r() * 7); q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.cos(ang) * rr, y + 0.06, Math.sin(ang) * rr), q, new THREE.Vector3(1, 1, 1));
    a.setMatrixAt(i, m); b.setMatrixAt(i, m); a.setColorAt(i, c.set(SOCK_COLS[Math.floor(r() * SOCK_COLS.length)]));
  }
  g.add(a, b);
  return { group: g, H: Hh, setCount(k) { a.count = b.count = Math.max(0, Math.min(n, Math.round(k))); } };
}
const bedPile = makePile(40, 0.72, 0.55, 21); bedPile.group.position.copy(BED).setY(0.28); room.add(bedPile.group);
const mount = makePile(520, 2.3, 2.6, 33); scene.add(mount.group);
// 下袜子雨
const RAIN = 60;
const rainA = new THREE.InstancedMesh(SG, std('#ffffff'), RAIN), rainB = new THREE.InstancedMesh(CG, std('#ffffff'), RAIN);
{ const c = new THREE.Color(); for (let i = 0; i < RAIN; i++) rainA.setColorAt(i, c.set(SOCK_COLS[i % SOCK_COLS.length])); }
rainA.castShadow = true; scene.add(rainA, rainB);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function updateRain(t, on) {
  rainA.visible = rainB.visible = on; if (!on) return;
  const r = rng(77);
  for (let i = 0; i < RAIN; i++) {
    const x = (r() - 0.5) * 5, z = (r() - 0.5) * 3 - 0.3, ph = r(), sp = 2.2 + r() * 1.5;
    const y = 7.5 - ((t * sp / 7 + ph) % 1) * 7.5;
    _e.set(t * (2 + r() * 3) + i, t * 2 + i, i); _q.setFromEuler(_e); _p.set(x, y, z);
    _m.compose(_p, _q, _s); rainA.setMatrixAt(i, _m); rainB.setMatrixAt(i, _m);
  }
  rainA.instanceMatrix.needsUpdate = rainB.instanceMatrix.needsUpdate = true;
}
// 飞进狗窝的袜子 + 嘴里叼着的
const flyers = [0, 1, 2].map(i => { const s = makeSock(SOCK_COLS[i * 2 + 1]); scene.add(s); return s; });
const mouthSock = makeSock('#ff8fb1'); mouthSock.rotation.set(0, Math.PI / 2, 0.25); mouthSock.position.set(0, -0.1, 0.05); mouthSock.scale.setScalar(1.25);
const mouthShoe = makeShoe('#f27aa0'); mouthShoe.rotation.set(0.1, Math.PI / 2, 0); mouthShoe.position.set(0, -0.22, 0.04); mouthShoe.scale.setScalar(1.25);
const floorSock = makeSock('#7fc4f5'); scene.add(floorSock);

const dog = makeDog(); scene.add(dog.root);
dog.hold.add(mouthSock, mouthShoe);
const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, size * 0.5); ctx.moveTo(x - 18, y + h / 2); ctx.lineTo(x, y + h / 2 + 30); ctx.lineTo(x + 18, y + h / 2);
  ctx.fill(); ctx.stroke(); ctx.fillStyle = bg; ctx.fillRect(x - 16, y + h / 2 - 6, 32, 8);
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , shoes, mood] = sc;
  if (!mood) return;
  const v = Math.round(lerp(s0, s1, name === 'mountain' ? smooth(clamp(lt / (dur * 0.85))) ** 2 : smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 540;
  txt('被叼走的袜子', x, y, 46, '#fff', INK, 8, 'left');
  txt('S O C K S   S T O L E N', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('只', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  [`鞋子: ${shoes} 只`, `狗狗心情: ${mood}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 240, 48, 24); ctx.fill();
  txt(isBack ? '其实是想你' : '+1 战利品', x + 120, y + 305, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 86 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.mountain], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function scentWaves(x0, y0, x1, y1, t, n = 3) {   // 味道: 粉色波浪线从袜子飘到鼻子
  ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    ctx.strokeStyle = ['rgba(255,120,170,0.9)', 'rgba(255,190,120,0.9)', 'rgba(190,150,255,0.9)'][k % 3]; ctx.lineWidth = 9;
    ctx.beginPath();
    for (let s = 0; s <= 1.001; s += 0.04) {
      const x = lerp(x0, x1, s) + (k - 1) * 34 * (1 - s) + 22 * Math.sin(s * 12 - t * 8 + k * 2);
      const y = lerp(y0, y1, s);
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const faceTo = (from, x, z) => Math.atan2(x - from.x, z - from.z);

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = cat.root.visible = person.root.visible = false;
  hearts.forEach(h => h.visible = false); flyers.forEach(f => f.visible = false); floorSock.visible = false;
  mount.group.visible = false; updateRain(gt, false);
  mouthSock.visible = false; mouthShoe.visible = false;
  for (const o of [dog.root, cat.root, person.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.x = 0.06 + 0.05 * Math.sin(gt * 1.6 + i); c.rotation.z = 0.03 * Math.sin(gt * 1.1 + i * 2); });
  rackShoes[2].visible = !['shoe', 'chase', 'mountain', 'back', 'pile'].includes(name) || (name === 'shoe' && lt < 0);
  bedPile.setCount(name === 'pile' ? lerp(2, 24, smooth(lt / (dur * 0.85))) : name === 'back' ? 40 : name === 'chase' ? 24 : 2);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(0.7, 0, 0.6); dog.root.rotation.y = -0.35; mouthSock.visible = true;
      dog.update(gt, { hop: 1, wag: 1.6, mouth: 'hold', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      person.root.position.set(-1.0, 0, 0.1); person.root.rotation.y = 0.45; person.update(lt, { shock: true, reach: true, headYaw: 0.2 });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'sock1': {   // 从天而降, 嘴里叼着一只袜子
      dog.root.position.set(0.55, 0, 0.9); dog.root.rotation.y = -0.3; mouthSock.visible = true;
      dog.update(gt, { dropY: drop(lt), wag: 1.4, mouth: 'hold', tilt: lt > 1.2 ? 0.3 * Math.sin(lt * 3) : 0, yaw: -0.2, look: -0.6 });
      person.root.position.set(-1.0, 0, -0.5); person.root.rotation.y = 0.5; person.update(lt, { shock: lt > 0.8, reach: lt > 0.8, headYaw: 0.3 });
      camPos = [0.2, 2.1, 9.4]; camTgt = [0, 1.25, 0.2];
      L(() => { const [x, y] = proj(mouthSock, [0, 0.5, 0]); pill('左脚袜子 -1', clamp(x, 220, 860), y - 40, 40, PINK, '#fff', lt - 1.0); });
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('我的袜子！', clamp(x, 220, 860), y, 50, lt - 1.4); });
      break;
    }
    case 'shoe': {    // 从鞋架叼走一只鞋, 跑过来
      const k = smooth(clamp((lt - 0.2) / 1.6));
      const run = lt > 0.2 && lt < 1.8 ? 1 : 0;
      dog.root.position.set(lerp(-1.9, 0.6, k), 0, lerp(0.6, 1.0, k));
      dog.root.rotation.y = lt < 1.8 ? Math.PI / 2 - 0.2 : lerp(Math.PI / 2 - 0.2, -0.3, smooth((lt - 1.8) / 0.4));
      mouthShoe.visible = true;
      dog.update(gt, { run, wag: 2, mouth: 'hold', tilt: lt > 2.2 ? 0.25 * Math.sin(lt * 3) : 0, pitch: 0.1 });
      camPos = [0.2, 1.9, 8.6]; camTgt = [-0.5, 1.0, 0.2];
      L(() => { const [x, y] = projW(-2.9, 1.2, 0.1); pill('鞋架：少了一只', clamp(x, 220, 860), y - 30, 38, LAV, '#fff', lt - 0.5); });
      L(() => { const [x, y] = proj(mouthShoe, [0, 0.6, 0]); pop('叼得动吗？', clamp(x, 260, 820), y - 70, 64, ORANGE, lt - 2.0); });
      break;
    }
    case 'pile': {    // 狗窝里袜子越堆越多, 还有袜子不断飞进来
      const ph = bedPile.H * clamp(lerp(2, 24, smooth(lt / (dur * 0.85))) / 40) ** 0.33;
      dog.root.position.set(BED.x, 0.22 + ph * 0.6, BED.z + 0.1); dog.root.rotation.y = -0.35; dog.root.scale.setScalar(0.85);
      mouthSock.visible = true;
      dog.update(gt, { dropY: drop(lt), wag: 1.8, mouth: 'hold', eyes: lt > 1.0 ? 'happy' : 'normal', yaw: 0.3 * Math.sin(lt * 2.2), tilt: 0.12 * Math.sin(lt * 3) });
      flyers.forEach((f, i) => {
        const u = ((lt - 0.4 - i * 0.7) / 0.9); if (u < 0 || u > 1) return;
        f.visible = true; const sx = i % 2 ? 1 : -1;
        f.position.set(lerp(BED.x + sx * 2.4, BED.x + sx * 0.4, u), 0.6 + 2.2 * Math.sin(Math.PI * u), lerp(BED.z + 1.8, BED.z, u));
        f.rotation.set(u * 9, u * 6, u * 4);
      });
      camPos = [0.6, 2.4, 5.6]; camTgt = [1.5, 0.75, -1.6];
      L(() => { const [x, y] = proj(dog.root, [0, 2.6, 0]); pill('狗窝 = 袜子仓库', clamp(x, 260, 820), y, 44, SKY, '#fff', lt - 0.9); });
      L(() => pop('嗖~', 300, 820, 70, LAV, lt - 0.5));
      L(() => pop('嗖~', 800, 900, 70, PINK, lt - 1.2));
      break;
    }
    case 'chase': {   // 绕着主人跑圈, 主人转身追
      const a = lt * 2.3, cx = 0.2, cz = 0.5;
      const dx = cx + 1.55 * Math.sin(a), dz = cz + 1.05 * Math.cos(a);
      dog.root.position.set(dx, 0, dz); dog.root.rotation.y = Math.atan2(1.55 * Math.cos(a), -1.05 * Math.sin(a));
      mouthSock.visible = true;
      dog.update(gt, { run: 1, wag: 2.2, mouth: 'hold', eyes: 'happy' });
      person.root.position.set(cx, 0, cz - 0.1); person.root.rotation.y = faceTo(person.root.position, dx, dz);
      person.update(lt, { reach: true, shock: Math.sin(lt * 4) > 0.3, headYaw: 0 });
      camPos = [0, 3.3, 9.8]; camTgt = [0.2, 1.0, 0.4];
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('站住！', clamp(x, 200, 880), y, 52, lt - 0.3); });
      L(() => { const [x, y] = proj(dog.root, [0, 2.3, 0]); bubble('来追我呀~', clamp(x, 220, 860), y, 44, lt - 1.2, '#fff1a8'); });
      break;
    }
    case 'mountain': {   // 高潮: 袜子山 + 袜子雨 + 狗狗站在山顶
      const k = smooth(clamp(lt / (dur * 0.75)));
      mount.group.visible = true; mount.group.position.set(-0.2, 0, -0.5); mount.setCount(lerp(40, 520, k));
      mount.group.scale.setScalar(lerp(0.75, 1.0, k));
      const topY = mount.H * mount.group.scale.x * Math.cbrt(1) * (1 - Math.cbrt(1 - lerp(40, 520, k) / 520));
      updateRain(gt, true);
      dog.root.position.set(-0.2, topY + drop(lt) - 0.15, -0.35); dog.root.rotation.y = 0.2 * Math.sin(lt * 1.5);
      mouthSock.visible = true;
      dog.update(gt, { wag: 2.4, hop: 0.6, mouth: 'hold', eyes: lt > 1.6 ? 'happy' : 'normal', yaw: 0.35 * Math.sin(lt * 2.4) });
      person.root.position.set(1.55, 0, 1.3); person.root.rotation.y = -0.6; person.update(lt, { shock: true, blow: true, headYaw: -0.1 });
      camPos = [0, 3.0, 14.5]; camTgt = [0, 2.1, 0];
      L(() => pop('袜子山！', 540, 520, 120, '#ff3d6e', lt - 0.9));
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('我穿什么？？', clamp(x, 230, 850), y, 46, lt - 2.0); });
      break;
    }
    case 'why': {      // 科普: 狗靠鼻子认识世界
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      floorSock.visible = true; floorSock.position.set(0.55, 0.12, 1.25); floorSock.rotation.set(Math.PI / 2, 0, 0.6); floorSock.scale.setScalar(1.6);
      dog.root.position.set(-0.15, 0, 0.0); dog.root.rotation.y = 0.35;
      dog.update(gt, { dropY: drop(lt), pitch: 0.32 + 0.03 * Math.sin(gt * 22), yaw: 0.1, wag: 1.2, eyes: lt > 2.4 ? 'happy' : 'normal', lookY: 0.8 });
      ['嗅觉细胞约3亿个，人只有约600万', '穿过的袜子和鞋，你的味道最浓', '叼着它 = 你好像就在身边', '你一追，它以为在玩游戏']
        .forEach((s, i) => L(() => pill(s, 540, 250 + i * 104, 38, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      L(() => pill('注意：别让它把袜子吞下去！', 540, 250 + 4 * 104, 36, '#e8587e', '#fff', lt - 3.2));
      L(() => { const [x0, y0] = proj(floorSock); const [x1, y1] = proj(dog.headPivot, [0, 0.34, 0.85]); if (lt > 0.8) scentWaves(x0, y0 - 20, x1, y1 + 20, gt); });
      camPos = [0, 2.1, 9.6]; camTgt = [0, 1.1, 0];
      break;
    }
    case 'back': {     // 温暖反转: 抱着袜子堆睡觉 → 主人回来 → 冲过去
      const ph = bedPile.H * 0.6;
      hemi.color.set('#ffe6d6');
      if (lt < 1.5) {
        dog.root.position.set(BED.x, 0.22 + ph * 0.5, BED.z + 0.1); dog.root.rotation.y = -0.5; dog.root.scale.setScalar(0.85);
        dog.update(gt, { eyes: 'sleep', wag: 0.15, pitch: 0.25, yaw: 0.2, mouth: 'w' });
        camPos = [0.9, 2.0, 4.6]; camTgt = [1.7, 0.85, -1.6];
        L(() => pop('Zzz', 720, 700 - 30 * Math.sin(lt * 3), 70, LAV, lt - 0.2));
        L(() => pill('主人出门了…', 540, 1260, 42, 'rgba(66,38,63,0.8)', '#fff', lt - 0.4));
      } else {
        const u = lt - 1.5;
        person.root.position.set(lerp(-3.2, -1.0, smooth(u / 0.7)), 0, 0.6); person.root.rotation.y = 0.9;
        person.update(lt, { wave: u < 1.6, reach: u >= 1.6, headYaw: 0.2 });
        const r = smooth(clamp((u - 0.7) / 1.1));
        const sx = BED.x, sz = BED.z + 0.1, ex = -0.05, ez = 0.75;
        dog.root.position.set(lerp(sx, ex, r), r > 0 && r < 1 ? 0 : (r >= 1 ? 0 : 0.22 + ph * 0.5), lerp(sz, ez, r));
        dog.root.scale.setScalar(lerp(0.85, 1, r));
        dog.root.rotation.y = r <= 0 ? -0.5 : r < 1 ? Math.atan2(ex - sx, ez - sz) : -1.0;
        dog.update(gt, { eyes: u < 0.4 ? 'normal' : 'happy', perk: u < 0.8 ? smooth(u / 0.3) : 0, run: r > 0 && r < 1 ? 1 : 0,
          hop: r >= 1 ? 1 : 0, wag: 2.6, mouth: 'open', yaw: r >= 1 ? -0.3 : 0, pitch: r >= 1 ? -0.25 : 0 });
        if (u > 1.6) hearts.forEach((h, i) => { h.visible = true; const v = (lt * 0.4 + i / 14) % 1; h.position.set(-0.5 + Math.sin(i * 2.1) * 1.5 + 0.2 * Math.sin(lt * 2 + i), 1 + v * 3.5, 0.7 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * v) + 0.01); });
        camPos = [0.5, 2.4, 9.8]; camTgt = [0.2, 1.2, -0.3];
        L(() => { const [x, y] = proj(dog.root, [0, 2.4, 0]); if (u > 0.2 && u < 1.2) pop('！', clamp(x, 200, 880), y, 100, '#ff3d6e', u - 0.2); });
        L(() => pill('回来啦！', 540, 1250, 46, MINT, '#fff', u - 1.7));
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.position.set(-0.55, 0, 0.2); dog.root.scale.setScalar(0.72); dog.root.rotation.y = 0.3 + 0.2 * Math.sin(lt * 1.2);
      mouthSock.visible = true;
      dog.update(gt, { hop: 0.7, wag: 2, mouth: 'hold', eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      cat.root.position.set(0.85, 0, 0.3); cat.root.scale.setScalar(0.62); cat.root.rotation.y = -0.4;
      cat.update(gt + 0.4, { hop: 0.5, yaw: -0.35, tilt: 0.2 * Math.sin(lt * 2), look: -0.8 });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { mountain: 0.035, chase: 0.008 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 震屏
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) * (name === 'mountain' ? 0.5 + smooth(lt / dur) : 1);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * 6 * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * 6 * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('你家的狗', 0, -60, 72, INK); txt('喜欢叼你的鞋和袜子吗？', 0, 50, 70, ORANGE); ctx.restore();
    txt('原因有点暖', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它叼走的不是袜子', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('是你的味道', 540, 575, 92, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.7) / 0.4);
    txt('你家狗最爱叼什么？', 540, 710, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.2) / 0.4);
    txt('评论区告诉我 ↓', 540, 815, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
    for (let k = 0; k < 3; k++) {   // 爱心
      const u = clamp((lt - 0.5 - k * 0.2) / 0.5), s = 70 * back(u) * (1 + 0.08 * Math.sin(lt * 6 + k));
      if (u > 0) ctx.drawImage(heartTex.userData.canvas, 380 + k * 160 - s / 2, 920 - s / 2 + 10 * Math.sin(lt * 3 + k), s, s);
    }
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
