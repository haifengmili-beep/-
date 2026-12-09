// 《假如你家猫有了个柯基室友》 3D 科普版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makeOwner, makeCorgi, makeCrown, CORGI } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 能量值起, 能量值止, 字幕, 英文, 新发现, 副作用]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'arrive', 0, 15, '第1天：小短腿跑得飞快\n腿短是遗传特征，肩高只有约25–30厘米', 'Day 1: Tiny legs, top speed. Short legs are inherited; shoulder height is about 25–30 cm.', '飞毛腿', '猫看晕了'],
  [3.6, 'herd', 15, 30, '第2天：开始“放牧”猫\n柯基原本是威尔士的牧牛犬，专门赶牛', 'Day 2: Herding the cat. Corgis were bred in Wales to drive cattle.', '牧牛本能', '猫被赶进墙角'],
  [3.4, 'butt', 30, 45, '第3天：猫盯上了柯基的屁股\n毛茸茸的圆屁股，有的天生就是短尾巴', 'Day 3: The cat discovers the corgi butt. Fluffy and round — some are born with short tails.', '爱心屁股', '猫忍不住拍'],
  [3.4, 'sploot', 45, 60, '第4天：学会了“青蛙趴”\n后腿往后一摊，肚子贴地好放松', 'Day 4: The sploot! Back legs stretched out, belly flat on the floor.', '青蛙趴', '猫也学会了'],
  [3.6, 'smart', 60, 75, '第5天：教什么都学得快\n聪明好训练，在《狗的智商》排名第11', 'Day 5: Learns everything fast. Ranked #11 in "The Intelligence of Dogs".', '学得超快', '零食不够用'],
  [3.4, 'queen', 75, 88, '第6天：自带“皇家”光环\n英国女王伊丽莎白二世一生养过30多只柯基', 'Day 6: Royal aura. Queen Elizabeth II owned more than 30 corgis.', '皇家光环', '猫只能当侍卫'],
  [3.8, 'zoom', 88, 100, '第7天：能量爆表，满屋跑酷\n牧牛犬精力旺盛，每天都要足量运动', 'Day 7: Maximum zoomies. Herding dogs need plenty of exercise every day.', '精力无限', '猫成了骑手'],
  [4.6, 'why', 0, 0, '柯基为什么这么能跑？\n它们是干农活的牧牛犬，小短腿里全是能量', 'Corgis are cattle-herding farm dogs from Wales — big energy in short legs.', '', ''],
  [4.8, 'back', 100, 100, '背长腿短，要护好它的腰\n少跳高、别养胖，下沙发走小坡道', 'Long back, short legs: protect the spine. Fewer jumps, healthy weight, use a ramp.', '护腰小课堂', '无'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['柯基冲鸭', '猫：放我下来', '小短腿yyds', '这屁股我能看一天', '哈哈哈哈哈', '骑柯基的猫', '+1', '涨知识了',
  '原来是牧牛犬', 'awsl', '电动小马达', '猫：我忍', '跑酷之王', '想养柯基了', '我家柯基也这样'];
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

// ------------------------------------------------------------------ 道具: 红地毯 / 皇冠 / 小坡道
const carpet = mesh(new THREE.BoxGeometry(1.3, 0.03, 4.6), std('#e64b5a', { roughness: 0.9 }), false, true); carpet.position.set(0.2, 0.02, -0.6); scene.add(carpet);
const carpetTrim = []; for (const sx of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.08, 0.035, 4.6), std('#ffcf3a'), false, true); t.position.set(0.2 + sx * 0.66, 0.022, -0.6); scene.add(t); carpetTrim.push(t); }
const crown = makeCrown();
const ramp = new THREE.Group(); scene.add(ramp);
const RAMP_A = Math.atan2(1.1, 1.8);
{ const r = box(2.12, 0.1, 0.95, '#7fd6b0', 0.03); ramp.add(r); for (let i = 0; i < 6; i++) { const st_ = box(0.07, 0.04, 0.85, '#ffffff', 0.01); st_.position.set(-0.85 + i * 0.34, 0.07, 0); ramp.add(st_); }
  ramp.position.set(1.65, 0.55, -2.2); ramp.rotation.z = -RAMP_A; }
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const glints = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#ffd84a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(s); glints.push(s); }

const cat = makeCat(); scene.add(cat.root);
const corgi = makeCorgi(); scene.add(corgi.root); corgi.crownSlot.add(crown);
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
  txt('柯基能量值', x, y, 46, '#fff', INK, 8, 'left');
  txt('C O R G I   P O W E R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`新发现: ${skill}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 250, 48, 24); ctx.fill();
  txt(isBack ? '成了好朋友' : '+1 柯基冷知识', x + 125, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.zoom], end = STARTS[IDX.why] + 0.8;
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

function setup(name, lt, dur, gt) {
  room.visible = true; yard.visible = false; stage.visible = false; yard.userData.poolG.visible = false;
  cat.root.visible = corgi.root.visible = person.root.visible = false;
  hearts.forEach(hide); glints.forEach(hide); crown.visible = false; ramp.visible = false; carpet.visible = false; carpetTrim.forEach(hide);
  for (const o of [cat.root, corgi.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  corgi.root.scale.setScalar(1.35); corgi.root.rotation.order = 'XYZ';
  vig.uniforms.uVig.value = 0.22; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.7 + i * 2); });
  clouds.forEach(c => { const u = c.userData; c.position.set(((u.x0 + gt * u.sp + 25) % 50) - 25, u.y + 0.2 * Math.sin(gt + u.x0), u.z); });
  let camPos = [0, 2.2, 11], camTgt = [0, 1.0, 0];
  switch (name) {
    case 'title': {
      corgi.root.position.set(-1.45, 0, 0.0); corgi.root.rotation.y = 0.6;
      corgi.update(gt, { wiggle: 0.9, hop: 0.6, yaw: 0.25 * Math.sin(lt * 1.7) });
      cat.root.position.set(0.85, 0, 0.6); cat.root.rotation.y = -1.15;
      cat.update(gt, { yaw: 0.45 + 0.25 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), look: -0.6 });
      person.root.position.set(0.05, 0, -1.7); person.update(lt, { salute: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'arrive': {   // 从天而降, 然后绕着猫狂奔
      const c = [0.35, 0.3];
      cat.root.position.set(c[0], 0, c[1]); cat.root.rotation.y = -1.2;
      if (lt < 0.9) {
        corgi.root.position.set(-1.3, 0, 0.6); corgi.root.rotation.y = 0.7;
        corgi.update(gt, { dropY: drop(lt), wiggle: 1, yaw: 0.2 });
      } else {
        const a = (lt - 0.9) * 3.4 + Math.PI, rx = 2.2, rz = 1.3;
        corgi.root.position.set(c[0] + Math.cos(a) * rx, 0, c[1] + Math.sin(a) * rz);
        corgi.root.rotation.y = face(-Math.sin(a) * rx, Math.cos(a) * rz);
        corgi.update(gt, { run: 1, wiggle: 1, eyes: 'happy' });
      }
      const ca = lt > 0.9 ? (lt - 0.9) * 3.4 : 0;
      cat.update(gt, { yaw: 0.3 + 0.7 * Math.sin(ca), look: Math.sin(ca), eyes: lt > 1.6 ? 'dot' : 'normal', mouth: lt > 1.6 ? 'o' : 'w' });
      L(() => { if (lt > 0.9) speedLines(corgi.root, Math.cos((lt - 0.9) * 3.4 + Math.PI) > 0 ? -1 : 1, lt - 0.9); });
      L(() => pill('肩高 ≈ 25–30cm', 540, 1250, 44, ORANGE, '#fff', lt - 1.2));
      L(() => pop('好快！', 780, 520, 80, PINK, lt - 1.9));
      break;
    }
    case 'herd': {     // 柯基在后面左右包抄, 把猫赶到墙角
      room.visible = false; yard.visible = true; setSky('#5fa9f0', '#c9ecff');
      const k = smooth(lt / 3.0);
      const cx = lerp(1.7, -1.1, k), cz = lerp(0.8, 0.2, k);
      cat.root.position.set(cx, 0, cz); cat.root.rotation.y = -1.45;
      cat.update(gt, { walk: lt < 3 ? 1 : 0, yaw: 0.75, ears: 0.8, eyes: 'dot', mouth: 'o' });
      const zig = 0.45 * Math.sin(lt * 7);
      corgi.root.position.set(cx + 2.1, 0, cz + zig); corgi.root.rotation.y = -Math.PI / 2 - 0.5 * Math.cos(lt * 7);
      corgi.update(gt, { run: lt < 3 ? 0.7 : 0, wiggle: 1, yaw: 0.2 * Math.sin(lt * 9), pant: true });
      camPos = [0, 2.2, 11.5]; camTgt = [0, 1.0, 0.2];
      L(() => { const [x, y] = proj(corgi.headPivot, [0, 1.3, 0.3]); pop(Math.floor(lt * 3) % 2 ? '汪！' : '赶！', Math.max(x, 470), Math.max(y, 380), 60, ORANGE, lt - 0.4); });
      L(() => pill('低个子 → 躲开牛蹄子', 540, 1250, 42, MINT, '#fff', lt - 1.6));
      L(() => pop('被包围了…', 760, 470, 64, LAV, lt - 2.4));
      break;
    }
    case 'butt': {     // 屁股对着镜头扭, 猫伸爪拍
      corgi.root.position.set(-0.45, 0, -0.2); corgi.root.rotation.y = 2.45;
      corgi.update(gt, { wiggle: 1.3, yaw: -0.6, pant: true });
      cat.root.position.set(1.25, 0, 1.05); cat.root.rotation.y = -1.5;
      const patting = lt > 1.3;
      cat.update(gt, { yaw: 0.35, pitch: 0.2, look: -0.6, eyes: patting ? 'happy' : 'normal' });
      if (patting) cat.legs[1].rotation.x = -1.0 - 0.35 * Math.abs(Math.sin(gt * 7));
      hearts.forEach((h, i) => { if (i > 5 || lt < 0.5) return; h.visible = true; const u = (lt * 0.6 + i / 6) % 1; const p = corgi.butt.getWorldPosition(new THREE.Vector3()); h.position.set(p.x + 0.4 * Math.sin(i * 2.3), p.y + 0.5 + u * 1.6, p.z + 0.3); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.3, 2.0, 10.5]; camTgt = [0.2, 0.9, 0.3];
      L(() => { const [x, y] = proj(corgi.butt, [0, 0.9, 0]); pill('爱心屁股 ♥', x, y, 46, PINK, '#fff', lt - 0.6); });
      L(() => pop('扭扭扭', 760, 520, 76, ORANGE, lt - 1.0));
      L(() => pop('啪啪', 820, 980, 60, LAV, lt - 1.5));
      break;
    }
    case 'sploot': {   // 青蛙趴, 猫跟着学
      const s1 = smooth((lt - 0.5) / 0.4), s2 = smooth((lt - 1.7) / 0.4);
      corgi.root.position.set(-1.45, 0, 0.0); corgi.root.rotation.y = 0.8;
      corgi.update(gt, { sploot: s1, wiggle: 0.3, eyes: s1 > 0.5 ? 'happy' : 'normal', yaw: 0.35, pant: true });
      cat.root.position.set(1.25, 0, 0.6); cat.root.rotation.y = -1.2;
      cat.update(gt, { yaw: 0.45, look: -0.5, dropY: -0.22 * s2, eyes: s2 > 0.5 ? 'happy' : 'normal' });
      cat.legs.forEach(l => { l.rotation.x = -1.35 * s2; });
      camPos = [0.2, 2.4, 10.5]; camTgt = [0, 0.7, 0.2];
      L(() => pop('啪叽～', 540, 560, 84, ORANGE, lt - 0.6));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pill('猫也学会了', x, y, 42, PINK, '#fff', lt - 2.0); });
      break;
    }
    case 'smart': {    // 转圈 + 握手
      person.root.position.set(1.4, 0, -0.7); person.root.rotation.y = -0.7; person.update(lt, { reachL: lt > 1.5, headYaw: -0.2 });
      const spin = smooth((lt - 0.4) / 0.9) * Math.PI * 2;
      corgi.root.position.set(0.0, 0, 0.1); corgi.root.rotation.y = 0.9 + spin;
      corgi.update(gt, { paw: lt > 1.6 && lt < 2.6, hop: lt > 2.7 ? 0.6 : 0, wiggle: 1, eyes: lt > 2.6 ? 'happy' : 'normal', pitch: lt > 1.6 ? -0.2 : 0, yaw: -0.2 });
      cat.root.position.set(-2.0, 0, 0.8); cat.root.rotation.y = 1.2;
      cat.update(gt, { yaw: -0.45, look: 0.6, eyes: lt > 2.6 ? 'dot' : 'normal', mouth: lt > 2.6 ? 'o' : 'w' });
      camPos = [0, 2.3, 11]; camTgt = [0, 1.1, 0];
      L(() => pill('转圈 ✓', 360, 470, 46, MINT, '#fff', lt - 1.2));
      L(() => pill('握手 ✓', 720, 470, 46, MINT, '#fff', lt - 2.0));
      L(() => pop('猫：我也会…吧？', 300, 1240, 46, LAV, lt - 2.6));
      break;
    }
    case 'queen': {    // 红地毯 + 皇冠
      carpet.visible = true; carpetTrim.forEach(t => { t.visible = true; });
      const k = smooth(lt / 2.4);
      corgi.root.position.set(0.2, 0, lerp(-2.4, 0.4, k)); corgi.root.rotation.y = 0;
      crown.visible = true; crown.scale.setScalar(lt < 0.3 ? 0.01 : 1); crown.position.y = (1 - bounce(clamp((lt - 0.3) / 0.6))) * 1.5;
      corgi.update(gt, { walk: k < 1 ? 1 : 0, wiggle: 0.8, pant: false, pitch: -0.1, eyes: lt > 2.5 ? 'happy' : 'normal' });
      cat.root.position.set(1.7, 0, 0.9); cat.root.rotation.y = -1.2; cat.root.scale.setScalar(0.85);
      cat.update(gt, { pitch: lt > 1.2 ? 0.45 : 0, yaw: 0.4, eyes: lt > 1.2 ? 'happy' : 'normal' });
      hemi.color.set('#fff2dc');
      glints.forEach((s, i) => { s.visible = true; const u = (lt * 0.7 + i / 14) % 1; const a = i * 2.4 + lt; s.position.set(corgi.root.position.x + Math.cos(a) * 0.9, 0.4 + u * 2.4, corgi.root.position.z + Math.sin(a) * 0.6); s.scale.setScalar(0.45 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.4, 2.3, 10.5]; camTgt = [0.3, 1.0, 0];
      L(() => pop('陛下驾到～', 540, 520, 80, GOLD, lt - 0.9));
      L(() => pill('30+ 只柯基', 540, 1250, 46, '#e64b5a', '#fff', lt - 1.9));
      break;
    }
    case 'zoom': {     // 猫骑在柯基背上满屋跑
      const a = lt * 3.3, rx = 2.3, rz = 1.35;
      corgi.root.position.set(0.3 + Math.cos(a) * rx, 0, 0.1 + Math.sin(a) * rz);
      corgi.root.rotation.y = face(-Math.sin(a) * rx, Math.cos(a) * rz);
      corgi.update(gt, { run: 1, wiggle: 1.2, eyes: 'happy' });
      cat.root.scale.setScalar(0.55);
      const off = new THREE.Vector3(0, 1.32 + 0.08 * Math.abs(Math.sin(gt * 22)), -0.25).applyAxisAngle(new THREE.Vector3(0, 1, 0), corgi.root.rotation.y);
      cat.root.position.copy(corgi.root.position).add(off); cat.root.rotation.y = corgi.root.rotation.y;
      const fun = lt > 2.2;
      cat.update(gt, { ears: fun ? 0 : 1, eyes: fun ? 'happy' : 'dot', mouth: fun ? 'w' : 'o', yaw: 0.3 * Math.sin(gt * 3), tilt: 0.2 * Math.sin(gt * 5) });
      camPos = [0.3, 2.6, 12]; camTgt = [0.3, 0.9, 0];
      L(() => speedLines(corgi.root, Math.cos(a) > 0 ? -1 : 1, lt));
      L(() => pop('冲鸭！', 540, 560, 110, '#ff3d6e', lt - 0.4));
      L(() => pop('能量 MAX', 540, 1260, 72, GOLD, lt - 2.4));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      corgi.root.scale.setScalar(1.35); corgi.root.rotation.y = 0.6 + 0.3 * Math.sin(lt * 0.7);
      corgi.update(gt, { dropY: drop(lt), wiggle: 1, yaw: -0.3 * Math.sin(lt * 1.3), tilt: 0.2 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['原产：英国威尔士', '工作：赶牛、看守农场', '个子矮 → 贴着地面赶牛', '整天干活 → 精力旺盛']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 1.9, 9.6]; camTgt = [0, 1.0, 0];
      break;
    }
    case 'back': {     // 沿小坡道下沙发, 和猫一起青蛙趴
      hemi.color.set('#ffe6d6'); sun.color.set('#ffe2c4');
      ramp.visible = true;
      const k = smooth((lt - 0.2) / 1.6);
      corgi.root.scale.setScalar(1.05);
      const top = new THREE.Vector3(0.75, 1.15, -2.2), bot = new THREE.Vector3(2.45, 0.05, -2.2);
      corgi.root.position.copy(top).lerp(bot, k); corgi.root.rotation.order = 'YXZ'; corgi.root.rotation.set(k < 1 && k > 0 ? RAMP_A : 0, k < 1 ? Math.PI / 2 : -0.9, 0);
      const sp = smooth((lt - 2.3) / 0.4);
      corgi.update(gt, { walk: k < 1 ? 1 : 0, sploot: sp, wiggle: 0.6, eyes: lt > 2.4 ? 'happy' : 'normal', pant: lt < 2.3 });
      cat.root.position.set(-0.35, 0, -0.7); cat.root.rotation.y = 1.25;
      const cs = smooth((lt - 2.6) / 0.4);
      cat.update(gt, { yaw: -0.45, eyes: lt > 2.6 ? 'happy' : 'normal', dropY: -0.22 * cs });
      cat.legs.forEach(l => { l.rotation.x = -1.35 * cs; });
      person.root.position.set(3.05, 0, -0.5); person.root.rotation.y = -0.8; person.update(lt, { wave: lt > 2.2, headYaw: -0.3 });
      hearts.forEach((h, i) => { if (i > 11 || lt < 2.2) return; h.visible = true; const u = (lt * 0.35 + i / 12) % 1; h.position.set(1.4 + Math.sin(i * 2.1) * 1.7, 0.6 + u * 3.0, -1.2 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [1.2, 3.0, 9.5]; camTgt = [1.2, 0.6, -1.4];
      L(() => { const [x, y] = proj(ramp, [0, 0.3, 0]); pill('小坡道 ✓', x, y - 40, 42, MINT, '#fff', lt - 0.6); });
      L(() => pill('控制体重 ✓', 760, 1250, 42, MINT, '#fff', lt - 1.8));
      L(() => pill('少从高处跳 ✓', 330, 1250, 42, MINT, '#fff', lt - 2.4));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      corgi.root.scale.setScalar(1.0); corgi.root.position.set(-1.0, 0, 0); corgi.root.rotation.y = 0.55 + 0.15 * Math.sin(lt * 1.2);
      corgi.update(gt, { wiggle: 1.2, hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2) });
      cat.root.scale.setScalar(0.62); cat.root.position.set(0.55, 0, 0.4); cat.root.rotation.y = -1.2 + 0.15 * Math.sin(lt * 1.3);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.45 + 0.2 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { zoom: 0.025 };
const XSHIFT = { why: 0, end: 0.15, title: 0.3, herd: 0.2, smart: 0, queen: 0.2, zoom: 0, back: 0 };
const ZOOM = { zoom: 1.75, back: 1.55, end: 1.4, why: 1.3 }, LIFT = { end: 0, why: 0.3, title: 0.2 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 大场面震屏
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'arrive' && lt < 0.9 && lt > 0.45) sh += 0.05;
  if (name === 'sploot' && lt > 0.6 && lt < 0.85) sh += 0.04;
  const far = ZOOM[name] ?? 1.5;
  camTgt[1] += LIFT[name] ?? 0.4;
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
    txt('假如你家猫', 0, -58, 76, INK); txt('有了个柯基室友', 0, 52, 88, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 560, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('柯基：小短腿，大能量', 540, 560, 72, '#ffffff', '#c23f74', 12);
    txt('你最喜欢柯基哪一点？', 540, 690, 58, INK, '#ffffff', 10);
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
