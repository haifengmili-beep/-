// 《假如你家猫有了个金毛室友》 3D 科普版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeOwner, makeDog, makeRing, DOG } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 热情值起, 热情值止, 字幕, 英文, 新发现, 副作用]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'wag', 0, 15, '第1天：一见面就狂摇尾巴\n金毛天生友善，对陌生人也热情', 'Day 1: Nonstop tail wagging. Goldens are friendly, even with strangers.', '超级友善', '当不了看门狗'],
  [3.6, 'fetch', 15, 30, '第2天：什么都叼来送给猫\n金毛是“寻回犬”，嘴很轻，叼东西不咬坏', 'Day 2: Gifts for the cat! Retrievers carry things gently with a "soft mouth".', '寻回本能', '拖鞋全没了'],
  [3.6, 'water', 30, 45, '第3天：看见水就往里跳\n外层毛防水，天生爱游泳', 'Day 3: Sees water, jumps in. A water-repellent coat made for swimming.', '爱玩水', '猫被溅一身'],
  [3.4, 'shed', 45, 60, '第4天：家里到处是狗毛\n双层毛一年四季都掉，换季掉更多', 'Day 4: Fur everywhere. A double coat sheds all year, more in spring and fall.', '双层毛', '猫变金色了'],
  [3.6, 'nose', 60, 75, '第5天：猫躲哪儿都被找到\n鼻子很灵，常被训练成导盲犬、搜救犬', 'Day 5: No hiding! Great noses make goldens common guide and search dogs.', '超灵鼻子', '捉迷藏必输'],
  [3.4, 'big', 75, 88, '第6天：小奶狗长成大狗了\n成年金毛约25–34公斤，是猫的好几倍', 'Day 6: Puppy to big dog. Adults weigh about 25–34 kg, several cats\' worth.', '个子超大', '沙发被占了'],
  [3.8, 'love', 88, 100, '第7天：热情值爆表\n舔舔舔！这是金毛表达亲近的方式', 'Day 7: Maximum love. Licking is how a golden says "you\'re family".', '舔舔示好', '猫湿透了'],
  [4.6, 'why', 0, 0, '金毛为什么这么热情？\n它们生来就是要和人一起干活的狗', 'Bred in 19th-century Scotland to work with people — friendliness is in the genes.', '', ''],
  [4.8, 'back', 100, 100, '高冷的猫，最后也被焐热了\n金毛寿命约10–12年，好好陪它', 'Even the aloof cat warmed up. Goldens live about 10–12 years — cherish them.', '暖宝宝', '无'],
  [3.6, 'shop', 0, 0, '视频同款好物 · 橱窗见\n咬咬玩具记得在主人看着时玩哦', 'Featured items in my showcase. Supervise chew-toy play!', '', ''],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['金毛yyds', '猫：救命', '舔舔舔哈哈哈', '暖男本男', '我家金毛也这样', '猫的表情绝了', '+1', '涨知识了',
  '寻回犬原来是这个意思', 'awsl', '大狗狗好可爱', '猫：我忍', '热情过头了', '想养金毛了', '小裙子太可爱了', '求同款链接', '阿金的白外套好帅'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#e39a2a';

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
const vig = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig); gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(vig);
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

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
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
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
  for (const x of [-0.3, 3.1]) { const c = box(0.5, 2.5, 0.1, '#fff3a8', 0.05); c.position.set(x, 3.05, -3.22); room.add(c); curtains.push(c); }
  const sofaM = std('#7fc2e8');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#ffd27a', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.4); room.add(rug);
  // 狗窝
  const bed = mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.3, 32), std('#ff9db8')); bed.position.set(-2.6, 0.15, 1.6); room.add(bed);
  const pad = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.32, 32), std('#fff1c9')); pad.position.set(-2.6, 0.17, 1.6); room.add(pad);
}

// ------------------------------------------------------------------ 院子 (户外: 草地、篱笆、马卡龙小房子、云、充气泳池)
const yard = new THREE.Group(); scene.add(yard);
const clouds = []; let water;
{
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7fcf63'; g.fillRect(0, 0, w, h); const r = rng(4);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,150,60,0.35)' : 'rgba(190,240,140,0.35)'; g.fillRect(r() * w, r() * h, 3, 9); }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(14, 14);
  const g = mesh(new THREE.PlaneGeometry(120, 120), std('#ffffff', { map: grassTex }), false, true); g.rotation.x = -Math.PI / 2; yard.add(g);
  for (let x = -9; x <= 9; x += 0.7) { const p = box(0.16, 1.0, 0.1, '#ffffff', 0.04); p.position.set(x, 0.5, -4); yard.add(p); }
  for (const y of [0.35, 0.75]) { const rail = box(18.5, 0.1, 0.06, '#ffffff', 0.02); rail.position.set(0, y, -4.06); yard.add(rail); }
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9f80'], r = rng(21);
  for (let i = 0; i < 9; i++) {
    const x = -16 + i * 4 + r() * 1.2, z = -12 - r() * 4, hh = 2.2 + r() * 2.4, c = cols[i % cols.length];
    const b = box(2.8, hh, 2.6, c, 0.12); b.position.set(x, hh / 2, z); yard.add(b);
    const roof = mesh(new THREE.ConeGeometry(2.2, 1.4, 4), std(['#e8588a', '#8464c4', '#468cd6'][i % 3])); roof.rotation.y = Math.PI / 4; roof.position.set(x, hh + 0.7, z); yard.add(roof);
    for (let k = 0; k < 2; k++) { const wdw = box(0.5, 0.6, 0.05, '#ffffff', 0.04); wdw.position.set(x - 0.6 + k * 1.2, hh * 0.6, z + 1.31); yard.add(wdw); }
  }
  for (const [x, z] of [[-6, -6], [6.5, -6.5], [-3.5, -8], [3.5, -7.5]]) {
    const tr = mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4, 10), std('#b98252')); tr.position.set(x, 0.7, z); yard.add(tr);
    const lf = box(1.6, 1.5, 1.6, '#4fb66a', 0.35); lf.position.set(x, 2.0, z); yard.add(lf);
    const lf2 = box(1.0, 0.9, 1.0, '#6fd086', 0.3); lf2.position.set(x + 0.2, 2.9, z); yard.add(lf2);
  }
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(); const m = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 });
    for (const [dx, dy, s] of [[0, 0, 1.6], [1.0, -0.2, 1.1], [-1.0, -0.25, 1.2], [0.4, 0.45, 1.0]]) { const b = mesh(rbox(s, s * 0.7, s * 0.8, 0.25), m, false, false); b.position.set(dx, dy, 0); c.add(b); }
    c.userData = { x0: -20 + i * 7.5, y: 8 + (i % 3) * 2.2, z: -24 - (i % 2) * 6, sp: 0.35 + (i % 3) * 0.12 };
    yard.add(c); clouds.push(c);
  }
  // 充气泳池
  const pool = new THREE.Group(); yard.add(pool); yard.userData.poolG = pool;
  const ring = mesh(new THREE.TorusGeometry(1.35, 0.28, 16, 40), std('#ff8fb1', { roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.set(0.1, 0.28, 0.2); pool.add(ring);
  const ring2 = mesh(new THREE.TorusGeometry(1.35, 0.2, 16, 40), std('#ffe07a', { roughness: 0.4 })); ring2.rotation.x = Math.PI / 2; ring2.position.set(0.1, 0.68, 0.2); pool.add(ring2);
  water = mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.66, 40), std('#6fd0f2', { roughness: 0.15, emissive: new THREE.Color('#5bc4ea'), emissiveIntensity: 0.25, transparent: true, opacity: 0.92 }), false, true);
  water.position.set(0.1, 0.33, 0.2); pool.add(water);
  yard.userData.pool = ring.position;
}

// ------------------------------------------------------------------ 道具: 叼来的礼物 / 纸箱 / 狗毛 / 水花
function gift(kind) {
  const g = new THREE.Group();
  if (kind === 'slipper') { const a = box(0.3, 0.1, 0.6, '#ff8fb1', 0.05); a.position.y = 0.05; g.add(a); const b = box(0.32, 0.12, 0.26, '#ffffff', 0.05); b.position.set(0, 0.14, 0.12); g.add(b); }
  if (kind === 'ring') { const r_ = makeRing(0.3); r_.rotation.x = Math.PI / 2; r_.position.y = 0.07; g.add(r_); }
  if (kind === 'ball') { const b = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#ffd34d', { roughness: 0.5 })); b.position.y = 0.2; g.add(b);
    const s = mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 24), std('#ff6f8f')); s.position.y = 0.2; s.rotation.y = 0.6; g.add(s); }
  if (kind === 'sock') { const a = box(0.18, 0.4, 0.18, '#9fc8f2', 0.06); a.position.y = 0.2; g.add(a); const b = box(0.18, 0.16, 0.34, '#9fc8f2', 0.06); b.position.set(0, 0.08, 0.1); g.add(b);
    const st_ = box(0.2, 0.06, 0.2, '#ffffff', 0.02); st_.position.y = 0.34; g.add(st_); g.rotation.z = Math.PI / 2; }
  if (kind === 'fish') { const a = box(0.42, 0.18, 0.12, '#f59a7a', 0.06); a.position.y = 0.12; g.add(a); const t = mesh(new THREE.ConeGeometry(0.12, 0.18, 4), std('#f59a7a')); t.rotation.z = Math.PI / 2; t.position.set(-0.28, 0.12, 0); g.add(t); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(g); return g;
}
const gifts = ['slipper', 'ring', 'sock', 'fish'].map(gift);
const mouthBall = makeRing(0.3); mouthBall.position.set(0, -0.3, -0.12);
const boxes = [], lids = [];
for (let i = 0; i < 3; i++) {
  const b = new THREE.Group(); scene.add(b);
  const m = box(1.1, 0.9, 1.0, '#d9a86c', 0.05); m.position.y = 0.45; b.add(m);
  const tape = box(0.2, 0.02, 1.02, '#f2d39b', 0.01); tape.position.y = 0.905; b.add(tape);
  const lid = box(1.16, 0.1, 1.06, '#e3b57c', 0.04); scene.add(lid); lids.push(lid);
  boxes.push(b);
}
const tufts = []; { const m = std(DOG.light), m2 = std(DOG.fur); for (let i = 0; i < 90; i++) { const t = mesh(rbox(0.1, 0.06, 0.1, 0.03), i % 2 ? m : m2); scene.add(t); tufts.push(t); } }
const drops = []; { const m = std('#9fe2fa', { emissive: new THREE.Color('#7fd0f2'), emissiveIntensity: 0.4, roughness: 0.1 }); for (let i = 0; i < 70; i++) { const d = mesh(new THREE.SphereGeometry(0.06, 10, 8), m, false, false); scene.add(d); drops.push(d); } }
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCat(); scene.add(cat.root);
const dog = makeDog(); scene.add(dog.root);
dog.mouthSlot.add(mouthBall);
cat.setDress(true);
const person = makeOwner(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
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
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , skill, side] = sc;
  if (!skill) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('金毛热情值', x, y, 46, '#fff', INK, 8, 'left');
  txt('G O L D E N   L O V E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`新发现: ${skill}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 250, 48, 24); ctx.fill();
  txt(isBack ? '成了好朋友' : '+1 金毛冷知识', x + 125, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  lines.forEach((l, i) => {
    const u = lt - i * 0.12; if (u <= 0) return;
    let fs = i === 0 ? 70 : 58; ctx.font = `${fs}px ${FONT}`;
    while (fs > 36 && ctx.measureText(l).width > 1010) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
    txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14);
  });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.love], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.8), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 44; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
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
const hide = o => { o.visible = false; };

function setup(name, lt, dur, gt) {
  room.visible = true; yard.visible = false; stage.visible = false; yard.userData.poolG.visible = true;
  cat.root.visible = dog.root.visible = person.root.visible = false;
  gifts.forEach(hide); boxes.forEach(hide); lids.forEach(hide); tufts.forEach(hide); drops.forEach(hide); hearts.forEach(hide);
  mouthBall.visible = false; dog.setJacket(!['water', 'shed'].includes(name));
  for (const o of [cat.root, dog.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  vig.uniforms.uVig.value = 0.22; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.7 + i * 2); });
  clouds.forEach(c => { const u = c.userData; c.position.set(((u.x0 + gt * u.sp + 25) % 50) - 25, u.y + 0.2 * Math.sin(gt + u.x0), u.z); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(-1.3, 0, 0); dog.root.rotation.y = 0.45;
      dog.update(gt, { wag: 0.9, hop: 0.6, yaw: 0.3 * Math.sin(lt * 1.7) });
      cat.root.position.set(0.75, 0, 0.6); cat.root.rotation.y = -1.15;
      cat.update(gt, { yaw: 0.45 + 0.25 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), look: -0.6 });
      person.root.position.set(0.05, 0, -1.7); person.update(lt, { salute: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'wag': {
      dog.root.position.set(-1.25, 0, 0.1); dog.root.rotation.y = 0.55;
      dog.update(gt, { dropY: drop(lt), wag: lerp(0.6, 1.6, smooth(lt / 1.5)), hop: lt > 0.8 ? 0.4 : 0, yaw: 0.2, tilt: 0.25 * Math.sin(lt * 2) });
      cat.root.position.set(0.9, 0, 0.7); cat.root.rotation.y = -1.15;
      cat.update(gt, { yaw: 0.3, look: -0.8, ears: lt > 1 ? 0.5 : 0, eyes: lt > 1.6 ? 'dot' : 'normal', mouth: lt > 1.6 ? 'o' : 'w' });
      camPos = [0.3, 2.3, 10.5]; camTgt = [0, 1.3, 0];
      L(() => { const [x, y] = proj(dog.tailBase, [0, 1.0, 0]); pill('摇尾巴 ×100', 620, 470, 44, GOLD, '#fff', lt - 0.9); });
      L(() => pop('好热情！', 760, 520, 76, PINK, lt - 1.6));
      L(() => pill('对小偷也摇尾巴…', 540, 1250, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 2.2));
      break;
    }
    case 'fetch': {
      const k = (lt * 0.9) % 1, trip = Math.floor(lt * 0.9);   // 来回叼东西
      const go = k < 0.5 ? smooth(k / 0.5) : 1 - smooth((k - 0.5) / 0.5);
      dog.root.position.set(lerp(-2.2, -1.05, go), 0, lerp(-0.2, 0.2, go)); dog.root.rotation.y = k < 0.5 ? 1.0 : -2.0;
      dog.update(gt, { walk: 1, wag: 1.1, yaw: 0.1 });
      mouthBall.visible = k < 0.45;
      cat.root.position.set(1.05, 0, 0.5); cat.root.rotation.y = -1.2;
      cat.update(gt, { yaw: 0.35, pitch: 0.25, look: -0.5, tilt: 0.2 * Math.sin(lt * 1.5), eyes: lt > 2.4 ? 'happy' : 'normal' });
      const spots = [[0.55, 0.95, 0.3], [0.2, 1.2, 0], [0.75, 1.45, 1.2], [0.4, 0.55, 2.0]];
      gifts.forEach((g_, i) => {
        const t0 = 0.4 + i * 0.75; if (lt < t0) return;
        g_.visible = true; const [x, z, ry] = spots[i];
        g_.position.set(x, (1 - bounce((lt - t0) / 0.5)) * 1.6, z); g_.rotation.y = ry;
      });
      camPos = [0.1, 2.3, 10.2]; camTgt = [0, 1.0, 0.3];
      ['拖鞋', '咬咬圈', '袜子', '小鱼'].forEach((s, i) => L(() => { const [x, y] = proj(gifts[i], [0, 0.4, 0]); pop(s, x, y - 20, 42, GOLD, lt - 0.5 - i * 0.75); }));
      L(() => pill('Retriever = 把东西叼回来', 540, 470, 44, SKY, '#fff', lt - 0.3));
      L(() => pill('嘴很“软”', 300, 1250, 42, PINK, '#fff', lt - 1.8));
      void trip;
      break;
    }
    case 'water': {
      room.visible = false; yard.visible = true; setSky('#5fa9f0', '#c9ecff');
      const P = yard.userData.pool, j = smooth((lt - 0.5) / 0.7);
      const inPool = lt > 1.2;
      const jx = lerp(-2.6, P.x, j), jz = lerp(0.6, P.z, j), arc = 1.9 * Math.sin(Math.PI * clamp((lt - 0.5) / 0.7));
      dog.root.position.set(jx, inPool ? -0.4 + 0.05 * Math.sin(gt * 6) : arc, jz); dog.root.rotation.y = inPool ? 0.4 * Math.sin(lt * 1.5) : 1.4;
      dog.update(gt, { wag: 1.2, walk: lt < 0.5 ? 1 : inPool ? 0.6 : 0, eyes: inPool ? 'happy' : 'normal', pitch: inPool ? 0 : -0.2 });
      cat.root.position.set(1.95, 0, 1.45); cat.root.rotation.y = -1.3;
      const wet = lt > 1.45;
      cat.update(gt, { yaw: 0.35, look: -0.6, ears: wet ? 1 : 0, eyes: wet ? 'dot' : 'normal', mouth: wet ? 'flat' : 'w' });
      const r = rng(77);
      drops.forEach((d, i) => {
        const t0 = 1.2 + (i % 2) * 0.05 + (i > 50 ? 0.9 + r() * 1.2 : 0), a = r() * Math.PI * 2, sp = 1.2 + r() * 2.2, vy = 3 + r() * 3;
        const tau = lt - t0; if (tau < 0) { r(); return; }
        const y = 0.6 + vy * tau - 4.9 * tau * tau; if (y < 0) return;
        const dir = i % 4 === 0 ? 0.25 : a;   // 一部分专门溅向猫
        d.visible = true; d.position.set(P.x + Math.cos(dir) * sp * tau * (i % 4 === 0 ? 1.4 : 1), y, P.z + Math.sin(dir) * sp * tau * 0.6 + (i % 4 === 0 ? 0.6 * tau : 0));
      });
      camPos = [1.0, 3.0, 11]; camTgt = [0.85, 1.0, 0.3];
      L(() => pop('扑通！', 540, 560, 100, SKY, lt - 1.2));
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('喵！？', x - 40, y, 56, PINK, lt - 1.5); });
      L(() => pill('外层防水  内层保暖', 540, 1250, 42, SKY, '#fff', lt - 2.0));
      break;
    }
    case 'shed': {
      dog.root.position.set(-0.6, 0, 0); dog.root.rotation.y = 0.3;
      const sh = lt > 0.4 && lt < 2.2 ? 1 : 0;
      dog.update(gt, { shake: sh, wag: 1.0, eyes: sh ? 'happy' : 'normal' });
      cat.root.position.set(1.25, 0, 0.8); cat.root.rotation.y = -1.15;
      cat.update(gt, { yaw: 0.4, look: -0.4, eyes: lt > 1.2 ? 'half' : 'normal', mouth: lt > 1.2 ? 'flat' : 'w', ears: lt > 1.2 ? 0.6 : 0 });
      person.root.position.set(0.75, 0, -1.9); person.root.rotation.y = -0.15; person.update(lt, { shock: lt > 1.6, headYaw: -0.25 });
      const r = rng(55);
      tufts.forEach((tf, i) => {
        const t0 = 0.4 + r() * 1.8, a = r() * Math.PI * 2, sp = 1.2 + r() * 2.0, vy = 1.5 + r() * 2.5;
        const onCat = i < 14;
        const tau = lt - t0; if (tau < 0) return;
        tf.visible = true;
        if (onCat) {   // 落在猫背上
          const k = smooth(tau / 0.9);
          tf.position.set(lerp(-0.6, 1.55 + (r() - 0.5) * 0.7 - 0.25, k), lerp(1.2, 0.95 + r() * 0.1, k) + 1.2 * Math.sin(Math.PI * k), lerp(0, 0.8 + (r() - 0.5) * 0.9 - 0.3, k));
          tf.rotation.set(0, i, 0); return;
        }
        const fall = Math.max(0.03, 1.2 + vy * tau - 1.6 * tau * tau);   // 慢慢飘落
        tf.position.set(-0.6 + Math.cos(a) * sp * Math.min(tau, 1.6) + 0.15 * Math.sin(gt * 2 + i), fall, Math.sin(a) * sp * 0.8 * Math.min(tau, 1.6));
        tf.rotation.set(gt * 2 + i, gt * 3 + i, 0);
      });
      camPos = [0, 2.5, 11.5]; camTgt = [0, 1.3, 0];
      L(() => pop('甩甩甩～', 330, 470, 84, GOLD, lt - 0.5));
      L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); pop('阿嚏！', clamp(x, 160, 900), y, 56, LAV, lt - 1.7); });
      L(() => pill('换毛季 = 春秋', 540, 1250, 42, GOLD, '#fff', lt - 2.1));
      break;
    }
    case 'nose': {
      const bx = [-0.4, 0.85, 2.1];
      boxes.forEach((b, i) => { b.visible = true; b.position.set(bx[i], 0, 0.5); b.rotation.y = 0.1 * (i - 1); });
      const reveal = smooth((lt - 2.3) / 0.4);
      lids.forEach((l, i) => {
        l.visible = true;
        if (i === 2 && lt > 2.3) { const u = lt - 2.3; l.position.set(bx[i] + 0.8 * u, 0.95 + 3 * u - 4.9 * u * u, 0.5); l.rotation.set(0, 0, -u * 6); }
        else l.position.set(bx[i], 0.95, 0.5), l.rotation.set(0, 0.1 * (i - 1), 0);
      });
      const sx = lerp(-2.4, 0.45, smooth(lt / 2.2));
      dog.root.position.set(sx, 0, -0.75); dog.root.rotation.y = Math.PI / 2 - 0.25;
      dog.update(gt, { walk: lt < 2.2 ? 0.8 : 0, pitch: lt < 2.2 ? 0.45 + 0.08 * Math.sin(gt * 18) : -0.1, wag: lt > 2.3 ? 1.5 : 0.5, pant: lt > 2.3, yaw: lt < 2.2 ? 0.2 * Math.sin(lt * 4) : 0.6, eyes: lt > 2.5 ? 'happy' : 'normal' });
      cat.root.position.set(bx[2], lerp(-1.4, 0.55, back(clamp((lt - 2.3) / 0.45))), 0.55); cat.root.scale.setScalar(0.62); cat.root.rotation.y = -1.1;
      cat.update(gt, { eyes: 'dot', mouth: 'o', ears: 1, yaw: 0.5 });
      if (lt < 2.3) cat.root.visible = false;
      camPos = [0.4, 2.7, 10.8]; camTgt = [0.4, 0.9, 0];
      L(() => {   // 气味线: 从纸箱飘向鼻子
        if (lt > 2.3) return;
        const [nx, ny] = proj(dog.headPivot, [0, 0.3, 1.0]), [tx, ty] = projW(bx[2], 1.0, 0.5);
        ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = `rgba(120,215,150,${0.85 - k * 0.2})`; ctx.beginPath();
          for (let s = 0; s <= 24; s++) { const u = s / 24; const x = lerp(tx, nx, u), y = lerp(ty, ny, u) + 18 * Math.sin(u * 12 - gt * 8 + k * 2) + (k - 1) * 26; s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
      });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.2, 0.5]); if (lt < 2.2) pop('嗅嗅…', x, y, 52, MINT, lt - 0.3); });
      L(() => pop('找到了！', 540, 560, 96, PINK, lt - 2.4));
      L(() => pill('嗅觉 ≫ 人类', 760, 1250, 42, MINT, '#fff', lt - 1.0));
      break;
    }
    case 'big': {
      room.visible = false; yard.visible = true; setSky('#5fa9f0', '#c9ecff');
      yard.userData.poolG.visible = false;
      const g = smooth((lt - 0.7) / 1.3);
      dog.root.position.set(-0.7, 0, -0.2); dog.root.rotation.y = 0.35; dog.root.scale.setScalar(lerp(0.5, 1.45, g) * (1 + 0.04 * Math.sin(clamp((lt - 2.0) / 0.4) * Math.PI)));
      dog.update(gt, { wag: 0.9, hop: lt < 0.7 ? 0.8 : 0, yaw: 0.3, pitch: 0.1, dropY: lt < 0.7 ? drop(lt) : 0 });
      cat.root.position.set(1.2, 0, 1.6); cat.root.scale.setScalar(0.8); cat.root.rotation.y = -1.2;
      cat.update(gt, { pitch: -0.45 * g, yaw: 0.3, eyes: g > 0.6 ? 'dot' : 'normal', mouth: g > 0.6 ? 'o' : 'w', look: -0.5, lookY: -1 });
      camPos = [0.3, 3.0, 14]; camTgt = [0.2, 2.0, 0];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.3, 0]); pill(g < 0.5 ? '2个月 ≈ 5kg' : '成年 ≈ 25–34kg', Math.max(x, 620), Math.max(y, 420), 44, GOLD, '#fff', lt - 0.2); });
      L(() => { const [x, y] = proj(cat.root, [0, 3.0, 0]); pill('猫 ≈ 4kg', x, y, 40, PINK, '#fff', lt - 1.0); });
      L(() => pop('（快进版）', 540, 1310, 40, LAV, lt - 0.4));
      break;
    }
    case 'love': {
      dog.root.position.set(-1.05, 0, -0.1); dog.root.rotation.y = 0.95;
      const lick = lt > 0.4 ? 1 : 0;
      dog.update(gt, { lick, wag: 1.8, eyes: 'happy', pitch: 0.15, hop: 0.2 });
      cat.root.position.set(1.15, 0, 0.6); cat.root.rotation.y = -1.25;
      const melt = lt > 2.4;
      cat.update(gt, { eyes: melt ? 'happy' : 'half', mouth: melt ? 'w' : 'flat', ears: melt ? 0 : 0.9, yaw: 0.25 + 0.15 * Math.sin(gt * 9), tilt: 0.25 });
      hearts.forEach((h, i) => { if (lt < 0.6) return; h.visible = true; const u = (lt * 0.55 + i / 16) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 2.0, 0.6 + u * 3.6, 0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.3, 2.1, 8.0]; camTgt = [0.2, 1.4, 0];
      L(() => pop('舔', 300 + 40 * Math.sin(gt * 9), 700, 110, PINK, lt - 0.5));
      L(() => pop('舔', 760, 820 + 30 * Math.sin(gt * 9), 96, PINK, lt - 1.0));
      L(() => pop('舔！', 520, 560, 130, '#ff3d6e', lt - 1.5));
      L(() => pop('热情值 MAX', 540, 1280, 72, GOLD, lt - 2.4));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.scale.setScalar(0.9); dog.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      dog.update(gt, { dropY: drop(lt), wag: 1.0, yaw: -0.3 * Math.sin(lt * 1.3), tilt: 0.2 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      mouthBall.visible = lt > 0.9;
      ['19世纪 · 苏格兰培育', '任务：把打到的水鸟叼回来', '要听人指挥 → 好训练', '要和人合作 → 天生亲人']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.6]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {
      hemi.color.set('#ffe6d6'); sun.color.set('#ffe2c4');
      dog.root.position.set(0.25, 0, 0.1); dog.root.rotation.y = 0.35;
      dog.update(gt, { lie: 1, wag: 0.35, pant: false, eyes: lt > 1.5 ? 'happy' : 'normal', yaw: 0.25, pitch: 0.1 });
      // 猫趴在金毛背上
      const sit = back(clamp((lt - 0.3) / 0.6));
      cat.root.scale.setScalar(0.6); cat.root.rotation.y = 1.35 + 0.1 * Math.sin(lt);
      cat.root.position.set(-0.05, lerp(3, 0.97, sit), -0.6);
      cat.update(gt, { eyes: lt > 1.2 ? 'happy' : 'normal', yaw: -0.6 + 0.15 * Math.sin(lt * 1.1), tilt: 0.2 });
      person.root.position.set(1.45, 0, -0.9); person.root.rotation.y = -0.75; person.update(lt, { reachL: true, headYaw: -0.25 });
      hearts.forEach((h, i) => { if (i > 11) return; h.visible = true; const u = (lt * 0.35 + i / 12) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.8 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.3, 2.3, 9.2]; camTgt = [0, 1.15, 0];
      L(() => { const [x, y] = proj(cat.root, [0, 4.6, 0]); pop('呼噜呼噜', x, y, 50, PINK, lt - 1.4); });
      L(() => pill('大暖宝 ✓', 760, 1260, 42, GOLD, '#fff', lt - 2.2));
      break;
    }
    case 'shop': {
      room.visible = false; stage.visible = true; stage.material.color.set('#ffd98a'); setSky('#ffb3cf', '#ffe3ec');
      dog.root.scale.setScalar(0.85); dog.root.position.set(-1.35, 0, -0.3); dog.root.rotation.y = 0.45 + 0.12 * Math.sin(lt * 1.3);
      dog.update(gt, { dropY: drop(lt), wag: 1.3, pant: false, yaw: 0.15 * Math.sin(lt * 1.6), tilt: 0.1 * Math.sin(lt * 2) });
      mouthBall.visible = true;
      cat.root.scale.setScalar(0.78); cat.root.position.set(0.55, 0, 0.6); cat.root.rotation.y = -1.35 + 0.12 * Math.sin(lt * 1.4);
      cat.update(gt, { dropY: drop(Math.max(0, lt - 0.25)), hop: lt > 1 ? 0.4 : 0, eyes: 'happy', yaw: 0.45 + 0.15 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.4) });
      camPos = [0, 2.0, 9.6]; camTgt = [0, 1.35, 0];
      L(() => pill('视频同款好物', 540, 300, 56, PINK, '#fff', lt - 0.1));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 2.0, 0]); pill('粉色仿羊绒蓬蓬裙', x + 10, y, 40, '#ef8f86', '#fff', lt - 0.7); });
      L(() => { const [x, y] = proj(dog.bodyPivot, [0, 1.9, -0.6]); pill('中大型犬拉链外套', x - 30, Math.min(y, 760), 40, '#263a6e', '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(mouthBall, [0, -0.45, 0]); pill('耐咬弹力圈', x, y + 40, 40, SKY, '#fff', lt - 1.7); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.scale.setScalar(0.72); dog.root.position.set(-0.95, 0, 0); dog.root.rotation.y = 0.5 + 0.15 * Math.sin(lt * 1.2);
      dog.update(gt, { wag: 1.2, hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2) });
      cat.root.scale.setScalar(0.62); cat.root.position.set(0.45, 0, 0.4); cat.root.rotation.y = -1.2 + 0.15 * Math.sin(lt * 1.3);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.45 + 0.2 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  if (name !== 'back') sun.color.set('#fff0e0');
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { love: 0.02 };
const XSHIFT = { why: 0, end: 0.15, shop: 0.1, water: 0.25, back: 0.2, title: 0.35 };
const ZOOM = { love: 2.05, end: 1.4, why: 1.3, shop: 1.8 }, LIFT = { end: 0, why: 0.35, title: 0.2 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 大场面震屏
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'water' && lt > 1.2 && lt < 1.6) sh += 0.06;
  if (name === 'big' && lt > 1.9 && lt < 2.4) sh += 0.08;
  if (name === 'wag' && lt < 0.9 && lt > 0.45) sh += 0.05;
  const far = ZOOM[name] ?? 1.6;
  camTgt[1] += LIFT[name] ?? 0.45;
  const xs = XSHIFT[name] ?? 0.5; camTgt[0] += xs; camPos[0] += xs;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push * far));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如你家猫', 0, -58, 76, INK); txt('有了个金毛室友', 0, 52, 88, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 560, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('金毛：会把快乐叼回家的大狗', 540, 560, 64, '#ffffff', '#c23f74', 12);
    txt('你家猫和狗处得好吗？', 540, 690, 58, INK, '#ffffff', 10);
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
