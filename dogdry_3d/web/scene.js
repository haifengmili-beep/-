// 《假如给狗狗吹毛，风力一直加大》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 编剧思路: 看起来像“越吹越生气” (误会逐级升级) → 揭晓: 不是生气是害怕 → 温柔吹毛的正确打开方式 (反转)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeDog, makeTwinGirl, makeDryer, DOG } from './chars.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 档位, 字幕, 英文, 狗狗状态, 毛发, 标签]
const SCENES = [
  [3.4, 'bath', 0, '第0档：刚洗完澡，先甩一甩\n一甩能甩掉大约七成的水', 'Level 0: Fresh out of the bath. One big shake flings off about 70% of the water.', '湿漉漉', '贴在身上', '准备吹毛'],
  [3.2, 'lv1', 1, '第1档：嗡——\n脑袋一歪：这是什么声音？', 'Level 1: Whirr... Head tilt. What is that noise?', '好奇', '七分湿', '+1 档'],
  [3.2, 'lv2', 2, '第2档：风吹到脸上\n扭头、舔嘴、打哈欠', 'Level 2: Wind in the face. Looks away, licks its lips, yawns.', '有点紧张', '半干', '+1 档'],
  [3.2, 'lv3', 3, '第3档：毛炸开了\n冲着风乱咬，看着像生气', 'Level 3: The fur explodes. Snapping at the air. Looks angry...', '咬风', '炸成球', '+1 档'],
  [3.4, 'lv4', 4, '第4档：满屋狂奔\n洗完澡的“疯跑”时间', 'Level 4: Zoomies! The classic post-bath sprint.', '满屋狂奔', '蓬到飞起', '+1 档'],
  [3.8, 'lv5', 5, '第5档·最大档：躲进桌子底下\n飞机耳、夹尾巴、发抖', 'Level 5, MAX: Hiding under the table. Ears back, tail tucked, trembling.', '躲起来了', '满屋飞', '最大档！'],
  [3.2, 'why', -1, '狗狗吹毛时“发脾气”\n多半是害怕和不舒服，不是生气', "When a dog 'throws a fit' at the dryer, it's usually fear and discomfort, not anger.", '', '', ''],
  [3.8, 'ear', -1, '原因①：耳朵太灵\n狗能听到比人高得多的声音', 'Reason 1: Sensitive ears. Dogs hear much higher pitches than we do.', '', '', ''],
  [3.4, 'face', -1, '原因②：风直吹脸\n眼睛、耳朵、鼻子最敏感', 'Reason 2: Wind straight in the face. Eyes, ears and nose are the most sensitive spots.', '', '', ''],
  [3.6, 'heat', -1, '原因③：风太热\n狗的皮肤比人薄，更容易被烫到', "Reason 3: Too hot. A dog's skin is thinner than ours and burns more easily.", '', '', ''],
  [3.4, 'hold', -1, '原因④：被按住动不了\n想躲躲不开，只会更慌', 'Reason 4: Held down. No way to escape makes it even more scared.', '', '', ''],
  [3.6, 'wet', -1, '那干脆不吹了？不行！\n毛根一直湿着，容易闷出皮肤病', "Then skip the dryer? No! Damp fur at the roots can lead to skin problems.", '', '', ''],
  [3.6, 'step1', 0, '第1招：先用毛巾吸干\n吸得越干，吹的时间越短', 'Tip 1: Towel off first. The drier the fur, the shorter the blow-dry.', '被擦得好舒服', '半干', '温柔模式'],
  [3.8, 'step2', 0, '第2招：先让它认识吹风机\n关着闻一闻、给零食，再开最小档', "Tip 2: Introduce the dryer. Let it sniff it switched off, give a treat, then start on low.", '好奇闻闻', '半干', '温柔模式'],
  [3.6, 'step3', 1, '第3招：小风温风，先吹背和屁股\n最后吹头，脸用毛巾擦', 'Tip 3: Low and warm. Start at the back and rump, do the head last, towel the face.', '放松', '七分干', '温柔模式'],
  [3.8, 'step4', 1, '第4招：风口一直移动，边吹边夸\n它发抖、想躲，就先停一停', 'Tip 4: Keep the nozzle moving and praise it. If it trembles or tries to hide, take a break.', '好舒服', '蓬松香香', '温柔模式'],
  [3.6, 'end', -1, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['狗：你再吹一下试试', '炸毛了哈哈哈', '我家狗一模一样', '桌子底下实锤', '心疼狗狗', '原来是害怕', '开最大档过分了',
  '毛满屋飞', '吹风机：我做错了什么', '飞机耳！', '哈哈哈哈哈', 'awsl', '小风温风记住了', '狗：救命'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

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
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室兼浴室角 + 道具
const room = new THREE.Group(); scene.add(room);
const curtains = [], bubbles = [];
let table;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(7.5, 7.5);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a3c0'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const skirting = box(16, 0.22, 0.08, '#fff3f7', 0.02); skirting.position.set(0, 0.11, -3.36); room.add(skirting);
  const leftW = mesh(new THREE.PlaneGeometry(24, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 8.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(24, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 8.6); room.add(rightW);
  // 窗 + 马卡龙小城 + 会被风吹的窗帘
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.5, 3.3, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.5, 4.25], [2.7, 0.16, 1.5, 2.35], [0.16, 2.0, 0.2, 3.3], [0.16, 2.0, 2.8, 3.3], [0.1, 1.8, 1.5, 3.3]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [0.0, 3.0]) {
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.15); room.add(piv);
    const c = box(0.5, 2.3, 0.08, '#fff1a8', 0.04); c.position.y = -1.15; piv.add(c);
    curtains.push(piv);
  }
  // 浴缸 + 泡泡
  const tub = box(2.0, 0.85, 1.1, '#ffffff', 0.2); tub.position.set(-2.3, 0.5, -2.55); room.add(tub);
  for (const x of [-3.1, -1.5]) { const f = box(0.18, 0.12, 0.18, '#ffd45a', 0.05); f.position.set(x, 0.06, -2.55); room.add(f); }
  const water = mesh(new THREE.PlaneGeometry(1.7, 0.8), std('#8fd0f5', { roughness: 0.2 }), false, false); water.rotation.x = -Math.PI / 2; water.position.set(-2.3, 0.9, -2.55); room.add(water);
  const r = rng(21);
  for (let i = 0; i < 14; i++) { const b = mesh(new THREE.SphereGeometry(0.09 + r() * 0.1, 16, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 0.15 })); b.position.set(-3.1 + r() * 1.6, 0.95, -2.9 + r() * 0.7); b.userData.ph = r() * 10; room.add(b); bubbles.push(b); }
  const duck = new THREE.Group(); duck.position.set(-1.8, 0.98, -2.4); room.add(duck); bubbles.push(duck); duck.userData.ph = 3;
  { const b = box(0.26, 0.2, 0.32, '#ffd45a', 0.08); duck.add(b); const h = box(0.18, 0.18, 0.18, '#ffd45a', 0.07); h.position.set(0, 0.17, 0.1); duck.add(h);
    const bk = box(0.1, 0.05, 0.08, '#ff9a4d', 0.02); bk.position.set(0, 0.15, 0.22); duck.add(bk); }
  // 毛巾架 + 两条毛巾
  const bar = box(1.3, 0.06, 0.06, '#ffffff', 0.02); bar.position.set(-2.3, 2.3, -3.3); room.add(bar);
  for (const [x, c] of [[-2.65, '#ffd45a'], [-2.0, '#8fd0f5']]) { const tw = box(0.5, 0.8, 0.06, c, 0.04); tw.position.set(x, 1.92, -3.27); room.add(tw); }
  // 地毯 (浅蓝 + 奶油色边)
  const rugB = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.025, 48), std('#f1dcb4'), false, true); rugB.position.set(0.1, 0.0125, 0.5); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#bcd8ec'), false, true); rug.position.set(0.1, 0.02, 0.5); room.add(rug);
  // 小桌子 (狗会躲进去)
  table = new THREE.Group(); table.position.set(1.45, 0, -0.6); room.add(table);
  const tt = box(1.7, 0.14, 1.3, '#c9b3f0', 0.05); tt.position.y = 1.78; table.add(tt);
  for (const [x, z] of [[-0.72, -0.52], [0.72, -0.52], [-0.72, 0.52], [0.72, 0.52]]) { const l = box(0.12, 1.72, 0.12, '#a88ad8', 0.03); l.position.set(x, 0.86, z); table.add(l); }
  const vase = box(0.26, 0.34, 0.26, '#ec8a74', 0.06); vase.position.set(-0.4, 2.02, 0); table.add(vase);
  for (let i = 0; i < 3; i++) { const fl = box(0.14, 0.14, 0.14, ['#ff7aa8', '#ffd45a', '#ffffff'][i], 0.05); fl.position.set(-0.48 + i * 0.08, 2.3 + (i % 2) * 0.08, 0); table.add(fl); }
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 毛巾 (温柔段) + 零食骨头
const towel = new THREE.Group(); scene.add(towel);   // 搭在狗背上的毛巾: 顶面 + 两边垂下 + 白条纹
{ const top = box(0.95, 0.07, 0.8, '#ffd45a', 0.03); towel.add(top);
  for (const sx of [-1, 1]) { const f = box(0.07, 0.34, 0.8, '#ffd45a', 0.03); f.position.set(sx * 0.49, -0.15, 0); f.rotation.z = sx * 0.12; towel.add(f); }
  for (const z of [-0.3, 0.3]) { const st = box(0.97, 0.075, 0.08, '#ffffff', 0.02); st.position.z = z; towel.add(st); }
  const tag = box(0.14, 0.02, 0.14, '#ff8fb6', 0.01); tag.position.set(0.3, 0.045, 0.2); towel.add(tag); }
const treat = new THREE.Group(); { const b = box(0.24, 0.07, 0.07, '#f6e2c2', 0.03); treat.add(b); for (const x of [-0.13, 0.13]) for (const y of [-0.04, 0.04]) { const c = box(0.08, 0.08, 0.08, '#f6e2c2', 0.035); c.position.set(x, y, 0); treat.add(c); } }

const dog = makeDog(); scene.add(dog.root);
const girl = makeTwinGirl(); scene.add(girl.root);
const dryer = makeDryer(); girl.hands[1].add(dryer.root); dryer.root.rotation.x = Math.PI / 2;
const dryer2 = makeDryer(); scene.add(dryer2.root);
girl.hands[0].add(treat); treat.position.set(0, -0.05, 0.12); treat.rotation.x = Math.PI / 2;

// 水滴 / 飞毛
const drops = [];
{ const r = rng(4), geo = new THREE.SphereGeometry(0.045, 10, 8), mat = new THREE.MeshStandardMaterial({ color: '#9fd8ff', roughness: 0.1, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(geo, mat); m.userData = { a: r() * Math.PI * 2, up: 0.8 + r() * 2.2, sp: 1.6 + r() * 2.2, ph: r(), s: 0.6 + r() * 0.9 }; scene.add(m); drops.push(m); } }
const furBits = [];
{ const r = rng(8), geo = rbox(0.09, 0.09, 0.09, 0.03), mats = [std(DOG.fur), std(DOG.furLt)];
  for (let i = 0; i < 40; i++) { const m = mesh(geo, mats[i % 2]); m.userData = { y: 0.4 + r() * 1.8, z: -1.2 + r() * 2.4, ph: r(), sp: 0.7 + r() * 0.8, w: r() * 10 }; scene.add(m); furBits.push(m); } }

const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const foam = makeSparkles(40, [6, 5, 4], '#bfe6ff', 1.3, 13, 0.25); foam.position.set(-1.5, 0.5, -1.5); scene.add(foam);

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
function arrow(x0, y0, x1, y1, col, age) {   // 标注箭头: 从标签指向身体部位
  if (age < 0) return;
  const k = smooth(age / 0.3); x1 = lerp(x0, x1, k); y1 = lerp(y0, y1, k);
  ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 26 * Math.cos(a - 0.5), y1 - 26 * Math.sin(a - 0.5));
  ctx.moveTo(x1, y1); ctx.lineTo(x1 - 26 * Math.cos(a + 0.5), y1 - 26 * Math.sin(a + 0.5)); ctx.stroke();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function soundLines(x, y, gt, n, col) {   // 吹风机的“嗡嗡”声波
  ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const r = 40 + i * 28 + ((gt * 120) % 28); ctx.globalAlpha = 0.85 - i * 0.18; ctx.beginPath(); ctx.arc(x, y, r, -0.6, 0.6); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

function drawHUD(sc, lt) {
  const [, name, lvl, , , state, fur, tag] = sc;
  if (lvl < 0) return;
  const x = 34, y = 560;
  txt('吹风档位', x, y, 46, '#fff', INK, 8, 'left');
  txt('B L O W   D R Y E R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(lvl), x, y + 112, ns, lvl >= 5 ? '#ff5c7a' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(lvl)).width;
  txt('档', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  for (let i = 0; i < 5; i++) {   // 5 格风力条
    const on = i < lvl, cy = y + 196, cx = x + i * 46;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(cx - 3, cy - 3, 42, 30, 8); ctx.fill();
    if (on) { ctx.fillStyle = ['#7dd98f', '#b9e26b', '#ffd45a', '#ff9a4d', '#ff4d6d'][i]; ctx.beginPath(); ctx.roundRect(cx, cy, 36, 24, 6); ctx.fill(); }
  }
  [`狗狗状态: ${state}`, `毛发: ${fur}`].forEach((l, i) => txt(l, x, y + 262 + i * 42, 32, '#fff', INK, 7, 'left'));
  const good = name === 'gentle';
  ctx.fillStyle = good ? MINT : name === 'bath' ? SKY : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 342, 220, 48, 24); ctx.fill();
  txt(tag, x + 110, y + 367, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1475 - (lines.length - 1) * 44;   // 字幕: 稍大一点、往上一点
  let fs = 74; ctx.font = `${fs}px ${FONT}`;
  while (fs > 44 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1020) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 92, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 15); });
  let ew = 31; ctx.font = `${ew}px ${FONT}`; while (ew > 22 && ctx.measureText(en).width > 1030) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 92 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.lv5], end = STARTS[IDX.why];
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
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
const DS = 0.72;   // 狗和主人同框时的大小
let shakeAmt = 0;

function spray(center, lt, amt, gt) {   // 甩水: 水滴从身上往四周飞
  drops.forEach((m, i) => {
    const u = m.userData, period = 0.55, tau = ((gt * 1.0 + u.ph * period) % period);
    m.visible = amt > 0.05 && u.s < 0.6 + amt;
    if (!m.visible) return;
    const v = u.sp;
    m.position.set(center.x + Math.cos(u.a) * v * tau, center.y + u.up * tau - 4.9 * tau * tau, center.z + Math.sin(u.a) * v * tau);
    m.scale.setScalar(u.s);
  });
}

function drip(center, gt) {   // 身上往下滴水
  drops.forEach((m, i) => {
    if (i >= 24) return;
    const u = m.userData, period = 0.7, tau = (gt + u.ph * period) % period;
    m.visible = true;
    m.position.set(center.x + Math.cos(u.a) * 0.35 * u.s, center.y - 2.2 * tau * tau * 4, center.z + Math.sin(u.a) * 0.45 * u.s);
    m.scale.setScalar(0.7 * u.s);
    if (m.position.y < 0.03) m.visible = false;
  });
}

// 沿原镜头方向, 求让所有包围盒投影都落进安全区的目标点和距离
function fitCam(boxes, camPos, camTgt, y0, y1, x0 = 60, x1 = 1020) {
  const pts = [];
  for (const [cx, cz, w, h, d] of boxes) for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) pts.push(new THREE.Vector3(cx + sx * w / 2, sy * h, cz + sz * d / 2));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt)).normalize();
  const tgt = new THREE.Vector3(); pts.forEach(p => tgt.add(p)); tgt.multiplyScalar(1 / pts.length);
  let dist = 10; camera.updateProjectionMatrix();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Vector3();
  for (let it = 0; it < 8; it++) {
    camera.position.copy(tgt).addScaledVector(dir, dist); camera.lookAt(tgt); camera.updateMatrixWorld();
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    for (const p of pts) { q.copy(p).project(camera); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); }
    const s = Math.max((mxx - mnx) / (x1 - x0), (mxy - mny) / (y1 - y0));
    const wpp = 2 * dist * Math.tan(camera.fov * Math.PI / 360) / H;
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
    tgt.addScaledVector(right, ((mnx + mxx) / 2 - (x0 + x1) / 2) * wpp).addScaledVector(up, -((mny + mxy) / 2 - (y0 + y1) / 2) * wpp);
    dist *= 0.5 + 0.5 * s;
  }
  dist *= 1.07;   // 给慢推和手持晃动留余量
  return { camPos: tgt.clone().addScaledVector(dir, dist).toArray(), camTgt: tgt.toArray() };
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false;
  hearts.forEach(h => h.visible = false); drops.forEach(d => d.visible = false); furBits.forEach(f => f.visible = false);
  towel.visible = false; treat.visible = false; dryer.root.visible = true; dryer2.root.visible = false; foam.visible = true;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(DS);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  camera.fov = 30; hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  bubbles.forEach((b, i) => { b.position.y = 0.95 + 0.03 * Math.sin(gt * 2 + b.userData.ph); });
  shakeAmt = 0;
  let wind = 0;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  // 常用站位: 主人在左拿吹风机, 狗在右边地毯上
  const GIRL = () => { girl.root.position.set(-1.3, 0, 0.2); girl.root.rotation.y = 0.75; };
  const DOGP = () => { dog.root.position.set(0.55, 0, 0.75); dog.root.rotation.y = -0.45; };
  const aimArm = (lvl, extra = 0) => [-1.05 - 0.03 * Math.sin(gt * 2) + extra, 0.12 + (lvl ? 0.006 * lvl * Math.sin(gt * 40) : 0)];
  const STAGE = (c, a, b) => { room.visible = false; foam.visible = false; stage.visible = true; stage.material.color.set(c); setSky(a, b); };
  const aimDryer2 = (lvl, pos, tgt, warm = false) => { dryer2.update(gt, lvl, 2.2, warm); dryer2.root.position.set(...pos); dryer2.root.lookAt(tgt[0], tgt[1] - 0.46, tgt[2]); wind = lvl; };
  // 自动取景: 把主人和狗 (的包围盒) 整个放进安全区 (字幕上方, 顶部文字下方)
  let fit = null;
  const GB = (x, z, kneel = false) => [x, z, 1.6, kneel ? 2.75 : 3.3, 1.1];
  const DB = (x, z, sc = DS, p = 0) => [x, z, (1.9 + 0.6 * p) * sc, (2.35 + 0.4 * p) * sc, (1.9 + 0.6 * p) * sc];
  const HOLDER = (lvl, warm = false) => {   // 原因段: 主人站左边拿着吹风机
    girl.root.position.set(-1.15, 0, 0.3); girl.root.rotation.y = 0.85;
    girl.update(gt, { armR: aimArm(lvl), headYaw: 0.3, worried: lvl >= 3 });
    dryer.update(gt, lvl, 2.0, warm); wind = lvl;
  };
  const GENTLE = () => {
    girl.root.position.set(-1.35, 0, -0.35); girl.root.rotation.y = 0.75;
    dog.root.position.set(0.2, 0, 0.75); dog.root.rotation.y = 0.35;
    camPos = [-0.2, 2.2, 11.2]; camTgt = [-0.7, 1.35, 0.3]; fit = { boxes: [GB(-1.35, -0.35), DB(0.2, 0.75, DS, 0.4)] };
  };
  switch (name) {
    case 'title': {
      GIRL(); girl.root.position.x = -1.0; girl.root.rotation.y = 0.4;
      girl.update(gt, { armL: [0, -2.5 + 0.35 * Math.sin(lt * 8)], armR: [-0.4, 0.15], smile: true });
      dryer.update(gt, 0);
      dog.root.position.set(0.6, 0, 0.8); dog.root.rotation.y = -0.4;
      dog.update(gt, { hop: 1, wet: 1, eyes: 'happy', mouth: 'tongue', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      camPos = [0, 2.6, 15.5]; camTgt = [0, 1.75, 0];
      break;
    }
    case 'bath': {    // 从天而降 → 甩水 → 主人被溅一身
      GIRL(); girl.root.position.x = -1.5;
      const sh = smooth((lt - 0.9) / 0.15) * (1 - smooth((lt - 2.3) / 0.2));
      const wet = 1 - 0.35 * smooth((lt - 1.2) / 1.0);
      girl.update(gt, { armL: sh > 0.1 ? [-2.3, -0.4] : undefined, armR: [-0.3, 0.12], shock: sh > 0.1, headYaw: sh > 0.1 ? -0.4 : 0.2 });
      dryer.update(gt, 0);
      DOGP();
      dog.update(gt, { dropY: drop(lt), wet, shake: sh, eyes: sh > 0.1 ? 'squint' : 'happy', mouth: sh > 0.1 ? 'closed' : 'tongue', flap: sh * 0.8, tail: 'low' });
      const c = new THREE.Vector3(); dog.inner.localToWorld(c.set(0, 0.8, -0.3));
      spray(c, lt, sh, gt);
      camPos = [0.1, 2.0, 9.8]; camTgt = [-0.1, 1.1, 0.5]; fit = { boxes: [GB(-1.5, 0.2), DB(0.55, 0.75)] };
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop('抖抖抖！', x + 60, y - 40, 84, SKY, lt - 1.0); });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('啊！', x, y - 30, 64, PINK, lt - 1.3); });
      L(() => pill('甩一甩 ≈ 甩掉七成的水', 540, 1225, 42, SKY, '#fff', lt - 2.2));
      break;
    }
    case 'lv1': {     // 开机 → 歪头
      GIRL(); girl.update(gt, { armR: aimArm(1, 0.4 * (1 - smooth(lt / 0.5))), headYaw: 0.3 });
      dryer.update(gt, lt > 0.4 ? 1 : 0); wind = lt > 0.4 ? 1 : 0;
      DOGP();
      const tilt = 0.4 * smooth((lt - 0.9) / 0.3);
      dog.update(gt, { dropY: drop(lt), wet: 0.6, puff: 0.12 * smooth((lt - 0.6) / 2), eyes: 'normal', look: -0.8, tilt, flap: 0.25, yaw: -0.25, mouth: 'closed', tail: 'low' });
      camPos = [-0.3, 2.2, 11.5]; camTgt = [-0.35, 1.3, 0.4]; fit = { boxes: [GB(-1.3, 0.2), DB(0.55, 0.75)] };
      L(() => { const [x, y] = proj(dryer.root, [0, 0.46, 0.4]); if (lt > 0.4) { soundLines(x + 30, y, gt, 3, '#ffffff'); pop('嗡——', x + 40, y - 110, 64, LAV, lt - 0.45); } });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop('？', x + 40, y - 30, 120, ORANGE, lt - 1.1); });
      break;
    }
    case 'lv2': {     // 三个紧张信号, 依次标出来
      GIRL(); girl.update(gt, { armR: aimArm(2), headYaw: 0.3 });
      dryer.update(gt, 2); wind = 2;
      DOGP();
      const away = smooth((lt - 0.3) / 0.3) * (1 - smooth((lt - 2.6) / 0.3) * 0.4);
      const lick = lt > 1.0 && lt < 1.5 ? (lt - 1.0) / 0.5 : 0;
      const yawn = lt > 1.75 && lt < 2.5;
      dog.update(gt, { wet: 0.45, puff: 0.3, eyes: yawn ? 'squint' : 'normal', brows: 'worried', look: 0.8, yaw: 0.75 * away, pitch: yawn ? -0.25 : 0,
        mouth: yawn ? 'open' : 'closed', lick, flap: 0.5, tail: 'low' });
      camPos = [0.6, 1.8, 7.2]; camTgt = [0.3, 1.0, 0.6]; fit = { boxes: [GB(-1.3, 0.2), DB(0.55, 0.75)] };
      L(() => { const [x, y] = proj(dog.headPivot, [0.6, 1.0, 0]); pill('① 扭头', x + 170, y - 60, 44, PINK, '#fff', lt - 0.4); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.0, 0.9]); pill('② 舔嘴', x + 200, y + 40, 44, PINK, '#fff', lt - 1.0); arrow(x + 120, y + 40, x + 25, y + 5, PINK, lt - 1.0); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.0, 0.9]); pill('③ 打哈欠', x - 170, y + 150, 44, PINK, '#fff', lt - 1.8); });
      L(() => pill('这些都是“我有点紧张”的信号', 540, 1225, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 2.3));
      break;
    }
    case 'lv3': {     // 炸毛 + 冲风乱咬
      GIRL(); girl.update(gt, { armR: aimArm(3), headYaw: 0.3, worried: true });
      dryer.update(gt, 3); wind = 3;
      DOGP();
      const snap = Math.max(0, Math.sin(lt * 9)) ** 2;
      dog.update(gt, { dropY: drop(lt) * 0.6, wet: 0.25, puff: lerp(0.3, 0.78, smooth(lt / 1.2)), eyes: 'squint', brows: 'angry', yaw: -0.3 - 0.25 * snap, pitch: -0.1 * snap,
        mouth: lt > 0.7 ? 'bark' : 'closed', flap: 0.8, hop: lt > 0.7 ? 0.4 : 0, tail: 'low' });
      camPos = [0.3, 1.9, 9.6]; camTgt = [0.0, 1.1, 0.5]; fit = { boxes: [GB(-1.3, 0.2), DB(0.55, 0.75, DS, 0.8)] };
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop('炸毛！', x + 80, y - 60, 84, ORANGE, lt - 0.5); });
      L(() => { const [x, y] = proj(dog.headPivot, [-0.6, 0.4, 1]); pop('嗷呜！', x - 40, y + 60, 64, PINK, lt - 1.0); });
      L(() => pill('看起来像在生气？', 540, 1225, 46, PINK, '#fff', lt - 1.7));
      break;
    }
    case 'lv4': {     // 疯跑: 狗绕着整个房间狂奔 (还从桌子底下钻过去), 主人在后面追着吹; 镜头跟拍
      const om = 2.0, th = 0.6 + lt * om;
      const ell = (a, b, ang) => [a * Math.sin(ang), 0.85 + b * Math.cos(ang)];
      const [px, pz] = ell(2.3, 0.7, th);
      dog.root.position.set(px, 0, pz);
      dog.root.rotation.y = Math.atan2(2.3 * Math.cos(th), -0.7 * Math.sin(th));
      dog.update(gt, { wet: 0.1, puff: 0.88, eyes: 'normal', look: 0.5, run: 1, mouth: 'tongue', flap: 1, tail: 'wag', yaw: 0.25 });
      // 主人: 在内圈追, 落后狗一截, 身体一直朝着狗
      const [gx, gz] = ell(2.1, 0.55, th - 0.85);
      girl.root.position.set(gx, 0, gz); girl.root.rotation.y = Math.atan2(px - gx, pz - gz);
      girl.update(gt, { armR: aimArm(4, 0.1), shock: lt < 1.2, worried: lt >= 1.2, run: 1, headYaw: 0, blow: 0.4 });
      dryer.update(gt, 4); wind = 4;
      furBits.forEach((m, i) => {   // 狗身后一路掉毛
        const u = m.userData; if (i > 20) return;
        const back = ((gt * 1.5 + u.ph) % 1), [fx, fz] = ell(2.3, 0.7, th - back * 0.9);
        m.visible = true; m.position.set(fx + 0.3 * Math.sin(u.w), 0.3 + back * 1.2 + 0.2 * Math.sin(gt * 4 + u.w), fz + 0.3 * Math.cos(u.w)); m.rotation.set(gt * 4 + u.w, gt * 3, 0);
      });
      camPos = [0.0, 4.8, 10.5]; camTgt = [0, 1.0, 0.6]; camera.fov = 34;
      const mx = (gx + px) / 2 * 0.35, mz = 0.85;   // 跟拍, 但画面不小于一块固定区域
      fit = { boxes: [GB(gx, gz), DB(px, pz, DS, 0.9), [mx, mz, 5.2, 0.1, 1.6]] };
      L(() => {   // 速度线
        const [x, y] = proj(dog.inner, [0, 0.7, -0.6]);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        const [x2, y2] = proj(dog.inner, [0, 0.7, -2.2]);
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6, y + i * 30); ctx.lineTo(lerp(x, x2, 0.9) + i * 6, lerp(y, y2, 0.9) + i * 30); ctx.stroke(); }
      });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop('咻——', x, y - 30, 76, SKY, lt - 0.3); });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('别跑！', x, y - 30, 64, PINK, lt - 0.9); });
      L(() => pill('疯跑 = 把紧张和精力甩出去', 540, 1225, 42, 'rgba(66,38,63,0.85)', '#fff', lt - 1.8));
      break;
    }
    case 'lv5': {     // 最大档: 躲进桌子底下发抖; 主人自己的马尾都被反吹起来
      GIRL(); girl.root.position.set(-1.4, 0, 0.5); girl.root.rotation.y = 0.95;
      girl.update(gt, { armR: aimArm(5, -0.05), shock: true, blow: 1, headYaw: 0.2 });
      dryer.update(gt, 5, 3.6); wind = 5; shakeAmt = 0.03;
      const into = smooth(lt / 0.5);
      dog.root.position.set(lerp(0.6, 1.45, into), 0, lerp(0.9, -0.45, into)); dog.root.rotation.y = lerp(-0.6, -0.35, into);
      dog.update(gt, { wet: 0, puff: 1, eyes: 'wide', brows: 'worried', look: -0.6, ears: 1, tail: 'tuck', tremble: 1, mouth: 'closed', run: 1 - into, pitch: 0.12, flap: 0.3 });
      furBits.forEach(m => {   // 毛满屋飞
        const u = m.userData, f = (gt * u.sp * 0.7 + u.ph) % 1;
        m.visible = true; m.position.set(lerp(-0.6, 4.0, f), u.y + 0.4 * Math.sin(gt * 3 + u.w) + f * 0.6, u.z + 0.2 * Math.sin(gt * 2 + u.w));
        m.rotation.set(gt * 4 + u.w, gt * 3, 0);
      });
      camPos = [0.3, 2.1, 11.8]; camTgt = [0.15, 1.35, 0]; camera.fov = 36; fit = { boxes: [GB(-1.4, 0.5), [1.45, -0.6, 1.8, 2.5, 1.4], DB(0.6, 0.9, DS, 1)] };
      L(() => { const [x, y] = proj(dog.headPivot, [0.62, 0.7, 0.2]); pill('飞机耳', x + 150, y - 120, 40, PINK, '#fff', lt - 0.8); arrow(x + 110, y - 90, x + 12, y - 8, PINK, lt - 0.8); });
      L(() => { const [x, y] = proj(dog.tail, [0, 0.2, 0]); pill('夹尾巴', x + 170, y + 120, 40, PINK, '#fff', lt - 1.3); arrow(x + 120, y + 90, x + 15, y + 10, PINK, lt - 1.3); });
      L(() => { const [x, y] = proj(dog.inner, [0, 0.2, 0.2]); pill('发抖', x - 210, y + 120, 40, PINK, '#fff', lt - 1.8); });
      L(() => pop('最大档！', 640, 560, 110, '#ff3d6e', lt - 0.1));
      break;
    }
    case 'why': {
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      dog.root.scale.setScalar(0.95); dog.root.rotation.y = 0.35 * Math.sin(lt * 0.7);
      dog.update(gt, { dropY: drop(lt), puff: 0.6, eyes: 'normal', brows: 'worried', ears: 0.6, tail: 'low', tremble: 0.4,
        yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.12 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), mouth: 'closed' });
      L(() => pill('不是生气，是害怕', 540, 300, 64, PINK, '#fff', lt - 0.1));
      L(() => pop('为什么会怕？', 540, 470, 72, LAV, lt - 1.2));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 2.05, 0];
      break;
    }
    case 'ear': {     // 听力范围对比 + 声波
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      HOLDER(lt > 0.3 ? 2 : 0);
      dog.root.position.set(0.5, 0, 0.75); dog.root.rotation.y = -0.4;
      const flinch = Math.max(0, Math.sin(lt * 7)) ** 6;
      dog.update(gt, { dropY: drop(lt), puff: 0.4, eyes: flinch > 0.5 ? 'squint' : 'normal', brows: 'worried', look: -0.8, ears: 0.3 * flinch, flap: 0.6 * flinch, tilt: 0.25, mouth: 'closed', tail: 'low' });
      L(() => { if (lt < 0.3) return; const [x, y] = proj(dryer.root, [0, 0.46, 0.45]); soundLines(x + 20, y, gt, 4, '#ffffff'); });
      L(() => {   // 两条长度对比条
        const k1 = smooth((lt - 0.5) / 0.5), k2 = smooth((lt - 1.1) / 0.9);
        for (const [lab, val, k, y, col, len] of [['人', '约2万赫兹', k1, 290, '#8a7aa8', 380], ['狗', '约4.5万赫兹', k2, 390, PINK, 820]]) {
          if (lt < (y < 300 ? 0.5 : 1.1)) continue;
          txt(lab, 90, y, 52, '#fff', INK, 10);
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.roundRect(140, y - 26, 860, 52, 26); ctx.fill();
          ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(140, y - 26, Math.max(52, len * k), 52, 26); ctx.fill();
          txt(val, 140 + Math.max(52, len * k) - 20, y + 2, 34, '#fff', null, 0, 'right');
        }
      });
      L(() => pill('嗡嗡声在它耳朵里，可能更吵', 540, 560, 42, 'rgba(66,38,63,0.85)', '#fff', lt - 2.2));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 2.05, 0]; fit = { boxes: [GB(-1.15, 0.3), DB(0.5, 0.75)], y0: 640 };
      break;
    }
    case 'face': {    // 对着脸吹 = ✕
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      HOLDER(3);
      dog.root.position.set(0.5, 0, 0.75); dog.root.rotation.y = -0.55;
      dog.update(gt, { dropY: drop(lt), puff: 0.55, eyes: 'squint', brows: 'worried', yaw: 0.5 * smooth((lt - 0.8) / 0.3), flap: 0.9, ears: 0.3, mouth: 'closed', tail: 'low' });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.45, 0.6]); if (lt > 0.5) { ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(x, y, 150 + 10 * Math.sin(gt * 8), 0, 7); ctx.stroke(); } });
      L(() => pill('✕ 别对着脸吹', 540, 330, 56, '#ff3d6e', '#fff', lt - 1.2));
      L(() => pill('脸部用毛巾擦干就好', 540, 450, 42, '#ffffff', INK, lt - 1.9));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 2.05, 0]; fit = { boxes: [GB(-1.15, 0.3), DB(0.5, 0.75)], y0: 540 };
      break;
    }
    case 'heat': {    // 温度计往上涨
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      HOLDER(3, true);
      dog.root.position.set(0.5, 0, 0.75); dog.root.rotation.y = 0.5;
      dog.update(gt, { dropY: drop(lt), puff: 0.4, eyes: 'squint', brows: 'worried', mouth: 'tongue', yaw: 0.3, tail: 'low', tremble: 0.3 });
      L(() => {
        const k = smooth((lt - 0.4) / 1.4), y = 300, xa = 190, xb = 960;   // 横放的温度计
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(xa - 30, y - 30, xb - xa + 60, 60, 30); ctx.fill();
        ctx.beginPath(); ctx.arc(xa - 40, y, 56, 0, 7); ctx.fill();
        const col = k > 0.6 ? '#ff3d4e' : '#ff9a4d';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(xa - 40, y, 42, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.roundRect(xa - 40, y - 16, (xb - xa + 40) * k + 20, 32, 16); ctx.fill();
        if (k > 0.85) pop('烫！', xb - 60, y - 70, 70, '#ff3d4e', lt - 1.7);
      });
      L(() => pill('手放风口试温度', 540, 430, 44, '#ffffff', INK, lt - 1.9));
      L(() => pill('离皮肤 20～30 厘米', 540, 540, 44, ORANGE, '#fff', lt - 2.4));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 2.05, 0]; fit = { boxes: [GB(-1.15, 0.3), DB(0.5, 0.75)], y0: 640 };
      break;
    }
    case 'hold': {    // 被抱住按着, 腿在空中乱蹬
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      girl.root.position.set(-0.1, 0, -0.75); girl.root.rotation.y = 0.15; dryer.root.visible = false;
      girl.update(gt, { armL: [-1.15, 0.25], armR: [-1.15, -0.25], worried: true, headPitch: 0.25 });
      dog.root.scale.setScalar(0.8); dog.root.position.set(0.05, 0, 0.35); dog.root.rotation.y = 0.2 * Math.sin(lt * 9);
      dog.update(gt, { dropY: drop(lt), puff: 0.5, eyes: 'wide', brows: 'worried', ears: 0.9, run: 1, tremble: 1, tail: 'tuck', yaw: 0.5 * Math.sin(lt * 6), mouth: 'closed' });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.4, 0]); pop('放开我！', x + 230, y + 40, 66, PINK, lt - 0.6); });
      L(() => pill('别硬按，给它留条退路', 540, 330, 50, MINT, '#fff', lt - 1.8));
      camPos = [0, 2.2, 11]; camTgt = [0, 2.2, 0]; fit = { boxes: [GB(-0.1, -0.75), DB(0.05, 0.35, 0.8)], y0: 420 };
      break;
    }
    case 'wet': {     // 湿哒哒的狗 + 往下滴水
      STAGE('#c7b2f0', '#a98ae0', '#d8c6f6');
      dog.root.scale.setScalar(0.95); dog.root.rotation.y = 0.3 * Math.sin(lt * 0.8);
      dog.update(gt, { dropY: drop(lt), wet: 1, eyes: 'normal', brows: 'worried', mouth: 'closed', tail: 'low', look: 0.5 * Math.sin(lt * 1.4) });
      const c = new THREE.Vector3(); dog.inner.localToWorld(c.set(0, 0.35, -0.4)); drip(c, gt);
      L(() => pop('不吹干？', 540, 300, 76, LAV, lt - 0.1));
      L(() => pill('潮湿 → 湿疹、真菌感染', 540, 430, 46, '#ff3d6e', '#fff', lt - 1.0));
      L(() => pill('长毛、双层毛的狗尤其要吹透', 540, 540, 40, '#ffffff', INK, lt - 1.8));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 2.05, 0];
      break;
    }
    case 'step1': {   // 毛巾: 主人跪在狗旁边, 两只手按着毛巾来回擦
      dryer.root.visible = false;
      dog.root.position.set(0.15, 0, 0.35); dog.root.rotation.y = 1.35;
      dog.update(gt, { dropY: drop(lt), wet: lerp(0.9, 0.45, smooth((lt - 0.6) / 2.6)), puff: 0.05, eyes: lt > 0.8 ? 'happy' : 'normal', mouth: lt > 0.8 ? 'tongue' : 'closed', tail: 'wag', tilt: lt > 0.8 ? 0.08 * Math.sin(lt * 8) : 0, yaw: -0.85 });
      const rub = lt > 0.6 ? Math.sin(lt * 8) : 0, k = smooth((lt - 0.2) / 0.4);
      girl.root.position.set(-0.25, 0, -0.62); girl.root.rotation.y = 0.05;
      girl.update(gt, { kneel: 1, armL: [lerp(0, -1.2, k) + 0.1 * rub, lerp(-0.1, 0.42, k) + 0.12 * rub], armR: [lerp(0, -1.2, k) - 0.1 * rub, lerp(0.1, -0.42, k) + 0.12 * rub],
        smile: true, headPitch: 0.3, headYaw: 0.15 });
      // 毛巾跟着两只手走, 但贴在狗背上
      towel.visible = lt > 0.45;
      const back_ = new THREE.Vector3(0, 0.72 + 0.36 + 0.035, -0.4); dog.inner.localToWorld(back_);
      const hm = new THREE.Vector3(), h2 = new THREE.Vector3();
      girl.root.updateMatrixWorld(true); girl.hands[0].getWorldPosition(hm); girl.hands[1].getWorldPosition(h2); hm.add(h2).multiplyScalar(0.5);
      const ty = back_.y + (1 - smooth((lt - 0.45) / 0.3)) * 1.5;   // 毛巾从上面落下来盖住
      towel.position.set(lerp(back_.x, hm.x, 0.6), Math.max(ty, hm.y - 0.12), lerp(back_.z, hm.z, 0.6));
      towel.scale.setScalar(0.95); towel.rotation.set(0.05 * rub, 1.35 + 0.12 * rub, 0.06 * rub);
      const c = new THREE.Vector3(); dog.inner.localToWorld(c.set(0, 0.35, -0.4)); if (lt < 2.0) drip(c, gt);
      L(() => pop('擦擦擦～', 760, 640, 70, ORANGE, lt - 0.7));
      L(() => { const [x, y] = proj(towel, [0, 0.1, 0]); pill('毛巾吸水', x - 170, y + 190, 40, SKY, '#fff', lt - 1.3); });
      camPos = [-0.15, 3.0, 8.8]; camTgt = [-0.4, 0.95, 0.0]; fit = { boxes: [GB(-0.25, -0.62, true), DB(0.15, 0.35)] };
      break;
    }
    case 'step2': {   // 先闻闻吹风机, 再给零食, 最后开最小档
      girl.root.position.set(-1.25, 0, 0.05); girl.root.rotation.y = 0.9;
      const on = lt > 2.6;
      girl.update(gt, { armR: [-0.45, 0.12], armL: [lt > 1.6 ? -1.0 : 0, lt > 1.6 ? -0.25 : -0.12], smile: true, headPitch: 0.2, headYaw: 0.1 });
      dryer.update(gt, on ? 1 : 0, 1.0, true); wind = on ? 1 : 0;
      treat.visible = lt > 1.6;
      const w = smooth(lt / 1.5);
      dog.root.position.set(lerp(1.4, 0.2, w), 0, lerp(1.0, 0.8, w)); dog.root.rotation.y = -0.75;
      const sniff = lt > 1.0 && lt < 1.8;
      dog.update(gt, { wet: 0.3, puff: 0.1, walk: w < 1 ? 1 : 0, eyes: lt > 1.9 ? 'happy' : 'normal', look: -0.6, pitch: sniff ? 0.35 + 0.05 * Math.sin(gt * 20) : lt > 1.9 ? 0.05 : 0,
        yaw: lt > 1.9 ? -0.3 : 0, mouth: lt > 1.9 ? 'tongue' : 'closed', tail: lt > 1.9 ? 'wag' : 'low', tilt: lt < 1.0 ? 0.3 : 0 });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.4, 0]); pop('闻闻…', x + 60, y - 40, 60, SKY, lt - 1.0); });
      L(() => { const [x, y] = proj(girl.hands[0], [0, 0, 0]); pill('零食 +1', Math.max(x + 60, 620), y - 90, 40, MINT, '#fff', lt - 1.7); });
      L(() => pill('最小档 · 离远一点', 540, 1225, 42, 'rgba(66,38,63,0.85)', '#fff', lt - 2.7));
      camPos = [-0.3, 2.1, 10.5]; camTgt = [-0.45, 1.25, 0.4]; fit = { boxes: [GB(-1.25, 0.05), [0.8, 0.9, 2.6, 1.7, 1.6]] };
      break;
    }
    case 'step3': {   // 温风从背上开始
      GENTLE();
      girl.update(gt, { armR: [-0.72 - 0.06 * Math.sin(gt * 2.2), 0.1], smile: true, headYaw: 0.15 });
      dryer.update(gt, 1, 1.6, true); wind = 1;
      dog.update(gt, { dropY: drop(lt) * 0.5, wet: 0.2, puff: lerp(0.12, 0.3, smooth(lt / 3)), eyes: 'happy', mouth: 'tongue', tail: 'wag', yaw: -0.1, tilt: 0.1 * Math.sin(lt * 2), flap: 0.1 });
      hemi.color.set('#ffe6d6');
      L(() => { const [x, y] = proj(dog.inner, [0, 1.0, -0.6]); pill('背 ✓', x - 40, y - 50, 40, MINT, '#fff', lt - 0.6); });
      L(() => { const [x, y] = proj(dog.inner, [0, 0.8, -1.1]); pill('屁股 ✓', x - 150, y + 40, 40, MINT, '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.3, 0.3]); pill('头：最后', x + 90, y - 30, 40, '#ffffff', INK, lt - 1.9); });
      break;
    }
    case 'step4': {   // 风口来回移动 + 零食 + 爱心
      GENTLE();
      const sw = Math.sin(lt * 2.6);
      girl.update(gt, { armR: [-0.72 + 0.1 * sw, 0.1 + 0.22 * sw], armL: [-1.1, -0.25], smile: true, headYaw: 0.15 });
      treat.visible = true;
      dryer.update(gt, 1, 1.6, true); wind = 1;
      dog.update(gt, { wet: 0, puff: lerp(0.3, 0.42, smooth(lt / 2.5)), eyes: 'happy', mouth: 'tongue', tail: 'wag', yaw: lt > 1.2 ? -0.7 : -0.1, pitch: lt > 1.2 ? 0.1 : 0, tilt: 0.1 * Math.sin(lt * 2), flap: 0.12 });
      hemi.color.set('#ffe6d6');
      hearts.forEach((h, i) => { if (lt < 0.8) return; h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(0.0 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 0.9 + u * 3.0, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      L(() => pop('好乖好乖～', 760, 640, 66, PINK, lt - 0.6));
      L(() => pill('发抖、夹尾巴 → 先停下来歇歇', 540, 1225, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 2.0));
      break;
    }
    case 'end': {
      room.visible = false; foam.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      girl.root.position.set(-0.75, 0, -0.1); girl.root.rotation.y = 0.3; dryer.root.visible = false;
      girl.update(gt, { armL: [0, -2.5 + 0.3 * Math.sin(lt * 7)], armR: [-0.6, 0.2], smile: true });
      dog.root.position.set(0.75, 0, 0.5); dog.root.rotation.y = -0.3; dog.root.scale.setScalar(0.62);
      dog.update(gt, { hop: 0.6, puff: 0.4, eyes: 'happy', mouth: 'tongue', tail: 'wag', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.3 + u * 4.0, 0.4 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.1, 12.5]; camTgt = [0, 1.75, 0]; fit = { boxes: [GB(-0.75, -0.1), DB(0.75, 0.5, 0.62)], y0: 520, y1: 1500 };
      break;
    }
  }
  if (fit) { const r = fitCam(fit.boxes, camPos, camTgt, fit.y0 ?? 250, fit.y1 ?? 1360); camPos = r.camPos; camTgt = r.camTgt; }
  // 环境被风吹: 窗帘 / 泡泡抖
  curtains.forEach((c, i) => { c.rotation.x = -0.05 - wind * 0.05 * (1 + Math.sin(gt * (3 + wind * 3) + i)); c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i) + wind * 0.03 * Math.sin(gt * 9 + i); });
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (+ 大场面震屏)
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = shakeAmt + (name === 'lv3' ? 0.012 : 0) + (name === 'bath' && lt > 0.9 && lt < 2.3 ? 0.015 : 0) + (lt < 0.35 && SCENES[i][2] >= 0 ? 0.03 * (1 - lt / 0.35) : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.16;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * 2 * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * 2 * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; foam.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如给狗狗吹毛', 0, -58, 76, INK); txt('风力一直往上加', 0, 50, 80, ORANGE); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是生气，是害怕', 540, 330, 70, '#ffffff', '#c23f74', 12);
    txt('温柔一点，它会越来越放心', 540, 440, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你家狗狗怕吹风机吗？', 540, 1600, 58, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1700, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1][0];
window.READY = true;
