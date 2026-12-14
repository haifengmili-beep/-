// 《你哭的时候，狗狗为什么会凑过来？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 温馨版: 傍晚暖光, 节奏舒缓; 画面清晰 (不用景深, bloom 很轻), 不要弹幕.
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
// [时长, 名字, 字幕, 英文, 章节牌]
const SCENES = [
  [3.2, 'hook', '我一哭\n它就悄悄凑了过来', 'Whenever I cry, my dog quietly comes over.', ''],
  [3.0, 'title', '', '', ''],
  [3.4, 'home', '那天她回到家\n一句话也没说，坐在了地上', 'That evening she came home, said nothing, and sat on the floor.', '第一章 · 那天傍晚'],
  [3.0, 'hear', '她小声地哭了\n豆豆的耳朵一下竖了起来', 'She started to cry softly. Doudou\'s ears shot up.', ''],
  [3.0, 'look', '它转过头，看着她的脸\n球也不玩了', 'It turned to look at her face, and forgot about the ball.', ''],
  [3.0, 'smell', '它一步一步走过去\n轻轻闻了闻', 'Step by step it came closer, sniffing softly.', ''],
  [3.4, 'near', '然后把下巴\n轻轻搁在她的腿上', 'Then it rested its chin gently on her lap.', ''],
  [3.4, 'gift', '还把最爱的球，放到她手边\n她哭着哭着，就笑了', 'It even brought her its favorite ball. She laughed through her tears.', ''],
  [6.2, 'why', '狗狗会注意到你的难过\n然后走向你', 'Dogs notice when you are sad, and they come to you.', '第二章 · 为什么'],
  [4.8, 'hug', '它不一定懂你为什么难过\n但它知道，你需要它', 'It may not know why you are sad, but it knows you need it.', '第三章 · 抱抱'],
  [3.6, 'callback', '下次它凑过来的时候\n记得摸摸它的头', 'Next time it comes over, give it a gentle pat.', ''],
  [3.6, 'end', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1)[0];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', ORANGE = '#f08a3c';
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
// 落地灯 (沙发旁, 傍晚开着, 暖黄光)
const lamp = new THREE.Group(); lamp.position.set(-3.1, 0, -1.6); room.add(lamp);
{ const base = box(0.5, 0.08, 0.5, '#ffffff', 0.03); base.position.y = 0.04; lamp.add(base);
  const pole = box(0.07, 1.9, 0.07, '#ffffff', 0.02); pole.position.y = 1.0; lamp.add(pole);
  const shade = mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 20, 1, true), std('#ffe7a8', { emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  shade.position.y = 2.05; lamp.add(shade); }
const lampLight = new THREE.PointLight('#ffc98a', 0, 8, 1.3); lampLight.position.set(-3.0, 2.0, -1.4); scene.add(lampLight);

// 小球 (豆豆最爱的玩具): 地上一个 + 叼在嘴里一个
const BALL_C = '#ff8fab';
function makeBall(r = 0.17) {
  const g = new THREE.Group();
  const b = mesh(new THREE.SphereGeometry(r, 24, 16), std(BALL_C, { roughness: 0.55 })); g.add(b);
  const band = mesh(new THREE.TorusGeometry(r * 1.0, r * 0.16, 8, 24), std('#ffd76a')); band.rotation.x = Math.PI / 2; g.add(band);
  return g;
}
const ball = makeBall(); room.add(ball);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色: 造型 D
const dog = makeDogFor('D'); scene.add(dog.root);
const ballMouth = makeBall(0.15); ballMouth.position.set(0, 0.1, 0.72); dog.raw.headPiv.add(ballMouth);
const girl = makeGirl('D'); scene.add(girl.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4c8', 0.8, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.35); scene.add(petals);

// 站位: 她坐在地毯上 (面朝右前), 豆豆一开始在右后方玩球
const GIRL = [-0.75, 0, 0.35], GIRL_YAW = 0.3;
const DOG0 = [1.7, 0, -1.25];
const playPos = t => [DOG0[0] + 0.4 * Math.sin(t * 2.2), 0, DOG0[2] + 0.25 * Math.cos(t * 1.7)];   // 扑球时豆豆的位置 (按全局时间)
const STOP_T = STARTS[3] + 0.8, P_STOP = playPos(STOP_T);   // 听到哭声那一刻停住的位置
const LAP = { pos: [0.08, 0, 0.12], yaw: -0.6 };   // 下巴搁在她腿上时的位置 (预览里调好)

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
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function soundWaves(x, y, dir, gt, n = 4, col = 'rgba(255,255,255,0.9)', reach = 170) {   // 声波: 一圈圈往外传
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((gt * 0.9) + i / n) % 1, r = 30 + u * reach;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.lineWidth = 9 - 5 * u;
    ctx.beginPath(); ctx.arc(x, y, r, dir - 0.5, dir + 0.5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function scent(x0, y0, x1, y1, gt, k = 1) {   // 气味: 几缕弯弯的淡粉色烟, 从她飘向豆豆的鼻子
  if (k <= 0) return;
  ctx.lineCap = 'round';
  for (let j = 0; j < 3; j++) {
    ctx.strokeStyle = `rgba(255,196,220,${0.85 * k})`; ctx.lineWidth = 10 - j * 2;
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const u = s / 24, w = 26 * Math.sin(u * 9 - gt * 5 + j * 2) * Math.sin(Math.PI * u);
      const x = lerp(x0, x1, u), y = lerp(y0, y1, u) + w + (j - 1) * 22;
      if (u > ((gt * 0.8 + j * 0.3) % 1) + 0.35 || u < ((gt * 0.8 + j * 0.3) % 1) - 0.1) { ctx.stroke(); ctx.beginPath(); continue; }
      s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}
// 距离尺: 豆豆的头和她之间的虚线 + “距离 x.x 米”
function distMeter(age) {
  if (age < 0) return;
  const k = smooth(age / 0.3);
  const [x0, y0] = proj(dog.raw.headPiv, [0, 0.35, 0.3]), [x1, y1] = proj(girl.headG, [0, 0.35, 0]);
  dog.root.getWorldPosition(v3); const dx = v3.x, dz = v3.z;
  const d = Math.max(0, Math.hypot(dx - GIRL[0], dz - GIRL[2]) - 1.15);
  ctx.save(); ctx.globalAlpha = k;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 7; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -age * 40;
  if (d > 0.05) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  ctx.setLineDash([]);
  const s = d > 0.05 ? `距离 ${d.toFixed(1)} 米` : '距离 0 ♥';
  pill(s, clamp((x0 + x1) / 2, 200, 880), Math.min(y0, y1) - 90, 44, d > 0.05 ? 'rgba(66,38,63,0.78)' : PINK, '#fff', age);
  ctx.restore();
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
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 300); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-270, -58, 540, 116, 58); ctx.fill();
  ctx.strokeStyle = '#a98fdc'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

// ------------------------------------------------------------------ 光线: 傍晚暖光 + 落地灯
function lighting(mode) {
  const L = {
    dusk: { hemi: ['#ffe6d6', '#c98ab8', 1.45], sun: ['#ffc49a', 2.0], win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], lamp: 2.2 },
    cozy: { hemi: ['#fff0dc', '#d49ab8', 1.55], sun: ['#ffd2a8', 2.1], win: 'dusk', sky: ['#ff9fb8', '#ffd7a8'], lamp: 3.2 },
  }[mode];
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  windowMat.map = WIN[L.win]; setSky(...L.sky); lampLight.intensity = L.lamp;
}

// ------------------------------------------------------------------ 动作
function sitGirl(gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...GIRL); girl.root.rotation.set(0, GIRL_YAW, 0);
  girl.update(gt, { sitFloor: 1, keepPos: true, armLX: -0.55, armRX: -0.55, ...o });
}
function dogAt(p, yaw, gt, o = {}) {
  dog.root.visible = true; dog.root.position.set(...p); dog.root.rotation.set(0, yaw, 0); dog.update(gt, o);
}
// 下巴搁在腿上: k 0→1 从站着慢慢趴下, 头低下来贴住
function lapDog(gt, k, o = {}) {
  const p = LAP.pos;
  dog.root.visible = true; dog.root.position.set(p[0], p[1] - 0.12 * k, p[2]); dog.root.rotation.set(0, LAP.yaw, 0);
  dog.update(gt, { lie: k, pitch: 0.05 * k, headYaw: 0, tilt: -0.12 * k, eyes: 'worried', wag: 0.6, tongue: false, look: -0.6, lookY: -0.4, ...o });
}
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// 从 DOG0 一步一步走到 LAP.pos 前面的路径点
const APPROACH = [P_STOP, [1.75, 0, -0.45], [1.2, 0, 0.15], LAP.pos];
function along(u) {   // u 0..1 沿折线
  const seg = APPROACH.length - 1, f = clamp(u) * seg, i = Math.min(seg - 1, Math.floor(f)), k = f - i;
  const a = APPROACH[i], b = APPROACH[i + 1];
  return { p: lerp3(a, b, k), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) };
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const HOOKCAM = { camPos: [0.55, 1.95, 6.8], camTgt: [-0.25, 0.8, 0.45], fov: 40 };
function heartsAt(c, spread, lt, sc = 0.24, h0 = 1.0, rise = 2.4) {
  hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(c[0] + Math.sin(i * 2.1) * spread, h0 + u * rise, c[2] + Math.cos(i) * 0.5); h.scale.setScalar(sc * Math.sin(Math.PI * u) + 0.01); });
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false;
  hearts.forEach(h => h.visible = false); ballMouth.visible = false; ball.visible = true; lamp.visible = true;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null; doorLight.intensity = 0; doorPanel.rotation.y = 0;
  lighting(name === 'hug' || name === 'callback' || name === 'gift' ? 'cozy' : 'dusk');
  setClock(18, 30 + Math.min(25, gt / 2));
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  ball.position.set(2.6, 0.17, -0.7); ball.rotation.set(0, 0, 0);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  switch (name) {
    case 'hook': {   // 钩子: 她在哭, 豆豆从右边进来, 下巴搁到她腿上; 她睁开泪汪汪的眼睛
      const k = smooth((lt - 0.2) / 1.2);
      sitGirl(gt, { cry: lt < 1.7 ? 'sob' : 'teary', headDown: lerp(0.3, 0.1, smooth((lt - 1.6) / 0.5)), headYaw: lt > 1.7 ? 0.35 : 0, look: 0.8 });
      if (k < 1) { const p = lerp3([0.95, 0, -1.15], LAP.pos, k); dogAt(p, LAP.yaw, gt, { walk: 1, walkHz: 6, eyes: 'worried', wag: 0.5, tongue: false, pitch: 0.1 }); }
      else lapDog(gt, smooth((lt - 1.4) / 0.6));
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      L(() => { const [x, y] = proj(girl.headG, [0.4, 1.1, 0]); pop('呜……', x + 90, y, 56, SKY, lt - 0.1, 1.5); });
      L(() => { if (lt > 2.0) { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('♥', x, y, 80, PINK, lt - 2.1); } });
      capDelays = [0.1, 1.2];
      break;
    }
    case 'title': {
      dogAt([0.0, 0, 0.9], -0.15, gt, { sit: 1, tilt: 0.25 * Math.sin(lt * 2.0), headYaw: 0.15 * Math.sin(lt * 1.3), perk: 0.3, eyes: 'worried', wag: 0.6 });
      camPos = [0, 1.7, 7.6]; camTgt = [0.0, 1.3, 0.6]; camera.fov = 40;
      break;
    }
    case 'home': {   // 门开, 她低着头走进来, 坐到地毯上; 豆豆在右边扑球玩
      const open = smooth(lt / 0.5) * (1 - smooth((lt - 1.6) / 0.5));
      doorPanel.rotation.y = -1.2 * open; doorLight.intensity = 3 * open;
      const w = smooth((lt - 0.2) / 1.5), sit = smooth((lt - 1.9) / 0.6);
      girl.root.visible = true;
      girl.root.position.set(lerp(DOOR.x - 0.2, GIRL[0], w), 0, lerp(-2.9, GIRL[2], w));
      girl.root.rotation.set(0, lerp(-0.7, GIRL_YAW, smooth((lt - 1.4) / 0.6)), 0);
      girl.update(gt, { walk: lt > 0.2 && lt < 1.8, walkHz: 5, walkAmp: 0.3, sitFloor: sit, keepPos: true, headDown: 0.3, cry: 'teary', armLX: -0.55 * sit, armRX: -0.55 * sit, headYaw: 0 });
      // 豆豆扑球: 球滚来滚去, 它跟着蹦
      const pp = playPos(gt);
      ball.position.set(pp[0] + 0.2, 0.17, pp[2] + 0.85); ball.rotation.set(gt * 4, 0, -gt * 3);
      dogAt(pp, 0.25 * Math.sin(gt * 2.2), gt, { hop: 1, eyes: 'happy', wag: 3, perk: 0.4, pitch: 0.25 });
      camPos = [0.6, 2.9, 9.6]; camTgt = [0.5, 1.0, -0.6]; camera.fov = 44;
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.1, 0]); pop('嘿嘿', x, y, 52, ORANGE, lt - 0.6, 1.6); });
      capDelays = [0.3, 1.6];
      break;
    }
    case 'hear': {   // 抽泣声一圈圈传过去, 豆豆停住, 耳朵竖起, 球滚走了
      sitGirl(gt, { cry: 'sob', headDown: 0.3, armLX: -1.9, armRX: -1.9, armLZ: 0.35, armRZ: -0.35 });   // 双手捂着脸
      const stop = smooth((lt - 0.7) / 0.3);
      const pp = playPos(Math.min(gt, STOP_T));
      if (lt < 0.8) { ball.position.set(pp[0] + 0.2, 0.17, pp[2] + 0.85); ball.rotation.set(gt * 4, 0, -gt * 3); }
      else { const u = lt - 0.8; ball.position.set(pp[0] + 0.2 + Math.min(1.0, u * 0.8), 0.17, pp[2] + 0.85 + Math.min(0.5, u * 0.4)); ball.rotation.set(STOP_T * 4, 0, -u * 4); }
      const turn = smooth((lt - 1.2) / 0.6);
      dogAt(pp, lerp(0.25 * Math.sin(Math.min(gt, STOP_T) * 2.2), -0.45, turn), gt, { hop: 1 - stop, sit: stop, perk: stop, eyes: stop > 0.5 ? 'wide' : 'happy', wag: lerp(3, 0.2, stop), headYaw: -0.6 * turn, tongue: lt < 0.8, look: -0.8 * turn });
      camPos = [0.9, 2.3, 7.4]; camTgt = [0.45, 1.0, -0.4]; camera.fov = 44;
      L(() => { if (lt > 0.3) { const [x, y] = proj(dog.raw.headPiv, [0, 0.4, 0.2]), [gx, gy] = proj(girl.headG, [0, 0.4, 0.3]); soundWaves(gx, gy, Math.atan2(y - gy, x - gx), gt, 4, 'rgba(190,225,255,0.95)', 0.85 * Math.hypot(x - gx, y - gy)); } });
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.15, 0]); pop('！', x, y, 100, RED, lt - 0.75, 1.0); });
      L(() => pill('听：哭声和平时不一样', 540, 1330, 44, SKY, '#fff', lt - 1.5));
      capDelays = [0, 0.9];
      break;
    }
    case 'look': {   // ① 豆豆转头看她, 担心的脸 ② 切她哭的脸: 低机位 (狗的眼睛高度)
      const shot2 = lt > 1.5;
      sitGirl(gt, { cry: 'sob', headDown: 0.22, look: 0.4, headYaw: shot2 ? -0.15 : 0 });
      ball.position.set(P_STOP[0] + 1.2, 0.17, P_STOP[2] + 1.35);
      dogAt(P_STOP, lerp(-0.45, -1.05, smooth(lt / 1.0)), gt, { sit: 1, perk: 0.8 - 0.4 * smooth((lt - 0.6) / 0.8), eyes: 'worried', wag: 0.2, headYaw: -0.6 + 0.6 * smooth(lt / 1.0), tilt: -0.2 * smooth((lt - 0.7) / 0.5), tongue: false, look: -0.9 });
      if (!shot2) {
        camPos = [P_STOP[0] - 1.5, 1.5, P_STOP[2] + 4.9]; camTgt = [P_STOP[0] - 0.2, 1.0, P_STOP[2]]; camera.fov = 40;
        L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.05, 0]); pop('……？', x, y, 70, LAV, lt - 0.8, 0.8); });
      } else {
        shot = 1.5;
        camPos = [GIRL[0] + 0.5, 0.95, GIRL[2] + 3.3]; camTgt = [GIRL[0] + 0.05, 1.05, GIRL[2]]; camera.fov = 40;   // 她哭的脸 (低机位, 狗的眼睛高度)
        L(() => pill('看：它会读你的表情', 540, 1330, 44, LAV, '#fff', lt - 1.8));
      }
      capDelays = [0, 0.9];
      break;
    }
    case 'smell': {   // 一步一步走过去, 停下来闻; 距离尺缩短
      sitGirl(gt, { cry: 'sob', headDown: 0.25, look: 0.5 });
      ball.position.set(P_STOP[0] + 1.2, 0.17, P_STOP[2] + 1.35);
      const u = lt < 1.2 ? smooth(lt / 1.2) * 0.45 : 0.45 + smooth((lt - 1.9) / 1.1) * 0.35;
      const a = along(u), walking = lt < 1.2 || lt > 1.9;
      const sniff = lt > 1.1 && lt < 2.0;
      dogAt(a.p, a.yaw, gt, { walk: walking ? 1 : 0, walkHz: 6, eyes: 'worried', wag: 0.4, tongue: false, pitch: sniff ? -0.3 + 0.06 * Math.sin(gt * 18) : 0.1, perk: 0.3 });
      camPos = [-0.2, 2.0, 7.0]; camTgt = [0.5, 0.9, -0.2]; camera.fov = 42;
      L(() => { if (sniff) { const [x0, y0] = proj(girl.headG, [0, 0.3, 0.3]), [x1, y1] = proj(dog.raw.headPiv, [0, 0.25, 0.7]); scent(x0, y0, x1, y1, gt, smooth((lt - 1.1) / 0.3) * (1 - smooth((lt - 1.8) / 0.2))); } });
      L(() => { if (sniff) { const [x, y] = proj(dog.raw.headPiv, [0, 1.0, 0.4]); pop('嗅嗅', x, y, 52, PINK, lt - 1.2, 0.8); } });
      L(() => distMeter(lt - 0.1));
      L(() => pill('闻：难过、紧张时，气味也会变', 540, 1330, 42, PINK, '#fff', lt - 1.3));
      capDelays = [0, 1.0];
      break;
    }
    case 'near': {   // 最后几步 → 趴下, 下巴搁在她腿上 → 距离 0, 她停止抽泣, 低头看它
      const u = 0.8 + 0.2 * smooth(lt / 0.8);
      const lie = smooth((lt - 0.8) / 0.7);
      if (lt < 0.8) { const a = along(u); dogAt(a.p, lerp(a.yaw, LAP.yaw, smooth(lt / 0.8)), gt, { walk: 1, walkHz: 6, eyes: 'worried', wag: 0.5, tongue: false }); }
      else lapDog(gt, lie);
      const calm = smooth((lt - 1.6) / 0.5);
      sitGirl(gt, { cry: calm > 0.5 ? 'teary' : 'sob', headDown: lerp(0.25, 0.42, calm), headYaw: 0.3 * calm, look: 0.9 });
      ball.position.set(P_STOP[0] + 1.2, 0.17, P_STOP[2] + 1.35);
      camPos = [1.7, 1.75, 4.6]; camTgt = [-0.1, 0.75, 0.7]; camera.fov = 40;
      if (lt > 1.8) heartsAt([-0.1, 0, 0.9], 0.8, lt - 1.8, 0.18, 0.9, 1.8);
      L(() => distMeter(lt));
      L(() => pill('它把下巴搁在你腿上，安安静静', 540, 1330, 40, MINT, '#fff', lt - 2.0));
      capDelays = [0, 0.9];
      break;
    }
    case 'gift': {   // 豆豆起身, 叼来地上的球, 放到她手边; 她破涕为笑, 摸摸它
      const BALL_NEAR = [1.6, 0.17, 1.8], DROP = [-0.28, 0.17, 1.25];
      // 0-0.4 起身; 0.4-1.2 跑到球那; 1.2-1.5 叼; 1.5-2.2 跑回; 2.2-3.4 放下 + 摇尾巴
      const P = [[0, ...LAP.pos], [0.4, ...LAP.pos], [1.1, 1.1, 0, 1.25], [1.45, 1.1, 0, 1.25], [2.2, 0.35, 0, 0.75], [3.4, 0.35, 0, 0.75]];
      let p = P[0].slice(1), yaw = LAP.yaw, moving = false;
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1];
        if (lt >= a[0] && lt <= b[0]) { const k = smooth((lt - a[0]) / (b[0] - a[0])); p = lerp3(a.slice(1), b.slice(1), k); const d = Math.hypot(b[1] - a[1], b[3] - a[3]); if (d > 0.05) { yaw = Math.atan2(b[1] - a[1], b[3] - a[3]); moving = true; } }
      }
      const Y1 = Math.atan2(1.1 - 0.4, 1.25 - 0.45), Y2 = Math.atan2(0.35 - 1.1, 0.75 - 1.25);
      if (lt > 0.4 && lt <= 1.1) yaw = lerp(LAP.yaw, Y1, smooth((lt - 0.4) / 0.3));
      else if (lt > 1.1 && lt <= 1.45) yaw = lerp(Y1, 0.72, smooth((lt - 1.1) / 0.2));
      else if (lt > 1.45 && lt <= 2.2) yaw = lerp(0.72, Y2, smooth((lt - 1.45) / 0.3));
      else if (lt > 2.2) yaw = lerp(Y2, -0.9, smooth((lt - 2.2) / 0.4));
      const has = lt > 1.3 && lt < 2.45;
      ballMouth.visible = has;
      if (lt <= 1.3) ball.position.set(...BALL_NEAR);
      else if (has) ball.visible = false;
      else { ball.visible = true; ball.position.set(...DROP); }
      dogAt(p, yaw, gt, { run: moving && lt > 0.4 ? 0.6 : 0, sit: lt > 2.4 ? 1 : 0, eyes: lt > 2.4 ? 'happy' : 'normal', wag: lt > 2.4 ? 3 : 1.5, pitch: lt > 1.15 && lt < 1.35 ? 0.45 : lt > 2.2 && lt < 2.5 ? 0.4 : 0, tongue: !has, perk: 0.4 });
      const smile = lt > 2.5;
      sitGirl(gt, { cry: smile ? 'smile' : 'teary', headDown: smile ? 0.1 : 0.2, headYaw: 0.4, look: 0.7, armRX: lt > 2.7 ? -1.05 : -0.55, armRZ: lt > 2.7 ? 0.25 : undefined });
      if (smile) girl.headG.rotation.z += 0.05 * Math.sin(gt * 10);
      camPos = [1.6, 2.3, 6.6]; camTgt = [0.4, 0.9, 1.0]; camera.fov = 42;
      L(() => { if (lt > 2.5) { const [x, y] = proj(girl.headG, [0, 1.2, 0]); pop('噗……', clamp(x, 160, 920), y, 56, ORANGE, lt - 2.55, 1.5); } });
      L(() => { if (has) { const [x, y] = proj(dog.raw.headPiv, [0, 1.1, 0]); pop('给你！', x, y, 56, PINK, lt - 1.4, 1.0); } });
      if (lt > 2.6) heartsAt([-0.2, 0, 1.0], 1.0, lt - 2.6, 0.2, 1.0, 2.0);
      capDelays = [0, 1.6];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); lampLight.intensity = 0;
      dog.root.visible = true; dog.root.position.set(0.35, drop(lt), 0); dog.root.rotation.y = -0.35 + 0.15 * Math.sin(lt * 0.7);
      dog.update(gt, { sit: 1, tilt: 0.25 + 0.06 * Math.sin(lt * 1.6), perk: 0.5, headYaw: 0.15 * Math.sin(lt * 1.1), look: -0.5, wag: 1.2, eyes: lt > 4.5 ? 'happy' : 'normal' });
      dog.root.position.y = drop(lt);
      ['研究：狗更常走向正在哭的人', '研究：主人哭时，狗开门过来更快', '它能分辨开心和难过的脸、声音', '研究：它能闻出人紧张时的气味变化']
        .forEach((s, i) => L(() => pill(s, 540, 330 + i * 140 + (i ? 30 : 0), 46, '#ffffff', INK, lt - 1.3 - i * 0.85)));
      L(() => { if (lt > 1.6) txt('（哪怕哭的是陌生人，它也会靠过去）', 540, 405, 34, '#ffffff', INK, 7); });
      L(() => { if (lt > 4.6) txt('是共情，还是被你的情绪感染？科学家还在研究', 540, 870, 36, '#ffffff', INK, 7); });
      camPos = [0, 1.9, 8.6]; camTgt = [0, 2.05, 0];
      capDelays = [0.4, 0.6];
      break;
    }
    case 'hug': {   // 暖光下她抱住豆豆, 互相看着; 爱心
      ball.position.set(-0.15, 0.17, 1.15);
      const hug = smooth((lt - 0.3) / 0.7);
      sitGirl(gt, { happy: lt > 2.6, cry: lt > 2.6 ? 0 : 'smile', headDown: 0.1, headYaw: 0.5, tilt: -0.22 * hug, look: 0.9,
        armRX: lerp(-0.55, -0.7, hug), armRZ: lerp(0.1, 0.95, hug) + 0.05 * Math.sin(gt * 3), armLX: -0.9, armLZ: 0.35 });
      dogAt([0.2, 0, 0.5], -0.35, gt, { sit: 1, eyes: lt > 1.2 ? 'happy' : 'normal', wag: 2, perk: 0.3, headYaw: -0.35, tilt: 0.3 * hug, pitch: -0.1, look: -0.7, lookY: 0.3, tongue: lt > 1.2 });
      camPos = [0.5, 1.8, 6.3]; camTgt = [-0.1, 1.0, 0.45]; camera.fov = 40;
      heartsAt([-0.3, 0, 0.8], 1.0, lt, 0.24, 1.2, 2.4);
      L(() => pill('研究：互相对视时，你和它的“催产素”都会升高', 540, 1320, 36, PINK, '#fff', lt - 1.6));
      capDelays = [0.2, 1.5];
      break;
    }
    case 'callback': {   // 回扣: 和开头同机位, 这次她在笑, 摸着它的头
      ball.position.set(-0.15, 0.17, 1.15);
      sitGirl(gt, { happy: true, headDown: 0.25, headYaw: 0.35, armRX: -0.75, armRZ: 0.55 + 0.1 * Math.sin(gt * 4) });
      lapDog(gt, 1, { eyes: 'happy', wag: 2.5, tilt: -0.12 + 0.05 * Math.sin(gt * 4) });
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      heartsAt([-0.2, 0, 0.8], 1.3, lt, 0.24, 1.0, 2.6);
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.0, 0]); pop('摸摸', x, y, 52, PINK, lt - 0.6); });
      capDelays = [0.2, 1.1];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0'); lampLight.intensity = 0;
      dog.root.visible = true; dog.root.position.set(0.85, 0, 0.4); dog.root.scale.setScalar(0.9); dog.root.rotation.y = -0.4 + 0.15 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.5, eyes: 'happy', tilt: 0.2 * Math.sin(lt * 2), wag: 3, perk: 0.4 });
      girl.root.visible = true; girl.root.position.set(-0.8, 0, 0); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true, happy: true, s: 0.8 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.3 + u * 4.5, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 11.5]; camTgt = [0, 2.0, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, shot, shake };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  // 镜头: 每个镜头先轻轻冲进去再回弹 + 慢推 + 很轻的手持晃动 (温馨版幅度小一点)
  const st = lt - shot;
  const push = 1 - 0.06 * (st / dur) - 0.08 * (1 - back(st / 0.5));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = 0.07;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 暖色暗角 (傍晚的屋子)
  if (room.visible) { const gr = ctx.createRadialGradient(540, 900, 500, 540, 960, 1250); gr.addColorStop(0, 'rgba(255,170,120,0)'); gr.addColorStop(1, 'rgba(120,50,70,0.28)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('你哭的时候', 0, -58, 78, INK); txt('狗狗为什么会凑过来？', 0, 52, 74, '#a06ad8'); ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('你难过的时候', 540, 470, 72, '#ffffff', '#c23f74', 12);
    txt('它一直都在', 540, 580, 72, '#ffffff', '#c23f74', 12);
    txt('你家狗狗是怎么安慰你的？', 540, 720, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 825, 56, '#7a3fb0', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  chapter(sc[4], lt);
  drawCaption(sc, lt, capDelays);
  if (lt < 0.12 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.45 * (1 - lt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.TOTAL = TOTAL;
window.READY = true;
