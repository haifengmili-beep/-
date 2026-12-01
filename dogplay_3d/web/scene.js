// 《假如你能听懂狗狗的"坏行为"》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 编剧结构: 钩子(标题) → 5 个"你以为 / 其实"小反转 (每段: 误会→翻译→真相) → 科普: 怎么分清玩和警告
//           → 低谷: 举起的手, 画面褪色, 信任值暴跌 → 反转: 手放下变成摸头, 颜色回来 → 结尾金句
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeOwner } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 剧本 / 时间线
// [时长, 名字, 信任起, 信任止, 字幕(行1=行为, 行2=真相), 英文, 行为, 你以为, 其实]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [4.2, 'bite', 50, 60, '① 轻轻咬你的手\n不是攻击，是对你没防备', '1. Soft nibbles on your hand: not an attack. It feels totally safe with you.', '轻咬你的手', '它要咬我？', '对你不设防'],
  [4.0, 'bow', 60, 70, '② 屁股撅高还左右晃\n这叫“玩耍弓”：来玩呀！', "2. Butt up and wiggling is a play bow. It's an invitation, not a fight.", '玩耍弓', '要跟我打架？', '邀请你一起玩'],
  [4.0, 'treat', 70, 80, '③ 看到零食急得低吼哼唧\n不是凶你，是太激动了', '3. Grumbling at a treat is usually excitement, like a kid whining.', '见零食低吼', '它在凶我？', '急得哼唧'],
  [4.0, 'pants', 80, 90, '④ 咬着你的裤脚往后拽\n不是搞破坏，是想跟你玩', "4. Tugging your trouser leg isn't mischief. It wants you to play.", '拽裤脚', '又在搞破坏？', '陪我玩嘛'],
  [4.4, 'tug', 90, 100, '⑤ 拔河时一边拽一边低吼\n不是威胁，是玩得正开心', '5. Growling during tug-of-war is a play growl. It is having a blast.', '拔河低吼', '在威胁我？', '玩嗨了'],
  [5.0, 'why', 0, 0, '怎么分清是玩还是警告？\n看身体：放松摇摆是玩，僵硬盯人要当心', 'Play looks loose and wiggly. A warning looks stiff, still and staring.', '', '', ''],
  [4.0, 'hit', 100, 30, '可要是误会了，动手打它……\n它只会越来越胆小、越来越焦虑', 'Hitting a dog for this makes it more fearful and anxious.', '', '', ''],
  [4.4, 'pat', 30, 100, '把手放下来，摸摸它\n它只是想说：陪我玩一会儿吧', 'Put your hand down and pet it. It was only asking you to play.', '', '', ''],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const BEHAV = ['bite', 'bow', 'treat', 'pants', 'tug'];
const DANMAKU = ['原来是在玩！', '我家狗天天这样', '拔河冠军', '别打狗狗', '哈哈哈哈哈', '它在笑', 'awsl', '破案了',
  '翻译器好用', '再也不凶它了', '玩耍弓好可爱', '+1', '屁股晃起来了', '狗：陪我玩嘛'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2405a';
const REVEAL = 1.7;   // 每段"其实"揭晓的时刻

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
// 调色: 褪色 (低谷段) + 冷色 + 暗角
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uDesat: { value: 0 }, uCool: { value: 0 }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uDesat, uCool, uVig; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(c, vec3(l), uDesat);
      c = mix(c, c*vec3(0.82,0.9,1.12), uCool);
      c *= mix(1.0, smoothstep(0.95,0.25,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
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

// ------------------------------------------------------------------ 客厅 (粉紫墙 + 焦糖木地板 + 蓝色圆地毯 + 窗外马卡龙小城)
const room = new THREE.Group(); scene.add(room);
let curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(18, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(18, 10), std('#ec9cbd'), false, true); backW.position.set(0, 5, -3.4); room.add(backW);
  const skirtB = box(18, 0.25, 0.08, '#fbe3ea', 0.02); skirtB.position.set(0, 0.12, -3.36); room.add(skirtB);
  for (const sx of [-1, 1]) {
    const sw = mesh(new THREE.PlaneGeometry(12, 10), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 4.4, 5, 2.4); room.add(sw);
  }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.6, 3.3, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.6, 4.3], [2.9, 0.16, 1.6, 2.3], [0.16, 2.1, 0.2, 3.3], [0.16, 2.1, 3.0, 3.3], [0.1, 1.9, 1.6, 3.3]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-0.05, 3.25]) { const c = new THREE.Group(); c.position.set(x, 4.5, -3.2); const m = box(0.45, 2.6, 0.08, '#fff0b8', 0.04); m.position.y = -1.3; c.add(m); room.add(c); curtains.push(c); }
  // 蓝色圆地毯 + 奶油边 (参考图)
  const rugB = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.03, 64), std('#f6e3bd'), false, true); rugB.position.set(0, 0.015, 0.4); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.04, 64), std('#a9cbec'), false, true); rug.position.set(0, 0.02, 0.4); room.add(rug);
  // 狗窝 + 玩具筐 + 绿植 + 小书架
  const bed = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.3, 32), std('#f7a8c4')); bed.position.set(-2.6, 0.15, -2.4); room.add(bed);
  const bedIn = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.32, 32), std('#fff1f5')); bedIn.position.set(-2.6, 0.18, -2.4); room.add(bedIn);
  const toyBox = box(0.9, 0.55, 0.6, '#ffd46b', 0.08); toyBox.position.set(-1.3, 0.28, -2.8); room.add(toyBox);
  for (const [c, x] of [['#6fa3e6', -1.5], ['#f37a9a', -1.15]]) { const b = mesh(new THREE.SphereGeometry(0.16, 20, 14), std(c)); b.position.set(x, 0.62, -2.8); room.add(b); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.9, 0.13, '#5aae73', 0.04); l.position.set(3.18 + i * 0.05, 0.9, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const shelf = box(1.2, 1.4, 0.4, '#c9b3f0', 0.06); shelf.position.set(-3.2, 0.7, -1.0); shelf.rotation.y = Math.PI / 2; room.add(shelf);
  for (let i = 0; i < 4; i++) { const bk = box(0.16, 0.36, 0.26, ['#f37a9a', '#6fa3e6', '#ffd46b', '#7fcf9a'][i], 0.03); bk.position.set(-3.1, 1.6, -1.35 + i * 0.22); room.add(bk); }
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 道具: 骨头零食 / 拔河绳 / 被拽长的裤脚布
const treat = new THREE.Group();
{ const m = std('#f3c58f'); const b = mesh(rbox(0.36, 0.1, 0.1, 0.04), m); treat.add(b);
  for (const [x, y] of [[-0.18, -0.06], [-0.18, 0.06], [0.18, -0.06], [0.18, 0.06]]) { const s = mesh(new THREE.SphereGeometry(0.075, 12, 8), m); s.position.set(x, y, 0); treat.add(s); } }
scene.add(treat);
const ropeMat = std('#ff8fb1'); let ropeMesh = null;
const ropeKnots = [0, 1].map(() => { const k = mesh(rbox(0.16, 0.16, 0.16, 0.06), std('#ffffff')); scene.add(k); return k; });
const cloth = mesh(rbox(0.26, 0.1, 1, 0.03), std('#7fa6db')); scene.add(cloth);

const dog = makeDog(); scene.add(dog.root);
const owner = makeOwner(); scene.add(owner.root);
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
  if (age < 0) return 0;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
  return w;
}
function pop(s, x, y, size, col, age, rot = 0) {
  if (age < 0) return;
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 4)); ctx.rotate(rot);
  txt(s, 0, 0, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// "你以为 → 狗语翻译中 → 其实" 反转卡
function verdict(sc, lt, gt) {
  const [, , , , , , , wrong, right] = sc; if (!wrong) return;
  const a = lt - 0.3;
  if (a < 0) return;
  const settled = lt > REVEAL;
  const y = settled ? lerp(330, 250, smooth((lt - REVEAL) / 0.3)) : 330, sz = settled ? lerp(52, 40, smooth((lt - REVEAL) / 0.3)) : 52;
  ctx.save(); ctx.globalAlpha = settled ? 0.75 : 1;
  const w = pill(`你以为：${wrong}`, 540, y, sz, 'rgba(66,38,63,0.88)', '#fff', a);
  if (a > 0.25) {   // 红叉
    const k = back((a - 0.25) / 0.3), cx = 540 + w / 2 + 6, r = 30 * k;
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(cx, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.4, y - r * 0.4); ctx.lineTo(cx + r * 0.4, y + r * 0.4); ctx.moveTo(cx + r * 0.4, y - r * 0.4); ctx.lineTo(cx - r * 0.4, y + r * 0.4); ctx.stroke();
  }
  if (settled) {    // 删除线
    const k = smooth((lt - REVEAL) / 0.25);
    ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(540 - w / 2 + 10, y); ctx.lineTo(540 - w / 2 + 10 + (w - 20) * k, y); ctx.stroke();
  }
  ctx.restore();
  if (lt > REVEAL - 0.45 && lt < REVEAL + 0.05) {   // 狗语翻译中 + 进度条
    const k = clamp((lt - REVEAL + 0.45) / 0.45);
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(300, 420, 480, 90, 45); ctx.fill();
    txt('狗语翻译中' + '.'.repeat(1 + Math.floor(gt * 8) % 3), 540, 446, 36, LAV);
    ctx.fillStyle = '#eadff7'; ctx.beginPath(); ctx.roundRect(350, 478, 380, 14, 7); ctx.fill();
    ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(350, 478, 380 * k, 14, 7); ctx.fill();
  }
  if (settled) {
    const b = lt - REVEAL - 0.15;
    const w2 = pill(`其实：${right}`, 540, 380, 62, MINT, '#fff', b);
    if (b > 0.2) {
      const k = back((b - 0.2) / 0.3), cx = 540 + w2 / 2 + 8, r = 36 * k;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, 380, r, 0, 7); ctx.fill();
      ctx.strokeStyle = MINT; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - r * 0.45, 380); ctx.lineTo(cx - r * 0.1, 380 + r * 0.35); ctx.lineTo(cx + r * 0.5, 380 - r * 0.35); ctx.stroke();
    }
  }
}
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , beh, , right] = sc;
  if (!['hit', 'pat', ...BEHAV].includes(name)) return;
  let k = smooth(clamp(lt / (dur * 0.8)));
  if (BEHAV.includes(name)) k = smooth(clamp((lt - REVEAL) / 0.8));
  if (name === 'hit') k = smooth(clamp((lt - 0.9) / 1.4));
  if (name === 'pat') k = smooth(clamp((lt - 0.8) / 2.6));
  const v = Math.round(lerp(s0, s1, k));
  const x = 34, y = 600, low = name === 'hit' || (name === 'pat' && v < 60);
  txt('狗狗信任值', x, y, 46, '#fff', INK, 8, 'left');
  txt('T R U S T', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back((name === 'hit' ? lt - 0.9 : lt - (BEHAV.includes(name) ? REVEAL : 0)) / 0.4));
  txt(String(v), x, y + 112, ns, low ? '#ff9aa8' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  // 进度条
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 180, 250, 18, 9); ctx.fill();
  ctx.fillStyle = low ? RED : '#ffd84a'; ctx.beginPath(); ctx.roundRect(x, y + 180, Math.max(18, 250 * v / 100), 18, 9); ctx.fill();
  const bi = BEHAV.indexOf(name);
  const lines = bi >= 0 ? [`行为: ${beh}`, `真相: ${lt > REVEAL ? right : '翻译中…'}`]
    : name === 'hit' ? ['行为: 动手打它', '后果: 越来越怕你'] : ['行为: 摸摸它', '结果: 又敢靠近你'];
  lines.forEach((l, i) => txt(l, x, y + 236 + i * 42, 32, '#fff', INK, 7, 'left'));
  const tag = bi >= 0 ? `已看懂 ${bi + (lt > REVEAL ? 1 : 0)}/5` : name === 'hit' ? '信任 -70' : '信任回来了';
  const tw = Math.max(200, (ctx.measureText(tag).width || 0) + 60);
  ctx.fillStyle = name === 'hit' ? '#8a2b3d' : name === 'pat' ? MINT : '#e8587e';
  ctx.beginPath(); ctx.roundRect(x, y + 318, 240, 48, 24); ctx.fill();
  txt(tag, x + 120, y + 343, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, name, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const isB = BEHAV.includes(name);
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => {
    const u = isB ? (i === 0 ? lt - 0.1 : lt - REVEAL) : lt - 0.1 - i * (name === 'hit' ? 1.0 : 0.6);
    if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), i === 1 && isB ? '#ffe14a' : '#ffffff', i === 1 && isB ? '#6e3a3c' : INK, 14);
  });
  const ue = isB ? lt - REVEAL - 0.2 : lt - 0.6;
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (ue > 0) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.tug] + 0.6, end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 1000 + Math.floor(r() * 8) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}
// 声音气泡 (呜~ / 嗷呜): 从狗嘴边冒出来往上飘
function sounds(list, lt, anchor) {
  list.forEach(([s, t0, dx, col], i) => {
    const a = lt - t0; if (a < 0 || a > 1.4) return;
    const [x, y] = anchor;
    ctx.globalAlpha = clamp((1.4 - a) / 0.4);
    pop(s, x + dx + 20 * Math.sin(a * 5 + i), y - 40 - a * 120, 54, col, a, 0.15 * Math.sin(i * 2.3));
    ctx.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ 定位: 让狗的某个部位对准一个世界坐标 (只对 x/z)
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
function worldOf(obj, off = [0, 0, 0]) { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(...off)); }
function snapDog(part, off, target) {
  dog.root.updateMatrixWorld(true);
  const p = worldOf(part, off);
  dog.root.position.x += target.x - p.x; dog.root.position.z += target.z - p.z;
  dog.root.updateMatrixWorld(true);
}
function handOf(i) { owner.root.updateMatrixWorld(true); return worldOf(owner.arms[i].hnd); }

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const R90 = Math.PI / 2;

function setup(name, lt, dur, gt) {
  const rev = lt > REVEAL;      // 真相揭晓后
  room.visible = true; stage.visible = false; dog.root.visible = false; owner.root.visible = false;
  treat.visible = false; ropeKnots.forEach(k => k.visible = false); cloth.visible = false; if (ropeMesh) ropeMesh.visible = false;
  hearts.forEach(h => h.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  owner.root.position.set(0, 0, 0); owner.root.rotation.set(0, 0, 0); owner.root.scale.setScalar(1);
  G.uDesat.value = 0; G.uCool.value = 0; G.uVig.value = 0.22;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  const showHearts = (cx, cy, cz, k = 1) => hearts.forEach((h, i) => {
    h.visible = true; const u = (lt * 0.45 + i / 14) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * 1.3 + 0.2 * Math.sin(lt * 2 + i), cy + u * 2.6, cz + Math.cos(i) * 0.5);
    h.scale.setScalar(k * (0.3 * Math.sin(Math.PI * u) + 0.01));
  });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      owner.root.position.set(-0.85, 0, -0.2); owner.root.rotation.y = 0.3;
      owner.update(gt, { armL: [0, -2.6 + 0.35 * Math.sin(lt * 8)], expr: 'smile', headYaw: 0.3 });
      dog.root.position.set(0.95, 0, 0.5); dog.root.rotation.y = -0.4;
      dog.update(gt, { hop: 1, wag: 1.4, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), earFlap: 0.5 });
      camPos = [0, 1.9, 12.5]; camTgt = [0, 2.3, 0];
      break;
    }
    case 'bite': {     // 手伸过去, 狗轻轻含住啃啃
      owner.root.position.set(-0.8, 0, -0.5); owner.root.rotation.y = 0.55;
      owner.update(gt, { armR: [-0.75 + (rev ? 0 : -0.05 * Math.max(0, Math.sin(lt * 9))), 0.05], bend: 0.12, expr: rev ? 'smile' : 'shock', headYaw: 0.2, headPitch: 0.25, look: 0.8 });
      dog.root.rotation.y = -0.75;
      dog.update(gt, { pitch: -0.35, jaw: 0.32, chomp: 1, tongue: false, wag: 1.2, eyes: rev ? 'happy' : 'normal', tilt: 0.12 * Math.sin(lt * 3), look: -0.6 });
      snapDog(dog.jaw, [0, 0.02, 0.16], handOf(1));
      if (rev) showHearts(dog.root.position.x - 0.2, 1.4, dog.root.position.z, 0.9);
      camPos = [0.6, 1.7, 9.6]; camTgt = [-0.1, 1.45, 0];
      L(() => { const [x, y] = proj(owner.arms[1].hnd); pill('力道很轻 ✓', clamp(x - 60, 200, 880), y + 150, 38, SKY, '#fff', lt - 2.4); });
      L(() => { const [x, y] = proj(dog.muzzle); sounds([['啊呜', 0.4, 60, '#ff8fb1'], ['嚼嚼', 1.1, 110, LAV], ['嚼嚼', 2.4, 90, LAV]], lt, [x, y]); });
      break;
    }
    case 'bow': {      // 玩耍弓 + 摇屁股, 然后弹起来
      const b = lt < 0.5 ? smooth(lt / 0.5) : 0.75 + 0.25 * Math.cos(lt * 4.2);
      owner.root.position.set(-0.85, 0, -1.1); owner.root.rotation.y = 0.45;
      owner.update(gt, { expr: rev ? 'smile' : 'frown', headPitch: 0.2, headYaw: 0.1, armL: rev ? [-1.0, -0.3] : undefined });
      dog.root.position.set(0.35, 0, 0.6); dog.root.rotation.y = -0.4;
      dog.update(gt, { bow: b, wiggle: 1, wag: 1.6, pitch: -0.15, jaw: 0.3, eyes: rev ? 'happy' : 'sparkle', earFlap: 0.4, yaw: 0.1 * Math.sin(lt * 4) });
      camPos = [1.0, 1.1, 9.4]; camTgt = [-0.1, 1.35, 0];
      L(() => { const [x, y] = proj(dog.hip, [0, 0.4, 0]); pill('屁股撅高 ↑', x + 40, y - 70, 38, PINK, '#fff', lt - 0.7); });
      L(() => { const [x, y] = proj(dog.legs[1], [0, -0.4, 0.2]); pill('前爪趴低 ↓', x + 90, y + 70, 38, SKY, '#fff', lt - 1.0); });
      L(() => { const [x, y] = proj(dog.muzzle); sounds([['汪！', 0.5, -40, '#ff8a3d'], ['汪汪！', 2.3, -60, '#ff8a3d']], lt, [x, y]); });
      break;
    }
    case 'treat': {    // 零食举高高, 狗原地蹦, 哼唧低吼
      owner.root.position.set(-0.7, 0, -0.6); owner.root.rotation.y = 0.55;
      owner.update(gt, { armR: [-2.5 + 0.1 * Math.sin(lt * 3), 0.15], expr: rev ? 'gentle' : 'shock', headYaw: 0.25, headPitch: 0.25 });
      treat.visible = true; treat.position.copy(handOf(1)).add(new THREE.Vector3(0, 0.18, 0)); treat.rotation.set(0, 0.4, 0.3 * Math.sin(lt * 3));
      dog.root.position.set(0.5, 0, 0.55); dog.root.rotation.y = -0.6;
      dog.update(gt, { hop: 0.8, hopHz: 2.2, paddle: 1, shiver: 0.6, ears: 0.35, pitch: -0.5, eyes: 'sparkle', lookY: -1, look: -0.5, jaw: 0.2, wag: 1.8 });
      camPos = [1.1, 0.8, 9.2]; camTgt = [-0.1, 1.7, 0];
      L(() => { const [x, y] = proj(dog.muzzle); sounds([['呜呜~', 0.3, 80, '#ff8fb1'], ['嗯嗯嗯！', 0.9, 130, LAV], ['呜~', 1.6, 60, '#ff8fb1'], ['嗯嗯~', 2.4, 120, LAV], ['呜呜!', 3.1, 80, '#ff8fb1']], lt, [x, y]); });
      L(() => { const [x, y] = proj(dog.tail[5]); pill('尾巴摇不停', x + 60, y - 20, 36, SKY, '#fff', lt - 2.3); });
      L(() => { const [x, y] = proj(dog.ears[1], [0, 0.1, 0]); pill('耳朵微微往后：怕挨骂', clamp(x + 120, 300, 760), y - 160, 34, LAV, '#fff', lt - 2.7); });
      break;
    }
    case 'pants': {    // 主人往前走, 狗在后面咬住裤脚往后拽
      owner.root.position.set(0.75, 0, -0.4); owner.root.rotation.y = R90 - 0.15;
      const pull = 0.5 + 0.25 * Math.sin(lt * 7);
      owner.update(gt, { legL: pull, legR: -0.25, wobble: 0.08, bend: -0.05, expr: rev ? 'smile' : 'frown', headYaw: rev ? 0.9 : 0.5, armL: [0.35, -0.2], armR: [-0.4, 0.2] });
      dog.root.rotation.y = R90 - 0.75;
      dog.update(gt, { bow: 0.75, pitch: 0.45, shake: 0.6, jaw: 0.25, tongue: false, wag: 1.6, eyes: rev ? 'happy' : 'normal', wiggle: 0.4, look: 0.3 });
      owner.root.updateMatrixWorld(true);
      const cuff = worldOf(owner.legs[0], [0, -0.95, 0]);
      const back_ = new THREE.Vector3(-1, 0, 0.35).multiplyScalar(0.5 + 0.08 * Math.sin(lt * 7));
      snapDog(dog.jaw, [0, 0, 0.18], cuff.clone().add(back_));
      const mouth = worldOf(dog.jaw, [0, 0, 0.18]);
      cloth.visible = true; cloth.position.copy(cuff).lerp(mouth, 0.5); cloth.lookAt(mouth); cloth.scale.z = cuff.distanceTo(mouth);
      camPos = [0.0, 1.4, 10.0]; camTgt = [0.0, 1.35, 0];
      L(() => { const [x, y] = proj(dog.muzzle); sounds([['嗯~！', 0.4, -60, '#ff8fb1'], ['拽拽', 1.0, -80, LAV], ['走嘛~', 2.5, -60, '#ff8fb1']], lt, [x, y]); });
      L(() => { const [x, y] = proj(dog.tail[5]); pill('尾巴在摇 = 开心', x - 60, y - 60, 36, SKY, '#fff', lt - 2.6); });
      break;
    }
    case 'tug': {      // 拔河: 狗往后拽 + 甩头 + 低吼, 尾巴狂摇
      owner.root.position.set(-1.0, 0, -0.3); owner.root.rotation.y = R90 - 0.6;
      const yank = 0.08 * Math.sin(lt * 6);
      owner.update(gt, { armL: [-1.0 + yank, -0.15], armR: [-1.0 + yank, 0.15], bend: -0.08 + yank * 0.5, expr: rev ? 'smile' : 'shock', headYaw: -0.1, headPitch: 0.15 });
      dog.root.position.set(0.85 + 0.08 * Math.sin(lt * 6 + 1), 0, 0.3); dog.root.rotation.y = -R90 + 0.55;
      dog.update(gt, { bow: -0.25, pitch: 0.05, shake: 1, jaw: 0.22, tongue: false, wag: 2.2, eyes: rev ? 'happy' : 'normal', ears: 0.1, earFlap: 0.6 });
      const h0 = handOf(0), h1 = handOf(1), hand = h0.clone().lerp(h1, 0.5), mouth = worldOf(dog.jaw, [0, 0.0, 0.18]);
      const mid = hand.clone().lerp(mouth, 0.5); mid.y -= 0.25;
      const curve = new THREE.CatmullRomCurve3([hand, hand.clone().lerp(mid, 0.6), mid, mouth.clone().lerp(mid, 0.6), mouth]);
      if (ropeMesh) { ropeMesh.geometry.dispose(); scene.remove(ropeMesh); }
      ropeMesh = mesh(new THREE.TubeGeometry(curve, 24, 0.055, 8), ropeMat); scene.add(ropeMesh);
      ropeKnots[0].visible = ropeKnots[1].visible = true; ropeKnots[0].position.copy(hand); ropeKnots[1].position.copy(mouth);
      ropeKnots[1].rotation.y = gt * 3;
      camPos = [0.1, 1.5, 11.2]; camTgt = [0.1, 1.4, 0];
      L(() => { const [x, y] = proj(dog.muzzle); sounds([['呜嗷嗷~', 0.3, 30, '#ff7a45'], ['嗷呜呜！', 1.2, 60, '#ff7a45'], ['呜呜呜~', 2.4, 40, '#ff7a45'], ['嗷！', 3.3, 70, '#ff7a45']], lt, [x, y]); });
      L(() => { const [x, y] = proj(dog.tail[5]); pill('尾巴狂摇 + 身体放松', clamp(x, 280, 800), y - 80, 36, SKY, '#fff', lt - 2.4); });
      break;
    }
    case 'why': {      // 紫色台子: 玩耍 vs 警告 对照表
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.rotation.y = 0.5 * Math.sin(lt * 0.8);
      const b = lt < 0.8 ? 0 : 0.7 + 0.3 * Math.cos(lt * 4);
      dog.update(gt, { dropY: drop(lt), bow: b, wiggle: lt > 0.8 ? 1 : 0, wag: 1.6, eyes: 'happy', jaw: 0.3, yaw: -0.3 * Math.sin(lt * 1.3) });
      camPos = [0, 1.5, 8.0]; camTgt = [0, 1.25, 0];
      L(() => {
        pill('玩耍 ✓', 290, 260, 46, MINT, '#fff', lt - 0.3);
        pill('警告 !', 790, 260, 46, RED, '#fff', lt - 0.5);
        ['身体放松、扭屁股', '嘴巴张开像在笑', '一会儿停一会儿玩'].forEach((s, i) => pill(s, 290, 368 + i * 96, 34, '#ffffff', MINT, lt - 0.8 - i * 0.5));
        ['身体僵住不动', '直勾勾盯着你', '龇牙、尾巴僵直'].forEach((s, i) => pill(s, 790, 368 + i * 96, 34, '#ffffff', RED, lt - 1.05 - i * 0.5));
        if (lt > 3.0) pill('警告信号出现 → 先停下，别硬来', 540, 690, 36, 'rgba(66,38,63,0.85)', '#fff', lt - 3.0);
      });
      break;
    }
    case 'hit': {      // 低谷: 举起的手, 画面褪色, 狗缩成一团
      const k = smooth(lt / 0.8);
      G.uDesat.value = 0.8 * k; G.uCool.value = 0.7 * k; G.uVig.value = lerp(0.22, 0.85, k);
      hemi.intensity = lerp(1.5, 0.9, k); sun.intensity = lerp(2.3, 1.4, k);
      owner.root.position.set(-0.9, 0, -0.8); owner.root.rotation.y = 0.6;
      const raise = smooth((lt - 0.2) / 0.6);
      owner.update(gt, { armR: [lerp(-0.1, -2.9, raise), 0.25], expr: 'frown', headPitch: 0.3, headYaw: 0.15 });
      dog.root.position.set(0.5, 0, 0.15); dog.root.rotation.y = -0.45;
      const c = smooth((lt - 0.4) / 0.5);
      dog.update(gt, { crouch: c, shiver: c, ears: c, tailLean: lerp(-0.35, -2.4, c), wag: c > 0.5 ? 0 : 1, eyes: c > 0.3 ? 'scared' : 'normal', tear: lt > 1.6,
                       tongue: c < 0.3, jaw: 0.05, pitch: 0.15 - 0.4 * c, lookY: -1, look: -0.8, yaw: -0.2 * c });
      camPos = [1.2, 1.0, 9.0]; camTgt = [-0.2, 1.75, -0.2];
      L(() => {
        const [x, y] = proj(dog.head, [0, 0.4, 0]);
        [['胆小', -260, -120], ['焦虑', 210, -170], ['躲着你', -230, 60], ['更容易应激', 200, 30]].forEach(([s, dx, dy], i) =>
          pill(s, clamp(x + dx, 150, 930), y + dy, 40, 'rgba(70,80,110,0.85)', '#dfe8ff', lt - 1.3 - i * 0.35));
      });
      break;
    }
    case 'pat': {      // 反转: 手放下来, 变成摸头; 颜色回来
      const k = 1 - smooth((lt - 0.3) / 1.0);
      G.uDesat.value = 0.8 * k; G.uCool.value = 0.7 * k; G.uVig.value = lerp(0.22, 0.85, k);
      hemi.color.set('#ffe6d6');
      owner.root.position.set(-0.75, 0, -0.6); owner.root.rotation.y = 0.6;
      const down = smooth(lt / 0.9);
      owner.update(gt, { armR: [lerp(-2.9, -1.35, down) + (lt > 1.0 ? 0.08 * Math.sin(lt * 7) : 0), 0.1], bend: 0.3 * down, expr: lt > 0.6 ? 'gentle' : 'sad', headPitch: 0.35, headYaw: 0.1 });
      const c = 1 - smooth((lt - 0.9) / 0.9);
      dog.root.rotation.y = -0.6;
      dog.update(gt, { crouch: c * 0.8, shiver: c * 0.5, ears: c, tailLean: lerp(-0.35, -2.4, c), wag: c < 0.5 ? 1.6 : 0, eyes: c > 0.5 ? 'scared' : 'happy',
                       pitch: -0.25 + 0.15 * c, jaw: 0.25, tongue: c < 0.5, tilt: 0.15 * Math.sin(lt * 2), hop: lt > 2.6 ? 0.5 : 0, earFlap: c < 0.5 ? 0.3 : 0 });
      snapDog(dog.head, [0, 0.45, -0.1], handOf(1));
      if (lt > 1.6) showHearts(dog.root.position.x, 1.5, dog.root.position.z, 1);
      camPos = [0.6, 1.8, 9.4]; camTgt = [-0.1, 1.55, 0];
      L(() => { const [x, y] = proj(dog.head, [0, 0.4, 0]); pill('又敢靠近你了', clamp(x + 120, 280, 800), y - 150, 40, MINT, '#fff', lt - 2.2); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      owner.root.position.set(-0.75, 0, -0.2); owner.root.rotation.y = 0.35; owner.root.scale.setScalar(0.8);
      owner.update(gt, { armL: [0, -2.6 + 0.35 * Math.sin(lt * 8)], expr: 'smile' });
      dog.root.position.set(0.75, 0, 0.4); dog.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2); dog.root.scale.setScalar(0.85);
      dog.update(gt, { hop: 0.7, eyes: 'happy', wag: 1.6, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), earFlap: 0.4 });
      showHearts(0, 0.8, 0.3, 1);
      camPos = [0, 1.6, 10.5]; camTgt = [0, 2.6, 0];
      break;
    }
  }
  camera.fov = 30; camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { tug: 0.025, hit: 0.008 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 低谷段推得更狠更慢
  const slow = name === 'hit' ? 0.22 : 0.06;
  const push = 1 - slow * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'tug' && lt > REVEAL ? 0.02 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'hit' ? 0.05 : 0.16;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  sparkRoom.visible = petals.visible = name !== 'hit';
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -160, 860, 320, 40); ctx.fill();
    txt('假如你能听懂', 0, -70, 72, INK); txt('狗狗的“坏行为”', 0, 45, 88, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 800, 78, '#fff', INK, 12);
    pill('5 个最常被误会的行为', 540, 920, 40, PINK, '#fff', lt - 0.9);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是坏，只是想和你玩', 540, 520, 64, '#ffffff', '#c23f74', 12);
    txt('别打它，多陪陪它', 540, 640, 60, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你家狗狗中了几条？评论区告诉我 ↓', 540, 760, 46, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  verdict(sc, lt, gt);
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0 && name !== 'pat') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'pat' && lt < 0.4) { ctx.fillStyle = `rgba(255,240,220,${0.35 * (1 - lt / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
