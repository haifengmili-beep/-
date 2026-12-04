// 《假如嫦娥抱的是猫》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 剧本结构: 铺垫(猫不让抱) → 逐段升级(推药碗/挠桂花树/睡在月亮上/拍地球) → 科普 → 反转(猫自己跳进她怀里) → 结尾
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeBraidGirl, CAT_SILVER, GIRL_CHANGE } from './lib.js';

const W = 1080, H = 1920;
// 字体: 霞鹜文楷 (LXGW WenKai, OFL), 只保留本片用到的字 (web/fonts, 用 make_font.sh 生成)
{ const ff = new FontFace('WenKai', 'url(fonts/LXGWWenKai-Medium-subset.ttf)'); await ff.load(); document.fonts.add(ff); }
const FONT = '"WenKai", "WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 混乱值起, 混乱值止, 字幕, 英文, 猫的新工作, 月宫损失]
const SCENES = [
  [5.4, 'fly', 0, 12, '第1天：奔月路上\n猫不让抱，非要坐头顶', 'Day 1: Flying to the Moon. No hugs allowed. The cat rides on her head.', '坐头顶', '发型全毁', 3.6],
  [5.6, 'pound', 12, 28, '第2天：玉兔的工作是捣药\n猫的工作是把药碗推下去', "Day 2: The rabbit's job was grinding medicine. The cat's job: pushing the bowl off.", '推药碗', '仙药撒一地', 3.6],
  [5.2, 'tree', 28, 44, '第3天：桂花树成了猫抓板\n吴刚砍了几千年，猫三天挠秃了', 'Day 3: The osmanthus tree is a scratching post now. Wu Gang chopped for ages. The cat took 3 days.', '磨爪子', '桂花树秃了', 3.4],
  [5.4, 'sleep', 44, 60, '第7天：人间发现月亮缺了一块\n天狗吃月亮？不，是猫在上面睡觉', 'Day 7: Earth sees a bite out of the Moon. A sky dog? No. A sleeping cat.', '一天睡16小时', '月亮缺一块', 3.6],
  [5.0, 'zoom', 60, 75, '第10天：凌晨3点\n月球表面开始跑酷', 'Day 10: 3 a.m. The Moon turns into a parkour course.', '凌晨跑酷', '没人睡得着', 3.6],
  [6.4, 'earth', 75, 99, '第15天：猫发现了一个蓝色大球\n地球：你别过来啊！！', 'Day 15: The cat finds a big blue ball. Earth: Stay back!!', '拍地球', '地球在晃', 4.2],
  [7.4, 'why', 0, 0, '猫不是在拆月宫\n是猎人的本能还没下班', "It's not wrecking the palace. It's a hunter whose instincts never clock out.", '', '', 4.8],
  [9.0, 'twist', 99, 100, '广寒宫冷了几千年\n这一晚，猫自己跳进了她怀里', 'The Moon Palace was cold for thousands of years. Tonight, the cat jumped into her arms by itself.', '陪着她', '无', 6.0],
  [5.5, 'end', 0, 0, '', '', '', '', 3.8],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const INK = '#4a2c5e', PINK = '#e46a8e', MINT = '#3aa889', SKY = '#5b94d8', LAV = '#8a6fd1', ORANGE = '#e98a4a', GOLD = '#f2a516';
// 配色方案: ?theme=cur|A|B|C  (天空渐变 [顶, 底] / 舞台色 / 文字面板)
const THEMES = {
  cur: { text: ['#fff8ec', '#ffd98a', '#d4547e', 'rgba(52,30,78,0.55)'] },
  A: { // 月夜青金: 靛蓝夜空 + 金色
    sky: { base: ['#1e2d66', '#5d73b8'], fly: ['#2c3f8a', '#f0b48c'], sleep: ['#16204f', '#3f4f96'], zoom: ['#121a44', '#34417f'], earth: ['#1e2d66', '#6a7fc4'],
           why: ['#8fa6dc', '#e3eafa'], twist: ['#1a275c', '#55689f'], end: ['#f3c77a', '#fff3dc'] },
    stage: { why: '#c9d6f2', end: '#f3d9a6' }, text: ['#fffaf0', '#f6d27a', '#d9973a', 'rgba(18,30,72,0.62)'] },
  B: { // 暖霞: 珊瑚橘 + 桃色
    sky: { base: ['#f08a7a', '#ffd9b0'], fly: ['#f59a8a', '#ffe2c4'], sleep: ['#6a4c9c', '#f0a08c'], zoom: ['#4a3c86', '#c78aa8'], earth: ['#e77b7b', '#ffd2a8'],
           why: ['#ffc7a8', '#fff0e0'], twist: ['#7a5aa8', '#f6a98c'], end: ['#ffb1a0', '#fff1e4'] },
    stage: { why: '#ffd2b8', end: '#ffc9b8' }, text: ['#fffaf2', '#ffe2a0', '#e86a5a', 'rgba(110,48,52,0.5)'] },
  C: { // 清新天蓝: 天蓝 + 白
    sky: { base: ['#5fa8e8', '#cfe8fb'], fly: ['#7bb8f0', '#ffe0ea'], sleep: ['#2d4f9a', '#7aa6e0'], zoom: ['#233f86', '#5f86cc'], earth: ['#4f96e0', '#c8e4fa'],
           why: ['#a8d4f5', '#eef7ff'], twist: ['#2f4f96', '#8fb6e6'], end: ['#9fd0f5', '#f2f9ff'] },
    stage: { why: '#cfe6fa', end: '#cfe6fa' }, text: ['#ffffff', '#ffe08a', '#e46a8e', 'rgba(24,54,108,0.52)'] },
};
const TH = THEMES[new URLSearchParams(location.search).get('theme') || 'B'] || THEMES.B;
const [CREAM, GOLDT, ROSE, PANEL] = TH.text;

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c9a6d6', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const warm = new THREE.PointLight('#ffb27a', 0, 6); scene.add(warm);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.5, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b, key = 'base') => { const o = TH.sky && TH.sky[key]; skyDome.material.uniforms.top.value.set(o ? o[0] : a); skyDome.material.uniforms.bot.value.set(o ? o[1] : b); };
const stageCol = (c, key) => stage.material.color.set((TH.stage && TH.stage[key]) || c);

// ------------------------------------------------------------------ 月球表面 + 广寒宫 + 桂花树 + 石桌
const moonSet = new THREE.Group(); scene.add(moonSet);
const R = 40, surfY = (x, z) => Math.sqrt(R * R - x * x - z * z) - R;
{
  const ground = mesh(new THREE.SphereGeometry(R, 128, 64), std('#fbe7b4', { roughness: 0.95 }), false, true); ground.position.y = -R; moonSet.add(ground);
  const r = rng(4);
  for (let i = 0; i < 26; i++) {   // 陨石坑: 浅色圈 + 深色坑底
    const x = (r() - 0.5) * 24, z = -r() * 20 + 4, s = 0.35 + r() * 0.9;
    if (Math.abs(x) < 2.4 && z > -2.5) continue;
    const rim = mesh(new THREE.CylinderGeometry(s * 1.15, s * 1.3, 0.12, 24), std('#fff3cf'), false, true); rim.position.set(x, surfY(x, z) + 0.02, z); moonSet.add(rim);
    const pit = mesh(new THREE.CylinderGeometry(s, s * 0.9, 0.13, 24), std('#ecd08e'), false, true); pit.position.set(x, surfY(x, z) + 0.03, z); moonSet.add(pit);
  }
}
// 广寒宫: 台基 + 红柱 + 两层金顶 + 牌匾
const lanterns = [];
const palace = new THREE.Group(); palace.position.set(-3.4, -0.3, -6.5); palace.rotation.y = 0.35; moonSet.add(palace);
{
  const base = box(4.2, 0.5, 2.8, '#fff6e6', 0.08); base.position.y = 0.25; palace.add(base);
  for (const x of [-1.6, -0.55, 0.55, 1.6]) { const p = box(0.28, 1.9, 0.28, '#ef6f7a', 0.06); p.position.set(x, 1.45, 1.0); palace.add(p); }
  const wall = box(3.6, 1.8, 0.2, '#ffd9e4', 0.05); wall.position.set(0, 1.4, -0.4); palace.add(wall);
  const door = box(0.9, 1.3, 0.1, '#c7a6f0', 0.05); door.position.set(0, 1.15, -0.27); palace.add(door);
  const roofMat = std('#f6c453', { emissive: new THREE.Color('#f6c453'), emissiveIntensity: 0.12 });
  const roof1 = mesh(new THREE.CylinderGeometry(1.9, 3.1, 0.7, 4, 1), roofMat); roof1.rotation.y = Math.PI / 4; roof1.scale.set(1, 1, 0.65); roof1.position.y = 2.75; palace.add(roof1);
  const mid = box(2.2, 0.55, 1.3, '#ef6f7a', 0.05); mid.position.y = 3.35; palace.add(mid);
  const roof2 = mesh(new THREE.CylinderGeometry(0.3, 1.9, 0.75, 4, 1), roofMat); roof2.rotation.y = Math.PI / 4; roof2.scale.set(1, 1, 0.65); roof2.position.y = 3.98; palace.add(roof2);
  const ball = mesh(new THREE.SphereGeometry(0.16, 16, 12), roofMat); ball.position.y = 4.45; palace.add(ball);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshBasicMaterial({ map: canvasTex(256, 100, (g) => {
    g.fillStyle = '#5a3aa0'; g.fillRect(0, 0, 256, 100); g.strokeStyle = '#f6c453'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 92);
    g.fillStyle = '#ffe58a'; g.font = `60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('广寒宫', 128, 52); }) }));
  plaque.position.set(0, 3.35, 0.66); palace.add(plaque);
    for (const x of [-1.4, 1.4]) { const lan = box(0.3, 0.38, 0.3, '#ff7a6a', 0.1); lan.material = std('#ff8a6a', { emissive: new THREE.Color('#ff8a6a'), emissiveIntensity: 0.6 }); lan.position.set(x, 2.2, 1.0); palace.add(lan); lanterns.push(lan); }
}
// 桂花树: 树干 + 一团团绿色方块树冠 + 金色小花 (被挠秃时一块块消失)
const tree = new THREE.Group(); tree.position.set(1.3, 0, -1.4); moonSet.add(tree);
const crown = [];
{
  const trunk = box(0.42, 2.2, 0.42, '#b47a4c', 0.06); trunk.position.y = 1.1; tree.add(trunk);
  for (const [x, y, rz] of [[-0.45, 1.9, 0.7], [0.45, 2.1, -0.7]]) { const b = box(0.2, 0.8, 0.2, '#b47a4c', 0.05); b.position.set(x, y, 0); b.rotation.z = rz; tree.add(b); }
  const r = rng(12);
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(); const s = 0.55 + r() * 0.35;
    g.position.set((r() - 0.5) * 2.0, 2.4 + r() * 1.1, (r() - 0.5) * 1.2); tree.add(g);
    const l = box(s, s, s, i % 3 ? '#6fbf7e' : '#86cf8e', 0.12); g.add(l);
    for (let k = 0; k < 3; k++) { const f = box(0.1, 0.1, 0.1, '#ffd23f', 0.03); f.material = std('#ffd23f', { emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 0.35 }); f.position.set((r() - 0.5) * s, (r() - 0.3) * s * 0.7, s / 2 + 0.02); g.add(f); }
    crown.push({ g, ord: r(), base: g.position.clone() });
  }
}
// 石桌 + 药臼 (捣药用) + 杵
const table = new THREE.Group(); table.position.set(0.5, 0, 0.4); moonSet.add(table);
{
  const top = box(2.0, 0.18, 1.2, '#d9c8f5', 0.06); top.position.y = 0.95; table.add(top);
  for (const x of [-0.75, 0.75]) { const l = box(0.22, 0.88, 0.9, '#c3aeea', 0.05); l.position.set(x, 0.44, 0); table.add(l); }
}
const bowl = new THREE.Group(); scene.add(bowl);
{
  const b = mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.3, 20, 1, true), std('#8fd0f2', { side: THREE.DoubleSide })); bowl.add(b);
  const bot = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), std('#8fd0f2')); bot.position.y = -0.14; bowl.add(bot);
  const med = mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.04, 20), std('#ffd7ea', { emissive: new THREE.Color('#ff9fc8'), emissiveIntensity: 0.4 })); med.position.y = 0.08; bowl.add(med);
  const pestle = box(0.08, 0.5, 0.08, '#fff6e6', 0.03); pestle.position.set(0.06, 0.25, 0); pestle.rotation.z = -0.4; bowl.add(pestle);
}
const pills = []; for (let i = 0; i < 7; i++) { const p = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#ff9fc8', { emissive: new THREE.Color('#ff7fb0'), emissiveIntensity: 0.6 })); scene.add(p); pills.push(p); }

// 地球: 海洋 + 大陆 + 云
const earthTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#3f9ce6'; g.fillRect(0, 0, w, h);
  const r = rng(21);
  for (let i = 0; i < 9; i++) { const cx = r() * w, cy = 120 + r() * 280; g.fillStyle = i % 3 ? '#62c27a' : '#f0cf78';
    for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 140, cy + (r() - 0.5) * 90, 40 + r() * 60, 30 + r() * 40, r() * 3, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 70, 8 + r() * 14, 0, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 30, w, 30);
});
const earth = new THREE.Group(); scene.add(earth);
const earthBall = mesh(new THREE.SphereGeometry(1, 64, 32), std('#ffffff', { map: earthTex, roughness: 0.6, emissive: new THREE.Color('#3a7fd0'), emissiveIntensity: 0.15 }), false, false); earth.add(earthBall);
const halo = new THREE.Mesh(new THREE.SphereGeometry(1.08, 48, 24), new THREE.MeshBasicMaterial({ color: '#9fd4ff', transparent: true, opacity: 0.25, side: THREE.BackSide, depthWrite: false })); earth.add(halo);
// 天上的大月亮 (奔月 / 人间视角)
const moonTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#fff1c4'; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(230,196,120,${0.3 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, 30 + r() * (h - 60), 6 + r() * 22, 0, 7); g.fill(); }
});
const bigMoon = mesh(new THREE.SphereGeometry(1, 64, 32), std('#ffffff', { map: moonTex, emissive: new THREE.Color('#ffe9a8'), emissiveIntensity: 0.75 }), false, false); scene.add(bigMoon);

// 奔月: 云海 (在 x=-200)
const cloudSet = new THREE.Group(); cloudSet.position.x = -200; scene.add(cloudSet);
{
  const r = rng(30);
  for (let i = 0; i < 34; i++) {
    const c = new THREE.Group(); c.position.set((r() - 0.5) * 9, -6 + r() * 16, -2 - r() * 7); cloudSet.add(c);
    const col = ['#ffffff', '#ffe3ee', '#e8e0ff'][i % 3];
    for (let k = 0; k < 4; k++) { const b = box(0.7 + r() * 0.8, 0.45 + r() * 0.3, 0.6 + r() * 0.4, col, 0.2); b.position.set((k - 1.5) * 0.55, r() * 0.25, r() * 0.2); c.add(b); }
  }
}
// 人间小城 (在 x=200)
const townSet = new THREE.Group(); townSet.position.x = 200; scene.add(townSet);
{
  const grass = mesh(new THREE.PlaneGeometry(60, 60), std('#5fae8a'), false, true); grass.rotation.x = -Math.PI / 2; townSet.add(grass);
  const r = rng(44), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'];
  const winMat = std('#fff1a8', { emissive: new THREE.Color('#ffd25a'), emissiveIntensity: 0.9 });
  for (let i = 0; i < 16; i++) {
    const x = -7 + (i % 8) * 2 + r() * 0.4, z = -1.5 - Math.floor(i / 8) * 2.6 - r(), hgt = 1.2 + r() * 2.2;
    const b = box(1.5, hgt, 1.4, cols[i % 6], 0.06); b.position.set(x, hgt / 2, z); townSet.add(b);
    const rf = mesh(new THREE.ConeGeometry(1.15, 0.7, 4), std(['#e8587e', '#8464c4', '#f0782d'][i % 3])); rf.rotation.y = Math.PI / 4; rf.position.set(x, hgt + 0.35, z); townSet.add(rf);
    for (let wy = 0.5; wy < hgt - 0.3; wy += 0.6) for (const wx of [-0.35, 0.35]) { const wn = mesh(rbox(0.3, 0.32, 0.04, 0.03), winMat, false, false); wn.position.set(x + wx, wy, z + 0.71); townSet.add(wn); }
  }
}
// 科普 / 结尾舞台 + 光芒
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const raysTex = canvasTex(1024, 1024, (g) => { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(255,236,190,0.8)' : 'rgba(255,200,215,0.5)';
  g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + 900 * Math.cos(a), 512 + 900 * Math.sin(a)); g.lineTo(512 + 900 * Math.cos(a + 0.14), 512 + 900 * Math.sin(a + 0.14)); g.fill(); } });
const rays = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: raysTex, transparent: true, depthWrite: false })); rays.position.set(0, 2, -10); scene.add(rays);

// ------------------------------------------------------------------ 角色: 嫦娥 (银白麻花辫 + 白色古装长裙 + 粉色披帛) / 白猫 / 玉兔
const cat = makeCat(CAT_SILVER); scene.add(cat.root);
const chang = makeBraidGirl(GIRL_CHANGE); scene.add(chang.root);
// 披帛: 从两肩垂下的飘带链, 一直飘
const ribbons = [];
{
  const mats = [std('#ffb3cf', { side: THREE.DoubleSide }), std('#ffd0e1', { side: THREE.DoubleSide })];
  for (const sx of [-1, 1]) {
    const root = new THREE.Group(); root.position.set(sx * 0.52, 2.05, -0.12); chang.root.add(root);
    let p = root; const segs = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Group(); s.position.y = i ? 0.2 : 0; p.add(s); p = s; segs.push(s);
      const m = mesh(rbox(0.16, 0.23, 0.03, 0.012), mats[i % 2]); m.position.y = 0.1; s.add(m);
    }
    ribbons.push({ root, segs, sx });
  }
}
function updRibbons(t, fly = 0) {
  ribbons.forEach(({ root, segs, sx }, k) => {
    root.rotation.set(Math.PI - 0.45 - 0.35 * fly + 0.08 * Math.sin(t * 2 + k), 0, sx * (-0.1 - 0.3 * fly));
    segs.forEach((s, j) => { if (!j) return;
      s.rotation.x = (0.1 + 0.12 * fly) * Math.sin(t * (2.4 + 3 * fly) - j * 0.55 + k) - 0.04;
      s.rotation.z = sx * (0.06 + 0.1 * fly) * Math.sin(t * (1.9 + 2 * fly) - j * 0.5 + k * 2); });
  });
}
// 玉兔
const rabbit = new THREE.Group(); scene.add(rabbit);
const rabbitEars = [];
const rabbitHead = new THREE.Group();
{
  const wht = std('#ffffff'), pnk = std('#ffb6cc');
  const b = box(0.7, 0.62, 0.62, wht, 0.15); b.position.y = 0.42; rabbit.add(b);
  rabbitHead.position.y = 0.95; rabbit.add(rabbitHead);
  const hd = box(0.62, 0.55, 0.55, wht, 0.14); rabbitHead.add(hd);
  for (const sx of [-1, 1]) {
    const ep = new THREE.Group(); ep.position.set(sx * 0.15, 0.25, 0); rabbitHead.add(ep);
    const e = box(0.15, 0.6, 0.1, wht, 0.06); e.position.y = 0.3; ep.add(e);
    const ei = box(0.08, 0.45, 0.02, pnk, 0.02); ei.position.set(0, 0.3, 0.05); ep.add(ei);
    rabbitEars.push(ep);
    const eye = box(0.09, 0.11, 0.02, '#2a1a22', 0.02); eye.position.set(sx * 0.14, 0.04, 0.28); rabbitHead.add(eye);
    const ch = box(0.1, 0.05, 0.02, pnk, 0.02); ch.position.set(sx * 0.2, -0.08, 0.28); rabbitHead.add(ch);
  }
  const ns = box(0.08, 0.06, 0.03, '#ff7fa8', 0.02); ns.position.set(0, -0.06, 0.29); rabbitHead.add(ns);
  const tail = mesh(new THREE.SphereGeometry(0.14, 12, 8), wht); tail.position.set(0, 0.35, -0.33); rabbit.add(tail);
  const pe = box(0.1, 0.9, 0.1, '#fff6e6', 0.04); pe.position.set(0.42, 0.65, 0.2); pe.rotation.z = -0.2; rabbit.add(pe);
  rabbit.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
function updRabbit(t, o = {}) {
  rabbit.visible = true;
  rabbit.position.y = (o.y || 0) + Math.abs(Math.sin(t * 4)) * (o.hop ?? 0.08);
  rabbitHead.rotation.set(0, 0.3 * Math.sin(t * 1.2), (o.tilt || 0) + 0.08 * Math.sin(t * 1.7));
  rabbitEars.forEach((e, i) => { e.rotation.set(-0.15 + 0.1 * Math.sin(t * 3 + i), 0, (i ? -1 : 1) * (0.1 + (o.droop || 0) * 1.1) + 0.06 * Math.sin(t * 2.2 + i)); });
}

const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const stars = makeSparkles(140, [30, 16, 24], '#fff6d0', 1.0, 7, 0.05); scene.add(stars);
const petals = makeSparkles(70, [14, 9, 12], '#ffcf3a', 1.2, 11, -0.35); scene.add(petals);
const burst = makeSparkles(120, [3, 4, 3], '#ffd23f', 1.5, 13, -1.6); scene.add(burst);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function shadowed(fn) { ctx.save(); ctx.shadowColor = 'rgba(40,20,60,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; fn(); ctx.restore(); }
// 标签: 白色圆角卡片 + 左边一个彩色小圆点, 深紫字
function pill(s, x, y, size, accent = PINK, fg = INK, age = 1) {
  if (age < 0) return;
  const k = back(age / 0.4, 1.2); size = Math.max(4, size * k); y += 4 * Math.sin(age * 2.5);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.9;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  shadowed(() => { ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); ctx.fill(); });
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x - w / 2 + size * 0.75, y, size * 0.22, 0, 7); ctx.fill();
  txt(s, x + size * 0.3, y + 2, size, fg);
}
// 拟声词: 奶油色字 + 深紫描边
function pop(s, x, y, size, col, age, stroke = INK) { if (age < 0) return; txt(s, x, y + 4 * Math.sin(age * 3), Math.max(4, size * back(age / 0.35, 1.2)), col === '#ffe14a' ? CREAM : col, stroke, 9); }
function bubble(s, x, y, size, age, fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.4, 1.2); size *= k; y += 4 * Math.sin(age * 2.5);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, hh = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  shadowed(() => {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - hh / 2, w, hh, hh * 0.45); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 14 * k, y + hh / 2 - 2); ctx.lineTo(x, y + hh / 2 + 24 * k); ctx.lineTo(x + 16 * k, y + hh / 2 - 2); ctx.fill(); });
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {   // 左侧仪表盘: 半透明圆角面板
  const [, name, s0, s1, , , job, loss] = sc;
  if (!job) return;
  const isT = name === 'twist', ok = isT && lt > 2.6;
  const v = isT ? (lt < 2.6 ? 99 : 100) : Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 30, y = 470;
  ctx.font = `29px ${FONT}`; const pw = Math.max(330, 50 + Math.max(ctx.measureText(`猫的新工作：${job}`).width, ctx.measureText(`月宫损失：${loss}`).width));
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(x - 6, y - 10, pw, 318, 28); ctx.fill();
  txt(ok ? '温暖值' : '月宫混乱值', x + 22, y + 34, 40, GOLDT, null, 0, 'left');
  const kick = isT ? Math.max(0, lt - 2.6) : lt;
  const ns = 96 * (0.82 + 0.18 * back(kick / 0.45, 1.2));
  txt(String(v), x + 22, y + 118, ns, ok ? '#ffd0e0' : CREAM, null, 0, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + 30 + w, y + 132, 40, CREAM, null, 0, 'left');
  [`猫的新工作：${job}`, `月宫损失：${loss}`].forEach((l, i) => txt(l, x + 22, y + 196 + i * 40, 29, CREAM, null, 0, 'left'));
  ctx.fillStyle = ok ? MINT : ROSE; ctx.beginPath(); ctx.roundRect(x + 22, y + 262, 200, 40, 20); ctx.fill();
  txt(ok ? '终于抱到了' : '+1 月宫事故', x + 122, y + 283, 26, '#fff');
}
function drawCaption(sc, lt) {   // 底部字幕: 半透明面板, 第一行金色小标题, 第二行奶油色大字, 下面一行英文
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const sizes = lines.map((_, i) => (lines.length > 1 && i === 0 ? 52 : 62));
  sizes.forEach((fs, i) => { ctx.font = `${fs}px ${FONT}`; while (ctx.measureText(lines[i]).width > 960) { fs -= 2; ctx.font = `${fs}px ${FONT}`; } sizes[i] = fs; });
  let ew = 27; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 960) { ew--; ctx.font = `${ew}px ${FONT}`; }
  const gap = 80, top = 1440, hgt = 70 + lines.length * gap + 30;
  const a = smooth(lt / 0.35);
  ctx.globalAlpha = a; ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(40, top, W - 80, hgt, 34); ctx.fill(); ctx.globalAlpha = 1;
  lines.forEach((l, i) => { const u = smooth((lt - 0.1 - i * 0.25) / 0.4); if (u <= 0) return;
    ctx.globalAlpha = u; txt(l, 540, top + 66 + i * gap + (1 - u) * 16, sizes[i], lines.length > 1 && i === 0 ? GOLDT : CREAM); ctx.globalAlpha = 1; });
  const ue = smooth((lt - 0.5) / 0.4);
  if (ue > 0) { ctx.globalAlpha = ue; txt(en, 540, top + hgt - 38, ew, '#e6dcf7'); ctx.globalAlpha = 1; }
}

// ------------------------------------------------------------------ 姿势工具
const drop = (lt, h = 5) => (1 - bounce(lt / 0.7)) * h;
// 猫在嫦娥怀里 (横抱在胸前, 头朝向镜头那侧)
function armsPos() { chang.root.updateMatrixWorld(true); return chang.root.localToWorld(V(-0.12, 1.5, 0.78)); }
function headPos() { chang.root.updateMatrixWorld(true); return chang.root.localToWorld(V(0, 3.62, -0.08)); }
function placeCat(p, yaw, s) { cat.root.position.copy(p); cat.root.rotation.set(0, yaw, 0); cat.root.scale.setScalar(s); }
function catInArms(yawOff = 0) { placeCat(armsPos(), chang.root.rotation.y + Math.PI / 2 + yawOff, 0.5); }

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);

function setup(name, lt, dur, gt) {
  moonSet.visible = true; cloudSet.visible = false; townSet.visible = false; stage.visible = false; rays.visible = false;
  cat.root.visible = false; chang.root.visible = false; rabbit.visible = false; earth.visible = true; bigMoon.visible = false;
  bowl.visible = false; pills.forEach(p => p.visible = false); hearts.forEach(h => h.visible = false); burst.visible = false;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1); cat.bodyPivot.rotation.set(0, 0, 0);
  chang.root.position.set(0, 0, 0); chang.root.rotation.set(0, 0, 0);
  crown.forEach(c => { c.g.visible = true; c.g.position.copy(c.base); });
  lanterns.forEach((l, k) => { l.rotation.z = 0; l.position.y = 2.2; });
  tree.rotation.set(0, 0, 0); tree.visible = true; table.visible = name === 'pound';
  earth.position.set(-3.5, 5.6, -16); earth.scale.setScalar(1.8); earth.rotation.set(0.3, gt * 0.1, 0.2);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c9a6d6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); warm.intensity = 0;
  setSky('#5b4bb8', '#f2a9d0');
  stars.visible = true; petals.visible = true;
  let camPos = [0, 2.6, 12], camTgt = [0, 1.6, 0];
  switch (name) {
    case 'title': {   // 嫦娥抱着扭来扭去的猫, 玉兔在旁边: 那我呢?
      chang.root.position.set(-0.55, 0, 0.6); chang.root.rotation.y = 0.25;
      chang.update(lt, { hug: 1, headYaw: 0.25, headTilt: 0.1 }); updRibbons(gt);
      catInArms(); cat.root.rotation.z = 0.25 * Math.sin(lt * 9);
      cat.update(gt, { walk: 1, mouth: 'o', yaw: -0.9 + 0.3 * Math.sin(lt * 7), ears: 0.6, look: 0.6 });
      rabbit.position.set(1.35, 0, 1.0); rabbit.rotation.y = -0.5; updRabbit(gt, { droop: smooth((lt - 1.2) / 0.6) });
      L(() => { const [x, y] = proj(rabbit, [0, 2.0, 0]); bubble('那我呢？', x, y, 40, lt - 1.4); });
      camPos = [0, 2.6, 14.5]; camTgt = [0.1, 2.6, 0];
      break;
    }
    case 'fly': {     // 奔月: 往上飞, 猫挣脱怀抱, 跳到头顶坐着
      moonSet.visible = false; cloudSet.visible = true; petals.visible = false;
      setSky('#6a58c8', '#ffb7a8', 'fly');
      const Y = lt * 0.9;
      chang.root.position.set(-200, Y, 0); chang.root.rotation.y = 0.15;
      const j = smooth((lt - 0.9) / 0.5);
      chang.update(gt, { hug: 1 - smooth((lt - 0.9) / 0.3), shock: lt > 1.1 && lt < 2.0, sad: lt >= 2.0, headYaw: 0.1, headPitch: lt > 2.0 ? -0.08 : 0 });
      updRibbons(gt, 1);
      if (lt < 0.9) { catInArms(); cat.root.rotation.z = 0.3 * Math.sin(lt * 12); cat.update(gt, { walk: 1, mouth: 'o', ears: 0.8, yaw: -0.9 }); }
      else {
        const a = armsPos(), h = headPos(), p = a.clone().lerp(h, j); p.y += Math.sin(Math.PI * j) * 0.9;
        placeCat(p, chang.root.rotation.y + lerp(Math.PI / 2, 0, j), lerp(0.5, 0.42, j));
        cat.update(gt, { eyes: j >= 1 ? 'happy' : 'normal', yaw: 0.2 * Math.sin(lt * 2), tilt: 0.12 * Math.sin(lt * 2.4) });
      }
      bigMoon.visible = true; bigMoon.position.set(-197.5, 12 + Y * 0.6, -30); bigMoon.scale.setScalar(4.5);
      earth.visible = false;
      L(() => { if (lt > 0.3 && lt < 1.0) { const [x, y] = proj(cat.root, [0, 2.2, 0]); pop('不要抱！', x + 250, y - 60, 64, ORANGE, lt - 0.3); } });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pill('头顶 VIP 座位', x, y, 42, PINK, INK, lt - 1.6); });
      camPos = [-200, Y + 2.7, 11.0]; camTgt = [-200, Y + 2.6, 0];
      break;
    }
    case 'pound': {   // 猫坐在石桌上, 看着你, 把药碗慢慢推下去 (月球重力小, 掉得像慢动作)
      cat.root.position.set(0.05, 1.04, 0.45); cat.root.rotation.y = 0.5; cat.root.scale.setScalar(0.62);
      const push = smooth((lt - 0.8) / 0.5);
      cat.update(gt, { paw: lt > 0.7 && lt < 1.5 ? Math.sin(Math.PI * clamp((lt - 0.7) / 0.8)) : 0, yaw: -0.5, look: 0.8, mouth: lt > 1.6 ? 'w' : 'flat' });
      // 药碗: 被推到桌边 → 慢慢掉落 (1/6 g) → 落地弹一下
      bowl.visible = true;
      const fall = clamp((lt - 1.3) / 1.6), y0 = 1.19;
      const fy = fall < 0.82 ? y0 - (y0 - 0.15) * (fall / 0.82) ** 2 : 0.15 + 0.25 * Math.sin(Math.PI * (fall - 0.82) / 0.18);
      bowl.position.set(lerp(0.55, 1.3, push) + 0.35 * fall, lt < 1.3 ? y0 : fy, 0.55);
      bowl.rotation.set(0, 0, -fall * 2.6);
      pills.forEach((p, i) => { p.visible = lt > 1.5; const u = clamp((lt - 1.5) / 2.0); p.position.set(bowl.position.x + Math.sin(i * 1.7) * u * 1.2, 0.2 + Math.sin(Math.PI * clamp(u * 1.2)) * (0.6 + 0.3 * (i % 3)), 0.55 + Math.cos(i * 2.3) * u * 0.8); });
      chang.root.position.set(-1.25, 0, -1.3); chang.root.rotation.y = 0.45;
      chang.update(gt, { shock: lt > 1.4, reach: lt > 1.6, headYaw: 0.5 }); updRibbons(gt);
      L(() => pill('月球重力≈地球的1/6 → 掉得像慢动作', 540, 1260, 38, LAV, INK, lt - 1.7));
      L(() => { const [x, y] = proj(chang.root, [0, 3.7, 0]); bubble('我的仙药！', x, y, 40, lt - 1.6); });
      camPos = [1.0, 2.6, 10.5]; camTgt = [0.8, 1.6, 0.2];
      break;
    }
    case 'tree': {    // 猫站起来挠桂花树, 树冠一块块消失, 金色桂花爆炸
      cat.root.position.set(0.55, 0, -0.9); cat.root.rotation.y = Math.PI / 2 - 0.35; cat.root.scale.setScalar(0.75);
      cat.update(gt, { knead: 1.8, yaw: -0.9, look: 0.7, ears: 0.2 });
      cat.bodyPivot.rotation.x = -0.75;
      const bald = smooth((lt - 0.4) / 2.4);
      tree.rotation.z = 0.04 * Math.sin(gt * 30) * (lt > 0.3 ? 1 : 0);
      crown.forEach(c => { const gone = c.ord < bald; c.g.visible = !gone || (c.ord > bald - 0.08); if (c.ord < bald) c.g.position.y = c.base.y - (bald - c.ord) * 12; });
      burst.visible = lt > 0.3; burst.position.set(1.3, 2.0, -1.4);
      chang.root.position.set(-1.7, 0, 0.5); chang.root.rotation.y = 0.5;
      chang.update(gt, { shock: lt > 0.8 && lt < 2.6, laugh: lt >= 2.6, headYaw: 0.4 }); updRibbons(gt);
      L(() => { const [x, y] = projW(1.3, 4.2, -1.4); pop('刺啦刺啦', x, y, 64, ORANGE, lt - 0.4); });
      L(() => pill('吴刚：我砍了几千年……', 640, 330, 40, LAV, INK, lt - 1.8));
      camPos = [0.1, 2.8, 12.5]; camTgt = [0.1, 2.3, -0.8];
      break;
    }
    case 'sleep': {   // 人间仰望: 月亮缺了一块, 原来是猫趴在上面睡
      moonSet.visible = false; townSet.visible = true; petals.visible = false; earth.visible = false;
      setSky('#3f3a9a', '#c98ad8', 'sleep'); hemi.intensity = 1.1; hemi.color.set('#d8d0ff'); sun.intensity = 0.8; sun.color.set('#c8d4ff');
      bigMoon.visible = true; bigMoon.position.set(200, 8.2, -16); bigMoon.scale.setScalar(3.2);
      placeCat(V(201.0, 8.6, -14.2), -0.5, 1.55);
      cat.update(gt, { eyes: 'sleep', mouth: 'w', yaw: 0.2, tilt: 0.25 });
      cat.bodyPivot.scale.y *= 1 + 0.04 * Math.sin(gt * 2.0);
      L(() => pop('天狗吃月亮了？！', 540, 1170, 64, CREAM, lt - 0.5, INK));
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); for (let k = 0; k < 3; k++) { const u = (lt * 0.7 + k / 3) % 1; txt('Z', x + 40 + u * 120, y - u * 200, 50 + 30 * u, `rgba(255,255,255,${1 - u})`, INK, 6); } });
      L(() => pill('不，是猫在睡觉', 540, 1290, 46, PINK, INK, lt - 1.8));
      camPos = [200, 1.4, 9.5]; camTgt = [200, 6.4, -10];
      break;
    }
    case 'zoom': {    // 凌晨3点: 猫在月面来回狂奔, 嫦娥困得睁不开眼, 灯笼被撞得乱晃
      setSky('#2f2c80', '#8a6ad0', 'zoom'); hemi.intensity = 1.2; hemi.color.set('#cfd0ff'); sun.intensity = 1.1; sun.color.set('#c8d4ff');
      tree.visible = false;
      const ph = lt * 2.6, dir = Math.cos(ph) >= 0 ? 1 : -1;
      const cx = 1.35 * Math.sin(ph), cz = 1.9 + 0.3 * Math.sin(ph * 2);
      cat.root.position.set(cx, Math.abs(Math.sin(lt * 9)) * 0.45, cz); cat.root.rotation.set(0, dir * Math.PI / 2, -dir * 0.15); cat.root.scale.setScalar(0.62);
      cat.update(gt * 2.2, { walk: 2.2, ears: 0.7, eyes: 'normal', look: dir * 0.8, yaw: -dir * 0.5 });
      chang.root.position.set(-0.6, 0, -1.6); chang.root.rotation.y = 0.3;
      chang.update(gt, { sleepy: true, headTilt: 0.25 + 0.1 * Math.sin(gt * 1.5), headPitch: -0.12 }); updRibbons(gt);
      lanterns.forEach((l, k) => { l.rotation.z = 0.5 * Math.sin(gt * 7 + k * 2); });
      L(() => { const [x, y] = proj(cat.root, [0, 0.8, 0]);   // 速度线
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        for (let k = 0; k < 4; k++) { const yy = y - 40 + k * 28, x0 = x - dir * (175 + k * 14); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 - dir * (90 + 30 * Math.sin(gt * 20 + k)), yy); ctx.stroke(); } });
      L(() => { const [x, y] = proj(chang.root, [0, 4.6, 0]); bubble('zzz……又来了', x, y, 38, lt - 1.2); });
      L(() => pill('凌晨3点：猫的“疯跑时间”', 540, 1375, 40, LAV, INK, lt - 1.9));
      camPos = [0.2, 2.6, 11.5]; camTgt = [0, 1.8, 0];
      break;
    }
    case 'earth': {   // 高潮: 猫一爪一爪拍地球, 地球晃, 嫦娥冲过来
      setSky('#4b3da8', '#f29ac8', 'earth'); tree.visible = false;
      const pats = [0.7, 1.4, 2.0, 2.45, 2.8, 3.1, 3.35];
      let wob = 0, paw = 0;
      for (const p of pats) { const u = lt - p; if (u > 0) { wob += Math.exp(-u * 3) * Math.sin(u * 14) * 0.35; } if (u > -0.18 && u < 0.12) paw = Math.max(paw, 1 - Math.abs(u + 0.03) / 0.15); }
      earth.position.set(0.15 - wob * 0.6, 3.75 + 0.2 * Math.abs(wob), -1.4); earth.scale.setScalar(1.0); earth.rotation.set(0.3, gt * 0.2 + lt * 0.8, wob * 0.6);
      cat.root.position.set(0.6, 0, 0.3); cat.root.rotation.y = -1.3; cat.root.scale.setScalar(0.85);
      cat.update(gt, { paw: clamp(paw), yaw: lt > 1.7 && lt < 2.3 ? 0.95 : 0.1, look: lt > 1.7 && lt < 2.3 ? 1 : -0.8, lookY: lt > 1.7 && lt < 2.3 ? 0 : -0.8, pitch: lt > 1.7 && lt < 2.3 ? 0 : -0.45, ears: 0.3 });
      cat.bodyPivot.rotation.x = -0.35;
      L(() => { if (lt < 0.4) return; const [x, y] = proj(earth, [0, 0, 0]); const s = 190 + 14 * Math.sin(gt * 10);
        ctx.strokeStyle = ROSE; ctx.lineWidth = 9;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(x + sx * s, y + sy * s * 0.6); ctx.lineTo(x + sx * s, y + sy * s); ctx.lineTo(x + sx * s * 0.6, y + sy * s); ctx.stroke(); }
        pill('目标：蓝色大毛线球', x, y - s - 50, 40, ROSE, INK, lt - 0.5); });
      L(() => { if (lt > 1.8 && lt < 2.4) { const [x, y] = proj(cat.root, [0, 2.3, 0]); bubble('就碰一下', x, y, 40, lt - 1.8, ORANGE); } });
      L(() => bubble('嫦娥（画外）：住手！！', 640, 1300, 44, lt - 3.0, ROSE));
      camPos = [0.65, 2.0, 11.5]; camTgt = [0.35, 2.3, -0.3];
      break;
    }
    case 'why': {     // 科普台: 紫色舞台
      moonSet.visible = false; stage.visible = true; stageCol('#c7b2f0', 'why'); earth.visible = false; petals.visible = false;
      setSky('#a98ae0', '#d8c6f6', 'why');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['推东西：试试“猎物”会不会动', '爱待高处：看得远，更安心', '白天狂睡：清晨和黄昏才最精神', '半夜疯跑：精力没用完，在练习打猎', '月亮缺一块：真相是太阳照的角度']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 104, 38, [PINK, SKY, ORANGE, LAV, GOLD][i], INK, lt - 0.3 - i * 0.6)));
      camPos = [0, 2.0, 9.4]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'twist': {   // 反转: 嫦娥一个人望着地球, 猫走过来, 自己跳进她怀里
      setSky('#3c3790', '#b98ad8', 'twist'); petals.visible = true;
      const warmK = smooth((lt - 2.6) / 1.2);
      hemi.color.set(new THREE.Color('#c4c8ff').lerp(new THREE.Color('#ffe0cc'), warmK)); hemi.intensity = lerp(1.15, 1.5, warmK);
      sun.intensity = lerp(1.2, 2.0, warmK); sun.color.set(new THREE.Color('#c8d4ff').lerp(new THREE.Color('#ffe2c4'), warmK));
      earth.position.set(-2.6, 4.6, -12); earth.scale.setScalar(1.7);
      chang.root.position.set(-0.4, 0, 1.2); chang.root.rotation.y = 0.35;
      const hug = smooth((lt - 2.2) / 0.5);
      chang.update(gt, { sad: lt < 2.4, happy: lt > 2.7, hug, headYaw: lt < 2.0 ? -0.55 : lerp(-0.55, 0.25, smooth((lt - 2.0) / 0.5)), headPitch: lt < 2.0 ? -0.12 : 0, headTilt: lt > 2.7 ? 0.14 : 0, look: lt < 2.0 ? -0.8 : 0.2 });
      updRibbons(gt);
      if (lt < 1.6) {    // 猫走过来
        const w = smooth(lt / 1.6);
        placeCat(V(lerp(2.6, 1.3, w), 0, lerp(2.2, 1.8, w)), -1.1, 0.75);
        cat.update(gt, { walk: w < 1 ? 1 : 0, yaw: 0.3, look: -0.6 });
      } else {           // 一跳, 落进怀里 → 踩奶 + 呼噜
        const j = smooth((lt - 1.6) / 0.7), a = armsPos(), p = V(1.3, 0, 1.8).lerp(a, j); p.y += Math.sin(Math.PI * j) * 1.0;
        placeCat(p, lerp(-1.1, chang.root.rotation.y + Math.PI / 2, j), lerp(0.75, 0.5, j));
        cat.update(gt, { eyes: lt > 2.5 ? 'happy' : 'normal', knead: lt > 2.6 ? 0.7 : 0, yaw: lt > 2.4 ? -1.0 : 0, tilt: 0.15 });
      }
      if (lt > 2.6) { warm.intensity = 0.4 * warmK; warm.position.copy(armsPos()).add(V(0, 0.4, 0.8));
        hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 2.6) * 0.35 + i / 16) % 1; h.position.set(-0.3 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.6, 1.5 + Math.cos(i) * 0.5); h.scale.setScalar((0.32 * Math.sin(Math.PI * u) + 0.01) * warmK); }); }
      L(() => { const [x, y] = proj(cat.root, [0, 1.8, 0]); if (lt > 2.9) pop('呼噜呼噜～', x + 150, y - 150, 54, ORANGE, lt - 2.9); });
      L(() => pill('猫的体温约38.5℃，比人暖一点', 540, 1260, 40, '#f08a5d', INK, lt - 3.6));
      camPos = [0.4, 2.6, lerp(12.5, 10.0, smooth(lt / dur))]; camTgt = [0.1, 2.3, 1.0];
      break;
    }
    case 'end': {
      moonSet.visible = false; stage.visible = true; rays.visible = true; stageCol('#f9b6cd', 'end'); earth.visible = false;
      setSky('#f597bc', '#ffe0ea', 'end'); rays.rotation.z = gt * 0.15;
      chang.root.position.set(-0.2, 0, 0); chang.root.rotation.y = 0.2;
      chang.update(gt, { happy: true, hug: 1, headTilt: 0.12, hop: 0.25 }); updRibbons(gt);
      catInArms(); cat.update(gt, { eyes: 'happy', knead: 0.5, yaw: -1.0, tilt: 0.15 });
      rabbit.position.set(1.35, 0, 0.8); rabbit.rotation.y = -0.45; updRabbit(gt, { hop: 0.25 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.5 + u * 4.5, 0.4 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.0, 11.5]; camTgt = [0, 2.75, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { earth: 0.025 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  const f = dur / sc[8], ls = lt / f;   // 放慢: 场景里的动作按设计时间轴走
  labels = [];
  const { camPos, camTgt } = setup(name, ls, sc[8], gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 高潮段震屏
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) * (name === 'earth' ? 1 + 3 * smooth((ls - 1.8) / 1.5) : 1);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.15 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sun.target.position.set(camTgt[0], 0, camTgt[2]); sun.position.set(camTgt[0] + 4, 9, camTgt[2] + 6);
  stars.position.set(camTgt[0], camTgt[1] - 4, camTgt[2] - 6); petals.position.set(camTgt[0], camTgt[1] - 3, camTgt[2]);
  for (const s of [stars, petals, burst]) s.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
    shadowed(() => { ctx.fillStyle = 'rgba(255,252,246,0.96)'; ctx.beginPath(); ctx.roundRect(-410, -170, 820, 370, 40); ctx.fill(); });
    txt('假如嫦娥抱的', 0, -90, 70, INK); txt('不是玉兔，而是猫', 0, 10, 88, ROSE);
    const u = smooth((lt - 0.6) / 0.5); ctx.globalAlpha = u; txt('会发生什么？', 0, 120 + (1 - u) * 12, 56, LAV); ctx.globalAlpha = 1; ctx.restore();
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('有猫的地方', 540, 460, 88, CREAM, '#9c3d6a', 12);
    txt('就不叫广寒宫', 540, 580, 88, CREAM, '#9c3d6a', 12);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.5);
    shadowed(() => { ctx.fillStyle = 'rgba(255,252,246,0.95)'; ctx.beginPath(); ctx.roundRect(170, 1470, 740, 200, 36); ctx.fill(); });
    txt('你家猫让你抱吗？', 540, 1530, 56, INK);
    txt('评论区告诉我 ↓', 540, 1612, 50, ROSE);
    ctx.globalAlpha = 1;
  }
  if (!(name === 'fly' && lt < 1.25)) drawHUD(sc, ls, sc[8]);
  if (name === 'fly') {   // 开头不停顿: 题目先在中间大大弹出, 1 秒内缩到顶部变成小标题, 剧情同时进行; 第一段结束前淡出
    const a = smooth(lt / 0.2) * (1 - smooth((lt - dur + 0.6) / 0.5)), k = smooth((lt - 0.8) / 0.45);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.translate(540, lerp(560, 166, k)); const sc_ = lerp(1.3, 1, k) * (0.6 + 0.4 * back(lt / 0.3, 1.2)); ctx.scale(sc_, sc_);
      ctx.font = `50px ${FONT}`; const t1 = '假如嫦娥抱的', t2 = '不是玉兔，而是猫';
      const w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width, w = w1 + w2 + 70;
      shadowed(() => { ctx.fillStyle = 'rgba(255,252,246,0.96)'; ctx.beginPath(); ctx.roundRect(-w / 2, -46, w, 92, 46); ctx.fill(); });
      txt(t1, -w / 2 + 35, 2, 50, INK, null, 0, 'left'); txt(t2, -w / 2 + 35 + w1, 2, 50, ROSE, null, 0, 'left'); ctx.restore(); }
  }
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
