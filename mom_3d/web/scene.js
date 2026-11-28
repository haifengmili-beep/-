// 《假如妈妈每天多问你一句》 3D 温情短片 — three.js 场景 + 2D 字幕/气泡层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeMom } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 问题数起, 问题数止, 字幕, 英文, HUD]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', null],
  [3.4, 'eat', 0, 1, '第1天：妈妈问“吃饭了吗”\n我头也不抬：吃了吃了', 'Day 1: "Have you eaten?" — "Yeah, yeah." (eyes on the phone)',
    { q: '吃饭了吗？', a: '吃了吃了', p0: 100, p1: 85 }],
  [3.2, 'cold', 1, 3, '第2天：“降温了，穿秋裤没？”\n我：妈，我不冷！', 'Day 2: "It\'s getting cold, wear long johns!" — "Mom, I\'m fine!"',
    { q: '穿秋裤没？', a: '我不冷！', p0: 85, p1: 65 }],
  [3.2, 'when', 3, 8, '第3天：“几点回来？要不要接你？”\n我：知道了知道了', 'Day 3: "When will you be back? Should I pick you up?" — "I know, I know."',
    { q: '几点回来？', a: '知道了知道了', p0: 65, p1: 40 }],
  [3.2, 'phone', 8, 20, '第4天：“别老看手机，眼睛会坏”\n我：嗯嗯嗯（没抬头）', 'Day 4: "Stop staring at your phone." — "Mm-hm." (didn\'t look up)',
    { q: '别老看手机', a: '嗯嗯嗯', p0: 40, p1: 15 }],
  [3.8, 'flood', 20, 99, '第7天：问题多到装不下\n我终于没忍住', 'Day 7: The questions pile up… and I finally snap.',
    { q: '冷不冷？累不累？…', a: '妈，你好烦啊！', p0: 15, p1: 0, cap: 99 }],
  [4.4, 'silence', 99, 99, '屋子突然安静了\n她只在桌上留了一碗饭', 'The room goes quiet. She just leaves a bowl of food on the table.',
    { q: '……', a: '……', p0: 0, p1: 0, pill: '安静了', pillCol: '#8a7a96', cap: 99 }],
  [6.2, 'past', 0, 10000, '很多年前，我问了她一万个为什么\n她一个一个，全都回答了', 'Years ago, I asked her ten thousand "whys". She answered every single one.',
    { title: '我问妈妈的问题', sub: 'MY QUESTIONS', l1: '我: 为什么？为什么？', l2: '妈: 一个一个回答', bar: '妈妈的耐心', p0: 100, p1: 100, pill: '她从没嫌我烦', pillCol: '#2ea47c', cap: 10000 }],
  [4.4, 'why', 0, 0, '为什么偏偏对妈妈最没耐心？\n因为我们知道：她不会走', 'Why is Mom the one we\'re least patient with? Because we know she won\'t leave.', null],
  [5.6, 'turn', 0, 1, '第8天：我主动问了她一句\n她高兴得说了一整晚', 'Day 8: I asked her a question first. She talked happily all night.',
    { title: '我主动问', sub: 'I ASKED FIRST', q: '今天吃的什么？', a: '她笑了', bar: '妈妈的开心', p0: 0, p1: 100, pill: '+1 句关心', pillCol: '#2ea47c' }],
  [5.0, 'end', 0, 0, '', '', null],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const FLOOD_Q = ['冷不冷？', '钱够花吗？', '早点睡！', '多喝热水！', '工作累不累？', '有对象了吗？', '又点外卖？', '衣服够穿吗？',
  '周末回来吗？', '别熬夜！', '吃水果没？', '腰还疼吗？'];
const DANMAKU = ['这不就是我妈', '秋裤实锤', '一模一样', '吃了吗+1', '我妈也这样', '破防了', '眼泪掉下来', '今天就打电话',
  '多喝热水！', '心疼妈妈', '哈哈哈然后哭了', '每天都在问', '妈我错了', '太真实了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', CORAL = '#ef7a5c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.003, maxblur: 0.012 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffc98a', 0, 9, 1.5); lampLight.position.set(0, 3.9, -1.2); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家: 粉紫墙 + 焦糖木地板, 窗外马卡龙小城, 门, 餐桌
const room = new THREE.Group(); scene.add(room);
let glassMat, door, curtains = [], lampShade;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const skirting = box(16, 0.2, 0.06, '#fff0f5', 0.02); skirting.position.set(0, 0.1, -3.36); room.add(skirting);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat); glass.position.set(1.7, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.7, 4.2], [2.7, 0.16, 1.7, 2.2], [0.16, 2.1, 0.43, 3.2], [0.16, 2.1, 2.97, 3.2], [0.1, 1.9, 1.7, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 窗帘 (会飘)
  for (const x of [0.15, 3.25]) {
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.6, 0.08, '#fff0c9', 0.04); c.position.y = -1.3; piv.add(c);
    const s = box(0.52, 0.12, 0.1, '#f6c453', 0.03); s.position.y = -1.6; piv.add(s);
    curtains.push(piv);
  }
  const rod = box(3.7, 0.07, 0.07, '#c98a5e', 0.03); rod.position.set(1.7, 4.5, -3.2); room.add(rod);
  // 门 (左边, 可以打开)
  const frame = box(1.45, 3.1, 0.1, '#ffffff', 0.03); frame.position.set(-2.35, 1.55, -3.37); room.add(frame);
  const doorPiv = new THREE.Group(); doorPiv.position.set(-2.95, 0, -3.3); room.add(doorPiv);
  const d = box(1.2, 2.9, 0.1, '#c98a5e', 0.04); d.position.set(0.6, 1.45, 0); doorPiv.add(d);
  for (const y of [0.85, 2.05]) { const p = box(0.85, 0.85, 0.04, '#b37548', 0.03); p.position.set(0.6, y, 0.06); doorPiv.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#f6c453', { metalness: 0.4, roughness: 0.4 })); knob.position.set(1.05, 1.4, 0.1); doorPiv.add(knob);
  const doorSky = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.9), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); doorSky.position.set(-2.35, 1.45, -3.36); room.add(doorSky);
  door = doorPiv;
  // 墙上全家福
  const photo = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#bfe3ff'; g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#9ed59a'; g.fillRect(14, 140, w - 28, 46);
    const fig = (x, s, c, hc) => { g.fillStyle = c; g.fillRect(x - 18 * s, 150 - 70 * s, 36 * s, 60 * s); g.fillStyle = '#f7d3bd'; g.fillRect(x - 15 * s, 150 - 104 * s, 30 * s, 30 * s); g.fillStyle = hc; g.fillRect(x - 17 * s, 150 - 110 * s, 34 * s, 10 * s); };
    fig(96, 1.15, '#ef8a74', '#4a2f28'); fig(156, 0.8, '#ff7fae', '#6b4134');
    g.drawImage(heartTex.userData.canvas, 108, 20, 44, 44);
  });
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.78), new THREE.MeshStandardMaterial({ map: photo })); ph.position.set(-0.65, 3.55, -3.37); room.add(ph);
  const pf = box(1.12, 0.9, 0.05, '#ffffff', 0.02); pf.position.set(-0.65, 3.55, -3.39); room.add(pf);
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.0, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.88 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  // 餐桌 + 碗筷
  const top = box(1.9, 0.12, 1.1, '#fff2e0', 0.04); top.position.set(0, 1.25, -1.35); room.add(top);
  const cloth = box(1.95, 0.02, 0.5, '#ffb3c8', 0.01); cloth.position.set(0, 1.32, -1.35); room.add(cloth);
  for (const [x, z] of [[-0.8, -0.95], [0.8, -0.95], [-0.8, -1.75], [0.8, -1.75]]) { const l = box(0.1, 1.2, 0.1, '#c98a5e', 0.03); l.position.set(x, 0.6, z); room.add(l); }
  for (const [x, c] of [[-0.45, '#7fb6ec'], [0.45, '#f6c453'], [0, '#ff8fb4']]) {
    const b = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.16, 24), std(c)); b.position.set(x, 1.41, -1.3 + (x === 0 ? -0.2 : 0)); room.add(b);
    const f = mesh(new THREE.SphereGeometry(0.17, 16, 10), std(x === 0 ? '#e8774f' : '#fffaf0')); f.scale.y = 0.4; f.position.set(x, 1.48, b.position.z); room.add(f);
  }
  // 吊灯
  const cord = box(0.03, 0.9, 0.03, '#6b4134', 0.01); cord.position.set(0, 4.55, -1.35); room.add(cord);
  lampShade = mesh(new THREE.ConeGeometry(0.42, 0.4, 8, 1, true), std('#ffd27a', { side: THREE.DoubleSide, emissive: new THREE.Color('#ffb84d'), emissiveIntensity: 0.2 }));
  lampShade.position.set(0, 3.95, -1.35); room.add(lampShade);
  const bulb = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff2c4' }), false, false); bulb.position.set(0, 3.8, -1.35); room.add(bulb);
}
// 饭菜热气
const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const steam = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.6 })); scene.add(s); steam.push(s); }
function doSteam(t, srcs) {
  steam.forEach((s, i) => {
    const src = srcs[i % srcs.length]; if (!src) { s.visible = false; return; }
    const u = (t * 0.5 + i / steam.length * 2) % 1; s.visible = true;
    s.position.set(src[0] + 0.08 * Math.sin(t * 3 + i), src[1] + u * 0.8, src[2]);
    s.scale.setScalar(0.12 + u * 0.25); s.material.opacity = 0.55 * Math.sin(Math.PI * u);
  });
}
// 妈妈留在桌上的一碗饭 (盖着盘子) + 便利贴
const leftBowl = new THREE.Group(); leftBowl.position.set(0.45, 1.33, -0.95); scene.add(leftBowl);
{ const b = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.17, 24), std('#ffffff')); b.position.y = 0.085; leftBowl.add(b);
  const lid = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24), std('#7fb6ec')); lid.position.y = 0.19; leftBowl.add(lid);
  const st = box(0.16, 0.16, 0.01, '#ffe680', 0.005); st.position.set(0.05, 0.2, 0.08); st.rotation.x = -1.2; leftBowl.add(st); }
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCat(); scene.add(cat.root);
const girl = makePerson(); scene.add(girl.root);
const mom = makeMom(); scene.add(mom.root);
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
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, stroke = '#ffffff') { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, stroke, 10); }
// 说话气泡: 尾巴指向说话的人 (tx, ty); 弹出时放大回弹, 之后轻轻浮动
function bubble(s, x, y, tx, ty, size, bg, fg, age, fade = 1, avoidHud = true) {
  if (age < 0 || fade <= 0) return;
  const k = back(age / 0.32); y += 7 * Math.sin(age * 3.2);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const left = avoidHud && y < 680 ? 380 : 40;   // 别压住左上角的 HUD
  const bx = clamp(x, left + w / 2, W - 40 - w / 2) - x;
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(bx - w / 2 + 6, -h / 2 + 8, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  const ax = clamp((tx - x) / k, bx - w / 2 + 40, bx + w / 2 - 40), ay = clamp((ty - y) / k, h / 2 + 24, h / 2 + 46);
  ctx.beginPath(); ctx.roundRect(bx - w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 22, h / 2 - 4); ctx.lineTo(lerp(ax, ax + (ax > bx ? 30 : -30), 0.5), Math.min(ay, h / 2 + 46)); ctx.lineTo(ax + 22, h / 2 - 4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ax - 22, h / 2 - 2); ctx.lineTo(lerp(ax, ax + (ax > bx ? 30 : -30), 0.5), Math.min(ay, h / 2 + 46)); ctx.lineTo(ax + 22, h / 2 - 2); ctx.stroke();
  txt(s, bx, 3, size, fg);
  ctx.restore();
}
function note(a, b, x, y, age) {   // 黄色便利贴, 手写感
  if (age < 0) return;
  const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 2.5)); ctx.rotate(-0.05); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.fillRect(-250, -82, 510, 180);
  ctx.fillStyle = '#ffe680'; ctx.fillRect(-260, -95, 510, 180);
  ctx.fillStyle = 'rgba(255,150,180,0.7)'; ctx.fillRect(-60, -110, 120, 30);
  txt(a, -5, -25, 44, '#6b4134'); txt(b, 150, 45, 38, '#6b4134'); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const headOf = p => proj(p.headG, [0, 1.15, 0]);
function say(who, s, age, opt = {}) {   // 在角色头顶出气泡
  L(() => {
    const [hx, hy] = headOf(who);
    const x = hx + (opt.dx || 0), y = clamp(hy - 90 + (opt.dy || 0), 190, 1300);
    bubble(s, x, y, hx, hy, opt.size || 50, opt.bg || '#ffffff', opt.fg || INK, age, opt.fade ?? 1);
  });
}

function drawHUD(sc, lt, dur) {
  const [, name, n0, n1, , , hud] = sc;
  if (!hud) return;
  const k = smooth(clamp(lt / (dur * 0.8)));
  const v = Math.round(lerp(n0, n1, k)), pat = Math.round(lerp(hud.p0, hud.p1, k));
  const x = 34, y = 250;
  txt(hud.title || '妈妈的问题', x, y, 46, '#fff', INK, 8, 'left');
  txt(hud.sub || "MOM'S QUESTIONS", x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  const vs = hud.cap && v >= hud.cap ? `${hud.cap}+` : String(v);
  txt(vs, x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  txt('句', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [hud.l1 || `妈: ${hud.q}`, hud.l2 || `我: ${hud.a}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  // 耐心条
  const by = y + 266;
  txt(hud.bar || '我的耐心', x, by, 28, '#fff', INK, 6, 'left');
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, by + 22, 240, 26, 13); ctx.fill();
  const col = hud.title ? MINT : pat > 60 ? '#5cc98a' : pat > 30 ? '#f6c453' : '#ef4f5f';
  if (pat > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 3, by + 25, Math.max(20, 234 * pat / 100), 20, 10); ctx.fill(); }
  txt(`${pat}%`, x + 254, by + 35, 26, '#fff', INK, 6, 'left');
  const pc = hud.pillCol || '#e8587e', ps = hud.pill || `+${n1 - n0} 个问题`;
  ctx.font = `30px ${FONT}`; const pw = ctx.measureText(ps).width + 40;
  const pk = back(clamp(lt / 0.4));
  ctx.save(); ctx.translate(x + pw / 2, by + 95); ctx.scale(pk, pk);
  ctx.fillStyle = pc; ctx.beginPath(); ctx.roundRect(-pw / 2, -24, pw, 48, 24); ctx.fill();
  txt(ps, 0, 0, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2d48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.flood] + 0.4, end = STARTS[IDX.flood] + 3.15;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 120 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
// ------------------------------------------------------------------ 镜头语言工具
// 每段由若干“镜头”组成 (段内硬切, 段间白闪). 镜头: { pos, tgt, pos1?, tgt1? (推/移), fov, fov1?, roll (荷兰角),
//   focus (对焦点, 景深), ap (光圈, 0=不虚化), hand (手持晃动强度), ease }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function faceP(ch) { ch.root.updateMatrixWorld(true); return ch.headG.localToWorld(V(0, 0.42, 0.3)); }
const fwdOf = (ch, yaw = 0) => { const a = ch.root.rotation.y + yaw; return V(Math.sin(a), 0, Math.cos(a)); };
// 近景/特写: 从角色正面偏 yaw 角拍; 竖屏里把脸放在上三分线
function CU(ch, dist, yaw = 0.3, lift = 0.05) {
  const f = faceP(ch);
  return { pos: f.clone().addScaledVector(fwdOf(ch, yaw), dist).add(V(0, lift, 0)), tgt: f.clone().add(V(0, -0.085 * dist, 0)), focus: f };
}
// 过肩: 机位在 a 的肩后, 看向 b
function OTS(a, b, side = 1, back = 2.4, lift = 0.95) {
  const fa = faceP(a), fb = faceP(b), d = fa.clone().sub(fb).setY(0).normalize(), perp = V(d.z, 0, -d.x);
  return { pos: fa.clone().addScaledVector(d, back).addScaledVector(perp, side * 0.8).add(V(0, lift, 0)), tgt: fb.clone().add(V(0, -0.45, 0)), focus: fb, fov: 32 };
}
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);   // 让角色转向某点
let LT = 0, DUR = 1;
function shots(list) {
  let k = list.length - 1; while (k > 0 && LT < list[k][0]) k--;
  const t0 = list[k][0], t1 = k + 1 < list.length ? list[k + 1][0] : DUR;
  const s = { fov: 30, roll: 0, ap: 0, hand: 1, ...list[k][1]() };
  s.u = clamp((LT - t0) / (t1 - t0)); s.st = LT - t0; s.first = k === 0;
  return s;
}

let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const BOWL_STEAM = [[-0.45, 1.5, -1.3], [0.45, 1.5, -1.3], [0, 1.5, -1.5]];

function setup(name, lt, dur, gt) {
  LT = lt; DUR = dur;
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false; mom.root.visible = false;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); mom.root.rotation.set(0, 0, 0);
  leftBowl.visible = false; sun.color.set('#fff0e0');
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; lampLight.intensity = 0; glassMat.color.set('#ffffff');
  lampShade.material.emissiveIntensity = 0.2;
  setSky('#79b6f0', '#cfe6fb');
  door.rotation.y = 0;
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 + 0.03 * Math.sin(gt * 1.7 + i); });
  doSteam(gt, BOWL_STEAM);
  const momAt = (x, z, ry) => { mom.root.position.set(x, 0, z); mom.root.rotation.y = ry; };
  const girlAt = (x, z, ry) => { girl.root.position.set(x, 0, z); girl.root.rotation.y = ry; };
  let S;
  switch (name) {
    case 'title': {   // 建立镜头: 摇臂从高处落下, 一家人 + 猫
      momAt(-0.95, -0.4, 0.3); girlAt(0.95, -0.4, -0.3);
      mom.update(lt, { wave: true, expr: 'happy' }); girl.update(lt, { expr: 'smile', headYaw: -0.3 });
      cat.root.position.set(0, 0, 0.9); cat.root.scale.setScalar(0.55);
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      S = shots([[0, () => ({ pos: V(0, 4.6, 17), pos1: V(0, 3.2, 15.5), tgt: V(0, 2.6, -0.4), tgt1: V(0, 2.0, -0.4) })]]);
      break;
    }
    case 'eat': {     // 纵深调度: 前景是低头看手机的我, 背景是端着饭的妈妈; 焦点在两人之间移动. 再切妈妈的反应
      girlAt(0.45, 1.3, -0.2); momAt(-1.35, -0.7, 0.55);
      mom.update(lt, { reach: true, bowl: true, talk: lt > 0.3 && lt < 1.3, expr: lt > 2.3 ? 'soft' : 'smile', headYaw: 0.15, pitch: lt > 2.3 ? 0.12 : 0, lookY: lt > 2.3 ? 0.5 : 0, look: lt > 2.3 ? 0.4 : undefined });
      girl.update(lt, { phone: true, pitch: 0.35, headYaw: 0, expr: lt > 1.3 ? 'annoyed' : 'smile', talk: lt > 1.4 && lt < 2.1, lookY: 0.8, look: 0 });
      const mb = mom.bowl.getWorldPosition(V(0, 0, 0));
      doSteam(gt, [[mb.x, mb.y + 0.1, mb.z], ...BOWL_STEAM]);
      S = shots([
        [0, () => { const fm = faceP(mom), fg = faceP(girl); return { pos: V(1.7, 2.95, 8.2), tgt: V(-0.4, 2.15, -0.5), focus: fg.clone().lerp(fm, smooth((lt - 0.15) / 0.3) * (1 - smooth((lt - 1.25) / 0.3))), ap: 0.0045 }; }],
        [2.3, () => ({ ...CU(mom, 4.4, 0.45), ap: 0.003, hand: 0.5 })],
      ]);
      say(mom, '吃饭了吗？', lt - 0.3, { dx: 40, fade: clamp((2.3 - lt) / 0.05) });
      say(girl, '吃了吃了', lt - 1.4, { dx: -60, bg: '#ffe6f0', fade: clamp((2.3 - lt) / 0.05) });
      if (lt < 2.3) L(() => { const [x, y] = proj(girl.root, [0.3, 2.0, 0.7]); pop('头都不抬', x - 40, y + 150, 44, LAV, lt - 1.8); });
      break;
    }
    case 'cold': {    // 正反打: 过我的肩看举着围巾的妈妈 → 过妈妈的肩看摆手的我
      momAt(-1.15, -0.75, 0); girlAt(1.1, 0.4, 0);
      mom.root.rotation.y = faceTo([-1.15, -0.75], [1.1, 0.4]); girl.root.rotation.y = faceTo([1.1, 0.4], [-1.15, -0.75]) + 0.3;
      mom.update(lt, { hold: true, scarf: true, talk: lt > 0.2 && lt < 1.3, expr: lt > 2.2 ? 'soft' : 'smile' });
      girl.update(lt, { dismiss: lt > 1.5, expr: lt > 1.4 ? 'annoyed' : 'smile', talk: lt > 1.5 && lt < 2.3, shake: lt > 1.5 && lt < 2.0, headYaw: lt > 1.5 ? 0.25 : 0 });
      curtains.forEach((c, i) => { c.rotation.x = -0.25 - 0.12 * Math.sin(gt * 5 + i); c.rotation.z = 0.12 * Math.sin(gt * 4 + i); });
      S = shots([
        [0, () => ({ ...CU(mom, 5.4, -0.65), ap: 0.003 })],
        [1.4, () => ({ ...CU(girl, 5.4, 1.0), ap: 0.003 })],
      ]);
      say(mom, '降温了！穿秋裤没？', lt - 0.2, { dx: 30, fade: clamp((1.4 - lt) / 0.05) });
      say(girl, '妈，我不冷！', lt - 1.5, { dx: 0, bg: '#ffe6f0' });
      break;
    }
    case 'when': {    // 远景框中框: 门口的我 / 追过来的妈妈 → 我头也不回 → 妈妈的背影, 门“砰”地关上
      const gone = lt > 2.3;
      door.rotation.y = gone ? 1.3 * (1 - smooth((lt - 2.35) / 0.35)) : 1.3;
      girlAt(-2.2, -2.3, 0.35); momAt(lerp(1.0, 0.45, smooth(lt / 0.9)), -0.3, 0);
      mom.root.rotation.y = faceTo([mom.root.position.x, -0.3], [-2.2, -2.3]);
      girl.update(lt, { bag: true, wave: lt > 1.4, expr: lt > 1.3 ? 'annoyed' : 'smile', talk: lt > 1.4 && lt < 2.1, headYaw: lt > 1.3 ? -0.7 : 0.3 });
      mom.update(lt, { reach: lt < 2.9, talk: lt > 0.2 && lt < 1.2, expr: gone ? 'soft' : 'smile', walk: lt < 0.9 ? 1 : 0 });
      if (gone) girl.root.visible = false;
      S = shots([
        [0, () => ({ pos: V(2.3, 2.3, 6.6), tgt: V(-1.0, 2.0, -1.6), fov: 36 })],
        [1.3, () => ({ ...CU(girl, 5.0, -0.5), ap: 0.003 })],
        [2.3, () => ({ ...OTS(mom, girl, 1, 3.6, 0.2), tgt: V(-2.2, 1.8, -3.0), focus: V(-2.3, 1.6, -3.2), ap: 0.0025, hand: 0.4 })],
      ]);
      say(mom, '几点回来？要不要接你？', lt - 0.2, { dx: -60, fade: clamp((1.3 - lt) / 0.05) });
      if (!gone) say(girl, '知道了知道了！', lt - 1.4, { dx: 60, bg: '#ffe6f0' });
      L(() => { if (lt > 2.7) pop('砰', 380, 760, 110, CORAL, lt - 2.7); });
      break;
    }
    case 'phone': {   // 前景我戴耳机看手机 (实), 背景妈妈指着 (虚→实); 再切我翻白眼的特写
      girlAt(0.55, 0.9, -0.15); momAt(-1.1, -0.9, 0.45);
      const roll = lt > 1.6 && lt < 2.5;
      girl.update(lt, { phone: true, headphones: true, pitch: roll ? -0.1 : 0.35, expr: roll ? 'roll' : 'smile', lookY: roll ? -1.3 : 0.8, look: 0, talk: lt > 2.5 && lt < 3.0 });
      mom.update(lt, { point: true, talk: lt > 0.2 && lt < 1.5, expr: 'smile', headYaw: 0.25 });
      S = shots([
        [0, () => { const fm = faceP(mom), fg = faceP(girl); return { pos: V(2.0, 3.0, 8.0), tgt: V(-0.5, 2.25, -0.5), focus: fm.clone().lerp(fg, smooth((lt - 1.2) / 0.3)), ap: 0.0045 }; }],
        [1.6, () => ({ ...CU(girl, 3.9, 0.15), ap: 0.003, hand: 0.6 })],
      ]);
      say(mom, '别老看手机，眼睛会坏！', lt - 0.2, { dx: 60, fade: clamp((1.6 - lt) / 0.05) });
      say(girl, '嗯嗯嗯', lt - 2.5, { dx: 140, bg: '#eeeeee', size: 44 });
      L(() => { if (lt > 1.6) pop('翻白眼', 800, 620, 56, LAV, lt - 1.75); });
      L(() => { const [x, y] = proj(girl.headG, [0.6, 0.6, 0]); for (let i = 0; i < 3; i++) { const u = (lt * 0.9 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('♪', clamp(x + 30 + 30 * Math.sin(u * 6 + i), 60, 1020), clamp(y - u * 160, 120, 1500), 54, PINK, '#fff', 8); } ctx.globalAlpha = 1; });
      break;
    }
    case 'flood': {   // 荷兰角 + 越切越快的特写 → 急推吼出来 → 定格在妈妈愣住的脸
      momAt(-0.8, -0.45, 0); girlAt(0.85, -0.2, 0);
      mom.root.rotation.y = faceTo([-0.8, -0.45], [0.85, -0.2]) - 0.55; girl.root.rotation.y = faceTo([0.85, -0.2], [-0.8, -0.45]) + 0.55;
      const snap = lt > 2.5;
      mom.update(lt, { talk: !snap, expr: snap ? 'shock' : 'smile', reach: !snap, headYaw: 0.2 });
      girl.update(lt, snap ? { expr: 'shout', fists: true, headYaw: -0.3, hop: lt < 2.8 } : { ears: lt > 0.5, expr: 'annoyed', shake: lt > 1.2, headYaw: -0.2 });
      S = shots([
        [0, () => ({ pos: V(0.3, 3.0, 9.6), pos1: V(0.3, 2.9, 8.2), tgt: V(0, 2.2, -0.3), roll: 0.1 })],
        [1.1, () => ({ ...CU(mom, 4.3, -0.35), roll: -0.13 })],
        [1.5, () => ({ ...CU(girl, 4.3, 0.35), roll: 0.15 })],
        [1.9, () => ({ ...CU(mom, 3.7, -0.35), roll: -0.18 })],
        [2.15, () => ({ ...CU(girl, 3.7, 0.35), roll: 0.2 })],
        [2.5, () => ({ ...CU(girl, 5.2, 0.2), fov: 44, fov1: 26, ease: 'out' })],
        [3.2, () => ({ ...CU(mom, 4.3, -0.2), pos1: CU(mom, 3.8, -0.2).pos, hand: 0, ap: 0.003 })],
      ]);
      const r = rng(77);
      FLOOD_Q.forEach((q, i) => {
        const x = 180 + r() * 720, y = 260 + r() * 820, t0 = 0.15 + i * 0.18;
        const fade = snap ? clamp(1 - (lt - 2.5) / 0.25) : 1;
        L(() => { const [hx, hy] = headOf(mom); bubble(q, x, y, hx, hy, 40 + (i % 3) * 6, ['#ffffff', '#fff1c4', '#ffe0ea', '#e0f0ff'][i % 4], INK, lt - t0, fade, false); });
      });
      L(() => { if (snap && lt < 3.2) pop('妈！你好烦啊！', 540, 1200, 104, '#ff3d55', lt - 2.5, '#ffffff'); });
      break;
    }
    case 'silence': { // 冷色. 长焦对称静止全景 → 桌上那碗饭的插入特写 → 从我身后看妈妈走出门
      const dim = smooth(lt / 0.8);
      hemi.intensity = lerp(1.5, 0.8, dim); sun.intensity = lerp(2.3, 0.9, dim); hemi.color.set('#dfe0f5'); sun.color.set('#dfe6ff');
      setSky('#8f9dc6', '#c4cbe3'); glassMat.color.set('#c9cfe8');
      const placed = lt > 1.9, go = smooth((lt - 3.0) / 1.4);
      const DOOR = [-2.35, -2.9];
      if (lt < 3.0) momAt(-0.75, -0.4, placed ? 0.9 : 0.5);
      else { const p = [lerp(-0.75, DOOR[0], go), lerp(-0.4, DOOR[1] + 0.4, go)]; momAt(p[0], p[1], faceTo([-0.75, -0.4], DOOR)); }
      door.rotation.y = lt > 3.0 ? 1.1 : 0;
      girlAt(1.0, -0.3, lt < 3.0 ? -0.45 : faceTo([1.0, -0.3], DOOR));
      mom.update(lt, { expr: 'sad', pitch: 0.25, lookY: 0.9, look: 0, headYaw: 0, talk: lt > 0.7 && lt < 1.5, reach: !placed, bowl: !placed, walk: lt > 3.0 && go < 1 ? 0.5 : 0 });
      girl.update(lt, { expr: 'guilty', pitch: 0.25, lookY: 0.8, look: -0.7, headYaw: lt < 3.0 ? -0.45 : 0 });
      leftBowl.visible = placed;
      cat.root.position.set(0.1, 0, 0.6); cat.root.scale.setScalar(0.5);
      cat.update(gt, { yaw: 0.6 * Math.sin(lt * 2.2), look: Math.sin(lt * 2.2), ears: 0.6, mouth: 'flat' });
      S = shots([
        [0, () => ({ pos: V(0, 2.7, 18), pos1: V(0, 2.7, 17), tgt: V(0.1, 2.0, -0.6), fov: 20, hand: 0 })],
        [1.9, () => ({ pos: V(0.35, 2.3, 1.3), pos1: V(0.3, 2.25, 1.0), tgt: V(-0.2, 1.4, -0.9), focus: V(-0.2, 1.45, -0.9), ap: 0.006, hand: 0.2 })],
        [3.0, () => ({ pos: V(3.2, 3.3, 4.6), tgt: V(-1.2, 2.0, -2.2), focus: faceP(mom), ap: 0.004, hand: 0.3 })],
      ]);
      say(mom, '……好，妈不问了。', lt - 0.6, { dx: 40, bg: '#ececf2', fg: '#6a5a76', size: 46, fade: clamp((1.9 - lt) / 0.1) });
      L(() => { if (placed && lt < 3.0) note('饭在锅里，记得热一下', '—— 妈', 560, 1180, lt - 2.15); });
      break;
    }
    case 'past': {    // 暖黄回忆. 孩子视线高度的仰拍看妈妈 → 母女侧面双人 → 妈妈特写“会呀，妈妈一直在”
      hemi.color.set('#ffe2b8'); hemi.intensity = 1.6; sun.color.set('#ffc98a'); lampLight.intensity = 4; lampShade.material.emissiveIntensity = 0.6;
      setSky('#ffa877', '#ffe3b5'); glassMat.color.set('#ffd2a0');
      momAt(-0.5, -0.35, 0); girlAt(0.42, 0.05, 0);
      mom.root.rotation.y = faceTo([-0.5, -0.35], [0.42, 0.05]) - 0.35; girl.root.rotation.y = faceTo([0.42, 0.05], [-0.5, -0.35]) + 0.45;
      const qs = ['妈妈，天为什么是蓝的？', '星星会掉下来吗？', '小鱼会睡觉吗？', '你会一直陪着我吗？'];
      girl.update(lt, { scale: 0.58, hop: lt < 3.3, expr: lt > 4.6 ? 'happy' : 'smile', talk: (lt - 0.3) % 1.0 < 0.5 && lt < 4.2, wave: lt < 3.3 && lt % 2 < 1, pitch: -0.35, lookY: -0.6, look: -0.3 });
      mom.update(lt, { expr: lt > 4.3 ? 'happy' : 'smile', pat: lt > 1.0, pitch: 0.4, lookY: 0.9, look: 0.3, talk: lt > 4.3 && lt < 5.2, headYaw: 0.1 });
      S = shots([
        [0, () => ({ ...OTS(girl, mom, 1, 3.0, 0.0), tgt: faceP(mom).add(V(0, -0.35, 0)), ap: 0.003, fov: 36 })],
        [2.1, () => ({ pos: V(0.7, 2.2, 9.0), pos1: V(0.55, 2.2, 7.9), tgt: V(-0.05, 1.75, -0.2), ap: 0 })],
        [4.2, () => { const a = CU(mom, 4.8, -0.4), b = CU(mom, 4.2, -0.4); return { ...a, pos1: b.pos, ap: 0.003, hand: 0.4 }; }],
      ]);
      qs.forEach((q, i) => say(girl, q, lt - 0.3 - i * 1.0, { dx: 60, dy: -40, size: 42, bg: '#fff8e6', fade: i < 3 ? clamp((1.25 + i * 1.0 - lt) / 0.2) : clamp((4.2 - lt) / 0.1) }));
      say(mom, '会呀，妈妈一直在。', lt - 4.4, { dx: -20, dy: -20, bg: '#ffe0ea' });
      L(() => pill('很多年前', 760, 170, 46, 'rgba(120,70,40,0.75)', '#fff6e0', lt - 0.1));
      break;
    }
    case 'why': {     // 一个人站在台子上, 镜头缓慢推近
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      steam.forEach(s => s.visible = false);
      girlAt(0, 0, 0.3 * Math.sin(lt * 0.7)); girl.root.position.y = 0;
      girl.update(lt, { expr: lt < 2.6 ? 'guilty' : 'sad', lookY: -0.6, look: Math.sin(lt * 1.1), headYaw: 0.3 * Math.sin(lt * 1.2), tilt: 0.12 });
      girl.root.position.y += drop(lt) * 0.6;
      ['越亲近，越容易不耐烦', '因为知道：她不会走', '她的问题，其实是在找话题', '我们长大的速度，就是她变老的速度']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 112, 40, '#ffffff', INK, lt - 0.3 - i * 0.75)));
      S = shots([[0, () => ({ pos: V(0, 2.6, 15.5), pos1: V(0, 2.8, 10), tgt: V(0, 2.4, 0), tgt1: V(0, 2.6, 0), hand: 0.5, ease: 'lin' })]]);
      break;
    }
    case 'turn': {    // 暖灯. 纵深入画 → 过妈妈肩看我开口 → 妈妈特写 (情绪落点) → 环绕拥抱
      lampLight.intensity = 6; lampShade.material.emissiveIntensity = 0.7; hemi.color.set('#ffe6d6');
      const w = smooth(clamp(lt / 1.5)), hg = smooth((lt - 4.1) / 0.5);
      const gx = lerp(lerp(2.6, 0.75, w), 0.2, hg), gz = lerp(1.6, -0.2, w);
      momAt(-0.85, -0.45, lerp(0.55, 1.0, hg));
      girlAt(gx, gz, lt < 1.3 ? faceTo([2.6, 1.6], [0.75, -0.2]) : lerp(faceTo([0.75, -0.2], [-0.85, -0.45]) + 0.3, -1.1, hg));
      const hug = lt > 4.3;
      girl.update(lt, { walk: lt < 1.5 || (lt > 4.1 && lt < 4.5) ? 1 : 0, expr: lt > 1.5 ? (lt > 3.1 ? 'happy' : 'smile') : 'guilty', talk: lt > 1.7 && lt < 2.5, reach: lt > 1.7 && !hug, hug, headYaw: hug ? 0.5 : 0, tilt: hug ? 0.2 : 0 });
      mom.update(lt, lt < 2.75 ? { expr: 'sad', pitch: 0.2, lookY: 0.8, look: 0 } : lt < 3.1 ? { expr: 'shock', headYaw: 0.3 } : hug ? { expr: 'happy', hug: true, headYaw: -0.3, tilt: -0.15 } : { expr: 'happy', talk: lt > 3.2, headYaw: 0.3 });
      S = shots([
        [0, () => ({ pos: V(2.6, 2.9, 9.6), tgt: V(-0.4, 2.1, -0.6), focus: faceP(girl), ap: 0.002 })],
        [1.6, () => ({ ...CU(girl, 5.2, 1.0), ap: 0.003 })],
        [2.7, () => { const a = CU(mom, 4.6, 0.35), b = CU(mom, 4.0, 0.35); return { ...a, pos1: b.pos, ap: 0.003, hand: 0.4 }; }],
        [4.1, () => { const c = V(-0.35, 2.3, -0.35), a = lerp(0.55, -0.35, smooth((lt - 4.1) / 1.5)), R = 8.5;
          return { pos: V(c.x + R * Math.sin(a), 2.9, c.z + R * Math.cos(a)), tgt: c, focus: c, ap: 0 }; }],
      ]);
      say(girl, '妈，今天吃的什么呀？', lt - 1.7, { dx: 0, bg: '#ffe6f0', fade: clamp((2.7 - lt) / 0.05) });
      say(mom, '我做了你爱吃的排骨！', lt - 3.25, { dx: 0, bg: '#fff1c4', fade: clamp((4.1 - lt) / 0.1) });
      if (lt > 3.1) {
        hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3.1) * 0.45 + i / 16) % 1; h.position.set(-0.35 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1.3 + u * 3.2, -0.2 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      }
      if (lt > 4.2) {
        cat.root.position.set(-0.3, 0, 0.75); cat.root.scale.setScalar(0.5); cat.root.rotation.y = 0.3 * Math.sin(lt);
        cat.update(gt, { dropY: drop(lt - 4.2) * 2, eyes: 'happy', hop: lt > 4.9 ? 0.6 : 0, yaw: 0.4 * Math.sin(lt * 1.5) });
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      steam.forEach(s => s.visible = false);
      momAt(-0.62, 0, 0.25); girlAt(0.62, 0, -0.25);
      mom.update(lt, { expr: 'happy', armR: [0, 0.65], headYaw: 0.25, tilt: -0.1 });
      girl.update(lt, { expr: 'happy', armL: [0, -0.7], headYaw: -0.25, tilt: 0.12 });
      cat.root.position.set(0, 0, 0.95); cat.root.scale.setScalar(0.45);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.0, 0.6 + u * 4.2, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      S = shots([[0, () => ({ pos: V(0, 1.0, 13.5), pos1: V(0, 1.3, 12.5), tgt: V(0, 3.3, 0) })]]);
      break;
    }
  }
  return S;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const S = setup(name, lt, dur, gt);
  // 机位: 段落开头冲进去回弹, 段内硬切后轻微落定; 推拉/移动按镜头设定; 手持晃动随景别缩放; 吼出来时震屏
  const e = S.ease === 'lin' ? S.u : S.ease === 'out' ? 1 - (1 - clamp(S.st / 0.25)) ** 3 : smooth(S.u);
  const tgt = S.tgt1 ? S.tgt.clone().lerp(S.tgt1, e) : S.tgt.clone();
  const pos = S.pos1 ? S.pos.clone().lerp(S.pos1, e) : S.pos.clone();
  const pin = S.first ? 0.12 * (1 - back(S.st / 0.45)) : 0.025 * (1 - back(S.st / 0.3));
  pos.sub(tgt).multiplyScalar(1 + pin).add(tgt);
  const d = pos.distanceTo(tgt), amp = 0.012 * d * S.hand;
  const sh = name === 'flood' ? (lt > 2.5 && lt < 3.2 ? 0.05 * Math.max(0, 1 - (lt - 2.5) / 0.7) : lt < 2.5 ? 0.004 * lt : 0) : 0;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = S.fov1 ? lerp(S.fov, S.fov1, e) : S.fov;
  camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt);
  if (S.roll) camera.rotateZ(S.roll);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.enabled = S.ap > 0;
  if (S.ap > 0) { bokeh.uniforms.focus.value = pos.distanceTo(S.focus || tgt); bokeh.uniforms.aperture.value = S.ap; bokeh.uniforms.maxblur.value = 0.012; }
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'past') {   // 旧照片: 暖黄滤色 + 柔边
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,214,160,0.55)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    const g = ctx.createRadialGradient(540, 900, 500, 540, 900, 1150); g.addColorStop(0, 'rgba(255,240,215,0)'); g.addColorStop(1, 'rgba(255,240,215,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如妈妈', 0, -60, 76, INK); txt('每天多问你一句', 0, 50, 84, CORAL); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    ctx.globalAlpha = smooth(lt / 0.6);
    txt('小时候，你问她十万个为什么', 540, 380, 60, '#ffffff', '#c23f74', 11);
    ctx.globalAlpha = smooth((lt - 0.9) / 0.6);
    txt('现在，她只问你一句', 540, 480, 60, '#ffffff', '#c23f74', 11);
    if (lt > 1.8) txt('“吃了吗？”', 540, 610, 112 * back((lt - 1.8) / 0.4), '#ffffff', '#c23f74', 16);
    ctx.globalAlpha = clamp((lt - 2.6) / 0.4);
    txt('今天，给妈妈打个电话吧', 540, 750, 54, INK, '#ffffff', 10);
    const hk = 1 + 0.12 * Math.sin(lt * 6);
    ctx.drawImage(heartTex.userData.canvas, 540 - 42 * hk, 845 - 42 * hk, 84 * hk, 84 * hk);
    ctx.globalAlpha = clamp((lt - 3.0) / 0.4);
    txt('你妈最常问你哪一句？', 540, 1700, 54, '#a2285e', '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1790, 50, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${(name === 'silence' ? 0.35 : 0.7) * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
