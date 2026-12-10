// 《雪纳瑞为什么长着大胡子？》 3D 科普: 起源 → 大胡子的秘密 → 今天的雪纳瑞 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeOwner2, makeSchnauzer, makeRat, makeCart } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '雪');

// ------------------------------------------------------------------ 时间线 (分镜见 SCRIPT.md)
// [时长, 名字, 字幕, 英文]
const SCENES = [
  [3.0, 'cold', '', ''],
  // 第1章 它从哪里来
  [4.5, 'germany', '雪纳瑞的老家在德国南部\n是农家养来抓老鼠、看家的狗', 'Schnauzers come from southern Germany — farm dogs that caught rats and guarded the farm.'],
  [4.0, 'name', '名字来自德语 Schnauze\n意思是“口鼻”，说的就是那把大胡子', 'The name comes from the German “Schnauze”, meaning snout — a nod to its bearded muzzle.'],
  [4.5, 'pinscher', '它最早叫“刚毛平斯犬”\n19世纪末才正式叫“雪纳瑞”', 'It was first shown as the Wire-haired Pinscher; the name Schnauzer took over in the late 1800s.'],
  [5.0, 'sizes', '雪纳瑞其实有三个品种\n迷你、标准、巨型，标准型是最早的', 'There are three breeds: Miniature, Standard and Giant — the Standard is the original.'],
  // 第2章 大胡子的秘密
  [4.5, 'rats', '它的本职工作是抓老鼠\n守着马厩和粮仓', 'Its main job was catching rats — guarding stables and grain stores.'],
  [4.5, 'beard', '刚毛又硬又密，能挡风雨\n据说大胡子还能护住嘴巴不被咬', 'The wiry coat shrugs off weather — and the beard is said to shield the muzzle from bites.'],
  [5.0, 'wagon', '它还跟着马车去赶集\n主人走开时，就守着一车货', 'It rode to market with the cart and guarded the goods while the farmer was away.'],
  [5.5, 'coat', '它的毛是双层的\n外层硬刚毛，里层软绒毛', 'Its coat has two layers: a harsh wiry topcoat over a soft undercoat.'],
  // 第3章 今天的雪纳瑞
  [5.0, 'mini', '1888年记录了第一只迷你雪纳瑞\n一般认为混入了艾芬平斯犬和贵宾犬', 'The first Miniature Schnauzer was recorded in 1888, probably bred down with Affenpinschers and Poodles.'],
  [4.6, 'alert', '雪纳瑞聪明又警觉\n看家本能还在：有动静就叫', 'Smart and alert — the old watchdog instinct means it barks at every sound.'],
  [4.2, 'groom', '大胡子吃饭会沾满饭粒\n饭后擦一擦，还要定期修剪', 'The beard collects food at every meal — wipe it after eating and trim it regularly.'],
  [5.4, 'care', '迷你雪纳瑞的肠胃比较娇气\n容易得胰腺炎，别喂油腻的', 'Miniature Schnauzers are prone to pancreatitis — no fatty table scraps.'],
  [4.0, 'end', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const CHAPTER = { germany: '第1章 · 它从哪里来', rats: '第2章 · 大胡子的秘密', mini: '第3章 · 今天的雪纳瑞' };
// 知识点 (左侧 HUD 计数)
const KNOW = { germany: ['老家: 德国南部', '身份: 农家工作犬'], name: ['Schnauze = 口鼻', '外号: 胡子嘴'], pinscher: ['原名: 刚毛平斯犬', '19世纪末定名'],
  sizes: ['三个独立品种', '标准型最早'], rats: ['工作: 抓老鼠', '地点: 马厩粮仓'], beard: ['刚毛: 挡风雨', '胡子: 护嘴(据说)'],
  wagon: ['工作: 看马车', '本能: 护家'], coat: ['双层毛', '掉毛很少'], mini: ['1888年', '第一只迷你'],
  alert: ['智商: 第12名', '天生小门铃'], groom: ['饭后擦胡子', '定期修剪'], care: ['少油少脂', '寿命: 约12-15年'] };
const KNOW_N = Object.keys(KNOW);
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c', GREY = '#6f6a83';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 2000);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
function setSun(cx, cy, cz, size) {   // 阴影范围跟着场景大小走
  sun.target.position.set(cx, cy, cz); sun.position.set(cx + 4 * size / 7, cy + 9 * size / 7, cz + 6 * size / 7);
  const c = sun.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.5; c.far = size * 6; c.updateProjectionMatrix();
}
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室: 沙发 + 餐桌(鸡腿) + 门 + 饭碗
const room = new THREE.Group(); scene.add(room);
const table = new THREE.Group(); room.add(table);
let drum, doorLeaf, bowl;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 2.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.2, 4.5, 2.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const WX = 0.6;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(WX, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0, 4.2], [2.9, 0.16, 0, 2.2], [0.16, 2.1, -1.4, 3.2], [0.16, 2.1, 1.4, 3.2], [0.1, 1.9, 0, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(WX + x, y, -3.33); room.add(f);
  }
  // 门 (门铃段)
  const df = box(1.4, 2.7, 0.12, '#ffffff', 0.03); df.position.set(3.1, 1.35, -3.36); room.add(df);
  doorLeaf = new THREE.Group(); doorLeaf.position.set(2.5, 0, -3.28); room.add(doorLeaf);
  const dl = box(1.2, 2.5, 0.08, '#c58ad8', 0.04); dl.position.set(0.6, 1.25, 0); doorLeaf.add(dl);
  for (const y of [0.7, 1.8]) { const p = box(0.9, 0.7, 0.04, '#d8a6e8', 0.03); p.position.set(0.6, y, 0.05); doorLeaf.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#ffd34d', { metalness: 0.4, roughness: 0.3 })); knob.position.set(1.05, 1.2, 0.1); doorLeaf.add(knob);
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.0); room.add(sr);
  for (const x of [-3.15, -0.05]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.3, -0.9]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.95, 0.25, -2.9); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.83 + i * 0.05, 0.85, -2.9); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(-0.6, 0.015, 0.6); room.add(rug);
  // 餐桌 + 盘子 + 鸡腿
  const top = box(1.8, 0.12, 1.1, '#f6d7a8', 0.04); top.position.set(2.0, 1.2, 0.0); table.add(top);
  for (const [x, z] of [[1.25, -0.42], [2.75, -0.42], [1.25, 0.42], [2.75, 0.42]]) { const l = box(0.1, 1.15, 0.1, '#c58a5a', 0.03); l.position.set(x, 0.58, z); table.add(l); }
  const cloth = box(1.0, 0.02, 1.12, '#ffffff', 0.01); cloth.position.set(2.0, 1.27, 0); table.add(cloth);
  const plate = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.06, 32), std('#a9d4ff')); plate.position.set(1.8, 1.3, 0.15); table.add(plate);
  drum = new THREE.Group(); drum.position.set(1.8, 1.42, 0.15); table.add(drum);
  { const m = mesh(new THREE.SphereGeometry(0.16, 16, 12), std('#d98a3e', { roughness: 0.5 })); m.scale.set(1.3, 0.85, 0.85); drum.add(m);
    const b = box(0.24, 0.06, 0.06, '#fff4e0', 0.02); b.position.x = 0.3; drum.add(b);
    for (const dy of [-0.04, 0.04]) { const k = mesh(new THREE.SphereGeometry(0.05, 8, 6), std('#fff4e0')); k.position.set(0.42, dy, 0); drum.add(k); } }
  const cup = mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 16), std('#ffd34d')); cup.position.set(2.4, 1.37, -0.2); table.add(cup);
  // 饭碗
  bowl = new THREE.Group(); room.add(bowl);
  const bw = mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.22, 28), std('#7cc4ff')); bw.position.y = 0.11; bowl.add(bw);
  const r = rng(4); for (let k = 0; k < 18; k++) { const kb = mesh(rbox(0.09, 0.07, 0.09, 0.03), std(['#c98a4a', '#e8b46a'][k % 2])); kb.position.set((r() - 0.5) * 0.5, 0.22 + r() * 0.04, (r() - 0.5) * 0.5); bowl.add(kb); }
}

// ------------------------------------------------------------------ 户外: 草地 + 云
const ground = mesh(new THREE.PlaneGeometry(400, 400), std('#86d07a'), false, true); ground.rotation.x = -Math.PI / 2; scene.add(ground);
function makeCloud(seed, s = 1) {
  const g = new THREE.Group(), r = rng(seed), m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 6; i++) { const c = mesh(rbox(1, 1, 1, 0.3, 4), m, false, false); const k = (0.8 + r() * 0.9) * s; c.scale.set(k * 1.3, k, k); c.position.set((r() - 0.5) * 3 * s, r() * 0.5 * s, (r() - 0.5) * 1.2 * s); g.add(c); }
  return g;
}
const clouds = []; for (let i = 0; i < 6; i++) { const c = makeCloud(30 + i, 1.4); scene.add(c); clouds.push(c); }

// ------------------------------------------------------------------ 德国南部小村: 木筋屋 + 尖顶教堂 + 松树 + 石子路 + 马车
const village = new THREE.Group(); scene.add(village);
const cart = makeCart(); village.add(cart.root);
let smoke = [];
{
  const timber = (col) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5a3a';
    for (const x of [0, 84, 168, 248]) g.fillRect(x, 0, 10, h);
    for (const y of [0, 124, 246]) g.fillRect(0, y, w, 10);
    g.lineWidth = 9; g.strokeStyle = '#8a5a3a';
    for (const [x0, y0, x1, y1] of [[0, 124, 84, 0], [168, 0, 248, 124], [84, 246, 168, 124]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.fillStyle = '#8fc6f5'; for (const [x, y] of [[106, 30], [20, 150], [190, 150]]) { g.fillRect(x, y, 44, 56); g.fillStyle = '#ffffff'; g.fillRect(x + 20, y, 4, 56); g.fillStyle = '#8fc6f5'; }
    g.fillStyle = '#ff8fb0'; for (const [x, y] of [[106, 90], [20, 210], [190, 210]]) g.fillRect(x - 2, y, 48, 10);
  });
  const road = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d6c9de'; g.fillRect(0, 0, w, h); const r = rng(2); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 20; x < w; x += 40) { g.fillStyle = ['#c4b6d0', '#e2d7e8', '#cdbfd9'][(r() * 3) | 0]; g.beginPath(); g.roundRect(x + 2, y + 2, 34, 26, 8); g.fill(); } });
  road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(20, 1);
  const rd = mesh(new THREE.PlaneGeometry(80, 3.2), std('#ffffff', { map: road }), false, true); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.01, 0.2); village.add(rd);
  const wallCols = ['#fff6ea', '#fde6ee', '#fff1cf', '#eaf2ff', '#fde6ee', '#fff6ea'], roofCols = ['#e8676f', '#f08a5d', '#b5649a', '#e8676f', '#f08a5d', '#c8566e'];
  [[-7.5, -7], [-3.6, -8.5], [0.4, -7.5], [4.4, -8.2], [8.4, -7], [12, -9]].forEach(([x, z], i) => {
    const hs = new THREE.Group(); hs.position.set(x, 0, z); hs.rotation.y = (i % 2 ? 0.12 : -0.1); village.add(hs);
    const hgt = 2.6 + (i % 3) * 0.5, t = timber(wallCols[i]);
    const wall = mesh(rbox(2.8, hgt, 2.4, 0.06), [std('#fff6ea'), std('#fff6ea'), std('#fff6ea'), std('#fff6ea'), std('#ffffff', { map: t }), std('#fff6ea')]); wall.position.y = hgt / 2; hs.add(wall);
    const roof = mesh(new THREE.ConeGeometry(2.25, 1.9, 4), std(roofCols[i])); roof.rotation.y = Math.PI / 4; roof.scale.set(1.0, 1, 0.82); roof.position.y = hgt + 0.95; hs.add(roof);
    const door = box(0.55, 0.95, 0.06, '#8a5a3a', 0.03); door.position.set(0.85, 0.48, 1.21); hs.add(door);
    if (i === 2) { const ch = box(0.3, 0.8, 0.3, '#b8b2c4', 0.05); ch.position.set(0.7, hgt + 1.2, -0.3); hs.add(ch);
      for (let k = 0; k < 5; k++) { const p = mesh(new THREE.SphereGeometry(0.16, 10, 8), std('#ffffff', { transparent: true, opacity: 0.85 }), false, false); village.add(p); smoke.push(p); }
      smoke.origin = [x + 0.7, hgt + 1.65, z - 0.3]; }
  });
  // 尖顶教堂
  const church = new THREE.Group(); church.position.set(-1.6, 0, -15); village.add(church);
  const ct = box(1.6, 5.2, 1.6, '#fff6ea', 0.05); ct.position.y = 2.6; church.add(ct);
  const sp = mesh(new THREE.ConeGeometry(1.15, 2.6, 4), std('#5fae9a')); sp.rotation.y = Math.PI / 4; sp.position.y = 6.5; church.add(sp);
  const clock = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24), std('#ffd34d')); clock.rotation.x = Math.PI / 2; clock.position.set(0, 4.2, 0.82); church.add(clock);
  // 松树 + 远山
  const r = rng(12);
  for (let i = 0; i < 16; i++) {
    const t = new THREE.Group(), tr = box(0.26, 0.6, 0.26, '#a8754e', 0.05); tr.position.y = 0.3; t.add(tr);
    for (let k = 0; k < 3; k++) { const c = box(1.3 - k * 0.35, 0.55, 1.3 - k * 0.35, ['#4f9f6a', '#5aae73', '#3f8f60'][k], 0.12); c.position.y = 0.75 + k * 0.5; t.add(c); }
    t.position.set((r() - 0.5) * 34, 0, -11 - r() * 16); t.scale.setScalar(1 + r() * 0.8); village.add(t);
  }
  for (let i = 0; i < 3; i++) { const h = mesh(new THREE.SphereGeometry(30, 32, 16), std(['#9bd98a', '#7fca7c', '#a6dd96'][i]), false, true); h.scale.set(1.6, 0.35, 1); h.position.set(-50 + i * 50, -4, -80); village.add(h); }
  const fl = new THREE.Group(); village.add(fl);
  for (let i = 0; i < 40; i++) { const f = box(0.12, 0.12, 0.12, ['#ff8fb0', '#ffe066', '#ffffff', '#b28cff'][i % 4], 0.04); f.position.set((r() - 0.5) * 18, 0.08, -2.2 - r() * 3); fl.add(f); }
}

// ------------------------------------------------------------------ 谷仓: 木板墙 + 干草垛 + 粮袋 + 光柱 + 老鼠洞
const barn = new THREE.Group(); scene.add(barn);
const beams = [];
{
  const wallT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d9785e'; g.fillRect(0, 0, w, h); const r = rng(8); for (let x = 0; x < w; x += 40) { g.fillStyle = `rgba(120,50,40,${0.25 + r() * 0.15})`; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,220,200,0.12)'; g.fillRect(x + 8 + r() * 20, r() * h, 3, 40 + r() * 60); } });
  wallT.wrapS = THREE.RepeatWrapping; wallT.repeat.set(4, 1);
  const strawT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ebc77e'; g.fillRect(0, 0, w, h); const r = rng(5); g.lineWidth = 3; for (let i = 0; i < 500; i++) { g.strokeStyle = ['#f6dc96', '#d8ae62', '#f2d184'][i % 3]; const x = r() * w, y = r() * h, a = r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); } });
  strawT.wrapS = strawT.wrapT = THREE.RepeatWrapping; strawT.repeat.set(4, 4);
  const fl = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: strawT }), false, true); fl.rotation.x = -Math.PI / 2; barn.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: wallT }), false, true); bw.position.set(0, 4.5, -3.4); barn.add(bw);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(12, 9), std('#c96a54'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 4.6, 4.5, 2.6); barn.add(sw); }
  // 后墙大门开着 (外面是阳光草地)
  const outside = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd0ff'); gr.addColorStop(0.6, '#d6f0ff'); gr.addColorStop(0.61, '#9ee08a'); gr.addColorStop(1, '#7fcf78'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(80, 60, 40, 16, 0, 0, 7); g.fill(); });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), new THREE.MeshBasicMaterial({ map: outside })); door.position.set(1.6, 1.5, -3.38); barn.add(door);
  for (const [w, h, x, y] of [[2.7, 0.18, 1.6, 3.05], [0.18, 3.1, 0.35, 1.5], [0.18, 3.1, 2.85, 1.5]]) { const f = box(w, h, 0.16, '#8a4a3a', 0.03); f.position.set(x, y, -3.3); barn.add(f); }
  for (const [x0, x1] of [[0.4, 2.8]]) { const xb = box(0.14, 3.6, 0.1, '#8a4a3a', 0.02); xb.position.set((x0 + x1) / 2 - 3.4, 1.5, -3.3); xb.rotation.z = 0.68; barn.add(xb); }
  // 横梁
  for (const z of [-1.5, 1.5]) { const b = box(10, 0.3, 0.3, '#9a5a42', 0.04); b.position.set(0, 4.3, z); barn.add(b); }
  // 干草垛
  const hay = std('#ffffff', { map: strawT });
  for (const [x, y, z, ry] of [[-2.9, 0.4, -2.6, 0], [-1.5, 0.4, -2.7, 0.05], [-2.2, 1.2, -2.65, -0.04], [3.5, 0.4, -1.6, 1.4], [3.6, 1.2, -1.7, 1.5], [-3.6, 0.4, 0.4, 1.57]]) {
    const b = mesh(rbox(1.4, 0.8, 0.9, 0.08), hay); b.position.set(x, y, z); b.rotation.y = ry; barn.add(b);
    for (const dx of [-0.35, 0.35]) { const tie = box(0.05, 0.82, 0.92, '#b07a42', 0.01); tie.position.set(dx, 0, 0); b.add(tie); }
  }
  // 粮袋 + 木桶 + 提灯
  for (const [x, z] of [[2.6, -2.8], [3.1, -2.9]]) { const s_ = box(0.6, 0.8, 0.5, '#f1e3c6', 0.18); s_.position.set(x, 0.4, z); barn.add(s_); }
  const barrel = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 16), std('#b8784a')); barrel.position.set(-0.4, 0.45, -2.9); barn.add(barrel);
  const lantern = mesh(rbox(0.22, 0.32, 0.22, 0.05), std('#ffd34d', { emissive: new THREE.Color('#ffb400'), emissiveIntensity: 1.2 })); lantern.position.set(-1.2, 3.6, -1.5); barn.add(lantern);
  // 老鼠洞
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#2a1420' })); hole.position.set(-3.0, 0.01, -3.39); barn.add(hole);
  // 光柱
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 7), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(-1.6 + k * 1.6, 3.0, -1.2 + k * 0.5); m.rotation.set(0, 0.3, 0.45); barn.add(m); beams.push(m);
  }
}

// ------------------------------------------------------------------ 舞台类: 紫色台子 / 领奖台 / 双层毛示意
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const podium = new THREE.Group(); scene.add(podium);
let rosette;
{
  const numT = n => canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = INK; g.font = `bold 90px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 70); });
  [[0, 1.0, '#ffd34d', '1'], [-1.5, 0.65, '#dfe6f2', '2'], [1.5, 0.45, '#f2b38a', '3']].forEach(([x, h, c, n]) => {
    const b = box(1.4, h, 1.3, c, 0.06); b.position.set(x, h / 2, 0); podium.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: numT(n), transparent: true })); f.position.set(x, h / 2, 0.66); podium.add(f);
  });
  rosette = new THREE.Group(); podium.add(rosette);
  const disc = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), std('#5f8fe8')); disc.rotation.x = Math.PI / 2; rosette.add(disc);
  const ctr = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 20), std('#ffd34d', { emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.4 })); ctr.rotation.x = Math.PI / 2; rosette.add(ctr);
  for (const sx of [-1, 1]) { const tl = box(0.1, 0.36, 0.03, '#5f8fe8', 0.01); tl.position.set(sx * 0.08, -0.32, 0); tl.rotation.z = sx * 0.25; rosette.add(tl); }
  for (const x of [-2.6, 2.6]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.set(x * 0.5, 3.2, -0.5); cone.rotation.z = -Math.sign(x) * 0.25; podium.add(cone); }
}
const coatDia = new THREE.Group(); scene.add(coatDia);
const guard = [], under = [], drops = [];
{
  const skin = box(3.4, 0.3, 1.3, '#f5c4b8', 0.1); skin.position.y = 0.15; coatDia.add(skin);
  const gm = std('#6f6a83'), um = std('#fbf2e6');
  for (let i = 0; i < 14; i++) for (const z of [-0.3, 0.3]) { const h = box(0.08, 1.35, 0.08, gm, 0.02); h.position.set(-1.5 + i * 0.23 + (z > 0 ? 0.1 : 0), 0.95, z); coatDia.add(h); guard.push(h); }
  for (let i = 0; i < 12; i++) for (const z of [-0.45, 0, 0.45]) { const u = box(0.2, 0.38, 0.2, um, 0.09); u.position.set(-1.45 + i * 0.26, 0.45, z); u.rotation.y = i; coatDia.add(u); under.push(u); }
  const dm = std('#6fc0ff', { emissive: new THREE.Color('#6fc0ff'), emissiveIntensity: 0.4, transparent: true });
  for (let i = 0; i < 16; i++) { const d = box(0.07, 0.2, 0.07, dm, 0.03); coatDia.add(d); drops.push(d); }
}
// 汪! 声波 / 饭粒等小物件 用 2D 层画

const sch = makeSchnauzer({ coat: 'sp' }); scene.add(sch.root);           // 主角: 椒盐色
const schB = makeSchnauzer({ coat: 'black' }); scene.add(schB.root);      // 黑色 (巨型 / 毛色展示)
const schBS = makeSchnauzer({ coat: 'bs' }); scene.add(schBS.root);       // 黑银
const schW = makeSchnauzer({ coat: 'white' }); scene.add(schW.root);      // 白色
const DOGS = [sch, schB, schBS, schW];
const rats = [makeRat(), makeRat()]; rats.forEach(r => scene.add(r.root));
const cat = makeCat(); scene.add(cat.root);
const owner = makeOwner2(); scene.add(owner.root);
const treat = new THREE.Group(); owner.arms[1].add(treat); treat.position.set(0, -0.92, 0.05);   // 手里的胡萝卜条
{ const c = mesh(new THREE.ConeGeometry(0.07, 0.4, 6), std('#ff8a3c')); c.rotation.x = Math.PI; c.position.y = -0.12; treat.add(c);
  const l = box(0.12, 0.12, 0.04, '#5aae73', 0.02); l.position.y = 0.1; treat.add(l); }
const towel = box(0.34, 0.1, 0.3, '#ffffff', 0.04); owner.arms[1].add(towel); towel.position.set(0, -0.92, 0.08);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const confetti = makeSparkles(120, [8, 7, 6], '#ffe07a', 1.3, 23, -0.6); scene.add(confetti);
const stars = makeSparkles(160, [60, 40, 30], '#ffffff', 1.4, 19, 0.02); scene.add(stars);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 对白气泡: 尖角指向 (tx, ty), 气泡在上方
function bubble(s, tx, ty, age, size = 44, col = INK, until = 99) {
  if (age < 0 || age > until) return;
  const k = back(age / 0.3), fs = size;
  ctx.save(); ctx.translate(tx, ty + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${fs}px ${FONT}`; const w = ctx.measureText(s).width + fs * 1.2, h = fs * 1.7;
  const bx = clamp(-w / 2, -tx + 20, W - tx - w - 20);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(bx, -h - 34, w, h, h / 2); ctx.moveTo(-16, -36); ctx.lineTo(0, -4); ctx.lineTo(16, -36); ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(0, -8); ctx.lineTo(14, -40); ctx.fill();
  txt(s, bx + w / 2, -h / 2 - 34, fs, col); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function hudBox(title, en, num, unit, lines, extra, tag, tagCol, lt) {
  const x = 34, y = 330;
  txt(title, x, y, 46, '#fff', INK, 8, 'left');
  txt(en, x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(num, x, y + 116, ns, '#ffe14a', INK, 12, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(num).width;
  txt(unit, x + w + 10, y + 134, 46, '#fff', INK, 8, 'left');
  lines.forEach((l, j) => { if (lt > 0.25 + j * 0.15) txt(l, x, y + 196 + j * 42, 32, '#fff', INK, 7, 'left'); });
  let yy = y + 196 + lines.length * 42;
  if (extra) { extra(x, yy); yy += 44; }
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const ts = 1 + 0.12 * (1 - smooth(lt / 0.5)) * Math.sin(lt * 20);
  ctx.save(); ctx.translate(x + tw / 2, yy + 30); ctx.scale(ts, ts);
  ctx.fillStyle = tagCol; ctx.beginPath(); ctx.roundRect(-tw / 2, -24, tw, 48, 24); ctx.fill();
  txt(tag, 0, 1, 30, '#fff'); ctx.restore();
}
function drawChapter(name, lt) {
  const c = CHAPTER[name]; if (!c || lt > 2.0) return;
  const a = lt < 1.7 ? 1 : 1 - (lt - 1.7) / 0.3;
  ctx.globalAlpha = a; pill(c, 540, 250, 46, INK, '#ffe14a', lt - 0.1); ctx.globalAlpha = 1;
}
function drawCaption(sc, lt) {
  let [, name, cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}

function drawHUD(i, lt) {
  const name = SCENES[i][1]; if (!KNOW[name]) return;
  const n = KNOW_N.indexOf(name) + 1;
  hudBox('雪纳瑞知识点', 'S C H N A U Z E R   F A C T S', String(n), `/ ${KNOW_N.length}`, KNOW[name], null, '+1 知识点', '#e8587e', lt);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const bump = (lt, a, b) => smooth((lt - a) / 0.15) * (1 - smooth((lt - b) / 0.3));
const SEAT = 1.05, OWN = [-2.1, -2.35];
const PX = 690;
const FACE_Z = 1.5;   // 雪纳瑞根节点到胡子最前面的距离 (缩放 1 时)

function poof(x, y, age, col = '#ffffff') {   // 一团星光 (变身 / 撞上胡子)
  if (age < 0 || age > 0.7) return;
  const k = age / 0.7;
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = col;
  for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2, r = 40 + 150 * k; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 18 * (1 - k) + 4, 0, 7); ctx.fill(); }
  ctx.restore();
}
function strike(x, y, w, age) { if (age < 0) return; const k = smooth(age / 0.3); ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + w * k, y); ctx.stroke(); }

function setup(name, lt, dur, gt) {
  room.visible = true; table.visible = true; bowl.visible = false;
  for (const o of [village, barn, ground, stage, podium, coatDia, stars, confetti, cat.root, owner.root, ...DOGS.map(d => d.root), ...rats.map(r => r.root)]) o.visible = false;
  clouds.forEach(c => c.visible = false); hearts.forEach(h => h.visible = false);
  treat.visible = towel.visible = false;
  sparkRoom.visible = petals.visible = true;
  for (const d of DOGS) { d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); }
  rats.forEach(r => { r.root.position.set(0, 0, 0); r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(1); });
  cat.root.scale.setScalar(0.7); cat.root.rotation.set(0, 0, 0); cat.root.position.set(0, 0, 0);
  owner.root.scale.setScalar(1); owner.root.rotation.set(0, 0, 0);
  camera.fov = 30; hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3;
  setSun(0, 0, 0, 7); setSky('#79b6f0', '#cfe6fb');
  drum.rotation.y = 0.4 * Math.sin(gt * 1.5);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const outdoors = () => { room.visible = false; ground.visible = true; clouds.forEach(c => c.visible = true); setSky('#5aa6f0', '#cfe9ff'); };
  const villageBg = () => {
    outdoors(); village.visible = true; ground.material.color.set('#8fd47e');
    clouds.forEach((c, i) => c.position.set(-14 + i * 5.5 + ((gt * 0.5) % 5.5), 8 + (i % 3) * 1.5, -28));
    smoke.forEach((p, k) => { const u = (gt * 0.35 + k / 5) % 1; p.position.set(smoke.origin[0] + 0.3 * Math.sin(u * 6 + k), smoke.origin[1] + u * 2.2, smoke.origin[2]); p.scale.setScalar(0.6 + u * 1.6); p.material.opacity = 0.85 * (1 - u); });
    cart.root.position.set(-4.2, 0, -2.6); cart.root.rotation.set(0, 0.5, 0); cart.wheels.forEach(w => w.rotation.x = 0);
    setSun(0, 0, -2, 10);
  };
  const barnBg = () => {
    room.visible = false; barn.visible = true; setSky('#f6c08a', '#ffe2c0'); hemi.color.set('#fff0dc'); hemi.groundColor.set('#d8a070');
    beams.forEach((b, k) => { b.material.opacity = 0.13 + 0.05 * Math.sin(gt * 1.3 + k * 2); });
    petals.visible = false; setSun(0, 0, 0, 7);
  };
  const catOnArm = (o) => { cat.root.position.set(-3.15, 1.1, -2.45); cat.root.rotation.y = 0.5; cat.update(gt, o); };
  const ownerSit = (o) => { owner.root.position.set(OWN[0], SEAT, OWN[1]); owner.update(gt, { sit: true, ...o }); };
  const purpleStage = () => { room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); };
  switch (name) {
    case 'cold': {     // 钩子: 谷仓里追老鼠, 老鼠回头扑到脸上, 被大胡子弹开
      barnBg();
      const S = 0.9, dx = lerp(3.7, 2.35, smooth(clamp(lt / 1.4)));
      sch.root.scale.setScalar(S); sch.root.position.set(dx, 0, 0.2); sch.root.rotation.y = -Math.PI / 2;
      const faceX = dx - FACE_Z * S, hit = lt > 1.8 && lt < 2.5;
      const puff = bump(lt, 1.8, 2.1);
      sch.update(gt, { walk: lt < 1.4 ? 1 : 0, run: true, puff, eyes: hit ? 'dot' : 'normal', brows: hit ? 1 : lt > 2.5 ? -0.6 : 0,
        ears: lt > 2.4 ? 1 : 0, bark: lt > 2.5, mouth: lt < 1.4 ? 'tongue' : 'w', pitch: lt > 1.4 && lt < 1.8 ? -0.1 : 0 });
      const r = rats[0], rx = faceX - 0.25;
      if (lt < 1.0) { r.root.position.set(lerp(1.9, 0.0, lt), 0, 0.2); r.root.rotation.y = -Math.PI / 2; r.update(gt, { run: true }); }
      else if (lt < 1.4) { r.root.position.set(0, 0, 0.2); r.root.rotation.y = lerp(-Math.PI / 2, Math.PI / 2, smooth((lt - 1) / 0.4)); r.update(gt, {}); }
      else if (lt < 1.8) { const u = (lt - 1.4) / 0.4; r.root.position.set(lerp(0, rx, u), lerp(0, 0.75, u) + 0.45 * Math.sin(Math.PI * u), 0.2); r.root.rotation.set(-0.5 * u, Math.PI / 2, 0); r.update(gt, { run: true }); }
      else if (lt < 2.4) { const u = (lt - 1.8) / 0.6; r.root.position.set(lerp(rx, -0.7, u), 0.75 * (1 - u) + 0.7 * Math.sin(Math.PI * u), 0.2); r.root.rotation.set(0, Math.PI / 2, u * Math.PI * 2); r.update(gt, {}); }
      else { r.root.position.set(-0.7 - (lt - 2.4) * 4, 0, 0.2); r.root.rotation.set(0, -Math.PI / 2, 0); r.update(gt, { run: true }); }
      const pan = smooth(lt / 3.0);
      camPos = [lerp(-0.2, -0.9, pan), 1.4, 9.0]; camTgt = [lerp(2.2, 1.5, pan), 2.4, 0]; camera.fov = 40;
      L(() => { if (lt > 1.35 && lt < 1.9) { const [x, y] = proj(r.root, [0, 0.6, 0]); pop('吱！', x - 40, y - 30, 56, PINK, lt - 1.35); } });
      L(() => { const [x, y] = proj(sch.beard, [0, -0.1, 0.3]); poof(x, y, lt - 1.8); if (lt > 1.8 && lt < 2.6) pop('噗！', x + 70, y - 110, 70, ORANGE, lt - 1.8); });
      L(() => { if (lt > 2.5) { const [x, y] = proj(sch.headPivot, [0, 1.2, 0.3]); bubble('汪！', x, y, lt - 2.5, 44, GREY); } });
      break;
    }
    // ======================= 第1章 它从哪里来
    case 'germany': {
      villageBg();
      const k = smooth((lt - 0.7) / 3.4);
      sch.root.position.set(lerp(-1.2, 1.2, k), 0, -0.2); sch.root.rotation.y = Math.PI / 2 - 0.5;
      sch.update(gt, { dropY: lt < 0.7 ? drop(lt) : 0, walk: lt > 0.7 && k < 0.99 ? 1 : 0, yaw: -0.5, look: -0.6, mouth: 'tongue', wag: 14, ears: 0.3 });
      camPos = [1.2, 2.6, 14]; camTgt = [0.2, 1.6, -3]; camera.fov = 44;
      L(() => pill('⏪ 先从头说起', 540, 150, 38, 'rgba(66,38,63,0.8)', '#fff', lt < 1.6 ? lt : -1));
      L(() => pill('德国 Germany', 760, 600, 44, '#2a2a36', '#ffd34d', lt - 1.2));
      L(() => pill('巴伐利亚、符腾堡一带', PX, 1290, 38, SKY, '#fff', lt - 1.8));
      break;
    }
    case 'name': {
      villageBg();
      sch.root.position.set(0, 0, 0.8); sch.root.rotation.y = 0.15 * Math.sin(lt * 0.9);
      sch.update(gt, { dropY: drop(lt), tilt: 0.3 * Math.sin(lt * 1.6), yaw: 0.2 * Math.sin(lt * 1.1), mouth: 'w', look: Math.sin(lt * 1.3), brows: 0.5 * Math.sin(lt * 3), puff: lt > 2.2 ? 0.25 * Math.sin((lt - 2.2) * 6) ** 2 : 0 });
      camPos = [0, 2.3, 9.6]; camTgt = [0, 1.5, 0];
      L(() => {
        const k = smooth((lt - 1.9) / 0.5), y = 690;
        if (k < 1) {
          pill('Schnauze', lerp(470, 540, k), y, 62, ORANGE, '#fff', lt - 0.3);
          if (lt > 0.9 && k < 0.2) pill('口鼻 · 嘴巴', 470, y + 110, 42, '#fff', INK, lt - 0.9);
          pill('+ er', lerp(800, 700, k), y, 56, MINT, '#fff', lt - 1.3);
        } else {
          pill('Schnauzer = 大胡子嘴', 540, y, 60, PINK, '#fff', lt - 2.4);
          pill('德语里 Schnauzbart 就是“小胡子”', 540, y + 115, 32, 'rgba(66,38,63,0.8)', '#fff', lt - 2.8);
        }
      });
      L(() => { if (lt > 2.4) { const [x, y] = proj(sch.beard, [0, -0.15, 0.3]); ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(x, y, 120, 80, 0, 0, 7); ctx.stroke(); } });
      break;
    }
    case 'pinscher': { // 狗展领奖台: 刚毛平斯犬 → 雪纳瑞
      purpleStage(); stage.visible = false; podium.visible = true; confetti.visible = lt > 1.0; ground.visible = true; ground.material.color.set('#c7b2f0');
      rosette.position.set(0.4, 0.75, 0.68); rosette.rotation.z = 0.15 * Math.sin(lt * 3);
      sch.root.position.set(0, 1.0, 0); sch.root.rotation.y = 0.5 + 0.1 * Math.sin(lt);
      sch.update(gt, { dropY: drop(lt), mouth: 'tongue', eyes: lt > 1.0 ? 'happy' : 'normal', pitch: -0.1, wag: 16, hop: lt > 3.4 ? 0.2 : 0 });
      schBS.root.position.set(-1.6, 0.65, 0); schBS.root.scale.setScalar(0.68); schBS.root.rotation.y = 0.3; schBS.update(gt + 1, { dropY: drop(lt - 0.2), mouth: 'w', yaw: 0.4 });
      schB.root.position.set(1.6, 0.45, 0); schB.root.scale.setScalar(0.68); schB.root.rotation.y = -0.3; schB.update(gt + 2, { dropY: drop(lt - 0.35), mouth: 'w', yaw: -0.4 });
      camPos = [0, 2.8, 13.5]; camTgt = [0, 2.6, 0]; camera.fov = 40;
      L(() => { pill('刚毛平斯犬', 600, 720, 54, GREY, '#fff', lt - 0.5); strike(600, 720, 340, lt - 1.6); });
      L(() => pill('雪纳瑞 Schnauzer', 600, 850, 60, PINK, '#fff', lt - 2.0));
      L(() => pill('和德国平斯犬是亲戚：一个刚毛，一个短毛', PX - 40, 1290, 30, LAV, '#fff', lt - 2.8));
      break;
    }
    case 'sizes': {    // 三个品种: 迷你 / 标准 / 巨型
      villageBg(); cart.root.position.set(-6, 0, -4);
      const set = (d, x, s, ry, delay, ph) => { d.root.position.set(x, 0, 0.3); d.root.scale.setScalar(s); d.root.rotation.y = ry; d.update(gt + ph, { dropY: drop(lt - delay), mouth: 'tongue', yaw: -0.3 * ry + 0.2 * Math.sin(lt + ph), wag: 12, ears: 0.2 }); };
      set(schBS, -2.0, 0.7, 0.45, 0.2, 0); set(sch, -0.15, 1.0, 0.3, 0.9, 1); set(schB, 2.1, 1.38, -0.35, 1.6, 2);
      camPos = [0.2, 2.8, 16]; camTgt = [0.2, 2.3, 0]; camera.fov = 40;
      [[schBS, '迷你', '约30-36cm', LAV, 0.4], [sch, '标准', '约44-50cm', ORANGE, 1.1], [schB, '巨型', '约60-70cm', SKY, 1.8]].forEach(([d, a, b, c, t0]) => L(() => {
        const [x, y] = proj(d.root, [0, 2.6, 0]); pill(a, x, y - 70, 40, c, '#fff', lt - t0); pill(b, x, y - 6, 28, '#fff', INK, lt - t0 - 0.2);
      }));
      L(() => pill('标准型最早；巨型以前还会赶牛', PX, 1290, 34, MINT, '#fff', lt - 2.8));
      break;
    }
    // ======================= 第2章 大胡子的秘密
    case 'rats': {
      barnBg();
      const k = lt / dur;
      const dxp = lerp(3.2, -1.0, smooth(k));
      rats.forEach((r, j) => { const x = dxp - 2.1 - j * 0.7 - 0.25 * Math.sin(lt * 3 + j); r.root.position.set(x, 0, 0.5 + j * 0.5 + 0.15 * Math.sin(lt * 7 + j)); r.root.rotation.y = -Math.PI / 2 + 0.2 * Math.sin(lt * 9 + j); r.update(gt + j, { run: true }); });
      sch.root.position.set(dxp, 0, 0.6); sch.root.rotation.y = -Math.PI / 2 + 0.1 * Math.sin(lt * 4);
      const nip = lt % 1.0 < 0.3;
      sch.update(gt, { walk: 1, run: true, mouth: nip ? 'o' : 'tongue', pitch: nip ? 0.15 : -0.05, ears: 1, brows: -0.4, wag: 18 });
      camPos = [dxp - 2.4, 2.4, 11.5]; camTgt = [dxp - 1.1, 1.5, 0]; camera.fov = 40;
      L(() => { if (nip && lt > 0.6) { const [x, y] = proj(sch.headPivot, [0, 0.5, 1.2]); pop('啊呜', x - 60, y - 40, 48, ORANGE, lt % 1.0); } });
      L(() => pill('专业“捕鼠犬”', PX, 1290, 40, '#ffffff', INK, lt - 1.2));
      break;
    }
    case 'beard': {    // 老鼠扑上来 → 被胡子挡住 (镜头近, 动作连续)
      barnBg();
      sch.root.position.set(1.0, 0, 0.3); sch.root.rotation.y = -Math.PI / 2;
      const faceX = 1.0 - FACE_Z, hit = lt > 1.5 && lt < 2.2;
      sch.update(gt, { puff: bump(lt, 1.5, 1.9), eyes: hit ? 'dot' : lt > 2.6 ? 'happy' : 'normal', brows: hit ? 1 : -0.3, ears: 0.6, mouth: 'w', pitch: lt > 2.6 ? -0.15 : 0, shake: lt > 2.2 && lt < 2.7 ? 0.5 : 0 });
      const r = rats[0], rx = faceX - 0.25;
      if (lt < 0.9) { r.root.position.set(-1.4, 0, 0.3); r.root.rotation.y = Math.PI / 2; r.update(gt, {}); }
      else if (lt < 1.5) { const u = (lt - 0.9) / 0.6; r.root.position.set(lerp(-1.4, rx, u), lerp(0, 0.8, u) + 0.5 * Math.sin(Math.PI * u), 0.3); r.root.rotation.set(-0.4 * u, Math.PI / 2, 0); r.update(gt, { run: true }); }
      else if (lt < 2.2) { const u = (lt - 1.5) / 0.7; r.root.position.set(lerp(rx, -2.0, u), 0.8 * (1 - u) + 0.8 * Math.sin(Math.PI * u), 0.3); r.root.rotation.set(0, Math.PI / 2, u * Math.PI * 2); r.update(gt, {}); }
      else { r.root.position.set(-2.0 - (lt - 2.2) * 3, 0, 0.3); r.root.rotation.set(0, -Math.PI / 2, 0); r.update(gt, { run: true }); }
      camPos = [-2.6, 2.0, 8.6]; camTgt = [0.2, 1.4, 0]; camera.fov = 38;
      L(() => { const [x, y] = proj(sch.beard, [0, -0.1, 0.3]); poof(x, y, lt - 1.5); if (lt > 1.5 && lt < 2.4) pop('挡住！', x + 40, y - 140, 64, ORANGE, lt - 1.5); });
      L(() => { if (lt > 2.4) { const [x, y] = proj(sch.beard, [0, -0.2, 0.2]); pill('大胡子', x - 20, y + 110, 36, PINK, '#fff', lt - 2.4); } });
      L(() => { if (lt > 2.8) { const [x, y] = proj(sch.body, [0, 0.75, -0.3]); pill('硬刚毛', x, y - 70, 36, GREY, '#fff', lt - 2.8); } });
      break;
    }
    case 'wagon': {    // 跟马车赶集: 守着一车货, 猫来偷萝卜被吼走
      villageBg();
      cart.root.position.set(0.3, 0, -0.9); cart.root.rotation.y = 0.35;
      const notice = lt > 1.7, barking = lt > 2.2 && lt < 4.2;
      sch.root.scale.setScalar(0.72); sch.root.position.copy(cart.root.localToWorld(new THREE.Vector3(0.05, 0.99, -0.2))); sch.root.rotation.y = 0.35 + (notice ? 0.75 : 0.1 * Math.sin(lt));
      sch.update(gt, { sit: 1, ears: notice ? 1 : 0, brows: notice ? -1 : 0, bark: barking, eyes: lt > 4.2 ? 'happy' : 'normal', yaw: notice ? 0.3 : 0.25 * Math.sin(lt * 1.5), mouth: lt > 4.2 ? 'tongue' : 'w', wag: 10 });
      const cx = lt < 2.4 ? lerp(3.0, 1.75, smooth(lt / 2.2)) : 1.75 + (lt - 2.6) * 4 * (lt > 2.6 ? 1 : 0);
      cat.root.scale.setScalar(0.55); cat.root.position.set(cx, lt > 2.4 && lt < 2.8 ? 0.6 * Math.sin(Math.PI * (lt - 2.4) / 0.4) : 0, 1.0);
      cat.root.rotation.y = lt < 2.4 ? -Math.PI / 2 : Math.PI / 2;
      cat.update(gt, { walk: lt < 2.2 || lt > 2.6 ? 1 : 0, eyes: lt > 2.3 ? 'dot' : 'half', ears: lt > 2.3 ? 1 : 0.3, mouth: lt > 2.3 ? 'o' : 'w', yaw: lt > 2.6 ? -0.6 : 0 });
      camPos = [2.6, 2.6, 9.5]; camTgt = [1.1, 1.75, -0.6]; camera.fov = 40;
      L(() => { if (lt > 1.0 && lt < 2.3) { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('嘿嘿…', x, y, 40, LAV, lt - 1.0); } });
      L(() => { if (barking) { const [x, y] = proj(sch.headPivot, [0, 1.2, 0.3]); bubble('汪汪！', x, y, lt - 2.2, 44, GREY); } });
      L(() => pill('看家本能：有陌生人就叫', PX, 1290, 38, MINT, '#fff', lt - 3.0));
      break;
    }
    case 'coat': {     // 双层毛示意: 外层硬刚毛挡雨, 里层软绒毛保暖
      purpleStage();
      coatDia.visible = true; coatDia.position.set(0.6, 0.02, -0.3); coatDia.rotation.y = -0.25 + 0.12 * Math.sin(lt * 0.7);
      const a = 0.78 * back(clamp((lt - 0.2) / 0.5)) + 0.001; coatDia.scale.setScalar(a);
      guard.forEach((h, i) => { h.rotation.z = 0.06 * Math.sin(gt * 2 + i * 0.7); });
      under.forEach((u, i) => { u.scale.setScalar(1 + 0.06 * Math.sin(gt * 3 + i)); });
      drops.forEach((d, i) => {
        const u = (lt * 0.7 + i * 0.137) % 1, x0 = -1.35 + (i % 8) * 0.38;
        if (lt < 1.2) { d.visible = false; return; } d.visible = true;
        if (u < 0.55) d.position.set(x0, lerp(3.8, 1.72, u / 0.55), (i % 2 ? 0.2 : -0.2));
        else { const v = (u - 0.55) / 0.45; d.position.set(x0 + Math.sign(x0 + 0.01) * v * 2.4, 1.72 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 2)) - (v > 0.5 ? (v - 0.5) * 3 : 0), (i % 2 ? 0.2 : -0.2)); }
        d.material.opacity = u > 0.85 ? (1 - u) / 0.15 : 1;
      });
      sch.root.position.set(-1.6, 0, 0.9); sch.root.scale.setScalar(0.6); sch.root.rotation.y = 0.6;
      sch.update(gt, { dropY: drop(lt), mouth: 'tongue', yaw: 0.5, look: 1, eyes: lt > 3 ? 'happy' : 'normal', wag: 12 });
      camPos = [0, 2.9, 12.5]; camTgt = [0.1, 1.4, 0]; camera.fov = 40;
      L(() => { const [, y] = proj(coatDia, [0, 1.75, 0]); pill('外层：硬刚毛', 760, y - 50, 36, GREY, '#fff', lt - 0.8); });
      L(() => { const [, y] = proj(coatDia, [0, 0.2, 0.6]); pill('里层：软绒毛', 760, y + 70, 36, '#ffffff', INK, lt - 1.4); });
      [['防水、耐脏', SKY, '#fff'], ['掉毛很少', MINT, '#fff'], ['但不等于“不会过敏”', '#ffffff', INK]].forEach(([s_, bg, fg], i) => L(() => pill(s_, PX, 300 + i * 100, 36, bg, fg, lt - 1.8 - i * 0.8)));
      break;
    }
    // ======================= 第3章 今天的雪纳瑞
    case 'mini': {     // 标准型缩小成迷你 + 四种毛色
      purpleStage(); stage.scale.set(1.25, 1, 1.25);
      const sh = smooth((lt - 1.1) / 0.5);
      sch.root.position.set(lerp(0, -0.65, smooth((lt - 1.8) / 0.6)), 0, 0.3); sch.root.scale.setScalar(lerp(1.0, 0.68, sh)); sch.root.rotation.y = 0.2;
      sch.update(gt, { dropY: drop(lt), mouth: 'tongue', eyes: lt > 1.1 && lt < 1.6 ? 'dot' : 'normal', brows: lt > 1.1 && lt < 1.8 ? 1 : 0, wag: 14 });
      [[schB, -1.95, 2.2], [schBS, 0.65, 2.45], [schW, 1.95, 2.7]].forEach(([d, x, t0], j) => {
        if (lt < t0) return; d.root.position.set(x, 0, 0.3); d.root.scale.setScalar(0.68); d.root.rotation.y = x < 0 ? 0.35 : -0.3;
        d.update(gt + j, { dropY: drop(lt - t0), mouth: j === 2 ? 'tongue' : 'w', wag: 12, yaw: 0.2 * Math.sin(lt + j) });
      });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.5, 0]; camera.fov = 42;
      L(() => { const [x, y] = proj(sch.headPivot, [0, 0.5, 1.0]); poof(x, y, lt - 1.1); });
      L(() => pill('1888年：第一只有记录的迷你', PX, 330, 34, ORANGE, '#fff', lt - 2.0));
      L(() => pill('体型：约30-36厘米', PX, 430, 34, '#ffffff', INK, lt - 2.4));
      [[sch, '椒盐'], [schB, '纯黑'], [schBS, '黑银'], [schW, '白色*']].forEach(([d, s_], j) => L(() => { if (lt < 2.4 + j * 0.2) return; const [x, y] = proj(d.root, [0, 0, 1.1]); pill(s_, x, y + 50, 32, '#ffffff', INK, lt - 2.4 - j * 0.2); }));
      L(() => { if (lt > 3.2) txt('*白色只有部分犬协认可', 540, 1450, 26, '#fff', INK, 6); });
      break;
    }
    case 'alert': {    // 门铃一响就冲过去叫
      table.visible = false;
      ownerSit({ cover: lt > 2.2 && lt < 3.6, shock: lt > 2.0 && lt < 2.4, happy: lt > 3.6, headYaw: 0.5, look: 1, headPitch: 0.1 });
      catOnArm({ eyes: lt > 2.0 ? 'dot' : 'half', mouth: 'w', ears: lt > 2.0 ? 1 : 0, yaw: 0.6 });
      const run = smooth((lt - 0.9) / 1.1);
      sch.root.position.set(lerp(0.0, 2.95, run), 0, lerp(0.6, -2.0, run));
      sch.root.rotation.y = lt < 0.9 ? 0.2 : lerp(0.2 + Math.PI * 0.75, Math.PI, smooth((lt - 1.6) / 0.4));
      sch.update(gt, { walk: lt > 0.9 && run < 0.98 ? 1 : 0, run: true, ears: lt > 0.6 ? 1 : 0, brows: lt > 0.6 ? -0.8 : 0, bark: lt > 2.0, eyes: lt > 0.6 && lt < 1.0 ? 'dot' : 'normal', tilt: lt > 0.6 && lt < 0.9 ? 0.3 : 0, wag: 10 });
      camPos = [0.4, 3.0, 13]; camTgt = [0.4, 1.5, -1.3]; camera.fov = 48;
      L(() => { if (lt > 0.4 && lt < 2.2) { const k = lt - 0.4, s_ = 1 + 0.08 * Math.sin(k * 30); pop('叮咚！', 880, 900, 64 * s_, LAV, k); } });
      L(() => { if (lt > 2.0) { const [x, y] = proj(sch.headPivot, [0, 1.3, 0]); bubble('汪汪汪！', x - 60, y, lt - 2.0, 42, GREY); } });
      L(() => pill('《狗的智商》排名第12（迷你雪纳瑞）', PX, 1290, 32, LAV, '#fff', lt - 0.8));
      break;
    }
    case 'groom': {    // 吃饭: 胡子沾满饭粒, 她拿毛巾擦
      bowl.visible = true; bowl.position.set(-0.4, 0, 0.9);
      const eat = lt < 1.5;
      sch.root.position.set(-0.4, 0, -0.75); sch.root.rotation.y = 0.12;
      sch.update(gt, { pitch: eat ? 0.55 + 0.12 * Math.sin(lt * 14) : 0, food: lt > 1.4 && lt < 3.3, eyes: lt > 3.3 ? 'happy' : eat ? 'happy' : 'normal', mouth: lt > 3.3 ? 'tongue' : 'w', brows: lt > 1.5 && lt < 2.4 ? 0.8 : 0, look: lt > 2.2 ? 1 : 0, wag: 12 });
      owner.root.position.set(1.25, 0, -0.1); owner.root.rotation.y = -Math.PI / 2 + 0.35; towel.visible = lt > 2.0;
      owner.update(gt, { kneel: true, wipe: lt > 2.3 && lt < 3.4, happy: lt > 3.4 || lt < 1.5, shock: lt > 1.6 && lt < 2.2, look: -1, headYaw: 0.15, lean: 0.25 });
      catOnArm({ eyes: 'half', mouth: 'w', yaw: 0.6 });
      camPos = [0.3, 2.4, 9.6]; camTgt = [0.1, 1.1, -0.3]; camera.fov = 38;
      L(() => { if (lt > 1.5 && lt < 3.0) { const [x, y] = proj(sch.beard, [0, -0.2, 0.3]); pop('满脸饭粒！', x - 30, y + 150, 50, ORANGE, lt - 1.5); } });
      L(() => { if (lt > 2.4 && lt < 3.4) { const [x, y] = proj(sch.beard, [0, 0, 0.4]); pop('擦擦～', x + 140, y - 160, 44, PINK, lt - 2.4); } });
      L(() => pill('定期修剪：约1-2个月一次', PX, 300, 34, MINT, '#fff', lt - 2.8));
      break;
    }
    case 'care': {     // 想要鸡腿 → 不行哦 → 换成胡萝卜条
      owner.root.position.set(0.95, 0, 0.3); owner.root.rotation.y = -Math.PI / 2 + 0.45;
      const give = smooth((lt - 2.5) / 0.6); treat.visible = lt > 2.3 && lt < 3.4;
      owner.update(gt, { no: lt > 0.9 && lt < 2.1, talk: lt > 0.9 && lt < 2.1, happy: lt > 2.3, give: lt > 2.3 ? give : null, look: -1, headPitch: 0.2, headYaw: 0.25 });
      const happy = lt > 3.2;
      sch.root.position.set(-1.1, 0, 0.35); sch.root.rotation.y = Math.PI / 2 - 0.25;
      sch.update(gt, { sit: happy ? 0 : 1, eyes: happy ? 'happy' : 'sad', brows: happy ? 0.4 : 1, pitch: happy ? -0.1 : -0.3, look: 0.6, lookY: -1, mouth: happy ? 'tongue' : 'w', hop: happy ? 0.3 : 0, wag: happy ? 22 : 4, ears: happy ? 0.4 : -0.5 });
      if (happy) hearts.forEach((h, i) => { if (i > 6) return; h.visible = true; const u = ((lt - 3.2) * 0.6 + i / 7) % 1; h.position.set(-1.1 + Math.sin(i * 2.1) * 0.8, 1.8 + u * 1.6, 0.2); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      catOnArm({ eyes: 'half', mouth: 'w', yaw: 0.6 });
      camPos = [-0.5, 3.2, 12.5]; camTgt = [-0.3, 2.3, -0.4]; camera.fov = 40;
      L(() => { if (lt < 2.2) { const [x, y] = proj(drum, [0, 0.2, 0]); pop('香！', x, y - 40, 44, ORANGE, lt - 0.2); } });
      L(() => { const [x, y] = proj(owner.headG, [0, 1.15, 0]); bubble('不行哦～', x, y, lt - 0.9, 40, PINK, 1.3); });
      L(() => { if (lt > 2.6) { const [x, y] = proj(owner.headG, [0, 1.15, 0]); bubble('吃这个！', x, y, lt - 2.6, 40, MINT); } });
      [['易发：胰腺炎', '#ffffff', INK], ['血脂也容易偏高', '#ffffff', INK], ['少油少脂，不喂剩菜', PINK, '#fff'], ['寿命：约12-15年', MINT, '#fff']]
        .forEach(([s_, bg, fg], i) => L(() => pill(s_, PX, 280 + i * 88, 34, bg, fg, lt - 0.5 - i * 0.7)));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      owner.root.position.set(0, 0, -0.2); owner.update(gt, { hug: true, happy: true, headPitch: 0.15, headTilt: 0.12 * Math.sin(lt * 1.5) });
      sch.root.scale.setScalar(0.55); sch.root.position.set(0, 0.95, 0.62); sch.root.rotation.y = 0.35 * Math.sin(lt * 1.2);
      sch.update(gt, { eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), mouth: 'tongue', wag: 22, puff: 0.15 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.6 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 9.2]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  if (name !== 'mini') stage.scale.set(1, 1, 1);
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 叫声 / 撞胡子时轻轻震一下
  const calmCam = name === 'cold';
  const push = 1 - 0.06 * (lt / dur) - (calmCam ? 0 : 0.14 * (1 - back(lt / 0.45)));
  const sh = (name === 'cold' || name === 'beard') ? 0.05 * bump(lt, name === 'cold' ? 1.8 : 1.5, name === 'cold' ? 2.0 : 1.7) : (name === 'alert' && lt > 2.0 ? 0.015 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.18 * dir.length() / 10 * (calmCam ? 0.5 : 1);
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  for (const p of [sparkRoom, petals, stars, confetti]) p.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'cold') {   // 标题卡压在钩子画面上
    const a = back((lt - 0.25) / 0.5);
    if (lt > 0.25) {
      ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
      txt('雪纳瑞为什么', 0, -58, 78, INK); txt('长着大胡子？', 0, 52, 88, GREY); ctx.restore();
    }
    if (lt > 0.7) txt('它又是从哪里来的？', 540, 750, 70 * back((lt - 0.7) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('大胡子不是装饰', 540, 300, 66, '#ffffff', '#c23f74', 12);
    txt('是它祖传的工作服', 540, 400, 72, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('你家雪纳瑞是哪个尺寸？', 540, 1500, 54, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1600, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(i, lt);
  drawChapter(name, lt);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
