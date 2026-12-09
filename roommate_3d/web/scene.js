// 《假如你家小猫来了个小土松室友》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makeOwner, makeTusong, TUS } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 亲密度起, 亲密度止, 字幕, 英文, 新发现, 副作用]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'arrive', 0, 10, '第1天：家里来了个毛球室友\n土松是中华田园犬里的长毛型', 'Day 1: A fluffball moves in. A "Tusong" is a long-haired Chinese native dog.', '毛球室友', '猫炸毛了'],
  [3.4, 'sniff', 10, 22, '第2天：凑过去闻一闻\n狗靠闻气味打招呼，猫更想先保持距离', 'Day 2: A friendly sniff. Dogs greet by smell; cats prefer some distance first.', '闻闻打招呼', '鼻子挨了一爪'],
  [3.6, 'tail', 22, 35, '第3天：尾巴语言不通\n狗摇尾巴多是兴奋，猫用力甩尾巴是烦了', 'Day 3: Lost in translation. A wagging dog is excited; a lashing cat tail means annoyed.', '尾巴语言', '互相误会'],
  [3.4, 'food', 35, 46, '第4天：偷吃猫粮\n猫粮蛋白质和脂肪更高，狗不适合常吃', "Day 4: Stealing cat food. It's richer in protein and fat — not for dogs to eat often.", '猫粮好香', '被主人没收'],
  [3.4, 'guard', 46, 60, '第5天：门外一有动静就叫\n土松警觉性高，是传统的看家狗', 'Day 5: Barks at every sound outside. Tusongs are alert, traditional guard dogs.', '看家护院', '猫被吓上架子'],
  [3.4, 'shed', 60, 72, '第6天：换毛季，满屋都是毛\n土松是双层毛，春秋换毛要勤梳', 'Day 6: Shedding season. A double coat needs frequent brushing in spring and autumn.', '毛毛团', '猫爱上了毛团'],
  [3.8, 'zoom', 72, 90, '第7天：一起满屋跑酷\n狗每天要运动，猫也需要每天玩耍', 'Day 7: Zoomies together. Dogs need daily exercise, and cats need daily play.', '骑狗兜风', '拖鞋全飞了'],
  [4.6, 'why', 0, 0, '猫和狗能做朋友吗？\n能！关键是慢慢认识、互相给空间', 'Can cats and dogs be friends? Yes — with slow introductions and space for each.', '', ''],
  [4.8, 'back', 90, 100, '第8天：睡在一起了\n不说同一种“语言”，也能互相陪伴', "Day 8: Sleeping together. Different 'languages', same couch buddies.", '毛毛枕头', '无'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['猫：放我下来', '土松冲鸭', '骑狗的猫', '哈哈哈哈哈', '这是什么神仙室友', '+1', '涨知识了', '我家也是猫狗双全',
  'awsl', '毛毛快递', '猫：我忍', '跑酷之王', '想养土松了', '土松yyds', '猫狗一家亲'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#e39a2a', ORANGE = '#ec8a3a';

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
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(7.5, 7.5);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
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


// ------------------------------------------------------------------ 道具: 两个饭碗 / 狗窝 / 拖鞋 / 绒毛 / 毛团 / 门外的声音
const bowls = [];
for (const [col, x] of [['#ff9fbf', 0.9], ['#7fb6ec', -0.4]]) {
  const g = new THREE.Group(); g.position.set(x, 0, 0.9); scene.add(g); bowls.push(g);
  const b = mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.2, 32), std(col)); b.position.y = 0.1; g.add(b);
  const r = rng(x > 0 ? 8 : 9);
  for (let i = 0; i < 8; i++) { const k = x > 0 ? mesh(new THREE.ConeGeometry(0.05, 0.1, 4), std('#f39a5d')) : box(0.08, 0.06, 0.08, '#c98450', 0.03);
    k.position.set((r() - 0.5) * 0.36, 0.22, (r() - 0.5) * 0.36); k.rotation.set(r() * 3, r() * 3, x > 0 ? Math.PI / 2 : 0); g.add(k); }
}
const bowlLabelPos = [[0.9, 0.5, 0.9], [-0.4, 0.5, 0.9]];
const bed = new THREE.Group(); scene.add(bed);
{
  const base = mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.16, 32), std('#b99ae6')); base.position.y = 0.08; bed.add(base);
  const cushion = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 32), std('#fff1f6')); cushion.position.y = 0.18; bed.add(cushion);
  const rim = mesh(new THREE.TorusGeometry(1.03, 0.22, 12, 32), std('#c9b3f0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.25; bed.add(rim);
}
const slippers = []; for (let i = 0; i < 2; i++) { const s = box(0.24, 0.1, 0.48, '#ff9fbf', 0.05); scene.add(s); slippers.push(s); }
const brush = new THREE.Group(); scene.add(brush);
{ const h = box(0.1, 0.1, 0.5, '#f2c23a', 0.04); h.position.z = -0.25; brush.add(h); const hd = box(0.28, 0.1, 0.22, '#ffffff', 0.04); hd.position.z = 0.08; brush.add(hd);
  for (let i = 0; i < 6; i++) { const b = box(0.03, 0.1, 0.03, '#c9b3f0', 0.01); b.position.set(-0.1 + (i % 3) * 0.1, -0.08, 0.02 + Math.floor(i / 3) * 0.1); brush.add(b); } }
const furBall = new THREE.Group(); scene.add(furBall);
{
  const r = rng(21), mats = [std(TUS.fur), std(TUS.furLt), std('#f8e0b8')];
  for (let i = 0; i < 46; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const tf = mesh(rbox(0.26, 0.26, 0.26, 0.1), mats[i % 3]); tf.position.set(Math.cos(a) * s * 0.42, u * 0.42, Math.sin(a) * s * 0.42); tf.rotation.set(r() * 3, r() * 3, r() * 3); furBall.add(tf);
  }
}
const FLUFF_N = 90;
const fluff = new THREE.InstancedMesh(rbox(0.08, 0.08, 0.08, 0.03), std('#ffffff'), FLUFF_N); fluff.castShadow = true; scene.add(fluff);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
function burst(origin, lt, t0, t1, seed, colors, spread = 1) {   // t0..t1 之间不断喷出, 飘落
  const r = rng(seed); fluff.visible = true;
  for (let i = 0; i < FLUFF_N; i++) {
    const born = t0 + r() * (t1 - t0), vx = (r() - 0.5) * 2.6 * spread, vy = 1.2 + r() * 1.8, vz = (r() - 0.5) * 2.2 * spread, sz = 0.6 + r() * 0.9, spin = r() * 6;
    const a = lt - born;
    if (a < 0) { _s.setScalar(0.0001); _p.set(0, -5, 0); }
    else { const k = 1 - Math.exp(-a * 1.6);
      _p.set(origin[0] + vx * k * 0.9 + 0.08 * Math.sin(a * 3 + i), Math.max(0.04, origin[1] + vy * k * 0.7 - a * a * 0.35), origin[2] + vz * k * 0.9); _s.setScalar(sz); }
    _q.setFromEuler(_e.set(spin * a, spin * a * 0.7, 0));
    _m.compose(_p, _q, _s); fluff.setMatrixAt(i, _m); fluff.setColorAt(i, _c.set(colors[i % colors.length]));
  }
  fluff.instanceMatrix.needsUpdate = true; if (fluff.instanceColor) fluff.instanceColor.needsUpdate = true;
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCat(); scene.add(cat.root);
const dog = makeTusong(); scene.add(dog.root);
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
  txt('室友亲密度', x, y, 46, '#fff', INK, 8, 'left');
  txt('R O O M M A T E   L E V E L', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`新发现: ${skill}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 250, 48, 24); ctx.fill();
  txt(isBack ? '成了好朋友' : '+1 室友日常', x + 125, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.zoom] + 0.3, end = STARTS[IDX.why] + 0.8;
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
const face = (dx, dz) => Math.atan2(dx, dz);
function speedLines(obj, dirX, age) {   // 2D 速度线
  if (age < 0) return;
  const [x, y] = proj(obj, [0, 0.6, 0]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const yy = y - 50 + i * 34, off = 60 + ((age * 900 + i * 70) % 90); ctx.beginPath(); ctx.moveTo(x - dirX * off, yy); ctx.lineTo(x - dirX * (off + 90 + i * 15), yy); ctx.stroke(); }
}
const THRASH = { mode: 'fan', n: 1, a0: 0, a1: 0, amp: 0.75, hz: 3.2, lean: -0.7, curl: 0.02 };   // 猫烦躁甩尾
function puff(k) { cat.bodyPivot.scale.multiplyScalar(1 + 0.18 * k); }   // 猫炸毛: 整只鼓起来
function onDogBack(off = [0, 1.12, -0.5]) {   // 猫站/趴在土松背上 (世界坐标)
  dog.root.updateMatrixWorld(true);
  const p = new THREE.Vector3(...off); dog.bodyPivot.localToWorld(p); return p;
}
function showHearts(lt, cx, cz, n = 12, spread = 1.6) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * 0.4 + i / n) % 1; h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.2, cz + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
}

function setup(name, lt, dur, gt) {
  room.visible = true; yard.visible = false; stage.visible = false; yard.userData.poolG.visible = false;
  cat.root.visible = dog.root.visible = person.root.visible = false;
  hearts.forEach(hide); bowls.forEach(hide); slippers.forEach(hide); bed.visible = false; brush.visible = false; furBall.visible = false; fluff.visible = false;
  for (const o of [cat.root, dog.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  dog.root.scale.setScalar(1.1); person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0);
  vig.uniforms.uVig.value = 0.22; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.7 + i * 2); });
  let camPos = [0, 2.2, 11], camTgt = [0, 1.0, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(-1.25, 0, 0.1); dog.root.rotation.y = 0.6;
      dog.update(gt, { hop: 0.6, tongue: true, wag: 3, wagAmp: 0.5, eyes: 'happy', yaw: 0.25 * Math.sin(lt * 1.7) });
      cat.root.position.set(0.95, 0, 0.6); cat.root.rotation.y = -1.15;
      cat.update(gt, { yaw: 0.45 + 0.25 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), look: -0.6, ears: 0.4, eyes: 'dot', mouth: 'o' });
      person.root.position.set(0.05, 0, -1.7); person.update(lt, { salute: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'arrive': {   // 土松从天而降, 猫炸毛
      dog.root.position.set(-1.2, 0, 0.4); dog.root.rotation.y = 0.75;
      dog.update(gt, { dropY: drop(lt), hop: lt > 1.0 ? 0.5 : 0, wag: 3.5, wagAmp: 0.55, tongue: lt > 0.8, eyes: lt > 0.8 ? 'happy' : 'big', yaw: 0.25 });
      cat.root.position.set(1.05, 0, 0.5); cat.root.rotation.y = -1.25;
      const scared = lt > 0.55;
      cat.update(gt, { ears: scared ? 1 : 0, eyes: scared ? 'dot' : 'normal', mouth: scared ? 'o' : 'w', yaw: 0.5, tails: scared ? THRASH : undefined, hop: scared ? 0.25 : 0 });
      puff(smooth((lt - 0.55) / 0.2));
      camPos = [0, 2.2, 11]; camTgt = [0, 1.0, 0.2];
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pop('哈——！', x, y, 70, LAV, lt - 0.65); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.8, 0]); pill('新室友：小土松', x, y, 42, ORANGE, '#fff', lt - 0.9); });
      L(() => pill('中华田园犬 · 长毛型', 540, 1250, 44, MINT, '#fff', lt - 1.6));
      break;
    }
    case 'sniff': {    // 凑过去闻, 被拍鼻子
      const k = smooth(lt / 1.4);
      dog.root.position.set(lerp(-1.9, -0.55, k), 0, 0.5); dog.root.rotation.y = Math.PI / 2;
      const bonk = lt > 1.75, af = bonk ? smooth((lt - 1.75) / 0.25) : 0;
      dog.update(gt, { walk: k < 1 ? 1 : 0, sniff: lt < 1.75 ? 1 : 0, eyes: bonk ? 'big' : 'normal', ears: bonk ? 0.8 : 0, wag: bonk ? 0.6 : 2.4, wagAmp: bonk ? 0.15 : 0.4, mouth: bonk ? 'o' : 'w' });
      dog.root.position.x -= 0.25 * af;
      cat.root.position.set(1.05 - 0.25 * k, 0, 0.5); cat.root.rotation.y = -Math.PI / 2;
      cat.update(gt, { ears: 0.9, eyes: 'dot', mouth: 'o', yaw: 0.1, tails: THRASH });
      if (lt > 1.5 && lt < 2.3) cat.legs[1].rotation.x = -1.3 - 0.4 * Math.max(0, Math.sin((lt - 1.5) * 12));
      camPos = [0, 1.9, 9.5]; camTgt = [0.0, 1.0, 0.4];
      L(() => { const [x, y] = proj(dog.muzzleG, [0, 0.5, 0.3]); pop('嗅嗅嗅', x - 40, y - 60, 52, ORANGE, lt - 0.3); });
      L(() => pop('啪！', 600, 860, 110, '#ff3d6e', lt - 1.75));
      L(() => pill('太近了！', 540, 1250, 46, LAV, '#fff', lt - 2.2));
      break;
    }
    case 'tail': {     // 两条尾巴, 两种意思
      dog.root.position.set(-1.1, 0, 0.3); dog.root.rotation.y = -0.55;
      dog.update(gt, { wag: 4, wagAmp: 0.7, tongue: true, eyes: 'happy', yaw: 0.5, tilt: 0.1 });
      cat.root.position.set(1.15, 0, 0.3); cat.root.rotation.y = 0.75;
      cat.update(gt, { ears: 0.7, eyes: 'half', mouth: 'flat', yaw: -0.6, tails: THRASH });
      camPos = [0, 2.1, 10.5]; camTgt = [0, 1.0, 0];
      L(() => { const [x, y] = proj(dog.root, [0, 2.6, -1.2]); pill('摇尾巴 = 好开心！', x, y, 40, ORANGE, '#fff', lt - 0.5); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.8, -1.2]); pill('甩尾巴 = 别烦我！', x, y + 120, 40, LAV, '#fff', lt - 1.2); });
      L(() => pop('？？？', 540, 1250, 80, PINK, lt - 2.2));
      break;
    }
    case 'food': {     // 偷吃猫粮, 主人没收
      bowls.forEach(b => { b.visible = true; });
      const k = smooth((lt - 0.2) / 0.8);
      dog.root.position.set(lerp(-1.3, 0.9, k), 0, lerp(0.2, 0.2, k)); dog.root.rotation.y = lerp(1.2, 0.25, k);
      const eat = lt > 1.0 && lt < 2.5;
      dog.update(gt, { walk: k < 1 ? 1 : 0, pitch: eat ? 0.45 + 0.08 * Math.sin(gt * 16) : 0, eyes: lt > 2.5 ? 'big' : eat ? 'happy' : 'normal', wag: 3.5, wagAmp: 0.5, ears: lt > 2.5 ? 0.7 : 0, mouth: eat ? 'o' : 'w' });
      cat.root.position.set(2.0, 0, 1.2); cat.root.rotation.y = -1.6;
      cat.update(gt, { ears: 1, eyes: 'half', mouth: 'flat', yaw: 0.2, tails: THRASH, hop: lt > 1.4 ? 0.4 : 0 });
      person.root.position.set(0.5, 0, -1.4); person.root.rotation.y = 0.2; person.update(lt, { shock: lt > 2.2 && lt < 2.6, reach: lt > 2.4, headYaw: 0.15 });
      if (lt > 2.4) bowls[0].position.y = 0.9 * smooth((lt - 2.4) / 0.3); else bowls[0].position.y = 0;
      camPos = [0.3, 2.3, 10.5]; camTgt = [0.6, 0.9, 0.4];
      L(() => { const [x, y] = projW(0.9, 0.5, 0.9); pill('猫粮', x, y + 40, 36, PINK, '#fff', lt - 0.2); });
      L(() => pop('吧唧吧唧', 380, 900, 64, ORANGE, lt - 1.1));
      L(() => pill('猫粮 ≠ 狗粮', 540, 1250, 48, '#e64b5a', '#fff', lt - 1.9));
      L(() => pop('没收！', 760, 560, 84, LAV, lt - 2.45));
      break;
    }
    case 'guard': {    // 对着窗外叫, 猫吓到猫爬架上
      dog.root.position.set(1.0, 0, -0.9); dog.root.rotation.y = Math.PI - 0.5;
      const bark = lt > 0.4;
      dog.update(gt, { mouth: bark && Math.sin(gt * 18) > 0 ? 'open' : 'w', hop: bark ? 0.7 : 0, hopHz: 3, ears: 0, wag: 2, eyes: 'big', pitch: -0.25, yaw: -0.3 });
      const j = smooth((lt - 0.7) / 0.5);
      const p0 = new THREE.Vector3(-0.2, 0, 0.6), p1 = new THREE.Vector3(2.55, 2.18, -2.6);
      const cp = p0.clone().lerp(p1, j); cp.y += Math.sin(Math.PI * j) * 1.4;
      cat.root.position.copy(cp); cat.root.rotation.y = lt < 0.7 ? -0.6 : 0.4; cat.root.scale.setScalar(0.8);
      cat.update(gt, { ears: 1, eyes: 'dot', mouth: 'o', yaw: lt > 1.2 ? -0.8 : 0, tails: THRASH });
      puff(lt > 0.5 ? 1 : 0);
      camPos = [-0.2, 2.6, 10.5]; camTgt = [1.0, 1.4, -1.0];
      L(() => pop('汪汪汪！', 560, 700, 92, ORANGE, lt - 0.45));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('喵！！', x, y, 60, LAV, lt - 0.9); });
      L(() => pill('听到门外脚步声', 540, 1250, 42, SKY, '#fff', lt - 1.8));
      break;
    }
    case 'shed': {     // 主人梳毛, 毛飞满屋, 猫爱上毛团
      dog.root.position.set(-0.6, 0, 0.3); dog.root.rotation.y = 0.5;
      dog.update(gt, { eyes: 'happy', tongue: true, wag: 1.6, yaw: 0.2, shake: lt > 2.2 && lt < 2.8 ? 1 : 0 });
      person.root.position.set(-1.55, 0, -0.9); person.root.rotation.y = 0.75; person.update(lt, { reach: true, headYaw: 0.1 });
      brush.visible = true; brush.position.set(-0.75 + 0.25 * Math.sin(gt * 7), 1.35, -0.25); brush.rotation.set(0.3, 0.75, 0.2 * Math.sin(gt * 7));
      burst([-0.6, 1.2, 0.2], lt, 0.2, dur, 13, [TUS.fur, TUS.furLt, '#f8e0b8'], 1.3);
      const g = smooth((lt - 0.6) / 1.6);
      furBall.visible = true; furBall.position.set(1.15, 0.05 + 0.5 * g, 0.6); furBall.scale.setScalar(0.1 + 0.9 * g); furBall.rotation.y = 0.3 * Math.sin(gt * 1.5);
      cat.root.position.set(1.95, 0, 1.2); cat.root.rotation.y = -1.0; cat.root.scale.setScalar(0.85);
      const play = lt > 1.8;
      cat.update(gt, { eyes: play ? 'happy' : 'normal', hop: play ? 0.8 : 0, yaw: 0.3, look: -0.6 });
      if (play) cat.legs[1].rotation.x = -1.2 - 0.35 * Math.abs(Math.sin(gt * 8));
      camPos = [0.3, 2.2, 10.5]; camTgt = [0.4, 1.0, 0.3];
      L(() => pop('梳梳梳', 300, 900, 70, ORANGE, lt - 0.3));
      L(() => { const [x, y] = proj(furBall, [0, 0.9, 0]); pill('毛团 +1', x, y, 42, PINK, '#fff', lt - 1.2); });
      L(() => pill('外层挡水，内层保暖', 540, 1250, 42, MINT, '#fff', lt - 2.0));
      break;
    }
    case 'zoom': {     // 猫骑在土松背上满屋跑
      const a = lt * 3.3, rx = 2.2, rz = 1.3;
      dog.root.position.set(0.3 + Math.cos(a) * rx, 0, 0.1 + Math.sin(a) * rz);
      dog.root.rotation.y = face(-Math.sin(a) * rx, Math.cos(a) * rz);
      dog.update(gt, { walk: 1, walkHz: 20, tongue: true, eyes: 'happy', ears: 0.6, wag: 6, wagAmp: 0.7 });
      dog.bodyPivot.position.y += 0.08 * Math.abs(Math.sin(gt * 20));
      cat.root.scale.setScalar(0.55);
      cat.root.position.copy(onDogBack()); cat.root.rotation.y = dog.root.rotation.y;
      const fun = lt > 2.0;
      cat.update(gt, { ears: fun ? 0 : 1, eyes: fun ? 'happy' : 'dot', mouth: fun ? 'w' : 'o', yaw: 0.3 * Math.sin(gt * 3), tilt: 0.2 * Math.sin(gt * 5) });
      slippers.forEach((s, i) => { s.visible = true; const u = clamp((lt - 0.8 - i * 0.6) / 0.9); s.position.set(-1.2 + i * 2.6 + u * (i ? 0.8 : -0.8), 0.05 + 2.2 * Math.sin(Math.PI * u), 1.3 + u * 0.6); s.rotation.set(u * 9, u * 4, 0); });
      camPos = [0.3, 2.6, 12]; camTgt = [0.3, 0.9, 0];
      L(() => speedLines(dog.root, Math.cos(a) > 0 ? -1 : 1, lt));
      L(() => pop('冲鸭！', 540, 560, 110, '#ff3d6e', lt - 0.4));
      L(() => pop('猫：好…好玩！', 540, 1260, 64, PINK, lt - 2.1));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(-0.75, 0, 0); dog.root.rotation.y = 0.45 + 0.2 * Math.sin(lt * 0.7);
      dog.update(gt, { dropY: drop(lt), wag: 2.5, tongue: true, yaw: -0.3 * Math.sin(lt * 1.3), tilt: 0.2 * Math.sin(lt * 1.9) });
      cat.root.position.set(1.0, 0, 0.4); cat.root.rotation.y = -0.6 - 0.2 * Math.sin(lt * 0.8); cat.root.scale.setScalar(0.8);
      cat.update(gt, { dropY: drop(lt - 0.3), yaw: 0.4 * Math.sin(lt * 1.1), tilt: 0.15 * Math.sin(lt * 1.7), look: Math.sin(lt * 1.3) });
      ['从小一起长大，更容易相处', '慢慢介绍，别硬凑在一起', '饭碗、窝、高处要分开', '学会看懂对方的身体语言']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 1.9, 9.6]; camTgt = [0, 1.0, 0];
      break;
    }
    case 'back': {     // 窝在一起睡: 猫趴在土松的毛毛背上
      hemi.color.set('#ffe6d6'); sun.color.set('#ffe2c4');
      bed.visible = true; bed.position.set(0.1, 0, 0.3); bed.scale.setScalar(1.15);
      dog.root.position.set(0.1, 0.2, 0.3); dog.root.rotation.y = 0.45;
      const sleepy = smooth((lt - 1.4) / 0.8);
      dog.update(gt, { lie: 1, eyes: lt < 1.6 ? 'happy' : 'sleep', ears: 0.2, wag: 1.2 * (1 - sleepy) + 0.2, wagAmp: 0.3 * (1 - sleepy) + 0.05, pitch: 0.12 * sleepy, tilt: 0.2 * sleepy });
      const k = smooth((lt - 0.3) / 0.8);
      cat.root.scale.setScalar(0.6);
      const top = onDogBack([0, 0.95, -0.45]);
      cat.root.position.copy(new THREE.Vector3(1.6, 0, 1.0).lerp(top, k)); cat.root.position.y += Math.sin(Math.PI * k) * 0.8;
      cat.root.rotation.y = dog.root.rotation.y + Math.PI / 2;
      const cs = smooth((lt - 1.2) / 0.4);
      cat.update(gt, { eyes: lt > 1.3 ? 'happy' : 'normal', dropY: -0.22 * cs, yaw: -0.4, tilt: 0.2 * cs });
      cat.legs.forEach(l => { l.rotation.x = -1.35 * cs; });
      person.root.position.set(2.1, 0, -0.9); person.root.rotation.y = -0.6; person.update(lt, { headYaw: -0.35, wave: lt > 2.6 && lt < 3.6 });
      showHearts(lt, 0.4, 0.2, 12, 1.5);
      camPos = [0.3, 2.6, 10]; camTgt = [0.4, 0.9, 0.0];
      L(() => { if (lt > 1.8) { const [x, y] = proj(dog.headPivot, [0.3, 1.1, 0]); for (let i = 0; i < 3; i++) { const u = (lt * 0.55 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('Z', x + u * 90, y - u * 160, 40 + u * 30, '#fff', LAV, 8); } ctx.globalAlpha = 1; } });
      L(() => pill('毛毛枕头 ✓', 540, 1250, 44, MINT, '#fff', lt - 1.6));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.scale.setScalar(0.85); dog.root.position.set(-0.9, 0, 0); dog.root.rotation.y = 0.5 + 0.15 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.5, eyes: 'happy', tongue: true, wag: 4, wagAmp: 0.6, yaw: 0.3 * Math.sin(lt * 2) });
      cat.root.scale.setScalar(0.62); cat.root.position.set(0.75, 0, 0.4); cat.root.rotation.y = -1.0 + 0.15 * Math.sin(lt * 1.3);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.45 + 0.2 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      showHearts(lt, 0, 0.3, 12, 1.8);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { zoom: 0.025 };
const XSHIFT = { why: 0, end: 0, title: 0.1, zoom: 0, back: 0.2, guard: 0.2 };
const ZOOM = { zoom: 1.6, back: 1.4, end: 1.4, why: 1.3, title: 1.25 }, LIFT = { end: 0, why: 0.3, title: 0.2 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 大场面震屏
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'arrive' && lt < 0.9 && lt > 0.45) sh += 0.05;
  if (name === 'guard' && lt > 0.4 && lt < 1.6) sh += 0.03;
  if (name === 'sniff' && lt > 1.75 && lt < 2.0) sh += 0.05;
  const far = ZOOM[name] ?? 1.25;
  camTgt[1] += LIFT[name] ?? 0.4;
  const xs = XSHIFT[name] ?? 0.35; camTgt[0] += xs; camPos[0] += xs;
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
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如你家小猫', 0, -58, 76, INK); txt('来了个小土松室友', 0, 52, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 560, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('小猫 + 小土松 = 最佳室友', 540, 560, 68, '#ffffff', '#c23f74', 12);
    txt('你家猫狗关系怎么样？', 540, 690, 58, INK, '#ffffff', 10);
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
