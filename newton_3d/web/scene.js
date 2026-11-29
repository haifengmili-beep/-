// 《假如让牛顿做动画》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeNewton, makeApple, makeFish } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 准确度起, 准确度止, 字幕, 英文, 新规则, 副作用, 牌子]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', 'F = ma'],
  [3.4, 'hover', 0, 15, '第1条：不许在空中停一下\n想奔向你？先掉下去', 'Rule 1: No hanging in mid-air. Run toward you? Fall first.', '不许悬空', '来不及往下看', 'g ≈ 9.8 m/s²'],
  [3.4, 'inertia', 15, 30, '第2条：惯性\n冲向你，却刹不住滑过了头', 'Rule 2: Inertia. It dashes to you and slides right past.', '惯性', '刹不住车', '第一定律'],
  [3.4, 'fma', 30, 45, '第3条：F = ma\n挡路的大铁球，太重推不动', 'Rule 3: F = ma. Same push, but the heavy ball in the way barely moves.', '力 = 质量 × 加速度', '大球推不动', 'F = ma'],
  [3.4, 'action', 45, 58, '第4条：你推它，它也推你\n想靠近你，反而被推远了', 'Rule 4: Push something and it pushes back. Closer to you? Farther away.', '反作用力', '推箱子自己后退', '作用 = 反作用'],
  [3.4, 'jump', 58, 72, '第5条：跳起来就是抛物线\n身体能扭，路线改不了', 'Rule 5: Every jump is a parabola. The body can twist, the path cannot.', '抛物线', '空中不能拐弯', 'y = vt - ½gt²'],
  [3.6, 'gravity', 72, 86, '第6条：万有引力\n任何两个东西都互相吸引', 'Rule 6: Universal gravitation. Any two objects attract each other.', '万有引力', '苹果砸头', 'F = GMm / r²'],
  [3.8, 'engine', 86, 100, '全屋开启物理引擎！\n每个球都一次比一次弹得低', 'Physics engine ON! Every ball bounces a little lower each time.', '全屋物理', '眼睛不够用了', 'F = ma !!!'],
  [4.6, 'why', 0, 0, '动画师不是不懂物理\n是先学会了，再故意夸张', 'Animators know physics. They learn it first, then exaggerate on purpose.', '', '', '1687'],
  [6.0, 'back', 100, 99, '牛顿亲手禁止的“悬空”\n这一次，他批准了', 'The mid-air float Newton banned himself — this once, he allowed it.', '第1条暂停一次', '心软了', '第1条 暂停 ✓'],
  [3.6, 'end', 0, 0, '', '', '', '', '爱 > 引力'],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['猫：我只想去找主人', '牛顿：都给我按公式来', '球怎么越弹越低', '苹果又砸了', '猫：我太难了', '物理老师狂喜', 'F=ma!!!', '+1',
  '涨知识了', '这才是真·物理引擎', '牛顿摆好治愈', '哈哈哈哈哈', 'awsl', '我家猫也刹不住', '惯性实锤'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e';
const G_ = 8.0;   // 场景里的重力加速度 (场景单位/秒²)

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 900);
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
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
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
let curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
  const floor = mesh(new THREE.PlaneGeometry(22, 22), std('#ffffff', { map: plank, roughness: 0.45 }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(22, 10), std('#f2a7c3'), false, true); backW.position.set(0, 5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w_ = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); w_.rotation.y = -sx * Math.PI / 2; w_.position.set(sx * 5.2, 5, 3.6); room.add(w_); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(0.6, 3.4, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0.6, 4.4], [2.9, 0.16, 0.6, 2.4], [0.16, 2.1, -0.8, 3.4], [0.16, 2.1, 2.0, 3.4], [0.1, 1.9, 0.6, 3.4]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-1.15, 2.35]) { const c = box(0.5, 2.6, 0.08, '#fff1a8', 0.04); c.position.set(x, 3.3, -3.25); room.add(c); curtains.push(c); }
  // 墙上挂着“牛顿三定律”海报
  const poster = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8464c4'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#42263f'; g.font = `34px ${FONT}`; g.textAlign = 'center'; g.fillText('三大定律', w / 2, 60);
    g.font = `30px ${FONT}`; ['① 惯性', '② F = ma', '③ 反作用'].forEach((s, i) => g.fillText(s, w / 2, 130 + i * 60));
    g.fillStyle = '#ee3b48'; g.beginPath(); g.arc(w / 2, 290, 14, 0, 7); g.fill();
  });
  const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.12), new THREE.MeshStandardMaterial({ map: poster })); pst.position.set(-2.6, 3.3, -3.38); room.add(pst);
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.1, sofaM, 0.12); sb.position.set(-3.6, 0.45, -2.6); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-3.6, 1.2, -3.05); room.add(sr);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.6, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.48 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.3, 0.015, 1.4); room.add(rug);
}
// 桌子 (悬空 / 牛顿摆)
const TABLE_Y = 1.25;
const table = new THREE.Group(); table.position.set(-1.4, 0, -0.8); room.add(table);
{
  const top = box(2.4, 0.14, 1.4, '#c98b5e', 0.05); top.position.y = TABLE_Y - 0.07; table.add(top);
  for (const [x, z] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]]) { const l = box(0.14, TABLE_Y - 0.14, 0.14, '#b07650', 0.04); l.position.set(x, (TABLE_Y - 0.14) / 2, z); table.add(l); }
}
const EDGE_X = table.position.x + 1.2;
// 猫爬架 (跳跃)
const TREE_Y = 2.3, TREE_X = 2.4, TREE_Z = -1.6;
const catTree = new THREE.Group(); catTree.position.set(TREE_X, 0, TREE_Z); room.add(catTree);
{
  const p = mesh(new THREE.CylinderGeometry(0.16, 0.16, TREE_Y, 16), std('#b98252')); p.position.y = TREE_Y / 2; catTree.add(p);
  const p2 = mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 16), std('#b98252')); p2.position.set(0.7, 0.55, 0.2); catTree.add(p2);
  const pl = box(1.9, 0.18, 1.5, '#c9b3f0', 0.06); pl.position.y = TREE_Y - 0.09; catTree.add(pl);
  const pl2 = box(1.0, 0.16, 0.9, '#f6cf78', 0.06); pl2.position.set(0.7, 1.12, 0.2); catTree.add(pl2);
  const bs = box(2.0, 0.14, 1.6, '#c9b3f0', 0.05); bs.position.y = 0.07; catTree.add(bs);
}
// 食盆
const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(0.9, 0.1, 1.5); room.add(bowl);
const kib = box(0.5, 0.08, 0.5, '#e8a060', 0.04); kib.position.set(0.9, 0.2, 1.5); room.add(kib);
// 小球 / 大铁球
const lightBall = mesh(new THREE.SphereGeometry(0.2, 32, 20), std('#f2c93a', { roughness: 0.5 })); room.add(lightBall);
const heavyBall = mesh(new THREE.SphereGeometry(0.55, 40, 24), std('#6c7890', { roughness: 0.3, metalness: 0.6 })); room.add(heavyBall);
// 滑板 + 纸箱
const board = new THREE.Group(); room.add(board);
{
  const d = box(1.9, 0.08, 0.8, '#ff7aa6', 0.04); d.position.y = 0.17; board.add(d);
  for (const [x, z] of [[-0.65, -0.32], [0.65, -0.32], [-0.65, 0.32], [0.65, 0.32]]) {
    const w_ = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), std('#ffe14a')); w_.rotation.x = Math.PI / 2; w_.position.set(x, 0.08, z); board.add(w_);
  }
}
const crate = new THREE.Group(); room.add(crate);
{ const b = box(1.0, 1.0, 1.0, '#d9a066', 0.05); b.position.y = 0.5; crate.add(b); const t = box(1.02, 0.14, 0.3, '#f0d28c', 0.02); t.position.y = 1.0; crate.add(t); }
// 牛顿摆
const cradle = new THREE.Group(); room.add(cradle);
const cradleBalls = [];
{
  const steel = std('#d8dde8', { metalness: 0.9, roughness: 0.2 });
  for (const z of [-0.3, 0.3]) for (const x of [-0.55, 0.55]) { const p = box(0.05, 0.9, 0.05, steel, 0.02); p.position.set(x, 0.45, z); cradle.add(p); }
  for (const z of [-0.3, 0.3]) { const b = box(1.15, 0.05, 0.05, steel, 0.02); b.position.set(0, 0.9, z); cradle.add(b); }
  const base = box(1.3, 0.06, 0.75, '#2a2232', 0.03); base.position.y = 0.03; cradle.add(base);
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group(); piv.position.set(-0.32 + i * 0.16, 0.9, 0); cradle.add(piv);
    const b = mesh(new THREE.SphereGeometry(0.08, 20, 14), steel); b.position.y = -0.62; piv.add(b);
    for (const z of [-0.3, 0.3]) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, z), new THREE.Vector3(0, -0.6, 0)]);
      piv.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffffff' })));
    }
    cradleBalls.push(piv);
  }
}
cradle.position.set(table.position.x - 0.3, TABLE_Y, table.position.z);
// 弹跳球 (全屋物理)
const bouncy = ['#ff7aa8', '#7fd0ff', '#ffd34d', '#8be08f', '#b28cff'].map((c, i) => {
  const b = mesh(new THREE.SphereGeometry(0.22 + (i % 2) * 0.06, 28, 18), std(c, { roughness: 0.4 })); room.add(b); return b;
});
const apples = []; for (let i = 0; i < 16; i++) { const a = makeApple(); scene.add(a); apples.push(a); }

// ------------------------------------------------------------------ 户外: 苹果树花园
const garden = new THREE.Group(); scene.add(garden);
const clouds = [];
const treeApples = [];
{
  const grass = mesh(new THREE.PlaneGeometry(120, 120), std('#86cf5e'), false, true); grass.rotation.x = -Math.PI / 2; garden.add(grass);
  const path_ = mesh(new THREE.PlaneGeometry(1.6, 40), std('#f6d79a'), false, true); path_.rotation.x = -Math.PI / 2; path_.position.set(1.8, 0.01, -8); garden.add(path_);
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea', '#ff9f7a'];
  for (let i = 0; i < 9; i++) {
    const x = -14 + i * 3.6, z = -16 - (i % 2) * 3, h = 2.5 + (i * 37 % 5) * 0.6;
    const hb = box(2.6, h, 2.4, cols[i % 5], 0.1); hb.position.set(x, h / 2, z); garden.add(hb);
    const rf = mesh(new THREE.ConeGeometry(2.0, 1.3, 4), std(['#e8588a', '#8464c4', '#468cd6'][i % 3])); rf.rotation.y = Math.PI / 4; rf.position.set(x, h + 0.65, z); garden.add(rf);
    for (let k = 0; k < 2; k++) { const w_ = box(0.5, 0.6, 0.05, '#ffffff', 0.04); w_.position.set(x - 0.6 + k * 1.2, h * 0.6, z + 1.22); garden.add(w_); }
  }
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = box(1.6 - k * 0.3, 0.8 - k * 0.1, 0.9, '#ffffff', 0.35); b.position.set(k * 0.9 - 0.9, (k === 1) * 0.3, 0); c.add(b); }
    c.position.set(-10 + i * 6, 7.5 + (i % 2) * 1.5, -14); garden.add(c); clouds.push(c);
  }
  for (let i = 0; i < 26; i++) {   // 小花
    const r = rng(40 + i), f = mesh(new THREE.SphereGeometry(0.09, 10, 8), std(['#ff7aa8', '#ffe14a', '#ffffff', '#b28cff'][i % 4]));
    f.position.set((r() - 0.5) * 12, 0.08, (r() - 0.3) * 8); garden.add(f);
  }
  // 苹果树
  const tr = box(0.5, 3.4, 0.5, '#9a6440', 0.08); tr.position.set(-1.7, 1.7, -0.8); garden.add(tr);
  for (const [x, y, z, s] of [[-1.7, 4.1, -0.8, 2.6], [-2.6, 3.7, -0.7, 1.7], [-0.8, 3.7, -0.5, 1.7], [-1.7, 4.9, -0.9, 1.8]]) {
    const f = box(s, s * 0.7, s, '#4fb35e', 0.3); f.position.set(x, y, z); garden.add(f);
  }
  for (const [x, y, z] of [[-2.4, 3.3, 0.2], [-1.2, 3.5, 0.5], [-0.4, 3.4, 0.0], [-2.9, 4.0, 0.1], [-1.9, 4.6, 0.4], [-0.9, 4.4, 0.3]]) {
    const a = makeApple(0.15); a.position.set(x, y, z); garden.add(a); treeApples.push(a);
  }
}
const orbiters = [makeApple(), makeFish('#e0709a'), makeApple(), makeFish('#9fc8f2'), makeFish('#f59a7a'), makeApple()];
orbiters.forEach(o => scene.add(o));

// ------------------------------------------------------------------ 舞台 / 角色
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const cat = makeCat(); scene.add(cat.root);
const newton = makeNewton(); scene.add(newton.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [16, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(55, [16, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 物理小工具
// 落下 + 反弹 (恢复系数 e): 返回 [高度, 第几次落地]
function bounceY(t, h0, e = 0.72, g = G_) {
  if (t <= 0) return [h0, 0];
  let tf = Math.sqrt(2 * h0 / g);
  if (t < tf) return [h0 - 0.5 * g * t * t, 0];
  t -= tf; let v = g * tf * e, n = 1;
  while (v > 0.05) { const d = 2 * v / g; if (t < d) return [v * t - 0.5 * g * t * t, n]; t -= d; v *= e; n++; }
  return [0, n];
}
// 带摩擦的滑行: 初速 v0, 减速度 a → 位移
const slide = (t, v0, a) => { const ts = v0 / a; t = clamp(t, 0, ts); return v0 * t - 0.5 * a * t * t; };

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
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function stamp(s, x, y, age) {   // 牛顿的红色印章
  if (age < 0 || age > 1.4) return;
  const k = age < 0.18 ? lerp(2.2, 1, age / 0.18) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.15); ctx.scale(k, k); ctx.globalAlpha = clamp((1.4 - age) / 0.3);
  ctx.font = `76px ${FONT}`; const w = ctx.measureText(s).width + 70;
  ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-w / 2, -62, w, 124, 18); ctx.stroke();
  txt(s, 0, 4, 76, RED); ctx.restore(); ctx.globalAlpha = 1;
}
function arrow(x0, y0, x1, y1, col, wdt = 14) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); if (L < 5) return;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -wdt / 2); ctx.lineTo(L - 34, -wdt / 2); ctx.lineTo(L - 34, -wdt * 1.6); ctx.lineTo(L, 0);
  ctx.lineTo(L - 34, wdt * 1.6); ctx.lineTo(L - 34, wdt / 2); ctx.lineTo(0, wdt / 2); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function dot(x, y, r, col, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , rule, side] = sc;
  if (!rule) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 520;
  txt('物理准确度', x, y, 46, '#fff', INK, 8, 'left');
  txt('N E W T O N   M O D E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`新规则: ${rule}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(isBack ? '牛顿特批' : '+1 物理规则', x + 120, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, name, , , cap, en] = sc; if (!cap) return;
  if (name === 'back') lt -= 1.45;   // 牛顿翻牌之后才出字幕
  if (lt < 0) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.engine], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 64; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const CS = 0.72;   // 室内猫的缩放

function setup(name, lt, dur, gt, sc) {
  room.visible = true; table.visible = true; garden.visible = false;
  catTree.visible = !['inertia', 'fma', 'action', 'engine'].includes(name); stage.visible = false;
  cat.root.visible = false; person.root.visible = false; newton.root.visible = false;
  hearts.forEach(h => h.visible = false); apples.forEach(a => a.visible = false); orbiters.forEach(o => o.visible = false);
  lightBall.visible = heavyBall.visible = board.visible = crate.visible = cradle.visible = false; bouncy.forEach(b => b.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(CS);
  newton.root.position.set(0, 0, 0); newton.root.rotation.set(0, 0, 0); newton.root.scale.setScalar(1);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 36;
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i * 2); });
  const sign = sc[8];
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      cat.root.position.set(-0.9, 0, 1.2); cat.root.rotation.y = 0.35; cat.root.scale.setScalar(0.85);
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      newton.root.position.set(0.85, 0, 0.4); newton.root.rotation.y = -0.25;
      const hit = lt > 1.55;
      newton.update(gt, { sign, shock: hit && lt < 2.3, bump: hit ? back((lt - 1.55) / 0.3) : 0 });
      const a = apples[0]; a.visible = true;
      if (lt < 1.55) a.position.set(0.85, 6 - 0.5 * G_ * Math.max(0, lt - 0.8) ** 2 * 1.0, 0.65);
      else { const u = lt - 1.55; a.position.set(0.85 + 0.9 * u, Math.max(0.15, 3.15 + 2.2 * u - 0.5 * G_ * u * u), 0.65 + 0.4 * u); }
      a.rotation.z = lt * 3;
      L(() => { if (hit) { const [x, y] = proj(newton.headG, [0, 1.1, 0]); pop('咚！', x + 90, y - 30, 70, RED, lt - 1.55); } });
      person.root.position.set(-2.3, 0, -0.9); person.root.rotation.y = 0.5; person.update(lt, { wave: true, headYaw: 0.3 });
      camPos = [-0.2, 2.2, 13.5]; camTgt = [-0.2, 2.2, 0];
      break;
    }
    case 'hover': {   // 动画版: 走出桌子先悬空 → 牛顿盖章 → 倒带 → 牛顿版: 抛物线落下
      const v = 1.6, ex = EDGE_X + 0.1;
      let x, y = TABLE_Y, phase;
      if (lt < 0.8) { x = ex - v * (0.8 - lt); phase = 'walk'; }
      else if (lt < 1.35) { x = ex; phase = 'hover'; }
      else if (lt < 1.65) { x = lerp(ex, ex - 0.9, smooth((lt - 1.35) / 0.3)); phase = 'rewind'; }
      else phase = 'walk2';
      const T_LEAVE = 1.65 + 0.9 / v, T_FALL = Math.sqrt(2 * TABLE_Y / G_), T_LAND = T_LEAVE + T_FALL;
      if (lt >= 1.65) {
        if (lt < T_LEAVE) { x = ex - 0.9 + v * (lt - 1.65); y = TABLE_Y; phase = 'walk2'; }
        else if (lt < T_LAND) { const u = lt - T_LEAVE; x = ex + v * u; y = TABLE_Y - 0.5 * G_ * u * u; phase = 'fall'; }
        else { x = ex + v * T_FALL + 0.3 * smooth((lt - T_LAND) / 0.4); y = 0; phase = 'land'; }
      }
      const squash = phase === 'land' ? 1 - 0.25 * Math.exp(-(lt - T_LAND) * 6) * Math.cos((lt - T_LAND) * 18) : 1;
      cat.root.position.set(x, y, 0.1); cat.root.rotation.y = Math.PI / 2 - 0.45;
      cat.root.scale.set(CS / Math.sqrt(squash), CS * squash, CS / Math.sqrt(squash));
      cat.root.rotation.z = phase === 'fall' ? -0.25 : 0;
      const hov = phase === 'hover';
      cat.update(gt, { walk: (phase === 'walk' || phase === 'walk2' || hov) ? (hov ? 1.6 : 1) : 0, pitch: hov ? 0.5 : 0, eyes: hov || phase === 'fall' ? 'dot' : 'normal',
        ears: hov || phase === 'fall' ? 1 : 0, mouth: phase === 'fall' ? 'o' : 'w', lookY: hov ? 1 : 0 });
      newton.root.position.set(0.9, 0, -2.7); newton.root.rotation.y = -0.2; newton.root.scale.setScalar(0.85);
      newton.update(gt, { sign, stern: lt > 1.0 && lt < 1.8, point: lt > 1.0 && lt < 1.8, headYaw: -0.3 });
      person.root.position.set(1.95, 0, -0.3); person.root.rotation.y = -0.8; person.update(lt, { reach: true, shock: phase === 'fall' || phase === 'land', headYaw: 0.3 });
      L(() => { if (hov) { const [px, py] = proj(cat.root, [0, 3.2, 0]); pop('？', px, py, 110, LAV, lt - 0.95); } });
      L(() => { if (lt < 1.35) pill('动画版：先悬空一下', 540, 1250, 42, 'rgba(66,38,63,0.8)', '#fff', lt - 0.85); });
      L(() => stamp('不合物理！', 560, 760, lt - 1.15));
      L(() => {   // 倒带效果
        if (phase !== 'rewind') return;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 9; i++) ctx.fillRect(0, (i * 230 + gt * 2400) % H, W, 10);
        txt('◀◀ 倒带', 860, 300, 60, '#fff', INK, 10);
      });
      L(() => {   // 频闪点: 每 0.07 秒一个, 间距越来越大 = 越掉越快
        if (lt < T_LEAVE) return;
        for (let k = 0; k * 0.07 <= Math.min(lt - T_LEAVE, T_FALL); k++) {
          const u = k * 0.07, [px, py] = projP(ex + v * u, TABLE_Y + 0.75 - 0.5 * G_ * u * u, 0.1);
          dot(px, py, 13, '#ffe14a', 0.95);
        }
      });
      L(() => pill('牛顿版：一边向前一边加速往下掉', 540, 1250, 40, PINK, '#fff', lt - T_LEAVE));
      L(() => { if (phase === 'land') { const [px, py] = proj(cat.root, [0, 0, 0]); pop('四脚着地', px, py + 70, 54, MINT, lt - T_LAND); } });
      camPos = [0.6, 2.8, 12.5]; camTgt = [0.6, 1.3, 0];
      if (hov && lt > 0.9) {   // 特写: 猫低头看脚下的空气
        const th = cat.root.rotation.y, dx = Math.sin(th), dz = Math.cos(th), hx = x + 0.35 * dx, hz = 0.1 + 0.35 * dz;
        camPos = [hx + 3.8 * dx, TABLE_Y + 0.9, hz + 3.8 * dz]; camTgt = [hx, TABLE_Y + 0.35, hz];
        return { camPos, camTgt, shot: lt - 0.9 };
      }
      break;
    }
    case 'inertia': {   // 冲向饭盆, 刹车, 滑过头
      const v0 = 3.0, a = 1.5, tb = 0.85, x0 = -3.6;
      const x = lt < tb ? x0 + v0 * lt : x0 + v0 * tb + slide(lt - tb, v0, a);
      const vel = lt < tb ? v0 : Math.max(0, v0 - a * (lt - tb));
      const braking = lt >= tb && vel > 0;
      cat.root.position.set(x, 0, 0.7); cat.root.rotation.y = Math.PI / 2 + (braking ? 0.35 * smooth((lt - tb) / 0.6) : 0) + (vel === 0 ? 0.35 : 0);
      cat.root.rotation.z = braking ? 0.12 : 0;
      cat.update(gt, { walk: lt < tb ? 2 : 0, eyes: braking ? 'dot' : 'normal', ears: braking ? 1 : 0, mouth: braking ? 'o' : 'w',
        yaw: lt > tb ? -0.9 * smooth((lt - tb) / 0.5) : 0, look: lt > tb ? -1 : 0 });
      cat.legs.forEach(l => { if (braking) l.rotation.x = -0.8; });
      newton.root.position.set(-0.6, 0, -2.7); newton.root.rotation.y = 0.2; newton.root.scale.setScalar(0.85);
      newton.update(gt, { sign, think: true, headYaw: -0.3 + 0.2 * Math.sin(lt) });
      person.root.position.set(1.0, 0, -0.5); person.root.rotation.y = -0.4; person.update(lt, { reach: lt < 1.5, shock: lt > 1.5, headYaw: lt > 1.5 ? 0.6 : -0.4 });
      skid.visible = lt > tb; if (skid.visible) { const x1 = x0 + v0 * tb, len = Math.max(0.01, x - x1); skid.scale.x = len; skid.position.set(x1 + len / 2 - 0.4, 0.02, 0.7); }
      L(() => { if (braking) { const [px, py] = proj(cat.root, [0, 3.0, 0]); pop('刹不住！', px, py, 66, RED, lt - tb); } });
      L(() => { const [px, py] = projP(bowl.position.x, 0.5, bowl.position.z); pill('主人在这儿…', px - 60, py - 70, 38, SKY, '#fff', lt - 1.6); });
      L(() => pill('越重、越快，越难停', 540, 1250, 42, PINK, '#fff', lt - 2.1));
      camPos = [lerp(-1.2, 0.8, smooth(lt / 2.5)), 3.0, 12.0]; camTgt = [lerp(-1.2, 0.8, smooth(lt / 2.5)), 1.1, 0];
      break;
    }
    case 'fma': {   // 拍小球 → 飞远; 拍大铁球 → 几乎不动
      const turn = smooth((lt - 1.25) / 0.35);
      cat.root.position.set(0, 0, 0.6); cat.root.rotation.y = lerp(-Math.PI / 2 + 0.3, Math.PI / 2 - 0.25, turn);
      const swat1 = clamp(1 - Math.abs(lt - 0.6) / 0.18), swat2 = clamp(1 - Math.abs(lt - 1.95) / 0.2);
      cat.update(gt, { eyes: lt > 2.2 ? 'half' : 'normal', mouth: lt > 2.2 ? 'flat' : 'w', yaw: lt < 1.2 ? 0.2 : -0.2, tilt: lt > 2.3 ? 0.25 : 0 });
      cat.legs[0].rotation.x = -1.5 * Math.max(swat1, swat2); cat.legs[1].rotation.x = -0.4 * Math.max(swat1, swat2);
      lightBall.visible = heavyBall.visible = true;
      const t1 = lt - 0.62, lx = -1.25 - (t1 > 0 ? slide(t1, 4.5, 1.6) : 0);
      lightBall.position.set(lx, 0.2, 0.6 + (t1 > 0 ? 0.25 * t1 : 0)); lightBall.rotation.z = (lx + 1.25) / 0.2;
      const t2 = lt - 1.97, hx = 1.55 + (t2 > 0 ? slide(t2, 0.45, 1.6) : 0);
      heavyBall.position.set(hx, 0.55, 0.6); heavyBall.rotation.z = -(hx - 1.55) / 0.55;
      person.root.position.set(2.35, 0, -0.9); person.root.rotation.y = -0.6; person.update(lt, { reach: true, headYaw: 0.2 });
      newton.root.position.set(-0.6, 0, -2.7); newton.root.rotation.y = 0.2; newton.root.scale.setScalar(0.85);
      newton.update(gt, { sign, headYaw: lt < 1.3 ? -0.3 : 0.3 });
      L(() => { const [px, py] = proj(lightBall, [0, 0.5, 0]); pill('轻：一拍就飞', px, py - 40, 40, MINT, '#fff', lt - 0.75); });
      L(() => { const [px, py] = proj(heavyBall, [0, 0.9, 0]); pill('重：只挪一点点', px - 60, py - 40, 40, SKY, '#fff', lt - 2.1); });
      L(() => { const [px, py] = proj(cat.root, [0, 3.1, 0]); pop('推不动…', px, py, 56, LAV, lt - 2.4); });
      L(() => pill('加速度 = 力 ÷ 质量', 540, 1250, 42, PINK, '#fff', lt - 1.0));
      camPos = [0.4, 3.0, 12.5]; camTgt = [0.4, 1.1, 0];
      break;
    }
    case 'action': {   // 站在滑板上推纸箱: 箱子往前, 自己往后
      const tp = 1.0, u = lt - tp;
      const cx = u > 0 ? -slide(u, 1.7, 0.9) : 0, bx = u > 0 ? slide(u, 0.7, 0.9) : 0;
      board.visible = crate.visible = true;
      board.position.set(-0.3 + cx, 0, 0.6); crate.position.set(1.05 + bx, 0, 0.6);
      cat.root.position.set(-0.3 + cx, 0.21, 0.6); cat.root.rotation.y = Math.PI / 2 - 0.3;
      const push = lt < tp ? smooth((lt - 0.4) / 0.6) : 1 - smooth((lt - tp) / 0.3);
      cat.update(gt, { eyes: u > 0 && u < 1.2 ? 'dot' : 'normal', mouth: u > 0 && u < 1.2 ? 'o' : 'w', ears: u > 0 && u < 1 ? 0.8 : 0, yaw: u > 0.3 ? -0.6 : 0 });
      cat.legs.forEach(l => { l.rotation.x = -1.3 * push; });
      newton.root.position.set(-0.9, 0, -2.7); newton.root.rotation.y = 0.2; newton.root.scale.setScalar(0.85);
      newton.update(gt, { sign, happy: u > 0.4 });
      person.root.position.set(2.3, 0, -0.7); person.root.rotation.y = -0.6; person.update(lt, { reach: u < 0.3, shock: u > 0.3, headYaw: 0.3 });
      L(() => {
        if (u < 0 || u > 1.3) return;
        const k = smooth(u / 0.25) * (1 - smooth((u - 1.0) / 0.3));
        const [ax, ay] = proj(crate, [-0.5, 0.55, 0]);
        arrow(ax + 10, ay, ax + 10 + 190 * k, ay, '#ff6b8f'); arrow(ax - 10, ay + 70, ax - 10 - 190 * k, ay + 70, '#4d9fe8');
        txt('推箱子', ax + 110, ay - 50, 40, '#ff6b8f', '#fff', 8); txt('被推回', ax - 110, ay + 130, 40, '#4d9fe8', '#fff', 8);
      });
      L(() => pill('两个力一样大，方向相反', 540, 1250, 42, PINK, '#fff', lt - 1.6));
      L(() => { if (u > 0.2) pop('离你更远了？？', 560, 780, 60, LAV, u - 0.2); });
      camPos = [0.8, 3.0, 12.0]; camTgt = [0.8, 1.2, 0];
      break;
    }
    case 'jump': {   // 先算好抛物线, 再起跳上猫爬架
      const x0 = -1.4, z0 = TREE_Z + 0.2, x1 = TREE_X - 0.1, y1 = TREE_Y, T = 0.9, tj = 1.25;
      const vx = (x1 - x0) / T, vy = (y1 + 0.5 * G_ * T * T) / T;
      const path = u => [x0 + vx * u, vy * u - 0.5 * G_ * u * u];
      let x = x0, y = 0, pitch = 0, crouch = 1;
      const u = lt - tj;
      if (u < 0) crouch = 1 - 0.25 * smooth((lt - 0.6) / 0.6);
      else if (u < T) { [x, y] = path(u); pitch = -Math.atan2(vy - G_ * u, vx) * 0.6; }
      else { x = x1; y = y1; crouch = 1 - 0.2 * Math.exp(-(u - T) * 6) * Math.cos((u - T) * 16); }
      cat.root.position.set(x, y, z0); cat.root.rotation.y = Math.PI / 2 - (u > T ? 0.9 * smooth((u - T) / 0.5) : 0);
      cat.root.rotation.x = 0; cat.root.rotation.z = pitch;
      cat.root.scale.set(CS / Math.sqrt(crouch), CS * crouch, CS / Math.sqrt(crouch));
      cat.update(gt, { eyes: u > T + 0.2 ? 'happy' : 'normal', pitch: u < 0 ? -0.2 : 0, lookY: u < 0 ? -1 : 0, yaw: u > T ? -0.4 : 0 });
      table.visible = false; newton.root.position.set(-1.1, 0, -2.9); newton.root.rotation.y = 0.3; newton.root.scale.setScalar(0.8);
      newton.update(gt, { sign, think: true, headYaw: 0.4 });
      L(() => {   // 抛物线预测
        const a = smooth((lt - 0.2) / 0.8);
        for (let k = 0; k <= 24; k++) {
          const uu = T * k / 24; if (k / 24 > a) break;
          const [px_, py_] = path(uu), [sx, sy] = projP(px_, py_ + 0.95, z0);
          dot(sx, sy, 8, uu <= u ? '#ffe14a' : '#ffffff', 0.9);
        }
        if (a > 0.95) { const [sx, sy] = projP(x1, y1 + 0.2, z0); pop('落点', sx + 20, sy - 40, 46, PINK, lt - 1.0); }
      });
      L(() => pill('起跳那一刻，路线就定了', 540, 1250, 42, PINK, '#fff', lt - 1.6));
      camPos = [0.2, 3.2, 13.0]; camTgt = [0.2, 1.7, -0.6];
      break;
    }
    case 'gravity': {   // 户外: 苹果砸到牛顿 → 夸张演示: 东西绕着猫转
      room.visible = false; garden.visible = true; setSky('#5fa8f0', '#c3e3ff'); hemi.color.set('#fff6e8');
      clouds.forEach((c, i) => { c.position.x = -10 + i * 6 + ((gt * 0.4) % 6); });
      treeApples.forEach((a, i) => { a.rotation.z = 0.15 * Math.sin(gt * 2 + i); });
      newton.root.position.set(-0.75, 0, 0.4); newton.root.rotation.y = 0.35;
      const hitT = 0.25 + Math.sqrt(2 * (3.5 - 3.1) / G_), hit = lt > hitT;
      newton.update(gt, { sign: lt > 1.0 ? sign : '', shock: hit && lt < 1.0, bump: hit ? back((lt - hitT) / 0.3) : 0, headPitch: lt < 0.25 ? -0.2 : 0 });
      const ap = apples[0]; ap.visible = true;
      if (!hit) ap.position.set(-0.75, 3.5 - 0.5 * G_ * Math.max(0, lt - 0.25) ** 2, 0.45);
      else { const w = lt - hitT; ap.position.set(-0.75 + 0.8 * w, Math.max(0.15, 3.1 + 1.6 * w - 0.5 * G_ * w * w), 0.45 + 0.6 * w); }
      cat.root.position.set(1.4, 0, 0.6); cat.root.rotation.y = -0.35; cat.root.scale.setScalar(0.8);
      const orb = smooth((lt - 1.3) / 0.6);
      cat.update(gt, { dropY: drop(lt), eyes: orb > 0.5 ? 'happy' : 'normal', yaw: lt < 1.2 ? 0.5 : 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.2) });
      orbiters.forEach((o, i) => {   // 半径越小转得越快 (开普勒第三定律: ω ∝ r^-1.5)
        o.visible = orb > 0;
        const r = (1.1 + i * 0.22) * orb + 0.01, w = 3.2 * Math.pow(1.1 / (1.1 + i * 0.22), 1.5), ph = i * 1.9 + gt * w, tilt = 0.35 * Math.sin(i * 2.3);
        o.position.set(1.4 + r * Math.cos(ph), 1.3 + r * Math.sin(ph) * Math.sin(tilt) + 0.2 * i * 0.3, 0.6 + r * Math.sin(ph) * Math.cos(tilt));
        o.rotation.y = -ph; o.scale.setScalar(orb);
      });
      L(() => { if (hit) { const [x, y] = proj(newton.headG, [0, 1.2, 0]); pop('咚！', x - 60, y - 40, 72, RED, lt - hitT); pill('传说版', x + 80, y + 30, 34, LAV, '#fff', lt - hitT - 0.2); } });
      L(() => pill('夸张演示：猫的引力其实小到感觉不到', 540, 1250, 38, PINK, '#fff', lt - 1.6));
      camPos = [0.1, 2.8, 12.5]; camTgt = [0.1, 2.0, 0];
      break;
    }
    case 'engine': {   // 高潮: 牛顿摆 + 弹跳球 + 苹果雨, 猫看不过来
      cradle.visible = true;
      const ph = Math.sin(lt * 7.0);
      cradleBalls.forEach((p, i) => { p.rotation.z = i === 0 ? -0.7 * Math.max(0, -ph) : i === 4 ? 0.7 * Math.max(0, ph) : 0; });
      bouncy.forEach((b, i) => {
        b.visible = true; const r = b.geometry.parameters.radius;
        const [y] = bounceY(lt - 0.15 * i, 3.4 + (i % 3) * 0.5, 0.72);
        b.position.set(-2.3 + i * 1.25, r + y, 1.6 - (i % 2) * 1.0);
      });
      apples.forEach((a, i) => {
        const r = rng(500 + i), t0 = 0.6 + r() * 2.4, x = (r() - 0.5) * 6.5, z = -1.6 + r() * 3.6;
        a.visible = lt > t0;
        const [y] = bounceY(lt - t0, 6.5, 0.45); a.position.set(x, 0.15 + y, z); a.rotation.set(lt * 3 + i, i, 0);
      });
      cat.root.position.set(0.4, 0, 1.0); cat.root.rotation.y = 0;
      cat.update(gt, { eyes: 'dot', ears: 0.4 + 0.4 * Math.sin(gt * 5), yaw: 0.8 * Math.sin(lt * 4.5), pitch: 0.2 * Math.sin(lt * 3.3) - 0.15, look: Math.sin(lt * 4.5), mouth: 'o', hop: 0.4 });
      newton.root.position.set(2.2, 0, -1.8); newton.root.rotation.y = -0.5;
      newton.update(gt, { sign, signShake: 0.25, happy: true, wave: true });
      L(() => pill('弹起来越来越低：能量变成了热和声音', 540, 1250, 36, PINK, '#fff', lt - 0.9));
      L(() => { const [px, py] = proj(cradle, [0, 1.1, 0]); pill('牛顿摆', px, py - 30, 38, SKY, '#fff', lt - 0.3); });
      camPos = [0.2, 3.6, 13.5]; camTgt = [0.2, 1.6, 0];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.position.set(-1.05, 0, 0.6); cat.root.rotation.y = 0.4 + 0.3 * Math.sin(lt * 0.7); cat.root.scale.setScalar(0.8);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      newton.root.position.set(0.45, 0, 0.2); newton.root.rotation.y = -0.3;
      newton.update(gt, { sign, think: true, y: Math.max(0, drop(lt - 0.25)) });
      ['1687年：牛顿发表三大运动定律', '动画：挤压拉伸、夸张、停顿', '悬空停一下，是为了让你笑', '好动画 = 懂物理 + 敢夸张']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.2, 12.5]; camTgt = [0, 1.7, 0];
      break;
    }
    case 'back': {   // 温暖反转 三个镜头: ① 猫的特写 (想过去) ② 牛顿特写 (心软, 翻牌) ③ 全景: 慢动作飞向主人
      const tj = 2.0, T = 2.7, x0 = -2.0, x1 = 0.45;
      const u = clamp((lt - tj) / T);
      const sl = u < 0.5 ? 0.5 * Math.pow(2 * u, 0.55) : 1 - 0.5 * Math.pow(2 - 2 * u, 0.55);   // 中间慢动作 (多飞一会儿)
      const x = lt < tj ? x0 : lerp(x0, x1, sl), y = lt < tj ? 0 : 4 * 1.5 * sl * (1 - sl);
      cat.root.position.set(x, y, 0.8); cat.root.rotation.y = Math.PI / 2 - 0.3;
      cat.root.rotation.z = lt > tj && u < 1 ? 0.25 * Math.cos(Math.PI * sl) : 0;
      const sq = u >= 1 ? 1 - 0.2 * Math.exp(-(lt - tj - T) * 6) * Math.cos((lt - tj - T) * 16) : u > 0 ? 1.06 : (lt > tj - 0.35 ? 0.85 : 1);
      cat.root.scale.set(CS / Math.sqrt(sq), CS * sq, CS / Math.sqrt(sq));
      const sad = lt < 1.0;
      cat.update(gt, { eyes: u > 0 ? 'happy' : sad ? 'half' : 'normal', ears: sad ? 0.7 : 0, mouth: sad ? 'flat' : 'w', yaw: sad ? -0.2 : -0.3, pitch: sad ? 0.15 : -0.2, tilt: sad ? 0.2 : 0 });
      if (u > 0 && u < 1) cat.legs.forEach(l => { l.rotation.x = -1.1; });
      person.root.position.set(1.45, 0, 0.5); person.root.rotation.y = -0.9; person.update(lt, { reach: lt > 1.6, headYaw: 0.2 });
      newton.root.position.set(-0.4, 0, -2.6); newton.root.rotation.y = 0.2; newton.root.scale.setScalar(0.85);
      const flip = lt > 1.45;
      newton.update(gt, { sign: lt > 1.1 ? (flip ? sign : '第1条 不许悬空') : '', signBg: flip ? '#d9f7e6' : '#fffaf0', think: lt < 1.45, happy: flip, headYaw: 0.1 });
      hearts.forEach((h, i) => { h.visible = lt > tj; const uu = (lt * 0.4 + i / 14) % 1; h.position.set(x + Math.sin(i * 2.1) * 1.3 + 0.2 * Math.sin(lt * 2 + i), y + 0.6 + uu * 2.5, 0.9 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * uu) + 0.01); });
      hemi.color.set('#ffe6d6');
      if (lt < 1.0) {   // ① 猫的特写: 看着主人, 耳朵耷拉
        L(() => pill('好想过去…', 540, 1250, 44, LAV, '#fff', lt - 0.25));
        return { camPos: [1.7, 1.5, 2.0], camTgt: [-1.6, 0.85, 0.92], shot: lt };
      }
      if (lt < 2.0) {   // ② 牛顿特写: 皱眉 → 笑, 牌子从“不许悬空”翻成“暂停”
        L(() => { if (flip) pop('就这一次', 540, 760, 70, MINT, lt - 1.5); });
        return { camPos: [0.8, 2.6, 2.6], camTgt: [0.2, 2.85, -2.6], shot: lt - 1.0 };
      }
      L(() => { if (u > 0.2 && u < 0.85) pop('慢——动——作', 600, 1250, 56, PINK, lt - tj - 0.5); });
      L(() => { if (u >= 1) { const [px, py] = proj(person.root, [0, 3.5, 0]); pop('终于抱到了', px - 80, py, 60, MINT, lt - tj - T); } });
      return { camPos: [-0.2, 2.8, 12.5], camTgt: [-0.2, 1.6, 0], shot: lt - 2.0 };
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.position.set(-1.05, 0, 0.6); cat.root.scale.setScalar(0.62); cat.root.rotation.y = 0.3 + 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      newton.root.position.set(0.3, 0, 0.2); newton.root.rotation.y = -0.3; newton.root.scale.setScalar(0.8);
      newton.update(gt, { sign, signBg: '#ffe1ea', happy: true });
      hearts.forEach((h, i) => { h.visible = true; const uu = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.3 + uu * 4, 0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.35 * Math.sin(Math.PI * uu) + 0.01); });
      camPos = [0, 1.8, 12.5]; camTgt = [0, 2.6, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}
const skid = new THREE.Group(); room.add(skid);
for (const z of [-0.25, 0.25]) { const s = mesh(new THREE.PlaneGeometry(1, 0.08), new THREE.MeshBasicMaterial({ color: '#6b3d30', transparent: true, opacity: 0.55 }), false, false); s.rotation.x = -Math.PI / 2; s.position.z = z; skid.add(s); }

const SHAKE = { engine: 0.03 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = []; skid.visible = false;
  const { camPos, camTgt, shot } = setup(name, lt, dur, gt, sc);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (镜头内切时从新镜头起算)
  const st_ = shot ?? lt;
  const push = 1 - 0.06 * (st_ / dur) - 0.14 * (1 - back(st_ / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'hover' && lt > 2.27 && lt < 2.6) sh = 0.06;
  if (name === 'title' && lt > 1.55 && lt < 1.8) sh = 0.05;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 360); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-400, -145, 800, 290, 36); ctx.fill();
    txt('假如让牛顿', 0, -55, 80, INK); txt('来做动画', 0, 55, 92, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 580, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('物理很严格，爱可以夸张一点', 540, 520, 62, '#ffffff', '#c23f74', 12);
    txt('你家猫违反过哪条物理定律？', 540, 650, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 760, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
