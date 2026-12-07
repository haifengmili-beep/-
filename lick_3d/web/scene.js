// 《为什么狗狗总爱舔你的脸？》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主人: D 套女生 (双马尾 + 星星卫衣 + 短裤); 主角: D 套小狗 "豆豆" (薰衣草紫骨头花纹 + 星星领巾 + 头顶两撮小揪揪).
// 导演思路: 一个问题 → 5 个原因各给一个清楚的画面 (每段 6–7 秒, 一段只讲一件事) → 卫生小提醒 → 温暖反转 → 结尾.
// 不用弹幕; 每段最多 1–2 个标签, 字幕两行, 画面干净.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 今日被舔次数, 字幕, 英文, 原因序号, 关键词]
const SCENES = [
  [4.5, 'title', 0, '', '', 0, ''],
  [7.0, 'puppy', 3, '原因①：这是从小就有的本能\n小狗舔妈妈的嘴角，是在“要吃的”', 'Reason 1: Puppies lick their mother\'s mouth to ask for food. The habit stays.', 1, '幼犬本能'],
  [6.5, 'hello', 12, '原因②：这是狗狗在“打招呼”\n舔舔你的脸 ＝ “你回来啦！”', 'Reason 2: It\'s a greeting. Dogs say hello to family by licking faces.', 2, '打招呼'],
  [7.5, 'smell', 25, '原因③：你的脸上“信息量”很大\n汗水的咸味、零食和护肤品的香味', 'Reason 3: Your face is full of smells — salty sweat, snacks, lotion.', 3, '好闻又好舔'],
  [7.0, 'sorry', 38, '原因④：它在说“别生气，我在乎你”\n舔舔是狗狗安抚、示好的方式', 'Reason 4: Licking is a calming signal: "Please don\'t be upset."', 4, '安抚示好'],
  [7.0, 'reward', 66, '原因⑤：每次被舔，你都会笑\n它就记住了：舔脸 ＝ 你会理我', 'Reason 5: You laugh and pet it every time, so it learns licking gets attention.', 5, '你会理我'],
  [7.5, 'tips', 66, '狗狗的口水里有细菌\n亲近可以，卫生也要注意', 'Dog saliva carries bacteria. Cuddles are fine — just mind hygiene.', 0, ''],
  [7.5, 'warm', 67, '你难过的时候，它也会凑过来\n轻轻舔一下：“我在呢”', 'When you\'re sad, it comes close for a gentle lick: "I\'m here."', 0, ''],
  [5.5, 'end', 0, '', '', 0, ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', LAV = '#8464c4', RED = '#e8455f', GOLD = '#f2b33d';
const NUM = ['', '①', '②', '③', '④', '⑤'];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.003, maxblur: 0.01 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const warmLight = new THREE.PointLight('#ffc07a', 0, 7, 1.2); scene.add(warmLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 沙发(左后) + 挂钟 + 飘窗(右后) + 猫窝 + 大门(最左) + 茶几 + 猫碗
const room = new THREE.Group(); scene.add(room);
const add = (o, x, y, z, parent = room) => { o.position.set(x, y, z); parent.add(o); return o; };
let glassMat;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 3.5);
  const floor = mesh(new THREE.PlaneGeometry(24, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; add(floor, 0, 0, 3);
  add(mesh(new THREE.PlaneGeometry(24, 9), std('#e7a3c4'), false, true), 0, 4.5, -3.4);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(14, 9), std('#c3a5e8'), false, true); w.rotation.y = -sx * Math.PI / 2; add(w, sx * 6.6, 4.5, 3.6); }
  add(box(24, 0.18, 0.06, '#ffffff', 0.02), 0, 0.09, -3.37);
  const cols = ['#ffd76a', '#c9b3ee', '#ffffff', '#f08fb2'];
  for (let i = 0; i < 9; i++) { const f = mesh(new THREE.ConeGeometry(0.16, 0.32, 3), std(cols[i % 4])); f.rotation.set(Math.PI, 0, 0); f.scale.z = 0.2; add(f, -3.4 + i * 0.5, 4.75 - 0.18 * Math.sin(Math.PI * i / 8), -3.33); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat), 2.6, 2.45, -3.38);
  for (const [w, h, x, y] of [[2.7, 0.16, 2.6, 3.45], [0.16, 2.1, 1.3, 2.45], [0.16, 2.1, 3.9, 2.45], [0.1, 1.9, 2.6, 2.45]]) add(box(w, h, 0.14, '#ffffff', 0.03), x, y, -3.33);
  add(box(3.0, 0.9, 1.2, '#fff6ea', 0.06), 2.6, 0.45, -2.8);
  add(box(2.9, 0.16, 1.1, '#e3d6fa', 0.07), 2.6, 0.98, -2.8);
  add(box(0.5, 0.42, 0.2, '#ffd76a', 0.1), 1.5, 1.25, -3.2).rotation.z = 0.15;
  // 绿植
  add(box(0.7, 0.7, 0.7, '#f6c77a', 0.08), 4.9, 0.35, -2.6);
  for (let i = 0; i < 5; i++) { const l = box(0.18, 0.9, 0.06, '#6fbf7f', 0.05); l.rotation.z = (i - 2) * 0.35; add(l, 4.9 + (i - 2) * 0.12, 1.1, -2.6); }
}
const curtains = [];
for (const x of [1.0, 4.2]) { const g = new THREE.Group(); add(g, x, 3.75, -3.2); const c = box(0.5, 2.5, 0.12, '#f4889c', 0.05); c.position.y = -1.2; g.add(c); curtains.push(g); }
// 沙发 (面向 +z)
const sofa = new THREE.Group(); add(sofa, -1.3, 0, -2.3);
{
  const sofaM = std('#86bdf0');
  add(box(3.2, 0.7, 1.2, sofaM, 0.12), 0, 0.45, 0, sofa);
  add(box(3.2, 1.0, 0.4, sofaM, 0.12), 0, 1.2, -0.5, sofa);
  for (const x of [-1.65, 1.65]) add(box(0.4, 1.1, 1.2, sofaM, 0.12), x, 0.55, 0, sofa);
  for (const x of [-0.75, 0.75]) add(box(1.4, 0.25, 1.0, '#b6d6f6', 0.1), x, 0.92, 0.05, sofa);
  add(box(0.55, 0.55, 0.18, '#ffd3e0', 0.1), 1.1, 1.3, -0.25, sofa).rotation.z = -0.2;
  add(box(0.5, 0.5, 0.18, '#fff0b8', 0.1), -1.15, 1.28, -0.25, sofa).rotation.z = 0.2;
}
// 挂钟 (沙发正上方)
const clockG = new THREE.Group(); add(clockG, -1.3, 3.55, -3.32);
const hands = {};
{
  const face = canvasTex(256, 256, (g) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-4, -12, 8, i % 3 ? 14 : 24); g.restore(); }
  });
  add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 40), std('#c9b3ee')), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.54, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })), 0, 0, 0.056, clockG);
  for (const sx of [-1, 1]) add(mesh(new THREE.ConeGeometry(0.17, 0.34, 4), std('#c9b3ee')), sx * 0.42, 0.55, 0, clockG).rotation.z = -sx * 0.5;
  const mk = (len, w, c, z) => { const p = new THREE.Group(); add(p, 0, 0, z, clockG); const b = box(w, len, 0.02, c, 0.01); b.position.y = len / 2 - 0.04; p.add(b); return p; };
  hands.h = mk(0.3, 0.06, INK, 0.07); hands.m = mk(0.44, 0.04, INK, 0.08);
  add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), std(RED)), 0, 0, 0.1, clockG).rotation.x = Math.PI / 2;
}
function setClock(h, m) { hands.m.rotation.z = -m / 60 * Math.PI * 2; hands.h.rotation.z = -(h + m / 60) / 12 * Math.PI * 2; }
const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#c9b3ee'), false, true); add(rug, 0.2, 0.015, 0.3);
const rugIn = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.034, 48), std('#fff6ea'), false, true); add(rugIn, 0.2, 0.015, 0.3);
// 大门 (后墙最左边, 往里开)
const door = new THREE.Group(); add(door, -4.95, 0, -3.3);
{
  for (const [w, h, x, y] of [[1.6, 0.16, 0.65, 2.66], [0.16, 2.7, -0.15, 1.35], [0.16, 2.7, 1.45, 1.35]]) add(box(w, h, 0.18, '#ffffff', 0.03), x, y, 0.02, door);
  add(mesh(new THREE.PlaneGeometry(1.44, 2.58), new THREE.MeshBasicMaterial({ color: '#ffe9b8' })), 0.65, 1.29, -0.03, door);   // 门外楼道的暖光
  const leaf = new THREE.Group(); add(leaf, 0, 0, 0.04, door); door.userData.leaf = leaf;
  add(box(1.42, 2.56, 0.1, '#f6c77a', 0.04), 0.71, 1.28, 0, leaf);
  for (const y of [0.75, 1.85]) add(box(1.0, 0.7, 0.03, '#ffd99a', 0.03), 0.71, y, 0.06, leaf);
  add(mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#ffd76a', { metalness: 0.4, roughness: 0.3 })), 1.25, 1.25, 0.12, leaf);
  add(box(1.1, 0.04, 0.6, '#ff8fab', 0.02), 0.65, 0.02, 0.5, door);   // 门垫
}
// 茶几 (沙发前, 偏右)
const table = new THREE.Group(); add(table, 1.9, 0, -1.2);
{
  add(box(1.3, 0.12, 0.8, '#fff6ea', 0.05), 0, 0.62, 0, table);
  for (const [x, z] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) add(box(0.1, 0.58, 0.1, '#b98252', 0.03), x, 0.29, z, table);
  add(mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.05, 28), std('#ffffff')), 0.15, 0.71, 0.05, table);
  for (let i = 0; i < 4; i++) add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 18), std('#e0a35c')), 0.15 + Math.sin(i * 1.6) * 0.14, 0.76, 0.05 + Math.cos(i * 1.6) * 0.1, table);
  add(box(0.24, 0.3, 0.24, '#c9b3ee', 0.05), -0.35, 0.83, -0.05, table);   // 杯子
}
// 被咬坏的粉色拖鞋 (原因④的证物) + 一撮绒毛
const slipper = new THREE.Group(); add(slipper, -0.9, 0, 1.35); slipper.rotation.y = 0.5;
const fluff = [];
{
  add(box(0.34, 0.07, 0.72, '#ff8fab', 0.03), 0, 0.035, 0, slipper);
  const strap = box(0.36, 0.14, 0.26, '#ffd3e0', 0.06); strap.rotation.z = 0.25; add(strap, 0.02, 0.13, 0.16, slipper);
  add(box(0.12, 0.05, 0.14, '#fff6ea', 0.02), 0.14, 0.09, 0.32, slipper);   // 咬掉的豁口露出白色内衬
  const r = rng(4);
  for (let i = 0; i < 9; i++) { const f = box(0.06, 0.06, 0.06, i % 2 ? '#ffd3e0' : '#ffffff', 0.02); add(f, (r() - 0.3) * 0.7, 0.03, 0.25 + r() * 0.55, slipper); f.rotation.set(r() * 3, r() * 3, 0); fluff.push(f); }
}

// 角色
const dog = makeDogFor('D'); scene.add(dog.root);
const girl = makeGirl('D'); scene.add(girl.root);
const mom = makeDogFor('F'); scene.add(mom.root);      // 回忆里的狗妈妈 (奶油黄 + 格纹蝴蝶结)
const pup = makeDogFor('D'); scene.add(pup.root);      // 小时候的豆豆
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const motes = makeSparkles(90, [6, 5, 5], '#ffd89a', 1.4, 21, 0.35); scene.add(motes);
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 回忆里的草地 + 小花
const meadow = new THREE.Group(); scene.add(meadow);
{
  add(mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.4, 48), std('#a8d98a'), false, true), 0, -0.2, 0, meadow);
  const r = rng(12), cols = ['#ffffff', '#ffd76a', '#ffb3cf', '#c9b3ee'];
  for (let i = 0; i < 26; i++) {
    const a = r() * 7, d = 1.4 + r() * 1.9, f = new THREE.Group(); add(f, Math.cos(a) * d, 0, Math.sin(a) * d, meadow);
    add(box(0.03, 0.22, 0.03, '#6fbf7f', 0.01), 0, 0.11, 0, f);
    add(box(0.13, 0.05, 0.13, cols[i % 4], 0.02), 0, 0.24, 0, f).rotation.y = r();
    add(box(0.05, 0.06, 0.05, '#f2b33d', 0.02), 0, 0.27, 0, f);
  }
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
function bubble(s, x, y, size, age, tailDir = 1, o = {}) {
  if (age < 0) return;
  const k = back(age / 0.3) * (o.scale || 1); y += 6 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.9;
  ctx.fillStyle = o.bg || '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30);
  if (tailDir) { ctx.moveTo(tailDir * 20, h / 2 - 2); ctx.lineTo(tailDir * 60, h / 2 + 46); ctx.lineTo(tailDir * 70, h / 2 - 2); ctx.closePath(); }
  ctx.stroke(); ctx.fill(); txt(s, 0, 2, size, o.fg || INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { obj.updateMatrixWorld(true); v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// 箭头标签: 圆角牌子 + 一根线指向画面里的东西
function callout(s, x, y, tx, ty, size, age, bg = '#ffffff', fg = INK) {
  if (age < 0) return;
  const a = clamp(age / 0.3);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = bg === '#ffffff' ? INK : bg; ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, tx, a), lerp(y, ty, a)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = bg === '#ffffff' ? INK : bg; ctx.beginPath(); ctx.arc(tx, ty, 10 * a, 0, 7); ctx.fill(); ctx.restore();
  pill(s, x, y, size, bg, fg, age);
}
// 舔的小特效: 粉色弧线 + "舔"
function lickFx(x, y, t, rate, scale = 1) {
  const ph = (t * rate) % 1; if (ph > 0.6) return;
  const u = ph / 0.6;
  ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u); ctx.strokeStyle = '#ff7fa6'; ctx.lineWidth = 8 * scale; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, (40 + i * 22) * scale * (0.6 + 0.6 * u), -2.4 + i * 0.15, -1.2 - i * 0.15); ctx.stroke(); }
  txt('舔', x + 70 * scale, y - 80 * scale - 20 * u, 46 * scale, '#ffffff', '#e8588a', 9); ctx.restore();
}

function drawHUD(sc, lt, gt, i) {
  const [dur, name, n, , , reason, key] = sc;
  if (['title', 'tips', 'end'].includes(name) || tint === 'memory') return;
  if (reason) { if (lt < 1.9) return; lt -= 1.9; }
  const x = 34, y = 196;
  txt('今日被舔', x, y, 44, '#fff', INK, 8, 'left');
  txt('L I C K S  T O D A Y', x, y + 36, 20, '#fff', INK, 4, 'left');
  const prev = SCENES[i - 1][2] || 0;
  const num = Math.round(lerp(prev, n, smooth(lt / Math.min(4, dur * 0.7))));
  const ns = 120 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(num), x, y + 116, ns, name === 'warm' ? '#bdf7c6' : '#fff', INK, 10, 'left');
  const t2 = name === 'warm' ? '只舔了一下' : `原因${NUM[reason]} ${key}`;
  ctx.font = `32px ${FONT}`; const tw = ctx.measureText(t2).width + 40;
  const ta = back(clamp((lt - 0.3) / 0.35));
  ctx.save(); ctx.translate(x, y + 196); ctx.scale(ta, ta);
  ctx.fillStyle = name === 'warm' ? MINT : RED; ctx.beginPath(); ctx.roundRect(0, 0, tw, 52, 26); ctx.fill();
  txt(t2, tw / 2, 27, 32, '#fff'); ctx.restore();
}
// 每个原因开头: 中间大号章节牌, 1.6 秒后淡出 (让观众一眼知道现在讲第几个)
function chapter(sc, lt) {
  const [, name, , , , reason, key] = sc; if (!reason) return;
  if (lt > 1.9) return;
  const a = back(clamp(lt / 0.4)), fade = 1 - smooth((lt - 1.5) / 0.4);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(540, 400); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-300, -110, 600, 220, 40); ctx.fill();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(-110, -150, 220, 70, 35); ctx.fill();
  txt(`原因 ${NUM[reason]}`, 0, -114, 40, '#fff');
  txt(key, 0, 10, 84, LAV);
  ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1540 - (lines.length - 1) * 40;
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.2 - i * 0.35; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.8) { ctx.globalAlpha = clamp((lt - 0.8) / 0.3); txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6); ctx.globalAlpha = 1; }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(clamp(lt / 0.7))) * 5;
const faceTo = (dx, dz) => Math.atan2(dx, dz);
let CAM;
function shot(pos, tgt, o = {}) { CAM = { pos, tgt, fov: 38, roll: 0, hand: 1, punch: true, dof: null, ap: 0.0025, shake: 0, sunOff: null, ...o }; }
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const _wv = new THREE.Vector3();
function wp(obj, p) { obj.updateMatrixWorld(true); _wv.set(...p); obj.localToWorld(_wv); return [_wv.x, _wv.y, _wv.z]; }
function frame(obj, tgt, cam, o = {}) { shot(wp(obj, cam), wp(obj, tgt), o); }
const sub = (lt, cuts) => { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return k; };
const DS = 0.95;
function standGirl(x, z, ry, lt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, ry, 0); girl.update(lt, o); girl.root.position.x = x; girl.root.position.z = z;
}
function kneelGirl(x, z, ry, lt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, ry, 0);
  girl.update(lt, { kneel: true, ...o });
  girl.root.position.set(x, -1.12 + girl.root.position.y, z);
}
function placeDog(x, y, z, ry, d = dog) { d.root.visible = true; d.root.position.set(x, y, z); d.root.rotation.set(0, ry, 0); }
// 舔脸的标准站位: 女生跪着朝 A 方向 (A = π/2 是朝 +x), 狗狗站起来面对她. P = 当前站位 [x, z, A]
const GX = -0.25, GZ = 0.5, A0 = Math.PI / 2 - 0.7;
let P = [GX, GZ, A0];
function lickPose(lt, gt, go = {}, dop = {}, pose = [GX, GZ, A0]) {
  P = pose; const [x, z, A] = pose;
  kneelGirl(x, z, A, lt, { headYaw: 0, look: 0, ...go });
  placeDog(x + 0.32 * Math.sin(A), 0, z + 0.32 * Math.cos(A), A + Math.PI);
  dog.update(gt, { rear: 1, excited: true, headYaw: 0, look: 0, ...dop });
}
// 站位本地坐标 → 世界: lx = 女生左手边 (A=π/2 时朝 +z, 即镜头一侧), y, lz = 女生前方
function rel(lx, y, lz, pose = P) { const [x, z, A] = pose; return [x + lz * Math.sin(A) - lx * Math.cos(A), y, z + lz * Math.cos(A) + lx * Math.sin(A)]; }
const TWO = (k, o = {}) => shot(rel(lerp(5.0, 4.5, k), 1.9, lerp(4.0, 3.6, k)), rel(0, 1.45, 0.3), { fov: 36, ...o });   // 3/4 正面: 看得到她的脸                // 侧面双人
const OTS = (k, o = {}) => shot(rel(lerp(3.0, 2.7, k), 2.35, lerp(3.4, 3.0, k)), rel(0, 1.55, 0.15), { fov: 38, ...o });     // 过狗狗肩膀拍她的脸
let PUPX = -0.78, PUPZ = 0.55;
const faceGirl = () => wp(girl.root, [0, 2.75, 0.25]);

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; meadow.visible = false; sofa.visible = true; slipper.visible = false;
  dog.root.visible = true; girl.root.visible = false; mom.root.visible = false; pup.root.visible = false; hearts.forEach(h => h.visible = false);
  motes.visible = false; petals.visible = true;
  dog.root.scale.setScalar(DS); girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(0.85);
  girl.arms.forEach(a => a.rotation.set(0, 0, 0));
  door.userData.leaf.rotation.y = 0;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  warmLight.intensity = 0; bloom.strength = 0.18; tint = null;
  setSky('#79b6f0', '#cfe6fb'); glassMat.color.set('#ffffff');
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 1.7 + i); });
  setClock(4, 30 + gt * 0.6);
  shot([0.5, 3.0, 9.5], [0, 1.3, -0.5]);
  switch (name) {
    case 'title': {   // 冷开场: 远景 (客厅全貌) 缓慢推到侧面双人近景 — 豆豆扑上来舔脸, 她闭着眼笑. 标题卡压在上方.
      const lick = lt > 0.9;
      lickPose(lt, gt, { joy: lick, closed: lick && (lt % 1.3) < 0.9, headTilt: lick ? -0.12 : 0, headPitch: -0.05 }, { lick: lick ? 2.2 : 0, rear: smooth((lt - 0.4) / 0.5) });
      if (lt < 0.4) { dog.root.position.x += 0.4 * Math.sin(A0) * (1 - lt / 0.4); dog.root.position.z += 0.4 * Math.cos(A0) * (1 - lt / 0.4); }
      const e = smooth(lt / 4.0);
      shot(lerp3(rel(8.5, 3.4, 6.5), rel(5.0, 1.9, 4.0), e), lerp3(rel(0, 1.4, 0.2), rel(0, 1.45, 0.3), e), { fov: lerp(40, 36, e), hand: 0.3, punch: false });
      L(() => { if (lick) { const [x, y] = proj(girl.root, [0, 2.75, 0.4]); lickFx(x + 20, y, gt, 2.2, 0.9); } });
      break;
    }
    case 'puppy': {   // ① 回忆 (暖色滤镜 + 胶片边框): 草地上狗妈妈趴着, 小豆豆踮脚舔妈妈嘴角 → 硬切回现在: 长大的豆豆照样舔她的脸 (同一个动作的匹配剪辑)
      const k = sub(lt, [4.2]);
      if (k === 0) {
        room.visible = false; meadow.visible = true; dog.root.visible = false; petals.visible = false;
        setSky('#ffcf9e', '#fff0d6'); hemi.color.set('#fff0dc'); sun.color.set('#ffe0b0'); tint = 'memory';
        mom.root.scale.setScalar(1.25); placeDog(0.35, 0, -0.1, -Math.PI / 2 + 0.5, mom);
        mom.update(gt * 0.7, { lie: 1, closed: lt > 2.2, happy: lt > 2.2, headYaw: 0.15, tongue: false, headPitch: 0.15 });
        pup.root.scale.setScalar(0.55); placeDog(PUPX, 0, PUPZ, Math.PI / 2, pup);
        pup.update(gt, { rear: 0.35, excited: true, lick: lt > 1.0 ? 2.4 : 0, headYaw: 0, look: 0, headPitch: -0.15 });
        const e = smooth(lt / 4.2);
        shot(lerp3([-0.1, 1.4, 6.2], [-0.15, 1.3, 5.2], e), [-0.15, 0.8, 0.05], { fov: 38, hand: 0.25, dof: [-0.2, 0.75, 0.1], ap: 0.002 });
        L(() => pill('小时候', 540, 470, 46, 'rgba(255,255,255,0.92)', '#b0703a', lt - 0.2));
        L(() => { if (lt > 1.4) { const [x, y] = proj(pup.root, [0, 1.6, 0.55]); callout('舔妈妈的嘴角', 760, 880, x, y, 42, lt - 1.4); } });
        L(() => { if (lt > 2.4) pill('＝“妈妈，我饿了”', 600, 1180, 50, RED, '#fff', lt - 2.4); });
        L(() => { if (lt > 1.0) { const [x, y] = proj(pup.root, [0, 1.3, 0.7]); lickFx(x, y, gt, 2.4, 0.6); } });
      } else {
        lickPose(lt, gt, { joy: true, closed: (lt % 1.4) < 0.8, headTilt: -0.1 }, { lick: 2.0 });
        const e = smooth((lt - 4.2) / 2.8);
        OTS(e, { hand: 0.3, punch: false });
        L(() => pill('长大了，这个习惯还在', 540, 640, 44, 'rgba(255,255,255,0.94)', INK, lt - 4.4));
        L(() => { const [x, y] = proj(girl.root, [0, 2.75, 0.4]); lickFx(x + 20, y, gt, 2.0, 0.9); });
      }
      break;
    }
    case 'hello': {   // ② 3 个镜头: 狗视角低机位对着门, 门开逆光 → 侧面跟拍: 豆豆冲过去 → 双人近景: 她蹲下, 豆豆站起来舔脸
      const k = sub(lt, [2.2, 3.4]);
      const open = smooth((lt - 0.4) / 0.6);
      door.userData.leaf.rotation.y = 1.6 * open;
      if (k < 2) {
        const w = clamp((lt - 0.8) / 1.4);
        standGirl(lerp(-4.25, -3.9, w), lerp(-3.4, -2.4, w), 0.35, lt, { walk: w < 1, wave: lt > 1.5, joy: true, look: 0.4 });
        const run = clamp((lt - 2.2) / 1.2);
        placeDog(lerp(1.0, -3.2, smooth(run)), Math.abs(Math.sin(run * Math.PI * 5)) * 0.12 * (run > 0 && run < 1), lerp(1.2, -1.4, smooth(run)), faceTo(-4.2, -2.6));
        dog.update(gt * (run > 0 && run < 1 ? 1.5 : 1), { walk: run > 0 && run < 1, excited: true, headYaw: 0, look: 0, lookUp: lt > 0.6 });
        if (k === 0) { shot(lerp3([0.3, 0.9, 2.8], [0.1, 0.9, 2.4], lt / 2.2), [-4.0, 1.7, -3.0], { fov: 36, hand: 0.25, dof: [-4.0, 1.7, -3.0], ap: 0.0012 }); bloom.strength = 0.18 + 0.4 * open; }
        else { const d = dog.root.position; shot([d.x + 1.0, 1.2, d.z + 4.6], [d.x - 0.5, 0.8, d.z - 0.4], { fov: 42, punch: false, hand: 0.6 }); }
        L(() => { if (k === 0 && lt > 0.7) { const [x, y] = proj(dog.root, [0, 1.8, 0.3]); pop2('耳朵竖起来了！', x, y - 40, 44, lt - 0.7); } });
        L(() => { if (k === 1) bubble('汪！汪！', 640, 760, 52, lt - 2.3, -1); });
      } else {
        // 门口: 她蹲下, 豆豆站起来扑着舔 (过狗狗肩膀拍她的笑脸)
        lickPose(lt, gt, { joy: true, closed: (lt % 1.2) < 0.7, headTilt: -0.12 }, { lick: 2.6 }, [-4.0, -1.9, Math.PI / 2 - 0.6]);
        OTS(smooth((lt - 3.4) / 3.1), { hand: 0.4, punch: false });
        L(() => { const [x, y] = proj(dog.root, [0, 2.4, 0.4]); bubble('你回来啦！', clamp(x + 120, 300, 800), clamp(y - 60, 560, 1200), 50, lt - 3.7, -1); });
        L(() => { const [x, y] = proj(girl.root, [0, 2.75, 0.4]); lickFx(x + 20, y, gt, 2.6, 0.85); });
      }
      break;
    }
    case 'smell': {   // ③ 2 个镜头: 她脸部近景 + 豆豆鼻子凑过来闻 (气味粒子飘进鼻子), 三个箭头标签 → 拉开 + 白卡片: 人 vs 狗 嗅觉对比条
      const k = sub(lt, [3.8]);
      P = [GX, GZ, A0]; kneelGirl(GX, GZ, A0, lt, { joy: true, look: 0.2, headTilt: -0.08 });
      { const d = rel(0, 0, 0.42); placeDog(d[0], 0, d[2], A0 + Math.PI); }
      const sniff = Math.sin(gt * 18) * 0.02;
      dog.update(gt, { rear: 1, excited: false, headYaw: 0, look: 0, tongue: false, headPitch: sniff - 0.05 });
      if (k === 0) {
        const f = faceGirl(), e = smooth(lt / 3.8);
        shot(rel(lerp(3.2, 2.8, e), 1.9, lerp(2.0, 1.8, e)), rel(0, 1.65, 0.35), { fov: 40, hand: 0.25, dof: f, ap: 0.0015 });
        // 气味粒子: 从脸上飘向狗鼻子
        L(() => {
          const [fx, fy] = proj(girl.root, [0, 2.6, 0.45]), [nx, ny] = proj(dog.raw.headPiv, [0, 0.22, 0.66]);
          for (let i = 0; i < 10; i++) {
            const u = (gt * 0.6 + i / 10) % 1, x = lerp(fx, nx, u), y = lerp(fy, ny, u) + 30 * Math.sin(u * 9 + i);
            ctx.globalAlpha = Math.sin(Math.PI * u) * 0.9; ctx.fillStyle = ['#ffd76a', '#ffb3cf', '#bdf7c6'][i % 3];
            ctx.beginPath(); ctx.arc(x, y, 10 + 6 * Math.sin(i), 0, 7); ctx.fill();
          }
          ctx.globalAlpha = 1;
          pill('闻闻闻', nx + 40, ny - 150, 40, 'rgba(255,255,255,0.92)', INK, lt - 0.3);
        });
        const tags = [['咸咸的汗', 0.9, [-0.15, 3.05, 0.46], 260, 620], ['护肤品的香味', 1.7, [-0.3, 2.7, 0.46], 260, 1250], ['刚吃的零食', 2.5, [0.02, 2.5, 0.46], 760, 1330]];
        tags.forEach(([s, t0, p, x, y]) => L(() => { if (lt > t0) { const [tx, ty] = proj(girl.root, p); callout(s, x, y, tx, ty, 42, lt - t0); } }));
      } else {
        shot(rel(lerp(5.8, 5.3, smooth((lt - 3.8) / 3.7)), 1.1, lerp(4.6, 4.2, smooth((lt - 3.8) / 3.7))), rel(0, 2.75, 0.4), { fov: 38, hand: 0.25, punch: false, dof: rel(0, 1.5, 0.55), ap: 0.004 });
        L(() => {
          const a = back(clamp((lt - 3.9) / 0.4)); if (a <= 0) return;
          ctx.save(); ctx.translate(560, 720); ctx.scale(a, a);
          ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-420, -230, 840, 460, 40); ctx.fill();
          txt('鼻子里的“嗅觉感受器”', 0, -168, 46, INK);
          const g1 = smooth((lt - 4.3) / 0.6), g2 = smooth((lt - 4.9) / 1.4);
          txt('人', -360, -40, 52, INK); txt('狗', -360, 110, 52, INK);
          ctx.fillStyle = '#86bdf0'; ctx.beginPath(); ctx.roundRect(-300, -72, Math.max(8, 16 * g1), 64, 14); ctx.fill();
          ctx.fillStyle = '#a98fdc'; ctx.beginPath(); ctx.roundRect(-300, 78, Math.max(8, 690 * g2), 64, 14); ctx.fill();
          if (g1 > 0.5) txt('约 500 万个', -260, -40, 40, INK, null, 0, 'left');
          if (g2 > 0.9) txt('最多约 3 亿个', 360, 192, 40, RED, null, 0, 'right');
          ctx.restore();
        });
        L(() => { if (lt > 6.0) pill('你的脸，对它来说“香喷喷”', 560, 1010, 44, RED, '#fff', lt - 6.0); });
      }
      break;
    }
    case 'sorry': {   // ④ 3 个镜头: 插入镜头 (俯拍被咬坏的拖鞋) → 过肩: 她叉腰低头 "豆豆！", 豆豆飞机耳 + 委屈眼 → 她蹲下, 豆豆轻轻舔她下巴, 她气消了
      const k = sub(lt, [1.8, 3.9]), k1b = lt > 2.9;
      slipper.visible = true; fluff.forEach((f, i) => f.position.y = 0.03 + 0.02 * Math.abs(Math.sin(gt * 2 + i)));
      if (k < 2) {
        standGirl(-0.9, -0.2, 0.55, lt, { look: 0.5, headPitch: 0.35, sad: k === 1, headTilt: -0.1 });
        if (k === 1) girl.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.7; a.rotation.x = 0.4; });   // 叉腰
        placeDog(0.25, 0, 0.75, faceTo(-1.1, -0.95));
        dog.update(gt * 0.8, { sorry: true, earsBack: 1, headPitch: 0.25, tongue: false, look: -0.2, headYaw: 0.15 * Math.sin(gt * 1.5) });
        dog.raw.bodyPivot.position.y -= 0.08;
        if (k === 0) { const s = slipper.position; shot(lerp3([s.x + 0.3, 3.4, s.z + 1.9], [s.x + 0.25, 3.0, s.z + 1.6], lt / 1.8), [s.x, 0.1, s.z - 0.2], { fov: 40, hand: 0.2 }); }
        else if (!k1b) { girl.root.visible = false; const d = wp(dog.root, [0, 0.9, 0.4]), e = wp(girl.root, [0, 3.3, -0.4]); shot(lerp3(e, [e[0], e[1] - 0.2, e[2]], smooth((lt - 1.8) / 1.1)), d, { fov: 44, hand: 0.4, punch: false }); }   // 她的主观俯拍
        else { const g = wp(girl.root, [0, 2.7, 0]), c = wp(dog.root, [0.35, 1.2, -1.3]); shot(lerp3(c, [c[0], c[1] - 0.1, c[2]], smooth((lt - 2.9) / 1.0)), g, { fov: 46, hand: 0.4, punch: false }); }   // 反打: 狗狗视角仰拍她
        L(() => { if (k === 0) { const [x, y] = proj(slipper, [0, 0.1, 0]); pill('证物：被咬坏的拖鞋', x, y - 260, 44, RED, '#fff', lt - 0.3); } });
        L(() => { if (k1b && k === 1) { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('豆豆！！', clamp(x - 160, 260, 820), clamp(y - 60, 560, 1100), 58, lt - 3.0, 1); } });
        L(() => { if (k === 1 && !k1b && lt > 2.2) { const [x, y] = proj(dog.root, [0, 1.9, 0.4]); pop2('呜……', clamp(x + 120, 250, 830), clamp(y, 560, 1300), 54, lt - 2.2); } });
      } else {
        lickPose(lt, gt, { sad: lt < 5.6, joy: lt > 5.6, headPitch: 0.15, look: 0.1 }, { lick: 1.1, sorry: lt < 5.6, earsBack: lt < 5.6 ? 1 : 0, excited: false, headPitch: 0.1 });
        const e = smooth((lt - 3.9) / 3.1);
        TWO(e, { hand: 0.25, punch: false });
        L(() => { const [x, y] = proj(dog.root, [0, 2.4, 0.3]); bubble('别生气嘛……', clamp(x + 150, 300, 800), y - 80, 48, lt - 4.2, -1); });
        L(() => { const [x, y] = proj(girl.root, [0, 2.55, 0.4]); lickFx(x + 20, y, gt, 1.1, 0.75); });
        L(() => { if (lt > 5.6) { const [x, y] = proj(girl.root, [0, 3.3, 0]); pop2('好啦好啦～', clamp(x - 60, 260, 800), y - 40, 46, lt - 5.6); } });
      }
      break;
    }
    case 'reward': {  // ⑤ 2 个镜头: 正面双人中景, 她笑得往后仰 "好痒哈哈哈" → 推远 + 循环图: 舔一下 → 你笑了 → 摸摸它 → 再舔一下
      const k = sub(lt, [3.2]);
      lickPose(lt, gt, { joy: true, closed: (lt % 1.0) < 0.6, headTilt: -0.18 + 0.06 * Math.sin(gt * 6), headPitch: -0.12, pet: lt > 3.6 }, { lick: 2.4, happy: (lt % 1.6) > 1.0 });
      if (k === 0) OTS(smooth(lt / 3.2), { hand: 0.35 });
      else shot(rel(lerp(5.8, 5.3, smooth((lt - 3.2) / 3.8)), 1.0, lerp(4.6, 4.2, smooth((lt - 3.2) / 3.8))), rel(0, 2.0, 0.4), { fov: 40, hand: 0.25, punch: false });
      L(() => { if (k === 0) { const [x, y] = proj(girl.root, [0, 3.4, 0]); pop2('好痒哈哈哈～', clamp(x - 40, 280, 800), y - 30, 50, lt - 0.6); } });
      L(() => { const [x, y] = proj(girl.root, [0, 2.75, 0.4]); lickFx(x + 20, y, gt, 2.4, k ? 0.6 : 0.9); });
      L(() => {   // 循环图
        if (k === 0) return;
        const a = back(clamp((lt - 3.3) / 0.4)); if (a <= 0) return;
        const cx = 600, cy = 700, R = 175, nodes = ['舔一下', '你笑了', '摸摸它'];
        ctx.save(); ctx.translate(cx, cy); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(0, 0, R + 95, 0, 7); ctx.fill();
        ctx.strokeStyle = PINK; ctx.lineWidth = 9; ctx.lineCap = 'round';
        const spin = (lt - 3.3) * 1.3;
        for (let j = 0; j < 3; j++) {
          const a0 = -Math.PI / 2 + j * 2 * Math.PI / 3 + 0.42, a1 = a0 + 2 * Math.PI / 3 - 0.84;
          ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
          const hx = Math.cos(a1) * R, hy = Math.sin(a1) * R, ang = a1 + Math.PI / 2;
          ctx.fillStyle = PINK; ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * 22, hy + Math.sin(ang) * 22); ctx.lineTo(hx + Math.cos(ang + 2.4) * 20, hy + Math.sin(ang + 2.4) * 20); ctx.lineTo(hx + Math.cos(ang - 2.4) * 20, hy + Math.sin(ang - 2.4) * 20); ctx.fill();
        }
        const hot = Math.floor(spin) % 3;
        nodes.forEach((s, j) => { const an = -Math.PI / 2 + j * 2 * Math.PI / 3, x = Math.cos(an) * R, y = Math.sin(an) * R;
          const on = j === hot, sz = on ? 46 : 40;
          ctx.font = `${sz}px ${FONT}`; const w = ctx.measureText(s).width + 40;
          ctx.fillStyle = on ? RED : '#ffffff'; ctx.strokeStyle = PINK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 36, w, 72, 36); ctx.fill(); ctx.stroke();
          txt(s, x, y + 2, sz, on ? '#fff' : INK); });
        txt('越舔越', 0, -24, 40, LAV); txt('开心', 0, 30, 52, LAV);
        ctx.restore();
      });
      break;
    }
    case 'tips': {    // 小提醒: 紫色台子, 豆豆乖乖坐好, 她蹲在旁边摸头; 4 张卡片一张一张弹出 (每张停留够久, 看得清)
      room.visible = false; stage.visible = true; stage.material.color.set('#b79be6'); setSky('#8e6fd6', '#d6c6ff');
      kneelGirl(-0.75, -0.2, 0.45, lt, { joy: true, look: 0.4, headYaw: 0.3, pet: true });
      placeDog(0.55, drop(lt), 0.2, -0.45);
      dog.update(gt, { happy: (lt % 2.5) > 1.6, headYaw: -0.2, look: -0.4, lookUp: true });
      { const a = lerp(-0.25, 0.2, smooth(lt / dur)); shot([6.6 * Math.sin(a), 1.6, 6.6 * Math.cos(a)], [0.0, 1.5, 0.0], { fov: 40, hand: 0.25 }); }
      L(() => pill('小提醒', 540, 250, 52, RED, '#fff', lt - 0.1));
      [['✓ 偶尔舔舔表达爱意，没关系', MINT], ['✗ 别让它舔伤口、眼睛和嘴巴', RED], ['✓ 被舔完，记得洗洗脸和手', MINT], ['! 舔个不停？可能是无聊或焦虑', GOLD]]
        .forEach(([s, c], i) => L(() => {
          const age = lt - 0.6 - i * 1.0; if (age < 0) return;
          const a = back(age / 0.35), y = 370 + i * 108;
          ctx.save(); ctx.translate(540, y); ctx.scale(a, a);
          ctx.font = `40px ${FONT}`; const w = 820;
          ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-w / 2, -42, w, 84, 42); ctx.fill();
          ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-w / 2, -42, 18, 84, [42, 0, 0, 42]); ctx.fill();
          txt(s, -w / 2 + 50, 2, 40, INK, null, 0, 'left'); ctx.restore();
        }));
      break;
    }
    case 'warm': {    // 反转 (一镜到底, 不剪): 傍晚暖光, 她抱膝坐在地毯上哭; 豆豆慢慢走过来, 轻轻舔一下她的脸, 把头靠上去 → 她笑了, 摸摸它
      setSky('#f6a37a', '#ffd2a8'); glassMat.color.set('#ffc9a8'); sun.color.set('#ffb47a'); hemi.color.set('#ffd9c4');
      warmLight.position.set(0.2, 2.2, 1.2); warmLight.intensity = 3 + 2 * smooth(lt / dur); bloom.strength = 0.3;
      petals.visible = false; motes.visible = true; motes.position.set(0.2, 0, 0.4);
      const smile = lt > 4.8;
      kneelGirl(GX, GZ, A0, lt, { sad: !smile, cry: smile ? 0 : 0.8, joy: smile, headPitch: smile ? 0.05 : 0.4, look: smile ? 0.2 : 0, sob: !smile && lt < 2.6, pet: lt > 5.2 });
      const wk = clamp(lt / 2.6);
      const rearK = smooth((lt - 2.7) / 0.6) * (1 - smooth((lt - 4.6) / 0.6));
      P = [GX, GZ, A0]; const dp = rel(0, 0, 0.32), st0 = rel(-1.2, 0, 2.6);
      placeDog(lerp(st0[0], dp[0], smooth(wk)), 0, lerp(st0[2], dp[2], smooth(wk)), wk < 1 ? faceTo(dp[0] - st0[0], dp[2] - st0[2]) : A0 + Math.PI);
      dog.update(gt * (wk < 1 ? 0.9 : 0.7), { walk: wk < 1, excited: false, rear: rearK * 0.95, lick: lt > 3.3 && lt < 4.0 ? 1.4 : 0, tongue: false, headYaw: 0, look: 0, closed: lt > 5.0, happy: lt > 5.0, headPitch: lt > 4.6 ? 0.2 : 0 });
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = smile; const u = ((lt - 4.8) * 0.35 + i / 7) % 1; h.position.set(0.25 + Math.sin(i * 2.1) * 1.2, 1.5 + u * 2.2, 0.5 + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot(lerp3(rel(8.0, 3.0, 6.5), rel(4.8, 1.9, 3.8), e), lerp3(rel(0, 1.2, 1.0), rel(0, 1.45, 0.3), e), { fov: 38, hand: 0.2, punch: false, dof: rel(0, 1.55, 0.55), ap: 0.0012, sunOff: [6, 4, 3] }); }
      L(() => { if (lt > 3.3 && lt < 4.4) { const [x, y] = proj(girl.root, [0, 2.75, 0.4]); ctx.globalAlpha = Math.sin(Math.PI * clamp((lt - 3.3) / 1.1)); txt('舔', x + 70, y - 70, 50, '#ffffff', '#e8588a', 9); ctx.globalAlpha = 1; } });
      L(() => { if (lt > 5.2) pill('它只是想让你知道：我在呢', 540, 560, 44, 'rgba(255,255,255,0.94)', PINK, lt - 5.2); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      kneelGirl(-0.7, -0.2, 0.35, lt, { joy: true, look: 0.3, headYaw: 0.2, wave: true });
      placeDog(0.75, 0, 0.3, -0.5); dog.update(gt, { hop: true, happy: true, excited: true });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.4, 0.3 + u * 4.0, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot([0, lerp(1.6, 2.8, e), lerp(7.0, 9.2, e)], [0, lerp(2.2, 2.6, e), 0], { hand: 0.3 }); }
      break;
    }
  }
}
function pop2(s, x, y, size, age) { if (age < 0) return; txt(s, x, y + 6 * Math.sin(age * 3), Math.max(4, size * back(age / 0.3)), '#ffffff', INK, 10); }

let tint = null;
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  setup(name, lt, dur, gt);
  const C = CAM, tgt = new THREE.Vector3(...C.tgt);
  const so = C.sunOff || [5, 9, 6];
  sun.target.position.set(C.tgt[0], 0, C.tgt[2]); sun.position.set(C.tgt[0] + so[0], so[1], C.tgt[2] + so[2]);
  const push = C.punch ? 1 - 0.1 * (1 - back(lt / 0.5)) : 1;
  const pos = tgt.clone().add(new THREE.Vector3(...C.pos).sub(tgt).multiplyScalar(push));
  const hh = 0.06 * C.hand, sh = C.shake;
  pos.x += hh * Math.sin(lt * 0.9 + i) + 0.4 * hh * Math.sin(lt * 2.3 + i * 3) + sh * Math.sin(gt * 53);
  pos.y += 0.6 * hh * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = C.fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt);
  camera.rotateZ(C.roll + 0.004 * C.hand * Math.sin(lt * 1.1 + i));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  bokeh.enabled = !!C.dof;
  if (C.dof) { bokeh.uniforms.focus.value = pos.distanceTo(new THREE.Vector3(...C.dof)); bokeh.uniforms.aperture.value = C.ap; bokeh.uniforms.maxblur.value = 0.012; }
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; motes.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (tint === 'memory') {   // 回忆: 暖色 + 暗角 + 胶片边框
    ctx.fillStyle = 'rgba(255,190,120,0.16)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(540, 900, 420, 540, 900, 1150); g.addColorStop(0, 'rgba(120,70,40,0)'); g.addColorStop(1, 'rgba(120,70,40,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back((lt - 0.2) / 0.5);
    if (a > 0) {
      ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -170, 860, 340, 36); ctx.fill();
      txt('为什么狗狗总爱', 0, -70, 76, INK); txt('舔你的脸？', 0, 50, 104, LAV); ctx.restore();
    }
    if (lt > 1.6) txt('5 个原因，一次讲清楚', 540, 760, 52 * back((lt - 1.6) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它舔你的每一下', 540, 420, 72, '#ffffff', '#c23f74', 12);
    txt('都是在说：我爱你', 540, 520, 76, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('♥', 540, 640, 90, '#ff5f8f', '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.4);
    txt('你家狗狗最爱舔哪里？评论区说说 ↓', 540, 760, 42, '#a2285e', '#ffffff', 9);
    ctx.globalAlpha = 1;
  }
  chapter(sc, lt);
  drawHUD(sc, lt, gt, i);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
