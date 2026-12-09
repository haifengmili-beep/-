// 《假如你是小土松一天》 3D 版 — three.js 场景 + 2D 字幕/仪表盘层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makePerson, DOG } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 钟点起(分钟), 钟点止, 字幕, 英文, 正在, 心情, 红标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.6, 'wake', 420, 425, '早上7点，鼻子先醒了\n狗约有3亿个嗅觉细胞，人约600万', '7 AM: the nose wakes up first. Dogs have ~300 million scent receptors, people ~6 million.', '闻早饭', '饿了', '+1 香味'],
  [3.4, 'leave', 510, 515, '8点半，主人出门上班\n趴在门口，闻着你留下的味道', 'Owner leaves for work. Lying by the door, smelling what you left behind.', '守门', '想你', '想你 +1'],
  [3.4, 'chew', 600, 610, '10点，太无聊了，开始拆家\n小狗3到6个月换牙，特别想咬东西', '10 AM: bored, so wreck the place. Puppies teethe at 3–6 months and want to chew everything.', '拆枕头', '好玩！', '+1 战利品'],
  [3.4, 'shed', 900, 905, '下午3点，抖一抖毛\n土松是双层毛，换毛季一抖一大团', '3 PM: a good shake. Tusong dogs have a double coat — shedding season means fur everywhere.', '掉毛', '轻松', '+1 毛团'],
  [3.8, 'home', 1080, 1082, '晚上6点，钥匙响了！主人回来了！\n研究发现：见到主人，尾巴更爱往右摇', '6 PM: keys in the door! Studies found dogs wag more to the right when they see their owner.', '疯狂摇尾巴', '爆表!!!', '主人回来了'],
  [3.6, 'walk', 1140, 1160, '7点，出门遛弯\n闻一闻，就知道谁来过', '7 PM walk: one sniff tells who passed by.', '闻树', '好奇', '+1 新朋友'],
  [4.6, 'why', 0, 0, '狗是群居动物，靠鼻子认识世界\n你，就是它最重要的家人', 'Dogs are social animals that read the world by smell — and you are their family.', '', '', ''],
  [4.8, 'back', 1320, 1325, '你的一天有很多事要忙\n它的一天，大部分在等你回家', 'Your day is full of things. Its day is mostly waiting for you to come home.', '睡觉', '安心', '在你身边'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['主人回来了！！！', '尾巴要摇断了', '螺旋桨起飞', '我家狗也这样', '哈哈哈哈哈', '土松yyds', '+1',
  '每天都这么热情', '狗：我等了一整天', '谁懂啊', '太可爱了', 'awsl', '小土松冲鸭', '下班动力'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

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
const lampLight = new THREE.PointLight('#ffc27a', 0, 9, 1.2); lampLight.position.set(-2.5, 2.2, -1.4); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅 (门在后墙右边)
const room = new THREE.Group(); scene.add(room);
let glassMat, doorPivot, windowNight;
const DOOR_X0 = 1.45, DOOR_X1 = 2.75, DOOR_H = 2.5;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallM = std('#f2a7c3');
  // 后墙: 门洞左右 + 门楣
  const wl = mesh(new THREE.PlaneGeometry(DOOR_X0 + 8, 9), wallM, false, true); wl.position.set((DOOR_X0 - 8) / 2, 4.5, -3.4); room.add(wl);
  const wr = mesh(new THREE.PlaneGeometry(8 - DOOR_X1, 9), wallM, false, true); wr.position.set((DOOR_X1 + 8) / 2, 4.5, -3.4); room.add(wr);
  const wt = mesh(new THREE.PlaneGeometry(DOOR_X1 - DOOR_X0, 9 - DOOR_H), wallM, false, true); wt.position.set((DOOR_X0 + DOOR_X1) / 2, DOOR_H + (9 - DOOR_H) / 2, -3.4); room.add(wt);
  // 门外的走廊
  const hall = mesh(new THREE.PlaneGeometry(4, 4), std('#fff1d6'), false, true); hall.position.set(2.1, 2, -5.2); room.add(hall);
  const hallF = mesh(new THREE.PlaneGeometry(4, 2), std('#e9c9a6'), false, true); hallF.rotation.x = -Math.PI / 2; hallF.position.set(2.1, 0.005, -4.3); room.add(hallF);
  for (const [w, h, x, y] of [[0.14, DOOR_H + 0.1, DOOR_X0 - 0.05, DOOR_H / 2], [0.14, DOOR_H + 0.1, DOOR_X1 + 0.05, DOOR_H / 2], [DOOR_X1 - DOOR_X0 + 0.24, 0.14, (DOOR_X0 + DOOR_X1) / 2, DOOR_H + 0.05]]) {
    const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.36); room.add(f);
  }
  doorPivot = new THREE.Group(); doorPivot.position.set(DOOR_X0, 0, -3.42); room.add(doorPivot);
  const door = box(DOOR_X1 - DOOR_X0 - 0.04, DOOR_H - 0.04, 0.08, '#c98fd8', 0.03); door.position.set((DOOR_X1 - DOOR_X0) / 2, DOOR_H / 2, 0); doorPivot.add(door);
  for (const y of [0.7, 1.75]) { const pnl = box(0.85, 0.75, 0.03, '#dcaee6', 0.02); pnl.position.set((DOOR_X1 - DOOR_X0) / 2, y, 0.05); doorPivot.add(pnl); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#ffd34d', { metalness: 0.4, roughness: 0.3 })); knob.position.set(DOOR_X1 - DOOR_X0 - 0.18, 1.1, 0.09); doorPivot.add(knob);
  const mat_ = box(1.2, 0.03, 0.6, '#7fc4a0', 0.01); mat_.position.set(2.1, 0.015, -2.9); room.add(mat_);
  // 侧墙
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  // 窗户 (马卡龙小城, 晚上换成夜景)
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  windowNight = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c2f6e'); gr.addColorStop(1, '#5a4c9c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(4); g.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { g.fillRect(r() * w, r() * h * 0.5, 3, 3); }
    g.beginPath(); g.arc(400, 80, 40, 0, 7); g.fill(); g.fillStyle = '#3a3a80'; g.beginPath(); g.arc(384, 70, 36, 0, 7); g.fill();
    const cols = ['#6b5aa8', '#57609f', '#7a63a8'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 3 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = '#ffd77a'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) if (r() < 0.6) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline }); glassMat.userData.day = skyline;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), glassMat); glass.position.set(-0.9, 3.1, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, -0.9, 4.0], [2.7, 0.16, -0.9, 2.2], [0.16, 1.95, -2.2, 3.1], [0.16, 1.95, 0.4, 3.1], [0.1, 1.7, -0.9, 3.1]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 沙发 + 落地灯 + 绿植
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.1, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.6); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.05); room.add(sr);
  for (const x of [-2.95, -0.25]) { const a = box(0.36, 1.05, 1.1, sofaM, 0.12); a.position.set(x, 0.55, -2.6); room.add(a); }
  for (const x of [-2.2, -1.0]) { const c = box(1.0, 0.25, 0.9, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.5); room.add(c); }
  const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 8), std('#8a6a5a')); pole.position.set(-3.0, 1.05, -1.4); room.add(pole);
  const lampBase = mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.08, 16), std('#8a6a5a')); lampBase.position.set(-3.0, 0.04, -1.4); room.add(lampBase);
  const shadeM = std('#ffe2a8', { emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0 });
  const shade = mesh(new THREE.CylinderGeometry(0.25, 0.42, 0.45, 16, 1, true), shadeM); shade.position.set(-3.0, 2.2, -1.4); room.add(shade);
  room.userData.shadeM = shadeM;
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.2, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(3.08 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.1, 0.015, 0.6); room.add(rug);
}
// 狗窝
const dogBed = new THREE.Group(); room.add(dogBed);
{
  const base = mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 32), std('#b99ae6')); base.position.y = 0.08; dogBed.add(base);
  const cushion = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 32), std('#fff1f6')); cushion.position.y = 0.18; dogBed.add(cushion);
  const rim = mesh(new THREE.TorusGeometry(0.85, 0.2, 12, 32), std('#c9b3f0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.25; dogBed.add(rim);
}
// 食盆 + 狗粮
const bowl = new THREE.Group(); room.add(bowl);
{
  const b = mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.2, 32), std('#7fb6ec')); b.position.y = 0.1; bowl.add(b);
  const r = rng(8);
  for (let i = 0; i < 9; i++) { const k = box(0.09, 0.07, 0.09, i % 2 ? '#c98450' : '#e0a060', 0.03); k.position.set((r() - 0.5) * 0.4, 0.22, (r() - 0.5) * 0.4); k.rotation.y = r() * 3; bowl.add(k); }
}
// 枕头 + 拖鞋 (拆家道具)
const pillow = new THREE.Group(); scene.add(pillow);
{
  const p = box(0.78, 0.22, 0.52, '#9fd0f5', 0.1); pillow.add(p);
  for (const x of [-0.2, 0.2]) { const s = box(0.06, 0.23, 0.53, '#ffffff', 0.02); s.position.x = x; pillow.add(s); }
  const rip = box(0.18, 0.08, 0.2, '#ffffff', 0.04); rip.position.set(0.3, 0.1, 0.1); pillow.add(rip);
}
const slippers = new THREE.Group(); room.add(slippers);
for (const [x, a] of [[0, 0.3], [0.35, -0.5]]) { const s = box(0.24, 0.1, 0.48, '#ff9fbf', 0.05); s.position.set(x, 0.05, 0); s.rotation.y = a; slippers.add(s); }
// 毛团 (“第二只土松”)
const furBall = new THREE.Group(); scene.add(furBall);
const furBallFace = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 128, (g) => {
  g.fillStyle = '#1b1218'; g.fillRect(52, 34, 40, 48); g.fillRect(164, 34, 40, 48);
  g.fillStyle = '#ffffff'; g.fillRect(58, 40, 16, 16); g.fillRect(170, 40, 16, 16);
  g.fillStyle = 'rgba(240,110,140,0.7)'; g.fillRect(20, 92, 40, 16); g.fillRect(196, 92, 40, 16);
}), transparent: true, depthWrite: false }));
{
  const r = rng(21), mats = [std(DOG.fur), std(DOG.furLt), std('#f8e0b8')];
  for (let i = 0; i < 46; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const tf = mesh(rbox(0.26, 0.26, 0.26, 0.1), mats[i % 3]); tf.position.set(Math.cos(a) * s * 0.42, u * 0.42, Math.sin(a) * s * 0.42); tf.rotation.set(r() * 3, r() * 3, r() * 3); furBall.add(tf);
  }
  furBallFace.position.set(0, 0.08, 0.6); furBallFace.scale.set(0.6, 0.3, 1); furBall.add(furBallFace);
}
// 飞出来的绒毛 (枕头棉絮 / 狗毛)
const FLUFF_N = 90;
const fluff = new THREE.InstancedMesh(rbox(0.08, 0.08, 0.08, 0.03), std('#ffffff'), FLUFF_N); fluff.castShadow = true; scene.add(fluff);
fluff.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function burst(origin, lt, t0, t1, seed, colors, spread = 1) {   // t0..t1 之间不断喷出, 飘落
  const r = rng(seed); fluff.visible = true;
  for (let i = 0; i < FLUFF_N; i++) {
    const born = t0 + r() * (t1 - t0), vx = (r() - 0.5) * 2.6 * spread, vy = 1.2 + r() * 1.8, vz = (r() - 0.5) * 2.2 * spread, sz = 0.6 + r() * 0.9, spin = r() * 6;
    const c = colors[i % colors.length];
    const a = lt - born;
    if (a < 0) { _s.setScalar(0.0001); _p.set(0, -5, 0); }
    else {
      const k = 1 - Math.exp(-a * 1.6);   // 空气阻力: 先冲出去再慢慢飘
      _p.set(origin[0] + vx * k * 0.9 + 0.08 * Math.sin(a * 3 + i), Math.max(0.04, origin[1] + vy * k * 0.7 - a * a * 0.35), origin[2] + vz * k * 0.9);
      _s.setScalar(sz);
    }
    _q.setFromEuler(_e.set(spin * a, spin * a * 0.7, 0));
    _m.compose(_p, _q, _s); fluff.setMatrixAt(i, _m); fluff.setColorAt(i, new THREE.Color(c));
  }
  fluff.instanceMatrix.needsUpdate = true; if (fluff.instanceColor) fluff.instanceColor.needsUpdate = true;
}

// ------------------------------------------------------------------ 户外: 马卡龙小镇
const outdoor = new THREE.Group(); scene.add(outdoor);
const clouds = [];
let sniffTree;
{
  const grass = mesh(new THREE.PlaneGeometry(80, 80), std('#8fd46a'), false, true); grass.rotation.x = -Math.PI / 2; outdoor.add(grass);
  const path = mesh(new THREE.PlaneGeometry(40, 1.6), std('#f4dcb0'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 0.2); outdoor.add(path);
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea', '#ffb38a', '#89cfa6'];
  const r = rng(31);
  for (let i = 0; i < 9; i++) {
    const x = -9 + i * 2.3, z = -6 - r() * 2, h = 1.6 + r() * 1.4, c = cols[i % cols.length];
    const hb = box(1.8, h, 1.6, c, 0.08); hb.position.set(x, h / 2, z); outdoor.add(hb);
    const roof = mesh(new THREE.ConeGeometry(1.45, 0.9, 4), std(i % 2 ? '#e8588a' : '#8464c4')); roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 0.45, z); outdoor.add(roof);
    for (const wx of [-0.45, 0.45]) { const w = box(0.34, 0.4, 0.05, '#ffffff', 0.04); w.position.set(x + wx, h * 0.6, z + 0.81); outdoor.add(w); }
  }
  const tree = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); outdoor.add(g);
    const tr = box(0.34, 1.4, 0.34, '#a8744e', 0.06); tr.position.y = 0.7; g.add(tr);
    for (const [cx, cy, cz, cs] of [[0, 1.8, 0, 1.1], [-0.4, 1.55, 0.2, 0.7], [0.45, 1.6, -0.1, 0.75], [0.1, 2.25, 0.1, 0.7]]) { const c = box(cs, cs, cs, '#5fbf6e', 0.18); c.position.set(cx, cy, cz); g.add(c); }
    return g;
  };
  sniffTree = tree(1.55, 0.95, 1);
  tree(-3.4, -2.4, 1.2); tree(4.2, -2.8, 1.3); tree(-5.6, -3.5, 1.1);
  for (let i = 0; i < 30; i++) { const f = box(0.1, 0.1, 0.1, ['#ff7aa8', '#ffd34d', '#ffffff', '#b28cff'][i % 4], 0.03); f.position.set((r() - 0.5) * 12, 0.06, -1.2 - r() * 3 + (r() < 0.3 ? 3 : 0)); outdoor.add(f); }
  const lp = box(0.1, 2.6, 0.1, '#6b5aa8', 0.03); lp.position.set(-2.4, 1.3, -0.9); outdoor.add(lp);
  const lb = box(0.36, 0.3, 0.36, '#fff3c4', 0.06); lb.position.set(-2.4, 2.7, -0.9); outdoor.add(lb);
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Group(); c.position.set(-8 + i * 4, 6.5 + (i % 2) * 1.2, -12); outdoor.add(c); clouds.push(c);
    for (const [x, y, s] of [[0, 0, 1.2], [0.9, -0.1, 0.9], [-0.9, -0.15, 0.85], [0.3, 0.45, 0.8]]) { const b = box(s * 1.4, s, s, '#ffffff', 0.25); b.position.set(x, y, 0); b.castShadow = false; c.add(b); }
  }
}

// 舞台 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const dog = makeDog(); scene.add(dog.root);
const person = makePerson(); scene.add(person.root);
const leashGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 16 }, () => new THREE.Vector3()));
const leash = new THREE.Line(leashGeo, new THREE.LineBasicMaterial({ color: '#e8588a' })); scene.add(leash);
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
function projP(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// 气味飘带: 从 a 飘到 b (屏幕空间波浪线 + 往前跑的小点)
function scent(a, b, lt, cols, amt = 1) {
  if (amt <= 0) return;
  const [x0, y0] = a, [x1, y1] = b, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  ctx.save(); ctx.lineCap = 'round';
  cols.forEach((c, k) => {
    const N = 40, reach = clamp(amt);
    ctx.strokeStyle = c; ctx.globalAlpha = 0.75; ctx.lineWidth = 14 - k * 3;
    ctx.beginPath();
    for (let i = 0; i <= N * reach; i++) {
      const u = i / N, w = Math.sin(u * 9 - lt * 6 + k * 2) * 34 * Math.sin(Math.PI * u) + (k - 1) * 18 * Math.sin(Math.PI * u);
      const x = x0 + dx * u + nx * w, y = y0 + dy * u + ny * w;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffffff';
    for (let j = 0; j < 3; j++) {
      const u = ((lt * 0.6 + j / 3 + k * 0.1) % 1); if (u > reach) continue;
      const w = Math.sin(u * 9 - lt * 6 + k * 2) * 34 * Math.sin(Math.PI * u) + (k - 1) * 18 * Math.sin(Math.PI * u);
      ctx.beginPath(); ctx.arc(x0 + dx * u + nx * w, y0 + dy * u + ny * w, 8, 0, 7); ctx.fill();
    }
  });
  ctx.restore();
}
function zzz(x, y, lt) {
  for (let i = 0; i < 3; i++) {
    const u = (lt * 0.55 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * u);
    txt('Z', x + u * 90 + 14 * Math.sin(lt * 3 + i), y - u * 170, 40 + u * 34, '#ffffff', LAV, 8);
  }
  ctx.globalAlpha = 1;
}
const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
function drawHUD(sc, lt, dur) {
  const [, name, m0, m1, , , doing, mood, tag] = sc;
  if (!doing) return;
  const m = lerp(m0, m1, smooth(clamp(lt / (dur * 0.9))));
  const x = 34, y = 560;
  txt('小土松的一天', x, y, 46, '#fff', INK, 8, 'left');
  txt('A   D A Y   A S   A   D O G', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(hhmm(m), x, y + 110, ns, '#fff', INK, 10, 'left');
  [`正在: ${doing}`, `心情: ${mood}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const green = name === 'back' || name === 'walk';
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const a = back((lt - 0.3) / 0.35); if (lt < 0.3) return;
  ctx.save(); ctx.translate(x + tw / 2, y + 301); ctx.scale(a, a);
  ctx.fillStyle = green ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(-tw / 2, -24, tw, 48, 24); ctx.fill();
  txt(tag, 0, 0, 30, '#fff'); ctx.restore();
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
  const start = STARTS[IDX.home] + 0.3, end = STARTS[IDX.walk] + 1.2;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5) * (gt > end - 0.8 ? clamp((end - gt) / 0.8) : 1), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const nose = () => proj(dog.muzzleG, [0, 0.14, 0.32]);
function showHearts(lt, cx, cz, spread = 1.6) {
  hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(cx + Math.sin(i * 2.1) * spread + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.5, cz + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
}

function setup(name, lt, dur, gt) {
  room.visible = true; outdoor.visible = false; stage.visible = false; dog.root.visible = false; person.root.visible = false;
  pillow.visible = false; slippers.visible = false; furBall.visible = false; fluff.visible = false; leash.visible = false;
  dogBed.position.set(-0.7, 0, 0.5); bowl.position.set(1.4, 0, 1.4); dogBed.visible = true; bowl.visible = true;
  hearts.forEach(h => h.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0);
  doorPivot.rotation.y = 0; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  lampLight.intensity = 0; room.userData.shadeM.emissiveIntensity = 0;
  glassMat.map = glassMat.userData.day;
  setSky('#79b6f0', '#cfe6fb');
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(0.55, 0, 0.9); dog.root.rotation.y = -0.3;
      dog.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), wag: 3, wagAmp: 0.5, tongue: true, eyes: 'happy' });
      person.root.position.set(-1.15, 0, 0.0); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.7, 0]); pill('这只就是你 ↓', x, y, 44, PINK, '#fff', lt - 1.3); });
      break;
    }
    case 'wake': {     // 在狗窝里睡觉 → 鼻子闻到早饭 → 醒来
      dog.root.position.set(-0.7, 0.2, 0.5); dog.root.rotation.y = 0.75;
      const up = smooth((lt - 1.5) / 0.5), awake = lt > 1.15;
      dog.update(gt, { lie: 1 - up, eyes: awake ? 'big' : 'sleep', sniff: lt > 0.5 ? 1 : 0, wag: awake ? 3 : 0.4, wagAmp: awake ? 0.5 : 0.1,
        yaw: 0.15, ears: awake ? 0 : 0.4, tongue: lt > 2.2, hop: lt > 2.2 ? 0.5 : 0 });
      camPos = [0.4, 2.6, 9.6]; camTgt = [-0.35, 0.85, 0.6];
      L(() => { if (lt < 1.2) { const [x, y] = proj(dog.headPivot, [0.3, 1.1, 0]); zzz(x, y, lt); } });
      L(() => scent(proj(bowl, [0, 0.3, 0]), nose(), gt, ['#ffb35c', '#ff8fb0', '#fff07a'], smooth((lt - 0.3) / 0.8)));
      L(() => pop('香！', 860, 1000, 80, ORANGE, lt - 1.15));
      L(() => pill('人 ≈ 600万个嗅觉细胞', 540, 1200, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.7));
      L(() => pill('狗 ≈ 3亿个', 540, 1295, 48, PINK, '#fff', lt - 2.2));
      break;
    }
    case 'leave': {    // 主人出门 → 关门 → 趴在门口
      const door = lt < 1.35 ? 1.25 * smooth(lt / 0.3) : 1.25 * (1 - smooth((lt - 1.35) / 0.3));
      doorPivot.rotation.y = door;
      const w = smooth((lt - 0.4) / 0.9);
      if (lt < 1.55) {
        person.root.position.set(lerp(1.4, 2.1, w), 0, lerp(-1.7, -4.0, w));
        person.root.rotation.y = lt < 0.4 ? -0.3 : Math.PI; person.update(lt, { wave: lt < 0.4, walk: lt > 0.4 ? 1 : 0 });
      }
      const run = smooth((lt - 0.6) / 1.0);
      dog.root.position.set(lerp(-0.2, 1.15, run), 0, lerp(0.9, -2.35, run));
      dog.root.rotation.y = lt < 1.6 ? lerp(-0.2, Math.PI - 0.4, smooth((lt - 0.4) / 0.4)) : lerp(Math.PI - 0.4, 0.5, smooth((lt - 1.6) / 0.4));
      const sad = lt > 1.7;
      dog.update(gt, { walk: lt > 0.6 && lt < 1.6 ? 1 : 0, walkHz: 14, lie: smooth((lt - 2.0) / 0.4), eyes: sad ? 'sad' : 'big',
        ears: sad ? 0.9 : 0, yaw: sad ? 0.7 : 0, tilt: sad ? 0.2 : 0, tail: sad ? 'down' : 'curl', wag: sad ? 0.3 : 2.4, wagAmp: sad ? 0.05 : 0.4, mouth: sad ? 'flat' : 'w' });
      camPos = [-0.7, 2.5, 7.8]; camTgt = [1.1, 1.0, -1.5];
      L(() => pop('拜拜~', 820, 520, 64, PINK, lt < 1.0 ? lt : -1));
      L(() => pop('砰', 900, 700, 90, LAV, lt - 1.6));
      L(() => scent(projP([DOOR_X0 + 0.5, 0.05, -3.35]), nose(), gt, ['#a9d8ff', '#ffb3cf'], smooth((lt - 2.2) / 0.6)));
      L(() => pill('门缝里有你的味道', 540, 1250, 44, SKY, '#fff', lt - 2.4));
      break;
    }
    case 'chew': {     // 叼着枕头甩头, 棉絮乱飞
      dog.root.position.set(0.1, 0, 0.7); dog.root.rotation.y = -0.25;
      const shake = lt > 0.5 ? 1 : 0;
      dog.update(gt, { yaw: shake * 0.55 * Math.sin(lt * 15), pitch: 0.1, eyes: 'big', wag: 3.5, wagAmp: 0.5, hop: 0.4, mouth: 'o', look: Math.sin(lt * 15) });
      dog.root.updateMatrixWorld(true);
      v3.set(0, -0.05, 0.42); dog.muzzleG.localToWorld(v3); pillow.position.copy(v3);
      pillow.quaternion.setFromRotationMatrix(dog.headPivot.matrixWorld); pillow.rotateY(Math.PI / 2 + 0.3 * Math.sin(lt * 15)); pillow.visible = true;
      slippers.visible = true; slippers.position.set(1.4, 0, 1.0); slippers.rotation.y = 0.4;
      burst([pillow.position.x, pillow.position.y, pillow.position.z], lt, 0.6, dur, 7, ['#ffffff', '#f3f6ff', '#e3f1ff'], 1.2);
      camPos = [0.5, 2.2, 8.6]; camTgt = [0.2, 0.95, 0.5];
      L(() => pop('嘶啦！', 820, 560, 96, PINK, lt - 0.7));
      L(() => pill('拆家进度 ' + Math.round(clamp((lt - 0.6) / 2.4) * 99) + '%', 540, 1220, 42, 'rgba(66,38,63,0.8)', '#fff', lt - 1.0));
      L(() => pill('换牙期：牙痒痒', 540, 1312, 46, ORANGE, '#fff', lt - 1.8));
      break;
    }
    case 'shed': {     // 抖毛, 掉出一个“第二只土松”
      dogBed.visible = false;
      dog.root.position.set(0.55, 0, 0.6); dog.root.rotation.y = -0.45;
      const sh = lt > 0.3 && lt < 1.7 ? 1 : 0;
      dog.update(gt, { shake: sh, eyes: sh ? 'happy' : 'normal', look: -0.8, yaw: sh ? 0 : -0.6, wag: 2, tongue: !sh });
      burst([0.55, 0.9, 0.6], lt, 0.3, 1.7, 13, [DOG.fur, DOG.furLt, '#f8e0b8'], 1.3);
      const g = smooth((lt - 0.8) / 1.6);
      furBall.visible = g > 0.01; furBall.position.set(-0.75, 0.05 + 0.5 * g, 0.75); furBall.scale.setScalar(0.1 + 0.9 * g); furBall.rotation.y = 0.3 * Math.sin(gt * 1.5);
      furBall.scale.y *= 1 + 0.04 * Math.sin(gt * 3);
      furBallFace.visible = lt > 2.5;
      camPos = [0, 2.3, 9.6]; camTgt = [-0.1, 0.9, 0.5];
      L(() => pop('抖抖抖', 820, 560, 84, ORANGE, lt - 0.35));
      L(() => { const [x, y] = proj(furBall, [0, 0.8, 0]); pop('第二只土松？', x + 60, y, 58, LAV, lt - 2.55); });
      L(() => pill('双层毛：外层挡水，内层保暖', 540, 1260, 40, MINT, '#fff', lt - 1.5));
      break;
    }
    case 'home': {     // 开门 → 绕圈狂奔 → 尾巴摇成螺旋桨起飞
      doorPivot.rotation.y = 1.25 * smooth(lt / 0.35);
      const inw = smooth((lt - 0.3) / 0.9);
      person.root.position.set(lerp(2.1, 1.6, inw), 0, lerp(-3.6, -1.7, inw)); person.root.rotation.y = -0.35;
      person.update(lt, { walk: lt > 0.3 && lt < 1.2 ? 1 : 0, shock: lt > 1.2 && lt < 2.4, hug: lt > 2.4, headYaw: -0.3 });
      const zoom = lt < 2.4;
      if (zoom) {
        const a = lt * 5.2, R = 1.05;
        dog.root.position.set(0.1 + R * Math.cos(a), 0, 0.5 + R * Math.sin(a) * 0.7);
        dog.root.rotation.y = Math.atan2(-Math.sin(a) * R, Math.cos(a) * R * 0.7);
        dog.update(gt, { walk: 1, walkHz: 22, eyes: 'happy', tongue: true, ears: 0.6, wag: 6, wagAmp: 0.7, wagBias: -0.25 });
      } else {
        const lift = smooth((lt - 2.6) / 0.6);
        dog.root.position.set(0.3, 0.6 * lift + 0.06 * Math.sin(gt * 14) * lift, 0.7); dog.root.rotation.y = -1.05;
        dog.update(gt, { tail: 'spin', eyes: 'happy', tongue: true, ears: 0.3, yaw: -0.4, walk: lift, walkHz: 18 });
        showHearts(lt, 0.4, 0.4);
      }
      camPos = [0.2, 2.5, 10.2]; camTgt = [0.6, 1.2, -0.4];
      L(() => pop('咔嚓', 860, 520, 70, LAV, lt));
      L(() => pop('汪！汪汪！', 300, 960, 80, ORANGE, lt - 0.5));
      L(() => pill('研究：尾巴偏右摇 = 开心', 540, 1260, 42, PINK, '#fff', lt - 1.1));
      L(() => { if (!zoom) pop('起飞！', 760, 900, 110, '#ff3d6e', lt - 2.5); });
      break;
    }
    case 'walk': {     // 户外遛弯, 闻树
      room.visible = false; dogBed.visible = false; bowl.visible = false; outdoor.visible = true;
      setSky('#5fa8f0', '#cde8ff');
      clouds.forEach((c, i) => { c.position.x = -10 + ((i * 4 + gt * 0.5) % 20); });
      person.root.position.set(-1.15, 0, 0.1); person.root.rotation.y = 0.55; person.update(lt, { leash: true, smile: true, headYaw: 0.3 });
      const app = smooth(lt / 0.8);
      dog.root.position.set(lerp(-0.1, 0.55, app), 0, lerp(0.0, 0.25, app)); dog.root.rotation.y = 0.9;
      dog.update(gt, { walk: lt < 0.8 ? 1 : 0, sniff: lt > 0.6 ? 1 : 0, wag: 2.2, eyes: lt > 2.6 ? 'big' : 'normal', look: 0.6, ears: 0 });
      // 牵引绳
      leash.visible = true; dog.root.updateMatrixWorld(true); person.root.updateMatrixWorld(true);
      const a = new THREE.Vector3(); person.hand.getWorldPosition(a);
      const b = new THREE.Vector3(); dog.collarAnchor.getWorldPosition(b);
      const pts = []; for (let i = 0; i < 16; i++) { const u = i / 15; const p = a.clone().lerp(b, u); p.y -= 0.35 * Math.sin(Math.PI * u); pts.push(p); }
      leashGeo.setFromPoints(pts);
      camPos = [0.0, 2.4, 10.6]; camTgt = [0.2, 1.2, 0.3];
      L(() => scent(proj(sniffTree, [0, 0.15, -0.1]), nose(), gt, ['#ffd36e', '#b9a0ff', '#8fe0c0'], smooth((lt - 0.5) / 0.6)));
      ['金毛：昨天来过', '小柯基：刚刚路过', '隔壁小白：心情不错'].forEach((s, i) =>
        L(() => pill(s, 700, 880 + i * 96, 38, ['#f0a63a', '#e8588a', SKY][i], '#fff', lt - 1.0 - i * 0.55)));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      dog.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), wag: 2, sniff: 0.3 + 0.3 * Math.sin(lt * 2) });
      ['鼻子：认识世界的主要方式', '摇尾巴：心情直播', '拆家：无聊或者换牙', '守门口：因为想你']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {     // 晚上, 窝在你脚边睡着
      glassMat.map = windowNight;
      hemi.intensity = 0.75; hemi.color.set('#d8c8ff'); hemi.groundColor.set('#8a6a90'); sun.intensity = 0.5; sun.color.set('#b0b8ff');
      lampLight.intensity = 7; room.userData.shadeM.emissiveIntensity = 0.9;
      dogBed.position.set(-0.4, 0, 0.6);
      dog.root.position.set(-0.4, 0.2, 0.6); dog.root.rotation.y = 0.35;
      const sleepy = smooth((lt - 1.2) / 0.8);
      dog.update(gt, { lie: 1, eyes: lt < 1.4 ? 'happy' : 'sleep', ears: 0.2, wag: 1.2 * (1 - sleepy) + 0.2, wagAmp: 0.3 * (1 - sleepy) + 0.05, pitch: 0.15 * sleepy, tilt: 0.25 * sleepy });
      person.root.position.set(0.75, 0, 0.0); person.root.rotation.y = -0.75; person.update(lt, { pet: true, smile: true, headPitch: 0.25, headYaw: -0.15 });
      showHearts(lt, -0.1, 0.4, 1.3);
      camPos = [0.1, 2.5, 9.6]; camTgt = [0.0, 1.15, 0.2];
      L(() => { if (lt > 1.5) { const [x, y] = proj(dog.headPivot, [0.3, 1.1, 0]); zzz(x, y, lt); } });
      L(() => pill('今日等你时长：9小时', 540, 1220, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 0.6));
      L(() => pill('见到你：0.1秒就开心', 540, 1312, 46, PINK, '#fff', lt - 1.6));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.scale.setScalar(0.75); dog.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.6, eyes: 'happy', tongue: true, wag: 4, wagAmp: 0.6, yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      showHearts(lt, 0, 0.3, 1.8);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { home: 0.02, chew: 0.012, shed: 0.012 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 大场面震屏
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'home' && lt > 2.4) sh = 0.05;
  if (name === 'leave' && lt > 1.6 && lt < 1.9) sh = 0.04;
  if (name === 'shed' && (lt < 0.3 || lt > 1.7)) sh = 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -145, 820, 290, 36); ctx.fill();
    txt('假如你变成', 0, -55, 72, INK); txt('一只小土松', 0, 50, 88, ORANGE); ctx.restore();
    txt('过一天会怎样？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('小土松的一天，就是等你回家', 540, 560, 62, '#ffffff', '#c23f74', 12);
    txt('你家狗狗最爱干什么？', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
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
