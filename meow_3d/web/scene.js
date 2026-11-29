// 《假如你家猫每分钟叫一次》 3D 版 — three.js 场景 + 2D 字幕/气泡层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, rbox, heartTex, makeSparkles,
         makeCat, makePerson, makeMom, drawFace } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '喵');

// ------------------------------------------------------------------ 时间线 (段落时长和每一声“喵”都在 timeline.json, 配乐也读它)
const TL = await (await fetch('../timeline.json')).json();
// 每段: 字幕, 英文, HUD
const META = {
  title: ['', '', null],
  morning: ['07:00 第1声：喵！\n闹钟还没响，它先响了', '7:00 AM — Meow #1. It goes off before the alarm does.',
    { l1: '时间 07:00', l2: '猫: 起床！', p0: 100, p1: 95, n: [0, 1] }],
  breakfast: ['08:00 已经叫了60声\n喂了饭，它还在叫', '8:00 AM — 60 meows. Fed it. Still meowing.',
    { l1: '时间 08:00', l2: '猫: 饭！饭！饭！', p0: 95, p1: 85, n: [1, 60] }],
  meeting: ['12:00 第300声\n整个会议都听见了', 'Noon — Meow #300. The whole meeting heard it.',
    { l1: '时间 12:00', l2: '猫: 看我！看我！', p0: 85, p1: 60, n: [60, 300] }],
  door: ['18:00 第660声\n一开门，它叫得更大声', '6 PM — Meow #660. Open the door and it gets louder.',
    { l1: '时间 18:00', l2: '猫: 你去哪了！', p0: 60, p1: 45, n: [300, 660] }],
  night: ['凌晨03:00 第1200声\n它精神得很，我快不行了', '3 AM — Meow #1200. It\'s wide awake. I\'m falling apart.',
    { l1: '时间 03:00', l2: '猫: 陪我玩！', p0: 45, p1: 15, n: [660, 1200] }],
  flood: ['一天1440声\n我终于崩溃了', '1,440 meows a day. I finally lose it.',
    { l1: '时间 一整天', l2: '猫: 喵喵喵喵喵！', p0: 15, p1: 0, n: [1200, 1440] }],
  why: ['成年猫之间很少喵喵叫\n“喵”几乎是专门说给人听的', 'Adult cats rarely meow at each other — meowing is mostly meant for us.', null],
  comfort: ['那天我心情很差，一个人坐在地上\n它走过来，轻轻“喵”了一声', 'One bad night I sat alone on the floor. It came over and gave one soft meow.',
    { l1: '时间 21:00', l2: '这一声: 我在这儿', bar: '我的心情', p0: 15, p1: 100, n: [1440, 1441], pill: '+1 声安慰', pillCol: '#2ea47c', good: true }],
  end: ['', '', null],
};
const SCENES = TL.scenes.map(([name, d]) => { const [cap, en, hud] = META[name]; return [d, name, hud ? hud.n[0] : 0, hud ? hud.n[1] : 0, cap, en, hud]; });
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const MEOWS = TL.meows;   // [段名, 段内时间, 大小]
const lastMeow = (name, lt) => { let a = 99, sz = 1; for (const [n, t, s] of MEOWS) if (n === name && lt >= t && lt - t < a) { a = lt - t; sz = s; } return [a, sz]; };
const DANMAKU = ['我家猫就是这样', '凌晨三点实锤', '喵喵喵喵', '开会被猫打断+1', '吵死了但好可爱', '它在叫你啊', '一天1440声哈哈哈',
  '我家那只叫得更多', '耳朵要聋了', '原来喵是叫给人听的', '心疼主人', '猫：我没错', '听懂了吗', '喵！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', CORAL = '#ef7a5c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.003, maxblur: 0.012 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#9fb4ff', 0, 14, 1.2); moon.position.set(1.7, 3.4, -2.2); scene.add(moon);
const lampLight = new THREE.PointLight('#ffc98a', 0, 9, 1.5); lampLight.position.set(0, 3.9, -1.2); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家: 粉紫墙 + 焦糖木地板, 窗外马卡龙小城, 门, 餐桌
const room = new THREE.Group(); scene.add(room);
let glassMat, door, curtains = [], lampShade, blanket, laptopTex, laptop;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const skirting = box(16, 0.2, 0.06, '#fff0f5', 0.02); skirting.position.set(0, 0.1, -3.36); room.add(skirting);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat); glass.position.set(1.7, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.7, 4.2], [2.7, 0.16, 1.7, 2.2], [0.16, 2.1, 0.43, 3.2], [0.16, 2.1, 2.97, 3.2], [0.1, 1.9, 1.7, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 窗帘 (会飘)
  for (const x of [0.15, 3.25]) {
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.6, 0.08, '#fff0c9', 0.04); c.position.y = -1.3; piv.add(c);
    const s = box(0.52, 0.12, 0.1, '#f6c453', 0.03); s.position.y = -1.6; piv.add(s);
    curtains.push(piv);
  }
  const rod = box(3.7, 0.07, 0.07, '#c98a5e', 0.03); rod.position.set(1.7, 4.5, -3.2); room.add(rod);
  // 门 (左边, 可以打开)
  const frame = box(1.45, 3.1, 0.1, '#ffffff', 0.03); frame.position.set(-2.35, 1.55, -3.37); room.add(frame);
  const doorPiv = new THREE.Group(); doorPiv.position.set(-2.95, 0, -3.3); room.add(doorPiv);
  const d = box(1.2, 2.9, 0.1, '#c98a5e', 0.04); d.position.set(0.6, 1.45, 0); doorPiv.add(d);
  for (const y of [0.85, 2.05]) { const p = box(0.85, 0.85, 0.04, '#b37548', 0.03); p.position.set(0.6, y, 0.06); doorPiv.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#f6c453', { metalness: 0.4, roughness: 0.4 })); knob.position.set(1.05, 1.4, 0.1); doorPiv.add(knob);
  const doorSky = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.9), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); doorSky.position.set(-2.35, 1.45, -3.36); room.add(doorSky);
  door = doorPiv;
  // 墙上全家福
  const photo = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fff8ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#bfe3ff'; g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#9ed59a'; g.fillRect(14, 140, w - 28, 46);
    const fig = (x, s, c, hc) => { g.fillStyle = c; g.fillRect(x - 18 * s, 150 - 70 * s, 36 * s, 60 * s); g.fillStyle = '#f7d3bd'; g.fillRect(x - 15 * s, 150 - 104 * s, 30 * s, 30 * s); g.fillStyle = hc; g.fillRect(x - 17 * s, 150 - 110 * s, 34 * s, 10 * s); };
    fig(96, 1.15, '#ef8a74', '#4a2f28'); fig(156, 0.8, '#ff7fae', '#6b4134');
    g.drawImage(heartTex.userData.canvas, 108, 20, 44, 44);
  });
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.78), new THREE.MeshStandardMaterial({ map: photo })); ph.position.set(-0.65, 3.55, -3.37); room.add(ph);
  const pf = box(1.12, 0.9, 0.05, '#ffffff', 0.02); pf.position.set(-0.65, 3.55, -3.39); room.add(pf);
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.0, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.88 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  // 床 (沿 x 方向, 靠后墙, 窗户下面)
  const frameB = box(3.7, 0.42, 1.55, '#c98a5e', 0.06); frameB.position.set(0.95, 0.25, -2.45); room.add(frameB);
  const head = box(0.14, 1.35, 1.55, '#b37548', 0.06); head.position.set(-0.95, 0.68, -2.45); room.add(head);
  const mat = box(3.55, 0.2, 1.42, '#fffaf5', 0.08); mat.position.set(0.97, 0.6, -2.45); room.add(mat);
  const pillow = box(0.55, 0.2, 0.95, '#ffffff', 0.1); pillow.position.set(-0.55, 0.8, -2.5); room.add(pillow);
  const quilt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9b3f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (let y = 16; y < h; y += 48) for (let x = 16 + (y / 48 % 2) * 24; x < w; x += 48) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
  quilt.wrapS = quilt.wrapT = THREE.RepeatWrapping; quilt.repeat.set(2, 1);
  blanket = mesh(rbox(1, 1, 1, 0.08), std('#ffffff', { map: quilt })); room.add(blanket);
  // 书桌 + 笔记本电脑 (屏幕朝向站在桌后的我)
  const desk = box(1.5, 0.1, 0.8, '#fff2e0', 0.04); desk.position.set(2.2, 1.25, 0.35); room.add(desk);
  for (const [x, z] of [[1.55, 0.65], [2.85, 0.65], [1.55, 0.05], [2.85, 0.05]]) { const l = box(0.08, 1.2, 0.08, '#c98a5e', 0.03); l.position.set(x, 0.6, z); room.add(l); }
  laptop = new THREE.Group(); laptop.position.set(2.15, 1.3, 0.3); room.add(laptop);
  const lb = box(0.66, 0.035, 0.44, '#d9c8f2', 0.015); laptop.add(lb);
  const scrG = new THREE.Group(); scrG.position.set(0, 0.02, 0.21); scrG.rotation.x = 0.22; laptop.add(scrG);
  const shell = box(0.66, 0.46, 0.03, '#d9c8f2', 0.015); shell.position.y = 0.23; scrG.add(shell);
  laptopTex = canvasTex(400, 270, () => {});
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshBasicMaterial({ map: laptopTex })); disp.rotation.y = Math.PI; disp.position.set(0, 0.23, -0.017); scrG.add(disp);
  const mug = mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 16), std('#ff9fbf')); mug.position.set(2.75, 1.38, 0.15); room.add(mug);
  // 吊灯
  const cord = box(0.03, 0.9, 0.03, '#6b4134', 0.01); cord.position.set(0, 4.55, -1.35); room.add(cord);
  lampShade = mesh(new THREE.ConeGeometry(0.42, 0.4, 8, 1, true), std('#ffd27a', { side: THREE.DoubleSide, emissive: new THREE.Color('#ffb84d'), emissiveIntensity: 0.2 }));
  lampShade.position.set(0, 3.95, -1.35); room.add(lampShade);
  const bulb = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff2c4' }), false, false); bulb.position.set(0, 3.8, -1.35); room.add(bulb);
}
// 饭菜热气
const steamTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const steam = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.6 })); scene.add(s); steam.push(s); }
function doSteam(t, srcs) {
  steam.forEach((s, i) => {
    const src = srcs[i % srcs.length]; if (!src) { s.visible = false; return; }
    const u = (t * 0.5 + i / steam.length * 2) % 1; s.visible = true;
    s.position.set(src[0] + 0.08 * Math.sin(t * 3 + i), src[1] + u * 0.8, src[2]);
    s.scale.setScalar(0.12 + u * 0.25); s.material.opacity = 0.55 * Math.sin(Math.PI * u);
  });
}
// 妈妈留在桌上的一碗饭 (盖着盘子) + 便利贴
const leftBowl = new THREE.Group(); leftBowl.position.set(0.45, 1.33, -0.95); scene.add(leftBowl);
{ const b = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.17, 24), std('#ffffff')); b.position.y = 0.085; leftBowl.add(b);
  const lid = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24), std('#7fb6ec')); lid.position.y = 0.19; leftBowl.add(lid);
  const st = box(0.16, 0.16, 0.01, '#ffe680', 0.005); st.position.set(0.05, 0.2, 0.08); st.rotation.x = -1.2; leftBowl.add(st); }
// 猫碗 + 猫粮
const catBowl = mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.14, 24), std('#7fb6ec')); catBowl.position.set(0.45, 0.07, 0.35); scene.add(catBowl);
const kib = []; for (let i = 0; i < 14; i++) { const k = mesh(rbox(0.05, 0.04, 0.05, 0.015), std(['#e8a060', '#c87a3c', '#f2b46e'][i % 3]), false, false); scene.add(k); kib.push(k); }
const kibPile = mesh(new THREE.SphereGeometry(0.18, 12, 8), std('#d9935a')); kibPile.scale.y = 0.4; kibPile.position.set(0.45, 0.13, 0.35); scene.add(kibPile);
function drawCall(t, catOn) {   // 视频会议画面
  const g = laptopTex.userData.g, w = 400, h = 270;
  g.fillStyle = '#2d2240'; g.fillRect(0, 0, w, h);
  const tiles = [[6, 6], [203, 6], [6, 138], [203, 138]], cols = ['#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  tiles.forEach(([x, y], i) => {
    g.fillStyle = cols[i]; g.fillRect(x, y, 191, 126);
    if (i === 3) {
      if (catOn) { g.save(); g.translate(x + 20, y + 4); g.scale(0.29, 0.27); g.fillStyle = '#fde0e9'; g.fillRect(0, 0, 520, 440); const cr = g.clearRect; g.clearRect = () => {}; drawFace(g, { open: 1, eyes: 'normal', look: 0, lookY: 0, shine: 1, mouth: 'o' }); g.clearRect = cr; g.restore(); }
      else { g.fillStyle = '#f7d3bd'; g.fillRect(x + 70, y + 30, 50, 50); g.fillStyle = '#6b4134'; g.fillRect(x + 64, y + 22, 62, 18); }
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, y + 106, 50, 20); g.fillStyle = '#fff'; g.font = `14px ${FONT}`; g.fillText('我', x + 8, y + 121);
      return;
    }
    g.fillStyle = '#f7d3bd'; g.fillRect(x + 70, y + 30, 50, 50); g.fillStyle = ['#3e2a26', '#222', '#8a5a3a'][i]; g.fillRect(x + 66, y + 22, 58, 14);
    g.fillStyle = '#222'; g.fillRect(x + 80, y + 50, 6, 6); g.fillRect(x + 104, y + 50, 6, 6);
    if (catOn) { g.fillStyle = '#ffffff'; g.font = `bold 40px ${FONT}`; g.fillText(['？', '哈哈', '猫！'][i], x + 120, y + 60 + 6 * Math.sin(t * 8 + i)); }
  });
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCat(); scene.add(cat.root); cat.faceOff = new THREE.Vector3(0, 0.45, 0.6);
const girl = makePerson(); scene.add(girl.root);
const mom = makeMom(); scene.add(mom.root);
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
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, stroke = '#ffffff') { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, stroke, 10); }
// 说话气泡: 尾巴指向说话的人 (tx, ty); 弹出时放大回弹, 之后轻轻浮动
function bubble(s, x, y, tx, ty, size, bg, fg, age, fade = 1, avoidHud = true) {
  if (age < 0 || fade <= 0) return;
  const k = back(age / 0.32); y += 7 * Math.sin(age * 3.2);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const left = avoidHud && y < 680 ? 380 : 40;   // 别压住左上角的 HUD
  const bx = clamp(x, left + w / 2, W - 40 - w / 2) - x;
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(bx - w / 2 + 6, -h / 2 + 8, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  const ax = clamp((tx - x) / k, bx - w / 2 + 40, bx + w / 2 - 40), ay = clamp((ty - y) / k, h / 2 + 24, h / 2 + 46);
  ctx.beginPath(); ctx.roundRect(bx - w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 22, h / 2 - 4); ctx.lineTo(lerp(ax, ax + (ax > bx ? 30 : -30), 0.5), Math.min(ay, h / 2 + 46)); ctx.lineTo(ax + 22, h / 2 - 4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ax - 22, h / 2 - 2); ctx.lineTo(lerp(ax, ax + (ax > bx ? 30 : -30), 0.5), Math.min(ay, h / 2 + 46)); ctx.lineTo(ax + 22, h / 2 - 2); ctx.stroke();
  txt(s, bx, 3, size, fg);
  ctx.restore();
}
function note(a, b, x, y, age) {   // 黄色便利贴, 手写感
  if (age < 0) return;
  const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 2.5)); ctx.rotate(-0.05); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.fillRect(-250, -82, 510, 180);
  ctx.fillStyle = '#ffe680'; ctx.fillRect(-260, -95, 510, 180);
  ctx.fillStyle = 'rgba(255,150,180,0.7)'; ctx.fillRect(-60, -110, 120, 30);
  txt(a, -5, -25, 44, '#6b4134'); txt(b, 150, 45, 38, '#6b4134'); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const headOf = p => p.headG ? proj(p.headG, [0, 1.15, 0]) : proj(p.headPivot, [0, 1.6, 0]);
function say(who, s, age, opt = {}) {   // 在角色头顶出气泡
  L(() => {
    const [hx, hy] = headOf(who);
    const x = hx + (opt.dx || 0), y = clamp(hy - 90 + (opt.dy || 0), 190, 1300);
    bubble(s, x, y, hx, hy, opt.size || 50, opt.bg || '#ffffff', opt.fg || INK, age, opt.fade ?? 1);
  });
}

function drawHUD(sc, lt, dur) {
  const [, name, n0, n1, , , hud] = sc;
  if (!hud) return;
  const k = smooth(clamp(lt / (dur * 0.8)));
  const v = Math.round(lerp(n0, n1, k)), pat = Math.round(lerp(hud.p0, hud.p1, k));
  const x = 34, y = 250;
  txt(hud.title || '今日喵声', x, y, 46, '#fff', INK, 8, 'left');
  txt(hud.sub || 'MEOWS TODAY', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  const vs = hud.cap && v >= hud.cap ? `${hud.cap}+` : String(v);
  txt(vs, x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  txt('声', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [hud.l1 || `妈: ${hud.q}`, hud.l2 || `我: ${hud.a}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  // 耐心条
  const by = y + 266;
  txt(hud.bar || '主人精力', x, by, 28, '#fff', INK, 6, 'left');
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, by + 22, 240, 26, 13); ctx.fill();
  const col = hud.good ? MINT : pat > 60 ? '#5cc98a' : pat > 30 ? '#f6c453' : '#ef4f5f';
  if (pat > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 3, by + 25, Math.max(20, 234 * pat / 100), 20, 10); ctx.fill(); }
  txt(`${pat}%`, x + 254, by + 35, 26, '#fff', INK, 6, 'left');
  const pc = hud.pillCol || '#e8587e', ps = hud.pill || `+${n1 - n0} 声喵`;
  ctx.font = `30px ${FONT}`; const pw = ctx.measureText(ps).width + 40;
  const pk = back(clamp(lt / 0.4));
  ctx.save(); ctx.translate(x + pw / 2, by + 95); ctx.scale(pk, pk);
  ctx.fillStyle = pc; ctx.beginPath(); ctx.roundRect(-pw / 2, -24, pw, 48, 24); ctx.fill();
  txt(ps, 0, 0, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2d48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.flood] + 0.4, end = STARTS[IDX.flood] + 3.15;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 120 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
// ------------------------------------------------------------------ 镜头语言工具
// 每段由若干“镜头”组成 (段内硬切, 段间白闪). 镜头: { pos, tgt, pos1?, tgt1? (推/移), fov, fov1?, roll (荷兰角),
//   focus (对焦点, 景深), ap (光圈, 0=不虚化), hand (手持晃动强度), ease }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function faceP(ch) { ch.root.updateMatrixWorld(true); return (ch.headG || ch.headPivot).localToWorld(ch.faceOff ? ch.faceOff.clone() : V(0, 0.42, 0.3)); }
const fwdOf = (ch, yaw = 0) => { const a = ch.root.rotation.y + yaw; return V(Math.sin(a), 0, Math.cos(a)); };
// 近景/特写: 从角色正面偏 yaw 角拍; 竖屏里把脸放在上三分线
function CU(ch, dist, yaw = 0.3, lift = 0.05) {
  const f = faceP(ch);
  return { pos: f.clone().addScaledVector(fwdOf(ch, yaw), dist).add(V(0, lift, 0)), tgt: f.clone().add(V(0, -0.085 * dist, 0)), focus: f };
}
// 过肩: 机位在 a 的肩后, 看向 b
function OTS(a, b, side = 1, back = 2.4, lift = 0.95) {
  const fa = faceP(a), fb = faceP(b), d = fa.clone().sub(fb).setY(0).normalize(), perp = V(d.z, 0, -d.x);
  return { pos: fa.clone().addScaledVector(d, back).addScaledVector(perp, side * 0.8).add(V(0, lift, 0)), tgt: fb.clone().add(V(0, -0.45, 0)), focus: fb, fov: 32 };
}
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);   // 让角色转向某点
let LT = 0, DUR = 1;
function shots(list) {
  let k = list.length - 1; while (k > 0 && LT < list[k][0]) k--;
  const t0 = list[k][0], t1 = k + 1 < list.length ? list[k + 1][0] : DUR;
  const s = { fov: 30, roll: 0, ap: 0, hand: 1, ...list[k][1]() };
  s.u = clamp((LT - t0) / (t1 - t0)); s.st = LT - t0; s.first = k === 0;
  return s;
}

let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const BLANKET = { flat: [[1.55, 0.74, -2.45], [2.3, 0.12, 1.46]], lying: [[1.25, 1.25, -2.45], [2.9, 1.3, 1.5]], sitting: [[0.8, 0.88, -2.3], [1.7, 0.42, 1.36]] };
const setBlanket = k => { blanket.position.set(...BLANKET[k][0]); blanket.scale.set(...BLANKET[k][1]); };
// “喵”的视觉: 嘴边一圈圈声波 + 弹出来的“喵！”
function meowFX(name, lt, scale = 1) {
  MEOWS.forEach(([n, t, sz], k) => {
    const a = lt - t; if (n !== name || a < 0 || a > 0.9) return;
    L(() => {
      const [x, y] = proj(cat.headPivot, [0, 0.3, 0.7]);
      ctx.save(); ctx.lineCap = 'round';
      for (let j = 0; j < 3; j++) {
        const u = a - j * 0.1; if (u < 0) continue;
        const r = (40 + u * 380) * sz * scale; ctx.globalAlpha = clamp(1 - u / 0.8);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
        ctx.strokeStyle = '#ff7aa8'; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.restore();
      const dir = k % 2 ? 1 : -1;
      pop(sz > 1.25 ? '喵——！' : sz < 0.7 ? '喵…' : '喵！', clamp(x + dir * 150 * scale, 160, 920), clamp(y - 170 * scale - a * 80, 200, 1400), Math.max(58, 80 * sz * scale), sz < 0.7 ? '#b06a9a' : '#ff4f8b', a, '#ffffff');
    });
  });
}

function setup(name, lt, dur, gt) {
  LT = lt; DUR = dur;
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false; mom.root.visible = false;
  hearts.forEach(h => h.visible = false); steam.forEach(s => s.visible = false); leftBowl.visible = false;
  kib.forEach(k => k.visible = false); kibPile.visible = false; catBowl.visible = true;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(0.55);
  girl.root.rotation.set(0, 0, 0);
  sun.color.set('#fff0e0'); hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; lampLight.intensity = 0; moon.intensity = 0;
  glassMat.color.set('#ffffff'); lampShade.material.emissiveIntensity = 0.2;
  setSky('#79b6f0', '#cfe6fb'); setBlanket('flat');
  door.rotation.y = 0;
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 + 0.03 * Math.sin(gt * 1.7 + i); });
  drawCall(gt, false);
  const catAt = (x, y, z, ry, sc = 0.55) => { cat.root.position.set(x, y, z); cat.root.rotation.y = ry; cat.root.scale.setScalar(sc); };
  const girlAt = (x, z, ry) => { girl.root.position.set(x, 0, z); girl.root.rotation.y = ry; };
  const [ma, msz] = lastMeow(name, lt), meowing = ma < 0.32;
  const catFace = (o = {}) => ({ mouth: meowing ? 'o' : 'w', pitch: (meowing ? -0.3 * Math.min(1.3, msz) : 0) + (o.pitch || 0), ...o, ...(meowing ? { mouth: 'o' } : {}) });
  const lie = (x, o) => { girlAt(x, -2.5, 0); girl.update(lt, { y: 1.2, ...o }); girl.root.rotation.z = Math.PI / 2; };
  let S;
  switch (name) {
    case 'title': {
      girlAt(1.0, -0.5, -0.35); girl.update(lt, { wave: true, expr: 'happy' });
      catAt(-0.2, 0, 0.6, 0.3, 0.6); cat.update(gt, catFace({ hop: 1, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) }));
      meowFX(name, lt);
      S = shots([[0, () => ({ pos: V(0, 4.6, 17), pos1: V(0, 3.2, 15.5), tgt: V(0, 2.4, -0.6), tgt1: V(0, 1.8, -0.6) })]]);
      break;
    }
    case 'morning': {  // 清晨暖光. 远景: 熟睡的我 → 猫的特写: 第一声“喵” → 我的特写: 眼睛猛地睁开
      setSky('#ffb48a', '#ffe6c4'); hemi.color.set('#ffe8d8'); hemi.intensity = 1.3; sun.color.set('#ffcf9a'); glassMat.color.set('#ffd9b8');
      setBlanket('lying');
      const awake = lt > 2.3;
      lie(2.1, { sleep: !awake, expr: !awake ? 'smile' : lt < 2.65 ? 'shock' : 'annoyed', talk: lt > 2.75 && lt < 3.2 });
      catAt(0.1, 0.7, -1.95, -0.9, 0.5); cat.update(gt, catFace({ yaw: -0.3, look: -0.6 }));
      meowFX(name, lt, 0.9);
      S = shots([
        [0, () => ({ pos: V(0.7, 2.7, 5.3), pos1: V(0.6, 2.6, 4.6), tgt: V(0.0, 1.2, -2.3), hand: 0.4 })],
        [1.2, () => ({ ...CU(cat, 3.0, 0.55), ap: 0.003, hand: 0.4 })],
        [2.2, () => ({ ...CU(girl, 3.4, 0), ap: 0.003, hand: 0.5 })],
      ]);
      say(girl, '才七点啊……', lt - 2.75, { dx: 80, dy: 60, bg: '#ffe6f0', size: 46 });
      break;
    }
    case 'breakfast': {  // 猫的视线高度仰拍喂饭的我 → 猫粮落进碗里的插入特写 → 吃着吃着抬头又叫
      const G = [1.15, -0.35], C = [0.15, 0.8];
      girlAt(...[G[0]], G[1], faceTo(G, [0.45, 0.35]));
      const pour = lt > 1.25 && lt < 2.3;
      girl.update(lt, { expr: lt < 1.2 ? 'smile' : 'smile', armR: pour ? [-0.8, -0.15] : [-0.4, 0.1], pitch: 0.35, lookY: 0.8, talk: lt > 0.3 && lt < 0.9 });
      const eating = lt > 2.2 && lt < 2.7;
      catAt(C[0], 0, C[1], lt < 2.2 ? faceTo(C, G) : faceTo(C, [0.45, 0.35]), 0.55);
      cat.update(gt, catFace({ pitch: eating ? 0.45 + 0.1 * Math.sin(lt * 20) : lt < 2.2 ? -0.35 : 0, hop: lt < 1.2 ? 0.4 : 0, eyes: eating ? 'happy' : undefined }));
      kibPile.visible = lt > 1.4; kibPile.scale.set(1, 0.4 * clamp((lt - 1.4) / 0.8) + 0.05, 1);
      if (pour) { const hnd = girl.root.localToWorld(V(0.32, 1.35, 0.75)); kib.forEach((k, i) => { const u = ((lt - 1.25) * 1.8 + i / kib.length) % 1; k.visible = true; k.position.set(lerp(hnd.x, 0.45, u) + 0.05 * Math.sin(i * 3), lerp(hnd.y, 0.15, u * u), lerp(hnd.z, 0.35, u) + 0.05 * Math.cos(i * 5)); k.rotation.set(i + lt * 5, i, 0); }); }
      meowFX(name, lt, lt < 1.3 ? 0.8 : 1);
      S = shots([
        [0, () => ({ ...OTS(cat, girl, 1, 1.9, 0.25), fov: 38, ap: 0.003 })],
        [1.3, () => ({ pos: V(1.0, 0.85, 1.75), pos1: V(0.9, 0.8, 1.55), tgt: V(0.45, 0.2, 0.35), focus: V(0.45, 0.2, 0.35), ap: 0.005, hand: 0.3 })],
        [2.2, () => ({ ...CU(cat, 3.2, 0.7), ap: 0.003, hand: 0.5 })],
      ]);
      say(girl, '来了来了！', lt - 0.3, { dx: -40, bg: '#ffe6f0', size: 46, fade: clamp((1.3 - lt) / 0.05) });
      if (lt > 2.2) L(() => pop('吃着还叫？', 760, 1180, 64, LAV, lt - 2.95));
      break;
    }
    case 'meeting': {  // 正面中景: 我在开视频会 → 过肩看屏幕: 猫跳上桌, 全员看见 → 我的特写: 社死
      const catOn = lt > 1.3;
      drawCall(gt, catOn);
      girlAt(2.0, -0.4, 0);
      girl.update(lt, { expr: lt < 1.55 ? 'smile' : lt < 2.4 ? 'shock' : 'guilty', talk: (lt > 0.2 && lt < 1.3) || (lt > 2.6 && lt < 3.2), wave: lt > 0.3 && lt < 1.2, headYaw: catOn ? 0.35 : 0, pitch: 0.12 });
      if (catOn) { catAt(2.72, 1.3, 0.45, -0.55, 0.4); cat.update(gt, catFace({ dropY: drop(lt - 1.3) * 1.2, yaw: -0.2 })); }
      meowFX(name, lt, 0.8);
      S = shots([
        [0, () => ({ pos: V(2.5, 2.7, 6.0), tgt: V(2.1, 2.0, -0.1), focus: faceP(girl), ap: 0.002 })],
        [1.3, () => ({ pos: V(0.3, 3.5, -1.6), tgt: V(2.35, 1.5, 0.5), focus: V(2.15, 1.55, 0.52), ap: 0.004, fov: 32, hand: 0.5 })],
        [2.3, () => ({ ...CU(girl, 4.2, 0.3), ap: 0.003, hand: 0.5 })],
      ]);
      say(girl, '这个方案我觉得……', lt - 0.2, { dx: 0, bg: '#ffe6f0', size: 44, fade: clamp((1.3 - lt) / 0.05) });
      say(girl, '不好意思……', lt - 2.6, { dx: 60, bg: '#ffe6f0', size: 46 });
      if (lt > 2.3) L(() => pop('全员都听见了', 540, 1180, 66, LAV, lt - 2.45));
      break;
    }
    case 'door': {     // 夕阳. 猫在前景对着门叫 (实→虚), 门开, 我进门 → 我笑着回家, 猫绕着脚叫
      setSky('#ff9a76', '#ffd2a8'); sun.color.set('#ffb07a'); hemi.color.set('#ffdccc'); glassMat.color.set('#ffc4a0');
      door.rotation.y = 1.2 * smooth((lt - 0.35) / 0.5);
      const w = smooth((lt - 0.55) / 1.0);
      girlAt(lerp(-2.35, -1.85, w), lerp(-3.0, -1.9, w), 0.15);
      girl.update(lt, { bag: true, walk: lt > 0.55 && lt < 1.55 ? 1 : 0, expr: lt > 1.6 ? 'happy' : 'smile', wave: lt > 1.7, talk: lt > 1.75 && lt < 2.3, pitch: lt > 1.6 ? 0.25 : 0, lookY: lt > 1.6 ? 0.6 : 0 });
      if (lt < 1.6) { catAt(-0.85, 0, -0.35, faceTo([-0.85, -0.35], [-2.3, -2.6])); cat.update(gt, catFace({ hop: 0.5 })); }
      else { const a = (lt - 1.6) * 3.2; const p = [-1.85 + 0.75 * Math.sin(a), -1.9 + 0.75 * Math.cos(a)]; catAt(p[0], 0, p[1], a + Math.PI / 2); cat.update(gt, catFace({ walk: 1, yaw: -0.5 })); }
      meowFX(name, lt, 0.8);
      S = shots([
        [0, () => ({ pos: V(0.4, 0.9, 3.2), tgt: V(-2.0, 1.4, -2.6), focus: lt < 0.5 ? faceP(cat) : faceP(girl), ap: 0.004, fov: 40, hand: 0.5 })],
        [1.6, () => ({ pos: V(-1.3, 2.1, 4.2), pos1: V(-1.35, 2.0, 3.6), tgt: V(-1.8, 1.45, -1.9), ap: 0 })],
      ]);
      say(girl, '我回来啦～', lt - 1.75, { dx: 60, bg: '#ffe6f0' });
      break;
    }
    case 'night': {    // 深夜冷蓝. 静止远景: 猫在床上叫 → 猫的特写 (眼睛亮) → 切: 我坐起来捂耳朵
      setSky('#1f2a5a', '#34457e'); hemi.color.set('#6070b0'); hemi.intensity = 0.5; sun.intensity = 0.3; sun.color.set('#9fb4ff'); moon.intensity = 6; glassMat.color.set('#4a5a90');
      const up = lt > 2.2;
      if (!up) { setBlanket('lying'); lie(2.1, { sleep: true, expr: lt > 0.5 ? 'annoyed' : 'smile' }); }
      else { setBlanket('sitting'); girlAt(0.2, -2.6, 0); girl.update(lt, { sit: true, y: -0.11, ears: true, expr: 'annoyed', shake: lt > 2.4 && lt < 2.9, talk: lt > 2.6 && lt < 3.2 }); }
      catAt(1.05, 0.7, -1.95, -0.55, 0.5); cat.update(gt, catFace({ yaw: -0.2, hop: up ? 0.3 : 0 }));
      meowFX(name, lt, 0.9);
      S = shots([
        [0, () => ({ pos: V(0.8, 2.6, 6.8), tgt: V(0.6, 1.0, -2.3), hand: 0 })],
        [1.2, () => ({ ...CU(cat, 3.0, 0.2), ap: 0.003, hand: 0.3 })],
        [2.2, () => ({ ...CU(girl, 4.8, 0.15), ap: 0.003, hand: 0.4 })],
      ]);
      say(girl, '凌晨三点啊……', lt - 2.6, { dx: 0, bg: '#e8e6f5', size: 46 });
      break;
    }
    case 'flood': {    // 荷兰角 + 越切越快的特写 → 急推: 我吼出来 → 定格: 猫愣住, 飞机耳
      const G = [0.65, -0.55], C = [-0.55, 0.45];
      girlAt(G[0], G[1], faceTo(G, C) - 0.5);
      const snap = lt > 2.5;
      girl.update(lt, snap ? { expr: 'shout', fists: true, hop: lt < 2.8, headYaw: 0.2, pitch: 0.15 } : { ears: lt > 0.4, expr: 'annoyed', shake: lt > 1.2 });
      catAt(C[0], 0, C[1], faceTo(C, G) + 0.5);
      cat.update(gt, snap ? { ears: 1, eyes: lt > 3.2 ? 'dot' : 'normal', mouth: 'flat', pitch: 0.2, look: 0.5 } : catFace({ hop: 0.5 }));
      if (!snap) meowFX(name, lt, 0.8);
      const r = rng(31);
      MEOWS.forEach(([n, t, sz], k) => { const x = 160 + r() * 760, y = 240 + r() * 900; if (n === name && !snap) L(() => { const a = lt - t; if (a >= 0) pop('喵', x, y + 4 * Math.sin(a * 6), 70 * sz, ['#ff4f8b', '#8464c4', '#468cd6', '#ef7a5c'][k % 4], a, '#ffffff'); }); });
      S = shots([
        [0, () => ({ pos: V(0.2, 3.0, 9.6), pos1: V(0.2, 2.9, 8.2), tgt: V(0.05, 1.6, -0.1), roll: 0.1 })],
        [1.1, () => ({ ...CU(cat, 3.2, -0.3), roll: -0.13 })],
        [1.5, () => ({ ...CU(girl, 4.3, 0.35), roll: 0.15 })],
        [1.9, () => ({ ...CU(cat, 2.8, -0.3), roll: -0.18 })],
        [2.15, () => ({ ...CU(girl, 3.7, 0.35), roll: 0.2 })],
        [2.5, () => ({ ...CU(girl, 5.2, 0.2), fov: 44, fov1: 26, ease: 'out' })],
        [3.2, () => ({ ...CU(cat, 3.3, 0), pos1: CU(cat, 2.9, 0).pos, hand: 0, ap: 0.003 })],
      ]);
      L(() => { if (snap && lt < 3.2) pop('你到底想说什么？！', 540, 1200, 92, '#ff3d55', lt - 2.5, '#ffffff'); });
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); catBowl.visible = false;
      catAt(0, 0, 0, 0.3 * Math.sin(lt * 0.7), 1);
      cat.update(gt, catFace({ dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) }));
      meowFX(name, lt, 1);
      ['小猫喵喵叫，是在叫猫妈妈', '长大后，猫之间很少再“喵”', '“喵”留给了它的人类', '突然叫得特别多？带它看兽医']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 112, 40, i === 3 ? '#ffe14a' : '#ffffff', INK, lt - 0.3 - i * 0.8)));
      S = shots([[0, () => ({ pos: V(0, 2.4, 12), pos1: V(0, 2.2, 8.5), tgt: V(0, 1.5, 0), tgt1: V(0, 1.4, 0), hand: 0.5, ease: 'lin' })]]);
      break;
    }
    case 'comfort': {  // 台灯暖光. 长焦静止远景: 一个人坐在地上 → 低机位跟着猫走过来 → 猫蹭我的手 → 我的特写: 笑了, 回它一声“喵”
      setSky('#4a3a7a', '#b07aa8'); hemi.color.set('#ffd9c4'); hemi.intensity = 0.95; sun.intensity = 0.7; sun.color.set('#ffb07a');
      lampLight.intensity = 7; lampShade.material.emissiveIntensity = 0.8; glassMat.color.set('#8a7ab0'); catBowl.visible = false;
      const G = [0.35, -1.25];
      girlAt(G[0], G[1], 0.15);
      const near = lt > 2.8;
      girl.update(lt, { sit: true, y: -0.77, expr: lt < 2.8 ? 'sad' : lt < 4.2 ? 'soft' : 'happy', pitch: lt < 4.2 ? 0.35 : 0.1, lookY: lt < 4.2 ? 0.8 : 0.2, look: near ? 0.7 : 0, headYaw: near && lt < 4.2 ? 0.45 : 0.15, armR: near ? [-0.55, -0.35 + 0.08 * Math.sin(lt * 5)] : [-0.35, 0.05], armL: [-0.35, -0.05], talk: lt > 4.4 && lt < 4.9 });
      const w = smooth(clamp((lt - 1.4) / 1.4)), CP = [lerp(-1.6, 1.0, w), lerp(0.7, -0.75, w)];
      catAt(CP[0], 0, CP[1], lt < 2.8 ? faceTo([-1.6, 0.7], [1.0, -0.75]) : faceTo([1.0, -0.75], G), 0.55);
      cat.update(gt, catFace({ walk: lt > 1.4 && lt < 2.8 ? 1 : 0, tilt: near ? 0.25 * Math.sin(lt * 3) : 0, yaw: near ? 0.3 * Math.sin(lt * 3) : 0, eyes: lt > 3.4 ? 'happy' : undefined, ears: 0 }));
      meowFX(name, lt, 0.7);
      if (lt > 4.4) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 4.4) * 0.45 + i / 16) % 1; h.position.set(0.8 + Math.sin(i * 2.1) * 1.3, 0.4 + u * 2.8, -1.0 + Math.cos(i) * 0.5); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      S = shots([
        [0, () => ({ pos: V(0.6, 2.0, 15), pos1: V(0.6, 2.0, 14.2), tgt: V(0.6, 0.95, -1.3), fov: 22, hand: 0 })],
        [1.6, () => ({ pos: V(2.4, 1.05, 1.8), pos1: V(2.1, 1.0, 1.35), tgt: faceP(cat).add(V(0, -0.05, 0)), focus: faceP(cat), fov: 34, ap: 0.0025, hand: 0.4 })],
        [2.3, () => ({ pos: V(-1.0, 1.9, 4.3), pos1: V(-0.9, 1.85, 3.9), tgt: V(0.75, 1.15, -1.1), focus: faceP(cat), ap: 0.0035, hand: 0.3 })],
        [4.1, () => { const a = CU(girl, 3.6, 0.35), b = CU(girl, 5.0, 0.35); return { ...a, pos1: b.pos, ap: 0.003, hand: 0.3 }; }],
      ]);
      say(girl, '……喵～', lt - 4.4, { dx: 40, bg: '#ffe6f0', size: 50 });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0'); catBowl.visible = false;
      girlAt(-0.55, 0, 0.3); girl.update(lt, { expr: 'happy', wave: true, headYaw: 0.2, tilt: -0.1 });
      catAt(0.7, 0, 0.5, -0.3, 0.6); cat.update(gt, catFace({ hop: 0.6, eyes: lt % 2 > 1 ? 'happy' : undefined, yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) }));
      meowFX(name, lt, 0.8);
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.0, 0.6 + u * 4.2, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      S = shots([[0, () => ({ pos: V(0, 1.0, 13.5), pos1: V(0, 1.3, 12.5), tgt: V(0, 3.1, 0) })]]);
      break;
    }
  }
  return S;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const S = setup(name, lt, dur, gt);
  // 机位: 段落开头冲进去回弹, 段内硬切后轻微落定; 推拉/移动按镜头设定; 手持晃动随景别缩放; 吼出来时震屏
  const e = S.ease === 'lin' ? S.u : S.ease === 'out' ? 1 - (1 - clamp(S.st / 0.25)) ** 3 : smooth(S.u);
  const tgt = S.tgt1 ? S.tgt.clone().lerp(S.tgt1, e) : S.tgt.clone();
  const pos = S.pos1 ? S.pos.clone().lerp(S.pos1, e) : S.pos.clone();
  const pin = S.first ? 0.12 * (1 - back(S.st / 0.45)) : 0.025 * (1 - back(S.st / 0.3));
  pos.sub(tgt).multiplyScalar(1 + pin).add(tgt);
  const d = pos.distanceTo(tgt), amp = 0.012 * d * S.hand;
  const sh = name === 'flood' ? (lt > 2.5 && lt < 3.2 ? 0.05 * Math.max(0, 1 - (lt - 2.5) / 0.7) : lt < 2.5 ? 0.004 * lt : 0) : 0;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = S.fov1 ? lerp(S.fov, S.fov1, e) : S.fov;
  camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt);
  if (S.roll) camera.rotateZ(S.roll);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  bokeh.enabled = S.ap > 0;
  if (S.ap > 0) { bokeh.uniforms.focus.value = pos.distanceTo(S.focus || tgt); bokeh.uniforms.aperture.value = S.ap; bokeh.uniforms.maxblur.value = 0.012; }
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'night') {   // 深夜: 蓝色暗角
    const g = ctx.createRadialGradient(540, 900, 450, 540, 900, 1200); g.addColorStop(0, 'rgba(20,30,80,0)'); g.addColorStop(1, 'rgba(20,30,80,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('假如你家猫', 0, -60, 76, INK); txt('每分钟叫一次', 0, 50, 88, CORAL); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    ctx.globalAlpha = smooth(lt / 0.6);
    txt('它一天叫你1440次', 540, 380, 64, '#ffffff', '#c23f74', 11);
    ctx.globalAlpha = smooth((lt - 0.9) / 0.6);
    txt('每一声都在说', 540, 480, 60, '#ffffff', '#c23f74', 11);
    if (lt > 1.8) txt('“看看我”', 540, 610, 112 * back((lt - 1.8) / 0.4), '#ffffff', '#c23f74', 16);
    ctx.globalAlpha = clamp((lt - 2.6) / 0.4);
    txt('今天，多回它一句“喵”吧', 540, 750, 54, INK, '#ffffff', 10);
    const hk = 1 + 0.12 * Math.sin(lt * 6);
    ctx.drawImage(heartTex.userData.canvas, 540 - 42 * hk, 845 - 42 * hk, 84 * hk, 84 * hk);
    ctx.globalAlpha = clamp((lt - 3.0) / 0.4);
    txt('你家猫一天叫几次？', 540, 1700, 54, '#a2285e', '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1790, 50, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${(name === 'silence' ? 0.35 : 0.7) * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
