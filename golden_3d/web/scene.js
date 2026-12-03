// 《新角色登场：金色狗狗 & 金发麻花辫主人》 3D — three.js 场景 + 2D 字幕/仪表盘层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeBraidGirl } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线: [时长, 名字, 可爱值起, 可爱值止, 字幕, 英文, HUD 行, 标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', null, ''],
  [3.6, 'dog', 0, 520, '金色方块狗狗登场\n一见到人，尾巴就停不下来', 'Meet the golden block pup. Its tail never stops when it sees you.', ['名字: 小金', '毛色: 金色 + 奶油色', '特长: 摇尾巴'], '汪！'],
  [3.6, 'girl', 520, 999, '金发主人登场\n两条麻花辫，一跳一甩', 'And here is the owner: golden hair in two swinging braids.', ['名字: 主人', '发型: 金色麻花辫 ×2', '特长: 扔球'], '麻花辫'],
  [3.8, 'play', 999, 5200, '出门玩扔球\n球还没落地，它已经冲出去了', 'Fetch time! The ball has not landed yet and it is already off.', ['地点: 楼下草地', '球速: 很快', '狗速: 更快'], '撒欢中'],
  [4.2, 'home', 5200, 9999, '回到家\n它最喜欢的，还是你', 'Back home: its favorite thing is still you.', ['地点: 家', '尾巴: 摇到起飞', '心情: 满格'], '最爱你'],
  [3.4, 'end', 0, 0, '', '', null, ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['金毛yyds', '麻花辫好好看', '汪汪！', '球！球！', 'awsl', '求同款发型', '好想摸', '跑得好快', '+1', '金色小队', '耳朵在飞', '尾巴成螺旋桨了', '主人好可爱', '我也要养'];
const INK = '#4a2c36', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#e89a1e';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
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

// ------------------------------------------------------------------ 卧室 (粉紫墙, 焦糖木地板, 猫爬架, 窗外小城)
const room = new THREE.Group(); scene.add(room);
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallMat = std('#f2a7c3'), sideMat = std('#b99ae6');
  const backW = mesh(new THREE.PlaneGeometry(16, 9), wallMat, false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), sideMat, false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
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
  // 猫爬架
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  const plat = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); plat.position.set(2.65, 2.05, -2.6); room.add(plat);
  const base = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); base.position.set(2.65, 0.09, -2.6); room.add(base);
  // 柜子 + 绿植 + 地毯
  const cab = box(1.4, 1.1, 0.8, '#a98ad8', 0.06); cab.position.set(-2.5, 0.55, -2.8); room.add(cab);
  const pot = box(0.45, 0.45, 0.45, '#ec8a74', 0.06); pot.position.set(-2.5, 1.33, -2.8); room.add(pot);
  for (let i = 0; i < 5; i++) { const l = box(0.12, 0.6, 0.12, '#5aae73', 0.04); l.position.set(-2.62 + i * 0.06, 1.85, -2.8); l.rotation.z = -0.5 + i * 0.25; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.3, 0.015, 0.2); room.add(rug);
}
const curtain = mesh(new THREE.PlaneGeometry(0.9, 2.2, 8, 8), std('#ec86ad', { side: THREE.DoubleSide }), false, false);
curtain.position.set(-0.1, 3.2, -3.25); room.add(curtain);
const curtainBase = curtain.geometry.attributes.position.array.slice();

// ------------------------------------------------------------------ 户外 (草地 + 马卡龙小区 + 云)
const outside = new THREE.Group(); scene.add(outside);
{
  const grass = mesh(new THREE.PlaneGeometry(200, 200), std('#8ccb80'), false, true); grass.rotation.x = -Math.PI / 2; outside.add(grass);
  const road = mesh(new THREE.PlaneGeometry(200, 2.4), std('#b9b6cc'), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 3.2); outside.add(road);
  const winTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,150,200,0.35)'; for (let y = 16; y < h; y += 40) for (let x = 14; x < w; x += 38) g.fillRect(x, y, 22, 26); });
  const cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'];
  const r = rng(21);
  for (let i = 0; i < 26; i++) {
    const h = 3 + r() * 9, w = 1.8 + r() * 1.4;
    const b = mesh(rbox(w, h, 2, 0.08), new THREE.MeshStandardMaterial({ color: cols[i % 6], roughness: 0.8 }));
    const ang = (i / 26) * Math.PI * 2, rad = 16 + r() * 10;
    b.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad - 4); b.lookAt(0, h / 2, 0); outside.add(b);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.85), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.9, color: '#fff7f2' }));
    win.position.set(0, 0, 1.01); b.add(win);
  }
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) { const p = box(1.4 + r(), 0.7 + r() * 0.4, 1.0, '#ffffff', 0.25); p.position.set(k * 0.9, (k % 2) * 0.3, 0); p.castShadow = false; c.add(p); }
    c.position.set(-20 + i * 5 + r() * 2, 8 + r() * 6, -14 - r() * 8); c.userData.sp = 0.3 + r() * 0.5; outside.add(c);
  }
  // 花
  const petal = ['#f58fb0', '#f7d264', '#b597ec', '#ffffff'];
  for (let i = 0; i < 70; i++) {
    const f = mesh(new THREE.SphereGeometry(0.08, 8, 6), std(petal[i % 4]), false, false);
    f.position.set((r() - 0.5) * 14, 0.06, (r() - 0.5) * 8 - 1); outside.add(f);
  }
}
const clouds = outside.children.filter(c => c.userData.sp);
// 光芒背景
const raysTex = canvasTex(1024, 1024, (g, w, h) => {
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(255,224,190,0.85)' : 'rgba(255,190,200,0.55)';
    g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + 900 * Math.cos(a), 512 + 900 * Math.sin(a)); g.lineTo(512 + 900 * Math.cos(a + 0.14), 512 + 900 * Math.sin(a + 0.14)); g.fill(); }
});
const rays = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: raysTex, transparent: true, depthWrite: false }));
rays.position.set(0, 2, -8); scene.add(rays);
// 纯色台子 (科普/结尾)
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色/道具
const dog = makeDog(); scene.add(dog.root);
const girl = makeBraidGirl(); scene.add(girl.root);
const ballTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#d8ef4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 5;
  g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, h / 2 + 18 * Math.sin(x / w * Math.PI * 4)); g.stroke(); });
const ball = mesh(new THREE.SphereGeometry(0.15, 24, 16), std('#ffffff', { map: ballTex, roughness: 0.9 })); scene.add(ball);
const bowl = new THREE.Group(); scene.add(bowl);
{ const b = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.16, 24), std('#7fc4f0')); b.position.y = 0.08; bowl.add(b);
  const f = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 24), std('#c8743a')); f.position.y = 0.15; bowl.add(f); }
const bed = new THREE.Group(); scene.add(bed);
{ const b = box(1.7, 0.22, 1.2, '#f59ab9', 0.1); b.position.y = 0.11; bed.add(b);
  const c = box(1.4, 0.12, 0.9, '#ffe2ec', 0.06); c.position.y = 0.26; bed.add(c); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const streaks = []; for (let i = 0; i < 10; i++) { const s = mesh(rbox(1.0, 0.04, 0.04, 0.015), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }), false, false); scene.add(s); streaks.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff1c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [14, 9, 10], '#ffb0c8', 1.1, 11, -0.35); scene.add(petals);
const goldDust = makeSparkles(50, [8, 6, 6], '#ffd34a', 1.3, 33, 0.3); scene.add(goldDust);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; x = clamp(x, 120, W - 120); txt(s, x, y + 5 * Math.sin(age * 3), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, v0, v1, , , lines, tag] = sc;
  if (!lines) return;
  const v = Math.round(lerp(v0, v1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 34, y = 560;
  txt('可爱指数', x, y, 46, '#fff', INK, 8, 'left');
  txt('C U T E N E S S', x, y + 36, 20, INK, null, 0, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  const s = name === 'home' && lt > dur * 0.8 ? '9999+' : v.toLocaleString('en-US');
  txt(s, x, y + 110, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(s).width;
  txt('分', x + w + 12, y + 128, 40, '#fff', INK, 8, 'left');
  lines.forEach((l, i) => { if (lt > 0.15 + i * 0.12) txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'); });
  const ok = name === 'home';
  const k = back(clamp((lt - 0.5) / 0.35));
  ctx.save(); ctx.translate(x + 110, y + 343); ctx.scale(k, k);
  ctx.fillStyle = ok ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-110, -24, 220, 48, 24); ctx.fill();
  txt(tag, 0, 0, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.play] + 0.6, end = STARTS[IDX.home] + 1.2;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5) * clamp((end - gt) / 0.6), r = rng(2027);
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
function env(kind) {
  room.visible = kind === 'room'; outside.visible = kind === 'out';
  rays.visible = kind === 'void'; stage.visible = kind === 'void';
}
const drop = lt => (1 - bounce(lt / 0.7)) * 5;   // 从天而降: 还在空中的高度
let labels = [];
const L = (fn) => labels.push(fn);
const MOUTH = [0, 0.15, 0.95];   // 狗嘴前 (叼球位置, 相对 headPivot)

function setup(name, lt, dur, gt) {
  const p = lt / dur;
  dog.root.visible = false; girl.root.visible = false; ball.visible = false; bowl.visible = false; bed.visible = false;
  hearts.forEach(o => o.visible = false); streaks.forEach(o => o.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(1);
  hemi.color.set('#fff4e8'); hemi.intensity = 1.5; goldDust.visible = false;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const dropY = drop(lt);
  switch (name) {
    case 'title': {
      env('room'); setSky('#79b6f0', '#cfe6fb');
      dog.root.position.set(0.8, 0, 0.4); dog.root.rotation.y = -0.4;
      dog.update(gt, { hop: 1, wag: 1, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      girl.root.position.set(-0.95, 0, 0); girl.root.rotation.y = 0.35; girl.update(lt, { wave: true, happy: lt > 1.5 });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'dog': {
      env('room'); goldDust.visible = true;
      bowl.visible = true; bowl.position.set(-1.3, 0, 0.6);
      dog.root.position.set(0.25, 0, 0.2); dog.root.rotation.y = 1.0 - 0.3 * smooth(p);
      const wag = lt < 1 ? 0.4 : 1;
      dog.update(gt, { dropY, wag, eyes: lt > 1.8 && lt < 2.6 ? 'happy' : 'normal', yaw: -0.45 + 0.35 * Math.sin(lt * 1.6), tilt: 0.25 * Math.sin(lt * 2.2), look: Math.sin(lt * 1.6), perk: lt > 1.8 && lt < 2.6 ? 0.5 : 0 });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.25, 0]); pill('金毛 · 方块版', x, y, 40, GOLD, '#fff', lt - 0.7); });
      L(() => { const [x, y] = proj(dog.tsegs[5], [0, 0.3, 0]); pop('摇摇摇～', x, y - 40, 54, PINK, lt - 1.1); });
      L(() => { const [x, y] = proj(dog.ears[1], [0.3, -0.4, 0]); pill('垂耳会甩', x + 120, y + 60, 36, SKY, '#fff', lt - 1.6); });
      camPos = [0, 2.2, 10]; camTgt = [0, 1.2, 0];
      break;
    }
    case 'girl': {
      env('room');
      girl.root.position.set(-0.1, 0, 0.3); girl.root.rotation.y = 0.25 * Math.sin(lt * 1.2);
      const air = dropY > 0.01;
      girl.update(lt, { dropY, hop: !air && lt > 1.2 && lt < 2.4 ? 1 : 0, wave: lt > 0.8, happy: lt > 1.2, headTilt: 0.12 * Math.sin(lt * 2) });
      dog.root.position.set(1.55, 0, 0.9); dog.root.rotation.y = -0.6; dog.root.scale.setScalar(0.8);
      dog.update(gt, { wag: 1, yaw: 0.3, pitch: -0.15, look: -0.8, lookY: -0.6 });
      L(() => { const [x, y] = proj(girl.braids[1].segs[6], [0, -0.35, 0]); pill('金色麻花辫', x + 120, y, 42, GOLD, '#fff', lt - 0.8); });
      L(() => { const [x, y] = proj(girl.braids[0].segs[6], [0, -0.35, 0]); pop('×2', x - 70, y + 10, 64, PINK, lt - 1.2); });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.35, 0]); pill('粉色蝴蝶结', x, y, 36, PINK, '#fff', lt - 1.7); });
      camPos = [0, 2.6, 9.5]; camTgt = [0, 1.8, 0];
      break;
    }
    case 'play': {
      env('out'); setSky('#6fb0ee', '#d4e9fb');
      girl.root.position.set(-0.8, 0, 1.0); girl.root.rotation.y = 0.55;
      girl.update(lt, { throw: clamp(lt / 1.1), happy: lt > 1.2, laugh: lt > 2.6, hop: lt > 2.6 ? 1 : 0, headYaw: lerp(0, 0.4, smooth((lt - 0.8) / 0.6)) });
      // 球: 0.55s 出手, 抛物线落到远处, 弹一下; 2.1s 被狗叼住
      const rel = 0.55, land = 1.55, pick = 2.1;
      const A = [-0.4, 3.1, 1.0], B = [1.5, 0.15, -1.6];
      ball.visible = true;
      if (lt < rel) { const [x, y] = [0, 0]; ball.visible = false; }
      else if (lt < land) { const u = (lt - rel) / (land - rel); ball.position.set(lerp(A[0], B[0], u), lerp(A[1], B[1], u) + 2.2 * Math.sin(Math.PI * u), lerp(A[2], B[2], u)); ball.rotation.z = -lt * 10; }
      else if (lt < pick) { const u = (lt - land) / (pick - land); ball.position.set(B[0] + 0.3 * u, 0.15 + 0.5 * Math.abs(Math.sin(Math.PI * u * 2)) * (1 - u), B[2]); }
      // 狗: 0.4s 起跑追球, 2.1s 叼到, 转身跑回主人身边
      let dx, dz, ry, run = 1;
      if (lt < 0.4) { dx = -0.2; dz = 1.2; ry = 2.0; run = 0; }
      else if (lt < pick) { const u = smooth((lt - 0.4) / (pick - 0.4)); dx = lerp(-0.2, B[0] + 0.3, u); dz = lerp(1.2, B[2] - 0.95, u); ry = 2.6; }
      else if (lt < 2.5) { const u = smooth((lt - pick) / 0.4); dx = B[0] + 0.3; dz = B[2] - 0.95; ry = lerp(2.6, -0.6 + Math.PI * 0, u) ; ry = lerp(2.6, -0.55, u); }
      else { const u = smooth((lt - 2.5) / 1.1); dx = lerp(B[0] + 0.3, 0.1, u); dz = lerp(B[2] - 0.95, 1.0, u); ry = -0.55 - 0.6 * u; run = u < 1 ? 1 : 0; }
      dog.root.position.set(dx, 0, dz); dog.root.rotation.y = ry;
      dog.update(gt, { run, wag: 1, eyes: lt > pick ? 'happy' : 'normal', tongue: lt > pick ? 0 : 1, perk: run * 0.3, yaw: run ? 0 : -0.3, hop: !run && lt > 2.5 ? 1 : 0 });
      if (lt >= pick) { dog.root.updateMatrixWorld(true); v3.set(...MOUTH); dog.headPivot.localToWorld(v3); ball.position.copy(v3); }
      if (run) streaks.forEach((s, i) => { s.visible = true; const u = (lt * 2.2 + i / 10) % 1; const back_ = new THREE.Vector3(-Math.sin(ry), 0, -Math.cos(ry));
        s.position.set(dx + back_.x * (1.2 + u * 1.8), 0.4 + (i % 5) * 0.25, dz + back_.z * (1.2 + u * 1.8)); s.rotation.y = ry + Math.PI / 2; s.material.opacity = 0.7 * (1 - u); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.4, 0]); pop('冲！', x, y, 70, PINK, lt - 0.5); });
      L(() => { if (lt > 2.1) { const [x, y] = proj(ball, [0, 0.5, 0]); pill('叼到啦', x, y - 40, 42, MINT, '#fff', lt - 2.2); } });
      L(() => { if (lt > 2.6) { const [x, y] = proj(girl.headG, [0, 1.3, 0]); pop('好棒！', x, y, 58, GOLD, lt - 2.7); } });
      camPos = [0.3, 3.6, 16.5]; camTgt = [0.3, 1.2, -0.3];
      break;
    }
    case 'home': {
      env('room'); bed.visible = true; bed.position.set(-2.2, 0, -1.6);
      const w = clamp(lt / 1.6);
      girl.root.position.set(-0.75, 0, -0.4); girl.root.rotation.y = 0.45;
      girl.update(lt, { reach: lt > 1.2, happy: lt > 1.4, headYaw: 0.2, headTilt: 0.1 });
      dog.root.position.set(lerp(1.9, 0.75, smooth(w)), 0, lerp(0.7, 0.15, w)); dog.root.rotation.y = -1.0 - 0.15 * w;
      dog.update(gt, { walk: w < 1 ? 1 : 0, wag: 1, hop: w >= 1 ? 0.5 : 0, eyes: lt > 1.4 ? 'happy' : 'normal', yaw: -0.25, pitch: -0.25 * w, tilt: 0.15 * Math.sin(lt * 2) });
      hearts.forEach((h, i) => { h.visible = lt > 1.0; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-0.1 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe6d6'); goldDust.visible = true;
      L(() => { const [x, y] = proj(dog.tsegs[5], [0, 0.3, 0]); pill('尾巴马力全开', x + 60, y - 50, 38, GOLD, '#fff', lt - 1.8); });
      camPos = [0.1, 2.6, 13]; camTgt = [0.1, 1.5, 0];
      break;
    }
    case 'end': {
      env('void'); setSky('#f597bc', '#ffd0e0'); stage.material.color.set('#f9b6cd'); rays.rotation.z = lt * 0.15;
      girl.root.position.set(-0.65, 0, -0.2); girl.root.rotation.y = 0.25 * Math.sin(lt * 1.2); girl.root.scale.setScalar(0.85);
      girl.update(lt, { wave: true, happy: true, hop: 0.6 });
      dog.root.position.set(0.8, 0, 0.35); dog.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.3); dog.root.scale.setScalar(0.75);
      dog.update(gt, { hop: 0.6, wag: 1, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.4) * 2.2, 0.3 + u * 4.5, -0.8 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      goldDust.visible = true;
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  return { camPos, camTgt };
}

const SHAKE = { play: 0.03 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) * (name === 'play' && lt > 0.4 && lt < 3.6 ? 1 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  clouds.forEach((c, k) => { c.position.x = -20 + k * 5 + ((gt * c.userData.sp) % 10); });
  const pa = curtain.geometry.attributes.position;
  for (let k = 0; k < pa.count; k++) { const y = curtainBase[k * 3 + 1]; pa.array[k * 3 + 2] = curtainBase[k * 3 + 2] + (1.1 - y) * 0.05 * (1 + Math.sin(gt * 2 + y * 3)); }
  pa.needsUpdate = true;
  for (const s of [sparkRoom, petals, goldDust]) s.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('新角色登场！', 0, -55, 74, INK); txt('金色狗狗 & 麻花辫主人', 0, 50, 70, '#ee8a1c'); ctx.restore();
    txt('认识一下？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('金色小队，正式出道！', 540, 560, 70, '#ffe14a', '#a2285e', 12);
    txt('你想看它们俩演什么？', 540, 690, 56, INK, '#ffffff', 10);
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
window.STARTS = STARTS;
window.READY = true;
