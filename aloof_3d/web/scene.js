// 《假如你懂猫的高冷》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 翻译率起, 翻译率止, 字幕, 英文, 表面, 其实]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.6, 'call', 0, 14, '第1句：叫它不过来，只转了转耳朵\n研究发现：猫听得出主人的声音', "Line 1: You call, it only turns an ear. Studies show cats can pick out their owner's voice.", '不理我', '听到了，是你'],
  [3.4, 'back', 14, 28, '第2句：背对着你坐\n把后背留给你，说明它很放心', 'Line 2: It sits with its back to you. Showing you its back means it feels safe.', '嫌弃我', '后背交给你'],
  [3.6, 'blink', 28, 42, '第3句：盯着你，慢慢眨眼\n这是猫表示友好的“慢眨眼”', 'Line 3: A long look, then a slow blink: a friendly cat signal.', '瞪我', '我喜欢你'],
  [3.4, 'tailup', 42, 56, '第4句：尾巴竖直，从你身边走过\n竖尾巴是猫在打招呼', 'Line 4: Tail straight up as it walks by. A raised tail is a cat hello.', '路过而已', '嗨！见到你真好'],
  [3.6, 'rub', 56, 70, '第5句：用脸蹭你的腿\n脸上有气味腺，蹭你就是做记号', 'Line 5: Cheek rubs. Scent glands on its face mark you as family.', '蹭痒痒', '盖章：我的人'],
  [3.4, 'near', 70, 84, '第6句：不让抱，却总待在你附近\n喜欢你，也想要自己的空间', "Line 6: Won't be held, but always nearby. It likes you and its own space.", '不让抱', '但要陪着你'],
  [3.8, 'belly', 84, 100, '第7句：在你面前翻肚皮\n是信任！但很多猫不喜欢被摸肚子', "Line 7: Belly up. That's trust, but many cats don't like belly rubs.", '求摸摸', '超信任你'],
  [4.6, 'why', 0, 0, '家猫的祖先是独自打猎的野猫\n所以它们的爱，又轻又安静', 'House cats come from solitary wildcats, so their love is quiet and subtle.', '', ''],
  [5.0, 'twist', 100, 100, '下次它对你慢慢眨眼\n你也慢慢眨回去试试', 'Next time your cat slow-blinks at you, slowly blink back.', '高冷', '爱你'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['原来是爱我的', '我家猫天天背对我', '慢眨眼学会了', '翻肚皮是陷阱！', '摸了就被咬', '高冷是假象',
  '哈哈哈哈哈', '破防了', '主子我错了', 'awsl', '猫：别说出来！', '+1', '已慢眨眼', '它居然信任我', '我哭了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ICE = '#6f8fb8';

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
let skyTex, curtains = [];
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
  // 窗外马卡龙小城 (云在飘: 每帧重画)
  skyTex = canvasTex(512, 384, () => {});
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyTex })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.25, 3.05]) { const c = box(0.4, 2.4, 0.1, '#fff1a8', 0.05); c.position.set(x, 3.1, -3.25); room.add(c); curtains.push(c); }
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 + 绿植 + 地毯 + 毛线球
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  const yarn = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#7fb6ec')); yarn.position.set(-1.9, 0.2, 1.2); room.add(yarn);
  const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(-2.4, 0.1, -0.6); room.add(bowl);
}
function drawSky(t) {
  const g = skyTex.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 3; i++) { const x = ((t * 14 + i * 190) % 700) - 120, y = 50 + i * 40; g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  skyTex.needsUpdate = true;
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const catE = makeCatFor('E'), cat = catE.raw; scene.add(cat.root);   // 造型 E: 同款棒球帽 + 爱心领巾
const person = makeGirl('E'); scene.add(person.root);   // 造型 E: 长卷发 + 粉色棒球帽 + 爱心大T + 牛仔短裤
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
function showHearts(lt, cx, cy, cz, spread = 1.4, n = 14, size = 0.35) {
  hearts.forEach((h, i) => {
    h.visible = i < n; if (i >= n) return;
    const u = (lt * 0.45 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.15 * Math.sin(lt * 2 + i), cy + u * 3.0, cz + Math.cos(i * 1.3) * 0.5);
    h.scale.setScalar(size * Math.sin(Math.PI * u) + 0.01);
  });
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
// 对话气泡 (带小尾巴, 指向 tx,ty)
function bubble(s, x, y, size, bg, fg, age, tx, ty) {
  if (age < 0) return;
  const k = back(age / 0.35); size = Math.max(4, size * k); y += 7 * Math.sin(age * 3.2);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.3, h = size * 1.7;
  ctx.fillStyle = bg;
  if (tx !== undefined) { ctx.beginPath(); ctx.moveTo(x - 22 * k, y + h / 2 - 4); ctx.lineTo(lerp(x, tx, 0.5), lerp(y, ty, 0.6)); ctx.lineTo(x + 22 * k, y + h / 2 - 4); ctx.fill(); }
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.stroke();
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const headPt = () => proj(cat.headPivot, [0, 1.0, 0.1]);

// 猫语翻译机: 先冒出“表面意思”(冷色, 打叉), 再弹出“其实是”(粉色)
function translator(sc, lt, at = 1.2, pos) {
  const [, , , , , , surf, mean] = sc;
  const [hx, hy] = pos || headPt();
  const x = clamp(hx, 290, 790), y = clamp(hy - 150, 300, 1080);
  if (lt < at + 0.15) {
    bubble(`表面：${surf}？`, x, y, 46, ICE, '#ffffff', lt - 0.35, hx, hy);
    if (lt > at - 0.25) {   // 打叉 + 扫描线
      const a = smooth((lt - at + 0.25) / 0.2);
      ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 150, y - 30); ctx.lineTo(lerp(x - 150, x + 150, a), lerp(y - 30, y + 30, a)); ctx.stroke();
    }
  } else {
    bubble(`其实：${mean}`, x, y, 50, PINK, '#ffffff', lt - at - 0.15, hx, hy);
    if (lt - at < 0.6) pop('翻译成功！', x, y - 100, 44, '#ffb400', lt - at - 0.15);
  }
}
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , surf, mean] = sc;
  if (!surf) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('高冷翻译率', x, y, 46, '#fff', INK, 8, 'left');
  txt('C A T   T R A N S L A T O R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`表面: ${surf}`, `其实: ${mean}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const fin = name === 'twist';
  ctx.fillStyle = fin ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(fin ? '翻译完成' : '+1 猫语', x + 120, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.belly] - 0.3, end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function arrowTo(x0, y0, x1, y1, col) {
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 26 * Math.cos(a - 0.5), y1 - 26 * Math.sin(a - 0.5)); ctx.lineTo(x1 - 26 * Math.cos(a + 0.5), y1 - 26 * Math.sin(a + 0.5)); ctx.fill();
}
const slowBlink = (lt, t0, close = 0.55, hold = 0.35, open = 0.55) => {
  const u = lt - t0; if (u < 0) return 0;
  if (u < close) return smooth(u / close); if (u < close + hold) return 1; return 1 - smooth((u - close - hold) / open);
};

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  cat.bodyPivot.rotation.set(0, 0, 0);
  person.root.rotation.set(0, 0, 0);
  camera.fov = 40;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  drawSky(gt);
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i * 2); c.position.y = 3.1 + 0.03 * Math.sin(gt * 1.7 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const sc = SCENES[IDX[name]];
  switch (name) {
    case 'title': {
      cat.root.position.set(0.75, 0, 0.6); cat.root.rotation.y = -0.6;
      catE.update(gt, { eyes: 'half', pitch: -0.25, yaw: -0.3 + 0.1 * Math.sin(lt * 2), tilt: 0.1 * Math.sin(lt * 2.6) });
      person.root.position.set(-0.95, 0, 0.2); person.root.rotation.y = 0.45; person.update(lt, { wave: true });
      L(() => { const [x, y] = headPt(); pop('哼～', clamp(x + 120, 0, 960), y - 40, 64, ICE, lt - 1.0); });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0]; camera.fov = 32;
      break;
    }
    case 'call': {     // 主人叫它, 它坐在沙发上不回头, 只转了转耳朵
      cat.root.position.set(-0.35, 1.05, -2.35); cat.root.rotation.y = -0.6; cat.root.scale.setScalar(0.85);
      const ear = smooth((lt - 1.0) / 0.3) * (1 - smooth((lt - 2.6) / 0.4));
      catE.update(gt, { dropY: drop(lt), eyes: 'half', pitch: -0.2, yaw: -0.25 + 0.15 * ear, earYaw: 0.9 * ear, ears: 0 });
      person.root.position.set(1.35, 0, 0.5); person.root.rotation.y = -0.85; person.update(lt, { wave: lt < 1.6 });
      camPos = [0.2, 2.6, 8.6]; camTgt = [-0.1, 1.4, -0.9];
      L(() => { const [x, y] = proj(person.root, [0, 3.3, 0]); bubble('咪咪～', clamp(x + 40, 200, 860), y - 20, 44, '#ffffff', PINK, lt - 0.3); });
      L(() => { if (lt > 1.0 && lt < 2.3) { const [x, y] = proj(cat.ears[1], [0, 0.5, 0]); arrowTo(x + 150, y - 110, x + 30, y - 20, '#ffe14a'); pop('耳朵转过来了', x + 200, y - 160, 40, '#e88a00', lt - 1.0); } });
      L(() => translator(sc, lt, 2.2));
      break;
    }
    case 'back': {     // 背对着主人坐
      cat.root.position.set(0.75, 0, 0.6); cat.root.rotation.y = Math.PI / 2 - 0.15;
      catE.update(gt, { dropY: drop(lt), eyes: 'half', yaw: 0.3 + 0.1 * Math.sin(lt * 1.5), pitch: -0.15, tails: { mode: 'single' } });
      person.root.position.set(-1.0, 0, 0.3); person.root.rotation.y = 1.0; person.update(lt, { reach: lt > 0.6 && lt < 1.6 });
      camPos = [0.3, 2.3, 10]; camTgt = [0, 1.2, 0];
      L(() => { const [x, y] = proj(cat.root, [0, 0.8, -1.1]); if (lt > 0.5) pill('后背 → 给你', x, y + 120, 38, LAV, '#fff', lt - 0.6); });
      L(() => translator(sc, lt, 1.5));
      break;
    }
    case 'blink': {    // 特写: 盯着你, 慢慢眨眼 (两次)
      cat.root.position.set(0, 0, 0.6);
      const b = Math.max(slowBlink(lt, 0.9), slowBlink(lt, 2.2, 0.45, 0.25, 0.45));
      catE.update(gt, { dropY: drop(lt), blink: b, pitch: 0.05, yaw: 0.05 * Math.sin(lt), tilt: 0.12 * Math.sin(lt * 0.8) });
      if (lt > 2.0) showHearts(lt - 2.0, 0, 1.4, 1.0, 1.2, 8, 0.22);
      camPos = [0.2, 1.6, 6.6]; camTgt = [0, 1.2, 0.6]; camera.fov = 34;
      L(() => pop('慢～～眨～～眼', 540, 470, 64, LAV, lt - 0.95));
      L(() => translator(sc, lt, 1.8, [540, 760]));
      break;
    }
    case 'tailup': {   // 尾巴竖直从你身边走过
      const w = smooth(lt / 3.2);
      cat.root.position.set(lerp(2.0, -0.2, w), 0, 0.9); cat.root.rotation.y = -Math.PI / 2 + 0.35;
      catE.update(gt, { walk: 1, yaw: 0.35, look: 0.6, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.05, amp: 0.06, hz: 1.4, curl: -0.28 } });
      person.root.position.set(-0.9, 0, -0.2); person.root.rotation.y = 0.5; person.update(lt, { wave: lt > 1.0 });
      camPos = [0.4, 2.2, 10]; camTgt = [0.3, 1.3, 0];
      L(() => { const [x, y] = proj(cat.chains[0].segs[6], [0, 0.2, 0]); if (lt > 0.4) pill('尾巴竖成问号', x, y - 70, 38, SKY, '#fff', lt - 0.4); });
      L(() => translator(sc, lt, 1.6));
      break;
    }
    case 'rub': {      // 用脸蹭腿
      person.root.position.set(-0.2, 0, -0.1); person.root.rotation.y = 0.25; person.update(lt, { headYaw: 0.3 });
      const s = Math.sin(lt * 2.6);
      cat.root.position.set(0.1 + 0.45 * s, 0, 0.62); cat.root.rotation.y = -Math.PI / 2 + 0.25 * Math.cos(lt * 2.6) + (Math.cos(lt * 2.6) > 0 ? 0 : 0);
      catE.update(gt, { dropY: drop(lt), eyes: 'happy', walk: 0.6, tilt: 0.45 * Math.cos(lt * 2.6), yaw: -0.5, pitch: 0.1,
        tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.1, amp: 0.15, hz: 1.2, curl: -0.25 } });
      showHearts(lt, 0, 0.6, 0.6, 0.9, 6, 0.2);
      camPos = [0.3, 2.6, 8.6]; camTgt = [0, 1.1, 0.1];
      for (const [k, t0] of [[0, 0.7], [1, 1.5], [2, 2.3]]) L(() => {
        const a = lt - t0; if (a < 0) return;
        const xs = [420, 650, 520][k], ys = [880, 820, 950][k];
        ctx.save(); ctx.translate(xs, ys); ctx.rotate(-0.25 + k * 0.2); const sz = Math.max(0.01, 2.2 - 1.2 * back(a / 0.25));
        ctx.scale(sz, sz); ctx.strokeStyle = '#e8336a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-70, -34, 140, 68, 10); ctx.stroke();
        txt('盖章', 0, 2, 44, '#e8336a'); ctx.restore();
      });
      L(() => translator(sc, lt, 2.4, [540, 860]));
      break;
    }
    case 'near': {     // 不让抱, 却总在附近
      person.root.position.set(-1.0, 0, 0.1); person.root.rotation.y = 1.0;
      const reach = lt > 0.6 && lt < 2.0;
      person.update(lt, { reach });
      const away = smooth((lt - 0.8) / 0.4) * (1 - smooth((lt - 2.1) / 0.6));
      cat.root.position.set(lerp(0.55, 1.15, away), 0, 0.6); cat.root.rotation.y = -Math.PI / 2 + 0.55;
      catE.update(gt, { dropY: drop(lt), hop: away > 0.1 && away < 0.9 ? 1 : 0, ears: 0.8 * away, eyes: away > 0.5 ? 'half' : 'normal', yaw: 0.2, look: -0.5 });
      cat.bodyPivot.rotation.z = 0; cat.bodyPivot.rotation.x = -0.12 * away;
      camPos = [0.2, 2.2, 9.2]; camTgt = [0.1, 1.1, 0];
      L(() => {
        if (lt < 0.4) return;
        const [x0, y0] = proj(person.root, [0.3, 0.2, 0]), [x1, y1] = proj(cat.root, [0, 0.2, 0.3]);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.setLineDash([16, 12]);
        ctx.beginPath(); ctx.moveTo(x0, y0 + 40); ctx.lineTo(x1, y0 + 40); ctx.stroke(); ctx.setLineDash([]);
        pill(away > 0.4 ? '别抱！保持距离' : '最舒服的距离', (x0 + x1) / 2, y0 + 110, 36, away > 0.4 ? ICE : MINT, '#fff', lt - 0.4);
      });
      L(() => translator(sc, lt, 2.3));
      break;
    }
    case 'belly': {    // 高潮: 翻肚皮 → 主人伸手 → 一把抱住手 (不让摸)
      const roll = smooth((lt - 0.5) / 0.5), wig = roll * 0.18 * Math.sin(lt * 5);
      const a = roll * (Math.PI / 2 + 0.15) + wig;
      cat.root.position.set(0.5, lerp(0, 0.62, roll), 0.5); cat.root.rotation.set(0, -0.35 - 0.6 * roll, a);
      const grab = lt > 2.3;
      catE.update(gt, { dropY: lt < 0.5 ? drop(lt + 0.2) : 0, eyes: grab ? 'normal' : 'happy', walk: roll * (grab ? 2.2 : 0.8), tilt: -0.2, yaw: 0.3,
        mouth: grab ? 'o' : 'w', tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.5, amp: grab ? 0.6 : 0.25, hz: grab ? 3 : 1.2, curl: 0.05 } });
      person.root.position.set(-1.0, 0, -0.1); person.root.rotation.y = 0.9;
      person.update(lt, { reach: lt > 1.3, shock: grab });
      camPos = [1.6, 2.6, 7.2]; camTgt = [0.1, 0.8, 0.2];
      L(() => pop('翻肚皮！', 600, 540, 96, PINK, lt - 0.7));
      L(() => { if (lt > 1.3 && lt < 2.3) { const [x, y] = proj(person.root, [0, 3.3, 0]); bubble('可以摸吗？', clamp(x, 260, 820), y - 30, 42, '#fff', PINK, lt - 1.35); } });
      L(() => pop('不行！', 760, 1020, 120, '#ff3d6e', lt - 2.3));
      L(() => translator(sc, lt, 1.4, [620, 830]));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      catE.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['祖先：独来独往的野猫', '不靠黏人表达喜欢', '靠耳朵、尾巴、眨眼说话', '高冷 ≠ 不爱']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, i === 3 ? PINK : '#ffffff', i === 3 ? '#fff' : INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0]; camera.fov = 30;
      break;
    }
    case 'twist': {    // 温暖反转: 你慢眨眼, 它也慢眨回来, 然后走到你脚边
      hemi.color.set('#ffe6d6');
      person.root.position.set(-0.8, 0, -0.3); person.root.rotation.y = 0.6;
      person.update(lt, { blink: lt > 0.5 && lt < 1.2, headYaw: 0.25, reach: lt > 4.0 });
      const w = smooth((lt - 2.7) / 1.5);
      cat.root.position.set(lerp(1.1, 0.05, w), 0, lerp(0.8, 0.55, w)); cat.root.rotation.y = -Math.PI / 2 + 0.55;
      const b = slowBlink(lt, 1.5);
      catE.update(gt, { blink: w > 0.05 ? undefined : b, eyes: w > 0.05 ? 'happy' : 'normal', walk: w > 0.02 && w < 0.98 ? 1 : 0, yaw: 0.25, pitch: -0.2 * w,
        tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.05, amp: 0.08, hz: 1.4, curl: -0.28 } });
      if (lt > 3.0) showHearts(lt - 3.0, -0.3, 1.0, 0.3, 1.5, 14, 0.35);
      camPos = [0.2, 2.1, 8.2]; camTgt = [0.1, 1.3, 0];
      L(() => { const [x, y] = proj(person.root, [0, 3.3, 0]); if (lt < 1.6) bubble('你：慢～眨眼', clamp(x, 260, 820), y - 30, 40, '#fff', INK, lt - 0.3); });
      L(() => { const [x, y] = headPt(); if (lt > 1.4 && lt < 3.0) bubble('它：慢～眨回来！', clamp(x, 300, 780), y - 60, 42, PINK, '#fff', lt - 1.5); });
      L(() => pop('它走过来了', 540, 520, 70, PINK, lt - 3.0));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      catE.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      showHearts(lt, 0, 0.8, 0.5, 1.6, 12, 0.3);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0]; camera.fov = 30;
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { belly: 0.02 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'belly' && lt > 2.3 && lt < 2.8 ? 0.06 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'blink' ? 0.06 : 0.18;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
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
    txt('假如你突然听懂了', 0, -55, 72, INK); txt('猫的高冷', 0, 50, 92, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是高冷', 540, 500, 76, '#ffffff', '#c23f74', 12);
    txt('是在用猫的方式爱你', 540, 610, 66, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家猫最高冷的瞬间是？', 540, 740, 54, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 840, 56, '#a2285e', '#ffffff', 10);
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
