// 《猫舔你，是在嫌你脏吗？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, drawFace } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (节奏同《狗狗舔脸》: 每段约 7 秒、1-3 个镜头、章节牌、无弹幕, 成片 1.25 倍速)
// [时长, 名字, 舔舔起, 舔舔止, 镜头[[起点, 镜头名]], 字幕[[起点, 中文, 英文]], 章节号, 章节名, 猫的想法, 主人状态, 红标签]
const SCENES = [
  [4.5, 'title', 0, 0, [[0, 'lick']], [], 0, '', '', '', ''],
  [7.0, 'sweet', 0, 12, [[0, 'nap'], [3.0, 'lick']],
    [[0, '阳光午后，主人靠在沙发上打盹\n年糕悄悄跳上来，舔她的手背', 'A sunny afternoon nap. Niangao hops up and licks her hand.'],
     [3.6, '你家猫舔你的时候\n是不是觉得超幸福？', 'When your cat licks you, does it feel like pure love?']], 0, '', '我爱你？', '幸福冒泡', '+1 舔舔'],
  [7.0, 'twist', 12, 13, [[0, 'twist'], [2.3, 'yuck']],
    [[0, '但真相可能会让你心碎……', 'But the truth might break your heart...'],
     [2.3, '猫舔你，很大一部分原因是……\n它在嫌你脏？！', 'A big part of it: your cat may think you need a wash?!']], 0, '', '你该洗洗了', '心碎', '嫌弃 MAX'],
  [7.5, 'groom', 0, 0, [[0, 'groom'], [3.7, 'mutual']],
    [[0, '猫妈妈从小就这样给小猫舔毛\n猫的祖先也靠互相舔毛保持干净', 'Mother cats lick kittens clean, and cats have long groomed each other.'],
     [3.7, '清洁身体、赶走寄生虫\n这个习惯，刻在基因里', 'Cleaning fur and removing parasites: it is built into them.']], 1, '舔毛是本能', '', '', ''],
  [7.0, 'tongue', 0, 0, [[0, 'tongue']],
    [[0, '猫舌头上长满朝后的小倒刺\n舔一下，就像用梳子梳一遍', 'Cat tongues are covered in backward-facing spines: every lick is a comb stroke.'],
     [4.0, '这些小倒刺还是中空的\n能把口水带到毛发深处', 'The spines are hollow and carry saliva deep into the fur.']], 2, '舌头像梳子', '', '', ''],
  [7.5, 'two', 13, 26, [[0, 'two'], [4.0, 'self']],
    [[0, '猫舔你时，其实在做两件事\n把你当“自己人”，给你做“清洁”', 'Licking you means two things: you are family, and you get groomed.'],
     [4.0, '舔完你，又去舔自己的爪子\n“嗯，还是我的毛干净”', "Then it licks its own paw: 'Mine is cleaner.'"]], 3, '它在做两件事', '还是我的毛干净', '一脸懵', '清洁服务'],
  [7.5, 'warm', 26, 26, [[0, 'nuzzle'], [2.9, 'trust']],
    [[0, '但别难过——\n它舔完还会蹭蹭你', "But don't be sad — it rubs against you right after."],
     [2.9, '能被猫当成“自己人”\n本身就是最高级别的信任', 'Being treated as family by a cat is the highest level of trust.']], 0, '', '睡在你身边', '感动', '信任 MAX'],
  [7.5, 'pass', 26, 27, [[0, 'pet'], [3.2, 'pass']],
    [[0, '主人摸摸头\n年糕舒服地眯起眼睛', 'A head pat, and Niangao squints happily.'],
     [3.2, '所以下次它舔你时\n就当收到了一张“猫籍通行证”吧', 'So next time it licks you, call it your Cat Citizenship Pass.']], 0, '', '舒服~', '幸福', '通行证 ✓'],
  [6.5, 'sleep', 27, 27, [[0, 'sleep']],
    [[0, '你家猫会主动舔你吗？\n评论区报个到～', 'Does your cat lick you? Check in below!']], 0, '', 'Zzz…', '陪睡中', '陪睡中'],
  [5.5, 'end', 0, 0, [[0, 'end']], [], 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const NUM = ['', '①', '②', '③'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';
const SEAT = 0.75;

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe6c4', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 8, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 粉紫墙 + 焦糖地板 + 沙发 + 窗外小城 + 阳光
const room = new THREE.Group(); scene.add(room);
const curtains = [], shafts = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); w_.rotation.y = -sx * Math.PI / 2; w_.position.set(sx * 3.8, 4.5, 1.6); room.add(w_); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(400, 80, 46, 0, 7); g.fill();
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 170; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.9, 2.75, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.9, 3.65], [2.7, 0.16, 1.9, 1.85], [0.16, 1.9, 0.6, 2.75], [0.16, 1.9, 3.2, 2.75], [0.1, 1.7, 1.9, 2.75]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const sx of [-1, 1]) {   // 窗帘 (会飘)
    const c = new THREE.Group(); c.position.set(1.9 + sx * 1.45, 3.85, -3.2); room.add(c);
    for (let i = 0; i < 4; i++) { const p = box(0.16, 2.3, 0.08, i % 2 ? '#fff0d6' : '#ffe1b8', 0.03); p.position.set(i * 0.12 * -sx, -1.15, (i % 2) * 0.05); c.add(p); }
    curtains.push(c);
  }
  // 沙发 (焦糖奶油色, 座面高 SEAT)
  const sofaM = std('#f6b27a'), cushM = std('#ffd3a8');
  const base = box(3.6, 0.5, 1.3, sofaM, 0.12); base.position.set(0, 0.25, -2.3); room.add(base);
  const bk = box(3.6, 1.2, 0.45, sofaM, 0.14); bk.position.set(0, 1.0, -2.85); room.add(bk);
  for (const sx of [-1, 1]) { const a = box(0.45, 0.95, 1.3, sofaM, 0.14); a.position.set(sx * 1.85, 0.48, -2.3); room.add(a); }
  for (const x of [-0.8, 0.8]) {
    const c = box(1.6, 0.25, 1.15, cushM, 0.1); c.position.set(x, 0.625, -2.25); room.add(c);
    const b = box(1.5, 0.8, 0.32, cushM, 0.14); b.position.set(x, 1.15, -2.55); b.rotation.x = -0.12; room.add(b);
  }
  const pil = box(0.55, 0.5, 0.2, '#f59ab8', 0.12); pil.position.set(1.35, 1.05, -2.35); pil.rotation.set(-0.2, -0.3, 0.15); room.add(pil);
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0, 0.015, -0.4); room.add(rug);
  // 小边几 + 绿植
  const tb = box(0.7, 0.6, 0.7, '#c9b3f0', 0.06); tb.position.set(-2.7, 0.3, -2.2); room.add(tb);
  const pot = box(0.4, 0.4, 0.4, '#ec8a74', 0.06); pot.position.set(-2.7, 0.8, -2.2); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.1, 0.65, 0.1, '#5aae73', 0.04); l.position.set(-2.82 + i * 0.05, 1.25, -2.2); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  // 阳光光柱 (从窗户斜射到沙发)
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0.22 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ float e = smoothstep(0.0,0.3,vUv.x)*smoothstep(1.0,0.7,vUv.x);
      gl_FragColor = vec4(vec3(1.0,0.86,0.55)*uA*e*mix(0.25,1.0,vUv.y), 1.0); }`,
  });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55 + i * 0.15, 4.2), shaftMat.clone());
    s.position.set(1.4 - i * 0.6, 1.9, -2.0 + i * 0.15); s.rotation.set(-0.2, 0, -0.62); room.add(s); shafts.push(s);
  }
}
// 科普台子 (紫色) + 结尾台子 (粉色)
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 大舌头模型: 朝后的倒刺
const tongueBig = new THREE.Group(); scene.add(tongueBig);
const papillae = [];
{
  const tm = std('#ff8fae', { roughness: 0.45 });
  const body = mesh(rbox(2.4, 0.4, 3.4, 0.18), tm); body.position.set(0, 0.2, 0.2); tongueBig.add(body);
  const tip = mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.4, 40, 1, false, -Math.PI / 2, Math.PI), tm); tip.position.set(0, 0.2, 1.9); tongueBig.add(tip);
  const groove = box(0.08, 0.05, 3.6, '#f07597', 0.02); groove.position.set(0, 0.42, 0.4); tongueBig.add(groove);
  const pm = std('#fff0f4', { roughness: 0.35 });
  const r = rng(4);
  for (let z = -1.3; z <= 2.5; z += 0.26) for (let x = -1.05; x <= 1.05; x += 0.24) {
    if (z > 1.9 && Math.hypot(x, z - 1.9) > 1.0) continue;
    if (Math.abs(x) < 0.12) continue;
    const g = new THREE.Group(); g.position.set(x + (r() - 0.5) * 0.06, 0.4, z + (r() - 0.5) * 0.06); tongueBig.add(g);
    const c = mesh(new THREE.ConeGeometry(0.055, 0.26, 6), pm); c.position.y = 0.11; g.add(c);
    g.rotation.x = -1.0; g.userData.ph = r() * 6; papillae.push(g);
  }
}
// 跳蚤 (小黑点, 被舔走就跳开)
const fleas = []; for (let i = 0; i < 8; i++) { const f = box(0.06, 0.05, 0.08, '#5a3a2a', 0.015); scene.add(f); fleas.push(f); }

const cat = makeCat(true); scene.add(cat.root);          // 年糕 (小奶猫)
const mom = makeCat(); scene.add(mom.root);          // 猫妈妈 / 小伙伴
const kit2 = makeCat(); scene.add(kit2.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [12, 7, 8], '#fff6dc', 0.9, 7, 0.12); sparkRoom.position.z = -2; scene.add(sparkRoom);
const petals = makeSparkles(50, [12, 8, 8], '#ff9fc2', 1.1, 11, -0.35); petals.position.z = -2; scene.add(petals);

// 年糕的小照片 (通行证用)
const photo = document.createElement('canvas'); photo.width = 520; photo.height = 440;
drawFace(photo.getContext('2d'), { open: 1, eyes: 'happy', look: 0, lookY: 0, shine: 0, mouth: 'w' });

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
  ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 3.5)); ctx.rotate(rot);
  txt(s, 0, 0, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); ctx.restore();
}
function bubble(s, x, y, size, age, col = INK) {   // 说话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.8;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = col; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 20 * k, y + h / 2 - 3); ctx.lineTo(x - 4 * k, y + h / 2 + 30 * k); ctx.lineTo(x + 14 * k, y + h / 2 - 3); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 20 * k, y + h / 2); ctx.lineTo(x - 4 * k, y + h / 2 + 30 * k); ctx.lineTo(x + 14 * k, y + h / 2); ctx.stroke();
  txt(s, x, y + 2, size, col);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function leader(x0, y0, x1, y1, a) { if (a <= 0) return; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x1, y1, 9, 0, 7); ctx.fill(); }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , ch, , thought, owner, tag] = sc;
  if (!thought) return;
  if (ch) { if (lt < 1.9) return; lt -= 1.9; dur -= 1.9; }
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 34, y = 300;
  txt('舔舔计数', x, y, 46, '#fff', INK, 8, 'left');
  txt('L I C K   C O U N T E R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 110 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 114, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('次', x + w + 10, y + 132, 44, '#fff', INK, 8, 'left');
  [`猫的想法: ${thought}`, `主人状态: ${owner}`].forEach((l, i) => txt(l, x, y + 194 + i * 42, 32, '#fff', INK, 7, 'left'));
  const warm = IDX[name] >= IDX.warm;
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 50;
  if (lt < 0.3) return; const k = back((lt - 0.3) / 0.35);
  ctx.save(); ctx.translate(x + tw / 2, y + 308); ctx.scale(k, k);
  ctx.fillStyle = warm ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-tw / 2, -24, tw, 48, 24); ctx.fill();
  txt(tag, 0, 1, 30, '#fff'); ctx.restore();
}
// 章节牌: 中间大号, 1.9 秒后淡出 (同一时间只有一个视觉重点)
function chapter(sc, lt) {
  const ch = sc[6], key = sc[7]; if (!ch || lt > 1.9) return;
  const a = back(clamp(lt / 0.4)), fade = 1 - smooth((lt - 1.5) / 0.4);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(540, 400); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-320, -110, 640, 220, 40); ctx.fill();
  ctx.fillStyle = '#e8455f'; ctx.beginPath(); ctx.roundRect(-110, -150, 220, 70, 35); ctx.fill();
  txt(`真相 ${NUM[ch]}`, 0, -114, 40, '#fff');
  txt(key, 0, 10, 80, LAV);
  ctx.restore();
}
function drawCaption(sc, lt) {
  const caps = sc[5]; let c = null; for (const k of caps) if (lt >= k[0]) c = k; if (!c) return;
  lt -= c[0]; const [, cap, en] = c;
  const lines = cap.split('\n');
  const y0 = 1540 - (lines.length - 1) * 40;
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.2 - i * 0.35; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.8) { ctx.globalAlpha = clamp((lt - 0.8) / 0.3); txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6); ctx.globalAlpha = 1; }
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.twist] + 0.6, end = STARTS[IDX.groom] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 130 + Math.floor(r() * 9) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}
function drawPass(lt) {   // 猫籍通行证: 弹进来 + 盖章
  const a = back(lt / 0.5), rot = (1 - smooth(lt / 0.5)) * -0.5 + 0.04 * Math.sin(lt * 2);
  ctx.save(); ctx.translate(540, 760 + 8 * Math.sin(lt * 2.5)); ctx.rotate(rot); ctx.scale(a, a);
  ctx.shadowColor = 'rgba(66,38,63,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.roundRect(-400, -250, 800, 500, 40); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#f58bb0'; ctx.beginPath(); ctx.roundRect(-400, -250, 800, 120, [40, 40, 0, 0]); ctx.fill();
  txt('猫籍通行证', -20, -200, 58, '#ffffff'); txt('CAT PASS', 300, -200, 30, '#ffffff');
  ctx.fillStyle = '#fde0e9'; ctx.beginPath(); ctx.roundRect(-360, -100, 260, 260, 24); ctx.fill();
  ctx.drawImage(photo, -350, -60, 240, 203);
  txt('签发：年糕', -60, -70, 40, INK, null, 0, 'left');
  txt('身份：自己人', -60, 0, 40, INK, null, 0, 'left');
  txt('权限：被舔、被蹭', -60, 70, 40, INK, null, 0, 'left');
  txt('　　　被陪睡', -60, 130, 40, INK, null, 0, 'left');
  txt('有效期：一辈子', -360, 205, 34, '#a2285e', null, 0, 'left');
  ctx.restore();
  const sk = lt - 1.3;   // 盖章
  if (sk > 0) {
    const s = 1 + 1.6 * (1 - smooth(sk / 0.25));
    ctx.save(); ctx.translate(820, 1000); ctx.rotate(-0.3); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, sk / 0.15);
    ctx.strokeStyle = '#e23b5a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 88, 0, 7); ctx.stroke();
    txt('已认证', 0, -14, 50, '#e23b5a'); txt('信任 MAX', 0, 40, 30, '#e23b5a');
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
// 主人坐在沙发左边; 右手 (arms[1]) 搭在座垫上
const OWNER = [-0.55, 0, -2.0];
const HAND_REST = new THREE.Vector3(0.25, SEAT + 0.1, -1.72);
function sofaOwner(lt, o = {}) {
  person.root.position.set(...OWNER); person.root.rotation.set(0, o.rotY ?? 0.12, 0);
  person.update(lt, { sit: 1, lean: 0.12, aimR: o.aimR || HAND_REST, aimL: new THREE.Vector3(-1.15, SEAT + 0.15, -1.8), ...o });
}
// 让猫的舌尖碰到 target: 先摆好猫, 再整体平移 (只动 x/z)
function catTo(target, dx = 0, dz = 0) {
  cat.root.updateMatrixWorld(true);
  cat.tongueP.getWorldPosition(tv);
  cat.root.position.x += target.x - tv.x + dx; cat.root.position.z += target.z - tv.z + dz;
}
function handPos() { person.hands[1].getWorldPosition(tv2); return tv2.clone().add(new THREE.Vector3(0.1, 0, -0.04)); }

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; tongueBig.visible = false;
  for (const c of [cat, mom, kit2]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  person.root.visible = false; hearts.forEach(h => h.visible = false); fleas.forEach(f => f.visible = false);
  camera.fov = 50;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.6; sun.color.set('#ffe6c4');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.06 + 0.05 * Math.sin(gt * 1.7 + i); });
  shafts.forEach((s, i) => { s.material.uniforms.uA.value = 0.17 + 0.05 * Math.sin(gt * 1.1 + i * 1.7); });
  let camPos = [0, 1.9, 6.5], camTgt = [0, 1.2, -1.8];
  const K = 0.5;   // 年糕是小奶猫
  switch (name) {
    case 'title': {
      sofaOwner(lt, { sleep: true });
      cat.root.scale.setScalar(K); cat.root.position.set(0.9, SEAT, -2.1); cat.root.rotation.y = -0.5;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      camPos = [0.1, 2.3, 3.6]; camTgt = [0.1, 1.45, -2.0];
      break;
    }
    case 'nap': {    // 主人打盹, 年糕从天而降落到她手边
      sofaOwner(lt, { sleep: true });
      cat.root.scale.setScalar(K); cat.root.position.set(1.05, SEAT, -2.0); cat.root.rotation.y = -1.1;
      cat.update(gt, { dropY: drop(lt), yaw: 0.3, look: -0.6, tilt: 0.1 * Math.sin(lt * 3) });
      camPos = [0.6, 1.9, 2.4]; camTgt = [0.3, 1.25, -2.0];
      L(() => { const [x, y] = proj(person.headG, [0.4, 1.2, 0]); pop('Zzz', x + 60, y - 20 - 10 * Math.sin(lt * 2), 64, SKY, lt - 0.2, -0.15); });
      L(() => pop('嘘——', 760, 640, 70, LAV, lt - 1.1, 0.1));
      break;
    }
    case 'lick': case 'two': {   // 舔手背
      sofaOwner(lt, { sleep: name === 'lick', happy: name === 'two', headYaw: 0.35 });
      cat.root.scale.setScalar(K); cat.root.position.set(0.9, SEAT, -1.9); cat.root.rotation.y = -1.0;
      const co = { lick: smooth(lt / 0.3), pitch: 0.6 + 0.08 * Math.sin(gt * 2.2 * 2 * Math.PI), yaw: 0.1, eyes: 'happy', loaf: 1, breathe: 0.02 };
      cat.update(gt, co); catTo(handPos()); cat.update(gt, co);
      if (name === 'lick') {
        camPos = [-0.2, 1.45, 0.4]; camTgt = [0.45, 1.0, -1.85];
        hearts.forEach((h, i) => { h.visible = i < 8; const u = (lt * 0.5 + i / 8) % 1; h.position.set(0.25 + Math.sin(i * 2.1) * 0.5, 1.0 + u * 1.4, -1.9 + Math.cos(i * 1.3) * 0.3); h.scale.setScalar(0.2 * Math.sin(Math.PI * u) + 0.01); });
        L(() => { const [x, y] = proj(cat.headPivot, [0, 1.3, 0]); bubble('我爱你？', x, y - 40, 52, lt - 0.7, PINK); });
        L(() => pop('舔舔', 300, 1000, 64, PINK, lt - 0.4, -0.2));
      } else {
        camPos = [-0.1, 1.75, 1.7]; camTgt = [0.3, 1.2, -1.9];
        L(() => pill('① 把你当成“自己人”', 540, 620, 50, PINK, '#fff', lt - 0.8));
        L(() => pill('② 给你做“清洁服务”', 540, 760, 50, SKY, '#fff', lt - 1.6));
      }
      break;
    }
    case 'twist': {   // 画面一顿, 冲向年糕的脸
      sofaOwner(lt, { sleep: true });
      cat.root.scale.setScalar(K); cat.root.position.set(0.9, SEAT, -1.9); cat.root.rotation.y = -1.0;
      const k = smooth((lt - 0.4) / 0.9);
      cat.update(lt < 0.4 ? gt : gt - lt + 0.4, { lick: lt < 0.4 ? 1 : 1 - k, pitch: 0.6 * (1 - k), yaw: 0.1 + 0.8 * k, eyes: k > 0.5 ? 'dot' : 'happy', mouth: k > 0.5 ? 'flat' : 'w', loaf: 1, ears: 0.5 * k });
      catTo(new THREE.Vector3(0.35, 0, -1.76));
      cat.headPivot.getWorldPosition(tv); const fd = cat.headPivot.getWorldDirection(new THREE.Vector3());
      const fx = tv.x + fd.x * 1.6 + 0.25, fz = tv.z + fd.z * 1.6;
      camPos = [lerp(-0.2, fx, k), lerp(1.45, tv.y + 0.3, k), lerp(0.4, fz, k)]; camTgt = [lerp(0.45, tv.x, k), lerp(1.0, tv.y + 0.25, k), lerp(-1.85, tv.z, k)];
      L(() => pop('！', 820, 560, 160, '#ff3d6e', lt - 0.5, 0.15));
      break;
    }
    case 'yuck': {   // 嫌弃脸特写: 皱鼻子, 甩头, 在沙发上蹭嘴
      sofaOwner(lt, { sleep: true });
      cat.root.scale.setScalar(K); cat.root.position.set(0.95, SEAT, -1.85); cat.root.rotation.y = -0.25;
      const shake = lt > 0.6 && lt < 1.8 ? Math.sin((lt - 0.6) * 22) * 0.5 * (1 - (lt - 0.6) / 1.2) : 0;
      const rub = smooth((lt - 2.0) / 0.3);
      cat.update(gt, { eyes: 'squint', mouth: 'yuck', yaw: shake + rub * 0.6 * Math.sin(lt * 9), pitch: rub * 0.55, tilt: rub * 0.3 * Math.sin(lt * 9), ears: 0.8, lick: lt < 0.6 ? 0.6 : 0, lickHz: 5 });
      { cat.headPivot.getWorldPosition(tv); const fd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), cat.root.rotation.y);
        camPos = [tv.x + fd.x * 1.5 - 0.15, tv.y + 0.35, tv.z + fd.z * 1.5]; camTgt = [tv.x, tv.y + 0.2, tv.z]; }
      L(() => pop('？？？', 740, 420, 130, LAV, lt - 0.3, 0.1));
      L(() => pill('（蹭蹭嘴）', 540, 1270, 40, 'rgba(66,38,63,0.75)', '#fff', lt - 2.1));
      break;
    }
    case 'groom': case 'mutual': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      if (name === 'groom') {   // 猫妈妈趴着给小猫舔头
        mom.root.position.set(-0.75, 0, -0.2); mom.root.rotation.y = 0.9;
        mom.update(gt, { dropY: drop(lt), loaf: 1, lick: smooth((lt - 0.7) / 0.3), lickHz: 1.8, pitch: 0.35 + 0.12 * Math.sin(gt * 1.8 * 2 * Math.PI), yaw: -0.1, eyes: 'happy' });
        cat.root.scale.setScalar(0.55); cat.root.position.set(0.55, 0, 0.55); cat.root.rotation.y = -0.6;
        cat.update(gt, { dropY: drop(lt - 0.25), eyes: 'happy', tilt: 0.25 + 0.08 * Math.sin(gt * 1.8 * 2 * Math.PI), yaw: 0.3, hop: 0, ears: 0.3 });
        camPos = [0.6, 2.4, 6.2]; camTgt = [0, 0.9, 0];
        L(() => { const [x, y] = proj(mom.headPivot, [0, 1.5, 0]); pill('猫妈妈', x, y, 40, LAV, '#fff', lt - 0.8); });
        L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pill('小猫', x, y, 40, PINK, '#fff', lt - 1.1); });
      } else {                  // 两只小猫互相舔, 跳蚤被赶走
        const turn = Math.floor(lt / 0.9) % 2;   // 轮流舔
        cat.root.scale.setScalar(0.6); cat.root.position.set(-0.6, 0, 0.2); cat.root.rotation.y = 0.8;
        kit2.root.scale.setScalar(0.6); kit2.root.position.set(0.6, 0, 0.2); kit2.root.rotation.y = -0.8;
        cat.update(gt, { dropY: drop(lt), lick: turn === 0 ? 1 : 0, pitch: turn === 0 ? 0.3 : 0, tilt: turn === 1 ? 0.3 : 0, eyes: turn === 0 ? 'normal' : 'happy', yaw: 0.25 });
        kit2.update(gt + 0.4, { dropY: drop(lt - 0.2), lick: turn === 1 ? 1 : 0, pitch: turn === 1 ? 0.3 : 0, tilt: turn === 0 ? -0.3 : 0, eyes: turn === 1 ? 'normal' : 'happy', yaw: -0.25 });
        fleas.forEach((f, i) => {   // 从小猫身上跳走
          const t0 = 0.9 + i * 0.28, u = (lt - t0) / 0.9; if (u < 0) return;
          f.visible = u < 1.2; const sx = i % 2 ? 1 : -1;
          f.position.set(sx * (0.4 + u * 1.6), 0.9 + 2.2 * u - 2.6 * u * u + 0.3 * i % 0.4, 0.2 + (i % 3 - 1) * 0.3); f.rotation.set(u * 9, u * 7, 0);
        });
        camPos = [0, 1.7, 4.4]; camTgt = [0, 0.75, 0];
        L(() => pill('清洁身体', 300, 470, 46, SKY, '#fff', lt - 0.6));
        L(() => pill('赶走跳蚤', 780, 470, 46, MINT, '#fff', lt - 1.2));
      }
      break;
    }
    case 'tongue': {   // 舌头特写: 倒刺朝后
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      tongueBig.visible = true; tongueBig.position.set(0, 0.25 + 0.06 * Math.sin(gt * 2), 0);
      tongueBig.rotation.set(0.05 * Math.sin(gt * 1.5), 0.25 + 0.15 * Math.sin(lt * 0.8), 0);
      papillae.forEach(p => { p.rotation.x = -1.0 + 0.08 * Math.sin(gt * 4 + p.userData.ph); });
      const k = smooth(lt / dur);
      camPos = [lerp(2.8, 2.0, k), lerp(3.8, 2.9, k), lerp(5.2, 4.0, k)]; camTgt = [0, 0.4, 0.4];
      L(() => { const [x, y] = projW(0.6, 0.55, 0.3); leader(760, 520, x, y, clamp((lt - 0.8) / 0.3)); pill('倒刺都朝喉咙方向长', 640, 470, 42, PINK, '#fff', lt - 0.8); });
      L(() => { const [x, y] = projW(-0.6, 0.55, 1.2); leader(330, 1240, x, y, clamp((lt - 1.8) / 0.3)); pill('像一把小梳子', 330, 1270, 44, SKY, '#fff', lt - 1.8); });
      break;
    }
    case 'self': {   // 主人懵, 年糕舔自己的爪子
      sofaOwner(lt, { puzzled: true, headYaw: 0.45, headTilt: 0.15, aimR: new THREE.Vector3(0.0, 1.55, -1.5) });
      cat.root.scale.setScalar(K); cat.root.position.set(0.85, SEAT, -2.0); cat.root.rotation.y = -0.15;
      const lift = smooth((lt - 0.2) / 0.4);
      cat.update(gt, { paw: lift, lick: lift, pitch: 0.5 + 0.06 * Math.sin(gt * 2.2 * 2 * Math.PI), yaw: -0.35, tilt: 0.15, eyes: 'happy' });
      camPos = [0.3, 1.7, 1.6]; camTgt = [0.35, 1.25, -2.0];
      L(() => { const [x, y] = proj(person.headG, [0, 1.3, 0]); pop('？', x, y, 110, LAV, lt - 0.4, -0.1); });
      L(() => { const [x, y] = proj(cat.headPivot, [0.4, 1.5, 0]); bubble('还是我的毛干净', clamp(x + 60, 260, 820), y - 40, 46, lt - 1.2, PINK); });
      break;
    }
    case 'nuzzle': {   // 蹭蹭胳膊
      sofaOwner(lt, { happy: true, headYaw: 0.4 });
      cat.root.scale.setScalar(K); cat.root.position.set(0.72, SEAT, -2.05); cat.root.rotation.y = -1.6;
      const rubw = Math.sin(lt * 5);
      cat.root.position.x += 0.04 * rubw;
      cat.update(gt, { eyes: 'happy', yaw: -0.2 + 0.35 * rubw, tilt: 0.45 * rubw, pitch: -0.1, roll: 0.05 * rubw });
      camPos = [0.5, 1.6, 1.4]; camTgt = [0.15, 1.25, -2.0];
      L(() => pop('蹭蹭~', 760, 760, 76, PINK, lt - 0.4, 0.12));
      L(() => pill('蹭你 = 给你留下它的味道', 540, 1280, 40, MINT, '#fff', lt - 1.4));
      break;
    }
    case 'trust': case 'pet': case 'sleep': {   // 蜷在她腿边睡 / 摸头
      const pet = name === 'pet', zz = name !== 'pet';
      cat.root.scale.setScalar(K); cat.root.position.set(0.3, SEAT, -1.8); cat.root.rotation.y = -0.75;
      const pat = pet ? 0.5 - 0.5 * Math.cos(lt * 5) : 0;
      cat.update(gt, { loaf: 1, eyes: pet ? 'happy' : 'closed', pitch: 0.25 + pat * 0.15, yaw: 0.2, tilt: -0.15, ears: pat * 0.6, breathe: 0.03 });
      cat.headPivot.getWorldPosition(tv);
      const headTop = new THREE.Vector3(tv.x, tv.y + 0.62 + 0.08 * pat, tv.z + 0.05);
      sofaOwner(lt, { happy: true, sleep: name === 'sleep', headYaw: name === 'sleep' ? 0 : 0.45, headPitch: 0.2, aimR: pet ? headTop : (cat.legs[0].getWorldPosition(tv2), tv2.clone().add(new THREE.Vector3(0.02, -0.06, 0.12))) });
      if (name === 'trust') { camPos = [0.1, 1.9, 2.0]; camTgt = [-0.1, 1.2, -2.0]; }
      else if (pet) { camPos = [0.4, 1.7, 1.2]; camTgt = [0.05, 1.2, -2.0]; }
      else { camPos = [0.3, 1.5, 1.2]; camTgt = [0.0, 1.05, -2.0]; hemi.color.set('#ffe6d6'); sun.color.set('#ffcf9a'); }
      if (zz) L(() => { const [x, y] = proj(cat.headPivot, [0.3, 1.2, 0]); pop('z', x + 40 + 10 * Math.sin(lt * 2), y - 20 - 20 * (lt % 1.2), 50, SKY, lt - 0.3); pop('Z', x + 90, y - 90 - 20 * ((lt + 0.6) % 1.2), 70, SKY, lt - 0.7); });
      if (name === 'trust') L(() => pill('猫一般不会随便舔陌生人', 540, 1280, 42, PINK, '#fff', lt - 1.6));
      if (pet) {
        L(() => pop('呼噜呼噜~', 760, 700, 66, PINK, lt - 0.6, 0.1));
        hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.45 + i / 14) % 1; h.position.set(0.1 + Math.sin(i * 2.1) * 0.9, 1.0 + u * 2.0, -1.9 + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
      }
      if (name === 'sleep') L(() => pill('爪子还搭在你手上', 540, 1290, 40, MINT, '#fff', lt - 1.2));
      break;
    }
    case 'pass': {
      sofaOwner(lt, { happy: true, headYaw: 0.4 });
      cat.root.scale.setScalar(K); cat.root.position.set(0.9, SEAT, -1.9); cat.root.rotation.y = -0.6;
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0.2, 1.9, 3.0]; camTgt = [0.1, 1.45, -2.0];
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.6, 0.8 + u * 2.6, -1.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      L(() => drawPass(lt - 0.2));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), lick: lt > 2 ? 0.7 : 0 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.3 + u * 3.5, Math.cos(i) * 0.8); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0]; camera.fov = 30;
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

// 自动取景: 主人 + 年糕整个进画面 (字幕区留在下面)
const FIT = new Set(['lick', 'nap', 'two', 'self', 'nuzzle', 'trust', 'pet', 'pass', 'sleep']);
const _bb = new THREE.Box3(), _gb = new THREE.Box3(), _c = new THREE.Vector3(), _corner = new THREE.Vector3();
function visBox(objs) {
  _bb.makeEmpty();
  for (const ob of objs) {
    if (!ob.visible) continue;
    ob.updateMatrixWorld(true);
    ob.traverseVisible(o => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _gb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); _bb.union(_gb);
    });
  }
  return _bb;
}
function ndcBounds(box) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let k = 0; k < 8; k++) {
    _corner.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(camera);
    x0 = Math.min(x0, _corner.x); x1 = Math.max(x1, _corner.x); y0 = Math.min(y0, _corner.y); y1 = Math.max(y1, _corner.y);
  }
  return [x0, x1, y0, y1];
}
const FIT_TOP = 0.7, FIT_BOT = -0.5, FIT_X = 0.95;
function fitShot(camPos, camTgt) {
  const box = visBox([person.root, cat.root]).clone(); box.getCenter(_c);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt)).normalize();
  camera.clearViewOffset(); camera.updateProjectionMatrix();
  let lo = 0.5, hi = 30;
  for (let it = 0; it < 30; it++) {
    const d = (lo + hi) / 2;
    camera.position.copy(_c).addScaledVector(dir, d); camera.lookAt(_c); camera.updateMatrixWorld();
    const [x0, x1, y0, y1] = ndcBounds(box);
    if (x1 - x0 <= 2 * FIT_X && y1 - y0 <= FIT_TOP - FIT_BOT) hi = d; else lo = d;
  }
  const pos = _c.clone().addScaledVector(dir, hi * 1.05);   // 留一点余量给冲进去的回弹
  return { camPos: pos.toArray(), camTgt: _c.toArray(), box };
}
const SHAKE = { twist: 0.02, yuck: 0.015 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], dur = sc[0], lt = gt - STARTS[i];
  const shots = sc[4]; let j = 0; while (j + 1 < shots.length && lt >= shots[j + 1][0]) j++;
  const name = shots[j][1], st = lt - shots[j][0], sdur = (j + 1 < shots.length ? shots[j + 1][0] : dur) - shots[j][0];
  labels = [];
  let { camPos, camTgt } = setup(name, st, sdur, gt);
  if (window.CAM) { camPos = window.CAM[0]; camTgt = window.CAM[1]; }
  let fitBox = null;
  if (FIT.has(name)) { const f = fitShot(camPos, camTgt); camPos = f.camPos; camTgt = f.camTgt; fitBox = f.box; }
  camera.clearViewOffset(); camera.updateProjectionMatrix();
  // 镜头: 每个镜头先冲进去回弹, 之后缓慢推近 + 轻微手持晃动
  const push = 1 - 0.05 * (st / sdur) - 0.1 * (1 - back(st / 0.5));
  const sh = (SHAKE[name] || 0) + (name === 'yuck' && st > 0.6 && st < 1.8 ? 0.03 : 0) + (name === 'pass' && st > 1.5 && st < 1.8 ? 0.05 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.05 * dir.length() / 3;
  pos.x += amp * Math.sin(st * 0.7 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(st * 1.0 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  if (fitBox) {   // 上下平移画框, 让人和猫落在字幕上方的区域中间
    const [, , y0, y1] = ndcBounds(fitBox);
    const oy = ((y0 + y1) / 2 - (FIT_TOP + FIT_BOT) / 2) * H / 2;
    camera.setViewOffset(W, H, 0, -oy, W, H); camera.updateProjectionMatrix();
  }
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'twist') {   // 反转: 画面压暗 + 电影黑边
    const k = clamp((st - 0.3) / 0.3);
    ctx.fillStyle = `rgba(40,20,50,${0.35 * k})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1b1218'; ctx.fillRect(0, 0, W, 150 * k); ctx.fillRect(0, H - 150 * k, W, 150 * k);
  }
  if (!(sc[6] && lt < 1.9) && sc[1] !== 'title') labels.forEach(f => f());
  if (sc[1] === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('猫舔你的时候', 0, -55, 70, INK); txt('你觉得幸福吗？', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('它心里在想什么？', 540, 790, 60, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('被猫舔 = 被当成家人', 540, 430, 72, '#ffffff', '#c23f74', 12);
    txt('脏不脏不重要，你是“自己人”', 540, 550, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('关注我，每天一个养猫冷知识', 540, 900, 52, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
    const hb = 1 + 0.12 * Math.abs(Math.sin(lt * 4));
    ctx.save(); ctx.translate(540, 730); ctx.scale(hb, hb); ctx.drawImage(heartTex.userData.canvas, -70, -70, 140, 140); ctx.restore();
  }
  chapter(sc, lt);
  if (name !== 'pass') drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  else if (j > 0 && st < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - st / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.STARTS = STARTS; window.SCENES = SCENES;
window.READY = true;
