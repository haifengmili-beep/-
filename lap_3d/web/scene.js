// 《假如全世界的猫都想坐你腿上》 3D 版. window.renderAt(t) 决定性渲染一帧.
// 导演思路 (镜头表见 ../SHOTLIST.md):
//  · 规模递进 1 → 10 → 100 → 1万 → 100万 → 6亿, 每一级换一种“更大”的景别: 近景 → 纵深 → 俯拍 → 升降大远景 → 仰拍跟升 → 地球环绕
//  · 方向统一: 外来的猫永远从画面右/后方涌向主人, 观众不用重新找方向
//  · 高潮硬切静音 → 科普 → 反转用“回到第一个镜头”的构图(首尾呼应), 机位锁死不晃, 暖色夕阳光
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';
import { makeCrowd } from './crowd.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 数量起, 数量止, 字幕, 英文, 腿的状态, 能否起身, 标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.6, 'one', 0, 1, '第1只：你家猫跳上来\n踩踩奶，开始打呼噜', 'Cat #1: yours hops up, kneads, and starts purring.', '暖乎乎', '舍不得起', '+1 只猫'],
  [3.4, 'ten', 1, 10, '第10只：邻居家的猫\n从窗户一只只跳进来', "Cat #10: the neighbors' cats leap in through the window.", '满座', '起不来了', '+9 只猫'],
  [3.2, 'hundred', 10, 100, '第100只：整栋楼的猫\n围着你坐了一圈又一圈', 'Cat #100: every cat in the building, ring after ring.', '被包围', '想都别想', '+90 只猫'],
  [3.4, 'tenk', 100, 10000, '第1万只：门口排起长队\n比网红奶茶店还长', 'Cat #10,000: a queue longer than the bubble-tea line.', '门口排长队', '外卖进不来', '叫号中…'],
  [3.4, 'million', 10000, 1000000, '第100万只：腿上坐不下\n就猫叠猫，叠成猫塔', 'Cat #1,000,000: no room left, so they stack into a tower.', '猫塔通天', '原地封印', '+99万 只猫'],
  [3.8, 'world', 1000000, 600000000, '全世界大约6亿只猫\n全部朝你家出发！', 'About 600 million cats worldwide — all heading your way!', '地球的中心', '永远起不来', '全球集合'],
  [4.6, 'why', 0, 0, '猫爱坐腿上：暖和、安全\n还全是你的味道', 'Cats love laps: warm, safe, and full of your scent.', '', '', ''],
  [5.0, 'back', 1, 1, '可是挤来挤去，最后留下的\n还是你家这一只', 'But after all the crowding, the one who stays is yours.', '刚刚好', '不想起', '专属座位'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我腿也想要', '排队+1', '猫塔哈哈哈', '我家猫：这是我的位置', '腿麻了', '6亿只？！', '求分我一只',
  '起不来了', '人形暖气片', 'awsl', '主人别动', '叫号中', '地球都歪了', '这是天堂吧', '哈哈哈哈哈'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 1200);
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
function setSun(pos, tgt, ext) {
  sun.position.set(...pos); sun.target.position.set(...tgt); sun.target.updateMatrixWorld();
  const c = sun.shadow.camera; c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 0.5; c.far = ext * 6 + 40; c.updateProjectionMatrix();
}
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const fog = new THREE.Fog('#cfe6fb', 40, 260);

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
let glassMat;
const WIN = new THREE.Vector3(1.4, 2.5, -3.3);   // 窗台 (猫从这里跳进来)
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 3; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#e895b6'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.PlaneGeometry(14, 9), std('#b99ae6'), false, true); w_.rotation.y = -sx * Math.PI / 2; w_.position.set(sx * 3.8, 4.5, 3.6); room.add(w_); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.5, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.5], [0.16, 2.1, 0.0, 3.5], [0.16, 2.1, 2.8, 3.5], [0.1, 1.9, 1.4, 3.5]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sill = box(3.1, 0.14, 0.5, '#ffffff', 0.04); sill.position.set(1.4, 2.43, -3.15); room.add(sill);
  // 浅蓝圆地毯 + 奶油色边 (和角色立绘同款)
  const rugB = mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.03, 64), std('#f0d9ae'), false, true); rugB.position.set(0, 0.015, 0.9); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.04, 64), std('#bcd6e6'), false, true); rug.position.set(0, 0.02, 0.9); room.add(rug);
  // 左边猫爬架 + 绿植 + 抱枕
  for (const x of [-2.9, -2.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 16), std('#b98252')); p.position.set(x, 1.2, -2.6); room.add(p); }
  for (const y of [0.09, 1.3, 2.45]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(-2.5, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const pillow = box(0.9, 0.5, 0.35, '#ffd76a', 0.15); pillow.position.set(0, 0.3, -0.35); pillow.rotation.x = -0.25; room.add(pillow);
}
// 窗帘 (一直在飘)
const curtains = [];
for (const sx of [-1, 1]) {
  const c = box(0.5, 2.3, 0.08, '#fff4d2', 0.04); c.position.set(1.4 + sx * 1.55, 3.4, -3.22); room.add(c); curtains.push(c);
}

// ------------------------------------------------------------------ 室外小镇 (第1万只: 门口排队)
const town = new THREE.Group(); scene.add(town);
const QPATH = u => [6 * Math.sin(u * 5.2) * smooth(u * 4), 0, 4 + u * 150];   // 从门口蜿蜒到远方
{
  const grass = mesh(new THREE.PlaneGeometry(900, 900), std('#8fd18a'), false, true); grass.rotation.x = -Math.PI / 2; town.add(grass);
  for (let i = 0; i < 160; i++) {   // 排队用的小路
    const u = i / 160, [x, , z] = QPATH(u), [x2, , z2] = QPATH(u + 1 / 160);
    const p = mesh(new THREE.PlaneGeometry(3.6, Math.hypot(x2 - x, z2 - z) + 0.15), std('#f6e2b8'), false, true);
    p.rotation.set(-Math.PI / 2, 0, -Math.atan2(x2 - x, z2 - z)); p.position.set((x + x2) / 2, 0.02, (z + z2) / 2); town.add(p);
  }
  // 主人家: 粉色小房子, 门开着
  const house = new THREE.Group(); town.add(house);
  const wallH = box(7, 5, 6, '#f7a8c4', 0.1); wallH.position.set(0, 2.5, -3); house.add(wallH);
  const roof = mesh(new THREE.ConeGeometry(5.6, 2.8, 4), std('#b07ce0')); roof.rotation.y = Math.PI / 4; roof.position.set(0, 6.4, -3); roof.scale.z = 0.85; house.add(roof);
  const door = box(1.6, 2.6, 0.1, '#7a4a3a', 0.05); door.position.set(0, 1.3, 0.02); house.add(door);
  const doorIn = box(1.4, 2.4, 0.05, '#3a2530', 0.02); doorIn.position.set(0, 1.25, 0.06); house.add(doorIn);
  for (const sx of [-1, 1]) {
    const w_ = box(1.4, 1.2, 0.1, '#ffffff', 0.05); w_.position.set(sx * 2.4, 3.3, 0.02); house.add(w_);
    const g_ = box(1.2, 1.0, 0.05, '#9fd0f5', 0.02); g_.position.set(sx * 2.4, 3.3, 0.06); house.add(g_);
  }
  const chim = box(0.8, 1.6, 0.8, '#ec8a74', 0.06); chim.position.set(2, 7.2, -4); house.add(chim);
  // 两边马卡龙楼房
  const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = 16 + Math.floor(i / 2) * 7 + r() * 2, [qx] = QPATH((z - 4) / 150);
    const w_ = 4 + r() * 2, h_ = 5 + r() * 9;
    const b = box(w_, h_, 5, cols[i % cols.length], 0.12); b.position.set(qx + side * (9 + r() * 3), h_ / 2, z); town.add(b);
    for (let k = 0; k < 3; k++) { const wn = box(0.9, 0.9, 0.06, '#ffffff', 0.03); wn.position.set(b.position.x - side * (w_ / 2 + 0.01) * 0 + (k - 1) * 1.2, h_ - 1.5, z - 2.52); wn.position.z = z + 2.52; town.add(wn); }
  }
  // 树
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1, z = 12 + i * 4.5, [qx] = QPATH((z - 4) / 150);
    const tr = box(0.4, 1.4, 0.4, '#b98252', 0.05); tr.position.set(qx + side * 5.4, 0.7, z); town.add(tr);
    const cr = box(1.8, 1.6, 1.8, i % 3 ? '#5fbf74' : '#7fd18a', 0.3); cr.position.set(qx + side * 5.4, 2.1, z); town.add(cr);
  }
}
// 云
const clouds = new THREE.Group(); scene.add(clouds);
for (let i = 0; i < 9; i++) {
  const c = new THREE.Group(); c.position.set(-60 + i * 16, 28 + (i % 3) * 6, -30 + (i % 4) * 30); clouds.add(c);
  for (let k = 0; k < 3; k++) { const b = box(5 - k, 2.2 - k * 0.3, 3, '#ffffff', 0.9); b.position.set(k * 2.6 - 2.6, k === 1 ? 0.8 : 0, 0); c.add(b); }
}

// ------------------------------------------------------------------ 地球 (6亿只猫集合)
const globe = new THREE.Group(); scene.add(globe);
const GR = 3;
{
  const tex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#6fb6ee'; g.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 26; i++) {   // 圆滚滚的马卡龙大陆
      const cx = r() * w, cy = 80 + r() * (h - 160), cs = 30 + r() * 60;
      g.fillStyle = ['#8fd18a', '#a6dc8c', '#f6cf78', '#7cc98f'][i % 4];
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (r() - 0.5) * cs * 2, cy + (r() - 0.5) * cs, cs * (0.5 + r() * 0.6), 0, 7); g.fill(); }
    }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
  });
  const ball = mesh(new THREE.SphereGeometry(GR, 64, 40), std('#ffffff', { map: tex, roughness: 0.7 }), false, true); globe.add(ball);
  // 北极点: 主人家 + 爱心大头针
  const pin = new THREE.Group(); pin.position.y = GR; globe.add(pin);
  const hb = box(0.5, 0.36, 0.42, '#f7a8c4', 0.04); hb.position.y = 0.18; pin.add(hb);
  const hr = mesh(new THREE.ConeGeometry(0.42, 0.28, 4), std('#b07ce0')); hr.rotation.y = Math.PI / 4; hr.position.y = 0.5; pin.add(hr);
}
const globeHeart = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); globe.add(globeHeart);

// ------------------------------------------------------------------ 讲解台 / 结尾台
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const girl = makeGirl('F'); scene.add(girl.root);
const cat = makeCatFor('E'); scene.add(cat.root);
const crowd = makeCrowd(2600); scene.add(crowd.root);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparks = makeSparkles(110, [16, 9, 14], '#fff4fa', 0.9, 7, 0.12); scene.add(sparks);
const petals = makeSparkles(60, [16, 10, 14], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// 女主坐在地毯中央, 面朝 +z. 腿面高 0.22, 腿从 z=0.4 伸到 z≈1.7
const GIRL = [0, 0, 0.4];
const LAP = [0, 0.22, 1.2];
// 腿上 / 肩上 / 头上的小猫位置 (第10只起)
const PILE = [[-0.42, 0.22, 1.45, 0.28, 0.5], [0.45, 0.22, 1.5, 0.28, -0.5], [-0.5, 0.22, 0.85, 0.26, 0.9], [0.52, 0.22, 0.9, 0.26, -0.9],
  [0, 2.17, 0.42, 0.24, 0], [-0.62, 1.95, 0.4, 0.2, 0.4], [0.62, 1.95, 0.4, 0.2, -0.4], [-0.95, 0, 1.6, 0.34, 0.7], [0.95, 0, 1.7, 0.34, -0.7]];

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
function pop(s, x, y, size, col, age) { if (age < 0) return; ctx.font = `${size}px ${FONT}`; const hw = ctx.measureText(s).width / 2 + 16; x = clamp(x, hw, W - hw); txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

const fmt = v => v >= 1e8 ? `${(v / 1e8).toFixed(v >= 5.95e8 ? 0 : 1)}亿` : v >= 1e4 ? `${Math.round(v / 1e4)}万` : String(Math.round(v));
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , l1, l2, tag] = sc;
  if (!l1) return;
  const k = smooth(clamp(lt / (dur * 0.8)));
  const v = s0 <= 0 ? (k > 0.35 ? s1 : 0) : Math.exp(lerp(Math.log(s0), Math.log(s1), k));
  const x = 34, y = 560;
  txt('腿上的猫', x, y, 46, '#fff', INK, 8, 'left');
  txt('C A T S   O N   L A P', x, y + 36, 20, '#fff', INK, 4, 'left');
  const s = fmt(v), ns = (s.length > 4 ? 82 : 100) * (0.7 + 0.3 * back(lt / 0.4));
  txt(s, x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(s).width;
  txt('只', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`腿：${l1}`, `起身：${l2}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const a = back((lt - 0.3) / 0.35);
  if (lt > 0.3) {
    ctx.save(); ctx.translate(x + tw / 2, y + 301); ctx.scale(a, a);
    ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-tw / 2, -24, tw, 48, 24); ctx.fill();
    txt(tag, 0, 0, 30, '#fff'); ctx.restore();
  }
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
  const start = STARTS[IDX.million] + 1.0, end = STARTS[IDX.why] - 0.35;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 公用摆位
let labels = [];
const L = fn => labels.push(fn);
const yawTo = (x, z, tx = GIRL[0], tz = GIRL[2] + 0.8) => Math.atan2(tx - x, tz - z);
function heroOnLap(gt, o = {}) {
  cat.root.position.set(LAP[0], LAP[1], LAP[2]); cat.root.scale.setScalar(0.44); cat.root.rotation.y = o.rotY ?? 0.15;
  cat.update(gt, { eyes: 'happy', yaw: 0.2 * Math.sin(gt * 0.9), tilt: 0.12 * Math.sin(gt * 1.3), ...o });
}
function pileCats(n, gt, dropStart = -1, idBase = 500) {
  PILE.slice(0, n).forEach(([x, y, z, s, yaw], i) => {
    const d = dropStart < 0 ? 0 : (1 - bounce(clamp((gt - dropStart - i * 0.12) / 0.6))) * 8;
    crowd.add({ x, y, z, s, yaw, id: idBase + i, drop: d, hop: 0.05, happy: i % 2 === 0 });
  });
}
function ringCats(n, gt, dropStart, idBase = 1000, rMax = 99) {   // 一圈一圈围着主人
  let placed = 0;
  for (let ring = 0; placed < n && ring < 30; ring++) {
    const R = 1.9 + ring * 0.82; if (R > rMax) break;
    const m = Math.floor(2 * Math.PI * R / 0.78);
    for (let k = 0; k < m && placed < n; k++) {
      const a = (k + (ring % 2) * 0.5) / m * Math.PI * 2, x = GIRL[0] + Math.sin(a) * R, z = GIRL[2] + 0.6 + Math.cos(a) * R;
      if (x < -3.4 || x > 3.4 || z < -3.0) continue;
      const d = dropStart < 0 ? 0 : (1 - bounce(clamp((gt - dropStart - (ring * 0.18 + (k % 7) * 0.03)) / 0.6))) * 9;
      crowd.add({ x, y: 0, z, s: 0.36, yaw: yawTo(x, z), id: idBase + placed, drop: d, hop: 0.15 });
      placed++;
    }
  }
}

// ------------------------------------------------------------------ 每段场景 -> 机位
// 返回 { camPos, camTgt, fov, st(本镜头开始的时间), calm(锁机位), shake }
function setup(name, lt, dur, gt) {
  room.visible = true; town.visible = false; globe.visible = false; stage.visible = false; clouds.visible = false;
  cat.root.visible = true; girl.root.visible = true; scene.fog = null;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  girl.root.position.set(...GIRL); girl.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  glassMat.color.set('#ffffff'); setSky('#79b6f0', '#cfe6fb'); setSun([4, 9, 7], [0, 0, 0.8], 7);
  camera.up.set(0, 1, 0);
  curtains.forEach((c, i) => { c.rotation.x = 0.06 + 0.05 * Math.sin(gt * 2.2 + i); c.rotation.z = 0.04 * Math.sin(gt * 1.7 + i * 2); });
  crowd.begin();
  let r = { camPos: [0, 2.4, 11.5], camTgt: [0, 1.3, 0], fov: 30, st: 0, calm: false, shake: 0 };
  switch (name) {
    case 'title': {   // 大全景建立空间: 主人坐在地毯上, 猫在她身边绕圈
      girl.update(gt, { sit: 1, wave: lt > 0.6, mood: 'normal' });
      const a = 2.2 - lt * 0.9;
      cat.root.position.set(Math.sin(a) * 1.5, 0, 1.0 + Math.cos(a) * 1.1); cat.root.rotation.y = a + Math.PI / 2; cat.root.scale.setScalar(0.44);
      cat.update(gt, { walk: 1, yaw: -0.3, look: -0.5 });
      r = { ...r, camPos: [0.4, 3.0, 12.5], camTgt: [0, 1.4, 0.8], fov: 30 };
      break;
    }
    case 'one': {
      if (lt < 1.5) {   // 1A 低机位中景: 猫起跳, 落在腿上 (动作切点在落地)
        const j = clamp((lt - 0.25) / 0.75);
        const x = lerp(1.35, LAP[0], j), z = lerp(2.0, LAP[2], j), y = LAP[1] * j + Math.sin(Math.PI * j) * 1.2;
        cat.root.position.set(x, y, z); cat.root.scale.setScalar(0.44); cat.root.rotation.y = lerp(-1.4, 0.15, smooth(j));
        cat.update(gt, { walk: j < 0.05 ? 1 : 0, eyes: j > 0.98 ? 'happy' : 'normal', yaw: 0.3 * (1 - j), pitch: -0.2 * Math.sin(Math.PI * j) });
        girl.update(gt, { sit: 1, mood: j > 0.9 ? 'soft' : 'normal', look: 0.5 });
        r = { ...r, camPos: [3.4, 0.8, 8.8], camTgt: [0.4, 1.1, 1.2], fov: 34 };
        L(() => { if (lt > 0.25 && lt < 1.1) pop('嘿咻！', ...projW(x + 0.4, y + 1.3, z), 60, LAV, lt - 0.3); });
      } else {          // 1B 近景两人镜头, 慢推: 踩奶 + 打呼噜 + 主人摸摸
        heroOnLap(gt, { legsKnead: true });
        cat.raw.legs.forEach((l, i) => { l.rotation.x = 0.45 * Math.max(0, Math.sin(gt * 7 + i * Math.PI)); });
        girl.update(gt, { sit: 1, mood: 'soft', pet: 1, headPitch: 0.25, look: 0 });
        r = { ...r, camPos: [0.6, 2.2, 7.4], camTgt: [0, 1.15, 1.0], fov: 32, st: 1.5 };
        L(() => pop('呼噜呼噜~', ...projW(0.95, 1.4, 1.3), 56, PINK, lt - 1.9));
        L(() => { const [x, y] = projW(0, 0.45, 1.6); if (lt > 2.0) txt('踩踩', x + 30 * Math.sin(gt * 7), y + 40, 40, '#fff', INK, 7); });
      }
      break;
    }
    case 'ten': {
      if (lt < 1.4) {   // 2A 纵深构图: 主人在前景, 猫们从背景的窗户飞跃过她头顶
        heroOnLap(gt);
        girl.update(gt, { sit: 1, mood: 'shock', headPitch: -0.3, headYaw: 0.25 });
        for (let i = 0; i < 9; i++) {
          const j = clamp((lt - 0.1 - i * 0.12) / 0.7); if (j <= 0) { crowd.add({ x: WIN.x - 0.6 + (i % 3) * 0.6, y: WIN.y, z: WIN.z, s: 0.3, yaw: 0, id: 500 + i, hop: 0.6 }); continue; }
          const [tx, ty, tz] = PILE[i];
          crowd.add({ x: lerp(WIN.x - 0.6 + (i % 3) * 0.6, tx, j), y: lerp(WIN.y, ty, j) + Math.sin(Math.PI * j) * 1.8, z: lerp(WIN.z, tz, j), s: lerp(0.3, PILE[i][3], j), yaw: lerp(0, PILE[i][4], j), roll: 0.3 * Math.sin(Math.PI * j), id: 500 + i, hop: 0 });
        }
        r = { ...r, camPos: [-0.9, 0.9, 6.4], camTgt: [0.6, 2.2, -1.5], fov: 40 };
        L(() => pop('喵！', ...projW(WIN.x, WIN.y + 1.0, WIN.z), 64, PINK, lt - 0.15));
        L(() => pop('喵喵！', ...projW(WIN.x + 1.2, WIN.y + 0.6, WIN.z), 54, LAV, lt - 0.55));
      } else {          // 2B 正面中景: 腿上、肩上、头上全是猫
        heroOnLap(gt); pileCats(9, gt);
        girl.update(gt, { sit: 1, mood: 'shock', look: 0.3 * Math.sin(gt * 3) });
        r = { ...r, camPos: [0, 2.0, 7.4], camTgt: [0, 1.25, 0.9], fov: 32, st: 1.4 };
        L(() => pill('腿：满座 ✕', 540, 1250, 44, PINK, '#fff', lt - 1.8));
        L(() => { const [x, y] = projW(0, 3.0, 0.4); pop('头上也有？！', x, y, 52, LAV, lt - 2.2); });
      }
      break;
    }
    case 'hundred': {   // 3 俯拍 (上帝视角) 慢转: 一圈又一圈, 像个猫咪甜甜圈
      heroOnLap(gt); pileCats(9, gt);
      ringCats(130, gt, 0.0);
      girl.update(gt, { sit: 1, mood: 'shock', armsUp: lt > 1.6 });
      const a = 0.3 + lt * 0.18, R = lerp(1.2, 0.6, smooth(lt / dur));
      camera.up.set(Math.sin(a), 0, -Math.cos(a));
      r = { ...r, camPos: [Math.sin(a) * R, lerp(13, 15.5, smooth(lt / dur)), 1.0 + Math.cos(a) * R], camTgt: [0, 0, 1.0], fov: 42 };
      L(() => pill('叫号中… 87 号请上腿', 540, 1250, 42, SKY, '#fff', lt - 1.3));
      break;
    }
    case 'tenk': {    // 4 大远景升降: 从门口低机位起, 拉高拉远, 露出蜿蜒到天边的队伍
      room.visible = false; girl.root.visible = false; cat.root.visible = false;
      town.visible = true; clouds.visible = true; scene.fog = fog; fog.color.set('#d4ecfb');
      setSky('#5fa8ee', '#d4ecfb'); setSun([30, 60, 40], [0, 0, 20], 40);
      const N = 1400, speed = 0.9;
      for (let i = 0; i < N; i++) {
        const lane = i % 3, u = (Math.floor(i / 3) * 0.33 - lt * speed * 0.33 * 0.5) / 150 + 0.0;
        if (u < -0.002) continue;
        const [x, , z] = QPATH(u), [x2, , z2] = QPATH(u + 0.002);
        const nx = (z2 - z), nz = -(x2 - x), nl = Math.hypot(nx, nz) || 1;
        crowd.add({ x: x + (lane - 1) * 0.9 * nx / nl, y: 0, z: z + (lane - 1) * 0.9 * nz / nl, s: 0.32, yaw: Math.atan2(x - x2, z - z2), id: 3000 + i, hop: 0.1, walk: i % 5 === 0 });
      }
      const k = smooth(lt / dur);
      const ky = Math.sqrt(k);
      r = { ...r, camPos: [lerp(5, -5, k), lerp(2.2, 28, ky), lerp(13, -20, k)], camTgt: [lerp(0, 2, k), lerp(1.8, 0, k), lerp(2, 45, k)], fov: lerp(42, 50, k), shake: 0.01 };
      L(() => { const [x, y] = projW(0, 3.4, 0.2); pill('排队 → 坐腿', x, y, 40, PINK, '#fff', lt - 0.3); });
      L(() => pill('预计等待：3 年', 540, 1250, 44, LAV, '#fff', lt - 1.6));
      break;
    }
    case 'million': {  // 5 仰拍跟升: 腿上的猫越叠越高, 机位跟着塔顶一路升上天
      heroOnLap(gt); ringCats(150, gt, -1, 1000); pileCats(9, gt);
      girl.update(gt, { sit: 1, mood: 'shock', look: 0.4 * Math.sin(gt * 4) });
      const n = Math.floor(lerp(3, 46, smooth(lt / (dur * 0.9))));
      let top = 0.22 + 0.95;   // 主角猫背上开始叠
      let sx = 0;
      for (let i = 0; i < n; i++) {
        sx += 0.05 * Math.sin(i * 0.5 + gt * 2.2) * (i / 46);
        const d = i === n - 1 ? (1 - bounce(clamp((lt * 13 % 1) / 1))) * 0 : 0;
        crowd.add({ x: LAP[0] + sx, y: top + d, z: LAP[2] - 0.1, s: 0.34, yaw: (i % 2 ? 0.4 : -0.4) + 0.1 * Math.sin(gt * 2 + i), roll: sx * 0.3, id: 7000 + i, hop: 0, happy: i % 3 === 0 });
        top += 0.62;
      }
      const topY = top + 0.3, k = smooth((lt - 0.4) / (dur - 0.6));
      r = { ...r, camPos: [2.2, lerp(1.0, topY - 4, k), 8.5], camTgt: [LAP[0] + sx * 0.5, lerp(1.6, topY - 0.5, k), LAP[2]], fov: 38, shake: 0.02 };
      L(() => { const [x, y] = projW(LAP[0] + sx, top + 0.9, LAP[2]); pop('猫塔！', clamp(x, 200, 880), Math.max(330, y), 70, PINK, lt - 1.2); });
      break;
    }
    case 'world': {
      if (lt < 2.5) {   // 6A 地球环绕: 6 亿只猫顺着经线往北极 (你家) 走
        room.visible = false; girl.root.visible = false; cat.root.visible = false; globe.visible = true;
        setSky('#2c2f7a', '#7f6ad6'); hemi.intensity = 1.6; setSun([8, 10, 9], [0, 0, 0], 6);
        const up = new THREE.Vector3(), fwd = new THREE.Vector3(), rt = new THREE.Vector3(), m4 = new THREE.Matrix4();
        let id = 0;
        for (let mer = 0; mer < 28; mer++) {
          const phi = mer / 28 * Math.PI * 2 + 0.07 * Math.sin(mer * 3);
          for (let k = 0; k < 34; k++, id++) {
            const th = 0.12 + ((k / 34 * 2.7 - lt * 0.09 + (mer % 3) * 0.03) % 2.7 + 2.7) % 2.7;
            up.set(Math.sin(th) * Math.cos(phi), Math.cos(th), Math.sin(th) * Math.sin(phi));
            fwd.set(Math.cos(th) * Math.cos(phi), -Math.sin(th), Math.cos(th) * Math.sin(phi)).negate();
            rt.crossVectors(up, fwd).normalize(); m4.makeBasis(rt.negate(), up, fwd);
            const q = new THREE.Quaternion().setFromRotationMatrix(m4);
            const p = up.clone().multiplyScalar(GR);
            crowd.add({ x: p.x, y: p.y, z: p.z, q, s: 0.075, id: 9000 + id, hop: 0.2, walk: true });
          }
        }
        globe.rotation.y = 0;
        globeHeart.position.set(0, GR + 1.2 + 0.08 * Math.sin(gt * 5), 0); globeHeart.scale.setScalar(0.7 + 0.1 * Math.sin(gt * 6));
        const a = 0.5 + lt * 0.75;
        r = { ...r, camPos: [Math.sin(a) * 15, lerp(5, 9, smooth(lt / 2.5)), Math.cos(a) * 15], camTgt: [0, 1.4, 0], fov: 40, shake: 0.015 };
        L(() => { const [x, y] = projW(0, GR + 1.9, 0); pill('你家', x, y, 44, PINK, '#fff', lt - 0.4); });
      } else {          // 6B 硬切大特写: 主人的脸 (反应镜头), 震屏
        heroOnLap(gt); ringCats(150, gt, -1, 1000); pileCats(9, gt);
        girl.update(gt, { sit: 1, mood: 'shock', look: 0 });
        r = { ...r, camPos: [0.15, 2.0, 3.6], camTgt: [0, 1.75, 0.4], fov: 26, st: 2.5, shake: 0.05 };
        L(() => pop('6亿？！', 540, 1260, 120, '#ff3d6e', lt - 2.6));
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); girl.root.visible = false;
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: (1 - bounce(lt / 0.7)) * 5, yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['暖和：猫觉得舒服的温度比人高', '安全：靠着你，能放心睡', '熟悉：全是你的味道', '软软的，刚好一个窝']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      L(() => txt('（全世界约6亿只猫，是估算数字）', 540, 1290, 30, '#fff', INK, 6));
      r = { ...r, camPos: [0, 2.2, 11.5], camTgt: [0, 1.0, 0], fov: 30 };
      break;
    }
    case 'back': {     // 反转: 夕阳, 安静, 锁机位慢推 — 构图回到第 1B 镜头 (首尾呼应)
      hemi.color.set('#ffe0c8'); hemi.groundColor.set('#d9a08a'); hemi.intensity = 1.35; sun.color.set('#ffbf86'); sun.intensity = 2.6;
      setSun([7, 4, 3], [0, 0, 0.8], 7); glassMat.color.set('#ffc59a'); setSky('#ff9fae', '#ffd9a8');
      // 最后几只客人从窗户离开 (尾巴摆摆, 再见)
      for (let i = 0; i < 3; i++) {
        const j = clamp((lt - i * 0.35) / 1.2);
        const [tx, ty, tz] = PILE[i + 6];
        if (j < 1) crowd.add({ x: lerp(tx, WIN.x - 0.5 + i * 0.5, j), y: lerp(ty, WIN.y, j) + Math.sin(Math.PI * j) * 1.2, z: lerp(tz, WIN.z, j), s: 0.3, yaw: Math.PI, id: 506 + i, hop: 0 });
      }
      heroOnLap(gt, { rotY: 0.15 });
      girl.update(gt, { sit: 1, mood: 'soft', pet: 1, headPitch: 0.3, look: 0 });
      const k = smooth(lt / dur);
      hearts.forEach((h, i) => { h.visible = lt > 1.5; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.2, 1.0 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      r = { ...r, camPos: [lerp(0.7, 0.3, k), lerp(2.3, 2.0, k), lerp(8.0, 6.6, k)], camTgt: [0, 1.15, 1.0], fov: 32, calm: true };
      L(() => pill('拜拜~', ...projW(WIN.x, WIN.y + 1.1, WIN.z), 40, LAV, '#fff', lt - 0.2 < 1.6 ? lt - 0.2 : -1));
      L(() => pop('还是这里最舒服', ...projW(0.9, 1.6, 1.3), 48, PINK, lt - 2.2));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      girl.root.position.set(-0.4, 0.0, -0.4); girl.root.scale.setScalar(0.85);
      girl.update(gt, { sit: 1, mood: 'soft', pet: 1, headPitch: 0.2 }); girl.root.position.y += 0.0;
      cat.root.position.set(-0.4, 0.22 * 0.85, 0.4); cat.root.scale.setScalar(0.38); cat.root.rotation.y = 0.15;
      cat.update(gt, { eyes: 'happy', hop: 0.2, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, Math.cos(i) * 0.6); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      r = { ...r, camPos: [0, 1.6, 10], camTgt: [0, 2.2, 0] };
      break;
    }
  }
  if (name !== 'end') girl.root.scale.setScalar(1);
  crowd.end(gt);
  return r;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const r = setup(name, lt, dur, gt);
  const sl = lt - r.st;   // 本镜头已经过的时间
  camera.fov = r.fov; camera.updateProjectionMatrix();
  // 运镜: 切进来先冲一下再回弹 (反转段例外: 不冲, 只慢推), 之后慢推 + 手持晃动
  const punch = r.calm ? 0 : 0.12 * (1 - back(sl / 0.45));
  const push = 1 - 0.05 * clamp(sl / dur) - punch;
  const dir = new THREE.Vector3(...r.camPos).sub(new THREE.Vector3(...r.camTgt));
  const pos = new THREE.Vector3(...r.camTgt).add(dir.multiplyScalar(push));
  const amp = r.calm ? 0.03 : 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i) + r.shake * Math.sin(gt * 53) * dir.length();
  pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + r.shake * Math.cos(gt * 47) * dir.length() * 0.6;
  camera.position.copy(pos); camera.lookAt(...r.camTgt);
  camera.updateMatrixWorld();
  sparks.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  sparks.visible = petals.visible = name !== 'tenk' && !(name === 'world' && lt < 2.5);
  clouds.children.forEach((c, k) => { c.position.x = -60 + k * 16 + gt * 1.5; });
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如全世界的猫', 0, -55, 76, INK); txt('都想坐你腿上', 0, 52, 84, '#e8588a'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('你的腿，是它的全世界', 540, 560, 70, '#ffffff', '#c23f74', 12);
    txt('你家猫爱坐你腿上吗？', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  // 转场: 每次切场景白闪; 高潮 → 科普 是硬切 (配合音乐静音), 不闪
  if (lt < 0.15 && i > 0 && name !== 'why') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1][0];
window.READY = true;
