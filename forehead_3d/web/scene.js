// 《猫用额头贴你，是什么意思？》 3D 科普短片 — 主角粉色方块猫 Moer + 主人(长卷发、反戴粉色棒球帽).
// three.js 场景 + 2D 字幕层; window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makeOwner, makeMotes } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (分镜)
// [时长, 名字, 自己人指数起, 止, 字幕, 英文, HUD 两行状态, 红色标签]
const SCENES = [
  [3.2, 'hook', 0, 0, '猫拿额头贴你，\n可不是在撒娇。', "When a cat presses its forehead to yours, it's not just being clingy.", null, ''],
  [3.0, 'hello', 0, 10, '这个小动作，\n是猫在跟你打招呼。', 'This little move is how a cat says hello.', ['动作：竖着尾巴走过来', '意思：你好呀'], '+打招呼'],
  [3.3, 'glands', 10, 20, '它脸上的这些地方，\n能留下它的味道。', 'Its forehead, cheeks and chin all have scent glands.', ['气味腺：额头 · 脸颊 · 下巴', '工具：自带'], '+3 个气味腺'],
  [3.3, 'scent', 20, 30, '留下的是信息素：\n人闻不到，猫一闻就懂。', "It leaves pheromones. You can't smell them, but cats can.", ['留下：面部信息素', '人类鼻子：闻不到'], '+信息素'],
  [3.0, 'mark', 30, 45, '它蹭你一下，\n就是在你身上留个记号。', 'One rub, and it has left its mark on you.', ['动作：蹭蹭', '结果：你被标记了'], '+记号'],
  [3.4, 'group', 45, 55, '关系好的猫会互相蹭，\n把味道混成同一种。', 'Cats that get along rub on each other to share one group scent.', ['动作：混味道', '结果：同一种味道'], '+团体气味'],
  [3.1, 'trust', 55, 65, '这个记号的意思是：\n你是我自己人。', "The mark means: you're one of us.", ['动作：眯眼看你', '意思：放松、信任'], '+信任'],
  [3.3, 'wait', 65, 72, '你也可以轻轻靠回去，\n别急，让它先来。', "Lean back in gently. Don't rush — let it come to you.", ['你：靠近一半', '然后：停住，等它'], '等它…'],
  [3.3, 'initiate', 72, 82, '研究发现：猫主动开始的亲近，\n往往持续得更久。', 'Studies suggest closeness that the cat starts tends to last longer.', ['Moer：主动贴上来', '亲近时间：更长'], '+它主动'],
  [3.3, 'touch', 82, 92, '贴住的那几秒，\n你们就不是主人和猫了。', "For those few seconds, you're not owner and cat anymore.", ['状态：额头贴额头', '谁都不动'], '+贴贴'],
  [3.2, 'palm', 92, 100, '它在说：\n我认你了。', "It's saying: I've chosen you.", ['呼噜声：变沉', '意思：我认你了'], '自己人 ✓'],
  [3.4, 'night', 100, 100, '这样贴过一次的猫，\n更爱往你身边凑。', 'A cat that has shared this likes to stay close to you.', ['睡觉位置：你旁边', '距离：0 厘米'], '自己人 ✓'],
  [3.3, 'morning', 100, 100, '因为你回了它一下，\n它记住了。', 'You answered it once, and it remembered.', ['起床第一件事：找你', '打招呼：额头 ✓'], '自己人 ✓'],
  [3.8, 'howto', 0, 0, '下次它来贴你，\n记得轻轻回它一下。', 'Next time it leans in, remember to lean back gently.', null, ''],
  [5.2, 'end', 0, 0, '', '', null, ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const TOTAL = STARTS.at(-1) + SCENES.at(-1)[0];
window.TOTAL = TOTAL;
const DANMAKU = ['破防了', '我家猫也这样', '原来是认我了', '贴贴！', '泪目', '今晚就试试', '自己人+1', '温柔死了', '它先来的', '好治愈', '呜呜呜', '学到了'];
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
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(-3, 9, 6); sun.target.position.set(0.5, 0, -0.5); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.4); lampLight.position.set(3.0, 2.0, -2.1); scene.add(lampLight);
const moon = new THREE.PointLight('#9fb4ff', 0, 12); moon.position.set(1.2, 3.4, -2.4); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室
const BY = 0.6;                 // 床面高度
const room = new THREE.Group(); scene.add(room);
let glassMat, dayCity, nightCity, beam;
const curtains = [], bulbs = [];
let blanket, spread, pillow;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.8, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.2, 4.5, 1.6); room.add(rightW);
  const city = night => canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, night ? '#1d2a66' : '#8fc6f5'); gr.addColorStop(1, night ? '#4a4a96' : '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (night) { g.fillStyle = '#fff4c2'; g.beginPath(); g.arc(400, 80, 38, 0, 7); g.fill(); g.fillStyle = '#1d2a66'; g.beginPath(); g.arc(418, 68, 34, 0, 7); g.fill(); }
    const r = rng(9), cols = night ? ['#5b4a8e', '#4a5a9e', '#6a4f8a', '#3f5f8f', '#584a7e'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
        g.fillStyle = night ? (r() < 0.45 ? '#ffd98a' : 'rgba(30,30,70,0.6)') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  });
  dayCity = city(false); nightCity = city(true);
  glassMat = new THREE.MeshBasicMaterial({ map: dayCity });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(0.6, 3.1, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0.6, 4.1], [2.9, 0.16, 0.6, 2.1], [0.16, 2.1, -0.8, 3.1], [0.16, 2.1, 2.0, 3.1], [0.1, 1.9, 0.6, 3.1]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-1.15, 2.35]) {   // 窗帘 (会飘)
    const piv = new THREE.Group(); piv.position.set(x, 4.3, -3.2); room.add(piv);
    const c = box(0.55, 2.6, 0.08, '#fbe3ec', 0.03); c.position.y = -1.3; piv.add(c); curtains.push(piv);
  }
  // 串灯
  for (let i = 0; i < 16; i++) {
    const x = -2.8 + i * 0.4, y = 4.55 - 0.18 * Math.sin(Math.PI * ((i % 8) / 7.0));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: ['#ffe48a', '#ffa3c4', '#a9dcff', '#c9ffb8'][i % 4] }));
    b.position.set(x, y, -3.3); room.add(b); bulbs.push(b);
  }
  // 床 (沿 x 方向, 床头在右)
  const frameM = std('#f6efe9');
  const base = box(3.9, 0.3, 2.2, frameM, 0.08); base.position.set(1.5, 0.2, -0.6); room.add(base);
  const matt = box(3.8, 0.32, 2.1, '#ffffff', 0.12); matt.position.set(1.5, BY - 0.16, -0.6); room.add(matt);
  const hbd = box(0.2, 1.4, 2.3, '#c9a7ee', 0.1); hbd.position.set(3.5, 0.8, -0.6); room.add(hbd);
  for (const z of [-1.65, 0.45]) for (const x of [-0.35, 3.35]) { const l = box(0.16, 0.2, 0.16, '#d0b9a4', 0.03); l.position.set(x, 0.08, z); room.add(l); }
  const spreadTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f9cfe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbe6ef';
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32; x < w; x += 64) g.fillRect(x, y, 32, 32);
  });
  spreadTex.wrapS = spreadTex.wrapT = THREE.RepeatWrapping; spreadTex.repeat.set(3, 2);
  spread = mesh(rbox(2.6, 0.06, 2.16, 0.03), std('#ffffff', { map: spreadTex })); spread.position.set(2.1, BY + 0.01, -0.6); room.add(spread);
  pillow = box(0.75, 0.22, 1.3, '#ffffff', 0.1); pillow.position.set(3.0, BY + 0.11, -0.6); room.add(pillow);
  const blTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b9a3ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9cbfa'; for (let y = 16; y < h; y += 64) for (let x = 16 + (y / 64 % 2) * 32; x < w; x += 64) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
  });
  blTex.wrapS = blTex.wrapT = THREE.RepeatWrapping; blTex.repeat.set(2, 2);
  blanket = mesh(rbox(2.5, 0.34, 1.45, 0.12), std('#ffffff', { map: blTex })); blanket.position.set(1.05, BY + 0.38, -0.4); room.add(blanket);
  // 床头柜 + 台灯
  const ns = box(0.8, 0.9, 0.8, '#e9b48c', 0.06); ns.position.set(3.0, 0.45, -2.25); room.add(ns);
  const lampBase = box(0.18, 0.4, 0.18, '#ffffff', 0.04); lampBase.position.set(3.0, 1.1, -2.25); room.add(lampBase);
  const shade = mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.36, 16), new THREE.MeshStandardMaterial({ color: '#ffd8a8', emissive: '#ffb060', emissiveIntensity: 0.2 }));
  shade.position.set(3.0, 1.45, -2.25); room.add(shade); room.userData.shade = shade;
  // 地毯 + 坐垫 + 绿植 + 猫爬架
  const rugTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f0dab0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9d6ea'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); });
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), [std('#e6cc9e'), std('#ffffff', { map: rugTex }), std('#ffffff')], false, true); rug.position.set(-1.5, 0.015, 0.4); room.add(rug);
  const cushion = box(1.0, 0.26, 1.0, '#f58fb1', 0.12); cushion.position.set(-2.7, 0.15, 0.9); room.add(cushion);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.0, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.12 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  for (const x of [-2.3, -1.6]) { const p = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 12), std('#b98252')); p.position.set(x, 0.95, -2.9); room.add(p); }
  for (const y of [0.09, 1.95]) { const pl = box(1.1, 0.16, 0.8, '#c9b3f0', 0.05); pl.position.set(-1.95, y, -2.9); room.add(pl); }
  // 晨光光柱
  beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.position.set(1.4, 1.9, -1.6); beam.rotation.set(-0.5, 0, 0.35); room.add(beam);
}
// 科普舞台
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 单独一只手臂 (科普段: 只露手)
const loneArm = new THREE.Group(); scene.add(loneArm);
{ const sl = box(0.34, 0.34, 0.36, '#6d98d4', 0.08); sl.position.y = 0.0; loneArm.add(sl);
  const a = box(0.18, 0.9, 0.2, '#f3cdb3', 0.06); a.position.y = -0.55; loneArm.add(a);
  const h = box(0.22, 0.22, 0.24, '#f3cdb3', 0.07); h.position.y = -1.05; loneArm.add(h); }

const CS = 0.8;   // 猫在主人旁边的比例
const cat = makeCat(); scene.add(cat.root);
const owner = makeOwner(); const ownerWrap = new THREE.Group(); ownerWrap.add(owner.root); scene.add(ownerWrap);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const motes = makeMotes(90, scene);
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 姿势工具
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
const wpos = (o, v = new THREE.Vector3()) => { o.updateWorldMatrix(true, false); return o.getWorldPosition(v); };
function ownerSit(o = {}) {   // 坐在床边地毯上, 面朝 +x (面向床上的 Moer); cheat = 朝镜头偏一点
  ownerWrap.position.set(-1.5, 0.03 + 0.21 - 1.22, -0.6); ownerWrap.rotation.set(0, Math.PI / 2 - (o.cheat || 0), 0);
  owner.root.position.set(0, 0, 0); owner.root.rotation.set(0, 0, 0);
  return { sit: true, ...o };
}
function catOnBed(x, z = -0.6, ry = -Math.PI / 2) {
  cat.root.position.set(x, BY, z); cat.root.rotation.set(0, ry, 0); cat.root.scale.setScalar(CS);
}
// 让主人的额头正好贴到 Moer 的额头 (k=1 贴住, 0 = 离开 gap)
function alignForeheads(k, gap = 0.9) {
  const a = wpos(cat.anchors.forehead, tmpA), b = wpos(owner.forehead, tmpB);
  const d = a.sub(b); d.x -= lerp(gap, -0.015, k);
  ownerWrap.position.x += d.x; ownerWrap.position.y += d.y * smooth(k * 1.2); ownerWrap.position.z += d.z;
}
const contact = () => wpos(cat.anchors.forehead).add(new THREE.Vector3(-0.02, 0, 0));
const ARM = (x, z = 0, y = 0) => ({ x, y, z });

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function leader(x0, y0, x1, y1, col, a) {   // 标注引线
  if (a <= 0) return;
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, a), lerp(y0, y1, a)); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0, y0, 10, 0, 7); ctx.fill();
}

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , lines, tag] = sc;
  if (!lines) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 36, y = 270;
  txt('自己人指数', x, y, 42, '#fff', INK, 8, 'left');
  txt('O N E   O F   U S', x, y + 34, 19, '#fff', INK, 4, 'left');
  const ns = 92 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 104, ns, '#fff', INK, 10, 'left');
  ctx.font = `bold ${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 8, y + 122, 42, '#fff', INK, 8, 'left');
  lines.forEach((l, i) => txt(l, x, y + 178 + i * 40, 30, '#fff', INK, 7, 'left'));
  ctx.font = `bold 28px ${FONT}`; const tw = ctx.measureText(tag).width + 44;
  const done = tag.includes('✓');
  ctx.fillStyle = done ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 262, tw, 46, 23); ctx.fill();
  txt(tag, x + tw / 2, y + 286, 28, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 70; ctx.font = `bold ${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `bold ${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.14; if (u > 0) txt(l, 540, y0 + i * 88, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a40', 15); });
  let ew = 30; ctx.font = `bold ${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `bold ${ew}px ${FONT}`; }
  if (lt > 0.25) { ctx.globalAlpha = smooth((lt - 0.25) / 0.3); txt(en, 540, y0 + lines.length * 88 - 20, ew, '#fff', INK, 6); ctx.globalAlpha = 1; }
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.touch] + 0.6, end = STARTS[IDX.palm] + SCENES[IDX.palm][0];
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.5) * 0.8, r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 18; i++) {
    const t0 = start + (i / 18) * (end - start) - 1 + r() * 0.4, sp = 260 + r() * 60, y = 80 + (i % 3) * 58;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -400 || x > W || !keep) continue;
    ctx.globalAlpha = 0.9; txt(s, x, y, 36, col, INK, 6, 'left'); ctx.globalAlpha = 1;
  }
}
function purrRings(x, y, lt, strength = 1) {
  for (let i = 0; i < 3; i++) {
    const u = ((lt * 0.9 + i / 3) % 1);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - u) * strength})`; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x, y, 120 + u * 260, -0.6, 0.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 120 + u * 260, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
  }
}
function pixelHeart(x, y, px, col, a) {   // 像素爱心
  const M = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  ctx.globalAlpha = a; ctx.fillStyle = col;
  M.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') ctx.fillRect(x + i * px, y + j * px, px - 1, px - 1); }));
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x + 1 * px, y + 1 * px, px - 1, px - 1);
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 每个镜头
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const moteCol = new THREE.Color();
function moteFlow(i0, n, from, to, lt, col, opt = {}) {   // 从 from 飘到 to 的气味粒子
  const r = rng(i0 * 7 + 3);
  for (let i = 0; i < n; i++) {
    const m = motes[i0 + i]; if (!m) break;
    const ph = r(), sp = opt.speed ?? 0.6, u = ((lt - (opt.delay || 0)) * sp + ph) % 1;
    if (lt < (opt.delay || 0)) { m.visible = false; continue; }
    const k = opt.stick ? Math.min(u * 1.4, 1) : u;
    m.visible = true;
    m.position.set(lerp(from.x, to.x, k) + (r() - 0.5) * (opt.spread ?? 0.3) + 0.08 * Math.sin(lt * 3 + i),
                   lerp(from.y, to.y, k) + Math.sin(Math.PI * k) * (opt.arc ?? 0.3) + (r() - 0.5) * (opt.spread ?? 0.3),
                   lerp(from.z, to.z, k) + (r() - 0.5) * (opt.spread ?? 0.3));
    const s = (opt.size ?? 0.16) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(u * 1.2, 1))) * (0.7 + 0.6 * r());
    m.scale.setScalar(s);
    m.material.color.set(typeof col === 'function' ? col(k, moteCol) : col);
    m.material.opacity = opt.stick ? 0.95 : Math.sin(Math.PI * u);
  }
}

function setup(name, lt, dur, gt) {
  const p = lt / dur;
  room.visible = true; stage.visible = false; cat.root.visible = false; owner.root.visible = false; loneArm.visible = false;
  hearts.forEach(h => h.visible = false); motes.forEach(m => m.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  lampLight.intensity = 0; moon.intensity = 0; glassMat.map = dayCity; glassMat.color.set('#ffffff'); beam.material.opacity = 0;
  room.userData.shade.material.emissiveIntensity = 0.2;
  blanket.visible = false; spread.visible = true;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.x = 0.06 + 0.04 * Math.sin(gt * 1.3 + i); c.rotation.z = 0.03 * Math.sin(gt * 0.9 + i * 2); });
  bulbs.forEach((b, i) => b.material.color.setHSL(((i % 4) * 0.22 + 0.1) % 1, 0.9, 0.62 + 0.25 * Math.sin(gt * 3 + i * 1.7)));
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  const C = () => contact();
  switch (name) {
    case 'hook': {   // 特写: 额头贴额头, 谁都不动
      catOnBed(0.2, -0.6, -Math.PI / 2 + 0.6); cat.update(gt, { eyes: 'closed', still: true, pitch: 0.12, ears: 0.15, push: 0.05, purr: 0.5, tilt: -0.08 });
      owner.update(gt, ownerSit({ cheat: 0.35, tilt: 0.08, lean: 0.38, pitch: 0.2, eyes: 'closed', still: true, armL: ARM(-0.5, -0.1), armR: ARM(-0.4, 0.1) }));
      alignForeheads(1);
      const c = C(); camTgt = [c.x + 0.25, c.y - 0.3, c.z]; camPos = [c.x - 1.3, c.y + 1.0, c.z + 7.6]; fov = 30;
      L(() => { const a = back(clamp((lt + 0.2) / 0.45));
        ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(-430, -95, 860, 190, 34); ctx.fill();
        txt('猫用额头贴你', 0, -36, 62, INK); txt('到底是什么意思？', 0, 42, 66, '#ee6f9a'); ctx.restore(); });
      L(() => { const [x, y] = projW(C()); pop('贴…', x + 150, y - 210, 60, PINK, lt - 1.0); });
      break;
    }
    case 'hello': {   // Moer 竖着尾巴走过来, 主动把头凑过去
      const w = smooth(clamp(lt / 1.9));
      catOnBed(lerp(2.2, 0.55, w));
      const stretch = smooth((lt - 1.9) / 0.6);
      cat.update(gt, { walk: lt < 1.9 ? 1 : 0, tailLean: 0.15, tailCurl: 0.32, tailAmp: 0.05, yaw: 0.2 * (1 - stretch), pitch: -0.15 + 0.2 * stretch, push: 0.12 * stretch, look: -0.4 });
      owner.update(gt, ownerSit({ lean: 0.12, pitch: 0.1, yaw: 0.1, armL: ARM(-1.15 * smooth((lt - 0.6) / 0.6), -0.05) }));
      camTgt = [0.9, 1.4, -0.6]; camPos = [-4.8, 3.2, 3.4]; fov = 30;
      L(() => { const [x, y] = proj(cat.chains[0].segs[6], [0, 0.1, 0]); pill('尾巴竖起 = 友好', clamp(x + 40, 260, 820), y - 70, 38, MINT, '#fff', lt - 0.6); });
      L(() => { const [x, y] = proj(cat.anchors.forehead); pop('嗨～', x - 40, y - 190, 64, PINK, lt - 2.0); });
      break;
    }
    case 'glands': {  // 脸部特写: 额头(眼睛到耳朵之间) / 脸颊 / 下巴
      catOnBed(0.8, -0.6, -Math.PI / 2 + 0.55);
      cat.update(gt, { yaw: 0.2 * Math.sin(lt * 1.2), tilt: 0.08 * Math.sin(lt * 1.7), look: 0.3 * Math.sin(lt), pitch: -0.05 });
      const hp = wpos(cat.anchors.nose);
      camTgt = [hp.x, hp.y + 0.12, hp.z]; camPos = [hp.x - 3.4, hp.y + 0.35, hp.z + 2.9]; fov = 30;
      const spots = [['额头', 'templeL', 0.3, [-1, -1]], ['额头', 'templeR', 0.3, [1, -1]], ['脸颊', 'cheekL', 0.95, [-1, 0.2]], ['脸颊', 'cheekR', 0.95, [1, 0.2]], ['下巴', 'chin', 1.6, [0, 1]]];
      L(() => {
        for (const [lab, k, t0, [dx, dy]] of spots) {
          const a = lt - t0; if (a < 0) continue;
          const [x, y] = proj(cat.anchors[k]);
          const r = 30 + 8 * Math.sin(gt * 6 + t0 * 5);
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, 'rgba(255,120,170,0.9)'); g.addColorStop(1, 'rgba(255,120,170,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2 * back(a / 0.35), 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r * back(a / 0.35), 0, 7); ctx.stroke();
          if (k === 'templeL' || k === 'cheekL') continue;
          const lx = k === 'chin' ? x : x + dx * 0;
          const tx = k === 'cheekR' ? 900 : k === 'chin' ? 300 : 840, ty = k === 'templeR' ? 600 : k === 'cheekR' ? 1000 : 1380;
          leader(x, y, tx, ty + (ty < y ? 38 : -38), '#ffffff', smooth(a / 0.3));
          pill(lab, tx, ty, 46, PINK, '#fff', a - 0.15);
        }
      });
      L(() => pill('都有气味腺 ✓', 540, 1300, 42, LAV, '#fff', lt - 2.2));
      break;
    }
    case 'scent': {   // 脸颊蹭手 → 信息素粒子沾到手上
      catOnBed(0.55, -0.6, -Math.PI / 2 + 0.25);
      const rub = Math.sin(lt * 3.2);
      cat.update(gt, { yaw: 0.35 + 0.3 * rub, tilt: 0.3 * rub, eyes: 'half', push: 0.08, ears: 0.1, pitch: 0.05 });
      owner.update(gt, ownerSit({ lean: 0.12, pitch: 0.1, armL: ARM(-2.05, 0.12), armR: ARM(-0.2, 0.1) }));
      alignForeheads(0, 1.2);
      { const hd = wpos(owner.arms[0].hand), c0 = wpos(cat.anchors.cheekR); ownerWrap.position.x += c0.x - 0.14 - hd.x; ownerWrap.position.z += c0.z + 0.1 - hd.z; }
      const hand = wpos(owner.arms[0].hand), ch = wpos(cat.anchors.cheekR);
      window._dbg = { hand, ch, fh: wpos(owner.forehead), cf: wpos(cat.anchors.forehead), ow: ownerWrap.position };
      moteFlow(0, 40, ch, hand, lt, '#ff8fbd', { speed: 0.7, spread: 0.18, arc: 0.12, size: 0.13, stick: false });
      moteFlow(40, 14, hand, hand.clone().add(new THREE.Vector3(0, 0.1, 0)), lt, '#ff6fa8', { speed: 0.2, spread: 0.22, arc: 0.05, size: 0.1, stick: true, delay: 0.8 });
      camTgt = [lerp(hand.x, ch.x, 0.5), lerp(hand.y, ch.y, 0.5) + 0.1, hand.z]; camPos = [camTgt[0] - 1.0, camTgt[1] + 0.5, camTgt[2] + 5.2]; fov = 30;
      L(() => pill('人：闻不到 ✕', 330, 1250, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 1.0));
      L(() => pill('猫：一闻就懂 ✓', 760, 1250, 40, PINK, '#fff', lt - 1.6));
      L(() => { const [x, y] = projW(hand); pop('信息素', x, y - 160, 54, LAV, lt - 0.5); });
      break;
    }
    case 'mark': {    // 在主人身上蹭一下, 主人愣住
      const rub = smooth(clamp((lt - 0.3) / 0.8)) - smooth(clamp((lt - 1.6) / 0.6));
      catOnBed(0.15, -0.6 + 0.05 * Math.sin(lt * 2), -Math.PI / 2 - 0.4 * rub);
      cat.update(gt, { yaw: -0.7 * rub + 0.2 * Math.sin(lt * 4) * rub, tilt: 0.45 * rub, push: 0.12 * rub, eyes: rub > 0.3 ? 'closed' : 'normal', ears: 0.2 * rub, purr: rub });
      const shock = lt > 0.75 && lt < 2.1;
      owner.update(gt, ownerSit({ lean: 0.2 - 0.12 * (shock ? 1 : 0), pitch: 0.05, yaw: shock ? -0.25 : -0.05, shock, look: -0.8, armL: ARM(-0.3, -0.2), armR: ARM(-0.3, 0.2) }));
      alignForeheads(0.25, 0.75);
      const c = wpos(owner.head); camTgt = [c.x + 0.55, c.y + 0.0, c.z]; camPos = [c.x + 2.8, c.y + 1.2, c.z + 7.0]; fov = 30;
      const ch = wpos(cat.anchors.cheekR);
      moteFlow(0, 24, ch, wpos(owner.head).add(new THREE.Vector3(0.2, 0.3, 0.3)), lt, '#ff8fbd', { speed: 0.9, spread: 0.25, arc: 0.1, size: 0.12, delay: 0.4 });
      L(() => { const [x, y] = proj(owner.head, [0, 0.6, 0]); pop('！', clamp(x - 230, 120, 900), y, 120, '#ff3d6e', shock ? lt - 0.75 : -1); });
      L(() => { const [x, y] = proj(owner.head, [0, 0.5, 0.4]); pill('已标记 ✓', clamp(x - 60, 200, 880), y + 210, 42, PINK, '#fff', lt - 1.7); });
      break;
    }
    case 'group': {   // 科普台: 猫的味道 + 你的味道 → 自己人的味道
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.position.set(-0.25, 0, 0); cat.root.scale.setScalar(0.85); cat.root.rotation.y = 0.75;
      const rub = Math.max(0, Math.sin(lt * 2.6));
      cat.update(gt, { dropY: drop(lt), yaw: 0.25 * rub, tilt: 0.3 * rub, push: 0.12 * rub, eyes: rub > 0.5 ? 'closed' : 'normal', purr: 0.5 });
      loneArm.visible = true; loneArm.position.set(1.35, 2.35 - 0.25 * smooth(lt / 0.8), 0.6); loneArm.rotation.set(0, 0, 0.75 + 0.06 * Math.sin(lt * 2.6));
      const h = new THREE.Vector3(); loneArm.children[2].getWorldPosition(h);
      const cp = wpos(cat.anchors.cheekR), mid = new THREE.Vector3(0.3, 2.9, 0.4);
      const mix = smooth((lt - 1.1) / 1.0);
      const pinkC = new THREE.Color('#ff7fb3'), blueC = new THREE.Color('#6fb6ff'), lavC = new THREE.Color('#b98cff');
      moteFlow(0, 30, cp, mid, lt, (k, c) => c.copy(pinkC).lerp(lavC, k * mix), { speed: 0.55, spread: 0.3, arc: 0.4, size: 0.2 });
      moteFlow(30, 30, h, mid, lt, (k, c) => c.copy(blueC).lerp(lavC, k * mix), { speed: 0.55, spread: 0.3, arc: 0.3, size: 0.2 });
      moteFlow(60, 26, mid, mid.clone().add(new THREE.Vector3(0, 0.3, 0)), lt, '#c69bff', { speed: 0.35, spread: 0.9 * mix + 0.01, arc: 0.2, size: 0.34 * mix, delay: 1.1 });
      camTgt = [0.35, 1.9, 0]; camPos = [0.1, 2.6, 10.5]; fov = 30;
      L(() => { const [x, y] = projW(cp); pill('猫的味道', clamp(x - 40, 180, 900), y + 120, 38, PINK, '#fff', lt - 0.4); });
      L(() => { const [x, y] = projW(h); pill('你的味道', clamp(x, 180, 880), y + 110, 38, SKY, '#fff', lt - 0.7); });
      L(() => { const [x, y] = projW(mid); pill('= 自己人的味道', x, y - 150, 46, LAV, '#fff', lt - 1.8); });
      break;
    }
    case 'trust': {   // 抬头看着主人, 慢慢眯眼
      catOnBed(0.45); const blink = smooth((lt - 0.7) / 0.6) - smooth((lt - 1.9) / 0.6);
      cat.update(gt, { pitch: -0.32, yaw: 0.05, open: lerp(1, 0.28, blink), eyes: 'normal', look: -0.2, lookY: -0.6, purr: 0.4 });
      owner.update(gt, ownerSit({ lean: 0.05, pitch: 0.25, armL: ARM(-0.4, -0.1) }));
      alignForeheads(0, 1.6);
      const hp = wpos(cat.anchors.nose), oh = wpos(owner.head);
      camTgt = [hp.x + 0.1, hp.y + 0.05, hp.z]; camPos = [oh.x - 0.9, oh.y + 1.1, oh.z + 2.6]; fov = 30;
      L(() => { const [x, y] = proj(cat.anchors.forehead, [0, 0.4, 0]); pill('慢慢眯眼 = 放松、信任', 540, clamp(y - 130, 430, 1300), 42, MINT, '#fff', lt - 1.2); });
      break;
    }
    case 'wait': {    // 主人慢慢靠过去, 停在半路
      catOnBed(0.3, -0.6, -Math.PI / 2 + 0.6);
      const k = 0.5 * smooth(clamp((lt - 0.2) / 1.5));
      cat.update(gt, { pitch: -0.1, yaw: 0.05, look: -0.4, ears: 0, tilt: 0.12 * Math.sin(lt * 1.5) });
      owner.update(gt, ownerSit({ cheat: 0.35, lean: lerp(0.08, 0.32, k * 2), pitch: lerp(0.05, 0.18, k * 2), eyes: lt > 1.9 ? 'closed' : 'normal', still: true, armL: ARM(-0.4, -0.1) }));
      alignForeheads(k, 0.9);
      const a = wpos(cat.anchors.forehead), b = wpos(owner.forehead);
      camTgt = [(a.x + b.x) / 2, a.y + 0.05, a.z]; camPos = [camTgt[0] - 0.9, camTgt[1] + 0.8, camTgt[2] + 6.8]; fov = 30;
      L(() => {
        const [x0, y0] = projW(b), [x1, y1] = projW(a);
        ctx.setLineDash([16, 14]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(x0 + 10, y0); ctx.lineTo(x1 - 10, y1); ctx.stroke(); ctx.setLineDash([]);
        if (lt > 1.8) { const n = 1 + Math.floor((lt - 1.8) * 3) % 3; pop('等它' + '·'.repeat(n), (x0 + x1) / 2, Math.min(y0, y1) - 200, 58, LAV, lt - 1.8); }
      });
      L(() => pill('停在半路', 540, 1300, 42, PINK, '#fff', lt - 1.4));
      break;
    }
    case 'initiate': {   // Moer 自己贴上来
      catOnBed(0.3, -0.6, -Math.PI / 2 + 0.6);
      const k = 0.5 + 0.5 * smooth(clamp((lt - 0.3) / 1.0));
      cat.update(gt, { pitch: lerp(-0.1, 0.12, k * 2 - 1), push: 0.1 * (k * 2 - 1), eyes: lt > 1.2 ? 'closed' : 'normal', look: -0.4, purr: lt > 1.3 ? 0.7 : 0 });
      owner.update(gt, ownerSit({ cheat: 0.35, tilt: 0.08, lean: 0.32, pitch: 0.18, eyes: 'closed', still: true, armL: ARM(-0.4, -0.1) }));
      // 主人不动, 这次让 Moer 往前挪
      alignForeheads(0.5, 0.9);
      { const cf = wpos(cat.anchors.forehead), of = wpos(owner.forehead), gap = lerp(0.45, 0.015, (k - 0.5) * 2);
        cat.root.position.x += of.x + gap - cf.x; cat.root.position.z += of.z - cf.z; } cat.update(gt, { pitch: lerp(-0.1, 0.12, k * 2 - 1), push: 0.1 * (k * 2 - 1), eyes: lt > 1.2 ? 'closed' : 'normal', look: -0.4, purr: lt > 1.3 ? 0.7 : 0 });
      const a = wpos(cat.anchors.forehead);
      camTgt = [a.x - 0.2, a.y - 0.1, a.z]; camPos = [a.x - 1.3, a.y + 0.7, a.z + 6.4]; fov = 30;
      L(() => { const [x, y] = projW(a); pill('它主动的 ✓', clamp(x + 120, 220, 860), y - 250, 46, MINT, '#fff', lt - 1.3); });
      L(() => { pill('⏱ 亲近更持久', 540, 1300, 40, LAV, '#fff', lt - 1.9); });
      break;
    }
    case 'touch': {   // 两个额头贴在一起, 都不动
      catOnBed(0.2, -0.6, -Math.PI / 2 + 0.6); cat.update(gt, { eyes: 'closed', still: true, pitch: 0.12, ears: 0.12, push: 0.05, purr: 0.6, tilt: -0.08 });
      owner.update(gt, ownerSit({ cheat: 0.35, tilt: 0.08, lean: 0.38, pitch: 0.2, eyes: 'closed', still: true, armL: ARM(-0.5, -0.1), armR: ARM(-0.4, 0.1) }));
      alignForeheads(1);
      hemi.color.set('#ffe6d6'); sun.color.set('#ffd9b0');
      const c = C(); camTgt = [c.x + 0.2, c.y - 0.2, c.z]; camPos = [c.x - 0.6, c.y + 0.45, c.z + 5.6]; fov = 30;
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 14) % 1;
        h.position.set(c.x + Math.sin(i * 2.1) * 0.9 + 0.1 * Math.sin(lt * 2 + i), c.y - 0.6 + u * 2.4, c.z + 0.3 + Math.cos(i) * 0.3);
        h.scale.setScalar(0.18 * Math.sin(Math.PI * u) + 0.01); });
      break;
    }
    case 'palm': {    // 把头顶进主人手心, 呼噜变沉
      catOnBed(0.35, -0.45);
      const push = 0.5 + 0.5 * Math.sin(lt * 2.4);
      cat.update(gt, { eyes: 'closed', pitch: 0.42, push: 0.04 + 0.08 * push, yaw: 0.12 * Math.sin(lt * 1.2), tilt: 0.15 * Math.sin(lt * 2.4), purr: 1, ears: 0.25 });
      owner.update(gt, ownerSit({ lean: 0.22, pitch: 0.25, eyes: 'closed', armL: ARM(-1.9 - 0.06 * push, -0.25), armR: ARM(-0.3, 0.1) }));
      alignForeheads(0, 0.9);
      // 手心正好在 Moer 额头前
      const f = wpos(cat.anchors.forehead), hnd = wpos(owner.arms[0].hand);
      ownerWrap.position.x += f.x - 0.14 - hnd.x; ownerWrap.position.z += f.z + 0.05 - hnd.z;
      const hp = wpos(cat.anchors.forehead);
      camTgt = [hp.x - 0.1, hp.y - 0.15, hp.z]; camPos = [hp.x - 1.5, hp.y + 0.5, hp.z + 5.0]; fov = 30;
      L(() => { const [x, y] = projW(hp); purrRings(x + 40, y + 30, lt, 1); });
      L(() => { const [x, y] = projW(hp); const j = 4 * Math.sin(gt * 50);
        if (lt > 0.4) txt('呼噜…', x + 220 + j, y - 160, 64 * back((lt - 0.4) / 0.3), '#fff', LAV, 10);
        if (lt > 1.1) txt('呼噜噜…', x + 170 - j, y + 220, 54 * back((lt - 1.1) / 0.3), '#fff', LAV, 10); });
      break;
    }
    case 'night': {   // 晚上: Moer 主动挨着主人睡
      hemi.intensity = 1.0; hemi.color.set('#b4bcff'); hemi.groundColor.set('#40306a'); sun.intensity = 0.25; sun.color.set('#9fb4ff');
      lampLight.intensity = 9; lampLight.position.set(3.0, 2.2, -1.4); moon.intensity = 2; glassMat.map = nightCity; room.userData.shade.material.emissiveIntensity = 1.6;
      setSky('#1d2a66', '#3a3a80');
      blanket.visible = true; spread.visible = false;
      ownerWrap.position.set(0.2, BY + 0.26, -0.4); ownerWrap.rotation.set(0, -Math.PI / 2, 0);
      owner.root.position.set(0, 0, 0); owner.root.rotation.set(-Math.PI / 2, 0, 0);
      owner.update(gt, { eyes: 'closed', still: true, yaw: 0.25, armL: ARM(0, -0.05), armR: ARM(0, 0.05) });
      catOnBed(2.0, -1.38, Math.PI / 2 - 0.1); cat.root.position.y = BY + 0.02;
      cat.update(gt, { lie: true, eyes: 'closed', still: true, pitch: 0.25, yaw: -0.6, tilt: -0.2, headUp: -0.12, ears: 0.1, purr: 0.6, tailLean: -1.4, tailSide: -1.0, tailAmp: 0.06 });
      camTgt = [2.3, 0.95, -0.7]; camPos = [1.2, 6.2, 5.2]; fov = 30;
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.3, 0]); const u = (lt * 0.6) % 1;
        ctx.globalAlpha = 1 - u; txt('z', x + 30 + u * 60, y - u * 120, 50 + u * 30, '#fff', LAV, 8); ctx.globalAlpha = 1;
        const u2 = (lt * 0.6 + 0.5) % 1; ctx.globalAlpha = 1 - u2; txt('Z', x + 30 + u2 * 60, y - u2 * 120, 50 + u2 * 30, '#fff', LAV, 8); ctx.globalAlpha = 1; });
      L(() => pill('主动挨着你睡', 540, 1300, 42, '#6b5ad0', '#fff', lt - 1.0));
      break;
    }
    case 'morning': { // 早上: Moer 第一个跑来找主人
      hemi.intensity = 1.6; hemi.color.set('#fff0dc'); sun.intensity = 2.6; sun.color.set('#ffe0b0');
      setSky('#ffc38a', '#ffe6c8'); glassMat.color.set('#ffe6c4'); beam.material.opacity = 0.16 + 0.04 * Math.sin(gt * 2);
      blanket.visible = true; spread.visible = false;
      ownerWrap.position.set(0.2, BY + 0.26, -0.4); ownerWrap.rotation.set(0, -Math.PI / 2, 0);
      owner.root.position.set(0, 0, 0); owner.root.rotation.set(-Math.PI / 2, 0, 0);
      const awake = lt > 1.0;
      owner.update(gt, { eyes: awake ? 'normal' : 'closed', still: !awake, yaw: 0.35, look: 0.8, armL: ARM(0, -0.05), armR: ARM(0, 0.05) });
      // 从床尾跑过来 → 低头用额头碰主人
      const run = smooth(clamp(lt / 1.2));
      const jump = lt < 0.5 ? Math.sin(Math.PI * lt / 0.5) * 0.5 : 0;
      catOnBed(lerp(-0.6, 2.0, run), -1.38, Math.PI / 2 - 0.1);
      cat.root.position.y = lerp(0, BY, smooth(lt / 0.5)) + jump;
      const bunt = smooth((lt - 1.3) / 0.4) - 0.6 * smooth((lt - 2.2) / 0.4);
      cat.update(gt, { walk: run < 1 ? 1 : 0, walkHz: 14, tailLean: 0.15, tailCurl: 0.32, tailAmp: 0.08, pitch: 0.3 * bunt, yaw: -0.8 * bunt, push: 0.16 * bunt, tilt: 0.2 * bunt, eyes: bunt > 0.5 ? 'closed' : 'normal', look: 0.6, purr: bunt });
      camTgt = [2.0, 0.95, -0.7]; camPos = [0.6, 5.6, 5.6]; fov = 30;
      L(() => { const [x, y] = proj(cat.anchors.forehead, [0, 0.6, 0]); pop('早！', x, y - 90, 70, '#f39a2a', lt - 1.3); });
      L(() => pill('起床第一个来找你', 540, 1300, 42, '#f39a2a', '#fff', lt - 1.8));
      break;
    }
    case 'howto': {   // 怎么回应
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.position.set(0, 0, 0.3); cat.root.scale.setScalar(0.9); cat.root.rotation.y = 0.25 * Math.sin(lt * 1.1);
      cat.update(gt, { dropY: drop(lt), hop: lt > 0.8 ? 0.4 : 0, yaw: 0.3 * Math.sin(lt * 1.7), tilt: 0.15 * Math.sin(lt * 2.1), eyes: lt > 2.6 ? 'happy' : 'normal' });
      ['① 慢慢靠近，停在半路', '② 让它自己贴上来', '③ 别按它的头，别抓着不放']
        .forEach((s, i) => L(() => pill(s, 540, 330 + i * 125, 50, '#ffffff', INK, lt - 0.3 - i * 0.65)));
      camTgt = [0, 1.15, 0]; camPos = [0, 2.0, 9.0]; fov = 30;
      L(() => pop('试试看！', 540, 760, 76, PINK, lt - 2.5));
      break;
    }
    case 'end': break;
  }
  camera.fov = fov; camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const CALM = { hook: 1, touch: 1, palm: 1, night: 1, trust: 1, wait: 1, initiate: 1 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  if (name === 'end') {   // 黑屏 + 暖色大字 + 右下角小粉色像素爱心
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const a1 = smooth((lt - 0.35) / 0.8), a2 = smooth((lt - 1.3) / 0.8);
    ctx.globalAlpha = a1; txt('它贴的不是额头，', 540, 850 - 10 * (1 - a1), 92, '#ffd39a');
    ctx.globalAlpha = a2; txt('是把你划进了', 540, 1000 - 10 * (1 - a2), 92, '#ffbe8c'); txt('自己人里。', 540, 1135 - 10 * (1 - a2), 104, '#ffa088');
    ctx.globalAlpha = 1;
    const ha = smooth((lt - 2.2) / 0.5), beat = 1 + 0.08 * Math.max(0, Math.sin(lt * 5)) ** 8;
    ctx.save(); ctx.translate(970, 1770); ctx.scale(beat, beat); pixelHeart(-35, -30, 10, '#ff8fb8', ha); ctx.restore();
    return out.toDataURL('image/jpeg', 0.9);
  }
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  const calm = !!CALM[name];
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (安静的镜头幅度小一点)
  const push = 1 - (calm ? 0.07 : 0.05) * (lt / dur) - (calm ? 0.05 : 0.13) * (1 - back(lt / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = (calm ? 0.035 : 0.09) * dir.length() / 5;
  pos.x += amp * Math.sin(lt * 0.9 + i); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (name === 'night') { ctx.fillStyle = 'rgba(20,20,60,0.12)'; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f());
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (name === 'howto' && lt > dur - 0.5) { ctx.fillStyle = `rgba(0,0,0,${smooth((lt - dur + 0.5) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
