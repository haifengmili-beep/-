// 《狗狗不同的叫声，分别在说什么？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 时间线 + 每一声狗叫来自 ../timeline.json (make_audio.py 生成): 狗嘴开合 / 声波都跟真实叫声对齐.
// 用户反馈“太乱”: 每段只讲一种叫声, 同一个套路 (顶部=哪种叫声, 底部=意思), 画面上同时最多两块字.
// 用户要求: 画面清晰 (不用景深, bloom 很轻), 不要弹幕, 不要左侧计数器.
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
await document.fonts.load(`80px ${FONT}`, '狗汪');

// ------------------------------------------------------------------ 时间线 (段落时长 + 每一声狗叫都在 timeline.json)
const TL = await (await fetch('/timeline.json')).json();
const EVS = TL.events;
// 每段同一个套路: 顶部卡片 = 这是哪种叫声 → 小狗叫 → 底部 = 意思 → 再叫一遍
// SEG: [序号, 顶部卡片, 意思 (底部), 英文, 意思出现的时间, 主题色]
const SEG = {
  alert: ['1', '连续、急促的“汪汪汪”', '意思：有情况！它在报警', 'Fast, repeated barks: "Something\'s up!"', 2.4, '#e8404f'],
  greet: ['2', '一两声、短短的高音“汪！”', '意思：你回来啦！好开心', 'One or two short, high barks: "You\'re back!"', 2.5, '#468cd6'],
  whine: ['3', '鼻子里哼出的“呜呜”声', '意思：想要、着急，也可能是疼', 'A whine: wanting something, anxious, or in pain.', 2.7, '#7a6fb8'],
  growl: ['4', '低沉的吼 + 龇牙', '意思：警告！别再靠近了', 'A low growl with bared teeth: "Back off!"', 2.7, '#c23040'],
  howl: ['5', '仰起头，长长的“嗷呜——”', '意思：在回应远处的声音', 'A long howl: answering a sound far away (like a siren).', 2.8, '#8464c4'],
};
// 一串叫声只弹一个拟声字
const WORD = { alert: ['汪汪汪汪！', '#e8404f'], greet: ['汪！汪！', '#468cd6'], whine: ['呜～', '#7a6fb8'], growl: ['呜呜呜……', '#c23040'],
  warn: ['汪！！', '#c23040'], howl: ['嗷呜——', '#8464c4'] };
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';
const D2R = Math.PI / 180;

// ------------------------------------------------------------------ renderer (清晰: 无景深, bloom 很轻)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 0.97); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const doorLight = new THREE.PointLight('#ffd9a0', 0, 7, 1.2); doorLight.position.set(2.4, 1.6, -2.6); scene.add(doorLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 粉紫墙 + 焦糖木地板 + 窗 + 门 + 门边的牵引绳 + 玩具筐
const room = new THREE.Group(); scene.add(room);
const WIN = {}, DOOR = { x: 2.45, w: 1.1, h: 2.25 }, HOOK = [1.45, 1.95, -3.3];
let windowMat, curtains = [], doorPanel, hourHand, minHand;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallTex = (base) => canvasTex(256, 256, (g, w, h) => {   // 粉紫墙 + 小星星墙纸
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(base.length * 7);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 5; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + rr * Math.sin(a), y - rr * Math.cos(a)); } g.fill(); }
  });
  const bw = wallTex('#f2a7c3'); bw.wrapS = bw.wrapT = THREE.RepeatWrapping; bw.repeat.set(5, 3);
  const sw = wallTex('#b99ae6'); sw.wrapS = sw.wrapT = THREE.RepeatWrapping; sw.repeat.set(3, 3);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: bw }), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const wl = mesh(new THREE.PlaneGeometry(10, 9), std('#ffffff', { map: sw }), false, true); wl.rotation.y = -sx * Math.PI / 2; wl.position.set(sx * 3.8, 4.5, 1.6); room.add(wl); }
  const skirting = box(16, 0.16, 0.06, '#ffffff', 0.02); skirting.position.set(0, 0.08, -3.37); room.add(skirting);
  // 窗外: 早上 / 傍晚
  const drawWindow = (mode) => canvasTex(512, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    const sky = { day: ['#7fc0f5', '#d6ecfb'], dusk: ['#ff8f7a', '#ffd38a'] }[mode];
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (mode === 'day') {
      g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[300, 80], [420, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 270, 60, 0, 7); g.fill(); }
    const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { const lit = r() < 0.55; g.fillStyle = mode === 'dusk' && lit ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  for (const m of ['day', 'dusk']) WIN[m] = drawWindow(m);
  windowMat = new THREE.MeshBasicMaterial({ map: WIN.day });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 门 (后墙右边): 门框 + 可开的门板 + 门后走廊的暖光
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }));
  hall.position.set(DOOR.x, DOOR.h / 2, -3.39); room.add(hall);
  for (const [w, h, x, y] of [[DOOR.w + 0.3, 0.14, DOOR.x, DOOR.h + 0.07], [0.14, DOOR.h, DOOR.x - DOOR.w / 2 - 0.08, DOOR.h / 2], [0.14, DOOR.h, DOOR.x + DOOR.w / 2 + 0.08, DOOR.h / 2]]) {
    const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  doorPanel = new THREE.Group(); doorPanel.position.set(DOOR.x - DOOR.w / 2, 0, -3.33); room.add(doorPanel);
  const dp = box(DOOR.w, DOOR.h, 0.08, '#9fd0f2', 0.03); dp.position.set(DOOR.w / 2, DOOR.h / 2, 0); doorPanel.add(dp);
  for (const y of [0.65, 1.6]) { const inset = box(DOOR.w - 0.3, 0.7, 0.03, '#bfe0f7', 0.02); inset.position.set(DOOR.w / 2, y, 0.05); doorPanel.add(inset); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 10), std('#ffd76a', { metalness: 0.3, roughness: 0.4 })); knob.position.set(DOOR.w - 0.14, 1.05, 0.08); doorPanel.add(knob);
  const hrt = mesh(new THREE.CircleGeometry(0.12, 20), std('#ff8fab')); hrt.position.set(DOOR.w / 2, 1.95, 0.05); doorPanel.add(hrt);
  // 门边的挂钩 (牵引绳挂在这里)
  const hookB = box(0.3, 0.08, 0.08, '#ffffff', 0.02); hookB.position.set(HOOK[0], HOOK[1] + 0.06, -3.35); room.add(hookB);
  // 挂钟 (早上 8:00 / 傍晚 18:30)
  const clock = new THREE.Group(); clock.position.set(0.55, 3.75, -3.34); room.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), std('#ffd76a')); rim.rotation.x = Math.PI / 2; clock.add(rim);
  const faceT = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.fillStyle = '#6b4134'; g.font = `bold 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [[12, 0], [3, 1], [6, 2], [9, 3]].forEach(([n, k]) => { const a = k * Math.PI / 2; g.fillText(String(n), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); });
    for (let k = 0; k < 12; k++) { if (k % 3 === 0) continue; const a = k * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, 6, 0, 7); g.fill(); }
  });
  const cface = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.7 })); cface.position.z = 0.055; clock.add(cface);
  hourHand = new THREE.Group(); hourHand.position.z = 0.07; clock.add(hourHand);
  const hh = box(0.05, 0.2, 0.02, '#42263f', 0.01); hh.position.y = 0.09; hourHand.add(hh);
  minHand = new THREE.Group(); minHand.position.z = 0.08; clock.add(minHand);
  const mh = box(0.035, 0.3, 0.02, '#a98fdc', 0.01); mh.position.y = 0.14; minHand.add(mh);
  for (const sx of [-1, 1]) { const ear = box(0.2, 0.36, 0.08, '#e6b57e', 0.05); ear.position.set(sx * 0.4, 0.22, 0); ear.rotation.z = sx * 0.35; clock.add(ear); }   // 狗耳朵挂钟
  // 珊瑚色沙发 (左后)
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 玩具筐 (左前): 球 + 骨头玩具
  const basket = new THREE.Group(); basket.position.set(-2.7, 0, -0.9); room.add(basket);
  const bk = box(0.9, 0.5, 0.7, '#f6cf78', 0.06); bk.position.y = 0.25; basket.add(bk);
  const rimB = box(0.95, 0.08, 0.75, '#e8b85a', 0.03); rimB.position.y = 0.5; basket.add(rimB);
  const bl = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#ff6b7a', { roughness: 0.5 })); bl.position.set(-0.15, 0.6, 0); basket.add(bl);
  const bone = new THREE.Group(); bone.position.set(0.2, 0.62, 0.05); bone.rotation.z = 0.5; basket.add(bone);
  bone.add(box(0.36, 0.09, 0.09, '#ffffff', 0.04));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#ffffff')); k.position.set(sx * 0.19, sy * 0.05, 0); bone.add(k); }
  // 地毯
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#fff0b8'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#d9ccf5'), false, true); rug2.position.set(0.0, 0.018, 0.6); room.add(rug2);
  // 绿植 (右前)
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -1.2); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -1.2); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
function setClock(h, m) { minHand.rotation.z = -m / 60 * Math.PI * 2; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }

// ------------------------------------------------------------------ 牵引绳: 挂在墙上 / 叼在嘴里 / 掉在地上 / 拿在主人手里
const LEASH_C = '#a98fdc';
function makeLeash(len = 0.9, segs = 7) {
  const g = new THREE.Group(), m = std(LEASH_C), clip = std('#ffd76a', { metalness: 0.3, roughness: 0.4 });
  const loop = mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), m); loop.position.y = -0.1; g.add(loop);
  const strap = []; let par = g;
  for (let i = 0; i < segs; i++) {
    const s = new THREE.Group(); s.position.y = i ? -len / segs : -0.23; par.add(s);
    const b = box(0.06, len / segs + 0.02, 0.03, m, 0.01); b.position.y = -len / segs / 2; s.add(b);
    strap.push(s); par = s;
  }
  const c = box(0.1, 0.14, 0.06, clip, 0.02); c.position.y = -len / segs - 0.06; par.add(c);
  g.userData.strap = strap; return g;
}
const leashWall = makeLeash(); leashWall.position.set(...HOOK); room.add(leashWall);
const leashFloor = new THREE.Group(); room.add(leashFloor);
{ const l = makeLeash(); l.rotation.x = -Math.PI / 2; l.position.y = 0.04; l.userData.strap.forEach((s, i) => { s.rotation.z = 0.25 * Math.sin(i * 1.3); }); leashFloor.add(l); }
const leashHand = makeLeash(0.75, 6); scene.add(leashHand);

const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 说话气泡: 白底深紫描边, 尾巴指向说话的人
function bubble(s, x, y, tx, ty, age, size = 54, life = 9) {
  if (age < 0 || age > life) return;
  const k = back(age / 0.3) * (age > life - 0.2 ? smooth((life - age) / 0.2) : 1);
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const bx = clamp(0, -x + 30 + w / 2, W - x - 30 - w / 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(bx - w / 2, -h / 2, w, h, h / 2);
  const ax = clamp(tx - x, bx - w / 2 + 50, bx + w / 2 - 50);
  ctx.moveTo(ax - 22, h / 2 - 2); ctx.lineTo(ax + (tx - x) * 0.25, h / 2 + 46); ctx.lineTo(ax + 22, h / 2 - 2);
  ctx.stroke(); ctx.fill();
  ctx.fillRect(ax - 20, h / 2 - 12, 40, 14);
  txt(s, bx, 3, size, INK);
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// 歪头量角器: 跟着狗头走, 竖直参考线 + 头顶方向线 + 弧 + 读数
function tiltMeter(deg, age, col = PINK) {
  if (age < 0) return;
  const hp = dog.raw.headPiv;
  const [cx, cy] = proj(hp, [0, 0.32, 0.1]), [ux, uy] = proj(hp, [0, 1.0, 0.1]);
  const L = Math.hypot(ux - cx, uy - cy) * 1.25, a1 = Math.atan2(uy - cy, ux - cx), a0 = -Math.PI / 2;
  const k = smooth(age / 0.3);
  ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - L); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = col; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a1) * L, cy + Math.sin(a1) * L); ctx.stroke();
  if (Math.abs(a1 - a0) > 0.05) { ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, L * 0.55, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); }
  const am = (a0 + a1) / 2, tx = cx + Math.cos(am) * L * 0.95, ty = cy + Math.sin(am) * L * 0.95;
  txt(`${Math.round(Math.abs(deg))}°`, clamp(tx + (a1 < a0 ? -40 : 40), 110, W - 110), clamp(ty - 30, 150, 1250), 64, col, '#ffffff', 12);
  ctx.restore();
}
function speedLines(gt, k, seed = 3) {   // 漫画速度线
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, r0 = 640 + r() * 300, r1 = r0 + 240 + r() * 280;
    ctx.lineWidth = 3 + r() * 5;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 960 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function soundWaves(x, y, dir, gt, n = 4, col = 'rgba(255,255,255,0.9)') {   // 声波: 一圈圈往外传
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((gt * 0.9) + i / n) % 1, r = 30 + u * 170;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.lineWidth = 9 - 5 * u;
    ctx.beginPath(); ctx.arc(x, y, r, dir - 0.6, dir + 0.6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawCaption(sc, lt, delays) {
  const [, , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - (delays ? delays[i] : i * 0.12); if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a4a', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2 + (delays ? delays.at(-1) : 0)) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function chapter(s, lt, y = 640) {   // 章节牌: 弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, y); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#3f7fd6'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode, gt) {
  const L = {
    day:  { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], win: 'day', sky: ['#79b6f0', '#cfe6fb'] },
    dusk: { hemi: ['#ffe6d6', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'] },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  windowMat.map = WIN[L.win]; setSky(...L.sky);
}


// ------------------------------------------------------------------ 角色: 造型 E2 (长卷发 + 蓝色棒球帽 · 爱心大T + 牛仔短裤; 小狗戴同款蓝帽子 + 爱心领巾)
const dog = makeDogFor('E2'); scene.add(dog.root);
const leashMouth = makeLeash(0.6, 5); leashMouth.rotation.set(0, 0, Math.PI / 2); leashMouth.position.set(-0.36, 0.06, 0.62); dog.raw.headPiv.add(leashMouth);
const girl = makeGirl('E2'); scene.add(girl.root);
const bag = new THREE.Group(); girl.root.add(bag);   // 出门的小斜挎包
{ const b = box(0.34, 0.3, 0.12, '#ff8fab', 0.05); b.position.set(0.42, 1.45, 0.2); bag.add(b);
  const st_ = box(0.05, 1.1, 0.03, '#ff8fab', 0.01); st_.position.set(0.05, 1.95, 0.27); st_.rotation.z = -0.68; bag.add(st_);
  const fl = box(0.34, 0.12, 0.13, '#f0709a', 0.04); fl.position.set(0.42, 1.55, 0.21); bag.add(fl); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4c8', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);
// 小道具: 球 / 空饭碗 / 扫地机器人
const ball = mesh(new THREE.SphereGeometry(0.14, 24, 16), std('#ff6b7a', { roughness: 0.5 })); scene.add(ball);
{ const st_ = mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), std('#ffffff')); st_.rotation.y = Math.PI / 2; ball.add(st_); }
const bowl = new THREE.Group(); room.add(bowl);
{ const b = mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.16, 32), std('#ff8fab')); b.position.y = 0.08; bowl.add(b);
  const inn = mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.02, 32), std('#e8e0f0')); inn.position.y = 0.155; bowl.add(inn);
  const p = mesh(new THREE.CircleGeometry(0.1, 20), std('#ffffff')); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.17, 0); bowl.add(p); }
const robot = new THREE.Group(); room.add(robot);
const robotLed = new THREE.MeshStandardMaterial({ color: '#6fd0ff', emissive: new THREE.Color('#6fd0ff'), emissiveIntensity: 1.2 });
{ const b = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.13, 40), std('#f4f1ff', { roughness: 0.4 })); b.position.y = 0.085; robot.add(b);
  const t_ = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 32), std('#6b6f86', { roughness: 0.3 })); t_.position.y = 0.16; robot.add(t_);
  const led = mesh(new THREE.SphereGeometry(0.035, 10, 8), robotLed); led.position.set(0, 0.16, 0.33); robot.add(led);
  const bump = box(0.5, 0.08, 0.06, '#9aa0b8', 0.02); bump.position.set(0, 0.07, 0.37); robot.add(bump); }
// 救护车警灯: 窗外红蓝闪
const sirenLight = new THREE.PointLight('#ff4060', 0, 9, 1.2); sirenLight.position.set(-1.9, 3.2, -2.6); scene.add(sirenLight);

const GIRL_SIT = [-0.8, 0, 0.45], DOG_SIT = [0.55, 0, 0.8];

// ------------------------------------------------------------------ 狗叫声 → 动作
const SCN = TL.scenes;
function voxAt(gt, arr = TL.vox, rate = TL.fps) { const f = gt * rate, i = Math.floor(f), u = f - i; return lerp(arr[i] || 0, arr[i + 1] || 0, u); }
function evAt(gt, pad = 0.04) { for (const e of EVS) if (gt >= e.t - pad && gt < e.t + e.d + pad) return e; return null; }
function voiceO(gt) {   // 当前这一声叫 → 小狗的嘴 / 眼睛 / 头
  const e = evAt(gt), v = voxAt(gt + 0.02);
  if (!e) return {};
  const a = (gt - e.t) / e.d;
  switch (e.k) {
    case 'alert': case 'play': case 'greet': case 'demand': case 'lonely': return { mouth: clamp(v * 1.5), pitch: -0.14 * v };
    case 'warn': return { mouth: clamp(v * 1.5), teeth: 0.6, pitch: 0.05 - 0.12 * v, eyes: 'angry' };
    case 'yelp': return { mouth: clamp(v * 1.6), eyes: 'squint', pitch: -0.3 * v };
    case 'howl': return { mouth: 0.35 + 0.35 * clamp(v * 1.3), pitch: -0.62 * smooth(clamp(a / 0.12)) * (1 - smooth(clamp((a - 0.9) / 0.1))), eyes: 'sleep' };
    case 'growl': return { teeth: smooth(clamp((gt - e.t) / 0.3)) * (1 - smooth(clamp((gt - e.t - e.d + 0.15) / 0.2))), mouth: 0.08 * v, eyes: 'angry' };
    case 'whine': return { eyes: 'worried', pitch: 0.05 * Math.sin(a * Math.PI) };
    case 'pant': return { mouth: 0.4 + 0.35 * v, tongue: true, eyes: 'happy' };
    case 'sigh': return { eyes: 'sleep', pitch: 0.1 };
  }
  return {};
}
const dogO = (gt, base) => ({ ...base, ...voiceO(gt) });

// 正在叫的时候: 嘴边一圈圈声波 + 拟声字
function voiceFX(name, gt) {
  const hp = dog.raw.headPiv;
  const [mx, my] = proj(hp, [0, 0.15, 0.7]), [hx, hy] = proj(hp, [0, 0.15, 0.2]);
  const dir = Math.atan2(my - hy, mx - hx);
  const e = evAt(gt, 0), v = voxAt(gt);
  if (e && v > 0.05 && !['whine', 'sigh', 'growl'].includes(e.k)) {
    ctx.strokeStyle = WORD[e.k][1]; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = ((gt - e.t) * 3.2 + i / 3) % 1, r = 30 + u * 150 * (0.6 + v);
      ctx.globalAlpha = Math.sin(Math.PI * u) * clamp(v * 2); ctx.lineWidth = 10 - 6 * u;
      ctx.beginPath(); ctx.arc(mx, my, r, dir - 0.55, dir + 0.55); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // 拟声字: 一串叫声 (间隔 < 0.5 秒的算一串) 只弹一个, 固定在狗头右上方
  let shown = 0;
  EVS.forEach((ev, i) => {
    if (ev.s !== name || shown) return;
    const prev = EVS[i - 1];
    if (prev && prev.s === ev.s && ev.t - (prev.t + prev.d) < 0.5 && prev.k === ev.k) return;
    let end = ev.t + ev.d; for (let j = i + 1; j < EVS.length && EVS[j].s === ev.s && EVS[j].k === ev.k && EVS[j].t - end < 0.5; j++) end = EVS[j].t + EVS[j].d;
    const age = gt - ev.t, life = end - ev.t + 0.4;
    if (age < 0 || age > life || !WORD[ev.k]) return;
    shown = 1;
    const [w, col] = WORD[ev.k];
    const [x, y] = proj(hp, [0, 1.0, 0.2]);
    ctx.globalAlpha = clamp((life - age) / 0.25);
    pop(w, clamp(x + 150, 60 + w.length * 45, W - 60 - w.length * 45), clamp(y - 40, 620, 1300), 86, col, age, life);
    ctx.globalAlpha = 1;
  });
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
function standDog(pos, yaw, gt, o = {}) {
  dog.root.visible = true; dog.root.position.set(...pos); dog.root.rotation.set(0, yaw, 0);
  dog.update(gt, o);
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false; bag.visible = false;
  hearts.forEach(h => h.visible = false); ball.visible = false; bowl.visible = false; robot.visible = false;
  leashWall.visible = true; leashFloor.visible = false; leashHand.visible = false; leashMouth.visible = false;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null; doorLight.intensity = 0; doorPanel.rotation.y = 0;
  sirenLight.intensity = 0; windowMat.color.set('#ffffff');
  lighting(name === 'home' ? 'dusk' : 'day', gt);
  setClock(...(name === 'home' ? [18, 30] : name === 'alone' ? [8, 10] : [8, 0]));
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  leashWall.rotation.z = 0.04 * Math.sin(gt * 1.7); leashWall.userData.strap.forEach((s, i) => { s.rotation.z = 0.03 * Math.sin(gt * 2 - i * 0.5); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  const girlMouth = () => proj(girl.headG, [0, 0.3, 0.4]);
  const v = voxAt(gt);
  switch (name) {
    case 'hook': {   // 开场: 小狗冲着镜头汪汪汪, 标题卡弹出
      standDog([0.3, 0, 0.9], -0.1, gt, dogO(gt, { perk: 1, eyes: 'wide', lean: 0.06, wag: 0.8 }));
      camPos = [0.3, 1.45, 5.8]; camTgt = [0.3, 1.3, 0.7]; camera.fov = 42;
      break;
    }
    case 'alert': {  // 门铃 → 站起来前倾, 汪汪汪 (叫两遍)
      const up = smooth((lt - 0.6) / 0.3);
      standDog([0.3, 0, 0.9], 0.1, gt, dogO(gt, { sit: 1 - up, perk: smooth((lt - 0.4) / 0.2), eyes: lt > 0.5 ? 'wide' : 'normal', lean: 0.08 * up, wag: 0.4, headYaw: lt < 0.5 ? 0.4 : 0 }));
      camPos = [-0.2, 1.4, 6.0]; camTgt = [0.3, 1.05, 0.6]; camera.fov = 42;
      L(() => { if (lt < 1.0) pop('叮咚～', 300, 760, 70, '#3f7fd6', lt - 0.4, 0.6); });
      break;
    }
    case 'greet': {  // 她从右边进来 → 小狗转身蹦着叫
      const w = smooth((lt - 0.2) / 1.3);
      girl.root.visible = true; bag.visible = true;
      girl.root.position.set(lerp(3.6, 1.7, w), 0, lerp(2.4, 1.0, w)); girl.root.rotation.set(0, lt < 1.4 ? -2.2 : lerp(-2.2, -0.75, smooth((lt - 1.4) / 0.4)), 0);
      girl.update(gt, { walk: lt > 0.2 && lt < 1.5, happy: lt > 1.6, wave: lt > 1.8 && lt < 3.0, headYaw: 0 });
      const turn = smooth((lt - 0.6) / 0.5);
      standDog([-0.2, 0, 0.7], lerp(0.2, 1.0, turn), gt, dogO(gt, { hop: lt > 1.6 ? 0.6 : 0, eyes: lt > 1.0 ? 'happy' : 'normal', wag: lerp(1, 4, turn), perk: 0.6 }));
      camPos = [-0.7, 2.2, 9.2]; camTgt = [0.75, 1.65, 0.6]; camera.fov = 42;
      break;
    }
    case 'whine': {  // 叼着牵引绳坐在门边, 耳朵耷拉, 呜呜
      leashWall.visible = false; leashMouth.visible = true;
      leashMouth.userData.strap.forEach((s, i) => { s.rotation.z = 0.1 * Math.sin(gt * 3 - i * 0.7); });
      standDog([1.65, 0, -2.25], -0.35, gt, dogO(gt, { sit: 1, eyes: 'worried', wag: 0.4, tilt: tiltTo(lt, 1.5, 0, 15), look: -0.3, perk: 0 }));
      dog.raw.ears.forEach(e => { e.rotation.z *= 0.2; });
      camPos = [0.55, 1.55, 2.6]; camTgt = [1.8, 1.05, -2.3]; camera.fov = 42;
      break;
    }
    case 'growl': {   // 扫地机器人慢慢逼近 → 僵直, 耳朵后贴, 龇牙低吼 → 两声低沉的“汪！” → 机器人退走
      robot.visible = true;
      const ru = smooth(clamp(lt / 2.6)), away = smooth((lt - 4.4) / 1.2);
      robot.position.set(lerp(-2.7, -0.5, ru) - 1.8 * away, 0, lerp(2.5, 1.45, ru) + 0.8 * away);
      robot.rotation.y = Math.atan2(2.2, -1.05);
      robotLed.emissiveIntensity = 0.6 + 0.8 * (Math.sin(gt * 10) > 0 ? 1 : 0);
      const st = smooth(lt / 0.5) * (1 - smooth((lt - 4.8) / 0.6));
      standDog([0.6, 0, 0.9], -1.05, gt, dogO(gt, { stiff: st, lean: -0.06 * st, perk: 0.2, eyes: st > 0.3 ? 'angry' : 'normal', wag: 0.4 * (1 - st), pitch: 0.15 * st, headYaw: 0.15 }));
      dog.raw.ears.forEach(e => { e.rotation.z *= 1 - 0.9 * st; e.rotation.x += 0.4 * st; });
      camPos = [1.0, 1.7, 7.4]; camTgt = [-0.55, 0.95, 1.1]; camera.fov = 42;
      if (v > 0.3 && lt > 3.4 && lt < 4.5) shake = 0.03;
      break;
    }
    case 'howl': {   // 窗外警笛 (红蓝闪) → 侧过身仰头长嚎
      const fl = Math.floor(gt * 4) % 2, on = smooth((lt - 0.3) / 0.6) * (1 - smooth((lt - 5.2) / 0.5));
      sirenLight.intensity = 5 * on; sirenLight.color.set(fl ? '#ff4060' : '#4f8bff');
      windowMat.color.set('#ffffff').lerp(new THREE.Color(fl ? '#ffb0bc' : '#b8ccff'), on);
      standDog([-0.55, 0, 0.5], lt < 0.7 ? 0.25 : lerp(0.25, 0.95, smooth((lt - 0.7) / 0.4)), gt, dogO(gt, { sit: 1, perk: lt < 1.0 ? smooth((lt - 0.3) / 0.3) : 0.3, eyes: lt < 1.0 ? 'wide' : 'normal', wag: 0.6, headYaw: lt < 0.9 ? -0.5 : 0 }));
      camPos = [0.1, 1.6, 6.0]; camTgt = [-0.6, 1.5, -0.2]; camera.fov = 44;
      L(() => { if (lt > 0.3 && lt < 1.3) { const [x, y] = projP([-1.9, 3.0, -3.3]); pop('喔咿～喔咿～', clamp(x, 240, 840), y, 50, '#e8404f', lt - 0.4, 0.9); } });
      break;
    }
    case 'sum': {    // 总结: 三句话, 每句配一声示范
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.visible = true; dog.root.position.set(0.0, drop(lt), 0.2); dog.root.rotation.y = -0.2 + 0.1 * Math.sin(lt * 0.7);
      dog.update(gt, dogO(gt, { sit: 1, perk: 0.6, wag: 1.2, headYaw: 0.1 * Math.sin(lt * 1.1) }));
      camPos = [0, 2.0, 9.6]; camTgt = [0, 1.9, 0];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.visible = true; dog.root.position.set(0.85, 0, 0.4); dog.root.scale.setScalar(0.9); dog.root.rotation.y = -0.4 + 0.15 * Math.sin(lt * 1.2);
      dog.update(gt, dogO(gt, { hop: 0.7, eyes: 'happy', tilt: 0.3 * Math.sin(lt * 2), wag: 3, perk: 0.5 }));
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true, happy: true, s: 0.8 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.7, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}
const tiltTo = (lt, t0, a0, a1, d = 0.45) => -lerp(a0, a1, back(clamp((lt - t0) / d), 1.4)) * Math.PI / 180;
function sitGirl(gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...GIRL_SIT); girl.root.rotation.set(0, 0.95, 0);
  girl.update(gt, { sitFloor: 1, keepPos: true, armLX: -0.5, armRX: -0.5, ...o });
}

window.renderAt = (gt) => {
  let i = SCN.length - 1; while (i > 0 && gt < SCN[i].start) i--;
  const sc = SCN[i], name = sc.name, dur = sc.dur, lt = gt - sc.start;
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 很轻的手持晃动 (保持画面清晰)
  const st = lt - shot;
  const push = 1 - 0.05 * (st / dur) - 0.12 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.1;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'growl') {   // 紧张: 四周微微泛红
    const k = 0.28 * smooth(lt / 1.0) * (1 - smooth((lt - 4.6) / 0.8));
    const g = ctx.createRadialGradient(540, 960, 500, 540, 960, 1150); g.addColorStop(0, 'rgba(200,30,60,0)'); g.addColorStop(1, `rgba(200,30,60,${k})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (dog.root.visible && name !== 'end') voiceFX(name, gt);
  const S_ = SEG[name];
  if (S_) {   // 顶部: 第几种 + 这是什么叫声; 底部: 意思 (先叫, 再出意思)
    const [num, head, mean, en, tm, col] = S_;
    const a = back(clamp((lt - 0.1) / 0.4));
    ctx.save(); ctx.translate(540, 320); ctx.scale(a, a);
    ctx.font = `60px ${FONT}`; const w = Math.max(640, ctx.measureText(head).width + 200);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -70, w, 140, 70); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-w / 2 + 70, 0, 46, 0, 7); ctx.fill();
    txt(num, -w / 2 + 70, 3, 60, '#ffffff');
    txt(head, 45, 3, 60, INK);
    ctx.restore();
    if (lt > tm) {
      const k = back(clamp((lt - tm) / 0.4));
      let fs = 76; ctx.font = `${fs}px ${FONT}`; while (ctx.measureText(mean).width > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
      ctx.save(); ctx.translate(540, 1560); ctx.scale(k, k);
      txt(mean, 0, 0, fs, '#ffe14a', '#5a2a4a', 16); ctx.restore();
      ctx.globalAlpha = clamp((lt - tm - 0.3) / 0.3);
      let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
      txt(en, 540, 1650, ew, '#ffffff', INK, 7); ctx.globalAlpha = 1;
    }
  }
  if (name === 'hook') {
    const a = back(clamp((lt - 0.6) / 0.5));
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    ctx.strokeStyle = '#3f7fd6'; ctx.lineWidth = 10; ctx.setLineDash([30, 18]); ctx.lineDashOffset = -lt * 60; ctx.stroke(); ctx.setLineDash([]);
    txt('狗狗不同的叫声', 0, -58, 80, INK); txt('分别是什么意思？', 0, 52, 82, '#3f7fd6'); ctx.restore();
  }
  if (name === 'sum') {   // 三句话, 一句一句出, 每句配一声示范
    [['音调高', '→ 开心、兴奋', '#468cd6', 0.5], ['音调低', '→ 警告', '#c23040', 2.0], ['叫得越急', '→ 越激动', '#e8588a', 3.5]].forEach(([a1, b1, col, t0], i) => {
      const k = back(clamp((lt - t0) / 0.4)); if (k <= 0) return;
      ctx.save(); ctx.translate(540, 330 + i * 150); ctx.scale(k, k);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-400, -58, 800, 116, 58); ctx.fill();
      txt(a1, -150, 3, 62, col); txt(b1, 140, 3, 62, INK); ctx.restore();
    });
    if (lt > 4.8) { const k = back(clamp((lt - 4.8) / 0.4)); ctx.save(); ctx.translate(540, 1560); ctx.scale(k, k); txt('同时看看它的尾巴和身体', 0, 0, 72, '#ffe14a', '#5a2a4a', 16); ctx.restore();
      ctx.globalAlpha = clamp((lt - 5.1) / 0.3); txt('Also watch its tail and body.', 540, 1650, 30, '#ffffff', INK, 7); ctx.globalAlpha = 1; }
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它的每一声', 540, 470, 80, '#ffffff', '#c23f74', 12);
    txt('都是在跟你说话', 540, 590, 80, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('你家狗最常怎么叫？评论区告诉我', 540, 730, 50, INK, '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCN.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.TOTAL = TL.dur;
window.READY = true;
