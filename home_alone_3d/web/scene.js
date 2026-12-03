// 《你不在家的时候，你家猫在干嘛？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主角: G 套配套小猫 "樱桃" (浅粉小鱼猫 + 樱桃红发箍 + 抹茶樱桃领巾); 主人: G 套女生 (外翘短发 + 樱桃卫衣 + 阔腿裤)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles, makeCat } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 时钟起(分钟), 时钟止, 字幕, 英文, 正在, 心情, 红标签]
const hm = (h, m) => h * 60 + m;
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.2, 'door', hm(8, 29), hm(8, 30), '门一关上\n它的一天才开始', 'The door shuts. Its day begins.', '目送你出门', '平静（装的）', '主人：出门了'],
  [2.9, 'parkour', hm(10, 0), hm(10, 12), '10:00 晨练：家具跑酷\n沙发 → 猫爬架 → 冲顶！', '10:00 Morning workout: sofa → cat tree → summit!', '跑酷', '嗨', '主人：不在家'],
  [3.2, 'cup', hm(11, 30), hm(11, 31), '11:30 把你的杯子推下桌\n重力测试：通过！', '11:30 Pushes your mug off the table. Gravity test: passed!', '做实验', '严肃', '主人：不在家'],
  [3.0, 'fridge', hm(12, 15), hm(12, 20), '12:15 打开冰箱\n吃掉你的三文鱼', '12:15 Opens the fridge. Eats your salmon.', '吃午饭', '满足', '主人：不在家'],
  [3.2, 'box', hm(13, 30), hm(13, 45), '13:30 你买的399元猫窝不睡\n偏要钻快递纸箱', '13:30 Skips the ¥399 cat bed. Picks the delivery box.', '钻纸箱', '安心', '主人：不在家'],
  [3.0, 'tv', hm(15, 0), hm(15, 20), '15:00 追剧：小鸟频道\n小鱼干随便吃', '15:00 Binge-watching the Bird Channel. Unlimited snacks.', '追剧', '入迷', '主人：不在家'],
  [3.0, 'bed', hm(16, 0), hm(17, 40), '16:00 困了就睡你的床\n还压着你的卫衣', '16:00 Naps on your bed, right on your hoodie.', '睡觉', 'Zzz', '主人：不在家'],
  [3.2, 'miss', hm(17, 50), hm(17, 50), '17:50 想你了……\n想了整整 5 秒', '17:50 Misses you... for a full 5 seconds.', '想你', '有点想', '主人：不在家'],
  [4.0, 'party', hm(18, 0), hm(18, 25), '18:00 整栋楼的猫\n都来开派对了！', '18:00 Every cat in the building shows up to party!', '开派对', '超嗨', '派对模式'],
  [2.9, 'keys', hm(18, 29), hm(18, 29), '18:29 听到钥匙声\n全体 3 秒撤离！', '18:29 Keys in the door. Everyone out in 3 seconds!', '撤离', '慌', '警报！'],
  [3.6, 'home', hm(18, 30), hm(18, 30), '18:30 你开门回家\n“你怎么才回来呀～”', '18:30 You walk in. "What took you so long?"', '装乖', '无辜', '主人：回来了'],
  [4.4, 'why', 0, 0, '其实猫一天要睡 12～16 小时\n你不在时，它大半天都在睡', 'Cats sleep 12–16 hours a day. While you are out, it naps most of the time.', '', '', ''],
  [4.4, 'warm', 0, 0, '研究发现：分开得越久\n你回家时它越爱呼噜着黏你', 'A study found cats purr and greet more after longer separations.', '', '', ''],
  [3.8, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['原来我不在家是这样', '派对猫！', '我家猫肯定也这样', '监控拍到过！', '哈哈哈哈哈', '杯子：我做错了什么', '帽子好可爱',
  '樱桃会玩', '+1', 'awsl', '三文鱼没了', '纸箱yyds', '399的猫窝哭了', '想了5秒哈哈', '整栋楼都来了', '难怪回家这么乱'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', CHERRY = '#e8455f', MATCHA = '#7dbb7a';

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
const discoLights = ['#ff5fa2', '#5fb8ff', '#ffd34d'].map(c => { const l = new THREE.PointLight(c, 0, 14, 1.2); scene.add(l); return l; });
const fridgeLight = new THREE.PointLight('#e8f6ff', 0, 3.5); scene.add(fridgeLight);
const tvLight = new THREE.PointLight('#9fd6ff', 0, 6); tvLight.position.set(0, 1.85, -2.7); scene.add(tvLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 公寓: 厨房(左) | 客厅(中) | 卧室 + 大门(右)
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
  add(mesh(new THREE.PlaneGeometry(24, 9), std('#f2a7c3'), false, true), 0, 4.5, -3.4);
  const lw = mesh(new THREE.PlaneGeometry(14, 9), std('#b99ae6'), false, true); lw.rotation.y = Math.PI / 2; add(lw, -7.4, 4.5, 3.6);
  // 右墙 (中间开门洞: z 1.2..2.6, 高 3.0)
  const rwM = std('#b99ae6', { side: THREE.DoubleSide });
  for (const [len, h, z, y] of [[4.6, 9, -1.1, 4.5], [8.4, 9, 6.8, 4.5], [1.4, 6, 1.9, 6.0]]) {
    const p = mesh(new THREE.PlaneGeometry(len, h), rwM, false, true); p.rotation.y = -Math.PI / 2; add(p, 7.4, y, z);
  }
  const hall = mesh(new THREE.PlaneGeometry(6, 6), std('#ffe3a8'), false, true); hall.rotation.y = -Math.PI / 2; add(hall, 9.6, 3, 1.9);
  // 踢脚线
  add(box(24, 0.18, 0.06, '#ffffff', 0.02), 0, 0.09, -3.37);
  // 窗户 (卧室, 窗外马卡龙小城)
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), glassMat), 3.4, 2.75, -3.38);
  for (const [w, h, x, y] of [[2.7, 0.16, 3.4, 3.65], [0.16, 1.9, 2.1, 2.75], [0.16, 1.9, 4.7, 2.75], [0.1, 1.7, 3.4, 2.75]]) add(box(w, h, 0.14, '#ffffff', 0.03), x, y, -3.33);
  add(box(2.9, 0.14, 0.7, '#ffffff', 0.04), 3.4, 1.83, -3.1);   // 窗台
}
const curtains = [];
for (const x of [1.75, 5.05]) { const g = new THREE.Group(); add(g, x, 3.8, -3.2); const c = box(0.55, 2.4, 0.12, '#f4889c', 0.05); c.position.y = -1.15; g.add(c); curtains.push(g); }
// 客厅: 电视柜 + 壁挂电视 (靠后墙), 沙发 (面朝电视)
const tvScreen = canvasTex(400, 230, () => {});
{
  add(box(2.8, 0.6, 0.6, '#a98ad8', 0.06), 0, 0.3, -3.05);
  add(box(2.5, 1.45, 0.12, '#2a2232', 0.04), 0, 1.85, -3.3);
  add(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.28), new THREE.MeshBasicMaterial({ map: tvScreen })), 0, 1.85, -3.235);
}
function drawTV(t, mode = 'bird') {
  const g = tvScreen.userData.g, w = 400, h = 230;
  if (mode === 'eq') {   // 派对: 均衡器
    g.fillStyle = '#2a1840'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { const bh = 30 + 150 * Math.abs(Math.sin(t * 7 + i * 1.3)) * (0.5 + 0.5 * Math.sin(t * 3 + i)); g.fillStyle = ['#ff5fa2', '#ffd34d', '#5fb8ff'][i % 3]; g.fillRect(14 + i * 32, h - 20 - bh, 24, bh); }
    g.fillStyle = '#fff'; g.font = `30px ${FONT}`; g.fillText('PARTY MIX', 14, 38);
  } else {
    g.fillStyle = '#8fd0f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#7cc47e'; g.fillRect(0, 170, w, 60);
    g.fillStyle = '#5aae73'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(60 + i * 100, 170, 40, Math.PI, 0); g.fill(); }
    for (let k = 0; k < 2; k++) {
      const x = ((t * 90 + k * 200) % 480) - 40, y = 80 + k * 30 + 14 * Math.sin(t * 6 + k);
      g.fillStyle = k ? '#f28aa8' : '#f2c94c'; g.beginPath(); g.ellipse(x, y, 26, 17, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x - 4, y - 6 + 8 * Math.sin(t * 20 + k), 16, 8, -0.5, 0, 7); g.fill();
      g.fillStyle = '#e8676f'; g.beginPath(); g.moveTo(x + 24, y - 4); g.lineTo(x + 38, y + 2); g.lineTo(x + 24, y + 8); g.fill();
      g.fillStyle = '#222'; g.beginPath(); g.arc(x + 12, y - 5, 3, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(8, 8, 150, 42); g.fillStyle = '#ffffff'; g.font = `30px ${FONT}`; g.fillText('小鸟频道', 16, 40);
  }
  tvScreen.needsUpdate = true;
}
const sofa = new THREE.Group(); add(sofa, 0, 0, 1.3);
{
  const sofaM = std('#7fb6ec');
  add(box(3.0, 0.7, 1.2, sofaM, 0.12), 0, 0.45, 0, sofa);
  add(box(3.0, 1.0, 0.4, sofaM, 0.12), 0, 1.2, 0.5, sofa);
  for (const x of [-1.55, 1.55]) add(box(0.4, 1.1, 1.2, sofaM, 0.12), x, 0.55, 0, sofa);
  for (const x of [-0.7, 0.7]) add(box(1.3, 0.25, 1.0, '#a9d0f5', 0.1), x, 0.92, -0.05, sofa);
  add(box(0.5, 0.5, 0.18, '#ffd76a', 0.08), -1.0, 1.25, 0.25, sofa).rotation.z = 0.2;
}
const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); add(rug, 0, 0.015, -0.8);
// 猫爬架
{
  for (const x of [-2.9, -2.1]) add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.3, 16), std('#b98252')), x, 1.15, -2.6);
  for (const [y, w] of [[0.09, 1.6], [1.25, 1.3], [2.32, 1.5]]) add(box(w, 0.16, 1.0, '#c9b3f0', 0.05), -2.5, y, -2.6);
}
// 厨房: 冰箱 (门可开) + 餐桌
const fridgeDoor = new THREE.Group(); const salmon = new THREE.Group();
{
  const fM = std('#bfe6d8'), inM = std('#f4fbff', { emissive: new THREE.Color('#e8f6ff'), emissiveIntensity: 0.25 });
  const fx = -6.3, fz = -2.5;
  add(box(1.4, 0.12, 1.1, fM, 0.03), fx, 0.06, fz); add(box(1.4, 0.12, 1.1, fM, 0.03), fx, 2.94, fz);
  for (const sx of [-1, 1]) add(box(0.1, 3.0, 1.1, fM, 0.03), fx + sx * 0.65, 1.5, fz);
  add(box(1.3, 2.9, 0.08, inM, 0.01), fx, 1.5, fz - 0.5);
  for (const y of [0.85, 1.65, 2.3]) add(box(1.2, 0.04, 0.95, std('#d8f0ff', { transparent: true, opacity: 0.8 }), 0.01), fx, y, fz);
  add(box(0.28, 0.55, 0.28, '#ffffff', 0.03), fx + 0.35, 1.95, fz - 0.15);   // 牛奶
  add(box(0.26, 0.2, 0.2, '#86bdf0', 0.03), fx + 0.38, 2.24, fz - 0.15);
  for (let i = 0; i < 3; i++) add(mesh(new THREE.SphereGeometry(0.09, 12, 8), std('#fff6ea')), fx - 0.35 + i * 0.2, 1.76, fz);
  add(mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.05, 24), std('#ffffff')), fx, 0.9, fz + 0.15);
  // 三文鱼 (橙色 + 白纹)
  const sTex = canvasTex(128, 64, (g) => { g.fillStyle = '#ff8a5c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#ffe1cf'; g.lineWidth = 5; for (let x = -40; x < 160; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 64); g.stroke(); } });
  for (let i = 0; i < 3; i++) { const s = mesh(rbox(0.22, 0.1, 0.34, 0.03), std('#ffffff', { map: sTex })); s.position.set(-0.22 + i * 0.22, 0, 0); s.rotation.y = 0.15 * (i - 1); salmon.add(s); }
  add(salmon, fx, 0.98, fz + 0.15);
  add(fridgeDoor, fx - 0.7, 0, fz + 0.58);
  const d = box(1.4, 2.9, 0.14, std('#a8dcc9'), 0.05); d.position.set(0.7, 1.5, 0); fridgeDoor.add(d);
  const hd = box(0.08, 0.9, 0.1, '#ffffff', 0.03); hd.position.set(1.25, 1.6, 0.1); fridgeDoor.add(hd);
  const mag = box(0.22, 0.22, 0.04, CHERRY, 0.04); mag.position.set(0.5, 2.3, 0.08); fridgeDoor.add(mag);
  fridgeLight.position.set(fx, 1.5, fz + 0.2);
}
const table = new THREE.Group(); add(table, -4.3, 0, 0.6);
{
  add(box(2.6, 0.12, 1.3, '#f2d2a9', 0.04), 0, 1.2, 0, table);
  for (const [x, z] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]]) add(box(0.12, 1.15, 0.12, '#c99b6e', 0.03), x, 0.58, z, table);
}
const cup = new THREE.Group(); room.add(cup);
{
  const cm = std(MATCHA);
  add(mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 20), cm), 0, 0.15, 0, cup);
  const hnd = mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16), cm); hnd.rotation.y = Math.PI / 2; add(hnd, 0, 0.16, 0.15, cup);
  add(mesh(new THREE.SphereGeometry(0.035, 10, 8), std(CHERRY)), 0.13, 0.17, 0.0, cup).scale.set(0.3, 1, 1);
}
// 纸箱 + 399 猫窝
const cardboard = new THREE.Group(); add(cardboard, -1.9, 0, 2.6);
{
  const cb = std('#d9a86c'), cbIn = std('#b98652');
  add(box(1.3, 0.06, 1.1, cbIn, 0.01), 0, 0.03, 0, cardboard);
  for (const sx of [-1, 1]) add(box(0.06, 0.8, 1.1, cb, 0.01), sx * 0.62, 0.4, 0, cardboard);
  for (const sz of [-1, 1]) add(box(1.3, 0.8, 0.06, cb, 0.01), 0, 0.4, sz * 0.52, cardboard);
  for (const sz of [-1, 1]) { const f = add(box(1.3, 0.04, 0.45, cb, 0.01), 0, 0.8, sz * 0.72, cardboard); f.rotation.x = sz * 0.5; }
  add(box(0.5, 0.04, 0.3, '#ffffff', 0.01), 0.15, 0.6, 0.555, cardboard).rotation.x = -0.02;
  add(box(1.3, 0.12, 0.02, '#c98e4e', 0.0), 0, 0.82, 0.555, cardboard);
}
const catBed = new THREE.Group(); add(catBed, 0.5, 0, 2.8);
{
  add(mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.14, 32), std('#f4889c')), 0, 0.07, 0, catBed);
  const ring = mesh(new THREE.TorusGeometry(0.66, 0.2, 14, 32), std('#ffc2d6')); ring.rotation.x = Math.PI / 2; add(ring, 0, 0.26, 0, catBed);
  add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 32), std('#fff6ea')), 0, 0.17, 0, catBed);
  add(mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#ffd76a')), 0.3, 0.6, 0.58, catBed);
}
// 卧室: 床 + 你的卫衣
const bed = new THREE.Group(); add(bed, 5.4, 0, -2.0);
{
  add(box(2.1, 0.5, 2.6, '#c99b6e', 0.06), 0, 0.25, 0, bed);
  add(box(2.1, 1.3, 0.16, '#c99b6e', 0.06), 0, 0.65, -1.3, bed);
  add(box(2.0, 0.3, 2.5, '#fff6ea', 0.08), 0, 0.65, 0, bed);
  add(box(1.3, 0.22, 0.55, '#ffffff', 0.1), 0, 0.9, -0.9, bed);
  add(box(2.06, 0.12, 1.2, '#c9b3ee', 0.05), 0, 0.84, 0.66, bed);
  const hood = new THREE.Group(); add(hood, -0.1, 0.84, -0.15, bed); hood.rotation.y = 0.25;
  add(box(0.95, 0.08, 0.8, std(MATCHA), 0.03), 0, 0, 0, hood);
  for (const sx of [-1, 1]) { const s = add(box(0.75, 0.07, 0.22, std(MATCHA), 0.03), sx * 0.72, 0, 0.1, hood); s.rotation.y = sx * 0.4; }
  add(box(0.95, 0.09, 0.08, '#ffffff', 0.02), 0, 0, 0.42, hood);
  for (let i = 0; i < 3; i++) add(mesh(new THREE.SphereGeometry(0.05, 8, 6), std(CHERRY)), -0.25 + i * 0.25, 0.05, -0.1 + (i % 2) * 0.2, hood);
}
// 大门 (右墙)
const doorPiv = new THREE.Group(); add(doorPiv, 7.34, 0, 1.2);
{
  const d = box(0.1, 3.0, 1.4, std('#f6c77a'), 0.04); d.position.set(0, 1.5, 0.7); doorPiv.add(d);
  const k = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#ffd76a', { metalness: 0.5, roughness: 0.3 })); k.position.set(-0.09, 1.45, 1.22); doorPiv.add(k);
  for (const [h, z, y] of [[3.15, 1.15, 1.55], [3.15, 2.65, 1.55]]) add(box(0.16, h, 0.1, '#ffffff', 0.03), 7.36, y, z);
  add(box(0.16, 0.12, 1.6, '#ffffff', 0.03), 7.36, 3.08, 1.9);
  add(box(0.04, 0.6, 0.9, '#fff', 0.02), 7.36, 4.3, 1.9);
}
const doorMat = mesh(new THREE.PlaneGeometry(1.2, 0.8), std('#f4889c'), false, true); doorMat.rotation.x = -Math.PI / 2; add(doorMat, 6.7, 0.012, 1.9);
// 派对: 迪斯科球 + 彩旗 + 彩纸
const party = new THREE.Group(); scene.add(party);
const discoBall = new THREE.Group(); add(discoBall, 0, 3.7, -0.8, party);
{
  const tile = canvasTex(256, 128, (g, w, h) => { const r = rng(4); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const v = 150 + r() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v + 20 > 255 ? 255 : v + 20})`; g.fillRect(x, y, 15, 15); } });
  add(mesh(new THREE.SphereGeometry(0.42, 24, 16), std('#ffffff', { map: tile, metalness: 0.9, roughness: 0.2, emissive: new THREE.Color('#ffffff'), emissiveMap: tile, emissiveIntensity: 0.5 })), 0, 0, 0, discoBall);
  add(box(0.03, 1.2, 0.03, '#ddd', 0.01), 0, 0.8, 0, discoBall);
  const cols = ['#ff5fa2', '#ffd34d', '#5fb8ff', '#7cc98f', '#b28cff'];
  for (let i = 0; i < 15; i++) {
    const x = -5.6 + i * 0.8, y = 4.3 - 0.35 * Math.sin(Math.PI * (i % 5) / 4);
    const f = mesh(new THREE.ConeGeometry(0.22, 0.42, 3), std(cols[i % 5], { emissive: new THREE.Color(cols[i % 5]), emissiveIntensity: 0.2 })); f.rotation.set(Math.PI, 0, 0); f.scale.z = 0.2;
    add(f, x, y, -3.3, party);
  }
}
const confetti = []; {
  const r = rng(77), cols = ['#ff5fa2', '#ffd34d', '#5fb8ff', '#7cc98f', '#b28cff', '#ffffff'];
  for (let i = 0; i < 80; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide }));
    m.userData = { x: (r() - 0.5) * 8, z: -2.5 + r() * 4, ph: r() * 10, sp: 0.6 + r() * 0.6 }; party.add(m); confetti.push(m);
  }
}
// 地上剩下的派对痕迹 (回家那段)
const mess = new THREE.Group(); room.add(mess);
{
  const r = rng(12), cols = ['#ff5fa2', '#ffd34d', '#5fb8ff', '#7cc98f', '#b28cff'];
  for (let i = 0; i < 40; i++) { const m = mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshBasicMaterial({ color: cols[i % 5], side: THREE.DoubleSide }), false, false); m.rotation.set(-Math.PI / 2, 0, r() * 6); add(m, 2.0 + r() * 4.2, 0.01, 0.4 + r() * 3.4, mess); }
}
const leftHat = new THREE.Group(); add(leftHat, 4.3, 0.04, 3.4);
{
  const c = mesh(new THREE.ConeGeometry(0.26, 0.62, 16), std('#5fb8ff')); c.rotation.z = 1.35; c.position.y = 0.22; leftHat.add(c);
}

// 角色
const cat = makeCatFor('G', { maxTails: 1 }); scene.add(cat.root);
const girl = makeGirl('G'); scene.add(girl.root);
const FRIENDS = [
  { colors: { head: '#d7d0f2', body: '#cbc2ee', ear: '#9c8ad8', earIn: '#efe9ff', paw: '#d7d0f2', tail: '#bdb2e8', tip: '#8f7cd0' }, hat: ['#5fb8ff', '#ffffff'] },
  { colors: { head: '#fff3c4', body: '#ffeaa6', ear: '#f2c94c', earIn: '#fff8de', paw: '#fff3c4', tail: '#ffe08a', tip: '#e8b83a' }, hat: ['#ff5fa2', '#ffd34d'] },
  { colors: { head: '#cfeee0', body: '#bfe6d3', ear: '#6fc39b', earIn: '#ecfff5', paw: '#cfeee0', tail: '#ade0c6', tip: '#5fae86' }, hat: ['#b28cff', '#ffffff'] },
  { colors: { head: '#c9d6e6', body: '#b8c7da', ear: '#7d93b3', earIn: '#eef3fa', paw: '#c9d6e6', tail: '#a9bad0', tip: '#6c83a6' }, hat: ['#ffd34d', '#5fb8ff'] },
].map((f, i) => { const c = makeCat({ ...f, pattern: false, maxTails: 1, blinkPh: i * 0.7 }); c.root.scale.setScalar(0.8); scene.add(c.root); return c; });
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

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
function bubble(s, x, y, size, age, tailDir = 1) {   // 白色对话气泡 + 小尾巴
  if (age < 0) return;
  const k = back(age / 0.35); y += 6 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.9;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); ctx.moveTo(tailDir * 20, h / 2 - 2); ctx.lineTo(tailDir * 60, h / 2 + 46); ctx.lineTo(tailDir * 70, h / 2 - 2); ctx.closePath();
  ctx.stroke(); ctx.fill(); txt(s, 0, 2, size, INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const fmt = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

function drawHUD(sc, lt, dur, gt) {
  const [, name, c0, c1, , , doing, mood, tag] = sc;
  if (!doing) return;
  const m = lerp(c0, c1, smooth(clamp(lt / (dur * 0.85))));
  const x = 34, y = 200;
  txt('独自在家', x, y, 46, '#fff', INK, 8, 'left');
  txt('H O M E   A L O N E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const s = fmt(m), ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  // 冒号闪烁
  txt((gt % 1) < 0.5 ? s : s.replace(':', ' '), x, y + 112, ns, '#fff', INK, 10, 'left');
  const away = Math.max(0, m - hm(8, 30));
  [`已独自 ${Math.floor(away / 60)}小时${Math.floor(away % 60)}分`, `正在：${doing}`, `心情：${mood}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const good = name === 'home';
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
  ctx.fillStyle = good ? MINT : (name === 'party' ? LAV : CHERRY); ctx.beginPath(); ctx.roundRect(x, y + 318, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 343, 30, '#fff');
}
function nameTag(lt) {   // 右上角名字牌
  const a = back(clamp(lt / 0.4));
  ctx.save(); ctx.translate(W - 190, 120); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-150, -46, 300, 92, 46); ctx.fill();
  ctx.fillStyle = CHERRY; ctx.beginPath(); ctx.arc(-102, -2, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; for (const [dx, dy, r] of [[-102, 6, 11], [-114, -10, 5.5], [-102, -16, 5.5], [-90, -10, 5.5]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
  txt('樱桃', 10, 2, 50, INK); txt('ღ', 102, 0, 40, CHERRY);
  ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.party], end = STARTS[IDX.keys] + 1.0;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 640 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function confetti2D(gt, t0) {   // 屏幕上飘的彩纸
  const r = rng(5), cols = ['#ff5fa2', '#ffd34d', '#5fb8ff', '#7cc98f', '#b28cff'];
  for (let i = 0; i < 60; i++) {
    const x = r() * W, sp = 250 + r() * 300, ph = r() * 6, y = ((gt - t0) * sp + r() * H) % (H + 100) - 50;
    ctx.save(); ctx.translate(x + 30 * Math.sin(gt * 2 + ph), y); ctx.rotate(gt * 4 + ph); ctx.fillStyle = cols[i % 5]; ctx.fillRect(-12, -6, 24, 12); ctx.restore();
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const faceTo = (dx, dz) => Math.atan2(dx, dz);
// 镜头: pos/tgt + fov, roll(荷兰角), hand(手持强度), punch(切场景冲进去), dof(景深对焦点), sunOff(太阳方位)
let CAM;
function shot(pos, tgt, o = {}) { CAM = { pos, tgt, fov: 38, roll: 0, hand: 1, punch: true, dof: null, ap: 0.0025, shake: 0, sunOff: null, ...o }; }
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

function setup(name, lt, dur, gt, rl) {
  room.visible = true; table.visible = true; cup.visible = true; party.visible = false; stage.visible = false; sofa.visible = true; mess.visible = false; leftHat.visible = false;
  cat.root.visible = true; girl.root.visible = false; FRIENDS.forEach(f => f.root.visible = false); hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); cat.bodyPivot.rotation.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(0.85);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  discoLights.forEach(l => l.intensity = 0); fridgeLight.intensity = 0; bloom.strength = 0.18;
  setSky('#79b6f0', '#cfe6fb'); glassMat.color.set('#ffffff');
  fridgeDoor.rotation.y = 0; doorPiv.rotation.y = 0;
  salmon.scale.setScalar(1); salmon.visible = true;
  cup.position.set(-3.2, 1.26, 0.6); cup.rotation.set(0, 0, 0);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 1.7 + i); });
  drawTV(gt, name === 'party' ? 'eq' : 'bird');
  shot([0.5, 3.0, 9.5], [0, 1.3, -0.5]); tvLight.intensity = 0;
  switch (name) {
    case 'title': {
      cat.root.position.set(1.0, 0, 0.0); cat.root.rotation.y = -0.35;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      girl.root.visible = true; girl.root.position.set(-1.1, 0, -0.5); girl.root.rotation.y = 0.35; girl.update(lt, { wave: true });
      { const e = smooth(lt / 2.4); shot([0, lerp(8.5, 2.8, e), lerp(7, 12.5, e)], [0, lerp(0.3, 1.7, e), 0], { punch: false, hand: 0.4 }); }
      break;
    }
    case 'door': {     // 主人挥手出门, 门关上; 猫先目送, 然后转头开心
      girl.root.visible = true;
      const go = smooth((lt - 0.7) / 1.0);
      girl.root.position.set(lerp(5.6, 8.6, go), 0, 1.9);
      girl.root.rotation.y = lt < 0.7 ? -0.9 : lerp(-0.9, Math.PI / 2, smooth((lt - 0.5) / 0.3));
      girl.update(lt, { wave: lt < 0.8, walk: go > 0 && go < 1 });
      const shut = smooth((lt - 1.6) / 0.35);
      doorPiv.rotation.y = lerp(-1.4, 0, shut);
      const turn = smooth((lt - 2.1) / 0.25);
      cat.root.position.set(3.5, 0, 4.2); cat.root.rotation.y = lerp(2.4, 0.5, turn);
      cat.update(gt, { yaw: lerp(0.1, 0, turn), eyes: turn > 0.5 ? 'happy' : 'normal', hop: turn > 0.5 ? 1 : 0, look: turn > 0.5 ? 0 : 0.3 });
      if (lt < 2.0) {   // A: 低机位过肩, 猫的背影 + 门口的主人
        const k = smooth(lt / 2.0);
        shot(lerp3([1.9, 1.8, 7.9], [2.3, 1.8, 7.3], k), [6.0, 1.9, 1.9], { fov: 45 });
      } else {          // B: 硬切正面中近景, 猫回头
        shot(lerp3([6.0, 1.55, 8.8], [5.7, 1.5, 8.2], smooth((lt - 2.0) / 1.2)), [3.5, 1.2, 4.2], { fov: 36, punch: false, dof: [3.5, 1.3, 4.5], shake: lt < 2.15 ? 0.04 : 0 });
      }
      L(() => { const [x, y] = projW(7.3, 3.4, 1.9); pop('砰！', x - 40, y, 90, CHERRY, lt - 1.9); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.5, 0]); bubble('自由啦！', x, y, 50, lt - 2.3, -1); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); if (lt < 1.4) bubble('乖乖在家哦～', x, y, 40, lt - 0.1, -1); });
      break;
    }
    case 'parkour': {  // 地板 → 沙发座 → 沙发背 → 猫爬架中层 → 顶层
      const P = [[2.4, 0, -0.4], [0.6, 1.05, 1.15], [-0.8, 1.7, 1.75], [-2.5, 1.33, -2.5], [-2.5, 2.4, -2.5]];
      const T = [0.15, 0.75, 1.3, 1.95, 2.45];
      let k = 0; while (k < 3 && lt > T[k + 1]) k++;
      const u = clamp((lt - T[k]) / (T[k + 1] - T[k]));
      const a = P[k], b = P[k + 1], e = smooth(u);
      const p = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(Math.PI * u) * 0.9, lerp(a[2], b[2], e)];
      if (lt > T[4]) { p[0] = b[0]; p[1] = P[4][1]; p[2] = P[4][2]; }
      cat.root.position.set(...p);
      cat.root.rotation.y = lt > T[4] ? 0.4 : faceTo(b[0] - a[0], b[2] - a[2]);
      cat.bodyPivot.rotation.x = lt > T[4] ? 0 : -0.35 * Math.cos(Math.PI * u);
      cat.update(gt, { walk: lt > T[4] ? 0 : 1, ears: 0.5, eyes: lt > T[4] ? 'happy' : 'normal', hop: lt > T[4] ? 0.6 : 0 });
      {   // 跟拍: 目标略滞后于猫; 冲顶时机位降低成仰拍英雄镜头
        const at = (l) => { let kk = 0; while (kk < 3 && l > T[kk + 1]) kk++; const uu = clamp((l - T[kk]) / (T[kk + 1] - T[kk])), ee = smooth(uu), A = P[kk], B = P[kk + 1];
          return l > T[4] ? P[4] : [lerp(A[0], B[0], ee), lerp(A[1], B[1], ee) + Math.sin(Math.PI * uu) * 0.9 * (l > T[0] ? 1 : 0), lerp(A[2], B[2], ee)]; };
        const q = at(lt - 0.15), hero = smooth((lt - 2.35) / 0.35);
        const tgt = [q[0], q[1] + 0.9 + hero * 0.3, q[2]];
        const off = lerp3([2.6, 1.6, 9.0], [1.2, -1.4, 5.8], hero);
        shot([tgt[0] + off[0], tgt[1] + off[1], tgt[2] + off[2]], tgt, { fov: 40, hand: 1.3 });
      }
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); if (lt > T[1]) pop('+1', x + 90, y, 64, MINT, lt - T[1]); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); if (lt > T[3]) pop('+1', x + 90, y - 60, 64, MINT, lt - T[3]); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('冲顶！', x, y, 84, CHERRY, lt - T[4]); });
      L(() => {   // 速度线
        if (lt > T[4]) return;
        const [x, y] = proj(cat.root, [0, 0.8, 0]);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) { const yy = y - 80 + i * 40, l = 80 + 40 * Math.sin(gt * 20 + i); ctx.beginPath(); ctx.moveTo(x + 120 + i * 10, yy); ctx.lineTo(x + 120 + i * 10 + l, yy); ctx.stroke(); }
      });
      break;
    }
    case 'cup': {      // 在餐桌上推杯子
      cat.root.position.set(-4.15, 1.26, 0.6); cat.root.rotation.y = Math.PI / 2;
      const push = smooth((lt - 0.7) / 0.6);
      const fall = clamp((lt - 1.3) / 0.5);
      let cx = lerp(-3.3, -2.95, push), cy = 1.26, rz = 0;
      if (lt > 1.3) { cx = -2.95 + 0.5 * fall; cy = Math.max(0, 1.26 - 1.26 * fall * fall); rz = -fall * 2.4; }
      if (lt > 1.8) { const b2 = (lt - 1.8); cy = 0.25 * Math.max(0, Math.sin(b2 * 9)) * Math.exp(-b2 * 4); cx = -2.45 + 0.2 * (1 - Math.exp(-b2 * 3)); rz = -Math.PI / 2; }
      cup.position.set(cx, cy, 0.6); cup.rotation.z = rz;
      const glance = lt > 0.85 && lt < 1.2;   // 推杯子前看一眼镜头 (打破第四面墙)
      cat.update(gt, { paw: lt > 0.5 && lt < 1.4 ? 1.2 + 0.3 * Math.sin(lt * 12) : 0, yaw: glance ? -0.9 : lt > 1.3 ? -0.4 : 0.1, pitch: lt > 1.3 ? 0.35 : 0.1, look: glance ? -1 : lt > 1.3 ? -0.6 : 0.6, lookY: lt > 1.3 ? 1 : 0 });
      if (lt < 1.3) shot(lerp3([-1.8, 2.0, 6.6], [-2.0, 1.95, 6.0], lt / 1.3), [-3.35, 1.6, 0.6], { fov: 34, dof: [-3.3, 1.5, 0.6] });     // A: 桌面特写
      else if (lt < 1.85) shot([-1.4, 1.8, 5.6], [cup.position.x, cup.position.y + 0.3, 0.6], { fov: 34, punch: false, hand: 0.6 });  // B: 慢动作, 摇镜跟着杯子掉
      else shot([-1.5, 5.6, 5.6], [-2.8, 0.7, 0.6], { fov: 44, punch: false, shake: lt < 2.0 ? 0.05 : 0 });                         // C: 俯拍结果
      L(() => { const [x, y] = proj(cup, [0, 0.5, 0]); pop('啪嗒', x, y, 70, LAV, lt - 1.85); });
      L(() => pill('重力测试：通过 ✓', 540, 1300, 50, MINT, '#fff', lt - 2.0));
      L(() => { if (lt > 1.3 && lt < 1.85) pill('慢动作 ×0.5', 840, 640, 34, 'rgba(66,38,63,0.8)', '#fff', rl - 1.3); });
      break;
    }
    case 'fridge': {   // 冰箱门开了, 吃三文鱼
      const open = smooth((lt - 0.3) / 0.5);
      fridgeDoor.rotation.y = -1.9 * open; table.visible = false; cup.visible = false; fridgeLight.intensity = 3.0 * open;
      hemi.intensity = lerp(0.2, 1.5, open); sun.intensity = lerp(0.2, 2.3, open);
      const lean = smooth((lt - 1.0) / 0.4);
      cat.root.position.set(-6.25, 0, lerp(1.8, 1.1, lean)); cat.root.rotation.y = Math.PI;
      const eat = clamp((lt - 1.1) / 1.6);
      salmon.scale.set(1 - 0.75 * eat, 1, 1 - 0.5 * eat);
      cat.update(gt, { paw: lt < 0.8 ? 1.4 + 0.2 * Math.sin(lt * 10) : 0, chew: eat > 0 && eat < 1, eyes: eat > 0.3 ? 'happy' : 'normal', pitch: 0.12 + 0.15 * lean, yaw: 0, look: 0, lookY: 0.6, mouth: lt > 0.5 && lt < 1.0 ? 'o' : undefined });
      shot([-6.3, 1.22, -2.82], [-6.25, 1.12, 0.5], { fov: 64, punch: false, hand: 0.5 });   // 冰箱里往外看的主观镜头
      L(() => pill('冰箱内部视角', 860, 250, 32, 'rgba(66,38,63,0.8)', '#fff', lt - 0.2));
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('三文鱼！', 540, 560, 84, '#ff7a45', lt - 0.9); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); if (eat > 0.1) pop('吧唧吧唧', 760, 1250 + 10 * Math.sin(gt * 9), 56, CHERRY, lt - 1.3); });
      break;
    }
    case 'box': {      // 掉进纸箱; 旁边 399 元猫窝冷冷清清
      cat.root.position.set(-1.9, 0.08, 2.75); cat.root.rotation.y = 0.15;
      const rv = smooth((lt - 1.45) / 0.9);
      cat.update(gt, { dropY: drop(lt - 0.2) * 0.8 + (lt < 0.2 ? 4 : 0), eyes: lt > 1.0 ? 'happy' : 'normal', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.12, pitch: lerp(-0.7, 0, rv), lookY: lerp(-1, 0, rv) });
      sofa.visible = false;
      shot(lerp3([-1.9, 10.0, 3.9], [1.0, 3.8, 11.0], rv), lerp3([-1.9, 0.3, 2.75], [-0.6, 0.5, 2.7], rv), { fov: 38, punch: false, hand: 0.5 });   // 正俯拍 → 升降摇出猫窝 (揭示)
      L(() => { const [x, y] = proj(catBed, [0, 1.0, 0]); pill('¥399 猫窝', x, y, 40, LAV, '#fff', lt - 1.9); });
      L(() => { const [x, y] = proj(catBed, [0, 1.6, 0]); pop('使用次数：0', x, y - 40, 46, '#7a6b8a', lt - 2.2); });
      L(() => { const [x, y] = proj(cardboard, [0, 2.3, 0]); pill('快递纸箱 · 满分 ✓', x, y, 42, MINT, '#fff', lt - 0.9); });
      break;
    }
    case 'tv': {       // 背影追剧, 然后转身, 嘴里嚼着小鱼干
      cat.root.position.set(0, 0.95, 1.1);
      cat.root.rotation.y = Math.PI;
      const rev = lt >= 1.5, glance = lt > 2.2;
      cat.update(gt, { yaw: glance ? 0 : 0.25 * Math.sin(lt * 3.5), look: glance ? 0 : Math.sin(lt * 3.5), chew: rev, eyes: glance ? 'happy' : 'normal', tilt: 0.1, lookY: -0.2 });
      if (!rev) shot(lerp3([1.2, 3.0, 6.4], [1.0, 2.9, 5.6], lt / 1.5), [0, 1.9, -3.2], { fov: 36 });   // A: 过肩, 猫的剪影 + 大电视
      else {   // B: 反打, 电视光打在脸上
        tvLight.intensity = 3.5 + 1.5 * Math.sin(gt * 13) * Math.sin(gt * 3.1); tvLight.color.set(Math.sin(gt * 2.3) > 0 ? '#a9dcff' : '#fff0a8');
        shot(lerp3([0.8, 2.5, -3.0], [0.6, 2.45, -2.7], (lt - 1.5) / 1.5), [0, 2.0, 1.0], { fov: 58, punch: false, dof: [0, 2.1, 1.3], ap: 0.004 });
      }
      L(() => { if (lt < 1.5) { const [x, y] = projW(0, 2.75, -3.2); pill('小鸟频道 · 24 小时直播', x, y - 30, 38, SKY, '#fff', lt - 0.3); } });
      L(() => pop('小鱼干 ×∞', 540, 1260, 70, '#ff7a45', lt - 2.3));
      L(() => {   // 反打时嘴边飞出的小鱼干 (2D)
        if (!rev) return;
        for (let i = 0; i < 3; i++) { const u = ((lt - 1.5) * 1.2 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u); ctx.translate(300 + i * 240, 1150 - u * 260); ctx.rotate(u * 4 + i); ctx.fillStyle = '#f39a5d'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 14, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(46, -14); ctx.lineTo(46, 14); ctx.fill(); ctx.restore(); }
      });
      break;
    }
    case 'bed': {      // 睡你的床 + 卫衣; 时间快进, 夕阳
      const ff = clamp(lt / dur);
      sun.color.set(new THREE.Color('#fff0e0').lerp(new THREE.Color('#ffb27a'), ff)); hemi.color.set(new THREE.Color('#fff2f6').lerp(new THREE.Color('#ffd9c4'), ff));
      cat.root.position.set(5.3, 0.62, -1.35); cat.root.rotation.y = 0.2;
      cat.bodyPivot.rotation.x = 0;
      cat.update(gt, { eyes: 'closed', ears: 0.25, pitch: 0.1, tilt: 0.25 + 0.04 * Math.sin(gt * 1.5), yaw: -0.1, mouth: 'w' });
      cat.bodyPivot.scale.y *= 0.88 + 0.03 * Math.sin(gt * 1.6);
      { const a = lerp(-0.55, 0.45, lt / dur), sa = lerp(0.3, 2.6, ff);   // 延时摄影: 稳定环绕 + 太阳划过, 影子跟着转
        shot([5.3 + 7.5 * Math.sin(a), 5.2, -1.5 + 7.5 * Math.cos(a)], [5.3, 0.95, -1.6], { fov: 38, hand: 0, sunOff: [6 * Math.cos(sa), lerp(9, 4, ff), 6 * Math.sin(sa) + 2] }); }
      L(() => { const [x, y] = proj(cat.root, [0.5, 2.0, 0]); ['Z', 'z', 'Z'].forEach((s, i) => { const u = (gt * 0.6 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(s, x + 40 + u * 90, y - u * 160, 50 + i * 12, '#ffffff', LAV, 8); ctx.globalAlpha = 1; }); });
      L(() => { const [x, y] = projW(4.2, 1.1, -1.4); pill('你的卫衣', x, y, 38, MATCHA, '#fff', lt - 0.6); });
      L(() => pill('快进 ×600 ▶▶', 800, 620, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 0.2));
      break;
    }
    case 'miss': {     // 窗台上望着窗外, 想你 5 秒
      glassMat.color.set('#ffd2b8');
      sun.color.set('#ffc49a'); hemi.color.set('#ffe0d0');
      cat.root.position.set(3.0, 1.9, -3.05); cat.root.rotation.y = -Math.PI / 2 + 0.25;
      const count = clamp((lt - 0.6) / 2.0);
      cat.update(gt, { yaw: count < 1 ? -0.7 : 0.35, pitch: -0.1, look: count < 1 ? -1 : -0.8, ears: count < 1 ? 0.4 : 0, eyes: lt > 2.7 ? 'happy' : 'normal' });
      if (lt < 2.6) shot(lerp3([-2.7, 3.3, 4.0], [-1.7, 3.1, 2.8], smooth(lt / 2.6)), [3.6, 2.6, -3.1], { fov: 36, dof: [3.0, 2.6, -3.0], hand: 0.6 });   // 三分法 + 慢推, 孤单
      else { const z = smooth((lt - 2.6) / 0.12); shot([-1.7, 3.1, 2.8], [2.75, 2.95, -2.95], { fov: lerp(36, 20, z), punch: false, hand: 1.6 }); }      // 急推 (crash zoom)
      L(() => {   // 思考泡泡 + 主人头像
        if (lt < 0.4 || count >= 1) return;
        const k = back((lt - 0.4) / 0.35), [x, y0] = proj(cat.root, [0, 2.4, 0.4]), y = Math.max(y0, 640);
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        for (const [dx, dy, r] of [[20, -20, 14], [50, -70, 22]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r * k, 0, 7); ctx.fill(); ctx.stroke(); }
        const bx = x + 60, by = y - 240;
        ctx.beginPath(); ctx.ellipse(bx, by, 190 * k, 130 * k, 0, 0, 7); ctx.fill(); ctx.stroke();
        if (k > 0.8) {   // 简笔画主人: 外翘短发 + 樱桃发箍
          ctx.fillStyle = '#3b2a2c'; ctx.beginPath(); ctx.roundRect(bx - 60, by - 70, 120, 110, 26); ctx.fill();
          ctx.fillStyle = '#f9d6c0'; ctx.beginPath(); ctx.roundRect(bx - 45, by - 48, 90, 80, 16); ctx.fill();
          ctx.fillStyle = CHERRY; ctx.fillRect(bx - 62, by - 64, 124, 12); ctx.beginPath(); ctx.arc(bx + 34, by - 70, 9, 0, 7); ctx.arc(bx + 50, by - 68, 9, 0, 7); ctx.fill();
          ctx.fillStyle = '#2b1820'; for (const ex of [-18, 18]) { ctx.beginPath(); ctx.arc(bx + ex, by - 12, 7, 0, 7); ctx.fill(); }
          ctx.strokeStyle = '#d2556f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bx, by + 6, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
          txt('♥', bx + 120, by - 70, 50, CHERRY);
        }
      });
      L(() => {   // 倒计时 5 → 0
        if (lt < 0.6) return;
        const n = Math.max(0, 5 - Math.floor(count * 5)), u = (count * 5) % 1;
        if (count < 1) txt(`想你倒计时 ${n}`, 760, 1240, 56 * (1 + 0.15 * (1 - u)), '#ffffff', INK, 10);
      });
      L(() => pop('好了，不想了！', 540, 1230, 70, CHERRY, lt - 2.65));
      break;
    }
    case 'party':
    case 'keys': {
      const keys = name === 'keys';
      party.visible = true; sofa.visible = false;
      const lightsOn = keys ? smooth((lt - 0.5) / 0.3) : 0;
      hemi.intensity = lerp(0.6, 1.5, lightsOn); sun.intensity = lerp(0.5, 2.3, lightsOn); hemi.color.set('#e9d8ff'); bloom.strength = lerp(0.45, 0.18, lightsOn);
      discoLights.forEach((l, i) => { l.intensity = 9 * (1 - lightsOn) * (0.6 + 0.4 * Math.sin(gt * 8 + i * 2)); const a = gt * 1.6 + i * 2.1; l.position.set(3 * Math.cos(a), 3.2, -0.8 + 2.4 * Math.sin(a)); });
      discoBall.rotation.y = gt * 1.5;
      confetti.forEach(c => { const d = c.userData; const y = 4.2 - ((gt * d.sp + d.ph) % 4.2); c.visible = !keys || lt < 0.6; c.position.set(d.x + 0.3 * Math.sin(gt * 2 + d.ph), y, d.z); c.rotation.set(gt * 3 + d.ph, gt * 2, d.ph); });
      const spots = [[-1.9, 0, -1.4], [1.9, 0, -1.4], [-1.2, 0, 0.6], [1.3, 0, 0.6]];
      FRIENDS.forEach((f, i) => {
        f.root.visible = true;
        const [x, y, z] = spots[i];
        let px = x, py = y, pz = z, ry = 0.35 * Math.sin(gt * 3 + i) + (x < 0 ? 0.3 : -0.3), dropIn = keys ? 0 : drop(lt - i * 0.25);
        if (!keys && lt < i * 0.25) { f.root.visible = false; return; }
        let flee = 0;
        if (keys) { flee = smooth((lt - 0.6 - i * 0.18) / 0.55); px = lerp(x, 3.4, flee); py = lerp(0, 2.0, flee) + Math.sin(Math.PI * flee) * 1.0; pz = lerp(z, -3.4, flee); ry = faceTo(3.4 - x, -3.4 - z); if (flee >= 1) f.root.visible = false; }
        f.root.position.set(px, py, pz); f.root.rotation.y = ry; f.root.scale.setScalar(0.8 * (1 - 0.5 * flee));
        f.update(gt, { hat: true, hop: keys ? 0 : 1, dropY: dropIn, walk: keys && flee > 0 ? 1 : 0, ears: keys ? 1 : 0, eyes: keys ? 'normal' : (i % 2 ? 'happy' : 'normal'), yaw: 0.35 * Math.sin(gt * 5 + i), tilt: 0.25 * Math.sin(gt * 4 + i) });
      });
      // 主角在中间 (派对主人)
      cat.root.position.set(0, 0, -0.6); cat.root.rotation.y = 0.12 * Math.sin(gt * 4);
      if (keys) {
        const run = smooth((lt - 0.9) / 0.9);
        cat.root.position.set(lerp(0, 4.4, run), 0, lerp(-0.6, 2.4, run)); cat.root.rotation.y = run > 0 && run < 1 ? faceTo(4.4, 3.0) : (run >= 1 ? -0.5 : 0);
        cat.update(gt, { ears: run < 1 ? 1 : 0, walk: run > 0 && run < 1 ? 1 : 0, yaw: lt < 0.9 ? 0.9 : 0, look: lt < 0.9 ? 1 : 0 });
      } else cat.update(gt, { hop: 1, eyes: 'happy', yaw: 0.4 * Math.sin(gt * 5), tilt: 0.3 * Math.sin(gt * 4) });
      if (!keys) {   // 踩着节拍切: 荷兰角环绕全景 → 仰拍主角 → 近景配角 → 升降揭示迪斯科球
        if (lt < 1.07) { const a = -0.55 + 0.45 * lt; shot([10.5 * Math.sin(a), 3.8, -0.6 + 10.5 * Math.cos(a)], [0, 1.1, -0.6], { roll: 0.12, fov: 40, shake: 0.02 }); }
        else if (lt < 2.14) shot(lerp3([1.7, 0.6, 5.0], [1.4, 0.65, 4.4], lt - 1.07), [0, 1.7, -0.6], { roll: -0.2, fov: 40, punch: false, shake: 0.03 });
        else if (lt < 2.86) shot(lerp3([-5.8, 1.8, 4.2], [-5.3, 1.9, 3.7], (lt - 2.14) / 0.7), [-1.5, 1.0, -0.5], { roll: 0.16, fov: 36, punch: false, shake: 0.03 });
        else { const e = smooth((lt - 2.86) / 1.0); shot([0.4, lerp(1.8, 4.6, e), lerp(10.0, 11.0, e)], [0, lerp(1.2, 2.5, e), -0.8], { roll: 0.08 * Math.sin(lt * 3), fov: 40, punch: false, shake: 0.03 }); }
      } else {
        if (rl < 0.1) shot([0.4, 4.6, 11.0], [0, 2.5, -0.8], { fov: 40 });
        else if (rl < 0.8) { const w = smooth((rl - 0.1) / 0.18); shot([0.4, 4.6, 11.0], lerp3([0, 2.5, -0.8], [7.2, 1.8, 1.9], w), { fov: lerp(40, 22, w), punch: false, hand: 0.3 }); }   // 定格 + 甩到门口
        else shot([1.8, 10.5, 8.2], [1.8, 0.2, -0.3], { fov: 44, punch: false, shake: 0.05, hand: 1.5 });   // 俯拍乱成一团
      }
      if (!keys) {
        L(() => confetti2D(gt, STARTS[IDX.party]));
        L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pill('派对主办：樱桃', x, y - 20, 40, CHERRY, '#fff', lt - 0.4); });
        L(() => pop('PARTY!', 540, 1260, 120, '#ffd34d', lt - 1.2));
      } else {
        L(() => { const [x, y] = projW(7.3, 2.0, 1.9); if (rl < 0.8) pop('咔嚓…', 540, 760, 110, INK, rl - 0.1); });
        L(() => pop('撤！！', 540, 1230, 140, CHERRY, rl - 0.85));
      }
      break;
    }
    case 'home': {     // 门开了, 主人回家; 猫坐好装乖, 背后一地狼藉
      mess.visible = true; leftHat.visible = true;
      const open = smooth(lt / 0.5);
      doorPiv.rotation.y = -1.4 * open;
      girl.root.visible = true;
      const walk = smooth((lt - 0.3) / 0.8);
      girl.root.position.set(6.5, 0, 1.9); girl.root.rotation.y = -Math.PI / 2 + 0.3;
      girl.update(lt, { shock: true, headYaw: 0.25 * Math.sin(lt * 3) });
      cat.root.position.set(3.9, 0, 2.7); cat.root.rotation.y = faceTo(2.6, -0.8);
      const cu = lt >= 2.3;
      cat.update(gt, { yaw: 0, tilt: cu ? 0.3 + 0.05 * Math.sin(lt * 3) : 0.05, pitch: cu ? -0.3 : -0.15, look: 0, lookY: -0.8 });
      if (lt < 1.4) {   // A: 主人主观镜头, 推门进来 (高机位, 猫显得又小又乖)
        girl.root.visible = false;
        const wk = smooth((lt - 0.35) / 0.9);
        shot([lerp(9.6, 8.4, wk), 3.1 + 0.05 * Math.sin(lt * 9) * (wk > 0 && wk < 1 ? 1 : 0), 1.95], [3.9, 0.6, 2.7], { fov: 54, hand: 0.6 });
      } else if (!cu) shot(lerp3([0.2, 0.95, 5.4], [0.6, 0.9, 5.1], lt - 1.4), [6.5, 2.3, 1.9], { fov: 36, punch: false, dof: [6.5, 2.4, 1.9] });   // B: 反打, 过猫肩仰拍惊呆的主人
      else { girl.root.visible = false; shot(lerp3([6.6, 2.5, 2.4], [6.3, 2.4, 2.45], smooth((lt - 2.3) / 1.3)), [3.9, 1.15, 2.7], { fov: 52, punch: false, dof: [3.9, 1.3, 2.9] }); }   // C: 主人视角近景, 猫歪头装乖
      L(() => { if (lt >= 1.4 && lt < 2.3) pop('？？？', 700, 420, 96, LAV, lt - 1.5); });
      L(() => { if (cu) bubble('你怎么才回来呀～', 560, 560, 48, lt - 2.5, -1); });
      L(() => { if (lt < 1.4) { const [x, y] = proj(leftHat, [0, 0.6, 0]); pill('派对帽？', x, y, 34, LAV, '#fff', lt - 0.8); } });
      break;
    }
    case 'why': {      // 紫色台子: 其实大半天在睡觉
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.3 + 0.2 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), eyes: lt > 1.0 ? 'closed' : 'normal', ears: lt > 1.0 ? 0.2 : 0, tilt: 0.2, yaw: -0.2 });
      ['睡觉：每天约 12～16 小时', '最活跃：清晨和黄昏', '你不在时：大多在打盹', '派对？那是我们编的 :)']
        .forEach((s, i) => L(() => pill(s, 540, 250 + i * 112, 38, i === 3 ? CHERRY : '#ffffff', i === 3 ? '#fff' : INK, lt - 0.3 - i * 0.65)));
      L(() => { const [x, y] = proj(cat.root, [0.4, 2.2, 0]); if (lt > 1.0) ['Z', 'z', 'Z'].forEach((s, i) => { const u = (gt * 0.6 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(s, x + 40 + u * 90, y - u * 140, 46 + i * 12, '#ffffff', LAV, 8); ctx.globalAlpha = 1; }); });
      { const a = lerp(-0.5, 0.5, lt / dur); shot([9.2 * Math.sin(a), 2.1, 9.2 * Math.cos(a)], [0, 1.3, 0], { hand: 0.4 }); }
      break;
    }
    case 'warm': {     // 回到家里: 主人伸手, 猫蹭过去, 爱心
      sun.color.set('#ffd3b0'); hemi.color.set('#ffe6d6');
      girl.root.visible = true; girl.root.position.set(5.3, 0, 1.4); girl.root.rotation.y = -0.9;
      girl.update(lt, { armsFwd: lt > 0.8, headYaw: -0.15, look: -0.5 });
      const w = smooth(clamp(lt / 1.4));
      cat.root.position.set(lerp(2.6, 3.9, w), 0, lerp(3.0, 2.3, w)); cat.root.rotation.y = lerp(0.6, 1.1, w);
      cat.update(gt, { eyes: 'happy', walk: w < 1 ? 1 : 0, hop: w >= 1 ? 0.4 : 0, yaw: 0.3, pitch: -0.25, tilt: 0.2 * Math.sin(lt * 3) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(4.3 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.4, 2.0 + Math.cos(i) * 0.6); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      shot(lerp3([0.6, 1.8, 10.8], [1.9, 2.0, 8.6], smooth(lt / dur)), [4.5, 1.6, 1.7], { fov: 36, dof: [4.2, 1.4, 2.0], ap: 0.003, hand: 0.5, sunOff: [-3, 3.5, 6] });   // 黄昏慢推双人镜头
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('呼噜呼噜～', x - 40, y + 6 * Math.sin(gt * 10), 56, CHERRY, lt - 1.2); });
      L(() => pill('分开 4 小时 vs 30 分钟：4 小时那组更黏人', 540, 1330, 32, 'rgba(66,38,63,0.8)', '#fff', lt - 0.5));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.0, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot([0, lerp(1.2, 2.0, e), 10], [0, lerp(1.6, 2.5, e), 0], { hand: 0.4 }); }
      break;
    }
  }
}

// 时间重映射: 杯子下落慢动作 ×0.5; 钥匙声定格 0.7 秒
const TIMEMAP = {
  cup: l => l < 1.25 ? l : l < 2.25 ? 1.25 + (l - 1.25) * 0.5 : l - 0.5,
  keys: l => l < 0.1 ? l : l < 0.8 ? 0.1 : l - 0.7,
};
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const at = TIMEMAP[name] ? TIMEMAP[name](lt) : lt, agt = STARTS[i] + at;
  setup(name, at, dur, agt, lt);
  const C = CAM, tgt = new THREE.Vector3(...C.tgt);
  // 阴影相机跟着当前区域
  const so = C.sunOff || [4, 9, 6];
  sun.target.position.set(C.tgt[0], 0, C.tgt[2]); sun.position.set(C.tgt[0] + so[0], so[1], C.tgt[2] + so[2]);
  // 镜头: 切场景冲进去回弹 + 手持呼吸感 + 震屏 + 荷兰角
  const push = C.punch ? 1 - 0.12 * (1 - back(lt / 0.45)) : 1;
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
  sparkRoom.material.uniforms.uTime.value = agt; petals.material.uniforms.uTime.value = agt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'keys' && lt > 0.1 && lt < 0.8) {   // 定格画面: 压暗 + 白色相框
    ctx.fillStyle = 'rgba(40,20,60,0.28)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18; ctx.strokeRect(40, 40, W - 80, H - 80);
    pill('定格', 150, 120, 40, CHERRY, '#fff', lt - 0.1);
  }
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('你不在家的时候', 0, -58, 76, INK); txt('你家猫在干嘛？', 0, 52, 88, CHERRY); ctx.restore();
    txt('樱桃的一天 · 全程实录', 540, 790, 60, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它的一天', 540, 470, 70, '#ffffff', '#c23f74', 12);
    txt('从你开门那一刻才真正开始', 540, 570, 60, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('今天早点回家吧 ♥', 540, 700, 62, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.4) / 0.4);
    txt('你家猫独自在家会干嘛？评论区告诉我 ↓', 540, 810, 42, '#a2285e', '#ffffff', 9);
    ctx.globalAlpha = 1;
  }
  if (!['title', 'why', 'end'].includes(name)) nameTag(lt + (i > 1 ? 1 : 0));
  drawHUD(sc, lt, dur, gt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
