// 《假如妈妈每分钟想你一次》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 次数起, 次数止, 字幕, 英文, 时钟, 妈妈状态]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [4.0, 'leave', 0, 1, '第1分钟：你拖着箱子出门\n她在门口站了很久很久', 'Minute 1: You left with your suitcase. She stood at the door for a long, long time.', '08:01', '目送你'],
  [4.0, 'photos', 1, 10, '第10分钟：她把你从小到大的照片\n又从头看了一遍', 'Minute 10: She looks through your photos again, from baby to grown-up.', '08:10', '翻相册'],
  [4.2, 'cook', 10, 60, '第60分钟：习惯性多摆了一副碗筷\n才想起，你已经不在家吃饭了', "Minute 60: Out of habit, she sets a bowl for you — then remembers you're not home.", '12:00', '一个人吃饭'],
  [4.6, 'msg', 60, 240, '第4小时：打了「想你了」又删掉\n只发了一句「天冷了，多穿点」', "Hour 4: She types 'I miss you', deletes it, and sends 'It's cold, dress warm.'", '15:00', '怕打扰你'],
  [4.8, 'night', 240, 960, '第16小时：她在窗边等到深夜\n想你的话，飘过了整座城', 'Hour 16: She waits by the window late into the night. Her thoughts drift across the city.', '23:59', '等你回消息'],
  [5.0, 'years', 960, 525600, '一年有52万多分钟\n不知不觉，她的头发白了', 'A year has over 525,000 minutes. Without anyone noticing, her hair turned grey.', '第365天', '还在想你'],
  [4.8, 'why', 0, 0, '科学家发现：你的一小部分\n可能真的一直留在妈妈身体里', 'Scientists found a small part of you may really stay inside your mom.', '', ''],
  [6.2, 'home', 0, 0, '其实她要的一直不多\n你回家，或者打一个电话', 'What she wants was never much: you coming home, or just a call.', '回家', '你回来了'],
  [4.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '泪目了', '想我妈了', '我妈也是这样', '打了又删 真的', '马上给妈打电话', '今年一定回家',
  '妈妈辛苦了', '看哭了', '白头发那里不行了', '+1', '别让她等太久', '妈，我想你了', '眼泪止不住'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';
const countAt = (sc, lt) => lerp(sc[2], sc[3], clamp(lt / (sc[0] * 0.8)));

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
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 小图标: 方块猫脸 / 妈妈脸 (泡泡里、思考云里用)
function miniCat(g, cx, cy, s) {
  g.fillStyle = '#f294b5';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * s * 0.95, cy - s * 0.55); g.lineTo(cx + sx * s * 0.75, cy - s * 1.25); g.lineTo(cx + sx * s * 0.2, cy - s * 0.75); g.fill(); }
  g.fillStyle = '#fde0e9'; g.strokeStyle = '#e07aa0'; g.lineWidth = s * 0.08;
  g.beginPath(); g.roundRect(cx - s, cy - s * 0.8, s * 2, s * 1.65, s * 0.18); g.fill(); g.stroke();
  for (const sx of [-1, 1]) {
    const ex = cx + sx * s * 0.45, ey = cy - s * 0.12;
    g.fillStyle = '#1b1218'; g.fillRect(ex - s * 0.22, ey - s * 0.28, s * 0.44, s * 0.52);
    g.fillStyle = '#fff'; g.fillRect(ex - s * 0.15, ey - s * 0.21, s * 0.15, s * 0.15); g.fillRect(ex + s * 0.04, ey + s * 0.06, s * 0.08, s * 0.08);
    g.fillStyle = 'rgba(238,92,138,0.75)'; g.fillRect(cx + sx * s * 0.72 - s * 0.14, cy + s * 0.3, s * 0.28, s * 0.13);
  }
  g.fillStyle = '#f5b39c'; g.fillRect(cx - s * 0.24, cy + s * 0.26, s * 0.48, s * 0.3);
  g.fillStyle = '#ea6e93'; g.fillRect(cx - s * 0.13, cy + s * 0.22, s * 0.26, s * 0.13);
  g.strokeStyle = '#a3466c'; g.lineWidth = s * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - s * 0.18, cy + s * 0.42); g.lineTo(cx - s * 0.09, cy + s * 0.48); g.lineTo(cx, cy + s * 0.42); g.lineTo(cx + s * 0.09, cy + s * 0.48); g.lineTo(cx + s * 0.18, cy + s * 0.42); g.stroke();
}
function miniMom(g, cx, cy, s) {
  g.fillStyle = '#6b4134'; g.beginPath(); g.roundRect(cx - s * 1.05, cy - s * 1.0, s * 2.1, s * 2.2, s * 0.35); g.fill();
  g.fillStyle = '#f7d3bd'; g.beginPath(); g.roundRect(cx - s * 0.8, cy - s * 0.65, s * 1.6, s * 1.5, s * 0.3); g.fill();
  g.fillStyle = '#6b4134'; g.beginPath(); g.roundRect(cx - s * 0.85, cy - s * 0.85, s * 1.7, s * 0.45, s * 0.15); g.fill();
  for (const sx of [-1, 1]) {
    const ex = cx + sx * s * 0.36, ey = cy + s * 0.05;
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex, ey, s * 0.15, s * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - s * 0.05, ey - s * 0.07, s * 0.06, 0, 7); g.fill();
    g.fillStyle = 'rgba(246,128,150,0.6)'; g.beginPath(); g.ellipse(cx + sx * s * 0.55, cy + s * 0.38, s * 0.15, s * 0.08, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#d2556f'; g.lineWidth = s * 0.08; g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy + s * 0.35, s * 0.18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  g.fillStyle = '#ff7aa6';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.55, cy - s * 0.85); g.lineTo(cx + s * 0.55 + sx * s * 0.32, cy - s * 1.05); g.lineTo(cx + s * 0.55 + sx * s * 0.32, cy - s * 0.65); g.fill(); }
}
function miniKid(g, cx, cy, s) {   // 你: 黑短发 + 黄卫衣领
  g.fillStyle = '#ffc53d'; g.beginPath(); g.roundRect(cx - s * 0.9, cy + s * 0.8, s * 1.8, s * 0.5, s * 0.2); g.fill();
  g.fillStyle = '#f7d3bd'; g.beginPath(); g.roundRect(cx - s * 0.82, cy - s * 0.7, s * 1.64, s * 1.55, s * 0.3); g.fill();
  g.fillStyle = '#2f2228'; g.beginPath(); g.roundRect(cx - s * 0.92, cy - s * 0.98, s * 1.84, s * 0.55, s * 0.2); g.fill();
  for (const sx of [-1, 1]) { g.fillRect(cx + sx * s * 0.82 - s * 0.12, cy - s * 0.6, s * 0.24, s * 0.55); }
  for (let i = 0; i < 4; i++) g.fillRect(cx - s * 0.7 + i * s * 0.38, cy - s * 0.5, s * 0.3, s * 0.18 + (i % 2) * s * 0.08);
  for (const sx of [-1, 1]) {
    const ex = cx + sx * s * 0.36, ey = cy + s * 0.08;
    g.fillStyle = '#2b1820'; g.beginPath(); g.ellipse(ex, ey, s * 0.15, s * 0.2, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - s * 0.05, ey - s * 0.07, s * 0.06, 0, 7); g.fill();
    g.fillStyle = 'rgba(246,128,150,0.6)'; g.beginPath(); g.ellipse(cx + sx * s * 0.55, cy + s * 0.4, s * 0.15, s * 0.08, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#d2556f'; g.lineWidth = s * 0.08; g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy + s * 0.36, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
}
// 想你泡泡贴图 (4 种底色 + 爱心款)
const BUB_COLS = ['#ffffff', '#ffe1ec', '#dff0ff', '#fff5c8'];
const bubTex = BUB_COLS.map(c => canvasTex(256, 256, (g) => {
  g.fillStyle = c; g.globalAlpha = 0.94; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = '#f27aa6'; g.lineWidth = 9; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(70, 66, 22, 12, -0.7, 0, 7); g.fill();
  miniKid(g, 128, 128, 62);
}));
bubTex.push(heartTex);

// ------------------------------------------------------------------ 卧室 (后墙中间留门洞)
const room = new THREE.Group(); scene.add(room);
let doorPivot, roomGlass;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallM = std('#f2a7c3');
  for (const [w, h, x, y] of [[8, 9, -4.0, 4.5], [7, 9, 4.5, 4.5], [1.0, 6.6, 0.5, 5.7]]) {
    const p = mesh(new THREE.PlaneGeometry(w, h), wallM, false, true); p.position.set(x, y, -3.4); room.add(p);
  }
  const hall = mesh(new THREE.PlaneGeometry(3, 3), std('#ffe7b8', { emissive: new THREE.Color('#ffe7b8'), emissiveIntensity: 0.4 }), false, true);
  hall.position.set(0.5, 1.5, -5.2); room.add(hall);
  for (const [w, h, x, y] of [[0.14, 2.5, -0.05, 1.2], [0.14, 2.5, 1.05, 1.2], [1.24, 0.14, 0.5, 2.43]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.36); room.add(f); }
  doorPivot = new THREE.Group(); doorPivot.position.set(0.0, 0, -3.4); room.add(doorPivot);
  const door = box(1.0, 2.3, 0.08, '#c9a3ec', 0.03); door.position.set(0.5, 1.15, 0); doorPivot.add(door);
  const pane = box(0.6, 0.7, 0.1, '#e4d0fa', 0.03); pane.position.set(0.5, 1.6, 0); doorPivot.add(pane);
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#f2c14e', { metalness: 0.4, roughness: 0.4 })); knob.position.set(0.88, 1.1, 0.07); doorPivot.add(knob);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  roomGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshBasicMaterial({ map: skyline })); const glass = roomGlass; glass.position.set(2.3, 2.5, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.2, 0.14, 2.3, 3.33], [2.2, 0.14, 2.3, 1.67], [0.14, 1.8, 1.25, 2.5], [0.14, 1.8, 3.35, 2.5], [0.08, 1.6, 2.3, 2.5]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.0, 0.45, -2.5); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.0, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.65]) { const a = box(0.36, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.6, -1.4]) { const c = box(1.0, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.08 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.4, 0.015, 0.6); room.add(rug);
  const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(-1.4, 0.1, 1.6); room.add(bowl);
}

// ------------------------------------------------------------------ 餐桌 + 十人份的菜 + 热气
const dining = new THREE.Group(); scene.add(dining);
const plates = [], steam = [];
{
  const top = box(3.0, 0.12, 1.3, '#f7d36b', 0.04); top.position.set(0, 1.05, 0.7); dining.add(top);
  const cloth = box(3.04, 0.02, 0.5, '#ffffff', 0.01); cloth.position.set(0, 1.12, 0.7); dining.add(cloth);
  for (const [x, z] of [[-1.35, 0.15], [1.35, 0.15], [-1.35, 1.25], [1.35, 1.25]]) { const l = box(0.12, 1.0, 0.12, '#d99a52', 0.03); l.position.set(x, 0.5, z); dining.add(l); }
  const foods = ['#c8553d', '#f2c14e', '#5aae73', '#e8676f', '#f39a5d'];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const pl = mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.06, 24), std('#ffffff')); g.add(pl);
    const f = box(0.32, 0.14, 0.26, foods[i % 5], 0.06); f.position.y = 0.09; g.add(f);
    const f2 = box(0.18, 0.1, 0.16, foods[(i + 2) % 5], 0.05); f2.position.set(0.05, 0.2, 0.02); g.add(f2);
    dining.add(g); plates.push(g);
  }
  for (const sx of [-1, 1]) {   // 两把椅子 + 两副碗筷
    const seat = box(0.7, 0.1, 0.6, '#f39aa0', 0.04); seat.position.set(sx * 0.9, 0.6, -0.3); dining.add(seat);
    const bk = box(0.7, 0.9, 0.1, '#f39aa0', 0.04); bk.position.set(sx * 0.9, 1.05, -0.62); dining.add(bk);
    for (const [lx, lz] of [[-0.28, -0.05], [0.28, -0.05], [-0.28, -0.55], [0.28, -0.55]]) { const l = box(0.07, 0.6, 0.07, '#d99a52', 0.02); l.position.set(sx * 0.9 + lx, 0.3, lz); dining.add(l); }
    const bw = mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.14, 24), std('#ffffff')); bw.position.set(sx * 0.9, 1.19, 0.35); dining.add(bw);
    const rim = mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), std('#ff86b4')); rim.rotation.x = Math.PI / 2; rim.position.set(sx * 0.9, 1.26, 0.35); dining.add(rim);
    for (const dx of [-0.03, 0.03]) { const c = box(0.025, 0.025, 0.5, '#c58a5a', 0.01); c.position.set(sx * 0.9 + 0.28 + dx, 1.14, 0.4); dining.add(c); }
  }
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 12; i++) { const p = mesh(rbox(0.16, 0.16, 0.16, 0.07), sm.clone(), false, false); dining.add(p); steam.push(p); }
}
const SLOTS2 = [[-0.3, 0.55], [0.3, 0.55], [-0.3, 1.05], [0.3, 1.05]];
const SLOTS = [[-1.0, 0.45], [-0.35, 0.45], [0.35, 0.45], [1.0, 0.45], [-1.0, 1.0], [-0.35, 1.0], [0.35, 1.0], [1.0, 1.0], [-0.35, 0.72, 1], [0.35, 0.72, 1]];

// ------------------------------------------------------------------ 办公室 (桃色墙 + 落地窗 + 白板 + 桌子)
const office = new THREE.Group(); scene.add(office);
const wbTex = canvasTex(640, 400, () => {}), monTex = canvasTex(320, 200, () => {});
let cityGlass, papers = [];
{
  const carpet = mesh(new THREE.PlaneGeometry(16, 16), std('#9fd6c4'), false, true); carpet.rotation.x = -Math.PI / 2; office.add(carpet);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffb59a'), false, true); backW.position.set(0, 4.5, -3.4); office.add(backW);
  for (const sx of [-1, 1]) { const s_ = mesh(new THREE.PlaneGeometry(10, 9), std('#c3a6ee'), false, true); s_.rotation.y = -sx * Math.PI / 2; s_.position.set(sx * 3.8, 4.5, 1.6); office.add(s_); }
  const city = canvasTex(1024, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb2f2'); gr.addColorStop(1, '#cfe7fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9e80'];
    g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 6; i++) { const x = r() * w, y = 40 + r() * 90; g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 34, 20, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 54) { const bh = 110 + r() * 200; g.fillStyle = cols[(x / 54) % 6 | 0]; g.fillRect(x, h - bh, 50, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 7; wx < x + 44; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  city.wrapS = THREE.RepeatWrapping; city.repeat.set(0.6, 1);
  cityGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: city }));
  cityGlass.position.set(-1.6, 3.0, -3.38); office.add(cityGlass);
  for (const [w, h, x, y] of [[3.7, 0.16, -1.6, 4.25], [3.7, 0.16, -1.6, 1.75], [0.16, 2.6, -3.4, 3.0], [0.16, 2.6, 0.2, 3.0], [0.1, 2.4, -1.6, 3.0]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); office.add(f);
  }
  // 白板
  const wbF = box(2.5, 1.65, 0.08, '#ffffff', 0.04); wbF.position.set(1.9, 2.75, -3.34); office.add(wbF);
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.5), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.5 })); wb.position.set(1.9, 2.75, -3.29); office.add(wb);
  const tray = box(2.2, 0.06, 0.14, '#b9b3c9', 0.02); tray.position.set(1.9, 1.9, -3.25); office.add(tray);
  // 桌子 + 显示器 + 杯子 + 绿植
  const top = box(2.6, 0.1, 1.1, '#ffffff', 0.03); top.position.set(0, 1.12, 0.35); office.add(top);
  const front = box(2.5, 0.9, 0.06, '#f7d36b', 0.03); front.position.set(0, 0.6, 0.88); office.add(front);
  for (const sx of [-1, 1]) { const l = box(0.08, 1.08, 1.0, '#f7d36b', 0.02); l.position.set(sx * 1.22, 0.56, 0.35); office.add(l); }
  const mon = box(1.0, 0.62, 0.06, '#3a3048', 0.03); mon.position.set(-0.75, 1.62, 0.25); mon.rotation.y = 0.5; office.add(mon);
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.54), new THREE.MeshBasicMaterial({ map: monTex })); ms.position.set(0, 0, 0.035); mon.add(ms);
  const mst = box(0.1, 0.3, 0.1, '#3a3048', 0.02); mst.position.set(-0.75, 1.3, 0.22); office.add(mst);
  const mug = mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 20), std('#7fb6ec')); mug.position.set(0.95, 1.27, 0.5); office.add(mug);
  const pot = box(0.5, 0.55, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.28, -2.6); office.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.14, 1.0, 0.14, '#5aae73', 0.04); l.position.set(3.05 + i * 0.05, 1.0, -2.6); l.rotation.z = -0.7 + i * 0.23; office.add(l); }
  const pm = std('#ffffff', { side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const p = mesh(new THREE.PlaneGeometry(0.32, 0.42), pm); office.add(p); papers.push(p); }
}
function drawMonitor(t) {
  const g = monTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#8fc6f5'; g.fillRect(0, 0, 320, 26);
  const r = rng(4);
  for (let i = 0; i < 7; i++) { g.fillStyle = ['#f39cb4', '#89cfa6', '#f6cf78'][i % 3]; const bh = 30 + r() * 100 + 10 * Math.sin(t * 2 + i); g.fillRect(24 + i * 40, 190 - bh, 26, bh); }
  miniCat(g, 270, 60 + 4 * Math.sin(t * 3), 22);      // 桌面角落也是猫
  monTex.needsUpdate = true;
}
function drawWhiteboard(n, t) {   // 报告图表 + 越来越多的猫涂鸦
  const g = wbTex.userData.g; g.fillStyle = '#fbfbff'; g.fillRect(0, 0, 640, 400);
  g.strokeStyle = '#4a6fd0'; g.lineWidth = 5; g.lineCap = 'round';
  g.font = `40px ${FONT}`; g.fillStyle = '#4a6fd0'; g.textAlign = 'left'; g.fillText('季度报告', 30, 56);
  g.beginPath(); g.moveTo(40, 360); g.lineTo(40, 100); g.moveTo(40, 360); g.lineTo(330, 360); g.stroke();
  g.beginPath(); g.moveTo(60, 320); g.lineTo(130, 260); g.lineTo(200, 290); g.lineTo(300, 150); g.stroke();
  const r = rng(77);
  for (let i = 0; i < n; i++) {
    const x = 60 + r() * 540, y = 70 + r() * 300, s = 20 + r() * 22, a = clamp((n - i) / 2);
    g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.6);
    g.strokeStyle = ['#e8588a', '#8464c4', '#2ea47c', '#e8588a'][i % 4]; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-s, -s * 0.5); g.lineTo(-s * 0.75, -s * 1.15); g.lineTo(-s * 0.2, -s * 0.7);   // 耳朵
    g.lineTo(s * 0.2, -s * 0.7); g.lineTo(s * 0.75, -s * 1.15); g.lineTo(s, -s * 0.5); g.lineTo(s, s * 0.7); g.lineTo(-s, s * 0.7); g.closePath(); g.stroke();
    g.fillStyle = g.strokeStyle; g.fillRect(-s * 0.55, -s * 0.15, s * 0.26, s * 0.3); g.fillRect(s * 0.29, -s * 0.15, s * 0.26, s * 0.3);
    g.beginPath(); g.moveTo(-s * 0.2, s * 0.35); g.lineTo(-s * 0.1, s * 0.45); g.lineTo(0, s * 0.35); g.lineTo(s * 0.1, s * 0.45); g.lineTo(s * 0.2, s * 0.35); g.stroke();
    if (i % 5 === 2) { g.fillStyle = '#ff6f9e'; g.font = `${s}px ${FONT}`; g.fillText('♥', s * 1.1, -s * 0.6); }
    g.restore(); g.globalAlpha = 1;
  }
  wbTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 街道 (马卡龙楼房 + 草地 + 云)
const street = new THREE.Group(); scene.add(street);
const clouds = [];
{
  const grass = mesh(new THREE.PlaneGeometry(240, 240), std('#86cf67'), false, true); grass.rotation.x = -Math.PI / 2; grass.position.z = -40; street.add(grass);
  const roadTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#b4a3d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 5, y, 10, 64); });
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 20);
  const road = mesh(new THREE.PlaneGeometry(3.4, 160), std('#ffffff', { map: roadTex }), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -50); street.add(road);
  for (const sx of [-1, 1]) { const sw = box(1.3, 0.14, 160, '#f7b6c8', 0.03); sw.position.set(sx * 2.35, 0.07, -50); street.add(sw); }
  const winMask = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let y = 16; y < h - 20; y += 40) for (let x = 14; x < w - 10; x += 36) g.fillRect(x, y, 20, 26); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9e80'];
  const r = rng(31);
  for (const sx of [-1, 1]) for (let k = 0; k < 18; k++) {
    const h = 4 + r() * 8, z = 10 - k * 3.6, c = cols[(k + (sx > 0 ? 3 : 0)) % 6];
    const b = mesh(rbox(2.8, h, 3.0, 0.12), std(c, { emissive: new THREE.Color('#ffffff'), emissiveMap: winMask, emissiveIntensity: 0.55 }));
    b.position.set(sx * 4.6, h / 2, z); street.add(b);
    const roof = box(3.0, 0.3, 3.2, '#ffffff', 0.08); roof.position.set(sx * 4.6, h + 0.15, z); street.add(roof);
    if (k % 2 === 0) {
      const tr = box(0.2, 1.1, 0.2, '#b98252', 0.04); tr.position.set(sx * 2.6, 0.65, z + 1.8); street.add(tr);
      const lf = box(0.9, 0.9, 0.9, '#4fbf6a', 0.3); lf.position.set(sx * 2.6, 1.5, z + 1.8); street.add(lf);
    }
  }
  // 家: 粉色小房子 + 门 + 窗 + 三角屋顶
  { const hs = box(4.2, 3.2, 3.0, '#ffb3c8', 0.1); hs.position.set(0, 1.6, -6.2); street.add(hs);
    const rf = mesh(new THREE.ConeGeometry(3.3, 1.6, 4), std('#c98be6')); rf.rotation.y = Math.PI / 4; rf.position.set(0, 4.0, -6.2); rf.scale.set(1, 1, 0.75); street.add(rf);
    const dr = box(1.0, 2.0, 0.1, '#8f5fc8', 0.04); dr.position.set(0, 1.0, -4.68); street.add(dr);
    for (const sx of [-1, 1]) { const wn = box(0.9, 0.8, 0.1, '#bfe3ff', 0.04); wn.position.set(sx * 1.4, 1.9, -4.68); street.add(wn); }
    const step = box(1.6, 0.16, 0.6, '#ffffff', 0.04); step.position.set(0, 0.08, -4.4); street.add(step); }
  const cm = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) { const p = mesh(rbox(1.6 + j * 0.3, 0.9 + (j % 2) * 0.5, 1.2, 0.4), cm, false, false); p.position.set(j * 1.1 - 1.6, (j % 2) * 0.4, 0); c.add(p); }
    c.userData = { x: (r() - 0.5) * 40, y: 14 + r() * 10, z: -20 - r() * 50, sp: 0.6 + r() * 0.6 };
    street.add(c); clouds.push(c);
  }
}

// ------------------------------------------------------------------ 舞台 + 角色 + 泡泡池
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const cat = makeCat(); scene.add(cat.root);
const mom = makePerson({ kind: 'mom' }); scene.add(mom.root);
const kid = makePerson({ kind: 'kid' }); scene.add(kid.root);
const suitcase = new THREE.Group(); scene.add(suitcase);
{ const b = box(0.62, 0.86, 0.34, '#ff7a8a', 0.08); b.position.y = 0.55; suitcase.add(b);
  for (const sx of [-1, 1]) { const st_ = box(0.04, 0.8, 0.36, '#ffffff', 0.01); st_.position.set(sx * 0.16, 0.55, 0); suitcase.add(st_); }
  const hd = box(0.3, 0.5, 0.06, '#6b6b7a', 0.02); hd.position.set(0, 1.2, 0); suitcase.add(hd);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), std('#3a3048')); w_.rotation.z = Math.PI / 2; w_.position.set(sx * 0.22, 0.07, 0); suitcase.add(w_); }
  suitcase.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const NB = 340;
const bubbles = []; { const r = rng(55); for (let i = 0; i < NB; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex[i % 9 === 4 ? 4 : i % 4], transparent: true, depthWrite: false }));
  s.userData = { a: r(), b: r(), c: r(), ph: r() * 10 }; scene.add(s); bubbles.push(s);
} }
const giant = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex[1], transparent: true, depthWrite: false })); scene.add(giant);
const lamp = new THREE.PointLight('#ffc98a', 0, 9, 1.5); lamp.position.set(-1.8, 2.2, -1.0); scene.add(lamp);
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// 手机屏幕: 相册里一张张都是猫 (向左滑)
function drawPhone(lt) {   // 妈妈的相册: 全是你从小到大的照片
  const g = mom.holdTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 180, 320);
  const k = lt / 0.45, idx = Math.floor(k), f = smooth((k % 1) * 2.2 - 1.2);
  const bgs = ['#ffd6e4', '#d6ecff', '#fff1b8', '#d9f5df', '#e8dcff'];
  for (const j of [0, 1]) {
    const x = (j - f) * 180;
    g.fillStyle = bgs[(idx + j) % 5]; g.fillRect(x + 8, 40, 164, 200);
    miniKid(g, x + 90, 150 + 6 * Math.sin(lt * 4 + j), 52 - ((idx + j) % 3) * 8);
  }
  g.fillStyle = '#f27aa6'; g.fillRect(0, 0, 180, 30);
  g.fillStyle = '#fff'; g.font = `20px ${FONT}`; g.textAlign = 'center'; g.fillText('相册', 90, 22);
  for (let i = 0; i < 6; i++) { g.fillStyle = bgs[i % 5]; g.fillRect(10 + i * 27, 256, 22, 22); }
  g.fillStyle = '#ff6f9e'; g.font = `30px ${FONT}`; g.fillText('♥', 90, 306);
  mom.holdTex.needsUpdate = true;
}

function drawChatPhone(p, lt, title, n) {   // 聊天界面: 妈妈发来的绿色气泡越来越多
  const g = p.holdTex.userData.g; g.fillStyle = '#f3eef7'; g.fillRect(0, 0, 180, 320);
  g.fillStyle = '#f27aa6'; g.fillRect(0, 0, 180, 34);
  g.fillStyle = '#fff'; g.font = `20px ${FONT}`; g.textAlign = 'center'; g.fillText(title, 90, 24);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#9be38a'; g.beginPath(); g.roundRect(i % 2 ? 50 : 70, 300 - i * 30 - ((lt * 60) % 30), 100 - (i % 3) * 20, 22, 8); g.fill(); }
  g.fillStyle = '#ff3d6e'; g.beginPath(); g.arc(150, 17, 14, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = `14px ${FONT}`; g.fillText(n, 150, 22);
  p.holdTex.needsUpdate = true;
}
const TYPED = (lt) => {   // 输入框: 打「想你了…」→ 删掉 → 打「天冷了，多穿点」
  const A = '想你了…', B = '天冷了，多穿点';
  if (lt < 0.9) return '';
  if (lt < 1.9) return A.slice(0, Math.ceil((lt - 0.9) / 0.25));
  if (lt < 2.3) return A;
  if (lt < 2.9) return A.slice(0, Math.max(0, A.length - Math.ceil((lt - 2.3) / 0.15)));
  if (lt < 3.6) return B.slice(0, Math.ceil((lt - 2.9) / 0.1));
  return lt < 3.75 ? B : '';
};
function chatPanel(lt) {   // 大号聊天窗口 (2D)
  if (lt < 0) return;
  const a = back(lt / 0.4), x = 590, y = 300, w = 450, h = 820;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(a, a); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 36); ctx.fill();
  ctx.fillStyle = '#f27aa6'; ctx.beginPath(); ctx.roundRect(0, 0, w, 90, [36, 36, 0, 0]); ctx.fill();
  txt('宝贝', w / 2, 46, 40, '#fff');
  const bub = (s, yy, mine, k = 1) => {
    ctx.font = `32px ${FONT}`; const bw = ctx.measureText(s).width + 40;
    ctx.save(); ctx.translate(mine ? w - 26 : 26, yy); ctx.scale(k, k);
    ctx.fillStyle = mine ? '#9be38a' : '#eee8f2'; ctx.beginPath(); ctx.roundRect(mine ? -bw : 0, -30, bw, 60, 22); ctx.fill();
    txt(s, mine ? -bw / 2 : bw / 2, 0, 32, '#33263a'); ctx.restore();
  };
  txt('昨天 21:40', w / 2, 140, 22, '#a89cb2');
  bub('到了吗？', 200, true); bub('到了', 280, false); bub('那就好', 360, true);
  txt('今天', w / 2, 440, 22, '#a89cb2');
  if (lt > 3.75) bub('天冷了，多穿点', 510, true, back((lt - 3.75) / 0.3));
  if (lt > 4.1) txt('已送达', w - 70, 560, 22, '#a89cb2');
  ctx.fillStyle = '#f3eef7'; ctx.beginPath(); ctx.roundRect(20, h - 100, w - 40, 72, 20); ctx.fill();
  const t = TYPED(lt); txt(t, 44, h - 64, 34, '#33263a', null, 0, 'left');
  ctx.font = `34px ${FONT}`; if ((lt * 2) % 1 < 0.6) { ctx.fillStyle = '#f27aa6'; ctx.fillRect(48 + ctx.measureText(t).width, h - 84, 4, 40); }
  ctx.restore();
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
// 思考云: 从 (sx,sy) 冒出三个小圆点, 上面一朵云, 云里是猫脸 / 妈妈脸
function thought(sx, sy, cx, cy, age, who = 'cat', sc = 1) {
  if (age < 0) return;
  const k = back(age / 0.45); cy += 8 * Math.sin(age * 3);
  ctx.save();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#f27aa6'; ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) / 4, a = clamp((age - i * 0.08) / 0.2);
    if (a <= 0) continue;
    ctx.beginPath(); ctx.arc(lerp(sx, cx, u), lerp(sy, cy + 110 * sc, u), (8 + i * 7) * a * sc, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.translate(cx, cy); ctx.scale(k * sc, k * sc);
  ctx.beginPath();
  for (const [x, y, r] of [[-95, 10, 70], [-40, -45, 75], [45, -45, 75], [100, 10, 68], [50, 60, 70], [-45, 60, 70]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
  ctx.stroke(); ctx.fill();
  if (who === 'cat') miniCat(ctx, 0, 14, 62); else if (who === 'kid') miniKid(ctx, 0, 0, 64); else miniMom(ctx, 0, 14, 58);
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [dur, name, , , , , clock, state] = sc;
  if (!clock) return;
  const v = name === 'home' ? '∞' : String(Math.floor(countAt(sc, lt)));
  const x = 34, y = 560;
  txt('妈妈想你', x, y, 48, '#fff', INK, 8, 'left');
  txt('M I S S I N G   Y O U', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(v, x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(v).width;
  txt('次', x + w + 12, y + 130, 44, '#fff', INK, 8, 'left');
  [`时间: ${clock}`, `状态: ${state}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isHome = name === 'home';
  ctx.fillStyle = isHome ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 220, 48, 24); ctx.fill();
  txt(isHome ? '见到你了' : '+1 想你', x + 110, y + 305, 30, '#fff');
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
  const start = STARTS[IDX.night] + 1.5, end = STARTS[IDX.why] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 32; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 泡泡布置
const headPos = new THREE.Vector3();
// n 个泡泡: 编号 < c0 的已经在场, 之后的按次数逐个从妈妈头顶冒出来, 飞到区域里的目标位置后漂浮
function placeBubbles(sc, lt, area, size, rise = 0, src = null) {
  const [dur, , c0, c1] = sc, n = Math.min(NB, Math.floor(countAt(sc, lt)) + (sc[1] === 'rush' ? 100 : 0));
  if (src) headPos.set(...src); else { mom.headG.getWorldPosition(headPos); headPos.y += 0.9; }
  for (let i = 0; i < n; i++) {
    const b = bubbles[i], u = b.userData;
    const born = i < c0 ? -9 : ((i - c0) / Math.max(1, c1 - c0)) * dur * 0.8;
    const age = lt - born;
    const tx = lerp(area[0], area[1], u.a), ty = lerp(area[2], area[3], u.b) + rise * (age + 9) * (0.5 + u.c), tz = lerp(area[4], area[5], u.c);
    const k = age < 0 ? 0 : back(age / 0.7, 1.2);
    b.position.set(lerp(headPos.x, tx, k) + 0.15 * Math.sin(lt * 1.3 + u.ph), lerp(headPos.y, ty, k) + 0.12 * Math.sin(lt * 1.7 + u.ph * 2), lerp(headPos.z, tz, k));
    const s = size * (0.75 + 0.5 * u.a) * clamp(age / 0.25) * (1 + 0.05 * Math.sin(lt * 3 + u.ph));
    b.scale.setScalar(Math.max(0.001, s)); b.visible = age >= 0;
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(sc, lt, gt) {
  const [dur, name] = sc;
  room.visible = office.visible = street.visible = stage.visible = dining.visible = false;
  cat.root.visible = false; mom.root.visible = false; kid.root.visible = false; suitcase.visible = false; giant.visible = false;
  hearts.forEach(h => h.visible = false); bubbles.forEach(b => b.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  for (const p of [mom, kid]) { p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.scale.setScalar(1); }
  doorPivot.rotation.y = 0; camera.fov = 30; mom.setGrey(0); lamp.intensity = 0; roomGlass.material.color.set('#ffffff'); cityGlass.material.color.set('#ffffff');
  petals.material.uniforms.uColor.value.set('#ff9fc2'); plates.forEach(p => p.visible = true); steam.forEach(p => p.visible = false);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  const bag = (p, side = 1) => {   // 行李箱跟在人旁边
    suitcase.visible = true; v3.set(side * 0.62, 0, -0.15); p.root.localToWorld(v3);
    suitcase.position.set(v3.x, 0, v3.z); suitcase.rotation.set(-0.12, p.root.rotation.y, 0);
  };
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      room.visible = true;
      kid.root.position.set(0.9, 0, 0.2); kid.root.rotation.y = -0.35; kid.update(lt + 1, { wave: true, headYaw: -0.2 }); bag(kid);
      mom.root.position.set(-0.9, 0, 0.2); mom.root.rotation.y = 0.35; mom.update(lt, { headYaw: 0.4, reach: true });
      cat.root.position.set(-0.1, 0, 1.4); cat.root.scale.setScalar(0.6);
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'leave': {    // 你拖着箱子走远, 妈妈在家门口挥手
      street.visible = true; setSky('#8cc8f6', '#e4f2fd');
      mom.root.position.set(-0.7, 0, -3.6); mom.update(lt, { wave: lt < 2.6, headYaw: 0.35, headTilt: 0.12 * smooth((lt - 1) / 0.5) });
      const z = lerp(-2.6, 3.6, lt / dur);
      kid.root.position.set(lerp(0.9, 1.8, lt / dur), 0, z); kid.update(lt, { walk: 1, headYaw: lt > 1.3 && lt < 2.4 ? 0.9 : 0, wave: lt > 1.3 && lt < 2.4 }); bag(kid);
      cat.root.position.set(-1.7, 0, -3.3); cat.root.scale.setScalar(0.55); cat.root.rotation.y = 0.3;
      cat.update(gt, { yaw: 0.3, look: 0.6 });
      camPos = [-1.0, 2.8, 11.5]; camTgt = [0.0, 2.0, -1.8];
      L(() => { const [x, y] = proj(mom.headG, [0, 1.0, 0]); thought(x - 20, y, clamp(x + 60, 300, 780), Math.max(330, y - 270), lt - 1.1, 'kid', 0.9); });
      L(() => pop('路上小心…', 700, 470, 60, PINK, lt - 0.3));
      break;
    }
    case 'photos': {   // 妈妈捧着手机翻你小时候的照片
      room.visible = true;
      mom.root.position.set(-0.2, 0, 0.0); mom.update(lt, { phone: true, headPitch: 0.25, headYaw: 0 }); drawPhone(lt);
      cat.root.position.set(1.4, 0, 0.6); cat.root.scale.setScalar(0.6); cat.root.rotation.y = -0.6;
      cat.update(gt, { yaw: -0.5, look: -0.8, tilt: 0.2 * Math.sin(lt * 2) });
      placeBubbles(sc, lt, [-2.2, 2.2, 2.8, 4.8, -2.0, 0.4], 0.55);
      camPos = [0.3, 2.4, 6.4]; camTgt = [0, 2.3, 0];
      L(() => { const [x, y] = proj(mom.root, [0, 1.9, 0.8]); pill('你3岁', clamp(x + 220, 260, 840), y - 40, 40, PINK, '#fff', lt - 0.6); });
      L(() => { const [x, y] = proj(mom.root, [0, 1.9, 0.8]); pill('你上小学', clamp(x + 240, 260, 840), y + 60, 40, SKY, '#fff', lt - 1.3); });
      L(() => { const [x, y] = proj(mom.root, [0, 1.9, 0.8]); pill('你毕业了', clamp(x + 230, 260, 840), y + 160, 40, LAV, '#fff', lt - 2.0); });
      break;
    }
    case 'cook': {     // 多摆了一副碗筷, 猫坐在空椅子上陪她
      room.visible = true; dining.visible = true; hemi.color.set('#fff0e0');
      mom.root.position.set(-0.85, 0, -0.75); mom.root.rotation.y = 0.15;
      const look = smooth((lt - 1.7) / 0.6);
      mom.update(lt, { apron: true, reach: lt < 1.4, headYaw: lerp(0.1, 0.9, look), headPitch: 0.15 * look, headTilt: 0.12 * look });
      const nd = Math.min(4, Math.floor(lt / 0.3) + 1);
      plates.forEach((p, i) => {
        if (i >= 4) { p.visible = false; return; }
        const [x, z] = SLOTS2[i], age = lt - i * 0.3; p.visible = i < nd;
        p.position.set(x, 1.15 + (1 - clamp(age / 0.3)) * 0.6, z); p.scale.setScalar(Math.max(0.01, back(age / 0.3)));
      });
      steam.forEach((p, i) => { const u = (lt * 0.5 + i / 12) % 1, [x, z] = SLOTS2[i % 4]; p.visible = true;
        p.position.set(x + 0.1 * Math.sin(lt * 3 + i), 1.4 + u * 1.2, z); p.material.opacity = 0.5 * Math.sin(Math.PI * u); p.scale.setScalar(0.6 + u); });
      cat.root.scale.setScalar(0.5); cat.root.position.set(0.9, 0.64, -0.3); cat.root.rotation.y = 0.1;
      cat.update(gt, { yaw: -0.5, look: -0.9, tilt: 0.2 });
      placeBubbles(sc, lt, [-3, 3, 3.0, 5.4, -3, 0], 0.45);
      camPos = [0.2, 3.0, 8.8]; camTgt = [0.1, 1.8, 0.1];
      L(() => { const v = new THREE.Vector3(0.9, 1.5, 0.35).project(camera); pill('多摆了一副碗筷', (v.x + 1) / 2 * W + 60, (1 - v.y) / 2 * H + 150, 40, PINK, '#fff', lt - 2.0); });
      break;
    }
    case 'msg': {      // 打了「想你了」又删掉
      room.visible = true; hemi.color.set('#fff0e8');
      const sent = smooth((lt - 3.8) / 0.6);
      mom.root.position.set(-0.6, 0, 0.2); mom.root.rotation.y = 0.25;
      mom.update(lt, { phone: true, headPitch: lerp(0.3, 0.0, sent), headYaw: 0.4 * sent, headTilt: 0.1 * sent }); drawChatPhone(mom, lt, '宝贝', '');
      cat.root.position.set(0.3, 0, 1.3); cat.root.scale.setScalar(0.55); cat.root.rotation.y = -0.3;
      cat.update(gt, { yaw: -0.6, tilt: 0.25, look: -1 });
      placeBubbles(sc, lt, [-3.2, 3.2, 2.6, 7, -3.0, 0.5], 0.4, 0.15);
      camPos = [0.6, 2.4, 10.5]; camTgt = [0.4, 2.2, 0];
      L(() => chatPanel(lt - 0.2));
      L(() => pill('打了又删', 820, 1240, 40, LAV, '#fff', lt - 2.4));
      break;
    }
    case 'night': {    // 深夜: 妈妈在窗边 → 泡泡飘到你加班的办公室
      setSky('#141a45', '#2c3170'); hemi.intensity = 0.28; hemi.color.set('#8090ff'); sun.intensity = 0.18;
      petals.material.uniforms.uColor.value.set('#fff4c8');
      if (lt < 2.1) {
        room.visible = true; roomGlass.material.color.set('#3a4690'); lamp.position.set(0.8, 2.4, -0.6); lamp.intensity = 9;
        mom.root.position.set(1.9, 0, -2.0); mom.root.rotation.y = Math.PI + 0.55; mom.update(lt, { phone: true, headPitch: -0.1, headYaw: -0.2 });
        cat.root.scale.setScalar(0.5); cat.root.position.set(2.9, 0, -1.8); cat.root.rotation.y = Math.PI + 0.3; cat.update(gt, { yaw: 0.3 });
        placeBubbles(sc, lt, [0.6, 3.6, 2.4, 4.6, -3.3, -2.6], 0.4, 0.4);
        camPos = [-0.6, 2.4, 6.5]; camTgt = [1.6, 2.2, -2.2];
      } else {
        office.visible = true; drawMonitor(gt); drawWhiteboard(0, gt); cityGlass.material.color.set('#4a5aa8');
        lamp.position.set(0.6, 2.6, 1.2); lamp.intensity = 8;
        kid.root.position.set(0, 0, -0.45); kid.update(lt, { phone: true, headPitch: 0.3, headTilt: 0.12 * smooth((lt - 2.8) / 0.5) });
        drawChatPhone(kid, lt, '妈妈', '1');
        placeBubbles(sc, lt, [-3.2, 3.2, 1.6, 5.2, -3.0, -1.7], 0.38, 0, [-1.6, 3.0, -3.2]);
        camPos = [0.4, 2.5, 6.6]; camTgt = [0, 2.2, -0.4];
        L(() => { const [x, y] = proj(kid.root, [0, 1.9, 0.8]); pill('妈妈：别太累，早点睡', clamp(x + 140, 300, 780), y + 150, 40, PINK, '#fff', lt - 2.6); });
      }
      break;
    }
    case 'years': {    // 春夏秋冬, 她的头发慢慢白了
      room.visible = true;
      const u = clamp(lt / (dur * 0.85)), season = Math.min(3, Math.floor(u * 4));
      const SEAS = [['春', '#ffb3d0', '#ffd6e6'], ['夏', '#7fd67a', '#d9f5c8'], ['秋', '#f39a4a', '#ffe0b8'], ['冬', '#ffffff', '#e8f0ff']];
      roomGlass.material.color.set(SEAS[season][2]); petals.material.uniforms.uColor.value.set(SEAS[season][1]);
      mom.setGrey(smooth(u)); mom.root.position.set(1.5, 0, -1.9); mom.root.rotation.y = -0.35;
      mom.update(lt, { phone: true, headPitch: 0.2 }); drawPhone(lt);
      cat.root.scale.setScalar(0.5); cat.root.position.set(0.5, 0, -1.2); cat.root.rotation.y = 0.5; cat.update(gt, { yaw: 0.4, look: 0.8 });
      camPos = [0.8, 2.7, 6.2]; camTgt = [1.7, 2.3, -1.9];
      SEAS.forEach(([n, c], k) => L(() => pill(n, 330 + k * 140, 1360, 44, k === season ? PINK : 'rgba(66,38,63,0.55)', '#fff', lt - k * dur * 0.85 / 4)));
      break;
    }
    case 'why': {
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      mom.setGrey(0.85); mom.root.scale.setScalar(0.85); mom.root.rotation.y = 0.3 * Math.sin(lt * 0.7);
      mom.update(lt, { headTilt: 0.15 * Math.sin(lt * 1.5), headYaw: 0.2 * Math.sin(lt), hug: smooth((lt - 2.5) / 0.6) });
      mom.root.position.y += (1 - smooth(lt / 0.8)) * 3;
      bubbles.slice(0, 18).forEach((b, i) => { const u = b.userData, a = i / 18 * 6.28 + lt * 0.4;
        b.visible = true; b.position.set(2.6 * Math.cos(a), 1.4 + 2.4 * u.b + 0.2 * Math.sin(lt * 2 + i), 2.6 * Math.sin(a) - 0.5); b.scale.setScalar(0.5 + 0.2 * u.a); });
      ['看到孩子的笑脸，妈妈大脑的奖励区域会变活跃', '怀孕时孩子的少量细胞，可能在妈妈体内留存几十年', '“每分钟一次”是夸张，她的想念是真的']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 120, 34, '#ffffff', INK, lt - 0.3 - i * 1.0)));
      camPos = [0, 2.3, 10.5]; camTgt = [0, 1.7, 0];
      break;
    }
    case 'home': {     // 门开了, 你回来了, 抱在一起
      room.visible = true; hemi.color.set('#ffe2c8'); lamp.position.set(-1.8, 2.2, -1.0); lamp.intensity = 4;
      setSky('#f7a6c4', '#ffd9c0'); roomGlass.material.color.set('#ffd2b0'); mom.setGrey(0.85);
      const open = smooth((lt - 1.5) / 0.5), kin = clamp((lt - 1.8) / 1.2), meet = smooth((lt - 3.4) / 0.7), hug = smooth((lt - 3.9) / 0.5);
      doorPivot.rotation.y = -1.5 * open;
      kid.root.position.set(lerp(0.5, 0.32, meet), 0, lt < 3.4 ? lerp(-4.4, -1.6, smooth(kin)) : lerp(-1.6, -0.3, meet));
      kid.root.rotation.y = lerp(0, -2.2, meet); kid.root.scale.setScalar(lerp(1, 0.9, hug));
      kid.update(lt, { walk: (kin > 0 && kin < 1) || (meet > 0 && meet < 1) ? 1 : 0, hug, headPitch: 0.4 * hug, headTilt: -0.25 * hug, headYaw: 0.3 * hug });
      if (meet < 0.01) bag(kid); else { suitcase.visible = true; suitcase.position.set(1.1, 0, -1.7); suitcase.rotation.set(0, 0, 0); }
      mom.root.position.set(-0.5, 0, lerp(0.4, -0.9, meet));
      mom.root.rotation.y = lerp(0.2, 0.35, smooth((lt - 2.2) / 0.6));
      mom.update(lt, { phone: lt < 2.2, shock: lt > 2.2 && lt < 3.3, hug, closed: lt > 4.1, tear: lt > 3.0, headPitch: lt < 2.2 ? 0.25 : 0.05 * hug, headTilt: 0.15 * hug });
      if (lt < 2.2) drawPhone(lt);
      const hop = clamp((lt - 4.3) / 0.8);
      cat.root.scale.setScalar(0.5); cat.root.position.set(lerp(1.7, 0.9, hop), 0, lerp(0.5, 0.2, hop)); cat.root.rotation.y = lerp(-0.4, -1.2, hop);
      cat.update(gt, { hop: hop > 0 && hop < 1 ? 1.5 : 0, eyes: hop >= 1 ? 'happy' : 'normal', yaw: lt > 1.4 && hop === 0 ? -0.6 : 0 });
      if (lt > 4.3) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 4.3) * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, -0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [-2.6, 2.7, 9.0]; camTgt = [-0.3, 2.1, -0.6];
      L(() => { if (lt > 1.5) return; const [x, y] = proj(mom.headG, [0, 1.0, 0]); thought(x + 20, y, clamp(x + 120, 300, 780), Math.max(330, y - 260), lt - 0.3, 'kid', 0.85); });
      L(() => { const v = new THREE.Vector3(0.9, 2.0, -3.3).project(camera); if (lt < 2.6) pop('咔哒', (v.x + 1) / 2 * W, (1 - v.y) / 2 * H, 56, LAV, lt - 1.5); });
      L(() => pop('妈，我回来了', 600, 470, 66, SKY, lt - 2.5));
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      mom.root.scale.setScalar(0.7); mom.root.position.set(-0.75, 0, 0.1); mom.root.rotation.y = 0.3; mom.update(lt, { reach: true, headYaw: 0.4, headTilt: 0.1 });
      kid.root.scale.setScalar(0.7); kid.root.position.set(0.75, 0, 0.1); kid.root.rotation.y = -0.3; kid.update(lt + 0.5, { headYaw: -0.4, headTilt: -0.15 });
      mom.setGrey(0.85);
      cat.root.scale.setScalar(0.45); cat.root.position.set(0, 0, 1.1);
      cat.update(gt, { hop: 0.8, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 12.5]; camTgt = [0, 3.2, 0];
      break;
    }
  }
  clouds.forEach(c => { const u = c.userData; c.position.set(((u.x + gt * u.sp + 25) % 50) - 25, u.y, u.z); });
  cityGlass.material.map.offset.x = gt * 0.01;
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = {};
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(sc, lt, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  // 阳光、星星、花瓣跟着镜头目标走
  sun.target.position.set(camTgt[0], 0, camTgt[2]); sun.position.set(camTgt[0] + 4, 9, camTgt[2] + 6);
  sparkRoom.position.set(camTgt[0], 0, camTgt[2]); petals.position.set(camTgt[0], 0, camTgt[2]);
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如妈妈', 0, -55, 72, INK); txt('每分钟想你一次', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('妈妈想你的每一分钟', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('你都不知道', 540, 570, 70, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今天，给她打个电话吧', 540, 700, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.5);
    txt('你多久没回家了？', 540, 800, 50, '#a2285e', '#ffffff', 10);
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
