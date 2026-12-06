// 《假如你家猫每分钟长大一岁》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主角: F 套配套小猫 "糯米" (浅粉小鱼猫 + 粉格纹蝴蝶结 + 奶黄波点领巾); 主人: F 套女生 (低麻花辫 + 波点开衫 + 粉格纹裙)
// 整部片只在一个客厅、一个下午里发生: 主人的 16 分钟 = 猫的 16 年. 墙上的挂钟是贯穿全片的母题.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor, ageScale } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 分钟(14:xx), 猫龄(岁), 相当于人类, 字幕, 英文, 正在, 红标签]
const SCENES = [
  [3.4, 'title', 0, 0.25, 0, '', '', '', ''],
  [4.2, 'arrive', 0, 0.25, 4, '14:00 它来的那天\n只有巴掌那么大', '14:00 The day it arrived, it fit in your palm.', '第一次见你', '主人：超开心'],
  [3.6, 'play', 1, 1, 15, '14:01 一分钟后\n它已经是个“少年”了', '14:01 One minute later, it is already a teenager.', '扑逗猫棒', '主人：陪它玩'],
  [4.0, 'busy', 3, 3, 28, '14:03 你说：等我一下哦\n它就乖乖坐下等', '14:03 "Wait a sec," you say. So it sits and waits.', '等你', '主人：在忙'],
  [3.6, 'window', 5, 5, 36, '14:05 你回了五分钟消息\n它过完了五年', '14:05 You answered messages for five minutes. It lived five years.', '看窗外', '主人：在忙'],
  [3.6, 'paw', 7, 7, 44, '14:07 它想让你看看它\n你说：乖，别闹', '14:07 It wants you to look. You say: "Not now."', '找你玩', '主人：在忙'],
  [2.0, 'clock', 8, 8, 48, '嘀嗒，嘀嗒……', 'Tick, tock...', '', ''],
  [4.2, 'jump', 10, 10, 56, '14:10 它第一次\n跳不上沙发了', '14:10 For the first time, it cannot jump onto the sofa.', '想挨着你', '主人：在忙'],
  [3.6, 'sleep', 12, 12, 64, '14:12 它越来越爱睡觉\n醒着的时候，都在看你', '14:12 It sleeps more and more. Awake, it only watches you.', '睡觉', '主人：在忙'],
  [3.6, 'old', 14, 14, 72, '14:14 它走得很慢很慢\n眉毛和胡子都白了', '14:14 It walks so slowly now. Its brows and whiskers have turned white.', '慢慢走', '主人：在忙'],
  [4.4, 'done', 15, 15, 76, '14:15 你终于忙完了\n可它已经跑不动了', '14:15 You are finally done. But it can no longer run.', '抬头看你', '主人：忙完了'],
  [5.4, 'hold', 16, 16, 80, '14:16 它用尽力气\n冲你慢慢眨了眨眼', '14:16 With all it has left, it gives you a slow blink.', '陪着你', '它：我很爱你'],
  [4.6, 'wake', 0, 0.25, 4, '猛地惊醒——还是 14:00\n还好，它还小，一切都来得及', 'You wake with a start. It is still 14:00. It is still tiny. There is still time.', '', ''],
  [5.0, 'choose', 0, 0.25, 4, '现实里猫不会每分钟长一岁\n但它的一生，大约只有 15 年', 'Real cats do not age a year per minute, but a whole cat life is only about 15 years.', '', ''],
  [4.6, 'end', 0, 0.25, 4, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '眼泪止不住', '我现在就去抱我家猫', '别再说等一下了', '它只是想你陪它', '慢眨眼是我爱你', '呜呜呜',
  '看哭了', '我家猫12岁了', '工作永远做不完', '它的一辈子只有你', '泪目', '去陪猫了', '为什么要让我看到这个'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8455f', GOLD = '#f2b33d';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.003, maxblur: 0.01 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const screenLight = new THREE.PointLight('#cfe6ff', 0, 3.2); scene.add(screenLight);
const warmLight = new THREE.PointLight('#ffc07a', 0, 7, 1.2); scene.add(warmLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 沙发(左, 靠后墙, 面向镜头) + 挂钟 + 飘窗(右) + 猫窝
const room = new THREE.Group(); scene.add(room);
const add = (o, x, y, z, parent = room) => { o.position.set(x, y, z); parent.add(o); return o; };
let glassMat;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 3.5);
  const floor = mesh(new THREE.PlaneGeometry(24, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; add(floor, 0, 0, 3);
  add(mesh(new THREE.PlaneGeometry(24, 9), std('#e7a3c4'), false, true), 0, 4.5, -3.4);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(14, 9), std('#c3a5e8'), false, true); w.rotation.y = -sx * Math.PI / 2; add(w, sx * 6.6, 4.5, 3.6); }
  add(box(24, 0.18, 0.06, '#ffffff', 0.02), 0, 0.09, -3.37);
  // 墙上小装饰: 波点挂旗
  const cols = ['#ffd76a', '#ffc2d6', '#ffffff', '#f08fb2'];
  for (let i = 0; i < 9; i++) { const f = mesh(new THREE.ConeGeometry(0.16, 0.32, 3), std(cols[i % 4])); f.rotation.set(Math.PI, 0, 0); f.scale.z = 0.2; add(f, -3.4 + i * 0.5, 4.75 - 0.18 * Math.sin(Math.PI * i / 8), -3.33); }
  // 窗户 + 窗外马卡龙小城
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat), 2.6, 2.45, -3.38);
  for (const [w, h, x, y] of [[2.7, 0.16, 2.6, 3.45], [0.16, 2.1, 1.3, 2.45], [0.16, 2.1, 3.9, 2.45], [0.1, 1.9, 2.6, 2.45]]) add(box(w, h, 0.14, '#ffffff', 0.03), x, y, -3.33);
  // 飘窗坐垫
  add(box(3.0, 0.9, 1.2, '#fff6ea', 0.06), 2.6, 0.45, -2.8);
  add(box(2.9, 0.16, 1.1, '#ffd3e0', 0.07), 2.6, 0.98, -2.8);
  add(box(0.5, 0.42, 0.2, '#ffd76a', 0.1), 1.5, 1.25, -3.2).rotation.z = 0.15;
}
const curtains = [];
for (const x of [1.0, 4.2]) { const g = new THREE.Group(); add(g, x, 3.75, -3.2); const c = box(0.5, 2.5, 0.12, '#f4889c', 0.05); c.position.y = -1.2; g.add(c); curtains.push(g); }
// 窗外飞过的小鸟 (2D 画在玻璃上)
// 沙发 (面向 +z)
const sofa = new THREE.Group(); add(sofa, -1.3, 0, -2.3);
{
  const sofaM = std('#86bdf0');
  add(box(3.2, 0.7, 1.2, sofaM, 0.12), 0, 0.45, 0, sofa);
  add(box(3.2, 1.0, 0.4, sofaM, 0.12), 0, 1.2, -0.5, sofa);
  for (const x of [-1.65, 1.65]) add(box(0.4, 1.1, 1.2, sofaM, 0.12), x, 0.55, 0, sofa);
  for (const x of [-0.75, 0.75]) add(box(1.4, 0.25, 1.0, '#b6d6f6', 0.1), x, 0.92, 0.05, sofa);
  add(box(0.55, 0.55, 0.18, '#ffd3e0', 0.1), 1.1, 1.3, -0.25, sofa).rotation.z = -0.2;
  add(box(0.5, 0.5, 0.18, '#fff0b8', 0.1), -1.15, 1.28, -0.25, sofa).rotation.z = 0.2;
}
// 挂钟 (沙发正上方): 表盘 + 时针 + 分针 + 秒针
const clockG = new THREE.Group(); add(clockG, -1.3, 3.55, -3.32);
const hands = {};
{
  const face = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.rotate(a); g.fillRect(-4, -12, 8, i % 3 ? 14 : 24); g.restore(); }
  });
  add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 40), std('#ff8fab')), 0, 0, 0, clockG).rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.54, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })), 0, 0, 0.056, clockG);
  for (const sx of [-1, 1]) add(mesh(new THREE.ConeGeometry(0.17, 0.34, 4), std('#ff8fab')), sx * 0.42, 0.55, 0, clockG).rotation.z = -sx * 0.5;   // 猫耳朵造型
  const mk = (len, w, c, z) => { const p = new THREE.Group(); add(p, 0, 0, z, clockG); const b = box(w, len, 0.02, c, 0.01); b.position.y = len / 2 - 0.04; p.add(b); return p; };
  hands.h = mk(0.3, 0.06, INK, 0.07); hands.m = mk(0.44, 0.04, INK, 0.08); hands.s = mk(0.46, 0.015, RED, 0.09);
  add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), std(RED)), 0, 0, 0.1, clockG).rotation.x = Math.PI / 2;
}
function setClock(min, sec) {   // 14:min:sec
  hands.s.rotation.z = -sec / 60 * Math.PI * 2;
  hands.m.rotation.z = -(min + sec / 60) / 60 * Math.PI * 2;
  hands.h.rotation.z = -(2 + (min + sec / 60) / 60) / 12 * Math.PI * 2;
}
const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#f7c1d3'), false, true); add(rug, 0.2, 0.015, 0.3);
const rugIn = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.034, 48), std('#fff0b8'), false, true); add(rugIn, 0.2, 0.015, 0.3);
// 猫爬架 + 绿植
{
  for (const x of [-4.6, -3.8]) add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.3, 16), std('#b98252')), x, 1.15, -2.6);
  for (const [y, w] of [[0.09, 1.6], [1.25, 1.3], [2.32, 1.5]]) add(box(w, 0.16, 1.0, '#c9b3f0', 0.05), -4.2, y, -2.6);
  add(box(0.7, 0.7, 0.7, '#f6c77a', 0.08), 4.9, 0.35, -2.6);
  for (let i = 0; i < 5; i++) { const l = box(0.18, 0.9, 0.06, '#6fbf7f', 0.05); l.rotation.z = (i - 2) * 0.35; add(l, 4.9 + (i - 2) * 0.12, 1.1, -2.6); }
}
// 猫窝 (飘窗前, 有一块阳光)
const catBed = new THREE.Group(); add(catBed, 2.5, 0, -0.6);
{
  add(mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 32), std('#f4889c')), 0, 0.08, 0, catBed);
  const ring = mesh(new THREE.TorusGeometry(0.85, 0.24, 14, 32), std('#ffc2d6')); ring.rotation.x = Math.PI / 2; add(ring, 0, 0.3, 0, catBed);
  add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32), std('#fff6ea')), 0, 0.2, 0, catBed);
}
const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.2), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.35, depthWrite: false }));
sunPatch.rotation.x = -Math.PI / 2; sunPatch.rotation.z = 0.25; add(sunPatch, 2.4, 0.04, -0.6);
// 道具: 笔记本电脑, 手机, 逗猫棒, 玩具老鼠, 快递纸箱
const laptop = new THREE.Group(); scene.add(laptop);
const lapScreen = canvasTex(320, 210, () => {});
{
  add(box(0.95, 0.05, 0.62, '#e9e4f2', 0.02), 0, 0, 0, laptop);
  add(box(0.86, 0.01, 0.4, '#cfc8de', 0.005), 0, 0.03, 0.04, laptop);
  const lid = new THREE.Group(); add(lid, 0, 0.02, -0.3, laptop); lid.name = 'lid';
  add(box(0.95, 0.62, 0.04, '#e9e4f2', 0.02), 0, 0.31, 0, lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54), new THREE.MeshBasicMaterial({ map: lapScreen })); scr.rotation.y = Math.PI; add(scr, 0, 0.31, -0.025, lid);
  laptop.userData.lid = lid;
}
function drawLaptop(t, mode) {   // mode: chat (聊天消息不停冒出来) | off
  const g = lapScreen.userData.g, w = 320, h = 210;
  g.fillStyle = '#f4f1fb'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8f7cd0'; g.fillRect(0, 0, w, 26); g.fillStyle = '#fff'; g.font = `16px ${FONT}`; g.fillText('工作群 (99+)', 10, 18);
  const n = Math.floor(t * 2.5);
  for (let i = 0; i < 6; i++) {
    const k = n - 5 + i; if (k < 0) continue;
    const me = k % 3 === 2, y = 36 + i * 28, bw = 60 + ((k * 37) % 120);
    g.fillStyle = me ? '#9fe0b6' : '#ffffff'; g.beginPath(); g.roundRect(me ? w - 14 - bw : 34, y, bw, 20, 6); g.fill();
    if (!me) { g.fillStyle = ['#f6c77a', '#86bdf0', '#f39cb4'][k % 3]; g.beginPath(); g.arc(20, y + 10, 9, 0, 7); g.fill(); }
  }
  lapScreen.needsUpdate = true;
}
const phone = box(0.12, 0.22, 0.03, '#ffc2d6', 0.02);
const wand = new THREE.Group();
{
  const stick = box(0.04, 1.5, 0.04, '#ffd76a', 0.015); stick.position.y = -0.75; wand.add(stick);
  const str = new THREE.Group(); str.position.y = -1.5; wand.add(str); wand.userData.str = str;
  const line = box(0.01, 0.7, 0.01, '#ffffff', 0.004); line.position.y = -0.35; str.add(line);
  const fth = new THREE.Group(); fth.position.y = -0.72; str.add(fth); wand.userData.fth = fth;
  for (const [c, rz] of [['#ff8fab', 0.3], ['#86bdf0', -0.3], ['#ffd76a', 0]]) { const f = box(0.08, 0.34, 0.03, c, 0.03); f.position.y = -0.15; f.rotation.z = rz; fth.add(f); }
  scene.add(wand);
}
const mouse = new THREE.Group(); scene.add(mouse);
{
  add(mesh(new THREE.SphereGeometry(0.16, 12, 10), std('#c9c2d8')), 0, 0.12, 0, mouse).scale.set(1, 0.8, 1.4);
  for (const sx of [-1, 1]) add(mesh(new THREE.SphereGeometry(0.06, 8, 6), std('#ffc2d6')), sx * 0.08, 0.24, 0.14, mouse);
  add(box(0.02, 0.02, 0.3, '#f08fb2', 0.005), 0, 0.08, -0.32, mouse);
}
const gift = new THREE.Group(); scene.add(gift);
const flaps = [];
{
  const cb = std('#d9a86c'), cbIn = std('#b98652');
  add(box(1.1, 0.05, 0.9, cbIn, 0.01), 0, 0.03, 0, gift);
  for (const sx of [-1, 1]) add(box(0.05, 0.7, 0.9, cb, 0.01), sx * 0.53, 0.35, 0, gift);
  for (const sz of [-1, 1]) add(box(1.1, 0.7, 0.05, cb, 0.01), 0, 0.35, sz * 0.43, gift);
  for (const sz of [-1, 1]) { const p = new THREE.Group(); add(p, 0, 0.7, sz * 0.44, gift); const f = box(1.1, 0.03, 0.44, cb, 0.01); f.position.z = -sz * 0.22; p.add(f); p.userData.sz = sz; flaps.push(p); }
  for (const [x, y] of [[-0.25, 0.4], [0, 0.48], [0.25, 0.4]]) add(mesh(new THREE.CircleGeometry(0.04, 12), std('#6b4134')), x, y, 0.46, gift);
  const rib = box(0.14, 0.72, 0.92, std('#ff8fab'), 0.01); add(rib, 0, 0.35, 0, gift);
}

// 角色
const cat = makeCatFor('F', { maxTails: 1 }); scene.add(cat.root);
const girl = makeGirl('F'); scene.add(girl.root);
girl.arms[1].add(phone); phone.position.set(0, -1.0, 0.12); phone.rotation.x = -Math.PI / 2;
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const motes = makeSparkles(90, [6, 5, 5], '#ffd89a', 1.4, 21, 0.35); scene.add(motes);   // 温柔的光尘 (上升)
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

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
function bubble(s, x, y, size, age, tailDir = 1) {
  if (age < 0) return;
  const k = back(age / 0.35); y += 6 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.9;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); ctx.moveTo(tailDir * 20, h / 2 - 2); ctx.lineTo(tailDir * 60, h / 2 + 46); ctx.lineTo(tailDir * 70, h / 2 - 2); ctx.closePath();
  ctx.stroke(); ctx.fill(); txt(s, 0, 2, size, INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const ageStr = a => a < 1 ? `${Math.round(a * 12)}个月` : `${a}岁`;

function drawHUD(sc, lt, gt) {
  const [, name, min, age, human, , , doing, tag] = sc;
  if (!doing) return;
  const x = 34, y = 196;
  txt('糯米的年龄', x, y, 44, '#fff', INK, 8, 'left');
  txt('C A T   A G E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = (age < 1 ? 92 : 120) * (0.7 + 0.3 * back(lt / 0.4));
  txt(ageStr(age), x, y + 116, ns, name === 'hold' ? '#ffe3a1' : '#fff', INK, 10, 'left');
  const sec = Math.floor(clamp(lt / 3) * 59);
  [`≈ 人类 ${human} 岁`, `你的时间 14:${String(min).padStart(2, '0')}${(gt % 1) < 0.5 ? ':' : ' '}${String(sec).padStart(2, '0')}`, `正在：${doing}`].forEach((l, i) => txt(l, x, y + 196 + i * 42, 32, '#fff', INK, 7, 'left'));
  const good = ['arrive', 'play', 'done', 'hold'].includes(name);
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
  ctx.fillStyle = good ? (name === 'hold' ? PINK : MINT) : RED; ctx.beginPath(); ctx.roundRect(x, y + 324, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 349, 30, '#fff');
  // 一生进度条: 0 → 16 岁
  const bw = 300, by = y + 404, k = clamp(age / 16);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(x, by, bw, 18, 9); ctx.fill();
  ctx.fillStyle = k > 0.7 ? GOLD : PINK; ctx.beginPath(); ctx.roundRect(x, by, Math.max(18, bw * k), 18, 9); ctx.fill();
  txt('一生', x + bw + 14, by + 9, 24, '#fff', INK, 5, 'left');
}
function nameTag(lt) {   // 右上角名字牌
  const a = back(clamp(lt / 0.4));
  ctx.save(); ctx.translate(W - 190, 120); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-150, -46, 300, 92, 46); ctx.fill();
  ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(-102, -2, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; for (const [dx, dy, r] of [[-102, 6, 11], [-114, -10, 5.5], [-102, -16, 5.5], [-90, -10, 5.5]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
  txt('糯米', 10, 2, 50, INK); txt('ღ', 102, 0, 40, '#ff8fab');
  ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.done] + 2.6, end = STARTS[IDX.hold] + SCENES[IDX.hold][0] - 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0) * 0.55, r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 220 + r() * 140, y = 640 + Math.floor(r() * 8) * 54;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    ctx.globalAlpha = 0.92; txt(s, x, y, 38, col, INK, 6, 'left'); ctx.globalAlpha = 1;
  }
}
function vignette(a, col = '40,20,50') {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(540, 900, 380, 540, 900, 1200);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const faceTo = (dx, dz) => Math.atan2(dx, dz);
let CAM;
function shot(pos, tgt, o = {}) { CAM = { pos, tgt, fov: 38, roll: 0, hand: 1, punch: true, dof: null, ap: 0.0025, shake: 0, sunOff: null, ...o }; }
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// 主人坐在沙发上的位置 (屁股落在坐垫上)
const SEAT = [-1.75, -0.26, -2.3];
function sitGirl(lt, o = {}) {
  girl.root.visible = true; girl.root.position.set(...SEAT); girl.root.rotation.set(0, 0, 0);
  girl.update(lt, { sit: true, ...o });
  girl.root.position.y += SEAT[1] - 0.02 * Math.sin(lt * 2.4);   // update 里会改 y, 这里加回坐高
}
function laptopOnLap(open = 1) {
  laptop.visible = true; laptop.position.set(SEAT[0], 1.2, SEAT[2] + 0.72); laptop.rotation.set(0, 0, 0);
  laptop.userData.lid.rotation.x = lerp(Math.PI / 2 - 0.02, -0.25, open);
  screenLight.position.set(SEAT[0], 1.75, SEAT[2] + 0.75); screenLight.intensity = 1.6 * open;
}
function kneelGirl(x, z, ry, lt, o = {}) {
  girl.root.visible = true; girl.root.rotation.set(0, ry, 0);
  girl.update(lt, { kneel: true, ...o });
  girl.root.position.set(x, -1.12 + girl.root.position.y, z);
}

function setup(name, lt, dur, gt, rl, sc) {
  const age = sc[3], min = sc[2];
  room.visible = true; stage.visible = false; sofa.visible = true;
  cat.root.visible = true; girl.root.visible = false; hearts.forEach(h => h.visible = false);
  laptop.visible = false; phone.visible = false; wand.visible = false; mouse.visible = false; gift.visible = false; motes.visible = false;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(ageScale(age)); cat.bodyPivot.rotation.set(0, 0, 0);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(0.85);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  screenLight.intensity = 0; warmLight.intensity = 0; bloom.strength = 0.18;
  setSky('#79b6f0', '#cfe6fb'); glassMat.color.set('#ffffff'); sunPatch.material.opacity = 0.35;
  curtains.forEach((c, i) => { c.rotation.z = 0.05 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.04 * Math.sin(gt * 1.7 + i); });
  setClock(min, clamp(lt / dur) * 50);
  drawLaptop(gt, 'chat');
  // 越到后面, 下午的光越暖 (其实只过了十几分钟, 但情绪上是黄昏)
  const warm = clamp((STARTS[IDX[name]] - STARTS[IDX.window]) / (STARTS[IDX.hold] - STARTS[IDX.window]));
  if (['window', 'paw', 'clock', 'jump', 'sleep', 'old', 'done', 'hold'].includes(name)) {
    sun.color.set(new THREE.Color('#fff0e0').lerp(new THREE.Color('#ffb47a'), warm)); hemi.color.set(new THREE.Color('#fff2f6').lerp(new THREE.Color('#ffd9c4'), warm));
    glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#ffc9a8'), warm)); sunPatch.material.opacity = 0.35 + 0.25 * warm;
  }
  shot([0.5, 3.0, 9.5], [0, 1.3, -0.5]);
  switch (name) {
    case 'title': {   // 升降: 从挂钟 (14:00) 落到地毯上的主人和一个会动的纸箱
      setClock(0, lt * 3);
      kneelGirl(0.2, -0.2, 0, lt, { look: 0.3, headPitch: 0.25 });
      gift.visible = true; gift.position.set(0.2, 0, 0.75); gift.rotation.set(0, 0, 0.05 * Math.sin(gt * 9) * (Math.sin(gt * 2.2) > 0.3 ? 1 : 0));
      cat.root.visible = false;
      const e = smooth(lt / 2.6);
      shot(lerp3([-1.3, 3.6, 2.4], [0.2, 2.2, 7.6], e), lerp3([-1.3, 3.55, -3.3], [0.2, 0.9, 0.2], e), { punch: false, hand: 0.3, fov: lerp(30, 40, e) });
      break;
    }
    case 'arrive': {  // A 俯拍进纸箱 (主人视角) → B 反打: 从纸箱里仰拍主人的笑脸
      kneelGirl(0.2, -0.2, 0, lt, { joy: lt > 2.2, hold: lt > 0.4, headPitch: 0.35 });
      gift.visible = true; gift.position.set(0.2, 0, 0.75); gift.rotation.set(0, 0, 0);
      const op = smooth((lt - 0.15) / 0.5);
      flaps.forEach(f => f.rotation.x = f.userData.sz * lerp(0, 2.3, op));
      const pop_ = smooth((lt - 0.7) / 0.5);
      cat.root.position.set(0.2, lerp(-0.5, 0.06, pop_), 0.75); cat.root.rotation.y = 0;
      const B = lt >= 2.2;
      cat.update(gt, { age, pitch: B ? -0.5 : -0.75, yaw: B ? 0 : 0.25 * Math.sin(lt * 2.5), tilt: 0.15 * Math.sin(lt * 1.8), lookY: -1, mouth: (lt > 1.3 && lt < 1.8) ? 'o' : 'w', eyes: 'normal' });
      if (!B) shot([0.25, lerp(5.6, 4.6, smooth(lt / 2.2)), 1.35], [0.2, 0.3, 0.75], { fov: 40, hand: 0.5 });
      else shot(lerp3([3.2, 1.8, 3.6], [2.9, 1.7, 3.2], smooth((lt - 2.2) / 2)), [0.1, 1.2, -0.1], { fov: 40, punch: false, hand: 0.6, dof: [0.2, 1.3, -0.1], ap: 0.002 });   // 过小猫肩膀仰拍她的笑脸
      L(() => { if (!B) { const [x, y] = proj(cat.root, [0, 1.6, 0.3]); bubble('喵～', x + 120, y - 60, 52, lt - 1.3, -1); } });
      L(() => { if (B) { const [x, y] = proj(girl.root, [0, 3.4, 0]); bubble('欢迎回家，糯米！', 540, 520, 50, lt - 2.45, 1); } });
      L(() => { if (!B) pill('3 个月 · 约 1 公斤', 540, 1260, 40, PINK, '#fff', lt - 1.0); });
      break;
    }
    case 'play': {    // 主人站着甩逗猫棒; 猫跳起来扑羽毛, 跳到最高点慢动作
      girl.root.visible = true; girl.root.position.set(-1.0, 0, 0.2); girl.root.rotation.y = 0.5;
      girl.update(lt, { joy: lt > 1.6 && lt < 2.6, headYaw: 0.3, look: 0.6 });
      const sw = Math.sin(lt * 3.2);
      girl.arms[1].rotation.set(-1.25 + 0.35 * sw, 0, -0.2);
      wand.visible = true; girl.arms[1].add(wand); wand.position.set(0, -0.9, 0); wand.rotation.set(0.55, 0, 0);
      wand.userData.str.rotation.x = -0.9 - 0.5 * Math.sin(lt * 3.2 - 0.8); wand.userData.fth.rotation.z = 0.4 * Math.sin(gt * 9);
      const J = [0.5, 1.9];   // 起跳 / 落地
      const u = clamp((lt - J[0]) / (J[1] - J[0])), jumping = lt > J[0] && lt < J[1];
      cat.root.position.set(lerp(1.9, 1.3, u), Math.sin(Math.PI * u) * 1.8, lerp(0.6, 1.2, u)); cat.root.rotation.y = -1.0;
      cat.bodyPivot.rotation.x = jumping ? -0.5 * Math.cos(Math.PI * u) : 0;
      if (jumping) cat.legs.forEach(l => l.rotation.x = -1.6);
      cat.update(gt, { age, ears: 0.3, walk: lt > J[1] ? 1 : 0, eyes: lt > J[1] + 0.3 ? 'happy' : 'normal', pitch: jumping ? -0.5 : 0, look: -0.6, lookY: -1, hop: lt < J[0] ? 0.5 : 0, mouth: jumping ? 'o' : 'w' });
      if (jumping) cat.legs.forEach(l => l.rotation.x = -1.6 + 0.2 * Math.sin(gt * 20));
      // 低机位跟拍, 最高点仰拍
      shot(lerp3([5.6, 0.9, 8.4], [4.8, 0.7, 7.4], smooth(lt / dur)), [0.4, lerp(1.4, 1.9, Math.sin(Math.PI * u)), 0.6], { fov: 40, hand: 1.2 });
      L(() => { if (lt > 0.9 && lt < 1.6) pill('慢动作 ×0.4', 840, 640, 34, 'rgba(66,38,63,0.8)', '#fff', rl - 0.9); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('1 岁 ≈ 人类 15 岁', 540, 1240, 62, PINK, lt - 2.0); });
      break;
    }
    case 'busy': {    // A 过肩 (低机位, 猫的背影 + 埋头工作的主人) → B 猫的近景, 抬头等
      sitGirl(lt, { type: lt < 1.4 || lt > 2.6, headPitch: 0.35, look: 0, headYaw: lt > 1.5 && lt < 2.5 ? 0.05 : 0 });
      laptopOnLap(1); phone.visible = false;
      mouse.visible = true;
      const bring = smooth(lt / 1.1);
      cat.root.position.set(lerp(1.4, -1.0, bring), 0, lerp(2.2, 0.25, bring)); cat.root.rotation.y = bring < 1 ? faceTo(-2.4, -1.95) : Math.PI + 0.3;
      const dropT = 1.2;
      if (lt < dropT) { mouse.position.copy(cat.root.position); mouse.position.y = 0.7; mouse.position.z += -0.5 * Math.cos(cat.root.rotation.y); mouse.position.x += 0.9 * Math.sin(cat.root.rotation.y); mouse.rotation.y = cat.root.rotation.y; }
      else { mouse.position.set(-1.3, 0, -0.5); }
      const B = lt >= 2.0;
      cat.update(gt, { age, walk: bring < 1 ? 1 : 0, pitch: bring >= 1 ? -0.45 : 0, lookY: -1, look: 0, tilt: B ? 0.25 * Math.sin(lt * 1.5) : 0, eyes: 'normal' });
      cat.chains[0].segs.forEach((s_, j) => s_.rotation.z = 0.35 * Math.sin(gt * 5 - j * 0.6));   // 尾巴期待地摇
      if (!B) shot(lerp3([1.6, 3.1, 5.8], [1.3, 3.0, 5.2], smooth(lt / 2)), [-1.4, 1.3, -1.5], { fov: 40, dof: [-1.75, 1.9, -2.2], ap: 0.0015 });   // 过肩: 前景猫背影, 后景埋头工作的她
      else shot(lerp3([-1.9, 4.8, -2.3], [-1.85, 4.6, -2.0], smooth((lt - 2) / 2)), [-1.0, 0.6, 0.6], { fov: 50, punch: false, dof: [-1.0, 1.0, 0.2], ap: 0.003 });   // 她的视角俯拍: 电脑后面, 猫仰着头等
      L(() => { if (!B) { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('等我一下哦，马上就好～', Math.min(700, x + 160), y, 42, lt - 1.2, -1); } });
      L(() => { if (B) pill('它听懂了“等一下”', 540, 1250, 42, LAV, '#fff', lt - 2.3); });
      break;
    }
    case 'window': {  // 飘窗上看小鸟 → 回头看主人 (变焦: 前景猫 → 后景主人)
      sitGirl(lt, { type: true, headPitch: 0.35, look: 0 });
      laptopOnLap(1);
      cat.root.position.set(2.4, 1.06, -2.75); cat.root.rotation.y = -Math.PI * 0.85;
      const turn = smooth((lt - 1.6) / 0.5);
      cat.update(gt, { age, yaw: lerp(0.3 * Math.sin(lt * 2), 1.6, turn), pitch: lerp(-0.2, 0, turn), look: lerp(Math.sin(lt * 3), 0.6, turn), lookY: 0 });
      const rack = smooth((lt - 1.9) / 0.6);
      shot(lerp3([0.9, 2.6, 4.2], [1.1, 2.5, 3.6], smooth(lt / dur)), lerp3([2.3, 1.9, -2.8], [-1.2, 1.8, -2.3], smooth((lt - 1.7) / 1.0)), { fov: 44, dof: lerp3([2.4, 1.8, -2.75], [-1.75, 1.9, -2.3], rack), ap: 0.003, hand: 0.5 });
      L(() => {   // 窗外飞过的小鸟
        if (lt > 2.0) return;
        const [x, y] = projW(2.6 - 1.2 + lt * 1.4, 2.7 + 0.15 * Math.sin(lt * 9), -3.37);
        ctx.fillStyle = '#f28aa8'; ctx.beginPath(); ctx.ellipse(x, y, 22, 14, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x - 4, y - 8 + 8 * Math.sin(gt * 22), 14, 7, -0.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + 10, y - 4, 3, 0, 7); ctx.fill();
      });
      L(() => pill('它的 1 年 = 你的 1 分钟', 540, 1250, 42, RED, '#fff', lt - 0.5));
      break;
    }
    case 'paw': {     // 猫跳上沙发, 把爪子搭在键盘上; 主人把爪子轻轻拿开
      sitGirl(lt, { type: lt < 1.0, headPitch: lt > 1.0 && lt < 2.2 ? 0.15 : 0.35, headYaw: lt > 1.0 && lt < 2.2 ? 0.35 : 0, look: 0.8, pet: lt > 1.2 && lt < 2.1 });
      if (lt >= 2.2) girl.arms.forEach((a, i) => { a.rotation.z = i ? -0.12 : 0.12; a.rotation.x = -0.85 + 0.07 * Math.sin(gt * 17 + i * 2.1); });
      laptopOnLap(1); laptop.position.x += 0.2;
      cat.root.position.set(-0.45, 1.05, -1.95); cat.root.rotation.y = -1.25;
      const pawOn = lt > 0.4 && lt < 1.6, sad = lt > 2.0;
      cat.update(gt, { age, paw: pawOn ? 1.25 : 0, yaw: sad ? -0.2 : -0.5, pitch: sad ? 0.3 : -0.2, look: sad ? 0 : -1, lookY: sad ? 0.8 : -0.5, ears: sad ? 0.7 : 0, lie: smooth((lt - 2.2) / 0.6), eyes: 'normal', mouth: sad ? 'flat' : 'w' });
      if (lt < 1.7) shot(lerp3([-1.0, 2.5, 1.2], [-1.0, 2.4, 0.8], lt / 1.7), [-1.2, 1.35, -1.7], { fov: 34, dof: [-1.1, 1.3, -1.7], ap: 0.003 });   // 特写: 爪子搭上键盘
      else shot(lerp3([-3.8, 2.7, 3.0], [-3.3, 2.6, 2.4], smooth((lt - 1.7) / 1.9)), [-1.0, 1.5, -2.0], { fov: 40, punch: false });                       // 双人镜头, 猫趴下
      L(() => { const [x, y] = proj(girl.root, [0, 3.5, 0]); if (lt > 1.2) bubble('乖，别闹～', x + 40, y, 44, lt - 1.25, 1); });
      L(() => { if (lt < 1.4) pop('ffffjjjjjkkk', 540, 1250, 52, LAV, lt - 0.6); });
      break;
    }
    case 'clock': {   // 插入镜头: 挂钟分针飞快转动 (7 → 10), 年龄滚动
      const m = lerp(7, 10, smooth(lt / dur));
      setClock(Math.floor(m), (m % 1) * 60 * 6);
      sitGirl(lt, { type: true, headPitch: 0.35 }); laptopOnLap(1);
      cat.root.visible = false;
      shot(lerp3([-1.3, 3.4, 0.4], [-1.3, 3.5, -0.6], smooth(lt / dur)), [-1.3, 3.55, -3.3], { fov: 34, hand: 0.4, roll: 0.03 * Math.sin(lt * 4) });
      L(() => { const a = Math.floor(lerp(7, 10, smooth(lt / dur))); txt(`${a} 岁`, 540, 1180, 130 * (1 + 0.1 * Math.sin(lt * 20)), '#fff', INK, 12); });
      break;
    }
    case 'jump': {    // 侧面贴地机位: 第一次跳没跳上去, 滑下来; 第二次很吃力才上去. 主人在后景虚焦
      sitGirl(lt, { type: true, headPitch: 0.35 }); laptopOnLap(1);
      const x0 = -0.35, z0 = -0.6;
      let y = 0, z = z0, rx = 0;
      const j1 = clamp((lt - 0.4) / 0.6), slide = clamp((lt - 1.0) / 0.5), j2 = clamp((lt - 2.3) / 0.9);
      if (lt < 1.0) { y = Math.sin(Math.PI * j1 * 0.75) * 0.95; z = lerp(z0, -1.45, j1); rx = -0.5 * j1; }
      else if (lt < 1.5) { y = lerp(0.85, 0, slide * slide); z = lerp(-1.45, z0 + 0.1, slide); rx = lerp(-0.5, 0, slide); }
      else if (lt < 2.3) { y = 0; z = z0 + 0.1; }
      else { y = lerp(0, 1.05, smooth(j2)) + Math.sin(Math.PI * j2) * 0.25; z = lerp(z0 + 0.1, -2.1, smooth(j2)); rx = -0.45 * Math.sin(Math.PI * j2); }
      cat.root.position.set(x0, y, z); cat.root.rotation.y = Math.PI; cat.bodyPivot.rotation.x = rx;
      if (lt > 0.4 && lt < 1.5) cat.legs.forEach(l => l.rotation.x = -1.5 + 0.3 * Math.sin(gt * 18));
      cat.update(gt, { age, pitch: lt > 1.5 && lt < 2.3 ? -0.45 : -0.2, ears: lt > 1.0 && lt < 2.3 ? 0.6 : 0.1, lookY: -0.6, mouth: lt > 1.0 && lt < 1.6 ? 'o' : 'w', yaw: lt > 1.6 && lt < 2.2 ? 0.25 : 0 });
      if (lt > 0.4 && lt < 1.5) cat.legs.forEach(l => l.rotation.x = -1.5 + 0.3 * Math.sin(gt * 18));
      shot(lerp3([4.4, 1.5, 5.8], [3.9, 1.4, 5.2], smooth(lt / dur)), [-0.6, 1.1, -1.3], { fov: 36, dof: [-0.1, 0.7, -1.3], ap: 0.003, hand: 0.6 });
      L(() => { if (lt > 1.0 && lt < 2.3) { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('……', x, y, 70, '#ffffff', lt - 1.1); } });
      L(() => { if (lt > 3.1) { const [x, y] = proj(cat.root, [0, 2.5, 0]); pop('呼……上来了', x, y - 20, 54, PINK, lt - 3.15); } });
      break;
    }
    case 'sleep': {   // 正俯拍缓慢旋转: 猫蜷在主人脚边睡觉; 中途睁眼看她一眼
      sitGirl(lt, { type: true, headPitch: 0.35 }); laptopOnLap(1);
      cat.root.position.set(-0.35, 1.03, -2.15); cat.root.rotation.y = -1.9;
      const peek = lt > 1.5 && lt < 2.6;
      cat.update(gt, { age, lie: 1, eyes: peek ? 'normal' : 'closed', ears: 0.25, pitch: peek ? -0.1 : 0.25, yaw: peek ? 0.7 : 0.2, tilt: 0.3, look: 1, lookY: -0.5 });
      cat.bodyPivot.scale.y *= 0.95 + 0.03 * Math.sin(gt * 1.2);
      { const a = lerp(-0.4, 0.15, lt / dur); shot([-1.2 + 5.5 * Math.sin(a), 6.4, -1.9 + 5.5 * Math.cos(a)], [-1.2, 1.0, -2.1], { fov: 38, hand: 0.2 }); }
      L(() => { if (!peek) { const [x, y] = proj(cat.root, [0.3, 1.6, 0]); ['Z', 'z', 'Z'].forEach((s, i) => { const u = (gt * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(s, x + 30 + u * 80, y - u * 150, 46 + i * 10, '#ffffff', LAV, 8); ctx.globalAlpha = 1; }); } });
      L(() => pill('老猫每天要睡 16 个小时以上', 540, 1250, 40, 'rgba(66,38,63,0.82)', '#fff', lt - 0.4));
      break;
    }
    case 'old': {     // 长焦侧面跟拍: 老猫一步一步慢慢走向窗前阳光里的猫窝
      sitGirl(lt, { type: true, headPitch: 0.35 }); laptopOnLap(1);
      const w = clamp(lt / 3.2);
      cat.root.position.set(lerp(0.4, 2.3, w), 0, lerp(0.2, -0.4, w)); cat.root.rotation.y = faceTo(1.9, -0.6);
      cat.bodyPivot.rotation.x = 0.06;
      cat.update(gt * 0.7, { age, walk: w < 1 ? 0.45 : 0, pitch: 0.3, ears: 0.2, yaw: 0.05 * Math.sin(lt * 2) });
      cat.bodyPivot.position.y += 0.03 * Math.abs(Math.sin(gt * 3));
      shot(lerp3([0.0, 1.3, 8.6], [1.6, 1.3, 8.2], smooth(w)), [cat.root.position.x, 0.9, cat.root.position.z], { fov: 30, dof: [cat.root.position.x, 0.8, cat.root.position.z], ap: 0.003, hand: 0.5 });
      L(() => { const [x, y] = proj(cat.root, [0, 2.3, 0.3]); pill('白眉毛', x + 140, y - 10, 34, 'rgba(255,255,255,0.92)', INK, lt - 1.0); });
      break;
    }
    case 'done': {    // A 主人合上电脑, 伸懒腰拿起逗猫棒 → B 她的视角慢推到猫窝 → C 滑动变焦 (dolly zoom) 推她的脸, 逗猫棒掉下
      const closed = smooth((lt - 0.2) / 0.3);
      const A = lt < 1.6, Bv = lt >= 1.6 && lt < 2.9, C = lt >= 2.9;
      if (A) {
        sitGirl(lt, { joy: lt > 0.5, wave: lt > 0.6, headPitch: lerp(0.35, 0, closed) });
        laptopOnLap(1 - closed);
      } else {
        girl.root.visible = true; girl.root.position.set(0.6, 0, -0.2); girl.root.rotation.y = 1.9;
        girl.update(lt, { shock: C && lt < 3.6, sad: lt >= 3.6, cry: clamp((lt - 3.7) / 0.6), headYaw: 0, look: 0 });
        laptop.visible = true; laptop.position.set(SEAT[0], 1.07, SEAT[2] + 0.1); laptop.userData.lid.rotation.x = Math.PI / 2 - 0.02;
        if (C) {   // 逗猫棒从手里滑落 (慢)
          wand.visible = true; scene.add(wand); const f = clamp((lt - 3.1) / 1.1);
          wand.position.set(1.05, lerp(2.0, 0.08, f * f), 0.0); wand.rotation.set(0, 0, lerp(0.2, 1.45, f));
          wand.userData.str.rotation.set(0, 0, 0); wand.userData.fth.rotation.z = 0;
        } else { girl.arms[1].add(wand); wand.visible = true; wand.position.set(0, -0.9, 0); wand.rotation.set(0.55, 0, 0); girl.arms[1].rotation.x = -0.9; }
      }
      cat.root.position.set(2.5, 0.2, -0.6); cat.root.rotation.y = -0.9;
      const lift = smooth((lt - 1.9) / 0.9);
      cat.update(gt * 0.6, { age, lie: 1, eyes: lift > 0.1 ? 'normal' : 'closed', pitch: lerp(0.35, -0.15, lift), yaw: lerp(0, -0.45, lift), lookY: -0.2, look: -0.6, ears: 0.15 });
      cat.chains[0].segs.forEach((s_, j) => s_.rotation.z = (lt > 2.2 ? 0.25 * Math.max(0, Math.sin((lt - 2.2) * 5)) * (lt < 3.5 ? 1 : 0) : 0) * (j < 3 ? 1 : 0.4));   // 尾巴轻轻拍两下
      if (A) shot(lerp3([-0.2, 2.3, 2.9], [-0.4, 2.3, 2.5], smooth(lt / 1.6)), [-1.7, 2.0, -2.2], { fov: 40, hand: 0.6 });
      else if (Bv) shot(lerp3([-0.6, 3.0, 2.6], [0.0, 2.6, 2.0], smooth((lt - 1.6) / 1.3)), [2.5, 0.7, -0.6], { fov: 42, punch: false, hand: 0.4, dof: [2.5, 0.8, -0.6], ap: 0.003 });
      else {   // dolly zoom: 机位后退, 焦距拉长, 脸大小不变, 背景被压过来
        const k = smooth((lt - 2.9) / 1.3), fov = lerp(52, 22, k), dist = 1.7 * Math.tan(52 / 2 * Math.PI / 180) / Math.tan(fov / 2 * Math.PI / 180);
        const hp = [0.6 + 0.85, 2.55, -0.2 - 0.32];   // 头的位置 (她面向 +x 偏一点)
        shot([hp[0] + dist * 0.95, hp[1] + 0.05, hp[2] + dist * 0.3], hp, { fov, punch: false, hand: 0.2 });
        girl.root.rotation.y = 1.9;
      }
      L(() => { if (A) { const [x, y] = proj(girl.root, [0, 3.4, 0]); bubble('好啦～忙完啦！我们去玩吧！', 580, 720, 42, lt - 0.45, -1); } });
      L(() => { if (Bv) pill('它抬起头，尾巴拍了两下', 540, 1250, 40, 'rgba(66,38,63,0.82)', '#fff', lt - 2.0); });
      break;
    }
    case 'hold': {    // 跪在猫窝边, 手心贴着它; 慢慢绕到侧面, 再升起来 → 光越来越亮
      kneelGirl(3.75, -0.45, -Math.PI / 2, lt, { sad: true, cry: 1, pet: true, headPitch: 0.15, look: 0, sob: lt < 2.0 });
      cat.root.position.set(2.4, 0.2, -0.6); cat.root.rotation.y = 1.15;
      const blink = lt > 1.4 && lt < 2.4, sleepy = smooth((lt - 3.2) / 1.2);
      cat.update(gt * 0.5, { age, lie: 1, eyes: blink || sleepy > 0.5 ? 'closed' : 'normal', pitch: lerp(-0.05, 0.4, sleepy), yaw: lerp(0.0, -0.2, sleepy), tilt: 0.25 + 0.05 * Math.sin(gt), lookY: -0.7, look: 0, tear: 0, mouth: 'w' });
      motes.visible = true; motes.position.set(2.5, 0, -0.6);
      warmLight.position.set(2.5, 2.2, -1.4); warmLight.intensity = 2 + 5 * smooth(lt / dur);
      bloom.strength = lerp(0.25, 0.6, smooth(lt / dur));
      hearts.forEach((h, i) => { if (i > 6) return; h.visible = lt > 2.0; const u = ((lt - 2.0) * 0.3 + i / 7) % 1; h.position.set(2.5 + Math.sin(i * 2.1) * 0.9, 1.0 + u * 2.6, -0.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      { const a = lerp(-0.35, 0.2, smooth(lt / 3.6)), up = smooth((lt - 3.4) / 2.0);
        shot([3.1 + lerp(6.2, 6.6, up) * Math.sin(a), lerp(1.6, 6.8, up), -0.5 + lerp(6.2, 5.0, up) * Math.cos(a)], [3.1, lerp(1.1, 0.6, up), -0.5], { fov: 36, hand: 0.3, dof: up < 0.5 ? [2.5, 0.8, -0.4] : null, ap: 0.002, sunOff: [-2, 5, 5] }); }
      L(() => { if (blink) { const [x, y] = proj(cat.root, [0, 2.4, 0.4]); pill('慢眨眼 = “我信任你，我爱你”', 540, 520, 42, 'rgba(255,255,255,0.94)', PINK, lt - 1.4); } });
      L(() => { const a = clamp((lt - 3.6) / 0.6); if (a > 0) { ctx.globalAlpha = a; txt('呼噜……呼噜……', 540, 1240, 54, '#ffffff', '#b0567d', 10); ctx.globalAlpha = 1; } });
      break;
    }
    case 'wake': {    // 白光 → 主人在沙发上惊醒 (14:00) → 小小的糯米跳上电脑 "喵～"
      setClock(0, lt * 4);
      sitGirl(lt, { shock: lt < 1.6, joy: lt > 2.6, cry: lt < 2.4 ? 0.6 : 0, headPitch: lt < 1.6 ? -0.05 : 0.25, headYaw: lt < 1.6 ? 0.25 * Math.sin(lt * 4) : 0 });
      laptopOnLap(1);
      const hop = smooth((lt - 1.4) / 0.5);
      cat.root.position.set(lerp(0.3, SEAT[0] + 0.05, hop), lerp(0, 1.32, hop) + Math.sin(Math.PI * hop) * 0.6, lerp(0.4, SEAT[2] + 0.72, hop)); cat.root.rotation.y = hop < 1 ? faceTo(-2, -2.5) : 0.1;
      cat.update(gt, { age, eyes: lt > 2.6 ? 'happy' : 'normal', tilt: 0.25 * Math.sin(lt * 2.4), yaw: 0.2, mouth: lt > 1.9 && lt < 2.5 ? 'o' : 'w', lookY: -0.4 });
      if (lt < 1.4) shot(lerp3([-1.6, 2.6, 0.2], [-1.65, 2.6, -0.1], smooth(lt / 1.4)), [-1.75, 2.6, -2.2], { fov: 38, hand: 1.4, shake: lt < 0.4 ? 0.04 : 0 });
      else shot(lerp3([-0.6, 2.2, 2.0], [-0.8, 2.1, 1.4], smooth((lt - 1.4) / 3.2)), [-1.6, 1.8, -2.0], { fov: 40, punch: false, dof: [-1.7, 1.7, -1.6], ap: 0.002 });
      L(() => { if (lt < 1.4) pill('14:00', 540, 460, 70, '#fff', INK, lt - 0.3); });
      L(() => { if (lt > 1.9) { const [x, y] = proj(cat.root, [0, 2.0, 0]); bubble('喵～', x + 110, y - 40, 52, lt - 1.95, -1); } });
      break;
    }
    case 'choose': {  // 她把电脑合上推到一边, 跪在地毯上陪糯米玩; 科普小卡片一条条弹出
      kneelGirl(-0.4, -0.1, 0.5, lt, { joy: true, look: 0.5, headYaw: 0.2 });
      girl.arms[1].rotation.set(-1.15 + 0.35 * Math.sin(lt * 3.6), 0, -0.2);
      wand.visible = true; girl.arms[1].add(wand); wand.position.set(0, -0.9, 0); wand.rotation.set(0.55, 0, 0);
      wand.userData.str.rotation.x = -0.7 - 0.5 * Math.sin(lt * 3.6 - 0.8); wand.userData.fth.rotation.z = 0.4 * Math.sin(gt * 9);
      laptop.visible = true; laptop.position.set(-2.1, 1.07, -2.2); laptop.userData.lid.rotation.x = Math.PI / 2 - 0.02;
      const hopp = Math.abs(Math.sin(lt * 3.6));
      cat.root.position.set(0.9, hopp * 0.6, 1.0); cat.root.rotation.y = -0.9;
      cat.update(gt, { age, eyes: hopp > 0.6 ? 'happy' : 'normal', pitch: -0.4, lookY: -1, look: -0.5, ears: 0.2 });
      cat.legs.forEach(l => l.rotation.x = -1.0 * hopp);
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 2.0, 0.6 + u * 3.4, 0.4 + Math.cos(i) * 0.7); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      shot(lerp3([3.2, 2.2, 8.6], [2.4, 2.0, 7.2], smooth(lt / dur)), [0.2, 1.4, 0.3], { fov: 38, hand: 0.6, dof: [0.3, 1.2, 0.6], ap: 0.0015 });
      ['猫 1 岁 ≈ 人类 15 岁', '猫 2 岁 ≈ 人类 24 岁', '之后每过 1 年 ≈ 人类 4 岁', '室内猫寿命：约 12～18 年']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 104, 40, i === 3 ? RED : 'rgba(255,255,255,0.94)', i === 3 ? '#fff' : INK, lt - 0.3 - i * 0.55)));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      kneelGirl(-0.75, -0.2, 0.35, lt, { joy: true, look: 0.3, headYaw: 0.2 });
      girl.root.scale.setScalar(0.8);
      cat.root.position.set(0.75, 0, 0.3); cat.root.rotation.y = -0.4 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { age, hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.4, 0.3 + u * 4.0, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      { const e = smooth(lt / dur); shot([0, lerp(1.4, 2.0, e), 9.5], [0, lerp(1.2, 1.6, e), 0], { hand: 0.4 }); }
      break;
    }
  }
}

// 时间重映射: 扑羽毛最高点慢动作 ×0.4
const TIMEMAP = {
  play: l => l < 0.9 ? l : l < 1.9 ? 0.9 + (l - 0.9) * 0.4 : 1.3 + (l - 1.9),
};
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const at = TIMEMAP[name] ? TIMEMAP[name](lt) : lt, agt = STARTS[i] + at;
  scene.add(wand);
  setup(name, at, dur, agt, lt, sc);
  const C = CAM, tgt = new THREE.Vector3(...C.tgt);
  const so = C.sunOff || [5, 9, 6];
  sun.target.position.set(C.tgt[0], 0, C.tgt[2]); sun.position.set(C.tgt[0] + so[0], so[1], C.tgt[2] + so[2]);
  const push = C.punch ? 1 - 0.12 * (1 - back(lt / 0.45)) : 1;
  const pos = tgt.clone().add(new THREE.Vector3(...C.pos).sub(tgt).multiplyScalar(push));
  const hh = 0.06 * C.hand, sh = C.shake;
  pos.x += hh * Math.sin(lt * 0.9 + i) + 0.4 * hh * Math.sin(lt * 2.3 + i * 3) + sh * Math.sin(gt * 53);
  pos.y += 0.6 * hh * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = C.fov; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(tgt);
  camera.rotateZ(C.roll + 0.004 * C.hand * Math.sin(lt * 1.1 + i));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  bokeh.enabled = !!C.dof;
  if (C.dof) { bokeh.uniforms.focus.value = pos.distanceTo(new THREE.Vector3(...C.dof)); bokeh.uniforms.aperture.value = C.ap; bokeh.uniforms.maxblur.value = 0.012; }
  sparkRoom.material.uniforms.uTime.value = agt; petals.material.uniforms.uTime.value = agt; motes.material.uniforms.uTime.value = agt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 情绪暗角: 越老越重, 抱着的时候变成暖金色
  const vig = { jump: 0.25, sleep: 0.3, old: 0.4, done: 0.45, hold: 0.35 }[name] || 0;
  vignette(vig, name === 'hold' ? '90,40,30' : '40,20,50');
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -190, 860, 380, 36); ctx.fill();
    txt('假如你家猫', 0, -110, 70, INK); txt('每分钟长大一岁', 0, -10, 92, PINK); txt('会发生什么？', 0, 100, 70, INK); ctx.restore();
    if (lt > 0.8) txt('你的一个下午 · 它的一生', 540, 800, 54 * back((lt - 0.8) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('你有很多事要忙', 540, 420, 66, '#ffffff', '#c23f74', 12);
    txt('可它的一生，只有你', 540, 520, 76, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今天，先放下手机陪陪它吧 ♥', 540, 650, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.4);
    txt('你家猫几岁啦？评论区告诉我 ↓', 540, 760, 42, '#a2285e', '#ffffff', 9);
    ctx.globalAlpha = 1;
  }
  if (!['title', 'clock', 'end'].includes(name)) nameTag(lt + (i > 1 ? 1 : 0));
  drawHUD(sc, lt, gt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  // 转场: 普通段白闪; 抱着 → 惊醒 用长白光 (像梦醒)
  if (lt < 0.15 && i > 0 && name !== 'wake') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'hold' && lt > dur - 1.4) { ctx.fillStyle = `rgba(255,250,240,${smooth((lt - dur + 1.4) / 1.4)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'wake' && lt < 0.6) { ctx.fillStyle = `rgba(255,250,240,${1 - smooth(lt / 0.6)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
