// 《它把我当成妈妈》 3D MV — 跟着歌词一句一个镜头. 剧本/分镜见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 造型 E: 主人 = 长卷发 + 粉色棒球帽 + 爱心蓝色大T + 牛仔短裤; 小猫 = 同款粉色棒球帽 + 天蓝爱心领巾.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线: t = 这句歌词在原曲里开始唱的时间 (秒, 从录屏对出来)
// n 镜头, cap 歌词, en 英文, tm 时钟, doing 它在干嘛, v 第几遍副歌
const SCENES = [
  { t: 0.0,    n: 'intro',   tm: '06:20', doing: '还在睡' },
  { t: 5.45,   n: 'belly',   cap: '天刚亮它就踩上我肚皮', en: 'At dawn it climbs right onto my tummy', tm: '06:30', doing: '踩肚皮' },
  { t: 10.05,  n: 'steps',   cap: '小爪子一步一步试探着走', en: 'Little paws, one careful step at a time', tm: '06:31', doing: '小心踩' },
  { t: 15.15,  n: 'headbump', cap: '用脑袋顶我的手要摸摸', en: 'It bumps my hand with its head: pet me', tm: '06:33', doing: '要摸摸' },
  { t: 18.75,  n: 'nobed',   cap: '不摸够就不肯让我起床', en: "Not enough pets? Then I'm not getting up", tm: '06:40', doing: '不让起床' },
  { t: 25.25,  n: 'bath',    cap: '我去洗澡它就守在门口', en: 'I take a bath, it guards the door', tm: '07:10', doing: '守门' },
  { t: 30.15,  n: 'hurry',   cap: '小声喵喵像在催我快点', en: 'Soft little meows, like "hurry up"', tm: '07:15', doing: '催催催' },
  { t: 34.45,  n: 'keys',    cap: '听见钥匙响它跑得比风快', en: 'Keys jingle, and it runs faster than the wind', tm: '18:00', doing: '冲刺' },
  { t: 39.45,  n: 'wait',    cap: '蹲在门边等我回家', en: 'It sits by the door, waiting for me', tm: '18:01', doing: '等妈妈' },
  { t: 44.15,  n: 'nomama',  cap: '它不会喊我一声妈妈', en: "It can't call me mom", tm: '18:05', doing: '喵一声' },
  { t: 49.05,  n: 'listen',  cap: '可它什么都听我的话', en: 'But it listens to everything I say', tm: '19:00', doing: '乖乖听' },
  { t: 53.95,  n: 'sit',     cap: '我说坐下它就真的坐下', en: 'I say "sit", and it really sits', tm: '19:02', doing: '坐下' },
  { t: 59.25,  n: 'flower',  cap: '尾巴摇成一朵小花', en: 'Its tail sways into a little flower', tm: '19:03', doing: '摇尾巴' },
  { t: 63.95,  n: 'mama',    cap: '它把我当成妈妈', en: 'It thinks of me as its mom', tm: '19:30', doing: '踩奶', v: 1 },
  { t: 66.65,  n: 'home',    cap: '我是它的小小家', en: "I'm its little home", tm: '19:32', doing: '窝着', v: 1 },
  { t: 69.15,  n: 'toy',     cap: '叼来玩具放我脚边呀', en: 'It brings its toy and drops it at my feet', tm: '19:40', doing: '送玩具', v: 1 },
  { t: 71.95,  n: 'fluff',   cap: '毛茸茸地贴着我呀', en: 'All fluffy, snuggled up against me', tm: '19:45', doing: '贴贴', v: 1 },
  { t: 73.85,  n: 'mama2',   cap: '它把我当成妈妈', en: 'It thinks of me as its mom', tm: '19:50', doing: '抬头喵', v: 1 },
  { t: 76.25,  n: 'follow',  cap: '一天到晚跟着我呀', en: 'It follows me around all day long', tm: '20:00', doing: '跟跟跟', v: 1 },
  { t: 79.05,  n: 'face',    cap: '蹭蹭我的手心我的脸呀', en: 'Rubbing my palm, rubbing my cheek', tm: '20:10', doing: '蹭蹭', v: 1 },
  { t: 82.15,  n: 'purr',    cap: '咕噜咕噜说着悄悄话', en: 'Purr purr, whispering little secrets', tm: '20:20', doing: '呼噜', v: 1 },
  { t: 86.15,  n: 'noisy',   cap: '这世界吵吵又闹闹', en: 'The world is loud and busy', tm: '周六 10:00', doing: '陪着' },
  { t: 91.05,  n: 'onlyme',  cap: '它只守着我一个人', en: 'But it only keeps watch over me', tm: '周六 10:05', doing: '守着我' },
  { t: 96.05,  n: 'sitlie',  cap: '我坐哪儿它就卧哪儿', en: 'Wherever I sit, it lies down right there', tm: '周六 13:00', doing: '贴着卧' },
  { t: 100.95, n: 'sunny',   cap: '像一团不肯走的小暖阳', en: "Like a little ball of sunshine that won't leave", tm: '周六 15:00', doing: '晒太阳' },
  { t: 105.95, n: 'mama',    cap: '它把我当成妈妈', en: 'It thinks of me as its mom', tm: '周六 17:00', doing: '踩奶', v: 2 },
  { t: 108.75, n: 'home',    cap: '我是它的小小家', en: "I'm its little home", tm: '周六 17:05', doing: '窝着', v: 2 },
  { t: 111.25, n: 'toy',     cap: '叼来玩具放我脚边呀', en: 'It brings its toy and drops it at my feet', tm: '周六 17:10', doing: '送玩具', v: 2 },
  { t: 114.05, n: 'fluff',   cap: '毛茸茸地贴着我呀', en: 'All fluffy, snuggled up against me', tm: '周六 17:15', doing: '贴贴', v: 2 },
  { t: 115.95, n: 'mama2',   cap: '它把我当成妈妈', en: 'It thinks of me as its mom', tm: '周六 17:20', doing: '抬头喵', v: 2 },
  { t: 118.25, n: 'follow',  cap: '一天到晚跟着我呀', en: 'It follows me around all day long', tm: '周六 17:30', doing: '跟跟跟', v: 2 },
  { t: 121.05, n: 'face',    cap: '蹭蹭我的手心我的脸呀', en: 'Rubbing my palm, rubbing my cheek', tm: '周六 17:40', doing: '蹭蹭', v: 2 },
  { t: 124.15, n: 'purr',    cap: '咕噜咕噜说着悄悄话', en: 'Purr purr, whispering little secrets', tm: '周六 17:50', doing: '呼噜', v: 2 },
  { t: 129.2,  n: 'play',    tm: '周六 18:30', doing: '玩球' },
  { t: 135.6,  n: 'evening', tm: '周六 20:00', doing: '靠着' },
  { t: 141.8,  n: 'bedtime', tm: '周六 22:00', doing: '跳上床' },
  { t: 148.05, n: 'pillow',  cap: '今晚它又睡在我枕边呀', en: "Tonight it's sleeping by my pillow again", tm: '周六 22:30', doing: '睡枕边' },
  { t: 153.85, n: 'night',   cap: '呼噜呼噜像在说晚安呐', en: 'Purr purr, like it\'s saying good night', tm: '周六 22:40', doing: '说晚安' },
  { t: 158.6,  n: 'end' },
];
const TOTAL = 162.4;
SCENES.forEach((s, i) => { s.d = (SCENES[i + 1] ? SCENES[i + 1].t : TOTAL) - s.t; });
const STARTS = SCENES.map(s => s.t);
// 妈妈指数: 0 → 100%, 第二遍副歌到顶
const MOM = [[0, 0], [5.45, 5], [25.25, 20], [44.15, 35], [63.95, 55], [86.15, 70], [105.95, 85], [124.15, 100], [TOTAL, 100]];
const momAt = t => { for (let i = 1; i < MOM.length; i++) if (t <= MOM[i][0]) return lerp(MOM[i - 1][1], MOM[i][1], smooth((t - MOM[i - 1][0]) / (MOM[i][0] - MOM[i - 1][0]))); return 100; };
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.2); lampLight.position.set(0.95, 1.55, -2.7); scene.add(lampLight);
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
const SEAT_Y = 1.05, BACK_Y = 1.72, BED_TOP = 0.65, BLANKET_Y = 1.42;
const TREE = { x: -0.15, z: -2.7, levels: [[0.25, 0.85], [-0.5, 1.65], [0.15, 2.45]] };   // [x 偏移, 顶面高度]
const WIN = {};
let windowMat, curtains = [], tree, lampShade, pillow, blanket, nightstand, hourHand, minHand;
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
  // 窗外: 白天 / 傍晚 / 夜里 三张
  const drawWindow = (mode) => canvasTex(512, 420, (g, w, h) => {
    const night = mode === 'night', gr = g.createLinearGradient(0, 0, 0, h);
    const sky = { night: ['#2b2f86', '#8a6cd0'], day: ['#7fc0f5', '#d6ecfb'], dusk: ['#ff8f7a', '#ffd38a'] }[mode];
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9);
    if (night) {
      g.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.55, 3, 3); } g.globalAlpha = 1;
      g.shadowColor = '#fff3b0'; g.shadowBlur = 40; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(380, 90, 46, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#2b2f86'; g.beginPath(); g.arc(400, 78, 40, 0, 7); g.fill();
    } else if (mode === 'day') {
      g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(120, 90, 46, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[300, 80], [420, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
    } else { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(380, 270, 60, 0, 7); g.fill(); }
    const cols = night ? ['#c86a9a', '#6a7fd0', '#c99a58', '#5aa088', '#8b72c8'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { const lit = r() < 0.55; g.fillStyle = night ? (lit ? '#ffe27a' : 'rgba(40,30,80,0.6)') : mode === 'dusk' && lit ? '#ffe9a0' : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  for (const m of ['night', 'day', 'dusk']) WIN[m] = drawWindow(m);
  windowMat = new THREE.MeshBasicMaterial({ map: WIN.night });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), windowMat); glass.position.set(-1.9, 3.25, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.16, -1.9, 4.2], [2.5, 0.16, -1.9, 2.3], [0.16, 2.0, -3.1, 3.25], [0.16, 2.0, -0.7, 3.25], [0.1, 1.8, -1.9, 3.25]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-3.3, -0.5]) {   // 窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.5, 2.5, 0.12, '#fff0a8', 0.05); c.position.y = -1.25; piv.add(c);
    curtains.push(piv);
  }
  // 猫耳朵挂钟 (开头和回扣都是 3:00)
  const clock = new THREE.Group(); clock.position.set(3.15, 3.75, -3.34); room.add(clock);
  const rim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), std('#ff8fab')); rim.rotation.x = Math.PI / 2; clock.add(rim);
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
  const mh = box(0.035, 0.3, 0.02, '#e8588a', 0.01); mh.position.y = 0.14; minHand.add(mh);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.13, 0.22, 4), std('#ff8fab')); ear.position.set(sx * 0.27, 0.42, 0); ear.rotation.z = -sx * 0.4; clock.add(ear); }
  // 珊瑚色沙发
  const sofaM = std('#ee7a86');
  const sb = box(2.4, 0.7, 1.2, sofaM, 0.12); sb.position.set(-2.1, 0.45, -2.5); room.add(sb);
  const sr = box(2.4, 1.05, 0.4, sofaM, 0.12); sr.position.set(-2.1, 1.2, -3.0); room.add(sr);
  for (const x of [-3.35, -0.85]) { const a = box(0.36, 1.05, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.65, -1.55]) { const c = box(1.05, 0.25, 1.0, '#f8a9b0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 (底座处可晃)
  tree = new THREE.Group(); tree.position.set(TREE.x, 0, TREE.z); room.add(tree);
  const base_ = box(1.2, 0.14, 1.0, '#c9b3f0', 0.05); base_.position.y = 0.07; tree.add(base_);
  const post = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 16), std('#d8b07a')); post.position.y = 1.25; tree.add(post);
  for (let i = 0; i < 14; i++) { const ring = mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), std('#b98a52')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25 + i * 0.16; tree.add(ring); }
  TREE.levels.forEach(([ox, y], i) => {
    const pl = box(0.85, 0.14, 0.8, ['#f7a6c4', '#9fd0f2', '#ffd36e'][i], 0.05); pl.position.set(ox, y - 0.07, 0); tree.add(pl);
    if (ox !== 0) { const arm = box(Math.abs(ox), 0.08, 0.12, '#d8b07a', 0.03); arm.position.set(ox / 2, y - 0.18, 0); tree.add(arm); }
  });
  const tball = mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#ff7aa8')); tball.position.set(0.55, 2.05, 0.2); tree.add(tball);
  // 床 + 枕头 + 小被子 (樱花粉波点)
  const bedBase = box(2.0, 0.4, 2.9, '#c98a5e', 0.06); bedBase.position.set(2.3, 0.2, -1.55); room.add(bedBase);
  const matt = box(1.92, 0.25, 2.8, '#ffffff', 0.08); matt.position.set(2.3, 0.53, -1.55); room.add(matt);
  const head = box(2.1, 1.4, 0.2, '#f39ab8', 0.08); head.position.set(2.3, 0.9, -3.05); room.add(head);
  pillow = box(1.0, 0.22, 0.5, '#fff6fa', 0.1); pillow.position.set(2.3, BED_TOP + 0.11, -2.55); room.add(pillow);
  const blTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffd3e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff';
    for (let y = 16; y < h; y += 48) for (let x = 16 + (y / 48 % 2) * 24; x < w; x += 48) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(242,201,76,0.7)'; for (let y = 40; y < h; y += 48) for (let x = 40 + (y / 48 % 2) * 24; x < w; x += 96) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  blanket = box(1.98, 0.78, 1.55, std('#ffffff', { map: blTex }), 0.18); blanket.position.set(2.3, BED_TOP + 0.38, -0.9); room.add(blanket);
  // 床头柜 + 台灯
  nightstand = new THREE.Group(); nightstand.position.set(0.95, 0, -2.75); room.add(nightstand);
  const ns = box(0.55, 0.75, 0.55, '#ffffff', 0.05); ns.position.y = 0.375; nightstand.add(ns);
  const lb = mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.38, 12), std('#f2c14e')); lb.position.y = 0.94; nightstand.add(lb);
  lampShade = mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 16, 1, true), std('#ffe7a8', { emissive: new THREE.Color('#ffb85c'), emissiveIntensity: 1.2, side: THREE.DoubleSide }));
  lampShade.position.y = 1.25; nightstand.add(lampShade);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#fff0b8'), false, true); rug.position.set(0.0, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.035, 48), std('#ffd3e0'), false, true); rug2.position.set(0.0, 0.018, 0.6); room.add(rug2);
}
function setClock(h, m) { minHand.rotation.z = -m / 60 * Math.PI * 2; hourHand.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }

// ------------------------------------------------------------------ 道具
const balls = [['#ff6b7a', 1.9, 0.18, 1.9], ['#5aa0f0', -1.9, 0.18, 1.5], ['#ffd34d', -0.9, 0.15, -0.6]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); b.userData.home = [x, r, z]; room.add(b); return b;
});
// 猫垫子 (现实里它睡午觉的地方)
const cushion = new THREE.Group(); cushion.position.set(0, 0, 0.7); room.add(cushion);
{ const c1 = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.26, 40), std('#f7a6c4')); c1.position.y = 0.13; cushion.add(c1);
  const c2 = mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 40), std('#ffe3ec')); c2.position.y = 0.27; cushion.add(c2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#ffffff')); d.position.set(Math.cos(a) * 0.86, 0.15, Math.sin(a) * 0.86); cushion.add(d); } }
const CUSH_Y = 0.27;

// ------------------------------------------------------------------ 角色
const cat = makeCatFor('E'); scene.add(cat.root);
const girl = makeGirl('E'); scene.add(girl.root); girl.root.rotation.order = 'YXZ';
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [14, 8, 10], '#fff4c8', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 门口的小地垫 + 包 (下班回家)
const doorMat = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 4), std('#86bdf0'), false, true); doorMat.rotation.y = Math.PI / 4; doorMat.scale.set(1.3, 1, 0.8); doorMat.position.set(-2.2, 0.016, 1.4); room.add(doorMat);
const bag = new THREE.Group(); scene.add(bag);
{ const b = box(0.42, 0.34, 0.16, '#ff8fab', 0.06); b.position.y = 0.17; bag.add(b);
  const h_ = mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 20, Math.PI), std('#ff8fab')); h_.position.y = 0.34; bag.add(h_);
  const hrt = box(0.08, 0.08, 0.02, '#ffffff', 0.01); hrt.rotation.z = Math.PI / 4; hrt.position.set(0, 0.18, 0.085); bag.add(hrt); }

const TAIL_UP = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.25, amp: 0.12, hz: 1.4, curl: 0.32 };   // 竖成问号
const TAIL_SOFT = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -0.35, amp: 0.3, hz: 1.2, curl: 0.12 };
const TAIL_CURL = { mode: 'fan', n: 1, a0: 1.3, a1: 1.3, lean: -1.45, amp: 0.06, hz: 0.5, curl: 0.2 };
const _v = new THREE.Vector3();

// 主人坐在地毯上 (两腿向前伸): 返回腿面中点的世界坐标
const GS = 0.85;
function sitGirl(x, z, yaw, gt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(o.lean || 0, yaw, 0); girl.root.position.set(x, -1.3 * GS + 0.11 * GS, z);
  girl.update(gt, { s: GS, keepPos: true, ...o });
  girl.legs.forEach((l, i) => { l.rotation.x = -Math.PI / 2 + 0.03 * i; l.rotation.z = (i ? -1 : 1) * 0.04; });
  girl.root.updateMatrixWorld(true);
}
const lapPoint = (fwd = 0.55, up = 0.13) => girl.root.localToWorld(_v.set(0, 1.3 + up, fwd)).clone();
function standGirl(x, z, yaw, gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(x, 0, z); girl.root.rotation.set(0, yaw, 0);
  girl.update(gt, { s: GS, ...o }); girl.root.updateMatrixWorld(true);
}
// 腿上踩奶: 前爪一左一右交替按下去
function knead(gt, hz = 6, amp = 1) {
  cat.raw.legs.forEach((l, i) => { const k = Math.max(0, Math.sin(gt * hz + i * Math.PI)); l.rotation.x = -0.35 - 0.55 * amp * k; l.position.y = 0.42 - 0.05 * k; });
  cat.raw.bodyPivot.rotation.x += 0.03 * Math.sin(gt * hz * 2);
}
function resetLegs() { cat.raw.legs.forEach(l => { l.position.y = 0.42; l.rotation.set(0, 0, 0); }); }
function catOnLap(gt, yawOff, o = {}) {
  const p = lapPoint(o.fwd ?? 0.6);
  cat.root.visible = true; cat.root.position.copy(p); cat.root.scale.setScalar(o.s || 0.48);
  cat.root.rotation.set(0, girl.root.rotation.y + yawOff, 0);
  cat.update(gt, o);
}
function floatHearts(lt, n, cx, cy, cz, spread = 1.2, rise = 2.6, sz = 0.24, sp = 0.35) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * sp + i / n) % 1; h.position.set(cx + Math.sin(i * 2.1) * spread, cy + u * rise, cz + Math.cos(i * 1.3) * 0.5); h.scale.setScalar(sz * Math.sin(Math.PI * u) + 0.01); });
}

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
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function speedLines(gt, k, seed = 3) {   // 漫画速度线
  if (k <= 0) return;
  const r = rng(seed + Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2, r0 = 620 + r() * 300, r1 = r0 + 260 + r() * 300;
    ctx.lineWidth = 3 + r() * 6;
    ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * r0, 1000 + Math.sin(a) * r0 * 1.4); ctx.lineTo(540 + Math.cos(a) * r1, 1000 + Math.sin(a) * r1 * 1.4); ctx.stroke();
  }
}
function zzz(x, y, gt, s = 1) { ['Z', 'z', 'z'].forEach((c, k) => txt(c, x + k * 40 * s + 10 * Math.sin(gt * 2 + k), y - k * 50 * s - ((gt * 30) % 30), (52 - k * 9) * s, '#ffffff', INK, 6)); }
function dreamFrame(gt, k = 1) {   // 梦境: 一圈柔软的云朵暗角
  if (k <= 0) return;
  const g = ctx.createRadialGradient(540, 960, 520, 540, 960, 1150);
  g.addColorStop(0, 'rgba(255,226,250,0)'); g.addColorStop(1, `rgba(255,222,248,${0.8 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(21); ctx.fillStyle = `rgba(255,240,252,${0.5 * k})`;
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2 + 0.03 * Math.sin(gt * 0.7 + i), rr = 1 + 0.03 * Math.sin(gt * 1.3 + i * 2);
    const x = 540 + Math.cos(a) * 660 * rr, y = 960 + Math.sin(a) * 1100 * rr, s = 80 + r() * 60 + 10 * Math.sin(gt * 1.7 + i);
    ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  }
}
function starBurst(x, y, age, col = '#fff27a') {   // 变身 / 落地的星星爆开
  if (age < 0 || age > 0.8) return;
  const u = age / 0.8;
  ctx.globalAlpha = 1 - u;
  ctx.globalAlpha = 0.6 * (1 - u); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 40 + 160 * smooth(u * 1.6), 0, 7); ctx.fill(); ctx.globalAlpha = 1 - u;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, d = 80 + 420 * smooth(u), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d, s = 36 * (1 - u * 0.5);
    ctx.fillStyle = i % 2 ? col : '#ff9fd0'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const b = k * Math.PI / 5, q = k % 2 ? s * 0.45 : s; ctx.lineTo(sx + q * Math.sin(b), sy - q * Math.cos(b)); }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-250, -58, 500, 116, 58); ctx.fill();
  ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

function danmaku(gt, lt, k = 1) {   // 高潮满屏弹幕
  const msgs = ['我家也是！！', '每天早上喵喵叫醒我', '踩奶踩到腿上全是红印', '上厕所都要守在门口', '原来我是猫妈', '妈咪在这儿～', '被认证了哈哈哈',
    '羡慕哭了', '我家猫只把我当饭票', '呼噜声像拖拉机', '它真的好爱你', '喵喵喵喵喵', '谁懂啊被踩醒', '猫：妈！开饭！', '+1 已认证', '好想被踩奶'];
  const r = rng(77), cols = ['#ffffff', '#ffe14a', '#ffd3e0', '#bfe3ff', '#ffffff'];
  msgs.forEach((m, i) => {
    const lane = i % 11, sp = 380 + r() * 260, off = r() * 900, size = 40 + (i % 3) * 6;
    const x = W + 60 + off - (lt * sp * k);
    if (x < -700 || x > W + 400) return;
    txt(m, x, 180 + lane * 112 + (i > 10 ? 56 : 0), size, cols[i % cols.length], INK, 7, 'left');
  });
}
function momBar(x, y, v) {   // 妈咪指数条 + 小爱心
  const w = 250, h = 30, f = v / 100;
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.fill();
  const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#9fd0ff'); gr.addColorStop(1, '#ff5f93');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, Math.max(20, (w - 10) * f), h - 10, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.stroke();
  txt('铲屎官', x, y + 52, 26, '#fff', INK, 5, 'left'); txt('妈妈', x + w, y + 52, 26, '#fff', INK, 5, 'right');
}
function bubble(s, x, y, size, age, col = PINK) {   // 白色对话气泡 + 小尾巴
  if (age < 0) return;
  const a = back(age / 0.3); y += 6 * Math.sin(age * 4);
  ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.0, h = size * 1.6;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.moveTo(-14, h / 2 - 2); ctx.lineTo(-30, h / 2 + 30); ctx.lineTo(12, h / 2 - 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, h / 2 - 8, 22, 10);
  txt(s, 0, 3, size, col); ctx.restore();
}

// ------------------------------------------------------------------ 光线
function lighting(mode, gt) {
  const L = {
    day:   { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], lamp: 0, win: 'day', sky: ['#79b6f0', '#cfe6fb'], bloom: 0.18 },
    dusk:  { hemi: ['#ffe2d0', '#c98ab8', 1.5], sun: ['#ffc49a', 2.1], lamp: 5, win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], bloom: 0.24 },
    night: { hemi: ['#e6dcff', '#9a78c0', 1.25], sun: ['#c8c0ff', 1.3], lamp: 8, win: 'night', sky: ['#3b3a98', '#8a6cd0'], bloom: 0.32 },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  lampLight.intensity = L.lamp ? L.lamp + 0.4 * Math.sin(gt * 3) : 0; lampShade.material.emissiveIntensity = L.lamp ? 1.3 : 0.1;
  windowMat.map = WIN[L.win]; setSky(...L.sky); bloom.strength = L.bloom;
}


// ------------------------------------------------------------------ MV 新增道具: 大门 (左墙) / 浴室门 (右墙)
function makeDoor(color, x, z, yaw, sign) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; room.add(g);
  const fr = box(1.36, 2.56, 0.1, '#ffffff', 0.03); fr.position.set(0, 1.28, -0.02); g.add(fr);
  const out_ = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 2.36), new THREE.MeshBasicMaterial({ color: '#fff3c8' })); out_.position.set(0, 1.2, 0.035); g.add(out_);
  const hinge = new THREE.Group(); hinge.position.set(-0.58, 0, 0.06); g.add(hinge);
  const panel = box(1.14, 2.32, 0.07, color, 0.03); panel.position.set(0.57, 1.19, 0); hinge.add(panel);
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 10), std('#f2c14e', { metalness: 0.3, roughness: 0.4 })); knob.position.set(1.0, 1.1, 0.07); hinge.add(knob);
  if (sign) {
    const st = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill();
      c.fillStyle = '#42263f'; c.font = `bold 64px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sign, w / 2 + 26, h / 2 + 4);
      c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(46, 70, 26, 20, 0, 0, 7); c.fill(); c.beginPath(); c.arc(56, 42, 15, 0, 7); c.fill(); c.fillStyle = '#ff8a3c'; c.fillRect(68, 40, 12, 7); });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshStandardMaterial({ map: st })); sp.position.set(0.57, 1.75, 0.04); hinge.add(sp);
  } else {   // 大门上的小爱心窗
    const hw = box(0.26, 0.26, 0.02, std('#ffd3e0', { emissive: new THREE.Color('#ffb3c8'), emissiveIntensity: 0.4 }), 0.03); hw.rotation.z = Math.PI / 4; hw.position.set(0.57, 1.8, 0.04); hinge.add(hw);
  }
  return { g, hinge };
}
const frontDoor = makeDoor('#ffcf6e', -3.76, 1.5, Math.PI / 2);
const bathDoor = makeDoor('#9fd0f2', 3.76, 1.6, -Math.PI / 2, '浴室');
const DOOR_F = [-3.7, 1.5], DOOR_B = [3.7, 1.6];

// ------------------------------------------------------------------ 姿势工具
function lieGirl(gt, o = {}) {   // 躺在床上, 脸朝上, 头朝枕头
  girl.root.visible = true; girl.root.rotation.set(-Math.PI / 2 + (o.rise || 0), o.yawB || 0, 0); girl.root.position.set(2.3, 0.93, -0.22);
  girl.update(gt, { s: 0.8, keepPos: true, sleep: o.sleep, shock: o.shock, look: o.look ?? 0, headYaw: o.headYaw ?? 0, armLX: o.armLX ?? 0, armRX: o.armRX ?? 0, armLZ: o.armLZ ?? -0.15, armRZ: o.armRZ ?? 0.15 });
  girl.legs.forEach(l => l.rotation.set(0, 0, 0));
  girl.headG.rotation.x = o.headUp ?? 0.45;
  girl.root.updateMatrixWorld(true);
}
function bedMode(on) {   // 床上镜头: 被子薄一点、盖到胸口
  blanket.scale.set(1, on ? 0.55 : 1, on ? 1.22 : 1); blanket.position.set(2.3, BED_TOP + (on ? 0.21 : 0.38), on ? -1.0 : -0.9);
}
const BLK = BED_TOP + 0.43;   // 床上镜头里被子表面高度
function sofaGirl(x, gt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, o.yaw || 0, 0); girl.root.position.set(x, SEAT_Y - 1.3 * GS + 0.04, -2.42);
  girl.update(gt, { s: GS, keepPos: true, ...o });
  girl.legs.forEach((l, i) => { l.rotation.x = -1.25; l.rotation.z = (i ? -1 : 1) * 0.04; });
  girl.root.updateMatrixWorld(true);
}
function catSit(k = 1) {   // 坐下: 前身抬起, 前腿伸直撑地
  const b = cat.raw.bodyPivot; b.rotation.x = -0.28 * k; b.position.y += 0.2 * k;
  cat.raw.headPivot.rotation.x += 0.28 * k;
  cat.raw.legs.forEach(l => { l.rotation.x = 0.28 * k; l.scale.y = 1 + 0.42 * k; });
}
function placeCat(x, y, z, yaw, s = 0.55) { cat.root.visible = true; cat.root.position.set(x, y, z); cat.root.rotation.set(0, yaw, 0); cat.root.scale.setScalar(s); }
const toyBall = mesh(new THREE.SphereGeometry(0.15, 24, 16), std('#ffd34d', { roughness: 0.5 })); scene.add(toyBall);
{ const st = mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), std('#ff6b8a')); toyBall.add(st); }
function mouthPoint(fwd = 0.72, up = 0.22) { cat.root.updateMatrixWorld(true); return cat.raw.headPivot.localToWorld(_v.set(0, up, fwd)).clone(); }

// ------------------------------------------------------------------ MV 2D 小效果
function steam(x, y, gt, k = 1) {   // 浴室门缝冒出的热气
  for (let i = 0; i < 6; i++) {
    const u = (gt * 0.35 + i / 6) % 1, px = x + 60 * Math.sin(u * 5 + i) + (i - 2.5) * 30, py = y - u * 260;
    ctx.fillStyle = `rgba(255,255,255,${0.55 * k * Math.sin(Math.PI * u)})`; ctx.beginPath(); ctx.arc(px, py, 30 + 50 * u, 0, 7); ctx.fill();
  }
}
function pawPrints(pts, lt0, lt) {   // 被子上的小脚印
  pts.forEach(([p, t0], i) => { if (lt < t0) return; const [x, y] = projP(p); const a = clamp((lt - t0) / 0.2);
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a * 0.7); ctx.fillStyle = 'rgba(232,88,138,0.75)';
    ctx.beginPath(); ctx.ellipse(0, 8, 16, 13, 0, 0, 7); ctx.fill();
    for (const [dx, dy] of [[-15, -12], [-5, -20], [6, -20], [16, -12]]) { ctx.beginPath(); ctx.arc(dx, dy, 6, 0, 7); ctx.fill(); }
    ctx.restore(); });
}
function keysIcon(x, y, age) {   // 一串钥匙 + 叮铃
  if (age < 0) return;
  const a = back(age / 0.3), sw = 0.4 * Math.sin(age * 18) * Math.exp(-age * 1.5);
  ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.rotate(sw);
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.stroke();
  for (const [r, c] of [[0.5, '#f2c14e'], [-0.4, '#9fd0f2']]) { ctx.save(); ctx.rotate(r); ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-12, 20, 24, 80, 6); ctx.fill(); ctx.stroke(); ctx.fillRect(10, 70, 18, 10); ctx.fillRect(10, 86, 12, 8); ctx.restore(); }
  ctx.restore();
}
function houseOutline(cx, cy, w, h, age) {   // “小小家”: 屋顶 + 墙 + 爱心
  if (age < 0) return;
  const a = back(age / 0.45); ctx.save(); ctx.translate(cx, cy); ctx.scale(a, a);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(232,88,138,0.9)'; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.moveTo(-w / 2 - 50, -h / 2 + 40); ctx.lineTo(0, -h / 2 - 170); ctx.lineTo(w / 2 + 50, -h / 2 + 40);
  ctx.moveTo(-w / 2, -h / 2 + 10); ctx.lineTo(-w / 2, h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w / 2, -h / 2 + 10); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = '#ff6f9e'; const hs = 1 + 0.08 * Math.sin(age * 6);
  ctx.save(); ctx.translate(0, -h / 2 - 70); ctx.scale(hs, hs); ctx.beginPath(); ctx.moveTo(0, 26); ctx.bezierCurveTo(-46, -6, -24, -44, 0, -18); ctx.bezierCurveTo(24, -44, 46, -6, 0, 26); ctx.fill(); ctx.restore();
  ctx.restore();
}
function fluffBits(cx, cy, gt, n = 18) {   // 飘起来的小绒毛
  for (let i = 0; i < n; i++) { const u = (gt * 0.25 + i / n) % 1, x = cx + 220 * Math.sin(i * 2.3 + gt * 0.6), y = cy - u * 380;
    ctx.fillStyle = `rgba(255,240,248,${0.9 * Math.sin(Math.PI * u)})`; ctx.beginPath(); ctx.arc(x, y, 7 + (i % 3) * 3, 0, 7); ctx.fill(); }
}
function purrWaves(x, y, gt, col = '255,143,171') {   // 呼噜声波
  for (let i = 0; i < 4; i++) { const u = (gt * 0.9 + i / 4) % 1;
    ctx.strokeStyle = `rgba(${col},${0.8 * (1 - u)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, 60 + u * 220, -2.4, -0.7); ctx.stroke(); }
}
function sunRays(x, y, gt, k = 1) {   // 暖阳光芒
  ctx.save(); ctx.translate(x, y); ctx.rotate(gt * 0.15); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); const l = 380 + 60 * Math.sin(gt * 2 + i);
    const g = ctx.createLinearGradient(0, 0, l, 0); g.addColorStop(0, `rgba(255,214,120,${0.5 * k})`); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(l, -46); ctx.lineTo(l, 46); ctx.lineTo(0, 18); ctx.fill(); }
  ctx.restore();
}
function noiseWords(gt, k) {   // “这世界吵吵又闹闹”
  if (k <= 0) return;
  const ws = [['嘀嘀！', 160, 300], ['叮咚叮咚', 820, 380], ['轰——', 300, 820], ['哔哔哔', 840, 760], ['咚咚咚', 190, 560], ['滴滴滴', 680, 230], ['喂喂？', 600, 980], ['叮——', 930, 560]];
  ws.forEach(([s, x, y], i) => { const j = 10 * k; ctx.globalAlpha = k;
    txt(s, x + j * Math.sin(gt * 31 + i), y + j * Math.cos(gt * 27 + i * 2), 54 + (i % 3) * 10, ['#9aa3b5', '#b7a6c9', '#a8b5c2'][i % 3], '#ffffff', 8); });
  ctx.globalAlpha = 1;
}
function moodVignette(k, col = '255,214,170') {
  if (k <= 0) return; const g = ctx.createRadialGradient(540, 900, 300, 540, 900, 1100);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${0.6 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function danmakuMV(gt, lt) {   // 第二遍副歌满屏弹幕
  const msgs = ['我家猫也天天踩我肚皮', '洗澡守门的举手', '听到钥匙就冲刺哈哈', '它真的把你当妈妈', '被认证了', '哭了，我家主子也这样', '小暖阳本阳',
    '呼噜声像拖拉机', '一天到晚跟着我+1', '叼玩具给我的那一刻', '我是它的小小家', '好温柔的歌', '单曲循环了', '猫：妈！', '它只守着你一个人', '泪目'];
  const r = rng(91), cols = ['#ffffff', '#ffe14a', '#ffd3e0', '#bfe3ff', '#ffffff'];
  msgs.forEach((m, i) => {   // 8 条轨道, 同轨道同速度、间隔 800px, 不会叠在一起
    const lane = i % 8, k = Math.floor(i / 8), sp = 230 + lane * 17;
    const x = W + 60 - ((lt * sp + 1600 - k * 800 - lane * 190) % 1600 + 1600) % 1600;
    txt(m, x, 190 + lane * 104, 40, cols[i % cols.length], INK, 7, 'left');
  });
}
function drawHUD(sc, lt, gt) {
  if (sc.n === 'intro' && lt < 5.0 || sc.n === 'end') return;
  const x = 34, y = 330, v = Math.round(momAt(gt));
  ctx.globalAlpha = sc.n === 'intro' ? 0 : 1;
  txt('妈妈指数', x, y, 42, '#fff', INK, 8, 'left');
  txt('M O M  L E V E L', x, y + 34, 18, '#fff', INK, 4, 'left');
  const ns = 92 * (0.75 + 0.25 * back(lt / 0.4));
  ctx.font = `${ns}px ${FONT}`; const nw = ctx.measureText(String(v)).width;
  txt(String(v), x, y + 102, ns, v >= 100 ? '#ffe14a' : '#fff', INK, 10, 'left');
  txt('%', x + nw + 8, y + 118, 46, '#fff', INK, 8, 'left');
  momBar(x, y + 160, v);
  txt(`时间：${sc.tm}`, x, y + 262, 30, '#fff', INK, 7, 'left');
  txt(`它在：${sc.doing}`, x, y + 302, 30, '#fff', INK, 7, 'left');
  ctx.fillStyle = v >= 100 ? RED : PINK; ctx.beginPath(); ctx.roundRect(x, y + 336, 220, 46, 23); ctx.fill();
  txt(v >= 100 ? '认证妈妈' : '黏人 +1', x + 110, y + 360, 28, '#fff');
  ctx.globalAlpha = 1;
}
const LYRICS_ONLY_EN = true;   // 不显示英文翻译
function drawLyric(sc, lt) {
  const { cap, en } = sc; if (!cap) return;
  const fade = clamp((sc.d - lt) / 0.25);
  ctx.globalAlpha = fade;
  let fs = 74; ctx.font = `${fs}px ${FONT}`; while (fs > 44 && ctx.measureText(cap).width > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const y0 = 1590;
  // 逐字弹出 (像 KTV 一样跟着唱)
  const chars = [...cap], cw = chars.map(c => ctx.measureText(c).width), tw = cw.reduce((a, b) => a + b, 0);
  const per = Math.min(0.12, (sc.d * 0.55) / chars.length);
  let xx = 540 - tw / 2;
  chars.forEach((c, i) => { const u = lt - i * per; if (u > 0) txt(c, xx + cw[i] / 2, y0 - 10 * (1 - smooth(u / 0.2)), Math.max(8, fs * back(u / 0.3)), '#ffe14a', '#5a2a4a', 14); xx += cw[i]; });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (!LYRICS_ONLY_EN && lt > 0.25) { ctx.globalAlpha = fade * clamp((lt - 0.25) / 0.3); txt(en, 540, y0 + 74, ew, '#fff', INK, 6); }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 每段镜头
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const note = (s, age, col = 'rgba(66,38,63,0.8)') => L(() => pill(s, 540, 1330, 40, col, '#fff', age));

function setup(sc, lt, dur, gt) {
  const name = sc.n, v2 = sc.v === 2;
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false; bag.visible = false; cushion.visible = false; toyBall.visible = false;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); resetLegs(); cat.raw.legs.forEach(l => l.scale.y = 1);
  cat.raw.bodyPivot.rotation.set(0, 0, 0); cat.raw.bodyPivot.position.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1); girl.legs.forEach(l => l.rotation.set(0, 0, 0));
  girl.headG.rotation.set(0, 0, 0); if (girl.hat) girl.hat.visible = true;
  frontDoor.hinge.rotation.y = 0; bathDoor.hinge.rotation.y = 0; bedMode(false);
  camera.fov = 30;
  const chorus1 = sc.v === 1, mode = { intro: 'dawn', belly: 'dawn', steps: 'dawn', headbump: 'dawn', nobed: 'dawn', keys: 'dusk', wait: 'dusk', nomama: 'dusk',
    listen: 'dusk', sit: 'dusk', flower: 'dusk', evening: lt > 3 ? 'night' : 'dusk', play: 'dusk', bedtime: 'night', pillow: 'night', night: 'night', end: 'night' }[name] || (chorus1 ? 'dusk' : 'day');
  lighting(mode === 'dawn' ? 'dusk' : mode, gt);
  if (mode === 'dawn') { setSky('#ffb0c8', '#ffe0b0'); hemi.intensity = 1.6; lampLight.intensity = 0; lampShade.material.emissiveIntensity = 0.1; }
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  tree.rotation.set(0, 0, 0);
  balls.forEach((b, i) => { const [x, r, z] = b.userData.home; b.visible = !['bath', 'hurry', 'toy', 'play', 'keys', 'wait', 'nomama', 'follow', 'noisy', 'onlyme'].includes(name); b.position.set(x, r + 0.04 * Math.abs(Math.sin(gt * 3 + i)), z); });
  const [hh, mm] = (sc.tm || '06:20').replace('周六 ', '').split(':').map(Number);
  setClock(hh, mm + lt * 0.5);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  const pat = Math.max(0, Math.sin(gt * 4));
  switch (name) {
    case 'intro': {   // 清晨全景: 主人还在睡, 猫在爬架顶上伸懒腰, 然后看向床
      bedMode(true); lieGirl(gt, { sleep: true, headYaw: 0.15 });
      const lv = TREE.levels[2];
      placeCat(TREE.x + lv[0], lv[1], TREE.z + 0.05, 0.5 + 0.4 * smooth((lt - 2.5) / 1), 0.5);
      cat.update(gt, { eyes: lt < 2.2 ? 'closed' : 'normal', mouth: lt > 1.0 && lt < 2.0 ? 'o' : 'w', pitch: lt < 2 ? -0.3 : 0.15, yaw: lt > 2.5 ? 0.5 : 0, look: 0.8, lie: lt < 1.0, tails: TAIL_SOFT });
      camPos = [0.9, 3.2, 9.8]; camTgt = [0.8, 1.5, -1.4]; camera.fov = 38;
      L(() => { const [x, y] = proj(girl.root, [0, 2.6, 0.6]); zzz(x, y - 40, gt, 0.8); });
      L(() => { if (lt > 1.0 && lt < 2.2) { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('哈～欠', x + 40, y - 30, 46, LAV, lt - 1.0); } });
      break;
    }
    case 'belly': {   // 它从被子脚那头一路走上来, 踩上肚皮
      bedMode(true); lieGirl(gt, { sleep: lt < 3.2, shock: lt > 3.2 && lt < 3.9, headYaw: lt > 3.2 ? 0.35 : 0.1, look: 0.4 });
      const u = smooth(lt / 2.6);
      placeCat(lerp(2.7, 2.35, u), BLK, lerp(0.1, -1.2, u), Math.PI + 1.45 * smooth((lt - 2.2) / 0.5), 0.42);
      cat.update(gt, { walk: u < 1 ? 1 : 0, pitch: 0.2, eyes: u < 1 ? 'normal' : 'half', look: 0.3, lookY: 0.6, tails: TAIL_UP });
      if (u >= 1) knead(gt, 7);
      camPos = [-1.6, 4.4, 1.3]; camTgt = [2.0, 1.2, -1.5]; camera.fov = 42;
      [2.7, 3.2, 3.7, 4.2].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 0.2, 0.6]); pop('踩', x + (k % 2 ? 110 : -110), y + 10, 54, PINK, lt - t0, 0.45); }));
      L(() => { const [x, y] = proj(girl.root, [0, 2.7, 0.5]); if (lt < 3.0) zzz(x, y - 30, gt, 0.7); else pop('唔…？', clamp(x, 200, 880), y - 60, 56, SKY, lt - 3.2); });
      note('06:30 · 闹钟还没响', lt - 0.6);
      break;
    }
    case 'steps': {   // 特写: 小爪子一步一步
      bedMode(true); lieGirl(gt, { sleep: false, headYaw: 0.3, look: 0.5 });
      const k = Math.floor(lt / 1.0), f = smooth((lt % 1.0) / 0.5), u = clamp((k + f) / 4.6);
      placeCat(2.25 - 0.06 * Math.sin(k * 2), BLK, lerp(-0.7, -1.3, u), Math.PI + 0.5, 0.42);
      cat.update(gt, { walk: f < 1 ? 0.8 : 0, pitch: 0.35, lookY: 1, look: 0, tails: TAIL_UP, ears: 0 });
      cat.raw.legs.forEach((l, i) => { l.rotation.x = (i === k % 2 && f < 1) ? -0.7 * Math.sin(Math.PI * f) : 0; });
      camPos = [-1.2, 2.6, 0.2]; camTgt = [2.2, 1.1, -1.0]; camera.fov = 40;
      const steps = [];
      for (let j = 0; j <= Math.min(k, 4); j++) { const z = lerp(-0.7, -1.3, clamp(j / 4.6)) + 0.18; steps.push([[2.32 + (j % 2 ? 0.08 : -0.08), BLK + 0.01, z], j * 1.0 + 0.5]); }
      L(() => pawPrints(steps, 0, lt));
      ['一步', '两步', '三步', '四步'].forEach((s, j) => L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop(s, clamp(x + (j % 2 ? 140 : -140), 180, 900), y - 40 - j * 30, 52, PINK, lt - j * 1.0 - 0.3, 0.9); }));
      L(() => pill('（轻一点…再轻一点）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.4));
      break;
    }
    case 'headbump': {   // 主人伸出手, 它用脑袋一下一下顶
      bedMode(true);
      const bump = Math.max(0, Math.sin(lt * 5.5));
      lieGirl(gt, { headYaw: 0.45, look: 0.8, armRX: -1.35 - 0.12 * bump, armRZ: 0.3 });
      placeCat(2.35, BLK, -1.3, -Math.PI / 2 - 0.5, 0.42);
      cat.update(gt, { pitch: 0.35 - 0.25 * bump, tilt: -0.3, yaw: -0.2, eyes: 'happy', ears: 0.2, tails: TAIL_UP });
      cat.root.position.x += 0.05 * bump;
      camPos = [-1.4, 4.2, 1.2]; camTgt = [2.0, 1.25, -1.6]; camera.fov = 40;
      [0.2, 1.35, 2.5].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('顶顶', x - 150 + k * 40, y - k * 40, 50, PINK, lt - t0, 0.9); }));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble('摸摸！', clamp(x + 140, 220, 860), y - 80, 48, lt - 0.8); });
      break;
    }
    case 'nobed': {   // A: 摸摸摸  B: 想起床 → 被一屁股压回去
      bedMode(true);
      if (lt < 3.2) {
        lieGirl(gt, { headYaw: 0.45, look: 0.8, armRX: -1.2 + 0.2 * Math.sin(gt * 6), armRZ: 0.5 + 0.25 * Math.sin(gt * 6) });
        placeCat(2.35, BLK, -1.3, -Math.PI / 2 - 0.5, 0.42);
        cat.update(gt, { pitch: 0.25, tilt: -0.35 + 0.1 * Math.sin(gt * 6), eyes: 'happy', ears: 0.35, tails: TAIL_SOFT });
        camPos = [-1.4, 4.2, 1.2]; camTgt = [2.0, 1.25, -1.6]; camera.fov = 40;
        L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); bubble('还要～', clamp(x + 150, 220, 860), y - 60, 46, lt - 0.5); });
        L(() => { const [x, y] = proj(cat.root, [0, 1.2, 0]); pop('呼噜呼噜', clamp(x - 120, 220, 860), y + 140, 46, LAV, lt - 1.4); });
      } else {
        shot = 3.2; const s = lt - 3.2;
        const rise = 0.55 * smooth((s - 0.2) / 0.5) * (1 - smooth((s - 1.3) / 0.4));
        lieGirl(gt, { shock: s > 1.2 && s < 2.4, headYaw: 0.2, look: 0.5, armLX: -0.3 - 1.0 * rise, armRX: -0.3 - 1.0 * rise });
        girl.headG.rotation.x = 0.45 + 0.6 * rise;
        const j = smooth((s - 0.8) / 0.5);
        placeCat(lerp(1.2, 2.3, j), BLK + Math.sin(Math.PI * j) * 0.7, lerp(-0.9, -1.5, j), -Math.PI / 2, 0.44);
        cat.update(gt, { lie: j >= 1, eyes: j >= 1 ? 'happy' : 'normal', pitch: 0.1, yaw: -0.5, tails: TAIL_SOFT });
        camPos = [-1.4, 4.2, 1.2]; camTgt = [2.0, 1.25, -1.6]; camera.fov = 42;
        L(() => { if (s > 0.1) keysIcon(830, 330, -1); pop('叮铃铃', 760, 300, 56, ORANGE, s - 0.05, 1.1); });
        L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('啪叽', x, y - 20, 70, PINK, s - 1.3, 1.2); });
        L(() => { const [x, y] = proj(girl.root, [0, 2.8, 0.6]); bubble('起…不来…', clamp(x - 80, 220, 860), y - 120, 44, s - 1.8, INK); });
        note('（不摸够，别想起床）', s - 2.2);
      }
      break;
    }
    case 'bath': case 'hurry': {   // 守在浴室门口 / 小声喵喵催
      const hurry = name === 'hurry';
      placeCat(2.75, 0, 1.6, hurry ? Math.PI / 2 - 0.6 : Math.PI / 2, 0.55);
      const mo = hurry && (lt % 1.1) < 0.45;
      cat.update(gt, { pitch: hurry ? -0.25 : -0.15, yaw: hurry ? -0.15 * Math.sin(lt * 2) : 0, lookY: -0.4, mouth: mo ? 'o' : 'w', ears: 0, tails: TAIL_CURL });
      catSit(1);
      if (hurry) { camPos = [3.5, 1.4, 6.2]; camTgt = [2.8, 1.0, 1.6]; camera.fov = 40; }
      else { camPos = [0.9, 1.9, 7.0]; camTgt = [2.9, 1.05, 1.6]; camera.fov = 40; }
      L(() => { const v = new THREE.Vector3(3.7, 2.45, 1.6).project(camera); steam((v.x + 1) / 2 * W, (1 - v.y) / 2 * H, gt); });
      L(() => { const v = new THREE.Vector3(3.7, 2.0, 1.6).project(camera); pop('哗啦啦～', clamp((v.x + 1) / 2 * W - 80, 200, 860), (1 - v.y) / 2 * H - 120, 50, SKY, lt - 0.3); });
      if (!hurry) note('（寸步不离的门卫）', lt - 1.2);
      else ['喵…', '喵～', '快点～'].forEach((s, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble(s, clamp(x - 120 + k * 110, 200, 880), y - 40 - k * 100, 40 + k * 4, lt - 0.2 - k * 1.1); }));
      break;
    }
    case 'keys': {   // 钥匙一响, 一阵风冲到门口
      const ru = smooth((lt - 1.1) / 1.4);
      const ears = lt > 0.5;
      placeCat(lerp(0.9, -3.05, ru), 0, lerp(0.8, 1.5, ru), ru > 0 && ru < 1 ? -Math.PI / 2 - 0.15 : (ru >= 1 ? -Math.PI / 2 : 0.3), 0.55);
      cat.update(gt, { lie: lt < 1.0, run: ru > 0 && ru < 1 ? 1 : 0, eyes: lt < 0.5 ? 'closed' : 'normal', pitch: ears && lt < 1.1 ? -0.2 : 0, yaw: lt > 0.5 && lt < 1.1 ? -0.7 : 0, tails: ru > 0 ? { ...TAIL_UP, lean: -1.3, amp: 0.1 } : TAIL_SOFT });
      if (ru >= 1) catSit(1);
      camPos = [-0.6, 2.8, 11.0]; camTgt = [-1.4, 0.9, 1.0]; camera.fov = 38; shake = ru > 0 && ru < 1 ? 0.02 : 0;
      L(() => { const v = new THREE.Vector3(-3.7, 1.6, 1.5).project(camera); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; keysIcon(x + 70, y - 60, lt - 0.3); pop('叮铃', x + 170, y - 180, 50, ORANGE, lt - 0.35); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('！', x, y - 20, 90, RED, lt - 0.55, 0.7); });
      L(() => speedLines(gt, ru > 0.05 && ru < 0.95 ? 0.8 : 0, 9));
      L(() => { if (ru > 0.05 && ru < 1) { const [x, y] = proj(cat.root, [0, 1, -1.5]); pop('嗖——', x + 120, y - 60, 70, SKY, lt - 1.2, 1.4); } });
      break;
    }
    case 'wait': {   // 蹲在门边等
      placeCat(-2.85, 0, 1.6, 0.4, 0.55);
      cat.update(gt, { pitch: -0.2, tilt: 0.25 * Math.sin(lt * 1.2), yaw: -1.0 + 0.9 * smooth((lt - 2.6) / 0.6), look: 0.6, lookY: -0.6, tails: TAIL_CURL });
      catSit(1);
      camPos = [0.6, 1.7, 5.8]; camTgt = [-2.9, 1.0, 1.4]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); const n = 1 + Math.floor((lt * 2) % 3); pop('等' + '…'.repeat(n), x + 30, y - 20, 56, INK, 0.5); });
      note('（门一响，它就在）', lt - 1.0);
      break;
    }
    case 'nomama': {   // 门开了, 她进门; 它喵一声 (翻译: 妈妈你回来啦)
      frontDoor.hinge.rotation.y = -1.45 * smooth(lt / 0.8);
      const wi = smooth((lt - 0.4) / 1.4);
      standGirl(lerp(-3.55, -2.3, wi), 1.15, Math.PI / 2 - 0.2, gt, { walk: wi < 1, headYaw: 0.3, look: 0.6, wave: lt > 1.9 });
      girl.headG.rotation.x = 0.25;
      placeCat(-2.0, 0, 1.95, -Math.PI / 2 - 0.5, 0.55);
      cat.update(gt, { pitch: -0.55, yaw: -0.25, lookY: -1, mouth: lt > 1.6 && lt < 2.4 ? 'o' : 'w', tails: TAIL_UP, hop: lt > 2.4 ? 0.2 : 0 });
      bag.visible = true; bag.position.copy(girl.hand(1, new THREE.Vector3())).add(new THREE.Vector3(0, -0.34, 0)); bag.rotation.y = Math.PI / 2;
      camPos = [1.6, 2.0, 7.2]; camTgt = [-2.4, 1.3, 1.5]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble('喵！', clamp(x + 80, 220, 860), y - 50, 52, lt - 1.6); });
      L(() => pill('翻译：妈妈你回来啦', 540, 1330, 42, PINK, '#fff', lt - 2.3));
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); pop('我回来啦～', clamp(x, 220, 860), y - 30, 46, SKY, lt - 1.0); });
      break;
    }
    case 'listen': {   // 她招手 “过来～”, 它就小跑过来
      standGirl(-0.7, 0.0, 0.5, gt, { headYaw: 0.25, look: 0.7, reach: lt < 1.8, nod: lt > 2.4 });
      girl.headG.rotation.x = 0.25;
      const u = smooth((lt - 0.6) / 1.4);
      placeCat(lerp(2.2, 0.5, u), 0, lerp(1.9, 0.9, u), -Math.PI / 2 - 0.5 * u - 0.2, 0.55);
      cat.update(gt, { walk: u > 0 && u < 1 ? 1.4 : 0, pitch: u >= 1 ? -0.45 : -0.1, yaw: u >= 1 ? -0.2 : 0, lookY: -0.8, look: -0.5, tails: TAIL_UP });
      if (u >= 1) catSit(1);
      camPos = [1.0, 2.1, 9.2]; camTgt = [0.0, 1.2, 0.6]; camera.fov = 38;
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); bubble('过来～', clamp(x - 30, 220, 860), y - 40, 46, lt - 0.2, SKY); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('来啦！', x + 60, y - 20, 50, PINK, lt - 1.9); });
      break;
    }
    case 'sit': {   // “坐下！” → 真的坐下
      standGirl(-0.7, 0.0, 0.55, gt, { headYaw: 0.25, look: 0.7, reach: lt > 0.2 && lt < 1.4, armsUp: lt > 2.3 });
      girl.headG.rotation.x = 0.25;
      placeCat(0.5, 0, 0.9, -Math.PI / 2 - 0.7, 0.55);
      const sk = smooth((lt - 1.1) / 0.35);
      cat.update(gt, { pitch: -0.45, yaw: -0.15, lookY: -0.8, look: -0.4, tails: TAIL_UP, eyes: lt > 2.3 ? 'happy' : 'normal' });
      catSit(sk);
      camPos = [1.9, 1.7, 8.0]; camTgt = [0.15, 1.1, 0.6]; camera.fov = 38;
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); bubble('坐下！', clamp(x - 30, 220, 860), y - 40, 52, lt - 0.2, SKY); });
      L(() => { const [x, y] = proj(cat.root, [0, 0.4, 0]); pop('啪嗒', x + 90, y, 56, PINK, lt - 1.4); starBurst(x, y + 40, lt - 1.35); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); pop('好乖！', clamp(x + 60, 220, 860), y - 140, 56, ORANGE, lt - 2.4); });
      floatHearts(lt - 2.3, lt > 2.3 ? 8 : 0, 0.2, 0.8, 1.0, 1.0, 2.2, 0.22);
      break;
    }
    case 'flower': {   // 尾巴摇成一朵小花
      standGirl(-0.7, -0.2, 0.4, gt, { headYaw: 0.2, look: 0.6 });
      placeCat(0.3, 0, 0.9, -Math.PI / 2 - 0.9, 0.55);
      const bl = smooth((lt - 0.4) / 0.8);
      const n = 1 + Math.round(6 * bl);
      cat.update(gt, { pitch: -0.4, yaw: -0.2, eyes: 'happy', tails: { mode: 'fan', n, a0: -1.25 * bl, a1: 1.25 * bl, lean: lerp(-0.2, 0.1, bl), amp: 0.22, hz: 1.6, curl: 0.25 } });
      catSit(1);
      camPos = [2.8, 2.0, 6.6]; camTgt = [-0.1, 1.2, 0.4]; camera.fov = 40;
      L(() => { cat.root.updateMatrixWorld(true); const [x, y] = proj(cat.raw.tailBase, [0, 1.2, 0]); pop('开花啦', clamp(x, 200, 880), y - 120, 58, PINK, lt - 1.2); });
      L(() => { cat.root.updateMatrixWorld(true); const [x, y] = proj(cat.raw.tailBase, [0, 0.9, 0]); if (lt > 0.8) { const r = rng(4); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + gt * 0.8, d = 160 + 20 * Math.sin(gt * 3 + i);
        ctx.fillStyle = ['#ffb3cf', '#ffe14a', '#ffffff'][i % 3]; ctx.globalAlpha = clamp((lt - 0.8) / 0.4); ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 22, 12, a, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } });
      break;
    }
    // ------------------------------------------------ 副歌 (v1 傍晚, v2 周六白天 + 满屏弹幕)
    case 'mama': {   // 腿上踩奶, 大字 “妈妈”
      sitGirl(-0.2, 0.0, v2 ? -0.25 : 0.3, gt, { headYaw: 0, look: 0.2, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3 });
      girl.headG.rotation.x = 0.1;
      catOnLap(gt, 0.15, { s: 0.42, fwd: 0.85, pitch: 0.25, yaw: 0.25, eyes: 'half', ears: 0.15, tails: TAIL_SOFT });
      knead(gt, 6.5);
      camPos = v2 ? [-1.3, 2.1, 6.0] : [0.8, 2.0, 6.2]; camTgt = [0.0, 1.15, 0.5]; camera.fov = 40;
      [0.2, 0.68, 1.16, 1.64, 2.12].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 0.1, 0.6]); pop('踩', x + (k % 2 ? 110 : -110), y + 20, 54, PINK, lt - t0, 0.45); }));
      L(() => { const a = lt - 0.15; if (a < 0) return; const s = back(a / 0.4); ctx.save(); ctx.translate(560, 300); ctx.scale(s, s); ctx.rotate(-0.06);
        txt('妈 妈', 0, 0, 150, '#ffffff', PINK, 22); ctx.restore(); });
      floatHearts(lt, 10, -0.1, 1.0, 0.6, 1.4, 2.6, 0.24);
      break;
    }
    case 'home': {   // 抱在怀里 + 一个“家”的轮廓
      const p0 = Math.max(0, Math.sin(gt * 4));
      sitGirl(-0.2, 0.1, v2 ? 0.0 : 0.3, gt, { headYaw: 0, look: 0, armLX: -1.05, armLZ: -0.45, armRX: -1.75 + 0.3 * p0, armRZ: -0.2 });
      girl.headG.rotation.x = 0.06; girl.headG.rotation.z = 0.12 * Math.sin(lt * 1.2);
      const p = girl.root.localToWorld(_v.set(0.05, 1.42, 0.6)).clone();
      placeCat(p.x, p.y, p.z, girl.root.rotation.y + 0.35, 0.4);
      cat.update(gt, { pitch: 0.12 * p0, yaw: 0.15, tilt: 0.2, eyes: 'happy', tails: TAIL_SOFT });
      cat.raw.legs.forEach(l => l.rotation.x = -0.6);
      camPos = v2 ? [-0.3, 1.7, 5.4] : [0.6, 1.8, 5.8]; camTgt = [-0.1, 1.25, 0.4]; camera.fov = 40;
      L(() => { const [x, y] = proj(girl.root, [0, 1.9, 0.3]); houseOutline(x, y, 560, 560, lt - 0.3); });
      L(() => { const [x, y] = proj(girl.root, [0, 4.6, 0]); pop('家', x, y - 40, 90, PINK, lt - 0.8); });
      break;
    }
    case 'toy': {   // 叼着球走过来, 放在脚边
      sitGirl(-0.5, -0.1, v2 ? 0.15 : 0.45, gt, { headYaw: 0.35, look: 0.7, shock: lt > 1.9 && lt < 2.3, armLX: -0.45, armLZ: -0.3, armRX: lt > 2.1 ? -1.1 : -0.45, armRZ: 0.3 });
      girl.headG.rotation.x = 0.25;
      const u = smooth(lt / 1.7);
      placeCat(lerp(2.4, 0.95, u), 0, lerp(2.0, 1.4, u), -Math.PI / 2 - 0.35, 0.55);
      cat.update(gt, { walk: u < 1 ? 1.3 : 0, pitch: u < 1 ? 0.1 : -0.35, yaw: u < 1 ? 0 : -0.2, lookY: -0.6, tails: TAIL_UP, mouth: 'o', eyes: lt > 2.1 ? 'happy' : 'normal' });
      toyBall.visible = true;
      if (lt < 1.8) toyBall.position.copy(mouthPoint(0.7, 0.1));
      else { const d = lt - 1.8, mp = mouthPoint(0.7, 0.1); toyBall.position.set(lerp(mp.x, 0.55, clamp(d / 0.4)), Math.max(0.15, mp.y - 4.9 * d * d) + 0.15 * Math.abs(Math.sin(d * 9)) * Math.exp(-d * 3), lerp(mp.z, 1.2, clamp(d / 0.4))); }
      toyBall.rotation.z = -gt * 2;
      camPos = v2 ? [2.4, 1.9, 7.0] : [1.7, 1.6, 7.0]; camTgt = [0.3, 0.85, 0.8]; camera.fov = 40;
      L(() => { const [x, y] = projP([toyBall.position.x, toyBall.position.y + 0.3, toyBall.position.z]); pop('咚', x + 70, y - 30, 54, ORANGE, lt - 1.95); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); bubble('给你！', clamp(x + 60, 220, 860), y - 50, 46, lt - 2.0); });
      break;
    }
    case 'fluff': {   // 毛茸茸地贴着
      sitGirl(-0.4, 0.0, v2 ? 0.1 : 0.35, gt, { headYaw: -0.45, look: -0.6, armLX: -0.5, armLZ: -0.6 + 0.15 * Math.sin(gt * 4), armRX: -0.45, armRZ: 0.3 });
      girl.headG.rotation.z = -0.15;
      const s_ = Math.sin(lt * 3);
      const gp = girl.root.localToWorld(_v.set(-0.95, 0, 0.35)).clone();
      placeCat(gp.x, 0, gp.z, girl.root.rotation.y + 0.05 * s_, 0.5);
      cat.update(gt, { tilt: 0.45 + 0.12 * s_, yaw: 0.35, eyes: 'happy', ears: 0.2, tails: TAIL_SOFT });
      cat.root.rotation.z = 0.08 + 0.05 * s_;
      camPos = v2 ? [-1.8, 1.7, 4.6] : [-0.6, 1.5, 4.8]; camTgt = [-0.9, 0.9, 0.3]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 1.5, 0]); fluffBits(x, y, gt); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('贴贴', x - 60, y - 40, 56, PINK, lt - 0.3); });
      break;
    }
    case 'mama2': {   // 腿上抬头喵: “妈～”
      sitGirl(-0.2, 0.0, v2 ? 0.0 : 0.3, gt, { headYaw: 0, look: 0.2, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3 });
      girl.headG.rotation.x = 0.22;
      catOnLap(gt, 0.25, { fwd: 0.8, pitch: -0.55, yaw: 0.9, tilt: 0.15, lookY: -1, look: -0.6, mouth: (lt % 1.2) < 0.5 ? 'o' : 'w', tails: TAIL_UP });
      camPos = v2 ? [-0.6, 2.6, 5.6] : [0.9, 2.5, 6.0]; camTgt = [0.0, 1.1, 0.45]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble('喵～（妈妈）', clamp(x + 60, 260, 820), y - 40, 46, lt - 0.2); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.4, 0]); pop('哎～', clamp(x - 80, 160, 900), y - 20, 60, SKY, lt - 1.2); });
      floatHearts(lt, 8, -0.1, 1.2, 0.6, 1.0, 2.2, 0.2);
      break;
    }
    case 'follow': {   // 你走到哪, 它跟到哪
      const gx = lerp(v2 ? -1.6 : 2.0, v2 ? 2.0 : -1.6, clamp(lt / dur)), dir = v2 ? 1 : -1;
      standGirl(gx, 1.05, dir * Math.PI / 2, gt, { walk: true, walkHz: 7, headYaw: lt > 1.4 ? -dir * 0.9 : 0, look: 0.8 });
      girl.root.position.y = 0.04 * Math.abs(Math.sin(gt * 7));
      placeCat(gx - dir * 1.05 + 0.05 * Math.sin(gt * 4), Math.abs(Math.sin(gt * 9)) * 0.04, 1.35, dir * Math.PI / 2, 0.55);
      cat.update(gt, { walk: 1.6, pitch: -0.25, yaw: 0.1, lookY: -0.5, tails: { ...TAIL_UP, hz: 2.5 } });
      camPos = [gx - dir * 0.5, 2.1, 10.2]; camTgt = [gx - dir * 0.5, 1.35, 1.1]; camera.fov = 38;
      [0.3, 1.0, 1.7].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('跟～', x, y - 20, 46, SKY, lt - t0, 0.6); }));
      L(() => { if (lt > 1.4) { const [x, y] = proj(girl.root, [0, 3.2, 0]); bubble('又跟着我呀？', clamp(x, 220, 860), y - 50, 40, lt - 1.5, INK); } });
      break;
    }
    case 'face': {   // 抱起来蹭手心、蹭脸
      sitGirl(-0.2, 0.1, v2 ? 0.0 : 0.25, gt, { sleep: lt > 1.4, headYaw: 0.25, look: 0.5, armLX: -1.3, armLZ: -0.5, armRX: -1.5, armRZ: 0.15 });
      girl.headG.rotation.z = -0.18;
      const s_ = Math.sin(lt * 4);
      const p = girl.root.localToWorld(_v.set(0.7, 2.1, 0.8)).clone();
      placeCat(p.x, p.y, p.z, girl.root.rotation.y - 1.3 + 0.1 * s_, 0.36);
      cat.update(gt, { tilt: 0.5 + 0.15 * s_, yaw: -0.3, eyes: 'happy', ears: 0.3, tails: TAIL_SOFT });
      cat.raw.legs.forEach(l => l.rotation.x = -0.5);
      camPos = v2 ? [2.4, 2.7, 5.4] : [1.9, 2.6, 5.9]; camTgt = [0.15, 2.0, 0.4]; camera.fov = 40;
      [0.2, 0.9, 1.6, 2.3].forEach((t0, k) => L(() => { const [x, y] = proj(cat.root, [0, 1.8, 0]); pop(k < 2 ? '蹭手心' : '蹭蹭脸', x + (k % 2 ? 140 : -140), y - k * 20, 48, PINK, lt - t0, 0.9); }));
      floatHearts(lt, 10, 0.2, 1.8, 0.6, 1.0, 2.2, 0.2);
      break;
    }
    case 'purr': {   // 团在腿上呼噜, 像在说悄悄话
      sitGirl(-0.2, 0.0, v2 ? -0.1 : 0.3, gt, { headYaw: 0.15, look: 0.3, armLX: -0.6, armLZ: -0.2, armRX: -0.75 + 0.15 * pat, armRZ: 0.4 });
      girl.headG.rotation.x = 0.28; girl.headG.rotation.z = 0.12;
      catOnLap(gt, 0.6, { s: 0.45, fwd: 0.7, lie: true, eyes: 'closed', pitch: 0.2, tilt: 0.25, ears: 0.1, tails: TAIL_CURL });
      cat.raw.bodyPivot.scale.y *= 1 + 0.05 * Math.sin(gt * 9);
      camPos = v2 ? [-0.9, 2.1, 4.4] : [0.6, 2.1, 4.6]; camTgt = [-0.05, 1.15, 0.5]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, 1.3, 0]); purrWaves(x, y, gt); pop('咕噜咕噜', clamp(x + 120, 220, 860), y - 140, 50, LAV, lt - 0.3); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); bubble('嗯嗯，我听着呢', clamp(x, 260, 820), y - 60, 38, lt - 1.4, SKY); });
      if (v2) floatHearts(lt, 12, -0.1, 1.0, 0.6, 1.4, 2.8, 0.22);
      break;
    }
    // ------------------------------------------------ 第二段主歌 (周六白天)
    case 'noisy': case 'onlyme': {
      const only = name === 'onlyme';
      standGirl(-1.6, -2.1, 0.15 + (only ? 0.35 * smooth((lt - 0.3) / 0.8) : 0), gt, { headYaw: only ? 0.45 : 0.25 * Math.sin(gt * 3), look: only ? 0.7 : 0, shock: !only && lt > 0.8 && lt < 3.2 });
      if (only) girl.headG.rotation.x = 0.3 * smooth((lt - 0.3) / 0.8);
      placeCat(-0.6, 0, -1.3, -Math.PI / 2 - 0.5, 0.55);
      cat.update(gt, { pitch: -0.45, yaw: only ? -0.35 : -0.2, lookY: -0.8, look: -0.4, eyes: only && lt > 1.6 ? 'happy' : 'normal', tails: only ? TAIL_UP : TAIL_CURL });
      catSit(1);
      if (only) cat.root.position.x += -0.25 * smooth((lt - 0.8) / 0.6);
      camPos = only ? [0.2, 1.8, 4.6] : [0.0, 2.2, 6.0]; camTgt = [-1.1, 1.35, -1.8]; camera.fov = 40; shake = only ? 0 : 0.012;
      const nk = only ? 1 - smooth(lt / 1.2) : smooth(lt / 0.6);
      L(() => noiseWords(gt, nk));
      if (only) {
        L(() => moodVignette(smooth((lt - 0.6) / 1.0)));
        L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('只看着你', clamp(x + 60, 220, 860), y - 60, 54, PINK, lt - 1.6); });
        floatHearts(lt - 1.4, lt > 1.4 ? 8 : 0, -1.0, 0.9, -1.4, 0.8, 2.0, 0.2);
      }
      break;
    }
    case 'sitlie': {   // A: 沙发上她坐, 它卧旁边  B: 地毯上她坐, 它贴着腿卧
      if (lt < 2.45) {
        sofaGirl(-2.55, gt, { headYaw: 0.35, look: 0.6, armRX: -0.5, armRZ: 0.25 });
        placeCat(-1.6, SEAT_Y, -2.3, -0.2, 0.42);
        cat.update(gt, { lie: lt > 0.6, pitch: 0.1, yaw: -0.4, eyes: lt > 1.0 ? 'happy' : 'normal', tails: TAIL_CURL, dropY: lt < 0.6 ? drop(lt) * 0.25 : 0 });
        camPos = [0.2, 2.0, 2.6]; camTgt = [-2.1, 1.25, -2.4]; camera.fov = 42;
        L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0]); pop('卧', x, y - 20, 80, PINK, lt - 0.7); });
        L(() => pill('她坐沙发 → 它卧沙发', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 0.9));
      } else {
        shot = 2.45; const s = lt - 2.45;
        sitGirl(0.4, 0.2, -0.3, gt, { headYaw: -0.3, look: -0.5, armLX: -0.45, armLZ: -0.3, armRX: -0.45, armRZ: 0.3 });
        const gp = girl.root.localToWorld(_v.set(-0.75, 0, 0.7)).clone();
        placeCat(gp.x, 0, gp.z, girl.root.rotation.y + 0.3, 0.5);
        cat.update(gt, { lie: s > 0.5, eyes: s > 0.9 ? 'happy' : 'normal', yaw: 0.4, tails: TAIL_CURL, dropY: s < 0.5 ? drop(s) * 0.3 : 0 });
        camPos = [-0.6, 2.0, 5.2]; camTgt = [0.1, 0.8, 0.6]; camera.fov = 40;
        L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('卧', x, y - 20, 80, PINK, s - 0.6); });
        L(() => pill('她坐地毯 → 它卧地毯', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', s - 0.8));
      }
      break;
    }
    case 'sunny': {   // 像一团不肯走的小暖阳
      sitGirl(-0.2, 0.0, 0.3, gt, { sleep: lt > 2.5, headYaw: 0, look: 0.2, armLX: -0.6, armLZ: -0.2, armRX: -0.75 + 0.15 * pat, armRZ: 0.4 });
      girl.headG.rotation.x = 0.2;
      catOnLap(gt, 0.6, { s: 0.45, fwd: 0.7, lie: true, eyes: 'closed', pitch: 0.2, tilt: 0.25, ears: 0.1, tails: TAIL_CURL });
      sun.intensity = 3.0; bloom.strength = 0.4; hemi.color.set('#fff0d8');
      camPos = [0.6, 2.2, 4.8]; camTgt = [-0.05, 1.2, 0.5]; camera.fov = 40;
      L(() => { const [x, y] = projP([-1.9, 3.4, -3.3]); sunRays(x, y, gt, 0.8 * smooth(lt / 0.8)); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('暖', x + 150, y - 60, 90, ORANGE, lt - 0.5); });
      L(() => pill('猫的体温约 38.5℃，抱着像个小暖炉', 540, 1330, 36, 'rgba(66,38,63,0.8)', '#fff', lt - 1.3));
      L(() => moodVignette(0.6, '255,200,120'));
      break;
    }
    // ------------------------------------------------ 间奏: 玩球 → 傍晚依偎 → 睡觉时间
    case 'play': {
      sitGirl(-1.1, 0.3, 0.7, gt, { headYaw: 0.25, look: 0.6, armsUp: (lt % 3) > 2.2, armLX: -0.45, armLZ: -0.3, armRX: -1.0, armRZ: 0.3 });
      const ph = (lt % 3) / 3, go = ph < 0.5, k = go ? smooth(ph * 2) : 1 - smooth((ph - 0.5) * 2);
      toyBall.visible = true; toyBall.position.set(lerp(-0.3, 0.75, k), 0.15, lerp(0.75, 1.2, k)); toyBall.rotation.z = -k * 12;
      placeCat(lerp(0.6, 1.3, k), 0, lerp(1.2, 1.5, k) + 0.25, -Math.PI / 2 - 0.3, 0.52);
      const bat = !go && ph < 0.62;
      cat.update(gt, { walk: 0.6, pitch: 0.35, lookY: 0.8, look: -0.3, tails: { ...TAIL_UP, amp: 0.3, hz: 2.5 }, eyes: 'normal', hop: 0.25 });
      if (bat) cat.raw.legs[1].rotation.x = -1.3;
      camPos = [0.2, 2.6, 10.5]; camTgt = [0.2, 0.9, 0.9]; camera.fov = 38;
      L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop(bat ? '啪！' : '追！', x, y - 20, 54, bat ? ORANGE : SKY, (lt % 1.5), 1.0); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.3, 0]); pop('哈哈哈', clamp(x, 420, 880), y - 20, 50, PINK, lt - 1.0); });
      break;
    }
    case 'evening': {   // 窗外天慢慢黑下来, 两个窝在沙发上
      sofaGirl(-2.1, gt, { headYaw: 0.2, look: 0.3, sleep: lt > 4.2, armLX: -0.8, armLZ: -0.2, armRX: -0.85 + 0.12 * pat, armRZ: 0.45 });
      girl.headG.rotation.x = 0.2; girl.headG.rotation.z = 0.1;
      const p = girl.root.localToWorld(_v.set(0.05, 1.42, 0.55)).clone();
      placeCat(p.x, p.y - 0.05, p.z, 0.5, 0.42);
      cat.update(gt, { lie: true, eyes: lt > 2 ? 'closed' : 'half', pitch: 0.2, tilt: 0.2, tails: TAIL_CURL });
      setClock(18 + lt * 0.35, (lt * 30) % 60);
      camPos = [0.0, 2.1, 3.2]; camTgt = [-1.9, 1.35, -2.0]; camera.fov = 42;
      L(() => { if (lt > 3) { const [x, y] = proj(cat.root, [0, 1.5, 0]); zzz(x + 20, y, gt, 0.7); } });
      L(() => pill('（天黑了，它还在）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.5));
      break;
    }
    case 'bedtime': {   // 她躺下, 它跳上床
      bedMode(true); lieGirl(gt, { sleep: lt > 3.4, headYaw: lt < 3 ? 0.5 : 0.25, look: 0.8 });
      const j = smooth((lt - 1.2) / 0.9), w2 = smooth((lt - 2.3) / 1.6);
      if (lt < 2.3) placeCat(lerp(0.6, 1.75, j), Math.sin(Math.PI * j) * 1.0 + j * (BED_TOP + 0.05), lerp(-1.0, -1.6, j), -Math.PI / 2 + Math.PI + 0.2, 0.42);
      else placeCat(1.75, BED_TOP + 0.05, lerp(-1.6, -2.45, w2), Math.PI, 0.42);
      cat.update(gt, { walk: lt > 2.3 && w2 < 1 ? 1 : 0, pitch: lt < 1.2 ? -0.4 : 0, tails: TAIL_UP, eyes: w2 >= 1 ? 'happy' : 'normal' });
      camPos = [-0.6, 3.6, 2.6]; camTgt = [2.0, 1.1, -1.7]; camera.fov = 42;
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('嘿咻', x, y - 20, 52, PINK, lt - 1.3, 1.0); });
      L(() => { const [x, y] = proj(girl.root, [0, 2.8, 0.6]); bubble('上来吧～', clamp(x - 80, 220, 860), y - 120, 42, lt - 0.4, SKY); });
      break;
    }
    case 'pillow': case 'night': case 'end': {   // 睡在枕边 / 呼噜说晚安 / 结尾卡
      bedMode(true); lieGirl(gt, { sleep: true, headYaw: -0.35 });
      placeCat(1.72, BED_TOP + 0.05, -2.4, -0.3, 0.4);
      cat.update(gt, { lie: true, eyes: 'closed', pitch: 0.25, tilt: 0.25, yaw: 0.35, tails: TAIL_CURL, ears: 0.1 });
      cat.raw.bodyPivot.scale.y *= 1 + 0.04 * Math.sin(gt * 2.2);
      const off = name === 'night' ? smooth((lt - 3.6) / 0.8) : name === 'end' ? 1 : 0;
      lampLight.intensity *= 1 - 0.85 * off; lampShade.material.emissiveIntensity = 1.3 * (1 - off) + 0.1;
      if (name === 'pillow') { camPos = [-0.2, 3.2, 2.0]; camTgt = [1.95, 1.0, -2.0]; camera.fov = 42; }
      else if (name === 'night') { camPos = [-0.1, 2.9, 0.2]; camTgt = [1.95, 1.0, -2.2]; camera.fov = 40; }
      else { camPos = [-0.4, 3.6, 3.4]; camTgt = [1.8, 1.0, -1.6]; camera.fov = 44; }
      L(() => { const [x, y] = proj(cat.root, [0, 1.5, 0]); zzz(x - 20, y, gt, 0.7); });
      if (name === 'pillow') {
        L(() => { const [x, y] = proj(girl.root, [0, 2.6, 0.6]); zzz(x, y - 40, gt + 0.6, 0.7); });
        L(() => pill('（每天晚上的老位置）', 540, 1330, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.6));
      }
      if (name === 'night') {
        L(() => { const [x, y] = proj(cat.root, [0, 1.3, 0]); purrWaves(x, y, gt, '200,180,255'); pop('呼噜…呼噜…', clamp(x + 40, 420, 860), y - 170, 48, LAV, lt - 0.3); });
        L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); bubble('晚安呐', clamp(x + 120, 220, 860), y - 300, 46, lt - 1.8); });
        L(() => { const [x, y] = proj(girl.root, [0, 2.5, 0.5]); bubble('晚安，宝贝', clamp(x + 40, 220, 860), y - 200, 42, lt - 2.8, SKY); });
      }
      if (name === 'end') floatHearts(lt, 14, 2.0, 1.2, -1.6, 1.6, 2.8, 0.26);
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.n, dur = sc.d, lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(sc, lt, dur, gt);
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 手持晃动 (间奏和结尾慢一点)
  const st = lt - shot, calm = ['intro', 'evening', 'pillow', 'night', 'end'].includes(name);
  const push = 1 - (calm ? 0.1 : 0.06) * (st / dur) - (calm ? 0.06 : 0.12) * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = calm ? 0.05 : 0.08;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  const LYRICS_ONLY = true;   // 屏幕上只留歌词: 不画标签/气泡/HUD/弹幕/标题卡
  if (!LYRICS_ONLY) labels.forEach(f => f());
  if (!LYRICS_ONLY && name === 'intro') {   // 开场标题卡
    const a = back((lt - 0.3) / 0.5), out_ = 1 - smooth((lt - 4.7) / 0.6);
    if (lt > 0.3) {
      ctx.save(); ctx.globalAlpha = out_; ctx.translate(540, 1250 + 8 * Math.sin(lt * 2)); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -170, 840, 340, 40); ctx.fill();
      ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 10; ctx.stroke();
      txt('♪ 它把我当成妈妈 ♪', 0, -50, 76, INK); txt('一只猫和它的“妈妈”的一天', 0, 50, 44, PINK);
      txt('词曲 · 演唱：珍妮', 0, 118, 30, '#9a7a92'); ctx.restore(); ctx.globalAlpha = 1;
    }
  }
  if (!LYRICS_ONLY && name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(540, 480); ctx.scale(back(lt / 0.5), back(lt / 0.5));
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(-430, -210, 860, 400, 44); ctx.fill();
    ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
    txt('它把我当成妈妈', 540, 360, 82, '#ffffff', '#c23f74', 14);
    txt('我把它当成宝贝', 540, 480, 82, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.5);
    txt('你家猫也这样黏你吗？', 540, 620, 54, INK, '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  if (!LYRICS_ONLY && gt >= 106.3 && gt < 129.2) { ctx.globalAlpha = clamp((gt - 106.3) / 0.5) * clamp((129.2 - gt) / 0.5); danmakuMV(gt, gt - 105.95); ctx.globalAlpha = 1; }
  if (!LYRICS_ONLY) drawHUD(sc, lt, gt);
  drawLyric(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (shot && lt - shot >= 0 && lt - shot < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (lt - shot) / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (gt > TOTAL - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TOTAL + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = TOTAL;
window.READY = true;
