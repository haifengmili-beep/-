// 《假如你踩到狗脚后疯狂道歉》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 角色: 造型 D (双马尾 · 星星卫衣 + 短裤) 女主人 + 同款小狗 (薰衣草紫骨头 + 星星领巾 + 头顶两撮小揪揪)
// 分镜思路: 前半段用 "狗的视角" (低机位 / 主观镜头 / 去饱和 + 暗角) 让观众站到狗这边, 感受主人每个善意动作有多吓人;
//          反转段回到明亮的平视/跟拍, 节奏放慢, 镜头跟着主人 "走开".
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 紧张值起, 止, 字幕, 英文, 你在做, 它以为]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'step', 0, 30, '一不小心，踩到了狗狗的脚\n它“嗷”地一声跳开', 'Oops — you step on its paw. It yelps and jumps away.', '不小心踩到', '好痛！'],
  [3.2, 'crouch', 30, 48, '错误①：慌慌张张，猛地蹲下\n在它眼里：你要扑过来了', 'Mistake 1: You drop down fast. To the dog, you are pouncing.', '赶紧蹲下', '要扑我？'],
  [3.0, 'stare', 48, 63, '错误②：心疼地死死盯着它\n在狗的世界里，直勾勾地盯=挑衅', 'Mistake 2: You stare at it. In dog language, a hard stare is a challenge.', '心疼地看', '在瞪我'],
  [3.0, 'grab', 63, 78, '错误③：伸手去抓它的脚检查\n它只会以为你还要继续弄疼它', "Mistake 3: You grab its paw to check. It thinks you'll hurt it again.", '检查伤口', '还要抓我'],
  [3.0, 'mumble', 78, 90, '错误④：压低嗓子念“对不起”\n它听不懂，低沉的声音更像警告', "Mistake 4: You mumble 'sorry'. It can't understand; a low voice sounds like a warning.", '小声道歉', '在低吼？'],
  [3.8, 'climax', 90, 100, '错误⑤：它躲进角落发抖\n你又冲过去又亲又抱', 'Mistake 5: It hides and trembles — and you rush in with hugs and kisses.', '又亲又抱', '忽冷忽热'],
  [4.8, 'why', 0, 0, '狗听不懂“对不起”，它主要看你的动作\n上一秒踩它，下一秒亲它，久了会变得很敏感', "Dogs don't get 'sorry' — they read your body. Hot-then-cold makes them jumpy.", '', ''],
  [5.0, 'right', 100, 22, '正确做法：无视！淡定走开，当没发生\n它很会察言观色，自己就明白只是意外', "Do this: ignore it. Calmly walk away — it'll figure out it was an accident.", '淡定走开', '只是意外'],
  [4.6, 'treat', 22, 0, '实在过意不去？等一两分钟\n扔个玩具或一块肉干，这事就翻篇了', 'Still feel bad? Wait a minute or two, then toss a toy or a treat. Done.', '扔块肉干', '翻篇啦'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1][0];
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['狗：她是不是精神分裂', '上一秒踩我下一秒亲我', '我就是那个疯狂道歉的', '哈哈哈哈哈哈', '狗：？？？', '别抱了别抱了',
  '原来要无视', '我家狗被我亲懵了', '真实', '狗：放开我', '笑死', '学到了', '肉干解决一切', '+1', '狗狗吓坏了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', LAV = '#8464c4', RED = '#e8455f', YEL = '#ffd76a';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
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

// ------------------------------------------------------------------ 客厅: 粉紫墙 + 焦糖木地板 + 窗外马卡龙小城
const room = new THREE.Group(); scene.add(room);
const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.2, 4.5, 2.4); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.0, 4.5, 2.4); room.add(rightW);
  const skirtB = box(16, 0.18, 0.06, '#fff3e6', 0.02); skirtB.position.set(0, 0.09, -3.37); room.add(skirtB);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(0.6, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0.6, 4.2], [2.9, 0.16, 0.6, 2.2], [0.16, 2.1, -0.8, 3.2], [0.16, 2.1, 2.0, 3.2], [0.1, 1.9, 0.6, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-1.15, 2.35]) { const c = box(0.5, 2.6, 0.08, '#fff3c9', 0.04); c.position.set(x, 3.0, -3.25); room.add(c); curtains.push(c); }
  // 沙发 (左后)
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.4, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-2.4, 1.2, -3.0); room.add(sr);
  for (const x of [-3.95, -0.85]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-3.1, -1.7]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 右后角: 小柜子 + 绿植, 狗狗躲进去的角落
  const cab = box(0.9, 1.1, 1.3, '#fff3c9', 0.06); cab.position.set(3.45, 0.55, -1.2); room.add(cab);
  for (const y of [0.35, 0.8]) { const d = box(0.04, 0.3, 1.1, '#f2d97a', 0.02); d.position.set(2.99, y, -1.2); room.add(d); }
  const lampB = box(0.12, 0.6, 0.12, '#ffffff', 0.03); lampB.position.set(3.45, 1.4, -1.2); room.add(lampB);
  const shade = mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.32, 20), std('#ffd76a', { emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.25 })); shade.position.set(3.45, 1.82, -1.2); room.add(shade);
  const pot = box(0.55, 0.55, 0.55, '#ec8a74', 0.06); pot.position.set(2.0, 0.28, -2.85); room.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.13, 0.9, 0.13, '#5aae73', 0.04); l.position.set(1.86 + i * 0.05, 0.95, -2.85); l.rotation.z = -0.7 + i * 0.23; room.add(l); }
  // 圆地毯 + 狗窝
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#bfe3f7'), false, true); rug.position.set(0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.025, 48), std('#fff3c9'), false, true); rug2.position.set(0, 0.012, 0.6); room.add(rug2);
  const bedD = box(1.3, 0.22, 1.0, '#c9b3ee', 0.1); bedD.position.set(-3.1, 0.11, 0.2); room.add(bedD);
  const bedC = box(1.0, 0.12, 0.7, '#fff6ea', 0.06); bedC.position.set(-3.1, 0.26, 0.2); room.add(bedC);
}
// 舞台 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageRim = mesh(new THREE.CylinderGeometry(2.62, 2.62, 0.08, 48), std('#ffd76a'), false, true); stageRim.position.y = -0.36; scene.add(stageRim);

// 道具: 手机 / 肉干 / 玩具球 / 爱心
const phone = new THREE.Group(); { const b = box(0.2, 0.34, 0.04, '#5b4a7a', 0.03); phone.add(b); const s = box(0.17, 0.29, 0.01, '#bfe3f7', 0.005); s.position.z = 0.022; phone.add(s); }
const jerky = new THREE.Group(); scene.add(jerky);
{ const m = std('#b9713f'), m2 = std('#a05f33'); const a = box(0.34, 0.1, 0.12, m, 0.04); jerky.add(a); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = box(0.1, 0.1, 0.1, m2, 0.04); k.position.set(sx * 0.18, 0, sz * 0.06); jerky.add(k); } }
const ball = mesh(new THREE.SphereGeometry(0.16, 20, 14), std('#ffd76a', { roughness: 0.5 })); scene.add(ball);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ffb8d0', 1.1, 11, -0.35); scene.add(petals);
function heartFountain(lt, cx, cy, cz, spread = 0.8, n = 10, sz = 0.3) {
  for (let i = 0; i < n; i++) {
    const h = hearts[i]; h.visible = true; const u = (lt * 0.55 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.15 * Math.sin(lt * 2 + i), cy + u * 1.6, cz + Math.cos(i * 1.3) * 0.3);
    h.scale.setScalar(sz * Math.sin(Math.PI * u) + 0.01);
  }
}

// 主人 + 小狗: 造型 D
const girl = makeGirl('D'); scene.add(girl.root);
const dog = makeDogFor('D'); scene.add(dog.root);
const DOGS = 0.9;
// 手机挂在右手上
{ const hand = girl.arms[1]; phone.position.set(0, -0.98, 0.12); phone.rotation.x = -0.3; hand.add(phone); }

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
function pop(s, x, y, size, col, age, stroke = '#ffffff', rot = 0) {
  if (age < 0) return;
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 4)); ctx.rotate(rot);
  txt(s, 0, 0, Math.max(4, size * back(age / 0.3)), col, stroke, size * 0.16); ctx.restore();
}
function bubble(s, x, y, size, age, think = false, tailDir = 0) {   // 对话气泡 / 心里话 (云朵)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  if (!think) { const tx = x + tailDir * w * 0.25; ctx.moveTo(tx - 14, y + h / 2 - 2); ctx.lineTo(tx + tailDir * 18, y + h / 2 + 26 * k); ctx.lineTo(tx + 14, y + h / 2 - 2); }
  ctx.fill(); ctx.stroke();
  if (!think) { const tx = x + tailDir * w * 0.25; ctx.fillRect(tx - 12, y + h / 2 - 8, 24, 8); }
  else for (const [dx, dy, r] of [[-w * 0.18, h * 0.7, 12], [-w * 0.26, h * 1.0, 7]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r * k, 0, 7); ctx.fill(); ctx.stroke(); }
  txt(s, x, y + 2, size, INK);
}
function burst(x, y, r, age, col = '#ffe14a') {   // 撞击星形爆炸
  if (age < 0 || age > 0.7) return;
  const k = back(age / 0.2) * (1 - smooth((age - 0.45) / 0.25));
  ctx.save(); ctx.translate(x, y); ctx.rotate(age * 0.8); ctx.scale(k, k);
  ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? r * 0.55 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , you, it] = sc;
  if (!you) return;
  const good = name === 'right' || name === 'treat';
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 34, y = 520;
  txt('狗狗紧张值', x, y, 48, '#fff', INK, 8, 'left');
  txt('S T R E S S', x, y + 38, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  const col = v > 70 ? '#ffb1c0' : v > 40 ? '#ffe39a' : '#ffffff';
  txt(String(v), x, y + 116, ns, col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 134, 44, '#fff', INK, 8, 'left');
  // 进度条
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 180, 230, 18, 9); ctx.fill();
  ctx.fillStyle = v > 70 ? RED : v > 40 ? '#f6a93b' : MINT; ctx.beginPath(); ctx.roundRect(x + 3, y + 183, Math.max(12, 224 * v / 100), 12, 6); ctx.fill();
  txt(`你：${you}`, x, y + 236, 32, '#fff', INK, 7, 'left');
  txt(`它以为：${it}`, x, y + 278, 32, '#ffe3ef', INK, 7, 'left');
  ctx.fillStyle = good ? MINT : RED; ctx.beginPath(); ctx.roundRect(x, y + 316, 210, 48, 24); ctx.fill();
  txt(good ? '做对了 ✓' : name === 'step' ? '意外 !' : '误会 +1', x + 105, y + 341, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  lines.forEach((l, i) => {
    const u = lt - i * 0.14; if (u <= 0) return;
    let fs = i ? 56 : 66; ctx.font = `${fs}px ${FONT}`; while (fs > 36 && ctx.measureText(l).width > 940) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
    txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14);
  });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.25) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.climax] + 0.6, end = STARTS[IDX.why] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.2), r = rng(2031);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 120 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
// 狗狗视角: 去饱和偏蓝黄 (狗主要分辨蓝/黄) + 暗角 + 取景框角标
function dogPOV(k, gt) {
  if (k <= 0) return;
  const g = ctx.createRadialGradient(540, 900, 380, 540, 900, 1150);
  g.addColorStop(0, 'rgba(40,20,40,0)'); g.addColorStop(1, `rgba(40,20,40,${0.7 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.85 * k})`; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const [x, y, sx, sy] of [[90, 300, 1, 1], [990, 300, -1, 1], [90, 1380, 1, -1], [990, 1380, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + sy * 70); ctx.lineTo(x, y); ctx.lineTo(x + sx * 70, y); ctx.stroke();
  }
  ctx.globalAlpha = k;
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(150, 350, 12 * (0.7 + 0.3 * Math.sin(gt * 8)), 0, 7); ctx.fill();
  txt('狗狗视角', 175, 351, 34, '#fff', INK, 6, 'left');
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);   // 朝向 (默认朝 +z)
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

// "踩脚" 这一幕在 step 和 right(倒带重来) 两处都要用: u = 剧情时间 (秒)
//   0~0.9 一起走 (主人低头看手机, 小狗贴在身边) → 1.0 停下 → 1.1~1.75 往旁边跨一步 → 1.75 踩到 → 小狗跳开
const GX = 0.2, GZ = 0.0;   // 主人停下的位置
const PAW = new THREE.Vector3();
function stepStory(u, calm = false) {
  const walk = clamp(u / 0.95);
  const gx = GX - 1.6 * (1 - walk);
  girl.root.position.set(gx, 0, GZ); girl.root.rotation.y = Math.PI / 2;
  const sb = smooth((u - 1.1) / 0.65);                       // 侧跨一步
  const hit = u >= 1.75, ha = u - 1.75;
  girl.update(u, {
    walk: walk < 1 ? 1.2 : 0, phone: !hit || calm, headPitch: hit ? 0 : 0.3, headYaw: hit && !calm ? -0.9 * smooth(ha / 0.25) : 0,
    shock: hit && !calm && ha > 0.1, mood: calm && hit ? 'worry' : '', side: sb,
  });
  phone.visible = !hit || calm;
  // 小狗: 和主人并排 (更靠近镜头一侧), 前右爪刚好在主人落脚点下面
  const dxBase = GX + 0.75, dzBase = GZ + 0.76;   // 小狗略靠前, 后右爪在主人落脚点下
  let dx = dxBase - 1.6 * (1 - walk), dz = dzBase, lift = 0;
  if (hit) {   // 被踩 → 嗷一声往后跳开
    const j = smooth(ha / 0.35);
    dx += 0.55 * j; dz += 0.45 * j; lift = 0.45 * Math.sin(Math.PI * clamp(ha / 0.35));
  }
  dog.root.position.set(dx, 0, dz); dog.root.rotation.y = Math.PI / 2 - (hit ? 0.75 * smooth(ha / 0.35) : 0); dog.root.scale.setScalar(DOGS);
  dog.update(u, {
    walk: walk < 1 ? 1.2 : 0, happy: !hit, lift,
    mood: hit ? (ha < 0.9 ? 'pain' : calm ? 'confused' : 'scared') : '', mouth: hit && ha < 0.5 ? 'open' : undefined,
    earsBack: hit ? 1 : 0, tail: hit ? 'tuck' : undefined, liftPaw: hit ? smooth(ha / 0.2) : 0, cower: hit && ha > 0.4 && !calm ? 0.35 : 0,
    headYaw: hit ? 0 : 0.1, side: 1,
  });
  PAW.set(dxBase - 0.58, 0.08, dzBase - 0.2);
  return { gx, hit, ha, sb };
}

let ss = 0, roll = 0, amp = 0.16, pov = 0, shake = 0;   // 当前镜头起点(段内切镜) / 荷兰角 / 手持幅度 / 狗视角滤镜 / 震屏
function setup(name, lt, dur, gt) {
  ss = 0; roll = 0; amp = 0.16; pov = 0; shake = 0;
  room.visible = true; stage.visible = stageRim.visible = false;
  jerky.visible = false; ball.visible = false; phone.visible = false; hearts.forEach(h => h.visible = false);
  for (const p of [girl.root, dog.root]) { p.visible = true; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); }
  dog.root.scale.setScalar(DOGS);
  camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.6 + i * 2); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {   // 摇臂下降: 交代客厅 + 一人一狗的亲密关系 (小狗一路贴着主人脚边)
      const u = lt * 0.9;
      girl.root.position.set(-2.2 + 0.55 * u, 0, 0.3); girl.root.rotation.y = Math.PI / 2 - 0.5;
      girl.update(gt, { walk: 1, headYaw: 0.6, look: 0.6 });
      dog.root.position.set(-1.55 + 0.55 * u, 0, 1.05); dog.root.rotation.y = Math.PI / 2 - 0.5;
      dog.update(gt, { walk: 1, happy: true, excited: true, headYaw: -0.5, lookUp: true });
      heartFountain(lt, -1.0 + 0.5 * u, 1.6, 0.8, 0.5, 6, 0.25);
      { const k = smooth(lt / 2.6); camPos = [0.6, lerp(8.5, 2.6, k), lerp(19, 12.5, k)]; camTgt = [-0.6, 1.4, 0.4]; }
      L(() => { const [x, y] = proj(dog.root, [0, 1.9, 0]); pill('跟屁虫', x, y, 40, LAV, '#fff', lt - 1.6); });
      break;
    }
    case 'step': {
      // 镜头1: 低机位侧面跟拍 (和狗一样高), 小狗贴着主人走  镜头2: 地板高度的特写 + 慢动作踩下  镜头3: 中景, 狗跳开
      let u = lt;
      if (lt >= 1.1 && lt < 2.0) u = 1.1 + 0.65 * smooth((lt - 1.1) / 0.75) + (lt > 1.85 ? (lt - 1.85) : 0);   // 慢动作
      else if (lt >= 2.0) u = 1.9 + (lt - 2.0);
      const S = stepStory(u);
      if (lt < 1.1) {
        camPos = [S.gx + 3.2, 1.4, 9.0]; camTgt = [S.gx + 0.3, 1.55, 0.4]; camera.fov = 30; amp = 0.08;
        L(() => { const [x, y] = proj(girl.root, [0.2, 3.3, 0]); bubble('嗯…', x + 40, y, 40, lt - 0.3); });
      } else if (lt < 2.0) {
        ss = 1.1; camPos = [PAW.x + 0.65, 1.05, PAW.z - 1.55]; camTgt = [PAW.x + 0.05, 0.3, PAW.z]; camera.fov = lerp(38, 31, smooth((lt - 1.1) / 0.9)); amp = 0.02;
        if (S.hit) shake = 0.05 * (1 - clamp(S.ha / 0.3));
        L(() => { const [x, y] = projW(PAW.x, 0.35, PAW.z); burst(x - 40, y - 230, 190, S.ha); pop('嗷呜！！', x - 40, y - 230, 92, '#ffffff', S.ha, INK, -0.12); });
        L(() => { if (lt < 1.75) { const [x, y] = projW(PAW.x, 0.2, PAW.z); pill('慢动作', 540, 300, 36, 'rgba(66,38,63,0.7)', '#fff', lt - 1.15); } });
      } else {
        ss = 2.0; camPos = [GX + 3.0, 1.9, 7.8]; camTgt = [GX + 0.45, 1.45, 0.6]; camera.fov = 30; amp = 0.1;
        L(() => { const [x, y] = proj(dog.root, [0, 2.0, 0]); pill('好痛！', x, y, 44, RED, '#fff', lt - 2.05); });
        L(() => { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('啊！！', x + 60, y, 46, lt - 2.2, false, -1); });
      }
      break;
    }
    case 'crouch': {
      // 镜头1: 主人脸部近景 (慌张捂嘴)  镜头2: 狗的过肩低机位仰拍 — 主人突然整个人 "压" 下来
      girl.root.position.set(0, 0, -0.3); girl.root.rotation.y = 0;
      dog.root.position.set(0.05, 0, 2.05); dog.root.rotation.y = Math.PI;
      const cr = lt < 1.15 ? 0 : back((lt - 1.15) / 0.3, 2.4);
      girl.update(gt, { shock: lt < 0.55, mood: lt >= 0.55 ? 'worry' : '', handsMouth: lt < 1.1, crouch: cr, reachBoth: lt > 1.4 ? 0.35 : 0, headPitch: 0.25 * cr, look: 0 });
      const fl = clamp((lt - 1.2) / 0.2);
      dog.update(gt, { mood: 'scared', earsBack: 1, tail: 'tuck', cower: 0.3 + 0.35 * fl, liftPaw: 0.7, tremble: 0.6, pitch: -0.12 * fl, headYaw: 0, side: 0 });
      if (lt < 1.1) {
        camPos = [0.7, 2.7, 3.4]; camTgt = [0, 2.5, -0.3]; camera.fov = 30; amp = 0.05;
        L(() => { const [x, y] = proj(girl.root, [0, 3.45, 0]); bubble('对不起对不起！', x, y - 20, 50, lt - 0.25); });
      } else {
        ss = 1.1; pov = 0.7; const k = smooth((lt - 1.1) / 2.1);
        camPos = [1.7, 0.75, 4.7]; camTgt = [-0.25, lerp(2.0, 1.75, k), -0.2]; camera.fov = lerp(40, 34, k); amp = 0.06;
        if (lt > 1.15 && lt < 1.5) shake = 0.03;
        L(() => { const [x, y] = proj(girl.root, [0, 3.0, 0]); pop('猛地扑下来？！', x, y - 40, 64, RED, lt - 1.4); });
      }
      break;
    }
    case 'stare': {
      // 镜头1: 狗的主观镜头 + 希区柯克变焦 (推近同时拉广角, 她的脸不变大, 背景却往后 "缩" — 世界在逼近)
      // 镜头2: 反打小狗特写: 鲸眼 (眼白露出) + 飞机耳 + 发抖
      girl.root.position.set(0, 0, -0.3);
      dog.root.position.set(0.05, 0, 2.1); dog.root.rotation.y = Math.PI;
      girl.update(gt, { crouch: 1, mood: 'stare', look: 0, headYaw: 0, headPitch: 0.22, headTilt: 0, reachBoth: 0.2 });
      dog.update(gt, { mood: 'scared', side: lt < 2 ? 0 : -1, earsBack: 1, tail: 'tuck', cower: 0.65, tremble: 1, headYaw: 0.35, headPitch: 0.15 });
      const faceY = 2.3, faceZ = 0.02;
      if (lt < 2.0) {
        pov = 1; dog.root.visible = false;
        const k = smooth(lt / 2.0), d = lerp(2.7, 1.15, k), half = 0.62;
        camPos = [0.02, lerp(1.2, 1.5, k), faceZ + d]; camTgt = [0, faceY, faceZ]; camera.fov = 2 * Math.atan(half / d) * 180 / Math.PI; amp = 0.015;
        L(() => { pop('盯————', 600, 420, 96, '#ffffff', lt - 0.5, INK); });
        L(() => { const a = 0.18 * (0.5 + 0.5 * Math.sin(lt * 9)) * k; ctx.fillStyle = `rgba(232,69,95,${a})`; ctx.fillRect(0, 0, W, H); });
      } else {
        ss = 2.0; girl.root.visible = false; camPos = [-0.55, 1.15, 0.2]; camTgt = [0.05, 0.95, 2.0]; camera.fov = 34; amp = 0.03; roll = -0.06;
        L(() => { const [x, y] = proj(dog.root, [0, 1.95, 0]); bubble('她在瞪我…', x + 120, y - 80, 46, lt - 2.15, true); });
      }
      break;
    }
    case 'grab': {
      // 镜头1: 侧面双人镜头 — 两只大手伸过来, 小狗往后缩  镜头2: 狗视角急推 (crash zoom) 到那双手上
      girl.root.position.set(0, 0, -0.3);
      const back_ = smooth((lt - 0.6) / 0.6);
      dog.root.position.set(0.05, 0, 2.05 + 0.3 * back_); dog.root.rotation.y = Math.PI;
      const rch = smooth(lt / 0.8);
      girl.update(gt, { crouch: 1, mood: 'worry', reachBoth: 0.35 + 0.65 * rch, headPitch: 0.3, look: 0 });
      dog.update(gt, { mood: 'scared', side: 1, earsBack: 1, tail: 'tuck', cower: 0.55, tremble: 0.8, pitch: -0.15 * back_, liftPaw: 0.4 + 0.5 * back_, headYaw: -0.3, headPitch: -0.05 });
      if (lt < 1.5) {
        camPos = [2.6, 2.1, 5.6]; camTgt = [0, 1.15, 0.9]; camera.fov = 30; amp = 0.07;
        L(() => { const [x, y] = proj(girl.arms[1], [0, -0.95, 0]); pill('给我看看脚脚', x, y - 70, 38, PINK, '#fff', lt - 0.4); });
        L(() => { const [x, y] = proj(dog.root, [0, 1.9, 0]); pop('！', x, y, 90, RED, lt - 0.7); });
      } else {
        ss = 1.5; pov = 0.85; dog.root.visible = false;
        const z = back(clamp((lt - 1.5) / 0.28), 1.2);
        camPos = [0.3, 1.0, 3.1]; camTgt = [0.45, 1.3, 0.65]; camera.fov = lerp(46, 22, z); amp = 0.02;
        if (lt > 1.5 && lt < 1.8) shake = 0.012;
        L(() => { pop('要抓我的痛脚？！', 540, 560, 68, RED, lt - 1.75); });
      }
      break;
    }
    case 'mumble': {
      // 镜头1: 侧面双人镜头慢推 — 她小声念叨, 同时给出 "狗耳朵听到的版本"  镜头2: 小狗掉头就跑, 甩镜跟拍
      girl.root.position.set(0, 0, -0.3);
      const run = smooth((lt - 1.9) / 1.0);
      const dz = 2.3 + 0.2 * run, dx = 0.05 + 2.4 * run;
      dog.root.position.set(dx, 0, dz - 1.2 * run); dog.root.rotation.y = run > 0.02 ? lerp(Math.PI, Math.PI * 0.62, smooth(run * 4)) : Math.PI;
      girl.update(gt, { crouch: 1, mood: 'talk', reachBoth: 0.5, headPitch: 0.3, headYaw: run > 0.1 ? 0.6 * run : 0, look: run > 0.1 ? 1 : 0 });
      dog.update(gt, { mood: 'scared', side: 1, earsBack: 1, tail: 'tuck', cower: run > 0.05 ? 0.2 : 0.55, tremble: run > 0.05 ? 0 : 0.8, walk: run > 0.02 && run < 0.98 ? 2.0 : 0, headYaw: run > 0.05 ? 0 : -0.2 });
      if (lt < 1.9) {
        const k = smooth(lt / 1.9); camPos = [lerp(2.8, 2.3, k), 1.7, lerp(6.0, 5.2, k)]; camTgt = [0, 1.3, 1.0]; camera.fov = 30; amp = 0.05;
        L(() => { const [x, y] = proj(girl.root, [0, 2.9, 0]); bubble('对不起…宝宝…对不起…', x + 60, y - 100, 38, lt - 0.15, false, -1); });
        L(() => { const [x, y] = proj(dog.root, [0, 1.9, 0]); bubble('咕噜咕噜…？在低吼？', 720, 1200, 40, lt - 0.9, true); });
      } else {
        ss = 1.9; const k = smooth((lt - 1.9) / 1.1);
        camPos = [lerp(2.3, 0.6, k), 1.8, lerp(5.2, 7.2, k)]; camTgt = [lerp(0.3, dx, smooth(k * 1.6)), 0.9, dz - 1.2 * run]; camera.fov = 30; amp = 0.04;
        L(() => { const [x, y] = proj(dog.root, [0, 1.8, 0]); pill('溜了溜了', x, y, 40, LAV, '#fff', lt - 2.2); });
      }
      break;
    }
    case 'climax': {
      // 镜头1: 俯拍角落 + 荷兰角: 小狗缩成一团发抖  镜头2: 她冲进来又亲又抱 — 荷兰角加大 + 震屏 + 满屏弹幕
      const cx = 3.0, cz = -2.35;
      dog.root.position.set(cx, 0, cz); dog.root.rotation.y = face(cx, cz, 0, 1.2) + 0.25;
      const come = smooth((lt - 1.25) / 0.55);
      const gxp = lerp(-2.6, cx - 1.45, come), gzp = lerp(1.0, cz + 0.65, come);
      girl.root.position.set(gxp, 0, gzp); girl.root.rotation.y = face(gxp, gzp, cx, cz);
      const hug = lt > 1.8;
      girl.update(gt, { walk: come > 0 && come < 1 ? 2.2 : 0, crouch: hug ? back((lt - 1.8) / 0.25) : 0, hug: hug ? smooth((lt - 1.8) / 0.2) : 0, mood: hug ? 'kiss' : 'worry', headPitch: hug ? 0.35 : 0, headTilt: hug ? 0.25 * Math.sin(gt * 6) : undefined });
      dog.update(gt, { mood: 'scared', side: hug ? -1 : 1, earsBack: 1, tail: 'tuck', cower: hug ? 0.85 : 0.9, tremble: 1.2, headPitch: hug ? -0.1 : 0.3, headYaw: hug ? -0.5 : 0 });
      if (lt < 1.25) {
        camPos = [cx - 2.0, 3.9, cz + 3.7]; camTgt = [cx - 0.1, 0.6, cz]; camera.fov = 30; amp = 0.04; roll = 0.1;
        L(() => { const [x, y] = proj(dog.root, [0, 1.6, 0]); pill('瑟瑟发抖…', x - 60, y, 42, LAV, '#fff', lt - 0.25); });
      } else {
        ss = 1.25; const k = smooth((lt - 1.25) / 2.5);
        camPos = [lerp(-0.2, 0.1, k), 3.4, lerp(2.0, 1.7, k)]; camTgt = [cx - 0.45, 1.0, cz + 0.1]; camera.fov = 34; amp = 0.06; roll = hug ? -0.14 : -0.05;
        if (hug) { shake = 0.02 + (lt > 1.8 && lt < 2.2 ? 0.04 : 0); heartFountain(lt, cx - 0.6, 1.8, cz + 0.4, 0.6, 12, 0.32); }
        L(() => { pop('上一秒：踩我', 330, 1130, 60, '#ffffff', lt - 2.0, INK, -0.08); });
        L(() => { pop('下一秒：亲我', 760, 1250, 60, '#ffe14a', lt - 2.4, INK, 0.08); });
        L(() => { pop('她…是不是精神分裂？', 540, 1400, 62, RED, lt - 2.9, '#ffffff'); });
        L(() => { const [x, y] = proj(dog.root, [0, 1.5, 0]); pop('！？', x + 30, y - 40, 80, RED, lt - 1.95); });
      }
      break;
    }
    case 'why': {   // 科普: 紫色舞台 + 弧形环绕; 两张信息卡: 听不懂的 "对不起" vs 看得懂的身体动作
      room.visible = false; girl.root.visible = false; stage.visible = stageRim.visible = true; setSky('#9b7fd9', '#d9c8f7');
      hemi.color.set('#f3eaff');
      dog.root.position.set(0, 0, 0.3); dog.root.scale.setScalar(1.15);
      dog.root.rotation.y = 0.35 * Math.sin(lt * 1.2);
      dog.update(gt, { mood: lt < 2.6 ? 'confused' : 'teary', tilt: 0.3 * Math.sin(lt * 2.2), headYaw: 0.35 * Math.sin(lt * 1.4), earsBack: 0.4, tail: 'still', lift: drop(lt) * 0.25 });
      const a = 0.55 + 0.5 * smooth(lt / 4.8);
      camPos = [Math.sin(a) * 8.6, 2.2, Math.cos(a) * 8.6]; camTgt = [0, 1.55, 0.3]; camera.fov = 30;
      L(() => {
        const c1 = back(clamp((lt - 0.2) / 0.4)), c2 = back(clamp((lt - 1.0) / 0.4));
        // 卡片1: "对不起" ✕
        ctx.save(); ctx.translate(290, 360); ctx.scale(c1, c1);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-230, -190, 460, 380, 32); ctx.fill();
        txt('你说的话', 0, -138, 38, '#8a6a84');
        bubble('对不起', 0, -40, 54, 1);
        ctx.strokeStyle = RED; ctx.lineWidth = 16; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-90, -110); ctx.lineTo(90, 30); ctx.moveTo(90, -110); ctx.lineTo(-90, 30); ctx.stroke();
        txt('听不懂', 0, 120, 52, RED);
        ctx.restore();
        // 卡片2: 身体动作 = 信号
        ctx.save(); ctx.translate(790, 360); ctx.scale(c2, c2);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-230, -190, 460, 380, 32); ctx.fill();
        txt('你的动作', 0, -138, 38, '#8a6a84');
        ['猛蹲下', '盯着看', '伸手抓', '低声念'].forEach((s, i) => {
          const u = lt - 1.3 - i * 0.25; if (u < 0) return;
          const y = -70 + i * 60, sc = back(u / 0.3);
          ctx.save(); ctx.translate(0, y); ctx.scale(sc, sc);
          txt(s, -40, 0, 42, INK); ctx.fillStyle = '#f6a93b'; ctx.beginPath(); ctx.roundRect(70, -22, 100, 44, 22); ctx.fill(); txt('威胁', 120, 1, 30, '#fff');
          ctx.restore();
        });
        if (lt > 2.5) txt('全看得懂', 0, 172, 40, MINT);
        ctx.restore();
        pill('忽冷忽热  →  越来越敏感', 540, 1390, 46, LAV, '#fff', lt - 3.0);
      });
      break;
    }
    case 'right': {
      // 0~0.9 倒带 (把 "踩脚" 那一幕倒着快放)  0.9~2.4 重演: 踩到了, 只 "哎呀" 一声就继续走
      // 2.4~ 侧面跟拍: 她淡定走远, 前景小狗抖抖毛、闻闻爪子、歪头 — 自己想通了
      if (lt < 0.9) {
        const u = 3.0 * (1 - lt / 0.9);
        const S = stepStory(u);
        camPos = [GX + 3.0, 1.9, 7.8]; camTgt = [GX + 0.45, 1.45, 0.6]; camera.fov = 30; amp = 0.02;
      } else if (lt < 2.4) {
        ss = 0.9; const u = 0.6 + (lt - 0.9) * 1.3;
        const S = stepStory(u, true);
        if (S.hit && S.ha > 0.25) {   // 踩完不回头, 继续往前走
          const w2 = (S.ha - 0.25) * 0.8;
          girl.root.position.x = GX + w2; girl.update(gt, { walk: 1, phone: true, headPitch: 0.15, mood: '' });
        }
        camPos = [GX + 1.6, 1.7, 9.4]; camTgt = [GX + 0.5, 1.5, 0.4]; camera.fov = 30; amp = 0.06;
        L(() => { if (S.hit) { const [x, y] = proj(girl.root, [0, 3.4, 0]); bubble('哎呀，没事没事～', x + 60, y - 10, 40, S.ha - 0.15, false, -1); } });
        L(() => { if (S.hit) { const [x, y] = projW(PAW.x, 0.4, PAW.z); burst(x, y - 120, 110, S.ha, '#ffe9a8'); } });
      } else {
        ss = 2.4; const w = lt - 2.4;
        const gxp = GX + 0.2 + w * 0.9;
        girl.root.position.set(gxp, 0, GZ - 0.3); girl.root.rotation.y = Math.PI / 2;
        girl.update(gt, { walk: 1, phone: true, headPitch: 0.15 }); phone.visible = true;
        const dx = GX + 1.18, dz = GZ + 1.21;
        dog.root.position.set(dx, 0, dz); dog.root.rotation.y = Math.PI / 2 - 0.8 + 0.5 * smooth((w - 1.4) / 0.4);
        const sh = w > 0.2 && w < 0.9 ? Math.sin(Math.PI * (w - 0.2) / 0.7) : 0;
        dog.update(gt, { shake: sh, mood: w < 0.9 ? 'confused' : w < 1.4 ? '' : 'happy', earsBack: 1 - smooth((w - 0.6) / 0.6), tail: w < 1.2 ? 'still' : undefined,
          headPitch: w > 0.9 && w < 1.5 ? 0.55 : undefined, headYaw: w > 1.5 ? 0.6 : 0, tilt: w > 1.5 ? 0.35 : undefined, liftPaw: w > 0.9 && w < 1.5 ? 0.5 : 0 });
        camPos = [dx - 0.3 + 0.15 * w, 1.6, dz + 5.0 - 0.3 * w]; camTgt = [dx + 0.2, 1.05, dz - 0.3]; camera.fov = 30; amp = 0.05;
        L(() => { const [x, y] = proj(dog.root, [0, 1.95, 0]); if (w > 0.2 && w < 0.9) pop('抖抖～', x, y - 20, 54, '#ffffff', w - 0.2, INK); });
        L(() => { const [x, y] = proj(dog.root, [0, 1.95, 0]); if (w > 0.9) bubble(w < 1.6 ? '嗯？不疼了' : '原来只是意外嘛', x + 60, y - 50, 42, w - 0.95, true); });
        L(() => { const [x, y] = proj(girl.root, [0, 3.4, 0]); pill('淡定走开', x, y, 40, MINT, '#fff', w - 0.3); });
      }
      if (lt < 0.9) L(() => {   // 倒带效果
        ctx.fillStyle = 'rgba(40,30,60,0.25)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = (gt * 900) % 24; y < H; y += 24) ctx.fillRect(0, y, W, 3);
        const yb = (gt * 1700) % H; ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, yb, W, 26);
        txt('◀◀  倒带，重来一次', 540, 330, 70, '#ffffff', INK, 12);
      });
      break;
    }
    case 'treat': {
      // 镜头1: 3/4 全景 (纵深调度: 她在后, 狗在前) + "1~2 分钟后" 时间卡, 她扔出肉干
      // 镜头2: 从她身后低机位反打小狗: 接住、吧唧吧唧  镜头3: 双人镜头 — 小狗自己跑回她怀里
      const gxp = 0.4, gzp = -1.6, dx0 = -0.25, dz0 = 1.3;
      girl.root.position.set(gxp, 0, gzp); girl.root.rotation.y = face(gxp, gzp, dx0, dz0);
      const toss = clamp((lt - 0.35) / 0.8);
      const come = smooth((lt - 2.8) / 0.9);
      const dx = lerp(dx0, gxp - 0.15, come), dz = lerp(dz0, gzp + 1.25, come);
      dog.root.position.set(dx, 0, dz); dog.root.rotation.y = face(dx0, dz0, gxp, gzp);
      const open = lt > 2.8;
      girl.update(gt, { toss: lt < 1.4 ? toss : undefined, mood: lt > 1.6 ? 'happy' : '', crouch: open ? 0.75 * smooth((lt - 2.8) / 0.3) : 0, hug: open ? 0.55 : 0, look: 0 });
      const fly = clamp((lt - 0.8) / 0.75);
      jerky.visible = fly > 0 && fly < 1;
      const caught = lt > 1.55;
      dog.update(gt, { mood: caught ? 'happy' : '', mouth: lt > 1.3 && lt < 1.6 ? 'open' : caught && lt < 2.7 ? 'chew' : undefined, headPitch: lt > 1.0 && lt < 1.6 ? -0.4 : undefined,
        excited: caught, hop: caught && lt < 2.7 ? 0.4 : 0, walk: come > 0 && come < 1 ? 1.6 : 0, earsBack: 0, lookUp: lt > 3.6 });
      dog.root.updateMatrixWorld(true);
      const mouth = new THREE.Vector3(); dog.raw.headPiv.localToWorld(mouth.set(0, 0.05, 0.7));
      jerky.position.set(lerp(gxp + 0.4, mouth.x, fly), lerp(2.2, mouth.y, fly) + 1.3 * Math.sin(Math.PI * fly), lerp(gzp + 0.3, mouth.z, fly)); jerky.rotation.set(gt * 9, gt * 6, 0);
      if (lt > 3.4) heartFountain(lt, (dx + gxp) / 2, 1.9, (dz + gzp) / 2 + 0.3, 0.6, 10, 0.3);
      if (lt < 1.4) {
        camPos = [2.0, 2.4, 6.6]; camTgt = [0.05, 1.35, -0.2]; camera.fov = 30; amp = 0.08;
      } else if (lt < 2.8) {
        ss = 1.4; camPos = [1.25, 1.5, -1.3]; camTgt = [-0.2, 0.95, 1.3]; camera.fov = 32; amp = 0.04; girl.root.visible = false;
        L(() => { const [x, y] = proj(dog.root, [0, 1.85, 0]); pop('吧唧吧唧', x + 80, y - 40, 54, '#ffffff', lt - 1.7, INK); });
      } else {
        ss = 2.8; const k = smooth((lt - 2.8) / 1.8);
        camPos = [lerp(-0.9, -0.5, k), lerp(4.6, 4.2, k), lerp(7.4, 6.6, k)]; camTgt = [0.25, 1.45, -1.1]; camera.fov = 30; amp = 0.05;
        L(() => { const [x, y] = proj(dog.root, [0, 2.0, 0]); pill('翻篇啦！', x, y, 46, MINT, '#fff', lt - 3.0); });
        L(() => { pill('如果一直瘸腿、舔爪，记得检查或看兽医', 540, 1395, 30, 'rgba(66,38,63,0.75)', '#fff', lt - 3.3); });
      }
      if (lt < 2.8) L(() => { const k = back(clamp(lt / 0.35)) * (1 - smooth((lt - 2.5) / 0.3)); ctx.save(); ctx.translate(540, 330); ctx.scale(k, k);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-220, -60, 440, 120, 60); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-140, 0, 34, 0, 7); ctx.stroke();
        const a = lt * 6; ctx.beginPath(); ctx.moveTo(-140, 0); ctx.lineTo(-140 + 22 * Math.sin(a), -22 * Math.cos(a)); ctx.stroke();
        txt('1~2 分钟后', 40, 2, 54, INK); ctx.restore(); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = stageRim.visible = true; setSky('#f7a6c4', '#ffe0ec');
      girl.root.position.set(-0.7, 0, 0); girl.root.rotation.y = 0.3;
      girl.update(gt, { wave: true, mood: 'happy' });
      dog.root.position.set(0.85, 0, 0.7); dog.root.rotation.y = -0.35;
      dog.update(gt, { happy: true, excited: true, hop: 0.6, lookUp: true, headYaw: -0.3, lift: drop(lt) * 0.4 });
      heartFountain(lt, 0, 2.2, 0.4, 1.3, 14, 0.35);
      camPos = [0, 2.0, 12.5]; camTgt = [0, 1.9, 0]; camera.fov = 30;
      break;
    }
  }
  return { camPos, camTgt };
}

// ------------------------------------------------------------------ 渲染一帧
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (每个镜头, 含段内切镜, 都冲一下)
  const sl = lt - ss;
  const push = 1 - 0.05 * (sl / dur) - (ss > 0 ? 0.07 : 0.13) * (1 - back(sl / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += amp * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.updateProjectionMatrix(); camera.lookAt(...camTgt); if (roll) camera.rotateZ(roll);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.filter = pov > 0 ? `saturate(${1 - 0.45 * pov}) sepia(${0.12 * pov})` : 'none';
  ctx.drawImage(renderer.domElement, 0, 0); ctx.filter = 'none';
  dogPOV(pov, gt);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -170, 840, 340, 40); ctx.fill();
    txt('假如你踩到狗脚后', 0, -88, 66, INK);
    txt('疯狂道歉', 0, 22, 104, PINK, '#ffffff', 4);
    ctx.fillStyle = YEL; ctx.beginPath(); ctx.roundRect(-150, 92, 300, 20, 10); ctx.fill();
    ctx.restore();
    txt('会发生什么？', 540, 730, 78, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = back(clamp(lt / 0.5));
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -170, 880, 340, 40); ctx.fill();
    txt('放宽心', 0, -90, 62, '#8a6a84');
    txt('狗狗没那么记仇', 0, 10, 84, PINK);
    txt('在它眼里，只是一次小小的失误', 0, 105, 42, INK);
    ctx.restore();
    const b = clamp((lt - 0.9) / 0.4);
    if (b > 0) { ctx.globalAlpha = b; pill('你踩过狗狗的脚吗？评论区说说 ↓', 540, 1560, 44, INK, '#fff', lt - 0.9); ctx.globalAlpha = 1; }
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (ss > 0 && lt - ss < 0.08) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (lt - ss) / 0.08)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = TOTAL;
window.READY = true;
