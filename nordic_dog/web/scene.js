// 《假如北欧外星人每天都来你家撸狗》 3D 版 — three.js 场景 + 2D 字幕/仪表盘层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线 (make_audio.py 里的 DURS 要保持一致)
// [时长, 名字, 外星人数起, 外星人数止, 字幕, 英文, 猫的待遇, 副作用, 时间]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.2, 'd1', 1, 1, '第1天：来了一个北欧外星人\n狗：汪！尾巴先摇起来了', 'Day 1: A Nordic alien shows up. Dog: Woof! The tail starts wagging first.', '被看了一眼', '主人吓一跳', '第1天'],
  [3.2, 'd2', 2, 2, '第2天：来了两个\n轮流扔球，狗：再来！', 'Day 2: Two of them take turns throwing the ball. Dog: Again!', '外星人陪玩', '球被叼走了', '第2天'],
  [3.0, 'd3', 4, 4, '第3天：四个外星人\n开着飞碟带狗遛弯', 'Day 3: Four aliens take the dog for a walk in a flying saucer.', '飞碟遛弯', '狗不肯下来', '第3天'],
  [3.0, 'd7', 8, 8, '第7天：外星人排起长队\n只为摸一下狗头', 'Day 7: The aliens line up just to pat the dog on the head.', '排队摸狗', '门口堵车', '第7天'],
  [3.4, 'd30', 40, 300, '第30天：一整支飞碟舰队\n狗对着天空：嗷呜～', 'Day 30: A whole saucer fleet arrives. The dog howls at the sky.', '舰队护送', '小区禁飞', '第30天'],
  [3.6, 'd100', 2000, 10000, '第100天：狗被评为\n银河系第一好狗', 'Day 100: The dog is crowned the best dog in the galaxy.', '银河王冠', '主人失宠', '第100天'],
  [4.8, 'why', 0, 0, '其实，“北欧外星人”只是UFO传说\n至今没有任何科学证据', 'Actually, "Nordic aliens" are just UFO folklore, with no scientific evidence.', '', '', ''],
  [4.8, 'back', 0, 0, '外星人不会来撸狗\n每天遛它、喂它、陪它的，是你', "No aliens are coming. The one who walks, feeds and stays with it every day is you.", '只有你', '无', '现在'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['外星人也是狗奴', '我也想被摸', '狗：汪！', '前方高能！', '这是什么神仙小区', '外星人好帅', 'awsl', '+1',
  '求同款飞碟', '银河系第一好狗', '狗狗：？', '主人失宠了', '带我走！', '外星人：再摸一下', '尾巴摇成螺旋桨了', '耳朵飞起来了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#e8a21c';

// ------------------------------------------------------------------ 北欧外星人 (高个、白皙、铂金长发、冰蓝眼睛、银色连体服、发光头环)
const GLOW = new THREE.MeshBasicMaterial({ color: '#7af0ff' });
function drawAlienFace(g, s) {
  g.clearRect(0, 0, 300, 300);
  for (const sx of [-1, 1]) {
    const cx = 150 + sx * 62, cy = 140, lx = s.look * 8;
    g.fillStyle = 'rgba(255,150,170,0.45)'; g.beginPath(); g.ellipse(cx + sx * 8, cy + 58, 26, 13, 0, 0, 7); g.fill();
    g.strokeStyle = '#e8d9a8'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 32, cy - 48 - (s.shock ? 10 : 0)); g.quadraticCurveTo(cx, cy - 60 - (s.shock ? 12 : 0), cx + 32, cy - 46 - (s.shock ? 10 : 0)); g.stroke();
    if (s.happy) { g.strokeStyle = '#3a5f8a'; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy + 10, 24, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); continue; }
    if (s.blink) { g.strokeStyle = '#6d5a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 32, cy + 4); g.quadraticCurveTo(cx, cy + 14, cx + 32, cy + 4); g.stroke(); continue; }
    const k = s.shock ? 1.18 : 1;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 34 * k, 28 * k, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(cx + lx, cy, 2, cx + lx, cy, 22); gr.addColorStop(0, '#bff4ff'); gr.addColorStop(0.6, '#3ba8e8'); gr.addColorStop(1, '#1b5fa8');
    g.fillStyle = gr; g.beginPath(); g.arc(cx + lx, cy + 2, 22, 0, 7); g.fill();
    g.fillStyle = '#0d2a4d'; g.beginPath(); g.arc(cx + lx, cy + 2, 10, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(cx + lx - 12, cy - 12, 10, 10); g.fillRect(cx + lx + 6, cy + 6, 5, 5);
    g.strokeStyle = '#6d5a3a'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 35 * k, 29 * k, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
  g.strokeStyle = '#e2b3a6'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(150, 170); g.lineTo(144, 205); g.lineTo(156, 207); g.stroke();
  if (s.shock) { g.fillStyle = '#c85a6e'; g.beginPath(); g.ellipse(150, 238, 16, 20, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#d9707f'; g.lineWidth = 6; g.beginPath(); g.moveTo(124, 232); g.quadraticCurveTo(150, 252, 176, 232); g.stroke(); }
}
const suitMat = std('#f1f4fb', { metalness: 0.1, roughness: 0.35, emissive: new THREE.Color('#dfe8ff'), emissiveIntensity: 0.12 });
const suitDk = std('#9fb0d6', { roughness: 0.4 });
const alienSkin = std('#fbe9e2', { emissive: new THREE.Color('#fbe9e2'), emissiveIntensity: 0.08 });
const hairMat = std('#f6ecc4', { emissive: new THREE.Color('#fff4cc'), emissiveIntensity: 0.12 }), hairHi = std('#fffbe6');
function makeAlien(seed = 0) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legs = [];
  for (const sx of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(sx * 0.19, 1.6, 0); body.add(lp); legs.push(lp);
    const l = box(0.26, 1.5, 0.28, suitMat, 0.08); l.position.y = -0.75; lp.add(l);
    const b = box(0.32, 0.26, 0.42, suitDk, 0.08); b.position.set(0, -1.47, 0.05); lp.add(b);
    const st = mesh(new THREE.BoxGeometry(0.04, 1.3, 0.02), GLOW, false, false); st.position.set(sx * 0.1, -0.7, 0.15); lp.add(st);
  }
  const upper = new THREE.Group(); upper.position.y = 1.62; body.add(upper);   // 腰部可弯 (鞠躬)
  const belt = box(0.78, 0.14, 0.42, suitDk, 0.05); belt.position.y = 0.04; upper.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.02), GLOW, false, false); buckle.position.set(0, 0.04, 0.22); upper.add(buckle);
  const torso = box(0.82, 1.05, 0.44, suitMat, 0.14); torso.position.y = 0.63; upper.add(torso);
  const emblem = mesh(new THREE.CircleGeometry(0.11, 6), GLOW, false, false); emblem.position.set(0.2, 0.83, 0.225); upper.add(emblem);
  const collar = box(0.5, 0.14, 0.4, suitDk, 0.05); collar.position.y = 1.2; upper.add(collar);
  const neck = box(0.2, 0.2, 0.18, alienSkin, 0.05); neck.position.y = 1.3; upper.add(neck);
  const arms = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 1.06, 0); upper.add(piv);
    const a = box(0.22, 1.1, 0.24, suitMat, 0.08); a.position.y = -0.55; piv.add(a);
    const c = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.26), GLOW, false, false); c.position.y = -1.0; piv.add(c);
    const hnd = box(0.2, 0.22, 0.22, alienSkin, 0.07); hnd.position.y = -1.15; piv.add(hnd);
    arms.push(piv);
  }
  const headG = new THREE.Group(); headG.position.y = 1.38; upper.add(headG);
  const h = box(0.86, 0.9, 0.76, alienSkin, 0.12); h.position.y = 0.45; headG.add(h);
  const faceTex = canvasTex(300, 300, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.385); headG.add(face);
  const top = box(0.96, 0.24, 0.86, hairMat, 0.1); top.position.y = 0.94; headG.add(top);
  const p1 = box(0.5, 0.14, 0.1, hairHi, 0.04); p1.position.set(-0.24, 0.9, 0.4); p1.rotation.z = 0.25; headG.add(p1);
  const p2 = box(0.4, 0.12, 0.1, hairMat, 0.04); p2.position.set(0.28, 0.9, 0.4); p2.rotation.z = -0.3; headG.add(p2);
  const side = [];
  for (const sx of [-1, 1]) { const s = box(0.16, 1.5, 0.6, hairMat, 0.06); s.position.set(sx * 0.5, 0.15, -0.04); headG.add(s); side.push(s); }
  const hairBack = new THREE.Group(); hairBack.position.set(0, 0.9, -0.4); headG.add(hairBack);
  const bk = box(0.96, 2.0, 0.24, hairMat, 0.08); bk.position.y = -1.0; hairBack.add(bk);
  const tip = box(0.8, 0.22, 0.22, hairHi, 0.08); tip.position.set(0, -2.02, -0.06); hairBack.add(tip);
  const circ = mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 48), GLOW, false, false); circ.rotation.x = Math.PI / 2 - 0.12; circ.position.y = 0.98; headG.add(circ);
  const gem = mesh(new THREE.OctahedronGeometry(0.06), GLOW, false, false); gem.position.set(0, 0.92, 0.52); headG.add(gem);
  root.traverse(o => { if (o.isMesh && o.material !== GLOW) o.castShadow = true; });
  const st = { blink: false, shock: false, happy: false, look: 0 };
  let lastKey = '';
  return {
    root, headG, arms,
    // o: wave, pet (0..1 伸手摸), bow (0..1 鞠躬), shock, happy, yaw, walk
    update(t, o = {}) {
      t += seed * 1.37;
      root.visible = true;
      const br = Math.sin(t * 2.2);
      body.position.y = 0.02 * br; torso.scale.set(1 + 0.012 * br, 1, 1 + 0.012 * br);
      upper.rotation.x = 0.9 * (o.bow || 0) + 0.25 * (o.pet || 0);
      legs.forEach((l, i) => { l.rotation.x = (o.walk || 0) * 0.45 * Math.sin(t * 8 + i * Math.PI); });
      const pet = o.pet || 0;
      arms[1].rotation.set(o.wave ? -0.2 : -1.25 * pet + (pet ? 0.18 * Math.sin(t * 6) : 0), 0, o.wave ? 2.5 + 0.35 * Math.sin(t * 8) : 0.08 + 0.03 * br);
      arms[0].rotation.set(o.bow ? -0.4 * o.bow : 0, 0, -0.08 - 0.03 * br - (o.cheer ? 2.4 + 0.3 * Math.sin(t * 8) : 0));
      headG.rotation.set(-0.1 * (o.bow || 0) + 0.3 * pet + 0.04 * Math.sin(t * 1.7), (o.yaw ?? 0) + 0.15 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.1));
      hairBack.rotation.x = 0.05 + 0.05 * Math.sin(t * 1.6);
      side.forEach((s, i) => { s.rotation.z = (i ? -1 : 1) * 0.04 * Math.sin(t * 1.5 + i); });
      circ.material = GLOW;
      st.blink = (t % 3.1) < 0.12 && !o.shock && !o.happy; st.shock = !!o.shock; st.happy = !!o.happy; st.look = Math.sin(t * 0.7);
      const key = `${st.blink}${st.shock}${st.happy}${st.look.toFixed(2)}`;
      if (key !== lastKey) { drawAlienFace(faceTex.userData.g, st); faceTex.needsUpdate = true; lastKey = key; }
    },
  };
}
// 飞碟
const ufoSilver = std('#e8eefa', { metalness: 0.15, roughness: 0.3 }), ufoUnder = std('#c3b6ea', { roughness: 0.4 });
const domeMat = new THREE.MeshPhysicalMaterial({ color: '#9fe9ff', transparent: true, opacity: 0.75, roughness: 0.05, emissive: '#5fd0ff', emissiveIntensity: 0.35 });
const LIGHT_COLS = ['#ff7aa6', '#ffe27a', '#7af0ff', '#b79cff'].map(c => new THREE.MeshBasicMaterial({ color: c }));
const LIGHT_OFF = new THREE.MeshBasicMaterial({ color: '#8a8aa8' });
function makeUFO(shadow = true) {
  const root = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.5, 32), ufoSilver, shadow, false); root.add(disc);
  const under = mesh(new THREE.CylinderGeometry(3.2, 1.6, 0.45, 32), ufoUnder, shadow, false); under.position.y = -0.47; root.add(under);
  const dome = mesh(new THREE.SphereGeometry(1.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, false, false); dome.position.y = 0.25; root.add(dome);
  const lights = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(0.16, 12, 8), LIGHT_COLS[i % 4], false, false);
    l.position.set(Math.cos(a) * 3.0, -0.12, Math.sin(a) * 3.0); root.add(l); lights.push(l); }
  return { root, update(t) { root.visible = true; lights.forEach((l, i) => { l.material = ((i + Math.floor(t * 6)) % 3) ? LIGHT_COLS[i % 4] : LIGHT_OFF; }); } };
}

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
// 光芒背景 (第1年)
const raysTex = canvasTex(1024, 1024, (g, w, h) => {
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(255,224,190,0.85)' : 'rgba(255,190,200,0.55)';
    g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + 900 * Math.cos(a), 512 + 900 * Math.sin(a)); g.lineTo(512 + 900 * Math.cos(a + 0.14), 512 + 900 * Math.sin(a + 0.14)); g.fill(); }
});
const rays = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: raysTex, transparent: true, depthWrite: false }));
rays.position.set(0, 2, -8); scene.add(rays);
// 纯色台子 (科普/结尾)
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色/道具
const cat = makeDog(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const aliens = []; for (let i = 0; i < 14; i++) { const a = makeAlien(i); scene.add(a.root); aliens.push(a); }
const ufo = makeUFO(); scene.add(ufo.root);
const miniUfo = makeUFO(); miniUfo.root.scale.setScalar(0.3); scene.add(miniUfo.root);
const fleet = []; { const r = rng(77); for (let i = 0; i < 26; i++) { const u = makeUFO(false); scene.add(u.root);
  u.root.userData = { x: (r() - 0.5) * 34, y: 6 + r() * 9, z: -6 - r() * 22, s: 0.45 + r() * 0.5, ph: r() * 6 }; fleet.push(u); } }
const beam = mesh(new THREE.CylinderGeometry(0.7, 1.4, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#aef4ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), false, false);
scene.add(beam);
const setBeam = (x, z, y0, y1, r0 = 0.7, r1 = 1.4, op = 0.25) => { beam.visible = true; beam.position.set(x, (y0 + y1) / 2, z); beam.scale.set(r1 / 1.4, y1 - y0, r1 / 1.4); beam.material.opacity = op; };
// 王冠 (第100天) 挂在猫头上
const crown = new THREE.Group(); crown.position.set(0, 1.08, 0.08); cat.headPivot.add(crown);
{ const gold = std('#ffcf4a', { metalness: 0.4, roughness: 0.3, emissive: new THREE.Color('#ffb020'), emissiveIntensity: 0.25 });
  const band = box(0.7, 0.18, 0.6, gold, 0.03); crown.add(band);
  for (const [x, z] of [[-0.28, 0.24], [0, 0.24], [0.28, 0.24], [-0.28, -0.24], [0.28, -0.24]]) { const s = mesh(new THREE.ConeGeometry(0.09, 0.26, 4), gold); s.position.set(x, 0.2, z); crown.add(s); }
  const jew = mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: '#ff5f9e' }), false, false); jew.position.set(0, 0.02, 0.31); crown.add(jew); }
const throne = new THREE.Group(); scene.add(throne);
{ const c1 = box(2.0, 0.5, 1.8, '#c45cb0', 0.12); c1.position.y = 0.25; throne.add(c1);
  const c2 = box(1.8, 0.2, 1.6, '#ff9ec7', 0.1); c2.position.y = 0.6; throne.add(c2); }
const cans = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(), bm = std(['#fff6e8', '#ffe3b0', '#ffd0e0'][i % 3]);
  const bar = box(0.42, 0.09, 0.1, bm, 0.04); c.add(bar); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.065, 10, 8), bm); k.position.set(sx * 0.22, 0, sz * 0.045); c.add(k); }
  scene.add(c); cans.push(c); }
const ball = mesh(new THREE.SphereGeometry(0.17, 20, 14), std('#d8f04a', { roughness: 0.9 })); scene.add(ball);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const fur = makeSparkles(70, [6, 4, 4], '#ffe3ee', 0.7, 5, 0.05); scene.add(fur);
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const nightStars = makeSparkles(200, [80, 30, 10], '#ffffff', 2.2, 13, 0); nightStars.position.set(0, 8, -40); scene.add(nightStars);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, n0, n1, , , desc, side, when] = sc;
  if (!desc) return;
  const val = Math.round(lerp(n0, n1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('外星人数量', x, y, 46, '#fff', INK, 8, 'left');
  txt('N O R D I C S', x, y + 36, 20, INK, null, 0, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(val.toLocaleString('en-US'), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(val.toLocaleString('en-US')).width;
  txt('个', x + w + 12, y + 128, 40, '#fff', INK, 8, 'left');
  [`时间: ${when}`, `狗的待遇: ${desc}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 318, 220, 48, 24); ctx.fill();
  txt(isBack ? '只有你' : '越来越多', x + 110, y + 343, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.d30], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 64; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
function env(kind) {
  room.visible = kind === 'room'; outside.visible = kind === 'out' || kind === 'glow' || kind === 'dusk';
  rays.visible = kind === 'glow'; stage.visible = kind === 'void'; nightStars.visible = kind === 'dusk';
}
const drop = lt => -(1 - bounce(lt / 0.7)) * 5;   // 从天而降
let labels = [];
const L = (fn) => labels.push(fn);
const place = (a, x, z, ry, s = 0.85) => { a.root.position.set(x, 0, z); a.root.rotation.set(0, ry, 0); a.root.scale.setScalar(s); };

function setup(name, lt, dur, gt) {
  const p = lt / dur;
  person.root.visible = false; aliens.forEach(a => a.root.visible = false); fleet.forEach(u => u.root.visible = false);
  ufo.root.visible = false; miniUfo.root.visible = false; beam.visible = false; crown.visible = false; throne.visible = false;
  cans.forEach(c => c.visible = false); ball.visible = false; hearts.forEach(o => o.visible = false); fur.visible = false;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  hemi.color.set('#fff2f6'); hemi.intensity = 1.5; sun.intensity = 2.3;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0]; camera.fov = 30;
  const dropY = -drop(lt);
  const showHearts = (cx, cy, cz, spread = 1.4, t0 = 0.6) => hearts.forEach((h, i) => { h.visible = lt > t0; const u = (lt * 0.45 + i / 14) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), cy + u * 3, cz + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
  switch (name) {
    case 'title': {
      env('room'); setSky('#79b6f0', '#cfe6fb');
      cat.root.position.set(0.75, 0, 0.3); cat.root.rotation.y = -0.35;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2) });
      person.root.position.set(-0.95, 0, 0); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      miniUfo.update(gt); miniUfo.root.position.set(lerp(-3.5, 3.5, p), 4.3 + 0.2 * Math.sin(lt * 4), -1.5); miniUfo.root.rotation.z = 0.15;
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'd1': {
      env('room');
      const a = aliens[0]; place(a, 1.05, -0.4, -0.45);
      const land = smooth(clamp(lt / 1.1));
      a.root.position.y = 4.5 * (1 - land);
      a.update(lt, { wave: lt > 1.3, yaw: -0.2 });
      if (lt < 1.6) setBeam(1.05, -0.4, 0, 5.6, 0.7, 1.3, 0.3 * (1 - smooth((lt - 1.1) / 0.5)));
      cat.root.position.set(-0.05, 0, 0.7); cat.root.rotation.y = 0.55;
      cat.update(gt, { dropY, eyes: lt < 1.3 ? 'dot' : 'normal', pitch: -0.3, yaw: 0.25, tilt: 0.2 * Math.sin(lt * 2), look: 0.8, lookY: -0.6, ears: lt < 1.3 ? 0.5 : 0.2, mouth: lt > 1.3 && lt < 1.8 ? 'o' : 'tongue', wag: lt < 1.0 ? 0.6 : 3 });
      L(() => { const [x, y] = proj(a.headG, [0, 1.3, 0]); pill('传说中的“北欧外星人”', clamp(x, 300, 780), y - 20, 38, SKY, '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pop(lt < 1.3 ? '!' : '汪！', x, y, lt < 1.3 ? 100 : 70, PINK, lt < 1.3 ? lt - 0.5 : lt - 1.3); });
      camPos = [0.3, 2.6, 13.5]; camTgt = [0.4, 1.9, 0];
      break;
    }
    case 'd2': {
      env('room');
      const P = 1.1, ph = (lt % (2 * P)) / P, dirR = ph < 1, u = dirR ? ph : ph - 1;   // 球在两个外星人之间来回飞
      const ax = -0.75, bx = 1.8, bxz = [ax, bx];
      const x0 = dirR ? ax + 0.3 : bx - 0.3, x1 = dirR ? bx - 0.3 : ax + 0.3;
      ball.visible = true; ball.position.set(lerp(x0, x1, u), 2.2 + 1.8 * Math.sin(Math.PI * u), 0.2); ball.rotation.set(lt * 8, lt * 6, 0);
      cat.root.position.set(0.5, 0, 0.6); cat.root.rotation.y = 0.0;
      const follow = clamp((ball.position.x - 0.5) / 1.6, -1, 1);
      cat.update(gt, { dropY, hop: 0.6, eyes: 'normal', yaw: -0.7 * follow, pitch: -0.45, look: follow, lookY: -1, mouth: 'tongue', wag: 3.5, ears: 0.3 });
      place(aliens[0], ax, -0.2, 0.65); aliens[0].update(lt, { pet: dirR && u < 0.25 ? 1 : 0.2, happy: true, yaw: 0.3 });
      place(aliens[1], bx, -0.2, -0.65); aliens[1].update(lt, { pet: !dirR && u < 0.25 ? 1 : 0.2, happy: true, yaw: -0.3 });
      fur.visible = true; fur.position.set(0.5, 0.6, 0.6);
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.7, 0]); pop('再来！', x, y, 64, MINT, lt - 0.8); });
      camPos = [0.4, 2.6, 14.5]; camTgt = [0.5, 1.8, 0];
      break;
    }
    case 'd3': {
      env('out'); setSky('#6fb0ee', '#d4e9fb');
      const hy = 1.1 + 0.25 * Math.sin(lt * 3) + 0.6 * smooth(p);
      miniUfo.update(gt); miniUfo.root.position.set(0.5, hy, 0.6); miniUfo.root.rotation.set(0.08 * Math.sin(lt * 2), lt * 0.6, 0.06 * Math.sin(lt * 2.6));
      cat.root.position.set(0.5, hy + 0.1, 0.6); cat.root.scale.setScalar(0.8); cat.root.rotation.y = 0.2 * Math.sin(lt * 1.5);
      cat.update(gt, { dropY: dropY * 0.6, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.8), tilt: 0.15, ears: 0.5 + 0.3 * Math.sin(lt * 7) });
      [[-1.5, -1.6, 0.5], [-0.4, -2.4, 0.2], [1.5, -2.4, -0.2], [2.6, -1.6, -0.5]].forEach(([x, z, ry], i) => {
        place(aliens[i], x, z, ry); aliens[i].update(lt, { cheer: i % 2 === 0, wave: i % 2 === 1, happy: true }); });
      L(() => { const [x, y] = proj(miniUfo.root, [0, -1.5, 0]); pill('飞碟遛狗中', x, y + 40, 44, PINK, '#fff', lt - 0.6); });
      camPos = [0.5, 2.6, 9.5]; camTgt = [0.5, 2.0, 0]; camera.fov = 46;
      break;
    }
    case 'd7': {
      env('out'); setSky('#6fb0ee', '#d4e9fb');
      cat.root.position.set(-0.3, 0, 0.6); cat.root.rotation.y = 0.9;
      cat.update(gt, { dropY, eyes: 'happy', yaw: -0.2 + 0.2 * Math.sin(lt * 1.2), tilt: 0.1, wag: 3 });
      for (let i = 0; i < 8; i++) {
        const a = aliens[i], step = smooth(clamp((lt % 1.5) / 0.4)) * 0.0;
        place(a, 1.05 + i * 0.55, 0.2 - i * 1.5 + step, -1.2 + i * 0.06);
        a.update(lt, { pet: i === 0 ? 0.6 + 0.4 * Math.sin(lt * 5) : 0, happy: i === 0, walk: i ? 0.15 : 0, yaw: i ? 0.2 * Math.sin(lt + i) : 0.2 });
      }
      cans.forEach((c, i) => { c.visible = true; const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, col = [0, 1, 2, 3, 0, 1, 2, 0, 1, 0][i];
        c.position.set(-1.9 + col * 0.36 + row * 0.18, 0.07 + row * 0.15, 0.7); c.rotation.y = 0.3; });
      L(() => { const [x, y] = proj(aliens[7].headG, [0, 1.3, 0]); pill('第8位：已排队2小时', clamp(x, 250, 830), y - 10, 34, LAV, '#fff', lt - 0.9); });
      L(() => pill('← 排队摸狗', 760, 960, 40, PINK, '#fff', lt - 0.5));
      L(() => { const [x, y] = proj(cans[9], [0, 0.4, 0]); pop('骨头贡品', x, y, 46, GOLD, lt - 1.4); });
      camPos = [0.6, 3.0, 10.0]; camTgt = [0.9, 1.9, -2.5]; camera.fov = 48;
      break;
    }
    case 'd30': {
      env('dusk'); setSky('#4a3f9a', '#ff9fbf'); hemi.color.set('#e6dcff'); sun.intensity = 1.6;
      fleet.forEach((u, i) => { const d = u.root.userData; u.update(gt + i); const arrive = smooth(clamp((lt - i * 0.04) / 1.2));
        u.root.position.set(d.x + (1 - arrive) * 30 * (i % 2 ? 1 : -1), d.y + 0.3 * Math.sin(lt * 2 + d.ph), d.z); u.root.scale.setScalar(d.s); u.root.rotation.set(0.15, lt * 0.5, 0.06 * Math.sin(lt + d.ph)); });
      ufo.update(gt); ufo.root.position.set(0.4, 5.6 + 0.15 * Math.sin(lt * 2), -2); ufo.root.scale.setScalar(0.9); ufo.root.rotation.set(0.2, lt * 0.4, 0);
      setBeam(0.4, -0.6, 0, 5.4, 0.7, 1.9, 0.16 + 0.05 * Math.sin(lt * 8));
      cat.root.position.set(0.4, 0, 0.4); cat.root.rotation.y = 0.2;
      cat.update(gt, { dropY, eyes: lt > 1.0 ? 'happy' : 'normal', pitch: lt > 1.0 ? -0.75 : -0.45, yaw: 0.2 * Math.sin(lt * 1.5), look: 0.3 * Math.sin(lt * 2), lookY: -1, mouth: lt > 1.0 ? 'o' : 'tongue', ears: 0.4 });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.8, 0.4]); pop('嗷呜～', x + 60, y - 20, 64, LAV, lt - 1.1); });
      person.root.position.set(-1.6, 0, -0.2); person.root.rotation.y = 0.3; person.update(lt, { shock: true, headYaw: 0.3 });
      L(() => pill('小区上空 禁止停飞碟', 700, 960, 40, '#e8587e', '#fff', lt - 0.9));
      camPos = [0, 1.7, 9.5]; camTgt = [0.3, 3.0, 0]; camera.fov = 50;
      break;
    }
    case 'd100': {
      env('glow'); setSky('#f6a0b8', '#ffd2a8');
      rays.rotation.z = lt * 0.15;
      throne.visible = true; throne.position.set(0.4, 0, 0);
      crown.visible = true; crown.position.y = 1.08 + 2.5 * (1 - bounce(clamp((lt - 0.3) / 0.8)));
      cat.root.position.set(0.4, 0.7, 0.1); cat.root.scale.setScalar(0.9);
      cat.update(gt, { dropY, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.6), tilt: 0.1 * Math.sin(lt * 2.1), pitch: -0.1 });
      for (let i = 0; i < 12; i++) {
        const side = i < 6 ? -1 : 1, k = i % 6, x = 0.4 + side * (1.9 + (k % 3) * 1.15), z = -0.6 - Math.floor(k / 3) * 2.0 + (k % 3) * 0.4;
        place(aliens[i], x, z, -side * 0.9 + 0.1 * side, 0.75);
        aliens[i].update(lt, { bow: 0.5 + 0.5 * Math.sin(lt * 4 + (k % 2) * Math.PI), happy: true });
      }
      fleet.forEach((u, i) => { if (i > 10) return; const d = u.root.userData; u.update(gt + i); u.root.position.set(d.x, d.y + 2 + 0.3 * Math.sin(lt * 2 + d.ph), d.z - 6); u.root.scale.setScalar(d.s); u.root.rotation.set(0.15, lt * 0.5, 0); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 2.0, 0]); pill('银河系第一好狗', x, y - 30, 48, GOLD, '#fff', lt - 1.0); });
      camPos = [0.2, 2.8, 9.5]; camTgt = [0.4, 2.1, 0]; camera.fov = 48;
      break;
    }
    case 'why': {
      env('void'); setSky('#a98ae0', '#d8c6f6'); stage.material.color.set('#c7b2f0');
      const a = aliens[0]; place(a, 0.95, -0.3, -0.35, 0.8); a.update(lt, { yaw: -0.25 });
      cat.root.position.set(-0.35, 0, 0.6); cat.root.rotation.y = 0.45 + 0.2 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY, eyes: 'normal', yaw: 0.3, pitch: -0.2, tilt: 0.15 * Math.sin(lt * 1.9), look: 0.7 });
      ['起源：1950年代UFO“接触者”讲的故事', '样子：高个、金发、蓝眼，像北欧人', '证据：至今没有任何科学证据', '狗：没见过，但先摇尾巴再说']
        .forEach((s, i) => L(() => pill(s, 540, 250 + i * 104, 36, i === 2 ? '#ffe14a' : '#ffffff', INK, lt - 0.3 - i * 0.75)));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pop('?', x, y, 100, LAV, lt - 3.4); });
      camPos = [0, 3.2, 17]; camTgt = [0.3, 2.7, 0];
      break;
    }
    case 'back': {
      env('room');
      const w = clamp(lt / 3.0);
      cat.root.position.set(lerp(-1.1, 0.25, smooth(w)), 0, lerp(0.8, 0.4, w)); cat.root.rotation.y = 0.9 - 0.4 * w;
      cat.update(gt, { eyes: 'happy', walk: w < 1 ? 1 : 0, hop: w >= 1 ? 0.4 : 0, yaw: -0.3 - 0.2 * w, pitch: -0.25 * w, ears: 0.2, wag: 3.5 });
      person.root.position.set(1.3, 0, -0.2); person.root.rotation.y = -0.7; person.update(lt, { headYaw: 0.3, reach: w >= 1 });
      miniUfo.update(gt); miniUfo.root.position.set(lerp(1.2, 4.5, smooth(clamp(lt / 2))), 4.6 + 1.5 * smooth(clamp(lt / 2)), -2.4); miniUfo.root.visible = lt < 2.2;
      showHearts(0.4, 1, 0.5, 1.6, 1.0);
      hemi.color.set('#ffe6d6');
      break;
    }
    case 'end': {
      env('void'); setSky('#f597bc', '#ffd0e0'); stage.material.color.set('#f9b6cd');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      miniUfo.update(gt); miniUfo.root.position.set(1.6 * Math.sin(lt * 0.9), 4.2 + 0.2 * Math.sin(lt * 3), -1.5); miniUfo.root.rotation.z = 0.2 * Math.cos(lt * 0.9);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  return { camPos, camTgt };
}

const SHAKE = { d1: 0.02, d30: 0.05, d100: 0.035 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(...camTgt);
  clouds.forEach((c, k) => { c.position.x = -20 + k * 5 + ((gt * c.userData.sp) % 10); });
  for (const s of [sparkRoom, petals, fur, nightStars]) s.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('假如北欧外星人', 0, -55, 74, INK); txt('每天都来你家撸狗', 0, 50, 78, '#2f8fd0'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    ctx.globalAlpha = smooth(lt / 0.8);
    txt('宇宙那么大', 540, 560, 76, '#ffffff', '#c23f74', 12);
    txt('它只等你一个人回家', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你相信有外星人吗？评论区 ↓', 540, 800, 52, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
    if (lt > 1.2) { const s = 1 + 0.08 * Math.sin(lt * 6); ctx.save(); ctx.translate(540, 1000); ctx.scale(s, s); ctx.drawImage(heartTex.image || heartTex.userData.canvas, -70, -70, 140, 140); ctx.restore(); }
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
