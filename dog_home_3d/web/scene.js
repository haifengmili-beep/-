// 横屏《你出门时狗狗在想什么》3D 版 — three.js 场景 + 2D 字幕/花字层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makePerson, makeGirl } from './lib.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();

// ------------------------------------------------------------------ 时间线 (镜头) + 口播字幕
const SHOTS = []; { let a = 0; for (const [name, d] of TL.shots) { SHOTS.push({ name, start: a, dur: d }); a += d; } }
const SHOT = Object.fromEntries(SHOTS.map(s => [s.name, s]));
const SECTIONS = [   // [字幕区间, 段落小标题]
  [0.3, 11.8, null, '你每天出门的那一刻，家里的狗狗到底在想什么？是趴在门口一直等你回来，还是你前脚刚走，它后脚就睡着了？今天我们根据研究，把这件事讲清楚。'],
  [12.4, 37.6, '01  出门前，它就知道了', '其实在你开门之前，狗狗就已经知道你要走了。拿钥匙、换鞋、背包、关灯，这些动作每天都在出门前出现，狗狗很快就会把它们和“你要离开”联系在一起。所以有的狗一看你换鞋就跟到门口，有的会突然变得很安静。它不是会读心，而是记住了你的出门流程。'],
  [38.4, 64.6, '02  门关上以后', '那门关上以后呢？兽医行为学的资料提到，很多狗狗在主人不在家时，大部分时间都在休息和睡觉。剩下的时间，它可能会在家里走一走，闻一闻你的拖鞋和沙发，或者在窗边、门口听听外面的动静。听到熟悉的脚步声或者电梯声，耳朵会马上竖起来。'],
  [65.4, 97.6, '03  它知道你走了多久吗', '很多人好奇，狗狗知不知道你走了多久。瑞典有一项研究，给【12只狗】分别安排独自在家【半小时】、【2小时】和【4小时】，用摄像机记录下来。结果发现，独处期间它们的表现差不多；但主人回来时，分开【2小时】和【4小时】的狗，摇尾巴更多、更兴奋，比只分开【半小时】的明显热情。不过研究者也说，还不能确定狗狗是真的“知道”时间长短。'],
  [98.4, 134.6, '04  这些不是想你，是焦虑', '大部分狗狗能平静地独处，但也有一部分狗狗一个人在家会很痛苦。如果你家狗狗只在你不在的时候出现这些情况，比如在门口和窗边抓咬，一直叫或者嚎，已经学会定点的狗在家里乱尿，来回走、喘气、流口水，而且往往在你出门后【半小时】之内就开始，那就不只是“想你”了，可能是分离相关的问题。建议先用手机录下出门后半小时到一小时的画面，再带着视频去找兽医或者行为训练师。千万不要回家后打骂它，那只会让它更怕你离开。'],
  [135.4, 169.6, '05  怎么让它独处更轻松', '对于大多数狗狗，这几件事可以让独处更轻松。出门前带它遛一遛、消耗一下体力；出门和回家都平静一点，不要搞得像生离死别；平时多练练拿钥匙、换鞋但不出门，让这些动作不再那么紧张。再给它找点事做，比如漏食玩具，把一部分狗粮放进去，让它用鼻子和爪子慢慢把食物弄出来，又能闻又能动脑。不过要提醒一下，如果你的狗一个人在家时连零食都不碰，这本身就说明它可能太紧张了，更需要找专业的人看看。'],
  [170.3, 178.6, null, '你家狗狗在你出门时是什么反应？是送你到门口，还是连头都不抬？评论区告诉我，关注我，一起读懂狗狗。'],
];
// 切成单行 ≤18 字的字幕, 按字数分配时间
const vis = s => s.replace(/[【】]/g, '').length;
const SUBS = [];
for (const [a, b, , text] of SECTIONS) {
  const clauses = text.match(/[^，。？！；：、]+[，。？！；：、]?/g);
  const chunks = []; let cur = '';
  for (const c of clauses) {
    if (cur && vis(cur + c.replace(/[，。；：、]$/, '')) > 18) { chunks.push(cur); cur = ''; }
    cur += c;
    if (/[。？！]$/.test(c)) { chunks.push(cur); cur = ''; }
  }
  if (cur) chunks.push(cur);
  const out = [];
  for (let c of chunks) {   // 太长的从中间劈开
    c = c.replace(/[，。；：、]$/, '');
    if (vis(c) > 18) { let k = Math.ceil(c.length / 2); while (/[“【]/.test(c[k - 1]) || /[”】]/.test(c[k])) k--; out.push(c.slice(0, k), c.slice(k)); } else out.push(c);
  }
  const tot = out.reduce((s, c) => s + vis(c) + 1.5, 0);
  let t = a;
  for (const c of out) { const d = (b - a) * (vis(c) + 1.5) / tot; SUBS.push([t, t + d - 0.08, c]); t += d; }
}
const DANMAKU = ['回来啦！', '尾巴要摇断了', '我家的也这样', '哈哈哈哈', '狗：你终于回来了', '2小时=一辈子', '想你想你想你', '+1', '好暖', '泪目', '摇成螺旋桨'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8476a', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -10; c.right = 10; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 50; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家: 玄关 (门/鞋柜/钥匙/开关/背包) + 客厅 (窗/沙发/狗窝/拖鞋)
const home = new THREE.Group(); scene.add(home);
const DOOR = { x: -4.5, hinge: -5.15 };
const keysGroup = new THREE.Group(), toggle = new THREE.Group(), bagPivot = new THREE.Group(), doorPivot = new THREE.Group();
const shoeL = new THREE.Group(), shoeR = new THREE.Group();
let curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 3);
  const floor = mesh(new THREE.PlaneGeometry(20, 14), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 2; home.add(floor);
  const wallMat = std('#f2a7c3'), sideMat = std('#b99ae6');
  const seg = (w, h, x, y) => { const m = mesh(new THREE.PlaneGeometry(w, h), wallMat, false, true); m.position.set(x, y, -4); home.add(m); };
  seg(3.85, 6, -7.075, 3); seg(12.85, 6, 2.575, 3); seg(1.3, 3.4, DOOR.x, 4.3);
  for (const sx of [-1, 1]) { const s = mesh(new THREE.PlaneGeometry(14, 6), sideMat, false, true); s.rotation.y = -sx * Math.PI / 2; s.position.set(sx * 9, 3, 3); home.add(s); }
  // 踢脚线
  const skirt = box(18, 0.16, 0.06, '#ffffff', 0.02); skirt.position.set(0, 0.08, -3.97); home.add(skirt);
  // 门外楼道
  const hall = mesh(new THREE.PlaneGeometry(3, 3), std('#e8d3c0'), false, true); hall.rotation.x = -Math.PI / 2; hall.position.set(DOOR.x, 0.001, -5.5); home.add(hall);
  const hallBack = mesh(new THREE.PlaneGeometry(3, 3), std('#fff0d6'), false, true); hallBack.position.set(DOOR.x, 1.5, -6.6); home.add(hallBack);
  for (const sx of [-1, 1]) { const s = mesh(new THREE.PlaneGeometry(2.6, 3), std('#f6dcc0'), false, true); s.rotation.y = -sx * Math.PI / 2; s.position.set(DOOR.x + sx * 0.66, 1.5, -5.3); home.add(s); }
  // 门框 + 门 (铰链在左)
  for (const [w, h, x, y] of [[0.14, 2.72, DOOR.x - 0.72, 1.36], [0.14, 2.72, DOOR.x + 0.72, 1.36], [1.58, 0.14, DOOR.x, 2.67]]) { const f = box(w, h, 0.2, '#ffffff', 0.03); f.position.set(x, y, -3.95); home.add(f); }
  doorPivot.position.set(DOOR.hinge, 0, -4); home.add(doorPivot);
  const panel = box(1.3, 2.58, 0.1, '#c98d63', 0.03); panel.position.set(0.65, 1.29, 0); doorPivot.add(panel);
  for (const y of [0.75, 1.85]) { const p = box(0.9, 0.8, 0.04, '#d9a079', 0.03); p.position.set(0.65, y, 0.06); doorPivot.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 16, 12), std('#f2c14e', { metalness: 0.5, roughness: 0.35 })); knob.position.set(1.12, 1.25, 0.12); doorPivot.add(knob);
  const mat_ = box(1.5, 0.03, 0.7, '#9fd3c7', 0.01); mat_.position.set(DOOR.x, 0.015, -3.35); home.add(mat_);
  // 鞋柜 + 钥匙挂钩
  const cab = box(1.3, 0.9, 0.55, '#a98ad8', 0.05); cab.position.set(-2.8, 0.45, -3.7); home.add(cab);
  for (const x of [-3.12, -2.48]) { const k = box(0.08, 0.08, 0.04, '#f2c14e', 0.02); k.position.set(x, 0.62, -3.41); home.add(k); }
  const hookBar = box(0.6, 0.08, 0.06, '#ffffff', 0.02); hookBar.position.set(-2.8, 1.95, -3.96); home.add(hookBar);
  keysGroup.position.set(-2.8, 1.9, -3.88); home.add(keysGroup);
  {
    const ring = mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 20), std('#d7d7e0', { metalness: 0.6, roughness: 0.3 })); ring.position.y = -0.06; keysGroup.add(ring);
    const keyCols = ['#f2c14e', '#c9ccd8', '#ff8fb0'];
    keyCols.forEach((c, i) => {
      const k = new THREE.Group(); k.position.y = -0.1; k.rotation.z = (i - 1) * 0.45; keysGroup.add(k);
      const head = box(0.1, 0.1, 0.025, c, 0.02); head.position.y = -0.06; k.add(head);
      const blade = box(0.035, 0.2, 0.02, c, 0.008); blade.position.y = -0.2; k.add(blade);
      const tooth = box(0.04, 0.03, 0.02, c, 0.005); tooth.position.set(0.03, -0.26, 0); k.add(tooth);
    });
  }
  // 开关
  const plate = box(0.24, 0.34, 0.03, '#ffffff', 0.02); plate.position.set(-3.45, 1.45, -3.97); home.add(plate);
  toggle.position.set(-3.45, 1.45, -3.95); home.add(toggle);
  { const tg = box(0.08, 0.14, 0.05, '#f0e6ee', 0.02); tg.position.z = 0.02; toggle.add(tg); }
  // 背包 (挂在门左边)
  const hook2 = box(0.1, 0.1, 0.12, '#ffffff', 0.03); hook2.position.set(-6.1, 1.82, -3.92); home.add(hook2);
  bagPivot.position.set(-6.1, 1.78, -3.85); home.add(bagPivot);
  {
    const b = box(0.66, 0.78, 0.32, '#ff8a6b', 0.12); b.position.set(0, -0.5, 0.06); bagPivot.add(b);
    const pk = box(0.46, 0.32, 0.12, '#ffb08f', 0.06); pk.position.set(0, -0.66, 0.24); bagPivot.add(pk);
    const zip = box(0.36, 0.03, 0.03, '#ffffff', 0.01); zip.position.set(0, -0.56, 0.31); bagPivot.add(zip);
    for (const sx of [-1, 1]) { const s = box(0.08, 0.6, 0.05, '#e0664b', 0.02); s.position.set(sx * 0.2, -0.42, -0.12); bagPivot.add(s); }
    const loop = box(0.16, 0.12, 0.04, '#e0664b', 0.02); loop.position.set(0, -0.08, 0); bagPivot.add(loop);
  }
  // 主人的运动鞋
  for (const [g, x] of [[shoeL, -3.95], [shoeR, -3.6]]) {
    g.position.set(x, 0, -2.95); home.add(g);
    const sole = box(0.26, 0.07, 0.56, '#ffffff', 0.03); sole.position.y = 0.035; g.add(sole);
    const up = box(0.24, 0.2, 0.42, '#7fb2f0', 0.08); up.position.set(0, 0.16, -0.06); g.add(up);
    const toe = box(0.22, 0.12, 0.16, '#7fb2f0', 0.06); toe.position.set(0, 0.11, 0.18); g.add(toe);
    for (let i = 0; i < 3; i++) { const l = box(0.14, 0.02, 0.03, '#ffffff', 0.01); l.position.set(0, 0.24 - i * 0.03, 0.04 + i * 0.05); g.add(l); }
  }
  // 窗 + 窗外小城
  const skyline = canvasTex(512, 340, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 80 + r() * 170; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(2.3, 2.55, -3.98); home.add(glass);
  for (const [w, h, x, y] of [[3.3, 0.16, 2.3, 3.55], [3.4, 0.2, 2.3, 1.55], [0.16, 2.1, 0.7, 2.55], [0.16, 2.1, 3.9, 2.55], [0.1, 1.9, 2.3, 2.55]]) {
    const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.92); home.add(f);
  }
  const sill = box(3.5, 0.1, 0.4, '#ffffff', 0.03); sill.position.set(2.3, 1.48, -3.8); home.add(sill);
  for (const x of [0.35, 4.25]) {
    const c = mesh(new THREE.PlaneGeometry(0.8, 2.5, 6, 8), std('#ec86ad', { side: THREE.DoubleSide }), false, false);
    c.position.set(x, 2.45, -3.85); home.add(c); curtains.push({ m: c, base: c.geometry.attributes.position.array.slice() });
  }
  // 沙发
  const sofa = new THREE.Group(); sofa.position.set(5.6, 0, -3.0); home.add(sofa);
  { const b = box(3.2, 0.55, 1.2, '#8fc3e8', 0.1); b.position.y = 0.4; sofa.add(b);
    const bk = box(3.2, 0.9, 0.3, '#8fc3e8', 0.1); bk.position.set(0, 0.95, -0.45); sofa.add(bk);
    for (const sx of [-1, 1]) { const a = box(0.3, 0.75, 1.2, '#7ab3dd', 0.1); a.position.set(sx * 1.6, 0.55, 0); sofa.add(a); }
    for (const [x, c] of [[-0.75, '#ffb3cc'], [0.75, '#ffe08a']]) { const p = box(0.62, 0.5, 0.2, c, 0.1); p.position.set(x, 0.95, -0.22); p.rotation.x = -0.2; sofa.add(p); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = box(0.1, 0.14, 0.1, '#b98252', 0.02); l.position.set(sx * 1.5, 0.07, sz * 0.5); sofa.add(l); } }
  // 狗窝
  const bed = new THREE.Group(); bed.position.set(1.0, 0, -1.6); home.add(bed);
  { const base = mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.14, 40), std('#fff1dc')); base.position.y = 0.07; bed.add(base);
    const rim = mesh(new THREE.TorusGeometry(1.02, 0.22, 14, 40), std('#f59a8a')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.2; rim.scale.z = 1.3; bed.add(rim);
    const bone = new THREE.Group(); bone.position.set(0.85, 0.08, 0.75); bone.rotation.y = 0.6; bed.add(bone);
    const bb = box(0.36, 0.08, 0.08, '#ffffff', 0.03); bone.add(bb);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#ffffff')); k.position.set(sx * 0.18, 0, sz * 0.05); bone.add(k); } }
  // 拖鞋
  for (const [x, ry] of [[3.05, 0.2], [3.45, -0.1]]) {
    const s = box(0.3, 0.1, 0.6, '#ffc2d6', 0.05); s.position.set(x, 0.05, -1.1); s.rotation.y = ry; home.add(s);
    const strap = box(0.32, 0.1, 0.2, '#ff9fc2', 0.05); strap.position.set(x + 0.04 * ry, 0.12, -0.92); strap.rotation.y = ry; home.add(strap);
    const pom = mesh(new THREE.SphereGeometry(0.07, 10, 8), std('#ffffff')); pom.position.set(x + 0.08 * ry, 0.19, -0.9); home.add(pom);
  }
  const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(2.2, 0.015, -0.6); home.add(rug);
  // 绿植 + 小边几
  const pot = box(0.55, 0.6, 0.55, '#ec8a74', 0.06); pot.position.set(7.8, 0.3, -3.4); home.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.14, 0.9, 0.14, '#5aae73', 0.05); l.position.set(7.66 + i * 0.06, 1.0, -3.4); l.rotation.z = -0.6 + i * 0.24; home.add(l); }
  const lampPole = box(0.08, 1.8, 0.08, '#ffffff', 0.02); lampPole.position.set(-0.6, 0.9, -3.4); home.add(lampPole);
  const shade = mesh(new THREE.CylinderGeometry(0.25, 0.4, 0.4, 20), std('#ffe08a', { emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.4 })); shade.position.set(-0.6, 1.9, -3.4); home.add(shade);
  const lampBase = box(0.4, 0.06, 0.4, '#ffffff', 0.02); lampBase.position.set(-0.6, 0.03, -3.4); home.add(lampBase);
}
// 手机支架 (录像)
const phoneRig = new THREE.Group(); home.add(phoneRig);
const phoneScreen = canvasTex(256, 480, () => {});
function makePhone(withScreen) {
  const g = new THREE.Group();
  const body = box(0.32, 0.6, 0.05, '#2c2740', 0.04); g.add(body);
  if (withScreen) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.54), new THREE.MeshBasicMaterial({ map: phoneScreen })); s.position.z = 0.027; g.add(s); }
  else { const s = box(0.28, 0.54, 0.01, '#9fd3ff', 0.01); s.position.z = 0.025; g.add(s); }
  return g;
}
const rigPhone = makePhone(true);
{
  phoneRig.position.set(3.9, 0, 1.8);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = box(0.04, 1.0, 0.04, '#55506a', 0.01); l.position.set(Math.sin(a) * 0.16, 0.48, Math.cos(a) * 0.16); l.rotation.set(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3); phoneRig.add(l); }
  const hd = box(0.12, 0.1, 0.12, '#55506a', 0.03); hd.position.y = 0.98; phoneRig.add(hd);
  rigPhone.position.set(0, 1.3, 0); rigPhone.rotation.y = 0.75; phoneRig.add(rigPhone);   // 屏幕背对门, 朝向机位
}
function drawPhoneScreen(lt) {
  const g = phoneScreen.userData.g; const w = 256, h = 480;
  g.fillStyle = '#1c1a2a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2a7c3'; g.fillRect(10, 70, w - 20, h - 140);
  g.fillStyle = '#c98d63'; g.fillRect(60, 120, 80, 160);
  g.fillStyle = '#d49a70'; g.fillRect(10, 280, w - 20, h - 350);
  g.fillStyle = '#f4cc96'; g.fillRect(80, 250, 80, 46); g.fillRect(140, 226, 50, 46);
  g.fillStyle = '#1b1218'; g.fillRect(150, 240, 10, 12); g.fillRect(172, 240, 10, 12);
  if ((lt % 1) < 0.6) { g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(34, 38, 12, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.font = `30px ${FONT}`; g.textBaseline = 'middle'; g.fillText('REC', 54, 40);
  const s = 32 * 60 + 10 + Math.floor(lt);
  g.font = `26px ${FONT}`; g.fillText(`00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, 30, h - 36);
  phoneScreen.needsUpdate = true;
}

// ------------------------------------------------------------------ 户外 (草地 + 马卡龙小区 + 云)
const outside = new THREE.Group(); scene.add(outside);
{
  const grass = mesh(new THREE.PlaneGeometry(300, 200), std('#8ccb80'), false, true); grass.rotation.x = -Math.PI / 2; outside.add(grass);
  const road = mesh(new THREE.PlaneGeometry(300, 2.6), std('#e9d9c4'), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 0.8); outside.add(road);
  const winTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,150,200,0.35)'; for (let y = 16; y < h; y += 40) for (let x = 14; x < w; x += 38) g.fillRect(x, y, 22, 26); });
  const cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'];
  const r = rng(21);
  for (let i = 0; i < 22; i++) {
    const h = 3 + r() * 8, w = 2 + r() * 1.6;
    const b = mesh(rbox(w, h, 2, 0.08), new THREE.MeshStandardMaterial({ color: cols[i % 6], roughness: 0.8 }));
    b.position.set(-30 + i * 3.4 + r(), h / 2, -9 - r() * 4); outside.add(b);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.85), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.9, color: '#fff7f2' }));
    win.position.set(0, 0, 1.01); b.add(win);
  }
  for (let i = 0; i < 14; i++) {   // 树
    const tr = new THREE.Group(); tr.position.set(-24 + i * 3.7, 0, -3.2 - (i % 2) * 1.2); outside.add(tr);
    const tk = box(0.25, 1.2, 0.25, '#b98252', 0.04); tk.position.y = 0.6; tr.add(tk);
    const cr = box(1.3, 1.1, 1.3, i % 3 ? '#5fb877' : '#f7a7c4', 0.3); cr.position.y = 1.65; tr.add(cr);
  }
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) { const p = box(1.4 + r(), 0.7 + r() * 0.4, 1.0, '#ffffff', 0.25); p.position.set(k * 0.9, (k % 2) * 0.3, 0); p.castShadow = false; c.add(p); }
    c.position.set(-20 + i * 5 + r() * 2, 7 + r() * 4, -18 - r() * 6); c.userData.sp = 0.3 + r() * 0.5; outside.add(c);
  }
  const petal = ['#f58fb0', '#f7d264', '#b597ec', '#ffffff'];
  for (let i = 0; i < 120; i++) {
    const f = mesh(new THREE.SphereGeometry(0.08, 8, 6), std(petal[i % 4]), false, false);
    f.position.set((r() - 0.5) * 40, 0.06, -1 - r() * 5 + (r() < 0.3 ? 4.5 : 0)); outside.add(f);
  }
}
const clouds = outside.children.filter(c => c.userData.sp);
// 纯色台子 (科普 / 诊室)
const stage = mesh(new THREE.CylinderGeometry(6.5, 6.8, 0.4, 64), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const clinic = new THREE.Group(); scene.add(clinic);
{
  const wall = mesh(new THREE.PlaneGeometry(14, 7), std('#bfe8dc'), false, true); wall.position.set(0, 3, -3); clinic.add(wall);
  const sign = box(1.4, 1.4, 0.1, '#ffffff', 0.2); sign.position.set(2.8, 3.6, -2.9); clinic.add(sign);
  const c1 = box(0.8, 0.26, 0.06, '#e8475f', 0.05), c2 = box(0.26, 0.8, 0.06, '#e8475f', 0.05); c1.position.set(2.8, 3.6, -2.82); c2.position.set(2.8, 3.6, -2.82); clinic.add(c1, c2);
  const tbl = box(2.2, 0.9, 1.0, '#ffffff', 0.06); tbl.position.set(-3.2, 0.45, -1.8); clinic.add(tbl);
  const paw = box(0.9, 0.9, 0.1, '#ffd0de', 0.2); paw.position.set(-2.6, 3.4, -2.9); clinic.add(paw);
}

// ------------------------------------------------------------------ 角色/道具
const dog = makeDog(); scene.add(dog.root);
const dogB = makeDog(); scene.add(dogB.root);
const dogC = makeDog(); scene.add(dogC.root);
const owner = makeGirl(); scene.add(owner.root);
const vet = makePerson({ dress: '#f6f8fc', dressDk: '#c9d3e2', hair: '#3a2e3a', hairHi: '#54455a', shoe: '#7fb2f0', bow: '#7fd3c3', short: true, badge: true, glasses: true }); scene.add(vet.root);
const handPhone = makePhone(false); handPhone.rotation.set(Math.PI / 2, 0, 0); handPhone.position.set(0, -0.05, 0.12); owner.hands[1].add(handPhone);
const handKeys = keysGroup.clone(); handKeys.position.set(0, -0.02, 0.05); owner.hands[1].add(handKeys);
// 漏食玩具 + 狗粮
const toy = new THREE.Group(); scene.add(toy);
const toyTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffd166'; g.fillRect(0, 0, w, h); g.fillStyle = '#b86b3a'; g.beginPath(); g.arc(64, 64, 18, 0, 7); g.fill(); g.fillStyle = '#ffe7a6'; g.fillRect(0, 0, w, 10); });
{ const m = mesh(rbox(0.6, 0.6, 0.6, 0.16), std('#ffffff', { map: toyTex })); toy.add(m); }
const kibble = []; for (let i = 0; i < 12; i++) { const k = mesh(rbox(0.09, 0.07, 0.09, 0.03), std('#b86b3a')); scene.add(k); kibble.push(k); }
// 牵引绳 (小方块串)
const leash = []; for (let i = 0; i < 16; i++) { const b = mesh(rbox(0.06, 0.06, 0.06, 0.02), std('#ff6f9e'), true, false); scene.add(b); leash.push(b); }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const dust = makeSparkles(110, [20, 5, 10], '#fff6e4', 0.7, 7, 0.06); scene.add(dust);
const petals = makeSparkles(70, [20, 8, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 4, y - size * 0.78 + 6, w, size * 1.56, size * 0.78); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 3), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
// 花字卡片: 白底圆角 + 彩色字, 弹出 + 轻浮动
function card(lines, x, y, size, age, col = INK, accent = PINK) {
  if (age < 0) return;
  const k = back(age / 0.4); y += 6 * Math.sin(age * 2.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.4, h = lines.length * size * 1.35 + size * 0.7;
  ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 30); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, 16, h, [30, 0, 0, 30]); ctx.fill();
  lines.forEach((l, i) => txt(l, 6, -h / 2 + size * 0.35 + size * 1.35 * (i + 0.5) + size * 0.05, size, i === 0 ? col : accent));
  ctx.restore();
}
const v3 = new THREE.Vector3();
let OX = 0;
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W + OX, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p); v3.project(camera); return [(v3.x + 1) / 2 * W + OX, (1 - v3.y) / 2 * H]; }

function drawSub(gt) {
  const s = SUBS.find(s => gt >= s[0] && gt < s[1]); if (!s) return;
  const age = gt - s[0];
  const parts = s[2].split(/(【[^】]*】)/).filter(Boolean).map(p => p.startsWith('【') ? [p.slice(1, -1), '#7ff0ff'] : [p, '#ffe14a']);
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  const total = parts.reduce((a, [p]) => a + ctx.measureText(p).width, 0);
  const sc = clamp(0.85 + 0.15 * back(age / 0.25), 0, 1.2);
  ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(sc, sc);
  let x = -total / 2;
  for (const [p, c] of parts) { txt(p, x, 0, fs, c, INK, 13, 'left'); ctx.font = `${fs}px ${FONT}`; x += ctx.measureText(p).width; }
  ctx.restore();
}
function drawSection(gt) {
  for (const [a, , title] of SECTIONS) {
    if (!title) continue;
    const u = gt - a + 0.4; if (u < 0 || u > 2.2) continue;
    const k = u < 1.9 ? back(u / 0.4) : 1 - smooth((u - 1.9) / 0.3);
    ctx.save(); ctx.translate(W / 2, 92); ctx.scale(k, k);
    ctx.font = `52px ${FONT}`; const w = ctx.measureText(title).width + 90;
    ctx.fillStyle = 'rgba(66,38,63,0.25)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 6, -42, w, 92, 46); ctx.fill();
    ctx.fillStyle = LAV; ctx.beginPath(); ctx.roundRect(-w / 2, -48, w, 92, 46); ctx.fill();
    txt(title, 0, -1, 52, '#ffffff');
    ctx.restore();
  }
}
// 左上 HUD: 主人离开计时 + 狗狗状态 + 红色标签
function drawHUD(h, lt) {
  if (!h) return;
  const [label, s0, s1, status, tag, tagCol] = h;
  const secs = lerp(s0, s1, smooth(clamp(lt / 6)));
  const hh = Math.floor(secs / 3600), mm = Math.floor(secs / 60) % 60, ss = Math.floor(secs) % 60;
  const x = 48, y = 70;
  ctx.fillStyle = 'rgba(66,38,63,0.42)'; ctx.beginPath(); ctx.roundRect(x - 20, y - 40, 400, 268, 28); ctx.fill();
  txt(label, x, y, 36, '#fff', null, 0, 'left');
  const ns = 76 * (0.75 + 0.25 * back(lt / 0.4));
  txt(`${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, x, y + 74, ns, '#ffffff', INK, 10, 'left');
  txt(`狗狗：${status}`, x, y + 146, 32, '#fff', INK, 6, 'left');
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
  ctx.fillStyle = tagCol || RED; ctx.beginPath(); ctx.roundRect(x, y + 176, tw, 46, 23); ctx.fill();
  txt(tag, x + tw / 2, y + 200, 30, '#fff');
}
function drawDanmaku(gt) {
  const sh = SHOT.reunion, start = sh.start + 1.5, end = sh.start + sh.dur;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 3), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 40; i++) {
    const t0 = start + (r() * (end - start + 3) - 3), sp = 280 + r() * 160, y = 190 + Math.floor(r() * 5) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每个镜头
function env(kind) {
  home.visible = kind === 'home'; outside.visible = kind === 'out';
  stage.visible = kind === 'void' || kind === 'clinic'; clinic.visible = kind === 'clinic';
  dust.visible = kind === 'home'; petals.visible = kind !== 'home';
}
function setLight(k, tint = '#fff2f6') { hemi.intensity = 1.5 * k; sun.intensity = 2.3 * k; hemi.color.set(tint); }
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
let labels = [];
const L = (fn) => labels.push(fn);
let HUD = null;
const zz = (obj, off, lt, n = 3) => L(() => { const [x, y] = proj(obj, off); for (let i = 0; i < n; i++) { const u = (lt * 0.6 + i / n) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('Z', x + 30 + u * 70 + i * 6, y - u * 110, 40 + i * 12, '#ffffff', LAV, 8); } ctx.globalAlpha = 1; });

function resetActors() {
  for (const o of [dog, dogB, dogC, owner, vet]) { o.root.visible = false; o.root.position.set(0, 0, 0); o.root.rotation.set(0, 0, 0); o.root.scale.setScalar(1); }
  toy.visible = false; kibble.forEach(k => k.visible = false); leash.forEach(b => b.visible = false); hearts.forEach(h => h.visible = false);
  phoneRig.visible = false; handPhone.visible = false; handKeys.visible = false;
  doorPivot.rotation.y = 0; keysGroup.visible = true; keysGroup.position.set(-2.8, 1.9, -3.88); keysGroup.rotation.set(0, 0, 0);
  toggle.rotation.x = -0.3; bagPivot.visible = true; bagPivot.rotation.set(0, 0, 0); bagPivot.position.set(-6.1, 1.78, -3.85);
  shoeL.position.set(-3.95, 0, -2.95); shoeL.rotation.set(0, 0, 0); shoeR.position.set(-3.6, 0, -2.95); shoeR.rotation.set(0, 0, 0);
  sun.position.set(6, 10, 7); sun.target.position.set(0, 0, -1);
  setLight(1); setSky('#79b6f0', '#cfe6fb');
}

// view: null = 全屏, 0/1 = 左右分屏
function setup(name, lt, dur, gt, view) {
  const p = lt / dur;
  resetActors();
  let cam = [0, 2.4, 10], tgt = [0, 1.2, 0], pushK = 0.05;
  const curtainWave = (amp) => curtains.forEach(({ m, base }, ci) => { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const y = base[i * 3 + 1], x = base[i * 3]; pa.array[i * 3 + 2] = base[i * 3 + 2] + (1.25 - y) * amp * (0.6 + 0.4 * Math.sin(gt * 2.2 + y * 2 + x * 4 + ci)); } pa.needsUpdate = true; });
  curtainWave(0.05);
  switch (name) {
    case 'leave': {   // 1. 主人在玄关拿钥匙换鞋, 狗坐在一旁抬头看 (狗在画面左侧)
      env('home');
      owner.root.position.set(-3.3, 0, -2.6); owner.root.rotation.y = -0.5;
      owner.update(gt, { lift: smooth((lt - 1.0) / 0.8), headYaw: -0.25, look: -0.6 });
      keysGroup.visible = lt < 1.4; handKeys.visible = lt >= 1.4; handKeys.rotation.z = 0.3 * Math.sin(gt * 7);
      dog.root.position.set(-5.6, 0, -1.4); dog.root.rotation.y = 0.75;
      dog.update(gt, { dropY: Math.max(0, 1 - bounce(lt / 0.7)) * 3, pitch: -0.35, yaw: 0.35 + 0.15 * Math.sin(lt * 1.5), tilt: 0.2 * Math.sin(lt * 1.1), look: 0.8, lookY: -0.8, perk: 0.4 + 0.3 * Math.sin(lt * 2), tailAmp: 0.25 });
      cam = [-2.6, 2.3, 6.4]; tgt = [-4.2, 1.45, -2.2];
      L(() => card(['你出门时，', '狗狗在想什么？'], 1500, 400, 74, lt - 0.5, INK, ORANGE));
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.3, 0]); pop('?', x, y, 100, LAV, lt - 1.8); });
      break;
    }
    case 'split': {   // 2. 分屏: 左 趴门口等, 右 在窝里睡着
      env('home');
      if (view === 0) {
        dog.root.position.set(-4.4, 0, -2.9); dog.root.rotation.y = 0.35;
        dog.update(gt, { lie: 1, pitch: 0.15, yaw: 0.25 * Math.sin(lt * 0.8), look: -0.5, lookY: -1, perk: 0.5 + 0.4 * Math.max(0, Math.sin(lt * 2.4)), tailAmp: 0.15, tailHz: 0.8 });
        cam = [-2.7, 1.6, 2.6]; tgt = [-4.4, 0.8, -3.0];
        L(() => pill('等你？', 480, 170, 64, ORANGE, '#fff', lt - 0.3));
      } else {
        dog.root.position.set(1.0, 0.12, -1.6); dog.root.rotation.y = 0.85;
        dog.update(gt, { lie: 1, eyes: 'closed', pitch: 0.38, tilt: 0.25, mouth: 'w', tailAmp: 0.03, tailHz: 0.5 });
        cam = [3.0, 1.9, 2.6]; tgt = [1.0, 0.5, -1.6];
        zz(dog.headPivot, [0.3, 1.0, 0], lt);
        L(() => pill('还是睡了？', 1440, 170, 64, LAV, '#fff', lt - 1.2));
      }
      pushK = 0.08;
      break;
    }
    case 'sig_keys': case 'sig_shoe': case 'sig_bag': case 'sig_light': {   // 3. 出门信号特写快切
      env('home');
      const idx = ['sig_keys', 'sig_shoe', 'sig_bag', 'sig_light'].indexOf(name);
      if (name === 'sig_keys') {
        const up = smooth((lt - 1.3) / 0.9);
        keysGroup.position.set(-2.8, 1.9 + up * 0.15, -3.88 + up * 0.2);
        keysGroup.rotation.set(0.1 * Math.sin(lt * 9), 0, (0.25 + up * 0.3) * Math.sin(lt * 8) * Math.exp(-((lt - 1.3) ** 2)) + 0.08 * Math.sin(lt * 3));
        cam = [-2.5, 1.85, -2.75]; tgt = [-2.8, 1.8, -3.96];
        L(() => { const [x, y] = proj(keysGroup, [0.35, -0.1, 0]); pop('叮铃', x, y, 54, ORANGE, lt - 0.6); });
      } else if (name === 'sig_shoe') {
        const u = smooth((lt - 0.6) / 1.0);
        shoeR.position.set(-3.6 + 0.1 * u, 0.35 * Math.sin(Math.PI * u), -2.95 + 0.2 * u); shoeR.rotation.set(-0.5 * Math.sin(Math.PI * u), 0.4 * u, 0);
        cam = [-3.0, 0.55, -1.25]; tgt = [-3.8, 0.2, -2.95];
      } else if (name === 'sig_bag') {
        const u = smooth((lt - 1.0) / 0.9);
        bagPivot.position.set(-6.1, 1.78 + u * 0.6, -3.85 + u * 0.4); bagPivot.rotation.set(0.15 * Math.sin(lt * 6) * (1 - u * 0.5), 0, 0.2 * Math.sin(lt * 4.5));
        cam = [-5.35, 1.45, -1.8]; tgt = [-6.05, 1.25, -3.8];
      } else {
        const off = lt > 1.4;
        toggle.rotation.x = off ? 0.3 : -0.3;
        setLight(off ? 0.62 : 1, off ? '#e6e0ff' : '#fff2f6');
        cam = [-3.15, 1.5, -3.0]; tgt = [-3.45, 1.45, -3.97];
        L(() => { if (off) pop('啪', 1250, 360, 90, LAV, lt - 1.4); });
      }
      pushK = 0.12;
      const items = ['钥匙', '鞋', '包', '关灯'];
      L(() => {
        const k = idx === 0 ? back(lt / 0.4) : 1;
        ctx.save(); ctx.translate(1440, 250); ctx.scale(k, k);
        ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.beginPath(); ctx.roundRect(-400 + 8, -70 + 10, 800, 140, 30); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-400, -70, 800, 140, 30); ctx.fill();
        txt('出门信号', -270, 0, 50, INK);
        items.forEach((s, i) => {
          const on = i <= idx, x = -110 + i * 135, cur = i === idx;
          const sz = cur ? 46 * (0.8 + 0.2 * back(lt / 0.35)) : 42;
          ctx.fillStyle = on ? (cur ? ORANGE : '#f7b289') : '#e8e0ea'; ctx.beginPath(); ctx.roundRect(x - 58, -34, 116, 68, 34); ctx.fill();
          txt(s, x, 2, sz, on ? '#ffffff' : '#b3a7b5');
        });
        ctx.restore();
      });
      L(() => pill(['① 拿钥匙', '② 换鞋', '③ 背包', '④ 关灯'][idx], 360, 860, 60, ORANGE, '#fff', lt - 0.25));
      break;
    }
    case 'follow': {   // 4. 狗耳朵一动, 起身跟到门口 (低机位跟拍)
      env('home');
      owner.root.position.set(-3.9, 0, -2.55); owner.root.rotation.y = 0.9; owner.update(gt, { headYaw: lt > 10 ? -0.5 : 0, look: lt > 10 ? -1 : 0 });
      handKeys.visible = true; handKeys.rotation.z = 0.2 * Math.sin(gt * 5); owner.arms[1].rotation.set(-0.5, 0, 0.1);
      const a = [1.0, -1.6], b = [-3.0, -2.2];
      const w = smooth(clamp((lt - 3.0) / 6.5));
      const pos = [lerp(a[0], b[0], w), lerp(a[1], b[1], w)];
      const lie = lt < 2 ? 1 : 1 - smooth((lt - 2) / 0.8);
      dog.root.position.set(pos[0], lt < 3.5 ? 0.12 * (1 - smooth((lt - 2.8) / 0.6)) : 0, pos[1]);
      dog.root.rotation.y = lt < 2.6 ? 0.6 : lt < 3.2 ? lerp(0.6, face(a, b), smooth((lt - 2.6) / 0.6)) : lt < 9.5 ? face(a, b) : lerp(face(a, b), face(b, [-3.9, -2.55]) + 0.3, smooth((lt - 9.5) / 0.6));
      const walking = lt > 3.0 && lt < 9.6;
      dog.update(gt, { lie, walk: walking ? 1 : 0, perk: lt > 0.8 && lt < 2.5 ? 1 : 0.3, eyes: lt > 0.8 && lt < 2.2 ? 'wide' : 'normal',
        yaw: lt < 2.5 ? -0.8 * smooth((lt - 0.8) / 0.4) : lt > 9.8 ? 0.2 : 0, pitch: lt > 9.8 ? -0.45 : 0, lookY: lt > 9.8 ? -1 : 0, look: lt < 2.5 ? -1 : 0, tailAmp: lt > 9.8 ? 0.5 : 0.3, tailHz: lt > 9.8 ? 3 : 1.6 });
      const dp = dog.root.position;
      cam = [dp.x + 2.4, 1.05, dp.z + 4.6]; tgt = [dp.x - 1.4, 0.9, dp.z - 0.8];
      if (lt < 2.6) { cam = [3.0, 1.3, 2.4]; tgt = [0.9, 0.75, -1.6]; }
      pushK = 0.03;
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.25, 0]); pop('!', x, y, 110, ORANGE, lt - 0.8); });
      L(() => card(['它记住了', '你的出门流程'], 1500, 300, 66, lt - 9.0, INK, PINK));
      L(() => pill('不是会读心', 1500, 520, 44, LAV, '#fff', lt - 10.0));
      break;
    }
    case 'close': {   // 5. 门关上, 屋里安静下来
      env('home');
      const wk = clamp(lt / 1.5);
      owner.root.position.set(DOOR.x + 0.1, 0, lerp(-3.1, -5.4, wk)); owner.root.rotation.y = Math.PI;
      owner.update(gt, { walk: lt < 1.6 ? 1 : 0 }); owner.root.visible = lt < 1.7;
      const shut = smooth(clamp((lt - 1.4) / 1.2));
      doorPivot.rotation.y = -1.35 * (1 - shut) + (lt > 2.6 ? 0.012 * Math.sin((lt - 2.6) * 40) * Math.exp(-(lt - 2.6) * 6) : 0);
      dog.root.position.set(-3.6, 0, -2.0); dog.root.rotation.y = face([-3.6, -2.0], [DOOR.x, -4]);
      const sad = smooth((lt - 2.8) / 1.2);
      dog.update(gt, { lie: smooth((lt - 4.2) / 1.0), earsBack: 0.4 * sad, tailLow: sad > 0.5, tailAmp: 0.3 * (1 - sad) + 0.03, pitch: 0.2 * sad, lookY: -0.6 });
      setLight(lerp(1, 0.72, smooth((lt - 2.6) / 1.5)), '#f4ecff');
      cam = [0.6, 2.7, 6.2]; tgt = [-2.6, 1.2, -2.5]; pushK = 0.03;
      L(() => { if (lt > 2.6) pop('砰', 560, 330, 96, LAV, lt - 2.6); });
      L(() => card(['门关上以后…'], 1460, 330, 70, lt - 3.2, INK, LAV));
      HUD = ['主人离开', 0, lt > 2.8 ? 20 : 0, '在门口发呆', '独自在家'];
      break;
    }
    case 'sleep': {   // 6. 趴下、打哈欠、睡着
      env('home'); setLight(0.8, '#fbeeff');
      dog.root.position.set(1.0, 0.12, -1.6);
      dog.root.rotation.y = lt < 1.6 ? 0.85 + Math.PI * 2 * smooth(lt / 1.6) : 0.85;
      const yawn = lt > 3.4 && lt < 5.0, sleep = lt > 5.6;
      dog.update(gt, { lie: smooth((lt - 1.5) / 0.9), walk: lt < 1.5 ? 1 : 0, mouth: yawn ? 'o' : 'w', eyes: yawn || sleep ? 'closed' : 'normal',
        pitch: yawn ? -0.3 : sleep ? 0.38 * smooth((lt - 5.6) / 1) : 0.05, tilt: sleep ? 0.25 : 0, tailAmp: sleep ? 0.03 : 0.12, tailHz: 0.7 });
      cam = [3.3, 1.9, 2.9]; tgt = [0.9, 0.6, -1.6]; pushK = 0.22;
      if (sleep) zz(dog.headPivot, [0.3, 1.0, 0], lt);
      L(() => { if (yawn) { const [x, y] = proj(dog.headPivot, [0.7, 1.0, 0.5]); pop('哈～欠', x + 60, y, 52, LAV, lt - 3.5); } });
      L(() => card(['很多狗', '大部分时间在休息'], 1500, 330, 62, lt - 0.6, INK, LAV));
      HUD = ['主人离开', 30, 5400, lt > 5.6 ? '睡觉中' : '准备睡觉', '独自在家'];
      break;
    }
    case 'sniff': {   // 7a. 闻主人的拖鞋
      env('home'); setLight(0.85);
      dog.root.position.set(2.15, 0, -0.95); dog.root.rotation.y = 1.45;
      dog.update(gt, { pitch: 0.42, sniff: true, yaw: 0.15 * Math.sin(lt * 1.7), eyes: (lt % 2) < 1 ? 'closed' : 'normal', tailAmp: 0.35, tailHz: 1.4, perk: 0.2 });
      cam = [4.7, 1.5, 2.0]; tgt = [2.8, 0.55, -1.0]; pushK = 0.1;
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.3, 1.1]); for (let i = 0; i < 3; i++) { const u = (lt * 1.4 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('~', x + 40 + u * 60, y - 20 - i * 26, 50, '#ffffff', LAV, 6); } ctx.globalAlpha = 1; });
      L(() => pill('闻一闻：有你的味道', 1460, 250, 56, PINK, '#fff', lt - 0.5));
      HUD = ['主人离开', 5400, 5700, '闻拖鞋', '独自在家'];
      break;
    }
    case 'window': {   // 7b. 窗边听动静, 耳朵竖起来
      env('home'); setLight(0.85);
      dog.root.position.set(2.2, 0, -2.85); dog.root.rotation.y = Math.PI - 0.25;
      const hear = lt > 1.6;
      dog.update(gt, { perk: hear ? 1 : 0.2, yaw: hear ? -1.2 * smooth((lt - 1.6) / 0.4) : 0.1 * Math.sin(lt), pitch: -0.15, eyes: hear ? 'wide' : 'normal', look: hear ? 1 : 0, tailAmp: hear ? 0.5 : 0.2, tailHz: hear ? 2.6 : 1.2 });
      cam = [5.8, 1.9, 0.7]; tgt = [2.3, 1.1, -2.8]; pushK = 0.1;
      L(() => { for (let i = 0; i < 3; i++) pop('嗒', 260 + i * 110, 420 - i * 40, 56, ORANGE, lt - 1.4 - i * 0.35); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.35, 0]); pop('!', x, y, 100, ORANGE, lt - 1.7); });
      L(() => pill('听一听：是你回来了吗？', 1460, 250, 56, SKY, '#fff', lt - 0.4));
      HUD = ['主人离开', 5700, 7800, hear ? '竖起耳朵' : '在窗边', '独自在家'];
      break;
    }
    case 'study': {   // 8. 瑞典研究示意: 三只狗在左, 时间条在右
      env('void'); setSky('#a98ae0', '#d8c6f6'); stage.material.color.set('#c7b2f0'); setLight(1.05);
      [dog, dogB, dogC].forEach((d, i) => {
        d.root.position.set(-4.6 + i * 1.45, 0, 0.4 - i * 0.2); d.root.rotation.y = 0.35;
        d.update(gt + i * 0.7, { lie: 1, dropY: Math.max(0, 1 - bounce((lt - i * 0.25) / 0.7)) * 3, eyes: (lt + i) % 4 < 2 ? 'normal' : 'closed', pitch: 0.15, tailAmp: 0.08, tailHz: 0.8 });
      });
      cam = [-1.0, 2.3, 9.4]; tgt = [-1.0, 1.0, 0]; pushK = 0.04;
      const hrs = ['半小时', '2小时', '4小时'], vals = [0.5, 2, 4], cols = ['#7fd3c3', '#7fb2f0', '#ff8fb0'];
      [dog, dogB, dogC].forEach((d, i) => L(() => { const [x, y] = proj(d.root, [0, 2.1, 0]); pill(hrs[i], x, y, 40, cols[i], '#fff', lt - 0.8 - i * 0.3); }));
      L(() => {
        const a = lt - 0.3; if (a < 0) return;
        const k = back(a / 0.45), x0 = 1120, y0 = 220;
        ctx.save(); ctx.translate(x0 + 330, y0 + 210); ctx.scale(k, k); ctx.translate(-330, -210);
        ctx.fillStyle = 'rgba(66,38,63,0.2)'; ctx.beginPath(); ctx.roundRect(8, 10, 680, 470, 34); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(0, 0, 680, 470, 34); ctx.fill();
        txt('瑞典研究', 40, 58, 50, INK, null, 0, 'left');
        txt('12只狗 · 分别独自在家', 268, 60, 34, LAV, null, 0, 'left');
        vals.forEach((v, i) => {
          const g = smooth(clamp((lt - 1.2 - i * 0.6) / 1.2)), y = 150 + i * 92, len = 440 * v / 4 * g;
          txt(hrs[i], 40, y, 36, INK, null, 0, 'left');
          ctx.fillStyle = '#f1ebf5'; ctx.beginPath(); ctx.roundRect(170, y - 22, 440, 44, 22); ctx.fill();
          ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.roundRect(170, y - 22, Math.max(44, len), 44, 22); ctx.fill();
          if (g > 0.95) txt(v === 0.5 ? '0.5h' : v + 'h', 170 + Math.max(44, len) + 12, y, 30, INK, null, 0, 'left');
        });
        if (lt > 5.5) { ctx.globalAlpha = smooth((lt - 5.5) / 0.4); txt('用摄像机记录 → 独处时表现差不多', 340, 425, 34, MINT); ctx.globalAlpha = 1; }
        ctx.restore();
      });
      L(() => { const [x, y] = proj(dogB.root, [0, 2.9, 0]); if (lt > 1.5) { ctx.save(); ctx.translate(x, y - 30); const k = back((lt - 1.5) / 0.4); ctx.scale(k, k); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.moveTo(0, 0); const a = lt * 2.5; ctx.lineTo(24 * Math.sin(a), -24 * Math.cos(a)); ctx.stroke(); ctx.restore(); } });
      break;
    }
    case 'reunion': {   // 9. 左右对比: 分开半小时 vs 2小时以上
      env('home');
      const opn = smooth(clamp(lt / 0.9));
      doorPivot.rotation.y = -1.35 * opn;
      owner.root.position.set(DOOR.x + 0.1, 0, lerp(-5.2, -3.0, smooth(clamp((lt - 0.4) / 1.6)))); owner.root.rotation.y = 0;
      const big = view === 1;
      owner.update(gt, { walk: lt > 0.4 && lt < 2.0 ? 1 : 0, reach: big && lt > 2.4, wave: !big && lt > 2.4, waveHz: 4, shock: big && lt > 2.2 && lt < 3.2 });
      dog.root.position.set(DOOR.x + 1.3, 0, -2.2); dog.root.rotation.y = -1.3 + (big ? 0.15 * Math.sin(lt * 6) : 0);
      if (big) dog.update(gt, { hop: lt > 1.6 ? 1 : 0, eyes: 'happy', mouth: 'pant', perk: 0.8, tailAmp: 0.75, tailHz: 5.5, yaw: 0.2 * Math.sin(lt * 7), pitch: -0.35 });
      else dog.update(gt, { eyes: lt > 2 ? 'happy' : 'normal', perk: 0.4, tailAmp: 0.3, tailHz: 1.6, pitch: -0.3, lookY: -1 });
      if (big) hearts.forEach((h, i) => { h.visible = lt > 1.8; const u = (lt * 0.45 + i / 14) % 1; h.position.set(DOOR.x + 1.2 + Math.sin(i * 2.1) * 1.2 + 0.15 * Math.sin(lt * 2 + i), 0.8 + u * 2.6, -2.2 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      cam = [0.0, 2.1, 3.6]; tgt = [-3.9, 1.3, -2.6]; pushK = 0.06;
      L(() => pill(big ? '分开 2～4 小时' : '分开半小时', big ? 1440 : 480, 130, 54, big ? PINK : SKY, '#fff', lt - 0.3));
      if (big) L(() => pop('嗷呜～', 1700, 380, 62, PINK, lt - 1.9));
      break;
    }
    case 'scratch': {   // 10. 在门口抓门、对着门叫
      env('home'); setLight(0.66, '#dcdcff');
      dog.root.position.set(DOOR.x + 0.2, 0, -3.15); dog.root.rotation.y = Math.PI + 0.45;
      const barks = [1.4, 2.0, 4.6, 5.2, 7.8, 9.6, 10.2];
      const bk = barks.find(b => lt > b && lt < b + 0.35);
      const scr = (lt % 4.6) < 2.6;
      dog.update(gt, { scratch: scr ? 1 : 0, mouth: bk !== undefined ? 'bark' : 'flat', eyes: 'worried', earsBack: 0.5, tailLow: true, tailAmp: 0.15, tailHz: 2.5, yaw: bk !== undefined ? -0.6 : -0.3, pitch: -0.3 });
      cam = [-1.5, 1.6, -1.3]; tgt = [-4.4, 1.0, -3.4]; pushK = 0.06;
      L(() => barks.forEach((b, i) => { if (lt > b && lt < b + 1.0) { ctx.globalAlpha = 1 - smooth((lt - b - 0.6) / 0.4); pop('汪！', 620 - (i % 2) * 140, 260 + (i % 3) * 60, 84, RED, lt - b); ctx.globalAlpha = 1; } }));
      L(() => card(['只在你不在时', '才出现？'], 1480, 360, 66, lt - 2.5, INK, RED));
      HUD = ['主人离开', 0, 720, scr ? '抓门' : '叫个不停', '要留意', RED];
      break;
    }
    case 'signs': {   // 11. 信号图标逐个弹出; 狗在左侧来回走
      env('home'); setLight(0.7, '#e2ddff');
      const ph = (lt * 0.42) % 2, goR = ph < 1, u = smooth(goR ? ph : 2 - ph);
      const turning = Math.min(ph % 1, 1 - (ph % 1)) < 0.08;
      dog.root.position.set(lerp(-5.0, -2.6, u), 0, -2.0); dog.root.rotation.y = goR ? Math.PI / 2 : -Math.PI / 2;
      dog.update(gt, { walk: turning ? 0.3 : 1, mouth: 'pant', eyes: 'worried', earsBack: 0.6, tailLow: true, tailAmp: 0.1, yaw: goR ? -0.5 : 0.5, pitch: -0.1 });
      cam = [-1.4, 2.0, 4.6]; tgt = [-2.6, 1.0, -2.2]; pushK = 0.04;
      const sg = ['抓咬门窗', '一直叫、嚎', '学会定点后又乱尿', '来回走', '喘气、流口水'];
      L(() => card(['出门后 30 分钟内出现', '要留意'], 1430, 150, 46, lt - 0.3, INK, RED));
      sg.forEach((s, i) => L(() => {
        const a = lt - 1.6 - i * 1.9; if (a < 0) return;
        const k = back(a / 0.35), y = 330 + i * 118 + 4 * Math.sin(a * 2.5);
        ctx.save(); ctx.translate(1430, y); ctx.scale(k, k);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-300, -46, 600, 92, 46); ctx.fill();
        ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(-252, 0, 32, 0, 7); ctx.fill();
        txt(String(i + 1), -252, 2, 40, '#fff'); txt(s, 20, 2, 44, INK);
        ctx.restore();
      }));
      HUD = ['主人离开', 720, 1800, '焦躁不安', '可能是分离相关问题', RED];
      break;
    }
    case 'rec_phone': {   // 12a. 手机架在角落录像
      env('home'); setLight(0.8);
      phoneRig.visible = true; drawPhoneScreen(lt);
      dog.root.position.set(-4.3, 0, -2.9); dog.root.rotation.y = 0.4;
      dog.update(gt, { lie: 1, eyes: 'normal', pitch: 0.1, earsBack: 0.3, tailAmp: 0.05 });
      cam = [5.3, 1.7, 3.5]; tgt = [-1.5, 1.0, -2.4]; pushK = 0.08;
      L(() => card(['① 先录像', '出门后半小时～1小时'], 520, 300, 60, lt - 0.4, INK, RED));
      break;
    }
    case 'rec_vet': {   // 12b. 带着视频找兽医 / 行为训练师
      env('clinic'); setSky('#9fe0cf', '#e4f7f1'); stage.material.color.set('#d8f2ea'); setLight(1.05);
      vet.root.position.set(1.0, 0, 0); vet.root.rotation.y = -0.55; vet.update(gt, { nod: lt > 1.6, headYaw: -0.1, look: -0.8 });
      owner.root.position.set(-1.0, 0, 0.3); owner.root.rotation.y = 0.65; owner.update(gt, { hold: true, headYaw: 0.15 });
      handPhone.visible = true;
      dog.root.position.set(-2.6, 0, 0.7); dog.root.rotation.y = 0.5;
      dog.update(gt, { lie: 1, pitch: -0.1, look: 0.6, lookY: -0.6, tailAmp: 0.2, tailHz: 1 });
      cam = [0.2, 2.1, 8.2]; tgt = [0.2, 1.7, 0]; pushK = 0.06;
      L(() => card(['② 再找', '兽医或行为训练师'], 1490, 300, 60, lt - 0.3, INK, MINT));
      L(() => pill('回家不要打骂它', 1490, 560, 48, RED, '#fff', lt - 2.4));
      break;
    }
    case 'tip_walk': case 'tip_calm': case 'tip_keys': case 'tip_toy': {   // 13. 让它独处更轻松
      const idx = ['tip_walk', 'tip_calm', 'tip_keys', 'tip_toy'].indexOf(name);
      if (name === 'tip_walk') {
        env('out'); setSky('#6fb0ee', '#d4e9fb');
        const x = -3 + 0.9 * lt;
        owner.root.position.set(x, 0, 0.4); owner.root.rotation.y = Math.PI / 2; owner.update(gt, { walk: 1, headYaw: -0.3 });
        dog.root.position.set(x + 1.5, 0, 1.3); dog.root.rotation.y = Math.PI / 2;
        dog.update(gt, { walk: 1, eyes: 'happy', mouth: 'pant', perk: 0.5, tailAmp: 0.5, tailHz: 3, yaw: -0.4 + 0.2 * Math.sin(lt * 1.3) });
        const h = new THREE.Vector3(); owner.hands[1].getWorldPosition(h);
        const c = new THREE.Vector3(); dog.headPivot.localToWorld(c.set(0, -0.05, 0.1));
        leash.forEach((b, i) => { const u = i / (leash.length - 1); b.visible = true; b.position.set(lerp(h.x, c.x, u), lerp(h.y, c.y, u) - Math.sin(Math.PI * u) * 0.35, lerp(h.z, c.z, u)); });
        cam = [x + 0.8, 1.9, 8.0]; tgt = [x + 0.8, 1.3, 0.5]; pushK = 0.03;
        sun.position.set(x + 6, 10, 7); sun.target.position.set(x, 0, 0);
        L(() => pill('出门前遛一遛，消耗体力', 960, 330, 54, MINT, '#fff', lt - 0.5));
      } else if (name === 'tip_calm') {
        env('home');
        owner.root.position.set(-4.2, 0, -2.6); owner.root.rotation.y = 0.5; owner.update(gt, { wave: true, waveHz: 3, headYaw: 0.4, look: 0.6 });
        doorPivot.rotation.y = -0.5;
        dog.root.position.set(1.0, 0.12, -1.6); dog.root.rotation.y = 0.2;
        dog.update(gt, { lie: 1, eyes: lt % 3 < 1.5 ? 'normal' : 'happy', pitch: 0.05, yaw: -0.3, tailAmp: 0.2, tailHz: 1 });
        cam = [0.0, 2.3, 5.8]; tgt = [-1.6, 1.0, -2.0]; pushK = 0.05;
        L(() => { const [x, y] = proj(owner.root, [0, 3.6, 0]); pop('我出门啦', x, y, 46, MINT, lt - 0.4); });
        L(() => pill('平静出门，平静回家', 1460, 330, 54, MINT, '#fff', lt - 0.8));
      } else if (name === 'tip_keys') {
        env('home');
        owner.root.position.set(-3.2, 0, -2.4); owner.root.rotation.y = 0.2;
        const put = lt > 3.6;
        owner.update(gt, { lift: put ? 0 : smooth((lt - 0.5) / 0.6), headYaw: 0.3 });
        handKeys.visible = !put && lt > 0.5; keysGroup.visible = put || lt <= 0.5; handKeys.rotation.z = 0.25 * Math.sin(gt * 6);
        dog.root.position.set(-0.6, 0, -1.2); dog.root.rotation.y = -0.6;
        const alert = lt > 1.0 && lt < 3.0;
        dog.update(gt, { lie: 1, perk: alert ? 0.7 : 0, yaw: alert ? -0.4 : 0, eyes: lt > 4.6 ? 'closed' : 'normal', pitch: lt > 4.6 ? 0.3 : 0, tailAmp: 0.15 });
        cam = [1.4, 2.2, 5.6]; tgt = [-1.7, 1.1, -2.0]; pushK = 0.06;
        L(() => { if (alert) { const [x, y] = proj(dog.headPivot, [0, 1.3, 0]); pop('?', x, y, 90, LAV, lt - 1.0); } });
        if (lt > 4.6) zz(dog.headPivot, [0.3, 1.0, 0], lt);
        L(() => card(['拿钥匙、换鞋', '≠ 出门'], 1500, 300, 60, lt - 0.4, INK, ORANGE));
      } else {
        env('home'); setLight(1.02);
        const roll = lt * 0.32;
        toy.visible = true; toy.position.set(1.6 + roll, 0.3 + 0.03 * Math.abs(Math.sin(lt * 6)), 0.2); toy.rotation.set(0, 0.3, -lt * 1.05);
        kibble.forEach((k, i) => { const t0 = 0.6 + i * 1.05; if (lt < t0) return; k.visible = true; const a = Math.min(lt - t0, 0.5); const x0 = 1.6 + t0 * 0.32;
          k.position.set(x0 + 0.25 + a * 0.6, Math.max(0.035, 0.35 + a * 1.2 - a * a * 9), 0.2 + (i % 3 - 1) * 0.15); k.rotation.set(i, i * 2, lt * 4 * (a < 0.5)); });
        dog.root.position.set(0.55 + roll, 0, 0.2); dog.root.rotation.y = Math.PI / 2;
        const tooTense = lt > 10.5;
        dog.update(gt, { walk: 0.35, sniff: true, pitch: 0.42 + 0.1 * Math.sin(lt * 3), eyes: 'happy', tailAmp: 0.55, tailHz: 3, perk: 0.3 });
        cam = [2.0 + roll, 1.9, 5.8]; tgt = [1.0 + roll, 0.7, 0.2]; pushK = 0.05;
        L(() => card(['漏食玩具：', '边闻边动脑'], 1500, 300, 60, lt - 0.6, INK, ORANGE));
        L(() => { if (tooTense) card(['连零食都不碰？', '可能太紧张了，找专业的人看看'], 1440, 560, 46, lt - 10.5, INK, RED); });
      }
      // 顶部 4 条小贴士
      L(() => {
        const tips = ['遛够', '平静', '脱敏', '找点事做'];
        ctx.font = `44px ${FONT}`;
        const ws = tips.map(s => ctx.measureText(s).width + 64), tw = ws.reduce((a, b) => a + b, 0) + 3 * 46;
        let x = W / 2 - tw / 2;
        tips.forEach((s, i) => {
          const on = i === idx, k = on ? 0.9 + 0.1 * back(lt / 0.35) : 0.9;
          ctx.save(); ctx.translate(x + ws[i] / 2, 196); ctx.scale(k, k);
          ctx.fillStyle = on ? ORANGE : 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(-ws[i] / 2, -38, ws[i], 76, 38); ctx.fill();
          txt(s, 0, 2, 44, on ? '#fff' : (i < idx ? MINT : '#b3a7b5'));
          ctx.restore();
          x += ws[i]; if (i < 3) txt('·', x + 23, 196, 50, '#fff', INK, 6); x += 46;
        });
      });
      break;
    }
    case 'end': {   // 14. 狗趴在门口回头看镜头, 慢拉远
      env('home');
      dog.root.position.set(DOOR.x + 0.1, 0, -3.0); dog.root.rotation.y = Math.PI * 0.82;
      const turn = smooth((lt - 0.8) / 0.8);
      dog.update(gt, { lie: 1, yaw: -2.0 * turn * 0.62, tilt: 0.2 * turn, pitch: -0.1, look: -0.4, eyes: lt > 4 && lt % 3 < 1.2 ? 'happy' : 'normal', tailAmp: 0.3, tailHz: 1.6, perk: 0.3 });
      hearts.forEach((h, i) => { h.visible = lt > 4.5; const u = (lt * 0.35 + i / 14) % 1; h.position.set(DOOR.x + 0.2 + Math.sin(i * 2.1) * 1.8, 0.4 + u * 3, -2.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      const pull = smooth(clamp(lt / 7));
      cam = [lerp(-2.7, -1.0, pull), lerp(1.0, 1.9, pull), lerp(-1.4, 2.6, pull)]; tgt = [DOOR.x + 1.3, 0.85, -3.0]; pushK = 0;
      L(() => card(['你家狗狗是哪种？', '送你到门口 / 连头都不抬'], 1440, 300, 64, lt - 1.2, INK, PINK));
      L(() => pill('评论区告诉我 ↓', 1440, 520, 54, PINK, '#fff', lt - 2.6));
      L(() => pill('关注我，一起读懂狗狗', 1440, 650, 50, LAV, '#fff', lt - 5.0));
      break;
    }
  }
  return { cam, tgt, pushK };
}

const SHAKE = { scratch: 0.025, reunion: 0.012 };
const SPLIT = { split: 1, reunion: 1 };
function shotAt(gt) { let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].start) i--; return i; }
window.renderAt = (gt, cover = false) => {
  const i = shotAt(gt), sh = SHOTS[i], name = sh.name, dur = sh.dur, lt = gt - sh.start;
  HUD = null;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const views = SPLIT[name] ? [0, 1] : [null];
  for (const view of views) {
    labels = [];
    const { cam, tgt, pushK } = setup(name, lt, dur, gt, view);
    // 镜头: 切镜头先冲进去再回弹 + 慢推 + 手持晃动 + 震屏
    const push = 1 - pushK * (lt / dur) - 0.12 * (1 - back(lt / 0.45));
    const s = SHAKE[name] || 0;
    const dir = new THREE.Vector3(...cam).sub(new THREE.Vector3(...tgt));
    const pos = new THREE.Vector3(...tgt).add(dir.multiplyScalar(push));
    const hs = 0.025 * dir.length() / 6;
    pos.x += hs * Math.sin(lt * 0.9 + i) + s * Math.sin(gt * 53); pos.y += hs * 0.6 * Math.sin(lt * 1.3 + i * 2) + s * Math.cos(gt * 47);
    camera.position.copy(pos); camera.lookAt(...tgt);
    clouds.forEach((c, k) => { c.position.x = -20 + k * 5 + ((gt * c.userData.sp) % 10); });
    dust.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
    composer.render();
    if (view === null) { OX = 0; ctx.drawImage(renderer.domElement, 0, 0); }
    else { OX = view * 960 - 480; ctx.drawImage(renderer.domElement, 480, 0, 960, H, view * 960, 0, 960, H); }
    if (!cover) labels.forEach(f => f());
    OX = 0;
  }
  if (SPLIT[name]) { ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - 5, 0, 10, H); }
  if (cover) {
    ctx.fillStyle = 'rgba(255,255,255,0)';
    const k = 0.8;
    ctx.save(); ctx.translate(1490, 360); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(66,38,63,0.22)'; ctx.beginPath(); ctx.roundRect(-470 + 10, -190 + 12, 940, 380, 44); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-470, -190, 940, 380, 44); ctx.fill();
    txt('你出门后，', 0, -80, 104, INK); txt('它在干嘛？', 0, 70, 124, ORANGE);
    ctx.restore();
    pill('研究给了答案', 1490, 640, 64, PINK, '#fff', 1);
    return out.toDataURL('image/jpeg', 0.92);
  }
  if (name === 'reunion') {
    const a = lt - 3.2;
    if (a > 0) card(['分开越久，迎接越热情', '（2小时以上）'], W / 2, 700, 52, a, INK, PINK);
    if (lt > 8.5) { ctx.globalAlpha = smooth((lt - 8.5) / 0.5); pill('研究者：还不能确定狗是否真的“知道”时间长短', W / 2, 860, 36, 'rgba(66,38,63,0.75)', '#fff', lt - 8.5); ctx.globalAlpha = 1; }
  }
  drawHUD(HUD, lt);
  drawSection(gt);
  drawDanmaku(gt);
  drawSub(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SHOTS.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.SUBS = SUBS;
window.READY = true;
