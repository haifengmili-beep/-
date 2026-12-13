// 《假如你家猫咪每分钟为你许一个愿》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 用户要求: 画面清晰 (不用景深, bloom 很轻), 不要弹幕, 不要左侧计数器 (分钟数用挂钟 + 小标签).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 字幕, 英文, 章节牌]
const SCENES = [
  [3.4, 'hook', '我家猫每分钟为我许一个愿\n一小时后，家里变成了这样', 'My cat makes a wish for me every minute. One hour later, this is my home.', ''],
  [2.8, 'title', '', '', ''],
  [3.6, 'm1', '第1分钟，她找不到发圈\n猫闭上眼睛，许了个愿', 'Minute 1: she can\'t find her hair tie. The cat closes its eyes and makes a wish.', '第一章 · 许愿'],
  [3.4, 'm2', '第2分钟，奶茶喝完了\n它又许了一个', 'Minute 2: her milk tea is gone. Another wish.', ''],
  [3.4, 'm3', '她说：“今天运气真好”\n她不知道，这是猫许的愿', 'She says: "I\'m so lucky today." She doesn\'t know the cat wished for it.', ''],
  [3.4, 'm10', '第10分钟，她累得叹气\n它许了一屋子气球', 'Minute 10: she sighs, exhausted. It wishes for a room full of balloons.', ''],
  [3.4, 'rush', '愿望越许越快\n它头上的星星，越来越暗', 'Faster and faster. The star on its head grows dimmer.', ''],
  [3.4, 'climax', '第60分钟\n星星，灭了', 'Minute 60. The star goes out.', ''],
  [5.0, 'tired', '她第一次，低头看它\n60个愿望，没有一个是给自己的', 'For the first time, she looks at it. Sixty wishes, not one for itself.', ''],
  [6.0, 'why', '猫不会真的许愿\n但它每天都在用小动作对你好', 'Cats can\'t really make wishes, but they show love in small ways every day.', '第二章 · 真相'],
  [5.0, 'home', '原来所有的好运，都是它\n这一次，换她为它许愿', 'All that luck was the cat. This time, she makes a wish for it.', '第三章 · 换我许愿'],
  [3.6, 'callback', '这一次，她看见了它\n它慢慢眨眼：我很放心你', 'This time, she sees it. It slow-blinks back: I feel safe with you.', ''],
  [3.6, 'end', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1)[0];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', GOLD = '#f2a516';

// ------------------------------------------------------------------ renderer (清晰: 无景深, bloom 很轻)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 0.97); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

const glowTex = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,226,120,0.75)'); gr.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
function star3(c, s, depth = 0.04) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.045 : 0.11, a = i * Math.PI / 5 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const m = mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), std(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.35 }));
  m.geometry.center(); m.scale.setScalar(s); return m;
}

// ------------------------------------------------------------------ 客厅: 粉紫墙 + 焦糖木地板 + 窗 + 猫耳挂钟 + 小桌 + 沙发
const room = new THREE.Group(); scene.add(room);
const WIN = {};
let windowMat, curtains = [], hourHand, minHand, rainPlane;
const TABLE = [-0.35, 0, -0.75];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallTex = (base) => canvasTex(256, 256, (g, w, h) => {   // 粉紫墙 + 小星星墙纸
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(base.length * 7);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 5; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.sin(a), y - rr * Math.cos(a)); } g.fill(); }
  });
  const bw = wallTex('#f2a7c3'); bw.wrapS = bw.wrapT = THREE.RepeatWrapping; bw.repeat.set(5, 3);
  const sw = wallTex('#b99ae6'); sw.wrapS = sw.wrapT = THREE.RepeatWrapping; sw.repeat.set(3, 3);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: bw }), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const wl = mesh(new THREE.PlaneGeometry(10, 9), std('#ffffff', { map: sw }), false, true); wl.rotation.y = -sx * Math.PI / 2; wl.position.set(sx * 3.8, 4.5, 1.6); room.add(wl); }
  const skirting = box(16, 0.16, 0.06, '#ffffff', 0.02); skirting.position.set(0, 0.08, -3.37); room.add(skirting);
  // 窗外: 早上 / 下雨 / 傍晚
  const drawWindow = (mode) => canvasTex(512, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    const sky = { day: ['#7fc0f5', '#d6ecfb'], rain: ['#8d9cc4', '#c3cde6'], dusk: ['#ff8f7a', '#ffd38a'] }[mode];
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (mode === 'day') {
      g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[300, 80], [420, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
    } else if (mode === 'rain') {
      g.fillStyle = '#e3e8f4'; for (const [x, y] of [[110, 70], [300, 60], [440, 110]]) { g.beginPath(); g.ellipse(x, y, 90, 34, 0, 0, 7); g.ellipse(x + 40, y - 20, 50, 30, 0, 0, 7); g.fill(); }
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 270, 60, 0, 7); g.fill(); }
    const cols = mode === 'rain' ? ['#c99bb0', '#9aa8d0', '#c8b48a', '#8fb3a0', '#a99bc8'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { const lit = r() < 0.55; g.fillStyle = mode !== 'day' && lit ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  for (const m of ['day', 'rain', 'dusk']) WIN[m] = drawWindow(m);
  windowMat = new THREE.MeshBasicMaterial({ map: WIN.day });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  const rainT = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const r = rng(5); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 30); g.stroke(); }
  });
  rainT.wrapS = rainT.wrapT = THREE.RepeatWrapping; rainT.repeat.set(2, 1.6);
  rainPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), new THREE.MeshBasicMaterial({ map: rainT, transparent: true, depthWrite: false }));
  rainPlane.position.set(-1.9, 3.25, -3.37); room.add(rainPlane);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 猫耳挂钟 (分钟数就看它)
  const clock = new THREE.Group(); clock.position.set(1.1, 3.55, -3.34); room.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 40), std('#ffd76a')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const faceT = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.fillStyle = '#6b4134'; g.font = `bold 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [[12, 0], [3, 1], [6, 2], [9, 3]].forEach(([n, k]) => { const a = k * Math.PI / 2; g.fillText(String(n), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); });
    for (let k = 0; k < 12; k++) { if (k % 3 === 0) continue; const a = k * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, 6, 0, 7); g.fill(); }
  });
  const cface = new THREE.Mesh(new THREE.CircleGeometry(0.44, 40), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.7 })); cface.position.z = 0.055; clock.add(cface);
  hourHand = new THREE.Group(); hourHand.position.z = 0.07; clock.add(hourHand);
  const hh = box(0.06, 0.24, 0.02, '#42263f', 0.01); hh.position.y = 0.1; hourHand.add(hh);
  minHand = new THREE.Group(); minHand.position.z = 0.08; clock.add(minHand);
  const mh = box(0.04, 0.36, 0.02, '#a98fdc', 0.01); mh.position.y = 0.17; minHand.add(mh);
  for (const sx of [-1, 1]) {   // 猫耳朵
    const ear = mesh(new THREE.ConeGeometry(0.2, 0.36, 4), std('#f294b5')); ear.rotation.y = Math.PI / 4; ear.position.set(sx * 0.32, 0.5, 0); ear.rotation.z = -sx * 0.35; clock.add(ear);
  }
  // 珊瑚色沙发 (左后)
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 小矮桌 (奶茶放在上面)
  const tb = box(1.1, 0.1, 0.7, '#fff6ea', 0.04); tb.position.set(TABLE[0], 0.42, TABLE[2]); room.add(tb);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(0.08, 0.38, 0.08, '#f6cf78', 0.02); l.position.set(TABLE[0] + sx * 0.46, 0.19, TABLE[2] + sz * 0.27); room.add(l); }
  // 地毯
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#fff0b8'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#d9ccf5'), false, true); rug2.position.set(0.0, 0.018, 0.6); room.add(rug2);
  // 绿植 (右后)
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -2.4); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -2.4); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
function setClock(h, m) { minHand.rotation.z = -m / 60 * Math.PI * 2; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }

const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色: 造型 D
// 小猫放进两层包装: catWrap (位置 + 朝向) → begPiv (绕后腿抬起前身: 合爪许愿) → cat.root
const catWrap = new THREE.Group(); scene.add(catWrap);
const begPiv = new THREE.Group(); begPiv.position.z = -1.0; catWrap.add(begPiv);
const cat = makeCatFor('D'); cat.root.position.z = 1.0; begPiv.add(cat.root);
const starHead = cat.head;                                     // 头上的两颗星星 = 许愿的“电量”
const starMats = starHead.children.map(m => m.material);
const starCols = starMats.map(m => m.color.clone());
const DEAD = new THREE.Color('#9d93ad');
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
glow.position.set(-0.05, 0.02, 0.1); starHead.add(glow);
const starLight = new THREE.PointLight('#ffe39a', 0, 2.5, 1.5); starLight.position.set(0.2, 0.3, 0.3); starHead.add(starLight);
function setStar(g, dead = 0) {
  starMats.forEach((m, i) => { m.color.copy(starCols[i]).lerp(DEAD, dead); m.emissive.copy(m.color); m.emissiveIntensity = 0.3 * (1 - dead) + 1.1 * g; });
  glow.material.opacity = 0.75 * clamp(g); glow.scale.setScalar(0.2 + 0.85 * g); starLight.intensity = 0.9 * g;
}
const girl = makeGirl('D'); scene.add(girl.root);

// ------------------------------------------------------------------ 愿望变出来的东西
const props = new THREE.Group(); scene.add(props);
const R = rng(77);
const BCOL = ['#ff8fab', '#c9b3ee', '#ffd76a', '#86bdf0', '#89cfa6', '#ffffff', '#f59a7a', '#a98fdc'];
// 1) 紫色发圈 (第一个愿望; 结尾戴在尾巴上)
const scrunchie = mesh(new THREE.TorusGeometry(0.11, 0.055, 10, 22), std('#a98fdc', { roughness: 0.6 })); props.add(scrunchie);
const tailScr = mesh(new THREE.TorusGeometry(0.09, 0.05, 10, 22), std('#a98fdc', { roughness: 0.6 }));
{ const seg = cat.raw.chains[0].segs[2]; seg.add(tailScr); tailScr.rotation.x = Math.PI / 2; }
// 2) 奶茶
const tea = new THREE.Group(); tea.position.set(TABLE[0] + 0.2, 0.47, TABLE[2] + 0.05); room.add(tea);
const teaLiquid = mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.44, 24).translate(0, 0.22, 0), std('#e2b48c', { roughness: 0.5 }));
teaLiquid.position.y = 0.02; tea.add(teaLiquid);
const boba = []; for (let i = 0; i < 9; i++) { const b = mesh(new THREE.SphereGeometry(0.035, 10, 8), std('#4a2c2c', { roughness: 0.3 })); const a = i * 2.4; b.position.set(Math.cos(a) * 0.07, 0.06 + (i % 3) * 0.04, Math.sin(a) * 0.07); tea.add(b); boba.push(b); }
{
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  cup.position.y = 0.25; tea.add(cup);
  const lid = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 24), std('#ffffff')); lid.position.y = 0.51; tea.add(lid);
  const band = mesh(new THREE.CylinderGeometry(0.162, 0.155, 0.12, 24), std('#c9b3ee')); band.position.y = 0.3; tea.add(band);
  const straw = box(0.045, 0.5, 0.045, '#ff8fab', 0.02); straw.position.set(0.04, 0.7, 0); straw.rotation.z = -0.2; tea.add(straw);
  tea.scale.setScalar(1.5);
}
function setTea(level, gt) {
  teaLiquid.scale.y = Math.max(0.02, level); teaLiquid.visible = level > 0.03;
  boba.forEach((b, i) => { b.visible = level > 0.05 || i < 3; b.position.y = 0.05 + (i % 3) * 0.04 + (level > 0.1 ? 0.015 * Math.sin(gt * 3 + i) : 0); });
}
// 3) 星星伞
const umbrella = new THREE.Group(); scene.add(umbrella);
const canopy = new THREE.Group(); canopy.position.y = 1.05; umbrella.add(canopy);
{
  const cm = new THREE.MeshStandardMaterial({ map: patTex('star', '#c9b3ee', ['#ffffff', '#ffd76a']), roughness: 0.7, side: THREE.DoubleSide });
  const c = mesh(new THREE.ConeGeometry(0.95, 0.4, 8, 1, true), cm); canopy.add(c);
  const tip = box(0.05, 0.14, 0.05, '#ffd76a', 0.02); tip.position.y = 0.26; canopy.add(tip);
  for (let i = 0; i < 8; i++) { const r_ = mesh(new THREE.SphereGeometry(0.035, 8, 6), std('#ffd76a')); const a = i / 8 * Math.PI * 2; r_.position.set(Math.cos(a) * 0.95, -0.2, Math.sin(a) * 0.95); canopy.add(r_); }
  const stick = box(0.04, 1.15, 0.04, '#ffffff', 0.015); stick.position.y = 0.5; umbrella.add(stick);
  const hook = mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 16, Math.PI), std('#ffd76a')); hook.position.set(0.07, -0.05, 0); hook.rotation.z = Math.PI; umbrella.add(hook);
}
// 4) 气球
const balloons = [];
for (let i = 0; i < 34; i++) {
  const g = new THREE.Group(); props.add(g);
  const c = BCOL[i % BCOL.length];
  const b = mesh(new THREE.SphereGeometry(0.27, 20, 14), std(c, { roughness: 0.35, emissive: new THREE.Color(c), emissiveIntensity: 0.08 })); b.scale.y = 1.18; g.add(b);
  const k = mesh(new THREE.ConeGeometry(0.05, 0.08, 6), std(c)); k.position.y = -0.33; k.rotation.x = Math.PI; g.add(k);
  const s = box(0.012, 0.9, 0.012, '#ffffff', 0.004); s.position.y = -0.8; g.add(s);
  let x, z; do { x = -3.3 + R() * 6.6; z = -3.0 + R() * 4.2; } while (Math.abs(x) < 1.6 && z > -0.6);
  g.userData = { rest: [x, 2.7 + R() * 1.9, z], ph: R() * 7 };
  balloons.push(g);
}
// 5) 花
const flowers = [];
for (let i = 0; i < 12; i++) {
  const g = new THREE.Group(); props.add(g);
  const st_ = box(0.05, 0.5, 0.05, '#5aae73', 0.02); st_.position.y = 0.25; g.add(st_);
  const lf = box(0.18, 0.04, 0.08, '#7cc98a', 0.02); lf.position.set(0.08, 0.2, 0); lf.rotation.z = 0.4; g.add(lf);
  const pc = BCOL[(i * 3) % BCOL.length];
  for (let k = 0; k < 5; k++) { const p = mesh(new THREE.SphereGeometry(0.075, 10, 8), std(pc)); const a = k / 5 * Math.PI * 2; p.position.set(Math.cos(a) * 0.09, 0.56 + Math.sin(a) * 0.09, 0); p.scale.z = 0.5; g.add(p); }
  const ctr = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#ffd76a')); ctr.position.set(0, 0.56, 0.03); g.add(ctr);
  const a = i / 12 * Math.PI * 2; g.position.set(Math.cos(a) * 2.05, 0, 0.6 + Math.sin(a) * 1.9 - (Math.sin(a) > 0.5 ? 0.6 : 0));
  g.userData.ph = R() * 6; flowers.push(g);
}
// 6) 彩虹 (后墙前面)
const rainbow = new THREE.Group(); rainbow.position.set(0.9, 0.1, -3.1); props.add(rainbow);
['#ff6b7a', '#ffa86b', '#ffd76a', '#89cfa6', '#86bdf0', '#a98fdc'].forEach((c, i) => {
  const a = mesh(new THREE.TorusGeometry(2.4 - i * 0.16, 0.085, 8, 48, Math.PI), std(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.2 })); rainbow.add(a);
});
// 7) 蛋糕
const cake = new THREE.Group(); cake.position.set(1.95, 0, -0.9); props.add(cake);
{
  const t1 = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 32), std('#fff6ea')); t1.position.y = 0.17; cake.add(t1);
  const ic1 = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 32), std('#ff8fab')); ic1.position.y = 0.32; cake.add(ic1);
  const t2 = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 32), std('#c9b3ee')); t2.position.y = 0.49; cake.add(t2);
  const ic2 = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 32), std('#ffffff')); ic2.position.y = 0.62; cake.add(ic2);
  for (let i = 0; i < 6; i++) { const s = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#e8455f')); const a = i / 6 * Math.PI * 2; s.position.set(Math.cos(a) * 0.2, 0.68, Math.sin(a) * 0.2); cake.add(s); }
  const cd = box(0.05, 0.22, 0.05, '#86bdf0', 0.015); cd.position.y = 0.76; cake.add(cd);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.y = 0.92; fl.scale.setScalar(0.25); cake.add(fl); cake.userData.flame = fl;
}
// 8) 礼物盒 (从天上掉下来, 越堆越多)
const gifts = [];
for (let i = 0; i < 30; i++) {
  const g = new THREE.Group(); props.add(g);
  const s = 0.34 + R() * 0.3, c = BCOL[(i * 5 + 1) % BCOL.length], rc = BCOL[(i * 5 + 4) % BCOL.length];
  const bx = box(s, s * 0.85, s, c, 0.03); bx.position.y = s * 0.425; g.add(bx);
  const r1 = box(s * 0.18, s * 0.87, s + 0.01, rc, 0.01); r1.position.y = s * 0.425; g.add(r1);
  const r2 = box(s + 0.01, s * 0.87, s * 0.18, rc, 0.01); r2.position.y = s * 0.425; g.add(r2);
  for (const sx of [-1, 1]) { const bw_ = mesh(new THREE.ConeGeometry(0.06, 0.13, 4), std(rc)); bw_.rotation.z = sx * Math.PI / 2; bw_.position.set(sx * 0.06, s * 0.88, 0); g.add(bw_); }
  let x, z; do { x = -3.3 + R() * 6.6; z = -2.9 + R() * 4.6; } while (Math.abs(x - 0) < 1.3 && z > -0.4 && z < 1.8);
  g.userData = { rest: [x, i >= 18 ? 0.4 + R() * 0.2 : 0, z], s, ry: R() * 3 };
  gifts.push(g);
}
// 9) 星星雨
const fallStars = [];
for (let i = 0; i < 26; i++) { const s = star3(BCOL[(i * 3 + 2) % BCOL.length] === '#ffffff' ? '#ffd76a' : BCOL[(i * 3 + 2) % BCOL.length], 1.4 + R() * 1.2); props.add(s); s.userData = { x: -3.4 + R() * 6.8, z: -3 + R() * 4.4, ph: R(), sp: 0.5 + R() * 0.5 }; fallStars.push(s); }

const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4c8', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);

// ---- 道具的状态
function hideProps() {
  scrunchie.visible = false; tailScr.visible = false; umbrella.visible = false; rainPlane.visible = false;
  balloons.forEach(b => b.visible = false); flowers.forEach(f => f.visible = false); rainbow.visible = false; cake.visible = false;
  gifts.forEach(g => g.visible = false); fallStars.forEach(s => s.visible = false); hearts.forEach(h => h.visible = false);
  setTea(1, 0);
}
const STAR_W = new THREE.Vector3();
function starWorld() { starHead.updateMatrixWorld(true); return starHead.getWorldPosition(STAR_W).clone(); }
// 气球: from = 出生点 (星星), u0 = 每个气球的出生时间
function setBalloons(gt, mode, lt = 99, from = null, fall = 0) {
  balloons.forEach((g, i) => {
    const d = g.userData, [x, y, z] = d.rest;
    const t0 = 0.05 * i, u = mode === 'spawn' ? clamp((lt - t0) / 0.8) : 1;
    if (u <= 0) return;
    g.visible = true;
    const bob = 0.08 * Math.sin(gt * 1.6 + d.ph);
    const yy = lerp(y, 0.35 + 0.1 * (i % 3), smooth(fall * (0.8 + 0.2 * Math.sin(i)))) + bob * (1 - fall);
    if (mode === 'spawn' && u < 1) {
      const e = smooth(u);
      g.position.set(lerp(from.x, x, e), lerp(from.y, yy, e) + Math.sin(Math.PI * u) * 0.8, lerp(from.z, z, e));
      g.scale.setScalar(Math.max(0.05, back(u)));
    } else { g.position.set(x + 0.05 * Math.sin(gt * 0.9 + d.ph), yy, z); g.scale.setScalar(1); }
    g.rotation.z = 0.1 * Math.sin(gt * 1.3 + d.ph);
  });
}
function setFlowers(k, gt) { flowers.forEach((f, i) => { const u = clamp(k * 1.6 - i * 0.05); if (u <= 0) return; f.visible = true; f.scale.setScalar(Math.max(0.02, back(u))); f.rotation.z = 0.08 * Math.sin(gt * 2 + f.userData.ph); }); }
function setRainbow(k) { if (k <= 0) return; rainbow.visible = true; rainbow.children.forEach((a, i) => { const u = clamp(k * 1.5 - i * 0.08); a.scale.setScalar(Math.max(0.01, back(u))); a.visible = u > 0; }); }
function setCake(k, gt) { if (k <= 0) return; cake.visible = true; const u = clamp(k); cake.position.y = (1 - bounce(u)) * 4; cake.scale.setScalar(1); cake.userData.flame.scale.setScalar(0.22 + 0.04 * Math.sin(gt * 20)); }
// 礼物: 第 i 个在 t0 + i*gap 开始掉
function setGifts(lt, gap, n = 30, t0 = 0) {
  gifts.forEach((g, i) => {
    if (i >= n) return;
    const u = clamp((lt - t0 - i * gap) / 0.6); if (u <= 0) return;
    const d = g.userData; g.visible = true;
    g.position.set(d.rest[0], d.rest[1] + (1 - bounce(u)) * 6, d.rest[2]); g.rotation.set(0, d.ry + (1 - u) * 2, 0);
  });
}
function setStarRain(gt, k = 1) {
  fallStars.forEach((s, i) => {
    const d = s.userData, u = (gt * 0.35 * d.sp + d.ph) % 1;
    s.visible = k > 0; s.position.set(d.x, 6.5 - u * 6.8, d.z); s.rotation.set(0, gt * 2 + i, gt * 1.3 + i);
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
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 说话气泡: 白底深紫描边, 尾巴指向说话的人
function bubble(s, x, y, tx, ty, age, size = 54, life = 9) {
  if (age < 0 || age > life) return;
  const k = back(age / 0.3) * (age > life - 0.2 ? smooth((life - age) / 0.2) : 1);
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const bx = clamp(0, -x + 30 + w / 2, W - x - 30 - w / 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(bx - w / 2, -h / 2, w, h, h / 2);
  const ax = clamp(tx - x, bx - w / 2 + 50, bx + w / 2 - 50);
  ctx.moveTo(ax - 22, h / 2 - 2); ctx.lineTo(ax + (tx - x) * 0.25, h / 2 + 46); ctx.lineTo(ax + 22, h / 2 - 2);
  ctx.stroke(); ctx.fill();
  ctx.fillRect(ax - 20, h / 2 - 12, 40, 14);
  txt(s, bx, 3, size, INK);
  ctx.restore();
}
// 许愿的心声: 淡紫边的云朵气泡 + 两个小圆点连到许愿的人, 前面一颗小星星
function thought(s, x, y, tx, ty, age, size = 46, life = 9, col = '#a98fdc') {
  if (age < 0 || age > life) return;
  const k = back(age / 0.3) * (age > life - 0.2 ? smooth((life - age) / 0.2) : 1);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 2.0, h = size * 1.8;
  x = clamp(x, 30 + w / 2, W - 30 - w / 2);
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 2.6)); ctx.scale(k, k);
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = col; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  for (let i = 1; i <= 2; i++) { const u = i / 3, px = (tx - x) * u, py = h / 2 + (ty - y - h / 2) * u * 0.8, r = 18 - i * 5; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.stroke(); }
  drawStar(-w / 2 + size * 0.85, 2, size * 0.42, '#ffd76a', '#e0a020');
  txt(s, size * 0.35, 3, size, INK);
  ctx.restore();
}
function drawStar(x, y, r, fill, stroke = null, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + rr * Math.sin(a), y - rr * Math.cos(a)); }
  ctx.closePath(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = r * 0.25; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill();
}
// 愿望星光: 从 a 飞到 b 的一串小星星 (u: 0..1 飞行进度)
function trail(a, b, u, gt, col = '#ffe58a') {
  if (u <= 0 || u >= 1.4) return;
  const cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - 260;
  const P = s => { s = clamp(s); return [(1 - s) ** 2 * a[0] + 2 * (1 - s) * s * cx + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * cy + s * s * b[1]]; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 14; k++) {
    const s = u - k * 0.045; if (s < 0 || s > 1) continue;
    const [x, y] = P(s), r = (26 - k * 1.5) * (u > 1 ? clamp(1.4 - u) / 0.4 : 1);
    if (r <= 0) continue;
    ctx.globalAlpha = 1 - k / 14;
    drawStar(x + 6 * Math.sin(gt * 20 + k), y, r, col, null, gt * 6 + k);
  }
  ctx.restore();
  if (u > 0.95 && u < 1.35) {   // 到达: 一圈闪光
    const e = (u - 0.95) / 0.4;
    ctx.save(); ctx.globalAlpha = 1 - e; ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = 10 * (1 - e) + 2;
    ctx.beginPath(); ctx.arc(b[0], b[1], 30 + e * 140, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a_ = i / 8 * Math.PI * 2, r0 = 40 + e * 120; drawStar(b[0] + Math.cos(a_) * r0, b[1] + Math.sin(a_) * r0, 14 * (1 - e) + 3, '#ffe58a'); }
    ctx.restore();
  }
}
// 第 N 分钟: 小挂钟标签 (顶部, 每次换数字都弹一下)
function minuteTag(n, age, x = 540, y = 300, col = LAV) {
  if (age < 0) return;
  const k = back(age / 0.35);
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  const s = `第 ${n} 分钟`; ctx.font = `50px ${FONT}`; const w = ctx.measureText(s).width + 130;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -48, w, 96, 48); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(-w / 2 + 52, 0, 26, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 + 52, -15); ctx.lineTo(-w / 2 + 52, 0); ctx.lineTo(-w / 2 + 64, 7); ctx.stroke();
  txt(s, 30, 3, 50, INK);
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function speedLines(gt, k, seed = 3) {   // 漫画速度线
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, r0 = 640 + r() * 300, r1 = r0 + 240 + r() * 280;
    ctx.lineWidth = 3 + r() * 5;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 960 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function purrWaves(x, y, gt, n = 3) {   // 呼噜: 一圈圈小波浪
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((gt * 0.8) + i / n) % 1, r = 40 + u * 150;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.lineWidth = 8 - 5 * u;
    ctx.beginPath(); for (let a = -0.7; a <= 0.7; a += 0.05) { const rr = r + 6 * Math.sin(a * 30 + gt * 10); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawCaption(sc, lt, delays) {
  const [, , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - (delays ? delays[i] : i * 0.12); if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a4a', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2 + (delays ? delays.at(-1) : 0)) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 170); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#a98fdc'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}
// 愿望清单 (低谷): 一行行往上滚, 最后一行“给自己的：0”
const WISHES = ['希望她找到发圈', '希望她的奶茶永远是满的', '希望下雨天她总有伞', '希望她今天不累', '希望她身边开满花', '希望她每天都看到彩虹',
  '希望她有吃不完的蛋糕', '希望她收到好多礼物', '希望星星都落在她身边', '希望她睡个好觉', '希望她不被老板骂', '希望她……'];
const WNUM = [1, 2, 3, 10, 14, 18, 22, 26, 30, 41, 52, 60];
function wishList(lt) {
  if (lt < 0) return;
  const k = back(lt / 0.4);
  ctx.save(); ctx.translate(540, 820); ctx.scale(k, k); ctx.rotate(-0.02);
  ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.roundRect(-400, -470, 800, 900, 40); ctx.fill();
  ctx.strokeStyle = '#a98fdc'; ctx.lineWidth = 10; ctx.stroke();
  txt('星星的愿望清单', 0, -400, 58, INK);
  ctx.fillStyle = '#e8dcf8'; ctx.fillRect(-340, -350, 680, 5);
  ctx.save(); ctx.beginPath(); ctx.rect(-380, -340, 760, 560); ctx.clip();
  const scroll = Math.max(0, (lt - 0.5) * 300);
  WISHES.forEach((w, i) => {
    const y = -300 + i * 80 - Math.min(scroll, 80 * (WISHES.length - 7));
    txt(`${WNUM[i]}.`, -330, y, 40, '#a98fdc', null, 0, 'left'); txt(w, -230, y, 42, INK, null, 0, 'left');
  });
  ctx.restore();
  ctx.fillStyle = '#e8dcf8'; ctx.fillRect(-340, 240, 680, 5);
  if (lt > 1.7) { const a = back((lt - 1.7) / 0.4); ctx.save(); ctx.translate(0, 330); ctx.scale(a, a); txt('给自己的：0 个', 0, 0, 66, RED, '#ffffff', 10); ctx.restore(); }
  ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode) {
  const L = {
    day:  { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], win: 'day', sky: ['#79b6f0', '#cfe6fb'] },
    rain: { hemi: ['#eef0fa', '#b9a0c8', 1.55], sun: ['#eef2ff', 2.0], win: 'rain', sky: ['#8d9cc4', '#c3cde6'] },
    dusk: { hemi: ['#ffe6d6', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'] },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  windowMat.map = WIN[L.win]; setSky(...L.sky);
}

// ------------------------------------------------------------------ 小猫 / 主人的动作
const GIRL_SIT = [-0.85, 0, 0.45], CAT_POS = [0.75, 0, 0.95], CAT_YAW = -0.85;
// 许愿: t0 开始合爪闭眼, 星星越来越亮; t0+d 放出星光 (flyU 0→1), 之后放下爪子开心
function wishPhase(lt, t0, d = 0.8, fly = 0.4) {
  const up = smooth((lt - t0) / 0.3) * (1 - smooth((lt - t0 - d - fly - 0.15) / 0.35));
  const charge = smooth((lt - t0) / d);
  const flyU = (lt - t0 - d) / fly;
  const after = lt > t0 + d + fly;
  const g = flyU < 0 ? 0.25 + 0.75 * charge : flyU < 1 ? 1 : lerp(1, 0.25, smooth((lt - t0 - d - fly) / 0.5));
  return { beg: up, glow: g, flyU, after, eyes: up > 0.4 && !after ? 'closed' : after ? 'happy' : 'normal' };
}
function placeCat(pos, yaw, gt, o = {}) {
  catWrap.visible = true; catWrap.position.set(pos[0], pos[1], pos[2]); catWrap.rotation.set(0, yaw, o.roll || 0);
  const beg = o.beg || 0;
  // 前移 1.0 抵消 begPiv 的偏移: catWrap 原点 = 猫的前爪位置
  begPiv.position.set(0, 0, -1.0); begPiv.rotation.x = -0.62 * beg;
  cat.update(gt, { ...o, pitch: (o.pitch || 0) + 0.5 * beg, holdHead: false });
  if (beg > 0) cat.raw.legs.forEach((l, i) => { const sx = i ? 1 : -1; l.rotation.x = lerp(l.rotation.x, -1.25 + 0.06 * Math.sin(gt * 5), beg); l.rotation.z = -sx * 0.32 * beg; });
  else cat.raw.legs.forEach(l => { l.rotation.z = 0; });
  setStar(o.glow ?? 0.25, o.dead || 0);
}
function sitGirl(gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...GIRL_SIT); girl.root.rotation.set(0, 0.95, 0);
  girl.update(gt, { sitFloor: 1, keepPos: true, armLX: -0.5, armRX: -0.5, ...o });
}
const PRAY = { armLX: -1.25, armRX: -1.25, armLZ: 0.42, armRZ: -0.42 };   // 合手许愿
const slowBlink = (lt, t0) => { const u = (lt - t0) / 1.2; return u < 0 || u > 1 ? 'normal' : u < 0.25 || u > 0.75 ? 'half' : 'closed'; };

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null, dim = 0;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const HOOKCAM = { camPos: [0.3, 3.5, 11.6], camTgt: [0.0, 1.6, -0.2], fov: 46 };
const SH = {
  girl: { camPos: [-0.15, 1.85, 5.0], camTgt: [-0.85, 1.4, 0.45], fov: 36 },
  cat: { camPos: [1.55, 2.0, 8.4], camTgt: [0.65, 1.45, 0.6], fov: 34 },
  two: { camPos: [0.0, 2.2, 8.4], camTgt: [-0.05, 1.3, 0.2], fov: 42 },
};
const TWO = { camPos: [0.1, 2.1, 7.6], camTgt: [-0.05, 1.25, 0.3], fov: 42 };
const girlMouth = () => proj(girl.headG, [0, 0.3, 0.4]);
const catHead = () => proj(cat.raw.headPivot, [0, 0.5, 0.5]);
const starScr = () => proj(starHead, [0, 0, 0]);

// 全满的屋子 (钩子 / 高潮 / 低谷 共用)
function fullRoom(gt, giftLt = 99, gap = 0.06, fall = 0, stars = 1) {
  setBalloons(gt, 'rest', 99, null, fall); setFlowers(1, gt); setRainbow(1); setCake(1, gt);
  setGifts(giftLt, gap); if (stars) setStarRain(gt);
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; catWrap.visible = false; girl.root.visible = false;
  hideProps(); dim = 0;
  catWrap.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null;
  lighting(name === 'home' || name === 'callback' ? 'dusk' : name === 'm3' ? 'rain' : 'day');
  setClock(8, 0);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  let camPos = TWO.camPos, camTgt = TWO.camTgt, shot = 0, shake = 0;
  camera.fov = TWO.fov;
  switch (name) {
    case 'hook': {   // ① 猫特写: 闭眼许愿, 星光飞出画外 ② 急拉开 (reveal): 满屋礼物, 礼物还在掉, 女孩目瞪口呆
      setClock(9, 0);
      fullRoom(gt, lt + 1.1, 0.06);
      const rev = smooth((lt - 1.3) / 0.8);
      sitGirl(gt, { shock: true, armsUp: lt > 1.9, headYaw: lt > 1.3 ? -0.7 + 0.3 * Math.sin(gt * 3) : -0.7 });
      placeCat(CAT_POS, lerp(CAT_YAW + 0.5, CAT_YAW, rev), gt, { beg: 1, glow: 0.75 + 0.25 * Math.abs(Math.sin(gt * 7)), eyes: 'closed', ears: 0.2 });
      const C = SH.cat, Hc = HOOKCAM;
      camPos = C.camPos.map((v, k) => lerp(v, Hc.camPos[k], rev)); camTgt = C.camTgt.map((v, k) => lerp(v, Hc.camTgt[k], rev)); camera.fov = lerp(C.fov, Hc.fov, rev);
      if (lt > 1.3) { shot = 1.3; shake = 0.035 * (1 - smooth((lt - 2.2) / 0.8)); }
      L(() => { for (let k = 0; k < 3; k++) { const u = ((lt + k * 0.37) % 1.1) / 0.6; trail(starScr(), lt < 1.3 ? [-80 + k * 30, 200 + k * 260] : [180 + k * 360, 560 + (k % 2) * 160], u, gt); } });
      L(() => { if (lt > 1.6) { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('？！', x, y - 20, 100, RED, lt - 1.6); } });
      capDelays = [0.1, 1.5];
      break;
    }
    case 'title': {
      placeCat([0.0, 0, 1.2], -0.2, gt, { glow: 0.55 + 0.3 * Math.abs(Math.sin(gt * 3)), tilt: 0.25 * Math.sin(lt * 2.4), yaw: 0.15 * Math.sin(lt * 1.3), eyes: (lt % 1.6) > 1.2 ? 'half' : 'normal' });
      camPos = [0, 1.75, 6.6]; camTgt = [0.0, 1.35, 0.6]; camera.fov = 40;
      break;
    }
    case 'm1': case 'm2': case 'm3': case 'm10': {
      // 三镜头: ① 她的小麻烦 (女孩单人) ② 猫许愿 (猫单人, 星光飞出画外) ③ 愿望成真, 她对着镜头喊“运气真好”, 猫在后景望着她
      const P = {
        m1: { min: 1, say: '发圈呢？要迟到了！', ok: '找到了！运气真好！', wish: '希望她找到发圈', clock: [8, 1], peak: 1.0, dead: 0 },
        m2: { min: 2, say: '奶茶喝完了……', ok: '满了？今天运气真好！', wish: '希望她的奶茶永远是满的', clock: [8, 2], peak: 0.9, dead: 0.1 },
        m3: { min: 3, say: '下雨了，没带伞……', ok: '我运气也太好了吧！', wish: '希望下雨天她有伞', clock: [8, 3], peak: 0.8, dead: 0.2 },
        m10: { min: 10, say: '好累啊……', ok: '哇——！', wish: '希望她今天不累', clock: [8, 10], peak: 0.7, dead: 0.3 },
      }[name];
      setClock(...P.clock);
      const T1 = 0.95, T2 = 1.9;   // 切镜头的时间点 = 许愿开始 / 星光到达
      const w = wishPhase(lt, T1, 0.6, 0.35);
      const hit = lt >= T2, hitT = lt - T2;
      const S = lt < T1 ? 0 : lt < T2 ? 1 : 2; shot = [0, T1, T2][S];
      // 主人: 不看猫, 面朝镜头
      const go = { talk: (lt > 0.1 && lt < 0.85) || (hitT > 0.3 && hitT < 1.1), happy: hitT > 0.3, shock: hit && hitT <= 0.3, headYaw: -0.7 };
      if (name === 'm1') Object.assign(go, { headYaw: lt < T1 ? -0.7 + 0.45 * Math.sin(lt * 5) : -0.7, armRX: hit ? -1.0 : -0.5 });
      if (name === 'm2') Object.assign(go, { headYaw: lt < T1 ? -1.25 : hitT < 0.4 ? -1.2 : -0.7, headDown: lt < T1 ? 0.2 : 0 });
      if (name === 'm3') Object.assign(go, { headYaw: lt < T1 ? -1.4 : -0.7, armRX: hit ? -0.35 : -0.5, armRZ: hit ? 0.35 : undefined });
      if (name === 'm10') Object.assign(go, { headDown: hit ? -0.25 : 0.3, armsUp: hit && hitT > 0.35, happy: hitT > 0.35 });
      sitGirl(gt, go);
      girl.root.updateMatrixWorld(true);
      // 猫: ① 后景里看着她 ② 转向镜头许愿 ③ 期待地望着她, 她没回头 → 耳朵慢慢耷下来
      const droop = smooth((hitT - 0.9) / 0.5) * 0.45;
      placeCat(CAT_POS, S === 1 ? CAT_YAW + 0.5 : CAT_YAW, gt, {
        beg: w.beg, glow: (w.glow * P.peak) * (1 - P.dead * 0.6), dead: P.dead, eyes: S === 1 ? w.eyes : 'normal',
        yaw: S === 1 ? 0 : -0.5, look: S === 1 ? 0 : -0.8, wag: hit ? 1.6 * (1 - droop * 2) : 0.6, ears: droop,
      });
      const sp = starWorld();
      // 道具
      let target = null;
      if (name === 'm1') {
        const hand = girl.hand(1, new THREE.Vector3());
        target = hand.clone().add(new THREE.Vector3(0, 0.5, 0));
        if (hit) { scrunchie.visible = true; const u = clamp(hitT / 0.35); scrunchie.position.copy(hand).add(new THREE.Vector3(0, 0.9 * (1 - bounce(u)) + 0.06, 0.05)); scrunchie.rotation.set(1.2 + (u < 1 ? gt * 8 : 0), 0, 0.3); scrunchie.scale.setScalar(1.3 * Math.max(0.05, back(clamp(hitT / 0.25)))); }
      }
      if (name === 'm2') {
        setTea(hit ? smooth(hitT / 0.5) : 0.04, gt);
        target = tea.localToWorld(new THREE.Vector3(0, 0.5, 0));
        tea.scale.setScalar(hit ? 1.5 * (1 + 0.15 * Math.exp(-hitT * 6) * Math.sin(hitT * 30)) : 1.5);
      } else tea.scale.setScalar(1.5);
      if (name === 'm3') {
        rainPlane.visible = true; rainPlane.material.map.offset.set(gt * 0.3, gt * 2.2);
        const hand = girl.hand(1, new THREE.Vector3());
        target = hand.clone().add(new THREE.Vector3(0, 1.1, 0));
        if (hit) { umbrella.visible = true; umbrella.position.copy(hand); umbrella.rotation.set(0, 0, -0.12 + 0.05 * Math.sin(gt * 2)); const u = clamp(hitT / 0.35); canopy.scale.set(Math.max(0.12, back(u, 2.6)), 1, Math.max(0.12, back(u, 2.6))); umbrella.scale.setScalar(Math.max(0.05, smooth(hitT / 0.15))); }
      }
      if (name === 'm10' && hit) setBalloons(gt, 'spawn', hitT, sp);
      // 镜头
      const c = [SH.girl, SH.cat, SH.two][S];
      camPos = c.camPos; camTgt = c.camTgt; camera.fov = c.fov;
      if (S === 2 && name === 'm3') { camPos = [-0.3, 2.5, 8.4]; camTgt = [-0.2, 1.7, 0.2]; }
      if (S === 2 && name === 'm2') { camPos = [0.1, 2.3, 8.0]; camTgt = [-0.15, 1.15, 0.0]; }
      if (S === 2 && name === 'm10') { const up = smooth((hitT - 0.2) / 1.0); camPos = [0.2, 2.1 + up * 0.9, 9.4]; camTgt = [0.0, 1.3 + up * 1.3, 0.0]; camera.fov = 46; if (hitT < 0.6) shake = 0.03; }
      // 叠加
      L(() => minuteTag(P.min, lt - 0.05));
      if (S === 0) L(() => { const [mx, my] = girlMouth(); bubble(P.say, mx + 40, my - 240, mx, my, lt - 0.1, 54, 0.85); });
      if (S === 1) {
        L(() => { const [hx, hy] = catHead(); thought(P.wish, 540, 520, hx, hy - 150, lt - T1 - 0.05, 50, 1.0); });
        L(() => trail(starScr(), [-90, 420], w.flyU, gt));
      }
      if (S === 2) {
        if (target) L(() => trail([-90, 300], projP(target), 1.0 + hitT / 0.4 * 0.35, gt));
        L(() => { const [mx, my] = girlMouth(); bubble(P.ok, mx - 20, my - 250, mx, my, hitT - 0.3, 52, 1.6); });
        if (name === 'm3') L(() => pill('她以为是运气', 540, 1330, 42, LAV, '#fff', hitT - 0.7));
        if (name === 'm10') L(() => pop('噗噗噗', 820, 620, 66, PINK, hitT - 0.1, 1.2));
        L(() => { if (hitT > 0.9) { const [x, y] = catHead(); pop('……', x + 30, y - 230, 60, '#8a7a9a', hitT - 0.9); } });
      }
      capDelays = name === 'm3' ? [2.0, 2.6] : [0.3, T1 + 0.1];
      break;
    }
    case 'rush': {   // ① 全景: 花 / 彩虹 / 蛋糕  ② 猫特写: 礼物 / 星星雨, 星星在闪, 耳朵压平
      const m = Math.round(lerp(11, 30, clamp(lt / 3.0)));
      setClock(8, m);
      setBalloons(gt, 'rest');
      const T = [0.15, 0.65, 1.15, 1.85, 2.5], WSH = ['希望她身边开满花', '希望她天天看到彩虹', '希望她有吃不完的蛋糕', '希望她收到好多礼物', '希望星星落在她身边'];
      const at = k => lt - T[k] - 0.3;
      setFlowers(clamp(at(0) / 0.5), gt); setRainbow(clamp(at(1) / 0.5)); setCake(clamp(at(2) / 0.5), gt); setGifts(at(3), 0.05, 12); if (at(4) > 0) setStarRain(gt);
      const cur = Math.max(0, T.findLastIndex(x => lt > x - 0.05)), lw = lt - T[cur];
      const S = lt < 1.7 ? 0 : 1; shot = S ? 1.7 : 0;
      const dead = lerp(0.3, 0.6, clamp(lt / 3.4));
      const flick = lt > 2.2 && Math.sin(gt * 33) < -0.3 ? 0.15 : 1;
      placeCat(CAT_POS, S ? CAT_YAW + 0.5 : CAT_YAW, gt, { beg: 1, glow: (0.5 + 0.4 * Math.exp(-Math.max(0, lw - 0.3) * 3)) * flick * (1 - dead * 0.5), dead, eyes: 'closed', ears: S ? 0.6 : 0.3, yaw: 0.06 * Math.sin(gt * 9) });
      sitGirl(gt, { happy: true, headYaw: [-0.4, -0.9, -0.2, -0.7, -0.5][cur], armsUp: lt > 0.7 });
      const TG = [new THREE.Vector3(-2.0, 0.6, 0.6), new THREE.Vector3(0.9, 2.4, -3.0), cake.position.clone().setY(0.8)];
      if (!S) { camPos = [0.2, 3.0, 10.6]; camTgt = [0.0, 1.6, -0.4]; camera.fov = 46; }
      else { camPos = SH.cat.camPos; camTgt = SH.cat.camTgt; camera.fov = SH.cat.fov; }
      L(() => T.forEach((t, k) => trail(starScr(), S || k > 2 ? [-90 + k * 40, 380 + k * 40] : projP(TG[k]), (lt - t) / 0.3, gt)));
      if (S) L(() => { const [hx, hy] = catHead(); thought(WSH[cur], 540, 520, hx, hy - 150, lw + (cur === 3 ? 0 : 0.3), 46, 0.62); });
      else L(() => { const [hx, hy] = catHead(); thought(WSH[cur], hx, hy - 360, hx, hy - 120, lw + (cur ? 0.3 : 0), 40, 0.5); });
      L(() => minuteTag(m, 1));
      L(() => speedLines(gt, 0.5 * smooth((lt - 1.5) / 1.0), 5));
      capDelays = [0, 1.75];
      break;
    }
    case 'climax': {  // ① 全景: 礼物雪崩, 她举手欢呼 (还是没回头) ② 猫特写: 星星闪 → 灭 → 倒下. 音乐全停
      const m = Math.round(lerp(31, 60, clamp(lt / 1.6)));
      setClock(8 + (m === 60 ? 1 : 0), m % 60);
      fullRoom(gt, lt + 0.2, 0.06);
      const S = lt < 1.8 ? 0 : 1; shot = S ? 1.8 : 0;
      const off = lt > 2.3, flop = smooth((lt - 2.5) / 0.4);
      const flick = lt < 1.8 ? 0.7 + 0.3 * Math.sin(gt * 30) : !off ? (Math.sin(gt * 26) > 0.3 ? 0.8 : 0.05) : 0;
      placeCat(CAT_POS, S ? CAT_YAW + 0.5 : CAT_YAW, gt, { beg: 1 - flop, glow: flick, dead: off ? 1 : 0.65, eyes: !off ? 'closed' : lt < 2.6 ? 'dot' : 'half', lie: flop > 0.5, ears: S ? 0.7 + 0.3 * flop : 0.5, pitch: 0.2 * flop, wag: 0 });
      sitGirl(gt, { happy: true, armsUp: true, headYaw: -0.7 + 0.25 * Math.sin(gt * 3) });
      if (!S) { camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov; shake = 0.06; }
      else { camPos = [1.6, 1.8, 8.2]; camTgt = [0.65, 1.1, 0.6]; camera.fov = 34; }
      if (!S) {
        L(() => { for (let k = 0; k < 4; k++) { const u = ((lt * 1.6 + k * 0.25) % 1) / 0.55; trail(starScr(), [140 + k * 270, 480 + (k % 2) * 220], u, gt); } });
        L(() => speedLines(gt, 0.8, 9));
        L(() => { const [mx, my] = girlMouth(); bubble('太好啦——！', mx, my - 250, mx, my, lt - 0.3, 56, 1.4); });
      }
      L(() => minuteTag(m, lt < 0.05 ? lt : 1, 540, 300, m === 60 ? RED : LAV));
      L(() => { if (off) { const [x, y] = starScr(); pop('噗……', clamp(x + 120, 160, 900), clamp(y - 60, 420, 1400), 76, '#8a7a9a', lt - 2.35, 1.0); } });
      capDelays = [0, 2.4];
      break;
    }
    case 'tired': {   // 低谷: 寂静, 气球慢慢落下; 她第一次转头看它, 挪过去 → 愿望清单
      setClock(9, 1);
      fullRoom(gt, 99, 0.06, smooth(lt / 3.5), 0);
      const S = lt < 2.1 ? 0 : 1; shot = S ? 2.1 : 0;
      placeCat(CAT_POS, CAT_YAW, gt, { glow: 0, dead: 1, eyes: 'half', lie: true, ears: 0.9, pitch: 0.2, wag: 0 });
      girl.root.visible = true;
      const turn = smooth((lt - 0.2) / 0.6), lean = smooth((lt - 1.0) / 0.8);
      girl.root.position.set(lerp(GIRL_SIT[0], -0.35, lean), 0, lerp(GIRL_SIT[2], 0.85, lean)); girl.root.rotation.set(0, lerp(0.95, 1.35, lean), 0);
      girl.update(gt, { sitFloor: 1, keepPos: true, reach: lt > 1.5, headDown: 0.3 * turn, headYaw: lerp(-0.7, 0.3, turn) * (1 - lean) , armLX: -0.5 });
      if (!S) { camPos = [0.4, 1.7, 6.0]; camTgt = [0.1, 1.0, 0.6]; camera.fov = 40; }
      else { camPos = [1.3, 1.1, 4.6]; camTgt = [0.7, 0.8, 0.8]; camera.fov = 40; }
      dim = 0.25 * smooth((lt - 0.3) / 1.2) + (S ? 0.2 : 0);
      if (!S) L(() => { const [mx, my] = girlMouth(); bubble('星星……？', mx + 30, my - 240, mx, my, lt - 0.7, 54, 1.3); });
      if (S) L(() => wishList(lt - 2.2));
      capDelays = [0.4, 4.0];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      placeCat([0.3, drop(lt), 0.7], -0.35 + 0.15 * Math.sin(lt * 0.7), gt, { glow: 0.35, tilt: 0.1 * Math.sin(lt * 1.6), yaw: 0.15 * Math.sin(lt * 1.1), eyes: slowBlink(lt, 1.1) === 'normal' ? slowBlink(lt, 3.6) : slowBlink(lt, 1.1), wag: 1 });
      ['慢眨眼：放松、友好的信号', '用脸蹭你：留下气味，当你是自己人', '对你喵喵叫：成年猫之间很少这样叫', '呼噜：常在放松、亲近时出现']
        .forEach((s, i) => L(() => pill(s, 540, 390 + i * 130 + (i ? 40 : 0), 44, '#ffffff', INK, lt - 1.4 - i * 0.85)));
      L(() => { if (lt > 1.8) txt('（2020年研究：人先慢眨眼，猫更愿意眨眼回应、靠近）', 540, 470, 30, '#ffffff', INK, 7); });
      L(() => { if (lt > 3.9) { const [x, y] = proj(cat.raw.headPivot, [0, 0.3, 0.6]); purrWaves(x + 200, y + 40, gt); } });
      L(() => { const s = slowBlink(lt, 1.1); if (s !== 'normal') { const [x, y] = proj(cat.raw.headPivot, [0.8, 1.0, 0.5]); pop('慢——眨——', x + 80, y, 46, LAV, lt - 1.1, 1.2); } });
      camPos = [0, 2.3, 11.0]; camTgt = [0, 2.2, 0];
      capDelays = [0.4, 0.6];
      break;
    }
    case 'home': {    // 傍晚: 换她许愿. 闭眼合手 → 星光飞向星星 → 星星重新亮起 → 慢眨眼
      setClock(18, 30);
      const pray = smooth((lt - 0.5) / 0.4) * (1 - smooth((lt - 2.9) / 0.4));
      const flyU = (lt - 2.2) / 0.5, lit = smooth((lt - 2.7) / 0.5);
      sitGirl(gt, { sleep: pray > 0.5 && lt < 3.0, happy: lt > 3.1, armLX: lerp(-0.5, PRAY.armLX, pray), armRX: lerp(-0.5, PRAY.armRX, pray), armLZ: lerp(-0.1, PRAY.armLZ, pray), armRZ: lerp(0.1, PRAY.armRZ, pray), headDown: 0.12 * pray, headYaw: 0 });
      girl.root.updateMatrixWorld(true);
      const blink = slowBlink(lt, 3.4);
      placeCat(CAT_POS, CAT_YAW, gt, { glow: lerp(0, 0.85, lit) + (lit > 0.9 ? 0.1 * Math.sin(gt * 5) : 0), dead: 1 - lit, eyes: lt < 2.7 ? 'half' : blink === 'normal' ? (lt > 4.6 ? 'happy' : 'normal') : blink, lie: lt < 3.0, ears: lerp(0.8, 0, lit), wag: lit * 1.5, pitch: lt < 3.0 ? 0.15 : 0 });
      camPos = [0.0, 2.0, 7.0]; camTgt = [-0.05, 1.25, 0.35]; camera.fov = 42;
      hearts.forEach((h, i) => { if (lt < 3.4) return; h.visible = true; const u = ((lt - 3.4) * 0.45 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.6, 1.0 + u * 2.6, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { if (lt > 0.7) { const [mx, my] = girlMouth(); thought('希望你健康，一直陪着我', mx + 120, my - 300, mx, my - 80, lt - 0.75, 44, 1.9, '#ff8fab'); } });
      L(() => { const h = proj(girl.root, [0, 1.6, 0.6]); trail(h, starScr(), flyU, gt, '#ffd0e0'); });
      L(() => { if (lit > 0.2) { const [x, y] = starScr(); pop('亮了！', x + 120, y - 60, 64, GOLD, lt - 2.85, 1.5); } });
      L(() => { if (slowBlink(lt, 3.4) !== 'normal') { const [x, y] = catHead(); pop('慢——眨——', x + 40, y - 300, 48, LAV, lt - 3.4, 1.2); } });
      capDelays = [0.4, 3.3];
      break;
    }
    case 'callback': {   // 回扣: 开头同一机位, 屋子空了, 发圈戴在它尾巴上, 两个人互相慢眨眼
      setClock(18, 31);
      tailScr.visible = true;
      const gBlink = lt > 0.5 && lt < 1.3, cBlink = slowBlink(lt, 1.5);
      sitGirl(gt, { sleep: gBlink, happy: lt > 2.7, tilt: -0.15, headYaw: -0.1 });
      placeCat(CAT_POS, CAT_YAW, gt, { glow: 0.75 + 0.1 * Math.sin(gt * 4), eyes: cBlink === 'normal' ? (lt > 2.7 ? 'happy' : 'normal') : cBlink, wag: 1.6, yaw: 0.25 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.8, 1.0 + u * 2.8, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.26 * Math.sin(Math.PI * u) + 0.01); });
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      L(() => { const [x, y] = proj(cat.raw.chains[0].segs[2], [0, 0, 0]); pill('第一个愿望的发圈，送给它', clamp(x + 60, 300, 780), y - 110, 36, LAV, '#fff', lt - 0.3); });
      L(() => { if (gBlink) { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('慢眨眼', x, y, 48, PINK, lt - 0.5, 0.8); } });
      L(() => { if (cBlink !== 'normal') { const [x, y] = catHead(); pop('慢眨眼', x + 60, y - 260, 48, LAV, lt - 1.5, 1.2); } });
      capDelays = [0.3, 1.2];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      tailScr.visible = true;
      placeCat([0.95, 0, 0.6], -0.45 + 0.15 * Math.sin(lt * 1.2), gt, { hop: 0.7, eyes: 'happy', tilt: 0.3 * Math.sin(lt * 2), wag: 3, glow: 0.7 + 0.2 * Math.sin(gt * 4) });
      catWrap.scale.setScalar(0.85);
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true, happy: true, s: 0.8 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.0, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 很轻的手持晃动 (保持画面清晰)
  const st = lt - shot;
  const push = 1 - 0.05 * (st / dur) - 0.12 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.1;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (dim > 0) { ctx.fillStyle = `rgba(30,16,40,${dim})`; ctx.fillRect(0, 0, W, H); }   // 情绪低谷: 压暗
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -190, 880, 380, 40); ctx.fill();
    txt('假如你家猫咪', 0, -100, 74, INK); txt('每分钟为你许一个愿', 0, 0, 80, '#a06ad8'); txt('会发生什么？', 0, 100, 66, INK);
    drawStar(-370, -150, 30, '#ffd76a', '#e0a020', lt); drawStar(380, 140, 24, '#ffd76a', '#e0a020', -lt);
    ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它每分钟都在为你许愿', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('别忘了，也看看它', 540, 580, 70, '#ffffff', '#c23f74', 12);
    txt('你家猫偷偷为你做过什么？', 540, 720, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 825, 56, '#7a3fb0', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc[4], lt);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.TOTAL = TOTAL;
window.READY = true;
