// 《假如你离家越来越久，你家猫会忘了你吗？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主题: 都说“猫没良心、狗才念旧”, 其实猫一点也不比狗容易忘记主人 —— 只是它把想念藏起来了.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor, makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 天数起, 天数止, 字幕, 英文, 狗的状态, 猫的状态, 红标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [4.0, 'day1', 0, 1, '离家1天：狗扑上来转圈圈\n猫：哦。', 'Day 1: The dog spins in circles. The cat: "Oh. It\'s you."', '扑上来转圈', '假装没看见', '它忘了你？'],
  [4.0, 'day7', 1, 7, '第7天：门还没开\n猫的耳朵已经先转过去了', 'Day 7: The door isn\'t even open, but its ears already turned to you.', '门口狂叫', '耳朵先认出你', '其实记得'],
  [3.8, 'day30', 7, 30, '第30天：你在摄像头里叫它\n它满屋子找你', 'Day 30: You call it through the pet cam. It searches the whole house for you.', '睡着了', '到处找你', '一直记得'],
  [3.6, 'day180', 30, 180, '第180天：一进门\n它就用头蹭你的腿', 'Day 180: The moment you walk in, it rubs its head on your leg.', '疯狂摇尾', '蹭蹭你', '一直记得'],
  [4.6, 'climax', 180, 1000, '第1000天：听见你的脚步声\n它第一个冲到门口', 'Day 1000: It hears your footsteps and is first to the door.', '扑上来', '冲进你怀里', '从没忘记！'],
  [6.0, 'why', 0, 0, '狗把想念写在脸上\n猫把想念藏在心里', 'Dogs show they missed you. Cats keep it inside.', '', '', ''],
  [5.0, 'back', 0, 0, '下次它对你慢慢眨眼\n记得也慢慢眨回去', 'Next time it slow-blinks at you, slow-blink back.', '摇尾巴', '慢眨眼', '我信任你'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '谁说猫没良心', '我家猫也是这样', '眼泪不值钱', '它一直都记得', '狗：我也记得！', '哭死', '呜呜呜',
  '猫：我只是不说', '想我家猫了', '+1', '这谁顶得住', '下班就回家', '猫猫等你好久', '原来它都记得', '泪目'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', GOLD = '#f0a020';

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
const moon = new THREE.PointLight('#9fb4ff', 0, 14); moon.position.set(1.4, 3.2, -2.4); scene.add(moon);
const hallLight = new THREE.PointLight('#ffe2b0', 0, 6); hallLight.position.set(-1.6, 2.6, -4.6); scene.add(hallLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅 (后墙上有一扇门, 门外是暖光走廊)
const room = new THREE.Group(); scene.add(room);
let glassMat; const curtains = [];
const DX = -1.6, DW = 1.4, DH = 3.5, WALL_Z = -3.4;    // 门的中心 x / 宽 / 高
const doorPiv = new THREE.Group();
const camDev = new THREE.Group();                       // 宠物摄像头
let camLed;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  // 后墙: 三块拼出门洞
  const wallM = std('#f2a7c3');
  const L0 = -8, R0 = 8, dl = DX - DW / 2, dr = DX + DW / 2;
  const wl = mesh(new THREE.PlaneGeometry(dl - L0, 9), wallM, false, true); wl.position.set((L0 + dl) / 2, 4.5, WALL_Z); room.add(wl);
  const wr = mesh(new THREE.PlaneGeometry(R0 - dr, 9), wallM, false, true); wr.position.set((dr + R0) / 2, 4.5, WALL_Z); room.add(wr);
  const wt = mesh(new THREE.PlaneGeometry(DW, 9 - DH), wallM, false, true); wt.position.set(DX, DH + (9 - DH) / 2, WALL_Z); room.add(wt);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  // 门外的走廊 (暖光)
  const hallF = mesh(new THREE.PlaneGeometry(2.6, 3), std('#e9c9a6'), false, true); hallF.rotation.x = -Math.PI / 2; hallF.position.set(DX, 0.002, WALL_Z - 1.5); room.add(hallF);
  const hallB = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.5), new THREE.MeshBasicMaterial({ color: '#ffe6c2' })); hallB.position.set(DX, 2.25, WALL_Z - 3.0); room.add(hallB);
  for (const sx of [-1, 1]) { const s_ = mesh(new THREE.PlaneGeometry(3, 4.5), std('#ffd9b0'), false, true); s_.rotation.y = -sx * Math.PI / 2; s_.position.set(DX + sx * 1.3, 2.25, WALL_Z - 1.5); room.add(s_); }
  // 门框 + 门 (天空蓝, 金色把手, 小爱心窗)
  for (const [w, h, x, y] of [[DW + 0.3, 0.16, DX, DH + 0.08], [0.15, DH, dl - 0.075, DH / 2], [0.15, DH, dr + 0.075, DH / 2]]) {
    const f = box(w, h, 0.2, '#ffffff', 0.03); f.position.set(x, y, WALL_Z + 0.02); room.add(f);
  }
  doorPiv.position.set(dl, 0, WALL_Z + 0.04); room.add(doorPiv);
  const panel = box(DW - 0.04, DH - 0.04, 0.09, '#86bdf0', 0.03); panel.position.set(DW / 2, DH / 2, 0); doorPiv.add(panel);
  for (const y of [1.0, 2.45]) { const inset = box(DW - 0.5, 0.9, 0.04, '#9fcbf4', 0.02); inset.position.set(DW / 2, y, 0.05); doorPiv.add(inset); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 10), std('#ffd76a', { metalness: 0.4, roughness: 0.35 })); knob.position.set(DW - 0.2, 1.55, 0.1); doorPiv.add(knob);
  const hrt = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, color: '#ff8fab' })); hrt.scale.setScalar(0.42); hrt.position.set(DW / 2, 2.45, 0.09); doorPiv.add(hrt);
  // 门口地垫 + 鞋柜 + 宠物摄像头
  const mat = box(1.3, 0.03, 0.7, '#ffd36e', 0.01); mat.position.set(DX, 0.015, WALL_Z + 0.6); room.add(mat);
  const cab = box(0.9, 0.9, 0.55, '#fff3e4', 0.05); cab.position.set(-0.3, 0.45, WALL_Z + 0.35); room.add(cab);
  camDev.position.set(-0.3, 0.9, WALL_Z + 0.4); room.add(camDev);
  const cb = box(0.3, 0.26, 0.24, '#ffffff', 0.08); cb.position.y = 0.13; camDev.add(cb);
  const lens = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), std('#2b2b3a')); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.14, 0.12); camDev.add(lens);
  camLed = mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: '#7ff0a0' })); camLed.position.set(0.09, 0.22, 0.12); camDev.add(camLed);
  // 窗 + 马卡龙小城
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.35, 3.15]) {   // 会飘的窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.55, 2.7, 0.1, '#ffd36e', 0.04); c.position.y = -1.35; piv.add(c); curtains.push(piv);
  }
  // 猫爬架
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  // 左墙上的照片墙 (主人和猫狗的合照)
  const photo = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fd4f0'; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#fde0e9'; g.fillRect(40, 96, 70, 60); g.fillStyle = '#f6d3a4'; g.fillRect(140, 104, 64, 52);
    g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(128, 60, 22, 0, 7); g.fill();
  });
  for (const [z, y] of [[-1.6, 2.9], [-0.4, 3.3]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), std('#ffffff', { map: photo })); p.rotation.y = Math.PI / 2; p.position.set(-3.58, y, z); room.add(p); }
}
// 行李箱 (跟着主人走)
const suitcase = new THREE.Group(); scene.add(suitcase);
{
  const b = box(0.55, 0.75, 0.32, '#ff8fab', 0.08); b.position.y = 0.45; suitcase.add(b);
  for (const y of [0.3, 0.6]) { const s_ = box(0.57, 0.06, 0.34, '#ffffff', 0.02); s_.position.y = y; suitcase.add(s_); }
  const h = box(0.06, 0.38, 0.06, '#7a6a80', 0.02); h.position.set(-0.12, 1.0, 0); suitcase.add(h);
  const h2 = box(0.06, 0.38, 0.06, '#7a6a80', 0.02); h2.position.set(0.12, 1.0, 0); suitcase.add(h2);
  const h3 = box(0.32, 0.06, 0.08, '#7a6a80', 0.02); h3.position.set(0, 1.18, 0); suitcase.add(h3);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), std('#42263f')); w_.rotation.z = Math.PI / 2; w_.position.set(sx * 0.2, 0.05, 0); suitcase.add(w_); }
  const st_ = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex })); st_.scale.setScalar(0.2); st_.position.set(0.1, 0.5, 0.17); suitcase.add(st_);
}
// 彩带/纸屑 (重逢那一下)
function makeBits(n, size, colors, seed) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = size * (0.6 + r() * 0.8);
    const m = box(s, s * 0.3, s * (0.6 + r() * 0.5), colors[i % colors.length], s * 0.1);
    m.userData = { v: [(r() - 0.5) * 3.6, 2.4 + r() * 2.8, (r() - 0.5) * 2.4], spin: [(r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14], h: s * 0.15 };
    scene.add(m); arr.push(m);
  }
  return arr;
}
function burst(arr, t, o, k = 1) {
  arr.forEach(m => {
    m.visible = t >= 0; if (!m.visible) return;
    const { v, spin, h } = m.userData, vx = v[0] * k, vy = v[1] * k, vz = v[2] * k;
    const g = 4.0, y0 = o[1] - h, tl = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0))) / g, u = Math.min(t, tl);
    m.position.set(o[0] + vx * u, Math.max(h, o[1] + vy * u - g / 2 * u * u), o[2] + vz * u);
    m.rotation.set(spin[0] * u, spin[1] * u, spin[2] * u);
  });
}
const confetti = makeBits(40, 0.12, ['#ff8fab', '#86bdf0', '#ffd76a', '#9fe0b8', '#c9b3f0', '#ffffff'], 21);
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCatFor('E'); scene.add(cat.root); const C = cat.raw;   // 主角猫: E 款 (棒球帽 + 天空蓝爱心领巾)
const dog = makeDogFor('E'); scene.add(dog.root); const D = dog.raw;   // 狗: E 款 (同款棒球帽 + 领巾)
{ const u = dog.update; dog.update = (t, o) => { dog.root.visible = true; u(t, o); }; }
const girl = makeGirl('E'); scene.add(girl.root);                     // 主人: E 款 (长卷发 + 棒球帽 · 爱心大T + 牛仔短裤)
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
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
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 18, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 26); ctx.lineTo(x + 18, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function rings(x, y, age, col = '#ffffff', n = 3, maxR = 170) {   // 声波
  if (age < 0) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((age * 1.4 + i / n) % 1);
    ctx.strokeStyle = col; ctx.globalAlpha = 0.9 * (1 - u); ctx.lineWidth = 10 * (1 - u) + 3;
    ctx.beginPath(); ctx.arc(x, y, 30 + u * maxR, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 30 + u * maxR, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function speedLines(x, y, dir, gt) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const yy = y - 60 + i * 40, l = 80 + 50 * ((i * 37 + Math.floor(gt * 20)) % 3); ctx.beginPath(); ctx.moveTo(x + dir * 110, yy); ctx.lineTo(x + dir * (110 + l), yy); ctx.stroke(); }
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, d0, d1, , , dogS, catS, tag] = sc;
  if (!catS) return;
  const isBack = name === 'back';
  let v = Math.round(lerp(d0, d1, smooth(clamp((lt - 0.2) / (dur * 0.5)))));
  const vs = isBack ? '∞' : String(v);
  const x = 34, y = 500;
  txt(isBack ? '猫记得你' : '离家天数', x, y, 46, '#fff', INK, 8, 'left');
  txt(isBack ? 'R E M E M B E R' : 'D A Y S   A W A Y', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = (name === 'climax' ? 112 : 96) * (0.7 + 0.3 * back(lt / 0.4));
  const col = name === 'climax' && (lt * 4) % 1 < 0.5 ? '#ffe14a' : '#fff';
  txt(vs, x, y + 110, ns, col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  if (!isBack) txt('天', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`狗: ${dogS}`, `猫: ${catS}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const good = name !== 'day1';
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  ctx.fillStyle = isBack ? MINT : good ? '#e8587e' : '#9a8aa8'; ctx.beginPath(); ctx.roundRect(x, y + 276, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.climax] + 1.0, end = STARTS[IDX.why] - 0.02;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.2), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(Math.max(0, lt) / 0.7)) * 5;
const dropF = lt => (1 - bounce(clamp(lt / 0.5))) * 4;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function wp(obj, off) { obj.updateMatrixWorld(true); return obj.localToWorld(V3(...off)).toArray(); }
function frontCam(obj, off, dist, dy = 0, side = 0) { return { camPos: wp(obj, [off[0] + side, off[1] + dy, off[2] + dist]), camTgt: wp(obj, off) }; }
function shotOf(lt, cuts) { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return [k, k ? cuts[k - 1] : 0]; }

const DOOR_W = [DX, 0, WALL_Z];
const openDoor = k => { doorPiv.rotation.y = -1.7 * smooth(k); };
// 主人从门外走进来: t0 开始走, t1 到位
function girlEnter(lt, t0, t1, end = [DX + 0.15, -1.7], o = {}) {
  const k = clamp((lt - t0) / (t1 - t0)), p = smooth(k);
  girl.root.position.set(lerp(DX, end[0], p), 0, lerp(WALL_Z - 1.6, end[1], p)); girl.root.rotation.y = 0;
  girl.update(lt, { walk: k > 0 && k < 1, ...o });
  return k;
}
function carry() {   // 行李箱在主人右手边
  suitcase.visible = true;
  suitcase.position.set(...wp(girl.root, [0.66, 0, 0.05])); suitcase.rotation.y = girl.root.rotation.y;
}
// 事件时间 (与 make_audio.py 保持一致)
const EV = {
  d1Door: 0.2, d7Voice: 0.45, d7Door: 1.9, d30Voice: 1.95, d180Door: 0.1, cxSteps: [0.25, 0.55, 0.85], cxDoor: 1.55, cxLeap: 1.95, cxLand: 2.35,
  blink1: 1.0, blink2: 3.0,
};

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; dog.root.visible = false; girl.root.visible = false; suitcase.visible = false;
  confetti.forEach(m => m.visible = false);
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(0.75); C.legs.forEach(l => l.rotation.set(0, 0, 0));
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); sun.position.set(4, 9, 6); moon.intensity = 0; hallLight.intensity = 0; glassMat.color.set('#ffffff');
  camLed.material.color.set('#7ff0a0');
  setSky('#79b6f0', '#cfe6fb'); openDoor(0);
  curtains.forEach((c, i) => { c.rotation.z = 0.06 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.05 * Math.sin(gt * 0.9 + i); });
  let r = { camPos: [0, 2.4, 11.5], camTgt: [0, 1.3, 0], fov: 30, st: 0, shake: 0, calm: false };
  const set = o => Object.assign(r, o);
  switch (name) {
    case 'title': {   // 0 建立镜头: 摇臂降下. 主人拖着行李箱在门口挥手告别, 猫狗在地毯上
      openDoor(1); hallLight.intensity = 3;
      girl.root.position.set(DX + 0.1, 0, -2.3); girl.root.rotation.y = 0.15; girl.update(lt, { wave: true }); carry();
      cat.root.position.set(0.55, 0, 0.6); cat.root.rotation.y = -0.5; cat.root.scale.setScalar(0.8);
      cat.update(gt, { dropY: drop(lt), yaw: -0.3 + 0.2 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), look: -0.6 });
      dog.root.position.set(-0.4, 0, 1.0); dog.root.rotation.y = -0.6; dog.update(gt, { excited: true, headYaw: -0.3 });
      dog.root.position.y = drop(lt - 0.25) * 0.8;
      const k = smooth(lt / 3);
      set({ camPos: [0.2, lerp(4.4, 3.4, k), 13.5], camTgt: [-0.2, 3.0, -0.5] });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('乖乖在家哦～', x, y - 30, 40, lt - 0.9); });
      break;
    }
    case 'day1': {
      // 1A 门开了, 主人进门 “我回来啦！”   1B 狗扑上来绕着她转圈   1C 硬切猫: 趴在爬架上, 瞥一眼, 扭头. “哦。”
      openDoor((lt - EV.d1Door) / 0.5); hallLight.intensity = 3;
      const [k, st] = shotOf(lt, [1.4, 2.7]);
      girlEnter(lt, 0.3, 1.3, [DX + 0.2, -1.6], { wave: lt > 0.6, mood: undefined });
      const gp = girl.root.position;
      // 狗: 从地毯冲过去, 然后绕着主人转圈
      const dk = clamp((lt - 0.7) / 0.6);
      if (lt < 1.3) { dog.root.position.set(lerp(0.6, gp.x + 0.9, smooth(dk)), 0, lerp(1.0, gp.z + 0.5, smooth(dk))); dog.root.rotation.y = -2.4; }
      else { const a = (lt - 1.3) * 5.5; dog.root.position.set(gp.x + Math.cos(a) * 1.0, 0, gp.z + 0.3 + Math.sin(a) * 0.8); dog.root.rotation.y = -a; }
      dog.update(gt, { hop: true, excited: true, walk: true, happy: true, headYaw: 0.4 });
      if (k === 1) hearts.slice(0, 6).forEach((h, i) => { h.visible = true; const u = ((lt - 1.4) * 0.8 + i / 6) % 1; h.position.set(gp.x + Math.sin(i * 2.1) * 1.0, 0.8 + u * 2.4, gp.z + 0.6); h.scale.setScalar(0.28 * Math.sin(Math.PI * u) + 0.01); });
      // 猫在爬架顶层, 趴着
      cat.root.position.set(2.65, 2.14, -2.35); cat.root.rotation.y = -0.35; cat.root.scale.setScalar(0.7);
      const glance = smooth((lt - 2.9) / 0.25) * (1 - smooth((lt - 3.35) / 0.3));
      cat.update(gt, { eyes: 'half', yaw: lerp(0.5, -0.5, glance), pitch: 0.15, look: lerp(0.8, -1, glance), mouth: lt > 3.4 ? 'flat' : 'w', ears: 0.15 });
      C.legs.forEach(l => { l.rotation.x = -1.4; }); C.bodyPivot.position.y -= 0.22;
      if (k === 0) {
        set({ st, camPos: [-0.9, 2.4, 7.0], camTgt: [-1.5, 1.8, -2.6], fov: 32 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('我回来啦！', x, y - 20, 48, lt - 0.7); });
      } else if (k === 1) {
        set({ st, camPos: [1.6, 2.2, 7.0], camTgt: [-1.0, 1.5, -1.2], fov: 32 });
        L(() => { const [x, y] = proj(dog.root, [0, 1.6, 0]); pop('汪汪汪！', clamp(x, 220, 860), y - 30, 72, GOLD, lt - 1.5); });
        L(() => pill('狗：你终于回来了！！', 540, 1290, 42, GOLD, '#fff', lt - 1.7));
      } else {
        set({ st, ...frontCam(C.headPivot, [0, 0.3, 0.5], 7.0, 0.4, -0.8), fov: 28 });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.5, 0]); pop('哦。', x, y, 92, LAV, lt - 3.4); });
        L(() => pill('猫：瞥一眼，扭头', 540, 1290, 42, LAV, '#fff', lt - 2.9));
      }
      break;
    }
    case 'day7': {
      // 7A 猫脸近景 (门在背景): 门外传来你的声音, 门还没开, 耳朵先转过去 —— 猫能从声音认出主人
      // 7B 全景: 门开, 主人拖着行李箱进门, 猫竖着尾巴小跑过去
      const [k, st] = shotOf(lt, [1.9]);
      openDoor((lt - EV.d7Door) / 0.45); hallLight.intensity = 3;
      const heard = smooth((lt - EV.d7Voice - 0.15) / 0.25);
      if (k === 0) {
        cat.root.position.set(0.3, 0, 0.6); cat.root.rotation.y = 0.35;
        cat.update(gt, { yaw: lerp(0.1, -1.15, heard), pitch: lerp(0.1, -0.1, heard), tilt: lerp(0, -0.15, heard), look: lerp(0.3, -1, heard), eyes: 'normal', mouth: heard > 0.5 ? 'o' : 'w' });
        C.ears.forEach(e => { e.rotation.y += -0.6 * heard; e.rotation.x -= 0.2 * heard; });
        dog.root.position.set(1.8, 0, -0.6); dog.root.rotation.y = -0.9; dog.update(gt, { excited: heard > 0, headYaw: 0.4 * heard });
        set({ st, camPos: [1.7, 1.6, 6.4], camTgt: [-0.5, 1.35, -0.8], fov: 32 });
        L(() => { const [x, y] = projW([DX + 0.2, 2.0, WALL_Z + 0.1]); rings(x, y, lt - EV.d7Voice, '#ffffff'); bubble('咪咪～我回来啦', x + 170, y - 200, 40, lt - EV.d7Voice); });
        L(() => { const [x, y] = proj(C.headPivot, [0.45, 1.55, 0]); pop('!', x, y, 110, RED, lt - EV.d7Voice - 0.3); });
        L(() => pill('门还没开，耳朵先转过去了', 540, 1290, 40, PINK, '#fff', lt - 0.9));
      } else {
        girlEnter(lt, 2.0, 3.0, [DX + 0.1, -1.7], { wave: lt > 3.0 }); carry();
        const ck = clamp((lt - 2.05) / 1.2);
        cat.root.position.set(lerp(0.3, DX + 0.5, smooth(ck)), 0, lerp(0.6, -0.9, smooth(ck))); cat.root.rotation.y = lerp(-2.4, -2.6, ck);
        cat.update(gt, { walk: ck > 0 && ck < 1 ? 1.2 : 0, yaw: ck >= 1 ? 0.6 : 0, pitch: -0.25, eyes: lt > 3.2 ? 'happy' : 'normal', look: 0 });
        dog.root.position.set(DX + 1.6, 0, -1.0 + 0.2 * Math.sin(lt * 4)); dog.root.rotation.y = -1.8; dog.update(gt, { hop: true, excited: true, happy: true });
        set({ st, camPos: [2.0, 3.0, 9.6], camTgt: [-0.8, 1.5, -1.6], fov: 32 });
        L(() => { const [x, y] = proj(C.root, [0, 2.4, -1.3]); pill('尾巴竖起来 = 见到你很开心', x, Math.max(y, 380), 36, MINT, '#fff', lt - 2.6); });
      }
      break;
    }
    case 'day30': {
      // 30A 夜里, 背影: 猫一个人蹲在门口 (锁机位慢推)   30B 宠物摄像头里传来你的声音: 猫猛回头, 凑过去找你
      const off = smooth(lt / 0.25);
      hemi.intensity = lerp(1.5, 0.6, off); hemi.color.set('#9aa6e8'); sun.intensity = lerp(2.3, 0.4, off); moon.intensity = 5 * off;
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#2a3a78'), off));
      setSky('#2a3a78', '#4a5aa0');
      const [k, st] = shotOf(lt, [1.8]);
      const heard = smooth((lt - EV.d30Voice - 0.1) / 0.25);
      const go = clamp((lt - 2.7) / 0.9);
      cat.root.position.set(lerp(DX + 0.25, -0.75, smooth(go)), 0, lerp(-2.2, -2.2, go)); cat.root.rotation.y = lerp(Math.PI, Math.PI * 0.62, heard);
      cat.update(gt, { walk: go > 0 && go < 1 ? 1 : 0, yaw: k === 0 ? 0.15 * Math.sin(lt * 1.2) : lerp(0, -0.5, heard), pitch: -0.15, look: 0, eyes: 'normal', mouth: heard > 0.5 ? 'o' : 'w', ears: k === 0 ? 0.25 : 0 });
      dog.root.position.set(1.2, 0, 0.9); dog.root.rotation.y = -0.8; dog.update(gt, { tongue: false, headYaw: 0 });
      D.bodyPivot.position.y -= 0.3; D.headPiv.rotation.x = 0.35;
      camLed.material.color.set(lt > EV.d30Voice && (lt * 4) % 1 < 0.6 ? '#ff7aa8' : '#7ff0a0');
      if (k === 0) {
        set({ st, camPos: [0.9, 1.7, 5.2], camTgt: [DX + 0.3, 1.3, -2.8], fov: 32, calm: true });
        L(() => pill('每天晚上，都蹲在门口', 540, 1290, 40, '#2f3a78', '#fff', lt - 0.4));
        L(() => { const [x, y] = proj(dog.root, [0, 1.4, 0]); pop('zzz', x, y, 50, '#c9d6ff', lt - 0.2); });
      } else {
        set({ st, camPos: [1.9, 1.5, 1.6], camTgt: [-0.9, 0.9, -2.6], fov: 34 });
        L(() => { const [x, y] = proj(camDev, [0, 0.2, 0.1]); rings(x, y, lt - EV.d30Voice, '#ffb3cf'); bubble('咪咪～想我没？', x + 30, y - 150, 38, lt - EV.d30Voice, '#ffe7f0'); });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.5, 0]); pop('?!', x, y, 90, '#ffe14a', lt - EV.d30Voice - 0.25); });
        L(() => pill('听到你的声音，凑过去找你', 540, 1290, 40, '#2f3a78', '#fff', lt - 2.6));
      }
      break;
    }
    case 'day180': {
      // 180A 全景: 主人进门, 猫竖着尾巴迎上来   180B 低机位近景: 猫用头蹭她的小腿, 她蹲下来摸 (呼噜呼噜)
      openDoor((lt - EV.d180Door) / 0.35); hallLight.intensity = 3;
      const [k, st] = shotOf(lt, [1.4]);
      const gp = [DX + 0.3, -1.4];
      girlEnter(lt, 0.15, 1.05, gp, { crouch: 0.55 * smooth((lt - 1.6) / 0.4), pet: lt > 2.0 ? 1 : undefined, mood: lt > 1.8 ? 'soft' : undefined, headPitch: lt > 1.6 ? 0.35 : 0 }); carry();
      suitcase.position.x += 0.25;
      const ck = clamp((lt - 0.3) / 1.0);
      const rub = lt > 1.4 ? Math.sin((lt - 1.4) * 5) : 0;
      cat.root.position.set(lerp(1.0, gp[0] + 0.62, smooth(ck)), 0, lerp(0.7, gp[1] + 0.55 + 0.12 * rub, smooth(ck))); cat.root.rotation.y = ck < 1 ? -2.3 : lerp(-2.3, -0.25, smooth((lt - 1.3) / 0.35));
      cat.update(gt, { walk: ck > 0 && ck < 1 ? 1.1 : 0, yaw: ck >= 1 ? -0.6 + 0.18 * rub : 0, tilt: ck >= 1 ? -0.3 + 0.15 * rub : 0, eyes: lt > 1.6 ? 'happy' : 'normal', look: -0.5, mouth: 'w' });
      dog.root.position.set(gp[0] + 1.7, 0, gp[1] + 0.9); dog.root.rotation.y = -2.2; dog.update(gt, { excited: true, hop: true, happy: true });
      if (lt > 2.0) hearts.slice(0, 7).forEach((h, i) => { h.visible = true; const u = ((lt - 2.0) * 0.7 + i / 7) % 1; h.position.set(gp[0] + 0.6 + Math.sin(i * 2.1) * 0.6, 0.7 + u * 2.0, gp[1] + 0.8); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
      if (k === 0) {
        set({ st, camPos: [2.6, 2.6, 7.2], camTgt: [-0.9, 1.5, -1.3], fov: 32 });
      } else {
        set({ st, camPos: [-0.1, 1.5, 4.2], camTgt: [-0.9, 1.05, -1.0], fov: 34 });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.4, 0]); pop('呼噜呼噜～', x + 60, y - 20, 60, PINK, lt - 1.8); });
        L(() => pill('头蹭蹭 = 把你标记成“自己人”', 540, 1290, 38, PINK, '#fff', lt - 2.0));
      }
      break;
    }
    case 'climax': {
      // CA 贴地特写: 猫在地毯上打盹, 门外“哒、哒、哒”脚步声 —— 耳朵竖起, 眼睛瞪圆
      // CB 环绕大全景 + 震屏: 猫冲向门口, 门开, 一跃扑进主人怀里, 狗也扑上来, 彩带炸开, 满屏弹幕
      // CC 推近 (锁机位): 怀里的猫一脸幸福, 主人眼眶红了
      const [k, st] = shotOf(lt, [1.3, 3.3]);
      openDoor((lt - EV.cxDoor) / 0.3); hallLight.intensity = 3.5;
      const gp = [DX + 0.25, -1.75];
      const gk = girlEnter(lt, EV.cxDoor + 0.05, EV.cxDoor + 0.55, gp, {});
      const landed = lt > EV.cxLand;
      const hugK = smooth((lt - EV.cxLeap) / 0.35);
      girl.update(lt, { walk: gk > 0 && gk < 1, hug: hugK > 0 ? hugK : undefined, mood: landed ? (lt > 3.3 ? 'sad' : 'soft') : lt > EV.cxDoor + 0.4 ? 'shock' : undefined, headPitch: landed ? 0.28 : 0 });
      if (lt > EV.cxDoor) { carry(); suitcase.position.x += 0.3; }
      const woke = smooth((EV.cxSteps[0] + 0.2 - lt) / -0.2);
      if (lt < 1.3) {   // 打盹 → 惊醒
        cat.root.position.set(1.5, 0, 0.6); cat.root.rotation.y = 0.2;
        cat.update(gt, { eyes: woke > 0.5 ? 'normal' : 'half', open: woke > 0.5 ? 1.08 : undefined, yaw: lerp(0.2, -0.9, woke), pitch: lerp(0.25, -0.05, woke), look: lerp(0, -1, woke), ears: lerp(0.3, 0, woke), mouth: woke > 0.5 ? 'o' : 'w' });
        C.legs.forEach(l => { l.rotation.x = -1.4 * (1 - woke); }); C.bodyPivot.position.y -= 0.2 * (1 - woke);
      } else {
        const runK = clamp((lt - 1.35) / (EV.cxLeap - 1.35));
        const start = [1.5, 0.6], pre = [gp[0] + 0.15, gp[1] + 1.15];
        if (!landed) {
          if (lt < EV.cxLeap) { cat.root.position.set(lerp(start[0], pre[0], runK), 0, lerp(start[1], pre[1], runK)); }
          else { const u = (lt - EV.cxLeap) / (EV.cxLand - EV.cxLeap); const tgt = wp(girl.root, [0, 1.25, 0.62]);
            cat.root.position.set(lerp(pre[0], tgt[0], u), lerp(0, tgt[1], u) + 1.0 * Math.sin(Math.PI * u), lerp(pre[1], tgt[2], u)); cat.root.scale.setScalar(lerp(0.75, 0.5, u)); }
          cat.root.rotation.y = Math.PI + 0.25; cat.root.rotation.x = lt > EV.cxLeap ? -0.4 : 0;
          cat.update(gt, { walk: 2.6, yaw: 0, look: 0, mouth: 'o', eyes: 'normal' });
        } else {
          cat.root.position.set(...wp(girl.root, [0, 1.25, 0.62])); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(0.5);
          cat.update(gt, { eyes: 'happy', yaw: 0.1 * Math.sin(lt * 3), tilt: 0.25 + 0.1 * Math.sin(lt * 2.4), pitch: -0.2, mouth: 'w' });
          C.legs.forEach(l => { l.rotation.x = -1.0; });
        }
      }
      dog.root.visible = true;
      if (lt > EV.cxDoor) { const a = (lt - EV.cxDoor) * 5; dog.root.position.set(gp[0] + 1.0 + 0.3 * Math.cos(a), 0, gp[1] + 0.7 + 0.3 * Math.sin(a)); dog.root.rotation.y = -2.0; dog.update(gt, { hop: true, excited: true, happy: true }); }
      else { dog.root.position.set(1.6, 0, 0.3); dog.root.rotation.y = -1.2; dog.update(gt, { excited: lt > 0.6 }); }
      burst(confetti, lt - EV.cxLand, [gp[0], 2.0, gp[1] + 0.5], 0.9);
      if (landed) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - EV.cxLand) * 0.55 + i / 16) % 1; h.position.set(gp[0] + Math.sin(i * 2.3) * 1.5, 0.6 + u * 3.6, gp[1] + 0.5 + Math.cos(i * 1.7) * 0.6); h.scale.setScalar(0.34 * Math.sin(Math.PI * u) + 0.01); });
      if (k === 0) {
        set({ st, camPos: [3.4, 1.1, 5.8], camTgt: [-0.3, 1.2, -1.4], fov: 34 });
        EV.cxSteps.forEach((s, j) => L(() => { const [x, y] = projW([DX, 1.0, WALL_Z]); pop('哒', x - 60 + j * 70, y - 120 - j * 40, 64, '#6e3a3c', lt - s); }));
        L(() => { const [x, y] = projW([DX, 1.7, WALL_Z]); rings(x, y, lt - EV.cxSteps[0], '#ffe14a'); });
        L(() => pill('3年没见', 540, 400, 48, LAV, '#fff', lt - 0.1));
      } else if (k === 1) {
        const a = -0.55 + (lt - 1.3) * 0.32;
        set({ st, camPos: [gp[0] + Math.sin(a) * 8.8, 2.4, gp[1] + 0.6 + Math.cos(a) * 8.8], camTgt: [gp[0] + 0.3, 1.5, gp[1] + 0.6], fov: 34, shake: lt > EV.cxLand ? 0.012 * Math.exp(-(lt - EV.cxLand) * 3) + 0.002 : 0.003 });
        if (!landed) L(() => { const [x, y] = proj(cat.root, [0, 0.6, 0]); speedLines(x, y, 1, gt); });
        L(() => {   // 暖金色光晕边框
          const a2 = 0.25 + 0.15 * Math.sin(gt * 10);
          const gr = ctx.createRadialGradient(540, 960, 520, 540, 960, 1150); gr.addColorStop(0, 'rgba(255,200,80,0)'); gr.addColorStop(1, `rgba(255,170,90,${landed ? a2 : 0})`);
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        });
        L(() => pop('扑！', 760, 1120, 120, RED, lt - EV.cxLand));
      } else {
        const z = smooth((lt - 3.3) / 0.5);
        set({ st, ...frontCam(girl.headG, [0, -0.35, 0.3], 6.0, 0.0, 0.3), fov: lerp(34, 28, z), calm: true });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.6, 0]); bubble('我一直记得你呀', x, y - 10, 46, lt - 3.55, '#ffffff', PINK); });
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.scale.setScalar(0.8); cat.root.position.set(-0.85, 0, 0.3); cat.root.rotation.y = 0.35 + 0.2 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt - 0.35), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      dog.root.position.set(1.0, 0, 0.4); dog.root.rotation.y = -0.4; dog.update(gt, { excited: true, happy: true });
      dog.root.position.y = drop(lt - 0.55) * 0.8;
      const facts = [
        ['认得声音', '猫能从一堆声音里听出主人（东京大学 2013）'],
        ['会依恋你', '约6成猫对主人是“安全型依恋”，和狗相似（俄勒冈州立大学 2019）'],
        ['惦记着你', '看不见你，猫也会在脑子里记着你在哪（京都大学 2021）'],
      ];
      facts.forEach(([h, s], i) => L(() => {
        const age = lt - 0.5 - i * 0.9; if (age < 0) return;
        const sc = back(age / 0.35), y = 330 + i * 170 + 5 * Math.sin(age * 3);
        ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-500, -74, 1000, 148, 32); ctx.fill();
        ctx.fillStyle = [PINK, SKY, LAV][i]; ctx.beginPath(); ctx.roundRect(-480, -50, 200, 100, 24); ctx.fill();
        txt(h, -380, 2, 42, '#fff');
        let fs = 40; ctx.font = `${fs}px ${FONT}`; const words = s;
        const cut = words.indexOf('（'), l1 = words.slice(0, cut), l2 = words.slice(cut);
        while (fs > 26 && ctx.measureText(l1).width > 700) { fs--; ctx.font = `${fs}px ${FONT}`; }
        txt(l1, -255, -20, fs, INK, null, 0, 'left'); txt(l2, -255, 32, 28, '#8a6f90', null, 0, 'left');
        ctx.restore();
      }));
      L(() => pill('不黏人 ≠ 忘了你，只是不爱表现', 540, 1300, 44, RED, '#fff', lt - 3.4));
      set({ camPos: [0, 2.6, 11.0], camTgt: [0, 2.3, 0] });
      break;
    }
    case 'back': {
      // BA 夕阳暖光, 双人侧面中景 (锁机位慢推): 猫坐在她面前, 慢慢眨眼 —— 猫式的“我信任你”
      // BB 主人近景: 她也温柔地眨回去; 猫开心眯眼, 爱心飘起
      hemi.color.set('#ffe0c8'); sun.color.set('#ffb27a'); sun.position.set(6, 4, 5); sun.intensity = 2.6;
      setSky('#f7a26b', '#ffd9a8'); glassMat.color.set('#ffc890');
      const [k, st] = shotOf(lt, [2.5]);
      girl.root.position.set(1.3, 0, 0.5); girl.root.rotation.y = -1.35;
      const gBlink = lt > EV.blink2 && lt < EV.blink2 + 0.9;
      girl.update(lt, { sit: 1, mood: gBlink || lt > 3.9 ? 'soft' : undefined, headYaw: 0.05, headPitch: 0.25, headTilt: 0.12, pet: lt > 4.0 ? 1 : undefined });
      cat.root.position.set(-0.5, 0, 0.8); cat.root.rotation.y = 1.3;
      const sb = (lt - EV.blink1) / 1.2, open = sb > 0 && sb < 1 ? 1 - 0.95 * Math.sin(Math.PI * sb) : undefined;
      cat.update(gt, { eyes: lt > 3.9 ? 'happy' : 'normal', open, yaw: 0.1, pitch: -0.3, tilt: 0.12 * Math.sin(lt * 1.4), look: 0.4, lookY: -0.6 });
      dog.root.position.set(-2.0, 0, -0.4); dog.root.rotation.y = 0.9; dog.update(gt, { happy: true, tongue: true, headYaw: 0.3 });
      D.bodyPivot.position.y -= 0.3;
      if (lt > 3.9) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3.9) * 0.5 + i / 16) % 1; h.position.set(0.4 + Math.sin(i * 2.1) * 1.5 + 0.2 * Math.sin(lt * 2 + i), 0.6 + u * 3.2, 0.7 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      if (k === 0) {
        set({ st, camPos: [0.4, 2.1, 10.5], camTgt: [0.4, 1.4, 0.4], fov: 32, calm: true });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.5, 0]); pill('慢 慢 眨 眼', x, y, 42, MINT, '#fff', lt - 0.9); });
        L(() => pill('猫的慢眨眼 = “我信任你”', 540, 1290, 42, MINT, '#fff', lt - 1.5));
      } else {
        set({ st, camPos: [-2.6, 2.3, 3.6], camTgt: [0.6, 1.3, 0.6], fov: 30, calm: true });
        L(() => pill('她也慢慢眨回去', 540, 1290, 42, MINT, '#fff', lt - 2.9));
        L(() => { const [x, y] = proj(girl.headG, [0, 1.3, 0]); bubble('我也是哦', x, y - 20, 44, lt - 3.9, '#ffffff', PINK); });
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.position.set(-0.6, 0, 0.3); cat.root.rotation.y = 0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      dog.root.scale.setScalar(0.8); dog.root.position.set(0.9, 0, 0.3); dog.root.rotation.y = -0.4; dog.update(gt, { hop: true, happy: true, excited: true });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      set({ camPos: [0, 1.8, 10], camTgt: [0, 2.4, 0], calm: true });
      break;
    }
  }
  return r;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const r = setup(name, lt, dur, gt);
  const sl = lt - r.st;   // 本镜头已经过的时间
  camera.fov = r.fov; camera.updateProjectionMatrix();
  // 运镜: 每个镜头切进来先冲一下再回弹 (安静的镜头例外: 只慢推), 之后慢推 + 手持晃动
  const punch = r.calm ? 0 : 0.12 * (1 - back(sl / 0.4));
  const push = 1 - 0.06 * clamp(sl / 3) - punch;
  const dir = V3(...r.camPos).sub(V3(...r.camTgt));
  const pos = V3(...r.camTgt).add(dir.multiplyScalar(push));
  const L_ = dir.length(), amp = (r.calm ? 0.004 : 0.014) * L_;
  pos.x += amp * Math.sin(lt * 0.9 + i) + r.shake * Math.sin(gt * 53) * L_;
  pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + r.shake * Math.cos(gt * 47) * L_ * 0.6;
  camera.position.copy(pos); camera.lookAt(...r.camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('假如你离家越来越久', 0, -55, 70, INK); txt('猫会忘了你吗？', 0, 50, 88, '#e8486e'); ctx.restore();
    txt('都说猫没良心，狗才念旧……', 540, 610, 54, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不说，但它一直记得你', 540, 560, 66, '#ffffff', '#c23f74', 12);
    txt('你家猫多久没见你，还认得你？', 540, 690, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  // 转场: 每段开头白闪 (段内是硬切); 高潮 → 科普 是硬切 + 静音, 不闪
  if (lt < 0.15 && i > 0 && name !== 'why') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
