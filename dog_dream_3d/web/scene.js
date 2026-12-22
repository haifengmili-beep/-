// 横屏 3D《狗狗睡觉蹬腿，是在做梦吗？》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, rng, std, mesh, box, heartTex, makeSparkles, rbox } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeDogFor, makeCatFor } from './pets.js';
import { make, sph, bx, cyl, G, glow, makeRabbit, makeMouse, makeBed, MAZE, PATH, pathAt, cellPos } from './props.js';
import { makeRoom, makeMeadow } from './room.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.01 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';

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
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); return { c, g, grab(src) { g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.drawImage(src, 0, 0); } }; };
const LA = layer(), LB = layer(), LD_ = layer(), LF = layer();

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 场景: 夜里客厅 / 梦境草地 / 图表台 / 俯视示意台
const room = makeRoom(); scene.add(room.g);
const meadow = makeMeadow(); scene.add(meadow.g);
const stageG = new THREE.Group(); scene.add(stageG);
{
  const fl = mesh(new THREE.CircleGeometry(60, 48), std('#fbe6d2'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.2; stageG.add(fl);
  const st_ = mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.2, 64), std('#fff4e6'), false, true); st_.position.y = -0.1; stageG.add(st_);
  const rim = mesh(new THREE.TorusGeometry(6.3, 0.07, 8, 80), glow('#d7c6f6', 0.25)); rim.rotation.x = Math.PI / 2; stageG.add(rim);
  const r = rng(12);
  for (let i = 0; i < 20; i++) { const a = Math.PI + r() * Math.PI, d = 9 + r() * 6, s = 0.5 + r() * 0.7; const b = box(s, 0.5 + r() * 1.5, s, ['#ffd3dc', '#fff0b8', '#c9e2f8', '#d7c6f6', '#c8f0de'][i % 5], 0.1); b.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d); b.rotation.y = r() * 3; stageG.add(b); }
}
const topG = new THREE.Group(); scene.add(topG);   // 从正上方看狗窝: 狗窝立在镜头前
{
  const bk = mesh(new THREE.PlaneGeometry(60, 40), std('#c4b2f6'), false, true); bk.position.z = -1.75; topG.add(bk);
  const b = makeBed('#a7abc0', '#f4effa'); b.rotation.x = Math.PI / 2; b.scale.setScalar(1.3); b.position.set(1.75, 1.6, -1.25); topG.add(b);
  const r = rng(8); for (let i = 0; i < 26; i++) { const s = sph(0.05 + r() * 0.07, glow(i % 2 ? '#ffffff' : '#e8dcff', 0.4), -9 + r() * 18, -3 + r() * 9, -1.7, 1, 1, 0.3); s.castShadow = false; topG.add(s); }
}
const FX = {};
const mk = (id, o) => { o.visible = false; scene.add(o); FX[id] = o; return o; };
for (const k of ['maze', 'ball', 'phone', 'table', 'hospital', 'calendar', 'siren', 'clock', 'stairs', 'cushion', 'amp']) mk(k, make[k]());
mk('bed2', makeBed('#e8b7c8', '#fff3ee')); mk('bedS', makeBed());
const use = (id, x, y, z, s = 1, ry = 0) => { const o = FX[id]; o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
// 时间条 (同一比例尺: 7 小时 = 4.9 个单位, 45 分钟 = 0.525)
const U = 0.7, barH = mk('barH', bx(7 * U, 0.46, 0.8, '#5b9be6', 0, 0, 0, 0.16)), barD = []; for (let i = 0; i < 5; i++) barD.push(mk('barD' + i, bx(0.75 * U, 0.3, 0.8, '#ff9a4a', 0, 0, 0, 0.12)));
[barH, ...barD].forEach(o => { o.castShadow = false; });
// 小毯子: 奶白 + 薰衣草格纹, 搭在侧躺的小狗身上
const blanketG = mk('blanketG', new THREE.Group()); { const m = std('#ffffff', { map: patTex('plaid', '#c9b3ee', ['#a98fdc', '#ffffff']) }); const b = mesh(rbox(1.75, 0.98, 1.35, 0.24), m); b.position.y = 0.5; blanketG.add(b); const f = mesh(rbox(1.72, 0.12, 0.6, 0.05), m); f.position.set(0, 0.36, 0.86); f.rotation.x = 0.5; blanketG.add(f); }

// ------------------------------------------------------------------ 角色: 造型 D
const dog = makeDogFor('D'), mini = makeDogFor('D'), pup = makeDogFor('PUP'), old = makeDogFor('OLD'), xdog = makeDogFor('D');
const girl = makeGirl('D'), cat = makeCatFor('D'), rabbit = makeRabbit(), mouse = makeMouse(), mouse2 = makeMouse('#a9a6b8', '#ffb9c8');
const CAST = [dog, mini, pup, old, xdog, girl, cat, rabbit, mouse, mouse2]; CAST.forEach(c => scene.add(c.root));
// 胡须 (只在特写里出现)
const whisk = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = G(cyl(0.003, 0.006, 0.25, std('#b8927a'), 0, 0.125, 0, 6)); w.position.set(s * 0.19, 0.08 + i * 0.045, 0.6); w.userData = { s, i }; dog.raw.headPiv.add(w); whisk.push(w); }
const NOSE = new THREE.Object3D(); NOSE.position.set(0, 0.22, 0.7); dog.raw.headPiv.add(NOSE);
// 头上的小电极
const elec = new THREE.Group(); dog.raw.headPiv.add(elec);
const EC = ['#ff6b81', '#ffd34d', '#4fc08d', '#5b9be6']; const ePts = [[-0.3, 0.68, 0.36], [0.3, 0.68, 0.36], [0, 0.69, 0.42], [0, 0.69, -0.08]]; ePts.forEach(([x, y, z], i) => elec.add(cyl(0.075, 0.085, 0.05, '#ffffff', x, y, z), cyl(0.045, 0.045, 0.07, glow(EC[i], 0.4), x, y + 0.01, z)));
const wires = ePts.map((_, i) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), std(EC[i])); m.frustumCulled = false; scene.add(m); return m; });
// 半透明示意狗: 大脑 + 开关 + 脊柱 + 腿边小闸门 + 信号
const glass = (c, o) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.3, depthWrite: false });
const over = m => { m.transparent = true; m.depthTest = false; m.depthWrite = false; return m; };
const X = {}; {
  const R = xdog.raw, bp = R.bodyPivot; const gz = (m, c, o) => { m.material = glass(c, o); m.castShadow = false; m.renderOrder = 3; };
  gz(R.body, '#a9d8ff', 0.5); gz(R.head, '#bfe2ff', 0.5); R.belly.visible = false; R.legs.forEach(l => { gz(l.children[0], '#a9d8ff', 0.6); gz(l.children[1], '#ffffff', 0.7); });
  const add = (o, par = bp) => { o.traverse(m => { if (m.isMesh) { m.renderOrder = 6; m.castShadow = false; } }); par.add(o); return o; };
  const bm = over(glow('#ff8fb4', 0.35)); X.brainM = bm; X.brain = add(G(sph(0.2, bm, 0, 0.05, 0.08, 0.8, 0.85, 1), sph(0.17, bm, 0, 0.06, -0.12, 0.8, 0.85, 1), sph(0.12, bm, 0, -0.1, -0.12, 0.8, 0.8, 1)), R.headPiv); X.brain.position.set(0.1, 0.4, 0.02);
  const sm = over(std('#ffffff')); X.spine = []; for (let i = 0; i < 11; i++) { const u = i / 10; X.spine.push(add(bx(0.09, 0.075, 0.07, sm, 0.12, lerp(1.0, 0.86, u), lerp(0.14, -0.72, u), 0.02))); }
  X.gates = [0.08, -0.66].map(z => { const m = over(glow('#8fd0ff', 0.5)); m.opacity = 0.85; const g = add(G(bx(0.3, 0.07, 0.34, m, 0, 0, 0, 0.03), bx(0.3, 0.2, 0.05, m, 0, 0.03, 0.19, 0.02), bx(0.3, 0.2, 0.05, m, 0, 0.03, -0.19, 0.02))); g.position.set(0.24, 0.5, z); g.userData.m = m; return g; });
  X.sw = add(G(bx(0.1, 0.36, 0.24, over(std('#ffffff')), 0, 0, 0, 0.05))); X.swM = over(glow('#4aa8ff', 0.2)); X.knob = bx(0.12, 0.15, 0.17, X.swM, 0.02, -0.08, 0, 0.04); add(X.knob, X.sw); X.sw.position.set(0.15, 1.5, -0.5);
  X.dots = []; for (let i = 0; i < 16; i++) X.dots.push(add(sph(0.045, over(glow('#2f8dff', 1)))));
  X.sparks = []; for (let i = 0; i < 6; i++) X.sparks.push(add(sph(0.05, over(glow('#ffb400', 1.4)))));
}
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.8, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ffd9a0', 1.0, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
const ease = x => 1 - (1 - clamp(x)) ** 3;
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  ctx.globalAlpha = ease(age / 0.4); ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg); ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function title(s, age, accent = PINK) {
  if (age < 0) return;
  const k = back(clamp(age / 0.5)), y = 128 + 3 * Math.sin(age * 2.2);
  ctx.save(); ctx.translate(80, y); ctx.scale(k, k); txt(s, 0, 2, 84, '#ffffff', INK, 18, 'left');
  const w = ctx.measureText(s).width; ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(0, 58, w * ease((age - 0.3) / 0.5), 11, 5); ctx.fill(); ctx.restore();
}
function card(s, age, slot, accent = PINK, size = 46) {
  if (age < 0) return;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 76, hh = size * 0.9, k = ease(age / 0.4), x = 80 - 40 * (1 - k), y = 272 + slot * 102 + 2.5 * Math.sin(age * 2 + slot);
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y - hh, w, hh * 2, 18); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y - hh, 14, hh * 2, [18, 0, 0, 18]); ctx.fill(); txt(s, x + 42, y + 2, size, INK, null, 0, 'left'); ctx.globalAlpha = 1;
}
function drawCaption(gt) {   // 大号字幕: 黄字深描边, *重点词* 换亮粉色
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const parts = c.zh.split('*'), plain = parts.join('');
  let fs = 82; ctx.font = `${fs}px ${FONT}`; while (fs > 60 && ctx.measureText(plain).width > 1720) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const w = ctx.measureText(plain).width, k = 0.86 + 0.14 * back(clamp((gt - c.t0) / 0.22));
  ctx.save(); ctx.translate(W / 2, 926); ctx.scale(k, k);
  let x = -w / 2; txt(plain, x, 0, fs, '#4d2238', '#4d2238', 20, 'left');
  parts.forEach((p, i) => { ctx.font = `${fs}px ${FONT}`; txt(p, x, 0, fs, i % 2 ? '#ff9ec0' : '#ffe14a', null, 0, 'left'); x += ctx.measureText(p).width; });
  ctx.restore(); txt(c.en, W / 2, 1016, 38, '#ffffff', INK, 9);
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);
const bubble = (o, off, s, age, bg = '#ffffff', fg = INK, size = 46) => L(() => { if (age < 0) return; const [x, y] = proj(o, off); pill(s, x, y + 4 * Math.sin(age * 3), size, bg, fg, age); });
function zzz(o, off, gt, a = 1) { L(() => { const [x, y] = proj(o, off); for (let i = 0; i < 3; i++) { const u = (gt * 0.32 + i / 3) % 1; ctx.globalAlpha = a * Math.sin(Math.PI * u); txt('Z', x + 30 + 90 * u + 12 * Math.sin(gt * 2 + i), y - 150 * u, 38 + 36 * u, '#ffffff', '#6a57b0', 9); } ctx.globalAlpha = 1; }); }
// 云朵形状 (梦泡)
function cloudPath(cx, cy, rx, ry, t = 0) { ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.86, ry * 0.8, 0, 0, 7); const n = 11; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + 0.2, q = 0.34 + 0.05 * Math.sin(i * 2.7 + t * 1.6); const x = cx + Math.cos(a) * rx * 0.72, y = cy + Math.sin(a) * ry * 0.66; ctx.moveTo(x + ry * q, y); ctx.ellipse(x, y, ry * q * 1.15, ry * q, 0, 0, 7); } }
function dreamCloud(cx, cy, rx, ry, k, t, img, head, fill = null) {   // img: 整幅梦境画面 (cover 裁切)
  if (k <= 0) return; const s = back(clamp(k)); cy += 6 * Math.sin(t * 1.4);
  if (head) for (let i = 0; i < 3; i++) { const u = (i + 0.6) / 3.6, q = ease((k - 0) * 3 - i * 0.6); ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.arc(lerp(head[0], cx + (head[0] - cx) * 0.45, u), lerp(head[1], cy + ry * 0.8, u) + 4 * Math.sin(t * 2 + i), (12 + 11 * i) * q, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.97)'; cloudPath(cx, cy, (rx + 20) * s, (ry + 20) * s, t); ctx.fill();
  ctx.save(); cloudPath(cx, cy, rx * s, ry * s, t); ctx.clip(); if (fill) { ctx.fillStyle = fill; ctx.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8); } if (typeof img === 'function') img(cx, cy, s); else if (img) { const sc = Math.max(2.3 * rx / W, 2.3 * ry / H); ctx.drawImage(img, cx - W * sc / 2, cy - H * sc / 2, W * sc, H * sc); } ctx.restore();
}
function halo() { const g = ctx.createRadialGradient(W / 2, H / 2, 560, W / 2, H / 2, 1130); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,253,240,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0.95)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function panel(x, y, w, h, age, bg = 'rgba(255,255,255,0.95)', r = 28) { const k = ease(age / 0.5); ctx.globalAlpha = k; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y + 24 * (1 - k), w, h, r); ctx.fill(); return k; }

// ------------------------------------------------------------------ 对比卡的小图标 (只用图标, 不画真的抽搐)
const line = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const ICON = {
  dog(t) { const F = '#e9b97e'; rr(-22, -20, 62, 36, 16, F); [[-10, 0], [2, 1], [26, 2], [36, 3]].forEach(([x, i]) => line([[x, 12], [x - 6 + 7 * Math.sin(t * 9 + i * 1.6), 34]], F, 10)); rr(-52, -30, 42, 38, 12, F); rr(-60, -10, 22, 16, 7, '#fff6ea'); rr(-22, -30, 12, 28, 6, '#c98f58'); line([[-43, -14], [-38, -11], [-33, -14]], INK, 4); line([[40, -8], [52, -20 + 4 * Math.sin(t * 4)]], F, 9); },
  timer(t) { rr(-8, -50, 16, 14, 4, MINT); dot(0, 4, 40, MINT); dot(0, 4, 31, '#fff'); ctx.fillStyle = '#bfe8d6'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.arc(0, 4, 29, -Math.PI / 2, Math.PI / 2); ctx.fill(); const a = -Math.PI / 2 + Math.PI * ((t * 0.35) % 1); line([[0, 4], [24 * Math.cos(a), 4 + 24 * Math.sin(a)]], RED, 6); },
  ear(t) { const k = 0.5 + 0.5 * Math.sin(t * 3); ctx.save(); ctx.translate(-14, 30); ctx.rotate(-0.25 + 0.2 * k); ctx.fillStyle = '#c98f58'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-22, -52, 4, -68); ctx.quadraticCurveTo(26, -40, 22, 0); ctx.fill(); ctx.fillStyle = '#f7b0a0'; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(-10, -38, 3, -50); ctx.quadraticCurveTo(14, -30, 10, -4); ctx.fill(); ctx.restore(); for (let i = 0; i < 3; i++) { ctx.globalAlpha *= 1; ctx.strokeStyle = MINT; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(54, -12, 14 + i * 11, Math.PI - 0.7, Math.PI + 0.7); if (i <= (t * 3) % 4) ctx.stroke(); } },
  leg() { const F = '#e9b97e'; rr(-46, -42, 92, 34, 14, F); for (const x of [-30, -10, 14, 34]) { line([[x, -16], [x, 34]], F, 13); rr(x - 9, 30, 20, 12, 5, '#fff6ea'); } line([[-58, 0], [-58, 26]], RED, 6); line([[58, 0], [58, 26]], RED, 6); },
  alarm(t) { const s = Math.sin(t * 30) * 0.1; ctx.save(); ctx.rotate(s); dot(-24, -32, 13, ORANGE); dot(24, -32, 13, ORANGE); dot(0, 4, 37, ORANGE); dot(0, 4, 28, '#fff'); line([[0, -14], [0, 5], [13, 11]], INK, 6); ctx.restore(); line([[-42, -36], [42, 44]], '#fff', 18); line([[-42, -36], [42, 44]], RED, 10); },
  drop(t) { const y = 6 * Math.sin(t * 4); for (const [x, s, o] of [[-14, 1, 0], [26, 0.62, 12]]) { ctx.save(); ctx.translate(x, y + o); ctx.scale(s, s); ctx.fillStyle = '#58aef0'; ctx.beginPath(); ctx.moveTo(0, -44); ctx.bezierCurveTo(8, -20, 30, -4, 30, 14); ctx.arc(0, 14, 30, 0, Math.PI); ctx.bezierCurveTo(-30, -4, -8, -20, 0, -44); ctx.fill(); dot(-10, 16, 7, '#fff'); ctx.restore(); } },
  paper(t) { rr(-44, -30, 76, 60, 28, '#ffffff'); ctx.strokeStyle = '#c9b8a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-44, -30, 76, 60, 28); ctx.stroke(); dot(-6, 0, 12, '#c9b8a8'); rr(10, 0, 42, 40, 4, '#ffffff'); ctx.strokeRect(12, 0, 38, 38 + 3 * Math.sin(t * 3)); },
};
function row(x, y, w, icon, s, age, t, c, big = false) { if (age < 0) return; const k = back(clamp(age / 0.4)); ctx.save(); ctx.globalAlpha = clamp(age / 0.2); ctx.translate(x, y); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(0, -62, w, 124, 26); ctx.fill(); if (big) { ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.stroke(); } ctx.save(); ctx.translate(92, 0); ctx.scale(k, k); ICON[icon](t); ctx.restore(); txt(s, 184, 3, big ? 60 : 50, big ? c : INK, null, 0, 'left'); ctx.restore(); }

// ------------------------------------------------------------------ 摆位工具
const LD = -Math.PI / 2;   // 朝左
const place = (c, x, z, yaw, sc = 1, y = 0) => { c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0); c.root.scale.setScalar(sc); };
const HV = [new THREE.Vector3(), new THREE.Vector3()];
const hands = () => { girl.root.updateMatrixWorld(true); girl.hand(0, HV[0]); girl.hand(1, HV[1]); return HV; };
const legsOf = r => r.root.children.filter(c => Math.abs(c.position.y - 1.3) < 1e-3 && Math.abs(Math.abs(c.position.x) - 0.17) < 1e-3);
const gLegs = legsOf(girl);
const kneel = (k = 1) => { girl.root.position.y -= 1.14 * k * girl.root.scale.x; gLegs.forEach((l, i) => { l.rotation.x = 1.5 * k; l.rotation.z = (i ? 1 : -1) * 0.1 * k; }); };
// 梦里蹬腿的节奏: 一阵一阵的
const burst = (t, hz = 0.42) => smooth((Math.sin(t * hz * 6.283) - 0.05) * 2.2);
const twitch = (t, i) => Math.max(0, Math.sin(t * 7.3 + i * 1.9)) ** 6;
// 侧躺在狗窝里睡觉 (头朝左, 腿朝镜头). o: kick 0..1, wake 0..1, rem, breath
function sideSleep(d, x, y, z, sc, gt, o = {}) {
  const w = o.wake || 0, kick = o.kick || 0; place(d, x, z, LD + (o.yaw ?? 0.12), sc, y);
  d.update(gt, { wag: 0.25 + w * 0.8, eyes: w > 0.55 ? (o.eyes || 'normal') : (o.rem ? 'rem' : 'sleep'), rem: (o.rem || 0) * Math.sin(gt * 6.3) * (0.6 + 0.4 * Math.sin(gt * 2.1)), tongue: false, pitch: lerp(0.95, 0.3, w) + 0.03 * kick * Math.sin(gt * 15), headYaw: lerp(-0.12, 0.55, w), tilt: lerp(-0.35, -1.0, w), look: 0.3, wagAmp: 0.4 });
  const R = d.raw, bp = R.bodyPivot; bp.rotation.set(0, 0, Math.PI / 2 - 0.12); bp.position.set(0.66, 0.4 + 0.015 * Math.sin(gt * 5) * kick, 0.1);
  const br = Math.sin(gt * (o.breathHz || 1.7)) * (o.breath ?? 1); R.body.scale.set(1 + 0.055 * br, 1 + 0.02 * br, 1);
  R.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -0.32 : 0.3) + kick * (i % 2 ? 0.55 : 0.45) * Math.sin(gt * 15 + i * 1.7) + 0.12 * (1 - w) * twitch(gt, i); });
}
// 梦里追跑: 小狗在画面右侧原地跑, 草地向右滚动
function dreamBase(gt, s) { meadow.g.visible = true; meadow.update(gt, s); setSky('#4fa3f0', '#d2efff'); hemi.intensity = 1.9; hemi.color.set('#ffffff'); hemi.groundColor.set('#b9e08a'); sun.intensity = 2.7; sun.color.set('#fff3cf'); sun.position.set(5, 10, 7); }

// ------------------------------------------------------------------ 每个镜头 (狗在右, 花字和示意图在左)
function setup(name, lt, dur, gt, B, K) {
  room.g.visible = stageG.visible = topG.visible = meadow.g.visible = false; room.bed.visible = true; room.bed.position.set(1.7, 0, 0.5); room.bulb.intensity = 0;
  for (const k in FX) FX[k].visible = false; wires.forEach(w => w.visible = false); elec.visible = false; whisk.forEach(w => w.visible = false);
  for (const c of CAST) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  for (const d of [dog, mini, pup, old]) d.raw.body.scale.set(1, 1, 1); hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.45; hemi.color.set('#fff4ea'); hemi.groundColor.set('#d9a58c'); sun.intensity = 2.2; sun.color.set('#ffeccf'); sun.position.set(4, 9, 7); camera.fov = 32;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(lt / dur);
  const k = i => K[i] ?? 1e9, b = i => B[i] ?? 1e9;
  const night = (on = 1, cool = 0) => { room.g.visible = true; room.update(gt, on); setSky('#1d2a6b', '#3d4fa6'); hemi.intensity = lerp(1.0, 1.2, on); hemi.color.set(on > 0.5 ? (cool ? '#dfe2ff' : '#fff0e6') : '#b9c4ff'); hemi.groundColor.set('#c79aa8'); sun.intensity = lerp(0.8, 1.75, on); sun.color.set(on > 0.5 ? (cool ? '#e4e4ff' : '#ffe6c8') : '#b4c2ff'); sun.position.set(-2.5, 7, 9); };
  const chart = () => { stageG.visible = true; setSky('#d9ccf6', '#fff3e6'); };
  const T = (s, c, d = 0.25) => L(() => title(s, lt - d, c));
  const C = (s, at, slot, col, size) => L(() => card(s, lt - at, slot, col, size));
  const BX = 1.7, BZ = 0.5, SX = 1.62;   // 主狗窝位置, 侧躺时小狗的 x
  switch (name) {
    case 'sleep': {
      night(); const kick = smooth((lt - k(1) + 0.15) / 0.3) * (0.55 + 0.45 * burst(gt, 0.8)); sideSleep(dog, SX, 0.2, BZ - 0.1, 1.2, gt, { kick, rem: lt > k(3) - 0.2 ? 1 : 0 });
      zzz(dog.raw.headPiv, [0.3, 0.7, 0.3], gt); bubble(dog.root, [0.6, 1.25, 1.45], '哼哼~ 呜~', lt - k(2) - 0.1);
      cam0 = [0.0, 4.1, 9.6]; cam1 = [0.85, 3.5, 6.3]; tgt0 = [0.1, 1.55, -0.3]; tgt1 = [0.75, 0.62, 0.2]; L(() => title('狗狗睡觉蹬腿，是在做梦吗？', lt - 0.35, PINK)); break;
    }
    case 'rabbitLoop': case 'rabbit': {
      const s = gt * 6; dreamBase(gt, s); const sh = name === 'rabbit' ? smooth((lt - 1.4) / 1.4) : 0; place(rabbit, -2.0 + 1.15 * sh + (0.5 - 0.35 * sh) * Math.sin(gt * 0.9), 0.35, LD + 0.6, 1.25); rabbit.update(gt);
      place(dog, 1.75 + 0.55 * sh + (0.25 - 0.1 * sh) * Math.sin(gt * 0.9 + 1), 0.2, LD + 0.32, 1.3); dog.update(gt, { run: 1, wag: 1.6, eyes: 'wide', look: -0.6, headYaw: 0.28, pitch: -0.05, tilt: 0.05, earsBack: 0.15 });
      cam0 = [0.2, 2.3, 9.4]; cam1 = [0.0, 2.0, 8.4]; tgt0 = [0.1, 1.55, 0]; tgt1 = [0, 1.45, 0];
      if (name === 'rabbit') { L(halo); T('梦里在追兔子？', MINT, 0.5); C('狗狗会不会做梦', k(2), 0, SKY); C('蹬腿什么时候没事', k(3), 1, MINT); C('什么时候要看兽医', k(4), 2, RED); } break;
    }
    case 'eeg': {
      chart(); use('cushion', 1.9, 0, 0.2, 1.25); place(dog, 1.9, 0.35, -0.42, 1.4, 0.36); dog.update(gt, { lie: 1, eyes: 'sleep', pitch: 0.02, headYaw: 0.05, tilt: 0.05, tongue: false, wag: 0.3 }); elec.visible = true; dog.root.updateMatrixWorld(true);
      const bx0 = new THREE.Vector3(4.15, 1.2, -1.3); wires.forEach((w, i) => { w.visible = true; const p = dog.raw.headPiv.localToWorld(new THREE.Vector3(ePts[i][0], ePts[i][1] + 0.05, ePts[i][2])), e = bx0.clone().add(new THREE.Vector3(0, i * 0.12, 0)); const m = p.clone().lerp(e, 0.45); m.y += 0.95 + 0.05 * Math.sin(gt * 1.5 + i); w.geometry.dispose(); use('amp', 4.2, 0, -1.3); w.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, p.clone().add(new THREE.Vector3(0, 0.25, 0)), m, e]), 28, 0.022, 6); });
      zzz(dog.raw.headPiv, [0.1, 1.2, 0.2], gt, lt > k(1) ? 0.7 : 1);
      cam0 = [0.15, 2.7, 8.8]; cam1 = [0.35, 2.5, 7.8]; tgt0 = [0.1, 1.35, 0]; tgt1 = [0.25, 1.3, 0]; T('匈牙利研究：给家养狗测脑电', SKY);
      L(() => { const a = lt - k(1) + 0.3; if (a < 0) return; const x = 80, y = 250, w = 800, h = 470; panel(x, y, w, h, a, '#2f2a55'); ctx.save(); ctx.beginPath(); ctx.roundRect(x + 18, y + 18, w - 36, h - 36, 18); ctx.clip(); ctx.fillStyle = '#3b3570'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; for (let i = 1; i < 14; i++) { ctx.beginPath(); ctx.moveTo(x + i * 60, y); ctx.lineTo(x + i * 60, y + h); ctx.stroke(); }
        EC.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath(); for (let q = 0; q <= 250; q++) { const u = q / 250, tt = gt * 1.4 - (1 - u) * 5; if (u > a / 1.0) break; const yy = y + 82 + i * 102 + 17 * Math.sin(tt * (5 + i) + i) + 11 * Math.sin(tt * (11.3 - i) + 2 * i) + 6 * Math.sin(tt * 23 + i * 3); q ? ctx.lineTo(x + 26 + u * (w - 52), yy) : ctx.moveTo(x + 26, yy); } ctx.stroke(); }); ctx.restore(); pill('脑电波（示意）', x + w - 150, y + h + 4, 34, '#fff', INK, a); ctx.globalAlpha = 1; }); break;
    }
    case 'stairs': {
      chart(); use('stairs', 0, 0, -0.1, 1); const s1 = smooth((lt - k(2) + 0.15) / 0.55), s2 = smooth((lt - k(3) + 0.15) / 0.55), u = s1 + s2; const hopY = 0.35 * (Math.sin(Math.PI * s1) + Math.sin(Math.PI * s2));
      place(mini, lerp(-4.0, -3.15, smooth(lt / 1.0)) * (u > 0 ? 0 : 1) + (u > 0 ? -3.15 + 1.6 * u : 0), 0.15, Math.PI / 2 - 0.55, 0.62, 1.75 - 0.55 * u + hopY); mini.update(gt, { walk: lt < 1 || (s1 > 0 && s1 < 1) || (s2 > 0 && s2 < 1) ? 1 : 0, lie: lt > 1.2 && u % 1 === 0 ? 1 : 0, eyes: lt > 1.2 ? (u >= 2 ? 'rem' : 'sleep') : 'normal', rem: Math.sin(gt * 6), tongue: false, headYaw: 0, pitch: 0 });
      if (lt > 1.2) zzz(mini.raw.headPiv, [0, 0.8, 0.1], gt, 0.9);
      ['浅睡', '深睡', '快速眼动'].forEach((s, i) => L(() => { const [x, y] = projW(-3.15 + i * 1.6, (1.75 - i * 0.55) * 0.5 - 0.02, 0.95); pill(s, x, y, i === 2 ? 46 : 52, '#ffffff', [SKY, '#2f5fc0', LAV][i], lt - k(i + 1) + 0.1); }));
      place(dog, 3.15, 0.3, -0.62, 1.35); dog.update(gt, { sit: 1, headYaw: -0.3, look: -0.8, lookY: 0.1 * u, tilt: 0.25 * Math.sin(gt * 1.1), wag: 0.9 });
      cam0 = [-0.1, 2.9, 9.3]; cam1 = [0, 2.7, 8.6]; tgt0 = [-0.1, 1.25, 0]; T('狗狗也分睡眠阶段', LAV); break;
    }
    case 'bars': {
      chart(); const grow = smooth((lt - k(1) + 0.1) / 1.6), x0 = -4.35, y1 = 2.15, y2 = 0.5; if (grow > 0) { const h = use('barH', x0 + 3.5 * U * grow, y1, 0, 1); h.scale.x = Math.max(grow, 0.01); }
      const gk = back(clamp((lt - k(1)) / 0.5)); if (lt > k(1)) { place(girl, x0 + 1.75, 0.1, 0, 0.46 * gk, 0); girl.update(gt, { sleep: true, keepPos: true, s: 0.46 * gk, headYaw: 0, armLX: 0, armRX: -0.5 }); girl.root.rotation.z = Math.PI / 2; girl.root.position.set(x0 + 1.75, y1 + 0.44, 0.05); }
      const seg = 0.75 * U, gap = 0.62; let on = 0; barD.forEach((_, i) => { const a = lt - (i ? k(3) - 0.3 + (i - 1) * 0.42 : k(2)); if (a < 0) return; on = i; const q = back(clamp(a / 0.4)); use('barD' + i, x0 + seg / 2 + i * (seg + gap), y2, 0, q); });
      if (lt > k(2)) { const x = x0 + seg / 2 + on * (seg + gap), a = lt - (on ? k(3) - 0.3 + (on - 1) * 0.42 : k(2)), hop = Math.sin(Math.PI * clamp(a / 0.4)); const stretch = lt > k(3) - 0.9 && lt < k(3) - 0.3; place(mini, x - (on ? (1 - smooth(a / 0.4)) * (seg + gap) : 0), 0.1, -0.35, 0.46, y2 + 0.15 + (on ? 0.22 * hop : 0)); mini.update(gt, { lie: a > 0.4 && !stretch ? 1 : 0, eyes: a > 0.4 && !stretch ? 'sleep' : 'happy', tongue: false, pitch: stretch ? -0.4 : 0, headYaw: 0 }); if (a > 0.4 && !stretch) zzz(mini.raw.headPiv, [0, 0.9, 0], gt, 0.8); }
      L(() => { const [x, y] = projW(x0 + 3.3, y1 + 0.02, 0.4); ctx.save(); pill('人：一觉 6 到 8 小时', x, y, 40, '#ffffff', '#2f5fc0', lt - k(1) - 1.2); const [x2, y2_] = projW(x0, y2 - 0.5, 0.4); pill('狗：一段约 45 分钟，一天好几觉', x2 + 335, y2_ - 4, 40, ORANGE, '#fff', lt - k(2) - 0.2); ctx.restore(); });
      place(dog, 3.3, 0.3, -0.62, 1.3); dog.update(gt, { sit: 1, headYaw: -0.3, look: -0.8, tilt: 0.42 * Math.sin(gt * 1.3), wag: 0.9 });
      cam0 = [-0.2, 2.5, 9.6]; cam1 = [-0.1, 2.35, 9.0]; tgt0 = [-0.2, 1.35, 0]; T('狗狗睡得更碎', ORANGE); break;
    }
    case 'eyes': {
      night(); place(dog, 1.9, 0.5, -0.3, 1.2, 0.22); dog.update(gt, { lie: 1, eyes: 'rem', rem: Math.sin(gt * 7) * (0.65 + 0.35 * Math.sin(gt * 2.3)), pitch: -0.14, headYaw: -0.02, tilt: 0.02, tongue: false, sniff: 0.5 + 0.5 * burst(gt, 0.7) });
      dog.raw.muzzle.rotation.z = 0.05 * twitch(gt * 1.4, 1); dog.raw.legs.forEach((l, i) => { if (i < 2) l.rotation.x += 0.18 * twitch(gt, i); });
      whisk.forEach(w => { w.visible = true; const { s, i } = w.userData; w.rotation.z = -s * (1.45 + (i - 1) * -0.2 + 0.28 * twitch(gt * 1.5, i + (s > 0 ? 3 : 0))); w.rotation.x = 0.25; });
      cam0 = [0.75, 1.75, 5.2]; cam1 = [0.95, 1.62, 4.2]; tgt0 = [0.95, 1.2, 0.5]; tgt1 = [1.1, 1.17, 0.5]; T('快速眼动睡眠', LAV); C('蹬腿、抽动、眼珠转', 0.9, 0, PINK); C('人也主要在这时做梦', k(2), 1, SKY); break;
    }
    case 'clock': {
      night(); const p = smooth((lt - 0.6) / (k(3) + 0.5)), deep = smooth((lt - k(3)) / 1.2), kick = deep * burst(gt, 0.55) * 0.7; const ph = gt * lerp(1.7, 1.7, 0); sideSleep(dog, SX, 0.2, BZ - 0.1, 1.2, gt, { kick, rem: lt > k(3) ? 1 : 0, breathHz: lt > k(4) - 0.4 ? 6.4 : 1.8, breath: lt > k(4) - 0.4 ? 0.45 + 0.2 * Math.sin(gt * 2.7) : 1.2 });
      const c = use('clock', -1.6, 1.62, 0.6, 0.82 * back(clamp((lt - 0.2) / 0.5))); const a = p * 20 / 60 * 6.283; c.userData.h.rotation.z = -a; c.userData.sec.geometry.dispose(); c.userData.sec.geometry = new THREE.CircleGeometry(0.72, 48, Math.PI / 2 - a, a + 0.001); c.rotation.z = 0.04 * Math.sin(gt * 1.5) + (p >= 1 && lt < k(3) + 1.8 ? 0.06 * Math.sin(gt * 40) : 0);
      L(() => { const [x, y] = projW(-1.6, 0.42, 0.6); pill(`睡着 ${Math.round(20 * p)} 分钟`, x, y, 50, '#fff', INK, lt - 0.6); }); zzz(dog.raw.headPiv, [0.3, 0.7, 0.3], gt, 1 - deep);
      const D = lt - k(4) + 0.2; if (D > 0) L(() => { [['呼吸又浅又乱', [0.4, 0.66, -0.35], k(4)], ['腿和嘴边一抽一抽', [0.2, 0.0, -0.1], k(5)], ['眼珠来回转', [0.2, 1.5, 0.3], k(6)]].forEach(([s, o, at], i) => { const [x, y] = proj(dog.raw.bodyPivot, o); pill(s, x + [150, 60, -150][i], y + [-95, 100, -150][i], 42, [SKY, PINK, LAV][i], '#fff', lt - at); }); });
      cam0 = [0.1, 3.7, 9.0]; cam1 = [0.35, 3.3, 7.6]; tgt0 = [0.1, 1.45, 0]; tgt1 = [0.3, 1.2, 0.1]; T('约20分钟，可能进入第一个梦', ORANGE); L(() => pill('科伦的说法', 176, 262, 38, 'rgba(255,255,255,0.92)', INK, lt - 1)); break;
    }
    case 'gate': case 'spark': {
      topG.visible = true; hemi.intensity = 1.7; sun.position.set(-3, 6, 9); setSky('#c4b2f6', '#c4b2f6'); const sp = name === 'spark', on = sp ? 1 : smooth((lt - k(1) - 0.9) / 0.3);
      const per = 2.3, q = sp ? (((lt - k(1) + 0.2) % per) + per) % per : 9, live = sp && lt > k(1) - 0.2, kick = live ? Math.sin(Math.PI * clamp((q - 0.75) / 0.55)) ** 2 : 0;
      place(xdog, 1.6, 0, LD, 1.4, 0.75); xdog.update(gt, { wag: 0.25, wagAmp: 0.3, eyes: 'rem', rem: Math.sin(gt * 6), headYaw: 0.75, pitch: 0.12, tilt: 0, tongue: false }); const R = xdog.raw; R.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -0.42 : 0.36) + 0.03 * Math.sin(gt * 2 + i) + (sp && i === 3 ? -0.75 * kick + 0.12 * kick * Math.sin(gt * 40) : 0); }); if (!sp && lt < k(1) - 0.2) R.legs.forEach((l, i) => { l.rotation.x += 0.1 * Math.sin(gt * 14 + i * 1.7); });
      X.brainM.emissiveIntensity = 0.35 + 0.3 * Math.sin(gt * 4); X.sw.visible = !sp || true; X.knob.position.y = lerp(-0.08, 0.08, on); X.swM.emissiveIntensity = lerp(0.1, 1.5, on) * (0.85 + 0.15 * Math.sin(gt * 6)); X.swM.color.set(on > 0.5 ? '#4aa8ff' : '#b9bccb');
      X.gates.forEach((g, i) => { const v = sp ? 1 : back(clamp((lt - k(1) - 1.4 - i * 0.2) / 0.4)); g.visible = v > 0.01; g.scale.setScalar(Math.max(v, 0.01)); g.userData.m.emissiveIntensity = 0.5 + 0.4 * Math.max(0, Math.sin(gt * 5 - i)); });
      const P = [[0.15, 1.45, -0.5], [0.15, 1.2, -0.32], [0.14, 0.98, -0.1], [0.13, 0.92, -0.4], [0.2, 0.82, -0.66], [0.24, 0.6, -0.66]], Pf = [[0.15, 1.45, -0.5], [0.15, 1.15, -0.2], [0.2, 0.9, 0.05], [0.24, 0.6, 0.08]]; const along = (A, u) => { const x = clamp(u, 0, 0.9999) * (A.length - 1), i = Math.floor(x); return mix3(A[i], A[i + 1], x - i); };
      X.dots.forEach((d, i) => { const f = i > 9, n = f ? 6 : 10, u = (gt * (f ? 0.5 : 0.34) + (f ? i - 10 : i) / n) % 1; d.visible = on > 0.6 && (sp || lt - k(1) - 1.2 > u * 1.6); d.position.set(...along(f ? Pf : P, u)); d.scale.setScalar(0.7 + 0.5 * Math.sin(Math.PI * u)); });
      const leg = R.legs[3]; leg.updateMatrixWorld(true); X.sparks.forEach((s, i) => { const u = (q - i * 0.05) / 0.8; s.visible = live && u > 0 && u < 1.25; if (!s.visible) return; const y = lerp(0.08, -0.42, clamp(u)); v3.set(0.03 * Math.sin(gt * 30 + i * 2), y, 0.05 * Math.sin(gt * 24 + i * 3)); leg.updateMatrix(); v3.applyMatrix4(leg.matrix); s.position.copy(v3); s.scale.setScalar((1.1 - i * 0.12) * (1 + 0.3 * Math.sin(gt * 34 + i))); });
      if (!sp) { L(() => { const [x, y] = proj(X.sw, [0, 0.3, 0]); pill('大脑里的开关', x + 215, y + 62, 44, SKY, '#fff', lt - k(1) - 0.5); const [x2, y2] = proj(X.brain, [0, 0, 0]); if (lt < k(1)) pill('大脑', x2 - 40, y2 - 150, 42, PINK, '#fff', lt - 0.5); const [x3, y3] = proj(X.gates[1], [0, 0, 0]); pill('信号被挡住', x3 + 170, y3 + 62, 42, LAV, '#fff', lt - k(3)); });
        cam0 = [0.2, 1.75, 9.0]; cam1 = [0.45, 1.75, 8.0]; tgt0 = [0.2, 1.45, 0]; tgt1 = [0.45, 1.5, 0]; T('为什么不跳起来跑？', SKY); C('开关一开，肌肉放松', k(2), 0, SKY); C('身体不把梦演出来', k(3), 1, LAV); }
      else { L(() => { const [x, y] = proj(X.gates[1], [0, 0, 0]); pill('小闸门', x + 185, y - 40, 44, SKY, '#fff', lt - 0.5); if (live && q > 0.1 && q < 1.6) { const [a, c] = proj(leg, [0, -0.38, 0]); pill(q < 0.8 ? '漏出一点信号' : '蹬一下！', a + 30, c + 80, 48, q < 0.8 ? '#f09a00' : PINK, '#fff', q - 0.1); } });
        cam0 = [0.8, 1.7, 8.0]; cam1 = [0.95, 1.4, 5.7]; tgt0 = [0.6, 1.45, 0]; tgt1 = [0.95, 1.2, 0]; move = smooth(lt / 2.2); T('漏出一点信号', ORANGE); C('＝ 蹬腿和抽动', k(2), 0, PINK, 54); } break;
    }
    case 'cat': {
      night(); room.bed.visible = false; use('bed2', 1.9, 0, 0.5, 1.2); const pw = burst(gt, 0.6); place(cat, 1.9, 0.75, -0.5, 1.12, 0.32); cat.update(gt, { lie: 1, eyes: 'closed', yaw: -0.05, pitch: 0.05, tilt: 0.05 }); cat.raw.legs.forEach((l, i) => { l.rotation.x = -1.45 - pw * 0.55 * Math.max(0, Math.sin(gt * 11 + i * Math.PI)); }); 
      const kk = clamp((lt - k(1) - 0.2) / 0.5); if (kk > 0) { const m = [-1.9 + 0.75 * Math.sin(gt * 1.7), 1.32, 1.0]; place(mouse2, m[0], m[2], Math.cos(gt * 1.7) > 0 ? 1.15 : -1.15, 1.35 * back(kk), m[1]); mouse2.update(gt); }
      // 梦泡放在 3D 里: 一层层白色圆片, 小老鼠在前面跑
      CLOUD.forEach((c, i) => { c.visible = kk > 0; c.scale.setScalar(Math.max(0.01, back(clamp(kk * 1.4 - i * 0.03))) * c.userData.s); });
      cam0 = [0.15, 3.0, 9.0]; cam1 = [0.15, 2.7, 8.1]; tgt0 = [0.15, 1.6, 0]; T('猫的实验，早有发现', PINK); L(() => pill('示意', 128, 262, 38, 'rgba(255,255,255,0.92)', INK, lt - 0.8)); bubble(cat.root, [0.2, 2.35, 0.3], '扑！扑！', lt - k(2) - 0.2); break;
    }
    case 'age': {
      night(); room.bed.scale.set(1.35, 1, 1.05); room.bed.position.set(1.35, 0, 0.5); const w1 = burst(gt, 0.7), w2 = burst(gt + 0.7, 0.55);
      sideSleep(pup, 0.35, 0.2, 0.75, 0.78, gt * 1.05 + 3, { kick: 0.35 + 0.65 * w1, rem: 1, yaw: 0.2 }); sideSleep(old, 2.15, 0.2, 0.35, 1.05, gt * 0.9 + 1, { kick: 0.25 + 0.5 * w2, rem: 1, yaw: -0.1 });
      bubble(pup.root, [0.5, 1.75, 0.2], '小奶狗', lt - k(1), PINK, '#fff'); bubble(old.root, [0.5, 1.75, 0.4], '老狗', lt - k(2), SKY, '#fff'); 
      cam0 = [0.2, 3.9, 8.2]; cam1 = [0.55, 3.4, 6.7]; tgt0 = [0.1, 1.4, 0]; tgt1 = [0.45, 1.05, 0.2]; T('幼犬、老年犬抽得更多', PINK); L(() => pill('一种说法', 158, 262, 40, '#ffe14a', INK, lt - 0.7)); break;
    }
    case 'ask': {
      night(); sideSleep(dog, SX, 0.2, BZ - 0.1, 1.2, gt, { kick: 0.6 * burst(gt, 0.6), rem: 1 }); cam0 = [0.3, 3.7, 8.4]; cam1 = [0.5, 3.4, 7.3]; tgt0 = [0.2, 1.6, 0]; tgt1 = [0.35, 1.45, 0]; T('它梦见了什么？', LAV);
      L(() => { const h = proj(dog.raw.headPiv, [0.45, 0.6, 0.3]); dreamCloud(600, 440, 330, 200, (lt - 0.3) / 0.5, gt, (x, y, s) => { ['？', '骨头？', '你？', '球？'].forEach((w, i) => { const a = lt - 0.7 - i * 0.45; if (a > 0) txt(w, x + [0, -170, 170, 30][i], y + [-20, 60, 45, 118][i] + 8 * Math.sin(gt * 2.5 + i), [190, 62, 62, 62][i] * back(clamp(a / 0.4)), [LAV, ORANGE, PINK, RED][i]); }); }, h, '#efe6ff'); }); C('现在没人能真正知道', k(1) + 0.2, 4.0, LAV); break;
    }
    case 'maze': {
      chart(); const M = use('maze', -1.05, 0.95, 0.3, 0.86); M.rotation.x = 0.55; const u = smooth((lt - 0.5) / (dur - 0.7)) , p = pathAt(u), [mx, mz] = cellPos(p.r, p.c); M.updateMatrixWorld(true); v3.set(mx, 0.03, mz); M.localToWorld(v3); place(mouse, v3.x, v3.z, 0, 0.9, v3.y); mouse.root.rotation.set(0.55, 0, 0); mouse.root.rotateY(Math.atan2(p.dc, p.dr)); mouse.update(gt); M.userData.dots.forEach((d, i) => d.visible = i / 60 < u - 0.01);
      place(dog, 3.45, 0.0, -0.65, 1.2); dog.update(gt, { sit: 1, headYaw: -0.3, look: -0.8, lookY: 0.5, tilt: 0.3 * Math.sin(gt * 1.4), wag: 1 });
      cam0 = [0.1, 4.0, 9.4]; cam1 = [0.1, 3.9, 8.7]; tgt0 = [0.1, 1.05, 0]; T('2001年，麻省理工的老鼠研究', SKY); L(() => { const [x, y] = projW(-1.15, 0.0, 2.2); pill('白天：跑迷宫', x - 420, 272, 44, '#ffb020', '#fff', lt - 0.8); }); break;
    }
    case 'replay': {
      chart(); setSky('#8f86dc', '#c9bdf4'); hemi.intensity = 1.1; hemi.color.set('#d9d4ff'); sun.intensity = 1.6; sun.color.set('#e4dcff'); use('cushion', 2.0, 0, 0.3, 0.95); place(mouse, 2.0, 0.35, -0.75, 2.1, 0.28); mouse.update(gt, { sleep: true, tw: burst(gt, 0.8) }); zzz(mouse.root, [0.1, 0.75, 0.2], gt, 0.8);
      cam0 = [0.2, 2.6, 8.0]; cam1 = [0.35, 2.4, 7.1]; tgt0 = [0.2, 1.35, 0]; T('梦里再跑一遍迷宫', LAV);
      L(() => { const h = proj(mouse.root, [0, 0.62, 0.2]); dreamCloud(610, 490, 430, 262, (lt - 0.15) / 0.45, gt, (cx, cy, s) => { const q = 60 * s, X0 = cx - 5.5 * q, Y0 = cy - 3.5 * q; MAZE.forEach((r_, r) => [...r_].forEach((ch, c) => { if (ch === '#') rr(X0 + c * q + 1, Y0 + r * q + 1, q - 2, q - 2, 10, (r + c) % 2 ? '#a9c8f5' : '#97baf0'); })); const u = clamp((lt - 0.6) / 2.1); const pts = []; for (let i = 0; i <= 80; i++) if (i / 80 <= u) { const p = pathAt(i / 80); pts.push([X0 + (p.c + 0.5) * q, Y0 + (p.r + 0.5) * q]); } if (pts.length) { line(pts, 'rgba(255,176,32,0.4)', 40); line(pts, '#ffb020', 18); const e = pts[pts.length - 1]; dot(...e, 21, '#fff'); dot(...e, 14, '#ff8a00'); } }, h, '#fff8ea'); }); break;
    }
    case 'ball': {
      const v = 6, T0 = k(4) - 2.3, d = 1.5, u = clamp((lt - T0) / d), S = t => v * Math.min(t, T0) + v * d * (u - u * u / 2), sN = S(lt), sE = v * T0 + v * d / 2; dreamBase(gt, sN + 10); const run2 = smooth((lt - T0 - d) / 0.75), hug = smooth((lt - k(4) + 0.15) / 0.45);
      const gx = -1.25 - (sE - sN); place(girl, gx, 0.1, 0.95, 1.0); const arms = lerp(1, 0, hug); girl.update(gt, { armLX: lerp(-1.1, -1.35, hug), armRX: lerp(-1.1, -1.35, hug), armLZ: lerp(-0.75, 0.25, hug), armRZ: lerp(0.75, -0.25, hug), happy: true, headDown: 0.12, headYaw: 0.15, tilt: 0.1 * hug }); kneel(1); girl.root.visible = gx > -14;
      const rx = lerp(1.75, -0.02, run2); place(dog, rx, lerp(0.25, 0.42, run2), LD + lerp(0.32, 0.18, run2), 1.2, 0.35 * Math.sin(Math.PI * clamp((lt - T0 - d - 0.2) / 0.6))); dog.update(gt, { run: 1 - hug, wag: 2.2, eyes: hug > 0.5 ? 'happy' : 'wide', look: -0.6, headYaw: lerp(0.28, 0.55, hug), pitch: -0.05 - 0.2 * hug, sit: 0.75 * hug, earsBack: 0.15 });
      const bu = Math.abs(Math.sin(gt * 4.2)), rol = smooth((lt - T0 - 0.05) / 0.6), bxp = lerp(-1.2 + 0.4 * Math.sin(gt), gx + 0.2, rol); const bl = use('ball', bxp, 0.32 + 1.0 * bu * (1 - rol), lerp(0.5, 0.95, rol), 1.0); bl.rotation.z = sN * 1.5;
      hearts.forEach((h, i) => { if (hug < 0.5) return; h.visible = true; const q = ((lt - k(4)) * 0.45 + i / 14) % 1; h.position.set(-0.6 + Math.sin(i * 2.1) * 1.3, 1.6 + q * 2.3, 0.7 + Math.cos(i * 3) * 0.4); h.scale.setScalar(0.42 * Math.sin(Math.PI * q) * hug + 0.01); });
      cam0 = [0.1, 2.5, 9.8]; cam1 = [-0.3, 2.3, 7.6]; tgt0 = [0.05, 1.6, 0]; tgt1 = [-0.45, 1.35, 0.1]; move = smooth((lt - T0) / 2.6); L(halo); T('很可能梦见白天的事', MINT, 0.5); L(() => pill('科学家的推测', 192, 262, 42, '#ffe14a', INK, lt - 1.0)); break;
    }
    case 'ballLoop': {
      dreamBase(gt, gt * 6); place(dog, 1.3, 0.25, LD + 0.32, 1.35); dog.update(gt, { run: 1, wag: 2, eyes: 'wide', look: -0.6, headYaw: 0.28, pitch: -0.05 }); const bl = use('ball', -1.5 + 0.3 * Math.sin(gt), 0.4 + 1.0 * Math.abs(Math.sin(gt * 4.2)), 0.5, 1.25); bl.rotation.z = gt * 9; cam0 = [0, 2.1, 7.6]; tgt0 = [0, 1.35, 0]; break;
    }
    case 'compare': {
      chart(); setSky('#c4d8f4', '#fff3e6'); cam0 = [0, 3, 10]; cam1 = [0, 2.8, 9.4]; tgt0 = [0, 1.2, 0]; if (lt < k(6) + 0.2) { const o = smooth((lt - k(6) + 0.85) / 0.6); place(dog, 2.4 + 4 * o, 0.3, -0.45, 1.5); dog.update(gt, { sit: 1, tilt: 0.42 * Math.sin(gt * 1.6), headYaw: -0.1, look: lt > k(3) ? -0.8 : 0, wag: 0.8, perk: smooth((lt - k(5)) / 0.3), eyes: lt > k(5) && lt < k(5) + 0.9 ? 'wide' : 'normal' }); }
      const o = lt - k(3) + 0.05; if (o < 0) { T('做梦？还是癫痫发作？', LAV); L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.25, 0]); txt('？', x - 5, y, 130 * back(clamp((lt - k(2)) / 0.4)), LAV, '#fff', 16); }); }
      else L(() => { const col = (x, bg, head, hc, age, hh = 760) => { if (age < 0) return; const kk = panel(x, 86, 870, hh, age, bg, 40); ctx.globalAlpha = kk; ctx.fillStyle = hc; ctx.beginPath(); ctx.roundRect(x, 86 + 24 * (1 - kk), 870, 116, [40, 40, 0, 0]); ctx.fill(); txt(head, x + 435, 148 + 24 * (1 - kk), 66, '#fff'); ctx.globalAlpha = 1; };
        col(70, '#cdeedd', '做梦', MINT, o, 588); row(100, 290, 810, 'dog', '腿轻轻蹬，一阵一阵', lt - k(3), gt, MINT); row(100, 432, 810, 'timer', '很短，不到30秒', lt - k(4), gt, MINT); row(100, 574, 810, 'ear', '叫名字，能叫醒', lt - k(5), gt, MINT, lt > k(5));
        const q = lt - k(6) + 0.25; if (q > 0) { col(980, '#ffe0c4', '可能是癫痫发作', ORANGE, q); row(1010, 290, 810, 'leg', '四条腿绷直，抽得猛', lt - k(6), gt, ORANGE); row(1010, 432, 810, 'alarm', '怎么叫都叫不醒', lt - k(7), gt, RED, true); row(1010, 574, 810, 'drop', '醒来晕、流口水、大喘气', lt - k(8), gt, ORANGE); row(1010, 716, 810, 'paper', '甚至尿了、拉了', lt - k(10), gt, ORANGE); }
        const e = lt - k(11); if (e > 0) { ctx.strokeStyle = `rgba(226,68,92,${0.6 + 0.4 * Math.sin(e * 7)})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(980, 86, 870, 760, 40); ctx.stroke(); } }); break;
    }
    case 'guard': {
      night(1, 1); room.bed.position.set(3.2, 0, -0.5); sideSleep(dog, 3.1, 0.2, -0.6, 1.1, gt * 0.5, { kick: 0 }); const push = smooth((lt - k(1) + 0.1) / 1.2), film = smooth((lt - k(2) + 0.1) / 0.6); use('table', lerp(1.55, -1.45, push), 0, -1.15, 1);
      place(girl, 0.25, 0.75, lerp(-0.7, 0.95, film), 1.0); girl.update(gt, { armLX: film > 0 ? lerp(-1.2, -0.1, film) : -1.2 * smooth(lt / 0.6), armLZ: lerp(-0.35, -0.12, film), armRX: lerp(-0.15, -1.45, film), armRZ: lerp(0.1, 0.05, film), headDown: 0.12, headYaw: lerp(0.4, 0.15, film), talk: false }); kneel(1); hands(); if (film > 0.05) { const p = use('phone', HV[1].x + 0.05, HV[1].y + 0.12, HV[1].z + 0.05, 1.15, 0.95 + Math.PI); p.rotation.z = Math.PI / 2; }
      L(() => { const c = proj(room.bed, [0, 0.6, 0]); LF.g.globalCompositeOperation = 'source-over'; LF.g.clearRect(0, 0, W, H); LF.g.filter = 'blur(9px)'; LF.g.drawImage(out, 0, 0); LF.g.filter = 'none'; LF.g.globalCompositeOperation = 'destination-in'; LF.g.save(); LF.g.translate(c[0] + 25, c[1]); LF.g.scale(1.5, 1); const gr = LF.g.createRadialGradient(0, 0, 120, 0, 0, 215); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); LF.g.fillStyle = gr; LF.g.fillRect(-W, -H, W * 2, H * 2); LF.g.restore(); ctx.drawImage(LF.c, 0, 0); });
      L(() => { if (film < 0.5) return; const [x, y] = projW(HV[1].x, HV[1].y + 0.55, HV[1].z); const s = Math.floor(12 + (lt - k(2)) * 1); const w = 250; rr(x - w / 2, y - 86, w, 76, 38, 'rgba(40,28,60,0.92)'); if (gt % 1 < 0.6) dot(x - 82, y - 48, 15, '#ff4050'); txt(`00:${String(s).padStart(2, '0')}`, x + 26, y - 46, 52, '#fff'); });
      cam0 = [0.3, 2.9, 8.8]; cam1 = [0.5, 2.6, 7.9]; tgt0 = [0.5, 1.5, 0]; tgt1 = [0.6, 1.45, 0]; T('怀疑是发作，先做这几件事', RED); C('别把手伸进嘴里', 0.6, 0, RED, 50); C('挪开桌角，防摔防撞', k(1), 1, ORANGE, 50); C('记下抽了多久', k(2), 2, SKY, 50); C('录下来给兽医看', k(4), 3, LAV, 50); break;
    }
    case 'vet': {
      chart(); setSky('#c4d8f4', '#fff3e6'); const pp = (at) => back(clamp((lt - at) / 0.5)); if (lt > 0.4) use('hospital', -3.45, 0, 0, 1.0 * pp(0.4), 0.25); 
      if (lt > k(2) - 0.2) { const c = use('calendar', -1.05, 0.05 + 0.03 * Math.sin(gt * 2), 0.2, 1.05 * pp(k(2) - 0.2), 0.08); c.userData.bolts.forEach((m, i) => { const a = back(clamp((lt - k(2) - 0.35 - i * 0.6) / 0.35)); m.visible = a > 0; m.scale.setScalar(Math.max(a, 0.01) * (1 + 0.06 * Math.sin(gt * 9 + i))); }); L(() => { const [x, y] = projW(-1.05, 1.59, 0.35); txt('24小时', x, y, 44 * pp(k(2)), '#fff'); }); }
      if (lt > k(3) - 0.1) { const s = use('siren', 1.0, 0.0, 0.5, 1.15 * pp(k(3) - 0.1)); s.userData.m.emissiveIntensity = 0.4 + 1.0 * (0.5 + 0.5 * Math.sin(gt * 10)); L(() => { const [x, y] = projW(1.0, 1.35, 0.5); pill('急诊', x, y - 10, 54, RED, '#fff', lt - k(3)); }); }
      place(dog, 3.35, 0.3, -0.6, 1.35); dog.update(gt, { sit: 1, headYaw: -0.2, look: -0.7, wag: 0.4, eyes: lt > k(2) ? 'worried' : 'normal', tilt: 0.15 * Math.sin(gt) });
      cam0 = [0, 2.7, 9.6]; cam1 = [0.05, 2.5, 9.0]; tgt0 = [0, 1.22, 0]; L(() => { if (lt < b(1) - 0.1) title('只要怀疑，就看兽医', lt - 0.25, MINT); else title('一天不止一次 → 马上急诊！', lt - b(1) + 0.1, RED); }); break;
    }
    case 'call': {
      night(); const a = smooth(lt / 1.6), reach = smooth((lt - k(0) - 1.3) / 0.5) * (1 - smooth((lt - k(1) - 0.35) / 0.4)), bk = smooth((lt - k(1) - 0.3) / 0.6), call = lt > k(6) - 0.1, wake = smooth((lt - k(7) + 0.5) / 0.8), kn = smooth((lt - k(8) + 0.55) / 0.6), pet = smooth((lt - k(8) + 0.05) / 0.4);
      sideSleep(dog, SX + 0.75, 0.2, BZ - 0.1, 1.2, gt, { kick: (1 - wake) * (0.4 + 0.6 * burst(gt, 0.7)), rem: 1, wake, eyes: pet > 0.5 ? 'happy' : 'normal' }); room.bed.position.set(2.45, 0, BZ);
      const gx = lerp(lerp(-4.6, -0.35, a), -0.95, bk) + 1.12 * kn; place(girl, gx, lerp(0.2, 0.55, kn), lerp(1.35, 1.1, bk), 1.0); const wv = call && !pet; girl.update(gt, { walk: lt < 1.6 || (lt > k(1) + 0.3 && lt < k(1) + 0.9) ? 1 : 0, armRX: -1.25 * reach - 1.4 * pet + (pet ? 0.12 * Math.sin(gt * 7) : 0), armRZ: 0.05, armLX: wv ? -0.75 : 0, armLZ: wv ? -0.55 - 0.12 * Math.sin(gt * 6) : -0.1, headDown: 0.16, headYaw: 0.05, tilt: 0, happy: pet > 0.5, talk: wv && lt < k(7) + 0.4, shock: lt > k(1) + 0.1 && lt < k(1) + 1.1 }); if (kn) kneel(kn); 
      bubble(girl.root, [0.9, 3.25, 1.2], '宝贝~ 醒醒~', lt < k(8) - 0.3 ? lt - k(6) : -1); bubble(dog.root, [1.7, 1.65, 1.0], '嗯？', lt < k(8) + 0.2 ? lt - k(7) - 0.4 : -1);
      if (pet > 0.5) hearts.forEach((h, i) => { h.visible = i < 8; const q = ((lt - k(8)) * 0.5 + i / 8) % 1; h.position.set(1.2 + Math.sin(i * 2.1) * 0.7, 1.4 + q * 1.8, 0.9); h.scale.setScalar(0.34 * Math.sin(Math.PI * q) + 0.01); });
      L(() => { const q = lt - k(1); if (q > 0 && q < 2) { const [x, y] = projW(0.75, 2.25, 0.6), s = back(clamp(q / 0.3)); for (const [w, c] of [[30, '#fff'], [18, RED]]) { line([[x - 46 * s, y - 46 * s], [x + 46 * s, y + 46 * s]], c, w); line([[x + 46 * s, y - 46 * s], [x - 46 * s, y + 46 * s]], c, w); } } });
      cam0 = [0.5, 3.3, 9.6]; cam1 = [0.75, 3.1, 8.7]; tgt0 = [0.4, 1.7, 0]; tgt1 = [0.6, 1.6, 0]; L(() => { if (lt < b(2) - 0.1) title('别摇醒它', lt - 0.25, RED); else title('叫名字就好', lt - b(2) + 0.1, MINT); }); L(() => { if (lt > b(2) - 0.1) return; card('惊醒时可能下意识', lt - k(3), 0, ORANGE); card('咬一口、抓一下', lt - k(3) - 0.35, 1, ORANGE); card('不是故意的', lt - k(4), 2, PINK); }); break;
    }
    case 'blanket': {
      const off = smooth((lt - k(2) - 0.6) / 0.5), on = 1 - off; night(on); if (off > 0.5) sun.position.set(-5, 8, 5); const cv = smooth((lt - 0.4) / 1.0), leave = smooth((lt - 1.6) / 1.2);
      sideSleep(dog, SX, 0.2, BZ - 0.1, 1.2, gt, { kick: 0.25 * burst(gt, 0.4) * off, rem: 0 }); const bl = use('blanketG', 1.72, lerp(1.7, 0.16, cv), lerp(0.7, 0.42, cv), 1.0, -0.08); bl.rotation.x = lerp(-0.5, 0, cv); bl.scale.y = lerp(0.35, 1, cv) * (1 + 0.03 * Math.sin(gt * 1.7));
      place(girl, lerp(-0.35, 3.0, leave), lerp(0.3, -1.45, leave), lerp(1.15, 2.4, smooth((lt - 1.5) / 0.5)) - 2.9 * smooth((lt - k(2) - 1.1) / 0.7), 1.0); girl.update(gt, { walk: leave > 0.02 && leave < 0.98 ? 1 : 0, armLX: lerp(-1.15, 0, smooth((lt - 1.3) / 0.4)), armRX: leave > 0.95 && lt < k(2) + 0.9 ? -2.2 : lerp(-1.15, 0, smooth((lt - 1.3) / 0.4)), happy: true, headDown: 0.12, wave: false, headYaw: leave > 0.95 ? -0.25 : 0 });
      zzz(dog.raw.headPiv, [0.3, 0.7, 0.3], gt, 0.8);
      L(() => { const a = lt - k(2) - 0.9; if (a < 0) return; const h = proj(dog.raw.headPiv, [0.4, 0.6, 0.2]); dreamCloud(lerp(560, 520, move), 520, 330, 205, a / 0.6, gt, LD_.c, h); });
      cam0 = [0.6, 3.3, 7.4]; cam1 = [0.1, 3.7, 10.4]; tgt0 = [0.6, 1.35, 0]; tgt1 = [0.1, 1.7, -0.4]; move = smooth((lt - 1.2) / (dur - 2.4)); L(() => title(lt < b(1) - 0.1 ? '让它把梦做完' : '关注我，一起读懂狗狗', lt < b(1) - 0.1 ? lt - 0.3 : lt - b(1) + 0.1, PINK)); break;
    }
    case 'cover': {
      night(); sideSleep(dog, 2.45, 0.2, 0.7, 1.45, gt, { kick: 0.9, rem: 1 }); room.bed.position.set(2.55, 0, 0.85); room.bed.scale.setScalar(1.22); cam0 = [0.6, 4.0, 7.6]; tgt0 = [0.6, 1.5, 0];
      L(() => { dreamCloud(1430, 290, 370, 225, 1, gt, LD_.c, proj(dog.raw.headPiv, [0.4, 0.65, 0.2])); txt('狗狗睡觉蹬腿', 80, 190, 138, '#ffe14a', '#4d2238', 36, 'left'); txt('是在做梦吗？', 80, 380, 150, '#ffffff', '#6a45b8', 40, 'left'); }); break;
    }
  }
  if (name !== 'age' && name !== 'cover') room.bed.scale.setScalar(1);
  if (name !== 'cat') CLOUD.forEach(c => c.visible = false);
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}
const CLOUD = []; { const m = new THREE.MeshBasicMaterial({ color: '#ffffff' }), P = [[-1.9, 2.1, 0.95, 1.35], [-3.0, 2.0, 0.93, 0.85], [-0.8, 2.0, 0.92, 0.85], [-2.55, 2.75, 0.91, 0.8], [-1.3, 2.8, 0.9, 0.85], [-2.5, 1.5, 0.9, 0.8], [-1.25, 1.45, 0.89, 0.8], [0.12, 1.6, 0.9, 0.2], [0.5, 1.85, 0.9, 0.13]]; P.forEach(([x, y, z, s]) => { const c = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m); c.position.set(x, 1.7 + (y - 2.1) * 0.86, z - 0.6); c.userData.s = s * 0.86; c.visible = false; scene.add(c); CLOUD.push(c); }); }

const OPEN = { rabbit: 'in', ball: 'in', eeg: 'out', compare: 'out' };   // 进梦境: 梦泡化开; 出梦境: 快速收拢
function shoot(name, lt, dur, gt, sh, i) {
  labels = []; const r = setup(name, lt, dur, gt, sh.beats, sh.caps); const pos = new THREE.Vector3(...r.camPos), tg = new THREE.Vector3(...r.camTgt);
  if (!OPEN[name]) pos.lerp(tg, 0.07 * (1 - back(clamp(lt / 0.55))) * -1);   // 切镜头时轻轻冲一下再回弹
  const amp = pos.distanceTo(tg) * 0.004; pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(tg); camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; composer.render();
}
function drawShot(i, gt, sh = SHOTS[i], lt = gt - sh.t0) {
  const dream = sh.name === 'cover' ? 'rabbitLoop' : sh.name === 'blanket' && lt > sh.caps[2] + 0.8 ? 'ballLoop' : null;
  if (dream) { shoot(dream, 1, 8, gt, sh, i); LD_.grab(renderer.domElement); }
  shoot(sh.name, lt, sh.t1 - sh.t0, gt, sh, i); ctx.drawImage(renderer.domElement, 0, 0); labels.forEach(f => f());
}
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const lt = gt - SHOTS[i].t0, tr = OPEN[SHOTS[i].name], D = tr === 'in' ? 0.75 : 0.5;
  if (tr && lt < D) {
    drawShot(i - 1, gt, SHOTS[i - 1]); LA.grab(out); drawShot(i, gt); LB.grab(out);
    const u = lt / D, inn = tr === 'in', k = inn ? u * u * (1.6 - 0.6 * u) : (1 - u) ** 2; const cx = inn ? lerp(1180, 960, u) : lerp(960, 1250, u), cy = inn ? lerp(420, 540, u) : 480;
    ctx.drawImage(inn ? LA.c : LB.c, 0, 0); if (k > 0.004) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; cloudPath(cx, cy, 1650 * k + 34, 1180 * k + 34, gt); ctx.fill(); ctx.save(); cloudPath(cx, cy, 1650 * k, 1180 * k, gt); ctx.clip(); ctx.drawImage(inn ? LB.c : LA.c, 0, 0); ctx.restore(); }
  } else { drawShot(i, gt); if (!tr && lt < 0.2) { ctx.fillStyle = `rgba(255,250,240,${(i ? 0.4 : 0.8) * (1 - lt / 0.2)})`; ctx.fillRect(0, 0, W, H); } }
  txt('动画演绎，仅供科普参考', W - 30, 36, 26, 'rgba(255,255,255,0.95)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt > TL.dur - 1.0) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.0) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = () => { drawShot(0, 3.03, { name: 'cover', t0: 0, t1: 6, beats: [0], caps: [0] }); return out.toDataURL('image/jpeg', 0.96); };
window.READY = true;
