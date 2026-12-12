// 《假如你家猫的半夜跑酷每晚升级一次》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 圈数起, 圈数止, 字幕, 英文, 时间, 状态]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.2, 'dash', 0, 8, '第1晚：凌晨2点突然冲刺\n地板变成了跑道', 'Night 1, 2 AM: a sudden sprint. The floor becomes a racetrack.', '02:00', '原地起飞'],
  [3.2, 'sofa', 8, 20, '第2晚：跳沙发、蹬墙\n像在拍动作片', 'Night 2: sofa jumps and wall kicks, like an action movie.', '02:15', '蹬墙跳'],
  [3.0, 'tree', 20, 36, '第3晚：三秒冲上猫爬架\n顶层晃了三晃', 'Night 3: top of the cat tree in three seconds flat.', '02:40', '猫爬架在晃'],
  [3.2, 'bed', 36, 60, '第4晚：从熟睡的你身上\n踩了过去', 'Night 4: straight across you while you sleep.', '03:00', '踩醒主人'],
  [2.8, 'ghost', 60, 150, '第5晚：跑得太快\n出现了残影', 'Night 5: so fast it leaves afterimages.', '03:30', '残影 ×4'],
  [3.6, 'wall', 150, 999, '第6晚：直接跑上了墙\n整个房间都在震', 'Night 6: loops up the wall. The whole room is shaking.', '04:00', '无视重力'],
  [5.0, 'why', 0, 0, '不是疯了！这叫“疯跑时间”\n学名 FRAPs', 'Not crazy. Vets call it FRAPs: frenetic random activity periods.', '', ''],
  [4.8, 'fix', 0, 0, '睡前陪它玩10–15分钟\n再喂一顿，它就安心睡了', 'Play 10–15 minutes before bed, then feed it: hunt, eat, sleep.', '22:30', '电量放完'],
  [3.4, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const NIGHT = new Set(['title', 'dash', 'sofa', 'tree', 'bed', 'ghost', 'wall']);
const DANMAKU = ['我家猫每晚准时2点', '楼下邻居：？', '像被附身了', '跑酷冠军', '猫：我在练功', '哈哈哈哈哈', '踩脸警告',
  '残影都出来了', '电量100%', '半夜蹦迪', 'awsl', '+1', '物理学不存在了', '真实', '我家的也这样'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.2); lampLight.position.set(0.95, 1.55, -2.7); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 夜晚卧室
const room = new THREE.Group(); scene.add(room);
const SEAT_Y = 1.05, BACK_Y = 1.72, BED_TOP = 0.65, BLANKET_Y = 1.42;
const TREE = { x: -0.15, z: -2.7, levels: [[0.25, 0.85], [-0.5, 1.65], [0.15, 2.45]] };   // [x 偏移, 顶面高度]
let windowMat, curtains = [], tree, lampShade, pillow, blanket, nightstand;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  // 墙: 粉紫墙 + 小星星墙纸
  const wallTex = (base) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(base.length * 7);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 5; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.sin(a), y - rr * Math.cos(a)); } g.fill(); }
  });
  const bw = wallTex('#f2a7c3'); bw.wrapS = bw.wrapT = THREE.RepeatWrapping; bw.repeat.set(5, 3);
  const sw = wallTex('#b99ae6'); sw.wrapS = sw.wrapT = THREE.RepeatWrapping; sw.repeat.set(3, 3);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: bw }), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const wl = mesh(new THREE.PlaneGeometry(10, 9), std('#ffffff', { map: sw }), false, true); wl.rotation.y = -sx * Math.PI / 2; wl.position.set(sx * 3.8, 4.5, 1.6); room.add(wl); }
  // 窗户: 夜空 + 月亮 + 马卡龙小城亮着灯 (白天版另画一张)
  const drawWindow = (night) => canvasTex(512, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#2b2f86'); gr.addColorStop(1, '#8a6cd0'); } else { gr.addColorStop(0, '#ff9f7a'); gr.addColorStop(1, '#ffd38a'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (night) {
      g.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.55, 3, 3); } g.globalAlpha = 1;
      g.shadowColor = '#fff3b0'; g.shadowBlur = 40; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(380, 90, 46, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#2b2f86'; g.beginPath(); g.arc(400, 78, 40, 0, 7); g.fill();   // 月牙
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 260, 60, 0, 7); g.fill(); }
    const cols = night ? ['#c86a9a', '#6a7fd0', '#c99a58', '#5aa088', '#8b72c8'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = night ? (r() < 0.55 ? '#ffe27a' : 'rgba(40,30,80,0.6)') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  const winNight = drawWindow(true), winDay = drawWindow(false);
  windowMat = new THREE.MeshBasicMaterial({ map: winNight }); windowMat.userData = { winNight, winDay };
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘 (挂在顶上摆动)
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 珊瑚色沙发 (左后)
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 (底座处可晃)
  tree = new THREE.Group(); tree.position.set(TREE.x, 0, TREE.z); room.add(tree);
  const base_ = box(1.2, 0.14, 1.0, '#c9b3f0', 0.05); base_.position.y = 0.07; tree.add(base_);
  const post = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 16), std('#d8b07a')); post.position.y = 1.25; tree.add(post);
  for (let i = 0; i < 14; i++) { const ring = mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), std('#b98a52')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25 + i * 0.16; tree.add(ring); }
  TREE.levels.forEach(([ox, y], i) => {
    const pl = box(0.85, 0.14, 0.8, ['#f7a6c4', '#9fd0f2', '#ffd36e'][i], 0.05); pl.position.set(ox, y - 0.07, 0); tree.add(pl);
    if (ox !== 0) { const arm = box(Math.abs(ox), 0.08, 0.12, '#d8b07a', 0.03); arm.position.set(ox / 2, y - 0.18, 0); tree.add(arm); }
  });
  const ball = mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#ff7aa8')); ball.position.set(0.55, 2.05, 0.2); tree.add(ball);
  // 床 (右侧): 床架 + 床垫 + 床头板 + 枕头 + 小被子
  const bedBase = box(2.0, 0.4, 2.9, '#c98a5e', 0.06); bedBase.position.set(2.3, 0.2, -1.55); room.add(bedBase);
  const matt = box(1.92, 0.25, 2.8, '#ffffff', 0.08); matt.position.set(2.3, 0.53, -1.55); room.add(matt);
  const head = box(2.1, 1.4, 0.2, '#f39ab8', 0.08); head.position.set(2.3, 0.9, -3.05); room.add(head);
  pillow = box(1.0, 0.22, 0.5, '#fff6fa', 0.1); pillow.position.set(2.3, BED_TOP + 0.11, -2.55); room.add(pillow);
  const blTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8fc6f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (let y = 16; y < h; y += 48) for (let x = 16 + (y / 48 % 2) * 24; x < w; x += 48) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  });
  blanket = box(1.98, 0.78, 1.55, std('#ffffff', { map: blTex }), 0.18); blanket.position.set(2.3, BED_TOP + 0.38, -0.9); room.add(blanket);
  // 床头柜 + 台灯
  nightstand = new THREE.Group(); nightstand.position.set(0.95, 0, -2.75); room.add(nightstand);
  const ns = box(0.55, 0.75, 0.55, '#ffffff', 0.05); ns.position.y = 0.375; nightstand.add(ns);
  const lb = mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.38, 12), std('#f2c14e')); lb.position.y = 0.94; nightstand.add(lb);
  lampShade = mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 16, 1, true), std('#ffe7a8', { emissive: new THREE.Color('#ffb85c'), emissiveIntensity: 1.2, side: THREE.DoubleSide }));
  lampShade.position.y = 1.25; nightstand.add(lampShade);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
}
// 地上的球 + 食盆 + 逗猫棒
const balls = [['#ff6b7a', 1.0, 0.18, 1.4], ['#5aa0f0', -1.4, 0.18, 1.2], ['#ffd34d', -0.9, 0.15, 0.0]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); b.userData.home = [x, r, z]; room.add(b); return b;
});
const bowl = new THREE.Group(); room.add(bowl);
{ const b = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); b.position.y = 0.1; bowl.add(b);
  const food = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 32), std('#d9915a')); food.position.y = 0.19; bowl.add(food); }
bowl.position.set(0.6, 0, 1.75);
const wand = new THREE.Group(); scene.add(wand);
const stick = box(0.05, 0.05, 1.3, '#c58a5a', 0.02); stick.position.z = 0.65; wand.add(stick);
const feather = new THREE.Group(); scene.add(feather);
for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(0.06, 0.38, 6), std(['#ff7aa8', '#ffd34d', '#7fd0ff', '#ff7aa8', '#b28cff'][i])); f.rotation.z = (i - 2) * 0.35; f.position.y = 0.16; feather.add(f); }
const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: '#ffffff' })); scene.add(string);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCat(); scene.add(cat.root);
// 残影猫: 半透明, 不投影
const ghosts = [0.5, 0.36, 0.24, 0.14].map(op => {
  const g = makeCat(); scene.add(g.root);
  g.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = false;
    o.material.emissive = new THREE.Color('#ff9fd0'); o.material.emissiveIntensity = 0.35; o.castShadow = false; o.receiveShadow = false; } });
  return g;
});
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [14, 8, 10], '#fff4c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 路径: [t, x, y, z, 跳跃高度]
function path(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) { const a = keys[0], b = keys[1]; return { p: [a[1], a[2], a[3]], d: [b[1] - a[1], b[3] - a[3]], air: false, still: true }; }
  for (let i = 0; i < n - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0] || i === n - 2) {
      const u = clamp((t - a[0]) / (b[0] - a[0])), h = b[4] || 0;
      let d = [b[1] - a[1], b[3] - a[3]];
      if (Math.hypot(...d) < 0.05 && i + 2 < n) d = [keys[i + 2][1] - b[1], keys[i + 2][3] - b[3]];
      return { p: [lerp(a[1], b[1], u), lerp(a[2], b[2], u) + h * 4 * u * (1 - u), lerp(a[3], b[3], u)], d,
               air: h > 0 && u > 0 && u < 1, still: t > b[0], u };
    }
  }
}
// 每段猫的姿势: 返回 { pos, yaw, q?(四元数), opt } — 残影用同一个函数取更早的时刻
const PATHS = {
  sofa: [[0, 1.9, 0, 1.0], [0.55, -0.6, 0, 0.2], [0.95, -1.6, SEAT_Y, -2.35, 0.9], [1.3, -2.3, BACK_Y, -2.95, 0.6],
         [1.65, -3.0, 2.6, -3.15, 0.5], [2.35, -0.4, 0, 0.6, 1.0], [3.2, 1.9, 0, 1.2]],
  tree: [[0, 1.8, 0, 1.1], [0.55, 0.3, 0, -1.5], [0.95, TREE.x + 0.25, 0.85, TREE.z, 0.6], [1.35, TREE.x - 0.5, 1.65, TREE.z, 0.6],
         [1.75, TREE.x + 0.15, 2.45, TREE.z, 0.6], [2.4, TREE.x + 0.15, 2.45, TREE.z], [3.0, 0.6, 0, 0.7, 1.0]],
  bed: [[0, 0.6, 0, 0.9], [0.45, 2.3, 0, 0.6], [0.8, 2.3, BLANKET_Y, -0.4, 0.7], [1.3, 2.3, BLANKET_Y, -2.3], [1.75, 0.5, 0, -1.4, 0.8], [3.2, -1.6, 0, 1.2]],
};
const LOOP = { c: [1.1, 3.05, -3.0], r: 1.6 };
const loopRing = new THREE.Mesh(new THREE.TorusGeometry(LOOP.r - 0.05, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: '#fff27a', transparent: true, opacity: 0.8 }));
loopRing.position.set(LOOP.c[0], LOOP.c[1], -3.33); scene.add(loopRing);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
function catPose(name, lt) {
  const o = { run: 1, ears: 0.55, tails: { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -1.0, amp: 0.3, hz: 3, curl: 0.02 }, look: 0 };
  switch (name) {
    case 'dash': {   // 8 字冲刺
      const w = 2.4, x = 1.35 * Math.sin(lt * w), z = 0.7 + 0.55 * Math.sin(lt * w * 2);
      const dx = 1.35 * w * Math.cos(lt * w), dz = 0.55 * 2 * w * Math.cos(lt * w * 2);
      if (lt < 0.35) return { pos: [0, 0, 0.7], yaw: 0, opt: { ...o, run: 0, ears: 0, eyes: 'normal', yaw: 0.3 * Math.sin(lt * 20), tails: { mode: 'single' } } };
      return { pos: [x, 0, z], yaw: Math.atan2(dx, dz), opt: o };
    }
    case 'sofa': case 'tree': case 'bed': {
      const P = path(PATHS[name], lt);
      const top = name === 'tree' && lt > 1.75 && lt < 2.4;
      return { pos: P.p, yaw: Math.atan2(P.d[0], P.d[1]), opt: { ...o, run: P.air ? 0.25 : top ? 0 : 1, pitch: P.air ? -0.2 : 0,
        yaw: top ? 0.6 * Math.sin(lt * 9) : 0, look: top ? Math.sin(lt * 9) : 0 }, air: P.air, wallKick: name === 'sofa' && Math.abs(lt - 1.65) < 0.12 };
    }
    case 'ghost': {  // 地毯上转圈, 越来越快
      const a = lt * 3.2 + lt * lt * 1.3, r = 1.15;
      return { pos: [r * Math.sin(a), 0, 0.6 + r * Math.cos(a)], yaw: a + Math.PI / 2, opt: o };
    }
    case 'wall': {   // 在后墙上绕大圈: 脚朝外, 头顶朝圆心
      const a = 0.4 + lt * 3.2 + lt * lt * 0.7, [cx, cy, cz] = LOOP.c, r = LOOP.r;
      const pos = [cx + r * Math.sin(a), cy - r * Math.cos(a), cz];
      const f = new THREE.Vector3(Math.cos(a), Math.sin(a), 0), u = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
      _m.makeBasis(new THREE.Vector3().crossVectors(u, f), u, f);
      return { pos, q: _q.clone().setFromRotationMatrix(_m), opt: o };
    }
  }
  return null;
}
function placeCat(c, pose, t, scale = 1) {
  c.root.position.set(...pose.pos); c.root.scale.setScalar(scale);
  if (pose.q) c.root.quaternion.copy(pose.q); else c.root.rotation.set(0, pose.yaw, 0);
  c.update(t, pose.opt);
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
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function speedLines(gt, k, seed = 3) {   // 漫画速度线, 从屏幕边缘往中心
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2, r0 = 620 + r() * 300, r1 = r0 + 260 + r() * 300;
    ctx.lineWidth = 3 + r() * 6;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 1000 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 1000 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , time, status] = sc;
  if (!time) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('跑酷圈数', x, y, 46, '#fff', INK, 8, 'left');
  txt('Z O O M I E S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  const col = name === 'wall' ? `hsl(${(lt * 400) % 360},90%,72%)` : '#fff';
  txt(String(v), x, y + 112, ns, col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('圈', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  [`时间: ${time}`, `状态: ${status}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isFix = name === 'fix';
  ctx.fillStyle = isFix ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 240, 48, 24); ctx.fill();
  txt(isFix ? '安心睡觉' : '+1 疯狂等级', x + 120, y + 305, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a4a', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.ghost], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function lighting(night, gt) {
  if (night) {
    hemi.color.set('#d9c8ff'); hemi.groundColor.set('#8a5aa0'); hemi.intensity = 1.35;
    sun.color.set('#c4ccff'); sun.intensity = 1.5; sun.position.set(-4, 8, 5);
    lampLight.intensity = 7 + 0.4 * Math.sin(gt * 3); lampShade.material.emissiveIntensity = 1.3;
    windowMat.map = windowMat.userData.winNight; setSky('#232a78', '#6f58c0');
    bloom.strength = 0.3;
  } else {
    hemi.color.set('#fff2e6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.55;
    sun.color.set('#ffe2c4'); sun.intensity = 2.2; sun.position.set(-4, 9, 6);
    lampLight.intensity = 3; lampShade.material.emissiveIntensity = 0.9;
    windowMat.map = windowMat.userData.winDay; setSky('#ff9fb8', '#ffd7a8');
    bloom.strength = 0.2;
  }
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  ghosts.forEach(g => g.root.visible = false); loopRing.visible = false;
  wand.visible = feather.visible = string.visible = false; hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  person.root.rotation.set(0, 0, 0); person.root.position.set(0, 0, 0); person.root.scale.setScalar(1);
  camera.fov = 30;
  lighting(NIGHT.has(name), gt);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  tree.rotation.set(0, 0, 0); nightstand.rotation.set(0, 0, 0); pillow.position.y = BED_TOP + 0.11; pillow.rotation.set(0, 0, 0);
  balls.forEach((b, i) => { const [x, r, z] = b.userData.home; b.position.set(x, r + 0.04 * Math.abs(Math.sin(gt * 3 + i)), z); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const ghostTrail = (scale = 1, dt = 0.055) => ghosts.forEach((g, k) => { const pz = catPose(name, lt - (k + 1) * dt); g.root.visible = true; placeCat(g, pz, gt - (k + 1) * dt, scale); });
  switch (name) {
    case 'title': {
      cat.root.position.set(0.75, 0, 0.9); cat.root.rotation.y = -0.35;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), ears: 0.3 });
      person.root.position.set(-0.95, 0, 0.5); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'dash': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt);
      if (lt > 0.35) ghostTrail(1, 0.05), ghosts.forEach((g, k) => g.root.visible = k < 2);
      camPos = [0, 2.6, 12.5]; camTgt = [0, 1.0, 0.6]; camera.fov = 34;
      L(() => pop('！', 540, 900, 130, RED, lt - 0.05, 0.45));
      L(() => pop('嗖——', 280, 1200, 72, LAV, lt - 0.6));
      L(() => pop('嗖——', 800, 980, 72, PINK, lt - 1.5));
      break;
    }
    case 'sofa': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt);
      camPos = [-1.0, 3.0, 11.5]; camTgt = [-1.9, 2.2, -1.8]; camera.fov = 40;
      L(() => { const [x, y] = projP([-1.6, SEAT_Y + 0.6, -2.35]); pop('嘿！', x, y - 40, 64, PINK, lt - 0.95, 0.8); });
      L(() => { const [x, y] = projP([-3.0, 3.4, -3.1]); pop('蹬墙跳！', clamp(x, 220, 860), y - 40, 66, RED, lt - 1.62); });
      L(() => { const [x, y] = projP([-0.4, 0, 0.6]); pop('咚', x, y - 60, 70, LAV, lt - 2.35, 0.8); });
      break;
    }
    case 'tree': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt);
      const land = [0.95, 1.35, 1.75, 3.0].filter(t => lt >= t).pop();
      const wob = lt > 1.75 ? 0.07 * Math.exp(-(lt - 1.75) * 1.6) * Math.sin((lt - 1.75) * 16) : land ? 0.03 * Math.exp(-(lt - land) * 5) * Math.sin((lt - land) * 20) : 0;
      tree.rotation.z = wob;
      // 猫在顶层时跟着架子晃
      if (lt > 1.75 && lt < 2.4) { const top = TREE.levels[2]; cat.root.position.set(TREE.x + top[0] * Math.cos(wob) - top[1] * Math.sin(wob), top[1] * Math.cos(wob), TREE.z); cat.root.rotation.z = wob; }
      camPos = [1.0, 3.0, 9.8]; camTgt = [0.1, 2.4, -1.8]; camera.fov = 42;
      ['咚', '咚', '咚'].forEach((s, k) => L(() => { const lv = TREE.levels[k]; const [x, y] = projP([TREE.x + lv[0], lv[1], TREE.z]); pop(s, x + 120, y, 60, LAV, lt - [0.95, 1.35, 1.75][k], 0.7); }));
      L(() => { const [x, y] = projP([TREE.x, 3.3, TREE.z]); pop('晃～晃～', x, y - 40, 62, PINK, lt - 1.9); });
      break;
    }
    case 'bed': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt);
      const woke = lt > 1.15;
      person.root.position.set(2.3, BED_TOP + 0.18, -0.25); person.root.rotation.x = -Math.PI / 2;
      person.update(gt, { s: 0.7, keepPos: true, sleep: !woke, shock: woke, headYaw: 0 });
      pillow.position.y = BED_TOP + 0.11 + (woke ? 0.05 * Math.abs(Math.sin(lt * 18)) * Math.exp(-(lt - 1.15) * 3) : 0);
      camPos = [-1.6, 8.2, 5.6]; camTgt = [1.6, 0.9, -1.2]; camera.fov = 42;
      L(() => { if (!woke) { const [x, y] = projP([2.3, 1.6, -2.5]); ['Z', 'z', 'z'].forEach((s, k) => txt(s, x + 30 + k * 40 + 10 * Math.sin(gt * 2 + k), y - k * 50 - ((gt * 30) % 30), 48 - k * 8, '#ffffff', INK, 6)); } });
      L(() => { const [x, y] = projP([2.3, 1.4, -2.3]); pop('踩！', x - 150, y - 80, 70, RED, lt - 1.0, 0.9); });
      L(() => { const [x, y] = projP([2.3, 1.5, -2.6]); pop('嗷——！', clamp(x, 200, 880), y - 160, 78, PINK, lt - 1.4); });
      break;
    }
    case 'ghost': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt); ghostTrail(1, 0.06);
      camPos = [0, 5.6, 11.0]; camTgt = [0, 0.9, 0.4]; camera.fov = 38;
      L(() => speedLines(gt, smooth(lt / 0.8)));
      L(() => pill('残影 ×4', 540, 1260, 48, RED, '#fff', lt - 0.9));
      break;
    }
    case 'wall': {
      const pz = catPose(name, lt); placeCat(cat, pz, gt, 0.95); ghostTrail(0.95, 0.1); ghosts[3].root.visible = false;
      person.root.position.set(2.7, 0, 1.3); person.root.rotation.y = -0.6; person.update(lt, { shock: true, armsUp: true, headYaw: -0.4 });
      // 东西都在跳
      balls.forEach((b, i) => { b.position.y = b.userData.home[1] + 0.5 * Math.abs(Math.sin(gt * 7 + i * 1.7)); });
      pillow.position.y = BED_TOP + 0.11 + 0.35 * Math.abs(Math.sin(gt * 6)); pillow.rotation.z = 0.3 * Math.sin(gt * 6);
      nightstand.rotation.z = 0.06 * Math.sin(gt * 18); tree.rotation.z = 0.04 * Math.sin(gt * 15);
      camPos = [0.9, 2.9, 10.5]; camTgt = [1.2, 2.6, -2.0]; camera.fov = 44;
      loopRing.visible = true; loopRing.scale.setScalar(smooth(lt / 0.5)); loopRing.material.opacity = 0.55 + 0.35 * Math.sin(gt * 20);
      L(() => speedLines(gt, 1, 9));
      L(() => pop('无视重力！', 540, 1320, 92, RED, lt - 0.5));
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); pop('？？？', clamp(x, 180, 900), y, 64, LAV, lt - 1.2); });
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['晨昏型动物：天黑、天亮最精神', '白天睡12–16小时，电攒满了', '家里没东西可抓，只好自己跑', '偶尔疯跑一阵，多半很正常']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.4 - i * 0.75)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'fix': {      // 睡前: 陪玩 → 吃饭 → 睡觉
      person.root.position.set(-1.25, 0, -0.2); person.root.rotation.y = 0.5;
      if (lt < 2.0) {
        person.update(lt, { reach: true, headYaw: 0.3 });
        const fx = 0.15 + 0.6 * Math.sin(lt * 3.3), fy = 0.35 + 0.45 * Math.abs(Math.sin(lt * 4.6)), fz = 0.9 + 0.25 * Math.cos(lt * 2.4);
        feather.position.set(fx, fy, fz); feather.rotation.z = 0.6 * Math.sin(lt * 7);
        wand.visible = feather.visible = string.visible = true;
        person.root.updateMatrixWorld();
        const hand = new THREE.Vector3(-0.55, 1.45, 0.65).applyMatrix4(person.root.matrixWorld);
        wand.position.copy(hand); wand.lookAt(fx, fy + 1.0, fz); wand.updateMatrixWorld();
        const tip = new THREE.Vector3(0, 0, 1.3).applyMatrix4(wand.matrixWorld);
        stringGeo.setFromPoints([tip, feather.position.clone().add(new THREE.Vector3(0, 0.3, 0))]);
        const cx = lerp(0.9, fx, 0.6);
        cat.root.position.set(cx, 0, fz - 0.9); cat.root.rotation.y = 0.2 * Math.sin(lt * 3);
        cat.update(gt, { hop: 1.4, yaw: (fx - cx) * 0.6, pitch: -0.3, look: (fx - cx) * 2, ears: 0.2 });
        L(() => pill('陪玩 10–15 分钟', 540, 1250, 44, PINK, '#fff', lt - 0.3));
      } else if (lt < 3.0) {
        person.update(lt, { headYaw: 0.2 });
        cat.root.position.set(0.6, 0, 0.85); cat.root.rotation.y = 0;
        cat.update(gt, { pitch: 0.45 + 0.08 * Math.sin(gt * 12), eyes: 'happy', mouth: 'o', ears: 0 });
        L(() => pill('吃一顿 = 打猎成功', 540, 1250, 44, '#f59a3a', '#fff', lt - 2.05));
      } else {
        person.update(lt, { headYaw: 0.4, wave: false });
        cat.root.position.set(0.5, 0, 0.7); cat.root.rotation.y = -0.4;
        cat.update(gt, { lie: true, eyes: 'closed', pitch: 0.25, tilt: 0.2, ears: 0.1, tails: { mode: 'fan', n: 1, a0: 1.3, a1: 1.3, lean: -1.45, amp: 0.05, hz: 0.5, curl: 0.2 } });
        hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3) * 0.4 + i / 14) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 1.5 + 0.2 * Math.sin(lt * 2 + i), 0.6 + u * 3.2, 0.7 + Math.cos(i) * 0.4); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
        L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); ['Z', 'z', 'z'].forEach((s, k) => txt(s, x + 40 + k * 44 + 10 * Math.sin(gt * 2 + k), y - k * 54 - ((gt * 30) % 30), 58 - k * 9, '#ffffff', INK, 7)); });
        L(() => pill('呼噜呼噜，睡着了', 540, 1250, 44, MINT, '#fff', lt - 3.05));
      }
      camPos = [0, 2.5, 9.2]; camTgt = [0, 1.1, 0.2]; camera.fov = 36;
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { ghost: 0.02, wall: 0.06 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'sofa' && Math.abs(lt - 2.4) < 0.25) sh = 0.05;
  if (name === 'tree' && lt > 1.75 && lt < 2.1) sh = 0.04;
  if (name === 'bed' && lt > 1.15 && lt < 1.5) sh = 0.05;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如你家猫的半夜跑酷', 0, -58, 70, INK); txt('每晚升级一次', 0, 50, 88, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
    pop('凌晨 2:00', 540, 1250, 60, LAV, lt - 0.8);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是疯了，是电量满满', 540, 560, 64, '#ffffff', '#c23f74', 12);
    txt('你家猫几点开始跑酷？', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
