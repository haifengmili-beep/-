// 《你家的狗喜欢叼你的鞋和袜子吗》 3D 版 — 跟着歌曲《味道是我的》的歌词逐句演: 每句一个镜头, 动作踩在节拍上.
// three.js 场景 + 2D 字幕层 (卡拉OK歌词). window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeOwner, makeDog, makeSock, makeShoe, makeSlipper, sockGeometry, cuffGeometry, SOCK_COLS } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 节拍 (歌曲约 118 BPM, 从录屏音频分析得到)
const BEAT = 0.50854, B0 = 3.4283;
const beatPh = t => (t - B0) / BEAT;                       // 节拍相位 (整数 = 拍点)
const pulse = t => Math.exp(-((beatPh(t) % 1) + 1) % 1 * 6);   // 拍点上为 1, 之后衰减

// ------------------------------------------------------------------ 歌词 (开始时间, 唱完需要的秒数, 歌词, 英文)
const LYR = [
  [4.445, 2.6, '叼起你的拖鞋 摇摆着小跑', 'Grab your slipper, trot off with a wiggle'],
  [7.497, 3.4, '袜子塞进我窝里 藏得刚刚好', 'Socks stuffed in my bed, hidden just right'],
  [12.073, 3.0, '别找了别找了 都在我床上', "Stop looking, stop looking, they're all on my bed"],
  [16.142, 3.4, '那上面全是你 走来走去的香', "They're full of your scent from walking around"],
  [20.21, 4.8, '闻一下再啃一下 尾巴就翘到天上', 'One sniff, one nibble, and my tail shoots to the sky'],
  [27.84, 3.2, '你的鞋是你的 味道是我的', 'Your shoes are yours, but the smell is mine'],
  [31.398, 3.2, '我只是借来闻闻 又没有弄坏呢', "I'm only borrowing a sniff, I didn't break them"],
  [35.466, 3.4, '你的袜子是你的 温度是我的', 'Your socks are yours, but the warmth is mine'],
  [39.534, 3.5, '守着这一小堆 就像守着你一个人', 'Guarding this little pile is like guarding you'],
  [44.111, 3.0, '我不是捣乱 我是想你啦', "I'm not making trouble, I just miss you"],
  [48.18, 2.6, '汪的一声 你就明白了吧', "One little woof, and you'll understand"],
];
const LYR_END = 52.25;
// ------------------------------------------------------------------ 镜头 [开始, 名字, 袜子数起, 止, 鞋子数, 狗狗心情]
const SCENES = [
  [0, 'title'], [4.445, 'slipper', 0, 0, 1, '摇摆中'], [7.497, 'hide', 0, 9, 1, '藏好了'], [12.073, 'search', 9, 16, 1, '装傻'],
  [16.142, 'scent', 16, 22, 1, '陶醉'], [20.21, 'sniff', 22, 24, 1, '嗅嗅啃啃'], [22.25, 'tail', 24, 30, 1, '翘上天'],
  [27.84, 'chorus', 30, 999, 12, '霸道'], [31.398, 'borrow', 999, 999, 12, '无辜'], [35.466, 'warm', 999, 999, 12, '暖乎乎'],
  [39.534, 'guard', 999, 999, 12, '守护中'], [44.111, 'miss', 999, 999, 12, '想你'], [48.18, 'woof', 999, 999, 12, '汪！'],
  [50.6, 'end'],
];
const DUR = 53.6;
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const sceneDur = i => (i + 1 < SCENES.length ? SCENES[i + 1][0] : DUR) - SCENES[i][0];
const DANMAKU = ['味道是我的！', '我家狗也是', '袜子永远只剩一只', '破案了', '袜子山哈哈哈', '我的拖鞋呢', '+1', '每天早上找袜子',
  'awsl', '哈哈哈哈哈', '霸道狗狗', '原来是想我', '笑死', '袜子小偷', '这歌好上头'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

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
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 + 道具
const room = new THREE.Group(); scene.add(room);
const curtains = []; let glassMat;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.0, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.0, 4.2], [2.9, 0.16, 1.0, 2.2], [0.16, 2.1, -0.4, 3.2], [0.16, 2.1, 2.4, 3.2], [0.1, 1.9, 1.0, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.75, 2.75]) {
    const p = new THREE.Group(); p.position.set(x, 4.35, -3.2); room.add(p);
    const c = box(0.5, 2.5, 0.08, '#fff3c4', 0.04); c.position.y = -1.25; p.add(c); curtains.push(p);
  }
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.0, 0.45, -2.6); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.0, 1.2, -3.1); room.add(sr);
  for (const x of [-3.35, -0.65]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.6); room.add(a); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.25, 0.25, -2.8); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.13 + i * 0.05, 0.85, -2.8); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  // 门 (左墙)
  const door = box(0.12, 2.6, 1.3, '#fff6e8', 0.04); door.position.set(-3.55, 1.3, 1.4); room.add(door);
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#f2c14e', { metalness: 0.5, roughness: 0.3 })); knob.position.set(-3.47, 1.25, 1.9); room.add(knob);
}
const BED = new THREE.Vector3(1.9, 0, -1.7);
{
  const base = mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.22, 40), std('#8fc6f5')); base.position.copy(BED).setY(0.11); room.add(base);
  const rim = mesh(new THREE.TorusGeometry(0.92, 0.2, 14, 40), std('#7ab3ea')); rim.rotation.x = Math.PI / 2; rim.position.copy(BED).setY(0.3); room.add(rim);
  const cush = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 40), std('#fff1c9')); cush.position.copy(BED).setY(0.25); room.add(cush);
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 云 (尾巴翘到天上时出现)
const clouds = new THREE.Group(); scene.add(clouds);
[[-2.2, 11.2, -2.5, 1.2], [2.4, 12.6, -2.8, 1.0], [0.6, 14.4, -3.0, 1.4], [-1.6, 15.2, -2.0, 0.8]].forEach(([x, y, z, s]) => {
  const c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(s); clouds.add(c);
  [[0, 0, 0.9], [-0.7, -0.15, 0.65], [0.75, -0.1, 0.7], [0.2, 0.35, 0.6]].forEach(([dx, dy, r]) => { const b = box(r * 1.6, r * 1.1, r * 1.2, '#ffffff', 0.3); b.position.set(dx, dy, 0); c.add(b); });
});
// 小太阳
const sunBall = mesh(new THREE.SphereGeometry(0.8, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe066' })); sunBall.position.set(2.2, 15.5, -4); scene.add(sunBall);

// 袜子堆: InstancedMesh
const SG = sockGeometry(), CG = cuffGeometry();
function makePile(n, R, Hh, seed) {
  const g = new THREE.Group();
  const a = new THREE.InstancedMesh(SG, std('#ffffff'), n), b = new THREE.InstancedMesh(CG, std('#ffffff'), n);
  a.castShadow = b.castShadow = true; a.receiveShadow = b.receiveShadow = true;
  const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = Hh * (1 - Math.cbrt(1 - (i + 0.5) / n)), rr = R * (1 - y / Hh) * Math.sqrt(r()), ang = r() * 7;
    e.set(r() * 7, r() * 7, r() * 7); q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.cos(ang) * rr, y + 0.06, Math.sin(ang) * rr), q, new THREE.Vector3(1, 1, 1));
    a.setMatrixAt(i, m); b.setMatrixAt(i, m); a.setColorAt(i, c.set(SOCK_COLS[Math.floor(r() * SOCK_COLS.length)]));
  }
  g.add(a, b);
  return { group: g, n, H: Hh, top(k) { return Hh * (1 - Math.cbrt(1 - clamp(k / n))); }, setCount(k) { a.count = b.count = Math.max(0, Math.min(n, Math.round(k))); } };
}
const bedPile = makePile(40, 0.72, 0.55, 21); bedPile.group.position.copy(BED).setY(0.28); room.add(bedPile.group);
const mount = makePile(520, 2.3, 2.6, 33); scene.add(mount.group);
const mountShoes = []; for (let i = 0; i < 8; i++) { const s = makeShoe(['#f27aa0', '#7fc4f5', '#ffd75e', '#9be0b0'][i % 4]); mount.group.add(s); mountShoes.push(s); }
{ const r = rng(5); mountShoes.forEach((s, i) => { const a = i * 0.8, y = 0.3 + r() * 1.6, rr = 2.3 * (1 - y / 2.6) * 0.9; s.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); s.rotation.set(r() * 2, r() * 7, r() * 2); s.scale.setScalar(1.2); }); }
const RAIN = 60;
const rainA = new THREE.InstancedMesh(SG, std('#ffffff'), RAIN), rainB = new THREE.InstancedMesh(CG, std('#ffffff'), RAIN);
{ const c = new THREE.Color(); for (let i = 0; i < RAIN; i++) rainA.setColorAt(i, c.set(SOCK_COLS[i % SOCK_COLS.length])); }
rainA.castShadow = true; scene.add(rainA, rainB);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function updateRain(t, on) {
  rainA.visible = rainB.visible = on; if (!on) return;
  const r = rng(77);
  for (let i = 0; i < RAIN; i++) {
    const x = (r() - 0.5) * 5, z = (r() - 0.5) * 3 - 0.3, ph = r(), sp = 2.2 + r() * 1.5;
    const y = 7.5 - ((t * sp / 7 + ph) % 1) * 7.5;
    _e.set(t * (2 + r() * 3) + i, t * 2 + i, i); _q.setFromEuler(_e); _p.set(x, y, z);
    _m.compose(_p, _q, _s); rainA.setMatrixAt(i, _m); rainB.setMatrixAt(i, _m);
  }
  rainA.instanceMatrix.needsUpdate = rainB.instanceMatrix.needsUpdate = true;
}
const flyers = [0, 1, 2, 3].map(i => { const s = makeSock(SOCK_COLS[(i * 3 + 1) % SOCK_COLS.length]); scene.add(s); return s; });
const mouthSock = makeSock('#ff8fb1'); mouthSock.rotation.set(0, Math.PI / 2, 0.25); mouthSock.position.set(0, -0.1, 0.05); mouthSock.scale.setScalar(1.25);
const mouthShoe = makeShoe('#f27aa0'); mouthShoe.rotation.set(0.1, Math.PI / 2, 0); mouthShoe.position.set(0, -0.22, 0.04); mouthShoe.scale.setScalar(1.25);
const mouthSlip = makeSlipper(); mouthSlip.rotation.set(0.2, Math.PI / 2, 0); mouthSlip.position.set(0, -0.2, 0.04); mouthSlip.scale.setScalar(1.3);
const floorSock = makeSock('#7fc4f5'); scene.add(floorSock);
const floorShoe = makeShoe('#f27aa0'); floorShoe.scale.setScalar(1.3); scene.add(floorShoe);
// 地上发光的脚印 (主人走来走去的香)
const steps = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: '#ff8fb8', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.scale.set(1, 1.5, 1); scene.add(m); steps.push(m); }

const dog = makeDog(); scene.add(dog.root);
dog.hold.add(mouthSock, mouthShoe, mouthSlip);
const person = makeOwner(); scene.add(person.root);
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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK, think = false) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, size * 0.5);
  if (!think) { ctx.moveTo(x - 18, y + h / 2); ctx.lineTo(x, y + h / 2 + 30); ctx.lineTo(x + 18, y + h / 2); }
  ctx.fill(); ctx.stroke(); if (!think) { ctx.fillStyle = bg; ctx.fillRect(x - 16, y + h / 2 - 6, 32, 8); }
  if (think) for (const [dx, dy, r] of [[10, h / 2 + 22, 12], [24, h / 2 + 50, 8]]) { ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function heart2d(x, y, s) { ctx.drawImage(heartTex.userData.canvas, x - s / 2, y - s / 2, s, s); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur, gt) {
  const [, name, s0, s1, shoes, mood] = sc;
  if (!mood) return;
  const k = smooth(clamp(lt / (dur * 0.85)));
  const v = Math.round(lerp(s0, s1, name === 'chorus' ? k * k : k));
  const x = 34, y = 520;
  txt('被叼走的袜子', x, y, 46, '#fff', INK, 8, 'left');
  txt('S O C K S   S T O L E N', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4)) * (1 + 0.05 * pulse(gt));
  txt(String(v), x, y + 112, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('只', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  [`鞋子: ${shoes} 只`, `狗狗心情: ${mood}`].forEach((l, i) => txt(l, x, y + 190 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = ['miss', 'woof', 'guard', 'warm'].includes(name);
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 280, 240, 48, 24); ctx.fill();
  txt(isBack ? '其实是想你' : '+1 战利品', x + 120, y + 305, 30, '#fff');
}
// 卡拉OK歌词: 两行大字, 按唱的进度从白色填成黄色; 底下一行小英文
function drawLyrics(gt) {
  let li = -1; for (let i = 0; i < LYR.length; i++) if (gt >= LYR[i][0] - 0.05) li = i;
  if (li < 0 || gt > LYR_END + 0.6) return;
  const [t0, sing, text, en] = LYR[li], age = gt - t0;
  const fade = gt > LYR_END ? 1 - clamp((gt - LYR_END) / 0.6) : 1;
  const lines = text.split(' ');
  const total = lines.join('').length, prog = clamp(age / sing) * total;
  let fs = 82; ctx.font = `${fs}px ${FONT}`;
  while (fs > 50 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 960) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const y0 = 1500, lh = fs * 1.18;
  ctx.globalAlpha = fade;
  let before = 0;
  lines.forEach((l, i) => {
    const u = age - i * 0.1; if (u <= 0) return;
    const s = fs * back(u / 0.3), y = y0 + i * lh;
    // 第二行稍微往右错开, 像歌词板
    const x = 540 + (lines.length > 1 ? (i ? 60 : -60) : 0);
    ctx.font = `${s}px ${FONT}`; const w = ctx.measureText(l).width;
    txt(l, x, y, s, '#ffffff', '#6e3a3c', 14);
    const f = clamp((prog - before) / l.length);
    if (f > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 - 10, y - s, (w + 20) * f, s * 2); ctx.clip(); txt(l, x, y, s, '#ffe14a', '#6e3a3c', 14); ctx.restore(); }
    before += l.length;
  });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (age > 0.2) txt(en, 540, y0 + lines.length * lh - 18, ew, '#fff', INK, 6);
  // 音符在歌词旁边跳
  const p = pulse(gt); txt('♪', 96, y0 - 30 - 18 * p, 56, '#ffb3cf', INK, 6); txt('♫', 990, y0 + 40 - 18 * p, 50, '#a9e4ff', INK, 6);
  ctx.globalAlpha = 1;
}
function drawDanmaku(gt) {
  const start = SCENES[IDX.chorus][0], end = SCENES[IDX.borrow][0] + 3.0;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.4) * (1 - clamp((gt - end + 1.0) / 1.0)), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 80; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function scentWaves(x0, y0, x1, y1, t, n = 3) {
  ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    ctx.strokeStyle = ['rgba(255,120,170,0.9)', 'rgba(255,190,120,0.9)', 'rgba(190,150,255,0.9)'][k % 3]; ctx.lineWidth = 9;
    ctx.beginPath();
    for (let s = 0; s <= 1.001; s += 0.04) {
      const x = lerp(x0, x1, s) + (k - 1) * 34 * (1 - s) + 22 * Math.sin(s * 12 - t * 8 + k * 2), y = lerp(y0, y1, s);
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

// ------------------------------------------------------------------ 每个镜头
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const faceTo = (from, x, z) => Math.atan2(x - from.x, z - from.z);
const onBed = k => BED.clone().setY(0.28 + bedPile.top(k) * 0.75);

function setup(name, lt, dur, gt) {
  const bp = beatPh(gt);
  room.visible = true; stage.visible = false; dog.root.visible = person.root.visible = false;
  hearts.forEach(h => h.visible = false); flyers.forEach(f => f.visible = false); floorSock.visible = floorShoe.visible = false;
  steps.forEach(s => s.visible = false); clouds.visible = sunBall.visible = false;
  mount.group.visible = false; updateRain(gt, false);
  mouthSock.visible = mouthShoe.visible = mouthSlip.visible = false;
  for (const o of [dog.root, person.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.x = 0.06 + 0.05 * Math.sin(gt * 1.6 + i); c.rotation.z = 0.03 * Math.sin(gt * 1.1 + i * 2); });
  bedPile.setCount({ hide: lerp(0, 9, smooth(lt / (dur * 0.8))) * 40 / 16, search: 26, scent: 28, warm: 40, guard: 40, miss: 40, woof: 40 }[name] ?? 0);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(0.75, 0, 0.7); dog.root.rotation.y = -0.35; mouthSock.visible = true;
      dog.update(gt, { hop: 1, beat: bp, wag: 1.6, mouth: 'hold', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      person.root.position.set(-1.0, 0, 0.1); person.root.rotation.y = 0.45; person.update(lt, { shock: true, reach: true, headYaw: 0.25, look: 0.8 });
      camPos = [0, 2.6, 15]; camTgt = [0, 2.3, 0];
      break;
    }
    case 'slipper': {   // 叼起你的拖鞋 摇摆着小跑
      const k = clamp(lt / dur);
      dog.root.position.set(lerp(-1.4, 0.7, k), 0, 0.6); dog.root.rotation.y = Math.PI / 2 - 0.45;
      mouthSlip.visible = true;
      dog.update(gt, { walk: 1, sway: 1, beat: bp, hop: 0.35, wag: 1.8, mouth: 'hold', eyes: 'happy', tilt: 0.25 * Math.sin(bp * Math.PI) });
      camPos = [0.1, 2.6, 14]; camTgt = [0, 1.4, 0.4];
      L(() => { const [x, y] = proj(dog.root, [0, 2.6, 0]); const odd = Math.floor(bp) % 2; pop(odd ? '摇~' : '摆~', clamp(x + (odd ? -90 : 90), 160, 920), y - 10 * pulse(gt), 64, odd ? PINK : LAV, (bp % 1) * BEAT); });
      L(() => pill('拖鞋 -1', 540, 1260, 44, ORANGE, '#fff', lt - 0.8));
      break;
    }
    case 'hide': {      // 袜子塞进我窝里 藏得刚刚好
      const n = lerp(0, 9, smooth(lt / (dur * 0.8))) * 40 / 16;
      dog.root.position.copy(onBed(n)); dog.root.position.z += 0.15; dog.root.rotation.y = -0.4; dog.root.scale.setScalar(0.85);
      dog.update(gt, { dropY: drop(lt), wag: 1.8, beat: bp, mouth: 'w', eyes: lt > 2.6 ? 'happy' : 'normal', pitch: 0.18 * Math.max(0, Math.sin(bp * Math.PI)), yaw: 0.25 * Math.sin(lt * 2.2) });
      flyers.forEach((f, i) => {
        const u = (lt - 0.3 - i * 0.6) / 0.8; if (u < 0 || u > 1) return;
        f.visible = true; const sx = i % 2 ? 1 : -1;
        f.position.set(lerp(BED.x + sx * 2.4, BED.x + sx * 0.35, u), 0.6 + 2.2 * Math.sin(Math.PI * u), lerp(BED.z + 1.8, BED.z, u)); f.rotation.set(u * 9, u * 6, u * 4);
      });
      camPos = [0.5, 2.9, 7.6]; camTgt = [1.6, 0.8, -1.5];
      L(() => pop('塞~', 280, 1120, 72, PINK, lt - 0.6));
      L(() => pop('塞~', 820, 1000, 72, LAV, lt - 1.4));
      L(() => { const [x, y] = proj(dog.root, [0, 2.8, 0]); pill('藏好了！刚刚好', clamp(x, 260, 820), y, 44, MINT, '#fff', lt - 2.6); });
      break;
    }
    case 'search': {    // 别找了别找了 都在我床上
      person.root.position.set(-0.55, 0, 0.7); person.root.rotation.y = 0.5 * Math.sin(bp * Math.PI / 2);
      person.update(lt, { search: true, shock: true, headYaw: 0.5 * Math.sin(bp * Math.PI / 2), look: Math.sin(bp * Math.PI / 2) });
      dog.root.position.copy(onBed(26)); dog.root.position.z += 0.15; dog.root.rotation.y = -0.5; dog.root.scale.setScalar(0.85);
      dog.update(gt, { eyes: 'big', yaw: 0.45 * Math.sin(bp * Math.PI), wag: 1.2, mouth: 'w', tilt: 0.1 });
      camPos = [0.4, 2.9, 14.5]; camTgt = [0.6, 1.5, -0.5];
      L(() => { const [x, y] = proj(person.root, [0, 4.1, 0]); bubble('我袜子呢？', clamp(x, 220, 860), y, 46, lt - 0.2); });
      L(() => { const [x, y] = proj(dog.root, [0, 2.9, 0]); bubble('别找了~', clamp(x, 220, 860), y, 44, lt - 0.9, '#fff1a8'); });
      L(() => { const [x, y] = projW(BED.x, 0.5, BED.z + 1.0); pill('都在我床上', clamp(x, 240, 840), y + 60, 42, SKY, '#fff', lt - 2.0); });
      break;
    }
    case 'scent': {     // 那上面全是你 走来走去的香
      const px = t => -0.6 + 1.0 * Math.sin(t * 1.55);
      const x = px(lt), vx = 1.0 * 1.55 * Math.cos(lt * 1.55);
      person.root.position.set(x, 0, -0.6); person.root.rotation.y = Math.atan2(vx, 0.6);
      person.update(lt, { walk: true, headYaw: 0 });
      steps.forEach((s, i) => {
        const tk = lt - i * 0.22; if (tk < 0) return;
        s.visible = true; s.position.set(px(tk) + (i % 2 ? 0.1 : -0.1), 0.035, -0.6 + (i % 2 ? 0.08 : -0.08));
        s.material.opacity = 0.75 * (1 - i / 14);
      });
      dog.root.position.set(1.1, 0, 1.3); dog.root.rotation.y = -0.45; dog.root.scale.setScalar(0.8);
      dog.update(gt, { yaw: clamp((x - 1.1) * 0.4, -0.8, 0.8), pitch: -0.15, eyes: 'happy', wag: 1.4, mouth: 'w' });
      camPos = [0, 2.9, 14.5]; camTgt = [0, 1.5, 0.2];
      L(() => { const [x0, y0] = proj(person.root, [0, 0.3, 0]); const [x1, y1] = proj(dog.headPivot, [0, 0.36, 0.85]); if (lt > 0.6) scentWaves(x0, y0, x1, y1, gt); });
      L(() => { const [x, y] = proj(person.root, [0, 4.0, 0]); pop('香~', clamp(x, 180, 900), y, 66, PINK, lt - 0.8); });
      break;
    }
    case 'sniff': {     // 闻一下再啃一下
      floorSock.visible = true; floorSock.position.set(0.75, 0.12, 1.5); floorSock.rotation.set(Math.PI / 2, 0, 0.7); floorSock.scale.setScalar(1.6);
      dog.root.position.set(0, 0, 0.1); dog.root.rotation.y = 0.32;
      const chew = lt > 1.0;
      dog.update(gt, { pitch: chew ? 0.45 + 0.12 * Math.abs(Math.sin(bp * Math.PI * 2)) : 0.35 + 0.03 * Math.sin(gt * 24), wag: 1.6, lookY: 0.9,
        mouth: chew ? (Math.sin(bp * Math.PI * 2) > 0 ? 'open' : 'hold') : 'w', eyes: chew ? 'happy' : 'normal' });
      camPos = [0.9, 2.1, 8.8]; camTgt = [0.2, 0.75, 0.6];
      L(() => { if (!chew) { const [x0, y0] = proj(floorSock); const [x1, y1] = proj(dog.headPivot, [0, 0.36, 0.85]); scentWaves(x0, y0 - 20, x1, y1 + 20, gt); } });
      L(() => pop('嗅嗅~', 300, 640, 80, LAV, lt - 0.2));
      L(() => pop('啃啃！', 780, 760, 84, ORANGE, lt - 1.05));
      break;
    }
    case 'tail': {      // 尾巴就翘到天上
      const g = smooth((lt - 0.3) / 2.6);
      dog.root.position.set(0, 0, 0.3); dog.root.rotation.y = 0.55;
      clouds.visible = sunBall.visible = true; clouds.position.x = 0.2 * Math.sin(gt * 0.5);
      dog.update(gt, { tailN: lerp(5, 70, g), tailUp: smooth(lt / 0.5), wag: 0.6, eyes: 'happy', mouth: 'open', hop: 0.2, beat: bp });
      const tip = new THREE.Vector3(); dog.tailTip().getWorldPosition(tip);
      const camY = lerp(1.3, Math.max(1.3, tip.y - 1.2), smooth((lt - 0.4) / 2.4));
      camPos = [0.4, camY + 1.2, 13.5]; camTgt = [0, camY, 0];
      setSky('#5aa8f0', '#bfe2ff');
      L(() => { if (g > 0.8) { const [x, y] = projW(tip.x, tip.y + 0.6, tip.z); pop('翘到天上啦！', clamp(x, 280, 800), y, 76, PINK, lt - 2.9); } });
      L(() => pop('嗖——', 780, 1000, 70, LAV, lt - 0.5));
      break;
    }
    case 'chorus': {    // 你的鞋是你的 味道是我的 (高潮)
      const k = smooth(clamp(lt / (dur * 0.7)));
      mount.group.visible = true; mount.group.position.set(-0.4, 0, -0.6); mount.setCount(lerp(120, 520, k));
      const sc = lerp(0.8, 1.0, k); mount.group.scale.setScalar(sc);
      updateRain(gt, lt > 1.6);
      const topY = mount.top(lerp(120, 520, k)) * sc;
      dog.root.position.set(-0.4, topY - 0.1, -0.45); dog.root.rotation.y = 0.15 * Math.sin(lt * 1.5);
      const second = lt > 1.7;
      mouthSock.visible = second;
      dog.update(gt, { dropY: drop(lt), wag: 2.4, hop: second ? 0.7 : 0.3, beat: bp, mouth: second ? 'hold' : 'w', eyes: second ? 'happy' : 'normal', yaw: second ? 0.3 * Math.sin(bp * Math.PI) : 0.5 });
      person.root.position.set(1.5, 0, 1.3); person.root.rotation.y = -0.6; person.update(lt, { shock: true, blow: second, headYaw: -0.15, reach: !second });
      floorShoe.visible = true; floorShoe.position.set(1.15, 0, 2.1); floorShoe.rotation.y = -0.6 + 0.1 * Math.sin(gt * 3);
      camPos = [0, 3.2, 15.5]; camTgt = [0, 2.3, 0];
      L(() => { const [x, y] = proj(floorShoe, [0, 0.6, 0]); pill('鞋：你的', clamp(x, 220, 860), y - 30, 46, SKY, '#fff', lt - 0.3); });
      L(() => pop('味道：我的！', 540, 1300, 96, '#ff3d6e', lt - 1.75));
      break;
    }
    case 'borrow': {    // 我只是借来闻闻 又没有弄坏呢
      dog.root.position.set(0.3, 0, 0.9); dog.root.rotation.y = -0.25; mouthShoe.visible = true;
      dog.update(gt, { eyes: 'big', mouth: 'hold', tilt: 0.3 * Math.sin(bp * Math.PI / 2), wag: 1.0, look: -0.5, brow: 0.6 });
      person.root.position.set(-1.1, 0, -0.2); person.root.rotation.y = 0.45; person.update(lt, { headYaw: 0.25, both: true, look: 0.7 });
      camPos = [0.2, 2.4, 11.5]; camTgt = [-0.1, 1.5, 0.3];
      L(() => { const [x, y] = proj(dog.root, [0, 2.9, 0]); bubble('只是闻闻嘛~', clamp(x, 240, 840), y, 44, lt - 0.3, '#fff1a8'); });
      L(() => { const [x, y] = proj(mouthShoe, [0, 0.5, 0]); pill('完好无损 ✓', clamp(x, 220, 860), y + 120, 42, MINT, '#fff', lt - 1.6); });
      break;
    }
    case 'warm': {      // 你的袜子是你的 温度是我的
      hemi.color.set('#ffe0c8'); sun.color.set('#ffd2a0');
      dog.root.position.copy(onBed(36)); dog.root.position.y -= 0.35; dog.root.position.z += 0.1; dog.root.rotation.y = -0.45; dog.root.scale.setScalar(0.85);
      dog.update(gt, { eyes: 'sleep', mouth: 'w', pitch: 0.3, wag: 0.4, tilt: 0.25 });
      flyers.forEach((f, i) => { if (i > 1) return; f.visible = true; const p = dog.root.position; f.position.set(p.x + (i ? 0.55 : -0.5), p.y + 0.45, p.z + 0.55); f.rotation.set(0.4, i * 2, 1.3); f.scale.setScalar(1.3); });
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = true; const v = (lt * 0.35 + i / 7) % 1; h.position.set(BED.x + Math.sin(i * 2.1) * 0.8, 1.2 + v * 2.2, BED.z + 0.3 + Math.cos(i) * 0.3); h.scale.setScalar(0.25 * Math.sin(Math.PI * v) + 0.01); });
      camPos = [0.6, 2.9, 8.0]; camTgt = [1.6, 1.0, -1.5];
      L(() => pill('温度：暖暖的', 760, 700, 44, ORANGE, '#fff', lt - 0.6));
      L(() => pop('Zzz', 820, 840 - 20 * Math.sin(lt * 3), 64, LAV, lt - 0.3));
      break;
    }
    case 'guard': {     // 守着这一小堆 就像守着你一个人 (黄昏, 等你)
      const dusk = smooth(lt / 1.2);
      hemi.color.set('#ffc9a8'); hemi.intensity = lerp(1.5, 1.15, dusk); sun.color.set('#ffb07a'); sun.intensity = lerp(2.3, 1.7, dusk);
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#ffb48a'), dusk));
      dog.root.position.copy(onBed(40)); dog.root.position.z += 0.15; dog.root.rotation.y = -0.9; dog.root.scale.setScalar(0.85);
      dog.update(gt, { yaw: -0.4, eyes: 'normal', look: -1, mouth: 'w', wag: 0.5, perk: Math.max(0, Math.sin(lt * 2.2)) ** 8, pitch: -0.05 });
      camPos = [0.2, 3.0, 10]; camTgt = [1.4, 1.7, -1.4];
      L(() => { const [x, y] = proj(dog.root, [0, 3.3, 0]); const s = clamp(lt - 0.6, 0, 1); if (s > 0) { bubble('主人', clamp(x - 80, 220, 840), y - 40, 44, lt - 0.6, '#ffffff', INK, true); heart2d(clamp(x - 80, 220, 840) + 95, y - 40, 50 * back(s / 0.4) * (1 + 0.1 * pulse(gt))); } });
      L(() => pill('守着你的味道，等你回家', 540, 1290, 40, MINT, '#fff', lt - 1.6));
      break;
    }
    case 'miss': {      // 我不是捣乱 我是想你啦
      const u = lt;
      person.root.position.set(lerp(-3.2, -1.0, smooth(u / 0.8)), 0, 0.8); person.root.rotation.y = 0.9;
      person.update(lt, { wave: u < 1.8, reach: u >= 1.8, headYaw: 0.2, walk: u < 0.8 });
      const r = smooth(clamp((u - 0.5) / 1.2));
      const s0 = onBed(40), ex = -0.1, ez = 1.0;
      dog.root.position.set(lerp(BED.x, ex, r), r > 0 ? 0 : s0.y, lerp(BED.z + 0.15, ez, r));
      dog.root.scale.setScalar(lerp(0.85, 1, r));
      dog.root.rotation.y = r <= 0 ? -0.9 : r < 1 ? Math.atan2(ex - BED.x, ez - BED.z) : -1.0;
      dog.update(gt, { eyes: u < 0.4 ? 'big' : 'happy', perk: u < 0.6 ? smooth(u / 0.3) : 0, run: r > 0 && r < 1 ? 1 : 0, hop: r >= 1 ? 1 : 0, beat: bp,
        wag: 2.6, mouth: 'open', yaw: r >= 1 ? -0.3 : 0, pitch: r >= 1 ? -0.25 : 0 });
      if (u > 1.7) hearts.forEach((h, i) => { h.visible = true; const v = (lt * 0.4 + i / 14) % 1; h.position.set(-0.6 + Math.sin(i * 2.1) * 1.5 + 0.2 * Math.sin(lt * 2 + i), 1 + v * 3.5, 0.9 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * v) + 0.01); });
      camPos = [0.4, 2.8, 13.5]; camTgt = [0.1, 1.5, -0.2];
      L(() => { const [x, y] = proj(dog.root, [0, 2.6, 0]); if (u > 0.15 && u < 1.0) pop('！', clamp(x, 200, 880), y, 100, '#ff3d6e', u - 0.15); });
      L(() => { const [x, y] = proj(person.root, [0, 4.1, 0]); bubble('我回来啦！', clamp(x, 230, 850), y, 44, u - 0.5); });
      break;
    }
    case 'woof': {      // 汪的一声 你就明白了吧
      person.root.position.set(-0.75, 0, 0.1); person.root.rotation.y = 0.55; person.update(lt, { reach: true, headYaw: 0.35, look: 0.6 });
      dog.root.position.set(0.55, 0, 0.9); dog.root.rotation.y = -0.75;
      const bark = lt < 1.0;
      dog.update(gt, { hop: 1, beat: bp, wag: 2.8, mouth: bark && Math.sin(bp * Math.PI * 2) > -0.2 ? 'bark' : 'open', eyes: 'happy', pitch: -0.3, yaw: -0.2 });
      hearts.forEach((h, i) => { h.visible = true; const v = (lt * 0.45 + i / 14) % 1; h.position.set(-0.1 + Math.sin(i * 2.1) * 1.5, 1 + v * 3.6, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * v) + 0.01); });
      camPos = [0.2, 2.6, 13.5]; camTgt = [-0.1, 1.7, 0.4];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.6, 0]); pop('汪！', clamp(x + 60, 220, 860), y - 20 * pulse(gt), 130 * (1 + 0.12 * pulse(gt)), '#ff3d6e', lt - 0.05); });
      L(() => { const [x, y] = proj(person.root, [0, 4.1, 0]); bubble('懂了懂了~', clamp(x, 220, 860), y, 44, lt - 1.1); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.position.set(0.45, 0, 0.35); dog.root.scale.setScalar(0.72); dog.root.rotation.y = -0.3 + 0.15 * Math.sin(lt * 1.2);
      mouthSock.visible = true;
      dog.update(gt, { hop: 0.8, beat: bp, wag: 2, mouth: 'hold', eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      person.root.position.set(-0.75, 0, -0.1); person.root.scale.setScalar(0.72); person.root.rotation.y = 0.35; person.update(lt, { wave: true, headYaw: 0.2 });
      camPos = [0, 2.0, 11]; camTgt = [0, 2.25, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { chorus: 0.03 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < SCENES[i][0]) i--;
  const sc = SCENES[i], name = sc[1], dur = sceneDur(i), lt = gt - sc[0];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 拍点轻轻一顶 + 震屏
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) - 0.012 * pulse(gt);
  const sh = (SHAKE[name] || 0) * (0.5 + smooth(lt / dur));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * 6 * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * 6 * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5) * (1 + 0.02 * pulse(gt));
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -150, 880, 300, 36); ctx.fill();
    txt('你家的狗', 0, -60, 72, INK); txt('喜欢叼你的鞋和袜子吗？', 0, 50, 70, ORANGE); ctx.restore();
    pill('♪ 味道是我的', 540, 1300, 46, PINK, '#fff', lt - 0.7);
  }
  if (name === 'end') {
    ctx.globalAlpha = smooth(lt / 0.6);
    txt('它叼走的不是袜子', 540, 430, 70, '#ffffff', '#c23f74', 12);
    txt('是你的味道', 540, 535, 92, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.6) / 0.4);
    txt('你家狗最爱叼什么？', 540, 665, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('评论区告诉我 ↓', 540, 765, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { const u = clamp((lt - 0.4 - k * 0.2) / 0.5), s = 70 * back(u) * (1 + 0.1 * pulse(gt)); if (u > 0) heart2d(380 + k * 160, 870 + 10 * Math.sin(lt * 3 + k), s); }
  }
  drawLyrics(gt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (gt > DUR - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - DUR + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
