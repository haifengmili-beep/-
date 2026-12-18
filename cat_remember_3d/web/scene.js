// 《猫真的比狗更难忘掉主人吗？》 3D 科普版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 版式参考 dog_walk_3d: 9:16 竖屏, 2 倍超采样, 不放弹幕、不放计数器 HUD.
// 角色: 主人造型 G (外翘短发 + 樱桃发箍 · 樱桃卫衣 + 阔腿裤), 小猫 G (同款发箍 + 樱桃领巾), 小狗 E (粉色棒球帽 + 爱心领巾).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor, makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 [时长, 名字, 字幕, 英文]
const SCENES = [
  [3.0, 'title', '', ''],
  [3.6, 'leave', '主人出门：狗狗全写在脸上\n猫咪装作无所谓', "You leave: your dog shows everything, your cat acts like it doesn't care."],
  [3.6, 'voice', '可实验发现：猫能从几个人的声音里\n认出主人在叫它', 'Yet in experiments, cats picked out their owner’s voice among several people.'],
  [3.4, 'name', '它还听得出自己的名字\n发音差不多的词也骗不了它', 'Cats also recognize their own name, even among similar-sounding words.'],
  [3.6, 'map', '看不见你的时候\n它也在脑子里记着你在哪', "Even when it can't see you, it keeps track of where you are."],
  [3.4, 'scent', '蹭你，是把它的气味留在你身上\n它靠气味认“自家人”', 'Rubbing on you leaves its scent. Scent is how it knows family.'],
  [3.6, 'attach', '你回来它会来打招呼，再放心去玩\n这叫“安全型依恋”', 'It greets you, then plays without worry. That is secure attachment.'],
  [3.4, 'compare', '想念的方式不一样\n狗狗大声说，猫咪小声说', 'They miss you differently: dogs say it loudly, cats say it quietly.'],
  [4.6, 'why', '没有研究证明猫比狗记得更久\n但它对你的记忆，比你想的深', 'No study shows cats remember longer than dogs, but they remember you more than you think.'],
  [4.8, 'back', '下次回家，喊一声它的名字\n它的耳朵会先转向你', 'Next time you come home, call its name. Its ears will turn to you first.'],
  [3.6, 'end', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8455f', ORANGE = '#f07a2e', GREEN = '#5fa35a';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const SS = 2;   // 超采样: 2160×3840 渲染再缩到 1080×1920, 边缘和贴图更清晰
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const grade = new ShaderPass({   // 暖色调 + 暗角
  uniforms: { tDiffuse: { value: null }, uWarm: { value: 0 }, uVig: { value: 0.2 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm, uVig; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      c *= mix(vec3(1.0), vec3(1.08, 0.97, 0.88), uWarm);
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 10, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#5fa8f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅: 门口 + 窗 + 地毯
const room = new THREE.Group(); scene.add(room);
let doorHinge, glassMat;
const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.7, 4.5, 1.6); room.add(sw); }
  // 大门 (可以开): 薄荷绿
  doorHinge = new THREE.Group(); doorHinge.position.set(0.8, 0, -3.3); room.add(doorHinge);
  const door = box(1.5, 2.9, 0.16, '#6cc9b0', 0.05); door.position.set(0.75, 1.45, 0); doorHinge.add(door);
  const dwin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: '#bfe3fb' })); dwin.position.set(0.75, 2.25, 0.09); doorHinge.add(dwin);
  const knob = mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#ffd24a', { metalness: 0.5, roughness: 0.3 })); knob.position.set(1.25, 1.35, 0.12); doorHinge.add(knob);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.9), new THREE.MeshBasicMaterial({ color: '#fff3c8' })); outside.position.set(1.55, 1.45, -3.36); room.add(outside);
  for (const [w, h, x, y] of [[1.8, 0.16, 1.55, 3.0], [0.16, 3.0, 0.7, 1.5], [0.16, 3.0, 2.4, 1.5]]) { const f = box(w, h, 0.22, '#ffffff', 0.03); f.position.set(x, y, -3.28); room.add(f); }
  const mat = mesh(new THREE.BoxGeometry(1.8, 0.03, 0.9), std('#f7c1d3'), false, true); mat.position.set(1.55, 0.015, -2.5); room.add(mat);
  // 窗 + 窗帘 (左边)
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), glassMat); glass.position.set(-1.6, 2.7, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.3, 0.14, -1.6, 3.55], [2.3, 0.14, -1.6, 1.85], [0.14, 1.8, -2.75, 2.7], [0.14, 1.8, -0.45, 2.7]]) { const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f); }
  for (const sx of [-1, 1]) { const c = box(0.5, 2.0, 0.08, '#ffd0a6', 0.04); c.position.set(-1.6 + sx * 1.3, 2.65, -3.25); room.add(c); curtains.push(c); }
  // 鞋柜 + 绿植 + 地毯 + 猫爬架
  const rack = box(1.1, 0.7, 0.6, '#f6c77a', 0.06); rack.position.set(3.0, 0.35, -2.9); room.add(rack);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.0, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.12 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#c9b3f0'), false, true); rug.position.set(-0.3, 0.015, 0.4); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.035, 48), std('#f7d6e4'), false, true); rug2.position.set(-0.3, 0.02, 0.4); room.add(rug2);
  for (const x of [-2.3, -1.5]) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 16), std('#b98252')); p.position.set(x, 0.9, -2.5); room.add(p); }
  for (const y of [0.09, 1.85]) { const pl = box(1.3, 0.16, 0.9, '#c9b3f0', 0.05); pl.position.set(-1.9, y, -2.5); room.add(pl); }
  const frame = box(0.9, 0.7, 0.06, '#ffffff', 0.03); frame.position.set(3.0, 2.2, -3.35); room.add(frame);
}
const ball = mesh(new THREE.SphereGeometry(0.18, 32, 20), std('#ffd34d', { roughness: 0.5 })); room.add(ball);
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const girl = makeGirl('G'); scene.add(girl.root);
const cat = makeCatFor('G'); scene.add(cat.root);
const dog = makeDogFor('E'); scene.add(dog.root);
const CS = 0.62, DS = 0.78;   // 猫 / 狗 相对主人的大小
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(55, [14, 9, 10], '#ff9fc2', 1.1 * SS, 11, -0.35); scene.add(petals);

// 猫的常用姿势
const TAIL_UP = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: 0.05, amp: 0.08, hz: 1.0, curl: 0.16 };   // 竖尾巴打招呼
const TAIL_DOWN = { mode: 'fan', n: 1, a0: 0, a1: 0, lean: -1.35, amp: 0.05, hz: 0.8, curl: -0.05 };
function placeCat(x, z, ry, s = CS) { cat.root.visible = true; cat.root.position.set(x, 0, z); cat.root.rotation.set(0, ry, 0); cat.root.scale.setScalar(s); }
function placeDog(x, z, ry, s = DS) { dog.root.visible = true; dog.root.position.set(x, 0, z); dog.root.rotation.set(0, ry, 0); dog.root.scale.setScalar(s); }
function placeGirl(x, z, ry) { girl.root.visible = true; girl.root.position.set(x, 0, z); girl.root.rotation.set(0, ry, 0); }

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK, tail = 0) {   // 说话气泡; tail: 尾巴水平偏移
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  const tx = x + tail * k;
  ctx.beginPath(); ctx.moveTo(tx - 14 * k, y + h / 2 - 2); ctx.lineTo(tx + 4 * k, y + h / 2 + 26 * k); ctx.lineTo(tx + 18 * k, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function soundRings(x, y, age, col = '#ffffff', dir = 1) {   // 声波 (dir: 1 向右, -1 向左)
  if (age < 0) return;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = ((age * 1.5) + k / 3) % 1, r = 30 + u * 150;
    ctx.strokeStyle = col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 10 * (1 - u) + 3;
    const a0 = dir > 0 ? -Math.PI * 0.3 : Math.PI * 0.7;
    ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + Math.PI * 0.6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function speaker(x, y, label, col, age, dir = 1) {   // 小音箱 + 名牌
  if (age < 0) return;
  const a = back(age / 0.35); ctx.save(); ctx.translate(x, y); ctx.scale(a * dir, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-60, -80, 120, 160, 24); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 20, 38, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 20, 14, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -46, 14, 0, 7); ctx.fill();
  ctx.restore();
  pill(label, x, y + 120, 34, col, '#fff', age - 0.1);
}
function scentSwirls(x, y, gt, alpha = 1) {   // 气味: 粉色小卷卷
  ctx.strokeStyle = '#ff7fae'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const u = ((gt * 0.6 + i * 0.21) % 1), px = x + (i - 2) * 70 + 20 * Math.sin(gt * 2 + i), py = y - u * 260;
    ctx.globalAlpha = alpha * Math.sin(Math.PI * u);
    ctx.beginPath(); for (let j = 0; j <= 20; j++) { const a = j * 0.5, r = 4 + j * 1.3; ctx.lineTo(px + Math.cos(a + gt * 3) * r, py - j * 2 + Math.sin(a + gt * 3) * r * 0.6); } ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawCaption(sc, lt) {
  const [, , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 82, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 82 - 20, ew, '#fff', INK, 6);
}
function source(s, age) { if (age >= 0) { ctx.globalAlpha = clamp(age / 0.3); txt(s, 1040, 1840, 26, '#ffffff', INK, 6, 'right'); ctx.globalAlpha = 1; } }

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; ball.visible = true;
  cat.root.visible = dog.root.visible = girl.root.visible = false; hearts.forEach(h => h.visible = false);
  G.uWarm.value = 0; G.uVig.value = 0.2;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); glassMat.color.set('#ffffff');
  setSky('#f2a7c3', '#f2a7c3'); camera.fov = 30;
  doorHinge.rotation.y = 0;
  ball.position.set(1.4, 0.18, 1.3); ball.rotation.set(0, 0, 0);
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i * 2); c.scale.x = 1 + 0.05 * Math.sin(gt * 1.7 + i); });
  let camPos = [0, 2.2, 9], camTgt = [0, 1.5, 0], dist = 1.4;
  switch (name) {
    case 'title': {
      placeGirl(0, -0.4, 0); girl.update(gt, { wave: true, nod: true });
      placeCat(-1.05, 0.7, 0.45); cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), tails: TAIL_UP });
      placeDog(1.05, 0.7, -0.45); dog.update(gt, { hop: 1, wag: 1.6, eyes: 'happy', headYaw: -0.2 + 0.3 * Math.sin(lt * 2) });
      camPos = [0, 2.4, 9.4]; camTgt = [0, 2.05, 0];
      break;
    }
    case 'leave': {   // 主人在门口挥手出门: 狗扒门哼哼, 猫背对着舔爪
      const open = smooth((lt - 0.9) / 0.6) * (1 - smooth((lt - 2.9) / 0.5));
      doorHinge.rotation.y = -1.25 * open;
      const gx = lerp(1.2, 1.55, smooth((lt - 1.2) / 1.2)), gz = lerp(-1.6, -3.0, smooth((lt - 1.3) / 1.4));
      if (lt < 2.8) { placeGirl(gx, gz, lt < 1.2 ? 0.2 : Math.PI * 0.95); girl.update(gt, { wave: lt < 1.4, walk: lt > 1.2, headYaw: lt < 1.2 ? 0 : 0.4 }); }
      const dj = lt > 1.2;
      placeDog(lerp(0.4, 1.2, smooth((lt - 1.1) / 0.8)), lerp(0.2, -1.6, smooth((lt - 1.1) / 0.8)), dj ? Math.PI * 0.9 : -0.3);
      dog.update(gt, dj ? { hop: lt > 2.9 ? 0.2 : 0.7, wag: 0.4, eyes: 'worried', pitch: -0.2, headYaw: 0 } : { wag: 1.4, eyes: 'happy' });
      placeCat(-1.1, 0.8, 0.5 - 0.6 * smooth((lt - 1.0) / 0.5));
      cat.update(gt, { eyes: 'half', yaw: -0.4, pitch: 0.25 + 0.1 * Math.sin(lt * 5), tilt: 0.25, tails: { ...TAIL_DOWN, lean: -1.1, amp: 0.25, hz: 1.8 } });
      camPos = [0, 2.3, 9.2]; camTgt = [0.15, 1.45, -0.6];
      L(() => { if (lt < 2.6) { const [x, y] = proj(girl.root, [0, 3.9, 0]); bubble('我出门啦～', x, y, 42, lt - 0.2); } });
      L(() => { const [x, y] = proj(dog.root, [0, 2.4, 0]); pop('别走呜呜…', Math.min(x + 40, 820), y - 40, 62, SKY, lt - 1.6); });
      L(() => { const [x, y] = proj(cat.root, [0, 3.2, 0]); bubble('哦。', x, y, 46, lt - 2.0, '#ffffff', INK, -10); });
      L(() => pill('不表现 ≠ 不记得', 540, 1410, 46, PINK, '#fff', lt - 2.5));
      break;
    }
    case 'voice': {   // 两个音箱: 陌生人叫 → 没反应; 主人叫 → 耳朵、头一下转过来
      const own = lt > 1.75;
      const turn = smooth((lt - 1.95) / 0.35);
      placeCat(0.55, 0.6, -0.35, 0.68);
      cat.update(gt, { lie: true, eyes: own && lt > 2.0 ? 'normal' : 'half', yaw: lerp(0.15, 0.75, turn), pitch: lerp(0.15, -0.1, turn), ears: lerp(0.15, -0.25, turn), look: -turn, tails: { ...TAIL_DOWN, amp: own ? 0.3 : 0.05, hz: 1.6 } });
      camPos = [0.4, 2.1, 7.4]; camTgt = [0.35, 1.15, 0.2];
      L(() => { speaker(160, 560, '陌生人', '#8d7fa6', lt - 0.1); if (lt > 0.3 && lt < 1.6) { soundRings(230, 540, lt - 0.3, '#ffffff'); bubble('咪咪～', 330, 380, 40, lt - 0.35, '#ffffff', INK, -40); } });
      L(() => { speaker(160, 980, '主人', RED, lt - 1.6); if (lt > 1.8) { soundRings(230, 960, lt - 1.8, '#ffe14a'); bubble('年糕～', 330, 800, 44, lt - 1.85, '#ffffff', RED, -40); } });
      L(() => { if (lt > 0.8 && lt < 1.7) pop('……', 820, 640, 70, '#9b8fb0', lt - 0.8); });
      L(() => { if (lt > 2.1) { const [x, y] = proj(cat.root, [0, 2.7, 0.3]); pop('！', x + 20, y - 40, 120, RED, lt - 2.1); } });
      L(() => pill('耳朵、脑袋先转过来', 540, 1410, 42, PINK, '#fff', lt - 2.4));
      L(() => source('参考：Saito & Shinozuka, 2013, Animal Cognition', lt - 0.5));
      break;
    }
    case 'name': {    // 一串相似的词飘过, 只有"年糕"让它抬头
      const hit = lt > 2.05, k = smooth((lt - 2.1) / 0.3);
      placeCat(0, 0.5, 0, 0.7);
      cat.update(gt, { eyes: hit ? 'normal' : 'half', yaw: 0.1 * Math.sin(lt), pitch: lerp(0.18, -0.12, k), tilt: lerp(0.0, 0.22, k), ears: lerp(0.1, -0.3, k), lookY: -k, tails: hit ? TAIL_UP : TAIL_DOWN, hop: hit ? 0.3 * (1 - smooth((lt - 2.6) / 0.4)) : 0 });
      camPos = [0, 2.0, 6.4]; camTgt = [0, 1.25, 0.4];
      const words = [['猫粮', 170, 430, 0.15], ['毛毛', 880, 520, 0.6], ['年年', 200, 820, 1.05], ['乖乖', 870, 900, 1.5]];
      words.forEach(([w, x, y, t0]) => L(() => { if (lt > t0) { ctx.globalAlpha = hit ? 0.35 : 1; bubble(w, x, y + 8 * Math.sin(gt * 2 + x), 44, lt - t0, '#ffffff', '#8d7fa6'); ctx.globalAlpha = 1; } }));
      L(() => bubble('年糕！', 540, 330, 66, lt - 2.0, RED, '#ffffff'));
      L(() => { if (hit) { const [x, y] = proj(cat.root, [0.6, 2.6, 0]); pop('叫我？', Math.min(x + 120, 900), y + 60, 56, PINK, lt - 2.35); } });
      L(() => source('参考：Saito et al., 2019, Scientific Reports', lt - 0.5));
      break;
    }
    case 'map': {     // 主人的声音先在左边, 突然又从右边传来: 猫吃惊
      const tp = lt > 1.75;
      const look = tp ? lerp(-0.9, 0.9, smooth((lt - 1.85) / 0.25)) : lerp(0, -0.9, smooth((lt - 0.4) / 0.4));
      placeCat(0, 0.5, 0, 0.7);
      cat.update(gt, { eyes: tp && lt > 2.0 ? 'dot' : 'normal', yaw: look, look: look * 1.1, ears: tp && lt > 2.0 ? 0.35 : -0.1, mouth: tp && lt > 2.0 ? 'o' : 'w', tails: { ...TAIL_DOWN, lean: -0.6, amp: tp ? 0.35 : 0.1, hz: 2 } });
      camPos = [0, 2.0, 6.4]; camTgt = [0, 1.25, 0.4];
      L(() => { speaker(130, 700, '主人的声音', RED, lt - 0.2); if (lt > 0.3 && lt < 1.7) soundRings(200, 680, lt - 0.3, '#ffe14a'); });
      L(() => { if (tp) { speaker(950, 700, '主人的声音', RED, lt - 1.75, -1); soundRings(880, 680, lt - 1.8, '#ffe14a', -1); } });
      L(() => { if (lt > 0.5 && lt < 1.75) { const [x, y] = proj(cat.root, [-0.4, 2.8, 0]); bubble('她在那边', x - 40, y - 20, 42, lt - 0.6); } });
      L(() => { if (tp) { const [x, y] = proj(cat.root, [0, 2.8, 0]); pop('？！瞬移了？', x, y - 40, 72, LAV, lt - 2.0); } });
      L(() => pill('它会在脑中“标记”你的位置', 540, 1410, 42, PINK, '#fff', lt - 2.4));
      L(() => source('参考：Takagi et al., 2021, PLOS ONE', lt - 0.5));
      break;
    }
    case 'scent': {   // 猫在主人腿边来回蹭
      placeGirl(0.35, -0.4, -0.25); girl.update(gt, { headYaw: -0.3, look: -0.6, armLZ: -0.15, armRZ: 0.35, armRX: -0.5 });
      const u = Math.sin(lt * 2.2);
      placeCat(lerp(-0.2, 0.8, 0.5 + 0.5 * u), 0.45, Math.cos(lt * 2.2) > 0 ? Math.PI / 2 : -Math.PI / 2, 0.66);
      cat.update(gt, { walk: 0.6, eyes: 'happy', tilt: (Math.cos(lt * 2.2) > 0 ? -1 : 1) * 0.35, yaw: (Math.cos(lt * 2.2) > 0 ? -1 : 1) * 0.5, tails: TAIL_UP });
      camPos = [0.2, 2.1, 8.0]; camTgt = [0.25, 1.4, 0];
      L(() => { const [x, y] = proj(cat.root, [0, 1.6, 0]); scentSwirls(x, y, gt, smooth(lt / 0.5)); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); bubble('蹭蹭～盖章', x, y - 60, 42, lt - 0.4); });
      L(() => pill('脸颊、下巴有气味腺', 540, 1410, 44, PINK, '#fff', lt - 1.6));
      break;
    }
    case 'attach': {  // 主人进门, 猫竖尾巴迎上去, 蹭一下, 再去玩球
      const open = smooth(lt / 0.4) * (1 - smooth((lt - 2.0) / 0.5));
      doorHinge.rotation.y = -1.25 * open;
      const gIn = smooth((lt - 0.1) / 1.2);
      placeGirl(lerp(1.55, 1.0, gIn), lerp(-2.9, -0.9, gIn), lerp(0.1, -0.35, gIn)); girl.update(gt, { walk: gIn < 1, headYaw: -0.2, wave: lt > 1.3 && lt < 2.3 });
      let cx, cz, ry, cw = 0;
      if (lt < 1.4) { const k = smooth((lt - 0.2) / 1.1); cx = lerp(-1.0, 0.45, k); cz = lerp(0.8, -0.3, k); ry = 2.2; cw = k < 1 ? 1 : 0; }
      else if (lt < 2.2) { cx = 0.45 + 0.08 * Math.sin(lt * 6); cz = -0.3; ry = 2.0; }
      else { const k = smooth((lt - 2.2) / 0.9); cx = lerp(0.45, 1.1, k); cz = lerp(-0.3, 1.1, k); ry = lerp(2.0, 0.6, smooth((lt - 2.2) / 0.3)); cw = k < 1 ? 1 : 0; }
      placeCat(cx, cz, ry, 0.62);
      cat.update(gt, { walk: cw, eyes: lt > 1.4 && lt < 2.2 ? 'happy' : 'normal', tails: TAIL_UP, tilt: lt > 1.4 && lt < 2.2 ? 0.3 : 0, yaw: lt > 2.2 ? -0.2 : 0.1 });
      if (lt > 2.9) { const k = lt - 2.9; ball.position.set(1.4 + 0.5 * k, 0.18 + 0.15 * Math.abs(Math.sin(k * 8)), 1.3 + 0.3 * k); ball.rotation.z = -k * 6; }
      camPos = [0.2, 2.2, 8.8]; camTgt = [0.5, 1.45, -0.2];
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); if (lt > 1.2 && lt < 2.3) bubble('回来啦～', x, y - 40, 42, lt - 1.2); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); if (lt > 2.4) pop('去玩咯！', x, y - 40, 56, GREEN, lt - 2.4); });
      L(() => pill('约64%的小猫对主人是“安全型依恋”', 540, 230, 40, PINK, '#fff', lt - 0.6));
      L(() => pill('比例和人类婴儿差不多', 540, 330, 40, LAV, '#fff', lt - 1.3));
      L(() => source('参考：Vitale et al., 2019, Current Biology', lt - 0.5));
      break;
    }
    case 'compare': { // 狗扑上去狂摇尾巴; 猫坐着竖尾巴慢眨眼
      placeGirl(0, -1.2, 0); girl.update(gt, { headYaw: 0.3 * Math.sin(lt * 1.5), reach: lt > 0.6, nod: true });
      placeDog(0.95, 0.55, -0.4); dog.update(gt, { hop: 1.2, wag: 2.4, eyes: 'happy', tongue: true, headYaw: -0.3, pitch: -0.2 });
      placeCat(-1.0, 0.55, 0.45);
      const blink = (lt % 1.6) > 1.0 && (lt % 1.6) < 1.5;
      cat.update(gt, { eyes: blink ? 'happy' : 'normal', yaw: 0.25, pitch: -0.15, tails: TAIL_UP });
      camPos = [0, 2.2, 9.2]; camTgt = [0, 1.6, -0.2];
      L(() => { const [x, y] = proj(dog.root, [0, 2.4, 0]); pop('想你想你想你！', clamp(x, 330, 760), y - 70, 54, SKY, lt - 0.3); });
      L(() => { const [x, y] = proj(cat.root, [0, 3.0, 0]); bubble('（慢眨眼）', x, y - 40, 38, lt - 1.0, '#ffffff', PINK); });
      L(() => pill('狗：扑上来、狂摇尾巴', 300, 1190, 34, SKY, '#fff', lt - 1.4));
      L(() => pill('猫：竖尾巴、慢眨眼、蹭你', 760, 1290, 34, PINK, '#fff', lt - 1.8));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      placeCat(0, 0, 0.5 * Math.sin(lt * 0.7), 0.9);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), tails: TAIL_UP });
      [['声音：听得出是你', SKY], ['名字：知道在叫它', LAV], ['位置：看不见也惦记', ORANGE], ['气味：认你是自家人', RED]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 290 + i * 112, 44, '#ffffff', c, lt - 0.3 - i * 0.6)));
      camPos = [0, 2.6, 9.6]; camTgt = [0, 1.75, 0];
      break;
    }
    case 'back': {    // 傍晚回家: 喊名字 → 猫耳朵一转, 跑到门口, 蹭蹭; 狗也跟着跳
      G.uWarm.value = 0.6; hemi.color.set('#ffe0cc'); sun.color.set('#ffc890'); glassMat.color.set('#ffc6a0');
      doorHinge.rotation.y = -1.25 * smooth(lt / 0.4);
      placeGirl(1.35, -2.1, -0.25); girl.update(gt, { headYaw: -0.2, reach: lt > 2.4, wave: lt < 1.0 });
      const run = smooth((lt - 0.9) / 1.3);
      placeCat(lerp(-1.2, 0.75, run), lerp(1.0, -1.0, run), lt < 0.9 ? 0.4 : 2.3, 0.62);
      cat.update(gt, { run: run > 0 && run < 1 ? 1 : 0, eyes: lt > 2.2 ? 'happy' : 'normal', yaw: lt < 0.9 ? lerp(0, 0.8, smooth((lt - 0.4) / 0.3)) : 0.2, ears: lt > 0.4 && lt < 0.9 ? -0.3 : 0, tails: TAIL_UP, tilt: lt > 2.2 ? 0.3 * Math.sin(lt * 3) : 0 });
      placeDog(lerp(-1.9, -1.0, smooth((lt - 1.4) / 1.0)), lerp(1.2, -0.4, smooth((lt - 1.4) / 1.0)), 2.2); dog.update(gt, { hop: lt > 1.4 ? 0.8 : 0, wag: 2, eyes: 'happy', walk: lt > 1.4 && lt < 2.4 });
      hearts.forEach((h, i) => { if (lt < 2.2) return; h.visible = true; const u = ((lt - 2.2) * 0.45 + i / 14) % 1; h.position.set(0.9 + Math.sin(i * 2.1) * 1.3 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.2, -1.2 + Math.cos(i) * 0.6); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.1, 2.3, 9.4]; camTgt = [0.3, 1.5, -0.6];
      L(() => { const [x, y] = proj(girl.root, [0, 3.9, 0]); bubble('年糕～我回来啦', x, y, 42, lt - 0.1); });
      L(() => { if (lt > 0.45 && lt < 1.6) { const [x, y] = proj(cat.root, [0, 2.8, 0]); pop('耳朵转！', x + 60, y - 30, 56, ORANGE, lt - 0.45); } });
      L(() => { if (lt > 2.4) { const [x, y] = proj(cat.root, [0, 2.4, 0]); bubble('喵～', x - 50, y - 30, 44, lt - 2.4, '#ffffff', PINK); } });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      placeCat(-0.7, 0.2, 0.35 + 0.2 * Math.sin(lt * 1.2), 0.75);
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), tails: TAIL_UP });
      placeDog(0.8, 0.2, -0.35, 0.85); dog.update(gt, { hop: 0.5, wag: 1.5, eyes: 'happy', headYaw: -0.3 * Math.sin(lt * 2) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.5 + u * 3.5, 0.3 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 9.5]; camTgt = [0, 1.55, 0]; dist = 1.15;
      break;
    }
  }
  if (name === 'why') dist = 1.15;
  camera.updateProjectionMatrix();
  return { camPos, camTgt, dist };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, dist } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const d = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(d.multiplyScalar(push * dist));
  pos.x += 0.15 * Math.sin(lt * 0.9 + i); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 300); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -170, 860, 340, 40); ctx.fill();
    txt('猫其实比狗', 0, -70, 84, INK); txt('更难忘掉主人？', 0, 50, 92, RED);
    ctx.restore();
    pop('科学实验怎么说', 540, 540, 60, PINK, lt - 0.7);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不说，', 540, 430, 80, '#ffffff', '#c23f74', 12);
    txt('但它都记得', 540, 550, 80, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你家猫会出门迎接你吗？', 540, 1720, 56, INK, '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 1810, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.97);
};
window.READY = true;
