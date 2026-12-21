// 横屏 3D《过节这些食物别给狗狗吃》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, rng, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';
import { make, sph, bx, glow } from './props.js';
import { makeRoom } from './room.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.shots.map(([t0, name, beats], i) => ({ t0, name, beats, t1: i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur }));
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));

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

// ------------------------------------------------------------------ 场景: 节日客厅 / 图表台
const room = makeRoom(); scene.add(room.g);
const stageG = new THREE.Group(); scene.add(stageG);
{
  const fl = mesh(new THREE.CircleGeometry(60, 48), std('#fbe6d2'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.2; stageG.add(fl);
  const st_ = mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.2, 64), std('#fff4e6'), false, true); st_.position.y = -0.1; stageG.add(st_);
  const rim = mesh(new THREE.TorusGeometry(6.3, 0.07, 8, 80), glow('#ffb9c8', 0.25)); rim.rotation.x = Math.PI / 2; stageG.add(rim);
  const r = rng(12);
  for (let i = 0; i < 20; i++) { const a = Math.PI + r() * Math.PI, d = 9 + r() * 6, s = 0.5 + r() * 0.7; const b = box(s, 0.5 + r() * 1.5, s, ['#ffd3dc', '#fff0b8', '#c9e2f8', '#d7c6f6', '#c8f0de'][i % 5], 0.1); b.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d); b.rotation.y = r() * 3; stageG.add(b); }
}
const FX = {};   // 每个道具只建一次
const mk = (id, fn) => { const o = fn(); o.visible = false; scene.add(o); FX[id] = o; return o; };
for (const k of ['dumplings', 'chicken', 'fruit', 'grapes', 'fruitcake', 'cookies', 'xmascake', 'castle', 'cocoa', 'choco', 'milkchoco', 'candy', 'candies', 'gum', 'pack', 'onion', 'garlic', 'scallion', 'board', 'soup', 'dogbowl', 'bone', 'ribs', 'meats', 'nuts', 'macadamia', 'wine', 'date', 'dates', 'wrapper', 'phone', 'biscuit', 'chopmeat', 'clock', 'scale', 'bottle', 'hospital', 'coffeeTable', 'diningTable']) mk(k, make[k]);
mk('walnut', () => make.walnut(0)); mk('ham', () => { const m = make.meats(); return m; });
mk('breakL', () => make.broken(1)); mk('breakR', () => make.broken(-1));
for (let i = 0; i < 5; i++) mk('shard' + i, make.shard);
for (let i = 0; i < 7; i++) mk('disc' + i, make.disc);
for (let i = 0; i < 3; i++) mk('ped' + i, make.pedestal);
mk('bone2', () => make.bone()); mk('plateB', () => { const p = make.dumplings(); p.children.slice(1).forEach(c => p.remove(c)); return p; });
const use = (id, x, y, z, s = 1, ry = 0) => { const o = FX[id]; o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };

// ------------------------------------------------------------------ 角色: 造型 D
const dog = makeDogFor('D'); scene.add(dog.root);
const girl = makeGirl('D'); scene.add(girl.root);
// 示意图用的"透明身体"小狗: 身体半透明, 里面有爱心 / 两颗肾
const xdog = makeDogFor('D'); scene.add(xdog.root);
{
  const bp = xdog.raw.bodyPivot; xdog.raw.body.material = new THREE.MeshStandardMaterial({ color: '#a9d8ff', transparent: true, opacity: 0.5, roughness: 0.3, depthWrite: false }); xdog.raw.body.castShadow = false; xdog.raw.body.renderOrder = 3;
  bp.children[1].visible = false;   // 白肚皮会挡住里面
}
const heartM = std('#f0405a', { emissive: new THREE.Color('#f0405a'), emissiveIntensity: 0.5, roughness: 0.35 });
const xheart = new THREE.Group(); {
  const p = new THREE.Shape(); p.moveTo(0, -0.16); p.bezierCurveTo(-0.27, 0.02, -0.16, 0.2, 0, 0.08); p.bezierCurveTo(0.16, 0.2, 0.27, 0.02, 0, -0.16);
  const m = mesh(new THREE.ExtrudeGeometry(p, { depth: 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4 }), heartM, false, false); m.position.z = -0.04; xheart.add(m); xheart.rotation.y = Math.PI / 2; xheart.position.set(0, 0.68, -0.14); xdog.raw.bodyPivot.add(xheart); }
const kidM = std('#ff8a00', { emissive: new THREE.Color('#ff7a00'), emissiveIntensity: 0.6, roughness: 0.4 });
const xkid = new THREE.Group(); xkid.position.set(0, 0.76, -0.45); xdog.raw.bodyPivot.add(xkid);
for (const s of [-1, 1]) {   // 两颗豆形的肾
  const k = new THREE.Group(); k.position.set(s * 0.1, s * 0.02, s * 0.2); xkid.add(k);
  for (const [z, y, q] of [[-0.05, 0, 0.075], [0, 0.03, 0.08], [0.05, 0, 0.075]]) k.add(sph(q, kidM, 0, y, z));
}
for (const m of [heartM, kidM]) { m.transparent = true; m.depthTest = false; m.depthWrite = false; }
xheart.traverse(o => o.renderOrder = 6); xkid.traverse(o => o.renderOrder = 6);
// 结尾: 小狗的红围巾
const scarfG = new THREE.Group(); dog.raw.bodyPivot.add(scarfG);
{ scarfG.add(bx(0.9, 0.17, 0.74, '#e2303f', 0, 0.93, 0.12, 0.08), bx(0.2, 0.5, 0.09, '#e2303f', 0.24, 0.66, 0.52, 0.04)); for (let i = 0; i < 3; i++) scarfG.add(bx(0.21, 0.05, 0.1, '#ffffff', 0.24, 0.56 + i * 0.12, 0.52, 0.01)); }
const bandanaM = dog.raw.bodyPivot.children.find(c => c.geometry && c.geometry.type === 'ConeGeometry');
const drool = sph(0.05, new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.85, roughness: 0.1 }), 0.13, -0.04, 0.63); dog.raw.headPiv.add(drool);
const NOSE = new THREE.Object3D(); NOSE.position.set(0, 0.22, 0.7); dog.raw.headPiv.add(NOSE);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ffd9a0', 1.1, 11, -0.35); scene.add(petals);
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
// 花字大标题 (左上角, 弹出后轻轻浮动)
function title(no, s, age, accent = PINK) {
  if (age < 0) return;
  const k = back(clamp(age / 0.5)), y = 128 + 3 * Math.sin(age * 2.2), sz = 84;
  ctx.save(); ctx.translate(80, y); ctx.scale(k, k); let x = 0;
  if (no) { ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(52, 0, 54, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#fff'; ctx.stroke(); txt(no, 52, 4, 68, '#fff'); x = 128; }
  txt(s, x, 2, sz, '#ffffff', INK, 18, 'left');
  const w = ctx.measureText(s).width; ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, 58, w * ease((age - 0.3) / 0.5), 11, 5); ctx.fill();
  ctx.restore();
}
function card(s, age, slot, accent = PINK, size = 44, right = false) {
  if (age < 0) return;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 76, hh = size * 0.9;
  const k = ease(age / 0.4), x = right ? W - 80 - w + 40 * (1 - k) : 80 - 40 * (1 - k), y = 268 + slot * 98 + 2.5 * Math.sin(age * 2 + slot);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y - hh, w, hh * 2, 18); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y - hh, 14, hh * 2, [18, 0, 0, 18]); ctx.fill();
  txt(s, x + 42, y + 2, size, INK, null, 0, 'left'); ctx.globalAlpha = 1;
}
function drawCaption(gt) {   // 大号字幕: 黄字深描边, *重点词* 换亮橙粉色
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const parts = c.zh.split('*'), plain = parts.join('');
  let fs = 82; ctx.font = `${fs}px ${FONT}`; while (fs > 60 && ctx.measureText(plain).width > 1720) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const w = ctx.measureText(plain).width, k = 0.86 + 0.14 * back(clamp((gt - c.t0) / 0.22));
  ctx.save(); ctx.translate(W / 2, 926); ctx.scale(k, k);
  let x = -w / 2; txt(plain, x, 0, fs, '#4d2238', '#4d2238', 20, 'left');
  parts.forEach((p, i) => { ctx.font = `${fs}px ${FONT}`; txt(p, x, 0, fs, i % 2 ? '#ff9ec0' : '#ffe14a', null, 0, 'left'); x += ctx.measureText(p).width; });
  ctx.restore();
  txt(c.en, W / 2, 1016, 38, '#ffffff', INK, 9);
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);
function panel(x, y, w, h, age, title_) {
  if (age < 0) return 0;
  const k = ease(age / 0.5); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y + 20 * (1 - k), w, h, 26); ctx.fill();
  if (title_) txt(title_, x + w / 2, y + 50 + 20 * (1 - k), 38, INK);
  return k;
}
function cross(x, y, r, age, col = RED) { if (age < 0) return; const a = ease(age / 0.18), b = ease((age - 0.18) / 0.18); ctx.lineCap = 'round'; for (const [lw, c] of [[34, '#ffffff'], [20, col]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x - r + 2 * r * a, y - r + 2 * r * a); if (b > 0) { ctx.moveTo(x + r, y - r); ctx.lineTo(x + r - 2 * r * b, y - r + 2 * r * b); } ctx.stroke(); } }
function noSign(x, y, r, age) { if (age < 0) return; const k = back(clamp(age / 0.35)); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); for (const [lw, c] of [[r * 0.36, '#fff'], [r * 0.22, RED]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.moveTo(-r * 0.7, -r * 0.7); ctx.lineTo(r * 0.7, r * 0.7); ctx.stroke(); } ctx.restore(); }
function steam(x, y, z, gt, n = 5, sp = 0.35) { L(() => { for (let i = 0; i < n; i++) { const u = (gt * 0.35 + i / n) % 1, [px, py] = projW(x + sp * Math.sin(i * 2.4), y + u * 0.9, z); ctx.globalAlpha = 0.38 * Math.sin(Math.PI * u); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px + 14 * Math.sin(gt * 2 + i * 2), py, 15 + 20 * u, 22 + 26 * u, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }); }
function sniff(gt, age = 1) { L(() => { if (age < 0) return; const [x, y] = proj(NOSE); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (gt * 1.8 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, 18 + u * 46, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke(); } ctx.globalAlpha = 1; }); }
const bubble = (o, off, s, age, bg = '#ffffff', fg = INK, size = 44) => L(() => { if (age < 0) return; const [x, y] = proj(o, off); pill(s, x, y + 4 * Math.sin(age * 3), size, bg, fg, age); });

// ------------------------------------------------------------------ 摆位工具
const place = (c, x, z, yaw, sc = 1) => { c.root.visible = true; c.root.position.set(x, 0, z); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); };
const HV = [new THREE.Vector3(), new THREE.Vector3()];
const hands = () => { girl.root.updateMatrixWorld(true); girl.hand(0, HV[0]); girl.hand(1, HV[1]); return HV; };
const mid = (dy = 0, dz = 0) => { hands(); const m = HV[0].clone().add(HV[1]).multiplyScalar(0.5); const y = girl.root.rotation.y; return [m.x + Math.sin(y) * dz, m.y + dy, m.z + Math.cos(y) * dz]; };
const CARRY = { armLX: -1.05, armRX: -1.05, armLZ: 0.12, armRZ: -0.12 };
// 心跳: 频率越来越快 (相位可积, 配乐用同一公式)
const beatPhase = t => 1.3 * t + 0.13 * t * t;
const thump = t => { const u = ((beatPhase(t) % 1) + 1) % 1; return Math.exp(-u * 9) + 0.6 * Math.exp(-(((u - 0.28) / 0.06) ** 2)); };
const ecg = t => { if (t < 0) return 0; const u = beatPhase(t) % 1; const g = (c, s, a) => a * Math.exp(-(((u - c) / s) ** 2)); return g(0.1, 0.03, 0.12) + g(0.2, 0.013, 1) - g(0.235, 0.014, 0.38) + g(0.42, 0.05, 0.22); };
const LD = -Math.PI / 2;   // 朝左

// ------------------------------------------------------------------ 每个镜头 (狗在右, 食物和花字在左)
function setup(name, lt, dur, gt, B) {
  room.g.visible = stageG.visible = false; room.shelf.visible = room.cab.visible = false; room.sofa.visible = room.tree.visible = room.rug.visible = true; room.tree.position.set(4.7, 0, -2.5);
  for (const k in FX) FX[k].visible = false;
  for (const c of [dog, girl, xdog]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  hearts.forEach(h => h.visible = false); scarfG.visible = false; bandanaM.visible = true; drool.visible = false;
  hemi.intensity = 1.45; hemi.color.set('#fff4ea'); hemi.groundColor.set('#d9a58c'); sun.intensity = 2.2; sun.color.set('#ffeccf'); sun.position.set(4, 9, 7);
  camera.fov = 32;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(lt / dur);
  const b = k => (B[k] ?? 1e9);
  const indoors = () => { room.g.visible = true; room.update(gt); setSky('#f4b4ae', '#f4b4ae'); };
  const chart = () => { stageG.visible = true; setSky('#ffd9c9', '#fff3e2'); };
  const T = (no, s, c, d = 0.25) => L(() => title(no, s, lt - d, c));
  const C = (s, at, slot, col, size) => L(() => card(s, lt - at, slot, col, size));
  switch (name) {
    case 'feast': {
      indoors(); room.sofa.visible = false;
      use('diningTable', -1.2, 0, 0); const y = 1.09;
      use('chicken', -1.35, y, 0.05, 1.1, 0.3); use('dumplings', -2.7, y, 0.2); use('fruit', 0.1, y, -0.25, 0.9); use('xmascake', -2.35, y, -0.5, 0.7, 0.2); use('cookies', -0.3, y, 0.5, 0.7);
      steam(-1.35, y + 0.8, 0.05, gt); steam(-2.7, y + 0.5, 0.2, gt, 4, 0.2);
      place(girl, -1.0, -1.75, 0.15); girl.update(gt, { ...CARRY, happy: (gt % 4) > 2.4, headYaw: 0.4 * Math.sin(gt * 0.8), headDown: 0.12 });
      const m = mid(0.02, 0.12); use('soup', m[0], m[1], m[2], 0.8);
      place(dog, 2.35, 0.75, -0.75, 1.15); drool.visible = lt > 2; drool.scale.setScalar(0.6 + 0.6 * ((gt * 0.5) % 1)); drool.position.y = -0.04 - 0.1 * ((gt * 0.5) % 1);
      dog.update(gt, { lie: 0.85, pitch: -0.45, headYaw: -0.35 + 0.1 * Math.sin(gt), lookY: -0.8, look: -0.8, wag: 0.7, eyes: 'normal', perk: 0.25 });
      cam0 = [-0.2, 3.5, 10.6]; cam1 = [1.0, 2.5, 7.4]; tgt0 = [-0.1, 1.45, 0]; tgt1 = [0.75, 1.15, 0];
      T(null, '过节这些，一口都别给狗狗', PINK, 0.5); break;
    }
    case 'offer': {   // 递肉 → 定格
      indoors(); room.sofa.visible = false; use('diningTable', -2.6, 0, -0.9); use('chicken', -2.2, 1.09, -0.9, 1); use('dumplings', -3.5, 1.09, -0.7, 0.9);
      const f = Math.min(lt, 1.6), g2 = gt - lt + f, k = smooth(f / 1.5);
      place(girl, -0.55, 0.1, 0.95); girl.update(g2, { armRX: lerp(-0.4, -0.92, k), armRZ: 0, happy: false, headDown: 0.16, headYaw: 0.15, look: 0.5 });
      hands(); const c = use('chopmeat', HV[1].x, HV[1].y, HV[1].z, 1.05, 1.15); c.rotation.set(0.12, 1.15, 0, 'YXZ');
      place(dog, lerp(2.9, 2.25, k), 0.75, LD + 0.25, 1.15); dog.update(g2, { pitch: -0.12, headYaw: 0.05, wag: 1.8, sniff: lt < 1.6 ? 1 : 0, walk: f < 1.4 ? 1 : 0, eyes: 'wide', look: -0.8 });
      cam0 = [0.5, 2.5, 8.3]; cam1 = [0.65, 2.3, 7.6]; tgt0 = [0.45, 1.65, 0]; 
      L(() => { if (lt < 1.6) return; const a = ease((lt - 1.6) / 0.25); ctx.fillStyle = `rgba(226,48,63,${0.13 * a})`; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = `rgba(226,68,92,${0.9 * a})`; ctx.lineWidth = 22; ctx.strokeRect(11, 11, W - 22, H - 22); const [x, y] = proj(NOSE, [0, 0.05, 0.2]); noSign(x - 20, y - 10, 92, lt - 1.65); });
      T(null, '有的一点点，就可能出事', RED, 0.3); break;
    }
    case 'seven': {
      chart(); const it = [['choco', '巧克力', 0.85], ['grapes', '葡萄', 0.95], ['candy', '木糖醇', 1.7], ['onion', '洋葱大蒜葱', 0.95], ['bone', '熟骨头', 1.1], ['ham', '油咸肉', 0.62], ['walnut', '坚果干果', 1.8]];
      it.forEach(([id, s, sc], i) => { const x = (i < 4 ? -3.6 : -2.85) + (i % 4) * 1.5, y = i < 4 ? 2.35 : 0.75, k = back(clamp((lt - 0.3 - i * 0.28) / 0.45)); if (lt < 0.3 + i * 0.28) return;
        const d = use('disc' + i, x, y, 0, k * 0.95); d.rotation.x = 0.35; const o = use(id, x, y + 0.05 + 0.05 * Math.sin(gt * 2.4 + i), 0.05, k * sc, gt * 0.6 + i); o.rotation.x = 0.35; o.rotation.order = 'XYZ';
        L(() => { const [px, py] = projW(x, y - 0.42, 0.5); pill(s, px, py, 36, [RED, LAV, MINT, PINK, ORANGE, RED, ORANGE][i], '#fff', lt - 0.45 - i * 0.28); }); });
      place(dog, 2.95, 0.2, -0.55, 1.45); dog.update(gt, { sit: 1, tilt: 0.38 * Math.sin(gt * 1.1), headYaw: -0.25, look: -0.8, lookY: -0.3, wag: 0.9 });
      cam0 = [0, 2.6, 9.2]; cam1 = [0.05, 2.4, 8.7]; tgt0 = [0, 1.45, 0]; T(null, '7类危险年货 + 偷吃怎么办', PINK); break;
    }
    case 'box': {
      indoors(); use('coffeeTable', -0.9, 0, 0.3, 1.1); const y = 0.91; use('castle', -1.75, y, 0.25, 0.9 * back(clamp((lt - 0.2) / 0.6)), 0.25); use('cookies', -0.25, y, 0.55, 0.85); use('xmascake', 0.15, y, -0.1, 0.62, 0.3);
      const inn = smooth(lt / 2.4), out_ = smooth((lt - 5.2) / 1.0); place(dog, lerp(lerp(4.4, 1.75, inn), 2.35, out_), 0.75, LD + 0.35, 1.15);
      const blk = smooth((lt - 3.9) / 0.7); place(girl, 0.75, -0.95, 0.45); girl.update(gt, { armRX: -1.05 * blk, armRZ: 0.35 * blk + 0.1, armLX: 0, happy: lt > 5.5, headDown: 0.18, headYaw: 0.3, nod: false, tilt: blk * 0.06 * Math.sin(gt * 6) });
      dog.update(gt, { walk: lt < 2.3 || (lt > 5.2 && lt < 6) ? 1 : 0, sniff: lt > 2 && lt < 5 ? 1 : 0, pitch: lt > 2 && lt < 5 ? 0.12 : 0, headYaw: lerp(0, 0.35, out_), sit: smooth((lt - 6.1) / 0.5), wag: 1.2, look: -0.6, eyes: lt > 7.5 ? 'happy' : 'normal' });
      if (lt > 2 && lt < 5) sniff(gt); bubble(girl.root, [0.1, 3.75, 0], '这个你不能吃哦~', lt - 4.2);
      cam0 = [0.2, 3.0, 9.0]; cam1 = [0.35, 2.6, 7.8]; tgt0 = [0.1, 1.6, 0]; T('1', '巧克力', RED); C('礼盒、饼干、蛋糕都算', 2.2, 0, RED); C('人吃的年货，狗别碰', b(1) + 1.2, 1, ORANGE); break;
    }
    case 'heart': {
      chart(); place(xdog, 1.75, 0.2, LD + 0.16, 1.75); const th = thump(lt); xheart.visible = true; xkid.visible = false; xheart.scale.setScalar(1.15 + 0.34 * th); heartM.emissiveIntensity = 0.4 + 0.8 * th;
      const sh = smooth((lt - 4) / 0.5) * 0.02; xdog.root.position.x += sh * Math.sin(gt * 55); xdog.update(gt, { wag: 0.3, tuck: 0.35, earsBack: 0.7, eyes: 'worried', headYaw: 0.75, pitch: 0.05, tongue: lt > 3 });
      cam0 = [0, 2.6, 8.8]; cam1 = [0.2, 2.3, 7.9]; tgt0 = [0.1, 1.5, 0]; T('1', '可可碱代谢得特别慢', RED);
      L(() => { const k = panel(80, 560, 800, 260, lt - 0.5, null); if (!k) return; ctx.save(); ctx.beginPath(); ctx.roundRect(80, 560, 800, 260, 26); ctx.clip(); ctx.strokeStyle = '#ffdce4'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(80 + i * 60, 560); ctx.lineTo(80 + i * 60, 820); ctx.moveTo(80, 560 + i * 52); ctx.lineTo(880, 560 + i * 52); ctx.stroke(); }
        ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 380; i++) { const x = 90 + i * 2, y = 745 - 145 * ecg(lt - (1 - i / 380) * 3.2); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(850, 745 - 145 * ecg(lt), 13, 0, 7); ctx.fill(); ctx.restore(); txt('心跳越来越快', 110, 598, 34, '#a04a62', '#fff', 8, 'left'); ctx.globalAlpha = 1; });
      C('呕吐、拉肚子、心跳快、发抖', 3.0, 0, RED, 44); C('严重会抽搐 → 马上看兽医', 5.6, 1, ORANGE, 44); break;
    }
    case 'bars': {
      chart(); [['cocoa', '可可粉', '最危险', RED, 1.15], ['choco', '黑巧克力', '很危险', ORANGE, 1.05], ['milkchoco', '牛奶巧克力', '也不能给', '#d9a312', 1.05]].forEach(([id, s, s2, c, sc], i) => { const x = -3.55 + i * 1.85, k = back(clamp((lt - 0.3 - i * 0.35) / 0.5)); if (lt < 0.3 + i * 0.35) return; use('ped' + i, x, 0, 0.2, k * 1.05); const o = use(id, x, 0.36 + (i ? 0.38 : 0), 0.2, k * sc, 0.2 + 0.25 * Math.sin(gt * 0.9 + i)); if (i) o.rotation.x = 0.75; 
        L(() => { const [px, py] = projW(x, 0.14, 1.0); pill(s, px, py, 40, '#ffffff', INK, lt - 0.6 - i * 0.35); const [qx, qy] = projW(x, 1.28, 0.2); if (lt > (i < 2 ? 3.6 : b(1) + 1.5)) pill(s2, qx, qy, 40, c, '#fff', lt - (i < 2 ? 3.6 + i * 0.5 : b(1) + 1.5)); }); });
      place(dog, 2.95, 0.2, -0.65, 1.45); dog.update(gt, { sit: 1, headYaw: -0.35, look: -0.8, wag: 0.5, tilt: 0.2 * Math.sin(gt * 0.9), eyes: lt > b(1) + 1.5 ? 'worried' : 'normal' });
      cam0 = [-0.1, 2.9, 9.4]; cam1 = [0.1, 2.6, 8.7]; tgt0 = [0, 1.0, 0]; T('1', '越黑越苦越危险', RED);
      L(() => { const a = ease((lt - 1.2) / 0.9); if (a <= 0) return; const x0 = 110, w = 1050, y = 300; const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#d9203c'); g.addColorStop(0.5, '#ff7a3c'); g.addColorStop(1, '#ffd34d'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x0 - 8, y - 34, w * a + 16, 68, 34); ctx.fill(); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, y - 26, w * a, 52, 26); ctx.fill(); ctx.globalAlpha = ease((lt - 1.8) / 0.4); txt('更黑、更苦', x0 + 34, y + 2, 36, '#fff', null, 0, 'left'); txt('浓度低一些', x0 + w - 34, y + 2, 36, '#7a4a00', null, 0, 'right'); ctx.globalAlpha = 1; }); break;
    }
    case 'grape': {
      indoors(); use('coffeeTable', -1.0, 0, 0.35, 1.1); const y = 0.91, tk = lt > 3.9, go = smooth((lt - 4.2) / 1.9);
      place(girl, lerp(lerp(-3.6, -1.35, smooth((lt - 1.2) / 1.8)), -3.7, go), -0.95, lt < 3.4 ? 1.3 : lerp(0, -1.2, smooth((lt - 4.0) / 0.5))); girl.root.visible = lt > 0.4 || true;
      const up = smooth((lt - 3.2) / 0.7); girl.update(gt, { armLX: -1.05 * up, armRX: -1.05 * up, armLZ: 0.12 * up - 0.1, armRZ: -0.12 * up + 0.1, walk: (lt > 1.6 && lt < 3.3) || (tk && lt > 4.2) ? 1 : 0, headDown: 0.15 });
      if (tk) { const m = mid(0.05, 0.2); use('fruit', m[0], m[1], m[2], 0.95); } else use('fruit', -1.35, y, 0.2, 0.95 * back(clamp((lt - 0.2) / 0.5)));
      use('fruitcake', -0.05, y, 0.6, 1.15, -0.2);
      place(dog, 2.0, 0.75, LD + 0.45, 1.2); dog.update(gt, { headYaw: lerp(0, -0.25, go), look: -0.8, pitch: 0.02, wag: lerp(1.5, 0.4, go), eyes: tk ? 'worried' : 'wide', sniff: !tk ? 0.7 : 0 }); if (!tk) sniff(gt);
      cam0 = [0.1, 2.9, 8.8]; cam1 = [0.2, 2.7, 8.0]; tgt0 = [-0.2, 1.6, 0]; T('2', '葡萄和葡萄干', LAV); L(() => { const [x, y_] = projW(0.02, y + 0.85, 0.8); pill('里面有葡萄干', x, y_, 38, LAV, '#fff', lt - 2.4); }); bubble(dog.root, [0, 2.1, 0], '我的葡萄…', lt - 4.7); break;
    }
    case 'kidney': {
      chart(); place(xdog, 1.65, 0.2, LD + 0.12, 1.7); xheart.visible = false; xkid.visible = true; const gl = 0.5 + 0.5 * Math.sin(gt * 4); kidM.emissiveIntensity = 0.35 + 0.9 * gl; xkid.scale.setScalar(1.12 + 0.12 * gl); xdog.update(gt, { wag: 0.5, headYaw: 0.75 + 0.1 * Math.sin(gt), eyes: 'normal', tongue: false });
      cam0 = [0, 2.6, 8.9]; cam1 = [0.35, 2.3, 7.9]; tgt0 = [0.1, 1.5, 0]; tgt1 = [0.35, 1.45, 0]; T('2', '可能伤肾', LAV);
      L(() => { const [x, y] = proj(xkid); ctx.globalAlpha = 0.9 * (1 - (gt * 0.9 % 1)); ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 60 + 90 * (gt * 0.9 % 1), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; const a = ease((lt - 0.8) / 0.5); ctx.strokeStyle = '#c98500'; ctx.lineWidth = 6; ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x + 40, y - 190); ctx.stroke(); ctx.globalAlpha = 1; pill('肾', x + 40, y - 220, 48, '#f09a00', '#fff', lt - 1.0); });
      C('致毒成分：还没完全搞清', 2.4, 0, LAV); C('没有“安全量”', 5.6, 1, RED); C('有的狗，一点点就出问题', b(1) + 0.3, 2, ORANGE); C('上次没事 ≠ 下次没事', b(1) + 2.6, 3, PINK); break;
    }
    case 'xylitol': {
      indoors(); use('coffeeTable', -1.0, 0, 0.35, 1.1); const y = 0.91, s1 = b(1), s2 = b(2);
      const gone = lt > 3.7; if (!gone) { use('candies', -1.25, y, 0.35, 1.25 * back(clamp((lt - 0.2) / 0.5))); use('gum', -0.1, y, 0.55, 1.35 * back(clamp((lt - 0.5) / 0.5))); }
      place(girl, 0.45, -0.95, 0.05); const swp = smooth((lt - 2.6) / 0.6) * (1 - smooth((lt - 3.7) / 0.5)), hold = smooth((lt - 4.2) / 0.7);
      girl.update(gt, { armLX: -1.0 * swp, armLZ: -0.35 * swp - 0.1, armRX: -1.0 * swp - 1.3 * hold, armRZ: -0.25 * hold + 0.05, headDown: 0.22, headYaw: 0.15 * hold, look: 0.2, talk: false });
      if (lt > 3.7) { hands(); const p = use('pack', HV[1].x, HV[1].y + 0.12, HV[1].z + 0.1, 1.0 * back(clamp((lt - 4.1) / 0.4)), lerp(0, Math.PI, smooth((lt - s2 + 0.5) / 0.8)) + 0.2 * Math.sin(gt)); p.rotation.z = 0.08; }
      place(dog, 2.35, 0.75, LD + 0.45, 1.2); dog.update(gt, { sniff: lt < 3.5 ? 1 : 0, pitch: lt < 3.5 ? 0.12 : -0.08, headYaw: lt < 3.5 ? 0 : 0.15, wag: 1, look: -0.7, eyes: lt > s1 && lt < s2 ? 'worried' : 'normal', tilt: lt > s2 ? 0.3 : 0 }); if (lt < 3.4) sniff(gt);
      cam0 = [0.1, 2.9, 8.8]; cam1 = [0.35, 2.7, 7.4]; tgt0 = [-0.1, 1.6, 0]; tgt1 = [0.0, 1.75, 0]; T('3', '木糖醇：无糖 ≠ 安全', MINT);
      L(() => { if (lt < s1 || lt > s2) return; const u = lt - s1, x = 80, y0 = 230, w = 640, h = 380; if (!panel(x, y0, w, h, u, '狗狗的血糖')) return; const p = Math.min(1, u / 2.4), yy = q => y0 + 130 + 14 * Math.sin(q * 26) * (1 - smooth((q - 0.4) / 0.1)) + 180 * smooth((q - 0.42) / 0.33);
        ctx.strokeStyle = '#e6d7ee'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 50, y0 + 90); ctx.lineTo(x + 50, y0 + h - 40); ctx.lineTo(x + w - 40, y0 + h - 40); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 90 * p; i++) { const q = i / 90; ctx.lineTo(x + 60 + q * (w - 130), yy(q)); } ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x + 60 + p * (w - 130), yy(p), 17, 0, 7); ctx.fill(); ctx.globalAlpha = 1; if (u > 1.5) pill('突然往下掉！', x + 430, y0 + 150, 38, RED, '#fff', u - 1.5); });
      L(() => { if (lt > s1 && lt < s2) card('还可能伤肝', lt - s1 - 2.6, 4.15, ORANGE); });
      L(() => { if (lt < s2) return; const u = lt - s2, x = 80, y0 = 230, w = 600, h = 520; if (!panel(x, y0, w, h, u - 0.2, '配料表')) return; ctx.fillStyle = '#efe4f5'; ctx.fillRect(x + 40, y0 + 88, w - 80, 4); ['鸡肉', '红薯', '木糖醇', '植物油'].forEach((s, i) => { const yy = y0 + 150 + i * 92; if (i === 2) { const a = ease((u - 1.1) / 0.4); ctx.fillStyle = `rgba(226,68,92,${0.16 * a})`; ctx.beginPath(); ctx.roundRect(x + 34, yy - 42, w - 68, 84, 18); ctx.fill(); if (u > 1.1) { ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(x + 34, yy - 42, w - 68, 84, 18); ctx.stroke(); } } txt(s, x + 72, yy + 2, 48, i === 2 && u > 1.1 ? RED : INK, null, 0, 'left'); if (i === 2 && u > 1.4) cross(x + w - 96, yy, 20, u - 1.4); }); ctx.globalAlpha = 1; }); break;
    }
    case 'onion': {
      indoors(); room.sofa.visible = false; use('diningTable', -1.6, 0, -0.2); const y = 1.09, s1 = b(1), s2 = b(2);
      use('dumplings', -3.0, y, 0.15, 1.05); steam(-3.0, y + 0.5, 0.15, gt); use('board', -1.25, y, 0.15, 1.05); use('onion', -1.7, y + 0.08, 0.05, 1.0 * back(clamp((lt - 0.4) / 0.5))); use('garlic', -1.1, y + 0.08, 0.3, 1.0 * back(clamp((lt - 0.8) / 0.5))); use('scallion', -1.1, y + 0.08, -0.12, 0.95 * back(clamp((lt - 1.2) / 0.5)), 0.1);
      use('dogbowl', 1.75, 0, 1.45, 1.15);
      const go = smooth((lt - s2 - 0.2) / 2.2); place(girl, lerp(1.15, 0.05, go), lerp(-0.35, -1.6, go), lt > s2 && go < 0.98 ? -2.2 : 0.25); girl.update(gt, { ...CARRY, headDown: 0.2, headYaw: 0.25, walk: lt > s2 && go < 0.98 ? 1 : 0 }); const m = mid(0.02, 0.15); use('soup', m[0], m[1], m[2], 0.9);
      place(dog, 2.95, 0.75, LD + 0.55, 1.2); dog.update(gt, { headYaw: -0.1 - 0.15 * go, pitch: -0.25, look: -0.8, lookY: -0.6, wag: 1.2, eyes: lt > s1 && lt < s2 ? 'worried' : 'normal', sniff: 0.5 });
      cam0 = [0.2, 3.1, 9.6]; cam1 = [0.3, 2.8, 8.7]; tgt0 = [-0.1, 1.55, 0]; T('4', '洋葱、大蒜、葱', PINK);
      L(() => { if (lt < s1 || lt > s2) return; const u = lt - s1, x = 80, y0 = 215, w = 720, h = 300; if (!panel(x, y0, w, h, u, '狗狗的红细胞')) return; const r = rng(17); for (let i = 0; i < 18; i++) { const px = x + 70 + (i % 6) * 116 + r() * 16 + 5 * Math.sin(gt * 2 + i), py = y0 + 115 + Math.floor(i / 6) * 66 + 5 * Math.cos(gt * 2.3 + i), dead = i % 3 !== 1, k = dead ? smooth((u - 1.0 - r() * 1.4) / 0.6) : 0; ctx.save(); ctx.translate(px, py); ctx.globalAlpha = 1 - 0.72 * k; ctx.fillStyle = k > 0.3 ? '#d9b3bb' : '#e8455c'; ctx.beginPath(); ctx.ellipse(0, 0, 31, 27, 0.2, 0, 7); ctx.fill(); ctx.fillStyle = k > 0.3 ? '#efdadd' : '#c02a44'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0.2, 0, 7); ctx.fill(); if (k > 0.2) { ctx.globalAlpha = 1; ctx.strokeStyle = '#7a2a3c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, -20); ctx.lineTo(-4, -5); ctx.lineTo(-12, 6); ctx.lineTo(8, 22); ctx.stroke(); } ctx.restore(); } ctx.globalAlpha = 1; });
      L(() => { if (lt >= s1) card('红细胞被破坏 → 贫血', lt - s1 - 1.8, lt > s2 ? 0 : 3.15, RED); if (lt > s2) card('剩菜汤汁别拌进狗饭', lt - s2 - 0.4, 1, ORANGE); }); break;
    }
    case 'bone': {
      indoors(); room.sofa.visible = false; use('diningTable', 0, 0, 0); hemi.color.set('#eef2ff'); sun.color.set('#f2f0ff'); hemi.intensity = 1.3; const y = 1.09, s1 = b(1);
      use('plateB', -0.95, y, -0.1, 1.5); use('bone', -1.25, y + 0.2, -0.3, 0.95, 0.5); use('bone2', -0.75, y + 0.2, 0.25, 0.9, -0.6); use('ribs', -0.9, y + 0.14, -0.35, 0.9, 0.2);
      const cr = smooth((lt - 3.7) / 0.28), sep = -0.008 + 0.22 * cr + 0.03 * smooth((lt - 4) / 3), jit = lt > 2.9 && lt < 3.7 ? 0.012 * Math.sin(gt * 60) : 0;
      const l = use('breakL', 0.75 - sep, y + 0.33 + jit, 0.42, 1), r_ = use('breakR', 0.75 + sep, y + 0.33 - jit, 0.42, 1); l.rotation.z = 0.12 + 0.12 * cr; r_.rotation.z = -0.05 - 0.14 * cr; FX.breakL.children.slice(4).forEach(o => o.visible = cr > 0.02); FX.breakR.children.slice(4).forEach(o => o.visible = cr > 0.02);
      for (let i = 0; i < 5; i++) if (cr > 0.02) { const u = lt - 3.7, vx = (i - 2) * 0.32, py = Math.max(y + 0.03, y + 0.35 + (1.1 + i * 0.1) * u - 2.6 * u * u), uu = Math.min(u, 0.75); const s = use('shard' + i, 0.75 + vx * uu, py, 0.55 + 0.35 * uu + (i % 2) * 0.1, 1); s.rotation.set(u < 0.75 ? u * 9 + i : 1.5, i, u < 0.75 ? u * 7 : 1.4); }
      cam0 = [-0.2, 3.1, 5.6]; cam1 = [0.35, 2.35, 3.7]; tgt0 = [-0.15, 1.45, 0]; tgt1 = [0.3, 1.45, 0.3]; move = smooth(lt / 5.5); T('5', '熟骨头', ORANGE);
      L(() => { if (lt > 3.75) { const [x, y_] = projW(0.95, y + 0.85, 0.42); pill('裂成尖尖的碎片', x, y_, 46, ORANGE, '#fff', lt - 3.9); } }); C('卡住喉咙', s1 + 0.2, 0, RED); C('划伤肠胃', s1 + 1.0, 1, ORANGE); C('堵住肠子', s1 + 1.9, 2, LAV); C('严重的要做手术', s1 + 3.2, 3, RED); break;
    }
    case 'ham': {
      indoors(); room.sofa.visible = false; use('diningTable', -1.6, 0, -0.2); use('meats', -1.35, 1.09, 0.1, 1.45 * back(clamp((lt - 0.2) / 0.5)), 0.1); use('xmascake', -3.1, 1.09, -0.3, 0.8);
      const no = lt > 2.8; place(girl, 0.95, -0.75, 0.55); girl.update(gt, { armRX: no ? -1.5 : 0, armRZ: no ? 0.25 * Math.sin(gt * 9) : 0.1, happy: no, headDown: 0.18, headYaw: 0.35 });
      place(dog, 2.45, 0.9, LD + 0.5, 1.25); const sad = smooth((lt - 3.8) / 0.7); drool.visible = !sad; drool.position.y = -0.04 - 0.16 * ((gt * 0.6) % 1); drool.scale.setScalar(1); dog.update(gt, { sit: 0.9, pitch: lerp(-0.12, 0.4, sad), headYaw: lerp(-0.1, 0.25, sad), look: -0.8, lookY: sad ? 0.7 : -0.3, wag: lerp(1.6, 0.4, sad), eyes: sad > 0.5 ? 'worried' : 'wide', earsBack: 0.3 * sad });
      bubble(girl.root, [0.1, 3.75, 0], '不可以哦~', lt - 3.0); cam0 = [0.2, 2.9, 8.8]; cam1 = [0.35, 2.6, 7.8]; tgt0 = [0, 1.6, 0]; T('6', '又油又咸的肉', RED); C('火腿、腊肠、肥肉、鸡皮', 1.6, 0, ORANGE); C('小心胰腺炎', 3.8, 1, RED); break;
    }
    case 'nuts': {
      indoors(); room.tree.visible = false; room.sofa.visible = false; use('coffeeTable', -1.3, 0, 0.5, 1.05); const y = 0.87, s1 = b(1); room.shelf.visible = true; room.shelf.position.set(1.15, 0, -2.6);
      const tk = s1 + 4.2, go = smooth((lt - tk - 0.5) / 1.3), lift = smooth((lt - tk - 1.7) / 0.7), got = lt > tk + 0.2; 
      place(girl, lerp(-0.1, 0.55, go), lerp(-0.75, -1.45, go), got ? lerp(0.2, Math.PI - 0.25, smooth((lt - tk - 0.5) / 0.7)) : 0.25);
      const arm = got ? lerp(-1.05, -2.15, lift) * (1 - smooth((lt - tk - 2.9) / 0.4)) : -1.0 * smooth((lt - tk + 0.5) / 0.6); girl.update(gt, { armLX: arm, armRX: arm, armLZ: 0.12, armRZ: -0.12, walk: got && go > 0.02 && go < 0.98 ? 1 : 0, headDown: lerp(0.15, -0.25, lift), headYaw: got ? 0 : 0.35 });
      const pk = back(clamp((lt - 0.2) / 0.5)); if (got) { const m = mid(0.05, 0.2), st = smooth((lt - tk - 2.3) / 0.5), a = mix3(m, [1.35, 2.96, -2.5], st); use('nuts', a[0], a[1], a[2], 0.85); use('wine', a[0] + lerp(0.5, 0.8, st), a[1], a[2] + 0.02, 0.8); } else { use('nuts', -1.55, y, 0.55, 1.25 * pk); use('wine', -0.35, y, 0.5, 1.1 * pk); }
      const inn = smooth(lt / 2); place(dog, lerp(4.4, 2.2, inn), 1.0, LD + 0.45, 1.2); dog.update(gt, { walk: lt < 1.9 ? 1 : 0, sniff: lt > 1.9 && !got ? 0.8 : 0, headYaw: got ? 0.7 * go : 0, pitch: got ? -0.35 * lift : 0, look: -0.7, lookY: got ? -0.8 : 0, wag: 1, eyes: lt > 3 && lt < s1 ? 'worried' : 'normal' });
      cam0 = [0.1, 3.0, 8.9]; cam1 = [0.1, 3.0, 8.4]; tgt0 = [-0.1, 1.55, 0]; tgt1 = [-0.05, 1.8, 0]; move = got ? 0.5 + 0.5 * smooth((lt - tk) / 2) : 0.5 * smooth(lt / tk); T('7', '坚果和干果', ORANGE);
      C('夏威夷果：没力气、发抖、呕吐', 1.8, 0, RED, 40); C('核桃：油脂高，不算剧毒但别喂', s1 + 0.2, 1, ORANGE, 40); C('发霉的更危险', s1 + 3.4, 2, MINT, 40); C('整颗吞 → 小型犬可能噎住', s1 + 5.8, 3, LAV, 40); break;
    }
    case 'dates': {
      indoors(); use('coffeeTable', -1.1, 0, 0.45, 1.1); const y = 0.91, s1 = b(1); use('dates', -1.75, y, 0.55, 1.35 * back(clamp((lt - 0.15) / 0.5)), 0.2); 
      const eat = smooth((lt - 3.4) / 0.7) * (1 - smooth((lt - 5.4) / 0.6)), reach = smooth((lt - 2.0) / 0.6) * (1 - smooth((lt - 3.2) / 0.4)); place(girl, 0.3, -0.9, -0.12); girl.update(gt, { armLX: -0.95 * reach - 1.95 * eat, armLZ: -0.1 - 0.4 * reach + 0.6 * eat, armRX: 0, happy: lt > 4.0 && lt < 6.3, headDown: 0.12 * reach, headYaw: 0.05, tilt: 0.08 * eat * Math.sin(gt * 7) });
      if (lt > 2.6 && lt < 4.5) { hands(); use('date', HV[0].x + 0.05, HV[0].y + 0.04, HV[0].z + 0.1, 0.9, 0.4); }
      if (lt > s1 - 0.2) use('wine', 0.1, y, 0.75, 1.35 * back(clamp((lt - s1 + 0.1) / 0.4)));
      place(dog, 2.45, 0.85, LD + 0.6, 1.2); dog.update(gt, { sit: 1, headYaw: -0.15, look: -0.7, wag: 0.9, tilt: 0.25 * Math.sin(gt * 1.0), eyes: 'normal' });
      cam0 = [0.05, 2.7, 8.2]; cam1 = [0.15, 2.5, 7.4]; tgt0 = [-0.05, 1.65, 0]; T('7', '人当零食，狗狗别分', ORANGE); L(() => { const [x, y_] = projW(-1.75, y + 0.75, 0.9); pill('红枣夹核桃', x, y_ - 14, 42, '#b8322e', '#fff', lt - 0.7); if (lt > s1) { const [px, py] = projW(0.1, y + 0.65, 0.75); noSign(px, py, 78, lt - s1 - 0.5); } }); C('红枣糖分高 · 核桃油大', 1.9, 0, ORANGE); C('酒也别让它碰', s1 + 0.1, 1, RED); break;
    }
    case 'oops': {
      indoors(); hemi.color.set('#e9eeff'); hemi.intensity = 1.3; sun.color.set('#fbeee6'); sun.intensity = 1.9; use('wrapper', 1.05, 0.05, 0.75, 1.15, 0.3); const s1 = b(1);
      const inn = smooth(lt / 1.9), call = smooth((lt - s1 + 0.9) / 0.6); place(girl, lerp(-4.6, 0.15, inn), -0.6, lerp(1.35, 0.85, smooth((lt - 1.6) / 0.5)));
      girl.update(gt, { walk: lt < 1.8 ? 1 : 0, shock: lt > 1.9 && lt < 3.4, armRX: -2.3 * call, armRZ: 0.1 - 0.12 * call, armLX: lt > 1.9 && lt < 3.6 ? -0.9 : 0, headDown: 0.2 * (1 - call), headYaw: 0.2, talk: call > 0.9 });
      if (call > 0.05) { hands(); const p = use('phone', HV[1].x, HV[1].y + 0.08, HV[1].z + 0.05, 1.15, 0.9); p.rotation.z = -0.2; }
      place(dog, 2.45, 0.7, -0.6, 1.25); dog.update(gt, { sit: 1, earsBack: 0.65, eyes: 'worried', headYaw: 0.35 + 0.25 * Math.sin(gt * 0.9), pitch: 0.2, look: 0.8 * Math.sin(gt * 1.6), wag: 0.3, wagAmp: 0.4, tongue: false }); bubble(dog.root, [0, 2.15, 0], '不是我…', lt - 2.2);
      cam0 = [0.1, 2.8, 8.9]; cam1 = [0.2, 2.5, 7.6]; tgt0 = [0, 1.6, 0]; T('!', '偷吃了？马上联系兽医', RED); C('① 别等症状出来', 2.0, 0, RED, 50); C('有的要好几个小时才出现', 3.8, 1, ORANGE, 44); C('② 马上联系兽医', s1, 2, MINT, 50); break;
    }
    case 'steps': {
      chart(); const s1 = b(1), s2 = b(2); place(dog, 2.95, 0.2, -0.6, 1.45); dog.update(gt, { sit: 1, headYaw: -0.3, look: -0.7, wag: lt > s2 ? 1.5 : 0.5, tilt: 0.15 * Math.sin(gt), eyes: lt > s2 ? 'happy' : 'normal', tongue: lt > s2 });
      if (lt < s1) { const it = [['pack', '吃了什么', 0.75, 1.5], ['scale', '吃了多少', 0.32, 1.1], ['clock', '几点吃的', 0.92, 1.15]]; it.forEach(([id, s, y, sc], i) => { const at = 0.1 + i * 1.35, x = -3.45 + i * 1.85; if (lt < at) return; const k = back(clamp((lt - at) / 0.45)); use('ped' + i, x, 0, 0.1, k); const o = use(id, x, y + 0.04 + (id === 'scale' ? 0 : 0.06 * Math.sin(gt * 2 + i)), 0.1, k * sc, 0.3 * Math.sin(gt * 1.1 + i)); if (id === 'clock') { o.userData.hands[0].rotation.z = -gt * 0.6; o.userData.hands[1].rotation.z = -gt * 4; } L(() => { const [px, py] = projW(x, 2.15, 0.1); pill(s, px, py, 46, [ORANGE, SKY, LAV][i], '#fff', lt - at - 0.2); }); }); if (lt > 4.2) L(() => { const [px, py] = projW(-1.6, 0.14, 1.0); pill('把包装一起带上', px, py, 44, '#fff', INK, lt - 4.3); }); T('!', '跟兽医说清楚', MINT, 0.05); }
      else if (lt < s2) { const u = lt - s1; use('ped1', -1.9, 0, 0.1, 1.25); use('bottle', -1.9, 0.4, 0.1, 1.35 * back(clamp(u / 0.4)), 0.3 * Math.sin(gt)); L(() => { const [px, py] = projW(-1.9, 1.05, 0.7); cross(px, py, 150, u - 0.7); }); L(() => title('!', '别在家自己催吐', u, RED)); L(() => { card('方法不对，反而伤身体', u - 2.0, 0, ORANGE); card('要不要催吐，听兽医的', u - 3.9, 1, MINT); }); }
      else { const u = lt - s2; use('hospital', -1.9, 0, 0, 1.3 * back(clamp(u / 0.5)), 0.25 + 0.08 * Math.sin(gt)); L(() => title('!', '提前查好节假日开门的医院', u, MINT)); }
      cam0 = [-0.05, 2.7, 9.3]; cam1 = [0.1, 2.5, 8.6]; tgt0 = [0, 1.25, 0]; const seg = lt < s1 ? [0, s1] : lt < s2 ? [s1, s2] : [s2, dur]; move = smooth((lt - seg[0]) / (seg[1] - seg[0])); break;
    }
    case 'cabinet': {
      indoors(); room.sofa.visible = false; room.cab.visible = true; room.cab.position.set(-1.7, 0, -1.9); const s1 = b(1);
      const pA = smooth((lt - 4.2) / 0.9), pB = smooth((lt - 5.2) / 0.9), close = smooth((lt - s1 - 0.5) / 0.9); const op = 1 - close; room.doors[0].rotation.y = -2.0 * op; room.doors[1].rotation.y = 2.0 * op;
      // 主人站在桌边, 先展示两样, 再依次放进柜子
      const put = lt < 5.1 ? pA : pB; place(girl, lerp(0.2, -0.85, smooth((lt - 3.3) / 0.9)), -0.35, lerp(0.2, Math.PI + 0.45, smooth((lt - 3.3) / 0.8)) * 1 + (lt > s1 + 1.4 ? lerp(0, Math.PI - 0.35, smooth((lt - s1 - 1.4) / 0.7)) : 0));
      const upA = lt < 3.6 ? 0 : lt < s1 + 1.4 ? 1 : 0; const arm = lt < 3.6 ? -1.0 : lt < s1 + 1.4 ? lerp(-1.4, -2.15, Math.max(put, close)) : 0; girl.update(gt, { armLX: arm, armRX: arm, armLZ: lt < 3.6 ? -0.38 : -0.1, armRZ: lt < 3.6 ? 0.38 : 0.1, walk: lt > 3.3 && lt < 4.2 ? 1 : 0, happy: lt > s1 + 2, headDown: lt > 3.6 && lt < s1 + 1.4 ? -0.2 : 0.05, headYaw: lt < 3.3 ? 0.1 : 0, wave: false });
      const sh = [-2.3, 1.86, -1.85], sh2 = [-1.15, 1.86, -1.7]; hands(); const fz = Math.cos(girl.root.rotation.y), fx = Math.sin(girl.root.rotation.y);
      const hA = [HV[0].x + fx * 0.2, HV[0].y + 0.05, HV[0].z + fz * 0.2], hB = [HV[1].x + fx * 0.25, HV[1].y + 0.03, HV[1].z + fz * 0.25];
      use('castle', ...mix3(hA, sh, pA), lerp(0.56, 0.75, pA), girl.root.rotation.y * (lt < 3.3 ? 1 : 0)); use('dates', ...mix3(hB, sh2, pB), lerp(0.62, 0.75, pB));
      place(dog, 2.35, 0.7, LD + 0.5, 1.25); dog.update(gt, { sit: 1, headYaw: lerp(0.0, -0.1, pA), pitch: -0.38, look: -0.7, lookY: -0.8, wag: 0.9, tilt: 0.15 * Math.sin(gt * 1.2), eyes: lt > s1 + 2 ? 'worried' : 'normal' }); bubble(dog.root, [0, 2.2, 0], '够不着…', lt - s1 - 2.0);
      cam0 = [0.15, 3.0, 9.0]; cam1 = [0.05, 2.9, 8.4]; tgt0 = [0, 1.75, 0]; T(null, '给人吃的年货，放高处', PINK, 0.4); C('橱窗有售同款', 4.4, 0, ORANGE); C('别让狗狗够着', s1 + 0.4, 1, MINT); break;
    }
    case 'end': {
      indoors(); room.sofa.visible = false; const s1 = b(1); scarfG.visible = true; bandanaM.visible = false;
      const give = smooth((lt - 0.8) / 0.9), ate = lt > 2.9; place(girl, -0.35, -0.1, 0.95); girl.update(gt, { armRX: ate ? lerp(-0.95, 0, smooth((lt - 3) / 0.6)) : -0.95 * give, armRZ: 0.02, happy: lt > 1.2, wave: lt > s1 + 0.6, headDown: lt < s1 ? 0.2 : 0, headYaw: lt < s1 ? 0.1 : -0.75 });
      if (!ate) { hands(); const p = use('biscuit', HV[1].x + 0.27, HV[1].y - 0.03, HV[1].z + 0.12, 0.95, 0.2); p.rotation.z = -0.2; }
      const face = smooth((lt - s1 + 0.3) / 0.7); place(dog, 2.2, 0.65, lerp(LD + 0.35, -0.12, face), 1.3); dog.update(gt, { headYaw: lerp(0.0, -0.05, face), pitch: -0.05 + (ate && lt < s1 ? 0.1 * Math.sin(gt * 16) : 0), wag: 2.0, eyes: ate && (lt < s1 || lt % 2.4 < 1.5) ? 'happy' : 'normal', hop: ate && lt < s1 + 0.4 ? 0.35 : 0, look: ate ? 0 : -0.7 });
      hearts.forEach((h, i) => { if (!ate) return; h.visible = true; const u = ((lt - 2.9) * 0.32 + i / 14) % 1; if ((lt - 2.9) * 0.32 + i / 14 < 0.2 && lt < 4) { h.visible = false; return; } h.position.set(2.0 + Math.sin(i * 2.1) * 1.4, 1.0 + u * 2.6, 0.7 + Math.cos(i * 3) * 0.6); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      cam0 = [0.2, 2.6, 8.4]; cam1 = [0.3, 2.3, 7.7]; tgt0 = [0.15, 1.65, 0]; tgt1 = [0.1, 1.6, 0]; move = smooth(lt / (dur - 1)); L(() => { if (lt < s1) title(null, '给它准备狗狗专用零食', lt - 0.3, PINK); else title(null, '过节快乐，毛孩子也平安', lt - s1, PINK); });
      L(() => { const u = lt - s1 - 0.3; if (u < 0) return; card('转给身边养狗的朋友', u, 0, PINK, 46); card('关注我，一起读懂狗狗', u - 1.2, 1, LAV, 46); }); break;
    }
    case 'cover': {
      indoors(); room.sofa.visible = false; use('diningTable', -1.2, 0, -0.3); const y = 1.09; use('chicken', -0.6, y, -0.1, 1.25, 0.3); use('dumplings', -2.0, y, 0.1, 1.1); use('fruit', 0.6, y, -0.4, 0.9); use('castle', -2.9, y, -0.5, 0.9, 0.3); use('nuts', -3.1, y, 0.35, 0.7); steam(-0.6, y + 0.9, 0, gt);
      place(dog, 2.2, 1.2, -0.45, 1.75); dog.update(gt, { sit: 0.6, pitch: 0.12, headYaw: -0.2, look: -0.9, lookY: 0.1, eyes: 'wide', wag: 1, perk: 0.3 }); drool.visible = true; drool.scale.setScalar(0.55); drool.position.y = -0.04;
      cam0 = [0.25, 2.9, 8.6]; tgt0 = [0.2, 1.95, 0]; L(() => { txt('过节这7样', 90, 170, 180, '#ffe14a', '#4d2238', 40, 'left'); txt('别给狗狗吃！', 90, 375, 180, '#ffffff', '#c81f3c', 44, 'left'); }); break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}
function drawShot(i, gt, sh = SHOTS[i]) {
  const dur = sh.t1 - sh.t0, lt = gt - sh.t0; labels = [];
  const r = setup(sh.name, lt, dur, gt, sh.beats);
  const pos = new THREE.Vector3(...r.camPos), tg = new THREE.Vector3(...r.camTgt);
  if (girl.root.visible) { pos.y += 0.3; tg.y += 0.3; pos.sub(tg).multiplyScalar(1.05).add(tg); }
  pos.lerp(tg, 0.07 * (1 - back(clamp(lt / 0.55))) * -1);   // 切镜头时轻轻冲一下再回弹
  const amp = pos.distanceTo(tg) * 0.004; pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(tg); camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0); labels.forEach(f => f());
}
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  drawShot(i, gt); const lt = gt - SHOTS[i].t0;
  if (lt < 0.22) { ctx.fillStyle = `rgba(255,250,240,${(i ? 0.6 : 1) * (1 - lt / 0.22)})`; ctx.fillRect(0, 0, W, H); }
  txt('动画演绎，仅供科普参考', W - 30, 36, 26, 'rgba(255,255,255,0.95)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt > TL.dur - 1.0) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.0) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = () => { drawShot(0, 3.0, { name: 'cover', t0: 0, t1: 6, beats: [0] }); return out.toDataURL('image/jpeg', 0.96); };
window.READY = true;
