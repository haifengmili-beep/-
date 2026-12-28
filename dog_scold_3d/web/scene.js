// 《假如你每骂狗狗一句，它就多一招讨好技能》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles,
         makeDog } from './lib.js';
import { makeGirl, patTex } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 被骂次数, 字幕, 英文, 新技能, 看起来像, 主人这句]
const SCENES = [
  [3.0, 'title', 0, '', '', '', '', ''],
  [3.2, 's1', 1, '骂第1句：眯起眼睛\n不敢直直地看你', 'Scold #1: It squints and stops looking you in the eye.', '眯眯眼', '在偷笑', '沙发是你咬的？！'],
  [3.2, 's2', 2, '第2句：嘴角往后咧\n露出“讨好式笑脸”', 'Scold #2: Lips pull back into an appeasing grin.', '咧嘴笑', '越骂越开心', '你还笑？！'],
  [3.0, 's3', 3, '第3句：耳朵往后一贴\n变成飞机耳', 'Scold #3: Ears flatten back — airplane ears.', '飞机耳', '准备起飞', '看着我！'],
  [3.0, 's4', 4, '第4句：疯狂舔嘴巴\n还偷偷打哈欠', 'Scold #4: Lip licking, then a sneaky yawn.', '舔嘴+哈欠', '根本没在听', '说了多少遍了！'],
  [3.0, 's5', 5, '第5句：身子压低\n尾巴夹着小幅快摇', 'Scold #5: Body goes low, tail tucked and wagging fast.', '压低身体', '在撒娇', '拖鞋也是你干的！'],
  [3.2, 's6', 6, '第6句：直接翻肚皮\n“我投降！”', 'Scold #6: Belly up. "I surrender!"', '翻肚皮', '耍赖', '……你起来！'],
  [3.6, 'max', 100, '骂到第100句：全部技能一起放\n主人先绷不住了', 'Scold #100: Every move at once. The owner cracks first.', '全技能连招', '笑死', '你……噗'],
  [4.6, 'why', 0, '这些叫“安抚信号”\n意思是：别生气，我没有恶意', 'These are "calming signals": please calm down, I mean no harm.', '', '', ''],
  [4.2, 'guilt', 0, '研究发现：“认错脸”多半是被你的语气吓的\n它不一定知道自己错在哪', "Studies suggest the 'guilty look' is mostly a reaction to your tone, not proof it knows what it did.", '', '', ''],
  [4.8, 'back', 0, '所以好好说就行啦\n它不是在笑你，是在求和', "So go easy — it was never laughing at you. It was making peace.", '和好了', '', ''],
  [3.6, 'end', 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const SCOLD = ['s1', 's2', 's3', 's4', 's5', 's6', 'max'];
const DANMAKU = ['哈哈哈哈笑死', '这谁骂得下去', '我家狗一模一样', '眯眯眼杀我', '翻肚皮犯规', '骂不下去了', 'awsl',
  '心都化了', '+1', '求和三连', '狗：我错了但我不说', '主人破防', '飞机耳哈哈哈', '这是在笑吗', '好会啊'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d5e';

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

// ------------------------------------------------------------------ 卧室 + "案发现场"
const room = new THREE.Group(); scene.add(room);
const curtains = [];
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
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(0.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 0.4, 4.2], [2.9, 0.16, 0.4, 2.2], [0.16, 2.1, -1.0, 3.2], [0.16, 2.1, 1.8, 3.2], [0.1, 1.9, 0.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const x of [-1.35, 2.15]) {   // 窗帘 (轻轻飘)
    const piv = new THREE.Group(); piv.position.set(x, 4.4, -3.2); room.add(piv);
    const c = box(0.55, 2.6, 0.1, '#fff1b8', 0.05); c.position.y = -1.3; piv.add(c); curtains.push(piv);
  }
  // 薄荷色沙发 (被啃了一个洞)
  const sofaM = std('#7fd1c0');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.4, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.4, 1.2, -3.0); room.add(sr);
  for (const x of [-2.95, 0.15]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  const hole = box(0.6, 0.1, 0.5, '#ffffff', 0.05); hole.position.set(-0.8, 0.82, -2.3); room.add(hole);
  // 狗窝 + 绿植 + 地毯
  const bed = mesh(new THREE.TorusGeometry(0.62, 0.22, 12, 24), std('#f6b26b')); bed.rotation.x = -Math.PI / 2; bed.position.set(2.6, 0.2, -2.3); room.add(bed);
  const cush = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 24), std('#ffe7b8')); cush.position.set(2.6, 0.08, -2.3); room.add(cush);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.4, 0.25, -2.7); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.28 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.1, 0.015, 0.4); room.add(rug);
}
// 被咬破的抱枕 + 棉絮 + 拖鞋
const pillow = box(0.75, 0.25, 0.6, '#ffd36e', 0.1); pillow.position.set(-1.15, 0.13, 1.25); pillow.rotation.y = 0.5; room.add(pillow);
const fluff = []; { const r = rng(4); for (let i = 0; i < 14; i++) { const f = box(0.13 + r() * 0.08, 0.1, 0.13, '#ffffff', 0.05); f.userData = { x: -1.6 + r() * 2.6, z: 0.6 + r() * 1.4, ph: r() * 6, air: i < 6 }; room.add(f); fluff.push(f); } }
const slipper = new THREE.Group(); slipper.position.set(1.3, 0, 1.5); slipper.rotation.y = -0.9; room.add(slipper);
{ const s1 = box(0.32, 0.1, 0.62, '#ff8fb1', 0.05); s1.position.y = 0.05; slipper.add(s1); const s2 = box(0.32, 0.12, 0.25, '#ffffff', 0.05); s2.position.set(0, 0.14, 0.12); slipper.add(s2); }
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const dog = makeDog(); scene.add(dog.root);
const girl = makeGirl('E'); scene.add(girl.root);   // 造型 E: 长卷发 + 粉色棒球帽 + 爱心大T + 牛仔短裤
const person = { root: girl.root, update(t, o = {}) { girl.root.visible = true; girl.update(t, { ...o, keepPos: false }); } };
// 小狗穿同款: 粉色棒球帽 (白标签 + 粉菱形) + 天空蓝爱心领巾
{
  const cap = new THREE.Group(), cm = std('#ff8fab'), w = 0.82, dd = 0.72;
  const crown = box(w, w * 0.32, dd, cm, w * 0.14); crown.position.y = w * 0.1; cap.add(crown);
  const brim = box(w * 0.8, w * 0.05, dd * 0.5, cm, 0.02); brim.position.set(0, -w * 0.03, dd * 0.68); brim.rotation.x = 0.12; cap.add(brim);
  const btn = box(w * 0.1, w * 0.06, w * 0.1, '#ffffff', 0.01); btn.position.y = w * 0.28; cap.add(btn);
  const logo = box(w * 0.22, w * 0.16, 0.02, '#ffffff', 0.01); logo.position.set(0, w * 0.12, dd / 2 + 0.005); cap.add(logo);
  const dia = box(w * 0.09, w * 0.09, 0.02, '#ff6f91', 0.01); dia.position.set(0, w * 0.12, dd / 2 + 0.015); dia.rotation.z = Math.PI / 4; cap.add(dia);
  cap.position.set(0, 0.97, 0.06); cap.rotation.z = 0.12; dog.headPivot.add(cap);
  const band = mesh(new THREE.ConeGeometry(0.5, 0.56, 3), std('#ffffff', { map: patTex('heart', '#86bdf0', ['#ffffff', '#ff8fab']), emissive: new THREE.Color('#86bdf0'), emissiveIntensity: 0.15 }));
  band.scale.z = 0.22; band.rotation.set(Math.PI, 0, 0); band.position.set(0, 0.66, 0.34); dog.bodyPivot.add(band);
  dog.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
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
function bubble(s, x, y, age, tailX) {   // 主人的话: 白色对话气泡
  if (age < 0) return;
  const k = back(age / 0.3), size = 54; y += 5 * Math.sin(age * 4);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 70, h = 110;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 40); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tailX - 20, h / 2 - 3); ctx.lineTo(tailX + 30, h / 2 + 50); ctx.lineTo(tailX + 30, h / 2 - 3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tailX - 20, h / 2); ctx.lineTo(tailX + 30, h / 2 + 50); ctx.lineTo(tailX + 30, h / 2); ctx.stroke();
  txt(s, 0, 2, size, '#d23a55');
  ctx.restore();
}
function anger(x, y, s, gt) {   // 💢 生气符号: 四段向里弯的弧
  s *= 1 + 0.15 * Math.sin(gt * 12);
  ctx.strokeStyle = RED; ctx.lineWidth = s * 0.22; ctx.lineCap = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const a = Math.atan2(-sy, -sx);
    ctx.beginPath(); ctx.arc(x + sx * s, y + sy * s, s * 0.75, a - 0.55, a + 0.55); ctx.stroke();
  }
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, n, , , skill, looks] = sc;
  if (!skill) return;
  const x = 34, y = 330;
  const isBack = name === 'back';
  txt(isBack ? '心情' : '被骂次数', x, y, 46, '#fff', INK, 8, 'left');
  txt(isBack ? 'M O O D' : 'S C O L D   C O U N T', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  const v = isBack ? '♥' : name === 'max' ? String(Math.round(lerp(6, 100, smooth(lt / 1.6)))) : String(n);
  txt(v, x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(v).width;
  if (!isBack) txt('句', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  const lines = isBack ? ['状态: 放松', '尾巴: 高高地摇'] : [`新技能: ${skill}`, `看起来像: ${looks}`];
  lines.forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(isBack ? '和好了' : '+1 讨好技能', x + 120, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.max], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 64; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 180, y = 130 + Math.floor(r() * 9) * 50;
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
const DOGP = [-0.25, 0, 0.7];

// 前几招累计: 骂到第几句, 狗狗就把之前的技能一起用上
function dogPose(n, lt, gt) {
  const k = smooth((lt - 0.8) / 0.5);                  // 新技能出现
  const has = i => (i < n ? 1 : i === n ? k : 0);
  const o = { eyes: 'normal', squint: has(1) * 0.92, ears: has(3), mouth: n >= 2 ? 'grin' : 'w', grin: has(2),
              low: has(5) * 0.9, tailLow: Math.max(has(3) * 0.5, has(5)), wag: 1, belly: has(6), yaw: -0.12, look: -0.5 };
  if (n === 2 && k < 0.05) o.mouth = 'w';
  if (n === 4) {                                         // 先舔嘴, 再打哈欠
    if (lt > 0.8 && lt < 1.9) o.lick = true;
    if (lt >= 1.9) { o.mouth = 'yawn'; o.yaw_ = 1; o.yawn = smooth((lt - 1.9) / 0.35) * (1 - smooth((lt - 2.7) / 0.3)); o.squint = 1; o.pitch = -0.2 * o.yawn; }
  }
  if (n >= 5 && n !== 6) { o.lick = n === 5 && (lt % 1.4) < 0.5; }
  if (n >= 6) { o.yaw = -0.1; o.tilt = -0.3 * has(6); o.ears = 1; o.tailLow = 1; o.wag = 1.4; }
  if (lt < 0.25) o.dropY = 0.25 * Math.sin(lt / 0.25 * Math.PI);   // 被骂瞬间一哆嗦
  return o;
}

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; dog.root.visible = false; person.root.visible = false;
  hearts.forEach(h => h.visible = false);
  dog.root.position.set(...DOGP); dog.root.rotation.set(0, -0.35, 0); dog.root.scale.setScalar(1);
  person.root.position.set(1.25, 0, -0.35); person.root.rotation.set(0, -0.75, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.x = 0.06 + 0.05 * Math.sin(gt * 1.3 + i); c.rotation.z = 0.04 * Math.sin(gt * 0.9 + i * 2); });
  fluff.forEach((f, i) => { const u = f.userData; f.position.set(u.x + (u.air ? 0.2 * Math.sin(gt * 0.7 + u.ph) : 0), u.air ? 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(gt * 0.6 + u.ph)) : 0.05, u.z); f.rotation.set(gt * (u.air ? 0.8 : 0) + u.ph, u.ph, 0); });
  let camPos = [0.3, 2.3, 10.5], camTgt = [0.35, 1.45, 0];
  const idx = SCOLD.indexOf(name);
  if (idx >= 0) {
    const n = idx + 1;
    const o = name === 'max' ? null : dogPose(n, lt, gt);
    if (name !== 'max') {
      dog.root.rotation.y = 0.12;
      dog.update(gt, o);
      person.update(lt, { angry: true, point: lt < 2.2, hip: true, headYaw: -0.2, look: -0.8, headPitch: 0.12 });
      // 前 0.8 秒看全景 (主人在骂), 然后推到狗狗脸上看新技能
      const c = smooth((lt - 0.7) / 0.6);
      const low = n === 6 ? 0.5 * smooth((lt - 0.8) / 0.5) : n === 5 ? 0.2 : 0;
      camPos = [lerp(0.3, -0.15, c), lerp(2.7, 1.7 - low, c), lerp(12.6, 6.6, c)];
      camTgt = [lerp(0.35, -0.2, c), lerp(1.85, 1.05 - low * 1.1, c), lerp(0, 0.75, c)];
      if (n === 6) {   // 翻肚皮: 镜头跟着侧躺的大头
        dog.root.updateMatrixWorld(true);
        const hp = new THREE.Vector3(0, 0.45, 0.3); dog.headPivot.localToWorld(hp);
        const tg = [lerp(0.35, hp.x - 0.35, c), lerp(1.85, hp.y + 0.15, c), lerp(0, hp.z, c)];
        camTgt = tg; camPos = [lerp(0.3, tg[0] - 0.3, c), lerp(2.7, tg[1] + 0.5, c), lerp(12.6, tg[2] + 7.6, c)];
      }
      L(() => { const [x, y] = proj(person.root, [0, 3.35, 0]); bubble(sc_line(name), clamp(x - 150, 300, 760), y - 70, lt - 0.05, 90); anger(x + 110, y + 40, 40, gt); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.15, 0.2]); if (n === 6) pill(SCENES[IDX[name]][5], 540, 1300, 54, PINK, '#fff', lt - 1.1); else pill(SCENES[IDX[name]][5], clamp(x, 260, 820), y - 30, 54, PINK, '#fff', lt - 1.1); });
      if (n === 1) L(() => { const [x, y] = proj(dog.headPivot, [0.7, 0.5, 0.5]); pop('（不敢看）', clamp(x + 60, 200, 880), y, 46, LAV, lt - 1.6); });
      if (n === 2) L(() => pop('这是……笑？', 540, 560, 72, LAV, lt - 1.8));
      if (n === 4) L(() => pop('哈~欠~', 760, 600, 70, SKY, lt - 2.0));
      if (n === 6) L(() => pop('投降！', 540, 600, 96, RED, lt - 1.5));
    } else {   // 高潮: 所有技能循环连招, 主人笑场
      const ph = Math.floor(lt * 2.2) % 4;
      dog.update(gt, { squint: 1, ears: 1, mouth: ph === 2 ? 'yawn' : 'grin', yawn: 0.8, lick: ph === 1, low: 0.9, tailLow: 1, wag: 1.6,
                       belly: ph === 3 ? 1 : 0.25 + 0.25 * Math.sin(lt * 6), hop: 0.5, tilt: 0.3 * Math.sin(lt * 5), yaw: -0.2 });
      dog.root.rotation.y = -0.35 + 0.4 * Math.sin(lt * 3);
      const laugh = lt > 1.9;
      person.update(lt, laugh ? { laugh: true, headYaw: -0.3, headPitch: -0.1 } : { angry: true, point: true, headYaw: -0.2, look: -0.8 });
      camPos = [0.4, 2.4, 10.2]; camTgt = [0.3, 1.65, 0.2];
      L(() => { if (!laugh) { const [x, y] = proj(person.root, [0, 3.35, 0]); bubble(['你！', '还来！', '不许笑！', '你……'][Math.floor(lt * 2.5) % 4], clamp(x - 120, 300, 760), y - 70, lt % 0.4, 70); anger(x + 110, y + 40, 46, gt); } });
      L(() => { if (laugh) { const [x, y] = proj(person.root, [0, 3.35, 0]); pop('噗哈哈哈', clamp(x - 60, 260, 820), y - 60, 80, PINK, lt - 1.9); } });
      L(() => { const sk = ['眯眼', '咧嘴', '飞机耳', '舔嘴', '哈欠', '压低', '翻肚皮'];
        sk.forEach((s, i) => { const a = (i / 7) * Math.PI * 2 + lt * 1.5; pill(s, 540 + 380 * Math.cos(a), 1000 + 260 * Math.sin(a), 38, ['#e8587e', LAV, SKY, MINT, '#f0a23a', '#e8587e', LAV][i], '#fff', lt - 0.2 - i * 0.12); }); });
    }
    return finish(camPos, camTgt);
  }
  switch (name) {
    case 'title': {
      dog.root.position.set(-0.3, 0, 0.7); dog.root.rotation.y = -0.2;
      dog.update(gt, { hop: 1, mouth: 'open', tongue: true, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), wag: 1.5, dropY: drop(lt) });
      person.update(lt, { wave: true });
      camPos = [0.2, 2.6, 12.5]; camTgt = [0.3, 1.6, 0];
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(0, 0, 0.3); dog.root.rotation.y = 0.35 * Math.sin(lt * 0.8);
      const cur = clamp(Math.floor((lt - 0.3) / 0.9), 0, 3);
      const pose = [{ squint: 0.92 }, { mouth: 'grin', squint: 0.6 }, { lick: true }, { ears: 1, low: 0.8, tailLow: 1 }][cur];
      dog.update(gt, { dropY: drop(lt), yaw: -0.2 * Math.sin(lt * 1.3), tilt: 0.12 * Math.sin(lt * 1.9), ...pose });
      [['眯眼 = 不跟你对视（瞪眼像挑衅）', PINK], ['咧嘴 = 讨好，不是嘲笑', LAV], ['舔嘴、打哈欠 = 我有点紧张', SKY], ['飞机耳、翻肚皮 = 我认输，别生气', MINT]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 300 + i * 112, 40, i === cur ? c : '#ffffff', i === cur ? '#fff' : INK, lt - 0.3 - i * 0.9)));
      camPos = [0, 2.0, 8.6]; camTgt = [0, 1.15, 0];
      break;
    }
    case 'guilt': {
      room.visible = false; stage.visible = true; stage.material.color.set('#b8d2f5'); setSky('#7fa9ea', '#cfe0fb');
      dog.root.position.set(-0.55, 0, 0.5); dog.root.rotation.y = 0.35;
      dog.update(gt, { dropY: drop(lt), eyes: 'puppy', brow: 1, ears: 0.8, low: 0.5, tailLow: 0.8, pitch: 0.15, look: 0.5, lookY: -0.8, squint: (lt % 2) < 0.15 ? 0.6 : 0 });
      person.root.position.set(1.2, 0, -0.2); person.root.rotation.y = -0.7;
      person.update(lt, { angry: lt < 2.4, point: lt < 2.4, shock: lt >= 2.4, headYaw: -0.2 });
      L(() => pill('主人语气凶 → 认错脸 ↑↑', 540, 330, 44, PINK, '#fff', lt - 0.4));
      L(() => pill('其实做没做错 → 差别不大', 540, 450, 44, SKY, '#fff', lt - 1.4));
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.2, 0.2]); pop('？', x, y, 90, LAV, lt - 2.4); });
      camPos = [0.2, 2.3, 10.4]; camTgt = [0.3, 1.55, 0];
      break;
    }
    case 'back': {     // 主人蹲下摸摸头, 狗狗真正的笑: 嘴巴放松张开, 尾巴高高摇
      const c = smooth(lt / 1.2);
      person.root.position.set(lerp(1.25, 0.95, c), 0, lerp(-0.35, 0.1, c)); person.root.rotation.y = -0.9;
      person.update(lt, { crouch: c, pet: lt > 1.0, headYaw: -0.1, headPitch: 0.15, laugh: lt > 2.8 });
      const happy = smooth((lt - 1.2) / 0.4);
      dog.update(gt, happy < 0.5 ? { squint: 0.9, ears: 1, mouth: 'grin', low: 0.8, tailLow: 1 }
        : { eyes: 'happy', mouth: 'open', tongue: true, pant: true, wag: 2, hop: lt > 2.6 ? 0.7 : 0, yaw: 0.25, tilt: 0.2 * Math.sin(lt * 2), pitch: -0.15 });
      hearts.forEach((h, i) => { if (lt < 1.4) return; h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe6d6');
      L(() => pill('平静地说“不行”，再教它做对的事', 540, 330, 40, MINT, '#fff', lt - 1.6));
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.15, 0.2]); pop('这才是真的笑', clamp(x, 280, 800), y - 20, 58, PINK, lt - 1.5); });
      camPos = [0.0, 2.0, 8.8]; camTgt = [0.3, 1.2, 0.3];
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.position.set(0, 0, 0.3); dog.root.scale.setScalar(0.8); dog.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.6, eyes: 'happy', mouth: 'open', tongue: true, wag: 2, dropY: drop(lt), yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2, 0.5 + u * 4, -0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  return finish(camPos, camTgt);
}
function sc_line(name) { return SCENES[IDX[name]][7]; }
function finish(camPos, camTgt) { camera.fov = 30; camera.updateProjectionMatrix(); return { camPos, camTgt }; }

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 高潮段震屏
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = name === 'max' ? 0.035 : (SCOLD.includes(name) && lt < 0.3 ? 0.03 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.12 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.06 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如你每骂狗狗一句', 0, -58, 70, INK); txt('它就多一招讨好技能', 0, 52, 74, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 750, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它的眯眼笑，是在说“别生气啦”', 540, 560, 62, '#ffffff', '#c23f74', 12);
    txt('你家狗狗被骂时什么表情？', 540, 690, 56, INK, '#ffffff', 10);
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

// ------------------------------------------------------------------ 封面 (专门摆拍, 1080x1920; 正中 1080x1440 裁出来就是 3:4 封面)
// 标题和两张脸都放在正中 1080x810 (y 555~1365) 里, 抖音怎么裁都不会切到
const coverSofa = new THREE.Group(); coverSofa.visible = false; scene.add(coverSofa);
{
  const m = std('#6fd0bd');
  const a = box(2.5, 0.9, 1.9, m, 0.16); a.position.y = -0.45; coverSofa.add(a);
  const h = box(0.5, 0.06, 0.4, '#ffffff', 0.03); h.position.set(-0.85, 0.01, 0.6); coverSofa.add(h);
  const r = rng(8);
  for (let i = 0; i < 9; i++) { const f = box(0.15 + r() * 0.1, 0.12, 0.15, '#ffffff', 0.05); f.position.set(-1.1 + r() * 2.2, 0.06, 0.6 + r() * 0.3); f.rotation.set(r(), r() * 3, r()); coverSofa.add(f); }
}
const coverBg = canvasTex(W, H, (g) => {
  const rays = (cx, cy, a, b) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b;
    for (let i = 0; i < 24; i += 2) { const q = i / 24 * Math.PI * 2, e = (i + 1) / 24 * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 2600 * Math.cos(q), cy + 2600 * Math.sin(q)); g.lineTo(cx + 2600 * Math.cos(e), cy + 2600 * Math.sin(e)); g.fill(); } };
  rays(360, 1130, '#ffc93c', '#ffda6b');                                  // 狗狗这边: 阳光黄
  g.save(); g.beginPath(); g.moveTo(760, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(560, H); g.clip();
  rays(830, 1050, '#f0506e', '#f76d86'); g.restore();                      // 主人这边: 火气红
  g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.beginPath(); g.moveTo(760, -10); g.lineTo(560, H + 10); g.stroke();
});
window.renderCover = () => {
  room.visible = false; stage.visible = false; skyDome.visible = false; sparkRoom.visible = false; petals.visible = false;
  hearts.forEach(h => { h.visible = false; });
  scene.background = coverBg; coverSofa.visible = true;
  hemi.intensity = 1.9; hemi.color.set('#fff6ee'); sun.intensity = 2.1; sun.position.set(-2, 7, 9);
  const t = 0.62;
  dog.root.position.set(-0.56, 0.98, 0.9); dog.root.rotation.set(0, 0.14, 0);
  dog.update(t, { squint: 1, mouth: 'bigGrin', ears: 0.45, tilt: 0.02, yaw: 0.02, wag: 1.5 });
  coverSofa.position.set(-0.68, 0.98, 0.35);
  girl.root.position.set(1.1, 0, -0.3); girl.root.rotation.set(0, -0.55, 0);
  girl.update(0.561, { keepPos: true, angry: true, point: true, hip: true, headYaw: 0.1, look: -0.9, headPitch: 0.1 });
  camera.fov = 30; camera.updateProjectionMatrix();
  camera.position.set(0.12, 2.95, 10.5); camera.lookAt(0.12, 2.82, 0); camera.updateMatrixWorld();
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0);
  const title = (s, y, size, fill) => {
    ctx.save(); ctx.translate(540, y); ctx.rotate(-0.025);
    txt(s, 0, 8, size, INK, INK, 44); txt(s, 0, 0, size, '#ffffff', '#ffffff', 26); txt(s, 0, 0, size, fill, fill, 5); ctx.restore();
  };
  title('你家狗狗被骂时', 632, 108, INK);
  title('为啥眯眼笑？', 768, 146, '#f0304f');
  // 主人的话 + 生气符号 (在 3:4 裁切范围里, 被 4:3 裁掉也不影响标题)
  ctx.save(); ctx.translate(520, 385); ctx.rotate(-0.05); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-300, -95, 600, 190, 70); ctx.stroke(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(130, 92); ctx.lineTo(215, 150); ctx.lineTo(215, 92); ctx.stroke(); ctx.fill();
  txt('你还笑？！', 32, 6, 116, INK, INK, 3); ctx.restore();
  ctx.save(); ctx.shadowColor = '#ffffff'; for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6], [-4, -4], [4, 4], [-4, 4], [4, -4]]) { ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; anger(935, 385, 56, 0.13); } ctx.restore();
  return out.toDataURL('image/png');
};
window.READY = true;
