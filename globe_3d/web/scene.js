// 《假如全世界的猫咪都在唱圣诞歌 · 水晶球版》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 一整座猫咪小城住在书桌上的水晶球里 (globeRoot 缩小到 G 倍); 小城里的镜头用“小城坐标”写, 再换算成世界坐标.
// 楼面 = 乐谱: 每扇亮灯的窗是一个音符 (住几楼唱多高), 小星星从窗跳到窗, 落到哪只猫哪只猫就唱.
// 用户要求: 画面清晰 (无景深, bloom 很轻), 不要弹幕, 不要左侧计数器.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makeSharedFaces, COATS, makeHat, drawFace } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫喵');
const TL = await (await fetch('/timeline.json')).json();
const SCN = TL.scenes, NOTES = TL.notes;
const S = Object.fromEntries(SCN.map(s => [s.name, s]));
const SONG = ['one', 'high', 'street', 'market', 'push', 'final'];
const SONG_NOTES = NOTES.filter(n => SONG.includes(n.s));
const CAP = {
  hook: ['三只小奶猫挤在一扇窗里\n最小的那只，够不着高音', "Three tiny kittens share one window. The smallest can't reach the high note."],
  sleep: ['这扇窗的猫，上班睡着了\n星星只好敲它一下', "This window's cat fell asleep on the job. The star has to bonk it awake."],
  chase: ['破音的那只恼羞成怒\n一爪子把星星拍飞了', 'The cat who cracked swats the star away… and the plaza pounces on it.'],
  push: ['还有一只负责打击乐\n每两拍推下去一个礼物', 'One cat is on percussion: a gift off the table every two beats.'],
  paw: ['家里的猫也想进去唱\n拍了半天玻璃', 'The house cat wants to join the choir. It keeps pawing at the glass.'],
  reply: ['她也回了一声“喵”\n猫：你会说猫语？！', 'She meows back. Cat: You speak cat?!'],
  one: ['这栋楼就是一张乐谱\n每扇亮灯的窗，住着一个音符', 'This building is a music score. Every lit window is a note, with a cat inside.'],
  high: ['顶楼的猫唱高音\n低楼的猫唱低音', 'Top-floor cats sing high. Lower-floor cats sing low.'],
  street: ['一栋楼唱一小节\n整条街连成一首歌', 'One building per bar. The whole street becomes one song.'],
  market: ['全城的窗户都亮了\n整座城都在唱', 'Every window in town lights up. The whole city is singing.'],
  final: ['最后一个音\n全城一起拖长', 'The last note. The whole town holds it together.'],
  reveal: ['原来，这是一颗会唱歌的水晶球\n发条转完，歌就停了', "It was a musical snow globe all along. When the spring winds down, the song stops."],
  why: ['其实成年猫之间很少喵喵叫\n“喵”多半是说给人听的', 'Adult cats rarely meow at each other. Meows are mostly meant for people.'],
  back: ['可你家的猫不用上发条\n它的“喵”，是专门唱给你的', "But your cat needs no wind-up key. Its meow is sung just for you."],
};
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8404f';

// ------------------------------------------------------------------ 节奏
function noteState(n, t) {   // 一个音符此刻的张嘴程度
  if (!n || t < n.t || t >= n.t + n.d) return 0;
  const a = t - n.t, rel = Math.max(0.05, Math.min(0.12, n.d * 0.2));
  return smooth(a / 0.05) * (0.78 + 0.22 * Math.exp(-a * 4)) * clamp((n.d - a) / rel);
}
function singAt(t, filter = () => true) {
  for (const n of NOTES) if (filter(n) && t >= n.t && t < n.t + n.d) return { v: noteState(n, t), n, a: t - n.t };
  return { v: 0, n: null, a: 0 };
}
const beatOf = (sc, gt) => sc.bpm ? (gt - sc.start) * sc.bpm / 60 : 0;
const bobOf = b => b > 0 ? 0.09 * Math.pow(1 - (b % 1), 3) : 0;

// ------------------------------------------------------------------ renderer (清晰: 无景深, bloom 很轻)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; scene.add(sun, sun.target);
function setSun(center, dir, half, dist) {
  sun.target.position.copy(center); sun.position.copy(center).addScaledVector(dir, dist);
  const c = sun.shadow.camera; c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = dist * 0.05; c.far = dist * 2.5; c.updateProjectionMatrix();
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = half * 0.004;
}
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 小道具
const BULB_COLS = ['#ff5a6e', '#ffd34d', '#6fd0ff', '#9cff8a', '#ff9de0'];
const bulbMats = BULB_COLS.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 1 }));
function makeTree() {
  const g = new THREE.Group();
  const trunk = box(0.4, 0.6, 0.4, '#a06a45', 0.05); trunk.position.y = 0.3; g.add(trunk);
  const leaf = std('#3fae6a'), leaf2 = std('#4cc27a');
  [[1.35, 1.3, 0.95], [1.05, 1.15, 1.75], [0.72, 1.0, 2.45]].forEach(([r, h, y], i) => {
    const c = mesh(new THREE.ConeGeometry(r, h, 8, 1), i % 2 ? leaf2 : leaf); c.position.y = y; c.rotation.y = i * 0.4; g.add(c);
  });
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 1.2 });
  const star = new THREE.Group(); star.position.y = 3.1; g.add(star);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.ConeGeometry(0.12, 0.34, 4), starMat); p.position.set(Math.sin(i * 1.2566) * 0.16, Math.cos(i * 1.2566) * 0.16, 0); p.rotation.z = -i * 1.2566; star.add(p); }
  star.add(mesh(new THREE.SphereGeometry(0.13, 12, 8), starMat));
  const r = rng(4), bulbs = [];
  for (let i = 0; i < 34; i++) {
    const u = i / 34, y = 0.55 + u * 2.3, rad = lerp(1.25, 0.32, u) + 0.04, a = u * Math.PI * 7;
    const b = mesh(new THREE.SphereGeometry(0.065, 8, 6), bulbMats[i % 5], false, false); b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b); bulbs.push(b);
  }
  for (let i = 0; i < 12; i++) {
    const u = r(), y = 0.6 + u * 2.0, rad = lerp(1.2, 0.4, u) - 0.05, a = r() * 7;
    const b = mesh(new THREE.SphereGeometry(0.13, 14, 10), std(['#e8404f', '#f6c445', '#7fb6ec', '#f48fb8'][i % 4], { roughness: 0.3, metalness: 0.2 }));
    b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b);
  }
  return { g, star, bulbs };
}
function blinkBulbs(bulbs, beat) {
  const k = Math.floor(beat * 2);
  bulbs.forEach((b, i) => { b.scale.setScalar((i + k) % 3 === 0 ? 1.35 : 0.9); });
  bulbMats.forEach((m, i) => { m.emissiveIntensity = 0.5 + 1.1 * Math.pow(1 - (beat % 1), 2) * ((i + Math.floor(beat)) % 2 ? 1 : 0.4); });
}
function makeGift(w, h, d, col, rib) {
  const g = new THREE.Group();
  const b = box(w, h, d, col, 0.04); b.position.y = h / 2; g.add(b);
  const r1 = box(w + 0.02, h + 0.02, 0.1, rib, 0.02); r1.position.y = h / 2; g.add(r1);
  const r2 = box(0.1, h + 0.02, d + 0.02, rib, 0.02); r2.position.y = h / 2; g.add(r2);
  return g;
}

// ================================================================== 卧室 (世界坐标, 真实大小)
const room = new THREE.Group(); scene.add(room);
const roomTree = makeTree();
const DESK_Y = 1.45;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.7, 4.5, 2.6); room.add(sw); }
  const snowCity = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6e5fc0'); gr.addColorStop(1, '#f2b6d6'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(r() * w, r() * h * 0.5, 3, 3); }
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = '#ffffff'; g.fillRect(x - 2, h - bh - 8, 46, 12);
      g.fillStyle = 'rgba(255,236,160,0.95)'; for (let wy = h - bh + 18; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: snowCity })); glass.position.set(1.6, 3.4, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.6, 4.4], [2.9, 0.16, 1.6, 2.4], [0.16, 2.1, 0.2, 3.4], [0.16, 2.1, 3.0, 3.4], [0.1, 1.9, 1.6, 3.4]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const wreath = mesh(new THREE.TorusGeometry(0.42, 0.13, 10, 24), std('#3fae6a')); wreath.position.set(-1.2, 3.5, -3.3); room.add(wreath);
  for (let i = 0; i < 22; i++) { const x = -3.4 + i * 0.32, y = 4.8 - 0.25 * Math.sin((i / 21) * Math.PI); const b = mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMats[i % 5], false, false); b.position.set(x, y, -3.3); room.add(b); roomTree.bulbs.push(b); }
  roomTree.g.position.set(-2.6, 0, -2.4); room.add(roomTree.g);
  [[0.7, 0.5, 0.6, '#7fb6ec', '#ffffff', -1.6, -1.8], [0.5, 0.4, 0.5, '#f6c445', '#e8404f', -1.3, -1.1]]
    .forEach(([w, h, d, c, rb, x, z]) => { const gg = makeGift(w, h, d, c, rb); gg.position.set(x, 0, z); gg.rotation.y = x * 0.4; room.add(gg); });
  // 书桌
  const wood = std('#f3e2c8'), woodDk = std('#e2c9a6');
  const top = box(3.0, 0.12, 1.3, wood, 0.04); top.position.set(0, DESK_Y - 0.06, -0.6); room.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(0.12, DESK_Y - 0.12, 0.12, woodDk, 0.03); l.position.set(sx * 1.38, (DESK_Y - 0.12) / 2, -0.6 + sz * 0.55); room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0, 0.015, 0.8); room.add(rug);
}

// ================================================================== 水晶球 + 小城 (小城坐标: 地面 y=0, 中心是圣诞树)
const R_RING = 24, GLOBE_R = 30, GLOBE_CY = 10, G = 0.022;
const GLOBE_POS = new THREE.Vector3(-0.25, DESK_Y + 0.42, -0.55);   // 小城地面在世界里的位置
const globeRoot = new THREE.Group(); globeRoot.position.copy(GLOBE_POS); globeRoot.scale.setScalar(G); scene.add(globeRoot);
const town = new THREE.Group(); globeRoot.add(town);
const GLOBE_C = GLOBE_POS.clone().add(new THREE.Vector3(0, GLOBE_CY * G, 0));     // 玻璃球心 (世界)
const toWorld = (v) => v.clone().multiplyScalar(G).add(GLOBE_POS);
// 底座 (木头 + 金边 + 发条钥匙)
const base = new THREE.Group(); base.position.set(GLOBE_POS.x, DESK_Y, GLOBE_POS.z); scene.add(base);
const keyG = new THREE.Group();
{
  const rb = Math.sqrt(GLOBE_R ** 2 - GLOBE_CY ** 2) * G + 0.05;
  const b1 = mesh(new THREE.CylinderGeometry(rb + 0.06, rb + 0.14, 0.3, 48), std('#b97a56')); b1.position.y = 0.15; base.add(b1);
  const b2 = mesh(new THREE.CylinderGeometry(rb + 0.02, rb + 0.06, 0.1, 48), std('#f2c14e', { metalness: 0.5, roughness: 0.35 })); b2.position.y = 0.33; base.add(b2);
  const plate = box(0.34, 0.1, 0.02, std('#f2c14e', { metalness: 0.5, roughness: 0.35 }), 0.02); plate.position.set(0, 0.16, rb + 0.12); base.add(plate);
  keyG.position.set(rb + 0.14, 0.16, 0); base.add(keyG);
  const stem = box(0.14, 0.04, 0.04, '#f2c14e', 0.01); stem.position.x = 0.07; keyG.add(stem);
  for (const sz of [-1, 1]) { const w_ = box(0.03, 0.12, 0.08, '#f2c14e', 0.02); w_.position.set(0.15, 0, sz * 0.05); keyG.add(w_); }
}
// 玻璃: 菲涅尔边缘发亮 + 一道高光
const glassMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uA: { value: 1 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0);
    float spec = pow(max(dot(reflect(-normalize(vec3(-0.5,0.8,0.6)), vN), vV), 0.0), 40.0);
    gl_FragColor = vec4(mix(vec3(0.85,0.92,1.0), vec3(1.0), spec), (0.04 + 0.55*f + 0.7*spec) * uA); }`,
});
const glassBall = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R, 64, 40), glassMat); glassBall.position.y = GLOBE_CY; globeRoot.add(glassBall); glassBall.renderOrder = 5;
// 球里的天空 (从外面看时淡出)
const innerSky = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R - 0.3, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#463a9c') }, bot: { value: new THREE.Color('#e9a3cf') }, uA: { value: 1 } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; uniform float uA; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.3, 0.6, vP.y)), uA); }`,
}));
innerSky.position.y = GLOBE_CY; globeRoot.add(innerSky); innerSky.renderOrder = -1;
// 地面雪盘
{
  const ground = mesh(new THREE.CylinderGeometry(Math.sqrt(GLOBE_R ** 2 - GLOBE_CY ** 2), Math.sqrt(GLOBE_R ** 2 - GLOBE_CY ** 2), 0.6, 64), std('#f4f1ff', { roughness: 0.95 }), false, true);
  ground.position.y = -0.3; town.add(ground);
  const plazaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f1e6f6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,160,210,0.6)'; g.lineWidth = 6;
    for (let r = 40; r < 256; r += 40) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } });
  const plaza = mesh(new THREE.CircleGeometry(15, 64), std('#ffffff', { map: plazaTex }), false, true); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; town.add(plaza);
}

// ------------------------------------------------------------------ 乐谱楼: 一栋楼一小节, 围着广场一圈
const COLW = 1.5, FLH = 1.3, FLOORS = 7, BDEPTH = 2.6;
const FLOOR_OF = { 57: 0, 59: 1, 60: 2, 62: 3, 64: 4, 65: 5, 67: 6 };
const winY = f => 1.0 + f * FLH;
const BCOLS = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#f5a582', '#ffc2d6'];
// 每栋楼的音符
const buildingNotes = [SONG_NOTES.filter(n => n.bar <= 3)];
for (let bar = 4; bar < 16; bar++) buildingNotes.push(SONG_NOTES.filter(n => n.bar === bar));
const buildings = [];
{
  let ang = 2.55;   // 第一栋楼的位置 (从这里沿着顺时针排)
  buildingNotes.forEach((ns, bi) => {
    const cols = ns.length + 2, w = cols * COLW + 0.6, floors = bi === 0 ? FLOORS : FLOORS + (bi % 3 === 1 ? 1 : 0);
    const half = w / 2 / R_RING;
    const th = ang - half; ang -= 2 * half + 0.05;
    const g = new THREE.Group(); g.position.set(Math.sin(th) * R_RING, 0, Math.cos(th) * R_RING); g.rotation.y = th + Math.PI; town.add(g);
    const hgt = winY(floors - 1) + 1.0;
    const col = BCOLS[bi % BCOLS.length];
    const wall = mesh(rbox(w, hgt, BDEPTH, 0.1), std(col)); wall.position.set(0, hgt / 2, 0); g.add(wall);
    const cap = box(w + 0.25, 0.35, BDEPTH + 0.25, '#ffffff', 0.15); cap.position.set(0, hgt + 0.1, 0); g.add(cap);
    const ch = box(0.6, 1.0, 0.6, '#d97b6c', 0.06); ch.position.set(w * 0.3, hgt + 0.6, -0.4); g.add(ch);
    const chs = box(0.72, 0.18, 0.72, '#ffffff', 0.06); chs.position.set(w * 0.3, hgt + 1.12, -0.4); g.add(chs);
    // 每层楼之间一条花环 (像五线谱的线)
    for (let f = 0; f < floors; f++) {
      const gl = box(w - 0.2, 0.09, 0.12, '#3d9b6a', 0.03); gl.position.set(0, winY(f) + 0.62, BDEPTH / 2 + 0.06); g.add(gl);
    }
    buildings.push({ g, th, cols, w, floors, hgt, notes: ns, col });
  });
}
const bLocal = (b, x, y, z) => { const v = new THREE.Vector3(x, y, z); v.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.th + Math.PI); return v.add(b.g.position); };
const bNormal = (b) => new THREE.Vector3(-Math.sin(b.th), 0, -Math.cos(b.th));
const colX = (b, c) => (c - (b.cols - 1) / 2) * COLW;
// 所有窗户 (实例化: 窗框 / 玻璃 / 窗台 / 花环灯泡 / 全城亮灯时的猫脸)
const WINS = [];
buildings.forEach((b, bi) => { for (let f = 0; f < b.floors; f++) for (let c = 0; c < b.cols; c++) WINS.push({ bi, f, c, note: -1 }); });
const winIndex = new Map(WINS.map((w, i) => [`${w.bi}:${w.f}:${w.c}`, i]));
const FACES = makeSharedFaces();
const mkFace = st => canvasTex(520, 440, g => drawFace(g, { open: 1, look: 0, lookY: 0, shine: 1, eyes: 'normal', mouth: 'w', sing: 0, ...st }));
const FX = { sleep: mkFace({ open: 0 }), yawn: mkFace({ open: 0, mouth: 'sing', sing: 1.25 }), shock: mkFace({ eyes: 'dot', mouth: 'o' }),
             crack: mkFace({ eyes: 'dot', mouth: 'sing', sing: 1 }), half: mkFace({ eyes: 'half', mouth: 'flat' }) };
const mkInst = (geo, mat, n, shadow = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.receiveShadow = false; town.add(m); return m; };
const frameI = mkInst(rbox(1.12, 1.0, 0.14, 0.04), std('#ffffff'), WINS.length);
const glassI = mkInst(new THREE.PlaneGeometry(0.92, 0.8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), WINS.length);
const sillI = mkInst(rbox(1.24, 0.1, 0.3, 0.03), std('#ffffff'), WINS.length);
const faceI = mkInst(new THREE.PlaneGeometry(0.62, 0.52), new THREE.MeshBasicMaterial({ map: FACES[3], transparent: true }), WINS.length);
const headI = mkInst(rbox(0.66, 0.55, 0.1, 0.05), std('#ffffff'), WINS.length);
const bulbI = mkInst(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), WINS.length * 2);
const knotI = mkInst(rbox(0.26, 0.16, 0.1, 0.04), std('#e8404f'), WINS.length);
const headCols0 = COATS.map(c => new THREE.Color(c[0]));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
const winPos = (w, dz = 0, dy = 0, dx = 0) => bLocal(buildings[w.bi], colX(buildings[w.bi], w.c) + dx, winY(w.f) + dy, BDEPTH / 2 + dz);
const winQuat = (w) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), buildings[w.bi].th + Math.PI);
WINS.forEach((w, i) => {
  const q = winQuat(w);
  frameI.setMatrixAt(i, _m.compose(winPos(w, 0.02), q, _s));
  glassI.setMatrixAt(i, _m.compose(winPos(w, 0.1), q, _s));
  sillI.setMatrixAt(i, _m.compose(winPos(w, 0.14, -0.5), q, _s));
  faceI.setMatrixAt(i, _m.compose(winPos(w, 0.18, -0.12), q, new THREE.Vector3(0, 0, 0)));
  headI.setMatrixAt(i, _m.compose(winPos(w, 0.13, -0.12), q, new THREE.Vector3(0, 0, 0)));
  for (let k = 0; k < 2; k++) {
    bulbI.setMatrixAt(i * 2 + k, _m.compose(winPos(w, 0.14, 0.62, (k - 0.5) * 0.75), q, _s));
    bulbI.setColorAt(i * 2 + k, _c.set(BULB_COLS[(w.c * 2 + k + w.f) % 5]));
  }
  const qk = q.clone();
  knotI.setMatrixAt(i, _m.compose(winPos(w, 0.16, 0.62, 0.75), qk, (w.c % 2) ? _s : new THREE.Vector3(0, 0, 0)));
  glassI.setColorAt(i, _c.set('#6d6fa8')); headI.setColorAt(i, headCols0[i % headCols0.length]);
});
// 音符 → 窗户
const NOTE_WIN = new Map();
buildings.forEach((b, bi) => b.notes.forEach((n, k) => {
  const f = FLOOR_OF[n.m] ?? 4, c = k + 1, wi = winIndex.get(`${bi}:${f}:${c}`);
  WINS[wi].note = SONG_NOTES.indexOf(n); NOTE_WIN.set(SONG_NOTES.indexOf(n), wi);
}));
const DIM = ['#6d6fa8', '#7c6aa0', '#5f7fa6', '#8a6fa8'];
const headCols = COATS.map(c => new THREE.Color(c[0]));

// ------------------------------------------------------------------ 窗户里的猫 (一个音符一只)
const winCatHeadMats = [];
function makeWinCat(i) {
  const coat = COATS[(i * 5 + 1) % COATS.length];
  const g = new THREE.Group();
  const headPivot = new THREE.Group(); g.add(headPivot);
  const head = mesh(rbox(1.28, 1.06, 1.0, 0.07), std(coat[0], { emissive: new THREE.Color(coat[0]), emissiveIntensity: 0.14 })); head.position.y = 0.53; headPivot.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ map: FACES[0], transparent: true, roughness: 0.6 }); winCatHeadMats.push(faceMat);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), faceMat); face.position.set(0, 0.52, 0.505); headPivot.add(face);
  const earM = std(coat[2]), earIn = std('#ffe1ea'), paws = [];
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.ConeGeometry(0.3, 0.62, 4, 1), earM); e.rotation.set(0, Math.PI / 4, -sx * 0.14); e.position.set(sx * 0.38, 1.3, 0); headPivot.add(e);
    const ei = mesh(new THREE.ConeGeometry(0.17, 0.42, 4, 1), earIn); ei.rotation.set(0, Math.PI / 4, -sx * 0.14); ei.position.set(sx * 0.38, 1.22, 0.12); headPivot.add(ei);
    const p = mesh(rbox(0.3, 0.22, 0.34, 0.08), std(coat[1])); p.position.set(sx * 0.3, -0.02, 0.45); g.add(p); paws.push(p);
  }
  let hat = null;
  if (i % 3 === 0) { hat = makeHat(); hat.g.position.set(0, 1.04, 0); hat.g.rotation.z = 0.1; headPivot.add(hat.g); }
  g.scale.setScalar(0);
  town.add(g);
  return { g, headPivot, faceMat, hat, paws };
}
const winCats = SONG_NOTES.map((n, i) => {
  const c = makeWinCat(i), w = WINS[NOTE_WIN.get(i)];
  c.g.position.copy(winPos(w, 0.05, -0.47)); c.g.quaternion.copy(winQuat(w));
  return c;
});

// ------------------------------------------------------------------ 广场: 大圣诞树 + 集市摊位 + 小火车 + 一群猫
const stalls = [];
const bigTree = makeTree(); bigTree.g.scale.setScalar(4); town.add(bigTree.g);
{
  const stripe = (a, b) => canvasTex(128, 64, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = a; g.fillRect(x, 0, 16, h); g.fillStyle = b; g.fillRect(x + 16, 0, 16, h); } });
  const awn = [stripe('#e8404f', '#ffffff'), stripe('#7fb6ec', '#ffffff'), stripe('#f6c445', '#ffffff'), stripe('#89cfa6', '#ffffff')];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.2, g = new THREE.Group(); stalls.push({ g, a, gifts: [] }); g.position.set(Math.sin(a) * 14, 0, Math.cos(a) * 14); g.rotation.y = a + Math.PI; town.add(g);
    const c = box(2.4, 1.0, 1.0, '#f3e2c8', 0.06); c.position.y = 0.5; g.add(c);
    for (const sx of [-1, 1]) { const p = box(0.12, 2.0, 0.12, '#ffffff', 0.03); p.position.set(sx * 1.1, 1.0, -0.4); g.add(p); }
    const aw = mesh(rbox(2.7, 0.18, 1.5, 0.05), std('#ffffff', { map: awn[i % 4] })); aw.position.set(0, 2.05, 0.05); aw.rotation.x = 0.22; g.add(aw);
    for (let k = 0; k < 3; k++) { const gi = makeGift(0.4, 0.3, 0.4, ['#e8404f', '#7fb6ec', '#f6c445'][k], '#ffffff'); gi.position.set(-0.7 + k * 0.7, 1.0, 0); g.add(gi); stalls[i].gifts.push(gi); }
  }
}
const track = mesh(new THREE.TorusGeometry(9.5, 0.08, 6, 96), std('#8a6a5a')); track.rotation.x = Math.PI / 2; track.position.y = 0.06; town.add(track);
const train = [];
for (let i = 0; i < 5; i++) {
  const g = new THREE.Group(); town.add(g);
  const b = box(1.0, 0.6, 0.6, i === 0 ? '#e8404f' : ['#7fb6ec', '#f6c445', '#89cfa6', '#bba3ea'][i % 4], 0.08); b.position.y = 0.45; g.add(b);
  if (i === 0) { const ch = box(0.25, 0.4, 0.25, '#2a2232', 0.04); ch.position.set(0.3, 0.9, 0); g.add(ch); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), std('#2a2232')); wh.rotation.x = Math.PI / 2; wh.position.set(sx * 0.3, 0.15, sz * 0.3); g.add(wh); }
  train.push(g);
}
const crowd = [];
for (let i = 0; i < 16; i++) {
  const c = makeCat({ maxTails: 1, coat: COATS[(i + 2) % COATS.length], faces: FACES, hat: i % 2 === 0 });
  c.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const a = i / 16 * Math.PI * 2 + 0.1, r = i % 2 ? 6.4 : 7.6;
  c.root.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); c.root.rotation.y = a; c.root.scale.setScalar(0.85);
  town.add(c.root); crowd.push(c);
}
// 打击乐手: 0 号摊位柜台上的猫, 每两拍推一个礼物下去
const ST0 = stalls[0]; ST0.gifts.forEach(g => g.visible = false);
const drummer = makeCat({ maxTails: 1, coat: COATS[4] }); ST0.g.add(drummer.root); drummer.root.position.set(0.35, 1.0, -0.2); drummer.root.scale.setScalar(0.55);
const pushGifts = [];
for (let k = 0; k < 6; k++) { const gg = makeGift(0.42, 0.34, 0.42, ['#e8404f', '#7fb6ec', '#f6c445', '#89cfa6', '#bba3ea', '#f39cb4'][k], k % 2 ? '#ffffff' : '#ffd84a'); ST0.g.add(gg); pushGifts.push(gg); gg.visible = false; }
// 开场老虎窗 + 三只小猫 (在第一栋楼的楼顶)
const B0 = buildings[0];
const dormer = new THREE.Group(); B0.g.add(dormer); dormer.position.set(-B0.w / 2 + 2.4, B0.hgt + 0.2, 0.2);
{
  const body = box(3.4, 2.4, 1.6, std('#ffc2d6'), 0.1); body.position.y = 1.2; dormer.add(body);
  const roof = mesh(new THREE.ConeGeometry(2.6, 1.3, 4, 1), std('#ffffff')); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.45); roof.position.y = 3.0; dormer.add(roof);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.7), new THREE.MeshBasicMaterial({ color: '#ffe7a3' })); gl.position.set(0, 1.25, 0.81); dormer.add(gl);
  const fr = box(3.0, 0.14, 0.2, '#ffffff', 0.04); fr.position.set(0, 2.15, 0.85); dormer.add(fr);
  const sill = box(3.2, 0.14, 0.7, '#ffffff', 0.04); sill.position.set(0, 0.32, 1.0); dormer.add(sill);
  const gar = box(3.2, 0.1, 0.12, '#3d9b6a', 0.03); gar.position.set(0, 2.32, 0.88); dormer.add(gar);
  for (let k = 0; k < 7; k++) { const b = mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMats[k % 5], false, false); b.position.set(-1.4 + k * 0.47, 2.28, 0.95); dormer.add(b); }
}
const kittens = [makeCat({ maxTails: 1, coat: COATS[1] }), makeCat({ maxTails: 1, coat: COATS[2] }), makeCatFor('F')];
const KIT = [[-1.0, 0.42], [-0.05, 0.36], [0.95, 0.28]];
kittens.forEach((k, i) => { dormer.add(k.root); k.root.position.set(KIT[i][0], 0.39, 1.0); k.root.scale.setScalar(KIT[i][1]); });
const kitRaw = i => i === 2 ? kittens[2].raw : kittens[i];

// 星星 (卡拉 OK 小球)
const starG = new THREE.Group(); town.add(starG);
{
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, a = i * Math.PI / 5 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 1.3 }), false, false);
  m.position.z = -0.06; starG.add(m);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#fff3b0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.4); starG.add(glow);
}
// 烟花 (小城坐标)
const FW_N = 8, FW_P = 70;
const fwGeo = new THREE.BufferGeometry();
fwGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3));
fwGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3));
const fireworks = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 1.1, map: starTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
fireworks.frustumCulled = false; town.add(fireworks);
function updateFireworks(lt, t0) {
  const P = fwGeo.attributes.position.array, Cc = fwGeo.attributes.color.array, cc = new THREE.Color();
  const r = rng(77);
  for (let b = 0; b < FW_N; b++) {
    const start = t0 + b * 0.3 + r() * 0.1, a = r() * Math.PI * 2, cx = Math.sin(a) * 14, cy = 17 + r() * 6, cz = Math.cos(a) * 14;
    cc.set(['#ff6f9e', '#ffd84a', '#7fd0ff', '#b28cff', '#9cff8a', '#ff9a5d'][b % 6]);
    const age = lt - start;
    for (let p = 0; p < FW_P; p++) {
      const k = (b * FW_P + p) * 3, th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), sp = 4 + r() * 1.2;
      if (age < 0 || age > 1.8) { P[k] = 0; P[k + 1] = -100; P[k + 2] = 0; continue; }
      const d = sp * (1 - Math.exp(-age * 3));
      P[k] = cx + Math.sin(ph) * Math.cos(th) * d; P[k + 1] = cy + Math.cos(ph) * d - 1.0 * age * age; P[k + 2] = cz + Math.sin(ph) * Math.sin(th) * d;
      const f = clamp(1 - age / 1.8) * (0.7 + 0.3 * Math.sin(age * 30 + p));
      Cc[k] = cc.r * f; Cc[k + 1] = cc.g * f; Cc[k + 2] = cc.b * f;
    }
  }
  fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
}
// 球里的雪 + 星光 (点的大小乘 G, 因为它们住在缩小的世界里)
const snowIn = makeSparkles(520, [56, 36, 56], '#ffffff', 1.4 * G, 11, -1.3); snowIn.position.set(0, 0.5, 0); globeRoot.add(snowIn);
const sparkIn = makeSparkles(120, [56, 30, 56], '#fff4fa', 2.0 * G, 7, 0.3); globeRoot.add(sparkIn);
const starsIn = makeSparkles(120, [50, 12, 50], '#fff6d0', 2.4 * G, 19, 0.0); starsIn.position.set(0, 20, 0); globeRoot.add(starsIn);
const petals = makeSparkles(40, [12, 7, 10], '#ff9fc2', 0.9, 13, -0.3); petals.position.set(0, 0, 0); scene.add(petals);
const sparkRoom = makeSparkles(70, [12, 7, 10], '#fff4fa', 0.8, 5, 0.1); scene.add(sparkRoom);

// ------------------------------------------------------------------ 房间里的女孩和她的猫, 科普台
const girl = makeGirl('F'); scene.add(girl.root);
const pet = makeCatFor('F'); scene.add(pet.root);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#c7b2f0'), false, true); stage.position.set(0, -0.2, 40); scene.add(stage);
const hearts = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }

// ------------------------------------------------------------------ 星星的轨迹 + 窗户状态
function noteWorldish(i) { const w = WINS[NOTE_WIN.get(i)]; return winPos(w, 0.6, 0.75); }
function starAt(t) {
  const N = SONG_NOTES.length;
  if (t <= SONG_NOTES[0].t) { const p = noteWorldish(0); const k = clamp((SONG_NOTES[0].t - t) / 0.6); return p.add(new THREE.Vector3(0, 6 * k * k, 0)); }
  let i = 0; while (i < N - 1 && t >= SONG_NOTES[i + 1].t) i++;
  const a = noteWorldish(i);
  if (i === N - 1) return a;
  const b = noteWorldish(i + 1), u = clamp((t - SONG_NOTES[i].t) / (SONG_NOTES[i + 1].t - SONG_NOTES[i].t));
  const h = 0.5 + 0.18 * a.distanceTo(b);
  return a.clone().lerp(b, smooth(u)).add(new THREE.Vector3(0, h * Math.sin(Math.PI * u), 0));
}
function updateWindows(gt, mode) {
  // mode: 'song' (随时间亮), 'all' (全城亮 + 每扇窗一只猫), 'dim' (都不亮)
  const finalNote = SONG_NOTES[SONG_NOTES.length - 1];
  const allK = mode === 'all' ? 1 : mode === 'song' ? clamp((gt - finalNote.t) / 0.5) : 0;
  WINS.forEach((w, i) => {
    let lit = 0;
    if (w.note >= 0 && mode !== 'dim') { const n = SONG_NOTES[w.note]; lit = gt >= n.t - 0.05 ? 1 : 0; if (mode === 'all') lit = 1; }
    const rr = rng(i * 3 + 1)(), extra = clamp(allK * 3 - rr * 2);   // 最后一个音: 其余窗户一扇扇亮起
    const on = Math.max(lit, extra);
    const flash = w.note >= 0 ? clamp(1 - (gt - SONG_NOTES[w.note].t) / 0.35) * lit : 0;
    _c.set(DIM[i % 4]).lerp(_c2.set('#ffe39a'), on).lerp(_c3.set('#ffffff'), flash * 0.6);
    glassI.setColorAt(i, _c);
    const showFace = w.note < 0 && extra > 0.01;
    const q = winQuat(w), s = showFace ? back(clamp(extra)) : 0;
    faceI.setMatrixAt(i, _m.compose(winPos(w, 0.19, -0.12 + 0.03 * Math.sin(gt * 9 + i)), q, _sv.set(s, s, s)));
    headI.setMatrixAt(i, _m.compose(winPos(w, 0.13, -0.12 + 0.03 * Math.sin(gt * 9 + i)), q, _sv.set(s, s, s)));
    if (showFace) headI.setColorAt(i, headCols[i % headCols.length]);
  });
  glassI.instanceColor.needsUpdate = true; faceI.instanceMatrix.needsUpdate = true; headI.instanceMatrix.needsUpdate = true;
  if (headI.instanceColor) headI.instanceColor.needsUpdate = true;
}
const _c2 = new THREE.Color(), _c3 = new THREE.Color(), _sv = new THREE.Vector3();
const singers = [];
function updateWinCats(gt, mode, sc) {
  const fin = SONG_NOTES[SONG_NOTES.length - 1];
  const beat = sc ? beatOf(sc, gt) : gt * 2;
  winCats.forEach((c, i) => {
    const n = SONG_NOTES[i];
    let s = 0;
    if (mode === 'all') s = 1; else if (mode === 'song') s = back(clamp((gt - n.t + 0.12) / 0.3));
    c.g.scale.setScalar(0.5 * s);
    let v = noteState(n, gt);
    if (mode === 'song' && gt >= fin.t) v = Math.max(v, noteState(fin, gt));   // 最后长音: 所有猫一起唱
    if (mode === 'all' && sc && sc.name === 'end') v = 0;
    c.faceMat.map = FACES[v < 0.15 ? (gt > n.t + n.d && mode === 'song' && Math.sin(gt * 1.3 + i) > 0.6 ? 3 : 0) : v < 0.55 ? 1 : 2];
    c.headPivot.rotation.set(-0.25 * v + bobOf(beat) * 0.8, 0.18 * Math.sin(gt * 1.2 + i), 0.12 * Math.sin(beat * Math.PI / 2 + i));
    if (c.hat) c.hat.tip.rotation.z = -0.35 + 0.25 * Math.sin(gt * 3 + i);
    if (v > 0.05 && s > 0.5) singers.push({ obj: c.headPivot, v, n, size: 0.6 });
  });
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
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; }
function meowPop(s) {   // 正在唱的猫头上弹出“喵”
  const age = s.a ?? (s.n ? s.gt - s.n.t : 0); if (!s.n || age < 0) return;
  const [x, y, z] = proj(s.obj, [0, 1.9, 0]); if (z > 1 || x < -60 || x > W + 60) return;
  const word = s.n.d > 0.6 ? '喵～' : '喵', size = 64 * (s.size || 1);
  ctx.globalAlpha = clamp(1 - (age - s.n.d * 0.7) / 0.3);
  txt(word, x, y - 40 * age, Math.max(4, size * back(age / 0.22)), '#ffffff', PINK, Math.max(2, size * 0.16));
  ctx.globalAlpha = 1;
}
function drawCaption(name, lt) {
  const c = CAP[name]; if (!c) return;
  const [cap, en] = c, lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 86 - 22, ew, '#fff', INK, 6);
}

// ------------------------------------------------------------------ 每段
let labels = [];
const L = fn => labels.push(fn);
const UP = new THREE.Vector3(0, 1, 0);
// 镜头工具: 小城坐标 → 世界
const townCam = (pos, tgt) => ({ camPos: toWorld(pos), camTgt: toWorld(tgt), k: G });
function followCam(gt, dist, yMode, yFixed, lag = [0.35, 0.2, 0]) {   // 镜头跟着星星横移, 正对楼面
  const p = new THREE.Vector3(); lag.forEach(l => p.add(starAt(gt - l))); p.multiplyScalar(1 / lag.length);
  const toC = new THREE.Vector3(-p.x, 0, -p.z).normalize();
  const tgt = new THREE.Vector3(p.x, yMode === 'star' ? p.y - 0.4 : yFixed, p.z);
  return townCam(tgt.clone().addScaledVector(toC, dist).add(new THREE.Vector3(0, 0.3, 0)), tgt);
}
function hookCam(push = 0) {
  const tgt = new THREE.Vector3(); dormer.localToWorld(tgt.set(0, 1.1, 1.0));
  const inv = globeRoot.matrixWorld.clone().invert(); tgt.applyMatrix4(inv);
  const n = bNormal(B0);
  return townCam(tgt.clone().addScaledVector(n, 9.0 - push).add(new THREE.Vector3(0, 0.9, 0)), tgt.clone().add(new THREE.Vector3(0, 0.5, 0)));
}
function winCam(i, dist, dy = 0.6, side = 0, tdy = 0.3) {   // 对着某个音符窗户的近景 (小城坐标)
  const w = WINS[NOTE_WIN.get(i)], b = buildings[w.bi], p = winPos(w, 0, tdy), n = bNormal(b);
  const sd = new THREE.Vector3(n.z, 0, -n.x);
  return townCam(p.clone().addScaledVector(n, dist).addScaledVector(sd, side).add(new THREE.Vector3(0, dy, 0)), p);
}
const I_HIGH0 = SONG_NOTES.findIndex(n => n.s === 'high'), I_CRACK = SONG_NOTES.findIndex(n => n.style === 'crack'), I_FIN0 = SONG_NOTES.findIndex(n => n.s === 'final');
const CRACK_B = WINS[NOTE_WIN.get(I_CRACK)].bi;
const PILE = (() => { const th = buildings[CRACK_B].th; return new THREE.Vector3(Math.sin(th) * 11.5, 0, Math.cos(th) * 11.5); })();
const PILERS = crowd.map((c, i) => [i, c.root.position.distanceTo(PILE)]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
const crowdHome = crowd.map(c => c.root.position.clone()), crowdRot = crowd.map(c => c.root.rotation.y);
const toTown = v => v.clone().sub(GLOBE_POS).multiplyScalar(1 / G);
function pushGiftsAt(gt) {
  const lt = gt - S.push.start, spb = 60 / S.push.bpm;
  let swipe = 0;
      pushGifts.forEach((g, k) => {
        const tl = 2 * k * spb, tp = tl - 0.42, tin = tp - 2 * spb + 0.25;   // 落地 / 推 / 新礼物冒出来
        g.visible = lt > tin || k === 0;
        const r = rng(k * 13 + 3);
        const gx = -0.15, pile = new THREE.Vector3(-0.9 + r() * 1.8, 0, 1.15 + r() * 0.6);
        if (lt < tp) { const s_ = k === 0 ? 1 : back(clamp((lt - tin) / 0.25)); g.position.set(gx, 1.0, 0.1); g.scale.setScalar(Math.max(0.001, s_)); g.rotation.set(0, 0, 0); }
        else if (lt < tl) { const u = (lt - tp) / 0.42; const z = lerp(0.1, pile.z, u), y = 1.0 + 0.25 * u - 1.25 * u * u; g.position.set(lerp(gx, pile.x, u), Math.max(0, y), z); g.rotation.set(u * 2.2, 0, u * 0.8); g.scale.setScalar(1); }
        else { const bo = 0.12 * Math.abs(Math.sin(Math.PI * clamp((lt - tl) / 0.2))); g.position.set(pile.x, bo, pile.z); g.rotation.set(0.25 * (r() - 0.5), r() * 3, 0); g.scale.setScalar(1); }
        swipe = Math.max(swipe, Math.exp(-(((lt - tp + 0.05) / 0.1) ** 2)));
      });
  return swipe;
}
const ROOM_CAM = { camPos: new THREE.Vector3(0.1, 2.7, 5.8), camTgt: new THREE.Vector3(0.15, 2.1, -0.7), k: 1 };

function setup(sc, lt, gt) {
  const name = sc.name, dur = sc.dur, beat = beatOf(sc, gt);
  singers.length = 0;
  room.visible = true; globeRoot.visible = true; base.visible = true; stage.visible = false;
  girl.root.visible = false; pet.root.visible = false; hearts.forEach(h => h.visible = false);
  fireworks.visible = false; starG.visible = false; dormer.visible = true; petals.visible = false; sparkRoom.visible = false;
  innerSky.material.uniforms.uA.value = 1; glassMat.uniforms.uA.value = 0.35;
  hemi.intensity = 1.45; hemi.color.set('#f6ecff'); hemi.groundColor.set('#b49ad0'); sun.intensity = 2.1; sun.color.set('#fff0e6');
  setSun(GLOBE_C, new THREE.Vector3(0.45, 0.8, 0.4).normalize(), GLOBE_R * G, 2);
  setSky('#79b6f0', '#cfe6fb');
  camera.near = 0.002; camera.far = 4; camera.fov = 30;
  let cam = null;
  const blink = sc.bpm ? beat : gt * 1.5;
  blinkBulbs(bigTree.bulbs.concat(roomTree.bulbs), blink);
  bulbI.material.color.setScalar(0.75 + 0.5 * Math.pow(1 - (blink % 1), 2));
  bigTree.star.rotation.y = gt * 1.5;
  train.forEach((g, i) => { const a = gt * 0.35 - i * 0.115; g.position.set(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5); g.rotation.y = a + Math.PI / 2; g.position.y = 0.03 * Math.abs(Math.sin(gt * 12 + i)); });
  const crowdSing = (on) => crowd.forEach((c, i) => {
    const r = singAt(gt - (i % 4) * 0.01, n => SONG.includes(n.s));
    c.update(gt + i, on ? { sing: r.v, bob: bobOf(beat), tilt: 0.12 * Math.sin(beat * Math.PI / 2 + i), yaw: 0 } : { tilt: 0.1 * Math.sin(gt + i) });
  });
  crowd.forEach((c, i) => { c.root.visible = true; c.root.position.copy(crowdHome[i]); c.root.rotation.set(0, crowdRot[i], 0); });
  starG.scale.setScalar(1); pushGiftsAt(gt); drummer.update(gt, { eyes: 'half', mouth: 'flat', yaw: 0.25 }); drummer.legs[0].rotation.z = 0;
  // 开场三只小猫: 最小的够不着高音 → 踩着两个哥哥的头爬上去; 结尾三只叠成一摞
  const kitUpdate = (happy = false) => {
    const hk = S.hook.start, H0 = 1.77 * KIT[0][1], H1 = 1.77 * KIT[1][1];
    const stackAll = gt >= S.end.start;
    const pos = KIT.map(k => [k[0], 0.39]);
    if (stackAll) { pos[0] = [-0.25, 0.39]; pos[1] = [-0.25, 0.39 + H0]; pos[2] = [-0.25, 0.39 + H0 + H1]; }
    else {
      const j1 = clamp((gt - hk - 2.45) / 0.3), j2 = clamp((gt - hk - 2.75) / 0.3);
      const a = [0.95, 0.39], b = [-0.05, 0.39 + H1], c = [-1.0, 0.39 + H0];
      if (j2 > 0) pos[2] = [lerp(b[0], c[0], j2), lerp(b[1], c[1], j2) + Math.sin(Math.PI * j2) * 0.35];
      else if (j1 > 0) pos[2] = [lerp(a[0], b[0], j1), lerp(a[1], b[1], j1) + Math.sin(Math.PI * j1) * 0.45];
    }
    const lt2 = gt - hk;
    kittens.forEach((k, i) => {
      const r = singAt(gt, n => (n.s === 'hook' || n.s === 'end') && n.who === i);
      const wob = stackAll ? 0.06 * Math.sin(gt * 3.1) * (i + 0.3) : 0;
      k.root.position.set(pos[i][0] + wob * 0.5, pos[i][1], 1.0 + (i === 2 && !stackAll && lt2 > 2.75 ? 0.05 : 0)); k.root.rotation.z = -wob * 0.4;
      let o = { sing: r.v, eyes: happy || (r.n && r.a > 0.25 && r.n.d > 0.6) ? 'happy' : 'normal', yaw: (1 - i) * 0.15 + 0.1 * Math.sin(gt * 1.3 + i), tilt: 0.1 * Math.sin(gt * 2 + i) };
      if (!stackAll && lt2 < 4.6) {
        if (i === 2) {
          if (lt2 > 1.7 && lt2 < 2.0) Object.assign(o, { tiptoe: smooth((lt2 - 1.7) / 0.2), eyes: 'closed' });
          if (lt2 >= 2.0 && lt2 < 2.42) Object.assign(o, { tiptoe: 1 - smooth((lt2 - 2.25) / 0.15), eyes: lt2 > 2.2 ? 'dot' : 'closed', ears: lt2 > 2.2 ? 0.8 : 0 });
          if (lt2 > 3.1) Object.assign(o, { tiptoe: smooth((lt2 - 3.1) / 0.15) });
        } else if (lt2 > 2.1 && lt2 < 2.45) Object.assign(o, { yaw: i === 0 ? -0.6 : -0.7, eyes: 'dot' });   // 两个哥哥扭头看它
        if (i === 0 && lt2 > 3.0) Object.assign(o, { eyes: 'closed', ears: 0.9, pitch: 0.15, yaw: 0, tilt: 0.05 * Math.sin(gt * 9) });   // 被踩头: 闭眼忍着
        if (i === 1 && lt2 > 2.6 && lt2 < 2.85) Object.assign(o, { eyes: 'closed', ears: 0.9 });
        if (i === 1 && lt2 > 3.25) Object.assign(o, { eyes: 'happy', yaw: -0.5, pitch: -0.3 });
      }
      if (stackAll && i < 2 && !r.n) o = { ...o, eyes: i === 0 ? 'closed' : 'normal', ears: i === 0 ? 0.7 : 0 };
      k.update(gt + i * 0.7, o);
      if (r.n) singers.push({ obj: kitRaw(i).headPivot, v: r.v, n: r.n, size: [0.9, 0.85, 0.8][i] });
    });
  };
  switch (name) {
    case 'hook': {
      updateWindows(gt, 'dim'); updateWinCats(gt, 'none'); crowdSing(false); kitUpdate();
      camera.fov = 40; cam = hookCam(0.8 * smooth(lt / dur));
      L(() => { if (lt > 2.1 && lt < 2.9) { const [x, y] = proj(kitRaw(2).headPivot, [0, 2.2, 0]); pill('够不着…', x + 170, y + 40, 40, '#ffffff', INK, lt - 2.1); } });
      L(() => { if (lt > 3.3) { const [x, y] = proj(kitRaw(0).headPivot, [0, 0.4, 1.0]); pill('大哥：……', x + 150, y + 60, 34, '#ffffff', INK, lt - 3.3); } });
      break;
    }
    case 'sleep': {   // 这扇窗的猫上班睡着了: 鼻涕泡 → 星星敲头 → 惊醒“喵！”
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(false); kitUpdate();
      const c = winCats[I_HIGH0], wi = NOTE_WIN.get(I_HIGH0);
      glassI.setColorAt(wi, _c.set('#e9b98a')); glassI.instanceColor.needsUpdate = true;
      c.g.scale.setScalar(0.5);
      const r = singAt(gt, n => n.who === 'win');
      const snore = 0.5 + 0.5 * Math.sin(lt * Math.PI / 0.85 * 2 - 1.2);
      if (lt < 1.4) { c.faceMat.map = FX.sleep; c.headPivot.rotation.set(0.32 + 0.08 * snore, 0, 0.25); }
      else if (r.n) { c.faceMat.map = r.v > 0.5 ? FX.crack : FX.shock; c.headPivot.rotation.set(-0.3, 0, 0); c.g.position.y; }
      else if (lt < 1.55) { c.faceMat.map = FX.shock; c.headPivot.rotation.set(-0.2, 0, 0); }
      else { c.faceMat.map = FX.half; c.headPivot.rotation.set(0, 0.25 * Math.sin(lt * 3), -0.15); }
      const jump = lt > 1.4 ? 0.35 * Math.max(0, Math.sin(Math.PI * clamp((lt - 1.4) / 0.35))) : 0;
      c.headPivot.position.y = jump * 1.2;
      // 星星: 从上一扇窗飞过来, 悬停, 敲头, 弹起, 回到窗口等着
      starG.visible = true;
      const home = noteWorldish(I_HIGH0), head = winPos(WINS[wi], 0.6, 0.15);
      const from = noteWorldish(I_HIGH0 - 1);
      let sp;
      if (lt < 0.8) { const u = smooth(lt / 0.8); sp = from.clone().lerp(home, u).add(new THREE.Vector3(0, 1.2 * Math.sin(Math.PI * u), 0)); }
      else if (lt < 1.25) sp = home.clone().add(new THREE.Vector3(0.15 * Math.sin(lt * 9), 0.1 * Math.sin(lt * 6), 0));
      else if (lt < 1.4) sp = home.clone().lerp(head, smooth((lt - 1.25) / 0.15));
      else { const u = clamp((lt - 1.4) / 0.6); sp = head.clone().lerp(home, smooth(u)).add(new THREE.Vector3(0, 1.0 * Math.sin(Math.PI * u), 0)); }
      starG.position.copy(sp); starG.rotation.set(0, buildings[0].th + Math.PI + (lt > 1.4 ? lt * 8 : 0.3 * Math.sin(gt * 3)), 0.3 * Math.sin(gt * 5));
      camera.fov = 36; cam = winCam(I_HIGH0, 6.8, 0.3, 0.5, 0.35);
      L(() => {   // 鼻涕泡 + Zzz
        if (lt < 1.4) {
          const [x, y] = proj(c.headPivot, [0.15, 0.38, 0.6]); const rr = 10 + 26 * snore;
          ctx.fillStyle = 'rgba(190,230,255,0.55)'; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x + rr * 0.6, y + rr * 0.2, rr, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + rr * 0.3, y - rr * 0.3, rr * 0.2, 0, 7); ctx.fill();
          const [zx, zy] = proj(c.headPivot, [0.5, 1.6, 0]);
          for (let k = 0; k < 3; k++) { const u = (lt * 0.7 + k / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('Z', zx + 40 * u + k * 6, zy - 120 * u, 40 + 26 * u, '#ffffff', LAV, 8); }
          ctx.globalAlpha = 1;
        } else if (lt < 1.75) {   // 泡泡破了 + “咚”
          const [x, y] = proj(c.headPivot, [0, 1.2, 0]); const u = (lt - 1.4) / 0.35;
          txt('咚！', x, y - 60 - 30 * u, 90 * back(clamp(u * 2.5)), '#ffe14a', '#c23f74', 14);
          ctx.strokeStyle = `rgba(255,255,255,${1 - u})`; ctx.lineWidth = 5;
          for (let k = 0; k < 8; k++) { const a_ = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a_) * (30 + 60 * u), y + 60 + Math.sin(a_) * (30 + 60 * u)); ctx.lineTo(x + Math.cos(a_) * (50 + 90 * u), y + 60 + Math.sin(a_) * (50 + 90 * u)); ctx.stroke(); }
        }
        if (lt > 1.8) { const [x, y] = proj(c.headPivot, [0, 2.4, 0]); pill('醒了醒了', x, y, 38, '#ffffff', INK, lt - 1.8); }
      });
      break;
    }
    case 'one': case 'high': case 'street': {
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(name === 'street'); kitUpdate();
      starG.visible = true;
      const sp = starAt(gt); starG.position.copy(sp); starG.rotation.set(0, buildings[0].th + Math.PI + 0.4 * Math.sin(gt * 3), 0.3 * Math.sin(gt * 5));
      const land = SONG_NOTES.find(n => gt >= n.t && gt < n.t + 0.12); starG.scale.set(1, land ? 0.75 : 1, 1);
      if (name === 'one') { camera.fov = 36; cam = followCam(gt, 12, 'star', 0, [0.3, 0.15, 0]); }
      else if (name === 'high') { camera.fov = 46; cam = followCam(gt, 13, 'fixed', 5.8, [0.5, 0.3, 0.1]); }
      else {
        const cn = SONG_NOTES[I_CRACK], ca = gt - cn.t;
        if (ca < -0.15) { camera.fov = 52; cam = followCam(gt, 14, 'fixed', 6.4, [0.6, 0.35, 0.1]); }
        else {   // 破音: 急推到这扇窗, 邻居齐刷刷转头看它
          camera.fov = 40; cam = winCam(I_CRACK, lerp(9, 6.5, smooth(clamp((ca + 0.15) / 0.3))), 0.4, -0.6, 0.0);
          const cc = winCats[I_CRACK], cw = WINS[NOTE_WIN.get(I_CRACK)];
          cc.faceMat.map = ca > 0.38 && ca < cn.d ? FX.crack : ca >= cn.d ? FX.shock : cc.faceMat.map;
          if (ca > 0.38) cc.headPivot.rotation.z += 0.08 * Math.sin(gt * 40) * clamp(1 - (ca - 0.4) / 0.6);
          SONG_NOTES.forEach((n, j) => { if (j === I_CRACK || n.bar !== cn.bar) return; const w = WINS[NOTE_WIN.get(j)];
            const turn = smooth(clamp((ca - 0.72) / 0.1)); winCats[j].headPivot.rotation.y = Math.sign(cw.c - w.c) * 0.85 * turn; if (turn > 0.5) winCats[j].faceMat.map = FX.shock; });
          L(() => { if (ca > 0.4) { const [x, y] = proj(cc.headPivot, [0, 2.3, 0]); pill('破音了！', x, y, 46, RED, '#fff', ca - 0.4); } });
        }
      }
      break;
    }
    case 'chase': {   // 破音的猫恼羞成怒, 一爪子拍飞星星; 广场上的猫扑上去叠罗汉
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(false); kitUpdate();
      const cc = winCats[I_CRACK], cn = WINS[NOTE_WIN.get(I_CRACK)];
      cc.faceMat.map = lt < 0.6 ? FX.half : FX.sleep; cc.headPivot.rotation.set(0, 0, lt < 0.6 ? 0.15 : -0.1);
      const sw = lt > 0.2 && lt < 0.7 ? Math.sin(Math.PI * clamp((lt - 0.2) / 0.5)) : 0;
      cc.paws[1].position.set(0.3 - 0.2 * sw, -0.02 + 0.9 * sw, 0.45 + 0.4 * sw);
      starG.visible = true;
      const home = noteWorldish(I_CRACK), wcat = cc.g.position;
      let sp;
      if (lt < 0.5) sp = home.clone().add(new THREE.Vector3(0, 0.1 * Math.sin(lt * 8), 0));
      else if (lt < 1.35) { const u = (lt - 0.5) / 0.85; sp = home.clone().lerp(PILE.clone().add(new THREE.Vector3(0, 0.4, 0)), u).add(new THREE.Vector3(0, 9 * Math.sin(Math.PI * u), 0)); }
      else sp = PILE.clone().add(new THREE.Vector3(0, 0.4 + 0.5 * Math.abs(Math.sin(Math.PI * clamp((lt - 1.35) / 0.25))), 0));
      starG.position.copy(sp); starG.rotation.set(lt * (lt > 0.5 && lt < 1.35 ? 14 : 2), lt * 3, 0);
      // 三只猫扑上去, 一只叠一只
      const toP = Math.atan2(PILE.x, PILE.z);
      PILERS.forEach((ci, j) => {
        const c = crowd[ci], t0 = 1.35 + j * 0.15, u = clamp((gt - S.chase.start - t0) / 0.35);
        const dst = PILE.clone().add(new THREE.Vector3(0, j * 1.42, 0));
        c.root.position.copy(crowdHome[ci].clone().lerp(dst, smooth(u))).add(new THREE.Vector3(0, 2.2 * Math.sin(Math.PI * u), 0));
        c.root.rotation.y = lt < t0 ? Math.atan2(PILE.x - crowdHome[ci].x, PILE.z - crowdHome[ci].z) : toP + Math.PI + 0.15 * Math.sin(gt * 5 + j);
        const rr = singAt(gt, n => n.who === 'crowd');
        c.update(gt + ci, { sing: j === 2 ? rr.v * 0.5 : 0, ears: lt > 1.0 && lt < t0 + 0.35 ? 0.7 : 0, run: u > 0 && u < 1 ? 0.6 : 0, tilt: 0.15 * Math.sin(gt * 4 + j) });
        if (j === 2 && rr.n) singers.push({ obj: c.headPivot, v: rr.v, n: { ...rr.n, d: 0.9 }, size: 0.9 });
      });
      const top = crowd[PILERS[2]];
      if (lt > 2.0) { starG.position.copy(top.root.position).add(new THREE.Vector3(0, 0.75, 0).add(new THREE.Vector3(Math.sin(toP + Math.PI), 0, Math.cos(toP + Math.PI)).multiplyScalar(0.75))); starG.scale.setScalar(0.6); starG.rotation.set(0, toP, 0.3); }
      else if (lt > 1.7) starG.visible = false;
      crowd.forEach((c, i) => { if (PILERS.includes(i)) return; c.update(gt + i, { yaw: 0, ears: 0, tilt: 0.1 * Math.sin(gt + i), eyes: 'dot' }); });
      if (lt < 0.95) { camera.fov = 40; cam = winCam(I_CRACK, 7, 0.0, 0.8, -0.2); }
      else {
        const dirIn = PILE.clone().normalize(), sd = new THREE.Vector3(dirIn.z, 0, -dirIn.x);
        camera.fov = 44; cam = townCam(PILE.clone().addScaledVector(sd, 6.5).addScaledVector(dirIn, -2.5).add(new THREE.Vector3(0, 3.2 + 0.4 * smooth((lt - 0.95) / 1.8), 0)), PILE.clone().add(new THREE.Vector3(0, 1.7, 0)));
        if (lt > 2.2) L(() => { const [x, y] = proj(top.headPivot, [0, 2.0, 0]); pill('我的！', x + 80, y, 44, '#ffffff', PINK, lt - 2.2); });
      }
      break;
    }
    case 'market': {
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(true); kitUpdate();
      starG.visible = true; starG.position.copy(starAt(gt)); starG.rotation.set(0, gt * 2, 0);
      const sp = starAt(gt - 0.5), a = Math.atan2(sp.x, sp.z);
      const ca = a - 0.55, cr = 9.5;
      const pos = new THREE.Vector3(Math.sin(ca) * cr, 6.5 + 0.8 * Math.sin(lt * 0.6), Math.cos(ca) * cr);
      const tgt = new THREE.Vector3(Math.sin(a) * 15, 5.5, Math.cos(a) * 15);
      camera.fov = 56; cam = townCam(pos, tgt);
      break;
    }
    case 'push': {    // 打击乐手: 每两拍推一个礼物下桌, 面无表情看着镜头
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(true); kitUpdate();
      const swipe = pushGiftsAt(gt);
      drummer.update(gt, { eyes: 'half', mouth: 'flat', yaw: 0.25 - 0.45 * swipe, pitch: 0.05, tilt: 0.06 * Math.sin(gt * 2) });
      drummer.legs[0].rotation.x = -1.3 * swipe; drummer.legs[0].rotation.z = 0.5 * swipe;
      // 机位: 广场这一侧, 对着摊位, 背景是楼
      const a = ST0.a, sp = new THREE.Vector3(Math.sin(a) * 14, 0, Math.cos(a) * 14), inw = sp.clone().normalize().multiplyScalar(-1);
      const side = new THREE.Vector3(inw.z, 0, -inw.x);
      camera.fov = 42; cam = townCam(sp.clone().addScaledVector(inw, 5.4).addScaledVector(side, 0.8).add(new THREE.Vector3(0, 1.75, 0)), sp.clone().add(new THREE.Vector3(0, 1.45, 0)));
      const nPushed = pushGifts.filter((g, k) => lt >= 2 * k * 60 / sc.bpm).length;
      L(() => { if (nPushed > 0) { const [x, y] = proj(drummer.headPivot, [0, 2.1, 0]); pill(`咚 ×${nPushed}`, x, y, 44, '#ffffff', RED, 0.5 + lt); } });
      L(() => { if (lt > 2.4) { const [x, y] = proj(drummer.headPivot, [-1.6, 0.5, 0]); pill('节奏很稳', x - 120, y + 160, 36, LAV, '#fff', lt - 2.4); } });
      break;
    }
    case 'final': {
      updateWindows(gt, 'song'); updateWinCats(gt, 'song', sc); crowdSing(true); kitUpdate(true);
      starG.visible = true; starG.position.copy(starAt(gt)); starG.rotation.set(0, gt * 2, 0);
      const fin = SONG_NOTES[SONG_NOTES.length - 1], k = smooth(clamp((gt - fin.t) / (S.final.start + dur - fin.t)));
      fireworks.visible = true; updateFireworks(gt - fin.t, 0.2);
      // 唱困了: 第一只猫唱完打个大哈欠
      { const n0 = SONG_NOTES[I_FIN0], ya = gt - (n0.t + n0.d + 0.05), yc = winCats[I_FIN0];
        if (ya > 0 && gt < fin.t - 0.05) { yc.faceMat.map = FX.yawn; yc.headPivot.rotation.set(-0.35, 0, 0.2 * Math.sin(ya * 3)); yc.g.scale.y = 0.5 * (1 + 0.08 * Math.sin(Math.PI * clamp(ya / 0.8))); 
          L(() => { const [x, y] = proj(yc.headPivot, [0, 2.3, 0]); pill('唱困了，打个哈欠', x, y, 38, '#ffffff', LAV, ya); }); } }
      const sp = starAt(gt - 0.4), a = Math.atan2(sp.x, sp.z) - 0.55;
      const pos = new THREE.Vector3(Math.sin(a) * lerp(9.5, 20, k), lerp(6.5, 26, k), Math.cos(a) * lerp(9.5, 20, k));
      const tgt = new THREE.Vector3(Math.sin(a + 0.55) * lerp(15, 0, k), lerp(5.5, 6, k), Math.cos(a + 0.55) * lerp(15, 0, k));
      camera.fov = lerp(56, 40, k); cam = townCam(pos, tgt);
      break;
    }
    case 'reveal': {   // 一镜到底拉出玻璃球, 落到书桌前
      updateWindows(gt, 'all'); updateWinCats(gt, 'all', sc); crowdSing(false); kitUpdate(true);
      const k = smooth(clamp(lt / 2.6));
      const fin = SONG_NOTES[SONG_NOTES.length - 1];
      const a = Math.atan2(starAt(S.final.start - 0.4 + 0).x, starAt(S.final.start - 0.4).z) - 0.55;   // 和上一段结尾同一方向
      const sPos = toWorld(new THREE.Vector3(Math.sin(a) * 20, 26, Math.cos(a) * 20)), sTgt = toWorld(new THREE.Vector3(0, 6, 0));
      const d0 = sPos.clone().sub(GLOBE_C), d1 = ROOM_CAM.camPos.clone().sub(GLOBE_C);
      const len = Math.exp(lerp(Math.log(d0.length()), Math.log(d1.length()), k));
      const dir = d0.normalize().lerp(d1.clone().normalize(), smooth(clamp((k - 0.1) / 0.8))).normalize();
      const pos = GLOBE_C.clone().addScaledVector(dir, len);
      const tgt = sTgt.clone().lerp(ROOM_CAM.camTgt, smooth(clamp((k - 0.25) / 0.75)));
      cam = { camPos: pos, camTgt: tgt, k: lerp(G, 1, k) }; camera.fov = lerp(40, 38, k);
      camera.near = lerp(0.002, 0.03, k); camera.far = lerp(4, 80, k);
      innerSky.material.uniforms.uA.value = 1 - smooth(clamp((k - 0.2) / 0.3));
      glassMat.uniforms.uA.value = lerp(0.35, 1, smooth(clamp((k - 0.2) / 0.4)));
      girl.root.visible = true; girl.root.position.set(1.15, 0, -1.55); girl.root.rotation.y = -0.35;
      girl.update(gt, { headYaw: -0.35, headDown: 0.25, happy: true, look: -0.6 });
      pet.root.visible = true; pet.root.position.set(0.95, DESK_Y, -0.3); pet.root.rotation.y = -0.6; pet.root.scale.setScalar(0.4);
      pet.update(gt, { yaw: 0.2, pitch: 0.1, look: -1 });
      keyG.rotation.x = -gt * 6 * Math.max(0, 1 - lt / 3.2);
      sparkRoom.visible = k > 0.6; petals.visible = k > 0.6;
      break;
    }
    case 'paw': {     // 家里的猫拍玻璃: 外面看 → 球里看 (巨大的爪子)
      camera.near = 0.01; camera.far = 80;
      setSun(new THREE.Vector3(0, 1.8, -0.5), new THREE.Vector3(4, 9, 6).normalize(), 3, 10);
      updateWindows(gt, 'all'); updateWinCats(gt, 'all', sc); kitUpdate(true);
      innerSky.material.uniforms.uA.value = 0; glassMat.uniforms.uA.value = 0.9;
      const CL = [0.35, 0.7, 1.0, 1.25, 1.5, 1.7];
      const tap = Math.max(...CL.map(c => Math.exp(-(((lt - c + 0.04) / 0.09) ** 2))));
      const lastHit = Math.max(-9, ...CL.filter(c => c <= lt)), since = lt - lastHit;
      pet.root.visible = true; pet.root.position.set(0.66, DESK_Y, -0.42); pet.root.rotation.y = -Math.PI / 2 - 0.15; pet.root.scale.setScalar(0.4);
      pet.update(gt, { tiptoe: 0.8, pitch: -0.15, yaw: -0.1, eyes: 'normal', look: -0.4, lookY: -0.6, ears: 0, mouth: lt > 1.75 ? 'o' : 'w' });
      pet.raw.legs[1].rotation.x = -1.35 - 0.5 * tap; pet.raw.legs[1].scale.y = 1.8;
      girl.root.visible = true; girl.root.position.set(1.25, 0, -1.6); girl.root.rotation.y = -0.6;
      girl.update(gt, { headYaw: -0.4, happy: true, headDown: 0.1, nod: true });
      // 球里的猫: 被吓到, 抬头看
      crowd.forEach((c, i) => { const towards = Math.atan2(toTown(pet.root.position).x - c.root.position.x, toTown(pet.root.position).z - c.root.position.z);
        c.root.rotation.y = towards; c.root.position.y = since < 0.25 ? 0.35 * Math.sin(Math.PI * since / 0.25) * ((i % 3) ? 1 : 0.5) : 0;
        c.update(gt + i, { pitch: -0.55, ears: since < 0.4 ? 0.9 : 0.3, tilt: 0.1 * Math.sin(gt * 3 + i) }); });
      if (lt < 1.55) { camera.fov = 30; cam = { camPos: new THREE.Vector3(-1.95, 2.4, 2.25), camTgt: new THREE.Vector3(0.35, 1.95, -0.45), k: 1 }; }
      else {
        const ph = toTown(pet.raw.headPivot.getWorldPosition(new THREE.Vector3())), d = new THREE.Vector3(ph.x, 0, ph.z).normalize();
        camera.near = 0.002; camera.far = 6; camera.fov = 50;
        const sh = since < 0.15 ? 0.5 * (1 - since / 0.15) : 0;
        cam = townCam(d.clone().multiplyScalar(-4).add(new THREE.Vector3(sh * Math.sin(gt * 60), 19 + sh, 0)), ph.clone().add(new THREE.Vector3(0, -4, 0)));
        L(() => { const u = lt - 1.55; pill('地震了？！', 540, 520, 54, '#ffffff', RED, u); });
      }
      L(() => { if (since < 0.3 && lt < 1.55) { v3.set(0.38, 2.0, -0.4).project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; txt('叮', x, y - 40 - 60 * since, 54 * back(since / 0.12), '#ffffff', SKY, 10); } });
      sparkRoom.visible = true; petals.visible = true;
      break;
    }
    case 'reply': {   // 她学猫叫 → 猫愣住看镜头 → 回她一声“喵！”
      camera.near = 0.01; camera.far = 80;
      setSun(new THREE.Vector3(0, 1, -0.5), new THREE.Vector3(4, 9, 6).normalize(), 5, 12);
      glassMat.uniforms.uA.value = 1; innerSky.material.uniforms.uA.value = 0;
      hemi.color.set('#ffe9de');
      updateWindows(gt, 'all'); updateWinCats(gt, 'all', sc); kitUpdate(true);
      sparkRoom.visible = true; petals.visible = true;
      const rg = singAt(gt, n => n.who === 'girl'), rp = singAt(gt, n => n.who === 'pet');
      girl.root.visible = true; girl.root.position.set(1.35, 0, -1.55); girl.root.rotation.y = -0.55;
      girl.update(gt, { headYaw: 0.3, happy: lt > 2.2, headDown: 0.15, look: 0.6, talk: !!rg.n, tilt: rg.n ? 0.15 : 0 });
      pet.root.visible = true; pet.root.position.set(0.85, DESK_Y, -0.5); pet.root.rotation.y = 0.5; pet.root.scale.setScalar(0.34);
      const frz = lt > 1.05 && lt < 2.0;
      const hop = rp.n ? 0.25 * Math.sin(Math.PI * clamp(rp.a / 0.4)) : 0;
      pet.update(gt, frz ? { eyes: 'dot', ears: 0.9, yaw: 0, pitch: 0, tilt: 0, mouth: 'o' }
        : lt < 1.05 ? { yaw: 0.9, pitch: -0.1, look: 1, ears: lt > 0.3 ? 0.0 : 0, tilt: 0.25 * smooth(clamp((lt - 0.4) / 0.3)) }
        : { sing: rp.v, eyes: 'happy', yaw: 0.6, pitch: -0.15, dropY: hop, tilt: 0.1 * Math.sin(gt * 4) });
      if (rp.n) singers.push({ obj: pet.raw.headPivot, v: rp.v, n: rp.n, size: 1.1 });
      if (lt < 1.05) { camera.fov = 34; cam = { camPos: new THREE.Vector3(-0.75, 3.0, 1.9), camTgt: new THREE.Vector3(1.3, 2.65, -1.55), k: 1 };
        L(() => { if (rg.n || lt > 0.3) { const [x, y] = proj(girl.root, [0, 3.55, 0]); pill('喵～', x - 60, y, 56, '#ffffff', PINK, lt - 0.3); } }); }
      else if (lt < 2.0) { camera.fov = 30; const z = smooth(clamp((lt - 1.05) / 0.25)); cam = { camPos: new THREE.Vector3(lerp(2.15, 1.9, z), lerp(2.35, 2.2, z), lerp(1.75, 1.35, z)), camTgt: new THREE.Vector3(0.85, 1.85, -0.5), k: 1 };
        L(() => { const [x, y] = proj(pet.raw.headPivot, [0.6, 1.5, 0]); txt('？！', x, y, 110 * back(clamp((lt - 1.1) / 0.25)), '#ffe14a', '#c23f74', 14); }); }
      else { camera.fov = 38; cam = { camPos: new THREE.Vector3(0.1, 2.65, 4.6), camTgt: new THREE.Vector3(0.6, 2.15, -0.9), k: 1 };
        hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 2.0) * 0.5 + i / 12) % 1; h.position.set(1.0 + Math.sin(i * 2.1) * 0.8, 1.9 + u * 1.8, -0.7 + Math.cos(i) * 0.3); h.scale.setScalar(0.2 * Math.sin(Math.PI * u) + 0.01); }); }
      break;
    }
    case 'why': {
      room.visible = false; globeRoot.visible = false; base.visible = false; stage.visible = true; setSky('#a98ae0', '#d8c6f6');
      camera.near = 0.05; camera.far = 900;
      setSun(new THREE.Vector3(0, 0, 40), new THREE.Vector3(4, 9, 6).normalize(), 6, 12);
      hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.2;
      pet.root.visible = true; pet.root.position.set(0, 0, 40); pet.root.scale.setScalar(1); pet.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      pet.update(gt, { dropY: (1 - bounce(lt / 0.7)) * 6, yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), mouth: lt > 1.2 && lt < 1.6 ? 'o' : 'w' });
      [['小猫找妈妈：喵', '#ffffff', INK], ['长大后，猫对猫：很少喵', '#ffffff', INK], ['猫对人：喵个不停', PINK, '#fff'], ['每只猫的喵声都不一样', '#ffffff', INK]]
        .forEach(([s, bg, fg], i) => L(() => pill(s, 540, 290 + i * 116, 42, bg, fg, lt - 0.3 - i * 0.7)));
      cam = { camPos: new THREE.Vector3(0, 2.1, 49.2), camTgt: new THREE.Vector3(0, 1.3, 40), k: 1 };
      break;
    }
    case 'back': {     // 真猫跳上桌, 踮脚, 唱给她听; 球里的窗户一扇扇重新亮
      camera.near = 0.03; camera.far = 80;
      setSun(new THREE.Vector3(0, 1, -0.5), new THREE.Vector3(4, 9, 6).normalize(), 5, 12);
      glassMat.uniforms.uA.value = 1; innerSky.material.uniforms.uA.value = 0;
      hemi.color.set('#ffe9de');
      updateWindows(gt - 1000, 'dim');
      { // 按 back 段的音符, 球里随机窗户一扇扇亮起来 (直接改颜色)
        const prog = clamp((lt - 1.0) / (dur - 1.4));
        WINS.forEach((w, i) => { const on = rng(i * 7 + 5)() < prog ? 1 : 0; glassI.setColorAt(i, _c.set(DIM[i % 4]).lerp(_c2.set('#ffe39a'), on)); });
        glassI.instanceColor.needsUpdate = true;
      }
      updateWinCats(gt, 'none'); crowdSing(false); kitUpdate(true);
      sparkRoom.visible = true; petals.visible = true;
      const r = singAt(gt, n => n.s === 'back');
      const j = clamp(lt / 0.6);
      pet.root.visible = true; pet.root.position.set(lerp(-1.9, 0.85, j), j < 1 ? lerp(0, DESK_Y, j) + Math.sin(Math.PI * j) * 0.6 : DESK_Y, lerp(0.4, -0.5, j)); pet.root.rotation.y = lerp(1.2, 0.5, smooth(clamp((lt - 0.6) / 0.5)));
      pet.root.scale.setScalar(0.34);
      const tip = smooth(clamp((lt - 0.9) / 0.3));
      pet.update(gt, { sing: r.v, tiptoe: tip, eyes: r.n && r.n.d > 0.8 && r.a > 0.3 ? 'happy' : 'normal', yaw: 0.25, pitch: -0.1, bob: bobOf(beat) });
      if (r.n) singers.push({ obj: pet.raw.headPivot, v: r.v, n: r.n, size: 1 });
      girl.root.visible = true; girl.root.position.set(1.35, 0, -1.55); girl.root.rotation.y = -0.55;
      girl.update(gt, { headYaw: 0.35, happy: lt > 2.2, headDown: 0.15, look: 0.6, reach: lt > dur - 1.4 });
      hearts.forEach((h, i) => { if (lt < 2.0) return; h.visible = true; const u = (lt * 0.4 + i / 12) % 1; h.position.set(0.9 + Math.sin(i * 2.1) * 0.9, 2.0 + u * 1.8, -0.4 + Math.cos(i) * 0.3); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
      keyG.rotation.x = 0;
      camera.fov = 38; cam = { camPos: new THREE.Vector3(0.0, 2.75, 5.4), camTgt: new THREE.Vector3(0.35, 2.2, -0.8), k: 1 };
      L(() => { if (lt > 1.6) { const [x, y] = proj(girl.root, [0, 3.45, 0]); pill('是你在唱呀', x, y, 40, PINK, '#fff', lt - 1.6); } });
      break;
    }
    case 'end': {      // 回到开场那扇窗
      updateWindows(gt, 'all'); updateWinCats(gt, 'all', sc); crowdSing(false); kitUpdate(true);
      camera.fov = 40; cam = hookCam(0.3 + 0.4 * smooth(lt / dur));
      break;
    }
  }
  camera.updateProjectionMatrix();
  return cam;
}

const SHAKE = { final: 0.012 };
const CUTS = { chase: [0.95], paw: [1.55], reply: [1.05, 2.0] };
window.renderAt = (gt) => {
  let i = SCN.length - 1; while (i > 0 && gt < SCN[i].start) i--;
  const sc = SCN[i], name = sc.name, dur = sc.dur, lt = gt - sc.start;
  labels = [];
  scene.updateMatrixWorld(true);
  const { camPos, camTgt, k } = setup(sc, lt, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (晃动幅度跟着当前世界的大小缩放)
  const beat = beatOf(sc, gt);
  const kick = sc.bpm && name !== 'back' ? 0.01 * Math.pow(1 - (beat % 1), 4) : 0;
  const punch = name === 'reveal' ? 0 : 0.12 * (1 - back(lt / 0.45));
  const push = 1 - (name === 'reveal' ? 0 : 0.05 * (lt / dur)) - punch - kick;
  const fin = SONG_NOTES[SONG_NOTES.length - 1];
  const sh = ((SHAKE[name] || 0) + (name === 'final' && gt > fin.t ? 0.025 : 0)) * k / G;
  const dir = camPos.clone().sub(camTgt);
  const pos = camTgt.clone().add(dir.multiplyScalar(push));
  const amp = 0.12 * k / (name === 'reveal' ? 3 : 1);
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * G * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * G * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(camTgt);
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  for (const p of [snowIn, sparkIn, starsIn, petals, sparkRoom]) p.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  // 唱歌的猫头上弹“喵”: 最多 3 个, 优先离镜头近的
  const pops = singers.map(s => ({ ...s, gt, a: gt - s.n.t, d: camera.position.distanceTo(s.obj.getWorldPosition(new THREE.Vector3())) })).sort((a, b) => a.d - b.d).slice(0, name === 'final' ? 3 : 2);
  pops.forEach(meowPop);
  if (name === 'hook') {
    const a = back((lt - 0.15) / 0.5);
    if (lt > 0.15) {
      ctx.save(); ctx.translate(540, 420); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
      ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.setLineDash([30, 18]); ctx.lineDashOffset = -lt * 60; ctx.stroke(); ctx.setLineDash([]);
      txt('假如全世界的猫咪', 0, -58, 72, INK); txt('都在唱圣诞歌', 0, 52, 88, RED); ctx.restore();
    }
  }
  if (name === 'end') {
    const a = back(clamp(lt / 0.6));
    ctx.save(); ctx.translate(540, 430); ctx.scale(a, a);
    txt('圣诞快乐，喵～', 0, 0, 96, '#ffffff', '#c23f74', 14); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.4) / 0.4);
    txt('Merry Christmas, meow~', 540, 540, 40, INK, '#ffffff', 8);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今晚听听你家猫唱的歌', 540, 1560, 60, '#ffe14a', '#6e3a3c', 12);
    ctx.globalAlpha = 1;
  }
  drawCaption(name, lt);
  for (const c of (CUTS[name] || [])) { const u = lt - c; if (u >= 0 && u < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - u / 0.12)})`; ctx.fillRect(0, 0, W, H); } }
  if (lt < 0.15 && i > 0 && name !== 'reveal') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCN.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
