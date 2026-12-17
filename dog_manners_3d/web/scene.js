// 《狗狗的礼仪》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeDog } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 第几条, 字幕, 英文, 信号, 意思]
const SCENES = [
  [3.0, 'title', 0, '', '', '', ''],
  [4.0, 'curve', 1, '礼仪1：见面不走直线\n绕个弧线，慢慢靠近', 'Rule 1: No beeline. Approach in a gentle curve.', '弧线靠近', '我很友好'],
  [3.8, 'sniff', 2, '礼仪2：闻屁股＝打招呼\n气味里藏着“我是谁”', 'Rule 2: A sniff is a hello. Scent says who you are.', '闻一闻', '认识一下'],
  [3.6, 'eyes', 3, '礼仪3：不要一直盯着看\n移开视线、慢慢眨眼更友好', "Rule 3: Don't stare. Looking away and slow blinks are polite.", '移开视线', '不跟你较劲'],
  [3.8, 'bow', 4, '礼仪4：玩耍鞠躬\n前低后高＝“来玩吧，闹着玩的”', "Rule 4: The play bow: front down, rear up. \"Let's play, just for fun!\"", '玩耍鞠躬', '只是玩哦'],
  [3.6, 'calm', 5, '礼仪5：打哈欠、舔鼻子\n常是“我有点紧张，冷静一下”', 'Rule 5: Yawning and nose-licking often mean "I\'m a bit tense, let\'s calm down."', '哈欠/舔鼻子', '冷静一下'],
  [4.6, 'human', 6, '人类礼仪：先问主人，侧身蹲低\n手放低让它闻，别从头顶拍', 'For humans: ask first, turn sideways, offer a low hand. No pats on the head.', '侧身蹲低', '我不吓你'],
  [4.8, 'why', 6, '狗狗主要靠气味和肢体语言交流\n这些礼仪都在说：我没有恶意', 'Dogs talk with scent and body language. Every rule says: I mean no harm.', '', ''],
  [4.6, 'back', 6, '你懂它的礼仪\n它就更愿意信任你', 'Learn their manners, and they will trust you more.', '', ''],
  [3.6, 'end', 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8445a';

// ------------------------------------------------------------------ renderer (不加景深/滤镜, 画面保持清晰)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff6f0', '#9cc98a', 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3e2', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#5fa8ee') }, bot: { value: new THREE.Color('#c6e4fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 公园
const park = new THREE.Group(); scene.add(park);
const trees = [], clouds = [], flowers = [];
{
  const grass = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7fcf6a'; g.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,160,70,0.35)' : 'rgba(190,240,150,0.35)'; g.fillRect(r() * w, r() * h, 3, 9 + r() * 8); }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(10, 10);
  const ground = mesh(new THREE.PlaneGeometry(80, 80), std('#ffffff', { map: grass }), false, true); ground.rotation.x = -Math.PI / 2; park.add(ground);
  const sand = mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.02, 64), std('#f6dcae'), false, true); sand.position.set(0, 0.01, 0.4); park.add(sand);
  // 白色尖栅栏
  for (let i = -24; i <= 24; i++) { const p = box(0.18, 0.9, 0.08, '#ffffff', 0.03); p.position.set(i * 0.5, 0.45, -6); park.add(p); }
  for (const y of [0.3, 0.7]) { const rail = box(24.5, 0.1, 0.06, '#ffffff', 0.02); rail.position.set(0, y, -6.05); park.add(rail); }
  // 马卡龙小楼
  const winTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0)';
    for (let y = 24; y < h - 20; y += 52) for (const x of [22, 74]) { g.fillStyle = '#9fd4f7'; g.fillRect(x, y, 32, 34); g.fillStyle = '#ffffff'; g.fillRect(x + 14, y, 4, 34); }
  });
  const cols = ['#f48fb1', '#ffd36b', '#9ad3f5', '#b9a1f0', '#ff9e80', '#8fdcb5'];
  const r = rng(12);
  for (let i = 0; i < 12; i++) {
    const x = -15 + i * 2.7 + r() * 0.6, h = 3 + r() * 4, z = -12 - r() * 3;
    const b = mesh(rbox(2.2, h, 2.0, 0.12), std(cols[i % 6], { map: winTex })); b.position.set(x, h / 2, z); park.add(b);
    const roof = mesh(new THREE.ConeGeometry(1.7, 1.2, 4), std(['#e8588a', '#8464c4', '#ff8a5c'][i % 3])); roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 0.6, z); park.add(roof);
  }
  // 方块树
  for (const [x, z, s] of [[-4.2, -3.6, 1.1], [4.4, -3.2, 1.0], [-6.5, -1.0, 1.2], [6.8, -0.5, 1.15], [-2.0, -7.5, 1.3], [2.8, -8, 1.2]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); park.add(t);
    const trunk = box(0.4, 1.6, 0.4, '#b98252', 0.06); trunk.position.y = 0.8; t.add(trunk);
    const crown = new THREE.Group(); crown.position.y = 1.6; t.add(crown);
    for (const [cx, cy, cz, cs, c] of [[0, 0.6, 0, 1.5, '#5cbf63'], [0.5, 1.2, 0.2, 1.0, '#7bd46e'], [-0.5, 1.1, -0.1, 1.0, '#4fae5a'], [0, 1.7, 0, 0.8, '#8fe07d']]) {
      const m = box(cs, cs, cs, c, 0.12); m.position.set(cx, cy, cz); crown.add(m);
    }
    trees.push(crown);
  }
  // 云
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(); c.position.set(-20 + i * 8, 9 + (i % 3) * 1.6, -30 - (i % 2) * 6); scene.add(c);
    for (const [x, y, s] of [[0, 0, 2.2], [1.6, 0.3, 1.6], [-1.5, 0.1, 1.5], [0.5, 1.0, 1.4]]) { const m = mesh(rbox(s * 1.3, s, s, 0.3), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 }), false, false); m.position.set(x, y, 0); c.add(m); }
    clouds.push(c);
  }
  // 小花
  const fc = ['#ff7aa8', '#ffd34d', '#ffffff', '#b28cff', '#ff9e80'];
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, d = 4.2 + r() * 4;
    const f = new THREE.Group(); f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.6 - 1); park.add(f);
    const st_ = box(0.04, 0.28, 0.04, '#4fae5a', 0.01); st_.position.y = 0.14; f.add(st_);
    const hd = box(0.16, 0.12, 0.16, fc[i % 5], 0.04); hd.position.y = 0.32; f.add(hd);
    flowers.push(f);
  }
}
// 路线小砖 (礼仪1): 红色直线 / 绿色弧线
const A0 = new THREE.Vector3(-2.7, 0, 1.7), A1 = new THREE.Vector3(0.45, 0, 0.75), ACtl = new THREE.Vector3(-0.6, 0, 3.6);
const B0 = new THREE.Vector3(1.4, 0, -0.75);
const bez = (u) => new THREE.Vector3().copy(A0).multiplyScalar((1 - u) ** 2).addScaledVector(ACtl, 2 * u * (1 - u)).addScaledVector(A1, u * u);
const straightTiles = [], curveTiles = [];
for (let i = 0; i < 12; i++) {
  const u = (i + 0.5) / 12, p = A0.clone().lerp(B0, u);
  const m = mesh(rbox(0.16, 0.04, 0.3, 0.02), std(RED, { emissive: RED, emissiveIntensity: 0.25 }), false, false);
  m.position.set(p.x, 0.04, p.z); m.rotation.y = Math.atan2(B0.x - A0.x, B0.z - A0.z); park.add(m); straightTiles.push(m);
}
for (let i = 0; i < 16; i++) {
  const u = (i + 0.5) / 16, p = bez(u), q = bez(u + 0.01);
  const m = mesh(rbox(0.16, 0.04, 0.3, 0.02), std(MINT, { emissive: MINT, emissiveIntensity: 0.25 }), false, false);
  m.position.set(p.x, 0.045, p.z); m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); park.add(m); curveTiles.push(m);
}
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const dogA = makeDog('honey', 0); scene.add(dogA.root);
const dogB = makeDog('sky', 3); scene.add(dogB.root);
const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparks = makeSparkles(40, [16, 8, 10], '#fffbe8', 0.7, 7, 0.12); scene.add(sparks);
const petals = makeSparkles(26, [16, 9, 10], '#ffa8c8', 0.9, 11, -0.35); scene.add(petals);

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
  ctx.fillStyle = 'rgba(66,38,63,0.25)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 4, y - size * 0.78 + 6, w, size * 1.56, size * 0.78); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, col = INK) {   // 白色对话气泡, 尾巴朝下
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5 * k;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.moveTo(x - 18 * k, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 26 * k); ctx.lineTo(x + 18 * k, y + h / 2 - 2);
  ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 16 * k, y + h / 2 - 8 * k, 32 * k, 10 * k);
  txt(s, x, y + 2, size, col);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function mark(ok, x, y, age, s = 70) {   // 大大的 ✓ / ✗
  if (age < 0) return; s *= back(age / 0.3);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, s * 0.75, 0, 7); ctx.fill();
  ctx.strokeStyle = ok ? MINT : RED; ctx.lineWidth = s * 0.2; ctx.beginPath();
  if (ok) { ctx.moveTo(x - s * 0.38, y); ctx.lineTo(x - s * 0.08, y + s * 0.3); ctx.lineTo(x + s * 0.4, y - s * 0.32); }
  else { ctx.moveTo(x - s * 0.32, y - s * 0.32); ctx.lineTo(x + s * 0.32, y + s * 0.32); ctx.moveTo(x + s * 0.32, y - s * 0.32); ctx.lineTo(x - s * 0.32, y + s * 0.32); }
  ctx.stroke();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, n, , , sig, mean] = sc;
  if (!n) return;
  const x = 34, y = 540;
  ctx.fillStyle = 'rgba(66,38,63,0.32)'; ctx.beginPath(); ctx.roundRect(x - 14, y - 44, 330, sig ? 400 : 240, 26); ctx.fill();
  txt('狗狗礼仪', x, y, 46, '#fff', INK, 8, 'left');
  txt('D O G   M A N N E R S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(n), x, y + 118, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(n)).width;
  txt('/ 6 条', x + w + 12, y + 138, 40, '#fff', INK, 8, 'left');
  if (sig) {
    [`信号: ${sig}`, `意思: ${mean}`].forEach((l, i) => txt(l, x, y + 200 + i * 44, 32, '#fff', INK, 7, 'left'));
    ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(x, y + 290, 220, 50, 25); ctx.fill();
    txt('+1 礼仪', x + 110, y + 316, 30, '#fff');
  } else {
    ctx.fillStyle = MINT; ctx.beginPath(); ctx.roundRect(x, y + 176, 220, 50, 25); ctx.fill();
    txt('全部学会', x + 110, y + 202, 30, '#fff');
  }
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1010) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 86 - 20, ew, '#fff', INK, 7);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const face = (obj, x, z, tx, tz) => { obj.position.set(x, 0, z); obj.rotation.set(0, Math.atan2(tx - x, tz - z), 0); };

function setup(name, lt, dur, gt) {
  park.visible = true; stage.visible = false;
  for (const o of [dogA.root, dogB.root, cat.root, person.root]) { o.visible = false; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  straightTiles.forEach(m => m.visible = false); curveTiles.forEach(m => m.visible = false);
  hearts.forEach(h => h.visible = false);
  camera.fov = 32; hemi.intensity = 1.55; hemi.color.set('#fff6f0'); sun.intensity = 2.4; sun.color.set('#fff3e2');
  setSky('#5fa8ee', '#c6e4fb');
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.2, 0];
  switch (name) {
    case 'title': {
      face(dogA.root, -0.9, 0.5, 0, 6); dogA.root.rotation.y += 0.25;
      dogA.update(gt, { hop: 1, wag: 1, wagHz: 3, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), tongue: 'pant' });
      face(dogB.root, 1.0, 0.3, 0, 6); dogB.root.rotation.y -= 0.25;
      dogB.update(gt, { hop: 1, wag: 1, wagHz: 3, yaw: -0.3 * Math.sin(lt * 2.2), tilt: -0.15 * Math.sin(lt * 2.4), eyes: 'happy' });
      camPos = [0, 2.6, 12]; camTgt = [0, 1.5, 0];
      break;
    }
    case 'curve': {
      face(dogB.root, B0.x, B0.z, A0.x, A0.z);
      dogB.update(gt, { wag: 0.4, yaw: 0.2 * Math.sin(lt), look: 0.5 });
      straightTiles.forEach((m, i) => { m.visible = lt > 0.2 + i * 0.04; });
      const u = smooth((lt - 1.3) / 2.4);
      curveTiles.forEach((m, i) => { m.visible = lt > 1.0 + i * 0.03; });
      const p = bez(u), q = bez(Math.min(1, u + 0.02)), dirA = u < 0.999 ? Math.atan2(q.x - p.x, q.z - p.z) : Math.atan2(B0.x - A1.x, B0.z - A1.z) - 0.9;
      dogA.root.position.set(p.x, 0, p.z); dogA.root.rotation.y = dirA;
      const moving = lt > 1.3 && u < 0.99;
      dogA.update(gt, { walk: moving ? 0.7 : 0, wag: 0.6, yaw: moving ? 0.25 : 0.5, look: 0.4, dropY: lt < 0.8 ? drop(lt) : 0 });
      camPos = [-1.0, 12, 12]; camTgt = [-1.0, 0.2, 0.7]; camera.fov = 36;
      L(() => { const [x, y] = projW(...A0.clone().lerp(B0, 0.5).toArray()); mark(false, x, y - 20, lt - 0.7, 80); pill('直冲过去＝像在挑衅', x + 40, y - 130, 38, RED, '#fff', lt - 0.8); });
      L(() => { const [x, y] = projW(...bez(0.5).toArray()); mark(true, x, y + 10, lt - 1.6, 80); pill('绕弧线＝我很友好', x + 70, y + 120, 40, MINT, '#fff', lt - 1.8); });
      L(() => { if (u > 0.95) { const [x, y] = proj(dogB.root, [0, 2.5, 0]); bubble('你好呀~', x, y, 40, lt - 3.6); } });
      break;
    }
    case 'sniff': {   // 头对尾, 互相闻
      face(dogA.root, -0.85, 0.7, 5, 0.7); face(dogB.root, -0.45, -0.7, -5, -0.7);
      const sn = 0.06 * Math.sin(gt * 22) * (lt > 0.5 ? 1 : 0);
      dogA.update(gt, { dropY: drop(lt), pitch: 0.38 + sn, yaw: 0.4, wag: 0.8, wagHz: 3 });
      dogB.update(gt, { pitch: 0.38 - sn, yaw: 0.4, wag: 0.8, wagHz: 3.2, look: -0.5 });
      camPos = [0.6, 9.5, 9.5]; camTgt = [-0.7, 0.6, 0]; camera.fov = 36;
      L(() => {   // 气味波纹从尾巴飘到鼻子
        if (lt < 0.6) return;
        for (const [d, sx] of [[dogB, 1], [dogA, -1]]) {
          const [x, y] = proj(d.root, [0, 1.0, -0.95]);
          ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) { const ph = (gt * 1.2 + k / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * ph);
            ctx.beginPath(); for (let s = 0; s <= 10; s++) { const xx = x + sx * (s * 7) , yy = y - 40 - ph * 120 - s * 4 + 10 * Math.sin(s * 0.9 + gt * 6); s ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
          ctx.globalAlpha = 1;
        }
      });
      const [bx] = [0];
      ['我是谁', '男孩/女孩', '今天心情'].forEach((s, i) => L(() => { const [x, y] = proj(dogB.root, [0, 2.2, -0.9]); pill(s, clamp(x + (i - 1) * 230, 440, 900), y - 70 - (i % 2) * 90, 36, [PINK, SKY, LAV][i], '#fff', lt - 1.3 - i * 0.4); }));
      L(() => pop('嗅嗅~', 800, 1290, 70, PINK, lt - 0.6));
      break;
    }
    case 'eyes': {
      face(dogA.root, -1.15, 0.2, 5, -0.6); face(dogB.root, 1.15, -0.2, -5, 0.6);
      const away = smooth((lt - 1.5) / 0.5);
      dogA.update(gt, { yaw: lerp(0, -1.05, away), pitch: 0.1 * away, look: lerp(0.9, -0.3, away), wag: 0.3 + 0.4 * away, blink: lt > 2.2 ? Math.max(0, Math.sin((lt - 2.2) * 2.6)) : 0, brow: lt < 1.5 ? 1 : 0 });
      dogB.update(gt, { look: lerp(0.9, 0.2, away), wag: lerp(0.15, 0.9, smooth((lt - 2.3) / 0.5)), wagHz: 3, brow: lt < 1.6 ? 1 : 0, eyes: lt > 2.6 ? 'happy' : 'normal', dropY: drop(lt) });
      camPos = [0, 2.6, 11.5]; camTgt = [0, 1.1, 0]; camera.fov = 40;
      L(() => { if (lt < 1.5) {   // 两道“瞪”的视线
        const [x1, y1] = proj(dogA.headPivot, [0, 0.45, 0.6]), [x2, y2] = proj(dogB.headPivot, [0, 0.45, 0.6]);
        ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -gt * 120;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
        mark(false, (x1 + x2) / 2, (y1 + y2) / 2 - 90, lt - 0.4, 80); pop('一直盯着看', 540, 620, 64, RED, lt - 0.6);
      } });
      L(() => { const [x, y] = proj(dogA.root, [0, 2.6, 0]); pill('移开视线', x + 60, y, 40, MINT, '#fff', lt - 1.8); });
      L(() => { const [x, y] = proj(dogA.root, [0, 2.6, 0]); pill('慢慢眨眼', x + 60, y + 90, 40, SKY, '#fff', lt - 2.3); });
      L(() => { if (lt > 2.6) { const [x, y] = proj(dogB.root, [0, 2.6, 0]); mark(true, x, y, lt - 2.6, 80); } });
      break;
    }
    case 'bow': {    // 鞠躬邀请, 然后一起疯跑 (高潮)
      if (lt < 2.0) {
        face(dogA.root, -0.9, 0.3, 1.2, 0); face(dogB.root, 1.2, 0, -0.9, 0.3);
        const bw = smooth((lt - 0.2) / 0.3) * (1 - smooth((lt - 1.7) / 0.3));
        dogA.update(gt, { bow: bw, wag: 1, wagHz: 4, tongue: 'pant', look: 0.4, ears: 0.3 * bw });
        dogB.update(gt, { tilt: 0.3 * Math.sin(lt * 1.5), wag: smooth((lt - 0.8) / 0.4), wagHz: 3.5, eyes: lt > 1.0 ? 'happy' : 'normal', hop: lt > 1.3 ? 0.6 : 0 });
        camPos = [0.8, 2.4, 10.5]; camTgt = [0, 0.9, 0]; camera.fov = 38;
        L(() => { const [x, y] = proj(dogA.root, [0, 0.6, 0.6]); pill('前面低', x - 40, y + 70, 38, SKY, '#fff', lt - 0.5); });
        L(() => { const [x, y] = proj(dogA.root, [0, 1.7, -0.8]); pill('屁股高', x + 60, y - 60, 38, PINK, '#fff', lt - 0.8); });
        L(() => { const [x, y] = proj(dogA.root, [0, 2.3, 0.5]); bubble('来玩吧！', x + 80, y - 120, 46, lt - 1.1); });
      } else {   // 绕圈追跑
        const k = lt - 2.0, a = k * 3.4;
        for (const [d, off] of [[dogA, 0], [dogB, 1.1]]) {
          const ang = a - off, x = 1.6 * Math.cos(ang), z = 0.2 + 1.1 * Math.sin(ang);
          d.root.position.set(x, 0, z); d.root.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.69) ;
          d.update(gt, { walk: 1.4, wag: 1, wagHz: 5, tongue: 'pant', hop: 0.5, eyes: 'happy' });
        }
        camPos = [0, 4.0, 12.5]; camTgt = [0, 0.8, 0.2]; camera.fov = 38;
        L(() => pop('冲呀！', 760, 600, 110, PINK, k - 0.1));
        L(() => pill('玩得开心，不是打架', 540, 1250, 42, MINT, '#fff', k - 0.4));
      }
      break;
    }
    case 'calm': {   // 打哈欠 + 舔鼻子
      face(dogA.root, 0, 0, 0.5, 6);
      const y1 = clamp((lt - 0.4) / 1.3), yawn = Math.sin(Math.PI * y1);
      const lk = lt > 2.0 && lt < 3.4 ? Math.max(0, Math.sin((lt - 2.0) * Math.PI * 2.1)) : 0;
      dogA.update(gt, { jaw: yawn * 1.15, eyes: yawn > 0.35 ? 'closed' : 'normal', pitch: -0.25 * yawn, tongue: lt > 2.0 && lt < 3.4 ? 'lick' : 'in', lick: lk, wag: 0.2, ears: -0.2 * yawn, look: lt > 2 ? -0.5 : 0, dropY: lt < 0.4 ? drop(lt + 0.3) : 0 });
      face(person.root, 1.9, -1.6, 0, 0); person.update(lt, { headYaw: -0.3 });
      camPos = [0.0, 2.0, 6.8]; camTgt = [-0.35, 1.35, 0];
      L(() => { const [x, y] = proj(dogA.headPivot, [0, 1.0, 0]); pill('打哈欠', 330, 420, 44, LAV, '#fff', lt - 0.8); });
      L(() => { const [x, y] = proj(dogA.headPivot, [0, 1.0, 0]); pill('舔鼻子', 760, 420, 44, PINK, '#fff', lt - 2.1); });
      L(() => { if (lt > 0.7 && lt < 1.7) pop('啊~呜', 760, 560, 70, LAV, lt - 0.7); });
      L(() => pill('不一定是困了哦', 540, 1290, 40, SKY, '#fff', lt - 1.4));
      break;
    }
    case 'human': {  // 女生侧身蹲下, 手放低; 狗狗过来闻
      const ck = smooth((lt - 0.9) / 0.6);
      person.root.position.set(-1.0, 0, -0.2); person.root.rotation.y = lerp(0.4, 1.2, ck);
      person.update(lt, { crouch: ck, reachLow: lt > 1.4 ? smooth((lt - 1.4) / 0.4) * (lt < 3.2 ? 1 : 0) : 0, pet: lt > 3.2, headYaw: 0.1 });
      const ap = smooth((lt - 1.6) / 1.2);
      face(dogA.root, lerp(2.8, 1.0, ap), lerp(0.6, 0.1, ap), -1, 0);
      dogA.update(gt, { walk: ap > 0.02 && ap < 0.98 ? 0.7 : 0, pitch: ap > 0.9 && lt < 3.2 ? 0.2 + 0.05 * Math.sin(gt * 20) : -0.1, wag: lt > 3.2 ? 1 : 0.4, wagHz: 3.5, eyes: lt > 3.3 ? 'happy' : 'normal', look: -0.4 });
      camPos = [0.4, 2.8, 11.0]; camTgt = [0.1, 1.2, 0]; camera.fov = 36;
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('可以摸摸它吗？', clamp(x, 300, 780), y, 40, lt - 0.15); });
      L(() => pill('侧身 + 蹲低', 330, 1210, 40, SKY, '#fff', lt - 1.1));
      L(() => pill('手背放低，让它先闻', 700, 1290, 40, MINT, '#fff', lt - 2.0));
      L(() => { if (lt > 3.2) { pill('摸下巴/胸口', 330, 430, 40, MINT, '#fff', lt - 3.2); mark(true, 560, 430, lt - 3.3, 60);
        pill('拍头顶', 780, 430, 40, RED, '#fff', lt - 3.5); mark(false, 930, 430, lt - 3.6, 60); } });
      break;
    }
    case 'why': {
      park.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#dccbf7');
      face(dogA.root, -0.85, 0.2, 0, 6); face(dogB.root, 0.85, 0.2, 0, 6);
      dogA.root.rotation.y += 0.3 * Math.sin(lt * 0.7);
      dogA.update(gt, { dropY: drop(lt), yaw: 0.35 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), wag: 0.7, look: Math.sin(lt * 1.3) });
      dogB.update(gt, { dropY: drop(lt - 0.2), yaw: -0.3 * Math.sin(lt * 1.1), tilt: -0.15 * Math.sin(lt * 1.7), wag: 0.7, tongue: 'pant' });
      [['弧线靠近 = 不对峙', SKY], ['闻一闻 = 认识你', PINK], ['移开视线 = 不较劲', MINT], ['鞠躬 = 只是玩', LAV]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 300 + i * 112, 42, c, '#fff', lt - 0.3 - i * 0.7)));
      camPos = [-0.4, 2.6, 12.5]; camTgt = [-0.4, 1.0, 0]; camera.fov = 36;
      break;
    }
    case 'back': {   // 温暖反转: 夕阳下, 两只狗围着女生摇尾巴
      hemi.color.set('#ffe8d2'); sun.color.set('#ffd2a0'); setSky('#f7a6c4', '#ffe0b8');
      const w = smooth(clamp(lt / 1.6));
      face(person.root, 0, -0.4, 0, 6); person.update(lt, { wave: lt < 1.8, crouch: smooth((lt - 1.8) / 0.6) * 0.8, pet: lt > 2.4 });
      face(dogA.root, lerp(-3, -0.95, w), 0.5, 0, -0.2); face(dogB.root, lerp(3, 1.0, w), 0.55, 0, -0.2);
      dogA.update(gt, { walk: w < 1 ? 0.8 : 0, wag: 1, wagHz: 4.5, eyes: 'happy', pitch: -0.25, tongue: 'pant' });
      dogB.update(gt, { walk: w < 1 ? 0.8 : 0, wag: 1, wagHz: 4.2, eyes: 'happy', pitch: -0.25, hop: lt > 2 ? 0.4 : 0 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.8, 12]; camTgt = [0, 1.5, 0]; camera.fov = 36;
      L(() => pill('身体放松 + 尾巴大幅摇 = 开心', 540, 1270, 38, PINK, '#fff', lt - 1.8));
      break;
    }
    case 'end': {
      park.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      face(dogA.root, -1.3, 0.2, 0, 6); face(dogB.root, 1.3, 0.2, 0, 6);
      for (const d of [dogA, dogB]) { d.root.scale.setScalar(0.75); }
      dogA.update(gt, { hop: 0.6, wag: 1, wagHz: 4, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tongue: 'pant' });
      dogB.update(gt, { hop: 0.6, wag: 1, wagHz: 4, eyes: 'happy', yaw: -0.3 * Math.sin(lt * 2.2) });
      cat.root.position.set(0, 0, 0.6); cat.root.scale.setScalar(0.6); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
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
  // 镜头: 冲进去回弹 + 慢推 + 手持轻晃; 疯跑段加震屏
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = name === 'bow' && lt > 2.0 ? 0.035 : 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  // 环境一直在动: 云飘、树晃、花摆
  clouds.forEach((c, k) => { c.position.x = -22 + ((k * 8 + gt * 0.8) % 48); });
  trees.forEach((c, k) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + k); c.rotation.x = 0.02 * Math.sin(gt * 1.1 + k * 2); });
  flowers.forEach((f, k) => { f.rotation.z = 0.15 * Math.sin(gt * 2 + k); });
  sparks.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -150, 820, 300, 36); ctx.fill();
    txt('假如狗狗也讲礼仪', 0, -58, 72, INK); txt('它们会怎么打招呼？', 0, 52, 76, '#ee7a3c'); ctx.restore();
    txt('6 条狗狗礼仪，你懂几条？', 540, 790, 58, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('礼貌，是最好的见面礼', 540, 560, 68, '#ffffff', '#c23f74', 12);
    txt('你家狗狗怎么打招呼？', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
