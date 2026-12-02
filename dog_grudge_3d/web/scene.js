// 《你家的狗狗被打了，会记仇吗？》 29 个镜头 x 2 秒 = 58 秒. window.renderAt(t) 决定性出一帧
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, back, lerp, bounce, rng, canvasTex, std, mesh, box, makeSparkles } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeBreed } from './dogs.js';

const W = 1080, H = 1920, FONT = '"WenQuanYi Zen Hei", sans-serif', INK = '#42263f';
await document.fonts.load(`80px ${FONT}`, '狗');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.15, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'), ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun); scene.add(sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.far = 40; }

// ------------------------------------------------------------------ 客厅
const plank = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let x = (y / 64 % 2) * 120; x < w; x += 240) g.fillRect(x, y, 3, 64); }
});
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
const floor = mesh(new THREE.PlaneGeometry(40, 40), std('#fff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 48), std('#fff3c9'), false, true); rug.position.set(0, 0.015, 0.2); scene.add(rug);
const rug2 = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.035, 48), std('#bfe3f7'), false, true); rug2.position.set(0, 0.02, 0.2); scene.add(rug2);
const wallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2a7c3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); });
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(10, 4);
const wallM = std('#ffffff', { map: wallTex });
const wall = mesh(new THREE.PlaneGeometry(40, 14), wallM, false, true); wall.position.set(0, 7, -5); scene.add(wall);
const wallL = mesh(new THREE.PlaneGeometry(40, 14), wallM, false, true); wallL.rotation.y = Math.PI / 2; wallL.position.set(-6, 7, 0); scene.add(wallL);
const skirting = box(40, 0.22, 0.08, '#fff6ea', 0.02); skirting.position.set(0, 0.11, -4.96); scene.add(skirting);
const skirtingL = box(0.08, 0.22, 40, '#fff6ea', 0.02); skirtingL.position.set(-5.96, 0.11, 0); scene.add(skirtingL);
// 窗户 (白天天蓝 / 夜里深蓝 + 月亮) + 会飘的窗帘
const glassM = std('#bfe6ff', { emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.6 });
const win = new THREE.Group(); win.position.set(2.2, 3.7, -4.94); scene.add(win);
{ const g_ = mesh(new THREE.PlaneGeometry(2.2, 1.6), glassM, false, false); win.add(g_);
  for (const [w_, h_, x, y] of [[2.4, 0.12, 0, 0.86], [2.4, 0.12, 0, -0.86], [0.12, 1.8, -1.14, 0], [0.12, 1.8, 1.14, 0], [0.08, 1.6, 0, 0], [2.2, 0.08, 0, 0]]) { const f = box(w_, h_, 0.1, '#fff6ea', 0.03); f.position.set(x, y, 0.04); win.add(f); } }
const moon = mesh(new THREE.CircleGeometry(0.22, 24), std('#fff6c8', { emissive: new THREE.Color('#fff6c8'), emissiveIntensity: 1.4 }), false, false); moon.position.set(0.6, 0.4, 0.02); win.add(moon);
const curtains = [];
for (const sx of [-1, 1]) {
  const piv = new THREE.Group(); piv.position.set(2.2 + sx * 1.45, 4.75, -4.8); scene.add(piv);
  const c = box(0.6, 2.4, 0.08, std('#ffffff', { map: patTex('dots', '#fff0b8', ['#ffffff', '#ffc2d6']) }), 0.04); c.position.y = -1.2; piv.add(c);
  curtains.push(piv);
}
// 挂钟
const clock = new THREE.Group(); clock.position.set(-2.4, 2.8, -4.92); scene.add(clock);
const clockFaceM = std('#fff9ee', { emissive: new THREE.Color('#fff9ee'), emissiveIntensity: 0.1 });
{ const rim = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32), std('#ff8fab')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const face = mesh(new THREE.CircleGeometry(0.52, 32), clockFaceM, false, false); face.position.z = 0.065; clock.add(face);
  for (let i = 0; i < 12; i++) { const m = box(i % 3 ? 0.03 : 0.05, i % 3 ? 0.07 : 0.12, 0.02, '#6b4134', 0.005); const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0.07); m.rotation.z = -a; clock.add(m); } }
const hourH = new THREE.Group(), minH = new THREE.Group(); hourH.position.z = 0.08; minH.position.z = 0.09; clock.add(hourH, minH);
{ const h_ = box(0.05, 0.26, 0.02, '#6b4134', 0.01); h_.position.y = 0.11; hourH.add(h_); const m_ = box(0.035, 0.4, 0.02, '#f08fb2', 0.01); m_.position.y = 0.18; minH.add(m_); const c_ = box(0.08, 0.08, 0.04, '#6b4134', 0.02); c_.position.z = 0.1; clock.add(c_); }
const setClock = (h, m) => { minH.rotation.z = -m / 60 * Math.PI * 2; hourH.rotation.z = -(h + m / 60) / 12 * Math.PI * 2; };
// 门框 (走廊)
const door = new THREE.Group(); door.position.set(-4.0, 0, -4.95); scene.add(door);
{ const d = box(1.5, 2.9, 0.06, '#c98a5a', 0.03); d.position.set(0, 1.45, 0.02); door.add(d);
  for (const [w_, h_, x, y] of [[0.14, 3.1, -0.82, 1.55], [0.14, 3.1, 0.82, 1.55], [1.78, 0.14, 0, 3.05]]) { const f = box(w_, h_, 0.14, '#fff6ea', 0.03); f.position.set(x, y, 0.05); door.add(f); }
  const knob = box(0.1, 0.1, 0.1, '#ffd76a', 0.04); knob.position.set(0.55, 1.4, 0.1); door.add(knob); }
// 沙发 + 抱枕
const sofa = new THREE.Group(); sofa.position.set(2.2, 0, -4.0); scene.add(sofa);
const sofaM = std('#c9b3ee'), sofaDk = std('#a98fdc');
{ const base = box(3.4, 0.5, 1.2, sofaM, 0.12); base.position.y = 0.5; sofa.add(base);
  for (const x of [-0.8, 0.8]) { const c = box(1.55, 0.24, 1.0, sofaM, 0.12); c.position.set(x, 0.86, 0.06); sofa.add(c); }
  const bk = box(3.4, 1.0, 0.35, sofaDk, 0.14); bk.position.set(0, 1.2, -0.45); sofa.add(bk);
  for (const x of [-1.62, 1.62]) { const a = box(0.36, 0.8, 1.22, sofaDk, 0.14); a.position.set(x, 0.75, 0); sofa.add(a); }
  for (const x of [-1.5, 1.5]) for (const z of [-0.45, 0.45]) { const l = box(0.12, 0.26, 0.12, '#8a5a42', 0.03); l.position.set(x, 0.13, z); sofa.add(l); } }
const pillowM1 = std('#ffffff', { map: patTex('dots', '#fff0b8', ['#ffffff', '#ffc2d6']) }), pillowM2 = std('#ffffff', { map: patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']) });
const pillowA = box(0.7, 0.62, 0.22, pillowM1, 0.12); pillowA.position.set(1.2, 1.3, -4.2); pillowA.rotation.set(-0.2, 0, 0.15); scene.add(pillowA);
const pillowB = box(0.7, 0.62, 0.22, pillowM2, 0.12); pillowB.position.set(3.1, 1.3, -4.2); pillowB.rotation.set(-0.2, 0, -0.12); scene.add(pillowB);
// 茶几
const table = new THREE.Group(); table.position.set(-0.4, 0, -2.4); scene.add(table);
{ const top = box(2.0, 0.12, 1.0, '#fff6ea', 0.04); top.position.y = 0.78; table.add(top); for (const x of [-0.85, 0.85]) for (const z of [-0.38, 0.38]) { const l = box(0.1, 0.74, 0.1, '#c98a5a', 0.03); l.position.set(x, 0.37, z); table.add(l); }
  const mug = box(0.18, 0.2, 0.18, '#ff8fab', 0.05); mug.position.set(0.6, 0.94, 0.1); table.add(mug); }
// 道具: 卷起的报纸 / 破抱枕 / 骨头玩偶 x2 / 拖鞋 x2 / 零食
function makePaper() { const g = new THREE.Group(); const r = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 12), std('#f4efe2')); r.rotation.z = Math.PI / 2; g.add(r); for (const x of [-0.25, 0.25]) { const l = mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.04, 12), std('#9a9488')); l.rotation.z = Math.PI / 2; l.position.x = x; g.add(l); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const paperProp = makePaper(); scene.add(paperProp);
const tornPillow = new THREE.Group(); scene.add(tornPillow);
{ const p = box(0.9, 0.3, 0.8, pillowM1, 0.14); p.position.y = 0.15; p.rotation.y = 0.3; tornPillow.add(p);
  const hole = box(0.36, 0.05, 0.22, '#f3e6d6', 0.03); hole.position.set(0.15, 0.31, 0.18); hole.rotation.y = 0.3; tornPillow.add(hole);
  const r = rng(77); for (let i = 0; i < 12; i++) { const s_ = 0.08 + r() * 0.1; const c = box(s_, s_, s_, std('#ffffff', { emissive: new THREE.Color('#fff4e8'), emissiveIntensity: 0.55 }), s_ * 0.45); c.position.set(0.15 + (r() - 0.3) * 0.9, 0.3 + r() * 0.1 - (i > 6 ? 0.25 : 0), 0.25 + r() * 0.6); tornPillow.add(c); } }
function makeToy() { const g = new THREE.Group(), m = std('#ff9cc0'); const b = box(0.5, 0.13, 0.14, m, 0.06); g.add(b); for (const x of [-0.27, 0.27]) for (const y of [-0.07, 0.07]) { const k = box(0.15, 0.15, 0.16, m, 0.07); k.position.set(x, y, 0); g.add(k); } const st_ = box(0.06, 0.15, 0.15, '#ffffff', 0.02); g.add(st_); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const toyFloor = makeToy(); scene.add(toyFloor);
function makeSlipper() { const g = new THREE.Group(); const s_ = box(0.24, 0.08, 0.52, '#ffb3c8', 0.04); s_.position.y = 0.04; g.add(s_); const top = box(0.25, 0.12, 0.24, '#fff6ea', 0.06); top.position.set(0, 0.12, 0.1); g.add(top); const pom = box(0.1, 0.1, 0.1, '#ff8fab', 0.05); pom.position.set(0, 0.2, 0.16); g.add(pom); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const slipperFloor = makeSlipper(); scene.add(slipperFloor);

// 角色
const girl = makeGirl('F'); scene.add(girl.root);
const KEYS = ['golden', 'lab', 'shiba', 'corgi', 'collie', 'husky', 'teddy'];
const dogs = {}; KEYS.forEach(k => { dogs[k] = makeBreed(k); scene.add(dogs[k].root); });
const toyMouth = makeToy(); toyMouth.rotation.y = 0; dogs.lab.mouthSlot.add(toyMouth);
const slipperMouth = makeSlipper(); slipperMouth.rotation.set(0, Math.PI / 2, 0); slipperMouth.position.y = -0.1; dogs.collie.mouthSlot.add(slipperMouth);
const snack = new THREE.Group(); { const s_ = box(0.24, 0.07, 0.09, '#e6b57e', 0.03); snack.add(s_); for (const x of [-0.12, 0.12]) { const k = box(0.09, 0.11, 0.1, '#e6b57e', 0.04); k.position.x = x; snack.add(k); } }
snack.position.set(0, -1.0, 0.12); girl.arms[1].add(snack);

// 闪光星星 + 花瓣 + 棉絮
const sparkle = makeSparkles(80, [14, 7, 10], '#fff7c0', 0.12, 4); scene.add(sparkle);
const petals = makeSparkles(45, [14, 7, 10], '#ffc4d6', 0.16, 8, -0.5); scene.add(petals);
const fluffTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const NF = 220, fluffPos = new Float32Array(NF * 3), fr = rng(42);
const fluffSeed = Array.from({ length: NF }, () => [fr(), fr(), fr(), fr(), fr()]);
const fluffGeo = new THREE.BufferGeometry(); fluffGeo.setAttribute('position', new THREE.BufferAttribute(fluffPos, 3));
const fluff = new THREE.Points(fluffGeo, new THREE.PointsMaterial({ map: fluffTex, size: 0.16, transparent: true, depthWrite: false, color: '#ffffff' })); fluff.frustumCulled = false; scene.add(fluff);
function setFluff(mode, lt, c = [0, 1, 0], spread = 3) {
  fluff.visible = true;
  fluffSeed.forEach(([a, b, d, e, f], i) => {
    let x, y, z;
    if (mode === 'float') { x = c[0] + (a - 0.5) * spread; z = c[2] + (b - 0.5) * spread; y = c[1] + ((d * 3 - lt * 0.25 * (0.5 + e)) % 3 + 3) % 3; x += 0.15 * Math.sin(lt * 1.2 + i); }
    else { // 炸开: 从中心向外, 慢慢减速, 然后悬停
      const th = a * Math.PI * 2, ph = Math.acos(2 * b - 1), R = spread * (0.35 + 0.65 * d);
      const k = mode === 'burst' ? 1 - Math.exp(-2.2 * lt) : 0.9 + 0.05 * lt;
      x = c[0] + Math.sin(ph) * Math.cos(th) * R * k; y = c[1] + Math.abs(Math.cos(ph)) * R * k * 0.8 + 0.05 * Math.sin(lt * 2 + i); z = c[2] + Math.sin(ph) * Math.sin(th) * R * k * 0.8;
      if (mode === 'hang') { x += 0.12 * Math.sin(lt * 0.9 + i); y += 0.1 * Math.sin(lt * 0.7 + i * 2); }
    }
    fluffPos[i * 3] = x; fluffPos[i * 3 + 1] = y; fluffPos[i * 3 + 2] = z;
  });
  fluffGeo.attributes.position.needsUpdate = true;
}

// ------------------------------------------------------------------ 光线预设
const BG = new THREE.Color();
function light(kind) {
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); bloom.strength = 0.15;
  wallM.emissive = new THREE.Color('#000000'); wallM.emissiveIntensity = 0; glassM.color.set('#bfe6ff'); glassM.emissive.set('#bfe6ff'); moon.visible = false;
  clockFaceM.emissiveIntensity = 0.1;
  if (kind === 'day') { hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; BG.set('#f2a7c3'); }
  if (kind === 'warmBack') { hemi.color.set('#ffe6d0'); hemi.groundColor.set('#b98aa8'); hemi.intensity = 1.1; sun.color.set('#ffcf8a'); sun.intensity = 3.2; sun.position.set(-1, 6, -9); glassM.emissive.set('#ffe0a8'); bloom.strength = 0.4; BG.set('#f2a7c3'); }
  if (kind === 'night') { hemi.color.set('#8a9ae0'); hemi.groundColor.set('#3a3060'); hemi.intensity = 1.0; sun.color.set('#b9ccff'); sun.intensity = 1.8; sun.position.set(4, 7, 5); glassM.color.set('#1e2a5a'); glassM.emissive.set('#1e2a5a'); moon.visible = true; bloom.strength = 0.35; BG.set('#1f2240'); }
  if (kind === 'morning') { hemi.color.set('#fff6e6'); hemi.groundColor.set('#c9a2b8'); hemi.intensity = 1.55; sun.color.set('#ffe2b0'); sun.intensity = 2.5; sun.position.set(6, 8, -2); BG.set('#f2a7c3'); }
  if (kind === 'dim') { hemi.color.set('#e8e4f0'); hemi.groundColor.set('#9a8aa0'); hemi.intensity = 1.05; sun.color.set('#e8eaf5'); sun.intensity = 1.4; BG.set('#d8b8c8'); }
  if (kind === 'backlit') { hemi.color.set('#ffe9d6'); hemi.groundColor.set('#a8809a'); hemi.intensity = 0.9; sun.color.set('#ffd79a'); sun.intensity = 3.4; sun.position.set(0, 6, -10); wallM.emissive = new THREE.Color('#ffd9b0'); wallM.emissiveIntensity = 0.55; bloom.strength = 0.55; BG.set('#ffd9b0'); }
  scene.background = BG;
}

// ------------------------------------------------------------------ 镜头工具
let shakeAmt = 0;
function cam(pos, tgt, fov = 32, lt = 1, punch = true) {
  const k = punch ? 1.14 - 0.14 * back(lt / 0.35) : 1;
  const P = new THREE.Vector3(...pos), T = new THREE.Vector3(...tgt);
  P.sub(T).multiplyScalar(k).add(T);
  // 手持式轻晃 + 震屏
  const tt = TNOW;
  P.x += 0.03 * Math.sin(tt * 1.3) + shakeAmt * Math.sin(tt * 47); P.y += 0.025 * Math.sin(tt * 1.7 + 1) + shakeAmt * Math.sin(tt * 53 + 2);
  camera.position.copy(P); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(T);
}
const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let TNOW = 0;
function place(obj, x, z, ry = 0, s = 1) { obj.root.visible = true; obj.root.position.set(x, 0, z); obj.root.rotation.set(0, ry, 0); obj.root.scale.setScalar(s); }
const FACE = { toCam: 0, away: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 };

// ------------------------------------------------------------------ 字幕 / 卡片
const SUBS = [
  null, ['一次“教训”之后……', 'After one "lesson"...'], ['七种狗，七种反应', '7 dogs, 7 reactions'],
  ['金毛：我错了……', "Golden: I'm sorry..."], ['5 分钟后', '5 minutes later', 'chip'], ['刚才发生什么了？', 'Wait, what happened?'],
  ['拉布拉多：肯定是我的错', 'Lab: It must be my fault'], ['我去拿个礼物', 'Let me get you a gift'], ['这个给你，别生气了', "For you. Don't be mad."],
  ['柴犬：哼。', 'Shiba: Hmph.'], ['本柴不接受道歉', 'This Shiba accepts no apology'], ['零食也不行', 'Not even for snacks'],
  ['柯基：我去冷静一下', 'Corgi: I need a moment'], ['屁股对着你', 'Butt facing you'], ['但会偷偷看你', '...but sneaks a peek'],
  ['边牧：好的，我记住了', 'Border Collie: Noted.'], ['凌晨 3 点', '3:00 AM', 'chip'], ['第二天，拖鞋失踪了', 'Next day, a slipper is missing'],
  ['哈士奇：你凶我？', 'Husky: You yelled at ME?'], ['那这个家就别要了', 'Then goodbye, house'], ['嗷呜——', 'Awoooo——'],
  ['泰迪：……', 'Teddy: ...'], ['委屈，但还是来找你', 'Hurt, but still comes to you'], null,
  ['科学家说：狗不会“记仇”', "Scientists: dogs don't hold grudges"], ['但它会记住，谁让它害怕', 'But they remember who scared them'],
  ['讨好、躲开、闹腾|都是在问你一句话', 'Pleasing, hiding, acting out — all ask one thing'], null, null,
];
// 冷知识卡: [镜头号(0 起), 行1, 行2, 星数]
const CARDS = [
  [5, '低头、夹尾是“安抚信号”', '意思是“别凶啦”', 1], [8, '“愧疚脸”是在看你脸色', '它并不知道错在哪', 0],
  [11, '扭头是在给冲突“降温”', '柴犬天生比较独立', 3], [14, '背对你是不想吵架', '偷看说明它很在意你', 2],
  [17, '不是报复，是脑子太聪明', '精力没处用', 4], [20, '狗不会策划报复', '拆家是在释放压力', 5], [23, '研究发现：狗见到主人时', '眼泪会变多', 0],
];
function txt(s, x, y, size, fill, stroke = INK, lw = 10, weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function drawSub(i, lt) {
  const S = SUBS[i]; if (!S) return;
  if (S[2] === 'chip') { // 时间戳小标签: 左上角弹出
    const a = back(clamp(lt / 0.3)); ctx.save(); ctx.translate(300, 300 + 4 * Math.sin(TNOW * 3)); ctx.scale(a, a); ctx.rotate(-0.04);
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.roundRect(-220, -70, 440, 140, 40); ctx.fill();
    txt(S[0], 0, -10, 72, '#ffffff', INK, 10); txt(S[1], 0, 48, 30, '#fff6ea', null); ctx.restore(); return;
  }
  const lines = S[0].split('|');
  lines.forEach((ln, j) => {
    const a = back(clamp((lt - j * 0.12) / 0.3)), y = 1590 + (j - (lines.length - 1)) * 96 + 3 * Math.sin(TNOW * 3 + j);
    ctx.save(); ctx.translate(540, y); ctx.scale(a, a); txt(ln, 0, 0, ln.length > 10 ? 70 : 82, '#ffe14d', INK, 16); ctx.restore();
  });
  const a2 = clamp((lt - 0.2) / 0.3); ctx.globalAlpha = a2; txt(S[1], 540, 1680, 34, '#ffffff', INK, 7); ctx.globalAlpha = 1;
}
function bulb(x, y) {
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(x, y - 6, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9b3ee'; ctx.beginPath(); ctx.roundRect(x - 14, y + 20, 28, 18, 5); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x - 6, y - 12, 12, 3.4, 4.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 5;
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.55, r0 = 40 + 3 * Math.sin(TNOW * 6 + k); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y - 6 + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * (r0 + 12), y - 6 + Math.sin(a) * (r0 + 12)); ctx.stroke(); }
}
function drawCard(t) {
  for (const [si, l1, l2, n] of CARDS) {
    const t0 = si * 2 + 0.25, t1 = si * 2 + 2.5;
    if (t < t0 || t > t1) continue;
    const a = smooth((t - t0) / 0.35), o = 1 - smooth((t - t1 + 0.25) / 0.25);
    ctx.save(); ctx.globalAlpha = o; ctx.translate(0, (1 - a) * 380 + 4 * Math.sin(TNOW * 2.5));
    const y0 = 1225;
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect(50, y0, 980, 240, 40); ctx.fill();
    ctx.strokeStyle = '#ffb3c8'; ctx.lineWidth = 6; ctx.stroke();
    bulb(135, y0 + 120);
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.roundRect(200, y0 + 26, 150, 56, 28); ctx.fill();
    txt('冷知识', 275, y0 + 55, 36, '#ffffff', null);
    ctx.textAlign = 'right'; ctx.font = `bold 30px ${FONT}`; ctx.fillStyle = '#8a6a84'; ctx.textBaseline = 'middle'; ctx.fillText('记仇指数', 790, y0 + 55);
    for (let k = 0; k < 5; k++) { const on = k < n, pop = on ? back(clamp((t - t0 - 0.3 - k * 0.08) / 0.25)) : 1; ctx.save(); ctx.translate(825 + k * 42, y0 + 55); ctx.scale(pop, pop); txt(on ? '★' : '☆', 0, 0, 40, on ? '#ffb020' : '#d8c8d4', null); ctx.restore(); }
    if (n === 5) { const p = back(clamp((t - t0 - 0.8) / 0.3)); ctx.save(); ctx.translate(950, y0 + 8); ctx.rotate(0.18); ctx.scale(p, p); ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.roundRect(-62, -26, 124, 52, 16); ctx.fill(); txt('爆表', 0, 0, 34, '#ffffff', null); ctx.restore(); }
    ctx.textAlign = 'left'; ctx.font = `bold 46px ${FONT}`; ctx.fillStyle = INK;
    ctx.fillText(l1, 205, y0 + 128); ctx.fillText(l2, 205, y0 + 190);
    ctx.restore();
  }
}
const DANMU = ['哈哈哈哈哈哈', '我家二哈一模一样', '沙发：我做错了什么', '拆家狂魔上线', '这就是哈士奇', '笑死 打它它拆家', '心疼沙发三秒', '嗷呜嗷呜', '主人：我的抱枕！', '典型的二哈', '这眼神绝了', '哈哈哈哈笑不活了'];
function drawDanmu(t, t0) {
  const r = rng(9);
  for (let i = 0; i < 26; i++) {
    const s = DANMU[i % DANMU.length], st = t0 + r() * 3.2, sp = 380 + r() * 260, y = 220 + Math.floor(r() * 13) * 78, sz = 40 + r() * 10;
    const x = 1120 - (t - st) * sp; if (t < st || x < -600) continue;
    ctx.font = `bold ${sz}px ${FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(66,38,63,0.8)'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y); ctx.fillStyle = ['#ffffff', '#ffe14d', '#ffc2d6', '#bfe6ff'][i % 4]; ctx.fillText(s, x, y);
  }
}

// ------------------------------------------------------------------ 29 个镜头
const sit = { pose: 'sit' };
const S = [];
// 1 开场: 逆光棉絮 + 被咬破的抱枕, 空无一狗
S.push((lt) => {
  light('warmBack'); tornPillow.visible = true; tornPillow.position.set(0.3, 0, 0.4); tornPillow.rotation.y = 0.2;
  setFluff('float', TNOW, [0.3, 0, 0.4], 3.5);
  cam(L([1.8, 1.9, 5.4], [1.3, 1.4, 4.2], smooth(lt / 2)), [0.2, 0.6, 0.0], 32, lt, false);
});
// 2 主人鼓腮, 报纸拍在茶几上
S.push((lt) => {
  light('day'); table.visible = true; place(girl, -0.4, -3.4, 0);
  const sl = lt < 0.55 ? 0 : lt < 0.7 ? smooth((lt - 0.55) / 0.15) : 1 - 0.15 * smooth((lt - 0.9) / 0.6);
  girl.update(TNOW, { mood: 'angry', paper: true, slap: sl, headPitch: 0.15, look: 0 });
  shakeAmt = lt > 0.68 && lt < 0.95 ? 0.05 * (1 - (lt - 0.68) / 0.27) : 0;
  cam(L([1.6, 4.6, 1.2], [1.4, 4.3, 0.9], smooth(lt / 2)), [-0.4, 1.7, -2.8], 34, lt);
});
// 3 七只狗排排坐, 耳朵全耷拉 (低机位横移)
S.push((lt) => {
  light('day');
  KEYS.forEach((k, i) => { place(dogs[k], -4.2 + i * 1.4, 0.4, 0, 0.9); dogs[k].update(TNOW + i, { pose: 'sit', earsBack: true, tuck: true, expr: ['puppy', 'puppy', 'side', 'normal', 'normal', 'squint', 'tear'][i], mouth: ['frown', 'flat', 'frown', 'wobble', 'flat', 'flat', 'wobble'][i], headPitch: 0.2, look: 0 }); });
  const x = lerp(-2.6, 2.6, smooth(lt / 2));
  cam([x, 1.1, 7.6], [x * 0.9, 0.9, 0.4], 40, lt);
});
// 4 金毛低头, 耳朵贴后, 眼睛向上偷看 (俯拍)
S.push((lt) => {
  light('day'); place(dogs.golden, 0, 0, 0.1);
  dogs.golden.update(TNOW, { pose: 'crouch', earsBack: true, tuck: true, expr: 'puppy', mouth: 'wobble', headPitch: -0.1, headYaw: 0.05 * Math.sin(TNOW * 2), look: 0.3 * Math.sin(TNOW * 1.5) });
  cam(L([0.5, 3.2, 3.9], [0.4, 2.9, 3.3], smooth(lt / 2)), [0, 0.8, 0.1], 32, lt);
});
// 5 挂钟分针快转 5 分钟, 前景金毛尾巴尖开始摇
S.push((lt) => {
  light('day'); setClock(4, 10 + 5 * smooth(lt / 1.6));
  place(dogs.golden, -2.0, -0.9, Math.PI);
  dogs.golden.update(TNOW, { pose: 'lie', wag: lt > 1.1 ? 0.8 * smooth((lt - 1.1) / 0.6) : 0.02, expr: 'normal' });
  cam(L([-2.0, 1.4, 0.4], [-2.1, 1.7, -0.3], smooth(lt / 2)), [-2.4, 2.5, -4.9], 30, lt);
});
// 6 金毛摇着尾巴扑向镜头, 咧嘴笑
S.push((lt) => {
  light('day'); place(dogs.golden, 0, lerp(-4, 1.6, smooth(lt / 1.8)), 0);
  dogs.golden.update(TNOW, { run: true, wag: 2, expr: 'happy', tongue: true, headPitch: -0.15 });
  cam([0.3, 0.55, 4.2], [0, 0.9, 0], 38, lt);
});
// 7 拉布拉多看看报纸, 再看看自己, 歪头
S.push((lt) => {
  light('day'); place(dogs.lab, 0, 0, 0.15); paperProp.visible = true; paperProp.position.set(-1.3, 0.08, 0.7); paperProp.rotation.set(0, 0.4, 0);
  const ph = lt < 0.7 ? 0 : lt < 1.3 ? 1 : 2;
  dogs.lab.update(TNOW, { pose: 'sit', expr: 'puppy', mouth: 'flat', headYaw: [-0.9, 0.0, 0.1][ph], headPitch: [0.4, 0.75, 0][ph], headTilt: ph === 2 ? 0.45 : 0, look: ph === 0 ? -1 : 0, earsBack: ph === 1 });
  cam([0.6, 1.9, 3.2], [-0.2, 1.1, 0], 34, lt);
});
// 8 拉布拉多叼着比嘴还大的玩具小跑 (侧面跟拍)
S.push((lt) => {
  light('day'); const x = lerp(-3, 1.5, lt / 2); place(dogs.lab, x, 0, FACE.right);
  dogs.lab.update(TNOW, { walk: true, wag: 1.6, expr: 'happy', tongue: false, headPitch: -0.1, headYaw: 0 });
  toyMouth.rotation.z = 0.15 * Math.sin(TNOW * 12); toyMouth.position.y = 0.03 * Math.sin(TNOW * 18);
  cam([x + 0.8, 1.3, 5.6], [x + 0.5, 0.9, 0], 36, lt);
});
// 9 玩具放在女孩鞋边, 用鼻子推一推, 抬眼期待 (低机位特写)
S.push((lt) => {
  light('day'); place(girl, 0, -0.9, 0); girl.update(TNOW, { mood: 'angry' });
  toyFloor.visible = true; const push = lt > 0.5 && lt < 1.0 ? smooth((lt - 0.5) / 0.5) : lt >= 1.0 ? 1 : 0;
  toyFloor.position.set(0.15, 0.1, -0.05 - 0.12 * push); toyFloor.rotation.set(0, 0.4, 0);
  place(dogs.lab, 0.25, 0.95, Math.PI);
  dogs.lab.update(TNOW, { pose: lt < 1.0 ? 'crouch' : 'sit', expr: 'puppy', wag: 0.7, headPitch: lt < 1.0 ? 0.5 - 0.3 * push : -0.7, headYaw: 0, look: 0 });
  cam([3.0, 0.75, 1.3], [0.1, 0.6, 0.3], 38, lt);
});
// 10 柴犬斜眼, 嘴角下撇 (推近)
S.push((lt) => {
  light('day'); place(dogs.shiba, 0, 0, 0.1);
  dogs.shiba.update(TNOW, { pose: 'sit', expr: 'side', mouth: 'frown', headYaw: -0.35, headPitch: -0.1, look: 1, wag: 0.1 });
  cam(L([0.2, 1.8, 4.4], [0.1, 1.75, 2.6], smooth(lt / 2)), [0, 1.65, 0], 30, lt);
});
// 11 柴犬甩头转身, 卷尾高翘, 昂首走出画面 (慢动作跟摇)
S.push((lt) => {
  light('day'); const s = lt * 0.6, turn = smooth(s / 0.45), x = s > 0.4 ? (s - 0.4) * 3.0 : 0;
  place(dogs.shiba, x, 0, lerp(0, FACE.right, turn));
  dogs.shiba.update(TNOW * 0.6, { walk: s > 0.4, expr: 'side', mouth: 'frown', headPitch: -0.3, headYaw: lerp(-0.4, 0.5, turn), wag: 0.4 });
  cam([1.0, 1.5, 5.6], [x * 0.5, 0.9, 0], 34, lt);
});
// 12 女孩蹲下递零食, 柴犬瞟一眼, 再次扭头
S.push((lt) => {
  light('day'); place(girl, -1.2, 0.0, 0.9); girl.update(TNOW, { crouch: 1, mood: 'normal', headPitch: 0.2, headYaw: 0.2, look: 0.6 });
  girl.arms[1].rotation.set(-1.35, 0, 0); snack.visible = true;
  place(dogs.shiba, 0.9, 0.4, -0.5);
  const away = lt > 1.0;
  dogs.shiba.update(TNOW, { pose: 'sit', expr: 'side', mouth: 'frown', headYaw: away ? 1.1 : -0.25, headPitch: away ? -0.3 : 0, look: away ? 1 : -1, wag: 0.1 });
  cam([0.0, 2.2, 5.6], [-0.1, 1.0, 0.2], 34, lt);
});
// 13 柯基小短腿飞快倒腾穿过画面
S.push((lt) => {
  light('day'); const x = lerp(-3.4, 3.4, lt / 2); place(dogs.corgi, x, 0.3, FACE.right);
  dogs.corgi.update(TNOW, { run: true, expr: 'normal', mouth: 'flat', headPitch: 0, headYaw: 0, wag: 0.5 });
  cam([x * 0.5, 0.9, 5.6], [x * 0.8, 0.55, 0.3], 36, lt);
});
// 14 墙角, 柯基屁股对着镜头, 一起一伏生闷气
S.push((lt) => {
  light('day'); place(dogs.corgi, -5.0, -4.0, Math.PI + Math.PI / 4);
  dogs.corgi.update(TNOW, { pose: 'lie', expr: 'normal', mouth: 'frown', wag: 0.05, earsBack: true, headYaw: 0 });
  dogs.corgi.bodyPivot.scale.set(1 + 0.04 * Math.sin(TNOW * 4), 1 + 0.05 * Math.sin(TNOW * 4), 1);
  cam([-1.2, 3.0, 2.0], [-5.0, 0.6, -4.0], 32, lt);
});
// 15 柯基回头偷看, 和镜头对视, 立刻扭回去
S.push((lt) => {
  light('day'); place(dogs.corgi, -5.0, -4.0, Math.PI + Math.PI / 4);
  const look = lt > 0.35 && lt < 1.25 ? smooth((lt - 0.35) / 0.25) * (1 - smooth((lt - 1.05) / 0.2)) : 0;
  dogs.corgi.bodyPivot.scale.set(1, 1, 1);
  dogs.corgi.update(TNOW, { pose: 'lie', expr: 'normal', mouth: 'flat', wag: 0.4 * look, headYaw: -1.25 * look, earsBack: !look, look: -1 });
  cam(L([-2.2, 2.0, -0.2], [-3.1, 1.6, -1.5], back(clamp(lt / 0.5))), [-5.0, 0.8, -4.0], 30, lt, false);
});
// 16 夜, 边牧眼睛反光, 焦点移到瞳孔里主人的倒影
S.push((lt) => {
  light('night'); place(dogs.collie, 0, 0, 0);
  dogs.collie.update(TNOW, { pose: 'sit', expr: 'normal', mouth: 'flat', headYaw: 0, headPitch: -0.25, look: 0, wag: 0 });
  cam(L([0, 1.75, 3.0], [0, 1.7, 2.4], smooth(lt / 2)), [0, 1.55, 0.3], 26, lt, false);
});
// 17 夜, 凌晨 3 点, 边牧叼着拖鞋蹑手蹑脚走过 (侧跟)
S.push((lt) => {
  light('night'); setClock(3, 0); clockFaceM.emissiveIntensity = lt < 0.5 ? 1.6 * (1 - lt / 0.5) + 0.2 : 0.2;
  const x = lerp(-4.6, -1.2, lt / 2); place(dogs.collie, x, -3.2, FACE.right);
  dogs.collie.update(TNOW * 0.7, { walk: true, pose: 'crouch', expr: 'normal', mouth: 'flat', look: 1, headYaw: 0.4, wag: 0.3 });
  cam([x + 0.5, 1.6, 1.8], [x - 0.2, 1.1, -3.4], 38, lt);
});
// 18 早上: 女孩穿白袜在沙发边找拖鞋 -> 摇到沙发底下的拖鞋 + 一脸无辜的边牧
S.push((lt) => {
  light('morning'); place(girl, 0.4, -2.6, -0.5); girl.update(TNOW, { mood: 'shock', headPitch: 0.35, headYaw: 0.6 * Math.sin(TNOW * 3), look: 0.8 * Math.sin(TNOW * 3) });
  slipperFloor.visible = true; slipperFloor.position.set(2.9, 0, -3.35); slipperFloor.rotation.y = 0.7;
  place(dogs.collie, 4.4, -2.4, -0.6);
  dogs.collie.update(TNOW, { pose: 'sit', expr: 'normal', mouth: 'smile', headTilt: 0.35, look: -0.5, wag: 1.2, tongue: false });
  const k = smooth((lt - 0.4) / 1.2);
  cam(L([0.4, 4.2, 2.6], [3.3, 3.2, 2.2], k), L([0.4, 1.4, -2.6], [3.6, 0.5, -3.0], k), 36, lt);
});
// 19 哈士奇正对镜头, 异色瞳慢慢眯起
S.push((lt) => {
  light('day'); place(dogs.husky, 0, 0, 0);
  dogs.husky.update(TNOW, { pose: 'sit', expr: lt > 0.8 ? 'squint' : 'normal', mouth: 'flat', headYaw: 0, headPitch: -0.45, look: 0, wag: 0.1, earsBack: lt > 0.8 });
  cam(L([0, 1.95, 3.8], [0, 1.95, 2.4], smooth(lt / 2)), [0, 1.85, 0], 30, lt, false);
});
// 20 沙发抱枕被撕开, 棉絮在慢动作里炸开 (手持甩镜)
S.push((lt) => {
  light('day'); place(dogs.husky, 1.4, -2.5, -0.2);
  dogs.husky.update(TNOW, { hop: lt > 0.4, expr: 'squint', mouth: 'open', headPitch: 0.1, headYaw: 0.5 * Math.sin(TNOW * 9), wag: 2 });
  pillowA.visible = lt < 0.45; pillowA.rotation.z = 0.15 + 0.4 * Math.sin(TNOW * 30) * clamp(lt / 0.4);
  if (lt > 0.45) { tornPillow.visible = true; tornPillow.position.set(1.0, 0, -1.7); tornPillow.rotation.y = 1.2; setFluff('burst', (lt - 0.45) * 0.55, [1.2, 1.1, -2.6], 3.2); }
  shakeAmt = 0.04;
  const whip = smooth(lt / 0.35);
  cam([lerp(-3, 1.4, whip) + 0.1, 1.9, 2.6], [lerp(-3.5, 1.3, whip), 1.1, -2.6], 38, lt, false);
});
// 21 哈士奇仰头长嚎, 满屋棉絮悬停 (360° 环绕)
S.push((lt) => {
  light('day'); place(dogs.husky, 0, 0, 0); tornPillow.visible = true; tornPillow.position.set(-1.2, 0, 0.8); tornPillow.rotation.y = 0.5;
  dogs.husky.update(TNOW, { pose: 'sit', howl: true, expr: 'happy', mouth: 'open', headYaw: 0, wag: 0.3 });
  setFluff('hang', lt, [0, 1.3, 0], 3.4);
  const a = 0.3 + lt / 2 * Math.PI * 2; shakeAmt = 0.025;
  cam([Math.sin(a) * 6.0, 1.0, Math.cos(a) * 6.0], [0, 0.95, 0], 40, lt, false);
});
// 22 (音乐硬切静音) 泰迪缩在墙角发抖, 眼里蓄满泪水
S.push((lt) => {
  light('dim'); place(dogs.teddy, -5.1, -1.2, FACE.right * 0.75);
  dogs.teddy.update(TNOW, { pose: 'crouch', tremble: true, tuck: true, earsBack: true, expr: 'tear', mouth: 'wobble', headPitch: 0.15, headYaw: 0.25, look: 0.8 });
  cam(L([-1.6, 1.6, 2.4], [-1.9, 1.5, 2.0], smooth(lt / 2)), [-5.0, 0.7, -1.3], 30, lt, false);
});
// 23 (钢琴进) 泰迪朝镜头小跑过来, 耳朵一甩一甩
S.push((lt) => {
  light('dim'); place(dogs.teddy, 0, lerp(-3.4, 0.9, smooth(lt / 2)), 0);
  dogs.teddy.update(TNOW, { walk: true, expr: 'puppy', mouth: 'flat', wag: 0.6, headPitch: -0.2, look: 0 });
  cam([0.2, 0.6, 4.0], [0, 0.9, 0], 36, lt, false);
});
// 24 女孩蹲下, 泰迪把头埋进她怀里, 她的手犹豫一下, 轻轻落在它背上
S.push((lt) => {
  light('dim'); place(girl, 0, -0.55, 0); girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.35, look: 0 });
  const land = smooth((lt - 0.95) / 0.6), hov = 0.04 * Math.sin(TNOW * 9) * (1 - land);
  girl.arms[0].rotation.set(-1.75 + 0.55 * land + hov, 0, 0.35); girl.arms[1].rotation.set(-1.25, 0, -0.35);
  place(dogs.teddy, 0.05, 0.75, Math.PI);
  dogs.teddy.update(TNOW, { pose: 'crouch', expr: 'tear', mouth: 'flat', headPitch: 0.4, earsBack: true, wag: 0.3 + 0.5 * land });
  cam(L([1.9, 2.9, 4.8], [1.6, 2.6, 4.3], smooth(lt / 2)), [0, 1.2, 0.0], 36, lt, false);
});
// 25 慢动作, 机位下沉到地板: 卷起的报纸掉在地上, 轻轻弹了一下
S.push((lt) => {
  light('dim'); paperProp.visible = true;
  const s = clamp(lt / 1.6), y = 0.08 + 1.8 * (1 - bounce(s));
  paperProp.position.set(0, y, 0.3); paperProp.rotation.set(0.2, 0.5, 0.6 * (1 - bounce(s)));
  cam(L([1.4, 1.8, 2.6], [0.9, 0.22, 1.8], smooth(lt / 2)), L([0, 1.0, 0.3], [0, 0.12, 0.3], smooth(lt / 2)), 34, lt, false);
});
// 26 狗的视角, 大仰拍: 女孩逆光显得巨大, 七只狗的后脑勺在前景, 一起仰头看她
S.push((lt) => {
  light('backlit'); place(girl, 0, -1.6, 0); girl.update(TNOW, { mood: 'normal', headPitch: 0.35, look: 0 });
  const XS = [-2.9, -2.0, -1.15, 0, 1.15, 2.0, 2.9]; KEYS.forEach((k, i) => { const c = i === 3; place(dogs[k], XS[i], c ? -0.2 : 1.6 - 0.15 * Math.abs(i - 3), Math.PI + XS[i] * 0.12, c ? 0.6 : 0.85); dogs[k].update(TNOW + i, { pose: 'sit', lookUp: true, headPitch: -0.55, wag: 0.4 }); });
  cam(L([0.15, 0.35, 3.0], [0.1, 0.32, 2.6], smooth(lt / 2)), [0, 2.6, -1.6], 56, lt, false);
});
// 27 女孩蹲下, 表情软下来, 摊开手掌慢慢放低, 七个湿漉漉的鼻子一起凑上来
S.push((lt) => {
  light('morning'); place(girl, 0, -1.0, 0); const k = smooth(lt / 2);
  girl.update(TNOW, { crouch: 1, mood: lt > 0.5 ? 'soft' : 'normal', headPitch: 0.35, look: 0, palm: k });
  KEYS.forEach((key, i) => { const a = (i - 3) * 0.42, r = lerp(2.5, 1.5, smooth(lt / 1.6)); place(dogs[key], Math.sin(a) * r, 0.2 + Math.cos(a) * r - 0.4, Math.PI + a, 0.78); dogs[key].update(TNOW + i, { pose: 'stand', walk: lt < 1.4, headPitch: -0.15, headYaw: 0, wag: 1.4, expr: 'normal', look: 0 }); });
  cam(L([3.6, 3.6, 3.0], [3.2, 2.5, 2.8], k), [0, 1.1, -0.3], 36, lt, false);
});
S.push(() => {}); S.push(() => {});

// ------------------------------------------------------------------ 每帧
const ALLDYN = [girl.root, ...KEYS.map(k => dogs[k].root), paperProp, tornPillow, toyFloor, slipperFloor, fluff, table];
window.renderAt = (t) => {
  TNOW = t; const i = Math.min(28, Math.floor(t / 2)), lt = t - i * 2;
  ALLDYN.forEach(o => { o.visible = false; }); snack.visible = false; pillowA.visible = true; shakeAmt = 0;
  KEYS.forEach(k => dogs[k].bodyPivot.scale.set(1, 1, 1));
  setClock(4, 10);
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  curtains.forEach((c, j) => { c.rotation.x = 0.06 + 0.05 * Math.sin(t * 1.6 + j); c.rotation.z = 0.03 * Math.sin(t * 1.1 + j * 2); });
  if (i < 27) {
    S[i](lt);
    const night = i === 15 || i === 16;
    sparkle.material.uniforms.uColor.value.set(night ? '#9fb8ff' : '#fff7c0'); petals.visible = !night && i < 21;
    composer.render();
    // 去饱和段 (泰迪 -> 报纸), 26 起慢慢回到暖光
    const sat = i >= 21 && i <= 24 ? 0.35 : i === 25 ? lerp(0.35, 1.05, smooth(lt / 1.5)) : 1;
    ctx.filter = sat !== 1 ? `saturate(${sat})` : (i === 15 && lt < 0.9 ? `blur(${(1 - lt / 0.9) * 10}px)` : 'none');
    ctx.drawImage(renderer.domElement, 0, 0); ctx.filter = 'none';
    if (i === 15) { // 边牧瞳孔里的倒影: 小小的女孩剪影 + 眼睛反光
      const a = smooth((lt - 0.6) / 0.6);
      for (const sx of [-1, 1]) { const v = new THREE.Vector3(sx * 0.17, 0.32, 0.5); dogs.collie.headPiv.localToWorld(v); v.project(camera); const ex = (v.x + 1) / 2 * W, ey = (1 - v.y) / 2 * H; ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#ffe9b8'; ctx.translate(ex, ey + 20); ctx.scale(0.55, 0.55);
        ctx.beginPath(); ctx.roundRect(-22, -52, 44, 44, 10); ctx.fill(); ctx.beginPath(); ctx.roundRect(-28, -6, 56, 62, 10); ctx.fill(); ctx.fillRect(-36, -30, 8, 46); ctx.fillRect(28, -30, 8, 46); ctx.restore();
        ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - 28, ey - 30, 10, 0, 7); ctx.fill(); ctx.restore(); }
    }
    if (i === 15 || i === 16) { const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(10,10,40,0)'); g.addColorStop(1, 'rgba(10,10,40,0.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (i === 25) { const g = ctx.createRadialGradient(540, 700, 100, 540, 700, 1100); g.addColorStop(0, 'rgba(255,240,210,0.35)'); g.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    // 开场标题卡
    if (i === 0) {
      const a = back(clamp((lt - 0.15) / 0.45)); ctx.save(); ctx.translate(540, 560 + 6 * Math.sin(t * 2.5)); ctx.scale(a, a);
      ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(-460, -190, 920, 380, 50); ctx.fill();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.roundRect(-150, -235, 300, 80, 40); ctx.fill(); txt('冷知识', 0, -195, 44, '#ffffff', null);
      txt('你家的狗狗被打了，', 0, -55, 74, INK, null); txt('会记仇吗？', 0, 60, 100, '#ff5c8a', null);
      ctx.font = `bold 30px ${FONT}`; txt('Does your dog hold a grudge?', 0, 145, 32, '#8a6a84', null); ctx.restore();
      if (lt < 0.12) { ctx.fillStyle = `rgba(255,255,255,${1 - lt / 0.12})`; ctx.fillRect(0, 0, W, H); }
    }
    if (i === 1 && lt > 0.68 && lt < 1.4) { const a = back(clamp((lt - 0.68) / 0.2)); ctx.save(); ctx.translate(700, 760); ctx.rotate(-0.15); ctx.scale(a, a); txt('啪！', 0, 0, 150, '#ffffff', '#ff4d6d', 20); ctx.restore(); }
    if (i === 19 || i === 20) drawDanmu(t, 38.2);
    drawCard(t);
    drawSub(i, lt);
    // 换狗时白闪 (金毛/拉布拉多/柴犬/柯基/边牧/哈士奇)
    if ([3, 6, 9, 12, 15, 18].includes(i) && lt < 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - lt / 0.14)})`; ctx.fillRect(0, 0, W, H); }
  } else {
    // 28-29 黑屏白字
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
    const show = (s, en, a, y) => { ctx.globalAlpha = a; txt(s, 540, y, 76, '#ffffff', null, 0, 'normal'); txt(en, 540, y + 80, 30, 'rgba(255,255,255,0.7)', null, 0, 'normal'); ctx.globalAlpha = 1; };
    const t0 = t - 54;
    show('它记的不是仇', "It's not a grudge it remembers,", smooth(t0 / 0.8) * (1 - smooth((t0 - 1.7) / 0.3) * 0.65), 820);
    if (t0 > 2) show('是怕你不要它。', "it's the fear that you won't want it anymore.", smooth((t0 - 2.1) / 0.9) * (1 - smooth((t0 - 3.5) / 0.5)), 1040);
    // 最后一颗小爱心
    if (t0 > 2.6) { const a = back(clamp((t0 - 2.6) / 0.4)) * (1 - smooth((t0 - 3.5) / 0.5)); ctx.save(); ctx.translate(540, 1260); ctx.scale(a, a); ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-50, -5, -30, -45, 0, -18); ctx.bezierCurveTo(30, -45, 50, -5, 0, 30); ctx.fill(); ctx.restore(); }
  }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
