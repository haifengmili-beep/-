// 《假如你家猫每分钟可爱一倍》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles, drawFace, CAT,
         makeCat, makePerson, makeExtra, makeCar, makeScooter, makeRover } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 分钟, 字幕, 英文, 被萌到, 副作用]
const SCENES = [
  [3.0, 'title', 0, '', '', '', ''],
  [3.0, 'm0', 0, '第0分钟：只有你被萌到', 'Minute 0: only you are smitten.', '只有你', '无'],
  [3.2, 'm5', 5, '第5分钟：可爱32倍\n快递小哥放下快递，不走了', 'Minute 5: 32× cuter. The courier drops the parcel — and stays.', '快递小哥', '快递不送了'],
  [3.2, 'm10', 10, '第10分钟：1024倍\n整栋楼的邻居都探出头来', 'Minute 10: 1,024×. The whole building leans out to look.', '整栋楼', '电梯排队'],
  [3.0, 'm15', 15, '第15分钟：3.3万倍\n路上的车全停了，司机下车拍照', 'Minute 15: 33,000×. Traffic stops. Drivers get out for photos.', '整条街', '全线堵车'],
  [3.0, 'm20', 20, '第20分钟：105万倍\n全城的大屏幕都在播它', 'Minute 20: about a million×. Every big screen in town shows the cat.', '全城', '大屏只播猫'],
  [3.0, 'm25', 25, '第25分钟：3355万倍\n外卖全超时，没有一个差评', 'Minute 25: 33 million×. Every delivery is late. Zero bad reviews.', '外卖骑手', '外卖全超时'],
  [3.0, 'm30', 30, '第30分钟：10.7亿倍\n全球峰会临时改议题：先撸猫', 'Minute 30: 1.07 billion×. The world summit changes its agenda: pet the cat.', '各国代表', '议程改了'],
  [3.4, 'm33', 33, '第33分钟：约86亿倍\n超过世界人口，全人类都被萌到', 'Minute 33: ~8.6 billion×. More than everyone on Earth.', '全人类', '全球摸鱼'],
  [3.0, 'm45', 45, '第45分钟：35万亿倍\n火星车掉头，拍了一张', 'Minute 45: 35 trillion×. A Mars rover turns around for a photo.', '火星车', '掉头拍照'],
  [3.8, 'm76', 76, '第76分钟：2的76次方倍\n快赶上可观测宇宙的星星数了', 'Minute 76: 2^76×. Roughly the number of stars in the observable universe.', '全宇宙', '星星都在看'],
  [4.6, 'why', 0, '这就是指数增长：每次都翻一倍\n开头不起眼，后面停不下来', "That's exponential growth: slow at first, then unstoppable.", '', ''],
  [4.8, 'back', 0, '可在你眼里\n它第0分钟就已经是最可爱的了', 'But to you, it was already the cutest at minute zero.', '只有你', '无'],
  [3.6, 'end', 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['awsl', '好可爱啊啊啊', '我也被萌倒了', '前方高能！', '宇宙的尽头是猫', '+1', '已被吸进去', '这是我的猫(不是)',
  '哈哈哈哈哈', '猫猫：？', '好想rua', '全宇宙：已关注', '外星人也在看', '指数增长太可怕了', '心化了', '可爱犯规'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#f2a516';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const setSun = (x, z, s = 7) => {
  sun.target.position.set(x, 0, z); sun.position.set(x + 4, 9, z + 6);
  const c = sun.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = 60; c.updateProjectionMatrix();
};
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const groups = [];
const G = () => { const g = new THREE.Group(); scene.add(g); groups.push(g); return g; };

// ------------------------------------------------------------------ 卧室
const room = G();
let parcel;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 3.7, 4.5, 1.6); room.add(w); }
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
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.0); room.add(sr);
  for (const x of [-3.15, -0.05]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.3, -0.9]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  // 窗帘 (会飘)
  parcel = new THREE.Group(); room.add(parcel);
  const pb = box(0.8, 0.6, 0.7, '#d6a26a', 0.04); pb.position.y = 0.3; parcel.add(pb);
  const tape = box(0.82, 0.08, 0.2, '#f2e2b8', 0.02); tape.position.y = 0.61; parcel.add(tape);
}
const curtains = [];
for (const x of [-0.05, 2.85]) { const c = box(0.5, 2.4, 0.08, '#fff3f8', 0.04); c.position.set(x, 3.1, -3.25); room.add(c); curtains.push(c); }

// ------------------------------------------------------------------ 户外: 地面 + 街道 + 楼
const grassTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7fd08a'; g.fillRect(0, 0, w, h); const r = rng(4);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(40,120,70,0.14)'; g.fillRect(r() * w, r() * h, 3, 7); } });
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(20, 20);
const ground = mesh(new THREE.PlaneGeometry(200, 200), std('#ffffff', { map: grassTex }), false, true); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; scene.add(ground); groups.push(ground);
const winTexCache = new Map();
function bldMat(color) {
  if (!winTexCache.has(color)) {
    const t = canvasTex(128, 256, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h);
      for (let y = 16; y < h - 10; y += 40) for (let x = 14; x < w - 10; x += 38) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x, y, 24, 26); g.fillStyle = 'rgba(120,180,230,0.6)'; g.fillRect(x + 3, y + 3, 18, 20); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; winTexCache.set(color, t);
  }
  return std('#ffffff', { map: winTexCache.get(color) });
}
const BCOL = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#f7a88a'];
function building(parent, x, z, w, h, d, col) {
  const m = bldMat(col).clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 2, h / 4);
  const b = mesh(rbox(w, h, d, 0.12), m); b.position.set(x, h / 2, z); parent.add(b);
  const roof = box(w + 0.2, 0.25, d + 0.2, '#fff6fb', 0.06); roof.position.set(x, h + 0.1, z); parent.add(roof);
  return b;
}
function tree(parent, x, z, s = 1) {
  const t = box(0.3 * s, 1.0 * s, 0.3 * s, '#b07a52', 0.05); t.position.set(x, 0.5 * s, z); parent.add(t);
  const c = box(1.2 * s, 1.1 * s, 1.2 * s, '#5fbf72', 0.25 * s); c.position.set(x, 1.45 * s, z); parent.add(c);
  const c2 = box(0.8 * s, 0.6 * s, 0.8 * s, '#7fd88a', 0.2 * s); c2.position.set(x, 2.15 * s, z); parent.add(c2);
  return c;
}
// 街道 (沿 z 方向延伸)
const street = G();
{
  const road = mesh(new THREE.PlaneGeometry(7, 120), std('#8d84a6'), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -50); street.add(road);
  for (let z = 4; z > -100; z -= 3) { const d = box(0.18, 0.02, 1.5, '#fff6d0', 0.01); d.position.set(0, 0.02, z); street.add(d); }
  for (let i = 0; i < 8; i++) { const c = box(0.6, 0.02, 2.4, '#ffffff', 0.01); c.position.set(-3 + i * 0.86, 0.025, 1.2); street.add(c); }
  for (const sx of [-1, 1]) {
    const sw = mesh(new THREE.BoxGeometry(2.2, 0.18, 120), std('#e9dcef'), false, true); sw.position.set(sx * 4.6, 0.09, -50); street.add(sw);
    const r = rng(sx > 0 ? 11 : 22);
    for (let z = 3, k = 0; z > -90; k++) { const d = 3 + r() * 2.5, h = 5 + r() * 9; building(street, sx * (8 + r() * 1.5), z - d / 2, 4.5, h, d, BCOL[(k + (sx > 0 ? 3 : 0)) % 6]); z -= d + 0.4; }
    for (let z = 0; z > -60; z -= 7) tree(street, sx * 5.4, z, 0.9);
  }
}
const cars = ['#ff8fa8', '#7fc0f2', '#ffd36b', '#9fe0a8', '#c6a6f2', '#ffa877', '#7fdad0', '#f7a0d0'].map(c => { const k = makeCar(c); street.add(k.root); return k; });
const scooters = Array.from({ length: 6 }, (_, i) => { const s = makeScooter(i % 2 ? '#ffd23f' : '#4fb6f0'); street.add(s.root); return s; });
// 小区楼 (窗户里探出邻居)
const apt = G();
const WIN_X = [-3, -1, 1, 3], WIN_Y = [1.2, 3.4, 5.6, 7.8];
{
  const col = std('#f6a6b8'), trim = std('#fff3f7');
  const bot = box(8.8, 1.2, 0.6, col, 0.05); bot.position.set(0, 0.6, -3); apt.add(bot);
  for (const y of WIN_Y) { const b = box(8.8, 0.8, 0.6, col, 0.05); b.position.set(0, y + 1.4 + 0.4, -3); apt.add(b);
    const sill = box(8.6, 0.12, 0.8, trim, 0.03); sill.position.set(0, y, -2.75); apt.add(sill); }
  for (const x of [-4.1, -2, 0, 2, 4.1]) { const p = box(x === -4.1 || x === 4.1 ? 0.6 : 0.6, 9.4, 0.6, col, 0.05); p.position.set(x, 4.7, -3); apt.add(p); }
  const inside = mesh(new THREE.BoxGeometry(8.6, 9.6, 0.2), std('#7a5a8c'), false, true); inside.position.set(0, 4.8, -4.6); apt.add(inside);
  for (const sx of [-1, 1]) { const s = box(0.2, 9.6, 1.8, col, 0.03); s.position.set(sx * 4.3, 4.8, -3.8); apt.add(s); }
  const roof = box(9.2, 0.4, 2.2, '#c98ae6', 0.08); roof.position.set(0, 9.8, -3.6); apt.add(roof);
  const path = mesh(new THREE.PlaneGeometry(4, 10), std('#f2e4d0'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 2); apt.add(path);
  for (const x of [-5.5, 5.5]) tree(apt, x, 0, 1.1);
  for (let i = 0; i < 6; i++) { const f = box(0.25, 0.25, 0.25, ['#ff8fb0', '#ffd36b', '#ffffff'][i % 3], 0.1); f.position.set(-2.6 + (i % 3) * 0.3, 0.3, 1 + (i > 2 ? 0.4 : 0)); apt.add(f);
    const f2 = f.clone(); f2.position.x *= -1; apt.add(f2); }
}
// 城市俯瞰 (大屏幕)
const city = G();
const screens = [];
{
  const r = rng(33);
  for (let gx = -4; gx <= 4; gx++) for (let gz = 0; gz < 6; gz++) {
    if (Math.abs(gx) <= 1 && gz === 0) continue;
    const h = Math.abs(gx) <= 1 && gz < 3 ? 3 + r() * 2 : 4 + r() * 10 + gz * 1.5; building(city, gx * 4.2 + (r() - 0.5), -6 - gz * 5.5, 3.2, h, 3.2, BCOL[(gx + gz + 9) % 6]);
  }
  const rt = box(5, 4, 4, '#bba3ea', 0.08); rt.position.set(0, 2, 0); city.add(rt);
  const rail = box(5.2, 0.2, 0.2, '#ffffff', 0.04); rail.position.set(0, 4.5, 1.9); city.add(rail);
  for (let i = 0; i < 6; i++) { const p = box(0.12, 0.5, 0.12, '#ffffff', 0.03); p.position.set(-2.4 + i * 0.96, 4.25, 1.9); city.add(p); }
}
const catScreenTex = canvasTex(520, 640, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9cc2'); gr.addColorStop(1, '#ffd6e6'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = CAT.head; g.beginPath(); g.roundRect(20, 120, 480, 420, 40); g.fill();
  g.fillStyle = CAT.ear; for (const x of [60, 340]) { g.beginPath(); g.moveTo(x, 140); g.lineTo(x + 60, 30); g.lineTo(x + 120, 140); g.fill(); }
  const tmp = document.createElement('canvas'); tmp.width = 520; tmp.height = 440; drawFace(tmp.getContext('2d'), { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 1, mouth: 'w', sparkle: 1, twinkle: 1 });
  g.drawImage(tmp, 20, 130, 480, 406);
  g.fillStyle = '#ff3f7c'; g.beginPath(); g.roundRect(20, 570, 170, 50, 12); g.fill();
  g.fillStyle = '#fff'; g.font = `36px ${FONT}`; g.textBaseline = 'middle'; g.fillText('● 直播', 36, 596);
  g.fillStyle = '#a2285e'; g.fillText('全城都在看', 220, 596);
});
for (const [x, y, z, s, ry] of [[-4.6, 9.5, -9, 1.2, 0.3], [4.8, 10, -10, 1.2, -0.3], [0, 12.5, -21, 2.0, 0], [-10, 13, -20, 1.6, 0.35], [10, 13.5, -21, 1.6, -0.35]]) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; city.add(g);
  const fr = box(3.4 * s, 4.1 * s, 0.3, '#3d3550', 0.08); g.add(fr);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(3.1 * s, 3.8 * s), new THREE.MeshBasicMaterial({ map: catScreenTex, color: '#ffffff' })); sc.position.z = 0.16; g.add(sc);
  const leg = box(0.3, y, 0.3, '#6b6080', 0.04); leg.position.y = -y / 2; g.add(leg);
  screens.push({ g, sc, s });
}
// 峰会会场
const summit = G();
const voteTex = canvasTex(1024, 420, () => {});
{
  const fl = mesh(new THREE.PlaneGeometry(30, 30), std('#7f8fe0'), false, true); fl.rotation.x = -Math.PI / 2; summit.add(fl);
  const wall = mesh(new THREE.PlaneGeometry(30, 14), std('#c3b0f0'), false, true); wall.position.set(0, 7, -6); summit.add(wall);
  const tb = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.22, 48), std('#fff8f0')); tb.position.y = 1.0; summit.add(tb);
  const tbase = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.9, 48), std('#9c7ad8')); tbase.position.y = 0.45; summit.add(tbase);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.46), new THREE.MeshBasicMaterial({ map: voteTex, toneMapped: false })); scr.position.set(0.6, 7.4, -5.9); summit.add(scr);
  const fr = box(6.3, 2.76, 0.2, '#3d3550', 0.06); fr.position.set(0.6, 7.4, -6.0); summit.add(fr);
  const r = rng(77);
  for (let i = 0; i < 12; i++) {   // 抽象的小旗子 (不对应真实国家)
    const a = i / 12 * Math.PI * 2, x = Math.sin(a) * 2.0, z = Math.cos(a) * 2.0;
    const p = box(0.04, 0.5, 0.04, '#d0c8d8', 0.01); p.position.set(x, 1.36, z); summit.add(p);
    const f = box(0.3, 0.2, 0.02, BCOL[i % 6], 0.01); f.position.set(x + 0.15, 1.5, z); summit.add(f);
    const f2 = box(0.3, 0.07, 0.025, ['#ffffff', '#ffd36b', '#7fc0f2'][Math.floor(r() * 3)], 0.01); f2.position.set(x + 0.15, 1.5, z); summit.add(f2);
  }
  for (const x of [-9, 9]) { const p = mesh(new THREE.CylinderGeometry(0.4, 0.4, 14, 16), std('#efe6fb')); p.position.set(x, 7, -5.5); summit.add(p); }
}
function drawVote(lt) {
  const g = voteTex.userData.g; g.fillStyle = '#2f2a48'; g.fillRect(0, 0, 1024, 420);
  g.fillStyle = '#fff'; g.font = `56px ${FONT}`; g.textBaseline = 'middle'; g.fillText('今日议题投票', 40, 60);
  const k = smooth((lt - 0.6) / 1.4);
  [['先撸猫', 100 * k, '#ff6f9e'], ['先开会', 0, '#8fb0e0']].forEach(([s, v, c], i) => {
    const y = 160 + i * 130;
    g.fillStyle = '#fff'; g.font = `52px ${FONT}`; g.fillText(s, 40, y + 30);
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(230, y, 620, 60);
    g.fillStyle = c; g.fillRect(230, y, 6.2 * v, 60);
    g.fillStyle = '#fff'; g.fillText(`${Math.round(v)}%`, 870, y + 30);
  });
  voteTex.needsUpdate = true;
}
// 地球
const earthG = G();
const earthTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#4aa6ea'; g.fillRect(0, 0, w, h);
  const r = rng(12);
  for (let i = 0; i < 14; i++) {   // 示意大陆 (不是真实地图)
    const cx = r() * w, cy = 100 + r() * 300, n = 6 + r() * 8;
    g.fillStyle = r() < 0.75 ? '#78cf7c' : '#f2d27a';
    for (let k = 0; k < n; k++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 140, cy + (r() - 0.5) * 80, 20 + r() * 50, 14 + r() * 34, r() * 3, 0, 7); g.fill(); }
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 34); g.fillRect(0, h - 30, w, 30);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * w, 60 + r() * 400, 30 + r() * 60, 8 + r() * 10, 0, 0, 7); g.fill(); }
});
const earth = mesh(new THREE.SphereGeometry(3.2, 64, 40), std('#ffffff', { map: earthTex, roughness: 0.7 }), false, true);
earthG.add(earth);
const atmo = new THREE.Mesh(new THREE.SphereGeometry(3.45, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vN; void main(){ float k = pow(0.75 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(0.55,0.8,1.0,1.0)*k*1.6; }`,
}));
earthG.add(atmo);
// 火星
const mars = G();
const rover = makeRover(); mars.add(rover.root);
{
  const mt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e88a5a'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,70,40,0.25)' : 'rgba(255,200,160,0.2)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 5, 0, 7); g.fill(); } });
  mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(16, 16);
  const fl = mesh(new THREE.PlaneGeometry(200, 200), std('#ffffff', { map: mt }), false, true); fl.rotation.x = -Math.PI / 2; mars.add(fl);
  const r = rng(51);
  for (let i = 0; i < 26; i++) { const s = 0.2 + r() * 0.7; const rk = box(s * 1.3, s, s, ['#c76a45', '#d9845a', '#b45a3c'][i % 3], s * 0.3);
    rk.position.set((r() - 0.5) * 22, s * 0.4, -r() * 24 + 3); rk.rotation.y = r() * 3; mars.add(rk); }
  for (let i = 0; i < 6; i++) { const hl = mesh(new THREE.SphereGeometry(6 + r() * 6, 24, 12), std('#e7a07a'), false, true); hl.scale.y = 0.35; hl.position.set(-30 + i * 12, -1, -45 - r() * 10); mars.add(hl); }
}
// 太空: 旋转星系
const space = G();
const galaxy = (() => {
  const n = 2600, r = rng(99), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const cA = new THREE.Color('#ffd6f0'), cB = new THREE.Color('#9fc8ff'), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const arm = i % 3, d = Math.pow(r(), 0.7) * 16, a = arm * 2.09 + d * 0.45 + (r() - 0.5) * 0.6;
    pos[i * 3] = Math.cos(a) * d; pos[i * 3 + 1] = (r() - 0.5) * 0.8; pos[i * 3 + 2] = Math.sin(a) * d;
    c.copy(cA).lerp(cB, d / 16); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starTex = makeSparkles(1, [1, 1, 1], '#fff', 1, 1).material.uniforms.uTex.value;
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, map: starTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  return p;
})();
galaxy.position.set(0, 2, -22); galaxy.rotation.x = 0.9; space.add(galaxy);
const deepStars = makeSparkles(400, [120, 80, 60], '#ffffff', 1.4, 31, 0.02); deepStars.position.set(0, -20, -40); space.add(deepStars);
// 科普台子 + 翻倍柱子
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage); groups.push(stage);
const bars = Array.from({ length: 8 }, (_, i) => { const b = mesh(rbox(0.5, 1, 0.5, 0.08), std(['#ff8fb0', '#ffb36b', '#ffd36b', '#9fe0a8', '#7fdad0', '#7fc0f2', '#a99af2', '#e88ae0'][i])); scene.add(b); groups.push(b); return b; });

// ------------------------------------------------------------------ 角色
const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const extras = Array.from({ length: 22 }, (_, i) => { const e = makeExtra(i + 1, i === 0 ? { cap: '#ffd23f', shirt: '#ffd23f', pants: '#4a4a64' } : i >= 14 && i < 20 ? { tie: BCOL[i % 6], shirt: '#ffffff', pants: '#4a4a64' } : {}); scene.add(e.root); return e; });
const riders = Array.from({ length: 6 }, (_, i) => { const e = makeExtra(40 + i, { cap: i % 2 ? '#ffd23f' : '#4fb6f0', shirt: i % 2 ? '#ffd23f' : '#4fb6f0' }); scene.add(e.root); return e; });
const glowTex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,190,220,0.9)'); gr.addColorStop(0.4, 'rgba(255,150,200,0.35)'); gr.addColorStop(1, 'rgba(255,150,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(glow);
const aura = makeSparkles(60, [3.2, 3.2, 3.2], '#fff0a8', 0.9, 17, 0.5); aura.position.set(-0.0, 0, 0); cat.root.add(aura);
const hearts = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [16, 10, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// 可爱倍数格式化: 32 / 3.3万 / 10.7亿 / 35.2万亿 / a×10^e
const sig = x => (x >= 100 ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, ''));
function fmt(n) {
  if (n < 1e4) return [String(Math.round(n)), null];
  if (n < 1e8) return [sig(n / 1e4) + '万', null];
  if (n < 1e12) return [sig(n / 1e8) + '亿', null];
  if (n < 1e16) return [sig(n / 1e12) + '万亿', null];
  const e = Math.floor(Math.log10(n)); return [(n / 10 ** e).toFixed(1) + '×10', String(e)];
}
function drawHUD(i, lt) {
  const sc = SCENES[i], [, name, m1, , , who, side] = sc;
  if (!who) return;
  const prev = name === 'back' ? 0 : (SCENES[i - 1] && SCENES[i - 1][5] ? SCENES[i - 1][2] : 0);
  const m = name === 'back' ? 0 : lerp(prev, m1, smooth(lt / 0.7));
  const x = 34, y = 520;
  txt('可爱倍数', x, y, 46, '#fff', INK, 8, 'left');
  txt('C U T E N E S S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const [s, ex] = fmt(2 ** m);
  let ns = 100 * (0.7 + 0.3 * back(lt / 0.4));
  ctx.font = `${ns}px ${FONT}`; const fullW = ctx.measureText('×' + s).width + (ex ? ns * 0.5 : 0);
  if (fullW > 470) ns *= 470 / fullW;
  const big = ex ? s : '×' + s;
  txt(big, x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(big).width;
  if (ex) txt(ex, x + w + 4, y + 112 - ns * 0.35, ns * 0.5, '#fff', INK, 7, 'left');
  [`第 ${Math.round(m)} 分钟`, `被萌到: ${who}`, `副作用: ${side}`].forEach((l, k) => txt(l, x, y + 192 + k * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 318, 250, 48, 24); ctx.fill();
  txt(isBack ? '本来就最可爱' : '每分钟 ×2', x + 125, y + 343, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.m33], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 3.0) * 0.6 + (gt > STARTS[IDX.m76] ? 0.4 : 0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 90; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 12) * 56;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const lvl = m => clamp(m / 76);
function heartsUp(lt, cx, cy, cz, spread, n = 14, size = 0.35, rise = 3.5) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * 0.45 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), cy + u * rise, cz + Math.cos(i * 1.3) * spread * 0.4);
    h.scale.setScalar(size * Math.sin(Math.PI * u) + 0.01); });
}
function placeCat(x, y, z, ry, lt, gt, m, o = {}) {
  cat.root.position.set(x, y, z); cat.root.rotation.y = ry;
  const l = lvl(m);
  cat.update(gt, { dropY: o.noDrop ? 0 : drop(lt), sparkle: m >= 5 ? 0.5 + 0.5 * l : 0, yaw: 0.35 * Math.sin(lt * 1.6), tilt: 0.18 * Math.sin(lt * 2.1), look: Math.sin(lt * 1.4), ...o });
  aura.visible = m >= 10; aura.material.uniforms.uSize.value = 0.6 + 1.2 * l;
  glow.visible = m >= 5; glow.position.set(x, y + 1.2 * cat.root.scale.x, z - 0.6 * cat.root.scale.x);
  glow.scale.setScalar((2.5 + 5 * l) * cat.root.scale.x * (1 + 0.06 * Math.sin(gt * 4)));
}
function crowdFace(e, ex, ez, tx = 0, tz = 0) { return Math.atan2(tx - ex, tz - ez); }

function setup(name, lt, dur, gt, m) {
  for (const g of groups) g.visible = false;
  cat.root.visible = person.root.visible = false; extras.forEach(e => e.root.visible = false); riders.forEach(e => e.root.visible = false);
  hearts.forEach(h => h.visible = false); glow.visible = false; aura.visible = false;
  extras.forEach(e => { e.root.scale.setScalar(1); e.root.quaternion.identity(); }); earthG.scale.setScalar(1);
  cat.root.scale.setScalar(1); cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  bloom.strength = 0.18; sparkRoom.visible = petals.visible = true;
  setSky('#79b6f0', '#cfe6fb'); setSun(0, 0, 7);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.8 + i); c.scale.x = 1 + 0.08 * Math.sin(gt * 2.3 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  switch (name) {
    case 'title': {
      room.visible = true;
      placeCat(0.75, 0, 0.6, -0.35, lt, gt, 0, { hop: 1, noDrop: true });
      person.root.position.set(-0.95, 0, 0.2); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.8, 16.5]; camTgt = [0, 1.9, 0];
      break;
    }
    case 'm0': {
      room.visible = true;
      placeCat(0.7, 0, 0.6, -0.5, lt, gt, 0, { yaw: -0.4 + 0.2 * Math.sin(lt * 2), look: -0.8 });
      person.root.position.set(-1.0, 0, 0.1); person.root.rotation.y = 0.5; person.update(lt, { reach: lt > 1.0, headYaw: 0.2 });
      heartsUp(lt, -1.0, 3.2, 0.2, 0.5, 5, 0.3, 1.6);
      L(() => { const [x, y] = proj(person.root, [0, 4.2, 0]); pop('好可爱！', x + 220, y - 40, 60, PINK, lt - 0.9); });
      L(() => pill('被萌到: 1 人', 540, 1300, 42, PINK, '#fff', lt - 1.6));
      camPos = [0, 2.6, 16]; camTgt = [-0.1, 2.0, 0];
      break;
    }
    case 'm5': {      // 快递小哥放下快递, 举着手机不走了
      room.visible = true;
      placeCat(-0.6, 0, 0.7, 0.55, lt, gt, m, { yaw: 0.3 + 0.25 * Math.sin(lt * 1.8), look: 0.7 });
      const c = extras[0]; c.root.position.set(1.5, 0, 0.0); c.root.rotation.y = -0.85;
      c.update(lt, { phone: smooth((lt - 1.0) / 0.4), jump: lt > 1.4 ? 0.4 : 0 });
      const pd = clamp((lt - 0.3) / 0.5);
      parcel.visible = true; parcel.position.set(1.0, (1 - bounce(pd)) * 1.4, 0.9); parcel.rotation.y = 0.3;
      heartsUp(lt, 1.5, 2.6, 0, 0.4, 5, 0.3, 1.5);
      L(() => { const [x, y] = proj(parcel, [0, 0.9, 0]); pop('咚', x, y, 56, LAV, lt - 0.7); });
      L(() => { const [x, y] = proj(c.root, [0, 2.9, 0]); pill('下一单？不送了', x - 20, y, 40, GOLD, '#fff', lt - 1.5); });
      camPos = [0.2, 2.6, 16]; camTgt = [0.4, 1.9, 0];
      break;
    }
    case 'm10': {     // 整栋楼的窗户都探出头
      apt.visible = true; ground.visible = true; setSun(0, -1, 10);
      cat.root.scale.setScalar(1.5); placeCat(0, 0, 4, 0, lt, gt, m);
      let k = 1;
      WIN_X.forEach((wx, ci) => WIN_Y.forEach((wy, ri) => {
        const e = extras[k++]; if (!e) return;
        const order = (ri * 4 + ci * 7) % 16, a = smooth((lt - 0.25 - order * 0.07) / 0.3);
        e.root.position.set(wx, wy - 1.1 - 0.6 * (1 - a), -3.0 + 0.15 * a); e.root.rotation.y = crowdFace(e, wx, -3, 0, 6) * 0.5;
        e.root.visible = a > 0; if (a > 0) e.update(lt, { wave: (ci + ri) % 3 === 0, phone: (ci + ri) % 3 === 1 ? 1 : 0, yaw: 0 });
        if (a <= 0) e.root.visible = false;
      }));
      heartsUp(lt, 0, 2, -2, 4, 16, 0.45, 8);
      L(() => pill('整栋楼: 全员下线', 540, 1290, 42, PINK, '#fff', lt - 1.8));
      camPos = [0, 2.6, 25]; camTgt = [0, 4.4, 0]; fov = 32;
      break;
    }
    case 'm15': {     // 车都停了, 司机下车拍照
      street.visible = true; ground.visible = true; setSun(0, -3, 12);
      placeCat(0, 0, 1.2, 0, lt, gt, m);
      cars.forEach((c, i) => {
        const lane = i % 2 ? 1.6 : -1.6, z = -2.6 - Math.floor(i / 2) * 3.4;
        const stop = smooth(lt / 0.7);
        c.root.visible = true; c.root.position.set(lane, 0, z + (1 - stop) * 3); c.root.rotation.y = -Math.PI / 2;
        c.lights.forEach(l => l.material.emissiveIntensity = 0.6 + 0.6 * ((gt * 3 + i) % 1 < 0.5 ? 1 : 0));
      });
      for (let i = 0; i < 8; i++) {
        const e = extras[1 + i], c = cars[i], side = i % 2 ? 1 : -1;
        const out = smooth((lt - 0.7 - i * 0.08) / 0.4);
        const ex = c.root.position.x + side * lerp(0.2, 1.0, out), ez = c.root.position.z + 0.5;
        e.root.position.set(ex, 0, ez); e.root.rotation.y = crowdFace(e, ex, ez, 0, 1.2);
        e.root.visible = out > 0.05; if (e.root.visible) e.update(lt, { phone: smooth((lt - 1.1 - i * 0.08) / 0.3), jump: i % 3 === 0 ? 0.3 : 0 });
      }
      L(() => pop('嘀——', 820, 600, 72, LAV, lt - 0.2));
      L(() => pill('全线堵车 · 无人抱怨', 540, 1290, 42, PINK, '#fff', lt - 1.6));
      camPos = [0, 4.0, 11.5]; camTgt = [0, 1.0, -3]; fov = 40;
      break;
    }
    case 'm20': {     // 全城大屏
      city.visible = true; ground.visible = true; setSun(0, -6, 16);
      placeCat(0, 4, 0.2, 0, lt, gt, m);
      screens.forEach((s, i) => { const a = back(clamp((lt - 0.3 - i * 0.22) / 0.35)); s.g.scale.setScalar(Math.max(0.001, a)); s.sc.material.color.setScalar(0.85 + 0.15 * Math.sin(gt * 6 + i)); });
      bloom.strength = 0.3;
      L(() => pill('全城大屏 · 同步直播', 540, 1290, 42, PINK, '#fff', lt - 1.4));
      camPos = [0, 7.2, 14]; camTgt = [0, 6.0, -10]; fov = 44;
      break;
    }
    case 'm25': {     // 外卖骑手都停下来
      street.visible = true; ground.visible = true; setSun(0, -3, 12);
      placeCat(0, 0, 1.2, 0, lt, gt, m);
      scooters.forEach((s, i) => {
        const side = i % 2 ? 1 : -1, z = -1.8 - Math.floor(i / 2) * 2.6, stop = smooth((lt - i * 0.1) / 0.6);
        s.root.visible = true; s.root.position.set(side * (1.2 + 0.3 * (i % 3)), 0, z + (1 - stop) * 4); s.root.rotation.y = -Math.PI / 2 + side * 0.4;
        const e = riders[i], ex = s.root.position.x + side * 0.7, ez = s.root.position.z + 0.3;
        e.root.position.set(ex, 0, ez); e.root.rotation.y = crowdFace(e, ex, ez, 0, 1.2);
        e.update(lt, { phone: smooth((lt - 0.8 - i * 0.1) / 0.3), clap: i === 2 });
      });
      L(() => {   // 评价弹窗
        const a = lt - 1.3; if (a < 0) return;
        const s = back(a / 0.35), bx = 540, by = 1170 + 5 * Math.sin(a * 3);
        ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-330, -110, 660, 220, 28); ctx.fill();
        txt('订单已超时 47 分钟', 0, -50, 40, '#8a7a90'); txt('★★★★★  五星好评', 0, 30, 56, GOLD); ctx.restore();
      });
      camPos = [0, 3.4, 10.5]; camTgt = [0, 1.0, -2]; fov = 40;
      break;
    }
    case 'm30': {     // 全球峰会
      summit.visible = true; setSun(0, 0, 8); drawVote(lt);
      placeCat(0, 1.11, 0, 0, lt, gt, m);
      for (let i = 0; i < 8; i++) {
        const e = extras[14 + i] || extras[i], a = Math.PI * (0.35 + 1.3 * i / 7) + Math.PI / 2;
        const ex = Math.cos(a) * 3.1, ez = -Math.sin(a) * 3.1 + 0.2;
        e.root.position.set(ex, 0, ez); e.root.rotation.y = crowdFace(e, ex, ez, 0, 0);
        e.update(lt, { clap: lt > 1.6 && i % 2 === 0, wave: lt > 1.6 && i % 2 === 1, jump: lt > 2.0 ? 0.3 : 0 });
      }
      L(() => pop('全票通过！', 540, 720, 76, PINK, lt - 2.0));
      camPos = [0, 6.0, 15]; camTgt = [0, 4.0, -2]; fov = 38;
      break;
    }
    case 'm33': {     // 地球
      earthG.visible = true; space.visible = true; setSky('#3b2f8a', '#8a6ad8'); sparkRoom.visible = false;
      hemi.intensity = 1.6; hemi.color.set('#ffffff'); sun.intensity = 2.6; setSun(0, 0, 6);
      earthG.position.set(0, -1.6, 0); earth.rotation.y = gt * 0.25;
      placeCat(0, 1.55, 0, 0, lt, gt, m);
      for (let i = 0; i < 14; i++) {   // 小人站满地球
        const e = extras[1 + i], a = -1.25 + 2.5 * (i / 13) + 0.04 * Math.sin(i * 7), b = 0.35 + 0.35 * ((i * 5) % 3) / 2;
        const n = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)).normalize();
        e.root.position.copy(n.clone().multiplyScalar(3.18)).add(earthG.position); e.root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        e.root.scale.setScalar(0.32); e.update(lt, { wave: i % 2 === 0, jump: 0.5 }); e.root.visible = lt > 0.3 + (i % 5) * 0.08;
      }
      heartsUp(lt, 0, -0.5, 1.5, 3.2, 24, 0.5, 6);
      bloom.strength = 0.35;
      L(() => pill('世界人口 约82亿', 300, 1250, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.0));
      L(() => pill('可爱 约86亿倍', 780, 1250, 42, PINK, '#fff', lt - 1.5));
      camPos = [0, 2.4, 14]; camTgt = [0, 1.0, 0]; fov = 36;
      break;
    }
    case 'm45': {     // 火星车掉头拍照
      mars.visible = true; setSky('#f2a37c', '#fad7bd'); sparkRoom.visible = false;
      hemi.color.set('#ffe2d0'); hemi.groundColor.set('#c07050'); sun.color.set('#ffe0c8'); setSun(0, 0, 8);
      placeCat(-0.9, 0, 0.6, 0.4, lt, gt, m, { helmet: true, hop: lt > 1.6 ? 0.5 : 0 });
      rover.root.position.set(1.4, 0, -0.8); rover.root.rotation.y = lerp(-1.2, -0.75, smooth(lt / 1.2));
      rover.mast.rotation.y = lerp(1.6, 0, smooth((lt - 0.3) / 0.8));
      rover.camHead.rotation.x = 0.15 * Math.sin(gt * 2);
      const fl = [1.5, 2.2].some(f => lt > f && lt < f + 0.12);
      rover.flash.intensity = fl ? 40 : 0;
      L(() => { if (fl) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(0, 0, W, H); } });
      L(() => { const [x, y] = proj(rover.camHead, [0, 0.5, 0]); pop('咔嚓!', x, y - 30, 64, PINK, lt - 1.5); });
      L(() => pill('火星车: 这张发回地球', 540, 1290, 42, SKY, '#fff', lt - 2.0));
      camPos = [0.2, 2.8, 13.5]; camTgt = [0.2, 1.6, 0]; fov = 32;
      break;
    }
    case 'm76': {     // 全宇宙
      space.visible = true; earthG.visible = true; setSky('#1d1650', '#4a2f8e'); sparkRoom.visible = false;
      hemi.intensity = 1.7; hemi.color.set('#ffe8f6'); sun.intensity = 2.4; setSun(0, 0, 8);
      earthG.position.set(-2.6, -2.6, 2); earthG.scale.setScalar(0.22); earth.rotation.y = gt * 0.4;
      galaxy.rotation.y = gt * 0.25; galaxy.position.set(0, 2.5, -22);
      cat.root.scale.setScalar(lerp(1.2, 2.0, smooth(lt / dur)));
      placeCat(0, -1.4, 0, 0, lt, gt, m, { hop: 0.4 });
      heartsUp(lt, 0, -1, 1, 3.5, 24, 0.6, 9);
      bloom.strength = 0.5;
      L(() => pill('可观测宇宙的恒星', 540, 1160, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 1.2));
      L(() => pill('估计约 10的22～24次方 颗', 540, 1262, 40, LAV, '#fff', lt - 1.5));
      camPos = [0, 1.6, 14]; camTgt = [0, 1.4, 0]; fov = 38;
      break;
    }
    case 'why': {     // 翻倍柱子
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      placeCat(-1.0, 0, 0.6, 0.5, lt, gt, 0, { yaw: 0.6, look: 1, sparkle: 0 });
      bars.forEach((b, i) => {
        const g = smooth((lt - 0.2 - i * 0.3) / 0.35), h = 0.08 * 2 ** i * g + 0.001;
        b.visible = g > 0; b.scale.set(1, h, 1); b.position.set(-0.3 + i * 0.36, h / 2, -0.6 - i * 0.12);
      });
      L(() => bars.forEach((b, i) => { const g = lt - 0.2 - i * 0.3; if (i > 0 && g > 0.2) { const [x, y] = projW([b.position.x, b.scale.y + 0.25, b.position.z]); if (y > 60) txt('×2', x, y, 30, '#fff', INK, 6); } }));
      [['第10分钟 ≈ 一千倍', '#ffffff'], ['第20分钟 ≈ 一百万倍', '#ffffff'], ['第30分钟 ≈ 十亿倍', '#ffffff'], ['一张纸对折42次  理论上能到月球', '#ffe98f']]
        .forEach(([s, bg], i) => L(() => pill(s, 540, 250 + i * 104, 38, bg, INK, lt - 1.0 - i * 0.6)));
      camPos = [0.5, 2.4, 12.5]; camTgt = [0.5, 1.8, 0]; fov = 36;
      break;
    }
    case 'back': {
      room.visible = true;
      const w = clamp((lt - 0.3) / 2.2);
      cat.root.position.set(lerp(-1.2, 0.2, smooth(w)), 0, lerp(0.9, 0.5, w)); cat.root.rotation.y = 0.9 - 0.4 * w;
      cat.update(gt, { eyes: lt > 2.6 ? 'happy' : 'normal', walk: w < 1 ? 1 : 0, yaw: -0.3 - 0.2 * w, pitch: -0.25 * w });
      person.root.position.set(1.3, 0, -0.2); person.root.rotation.y = -0.7; person.update(lt, { headYaw: 0.3, reach: w >= 1 });
      heartsUp(lt, 0.6, 1, 0.5, 1.6, 14, 0.35, 3.5);
      hemi.color.set('#ffe6d6'); bloom.strength = 0.22;
      L(() => pill('只有你  就够了', 540, 1290, 42, MINT, '#fff', lt - 2.8));
      camPos = [0, 2.6, 16]; camTgt = [0, 1.9, 0];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      heartsUp(lt, 0, 0.5, 0, 1.6, 10, 0.3, 3.5);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  parcel.visible = name === 'm5';
  cars.forEach(c => c.root.visible = name === 'm15'); scooters.forEach(c => c.root.visible = name === 'm25');
  camera.fov = fov; camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { m33: 0.015, m76: 0.04 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt, sc[2]);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.position.copy(camera.position).add(new THREE.Vector3(0, -4, -8));
  petals.position.copy(camera.position).add(new THREE.Vector3(0, -5, -9));
  for (const p of [sparkRoom, petals, aura, deepStars]) p.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如你家猫', 0, -55, 74, INK); txt('每分钟可爱一倍', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 610, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不用变得更可爱', 540, 560, 66, '#ffffff', '#c23f74', 12);
    txt('因为在你这里，它早就满分了', 540, 680, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你家猫有多可爱？评论区晒一晒 ↓', 540, 790, 50, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(i, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.SCENE_TIMES = SCENES.map((s, i) => [s[1], STARTS[i], s[0]]);
window.READY = true;
