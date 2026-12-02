// 《假如你家猫的坏事每天翻一倍》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
} from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 坏事起, 坏事止, 字幕, 英文, 罪行, 受害者]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'cup', 0, 1, '第1天：把杯子推下桌\n推之前还要盯着你看', 'Day 1: Pushes your cup off the table, staring at you the whole time.', '推杯子', '你的水杯'],
  [3.4, 'paper', 1, 2, '第2天：坏事翻倍\n一卷纸拉满整个屋', 'Day 2: Double trouble. One roll of toilet paper, all over the room.', '拆卷纸', '整卷纸'],
  [3.2, 'sofa', 2, 4, '第3天：4件坏事\n沙发被挠出了流苏', 'Day 3: Four crimes. The sofa gets a brand-new fringe.', '挠沙发', '新沙发'],
  [3.2, 'plant', 4, 8, '第4天：8件\n先啃绿植，再推花盆', 'Day 4: Eight. Chew the plant first, then tip the pot.', '推花盆', '小绿植'],
  [3.2, 'laptop', 8, 16, '第5天：16件\n趴在键盘上帮你“改”文件', 'Day 5: Sixteen. Lies on the keyboard and "edits" your file.', '踩键盘', '你的方案'],
  [3.4, 'night', 16, 32, '第6天：32件\n凌晨3点开始跑酷', 'Day 6: Thirty-two. Parkour at 3 a.m.', '半夜跑酷', '你的睡眠'],
  [3.8, 'chaos', 32, 999, '第7天：家，没了', 'Day 7: There is no house anymore.', '全部一起', '整个家'],
  [5.0, 'why', 0, 0, '这些“坏事”大多是猫的天性\n它不是故意跟你作对', 'Most of this "trouble" is just cat instinct, not spite.', '', ''],
  [4.8, 'back', 999, 0, '多陪它玩一会儿，坏事会少很多\n它最想要的，其实是你', 'Play with it a little more and the trouble drops. What it wants most is you.', '求陪玩', '无'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家猫一模一样', '杯子：我做错了什么', '沙发已阵亡', '凌晨三点实锤', '猫：不是我干的', '哈哈哈哈哈', '心疼主人',
  '主子开心就好', '我的键盘！', '+1', '这是我家监控吗', '养猫的都懂', '卷纸刺客', '理直气壮', '笑不活了', '我的绿萝！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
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
const moon = new THREE.PointLight('#9fb4ff', 0, 14); moon.position.set(1.4, 3.2, -2.4); scene.add(moon);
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
let glassMat; const curtains = [];
const SOFA_Z = -1.9;            // 沙发正面
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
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
  for (const x of [-0.35, 3.15]) {   // 会飘的窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, -3.2); room.add(piv);
    const c = box(0.55, 2.7, 0.1, '#ffd36e', 0.04); c.position.y = -1.35; piv.add(c); curtains.push(piv);
  }
  // 珊瑚红沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  // 墙上的画框
  const pic = box(0.9, 0.7, 0.06, '#ffffff', 0.03); pic.position.set(-1.6, 2.7, -3.35); room.add(pic);
  const picIn = box(0.74, 0.54, 0.07, '#9fd4b0', 0.02); picIn.position.set(-1.6, 2.7, -3.34); room.add(picIn);
}
// 沙发上的抓痕 (贴图逐帧重画)
const scratchTex = canvasTex(512, 256, () => {});
const scratchPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshStandardMaterial({ map: scratchTex, transparent: true, roughness: 0.9 }));
scratchPlane.position.set(-1.0, 0.45, SOFA_Z + 0.005); room.add(scratchPlane);
function drawScratch(k) {   // k: 0..1 抓痕多少
  const g = scratchTex.userData.g; g.clearRect(0, 0, 512, 256);
  const r = rng(77), n = Math.floor(k * 9);
  for (let s = 0; s < n; s++) {
    const x0 = 60 + r() * 380, y0 = 30 + r() * 60, len = 120 + r() * 80, a = (r() - 0.5) * 0.4;
    for (let j = 0; j < 4; j++) {
      g.strokeStyle = j % 2 ? '#f6c9b8' : '#a8434e'; g.lineWidth = j % 2 ? 4 : 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x0 + j * 16, y0); g.lineTo(x0 + j * 16 + Math.sin(a) * len, y0 + len); g.stroke();
    }
  }
  scratchTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 道具
const table = new THREE.Group(); scene.add(table);
const TABLE_TOP = 0.8, TABLE_X = -0.3, TABLE_W = 2.6;
{
  const top = box(TABLE_W, 0.12, 1.4, '#f6e2c4', 0.04); top.position.y = TABLE_TOP - 0.06; table.add(top);
  for (const [x, z] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) { const l = box(0.12, TABLE_TOP - 0.1, 0.12, '#c58a5a', 0.03); l.position.set(x, (TABLE_TOP - 0.1) / 2, z); table.add(l); }
  table.position.set(TABLE_X, 0, 0.15);
}
// 马克杯
const cup = new THREE.Group(); scene.add(cup);
{
  const c = mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 24), std('#ff8fb1')); c.position.y = 0.17; cup.add(c);
  const band = mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.06, 24), std('#ffffff')); band.position.y = 0.22; cup.add(band);
  const hd = mesh(new THREE.TorusGeometry(0.09, 0.03, 8, 16), std('#ff8fb1')); hd.position.set(0.17, 0.18, 0); cup.add(hd);
  const water = mesh(new THREE.CircleGeometry(0.14, 20), std('#8fd0f7')); water.rotation.x = -Math.PI / 2; water.position.y = 0.3; cup.add(water);
}
// 通用碎片池 (弹道: 抛出 -> 落地停住)
function makeBits(n, size, colors, seed) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = size * (0.6 + r() * 0.8);
    const m = box(s, s * (0.4 + r() * 0.6), s * (0.6 + r() * 0.5), colors[i % colors.length], s * 0.2);
    m.userData = { v: [(r() - 0.5) * 3.2, 1.6 + r() * 2.6, (r() - 0.5) * 2.4], spin: [(r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14], h: s * 0.25 };
    scene.add(m); arr.push(m);
  }
  return arr;
}
function burst(arr, t, o, k = 1, frac = 1) {
  arr.forEach((m, i) => {
    m.visible = t >= 0 && i < arr.length * frac; if (!m.visible) return;
    const { v, spin, h } = m.userData, vx = v[0] * k, vy = v[1] * k, vz = v[2] * k;
    const y0 = o[1] - h, tl = (vy + Math.sqrt(vy * vy + 2 * 9.8 * Math.max(0, y0))) / 9.8, u = Math.min(t, tl);
    m.position.set(o[0] + vx * u, Math.max(h, o[1] + vy * u - 4.9 * u * u), o[2] + vz * u);
    m.rotation.set(spin[0] * u, spin[1] * u, spin[2] * u);
  });
}
const hideBits = arr => arr.forEach(m => m.visible = false);
const shards = makeBits(16, 0.09, ['#ff8fb1', '#ffffff', '#ff8fb1', '#8fd0f7'], 21);
const fluff = makeBits(22, 0.08, ['#fff3f6', '#f39aa0', '#ffffff'], 33);
const soil = makeBits(22, 0.09, ['#7a4f36', '#94603f', '#5aae73'], 45);
// 卷纸 + 纸带
const roll = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 24), std('#ffffff')); roll.rotation.z = Math.PI / 2; scene.add(roll);
const RIB = 60;
const ribGeo = new THREE.BufferGeometry();
ribGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RIB + 1) * 2 * 3), 3));
{ const idx = []; for (let i = 0; i < RIB; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ribGeo.setIndex(idx); }
const ribbon = mesh(ribGeo, std('#ffffff', { side: THREE.DoubleSide, roughness: 0.95 }), true, true); ribbon.frustumCulled = false; scene.add(ribbon);
function setRibbon(pts, w = 0.2) {
  const p = ribGeo.attributes.position;
  for (let i = 0; i <= RIB; i++) {
    const a = pts[Math.min(i, pts.length - 1)], b = pts[Math.min(i + 1, pts.length - 1)], c = pts[Math.max(0, Math.min(i, pts.length - 1) - 1)];
    let dx = b[0] - c[0], dz = b[2] - c[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    p.setXYZ(i * 2, a[0] - dz * w / 2, a[1], a[2] + dx * w / 2);
    p.setXYZ(i * 2 + 1, a[0] + dz * w / 2, a[1], a[2] - dx * w / 2);
  }
  p.needsUpdate = true; ribGeo.computeVertexNormals(); ribGeo.computeBoundingSphere();
}
const paperBits = []; { const r = rng(5); for (let i = 0; i < 18; i++) { const m = mesh(new THREE.PlaneGeometry(0.2, 0.24), std('#ffffff', { side: THREE.DoubleSide })); m.userData.ph = r() * 10; scene.add(m); paperBits.push(m); } }
// 花盆 (枢轴在右下角, 往右倒)
const potPivot = new THREE.Group(); scene.add(potPivot);
const leaves = [];
{
  const pot = box(0.55, 0.55, 0.55, '#ec8a74', 0.06); pot.position.set(-0.275, 0.275, 0); potPivot.add(pot);
  const rim = box(0.62, 0.1, 0.62, '#f3a48f', 0.04); rim.position.set(-0.275, 0.55, 0); potPivot.add(rim);
  const dirt = box(0.48, 0.04, 0.48, '#7a4f36', 0.02); dirt.position.set(-0.275, 0.58, 0); potPivot.add(dirt);
  for (let i = 0; i < 7; i++) {
    const lp = new THREE.Group(); lp.position.set(-0.275 + (i - 3) * 0.05, 0.58, (i % 2 - 0.5) * 0.12); lp.rotation.z = -0.75 + i * 0.25; potPivot.add(lp);
    const l = box(0.14, 0.75, 0.05, i % 2 ? '#5aae73' : '#74c489', 0.04); l.position.y = 0.37; lp.add(l); leaves.push(lp);
  }
}
// 笔记本电脑
const laptop = new THREE.Group(); scene.add(laptop);
const screenTex = canvasTex(512, 320, () => {});
let screenHinge;
{
  const keysTex = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#c9c4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b5568';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x++) g.fillRect(8 + x * 20, 8 + y * 20, 16, 16);
    g.fillRect(70, 110, 116, 16);
  });
  const base = mesh(rbox(1.7, 0.06, 1.0, 0.02), std('#ffffff', { map: keysTex })); base.position.y = 0.03; laptop.add(base);
  screenHinge = new THREE.Group(); screenHinge.position.set(0, 0.06, -0.48); laptop.add(screenHinge);
  const lid = box(1.7, 1.08, 0.05, '#bdb6cf', 0.02); lid.position.set(0, 0.54, -0.03); screenHinge.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.98), new THREE.MeshBasicMaterial({ map: screenTex })); scr.position.set(0, 0.54, 0.0); screenHinge.add(scr);
  screenHinge.rotation.x = -0.22;
}
function drawScreen(k, lt) {
  const g = screenTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#4a7fd6'; g.fillRect(0, 0, 512, 34); g.fillStyle = '#fff'; g.font = `20px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('年终方案_最终版.doc', 14, 18);
  g.fillStyle = '#42263f'; g.font = `24px ${FONT}`; g.fillText('一、今年的工作总结', 24, 62);
  g.fillStyle = '#c9c4d6'; for (let i = 0; i < 2; i++) g.fillRect(24, 88 + i * 22, 440 - i * 90, 10);
  const s = 'ffffffffjjjjjjjjj;;;;;;;;;kkkkkkkkkkk[[[[[[[[[[\\\\\\\\\\0000000000000ggggggg'.slice(0, Math.floor(k * 74));
  g.fillStyle = '#e8333f'; g.font = `26px monospace`;
  for (let i = 0; i * 26 < s.length; i++) g.fillText(s.slice(i * 26, i * 26 + 26), 24, 150 + i * 32);
  if ((lt * 3) % 1 < 0.5) g.fillRect(24 + (s.length % 26) * 15.6, 140 + Math.floor(s.length / 26) * 32, 3, 22);
  if (lt > 1.9) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(96, 100, 320, 130, 14); g.fill();
    g.fillStyle = '#42263f'; g.font = `24px ${FONT}`; g.textAlign = 'center'; g.fillText('已删除全部内容', 256, 142);
    g.fillStyle = '#e8588a'; g.beginPath(); g.roundRect(196, 172, 120, 40, 20); g.fill(); g.fillStyle = '#fff'; g.fillText('确定', 256, 193);
  }
  screenTex.needsUpdate = true;
}
// 乱飞的东西 (高潮)
const flyers = [];
{
  const r = rng(88), mk = [
    () => { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.3, 16), std('#7fb6ec')); g.add(c); return g; },
    () => box(0.5, 0.1, 0.36, ['#f6cf78', '#89cfa6', '#bba3ea'][Math.floor(r() * 3)], 0.03),
    () => mesh(new THREE.SphereGeometry(0.18, 16, 12), std(['#ffd34d', '#7fd0ff', '#ff7aa8'][Math.floor(r() * 3)])),
    () => box(0.55, 0.22, 0.45, '#f39aa0', 0.1),
    () => mesh(new THREE.PlaneGeometry(0.3, 0.34), std('#ffffff', { side: THREE.DoubleSide })),
  ];
  for (let i = 0; i < 26; i++) { const m = mk[i % mk.length](); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.userData = { a: r() * 7, rad: 1.3 + r() * 2.0, y: 0.6 + r() * 2.6, sp: 1.2 + r() * 1.6, spin: 2 + r() * 6 }; scene.add(m); flyers.push(m); }
}
// 玩具老鼠 (温暖反转)
const mouse = new THREE.Group(); scene.add(mouse);
{
  const b = box(0.26, 0.18, 0.36, '#b9b2c8', 0.08); b.position.y = 0.09; mouse.add(b);
  for (const sx of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), std('#ff9fbf')); e.rotation.x = Math.PI / 2; e.position.set(sx * 0.08, 0.2, 0.12); mouse.add(e); }
  const tl = box(0.03, 0.03, 0.34, '#ff9fbf', 0.01); tl.position.set(0, 0.06, -0.33); tl.rotation.x = 0.3; mouse.add(tl);
  const n = box(0.05, 0.05, 0.05, '#ff6f9e', 0.02); n.position.set(0, 0.1, 0.19); mouse.add(n);
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCatFor('E'); scene.add(cat.root); const C = cat.raw;   // 主角猫: E 款 (棒球帽 + 天空蓝爱心领巾)
const girl = makeGirl('E'); scene.add(girl.root);                     // 主人: E 款 (长卷发 + 棒球帽 · 爱心大T + 牛仔短裤)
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
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , crime, victim] = sc;
  if (!crime) return;
  let v = Math.round(lerp(s0, s1, smooth(clamp((lt - 0.2) / (dur * 0.6)))));
  if (name === 'chaos') v = Math.round(lerp(32, 999, clamp((lt - 0.2) / 1.6) ** 2));
  const vs = v >= 999 ? '999+' : String(v);
  const x = 34, y = 520;
  txt('坏事数量', x, y, 46, '#fff', INK, 8, 'left');
  txt('T R O U B L E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = (name === 'chaos' ? 112 : 96) * (0.7 + 0.3 * back(lt / 0.4));
  const col = name === 'chaos' && (lt * 4) % 1 < 0.5 ? '#ffe14a' : '#fff';
  txt(vs, x, y + 110, ns, col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  txt('件', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`罪行: ${crime}`, `受害者: ${victim}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(isBack ? '其实想你陪' : name === 'chaos' ? '警报！警报！' : '坏事 ×2', x + 120, y + 301, 30, '#fff');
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
  const start = STARTS[IDX.chaos], end = STARTS[IDX.why] - 0.02;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(Math.max(0, lt) / 0.7)) * 5;
const dropF = lt => (1 - bounce(lt / 0.5)) * 4;
const PAPER = [-1.5, 0.22, 0.9];
const paperPath = s => { const a = Math.PI + 1.9 * s; return [0.25 + 1.75 * Math.cos(a), 0, 0.75 + 1.0 * Math.sin(a)]; };

// 镜头工具: 物体局部坐标 -> 世界坐标; “站在物体正前方 dist 处看它”
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function wp(obj, off) { obj.updateMatrixWorld(true); return obj.localToWorld(V3(...off)).toArray(); }
function frontCam(obj, off, dist, dy = 0, side = 0) { return { camPos: wp(obj, [off[0] + side, off[1] + dy, off[2] + dist]), camTgt: wp(obj, off) }; }
// 镜头切换: cuts = [t1, t2, ...] -> 当前是第几个镜头, 以及该镜头开始的时间
function shotOf(lt, cuts) { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return [k, k ? cuts[k - 1] : 0]; }

// 事件时间 (与 make_audio.py 保持一致)
const EV = { cupPokes: [0.4, 0.95, 1.75], cupFall: 2.3, cupHit: 2.3 + Math.sqrt(2 * 0.8 / 9.8), potTip: 1.7, potHit: 2.7, lapErr: 2.0 };

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; girl.root.visible = false;
  table.visible = cup.visible = roll.visible = ribbon.visible = potPivot.visible = laptop.visible = mouse.visible = false;
  scratchPlane.visible = false;
  [shards, fluff, soil].forEach(hideBits); paperBits.forEach(m => m.visible = false); flyers.forEach(m => m.visible = false);
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); C.legs.forEach(l => l.rotation.z = 0);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); sun.position.set(4, 9, 6); moon.intensity = 0; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.06 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.05 * Math.sin(gt * 0.9 + i); });
  leaves.forEach((l, i) => { l.scale.y = 1; l.rotation.x = 0.06 * Math.sin(gt * 2 + i); });
  let r = { camPos: [0, 2.4, 11.5], camTgt: [0, 1.3, 0], fov: 30, st: 0, shake: 0, calm: false };
  const set = o => Object.assign(r, o);
  switch (name) {
    case 'title': {   // 0 建立镜头: 全景, 摇臂缓缓降下. 交代人物关系: 桌上有猫、有杯子, 主人在旁边
      table.visible = cup.visible = true; cup.position.set(0.45, TABLE_TOP, 0.5); cup.rotation.set(0, 0, 0);
      cat.root.position.set(-0.45, TABLE_TOP, 0.1); cat.root.rotation.y = 0.25;
      cat.update(gt, { dropY: drop(lt), yaw: 0.3 * Math.sin(lt * 2), tilt: 0.18 * Math.sin(lt * 2.6), look: 0.8 });
      girl.root.position.set(1.75, 0, -0.7); girl.root.rotation.y = -0.5; girl.update(lt, { wave: true });
      const k = smooth(lt / 3);
      set({ camPos: [0.3, lerp(4.6, 3.4, k), 13.5], camTgt: [0.2, 2.5, 0] });
      break;
    }
    case 'cup': {
      // 1A 低机位、桌面高度, 杯子在前景: 悬疑片式慢推 (观众比主人先知道要出事)
      // 1B 硬切猫脸大特写: 一边看着镜头, 一边出最后一爪 (打破第四面墙, 全片的“盯——”梗)
      // 1C 硬切全景: 杯子落地, 主人在背景里吓一跳
      table.visible = cup.visible = true;
      const edge = TABLE_X + TABLE_W / 2;
      let cx = 0.36; EV.cupPokes.forEach((p, j) => { cx += (j === 2 ? 0.5 : 0.1) * smooth((lt - p - 0.12) / (j === 2 ? 0.45 : 0.18)); });
      const fu = lt - EV.cupFall, tImp = EV.cupHit - EV.cupFall;
      if (fu <= 0) { cup.position.set(Math.min(cx, edge), TABLE_TOP, 0.55); cup.rotation.set(0, 0, 0); }
      else if (fu < tImp) { cup.position.set(edge + 0.9 * fu, TABLE_TOP - 4.9 * fu * fu, 0.55); cup.rotation.set(0, 0, -7 * fu); }
      else cup.visible = false;
      burst(shards, fu - tImp, [edge + 0.9 * tImp, 0.15, 0.55], 0.7);
      cat.root.position.set(-0.42, TABLE_TOP, 0.1); cat.root.rotation.y = 0.1;
      const lookDown = smooth((lt - 2.45) / 0.2) * (1 - smooth((lt - 3.0) / 0.25));
      cat.update(gt, { dropY: dropF(lt), yaw: lerp(0.0, -0.9, lookDown), pitch: 0.35 * lookDown, look: lerp(0, 0.2, lookDown), lookY: lookDown, mouth: lt > 3.0 ? 'w' : 'flat' });
      const paw = C.legs[1];
      let sw = 0; EV.cupPokes.forEach((p, j) => { const u = (lt - p) / (j === 2 ? 0.6 : 0.4); if (u > 0 && u < 1) sw = Math.sin(Math.PI * u); });
      paw.rotation.x = -0.9 * clamp(lt / 0.3) * (1 - smooth((lt - 2.5) / 0.3)); paw.rotation.z = 0.25 + 0.9 * sw;
      girl.root.position.set(1.7, 0, -1.0); girl.root.rotation.y = -0.45;
      const [k, st] = shotOf(lt, [1.55, 2.4]);
      girl.update(lt, { shock: lt > EV.cupHit, headYaw: lt > EV.cupHit ? -0.3 : 0.4, mood: lt > EV.cupHit + 0.4 ? 'angry' : undefined });
      if (k === 0) {
        const p = smooth(lt / 1.55);
        set({ st, camPos: [lerp(2.6, 2.2, p), TABLE_TOP + 0.7, lerp(7.6, 6.6, p)], camTgt: [0.05, TABLE_TOP + 0.85, 0.2], fov: 30 });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.3, 0]); pill('盯——', x, y, 44, LAV, '#fff', lt - 0.5); });
      } else if (k === 1) {
        set({ st, ...frontCam(C.headPivot, [0.35, 0.15, 0.5], 7.0, 0.2, 0.8), fov: 26 });
        L(() => pill('一边盯着你，一边推', 540, 1290, 42, LAV, '#fff', lt - 1.7));
      } else {
        set({ st, camPos: [0.5, 2.6, 11.5], camTgt: [0.4, 1.7, 0.0], shake: lt > EV.cupHit ? 0.012 * Math.exp(-(lt - EV.cupHit) * 6) : 0 });
        L(() => pop('啪！', 780, 1160, 120, RED, lt - EV.cupHit));
      }
      break;
    }
    case 'paper': {
      // 2A 跟拍: 低机位横移跟着猫跑 (动感)   2B 硬切顶视俯拍: 露出满地纸带的“作品全貌” (揭示镜头)
      roll.visible = ribbon.visible = true; roll.position.set(...PAPER); roll.rotation.x = -lt * 6;
      const s = Math.max(0, lt - 0.2);
      const p = paperPath(s), q = paperPath(s + 0.02);
      cat.root.position.set(p[0], 0, p[2]); cat.root.rotation.y = Math.atan2(q[0] - p[0], q[2] - p[2]);
      cat.update(gt, { walk: s > 0 ? 1.6 : 0, hop: 0.5, yaw: 0.5 * Math.sin(lt * 3), eyes: lt > 2.3 ? 'happy' : 'normal', mouth: 'o' });
      const mouth = V3(...wp(C.headPivot, [0, 0.25, 0.65]));
      const pts = [[PAPER[0], 0.22, PAPER[2]]];
      for (let i = 1; i <= RIB; i++) {
        const u = i / RIB, pp = paperPath(s * u), lift = smooth((u - 0.9) / 0.1);
        pts.push([lerp(pp[0], mouth.x, lift), lerp(0.02 + 0.03 * Math.abs(Math.sin(i * 0.7 + gt * 5)), mouth.y, lift), lerp(pp[2], mouth.z, lift)]);
      }
      setRibbon(pts, 0.22);
      paperBits.forEach((m, i) => {
        const u = m.userData.ph, on = lt > 0.5 + i * 0.07; m.visible = on; if (!on) return;
        const kk = lt - 0.5 - i * 0.07;
        m.position.set(Math.sin(u * 3) * 2.4 + 0.3 * Math.sin(kk * 2 + u), 0.2 + ((kk * 0.9 + u) % 2.6), 0.6 + Math.cos(u * 5) * 1.3);
        m.rotation.set(kk * 3 + u, kk * 2, kk * 4 + u);
      });
      girl.root.position.set(2.3, 0, -1.3); girl.root.rotation.y = -0.6; girl.update(lt, { shock: true, headPitch: 0.25 });
      const [k, st] = shotOf(lt, [2.1]);
      if (k === 0) {
        set({ st, camPos: [p[0] * 0.6 + 0.2, 2.2, p[2] + 9.5], camTgt: [p[0] * 0.85, 1.0, p[2]], fov: 34 });
        L(() => pop('哗啦啦', 760, 640, 80, SKY, lt - 0.5));
      } else {
        girl.root.visible = true;
        set({ st, camPos: [0.4, 15.5, 4.5], camTgt: [0.3, 0, 0.3], fov: 38 });
        L(() => pill('一整卷 → 0', 540, 1290, 44, PINK, '#fff', lt - 2.3));
      }
      break;
    }
    case 'sofa': {
      // 3A 特写插入: 爪子 + 抓痕 + 飞出来的棉絮 (只给“作案工具”, 不给脸)
      // 3B 中景: 猫回头一脸开心; 主人入画, 鼓腮生气 (反应)
      scratchPlane.visible = true; drawScratch(clamp((lt - 0.2) / 1.8));
      cat.root.position.set(-1.0, 0, -1.3); cat.root.rotation.y = Math.PI;
      const [k, st] = shotOf(lt, [1.4]);
      cat.update(gt, { dropY: k === 0 ? dropF(lt) : 0, yaw: k === 0 ? 0 : -2.0 + 0.15 * Math.sin(lt * 3), tilt: 0.2, mouth: 'w', eyes: k === 1 ? 'happy' : 'normal', look: -0.8 });
      C.legs.forEach((l, i) => { l.rotation.x = -1.35 + 0.4 * Math.sin(lt * 16 + i * Math.PI); });
      C.bodyPivot.position.y += 0.05 * Math.abs(Math.sin(lt * 16));
      for (let b = 0; b < 3; b++) burst(fluff.slice(b * 7, b * 7 + 7), lt - 0.3 - b * 0.6, [-1.0 + (b - 1) * 0.3, 0.6, SOFA_Z + 0.1], 0.55);
      girl.root.position.set(lerp(2.6, 1.3, smooth((lt - 1.5) / 0.6)), 0, -0.5); girl.root.rotation.y = -1.0;
      girl.update(lt, { walk: lt > 1.5 && lt < 2.1, mood: lt > 2.0 ? 'angry' : undefined, headYaw: -0.2 });
      if (k === 0) {
        set({ st, camPos: [2.4, 0.45, -0.3], camTgt: [-1.0, 0.45, -1.85], fov: 30 });
        L(() => pop('咔咔咔', 700, 620, 84, RED, lt - 0.3));
      } else {
        set({ st, camPos: [1.2, 2.4, 8.0], camTgt: [-0.1, 1.5, -1.3] });
        L(() => pill('沙发：我才来三天', 540, 1290, 42, PINK, '#fff', lt - 1.8));
      }
      break;
    }
    case 'plant': {
      // 4A 中景侧拍: 啃叶子   4B 地面极低机位 + 慢动作: 花盆慢慢倾倒 (拉长期待)   4C 落地恢复正常速度 + 震屏
      potPivot.visible = true; potPivot.position.set(1.35, 0, -0.9);
      const tipK = clamp((lt - EV.potTip) / (EV.potHit - EV.potTip)), tip = tipK * tipK * tipK;
      potPivot.rotation.z = -Math.PI / 2 * tip + (tipK >= 1 ? -0.05 * Math.sin((lt - EV.potHit) * 18) * Math.exp(-(lt - EV.potHit) * 5) : 0);
      leaves[6].scale.y = lt > 1.0 ? 0.45 : 1;
      cat.root.position.set(-0.2, 0, -0.9); cat.root.rotation.y = Math.PI / 2;
      const chew = lt > 0.3 && lt < 1.1;
      cat.update(gt, { dropY: dropF(lt), yaw: chew ? 0.1 : lt > 2.4 ? 1.2 : 0.5, pitch: chew ? 0.15 * Math.sin(lt * 18) - 0.2 : 0, tilt: chew ? 0.25 : 0, mouth: chew ? 'o' : 'w', eyes: chew ? 'half' : 'normal', look: lt > 2.4 ? 1 : 0 });
      const sw = clamp((lt - 1.3) / 0.4); C.legs[0].rotation.x = -1.1 * Math.sin(Math.PI * sw);
      burst(soil, lt - EV.potHit, [1.35 + 0.6, 0.3, -0.9], 0.6);
      const [k, st] = shotOf(lt, [1.25, EV.potHit]);
      if (k === 0) {
        set({ st, camPos: [0.6, 2.3, 7.8], camTgt: [0.4, 1.2, -0.9], fov: 32 });
        L(() => pop('咔嚓咔嚓', 660, 640, 70, MINT, lt - 0.35));
      } else if (k === 1) {
        set({ st, camPos: [4.6, 0.45, 3.4], camTgt: [1.1, 0.75, -0.9], fov: 36 });
        L(() => pill('慢 动 作', 540, 420, 40, 'rgba(66,38,63,0.75)', '#fff', lt - 1.5));
      } else {
        set({ st, camPos: [1.0, 2.7, 10.8], camTgt: [0.8, 1.2, -0.9], shake: 0.014 * Math.exp(-(lt - EV.potHit) * 5) });
        L(() => pop('咚！', 820, 900, 120, RED, lt - EV.potHit));
        L(() => pill('土撒了一地', 540, 1290, 44, PINK, '#fff', lt - EV.potHit - 0.15));
      }
      break;
    }
    case 'laptop': {
      // 5A 中景: 猫大摇大摆走过键盘   5B 屏幕插入镜头: 乱码 + 弹窗   5C 主人大特写: 崩溃
      table.visible = laptop.visible = true; laptop.position.set(-0.4, TABLE_TOP, 0.15);
      const wk = clamp((lt - 0.1) / 1.2);
      cat.root.scale.setScalar(0.6);
      cat.root.position.set(lerp(-1.35, 0.25, smooth(wk)), TABLE_TOP + 0.06, 0.35); cat.root.rotation.y = Math.PI / 2 - 0.25 * smooth((lt - 1.3) / 0.4);
      const lie = smooth((lt - 1.3) / 0.4);
      cat.update(gt, { walk: wk < 1 ? 1 : 0, yaw: lerp(0.3, 1.2, lie), tilt: 0.2 * lie, eyes: lt > 2.2 ? 'happy' : 'normal', look: 1 });
      C.bodyPivot.position.y -= 0.22 * lie; if (lie > 0) C.legs.forEach(l => { l.rotation.x = -1.4 * lie; });
      drawScreen(clamp((lt - 0.2) / 1.6), lt);
      girl.root.position.set(1.6, 0, -0.4); girl.root.rotation.y = -0.6;
      const [k, st] = shotOf(lt, [1.35, 2.3]);
      girl.update(lt, { shock: k === 2, blow: k === 2, armsUp: k === 2 && lt > 2.6, headYaw: -0.25 });
      if (k === 0) {
        set({ st, camPos: [0.4, 2.5, 8.6], camTgt: [0.0, 1.4, 0], fov: 30 });
        L(() => { const [x, y] = proj(laptop, [-0.45, 1.25, -0.5]); pop('fffjjj;;;', x, y, 54, RED, lt - 0.4); });
      } else if (k === 1) {
        set({ st, ...frontCam(screenHinge, [0, 0.5, 0], 3.0, 0.05), fov: 36 });
      } else {
        set({ st, ...frontCam(girl.headG, [0, 0.42, 0.3], 1.9, 0.0, -0.15), fov: 32 });
        L(() => pop('我的方案！！', 540, 520, 76, LAV, lt - 2.4));
      }
      break;
    }
    case 'night': {
      // 6A 地面低机位 + 甩镜头: 猫在黑暗里从镜头前呼啸而过   6B 主人被吵醒的近景 (月光)
      const off = smooth(lt / 0.25);
      hemi.intensity = lerp(1.5, 0.55, off); hemi.color.set('#9aa6e8'); sun.intensity = lerp(2.3, 0.35, off); moon.intensity = 5 * off;
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#2a3a78'), off));
      setSky('#2a3a78', '#4a5aa0');
      const ph = lt * 2.3, vx = Math.cos(ph);
      cat.root.position.set(2.4 * Math.sin(ph), 0.55 * Math.abs(Math.sin(lt * 7.5)), 0.7 + 0.4 * Math.sin(ph * 0.5));
      cat.root.rotation.y = vx > 0 ? Math.PI / 2 : -Math.PI / 2; cat.root.rotation.z = -0.15 * Math.sign(vx);
      cat.update(gt, { walk: 2.5, yaw: 0.6 * Math.sign(vx), ears: 0.4, look: 1, mouth: 'o' });
      girl.root.position.set(-1.4, 0, -1.5); girl.root.rotation.y = 0.35;
      const [k, st] = shotOf(lt, [2.0]);
      girl.update(lt, { shock: k === 1, headYaw: 0.35 * Math.sin(ph) });
      const cp = cat.root.position;
      L(() => {   // 速度线
        const [x, y] = proj(cat.root, [0, 0.6, 0]), sx = -Math.sign(vx);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const yy = y - 60 + i * 40, l = 80 + 50 * ((i * 37 + Math.floor(gt * 20)) % 3); ctx.beginPath(); ctx.moveTo(x + sx * 110, yy); ctx.lineTo(x + sx * (110 + l), yy); ctx.stroke(); }
      });
      L(() => pill('凌晨 03:00', 540, 400, 48, '#2f3a78', '#fff', lt - 0.2));
      if (k === 0) {
        set({ st, camPos: [0, 0.8, 9.0], camTgt: [cp.x * 0.75, 1.1, cp.z], fov: 40 });
        L(() => pop('咚咚咚咚', 760, 1150, 70, '#ffe14a', lt - 0.5));
      } else {
        set({ st, ...frontCam(girl.headG, [0, 0.3, 0.3], 3.2, -0.3, 0.3), fov: 34 });
        L(() => pop('？？？', 540, 560, 90, LAV, lt - 2.2));
      }
      break;
    }
    case 'chaos': {
      // 7A 弧形环绕大全景 + 震屏, 所有坏事同时发生   7B 推镜冲到猫脸: 一脸无辜 → 硬切静音
      table.visible = laptop.visible = cup.visible = true; laptop.position.set(-0.4, TABLE_TOP, 0.15); drawScreen(1, 0.5);
      cup.position.set(1.5 + 0.8 * Math.sin(lt * 3), 1.6 + 0.6 * Math.sin(lt * 5), 1.2); cup.rotation.set(lt * 6, lt * 4, 0);
      potPivot.visible = true; potPivot.position.set(2.1, 0, -1.4); potPivot.rotation.z = -Math.PI / 2;
      scratchPlane.visible = true; drawScratch(1);
      ribbon.visible = roll.visible = true; roll.position.set(...PAPER); roll.rotation.x = -lt * 8;
      { const pts = [[PAPER[0], 0.22, PAPER[2]]]; for (let i = 1; i <= RIB; i++) { const pp = paperPath(3.4 * i / RIB); pts.push([pp[0], 0.03 + 0.05 * Math.abs(Math.sin(i * 0.6 + gt * 6)), pp[2]]); } setRibbon(pts, 0.22); }
      flyers.forEach((m, i) => {
        const d = m.userData, on = lt > 0.1 + i * 0.04; m.visible = on; if (!on) return;
        const a = d.a + lt * d.sp;
        m.position.set(Math.cos(a) * d.rad, d.y + 0.4 * Math.sin(lt * 3 + i), 0.5 + Math.sin(a) * d.rad * 0.6);
        m.rotation.set(lt * d.spin, lt * d.spin * 0.7, i);
      });
      for (let b = 0; b < 3; b++) burst(fluff.slice(b * 7, b * 7 + 7), ((lt + b * 0.6) % 1.8), [0, 1.0, 0.6], 0.9);
      burst(soil, (lt % 1.4), [1.0, 0.8, 0.2], 1.0);
      const [k, st] = shotOf(lt, [2.7]);
      cat.root.position.set(k ? 0.1 : 0.35 * Math.sin(lt * 4), 0, 1.0); cat.root.rotation.y = k ? 0 : 0.5 * Math.sin(lt * 3);
      cat.update(gt, k ? { yaw: 0, tilt: 0.25, eyes: 'normal', look: 0, mouth: 'w' } : { hop: 1.3, eyes: 'happy', yaw: 0.5 * Math.sin(lt * 5), tilt: 0.3 * Math.sin(lt * 4), mouth: 'o' });
      girl.root.position.set(-1.9, 0, -0.9); girl.root.rotation.y = 0.4; girl.update(lt, { shock: true, blow: true, armsUp: true });
      if (k === 0) {
        const a = -0.45 + lt * 0.35;
        set({ st, camPos: [Math.sin(a) * 12.5, 2.8, 0.5 + Math.cos(a) * 12.5], camTgt: [0, 1.5, 0.3], shake: 0.006 });
        L(() => {   // 红色警报边框
          const a2 = 0.35 + 0.25 * Math.sin(gt * 14);
          const gr = ctx.createRadialGradient(540, 960, 500, 540, 960, 1150); gr.addColorStop(0, 'rgba(255,40,80,0)'); gr.addColorStop(1, `rgba(255,40,80,${a2})`);
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        });
        L(() => pop('我的家！！！', 540, 1180, 92, RED, lt - 0.5));
      } else {
        const z = smooth((lt - 2.7) / 0.35);
        set({ st, ...frontCam(C.headPivot, [0, 0.35, 0.5], 4.8, 0.1), fov: lerp(36, 25, z), calm: true });
        L(() => pill('我？我干啥了？', 540, 1290, 46, LAV, '#fff', lt - 2.95));
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt - 0.35), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['推东西：拍一拍，看它会不会动（猎手本能）', '挠沙发：磨爪子 + 留下气味记号', '半夜跑酷：猫天生晨昏最活跃', '你一叫，它就学会了：这招能引起注意']
        .forEach((s, i) => L(() => pill(s, 540, 300 + i * 108, 36, '#ffffff', INK, lt - 0.5 - i * 0.75)));
      L(() => pill('小心：百合等植物对猫有毒', 540, 1290, 38, RED, '#fff', lt - 3.6));
      set({ camPos: [0, 2.1, 9.2], camTgt: [0, 1.3, 0] });
      break;
    }
    case 'back': {
      // 8A 夕阳暖光, 机位锁死只慢推: 主人坐在地毯上, 猫叼着玩具老鼠走过来
      // 8B 双人近景: 猫用同一个“推杯子”的爪子, 把老鼠推给她 —— 和第 1 镜呼应, 坏事变成邀请
      hemi.color.set('#ffe0c8'); sun.color.set('#ffb27a'); sun.position.set(6, 4, 5); sun.intensity = 2.6;
      setSky('#f7a26b', '#ffd9a8'); glassMat.color.set('#ffc890');
      const arrive = 2.0, w = clamp((lt - 0.1) / (arrive - 0.1)), arrived = lt > arrive;
      cat.root.position.set(lerp(-2.0, -0.45, smooth(w)), 0, lerp(1.2, 0.7, w)); cat.root.rotation.y = lerp(1.2, 0.95, w);
      const push = clamp((lt - 2.6) / 0.5);
      cat.update(gt, { eyes: lt > 3.3 ? 'happy' : 'normal', walk: arrived ? 0 : 1, yaw: arrived ? 0.15 : 0.2, pitch: arrived ? -0.25 : 0, look: 0.6, lookY: -0.5 });
      if (arrived) { C.legs[1].rotation.x = -0.9 * Math.sin(Math.PI * push); C.legs[1].rotation.z = 0.25 * Math.sin(Math.PI * push); }
      girl.root.position.set(1.55, 0, 0.1); girl.root.rotation.y = -1.25;
      girl.update(lt, { sit: 1, mood: lt > 3.0 ? 'soft' : undefined, headYaw: 0.1, headPitch: 0.25, pet: lt > 3.4 ? 1 : undefined });
      mouse.visible = true;
      if (!arrived) { mouse.position.set(...wp(C.headPivot, [0, 0.1, 0.72])); mouse.position.y -= 0.12; mouse.rotation.set(0, cat.root.rotation.y, 0); }
      else {
        const u = clamp((lt - arrive) / 0.25); const p0 = wp(cat.root, [0, 0, 1.0]), p1 = wp(cat.root, [0, 0, 1.55]);
        mouse.position.set(lerp(p0[0], p1[0], smooth(push)), lerp(0.7, 0, bounce(u)), lerp(p0[2], p1[2], smooth(push))); mouse.rotation.set(0, cat.root.rotation.y, 0);
      }
      if (lt > 3.2) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 3.2) * 0.4 + i / 14) % 1; h.position.set(0.5 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 0.6 + u * 3.2, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      const [k, st] = shotOf(lt, [2.4]);
      if (k === 0) set({ st, camPos: [0.2, 2.6, 11.5], camTgt: [0.1, 1.3, 0.3], calm: true });
      else {
        set({ st, camPos: [0.6, 1.7, 8.6], camTgt: [0.5, 1.15, 0.4], fov: 32, calm: true });
        L(() => pill('这次推给你的，是玩具', 540, 1290, 42, MINT, '#fff', lt - 2.8));
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.3, 0]); pop('陪我玩嘛', clamp(x, 200, 880), y, 58, PINK, lt - 3.1); });
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      set({ camPos: [0, 1.8, 10], camTgt: [0, 2.4, 0], calm: true });
      break;
    }
  }
  return r;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const r = setup(name, lt, dur, gt);
  const sl = lt - r.st;   // 本镜头已经过的时间
  camera.fov = r.fov; camera.updateProjectionMatrix();
  // 运镜: 每个镜头切进来先冲一下再回弹 (安静的镜头例外: 只慢推), 之后慢推 + 手持晃动
  const punch = r.calm ? 0 : 0.12 * (1 - back(sl / 0.4));
  const push = 1 - 0.06 * clamp(sl / 3) - punch;
  const dir = V3(...r.camPos).sub(V3(...r.camTgt));
  const pos = V3(...r.camTgt).add(dir.multiplyScalar(push));
  const L_ = dir.length(), amp = (r.calm ? 0.004 : 0.014) * L_;
  pos.x += amp * Math.sin(lt * 0.9 + i) + r.shake * Math.sin(gt * 53) * L_;
  pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + r.shake * Math.cos(gt * 47) * L_ * 0.6;
  camera.position.copy(pos); camera.lookAt(...r.camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如你家猫的坏事', 0, -55, 72, INK); txt('每天翻一倍', 0, 50, 88, '#e8486e'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('坏事做尽，还是最爱你', 540, 560, 66, '#ffffff', '#c23f74', 12);
    txt('你家猫干过最坏的事是啥？', 540, 690, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  // 转场: 每段开头白闪 (段内是硬切); 高潮 → 科普 是硬切 + 静音, 不闪
  if (lt < 0.15 && i > 0 && name !== 'why') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
