// 《墨尔本打工猫 第二集：周日早班》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './util.js';
import { makeMango, makeBunny, makeCup, makeJug, makeCustomer, CUSTOMERS, makeGolden, drawSteveCall, drawNapkin } from './chars.js';

const W = 1080, H = 1920;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字 (字符串, 或 [[出现时间, 文字]]), cap 字幕 [[出现时间, 中文, 英文]], hud [体力, 状态, 红标签],
// freeze [开始, 时长, 盖章字, 颜色, 盖章 y]
const RED = '#e8455f';
const SCENES = [
  { dur: 5, name: 'hook', scr: '周日早班', hud: [100, '想回家', '一只猫当班'], freeze: [3.5, 1.5, '全体员工：1 只', RED, 1130],
    cap: [[0.15, '周日早上，店还没开，门外已经排了二十个人。', 'Sunday. Not even open, and twenty customers are queuing.'], [2.7, '店里，只有我一只猫。', 'Inside: just me. One cat.']] },
  { dur: 9, name: 'text', scr: '前一天晚上', hud: [92, '手机在响', '不祥的预感'], freeze: [7.2, 1.8, 'Steve 已进入无信号区', '#468cd6', 1130],
    cap: [[0.2, '前一晚，老板 Steve 发来消息：', 'The night before, Steve texted:'], [1.7, '咖啡师病了，我回乡下，明天你开店。', '"Barista\'s sick. I\'m off to the country. You open."'], [5.0, "最后一句是 You'll be right, mate\n（放心，没问题的）。", 'And finally: "You\'ll be right, mate."']] },
  { dur: 7, name: 'shutter', scr: [[0.25, '06:30 开店'], [4.8, '']], hud: [84, '挂在门上', '开店第一步'], freeze: [3.5, 1.3, '开店成功（猫没下来）', RED, 1130],
    cap: [[0.2, '六点半，我去开卷帘门。', '6:30. I went to open the shutter.'], [2.6, '门是开了。', 'It opened, all right.'], [3.6, '我也跟着一起上去了。', 'And took me up with it.']] },
  { dur: 8, name: 'steam', scr: '嘶——', hud: [75, '全身炸毛', '猫 VS 咖啡机'], freeze: [5.6, 1.5, '第一回合：咖啡机胜', RED, 1130],
    cap: [[0.2, '咖啡机比我大三倍。', 'The coffee machine is three times my size.'], [2.2, '一开蒸汽，它嘶了一声。', 'I turned on the steam. It hissed.'], [3.9, '我也嘶了一声。', 'So I hissed back.']] },
  { dur: 10, name: 'order', scr: [[0.9, 'magic 魔法咖啡\n双份浓缩加牛奶的小杯，墨尔本发明的'], [2.6, 'piccolo 迷你拿铁\n小小一杯的拿铁'], [4.2, 'long black 澳式黑咖啡\n浓缩倒进热水里'], [6.0, '这是……咒语？']], hud: [62, '听不懂', '点单如念咒'], freeze: [7.9, 1.6, '墨尔本魔法学校 新生', '#8464c4', 1130],
    cap: [[0.2, '七点开门。\n第一位要 magic（魔法咖啡），', '7 a.m. First customer: a "magic".'], [2.4, '第二位要 piccolo（迷你拿铁），', 'Second: a "piccolo".'], [4.0, '第三位要 long black\n（澳式黑咖啡）。', 'Third: a "long black".'], [5.9, '我开始怀疑，我是在魔法学校打工。', 'I began to suspect I work at a school of magic.']] },
  { dur: 8, name: 'golden', scr: 'puppuccino ＝ 狗狗奶泡', hud: [50, '职业微笑', '猫给狗端奶'], freeze: [6.1, 1.5, '小费：口水 ×1', '#468cd6', 1130],
    cap: [[0.2, '第四位是一只金毛，给自己点了一杯狗狗奶泡。', 'Fourth: a golden retriever, ordering a puppuccino.'], [3.0, '猫给狗端奶，', 'A cat, serving milk to a dog.'], [4.6, '这是我职业生涯最难的一杯。', 'The hardest cup of my career.']] },
  { dur: 8, name: 'brunch', scr: '周日早午餐高峰\nbrunch ＝ 早午餐', hud: [30, '跑出残影', '爪子不够用'], freeze: [6.2, 1.5, '爪子已用完', RED, 1195],
    cap: [[0.2, '九点，\n吃 brunch（早午餐）的人来了。', '9 a.m. The brunch crowd arrives.'], [1.9, '牛油果吐司、班尼迪克蛋，单子一张接一张。', 'Avo toast, eggs benny, ticket after ticket.'], [4.6, '我恨自己只有四只爪子。', 'I hate that I only have four paws.']] },
  { dur: 10, name: 'bill', scr: [[0.25, '周日附加费：菜单上要写明'], [3.4, '']], hud: [24, '越缩越小', '灵魂拷问'],
    cap: [[0.2, '有位客人问，账单上怎么多了一笔周日附加费。', 'A customer asked: why the Sunday surcharge?'], [3.4, '我指了指菜单，', 'I pointed at the menu.'], [5.0, '心里说：', 'And thought to myself:'], [5.9, '因为周日，也有一只猫在上班。', 'Because even on Sundays, a cat is working.']] },
  { dur: 8, name: 'oat', scr: '燕麦奶：售罄', hud: [16, '不敢说话', '全场倒吸气'], freeze: [5.6, 1.6, '比咖啡机还响', RED, 1130],
    cap: [[0.2, '十一点，燕麦奶用完了。', '11 a.m. We ran out of oat milk.'], [2.9, '我一说出口，', 'The moment I said it,'], [4.1, '整条队伍一起倒吸一口气，比咖啡机还响。', 'the whole queue gasped. Louder than the machine.']] },
  { dur: 9, name: 'bunny', scr: '老客人', hud: [38, '被治愈了', '今日份温柔'],
    cap: [[0.2, '这时候，上次那只小兔子来了。', 'Then the little bunny from last time came in.'], [2.4, '她说，什么奶都行，不着急。', 'She said: any milk is fine. No rush.'], [5.0, '走的时候，在纸巾上画了一只猫。', 'And left a cat, drawn on a napkin.']] },
  { dur: 10, name: 'call', scr: '下午 3:00 关门', hud: [5, '问题不大', '嘴硬'], freeze: [7.0, 1.6, '下周日：也是你', RED, 1130],
    cap: [[0.2, '下午三点关门，Steve 打来视频，问我怎么样。', '3 p.m. Closed. Steve video-called: how was it?'], [3.0, '我说，问题不大。', 'I said: "No big deal."'], [5.5, '他说，Great（太好了），\n那下周日也是你。', 'He said: "Great! Next Sunday is yours too."']] },
  { dur: 8, name: 'end', scr: '', hud: [1, '电量 1%', '明天继续'],
    cap: [[0.3, '原来“问题不大”这四个字，', 'Turns out, when you say "no big deal",'], [2.3, '是会被当真的。', 'people actually believe you.']] },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s.name, i]));
const DANMAKU = ['嘶————', '没有燕麦奶？！', '哈哈哈哈哈', '整齐划一', '天塌了', '芒果快跑', '我也倒吸一口气', '墨尔本人的命', '牛奶不行吗', '+1',
  '金毛也在吸', '问题很大！', '心疼芒果', '队伍后面也听到了', '周日谁上班啊', 'oat milk（燕麦奶）没了！！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
// 调色: 压黑场 + S 曲线 + 饱和度 (去掉画面上那层发白的"反光"), 再轻微锐化
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 b = (texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv-vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb + texture2D(tDiffuse, vUv-vec2(0.,px.y)).rgb)*0.25;
      c = clamp(c + (c - b)*0.35, 0.0, 1.0);
      c = clamp((c - 0.015)/0.985, 0.0, 1.0);
      c = mix(c, c*c*(3.0-2.0*c), 0.25);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = clamp(mix(vec3(l), c, 1.12), 0.0, 1.0);
      gl_FragColor = vec4(c, 1.0); }` }));
const out = document.getElementById('out'); out.width = W * SS; out.height = H * SS; const ctx = out.getContext('2d'); ctx.scale(SS, SS); ctx.imageSmoothingQuality = 'high';

const hemi = new THREE.HemisphereLight('#fff4ea', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const warm = new THREE.PointLight('#ffc98a', 0, 12, 1.6); scene.add(warm);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const basic = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
const plane = (w, h, mat) => mesh(new THREE.PlaneGeometry(w, h), mat, false, true);

// ------------------------------------------------------------------ 咖啡店里 (镜头 1 / 5 / 8)
const cafe = new THREE.Group(); scene.add(cafe);
const pendants = []; const counterG = new THREE.Group(); cafe.add(counterG); let em, pot;
{
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#efe2cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9c3a5';
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = '#fbf3e6'; g.fillRect(x + 2, y + 2, 60, 28); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(6, 4);
  const floorT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#3d3442' : '#f1e6d6'; g.fillRect(x * 64, y * 64, 64, 64); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5, 5);
  const fl = plane(14, 14, std('#ffffff', { map: floorT })); fl.rotation.x = -Math.PI / 2; cafe.add(fl);
  const wall = plane(14, 8, std('#ffffff', { map: tiles })); wall.position.set(0, 4, -2.2); cafe.add(wall);
  const sideW = plane(10, 8, std('#e98a5e')); sideW.rotation.y = Math.PI / 2; sideW.position.set(-3.6, 4, 2); cafe.add(sideW);
  const menu = canvasTex(512, 360, (g, w, h) => {
    g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98252'; g.lineWidth = 18; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 46px "WenQuanYi Zen Hei"'; g.fillText('MENU 菜单', 34, 64);
    g.font = '30px "WenQuanYi Zen Hei"';
    [['Flat white 澳白', '5.0'], ['Latte 拿铁', '5.0'], ['Long black 澳式黑咖啡', '4.5'], ['Cappuccino 卡布奇诺', '5.0'], ['Babyccino 宝宝奶泡', '2.0']].forEach(([a, b], i) => { g.fillStyle = i % 2 ? '#ffe7a6' : '#ffffff'; g.fillText(a, 40, 120 + i * 48); g.fillText(b, 410, 120 + i * 48); });
    g.fillStyle = '#ff9fbd'; g.beginPath(); g.arc(440, 50, 18, 0, 7); g.fill();
  });
  const mb = plane(2.0, 1.4, std('#ffffff', { map: menu, roughness: 0.9 })); mb.position.set(-1.1, 3.4, -2.18); cafe.add(mb);
  // 杯架
  for (const y of [2.5, 3.2]) { const sh = box(1.8, 0.08, 0.4, '#b98252', 0.02); sh.position.set(1.5, y, -2.0); cafe.add(sh);
    for (let i = 0; i < 6; i++) { const c = mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 16), std(['#ffffff', '#f6b3c7', '#9fd0f0'][i % 3], { roughness: 0.3 })); c.position.set(0.8 + i * 0.28, y + 0.13, -2.0); cafe.add(c); } }
  // 柜台
  const woodT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c98b5a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(120,70,40,0.35)'; g.fillRect(x, 0, 3, h); } });
  woodT.wrapS = THREE.RepeatWrapping; woodT.repeat.set(4, 1);
  const counter = box(6, 1.1, 0.9, std('#ffffff', { map: woodT }), 0.04); counter.position.set(0, 0.55, 1.0); counterG.add(counter);
  const top = box(6.1, 0.08, 1.0, '#f3ece4', 0.02); top.position.set(0, 1.14, 1.0); counterG.add(top);
  // 咖啡机
  em = new THREE.Group(); em.position.set(1.35, 1.18, 0.82); counterG.add(em);
  const steel = std('#dfe3ea', { metalness: 0.8, roughness: 0.25 }), red = std('#e2574c', { roughness: 0.4 });
  const body = box(1.3, 0.8, 0.6, steel, 0.06); body.position.y = 0.4; em.add(body);
  const stripe = box(1.32, 0.16, 0.62, red, 0.03); stripe.position.y = 0.62; em.add(stripe);
  for (const x of [-0.3, 0.3]) { const gh = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), steel); gh.position.set(x, 0.18, 0.34); em.add(gh); const h_ = box(0.06, 0.06, 0.3, '#2b2b33', 0.02); h_.position.set(x, 0.1, 0.5); em.add(h_); }
  const cupsTop = box(1.2, 0.05, 0.5, '#bfc5cf', 0.02); cupsTop.position.y = 0.83; em.add(cupsTop);
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.15, 14), std('#ffffff', { roughness: 0.3 })); c.position.set(-0.45 + i * 0.3, 0.93, 0); em.add(c); }
  // 吊灯
  for (const x of [-1.6, 0, 1.6]) { const g_ = new THREE.Group(); g_.position.set(x, 5.2, 0.4); cafe.add(g_);
    const cord = box(0.02, 1.4, 0.02, '#333', 0.005); cord.position.y = -0.7; g_.add(cord);
    const sh = mesh(new THREE.ConeGeometry(0.3, 0.3, 24, 1, true), std('#2f6f5e', { side: THREE.DoubleSide })); sh.position.y = -1.5; g_.add(sh);
    const bulb = mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c4' }), false, false); bulb.position.y = -1.6; g_.add(bulb);
    pendants.push(g_); }
  // 绿植
  pot = new THREE.Group(); counterG.add(pot); { const p = box(0.5, 0.5, 0.5, '#e2785a', 0.06); p.position.set(-2.6, 1.43, 0.9); pot.add(p); }
  for (let i = 0; i < 6; i++) { const l = box(0.12, 0.7, 0.06, '#4fa36a', 0.03); l.position.set(-2.6 + (i - 2.5) * 0.08, 1.95, 0.9); l.rotation.z = (i - 2.5) * 0.25; pot.add(l); }
}

// ------------------------------------------------------------------ 出租屋卧室 (镜头 2)
const bedroom = new THREE.Group(); scene.add(bedroom);
let winM, alarm, sunbeams = [], chairTee, chairTote;
{
  const fl = plane(12, 12, std('#d9a77a')); fl.rotation.x = -Math.PI / 2; bedroom.add(fl);
  const wall = plane(12, 8, std('#f7c6a5')); wall.position.set(0, 4, -2.4); bedroom.add(wall);
  const sideW = plane(10, 8, std('#f2a7c3')); sideW.rotation.y = Math.PI / 2; sideW.position.set(-3.2, 4, 1.5); bedroom.add(sideW);
  const view = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd1ff'); gr.addColorStop(1, '#ffe2b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(70, 90, 34, 0, 7); g.fill(); const r = rng(3); for (let x = 0; x < w; x += 36) { g.fillStyle = ['#f6a3b8', '#a8c3f2', '#f9d47e'][x / 36 % 3 | 0]; const bh = 50 + r() * 70; g.fillRect(x, h - bh, 32, bh); } });
  winM = basic(view); const win = plane(1.6, 1.4, winM); win.position.set(1.0, 3.1, -2.38); bedroom.add(win);
  for (const [w, h, x, y] of [[1.8, 0.12, 1.0, 3.85], [1.8, 0.12, 1.0, 2.35], [0.12, 1.6, 0.15, 3.1], [0.12, 1.6, 1.85, 3.1], [0.08, 1.4, 1.0, 3.1]]) { const f = box(w, h, 0.1, '#ffffff', 0.03); f.position.set(x, y, -2.34); bedroom.add(f); }
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.PlaneGeometry(0.5, 6), new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), false, false);
    b.position.set(0.6 + i * 0.4, 1.6, -0.4); b.rotation.set(0.55, 0, 0.45); bedroom.add(b); sunbeams.push(b); }
  // 床
  const frame = box(2.4, 0.45, 3.0, '#b98252', 0.05); frame.position.set(-1.6, 0.22, -0.6); bedroom.add(frame);
  const matt = box(2.3, 0.3, 2.9, '#ffffff', 0.1); matt.position.set(-1.6, 0.6, -0.6); bedroom.add(matt);
  const blank = box(2.36, 0.18, 1.9, '#8fc6f0', 0.08); blank.position.set(-1.6, 0.82, -0.1); blank.rotation.z = 0.05; bedroom.add(blank);
  const pil = box(1.0, 0.24, 0.6, '#ffd6e2', 0.1); pil.position.set(-1.6, 0.85, -1.7); bedroom.add(pil);
  const poster = plane(0.9, 1.2, std('#ffffff', { map: canvasTex(128, 170, (g) => { g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 128, 170); g.fillStyle = '#f39a3d'; g.beginPath(); g.arc(64, 70, 34, 0, 7); g.fill(); g.fillStyle = '#4a3a50'; g.font = '22px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('加油！', 64, 140); }) }));
  poster.position.set(-1.6, 2.9, -2.38); bedroom.add(poster);
  // 闹钟
  alarm = new THREE.Group(); alarm.position.set(-0.3, 0, 0.6); bedroom.add(alarm);
  { const b = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 24), std('#ff6f7d')); b.rotation.x = Math.PI / 2; b.position.y = 0.26; alarm.add(b);
    const f = mesh(new THREE.CircleGeometry(0.18, 24), std('#ffffff')); f.position.set(0, 0.26, 0.072); alarm.add(f);
    for (const sx of [-1, 1]) { const bell = mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffd23a', { metalness: 0.5, roughness: 0.3 })); bell.position.set(sx * 0.13, 0.45, 0); bell.rotation.z = -sx * 0.5; alarm.add(bell);
      const leg = box(0.04, 0.12, 0.04, '#444', 0.01); leg.position.set(sx * 0.12, 0.06, 0); alarm.add(leg); }
    const hnd = box(0.02, 0.12, 0.01, '#333', 0.004); hnd.position.set(0, 0.3, 0.08); alarm.add(hnd); }
  // 椅子 + 短袖 + 帆布包
  const chair = new THREE.Group(); chair.position.set(1.9, 0, 0.0); chair.rotation.y = -0.5; bedroom.add(chair);
  { const s = box(0.8, 0.08, 0.8, '#f2b84b', 0.03); s.position.y = 0.7; chair.add(s); const bk = box(0.8, 0.8, 0.08, '#f2b84b', 0.03); bk.position.set(0, 1.1, -0.36); chair.add(bk);
    for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) { const l = box(0.06, 0.7, 0.06, '#c98b3a', 0.02); l.position.set(x, 0.35, z); chair.add(l); } }
  chairTee = box(0.7, 0.6, 0.06, '#fbfbff', 0.04); chairTee.position.set(0, 1.12, -0.3); chair.add(chairTee);
  chairTote = box(0.45, 0.5, 0.12, '#e6d6b6', 0.04); chairTote.position.set(0.1, 0.48, 0.42); chair.add(chairTote);
}

// ------------------------------------------------------------------ 玻璃店门 + 门外的街 (镜头 1 / 9 / 封面), 在 z = 9
const front = new THREE.Group(); scene.add(front);
{
  const fl2 = plane(14, 2.2, std('#e8dccb')); fl2.rotation.x = -Math.PI / 2; fl2.position.set(0, 0.002, 8); front.add(fl2);
  const street = plane(40, 40, std('#a9adba')); street.rotation.x = -Math.PI / 2; street.position.set(0, -0.02, 29); front.add(street);
  for (let i = 0; i < 9; i++) { const l = plane(40, 0.05, std('#8d92a2')); l.rotation.x = -Math.PI / 2; l.position.set(0, -0.01, 10.5 + i * 1.7); front.add(l); }
  const fm = std('#2f6f5e'), gl = new THREE.MeshStandardMaterial({ color: '#d8efff', transparent: true, opacity: 0.03, roughness: 0.9, side: THREE.DoubleSide });
  for (const [w, h, x, y] of [[8, 0.5, 0, 0.25], [8, 0.3, 0, 3.55], [0.14, 3.4, -1.05, 1.7], [0.14, 3.4, 1.05, 1.7], [0.14, 3.4, -3.4, 1.7], [0.14, 3.4, 3.4, 1.7]]) { const b = box(w === 8 && y < 1 ? 2.35 : w, h, 0.16, fm, 0.02); if (w === 8 && y < 1) { b.position.set(-2.22, y, 9); front.add(b); const b2 = box(2.35, h, 0.16, fm, 0.02); b2.position.set(2.22, y, 9); front.add(b2); } else { b.position.set(x, y, 9); front.add(b); } }
  const g_ = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), gl); g_.position.set(0, 1.7, 9); front.add(g_);
  const hd = box(0.06, 0.9, 0.08, '#f2c230', 0.02); hd.position.set(0.85, 1.4, 8.88); front.add(hd); front.userData.handle = hd;
  const upW = box(9, 4, 0.2, '#e98a5e', 0.02); upW.position.set(0, 5.7, 9); front.add(upW);
  // 从店里看: 牌子写着 (背面) OPEN, 对着我们的是 CLOSED? 店里这面印“营业中”
  const sg = mesh(new THREE.PlaneGeometry(0.8, 0.42), std('#ffffff', { map: canvasTex(256, 134, (g, w, h) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2574c'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e2574c'; g.font = 'bold 58px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.font = 'bold 50px "WenQuanYi Zen Hei"'; g.fillText('CLOSED', w / 2, 62); g.font = 'bold 42px "WenQuanYi Zen Hei"'; g.fillText('休息中', w / 2, 112); }) })); sg.rotation.y = Math.PI; sg.position.set(-0.1, 3.42, 8.86); sg.scale.setScalar(0.85); front.add(sg); front.userData.sign = sg;
  // 对街的彩色小楼
  const r = rng(41), cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'];
  for (let i = 0; i < 11; i++) { const h = 5 + r() * 5, x = -14 + i * 2.8; const b = box(2.7, h, 3, cols[i % 6], 0.05); b.position.set(x, h / 2, 33); front.add(b);
    const wm = std('#fff7dc', { emissive: '#ffe9a8', emissiveIntensity: 0.4 }); for (let y = 1.4; y < h - 0.6; y += 1.3) for (const dx of [-0.7, 0.7]) { const w_ = mesh(new THREE.PlaneGeometry(0.6, 0.7), wm, false, false); w_.rotation.y = Math.PI; w_.position.set(x + dx, y, 31.48); front.add(w_); } }
}
const customers = [...CUSTOMERS, ...CUSTOMERS.slice(3, 10), ...CUSTOMERS.slice(0, 2)].map(c => { const k = makeCustomer(c); scene.add(k.root); return k; });   // 19 位 + 金毛 = 20
const golden = makeGolden(); scene.add(golden.root);
// 排队: 之字形往街对面排
const queuePos = i => [-0.55 + 1.25 * Math.sin(i * 0.62 - 0.9) * (0.7 + i * 0.05), 10.3 + i * 0.95];
function placeQueue(t, o = {}) {
  customers.forEach((c, i) => { const [x, z] = queuePos(i); c.root.position.set(x, 0, z + (o.dz || 0)); c.root.rotation.y = Math.PI + 0.25 * Math.sin(i * 3); c.root.scale.setScalar(1); c.update(t + i * 1.31, { hop: i % 4 === 0 ? 0.6 : 0, expr: o.expr, talk: !o.expr && (i + Math.floor(t / 2)) % 5 === 0 }); });
}

// ------------------------------------------------------------------ 天没亮的小巷店面 + 卷帘门 (镜头 3)
const shop = new THREE.Group(); scene.add(shop);
const OPEN_H = 2.95; let shutter, shutBar, slatT, shopGlow, lampM;
{
  const stoneT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7f8390'; g.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) { const v = 125 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 14})`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 6); g.fill(); } });
  stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping; stoneT.repeat.set(6, 5);
  const fl = plane(14, 12, std('#ffffff', { map: stoneT, roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; fl.position.z = 4; shop.add(fl);
  const brickT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#a65a4c'; g.fillRect(0, 0, w, h); const r = rng(4); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -40 : 0; x < w; x += 80) { g.fillStyle = `hsl(${8 + r() * 10},${38 + r() * 10}%,${50 + r() * 9}%)`; g.fillRect(x + 2, y + 2, 76, 28); } });
  brickT.wrapS = brickT.wrapT = THREE.RepeatWrapping; brickT.repeat.set(0.5, 0.5); const bm = std('#ffffff', { map: brickT });
  for (const [w, h, x, y] of [[3, 8, -3.0, 4], [3, 8, 3.0, 4], [3.02, 4.4, 0, 5.8]]) { const b = mesh(new THREE.BoxGeometry(w, h, 0.4), bm); b.position.set(x, y, -0.2); shop.add(b); }
  const back_ = plane(3.2, 3.8, std('#e9b98a')); back_.position.set(0, 1.8, -1.9); shop.add(back_); const flr = plane(3.2, 2, std('#7a5644')); flr.rotation.x = -Math.PI / 2; flr.position.set(0, 0.01, -0.9); shop.add(flr);
  for (const sx of [-1, 1]) { const s = plane(2, 3.8, std('#dba77a')); s.rotation.y = -sx * Math.PI / 2; s.position.set(sx * 1.5, 1.8, -0.9); shop.add(s); const fr = box(0.14, 3.6, 0.2, '#2f6f5e', 0.02); fr.position.set(sx * 1.5, 1.8, 0.06); shop.add(fr); }
  const ct = box(2.2, 1.0, 0.5, '#c98b5a', 0.04); ct.position.set(0, 0.5, -1.4); shop.add(ct); for (let i = 0; i < 5; i++) { const c = mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 14), std(['#fff', '#f6b3c7', '#9fd0f0'][i % 3])); c.position.set(-0.8 + i * 0.4, 1.1, -1.35); shop.add(c); }
  shopGlow = new THREE.PointLight('#ffcf8f', 0, 5, 1.4); shopGlow.position.set(0, 2.6, -0.8); shop.add(shopGlow);
  const roll = mesh(new THREE.CylinderGeometry(0.26, 0.26, 3.1, 20), std('#8f97a6', { metalness: 0.5, roughness: 0.4 })); roll.rotation.z = Math.PI / 2; roll.position.set(0, 3.72, 0.1); shop.add(roll);
  slatT = canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#e3e8f0'); gr.addColorStop(0.75, '#aeb6c6'); gr.addColorStop(1, '#6f7789'); g.fillStyle = gr; g.fillRect(0, y, w, 32); } }); slatT.wrapS = slatT.wrapT = THREE.RepeatWrapping;
  shutter = plane(2.9, 1, std('#ffffff', { map: slatT, metalness: 0.3, roughness: 0.5 })); shutter.castShadow = true; shop.add(shutter);
  shutBar = new THREE.Group(); shop.add(shutBar); const br_ = box(2.9, 0.16, 0.12, '#6f7789', 0.03); shutBar.add(br_); const hb = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 12), std('#f2c230', { metalness: 0.5, roughness: 0.3 })); hb.rotation.z = Math.PI / 2; hb.position.set(0, 0, 0.42); shutBar.add(hb); for (const x of [-1.1, 1.1]) { const s = box(0.06, 0.06, 0.4, '#d9a52a', 0.02); s.position.set(x, 0, 0.22); shutBar.add(s); }
  const sign = plane(2.6, 0.75, std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35, map: canvasTex(520, 150, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98252'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#ffe7a6'; g.font = 'bold 72px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('COFFEE 咖啡', w / 2, 102); }) })); sign.material.emissiveMap = sign.material.map; sign.position.set(0, 4.55, 0.06); shop.add(sign);
  const gT = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.font = 'bold 74px "WenQuanYi Zen Hei"'; g.lineWidth = 9; g.strokeStyle = '#2b2440'; for (const [s, x, y, c] of [['喵~', 14, 100, '#ffd23a'], ['♥', 150, 210, '#ff6fa0'], ['嗨', 30, 200, '#5ec8f2']]) { g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); } });
  for (const [x, y] of [[-2.35, 1.7], [2.4, 2.4]]) { const g_ = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), std('#ffffff', { map: gT, transparent: true })); g_.position.set(x, y, 0.01); shop.add(g_); }
  lampM = new THREE.MeshBasicMaterial({ color: '#ffe2a0' }); for (const x of [-1.75, 1.75]) { const b = mesh(new THREE.SphereGeometry(0.13, 14, 10), lampM, false, false); b.position.set(x, 3.7, 0.2); shop.add(b); }
  for (const [x, c] of [[-2.0, '#3f7fd0'], [-2.0, '#e2574c']]) { const b = box(0.7, 0.4, 0.5, c, 0.03); b.position.set(x, c === '#3f7fd0' ? 0.2 : 0.6, 0.5); b.rotation.y = c === '#3f7fd0' ? 0.1 : -0.15; shop.add(b); }
}
function setShutter(b) {   // b = 底边高度
  const h = Math.max(0.05, 3.62 - b); shutter.scale.y = h; shutter.position.set(0, b + h / 2, 0.04); slatT.repeat.set(1, h / 1.6); shutBar.position.set(0, b, 0.06);
}

// ------------------------------------------------------------------ 大咖啡机 (镜头 4): 两只表盘像眼睛
const bigEm = new THREE.Group(); scene.add(bigEm);
const emFaceT = canvasTex(520, 300, () => {});
function drawEmFace(k, t) {   // k 0..1 压力
  const g = emFaceT.userData.g; g.fillStyle = '#dfe3ea'; g.fillRect(0, 0, 520, 300);
  for (const sx of [-1, 1]) { const x = 260 + sx * 130; g.fillStyle = '#fffdf4'; g.strokeStyle = '#3a3440'; g.lineWidth = 12; g.beginPath(); g.arc(x, 130, 84, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#e8455f'; g.lineWidth = 14; g.beginPath(); g.arc(x, 130, 62, -0.7, 0.5); g.stroke(); g.strokeStyle = '#7ac48a'; g.beginPath(); g.arc(x, 130, 62, 2.6, 4.6); g.stroke();
    const a = lerp(2.9, 6.6, k) + 0.12 * k * Math.sin(t * 50 + x); g.strokeStyle = '#2a1a22'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 130); g.lineTo(x + 54 * Math.cos(a), 130 + 54 * Math.sin(a)); g.stroke(); g.fillStyle = '#2a1a22'; g.beginPath(); g.arc(x, 130, 14, 0, 7); g.fill();
    g.strokeStyle = k > 0.4 ? '#e8455f' : '#8a90a0'; g.lineWidth = 20; g.beginPath(); g.moveTo(x + sx * 78, lerp(28, 6, k)); g.lineTo(x - sx * 60, lerp(28, 66, k)); g.stroke(); }   // 眉毛
  g.fillStyle = '#3a3440'; g.beginPath(); g.roundRect(170, 236, 180, 18 + 30 * k, 12); g.fill(); emFaceT.needsUpdate = true;
}
const WAND = new THREE.Vector3(1.32, 0.62, 0.72);
{
  const steel = std('#dfe3ea', { metalness: 0.75, roughness: 0.28 }), red = std('#e2574c', { roughness: 0.4 });
  const top = box(2.9, 1.5, 1.2, steel, 0.12); top.position.y = 1.75; bigEm.add(top); const st1 = box(2.94, 0.2, 1.24, red, 0.05); st1.position.y = 2.42; bigEm.add(st1);
  const back_ = box(2.7, 1.1, 0.5, std('#b9bfcb', { metalness: 0.6, roughness: 0.35 }), 0.06); back_.position.set(0, 0.6, -0.3); bigEm.add(back_); const base = box(2.9, 0.2, 1.3, steel, 0.06); base.position.y = 0.1; bigEm.add(base);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.32), std('#ffffff', { map: emFaceT, roughness: 0.5 })); f.position.set(0, 1.76, 0.612); bigEm.add(f);
  for (const x of [-0.7, 0.1]) { const gh = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 20), steel); gh.position.set(x, 0.9, 0.35); bigEm.add(gh); const h_ = box(0.12, 0.1, 0.6, '#2b2b33', 0.04); h_.position.set(x, 0.82, 0.75); bigEm.add(h_); }
  const w1 = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 12), steel); w1.position.set(1.2, 0.95, 0.62); w1.rotation.z = 0.25; bigEm.add(w1);
  for (let i = 0; i < 6; i++) { const c = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.26, 16), std(['#fff', '#f6b3c7', '#9fd0f0'][i % 3], { roughness: 0.3 })); c.position.set(-1.1 + i * 0.44, 2.66, 0); bigEm.add(c); }
  bigEm.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const steams = []; for (let i = 0; i < 46; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); steams.push(s); }
const milkCrate = new THREE.Group(); scene.add(milkCrate);
{ const c = std('#3f7fd0'); const b = box(1.1, 0.12, 0.9, c, 0.03); b.position.y = 0.56; milkCrate.add(b); for (const y of [0.06, 0.31]) { const r_ = box(1.1, 0.12, 0.9, c, 0.03); r_.position.y = y; milkCrate.add(r_); } for (const [x, z] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4], [0, 0.42], [0, -0.42]]) { const p = box(0.1, 0.6, 0.08, c, 0.02); p.position.set(x, 0.3, z); milkCrate.add(p); }
  const lb = plane(0.5, 0.2, std('#ffffff', { map: canvasTex(200, 80, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 80); g.fillStyle = '#3f7fd0'; g.font = 'bold 38px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('MILK 牛奶', 100, 54); }) })); lb.position.set(0, 0.32, 0.47); milkCrate.add(lb); }

// ------------------------------------------------------------------ 角色 / 道具
const mango = makeMango(); scene.add(mango.root);
const ghosts = [0.42, 0.24].map(op => { const m = makeMango(); scene.add(m.root); m.root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = false; } }); return m; });
const bunny = makeBunny(); scene.add(bunny.root);
const cup = makeCup(); scene.add(cup.root); const cup2 = makeCup(); scene.add(cup2.root); const cup3 = makeCup(); scene.add(cup3.root);
const jug = makeJug(); mango.arms[1].children[0].add(jug); jug.position.set(0.05, -0.62, 0.12); jug.rotation.set(Math.PI / 2, 0, 0);
const phoneM = new THREE.Group(); mango.torsoG.add(phoneM); phoneM.position.set(0, 0.62, 0.86); phoneM.rotation.x = -0.55; phoneM.scale.setScalar(1.25);
{ const b = box(0.24, 0.42, 0.04, '#40384a', 0.03); phoneM.add(b); const s = mesh(new THREE.PlaneGeometry(0.2, 0.36), new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), false, false); s.position.z = -0.022; s.rotation.y = Math.PI; phoneM.add(s); }
const hearts = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [14, 9, 12], '#ff9fc2', 1.1 * SS, 11, -0.35); scene.add(petals);
const callCanvas = document.createElement('canvas'); callCanvas.width = 1080; callCanvas.height = 1872; callCanvas.getContext('2d').scale(3, 3);
const napCanvas = document.createElement('canvas'); napCanvas.width = napCanvas.height = 512; drawNapkin(napCanvas.getContext('2d'), 512, 512);
const napT = new THREE.CanvasTexture(napCanvas); napT.colorSpace = THREE.SRGBColorSpace;
const napGeo = new THREE.PlaneGeometry(1.15, 1.15, 12, 12); const napkin = mesh(napGeo, std('#ffffff', { map: napT, side: THREE.DoubleSide, roughness: 0.95 })); scene.add(napkin);
const napBase = napGeo.attributes.position.array.slice();
function bendNap(k, t) { const a = napGeo.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = k * (0.1 * Math.sin(napBase[i] * 3 + t * 4) + 0.08 * Math.cos(napBase[i + 1] * 3 + t * 3)); napGeo.attributes.position.needsUpdate = true; napGeo.computeVertexNormals(); }
// 狗狗奶泡小纸杯
const pup = new THREE.Group(); scene.add(pup); let pupFoam;
{ const c = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.32, 24), std('#f2b8c8')); c.position.y = 0.16; pup.add(c); const pw = std('#ffffff'); for (const [x, y, r_] of [[0, 0.13, 0.05], [-0.055, 0.2, 0.024], [0, 0.22, 0.024], [0.055, 0.2, 0.024]]) { const d = mesh(new THREE.SphereGeometry(r_, 10, 8), pw, false); d.scale.z = 0.4; d.position.set(x, y, 0.18); pup.add(d); }
  pupFoam = new THREE.Group(); for (const [x, y, z, r_] of [[0, 0.36, 0, 0.17], [0.07, 0.47, 0.02, 0.11], [-0.05, 0.52, 0, 0.09]]) { const b = mesh(new THREE.SphereGeometry(r_, 16, 12), std('#fffdf6')); b.position.set(x, y, z); pupFoam.add(b); } pup.add(pupFoam); }
// 菜单 (被尾巴扫飞) / 盘子 / 单子
const menuT = canvasTex(160, 220, g => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 160, 220); g.fillStyle = '#e2574c'; g.fillRect(0, 0, 160, 46); g.fillStyle = '#fff'; g.font = 'bold 28px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('MENU 菜单', 80, 34); g.fillStyle = '#8a6a5a'; for (let i = 0; i < 6; i++) g.fillRect(20, 66 + i * 24, 60 + (i * 37) % 60, 9); });
const menus = []; for (let i = 0; i < 9; i++) { const m = mesh(new THREE.PlaneGeometry(0.42, 0.58), std('#ffffff', { map: menuT, side: THREE.DoubleSide })); scene.add(m); menus.push(m); }
const mkPlate = kind => { const g = new THREE.Group(); const p = mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.05, 28), std('#ffffff', { roughness: 0.3 })); g.add(p);
  const t = box(0.4, 0.08, 0.36, '#d99a55', 0.03); t.position.y = 0.07; g.add(t);
  if (kind === 'avo') { const a = box(0.34, 0.07, 0.3, '#9ccb5a', 0.03); a.position.y = 0.14; g.add(a); for (let i = 0; i < 3; i++) { const c = mesh(new THREE.SphereGeometry(0.045, 10, 8), std('#e8455f')); c.position.set(-0.1 + i * 0.1, 0.2, 0.04 * (i % 2)); g.add(c); } }
  else for (const x of [-0.1, 0.1]) { const e = mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#ffffff')); e.scale.y = 0.75; e.position.set(x, 0.15, 0); g.add(e); const s = mesh(new THREE.SphereGeometry(0.075, 12, 8), std('#ffcf3a')); s.scale.y = 0.6; s.position.set(x, 0.21, 0); g.add(s); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; };
const plates = [mkPlate('avo'), mkPlate('egg'), mkPlate('avo'), mkPlate('egg')];
const tickets = []; { const tT = canvasTex(128, 180, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 128, 180); g.fillStyle = '#6a5a6a'; for (let i = 0; i < 7; i++) g.fillRect(14, 22 + i * 21, 40 + (i * 43) % 58, 8); g.fillStyle = '#e8455f'; g.fillRect(14, 160, 100, 8); });
  for (let i = 0; i < 14; i++) { const p = new THREE.Group(); const m = mesh(new THREE.PlaneGeometry(0.34, 0.5), std('#ffffff', { map: tT, side: THREE.DoubleSide })); m.position.y = -0.25; p.add(m); scene.add(p); tickets.push(p); } }
const tRail = box(5, 0.06, 0.08, '#cfd5de', 0.02); scene.add(tRail);
const toaster = new THREE.Group(); scene.add(toaster); { const b = box(0.8, 0.5, 0.5, std('#5ec8f2', { roughness: 0.3 }), 0.14); b.position.y = 0.27; toaster.add(b); for (const z of [-0.09, 0.09]) { const s = box(0.56, 0.03, 0.09, '#3a3440', 0.01); s.position.set(0, 0.52, z); toaster.add(s); } }
const mkToast = () => { const g = new THREE.Group(); const c = box(0.42, 0.4, 0.07, '#c98246', 0.04), i_ = box(0.34, 0.32, 0.08, '#f8d596', 0.03); g.add(c, i_); scene.add(g); return g; };
const toasts = [mkToast(), mkToast()];
const streaks = []; for (let i = 0; i < 9; i++) { const s = mesh(new THREE.PlaneGeometry(1.8, 0.09 + (i % 3) * 0.05), new THREE.MeshBasicMaterial({ color: ['#f9a9c4', '#fde0e9', '#e8455f'][i % 3], transparent: true, opacity: 0.6, depthWrite: false }), false, false); scene.add(s); streaks.push(s); }
// 收银机 / 长小票 / 小费罐 / 燕麦奶盒 / 杯子塔
const till = new THREE.Group(); scene.add(till); { const b = box(0.6, 0.26, 0.5, '#4a4454', 0.05); b.position.y = 0.13; till.add(b); const s = box(0.56, 0.42, 0.06, '#2b2b33', 0.03); s.position.set(0, 0.46, 0); s.rotation.x = -0.3; till.add(s); const sc = mesh(new THREE.PlaneGeometry(0.48, 0.34), new THREE.MeshBasicMaterial({ color: '#8fe0c0' }), false, false); sc.position.set(0, 0.47, 0.035); sc.rotation.x = -0.3; till.add(sc); }
const receiptT = canvasTex(128, 512, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 128, 512); g.fillStyle = '#7a6a7a'; for (let i = 0; i < 20; i++) { g.fillRect(12, 16 + i * 24, 30 + (i * 31) % 40, 7); g.fillRect(96, 16 + i * 24, 20, 7); } g.fillStyle = 'rgba(232,69,95,0.35)'; g.fillRect(6, 84, 116, 24); });
const receipt = mesh(new THREE.PlaneGeometry(0.36, 1), std('#ffffff', { map: receiptT, side: THREE.DoubleSide })); scene.add(receipt);
const tip = new THREE.Group(); scene.add(tip); { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.4, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#d8efff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.1 })); j.position.y = 0.2; tip.add(j); const l = plane(0.26, 0.13, std('#ffffff', { map: canvasTex(128, 64, g => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; g.font = 'bold 28px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('TIPS', 64, 28); g.fillText('小费', 64, 57); }) })); l.position.set(0, 0.18, 0.18); tip.add(l); }
const fish = new THREE.Group(); scene.add(fish); { const m = std('#8fb6d8', { metalness: 0.3, roughness: 0.4 }); const b = mesh(new THREE.SphereGeometry(0.13, 16, 10), m); b.scale.set(1.5, 0.7, 0.4); fish.add(b); const t = mesh(new THREE.ConeGeometry(0.11, 0.16, 4), m); t.rotation.z = Math.PI / 2; t.scale.z = 0.4; t.position.x = 0.24; fish.add(t); const e = mesh(new THREE.SphereGeometry(0.02, 8, 6), std('#222')); e.position.set(-0.11, 0.02, 0.05); fish.add(e); }
const oat = new THREE.Group(); scene.add(oat); { const b = box(0.38, 0.62, 0.3, '#f3e3c3', 0.03); oat.add(b); const l = plane(0.34, 0.5, std('#ffffff', { map: canvasTex(170, 250, g => { g.fillStyle = '#f3e3c3'; g.fillRect(0, 0, 170, 250); g.fillStyle = '#5b8fd0'; g.fillRect(0, 60, 170, 120); g.fillStyle = '#fff'; g.font = 'bold 62px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('OAT', 85, 118); g.font = '36px "WenQuanYi Zen Hei"'; g.fillText('燕麦奶', 85, 164); }) })); l.position.z = 0.153; oat.add(l); const cap = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14), std('#e2574c')); cap.position.set(0.06, 0.35, 0); oat.add(cap); }
const messCups = []; { const r = rng(23); for (let i = 0; i < 46; i++) { const c = mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.26, 16), std(['#ffffff', '#f6b3c7', '#9fd0f0', '#fff1a8'][i % 4], { roughness: 0.3 })); scene.add(c); c.userData = { r: [r(), r(), r(), r()] }; messCups.push(c); } }
const tableB = new THREE.Group(); scene.add(tableB); { const t = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 28), std('#f3ece4')); t.position.y = 1.0; tableB.add(t); const l = box(0.1, 1.0, 0.1, '#5a4038', 0.02); l.position.y = 0.5; tableB.add(l); }
const stacked = new THREE.Group(); scene.add(stacked);   // 还没开店: 椅子倒扣在桌上
for (const [x, z] of [[-2.2, 3.4], [2.5, 3.0], [-2.3, 6.0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); const t = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.07, 24), std('#f3ece4')); t.position.y = 0.95; const l = box(0.1, 0.95, 0.1, '#5a4038', 0.02); l.position.y = 0.47; g.add(t, l); const s = box(0.6, 0.07, 0.6, '#f2b84b', 0.02); s.position.y = 1.06; g.add(s); for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const k = box(0.06, 0.6, 0.06, '#c98b3a', 0.02); k.position.set(a, 1.4, b); g.add(k); } stacked.add(g); }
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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.3); size *= k; if (size < 4) return; y += 5 * Math.sin(age * 3);
  const [l1, l2] = s.split('\n'), s2 = Math.max(size * 0.8, 30 * k);   // 第二行: 中文翻译
  ctx.font = `${size}px ${FONT}`; let w = ctx.measureText(l1).width; if (l2) { ctx.font = `${s2}px ${FONT}`; w = Math.max(w, ctx.measureText(l2).width); }
  w += size * 1.2; const h = size * 1.7 + (l2 ? s2 * 1.25 : 0); if (l2) y -= s2 * 0.6;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16); y = Math.max(y, 640);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, size * 0.68); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 22 * k); ctx.lineTo(x + 14 * k, y + h / 2 - 2); ctx.fill();
  txt(l1, x, y + 2 - (l2 ? s2 * 0.6 : 0), size, fg); if (l2) txt(l2, x, y + size * 0.62, s2, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [energy, state, tag] = sc.hud;
  const x = 34, y = 96;
  ctx.fillStyle = 'rgba(66,38,63,0.74)'; ctx.beginPath(); ctx.roundRect(x - 18, y - 36, 292, 352, 26); ctx.fill();   // 底板, 压住后面的菜单黑板
  txt('芒果打工日记', x, y, 40, '#fff', INK, 8, 'left');
  txt('SUNDAY SHIFT 周日早班', x, y + 38, 21, '#ffe98f', INK, 5, 'left');
  txt('体力', x, y + 86, 32, '#fff', INK, 7, 'left');
  const ns = 84 * (0.7 + 0.3 * back(lt / 0.4));
  const v = Math.round(energy);
  txt(String(v), x + 80, y + 100, ns, energy < 30 ? '#ff7a8a' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + 88 + w, y + 114, 38, '#fff', INK, 8, 'left');
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x, y + 158, 230, 30, 10); ctx.fill();
  ctx.fillStyle = energy < 30 ? '#ff6f7d' : energy < 60 ? '#ffd23a' : '#7be08a';
  ctx.beginPath(); ctx.roundRect(x + 5, y + 163, 220 * energy / 100, 20, 7); ctx.fill();
  txt(`状态: ${state}`, x, y + 222, 30, '#fff', INK, 7, 'left');
  ctx.fillStyle = sc.name === 'bunny' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 254, 230, 46, 23); ctx.fill();
  txt(tag, x + 115, y + 278, 28, '#fff');
}
function drawScreenText(sc, lt) {   // 屏幕字: 画面上三分之一
  let s = sc.scr, t0 = 0.25; if (Array.isArray(s)) { let c = null; for (const q of s) if (lt >= q[0]) c = q; if (!c) return; [t0, s] = c; } if (!s) return;
  const lines = s.split('\n'); const age = lt - t0; if (age < 0) return;
  const k = back(age / 0.35), y = 520 + 5 * Math.sin(age * 2.6);
  let fs = 50; ctx.font = `${fs}px ${FONT}`; while (fs > 26 && ctx.measureText(lines[0]).width > 940) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const fs2 = Math.min(fs * 0.72, 34);
  ctx.save(); ctx.translate(540, y); ctx.scale(k, k);
  ctx.font = `${fs}px ${FONT}`; let w = ctx.measureText(lines[0]).width; if (lines[1]) { ctx.font = `${fs2}px ${FONT}`; w = Math.max(w, ctx.measureText(lines[1]).width); }
  const h = fs * 1.5 + (lines[1] ? fs2 * 1.4 : 0);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(-w / 2 - 34, -h / 2, w + 68, h, 30); ctx.fill();
  ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.roundRect(-w / 2 - 34, -h / 2, 14, h, [30, 0, 0, 30]); ctx.fill();
  txt(lines[0], 0, lines[1] ? -fs2 * 0.6 : 2, fs, INK);
  if (lines[1]) txt(lines[1], 0, fs * 0.55 + 4, fs2, '#8a5a7a');
  ctx.restore();
}
function wrapLines(s, fs, maxW) {
  if (s.includes('\n')) return s.split('\n');   // 手动换行: 不拆开英文短语
  ctx.font = `${fs}px ${FONT}`; if (ctx.measureText(s).width <= maxW) return [s];
  let best = Math.floor(s.length / 2), bd = 1e9;
  for (let i = 4; i < s.length - 3; i++) { if ('，。、：, '.includes(s[i - 1])) { const d = Math.abs(i - s.length / 2); if (d < bd) { bd = d; best = i; } } }
  return [s.slice(0, best).trim(), s.slice(best).trim()];
}
function drawCaption(sc, rt) {   // 字幕: 按时间点逐句出现 (芒果的内心独白)
  let i = -1; sc.cap.forEach((c, k) => { if (rt >= c[0]) i = k; });
  if (i < 0) return;
  const [t0, cn, en] = sc.cap[i], u = rt - t0;
  const lines = wrapLines(cn, 62, 980);
  const y0 = 1290 - (lines.length - 1) * 38;
  lines.forEach((l, j) => { const a = u - j * 0.1; if (a > 0) txt(l, 540, y0 + j * 80, Math.max(8, 62 * back(a / 0.3)), '#ffe14a', '#5a2a48', 14); });
  let ew = 40; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1010) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (u > 0.15) txt(en, 540, y0 + lines.length * 80 - 12, ew, '#fff', INK, 9);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.oat] + 4.2, end = STARTS[IDX.bunny];
  if (gt < start || gt >= end) return;
  ctx.save(); ctx.beginPath(); ctx.rect(318, 0, W, H); ctx.clip();
  const r = rng(2026), cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  // 每行一个速度, 一条接一条排开, 不会互相重叠
  for (let lane = 0; lane < 6; lane++) {
    const sp = 320 + r() * 140; let x = W + ((lane * 3) % 6) * 90 - (gt - start) * sp;
    for (let j = 0; j < 12; j++) {
      const s = DANMAKU[(lane * 5 + j * 7) % DANMAKU.length], col = cols[Math.floor(r() * 5)];
      ctx.font = `38px ${FONT}`; const w = ctx.measureText(s).width;
      if (x < W && x + w > 200) txt(s, x, 190 + lane * 52, 38, col, INK, 6, 'left');
      x += w + 50 + r() * 90;
    }
  }
  ctx.restore();
}
// 盖章: 从大往下砸, 微微倾斜, 红框
function stamp(s, x, y, age, col = '#e8455f', size = 70, rot = -0.12) {
  if (age < 0) return;
  const k = age < 0.18 ? lerp(2.4, 0.92, age / 0.18) : 0.92 + 0.08 * back((age - 0.18) / 0.25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.globalAlpha = clamp(age / 0.1);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 0.9, h = size * 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 10); ctx.stroke();
  txt(s, 0, 4, size, col);
  ctx.restore(); ctx.globalAlpha = 1;
}
// ------------------------------------------------------------------ 第二集的 2D 卡片
function drawChat(rt, x, y) {   // 镜头 2: Steve 的聊天窗口
  const age = rt - 0.5; if (age < 0) return; const k = back(age / 0.4), w = 560, h = 640;
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(rt * 2)); ctx.scale(k, k);
  ctx.fillStyle = '#2b2533'; ctx.beginPath(); ctx.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 50); ctx.fill(); ctx.fillStyle = '#eef3fb'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 38); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, 78, [38, 38, 0, 0]); ctx.fill(); ctx.fillStyle = '#8b7766'; ctx.beginPath(); ctx.arc(-w / 2 + 52, -h / 2 + 39, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-w / 2 + 52 + s * 10, -h / 2 + 34, 8, 0, 7); ctx.stroke(); }
  txt('Steve 老板', -w / 2 + 92, -h / 2 + 40, 32, INK, null, 0, 'left');
  const gone = rt > 6.6; txt(gone ? '● 离线' : '● 在线', w / 2 - 24, -h / 2 + 40, 24, gone ? '#a0a0ac' : MINT, null, 0, 'right');
  const msgs = [[1.3, 0, 'Mate（哥们）! 咖啡师病了'], [2.3, 0, '我回乡下'], [3.3, 0, '明天你开店'], [4.2, 1, '？？？'], [5.0, 0, "You'll be right, mate!"]];
  let yy = -h / 2 + 128;
  msgs.forEach(([t0, me, s]) => { const a = rt - t0; if (a < 0) return; const kk = back(a / 0.28); ctx.font = `36px ${FONT}`; const bw = ctx.measureText(s).width + 48, bx = me ? w / 2 - 20 - bw : -w / 2 + 20;
    ctx.save(); ctx.translate(me ? w / 2 - 20 : -w / 2 + 20, yy); ctx.scale(kk, kk); ctx.translate(me ? -(w / 2 - 20) : w / 2 - 20, -yy); ctx.fillStyle = me ? '#ffb3cf' : s.startsWith('You') ? '#ffe14a' : '#ffffff'; ctx.beginPath(); ctx.roundRect(bx, yy - 34, bw, 68, 26); ctx.fill(); txt(s, bx + bw / 2, yy + 2, 36, INK); ctx.restore(); yy += 82; });
  if (rt > 5.7) { const a = clamp((rt - 5.7) / 0.2); ctx.globalAlpha = a; txt('（放心，你没问题的）', -w / 2 + 28, yy - 14, 28, '#7a6a86', null, 0, 'left'); ctx.globalAlpha = 1; }
  else if (rt > 0.8 && [[0.8, 1.3], [1.8, 2.3], [2.8, 3.3], [4.5, 5.0]].some(([a, b]) => rt >= a && rt < b)) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#a9b3c6'; ctx.beginPath(); ctx.arc(-w / 2 + 44 + i * 24, yy - 6 * Math.max(0, Math.sin(rt * 12 - i)), 8, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawSteve(lt, rt, x, y, thumb, talk) {
  if (rt < 0.7) return; const k = back((rt - 0.7) / 0.4), w = 372 * k, h = 645 * k; if (w < 8) return;
  drawSteveCall(callCanvas.getContext('2d'), lt, 360, 624, thumb, talk); y += 5 * Math.sin(lt * 2);
  ctx.fillStyle = '#2b2533'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 12, y - h / 2 - 12, w + 24, h + 24, 44); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 34); ctx.clip(); ctx.drawImage(callCanvas, x - w / 2, y - h / 2, w, h); ctx.restore();
  pill('Steve · 乡下', x, y + h / 2 - 34 * k, 26, 'rgba(40,30,50,0.6)');
}
function menuInset(age, x, y) {   // 镜头 8: 放大菜单角落那行小字
  if (age < 0) return; const k = back(age / 0.35), r = 205 * k; if (r < 4) return; y += 4 * Math.sin(age * 2.4);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.fillStyle = '#2d3a34'; ctx.fillRect(x - r, y - r, r * 2, r * 2); txt('MENU 菜单', x, y - 112 * k, 46 * k, '#fff'); txt('Flat white 澳白 · Latte 拿铁', x, y - 60 * k, 24 * k, '#cfe0d6');
  ctx.fillStyle = '#ffe14a'; ctx.fillRect(x - r, y - 28 * k, r * 2, 96 * k); txt('周日及公共假期', x, y - 2 * k, 32 * k, INK); txt('加收附加费', x, y + 42 * k, 46 * k, RED); txt('（白纸黑字）', x, y + 104 * k, 28 * k, '#ffffff'); ctx.restore();
  ctx.lineWidth = 18; ctx.strokeStyle = '#c98b5a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 0.75, y + r * 0.75); ctx.lineTo(x - r * 1.12, y + r * 1.12); ctx.stroke();
}
function thought(s, x, y, size, age) {   // 内心独白云朵
  if (age < 0) return; const k = back(age / 0.35); size *= k; if (size < 4) return; ctx.font = `${size}px ${FONT}`; const lines = s.split('\n'), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.8, h = lines.length * size * 1.35 + size * 0.9; y += 5 * Math.sin(age * 2.4); x = clamp(x, w / 2 + 30, W - w / 2 - 30);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.42); ctx.fill(); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + w * (i + 0.5) / 6, y - h / 2 + 4, w / 11, 0, 7); ctx.arc(x - w / 2 + w * (i + 0.5) / 6, y + h / 2 - 4, w / 12, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x + 40, y + h / 2 + 50 * k, 15 * k, 0, 7); ctx.arc(x + 58, y + h / 2 + 82 * k, 9 * k, 0, 7); ctx.fill(); lines.forEach((l, i) => txt(l, x, y + (i - (lines.length - 1) / 2) * size * 1.35, size, INK));
}
function napCard(age, x, y, size) {
  if (age < 0) return; const k = back(age / 0.45); ctx.save(); ctx.translate(x, y + 6 * Math.sin(age * 1.8)); ctx.rotate(-0.07 + 0.02 * Math.sin(age * 1.4)); ctx.scale(k, k); ctx.shadowColor = 'rgba(80,40,70,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.drawImage(napCanvas, -size / 2, -size / 2, size, size); ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
const ENVS = { cafe, bedroom, shop };
function env(kind, f = false) { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; front.visible = f; }
let labels = [];
const L = (fn) => labels.push(fn);
const mpos = (x, y, z, ry = 0) => { mango.root.position.set(x, y, z); mango.root.rotation.set(0, ry, 0); };
const wp = new THREE.Vector3();
const between = (t, a, b) => t >= a && t < b;
const world = (obj, x, y, z) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const seen = (t0, t1, obj, off, fn) => L((rt) => { if (between(rt, t0, t1)) { const [x, y] = proj(obj, off); fn(x, y, rt - t0); } });
const PROPS = [cup.root, cup2.root, cup3.root, jug, phoneM, milkCrate, bigEm, napkin, pup, tRail, toaster, till, receipt, tip, fish, oat, tableB, stacked, golden.root, bunny.root, mango.root, ...ghosts.map(g => g.root), ...customers.map(c => c.root), ...menus, ...plates, ...tickets, ...toasts, ...streaks, ...messCups, ...steams, ...hearts];
const NIGHT = () => { hemi.color.set('#b9b4f2'); hemi.groundColor.set('#5a4a86'); hemi.intensity = 0.95; sun.color.set('#c6c2ff'); sun.intensity = 0.7; };
// lt: 画面时间 (定格时停住), rt: 真实时间 (字幕/盖章用)
function setup(name, lt, dur, gt, rt) {
  PROPS.forEach(o => o.visible = false);
  cup.root.scale.setScalar(1); cup.root.rotation.set(0, 0, 0); mango.root.scale.setScalar(1); receipt.rotation.set(0, 0, 0); golden.root.rotation.set(0, 0, 0); golden.root.scale.setScalar(1);
  petals.visible = sparkle.visible = true; counterG.visible = true; counterG.position.set(0, 0, 0); pot.visible = true; em.visible = true;
  hemi.color.set('#fff4ea'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); warm.intensity = 0;
  renderer.toneMappingExposure = 1.0; bloom.strength = 0.2; front.userData.sign.visible = true;
  pendants.forEach((g_, i) => g_.rotation.z = 0.04 * Math.sin(gt * 1.2 + i));
  const cafeLight = () => { setSky('#8cc4f4', '#e2f1fd'); warm.intensity = 1.8; warm.position.set(0, 3.5, 2.4); };
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true, fov = 30, shake = 0;
  switch (name) {
    case 'hook': {   // 1. 店里往外拍: 门外长队 → 镜头甩过来, 只有芒果
      env('cafe', true); cafeLight(); setSky('#f3b79a', '#ffe9cf'); hemi.intensity = 1.25; stacked.visible = true; push = false;
      const pan = ease(lt, 2.0, 2.65), a = Math.PI * pan;
      if (pan < 0.9) { placeQueue(gt, {}); golden.root.position.set(0.62, 0, 10.0); golden.root.rotation.y = Math.PI + 0.12; golden.root.scale.setScalar(0.8); golden.update(gt, { happy: lt > 1.2, arm: [{ x: -2.3 + 0.1 * Math.sin(gt * 9), z: 0.1 }, { x: -2.3 - 0.1 * Math.sin(gt * 9), z: 0.1 }], wag: 1.4 }); sun.position.set(6, 12, 2); sun.target.position.set(0, 0, 11); }
      if (pan > 0.1) { mpos(0, 0, 0.1); jug.visible = true;
        mango.update(gt, { keys: true, eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, tremble: 1.2, ears: 0.6, look: 0.6 * Math.sin(gt * 5), arm: [{ x: -1.1, z: -0.1, bend: -0.5 }, { x: -1.05, z: -0.05, bend: -0.3 }] }); }
      fov = lerp(50, 36, pan); const c = [0.15, lerp(3.0, 2.1, pan), 4.6], cz = 4.6 + (pan > 0.5 ? 1.8 : -0.5 * ease(lt, 0, 2.0)) * (pan > 0.5 ? (pan - 0.5) * 2 : 1);
      camPos = [c[0], c[1], cz]; camTgt = [c[0] - 5 * Math.sin(a), lerp(1.75, 1.6, pan), cz + 5 * Math.cos(a)];
      L((rt) => { if (rt < 2.1) { pop('已排队 20 人', 540, 690, 84, ORANGE, rt - 0.7); } });
      seen(0.3, 2.0, golden.headG, [0, 1.2, 0], (x, y, a_) => bubble('汪！开门！', x - 20, Math.max(y, 780), 40, a_));
      seen(2.7, 3.6, mango.headPivot, [0, 1.6, 0], (x, y, a_) => pop('……', x, y - 30, 80, INK, a_));
      break;
    }
    case 'text': {   // 2. 前一晚, 床上看手机 → 耳朵耷拉
      env('bedroom'); setSky('#1d1a46', '#4a3a78'); NIGHT(); warm.intensity = 5; warm.color.set('#ffc98a'); warm.position.set(-2.4, 2.8, 1.2); sunbeams.forEach(b => b.visible = false); winM.color.set('#4a4690'); alarm.visible = false; bloom.strength = 0.3; petals.visible = false;
      const sad = ease(lt, 5.2, 6.4), shock = between(lt, 3.3, 5.1);
      mpos(-1.45, 0.76, 0.05, 0.12); phoneM.visible = true;
      const poke = lt < 1.0 ? Math.sin(clamp(lt / 1.0) * Math.PI) : 0;
      mango.update(gt, { outfit: 'tee', sit: true, eyes: lt < 1.2 ? 'normal' : shock ? 'wide' : sad > 0.5 ? 'half' : 'normal', lookY: 0.6, look: 0.5, brow: shock ? 'up' : sad > 0.3 ? 'worry' : 'none', mouth: shock ? 'o' : sad > 0.3 ? 'wobble' : 'w', ears: sad, droop: sad, pitch: 0.12 + 0.12 * sad, yaw: 0.15, hop: 0, puff: shock && lt < 3.7 ? 0.5 : 0, tremble: shock ? 0.5 : 0, squash: 0.08 * sad,
        arm: [{ x: -1.35 - 0.1 * poke, z: -0.12, bend: -0.35 }, { x: -1.35, z: -0.12, bend: -0.35 }] });
      L((rt) => { ctx.save(); ctx.translate(806, 940); ctx.scale(0.84, 0.84); drawChat(rt, 0, 0); ctx.restore(); });
      camPos = [-0.35, 3.1, 11.6]; camTgt = [-0.42, 1.95, 0];
      break;
    }
    case 'shutter': {   // 3. 使劲推 → 门弹上去 → 整只吊在半空
      env('shop'); setSky('#2c3a78', '#8a7cc0'); hemi.color.set('#aab8f5'); hemi.groundColor.set('#6a5a90'); hemi.intensity = 1.25; sun.color.set('#c9d2ff'); sun.intensity = 1.1; sun.position.set(-3, 9, 7); petals.visible = false; bloom.strength = 0.45; warm.color.set('#ffc98a'); warm.position.set(0, 3.9, 2.2);
      const T = 2.55, fly = lt - T; let b;
      if (fly < 0) b = 1.05 + 0.22 * ease(lt, 0.4, 2.3) + 0.03 * Math.sin(lt * 38) * clamp(lt / 0.5);
      else b = lerp(1.27, OPEN_H, clamp(fly / 0.16)) + 0.22 * Math.exp(-fly * 5) * Math.sin(fly * 24);
      setShutter(b); shopGlow.intensity = fly > 0 ? 6 : 1.5; warm.intensity = fly > 0 ? 5 : 3.5;
      if (fly < 0) { mpos(0, 0, 0.95, Math.PI - 0.95); mango.root.position.y = 0;
        mango.update(gt, { eyes: lt > 0.9 ? 'closed' : 'half', brow: 'angry', mouth: 'flat', sweat: true, tremble: 1.6, lean: 0.14, yaw: -1.1, keys: true, arm: [{ x: -1.65, z: 0.05 }, { x: -1.65, z: 0.05 }] }); }
      else { const sw = 0.34 * Math.exp(-fly * 0.35) * Math.sin(fly * 4.6), R = 2.28; mpos(0, 0, 0.62, 0); mango.root.rotation.z = sw; mango.root.position.set(R * Math.sin(sw), b - R * Math.cos(sw), 0.62); const spin = 1 - ease(fly, 0, 0.35); mango.root.rotation.y = spin * (Math.PI - 0.95);
        const kick = lt > 3.7 ? 1 : 0.6; mango.update(gt, { eyes: fly < 1.4 ? 'wide' : 'half', brow: fly < 1.4 ? 'up' : 'flat', mouth: fly < 1.4 ? 'o' : 'flat', keys: true, sweat: true, walk: kick, armStretch: 1.05, bodyStretch: 0.06, tailUp: true, puff: fly < 0.9 ? 0.5 : 0, arm: [{ x: 0, z: 2.75 }, { x: 0, z: 2.75 }] }); mango.hips.position.y = 0; }
      seen(0.9, 2.5, mango.headPivot, [0, 1.6, 0], (x, y, a_) => pop('嘿——咻——', x + 6 * Math.sin(a_ * 40), y - 20, 58, '#ffffff', a_));
      L((rt) => { if (between(rt, T, T + 0.9)) pop('唰！！', 800, 760, 130, ORANGE, rt - T); });
      seen(4.85, 7, mango.headPivot, [0, 1.55, 0], (x, y, a_) => { ctx.save(); ctx.translate(0, -150); bubble('问题不大。', 540, 660, 54, a_, '#ffe14a'); ctx.restore(); });
      seen(5.7, 7, mango.legs[1], [0.7, -0.6, 0], (x, y, a_) => pill('谁来抱我下去', 770, y + 10, 36, LAV, '#fff', a_));
      if (fly > 0 && fly < 0.5) shake = 0.08 * (1 - fly / 0.5);
      camPos = [0.5, 2.6, 11.6]; camTgt = [0, 2.1, 0];
      break;
    }
    case 'steam': {   // 4. 大咖啡机嘶 → 炸毛 → 哈回去 → 更大的一口汽, 糊一脸奶泡
      env('cafe'); cafeLight(); hemi.intensity = 1.3; em.visible = false; pot.visible = false; bigEm.visible = true; bigEm.position.set(-0.55, 1.18, 0.75); bigEm.rotation.y = 0.22; bigEm.scale.setScalar(0.92);
      milkCrate.visible = true; milkCrate.position.set(0.72, 0, 2.3); mpos(0.72, 0.62, 2.3, -0.6); jug.visible = true;
      const s1 = between(lt, 2.2, 3.7), s2 = lt > 5.0, hiss = between(lt, 3.9, 5.0), foamy = lt > 5.35;
      drawEmFace(s2 ? 1 : s1 ? 0.75 : hiss ? 0.3 : 0.12 + 0.05 * Math.sin(lt * 5), lt); bigEm.position.y += (s1 || s2 ? 0.02 : 0) * Math.sin(lt * 60);
      const o_ = world(bigEm, 1.32, 0.52, 0.66), tgt = world(mango.headG, 0, 0.45, 0.3);
      const pw = s2 ? 1.5 : s1 ? 1 : 0; steams.forEach((s, i) => { const age = (lt * 1.5 + i / steams.length) % 1; const born = lt - age / 1.5; if (!(between(born, 2.2, 3.7) || born > 5.0) || pw === 0 && !between(born, 2.2, 3.7)) return; s.visible = true; const r = rng(i + 7), jx = (r() - 0.5), jy = (r() - 0.5); s.position.copy(o_).lerp(tgt, age * 0.95); s.position.x += jx * age * 1.1; s.position.y += jy * age * 0.9 + age * age * 0.5; s.position.z += 0.35 * age + 0.2; s.scale.setScalar((0.15 + age * 1.0) * (s2 ? 1.35 : 1)); s.material.opacity = 0.8 * (1 - age) * (foamy ? 0.3 : 1); });
      mango.update(gt, { eyes: lt < 2.2 ? 'half' : hiss ? 'normal' : foamy ? 'half' : 'wide', brow: lt < 2.2 ? 'none' : hiss ? 'angry' : foamy ? 'flat' : 'up', mouth: hiss ? 'hiss' : lt < 2.2 ? 'w' : foamy ? 'flat' : 'o', ears: lt > 2.2 && !foamy ? 1 : foamy ? 0.6 : 0, puff: foamy ? 0.25 : lt > 2.2 ? 1 : 0, foam: foamy, tremble: s1 || s2 && !foamy ? 1.6 : 0, lean: hiss ? 0.28 : s1 || s2 ? -0.16 : 0, yaw: -0.1, tailUp: lt > 2.2, tailAmp: 0.3, squash: s2 && !foamy ? 0.15 : 0,
        arm: [{ x: hiss ? -1.5 : -0.4, z: hiss ? 0.7 : 0.3 }, { x: hiss ? -1.5 : -1.1, z: hiss ? 0.7 : 0.05, bend: -0.2 }] });
      if (hiss) jug.visible = false;
      L((rt) => { if (between(rt, 2.2, 3.7)) pop('嘶————', 400, 1090, 90 + 4 * Math.sin(rt * 50), SKY, rt - 2.2); });
      seen(3.9, 5.0, mango.headPivot, [0, 1.6, 0], (x, y, a_) => pop('哈————！', Math.min(x, 800), y - 30, 84 + 4 * Math.sin(a_ * 50), PINK, a_));
      L((rt) => { if (between(rt, 5.0, 5.6)) pop('嘶！！！！', 420, 1080, 130, RED, rt - 5.0); });
      seen(7.15, 8, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('……拿铁，好了。', x - 60, y - 10, 42, a_));
      shake = s2 && !foamy ? 0.06 : s1 ? 0.02 : 0;
      camPos = [1.0, 2.9, 11.9]; camTgt = [0.13, 2.05, 1.2];
      break;
    }
    case 'order': {   // 5. 三个点单气泡依次砸头 → 巫师帽 → 定格
      env('cafe'); cafeLight(); mpos(0.05, 0, 0.25, 0); pot.visible = false;
      const hits = [1.15, 2.85, 4.45]; let sq = 0; hits.forEach(h => { const u = lt - h; if (u > 0 && u < 0.7) sq = Math.max(sq, Math.exp(-u * 5) * Math.cos(u * 16)); }); const n = hits.filter(h => lt > h).length, wiz = lt > 6.3;
      const hatIn = clamp((lt - 6.3) / 0.35);
      mango.update(gt, { eyes: wiz ? (lt > 7.2 ? 'half' : 'spiral') : n === 0 ? 'happy' : n >= 2 ? 'wide' : 'normal', brow: wiz ? 'flat' : n === 0 ? 'none' : n >= 2 ? 'up' : 'worry', mouth: wiz ? 'flat' : n === 0 ? 'w' : n === 3 ? 'wobble' : 'o', squash: Math.max(-0.3, sq * 0.9), sweat: n >= 2 && !wiz, hat: wiz, ears: wiz ? 1 : n * 0.2, sparkle: wiz, arm: wiz ? [{ x: -0.3, z: 0.2 }, { x: -2.1 + 0.25 * Math.sin(lt * 7), z: 0.55 }] : undefined });
      mango.hat.position.y = 1.0 + 2.4 * (1 - bounce(hatIn));
      const who = [[0, -1.15, 2.35], [1, 1.2, 2.55], [5, -0.35, 3.3]]; who.forEach(([ci, x, z], i) => { const c = customers[ci]; const a = ease(lt, 0.0 + i * 1.55, 0.7 + i * 1.55); c.root.position.set(x, 0, z + (1 - a) * 3); c.root.rotation.y = Math.PI + (i === 1 ? 0.45 : i === 0 ? -0.45 : 0); c.root.scale.setScalar(i === 2 ? 0.72 : 0.92); if (a > 0) c.update(gt + i, { talk: between(lt, hits[i] - 0.3, hits[i] + 1.0), hop: a < 1 ? 1 : 0 }); });
      const words = [['magic', '#ffe14a', '魔法咖啡'], ['piccolo', '#ffb3cf', '迷你拿铁'], ['long black', '#a9e4ff', '澳式黑咖啡']];
      L((rt) => { if (rt > 6.3) { const u = (rt - 6.3) / 0.6; if (u < 1) for (let i = 0; i < 16; i++) { const a = i * 0.393; txt('★', 540 + Math.cos(a) * u * 420, 720 + Math.sin(a) * u * 260, 60 * (1 - u) + 6, ['#ffe14a', '#ffb3cf', '#a9e4ff'][i % 3]); } return; }
        const [hx, hy] = proj(mango.headG, [0, 1.12, 0.3]); let top = hy - 6;
        words.forEach(([w, col, zh], i) => { const u = rt - (hits[i] - 0.35); if (u < 0) return; const f = clamp(u / 0.35), h = 78, wob = 8 * Math.sin(rt * 6 + i) * Math.exp(-(u - 0.35) * 1.2); const y = lerp(300, top - h / 2, f * f); ctx.font = `50px ${FONT}`; const w1 = ctx.measureText(w).width, w2 = 36 * zh.length, ww = w1 + w2 + 18 + 70; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(hx - ww / 2 + wob, y - h / 2, ww, h, 40); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); txt(w, hx + wob - ww / 2 + 35, y + 2, 50, INK, null, 0, 'left'); txt(zh, hx + wob - ww / 2 + 35 + w1 + 18, y + 4, 36, INK, null, 0, 'left'); if (f >= 1 && u < 0.9) pop('咚！', hx + ww / 2 + 70, y + 20, 64, ORANGE, u - 0.35); top -= f >= 1 ? h + 6 : 0; }); });
      seen(7.1, 7.9, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('Wingardium… 拿铁？\n（咒语：羽加迪姆……）', x, 700, 44, a_, '#e4d8ff'));
      camPos = [-0.1, 3.2, 11.0]; camTgt = [0, 2.35, 0.6];
      break;
    }
    case 'golden': {   // 6. 金毛趴柜台, 尾巴扫飞菜单 → 一口舔光 → 舔芒果一脸
      env('cafe'); cafeLight(); counterG.position.set(3.02, 0, -0.1); em.visible = false; pot.visible = false;
      const lk = ease(lt, 4.4, 4.7) * (1 - ease(lt, 5.0, 5.2)), kiss = ease(lt, 5.45, 5.75), done = lt > 4.8;
      golden.root.position.set(lerp(-1.02, -0.68, kiss), 0.32 * kiss, 1.0); golden.root.rotation.y = lerp(1.02, 1.25, kiss);
      golden.update(gt, { onCounter: true, wag: 1.8, happy: done, yaw: lt < 2.6 ? -0.35 + 0.1 * Math.sin(lt * 3) : 0.12, lick: Math.max(lk, kiss * (0.55 + 0.45 * Math.sin(lt * 13))), pitch: lk * 0.35 - 0.12 * kiss, lean: 0.08 + 0.12 * lk + 0.12 * kiss });
      mpos(0.88, 0, 0.0, -0.5);
      const give = ease(lt, 3.0, 4.0);
      mango.update(gt, { eyes: kiss > 0.3 ? 'closed' : 'half', brow: 'flat', mouth: kiss > 0.3 ? 'wobble' : 'flat', twitch: done, tilt: 0.34 * kiss + 0.05 * Math.sin(lt * 26) * kiss, yaw: -0.1, squash: 0.15 * kiss, ears: 0.5 * done + 0.4 * kiss, sweat: kiss > 0.5, droop: kiss, arm: [{ x: -0.3 - 0.95 * give * (1 - ease(lt, 5, 5.4)), z: 0.15 }, { x: -0.3, z: 0.15 }] });
      pup.visible = lt > 2.4; pup.position.set(lerp(0.55, 0.22, give), 1.2, lerp(0.7, 0.92, give)); pup.rotation.y = -0.4; pup.scale.setScalar(1.15); pupFoam.scale.setScalar(Math.max(0.01, 1 - lk * 1.0)); if (done) pupFoam.scale.setScalar(0.01);
      menus.forEach((m, i) => { m.visible = true; const t0 = 0.3 + i * 0.42, u = lt - t0; if (u < 0) { m.position.set(-1.55, 0.7 + i * 0.03, 0.2); m.rotation.set(-1.4, 0, i); m.visible = i < 6; return; } const f = clamp(u / 1.3), r = rng(i + 3), dx = (r() - 0.15) * 1.9, dz = r() * 2.0 + 0.4; m.position.set(-1.5 + dx * f, 0.7 + 3.4 * f * (1 - f) * 2.2 - 0.67 * f, 0.2 + dz * f); m.rotation.set(-1.57 * f + (1 - f) * u * 7, (1 - f) * u * 5, i * 1.3); });
      seen(0.4, 2.4, golden.headG, [0, 1.25, 0], (x, y, a_) => bubble('汪！一杯 puppuccino！\n（狗狗奶泡）', x + 80, y - 10, 42, a_, '#ffe14a'));
      L((rt) => { if (between(rt, 0.9, 2.9)) pill('菜单 −' + Math.min(9, Math.floor((rt - 0.6) / 0.36)), 210, 1120, 40, LAV, '#fff', rt - 0.9); });
      seen(3.1, 4.4, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('……您的奶。', x, y - 10, 42, a_));
      L((rt) => { if (between(rt, 4.5, 5.4)) pop('吸溜！', 400, 760, 100, ORANGE, rt - 4.5); });
      seen(5.5, 6.1, mango.headPivot, [0, 1.5, 0], (x, y, a_) => pop('！！！', x, y - 10, 90, PINK, a_));
      seen(7.6, 8, golden.headG, [0, 1.2, 0], (x, y, a_) => bubble('再来一杯！', x + 40, y - 10, 48, a_, '#ffe14a'));
      camPos = [0.0, 2.8, 12.2]; camTgt = [-0.05, 1.75, 0.5];
      break;
    }
    case 'brunch': {   // 7. 单子一长串, 芒果跑出残影 → 四爪叠盘子 → 吐司糊脸
      env('cafe'); cafeLight(); pot.visible = false; em.visible = true; toaster.visible = true; toaster.position.set(-1.25, 1.18, 1.05); tRail.visible = true; tRail.position.set(0, 3.95, 0.6);
      const nT = Math.min(14, 2 + Math.floor(lt * 2.7)); tickets.forEach((t, i) => { if (i >= nT) return; t.visible = true; const col = i % 7, row = Math.floor(i / 7); t.position.set(-1.35 + col * 0.45, 3.93 - row * 0.32, 0.62 + row * 0.06); t.rotation.set(0.1 * Math.sin(gt * 8 + i), 0, 0.12 * Math.sin(gt * 7 + i * 2)); });
      const D = 4.4;
      if (lt < D) { const st = [-0.9, 0.62, -0.1, 0.66, -0.95, 0.3, -0.85, 0.62, 0], seg = 0.52, X = tt => { const q = clamp(tt / seg, 0, 7.99), i = Math.floor(q); return lerp(st[i], st[i + 1], ease(q - i, 0.0, 0.62)); };
        const x = X(lt), v = (X(lt + 0.02) - X(lt - 0.02)) / 0.04, dir = Math.sign(v), sp = clamp(Math.abs(v) / 4);
        const po = { walk: 1.4, eyes: 'wide', brow: 'worry', mouth: 'o', sweat: true, lean: 0.1, ears: 0.6 * sp, arm: [{ x: -1.2 - 0.5 * Math.sin(lt * 21), z: 0.2 }, { x: -1.2 + 0.5 * Math.sin(lt * 21), z: 0.2 }] };
        mpos(x, 0, 0.1, dir * 0.9 * sp); mango.root.rotation.z = -0.2 * dir * sp; mango.update(gt, po);
        ghosts.forEach((g, i) => { const dt = 0.055 * (i + 1); g.root.visible = false; if (sp < 0.12) return; g.root.position.set(X(lt - dt * 1.5), 0, -0.1 - i * 0.12); g.root.rotation.set(0, dir * 0.9, -0.2 * dir); g.update(gt - dt, po); });
        streaks.forEach((s, i) => { s.visible = sp > 0.15; s.position.set(x - dir * (1.0 + 0.3 * Math.sin(i * 3)), 1.3 + i * 0.16, -0.3); s.scale.x = sp * 1.4; s.material.opacity = 0.65 * sp; });
        plates[0].visible = lt > 1.0; plates[0].position.set(-0.45, 1.24, 1.15); plates[1].visible = lt > 2.0; plates[1].position.set(0.35, 1.24, 1.2); shake = 0.015;
        seen(0.3, 4.3, toaster, [0, 0.9, 0], (x_, y_, a_) => { if ((a_ % 1.3) < 0.7) pop('叮！', x_, y_ - 20, 50, ORANGE, a_ % 1.3); });
      } else {   // 金鸡独立: 每只爪子都占着
        const u = lt - D; const wob = Math.sin(u * 5.2) * 0.08; mpos(0, 0, 2.15, 0); mango.root.rotation.z = wob;
        const face = lt >= 6.0; mango.update(gt, { eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, tremble: 0.6, toast: face, look: Math.sin(u * 4), arm: [{ x: 0, z: 1.75 }, { x: 0, z: 1.75 }], armStretch: 0.25 }); mango.legs[1].rotation.set(-1.35, 0, 0);
        const hold = (o, par, x, y, z) => { const p = world(par, x, y, z); o.visible = true; o.position.copy(p); o.rotation.set(0.05 * Math.sin(u * 7), u * 0.4, wob * 1.5); };
        hold(plates[0], mango.paws[0], -0.05, 0.02, 0.0); plates[0].position.y += 0.18; hold(plates[1], mango.paws[1], 0.05, 0.02, 0); plates[1].position.y += 0.18; hold(plates[2], mango.legs[1], 0, -0.52, 0.12); plates[2].position.y += 0.08; plates[2].position.z += 0.1; hold(cup.root, mango.headG, 0.12, 1.32, 0.0); cup.update(1, 0);
        const f = clamp((lt - 5.35) / 0.65); if (lt > 5.35 && !face) { const a = world(toaster, 0, 0.6, 0), b = world(mango.headG, 0, 0.52, 0.6); toasts[0].visible = true; toasts[0].position.copy(a).lerp(b, f); toasts[0].position.y += Math.sin(Math.PI * f) * 1.25; toasts[0].rotation.set(f * 12, f * 6, 0); toasts[0].scale.setScalar(1 + 0.8 * f); }
        seen(4.6, 5.4, mango.headPivot, [0, 1.6, 0], (x_, y_, a_) => pill('爪子 1、2、3、4……', 540, 1195, 44, LAV, '#fff', a_));
        L((rt) => { if (between(rt, 5.35, 6.1)) pop('叮！', 260, 860, 90, ORANGE, rt - 5.35); if (rt > 6.0 && rt < 6.3) pop('啪！', 760, 760, 130, RED, rt - 6.0); });
        seen(7.7, 8, mango.headPivot, [0, 1.6, 0], (x_, y_, a_) => bubble('唔唔唔。', x_, y_ - 60, 44, a_));
      }
      camPos = [0.2, 2.9, 12.4]; camTgt = [0, 1.85, 0.8];
      break;
    }
    case 'bill': {   // 8. 小票越拉越长, 芒果越缩越小 → 指菜单 → 内心独白 → 小鱼干
      env('cafe'); cafeLight(); counterG.position.set(3.02, 0, -0.1); em.visible = false; pot.visible = false; till.visible = true; till.position.set(0.3, 1.18, 0.55); till.rotation.y = -0.2; till.scale.setScalar(0.72); tip.visible = true; tip.position.set(0.12, 1.18, 1.12); tip.scale.setScalar(1.2);
      const fox = customers[0], soft = lt > 7.6, pay = ease(lt, 8.1, 8.6);
      fox.root.position.set(-0.92, 0, 1.25); fox.root.rotation.y = 0.75; fox.root.scale.setScalar(1.12);
      fox.update(gt, { expr: soft ? 'happy' : 'frown', talk: between(lt, 0.8, 2.6), yaw: lt < 3.4 ? 0.25 : between(lt, 3.6, 5.0) ? 0.1 : 0.35, pitch: between(lt, 3.6, 5) ? -0.25 : 0.05, arm: [{ x: -1.5, z: -0.1 }, { x: soft ? -1.5 * Math.sin(Math.PI * clamp((lt - 8.0) / 1.2)) : between(lt, 0.8, 2.6) ? -1.3 + 0.2 * Math.sin(lt * 14) : -0.1, z: 0.1 }] });
      { const h = world(fox.arms[0], 0, -0.52, 0.12), len = lerp(0.45, 2.1, ease(lt, 0.6, 2.8)); receipt.visible = true; receipt.scale.y = len; h.y = Math.max(h.y, 1.0); receipt.position.set(h.x, h.y + 0.12 - Math.min(len, h.y) / 2, h.z + 0.08); receipt.scale.y = Math.min(len, h.y + 0.1); receipt.rotation.set(0, 0.45, 0.04 * Math.sin(lt * 5)); }
      const shr = ease(lt, 0.9, 3.0) * (1 - ease(lt, 3.3, 3.7)), k = 1 - 0.42 * shr; mpos(0.92, 0.5 * shr, 0.0, -0.35); mango.root.scale.setScalar(k);
      const point = between(lt, 3.4, 5.4), hero = between(lt, 5.4, 7.8);
      mango.update(gt, { eyes: hero ? 'half' : soft ? 'normal' : lt < 3.4 ? 'wide' : 'normal', teary: hero || soft, sparkle: soft, brow: hero ? 'flat' : lt < 3.4 || point ? 'worry' : 'none', mouth: hero ? 'flat' : soft ? 'w' : 'wobble', sweat: lt < 5, ears: soft ? 0 : 0.3 + 0.7 * shr, look: hero ? 0 : -0.8, yaw: hero ? 0.35 : 0, droop: hero ? 0.6 : 0, arm: point ? [{ x: -0.1, z: 2.35 + 0.06 * Math.sin(lt * 12) }, { x: -0.2, z: 0.15 }] : undefined });
      if (hero) { sun.intensity = 1.2; hemi.intensity = 1.0; warm.position.set(0.9, 4.6, 1.6); warm.intensity = 9; }
      if (soft) { fish.visible = lt > 8.0; const a = world(fox.arms[1], 0, -0.6, 0.1), b = new THREE.Vector3(0.12, 1.42, 1.12); fish.position.copy(a).lerp(b, pay); fish.position.y += Math.sin(Math.PI * pay) * 0.5; fish.rotation.z = lerp(0, -1.4, pay); fish.scale.setScalar(1.3); }
      seen(0.9, 3.2, fox.headG, [0, 1.25, 0], (x, y, a_) => bubble('这笔是什么？', x + 100, y - 30, 46, a_));
      L((rt) => { if (between(rt, 3.5, 5.7)) menuInset(rt - 3.5, 500, 600); });
      seen(4.0, 5.2, fox.headG, [0, 1.2, 0], (x, y, a_) => pop('……', x, y, 70, INK, a_));
      seen(5.8, 7.9, mango.headPivot, [0, 1.6, 0], (x, y, a_) => thought('因为周日，\n也有一只猫在上班。', x - 170, y - 150, 46, a_));
      L((rt) => { if (rt > 8.6) pill('小费：小鱼干 ×1', 540, 1130, 46, MINT, '#fff', rt - 8.6); });
      hearts.forEach((h, i) => { if (i > 5 || lt < 8.6) return; h.visible = true; const u = (lt * 0.6 + i / 6) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 0.8, 2.0 + u * 1.6, 1.3); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.7, 11.4]; camTgt = [0.02, 1.85, 0.4];
      break;
    }
    case 'oat': {   // 9. 倒不出一滴 → 切到队伍 → 整齐倒吸气
      cafeLight(); pot.visible = false;
      if (lt < 3.35) { env('cafe'); mpos(0, 0, 0.35, 0); const sh = between(lt, 0.5, 2.0); oat.visible = true; const y = 2.25; oat.position.set(-0.98, y + (sh ? 0.12 * Math.abs(Math.sin(lt * 13)) : 0), 0.9); oat.rotation.set(0.15, 0, Math.PI + 0.15 * Math.sin(lt * 26) * (sh ? 1 : 0)); cup.root.visible = true; cup.update(1, 0); cup.root.position.set(-0.98, 1.18, 0.95);
        mango.update(gt, { eyes: lt < 1.0 ? 'normal' : lt < 2.2 ? 'wide' : 'half', look: lt < 2.2 ? -1 : 0, yaw: lt < 2.2 ? -0.35 : 0, brow: lt > 1 ? 'worry' : 'none', mouth: between(lt, 2.7, 3.35) ? 'o' : 'wobble', sweat: lt > 1, tremble: lt > 2.2 ? 0.8 : 0, ears: lt > 2 ? 0.7 : 0, arm: [{ x: -1.5, z: 0.75, bend: -0.35 }, { x: -0.3, z: 0.2 }], armStretch: 0 });
        seen(1.1, 2.4, oat, [0, 0.4, 0], (x, yy, a_) => pop('0 滴', x + 20, 1080, 70, SKY, a_));
        seen(2.6, 3.35, mango.headPivot, [0, 1.6, 0], (x, yy, a_) => bubble('燕麦奶……没了。', x, yy - 20, 46, a_, '#ffe14a'));
        camPos = [-0.1, 2.7, 9.8]; camTgt = [-0.15, 1.9, 0.5]; }
      else { env('cafe', true); em.visible = false; front.userData.sign.visible = false; const gs = lt > 4.1, suck = ease(lt, 4.1, 4.5);
        mpos(0.95, 0, -0.35, -0.12); mango.update(gt, { eyes: 'wide', ears: 1, puff: gs ? 0.8 : 0, tremble: 1.5, tailUp: gs, lean: 0.22 * suck, arm: [{ x: -0.4 - 1.2 * suck, z: 0.4 }, { x: -0.4 - 1.2 * suck, z: 0.4 }] });
        const spots = [[-0.62, 2.5], [0.72, 2.7], [-1.25, 3.7], [0.3, 4.1], [1.45, 3.9], [-0.6, 4.9], [1.05, 5.3], [-1.6, 5.6], [0.15, 6.2], [-0.9, 6.9], [1.0, 7.1]];
        spots.forEach(([x, z], i) => { const c = customers[[1, 2, 6, 4, 9, 5, 3, 8, 7, 0, 10][i]]; c.root.position.set(x, 0.14 * Math.floor(i / 2), z); c.root.rotation.y = Math.PI; c.root.scale.setScalar(1); c.update(gt + (gs ? 0 : i), { expr: gs ? 'gasp' : 'idle', yaw: gs ? -0.1 : undefined, pitch: gs ? -0.22 * suck : 0, arm: gs ? [{ x: -2.3, z: -0.25 }, { x: -2.3, z: -0.25 }] : undefined }); });
        golden.root.position.set(-1.75, 0.1, 4.6); golden.root.rotation.y = Math.PI - 0.25; golden.update(gt, { gasp: gs, wag: gs ? 0 : 1 }); sun.position.set(-4, 9, -4); sun.target.position.set(0, 0, 4); petals.visible = false;
        if (gs) streaks.forEach((s, i) => { s.visible = true; });
        streaks.forEach((s, i) => { if (!gs) return; const u = (lt * 2.2 + i / 9) % 1; s.position.set((i % 5 - 2) * 0.5, 1.5 + (i % 4) * 0.5, lerp(1.2, 4, u)); s.scale.x = 0.4; s.material.opacity = 0.5 * Math.sin(Math.PI * u); });
        menus.forEach((m, i) => { if (!gs || i > 6) return; m.visible = true; const u = clamp((lt - 4.1) / 0.9 - i * 0.05); m.position.set(-0.8 + i * 0.3, 1.5 + u * (0.8 + (i % 3) * 0.4), 0.9 + u * 2.2); m.rotation.set(u * 7 + i, u * 5, i); m.scale.setScalar(0.7); });
        L((rt) => { if (between(rt, 4.15, 5.6)) pop('嘶————！！', 540, 700, 120 + 5 * Math.sin(rt * 60), SKY, rt - 4.15); });
        shake = gs ? 0.03 : 0; push = false; fov = 46; const z0 = lerp(-1.95, -1.75, ease(lt, 4.1, 5.5)); camPos = [-0.35, 2.75, z0]; camTgt = [-0.12, 1.78, 4.0]; }
      menus.forEach(m => { if (!m.visible) m.scale.setScalar(1); });
      break;
    }
    case 'bunny': {   // 10. 不着急 → 走后留下纸巾
      env('cafe'); cafeLight(); hemi.color.set('#fff0dc'); warm.intensity = 3.2; menus.forEach(m => m.scale.setScalar(1));
      if (lt < 5.0) { counterG.position.set(3.02, 0, -0.1); em.visible = false; pot.visible = false; const inn = ease(lt, 0, 0.9);
        bunny.root.position.set(lerp(-2.6, -0.85, inn), inn < 1 ? 0.18 * Math.abs(Math.sin(lt * 9)) : 0, 1.15); bunny.root.rotation.y = 0.75; bunny.root.scale.setScalar(1.12); bunny.update(gt, { phone: false, wave: between(lt, 2.4, 4.3), wow: false, yaw: 0.2 }); bunny.root.scale.x = bunny.root.scale.z = 1.12; bunny.root.scale.y *= 1.12;
        const rel = ease(lt, 2.8, 3.6); mpos(0.92, 0, 0, -0.35); mango.update(gt, { eyes: rel > 0.5 ? 'normal' : lt < 1 ? 'half' : 'wide', teary: rel > 0.5, sparkle: rel > 0.5, brow: rel > 0.5 ? 'none' : 'worry', mouth: rel > 0.5 ? 'w' : 'wobble', ears: 0.7 * (1 - rel), look: -0.6, squash: 0.12 * Math.sin(Math.PI * rel), tremble: rel > 0.2 ? 0 : 0.6, sweat: lt < 2.8 });
        seen(1.0, 2.3, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('没…没有燕麦奶……', x - 60, y - 20, 42, a_, '#cfeaff'));
        seen(2.4, 5.0, bunny.headG, [0, 1.6, 0], (x, y, a_) => bubble(a_ < 1.3 ? '什么奶都行~' : '不着急！', x + 150, y - 40, 46, a_ < 1.3 ? a_ : a_ - 1.3, '#ffe14a'));
        camPos = [0, 2.6, 11.2]; camTgt = [0.02, 1.75, 0.4]; }
      else { const u = lt - 5.0; counterG.visible = true; tableB.visible = true; tableB.position.set(0.95, 0, 2.6); cup.root.visible = true; cup.update(1, 0); cup.root.position.set(1.05, 1.05, 2.55); mpos(-0.5, 0, 2.3, 0.3); em.visible = true; pot.visible = false;
        mango.update(gt, { eyes: u < 0.8 ? 'normal' : 'normal', teary: true, sparkle: true, mouth: 'smile', pitch: 0.12, yaw: 0.05, look: 0.4, lookY: 0.5, tailUp: true, arm: [{ x: -1.35, z: -0.3, bend: -0.3 }, { x: -1.35, z: -0.3, bend: -0.3 }] });
        napkin.visible = true; const p = world(mango.torsoG, 0, 0.42, 0.95); napkin.position.copy(p); napkin.scale.setScalar(0.6); napkin.rotation.set(-0.25, 0.3, 0.04 * Math.sin(lt * 3)); bendNap(0.3, lt);
        hearts.forEach((h, i) => { h.visible = u > 1.2; const v = (lt * 0.4 + i / 12) % 1; h.position.set(-0.5 + Math.sin(i * 2.1) * 1.1, 1.6 + v * 2.6, 2.0 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * v) + 0.01); });
        L((rt) => napCard(rt - 5.7, 775, 870, 460));
        camPos = [0.1, 2.5, 10.4]; camTgt = [0.12, 1.75, 1.8]; }
      break;
    }
    case 'call': {   // 11. 瘫在杯子堆里接视频 → "问题不大！" 杯塔塌了 → 下周日也是你
      env('cafe'); setSky('#f7c79a', '#ffe9cf'); hemi.color.set('#ffe3c4'); hemi.intensity = 1.35; sun.color.set('#ffcf98'); sun.position.set(6, 6, 6); warm.intensity = 2; warm.position.set(0, 3.5, 2.4); pot.visible = false; petals.visible = false;
      const T = 3.9, grin = between(lt, 3.0, 6.3), dead = lt > 6.6;
      mpos(-0.72, -0.08, 2.5, 0.12); phoneM.visible = true;
      mango.update(gt, { sit: true, eyes: grin ? 'happy' : dead ? 'wide' : 'half', mouth: grin ? 'grin' : dead ? 'wobble' : 'flat', brow: dead ? 'up' : grin ? 'none' : 'flat', sparkle: grin, ears: dead ? 0.9 : 0.2, droop: dead ? 1 : 0.3, look: 0.6, yaw: 0.22, twitch: grin, tilt: dead ? 0 : 0.08, foam: false, puff: 0, sweat: grin && lt > T, arm: [{ x: -0.3, z: 0.3 }, { x: -0.3, z: 0.3 }] });
      phoneM.visible = false;
      messCups.forEach((c, i) => { c.visible = true; const [a, b, d, e] = c.userData.r; if (i < 20) { c.position.set(-2.0 + a * 4.2, 0.13, 2.9 + b * 1.6); if (Math.abs(c.position.x + 0.6) < 0.75 && c.position.z < 3.9) c.position.x += c.position.x < -0.6 ? -0.8 : 0.8; c.rotation.set(d > 0.5 ? 1.45 : 0, e * 6, 0); if (d > 0.5) c.position.y = 0.15; }
        else { const j = i - 20, col = j % 2, lv = Math.floor(j / 2), x0 = -0.02 + col * 0.35, y0 = 0.13 + lv * 0.235, u = lt - T - lv * 0.012; let x = x0 + 0.05 * Math.sin(lt * 4 + lv * 0.25) * lv / 6, y = y0, r_ = 0; if (u > 0) { const f = Math.min(u, Math.sqrt((y0) / 3.4)); x = x0 + (a - 0.35) * 1.9 * clamp(u / 0.8); y = Math.max(0.14, y0 - 3.4 * u * u); r_ = clamp(u / 0.7) * 1.5; } c.position.set(x, y, 1.95 + (b - 0.5) * 0.9 * clamp(u / 0.6)); c.rotation.set(r_, r_ * e * 5, 0); } });
      L((rt) => drawSteve(lt, rt, 838, 920, ease(lt, 5.4, 5.8), between(lt, 1.2, 2.8) || between(lt, 5.2, 7.0) || lt > 7.2));
      L((rt) => { if (between(rt, 1.2, 2.9)) bubble("How'd you go, mate?\n今天怎么样，哥们？", 740, 650, 40, rt - 1.2); if (between(rt, 5.3, 7.0)) bubble(rt < 6.1 ? 'Great!!\n太好了！！' : '那下周日也是你！', 740, 650, rt < 6.1 ? 56 : 46, rt < 6.1 ? rt - 5.3 : rt - 6.1, '#ffffff'); if (rt > 8.7) bubble("You'll be right, mate!\n放心，没问题的！", 740, 650, 42, rt - 8.7, '#ffe14a'); });
      seen(3.1, 5.2, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('问题不大！', x + 10, y - 30, 50, a_, '#ffe14a'));
      L((rt) => { if (between(rt, T + 0.15, T + 1.3)) pop('哗啦——！！', 420, 1195, 84, ORANGE, rt - T - 0.15); });
      shake = between(lt, T + 0.1, T + 0.7) ? 0.05 : 0;
      camPos = [0.2, 2.7, 12.9]; camTgt = [0.08, 1.45, 2.0];
      break;
    }
    case 'end': {    // 12. 俯拍: 仰面躺平, 纸巾飘下来盖住脸 → 渐暗 → 片尾卡
      env('cafe'); setSky('#f7c79a', '#ffe9cf'); hemi.color.set('#ffdcb8'); hemi.intensity = 1.15; sun.color.set('#ffb87a'); sun.intensity = 2.4; sun.position.set(6, 6, 7); sun.target.position.set(0, 0, 4); petals.visible = false; counterG.visible = false; pot.visible = false;
      const f = clamp((lt - 0.2) / 2.0), land = f >= 1; mpos(0, 0.36, 5.15, 0); mango.root.rotation.x = -Math.PI / 2;
      mango.update(gt, { eyes: land ? 'closed' : lt > 0.9 ? 'normal' : 'half', lookY: -0.4, brow: 'flat', mouth: 'flat', droop: 0, arm: [{ x: 0, z: 1.25 }, { x: 0, z: 1.25 }], tailAmp: between(lt, 2.6, 3.1) ? 0.9 : 0.05, tailHz: between(lt, 2.6, 3.1) ? 6 : 1, hop: 0 }); mango.legs.forEach((l, i) => l.rotation.z = (i ? 1 : -1) * 0.25);
      napkin.visible = true; const hp = world(mango.headG, 0, 0.45, 0.52); napkin.position.set(hp.x + 0.75 * Math.sin(f * 9) * (1 - f), lerp(5.2, hp.y + 0.05, f), hp.z + 0.4 * Math.cos(f * 7) * (1 - f)); napkin.rotation.set(-Math.PI / 2 + 0.4 * Math.sin(f * 11) * (1 - f), 0.4 * Math.cos(f * 9) * (1 - f), 0.12); napkin.scale.setScalar(1.12); bendNap(land ? 0.12 + 0.1 * Math.sin(lt * 2.4) : 1, lt * (land ? 0 : 1));
      messCups.forEach((c, i) => { const [a, b, d, e] = c.userData.r; const x = (a - 0.5) * 4.2, z = 2.0 + b * 5.0; if (Math.abs(x) < 1.0 && z > 2.3 && z < 6.1 || i > 38) return; c.visible = true; c.position.set(x, 0.14, z); c.rotation.set(d > 0.4 ? 1.45 : 0, e * 6, 0); });
      seen(2.9, 4.0, mango.headPivot, [0, 0.4, 0.6], (x, y, a_) => pop('呼……', x + 250, y - 60, 56, LAV, a_));
      camPos = [0, 8.2, 5.6]; camTgt = [0, 0, 4.55]; fov = 34;
      break;
    }
  }
  return { camPos, camTgt, push, fov, shake };
}

function render3D(camTgt, gtA) {
  hemi.intensity *= 0.88; sun.intensity *= 0.9; warm.intensity *= 0.7; bloom.strength = bloom.strength > 0.25 ? 0.12 : 0.02;
  camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gtA; petals.material.uniforms.uTime.value = gtA;
  sparkle.position.set(camTgt[0], 0, camTgt[2]); petals.position.copy(sparkle.position); composer.render();
}
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, rt = gt - STARTS[i];
  // 定格: 画面时间停住, 之后从停住的地方直接跳到当前时间 (动作时间点都按真实时间写)
  let lt = rt, fz = 0; const frozen = sc.freeze && rt >= sc.freeze[0] && rt < sc.freeze[0] + sc.freeze[1];
  if (frozen) { lt = sc.freeze[0] - 1e-3; fz = rt - sc.freeze[0]; }
  const gtA = STARTS[i] + lt; labels = [];
  winM.color.set('#ffffff'); sunbeams.forEach(b => b.visible = true);
  const { camPos, camTgt, push, fov, shake } = setup(name, lt, dur, gtA, rt);
  let k = push ? 1 - 0.07 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) : 1;
  if (frozen) k *= 1 - (name === 'text' ? 0.04 : 0.09) * back(fz / 0.3);
  const sh = frozen ? 0 : shake;
  const T = new THREE.Vector3(...camTgt), pos = new THREE.Vector3(...camPos).sub(T).multiplyScalar(k).add(T);
  const hand = frozen ? 0 : push ? 1 : 0.2;
  pos.x += hand * 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(T);
  render3D(camTgt, gtA);
  if (frozen) ctx.filter = 'saturate(0.55) contrast(1.06)';
  ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  if (frozen) { const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (name !== 'end') { drawDanmaku(gt); drawHUD(sc, rt); drawScreenText(sc, rt); }
  labels.forEach(f => f(rt));
  if (frozen) stamp(sc.freeze[2], 540, sc.freeze[4], fz - 0.15, sc.freeze[3], 68, -0.07);
  if (name === 'end') {
    const d = clamp((rt - 3.7) / 0.9); ctx.fillStyle = `rgba(20,14,36,${0.96 * d})`; ctx.fillRect(0, 0, W, H);
    if (rt > 4.4) {
      const a = back((rt - 4.4) / 0.5); ctx.save(); ctx.translate(540, 660); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -170, 860, 340, 36); ctx.fill();
      txt('墨尔本打工猫  第2集', 0, -92, 66, INK); txt('下集：周六看房', 0, 10, 58, ORANGE); txt('门外的猫比周日的客人还多', 0, 96, 44, '#8a5a7a'); ctx.restore();
    }
    if (rt > 6.2) {   // 黑暗里亮起的不是猫眼, 是金毛
      const o = clamp((rt - 6.2) / 0.12), jy = 8 * Math.sin(rt * 16);
      for (const ex of [430, 650]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, 1010 + jy, 60, 66 * o, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.ellipse(ex, 1014 + jy, 38, 44 * o, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 12, 996 + jy, 14 * o, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#4a3428'; ctx.beginPath(); ctx.roundRect(490, 1092 + jy, 100, 60 * o, 28); ctx.fill(); ctx.fillStyle = '#f27d92'; ctx.beginPath(); ctx.roundRect(508, 1166 + jy, 64, (90 + 16 * Math.sin(rt * 16)) * o, 30); ctx.fill();
      bubble('再来一杯！', 780, 880, 56, rt - 6.5, '#ffe14a');
    }
  }
  drawCaption(sc, rt);
  if (rt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - rt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.5) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.5) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
// 封面: 玻璃门里芒果抱着奶缸僵住, 门外长队, 最前面是金毛
window.renderCover = () => {
  labels = []; setup('hook', 1.6, 5, 1.6, 1.6); const t = 1.6;
  customers.forEach((c, i) => { c.root.position.set(0.2 + 1.5 * Math.sin(i * 0.75 - 1.5), 0, 10.6 + i * 0.95); }); golden.root.position.set(1.05, 0, 9.9); golden.root.rotation.y = Math.PI + 0.1; golden.root.scale.setScalar(0.95); jug.visible = true; stacked.visible = false;
  mango.update(t, { keys: true, eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, ears: 0.5, arm: [{ x: -1.1, z: -0.1, bend: -0.5 }, { x: -1.05, z: -0.05, bend: -0.3 }] }); mango.root.rotation.y = 0.12; mango.root.position.set(-0.36, 0, 5.8); front.userData.handle.visible = false;
  // 芒果面向镜头 (朝 -z), 门在他身后
  mango.root.rotation.y = Math.PI + 0.1; front.userData.sign.visible = false;
  hemi.intensity = 1.6; warm.position.set(0, 3, 3.5); warm.intensity = 6; sun.position.set(-3, 9, 1); sun.target.position.set(0, 0, 8);
  camera.fov = 44; camera.updateProjectionMatrix(); camera.position.set(0.1, 3.3, 0.2); camera.lookAt(0.05, 2.0, 7); render3D([0, 1, 7], t); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  txt('周日早班', 540, 400, 190, '#ffe14a', '#5a2a48', 34); txt('全店只有我一只猫', 540, 570, 108, '#ffffff', '#5a2a48', 26);
  pill('墨尔本打工猫  第2集', 540, 1560, 50, RED);
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
