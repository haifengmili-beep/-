// 《猫咪怕下雪吗？》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 导演思路见 ../STORYBOARD.md: 窗边看雪 → 门口观察 → 一碰就甩爪 → 扑雪花 → 跑回家 → 为什么 → 怎么照顾 → 回扣“窗边看雪” → 结尾
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 值起, 值止, 字幕, 英文, 状态, 标签, 仪表名, 仪表英文]
const SCENES = [
  [3.5, 'title', 0, 0, '', '', '', ''],
  [5.0, 'door', 0, 20, '第一反应：先蹲在门口看\n猫咪很谨慎，不会一下冲出去', "First reaction: sit at the door and watch. Cats don't rush in.", '门口观察', '先看清楚', '好奇心', 'CURIOSITY'],
  [5.0, 'touch', 20, 35, '第一步：碰一下，马上甩爪\n肉垫很敏感，又凉又湿', 'Step one: one touch, then a frantic paw shake. Cold and wet!', '甩爪中', '+15 试探', '好奇心', 'CURIOSITY'],
  [5.0, 'pounce', 35, 90, '第二步：好奇心上头\n飘下来的雪花，勾起了捕猎本能', 'Step two: curiosity wins. Falling flakes trigger the hunting instinct.', '扑雪花', '捕猎本能', '好奇心', 'CURIOSITY'],
  [5.0, 'retreat', 70, 25, '结果：玩一会儿就想回家\n大多数猫，不爱又冷又湿', 'Result: a few minutes, then home. Most cats dislike cold and wet.', '想回家', '冷了！', '暖和值', 'WARMTH'],
  [6.0, 'why', 0, 0, '为什么猫咪不爱雪？\n天生爱暖和，讨厌湿脚', "Why don't cats love snow? Built for warmth, and they hate wet paws.", '', ''],
  [6.0, 'care', 25, 100, '下雪天，怎么照顾它？\n记住这四条', 'How to look after your cat on snowy days: four tips.', '', '', '', ''],
  [6.0, 'back', 100, 100, '还记得开头，它趴在窗边看雪吗？\n它爱看雪，更爱在你身边暖暖地看', 'Remember it watching the snow? It loves the view most from a warm spot next to you.', '窝在你身边', '安全感 满', '安全感', 'SAFE'],
  [4.5, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#3f7fd6', LAV = '#8464c4', RED = '#e8587e', ICE = '#4aa3d8', MAUVE = '#9a6a86';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.12, 0.45, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.02, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅 (开场: 猫趴在沙发靠背上看雪; 回扣段: 夜里窝在沙发上)
const room = new THREE.Group(); scene.add(room);
let roomLamp, shadeMat;
const winTex = canvasTex(512, 384, () => {});
function drawWindow(t, night = 0) {   // 窗外: 雪中的马卡龙小城 + 飘雪 (night: 夜色)
  const g = winTex.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, night ? '#4a4aa0' : '#8db9ec'); gr.addColorStop(1, night ? '#e9a6c4' : '#dce9fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 52) {
    const bh = 110 + r() * 150; g.fillStyle = cols[(x / 52) % 5 | 0]; g.fillRect(x + 2, h - 60 - bh, 46, bh);
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x - 2, h - 70 - bh, 54, 16, 8); g.fill();
    g.fillStyle = night ? 'rgba(255,215,120,1)' : 'rgba(255,240,200,0.9)'; for (let wy = h - 40 - bh; wy < h - 80; wy += 30) for (let wx = x + 9; wx < x + 40; wx += 16) g.fillRect(wx, wy, 8, 12);
  }
  g.fillStyle = '#f4f7ff'; g.fillRect(0, h - 64, w, 64);
  g.fillStyle = '#ffffff'; const q = rng(4);
  for (let i = 0; i < 70; i++) {
    const x = (q() * w + 18 * Math.sin(t * 1.2 + i)) % w, y = (q() * h + t * (40 + q() * 40)) % h, s = 2 + q() * 4;
    g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
  winTex.needsUpdate = true;
}
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(18, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallM = std('#eea6c4');
  const backW = mesh(new THREE.PlaneGeometry(18, 9), wallM, false, true); backW.position.set(0, 4.5, -4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 1.5); room.add(leftW);
  const skirtB = box(18, 0.16, 0.06, '#ffffff', 0.02); skirtB.position.set(0, 0.08, -3.96); room.add(skirtB);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: winTex })); glass.position.set(-1.6, 2.85, -3.98); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.14, -1.6, 3.85], [2.9, 0.14, -1.6, 1.85], [0.14, 2.14, -3.05, 2.85], [0.14, 2.14, -0.15, 2.85], [0.08, 1.9, -1.6, 2.85]]) {
    const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.92); room.add(f);
  }
  const sill = box(3.1, 0.1, 0.36, '#ffffff', 0.03); sill.position.set(-1.6, 1.78, -3.82); room.add(sill);
  // 窗帘 (两边)
  for (const x of [-3.35, 0.15]) { const c = box(0.5, 2.6, 0.1, '#ffc2d6', 0.05); c.position.set(x, 2.75, -3.85); room.add(c); }
  // 天蓝沙发 (背靠窗) + 抱枕
  const sofaM = std('#9fc3ee');
  const sb = box(2.8, 0.6, 1.1, sofaM, 0.12); sb.position.set(-1.6, 0.4, -3.2); room.add(sb);
  const sr = box(2.8, 0.75, 0.3, sofaM, 0.12); sr.position.set(-1.6, 0.98, -3.7); room.add(sr);
  for (const x of [-3.1, -0.1]) { const a = box(0.35, 0.95, 1.1, sofaM, 0.12); a.position.set(x, 0.48, -3.2); room.add(a); }
  const pil = box(0.6, 0.55, 0.22, '#ff8fab', 0.12); pil.position.set(-2.6, 0.95, -3.4); pil.rotation.z = 0.15; room.add(pil);
  // 圣诞小树 + 礼物
  const tree = new THREE.Group(); tree.position.set(1.6, 0, -3.1); room.add(tree);
  const pot = box(0.5, 0.4, 0.5, '#ec8a74', 0.06); pot.position.y = 0.2; tree.add(pot);
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.ConeGeometry(0.75 - i * 0.18, 0.8, 4), std('#4fae6a')); c.rotation.y = Math.PI / 4; c.position.y = 0.75 + i * 0.5; tree.add(c); }
  const star_ = box(0.16, 0.16, 0.06, std('#ffd76a', { emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.8 }), 0.03); star_.rotation.z = Math.PI / 4; star_.position.y = 2.15; tree.add(star_);
  for (const [x, z, c] of [[0.6, 0.3, '#ff8fab'], [-0.5, 0.45, '#86bdf0']]) { const gb = box(0.36, 0.3, 0.36, c, 0.04); gb.position.set(x, 0.15, z); tree.add(gb); const rb = box(0.38, 0.06, 0.08, '#ffffff', 0.01); rb.position.set(x, 0.31, z); tree.add(rb); }
  roomLamp = new THREE.PointLight('#ffc47a', 0, 9); roomLamp.position.set(-3.6, 2.2, -2.6); room.add(roomLamp);
  // 小落地灯
  const fl = new THREE.Group(); fl.position.set(-3.95, 0, -3.3); room.add(fl);
  const flp = box(0.08, 2.0, 0.08, '#8a6a5a', 0.02); flp.position.y = 1.0; fl.add(flp);
  const fls = mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.4, 16), new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: new THREE.Color('#ffd79a'), emissiveIntensity: 0.0 })); fls.position.y = 2.1; fl.add(fls); shadeMat = fls.material;
  const flb = box(0.4, 0.06, 0.4, '#8a6a5a', 0.02); flb.position.y = 0.03; fl.add(flb);
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#fff3c9'), false, true); rug.position.set(-0.3, 0.015, 0.2); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#bfe3f7'), false, true); rug2.position.set(-0.3, 0.02, 0.2); room.add(rug2);
}

// ------------------------------------------------------------------ 雪地院子: 小屋 + 松树 + 雪人 + 远处小城
const yard = new THREE.Group(); scene.add(yard);
const DOORX = 0, WALLZ = -2.3;
const warmMats = [], trees = [], lampMats = [];
let lampLight, porchLight, snowman;
const snowM = std('#f6f8ff', { roughness: 0.9 });
{
  const snowTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,175,225,${0.05 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 4 + r() * 10, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(r() * w, r() * h, 2, 2); }
  });
  snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(14, 10);
  const ground = mesh(new THREE.PlaneGeometry(140, 100), std('#eef2fc', { map: snowTex, roughness: 0.95 }), false, true); ground.rotation.x = -Math.PI / 2; ground.position.z = -20; yard.add(ground);
  // 小屋正面 (墙上留门洞)
  const wallM = std('#f3a6c4'), trimM = std('#ffffff'), roofM = std('#9c7fdb');
  const DW = 1.2, DH = 2.3, HW = 6.6, HH = 3.3;
  const wl = box((HW - DW) / 2, HH, 0.24, wallM, 0.03); wl.position.set(DOORX - DW / 2 - (HW - DW) / 4, HH / 2, WALLZ); yard.add(wl);
  const wr = box((HW - DW) / 2, HH, 0.24, wallM, 0.03); wr.position.set(DOORX + DW / 2 + (HW - DW) / 4, HH / 2, WALLZ); yard.add(wr);
  const wt = box(DW, HH - DH, 0.24, wallM, 0.03); wt.position.set(DOORX, DH + (HH - DH) / 2, WALLZ); yard.add(wt);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ color: '#ffd99a' })); inside.position.set(DOORX, DH / 2, WALLZ - 0.4); yard.add(inside); warmMats.push(inside.material);
  for (const sx of [-1, 1]) { const sw = box(0.06, DH, 0.4, '#f7c9a4', 0.01); sw.position.set(DOORX + sx * DW / 2, DH / 2, WALLZ - 0.2); yard.add(sw); }
  const doorPanel = box(0.08, DH, DW * 0.95, '#fff4e6', 0.02); doorPanel.position.set(DOORX - DW / 2 - 0.04, DH / 2, WALLZ + 0.55); yard.add(doorPanel);   // 门板开着, 贴在左边
  for (const [w, h, x, y] of [[0.14, DH + 0.1, DOORX - DW / 2 - 0.07, DH / 2], [0.14, DH + 0.1, DOORX + DW / 2 + 0.07, DH / 2], [DW + 0.28, 0.14, DOORX, DH + 0.07]]) {
    const f = box(w, h, 0.3, trimM, 0.03); f.position.set(x, y, WALLZ + 0.02); yard.add(f);
  }
  // 窗户 (暖光) + 窗台积雪
  for (const sx of [-1, 1]) {
    const wm = new THREE.MeshBasicMaterial({ color: '#ffe0a3' }); warmMats.push(wm);
    const gw = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), wm); gw.position.set(sx * 2.1, 1.85, WALLZ + 0.125); yard.add(gw);
    for (const [w, h, x, y] of [[1.26, 0.1, 0, 0.5], [1.26, 0.1, 0, -0.5], [0.1, 1.0, -0.58, 0], [0.1, 1.0, 0.58, 0], [0.06, 0.9, 0, 0]]) { const f = box(w, h, 0.08, trimM, 0.02); f.position.set(sx * 2.1 + x, 1.85 + y, WALLZ + 0.16); yard.add(f); }
    const sn = box(1.34, 0.12, 0.3, snowM, 0.05); sn.position.set(sx * 2.1, 1.38, WALLZ + 0.24); yard.add(sn);
    const hrt = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: heartTex, transparent: true })); hrt.position.set(sx * 2.1 + 0.28, 2.1, WALLZ + 0.14); yard.add(hrt);
  }
  // 屋顶 + 厚厚的积雪 (边缘垂下来一点)
  const roof = box(7.4, 0.5, 3.0, roofM, 0.08); roof.position.set(0, HH + 0.25, WALLZ - 1.2); yard.add(roof);
  const roofSnow = box(7.5, 0.32, 3.1, snowM, 0.14); roofSnow.position.set(0, HH + 0.62, WALLZ - 1.2); yard.add(roofSnow);
  for (let i = 0; i < 9; i++) { const d = box(0.6 + (i % 3) * 0.2, 0.16 + (i % 2) * 0.08, 0.2, snowM, 0.07); d.position.set(-3.3 + i * 0.82, HH + 0.04, WALLZ + 0.3); yard.add(d); }
  const chim = box(0.5, 0.9, 0.5, '#e98a74', 0.05); chim.position.set(2.2, HH + 1.0, WALLZ - 1.6); yard.add(chim);
  const chimS = box(0.6, 0.14, 0.6, snowM, 0.06); chimS.position.set(2.2, HH + 1.5, WALLZ - 1.6); yard.add(chimS);
  // 门廊: 木台阶 + 粉色门垫 + 小雨棚 (上面积雪) + 门灯
  const porch = box(2.2, 0.2, 1.2, '#c99067', 0.04); porch.position.set(DOORX, 0.1, WALLZ + 0.72); yard.add(porch);
  const drift = box(2.6, 0.2, 1.0, snowM, 0.09); drift.position.set(DOORX, 0.1, WALLZ + 1.8); yard.add(drift);
  const mat = box(1.0, 0.03, 0.6, '#c99ab3', 0.02); mat.position.set(DOORX, 0.215, WALLZ + 0.62); yard.add(mat);
  const canopy = box(2.0, 0.12, 0.9, roofM, 0.04); canopy.position.set(DOORX, DH + 0.35, WALLZ + 0.5); canopy.rotation.x = 0.12; yard.add(canopy);
  const canS = box(2.06, 0.14, 0.92, snowM, 0.06); canS.position.set(DOORX, DH + 0.46, WALLZ + 0.48); canS.rotation.x = 0.12; yard.add(canS);
  const bulbM = new THREE.MeshBasicMaterial({ color: '#fff1c4' }); lampMats.push(bulbM);
  const pl = mesh(new THREE.SphereGeometry(0.09, 12, 8), bulbM); pl.position.set(DOORX + 0.9, DH - 0.1, WALLZ + 0.2); yard.add(pl);
  porchLight = new THREE.PointLight('#ffcf8a', 0, 5); porchLight.position.set(DOORX + 0.9, DH - 0.2, WALLZ + 0.6); yard.add(porchLight);
  // 松树: 四棱锥叠三层 + 雪帽
  const pine = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); yard.add(g);
    const trunk = box(0.22, 0.5, 0.22, '#a87048', 0.04); trunk.position.y = 0.25; g.add(trunk);
    const crown = new THREE.Group(); g.add(crown);
    for (let i = 0; i < 3; i++) {
      const c = mesh(new THREE.ConeGeometry(0.95 - i * 0.22, 0.95, 4), std(i % 2 ? '#3f9e63' : '#4fae6a')); c.rotation.y = Math.PI / 4; c.position.y = 0.85 + i * 0.55; crown.add(c);
      const sc = mesh(new THREE.ConeGeometry(0.62 - i * 0.16, 0.42, 4), snowM); sc.rotation.y = Math.PI / 4; sc.position.y = 1.12 + i * 0.55; crown.add(sc);
    }
    trees.push(crown); return g;
  };
  for (const [x, z, s] of [[-4.6, -3.2, 1.4], [4.7, -3.0, 1.5], [-6.4, -1.0, 1.2], [6.6, -0.6, 1.25], [-8.5, -5.5, 1.7], [8.8, -5.0, 1.6], [-11, -2, 1.3], [11.5, -2.5, 1.4], [-5.8, 3.5, 1.1], [7.5, 3.2, 1.0]]) pine(x, z, s);
  // 雪人: 三个雪球 + 胡萝卜鼻子 + 樱花粉围巾 + 蓝色小桶帽
  snowman = new THREE.Group(); snowman.position.set(1.85, 0, -1.3); snowman.rotation.y = -0.5; yard.add(snowman);
  for (const [y, r] of [[0.42, 0.5], [1.1, 0.36], [1.62, 0.26]]) { const b = mesh(new THREE.SphereGeometry(r, 24, 16), snowM); b.position.y = y; snowman.add(b); }
  const nose = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), std('#ff8a3d')); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.62, 0.36); snowman.add(nose);
  for (const sx of [-1, 1]) { const e = box(0.06, 0.06, 0.04, '#2a1a22', 0.02); e.position.set(sx * 0.09, 1.72, 0.24); snowman.add(e); }
  for (let i = 0; i < 3; i++) { const b = box(0.06, 0.06, 0.04, '#2a1a22', 0.02); b.position.set(0, 0.95 + i * 0.15 - 0.05, 0.36 - Math.abs(i - 1) * 0.02); snowman.add(b); }
  const smScarf = box(0.62, 0.12, 0.62, '#ff8fab', 0.05); smScarf.position.y = 1.4; snowman.add(smScarf);
  const smTail = box(0.14, 0.36, 0.06, '#ff8fab', 0.03); smTail.position.set(0.18, 1.22, 0.28); smTail.rotation.z = 0.2; snowman.add(smTail);
  const bucket = mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.24, 12), std('#3f7fd6')); bucket.position.set(0, 1.92, 0); bucket.rotation.z = 0.15; snowman.add(bucket);
  for (const sx of [-1, 1]) { const arm = box(0.04, 0.55, 0.04, '#8a5a3a', 0.01); arm.position.set(sx * 0.48, 1.18, 0); arm.rotation.z = sx * 1.0; snowman.add(arm); }
  // 路灯 (黄昏会亮)
  const lamp = new THREE.Group(); lamp.position.set(-2.6, 0, -0.4); yard.add(lamp);
  const pole = box(0.12, 2.8, 0.12, '#6b6f8a', 0.03); pole.position.y = 1.4; lamp.add(pole);
  const lh = box(0.42, 0.3, 0.42, '#6b6f8a', 0.06); lh.position.y = 2.9; lamp.add(lh);
  const lhs = box(0.5, 0.1, 0.5, snowM, 0.04); lhs.position.y = 3.1; lamp.add(lhs);
  const lb = mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c2' })); lb.position.y = 2.7; lamp.add(lb); lampMats.push(lb.material);
  lampLight = new THREE.PointLight('#ffcf8a', 0, 8); lampLight.position.set(-2.6, 2.5, -0.1); yard.add(lampLight);
  // 远处的马卡龙小城 (屋顶积雪, 窗户暖光)
  const winT = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,214,140,0.9)'; for (let y = 24; y < h - 20; y += 44) for (let x = 16; x < w - 20; x += 40) g.fillRect(x, y, 24, 28); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'], r = rng(21);
  for (let i = 0; i < 18; i++) {
    const x = -26 + i * 3.1, hgt = 2.8 + r() * 3.4, c = cols[i % cols.length], z = -10 - r() * 2;
    const b = box(2.6, hgt, 2.0, std('#ffffff', { map: winT, color: c }), 0.1); b.position.set(x, hgt / 2, z); yard.add(b);
    const roofS = box(2.8, 0.35, 2.2, snowM, 0.12); roofS.position.set(x, hgt + 0.16, z); yard.add(roofS);
  }
  // 矮矮的白色栅栏
  for (let i = 0; i < 22; i++) {
    const x = -10.5 + i, skip = x > -3.6 && x < 3.6; if (skip) continue;
    const p = box(0.12, 0.7, 0.08, '#ffffff', 0.03); p.position.set(x, 0.35, -3.6); yard.add(p);
  }
  for (const y of [0.25, 0.5]) for (const sx of [-1, 1]) { const rail = box(7, 0.07, 0.05, '#ffffff', 0.02); rail.position.set(sx * 7.1, y, -3.62); yard.add(rail); }
}

// ------------------------------------------------------------------ 台子 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageSnow = mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.06, 48), snowM, false, true); stageSnow.position.y = 0.02; scene.add(stageSnow);
const stageRing = mesh(new THREE.TorusGeometry(2.45, 0.06, 8, 64), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 })); stageRing.rotation.x = Math.PI / 2; stageRing.position.y = 0.01; scene.add(stageRing);

// ------------------------------------------------------------------ 飘雪 (点精灵, 柔和圆片, 普通混合)
const SNOWBOX = [26, 14, 22];
const snow = (() => {
  const n = 1400, r = rng(77), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = r() * SNOWBOX[0]; pos[i * 3 + 1] = r() * SNOWBOX[1]; pos[i * 3 + 2] = r() * SNOWBOX[2]; ph[i] = r() * 100; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFall: { value: 0.9 }, uWind: { value: 0.15 }, uSize: { value: 0.28 }, uAlpha: { value: 1 }, uBox: { value: new THREE.Vector3(...SNOWBOX) } },
    vertexShader: `attribute float phase; uniform float uTime, uFall, uWind, uSize; uniform vec3 uBox; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y - uTime*uFall*(0.7+0.6*fract(phase*1.7)), uBox.y);
        p.x = mod(p.x + uTime*uWind + 0.35*sin(uTime*0.9 + phase), uBox.x) - uBox.x*0.5;
        p.z = mod(p.z + 0.25*cos(uTime*0.7 + phase*1.3), uBox.z) - uBox.z*0.5;
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
        vA = smoothstep(0.0, 1.2, -mv.z) * (1.0 - smoothstep(14.0, 22.0, -mv.z));
        gl_PointSize = uSize*(0.55+0.9*fract(phase*3.1))*(420.0 / -mv.z); }`,
    fragmentShader: `uniform float uAlpha; varying float vA;
      void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5, 0.3, d);
        vec3 c = mix(vec3(0.72,0.8,0.95), vec3(1.0), smoothstep(0.48, 0.25, d));
        gl_FragColor = vec4(c, a*vA*uAlpha); }`,
    transparent: true, depthWrite: false,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; scene.add(p); return p;
})();

// ------------------------------------------------------------------ 角色 + 道具
const girl = makeGirl('WF'); scene.add(girl.root);
const catW = makeCatFor('F2'); scene.add(catW.root);
const R = catW.raw;
const CS = 0.82;   // 猫比主人小一圈
const cat = { root: catW.root, update: (t, o) => catW.update(t, o) };
// 头顶一撮雪 (扑完雪抬头)
const headSnow = box(0.42, 0.13, 0.36, snowM, 0.06); headSnow.position.set(0.18, 1.02, 0.3); R.headPivot.add(headSnow);
// 身上沾的雪粒 (甩身体前)
const bodySnow = new THREE.Group(); R.bodyPivot.add(bodySnow);
for (const [x, z] of [[-0.25, -0.2], [0.2, -0.6], [-0.1, -0.95], [0.3, -0.15], [-0.32, -0.7]]) { const b = box(0.16, 0.07, 0.14, snowM, 0.03); b.position.set(x, 0.9, z); bodySnow.add(b); }
// 擦干用的奶白小毛巾 (藕荷色条纹), 披在背上 + 一角盖在头上
const towelTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99ab3'; for (const y of [30, 60, 196, 226]) g.fillRect(0, y, w, 12); g.fillStyle = 'rgba(200,170,150,0.25)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); });
const towel = new THREE.Group(); R.bodyPivot.add(towel);
{
  const tm = std('#ffffff', { map: towelTex, roughness: 1 });
  const top = box(1.16, 0.14, 1.3, tm, 0.06); top.position.set(0, 0.92, -0.5); towel.add(top);
  for (const sx of [-1, 1]) { const sd = box(0.1, 0.42, 1.3, tm, 0.04); sd.position.set(sx * 0.56, 0.72, -0.5); towel.add(sd); }
}
const towelHead = mesh(new THREE.ConeGeometry(0.5, 0.36, 4), std('#ffffff', { map: towelTex, roughness: 1 })); towelHead.rotation.y = Math.PI / 4; towelHead.position.set(0, 1.12, 0.02); R.headPivot.add(towelHead);
// 雪花 (大): 落下来让猫扑
const flakeTex = canvasTex(128, 128, (g) => {
  g.translate(64, 64); g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 9;
  g.shadowColor = 'rgba(90,140,220,0.9)'; g.shadowBlur = 6;
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(0, -30); g.lineTo(-14, -44); g.moveTo(0, -30); g.lineTo(14, -44); g.stroke(); g.restore(); }
});
const flake = new THREE.Sprite(new THREE.SpriteMaterial({ map: flakeTex, transparent: true, depthWrite: false })); scene.add(flake);
// 雪粒子池 (溅起的雪 / 甩爪甩下来的雪)
const PUFF = 90;
const puffs = []; { const m = std('#ffffff', { emissive: new THREE.Color('#dfe9ff'), emissiveIntensity: 0.35 }); for (let i = 0; i < PUFF; i++) { const p = mesh(new THREE.BoxGeometry(1, 1, 1), m, false, false); scene.add(p); puffs.push(p); } }
// 脚印池 (猫爪: 小圆点)
const PRINTS = 70;
const prints = []; { const m = std('#c3d1ee', { roughness: 1 }); for (let i = 0; i < PRINTS; i++) { const p = mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14), m, false, true); scene.add(p); prints.push(p); } }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }

const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
let puffUsed = 0, printUsed = 0;
function sprayStream(n, life, now, emit, size = 0.07) {
  for (let k = 0; k < n && puffUsed < PUFF; k++) {
    const cyc = (now + k * life / n) / life, age = (cyc % 1) * life, tb = now - age, e = emit(tb, Math.floor(cyc) * 31 + k);
    const p = puffs[puffUsed++]; if (!e.on || tb < 0) continue;
    const j = Math.floor(cyc) * 7 + k, rx = hash(j, 1) - 0.5, ry = hash(j, 2), rz = hash(j, 3) - 0.5;
    const vx = e.v[0] + rx * 1.4, vy = e.v[1] * (0.6 + ry * 0.8), vz = e.v[2] + rz * 1.4;
    const y = e.p[1] + vy * age - 4.9 * age * age; if (y < 0) continue;
    p.visible = true; p.position.set(e.p[0] + vx * age, y, e.p[2] + vz * age);
    const s = size * (0.6 + hash(j, 4) * 0.8) * (1 - 0.5 * age / life); p.scale.setScalar(s); p.rotation.set(age * 5 + k, age * 3, 0);
  }
}
function burst(n, t0, now, origin, dir, spread = 1.2, size = 0.07, floor = 0) {
  const age = now - t0; if (age < 0 || age > 0.9) return;
  for (let k = 0; k < n && puffUsed < PUFF; k++) {
    const p = puffs[puffUsed++];
    const vx = dir[0] + (hash(k + t0 * 13, 11) - 0.5) * spread * 2, vy = dir[1] * (0.5 + hash(k + t0 * 13, 12)), vz = dir[2] + (hash(k + t0 * 13, 13) - 0.5) * spread * 2;
    const y = origin[1] + vy * age - 4.9 * age * age; if (y < floor) continue;
    p.visible = true; p.position.set(origin[0] + vx * age, y, origin[2] + vz * age);
    p.scale.setScalar(size * (0.6 + hash(k, 14) * 0.8) * (1 - age / 0.9)); p.rotation.set(age * 6 + k, age * 4, 0);
  }
}
function print(x, z, y = 0, show = 1, s = 0.1) {
  if (printUsed >= PRINTS || show <= 0) return; const p = prints[printUsed++];
  p.visible = true; p.position.set(x, y + 0.004, z); p.scale.set(s * Math.min(1, show), 0.006, s * 1.15 * Math.min(1, show));
}
const pawW = (i = 0) => { const v = new THREE.Vector3(0, -0.4, 0.06); R.legs[i].localToWorld(v); return v; };
// 猫的小动作 (在 cat.update 之后调用)
function pose(o = {}) {
  const bp = R.bodyPivot;
  bp.rotation.set(0, 0, 0);
  if (o.sit) { bp.rotation.x = -0.32 * o.sit; bp.position.y += 0.08 * o.sit; R.legs.forEach(l => { l.rotation.x = 0.32 * o.sit; }); }
  if (o.crouch) { bp.rotation.x = 0.1 * o.crouch; bp.position.y -= 0.1 * o.crouch; R.legs.forEach(l => { l.rotation.x = -0.25 * o.crouch; }); }
  if (o.wiggle) bp.rotation.y = o.wiggle * 0.12 * Math.sin(o.t * 22);
  if (o.shake) bp.rotation.z = o.shake * 0.22 * Math.sin(o.t * 38);
  if (o.tail !== undefined) { const c = R.chains[0]; c.root.rotation.x = o.tail; }
  if (o.tailSwish) R.chains[0].segs.forEach((s, j) => { s.rotation.z = 0.3 * Math.sin(o.t * 5 - j * 0.5); });
}
// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.4)); y += 5 * Math.sin(age * 2.6);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); ctx.fill(); ctx.restore();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.35)), col, '#ffffff', 12); }
function bubble(s, x, y, size, age, tailDir = 1) {
  if (age < 0) return;
  const k = back(age / 0.4); y += 6 * Math.sin(age * 2.2);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tailDir * w * 0.12, h / 2 - 4); ctx.lineTo(tailDir * w * 0.3, h / 2 + 30); ctx.lineTo(tailDir * w * 0.3 - tailDir * 34, h / 2 - 4); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); txt(s, 0, 3, size, INK); ctx.restore();
}
function arrow(x0, y0, x1, y1, col, age) {   // 指示箭头 (画出来)
  if (age < 0) return; const p = smooth(age / 0.35);
  const x = lerp(x0, x1, p), y = lerp(y0, y1, p);
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
  if (p > 0.9) { const a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 30 * Math.cos(a - 0.5), y1 - 30 * Math.sin(a - 0.5)); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 30 * Math.cos(a + 0.5), y1 - 30 * Math.sin(a + 0.5)); ctx.stroke(); }
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , state, tag, meter, meterEn] = sc;
  if (!state) return;
  const warm = meter === '暖和值', safe = meter === '安全感';
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.75)))));
  const x = 40, y = 330;
  txt(meter, x, y, 48, '#fff', INK, 9, 'left');
  txt(meterEn, x, y + 40, 22, '#fff', INK, 5, 'left');
  const ns = 104 * (0.75 + 0.25 * back(lt / 0.45));
  const col = v >= 100 ? '#ffe14a' : warm && v < 50 ? '#9fd4ff' : '#fff';
  txt(String(v), x, y + 118, ns, col, INK, 11, 'left');
  ctx.font = `bold ${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 136, 46, col, INK, 8, 'left');
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 190, 280, 22, 11); ctx.fill();
  ctx.fillStyle = v >= 100 ? '#ffd23f' : warm ? (v < 50 ? '#6fc0f5' : '#ffab5e') : '#ff7aa6'; ctx.beginPath(); ctx.roundRect(x + 3, y + 193, Math.max(16, 274 * v / 100), 16, 8); ctx.fill();
  txt(`状态：${state}`, x, y + 252, 34, '#fff', INK, 7, 'left');
  ctx.fillStyle = safe ? MINT : warm ? ICE : RED; ctx.font = `bold 30px ${FONT}`; const tw = ctx.measureText(tag).width + 44;
  const tk = back(clamp((lt - 0.3) / 0.4));
  ctx.save(); ctx.translate(x + tw / 2, y + 316); ctx.scale(tk, tk);
  ctx.beginPath(); ctx.roundRect(-tw / 2, -25, tw, 50, 25); ctx.fill(); txt(tag, 0, 2, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1555 - (lines.length - 1) * 44;
  let fs = 70; ctx.font = `bold ${fs}px ${FONT}`;
  while (fs > 44 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `bold ${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.15 - i * 0.25; if (u > 0) txt(l, 540, y0 + i * 92, Math.max(8, fs * back(u / 0.4)), '#ffe14a', '#5a2c48', 15); });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1010) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.5) { ctx.globalAlpha = clamp((lt - 0.5) / 0.3); txt(en, 540, y0 + lines.length * 92 - 20, ew, '#fff', INK, 7, 'center', false); ctx.globalAlpha = 1; }
}
function card(lines, y, age, w = 900) {   // 白色清单卡片
  if (age < 0) return;
  const k = back(age / 0.45), h = 86 + lines.length * 96;
  ctx.save(); ctx.translate(540, y + h / 2); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(66,38,63,0.28)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 36); ctx.fill(); ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const PORCH_Y = 0.2;

function setup(name, lt, dur, gt) {
  room.visible = false; yard.visible = true; stage.visible = stageSnow.visible = stageRing.visible = false;
  girl.root.visible = true; cat.root.visible = true; flake.visible = false; snow.visible = true;
  hearts.forEach(h => h.visible = false); puffs.forEach(p => p.visible = false); prints.forEach(p => p.visible = false); puffUsed = printUsed = 0;
  headSnow.visible = false; bodySnow.visible = false; towel.visible = false; towelHead.visible = false;
  towel.scale.setScalar(1); towelHead.scale.setScalar(1);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(CS);
  hemi.intensity = 1.55; hemi.color.set('#f6f2ff'); hemi.groundColor.set('#bcb0d8'); sun.intensity = 2.2; sun.color.set('#fff3e6');
  sun.position.set(4, 9, 7); sun.target.position.set(0, 0, 0); lampLight.intensity = 0; porchLight.intensity = 0; roomLamp.intensity = 0; shadeMat.emissiveIntensity = 0;
  warmMats.forEach(m => m.color.set('#ffd99a')); lampMats.forEach(m => m.color.set('#e8e4d6'));
  setSky('#6fa8ea', '#dce9fb');
  const U = snow.material.uniforms; U.uFall.value = 0.9; U.uWind.value = 0.15; U.uAlpha.value = 1; U.uSize.value = 0.28;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  switch (name) {
    case 'title': {   // 屋里: 猫趴在沙发上, 盯着窗外的雪, 脑袋跟着雪花上下动; 主人已经穿好冬装
      room.visible = true; yard.visible = false; snow.visible = false;
      drawWindow(gt);
      cat.root.position.set(-1.6, 0.7, -3.25); cat.root.rotation.y = Math.PI;
      const turn = smooth((lt - 2.0) / 0.4);
      cat.update(gt, { pitch: -0.3 + 0.12 * Math.sin(gt * 2.2) * (1 - turn), yaw: 0.35 * Math.sin(gt * 1.3) * (1 - turn) - 0.7 * turn, look: 0.4 * Math.sin(gt * 1.3), lookY: -0.8 * (1 - turn) });
      R.legs.forEach(l => { l.rotation.x = -0.25; });
      pose({ t: gt, tail: -0.5, tailSwish: true });
      girl.root.position.set(0.95, 0, -2.2); girl.root.rotation.y = -0.45;
      girl.update(gt, { look: -0.7, headYaw: -0.45, wave: lt > 1.4 });
      camPos = [-0.2, 2.0, 8.6]; camTgt = [-0.35, 1.6, -2.6]; fov = 40;
      sun.position.set(2, 8, 6); sun.target.position.set(-0.6, 0, -2.5);
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('?', x - 70, y - 40, 90, LAV, lt - 1.8); });
      break;
    }
    case 'door': {    // 门开了: 猫慢慢走到门口, 停在门廊边上蹲下, 耳朵朝前, 脑袋跟着雪花转
      const walkU = smooth(lt / 1.4), cz = lerp(WALLZ - 0.5, WALLZ + 1.0, walkU);
      cat.root.position.set(0.05, PORCH_Y, cz);
      const sit = smooth((lt - 1.5) / 0.4);
      const look = smooth((lt - 3.2) / 0.3) * (1 - smooth((lt - 4.3) / 0.3));
      cat.update(gt, { walk: lt < 1.4 ? 1 : 0, yaw: lt > 1.6 ? 0.45 * Math.sin(gt * 1.6) * (1 - look) + look * 0.9 : 0, pitch: lt > 1.6 ? -0.15 + 0.1 * Math.sin(gt * 2.4) : 0.05,
        tilt: lt > 2.2 && lt < 3.2 ? 0.25 : 0, eyes: 'normal', look: look ? 1 : 0.5 * Math.sin(gt * 1.6), lookY: -0.5 });
      pose({ sit: 0.6 * sit, t: gt, tail: lt < 1.5 ? -0.15 : -0.6, tailSwish: lt > 1.5 });
      girl.root.position.set(0.85, PORCH_Y, WALLZ + 1.05); girl.root.rotation.y = -0.45;
      girl.update(gt, { look: -0.6, headYaw: -0.3, nod: lt > 3.2 && lt < 4.0 });
      girl.root.position.y += PORCH_Y;
      camPos = [2.2, 1.6, 7.8]; camTgt = [0.4, 1.7, WALLZ + 1.0]; fov = 38;
      sun.target.position.set(0, 0, WALLZ);
      L(() => pill('耳朵朝前：在认真看、认真听', 540, 1300, 42, SKY, '#fff', lt - 1.9));
      L(() => { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('想出去看看吗？', x - 40, y - 20, 48, lt - 3.2, 1); });
      break;
    }
    case 'touch': {   // 贴地低机位: 伸出一只爪 → 碰到雪 → “凉！”猛缩回 → 疯狂甩爪 → 退回门垫, 舔爪子
      const back_ = smooth((lt - 3.0) / 0.5), cz = lerp(WALLZ + 1.22, WALLZ + 0.75, back_);
      cat.root.position.set(0.05, PORCH_Y, cz);
      const shock = lt > 1.25 && lt < 1.7, shaking = lt > 1.55 && lt < 2.9, licking = lt > 3.6;
      cat.update(gt, { pitch: licking ? 0.55 + 0.06 * Math.sin(gt * 12) : lt < 1.25 ? 0.35 : 0.1, yaw: licking ? 0.25 : lt < 1.25 ? -0.1 : 0.15 * Math.sin(gt * 3),
        eyes: shock ? 'dot' : licking ? 'half' : 'normal', mouth: shock ? 'o' : 'w', ears: shock ? 0.7 : shaking ? 0.35 : 0, look: 0, lookY: lt < 1.25 ? 1 : 0.4, hop: shock ? 0.15 : 0 });
      pose({ crouch: lt < 1.25 ? 0.5 : 0, sit: lt > 3.4 ? 0.6 : 0, t: gt, tail: shock ? 0.05 : -0.5 });
      // 左前爪: 慢慢伸出去 (1.1 落在雪上) → 1.25 猛缩 → 甩甩甩 → 落地 → 舔
      let a = -0.6;
      if (lt < 1.1) a = lerp(-0.2, -0.75, smooth(lt / 0.6)) + 0.35 * smooth((lt - 0.6) / 0.5);
      else if (lt < 1.25) a = -0.4;
      else if (lt < 1.55) a = lerp(-0.4, -1.3, smooth((lt - 1.25) / 0.15));
      else if (lt < 2.9) a = -1.25 + 0.4 * Math.sin(gt * 42);
      else if (lt < 3.6) a = lerp(-1.25, 0, smooth((lt - 2.9) / 0.3));
      else a = -1.5 + 0.08 * Math.sin(gt * 12);
      R.legs[0].rotation.x = a; if (shaking) R.legs[0].rotation.z = 0.25 * Math.sin(gt * 42 + 1);
      const pz = WALLZ + 1.52;
      print(-0.03, pz, PORCH_Y, lt > 1.1 ? 1 : 0, 0.13);
      burst(14, 1.15, lt, [-0.05, 0.24, pz], [0, 1.2, 0.3], 0.5, 0.04, PORCH_Y);
      cat.root.updateMatrixWorld(true);
      for (let k = 0; k < 4; k++) { const p = pawW(0); burst(10, 1.6 + k * 0.3, lt, [p.x, p.y, p.z], [0, 1.4, 0.4], 1.6, 0.035, 0); }
      girl.root.position.set(-1.5, PORCH_Y, WALLZ + 0.5); girl.root.rotation.y = 0.5; girl.update(gt, { look: 0.6, headYaw: 0.3, shock: shock });
      camPos = [5.2, 1.2, WALLZ + 7.4]; camTgt = [-0.05, 0.95, WALLZ + 1.1]; fov = 34;
      L(() => { if (lt < 2.2) { const [x, y] = proj(R.headPivot, [0, 1.3, 0]); pop('凉！', x + 150, y - 40, 96, ICE, lt - 1.25); } });
      L(() => { if (shaking) { const p = pawW(0); const [x, y] = projW([p.x, p.y, p.z]); pop('甩甩甩', x - 180, y - 40, 64, PINK, lt - 1.7); } });
      L(() => pill('肉垫神经多，对冷很敏感', 540, 1300, 42, LAV, '#fff', lt - 2.2));
      L(() => { const [x, y] = proj(R.headPivot, [0, 1.4, 0]); if (licking) pop('舔干净', x + 140, y - 30, 56, MINT, lt - 3.8); });
      break;
    }
    case 'pounce': {  // 院子里: 一片大雪花飘下来 → 眼睛跟着 → 压低身子扭屁股 → 扑! → 扎进雪里, 顶着一撮雪抬头
      const C0 = [-0.5, 0, 0.4];
      const jumpU = clamp((lt - 2.6) / 0.5), jump = smooth(jumpU);
      cat.root.position.set(lerp(C0[0], C0[0] + 1.2, jump), Math.sin(Math.PI * jumpU) * 0.75 - 0.08 * smooth((lt - 3.1) / 0.15), C0[2] + 0.1 * jump);
      cat.root.rotation.y = 1.25;
      // 雪花轨迹: 从高处左右飘落, 3.0 被扑到
      const fx = C0[0] + 1.25 + 0.35 * Math.sin(lt * 2.2), fy = lerp(2.6, 0.55, smooth(lt / 3.0)), fz = C0[2] + 0.1;
      const crouch = smooth((lt - 1.5) / 0.3) * (1 - jump);
      const tgt = new THREE.Vector3(fx, fy, fz);
      const land = lt > 3.1, surprise = lt > 3.1 && lt < 3.7;
      const head = { x: cat.root.position.x + Math.sin(1.25) * 0.75 * CS, y: cat.root.position.y + 1.0 * CS };
      const pitchTo = clamp(Math.atan2(head.y - fy, Math.max(0.3, fx - head.x)) * 0.5, -0.35, 0.35);
      cat.update(gt, { pitch: land ? (surprise ? 0.3 : -0.1) : pitchTo, yaw: land ? 0.2 * Math.sin(gt * 2) : 0.15 * Math.sin(lt * 2.2), eyes: surprise ? 'dot' : land ? 'happy' : 'normal',
        look: land ? 0 : 0.6 * Math.sin(lt * 2.2), lookY: land ? 0 : clamp((head.y - fy) * 0.8, -1, 1), ears: crouch * 0.25, hop: lt > 3.9 ? 0.6 : 0, mouth: surprise ? 'o' : 'w' });
      pose({ crouch, wiggle: lt > 1.8 && lt < 2.6 ? 1 : 0, t: gt, tail: crouch > 0.5 ? -1.4 : -0.3, tailSwish: lt < 2.6 });
      if (jumpU > 0 && jumpU < 1) R.legs.forEach(l => { l.rotation.x = -1.1; });
      if (lt < 3.05) { flake.visible = true; flake.position.copy(tgt); flake.scale.setScalar(0.32 + 0.03 * Math.sin(lt * 6)); flake.material.rotation = lt * 1.2; }
      headSnow.visible = land;
      burst(40, 3.1, lt, [C0[0] + 1.5, 0.1, C0[2] + 0.1], [0, 2.6, 0], 1.4, 0.08);
      for (let i = 0; i < 4; i++) print(C0[0] + (i % 2 ? 0.12 : -0.12), C0[2] + 0.1 + (i < 2 ? -0.15 : 0.15), 0, 1, 0.1);
      print(C0[0] + 1.6, C0[2] + 0.1, 0, lt > 3.1 ? 1 : 0, 0.42);
      girl.root.position.set(-1.45, 0, -1.3); girl.root.rotation.y = 0.55; girl.update(gt, { look: 0.6, headYaw: 0.35, shock: surprise, wave: lt > 3.9 });
      camPos = [0.4, 1.7, 8.8]; camTgt = [0.2, 1.1, 0.2]; fov = 36;
      L(() => { if (lt < 2.6) { const [x, y] = projW([fx, fy, fz]); pill('盯——', x + 120, y - 60, 44, SKY, '#fff', lt - 0.5); } });
      L(() => { if (lt > 1.8 && lt < 2.7) { const [x, y] = proj(cat.root, [0, 0.9, -1.2]); pop('扭扭', x - 80, y - 40, 60, PINK, lt - 1.8); } });
      L(() => { const [x, y] = proj(R.headPivot, [0, 1.3, 0]); pop('噗！', x + 120, y - 60, 100, RED, lt - 3.1); });
      L(() => pill('看到会动的小东西，就想扑', 540, 1300, 42, MINT, '#fff', lt - 3.6));
      break;
    }
    case 'retreat': { // 风大了: 抖掉一身雪 → 冲主人喵一声 → 一路小跑回门口, 缩在门垫上
      setSky('#86a3da', '#d6def2'); hemi.intensity = 1.4; sun.intensity = 1.8; sun.color.set('#eef2ff');
      U.uWind.value = 1.8; U.uFall.value = 1.2;
      const runU = smooth((lt - 1.9) / 1.4);
      const p0 = [0.9, 0, 0.6], p1 = [0.1, PORCH_Y, WALLZ + 0.75];
      const ramp = smooth((lt - 2.9) / 0.25);
      cat.root.position.set(lerp(p0[0], p1[0], runU), lerp(0, PORCH_Y, ramp) + (runU > 0 && runU < 1 ? 0.08 * Math.abs(Math.sin(gt * 14)) : 0), lerp(p0[2], p1[2], runU));
      cat.root.rotation.y = lt < 1.8 ? 0.4 : lt < 3.3 ? Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) : lerp(Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) + Math.PI * 2, Math.PI * 2 + 0.15, smooth((lt - 3.3) / 0.4));
      const shake = lt > 0.1 && lt < 0.9 ? 1 : 0, meow = lt > 1.0 && lt < 1.6;
      cat.update(gt, { walk: runU > 0 && runU < 1 ? 1.4 : 0, eyes: shake ? 'happy' : lt > 3.6 ? 'half' : 'normal', mouth: meow ? 'o' : 'w', ears: lt > 3.6 ? 0.45 : shake ? 0.5 : 0.1,
        yaw: meow ? -0.7 : 0, pitch: meow ? -0.25 : 0.05, look: meow ? -0.8 : 0 });
      pose({ shake, sit: lt > 3.6 ? 0.7 : 0, t: gt, tail: lt > 3.6 ? -2.0 : -0.4 });
      bodySnow.visible = lt < 0.5; headSnow.visible = lt < 0.5;
      if (shake) sprayStream(50, 0.5, lt, tb => ({ on: tb > 0.1 && tb < 0.9, p: [p0[0], 0.75, p0[2] - 0.2], v: [(hash(Math.floor(tb * 40)) - 0.5) * 4, 1.6, (hash(Math.floor(tb * 40), 2) - 0.5) * 4] }), 0.05);
      for (let i = 0; i < 12; i++) { const u = i / 11, tb = 1.9 + u * 1.2; print(lerp(p0[0], p1[0], u * 0.85) + (i % 2 ? 0.1 : -0.1), lerp(p0[2], p1[2], u * 0.85), 0, lt > tb ? 1 : 0, 0.09); }
      girl.root.position.set(0.95, PORCH_Y, WALLZ + 0.45); girl.root.rotation.y = -0.15;
      girl.update(gt, { look: 0.2, headYaw: -0.1, reach: lt > 1.4 && lt < 3.4, blow: true });
      girl.root.position.y += PORCH_Y;
      camPos = [-1.2, 2.0, 8.6]; camTgt = [0.25, 1.15, -0.4]; fov = 38;
      L(() => { const [x, y] = proj(cat.root, [0, 1.6, 0]); if (lt < 1.0) pop('抖抖抖', x - 60, y - 50, 64, SKY, lt - 0.15); });
      L(() => { const [x, y] = proj(R.headPivot, [0, 1.2, 0]); if (lt > 1.0 && lt < 2.2) bubble('喵～！', x - 60, y - 40, 54, lt - 1.0, -1); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('冷了吧？', x + 30, y - 20, 48, lt - 3.4, -1); });
      L(() => pill('身上的毛湿了，就不保暖了', 540, 1300, 42, ICE, '#fff', lt - 1.7));
      break;
    }
    case 'why': {     // 紫色雪台: 猫咪从天而降, 落地弹两下; 四条原因逐条弹出
      yard.visible = false; stage.visible = stageSnow.visible = stageRing.visible = true; stage.material.color.set('#c7b2f0'); girl.root.visible = false;
      setSky('#9b7ee0', '#d8c6f6'); U.uAlpha.value = 0.9;
      const drop = (1 - bounce(lt / 0.8)) * 5;
      cat.root.position.set(0, drop, 0.2); cat.root.rotation.y = 0.45 + 0.25 * Math.sin(lt * 0.6); cat.root.scale.setScalar(1.0);
      cat.update(gt, { eyes: lt < 0.9 ? 'dot' : 'normal', yaw: -0.35 * Math.sin(lt * 1.1), tilt: 0.18 * Math.sin(lt * 1.5), look: 0.5 * Math.sin(lt * 1.1) });
      pose({ sit: lt > 0.9 ? 0.5 : 0, t: gt, tail: -0.3, tailSwish: true });
      [['祖先是非洲野猫：住在干燥温暖的地方', SKY], ['猫觉得舒服的温度，比人高不少', PINK], ['肉垫很敏感：又冰又湿最难受', LAV], ['毛一湿就不保暖：所以讨厌弄湿', ICE]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 300 + i * 124, 38, '#ffffff', c, lt - 0.6 - i * 0.85)));
      camPos = [0, 2.2, 11.0]; camTgt = [0, 2.0, 0]; fov = 30;
      break;
    }
    case 'care': {    // 门廊: 主人用小毛巾给它擦干; 清单卡片逐条弹出
      cat.root.position.set(0.45, PORCH_Y, WALLZ + 0.85); cat.root.rotation.y = -0.45;
      const tk = back(clamp((lt - 0.4) / 0.4)), off = smooth((lt - 3.4) / 0.3);
      towel.visible = lt > 0.4 && lt < 3.7; towel.scale.setScalar(Math.max(0.01, tk * (1 - off)));
      towelHead.visible = towel.visible; towelHead.scale.setScalar(Math.max(0.01, tk * (1 - off)));
      towel.position.x = 0.05 * Math.sin(gt * 14) * (lt < 3.4 ? 1 : 0);
      const happy = lt > 3.7;
      cat.update(gt, { eyes: happy ? 'happy' : 'half', ears: lt < 3.4 ? 0.3 : 0, yaw: -0.4 + 0.1 * Math.sin(gt * 5), look: -0.6, hop: lt > 4.0 ? 0.45 : 0 });
      pose({ sit: 0.6, t: gt, tail: -0.2, tailSwish: happy });
      girl.root.position.set(-0.45, PORCH_Y, WALLZ + 0.65); girl.root.rotation.y = 0.85;
      girl.update(gt, { reach: lt > 0.2 && lt < 3.5, look: 0.6, headYaw: 0.2, nod: lt > 3.6 });
      girl.root.position.y += PORCH_Y;
      if (lt > 3.4) burst(14, 3.45, lt, [0.45, 1.0, WALLZ + 0.85], [0, 1.6, 0], 1.2, 0.05, PORCH_Y);
      camPos = [0.4, 2.4, 13.6]; camTgt = [0.1, 2.15, WALLZ + 0.6]; fov = 30;
      const tips = [['① 室内猫：隔着窗户看雪就好', SKY], ['② 想出门玩：陪着它，几分钟就回', PINK], ['③ 回家：擦干脚掌，擦掉融雪剂', MINT], ['④ 冬天开车前：先拍拍引擎盖', MAUVE]];
      L(() => card(tips, 250, lt - 0.3));
      tips.forEach(([s, c], i) => L(() => { const a = lt - 0.7 - i * 0.9; if (a < 0) return; const k = back(clamp(a / 0.35)); ctx.save(); ctx.translate(140, 343 + i * 96); ctx.scale(k, k); txt(s, 0, 0, 44, c, null, 0, 'left'); ctx.restore(); }));
      L(() => pill('冬天猫咪爱钻进发动机舱取暖', 540, 790, 36, MAUVE, '#fff', lt - 3.6));
      L(() => { const [x, y] = proj(R.headPivot, [0, 1.4, 0]); pop('暖和了～', x + 40, y - 30, 58, PINK, lt - 3.8); });
      break;
    }
    case 'back': {    // 夜里客厅: 窗外还在下雪; 猫窝在沙发上, 主人轻轻摸它的头 (回扣开头: 窗边看雪)
      room.visible = true; yard.visible = false; snow.visible = false;
      drawWindow(gt * 0.6, 1);
      hemi.color.set('#ffe2d0'); hemi.groundColor.set('#a48ac8'); hemi.intensity = 1.15; sun.color.set('#ffcf9a'); sun.intensity = 1.3;
      sun.position.set(2, 8, 6); sun.target.position.set(-0.6, 0, -2.5);
      roomLamp.intensity = 4; shadeMat.emissiveIntensity = 1.0;
      cat.root.position.set(-1.25, 0.7, -3.05); cat.root.rotation.y = 0.5;
      const pet = smooth((lt - 1.2) / 0.6);
      cat.update(gt, { eyes: pet > 0.5 ? 'happy' : 'half', yaw: 0.2 + 0.15 * pet, pitch: -0.15 * pet, tilt: 0.25 * pet, look: 0.4 });
      pose({ sit: 0.4, t: gt, tail: -1.7 });
      girl.root.position.set(0.05, 0, -2.3); girl.root.rotation.y = -0.55;
      girl.update(gt, { armLZ: lerp(-0.1, -0.85, pet), armLX: lerp(0, -0.55, pet) + 0.06 * Math.sin(gt * 4) * pet, look: -0.6, headYaw: -0.35 });
      hearts.forEach((h, i) => { h.visible = lt > 1.8; const u = (lt * 0.3 + i / 14) % 1; h.position.set(-1.0 + Math.sin(i * 2.1) * 1.4 + 0.2 * Math.sin(lt * 2 + i), 1.0 + u * 2.8, -2.6 + Math.cos(i) * 0.4); h.scale.setScalar(0.26 * Math.sin(Math.PI * u) + 0.01); });
      const crane = smooth(lt / dur);
      camPos = [lerp(1.4, 0.6, crane), lerp(2.9, 2.1, crane), lerp(7.6, 6.6, crane)]; camTgt = [-0.8, 1.45, -2.7]; fov = 40;
      L(() => { const [x, y] = proj(R.headPivot, [0, 1.3, 0]); pop('呼噜呼噜', x - 30, y - 60, 56, MAUVE, lt - 2.0); });
      break;
    }
    case 'end': {
      yard.visible = false; stage.visible = stageSnow.visible = stageRing.visible = true; stage.material.color.set('#f2bcd2'); setSky('#e9a0c2', '#ffd6e4');
      U.uAlpha.value = 0.9;
      girl.root.position.set(-0.75, 0, -0.3); girl.root.rotation.y = 0.25; girl.update(gt, { wave: true, look: 0.4, headYaw: 0.2 });
      cat.root.position.set(0.85, 0, 0.5); cat.root.rotation.y = -0.35; cat.root.scale.setScalar(0.95);
      cat.update(gt, { hop: 0.7, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2) });
      pose({ t: gt, tail: -0.15, tailSwish: true });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.4, 0.3 + u * 4.5, Math.cos(i * 1.3) * 0.8); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 13.0]; camTgt = [0, 2.9, 0]; fov = 30;
      break;
    }
  }
  camera.fov = fov; camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  scene.updateMatrixWorld(true);
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 轻 punch-in 回弹 + 慢推 + 手持轻晃; 扑的那一下轻微震屏
  const push = 1 - 0.06 * (lt / dur) - 0.08 * (1 - back(lt / 0.5));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'touch' ? 0.015 : 0.05, sh = name === 'pounce' && lt > 3.1 && lt < 3.4 ? 0.03 : 0;
  pos.x += amp * Math.sin(lt * 0.8 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.1 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  const wind = name === 'retreat' ? 2.5 : 1;
  trees.forEach((c, k) => { c.rotation.z = 0.025 * wind * Math.sin(gt * 1.3 * wind + k); });
  snowman.rotation.y = -0.25 + 0.03 * Math.sin(gt * 1.1);
  snow.position.set(camTgt[0], 0, camTgt[2]);
  snow.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (window.CLEAN) return out.toDataURL('image/png');
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.55);
    ctx.save(); ctx.translate(540, 360); ctx.scale(a, a);
    ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -170, 900, 340, 40); ctx.fill(); ctx.restore();
    txt('假如猫咪第一次见到雪', 0, -62, 80, INK); txt('会发生什么？', 0, 62, 96, MAUVE); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('它会害怕吗？', 540, 1520, 72, '#ffe14a', '#5a2c48', 14);
    txt('Is your cat afraid of snow?', 540, 1600, 32, '#fff', INK, 7, 'center', false);
    ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    ctx.save(); ctx.translate(540, 330); ctx.scale(back(lt / 0.55), back(lt / 0.55));
    ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-460, -110, 920, 220, 36); ctx.fill(); ctx.restore();
    txt('下雪天，陪它隔着窗户看雪吧', 0, 0, 62, '#a2285e'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家猫第一次见雪是什么反应？', 540, 500, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.4) / 0.4);
    txt('评论区告诉我 ↓', 540, 585, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.9) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.9) / 0.9)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.96);
};
window.READY = true;
