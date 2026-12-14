// 《狗狗看你的眼神，暴露了它的内心》3D 版 — 按分镜 (SCRIPT.md) 逐镜头渲染. window.renderAt(t) 决定性出一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles, makeDog, makeGirl } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', LAV = '#8464c4';

// ------------------------------------------------------------------ 分镜
// sec: 幕 (换幕白闪 + 叮), cap/en: 底部字幕, card: [眼神, 内心OS, 出现时间(镜头内)], tag: 时间标签
const SHOTS = [
  { id: '0a', sec: 0, d: 2.4, cap: '它这样看着你的时候……', en: 'When your dog looks at you like this...' },
  { id: '0b', sec: 1, d: 3.0 },
  { id: '1a', sec: 2, d: 2.0, tag: '早上 · 摸摸头' },
  { id: '1b', sec: 2, d: 2.6, card: ['眯眼 + 慢慢眨眼', '好舒服，别停～', 0.35], cap: '眼神放松、眯着眼\n通常说明它很安心', en: 'Soft, squinty eyes usually mean a relaxed, safe dog.' },
  { id: '2a', sec: 3, d: 1.6, tag: '下午 · 偷吃零食' },
  { id: '2b', sec: 3, d: 2.4, card: ['眉毛内侧往上抬', '就一口，求你了', 0.8], cap: '狗有一块专门抬眉毛内侧的肌肉\n狼基本没有', en: 'Dogs have a muscle that lifts the inner brow. Wolves mostly don\'t.' },
  { id: '2c', sec: 3, d: 1.6 },
  { id: '3a', sec: 4, d: 1.8, tag: '傍晚 · 闯祸了' },
  { id: '3b', sec: 4, d: 1.4 },
  { id: '3c', sec: 4, d: 2.6, card: ['移开视线 + 耳朵往后贴', '你别凶，我先认怂', 0.6], cap: '它是在回应你的语气、想求和\n不一定是“知道错了”', en: 'It\'s reacting to your tone to calm things down, not necessarily guilt.' },
  { id: '4a', sec: 5, d: 1.6 },
  { id: '4b', sec: 5, d: 2.6, card: ['露出眼白（鲸鱼眼）', '有点紧张，松开一点', 0.5], cap: '头转开、眼睛斜着露出眼白\n是常见的紧张信号', en: 'Head turned away, whites of the eyes showing: a common stress signal.' },
  { id: '4c', sec: 5, d: 1.4 },
  { id: '5a', sec: 6, d: 1.8, tag: '晚饭前 · 打不开' },
  { id: '5b', sec: 6, d: 2.6, card: ['遇到难题，回头看你', '这个，你来', 0.7], cap: '实验里遇到打不开的盒子\n狗更常回头看人，狼更爱自己死磕', en: 'Stuck on a puzzle box, dogs look back at people. Wolves keep trying alone.' },
  { id: '6a', sec: 7, d: 2.2, tag: '晚上 · 刷手机', cap: '你低头看手机的时候', en: 'While you\'re looking at your phone...' },
  { id: '6b', sec: 7, d: 1.8, cap: '它一直在看你', en: '...it\'s been looking at you.' },
  { id: '6c', sec: 7, d: 1.6 },
  { id: '6d', sec: 7, d: 3.4, card: ['温柔地对视', '我好喜欢你', 0.9], cap: '研究发现：主人和狗温柔对视后\n双方的催产素都会上升', en: 'Studies found a gentle gaze raises oxytocin in both owner and dog.' },
  { id: '6e', sec: 7, d: 2.8 },
  { id: '7', sec: 8, d: 3.6 },
];
// 时长 / 翻译卡出现时间统一放在 timeline.json (配乐也读它)
const TL = await (await fetch('../timeline.json')).json();
for (const s of SHOTS) { const t = TL.shots.find(x => x.id === s.id); s.d = t.d; if (s.card) s.card[2] = t.card; }
{ let a = 0, sec = -1, s0 = 0; for (const s of SHOTS) { s.t0 = a; if (s.sec !== sec) { sec = s.sec; s0 = a; s.first = true; } s.s0 = s0; a += s.d; } }
const TOTAL = SHOTS.reduce((a, s) => a + s.d, 0);

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.2); lampLight.position.set(-2.9, 2.6, -2.0); scene.add(lampLight);
const phoneLight = new THREE.PointLight('#bfe2ff', 0, 1.6); scene.add(phoneLight);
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
let windowTex;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ee9fbf'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.8, 4.5, 1.6); room.add(sw); }
  windowTex = canvasTex(512, 384, () => {});
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: windowTex })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.0, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.88 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  // 落地灯
  const pole = box(0.08, 2.3, 0.08, '#f4e2d6', 0.02); pole.position.set(-3.1, 1.15, -2.2); room.add(pole);
  const base = box(0.5, 0.08, 0.5, '#f4e2d6', 0.03); base.position.set(-3.1, 0.04, -2.2); room.add(base);
  const shade = mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 6), std('#fff1c9', { emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0 })); shade.position.set(-3.1, 2.45, -2.2); room.add(shade);
  room.userData.shade = shade;
  // 蓝色地毯 + 奶油边 / 狗碗 / 狗窝
  const rugB = mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.02, 48), std('#f3dcae'), false, true); rugB.position.set(0.1, 0.01, 0.5); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.03, 48), std('#a9d2ea'), false, true); rug.position.set(0.1, 0.015, 0.5); room.add(rug);
  const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#f6c94a')); bowl.position.set(2.6, 0.1, 1.2); room.add(bowl);
  const bed = mesh(new THREE.CylinderGeometry(0.8, 0.85, 0.25, 32), std('#9b7cc9')); bed.position.set(2.5, 0.125, -1.4); room.add(bed);
}
function drawWindow(night) {
  const g = windowTex.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (night > 0.5) { gr.addColorStop(0, '#243064'); gr.addColorStop(1, '#5a4a8f'); } else if (night > 0) { gr.addColorStop(0, '#f6a25e'); gr.addColorStop(1, '#ffd38f'); }
  else { gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (night > 0.5) { g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(400, 80, 34, 0, 7); g.fill(); g.fillStyle = '#243064'; g.beginPath(); g.arc(386, 70, 30, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; const r = rng(4); for (let i = 0; i < 30; i++) g.fillRect(r() * w, r() * 200, 3, 3); }
  const r = rng(9), cols = night > 0.5 ? ['#6f5c9e', '#57508a', '#7b6aa8', '#4d4880', '#665a9a'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = night > 0.5 ? (r() < 0.5 ? '#ffd98a' : 'rgba(255,255,255,0.15)') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  windowTex.needsUpdate = true;
}
// 饼干
const cookie = new THREE.Group();
{ const c = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 20), std('#d89a55')); c.rotation.x = Math.PI / 2; cookie.add(c);
  for (const [x, y] of [[-0.05, 0.04], [0.05, -0.02], [0, -0.07], [0.06, 0.07]]) { const d = box(0.035, 0.035, 0.03, '#5a3326', 0.01); d.position.set(x, y, 0.03); cookie.add(d); } }
// 撕烂的枕头 + 羽毛
const pillow = new THREE.Group(); room.add(pillow);
{ const p = box(0.9, 0.2, 0.6, '#ffffff', 0.1); p.rotation.z = 0.1; pillow.add(p);
  const p2 = box(0.4, 0.14, 0.4, '#ffd9e6', 0.08); p2.position.set(0.55, -0.03, 0.25); p2.rotation.y = 0.7; pillow.add(p2);
  const st = box(0.5, 0.03, 0.2, '#f7b6c8', 0.01); st.position.set(0.1, 0.11, 0.1); pillow.add(st); }
const feathers = []; for (let i = 0; i < 16; i++) { const f = box(0.1, 0.015, 0.16, '#ffffff', 0.007); scene.add(f); feathers.push(f); }
// 零食罐
const jar = new THREE.Group(); room.add(jar);
{ const glassM = std('#cfeaff', { transparent: true, opacity: 0.45, roughness: 0.15 });
  const body = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 24), glassM); body.position.y = 0.3; jar.add(body);
  const lid = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 24), std('#ff7aa8')); lid.position.y = 0.66; jar.add(lid);
  const r = rng(6);
  for (let i = 0; i < 7; i++) { const b = new THREE.Group(); b.position.set((r() - 0.5) * 0.3, 0.1 + i * 0.06, (r() - 0.5) * 0.3); b.rotation.set(r() * 3, r() * 3, r() * 3);
    const s = box(0.16, 0.04, 0.04, '#fff6e6', 0.015); b.add(s); for (const x of [-0.08, 0.08]) { const k = mesh(new THREE.SphereGeometry(0.03, 8, 6), std('#fff6e6')); k.position.x = x; b.add(k); } jar.add(b); } }
// 手机
const phone = new THREE.Group();
{ const p = box(0.18, 0.32, 0.03, '#2b2632', 0.02); phone.add(p);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.27), new THREE.MeshBasicMaterial({ color: '#bfe2ff' })); s.position.z = -0.017; s.rotation.y = Math.PI; phone.add(s); }
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

const dog = makeDog(); scene.add(dog.root);
const girl = makeGirl(); scene.add(girl.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// 时间标签 (左上)
function drawTag(s, age) {
  if (age < 0 || age > 2.6) return;
  const a = Math.min(back(age / 0.35), clamp((2.6 - age) / 0.3));
  ctx.save(); ctx.globalAlpha = clamp(a); ctx.translate(lerp(-300, 0, a), 0);
  ctx.font = `44px ${FONT}`; const w = ctx.measureText(s).width + 110;
  ctx.fillStyle = 'rgba(66,38,63,0.82)'; ctx.beginPath(); ctx.roundRect(40, 170, w, 84, 42); ctx.fill();
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(86, 212, 14, 0, 7); ctx.fill();
  txt(s, 116, 214, 44, '#fff', null, 0, 'left'); ctx.restore();
}
// 对白气泡, 尾巴指向说话的人
function bubble(s, obj, off, age, size = 52, dy = -150) {
  if (age < 0) return;
  const [hx, hy] = proj(obj, off);
  const k = back(age / 0.3), bx = clamp(hx, 300, 780), by = hy + dy + 6 * Math.sin(age * 3);
  ctx.save(); ctx.translate(bx, by); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 70, h = size + 50;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, h / 2 - 3); ctx.lineTo((hx - bx) * 0.25, h / 2 + 40); ctx.lineTo(18, h / 2 - 3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, h / 2); ctx.lineTo((hx - bx) * 0.25, h / 2 + 40); ctx.lineTo(18, h / 2); ctx.stroke();
  txt(s, 0, 2, size, INK); ctx.restore();
}
// 眼神翻译卡: 框住狗狗眼睛 + 连线 + 卡片 (眼神 / 内心OS)
function drawCard(eye, os, age, gt, cyy = 1250) {
  if (age < 0) return;
  const a = dog.headPivot, pts = [[-0.42, 0.78, 0.75], [0.42, 0.78, 0.75], [-0.42, 0.42, 0.75], [0.42, 0.42, 0.75]].map(p => proj(a, p));
  const x0 = Math.min(...pts.map(p => p[0])) - 20, x1 = Math.max(...pts.map(p => p[0])) + 20;
  const y0 = Math.min(...pts.map(p => p[1])) - 20, y1 = Math.max(...pts.map(p => p[1])) + 20;
  const ka = smooth(age / 0.3);
  ctx.save(); ctx.globalAlpha = ka; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.setLineDash([22, 14]);
  ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 24); ctx.stroke(); ctx.setLineDash([]);
  const cy = cyy, cx = 540;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); if (cy > y1) { ctx.moveTo((x0 + x1) / 2, y1); ctx.lineTo(cx, cy - 120); } else { ctx.moveTo((x0 + x1) / 2, y0); ctx.lineTo(cx, cy + 115); } ctx.stroke(); ctx.restore();
  const k = back((age - 0.12) / 0.4); if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy + 4 * Math.sin(age * 2.5)); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.roundRect(-440, -112, 880, 236, 40); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -122, 880, 236, 40); ctx.fill();
  ctx.font = `40px ${FONT}`; const pw = ctx.measureText(eye).width + 60;
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(-pw / 2, -100, pw, 64, 32); ctx.fill();
  txt(eye, 0, -67, 40, '#fff');
  txt('内心OS：', -420 + 8, 30, 46, LAV, null, 0, 'left');
  const shown = Math.floor(clamp((age - 0.4) / 0.5) * os.length);   // 打字机效果
  txt('“' + os.slice(0, shown) + (shown < os.length ? '' : '”'), -230, 30, 64, INK, null, 0, 'left');
  ctx.restore();
}
function drawCaption(cap, en, lt) {
  if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 82, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5e2f45', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 82 - 22, ew, '#fff', INK, 6);
}

// ------------------------------------------------------------------ 镜头工具
const at = (obj, p) => { obj.updateMatrixWorld(true); return new THREE.Vector3(...p).applyMatrix4(obj.matrixWorld).toArray(); };
function ots(near, far, dist, side, up) {   // 过肩镜头: 从 near 身后看向 far
  const n = new THREE.Vector3(...near), f = new THREE.Vector3(...far), d = n.clone().sub(f).setY(0).normalize();
  const sd = new THREE.Vector3(-d.z, 0, d.x);
  return n.add(d.multiplyScalar(dist)).add(sd.multiplyScalar(side)).add(new THREE.Vector3(0, up, 0)).toArray();
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function showHearts(t, cx, cy, cz, spread = 1.2, n = 14, sz = 0.3) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (t * 0.35 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.15 * Math.sin(t * 2 + i), cy + u * 2.6, cz + Math.cos(i * 1.3) * spread * 0.5);
    h.scale.setScalar(sz * Math.sin(Math.PI * u) + 0.01); });
}
let overlay = [];
const O = fn => overlay.push(fn);

// ------------------------------------------------------------------ 每个镜头
function setup(sh, lt, st, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false;
  pillow.visible = false; jar.visible = false; feathers.forEach(f => f.visible = false); hearts.forEach(h => h.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  girl.hands[1].clear(); girl.hands[0].clear(); if (cookie.parent) cookie.parent.remove(cookie);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  lampLight.intensity = 0; phoneLight.intensity = 0; phoneLight.distance = 1.6; phoneLight.color.set('#bfe2ff'); room.userData.shade.material.emissiveIntensity = 0;
  setSky('#79b6f0', '#cfe6fb'); drawWindow(0);
  let cam = [0, 2.4, 11.5], tgt = [0, 1.3, 0], fov = 30;
  const D = (p) => at(dog.root, p), Gl = (p) => at(girl.root, p);
  switch (sh.id) {
    case '0a': {   // 大特写: 狗狗直视镜头
      dog.root.position.set(0, 0, 0.5);
      dog.update(gt, { eyes: 'normal', tilt: 0.12 * smooth((lt - 1.2) / 1.0), lookY: 0.2, wag: 0.3, noBlink: lt < 2.0 });
      cam = D([0, 1.5, 5.0 - 0.8 * lt / sh.d]); tgt = D([0, 1.38, 0.9]); fov = 32;
      break;
    }
    case '0b': {   // 全景 + 摇臂下降 + 标题
      dog.root.position.set(0.85, 0, 0.7); dog.root.rotation.y = -0.4;
      dog.update(gt, { hop: 1, tongue: true, wag: 1.2, eyes: (lt % 1.2) < 0.6 ? 'happy' : 'normal', yaw: 0.3 * Math.sin(lt * 2) });
      girl.root.position.set(-0.95, 0, 0.3); girl.root.rotation.y = 0.35;
      girl.update(gt, { armL: [0, -2.5 + 0.35 * Math.sin(gt * 8)], mood: 'smile' });
      const k = smooth(lt / 2.8);
      cam = [0, lerp(5.5, 2.5, k), lerp(14, 12, k)]; tgt = [0, lerp(1.0, 1.5, k), 0];
      break;
    }
    case '1a': case '1b': {   // 早上: 坐在地毯上摸头, 狗狗眯眼
      dog.root.position.set(0.45, 0, 0.6); dog.root.rotation.y = -0.2;
      const blink = Math.max(0, Math.sin(st * 1.5)) ** 6;   // 慢眨眼
      dog.update(gt, { lie: 1, eyes: sh.id === '1b' ? 'soft' : 'normal', lid: sh.id === '1b' ? 0.55 + 0.45 * blink : 0.25, tongue: sh.id === '1b', wag: 0.35,
        pitch: 0.06, tilt: -0.12 + 0.05 * Math.sin(st * 4), yaw: -0.25 });
      girl.root.position.set(-0.68, -0.43, 1.0); girl.root.rotation.y = 0.8;
      girl.update(gt, { knee: 1.55, armR: [-1.72 + 0.12 * Math.sin(st * 5), 0.05 + 0.08 * Math.sin(st * 5)], armL: [-0.2, -0.15], mood: 'melt', headPitch: 0.2 });
      if (sh.id === '1a') { cam = [0.25, 1.7, 7.0 - 0.4 * lt / sh.d]; tgt = [-0.1, 0.85, 0.9]; fov = 36; }
      else { cam = D([-0.15, 1.35, 5.4 - 0.4 * lt / sh.d]); tgt = D([0.05, 0.72, 0.8]); fov = 34;
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      break;
    }
    case '2a': case '2b': case '2c': {   // 下午: 偷吃饼干 → 狗狗眼 → 心软递饼干
      girl.root.position.set(-0.45, 0, 0.4); girl.root.rotation.y = Math.PI / 2 - 0.25;
      dog.root.position.set(1.28, 0, 0.4); dog.root.rotation.y = -Math.PI / 2 + 0.2;
      const give = sh.id === '2c' ? smooth((lt - 0.9) / 0.7) : 0;
      const bite = sh.id === '2a' ? smooth((lt - 0.5) / 0.5) : 1;
      const brow = sh.id === '2a' ? 0 : sh.id === '2b' ? smooth((lt - 0.5) / 1.5) : 1;
      girl.update(gt, { armR: [lerp(lerp(-0.3, -1.95, bite), -1.05, give), lerp(0.15, 0.25, give)], mood: sh.id === '2c' ? 'melt' : 'smile', headPitch: sh.id === '2a' ? 0 : 0.2, look: 0.6 });
      girl.hands[1].add(cookie); cookie.position.set(0, -0.14, 0); cookie.rotation.set(0, 0, 0); cookie.scale.setScalar(1.5);
            dog.update(gt, { eyes: give > 0.5 ? 'happy' : brow > 0.1 ? 'puppy' : 'normal', brow, pitch: -0.42, yaw: 0.15, tilt: sh.id === '2b' ? 0.28 * smooth((lt - 1.2) / 1.0) : 0.1,
        ears: 0.25, wag: give > 0.5 ? 1.3 : 0.35, tongue: give > 0.5, lookY: -0.6 });
      if (sh.id === '2a') { cam = [0.28, 1.85, 9.0 - 0.3 * lt / sh.d]; tgt = [0.28, 1.35, 0.4]; fov = 36; O(() => { if (lt > 1.0 && lt < 2.1) bubble('咔嚓', girl.headG, [0.2, 0.6, 0.4], lt - 1.0, 50, -130); }); }
      else if (sh.id === '2b') { girl.root.visible = false; cam = D([-0.35, 2.5, 5.6 - 0.5 * lt / sh.d]); tgt = D([-0.3, 1.25, 0.85]); fov = 34;
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      else { dog.root.visible = false; cam = Gl([0.3, 1.1, 3.4]); tgt = Gl([0.05, 1.95, 0]); fov = 40; O(() => bubble('……给你给你', girl.headG, [0, 0.9, 0.4], lt - 0.5, 50, -120)); }
      break;
    }
    case '3a': case '3b': case '3c': {   // 傍晚: 枕头被撕烂 → 训话 → 移开视线
      sun.color.set('#ffc890'); hemi.color.set('#ffe0cc'); drawWindow(0.3); setSky('#f5a46a', '#ffd9a8');
      pillow.visible = true; pillow.position.set(0.2, 0.1, 1.25); pillow.rotation.y = 0.3;
      feathers.forEach((f, i) => { f.visible = sh.id === '3a'; const r = rng(i + 3); const ph = r() * 7;
        f.position.set(0.2 + (r() - 0.5) * 2.2 + 0.2 * Math.sin(st * 1.3 + ph), 0.05 + ((2.4 - st * 0.35 + r() * 2.4) % 2.4), 1.2 + (r() - 0.5) * 1.6);
        f.rotation.set(Math.sin(st * 2 + ph), st + ph, 0.6 * Math.sin(st * 3 + ph)); });
      dog.root.position.set(1.15, 0, 0.35); dog.root.rotation.y = -0.85;
      const walk = sh.id === '3a' ? clamp(lt / 1.8) : 1;
      girl.root.position.set(lerp(-3.0, -1.0, smooth(walk)), 0, 0.55); girl.root.rotation.y = 0.9;
      const away = sh.id === '3c' ? smooth((lt - 0.5) / 1.0) : 0;
      girl.update(gt, { walk: walk < 1 ? 1 : 0, mood: sh.id === '3a' ? 'shock' : 'angry', armR: sh.id === '3a' ? undefined : [-1.35 + 0.08 * Math.sin(gt * 14), 0.35], armL: sh.id === '3a' ? undefined : [0.1, -0.6], look: 0.8 });
      dog.update(gt, { eyes: 'normal', look: lerp(-0.6, 1, away), brow: 0.25 + 0.35 * away, ears: sh.id === '3a' ? 0.2 : 0.4 + 0.6 * away, yaw: lerp(-0.35, 0.7, away), pitch: 0.15 * away,
        tailDown: sh.id === '3a' ? 0 : 0.4 + 0.6 * away, wag: sh.id === '3a' ? 0.6 : 0.1, tongue: sh.id === '3a' });
      if (sh.id === '3a') { cam = [0.4, 2.4, 9.4 - 0.6 * lt / sh.d]; tgt = [0.0, 1.0, 0.6]; fov = 34; }
      else if (sh.id === '3b') { dog.root.visible = false; cam = Gl([0.2, 0.9, 3.1]); tgt = Gl([0, 1.9, 0]); fov = 42; O(() => bubble('这是谁干的？！', girl.headG, [0, 0.9, 0.4], lt - 0.3, 54, -120)); }
      else { girl.root.visible = false; cam = D([-0.4, 1.5, 5.6 - 0.4 * lt / sh.d]); tgt = D([0.1, 1.2, 0.8]); fov = 34;
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      break;
    }
    case '4a': case '4b': case '4c': {   // 抱太紧: 鲸鱼眼
      dog.root.position.set(0.35, 0, 0.5); dog.root.rotation.y = -0.25;
      const rush = sh.id === '4a' ? smooth(lt / 0.9) : 1, rel = sh.id === '4c' ? smooth(lt / 0.5) : 0;
      girl.root.position.set(lerp(-1.9, -0.55, rush) - 0.35 * rel, 0, 0.75); girl.root.rotation.y = 1.4;
      const hug = sh.id === '4a' ? smooth((lt - 0.8) / 0.5) : 1 - rel;
      girl.update(gt, { walk: rush < 1 ? 1 : 0, mood: 'melt', armL: [lerp(0, -1.4, hug), lerp(-0.1, 0.25, hug)], armR: [lerp(0, -1.4, hug), lerp(0.1, -0.35, hug)],
        headTilt: 0.25 * hug, swing: 0.08 * hug });
      girl.root.position.x += 0.04 * hug * Math.sin(gt * 9);
      const tense = sh.id === '4c' ? 0 : sh.id === '4a' ? hug : 1;
      const shake = sh.id === '4c' ? Math.exp(-lt * 2.5) * Math.sin(lt * 30) * 0.45 : 0;
      dog.update(gt, { eyes: tense > 0.5 ? 'whale' : sh.id === '4c' && lt > 1.0 ? 'happy' : 'normal', look: -1, yaw: 0.55 * tense + shake, tilt: shake * 0.5, ears: 0.9 * tense, sweat: tense > 0.5,
        wag: sh.id === '4c' ? 1 : 0.05, tailDown: 0.5 * tense, tongue: sh.id === '4c' && lt > 1.0, brow: 0.3 * tense });
      if (sh.id === '4a') { cam = [0.2, 2.0, 7.4 - 0.4 * lt / sh.d]; tgt = [-0.2, 1.2, 0.5]; fov = 36; O(() => bubble('好啦，不生气了～', girl.headG, [0, 0.9, 0.4], lt - 1.0, 48, -110)); }
      else if (sh.id === '4b') { cam = D([0.5, 1.55, 5.6 - 0.4 * lt / sh.d]); tgt = D([0.2, 1.2, 0.8]); fov = 36;
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      else { cam = [0.3, 1.9, 7.2]; tgt = [-0.2, 1.1, 0.5]; fov = 36; O(() => bubble('呼～', dog.headPivot, [0, 0.8, 0.5], lt - 1.0, 50, -110)); }
      break;
    }
    case '5a': case '5b': {   // 零食罐打不开 → 回头看你
      jar.visible = true; dog.root.position.set(0.3, 0, -0.1);
      const turn = sh.id === '5b' ? smooth((lt - 0.3) / 0.9) : 0;
      jar.position.set(0.65, 0, 1.15); jar.rotation.z = turn < 1 ? 0.12 * Math.sin(gt * 11) * (1 - turn) : 0;
      dog.update(gt, { paw: turn < 1 ? (0.9 * Math.abs(Math.sin(gt * 5))) * (1 - turn) : 0, pitch: lerp(0.4, -0.1, turn), yaw: lerp(0.25, -0.5, turn), tilt: 0.2 * turn,
        eyes: turn > 0.5 ? 'puppy' : 'normal', brow: turn > 0.5 ? smooth((lt - 1.0) / 1.0) : 0, look: lerp(0.3, -0.4, turn), wag: 0.5, ears: 0.15 });
      if (sh.id === '5a') { cam = [4.4, 1.8, 4.6 - 0.4 * lt / sh.d]; tgt = [0.45, 0.8, 0.5]; fov = 36;
        O(() => { if (lt > 0.6) bubble('打…打不开', jar, [0, 0.8, 0], lt - 0.6, 46, -120); }); }
      else { cam = D([-2.5, 1.6, 5.0 - 0.4 * lt / sh.d]); tgt = D([-0.25, 1.15, 0.8]); fov = 34;
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      break;
    }
    case '6a': case '6b': case '6c': case '6d': case '6e': {   // 晚上: 刷手机 → 它一直在看你 → 放下手机 → 对视
      hemi.intensity = 0.9; hemi.color.set('#b4b4f0'); hemi.groundColor.set('#5a4470'); sun.intensity = 0.35; sun.color.set('#9fb4ff');
      lampLight.intensity = 6; room.userData.shade.material.emissiveIntensity = 1.2; drawWindow(1); setSky('#243064', '#5a4a8f');
      girl.root.position.set(-1.1, 0.22, -2.25);
      const down = sh.id === '6c' ? smooth((lt - 0.4) / 1.0) : ['6d', '6e'].includes(sh.id) ? 1 : 0;
      girl.update(gt, { sit: 1, armR: [lerp(-1.75, -0.6, down), lerp(0.15, 0.3, down)], armL: [lerp(-1.6, -0.5, down), lerp(-0.15, -0.3, down)],
        headPitch: sh.id === '6e' ? 0.35 + 0.04 * Math.sin(lt) : lerp(0.38, 0.5, down), headYaw: 0, mood: down > 0.6 ? 'melt' : 'smile', lookY: 1, look: 0.3 * down });
      girl.hands[1].add(phone); phone.position.set(-0.08, -0.05, 0.1); phone.rotation.set(-1.0 + 1.0 * down, 0, 0);
      phoneLight.intensity = 0; phoneLight.position.set(...Gl([0, 2.1, 0.6]));
      dog.root.position.set(-0.8, 0, 0.0); dog.root.rotation.y = Math.PI - 0.1;
      const up = sh.id === '6d' ? smooth((lt - 0.4) / 1.2) : sh.id === '6e' ? 1 : 0;
      dog.update(gt, { lie: 1, pitch: -0.48 - 0.1 * up, yaw: 0.05, tilt: 0.12 * Math.sin(st * 0.8), eyes: 'normal', lookY: -0.8,
        wag: down > 0.5 ? 0.9 : 0.15, tongue: up > 0.5, brow: 0.2 + 0.3 * up, lid: 0.1 + 0.25 * up, noBlink: sh.id === '6b' });
      if (sh.id === '6a') { cam = [0.3, 2.0, 6.6 - 0.4 * lt / sh.d]; tgt = [-0.9, 1.25, -1.0]; fov = 38; }
      else if (sh.id === '6b') { girl.root.visible = false; cam = Gl([0.05, 2.9 - 0.1 * lt, -0.3]); tgt = D([0, 1.0, 0.8]); fov = 52; }
      else if (sh.id === '6c') { cam = D([0.75, 1.75, -1.0]); tgt = Gl([0, 2.2, 0]); fov = 40; }
      else if (sh.id === '6d') { girl.root.visible = false; cam = Gl([0.05, 2.75 - 0.15 * lt / sh.d, -0.2 + 0.2 * lt / sh.d]); tgt = D([0, 0.95, 0.8]); fov = 52;
        showHearts(lt, -0.8, 1.2, -0.4, 0.5, 6, 0.18);
        O(() => drawCard(...sh.card.slice(0, 2), lt - sh.card[2], gt)); }
      else { const k = lt / sh.d; cam = [lerp(2.0, 1.7, k), lerp(4.3, 4.1, k), lerp(4.0, 3.6, k)]; tgt = [-0.95, 1.3, -1.1]; fov = 40;
        showHearts(lt, -0.95, 1.5, -1.2, 0.7, 12, 0.24);
        phoneLight.intensity = 6; phoneLight.distance = 6; phoneLight.color.set('#ffd2a8'); phoneLight.position.set(0.6, 2.6, 0.4); }
      break;
    }
    case '7': {   // 结尾: 粉色舞台
      room.visible = false; stage.visible = true; setSky('#f597bc', '#ffd0e0');
      dog.root.position.set(0.7, (1 - bounce(lt / 0.7)) * 5, 0.3); dog.root.rotation.y = -0.35; dog.root.scale.setScalar(0.85);
      dog.update(gt, { hop: 0.7, eyes: 'happy', tongue: true, wag: 1.3, yaw: 0.3 * Math.sin(lt * 2) });
      girl.root.position.set(-0.8, 0, 0.1); girl.root.rotation.y = 0.35; girl.root.scale.setScalar(0.85);
      girl.update(gt, { armL: [0, -2.5 + 0.35 * Math.sin(gt * 8)], mood: 'melt' });
      showHearts(lt, 0, 1.0, 0, 1.6, 14, 0.3);
      cam = [0, 1.9, 10.5]; tgt = [0, 2.3, 0];
      break;
    }
  }
  if (sh.id !== '7') girl.root.scale.setScalar(1);
  camera.fov = fov; camera.updateProjectionMatrix();
  return { cam, tgt };
}

window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const sh = SHOTS[i], lt = gt - sh.t0, st = gt - sh.s0;
  overlay = [];
  const { cam, tgt } = setup(sh, lt, st, gt);
  // 换幕: 冲进去再回弹; 幕内硬切只做轻微慢推. 一直带一点手持晃动.
  const punch = 0;
  const dir = new THREE.Vector3(...cam).sub(new THREE.Vector3(...tgt));
  const pos = new THREE.Vector3(...tgt).add(dir.multiplyScalar(1 - punch));
  const amp = 0.008 * dir.length() / 3;
  pos.x += amp * Math.sin(gt * 0.9 + i); pos.y += amp * 0.6 * Math.sin(gt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...tgt); camera.updateMatrixWorld();
  const calm = !!sh.card || ['0a', '6b', '3b', '2c', '6c'].includes(sh.id);
  sparkRoom.visible = !calm; petals.visible = false;
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 夜景暗角
  if (sh.sec === 7) { const g = ctx.createRadialGradient(540, 900, 300, 540, 960, 1200); g.addColorStop(0, 'rgba(30,20,60,0)'); g.addColorStop(1, 'rgba(30,20,60,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  overlay.forEach(f => f());
  if (sh.tag) drawTag(sh.tag, lt);
  if (sh.id === '0b') {
    const a = back((lt - 0.3) / 0.5);
    if (a > 0) { ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -160, 860, 320, 40); ctx.fill();
      txt('狗狗看你的眼神', 0, -62, 78, INK); txt('暴露了它的内心', 0, 58, 88, '#e8588a'); ctx.restore(); }
    if (lt > 1.0) txt('（附 5 种眼神翻译）', 540, 800, 52, '#fff', INK, 10);
  }
  if (sh.id === '7') {
    const a = smooth((lt - 0.6) / 0.8);
    ctx.globalAlpha = a;
    txt('它不会说话', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('但一直在用眼睛跟你说', 540, 580, 70, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.8) / 0.6);
    txt('你家狗最常用哪种眼神看你？', 540, 720, 52, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 820, 52, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawCaption(sh.cap, sh.en, lt - (sh.card ? sh.card[2] + 0.9 : 0.3));
  if (sh.first && i > 0 && lt < 0.25) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - lt / 0.25)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SHOTS.length - 1 && lt > sh.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sh.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.SHOTS = SHOTS; window.TOTAL = TOTAL;
window.READY = true;
