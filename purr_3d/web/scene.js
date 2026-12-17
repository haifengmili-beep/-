// 《假如猫的呼噜声每分钟大一倍》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat } from './lib.js';
import { makeGirl } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 分贝起, 分贝止, 字幕, 英文, 像什么, 副作用]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'p1', 0, 25, '第1分钟：呼噜呼噜\n像个小马达', 'Minute 1: purr purr — like a tiny motor.', '小马达', '主人被治愈'],
  [3.2, 'p2', 25, 35, '第2分钟：响了一倍\n水杯开始起波纹', 'Minute 2: twice as loud. The water cup starts to ripple.', '安静的冰箱', '水杯起波纹'],
  [3.2, 'p3', 35, 45, '第3分钟：又响一倍\n墙上的相框歪了', 'Minute 3: twice again. The picture frame tilts.', '窗外下雨', '相框歪了'],
  [3.2, 'p4', 45, 55, '第4分钟：主人的头发\n被呼噜吹起来了', "Minute 4: the purring blows the owner's hair up.", '大声聊天', '发型没了'],
  [3.4, 'p5', 55, 65, '第5分钟：快追上吉尼斯纪录\n最响的猫呼噜 67.8 分贝', 'Minute 5: close to the record — the loudest cat purr, 67.8 dB.', '吸尘器', '窗户嗡嗡响'],
  [3.6, 'p6', 65, 75, '第6分钟：整条街都听见了\n邻居：谁家在装修？', "Minute 6: the whole street hears it. Neighbors: who's renovating?", '吹风机', '邻居敲门'],
  [3.8, 'p7', 75, 85, '第7分钟：全城跟着呼噜一起抖\n而猫……睡得正香', 'Minute 7: the whole town shakes to the purr. The cat? Sound asleep.', '大卡车', '全城震动'],
  [4.4, 'how', 0, 0, '呼噜是喉咙里的肌肉在快速抖动\n吸气、呼气都能响', 'A purr comes from throat muscles twitching fast — on the breath in and out.', '', ''],
  [5.0, 'why', 0, 0, '睡觉时打呼噜，多半是在说：\n好放松，这里很安全', 'Purring while dozing mostly means: I am relaxed, this place is safe.', '', ''],
  [4.8, 'back', 25, 25, '真实的呼噜只有二十几分贝\n却是它在说：有你在，我很安心', 'A real purr is only about 25 dB — its way of saying: with you, I feel safe.', '真实音量', '你被治愈'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const LEVEL = { p1: 1, p2: 2, p3: 3, p4: 4, p5: 5, p6: 6, p7: 7, back: 1 };
const DANMAKU = ['这是猫还是拖拉机', '人形…不，猫形发动机', '我家猫也是小马达', '睡得真香', '邻居：？？？', '哈哈哈哈哈',
  '求同款呼噜', 'awsl', '整栋楼都在震', '呼噜呼噜呼噜', '+1', '猫：Zzz', '地震了？', '治愈了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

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
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 + 道具
const room = new THREE.Group(); scene.add(room);
let glassMat;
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
  // 珊瑚红沙发 (红色在猫眼里会变暗)
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 + 绿植
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 电视 (左墙)
const tvScreen = canvasTex(320, 200, () => {});
{
  const stand = box(0.8, 0.7, 2.0, '#a98ad8', 0.06); stand.position.set(-3.15, 0.35, -0.6); room.add(stand);
  const tv = box(0.12, 1.1, 1.8, '#2a2232', 0.04); tv.position.set(-3.2, 1.35, -0.6); room.add(tv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.95), new THREE.MeshBasicMaterial({ map: tvScreen }));
  scr.rotation.y = Math.PI / 2; scr.position.set(-3.13, 1.35, -0.6); room.add(scr);
}
function drawTV(t) {
  const g = tvScreen.userData.g; g.fillStyle = '#8fd0f7'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#7cc47e'; g.fillRect(0, 140, 320, 60);
  const x = 60 + ((t * 80) % 220);                                   // 电视里一只小鸟飞过
  g.fillStyle = '#f2c94c'; g.beginPath(); g.ellipse(x, 70 + 10 * Math.sin(t * 6), 22, 14, 0, 0, 7); g.fill();
  g.fillStyle = '#e8676f'; g.beginPath(); g.moveTo(x + 20, 66); g.lineTo(x + 34, 72); g.lineTo(x + 20, 78); g.fill();
  g.fillStyle = '#ffffff'; g.font = `28px ${FONT}`; g.fillText('小鸟频道', 12, 34);
  tvScreen.needsUpdate = true;
}
// 地毯上的球 + 猫窝 + 小桌水杯 + 相框
const balls = [['#e8333f', 1.5, 0.22, 2.2], ['#3d7fe0', -1.1, 0.24, 2.0], ['#f2c93a', -1.9, 0.18, 1.1]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); room.add(b); return b;
});
function makeBed() {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.26, 40), std('#8fc9ec')); base.position.y = 0.13; g.add(base);
  const rim = mesh(new THREE.TorusGeometry(1.0, 0.17, 14, 40), std('#ffd36b')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; g.add(rim);
  return g;
}
const bed = makeBed(); bed.position.set(0, 0, 0.6); room.add(bed);
const table = new THREE.Group(); table.position.set(1.85, 0, 1.2); room.add(table);
{
  const top = box(1.0, 0.1, 0.8, '#ffffff', 0.04); top.position.y = 0.8; table.add(top);
  for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) { const l = box(0.08, 0.78, 0.08, '#c9a27e', 0.02); l.position.set(x, 0.39, z); table.add(l); }
}
const cup = new THREE.Group(); cup.position.set(-0.1, 0.85, 0.05); table.add(cup);
{
  const c = mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 32, 1, true), std('#ffffff', { transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.15 })); c.position.y = 0.17; cup.add(c);
  const bt = mesh(new THREE.CircleGeometry(0.13, 32), std('#ffffff')); bt.rotation.x = -Math.PI / 2; bt.position.y = 0.005; cup.add(bt);
  const water = mesh(new THREE.CircleGeometry(0.15, 32), std('#7cc6f2', { roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.26; cup.add(water);
  const handle = mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 20), std('#ffffff')); handle.position.set(0.17, 0.17, 0); cup.add(handle);
}
const ripples = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.265; cup.add(r); return r; });
const fruit = box(0.3, 0.22, 0.3, '#f6a0b8', 0.08); fruit.position.set(0.25, 0.96, -0.1); table.add(fruit);
const framePivot = new THREE.Group(); framePivot.position.set(-1.2, 3.35, -3.3); room.add(framePivot);
{
  const art = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fff4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fd3f2'; g.fillRect(0, 0, w, 110);
    g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(190, 50, 26, 0, 7); g.fill();
    g.fillStyle = '#86c98e'; g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(80, 70, 160, 140); g.quadraticCurveTo(210, 100, 256, 130); g.lineTo(256, 200); g.lineTo(0, 200); g.fill();
    g.fillStyle = '#f39cb4'; g.fillRect(100, 120, 40, 34); g.fillStyle = '#ffffff'; g.fillRect(112, 130, 14, 14);
  });
  const f = box(1.2, 0.95, 0.08, '#f6b04f', 0.03); f.position.y = -0.62; framePivot.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.76), new THREE.MeshBasicMaterial({ map: art })); p.position.set(0, -0.62, 0.05); framePivot.add(p);
  const nail = box(0.06, 0.06, 0.06, '#7a5a40', 0.01); framePivot.add(nail);
}

// ------------------------------------------------------------------ 户外小城
const town = new THREE.Group(); scene.add(town);
const houses = [];
let homeWin;
{
  const grass = mesh(new THREE.PlaneGeometry(200, 200), std('#8fd57c'), false, true); grass.rotation.x = -Math.PI / 2; town.add(grass);
  const road = mesh(new THREE.PlaneGeometry(200, 2.4), std('#f4e1c1'), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 3.6); town.add(road);
  const winTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fc6f5';
    for (const [x, y] of [[18, 18], [72, 18], [18, 72], [72, 72]]) g.fillRect(x, y, 38, 38); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9f80', '#7fd6d0'];
  const r = rng(77);
  const spots = [[-4.6, -0.6], [4.6, -0.6], [-8.8, -1.5], [8.8, -1.5], [-2.4, -7], [3.2, -7.5], [-7.5, -8], [8, -8.5], [-12.5, -4], [12.5, -4], [0.4, -13], [-6, -14], [6.5, -14]];
  spots.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    const w = 2.2 + r() * 0.8, hgt = 1.8 + r() * 2.2, c = cols[i % cols.length];
    const body = mesh(rbox(w, hgt, w, 0.1), std('#ffffff', { map: winTex, color: c })); body.position.y = hgt / 2; g.add(body);
    body.material.map = winTex.clone(); body.material.map.needsUpdate = true; body.material.map.repeat.set(1, Math.round(hgt / 1.2)); body.material.map.wrapT = THREE.RepeatWrapping;
    const roof = mesh(new THREE.ConeGeometry(w * 0.82, 1.1, 4), std(['#e8588a', '#8464c4', '#f39a5d', '#468cd6'][i % 4])); roof.rotation.y = Math.PI / 4; roof.position.y = hgt + 0.55; g.add(roof);
    houses.push({ g, ph: r() * 6.28, d: Math.hypot(x, z) });
  });
  for (let i = 0; i < 14; i++) {   // 小树
    const a = i * 2.1, rr = 6 + (i % 4) * 3.2, t = new THREE.Group(); t.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr * 0.8 + 1); town.add(t);
    const tr = box(0.25, 0.8, 0.25, '#b98252', 0.04); tr.position.y = 0.4; t.add(tr);
    const cr = box(1.0, 1.0, 1.0, i % 2 ? '#5aae73' : '#74c482', 0.2); cr.position.y = 1.2; t.add(cr);
    houses.push({ g: t, ph: i * 1.3, d: rr });
  }
  // 我家: 粉色平顶房, 猫睡在屋顶上
  const home = new THREE.Group(); town.add(home);
  const hb = box(3.4, 2.6, 3.0, '#ffc2d6', 0.1); hb.position.y = 1.3; home.add(hb);
  const rf = box(3.7, 0.2, 3.3, '#e8588a', 0.06); rf.position.y = 2.7; home.add(rf);
  homeWin = box(1.4, 1.0, 0.06, '#8fc6f5', 0.03); homeWin.position.set(-0.7, 1.5, 1.52); home.add(homeWin);
  const door = box(0.7, 1.2, 0.06, '#b98252', 0.03); door.position.set(0.9, 0.6, 1.52); home.add(door);
  houses.push({ g: home, ph: 0, d: 0, home: true });
}
const roofBed = makeBed(); roofBed.position.set(0, 2.8, 0.2); town.add(roofBed);

// 声波圈 (精灵, 永远面向镜头)
const ringTex = canvasTex(256, 256, (g) => {
  g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke();
  g.lineWidth = 5; g.globalAlpha = 0.6; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke();
});
const RINGC = ['#ffffff', '#ffd1e3', '#ffe98f', '#bfe6ff'];
const rings = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: RINGC[i % 4], transparent: true, depthWrite: false })); scene.add(s); rings.push(s); }
function waves(gt, pos, level, maxS, op = 1) {   // level 1..7: 圈数、速度、大小一起涨
  const n = Math.min(16, 3 + level * 2), speed = 0.55 + level * 0.12;
  rings.forEach((s, i) => {
    s.visible = i < n; if (!s.visible) return;
    const u = (gt * speed + i / n) % 1;
    s.position.copy(pos); s.scale.setScalar(0.2 + u * maxS);
    s.material.opacity = op * 0.85 * Math.sin(Math.PI * u) * (0.5 + 0.5 * Math.min(1, level / 3));
  });
}

const cat = makeCat(); scene.add(cat.root);
const person = makeGirl('F'); scene.add(person.root);   // 主人: 低麻花辫 · 波点开衫 + 格纹裙
{ const up = person.update; person.update = (t, o) => { person.root.visible = true; up(t, o); }; }
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageBed = makeBed(); stageBed.scale.setScalar(1.05); scene.add(stageBed);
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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// 猫头上飘的 Zzz 和 “呼噜~”
function sleepFX(gt, level, scale = 1) {
  const [hx, hy] = proj(cat.headPivot, [0.3, 1.2, 0.2]);
  for (let i = 0; i < 3; i++) {
    const u = (gt * 0.45 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * u);
    txt('Z', hx + 40 + u * 90 * scale + 14 * Math.sin(gt * 3 + i), hy - u * 170 * scale, (30 + 28 * u) * scale, '#ffffff', LAV, 8);
  }
  ctx.globalAlpha = 1;
  if (!level) return;
  const words = ['呼噜~', '咕噜噜', '呼噜呼噜', '噜~'];
  const n = Math.min(6, 1 + level);
  for (let i = 0; i < n; i++) {
    const u = (gt * (0.5 + level * 0.06) + i / n) % 1, a = i * 2.4 + 0.6;
    const R = (120 + u * (180 + level * 40)) * scale;
    const [cx, cy] = proj(cat.root, [0, 0.9, 0]);
    ctx.globalAlpha = Math.sin(Math.PI * u);
    txt(words[i % 4], cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.7 - 60, (34 + level * 6) * (0.7 + 0.4 * u) * scale, '#ffe14a', '#a2285e', 8);
  }
  ctx.globalAlpha = 1;
}
let prevDb = 0;
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , like, side] = sc;
  if (!like) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / 0.8))));
  const x = 34, y = 520;
  txt('呼噜音量', x, y, 46, '#fff', INK, 8, 'left');
  txt('P U R R   M E T E R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('分贝', x + w + 10, y + 128, 40, '#fff', INK, 8, 'left');
  // 音量条
  const bars = Math.round(v / 85 * 10);
  for (let k = 0; k < 10; k++) {
    ctx.fillStyle = k < bars ? (k < 4 ? '#7fe0a8' : k < 7 ? '#ffd34d' : '#ff5d7a') : 'rgba(255,255,255,0.35)';
    const hh = 14 + k * 3 + (k < bars ? 4 * Math.sin(lt * 20 + k) : 0);
    ctx.beginPath(); ctx.roundRect(x + k * 26, y + 200 - hh, 18, hh, 4); ctx.fill();
  }
  [`像: ${like}`, `副作用: ${side}`].forEach((l, i) => txt(l, x, y + 240 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 326, 270, 48, 24); ctx.fill();
  txt(isBack ? '刚刚好' : '+10分贝≈响一倍', x + 135, y + 351, 28, '#fff');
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
  const start = STARTS[IDX.p6] + 1.5, end = STARTS[IDX.how] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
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
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const BED_Y = 0.28;

function sleepCat(gt, lt, level, extra = {}) {   // 猫蜷在窝里睡觉 + 呼噜震动
  cat.update(gt, { sleep: true, eyes: 'sleep', pitch: 0.22, tilt: 0.18 + 0.05 * Math.sin(gt * 0.7), yaw: -0.1, dropY: -0.2 + (extra.dropY || 0), purr: level, ears: 0.15, ...extra });
}

function setup(name, lt, dur, gt) {
  const lv = LEVEL[name] || 0;
  room.visible = true; town.visible = false; stage.visible = false; stageBed.visible = false; roofBed.visible = false;
  cat.root.visible = false; person.root.visible = false;
  rings.forEach(s => s.visible = false); hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, BED_Y, 0.6); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  room.position.set(0, 0, 0); framePivot.rotation.z = 0.02 * Math.sin(gt * 1.3);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; camera.fov = 30;
  setSky('#79b6f0', '#cfe6fb');
  // 震动强度随音量: 球蹦、桌上东西抖、水杯波纹
  const shakeA = lv >= 2 && name !== 'back' ? (lv - 1) / 6 : 0;
  balls.forEach((b, i) => { b.position.y = b.geometry.parameters.radius + (0.03 + shakeA * 0.5) * Math.abs(Math.sin(gt * (5 + i) + i)); });
  fruit.position.y = 0.96 + shakeA * 0.08 * Math.abs(Math.sin(gt * 9)); fruit.rotation.y = shakeA * 0.3 * Math.sin(gt * 7);
  cup.position.x = -0.1 + shakeA * 0.02 * Math.sin(gt * 61);
  ripples.forEach((r_, i) => { const u = (gt * (0.8 + lv * 0.3) + i / 3) % 1; r_.visible = lv >= 2 && name !== 'back'; r_.scale.setScalar(0.02 + u * 0.13); r_.material.opacity = 0.9 * (1 - u); });
  drawTV(gt);
  const catWave = () => waves(gt, new THREE.Vector3(0, BED_Y + 0.9, 0.7), lv, 1.4 + lv * 0.35);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      cat.root.position.y = BED_Y + drop(lt) * 0.6;
      sleepCat(gt, lt, 0);
      person.root.position.set(-1.7, 0, 0.2); person.root.rotation.y = 0.5; person.update(lt, { wave: true });
      camPos = [0.2, 2.6, 12]; camTgt = [-0.2, 1.4, 0];
      break;
    }
    case 'p1': {
      cat.root.position.y = BED_Y + drop(lt) * 0.4;
      sleepCat(gt, lt, 1); catWave();
      person.root.position.set(-1.7, 0, 0.3); person.root.rotation.y = 0.55; person.update(lt, { headYaw: 0.4 });
      camPos = [1.4, 2.6, 10]; camTgt = [-0.4, 1.2, 0.5];
      L(() => sleepFX(gt, 1));
      L(() => { const [x, y] = proj(person.root, [0, 3.45, 0]); pop('好治愈~', x, y, 56, PINK, lt - 1.5); });
      break;
    }
    case 'p2': {
      sleepCat(gt, lt, 2); catWave();
      camPos = [3.4, 2.1, 6.2]; camTgt = [1.2, 0.9, 0.9];
      L(() => sleepFX(gt, 2, 0.8));
      L(() => { const [x, y] = proj(cup, [0, 0.4, 0]); pill('水杯起波纹', clamp(x, 200, 880), y - 40, 42, SKY, '#fff', lt - 1.0); });
      break;
    }
    case 'p3': {
      sleepCat(gt, lt, 3); catWave();
      framePivot.rotation.z = lerp(0, -0.28, smooth((lt - 0.6) / 0.8)) + 0.08 * Math.sin(gt * 13);
      camPos = [1.6, 2.4, 11]; camTgt = [-0.5, 1.8, -1.0]; camera.fov = 36;
      L(() => sleepFX(gt, 3, 0.8));
      L(() => { const [x, y] = proj(framePivot, [0, 0.15, 0]); pop('歪了！', x + 40, y - 30, 70, LAV, lt - 1.2); });
      break;
    }
    case 'p4': {
      sleepCat(gt, lt, 4); catWave();
      person.root.position.set(-1.6, 0, 0.9); person.root.rotation.y = 0.9; person.update(lt, { blow: true, shock: true, headYaw: 0.2 });
      camPos = [0.6, 2.5, 10.5]; camTgt = [-0.8, 1.5, 0.6];
      L(() => sleepFX(gt, 4, 0.8));
      L(() => { const [x, y] = proj(person.root, [0, 3.5, 0]); pill('我的刘海！', x, y, 44, PINK, '#fff', lt - 0.9); });
      break;
    }
    case 'p5': {
      sleepCat(gt, lt, 5); catWave();
      room.position.set(0.02 * Math.sin(gt * 47), 0.015 * Math.cos(gt * 53), 0);
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#c9e6ff'), 0.5 + 0.5 * Math.sin(gt * 40)));
      camPos = [1.2, 2.3, 11.5]; camTgt = [0.5, 2.0, -1.5]; camera.fov = 38;
      L(() => sleepFX(gt, 5, 0.8));
      L(() => pop('嗡嗡嗡', 760, 470, 70, SKY, lt - 0.7));
      L(() => pill('吉尼斯: 67.8 分贝', 540, 1280, 44, '#f39a3d', '#fff', lt - 1.4));
      break;
    }
    case 'p6': case 'p7': {
      room.visible = false; town.visible = true; roofBed.visible = true;
      setSky('#6fb2f2', '#d6ecfc');
      const big = name === 'p7', amp = big ? 0.22 : 0.08;
      houses.forEach(h => {
        const k = Math.abs(Math.sin(gt * (big ? 9 : 6) + h.ph - h.d * 0.4));
        h.g.scale.y = 1 + amp * k * (h.home ? 0.5 : 1); h.g.position.y = (big ? 0.25 : 0.08) * k * (h.home ? 0.3 : 1);
        h.g.rotation.z = (big ? 0.05 : 0.02) * Math.sin(gt * 11 + h.ph);
      });
      const roofY = 2.8 * (1 + amp * 0.5 * Math.abs(Math.sin(gt * (big ? 9 : 6)))) + 0.3 * 0;
      roofBed.position.y = roofY; cat.root.position.set(0, roofY + BED_Y, 0.2);
      sleepCat(gt, lt, lv);
      waves(gt, new THREE.Vector3(0, roofY + 1.2, 0.3), big ? 5 : lv, big ? 18 : 9, big ? 0.45 : 0.7);
      if (!big) {
        camPos = [4.5, 5.0, 14]; camTgt = [0, 2.4, 0]; camera.fov = 40;
        L(() => sleepFX(gt, 6, 0.6));
        L(() => { const [x, y] = proj(houses[0].g, [0, 5.5, 0]); pill('隔壁: 谁家在装修？', clamp(x, 260, 820), y, 38, '#ffffff', INK, lt - 0.8); });
        L(() => { const [x, y] = proj(houses[1].g, [0, 5.5, 0]); pill('楼下: 地震了？', clamp(x, 260, 820), y + 70, 38, '#ffffff', INK, lt - 1.5); });
      } else {
        const k = smooth(lt / 2.5);
        camPos = [lerp(4, 0, k), lerp(8, 17, k), lerp(18, 30, k)]; camTgt = [0, 1.5, -2]; camera.fov = 40;
        L(() => sleepFX(gt, 7, 0.5));
        L(() => pop('全城震动！', 540, 420, 100, '#ff3d6e', lt - 0.5));
        L(() => { const [x, y] = proj(cat.root, [0, 2.2, 0]); pill('猫: Zzz…睡得超香', x, y - 30, 40, LAV, '#fff', lt - 1.8); });
      }
      break;
    }
    case 'how': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.position.set(0, 0, 0); cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), eyes: 'happy', yaw: -0.3 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), purr: 2 });
      waves(gt, new THREE.Vector3(0, 1.6, 0.4), 2, 3.5);
      L(() => {   // 喉咙位置的波形
        const [x, y] = proj(cat.headPivot, [0, 0.05, 0.6]);
        ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k <= 60; k++) { const xx = x + 70 + k * 4.5; const yy = y + 26 * Math.sin(k * 0.9 - gt * 25) * Math.sin(Math.PI * k / 60); k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.stroke();
        pill('喉咙', x + 210, y + 70, 36, PINK, '#fff', lt - 0.4);
      });
      ['喉部肌肉一紧一松', '声带附近快速开合', '每秒约 25~150 次', '吸气、呼气都能响']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 112, 40, '#ffffff', INK, lt - 0.5 - i * 0.6)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stageBed.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.position.set(0, BED_Y, 0); cat.root.rotation.y = 0.25 * Math.sin(lt * 0.6);
      sleepCat(gt, lt, 1, { dropY: drop(lt) });
      waves(gt, new THREE.Vector3(0, 1.3, 0.3), 1, 3);
      ['① 放松、有安全感', '② 小猫吃奶时就呼噜，告诉妈妈“我很好”', '③ 也会自我安抚，难受时也可能呼噜', '④ 迷迷糊糊快睡着时最常见']
        .forEach((s, i) => L(() => pill(s, 540, 270 + i * 112, 36, '#ffffff', INK, lt - 0.4 - i * 0.8)));
      L(() => sleepFX(gt, 0, 0.9));
      camPos = [0, 2.0, 9.0]; camTgt = [0, 1.2, 0];
      break;
    }
    case 'back': {
      const w = smooth(lt / 1.2);
      sleepCat(gt, lt, 0.5, { eyes: lt > 1.4 ? 'happy' : 'sleep', pitch: 0.12, yaw: -0.35 * w, tilt: 0.25 });
      waves(gt, new THREE.Vector3(0, BED_Y + 0.9, 0.7), 1, 1.6);
      person.root.position.set(-1.15, 0, 0.9); person.root.rotation.y = 1.0; person.update(lt, { reach: lt > 0.8, headYaw: 0.25 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-0.3 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.8 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe6d6');
      camPos = [0.8, 2.4, 9.5]; camTgt = [-0.5, 1.3, 0.6];
      L(() => sleepFX(gt, 1, 0.8));
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stageBed.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.8); cat.root.position.set(0, BED_Y * 0.8, 0); cat.root.rotation.y = 0.2 * Math.sin(lt * 1.2);
      stageBed.scale.setScalar(0.85);
      sleepCat(gt, lt, 0.5, { eyes: 'happy' });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  if (name !== 'end') stageBed.scale.setScalar(1.05);
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { p5: 0.015, p6: 0.03, p7: 0.08 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.15 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('假如猫的呼噜声', 0, -55, 76, INK); txt('每分钟大一倍', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('听见呼噜，就是它最安心的时候', 540, 560, 60, '#ffffff', '#c23f74', 12);
    txt('你家猫的呼噜声大吗？', 540, 690, 58, INK, '#ffffff', 10);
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
