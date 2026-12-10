// 《假如你家泰迪一年不剪毛，会发生什么？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主题: 泰迪的毛会一直长, 它自己剪不了 —— 它的舒服和漂亮, 全靠你. (分镜见 ../SHOTLIST.md)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeTeddy, TEDDY } from './teddy.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 天数起, 天数止, 字幕, 英文, 你的状态, 豆豆的状态, 红标签]
const SCENES = [
  [4.5, 'o_intro', 0, 0, '先认识一下豆豆：它是一只“泰迪”\n可世界上并没有“泰迪”这个品种', 'Meet Doudou, a "teddy". But there is no dog breed called "teddy".', '', '', ''],
  [5.5, 'o_water', 0, 0, '它的祖先是贵宾犬，几百年前在欧洲\n是帮猎人下水叼回野鸭的水猎犬', 'Its ancestor is the poodle, a water dog that fetched ducks for hunters in Europe.', '', '', ''],
  [5.0, 'o_clip', 0, 0, '据说夸张的“狮子装”原本很实用：\n胸口关节留毛保暖，其余剪短游得快', 'The famous poodle clip is said to be practical: warm joints and chest, less drag in water.', '', '', ''],
  [5.0, 'o_size', 0, 0, '后来人们培育出越来越小的体型\n泰迪大多是玩具或迷你贵宾', 'Later, smaller sizes were bred. Most "teddies" are toy or miniature poodles.', '', '', ''],
  [5.0, 'o_bear', 0, 0, '把脸剪圆、耳朵修短，像只泰迪熊\n这种造型在亚洲很流行，就被叫成了“泰迪”', 'Round face, short ears, like a teddy bear. The cut got popular in Asia, and the name stuck.', '', '', ''],
  [6.0, 'm1', 0, 30, '第1个月：毛长长一圈，脸更圆了\n泰迪的毛会一直长，不会停', 'Month 1: rounder and fluffier. A poodle\'s hair just keeps growing.', '疯狂拍照', '变成毛绒玩具', '毛量 ×2'],
  [3.5, 'm3', 30, 90, '第3个月：刘海盖住了眼睛\n看不清路，一头撞上桌腿', 'Month 3: the bangs cover its eyes. It walks straight into the table.', '找遥控器', '撞桌腿', '视野 -50%'],
  [6.0, 'm6', 90, 180, '第6个月：卷毛开始打结\n掉下的毛不落地，全缠在卷里', 'Month 6: the curls start to mat. Shed hair gets trapped in the curls.', '梳子卡住了', '一梳就疼', '打结 +99'],
  [7.5, 'climax', 180, 365, '第1年：家里多了一朵云\n豆豆呢？？', 'Year 1: there\'s a cloud in the living room. Where is Doudou??', '找狗', '我在这儿！', '毛量爆表！'],
  [7.5, 'why', 0, 0, '为什么泰迪一定要剪毛？\n毛一直长、很少掉，只能靠人剪', 'Why must a teddy be groomed? The hair keeps growing and rarely sheds.', '', '', ''],
  [10.0, 'back', 0, 0, '它不会自己剪毛\n它的舒服和漂亮，全靠你', 'It can\'t cut its own hair. Its comfort and its looks are up to you.', '给它剪毛', '轻了三斤', '剪完啦'],
  [4.5, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['豆豆呢？？？', '一朵会动的云', '笑死我了', '这是羊吧', '遥控器在狗身上！', '哈哈哈哈哈', '快去剪毛',
  '我家泰迪也这样', '+1', '毛量惊人', '主人被埋了', '云朵成精', '谁懂啊', '狗：我在这儿！', '泰迪yyds', '剪毛预约了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', GOLD = '#f0a020', ORANGE = '#ee7a3c';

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
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const aimSun = (x, z, dir = [4, 9, 6]) => { sun.target.position.set(x, 0, z); sun.position.set(x + dir[0], dir[1], z + dir[2]); };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 布景: 客厅 (沙发 + 茶几 + 落地镜 + 狗窝)
const room = new THREE.Group(); scene.add(room);
const frontWall = new THREE.Group(); scene.add(frontWall);   // 镜子里才看得见的“第四面墙”
const WALL_Z = -3.4;
let glassMat; const curtains = [];
const TABLE = [-1.2, 0.3], TLEG = [-0.42, 0.7];                  // 茶几中心 / 豆豆撞上的那条桌腿
const SOFA = [-1.7, -2.7];
const M = new THREE.Vector3(2.8, 0, -1.3), MN = new THREE.Vector3(-0.6, 0, 0.8), MS = new THREE.Vector3(0.8, 0, 0.6);   // 落地镜: 位置 / 朝向 / 右手方向
const remoteOnTable = new THREE.Group();
const tableG = new THREE.Group(); room.add(tableG);
let mirror;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, WALL_Z); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(14, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 2.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(14, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.2, 4.5, 2.6); room.add(rightW);
  // 第四面墙 (只在镜子镜头里出现): 门 + 挂画
  const fw = mesh(new THREE.PlaneGeometry(16, 9), std('#c9b0ee'), false, true); fw.rotation.y = Math.PI; fw.position.set(0, 4.5, 7.5); frontWall.add(fw);
  const fd = box(1.4, 3.2, 0.1, '#ffffff', 0.03); fd.position.set(-2.2, 1.6, 7.42); frontWall.add(fd);
  const art = box(1.6, 1.1, 0.06, '#ffd36e', 0.03); art.position.set(0.8, 2.6, 7.44); frontWall.add(art);
  // 窗 + 马卡龙小城
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat); glass.position.set(1.4, 3.2, WALL_Z + 0.02); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.4, 4.2], [2.7, 0.16, 1.4, 2.2], [0.16, 2.1, 0.1, 3.2], [0.16, 2.1, 2.7, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, WALL_Z + 0.07); room.add(f);
  }
  for (const x of [-0.1, 2.9]) {
    const piv = new THREE.Group(); piv.position.set(x, 4.45, WALL_Z + 0.2); room.add(piv);
    const c = box(0.5, 2.7, 0.1, '#ffd36e', 0.04); c.position.y = -1.35; piv.add(c); curtains.push(piv);
  }
  // 珊瑚色沙发 + 靠垫
  const sofaM = std('#f07f8a');
  const sb = box(3.0, 0.62, 1.2, sofaM, 0.12); sb.position.set(SOFA[0], 0.36, SOFA[1]); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(SOFA[0], 1.1, SOFA[1] - 0.45); room.add(sr);
  for (const x of [-1.55, 1.55]) { const a = box(0.4, 0.95, 1.2, sofaM, 0.12); a.position.set(SOFA[0] + x, 0.5, SOFA[1]); room.add(a); }
  for (const [x, c] of [[-0.7, '#ffd36e'], [0.75, '#9fd4f0']]) { const cu = box(0.7, 0.6, 0.22, c, 0.1); cu.position.set(SOFA[0] + x, 1.0, SOFA[1] - 0.2); cu.rotation.z = x * 0.15; room.add(cu); }
  // 茶几 (白色台面 + 四条薄荷绿桌腿)
  const top = box(1.8, 0.12, 1.0, '#ffffff', 0.04); top.position.set(TABLE[0], 0.86, TABLE[1]); tableG.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(0.12, 0.82, 0.12, '#8fd8c0', 0.03); l.position.set(TABLE[0] + sx * 0.78, 0.41, TABLE[1] + sz * 0.4); tableG.add(l); }
  const mug = mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 16), std('#ff9fbd')); mug.position.set(TABLE[0] - 0.5, 1.02, TABLE[1] - 0.1); tableG.add(mug);
  // 茶几上的遥控器 (伏笔: 后来它跑到狗毛里去了)
  { const b = mesh(rbox(0.16, 0.06, 0.52, 0.03), std('#3b3446')); remoteOnTable.add(b);
    for (let i = 0; i < 3; i++) for (const x of [-0.04, 0.04]) { const k = mesh(rbox(0.05, 0.03, 0.05, 0.01), std(i === 0 && x < 0 ? '#ff5d73' : '#d8d2e6')); k.position.set(x, 0.04, 0.15 - i * 0.1); remoteOnTable.add(k); } }
  remoteOnTable.position.set(TABLE[0] + 0.35, 0.95, TABLE[1] + 0.1); remoteOnTable.rotation.y = 0.6; tableG.add(remoteOnTable);
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.3, 0.015, 0.8); room.add(rug);
  // 狗窝 (粉色圆垫)
  const bed = mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.22, 32), std('#ffb3cb')); bed.position.set(1.4, 0.11, -2.6); room.add(bed);
  const bedIn = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 32), std('#fff0b8')); bedIn.position.set(1.4, 0.23, -2.6); room.add(bedIn);
  // 绿植
  const pot = box(0.6, 0.6, 0.6, '#ffffff', 0.08); pot.position.set(-3.7, 0.3, -2.7); room.add(pot);
  for (let i = 0; i < 5; i++) { const lf = box(0.22, 0.7, 0.08, '#6cc48e', 0.04); lf.position.set(-3.7 + Math.sin(i * 1.3) * 0.15, 0.9, -2.7 + Math.cos(i * 1.3) * 0.15); lf.rotation.set(Math.cos(i * 1.3) * 0.5, i, Math.sin(i * 1.3) * 0.5); room.add(lf); }
  // 落地镜: 白色圆角框 + 支架 + 真反射
  const mg = new THREE.Group(); mg.position.copy(M); mg.rotation.y = Math.atan2(MN.x, MN.z); room.add(mg);
  mirror = new Reflector(new THREE.PlaneGeometry(1.4, 2.3), { textureWidth: 720, textureHeight: 1180, color: 0xe8eef5 });
  mirror.position.set(0, 1.35, 0.05); mg.add(mirror);
  for (const [w, h, x, y] of [[1.66, 0.14, 0, 2.56], [1.66, 0.14, 0, 0.14], [0.14, 2.56, -0.77, 1.35], [0.14, 2.56, 0.77, 1.35]]) { const f = box(w, h, 0.12, '#ffffff', 0.05); f.position.set(x, y, 0.02); mg.add(f); }
  const heartM = std('#ff8fab'); const hb = box(0.2, 0.2, 0.06, heartM, 0.05); hb.rotation.z = Math.PI / 4; hb.position.set(0, 2.68, 0.06); mg.add(hb);
  const leg = box(0.1, 1.8, 0.1, '#ffffff', 0.03); leg.position.set(0, 0.9, -0.5); leg.rotation.x = 0.3; mg.add(leg);
}
// ------------------------------------------------------------------ 道具
const phone = new THREE.Group();
{ const b = mesh(rbox(0.3, 0.5, 0.05, 0.04), std('#ff8fab')); phone.add(b); const c = mesh(rbox(0.07, 0.07, 0.02, 0.02), std('#2b1820')); c.position.set(-0.07, 0.15, -0.03); phone.add(c); }
const comb = new THREE.Group();
{ const h = mesh(rbox(0.1, 0.1, 0.46, 0.03), std('#86bdf0')); h.position.z = 0.1; comb.add(h);
  const hd = mesh(rbox(0.36, 0.08, 0.12, 0.03), std('#86bdf0')); hd.position.set(0, 0, 0.38); comb.add(hd);
  for (let i = 0; i < 7; i++) { const tth = mesh(rbox(0.025, 0.14, 0.025, 0.01), std('#ffffff')); tth.position.set(-0.15 + i * 0.05, -0.1, 0.38); comb.add(tth); } }
// 宠物剃脚毛器 (用户的商品: 薄荷绿机身 + 斜纹 + 黑色面板/电源键 + 陶瓷 R 角刀头 + 顶部小灯)
const clipper = new THREE.Group();
{ const rib = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#b9e0b2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,170,115,0.55)'; g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h * 0.6, h); g.stroke(); } });
  const mint = std('#ffffff', { map: rib, roughness: 0.55 }), mintS = std('#c4e6bd', { roughness: 0.45 });
  const body = mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.5, 24), mint); body.rotation.x = Math.PI / 2; body.position.z = 0.05; clipper.add(body);
  const capB = mesh(new THREE.SphereGeometry(0.1, 20, 12), mintS); capB.scale.set(1, 1, 0.7); capB.position.z = -0.2; clipper.add(capB);
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.2, 24), mintS); neck.rotation.x = Math.PI / 2; neck.position.z = 0.4; clipper.add(neck);
  const panel = mesh(rbox(0.09, 0.03, 0.3, 0.03), std('#1d1a22', { roughness: 0.3 })); panel.position.set(0, 0.09, 0.08); clipper.add(panel);
  const pw = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), std('#bfe8b5', { emissive: new THREE.Color('#9fe08f'), emissiveIntensity: 0.6 })); pw.position.set(0, 0.105, 0.17); clipper.add(pw);
  for (let i = 0; i < 3; i++) { const d = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10), std('#ffffff')); d.position.set(0, 0.105, 0.09 - i * 0.05); clipper.add(d); }
  const head = mesh(rbox(0.17, 0.05, 0.05, 0.015), std('#d4d7e0', { metalness: 0.6, roughness: 0.3 })); head.position.z = 0.52; clipper.add(head);
  for (let i = 0; i < 9; i++) { const t_ = mesh(rbox(0.012, 0.04, 0.03, 0.004), std('#eef0f4', { metalness: 0.5, roughness: 0.3 })); t_.position.set(-0.07 + i * 0.0175, 0, 0.555); clipper.add(t_); }
  const led = mesh(new THREE.SphereGeometry(0.02, 10, 8), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 2 })); led.position.set(0, 0.05, 0.5); clipper.add(led);
  clipper.scale.setScalar(1.5); }
// 剪下来飞走的毛团 / 掉出来的东西
function makeBits(n, size, mats, seed, vel = [3.6, 2.4, 2.8, 2.4]) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = size * (0.6 + r() * 0.8);
    const m = mesh(rbox(s, s * 0.9, s, s * 0.4), mats[i % mats.length], false, false);
    m.userData = { v: [(r() - 0.5) * vel[0], vel[1] + r() * vel[2], (r() - 0.5) * vel[3]], spin: [r() * 6, r() * 6, r() * 6], t0: r() };
    scene.add(m); arr.push(m);
  }
  return arr;
}
function burst(arr, t, o, k = 1, floorY = 0) {
  arr.forEach(m => {
    m.visible = t >= 0; if (!m.visible) return;
    const { v, spin } = m.userData, g = 6.0;
    const y = o[1] + v[1] * k * t - g / 2 * t * t;
    m.position.set(o[0] + v[0] * k * t, Math.max(floorY + 0.03, y), o[2] + v[2] * k * t);
    m.rotation.set(spin[0] * t, spin[1] * t, spin[2] * t);
  });
}
// 连续往外飞的毛 (剪毛时): 每个毛团循环
function snips(arr, t, o, rate = 1.6) {
  if (t < 0) return;
  arr.forEach((m, i) => {
    const { v, spin, t0 } = m.userData; const u = ((t * rate + t0) % 1) * 1.1;
    m.visible = true; const g = 5;
    const y = o[1] + v[1] * 0.6 * u - g / 2 * u * u;
    m.position.set(o[0] + v[0] * 0.7 * u, Math.max(0.04, y), o[2] + v[2] * 0.7 * u);
    m.rotation.set(spin[0] * u, spin[1] * u, spin[2] * u);
  });
}
const furA = std(TEDDY.fur), furB = std(TEDDY.furLt);
const fluffBits = makeBits(28, 0.16, [furA, furB], 31, [3.2, 2.2, 2.0, 3.2]);
// 地上剪下来的一堆毛 (剪完后)
const pile = new THREE.Group(); scene.add(pile);
{ const r = rng(8); for (let i = 0; i < 26; i++) { const s = 0.18 + r() * 0.2; const m = mesh(rbox(s, s * 0.7, s, s * 0.4), i % 2 ? furA : furB, false, true); const a = r() * 6.28, d = r() * 0.9; m.position.set(Math.cos(a) * d * 1.2, s * 0.3, Math.sin(a) * d); m.rotation.set(r(), r() * 6, r()); pile.add(m); } }
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const flashLight = new THREE.PointLight('#ffffff', 0, 6); scene.add(flashLight);

const dog = makeTeddy(); scene.add(dog.root);
// ---- 科普“泰迪的身世”用的道具 ----
const dogB = makeTeddy(), dogC = makeTeddy(); scene.add(dogB.root, dogC.root);   // 体型对比: 标准 / 迷你 / 玩具
const lake = new THREE.Group(); scene.add(lake);   // 欧洲的湖边: 草地 + 湖水 + 芦苇
{ const grass = mesh(new THREE.CylinderGeometry(14, 14, 0.2, 48), std('#7fd46e'), false, true); grass.position.y = -0.12; lake.add(grass);
  const water = mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.1, 48), std('#5fb6f0', { roughness: 0.2, metalness: 0.1 }), false, true); water.position.set(0, 0.0, -0.6); water.scale.z = 0.7; lake.add(water); lake.userData.water = water;
  const shore = mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.06, 48), std('#f2d79a'), false, true); shore.position.set(0, -0.03, -0.6); shore.scale.z = 0.72; lake.add(shore);
  const r = rng(77);
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, R = 5.3 + r() * 0.8; const h = 0.8 + r() * 0.9;
    if (Math.sin(a) > 0.3) continue; const reed = box(0.07, h, 0.07, '#4f9b4a', 0.02); reed.position.set(Math.cos(a) * R, h / 2, -0.6 + Math.sin(a) * R * 0.72); lake.add(reed);
    const tip = box(0.12, 0.3, 0.12, '#8a5a3a', 0.05); tip.position.set(reed.position.x, h + 0.1, reed.position.z); lake.add(tip); }
  for (let i = 0; i < 7; i++) { const tr = new THREE.Group(); const trunk = box(0.35, 1.4, 0.35, '#9a6a44'); trunk.position.y = 0.7; tr.add(trunk);
    const top = mesh(new THREE.SphereGeometry(1.0, 16, 12), std(['#5cbf5a', '#78cc62', '#4fae58'][i % 3])); top.position.y = 2.0; tr.add(top);
    tr.position.set(-9 + i * 3, 0, -7.5 - (i % 2) * 1.5); lake.add(tr); }
}
const duck = new THREE.Group(); lake.add(duck);   // 小黄鸭 (训练用的“猎物”)
{ const y = std('#ffd84a'), o = std('#ff9a3c');
  const b = mesh(rbox(0.5, 0.32, 0.66, 0.14), y); duck.add(b);
  const h = mesh(rbox(0.3, 0.3, 0.3, 0.12), y); h.position.set(0, 0.28, 0.22); duck.add(h);
  const bk = mesh(rbox(0.16, 0.07, 0.16, 0.03), o); bk.position.set(0, 0.25, 0.42); duck.add(bk);
  for (const sx of [-1, 1]) { const e = mesh(rbox(0.05, 0.06, 0.02, 0.01), std('#222')); e.position.set(sx * 0.09, 0.34, 0.37); duck.add(e); } }
const splash = makeBits(22, 0.12, [std('#ffffff', { roughness: 0.2 }), std('#bfe6ff', { roughness: 0.2 })], 55, [3.0, 2.6, 2.0, 3.0]);
const bear = new THREE.Group(); scene.add(bear);   // 泰迪熊玩偶 (对比“泰迪装”)
{ const c = std('#b77a4e'), l = std('#e9c39a');
  const body = mesh(rbox(0.9, 0.95, 0.7, 0.3), c); body.position.y = 0.55; bear.add(body);
  const belly = mesh(rbox(0.55, 0.6, 0.1, 0.05), l); belly.position.set(0, 0.55, 0.33); bear.add(belly);
  const head = mesh(rbox(0.95, 0.85, 0.8, 0.34), c); head.position.y = 1.4; bear.add(head); bear.userData.head = head;
  const mz = mesh(rbox(0.42, 0.3, 0.2, 0.1), l); mz.position.set(0, 1.3, 0.42); bear.add(mz);
  const nose = mesh(rbox(0.14, 0.1, 0.06, 0.03), std('#3a2028')); nose.position.set(0, 1.38, 0.53); bear.add(nose);
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20), c); ear.rotation.x = Math.PI / 2; ear.position.set(sx * 0.38, 1.86, 0); bear.add(ear);
    const ei = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.13, 16), l); ei.rotation.x = Math.PI / 2; ei.position.set(sx * 0.38, 1.86, 0.01); bear.add(ei);
    const eye = mesh(rbox(0.1, 0.12, 0.05, 0.03), std('#222')); eye.position.set(sx * 0.2, 1.52, 0.41); bear.add(eye);
    const arm = mesh(rbox(0.25, 0.55, 0.28, 0.12), c); arm.position.set(sx * 0.55, 0.65, 0.05); arm.rotation.z = sx * 0.4; bear.add(arm);
    const leg = mesh(rbox(0.3, 0.3, 0.42, 0.13), c); leg.position.set(sx * 0.25, 0.15, 0.2); bear.add(leg); }
}
const girl = makeGirl('E'); scene.add(girl.root);
girl.arms[1].add(phone); phone.position.set(0.15, -0.98, 0.12); phone.rotation.x = Math.PI / 2;
girl.arms[1].add(comb); comb.position.set(0, -0.95, 0.05);
girl.arms[1].add(clipper); clipper.position.set(0, -0.95, 0.12);
const trimmerOnTable = clipper.clone(); trimmerOnTable.position.set(TABLE[0] + 0.6, 0.99, TABLE[1] + 0.25); trimmerOnTable.rotation.set(0, 0.9, 0); tableG.add(trimmerOnTable);   // 早买好的剃脚毛器 (伏笔)

const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const stars3 = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#ffe14a', transparent: true, depthWrite: false })); scene.add(s); stars3.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
// 空中飘的小毛絮
const floaties = makeSparkles(40, [8, 4, 6], '#ffe2c4', 1.6, 23, 0.08); scene.add(floaties);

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  const x0 = x; x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2.4); ctx.fill();
  const tx = clamp(x0, x - w / 2 + 30, x + w / 2 - 30);
  ctx.beginPath(); ctx.moveTo(tx - 18, y + h / 2 - 2); ctx.lineTo(tx, y + h / 2 + 26); ctx.lineTo(tx + 18, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, stroke = '#ffffff') { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, stroke, 10); }
function arrow(x0, y0, x1, y1, age, col = RED) {   // 手绘箭头
  if (age < 0) return;
  const k = smooth(age / 0.35), x = lerp(x0, x1, k), y = lerp(y0, y1, k);
  ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x - 40 * Math.cos(a - 0.5), y - 40 * Math.sin(a - 0.5)); ctx.lineTo(x, y); ctx.lineTo(x - 40 * Math.cos(a + 0.5), y - 40 * Math.sin(a + 0.5)); ctx.stroke();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [, name, d0, d1, , , youS, dogS, tag] = sc;
  if (!dogS) return;
  const isBack = name === 'back';
  const v = Math.round(lerp(d0, d1, smooth(clamp((lt - 0.3) / 1.8))));
  const vs = isBack ? '♥' : String(v);
  const x = 34, y = 470;
  txt(isBack ? '剪毛完成' : '没剪毛', x, y, 46, '#fff', INK, 8, 'left');
  txt(isBack ? 'F R E S H   C U T' : 'N O   H A I R C U T', x, y + 36, 20, '#fff', INK, 4, 'left');
  const hot = name === 'climax';
  const ns = (hot ? 112 : 96) * (0.7 + 0.3 * back(lt / 0.4));
  const col = hot && (lt * 4) % 1 < 0.5 ? '#ffe14a' : '#fff';
  txt(vs, x, y + 110, ns, isBack ? '#ff8fab' : col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  if (!isBack) txt('天', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`你: ${youS}`, `豆豆: ${dogS}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const lv = { m1: '#f0a020', m3: '#f07a30', m6: '#ec4f5c', climax: '#e0204e', back: MINT }[name];
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const blink = hot && (lt * 3) % 1 < 0.25;
  ctx.fillStyle = blink ? '#ffffff' : lv; ctx.beginPath(); ctx.roundRect(x, y + 276, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 301, 30, blink ? lv : '#fff');
  // 毛量条
  if (!isBack) {
    const f = lerp(d0, d1, smooth(clamp((lt - 0.3) / 1.8))) / 365;
    ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 344, 240, 22, 11); ctx.fill();
    ctx.fillStyle = f > 0.7 ? RED : '#ffb36b'; ctx.beginPath(); ctx.roundRect(x, y + 344, Math.max(22, 240 * f), 22, 11); ctx.fill();
    txt('毛量', x + 252, y + 355, 24, '#fff', INK, 5, 'left');
  }
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1300 - (lines.length - 1) * 40;   // 字幕上移, 避开抖音底部的文案和按钮
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.15 - i * 0.35; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.8) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.climax] + 4.6, end = STARTS[IDX.why] - 0.02;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 0.8), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 160, y = 130 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
// 带货卡片 (同款): 右侧弹出, 左边小图 + 名字 + 卖点
function drawIcon(kind, x, y, s_) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s_, s_);
  if (kind === 'trimmer') {
    ctx.fillStyle = '#b9e0b2'; ctx.beginPath(); ctx.roundRect(-22, -40, 44, 96, 22); ctx.fill();
    ctx.fillStyle = '#9ccf94'; ctx.beginPath(); ctx.moveTo(-16, -40); ctx.lineTo(-10, -60); ctx.lineTo(10, -60); ctx.lineTo(16, -40); ctx.fill();
    ctx.fillStyle = '#c8ccd8'; ctx.fillRect(-16, -68, 32, 9);
    ctx.fillStyle = '#1d1a22'; ctx.beginPath(); ctx.roundRect(-10, -26, 20, 52, 10); ctx.fill();
    ctx.fillStyle = '#bfe8b5'; ctx.beginPath(); ctx.arc(0, -15, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0 + i * 9, 2.5, 0, 7); ctx.fill(); }
  } else {
    ctx.fillStyle = '#fcdfe7'; ctx.beginPath(); ctx.roundRect(-30, -50, 60, 60, 14); ctx.fill();
    ctx.fillStyle = '#fcdfe7'; ctx.beginPath(); ctx.moveTo(-30, 6); ctx.lineTo(30, 6); ctx.lineTo(48, 44); ctx.lineTo(-48, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; for (let i = -44; i < 48; i += 10) { ctx.beginPath(); ctx.moveTo(i, -50); ctx.lineTo(i, 44); ctx.stroke(); } for (let j = -50; j < 44; j += 10) { ctx.beginPath(); ctx.moveTo(-48, j); ctx.lineTo(48, j); ctx.stroke(); }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-48, 44); for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(-48 + i * 12 - 6, 52, -48 + i * 12, 44); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-18, -56, 36, 10, 5); ctx.fill();
  }
  ctx.restore();
}
function adCard(kind, title, sub, age, y = 640) {
  if (age < 0) return;
  const k = back(age / 0.45), S_ = 1.5;   // 卡片放大 1.5 倍 (660×240)
  ctx.save(); ctx.translate(W - 30 - 440 * S_ + (1 - k) * 720, y + 4 * Math.sin(age * 2.5)); ctx.scale(S_, S_);
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(0, 0, 440, 160, 26); ctx.fill();
  ctx.fillStyle = kind === 'trimmer' ? '#e4f4e0' : '#efe6fb'; ctx.beginPath(); ctx.roundRect(14, 14, 132, 132, 20); ctx.fill();
  drawIcon(kind, 80, 84, 1.05);
  ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.roundRect(160, 18, 96, 34, 17); ctx.fill(); txt('视频同款', 208, 36, 22, '#fff');
  txt(title, 160, 78, 34, INK, null, 0, 'left');
  txt(sub, 160, 118, 22, '#8a6f90', null, 0, 'left');
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.roundRect(306, 18, 118, 34, 17); ctx.fill(); txt('🛍 橱窗有售', 365, 36, 20, '#7a4a10');
  ctx.restore();
}
// 科普放大镜: 卷毛 + 掉下的毛被缠进去 → 打结 (示意图, 不是真实比例)
function magnifier(cx, cy, R, age) {
  if (age < 0) return;
  const s = back(age / 0.45);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R - 8, 0, 7); ctx.clip();
  // 三根卷毛 (螺旋)
  const curl = (x0, col, ph) => {
    ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120, y = -R + u * 2 * R, x = x0 + 34 * Math.sin(u * 14 + ph + age * 1.5); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  };
  curl(-110, '#e9a676', 0); curl(0, '#cf8858', 1.6); curl(110, '#e9a676', 3.1);
  // 掉下来的毛: 从上面飘下来, 被卷住 (越来越多, 越来越乱)
  const n = Math.floor(clamp((age - 0.4) / 2.0) * 14);
  const r = rng(5);
  for (let i = 0; i < 14; i++) {
    const tx = (r() - 0.5) * 220, ty = (r() - 0.5) * 120 + 40, a = r() * 3;
    if (i >= n) continue;
    const u = clamp((age - 0.4 - i * 0.14) / 0.4);
    ctx.save(); ctx.translate(lerp(tx * 0.3, tx, u), lerp(-R - 40, ty, u)); ctx.rotate(a + u * 2);
    ctx.strokeStyle = '#8a4f30'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(0, 22, 40, 0); ctx.stroke(); ctx.restore();
  }
  // 打结: 一团乱线
  const k = clamp((age - 2.2) / 0.6);
  if (k > 0) {
    ctx.globalAlpha = k; ctx.strokeStyle = '#7a4128'; ctx.lineWidth = 6;
    const rr = rng(9); ctx.beginPath();
    for (let i = 0; i < 26; i++) { const a = rr() * 7, b = rr() * 7, d1 = 30 + rr() * 50, d2 = 30 + rr() * 50; ctx.moveTo(Math.cos(a) * d1, 40 + Math.sin(a) * d1 * 0.7); ctx.quadraticCurveTo(0, 40, Math.cos(b) * d2, 40 + Math.sin(b) * d2 * 0.7); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, R + 10, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.save(); ctx.rotate(0.8); ctx.beginPath(); ctx.roundRect(R + 4, -22, 150, 44, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(Math.max(0, lt) / 0.7)) * 5;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function wp(obj, off) { obj.updateMatrixWorld(true); return obj.localToWorld(V3(...off)).toArray(); }
function frontCam(obj, off, dist, dy = 0, side = 0) { return { camPos: wp(obj, [off[0] + side, off[1] + dy, off[2] + dist]), camTgt: wp(obj, off) }; }
function shotOf(lt, cuts) { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return [k, k ? cuts[k - 1] : 0]; }
const DS = 0.5;   // 豆豆在场景里的缩放
// 片中反复出现的“落地镜机位”: 从豆豆身后低机位看向镜子
const MIRROR_SPOT = M.clone().addScaledVector(MN, 1.25);
const MIRROR_YAW = Math.atan2(-MN.x, -MN.z);
const MIRROR_SHOT = (dist = 4.6, side = 2.0, up = 2.2) => ({
  camPos: M.clone().addScaledVector(MN, dist).addScaledVector(MS, side).setY(up).toArray(),
  camTgt: M.clone().addScaledVector(MN, 0.5).addScaledVector(MS, 0.25).setY(1.0).toArray(), fov: 38, mirror: true });
// 事件时间 (与 make_audio.py 保持一致)
const EV = {
  tCall: 0.9, tDrop: 1.0, tRun: 2.3,
  m1Pop: 0.9, m1Snap1: 3.7, m1Snap2: 4.5,
  m3Bonk: 1.5, m3Search: 2.4, m3Reveal: 4.3,
  m6Stuck: 1.0, m6Ouch: 1.6, m6Mag: 2.8,
  cxCall: 0.6, cxTail: 2.5, cxWoof: 3.2, cxRoll: 3.8, cxHit: 5.4,
  cutStart: 0.3, cutRemote: 0.9, cutSock: 1.6, cutBall: 2.3, paw: 3.0, pawTrim: 3.4, reveal: 5.0, shake: 5.3, dressOn: 6.4, mirror: 7.6,
};
function idle(o = {}) { return { fluff: 0.3, ...o }; }

function setup(name, lt, dur, gt) {
  room.visible = true; tableG.visible = true; frontWall.visible = false; stage.visible = false; mirror.visible = false; pile.visible = false;
  dog.root.visible = false; girl.root.visible = false; phone.visible = comb.visible = clipper.visible = false; remoteOnTable.visible = false; trimmerOnTable.visible = true;
  dogB.root.visible = dogC.root.visible = false; lake.visible = false; bear.visible = false; splash.forEach(m => m.visible = false);
  if (clipper.parent !== girl.arms[1]) { girl.arms[1].add(clipper); clipper.position.set(0, -0.95, 0.12); clipper.rotation.set(0, 0, 0); clipper.scale.setScalar(1.5); }
  [...fluffBits, ...hearts, ...stars3].forEach(m => m.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(DS); dog.bodyPivot.rotation.x = 0;
  Object.values(dog.stashItems).forEach(m => m.visible = true);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0); if (girl.hat) girl.hat.visible = true;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); aimSun(0, 0); flashLight.intensity = 0;
  glassMat.color.set('#ffffff'); setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.z = 0.06 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.05 * Math.sin(gt * 0.9 + i); });
  let r = { camPos: [0, 2.4, 11.5], camTgt: [0, 1.3, 0], fov: 30, st: 0, shake: 0, calm: false, zoom: 0 };
  const set = o => Object.assign(r, o);
  switch (name) {
    case 'hook': {
      // 前三秒钩子 (先放结果): 一朵会蹦的“云”冲向镜头, 鼻子探出来“汪！”, 扑到镜头上“扑通！”
      // -> 倒带: 云一下缩回小泰迪 -> 白闪切到第1个月, 从头讲
      const [k, st] = shotOf(lt, [1.7, 2.35]);
      dog.root.scale.setScalar(0.78); tableG.visible = k !== 1;
      const run = clamp(lt / 1.7);
      const bz = lerp(-1.6, 3.2, run), hopY = k === 0 ? Math.abs(Math.sin(run * Math.PI * 3)) * 0.8 : 0;
      if (k < 2) {
        dog.root.position.set(0.2, hopY, k === 0 ? bz : 3.2); dog.root.rotation.y = 0.15;
        dog.update(gt, { fluff: 1.8, ball: 1, peek: smooth((lt - 0.5) / 0.25), tailPeek: 1, wag: 6 });
        dog.ball.rotation.x = 0.12 * Math.sin(run * Math.PI * 6);   // 不滚, 鼻子一直朝镜头
      } else {
        const rw = smooth((lt - 2.35) / 0.55);   // 倒带: 云缩回小泰迪
        dog.root.position.set(0.2, 0, lerp(3.2, 1.0, rw)); dog.root.rotation.y = 0.15 + rw * 0.6;
        dog.update(gt, { fluff: lerp(1.8, 0.3, rw), ball: 1 - rw, peek: 1, tailPeek: 1, tongue: rw > 0.6, eyes: 'happy' });
        dog.ball.rotation.x = 5 - rw * 5;
      }
      if (k === 0) {
        set({ camPos: [0.9, 1.3, 8.6], camTgt: [0.2, 1.0 + hopY * 0.3, bz], fov: 40, shake: hopY < 0.08 ? 0.01 : 0.003 });
        L(() => { const [x, y] = proj(dog.ballNose, [0, 0.3, 0]); pop('汪！', x + 150, Math.max(y - 40, 420), 100, ORANGE, lt - 0.55); });
      } else if (k === 1) {
        fluffBits.slice(0, 16).forEach(m => m.visible = true); burst(fluffBits.slice(0, 16), lt - 1.7, [0.2, 1.2, 4.6], 1.0, 0);
        set({ st, camPos: [0.5, 1.3, 6.6], camTgt: [0.2, 1.1, 3.2], fov: 44, shake: 0.03 * (1 - clamp((lt - 1.7) / 0.6)) });
        L(() => pop('扑通！', 540, 1000, 150, ORANGE, lt - 1.72));
      } else {
        set({ st, camPos: [0.9, 2.0, 8.2], camTgt: [0.2, 0.9, 1.6], fov: 38, calm: true });
      }
      L(() => {   // 顶部大字钩子
        const a = back(lt / 0.3), b = back((lt - 0.35) / 0.3);
        ctx.save(); ctx.translate(540, 230); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-450, -120, 900, 240, 34); ctx.fill();
        txt('泰迪一年不剪毛', 0, -45, 74, INK); ctx.restore();
        if (b > 0) { ctx.save(); ctx.translate(540, 290); ctx.scale(b, b); txt('变成了一朵云？！', 0, 0, 84, ORANGE, '#ffffff', 10); ctx.restore(); }
      });
      if (k === 2) L(() => {   // 倒带效果: 扫描线 + 色偏 + “倒回第1天”
        const u = clamp((lt - 2.35) / 0.65);
        ctx.fillStyle = 'rgba(70,40,110,0.28)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; for (let y = (lt * 900) % 24; y < H; y += 24) ctx.fillRect(0, y, W, 4);
        const by = (H * (1 - ((lt * 1.6) % 1))); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, by, W, 40);
        txt('◀◀ 先从头说起', 540, 1180, 88 * back(u / 0.3), '#ffffff', INK, 12);
      });
      break;
    }
    case 'o_intro': {
      // 科普 1/5: 紫色小台子, 豆豆 (穿着小裙子) 从天而降, 名片弹出: 豆豆 · 杏色 · “泰迪”
      room.visible = false; stage.visible = true; stage.material.color.set('#d9c4f5'); setSky('#b394ea', '#e8dcfb');
      dog.root.scale.setScalar(0.62); dog.root.position.set(0.15, 0, 0.6); dog.root.rotation.y = 0.45 + 0.2 * Math.sin(lt * 0.8);
      dog.update(gt, { fluff: 0.3, dress: 1, dropY: drop(lt + 0.35), tongue: lt > 1.2, wag: 4, wagAmp: 0.6, hop: lt > 1.0 ? 0.3 : 0, tilt: lt > 2.4 ? 0.3 * Math.sin((lt - 2.4) * 2.5) : 0, eyes: lt > 2.6 && lt < 3.4 ? 'big' : 'happy' });
      const p = smooth(lt / 4.5);
      set({ camPos: [lerp(0.6, 0.2, p), 2.2, lerp(8.4, 7.6, p)], camTgt: [0.1, 1.05, 0.4], fov: 34 });
      L(() => {   // 名片
        const age = lt - 0.4; if (age < 0) return; const k = back(age / 0.4);
        ctx.save(); ctx.translate(250, 700 + 4 * Math.sin(age * 2.2)); ctx.rotate(-0.04); ctx.scale(k, k);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-220, -110, 440, 220, 28); ctx.fill();
        txt('豆豆', 0, -48, 64, INK); txt('棕色 · 2 岁 · 女孩', 0, 14, 30, '#8a6f90');
        ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.roundRect(-120, 44, 240, 50, 25); ctx.fill(); txt('品种：泰迪？', 0, 70, 30, '#fff');
        ctx.restore();
      });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.9, 0]); pop('？', x + 130, y - 40, 110, RED, lt - 2.6); });
      L(() => adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - 0.9, 200));
      break;
    }
    case 'o_water': {
      // 科普 2/5: 几百年前的欧洲湖边. 一只大贵宾犬“哗啦”跳进水里, 游过去叼回小黄鸭
      room.visible = false; lake.visible = true; setSky('#6fc0f5', '#d5f0ff');
      lake.userData.water.position.y = 0.01 * Math.sin(gt * 3);
      const jump = 0.9, grab = 3.0;
      dog.root.scale.setScalar(0.62);
      let dx, dy, dz = -0.2, ry;
      if (lt < jump) { dx = lerp(-5.6, -4.6, lt / jump); dy = 0; ry = Math.PI / 2; }
      else if (lt < jump + 0.5) { const u = (lt - jump) / 0.5; dx = lerp(-4.6, -3.4, u); dy = 1.0 * Math.sin(Math.PI * u) - 0.32 * u; ry = Math.PI / 2; }
      else if (lt < grab) { const u = (lt - jump - 0.5) / (grab - jump - 0.5); dx = lerp(-3.4, 1.0, smooth(u)); dy = -0.32; ry = Math.PI / 2; }
      else { const u = clamp((lt - grab) / 2.3); dx = lerp(1.0, -1.2, smooth(u)); dy = -0.32; ry = lerp(Math.PI / 2, -Math.PI / 2, smooth(clamp((lt - grab) / 0.5))); }
      dog.root.position.set(dx, dy + (dy < 0 ? 0.05 * Math.sin(lt * 7) : 0), dz); dog.root.rotation.y = ry;
      dog.update(gt, { fluff: 0.6, walk: 1, walkHz: lt > jump + 0.5 ? 9 : 12, wag: 3, eyes: lt > grab ? 'happy' : 'normal', pitch: lt > jump && lt < jump + 0.5 ? -0.3 : 0, mouth: lt > grab ? 'o' : 'w' });
      if (lt < grab) { duck.position.set(1.45, 0.08 + 0.03 * Math.sin(lt * 3), -0.2); duck.rotation.set(0, -Math.PI / 2 + 0.2 * Math.sin(lt * 1.5), 0.08 * Math.sin(lt * 2.4)); }
      else { const m = wp(dog.muzzleG, [0, -0.05, 0.35]); duck.position.set(m[0], m[1], m[2]); duck.rotation.set(0, ry, 0.2); duck.scale.setScalar(0.5); }
      if (lt < grab) duck.scale.setScalar(0.7);
      burst(splash, lt - (jump + 0.45), [-3.4, 0.05, dz], 1.0, -0.2);
      const pan = clamp(lt / 5.5);
      set({ camPos: [dx * 0.7, 2.6, 8.4], camTgt: [dx * 0.75, 0.3, -0.3], fov: 40 });
      L(() => pop('哗啦！', 540, 760, 100, SKY, lt - jump - 0.45));
      L(() => { if (lt < grab) { const [x, y] = projW([duck.position.x, 0.9, duck.position.z]); bubble('嘎？', x + 40, y - 40, 40, lt - 1.8); } });
      L(() => pill('Pudel（德语）＝ 玩水、溅水花', 540, 1150, 42, SKY, '#fff', lt - 1.6));
      L(() => pill('最早的工作：水猎犬', 540, 300, 44, MINT, '#fff', lt - 0.4));
      break;
    }
    case 'o_clip': {
      // 科普 3/5: 台子上的“传统狮子装”示意: 胸口留毛 + 腿上毛球, 其余剪短. 剃脚毛器在腿边嗡嗡修毛
      room.visible = false; stage.visible = true; stage.material.color.set('#bfe3f7'); setSky('#7fc2ee', '#dff1fc');
      dog.root.scale.setScalar(0.66); dog.root.position.set(0.1, 0, 0.4); dog.root.rotation.y = 1.25 + 0.12 * Math.sin(lt * 0.9);
      dog.update(gt, { fluff: 0.05, wag: 3, wagAmp: 0.6, tongue: true, eyes: 'happy', yaw: -0.5, tilt: 0.15 * Math.sin(lt * 1.6) });
      clipper.visible = true; scene.add(clipper); clipper.scale.setScalar(0.75);
      const pw = wp(dog.legs[2], [0, -0.3, 0]);
      clipper.position.set(pw[0] + 0.1 * Math.sin(lt * 10), pw[1] + 0.15, pw[2] + 0.42); clipper.lookAt(pw[0], pw[1], pw[2]);
      snips(fluffBits.slice(0, 8), lt - 1.2, pw, 2.0); fluffBits.slice(0, 8).forEach(m => m.scale.setScalar(0.45));
      const p = smooth(lt / 5);
      set({ camPos: [lerp(0.8, 0.4, p), 2.0, lerp(8.2, 7.6, p)], camTgt: [0.1, 0.75, 0.4], fov: 36 });
      L(() => { const [x, y] = proj(dog.bodyPivot, [0, 0.9, 0.5]); arrow(300, 560, x - 10, y - 10, lt - 0.5, ORANGE); pill('胸口留毛：保暖', 300, 520, 40, ORANGE, '#fff', lt - 0.5); });
      L(() => { const [x, y] = proj(dog.legs[0], [0, -0.42, 0]); arrow(760, 1100, x + 20, y + 10, lt - 1.3, SKY); pill('关节毛球：保护关节', 760, 1150, 40, SKY, '#fff', lt - 1.3); });
      L(() => { const [x, y] = proj(dog.bodyPivot, [0, 0.95, -0.6]); arrow(800, 640, x + 10, y - 10, lt - 2.1, MINT); pill('其余剪短：游得更快', 780, 600, 40, MINT, '#fff', lt - 2.1); });
      L(() => adCard('trimmer', '宠物剃脚毛器', '陶瓷R角刀头 · 局部修毛', lt - 2.6, 200));
      break;
    }
    case 'o_size': {
      // 科普 4/5: 三只排排站: 标准 / 迷你 / 玩具, 依次跳起来; 再点一句“聪明”
      room.visible = false; stage.visible = true; stage.material.color.set('#ffd6a6'); setSky('#ffb067', '#ffe7c6');
      const ds = [dogB, dog, dogC], sc = [0.85, 0.52, 0.33], xs = [-1.2, 0.3, 1.3];
      ds.forEach((d, i) => {
        const t0 = 0.3 + i * 0.5;
        d.root.scale.setScalar(sc[i]); d.root.position.set(xs[i], 0, 0.3 - i * 0.1); d.root.rotation.y = 0.35 + 0.1 * Math.sin(lt + i);
        d.update(gt + i * 0.7, { fluff: 0.35, dropY: drop(lt - t0), tongue: i !== 0, wag: 3 + i, wagAmp: 0.5, hop: lt > 3.2 ? 0.25 : 0, eyes: 'happy', yaw: -0.2 });
      });
      set({ camPos: [0.1, 2.6, 11.8], camTgt: [0.05, 0.95, 0.2], fov: 36, calm: true });
      [['标准型', 0.5], ['迷你型', 1.0], ['玩具型', 1.5]].forEach(([s_, a], i) =>
        L(() => { const [px, py] = proj(ds[i].headPivot, [0, 1.5, 0]); pill(s_, px, py - 20, 40, [ORANGE, PINK, LAV][i], '#fff', lt - a); }));
      L(() => { const [x, y] = proj(dogC.headPivot, [0, 2.0, 0]); bubble('泰迪多是这么小', Math.min(x, 820), y - 110, 34, lt - 2.2); });
      L(() => pill('贵宾犬很聪明：犬类智商排行常居第 2', 540, 1150, 38, MINT, '#fff', lt - 2.8));
      break;
    }
    case 'o_bear': {
      // 科普 5/5: 豆豆和一只泰迪熊玩偶并排, “像不像？” -> 名字由来
      room.visible = false; stage.visible = true; stage.material.color.set('#f9c3d6'); setSky('#f39cc0', '#ffe0ec');
      dog.root.scale.setScalar(0.62); dog.root.position.set(0.6, 0, 0.6); dog.root.rotation.y = -0.35 + 0.1 * Math.sin(lt);
      dog.update(gt, { fluff: 0.3, dress: 1, tilt: 0.3 * Math.sin(lt * 1.8), wag: 4, wagAmp: 0.6, tongue: true, eyes: lt > 2.2 ? 'happy' : 'normal', look: -0.6 });
      bear.visible = true; bear.position.set(-0.75, 0, 0.5); bear.rotation.y = 0.35; bear.rotation.z = 0.08 * Math.sin(lt * 2.0);
      bear.scale.setScalar(back(clamp((lt - 0.2) / 0.5)) * 0.62 + 0.0001);
      const p = smooth(lt / 5);
      set({ camPos: [0, 1.8, lerp(7.0, 6.3, p)], camTgt: [0, 0.85, 0.5], fov: 36 });
      L(() => { const [x, y] = projW([-0.75, 1.45, 0.5]); bubble('泰迪熊', x, y - 20, 40, lt - 0.6); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.8, 0]); bubble('泰迪（贵宾犬）', Math.min(x + 30, 800), Math.max(y - 40, 300), 40, lt - 1.2, '#ffffff', PINK); });
      L(() => pop('像不像？', 540, 720, 90, ORANGE, lt - 2.0));
      L(() => pill('泰迪 ＝ 贵宾犬 ＋ 泰迪熊造型', 540, 1150, 44, RED, '#fff', lt - 2.6));
      break;
    }
    case 'm1': {
      // 1A 落地镜机位 (母版): 豆豆对着镜子, “噗”地毛长了一圈, 歪头看镜子里的自己
      // 1B 她蹲下来举手机狂拍, 闪光灯咔嚓咔嚓; 豆豆吐舌头摆 pose
      const [k, st] = shotOf(lt, [2.8]);
      const f = lerp(0.3, 0.6, back((lt - EV.m1Pop) / 0.5));
      if (k === 0) {
        mirror.visible = true; frontWall.visible = true;
        dog.root.position.copy(MIRROR_SPOT); dog.root.rotation.y = MIRROR_YAW;
        dog.update(gt, { fluff: f, dress: 1, tilt: lt > 1.5 ? 0.35 * Math.sin((lt - 1.5) * 2) : 0, wag: 3, wagAmp: 0.5, eyes: lt > EV.m1Pop && lt < EV.m1Pop + 0.6 ? 'big' : 'normal' });
        set({ st, ...MIRROR_SHOT(), calm: false });
        L(() => { const [x, y] = proj(dog.headPivot, [0, 1.6, 0]); pop('噗！', x + 160, y - 60, 90, ORANGE, lt - EV.m1Pop); });
        L(() => pill('镜子里这是谁？', 540, 1150, 42, LAV, '#fff', lt - 1.6));
        L(() => adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - 1.0, 60));
      } else {
        dog.root.position.set(0.5, 0, 1.0); dog.root.rotation.y = -0.9;
        const snap = Math.max(...[EV.m1Snap1, EV.m1Snap2].map(s => (lt >= s && lt < s + 0.12) ? 1 : 0));
        dog.update(gt, { fluff: f, dress: 1, tongue: true, hop: 0.3, tilt: 0.25 * Math.sin(lt * 2.5), wag: 4, eyes: snap ? 'happy' : 'normal', yaw: -0.2 });
        girl.root.position.set(-1.2, 0, 1.1); girl.root.rotation.y = 1.45; phone.visible = true;
        girl.update(lt, { crouch: 0.7, palm: 0.1, headPitch: 0.2, headYaw: 0, mood: 'soft' });
        flashLight.position.set(-0.6, 1.4, 1.1); flashLight.intensity = snap * 30; trimmerOnTable.visible = false;
        set({ st, camPos: [0.5, 1.9, 6.0], camTgt: [-0.25, 1.0, 1.0], fov: 38 });
        L(() => { if (snap) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(0, 0, W, H); } });
        L(() => pop('咔嚓！', 760, 600, 70, PINK, lt - EV.m1Snap1));
        L(() => { const [x, y] = proj(girl.headG, [0, 1.3, 0]); bubble('穿上小裙子好可爱！', 640, 880, 40, lt - 3.0); });
        L(() => adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - 2.8, 60));
      }
      break;
    }
    case 'm3': {
      // 3A 低机位侧面跟拍: 刘海盖住眼睛, 小跑……咚！撞上桌腿, 眼冒金星
      // 3B 她在沙发上翻靠垫: “遥控器呢？”
      // 3C 俯拍豆豆的背: 遥控器插在毛里 (观众知道, 她不知道)
      const [k, st] = shotOf(lt, [99]);   // 只留撞桌腿这一个镜头
      const f = lerp(0.6, 1.0, smooth(lt / 3)), bangs = clamp(0.5 + lt / 2);
      if (k === 0) {
        const bonk = lt > EV.m3Bonk, rb = clamp((lt - EV.m3Bonk) / 0.4);
        const xHit = TLEG[0] + 0.07 + 0.5;
        const x = bonk ? xHit + 0.25 * Math.sin(Math.PI * rb * 0.5) : lerp(2.4, xHit, lt / EV.m3Bonk);
        dog.root.position.set(x, 0, TLEG[1]); dog.root.rotation.y = -Math.PI / 2;
        dog.update(gt, { fluff: f, bangs, walk: bonk ? 0 : 1, walkHz: 12, eyes: bonk ? 'pain' : 'normal', pitch: bonk ? -0.2 : 0, tilt: bonk ? 0.3 * Math.sin(lt * 8) * (1 - rb * 0.5) : 0, wag: bonk ? 0.5 : 3 });
        dog.bodyPivot.rotation.x = bonk ? -0.15 * (1 - rb) : 0;
        if (bonk) stars3.forEach((s, i) => { s.visible = true; const a = lt * 5 + i * 1.256, c = wp(dog.headPivot, [0, 1.1, 0]); s.position.set(c[0] + Math.cos(a) * 0.35, c[1] + 0.06 * Math.sin(a * 2), c[2] + Math.sin(a) * 0.35); s.scale.setScalar(0.22); });
        set({ st, camPos: [1.3, 1.1, 5.4], camTgt: [0.3, 0.55, TLEG[1]], fov: 38, shake: lt > EV.m3Bonk && lt < EV.m3Bonk + 0.25 ? 0.012 : 0 });
        L(() => pop('咚！', 760, 640, 120, RED, lt - EV.m3Bonk));
        L(() => pill('刘海太长，啥也看不见', 540, 1150, 40, ORANGE, '#fff', lt - 1.9));
        L(() => { const [x, y] = projW(wp(trimmerOnTable, [0, 0.1, 0])); bubble('剃脚毛器早买好了…还没用', 290, 640, 36, lt - 0.3); });
        L(() => adCard('trimmer', '宠物剃脚毛器', '陶瓷R角刀头 · 局部修毛', lt - 0.4, 60));
      } else if (k === 1) {
        girl.root.position.set(SOFA[0] + 0.2, 0.62, SOFA[1] + 0.35);
        girl.update(lt, { sit: 1, pet: 1, headPitch: 0.3, headYaw: 0.4 * Math.sin(lt * 3), mood: 'shock' });
        girl.arms[0].rotation.set(-1.0 + 0.3 * Math.sin(lt * 5), 0, 0.3);
        dog.root.position.set(0.4, 0, -1.2); dog.root.rotation.y = -0.7;
        dog.update(gt, { fluff: f, bangs, wag: 2, sit: 1, yaw: 0.3 });
        set({ st, camPos: [1.3, 2.6, 4.4], camTgt: [SOFA[0] + 0.1, 1.3, SOFA[1]], fov: 36 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('遥控器呢？？', x + 60, y - 20, 44, lt - EV.m3Search); });
      } else {
        dog.root.position.set(0.4, 0, -1.2); dog.root.rotation.y = -0.7;
        dog.update(gt, { fluff: f, bangs, wag: 2, sit: 1, yaw: 0.3 * Math.sin(lt * 1.2), stash: 1, look: 0.3 });
        dog.stashItems.sock.visible = false; dog.stashItems.toyBall.visible = false;
        set({ st, camPos: [2.0, 3.3, 1.5], camTgt: [0.4, 0.6, -1.25], fov: 38 });
        L(() => { const [x, y] = proj(dog.stashItems.remote, [0, 0, 0]); arrow(x + 300, y - 300, x + 60, y - 60, lt - EV.m3Reveal); pill('……在这儿呢', x + 220, y - 360, 46, RED, '#fff', lt - EV.m3Reveal); });
      }
      break;
    }
    case 'm6': {
      // 6A 她跪坐着给豆豆梳毛, 梳子卡在打结的毛里, 一拽——“嗷！”
      // 6B 毛团特写 + 放大镜: 掉下的毛缠进卷毛里, 越缠越紧 = 打结
      const [k, st] = shotOf(lt, [2.6]);
      const f = lerp(1.0, 1.6, smooth(lt / 3)), mats = clamp(lt / 1.2);
      dog.root.position.set(0.5, 0, 0.9); dog.root.rotation.y = -1.9;
      const ouch = lt > EV.m6Ouch && lt < EV.m6Ouch + 1.0;
      dog.update(gt, { fluff: f, bangs: 1, mats, eyes: ouch ? 'pain' : 'sad', ears: ouch ? 1 : 0.3, mouth: ouch ? 'o' : 'flat', yaw: ouch ? 0.4 : 0.2, wag: 0.6, wagAmp: 0.15, tailDown: 1, shake: ouch ? 0.25 : 0 });
      if (k === 0) {
        girl.root.position.set(-0.75, 0, 1.4); girl.root.rotation.y = 1.4; comb.visible = true;
        const pull = lt > EV.m6Stuck ? smooth((lt - EV.m6Stuck) / 0.6) : 0;
        girl.update(lt, { crouch: 0.85, pet: lt < EV.m6Stuck ? 1 : 0, headPitch: 0.35, mood: lt > EV.m6Ouch ? 'shock' : 'normal' });
        if (lt >= EV.m6Stuck) girl.arms[1].rotation.set(-1.05 + 0.25 * pull + 0.06 * Math.sin(lt * 30) * (1 - pull), 0, -0.2);
        set({ st, camPos: [0.9, 2.3, 6.0], camTgt: [-0.1, 0.9, 1.1], fov: 38 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.3, 0]); bubble('梳不动！', x - 40, y - 10, 44, lt - EV.m6Stuck - 0.2); });
        L(() => { const [x, y] = proj(dog.headPivot, [0, 1.4, 0]); pop('嗷！', x + 80, y - 30, 96, RED, lt - EV.m6Ouch); });
      } else {
        set({ st, camPos: [2.6, 1.5, 3.6], camTgt: [0.4, 0.7, 0.8], fov: 36, calm: true });
        L(() => magnifier(640, 900, 260, lt - EV.m6Mag));
        L(() => {
          const a = lt - EV.m6Mag;
          pill('① 掉下的毛', 520, 560, 38, SKY, '#fff', a - 0.5);
          pill('② 缠进卷毛里', 860, 620, 38, ORANGE, '#fff', a - 1.3);
          pill('③ 越缠越紧 = 打结', 640, 1250, 42, RED, '#fff', a - 2.3);
        });
      }
      break;
    }
    case 'climax': {
      // CA 客厅全景, 音乐变薄: 客厅中间多了一朵“云”, 她从左边进来“豆豆？”四处找 (就在她身后)
      // CB 毛球特写: 一截小尾巴探出来摇, 然后鼻子探出来“汪！”
      // CC 慢动作 (遮幅): 毛球蹦蹦跳跳滚向她
      // CD 她被扑倒在地毯上, 半个人埋在毛里, 笑出声; 满屏弹幕
      const [k, st] = shotOf(lt, [2.2, 3.8, 5.4]);
      dog.root.scale.setScalar(0.78);
      const roll = clamp((lt - EV.cxRoll) / (EV.cxHit - EV.cxRoll));
      const B0 = [0.7, 0, -0.6], GPOS = [-1.0, 0, 1.2];
      const bx = lerp(B0[0], GPOS[0] + 0.1, smooth(roll)), bz = lerp(B0[2], GPOS[2] + 2.4, smooth(roll));
      const hopY = roll > 0 && roll < 1 ? Math.abs(Math.sin(roll * Math.PI * 3)) * 0.7 : 0;
      dog.root.position.set(bx, hopY, bz); dog.root.rotation.y = k >= 2 ? -2.2 : 0.4;
      dog.update(gt, { fluff: 1.8, ball: 1, peek: smooth((lt - EV.cxWoof) / 0.3), tailPeek: smooth((lt - EV.cxTail) / 0.3) });
      dog.ball.rotation.x = roll * 6;
      if (k < 3) {
        const wk = clamp((lt - 0.2) / 1.4);
        girl.root.position.set(lerp(-3.4, GPOS[0], smooth(wk)), 0, GPOS[2]); girl.root.rotation.y = wk < 1 ? Math.PI / 2 : 0.2 + 0.6 * Math.sin(lt * 1.4);
        girl.update(lt, { walk: wk > 0 && wk < 1, headYaw: 0.6 * Math.sin(lt * 2.2), mood: k === 2 ? 'shock' : 'normal' });
      } else {
        girl.root.position.set(GPOS[0], 0.25, GPOS[2] + 1.6); girl.root.rotation.set(-Math.PI / 2, 0, 0); tableG.visible = false;
        girl.update(lt, { armsUp: true, mood: 'soft', headYaw: 0.3 });
        girl.root.position.y = 0.25;
        dog.root.position.set(GPOS[0] + 0.1, -0.2, GPOS[2] + 2.4); dog.ball.rotation.x = 6 + 0.15 * Math.sin(lt * 6);
        dog.update(gt, { fluff: 1.8, ball: 1, peek: 1, tailPeek: 1 });
        fluffBits.slice(0, 16).forEach(m => m.visible = true); burst(fluffBits.slice(0, 16), lt - EV.cxHit, [GPOS[0], 1.0, GPOS[2] + 0.8], 0.8, 0);
      }
      if (k === 0) {
        set({ st, camPos: [0.2, 3.8, 11.8], camTgt: [-0.2, 1.3, 0.2], fov: 36, calm: true });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('豆豆？你去哪儿了？', x + 60, y - 20, 40, lt - EV.cxCall); });
        L(() => pill('……那朵云，就是豆豆', 540, 1150, 42, RED, '#fff', lt - 1.3));
      } else if (k === 1) {
        set({ st, camPos: [bx + 2.9, 2.0, bz + 5.8], camTgt: [bx + 0.6, 1.2, bz], fov: 40, calm: true });
        L(() => { const [x, y] = proj(dog.ballNose, [0, 0, 0]); pop('汪！', x + 120, y - 120, 110, ORANGE, lt - EV.cxWoof); });
        L(() => { const [x, y] = proj(dog.ballTail, [0, 0.3, 0]); pop('摇摇', x, y - 60, 56, PINK, lt - EV.cxTail - 0.2); });
      } else if (k === 2) {
        set({ st, camPos: [2.8, 1.6, 7.6], camTgt: [-0.4, 1.1, 0.6], fov: 40, calm: true });
        L(() => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 90); ctx.fillRect(0, H - 90, W, 90); });
        L(() => pill('慢 动 作', 540, 170, 38, 'rgba(66,38,63,0.75)', '#fff', lt - 3.9));
      } else {
        set({ st, camPos: [GPOS[0] + 0.7, 7.6, GPOS[2] + 6.2], camTgt: [GPOS[0], 0.3, GPOS[2] + 0.6], fov: 36, shake: lt < EV.cxHit + 0.3 ? 0.012 : 0 });
        L(() => pop('扑通！', 680, 980, 120, ORANGE, lt - EV.cxHit));
        L(() => { const [x, y] = proj(dog.ballNose, [0, 0.5, 0]); bubble('我在这儿！', x + 140, y - 120, 44, lt - EV.cxHit - 0.4, '#ffffff', PINK); });
        L(() => { const [x, y] = projW([GPOS[0], 0.9, GPOS[2] - 0.6]); bubble('……豆豆你在哪儿？', x + 240, y + 60, 40, lt - EV.cxHit - 1.0); });
      }
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.scale.setScalar(0.5); dog.root.position.set(0, 0, 0.6); dog.root.rotation.y = 0.35 + 0.25 * Math.sin(lt * 0.6);
      dog.update(gt, { fluff: 1.0, bangs: 0.6, dropY: drop(lt - 0.35), yaw: -0.3 * Math.sin(lt * 0.9), tilt: 0.15 * Math.sin(lt * 1.3), look: Math.sin(lt * 0.9), wag: 2.5, hop: 0.2 });
      const facts = [
        ['单层卷毛', '贵宾犬没有厚厚的底绒，', '换毛季也很少大把掉毛'],
        ['毛会一直长', '贵宾犬的毛生长期很长，', '不像很多狗长到一定长度就停'],
        ['不剪会打结', '它掉毛很少，掉下的毛缠在卷里，', '打结会拉扯皮肤、闷出皮肤病'],
      ];
      facts.forEach(([h, l1, l2], i) => L(() => {
        const age = lt - 0.6 - i * 1.4; if (age < 0) return;
        const sc = back(age / 0.4), y = 330 + i * 170 + 4 * Math.sin(age * 2);
        ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-500, -74, 1000, 148, 32); ctx.fill();
        ctx.fillStyle = [ORANGE, SKY, RED][i]; ctx.beginPath(); ctx.roundRect(-480, -50, 240, 100, 24); ctx.fill();
        txt(h, -360, 2, 38, '#fff');
        let fs = 36; ctx.font = `${fs}px ${FONT}`;
        while (fs > 24 && Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) > 690) { fs--; ctx.font = `${fs}px ${FONT}`; }
        txt(l1, -215, -22, fs, INK, null, 0, 'left'); txt(l2, -215, 28, fs - 4, '#8a6f90', null, 0, 'left');
        ctx.restore();
      }));
      L(() => pill('建议每 4–8 周修剪一次，平时常梳毛', 540, 1150, 40, MINT, '#fff', lt - 5.0));
      const p = smooth(lt / 7.5);
      set({ camPos: [lerp(-0.4, 0.4, p), 1.6, lerp(10.6, 9.8, p)], camTgt: [0, 0.75, 0], calm: true });
      break;
    }
    case 'back': {
      trimmerOnTable.visible = false;   // 终于拿起来用了
      // BA 她盘腿坐在地毯上拿电推子剪毛: 毛团哗哗往外飞, 遥控器 / 袜子 / 小球 一个个掉出来 (回收伏笔)
      // BB 剪完: 原来豆豆这么小一只! 它抖抖毛, 骄傲地站好
      // BC 落地镜机位 (母版): 豆豆看着镜子里清爽的自己, 她蹲在身后, 两个人一起在镜子里笑
      const [k, st] = shotOf(lt, [EV.paw, EV.reveal, EV.mirror]);
      hemi.color.set('#ffe6d6');
      if (k === 0) {
        const cut = clamp((lt - EV.cutStart) / 2.6);
        const f = lerp(1.8, 0.25, smooth(cut)), B = 1 - smooth(cut / 0.3);
        dog.root.position.set(0.35, 0, 0.95); dog.root.rotation.y = -0.6; dog.root.scale.setScalar(lerp(0.75, DS, smooth(cut)));
        dog.update(gt, { fluff: f, ball: B, peek: 1, tailPeek: 1, bangs: 1 - cut, mats: 1 - smooth(cut * 1.5), eyes: cut > 0.6 ? 'happy' : 'normal', wag: 2, stash: 1 });
        girl.root.position.set(-0.75, 0, -0.1); girl.root.rotation.y = 0.85; clipper.visible = true;
        girl.update(lt, { crouch: 0.85, pet: 1, headPitch: 0.35, mood: 'soft' });
        const c = wp(dog.bodyPivot, [0, 1.0, -0.3]);
        snips(fluffBits, lt - EV.cutStart, c, 1.8);
        // 掉出来的东西: 落地 + 弹一下
        [['remote', EV.cutRemote, [0.9, 0.04, 1.9]], ['sock', EV.cutSock, [-0.2, 0.06, 2.1]], ['toyBall', EV.cutBall, [1.2, 0.13, 1.5]]].forEach(([key, t0, p]) => {
          const it = dog.stashItems[key];
          if (lt < t0) return;
          const u = clamp((lt - t0) / 0.5); const start = wp(it, [0, 0, 0]);
          scene.attach(it); it.position.set(lerp(start[0], p[0], u), lerp(start[1], p[1], u) + Math.sin(Math.PI * u) * 0.6 + 0.15 * (1 - bounce(clamp((lt - t0 - 0.5) / 0.5))) * (u >= 1 ? 1 : 0), lerp(start[2], p[2], u));
        });
        set({ st, camPos: [1.3, 2.9, 7.6], camTgt: [-0.15, 1.25, 0.5], fov: 40 });
        L(() => pop('遥控器！', 760, 760, 64, RED, lt - EV.cutRemote - 0.3));
        L(() => pop('我的袜子！', 300, 1020, 60, SKY, lt - EV.cutSock - 0.3));
        L(() => pop('球！', 820, 940, 64, MINT, lt - EV.cutBall - 0.3));
        L(() => pill('嗡嗡嗡——', 760, 420, 40, 'rgba(66,38,63,0.7)', '#fff', lt - EV.cutStart));
        L(() => adCard('trimmer', '宠物剃脚毛器', '陶瓷R角刀头 · 局部修毛', lt - 0.6, 60));
      } else if (k === 1) {
        // BP 修脚底毛: 豆豆抬起前爪, 她用剃脚毛器把肉垫中间的长毛推掉 (特写)
        pile.visible = false;
        dog.root.position.set(0.35, 0, 0.95); dog.root.rotation.y = -0.6; dog.root.scale.setScalar(DS);
        dog.update(gt, { fluff: 0.2, eyes: 'happy', tongue: true, wag: 3, tilt: 0.15 });
        dog.legs[1].rotation.x = -0.95 + 0.06 * Math.sin(lt * 3); dog.legs[1].rotation.z = 0.25;
        girl.root.position.set(-0.75, 0, -0.1); girl.root.rotation.y = 0.85; clipper.visible = true;
        girl.update(lt, { crouch: 0.85, headPitch: 0.5, mood: 'soft' });
        dog.root.updateMatrixWorld(true);
        const pawW = wp(dog.legs[1], [0, -0.5, 0.05]);
        // 剃脚毛器直接贴着肉垫来回推 (放在世界坐标里, 手臂伸过去)
        girl.arms[1].rotation.set(-1.15 + 0.06 * Math.sin(lt * 14), 0, -0.35);
        scene.add(clipper);
        const wig = 0.05 * Math.sin(lt * 14);
        const cd = V3(-0.85, 0.1, 0.52).normalize();
        clipper.scale.setScalar(0.95);
        clipper.position.set(pawW[0] + cd.x * (0.56 + wig), pawW[1] + cd.y * 0.56, pawW[2] + cd.z * (0.56 + wig));
        clipper.lookAt(pawW[0], pawW[1], pawW[2]);
        snips(fluffBits.slice(0, 10), lt - EV.pawTrim, pawW, 2.4);
        fluffBits.slice(0, 10).forEach(m => m.scale.setScalar(0.45));
        set({ st, camPos: [pawW[0] + 2.2, pawW[1] + 1.1, pawW[2] + 3.4], camTgt: [pawW[0] - 0.3, pawW[1] + 0.35, pawW[2] - 0.2], fov: 38, calm: true });
        L(() => { const [x, y] = projW(pawW); pop('修修脚底毛～', x + 40, y - 260, 60, MINT, lt - EV.pawTrim); });
        L(() => pill('脚掌毛太长，在地板上容易打滑', 540, 1150, 40, MINT, '#fff', lt - EV.pawTrim - 0.3));
        L(() => adCard('trimmer', '宠物剃脚毛器', '陶瓷R角刀头 · 局部修毛', lt - EV.paw - 0.1, 60));
      } else if (k === 2) {
        pile.visible = true; pile.position.set(0.0, 0, 1.6);
        // 剪短了毛有点冷, 打个哆嗦 -> 她给它换上粉格格小裙子 (用户的商品)
        const sh = lt > EV.shake && lt < EV.shake + 0.9 ? 0.35 : 0, dr = back(clamp((lt - EV.dressOn) / 0.45));
        dog.root.position.set(0.5, 0, 1.0); dog.root.rotation.y = -0.4 - (lt > EV.dressOn ? 0.5 * smooth((lt - EV.dressOn) / 0.6) : 0);
        dog.root.scale.setScalar(0.45);
        dog.update(gt, { fluff: 0.05, shake: sh, ears: sh ? 0.6 : 0, tongue: lt > EV.dressOn + 0.3, eyes: sh ? 'sad' : lt > EV.dressOn ? 'happy' : 'big', mouth: sh ? 'flat' : undefined, wag: lt > EV.dressOn ? 5 : 1, wagAmp: 0.6, hop: lt > EV.dressOn + 0.4 ? 0.5 : 0, dress: dr, twirl: dr });
        if (lt > EV.dressOn) stars3.forEach((s_, i) => { s_.visible = true; const u = clamp((lt - EV.dressOn) / 0.8), a = i * 1.256 + u * 3, c = wp(dog.bodyPivot, [0, 0.9, -0.3]); s_.position.set(c[0] + Math.cos(a) * 0.5 * (0.5 + u), c[1] + 0.3 * u, c[2] + Math.sin(a) * 0.5 * (0.5 + u)); s_.scale.setScalar(0.3 * (1 - u) + 0.01); });
        girl.root.position.set(-0.75, 0, -0.1); girl.root.rotation.y = 0.85;
        girl.update(lt, { crouch: 0.85, mood: lt < EV.shake + 0.8 ? 'shock' : 'soft', headPitch: 0.3 });
        if (lt < EV.dressOn) set({ st, camPos: [1.6, 2.2, 6.6], camTgt: [-0.15, 1.15, 0.6], fov: 36 });
        else set({ st: EV.dressOn, camPos: [1.9, 1.3, 4.4], camTgt: [0.35, 0.6, 0.9], fov: 36 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.3, 0]); bubble('原来你这么小一只！', 760, 560, 40, lt - EV.reveal - 0.1); });
        L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop(lt < EV.dressOn ? '好冷～' : '', x + 60, y - 30, 60, SKY, lt - EV.shake); });
        L(() => { const [x, y] = proj(dog.headPivot, [0, 1.5, 0]); pop('换上小裙子！', x + 40, y - 60, 60, PINK, lt - EV.dressOn); });
        L(() => pill('刚剪短的毛不太保暖，天冷给它加件衣服', 540, 1150, 36, SKY, '#fff', lt - EV.shake - 0.2));
        L(() => adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - EV.dressOn - 0.2, 60));
      } else {
        mirror.visible = true; frontWall.visible = true; pile.visible = true; pile.position.set(0.2, 0, 1.6);
        dog.root.position.copy(MIRROR_SPOT); dog.root.rotation.y = MIRROR_YAW;
        dog.root.scale.setScalar(0.45);
        dog.update(gt, { dress: 1, twirl: 1, fluff: 0.08, tongue: true, eyes: 'happy', tilt: 0.25 * Math.sin(lt * 1.6), wag: 4, wagAmp: 0.6 });
        const gp = M.clone().addScaledVector(MN, 2.0).addScaledVector(MS, -0.8);
        girl.root.position.copy(gp); girl.root.rotation.y = MIRROR_YAW;
        girl.update(lt, { crouch: 0.7, pet: 1, headPitch: 0.15, mood: 'soft' });
        hearts.slice(0, 8).forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 8) % 1; h.position.set(MIRROR_SPOT.x + Math.sin(i * 2.1) * 1.0, 0.6 + u * 2.4, MIRROR_SPOT.z + Math.cos(i * 1.3) * 0.6); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
        set({ st, ...MIRROR_SHOT(6.0, 1.1, 2.4), calm: true });
        L(() => pill('镜子里，还是那个豆豆', 540, 1150, 42, MINT, '#fff', lt - EV.mirror - 0.3));
        L(() => adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - EV.mirror - 0.2, 60));
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.scale.setScalar(0.95); dog.root.position.set(0, 0, 0.3); dog.root.rotation.y = 0.9 + 0.3 * Math.sin(lt * 0.9);
      dog.update(gt, { dress: 1, twirl: 0.5, fluff: 0.2, hop: 0.6, tongue: true, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.4), tilt: 0.12 * Math.sin(lt * 1.8), wag: 5, wagAmp: 0.6 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      set({ camPos: [0, 1.8, lerp(10.4, 9.6, smooth(lt / 4.5))], camTgt: [0, 2.4, 0], calm: true });
      break;
    }
  }
  return r;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  // 掉出来的东西每帧放回狗身上 (剪毛段会再拿下来)
  for (const it of Object.values(dog.stashItems)) if (it.parent !== dog.stash) dog.stash.add(it);
  dog.stashItems.remote.position.set(0.12, 1.32, -0.35); dog.stashItems.remote.rotation.set(0.55, 0.3, 0.45);
  dog.stashItems.sock.position.set(-0.3, 0.85, -0.1); dog.stashItems.sock.rotation.set(0.2, 0, 1.1);
  dog.stashItems.toyBall.position.set(0.05, 0.98, 0.05);
  dog.ball.rotation.set(0, 0, 0);
  const r = setup(name, lt, dur, gt);
  const sl = lt - r.st;
  camera.fov = r.fov;
  // 整个 3D 画面往上挪, 主体落在字幕上方 (字幕上移后不挡脸); 'why' 已单独构图
  const VOFF = name === 'why' || name === 'end' ? 0 : 230; camera.setViewOffset(W, H, 0, VOFF, W, H);
  camera.updateProjectionMatrix();
  // 运镜: 每段第一个镜头切进来先冲一下再回弹 (安静镜头只慢推), 之后慢推 + 手持晃动
  const punch = r.calm || r.st > 0 ? 0 : 0.06 * (1 - back(sl / 0.6));
  const PULL = name === 'end' || name === 'why' ? 1.08 : 1.25;   // 用户: 镜头太近, 整体拉远
  const push = (1 - 0.05 * clamp(sl / 4) - punch - r.zoom) * PULL;
  const dir = V3(...r.camPos).sub(V3(...r.camTgt));
  const pos = V3(...r.camTgt).add(dir.multiplyScalar(push));
  const L_ = dir.length(), amp = (r.calm ? 0.002 : 0.006) * L_;
  pos.x += amp * Math.sin(lt * 0.6 + i) + r.shake * Math.sin(gt * 53) * L_;
  pos.y += amp * 0.5 * Math.sin(lt * 0.8 + i * 2) + r.shake * Math.cos(gt * 47) * L_ * 0.6;
  camera.position.copy(pos); camera.lookAt(...r.camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; floaties.material.uniforms.uTime.value = gt;
  floaties.visible = name === 'm6' || name === 'climax' || name === 'back';
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它的毛一直在长，', 540, 640, 64, '#ffffff', '#c23f74', 12);
    txt('它的漂亮交给了你', 540, 730, 64, '#ffffff', '#c23f74', 12);
    txt('你家狗狗多久剪一次毛？', 540, 850, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 950, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
    adCard('trimmer', '宠物剃脚毛器', '陶瓷R角刀头 · 局部修毛', lt - 0.9, 50);
    adCard('dress', '粉格格狗狗裙', '细格纹 · 荷叶边 · 加绒保暖', lt - 1.2, 310);
  }
  if (name.startsWith('o_')) {   // 科普章节角标: 泰迪的身世 n/5
    const n = ['o_intro', 'o_water', 'o_clip', 'o_size', 'o_bear'].indexOf(name) + 1, k = back(clamp(lt / 0.3));
    ctx.save(); ctx.translate(540, 130); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(66,38,63,0.78)'; ctx.beginPath(); ctx.roundRect(-230, -40, 460, 80, 40); ctx.fill();
    txt(`泰迪的身世  ${n}/5`, 0, 2, 40, '#ffe14a'); ctx.restore();
  }
  drawCaption(sc, lt);
  if (lt < 0.3 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - lt / 0.3)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
window.DBG = () => ({ dog: dog.root.position.toArray().map(v => +v.toFixed(2)), cam: camera.position.toArray().map(v => +v.toFixed(2)) });
