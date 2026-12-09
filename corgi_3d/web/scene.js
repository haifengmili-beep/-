// 《假如柯基的腿每分钟长一倍》 3D 版 (编剧版: 想上沙发陪她的柯基) — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeOwner, makeCorgi, makeCow } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '柯');

// ------------------------------------------------------------------ 时间线 (分镜见 SCRIPT.md)
// [时长, 名字, 腿长cm, 第几分钟, 字幕, 英文, 新技能, 离她]   字幕里的 '|' = 本段中途换一句
const SCENES = [
  [2.6, 'cold', 0, 0, '', '', '', ''],
  [3.6, 'm0', 10, 0, '第0分钟：腿长约10厘米\n想上沙发陪她，跳不上去', 'Minute 0: Legs about 10 cm. It wants to sit with her — can’t jump up.', '钻床底', '50厘米'],
  [3.0, 'm1', 20, 1, '第1分钟：腿长一倍，20厘米\n终于跳上来了，贴贴！', 'Minute 1: Legs doubled to 20 cm. Made it — cuddle time!', '上沙发', '0 贴贴'],
  [3.0, 'm3', 80, 3, '第3分钟：腿长80厘米\n沙发太矮了，餐桌刚刚好', 'Minute 3: 80 cm legs. The sofa’s too low now. The table is just right.', '偷看餐桌', '1米'],
  [3.0, 'm5', 320, 5, '第5分钟：腿长3.2米\n她得仰着头才看得见它', 'Minute 5: 3.2 m legs. She has to look straight up to see it.', '够到吊灯', '3米'],
  [3.2, 'm10', 10240, 10, '第10分钟：腿长约100米\n比30层楼还高', 'Minute 10: About 100 m legs. Taller than a 30-storey building.', '一步跨过马路', '100米'],
  [3.0, 'm17', 1310720, 17, '第17分钟：腿长约13公里\n比民航飞机飞得还高', 'Minute 17: About 13 km legs. Higher than airliners fly.', '和飞机打招呼', '13公里'],
  [4.0, 'm20', 10485760, 20, '第20分钟：腿长约105公里\n脑袋伸进了太空！|它什么都够得着了……\n可是，她在哪？', 'Minute 20: About 105 km legs. Its head is in space!|It can reach anything now… but where is she?', '太空柯基', '105公里'],
  [4.2, 'why', 0, 0, '其实，柯基腿短不是bug\n是一段多出来的基因，让腿骨长得短', 'Short legs aren’t a bug: an extra gene copy makes the leg bones grow short.', '', ''],
  [4.0, 'herd', 0, 0, '它原本是威尔士的牧牛犬\n个子矮，牛踢过来正好踢空', 'Corgis were Welsh cattle dogs. Being low, the cow’s kicks fly right over them.', '', ''],
  [5.4, 'back', 10, 0, '腿短一点也没关系\n够不着的地方，她会弯下腰', 'Short legs are fine. Whatever it can’t reach, she’ll bend down for.', '小短腿', '0 在怀里'],
  [3.8, 'end', 0, 0, '', '', '', ''],
];
const TURN = 1.9;   // m20 里情绪转折的时刻
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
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

const corgi = makeCorgi(); scene.add(corgi.root);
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
function drawHUD(i, lt) {
  const sc = SCENES[i], [, name, cm, minute, , , skill, dist] = sc;
  if (!skill) return;
  let prev = cm; for (let j = i - 1; j >= 0; j--) if (SCENES[j][2]) { prev = SCENES[j][2]; break; }
  if (name === 'back') prev = 10485760;
  const v = Math.exp(lerp(Math.log(prev), Math.log(cm), smooth(clamp(lt / 0.8))));
  const [num, unit] = fmtLen(v);
  const x = 34, y = 330;
  txt('柯基腿长', x, y, 46, '#fff', INK, 8, 'left');
  txt('C O R G I   L E G S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(num, x, y + 116, ns, '#ffe14a', INK, 12, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(num).width;
  txt(unit, x + w + 10, y + 134, 46, '#fff', INK, 8, 'left');
  const lines = name === 'back' ? ['时间: 回到现实', `状态: ${skill}`] : [`时间: 第${minute}分钟`, `新技能: ${skill}`];
  lines.forEach((l, j) => txt(l, x, y + 196 + j * 42, 32, '#fff', INK, 7, 'left'));
  // “离她” 一行: 越远越红, 回家变绿
  const far = name === 'm20' && lt > TURN;
  txt(`离她: ${dist}`, x, y + 280, far ? 40 + 3 * Math.sin(lt * 10) : 34, name === 'back' || name === 'm1' ? '#bdf7c6' : minute >= 10 ? '#ffb3cf' : '#fff', INK, 7, 'left');
  const tag = name === 'back' ? '变回小短腿' : minute ? `×${2 ** minute}` : '×1 原装';
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const ts = 1 + 0.12 * (1 - smooth(lt / 0.5)) * Math.sin(lt * 20);
  ctx.save(); ctx.translate(x + tw / 2, y + 352); ctx.scale(ts, ts);
  ctx.fillStyle = name === 'back' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-tw / 2, -24, tw, 48, 24); ctx.fill();
  txt(tag, 0, 1, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  let [, name, , , cap, en] = sc; if (!cap) return;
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
  const start = STARTS[IDX.m17] + 1.2, end = STARTS[IDX.m20] + TURN + 0.3;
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

function spaceShot(lt, gt, mood) {   // 太空 (开场钩子 + 高潮共用)
  room.visible = false; space.visible = true; stars.visible = true; sparkRoom.visible = petals.visible = false;
  setSky('#070723', '#1b2d7a'); hemi.intensity = 1.2; hemi.color.set('#e6ecff'); hemi.groundColor.set('#304a9a'); sun.intensity = 3;
  space.position.set(0, -41.2, -6); space.getObjectByName('earth').rotation.y = gt * 0.05;
  satellite.position.set(lerp(14, -14, (gt % 8) / 8), 44 + 1.5 * Math.sin(lt), 2); satellite.rotation.set(lt * 0.6, lt * 0.9, 0.3);
  corgi.root.position.set(0, -60, 0);
  setSun(0, 0, 0, 10);
}

function setup(name, lt, dur, gt) {
  room.visible = true; ceiling.visible = lamp.visible = false;
  for (const o of [town, field, ground, cloudSea, plane, space, stage, dna, stars, cat.root, owner.root, ...cows.map(c => c.root)]) o.visible = false;
  clouds.forEach(c => c.visible = false); hearts.forEach(h => h.visible = false);
  sparkRoom.visible = petals.visible = true;
  corgi.root.position.set(0, 0, 0); corgi.root.rotation.set(0, 0, 0); corgi.root.scale.setScalar(1);
  cat.root.scale.setScalar(0.7); cat.root.rotation.set(0, 0, 0); owner.root.scale.setScalar(1); owner.root.rotation.set(0, 0, 0);
  camera.fov = 30; hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3;
  setSun(0, 0, 0, 7); setSky('#79b6f0', '#cfe6fb');
  drum.rotation.y = 0.4 * Math.sin(gt * 1.5);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const outdoors = () => { room.visible = false; ground.visible = true; ground.material.color.set('#86d07a'); clouds.forEach(c => c.visible = true); setSky('#5aa6f0', '#cfe9ff'); };
  const catOnArm = (o) => { cat.root.position.set(-3.15, 1.1, -2.45); cat.root.rotation.y = 0.5; cat.update(gt, o); };
  const ownerSit = (o) => { owner.root.position.set(OWN[0], SEAT - 0.0, OWN[1]); owner.update(gt, { sit: true, ...o }); };
  switch (name) {
    case 'cold': {     // 钩子: 先给最炸的画面 —— 太空里的柯基, 一脸懵
      spaceShot(lt, gt);
      corgi.root.rotation.y = 0.25 * Math.sin(lt * 1.3);
      corgi.update(gt, { L: 61.6, helmet: true, eyes: 'dot', mouth: 'o', yaw: 0.5 * Math.sin(lt * 2.2), tilt: 0.15 * Math.sin(lt * 3), ears: 0.2 });
      camPos = [0.8, 3.4, 11]; camTgt = [0, 3.3, 0];
      break;
    }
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
      ownerSit({ happy: lt > 1.6, shock: lt > 0.3 && lt < 1.3, headPitch: lt < 1.6 ? 0.25 : 0, headYaw: 0.3, hug: lt > 1.9 });
      catOnArm({ eyes: 'dot', mouth: 'o', yaw: 0.7, ears: 0.6 });
      const Lg = grow(lt, 0.3, 0.55);
      const k = smooth((lt - 0.9) / 0.6), arc = Math.sin(Math.PI * k);
      corgi.root.position.set(lerp(-0.9, -1.1, k), lerp(0, SEAT - 0.05, k) + arc * 0.8, lerp(-1.15, -1.75, k));
      corgi.root.rotation.y = lerp(Math.PI - 0.55, -Math.PI / 2 - 0.2, smooth((lt - 1.5) / 0.4));
      corgi.update(gt, { L: Lg, eyes: lt > 1.5 ? 'happy' : 'normal', mouth: 'tongue', pitch: k > 0 && k < 1 ? -0.3 : 0, wag: 24, hop: lt > 2.2 ? 0.3 : 0 });
      camPos = [0.2, 2.2, 9.0]; camTgt = [-1.6, 1.4, -2.0];
      L(() => pill('噌——腿变长了', 540, 1250, 44, ORANGE, '#fff', lt - 0.2));
      L(() => { if (lt > 1.9) { const [x, y] = proj(owner.headG, [0.3, 1.2, 0]); pop('贴贴！', x + 80, y, 70, PINK, lt - 1.9); } });
      if (lt > 1.9) hearts.forEach((h, i) => { if (i > 5) return; h.visible = true; const u = ((lt - 1.9) * 0.6 + i / 6) % 1; h.position.set(-1.6 + Math.sin(i * 2.1) * 0.8, 2.2 + u * 1.8, -2.0); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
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
    case 'm5': {       // 撞天花板. 她只能仰头看
      ceiling.visible = lamp.visible = true;
      const Lg = grow(lt, 1.5, 3.0);
      corgi.root.position.set(-0.3, 0, 0.2); corgi.root.rotation.y = 0.35;
      corgi.update(gt, { L: Lg, ears: lt > 0.7 ? 1 : 0, eyes: lt > 0.75 ? (lt < 1.6 ? 'dot' : 'normal') : 'normal', mouth: lt > 0.75 ? 'o' : 'tongue', tilt: 0.25 * Math.sin(lt * 2), pitch: 0.1 });
      lamp.rotation.z = lt > 0.8 ? 0.35 * Math.sin(lt * 5) * Math.exp(-(lt - 0.8) * 0.8) : 0;
      owner.root.position.set(1.3, 0, 1.0); owner.root.rotation.y = -0.5;
      owner.update(gt, { shock: lt < 1.8, talk: lt > 1.8, headPitch: -0.45, headYaw: 0.4, lookY: -1, reach: lt > 1.8 });
      camPos = [0.6, 1.0, 10.2]; camTgt = [0.0, 2.6, 0]; camera.fov = 40;
      L(() => pop('咚！', 380, 440, 120, '#ff3d6e', lt - 0.8));
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.0, 0]); for (let k = 0; k < 4; k++) { const a = lt * 4 + k * Math.PI / 2; if (lt > 0.9) txt('★', x + 110 * Math.cos(a), y + 30 * Math.sin(a), 44, '#ffe14a', INK, 5); } });
      L(() => { const [x, y] = proj(owner.headG, [0, 1.2, 0]); bubble('快下来！', x, y, lt - 1.8, 42, PINK); });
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
    case 'why': {      // 科普 1: 基因
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      corgi.root.position.set(-0.6, 0, 0); corgi.root.rotation.y = 0.7 + 0.3 * Math.sin(lt * 0.8);
      corgi.update(gt, { L: 0.3, dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), mouth: 'tongue' });
      dna.visible = true; dna.position.set(1.45, 0.1, 0.2); dna.rotation.y = gt * 1.2; dna.scale.setScalar(back(clamp((lt - 0.3) / 0.5)) + 0.001);
      [['Corgi = 威尔士语“矮狗”', '#ffffff', INK], ['多一段 FGF4 基因拷贝', '#ffd34d', INK], ['主要让四肢的长骨变短', '#ffffff', INK], ['身体照常长 → 腰长腿短', PINK, '#fff']]
        .forEach(([s, bg, fg], i) => L(() => pill(s, 540, 270 + i * 112, 40, bg, fg, lt - 0.3 - i * 0.75)));
      camPos = [0, 2.3, 12.5]; camTgt = [0.4, 1.2, 0];
      L(() => { const [x, y] = proj(dna, [0, 3.7, 0]); pop('FGF4', x, y, 58, ORANGE, lt - 1.0); });
      break;
    }
    case 'herd': {     // 科普 2: 腿短是祖传的本事
      outdoors(); field.visible = true; ground.material.color.set('#8fd47e');
      clouds.forEach((c, i) => c.position.set(-12 + i * 5 + ((gt * 0.5) % 5), 9 + (i % 3) * 1.5, -30));
      const cx = lerp(1.6, 0.2, lt / 4.0);
      cows.forEach((c, i) => { c.root.position.set(cx - i * 2.8, 0, i ? -2.8 : 0); c.root.rotation.y = -Math.PI / 2; c.root.scale.setScalar(1.0); });
      const kick = Math.max(0, Math.sin(Math.PI * clamp((lt - 1.2) / 0.6))) + Math.max(0, Math.sin(Math.PI * clamp((lt - 2.7) / 0.6)));
      cows[0].update(gt, { walk: 1, kick }); cows[1].update(gt + 0.7, { walk: 1 });
      corgi.root.position.set(cx + 2.7 + 0.15 * Math.sin(lt * 9), 0, 0.3); corgi.root.rotation.y = -Math.PI / 2 + 0.1 * Math.sin(lt * 4);
      corgi.update(gt, { L: 0.3, walk: 1, run: true, ears: kick, pitch: 0.25 * kick - 0.05, mouth: lt % 1 < 0.4 ? 'o' : 'tongue', eyes: kick > 0.5 ? 'happy' : 'normal', wag: 20 });
      setSun(0, 0, 0, 8);
      camPos = [3.4, 2.3, 16]; camTgt = [2.6, 1.1, 0];
      L(() => pill('咬脚后跟 → 赶牛往前走', 540, 300, 42, '#ffffff', INK, lt - 0.3));
      L(() => { if (kick > 0.2) { const [x, y] = proj(corgi.headPivot, [0, 1.8, 0]); pop('嗖——踢空了！', clamp(x, 280, 800), y, 58, '#ff3d6e', 0.4); } });
      L(() => pill('个子矮 = 天生的躲踢高手', 540, 1270, 42, MINT, '#fff', lt - 2.0));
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

const SHAKE = { m10: 0.06, m20: 0.03, cold: 0.02 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 大场面震屏 (转折后静下来)
  const calmCam = name === 'm20' && lt > TURN;
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = (SHAKE[name] || 0) * (name === 'm10' ? Math.abs(Math.sin(lt * 4.5)) ** 8 * 3 : 1) + (name === 'm5' && lt > 0.75 && lt < 1.2 ? 0.08 : 0);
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
  labels.forEach(f => f());
  if (name === 'cold') {   // 标题卡压在钩子画面上, 结尾倒带
    const a = back((lt - 0.25) / 0.5);
    if (lt > 0.25) {
      ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
      txt('假如柯基的腿', 0, -58, 78, INK); txt('每分钟长一倍', 0, 52, 88, ORANGE); ctx.restore();
    }
    if (lt > 0.7) txt('会发生什么？', 540, 790, 76 * back((lt - 0.7) / 0.4), '#fff', INK, 12);
    if (lt > dur - 0.45) {   // 倒带: 横向错位条纹 + ⏪
      const k = (lt - dur + 0.45) / 0.45, r = rng(Math.floor(gt * 30));
      ctx.fillStyle = `rgba(255,255,255,${0.25 * k})`; ctx.fillRect(0, 0, W, H);
      for (let b = 0; b < 10; b++) { const y = r() * H, h = 10 + r() * 50; ctx.drawImage(out, 0, y, W, h, (r() - 0.5) * 120 * k, y, W, h); }
      txt('⏪', 540, 1150, 150, '#fff', INK, 12);
    }
  }
  if (name === 'm0' && lt < 1.5) pill('⏪ 20分钟前', 540, 150, 40, 'rgba(66,38,63,0.8)', '#fff', lt);
  if (name === 'm20' && lt > TURN) {   // 转折: 画面压暗一点
    ctx.fillStyle = `rgba(20,16,60,${0.28 * smooth((lt - TURN) / 0.8)})`; ctx.fillRect(0, 0, W, H);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不需要长腿', 540, 300, 64, '#ffffff', '#c23f74', 12);
    txt('只需要你弯一下腰', 540, 400, 76, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('你家柯基会自己上沙发吗？', 540, 1500, 52, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1600, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(i, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  const turnFlash = name === 'm20' ? 0 : 1;
  if (lt < 0.15 && i > 0 && turnFlash) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'm20' && lt < 0.15) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
