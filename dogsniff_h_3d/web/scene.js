// 横屏 3D《狗狗见面为什么先闻屁股？》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.shots.map(([t0, name, beats], i) => ({ t0, name, beats, t1: i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur }));
const shotStart = n => SHOTS.find(s => s.name === n).t0;
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';

// 口播字幕 / 章节都来自 timeline.json (timing.py 由 script.json 生成, 一句口播对应一个镜头)
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const BANNERS = TL.chapters;

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
// ------------------------------------------------------------------ 公园草地 (开头 / 分清左右 / 机器狗 / 日常)
const park = new THREE.Group(); scene.add(park);
const clouds = [];
{
  const ground = mesh(new THREE.CircleGeometry(70, 64), std('#8fd27a'), false, true); ground.rotation.x = -Math.PI / 2; park.add(ground);
  const path_ = mesh(new THREE.PlaneGeometry(3.2, 70), std('#efd9b4'), false, true); path_.rotation.x = -Math.PI / 2; path_.rotation.z = 0.5; path_.position.set(6, 0.005, 0); park.add(path_);
  const r = rng(21), col = new THREE.Color();
  const N = 900, tufts = new THREE.InstancedMesh(rbox(0.06, 0.3, 0.06, 0.025), std('#ffffff'), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = 3.2 + r() * 12;
    e.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(Math.cos(a) * d, 0.12, Math.sin(a) * d), q, new THREE.Vector3(1, 0.6 + r() * 0.8, 1)); tufts.setMatrixAt(i, m4);
    tufts.setColorAt(i, col.set(['#5fb35a', '#74c464', '#4ea44f', '#8ed26f'][i % 4]));
  }
  tufts.castShadow = true; park.add(tufts);
  for (const [x, z, s, c] of [[-14, -24, 9, '#7cc46a'], [8, -28, 11, '#6db85f'], [24, -20, 8, '#86cc72'], [-30, -18, 10, '#79c368'], [-10, 26, 10, '#7cc46a'], [16, 24, 9, '#86cc72']]) {
    const hl = mesh(new THREE.SphereGeometry(s, 24, 16), std(c), false, true); hl.scale.y = 0.45; hl.position.set(x, -1, z); park.add(hl);
  }
  for (const [x, z, s] of [[-6.5, -6, 1.2], [6, -7.5, 1.5], [-9, -12, 1.8], [10, -4, 1.0], [3, -12, 1.4], [-7, 7, 1.3], [7, 8, 1.6], [0, 11, 1.2]]) {
    const tr = box(0.4 * s, 1.6 * s, 0.4 * s, '#a8724e', 0.05); tr.position.set(x, 0.8 * s, z); park.add(tr);
    const lv = box(1.7 * s, 1.5 * s, 1.7 * s, '#4fae62', 0.2); lv.position.set(x, 2.1 * s, z); park.add(lv);
    const lv2 = box(1.1 * s, 0.9 * s, 1.1 * s, '#67c473', 0.15); lv2.position.set(x + 0.2 * s, 3.0 * s, z); park.add(lv2);
  }
  const fr = rng(5);
  for (let i = 0; i < 70; i++) { const a = fr() * 6.28, d = 3.0 + fr() * 8; const f = box(0.14, 0.14, 0.14, ['#ff8fb1', '#ffd34d', '#ffffff', '#b28cff'][i % 4], 0.05); f.position.set(Math.cos(a) * d, 0.3 + fr() * 0.2, Math.sin(a) * d); park.add(f); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = box(2.2 - k * 0.5, 0.9, 1.2, '#ffffff', 0.4); b.castShadow = false; b.position.set(k * 1.1 - 1, k === 1 ? 0.4 : 0, 0); c.add(b); } c.userData.z = i % 2 ? -24 : 24; c.position.set(-20 + i * 8, 9 + (i % 3) * 1.5, c.userData.z); park.add(c); clouds.push(c); }
}

// ------------------------------------------------------------------ 科普台 (紫色台子)
const stageG = new THREE.Group(); scene.add(stageG);
{
  const st_ = mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.4, 48), std('#c7b2f0'), false, true); st_.position.y = -0.18; stageG.add(st_);
  const rim = mesh(new THREE.TorusGeometry(4.7, 0.08, 8, 64), std('#ffd76a', { emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; stageG.add(rim);
  const fl = mesh(new THREE.CircleGeometry(60, 48), std('#e2d6f7'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.4; stageG.add(fl);
  const r = rng(12);
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 7 + r() * 10; const b = box(0.5 + r() * 0.8, 0.5 + r() * 1.6, 0.5 + r() * 0.8, ['#d7c6f6', '#f6c6dc', '#fff0b8', '#c9e2f8'][i % 4], 0.1); b.position.set(Math.cos(a) * d, -0.2, Math.sin(a) * d - 4); b.rotation.y = r() * 3; stageG.add(b); }
}
// 试管架: 10 支试管 (10 只狗的样本)
const tubes = new THREE.Group(); scene.add(tubes);
const tubeLiquid = [];
{
  const rack = box(5.6, 0.18, 0.9, '#f2a9c4', 0.05); rack.position.y = 0.9; tubes.add(rack);
  const rack2 = box(5.6, 0.12, 0.9, '#f2a9c4', 0.04); rack2.position.y = 0.2; tubes.add(rack2);
  for (const sx of [-1, 1]) { const leg = box(0.14, 0.9, 0.8, '#e88bb0', 0.04); leg.position.set(sx * 2.7, 0.5, 0); tubes.add(leg); }
  const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.1 });
  const cols = ['#f6c768', '#f4a3bf', '#a6d8f3', '#c9b3ee', '#b8e6a0', '#ffd08a', '#f6a37f', '#9fd0e8', '#e3b7f2', '#f9e27c'];
  for (let i = 0; i < 10; i++) {
    const x = -2.43 + i * 0.54;
    const tb = mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.3, 20), glass); tb.position.set(x, 1.15, 0); tubes.add(tb);
    const bot = mesh(new THREE.SphereGeometry(0.15, 16, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), glass); bot.position.set(x, 0.5, 0); tubes.add(bot);
    const lq = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 18), std(cols[i], { emissive: new THREE.Color(cols[i]), emissiveIntensity: 0.25 })); lq.position.set(x, 0.85, 0); tubes.add(lq); tubeLiquid.push(lq);
    const cap = box(0.34, 0.12, 0.34, '#ffffff', 0.04); cap.position.set(x, 1.84, 0); tubes.add(cap);
  }
}
// 气味分子: 三甲胺 (蓝色氮 + 三个甲基) / 短链酸 (碳链 + 红色羧基)
const mols = [];
function makeMol(kind) {
  const g = new THREE.Group(); scene.add(g);
  const C = std('#7d7389', { roughness: 0.4 }), N = std('#4f8fe8', { roughness: 0.4, emissive: new THREE.Color('#4f8fe8'), emissiveIntensity: 0.25 }), O = std('#ef5b6b', { roughness: 0.4, emissive: new THREE.Color('#ef5b6b'), emissiveIntensity: 0.2 }), Hh = std('#ffffff', { roughness: 0.4 });
  const ball = (m, r, x, y, z) => { const b = mesh(new THREE.SphereGeometry(r, 18, 12), m, false, false); b.position.set(x, y, z); g.add(b); return b; };
  const stick = (a, b) => { const d = new THREE.Vector3().subVectors(b, a); const s = mesh(new THREE.CylinderGeometry(0.03, 0.03, d.length(), 8), std('#e8e0ef'), false, false); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(s); };
  if (kind === 'tma') {
    ball(N, 0.17, 0, 0, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; const p = new THREE.Vector3(Math.cos(a) * 0.34, -0.14, Math.sin(a) * 0.34); stick(new THREE.Vector3(), p); ball(C, 0.13, p.x, p.y, p.z);
      for (let k = 0; k < 2; k++) { const q = p.clone().add(new THREE.Vector3(Math.cos(a + k - 0.5) * 0.16, -0.08 + k * 0.12, Math.sin(a + k - 0.5) * 0.16)); ball(Hh, 0.06, q.x, q.y, q.z); } }
  } else {
    const pts = [[-0.45, 0, 0], [-0.15, 0.12, 0], [0.15, 0, 0], [0.42, 0.12, 0]].map(v => new THREE.Vector3(...v));
    pts.forEach((p, i) => { if (i) stick(pts[i - 1], p); ball(C, 0.12, p.x, p.y, p.z); });
    const o1 = new THREE.Vector3(0.6, 0.32, 0), o2 = new THREE.Vector3(0.66, -0.02, 0);
    stick(pts[3], o1); stick(pts[3], o2); ball(O, 0.12, o1.x, o1.y, o1.z); ball(O, 0.12, o2.x, o2.y, o2.z);
  }
  g.userData.kind = kind; mols.push(g); return g;
}
for (let i = 0; i < 6; i++) makeMol(i % 2 ? 'acid' : 'tma');

// 草地上的一小堆便便 (卡通, 很小) + 旁边的消防栓, 用来交代"便便上也有这股气味"
const trailProps = new THREE.Group(); scene.add(trailProps);
{
  const pm = std('#a8724e');
  [[0.36, 0.12], [0.26, 0.11], [0.15, 0.1]].forEach(([w, h], i) => { const b = mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.55, h, 18), pm); b.position.y = 0.06 + i * 0.09; trailProps.add(b); });
  const tip = mesh(new THREE.ConeGeometry(0.06, 0.1, 12), pm); tip.position.y = 0.34; trailProps.add(tip);
  const hy = new THREE.Group(); hy.position.set(-1.3, 0, -0.9); trailProps.add(hy);
  const hb = box(0.42, 0.9, 0.42, '#ef5b6b', 0.08); hb.position.y = 0.45; hy.add(hb);
  const ht = box(0.5, 0.14, 0.5, '#d9435a', 0.05); ht.position.y = 0.95; hy.add(ht);
  const hc = box(0.26, 0.2, 0.26, '#ef5b6b', 0.05); hc.position.y = 1.1; hy.add(hc);
  for (const sx of [-1, 1]) { const n = box(0.18, 0.16, 0.16, '#ffd76a', 0.04); n.position.set(sx * 0.27, 0.6, 0); hy.add(n); }
}

// ------------------------------------------------------------------ 角色: 造型 D
const dogA = makeDogFor('D');  scene.add(dogA.root);    // 浅黄短毛 (骨头花纹 + 紫色星星领巾 + 头顶小揪揪)
const dogB = makeDogFor('D2'); scene.add(dogB.root);    // 黑白长毛
const girl = makeGirl('D'); scene.add(girl.root);       // 双马尾 · 星星卫衣 + 短裤
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
// 肛门囊位置 (尾巴下方左右各一个, 在狗的身体坐标里)
const SAC = [new THREE.Object3D(), new THREE.Object3D()];
SAC.forEach((o, i) => { o.position.set(i ? 0.13 : -0.13, 0.6, -0.86); dogA.raw.bodyPivot.add(o); });
const REAR = new THREE.Object3D(); REAR.position.set(0, 0.62, -0.9); dogA.raw.bodyPivot.add(REAR);
const REAR_B = new THREE.Object3D(); REAR_B.position.set(0, 0.62, -0.9); dogB.raw.bodyPivot.add(REAR_B);
const NOSE_A = new THREE.Object3D(); NOSE_A.position.set(0, 0.22, 0.7); dogA.raw.headPiv.add(NOSE_A);
// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1, align = 'center') {
  if (age < 0) return;
  ctx.globalAlpha = ease(age / 0.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  const x0 = align === 'left' ? x : x - w / 2;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x0 + w / 2, y + 2, size, fg); ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

const ease = x => 1 - (1 - clamp(x)) ** 3;
// 统一的信息图语言: 左侧关键词卡片 (淡入 + 轻微滑入, 不弹跳)
function card(s, age, slot, accent = PINK, size = 36, right = false) {
  if (age < 0) return;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 64;
  const k = ease(age / 0.45), x = right ? W - 80 - w + 30 * (1 - k) : 80 - 30 * (1 - k), y = 330 + slot * 84;
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(x, y - 32, w, 64, 14); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y - 32, 12, 64, [14, 0, 0, 14]); ctx.fill();
  txt(s, x + 36, y + 2, size, INK, null, 0, 'left');
  ctx.globalAlpha = 1;
}
// 右上角转圈计数器
function counter(n, lt, label = '转圈') {
  const x = W - 80, y = 150, k = ease(lt / 0.5);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x - 210, y - 66, 210, 132, 20); ctx.fill();
  txt(label, x - 105, y - 34, 26, '#9a7894');
  txt(`${n} 圈`, x - 105, y + 22, 58, PINK);
  ctx.globalAlpha = 1;
}
function drawCaption(gt) {
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const u = gt - c.t0;
  let fs = 56; ctx.font = `${fs}px ${FONT}`; while (fs > 40 && ctx.measureText(c.zh).width > 1500) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  txt(c.zh, W / 2, 948, fs, '#ffe14a', '#5e2f45', 13);
  let ew = 26; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(c.en).width > 1700) { ew--; ctx.font = `${ew}px ${FONT}`; }
  txt(c.en, W / 2, 1014, ew, '#fff', INK, 6);
}
function drawChapter(gt) {   // 章节标题: 左上角, 淡入淡出
  for (const [t0, title] of BANNERS) {
    const u = gt - t0; if (u < 0 || u > 4.2) continue;
    const k = Math.min(ease(u / 0.6), 1 - smooth((u - 3.5) / 0.7));
    ctx.globalAlpha = k;
    ctx.font = `52px ${FONT}`; const w = ctx.measureText(title).width;
    txt(title, 80, 150, 52, '#ffffff', INK, 10, 'left');
    ctx.fillStyle = PINK; ctx.fillRect(80, 192, w * ease((u - 0.2) / 0.6), 8);
    ctx.globalAlpha = 1;
  }
}
function walkIn(d, from, to, lt, T) {
  const k = smooth(lt / T);
  d.root.position.set(lerp(from[0], to[0], k), from[1], lerp(from[2], to[2], k));
  d.root.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return k < 1;
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);

// ------------------------------------------------------------------ 2D 示意图
function panel(x, y, w, h, age, title) {
  if (age < 0) return 0;
  const k = ease(age / 0.5); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(x, y + 20 * (1 - k), w, h, 26); ctx.fill();
  if (title) txt(title, x + w / 2, y + 48 + 20 * (1 - k), 34, INK);
  return k;
}
// 嗅觉受体点阵: 每个点 = 100 万个
function dotGrid(x, y, w, h, n, perRow, col, age, label, big) {
  const k = panel(x, y, w, h, age, label); if (!k) return;
  const shown = Math.floor(n * clamp((age - 0.4) / 2.2));
  const cell = (w - 60) / perRow, r = Math.min(cell * 0.38, 26), y0 = perRow > 10 ? y + 80 : y + 110;
  for (let i = 0; i < shown; i++) { const cx = x + 30 + cell * (i % perRow + 0.5), cy = y0 + cell * (Math.floor(i / perRow) + 0.5);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  txt(big, x + w / 2, y + h - 44, 60, col, '#ffffff', 8);
  ctx.globalAlpha = 1;
}
// 狗鼻子剖面示意 (头朝右): 气流分两路 / 犁鼻器
const SN = { x: 860, y: 120, w: 980, h: 640 };
function snoutPath() {
  const { x, y } = SN; ctx.beginPath();
  ctx.moveTo(x + 120, y + 560); ctx.lineTo(x + 120, y + 150); ctx.quadraticCurveTo(x + 140, y + 70, x + 260, y + 70);   // 后脑
  ctx.lineTo(x + 470, y + 90); ctx.quadraticCurveTo(x + 560, y + 120, x + 620, y + 190);                                // 额头 → 鼻梁
  ctx.lineTo(x + 900, y + 250); ctx.quadraticCurveTo(x + 955, y + 270, x + 945, y + 330);                               // 鼻尖
  ctx.lineTo(x + 900, y + 380); ctx.lineTo(x + 610, y + 400); ctx.lineTo(x + 480, y + 470); ctx.lineTo(x + 330, y + 560); ctx.closePath();
}
const AIR_IN = t => { const { x, y } = SN; return [x + 930 - 300 * t, y + 300 + 10 * t]; };                 // 鼻孔 → 分岔点
const AIR_UP = t => { const { x, y } = SN; const a = [x + 630, y + 310], b = [x + 560, y + 190], c = [x + 380, y + 170];   // 去嗅觉区
  const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
const AIR_DN = t => { const { x, y } = SN; const a = [x + 630, y + 310], b = [x + 380, y + 330], c = [x + 210, y + 620];    // 去肺
  const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
function drawSnout(lt, mode, gt) {
  const k = panel(SN.x - 40, SN.y - 50, SN.w + 60, SN.h + 120, lt - 0.2, null); if (!k) return;
  ctx.globalAlpha = k;
  const { x, y } = SN;
  ctx.save(); snoutPath(); ctx.fillStyle = '#fbe3c4'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#c98f5c'; ctx.stroke(); ctx.restore();
  // 鼻腔 (浅粉) + 嗅觉区的卷曲鼻甲 (紫色)
  ctx.fillStyle = '#ffd3df'; ctx.beginPath(); ctx.moveTo(x + 300, y + 140); ctx.lineTo(x + 880, y + 285); ctx.lineTo(x + 880, y + 330); ctx.lineTo(x + 300, y + 330); ctx.closePath(); ctx.fill();
  const olf = mode === 'air' ? 0.5 + 0.5 * Math.sin(gt * 4) : 0.3;
  ctx.fillStyle = `rgba(169,143,220,${0.55 + 0.35 * olf})`; ctx.beginPath(); ctx.ellipse(x + 360, y + 185, 120, 70, -0.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + 300 + i * 40, y + 185, 22, 0.3, 5.6); ctx.stroke(); }
  // 大脑 (左上)
  ctx.fillStyle = '#f7a8c4'; ctx.beginPath(); ctx.ellipse(x + 210, y + 150, 80, 62, 0, 0, 7); ctx.fill();
  txt('大脑', x + 210, y + 152, 30, '#7a2a50');
  // 气管 → 肺 (左下)
  ctx.strokeStyle = '#f2a9c4'; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 300, y + 420); ctx.lineTo(x + 210, y + 620); ctx.stroke();
  txt('↓ 肺', x + 150, y + 660, 34, SKY, '#ffffff', 6);
  const sp = mode === 'air' ? 1 : 0.35;
  if (mode === 'air') {
    const rr = rng(3);
    for (let i = 0; i < 70; i++) {   // 约 12% 的点拐进嗅觉区
      const up = i % 8 === 0, ph = ((gt * 0.35 * sp + rr()) % 1);
      let p;
      if (ph < 0.35) p = AIR_IN(ph / 0.35); else p = (up ? AIR_UP : AIR_DN)((ph - 0.35) / 0.65);
      ctx.fillStyle = up ? '#a364d8' : '#5aa6e8'; ctx.beginPath(); ctx.arc(p[0], p[1], up ? 9 : 7, 0, 7); ctx.fill();
    }
    pill('大部分空气 → 肺里呼吸', x + 560, y + 520, 34, SKY, '#fff', lt - 3.0);
    pill('约 12% → 专门闻味道的区域', x + 610, y + 40, 34, LAV, '#fff', lt - 6.0);
  } else {
    // 犁鼻器: 鼻腔底部的小管子, 自己的神经直通大脑
    const glow = 0.5 + 0.5 * Math.sin(gt * 5);
    ctx.fillStyle = `rgba(255,215,106,${0.35 + 0.4 * glow})`; ctx.beginPath(); ctx.ellipse(x + 640, y + 350, 110, 34, -0.05, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4b73a'; ctx.beginPath(); ctx.roundRect(x + 560, y + 338, 160, 24, 12); ctx.fill();
    pill('犁鼻器（雅各布森器官）', x + 640, y + 450, 34, ORANGE, '#fff', lt - 0.8);
    if (lt > 3.0) {
      const k2 = ease((lt - 3.0) / 1.6);
      ctx.strokeStyle = '#f4b73a'; ctx.lineWidth = 9; ctx.setLineDash([20, 12]); ctx.lineDashOffset = -gt * 60;
      const a = [x + 560, y + 350], c = [x + 270, y + 175];
      ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(x + 420, y + 380, lerp(a[0], c[0], k2), lerp(a[1], c[1], k2)); ctx.stroke(); ctx.setLineDash([]);
      pill('自己的神经 → 大脑', x + 420, y + 290, 30, '#c98f1c', '#fff', lt - 4.2);
    }
  }
  ctx.globalAlpha = 1;
}
// 名片卡 (2D)
function nameCard(cx, cy, age, col, title, chips) {
  if (age < 0) return;
  const k = back(clamp(age / 0.6)), w = 420, h = 250;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.rotate(-0.04);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 26); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, 70, [26, 26, 0, 0]); ctx.fill();
  txt(title, 0, -h / 2 + 37, 36, '#ffffff', 'rgba(66,38,63,0.35)', 4);
  // 爪印
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-140, 40, 34, 28, 0, 0, 7); ctx.fill();
  for (const [x, y] of [[-182, 0], [-158, -26], [-122, -26], [-98, 0]]) { ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); }
  chips.forEach((c, i) => { if (age > 0.6 + i * 0.35) { ctx.fillStyle = 'rgba(132,100,196,0.12)'; ctx.beginPath(); ctx.roundRect(-40, -30 + i * 52, 210, 42, 21); ctx.fill(); txt(c, 65, -9 + i * 52, 28, INK); } });
  ctx.restore();
}
// 日历翻页
function calendar(age, label) {
  if (age < 0 || age > 1.9) return;
  const a = Math.min(ease(age / 0.3), 1 - smooth((age - 1.5) / 0.4));
  ctx.globalAlpha = a;
  const x = W / 2 - 170, y = 260;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x, y, 340, 360, 30); ctx.fill();
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(x, y, 340, 90, [30, 30, 0, 0]); ctx.fill();
  txt('日历', W / 2, y + 46, 40, '#fff');
  const flip = clamp((age - 0.4) / 0.5);
  txt(flip < 0.5 ? '1' : '8', W / 2, y + 220, 150, INK);
  if (flip > 0 && flip < 1) { ctx.fillStyle = 'rgba(240,220,235,0.95)'; const hh = 270 * Math.abs(Math.cos(flip * Math.PI)); ctx.fillRect(x + 10, y + 90, 320, hh); }
  if (flip >= 1) pill(label, W / 2, y + 420, 40, LAV, '#fff', age - 0.9);
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 摆位工具
function place(c, x, z, yaw, sc = 1) { c.root.position.set(x, 0, z); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); }
// 两只狗头尾相对、互相闻 (pair 坐标: A 在 z-0.45 朝 +x, B 在 z+0.45 朝 -x), 整体绕中心转 r
function pair(cx, cz, r, gap = 0.48) {
  const rot = (x, z) => [cx + x * Math.cos(r) + z * Math.sin(r), cz - x * Math.sin(r) + z * Math.cos(r)];
  const [ax, az] = rot(-0.1, -gap), [bx, bz] = rot(0.1, gap);
  place(dogA, ax, az, Math.PI / 2 + r); place(dogB, bx, bz, -Math.PI / 2 + r, 1.04);
}
// A 站在 B 身后闻 (B 朝向 yb)
function behind(bx, bz, yb, k = 1, side = 0.12) {
  const fx = Math.sin(yb), fz = Math.cos(yb), d = lerp(4.5, 1.62, k);
  place(dogA, bx - fx * d + fz * side, bz - fz * d - fx * side, yb);
}
function leash(gt) {   // 主人手 → 狗项圈 的牵引绳 (2D, 带一点下垂)
  L(() => { const h = girl.hand(1, new THREE.Vector3()); const [x0, y0] = projW(h.x, h.y, h.z); const c = dogA.raw.collar(new THREE.Vector3()); const [x1, y1] = projW(c.x, c.y, c.z);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 60 + 8 * Math.sin(gt * 2), x1, y1); ctx.stroke(); });
}
function sniffLines(obj, gt, age = 1) {   // 鼻子前面一闪一闪的 "嗅嗅" 小弧线
  L(() => { if (age < 0) return; const [x, y] = proj(obj); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const u = (gt * 2.2 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, 14 + u * 40, -0.6, 0.6); ctx.stroke(); } ctx.globalAlpha = 1; });
}
function scentPuffs(obj, gt, col, n = 6, age = 1, spread = 60) {   // 屁股/地面飘出的彩色气味小团
  L(() => { if (age < 0) return; const [x, y] = proj(obj); const r = rng(9);
    for (let i = 0; i < n; i++) { const u = (gt * 0.45 + i / n) % 1, ph = r() * 6.28;
      ctx.globalAlpha = Math.min(1, age / 0.6) * Math.sin(Math.PI * u) * 0.75; ctx.fillStyle = col;
      const px = x + Math.sin(ph + gt * 1.5) * spread * u * 0.6, py = y - u * 160;
      ctx.beginPath(); ctx.arc(px, py, 10 + 14 * u, 0, 7); ctx.arc(px + 12, py - 6, 8 + 10 * u, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; });
}

// ------------------------------------------------------------------ 每个镜头
function setup(name, lt, dur, gt, B) {
  park.visible = stageG.visible = tubes.visible = trailProps.visible = false;
  mols.forEach(m => m.visible = false);
  for (const c of [dogA, dogB, girl]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 32;
  clouds.forEach((c, i) => c.position.x = ((-20 + i * 8 + gt * 0.6) % 48 + 48) % 48 - 24);
  const p = lt / dur;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(p);
  const b = k => (B[k] ?? 1e9);
  const outdoors = () => { park.visible = true; setSky('#6fb3f2', '#e3f2ff'); hemi.color.set('#fffaf0'); hemi.groundColor.set('#8fc07a'); };
  const onStage = () => { stageG.visible = true; setSky('#a98ae0', '#e3d6fa'); };
  const show = (...cs) => cs.forEach(c => c.root.visible = true);
  switch (name) {
    case 'open': {      // 两只狗从两边走来, 擦肩而过, 停在对方身后闻屁股; 狗在画面左侧, 右边是问题
      outdoors(); show(dogA, dogB);
      const k = smooth(lt / 3.2), w = lt < 3.2;
      const ax = lerp(-5.0, -0.1, k), bx = lerp(5.0, 0.1, k);
      place(dogA, ax, -0.48, Math.PI / 2); place(dogB, bx, 0.48, -Math.PI / 2, 1.04);
      const sn = smooth((lt - 3.0) / 0.8);
      dogA.update(gt, { walk: w ? 1 : 0, wag: 0.6, headYaw: -0.6 * sn, pitch: 0.35 * sn, sniff: sn, eyes: lt < 2 ? 'normal' : 'normal', look: -0.6 * sn });
      dogB.update(gt + 0.7, { walk: w ? 1 : 0, wag: 0.6, headYaw: -0.6 * sn, pitch: 0.35 * sn, sniff: sn, look: -0.6 * sn });
      cam0 = [0.7, 3.8, 8.2]; cam1 = [0.6, 3.3, 7.2]; tgt0 = [2.3, 0.6, 0]; tgt1 = [2.0, 0.6, 0];
      if (lt > 3.0) { sniffLines(NOSE_A, gt, lt - 3.0); scentPuffs(REAR_B, gt, 'rgba(201,179,238,0.9)', 5, lt - 3.4); }
      L(() => { const u = lt - 0.5; if (u < 0) return; const a = ease(u / 0.6); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(1130, 250 - 20 * (1 - a), 680, 250, 30); ctx.fill();
        txt('狗狗见面', 1470, 320 - 20 * (1 - a), 64, INK); txt('为什么先闻屁股？', 1470, 410 - 20 * (1 - a), 64, PINK); ctx.globalAlpha = 1; });
      break;
    }
    case 'greet': {     // 两只狗转着圈互相闻; 主人在旁边捂脸偷笑
      outdoors(); show(dogA, dogB, girl);
      pair(0.2, 0, -0.35 + lt * 0.32);
      dogA.update(gt, { wag: 1.2, headYaw: -0.6, pitch: 0.35, sniff: 1, walk: 0.6, walkHz: 5 });
      dogB.update(gt + 0.7, { wag: 1.0, headYaw: -0.6, pitch: 0.35, sniff: 1, walk: 0.6, walkHz: 5 });
      const s1 = b(1), cover = lt < s1;
      place(girl, -2.5, -0.7, 0.5);
      girl.root.visible = cover;
      girl.update(gt, { happy: true, armLX: -2.55, armRX: -2.55, armLZ: 0.32, armRZ: -0.32, headDown: 0.12, tilt: 0.1 * Math.sin(gt * 6) });
      if (lt < s1) { cam0 = [0.4, 2.6, 8.8]; cam1 = [0.3, 2.4, 8.0]; tgt0 = [-0.2, 1.5, 0]; move = smooth(lt / s1); }
      else { cam0 = [1.8, 3.8, 5.4]; cam1 = [1.5, 3.3, 4.7]; tgt0 = [0.3, 0.7, 0]; move = smooth((lt - s1) / (dur - s1)); }
      sniffLines(NOSE_A, gt);
      L(() => { if (lt < s1) { const [x, y] = proj(girl.root, [0, 3.7, 0]); pill('哈哈…', x, y, 36, '#ffffff', INK, lt - 0.8); } });
      L(() => card('在狗狗眼里，这叫打招呼', lt - 1.2, 0, PINK, 36, true));
      L(() => { if (lt > s1) card('它们到底闻到了什么？', lt - s1 - 0.3, 1, LAV, 36, true); });
      break;
    }
    case 'sacs': {      // 示意: 尾巴下方左右两个小圆点亮起 (卡通圆点, 不画细节)
      outdoors(); show(dogA);
      place(dogA, -1.0, 0, -1.05);
      dogA.update(gt, { wag: 0.4, headYaw: -0.3, look: -0.4 });
      dogA.raw.tailPiv.rotation.x -= 0.25;
      cam0 = [3.5, 2.1, 4.1]; cam1 = [3.1, 1.9, 3.5]; tgt0 = [0.4, 0.75, 0.4]; tgt1 = [0.3, 0.7, 0.3];
      L(() => { const a = clamp((lt - 1.0) / 0.6); if (!a) return;
        SAC.forEach((o, i) => { const [x, y] = proj(o); const pul = 0.5 + 0.5 * Math.sin(gt * 5 + i);
          const gr = ctx.createRadialGradient(x, y, 0, x, y, 56); gr.addColorStop(0, `rgba(255,215,106,${0.9 * a})`); gr.addColorStop(1, 'rgba(255,215,106,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 40 + 16 * pul, 0, 7); ctx.fill();
          ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
          ctx.fillStyle = `rgba(244,183,58,${a})`; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }); });
      L(() => card('肛门囊：左右各一个', lt - 1.4, 0, ORANGE, 38, true));
      L(() => card('腺体分泌气味很冲的液体', lt - 4.5, 1, PINK, 36, true));
      L(() => card('兽医：有股鱼腥味', lt - 7.0, 2, SKY, 36, true));
      break;
    }
    case 'molecules': { // 圆点飘出彩色气味分子: 三甲胺 + 短链酸
      outdoors(); show(dogA);
      place(dogA, -2.4, 0, -1.2);
      dogA.update(gt, { wag: 0.4, headYaw: -0.2 });
      const src = SAC[0].getWorldPosition(new THREE.Vector3());
      mols.forEach((m, i) => { const u = clamp((lt - 0.3 - i * 0.35) / 2.6); m.visible = u > 0;
        const tx = 0.2 + (i % 3) * 1.25, ty = 1.0 + (i % 2) * 0.95 + 0.12 * Math.sin(gt * 1.4 + i), tz = 0.6 - (i % 3) * 0.3;
        m.position.set(lerp(src.x, tx, ease(u)), lerp(src.y, ty, ease(u)) + Math.sin(u * Math.PI) * 0.4, lerp(src.z, tz, ease(u)));
        m.scale.setScalar(0.3 + 0.7 * ease(u)); m.rotation.set(gt * 0.6 + i, gt * 0.8 + i * 2, 0.3 * i); });
      cam0 = [0.6, 2.0, 6.6]; cam1 = [0.5, 1.9, 5.8]; tgt0 = [0.2, 1.2, 0]; tgt1 = [0.3, 1.2, 0];
      L(() => { const [x, y] = proj(mols[0], [0, 0.45, 0]); pill('三甲胺', x, y, 34, SKY, '#fff', lt - 2.0); });
      L(() => { const [x, y] = proj(mols[1], [0, 0.5, 0]); pill('短链酸', x, y, 34, RED, '#fff', lt - 3.0); });
      L(() => card('美国化学学会', lt - 0.4, 0, LAV, 34, true));
      L(() => card('主要成分：三甲胺 ＋ 短链酸', lt - 3.4, 1, PINK, 36, true));
      break;
    }
    case 'namecard': {  // 两只狗身上飘出不同颜色的气味, 各自汇成一张名片
      outdoors(); show(dogA, dogB);
      place(dogA, -2.1, 0.2, 0.5); place(dogB, 2.0, 0.2, -0.5, 1.04);
      dogA.update(gt, { wag: 1, eyes: (lt % 4) < 1.6 ? 'happy' : 'normal', look: 0.3 });
      dogB.update(gt + 0.5, { wag: 0.8, look: -0.3 });
      cam0 = [0, 2.6, 8.8]; cam1 = [0, 2.4, 8.0]; tgt0 = [0, 1.6, 0];
      const cA = [560, 330], cB = [1360, 330];
      L(() => { for (const [o, col, c] of [[REAR, 'rgba(255,200,90,0.85)', cA], [REAR_B, 'rgba(169,143,220,0.85)', cB]]) {
        const [x, y] = proj(o); for (let i = 0; i < 9; i++) { const u = ((lt * 0.5 + i / 9) % 1); if (lt < 0.5) continue;
          const px = lerp(x, c[0], u) + 30 * Math.sin(u * 9 + i), py = lerp(y, c[1], u) - 80 * Math.sin(u * Math.PI);
          ctx.globalAlpha = Math.sin(Math.PI * u) * 0.8; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 12 + 8 * Math.sin(u * 3), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } });
      L(() => nameCard(cA[0], cA[1], lt - 2.0, '#f0b24a', '气味名片 · 黄', ['基因', '饮食', '免疫']));
      L(() => nameCard(cB[0], cB[1], lt - 2.6, '#8464c4', '气味名片 · 黑白', ['基因', '饮食', '免疫']));
      L(() => { if (lt > 6.0) pill('基因 · 饮食 · 免疫 → 独一无二的气味名片', W / 2, 700, 40, PINK, '#fff', lt - 6.0); });
      break;
    }
    case 'trail': {     // 草地上别的狗留下的便便 → 闻一闻也能读到一部分信息
      outdoors(); show(dogA); trailProps.visible = true; trailProps.position.set(0.9, 0, 0.6);
      const k = smooth(lt / 2.4);
      place(dogA, lerp(-3.2, -0.25, k), lerp(0.2, 0.55, k), Math.PI / 2 - 0.1);
      dogA.update(gt, { walk: lt < 2.4 ? 1 : 0, pitch: 0.5 * smooth((lt - 2.0) / 0.6), sniff: lt > 2.4 ? 1 : 0, wag: 0.7 });
      cam0 = [-0.6, 2.2, 6.0]; cam1 = [-0.5, 1.9, 5.0]; tgt0 = [1.6, 0.7, 0.4];
      scentPuffs(trailProps, gt, 'rgba(169,143,220,0.85)', 6, lt - 1.0, 40);
      if (lt > 2.4) sniffLines(NOSE_A, gt);
      L(() => { const [x, y] = proj(trailProps, [0, 1.3, 0]); pill('便便上也带着这股气味', x + 160, y - 40, 36, LAV, '#fff', lt - 1.4); });
      L(() => card('闻一闻，也能读到一部分信息', lt - 4.0, 0, PINK, 36, true));
      break;
    }
    case 'nose': {      // 先特写狗鼻子, 再拉开: 人约600万 vs 狗最多3亿
      onStage(); show(dogA, girl);
      place(girl, -2.6, 0.2, 0.35, 0.9); place(dogA, 2.4, 0.6, -0.35);
      girl.update(gt, { happy: lt > b(1) + 4, headYaw: 0.3 });
      dogA.update(gt, { sniff: 1, wag: 0.8, lookY: 0.2, pitch: -0.1 });
      const s1 = b(1);
      if (lt < s1) { cam0 = [2.0, 1.45, 3.2]; cam1 = [2.1, 1.4, 2.6]; tgt0 = [2.55, 1.15, 0.6]; move = smooth(lt / s1); sniffLines(NOSE_A, gt); }
      else { cam0 = [0, 2.0, 11.5]; cam1 = [0, 2.0, 10.8]; tgt0 = [0, 2.6, 0]; move = smooth((lt - s1) / (dur - s1)); }
      L(() => { if (lt < s1) card('能读懂名片的鼻子', lt - 0.6, 0, LAV); });
      L(() => { if (lt >= s1) { dotGrid(120, 30, 640, 380, 6, 6, PINK, lt - s1 - 0.2, '人：约600万个嗅觉受体', '约600万');
        dotGrid(1100, 30, 700, 380, 300, 30, LAV, lt - s1 - 1.6, '狗：最多3亿个', '最多3亿'); } });
      L(() => { if (lt >= s1 + 4) pill('每个点 ≈ 100万个', W / 2, 220, 30, '#ffffff', INK, lt - s1 - 4); });
      break;
    }
    case 'airflow': case 'vno': {   // 狗在左边 (侧身), 右边是鼻腔剖面示意图
      onStage(); show(dogA);
      place(dogA, -3.2, 0.4, Math.PI / 2);
      dogA.update(gt, { sniff: name === 'airflow' ? 1 : 0.4, wag: 0.5, headYaw: 0, look: 0.5 });
      cam0 = [-0.4, 2.0, 9.0]; cam1 = [-0.3, 1.9, 8.5]; tgt0 = [0.0, 1.6, 0];
      L(() => drawSnout(lt, name === 'airflow' ? 'air' : 'vno', gt));
      if (name === 'airflow') { sniffLines(NOSE_A, gt); L(() => card('吸进来的空气分成两路', lt - 0.5, 0, SKY, 34)); }
      else {
        L(() => card('专门探测信息素', lt - 2.0, 0, ORANGE, 34));
        L(() => { if (lt > b(1)) card('不会被其他气味干扰', lt - b(1) - 0.2, 1, LAV, 34); });
        L(() => { if (lt > b(1)) card('人类没有这套系统', lt - b(1) - 3.2, 2, RED, 34); });
      }
      break;
    }
    case 'info': {      // 浅黄狗在闻, 头顶依次弹出信息卡
      outdoors(); show(dogA, dogB);
      place(dogB, 1.2, 0, -Math.PI / 2 - 0.25, 1.04);
      behind(1.2, 0, -Math.PI / 2 - 0.25, 1);
      dogA.update(gt, { pitch: 0.4, sniff: 1, wag: 0.8, look: 0 });
      dogB.update(gt + 0.4, { wag: 0.7, headYaw: 0.5, look: 0.5 });
      cam0 = [-2.2, 2.4, 7.4]; cam1 = [-2.0, 2.2, 6.6]; tgt0 = [0.6, 1.5, 0];
      sniffLines(NOSE_A, gt); scentPuffs(REAR_B, gt, 'rgba(169,143,220,0.85)', 5, 1);
      const s1 = b(1);
      L(() => { if (lt < s1) { const k = ease((lt - 0.3) / 0.6); ctx.globalAlpha = k; txt('能读出多少信息？', 1440, 300, 64, '#ffffff', INK, 12); ctx.globalAlpha = 1; } });
      const chips = [['公 / 母', SKY], ['是不是在发情期', PINK], ['身体好不好', MINT], ['吃了什么', ORANGE], ['紧张还是放松', LAV]];
      const seg = (dur - s1 - 0.6) / 5.4;
      L(() => { if (lt >= s1) { card('闻一下，可能读到这些', lt - s1 - 0.1, 0, INK, 36, true);
        chips.forEach(([s, c], i) => card(s, lt - s1 - 1.2 - i * seg, i + 1, c, 38, true)); } });
      break;
    }
    case 'friend': {    // 日历翻页 → 再次相遇, 闻一下就认出老朋友
      outdoors(); show(dogA, dogB);
      const k = smooth((lt - 1.4) / 1.8);
      place(dogB, lerp(4.5, 1.0, k), 0.3, -Math.PI / 2, 1.04);
      place(dogA, -0.7, -0.25, Math.PI / 2);
      const know = lt > 3.6;
      dogA.update(gt, { pitch: lt > 3.0 && !know ? 0.3 : 0, sniff: lt > 3.0 && lt < 3.8 ? 1 : 0, wag: know ? 2.0 : 0.6, eyes: know ? 'happy' : 'normal', hop: know ? 0.6 : 0, headYaw: -0.4 });
      dogB.update(gt + 0.3, { walk: lt < 3.2 ? 1 : 0, wag: know ? 1.8 : 0.6, eyes: know ? 'happy' : 'normal', hop: know ? 0.5 : 0, headYaw: 0.4 });
      cam0 = [0.2, 2.3, 7.4]; cam1 = [0.2, 2.1, 6.6]; tgt0 = [0.2, 1.1, 0];
      hearts.forEach((h, i) => { if (i > 6 || !know) return; h.visible = true; const u = ((lt - 3.6) * 0.45 + i / 7) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 0.9, 1.4 + u * 2.0, 0.2); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      L(() => calendar(lt - 0.05, '过了一周'));
      L(() => { if (know) { const [x, y] = proj(dogA.root, [0, 2.1, 0]); pill('是你呀！', x, y, 40, PINK, '#fff', lt - 3.7); } });
      L(() => card('闻一下，认出老朋友', lt - 3.9, 0, PINK));
      break;
    }
    case 'study': {     // 10 支试管 + 64 种化合物; 这只是一项小研究
      onStage(); tubes.visible = true; tubes.position.set(-1.0, 0, 0);
      tubeLiquid.forEach((l, i) => { l.scale.y = 0.85 + 0.15 * Math.sin(gt * 2 + i); });
      cam0 = [-1.0, 2.6, 8.6]; cam1 = [-1.0, 2.3, 7.4]; tgt0 = [-0.2, 1.4, 0];
      const s1 = b(1), s2 = b(2);
      L(() => card('研究还不多', lt - 0.4, 0, RED));
      L(() => { if (lt < s1) return; const u = lt - s1;
        const n = Math.round(64 * clamp((u - 1.5) / 4.0)), k = ease(u / 0.5);
        ctx.globalAlpha = k; ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(W - 520, 70, 440, 270, 28); ctx.fill();
        txt('找到的化合物', W - 300, 120, 34, '#9a7894'); txt(`${n} 种`, W - 300, 230, 110, PINK, '#ffffff', 8); ctx.globalAlpha = 1;
        card('小研究：10只狗的分泌物', u - 0.3, 1, LAV); card('公狗母狗之间、每只狗之间都有差别', u - 7.0, 2, SKY, 32);
        const [x, y] = projW(-3.6, 2.4, 0); pill('10 只狗 · 10 份样本', x + 260, y - 120, 34, LAV, '#fff', u - 0.8); });
      L(() => { if (lt < s2) return; const u = lt - s2; card('气味里确实带着信息', u - 0.3, 3, MINT); card('能读出多少？科学家还在研究', u - 3.2, 4, ORANGE, 34); });
      L(() => { if (lt > s1) pill('小规模研究', W - 170, H - 260, 28, '#9a7894', '#fff', lt - s1); });
      break;
    }
    case 'confident': { // 自信的一方昂首上前去闻, 胆小的往后退
      outdoors(); show(dogA, dogB);
      const k = smooth((lt - 1.0) / 2.5);
      place(dogA, lerp(-3.4, -1.2, k), 0, Math.PI / 2 + 0.1);
      place(dogB, lerp(1.1, 2.4, smooth((lt - 2.2) / 1.6)), 0.15, -Math.PI / 2 + 0.6 * smooth((lt - 2.2) / 1.0), 1.04);
      dogA.update(gt, { walk: lt > 1.0 && lt < 3.5 ? 1 : 0, wag: 1.2, pitch: -0.15, perk: 0.5 });
      dogB.update(gt, { walk: lt > 2.2 && lt < 3.8 ? 1 : 0, walkHz: -9, wag: 0.2, tuck: 0.5 * smooth((lt - 2.2) / 0.8), earsBack: 0.6 * smooth((lt - 2.2) / 0.8), eyes: lt > 2.2 ? 'worried' : 'normal' });
      cam0 = [-0.6, 2.4, 8.2]; cam1 = [-0.5, 2.2, 7.4]; tgt0 = [0.3, 1.0, 0];
      L(() => { const [x, y] = proj(dogA.root, [0, 2.1, 0]); pill('自信：先上前闻', x, y, 36, PINK, '#fff', lt - 1.6); });
      L(() => { const [x, y] = proj(dogB.root, [0, 2.1, 0]); pill('胆小：躲开 / 往后退', x, y, 36, SKY, '#fff', lt - 3.0); });
      L(() => card('自信的一方常常先闻', lt - 0.5, 0, PINK, 36, true));
      break;
    }
    case 'sitdown': {   // 黑白狗坐下, 尾巴夹紧, 头扭到一边
      outdoors(); show(dogA, dogB);
      place(dogB, 0.9, 0, -0.35, 1.04);
      place(dogA, -1.7, 0.3, Math.PI / 2 - 0.2);
      const s = smooth((lt - 0.6) / 0.8);
      dogB.update(gt, { sit: s, tuck: s, headYaw: 0.7 * s, eyes: 'worried', earsBack: 0.4 * s, wag: 0.1, look: 0.6 });
      dogA.update(gt, { tilt: 0.3 * smooth((lt - 2.0) / 0.6), wag: 0.4, look: 0.2 });
      cam0 = [0.2, 2.0, 6.4]; cam1 = [0.2, 1.8, 5.6]; tgt0 = [-0.5, 0.9, 0];
      L(() => { const [x, y] = proj(dogB.root, [0, 2.0, 0]); pill('我现在不太想打招呼…', x - 40, y - 20, 36, '#ffffff', INK, lt - 2.4); });
      L(() => card('坐下、夹尾巴 ＝ 把气味挡起来', lt - 1.2, 0, LAV, 34));
      L(() => card('意思是：现在不想打招呼', lt - 4.0, 1, PINK, 34));
      break;
    }
    case 'leave': {     // 对方耳朵后贴、夹尾、身体僵 → 主人牵着自家狗轻轻走开
      outdoors(); show(dogA, dogB, girl);
      place(dogB, 1.8, 0.2, -Math.PI / 2 + 0.3, 1.04);
      dogB.update(gt, { earsBack: 1, tuck: 1, stiff: 1, eyes: 'worried', headYaw: 0, wag: 0 });
      const go = smooth((lt - 3.2) / 3.5), w = lt > 3.2 && lt < 6.7;
      place(dogA, lerp(0.0, -2.4, go), lerp(0.2, 1.4, go), lt > 3.0 ? -Math.PI / 2 - 0.4 : Math.PI / 2);
      place(girl, lerp(-0.9, -3.4, go), lerp(-0.7, 0.4, go), lt > 3.0 ? -Math.PI / 2 - 0.3 : 0.6);
      dogA.update(gt, { walk: w ? 1 : 0, wag: 0.5, headYaw: lt > 3.0 ? 0.3 : 0 });
      girl.update(gt, { walk: w ? 1 : 0, armRZ: 0.55, headYaw: 0.2 });
      leash(gt);
      cam0 = [0.0, 2.8, 9.0]; cam1 = [-0.4, 2.6, 8.4]; tgt0 = [-0.2, 1.3, 0];
      const items = ['耳朵往后贴', '夹着尾巴', '身体发僵'];
      L(() => items.forEach((s, i) => card('✓ ' + s, lt - 0.4 - i * 1.0, i, RED, 36, true)));
      L(() => card('→ 带开一点，给它留空间', lt - 3.4, 3, MINT, 36, true));
      break;
    }
    case 'relaxed': {   // 两只狗都放松: 别硬拉开
      outdoors(); show(dogA, dogB, girl);
      pair(0.6, 0.2, 0.4 + lt * 0.22);
      dogA.update(gt, { wag: 1.4, headYaw: -0.6, pitch: 0.3, sniff: 1, walk: 0.5, walkHz: 5 });
      dogB.update(gt + 0.7, { wag: 1.3, headYaw: -0.6, pitch: 0.3, sniff: 1, walk: 0.5, walkHz: 5 });
      place(girl, -2.0, -0.6, 0.7); girl.update(gt, { happy: true, armRZ: 0.35, nod: lt > 3 && lt < 5 });
      leash(gt);
      cam0 = [-0.4, 2.4, 8.0]; cam1 = [-0.2, 2.2, 7.2]; tgt0 = [0.4, 1.2, 0];
      L(() => card('两只都很放松', lt - 0.4, 0, MINT));
      L(() => card('别不好意思，硬把它们拉开', lt - 2.4, 1, PINK));
      L(() => card('这是它们认识彼此的方式', lt - 5.0, 2, LAV));
      break;
    }
    case 'end': {       // 两只狗在草地上一起跑, 然后停下来看镜头; 右侧留给结束语
      outdoors(); show(dogA, dogB, girl);
      const s1 = b(1), run = lt < s1 + 0.6, k = smooth((lt - s1 + 0.4) / 1.2);
      const ang = lt * 0.9, circ = a => [0.4 + Math.cos(a) * 2.2, 0.2 + Math.sin(a) * 1.1], head = a => Math.atan2(-2.2 * Math.sin(a), 1.1 * Math.cos(a));
      const ra = circ(ang), rb = circ(ang - 0.7);
      const fa = [-1.6, 0.8], fb = [-0.3, 0.6];
      place(dogA, lerp(ra[0], fa[0], k), lerp(ra[1], fa[1], k), head(ang));
      place(dogB, lerp(rb[0], fb[0], k), lerp(rb[1], fb[1], k), head(ang - 0.7), 1.04);
      if (!run) { dogA.root.rotation.y = 0.15; dogB.root.rotation.y = -0.1; }
      dogA.update(gt, run ? { run: 1, wag: 1.6, eyes: 'happy' } : { wag: 1.2, eyes: (lt % 3) < 1.4 ? 'happy' : 'normal', lookY: 0.2, look: 0 });
      dogB.update(gt + 0.4, run ? { run: 1, wag: 1.6, eyes: 'happy' } : { wag: 1.1, eyes: (lt % 3.4) < 1.2 ? 'happy' : 'normal', lookY: 0.2, look: 0 });
      place(girl, -3.4, -1.4, 0.4); girl.update(gt, { wave: lt > s1, happy: true });
      cam0 = [0.8, 2.2, 8.6]; cam1 = [0.9, 2.3, 9.4]; tgt0 = [0.9, 1.2, 0]; tgt1 = [1.2, 1.3, 0];
      hearts.forEach((h, i) => { if (i > 7 || lt < s1) return; h.visible = true; const u = (lt * 0.25 + i / 8) % 1; h.position.set(-1.0 + Math.sin(i * 2.1) * 1.8, 0.6 + u * 3.2, 0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { if (lt < s1) card('它们只是在交换名片', lt - 1.0, 0, PINK, 38, true); });
      L(() => { const u = lt - s1 - 0.3; if (u < 0) return; const a = ease(u / 0.8); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(1080, 220, 760, 340, 30); ctx.fill();
        txt('你家狗狗先闻哪里？', 1460, 310, 54, INK); txt('屁股 还是 鼻子？', 1460, 385, 50, PINK);
        txt('评论区告诉我 · 关注我，一起读懂狗狗', 1460, 480, 32, '#c23f74'); ctx.globalAlpha = 1; });
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}
function drawShot(i, gt) {
  const sh = SHOTS[i], dur = sh.t1 - sh.t0, lt = gt - sh.t0;
  labels = [];
  const r = setup(sh.name, lt, dur, gt, sh.beats);
  camera.updateProjectionMatrix();
  const pos = new THREE.Vector3(...r.camPos);
  const amp = pos.distanceTo(new THREE.Vector3(...r.camTgt)) * 0.004;   // 轻微的斯坦尼康浮动
  pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(...r.camTgt); camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
}
// 时间/空间跳转用叠化, 其余硬切
const DISSOLVE = { sacs: 0.6, nose: 0.6, airflow: 0.5, info: 0.6, friend: 0.6, study: 0.6, confident: 0.6, end: 0.8 };
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const sh = SHOTS[i], lt = gt - sh.t0, dz = DISSOLVE[sh.name] || 0;
  if (i > 0 && lt < dz) {
    drawShot(i - 1, gt); tctx.drawImage(out, 0, 0);
    drawShot(i, gt);
    ctx.globalAlpha = 1 - smooth(lt / dz); ctx.drawImage(tmp, 0, 0); ctx.globalAlpha = 1;
  } else drawShot(i, gt);
  drawChapter(gt);
  txt('动画演绎，仅供科普参考', W - 30, 40, 24, 'rgba(255,255,255,0.92)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt < 0.4) { ctx.fillStyle = `rgba(255,255,255,${1 - smooth(gt / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  if (gt > TL.dur - 1.2) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.2) / 1.2)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
