// 《狗狗见面为什么要闻屁股？》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeDog, DOGS, makePerson, GIRL_A, GIRL_B } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线 (约 60 秒)
// [时长, 名字, 解读度起, 解读度止, 字幕, 英文, 新发现, 狗狗吐槽]
const SCENES = [
  [3.2, 'title', 0, 0, '', '', '', ''],
  [3.4, 'meet', 0, 0, '公园里，芒果和芝麻第一次见面', 'In the park, Mango and Sesame meet for the first time.', '', ''],
  [3.2, 'human', 0, 0, '人类打招呼：握个手，说声“你好”', 'Humans say hi with a handshake.', '', ''],
  [3.6, 'dog', 0, 0, '狗狗打招呼：直接闻屁股！', 'Dogs say hi... butt first!', '', ''],
  [4.0, 'nose', 0, 20, '狗鼻子大约有 3 亿个嗅觉受体\n人类只有约 500 万个', 'A dog\'s nose has ~300 million scent receptors. Ours: ~5 million.', '超级鼻子', '人类鼻子是装饰品吗'],
  [3.6, 'slits', 20, 35, '吸气进鼻孔，呼气从两侧小缝出去\n可以一口接一口地连续闻', 'Air goes in the nostrils and out the side slits, so sniffing never stops.', '边呼边闻', '人类：做不到'],
  [4.0, 'gland', 35, 55, '答案在这：屁股两侧有一对“肛门腺”\n它的气味，每只狗都不一样', 'The answer: two anal glands. Every dog\'s scent is unique.', '肛门腺', '这是我的身份证'],
  [4.0, 'card', 55, 70, '一闻就知道：性别、情绪、身体状况……\n相当于交换了一张“气味名片”', 'One sniff reveals sex, mood, health... a scent business card.', '气味名片', '加好友成功'],
  [3.6, 'vomero', 70, 80, '还有一个“第二鼻子”：犁鼻器\n专门读取同类的化学信号', 'The vomeronasal organ reads chemical signals from other dogs.', '犁鼻器', '双核处理器'],
  [3.8, 'tail', 80, 88, '尾巴翘高：大方给你闻\n尾巴夹紧：把气味藏起来', 'Tail up: "go ahead." Tail tucked: scent hidden.', '尾巴开关', '社恐模式启动'],
  [3.6, 'polite', 88, 95, '正面瞪眼像挑衅\n绕到侧后方，才是礼貌', 'A face-to-face stare feels like a challenge. Side-on is polite.', '社交礼仪', '狗界绅士'],
  [4.0, 'party', 95, 100, '公园气味社交大会，开始！', 'The great park sniff-and-greet begins!', '全场加好友', '社牛本牛'],
  [3.4, 'copy', 0, 0, '人类：……我们还是握手吧', 'Humans: ...let\'s stick to handshakes.', '', ''],
  [4.6, 'why', 0, 0, '闻屁股不是没礼貌\n是狗狗在认真“读”对方', 'Butt-sniffing isn\'t rude. It\'s how dogs really get to know each other.', '', ''],
  [4.8, 'home', 0, 0, '你回家时它闻来闻去\n是在读你今天的“朋友圈”', 'When it sniffs you at the door, it\'s reading your day.', '', ''],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['屁股连连看', '狗界朋友圈', '加个好友先', '社牛本牛', '原来是在读档案', '哈哈哈哈哈', '我家狗也这样', '涨知识了',
  '芝麻好害羞', '芒果冲鸭', '人类：告辞', '笑死', '交换名片中…', '这就是社交吗', '排队闻！', '+1'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', GOLD = '#e8901c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene(); scene.add(camera);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff6f0', '#b6a0c0', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0dc', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 10, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#6fb3f2') }, bot: { value: new THREE.Color('#d2ebfc') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
// 放射线背景 (实验室 / 总结 / 结尾): 挂在相机上的大平面, 慢慢转
const rays = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShaderMaterial({
  depthWrite: false,
  uniforms: { c1: { value: new THREE.Color('#b9a1ee') }, c2: { value: new THREE.Color('#d9cbf7') }, uT: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 c1, c2; uniform float uT; varying vec2 vUv;
    void main(){ vec2 p = (vUv - vec2(0.5, 0.515)) * 8.0; float a = atan(p.y, p.x);
      float s = smoothstep(0.47, 0.53, fract(a / 6.2831853 * 22.0 + uT * 0.025)) - smoothstep(0.97, 1.0, fract(a / 6.2831853 * 22.0 + uT * 0.025));
      vec3 c = mix(c1, c2, s); c = mix(c, vec3(1.0), 0.35 * smoothstep(0.9, 0.0, length(p)));
      gl_FragColor = vec4(c, 1.0); }`,
}));
rays.position.z = -200; camera.add(rays);
const setRays = (a, b) => { rays.visible = true; rays.material.uniforms.c1.value.set(a); rays.material.uniforms.c2.value.set(b); };

// ------------------------------------------------------------------ 公园
const park = new THREE.Group(); scene.add(park);
const swayers = [], clouds = [], butterflies = [];
{
  const grassT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7ccc63'; g.fillRect(0, 0, w, h); const r = rng(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,150,60,0.35)' : 'rgba(200,250,150,0.35)'; g.fillRect(r() * w, r() * h, 3, 8 + r() * 8); }
  });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(14, 14);
  const ground = mesh(new THREE.PlaneGeometry(90, 90), std('#ffffff', { map: grassT }), false, true); ground.rotation.x = -Math.PI / 2; park.add(ground);
  const pathT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f3d6a0'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${200 + r() * 40 | 0},${160 + r() * 30 | 0},110,0.45)`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 10, 4 + r() * 6, r() * 3, 0, 7); g.fill(); }
  });
  pathT.wrapS = pathT.wrapT = THREE.RepeatWrapping; pathT.repeat.set(16, 1);
  const path = mesh(new THREE.PlaneGeometry(60, 3.2), std('#ffffff', { map: pathT }), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 0.6); park.add(path);
  for (const z of [-1.0, 2.2]) { const kerb = box(60, 0.08, 0.14, '#fff4e2', 0.03); kerb.position.set(0, 0.04, z); park.add(kerb); }
  // 树: 树干 + 叠起来的圆角方块树冠 (会轻轻晃)
  const greens = ['#5cbf6a', '#79d07a', '#4fb38f', '#8fd46b'];
  for (const [x, z, s] of [[-4.6, -3.6, 1.1], [4.4, -4.4, 1.25], [-8.5, -8, 1.4], [7.8, -9, 1.5], [0.6, -13, 1.6], [-4, -15, 1.5], [11, -4, 1.3], [-11, -3.5, 1.3]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); park.add(t);
    const tr = box(0.42, 1.8, 0.42, '#a8754e', 0.08); tr.position.y = 0.9; t.add(tr);
    const crown = new THREE.Group(); crown.position.y = 1.8; t.add(crown);
    [[0, 0.6, 0, 1.9], [0.25, 1.5, 0.1, 1.4], [-0.2, 2.2, -0.1, 0.9]].forEach(([cx, cy, cz, cs], i) => {
      const c = box(cs, cs * 0.75, cs, greens[(i + (x | 0)) & 3], 0.2); c.position.set(cx, cy, cz); crown.add(c);
    });
    swayers.push(crown);
  }
  // 花丛
  const fl = ['#ff7aa8', '#ffd34d', '#ffffff', '#b28cff', '#ff8f6b'];
  for (const [x, z] of [[-3.2, -2.2], [3.4, -2.0], [-6.5, 0.2], [6.4, 0.4], [-2.0, 4.2], [2.6, 4.6], [-7, 4], [7.5, 3.6]]) {
    const b = box(1.3, 0.6, 0.9, '#5fbf6c', 0.2); b.position.set(x, 0.3, z); park.add(b);
    for (let i = 0; i < 6; i++) { const f = box(0.14, 0.14, 0.14, fl[(i + (x | 0) + 9) % 5], 0.05); f.position.set(x - 0.5 + (i % 3) * 0.5 + 0.1 * Math.sin(i * 7), 0.64, z - 0.25 + (i > 2 ? 0.5 : 0)); park.add(f); swayers.push(f); }
  }
  // 长椅 + 路灯 + 白栅栏
  const bench = new THREE.Group(); bench.position.set(2.8, 0, -2.6); park.add(bench);
  for (const [w, h, d, y, z] of [[2.0, 0.1, 0.6, 0.55, 0], [2.0, 0.5, 0.1, 0.9, -0.28]]) { const p = box(w, h, d, '#e9a46b', 0.04); p.position.set(0, y, z); bench.add(p); }
  for (const x of [-0.85, 0.85]) { const l = box(0.1, 0.55, 0.5, '#7a6a8c', 0.03); l.position.set(x, 0.27, 0); bench.add(l); }
  const lamp = box(0.14, 3.2, 0.14, '#7a6a8c', 0.05); lamp.position.set(-2.6, 1.6, -1.7); park.add(lamp);
  const bulb = mesh(rbox(0.42, 0.42, 0.42, 0.12), std('#fff3c4', { emissive: '#fff0b0', emissiveIntensity: 0.6 })); bulb.position.set(-2.6, 3.35, -1.7); park.add(bulb);
  for (let x = -14; x <= 14; x += 0.7) { const p = box(0.18, 0.9, 0.08, '#ffffff', 0.04); p.position.set(x, 0.45, -6.2); park.add(p); }
  const rail = box(28.6, 0.1, 0.06, '#ffffff', 0.02); rail.position.set(0, 0.62, -6.15); park.add(rail);
  // 远处马卡龙小楼
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'];
  const winT = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,170,230,0.6)'; for (let y = 10; y < h - 10; y += 26) for (let x = 8; x < w - 8; x += 24) g.fillRect(x, y, 14, 16); });
  winT.wrapS = winT.wrapT = THREE.RepeatWrapping;
  const r = rng(12);
  for (let i = 0; i < 16; i++) {
    const bw = 2.5 + r() * 2, bh = 4 + r() * 7, x = -30 + i * 4 + r(), z = -26 - r() * 6;
    const t = winT.clone(); t.needsUpdate = true; t.repeat.set(bw / 1.5, bh / 2.5);
    const b = mesh(rbox(bw, bh, 2.5, 0.2), std(cols[i % 6], { map: t }), false, false); b.position.set(x, bh / 2, z); park.add(b);
    const roof = box(bw + 0.3, 0.4, 2.8, '#ffffff', 0.12); roof.position.set(x, bh + 0.2, z); park.add(roof);
  }
  // 云
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(); c.position.set(-30 + i * 11, 13 + (i % 3) * 2.5, -24 - (i % 2) * 6); park.add(c);
    for (let k = 0; k < 4; k++) { const p = mesh(rbox(2.4 - k * 0.3, 1.2, 1.6, 0.5), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 }), false, false); p.position.set(k * 1.3 - 2, (k % 2) * 0.5, 0); c.add(p); }
    clouds.push(c);
  }
  // 蝴蝶
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group(); park.add(b); const wings = [];
    for (const sx of [-1, 1]) { const wg = new THREE.Group(); b.add(wg); const w_ = mesh(rbox(0.22, 0.02, 0.2, 0.008), std(['#ffb3d1', '#ffe17a', '#a9dcff'][i])); w_.position.x = sx * 0.12; wg.add(w_); wings.push([wg, sx]); }
    butterflies.push({ b, wings });
  }
}

// ------------------------------------------------------------------ 家 (粉紫墙 + 焦糖木地板)
const room = new THREE.Group(); scene.add(room);
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.7, 4.5, 1.6); room.add(sw); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(-1.2, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, -1.2, 4.2], [2.9, 0.16, -1.2, 2.2], [0.16, 2.1, -2.6, 3.2], [0.16, 2.1, 0.2, 3.2], [0.1, 1.9, -1.2, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 门 (主人刚进门) + 鞋柜 + 狗窝
  const door = box(1.4, 2.9, 0.12, '#ffffff', 0.04); door.position.set(2.0, 1.45, -3.32); room.add(door);
  const panel = box(1.2, 2.7, 0.1, '#f7d2a4', 0.04); panel.position.set(2.0, 1.4, -3.26); room.add(panel);
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#f6c945', { metalness: 0.5, roughness: 0.3 })); knob.position.set(1.55, 1.35, -3.18); room.add(knob);
  const rack = box(1.0, 0.7, 0.5, '#c9b3f0', 0.06); rack.position.set(3.1, 0.35, -2.8); room.add(rack);
  const bed = mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.3, 32), std('#ff9fbd')); bed.position.set(-2.4, 0.15, -1.6); room.add(bed);
  const cush = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 32), std('#fff0f5')); cush.position.set(-2.4, 0.3, -1.6); room.add(cush);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.3, 0.015, 0.2); room.add(rug);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.1, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.22 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}

// ------------------------------------------------------------------ 实验室台子
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageRim = mesh(new THREE.TorusGeometry(2.42, 0.05, 8, 64), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.5 })); stageRim.rotation.x = Math.PI / 2; stageRim.position.y = 0.0; scene.add(stageRim);

// ------------------------------------------------------------------ 角色
const mango = makeDog(DOGS.mango), sesame = makeDog(DOGS.sesame);
const extras = ['milk', 'cocoa', 'bean', 'peach'].map(k => makeDog(DOGS[k]));
const dogs = [mango, sesame, ...extras];
dogs.forEach(d => scene.add(d.root));
const girlA = makePerson(GIRL_A), girlB = makePerson(GIRL_B);
scene.add(girlA.root, girlB.root);
const people = [girlA, girlB];
// 牵引绳
const leashes = [0, 1].map(() => { const g = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 16 }, () => new THREE.Vector3())); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ff5f8f' })); scene.add(l); return l; });
function setLeash(l, a, b, sag = 0.35) {
  l.visible = true;
  const pts = []; for (let i = 0; i < 16; i++) { const u = i / 15; const p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
  l.geometry.setFromPoints(pts);
}
// 气味粒子 (发光小星星)
const scentPool = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(s); scentPool.push(s); }
let scentUsed = 0;
function scent(from, to, t, color, n = 18, arc = 0.4, speed = 0.7, size = 0.22, spread = 0.12, seed = 1) {
  const c = new THREE.Color(color), r = rng(seed);
  for (let k = 0; k < n && scentUsed < scentPool.length; k++) {
    const s = scentPool[scentUsed++]; s.visible = true;
    const ph = r(), u = (t * speed + k / n + ph * 0.3) % 1;
    const mid = from.clone().lerp(to, 0.5); mid.y += arc;
    const p = from.clone().multiplyScalar((1 - u) ** 2).add(mid.multiplyScalar(2 * u * (1 - u))).add(to.clone().multiplyScalar(u * u));
    p.x += spread * Math.sin(t * 3 + k * 1.7); p.y += spread * Math.cos(t * 2.4 + k); p.z += spread * Math.sin(t * 2 + k * 2.3);
    s.position.copy(p); s.scale.setScalar(size * (0.4 + Math.sin(Math.PI * u)));
    s.material.color.copy(c); s.material.opacity = Math.sin(Math.PI * u);
  }
}
const glow = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); s.renderOrder = 10; scene.add(s); return s; });
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [16, 9, 12], '#fff8e8', 0.9, 7, 0.12); scene.add(sparkle);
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
function pop(s, x, y, size, col, age, rot = 0) {
  if (age < 0) return;
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 4)); ctx.rotate(rot);
  txt(s, 0, 0, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 12); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projV(v) { v3.copy(v).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const wpos = (obj, off = [0, 0, 0]) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(...off)); };
function arrow(x0, y0, x1, y1, col, lw = 12, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const ang = Math.atan2(y1 - y0, x1 - x0), hl = lw * 2.6;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(ang) * hl * 0.6, y1 - Math.sin(ang) * hl * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - hl * Math.cos(ang - 0.45), y1 - hl * Math.sin(ang - 0.45)); ctx.lineTo(x1 - hl * Math.cos(ang + 0.45), y1 - hl * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function idCard(x, y, w, title, rows, age, hdr = PINK) {
  if (age < 0) return;
  const k = back(age / 0.35), h = 96 + rows.length * 76;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(k, k); ctx.rotate(0.02 * Math.sin(age * 2)); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(66,38,63,0.25)'; ctx.beginPath(); ctx.roundRect(8, 12, w, h, 30); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 30); ctx.fill();
  ctx.fillStyle = hdr; ctx.beginPath(); ctx.roundRect(0, 0, w, 84, [30, 30, 0, 0]); ctx.fill();
  txt(title, w / 2, 44, 40, '#fff');
  rows.forEach(([k_, v, col], i) => {
    const a = age - 0.4 - i * 0.38; if (a < 0) return;
    const s = back(a / 0.3), yy = 130 + i * 76;
    ctx.save(); ctx.translate(0, yy); ctx.scale(1, s);
    ctx.fillStyle = col || MINT; ctx.beginPath(); ctx.roundRect(24, -22, 44, 44, 12); ctx.fill();
    txt(col === RED ? '!' : '✓', 46, 2, 32, '#fff');
    txt(k_, 88, 0, 34, '#8a7090', null, 0, 'left'); txt(v, w - 26, 0, 36, col || INK, null, 0, 'right');
    ctx.restore();
  });
  ctx.restore();
}

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , find, said] = sc;
  if (!find) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('屁股档案解读', x, y, 44, '#fff', INK, 8, 'left');
  txt('S N I F F   D A T A', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`新发现: ${find}`, `狗狗吐槽: ${said}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  ctx.fillStyle = name === 'party' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 220, 48, 24); ctx.fill();
  txt(name === 'party' ? '解读完成!' : '+1 冷知识', x + 110, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.party] - 0.3, end = STARTS[IDX.copy] + 0.9;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 130 + Math.floor(r() * 9) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function nameTag(dog, s, col, age) { const [x, y] = proj(dog.headPivot, [0, 1.25, 0.2]); pill(s, x, y, 36, col, '#fff', age); }

// ------------------------------------------------------------------ 摆位工具
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
function place(obj, x, z, ry, s = 1) { obj.root.position.set(x, 0, z); obj.root.rotation.set(0, ry, 0); obj.root.scale.setScalar(s); }
// 绕圈闻屁股: n 只狗在圆上同向走, 每只的鼻子对着前一只的尾巴
function ring(list, cx, cz, R, ang, s = 1) {
  list.forEach((d, i) => { const a = ang + i * 2 * Math.PI / list.length; place(d, cx + R * Math.cos(a), cz + R * Math.sin(a), -a, s); });
}
function circleSniff(list, cx, cz, R, ang, s, gt, extra = []) {
  ring(list, cx, cz, R, ang, s);
  list.forEach((d, i) => d.update(gt + i * 0.37, { walk: 0.7, sniff: 1, yaw: list.length === 2 ? -0.38 : -0.12, pitch: 0.12, tail: 'high', wag: 2.2, ...(extra[i] || {}) }));
}

function setup(name, lt, dur, gt) {
  park.visible = true; room.visible = false; stage.visible = false; stageRim.visible = false; rays.visible = false;
  for (const d of dogs) { d.root.visible = false; d.root.position.set(0, 0, 0); d.root.rotation.set(0, 0, 0); d.root.scale.setScalar(1); }
  for (const p of people) { p.root.visible = false; p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); }
  leashes.forEach(l => l.visible = false); hearts.forEach(h => h.visible = false); glow.forEach(g => g.visible = false);
  scentPool.forEach(s => s.visible = false); scentUsed = 0;
  hemi.intensity = 1.5; hemi.color.set('#fff6f0'); sun.intensity = 2.4; camera.fov = 30;
  setSky('#6fb3f2', '#d2ebfc');
  swayers.forEach((s, i) => { s.rotation.z = 0.04 * Math.sin(gt * 1.3 + i); });
  clouds.forEach((c, i) => { c.position.x = ((-30 + i * 11 + gt * 0.6) % 66 + 66) % 66 - 33; });
  butterflies.forEach(({ b, wings }, i) => {
    b.position.set(-2.5 + i * 2.5 + 1.2 * Math.sin(gt * 0.7 + i * 2), 1.6 + 0.5 * Math.sin(gt * 1.9 + i) + i * 0.4, -1.5 - i * 0.8 + 0.8 * Math.cos(gt * 0.6 + i));
    b.rotation.y = gt * 0.7 + i; wings.forEach(([w, sx]) => { w.rotation.z = sx * 0.9 * Math.sin(gt * 16 + i); });
  });
  const lab = (c1, c2, st) => { park.visible = false; stage.visible = true; stageRim.visible = true; stage.material.color.set(st); setRays(c1, c2); };
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {   // 冷开场: 两只狗绕圈互闻, 标题砸下来
      circleSniff([mango, sesame], 0, 0.4, 0.55, 0.6 + lt * 0.9, 1, gt);
      camPos = [3.0, 2.2, 10.8]; camTgt = [0, 2.1, 0.4];
      L(() => { const [x, y] = proj(mango.noseG); pop('嗅嗅', x, y - 60, 46, GOLD, lt - 0.9, -0.2); });
      L(() => { const [x, y] = proj(sesame.noseG); pop('嗅嗅嗅', x, y - 60, 46, SKY, lt - 1.5, 0.2); });
      break;
    }
    case 'meet': {    // 大远景: 两位主人从两边牵狗走来
      const k = smooth(lt / 2.5), walking = lt < 2.4 ? 1 : 0;
      const ax = lerp(-5.8, -2.0, k), dx = lerp(-4.8, -1.0, k);
      place(girlA, ax, 0.0, 1.1); place(girlB, -ax, 0.0, -1.1);
      place(mango, dx, 1.0, Math.PI / 2, 0.8); place(sesame, -dx, 1.0, -Math.PI / 2, 0.8);
      girlA.update(gt, { walk: walking, leash: 0, wave: lt > 2.6, headYaw: -0.3 }); girlB.update(gt + 1.3, { walk: walking, leash: 1, headYaw: 0.3, wave: false });
      if (lt > 2.6) girlB.update(gt + 1.3, { wave: true, headYaw: 0.3 });
      mango.update(gt, { walk: walking, tail: 'high', wag: 2, pant: true, sniff: lt > 2.4 ? 1 : 0, pitch: 0.08 });
      sesame.update(gt + 0.7, { walk: walking, tail: 'up', wag: 1, sniff: lt > 2.4 ? 1 : 0, pitch: 0.08 });
      setLeash(leashes[0], girlA.handPos(0), wpos(mango.collar, [0, 0, 0.2]), 0.25); setLeash(leashes[1], girlB.handPos(1), wpos(sesame.collar, [0, 0, 0.2]), 0.25);
      camPos = [0, 4.2, 17]; camTgt = [0, 1.7, 0.3]; camera.fov = 30;
      L(() => nameTag(mango, '芒果', GOLD, lt - 0.5));
      L(() => nameTag(sesame, '芝麻', '#7d7c8c', lt - 0.8));
      L(() => { const [x, y] = proj(mango.headPivot, [0, 1.0, 0]); pop('汪!', x - 90, y - 90, 54, GOLD, lt - 1.5, -0.2); });
      L(() => { const [x, y] = proj(girlA.headG, [0, 1.2, 0]); pop('好巧呀~', x, y, 46, PINK, lt - 2.6); });
      break;
    }
    case 'human': {   // 中景: 人类握手
      place(girlA, -0.62, 0.2, 1.05); place(girlB, 0.62, 0.2, -1.05);
      girlA.update(gt, { shake: 0, headYaw: 0.1, look: 0.8 }); girlB.update(gt + 1.3, { shake: 1, headYaw: -0.1, look: -0.8 });
      place(mango, -0.8, 0.9, 0.9, 0.75); place(sesame, 0.8, 0.9, -0.9, 0.75);
      mango.update(gt, { pitch: -0.35, tail: 'up', wag: 1.5, look: 0.6 }); sesame.update(gt + 0.7, { pitch: -0.35, tail: 'up', wag: 1, look: -0.6 });
      setLeash(leashes[0], girlA.handPos(1), wpos(mango.collar, [0, 0, 0.2]), 0.5); setLeash(leashes[1], girlB.handPos(0), wpos(sesame.collar, [0, 0, 0.2]), 0.5);
      camPos = [0.3, 2.7, 7.8]; camTgt = [0, 2.3, 0.3];
      L(() => pill('人类版：握手 + 你好', 540, 330, 44, 'rgba(66,38,63,0.8)', '#fff', lt - 0.4));
      L(() => { const [x, y] = proj(girlA.headG, [0, 1.15, 0]); pop('你好呀', x - 40, y, 48, PINK, lt - 0.9, -0.1); });
      L(() => { const [x, y] = proj(girlB.headG, [0, 1.15, 0]); pop('幸会幸会', x + 40, y, 48, LAV, lt - 1.5, 0.1); });
      break;
    }
    case 'dog': {     // 镜头急摇到脚下: 狗直接绕圈闻屁股 → 反打主人震惊 (变焦推轨)
      place(girlA, -0.72, 0.0, 0.85); place(girlB, 0.72, 0.0, -0.85);
      const reaction = lt > 2.2;
      girlA.update(gt, { shock: lt > 1.0, headPitch: reaction ? 0.0 : 0.35, headYaw: 0.25, cover: reaction }); girlB.update(gt + 1.3, { shock: lt > 1.0, headPitch: reaction ? 0.0 : 0.35, headYaw: -0.25, cover: reaction });
      circleSniff([mango, sesame], 0, 1.3, 0.5, 0.3 + lt * 1.1, 0.8, gt);
      setLeash(leashes[0], girlA.handPos(1), wpos(mango.collar, [0, 0, 0.2]), 0.2); setLeash(leashes[1], girlB.handPos(0), wpos(sesame.collar, [0, 0, 0.2]), 0.2);
      if (!reaction) {
        const k = smooth(lt / 0.35);
        camPos = [lerp(0.3, 1.6, k), lerp(2.7, 2.0, k), lerp(7.8, 7.4, k)]; camTgt = [0, lerp(2.3, 1.0, k), lerp(0.3, 1.3, k)]; camera.fov = 36;
      } else {
        const k = smooth((lt - 2.2) / 1.3), fov = lerp(30, 52, k);
        const d = 1.65 / Math.tan(fov * Math.PI / 360);
        camPos = [0, 2.75, 0.1 + d]; camTgt = [0, 2.72, 0.1]; camera.fov = fov;
      }
      L(() => { if (!reaction) pop('直接闻屁股？！', 540, 520, 92, RED, lt - 0.7, -0.05); });
      L(() => { if (reaction) pop('喂！！', 540, 470, 130, RED, lt - 2.3, 0.08); });
      break;
    }
    case 'nose': {    // 实验室: 鼻子大特写 → 拉远; 气味粒子吸进鼻子
      lab('#b9a1ee', '#dccff8', '#c7b2f0');
      place(mango, 0, 0, 0.25); mango.update(gt, { sniff: 1, pitch: -0.05, tail: 'high', wag: 1.5, look: 0.3, tongue: false });
      const N = wpos(mango.noseG);
      for (let j = 0; j < 3; j++) scent(N.clone().add(new THREE.Vector3(-1.4 + j * 1.4, -0.4 + j * 0.3, 1.6)), N, gt + j, ['#ffd34d', '#ff8fb8', '#8fe0ff'][j], 12, 0.25, 0.8, 0.2, 0.08, j + 3);
      const k = smooth((lt - 0.4) / 1.6);
      camPos = [lerp(0.55, 1.8, k), lerp(1.45, 2.4, k), lerp(2.9, 9.4, k)]; camTgt = [lerp(N.x, 0, k), lerp(N.y, 1.25, k), lerp(N.z, 0.3, k)];
      L(() => {   // 柱状对比
        const a = smooth((lt - 1.2) / 1.4), y = 1250;
        if (lt < 1.0) return;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(60, y - 70, 960, 210, 30); ctx.fill();
        txt('狗', 110, y - 8, 44, GOLD); txt('人', 110, y + 78, 44, SKY);
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.roundRect(160, y - 36, Math.max(10, 800 * a), 56, 16); ctx.fill();
        ctx.fillStyle = SKY; ctx.beginPath(); ctx.roundRect(160, y + 52, Math.max(10, 800 * a * 5 / 300), 56, 16); ctx.fill();
        if (a > 0.3) { txt('约 3 亿', 160 + 800 * a - 20, y - 8, 40, '#fff', null, 0, 'right'); txt('约 500 万', 200 + 14, y + 80, 40, SKY, null, 0, 'left'); }
      });
      L(() => pop('嗅嗅嗅', 760, 520, 64, GOLD, lt - 0.3, 0.15));
      L(() => pop('（人类：我不配）', 640, 950, 44, LAV, lt - 3.0));
      break;
    }
    case 'slits': {   // 鼻子正面特写: 吸 / 呼 两条路线
      lab('#a9c4f2', '#d8e6fb', '#b8cdf2');
      place(mango, 0, 0, 0); mango.update(gt, { sniff: 1, pitch: 0, yaw: -0.1, tail: 'high', wag: 1.5, tongue: false });
      const N = wpos(mango.noseG);
      scent(N.clone().add(new THREE.Vector3(0, -0.5, 1.2)), N, gt, '#ffd34d', 14, 0.1, 1.2, 0.12, 0.06, 5);
      camPos = [N.x * 0.7, N.y + 0.3, N.z + 2.3]; camTgt = [N.x, N.y - 0.08, N.z];
      L(() => {
        const ph = (lt * 1.8) % 1, inh = ph < 0.5;
        for (const sx of [-1, 1]) {
          const [nx, ny] = proj(mango.noseG, [sx * 0.07, 0, 0.08]);
          const [sxp, syp] = proj(mango.noseG, [sx * 0.15, -0.02, 0.05]);
          const off = (ph % 0.5) * 2;
          arrow(nx + sx * 30, ny + 330 - 60 * off, nx, ny + 40, '#3fcf8e', 16, inh ? 1 : 0.3);
          arrow(sxp, syp, sxp + sx * (180 + 60 * off), syp + 90 + 40 * off, '#5aa8ff', 16, inh ? 0.3 : 1);
        }
        pill('吸：进鼻孔', 540, 1270, 42, MINT, '#fff', lt - 0.5);
        pill('呼：从两侧小缝出去', 540, 1360, 42, SKY, '#fff', lt - 1.1);
      });
      L(() => pop(((lt * 1.8) % 1) < 0.5 ? '吸~' : '呼~', 820, 520, 70, ((lt * 1.8) % 1) < 0.5 ? MINT : SKY, lt - 0.4));
      break;
    }
    case 'gland': {   // 屁股特写 (已打码) + 一对肛门腺 + 芝麻回头
      lab('#f2a9c4', '#fbd6e3', '#f4b7cc');
      place(sesame, 0, 0, Math.PI - 0.45);
      const turn = smooth((lt - 2.3) / 0.4);
      sesame.update(gt, { tail: 'high', wag: 2.5, yaw: -1.05 * turn, eyes: turn > 0.5 ? 'half' : 'normal', mouth: turn > 0.5 ? 'flat' : 'smile', tongue: turn < 0.5 });
      const G = [-1, 1].map(sx => wpos(sesame.bodyPivot, [sx * 0.13, 0.76, -0.75]));
      glow.slice(0, 2).forEach((g, i) => { g.visible = lt > 0.8; g.position.copy(G[i]); g.scale.setScalar(0.35 + 0.08 * Math.sin(gt * 8 + i)); g.material.color.set('#ffd34d'); });
      G.forEach((p, i) => scent(p, p.clone().add(new THREE.Vector3(i ? 0.9 : -0.9, 1.6, 0.6)), gt + i, i ? '#ff8fb8' : '#c59bff', 12, 0.3, 0.6, 0.2, 0.1, 7 + i));
      const R = wpos(sesame.bodyPivot, [0, 0.86, -0.74]);
      camPos = [R.x + 1.7, R.y + 1.0, R.z + 5.8]; camTgt = [R.x + 0.25, R.y + 0.55, R.z];
      L(() => {   // 爱心贴纸打码
        const [x, y] = projV(R), s = 1 + 0.06 * Math.sin(gt * 6);
        ctx.save(); ctx.translate(x, y + 10); ctx.scale(s, s); ctx.rotate(-0.12);
        ctx.fillStyle = '#ff6f9e'; ctx.beginPath(); ctx.moveTo(0, 60); ctx.bezierCurveTo(-110, -10, -50, -90, 0, -34); ctx.bezierCurveTo(50, -90, 110, -10, 0, 60); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
        txt('已打码', 0, -6, 32, '#fff'); ctx.restore();
      });
      L(() => {
        if (lt < 0.9) return;
        G.forEach((p, i) => { const [x, y] = projV(p), tx = i ? 860 : 220, ty = 1180;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty - 40); ctx.stroke(); ctx.setLineDash([]);
          pill('肛门腺', tx, ty, 42, i ? PINK : LAV, '#fff', lt - 1.0 - i * 0.2); });
      });
      L(() => pill('左右各一个，约在 4 点和 8 点方向', 540, 1300, 36, 'rgba(66,38,63,0.8)', '#fff', lt - 1.6));
      L(() => { const [x, y] = proj(sesame.headPivot, [0, 1.15, 0.3]); pop('看啥看', x, y, 66, '#5d5c6c', lt - 2.6, 0.1); });
      break;
    }
    case 'card': {    // 公园: 绕圈闻 + 弹出气味名片
      circleSniff([mango, sesame], 0, 0.7, 0.55, 2.0 + lt * 0.8, 1, gt, [{}, { tail: 'up', wag: 1 }]);
      camPos = [3.2, 3.9, 10.8]; camTgt = [0.3, 2.45, 0.7];
      L(() => idCard(560, 270, 470, '芝麻 · 气味名片', [['性别', '男孩'], ['发情期', '没有'], ['心情', '有点紧张'], ['身体', '挺健康'], ['颜值', '很帅（自评）', PINK]], lt - 0.3));
      L(() => { const [x, y] = proj(mango.noseG); pop('读取中…', x - 40, y - 120, 46, GOLD, lt - 0.2); });
      break;
    }
    case 'vomero': {  // 侧面剖析: 鼻子 → 犁鼻器 → 大脑
      lab('#9fdcc4', '#d5f3e7', '#b4e6d2');
      place(mango, -0.3, 0, Math.PI / 2 - 0.35);
      mango.update(gt, { sniff: 0.6, mouth: (lt % 1.2) < 0.6 ? 'open' : 'smile', tongue: false, tail: 'up', wag: 1, look: 0.6 });
      const N = wpos(mango.noseG), V = wpos(mango.headPivot, [0, 0.0, 0.7]), B = wpos(mango.headPivot, [0, 0.5, -0.05]);
      glow[0].visible = lt > 0.7; glow[0].position.copy(V); glow[0].scale.setScalar(0.5 + 0.1 * Math.sin(gt * 8)); glow[0].material.color.set('#3fd6a0');
      glow[1].visible = lt > 1.8; glow[1].position.copy(B); glow[1].scale.setScalar(0.7 + 0.15 * Math.sin(gt * 6)); glow[1].material.color.set('#ffd34d');
      scent(N.clone().add(new THREE.Vector3(1.6, 0.2, 0.5)), N, gt, '#c59bff', 14, 0.2, 0.8, 0.2, 0.08, 11);
      camPos = [0.7, 2.0, 7.6]; camTgt = [0.4, 1.45, 0.1];
      L(() => {
        const [nx, ny] = projV(N), [vx, vy] = projV(V), [bx, by] = projV(B);
        const a1 = smooth((lt - 0.6) / 0.5), a2 = smooth((lt - 1.6) / 0.5);
        if (a1 > 0) arrow(nx, ny, lerp(nx, vx, a1), lerp(ny, vy, a1), '#2fbf8a', 12);
        if (a2 > 0) arrow(vx, vy, lerp(vx, bx, a2), lerp(vy, by, a2), GOLD, 12);
        pill('犁鼻器（藏在上颚）', vx, vy + 150, 40, MINT, '#fff', lt - 0.9);
        pop('大脑：收到！', Math.max(bx + 60, 560), by - 150, 52, GOLD, lt - 2.1);
      });
      break;
    }
    case 'tail': {    // 两个镜头: 芒果尾巴翘高狂摇 → 急摇到芝麻夹尾巴 → 放松
      place(mango, -1.4, 0.5, -2.45, 0.9); place(sesame, 1.4, 0.5, 2.45, 0.9);
      mango.update(gt, { tail: 'high', wag: 3, hop: 0.4, eyes: 'happy', yaw: 0.9 });
      const relax = lt > 2.9;
      sesame.update(gt, { tail: relax ? 'up' : 'tuck', wag: relax ? 1.5 : 0, ears: relax ? 0 : 1, eyes: relax ? 'normal' : 'shock', brow: relax ? 0 : 1, mouth: relax ? 'smile' : 'flat', tongue: relax, yaw: -0.9, look: -0.5 });
      const k = smooth((lt - 1.75) / 0.3);
      camPos = [lerp(-1.0, 1.0, k), 1.8, 6.6]; camTgt = [lerp(-1.4, 1.4, k), 1.15, 0.5]; camera.fov = 36;
      L(() => { if (lt < 1.75) pill('尾巴翘高 = 自信，随便闻', 540, 380, 44, MINT, '#fff', lt - 0.3); });
      L(() => { if (lt >= 1.75) pill('尾巴夹紧 = 害羞，先别闻我', 540, 380, 44, SKY, '#fff', lt - 2.0); });
      L(() => { if (lt >= 1.75 && !relax) pop('社恐……', 760, 560, 64, SKY, lt - 2.2, 0.1); });
      L(() => { if (relax) pop('好啦…给你闻', 700, 560, 64, PINK, lt - 3.0, -0.08); });
      break;
    }
    case 'polite': {  // 西部对决式正面瞪眼 → 错身绕到侧面
      const k = smooth((lt - 1.7) / 0.7), ang = -Math.PI / 2 + Math.max(0, lt - 2.4) * 0.9;
      const s = 0.9;
      const fa = [[-1.5, 0.6, Math.PI / 2], [1.5, 0.6, -Math.PI / 2]];
      const pr = [[0.5 * Math.cos(ang), 0.6 + 0.5 * Math.sin(ang), -ang], [0.5 * Math.cos(ang + Math.PI), 0.6 + 0.5 * Math.sin(ang + Math.PI), -ang - Math.PI]];
      [mango, sesame].forEach((d, i) => place(d, lerp(fa[i][0], pr[i][0], k), lerp(fa[i][1], pr[i][1], k), lerp(fa[i][2], pr[i][2], k), s));
      const stare = lt < 1.7;
      mango.update(gt, stare ? { eyes: 'half', brow: -1, mouth: 'flat', tongue: false, tail: 'up', wag: 0, yaw: -0.65, look: 1 } : { walk: 0.7, sniff: 1, yaw: -0.38 * k, tail: 'high', wag: 2 });
      sesame.update(gt + 0.5, stare ? { eyes: 'half', brow: -1, mouth: 'flat', tongue: false, tail: 'up', wag: 0, yaw: 0.65, look: -1 } : { walk: 0.7, sniff: 1, yaw: -0.38 * k, tail: 'up', wag: 1.5 });
      camPos = stare ? [0.0, 1.5, 6.2] : [1.6, 2.6, 6.6]; camTgt = stare ? [0, 1.55, 0.6] : [0, 1.3, 0.6]; camera.fov = stare ? 46 : 36;
      L(() => {
        if (!stare) return;
        const [ax, ay] = proj(mango.headPivot, [0, 0.4, 0.75]), [bx, by] = proj(sesame.headPivot, [0, 0.4, 0.75]);
        ctx.strokeStyle = (gt * 8 % 1) < 0.5 ? '#ffe14a' : '#ff3d6e'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
        ctx.beginPath(); const n = 7; for (let i = 0; i <= n; i++) { const u = i / n; ctx.lineTo(lerp(ax, bx, u), lerp(ay, by, u) + (i % 2 ? -1 : 1) * 30 * (i > 0 && i < n)); } ctx.stroke();
        pill('正面瞪眼 = 挑衅 ✕', 540, 330, 46, RED, '#fff', lt - 0.4);
      });
      L(() => { if (!stare) pill('侧面绕圈 = 礼貌 ✓', 540, 330, 46, MINT, '#fff', lt - 2.0); });
      break;
    }
    case 'party': {   // 高潮: 六只狗排成一圈, 屁股连连看
      circleSniff(dogs, 0, 0.3, 1.85, lt * 0.75, 0.8, gt);
      place(girlA, -0.62, 0.3, 0.4 + lt * 0.5); place(girlB, 0.62, 0.3, -0.4 + lt * 0.5);
      girlA.update(gt, { cheer: true, laugh: true }); girlB.update(gt + 1, { cheer: true, laugh: true });
      const a = 0.3 + lt * 0.5;
      camPos = [11.5 * Math.sin(a), lerp(9.0, 6.8, lt / dur), 11.5 * Math.cos(a) + 0.3]; camTgt = [0, 0.7, 0.3]; camera.fov = 40;
      L(() => pop('屁股连连看！', 540, 470, 110, RED, lt - 0.5, -0.06));
      break;
    }
    case 'copy': {    // 人类想模仿 → 盖章“请勿模仿” → 还是握手
      const turn = smooth((lt - 0.9) / 0.5) - smooth((lt - 2.1) / 0.4);
      place(girlA, -0.72, 0.2, lerp(1.05, -1.45, turn)); place(girlB, 0.72, 0.2, lerp(-1.05, 1.45, turn));
      const shake = lt > 2.5;
      girlA.update(gt, { awk: lt < 2.5, sweat: lt > 0.3 && lt < 2.5, laugh: shake, shake: shake ? 0 : undefined, headYaw: 0.2 });
      girlB.update(gt + 1, { awk: lt < 2.5, laugh: shake, shake: shake ? 1 : undefined, headYaw: -0.2 });
      camPos = [0.2, 2.5, 7.8]; camTgt = [0, 2.0, 0.2];
      L(() => { if (lt < 1.6) { const [x, y] = proj(girlA.headG, [0, 1.15, 0]); pop('要不……我们也？', x + 60, y, 46, PINK, lt - 0.2); } });
      L(() => {   // 红色印章
        if (lt < 1.4 || lt > 2.6) return;
        const a = lt - 1.4, s = lerp(2.6, 1, smooth(a / 0.18)), sh = a < 0.3 ? 8 * Math.sin(a * 90) : 0;
        ctx.save(); ctx.translate(540 + sh, 820); ctx.rotate(-0.16); ctx.scale(s, s); ctx.globalAlpha = clamp(a / 0.1);
        ctx.strokeStyle = '#e8283f'; ctx.lineWidth = 14; ctx.beginPath(); ctx.roundRect(-330, -90, 660, 180, 26); ctx.stroke();
        txt('人类请勿模仿', 0, 6, 96, '#e8283f'); ctx.restore();
      });
      L(() => { if (shake) { const [x, y] = proj(girlB.headG, [0, 1.15, 0]); pop('还是握手吧！', x - 60, y, 50, MINT, lt - 2.6); } });
      break;
    }
    case 'why': {     // 总结: 紫色台子 + 四条要点
      lab('#a98ae0', '#d8c6f6', '#c7b2f0');
      place(mango, -0.85, 0.2, 0.3, 0.75); place(sesame, 0.85, 0.2, -0.3, 0.75);
      mango.update(gt, { dropY: drop(lt), tail: 'high', wag: 2, yaw: 0.3 * Math.sin(lt * 1.6), tilt: 0.15 * Math.sin(lt * 2) });
      sesame.update(gt + 0.5, { dropY: drop(lt - 0.2), tail: 'high', wag: 2, yaw: -0.3 * Math.sin(lt * 1.4), tilt: -0.15 * Math.sin(lt * 2.2) });
      ['鼻子：超强气味雷达', '肛门腺：独一无二的气味名片', '闻屁股：狗界的握手 + 加好友', '侧面绕圈：不挑衅，很礼貌']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 112, 40, '#ffffff', INK, lt - 0.3 - i * 0.65)));
      camPos = [0, 1.9, 10.5]; camTgt = [0, 1.55, 0];
      break;
    }
    case 'home': {    // 温暖反转: 主人回家, 芒果闻出“今天的朋友圈”
      park.visible = false; room.visible = true; setSky('#8fc6f5', '#d9ecfb'); hemi.color.set('#ffe9dc');
      place(girlA, 0.9, -0.6, -0.35);
      const love = lt > 3.0;
      girlA.update(gt, { awk: lt > 2.0 && !love, sweat: lt > 2.0 && !love, reach: love, laugh: love, headPitch: 0.25, headYaw: -0.4 });
      place(mango, -0.55, 0.15, 1.05, 0.85);
      const jealous = lt > 2.0 && !love;
      mango.update(gt, love ? { hop: 1, eyes: 'heart', tail: 'high', wag: 3, pant: true, pitch: -0.3, yaw: 0.4 }
        : { sniff: 1, pitch: 0.2, tail: 'up', wag: 1, eyes: jealous ? 'half' : 'normal', brow: jealous ? -1 : 0, mouth: jealous ? 'flat' : 'smile', tongue: !jealous, yaw: jealous ? -0.5 : 0 });
      if (love) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3) * 0.5 + i / 14) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.2, 0.2 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.5, 2.1, 7.4]; camTgt = [0.25, 1.55, -0.1];
      L(() => idCard(70, 250, 500, '今日气味报告', [['去了', '公园'], ['心情', '很开心'], ['摸过', '别的狗！！', RED]], lt - 0.3, GOLD));
      L(() => { if (jealous) { const [x, y] = proj(mango.headPivot, [0, 1.2, 0]); pop('芝麻是谁？！', x + 40, y, 60, RED, lt - 2.1, -0.08); } });
      L(() => { if (love) { const [x, y] = proj(girlA.headG, [0, 1.2, 0]); pop('最爱你啦~', x - 60, Math.max(y, 330), 54, PINK, lt - 3.1); } });
      break;
    }
    case 'end': {
      lab('#f6b3cb', '#f7e2c4', '#f4a7bf');
      place(mango, -0.75, 0, 0.3, 0.7); place(sesame, 0.75, 0, -0.3, 0.7);
      mango.update(gt, { hop: 0.6, eyes: 'happy', tail: 'high', wag: 3, yaw: 0.35 * Math.sin(lt * 2) });
      sesame.update(gt + 0.4, { hop: 0.6, eyes: 'happy', tail: 'high', wag: 3, yaw: -0.35 * Math.sin(lt * 2.2) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.4 + u * 4, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.5, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { party: 0.03 };
const SMEAR = { dog: [0, 1], tail: [1, 0] };   // 甩镜头运动模糊方向
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'copy' && lt > 1.4 && lt < 1.7 ? 0.05 : 0) + (name === 'dog' && lt > 2.2 && lt < 2.5 ? 0.03 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.12 * Math.min(1, dir.length() / 6);
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; rays.material.uniforms.uT.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 甩镜头: 运动模糊拖影
  let smear = 0, sd = SMEAR[name];
  if (name === 'dog') smear = lt < 0.35 ? Math.sin(Math.PI * lt / 0.35) : (lt > 2.2 && lt < 2.35 ? 1 - (lt - 2.2) / 0.15 : 0);
  if (name === 'tail') smear = Math.max(0, 1 - Math.abs(lt - 1.9) / 0.18);
  if (smear > 0.02) { ctx.globalAlpha = 0.22; for (let k = 1; k <= 5; k++) ctx.drawImage(renderer.domElement, sd[0] * k * 34 * smear, sd[1] * k * 34 * smear); ctx.globalAlpha = 1; }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a); ctx.rotate(-0.02 + 0.015 * Math.sin(lt * 3));
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('狗狗见面', 0, -60, 76, INK); txt('为什么要闻屁股？', 0, 50, 84, '#ee7a3c'); ctx.restore();
    if (lt > 0.6) txt('看完你就懂了', 540, 750, Math.max(4, 60 * back((lt - 0.6) / 0.35)), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('下次狗狗闻屁股，别拦着', 540, 520, 64, '#ffffff', '#c23f74', 12);
    txt('它在认真交朋友', 540, 630, 72, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家狗狗也这样吗？', 540, 760, 54, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 850, 54, '#a2285e', '#ffffff', 10);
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
