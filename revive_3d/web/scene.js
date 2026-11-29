// 《假如人类可以死而复生》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeGhost } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 复活次数起, 止, 字幕, 英文, 新技能, 副作用]
const SCENES = [
  [2.2, 'cold', 0, 0, '', '', '', ''],
  [2.2, 'title', 0, 0, '', '', '', ''],
  [3.2, 'trip', 0, 1, '第1次：滑倒了…\n叮！原地复活', 'Revive #1: She slipped... Ding! Back on her feet.', '原地复活', '猫被吓哭了'],
  [3.0, 'respawn', 1, 3, '复活点就在猫窝旁边\n猫：这是我的床！', "The respawn point is right next to the cat bed. Cat: That's MY bed!", '复活点', '猫窝被占了'],
  [3.2, 'spicy', 3, 7, '第7次：挑战魔鬼辣椒\n辣晕了…再来一根！', 'Revive #7: The devil-pepper challenge. Knocked out... one more!', '无限作死', '猫躲起来了'],
  [3.6, 'bungee', 7, 42, '第42次：撑伞跳高台\n猫已经看麻了', 'Revive #42: Off the tower with an umbrella. The cat is so over it.', '极限运动', '猫开始打分'],
  [3.2, 'queue', 42, 999, '复活的人越来越多\n复活要排队取号', 'More and more revivals. Now you take a number and wait.', '排队复活', '前面还有998人'],
  [4.2, 'crowd', 999, 99999, '没有人会离开\n地球挤成了沙丁鱼罐头', 'Nobody ever leaves. Earth gets packed like a sardine can.', '永远不走', '猫找不到她了'],
  [5.2, 'why', 0, 0, '可现实里，命只有一条\n心脏骤停时，及时CPR+AED能把人救回来', 'In real life you get one. In cardiac arrest, fast CPR and an AED can bring someone back.', '', ''],
  [5.6, 'back', 1, 1, '这一次，猫先把球推开了\n一条命，要好好在一起', 'This time the cat pushes the ball away first. One life: spend it together.', '', ''],
  [3.4, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const ROOM = new Set(['cold', 'title', 'trip', 'respawn', 'spicy', 'back']);
const OUT = new Set(['bungee', 'queue', 'crowd']);
const DANMAKU = ['人挤人', '复活中心排到明年了', '猫：我只想安静睡觉', '辣椒姐又来了', 'awsl', '哈哈哈哈哈', '求复活点坐标',
  '+1', '猫在人头上冲浪', '地球：我太难了', '取号A0999', '挤！', '我家猫也被吓过', '复活了个寂寞'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#f2b51c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -11; c.right = 11; c.top = 11; c.bottom = -11; c.near = 0.5; c.far = 50; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

const winTex = (base, seed) => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let y = 16; y < h - 20; y += 34) for (let x = 14; x < w - 20; x += 36) {
    g.fillStyle = r() < 0.3 ? '#fff3b0' : 'rgba(255,255,255,0.85)'; g.beginPath(); g.roundRect(x, y, 22, 22, 4); g.fill();
  }
});

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
let curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.8, 4.5, 1.6); room.add(sw); }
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
  for (const x of [-0.1, 2.9]) { const c = box(0.5, 2.5, 0.08, '#fff1a8', 0.04); c.position.set(x, 3.0, -3.22); room.add(c); curtains.push(c); }
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.4, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.4, 1.2, -3.0); room.add(sr);
  for (const x of [-2.95, 0.15]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.1, -0.7]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 猫窝 + 猫玩具球
const bed = new THREE.Group(); room.add(bed);
{
  const base = box(1.7, 0.3, 1.5, '#ffb3c9', 0.12); base.position.y = 0.15; bed.add(base);
  for (const [w, d, x, z] of [[1.7, 0.25, 0, -0.62], [1.7, 0.25, 0, 0.62], [0.25, 1.5, -0.72, 0], [0.25, 1.5, 0.72, 0]]) {
    const r_ = box(w, 0.5, d, '#ff8fb0', 0.12); r_.position.set(x, 0.35, z); bed.add(r_);
  }
  const cush = box(1.25, 0.15, 1.05, '#fff1f6', 0.07); cush.position.y = 0.36; bed.add(cush);
}
const toyBall = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#3d7fe0', { roughness: 0.5 })); room.add(toyBall);
const bigPepper = new THREE.Group(); room.add(bigPepper);   // 桌上一盘辣椒
{
  const tb = box(1.3, 0.12, 0.9, '#c9b3f0', 0.05); tb.position.y = 0.9; bigPepper.add(tb);
  for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0.3]) { const lg = box(0.1, 0.85, 0.1, '#a98ad8', 0.03); lg.position.set(x, 0.43, z); bigPepper.add(lg); }
  const plate = mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.06, 32), std('#ffffff')); plate.position.y = 0.99; bigPepper.add(plate);
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.ConeGeometry(0.1, 0.5, 8), std('#e8333f', { roughness: 0.4 })); p.rotation.set(0, i * 0.9, Math.PI / 2); p.position.set(-0.15 + i * 0.1, 1.07, -0.12 + i * 0.08); bigPepper.add(p); }
}
// 复活光柱
const pillarMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uA: { value: 0 }, uT: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform float uA, uT; varying vec2 vUv;
    void main(){ float a = (1.0 - vUv.y) * (0.6 + 0.4*sin(vUv.x*40.0 + uT*6.0)) * uA;
      a += smoothstep(0.92,1.0,fract(vUv.y*3.0 - uT*1.5)) * 0.35 * uA;
      gl_FragColor = vec4(vec3(1.0,0.9,0.55)*a, a); }`,
});
const pillar = new THREE.Group(); scene.add(pillar);
{ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 7, 40, 1, true), pillarMat); c.position.y = 3.5; pillar.add(c);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 48), new THREE.MeshBasicMaterial({ color: '#ffe68a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; pillar.add(ring); pillar.userData.ring = ring; }

// ------------------------------------------------------------------ 户外: 草地 + 马卡龙小城 + 高台 + 复活中心
const outdoor = new THREE.Group(); scene.add(outdoor);
const clouds = [];
let tower, center, plaza;
{
  const grass = mesh(new THREE.PlaneGeometry(120, 120), std('#7fd38a'), false, true); grass.rotation.x = -Math.PI / 2; outdoor.add(grass);
  const cols = ['#f58fae', '#f6cf5a', '#86b8f2', '#b89aec', '#f59a7a', '#7ed0b8'];
  const r = rng(21);
  for (let i = 0; i < 16; i++) {
    const a = -1.2 + 2.4 * i / 15, rad = 17 + r() * 6;
    const w = 2.4 + r() * 1.6, h = 4 + r() * 8;
    const b = mesh(rbox(w, h, 2.4, 0.15), std('#ffffff', { map: winTex(cols[i % 6], i) })); b.position.set(Math.sin(a) * rad, h / 2, -Math.cos(a) * rad); b.lookAt(0, h / 2, 0); outdoor.add(b);
    const roof = mesh(new THREE.ConeGeometry(w * 0.75, 1.2, 4), std(cols[(i + 2) % 6])); roof.rotation.y = Math.PI / 4; roof.position.set(b.position.x, h + 0.6, b.position.z); outdoor.add(roof);
  }
  for (let i = 0; i < 8; i++) {   // 小树
    const x = (i % 2 ? 1 : -1) * (4 + r() * 5), z = -3 - r() * 9;
    const tr = box(0.35, 1.0, 0.35, '#b98252', 0.05); tr.position.set(x, 0.5, z); outdoor.add(tr);
    const cr = box(1.4, 1.2, 1.4, i % 3 ? '#5fbf6e' : '#f59ac0', 0.3); cr.position.set(x, 1.6, z); outdoor.add(cr);
  }
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) { const p = box(2.2 - k * 0.5, 1.0 - k * 0.15, 1.2, '#ffffff', 0.4); p.position.set((k - 1) * 1.3, k === 1 ? 0.3 : 0, 0); p.castShadow = false; c.add(p); }
    c.position.set(-20 + i * 8, 13 + (i % 3) * 3, -30 - (i % 2) * 6); outdoor.add(c); clouds.push(c);
  }
  // 高台
  tower = new THREE.Group(); outdoor.add(tower);
  for (let k = 0; k < 5; k++) { const s_ = box(1.5, 0.8, 1.5, k % 2 ? '#ffffff' : '#c3a6f2', 0.06); s_.position.y = 0.4 + k * 0.8; tower.add(s_); }
  const top = box(2.0, 0.2, 2.0, '#f58fae', 0.05); top.position.y = 4.1; tower.add(top);
  const flag = box(0.05, 1.2, 0.05, '#ffffff', 0.02); flag.position.set(0.85, 4.8, -0.85); tower.add(flag);
  const fl = box(0.5, 0.32, 0.03, '#ffe14a', 0.02); fl.position.set(1.12, 5.25, -0.85); tower.add(fl); tower.userData.flag = fl;
  // 复活中心
  center = new THREE.Group(); outdoor.add(center);
  const bd = mesh(rbox(6.5, 5, 3, 0.2), std('#ffffff', { map: winTex('#7ed0b8', 77) })); bd.position.y = 2.5; center.add(bd);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 134, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill();
    g.fillStyle = '#ff6f9e'; g.font = `84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('复活中心', w / 2 + 34, h / 2 + 4);
    g.drawImage(heartTex.userData.canvas, 30, 20, 96, 96);
  }) }));
  sign.position.set(0, 4.3, 1.52); center.add(sign);
  const door = box(1.6, 2.2, 0.1, '#ffd34d', 0.05); door.position.set(0, 1.1, 1.5); center.add(door);
  // 广场挤满的人 (InstancedMesh)
  plaza = new THREE.Group(); outdoor.add(plaza);
}
const CROWD = [];
const crowdParts = [];
{
  const r = rng(5);
  for (let gz = 0; gz < 16; gz++) for (let gx = 0; gx < 24; gx++) {
    const x = -10 + gx * 0.87 + (gz % 2) * 0.43 + (r() - 0.5) * 0.2, z = -12 + gz * 0.92 + (r() - 0.5) * 0.2;
    if (Math.abs(x) < 1.2 && z > 1.8) continue;
    CROWD.push({ x, z, ph: r() * 10, yaw: (r() - 0.5) * 0.8 });
  }
  const dress = ['#3fb0a0', '#f58fae', '#86b8f2', '#f6cf5a', '#b89aec', '#f59a7a', '#ffffff'], hairC = ['#6b4134', '#2e2228', '#c98a4b', '#8a5a44'];
  const N = CROWD.length;
  const mk = (geo, cb) => { const m = new THREE.InstancedMesh(geo, std('#ffffff'), N); m.castShadow = true; m.receiveShadow = true;
    const c = new THREE.Color(); CROWD.forEach((p, i) => { m.setColorAt(i, c.set(cb(i))); }); plaza.add(m); crowdParts.push(m); return m; };
  mk(rbox(0.7, 1.5, 0.45, 0.12), i => dress[i % 7]);
  mk(rbox(0.66, 0.62, 0.6, 0.1), () => '#f7d3bd');
  mk(rbox(0.74, 0.22, 0.68, 0.08), i => hairC[(i * 7) % 4]);
}
const dummy = new THREE.Object3D();
function updateCrowd(t) {
  const offs = [0.75, 1.82, 2.18];
  CROWD.forEach((p, i) => {
    const jy = 0.18 * Math.abs(Math.sin(t * 5 + p.ph));
    for (let k = 0; k < 3; k++) {
      dummy.position.set(p.x, offs[k] + jy, p.z); dummy.rotation.set(0, p.yaw + 0.2 * Math.sin(t * 2 + p.ph), 0.05 * Math.sin(t * 6 + p.ph)); dummy.updateMatrix();
      crowdParts[k].setMatrixAt(i, dummy.matrix);
    }
  });
  crowdParts.forEach(m => { m.instanceMatrix.needsUpdate = true; });
}

// 科普台子 + 方块爱心
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const heart = new THREE.Group(); scene.add(heart);
const heartMat = std('#ff5d7d', { emissive: new THREE.Color('#ff3d6e'), emissiveIntensity: 0.25, roughness: 0.5 });
{
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') { const c = mesh(rbox(0.3, 0.3, 0.3, 0.06), heartMat); c.position.set((x - 3) * 0.31, (2.5 - y) * 0.31, 0); heart.add(c); } }));
}

const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root); person.root.rotation.order = 'YXZ';
const ghosts = []; for (let i = 0; i < 12; i++) { const g = makeGhost(); scene.add(g.root); ghosts.push(g); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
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
function pop(s, x, y, size, col, age, dur = 99) { if (age < 0 || age > dur) return; txt(s, x, y - 6 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function burst(x, y, age, col = '#ffe14a') {   // 复活时的闪光: 放射线 + 小星星
  if (age < 0 || age > 0.8) return;
  const k = age / 0.8, a = 1 - k;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a;
  ctx.strokeStyle = col; ctx.lineWidth = 12 * a + 2; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + 0.2; const r0 = 60 + 260 * k, r1 = r0 + 90 * a;
    ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); ctx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); ctx.stroke(); }
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = 180 * k + 40; star(Math.cos(an) * rr, Math.sin(an) * rr, 26 * a + 6, '#ffffff'); }
  ctx.restore();
}
function star(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  ctx.fill();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function fmt(n) { return n >= 99999 ? '99999+' : String(n); }
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , skill, side] = sc;
  const isBack = name === 'back';
  if (!skill && !isBack) return;
  const k = smooth(clamp(lt / (dur * 0.85)));
  const v = name === 'crowd' ? Math.round(s0 * Math.pow(s1 / s0, k)) : isBack ? Math.max(1, Math.round(99999 * Math.pow(1 - smooth(clamp(lt / 1.2)), 3))) : Math.round(lerp(s0, s1, k));
  const x = 34, y = 560;
  txt(isBack ? '真正的命数' : '主人复活次数', x, y, 46, '#fff', INK, 8, 'left');
  txt(isBack ? 'L I V E S' : 'R E V I V E S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  const s = fmt(v);
  txt(s, x, y + 110, ns, isBack ? '#fff' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(s).width;
  txt(isBack ? '条' : '次', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  const lines = isBack ? ['人: 1 条命', '猫: 也是 1 条'] : [`新技能: ${skill}`, `副作用: ${side}`];
  lines.forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(isBack ? '好好珍惜' : '+1 条命', x + 120, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.crowd], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 晕倒 → 小幽灵飘出 → 复活
// a: 倒下时刻, c: 复活时刻 (都是段内时间)
function koState(lt, a, c) {
  const fall = lt < c ? bounce((lt - a) / 0.45) : clamp(1 - back((lt - c) / 0.4), -0.12, 1);
  const u = clamp((lt - a - 0.35) / Math.max(0.2, c - a - 0.6));
  let gA = smooth(u * 4), gY = 0.2 + 1.9 * smooth(u);
  if (lt > c - 0.25) { const v = clamp((lt - c + 0.25) / 0.25); gY = lerp(gY, 0, v * v); gA *= 1 - v; }
  if (lt < a + 0.35) gA = 0;
  return { fall, ko: lt > a + 0.15 && lt < c + 0.05, gA, gY, rev: lt - c };
}
const tmp = new THREE.Vector3();
function applyKO(k, yaw, ghost, gt) {
  person.root.rotation.set(-Math.max(0, k.fall) * Math.PI / 2 + Math.min(0, k.fall) * 0.6, yaw, 0);
  person.root.position.y += 0.24 * clamp(k.fall);
  person.root.updateMatrixWorld(true);
  tmp.set(0, 1.7, 0); person.root.localToWorld(tmp);
  if (ghost) { ghost.root.position.set(tmp.x, tmp.y + k.gY, tmp.z); ghost.root.rotation.y = 0; ghost.root.scale.setScalar(0.85); ghost.update(gt, k.gA); }
  return tmp.clone();
}

// ------------------------------------------------------------------ 每段场景
let labels = [], react = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  react = null; sun.color.set('#fff0e0');
  room.visible = ROOM.has(name); outdoor.visible = OUT.has(name);
  stage.visible = false; heart.visible = false; cat.root.visible = false; person.root.visible = false;
  ghosts.forEach(g => { g.root.visible = false; g.root.scale.setScalar(1); g.root.rotation.set(0, 0, 0); });
  hearts.forEach(h => h.visible = false);
  pillar.visible = false; bigPepper.visible = false; toyBall.visible = false;
  tower.visible = center.visible = plaza.visible = false;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0); person.root.scale.setScalar(1);
  person.canopy.scale.set(1, 1, 1);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  bed.position.set(1.15, 0, 0.1);
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.4 + i * 2); });
  clouds.forEach((c, i) => { c.position.x = -24 + ((i * 8 + gt * 0.8) % 48); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'cold':       // 钩子: 哼着歌走路 → 踩球滑倒 → XX 眼 → 灵魂冒头 → 定格
    case 'title': {    // 定格画面上砸标题
      const la = name === 'cold' ? Math.min(lt, 1.95) : 1.95, sa = 1.3;
      toyBall.visible = true; toyBall.position.set(la < sa ? -1.45 : -1.45 - 1.8 * (la - sa), 0.2, 0.5); toyBall.rotation.z = la * 6;
      const k = koState(la, sa, 99);
      person.root.position.set(lerp(0.9, -1.3, smooth(la / sa)), 0, 0.5);
      person.update(la, { walk: la < sa ? 1 : 0, ko: k.ko, shock: la > sa - 0.1 && la < sa + 0.15, happy: la < sa - 0.1 });
      const kk = Object.assign({}, k, { gA: name === 'title' ? 0.95 : k.gA * 3, gY: name === 'title' ? 0.7 + 0.12 * Math.sin(lt * 3) : k.gY });
      applyKO(kk, -Math.PI / 2, ghosts[0], gt);
      cat.root.position.set(1.55, 0, -1.0); cat.root.rotation.y = -0.6; cat.root.scale.setScalar(0.85);
      const alert = la > sa + 0.1;
      cat.update(name === 'cold' ? la : gt, { eyes: alert ? 'dot' : 'normal', ears: 0, mouth: alert ? 'o' : 'w', yaw: alert ? -0.5 : 0.2 * Math.sin(lt * 2), tilt: name === 'title' ? 0.3 : 0 });
      camPos = [0, 4.2, 16]; camTgt = [0.1, 1.5, 0];
      if (name === 'cold') {
        L(() => { if (la < sa) { const [x, y] = proj(person.headG, [0, 1.3, 0]); for (let j = 0; j < 2; j++) txt('♪', x + 50 + j * 60, y - 30 * Math.sin(lt * 5 + j) - j * 40, 64, PINK, '#fff', 8); } });
        L(() => pop('啊！', 330, 900, 110, '#ff5a3c', la - sa, 0.8));
        L(() => { if (lt > 1.95) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, W, H); txt('⏸', 960, 140, 70, '#fff', INK, 8); } });
      }
      break;
    }
    case 'trip': {     // 灵魂飘起 → 被吸回 → 叮! 复活 → 插入: 猫哭了
      const a = -0.6, c = 1.5;
      const k = koState(lt, a, c);
      person.root.position.set(-1.3, 0, 0.5);
      person.update(lt, { ko: k.ko, armsUp: k.rev > 0.1 && k.rev < 1.2, happy: k.rev > 0.1 });
      const yaw = k.rev > 0 ? lerp(-Math.PI / 2, 0, smooth(k.rev / 0.4)) : -Math.PI / 2;
      applyKO(k, yaw, ghosts[0], gt);
      cat.root.position.set(1.55, 0, -1.0); cat.root.rotation.y = -0.6; cat.root.scale.setScalar(0.85);
      cat.update(gt, { eyes: lt < c ? 'dot' : 'normal', cry: lt > c, ears: 1, mouth: 'o', yaw: lt > 2.2 ? 0 : -0.3, pitch: -0.05 });
      camPos = [0, 4.2, 16]; camTgt = [0.1, 1.5, 0];
      L(() => { if (k.gA > 0.3) { const [x, y] = projW(ghosts[0].root.position.clone().add(new THREE.Vector3(0, 1.6, 0))); pill('灵魂出窍中…', x, y, 34, 'rgba(66,38,63,0.75)', '#fff', lt - 0.1); } });
      L(() => { if (lt > 2.2) return; const [x, y] = proj(person.root, [0, 1.8, 0]); burst(x, y, k.rev); pop('叮！复活', x, y - 380, 84, GOLD, k.rev); });
      L(() => pop('呜呜…吓死猫了', 540, 1240, 64, SKY, lt - 2.35));
      react = [2.2, 'cat'];
      break;
    }
    case 'respawn': {  // 复活光柱就在猫窝旁边, 主人从天而降
      const pa = smooth((lt - 0.2) / 0.3) * (1 - smooth((lt - 2.2) / 0.6));
      pillar.visible = true; pillar.position.set(-0.65, 0, 0.6); pillarMat.uniforms.uA.value = pa; pillarMat.uniforms.uT.value = gt;
      pillar.userData.ring.material.opacity = pa; pillar.userData.ring.scale.setScalar(1 + 0.08 * Math.sin(gt * 8));
      const land = 0.65;
      const dy = lt < land ? 99 : (1 - bounce((lt - land) / 0.55)) * 6;
      if (lt >= land) {
        person.root.position.set(-0.65, 0, 0.6); person.root.rotation.y = 0.25;
        person.update(lt, { armsUp: lt > land + 0.5 && lt < land + 1.6, happy: lt > land + 0.5 });
        person.root.position.y += dy;
      }
      const startle = lt > land + 0.45 && lt < land + 1.0;
      cat.root.position.set(1.15, 0.36, 0.1); cat.root.rotation.y = -0.5; cat.root.scale.setScalar(0.8);
      cat.update(gt, { eyes: startle ? 'dot' : lt > land + 1.0 ? 'half' : 'normal', ears: lt > land + 0.45 ? 0.8 : 0, mouth: startle ? 'o' : 'flat', yaw: -0.5, hop: startle ? 2 : 0 });
      camPos = [0, 3.0, 15.5]; camTgt = [0.2, 2.0, 0];
      L(() => { const [x, y] = proj(pillar, [0, 4.6, 0]); pill('复活点', x, y, 44, GOLD, '#fff', lt - 0.3); });
      L(() => {   // HP 条
        const age = lt - land - 0.5; if (age < 0) return;
        const [x, y] = proj(person.root, [0, 3.6, 0]); const f = smooth(age / 0.7), s = back(age / 0.3);
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.fillStyle = 'rgba(66,38,63,0.85)'; ctx.beginPath(); ctx.roundRect(-150, -26, 300, 52, 26); ctx.fill();
        ctx.fillStyle = '#5fdc7a'; ctx.beginPath(); ctx.roundRect(-96, -14, 220 * f, 28, 14); ctx.fill();
        txt('HP', -122, 2, 28, '#fff'); ctx.restore();
        pop('满血!', x, y - 80, 56, MINT, age - 0.7);
      });
      L(() => pop('这是我的床！', 540, 1240, 66, PINK, lt - 2.15));
      react = [2.0, 'cat'];
      L(() => { const [x, y] = proj(person.root, [0, 1.8, 0]); burst(x, y, lt - land - 0.45); });
      break;
    }
    case 'spicy': {    // 吃辣椒 → 喷火 → 晕倒 → 复活 → 又拿一根
      const a = 1.45, c = 2.45;
      bigPepper.visible = true; bigPepper.position.set(0.55, 0, -0.9);
      const k = koState(lt, a, c);
      const red = lt < a ? smooth(lt / 1.2) : k.rev > 0 ? 0.2 : 1;
      person.root.position.set(-0.45, 0, 0.6);
      person.update(lt, { eat: lt < a - 0.4 || k.rev > 0.3, ko: k.ko, red, shock: lt > 0.8 && lt < a, happy: k.rev > 0 && k.rev < 0.3 });
      const body = applyKO(k, 0.55, ghosts[0], gt);
      const scared = lt > 0.8;
      { const hide = smooth((lt - 0.8) / 0.5); cat.root.position.set(lerp(1.1, 0.7, hide), 0, lerp(1.0, -1.9, hide)); cat.root.rotation.y = lerp(-0.6, 0.2, hide); } cat.root.scale.setScalar(0.8);
      cat.update(gt, { eyes: scared ? 'dot' : 'normal', ears: scared ? 1 : 0, mouth: scared ? 'flat' : 'w', yaw: -0.3, tilt: 0.2 });
      camPos = [0, 3.0, 15.5]; camTgt = [0.2, 2.0, 0];
      L(() => {   // 嘴里喷火
        if (lt < 0.85 || lt > a + 0.1) return;
        const [mx, my] = proj(person.headG, [0, 0.25, 0.4]); const r = rng(Math.floor(gt * 20));
        for (let i = 0; i < 14; i++) {
          const u = ((gt * 3 + i / 14) % 1), sp = 0.6 + r() * 0.5;
          const x = mx + 30 + u * 380 * sp, y = my + (r() - 0.5) * 140 * u + 120 * u, rr = 20 + 60 * u;
          ctx.globalAlpha = 1 - u; ctx.fillStyle = ['#ffe14a', '#ff9a3c', '#ff5a3c'][i % 3];
          ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
      L(() => pop('辣！！！', 640, 1020, 110, '#ff5a3c', lt - 0.9, a - 0.6));
      L(() => { const [x, y] = proj(person.root, [0, 1.8, 0]); burst(x, y, k.rev); pop('复活！再来一根', 540, y - 360, 64, GOLD, k.rev); });
      L(() => pill('魔鬼辣椒', 760, 1080, 40, '#e8333f', '#fff', lt - 0.2));
      break;
    }
    case 'bungee': {   // 高台撑伞跳 → 落地晕 → 幽灵飘回台上 → 再跳 (循环)
      setSky('#5ea9f2', '#c6e6ff');
      tower.visible = true; tower.position.set(-1.25, 0, -1.2); tower.userData.flag.rotation.y = 0.4 * Math.sin(gt * 6);
      const P = 1.7, ph = (lt + 1.4) % P, cyc = Math.floor((lt + 1.4) / P);
      const top = new THREE.Vector3(-1.25, 4.2, -1.2), landP = new THREE.Vector3(-0.1, 0, 0.6);
      let pos = top.clone(), ko = false, falling = false, gA = 0;
      if (ph < 0.35) pos = top.clone();
      else if (ph < 0.85) { const u = (ph - 0.35) / 0.5; pos = top.clone().lerp(landP, u); pos.y = 4.2 * (1 - u * u); falling = true; }
      else { pos = landP.clone(); ko = true; }
      const k = { fall: ko ? bounce((ph - 0.85) / 0.3) : 0, gA: 0, gY: 0 };
      person.root.position.copy(pos);
      person.update(lt, { umbrella: !ko, wave: ph < 0.35, ko, shock: falling, blow: falling });
      person.root.position.y += pos.y;
      person.canopy.scale.set(1, falling && ph > 0.55 ? -1 : 1, 1);
      person.root.visible = ph < 1.55;
      const lying = applyKO(k, 0.2, null, gt);
      const g = ghosts[0];   // 幽灵从落地点飘回台上
      if (ph > 0.95) { const u = smooth((ph - 0.95) / 0.65); g.root.position.copy(landP).lerp(top, u); g.root.position.y = lerp(1.0, 4.4, u); g.root.scale.setScalar(0.85); g.update(gt, Math.min(1, (ph - 0.95) * 5) * (ph > 1.6 ? 0 : 1)); }
      cat.root.position.set(1.25, 0, 1.4); cat.root.rotation.y = -0.4; cat.root.scale.setScalar(0.9);
      cat.update(gt, { eyes: 'half', mouth: 'flat', pitch: -0.5 * clamp(pos.y / 4.2) - 0.1, yaw: -0.5 });
      react = [2.3, 'cat'];
      L(() => { if (lt < 2.45) return; const [x, y] = proj(cat.headPivot, [0.95, 1.45, 0.4]); const s_ = back((lt - 2.45) / 0.3);
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12 + 0.05 * Math.sin(lt * 6)); ctx.scale(s_, s_);
        ctx.fillStyle = '#b98252'; ctx.fillRect(-10, 60, 20, 160); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-110, -80, 220, 160, 18); ctx.fill(); ctx.stroke();
        txt('9.5', 0, 4, 100, '#e8333f'); ctx.restore(); });
      L(() => pop('嗯，还行', 540, 1240, 62, LAV, lt - 2.7));
      camPos = [0.4, 4.2, 19]; camTgt = [0, 3.5, 0];
      L(() => { if (ph > 0.85 && ph < 1.4) { const [x, y] = projW(landP); pop('啪叽', x + 60, y - 40, 70, LAV, ph - 0.85); } });
      L(() => { if (ph < 0.4 && cyc > 0) { const [x, y] = projW(top.clone().add(new THREE.Vector3(0, 1.8, 0))); burst(x, y, ph); pop('再跳!', x + 150, y - 230, 60, GOLD, ph); } });
      L(() => pill(`第 ${7 + cyc * 17} 跳`, 760, 1170, 40, PINK, '#fff', lt - 0.2));
      break;
    }
    case 'queue': {    // 复活中心排长队
      setSky('#5ea9f2', '#c6e6ff');
      center.visible = true; center.position.set(0, 0, -6);
      const shuffle = smooth(clamp((lt % 1.2) / 0.4)) * 0.35;
      ghosts.forEach((g, i) => {
        if (i > 8) return; const z = -4.0 + i * 0.75 - shuffle, x = -0.9 + 0.12 * i + 0.12 * Math.sin(i * 2.1);
        g.root.position.set(x, 0.5 + 0.12 * Math.sin(gt * 3 + i), z); g.root.rotation.y = -0.7 + 0.3 * Math.sin(gt + i);
        g.root.scale.setScalar(0.75); g.update(gt, 0.92, i);
      });
      const me = ghosts[8]; me.root.rotation.y = -0.4 + 0.2 * Math.sin(gt * 2);
      cat.root.position.set(0.9, 0, 3.0); cat.root.rotation.y = -0.6; cat.root.scale.setScalar(0.8);
      cat.update(gt, { eyes: 'half', mouth: (lt % 2) < 0.5 ? 'o' : 'flat', yaw: 0.5 * Math.sin(lt * 1.2), tilt: 0.15 });
      camPos = [-5.5, 4.2, 16]; camTgt = [0.2, 2.0, -0.8];
      L(() => { const [x, y] = proj(center, [0, 5.7, 1.5]); pill(`当前叫号: A000${1 + Math.floor(lt / 1.2)}`, x, y, 40, INK, '#fff', lt - 0.3); });
      L(() => { const [x, y] = proj(me.root, [0, 2.2, 0]); pill('我的号: A0999', x, y, 42, PINK, '#fff', lt - 0.9); });
      L(() => pop('前面还有998人…', 600, 1250, 56, LAV, lt - 1.6));
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop("哈欠~", Math.min(x, 900), y, 50, SKY, lt - 2.2); });
      break;
    }
    case 'crowd': {    // 地球挤爆: 人山人海, 猫在人头上冲浪
      setSky('#5ea9f2', '#c6e6ff');
      plaza.visible = true; updateCrowd(gt);
            const u = lt / dur;
      cat.root.position.set(lerp(-3.2, 3.2, u), 2.6 + 0.2 * Math.abs(Math.sin(lt * 6)), 0.6); cat.root.rotation.set(0.15 * Math.sin(lt * 5), -Math.PI / 2 + 0.6, 0.2 * Math.sin(lt * 4));
      cat.update(gt, { eyes: 'dot', cry: lt > 1.8, mouth: 'o', ears: 1, yaw: 0.6 + 0.8 * Math.sin(lt * 3) });
      ghosts.forEach((g, i) => { g.root.position.set(-5 + (i % 6) * 2 + 0.3 * Math.sin(gt + i), 5.4 + (i % 3) * 1.1 + 0.3 * Math.sin(gt * 2 + i), -4 - (i % 4)); g.root.scale.setScalar(0.8); g.update(gt, 0.85, i); });
      camPos = [0, 6.5, 17.5]; camTgt = [0, 2.6, 0]; camera.fov = 34;
      L(() => pill('人口: 80亿 → 挤爆', 540, 1180, 46, '#e8333f', '#fff', lt - 0.4));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop(lt < 2.2 ? '放我下去！' : '你在哪？', x, y, 56, PINK, lt < 2.2 ? lt - 0.8 : lt - 2.2); });
      L(() => pop('挤！', 860, 980, 120, LAV, lt - 1.4, 1.0));
      break;
    }
    case 'why': {      // 科普: 心脏骤停 → 按压 → AED → 心跳回来
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      heart.visible = true; heart.position.set(-0.4, 1.3, 0);
      const zap = 2.2, cpr = lt > 0.7 && lt < zap;
      let s = 1;
      if (cpr) s = 1 - 0.12 * Math.max(0, Math.sin(lt * 2 * Math.PI * 1.83));          // 每分钟约110下按压
      if (lt > zap) { const b = (lt - zap) % 0.75; s = 1 + 0.14 * Math.exp(-b * 10) + 0.08 * Math.exp(-Math.max(0, b - 0.2) * 12) * (b > 0.2 ? 1 : 0); }
      heart.scale.setScalar(0.62 * s); heart.rotation.y = 0.3 * Math.sin(lt * 1.2);
      const alive = smooth((lt - zap) / 0.3);
      heartMat.color.set(new THREE.Color('#b9a9b8').lerp(new THREE.Color('#ff5d7d'), alive)); heartMat.emissiveIntensity = 0.05 + 0.4 * alive;
      cat.root.position.set(1.05, 0, 0.6); cat.root.rotation.y = -0.7; cat.root.scale.setScalar(0.65);
      cat.update(gt, { dropY: drop(lt), eyes: lt > zap + 0.3 ? 'happy' : 'normal', ears: lt < zap ? 0.7 : 0, yaw: -0.4, look: -1, hop: lt > zap + 0.3 ? 0.6 : 0 });
      ['心脏骤停：每一秒都很关键', '大脑缺氧几分钟就会受损', '胸外按压：每分钟100–120下', 'AED：帮心脏恢复正常节律']
        .forEach((t_, i) => L(() => pill(t_, 540, 290 + i * 112, 38, '#ffffff', INK, lt - 0.3 - i * 0.65)));
      L(() => {   // 心电图
        const x0 = 90, x1 = 990, yc = 1330;
        ctx.fillStyle = 'rgba(42,26,48,0.82)'; ctx.beginPath(); ctx.roundRect(x0 - 30, yc - 80, x1 - x0 + 60, 160, 30); ctx.fill();
        ctx.strokeStyle = lt > zap ? '#5fff9a' : '#ff8fa8'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath();
        const head = x0 + ((lt * 300) % (x1 - x0));
        for (let x = x0; x <= x1; x += 4) {
          const tt = lt - (head - x) / 300 - (x > head ? (x1 - x0) / 300 : 0);
          let y = 0;
          if (tt > 0.7 && tt < zap) y = -26 * Math.max(0, Math.sin(tt * 2 * Math.PI * 1.83));
          if (tt > zap) { const b = (tt - zap) % 0.75; y = b < 0.06 ? -60 * Math.sin(b / 0.06 * Math.PI) : b < 0.1 ? 22 * Math.sin((b - 0.06) / 0.04 * Math.PI) : b > 0.3 && b < 0.42 ? -12 * Math.sin((b - 0.3) / 0.12 * Math.PI) : 0; }
          x === x0 ? ctx.moveTo(x, yc + y) : ctx.lineTo(x, yc + y);
        }
        ctx.stroke();
        txt(lt < 0.7 ? '心跳停止' : lt < zap ? 'CPR 按压中' : '心跳回来了！', x0 + 10, yc - 50, 30, '#fff', null, 0, 'left');
      });
      L(() => {   // AED 闪电
        const age = lt - zap; if (age < 0 || age > 0.5) return;
        const [hx, hy] = proj(heart, [0, 0, 0]);
        ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 16; ctx.lineJoin = 'miter'; ctx.globalAlpha = 1 - age * 2;
        ctx.beginPath(); ctx.moveTo(hx + 220, hy - 330); ctx.lineTo(hx + 40, hy - 150); ctx.lineTo(hx + 140, hy - 120); ctx.lineTo(hx - 20, hy + 20); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      L(() => pop('AED!', 760, 760, 90, GOLD, lt - zap, 1.2));
      L(() => { const [x, y] = proj(heart, [0, 0, 0]); burst(x, y, lt - zap - 0.1, '#ffffff'); });
      L(() => { if (lt < 0.5) { ctx.fillStyle = `rgba(30,16,40,${1 - smooth(lt / 0.5)})`; ctx.fillRect(0, 0, W, H); } });
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {     // 镜像开场: 同一个球 — 猫先冲过去推开; 跳进怀里, 趴在胸口听心跳
      hemi.color.set('#ffe6d6'); sun.color.set('#ffd9b0');
      const push = 0.85, turn = 1.6, j0 = 2.0, j1 = 2.6;
      const bz = lt < push ? 0.5 : 0.5 + 3.2 * smooth((lt - push) / 0.9);
      toyBall.visible = true; toyBall.position.set(-0.25, 0.2, bz); toyBall.rotation.x = lt < push ? 0 : (lt - push) * 9;
      const px = lerp(-1.9, -0.75, smooth(lt / 1.5));
      person.root.position.set(px, 0, 0.45);
      const inArms = lt > j1;
      person.update(lt, { walk: lt < 1.5 ? 1 : 0, hug: lt > j0 - 0.2, happy: lt > 1.2, headPitch: inArms ? 0.25 : 0, headYaw: inArms ? 0.15 * Math.sin(lt * 1.2) : undefined });
      person.root.rotation.y = lt < turn ? Math.PI / 2 : lerp(Math.PI / 2, 0.2, smooth((lt - turn) / 0.4));
      if (lt < j0) {
        const run = smooth(lt / push);
        cat.root.position.set(lerp(0.6, -0.25, run), 0, lerp(-1.8, -0.15, run)); cat.root.rotation.y = lt < push + 0.4 ? -0.4 : lerp(-0.4, -Math.PI / 2, smooth((lt - push - 0.4) / 0.4));
        cat.root.scale.setScalar(0.75);
        cat.update(gt, { walk: lt < push ? 1.4 : 0, hop: lt > push + 0.4 && lt < push + 0.9 ? 0.8 : 0, yaw: lt > push + 0.4 ? 0.4 : 0, eyes: lt > push + 0.4 ? 'happy' : 'normal' });
      } else {
        const j = smooth((lt - j0) / (j1 - j0));
        const p0 = new THREE.Vector3(-0.25, 0, -0.15), p1 = new THREE.Vector3(-0.68, 0.95, 0.95);
        const p = p0.clone().lerp(p1, j); p.y += Math.sin(Math.PI * j) * 0.8;
        cat.root.position.copy(p); cat.root.rotation.y = lerp(-Math.PI / 2, 0.35, j); cat.root.scale.setScalar(lerp(0.75, 0.48, j));
        cat.update(gt, { eyes: inArms ? 'happy' : 'normal', tilt: inArms ? 0.35 : 0, yaw: inArms ? 0.3 : 0 });
      }
      if (inArms) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - j1) * 0.4 + i / 14) % 1; h.position.set(-0.7 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 1.2 + u * 3.2, 0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { const [x, y] = proj(toyBall, [0, 0.4, 0]); pop('推开！', x + 120, y - 40, 70, MINT, lt - push, 1.0); });
      L(() => {   // 心跳: 咚 咚 + 小心电图
        if (lt < 3.3) return;
        const b = (lt - 3.3) % 0.8; const [x, y] = proj(person.root, [0.25, 1.55, 0.3]);
        if (b < 0.3) pop('咚', x + 170, y - 40, 60, '#ff5d7d', b);
        const x0 = 620, yc = 1250; ctx.strokeStyle = '#ff5d7d'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath();
        const head = ((lt - 3.3) * 220) % 360;
        for (let xx = 0; xx <= 360; xx += 4) { const tt = (lt - 3.3) - (head - xx) / 220; const bb = ((tt % 0.8) + 0.8) % 0.8;
          const yy = xx > head ? 0 : bb < 0.05 ? -40 * Math.sin(bb / 0.05 * Math.PI) : bb < 0.09 ? 14 * Math.sin((bb - 0.05) / 0.04 * Math.PI) : 0;
          xx === 0 ? ctx.moveTo(x0 + xx, yc + yy) : ctx.lineTo(x0 + xx, yc + yy); }
        ctx.stroke(); txt('♥', x0 - 30, yc, 44, '#ff5d7d');
      });
      camPos = [0.3, 2.8, 15]; camTgt = [-0.3, 2.0, 0];
      if (lt > 3.3) react = [3.3, 'hold'];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      person.root.position.set(-0.6, 0, 0); person.root.rotation.y = 0.3; person.root.scale.setScalar(0.8);
      person.update(lt, { wave: true, happy: true });
      cat.root.position.set(0.85, 0, 0.4); cat.root.scale.setScalar(0.7); cat.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.0, 0.5 + u * 4.2, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 13]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  if (react && lt >= react[0]) {   // 插入镜头: 快速推到猫脸 (或抱猫的两张脸)
    cat.root.updateMatrixWorld(true);
    const hp = new THREE.Vector3(0, 0.5, 0.3); cat.headPivot.localToWorld(hp);
    const fw = new THREE.Vector3(Math.sin(cat.root.rotation.y), 0, Math.cos(cat.root.rotation.y));
    if (react[1] === 'hold') { camTgt = [hp.x + 0.05, hp.y + 0.35, hp.z]; camPos = [hp.x + 0.5, hp.y + 0.7, hp.z + 6.2]; }
    else { const d = 5.6 * cat.root.scale.x / 0.85; camTgt = [hp.x, hp.y + 0.05, hp.z]; camPos = [hp.x + fw.x * d + 0.4, hp.y + 0.5, hp.z + fw.z * d + 0.6]; }
    camera.fov = 30;
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, cutAt: react && lt >= react[0] ? react[0] : 0 };
}

const SHAKE = { crowd: 0.06, bungee: 0.015 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = []; camera.fov = 30;
  const { camPos, camTgt, cutAt } = setup(name, lt, dur, gt);
  camera.updateProjectionMatrix();
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const ls = lt - cutAt;
  const push = name === 'title' ? 0.9 - 0.04 * (lt / dur) : name === 'cold' ? 1 - 0.1 * smooth(lt / 2) : 1 - 0.05 * (ls / dur) - 0.14 * (1 - back(ls / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'cold' && lt > 1.3 && lt < 1.6) sh = 0.07;
  if (name === 'title' && lt < 0.3) sh = 0.12 * (1 - lt / 0.3);
  if (name === 'respawn' && lt > 0.7 && lt < 1.1) sh = 0.07;
  if (name === 'bungee' && ((lt + 1.4) % 1.7) > 0.85 && ((lt + 1.4) % 1.7) < 1.05) sh = 0.08;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = cutAt ? 0.06 : 0.18;
  pos.x += hand * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.3, 2.6);
    ctx.save(); ctx.translate(540, 575); ctx.rotate(-0.04 * (1 - smooth(lt / 0.4))); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如人类可以', 0, -55, 72, INK); txt('死而复生', 0, 50, 96, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('只有一条命', 540, 540, 72, '#ffffff', '#c23f74', 12);
    txt('也够我们相爱很久', 540, 650, 66, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('你学过 CPR 吗？', 540, 780, 56, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 870, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (cutAt && ls < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - ls / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (lt < 0.15 && i > 1) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
