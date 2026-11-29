// 《假如后羿射日一个都没射中》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 射空起, 射空止, 温度起, 温度止, 字幕, 英文, 出箭时刻[], 目标太阳[]]
const SCENES = [
  [3.0, 'title', 0, 0, 30, 30, '', '', [], []],
  [3.4, 's1', 0, 1, 30, 40, '第1箭：射偏了\n太阳还冲他眨了眨眼', 'Arrow 1: A miss. The sun even winked at him.', [0.9], [4]],
  [3.4, 's3', 1, 3, 40, 60, '第3箭：又没中\n草地开始发黄', 'Arrow 3: Missed again. The grass starts turning yellow.', [0.6, 1.9], [1, 7]],
  [3.4, 's5', 3, 5, 60, 80, '第5箭：还是没中\n河水开始冒白烟', 'Arrow 5: Still missing. The river starts to steam.', [0.6, 1.9], [8, 2]],
  [3.4, 's7', 5, 7, 80, 100, '第7箭：又空了\n石头上都能煎鸡蛋了', 'Arrow 7: Nothing. You could fry an egg on a rock.', [0.6, 1.9], [0, 6]],
  [3.8, 's9', 7, 9, 100, 200, '第9箭：全部射空！\n十个太阳排成一排做鬼脸', 'Arrow 9: All missed! Ten suns line up and pull faces.', [0.5, 1.5], [5, 3]],
  [4.8, 'why', 0, 0, 0, 0, '阳光变成10倍，温度不会×10\n但地球还是会热得像金星', "Ten times the sunlight isn't ten times the heat, but Earth would still end up like Venus.", [], []],
  [5.4, 'twist', 9, 9, 200, 25, '其实十个太阳是兄弟，本该轮流值班\n妈妈羲和一喊，九个都回家了', 'In the myth the ten suns are brothers who take turns. Mom Xihe calls, and nine go home.', [], []],
  [3.8, 'end', 0, 0, 0, 0, '', '', [], []],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['后羿：？？？', '太阳：略略略', '这箭法……', '猫饼了', '热死了', '十个太阳在嘲讽', '哈哈哈哈', '求求你中一个',
  '空调呢', '+1', '后羿退役吧', '太阳会躲啊', '我笑出声', '鸡蛋熟了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#f0782d';
const prog = (sc, lt) => clamp(lt / (sc[0] * 0.85));

// ------------------------------------------------------------------ renderer + 热浪滤镜
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());
const heat = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmt: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uAmt; varying vec2 vUv;
    void main(){ vec2 uv = vUv; float k = uAmt * smoothstep(0.75, 0.0, vUv.y);
      uv.x += sin(uv.y*90.0 + uTime*9.0)*0.0022*k + sin(uv.y*37.0 - uTime*6.0)*0.0014*k;
      vec3 c = texture2D(tDiffuse, uv).rgb; c = mix(c, c*vec3(1.08,0.97,0.86), uAmt*0.6);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(heat);
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 50; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const C = c => new THREE.Color(c);
const mix3 = (cols, h) => { const k = clamp(h) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(k)); return C(cols[i]).lerp(C(cols[i + 1]), k - i); };
const setSky = (a, b) => { skyDome.material.uniforms.top.value.copy(C(a)); skyDome.material.uniforms.bot.value.copy(C(b)); };

// ------------------------------------------------------------------ 草地山坡 + 河 + 树 + 石头煎蛋 + 扶桑树
const land = new THREE.Group(); scene.add(land);
const grassMat = std('#7cc95a'), hillMat = std('#8fd468');
const crackTex = canvasTex(512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(90,50,30,0.85)'; g.lineWidth = 4; const r = rng(12);
  for (let i = 0; i < 40; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); }
});
crackTex.wrapS = crackTex.wrapT = THREE.RepeatWrapping; crackTex.repeat.set(8, 8);
const crackMat = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, opacity: 0, depthWrite: false });
const riverMat = std('#5fb2ef', { roughness: 0.25, emissive: C('#3d8fd8'), emissiveIntensity: 0.15 });
let river, trees = [], leafMat, steam = [], egg, eggWhite, yolk, fusang, flowers = [];
{
  const ground = mesh(new THREE.PlaneGeometry(300, 300), grassMat, false, true); ground.rotation.x = -Math.PI / 2; ground.position.z = -60; land.add(ground);
  const cracks = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), crackMat); cracks.rotation.x = -Math.PI / 2; cracks.position.set(0, 0.02, -60); land.add(cracks);
  const hill = mesh(rbox(9, 4.4, 9, 1.2), hillMat); hill.position.set(0, 0.0, 0.5); land.add(hill);
  const hillCr = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), crackMat); hillCr.rotation.x = -Math.PI / 2; hillCr.position.set(0, 2.21, 0.5); land.add(hillCr);
  river = mesh(new THREE.PlaneGeometry(3.2, 120), riverMat, false, true); river.rotation.x = -Math.PI / 2; river.position.set(4.6, 0.03, -40); land.add(river);
  leafMat = std('#4fbf6a');
  const r = rng(8);
  for (const [x, z, s] of [[-4.5, -5, 1.2], [-7, -14, 1.6], [7.5, -8, 1.3], [10, -20, 1.8], [-11, -26, 1.7], [5.5, -30, 1.5], [-6, -40, 2]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); land.add(g);
    const tr = box(0.4, 2.0, 0.4, '#a8744a', 0.08); tr.position.y = 1.0; g.add(tr);
    for (let k = 0; k < 3; k++) { const lf = mesh(rbox(1.6 - k * 0.3, 0.9, 1.6 - k * 0.3, 0.3), leafMat); lf.position.y = 2.2 + k * 0.7; g.add(lf); }
    g.userData.ph = r() * 6; trees.push(g);
  }
  const fm = [std('#ff86b4'), std('#ffd34d'), std('#ffffff'), std('#b28cff')];
  for (let i = 0; i < 26; i++) { const f = box(0.16, 0.16, 0.16, fm[i % 4], 0.05); const a = r() * 6.28, d = 1.5 + r() * 5;
    f.position.set(Math.cos(a) * d * 0.7, 2.28, 1.5 + Math.sin(a) * d * 0.4); f.userData.y = f.position.y; land.add(f); flowers.push(f); }
  const rock = mesh(rbox(1.5, 0.6, 1.1, 0.2), std('#b5a8b8')); rock.position.set(-1.7, 2.5, 2.6); land.add(rock);
  egg = new THREE.Group(); egg.position.set(-1.7, 2.82, 2.6); land.add(egg);
  eggWhite = mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.04, 24), std('#ffffff')); egg.add(eggWhite);
  yolk = mesh(new THREE.SphereGeometry(0.15, 20, 12), std('#ffb21a', { emissive: C('#ff8a00'), emissiveIntensity: 0.2 })); yolk.scale.y = 0.6; yolk.position.y = 0.05; egg.add(yolk);
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 16; i++) { const p = mesh(rbox(0.5, 0.5, 0.5, 0.22), sm.clone(), false, false); land.add(p); steam.push(p); }
  // 扶桑树: 太阳们的家 (远处地平线)
  fusang = new THREE.Group(); fusang.position.set(-9, 0, -52); land.add(fusang);
  const ft = box(2.4, 16, 2.4, '#b9845a', 0.3); ft.position.y = 8; fusang.add(ft);
  const gm = std('#ffcf5a', { emissive: C('#ffb020'), emissiveIntensity: 0.25 });
  for (const [x, y, w] of [[0, 17, 10], [-5, 13, 6], [5, 12, 6], [0, 21, 6]]) { const c = mesh(rbox(w, 3, w * 0.7, 1.0), gm); c.position.set(x, y, 0); fusang.add(c); }
}

// ------------------------------------------------------------------ 十个方块太阳 (会眨眼、会躲、会做鬼脸)
function drawSunFace(g, mode) {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,120,120,0.7)'; for (const x of [52, 204]) { g.beginPath(); g.ellipse(x, 160, 24, 13, 0, 0, 7); g.fill(); }
  g.fillStyle = '#5a2a10';
  for (const [x, sx] of [[88, -1], [168, 1]]) {
    if ((mode === 'wink' && sx > 0) || mode === 'happy') { g.strokeStyle = '#5a2a10'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.arc(x, 124, 18, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); continue; }
    if (mode === 'tease') { g.strokeStyle = '#5a2a10'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 18, 110); g.lineTo(x + 18 * -sx * -1, 124); g.lineTo(x - 18, 138); g.stroke(); continue; }
    g.fillRect(x - 15, 100, 30, 40); g.fillStyle = '#fff'; g.fillRect(x - 9, 106, 11, 11); g.fillStyle = '#5a2a10';
  }
  g.strokeStyle = '#5a2a10'; g.lineWidth = 9; g.lineCap = 'round';
  if (mode === 'tease') { g.beginPath(); g.moveTo(98, 172); g.lineTo(158, 172); g.stroke(); g.fillStyle = '#ff5c7a'; g.beginPath(); g.roundRect(114, 172, 28, 34, 12); g.fill(); }
  else { g.beginPath(); g.arc(128, 160, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
}
const sunFaces = Object.fromEntries(['normal', 'wink', 'tease', 'happy'].map(m => [m, canvasTex(256, 256, g => drawSunFace(g, m))]));
const SUN_HOME = []; for (let i = 0; i < 10; i++) { const row = i < 5 ? 0 : 1, k = i % 5; SUN_HOME.push([(k - 2) * 4.0 + row * 2.0 - 1.0, 16 + row * 5 + (k % 2) * 1.2, -44 - row * 3]); }
const suns = [];
{
  const coreM = std('#ffd23f', { emissive: C('#ffb300'), emissiveIntensity: 0.9 });
  const rayM = std('#ff9f1c', { emissive: C('#ff8a00'), emissiveIntensity: 0.8 });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); scene.add(g);
    const core = mesh(rbox(3, 3, 3, 0.5), coreM, false, false); g.add(core);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: sunFaces.normal, transparent: true })); face.position.z = 1.52; g.add(face);
    const rays = new THREE.Group(); g.add(rays);
    for (let k = 0; k < 8; k++) { const r_ = mesh(new THREE.ConeGeometry(0.5, 1.4, 4), rayM, false, false); const a = k / 8 * Math.PI * 2; r_.position.set(Math.cos(a) * 2.5, Math.sin(a) * 2.5, -0.3); r_.rotation.z = a - Math.PI / 2; rays.add(r_); }
    g.userData = { face, rays }; suns.push(g);
  }
}
// 弓 + 箭
const archer = makePerson({ kind: 'archer' }); scene.add(archer.root);
const xihe = makePerson({ hanfu: true }); scene.add(xihe.root);
const bowG = new THREE.Group(); archer.arms[0].add(bowG);
const BOW_R = 0.85;
{
  const inner = new THREE.Group(); inner.position.set(0, -0.84 + BOW_R, 0); inner.rotation.y = -Math.PI / 2; inner.scale.y = -1; bowG.add(inner);
  const arc = mesh(new THREE.TorusGeometry(BOW_R, 0.05, 8, 24, Math.PI), std('#8a5a3c')); inner.add(arc);
  const grip = box(0.12, 0.12, 0.22, '#e8584f', 0.03); grip.position.set(0, -0.84, 0); bowG.add(grip);
}
const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
const bowString = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: '#ffffff' })); bowString.frustumCulled = false; scene.add(bowString);
function makeArrow() {
  const g = new THREE.Group();
  const sh = box(0.05, 0.05, 1.3, '#c58a5a', 0.02); g.add(sh);
  const tip = mesh(new THREE.ConeGeometry(0.07, 0.2, 4), std('#d9d9e6', { metalness: 0.5, roughness: 0.3 })); tip.rotation.x = Math.PI / 2; tip.position.z = 0.72; g.add(tip);
  for (const a of [0, Math.PI / 2]) { const f = box(0.02, 0.16, 0.28, '#ffffff', 0.01); f.position.z = -0.55; f.rotation.z = a; g.add(f); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g;
}
const arrows = [makeArrow(), makeArrow(), makeArrow()];
const cat = makeCat(); scene.add(cat.root);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const globe = new THREE.Group(); scene.add(globe);
{
  const gt = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#4f9be8'; g.fillRect(0, 0, w, h); g.fillStyle = '#6cc46a'; const r = rng(4);
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * w, 40 + r() * 170, 30 + r() * 50, 18 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); });
  const e = mesh(new THREE.SphereGeometry(1.0, 40, 24), std('#ffffff', { map: gt }), true, false); globe.add(e); globe.userData.e = e;
}
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [16, 10, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [16, 10, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
const v3 = new THREE.Vector3();
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [, name, a0, a1, t0, t1] = sc;
  if (!['s1', 's3', 's5', 's7', 's9', 'twist'].includes(name)) return;
  const p = prog(sc, lt), twist = name === 'twist';
  const v = String(Math.round(lerp(a0, a1, p))), temp = Math.round(lerp(t0, t1, twist ? smooth((lt - 1.2) / 2.6) : p));
  const nSun = twist ? Math.max(1, 10 - Math.floor(clamp((lt - 1.2) / 2.4) * 9.99)) : 10;
  const x = 34, y = 560;
  txt('射空的箭', x, y, 48, '#fff', INK, 8, 'left');
  txt('M I S S E D', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(v, x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(v).width;
  txt('支', x + w + 12, y + 130, 44, '#fff', INK, 8, 'left');
  [`天上太阳: ${nSun} 个`, `地面温度: ${temp}°C`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, i === 1 && temp >= 100 ? '#ffe14a' : '#fff', INK, 7, 'left'));
  ctx.fillStyle = twist ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 220, 48, 24); ctx.fill();
  txt(twist ? '刚刚好' : '+1 没射中', x + 110, y + 305, 30, '#fff');
}
function drawCaption(sc, lt) {
  const cap = sc[6], en = sc[7]; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.s9], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 50; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 地面随温度变化 (h: 0 正常 → 1 烤焦)
function setHeat(h, gt) {
  grassMat.color.copy(mix3(['#7cc95a', '#c9c75a', '#d9a35a', '#b77a4a'], h)); hillMat.color.copy(mix3(['#8fd468', '#d2cf62', '#ddaa60', '#c08450'], h));
  leafMat.color.copy(mix3(['#4fbf6a', '#b9c04a', '#e8904a', '#8a5a3c'], h));
  crackMat.opacity = clamp((h - 0.55) / 0.35);
  const dry = clamp((h - 0.35) / 0.55);
  river.scale.x = Math.max(0.02, 1 - dry); riverMat.color.copy(C('#5fb2ef').lerp(C('#a88a6a'), clamp(dry * 1.2)));
  setSky(mix3(['#79b6f0', '#8fbfea', '#ffb46a', '#ff7a4a'], h).getStyle(), mix3(['#cfe6fb', '#fff0c8', '#ffe0a0', '#ffd27a'], h).getStyle());
  hemi.color.copy(mix3(['#fff2f6', '#fff0d8', '#ffe0b0'], h)); sun.color.copy(mix3(['#fff0e0', '#ffe2b0', '#ffc880'], h));
  heat.uniforms.uAmt.value = clamp(h * 1.3);
  flowers.forEach((f, i) => { f.visible = h < 0.4; f.position.y = f.userData.y + 0.04 * Math.abs(Math.sin(gt * 3 + i)); });
  trees.forEach(t => { t.rotation.z = 0.03 * Math.sin(gt * 1.5 + t.userData.ph); });
}
function steamAt(x, z, spread, amt, gt) {
  steam.forEach((p, i) => { const u = (gt * 0.4 + i / steam.length) % 1;
    p.visible = amt > 0; p.position.set(x + Math.sin(i * 2.7) * spread * 0.5 + 0.3 * Math.sin(gt * 2 + i), 0.2 + u * 4, z + Math.cos(i * 1.9) * spread);
    p.material.opacity = 0.55 * amt * Math.sin(Math.PI * u); p.scale.setScalar(0.6 + 1.4 * u); });
}

// ------------------------------------------------------------------ 太阳布置 / 拉弓射箭
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
function placeSuns(gt, lt, sc, opts = {}) {
  suns.forEach((s, i) => {
    const [hx, hy, hz] = SUN_HOME[i]; let x = hx, y = hy + 0.8 * Math.sin(gt * 1.6 + i), z = hz;
    let mode = 'normal';
    if (opts.dodge) { const d = opts.dodge(i); x += d[0]; y += d[1]; if (d[2]) mode = d[2]; }
    if (opts.line) { const k = smooth(opts.line); x = lerp(x, (i - 4.5) * 3.4, k); y = lerp(y, 19 + 1.2 * Math.sin(gt * 6 + i), k); z = lerp(z, -44, k); if (k > 0.5) mode = (Math.floor(gt * 3 + i) % 2) ? 'tease' : 'wink'; }
    if (opts.home) { const k = opts.home(i); const tx = -9 + ((i % 3) - 1) * 4.0, ty = 13 + Math.floor(i / 3) * 3.2, tz = -50;
      x = lerp(x, tx, k); y = lerp(y, ty, k) + Math.sin(k * Math.PI) * 6; z = lerp(z, tz, k); s.scale.setScalar(lerp(1, 0.45, k)); if (k > 0 && k < 1) mode = 'happy'; }
    else if (!opts.keepScale) s.scale.setScalar(1);
    if (opts.mode) mode = opts.mode(i, mode);
    s.position.set(x, y, z); s.visible = true;
    s.lookAt(camera.position); s.userData.rays.rotation.z = gt * 0.8 + i;
    s.userData.face.material.map = sunFaces[mode];
  });
}
// 每次出箭: 拉弓 0.45s → 放箭 → 箭飞 0.8s, 目标太阳在 0.45s 时往旁边一闪 (躲开)
function shotState(sc, lt) {
  const rel = sc[8], tg = sc[9]; let draw = 0.35, active = -1;
  rel.forEach((r, k) => { if (lt > r - 0.5 && lt < r) { draw = smooth((lt - (r - 0.5)) / 0.4); active = k; } });
  return { draw, rel, tg };
}
function updateBow(draw) {
  const a = new THREE.Vector3(0, -0.84 + BOW_R, BOW_R), b = new THREE.Vector3(0, -0.84 + BOW_R, -BOW_R);
  archer.arms[0].localToWorld(a); archer.arms[0].localToWorld(b);
  const hand = new THREE.Vector3(0, -0.84, 0); archer.arms[1].localToWorld(hand);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const pull = mid.clone().lerp(hand, draw);
  stringGeo.setFromPoints([a, pull, b]); bowString.visible = true;
  return { mid, pull };
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(sc, lt, gt) {
  const [dur, name] = sc;
  land.visible = false; stage.visible = false; globe.visible = false;
  archer.root.visible = false; xihe.root.visible = false; cat.root.visible = false; bowString.visible = false;
  suns.forEach(s => s.visible = false); arrows.forEach(a => a.visible = false); hearts.forEach(h => h.visible = false); steam.forEach(p => p.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  archer.root.position.set(0, 0, 0); archer.root.rotation.set(0, 0, 0); archer.root.scale.setScalar(1);
  xihe.root.position.set(0, 0, 0); xihe.root.rotation.set(0, 0, 0); xihe.root.scale.setScalar(1);
  archer.root.userData.baseY = 0; xihe.root.userData.baseY = 0;
  hemi.intensity = 1.5; sun.intensity = 2.4; heat.uniforms.uAmt.value = 0; camera.fov = 42; egg.visible = false;
  let camPos = [1.2, 3.0, 12.5], camTgt = [0, 7.5, -30];
  const shots = ['s1', 's3', 's5', 's7', 's9'].includes(name);
  if (name === 'title' || shots || name === 'twist') {
    land.visible = true; fusang.visible = name === 'twist';
    const p = prog(sc, lt);
    const hMap = { title: [0, 0], s1: [0, 0.12], s3: [0.12, 0.35], s5: [0.35, 0.6], s7: [0.6, 0.8], s9: [0.8, 1.0] };
    let h = name === 'twist' ? lerp(1, 0, smooth((lt - 1.2) / 2.6)) : lerp(...hMap[name], p);
    setHeat(h, gt);
    // 后羿: 站在山坡上, 朝左后方的太阳拉弓
    archer.root.position.set(-0.25, 2.2, 0); archer.root.userData.baseY = 2.2; archer.root.rotation.y = Math.PI - 0.6 * 0;
    const st = shots ? shotState(sc, lt) : { draw: 0, rel: [], tg: [] };
    let look = 0, shock = false;
    st.rel.forEach(r => { if (lt > r + 0.75 && lt < r + 1.5) { look = smooth((lt - r - 0.75) / 0.25) * (1 - smooth((lt - r - 1.3) / 0.2)); shock = true; } });
    if (name === 's9' && lt > 2.3) { look = 1; shock = true; }
    if (name === 'title') { const tn = smooth((lt - 0.8) / 0.5); archer.root.rotation.y = Math.PI - 0.55 - 2.2 * tn; archer.update(lt, tn > 0.5 ? { wave: true, headYaw: 0 } : { aim: 0.6, draw: 0.4, headPitch: -0.3 }); }
    else if (name === 'twist') { archer.root.position.x = 1.2; archer.root.rotation.y = lerp(Math.PI, 0.35, smooth((lt - 0.2) / 0.6)); archer.update(lt, { headYaw: -0.6, headPitch: -0.3, wave: lt > 3.8 }); }
    else { archer.root.rotation.y = Math.PI - 0.55 - 2.1 * look;
      archer.update(lt, look > 0.3 ? { shock, headYaw: 0 } : { aim: 0.6, draw: st.draw, headPitch: -0.3 }); }
    archer.root.updateMatrixWorld(true);
    if (name !== 'twist') { const { mid, pull } = updateBow(st.draw);
      // 搭在弦上的箭 (拉弓时)
      if (shots && st.draw > 0.36) { const a = arrows[2]; a.visible = true; a.position.copy(pull).lerp(mid, 0.5); a.lookAt(mid.clone().multiplyScalar(2).sub(pull)); }
      // 飞出去的箭
      st.rel.forEach((r, k) => {
        const u = (lt - r) / 0.8; if (u < 0 || u > 1.6) return;
        const a = arrows[k]; a.visible = true; const tgt = new THREE.Vector3(...SUN_HOME[st.tg[k]]);
        const end = tgt.clone().sub(mid).multiplyScalar(1.4).add(mid);
        a.position.copy(mid).lerp(end, u); a.lookAt(end);
      });
    }
    if (name === 'twist') { bowString.visible = false; }
    placeSuns(gt, lt, sc, {
      dodge: i => { let dx = 0, dy = 0, m = null;
        st.rel.forEach((r, k) => { if (st.tg[k] !== i) return; const u = lt - r;
          const d = smooth((u - 0.3) / 0.15) * (1 - smooth((u - 1.0) / 0.4)); const sx = (i % 2 ? 1 : -1) * 4.5; dx += sx * d; dy += 1.5 * d;
          if (u > 0.5 && u < 1.6) m = name === 's1' ? 'wink' : (u > 0.9 ? 'tease' : 'wink'); });
        if (name === 'title') m = (Math.floor(gt * 1.5 + i) % 4 === 0) ? 'wink' : null;
        return [dx, dy, m]; },
      line: name === 's9' ? clamp((lt - 2.1) / 0.6) : 0,
      home: name === 'twist' ? (i => i === 4 ? 0 : smooth((lt - 1.2 - (i < 4 ? i : i - 1) * 0.22) / 0.9)) : null,
      mode: name === 'twist' ? ((i, m) => (i === 4 ? 'happy' : m)) : null,
    });
    st.rel.forEach((r, k) => L(() => { const tgt = new THREE.Vector3(...SUN_HOME[st.tg[k]]); const [x, y] = projW(tgt); pop('没中！', clamp(x, 200, 880), clamp(y + 120, 200, 1200), 64, '#ff3d6e', lt - r - 0.6); }));
    // 猫: 越热越扁 (晒成猫饼)
    cat.root.position.set(name === 'twist' ? 2.5 : 1.7, 2.2, 1.9); cat.root.rotation.y = -0.4;
    const flat = name === 'twist' ? lerp(1, 0, smooth((lt - 1.5) / 2)) : clamp((h - 0.3) / 0.6);
    cat.update(gt, { dropY: shots || name === 'title' ? drop(lt) : 0, ears: flat, mouth: flat > 0.3 ? 'o' : 'w', eyes: name === 'twist' && lt > 3.5 ? 'happy' : (flat > 0.6 ? 'half' : 'normal'), yaw: 0.3 * Math.sin(lt * 2), hop: name === 'twist' && lt > 3.5 ? 1 : 0 });
    cat.root.scale.set(0.55 * (1 + 0.35 * flat), 0.55 * (1 - 0.4 * flat), 0.55 * (1 + 0.3 * flat));
    camPos = [1.2, 3.0, 12.5]; camTgt = [0, 7.5, -30];
    if (name === 's3') L(() => { const [x, y] = proj(trees[0], [0, 3.6, 0]); pill('草和树叶变黄', clamp(x, 220, 860), y, 40, ORANGE, '#fff', lt - 1.2); });
    if (name === 's5') { steamAt(4.6, -6, 3, smooth((lt - 0.3) / 0.6), gt); L(() => { const [x, y] = projW(new THREE.Vector3(4.0, 2, -6)); pill('河水在蒸发', clamp(x, 220, 860), y, 40, SKY, '#fff', lt - 1.0); }); }
    if (name === 's7' || name === 's9') {
      egg.visible = true; const ck = name === 's9' ? 1 : smooth((lt - 0.3) / 2.0);
      eggWhite.material.color.copy(C('#f4f0ff').lerp(C('#ffffff'), ck)); eggWhite.scale.set(1 + 0.1 * Math.sin(gt * 20) * (1 - ck), 1, 1);
      yolk.position.y = 0.05 + 0.01 * Math.sin(gt * 30);
      if (name === 's7') { camPos = [-0.2, 3.2, 11.5]; camTgt = [-0.5, 7.5, -30]; L(() => { const [x, y] = proj(egg, [0, 0.4, 0]); pill('滋滋滋——', clamp(x, 220, 860), y - 30, 42, ORANGE, '#fff', lt - 1.0); }); }
    }
    if (name === 's9') L(() => pop('略略略～', 540, 300, 96, ORANGE, lt - 2.5));
    if (name === 'title') { /* 标题卡在后面画 */ }
    if (name === 'twist') {
      xihe.root.position.set(-0.2, 2.2, 1.3); xihe.root.userData.baseY = 2.2; xihe.root.rotation.y = 0.5; xihe.update(lt, { wave: lt > 0.6 && lt < 3.4, headYaw: -0.5, headPitch: -0.35 });
      xihe.root.position.y += (1 - bounce(clamp(lt / 0.8))) * 4;
      L(() => pop('孩子们，回家啦！', 560, 380, 66, PINK, lt - 0.8));
      L(() => { const [x, y] = proj(fusang, [0, 24, 0]); pill('扶桑树：太阳们的家', clamp(x, 260, 820), Math.max(260, y), 40, ORANGE, '#fff', lt - 2.0); });
      L(() => { const [x, y] = proj(suns[4], [0, -3.5, 0]); pill('今天我值班', clamp(x, 240, 840), y, 40, MINT, '#fff', lt - 3.6); });
    }
  } else if (name === 'why') {
    stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
    globe.visible = true; globe.position.set(0, 2.5, 0); globe.scale.setScalar(0.55); globe.userData.e.rotation.y = gt * 0.6;
    globe.userData.e.material.emissive.set('#ff5a2a'); globe.userData.e.material.emissiveIntensity = 0.3 * smooth((lt - 1.5) / 2);
    suns.forEach((s, i) => { s.visible = true; const a = i / 10 * Math.PI * 2 + lt * 0.5; s.position.set(Math.cos(a) * 1.7, 2.5 + Math.sin(a) * 0.4, Math.sin(a) * 1.7 - 0.3); s.scale.setScalar(0.12); s.lookAt(camera.position); s.userData.face.material.map = sunFaces.normal; s.userData.rays.rotation.z = gt; });
    cat.root.position.set(1.5, 0, 1.3); cat.root.rotation.y = -0.4; cat.root.scale.setScalar(0.42);
    cat.update(gt, { dropY: drop(lt), yaw: -0.4, look: -0.8, mouth: 'o', ears: 0.5 });
    ['温度≈阳光的四次方根：10倍阳光 → 约1.78倍温度', '粗算地表平均会超过200°C，海洋会慢慢蒸干', '金星阳光只比地球多约1.9倍，表面就有约464°C']
      .forEach((s, i) => L(() => pill(s, 540, 300 + i * 120, 34, '#ffffff', INK, lt - 0.3 - i * 1.0)));
    camPos = [0, 2.4, 10]; camTgt = [0, 2.0, 0]; camera.fov = 30;
  } else if (name === 'end') {
    stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
    cat.root.scale.setScalar(0.65); cat.root.position.set(0.8, 0, 0.6); cat.root.rotation.y = -0.4;
    cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
    archer.root.scale.setScalar(0.7); archer.root.position.set(-0.7, 0, 0.2); archer.root.rotation.y = 0.4; archer.update(lt, { wave: true, headYaw: 0.3 });
    suns[0].visible = true; suns[0].position.set(1.5, 3.3 + 0.15 * Math.sin(gt * 2), -0.5); suns[0].scale.setScalar(0.3); suns[0].lookAt(camera.position); suns[0].userData.face.material.map = sunFaces.happy; suns[0].userData.rays.rotation.z = gt;
    hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
    camPos = [0, 2.2, 12.5]; camTgt = [0, 3.2, 0]; camera.fov = 30;
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { s9: 0.05 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  // 先定镜头 (太阳要朝向镜头)
  const { camPos, camTgt } = setup(sc, lt, gt);
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) * (name === 's9' ? clamp((lt - 2.0) / 0.5) + 0.3 : 1);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  labels = []; setup(sc, lt, gt);   // 镜头定了以后再摆一次 (太阳朝向 + 标签投影都用新镜头)
  sun.target.position.set(0, 0, 0); sun.position.set(-4, 12, -6);
  sparkRoom.position.set(camTgt[0], 0, camTgt[2] * 0.3); petals.position.set(camTgt[0], 0, camTgt[2] * 0.3);
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; heat.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('假如后羿射日', 0, -55, 76, INK); txt('一个都没射中', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('天上只有一个太阳', 540, 470, 72, '#ffffff', '#c23f74', 12);
    txt('刚刚好', 540, 575, 84, '#ffe14a', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('你想要几个太阳？评论区说说 ↓', 540, 700, 48, INK, '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
