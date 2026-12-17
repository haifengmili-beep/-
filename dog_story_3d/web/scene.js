// 《狗狗见面的礼仪》剧情版 3D — three.js 场景 + 分镜镜头系统 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 剧本/分镜见 ../剧本_分镜.md
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeGirlE } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// n: 第几条礼仪 (HUD), caps: [[起始秒, 中文字幕, 英文]], sig/mean: HUD 状态行
const SCENES = [
  { name: 'hook', dur: 3.0, caps: [[0, '直接冲上去打招呼？\n对方只会觉得：你要干嘛！', 'Charging in to say hi? The other dog just thinks: what do you want?!']] },
  { name: 'title', dur: 2.8 },
  { name: 'curve', dur: 4.0, n: 1, sig: '弧线靠近', mean: '我很友好', caps: [[0, '礼仪1：见面不走直线\n绕个弧线，慢慢靠近', 'Rule 1: No beeline. Approach in a gentle curve.']] },
  { name: 'sniff', dur: 3.6, n: 2, sig: '闻一闻', mean: '认识一下', caps: [[0, '礼仪2：闻屁股＝打招呼\n气味里藏着“我是谁”', 'Rule 2: A sniff is a hello. Scent says who you are.']] },
  { name: 'eyes', dur: 3.8, n: 3, sig: '移开视线', mean: '不跟你较劲', caps: [[0, '礼仪3：不要一直盯着看\n移开视线、慢慢眨眼更友好', "Rule 3: Don't stare. Looking away and slow blinks are polite."]] },
  { name: 'bow', dur: 4.4, n: 4, sig: '玩耍鞠躬', mean: '只是玩哦', caps: [[0, '礼仪4：玩耍鞠躬\n前低后高＝“来玩吧，闹着玩的”', "Rule 4: The play bow: front down, rear up. \"Let's play, just for fun!\""]] },
  { name: 'calm', dur: 4.4, n: 5, sig: '哈欠/舔鼻子', mean: '冷静一下', caps: [
    [0, '人也会犯错：\n从头顶伸手，狗狗会有压力', 'People slip up too: a hand from above feels like pressure.'],
    [2.6, '礼仪5：打哈欠、舔鼻子\n常是“我有点紧张，冷静一下”', 'Rule 5: Yawning and nose-licking often mean "I\'m a bit tense, let\'s calm down."']] },
  { name: 'human', dur: 4.6, n: 6, sig: '侧身蹲低', mean: '我不吓你', caps: [[0, '礼仪6（给人类）：先问主人\n侧身蹲低，手放低让它先闻', 'Rule 6, for humans: ask first, turn sideways, crouch, offer a low hand.']] },
  { name: 'why', dur: 4.4, caps: [[0, '狗狗主要靠气味和肢体语言交流\n这些礼仪都在说：我没有恶意', 'Dogs talk with scent and body language. Every rule says: I mean no harm.']] },
  { name: 'payoff', dur: 4.6, n: 6, done: true, caps: [[0, '学会礼仪的豆豆\n到哪都能交到好朋友', 'With good manners, Doudou makes friends anywhere.']] },
  { name: 'end', dur: 3.6 },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8445a';
// 镜头切点: 返回当前是第几个镜头 + 镜头内时间
function shot(lt, cuts, dur) {
  let k = 0; while (k + 1 < cuts.length && lt >= cuts[k + 1]) k++;
  return { k, st: lt - cuts[k], sd: (cuts[k + 1] ?? dur) - cuts[k] };
}

// ------------------------------------------------------------------ renderer (不加景深/滤镜, 画面保持清晰)
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.4, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff6f0', '#9cc98a', 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3e2', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#5fa8ee') }, bot: { value: new THREE.Color('#c6e4fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 公园
const park = new THREE.Group(); scene.add(park);
const trees = [], clouds = [], flowers = [];
{
  const grass = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7fcf6a'; g.fillRect(0, 0, w, h);
    const r = rng(4);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,160,70,0.35)' : 'rgba(190,240,150,0.35)'; g.fillRect(r() * w, r() * h, 3, 9 + r() * 8); }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(10, 10);
  const ground = mesh(new THREE.PlaneGeometry(80, 80), std('#ffffff', { map: grass }), false, true); ground.rotation.x = -Math.PI / 2; park.add(ground);
  const sand = mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.02, 64), std('#f6dcae'), false, true); sand.position.set(0, 0.01, 0.4); park.add(sand);
  // 白色尖栅栏
  for (let i = -24; i <= 24; i++) { const p = box(0.18, 0.9, 0.08, '#ffffff', 0.03); p.position.set(i * 0.5, 0.45, -6); park.add(p); }
  for (const y of [0.3, 0.7]) { const rail = box(24.5, 0.1, 0.06, '#ffffff', 0.02); rail.position.set(0, y, -6.05); park.add(rail); }
  // 马卡龙小楼
  const winTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0)';
    for (let y = 24; y < h - 20; y += 52) for (const x of [22, 74]) { g.fillStyle = '#9fd4f7'; g.fillRect(x, y, 32, 34); g.fillStyle = '#ffffff'; g.fillRect(x + 14, y, 4, 34); }
  });
  const cols = ['#f48fb1', '#ffd36b', '#9ad3f5', '#b9a1f0', '#ff9e80', '#8fdcb5'];
  const r = rng(12);
  for (let i = 0; i < 12; i++) {
    const x = -15 + i * 2.7 + r() * 0.6, h = 3 + r() * 4, z = -12 - r() * 3;
    const b = mesh(rbox(2.2, h, 2.0, 0.12), std(cols[i % 6], { map: winTex })); b.position.set(x, h / 2, z); park.add(b);
    const roof = mesh(new THREE.ConeGeometry(1.7, 1.2, 4), std(['#e8588a', '#8464c4', '#ff8a5c'][i % 3])); roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 0.6, z); park.add(roof);
  }
  // 方块树
  for (const [x, z, s] of [[-4.2, -3.6, 1.1], [4.4, -3.2, 1.0], [-6.5, -1.0, 1.2], [6.8, -0.5, 1.15], [-2.0, -7.5, 1.3], [2.8, -8, 1.2]]) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); park.add(t);
    const trunk = box(0.4, 1.6, 0.4, '#b98252', 0.06); trunk.position.y = 0.8; t.add(trunk);
    const crown = new THREE.Group(); crown.position.y = 1.6; t.add(crown);
    for (const [cx, cy, cz, cs, c] of [[0, 0.6, 0, 1.5, '#5cbf63'], [0.5, 1.2, 0.2, 1.0, '#7bd46e'], [-0.5, 1.1, -0.1, 1.0, '#4fae5a'], [0, 1.7, 0, 0.8, '#8fe07d']]) {
      const m = box(cs, cs, cs, c, 0.12); m.position.set(cx, cy, cz); crown.add(m);
    }
    trees.push(crown);
  }
  // 云
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(); c.position.set(-20 + i * 8, 9 + (i % 3) * 1.6, -30 - (i % 2) * 6); scene.add(c);
    for (const [x, y, s] of [[0, 0, 2.2], [1.6, 0.3, 1.6], [-1.5, 0.1, 1.5], [0.5, 1.0, 1.4]]) { const m = mesh(rbox(s * 1.3, s, s, 0.3), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 }), false, false); m.position.set(x, y, 0); c.add(m); }
    clouds.push(c);
  }
  // 小花
  const fc = ['#ff7aa8', '#ffd34d', '#ffffff', '#b28cff', '#ff9e80'];
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, d = 4.2 + r() * 4;
    const f = new THREE.Group(); f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.6 - 1); park.add(f);
    const st_ = box(0.04, 0.28, 0.04, '#4fae5a', 0.01); st_.position.y = 0.14; f.add(st_);
    const hd = box(0.16, 0.12, 0.16, fc[i % 5], 0.04); hd.position.y = 0.32; f.add(hd);
    flowers.push(f);
  }
}
// ------------------------------------------------------------------ 走位 (开场冲过去 / 礼仪1 弧线)
const P0 = new THREE.Vector3(-3.4, 0, 2.4), B0 = new THREE.Vector3(1.3, 0, -0.6);
const dAB = B0.clone().sub(P0).normalize(), STOP = B0.clone().addScaledVector(dAB, -1.85);
const A1 = new THREE.Vector3(0.4, 0, 0.8), ACtl = new THREE.Vector3(-1.3, 0, 4.1);
const bez = (u, a = P0, c = ACtl, b = A1) => new THREE.Vector3().copy(a).multiplyScalar((1 - u) ** 2).addScaledVector(c, 2 * u * (1 - u)).addScaledVector(b, u * u);
const straightTiles = [], curveTiles = [];
for (let i = 0; i < 13; i++) {
  const u = (i + 0.5) / 14, p = P0.clone().lerp(B0, u);
  const m = mesh(rbox(0.16, 0.04, 0.3, 0.02), std(RED, { emissive: RED, emissiveIntensity: 0.25 }), false, false);
  m.position.set(p.x, 0.04, p.z); m.rotation.y = Math.atan2(dAB.x, dAB.z); park.add(m); straightTiles.push(m);
}
for (let i = 0; i < 18; i++) {
  const u = (i + 0.5) / 18, p = bez(u), q = bez(u + 0.01);
  const m = mesh(rbox(0.16, 0.04, 0.3, 0.02), std(MINT, { emissive: MINT, emissiveIntensity: 0.25 }), false, false);
  m.position.set(p.x, 0.045, p.z); m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); park.add(m); curveTiles.push(m);
}
const stage = mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const dogA = makeDog('doudou', 0); scene.add(dogA.root);   // 豆豆 (主角)
const dogB = makeDog('sky', 3); scene.add(dogB.root);      // 团子
const dogC = makeDog('choco', 5); scene.add(dogC.root);    // 可可
const girl = makeGirlE(); scene.add(girl.root);            // 小E
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparks = makeSparkles(40, [16, 8, 10], '#fffbe8', 0.7, 7, 0.12); scene.add(sparks);
const petals = makeSparkles(26, [16, 9, 10], '#ffa8c8', 0.9, 11, -0.35); scene.add(petals);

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
  ctx.fillStyle = 'rgba(66,38,63,0.25)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 4, y - size * 0.78 + 6, w, size * 1.56, size * 0.78); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, col = INK) {   // 白色对话气泡, 尾巴朝下
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5 * k;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.moveTo(x - 18 * k, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 26 * k); ctx.lineTo(x + 18 * k, y + h / 2 - 2);
  ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 16 * k, y + h / 2 - 8 * k, 32 * k, 10 * k);
  txt(s, x, y + 2, size, col);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function mark(ok, x, y, age, s = 70) {   // 大大的 ✓ / ✗
  if (age < 0) return; s *= back(age / 0.3);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, s * 0.75, 0, 7); ctx.fill();
  ctx.strokeStyle = ok ? MINT : RED; ctx.lineWidth = s * 0.2; ctx.beginPath();
  if (ok) { ctx.moveTo(x - s * 0.38, y); ctx.lineTo(x - s * 0.08, y + s * 0.3); ctx.lineTo(x + s * 0.4, y - s * 0.32); }
  else { ctx.moveTo(x - s * 0.32, y - s * 0.32); ctx.lineTo(x + s * 0.32, y + s * 0.32); ctx.moveTo(x + s * 0.32, y - s * 0.32); ctx.lineTo(x - s * 0.32, y + s * 0.32); }
  ctx.stroke();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  if (!sc.n) return;
  ctx.save(); ctx.translate(20, 470); ctx.scale(0.8, 0.8); ctx.translate(-20, -470);
  const x = 34, y = 540, sig = sc.sig;
  ctx.fillStyle = 'rgba(66,38,63,0.32)'; ctx.beginPath(); ctx.roundRect(x - 14, y - 44, 330, sig ? 400 : 240, 26); ctx.fill();
  txt('狗狗礼仪', x, y, 46, '#fff', INK, 8, 'left');
  txt('D O G   M A N N E R S', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(sc.n), x, y + 118, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(sc.n)).width;
  txt('/ 6 条', x + w + 12, y + 138, 40, '#fff', INK, 8, 'left');
  if (sig) {
    [`信号: ${sig}`, `意思: ${sc.mean}`].forEach((l, i) => txt(l, x, y + 200 + i * 44, 32, '#fff', INK, 7, 'left'));
    ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(x, y + 290, 220, 50, 25); ctx.fill();
    txt('+1 礼仪', x + 110, y + 316, 30, '#fff');
  } else {
    ctx.fillStyle = MINT; ctx.beginPath(); ctx.roundRect(x, y + 176, 220, 50, 25); ctx.fill();
    txt('全部学会', x + 110, y + 202, 30, '#fff');
  }
  ctx.restore();
}
function drawCaption(sc, lt) {
  if (!sc.caps) return;
  let c = null; for (const k of sc.caps) if (lt >= k[0]) c = k;
  if (!c) return;
  const [t0, cap, en] = c, age = lt - t0;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1010) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = age - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (age > 0.2) txt(en, 540, y0 + lines.length * 86 - 20, ew, '#fff', INK, 7);
}
function speedLines(gt, a = 1) {   // 冲刺速度线
  const r = rng(Math.floor(gt * 15));
  ctx.strokeStyle = `rgba(255,255,255,${0.75 * a})`; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const ang = r() * Math.PI * 2, r0 = 520 + r() * 200, r1 = r0 + 160 + r() * 260;
    ctx.lineWidth = 4 + r() * 8; ctx.beginPath();
    ctx.moveTo(540 + Math.cos(ang) * r0, 900 + Math.sin(ang) * r0 * 1.5); ctx.lineTo(540 + Math.cos(ang) * r1, 900 + Math.sin(ang) * r1 * 1.5); ctx.stroke();
  }
}
function vhs(gt, lt) {   // 倒带: 扫描线 + 白色跳动条 + ◀◀
  ctx.fillStyle = 'rgba(40,20,60,0.10)'; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  const r = rng(Math.floor(gt * 20));
  for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, r() * H, W, 6 + r() * 16); }
  if ((gt % 0.6) < 0.4) {
    ctx.fillStyle = '#ffffff';
    for (const dx of [0, 46]) { ctx.beginPath(); ctx.moveTo(110 + dx, 150); ctx.lineTo(150 + dx, 125); ctx.lineTo(150 + dx, 175); ctx.fill(); }
    txt('倒带', 290, 152, 52, '#fff', INK, 8);
  }
  txt(`00:0${Math.max(0, 2.2 * (1 - smooth(lt / 1.5))).toFixed(2)}`, W - 80, 152, 40, '#fff', INK, 7, 'right');
}
function stamp(s, x, y, age, col = RED) {   // 盖章效果
  if (age < 0) return;
  const k = age < 0.18 ? lerp(2.2, 1, age / 0.18) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.16); ctx.scale(k, k);
  ctx.globalAlpha = clamp(age / 0.1);
  ctx.strokeStyle = col; ctx.lineWidth = 16; ctx.beginPath(); ctx.roundRect(-190, -110, 380, 220, 30); ctx.stroke();
  txt(s, 0, 6, 150, col, '#ffffff', 12);
  ctx.restore(); ctx.globalAlpha = 1;
}
function vignette(a) {
  const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1200);
  g.addColorStop(0, 'rgba(30,10,40,0)'); g.addColorStop(1, `rgba(30,10,40,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const face = (obj, x, z, tx, tz) => { obj.position.set(x, 0, z); obj.rotation.set(0, Math.atan2(tx - x, tz - z), 0); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const headW = (d, fwd = 0.9, y = 1.5) => { const f = V(Math.sin(d.root.rotation.y), 0, Math.cos(d.root.rotation.y)); return d.root.position.clone().addScaledVector(f, fwd).add(V(0, y, 0)); };
const fwdOf = d => V(Math.sin(d.root.rotation.y), 0, Math.cos(d.root.rotation.y));
// 单人近景: 在角色正前方偏向镜头一侧 (+z) 取景
function single(cam, d, f, p, y = 0.5, fov = 34) {
  const fw = fwdOf(d), perp = V(-fw.z, 0, fw.x); if (perp.z < 0) perp.negate();
  cam.pos = headW(d, 0.7, 1.3).addScaledVector(fw, f).addScaledVector(perp, p).add(V(0, y, 0)); cam.tgt = headW(d, 0.7, 1.2); cam.fov = fov;
}

// 开场冲刺 (钩子与倒带共用): tc = 段内时间
function hookPose(tc) {
  const u = clamp(tc / 1.25), e = 1 - (1 - u) ** 2;
  const p = P0.clone().lerp(STOP, e);
  dogA.root.position.copy(p); dogA.root.rotation.set(0, Math.atan2(dAB.x, dAB.z), 0);
  dogA.update(tc, { run: u < 1 ? 1 : 0, tongue: 'pant', wag: 1, wagHz: 5, ears: 0.3, look: 0.6 });
  const bk = smooth((tc - 1.3) / 0.6) * 0.5, pb = B0.clone().addScaledVector(dAB, bk);
  dogB.root.position.copy(pb); dogB.root.rotation.set(0, Math.atan2(-dAB.x, -dAB.z), 0);
  dogB.update(tc + 3, { scared: smooth((tc - 0.6) / 0.4), bark: tc > 1.25 ? 1 : 0, brow: 1, look: -0.3, wag: 0 });
  return { a: p, b: pb };
}

function setup(sc, lt, gt) {
  const name = sc.name, dur = sc.dur;
  park.visible = true; stage.visible = false;
  for (const o of [dogA.root, dogB.root, dogC.root, girl.root]) { o.visible = false; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  straightTiles.forEach(m => m.visible = false); curveTiles.forEach(m => m.visible = false);
  hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.55; hemi.color.set('#fff6f0'); sun.intensity = 2.4; sun.color.set('#fff3e2');
  setSky('#5fa8ee', '#c6e4fb');
  let cam = { pos: V(0, 2.4, 11.5), tgt: V(0, 1.2, 0), fov: 34, st: lt, sd: dur, shake: 0, pov: false };
  const S = (cuts) => { const s = shot(lt, cuts, dur); cam.st = s.st; cam.sd = s.sd; return s.k; };
  switch (name) {
    case 'hook': {
      const tc = Math.min(lt, 2.2), { a, b } = hookPose(tc);
      const k = S([0, 1.0]);
      const perp = V(-dAB.z, 0, dAB.x); if (perp.z < 0) perp.negate();
      if (k === 0) {   // 低机位跟拍
        cam.pos = a.clone().addScaledVector(perp, 3.8).addScaledVector(dAB, 4.4).add(V(0, 1.3, 0)); cam.tgt = a.clone().addScaledVector(dAB, 0.6).add(V(0, 0.9, 0)); cam.fov = 38;
        L(() => speedLines(gt));
      } else {         // 团子的反应
        const mid = a.clone().lerp(b, 0.6);
        cam.pos = mid.clone().addScaledVector(perp, 8.8).add(V(0, 2.2, 0)); cam.tgt = mid.clone().add(V(0, 1.0, 0)); cam.fov = 34;
        cam.shake = lt < 2.2 && lt > 1.25 ? 0.02 : 0;
        L(() => { if (lt > 1.3 && lt < 2.2) { const [x, y] = proj(dogB.root, [0, 2.5, 0]); pop('汪汪汪！', x + 40, y - 40, 74, RED, lt - 1.3); } });
        L(() => { if (lt > 0.9 && lt < 2.2) { const [x, y] = proj(dogA.root, [0, 2.4, 0]); bubble('嗨嗨嗨！！', x - 40, y - 30, 40, lt - 1.0); } });
        L(() => { if (lt >= 2.2) { ctx.strokeStyle = RED; ctx.lineWidth = 22; ctx.strokeRect(11, 11, W - 22, H - 22); stamp('停！', 540, 640, lt - 2.2); pill('太冒失啦', 540, 860, 44, RED, '#fff', lt - 2.4); } });
      }
      break;
    }
    case 'title': {
      const rew = lt < 1.5;
      if (rew) hookPose(2.2 * (1 - smooth(lt / 1.5)));
      else {
        face(dogA.root, P0.x, P0.z, B0.x, B0.z); dogA.update(gt, { wag: 0.6, tilt: 0.25 * Math.sin(lt * 3), look: 0.5, eyes: lt > 2.0 ? 'normal' : 'normal' });
        face(dogB.root, B0.x, B0.z, P0.x, P0.z); dogB.update(gt, { wag: 0.3 });
      }
      cam.pos = V(-1.0, 7.5, 11.5); cam.tgt = V(-1.0, 0.4, 0.8); cam.fov = 36; cam.st = 1; cam.sd = 10;
      if (rew) L(() => vhs(gt, lt));
      L(() => {
        const a = back((lt - 0.35) / 0.5); if (lt < 0.35) return;
        ctx.save(); ctx.translate(540, 600); ctx.scale(a, a);
        ctx.fillStyle = 'rgba(66,38,63,0.25)'; ctx.beginPath(); ctx.roundRect(-406, -140, 820, 300, 36); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-410, -150, 820, 300, 36); ctx.fill();
        txt('假如狗狗见面也讲礼仪', 0, -58, 66, INK); txt('会发生什么？', 0, 52, 84, '#ee7a3c'); ctx.restore();
        txt('倒带重来，6 条礼仪教给你', 540, 830, 54, '#fff', INK, 12);
      });
      break;
    }
    case 'curve': {
      face(dogB.root, B0.x, B0.z, P0.x, P0.z);
      const u = smooth((lt - 1.0) / 2.2), p = bez(u), q = bez(Math.min(1, u + 0.02));
      const arrived = u > 0.99;
      dogA.root.position.copy(p); dogA.root.rotation.y = arrived ? Math.atan2(B0.x - A1.x, B0.z - A1.z) - 1.0 : Math.atan2(q.x - p.x, q.z - p.z);
      dogA.update(gt, { walk: lt > 1.0 && !arrived ? 0.7 : 0, wag: 0.6, yaw: arrived ? 0.6 : 0.3, look: 0.5, tongue: arrived ? 'pant' : 'in' });
      dogB.update(gt, { wag: arrived ? 0.9 : 0.3, wagHz: 3.5, yaw: 0.2 * Math.sin(lt), look: 0.4, eyes: lt > 3.4 ? 'happy' : 'normal' });
      straightTiles.forEach((m, i) => { m.visible = lt > 0.15 + i * 0.03; });
      curveTiles.forEach((m, i) => { m.visible = lt > 0.8 + i * 0.03; });
      const k = S([0, 2.7]);
      if (k === 0) {   // 高位俯拍, 慢慢降下来
        cam.pos = V(-1.0, lerp(13, 11, lt / 2.7), 12); cam.tgt = V(-1.0, 0.2, 0.8); cam.fov = 36;
        L(() => { const m = P0.clone().lerp(B0, 0.5), [x, y] = projW(m.x, 0, m.z); mark(false, x, y - 10, lt - 0.5, 80); pill('直冲过去＝像在挑衅', x + 40, y - 120, 38, RED, '#fff', lt - 0.6); });
        L(() => { const m = bez(0.5), [x, y] = projW(m.x, 0, m.z); mark(true, x, y + 10, lt - 1.1, 80); pill('绕弧线＝我很友好', x + 80, y + 120, 40, MINT, '#fff', lt - 1.3); });
      } else {         // 平视中景: 到了
        const m = A1.clone().lerp(B0, 0.5);
        cam.pos = m.clone().add(V(0.6, 2.2, 9.5)); cam.tgt = m.clone().add(V(-0.2, 1.0, 0)); cam.fov = 36;
        L(() => { const [x, y] = proj(dogB.root, [0, 2.5, 0]); bubble('你好呀~', x + 30, y - 20, 42, lt - 3.1); });
      }
      break;
    }
    case 'sniff': {   // 头对尾互相闻, 一边慢慢转圈; 环绕运镜
      const c = V(-0.65, 0, 0), ang = 0.3 * lt;
      for (const [d, ox, oz, tgtx] of [[dogA, -0.2, 0.7, 5], [dogB, 0.2, -0.7, -5]]) {
        const off = V(ox, 0, oz).applyAxisAngle(V(0, 1, 0), ang), p = c.clone().add(off);
        d.root.position.copy(p); d.root.rotation.set(0, Math.atan2(tgtx, 0) + ang, 0);
      }
      const sn = 0.06 * Math.sin(gt * 22) * (lt > 0.4 ? 1 : 0);
      dogA.update(gt, { pitch: 0.38 + sn, yaw: 0.4, wag: 0.8, wagHz: 3 });
      dogB.update(gt, { pitch: 0.38 - sn, yaw: 0.4, wag: 0.8, wagHz: 3.2, look: -0.5 });
      const a = lerp(-0.45, 0.35, lt / dur);
      cam.pos = c.clone().add(V(Math.sin(a) * 10, 8.6, Math.cos(a) * 10)); cam.tgt = c.clone().add(V(0, 0.6, 0)); cam.fov = 34;
      L(() => {   // 气味线
        if (lt < 0.5) return;
        for (const [d, sx] of [[dogB, 1], [dogA, -1]]) {
          const [x, y] = proj(d.root, [0, 1.0, -0.95]);
          ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) { const ph = (gt * 1.2 + k / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * ph);
            ctx.beginPath(); for (let s = 0; s <= 10; s++) { const xx = x + sx * (s * 7), yy = y - 40 - ph * 120 - s * 4 + 10 * Math.sin(s * 0.9 + gt * 6); s ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
          ctx.globalAlpha = 1;
        }
      });
      ['我是谁', '男孩/女孩', '今天心情'].forEach((s, i) => L(() => pill(s, [520, 760, 900][i] - (i === 2 ? 90 : 0), [400, 330, 450][i], 38, [PINK, SKY, LAV][i], '#fff', lt - 1.1 - i * 0.4)));
      L(() => pop('嗅嗅~', 800, 1290, 70, PINK, lt - 0.5));
      break;
    }
    case 'eyes': {   // 过肩 → 反打 → 双人
      face(dogA.root, -1.75, 0.25, 1.75, -0.25); face(dogB.root, 1.75, -0.25, -1.75, 0.25);
      const k = S([0, 1.1, 1.9]);
      const away = smooth((lt - 2.1) / 0.5);
      dogA.update(gt, { yaw: lerp(0, -1.05, away), pitch: 0.1 * away, look: lerp(0, -0.3, away), lookY: 0, wag: 0.3 + 0.4 * away, blink: lt > 2.6 ? Math.max(0, Math.sin((lt - 2.6) * 2.6)) : 0, brow: lt < 2.1 ? 1 : 0 });
      dogB.update(gt, { look: 0, wag: lerp(0.1, 0.9, smooth((lt - 2.8) / 0.5)), wagHz: 3, brow: lt < 2.4 ? 1 : 0, scared: lt < 2.4 ? 0.3 : lerp(0.3, 0, smooth((lt - 2.4) / 0.4)), eyes: lt > 3.0 ? 'happy' : 'normal' });
      const ots = (front, backd) => {   // 从 backd 的肩膀后面看 front 的脸
        single(cam, front, 2.5, 2.4, 0.45, 36);
      };
      if (k === 0) { ots(dogA, dogB); L(() => pop('盯——', 760, 620, 90, RED, lt - 0.3)); }
      else if (k === 1) { ots(dogB, dogA); L(() => { const [x, y] = proj(dogB.root, [0, 2.4, 0.4]); bubble('看什么看？', clamp(x, 300, 800), y - 40, 46, lt - 1.25, RED); }); }
      else {
        cam.pos = V(0, 2.8, 13.5); cam.tgt = V(0, 1.1, 0); cam.fov = 40;
        L(() => pill('移开视线', 330, 420, 42, MINT, '#fff', lt - 2.3));
        L(() => pill('慢慢眨眼', 720, 420, 42, SKY, '#fff', lt - 2.7));
        L(() => { if (lt > 3.0) { const [x, y] = proj(dogB.root, [0, 2.7, 0]); mark(true, x, y, lt - 3.0, 80); } });
      }
      break;
    }
    case 'bow': {    // 鞠躬邀请 → 疯跑 (高潮)
      const k = S([0, 2.0]);
      if (k === 0) {
        face(dogA.root, -0.9, 0.3, 1.2, 0); face(dogB.root, 1.2, 0, -0.9, 0.3);
        const bw = smooth((lt - 0.2) / 0.3) * (1 - smooth((lt - 1.75) / 0.25));
        dogA.update(gt, { bow: bw, wag: 1, wagHz: 4, tongue: 'pant', look: 0.4, ears: 0.3 * bw });
        dogB.update(gt, { tilt: 0.3 * Math.sin(lt * 1.5), wag: smooth((lt - 0.8) / 0.4), wagHz: 3.5, eyes: lt > 1.0 ? 'happy' : 'normal', hop: lt > 1.3 ? 0.6 : 0 });
        cam.pos = V(0.9, 1.3, 9.5); cam.tgt = V(0, 1.0, 0); cam.fov = 38;
        L(() => { const [x, y] = proj(dogA.root, [0, 0.6, 0.6]); pill('前面低', x - 20, y + 80, 38, SKY, '#fff', lt - 0.5); });
        L(() => { const [x, y] = proj(dogA.root, [0, 1.7, -0.8]); pill('屁股高', x + 80, y - 60, 38, PINK, '#fff', lt - 0.8); });
        L(() => { const [x, y] = proj(dogA.root, [0, 2.3, 0.5]); bubble('来玩吧！', x + 80, y - 120, 46, lt - 1.1); });
      } else {
        const kk = lt - 2.0, a = kk * 3.4;
        for (const [d, off] of [[dogA, 0], [dogB, 1.1]]) {
          const ang = a - off, x = 1.6 * Math.cos(ang), z = 0.2 + 1.1 * Math.sin(ang);
          d.root.position.set(x, 0, z); d.root.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.69);
          d.update(gt, { run: 1, wag: 1, wagHz: 5, tongue: 'pant', hop: 0.3, eyes: 'happy' });
        }
        const oa = 0.45 * kk;
        cam.pos = V(Math.sin(oa) * 12.5, 4.0, Math.cos(oa) * 12.5); cam.tgt = V(0, 0.8, 0.2); cam.fov = 38; cam.shake = 0.035;
        L(() => pop('冲呀！', 760, 600, 110, PINK, kk - 0.1));
        L(() => pill('玩得开心，不是打架', 540, 1250, 42, MINT, '#fff', kk - 0.4));
      }
      break;
    }
    case 'calm': {   // 小E冲过来从头顶伸手 → 团子主观 → 团子特写: 哈欠 + 舔鼻子
      face(dogB.root, 0.9, 0.1, -2.2, 0.5);
      const gx = lerp(-5.0, -2.15, smooth(lt / 1.0));
      face(girl.root, gx, 0.35, 0.9, 0.1);
      const ro = smooth((lt - 0.9) / 0.4);
      girl.update(lt, { walk: lt < 1.0 ? 1 : 0, reachOver: ro, look: 0.5 });
      const y1 = clamp((lt - 2.7) / 1.0), yawn = Math.sin(Math.PI * y1);
      const lk = lt > 3.65 ? Math.max(0, Math.sin((lt - 3.65) * Math.PI * 2.6)) : 0;
      dogB.update(gt, { scared: smooth((lt - 1.1) / 0.5) * 0.55, jaw: yawn * 1.15, eyes: yawn > 0.35 ? 'closed' : 'normal', pitch: -0.25 * yawn, tongue: lt > 3.65 ? 'lick' : 'in', lick: lk, wag: 0, look: -0.6, yaw: -0.25, brow: 1 });
      const k = S([0, 1.4, 2.6]);
      if (k === 0) { cam.pos = V(-1.2, 2.6, 11); cam.tgt = V(-1.0, 1.3, 0); cam.fov = 36;
        L(() => { const [x, y] = proj(girl.root, [0, 3.4, 0]); bubble('好可爱！摸摸~', clamp(x, 300, 780), y - 20, 40, lt - 0.3); }); }
      else if (k === 1) {   // 团子主观镜头: 仰拍, 大手压下来
        cam.pov = true;
        cam.pos = headW(dogB, 1.25, 1.68); girl.hand.getWorldPosition(v3); cam.tgt = v3.clone().add(V(-0.1, 0.1, 0)); cam.fov = 70; cam.shake = 0.006;
        L(() => vignette(0.75)); L(() => pop('好大的手…', 540, 1260, 70, '#ffffff', lt - 1.7));
      } else {              // 团子特写
        single(cam, dogB, 3.4, 3.4, 0.4, 32);
        L(() => pill('打哈欠', 330, 420, 44, LAV, '#fff', lt - 2.8));
        L(() => pill('舔鼻子', 760, 420, 44, PINK, '#fff', lt - 3.7));
        L(() => { if (lt > 2.8 && lt < 3.7) pop('啊~呜', 780, 560, 70, LAV, lt - 2.8); });
        L(() => pill('＝ 我有点紧张', 540, 1290, 42, SKY, '#fff', lt - 3.2));
      }
      break;
    }
    case 'human': {  // 改正: 侧身蹲低, 手放低; 团子自己走过来闻
      const ck = smooth((lt - 0.7) / 0.6);
      girl.root.position.set(-0.55, 0, -0.2); girl.root.rotation.y = lerp(0.6, 1.25, ck);
      girl.update(lt, { crouch: ck, reachLow: lt > 1.2 ? smooth((lt - 1.2) / 0.4) * (lt < 3.0 ? 1 : 0) : 0, pet: lt > 3.0, headYaw: 0.1, look: 0.6 });
      const ap = smooth((lt - 1.3) / 1.2);
      face(dogB.root, lerp(2.6, 1.45, ap), lerp(0.7, 0.1, ap), -1, 0);
      dogB.update(gt, { walk: ap > 0.02 && ap < 0.98 ? 0.7 : 0, pitch: ap > 0.9 && lt < 3.0 ? 0.2 + 0.05 * Math.sin(gt * 20) : -0.15, wag: lt > 3.0 ? 1 : 0.4, wagHz: 3.5, eyes: lt > 3.1 ? 'happy' : 'normal', look: -0.4, scared: lerp(0.3, 0, ap) });
      const k = S([0, 2.5]);
      if (k === 0) { cam.pos = V(0.9, 2.5, 10.0); cam.tgt = V(0.5, 1.1, 0); cam.fov = 36;
        L(() => { const [x, y] = proj(girl.root, [0, 3.4, 0]); bubble('对不起，我慢慢来', clamp(x, 330, 760), y - 10, 38, lt - 0.15); });
        L(() => pill('侧身 + 蹲低', 330, 1220, 40, SKY, '#fff', lt - 0.9));
        L(() => pill('手背放低，让它先闻', 700, 1300, 40, MINT, '#fff', lt - 1.6)); }
      else { cam.pos = V(0.9, 1.9, 7.4); cam.tgt = V(0.45, 1.05, 0); cam.fov = 36;
        L(() => { pill('摸下巴/胸口', 330, 430, 40, MINT, '#fff', lt - 2.9); mark(true, 560, 430, lt - 3.0, 60);
          pill('拍头顶', 780, 430, 40, RED, '#fff', lt - 3.3); mark(false, 930, 430, lt - 3.4, 60); });
        L(() => { const [x, y] = proj(dogB.root, [0, 2.4, 0]); pop('♥', x, y - 30, 80, PINK, lt - 3.4); }); }
      break;
    }
    case 'why': {
      park.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#dccbf7');
      face(dogA.root, -1.2, 0.5, 0, 6); face(dogB.root, 1.2, 0.5, 0, 6); face(girl.root, 0, -0.9, 0, 6);
      dogA.root.rotation.y += 0.3 * Math.sin(lt * 0.7);
      dogA.update(gt, { dropY: drop(lt), yaw: 0.35 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), wag: 0.7, look: Math.sin(lt * 1.3), tongue: 'pant' });
      dogB.update(gt, { dropY: drop(lt - 0.2), yaw: -0.3 * Math.sin(lt * 1.1), tilt: -0.15 * Math.sin(lt * 1.7), wag: 0.7 });
      girl.update(lt, { headYaw: 0.25 * Math.sin(lt), look: 0 });
      [['弧线靠近 = 不对峙', SKY], ['闻一闻 = 认识你', PINK], ['移开视线 = 不较劲', MINT], ['鞠躬 = 只是玩', LAV], ['侧身蹲低 = 不压迫', '#ee7a3c']]
        .forEach(([s, c], i) => L(() => pill(s, 540, 210 + i * 100, 40, c, '#fff', lt - 0.3 - i * 0.55)));
      cam.pos = V(0, 2.4, 13.5); cam.tgt = V(0, 1.2, 0); cam.fov = 36;
      break;
    }
    case 'payoff': { // 呼应开头: 豆豆遇到可可, 这次自己绕弧线、鞠躬
      hemi.color.set('#ffe8d2'); sun.color.set('#ffd2a0'); setSky('#f7a6c4', '#ffe0b8');
      const Q0 = V(-2.8, 0, 2.0), Qc = V(-0.7, 0, 3.6), Q1 = V(0.1, 0, 1.0), C0 = V(1.6, 0, -0.2);
      face(girl.root, -2.4, -1.2, 0, 6); girl.update(lt, { wave: lt > 1.0, look: 0.6, headYaw: 0.4 });
      face(dogB.root, -1.2, -1.1, 0.5, 3); dogB.update(gt, { wag: 1, wagHz: 4, eyes: 'happy', tongue: 'pant' });
      if (lt < 2.8) {
        const u = smooth(lt / 1.9), p = bez(u, Q0, Qc, Q1), q = bez(Math.min(1, u + 0.02), Q0, Qc, Q1);
        dogA.root.position.copy(p); dogA.root.rotation.y = u > 0.99 ? Math.atan2(C0.x - Q1.x, C0.z - Q1.z) : Math.atan2(q.x - p.x, q.z - p.z);
        const bw = smooth((lt - 2.0) / 0.25);
        dogA.update(gt, { walk: u < 0.99 ? 0.7 : 0, wag: 0.8, bow: bw, tongue: 'pant' });
        face(dogC.root, C0.x, C0.z, Q1.x, Q1.z);
        dogC.update(gt, { wag: lt > 1.6 ? 1 : 0.4, wagHz: 4, bow: smooth((lt - 2.3) / 0.25), eyes: lt > 2.3 ? 'happy' : 'normal' });
      } else {
        const kk = lt - 2.8, a = kk * 3.6, c = V(0.8, 0, 0.4);
        for (const [d, off] of [[dogA, 0], [dogC, 1.2]]) {
          const ang = a - off; d.root.position.set(c.x + 1.1 * Math.cos(ang), 0, c.z + 0.8 * Math.sin(ang)); d.root.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang) * 0.73);
          d.update(gt, { run: 1, wag: 1, wagHz: 5, tongue: 'pant', eyes: 'happy', hop: 0.3 });
        }
      }
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, Math.cos(i) * 0.8); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      const k = S([0, 2.2]);
      if (k === 0) { cam.pos = V(-0.6, 5.4, 16); cam.tgt = V(-0.5, 0.9, 0); cam.fov = 36;
        L(() => pill('这次没有直冲 ✓', 540, 1250, 42, MINT, '#fff', lt - 0.9)); }
      else { cam.pos = V(0.6, 2.4, 10.5); cam.tgt = V(0.4, 1.0, 0.2); cam.fov = 36;
        L(() => { if (lt < 2.8) { const [x, y] = proj(dogA.root, [0, 2.3, 0]); bubble('一起玩吗？', x, y - 60, 44, lt - 2.25); } });
        L(() => pop('交到新朋友！', 600, 640, 84, PINK, lt - 3.0)); }
      break;
    }
    case 'end': {
      park.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      face(girl.root, 0, -0.5, 0, 6); girl.update(lt, { wave: true, look: 0 });
      face(dogA.root, -1.4, 0.5, 0, 6); face(dogB.root, 1.4, 0.5, 0, 6);
      for (const d of [dogA, dogB]) d.root.scale.setScalar(0.75);
      dogA.update(gt, { hop: 0.6, wag: 1, wagHz: 4, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2), tongue: 'pant' });
      dogB.update(gt, { hop: 0.6, wag: 1, wagHz: 4, eyes: 'happy', yaw: -0.3 * Math.sin(lt * 2.2) });
      cam.pos = V(0, 1.6, 11); cam.tgt = V(0, 2.9, 0); cam.fov = 36; cam.st = lt; cam.sd = dur;
      break;
    }
  }
  return cam;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, lt = gt - STARTS[i];
  labels = [];
  const cam = setup(sc, lt, gt);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  const frozen = name === 'hook' && lt >= 2.2;
  // 镜头: 每个镜头先冲进去再回弹 + 慢推 + 手持轻晃 (主观镜头和定格时不晃)
  const st = cam.st, sd = cam.sd;
  const push = frozen ? 0.94 : 1 - 0.06 * (st / sd) - 0.12 * (1 - back(st / 0.45));
  const pos = cam.tgt.clone().add(cam.pos.clone().sub(cam.tgt).multiplyScalar(push));
  const hand = frozen ? 0 : cam.pov ? 0.03 : 0.12;
  pos.x += hand * Math.sin(lt * 0.9 + i) + cam.shake * Math.sin(gt * 53); pos.y += hand * 0.5 * Math.sin(lt * 1.3 + i * 2) + cam.shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(cam.tgt);
  camera.updateMatrixWorld();
  const et = frozen ? STARTS[0] + 2.2 : gt;   // 定格时环境也停住
  clouds.forEach((c, k) => { c.position.x = -22 + ((k * 8 + et * 0.8) % 48); });
  trees.forEach((c, k) => { c.rotation.z = 0.04 * Math.sin(et * 1.3 + k); c.rotation.x = 0.02 * Math.sin(et * 1.1 + k * 2); });
  flowers.forEach((f, k) => { f.rotation.z = 0.15 * Math.sin(et * 2 + k); });
  sparks.material.uniforms.uTime.value = et; petals.material.uniforms.uTime.value = et;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('礼貌，是最好的见面礼', 540, 330, 68, '#ffffff', '#c23f74', 12);
    txt('你家狗狗怎么打招呼？', 540, 450, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 550, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  // 换段落: 白闪 (段内切镜头是硬切, 不闪)
  if (lt < 0.15 && i > 0 && name !== 'title') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (frozen && lt < 2.28) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
