// 《假如你能看到，主人为你放弃了什么？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 导演结构: 每个“放弃”段 = 全景交代 → 插入镜头(手机/特写) → 她的反应 → 小本本记一笔 (重复母题, 结尾由猫发现).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, CAT } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, HUD数字, HUD两行, HUD标签, 字幕, 英文]
const SCENES = [
  [3.2, 'title', 0, null, '', '', ''],
  [4.8, 'milktea', 1, ['放弃：奶茶', '她说：买！'], '+1 没告诉你', '第1样：奶茶\n128块的冻干，是她8杯奶茶', 'No.1 Milk tea: ¥128 of freeze-dried treats = 8 cups of her milk tea.'],
  [4.6, 'sleep', 2, ['放弃：懒觉', '她说：好好好'], '+1 没告诉你', '第2样：懒觉\n每天5点半被你踩醒，整整3年', 'No.2 Sleeping in: woken by your paws at 5:30 every day, for 3 years.'],
  [4.6, 'trip', 3, ['放弃：三亚', '她说：不去了'], '+1 没告诉你', '第3样：三亚\n国庆的机票退了，没人陪你', 'No.3 Sanya: she cancelled the holiday flight. No one could stay with you.'],
  [4.6, 'sofa', 4, ['放弃：新沙发', '她说：还能坐'], '+1 没告诉你', '第4样：新沙发\n被你抓破的沙发，她又坐了5年', 'No.4 A new sofa: she sat on the one you shredded for 5 more years.'],
  [4.0, 'never', 4, ['抱怨：0 次', '朋友圈：全是你'], '从没说过', '她从来没抱怨过\n朋友圈里，全都是你', 'She never complained. Her feed is all about you.'],
  [5.2, 'why', 0, null, '', '养猫的账，大多藏在看不见的地方\n还有她的时间、睡眠和远方', 'Most of what a cat costs is hidden — plus her time, her sleep, her trips.'],
  [5.2, 'found', 4, ['你发现了', '她的小本本'], '原来如此', '很多年后，你在沙发底下\n翻出了她的小本本', 'Years later, you found her little notebook under the sofa.'],
  [5.0, 'gift', 4, ['你的回礼：', '最爱的小鱼'], '回礼 +1', '那天，你把最爱的小鱼\n叼到了她手里', 'That day, you carried your favourite toy fish into her hands.'],
  [4.6, 'end', 0, null, '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '我妈也这样', '看哭了', '主人辛苦了', '猫：我都知道', '这就是爱吧', '泪目', '朋友圈全是猫+1',
  '退票那段扎心了', '今晚回家抱猫', '呜呜呜', '奶茶我也戒了', '谁在切洋葱', '猫比我懂事', '5点半实锤', '沙发：我太难了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2394f';
const ENTRIES = [['奶茶', '—— 戒了'], ['懒觉', '—— 3年没睡'], ['三亚', '—— 不去了'], ['新沙发', '—— 不换了']];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#9fb4ff', 0, 14); moon.position.set(1.4, 3.2, -2.4); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 (中国小家: 福字、挂历、马卡龙窗景)
const plank = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
});
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
const room = new THREE.Group(); scene.add(room);
let glassMat;
{
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 福字 (倒贴的菱形红纸) + 挂历
  const fu = canvasTex(256, 256, (g) => {
    g.fillStyle = '#e0303f'; g.translate(128, 128); g.rotate(Math.PI / 4); g.fillRect(-84, -84, 168, 168); g.rotate(-Math.PI / 4);
    g.strokeStyle = '#f6c453'; g.lineWidth = 5; g.rotate(Math.PI / 4); g.strokeRect(-74, -74, 148, 148); g.rotate(-Math.PI / 4);
    g.rotate(Math.PI); g.fillStyle = '#f6c453'; g.font = `120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 0, 6);
  });
  const fuM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: fu, transparent: true })); fuM.position.set(-1.2, 3.4, -3.37); room.add(fuM);
  const cal = canvasTex(200, 260, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 260); g.fillStyle = '#e0303f'; g.fillRect(0, 0, 200, 64);
    g.fillStyle = '#fff'; g.font = `36px ${FONT}`; g.textAlign = 'center'; g.fillText('十月', 100, 46);
    g.fillStyle = '#e0303f'; g.font = `120px ${FONT}`; g.fillText('1', 100, 200); g.fillStyle = '#888'; g.font = `26px ${FONT}`; g.fillText('国庆节', 100, 246);
  });
  const calM = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.72), new THREE.MeshStandardMaterial({ map: cal })); calM.rotation.y = -Math.PI / 2; calM.position.set(3.78, 2.8, -1.0); room.add(calM);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.4, 0.015, 0.6); room.add(rug);
}
// 沙发: 被抓破 (布条 + 补丁)
const sofa = new THREE.Group(); room.add(sofa);
const strips = [];
{
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); sofa.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); sofa.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); sofa.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); sofa.add(c); }
  const pc = ['#f6cf78', '#89cfa6', '#9cbcf0', '#bba3ea', '#f39cb4'];
  [[-2.2, 1.35, -2.79], [-0.9, 1.5, -2.79], [-0.2, 1.2, -2.79], [-1.6, 0.4, -1.89], [-0.4, 0.5, -1.89], [-2.75, 0.8, -1.89], [0.35, 0.9, -1.89]].forEach(([x, y, z], i) => {
    const p = box(0.32, 0.28, 0.03, pc[i % 5], 0.02); p.position.set(x, y, z); p.rotation.z = (i % 3 - 1) * 0.25; sofa.add(p);
  });
  for (let i = 0; i < 7; i++) {   // 扶手上被抓出的布条
    const g = new THREE.Group(); g.position.set(0.2 + i * 0.05, 1.02 - (i % 2) * 0.05, -1.88 + 0.02 * (i % 3)); sofa.add(g);
    const s_ = box(0.05, 0.32 + (i % 3) * 0.12, 0.02, i % 2 ? '#f4a3a8' : '#fbd0c8', 0.01); s_.position.y = -0.16 - (i % 3) * 0.06; g.add(s_);
    strips.push(g);
  }
}
// 床 + 床头柜 + 闹钟 (仅“懒觉”段)
const bed = new THREE.Group(); room.add(bed);
const clockTex = canvasTex(256, 128, () => {});
function drawClock(s) { const g = clockTex.userData.g; g.fillStyle = '#26202e'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#7dffb0'; g.font = `84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 68); clockTex.needsUpdate = true; }
drawClock('05:30');
const fishBlanket = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#a9cdf3'; g.fillRect(0, 0, w, h); const r = rng(4);
  for (let i = 0; i < 9; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); g.fillStyle = i % 2 ? '#ffffff' : '#f5a3c0';
    g.beginPath(); g.ellipse(0, 0, 16, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(13, 0); g.lineTo(26, -9); g.lineTo(26, 9); g.fill(); g.restore(); }
});
{
  const frame = box(4.0, 0.45, 1.9, '#c48a5e', 0.08); frame.position.set(-0.35, 0.3, -1.4); bed.add(frame);
  const head = box(0.2, 1.4, 1.9, '#c48a5e', 0.08); head.position.set(-2.4, 0.9, -1.4); bed.add(head);
  const mat = box(3.8, 0.3, 1.8, '#fff3f6', 0.1); mat.position.set(-0.35, 0.65, -1.4); bed.add(mat);
  const pil = box(0.8, 0.22, 1.2, '#ffffff', 0.1); pil.position.set(-1.85, 0.9, -1.45); bed.add(pil);
  const bl = mesh(rbox(2.7, 0.75, 1.75, 0.18), std('#ffffff', { map: fishBlanket })); bl.position.set(0.35, 1.15, -1.4); bed.add(bl);
  const ns = box(0.8, 0.8, 0.8, '#b99ae6', 0.06); ns.position.set(-3.0, 0.4, -2.4); bed.add(ns);
  const ck = box(0.6, 0.36, 0.25, '#f39cb4', 0.06); ck.position.set(-3.0, 0.98, -2.2); bed.add(ck);
  const ckS = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: clockTex })); ckS.position.set(-3.0, 0.98, -2.07); bed.add(ckS);
}
// 行李箱 (猫睡在里面)
const suitcase = new THREE.Group(); room.add(suitcase);
{
  const shell = std('#f07f7f');
  const b = box(2.0, 0.12, 1.4, shell, 0.05); b.position.y = 0.06; suitcase.add(b);
  for (const [w, d, x, z] of [[2.0, 0.08, 0, 0.66], [2.0, 0.08, 0, -0.66], [0.08, 1.4, 0.96, 0], [0.08, 1.4, -0.96, 0]]) { const s_ = box(w, 0.5, d, shell, 0.03); s_.position.set(x, 0.25, z); suitcase.add(s_); }
  const lin = box(1.84, 0.04, 1.24, '#fde3ec', 0.02); lin.position.y = 0.13; suitcase.add(lin);
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.7); lid.rotation.x = -1.75; suitcase.add(lid);
  const lb = box(2.0, 0.12, 1.4, shell, 0.05); lb.position.set(0, 0, 0.7); lid.add(lb);
  const ll = box(1.84, 0.04, 1.24, '#fde3ec', 0.02); ll.position.set(0, 0.07, 0.7); lid.add(ll);
  for (const [c, x, z] of [['#ffe07a', 0.55, 0.3], ['#9fd8c3', 0.6, -0.25]]) { const cl = box(0.6, 0.12, 0.45, c, 0.04); cl.position.set(x, 0.22, z); suitcase.add(cl); }
  const hat = mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.06, 24), std('#f6d38b')); hat.position.set(-0.4, 0.2, 0.9); hat.rotation.x = 0.2; suitcase.add(hat);
}
// 猫抓板
const scratcher = new THREE.Group(); room.add(scratcher);
{
  const cb = canvasTex(256, 128, (g) => { g.fillStyle = '#d8a866'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#b88445'; for (let x = 0; x < 256; x += 10) g.fillRect(x, 0, 4, 128); });
  const b = mesh(rbox(1.3, 0.16, 0.55, 0.04), std('#ffffff', { map: cb })); b.position.y = 0.08; scratcher.add(b);
}
// 小鱼玩具 (伏笔: 第一段叼在嘴里, 结尾送给她)
function makeFishToy() {
  const g = new THREE.Group();
  const b = box(0.36, 0.2, 0.12, '#62a8f0', 0.06); g.add(b);
  const t = mesh(new THREE.ConeGeometry(0.12, 0.18, 4), std('#f5a3c0')); t.rotation.z = Math.PI / 2; t.position.x = -0.24; g.add(t);
  const e = box(0.05, 0.05, 0.14, '#1b1218', 0.01); e.position.set(0.1, 0.04, 0); g.add(e);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
const fishWorld = makeFishToy(); scene.add(fishWorld);
// 被收起来的小本本 (道具)
const smallBook = box(0.6, 0.07, 0.8, '#f08fb0', 0.03); scene.add(smallBook);

// ------------------------------------------------------------------ 小本本特写台 (远离房间的独立布景)
const DESK = new THREE.Vector3(40, 0, 0);
const desk = new THREE.Group(); desk.position.copy(DESK); scene.add(desk);
const pageL = canvasTex(512, 700, () => {}), pageR = canvasTex(512, 700, () => {});
const pen = new THREE.Group(), hand = new THREE.Group(), paw = new THREE.Group();
{
  const top = mesh(new THREE.PlaneGeometry(8, 8), std('#ffffff', { map: plank }), false, true); top.rotation.x = -Math.PI / 2; desk.add(top);
  const cover = box(2.3, 0.04, 1.52, '#f08fb0', 0.02); cover.position.y = 0.02; desk.add(cover);
  for (const [tex, x, rz] of [[pageL, -0.55, -0.035], [pageR, 0.55, 0.035]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.44), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    p.rotation.set(-Math.PI / 2, rz, 0); p.position.set(x, 0.07, 0); p.receiveShadow = true; desk.add(p);
  }
  const body = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12), std('#5b7fe0')); body.position.y = 0.5; pen.add(body);
  const tip = mesh(new THREE.ConeGeometry(0.035, 0.09, 12), std('#2b2b3a')); tip.rotation.x = Math.PI; tip.position.y = 0.04; pen.add(tip);
  const cap = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 12), std('#ff7aa6')); cap.position.y = 0.9; pen.add(cap);
  pen.rotation.set(0.35, 0, -0.45); desk.add(pen);
  const hb = box(0.34, 0.16, 0.42, '#f7d3bd', 0.08); hand.add(hb); const sl = box(0.4, 0.22, 0.4, '#3fb0a0', 0.1); sl.position.set(0.25, 0.06, 0.32); hand.add(sl); desk.add(hand);
  const pb = box(0.34, 0.26, 0.5, CAT.paw, 0.1); paw.add(pb);
  for (let i = -1; i <= 1; i++) { const b_ = box(0.08, 0.04, 0.08, '#f094b4', 0.02); b_.position.set(i * 0.09, -0.12, 0.18); paw.add(b_); }
  desk.add(paw);
  const lamp = new THREE.PointLight('#ffd9a8', 6, 8); lamp.position.set(1.2, 2.6, -1.0); desk.add(lamp);
  desk.traverse(o => { if (o.isMesh && o !== top) o.castShadow = true; });
}
// 写字: entries 已写完的条数 n; cur 正在写的条目 + prog; final 最后一行 alpha. 返回笔尖在画布上的位置.
function drawPages(n, cur = -1, prog = 0, final = 0) {
  let g = pageL.userData.g;
  g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 512, 700);
  g.strokeStyle = 'rgba(120,160,220,0.35)'; g.lineWidth = 2; for (let y = 150; y < 700; y += 64) { g.beginPath(); g.moveTo(30, y); g.lineTo(490, y); g.stroke(); }
  g.fillStyle = '#e8588a'; g.font = `66px ${FONT}`; g.textAlign = 'center'; g.fillText('小本本', 256, 110);
  g.strokeStyle = '#f094b4'; g.lineWidth = 9; g.lineJoin = 'round';     // 猫涂鸦
  g.strokeRect(166, 290, 180, 150); g.beginPath(); g.moveTo(176, 290); g.lineTo(196, 230); g.lineTo(226, 290); g.moveTo(286, 290); g.lineTo(316, 230); g.lineTo(336, 290); g.stroke();
  g.fillStyle = '#42263f'; g.fillRect(206, 335, 26, 30); g.fillRect(280, 335, 26, 30);
  g.fillStyle = '#f094b4'; g.fillRect(244, 380, 24, 14);
  g.fillStyle = '#7a6a80'; g.font = `34px ${FONT}`; g.fillText('2021 · 团子来了', 256, 530);
  pageL.needsUpdate = true;
  g = pageR.userData.g;
  g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 512, 700);
  g.strokeStyle = 'rgba(120,160,220,0.35)'; g.lineWidth = 2; for (let y = 150; y < 700; y += 64) { g.beginPath(); g.moveTo(30, y); g.lineTo(490, y); g.stroke(); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let tipPos = [256, 300];
  const hw = (s, x, y, size, col, nShow, seed) => {   // 手写感: 每个字轻微旋转/上下抖
    const r = rng(seed); g.font = `${size}px ${FONT}`; g.fillStyle = col;
    for (let k = 0; k < Math.min(nShow, s.length); k++) {
      const c = s[k], w = g.measureText(c).width;
      g.save(); g.translate(x + w / 2, y + (r() - 0.5) * 6); g.rotate((r() - 0.5) * 0.14); g.fillText(c, -w / 2, 0); g.restore();
      x += w + 1;
    }
    return x;
  };
  ENTRIES.forEach(([item, note], i) => {
    if (i > n - 1 && i !== cur) return;
    const y = 128 + i * 128, p = i === cur ? prog : 1;
    const s = item + ' ' + note, nShow = Math.floor(clamp(p / 0.75) * s.length + 0.0001);
    g.font = `52px ${FONT}`; const iw = g.measureText(item).width;
    const x1 = hw(s, 40, y, 52, '#34458a', nShow, 7 + i);
    tipPos = [x1, y - 10];
    const sp = clamp((p - 0.78) / 0.2);   // 划掉
    if (sp > 0) { g.strokeStyle = RED; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(34, y - 18); g.lineTo(34 + (iw + 14) * sp, y - 22); g.stroke(); tipPos = [34 + (iw + 14) * sp, y - 22]; }
  });
  if (final > 0) { g.globalAlpha = final; hw('都给你了。不亏 ♥', 40, 128 + 4 * 128 + 10, 50, PINK, 99, 99); g.globalAlpha = 1; }
  pageR.needsUpdate = true;
  return tipPos;
}
const pageToDesk = ([cx, cy]) => new THREE.Vector3(0.01 + cx / 512 * 1.08, 0.08, -0.72 + cy / 700 * 1.44);

// ------------------------------------------------------------------ 高潮段: 环绕的四样东西
const orbit = new THREE.Group(); scene.add(orbit);
const orbitItems = [];
{
  const cup = new THREE.Group();
  cup.add(Object.assign(mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.7, 20), std('#e7c08f')), {}));
  const lidM = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), std('#ffffff')); lidM.position.y = 0.37; cup.add(lidM);
  const straw = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), std('#ff7aa6')); straw.position.set(0.08, 0.6, 0); straw.rotation.z = -0.2; cup.add(straw);
  for (let i = 0; i < 6; i++) { const b_ = mesh(new THREE.SphereGeometry(0.05, 8, 6), std('#4a2c22')); b_.position.set(Math.cos(i) * 0.14, -0.27, Math.sin(i) * 0.14); cup.add(b_); }
  const ck = new THREE.Group(); { const b_ = box(0.7, 0.45, 0.3, '#f39cb4', 0.08); ck.add(b_); const s_ = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.29), new THREE.MeshBasicMaterial({ map: clockTex })); s_.position.z = 0.16; ck.add(s_); }
  const sc = new THREE.Group(); { const b_ = box(0.6, 0.8, 0.3, '#f07f7f', 0.08); sc.add(b_); const h_ = box(0.3, 0.06, 0.08, '#6b4134', 0.02); h_.position.y = 0.45; sc.add(h_); }
  const sf = new THREE.Group(); { const m_ = std('#e8676f'); const a_ = box(0.9, 0.25, 0.4, m_, 0.06); sf.add(a_); const b_ = box(0.9, 0.35, 0.12, m_, 0.05); b_.position.set(0, 0.25, -0.15); sf.add(b_); for (const x of [-0.45, 0.45]) { const c_ = box(0.12, 0.38, 0.4, m_, 0.05); c_.position.set(x, 0.08, 0); sf.add(c_); } }
  for (const it of [cup, ck, sc, sf]) { orbit.add(it); orbitItems.push(it); }
  orbit.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const cat = makeCat(); scene.add(cat.root);
const fishMouth = makeFishToy(); fishMouth.position.set(0, 0.12, 0.66); fishMouth.rotation.y = 0.15; cat.headPivot.add(fishMouth);
const person = makePerson(); scene.add(person.root);
const phone = box(0.24, 0.42, 0.05, '#2a2232', 0.03); phone.position.set(0, -0.95, 0.08); person.arms[1].add(phone);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 3), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, age, size = 50, tailX = 0) {   // 对白气泡, 尾巴指向说话人
  if (age < 0) return;
  const k = back(age / 0.3); y += 5 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.3, h = size * 1.8;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.4); ctx.moveTo(tailX - 22, h / 2 - 2); ctx.lineTo(tailX + 10, h / 2 + 46); ctx.lineTo(tailX + 26, h / 2 - 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.4); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(tailX - 18, h / 2 - 8, 40, 10);
  ctx.beginPath(); ctx.moveTo(tailX - 22, h / 2 - 1); ctx.lineTo(tailX + 10, h / 2 + 46); ctx.lineTo(tailX + 26, h / 2 - 1); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(tailX - 18, h / 2 - 9, 42, 12);
  txt(s, 0, 2, size, INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function teaCup(x, y, s, crossed, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#e7c08f'; ctx.beginPath(); ctx.moveTo(-30, -36); ctx.lineTo(30, -36); ctx.lineTo(22, 40); ctx.lineTo(-22, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a2c22'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-14 + i * 7, 30 - (i % 2) * 6, 5, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-34, -44, 68, 10);
  ctx.strokeStyle = '#ff7aa6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(6, -44); ctx.lineTo(16, -72); ctx.stroke();
  if (crossed > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-38, -50); ctx.lineTo(-38 + 76 * clamp(crossed * 2), -50 + 100 * clamp(crossed * 2)); ctx.stroke();
    if (crossed > 0.5) { ctx.beginPath(); ctx.moveTo(38, -50); ctx.lineTo(38 - 76 * clamp(crossed * 2 - 1), -50 + 100 * clamp(crossed * 2 - 1)); ctx.stroke(); } }
  ctx.restore();
}
// 手机插入镜头 (全屏 2D): kind = 'shop' | 'ticket'
function phoneInsert(kind, age) {
  ctx.fillStyle = `rgba(52,26,48,${0.55 * smooth(age / 0.25)})`; ctx.fillRect(0, 0, W, H);
  const k = back(age / 0.4), cx = 540 + 8 * Math.sin(age * 1.7), cy = 880 + (1 - k) * 900 + 6 * Math.sin(age * 2.3);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.02 * Math.sin(age * 1.3));
  ctx.fillStyle = '#231b2a'; ctx.beginPath(); ctx.roundRect(-330, -560, 660, 1120, 80); ctx.fill();
  ctx.fillStyle = '#fff7f3'; ctx.beginPath(); ctx.roundRect(-300, -530, 600, 1060, 60); ctx.fill();
  ctx.fillStyle = '#231b2a'; ctx.beginPath(); ctx.roundRect(-70, -515, 140, 30, 15); ctx.fill();
  if (kind === 'shop') {
    ctx.fillStyle = '#ff7a45'; ctx.fillRect(-300, -470, 600, 90); txt('宠物好物', 0, -425, 42, '#fff');
    ctx.fillStyle = '#ffe1ea'; ctx.beginPath(); ctx.roundRect(-240, -350, 480, 400, 30); ctx.fill();
    ctx.fillStyle = '#f5a3c0'; ctx.beginPath(); ctx.roundRect(-120, -320, 240, 330, 24); ctx.fill();   // 冻干袋
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-90, -220, 180, 120, 16); ctx.fill();
    txt('冻干', 0, -160, 58, '#e8588a'); txt('FREEZE DRIED', 0, -40, 22, '#fff');
    txt('全价冻干 · 猫咪零食', 0, 120, 44, INK); txt('¥128', 0, 220, 96, RED);
    const press = age > 0.7 && age < 0.95;
    ctx.fillStyle = press ? '#d9462a' : '#ff5a36'; ctx.beginPath(); ctx.roundRect(-220, 320, 440, 110, 55); ctx.fill(); txt('立即购买', 0, 376, 50, '#fff');
    if (age > 0.6) { const a = clamp((age - 0.6) / 0.3); ctx.strokeStyle = `rgba(255,255,255,${1 - a})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(60, 376, 30 + 80 * a, 0, 7); ctx.stroke(); }
  } else {
    ctx.fillStyle = '#3d8bd6'; ctx.fillRect(-300, -470, 600, 90); txt('我的行程', 0, -425, 42, '#fff');
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#e3d6e8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-250, -340, 500, 520, 30); ctx.fill(); ctx.stroke();
    txt('国庆 · 10月1日', 0, -270, 40, '#7a6a80');
    txt('上海', -150, -160, 64, INK); txt('三亚', 150, -160, 64, INK); txt('✈', 0, -160, 56, SKY);
    txt('往返  2人', 0, -60, 36, '#7a6a80'); txt('¥1680', 0, 60, 90, '#ff7a45');
    ctx.fillStyle = '#e9e1ee'; ctx.beginPath(); ctx.roundRect(-220, 300, 440, 110, 55); ctx.fill(); txt('申请退票', 0, 356, 50, INK);
    if (age > 0.55) { const a = clamp((age - 0.55) / 0.3); ctx.strokeStyle = `rgba(66,38,63,${1 - a})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(40, 356, 30 + 80 * a, 0, 7); ctx.stroke(); }
    if (age > 0.75) {   // 盖章
      const s = 1 + 1.5 * (1 - back((age - 0.75) / 0.25));
      ctx.save(); ctx.translate(90, -60); ctx.rotate(-0.35); ctx.scale(s, s);
      ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(-170, -70, 340, 140, 20); ctx.stroke();
      txt('已退票', 0, 4, 84, RED); ctx.restore();
    }
  }
  ctx.restore();
}

function drawHUD(sc, lt, hidden) {
  const [, name, n, lines, tag] = sc;
  if (!lines || hidden) return;
  const x = 34, y = 520;
  txt('她偷偷放弃的', x, y, 44, '#fff', INK, 8, 'left');
  txt('WHAT SHE GAVE UP', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 110 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(n), x, y + 116, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(n)).width;
  txt('样', x + w + 12, y + 134, 48, '#fff', INK, 8, 'left');
  lines.forEach((l, i) => txt(l, x, y + 196 + i * 44, 34, '#fff', INK, 7, 'left'));
  const warm = name === 'found' || name === 'gift';
  ctx.font = `30px ${FONT}`; const pw = ctx.measureText(tag).width + 48;
  ctx.fillStyle = warm ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 290, pw, 50, 25); ctx.fill();
  txt(tag, x + pw / 2, y + 316, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.15; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.25) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.never] - 0.3, end = STARTS[IDX.why] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.4), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 120 + Math.floor(r() * 9) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 镜头系统
// 每段是一串镜头 [起, 止, {p, p2, t, t2, fov, fov2, hand}], 镜头内用缓动推/移/摇, 镜头之间硬切.
function pickShot(lt, shots) {
  let k = 0; while (k < shots.length - 1 && lt >= shots[k + 1][0]) k++;
  const [a, b, o] = shots[k]; const u = smooth(clamp((lt - a) / (b - a)));
  const L3 = (x, y) => y ? x.map((v, j) => lerp(v, y[j], u)) : x;
  return { k, age: lt - a, u, p: L3(o.p, o.p2), t: L3(o.t, o.t2), fov: o.fov2 ? lerp(o.fov, o.fov2, u) : (o.fov || 40), hand: o.hand ?? 1, insert: o.insert };
}
const D = (x, y, z) => [DESK.x + x, DESK.y + y, DESK.z + z];
const NOTE_SHOT = (a, b) => [a, b, { p: D(0.6, 3.4, 1.7), p2: D(0.58, 3.0, 1.45), t: D(0.5, 0, 0.0), t2: D(0.5, 0, -0.02), fov: 34, hand: 0.15, insert: 'note' }];
function noteWrite(i, age) {   // 插入镜头: 她在小本本上写下第 i 条并划掉
  const prog = clamp((age - 0.1) / 0.75);
  const tip = pageToDesk(drawPages(i, i, prog));
  pen.visible = hand.visible = true; paw.visible = false;
  pen.position.copy(tip).add(new THREE.Vector3(0, 0.02 * Math.abs(Math.sin(age * 30)), 0));
  hand.position.copy(tip).add(new THREE.Vector3(0.42, 0.62, 0.26)); hand.rotation.set(0.3, 0.4, -0.5); hand.scale.setScalar(0.7);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; sofa.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  bed.visible = suitcase.visible = scratcher.visible = fishWorld.visible = smallBook.visible = orbit.visible = false;
  fishMouth.visible = false; pen.visible = hand.visible = paw.visible = false;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); cat.bodyPivot.rotation.x = 0;
  person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0'); sun.position.set(4, 9, 6);
  moon.intensity = 0; glassMat.color.set('#ffffff'); bloom.strength = 0.18;
  setSky('#79b6f0', '#cfe6fb');
  strips.forEach((s, i) => { s.rotation.x = 0.1 * Math.sin(gt * 3 + i); s.rotation.z = 0.08 * Math.sin(gt * 2.3 + i * 1.7); });
  drawPages(4, -1, 0, name === 'found' ? 1 : 0);
  let S;
  switch (name) {
    case 'title': {
      cat.root.position.set(0.85, 0, 0.7); cat.root.rotation.y = -0.4;
      fishMouth.visible = true;
      cat.update(gt, { hop: 0.8, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      person.root.position.set(-0.9, 0, 0.1); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      S = pickShot(lt, [[0, 3.2, { p: [0, 2.6, 13], p2: [0, 2.4, 11.5], t: [0, 1.7, 0], fov: 30 }]]);
      break;
    }
    case 'milktea': {
      person.root.position.set(0.9, 0, -0.3); person.root.rotation.y = -0.45;
      cat.root.position.set(-0.75, 0, 0.7); cat.root.rotation.y = 0.55;
      fishMouth.visible = true;
      S = pickShot(lt, [
        [0, 1.5, { p: [-0.6, 0.8, 7.2], p2: [-0.4, 0.9, 6.0], t: [0.1, 1.6, -0.1], fov: 44 }],                 // 全景 低机位: 猫仰头看她
        [1.5, 2.9, { p: [0.6, 3.0, 2.6], t: [0.9, 2.6, -0.3], fov: 36, insert: 'phone' }],                    // 插入: 手机
        [2.9, 3.8, { p: [-0.4, 2.75, 2.6], p2: [-0.25, 2.75, 2.2], t: [0.75, 2.6, -0.3], fov: 38 }],           // 近景: 她低头笑
        NOTE_SHOT(3.8, 4.8),
      ]);
      const phoneUp = S.k < 2;
      person.update(lt, { armR: phoneUp ? [-1.1, 0.05] : null, headPitch: phoneUp ? 0.35 : 0.25, headYaw: phoneUp ? 0 : -0.35,
        talk: S.k === 2 && S.age > 0.15 && S.age < 0.75, look: S.k === 2 ? -0.8 : 0 });
      phone.visible = phoneUp;
      cat.update(gt, { dropY: drop(lt), pitch: -0.35, yaw: 0.1, eyes: S.k === 2 ? 'happy' : 'normal', hop: S.k === 2 ? 0.5 : 0, look: 0.6, lookY: -1 });
      if (S.k === 0) { L(() => { const [x, y] = proj(cat.root, [0, 2.7, 0.3]); pop('想要…', x, y, 56, PINK, S.age - 0.5); }); }
      if (S.insert === 'phone') L(() => {
        phoneInsert('shop', S.age);
        if (S.age > 0.75) {   // 心算: ¥128 ≈ 8 杯奶茶
          const a = S.age - 0.75;
          ctx.save(); ctx.globalAlpha = smooth(a / 0.15);
          ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(120, 1020, 840, 330, 40); ctx.fill();
          txt('¥128 ≈ 8 杯奶茶', 540, 1080, 52, INK);
          for (let j = 0; j < 8; j++) teaCup(195 + j * 98, 1240, 0.95 * back(clamp((a - j * 0.03) / 0.2)), clamp((a - 0.25 - j * 0.03) / 0.2));
          ctx.restore();
        }
      });
      if (S.k === 2) L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('买！给你买好的', clamp(x - 60, 260, 820), y - 120, S.age - 0.1, 54, 40); });
      if (S.insert === 'note') noteWrite(0, S.age);
      break;
    }
    case 'sleep': {
      room.visible = true; bed.visible = true; sofa.visible = false;
      const dawn = smooth(clamp((lt - 2.7) / 0.9));
      hemi.color.set(new THREE.Color('#7e8fd8').lerp(new THREE.Color('#ffd6c4'), dawn)); hemi.intensity = lerp(0.85, 1.4, dawn);
      hemi.groundColor.set('#5a4a7a');
      sun.intensity = lerp(0.25, 1.8, dawn); sun.color.set(new THREE.Color('#9fb4ff').lerp(new THREE.Color('#ffc59a'), dawn)); sun.position.set(6, 5, 2);
      moon.intensity = 4 * (1 - dawn); glassMat.color.set(new THREE.Color('#2a3a78').lerp(new THREE.Color('#ffd0b8'), dawn));
      setSky('#1d2550', '#3a3f80');
      person.root.position.set(1.25, 1.38, -1.4); person.root.rotation.set(0, 0, Math.PI / 2);
      const awake = S => S.k >= 2;
      S = pickShot(lt, [
        [0, 1.5, { p: [-0.2, 3.2, 5.6], p2: [-0.4, 2.8, 4.6], t: [-0.8, 1.3, -1.4], fov: 42, hand: 0.6 }],     // 全景 俯拍: 夜里的卧室
        [1.5, 2.7, { p: [-0.9, 2.2, 3.0], p2: [-0.95, 2.1, 2.5], t: [-1.0, 1.65, -1.3], fov: 40, hand: 0.5 }], // 双人特写: 猫脸贴着她的脸
        [2.7, 3.6, { p: [-1.45, 1.75, 1.6], p2: [-1.45, 1.7, 1.2], t: [-1.5, 1.4, -1.4], fov: 34, hand: 0.4 }],   // 她睁眼
        NOTE_SHOT(3.6, 4.6),
      ]);
      person.update(lt, { keepPos: true, closed: !awake(S), sad: S.k === 1, talk: S.k === 2 && S.age > 0.25 && S.age < 0.8, headYaw: 0, look: -0.5 });
      phone.visible = false;
      cat.root.position.set(S.k === 0 ? 0.3 : -0.2, 1.52, S.k === 0 ? -1.1 : -1.5); cat.root.rotation.y = -0.9; cat.root.scale.setScalar(S.k === 0 ? 0.6 : 0.5);
      cat.update(gt, { dropY: drop(lt), walk: S.k === 1 ? 1.2 : 0, mouth: S.k === 1 && (lt % 0.5) < 0.25 ? 'o' : 'w', pitch: 0.15, yaw: 0.2 });
      if (S.k === 0) L(() => pill('⏰ 05:30', 780, 420, 52, SKY, '#fff', S.age - 0.3));
      if (S.k === 0) L(() => { const [x, y] = proj(person.root, [0, 2.8, 0.3]); pop('Zzz', x, y - 30, 60, LAV, S.age - 0.2); });
      if (S.k === 1) { L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0.4]); pop('喵！', x + 60, y - 30, 80, PINK, S.age - 0.1); pop('踩踩', x - 220, y + 260, 56, '#ff9a3c', S.age - 0.45); }); }
      if (S.k === 2) L(() => bubble('好好好…起来给你开罐头', 540, 330, S.age - 0.15, 46, -60));
      if (S.insert === 'note') noteWrite(1, S.age);
      break;
    }
    case 'trip': {
      suitcase.visible = true; suitcase.position.set(0.3, 0, 0.6); suitcase.rotation.y = 0;
      person.root.position.set(1.6, 0, -0.6); person.root.rotation.y = -0.6;
      S = pickShot(lt, [
        [0, 1.4, { p: [-1.4, 4.6, 5.4], p2: [-1.0, 4.0, 4.4], t: [0.4, 0.6, 0.4], fov: 44 }],                 // 俯拍: 猫睡在行李箱里
        [1.4, 2.6, { p: [1.6, 3.0, 2.0], t: [1.6, 2.5, -0.6], fov: 36, insert: 'ticket' }],                  // 插入: 退票
        [2.6, 3.6, { p: [3.6, 2.3, 5.4], p2: [3.3, 2.2, 4.8], t: [0.8, 1.2, 0.0], fov: 44 }],              // 低机位 越过行李箱看她
        NOTE_SHOT(3.6, 4.6),
      ]);
      person.update(lt, {
        armL: S.k === 0 ? [-0.9, -0.1] : S.k === 2 ? [-1.0, 0.1] : null, armR: S.k === 1 ? [-1.1, 0.05] : null,
        headPitch: S.k === 2 ? 0.45 : 0.3, headYaw: 0.1, talk: S.k === 2 && S.age > 0.2 && S.age < 0.75, look: -0.4,
      });
      phone.visible = S.k === 1;
      cat.root.position.set(0.25, 0.05, 0.6); cat.root.rotation.y = 0.3 + 0.05 * Math.sin(lt); cat.root.scale.setScalar(0.62);
      cat.update(gt, { eyes: 'happy', ears: 0.2, pitch: 0.2, tilt: 0.35 + 0.05 * Math.sin(lt * 2), mouth: 'w' });
      cat.bodyPivot.position.y = -0.18;
      if (S.k === 0) L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('Zzz', x + 80, y - 40, 64, LAV, S.age - 0.3); pill('团子：这箱子是我的', 540, 1250, 42, PINK, '#fff', S.age - 0.6); });
      if (S.insert === 'ticket') L(() => phoneInsert('ticket', S.age));
      if (S.k === 2) L(() => { const [x, y] = proj(person.root, [0, 3.6, 0]); bubble('算了，不去了', clamp(x, 300, 800), y - 110, S.age - 0.1, 54, -30); });
      if (S.insert === 'note') noteWrite(2, S.age);
      break;
    }
    case 'sofa': {
      scratcher.visible = true; scratcher.position.set(1.6, 0, 0.9); scratcher.rotation.y = -0.3;
      S = pickShot(lt, [
        [0, 1.3, { p: [3.0, 1.7, 1.2], p2: [2.7, 1.6, 0.8], t: [0.4, 0.8, -1.2], fov: 42, hand: 1.4 }],      // 近景: 爪子挠扶手
        [1.3, 2.6, { p: [2.4, 2.4, 5.6], p2: [0.6, 2.2, 5.4], t: [-1.0, 1.4, -2.2], fov: 42 }],               // 横移全景: 补丁沙发, 她坐着
        [2.6, 3.6, { p: [2.2, 1.5, 4.8], p2: [2.0, 1.4, 4.2], t: [1.3, 0.6, 0.4], fov: 42 }],                // 低角度: 新猫抓板
        NOTE_SHOT(3.6, 4.6),
      ]);
      if (S.k === 0) {
        cat.root.position.set(0.45, 0, -0.8); cat.root.rotation.y = Math.PI; cat.root.scale.setScalar(0.8);
        cat.update(gt, { walk: 3, ears: 0.3, pitch: -0.2 });
        cat.legs.forEach((l, i) => { l.rotation.x = -1.3 + 0.5 * Math.sin(gt * 22 + i * Math.PI); });
        cat.bodyPivot.rotation.x = -0.35;
        L(() => { pop('嚓嚓嚓', 620, 760, 84, '#ff7a45', S.age - 0.15); });
      } else if (S.k === 1) {
        person.root.position.set(-1.6, 0.2, -2.6); person.update(lt, { sit: true, keepPos: true, armR: [-0.5, 0.5], headYaw: 0.3, headTilt: -0.1 });
        cat.root.position.set(-0.4, 1.05, -2.35); cat.root.rotation.y = -0.4; cat.root.scale.setScalar(0.65);
        cat.update(gt, { eyes: 'happy', yaw: -0.3 });
        L(() => pill('补丁 × 7', 300, 1200, 44, PINK, '#fff', S.age - 0.3));
        L(() => pill('又坐了 5 年', 760, 1200, 44, LAV, '#fff', S.age - 0.7));
      } else if (S.k === 2) {
        cat.root.position.set(0.8, 0, -0.7); cat.root.rotation.y = 0.5; cat.root.scale.setScalar(0.8);
        cat.update(gt, { hop: 0.6, yaw: 0.4, look: -1 });
        L(() => pill('你的猫抓板：一年换 3 块', 540, 1250, 44, MINT, '#fff', S.age - 0.15));
      }
      if (S.insert === 'note') noteWrite(3, S.age);
      break;
    }
    case 'never': {   // 高潮: 一镜到底 360° 环绕, 四样东西绕着她转, 逐个打叉
      room.visible = false; stage.visible = true; stage.material.color.set('#f6b2c9'); setSky('#c47ad9', '#ffc2a8');
      hemi.color.set('#ffe3ee'); sun.position.set(-4, 8, 6);
      person.root.position.set(-0.35, 0, 0); person.root.rotation.y = 0.15; person.update(lt, { armR: [-0.6, 0.7], headYaw: 0.25, headTilt: -0.12 });
      phone.visible = false;
      cat.root.position.set(0.75, 0, 0.75); cat.root.rotation.y = -0.2; cat.root.scale.setScalar(0.8);
      cat.update(gt, { dropY: drop(lt), eyes: 'happy', yaw: -0.4, pitch: -0.2, tilt: 0.2 });
      orbit.visible = true; orbit.position.set(0, 0, 0);
      orbitItems.forEach((it, j) => {
        const a = lt * 1.1 + j * Math.PI / 2, sc = back(clamp((lt - 0.2 - j * 0.15) / 0.4));
        it.position.set(Math.cos(a) * 2.5, 2.3 + 0.25 * Math.sin(lt * 2 + j), Math.sin(a) * 2.5); it.rotation.y = lt * 1.5 + j; it.scale.setScalar(sc * (j === 3 ? 1.2 : 1));
      });
      const ang = 0.4 + lt * 0.75 + 0.5 * smooth(lt / dur);
      S = { k: 0, age: lt, p: [Math.sin(ang) * 8.6, 3.0 + 0.4 * Math.sin(lt), Math.cos(ang) * 8.6], t: [0, 1.9, 0], fov: lerp(38, 33, lt / dur), hand: 1.5 };
      orbitItems.forEach((it, j) => L(() => {
        const [x, y] = proj(it); const a = lt - 0.7 - j * 0.45; if (a < 0) return;
        const s = 60 * back(a / 0.25); ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke();
      }));
      L(() => pop('抱怨：0 次', 540, 1260, 78, PINK, lt - 2.4));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.4 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      S = { k: 0, age: lt, p: [0, 1.6, 10.4 - 0.8 * smooth(lt / dur)], t: [0, 0.6, 0], fov: 32, hand: 0.6 };
      L(() => {
        const a = lt - 0.3; if (a < 0) return;
        ctx.save(); ctx.globalAlpha = smooth(a / 0.3);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(110, 200, 860, 560, 44); ctx.fill(); ctx.restore();
        txt('一只猫一年花多少？', 540, 270, 50, INK);
        const v = Math.round(1870 * smooth(clamp((lt - 0.6) / 1.0)));
        const ns = 140 * (0.85 + 0.15 * back(clamp((lt - 0.6) / 0.5)));
        txt('约 ' + v.toLocaleString('en-US'), 500, 410, ns, PINK, '#ffffff', 8); txt('元', 850, 440, 54, PINK);
        txt('2023年中国宠物行业白皮书：单只猫年均消费', 540, 520, 30, '#7a6a80');
        pill('× 室内猫常活 15 年左右 ≈ 2.8 万元（粗算）', 540, 620, 36, LAV, '#fff', lt - 1.9);
        txt('这还没算：她的时间、睡眠、说走就走的远方', 540, 712, 32, INK);
      });
      ['猫粮猫砂：天天在用', '疫苗驱虫：每年都要', '看病体检：说来就来'].forEach((s, i) => L(() => pill(s, 540, 860 + i * 96, 40, '#ffffff', INK, lt - 2.6 - i * 0.4)));
      break;
    }
    case 'found': {   // 很多年以后: 黄昏暖光, 安静, 少晃
      hemi.color.set('#ffd9b8'); hemi.intensity = 1.2; sun.color.set('#ffb070'); sun.intensity = 2.6; sun.position.set(3, 3.5, -1);
      glassMat.color.set('#ffc890'); setSky('#f2a46a', '#ffd9a8'); bloom.strength = 0.32;
      S = pickShot(lt, [
        [0, 1.1, { p: [0.6, 2.2, 6.0], p2: [0.5, 2.1, 5.6], t: [-0.9, 1.0, -2.2], fov: 40, hand: 0.3 }],       // 空镜: 黄昏的老沙发
        [1.1, 2.4, { p: [-3.3, 2.6, 1.0], p2: [-3.2, 2.4, 0.7], t: [-1.4, 0.3, -1.3], fov: 44, hand: 0.4 }],     // 低机位: 猫从沙发底叼出本子
        [2.4, 4.0, { p: D(0.55, 3.8, 1.9), p2: D(0.55, 3.3, 1.6), t: D(0.5, 0, 0.05), fov: 34, hand: 0.15, insert: 'note' }], // 俯拍: 本子
        [4.0, 5.2, { p: [-0.3, 1.9, 4.9], p2: [-0.3, 1.85, 4.2], t: [-0.5, 1.25, 0.0], fov: 30, hand: 0.2 }],    // 猫脸特写, 慢推
      ]);
      if (S.k === 1) {
        cat.root.position.set(-1.0, 0, -0.5); cat.root.rotation.y = Math.PI * 1.08; cat.root.scale.setScalar(0.8);
        cat.update(gt, { pitch: 0.4, walk: 0.6 });
        smallBook.visible = true; smallBook.position.set(-1.7, 0.04, lerp(-2.3, -1.4, smooth(S.age / 1.0))); smallBook.rotation.y = 0.2;
      } else if (S.k === 2) {
        drawPages(4, -1, 0, smooth(clamp((S.age - 0.5) / 0.6)));
        paw.visible = true; paw.position.set(0.95, 0.2 + 0.05 * Math.sin(S.age * 4), lerp(1.4, 0.75, smooth(S.age / 0.8))); paw.rotation.set(0, -0.3, 0);
        L(() => pop('原来…', 540, 420, 76, PINK, S.age - 1.1));
      } else if (S.k === 3) {
        cat.root.position.set(-0.5, 0, -0.2); cat.root.rotation.y = 0.15; cat.root.scale.setScalar(0.85);
        cat.update(gt, { ears: 0.55, pitch: 0.12, look: 0, lookY: 0.5 });
        smallBook.visible = true; smallBook.position.set(-0.4, 0.04, 0.9); smallBook.rotation.y = 0.1;
        L(() => pop('……', 760, 520, 80, LAV, S.age - 0.3));
      } else {
        smallBook.visible = true; smallBook.position.set(-0.6, 0.04, -2.3);
      }
      break;
    }
    case 'gift': {
      hemi.color.set('#ffe0c8'); hemi.intensity = 1.35; sun.color.set('#ffc08a'); sun.intensity = 2.4; sun.position.set(3, 4.5, 2);
      glassMat.color.set('#ffd2a0'); setSky('#f2a46a', '#ffd9a8'); bloom.strength = 0.28;
      person.root.position.set(-1.5, 0.2, -2.6);
      S = pickShot(lt, [
        [0, 1.7, { p: [3.4, 0.7, 2.6], p2: [1.4, 0.75, 2.4], t: [1.6, 0.6, 0.6], t2: [-0.2, 0.7, 0.0], fov: 42, hand: 0.8 }],  // 跟拍: 猫叼着小鱼走
        [1.7, 3.1, { p: [1.3, 2.6, 3.8], p2: [1.1, 2.5, 3.3], t: [-1.3, 1.6, -2.3], fov: 40, hand: 0.4 }],                    // 过肩: 从猫身后看她
        [3.1, 5.0, { p: [-0.6, 1.9, 3.6], p2: [-0.7, 2.6, 7.2], t: [-1.0, 1.7, -2.4], t2: [-1.0, 1.9, -2.2], fov: 38, hand: 0.4 }], // 拉远: 两个一起
      ]);
      if (S.k === 0) {
        const w = smooth(clamp(lt / 1.7));
        cat.root.position.set(lerp(2.6, 0.2, w), 0, lerp(1.2, 0.0, w)); cat.root.rotation.y = -2.1; cat.root.scale.setScalar(0.75);
        fishMouth.visible = true; cat.update(gt, { walk: 1, pitch: -0.1, eyes: 'normal' });
        const c = cat.root.position; S.p = [c.x - 4.2, 1.4, c.z - 0.4]; S.t = [c.x, 0.9, c.z + 0.2];
        person.update(lt, { sit: true, keepPos: true });
      } else if (S.k === 1) {
        cat.root.position.set(-0.75, 0, -0.9); cat.root.rotation.y = Math.PI + 0.25; cat.root.scale.setScalar(0.85);
        const give = S.age > 0.7;
        fishMouth.visible = !give; cat.update(gt, { pitch: -0.3, tilt: 0.1 });
        person.update(lt, { sit: true, keepPos: true, armL: [-0.75, -0.05], armR: [-0.75, 0.05], shock: S.age < 0.9, headPitch: 0.25, look: 0 });
        if (give) { fishWorld.visible = true; fishWorld.position.set(-1.45, lerp(1.45, 1.62, smooth((S.age - 0.7) / 0.3)), -1.95); fishWorld.rotation.set(0, 0.3, 0.1); }
        L(() => bubble('给我的？', 640, 600, S.age - 0.85, 56, -60));
      } else {
        const a = S.age;
        cat.root.position.set(-0.2, 1.05, -2.3); cat.root.rotation.y = -0.6; cat.root.scale.setScalar(0.65);
        cat.update(gt, { dropY: (1 - bounce(a / 0.6)) * 1.2, eyes: 'happy', yaw: -0.4, tilt: 0.25 * Math.sin(lt * 2) });
        person.update(lt, { sit: true, keepPos: true, armR: [-0.5, 0.65], armL: [-0.9, -0.05], headYaw: 0.35, headTilt: -0.15 });
        fishWorld.visible = true; fishWorld.position.set(-1.7, 1.62, -1.95); fishWorld.rotation.set(0, 0.3, 0.1);
        hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-1.0 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, -1.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
        L(() => pop('♥', 540, 420, 120, PINK, a - 0.4));
      }
      phone.visible = false;
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      person.root.position.set(-0.7, 0, -0.2); person.root.rotation.y = 0.3; person.update(lt, { armR: [-0.5, 0.6], headYaw: 0.3, headTilt: -0.12 });
      phone.visible = false;
      cat.root.position.set(0.8, 0, 0.5); cat.root.rotation.y = -0.4; cat.root.scale.setScalar(0.75);
      fishMouth.visible = false;
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: -0.5 + 0.2 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.5 + u * 4.5, Math.cos(i) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      S = { k: 0, age: lt, p: [0, 1.6, 12.5 - 1.0 * smooth(lt / dur)], t: [0, 2.7, 0], fov: 30, hand: 0.6 };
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
  // 镜头: 每段第一个镜头冲进去回弹; 镜头内缓推; 手持晃动按镜头设定 (情绪段几乎不晃)
  const first = S.k === 0; S.u = S.u ?? lt / dur;
  const push = 1 - 0.04 * S.u - (first ? 0.13 * (1 - back(lt / 0.45)) : 0);
  const climax = name === 'never';
  const dir = new THREE.Vector3(...S.p).sub(new THREE.Vector3(...S.t));
  const pos = new THREE.Vector3(...S.t).add(dir.multiplyScalar(push));
  const amp = 0.08 * S.hand, sh = climax ? 0.025 : 0;
  pos.x += amp * Math.sin(gt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(gt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = S.fov; camera.updateProjectionMatrix();
  camera.position.copy(pos); camera.lookAt(...S.t); camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如你能看到', 0, -58, 70, INK); txt('主人为你放弃了什么？', 0, 50, 76, '#ee7a3c'); ctx.restore();
    pill('一只猫的视角', 540, 790, 44, PINK, '#fff', lt - 0.8);
  }
  if (name === 'found' && S.k === 0) {   // 时间跳跃字卡
    const a = smooth(S.age / 0.3) * (1 - smooth((S.age - 0.8) / 0.3));
    ctx.fillStyle = `rgba(40,22,38,${0.45 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a; txt('很 多 年 以 后', 540, 860, 84, '#fff3d6', '#5a3040', 10); ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    let a = smooth(lt / 0.6); ctx.globalAlpha = a;
    txt('去问问她，为你放弃了什么', 540, 430, 60, '#ffffff', '#c23f74', 12);
    a = smooth((lt - 0.9) / 0.5); ctx.globalAlpha = a;
    txt('她只会说：“没什么呀。”', 540, 560, 64, INK, '#ffffff', 12);
    a = smooth((lt - 1.9) / 0.5); ctx.globalAlpha = a;
    txt('她从来没给你算过账 ♥', 540, 1700, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, !!S.insert || (name === 'found' && S.k === 0));
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
