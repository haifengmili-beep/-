// 《为什么摸狗狗时，它总爱把爪子搭给你？》 26 个镜头, 60 秒. window.renderAt(t) 决定性出一帧
// 分镜见 ../SHOTLIST.md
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

// ------------------------------------------------------------------ 客厅 (room 组, 科普段关掉)
const room = new THREE.Group(); scene.add(room);
const plank = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let x = (y / 64 % 2) * 120; x < w; x += 240) g.fillRect(x, y, 3, 64); }
});
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
const floor = mesh(new THREE.PlaneGeometry(40, 40), std('#fff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 48), std('#fff3c9'), false, true); rug.position.set(0, 0.015, 0.2); room.add(rug);
const rug2 = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.035, 48), std('#bfe3f7'), false, true); rug2.position.set(0, 0.02, 0.2); room.add(rug2);
const wallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2a7c3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); });
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(10, 4);
const wallM = std('#ffffff', { map: wallTex });
const wall = mesh(new THREE.PlaneGeometry(40, 14), wallM, false, true); wall.position.set(0, 7, -5); room.add(wall);
const wallL = mesh(new THREE.PlaneGeometry(40, 14), wallM, false, true); wallL.rotation.y = Math.PI / 2; wallL.position.set(-6, 7, 0); room.add(wallL);
const skirting = box(40, 0.22, 0.08, '#fff6ea', 0.02); skirting.position.set(0, 0.11, -4.96); room.add(skirting);
const skirtingL = box(0.08, 0.22, 40, '#fff6ea', 0.02); skirtingL.position.set(-5.96, 0.11, 0); room.add(skirtingL);
// 窗户 + 窗外马卡龙小城 + 会飘的窗帘
const glassM = std('#bfe6ff', { emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.6 });
const win = new THREE.Group(); win.position.set(2.2, 3.7, -4.94); room.add(win);
{ const g_ = mesh(new THREE.PlaneGeometry(2.2, 1.6), glassM, false, false); win.add(g_);
  const r = rng(12), cols = ['#ff9cc0', '#ffe066', '#9fd8ff', '#c9b3ee', '#9ee6a8'];
  for (let i = 0; i < 7; i++) { const hh = 0.3 + r() * 0.45; const b = mesh(new THREE.PlaneGeometry(0.26, hh), std(cols[i % 5], { emissive: new THREE.Color(cols[i % 5]), emissiveIntensity: 0.35 }), false, false); b.position.set(-0.95 + i * 0.31, -0.8 + hh / 2, 0.01); win.add(b); }
  for (const [w_, h_, x, y] of [[2.4, 0.12, 0, 0.86], [2.4, 0.12, 0, -0.86], [0.12, 1.8, -1.14, 0], [0.12, 1.8, 1.14, 0], [0.08, 1.6, 0, 0], [2.2, 0.08, 0, 0]]) { const f = box(w_, h_, 0.1, '#fff6ea', 0.03); f.position.set(x, y, 0.04); win.add(f); } }
const cloudG = new THREE.Group(); win.add(cloudG);
for (let i = 0; i < 3; i++) { const c = mesh(new THREE.PlaneGeometry(0.34, 0.12), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.6 }), false, false); c.position.set(-0.6 + i * 0.6, 0.45 - i * 0.12, 0.015); cloudG.add(c); }
const curtains = [];
for (const sx of [-1, 1]) {
  const piv = new THREE.Group(); piv.position.set(2.2 + sx * 1.45, 4.75, -4.8); room.add(piv);
  const c = box(0.6, 2.4, 0.08, std('#ffffff', { map: patTex('dots', '#fff0b8', ['#ffffff', '#ffc2d6']) }), 0.04); c.position.y = -1.2; piv.add(c);
  curtains.push(piv);
}
// 挂钟
const clock = new THREE.Group(); clock.position.set(-2.4, 2.8, -4.92); room.add(clock);
{ const rim = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32), std('#ff8fab')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const face = mesh(new THREE.CircleGeometry(0.52, 32), std('#fff9ee'), false, false); face.position.z = 0.065; clock.add(face);
  for (let i = 0; i < 12; i++) { const m = box(i % 3 ? 0.03 : 0.05, i % 3 ? 0.07 : 0.12, 0.02, '#6b4134', 0.005); const a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0.07); m.rotation.z = -a; clock.add(m); } }
const minH = new THREE.Group(); minH.position.z = 0.09; clock.add(minH);
{ const m_ = box(0.035, 0.4, 0.02, '#f08fb2', 0.01); m_.position.y = 0.18; minH.add(m_); }
// 沙发 + 抱枕
const sofa = new THREE.Group(); sofa.position.set(2.2, 0, -4.0); room.add(sofa);
const sofaM = std('#c9b3ee'), sofaDk = std('#a98fdc');
{ const base = box(3.4, 0.5, 1.2, sofaM, 0.12); base.position.y = 0.5; sofa.add(base);
  for (const x of [-0.8, 0.8]) { const c = box(1.55, 0.24, 1.0, sofaM, 0.12); c.position.set(x, 0.86, 0.06); sofa.add(c); }
  const bk = box(3.4, 1.0, 0.35, sofaDk, 0.14); bk.position.set(0, 1.2, -0.45); sofa.add(bk);
  for (const x of [-1.62, 1.62]) { const a = box(0.36, 0.8, 1.22, sofaDk, 0.14); a.position.set(x, 0.75, 0); sofa.add(a); }
  const p1 = box(0.7, 0.62, 0.22, std('#ffffff', { map: patTex('dots', '#fff0b8', ['#ffffff', '#ffc2d6']) }), 0.12); p1.position.set(-1.0, 1.3, -0.2); p1.rotation.set(-0.2, 0, 0.15); sofa.add(p1);
  const p2 = box(0.7, 0.62, 0.22, std('#ffffff', { map: patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']) }), 0.12); p2.position.set(0.9, 1.3, -0.2); p2.rotation.set(-0.2, 0, -0.12); sofa.add(p2); }
// 小绿植
{ const pot = box(0.5, 0.5, 0.5, '#ff9cc0', 0.08); pot.position.set(-4.6, 0.25, -4.2); room.add(pot);
  for (let i = 0; i < 5; i++) { const lf = box(0.16, 0.6, 0.06, '#7fd18b', 0.03); lf.position.set(-4.6 + (i - 2) * 0.1, 0.75, -4.2); lf.rotation.z = (i - 2) * 0.3; room.add(lf); } }
// 回忆段: 小毯子 (狗妈妈和小狗)
const blanket = mesh(new THREE.BoxGeometry(3.0, 0.05, 2.2), std('#ffffff', { map: patTex('plaid', '#ffd3e0', ['#f08fb2', '#ffffff']) }), false, true); blanket.position.set(0, 0.05, 0.3); room.add(blanket);

// ------------------------------------------------------------------ 科普舞台 (紫色背景台子)
const stage = new THREE.Group(); scene.add(stage);
{ const back_ = mesh(new THREE.CylinderGeometry(14, 14, 20, 48, 1, true, -Math.PI * 0.85, Math.PI * 0.7), std('#b79ae8', { side: THREE.BackSide }), false, true); back_.position.set(0, 6, 2); back_.rotation.y = Math.PI; stage.add(back_);
  const fl = mesh(new THREE.CircleGeometry(16, 48), std('#c9b3ee'), false, true); fl.rotation.x = -Math.PI / 2; stage.add(fl);
  const p1 = mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.3, 48), std('#f2e9ff'), true, true); p1.position.y = 0.15; stage.add(p1);
  const p2 = mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.06, 48), std('#ff9cc0'), false, true); p2.position.y = 0.03; stage.add(p2);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = box(0.12, 0.08, 0.12, std('#ffe066', { emissive: new THREE.Color('#ffe066'), emissiveIntensity: 0.9 }), 0.03); b.position.set(Math.sin(a) * 2.68, 0.2, Math.cos(a) * 2.68); stage.add(b); } }

// ------------------------------------------------------------------ 角色
const girl = makeGirl('F'); scene.add(girl.root);
const dog = makeBreed('fdog'); scene.add(dog.root);
const pups = [0, 1, 2].map(() => { const p = makeBreed('fdog'); scene.add(p.root); return p; });
// 皇冠 (误区段)
const crown = new THREE.Group(); scene.add(crown);
{ const gm = std('#ffd24d', { metalness: 0.4, roughness: 0.35, emissive: new THREE.Color('#ffb020'), emissiveIntensity: 0.2 });
  const band = box(0.56, 0.14, 0.46, gm, 0.03); crown.add(band);
  for (const [x, z] of [[-0.22, 0.17], [0, 0.17], [0.22, 0.17], [-0.22, -0.17], [0.22, -0.17]]) { const sp = mesh(new THREE.ConeGeometry(0.07, 0.2, 4), gm); sp.position.set(x, 0.16, z); crown.add(sp); }
  const gem = box(0.09, 0.09, 0.04, std('#ff5c8a', { emissive: new THREE.Color('#ff5c8a'), emissiveIntensity: 0.4 }), 0.02); gem.position.set(0, 0, 0.24); crown.add(gem);
  crown.traverse(o => { if (o.isMesh) o.castShadow = true; }); }

const sparkle = makeSparkles(80, [14, 7, 10], '#fff7c0', 0.12, 4); scene.add(sparkle);
const petals = makeSparkles(45, [14, 7, 10], '#ffc4d6', 0.16, 8, -0.5); scene.add(petals);

// ------------------------------------------------------------------ 光线预设
const BG = new THREE.Color();
function light(kind) {
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); bloom.strength = 0.15; glassM.emissive.set('#bfe6ff');
  room.visible = true; stage.visible = false; blanket.visible = false;
  if (kind === 'day') { hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; BG.set('#f2a7c3'); }
  if (kind === 'warm') { hemi.color.set('#ffe9d6'); hemi.groundColor.set('#c49ab0'); hemi.intensity = 1.35; sun.color.set('#ffd8a0'); sun.intensity = 2.6; sun.position.set(5, 7, 3); bloom.strength = 0.3; BG.set('#f2a7c3'); }
  if (kind === 'cool') { hemi.color.set('#e2e4f6'); hemi.groundColor.set('#8a84a8'); hemi.intensity = 1.15; sun.color.set('#dfe6ff'); sun.intensity = 1.6; BG.set('#c8b8d8'); }
  if (kind === 'sunset') { hemi.color.set('#ffe6d2'); hemi.groundColor.set('#c08aa6'); hemi.intensity = 1.35; sun.color.set('#ffc98a'); sun.intensity = 2.8; sun.position.set(-6, 4, 5); glassM.emissive.set('#ffcf8a'); bloom.strength = 0.5; BG.set('#f2a7c3'); }
  if (kind === 'stage') { room.visible = false; stage.visible = true; hemi.color.set('#fff2ff'); hemi.groundColor.set('#9a7ac8'); hemi.intensity = 1.6; sun.color.set('#fff0f6'); sun.intensity = 2.2; sun.position.set(3, 9, 7); bloom.strength = 0.25; BG.set('#b79ae8'); }
  scene.background = BG;
}

// ------------------------------------------------------------------ 镜头工具
let shakeAmt = 0, TNOW = 0, dutch = 0, ZOOM = 1;
// 每个镜头的机位远近 (相对 cam() 里写的位置)
const ZOOMS = [1, 1.4, 1.6, 1.9, 1.6, 1.9, 1.8, 1.7, 1.2, 2.1, 1.25, 1.6, 1.7, 1.6, 1.6, 1.6, 1.9, 1.6, 1.3, 1.2, 1.8, 1.3, 1.8, 1.8, 1.4];
function cam(pos, tgt, fov = 32, lt = 1, punch = true) {
  const k = (punch ? 1.14 - 0.14 * back(lt / 0.35) : 1) * ZOOM;
  const P = new THREE.Vector3(...pos), T = new THREE.Vector3(...tgt);
  P.sub(T).multiplyScalar(k).add(T);
  const tt = TNOW;
  P.x += 0.03 * Math.sin(tt * 1.3) + shakeAmt * Math.sin(tt * 47); P.y += 0.025 * Math.sin(tt * 1.7 + 1) + shakeAmt * Math.sin(tt * 53 + 2);
  camera.position.copy(P); camera.fov = fov; camera.updateProjectionMatrix(); camera.up.set(Math.sin(dutch), Math.cos(dutch), 0); camera.lookAt(T);
}
const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function place(obj, x, z, ry = 0, s = 1) { obj.root.visible = true; obj.root.position.set(x, 0, z); obj.root.rotation.set(0, ry, 0); obj.root.scale.setScalar(s); }
function proj(obj3d, lx, ly, lz) { const v = new THREE.Vector3(lx, ly, lz); obj3d.localToWorld(v); v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
// 主人手臂“够”到世界坐标里的某一点 (简易 IK: 手臂朝向目标)
const _v = new THREE.Vector3();
function reachTo(arm, wp, k = 1) {
  girl.root.updateMatrixWorld(true); _v.copy(wp); arm.parent.worldToLocal(_v); _v.sub(arm.position).normalize();
  const b = Math.asin(clamp(_v.x, -1, 1)), a = Math.atan2(-_v.z, -_v.y);
  arm.rotation.set(lerp(arm.rotation.x, a, k), 0, lerp(arm.rotation.z, b, k));
}
const wpt = (o, x, y, z) => { o.updateMatrixWorld(true); return o.localToWorld(new THREE.Vector3(x, y, z)); };
const headTop = (k = 0) => { dog.root.updateMatrixWorld(true); return wpt(dog.headPiv, 0, 0.72, 0.12 + 0.16 * Math.sin(TNOW * 5.5) * k); };
const pawTip = (leg = 1) => { dog.root.updateMatrixWorld(true); return wpt(dog.legs[leg], 0, -0.36, 0.05).add(new THREE.Vector3(0, -0.1, 0)); };
// 主人抚摸: 右手 arms[0] 在狗头上来回
const POST = [];   // 在本帧所有角色摆好姿势后再执行 (手要够到“这一帧”的狗头)
function pet(lt, on = 1) { POST.push(() => reachTo(girl.arms[0], headTop(1), on)); }
// 手放在狗爪下面 (让爪子“搭”在手上)
function handUnder(on = 1, leg = 1, arm = 0) { reachTo(girl.arms[arm], pawTip(leg), on); }

// ------------------------------------------------------------------ 2D 层: 文字 / 小图形
function txt(s, x, y, size, fill, stroke = INK, lw = 10, weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function heart(x, y, s, c = '#ff8fab') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-50, -5, -30, -45, 0, -18); ctx.bezierCurveTo(30, -45, 50, -5, 0, 30); ctx.fill(); ctx.restore(); }
function pawPrint(x, y, s, rot = 0, c = '#ff8fab', a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 18, 34, 28, 0, 0, 7); ctx.fill(); ctx.stroke();
  for (const [tx, ty] of [[-34, -18], [-12, -38], [12, -38], [34, -18]]) { ctx.beginPath(); ctx.ellipse(tx, ty, 12, 15, tx * 0.01, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function bubble(x, y, s, lt, w = 300) {
  const a = back(clamp(lt / 0.3)); if (a <= 0) return;
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(TNOW * 3)); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -60, w, 110, 40); ctx.moveTo(-20, 48); ctx.lineTo(0, 90); ctx.lineTo(24, 48); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-18, 40, 40, 12);
  txt(s, 0, -5, 54, '#ff5c8a', null); ctx.restore();
}
function tag(x, y, s, lt, c = '#ff5c8a', ax, ay) {   // 身体部位标签 + 指示线
  const a = back(clamp(lt / 0.3)); if (a <= 0) return;
  if (ax !== undefined) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, ax, a), lerp(y, ay, a)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ax, ay, 9 * a, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(TNOW * 3 + x)); ctx.scale(a, a);
  ctx.font = `bold 44px ${FONT}`; const w = ctx.measureText(s).width + 50;
  ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-w / 2, -36, w, 72, 36); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
  txt(s, 0, 2, 44, '#ffffff', null); ctx.restore();
}

// ------------------------------------------------------------------ 镜头表 (时长, 字幕, 冷知识卡)
// sub: [中文 (| 分行), 英文]
const SHOTS = [
  { d: 2.6, sub: null },
  { d: 2.0, sub: ['你一摸它的头……', 'The moment you pet its head...'] },
  { d: 2.0, sub: ['爪子就慢慢抬起来了', 'up comes the paw...'] },
  { d: 2.0, sub: ['啪嗒——搭上了！', 'Pat. Paw on you!'] },
  { d: 2.0, sub: ['做个小实验：停手', 'Experiment: stop petting'], flash: 1 },
  { d: 2.0, sub: ['啪！啪！啪！', 'Pat! Pat! Pat!'] },
  { d: 2.4, sub: ['原因①：它在要关注', 'Reason 1: asking for attention'], card: ['原因 ①', '搭爪 = “继续摸我”', '你一回应，它就学会了'] },
  { d: 2.5, sub: ['原因②：它在“回摸”你', 'Reason 2: touching you back'], flash: 1 },
  { d: 3.0, sub: ['你俩都在分泌|“亲密激素”', 'You both release the "bonding hormone"'], card: ['原因 ②', '研究发现：人狗友好互动时', '双方的催产素都会升高'] },
  { d: 2.5, sub: ['原因③：从小就会', 'Reason 3: learned as a puppy'], flash: 1 },
  { d: 2.5, sub: ['推一推妈妈，奶就来了', 'Push mom, and milk comes'], card: ['原因 ③', '幼犬吃奶时会用前爪推妈妈', '“伸爪 = 被照顾”从小就有'] },
  { d: 2.0, sub: ['长大了，这招还留着', 'Grown up, still using the move'] },
  { d: 2.5, sub: ['但有时，抬爪是在说|“我有点慌”', 'Sometimes a raised paw means "I\'m nervous"'], flash: 1 },
  { d: 2.5, sub: ['要看全身，不只看爪子', 'Read the whole body, not just the paw'], card: ['注意', '抬爪 + 舔嘴 + 飞机耳 + 夹尾', '多半是紧张，需要安抚'] },
  { d: 2.0, sub: ['它是想当“老大”吗？', 'Is it trying to be the boss?'], flash: 1 },
  { d: 2.0, sub: ['不是，它只是想离你近一点', 'No. It just wants to be close'], card: ['误区', '“狗想压你一头”的说法已过时', '搭爪多半只是想亲近你'] },
  { d: 2.0, sub: ['回到狗狗：它一搭，你就摸', 'Back to the dog: it paws, you pet'], flash: 1 },
  { d: 2.0, sub: ['它就记住了：搭爪 = 有人摸', 'It learns: paw = pets'] },
  { d: 2.0, sub: ['于是，狗狗越搭越勤……', 'So the dog paws more and more...'], flash: 1 },
  { d: 2.0, sub: ['啪啪啪啪啪啪！', 'Pat pat pat pat pat!'] },
  { d: 2.0, sub: ['手都被按住了！', 'Your hands are pinned!'] },
  { d: 2.0, sub: ['想让它少扒拉：先别回应', 'Want less pawing? Don\'t respond yet'], flash: 1, card: ['小建议', '扒拉时先不理，也别凶它', '安静坐好了，再摸摸它'] },
  { d: 2.0, sub: ['等它安静了，再摸摸它', 'Pet it once it\'s calm'] },
  { d: 2.5, sub: ['其实它想说的很简单', 'What it means is simple'], flash: 0.5 },
  { d: 3.0, sub: ['“别走，再陪我一会儿。”', '"Don\'t go. Stay a little longer."'] },
  { d: 4.0, sub: null, flash: 1 },
];
{ let t0 = 0; SHOTS.forEach(s => { s.t0 = t0; t0 += s.d; }); }   // 合计 60.0 秒
export const SHOT_STARTS = SHOTS.map(s => s.t0);

function drawSub(S, lt) {
  if (!S) return;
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
function drawCard(sh, lt) {
  if (!sh.card) return;
  const [chip, l1, l2] = sh.card, t0 = 0.25, t1 = sh.d + 0.05;
  if (lt < t0) return;
  const a = smooth((lt - t0) / 0.35), o = 1 - smooth((lt - t1 + 0.25) / 0.25);
  ctx.save(); ctx.globalAlpha = o; ctx.translate(0, (1 - a) * 380 + 4 * Math.sin(TNOW * 2.5));
  const y0 = 1215, warn = chip === '注意' || chip === '误区';
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(50, y0, 980, 240, 40); ctx.fill();
  ctx.strokeStyle = warn ? '#ff8f8f' : '#ffb3c8'; ctx.lineWidth = 6; ctx.stroke();
  bulb(135, y0 + 120);
  ctx.fillStyle = warn ? '#ff4d6d' : '#ff8fab'; ctx.beginPath(); ctx.roundRect(200, y0 + 26, 170, 56, 28); ctx.fill();
  txt(chip, 285, y0 + 55, 34, '#ffffff', null);
  ctx.textAlign = 'right'; ctx.font = `bold 28px ${FONT}`; ctx.fillStyle = '#8a6a84'; ctx.textBaseline = 'middle'; ctx.fillText('冷知识', 990, y0 + 55);
  ctx.textAlign = 'left'; ctx.font = `bold 44px ${FONT}`; ctx.fillStyle = INK;
  ctx.fillText(l1, 205, y0 + 128); ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#7a4a72'; ctx.fillText(l2, 205, y0 + 190);
  ctx.restore();
}

// ------------------------------------------------------------------ HUD: 搭爪计数
const PAWS = [7.3, 10.9, 11.4, 11.9, 15.5, 26.6, 28.6, 37.4, 38.9];   // 每次搭爪落下的时刻 (和音效同步)
const CLIMAX = [40.5, 46.5];
function pawCount(t) {
  let n = PAWS.filter(p => t >= p).length;
  if (t >= CLIMAX[0]) n += Math.floor(91 * Math.pow(clamp((t - CLIMAX[0]) / 5.2), 1.6));
  if (t >= 51.6) n = 100;
  return n;
}
const STATUS = [[0, '在被摸摸', '舒服'], [8.6, '手停了？！', '别停'], [15.0, '贴贴中', '亲密'], [20.5, '回忆模式', '幼犬'], [27.5, '有点慌', '紧张'], [32.5, '当老大？', '误区'],
  [36.5, '搭爪有用！', '学会了'], [40.5, '疯狂扒拉', '爆表'], [46.5, '学会等待', '冷静'], [50.5, '想你陪着', '爱你']];
function drawHUD(t) {
  const n = pawCount(t), last = [...PAWS.filter(p => t >= p), CLIMAX[0]].filter(p => t >= p).pop() || 0;
  const pop = t < 46.5 && t > 40.5 ? 1 + 0.12 * Math.abs(Math.sin(t * 14)) : 1 + 0.35 * (1 - smooth((t - last) / 0.35)) * (t - last < 0.35 ? 1 : 0);
  const st = STATUS.filter(s => t >= s[0]).pop();
  const x0 = 36, y0 = 150;
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.beginPath(); ctx.roundRect(x0, y0, 330, 300, 34); ctx.fill(); ctx.strokeStyle = '#ffb3c8'; ctx.lineWidth = 5; ctx.stroke();
  pawPrint(x0 + 58, y0 + 56, 0.55, -0.2, '#ff8fab');
  ctx.font = `bold 32px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8a6a84'; ctx.fillText('搭爪次数', x0 + 100, y0 + 52);
  ctx.save(); ctx.translate(x0 + 165, y0 + 140); ctx.scale(pop, pop); txt(n >= 100 ? '100' : n > 99 ? '99+' : String(n), 0, 0, n >= 100 ? 108 : 112, n >= 99 ? '#ff4d6d' : INK, '#ffffff', 10); ctx.restore();
  ctx.font = `bold 30px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.fillText('状态：' + st[1], x0 + 26, y0 + 222);
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.roundRect(x0 + 26, y0 + 250, 130, 40, 20); ctx.fill();
  txt(st[2], x0 + 91, y0 + 271, 26, '#ffffff', null);
  // 爱心心情条
  for (let k = 0; k < 5; k++) heart(x0 + 200 + k * 26, y0 + 271, 0.36, k < Math.min(5, 1 + Math.floor(n / 4)) ? '#ff5c8a' : '#e8d4e0');
  ctx.restore();
}
const DANMU = ['我家狗一模一样', '扒拉狂魔上线', '别停！继续摸！', '手酸了也得摸', '狗：这是你的工作', '哈哈哈哈哈哈', '被狗狗拿捏了', '爪子好软啊', '我也想被搭爪', '主人：我要上班啊', '狗：不许走', '这谁顶得住'];
function drawDanmu(t, t0) {
  const r = rng(9);
  for (let i = 0; i < 30; i++) {
    const s = DANMU[i % DANMU.length], st = t0 + r() * 4.2, sp = 380 + r() * 260, y = 520 + Math.floor(r() * 9) * 78, sz = 40 + r() * 10;
    const x = 1120 - (t - st) * sp; if (t < st || x < -600) continue;
    ctx.font = `bold ${sz}px ${FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(66,38,63,0.8)'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y); ctx.fillStyle = ['#ffffff', '#ffe14d', '#ffc2d6', '#bfe6ff'][i % 4]; ctx.fillText(s, x, y);
  }
}

// ------------------------------------------------------------------ 26 个镜头
const S = [];
const DOGF = { pose: 'sit', expr: 'normal', wag: 1, pawReach: 0.4 };
// 坐着的狗朝向主人 (rotation.y), 主人朝向狗
const FACEDOG = -0.85, FACEGIRL = 0.95, GX = -0.8, GZ = -0.1, DX = -0.62, DZ = 0.36;
// 0 开场: 客厅全景 (高位), 主人跪坐摸狗, 标题卡
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); pet(lt);
  dog.update(TNOW, { ...DOGF, expr: 'happy', headPitch: -0.1, wag: 1.4 });
  cam(L([0.4, 2.9, 8.6], [0.2, 2.7, 7.6], smooth(lt / 2.6)), [-0.5, 2.3, 0.1], 34, lt, false);
});
// 1 主人过肩俯拍: 手在狗头上来回, 狗眯眼享受
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); pet(lt);
  dog.update(TNOW, { ...DOGF, expr: lt > 0.5 ? 'happy' : 'normal', headPitch: -0.25, headTilt: 0.15, wag: 1.2 });
  cam(L([0.4, 4.0, 2.5], [0.3, 3.7, 2.2], smooth(lt / 2)), [-0.4, 1.3, 0.15], 34, lt);
});
// 2 低机位特写 (慢动作): 右前爪慢慢抬起
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  const s = TNOW * 0.5; girl.update(s, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); pet(lt);
  dog.update(s, { ...DOGF, paw: 0.75 * smooth((lt - 0.3) / 1.5), headPitch: -0.2, wag: 0.8 });
  cam(L([0.3, 0.45, 2.4], [0.2, 0.48, 2.1], smooth(lt / 2)), [-0.45, 0.62, 0.35], 32, lt);
});
// 3 爪子“啪嗒”落在主人膝盖上 (7.3 秒), 主人一愣, 然后笑
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  const land = lt < 0.7 ? 0.75 + 0.25 * smooth(lt / 0.7) : 1 - 0.04 * bounce(clamp((lt - 0.7) / 0.4));
  girl.update(TNOW, { crouch: 1, mood: lt > 0.7 && lt < 1.3 ? 'shock' : 'soft', shock: lt > 0.7 && lt < 1.3, headPitch: 0.35, look: 0.5 }); dog.update(TNOW, { ...DOGF, paw: land, pawReach: 0.4, headPitch: -0.3, look: -0.6, wag: 1.4 });
  pet(lt, 1 - smooth((lt - 0.2) / 0.5)); POST.push(() => handUnder(smooth((lt - 0.2) / 0.5)));
  cam([-0.2, 1.5, 3.3], [-0.5, 1.1, 0.2], 34, lt);
});
// 4 (白闪) 实验: 主人把手收回, 扭头看别处; 狗盯着她, 歪头
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'normal', headYaw: lerp(0, -0.9, smooth(lt / 0.5)), headPitch: 0.05, look: -0.8 });
  girl.arms[0].rotation.set(-0.3, 0, 0.1);
  dog.update(TNOW, { ...DOGF, headPitch: -0.35, headTilt: lt > 0.9 ? 0.45 : 0, look: -0.8, wag: 0.3, earsBack: false });
  cam(L([-2.0, 1.5, 2.0], [-1.8, 1.45, 1.75], smooth(lt / 2)), [-0.35, 1.25, 0.1], 34, lt);
});
// 5 狗连拍三下主人的手臂 (10.9 / 11.4 / 11.9), 气泡“别停！”
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: lt > 1.5 ? 'shock' : 'normal', shock: lt > 1.5, headYaw: lt > 1.5 ? -0.1 : -0.9, headPitch: 0.1, look: 0.5 });
  girl.arms[0].rotation.set(-0.3, 0, 0.1);
  const taps = [0.3, 0.8, 1.3]; let p = 0.55;
  for (const tp of taps) { const d = lt - tp; if (d > -0.18 && d < 0.2) p = Math.max(p, d < 0 ? 0.55 + 0.45 * (1 + d / 0.18) : 1 - 0.45 * (d / 0.2)); }
  dog.update(TNOW, { ...DOGF, paw: p, pawReach: 0.25, headPitch: -0.3, look: -1, wag: 1.8, expr: 'puppy' });
  shakeAmt = taps.some(tp => lt > tp && lt < tp + 0.12) ? 0.03 : 0;
  cam([0.0, 1.2, 2.8], [-0.55, 0.95, 0.3], 36, lt);
});
// 6 主人笑着继续摸, 狗满足地闭眼, 尾巴狂摇 (冷知识卡①)
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); pet(lt);
  dog.update(TNOW, { ...DOGF, expr: 'happy', headPitch: -0.2, headTilt: 0.2, wag: 2, tongue: true });
  cam(L([-0.3, 1.8, 3.8], [-0.35, 1.7, 3.3], smooth(lt / 2.4)), [-0.5, 1.25, 0.1], 34, lt);
});
// 7 (白闪) 暖光环绕: 爪子安安静静放在主人手上, 爱心飘起 (15.5 搭爪)
S.push((lt) => {
  light('warm'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); dog.update(TNOW, { ...DOGF, paw: smooth((lt - 0.1) / 0.4) * 0.92, headPitch: -0.2, wag: 0.9, expr: lt > 0.8 ? 'happy' : 'normal' });
  handUnder();
  const a = -0.45 + lt * 0.35;
  cam([-0.55 + Math.sin(a) * 3.3, 1.6, 0.2 + Math.cos(a) * 3.3], [-0.55, 1.05, 0.2], 34, lt);
});
// 8 科普舞台: 主人和狗站在紫色台子上, 头顶“催产素”能量条一起上涨 (冷知识卡②)
S.push((lt) => {
  light('stage'); place(girl, -0.7, 0.1, 0.35); place(dog, 0.75, 0.3, -0.5);
  girl.root.position.y = 0.3; dog.root.position.y = 0.3;
  girl.update(TNOW, { mood: 'soft', headYaw: 0.4, look: 0.6, wave: lt < 0.8 });
  girl.root.position.y += 0.3;
  dog.update(TNOW, { pose: 'sit', expr: 'happy', wag: 1.6, headYaw: -0.4, headPitch: -0.2 });
  cam(L([0, 2.5, 10.2], [0, 2.4, 9.2], smooth(lt / 3)), [0, 1.75, 0.2], 34, lt);
});
// 9 (白闪) 回忆 (暖褐色调): 狗妈妈侧躺在格纹小毯上, 三只小奶狗挤着吃奶
function pupScene(lt, close) {
  light('warm'); blanket.visible = true;
  place(dog, 0.0, -0.3, 0); dog.update(TNOW, { pose: 'lie', expr: 'happy', wag: 0.4, headPitch: 0.15, headYaw: 0.15 * Math.sin(TNOW * 0.8) });
  pups.forEach((p, i) => {
    const PP = [[-0.62, 0.05, Math.PI / 2], [-0.6, -0.45, Math.PI / 2 - 0.2], [0.62, 0.0, -Math.PI / 2]][i]; place(p, PP[0], PP[1], PP[2], 0.42);
    const ph = TNOW * 6 + i * 2.1, push = 0.5 + 0.5 * Math.sin(ph);
    p.update(TNOW + i, { pose: 'stand', paw: 0.35 + 0.4 * push, pawL: 0.35 + 0.4 * (1 - push), headPitch: 0.25, expr: 'happy', wag: 1.8, tongue: false });
    p.root.position.x += (PP[0] < 0 ? 0.04 : -0.04) * push;
  });
}
S.push((lt) => {
  pupScene(lt, false);
  cam(L([0.3, 1.5, 3.6], [0.25, 1.4, 3.2], smooth(lt / 2.5)), [0.0, 0.45, -0.1], 34, lt);
});
// 10 小狗前爪推妈妈肚子的特写 (冷知识卡③)
S.push((lt) => {
  pupScene(lt, true);
  cam(L([-0.6, 0.9, 3.0], [-0.55, 0.85, 2.6], smooth(lt / 2.5)), [-0.3, 0.42, -0.1], 34, lt);
});
// 11 匹配剪辑: 同样的构图, 换成长大后的它把爪子搭在主人手上 (26.6)
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 }); dog.update(TNOW, { ...DOGF, paw: smooth((lt - 0.6) / 0.5) * 0.92, headPitch: -0.2, wag: 1.2 });
  dog.update(TNOW, { ...DOGF, paw: 0.92 }); handUnder(); dog.update(TNOW, { ...DOGF, paw: smooth((lt - 0.6) / 0.5) * 0.92, headPitch: -0.2, wag: 1.2 });
  cam(L([-0.2, 1.45, 3.3], [-0.22, 1.4, 3.0], smooth(lt / 2)), [-0.5, 1.0, 0.3], 32, lt, false);
});
// 12 (白闪, 冷色) 狗飞机耳、夹尾、半抬爪、舔嘴; 主人担心 (28.6 抬爪)
function nervous(lt) {
  place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'sad', headPitch: 0.3, look: 0.4 }); girl.arms[0].rotation.set(-0.3, 0, 0.1);
  const lick = (TNOW % 1.3) < 0.25;
  dog.update(TNOW, { pose: 'sit', paw: 0.5 + 0.05 * Math.sin(TNOW * 3), earsBack: true, tuck: true, expr: 'puppy', mouth: 'wobble', tongue: lick, headPitch: 0.1, look: -0.6, tremble: true });
}
S.push((lt) => {
  light('cool'); nervous(lt);
  cam(L([0.2, 1.35, 3.0], [0.1, 1.3, 2.7], smooth(lt / 2.5)), [-0.4, 1.05, 0.2], 32, lt);
});
// 13 同一画面, 身体部位标签一个个弹出 (冷知识卡: 注意)
S.push((lt) => {
  light('cool'); nervous(lt);
  cam([0.8, 1.5, 3.6], [-0.35, 1.0, 0.15], 34, lt, false);
});
// 14 (白闪) 狗头上戴皇冠, 打上问号: 它想当老大?
S.push((lt) => {
  light('day'); place(dog, 0, 0.2, 0.15);
  dog.update(TNOW, { pose: 'sit', expr: 'normal', headPitch: -0.1, wag: 1, paw: 0.5 + 0.2 * Math.sin(TNOW * 4) });
  crown.visible = true; dog.headPiv.add(crown); crown.position.set(0, 0.78 + 0.5 * (1 - bounce(clamp(lt / 0.6))), 0.1); crown.rotation.set(0, 0, 0.12);
  cam(L([0.3, 1.6, 4.0], [0.25, 1.55, 3.4], smooth(lt / 2)), [0, 1.1, 0.2], 32, lt);
});
// 15 皇冠掉下来弹两下, 大红叉“误区”
S.push((lt) => {
  light('day'); place(dog, 0, 0.2, 0.15);
  dog.update(TNOW, { pose: 'sit', expr: lt > 0.6 ? 'happy' : 'normal', headPitch: -0.1, headTilt: 0.3, wag: 1.8 });
  scene.add(crown); crown.visible = true;
  const s = clamp(lt / 0.9); crown.position.set(0.55 + 0.4 * s, 0.07 + 1.6 * (1 - bounce(s)), 0.7); crown.rotation.set(0.2, 0.5, 1.1 * s);
  cam([0.3, 1.5, 4.2], [0.1, 0.9, 0.2], 34, lt, false);
});
// 16 (白闪) 回到原因①: 爪子搭上主人的手 (37.4), 主人马上去摸它 = 奖励
function loopShot(lt, tap) {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.3, look: 0.4 });
  const up = smooth((lt - tap + 0.5) / 0.5) * (1 - smooth((lt - tap - 0.25) / 0.3)), petOn = smooth((lt - tap - 0.15) / 0.3);
  dog.update(TNOW, { ...DOGF, paw: 0.92 }); handUnder(1);
  dog.update(TNOW, { ...DOGF, paw: 0.92 * up, headPitch: -0.25, look: -0.6, expr: petOn > 0.5 ? 'happy' : 'puppy', wag: 0.8 + 1.2 * petOn, tongue: petOn > 0.5 });
  POST.push(() => reachTo(girl.arms[0], headTop(1), petOn));
}
S.push((lt) => { loopShot(lt, 0.9); cam([-0.2, 1.5, 3.3], [-0.5, 1.1, 0.2], 34, lt); });
// 17 反打看狗脸: 主人一停手, 它又搭一次 (38.9), 又被摸; 画面上出现“搭爪 → 摸摸 → 再搭爪”循环
S.push((lt) => { loopShot(lt, 0.4); cam(L([-2.0, 1.5, 2.0], [-1.8, 1.45, 1.75], smooth(lt / 2)), [-0.35, 1.25, 0.1], 34, lt); });
// 18 (白闪) 高潮: 主人想起身, 狗疯狂扒拉她的腿, 弹幕开始
S.push((lt) => {
  light('day'); place(girl, -0.8, -0.2, 1.25); place(dog, -0.15, -0.2, -1.25);
  girl.update(TNOW, { mood: 'shock', shock: true, headPitch: 0.35, look: 0.6, headYaw: 0.3 });
  const f = 10, p = 0.55 + 0.45 * Math.abs(Math.sin(TNOW * f)), q = 0.55 + 0.45 * Math.abs(Math.cos(TNOW * f));
  dog.update(TNOW, { pose: 'sit', paw: p, pawL: q, pawReach: 0.3, expr: 'puppy', headPitch: -0.5, wag: 2 });
  shakeAmt = 0.02;
  cam(L([-0.1, 1.4, 4.0], [-0.15, 1.35, 3.5], smooth(lt / 2)), [-0.35, 1.25, -0.2], 38, lt);
});
// 19 360° 环绕 + 满屏小爪印
S.push((lt) => {
  light('day'); place(girl, -0.8, -0.2, 1.25); place(dog, -0.15, -0.2, -1.25);
  girl.update(TNOW, { mood: 'shock', shock: true, headPitch: 0.35, look: 0.6, nod: true });
  const f = 13, p = 0.55 + 0.45 * Math.abs(Math.sin(TNOW * f)), q = 0.55 + 0.45 * Math.abs(Math.cos(TNOW * f));
  dog.update(TNOW, { pose: 'sit', paw: p, pawL: q, pawReach: 0.3, expr: 'happy', headPitch: -0.4, wag: 2, tongue: true });
  const a = 0.6 + lt / 2 * Math.PI * 2; shakeAmt = 0.03;
  cam([-0.3 + Math.sin(a) * 4.2, 1.6, -0.2 + Math.cos(a) * 4.2], [-0.3, 1.15, -0.2], 38, lt, false);
});
// 20 荷兰角: 主人被“按”坐在地上笑, 狗两只爪子按在她膝盖上
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX + 0.05, DZ - 0.05, FACEDOG);
  girl.update(TNOW, { crouch: 1, mood: 'soft', headPitch: 0.1, look: 0.4, nod: true }); dog.update(TNOW, { pose: 'sit', paw: 1, pawL: 1, pawReach: 0.2 + 0.1 * Math.sin(TNOW * 12), expr: 'happy', headPitch: -0.5, wag: 2, tongue: true });
  handUnder(1, 1, 0); handUnder(1, 0, 1);
  dutch = 0.18; shakeAmt = 0.035;
  cam(L([-0.1, 1.3, 2.9], [-0.15, 1.25, 2.5], smooth(lt / 2)), [-0.55, 1.0, 0.25], 36, lt);
});
// 21 (白闪) 建议: 主人站起来扭头不理, 狗拍了一下没回应, 慢慢坐好 (冷知识卡: 小建议)
S.push((lt) => {
  light('day'); place(girl, -0.8, -0.2, 1.25); place(dog, -0.15, -0.2, -1.25);
  girl.update(TNOW, { mood: 'normal', headYaw: -0.9, headPitch: -0.1, look: -0.8 });
  const tapP = lt < 0.9 ? 0.4 + 0.4 * Math.abs(Math.sin(lt * 7)) : lerp(0.4, 0, smooth((lt - 0.9) / 0.4));
  dog.update(TNOW, { pose: 'sit', paw: tapP, pawReach: 0.2, expr: lt > 1.2 ? 'normal' : 'puppy', headPitch: -0.4, wag: lt > 1.2 ? 0.5 : 1.5 });
  cam(L([-0.1, 1.5, 4.2], [-0.15, 1.45, 3.7], smooth(lt / 2)), [-0.3, 1.3, -0.2], 36, lt);
});
// 22 狗安静坐好, 主人蹲下摸摸它 (奖励)
S.push((lt) => {
  light('day'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  const c = smooth(lt / 0.5);
  girl.update(TNOW, { crouch: c, mood: 'soft', headPitch: 0.3, look: 0.4 }); pet(lt, smooth((lt - 0.4) / 0.3));
  dog.update(TNOW, { pose: 'sit', expr: lt > 0.8 ? 'happy' : 'normal', headPitch: -0.25, wag: 1.3 });
  cam(L([-0.3, 1.8, 3.8], [-0.35, 1.7, 3.3], smooth(lt / 2)), [-0.5, 1.25, 0.1], 34, lt);
});
// 23 (柔光闪) 夕阳逆光, 缓慢推近: 狗把爪子轻轻放在主人手上, 主人另一只手盖上去 (51.6 第 100 次)
function finale(lt, k) {
  light('sunset'); place(girl, GX, GZ, FACEGIRL); place(dog, DX, DZ, FACEDOG);
  girl.update(TNOW * 0.8, { crouch: 1, mood: 'soft', headPitch: 0.4, look: 0.5 });
}
function finaleHands(k) { handUnder(1, 1, 0); const p = pawTip(1).add(new THREE.Vector3(0, 0.22, 0)); reachTo(girl.arms[1], p, k); }
S.push((lt) => {
  finale(lt, smooth((lt - 1.5) / 0.8));
  dog.update(TNOW * 0.8, { pose: 'sit', paw: 0.92, pawReach: 0.4 }); finaleHands(smooth((lt - 1.5) / 0.8));
  dog.update(TNOW * 0.8, { pose: 'sit', pawReach: 0.4, paw: smooth((lt - 0.5) / 0.6) * 0.92, expr: 'normal', headPitch: -0.35, look: -0.6, wag: 0.6 });
  cam(L([0.6, 1.5, 4.2], [0.1, 1.3, 3.0], smooth(lt / 2.5)), [-0.5, 1.05, 0.2], 32, lt, false);
});
// 24 大特写: 爪子 + 两只手, 爱心慢慢飘起; 狗抬眼看主人
S.push((lt) => {
  finale(lt, 1);
  dog.update(TNOW * 0.8, { pose: 'sit', paw: 0.92, pawReach: 0.4, expr: lt > 1.6 ? 'happy' : 'normal', headPitch: -0.45, look: -0.7, wag: 0.6 }); finaleHands(1);
  cam(L([-0.05, 1.25, 2.9], [-0.1, 1.2, 2.6], smooth(lt / 3)), [-0.5, 0.95, 0.3], 32, lt, false);
});
S.push(() => {});

// ------------------------------------------------------------------ 每帧
const ALLDYN = [girl.root, dog.root, ...pups.map(p => p.root), crown];
const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; return i; };
window.renderAt = (t) => {
  TNOW = t; const i = shotAt(t), sh = SHOTS[i], lt = t - sh.t0;
  ALLDYN.forEach(o => { o.visible = false; }); shakeAmt = 0; dutch = 0; ZOOM = ZOOMS[i] || 1;
  if (crown.parent !== scene) scene.add(crown);
  minH.rotation.z = -t * 0.8;
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  curtains.forEach((c, j) => { c.rotation.x = 0.06 + 0.05 * Math.sin(t * 1.6 + j); c.rotation.z = 0.03 * Math.sin(t * 1.1 + j * 2); });
  cloudG.position.x = ((t * 0.08) % 0.6) - 0.3;
  if (i < 25) {
    POST.length = 0; S[i](lt); POST.forEach(f => f());
    petals.visible = i !== 8;
    sparkle.material.uniforms.uColor.value.set(i === 8 ? '#ffffff' : '#fff7c0');
    composer.render();
    const memory = i === 9 || i === 10;
    ctx.filter = memory ? 'sepia(0.45) saturate(1.1) brightness(1.03)' : i === 12 || i === 13 ? 'saturate(0.82)' : 'none';
    ctx.drawImage(renderer.domElement, 0, 0); ctx.filter = 'none';
    if (memory) { // 回忆: 暗角 + 胶片边框 + “回忆”角标
      const g = ctx.createRadialGradient(540, 900, 380, 540, 900, 1150); g.addColorStop(0, 'rgba(90,50,30,0)'); g.addColorStop(1, 'rgba(90,50,30,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(40,24,20,0.85)'; ctx.fillRect(0, 0, 44, H); ctx.fillRect(W - 44, 0, 44, H);
      ctx.fillStyle = 'rgba(255,240,220,0.8)'; for (let y = ((t * 120) % 80) - 80; y < H; y += 80) { ctx.fillRect(12, y, 20, 40); ctx.fillRect(W - 32, y, 20, 40); }
      ctx.save(); ctx.translate(880, 560); ctx.rotate(0.08); ctx.fillStyle = '#ffe9c8'; ctx.beginPath(); ctx.roundRect(-110, -40, 220, 80, 20); ctx.fill(); txt('小时候', 0, 2, 44, '#8a5a42', null); ctx.restore();
    }
    // 屏幕上的特效
    if (i === 3 && lt > 0.7 && lt < 1.6) { const a = back(clamp((lt - 0.7) / 0.2)); ctx.save(); ctx.translate(560, 980); ctx.rotate(-0.12); ctx.scale(a, a); txt('啪嗒', 0, 0, 120, '#ffffff', '#ff5c8a', 18); ctx.restore(); }
    if (i === 4 && lt > 1.0) { const a = back(clamp((lt - 1.0) / 0.25)); ctx.save(); ctx.translate(760, 640); ctx.scale(a, a); txt('？', 0, 0, 150, '#ffe14d', INK, 14); ctx.restore(); }
    if (i === 5) {
      [0.3, 0.8, 1.3].forEach((tp, k) => { if (lt > tp) { const a = back(clamp((lt - tp) / 0.2)); ctx.save(); ctx.translate([420, 600, 780][k], [1000, 900, 1020][k]); ctx.scale(a, a); txt('啪!', 0, 0, 90, '#ffffff', '#ff5c8a', 14); ctx.restore(); } });
      const [bx, by] = proj(dog.headPiv, 0, 0.9, 0.2); bubble(bx, by - 120, '别停！', lt - 0.9, 260);
    }
    if (i === 6 || i === 7 || i === 24) { // 飘起的小爱心
      const [hx, hy] = proj(dog.headPiv, 0, 0.7, 0.2);
      for (let k = 0; k < 7; k++) { const ph = ((lt * 0.55 + k / 7) % 1); ctx.globalAlpha = Math.sin(ph * Math.PI); heart(hx + 120 * Math.sin(k * 2.3 + lt * 1.5), hy - ph * 520, 0.6 + 0.4 * (k % 3) / 2, k % 2 ? '#ff8fab' : '#ff5c8a'); } ctx.globalAlpha = 1;
    }
    if (i === 8) { // 催产素能量条
      const bars = [[girl.headG, 0, 1.1, 0, '主人'], [dog.headPiv, 0, 1.0, 0, '狗狗']];
      bars.forEach(([o, x, y, z, nm], k) => {
        let [px, py] = proj(o, x, y, z); py = Math.max(py, 640); px = clamp(px, 190, 890); const a = back(clamp((lt - 0.2 - k * 0.15) / 0.3)), fill = smooth((lt - 0.5) / 1.8);
        ctx.save(); ctx.translate(px, py - 40); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(-150, -70, 300, 130, 30); ctx.fill(); ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 5; ctx.stroke();
        txt(nm + ' · 催产素', 0, -38, 32, INK, null);
        ctx.fillStyle = '#f0e4ee'; ctx.beginPath(); ctx.roundRect(-120, 0, 240, 34, 17); ctx.fill();
        ctx.fillStyle = '#ff5c8a'; ctx.beginPath(); ctx.roundRect(-120, 0, Math.max(34, 240 * (0.25 + 0.7 * fill)), 34, 17); ctx.fill();
        txt('↑', 140, 16, 48, '#ff5c8a', '#ffffff', 6); ctx.restore();
      });
      if (lt > 1.4) { const a = back(clamp((lt - 1.4) / 0.3)); const [mx, my] = proj(dog.root, -0.75, 2.2, 0); heart(mx, my, 1.5 * a + 0.08 * Math.sin(t * 6), '#ff5c8a'); }
    }
    if (i === 13) { // 身体部位标签
      const P = (o, x, y, z) => proj(o, x, y, z);
      const parts = [[dog.ears[1], 0, -0.1, 0, '飞机耳', 830, 520], [dog.headPiv, 0, 0.1, 0.65, '舔嘴', 820, 760], [dog.legs[1], 0, -0.35, 0, '抬爪', 300, 820], [dog.bodyPivot, 0, 0.7, -0.9, '夹尾', 260, 560]];
      parts.forEach(([o, x, y, z, s, tx, ty], k) => { const [ax, ay] = P(o, x, y, z); tag(tx, ty, s, lt - 0.15 - k * 0.22, '#ff5c8a', ax, ay); });
    }
    if (i === 14 && lt > 0.5) { const a = back(clamp((lt - 0.5) / 0.3)); ctx.save(); ctx.translate(760, 560); ctx.rotate(0.12); ctx.scale(a, a); txt('称王？', 0, 0, 96, '#ffe14d', INK, 14); ctx.restore(); }
    if (i === 15 && lt > 0.4) { // 红叉 + 误区章
      const a = back(clamp((lt - 0.4) / 0.25)); ctx.save(); ctx.translate(540, 720); ctx.scale(a, a); ctx.rotate(-0.1);
      ctx.strokeStyle = 'rgba(255,77,109,0.9)'; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-170, -170); ctx.lineTo(170, 170); ctx.moveTo(170, -170); ctx.lineTo(-170, 170); ctx.stroke();
      ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.roundRect(-120, -260, 240, 90, 24); ctx.fill(); txt('误区', 0, -215, 60, '#ffffff', null); ctx.restore();
    }
    if (i === 16) { const [bx, by] = proj(dog.headPiv, 0, 0.9, 0.2); bubble(bx, by - 120, '摸我！', lt - 0.6, 260); if (lt > 0.9 && lt < 1.6) { const a = back(clamp((lt - 0.9) / 0.2)); ctx.save(); ctx.translate(520, 1010); ctx.scale(a, a); txt('啪嗒', 0, 0, 100, '#ffffff', '#ff5c8a', 16); ctx.restore(); } }
    if (i === 17) { // 强化循环图: 搭爪 → 摸摸 → 再搭爪
      const items = [['搭爪', 540, 830], ['摸摸', 760, 1110], ['再搭爪', 320, 1110]];
      items.forEach(([w, x, y], k) => { const lk = lt - 0.15 - k * 0.35; if (lk < 0) return; tag(x, y, w, lk, ['#ff5c8a', '#ff8fab', '#ff4d6d'][k]); });
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      const arc = (a0, a1, k) => { const p = clamp((lt - 0.4 - k * 0.35) / 0.3); if (p <= 0) return; const e = a0 + (a1 - a0) * p; ctx.beginPath(); ctx.arc(540, 1030, 200, a0, e); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(540 + 200 * Math.cos(e), 1030 + 200 * Math.sin(e), 12, 0, 7); ctx.fill(); };
      arc(-1.2, -0.1, 0); arc(0.75, 2.4, 1); arc(3.25, 4.35, 2);
    }
    if (i >= 18 && i <= 20) { // 满屏小爪印 (越来越多)
      const r = rng(31), n = Math.floor(lerp(4, 40, clamp((t - 40.5) / 5.5)));
      for (let k = 0; k < n; k++) { const x = 80 + r() * 920, y = 480 + r() * 820, rot = (r() - 0.5) * 1.2, st = 40.5 + k * 0.14, a = back(clamp((t - st) / 0.18)); pawPrint(x, y, 0.75 * a, rot, ['#ff8fab', '#ffffff', '#ffe14d', '#c9b3ee'][k % 4], 0.85); }
      drawDanmu(t, 40.6);
    }
    if (i === 23 || i === 24) { const g = ctx.createRadialGradient(540, 700, 100, 540, 700, 1100); g.addColorStop(0, 'rgba(255,236,200,0.3)'); g.addColorStop(1, 'rgba(255,236,200,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (i === 23 && lt > 1.1) { const a = back(clamp((lt - 1.1) / 0.3)); ctx.save(); ctx.translate(820, 620); ctx.scale(a, a); ctx.fillStyle = '#ff5c8a'; ctx.beginPath(); ctx.roundRect(-140, -40, 280, 80, 40); ctx.fill(); txt('第 100 次', 0, 2, 44, '#ffffff', null); ctx.restore(); }
    // 开场标题卡
    if (i === 0) {
      const a = back(clamp((lt - 0.1) / 0.45)); ctx.save(); ctx.translate(540, 560 + 6 * Math.sin(t * 2.5)); ctx.scale(a, a);
      ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(-470, -200, 940, 400, 50); ctx.fill();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.roundRect(-150, -245, 300, 80, 40); ctx.fill(); txt('冷知识', 0, -205, 44, '#ffffff', null);
      txt('为什么摸狗狗时，', 0, -75, 72, INK, null); txt('它总爱把爪子', 0, 25, 88, '#ff5c8a', null); txt('搭给你？', 0, 115, 88, '#ff5c8a', null);
      txt('Why does your dog put its paw on you?', 0, 172, 30, '#8a6a84', null);
      pawPrint(395, 120, 0.7 * a, 0.3, '#ff8fab'); ctx.restore();
    }
    if (i >= 1) drawHUD(t);
    drawCard(sh, lt);
    drawSub(sh.sub, lt);
  } else {
    // 25 结尾卡: 粉色背景 + 一句话 + 爱心, 最后淡出到白
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffc2d6'); g.addColorStop(1, '#ff9cc0'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = rng(5);
    for (let k = 0; k < 22; k++) { const x = r() * W, y = ((r() * H - t * (40 + r() * 60)) % H + H) % H; pawPrint(x, y, 0.4 + r() * 0.3, r() * 2, 'rgba(255,255,255,0.45)', 0.7); }
    for (let k = 0; k < 40; k++) { const x = r() * W, y = r() * H, a = 0.5 + 0.5 * Math.sin(t * 4 + k); ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.fillRect(x, y, 6, 6); }
    const a = back(clamp(lt / 0.5));
    ctx.save(); ctx.translate(540, 900 + 6 * Math.sin(t * 2.5)); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-440, -260, 880, 520, 60); ctx.fill();
    txt('你摸摸它的头，', 0, -130, 76, INK, null);
    if (lt > 0.6) { const b = back(clamp((lt - 0.6) / 0.4)); ctx.save(); ctx.scale(b, b); txt('它握住你的手。', 0, -20, 84, '#ff5c8a', null); ctx.restore(); }
    if (lt > 1.0) { const b = back(clamp((lt - 1.0) / 0.4)); ctx.globalAlpha = clamp((lt - 1.0) / 0.4); txt('You pet its head. It holds your hand.', 0, 70, 32, '#8a6a84', null); ctx.globalAlpha = 1;
      heart(-60, 170, 1.3 * b + 0.08 * Math.sin(t * 6), '#ff5c8a'); pawPrint(70, 175, 0.8 * b, 0.25, '#ff8fab'); }
    ctx.restore();
    if (lt > 3.2) { ctx.fillStyle = `rgba(255,255,255,${smooth((lt - 3.2) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  }
  // 换场白闪
  if (sh.flash && lt < 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.8 * sh.flash * (1 - lt / 0.14)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
