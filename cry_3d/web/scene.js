// 《你哭的时候，狗狗为什么会凑过来？》 3D 版 — 剧本见 ../SCRIPT.md. window.renderAt(t) 决定性渲染一帧.
// 导演版 · 温馨感人: 球 = 快乐 → 球不管用了 → 放下球, 只是陪着. 画面清晰 (不用景深, bloom 很轻), 不要弹幕.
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
  [3.4, 'hook', '那天我哭的时候\n它一直趴在我腿上，一动不动', 'The night I cried, it lay on my lap and never moved.', ''],
  [3.0, 'title', '', '', ''],
  [4.0, 'before', '平时，只要她扔出这颗球\n豆豆能开心一整天', 'Usually, one throw of this ball keeps Doudou happy all day.', '平时'],
  [3.4, 'home', '那天她回到家\n没有接它的球', 'That evening she came home and didn\'t take its ball.', '那天傍晚'],
  [3.0, 'cry', '她哭了\n豆豆的耳朵一下竖了起来', 'She started to cry. Doudou\'s ears shot up.', ''],
  [3.4, 'try', '它把最爱的球，放到她手边\n这是它知道的，最好的东西', 'It set its favorite ball by her hand. The best thing it knew.', ''],
  [3.0, 'fail', '可是这一次\n她没有笑', 'But this time, she didn\'t smile.', ''],
  [4.2, 'stay', '于是它不要球了\n就安安静静地，趴在她身边', 'So it left the ball, and quietly lay down beside her.', ''],
  [4.0, 'night', '她抱着它，哭了很久\n它就这样，陪了她一整晚', 'She held it and cried for a long time. It stayed with her all night.', ''],
  [6.4, 'why', '它也许不懂你为什么难过\n但它知道，这时候你需要它', 'It may not know why you are sad, but it knows you need it right now.', '为什么它会凑过来？'],
  [4.0, 'morning', '第二天早上，她捡起那颗球\n这一次，换她来逗它开心', 'The next morning she picked up the ball. This time, she cheered it up.', '第二天早上'],
  [3.4, 'callback', '下次它凑过来的时候\n摸摸它的头，跟它说声谢谢', 'Next time it comes over, pat its head and say thank you.', ''],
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
// 夜里的窗外: 深蓝天 + 月亮 + 星星 + 亮着灯的小楼
WIN.night = canvasTex(512, 420, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2f6e'); gr.addColorStop(1, '#6a5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(21);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * w, r() * h * 0.6, 3, 3); } g.globalAlpha = 1;
  g.fillStyle = '#fff4c4'; g.beginPath(); g.arc(400, 90, 42, 0, 7); g.fill(); g.fillStyle = '#2f3575'; g.beginPath(); g.arc(420, 78, 36, 0, 7); g.fill();
  const cols = ['#a86f9a', '#6f7fc0', '#a0886a', '#6a9a8a', '#8a72b8'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 180; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = r() < 0.6 ? '#ffe39a' : 'rgba(40,40,80,0.6)'; g.fillRect(wx, wy, 7, 12); } }
});

// 落地灯 (沙发旁, 傍晚和夜里开着, 暖黄光)
const lamp = new THREE.Group(); lamp.position.set(-3.1, 0, -1.6); room.add(lamp);
let lampShade;
{ const base = box(0.5, 0.08, 0.5, '#ffffff', 0.03); base.position.y = 0.04; lamp.add(base);
  const pole = box(0.07, 1.9, 0.07, '#ffffff', 0.02); pole.position.y = 1.0; lamp.add(pole);
  lampShade = mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 20, 1, true), std('#ffe7a8', { emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  lampShade.position.y = 2.05; lamp.add(lampShade); }
const lampLight = new THREE.PointLight('#ffc98a', 0, 9, 1.2); lampLight.position.set(-2.6, 2.0, -0.9); scene.add(lampLight);

// 粉色小球 (豆豆最爱的玩具, 贯穿全片的道具): 地上一个 + 叼在嘴里一个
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
const sparkRoom = makeSparkles(60, [14, 8, 10], '#fff4c8', 0.7, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(30, [14, 9, 10], '#ff9fc2', 0.9, 11, -0.35); scene.add(petals);
// 眼泪 (3D 小水滴): 从她脸上落到豆豆头上
const tearMat = std('#a8dcff', { emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.5, roughness: 0.2, transparent: true, opacity: 0.95 });
const tear = mesh(new THREE.SphereGeometry(0.045, 16, 12), tearMat, false, false); tear.scale.set(1, 1.35, 1); scene.add(tear);

// 站位
const GIRL = [-0.75, 0, 0.35], GIRL_YAW = 0.3;          // 她坐在地毯上
const LAP = { pos: [0.08, 0, 0.12], yaw: -0.6 };        // 下巴搁在她腿上
const DROP = [-0.28, 0.17, 1.25], OFFER = { pos: [0.35, 0, 0.75], yaw: -0.9 };   // 球放到她手边 / 豆豆坐等的位置
const THROWER = [-0.6, 0, 0.75], THROW_YAW = 0.8;        // 扔球时她站的位置
const LAND = [2.3, 0.17, -1.0];                          // 球落地点

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 4 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, life = 9) { if (age < 0 || age > life) return; const k = age > life - 0.25 ? smooth((life - age) / 0.25) : 1; ctx.globalAlpha = k; txt(s, x, y + 4 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); ctx.globalAlpha = 1; }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function soundWaves(x, y, dir, gt, n = 4, col = 'rgba(255,255,255,0.9)', reach = 170) {
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((gt * 0.9) + i / n) % 1, r = 30 + u * reach;
    ctx.globalAlpha = Math.sin(Math.PI * u); ctx.lineWidth = 9 - 5 * u;
    ctx.beginPath(); ctx.arc(x, y, r, dir - 0.5, dir + 0.5); ctx.stroke();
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
function chapter(s, lt) {   // 章节牌: 顶部弹出, 1.6 秒后收起
  if (!s || lt > 1.9) return;
  const a = lt < 1.6 ? back(lt / 0.4) : 1 - smooth((lt - 1.6) / 0.3);
  ctx.save(); ctx.translate(540, 300); ctx.scale(a, a);
  ctx.font = `54px ${FONT}`; const w = Math.max(360, ctx.measureText(s).width + 110);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -58, w, 116, 58); ctx.fill();
  ctx.strokeStyle = '#a98fdc'; ctx.lineWidth = 8; ctx.stroke();
  txt(s, 0, 4, 54, INK); ctx.restore();
}

// ------------------------------------------------------------------ 光线: 白天 / 傍晚 / 夜里 (可混合), 光跟着情绪走, 但始终明亮
const LIGHT = {
  day:   { hemi: ['#fff6ea', '#c99bb8', 1.6], sun: ['#fff0d8', 2.4], sky: ['#79b6f0', '#cfe6fb'], lamp: 0 },
  dusk:  { hemi: ['#ffe6d6', '#c98ab8', 1.45], sun: ['#ffc49a', 2.0], sky: ['#ff9fb8', '#ffd7a8'], lamp: 2.4 },
  night: { hemi: ['#e8dcff', '#9a7ab8', 1.15], sun: ['#b8c4ff', 0.9], sky: ['#3a3f86', '#7a68b8'], lamp: 5.0 },
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function lighting(a, b = a, k = 0) {
  const A = LIGHT[a], B = LIGHT[b];
  const mix = (x, y) => '#' + _c1.set(x).lerp(_c2.set(y), k).getHexString();
  hemi.color.set(mix(A.hemi[0], B.hemi[0])); hemi.groundColor.set(mix(A.hemi[1], B.hemi[1])); hemi.intensity = lerp(A.hemi[2], B.hemi[2], k);
  sun.color.set(mix(A.sun[0], B.sun[0])); sun.intensity = lerp(A.sun[1], B.sun[1], k);
  windowMat.map = WIN[k < 0.5 ? a : b]; setSky(mix(A.sky[0], B.sky[0]), mix(A.sky[1], B.sky[1]));
  lampLight.intensity = lerp(A.lamp, B.lamp, k); lampShade.material.emissiveIntensity = lampLight.intensity > 0 ? 0.9 : 0.15;
}

// ------------------------------------------------------------------ 动作
function sitGirl(gt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...GIRL); girl.root.rotation.set(0, GIRL_YAW, 0);
  girl.update(gt, { sitFloor: 1, keepPos: true, armLX: -0.55, armRX: -0.55, ...o });
}
const COVER = { armLX: -1.9, armRX: -1.9, armLZ: 0.35, armRZ: -0.35 };   // 双手捂着脸
function dogAt(p, yaw, gt, o = {}) {
  dog.root.visible = true; dog.root.position.set(...p); dog.root.rotation.set(0, yaw, 0); dog.update(gt, o);
}
function lapDog(gt, k, o = {}) {   // 下巴搁在她腿上: k 0→1 从站着慢慢趴下
  const p = LAP.pos;
  dog.root.visible = true; dog.root.position.set(p[0], p[1] - 0.12 * k, p[2]); dog.root.rotation.set(0, LAP.yaw, 0);
  dog.update(gt, { lie: k, pitch: 0.05 * k, headYaw: 0, tilt: -0.12 * k, eyes: 'worried', wag: 0.5, tongue: false, look: -0.6, lookY: -0.4, ...o });
}
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// 路径: keys = [[t, x, z, (停住时的朝向)]]; 朝向取运动方向, 用最近 0.2 秒的圆周平均让转身顺滑
function rawMove(keys, t) {
  let yaw = keys[0][3] ?? 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    const dx = b[1] - a[1], dz = b[2] - a[2], mv = Math.hypot(dx, dz) > 0.05;
    if (t <= b[0] || i === keys.length - 2) {
      const k = smooth(clamp((t - a[0]) / (b[0] - a[0])));
      if (mv && k < 1 && k > 0) yaw = Math.atan2(dx, dz); else if (!mv || k >= 1) yaw = b[3] ?? (mv ? Math.atan2(dx, dz) : yaw);
      return { p: [lerp(a[1], b[1], k), 0, lerp(a[2], b[2], k)], yaw, moving: mv && k > 0 && k < 1 };
    }
    yaw = b[3] ?? (mv ? Math.atan2(dx, dz) : yaw);
  }
}
function move(keys, t) {
  const r = rawMove(keys, t); let sx = 0, sz = 0;
  for (let j = 0; j < 5; j++) { const y = rawMove(keys, t - j * 0.05).yaw; sx += Math.sin(y); sz += Math.cos(y); }
  r.yaw = Math.atan2(sx, sz); return r;
}

// 扔球 & 捡球 (“平时”和“第二天早上”用完全相同的调度, 角色情绪互换)
const FETCH = [[0, 0.8, 0.55, 1.6], [0.55, 0.8, 0.55, 1.6], [1.45, 1.75, -0.55], [1.75, 1.75, -0.55], [2.6, 0.45, 1.55], [4.0, 0.45, 1.55, -1.3]];
function fetchPlay(lt, gt, morning) {
  // 她: 站着, 0.25-0.55 甩手扔球, 之后笑着拍手
  girl.root.visible = true; girl.root.position.set(...THROWER); girl.root.rotation.set(0, lerp(THROW_YAW, 0.25, smooth((lt - 1.0) / 0.6)), 0);
  const sw = clamp((lt - 0.2) / 0.4);
  const armX = lt < 0.2 ? -0.3 : lerp(0.9, -2.3, smooth(sw)) + (sw >= 1 ? smooth((lt - 0.6) / 0.5) * 1.8 : 0);
  girl.update(gt, { armRX: armX, happy: lt > 0.7, headYaw: lt > 0.6 && lt < 1.8 ? 0.4 * smooth((lt - 0.6) / 0.4) : 0, armsUp: lt > 2.7 && morning, talk: lt > 1.0 && lt < 1.6 });
  girl.root.updateMatrixWorld(true);
  // 球: 手里 → 抛物线 → 落地弹两下 → 叼在嘴里 → 放到她脚边
  const P = move(FETCH, lt);
  const has = lt > 1.55 && lt < 2.75;
  ballMouth.visible = has; ball.visible = !has;
  if (lt < 0.5) { ball.position.copy(girl.hand(1, new THREE.Vector3())); }
  else if (lt < 1.55) {
    const h0 = girl.hand(1, new THREE.Vector3()), u = clamp((lt - 0.5) / 0.75);
    const b = lt > 1.25 ? 0.35 * Math.abs(Math.sin((lt - 1.25) * 10)) * Math.exp(-(lt - 1.25) * 6) : 0;
    ball.position.set(lerp(h0.x, LAND[0], u), lerp(h0.y, LAND[1], u) + 2.2 * u * (1 - u) * (u < 1 ? 1 : 0) + b, lerp(h0.z, LAND[2], u));
    ball.rotation.set(lt * 8, 0, lt * 5);
  } else if (!has) { ball.position.set(-0.25, 0.17, 1.75); }
  dogAt(P.p, P.yaw, gt, { run: P.moving ? 1 : 0, sit: lt < 0.55 ? 1 : 0, hop: lt > 2.8 ? 1 : 0, eyes: 'happy', wag: 3.5, perk: 0.5,
    pitch: lt > 1.45 && lt < 1.7 ? 0.45 : lt > 2.6 && lt < 2.85 ? 0.4 : 0, tongue: !has });
}

// ------------------------------------------------------------------ 每段场景
let labels = [], capDelays = null, dim = 0;
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const HOOKCAM = { camPos: [0.45, 1.75, 5.4], camTgt: [-0.3, 0.85, 0.45], fov: 40 };   // 开头 & 回扣
const WIDE = { camPos: [0.5, 2.7, 9.6], camTgt: [0.4, 1.0, -0.2], fov: 44 };          // 平时 & 回家 & 第二天
function heartsAt(c, spread, lt, sc = 0.22, h0 = 1.0, rise = 2.4, n = 14) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * 0.4 + i / n) % 1; h.position.set(c[0] + Math.sin(i * 2.1) * spread, h0 + u * rise, c[2] + Math.cos(i) * 0.5); h.scale.setScalar(sc * Math.sin(Math.PI * u) + 0.01); });
}
function tearDrop(lt, t0, from, to, dur = 0.55) {   // 一滴眼泪从 from 落到 to (世界坐标)
  const u = (lt - t0) / dur;
  if (u < 0 || u > 1) return false;
  tear.visible = true; tear.position.set(lerp(from.x, to.x, u), lerp(from.y, to.y, u * u), lerp(from.z, to.z, u));
  return true;
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; girl.root.visible = false; tear.visible = false;
  hearts.forEach(h => h.visible = false); ballMouth.visible = false; ball.visible = true; lamp.visible = true;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.position.set(0, 0, 0); girl.root.scale.setScalar(1);
  camera.fov = 30; capDelays = null; doorLight.intensity = 0; doorPanel.rotation.y = 0; dim = 0;
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 0.9 + i); });
  ball.position.set(-0.05, 0.17, 1.6); ball.rotation.set(0, 0, 0);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], shot = 0, shake = 0;
  switch (name) {
    case 'hook': {   // 夜里: 豆豆趴在她腿上; 一滴眼泪落到它头上, 耳朵一抖, 抬眼看她
      lighting('night'); setClock(23, 10);
      ball.position.set(1.6, 0.17, -0.4);
      const hit = lt > 1.35;
      const flick = hit ? Math.exp(-(lt - 1.35) * 5) : 0;
      sitGirl(gt, { cry: 'teary', headDown: 0.42, headYaw: 0.3, look: 0.9 });
      lapDog(gt, 1, { eyes: 'worried', perk: 0.9 * flick, lookY: hit ? lerp(-0.4, 0.7, smooth((lt - 1.5) / 0.5)) : -0.4, pitch: hit ? lerp(0.05, -0.25, smooth((lt - 1.5) / 0.6)) : 0.05, look: -0.7 });
      girl.root.updateMatrixWorld(true); dog.root.updateMatrixWorld(true);
      const from = girl.headG.localToWorld(new THREE.Vector3(0.12, 0.18, 0.4)), to = dog.raw.headPiv.localToWorld(new THREE.Vector3(0, 0.68, 0.15));
      tearDrop(lt, 0.8, from, to);
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 0.8, 0.15]); pop('滴', x + 70, y - 40, 48, SKY, lt - 1.35, 0.8); });
      capDelays = [0.2, 1.8];
      break;
    }
    case 'title': {  // 同一夜的全景, 两个人静静待着
      lighting('night'); setClock(23, 12);
      ball.position.set(1.6, 0.17, -0.4);
      sitGirl(gt, { cry: 'teary', headDown: 0.42, headYaw: 0.3, look: 0.9, armRX: -1.0, armRZ: 0.2 });
      lapDog(gt, 1, { eyes: 'normal', lookY: 0.5, pitch: -0.2, look: -0.7 });
      camPos = [0.6, 2.4, 8.4]; camTgt = [-0.2, 1.3, 0.3]; camera.fov = 40;
      break;
    }
    case 'before': case 'morning': {   // 同一机位、同一套动作: “平时”是她逗它, “第二天”换她来逗它开心
      lighting('day'); setClock(8, 10 + lt * 2);
      fetchPlay(lt, gt, name === 'morning');
      camPos = WIDE.camPos; camTgt = WIDE.camTgt; camera.fov = WIDE.fov;
      if (name === 'morning' && lt > 2.6) heartsAt([0.0, 0, 1.0], 1.2, lt - 2.6, 0.22, 1.0, 2.6, 10);
      L(() => { if (lt > 2.9) { const [x, y] = proj(dog.raw.headPiv, [0, 1.15, 0]); pop(name === 'morning' ? '汪汪！' : '汪！', x, y, 64, ORANGE, lt - 2.95, 1.0); } });
      capDelays = [0.2, 1.4];
      break;
    }
    case 'home': {   // 门开, 豆豆叼着球迎上去; 她低着头从它身边走过, 坐到地上
      lighting('dusk'); setClock(18, 30);
      const open = smooth(lt / 0.5) * (1 - smooth((lt - 1.8) / 0.5));
      doorPanel.rotation.y = -1.2 * open; doorLight.intensity = 3 * open;
      const w = smooth((lt - 0.2) / 1.6), sit = smooth((lt - 2.0) / 0.6);
      girl.root.visible = true;
      girl.root.position.set(lerp(DOOR.x - 0.2, GIRL[0], w), 0, lerp(-2.9, GIRL[2], w));
      girl.root.rotation.set(0, lerp(-0.75, GIRL_YAW, smooth((lt - 1.5) / 0.6)), 0);
      girl.update(gt, { walk: lt > 0.2 && lt < 1.9, walkHz: 5, walkAmp: 0.3, sitFloor: sit, keepPos: true, headDown: 0.32, cry: 'teary', armLX: -0.55 * sit, armRX: -0.55 * sit, headYaw: 0 });
      // 豆豆: 叼着球蹦过来迎接 → 她走过去了 → 停下, 转身看着她, 尾巴越摇越慢
      ballMouth.visible = true; ball.visible = false;
      const gp = girl.root.position, D0 = [1.55, 0, -1.55];
      const look = Math.atan2(gp.x - D0[0], gp.z - D0[2]);
      dogAt(D0, look, gt, { hop: lt < 1.4 ? 1 : 0, sit: lt > 1.7 ? 1 : 0, eyes: lt < 1.6 ? 'happy' : 'normal', wag: lerp(3.5, 0.4, smooth((lt - 1.4) / 1.6)), perk: 0.5, tongue: false });
      camPos = WIDE.camPos; camTgt = WIDE.camTgt; camera.fov = WIDE.fov;
      capDelays = [0.4, 1.8];
      break;
    }
    case 'cry': {    // 她捂着脸哭, 声波传过去, 豆豆耳朵竖起来
      lighting('dusk'); setClock(18, 34);
      sitGirl(gt, { cry: 'sob', headDown: 0.3, ...COVER });
      ballMouth.visible = true; ball.visible = false;
      const D0 = [1.55, 0, -1.55], perk = smooth((lt - 0.7) / 0.25);
      dogAt(D0, Math.atan2(GIRL[0] - D0[0], GIRL[2] - D0[2]), gt, { sit: 1, perk, eyes: perk > 0.5 ? 'wide' : 'normal', wag: 0.3, tilt: -0.25 * smooth((lt - 1.4) / 0.5), tongue: false });
      camPos = [0.6, 2.3, 8.2]; camTgt = [0.45, 1.0, -0.6]; camera.fov = 44;
      L(() => { if (lt > 0.2) { const [x, y] = proj(dog.raw.headPiv, [0, 0.4, 0.2]), [gx, gy] = proj(girl.headG, [0, 0.4, 0.3]); soundWaves(gx, gy, Math.atan2(y - gy, x - gx), gt, 4, 'rgba(190,225,255,0.95)', 0.85 * Math.hypot(x - gx, y - gy)); } });
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.15, 0]); pop('！', x, y, 96, RED, lt - 0.7, 1.2); });
      capDelays = [0.1, 0.9];
      break;
    }
    case 'try': {    // 低机位: 豆豆把球叼到她手边放下, 坐好, 摇尾巴, 用鼻子拱一拱, 满怀期待
      lighting('dusk'); setClock(18, 38);
      sitGirl(gt, { cry: 'sob', headDown: 0.3, ...COVER });
      const K = [[0, 1.55, -1.55], [1.2, OFFER.pos[0], OFFER.pos[2], OFFER.yaw], [3.4, OFFER.pos[0], OFFER.pos[2], OFFER.yaw]];
      const P = move(K, lt), has = lt < 1.45;
      ballMouth.visible = has; ball.visible = !has; ball.position.set(...DROP);
      const nudge = lt > 2.3 && lt < 2.7 ? Math.sin((lt - 2.3) / 0.4 * Math.PI) : 0;
      if (!has) ball.position.x = DROP[0] - 0.08 * smooth((lt - 2.45) / 0.3);
      dogAt(P.p, P.yaw, gt, { walk: P.moving ? 1 : 0, walkHz: 7, sit: lt > 1.6 ? 1 : 0, eyes: lt > 1.6 ? 'wide' : 'normal', wag: lt > 1.6 ? 2.5 : 1, perk: 0.6, tongue: lt > 1.7 && nudge === 0,
        pitch: lt > 1.25 && lt < 1.55 ? 0.45 : 0.45 * nudge - (lt > 1.6 ? 0.15 : 0), lookY: lt > 1.6 ? 0.5 : 0, tilt: lt > 2.8 ? -0.2 * smooth((lt - 2.8) / 0.4) : 0, hop: lt > 1.8 && lt < 2.25 ? 0.4 : 0 });
      camPos = [-0.1, 1.2, 6.3]; camTgt = [-0.05, 0.9, 0.7]; camera.fov = 42;
      L(() => { if (lt > 1.8 && lt < 2.3) { const [x, y] = proj(dog.raw.headPiv, [0, 1.1, 0]); pop('？', x + 40, y, 70, ORANGE, lt - 1.8, 0.5); } });
      capDelays = [0.2, 1.7];
      break;
    }
    case 'fail': {   // 她没有动; 球慢慢滚走; 豆豆特写: 尾巴停下, 耳朵耷拉. 音乐骤停, 画面微微压暗
      lighting('dusk'); setClock(18, 40);
      sitGirl(gt, { cry: 'sob', headDown: 0.3, ...COVER });
      const roll = smooth(clamp((lt - 0.3) / 2.2));
      ball.position.set(DROP[0] - 0.08 + 0.15 * roll, 0.17, DROP[2] + 1.1 * roll); ball.rotation.set(roll * 6, 0, 0);
      const droop = smooth((lt - 0.8) / 1.2);
      dogAt(OFFER.pos, OFFER.yaw, gt, { sit: 1, eyes: 'worried', wag: lerp(1.2, 0, smooth(lt / 1.0)), perk: 0, tongue: false,
        look: lt > 0.6 && lt < 1.8 ? 0.6 : -0.3, lookY: lt > 0.6 && lt < 1.8 ? -0.6 : 0.3, pitch: 0.15 * droop, tilt: -0.18 * droop, headYaw: lt > 0.6 && lt < 1.8 ? 0.3 : -0.1 });
      dog.raw.ears.forEach(e => { e.rotation.z *= 1 - 0.8 * droop; e.rotation.x += 0.3 * droop; });
      camPos = [OFFER.pos[0] + 0.9, 1.35, OFFER.pos[2] + 4.9]; camTgt = [OFFER.pos[0] - 0.25, 1.0, OFFER.pos[2]]; camera.fov = 40;
      dim = 0.16 * smooth(lt / 0.8);
      capDelays = [0.5, 1.5];
      break;
    }
    case 'stay': {   // 回头看一眼球 → 转身绕到她身边 → 趴下, 下巴搁在她腿上 → 她放下手, 低头看它
      lighting('dusk'); setClock(18, 45);
      ball.position.set(DROP[0] + 0.07, 0.17, DROP[2] + 1.1);
      const K = [[0, OFFER.pos[0], OFFER.pos[2], OFFER.yaw], [0.7, OFFER.pos[0], OFFER.pos[2], 2.2], [1.6, 0.95, -0.45], [2.5, LAP.pos[0], LAP.pos[2], LAP.yaw]];
      const P = move(K, lt), lie = smooth((lt - 2.5) / 0.7);
      if (lt < 2.5) dogAt(P.p, P.yaw, gt, { walk: P.moving ? 1 : 0, walkHz: 5, sit: lt < 0.5 ? 1 : 0, eyes: 'worried', wag: 0.3, tongue: false, perk: 0.1, headYaw: lt < 0.6 ? 0.5 * smooth(lt / 0.3) : 0, look: lt < 0.6 ? 0.8 : 0 });
      else lapDog(gt, lie);
      const calm = smooth((lt - 3.1) / 0.6);
      sitGirl(gt, { cry: calm > 0.5 ? 'teary' : 'sob', headDown: lerp(0.3, 0.42, calm), headYaw: 0.3 * calm, look: 0.9,
        armLX: lerp(COVER.armLX, -0.55, calm), armRX: lerp(COVER.armRX, -0.55, calm), armLZ: lerp(COVER.armLZ, 0, calm), armRZ: lerp(COVER.armRZ, 0, calm) });
      camPos = [0.8, 2.05, 7.2]; camTgt = [-0.1, 0.85, 0.3]; camera.fov = 40;
      dim = 0.16 * (1 - smooth(lt / 1.5));
      capDelays = [0.4, 2.0];
      break;
    }
    case 'night': {  // 延时: 她俯身抱住它, 挂钟飞转, 窗外傍晚→夜里, 豆豆睡着了
      const k = smooth(clamp((lt - 0.4) / 2.8));
      lighting('dusk', 'night', k);
      const mins = 18 * 60 + 50 + k * 270; setClock(Math.floor(mins / 60), mins % 60);
      ball.position.set(DROP[0] + 0.07, 0.17, DROP[2] + 1.1);
      sitGirl(gt, { cry: 'teary', headDown: 0.55, headYaw: 0.3, look: 0.9, armLX: -1.05, armRX: -1.0, armLZ: 0.32, armRZ: -0.05 + 0.06 * Math.sin(gt * 2) });
      lapDog(gt, 1, { eyes: lt > 2.2 ? 'sleep' : 'normal', lookY: 0.3, pitch: 0.05, wag: 0.3, perk: 0 });
      camPos = [0.4, 2.3, 7.4]; camTgt = [-0.25, 0.9, 0.35]; camera.fov = 40;
      L(() => { if (lt > 2.5) { const [x, y] = proj(dog.raw.headPiv, [0.3, 1.0, 0]); pop('z z z', x + 40, y - 20 * ((lt * 0.6) % 1), 44, LAV, lt - 2.5); } });
      capDelays = [0.2, 1.8];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      lighting('day'); lampLight.intensity = 0; setSky('#a98ae0', '#d8c6f6');
      dog.root.visible = true; dog.root.position.set(0.35, drop(lt), 0); dog.root.rotation.y = -0.35 + 0.15 * Math.sin(lt * 0.7);
      dog.update(gt, { sit: 1, tilt: 0.2 + 0.06 * Math.sin(lt * 1.6), perk: 0.4, headYaw: 0.15 * Math.sin(lt * 1.1), look: -0.5, wag: 1.2, eyes: lt > 4.5 ? 'happy' : 'normal' });
      ball.visible = false;
      ['研究：狗更常走向正在哭的人', '研究：它们多是安静地靠近，闻闻、蹭蹭', '研究：主人在门后哭，狗开门过来更快', '研究：它能闻出人紧张时的气味变化']
        .forEach((s, i) => L(() => pill(s, 540, 330 + i * 140 + (i ? 30 : 0), 44, '#ffffff', INK, lt - 1.3 - i * 0.85)));
      L(() => { if (lt > 1.6) txt('（哪怕哭的是陌生人，它也会靠过去）', 540, 405, 34, '#ffffff', INK, 7); });
      L(() => { if (lt > 1.6 + 0.85) txt('（而不是叼着玩具来找你玩）', 540, 575, 34, '#ffffff', INK, 7); });
      L(() => { if (lt > 4.7) txt('是共情，还是被你的情绪感染？科学家还在研究', 540, 870, 36, '#ffffff', INK, 7); });
      camPos = [0, 1.9, 8.6]; camTgt = [0, 2.05, 0];
      capDelays = [0.4, 1.2];
      break;
    }
    case 'callback': {   // 回扣: 和开头同一机位, 白天, 她笑着摸它的头
      lighting('day'); setClock(8, 40);
      ball.position.set(-0.05, 0.17, 1.6);
      sitGirl(gt, { happy: true, headDown: 0.3, headYaw: 0.3, armRX: -1.0, armRZ: 0.15 + 0.08 * Math.sin(gt * 4) });
      lapDog(gt, 1, { eyes: 'happy', wag: 2.5, lookY: 0.5, pitch: -0.2, tilt: -0.12 + 0.05 * Math.sin(gt * 4) });
      camPos = HOOKCAM.camPos; camTgt = HOOKCAM.camTgt; camera.fov = HOOKCAM.fov;
      heartsAt([-0.2, 0, 0.6], 1.1, lt, 0.18, 1.3, 2.0, 8);
      capDelays = [0.3, 1.3];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); lighting('day'); setSky('#f597bc', '#ffd0e0'); ball.visible = false;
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

// 慢推: 情绪段不用冲击式推镜, 只轻轻往前推
const SOFT = new Set(['hook', 'title', 'fail', 'stay', 'night', 'callback']);
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, shot, shake } = setup(name, lt, dur, gt);
  const st = lt - shot, soft = SOFT.has(name);
  const push = 1 - (soft ? 0.1 : 0.05) * (st / dur) - (soft ? 0 : 0.08 * (1 - back(st / 0.5)));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const hand = soft ? 0.04 : 0.07;
  pos.x += hand * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (dim > 0) { ctx.fillStyle = `rgba(40,20,50,${dim})`; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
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
  // 转场: 轻快段白闪, 情绪段用柔和的淡入
  if (lt < 0.12 && i > 0 && !soft) { ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - lt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (lt < 0.3 && i > 0 && soft) { ctx.fillStyle = `rgba(255,248,240,${0.35 * (1 - lt / 0.3)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.TOTAL = TOTAL;
window.READY = true;
