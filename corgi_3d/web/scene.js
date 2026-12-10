// 《柯基的腿为什么这么短？》 3D 科普长版: 起源 → 短腿的秘密 → 思想实验(腿每分钟长一倍) → 今天的柯基 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeOwner, makeCorgi, makeCow, makeFairy, makeSheep } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '柯');

// ------------------------------------------------------------------ 时间线 (分镜见 SCRIPT.md)
// [时长, 名字, 字幕, 英文]   字幕里的 '|' = 本段中途换一句
const SCENES = [
  [3.0, 'cold', '', ''],
  // 第1章 它从哪里来
  [4.5, 'wales', '柯基的老家在英国西部的威尔士\n是农民养来看家、放牛的狗', 'Corgis come from Wales, in the west of Britain — farm dogs that guarded the farm and herded cattle.'],
  [4.0, 'name', '名字就是威尔士语\ncor 是“矮”，ci 是“狗”', 'The name is Welsh: “cor” means dwarf, “ci” means dog.'],
  [4.5, 'fairy', '威尔士传说：柯基是小精灵的坐骑\n肩上那片毛色，叫“精灵马鞍”', 'Welsh legend says fairies rode corgis. The marking on the shoulders is the “fairy saddle”.'],
  [5.0, 'lineage', '柯基有两支：卡迪根更古老\n彭布罗克传说和1107年来的织布工有关', 'Two lines: the Cardigan is older; legend links the Pembroke to Flemish weavers who settled in 1107.'],
  // 第2章 短腿的秘密
  [4.5, 'job', '它的工作是赶牛\n绕到牛后面，轻咬牛的脚后跟', 'Its job was driving cattle: get behind them and nip at their heels.'],
  [4.5, 'dodge', '牛被咬了会往后踢\n柯基个子矮，正好踢空', 'A nipped cow kicks back — but a corgi is low enough that the hoof flies over.'],
  [5.0, 'gene', '矮个子来自基因：多了一段FGF4\n腿上的长骨长得短，身体照常长', 'It’s genetic: an extra copy of the FGF4 gene makes the leg bones short while the body grows normally.'],
  // 第3章 思想实验
  [3.6, 'm0', '如果给它一双长腿呢？\n思想实验：腿每分钟长一倍', 'What if it had long legs? A thought experiment: the legs double every minute.'],
  [2.6, 'm1', '第1分钟：腿长20厘米\n终于自己跳上沙发了！', 'Minute 1: 20 cm legs. Finally up on the sofa!'],
  [2.6, 'm3', '第3分钟：腿长80厘米\n餐桌上的鸡腿危险了', 'Minute 3: 80 cm legs. The drumstick on the table is in danger.'],
  [3.0, 'kick', '第4分钟：腿长1.6米\n回去放牛？牛一脚就踢中', 'Minute 4: 1.6 m legs. Back to herding? The cow’s kick lands every time.'],
  [2.8, 'm10', '第10分钟：腿长约100米\n比30层楼还高', 'Minute 10: About 100 m legs. Taller than a 30-storey building.'],
  [2.6, 'm17', '第17分钟：腿长约13公里\n比民航飞机飞得还高', 'Minute 17: About 13 km legs. Higher than airliners fly.'],
  [4.0, 'm20', '第20分钟：腿长约105公里\n脑袋伸进了太空！|它什么都够得着了……\n可是，她在哪？', 'Minute 20: About 105 km legs. Its head is in space!|It can reach anything now… but where is she?'],
  [5.0, 'back', '还是小短腿最好\n够不着的地方，她会弯下腰', 'Short legs are best. Whatever it can’t reach, she’ll bend down for.'],
  // 第4章 今天的柯基
  [5.5, 'breeds', '柯基其实是两个品种\n1934年在英国正式分开', 'Corgis are actually two breeds, officially separated in Britain in 1934.'],
  [5.0, 'royal', '1933年，柯基住进了英国王室\n伊丽莎白二世一生养过30多只', 'In 1933 a corgi joined the British royal family. Queen Elizabeth II owned more than 30 in her life.'],
  [4.6, 'smart', '柯基很聪明，学东西快\n放牛本能还在：爱追人脚后跟', 'Corgis are smart and learn fast — and the herding instinct means they love chasing heels.'],
  [4.2, 'shed', '双层毛，是掉毛大户\n一年两次大换毛', 'A double coat makes them heavy shedders, with two big seasonal sheds a year.'],
  [5.4, 'care', '养柯基最要紧的是护腰\n少跳高、控体重，上沙发用坡道', 'Protect its back: fewer big jumps, a healthy weight, and a ramp up to the sofa.'],
  [4.0, 'end', '', ''],
];
const TURN = 1.9;   // m20 里情绪转折的时刻
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const CHAPTER = { wales: '第1章 · 它从哪里来', job: '第2章 · 短腿的秘密', m0: '第3章 · 思想实验', breeds: '第4章 · 今天的柯基' };
// 思想实验段: [腿长cm, 第几分钟, 新技能, 离她]
const LEG = { m0: [10, 0, '钻床底', '50厘米'], m1: [20, 1, '上沙发', '0 贴贴'], m3: [80, 3, '偷看餐桌', '1米'], kick: [160, 4, '跨栏', '牧场里'],
  m10: [10240, 10, '跨过马路', '100米'], m17: [1310720, 17, '和飞机打招呼', '13公里'], m20: [10485760, 20, '太空柯基', '105公里'], back: [10, 0, '小短腿', '0 在怀里'] };
// 科普段: 知识点 (左侧 HUD 计数)
const KNOW = { wales: ['老家: 英国·威尔士', '身份: 农家牧牛犬'], name: ['Corgi = cor + ci', '意思: 矮狗'], fairy: ['传说: 精灵的坐骑', '肩上: 精灵马鞍'],
  lineage: ['卡迪根: 更古老', '彭布罗克: 1107传说'], job: ['工作: 赶牛', '方法: 咬脚后跟'], dodge: ['肩高: 约25-30cm', '牛蹄: 踢不着'],
  gene: ['基因: FGF4', '软骨发育不良型'], breeds: ['1934年', '分成两个品种'], royal: ['1933年进王室', '女王养过30多只'],
  smart: ['智商: 第11名', '本能: 追脚后跟'], shed: ['双层毛', '一年两次换毛'], care: ['重点: 护腰', '寿命: 约12-15年'] };
const KNOW_N = Object.keys(KNOW);
const DANMAKU = ['太空柯基！', '哈哈哈哈哈', '这腿借我', '腿精柯基', '鸡腿保不住了', '笑死', '宇航柯基',
  'awsl', '短腿才是本体', '我家柯基也这样', '耳朵好大', '屁屁好圆', '+1', '飞机：？？？', '主人在哪', '快回家'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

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

// ------------------------------------------------------------------ 卧室: 沙发 + 餐桌 + 吊灯
const room = new THREE.Group(); scene.add(room);
let ceiling, lamp, drum;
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
  const rightW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 2.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.0); room.add(sr);
  for (const x of [-3.15, -0.05]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.3, -0.9]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -2.8); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -2.8); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(-0.6, 0.015, 0.6); room.add(rug);
  // 餐桌 + 盘子 + 鸡腿
  const top = box(1.8, 0.12, 1.1, '#f6d7a8', 0.04); top.position.set(2.0, 1.2, 0.0); room.add(top);
  for (const [x, z] of [[1.25, -0.42], [2.75, -0.42], [1.25, 0.42], [2.75, 0.42]]) { const l = box(0.1, 1.15, 0.1, '#c58a5a', 0.03); l.position.set(x, 0.58, z); room.add(l); }
  const cloth = box(1.0, 0.02, 1.12, '#ffffff', 0.01); cloth.position.set(2.0, 1.27, 0); room.add(cloth);
  const plate = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.06, 32), std('#a9d4ff')); plate.position.set(1.8, 1.3, 0.15); room.add(plate);
  drum = new THREE.Group(); drum.position.set(1.8, 1.42, 0.15); room.add(drum);
  { const m = mesh(new THREE.SphereGeometry(0.16, 16, 12), std('#d98a3e', { roughness: 0.5 })); m.scale.set(1.3, 0.85, 0.85); drum.add(m);
    const b = box(0.24, 0.06, 0.06, '#fff4e0', 0.02); b.position.x = 0.3; drum.add(b);
    for (const dy of [-0.04, 0.04]) { const k = mesh(new THREE.SphereGeometry(0.05, 8, 6), std('#fff4e0')); k.position.set(0.42, dy, 0); drum.add(k); } }
  const cup = mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 16), std('#ffd34d')); cup.position.set(2.4, 1.37, -0.2); room.add(cup);
  // 天花板 + 吊灯 (第5分钟才出现)
  ceiling = mesh(new THREE.PlaneGeometry(16, 12), std('#fbe3ef'), false, true); ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, 4.7, 2); room.add(ceiling);
  lamp = new THREE.Group(); lamp.position.set(-0.8, 4.7, 0.2); room.add(lamp);
  { const c = box(0.04, 0.6, 0.04, '#ffffff', 0.01); c.position.y = -0.3; lamp.add(c);
    const s = mesh(new THREE.ConeGeometry(0.4, 0.35, 6, 1, true), std('#ffd34d', { side: THREE.DoubleSide })); s.position.y = -0.7; lamp.add(s);
    const bulb = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff7c0' })); bulb.position.y = -0.82; lamp.add(bulb); }
}

// ------------------------------------------------------------------ 户外: 马卡龙小城 + 草地 + 云
const town = new THREE.Group(); scene.add(town);
const field = new THREE.Group(); scene.add(field);
const ground = mesh(new THREE.PlaneGeometry(400, 400), std('#86d07a'), false, true); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const winTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,170,235,0.9)'; for (let y = 8; y < h; y += 22) for (let x = 8; x < w; x += 22) g.fillRect(x, y, 12, 14); });
winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
const cars = [];
{
  const road = mesh(new THREE.PlaneGeometry(3.2, 400), std('#8f84b8'), false, true); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; town.add(road);
  for (let z = -120; z < 40; z += 2.4) { const d = box(0.16, 0.02, 1.0, '#ffffff', 0.005); d.position.set(0, 0.02, z); town.add(d); }
  const r = rng(77), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#f7a27c'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = 10 - Math.floor(i / 2) * 3.6 - r() * 0.8, x = side * (3.4 + r() * 2.5 + (i > 20 ? r() * 8 : 0));
    const hgt = 2 + r() * 3.4, w = 1.6 + r() * 0.8;
    const t = winTex.clone(); t.needsUpdate = true; t.repeat.set(w / 0.8, hgt / 1.4);
    const b = mesh(rbox(w, hgt, w, 0.08), std(cols[i % 6])); b.position.set(x, hgt / 2, z); town.add(b);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.84, hgt * 0.86), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.85 })); f.position.set(x - side * (w / 2 + 0.01), hgt / 2, z); f.rotation.y = -side * Math.PI / 2; if (s > 0) town.add(f); }
    const roof = box(w + 0.15, 0.18, w + 0.15, '#ffffff', 0.05); roof.position.set(x, hgt + 0.05, z); town.add(roof);
  }
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(), col = ['#ff6f91', '#ffd34d', '#5fb6ff', '#7ed67e', '#b28cff', '#ff9b5e'][i];
    const b1 = box(0.6, 0.3, 1.1, col, 0.08); b1.position.y = 0.25; c.add(b1);
    const b2 = box(0.5, 0.25, 0.6, '#ffffff', 0.06); b2.position.y = 0.5; c.add(b2);
    for (const [x, z] of [[-0.3, 0.35], [0.3, 0.35], [-0.3, -0.35], [0.3, -0.35]]) { const w_ = box(0.1, 0.2, 0.2, '#42263f', 0.04); w_.position.set(x, 0.1, z); c.add(w_); }
    town.add(c); cars.push(c);
  }
}
function makeCloud(seed, s = 1) {
  const g = new THREE.Group(), r = rng(seed), m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 6; i++) { const c = mesh(rbox(1, 1, 1, 0.3, 4), m, false, false); const k = (0.8 + r() * 0.9) * s; c.scale.set(k * 1.3, k, k); c.position.set((r() - 0.5) * 3 * s, r() * 0.5 * s, (r() - 0.5) * 1.2 * s); g.add(c); }
  return g;
}
const clouds = []; for (let i = 0; i < 6; i++) { const c = makeCloud(30 + i, 1.4); scene.add(c); clouds.push(c); }
const cloudSea = new THREE.Group(); scene.add(cloudSea);
{ const r = rng(55); for (let i = 0; i < 70; i++) { const c = makeCloud(100 + i, 2.2 + r() * 1.5); c.position.set((r() - 0.5) * 80, -1.2 - r() * 1.2, -r() * 70 + 12); cloudSea.add(c); } }
const trees = [];
{
  const r = rng(12);
  for (let i = 0; i < 14; i++) {
    const t = new THREE.Group(), tr = box(0.3, 1.0, 0.3, '#a8754e', 0.05); tr.position.y = 0.5; t.add(tr);
    const cp = box(1.2, 1.1, 1.2, ['#5aae73', '#73c47a', '#4f9f6a'][i % 3], 0.2); cp.position.y = 1.4; t.add(cp);
    const x = (i % 2 ? 1 : -1) * (5 + r() * 10), z = -4 - r() * 30; t.position.set(x, 0, z); field.add(t); trees.push(t);
  }
  for (let i = 0; i < 3; i++) { const h = mesh(new THREE.SphereGeometry(30, 32, 16), std(['#9bd98a', '#7fca7c', '#a6dd96'][i]), false, true); h.scale.set(1.6, 0.35, 1); h.position.set(-50 + i * 50, -4, -90); field.add(h); }
  for (let i = 0; i < 10; i++) { const f = box(0.1, 0.7, 0.1, '#ffffff', 0.02); f.position.set(-8 + i * 1.8, 0.35, -6); field.add(f); }
  const rail = box(16.5, 0.1, 0.08, '#ffffff', 0.02); rail.position.set(0.1, 0.55, -6); field.add(rail);
  const fl = new THREE.Group(); field.add(fl);
  for (let i = 0; i < 40; i++) { const f = box(0.12, 0.12, 0.12, ['#ff8fb0', '#ffe066', '#ffffff', '#b28cff'][i % 4], 0.04); f.position.set((r() - 0.5) * 16, 0.08, (r() - 0.5) * 8); fl.add(f); }
}
// 飞机
const plane = new THREE.Group(); scene.add(plane);
{
  const fus = box(0.7, 0.7, 4.2, '#ffffff', 0.3); plane.add(fus);
  const nose = mesh(new THREE.SphereGeometry(0.35, 16, 12), std('#ffffff')); nose.scale.z = 1.4; nose.position.z = 2.1; plane.add(nose);
  const stripe = box(0.72, 0.12, 4.0, '#ff7aa6', 0.04); stripe.position.y = -0.05; plane.add(stripe);
  const wing = box(5.2, 0.1, 1.0, '#e8eefc', 0.05); wing.position.set(0, -0.1, 0.1); plane.add(wing);
  const tw = box(1.8, 0.08, 0.6, '#e8eefc', 0.03); tw.position.set(0, 0.05, -1.9); plane.add(tw);
  const fin = box(0.08, 0.9, 0.7, '#ff7aa6', 0.03); fin.position.set(0, 0.6, -1.9); plane.add(fin);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const w_ = box(0.02, 0.12, 0.12, '#5f8fd8', 0.02); w_.position.set(s * 0.36, 0.15, 1.3 - i * 0.4); plane.add(w_); }
  for (const s of [-1, 1]) { const tr = mesh(new THREE.CylinderGeometry(0.06, 0.02, 14, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); tr.rotation.x = Math.PI / 2; tr.position.set(s * 1.6, -0.1, -8.5); plane.add(tr); }
}
// 太空: 地球 + 大气光晕 + 卫星
const space = new THREE.Group(); scene.add(space);
let satellite;
{
  const earthTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#3f8fe0'; g.fillRect(0, 0, w, h);
    const r = rng(8);
    for (let i = 0; i < 16; i++) { g.fillStyle = ['#6cc46f', '#8fd27a', '#e8d38a'][i % 3]; const x = r() * w, y = 80 + r() * (h - 160);
      g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, rr = 30 + r() * 70; g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); } g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 6 + r() * 10, 0, 0, 7); g.fill(); }
  });
  const earth = mesh(new THREE.SphereGeometry(40, 64, 48), std('#ffffff', { map: earthTex, roughness: 0.9 }), false, false); earth.name = 'earth'; space.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(41.6, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(0.45,0.75,1.0)*f*1.6, f); }`,
  })); space.add(atm);
  satellite = new THREE.Group(); space.add(satellite);
  const sb = box(0.5, 0.5, 0.7, '#f6cf78', 0.05); satellite.add(sb);
  for (const s of [-1, 1]) { const p = box(1.4, 0.04, 0.5, '#5f7fe0', 0.02); p.position.x = s * 1.0; satellite.add(p); }
  const dish = mesh(new THREE.ConeGeometry(0.25, 0.2, 16, 1, true), std('#ffffff', { side: THREE.DoubleSide })); dish.position.y = 0.4; satellite.add(dish);
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// DNA 双螺旋 (科普段)
const dna = new THREE.Group(); scene.add(dna);
{
  const a = std('#ff7aa6'), b = std('#5fb6ff'), rung = std('#fff4fa');
  for (let i = 0; i < 22; i++) {
    const g = new THREE.Group(); g.position.y = i * 0.16; g.rotation.y = i * 0.45; dna.add(g);
    const s1 = mesh(new THREE.SphereGeometry(0.09, 12, 8), a); s1.position.x = -0.38; g.add(s1);
    const s2 = mesh(new THREE.SphereGeometry(0.09, 12, 8), b); s2.position.x = 0.38; g.add(s2);
    const r_ = mesh(rbox(0.7, 0.04, 0.04, 0.015), i >= 9 && i <= 12 ? std('#ffd34d', { emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.6 }) : rung); g.add(r_);
  }
}

// ------------------------------------------------------------------ 威尔士农场: 石墙 + 白色小屋 + 红龙旗 + 绵羊 + 海和帆船
const wales = new THREE.Group(); scene.add(wales);
let flagGeo, smoke = [], boat;
const sheep = [makeSheep(), makeSheep(), makeSheep(), makeSheep()]; sheep.forEach(s => wales.add(s.root));
{
  const stone = std('#b8b2c4'), r = rng(31);
  for (const [z, x0, x1] of [[-5, -9, 9], [-11, -14, 6]]) for (let x = x0; x < x1; x += 0.62) { const s_ = box(0.6, 0.32 + r() * 0.12, 0.42, r() < 0.5 ? stone : '#a49db3', 0.08); s_.position.set(x, 0.18, z + (r() - 0.5) * 0.1); wales.add(s_); const s2 = box(0.5, 0.26, 0.38, '#c6c0d1', 0.07); s2.position.set(x + 0.3, 0.46, z); wales.add(s2); }
  // 小屋
  const house = new THREE.Group(); house.position.set(4.2, 0, -8); house.rotation.y = -0.5; wales.add(house);
  const hw = box(3.0, 1.8, 2.0, '#fff8ef', 0.06); hw.position.y = 0.9; house.add(hw);
  const roof = mesh(new THREE.ConeGeometry(2.1, 1.1, 4), std('#6f6a8c')); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.75); roof.position.y = 2.35; house.add(roof);
  const door = box(0.5, 0.9, 0.06, '#e8676f', 0.04); door.position.set(0, 0.45, 1.01); house.add(door);
  for (const x of [-0.9, 0.9]) { const w_ = box(0.5, 0.45, 0.06, '#8fc6f5', 0.03); w_.position.set(x, 1.1, 1.01); house.add(w_); }
  const ch = box(0.35, 0.8, 0.35, '#b8b2c4', 0.05); ch.position.set(0.8, 2.6, 0); house.add(ch);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.SphereGeometry(0.18, 10, 8), std('#ffffff', { transparent: true, opacity: 0.85 }), false, false); house.add(p); smoke.push(p); }
  smoke.origin = [0.8, 3.0, 0];
  // 红龙旗 (白上绿下 + 简化红龙)
  const flagTex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#2f9e55'; g.fillRect(0, h / 2, w, h / 2);
    g.fillStyle = '#d8283c'; g.beginPath();
    const P = [[60, 112], [78, 84], [70, 60], [96, 48], [120, 58], [134, 40], [150, 30], [168, 36], [178, 30], [174, 46], [160, 52], [150, 70], [176, 76], [200, 66], [214, 78], [196, 84], [176, 98], [152, 96], [140, 118], [128, 104], [112, 120], [104, 100], [84, 104], [74, 124]];
    P.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(96, 50); g.lineTo(84, 20); g.lineTo(110, 40); g.lineTo(118, 12); g.lineTo(128, 52); g.fill();   // 翅膀
  });
  const pole = box(0.08, 3.4, 0.08, '#ffffff', 0.02); pole.position.set(-3.2, 1.7, -6.2); wales.add(pole);
  flagGeo = new THREE.PlaneGeometry(1.6, 1.0, 16, 4); flagGeo.userData.base = flagGeo.attributes.position.array.slice();
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 })); flag.position.set(-2.4, 2.85, -6.2); flag.castShadow = true; wales.add(flag);
  // 海 + 帆船
  const sea = mesh(new THREE.PlaneGeometry(400, 60), std('#5fb2ec', { roughness: 0.3 }), false, true); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -60); wales.add(sea);
  boat = new THREE.Group(); wales.add(boat);
  const hull = box(3.2, 0.7, 1.1, '#c58a5a', 0.15); hull.position.y = 0.35; boat.add(hull);
  const mast = box(0.1, 2.8, 0.1, '#8a5a3a', 0.02); mast.position.y = 1.9; boat.add(mast);
  const sail = mesh(rbox(1.8, 2.0, 0.06, 0.03), std('#fffaf0')); sail.position.set(0.3, 2.1, 0); boat.add(sail);
  const st_ = box(1.8, 0.25, 0.07, '#e8676f', 0.02); st_.position.set(0.3, 2.3, 0); boat.add(st_);
}
function waveFlag(t) {
  const a = flagGeo.attributes.position, b = flagGeo.userData.base;
  for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.array[i * 3 + 2] = 0.12 * (x + 0.8) * Math.sin(t * 6 - x * 4); }
  a.needsUpdate = true; flagGeo.computeVertexNormals();
}
// ------------------------------------------------------------------ 王室: 红毯 + 皇冠
const royal = new THREE.Group(); scene.add(royal);
const crown = new THREE.Group(); royal.add(crown);
{
  const carpet = box(1.6, 0.04, 9, '#d8283c', 0.01); carpet.position.set(0, 0.02, -2); royal.add(carpet);
  for (const s_ of [-1, 1]) { const tr = box(0.12, 0.05, 9, '#f2c14e', 0.01); tr.position.set(s_ * 0.8, 0.03, -2); royal.add(tr); }
  for (const x of [-2.6, 2.6]) for (const z of [-3, -6]) { const c = mesh(new THREE.CylinderGeometry(0.3, 0.34, 3.6, 16), std('#fff8ef')); c.position.set(x, 1.8, z); royal.add(c); const cap = box(0.8, 0.2, 0.8, '#f2c14e', 0.04); cap.position.set(x, 3.7, z); royal.add(cap); }
  const gold = std('#f6c445', { metalness: 0.6, roughness: 0.3, emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.25 });
  const band = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 24, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, p = mesh(new THREE.ConeGeometry(0.11, 0.36, 4), gold); p.position.set(Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5); crown.add(p);
    const gem = mesh(new THREE.OctahedronGeometry(0.07), std(['#ff4d6d', '#5fb6ff', '#7ed67e'][k % 3], { emissive: new THREE.Color(['#ff4d6d', '#5fb6ff', '#7ed67e'][k % 3]), emissiveIntensity: 0.5 })); gem.position.set(Math.cos(a) * 0.52, 0.02, Math.sin(a) * 0.52); crown.add(gem); }
}
// ------------------------------------------------------------------ 沙发坡道 + 飞毛
const ramp = new THREE.Group(); room.add(ramp);
{ const r_ = box(0.8, 0.1, 1.7, '#f6d7a8', 0.04); ramp.add(r_); for (let k = 0; k < 6; k++) { const st = box(0.78, 0.04, 0.06, '#e3b77f', 0.01); st.position.set(0, 0.07, -0.7 + k * 0.28); ramp.add(st); }
  ramp.position.set(-0.9, 0.52, -1.25); ramp.rotation.x = 0.68; }
const furBits = []; { const m1 = std('#f3a45f'), m2 = std('#fff6ec'); for (let i = 0; i < 70; i++) { const b = mesh(rbox(0.07, 0.05, 0.07, 0.02), i % 2 ? m1 : m2, false, false); scene.add(b); furBits.push(b); } }

const corgi = makeCorgi(); scene.add(corgi.root);
const corgi2 = makeCorgi({ fur: '#97a1c2', furDk: '#5e6688', longTail: true, ear: 1.15 }); scene.add(corgi2.root);   // 卡迪根: 蓝陨石色 + 长尾巴
const fairy = makeFairy(); corgi.body.add(fairy.root); fairy.root.position.set(0, 0.74, -0.25); fairy.root.scale.setScalar(1.6);

const cat = makeCat(); scene.add(cat.root);
const owner = makeOwner(); scene.add(owner.root);
const cows = [makeCow(), makeCow()]; cows.forEach(c => scene.add(c.root));
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const stars = makeSparkles(260, [120, 60, 30], '#ffffff', 1.4, 19, 0.02); scene.add(stars);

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

function fmtLen(cm) {
  if (cm < 100) return [String(Math.round(cm)), 'cm'];
  if (cm < 100000) { const m = cm / 100; return [m < 10 ? m.toFixed(1) : String(Math.round(m)), 'm']; }
  return [String(Math.round(cm / 100000)), 'km'];
}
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
function drawHUD(i, lt) {
  const name = SCENES[i][1];
  if (LEG[name]) {   // 思想实验: 腿长
    const [cm, minute, skill, dist] = LEG[name];
    let prev = cm; for (let j = i - 1; j >= 0; j--) if (LEG[SCENES[j][1]]) { prev = LEG[SCENES[j][1]][0]; break; }
    if (name === 'back') prev = 10485760;
    const v = Math.exp(lerp(Math.log(prev), Math.log(cm), smooth(clamp(lt / 0.8))));
    const [num, unit] = fmtLen(v);
    const far = name === 'm20' && lt > TURN, home = name === 'back' || name === 'm1';
    hudBox('柯基腿长', 'C O R G I   L E G S', num, unit,
      name === 'back' ? ['时间: 回到现实', `状态: ${skill}`] : [`时间: 第${minute}分钟`, `新技能: ${skill}`],
      (x, y) => txt(`离她: ${dist}`, x, y, far ? 40 + 3 * Math.sin(lt * 10) : 34, home ? '#bdf7c6' : minute >= 10 ? '#ffb3cf' : '#fff', INK, 7, 'left'),
      name === 'back' ? '变回小短腿' : minute ? `×${2 ** minute}` : '×1 原装', name === 'back' ? MINT : '#e8587e', lt);
  } else if (KNOW[name]) {   // 科普: 知识点计数
    const n = KNOW_N.indexOf(name) + 1;
    hudBox('柯基知识点', 'C O R G I   F A C T S', String(n), `/ ${KNOW_N.length}`, KNOW[name], null, '+1 知识点', '#e8587e', lt);
  }
}
function drawChapter(name, lt) {
  const c = CHAPTER[name]; if (!c || lt > 2.0) return;
  const a = lt < 1.7 ? 1 : 1 - (lt - 1.7) / 0.3;
  ctx.globalAlpha = a; pill(c, 540, 250, 46, INK, '#ffe14a', lt - 0.1); ctx.globalAlpha = 1;
}
function drawCaption(sc, lt) {
  let [, name, cap, en] = sc; if (!cap) return;
  if (cap.includes('|')) { const k = name === 'm20' && lt > TURN ? 1 : 0; cap = cap.split('|')[k]; en = en.split('|')[k]; if (k) lt -= TURN; }
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {   // 高潮: 从第17分钟后半段涌上来, 到转折时散去
  const start = STARTS[IDX.m17] + 1.0, end = STARTS[IDX.m20] + TURN + 0.3;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 160, y = 760 + Math.floor(r() * 9) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens && t0 < end;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const grow = (lt, a, b) => lerp(a, b, back(clamp((lt - 0.15) / 0.6), 1.4));   // 腿“噌”地长出来
const SEAT = 1.05, OWN = [-2.1, -2.35];   // 沙发坐垫高度 / 主人坐的位置
const PX = 690;   // 科普标签列的中心 x (让开左侧 HUD)

function spaceShot(lt, gt) {   // 太空 (开场钩子 + 高潮共用)
  room.visible = false; space.visible = true; stars.visible = true; sparkRoom.visible = petals.visible = false;
  setSky('#070723', '#1b2d7a'); hemi.intensity = 1.2; hemi.color.set('#e6ecff'); hemi.groundColor.set('#304a9a'); sun.intensity = 3;
  space.position.set(0, -41.2, -6); space.getObjectByName('earth').rotation.y = gt * 0.05;
  satellite.position.set(lerp(14, -14, (gt % 8) / 8), 44 + 1.5 * Math.sin(lt), 2); satellite.rotation.set(lt * 0.6, lt * 0.9, 0.3);
  corgi.root.position.set(0, -60, 0);
  setSun(0, 0, 0, 10);
}

function setup(name, lt, dur, gt) {
  room.visible = true; ceiling.visible = lamp.visible = false; ramp.visible = false;
  for (const o of [town, field, wales, royal, ground, cloudSea, plane, space, stage, dna, stars, cat.root, owner.root, corgi2.root, fairy.root, ...cows.map(c => c.root)]) o.visible = false;
  clouds.forEach(c => c.visible = false); hearts.forEach(h => h.visible = false); furBits.forEach(b => b.visible = false);
  sparkRoom.visible = petals.visible = true;
  corgi.root.position.set(0, 0, 0); corgi.root.rotation.set(0, 0, 0); corgi.root.rotation.order = 'XYZ'; corgi.root.scale.setScalar(1);
  corgi.saddleMat.emissiveIntensity = 0;
  corgi2.root.position.set(0, 0, 0); corgi2.root.rotation.set(0, 0, 0); corgi2.root.scale.setScalar(1);
  cat.root.scale.setScalar(0.7); cat.root.rotation.set(0, 0, 0); owner.root.scale.setScalar(1); owner.root.rotation.set(0, 0, 0);
  camera.fov = 30; hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3;
  setSun(0, 0, 0, 7); setSky('#79b6f0', '#cfe6fb');
  drum.rotation.y = 0.4 * Math.sin(gt * 1.5);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const outdoors = () => { room.visible = false; ground.visible = true; ground.material.color.set('#86d07a'); clouds.forEach(c => c.visible = true); setSky('#5aa6f0', '#cfe9ff'); };
  const walesBg = () => {
    outdoors(); wales.visible = true; ground.material.color.set('#7fcf78'); waveFlag(gt);
    clouds.forEach((c, i) => c.position.set(-14 + i * 5.5 + ((gt * 0.5) % 5.5), 7 + (i % 3) * 1.5, -26));
    sheep.forEach((s_, i) => { s_.root.position.set([-2.6, 1.8, 3.4, -4.2][i], 0, [-2.8, -3.4, -2.0, -4.0][i]); s_.root.rotation.y = [0.6, -0.8, 2.4, 0.2][i]; s_.update(gt, i * 1.7); });
    smoke.forEach((p, k) => { const u = (gt * 0.35 + k / 5) % 1; p.position.set(smoke.origin[0] + 0.3 * Math.sin(u * 6 + k), smoke.origin[1] + u * 2.2, 0); p.scale.setScalar(0.6 + u * 1.6); p.material.opacity = 0.85 * (1 - u); });
    boat.position.set(-24 + ((gt * 1.6) % 48), 0, -42); boat.rotation.z = 0.04 * Math.sin(gt * 1.5);
    setSun(0, 0, -2, 10);
  };
  const fieldBg = () => { outdoors(); field.visible = true; ground.material.color.set('#8fd47e'); clouds.forEach((c, i) => c.position.set(-12 + i * 5 + ((gt * 0.5) % 5), 9 + (i % 3) * 1.5, -30)); setSun(0, 0, 0, 8); };
  const catOnArm = (o) => { cat.root.position.set(-3.15, 1.1, -2.45); cat.root.rotation.y = 0.5; cat.update(gt, o); };
  const ownerSit = (o) => { owner.root.position.set(OWN[0], SEAT, OWN[1]); owner.update(gt, { sit: true, ...o }); };
  const purpleStage = () => { room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); };
  switch (name) {
    case 'cold': {     // 钩子: 先给最炸的画面 —— 太空里的柯基, 一脸懵
      spaceShot(lt, gt);
      corgi.root.rotation.y = 0.25 * Math.sin(lt * 1.3);
      corgi.update(gt, { L: 61.6, helmet: true, eyes: 'dot', mouth: 'o', yaw: 0.5 * Math.sin(lt * 2.2), tilt: 0.15 * Math.sin(lt * 3), ears: 0.2 });
      camPos = [0.8, 3.4, 11]; camTgt = [0, 3.3, 0];
      break;
    }
    // ======================= 第1章 它从哪里来
    case 'wales': {
      walesBg();
      const k = smooth((lt - 0.7) / 3.4);
      corgi.root.position.set(lerp(-1.4, 1.2, k), 0, -1.0); corgi.root.rotation.y = Math.PI / 2 - 0.5;
      corgi.update(gt, { L: 0.3, dropY: lt < 0.7 ? drop(lt) : 0, walk: lt > 0.7 && k < 0.99 ? 1 : 0, yaw: -0.5, look: -0.6, mouth: 'tongue', wag: 16 });
      camPos = [1.5, 2.6, 14]; camTgt = [0.2, 1.5, -3]; camera.fov = 44;
      L(() => pill('⏪ 先从头说起', 540, 150, 38, 'rgba(66,38,63,0.8)', '#fff', lt < 1.6 ? lt : -1));
      L(() => pill('威尔士 Wales', 760, 600, 44, '#d8283c', '#fff', lt - 1.2));
      L(() => pill('英国 · 大不列颠岛的西部', PX, 1290, 38, SKY, '#fff', lt - 1.8));
      break;
    }
    case 'name': {
      walesBg();
      corgi.root.position.set(0, 0, 0.8); corgi.root.rotation.y = 0.15 * Math.sin(lt * 0.9);
      corgi.update(gt, { L: 0.3, dropY: drop(lt), tilt: 0.3 * Math.sin(lt * 1.6), yaw: 0.2 * Math.sin(lt * 1.1), mouth: 'tongue', look: Math.sin(lt * 1.3) });
      camPos = [0, 2.1, 9.8]; camTgt = [0, 1.3, 0];
      L(() => {   // cor + ci → corgi
        const k = smooth((lt - 2.0) / 0.6), y = 700;
        if (k < 1) {
          pill('cor', lerp(430, 520, k), y, 64, ORANGE, '#fff', lt - 0.3);
          pill(k > 0.5 ? 'gi' : 'ci', lerp(760, 650, k), y, 64, MINT, '#fff', lt - 0.7);
          if (lt > 1.1 && k < 0.2) { pill('矮', 430, y + 110, 44, '#fff', INK, lt - 1.1); pill('狗', 760, y + 110, 44, '#fff', INK, lt - 1.3); }
        } else {
          pill('corgi = 矮狗', 600, y, 66, PINK, '#fff', lt - 2.6);
          pill('ci 跟在后面会变音成 gi', 600, y + 120, 32, 'rgba(66,38,63,0.8)', '#fff', lt - 2.9);
        }
      });
      break;
    }
    case 'fairy': {    // 传说: 小精灵骑柯基
      walesBg(); setSky('#8c7ae6', '#ffc2dc'); hemi.intensity = 1.25; hemi.color.set('#ffe0f0'); sun.intensity = 1.8; stars.visible = true;
      const k = lt / dur;
      corgi.root.position.set(lerp(-1.6, 1.0, k), 0.05 * Math.abs(Math.sin(lt * 9)), 0.5); corgi.root.rotation.y = Math.PI / 2 - 0.2;
      corgi.update(gt, { L: 0.3, walk: 1, yaw: -0.5, mouth: 'tongue', eyes: 'happy', wag: 18 });
      fairy.root.visible = true; fairy.update(gt); fairy.root.position.y = 0.76 + 0.05 * Math.sin(lt * 9);
      corgi.saddleMat.emissiveIntensity = lt > 1.4 ? 0.45 + 0.25 * Math.sin(lt * 6) : 0;
      camPos = [lerp(-0.6, 0.8, k), 2.0, 9.2]; camTgt = [lerp(-0.6, 0.6, k), 1.1, 0];
      L(() => { const [x, y] = proj(corgi.body, [0, 1.4, 0.25]); pill('精灵马鞍', x, y - 40, 40, '#f2a900', '#fff', lt - 1.5); });
      L(() => pill('只是传说哦～', PX, 1290, 38, LAV, '#fff', lt - 2.4));
      break;
    }
    case 'lineage': {  // 两支血统 + 传说中坐船来的织布工
      walesBg();
      corgi.root.position.set(-0.75, 0, 0.6); corgi.root.rotation.y = 0.45;
      corgi.update(gt, { L: 0.3, dropY: drop(lt), mouth: 'tongue', yaw: 0.3 * Math.sin(lt), wag: 16 });
      corgi2.root.position.set(0.9, 0, 0.3); corgi2.root.rotation.y = -0.45;
      corgi2.update(gt + 1.3, { L: 0.33, dropY: drop(lt - 0.25), mouth: 'w', yaw: -0.3 * Math.sin(lt * 1.1), tilt: 0.1, wag: 8 });
      camPos = [0, 2.3, 12.5]; camTgt = [0, 1.3, -2]; camera.fov = 40;
      L(() => { const [x, y] = proj(corgi2.root, [0, 2.3, 0]); pill('卡迪根 Cardigan', x + 20, y, 36, SKY, '#fff', lt - 0.8); });
      L(() => { const [x, y] = proj(corgi.root, [0, 2.3, 0]); pill('彭布罗克 Pembroke', x - 20, y + 70, 36, ORANGE, '#fff', lt - 1.6); });
      L(() => { const [x, y] = proj(boat, [0, 4.6, 0]); if (x > 120 && x < W - 120) pill('佛兰德织布工（传说）', x, y, 30, 'rgba(66,38,63,0.8)', '#fff', lt - 2.4); });
      L(() => pill('两个名字都来自威尔士的郡名', PX, 1290, 36, MINT, '#fff', lt - 3.0));
      break;
    }
    // ======================= 第2章 短腿的秘密
    case 'job': {
      fieldBg();
      const cx = lerp(1.6, 0.2, lt / dur);
      cows.forEach((c, i) => { c.root.position.set(cx - i * 2.8, 0, i ? -2.8 : 0); c.root.rotation.y = -Math.PI / 2; });
      const nip = lt % 1.1 < 0.35;
      cows[0].update(gt, { walk: 1, kick: 0 }); cows[1].update(gt + 0.7, { walk: 1 });
      corgi.root.position.set(cx + 2.6 + 0.2 * Math.sin(lt * 6), 0, 0.3); corgi.root.rotation.y = -Math.PI / 2 + 0.1 * Math.sin(lt * 4);
      corgi.update(gt, { L: 0.3, walk: 1, run: true, pitch: nip ? 0.2 : -0.05, mouth: nip ? 'o' : 'tongue', wag: 20 });
      camPos = [3.4, 2.3, 16]; camTgt = [2.6, 1.1, 0];
      L(() => { if (nip && lt > 0.6) { const [x, y] = proj(corgi.headPivot, [0, 0.4, 1.0]); pop('啊呜', x - 60, y - 40, 48, ORANGE, (lt % 1.1)); } });
      L(() => pill('咬脚后跟 → 牛就往前走', PX, 1290, 38, '#ffffff', INK, lt - 1.2));
      break;
    }
    case 'dodge': {    // 慢动作: 牛往后踢, 从头顶踢空
      fieldBg();
      cows[0].root.position.set(0.0, 0, 0); cows[0].root.rotation.y = -Math.PI / 2;
      const kick = Math.max(0, Math.sin(Math.PI * clamp((lt - 0.6) / 3.0)));
      cows[0].update(lt * 0.25 + 3, { kick });
      corgi.root.position.set(2.15, 0, 0.15); corgi.root.rotation.y = -Math.PI / 2;
      corgi.update(lt * 0.3 + 5, { L: 0.3, ears: kick, pitch: 0.2 * kick, eyes: kick > 0.6 ? 'happy' : 'normal', mouth: kick > 0.6 ? 'w' : 'o', wag: 6 });
      camPos = [0.9, 1.4, 13.5]; camTgt = [0.9, 1.3, 0]; camera.fov = 40;
      L(() => { ctx.fillStyle = '#ff3d6e'; if ((lt % 1) < 0.6) { ctx.beginPath(); ctx.arc(W - 330, 230, 12, 0, 7); ctx.fill(); } txt('慢动作 ×0.25', W - 190, 230, 38, '#fff', INK, 8); });
      L(() => {   // 柯基头顶高度线 + 牛蹄标记
        const [, yH] = proj(corgi.root, [0, 1.95, 0]);
        ctx.setLineDash([22, 14]); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(60, yH); ctx.lineTo(W - 60, yH); ctx.stroke(); ctx.setLineDash([]);
        if (lt > 0.4) pill('柯基的头顶', 860, yH + 46, 30, ORANGE, '#fff', lt - 0.4);
        const [hx, hy] = proj(cows[0].legs[2], [0, -1.08, 0]);
        if (kick > 0.15) { ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(hx, hy, 60, 0, 7); ctx.stroke(); pill('牛蹄', hx, hy - 100, 34, '#ff3d6e', '#fff', 1); }
      });
      L(() => pill('肩高只有约25-30厘米', PX, 1290, 38, MINT, '#fff', lt - 2.4));
      break;
    }
    case 'gene': {
      purpleStage();
      corgi.root.position.set(-0.6, 0, 0); corgi.root.rotation.y = 0.7 + 0.3 * Math.sin(lt * 0.8);
      corgi.update(gt, { L: 0.3, dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), mouth: 'tongue' });
      dna.visible = true; dna.position.set(1.45, 0.1, 0.2); dna.rotation.y = gt * 1.2; dna.scale.setScalar(back(clamp((lt - 0.3) / 0.5)) + 0.001);
      [['多一段 FGF4 基因拷贝', '#ffd34d', INK], ['叫“软骨发育不良”型短腿', '#ffffff', INK], ['腊肠犬、巴吉度也是同款', '#ffffff', INK], ['所以：腰长 + 腿短', PINK, '#fff']]
        .forEach(([s_, bg, fg], i) => L(() => pill(s_, PX, 300 + i * 104, 36, bg, fg, lt - 0.4 - i * 0.8)));
      camPos = [0, 2.3, 12.5]; camTgt = [0.4, 1.4, 0];
      L(() => { const [x, y] = proj(dna, [0, 3.7, 0]); pop('FGF4', x, y, 58, ORANGE, lt - 1.0); });
      break;
    }
    // ======================= 第3章 思想实验
    case 'm0': {       // 想要: 上沙发陪她. 失败两次.
      ownerSit({ pat: lt > 0.3, happy: lt < 2.2, talk: lt > 0.4 && lt < 1.2, headPitch: 0.25, headYaw: 0.3, look: 0.6, lookY: 1 });
      catOnArm({ eyes: 'half', mouth: 'w', pitch: 0.3, yaw: 0.6, look: 1, lookY: 1 });
      const j1 = Math.sin(Math.PI * clamp((lt - 1.0) / 0.5)), j2 = Math.sin(Math.PI * clamp((lt - 1.7) / 0.5)), jump = Math.max(j1, j2) * 0.5;
      corgi.root.position.set(-0.9, 0, -1.15 - 0.2 * jump); corgi.root.rotation.y = Math.PI - 0.55;
      const sad = lt > 2.3;
      corgi.update(gt, { L: 0.3, dropY: lt < 0.7 ? drop(lt) : jump, pitch: sad ? -0.45 : -0.3, mouth: jump > 0.1 ? 'o' : sad ? 'w' : 'tongue', eyes: sad ? 'sad' : 'normal', ears: sad ? 0.7 : 0, walk: jump > 0.02 || lt < 0.7 ? 0 : 0.3, wag: sad ? 3 : 14 });
      camPos = [0.4, 1.8, 8.6]; camTgt = [-1.5, 1.15, -1.9];
      L(() => { const [x, y] = proj(owner.headG, [0, 1.1, 0]); bubble('上来呀～', x, y, lt - 0.4, 44, PINK, 2.0); });
      L(() => pop('跳！', 760, 760, 80, ORANGE, lt - 1.0));
      L(() => pop('再跳！', 760, 760, 80, ORANGE, lt - 1.7));
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.4, 0]); bubble('够不着……', x, y, lt - 2.4, 42, INK); });
      break;
    }
    case 'm1': {       // 第一次愿望成真: 跳上来, 贴贴
      ownerSit({ happy: lt > 1.3, shock: lt > 0.3 && lt < 1.1, headPitch: lt < 1.3 ? 0.25 : 0, headYaw: 0.3, hug: lt > 1.6 });
      catOnArm({ eyes: 'dot', mouth: 'o', yaw: 0.7, ears: 0.6 });
      const Lg = grow(lt, 0.3, 0.55);
      const k = smooth((lt - 0.7) / 0.55), arc = Math.sin(Math.PI * k);
      corgi.root.position.set(lerp(-0.9, -1.1, k), lerp(0, SEAT - 0.05, k) + arc * 0.8, lerp(-1.15, -1.75, k));
      corgi.root.rotation.y = lerp(Math.PI - 0.55, -Math.PI / 2 - 0.2, smooth((lt - 1.25) / 0.35));
      corgi.update(gt, { L: Lg, eyes: lt > 1.25 ? 'happy' : 'normal', mouth: 'tongue', pitch: k > 0 && k < 1 ? -0.3 : 0, wag: 24, hop: lt > 1.8 ? 0.3 : 0 });
      camPos = [0.2, 2.2, 9.0]; camTgt = [-1.6, 1.4, -2.0];
      L(() => pill('噌——腿变长了', 540, 1250, 44, ORANGE, '#fff', lt - 0.2));
      L(() => { if (lt > 1.5) { const [x, y] = proj(owner.headG, [0.3, 1.2, 0]); pop('贴贴！', x + 80, y, 70, PINK, lt - 1.5); } });
      if (lt > 1.5) hearts.forEach((h, i) => { if (i > 5) return; h.visible = true; const u = ((lt - 1.5) * 0.6 + i / 6) % 1; h.position.set(-1.6 + Math.sin(i * 2.1) * 0.8, 2.2 + u * 1.8, -2.0); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      break;
    }
    case 'm3': {       // 愿望开始失控: 沙发太矮, 餐桌刚好
      const Lg = grow(lt, 0.55, 1.5);
      corgi.root.position.set(0.9, 0, 0.35); corgi.root.rotation.y = Math.PI / 2 - 0.1;
      corgi.update(gt, { L: Lg, pitch: 0.45, yaw: 0.15 * Math.sin(lt * 3), mouth: 'tongue', look: 0.6, lookY: 1, wag: 18 });
      owner.root.position.set(-0.7, 0, -0.9); owner.root.rotation.y = 0.6;
      owner.update(gt, { shock: lt > 1.0 && lt < 1.6, talk: lt > 1.6, reach: lt > 1.6, headYaw: 0.2, headPitch: -0.15 });
      camPos = [0.3, 2.9, 11.5]; camTgt = [0.7, 1.8, 0];
      L(() => { const v = drum.getWorldPosition(new THREE.Vector3()).project(camera); pop('鸡腿！', (v.x + 1) / 2 * W, (1 - v.y) / 2 * H - 120, 70, ORANGE, lt - 0.9); });
      L(() => { const [x, y] = proj(owner.headG, [0, 1.2, 0]); bubble('不许偷吃！', x, y, lt - 1.6, 44, PINK); });
      break;
    }
    case 'kick': {     // 腿长了回去放牛: 躲不开, 一脚踢中
      outdoors(); field.visible = true; ground.material.color.set('#8fd47e'); setSun(0, 0, 0, 8);
      clouds.forEach((c, i) => c.position.set(-12 + i * 5 + ((gt * 0.5) % 5), 9 + (i % 3) * 1.5, -30));
      const Lg = grow(lt, 0.9, 1.6);
      cows[0].root.position.set(-0.6, 0, 0); cows[0].root.rotation.y = -Math.PI / 2;
      const kick = Math.max(0, Math.sin(Math.PI * clamp((lt - 1.0) / 0.5)));
      cows[0].update(gt, { kick });
      const hit = smooth((lt - 1.2) / 0.3);
      corgi.root.position.set(1.7 + hit * 0.9, 0, 0.1); corgi.root.rotation.set(0, -Math.PI / 2, -0.45 * hit * (1 - smooth((lt - 2.2) / 0.6)));
      corgi.update(gt, { L: Lg, eyes: lt > 1.2 ? (lt < 2.2 ? 'dot' : 'sad') : 'normal', mouth: lt > 1.2 ? 'o' : 'tongue', ears: hit, wag: lt > 1.2 ? 3 : 16 });
      camPos = [1.4, 2.4, 12]; camTgt = [0.9, 1.6, 0];
      L(() => pop('嗷！', 760, 640, 110, '#ff3d6e', lt - 1.2));
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.0, 0]); for (let k = 0; k < 4; k++) { const a = lt * 4 + k * Math.PI / 2; if (lt > 1.3) txt('★', x + 100 * Math.cos(a), y + 28 * Math.sin(a), 42, '#ffe14a', INK, 5); } });
      L(() => pill('腿长了，反而躲不开', PX, 1290, 38, '#ff3d6e', '#fff', lt - 1.6));
      break;
    }
    case 'm10': {      // 她变成了脚边的一个小点
      outdoors(); town.visible = true;
      const Lg = grow(lt, 6, 15);
      corgi.root.position.set(0, 0, -2 - lt * 0.8); corgi.root.scale.setScalar(1.3);
      corgi.update(gt, { L: Lg / 1.3, walk: 1, yaw: 0.3 * Math.sin(lt * 1.5), mouth: 'tongue', pitch: 0.2 });
      owner.root.position.set(1.0, 0, 3.0); owner.root.rotation.y = -0.3; owner.root.scale.setScalar(0.42);
      owner.update(gt, { wave: true, shock: lt < 1.2, talk: lt > 1.2, headPitch: -0.5 });
      cars.forEach((c, i) => { const dir = i % 2 ? 1 : -1; c.position.set(dir * 0.75, 0, ((gt * 4 * dir + i * 9) % 40 + 40) % 40 - 30); c.rotation.y = dir > 0 ? 0 : Math.PI; });
      clouds.forEach((c, i) => c.position.set(-10 + i * 4 + ((gt * 0.6) % 4), 12 + (i % 3) * 3, -14 - (i % 2) * 8));
      setSun(0, 6, -4, 22);
      camPos = [9, 7.5, 34]; camTgt = [0, 8.8, -4];
      L(() => { const [x, y] = proj(owner.root, [0, 4.0, 0]); bubble('回来呀——', clamp(x, 200, 880), y, lt - 1.2, 34, PINK); });
      L(() => pill('≈ 30层楼', 820, 1230, 44, SKY, '#fff', lt - 1.6));
      break;
    }
    case 'm17': {      // 云层之上, 飞机从下面飞过. 已经看不见她了
      outdoors(); ground.visible = false; cloudSea.visible = true; clouds.forEach(c => c.visible = false);
      setSky('#2f7fe0', '#bfe0ff'); hemi.intensity = 1.8;
      cloudSea.position.z = (gt * 1.2) % 4;
      corgi.root.position.set(0, -60, 0); corgi.root.rotation.y = 0.5 + 0.2 * Math.sin(lt);
      corgi.update(gt, { L: 61.6, yaw: lerp(-0.6, 0.7, smooth((lt - 0.6) / 1.8)), look: lerp(-1, 1, smooth((lt - 0.6) / 1.8)), mouth: lt > 1.4 ? 'o' : 'tongue', ears: 0.3, wag: 20 });
      plane.visible = true; const px = lerp(-9, 9, (lt - 0.2) / 2.6);
      plane.position.set(px, 0.4 + 0.1 * Math.sin(lt * 3), 1.8); plane.rotation.set(0, Math.PI / 2, 0.05 * Math.sin(lt * 2));
      setSun(0, 0, 0, 10);
      camPos = [2.5, 2.4, 13]; camTgt = [0, 1.1, 0];
      L(() => { const [x, y] = proj(plane, [0, 1.2, 0]); if (x > 60 && x < W - 60) pill('飞机 ≈ 10公里', x, y, 36, SKY, '#fff', lt - 0.4); });
      L(() => pop('嗨～', 800, 470, 76, ORANGE, lt - 1.4));
      break;
    }
    case 'm20': {      // 高潮 → 转折: 什么都够得着了, 却找不到她
      spaceShot(lt, gt);
      const turn = smooth((lt - TURN) / 0.8);
      corgi.root.rotation.y = 0.3 * Math.sin(lt * 0.9) * (1 - turn);
      corgi.update(gt, { L: 61.6, helmet: true, eyes: lt < 0.9 ? 'dot' : lt < TURN ? 'happy' : 'sad', mouth: lt < 0.9 ? 'o' : lt < TURN ? 'tongue' : 'w',
        yaw: (1 - turn) * 0.4 * Math.sin(lt * 1.4) + turn * 0.25 * Math.sin(lt * 0.8), pitch: turn * 0.28, tilt: (1 - turn) * 0.2 * Math.sin(lt * 2), ears: turn * 0.8, wag: lerp(22, 2, turn), look: turn * Math.sin(lt * 1.2), lookY: turn });
      camPos = lt < TURN ? [0, 2.6, 12] : [0.2, lerp(2.6, 1.9, turn), lerp(12, 9.0, turn)]; camTgt = lt < TURN ? [0, 1.2, 0] : [0, lerp(1.2, 2.1, turn), 0];
      L(() => pill('卡门线 100公里 = 太空的边界', 540, 1260, 40, LAV, '#fff', lt < TURN ? lt - 0.6 : -1));
      L(() => { if (lt < TURN) pop('哇——', 790, 600, 88, '#a9e4ff', lt - 0.9); });
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.8, 0]); bubble('她……在哪？', x, Math.min(y, 640), lt - TURN - 0.6, 44, INK); });
      break;
    }
    case 'back': {     // 结局: 还是跳不上去 —— 这次, 她弯下腰把它抱上来
      const Lg = lerp(3.0, 0.3, bounce(clamp(lt / 0.8)));
      const lean = smooth((lt - 1.5) / 0.5) * (1 - smooth((lt - 3.0) / 0.5)), lift = smooth((lt - 2.0) / 1.0);
      ownerSit({ lean: 0.45 * lean, reachDown: lt > 1.5 && lt < 3.0 ? lean : null, hug: lt >= 3.0, happy: lt > 2.6, headPitch: 0.3 * (1 - lift), headYaw: 0.1, look: 0.3, lookY: 1 - lift });
      catOnArm({ eyes: lt > 3.2 ? 'happy' : 'half', mouth: 'w', yaw: 0.6, look: 1 });
      const hop = lt > 1.0 && lt < 1.5 ? Math.sin(Math.PI * (lt - 1.0) / 0.5) * 0.3 : 0;
      corgi.root.position.set(lerp(-1.95, OWN[0], lift), lerp(0, SEAT + 0.12, lift) + Math.sin(Math.PI * lift) * 0.5 + hop, lerp(-0.9, -1.65, lift)); corgi.root.scale.setScalar(lerp(1, 0.72, lift));
      corgi.root.rotation.y = lerp(Math.PI - 0.3, Math.PI / 2 + 0.25, smooth((lt - 2.2) / 0.8));
      corgi.update(gt, { L: Lg, eyes: lt < 2.0 ? (lt > 1.4 ? 'sad' : 'normal') : 'happy', mouth: lt < 2.0 ? 'w' : 'tongue', pitch: lt < 2 ? -0.45 : 0.05, yaw: lt > 3 ? -0.4 : 0, wag: lt > 2 ? 24 : 6, ears: lt > 1.4 && lt < 2.0 ? 0.6 : 0 });
      if (lt > 3.0) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3) * 0.5 + i / 14) % 1; h.position.set(OWN[0] + Math.sin(i * 2.1) * 1.4, 1.8 + u * 3, -1.8 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe6d6');
      camPos = [0.2, 2.2, 9.4]; camTgt = [-1.9, 1.45, -1.9];
      L(() => pill('咻——变回来了', 540, 300, 42, ORANGE, '#fff', lt < 1.6 ? lt - 0.1 : -1));
      L(() => { const [x, y] = proj(owner.headG, [0, 1.2, 0]); bubble('我抱你上来～', x, y, lt - 1.6, 42, PINK, 1.6); });
      L(() => pill('腰长腿短：上下沙发，抱一抱更护腰', 540, 1250, 36, MINT, '#fff', lt - 3.4));
      break;
    }
    // ======================= 第4章 今天的柯基
    case 'breeds': {   // 两个品种对比
      purpleStage();
      const spin = lt < 2.2 ? 0.6 : 0.6 + Math.PI * smooth((lt - 2.2) / 1.2);   // 转身给你看尾巴
      corgi.root.position.set(-1.05, 0, 0); corgi.root.rotation.y = spin; corgi.root.scale.setScalar(0.85);
      corgi.update(gt, { L: 0.3, dropY: drop(lt), mouth: 'tongue', yaw: 0.2 * Math.sin(lt), wag: 16 });
      corgi2.root.position.set(1.05, 0, 0); corgi2.root.rotation.y = -spin; corgi2.root.scale.setScalar(0.9);
      corgi2.update(gt + 1, { L: 0.33, dropY: drop(lt - 0.2), mouth: 'w', yaw: -0.2 * Math.sin(lt * 1.2), wag: 10 });
      camPos = [0, 2.5, 11]; camTgt = [0, 0.7, 0];
      L(() => { const [x, y] = proj(corgi.root, [0, 2.4, 0]); pill('彭布罗克', x, y, 38, ORANGE, '#fff', lt - 0.5); });
      L(() => { const [x, y] = proj(corgi2.root, [0, 2.4, 0]); pill('卡迪根', x, y, 38, SKY, '#fff', lt - 0.7); });
      L(() => {   // 对比表
        const rows = [['', '彭布罗克', '卡迪根'], ['尾巴', '多半很短', '长尾巴'], ['耳朵', '尖', '更大更圆'], ['肩高', '25-30cm', '27-32cm'], ['毛色', '红/黄/黑褐', '还有蓝陨石、虎斑']];
        const a = back(clamp((lt - 1.0) / 0.4)); if (a <= 0) return;
        ctx.save(); ctx.translate(540, 1210); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(-470, -150, 940, 290, 28); ctx.fill();
        rows.forEach((r, j) => { if (lt < 1.0 + j * 0.35) return; const y = -118 + j * 58;
          txt(r[0], -360, y, 32, LAV); txt(r[1], -60, y, 32, j ? INK : ORANGE); txt(r[2], 270, y, 32, j ? INK : SKY); });
        ctx.restore();
      });
      break;
    }
    case 'royal': {    // 1933 年进王室
      room.visible = false; royal.visible = true; ground.visible = true; ground.material.color.set('#f6cfe0'); setSky('#8cc4f5', '#fff0f6');
      const k = smooth((lt - 0.3) / 1.6);
      corgi.root.position.set(0, 0, lerp(-3.5, 0.4, k)); corgi.root.rotation.y = 0;
      corgi.update(gt, { L: 0.3, walk: k < 0.99 ? 1 : 0, eyes: lt > 2.6 ? 'happy' : 'normal', mouth: 'tongue', pitch: lt > 2.6 ? -0.15 : 0, wag: 18, hop: lt > 3 ? 0.3 : 0 });
      const c = smooth((lt - 1.8) / 0.8);
      crown.position.set(0, lerp(4.2, 0, c), 0); crown.scale.setScalar(lerp(1, 0.55, c)); crown.rotation.y = gt * 1.5;
      if (c >= 1) { const hp = corgi.headPivot.localToWorld(new THREE.Vector3(0, 1.15, 0.05)); crown.position.copy(hp); }
      setSun(0, 0, -1, 8);
      camPos = [0, 2.0, 9.5]; camTgt = [0, 1.4, -0.5];
      L(() => pill('柯基从此在全世界出名', PX, 1290, 38, '#f2a900', '#fff', lt - 2.8));
      break;
    }
    case 'smart': {    // 聪明 + 放牛本能: 追着她的脚后跟转圈
      const a = lt * 1.4, R = 1.3;
      owner.root.position.set(Math.cos(a) * R - 0.2, 0, Math.sin(a) * R * 0.6 - 0.2); owner.root.rotation.y = -a;
      owner.update(gt, { walk: true, happy: lt > 1.5, talk: lt < 1.5, headYaw: -0.5 });
      const b = a - 0.75;
      corgi.root.position.set(Math.cos(b) * R - 0.2, 0, Math.sin(b) * R * 0.6 - 0.2); corgi.root.rotation.y = -b;
      corgi.update(gt, { L: 0.3, walk: 1, run: true, mouth: (lt % 0.8) < 0.3 ? 'o' : 'tongue', eyes: 'happy', pitch: 0.1, wag: 22 });
      catOnArm({ eyes: 'half', mouth: 'w', yaw: 0.6, look: Math.sin(lt * 1.4) });
      camPos = [0.0, 3.6, 14]; camTgt = [-0.4, 1.3, -0.4]; camera.fov = 38;
      L(() => pill('《狗的智商》排名第11（彭布罗克）', PX, 1290, 34, LAV, '#fff', lt - 0.6));
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.3, 0]); bubble('赶你！', x, y, lt - 1.6, 40, ORANGE); });
      break;
    }
    case 'shed': {     // 掉毛: 一抖, 满屋飞毛
      ownerSit({ shock: lt > 0.6 && lt < 2.0, happy: lt >= 2.0, headPitch: 0.2, headYaw: 0.4, look: 0.6, lookY: 1 });
      catOnArm({ eyes: lt > 0.8 ? 'dot' : 'normal', mouth: lt > 0.8 ? 'o' : 'w', ears: lt > 0.8 ? 1 : 0, yaw: 0.6 });
      corgi.root.position.set(-0.6, 0, -0.4); corgi.root.rotation.y = 0.2;
      const sh = lt > 0.5 && lt < 1.6 ? 1 : lt > 2.6 && lt < 3.3 ? 0.7 : 0;
      corgi.update(gt, { L: 0.3, shake: sh, eyes: sh ? 'happy' : 'normal', mouth: 'tongue', tilt: sh * 0.3 * Math.sin(gt * 30), ears: sh * 0.5 });
      const r = rng(5);
      furBits.forEach((b, i) => {
        const t0 = 0.5 + r() * 1.1 + (i % 3 === 0 ? 2.1 : 0), u = lt - t0, vx = (r() - 0.5) * 3, vy = 1.5 + r() * 2.5, vz = (r() - 0.5) * 2.5;
        if (u < 0) return; b.visible = true;
        const y = 0.8 + vy * u - 2.2 * u * u, fall = Math.max(0.03, y);
        b.position.set(-0.6 + vx * u * 0.8 + 0.1 * Math.sin(u * 5 + i), fall, -0.4 + vz * u * 0.8); b.rotation.set(u * 5 + i, u * 3, 0);
      });
      camPos = [0.5, 2.4, 10.8]; camTgt = [-1.0, 1.2, -1.2]; camera.fov = 38;
      L(() => pop('抖抖抖！', 760, 620, 76, ORANGE, lt - 0.6));
      L(() => pill('换毛季：每天梳一梳', PX, 1290, 38, MINT, '#fff', lt - 2.2));
      break;
    }
    case 'care': {     // 护腰: 走坡道上沙发 (和第3章的“跳不上去”呼应)
      ramp.visible = true;
      ownerSit({ pat: lt < 2.4, happy: true, headPitch: 0.25, headYaw: 0.35, hug: lt > 3.7 });
      catOnArm({ eyes: 'happy', mouth: 'w', yaw: 0.6 });
      corgi.root.rotation.order = 'YXZ';
      const p1 = smooth((lt - 0.3) / 0.9), p2 = clamp((lt - 1.2) / 1.6), p3 = smooth((lt - 2.9) / 0.6);
      let x = -0.9, y = 0, z = lerp(0.7, -0.5, p1), pitch = 0, yaw = Math.PI;
      if (lt > 1.2) { z = lerp(-0.5, -1.95, p2); y = lerp(0.04, SEAT + 0.05, p2); pitch = p2 < 1 ? -0.68 : 0; }
      if (lt > 2.9) { x = lerp(-0.9, -1.25, p3); z = -1.95 - 0.15 * p3; yaw = lerp(Math.PI, Math.PI * 2 + 0.3, p3); pitch = 0; }
      corgi.root.position.set(x, y, z); corgi.root.rotation.set(pitch, yaw, 0);
      corgi.update(gt, { L: 0.3, walk: lt < 2.9 ? 1 : 0, eyes: lt > 2.9 ? 'happy' : 'normal', mouth: 'tongue', wag: 20, hop: lt > 3.6 ? 0.25 : 0 });
      if (lt > 3.7) hearts.forEach((h, i) => { if (i > 7) return; h.visible = true; const u = ((lt - 3.7) * 0.6 + i / 8) % 1; h.position.set(-1.7 + Math.sin(i * 2.1) * 0.9, 2.3 + u * 1.8, -2.0); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [1.8, 2.8, 10.8]; camTgt = [-1.2, 1.2, -1.5]; camera.fov = 38;
      L(() => { const items = ['易发：椎间盘突出', '胖一点，腰就更累', '寿命：约12-15年']; items.forEach((s_, i) => pill(s_, PX, 300 + i * 100, 34, i === 2 ? MINT : '#ffffff', i === 2 ? '#fff' : INK, lt - 0.5 - i * 0.8)); });
      L(() => { if (lt > 1.2 && lt < 2.9) { const [x2, y2] = proj(corgi.headPivot, [0, 1.3, 0]); bubble('嘿咻嘿咻', x2, y2, lt - 1.3, 36, ORANGE); } });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      owner.root.position.set(0, 0, -0.2); owner.update(gt, { hug: true, happy: true, headPitch: 0.15, headTilt: 0.12 * Math.sin(lt * 1.5) });
      corgi.root.scale.setScalar(0.62); corgi.root.position.set(0, 1.05, 0.6); corgi.root.rotation.y = 0.35 * Math.sin(lt * 1.2);
      corgi.update(gt, { L: 0.3, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), wag: 24 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.6 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 9.2]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { m10: 0.06, m20: 0.03, cold: 0.02, kick: 0 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 大场面震屏 (转折后、慢动作时静下来)
  const calmCam = (name === 'm20' && lt > TURN) || name === 'dodge';
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = (SHAKE[name] || 0) * (name === 'm10' ? Math.abs(Math.sin(lt * 4.5)) ** 8 * 3 : 1) + (name === 'kick' && lt > 1.2 && lt < 1.6 ? 0.08 : 0);
  if (calmCam) sh = 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.18 * dir.length() / 10 * (calmCam ? 0.4 : 1);
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  for (const p of [sparkRoom, petals, stars]) p.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'dodge') { ctx.fillStyle = 'rgba(40,20,60,0.12)'; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f());
  if (name === 'cold') {   // 标题卡压在钩子画面上, 结尾倒带
    const a = back((lt - 0.25) / 0.5);
    if (lt > 0.25) {
      ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
      txt('柯基的腿', 0, -58, 78, INK); txt('为什么这么短？', 0, 52, 88, ORANGE); ctx.restore();
    }
    if (lt > 0.7) txt('它又是从哪里来的？', 540, 790, 70 * back((lt - 0.7) / 0.4), '#fff', INK, 12);
    if (lt > dur - 0.45) {   // 倒带: 横向错位条纹 + ⏪
      const k = (lt - dur + 0.45) / 0.45, r = rng(Math.floor(gt * 30));
      ctx.fillStyle = `rgba(255,255,255,${0.25 * k})`; ctx.fillRect(0, 0, W, H);
      for (let b = 0; b < 10; b++) { const y = r() * H, h = 10 + r() * 50; ctx.drawImage(out, 0, y, W, h, (r() - 0.5) * 120 * k, y, W, h); }
      txt('⏪', 540, 1150, 150, '#fff', INK, 12);
    }
  }
  if (name === 'm20' && lt > TURN) { ctx.fillStyle = `rgba(20,16,60,${0.28 * smooth((lt - TURN) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('短腿不是缺点', 540, 300, 66, '#ffffff', '#c23f74', 12);
    txt('是它放牛的祖传本事', 540, 400, 72, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('你家柯基是哪一种？', 540, 1500, 54, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1600, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(i, lt);
  drawChapter(name, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
