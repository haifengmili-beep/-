// 《墨尔本打工猫 第一集：咖啡店上班第一天》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './util.js';
import { makeMango, makeSteve, makeBunny, makeKoala, makeCup, makeJug, makePaperBag, drawMomCall } from './chars.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (喜剧版; 与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字, cap 字幕 [[出现时间, 中文, 英文]], hud [体力, 状态, 红标签], freeze [开始, 时长, 盖章字, 颜色]
const SCENES = [
  { dur: 5, name: 'hook', scr: '上班第一天', hud: [60, '手在抖', '闯祸了'], freeze: [2.6, 2.4, '上班第 47 分钟', '#e8455f'],
    cap: [[0.2, '这是我，芒果。', 'This is me, Mango.'], [2.7, '你可能想知道，我是怎么走到这一步的。', "You're probably wondering how I got here."]] },
  { dur: 8, name: 'wake', scr: '早上7点  晴', hud: [100, '满格', '第一天上班'],
    cap: [[0.2, '早上七点，阳光正好。', '7 a.m. Glorious sunshine.'], [3.6, '天气预报说：今天 9 到 31 度。', 'Forecast: 9 to 31°C today.'], [5.4, '我心想：短袖，够了。', 'I thought: a T-shirt will do.']] },
  { dur: 8, name: 'tram', scr: '市中心免费电车区：不用刷卡', hud: [96, '紧张', '免费电车'],
    cap: [[0.2, '进了市中心免费区，坐电车不用刷卡。', 'In the Free Tram Zone, trams are free.'], [3.0, '我还是试了三次。', 'I still tried to tap on. Three times.'], [5.2, '这是墨尔本给我的第一份温柔。', "Melbourne's first little kindness."]] },
  { dur: 8, name: 'boss', scr: '老板 Steve（袋熊）', hud: [90, '自信满满', '马上开工'], freeze: [5.9, 1.7, '入职培训：0 秒', '#e8455f'],
    cap: [[0.2, '老板是一只袋熊，叫 Steve。', 'The boss: a wombat called Steve.'], [2.4, '我用上了刚学的澳洲口语。', 'I tried my brand-new Aussie slang.'], [4.6, '然后，我就入职了。', 'And just like that, I was hired.']] },
  { dur: 10, name: 'order', scr: 'Large oat flat white, extra hot, half strength\n（大杯、燕麦奶、馥芮白、特烫、半份浓度）', hud: [72, '听力过载', '只听懂 large'], freeze: [7.6, 1.6, '确实很 LARGE', '#468cd6'],
    cap: [[0.2, '第一位客人，一口气说完：', 'The first customer, in one breath:'], [1.2, 'large oat flat white, extra hot, half strength。', '"Large oat flat white, extra hot, half strength."'], [4.8, '我只听懂了 large。', 'I only caught "large".'], [7.4, '那就给你，large。', 'So: large it is.']] },
  { dur: 9, name: 'wash', scr: '猫：怕水　工作：洗杯子', hud: [40, '全身炸毛', '最怕的水'], freeze: [4.0, 1.7, '问题很大', '#e8455f'],
    cap: [[0.2, '老板让我去洗杯子。', 'The boss sent me to wash cups.'], [2.0, '一只猫，和水，正面交锋。', 'A cat versus water. Head-on.'], [5.8, '三小时后，杯子更多了。', 'Three hours later: more cups.']] },
  { dur: 8, name: 'storm', scr: '墨尔本：一天四季', hud: [24, '冻成冰棍', '一天四季'],
    cap: [[0.2, '中午出去倒个垃圾。', 'Took the rubbish out at noon.'], [1.6, '墨尔本的天，说变就变。', 'Melbourne weather: zero warning.'], [4.0, '早上的短袖，现在是一面小旗。', "This morning's T-shirt is now a flag."]] },
  { dur: 10, name: 'latte', scr: '学拉花', hud: [18, '心虚', '拉花翻车'], freeze: [6.0, 1.4, '这是……我？', '#8464c4'],
    cap: [[0.2, 'Steve 示范拉花：一只天鹅。', 'Steve demos latte art: a swan.'], [2.6, '轮到我。我想拉一颗心。', 'My turn. I aimed for a heart.'], [5.6, '结果拉出了……我自己。', 'I got... myself.'], [7.8, '而且这杯，要端给客人。', 'And this one was going to a customer.']] },
  { dur: 7, name: 'praise', scr: '第一次被夸', hud: [45, '被夸了', '第一次被夸'],
    cap: [[0.2, '我冲出去，准备道歉。', 'I rushed out to apologise.'], [2.6, '她说：so cute！', 'She said: "So cute!"'], [4.4, '原来我的失误，叫艺术。', 'Turns out my mistake is called art.']] },
  { dur: 9, name: 'dusk', scr: '下班', hud: [12, '爪子泡皱了', '收工'], freeze: [6.6, 1.6, '问题……不大？', '#e8455f'],
    cap: [[0.2, '下班了，Steve 塞给我一个可颂。', 'After work, Steve gave me a croissant.'], [4.2, '还给我看了一条帖子。', 'And showed me a post.'], [6.2, '明天，有 30 个人预约了猫脸拉花。', 'Tomorrow: 30 people booked the cat-face latte.']] },
  { dur: 8, name: 'call', scr: '出了免费区，记得刷卡', hud: [8, '报喜不报忧', '问题不大'],
    cap: [[0.2, '出了免费区，这次我一次就刷上了。', 'Leaving the free zone: tapped on, first try.'], [2.6, '妈妈打来视频，问我累不累。', 'Mum video-called: "Are you tired?"'], [4.0, '我说：问题不大。', 'I said: "No big deal."']] },
  { dur: 8, name: 'end', scr: '', hud: [3, '电量 3%', '明天继续'],
    cap: [[0.2, '其实挺累的。', 'Honestly? Exhausted.'], [2.4, '但是明天，还得去。', 'But tomorrow, I go again.'], [5.2, '毕竟，30 杯猫脸拉花在等我。', 'After all, 30 cat-face lattes await.']] },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s.name, i]));
const DANMAKU = ['哈哈哈哈哈', '猫脸拉花求同款', '芒果：？？？', 'so cute!!', '失误=艺术', '这是芒果本猫吧', '我也要这杯', '被夸了！', 'awsl', '+1',
  '自带签名的拉花', '鞠躬还没起来', '兔兔好会', '第一天就出圈', '已关注等第二集', '问题不大！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.12;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.08, 0.35, 0.98); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff4ea', '#c99bb8', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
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
const pendants = [];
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
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 46px "WenQuanYi Zen Hei"'; g.fillText('MENU', 34, 64);
    g.font = '30px "WenQuanYi Zen Hei"';
    [['Flat white', '5.0'], ['Latte', '5.0'], ['Long black', '4.5'], ['Cappuccino', '5.0'], ['Babyccino', '2.0']].forEach(([a, b], i) => { g.fillStyle = i % 2 ? '#ffe7a6' : '#ffffff'; g.fillText(a, 40, 120 + i * 48); g.fillText(b, 410, 120 + i * 48); });
    g.fillStyle = '#ff9fbd'; g.beginPath(); g.arc(440, 50, 18, 0, 7); g.fill();
  });
  const mb = plane(2.0, 1.4, std('#ffffff', { map: menu, roughness: 0.9 })); mb.position.set(-1.1, 3.4, -2.18); cafe.add(mb);
  // 杯架
  for (const y of [2.5, 3.2]) { const sh = box(1.8, 0.08, 0.4, '#b98252', 0.02); sh.position.set(1.5, y, -2.0); cafe.add(sh);
    for (let i = 0; i < 6; i++) { const c = mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 16), std(['#ffffff', '#f6b3c7', '#9fd0f0'][i % 3], { roughness: 0.3 })); c.position.set(0.8 + i * 0.28, y + 0.13, -2.0); cafe.add(c); } }
  // 柜台
  const woodT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c98b5a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(120,70,40,0.35)'; g.fillRect(x, 0, 3, h); } });
  woodT.wrapS = THREE.RepeatWrapping; woodT.repeat.set(4, 1);
  const counter = box(6, 1.1, 0.9, std('#ffffff', { map: woodT }), 0.04); counter.position.set(0, 0.55, 1.0); cafe.add(counter);
  const top = box(6.1, 0.08, 1.0, '#f3ece4', 0.02); top.position.set(0, 1.14, 1.0); cafe.add(top);
  // 咖啡机
  const em = new THREE.Group(); em.position.set(1.35, 1.18, 0.82); cafe.add(em);
  const steel = std('#dfe3ea', { metalness: 0.6, roughness: 0.45 }), red = std('#e2574c', { roughness: 0.4 });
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
  const pot = box(0.5, 0.5, 0.5, '#e2785a', 0.06); pot.position.set(-2.6, 1.43, 0.9); cafe.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.12, 0.7, 0.06, '#4fa36a', 0.03); l.position.set(-2.6 + (i - 2.5) * 0.08, 1.95, 0.9); l.rotation.z = (i - 2.5) * 0.25; cafe.add(l); }
}

// ------------------------------------------------------------------ 出租屋卧室 (镜头 2)
const bedroom = new THREE.Group(); scene.add(bedroom);
let alarm, sunbeams = [], chairTee, chairTote;
{
  const fl = plane(12, 12, std('#d9a77a')); fl.rotation.x = -Math.PI / 2; bedroom.add(fl);
  const wall = plane(12, 8, std('#f7c6a5')); wall.position.set(0, 4, -2.4); bedroom.add(wall);
  const sideW = plane(10, 8, std('#f2a7c3')); sideW.rotation.y = Math.PI / 2; sideW.position.set(-3.2, 4, 1.5); bedroom.add(sideW);
  const view = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd1ff'); gr.addColorStop(1, '#ffe2b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(70, 90, 34, 0, 7); g.fill(); const r = rng(3); for (let x = 0; x < w; x += 36) { g.fillStyle = ['#f6a3b8', '#a8c3f2', '#f9d47e'][x / 36 % 3 | 0]; const bh = 50 + r() * 70; g.fillRect(x, h - bh, 32, bh); } });
  const win = plane(1.6, 1.4, basic(view)); win.position.set(1.0, 3.1, -2.38); bedroom.add(win);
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

// ------------------------------------------------------------------ 电车车厢 (镜头 3 / 11 / 12)
const tram = new THREE.Group(); scene.add(tram);
const straps = [];
let outsideDay, outsideNight, outsidePlane, reader, readerLight;
{
  outsideDay = canvasTex(2048, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6fb2ee'); gr.addColorStop(1, '#cfe8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(12), cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'];
    for (let x = 0; x < w; x += 70) { if (x > 700 && x < 1500) continue; const bh = 160 + r() * 260; g.fillStyle = cols[(x / 70 | 0) % 6]; g.fillRect(x, h - bh, 64, bh);
      g.fillStyle = 'rgba(255,255,255,0.8)'; for (let y = h - bh + 16; y < h - 20; y += 34) for (let wx = x + 8; wx < x + 56; wx += 18) g.fillRect(wx, y, 9, 16); }
    // 黄色砂岩老火车站: 绿色圆顶 + 拱门 + 一排钟
    const sx = 760; g.fillStyle = '#e9b85a'; g.fillRect(sx, 230, 720, 282);
    g.fillStyle = '#d99c3c'; for (let i = 0; i < 9; i++) { g.beginPath(); g.roundRect(sx + 30 + i * 76, 330, 50, 182, [25, 25, 0, 0]); g.fill(); }
    g.fillStyle = '#f4d28a'; g.fillRect(sx, 300, 720, 14); g.fillRect(sx, 230, 720, 12);
    g.fillStyle = '#4fa58a'; g.beginPath(); g.ellipse(sx + 360, 230, 120, 110, 0, Math.PI, 0); g.fill(); g.fillRect(sx + 345, 90, 30, 40);
    g.fillStyle = '#e9b85a'; g.fillRect(sx + 300, 190, 120, 40);
    for (const tx of [sx + 40, sx + 640]) { g.fillStyle = '#e9b85a'; g.fillRect(tx, 150, 60, 90); g.fillStyle = '#4fa58a'; g.beginPath(); g.ellipse(tx + 30, 150, 34, 36, 0, Math.PI, 0); g.fill(); }
    for (let i = 0; i < 7; i++) { const cx = sx + 210 + i * 50, cy = 266; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 11); g.moveTo(cx, cy); g.lineTo(cx + 8, cy + 3); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(120 + i * 340, 70 + (i % 2) * 30, 70, 22, 0, 0, 7); g.fill(); }
  });
  outsideNight = canvasTex(2048, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d1a46'); gr.addColorStop(1, '#4a3a78'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(31);
    for (let x = 0; x < w; x += 64) { const bh = 150 + r() * 280; g.fillStyle = '#2c2756'; g.fillRect(x, h - bh, 60, bh);
      for (let y = h - bh + 16; y < h - 20; y += 30) for (let wx = x + 8; wx < x + 54; wx += 16) if (r() < 0.55) { g.fillStyle = ['#ffd889', '#ffb3cf', '#a9e4ff'][(r() * 3) | 0]; g.fillRect(wx, y, 8, 14); } }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,${190 + r() * 60 | 0},150,0.7)`; g.beginPath(); g.ellipse(r() * w, 440 + r() * 60, 30 + r() * 60, 5, 0, 0, 7); g.fill(); }
  });
  for (const t of [outsideDay, outsideNight]) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(0.5, 1); }
  outsidePlane = plane(12, 3.2, basic(outsideDay)); outsidePlane.position.set(0, 2.4, -2.2); tram.add(outsidePlane);
  const wallM = std('#f4f0e6'), trimM = std('#5bb88f');
  const lower = box(12, 1.3, 0.1, trimM, 0.02); lower.position.set(0, 0.65, -1.5); tram.add(lower);
  const upper = box(12, 1.1, 0.1, wallM, 0.02); upper.position.set(0, 4.05, -1.5); tram.add(upper);
  for (const x of [-4.2, -1.4, 1.4, 4.2]) { const p = box(0.24, 2.3, 0.14, wallM, 0.03); p.position.set(x, 2.4, -1.5); tram.add(p); }
  const glassM = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.3), glassM); glass.position.set(0, 2.4, -1.46); tram.add(glass);
  const fl = plane(12, 8, std('#7d8796')); fl.rotation.x = -Math.PI / 2; tram.add(fl);
  const ceil = plane(12, 8, std('#ffffff')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.6; tram.add(ceil);
  const seatM = std('#2f7fc1'), seatPat = std('#f6c04a');
  for (const x of [-2.6, 0.2, 3.0]) { const s = box(2.0, 0.22, 0.8, seatM, 0.06); s.position.set(x, 0.78, -1.0); tram.add(s);
    const bk = box(2.0, 0.9, 0.18, seatM, 0.06); bk.position.set(x, 1.3, -1.36); tram.add(bk);
    for (let i = 0; i < 5; i++) { const d = box(0.12, 0.12, 0.02, seatPat, 0.02); d.position.set(x - 0.8 + i * 0.4, 1.4, -1.26); tram.add(d); }
    const leg = box(1.8, 0.66, 0.6, '#5f6a7a', 0.04); leg.position.set(x, 0.33, -1.05); tram.add(leg); }
  for (const x of [-1.2, 1.6]) { const p = mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 12), std('#f2c230', { metalness: 0.4, roughness: 0.35 })); p.position.set(x, 2.3, 0.2); tram.add(p); }
  const rail = mesh(new THREE.CylinderGeometry(0.04, 0.04, 12, 10), std('#d9dde6', { metalness: 0.5, roughness: 0.45 })); rail.rotation.z = Math.PI / 2; rail.position.set(0, 4.2, 0.4); tram.add(rail);
  for (let i = 0; i < 8; i++) { const g_ = new THREE.Group(); g_.position.set(-4.2 + i * 1.2, 4.2, 0.4); tram.add(g_); const st_ = box(0.05, 0.5, 0.05, '#e9eef4', 0.01); st_.position.y = -0.25; g_.add(st_);
    const ring = mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 16), std('#f2c230')); ring.position.y = -0.58; g_.add(ring); straps.push(g_); }
  reader = new THREE.Group(); reader.position.set(1.6, 1.6, 0.26); tram.add(reader);
  { const b = box(0.32, 0.46, 0.16, '#f0f0f0', 0.04); reader.add(b); const s = box(0.24, 0.16, 0.02, '#26313e', 0.02); s.position.set(0, 0.08, 0.085); reader.add(s);
    readerLight = mesh(new THREE.CircleGeometry(0.06, 16), new THREE.MeshBasicMaterial({ color: '#555' }), false, false); readerLight.position.set(0, -0.12, 0.085); reader.add(readerLight); }
}

// ------------------------------------------------------------------ 墨尔本风格小巷 (镜头 4 / 7 / 9 / 10)
const lane = new THREE.Group(); scene.add(lane);
const umbrellas = [], bulbs = [], laneKoalas = [], laneTables = [];
let doorGlow, bins;
{
  const stoneT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7f8390'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) { const v = 120 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 14})`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 6); g.fill(); } });
  stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping; stoneT.repeat.set(4, 12);
  const fl = plane(6, 40, std('#ffffff', { map: stoneT, roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -12; lane.add(fl);
  // 涂鸦墙 (虚构的彩色涂鸦, 没有任何真实店名)
  const graffiti = (seed) => canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#b86a55'; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? -30 : 0; x < w; x += 60) { g.fillStyle = `rgba(150,80,60,${0.2 + r() * 0.2})`; g.fillRect(x + 1, y + 1, 58, 22); }
    const cols = ['#ff6fa0', '#ffd23a', '#5ec8f2', '#8fe388', '#b58cf2', '#ff8a4c', '#ffffff'];
    for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 7]; g.globalAlpha = 0.9; const x = r() * w, y = 60 + r() * (h - 160), s = 40 + r() * 90;
      const k = i % 4; g.beginPath();
      if (k === 0) g.arc(x, y, s / 2, 0, 7); else if (k === 1) g.roundRect(x, y, s * 1.6, s * 0.7, s * 0.35); else if (k === 2) { g.moveTo(x, y); g.lineTo(x + s, y - s * 0.5); g.lineTo(x + s * 0.6, y + s); } else { g.ellipse(x, y, s, s * 0.4, r(), 0, 7); }
      g.fill(); g.strokeStyle = '#2b2440'; g.lineWidth = 6; g.stroke(); }
    g.globalAlpha = 1; g.font = 'bold 120px "WenQuanYi Zen Hei"'; g.lineWidth = 10;
    for (const [s, x, y, c] of [['MEOW', 80, 200, '#ffd23a'], ['hi!', 640, 360, '#5ec8f2'], ['♥', 860, 160, '#ff6fa0']]) { g.strokeStyle = '#2b2440'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  });
  for (const [sx, seed] of [[-1, 5], [1, 9]]) {
    for (let k = 0; k < 4; k++) {
      const z0 = 4 - k * 10;
      if (sx < 0 && k === 0) {   // 左墙留门洞 (z 0.0..1.4)
        const a = plane(4.6, 6, std('#ffffff', { map: graffiti(seed + k) })); a.rotation.y = Math.PI / 2; a.position.set(-2.4, 3, 3.7); lane.add(a);
        const b = plane(5.0, 6, std('#ffffff', { map: graffiti(seed + 7) })); b.rotation.y = Math.PI / 2; b.position.set(-2.4, 3, -2.5); lane.add(b);
        const c = plane(1.4, 3.1, std('#b86a55')); c.rotation.y = Math.PI / 2; c.position.set(-2.4, 4.45, 0.7); lane.add(c);
        continue;
      }
      const wl = plane(10, 6, std('#ffffff', { map: graffiti(seed + k) })); wl.rotation.y = -sx * Math.PI / 2; wl.position.set(sx * 2.4, 3, z0 - 5 + 5); lane.add(wl);
    }
  }
  // 门 + 门框 + 遮阳棚 + 门里的暖光
  const doorFrame = new THREE.Group(); doorFrame.position.set(-2.38, 0, 0.7); lane.add(doorFrame);
  for (const z of [-0.74, 0.74]) { const f = box(0.14, 2.95, 0.12, '#2f6f5e', 0.02); f.position.set(0, 1.45, z); doorFrame.add(f); }
  const lintel = box(0.14, 0.14, 1.6, '#2f6f5e', 0.02); lintel.position.y = 2.92; doorFrame.add(lintel);
  const awn = mesh(new THREE.BoxGeometry(0.9, 0.06, 2.0), std('#f2f2f2'), true, false); awn.position.set(0.4, 3.2, 0); awn.rotation.z = -0.35; doorFrame.add(awn);
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(0.91, 0.065, 0.2), std('#2f8f72'), false, false); s.position.set(0.4, 3.2, -0.8 + i * 0.4); s.rotation.z = -0.35; doorFrame.add(s); }
  const inside = new THREE.Group(); inside.position.set(-3.4, 0, 0.7); lane.add(inside);
  { const back = plane(3, 4, std('#e9c49a')); back.rotation.y = Math.PI / 2; back.position.set(-0.9, 2, 0); inside.add(back);
    const flr = plane(2, 2, std('#6b4a3a')); flr.rotation.x = -Math.PI / 2; inside.add(flr);
    const s1 = plane(2, 4, std('#e2b88a')); s1.position.set(0, 2, -0.75); inside.add(s1); const s2 = plane(2, 4, std('#e2b88a')); s2.rotation.y = Math.PI; s2.position.set(0, 2, 0.75); inside.add(s2);
    const ceil_ = plane(2, 2, std('#e2b88a')); ceil_.rotation.x = Math.PI / 2; ceil_.position.y = 2.95; inside.add(ceil_); }
  doorGlow = new THREE.PointLight('#ffcf8f', 3, 4, 1.5); doorGlow.position.set(-3.2, 2.2, 0.7); lane.add(doorGlow);
  const step = box(0.9, 0.3, 1.6, '#a9acb6', 0.04); step.position.set(-1.95, 0.15, 0.7); lane.add(step);
  const sign = plane(0.9, 0.5, std('#ffffff', { map: canvasTex(256, 140, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('COFFEE', w / 2, 66); g.fillStyle = '#ffd23a'; g.font = '28px "WenQuanYi Zen Hei"'; g.fillText('open ☕', w / 2, 112); }) }));
  sign.rotation.y = Math.PI / 2; sign.position.set(-2.36, 2.3, 2.3); lane.add(sign);
  // 户外桌椅 + 遮阳伞 + 小考拉客人
  const r = rng(77), uCols = ['#ff7aa6', '#ffd23a', '#5ec8f2', '#8fe388', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    const g_ = new THREE.Group(); const side = i % 2 ? 1 : -1; g_.position.set(side * 1.3, 0, -1.5 - i * 2.6); lane.add(g_); laneTables.push(g_);
    const tbl = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 20), std('#f3ece4')); tbl.position.y = 0.9; g_.add(tbl);
    const leg = box(0.08, 0.9, 0.08, '#333', 0.02); leg.position.y = 0.45; g_.add(leg);
    const pole = box(0.05, 2.6, 0.05, '#ddd', 0.01); pole.position.y = 1.3; g_.add(pole);
    const um = mesh(new THREE.ConeGeometry(1.2, 0.5, 8, 1, true), std(uCols[i % 5], { side: THREE.DoubleSide })); um.position.y = 2.6; g_.add(um); umbrellas.push(um);
    if (i > 0) { const k = makeKoala(['#7cc39a', '#f6a3b8', '#9fb7ee', '#f9d47e', '#c7a6f0'][i % 5]); k.root.scale.setScalar(0.7); k.root.position.set(-side * 0.6, 0, 0.1); k.root.rotation.y = side * 1.2; g_.add(k.root); laneKoalas.push(k); }
  }
  // 串灯
  for (let i = 0; i < 26; i++) { const z = 3 - i * 1.1, y = 4.6 - 0.35 * Math.abs(Math.sin(i * 1.3)); const b = mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), false, false);
    b.position.set(Math.sin(i * 0.9) * 2.2, y, z); lane.add(b); bulbs.push(b); }
  bins = new THREE.Group(); bins.position.set(1.7, 0, 1.2); lane.add(bins);
  for (const [x, c] of [[0, '#3c7d5a'], [0.8, '#d8a43a']]) { const b = box(0.7, 1.1, 0.7, c, 0.05); b.position.set(x, 0.55, 0); bins.add(b); const l = box(0.74, 0.08, 0.74, '#2b2b33', 0.03); l.position.set(x, 1.13, 0); bins.add(l); }
}
// 雨 (线段) — 镜头 7
const RAIN_N = 420;
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 6), 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#d6e6ff', transparent: true, opacity: 0.55 })); rain.frustumCulled = false; scene.add(rain);
const rainSeed = (() => { const r = rng(55); return Array.from({ length: RAIN_N }, () => [r() * 8 - 4, r() * 6, r() * 6 - 3, 0.6 + r() * 0.5]); })();

// ------------------------------------------------------------------ 后厨水槽 (镜头 6)
const kitchen = new THREE.Group(); scene.add(kitchen);
const drops = [], bubbles = [];
const TAP = new THREE.Vector3(0.35, 1.72, 1.05);
{
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8dde6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = '#eef7fb'; g.fillRect(x + 2, y + 2, 60, 28); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(5, 4);
  const fl = plane(12, 12, std('#9aa3b5')); fl.rotation.x = -Math.PI / 2; kitchen.add(fl);
  const wall = plane(12, 8, std('#ffffff', { map: tiles })); wall.position.set(0, 4, -1.6); kitchen.add(wall);
  const steel = std('#cfd5de', { metalness: 0.55, roughness: 0.45 });
  const bench = box(5, 1.2, 1.0, steel, 0.04); bench.position.set(0, 0.6, 1.1); kitchen.add(bench);
  const sinkIn = box(1.4, 0.05, 0.7, '#7d8796', 0.02); sinkIn.position.set(0, 1.21, 1.1); kitchen.add(sinkIn);
  // 水龙头 (装在靠镜头这侧, 朝芒果喷)
  const tapG = new THREE.Group(); tapG.position.set(0.35, 1.2, 1.5); kitchen.add(tapG);
  const st_ = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 12), steel); st_.position.y = 0.27; tapG.add(st_);
  const sp = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.4, 12), steel); sp.rotation.x = Math.PI / 2; sp.position.set(0, 0.52, -0.2); tapG.add(sp);
  const knob = box(0.2, 0.06, 0.06, '#e2574c', 0.02); knob.position.set(0, 0.62, 0); tapG.add(knob);
  // 杯子山
  const r = rng(19), cc = ['#ffffff', '#f6b3c7', '#9fd0f0', '#fff1a8'];
  const pile = new THREE.Group(); pile.position.set(-1.7, 1.2, 1.1); kitchen.add(pile); kitchen.userData.pile = pile;
  for (let i = 0; i < 34; i++) {
    const lvl = Math.floor(Math.sqrt(i * 1.6)), x = -1.7 + (r() - 0.5) * (1.6 - lvl * 0.2), z = 1.1 + (r() - 0.5) * 0.5;
    const c = mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.24, 14), std(cc[i % 4], { roughness: 0.3 })); c.position.set(x + 1.7, 0.13 + lvl * 0.2, z - 1.1); c.rotation.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.9); pile.add(c);
  }
  for (let i = 0; i < 6; i++) { const c = mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.24, 14), std(cc[i % 4], { roughness: 0.3 })); c.position.set(1.4 + (i % 3) * 0.34, 1.33 + (i > 2 ? 0.25 : 0), 1.0); kitchen.add(c); }
  const shelf = box(3, 0.08, 0.4, '#cfd5de', 0.02); shelf.position.set(0, 3.2, -1.4); kitchen.add(shelf);
  for (let i = 0; i < 7; i++) { const p = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 14), std(['#e2574c', '#f2c230', '#5ec8f2'][i % 3], { metalness: 0.3 })); p.position.set(-1.2 + i * 0.4, 3.39, -1.4); kitchen.add(p); }
  const dropM = std('#bfe6ff', { transparent: true, opacity: 0.85, roughness: 0.05, emissive: '#5aa9e6', emissiveIntensity: 0.3 });
  const dropG = new THREE.SphereGeometry(0.035, 8, 6);
  for (let i = 0; i < 90; i++) { const d = new THREE.Mesh(dropG, dropM); kitchen.add(d); drops.push(d); }
  const bubM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.1 });
  for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 4) * 0.025, 10, 8), bubM); kitchen.add(b); bubbles.push(b); }
}

// ------------------------------------------------------------------ 角色 / 道具
const mango = makeMango(); scene.add(mango.root);
const steve = makeSteve(); scene.add(steve.root);
const bunny = makeBunny(); scene.add(bunny.root);
const koala = makeKoala('#f2a65a'); scene.add(koala.root);
const cup = makeCup(); scene.add(cup.root);
const jug = makeJug(); mango.arms[1].children[0].add(jug); jug.position.set(0.05, -0.62, 0.12); jug.rotation.set(Math.PI / 2, 0, 0);
const bag = makePaperBag(); scene.add(bag);
const rubbish = mesh(new THREE.DodecahedronGeometry(0.32, 0), std('#2b2b33', { roughness: 0.4 })); mango.arms[0].children[0].add(rubbish); rubbish.position.set(0, -0.85, 0);
const apronFly = box(0.6, 0.6, 0.04, '#2a2430', 0.02); scene.add(apronFly);
const card = box(0.2, 0.13, 0.015, '#4fa58a', 0.01); mango.arms[1].children[0].add(card); card.position.set(0, -0.62, 0.15);
const phoneM = new THREE.Group(); mango.arms[0].children[0].add(phoneM); phoneM.position.set(0, -0.62, 0.16);
{ const b = box(0.22, 0.38, 0.03, '#40384a', 0.03); phoneM.add(b); const s = mesh(new THREE.PlaneGeometry(0.19, 0.33), new THREE.MeshBasicMaterial({ color: '#ffc58f' }), false, false); s.position.z = -0.017; s.rotation.y = Math.PI; phoneM.add(s); }
const hearts = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [14, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const momCanvas = document.createElement('canvas'); momCanvas.width = 300; momCanvas.height = 520;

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
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16); y = Math.max(y, 640);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 22 * k); ctx.lineTo(x + 14 * k, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [energy, state, tag] = sc.hud;
  const x = 34, y = 96;
  txt('芒果打工日记', x, y, 40, '#fff', INK, 8, 'left');
  txt('M A N G O  ·  D A Y  1', x, y + 34, 18, INK, '#ffffff', 4, 'left');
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
  ctx.fillStyle = sc.name === 'praise' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 254, 230, 46, 23); ctx.fill();
  txt(tag, x + 115, y + 278, 28, '#fff');
}
function drawScreenText(sc, lt) {   // 屏幕字: 画面上三分之一
  const s = sc.scr; if (!s) return;
  const lines = s.split('\n'); const age = lt - 0.25; if (age < 0) return;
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
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1010) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (u > 0.15) txt(en, 540, y0 + lines.length * 80 - 18, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.praise] + 2.8, end = STARTS[IDX.dusk] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 40; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 190 + Math.floor(r() * 6) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function drawLatteInset(src, x, y, r, age, label, col = PINK) {   // 圆形放大镜: 拉花特写
  if (age < 0) return;
  const k = back(age / 0.35); r *= k; if (r < 4) return;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.closePath(); ctx.clip();
  ctx.drawImage(src.foam.material.map.userData.canvas, x - r, y - r, r * 2, r * 2); ctx.restore();
  ctx.lineWidth = 12; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  if (label) pill(label, x, y + r + 34, 34, col, '#fff', age - 0.2);
}
function drawCall(lt, age) {   // 视频电话界面 (芒果妈妈)
  if (age < 0) return;
  const k = back(age / 0.4), w = 330 * k, h = 560 * k, x = 900 - w / 2, y = 920 - h / 2 + 6 * Math.sin(lt * 2);
  if (w < 8) return;
  drawMomCall(momCanvas.getContext('2d'), lt, momCanvas.width, momCanvas.height);
  ctx.fillStyle = '#2b2533'; ctx.beginPath(); ctx.roundRect(x - 12, y - 12, w + 24, h + 24, 40); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 30); ctx.clip(); ctx.drawImage(momCanvas, x, y, w, h); ctx.restore();
  txt('妈妈', x + w / 2, y + 40 * k, 30 * k, '#fff', INK, 6);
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
function weatherCard(age, x, y) {   // 镜头 2: 天气预报卡 (伏笔)
  if (age < 0) return;
  const k = back(age / 0.35); ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-210, -120, 420, 240, 30); ctx.fill();
  ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(-120, -30, 40, 0, 7); ctx.fill();
  txt('→', -40, -30, 56, INK);
  ctx.fillStyle = '#7d8aa8'; for (const [cx, cy, r] of [[50, -30, 34], [90, -42, 40], [128, -26, 30]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 10; ctx.lineJoin = 'miter'; ctx.beginPath(); ctx.moveTo(96, 0); ctx.lineTo(80, 30); ctx.lineTo(100, 30); ctx.lineTo(84, 64); ctx.stroke();
  txt('9°C ~ 31°C', 0, 70, 50, '#e8455f');
  txt('晴转暴雨', -120, 40, 28, INK);
  ctx.restore();
}
function postCard(age, x, y) {   // 镜头 10: 小兔子发的帖子
  if (age < 0) return;
  const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 2.4)); ctx.scale(k, k);
  ctx.fillStyle = '#2b2533'; ctx.beginPath(); ctx.roundRect(-190, -300, 380, 600, 44); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-172, -282, 344, 564, 32); ctx.fill();
  ctx.fillStyle = '#ffd02e'; ctx.beginPath(); ctx.arc(-130, -238, 22, 0, 7); ctx.fill();
  txt('@小兔子', -96, -238, 26, INK, null, 0, 'left');
  ctx.save(); ctx.beginPath(); ctx.roundRect(-150, -204, 300, 300, 20); ctx.clip();
  ctx.drawImage(cup.foam.material.map.userData.canvas, -150, -204, 300, 300); ctx.restore();
  const likes = Math.floor(lerp(12, 2431, smooth(clamp(age / 1.4))));
  txt('♥ ' + likes.toLocaleString('en-US'), -150, 132, 34, '#e8455f', null, 0, 'left');
  txt('猫脸拉花 太可爱了！', -150, 180, 28, INK, null, 0, 'left');
  if (age > 1.0) { ctx.fillStyle = '#e8455f'; ctx.beginPath(); ctx.roundRect(-150, 212, 300, 50, 25); ctx.fill(); txt('明日预约：30 杯', 0, 238, 30, '#fff'); }
  ctx.restore();
}
function realityNote(age, x, y) {   // 镜头 11: “实际情况”便利贴
  if (age < 0) return;
  const k = back(age / 0.35); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.06); ctx.scale(k, k);
  ctx.fillStyle = '#fff3a6'; ctx.fillRect(-170, -150, 340, 300);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(-170, 140, 340, 10);
  txt('实际情况：', -140, -100, 40, '#e8455f', null, 0, 'left');
  ['炸毛 ×1', '冻成冰棍 ×1', '明天 30 杯'].forEach((s, i) => { if (age > 0.3 + i * 0.35) txt('· ' + s, -140, -30 + i * 60, 36, INK, null, 0, 'left'); });
  ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
const ENVS = { cafe, bedroom, tram, lane, kitchen };
function env(kind) { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; }
let labels = [];
const L = (fn) => labels.push(fn);
const mpos = (x, y, z, ry = 0) => { mango.root.position.set(x, y, z); mango.root.rotation.set(0, ry, 0); };
const wp = new THREE.Vector3();
const between = (t, a, b) => t >= a && t < b;
const cup2 = makeCup(); scene.add(cup2.root);
const icicle = mesh(new THREE.ConeGeometry(0.06, 0.3, 6), std('#cfeaff', { transparent: true, opacity: 0.85, roughness: 0.1, emissive: '#9fd4ff', emissiveIntensity: 0.3 }), false, false);
icicle.rotation.x = Math.PI; mango.headG.add(icicle); icicle.position.set(0, 0.06, 0.5);
const flyBag = mesh(new THREE.DodecahedronGeometry(0.32, 0), std('#2b2b33', { roughness: 0.4 })); scene.add(flyBag);
const crate = box(0.9, 0.62, 0.7, '#c98b3a', 0.04); crate.position.set(-0.2, 0.31, 1.3); scene.add(crate);
const tableB = new THREE.Group(); scene.add(tableB);
{ const t = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), std('#f3ece4')); t.position.y = 0.6; tableB.add(t); const l = box(0.08, 0.6, 0.08, '#333', 0.02); l.position.y = 0.3; tableB.add(l); tableB.position.set(-0.6, 0, 2.95); }
let flashAt = -1;

// lt: 画面时间 (定格时停住), rt: 真实时间 (字幕/盖章用)
function setup(name, lt, dur, gt, rt) {
  const p = lt / dur;
  [steve, bunny, koala].forEach(o => o.root.visible = false);
  [cup.root, cup2.root, bag, jug, rubbish, apronFly, card, phoneM, icicle, flyBag, crate, tableB].forEach(o => o.visible = false);
  cup.root.scale.setScalar(1); cup.root.rotation.set(0, 0, 0);
  hearts.forEach(o => o.visible = false); drops.forEach(o => o.visible = false); bubbles.forEach(o => o.visible = false);
  rain.visible = false; petals.visible = true; sparkle.visible = true; laneTables.forEach(t => t.visible = true);
  kitchen.userData.pile.scale.setScalar(1);
  mango.root.scale.setScalar(1);
  hemi.color.set('#fff4ea'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.15; sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(4, 9, 6); warm.intensity = 0;
  renderer.toneMappingExposure = 0.92; bloom.strength = 0.08;
  bulbs.forEach(b => b.material.color.set('#c9bfa8')); doorGlow.intensity = 2.5;
  laneKoalas.forEach((k, i) => k.update(gt + i * 1.7, { talk: (i + Math.floor(gt / 2)) % 3 === 0 }));
  umbrellas.forEach((u, i) => u.rotation.set(0.03 * Math.sin(gt * 1.5 + i), 0, 0.03 * Math.cos(gt * 1.3 + i)));
  pendants.forEach((g_, i) => g_.rotation.z = 0.04 * Math.sin(gt * 1.2 + i));
  tram.position.y = 0;
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true;
  switch (name) {
    case 'hook': {   // 1. 拉花特写 → 拉远, 芒果捏着奶缸发抖 → 定格
      env('cafe'); setSky('#f7d7b0', '#fff1dc'); warm.intensity = 2; warm.position.set(0, 3.5, 2);
      mpos(0, 0, 0.1);
      cup.root.position.set(0.15, 1.18, 1.05); cup.update(1, Math.sin(lt * 3) * 0.3);
      jug.visible = true;
      mango.update(gt, { eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, tremble: 1, ears: 0.5, arm: [{ x: -0.4, z: 0.2 }, { x: -1.05, z: -0.05, bend: -0.3 }] });
      const e = smooth(clamp(lt / 2.6));
      camPos = [lerp(0.25, 0.4, e), lerp(2.6, 2.4, e), lerp(1.75, 6.6, e)]; camTgt = [lerp(0.15, 0.1, e), lerp(1.3, 1.7, e), lerp(1.05, 0.6, e)]; push = false;
      break;
    }
    case 'wake': {   // 2. 闹钟 → 弹起 → 短袖 → 对着太阳摆 pose → 天气卡 (伏笔) → 冲出门
      env('bedroom'); setSky('#9fd1ff', '#ffe2b0'); hemi.color.set('#fff0d8'); sun.color.set('#ffe0b0'); sun.position.set(3, 7, -4);
      sunbeams.forEach((b, i) => b.material.opacity = 0.14 + 0.06 * Math.sin(gt * 1.5 + i));
      alarm.rotation.z = lt < 1.2 ? 0.18 * Math.sin(lt * 50) : 0; alarm.position.y = lt < 1.2 ? 0.03 * Math.abs(Math.sin(lt * 40)) : 0;
      chairTee.visible = lt < 3.6; chairTote.visible = lt < 6.4;
      if (lt < 1.4) {
        mpos(-1.6, 0.55, -0.6, 0);
        mango.root.rotation.x = lt < 1.0 ? -1.35 : lerp(-1.35, 0, back((lt - 1.0) / 0.4));
        mango.root.position.y = lt < 1.0 ? 0.6 : 0.6 + 0.9 * Math.sin(Math.PI * clamp((lt - 1.0) / 0.4));
        mango.update(gt, { eyes: lt < 1.0 ? 'closed' : 'wide', mouth: lt < 1.0 ? 'flat' : 'o', brow: lt < 1.0 ? 'none' : 'up', outfit: 'none', arm: [{ x: 0, z: lt < 1 ? 0.2 : 2.2 }, { x: 0, z: lt < 1 ? 0.2 : 2.2 }] });
      } else if (lt < 3.6) {
        const u = smooth(clamp((lt - 1.4) / 2.0));
        mpos(lerp(-1.0, 1.15, u), lt < 1.8 ? 0.6 * (1 - (lt - 1.4) / 0.4) : 0, lerp(-0.2, 0.4, u), lerp(0.6, 1.2, u));
        mango.update(gt, { walk: u < 1 ? 1 : 0, eyes: 'normal', mouth: 'o', brow: 'up', outfit: 'none', yaw: -0.5 });
      } else if (lt < 6.4) {   // 套上短袖, 对着太阳摆 pose; 天气卡弹出, 挥手赶走
        const pull = clamp((lt - 3.6) / 0.5), pose = lt > 4.2, shoo = between(lt, 5.2, 6.0);
        mpos(1.0, 0, 0.6, -0.25);
        mango.update(gt, { hop: pose && !shoo ? 0.5 : 0, eyes: shoo ? 'half' : 'happy', brow: shoo ? 'flat' : 'none', mouth: shoo ? 'flat' : 'w', outfit: 'tee', tote: lt > 5.0, tailUp: true, sparkle: true,
          arm: !pose ? [{ x: 0, z: lerp(2.6, 0.2, pull) }, { x: 0, z: lerp(2.6, 0.2, pull) }]
             : shoo ? [{ x: -0.2, z: 0.2 }, { x: -1.3, z: 0.6 + 0.6 * Math.sin(lt * 18) }]
             : [{ x: 0, z: 2.6 }, { x: 0, z: 0.9 + 0.2 * Math.sin(lt * 6) }] });
      } else {
        const u = clamp((lt - 6.4) / 1.6);
        mpos(lerp(1.0, -1.5, smooth(u)), 0, lerp(0.6, 1.6, u), -1.2);
        mango.update(gt, { walk: 1.2, eyes: 'happy', outfit: 'tee', tote: true, tailUp: true });
      }
      L(() => { if (rt < 1.3) { const [x, y] = proj(alarm, [0, 0.8, 0]); pop('铃铃铃！', x + 40 * Math.sin(rt * 30), y - 30, 58, PINK, rt - 0.05); } });
      L(() => { if (rt < 2.4) { const [x, y] = proj(mango.headPivot, [0, 1.6, 0]); pop('!', x, y, 100, ORANGE, rt - 1.05); } });
      L(() => { if (between(rt, 4.4, 5.4)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); bubble('今天也是元气满满！', x, y, 40, rt - 4.4); } });
      L(() => { if (between(rt, 4.8, 6.2)) weatherCard(rt - 4.8, 760 + (rt > 5.6 ? (rt - 5.6) * 1400 : 0), 880); });
      L(() => { if (between(rt, 5.3, 6.4)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); bubble('短袖，够了。', x - 40, y, 42, rt - 5.3, '#ffe14a'); } });
      L(() => stamp('（伏笔）', 540, 980, rt - 6.2, LAV, 60, 0.08));
      camPos = [0.6, 2.7, 10.5]; camTgt = [0.2, 1.4, 0];
      break;
    }
    case 'tram': {   // 3. 免费区: 卡伸过去又缩回来, 三次
      env('tram'); setSky('#79b6f0', '#cfe6fb'); outsidePlane.material.map = outsideDay; outsideDay.offset.x = -0.05 + lt * 0.07;
      hemi.color.set('#fff8ee'); sun.position.set(2, 8, -6);
      straps.forEach((s, i) => s.rotation.z = 0.12 * Math.sin(gt * 2.2 + i * 0.4));
      tram.position.y = 0.02 * Math.sin(gt * 11);
      mpos(0.6, 0.5, -0.75, -0.15);
      let a = 0; for (const t0 of [1.0, 2.3, 3.6]) if (between(lt, t0, t0 + 0.7)) a = Math.sin(Math.PI * (lt - t0) / 0.7);
      const calm = lt > 5.0;
      card.visible = !calm;
      readerLight.material.color.set('#555');
      mango.update(gt, { sit: true, outfit: 'tee', tote: true, toteHug: calm, eyes: calm ? 'happy' : 'normal', look: calm ? 0 : 1, brow: calm ? 'none' : 'worry', sweat: !calm && lt > 2.2, mouth: calm ? 'w' : 'flat',
        yaw: calm ? 0.2 : -0.35 + 0.1 * a, tilt: calm ? 0.12 : 0,
        arm: calm ? [{ x: -0.9, z: 0.55, bend: -0.6 }, { x: -0.9, z: 0.55, bend: -0.6 }] : [{ x: -0.3, z: 0.25 }, { x: -0.5 - 0.8 * a, z: 0.35 + 0.85 * a }] });
      hearts.forEach((h, i) => { if (i > 4) return; h.visible = lt > 5.4; const u = (lt * 0.5 + i / 5) % 1; h.position.set(0.6 + Math.sin(i * 2.1) * 0.6, 2.6 + u * 1.4, -0.4); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      [['真的不用刷？', 1.1], ['……真的？', 2.4], ['真·的？', 3.7]].forEach(([s, t0], i) =>
        L(() => { if (between(rt, t0, t0 + 1.2)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); bubble(s, x + (i - 1) * 60, y, 44 + i * 6, rt - t0, i === 2 ? '#ffe14a' : '#ffffff'); } }));
      L(() => { if (between(rt, 3.7, 5.0)) { const [x, y] = proj(reader, [0, 0.5, 0]); pop('刷卡机：……', x, y - 20, 40, INK, rt - 3.9); } });
      camPos = [0.6, 2.2, 8.4]; camTgt = [0.85, 1.85, -0.5];
      break;
    }
    case 'boss': {   // 4. Morning mate → No worries mate (用错) → You start now → 围裙糊脸 → 定格
      env('lane'); setSky('#6fb0ee', '#d4e9fb');
      steve.root.position.set(-1.25, 0, 1.0); steve.root.rotation.y = 0.9;
      const tossT = 4.6, tk = clamp((lt - tossT) / 0.7);
      steve.update(gt, { wave: between(lt, 1.0, 2.6), talk: between(lt, 1.2, 2.8) || between(lt, 4.2, 4.8), brow: between(lt, 3.4, 4.4), toss: lt > tossT - 0.4 ? clamp((lt - tossT + 0.4) / 0.4) : 0, yaw: 0.3 });
      const arrive = smooth(clamp(lt / 1.2));
      mpos(lerp(2.0, 0.7, arrive), 0, lerp(3.2, 1.7, arrive), lerp(-0.4, -0.8, arrive));
      const caught = lt > tossT + 0.7, cool = between(lt, 2.6, 4.2);
      mango.update(gt, { walk: arrive < 1 ? 1 : 0, outfit: 'tee', tote: true, eyes: caught ? 'closed' : cool ? 'happy' : 'normal', sparkle: cool, mouth: caught ? 'o' : 'w', yaw: 0.3, tailUp: cool,
        arm: caught ? [{ x: -1.6, z: 0.3 }, { x: -1.6, z: 0.3 }] : cool ? [{ x: -0.2, z: 0.2 }, { x: -1.4, z: 0.4, bend: -1.2 }] : undefined });
      if (lt > tossT && !caught) {
        apronFly.visible = true; const a = new THREE.Vector3(-0.6, 2.0, 1.2), b = new THREE.Vector3(0.65, 1.95, 2.0);
        apronFly.position.lerpVectors(a, b, tk); apronFly.position.y += Math.sin(Math.PI * tk) * 0.8; apronFly.rotation.set(tk * 5, tk * 3, tk * 2);
      } else if (caught) { apronFly.visible = true; mango.headG.updateWorldMatrix(true, false); wp.set(0, 0.45, 0.52); mango.headG.localToWorld(wp); apronFly.position.copy(wp); apronFly.rotation.set(0, mango.root.rotation.y, 0); }
      L(() => { if (between(rt, 1.2, 2.8)) { const [x, y] = proj(steve.headG, [0, 1.25, 0]); bubble('Morning, mate!', x, y, 42, rt - 1.2); } });
      L(() => { if (between(rt, 2.6, 4.2)) { const [x, y] = proj(mango.headPivot, [0.2, 1.5, 0]); bubble('No worries, mate!', x + 60, y, 46, rt - 2.6, '#ffe14a'); } });
      L(() => { if (between(rt, 3.4, 4.6)) { const [x, y] = proj(steve.headG, [0, 1.2, 0]); pop('？', x, y, 110, LAV, rt - 3.4); pill('（用错场合了）', 540, 1110, 36, LAV, '#fff', rt - 3.7); } });
      L(() => { if (between(rt, 4.2, 5.9)) { const [x, y] = proj(steve.headG, [0, 1.25, 0]); bubble('You start now.', x + 40, y, 44, rt - 4.2, '#ffffff'); } });
      camPos = [0.9, 2.5, 11.6]; camTgt = [-0.2, 1.6, 1.2];
      break;
    }
    case 'order': {  // 5. 连珠炮点单 → 蚊香眼 → No worries mate → 超大杯 → 定格
      env('cafe'); setSky('#f7d7b0', '#fff1dc'); warm.intensity = 1.6; warm.position.set(0, 3.5, 2);
      mpos(0.1, 0, 0.2, 0);
      const dizzy = between(lt, 3.4, 4.7), cool = between(lt, 4.7, 6.1), slam = lt >= 6.1;
      mango.update(gt, { eyes: dizzy ? 'spiral' : cool ? 'happy' : slam ? 'happy' : 'wide', sparkle: cool, brow: cool || slam ? 'none' : 'worry', mouth: dizzy ? 'wobble' : cool || slam ? 'w' : 'o', swivel: lt > 1.2 && lt < 4.7, sweat: between(lt, 2.4, 4.7),
        yaw: dizzy ? 0.25 * Math.sin(lt * 5) : -0.3, tilt: dizzy ? 0.2 * Math.sin(lt * 4) : 0, look: -0.6, tailUp: slam,
        arm: cool ? [{ x: -0.2, z: 0.2 }, { x: -1.4, z: 0.4, bend: -1.2 }] : slam ? [{ x: -0.3, z: 1.4 }, { x: -0.3, z: 1.4 }] : undefined });
      koala.root.position.set(-1.0, 0, 2.6); koala.root.rotation.y = Math.PI - 0.5; koala.update(gt, { talk: between(lt, 0.6, 4.2), yaw: slam ? 0.4 : 0 });
      if (slam) { cup.root.visible = true; cup.update(0, 0); cup.root.scale.setScalar(2.7); const b = bounce(clamp((lt - 6.1) / 0.6)); cup.root.position.set(0.95, 1.18 + (1 - b) * 3, 1.2); }
      const words = ['Large', 'oat', 'flat white', 'extra hot', 'half strength', '...?!'];
      words.forEach((w, i) => L(() => {
        const t0 = 0.9 + i * 0.55, u = (rt - t0) / 2.0; if (u < 0 || u > 1) return;
        const [, hy] = proj(mango.headPivot, [0, 1.3, 0]);
        bubble(w, lerp(-120, 1200, u), hy - 120 + (i % 3) * 80 - Math.sin(Math.PI * u) * 120, 44, rt - t0, i === 0 ? '#ffe14a' : '#ffffff');
      }));
      L(() => { if (between(rt, 4.7, 6.1)) { const [x, y] = proj(mango.headPivot, [0, 1.45, 0]); bubble('No worries, mate!', x, y, 48, rt - 4.7, '#ffe14a'); } });
      L(() => { if (rt > 6.1) pop('LARGE', 540, 900, 120, ORANGE, rt - 6.2); });
      L(() => { if (rt > 6.8) { const [x, y] = proj(koala.headG, [0, 1.0, 0]); bubble('……', x + 80, y, 50, rt - 6.8); } });
      camPos = [-0.7, 2.6, 9.6]; camTgt = [0.1, 1.85, 0.6];
      break;
    }
    case 'wash': {   // 6. 特工潜行 → 伸爪 → 水爆炸毛 → 定格 "问题不大" → 3 小时后
      env('kitchen'); setSky('#dbeef7', '#ffffff'); hemi.color.set('#f2fbff');
      const hit = 3.4, h = lt - hit, after = rt > 5.7;
      const sneak = smooth(clamp(lt / 2.6));
      mpos(lerp(-1.4, 0, sneak), 0, 0.1, 0);
      const puff = h < 0 ? 0 : Math.max(0.7, 1 - h * 0.08);
      mango.update(gt, { gloves: true, walk: lt < 2.6 ? 0.45 : 0, lean: lt < 2.6 ? 0.22 : 0, eyes: h < 0 ? 'half' : after ? 'half' : 'wide', brow: h < 0 ? 'angry' : after ? 'flat' : 'up', look: h < 0 ? 1 : 0,
        mouth: h < 0 ? 'flat' : after ? 'flat' : 'o', puff, ears: h > 0 ? 1 : 0.6, tremble: h > 0 && !after ? 1.6 : 0, tailUp: h > 0,
        arm: h < 0 ? [{ x: -0.5, z: 0.2 }, { x: lt > 2.6 ? lerp(-0.5, -1.4, clamp((lt - 2.6) / 0.8)) : -0.4, z: 0.15 }] : [{ x: -0.9, z: 0.2 }, { x: -2.4, z: 0.4 }] });
      drops.forEach((d, i) => {
        const cyc = 0.6, ph = ((lt + i * cyc / drops.length) % cyc) / cyc;
        if (h < 0) { if (i > 20) return; d.visible = true; d.position.set(TAP.x, TAP.y - ph * 0.5, TAP.z - 0.2); return; }
        if (h > 1.8) return;
        d.visible = true; const a = (i * 2.399) % (Math.PI * 2), sp = 0.12 + (i % 7) * 0.03, tt = ph * 0.6;
        d.position.set(TAP.x + Math.cos(a) * sp * ph * 3 - 0.35 * ph, TAP.y + 0.3 * ph + 0.6 * tt - 3.0 * tt * tt + Math.sin(a) * sp * ph * 2, TAP.z - 0.2 - 1.1 * ph);
      });
      bubbles.forEach((b, i) => { b.visible = true; const u = (gt * 0.25 + i / bubbles.length) % 1; b.position.set(-0.6 + (i % 6) * 0.25 + 0.1 * Math.sin(gt * 2 + i), 1.25 + u * 1.6, 1.0 + (i % 3) * 0.15); b.scale.setScalar(Math.sin(Math.PI * u) + 0.01); });
      kitchen.userData.pile.scale.setScalar(after ? 1 + 0.5 * back(clamp((rt - 5.9) / 0.5)) : 1);
      petals.visible = false;
      L(() => { if (rt < 2.8) pill('任务：洗杯子', 760, 900, 40, INK, '#fff', rt - 0.5); });
      L(() => { if (between(rt, hit, 4.0)) { const [x, y] = proj(mango.headPivot, [0.8, 1.4, 0]); pop('！！！', x, y, 80, SKY, rt - hit); } });
      L(() => { if (between(rt, 4.05, 5.7)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); bubble('问题不大。', x, y, 48, rt - 4.05, '#ffe14a'); } });
      L(() => { if (between(rt, 5.7, 6.6)) stamp('3 小时后……', 540, 900, rt - 5.7, INK, 64, 0); });
      L(() => { if (rt > 6.4) pill('杯子 +60', 780, 980, 44, LAV, '#fff', rt - 6.4); });
      camPos = [0.4, 2.5, 8.8]; camTgt = [0.1, 1.75, 0.6];
      break;
    }
    case 'storm': {  // 7. 晴天哼歌 → 闪电秒变暴雨 → 垃圾袋飞走 → 冰溜 → 伏笔回收
      env('lane');
      const dark = lt < 1.4 ? 0 : 1;
      setSky(dark ? '#4f5a72' : '#79b6f0', dark ? '#8f98ab' : '#cfe6fb');
      hemi.color.set(dark ? '#a9b6d0' : '#fff4ea'); hemi.intensity = dark ? 1.0 : 1.5; sun.intensity = dark ? 0.5 : 2.3; renderer.toneMappingExposure = dark ? 0.8 : 0.92;
      if (between(lt, 1.4, 1.55) || between(lt, 4.5, 4.6)) renderer.toneMappingExposure = 2.0;   // 闪电
      rain.visible = !!dark; petals.visible = !dark;
      const pa = rainGeo.attributes.position.array;
      rainSeed.forEach(([x, y, z, s], i) => { const yy = 6 - ((y + lt * 9 * s) % 6), xx = x - (6 - yy) * 0.45; pa.set([xx, yy, z + 0.6, xx + 0.2, yy - 0.5, z + 0.6], i * 6); });
      rainGeo.attributes.position.needsUpdate = true;
      umbrellas.forEach((u, i) => u.rotation.set(0.15 * dark * Math.sin(gt * 9 + i), 0, 0.25 * dark * Math.sin(gt * 7 + i)));
      const walk = smooth(clamp(lt / 1.4));
      mpos(lerp(-1.7, 0.2, walk), 0, lerp(0.7, 1.6, walk), lerp(1.3, 0.3, walk));
      rubbish.visible = lt < 2.6;
      if (between(lt, 2.6, 4.4)) { flyBag.visible = true; const u = (lt - 2.6) / 1.8; flyBag.position.set(0.2 - u * 3.5, 1.2 + u * 3.5, 1.6 - u * 2); flyBag.rotation.set(u * 9, u * 6, 0); }
      const cold = lt > 3.4;
      icicle.visible = cold; icicle.scale.setScalar(clamp((lt - 3.4) / 0.6) + 0.01);
      mango.update(gt, { outfit: 'tee', walk: walk < 1 ? 1 : 0, hop: dark ? 0 : 0.3, eyes: dark ? (cold ? 'half' : 'wide') : 'happy', brow: dark ? 'worry' : 'none', mouth: dark ? 'wobble' : 'w', ears: dark, lean: -0.15 * dark, tremble: dark * 2.4, flap: dark,
        arm: dark ? [{ x: -0.6, z: 0.5 + 0.1 * Math.sin(gt * 13) }, { x: lt < 2.6 ? -1.6 : -0.6, z: 0.5 + 0.3 * Math.sin(gt * 13) }] : [{ x: -0.1, z: 0.3 }, { x: 0.2, z: 0.3 }] });
      L(() => { if (rt < 1.4) { const [x, y] = proj(mango.headPivot, [0.6, 1.4, 0]); pop('♪～', x, y, 60, MINT, rt - 0.3); } });
      L(() => { if (between(rt, 2.6, 3.8)) { const [x, y] = proj(flyBag, [0, 0.4, 0]); pop('我的垃圾！', x, y, 46, INK, rt - 2.7); } });
      L(() => { if (between(rt, 3.9, 5.6)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); bubble('问…题…不…大…', x + 4 * Math.sin(rt * 50), y, 46, rt - 3.9, '#cfeaff'); } });
      L(() => stamp('伏笔回收：9°C', 540, 960, rt - 5.6, SKY, 60, -0.1));
      camPos = [1.0, 2.4, 9.8]; camTgt = [-0.2, 1.5, 0.9];
      break;
    }
    case 'latte': {  // 8. 老板天鹅 vs 我的猫脸 → 定格 → 端走 → No worries...mate...
      env('cafe'); setSky('#f7d7b0', '#fff1dc'); warm.intensity = 2.4; warm.position.set(0.5, 3.5, 2); hemi.color.set('#ffeedd');
      mpos(-0.2, 0, 0.2, 0.15);
      const k = smooth(clamp((lt - 3.6) / 1.8));
      const take = clamp((lt - 6.2) / 2.2);
      jug.visible = between(lt, 2.6, 6.0);
      const slow = between(lt, 2.8, 5.4);
      mango.update(gt, { eyes: lt < 2.6 ? 'normal' : lt < 5.4 ? 'normal' : 'wide', look: lt < 2.6 ? -1 : 0.3, lookY: lt < 2.6 ? 0 : 0.9, brow: slow ? 'angry' : lt > 5.4 ? 'worry' : 'none', mouth: slow ? 'tongue' : lt > 5.4 ? 'wobble' : 'o', pitch: slow ? 0.25 : 0, yaw: lt < 2.6 ? -0.5 : take > 0 ? -0.55 * smooth(take) : 0,
        sweat: lt > 5.4, tremble: lt > 5.4 ? 0.6 : 0, ears: lt > 6.2 ? 0.7 : 0, arm: [{ x: -0.5, z: 0.2 }, { x: jug.visible ? -1.05 : -0.3, z: -0.05, bend: -0.3 }] });
      const walkOff = smooth(clamp((take - 0.3) / 0.7));
      steve.root.position.set(lerp(-1.6, -4.5, walkOff), 0, 0.0); steve.root.rotation.y = walkOff > 0 ? -1.4 : 0.55;
      steve.update(gt, { carry: lt < 2.4 || take > 0, walk: walkOff > 0 && walkOff < 1, talk: between(lt, 6.6, 7.6), nod: lt < 2.4, yaw: 0.2 });
      cup2.root.visible = true; cup2.update(-1, 0); cup2.root.position.set(-1.05, 1.18, 1.0);
      cup.root.visible = true; cup.update(k, slow ? Math.sin(lt * 4) : 0);
      if (take <= 0) cup.root.position.set(0.12, 1.18, 1.05);
      else { steve.arms[1].updateWorldMatrix(true, true); wp.set(0, -0.95, 0.15); steve.arms[1].localToWorld(wp); cup.root.position.set(0.12, 1.18, 1.05).lerp(wp, smooth(clamp(take * 4))); }
      L(() => { if (rt < 2.7) drawLatteInset(cup2, 860, 900, 150, rt - 0.5, '老板：一气呵成', MINT); else drawLatteInset(cup, 860, 900, 150, rt - 2.8, k > 0.5 ? '我：？？？' : '一颗心……'); });
      L(() => { if (between(rt, 3.0, 5.4)) pill('慢动作', 220, 980, 34, INK, '#fff', rt - 3.0); });
      L(() => { if (between(rt, 7.6, 8.8)) { const [x, y] = proj(steve.headG, [0, 1.25, 0]); bubble('Table 3!', x + 60, y, 46, rt - 7.6); } });
      L(() => { if (rt > 8.7) { const [x, y] = proj(mango.headPivot, [0, 1.45, 0]); bubble('No worries… mate…', x, y, 40, rt - 8.7, '#cfd6e6'); } });
      camPos = [-0.6, 3.3, 8.6]; camTgt = [-0.35, 1.65, 0.8];
      break;
    }
    case 'praise': { // 9. 90 度鞠躬 "Sorry!!" → "SO CUTE!!" 咔嚓 → 还弯着腰 "？"
      env('lane'); setSky('#7fbcf2', '#e2f0fb'); sun.position.set(5, 9, 4); laneTables[0].visible = false;
      bunny.root.position.set(-0.75, 0, 2.3); bunny.root.rotation.y = 0.2;
      const up = smooth(clamp((lt - 1.6) / 0.6));
      bunny.update(gt, { phoneUp: lt > 3.4 ? 1 - smooth(clamp((lt - 3.4) / 0.4)) : up, wow: lt > 2.4, yaw: lt > 3.6 ? -0.7 : 0 });
      tableB.visible = true; cup.root.visible = true; cup.root.position.set(-0.6, 0.62, 2.95); cup.update(1, 0); cup.root.rotation.set(0, 0.5, 0);
      const run = smooth(clamp(lt / 1.0)), bowK = lt < 1.0 ? 0 : lt < 3.4 ? smooth(clamp((lt - 1.0) / 0.25)) : 1 - smooth(clamp((lt - 3.4) / 0.6));
      mpos(lerp(-2.6, -1.7, run), 0, lerp(0.7, 1.5, run), 0.75);
      mango.update(gt, { walk: run < 1 ? 1.2 : 0, lean: 1.05 * bowK, eyes: lt > 4.0 ? 'happy' : bowK > 0.5 ? 'closed' : 'wide', brow: lt < 4.0 ? 'worry' : 'none', mouth: lt > 4.0 ? 'smile' : 'o', tailUp: lt > 4.0, pitch: bowK > 0.5 && lt > 3.0 ? -0.6 : 0,
        arm: bowK > 0.5 ? [{ x: 0.2, z: 0.1 }, { x: 0.2, z: 0.1 }] : undefined });
      hearts.forEach((h, i) => { h.visible = lt > 4.0; const u = (lt * 0.45 + i / 12) % 1; h.position.set(-1.5 + Math.sin(i * 2.1) * 0.9 + 0.2 * Math.sin(lt * 2 + i), 1.2 + u * 3, 1.2 + Math.cos(i) * 0.4); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { if (between(rt, 1.1, 2.4)) { const [x, y] = proj(mango.headPivot, [0, 1.0, 0]); bubble('Sorry!!', x - 40, y, 50, rt - 1.1); } });
      L(() => { if (between(rt, 2.5, 3.9)) { const [x, y] = proj(bunny.headG, [0, 1.1, 0]); bubble('SO CUTE!!', x + 60, y, 50, rt - 2.5, '#ffe14a'); } });
      L(() => { if (between(rt, 3.0, 4.0)) { const [x, y] = proj(mango.headPivot, [0, 1.2, 0]); pop('？', x - 60, y, 100, LAV, rt - 3.0); } });
      L(() => { if (rt > 4.2) { const [x, y] = proj(bunny.headG, [0, 1.1, 0]); bubble('thank you~', x + 60, y, 42, rt - 4.2); } });
      L(() => drawLatteInset(cup, 880, 1020, 110, rt - 0.3, '好可爱！'));
      flashAt = 2.3;
      camPos = [1.9, 2.5, 10.6]; camTgt = [-1.2, 1.45, 1.4];
      break;
    }
    case 'dusk': {   // 10. 可颂 → 帖子 → 30 杯 → 可颂掉地上 → 定格
      env('lane'); setSky('#f08c7a', '#ffd0a0'); hemi.color.set('#ffd6b8'); hemi.groundColor.set('#8a5a7a'); hemi.intensity = 1.2; sun.color.set('#ffa070'); sun.intensity = 1.5; sun.position.set(6, 4, 3);
      bulbs.forEach((b, i) => b.material.color.set((Math.floor(gt * 2) + i) % 5 ? '#ffe2a0' : '#fff6d8')); bloom.strength = 0.22;
      mpos(-0.2, 0.32, 1.4, -0.35); crate.visible = true; cup.update(1, 0); cup.root.visible = false;   // 帖子里的照片 = 猫脸拉花
      const give = smooth(clamp((lt - 1.4) / 1.0)), got = lt > 2.4, shock = lt > 5.8;
      mango.update(gt, { sit: true, eyes: shock ? (lt > 6.6 ? 'spiral' : 'wide') : got ? 'happy' : 'half', brow: shock ? 'up' : got ? 'none' : 'flat', mouth: shock ? 'o' : got ? 'smile' : 'flat', yaw: shock ? -0.2 : got ? -0.45 : 0.1, pitch: got ? -0.15 : 0.15, look: -1, wrinkly: true, ears: shock ? 0.8 : 0, puff: shock ? 0.5 : 0,
        arm: shock ? [{ x: -0.3, z: 1.2 }, { x: -0.3, z: 1.2 }] : got ? [{ x: -1.0, z: 0.4 }, { x: -1.0, z: 0.4 }] : [{ x: -0.7, z: 0.35 }, { x: -0.7, z: 0.35 }] });
      { const w_ = smooth(clamp(lt / 1.4)); steve.root.position.set(lerp(-2.9, -1.55, w_), 0, lerp(0.7, 1.05, w_)); steve.root.rotation.y = lerp(1.57, 1.25, w_); }
      steve.update(gt, { walk: lt < 1.4, give: got ? 0 : give, carry: between(lt, 4.0, 9), talk: between(lt, 2.6, 4.0), nod: between(lt, 2.6, 3.4) });
      bag.visible = true;
      if (!got) { steve.arms[1].updateWorldMatrix(true, true); wp.set(0, -0.95, 0.1); steve.arms[1].localToWorld(wp); bag.position.copy(wp); bag.position.y -= 0.2; }
      else { mango.torsoG.updateWorldMatrix(true, false); wp.set(0, 0.1, 0.55); mango.torsoG.localToWorld(wp); bag.position.copy(wp); if (shock) { const f = bounce(clamp((lt - 5.8) / 0.5)); bag.position.set(wp.x + 0.3, lerp(wp.y, 0, f), wp.z + 0.4); } }
      bag.rotation.set(0, 0.6, shock ? 1.2 : 0);
      L(() => { if (rt < 2.6) { const [x, y] = proj(mango.paws[0], [0, 0, 0]); pill('爪子：泡皱了', clamp(x - 40, 220, 860), y + 90, 36, LAV, '#fff', rt - 0.6); } });
      L(() => { if (between(rt, 2.6, 4.2)) { const [x, y] = proj(steve.headG, [0, 1.25, 0]); bubble('Good job, mate.', x, y, 42, rt - 2.6, '#ffe14a'); } });
      L(() => { if (rt > 4.2) { ctx.save(); ctx.translate(880, 900); ctx.scale(0.8, 0.8); postCard(rt - 4.2, 0, 0); ctx.restore(); } });
      L(() => { if (between(rt, 5.9, 6.6)) { const [x, y] = proj(mango.headPivot, [0, 1.5, 0]); pop('！？', x - 60, y, 100, PINK, rt - 5.9); } });
      camPos = [0.6, 2.3, 10.4]; camTgt = [-0.85, 1.35, 1.1];
      break;
    }
    case 'call': {   // 11. 一次刷卡成功 → 妈妈视频 → "问题不大！" + 实际情况便利贴
      env('tram'); setSky('#1d1a46', '#4a3a78'); outsidePlane.material.map = outsideNight; outsideNight.offset.x = lt * 0.06;
      hemi.color.set('#ffe9c8'); hemi.groundColor.set('#4a3a78'); hemi.intensity = 1.1; sun.intensity = 0.8; sun.color.set('#ffd9a0'); sun.position.set(2, 8, 6);
      warm.intensity = 2.5; warm.position.set(0.5, 3.8, 1.5); bloom.strength = 0.18;
      straps.forEach((s, i) => s.rotation.z = 0.1 * Math.sin(gt * 2.0 + i * 0.4));
      tram.position.y = 0.02 * Math.sin(gt * 11);
      const tapP = clamp((lt - 0.3) / 0.8), tapped = lt > 0.8;
      readerLight.material.color.set(tapped && lt < 2.4 ? '#4ee07a' : '#555');
      mpos(0.9, 0.5, -0.75, -0.25);
      card.visible = lt < 1.6; phoneM.visible = lt > 1.8;
      const callUp = smooth(clamp((lt - 1.8) / 0.5)), grin = lt > 4.0;
      mango.update(gt, { sit: true, outfit: 'tee', tote: true, eyes: grin ? 'happy' : lt < 1.6 ? 'normal' : 'half', sparkle: grin, brow: grin ? 'none' : 'flat', mouth: grin ? 'w' : 'flat', yaw: lt < 1.6 ? -0.5 : -0.1, pitch: 0.1, look: lt < 1.6 ? 1 : 0, hop: grin ? 0.15 : 0,
        arm: [{ x: lerp(-0.4, -1.6, callUp), z: lerp(0.3, 0.05, callUp), bend: -0.5 * callUp }, { x: lt < 1.6 ? -1.2 * Math.sin(Math.PI * tapP) - 0.2 : grin ? -1.4 : -0.5, z: lt < 1.6 ? -0.6 * Math.sin(Math.PI * tapP) : grin ? 0.4 : 0.3, bend: grin ? -1.2 : 0 }] });
      petals.visible = false;
      L(() => { if (between(rt, 0.8, 2.2)) { const [x, y] = proj(reader, [0, 0.5, 0]); pop('嘀', x, y, 60, MINT, rt - 0.8); pill('这次一次就刷上了', 540, 1110, 36, MINT, '#fff', rt - 1.0); } });
      L(() => drawCall(lt, rt - 2.1));
      L(() => { if (between(rt, 2.6, 4.0)) bubble('累不累呀？', 640, 700, 42, rt - 2.6); });
      L(() => { if (rt > 4.0) { const [x, y] = proj(mango.headPivot, [0, 1.45, 0]); bubble('问题不大！', x - 40, y, 52, rt - 4.0, '#ffe14a'); } });
      L(() => { ctx.save(); ctx.translate(190, 1010); ctx.scale(0.75, 0.75); realityNote(rt - 5.0, 0, 0); ctx.restore(); });
      camPos = [0.5, 2.1, 7.0]; camTgt = [0.5, 1.6, -0.7];
      break;
    }
    case 'end': {    // 12. 打哈欠 → 睡着 → 渐暗 → 片尾卡 → 黑暗里睁眼
      env('tram'); setSky('#1d1a46', '#4a3a78'); outsidePlane.material.map = outsideNight; outsideNight.offset.x = 0.6 + lt * 0.05;
      hemi.color.set('#ffe0c0'); hemi.groundColor.set('#3a2c68'); hemi.intensity = 0.9; sun.intensity = 0.6; sun.color.set('#ffd9a0'); sun.position.set(2, 8, 6);
      warm.intensity = 2.0; warm.position.set(0.3, 3.6, 1.2); bloom.strength = 0.2;
      tram.position.y = 0.015 * Math.sin(gt * 11);
      straps.forEach((s, i) => s.rotation.z = 0.08 * Math.sin(gt * 1.8 + i * 0.4));
      mpos(0.1, 0.5, -0.75, 0.35);
      const yawn = between(lt, 0.6, 2.0), rub = between(lt, 2.2, 3.2);
      mango.update(gt, { sit: true, outfit: 'tee', tote: true, eyes: yawn ? 'closed' : (lt > 3.2 ? 'closed' : 'half'), brow: 'flat', mouth: yawn ? 'yawn' : 'w', yaw: 0.6, tilt: lt > 3.2 ? 0.35 : 0.1, pitch: 0.1,
        arm: yawn ? [{ x: -2.2, z: 0.2 }, { x: -0.6, z: 0.3 }] : rub ? [{ x: -1.0, z: 0.5 + 0.15 * Math.sin(lt * 14) }, { x: -1.0, z: 0.5 - 0.15 * Math.sin(lt * 14) }] : [{ x: -0.7, z: 0.35 }, { x: -0.7, z: 0.35 }] });
      bag.visible = true; mango.torsoG.updateWorldMatrix(true, false); wp.set(0, 0.0, 0.6); mango.torsoG.localToWorld(wp); bag.position.copy(wp); bag.rotation.set(0, 0.3, 0);
      petals.visible = false;
      L(() => { if (yawn) { const [x, y] = proj(mango.headPivot, [0.6, 1.4, 0]); pop('哈～欠', x, y, 54, LAV, rt - 0.8); } });
      L(() => { if (between(rt, 3.4, 4.6)) { const [x, y] = proj(mango.headPivot, [0.5, 1.4, 0]); pop('Zzz', x, y - 20 * (rt - 3.4), 54, '#ffffff', rt - 3.4); } });
      camPos = [-0.4, 2.15, 5.0]; camTgt = [0.1, 1.85, -0.8];
      break;
    }
  }
  return { camPos, camTgt, push };
}

const SHAKE = { storm: 0.05, order: 0.015 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, rt = gt - STARTS[i];
  // 定格: 画面时间停住, 之后接着走
  let lt = rt, fz = 0;
  if (sc.freeze) { const [f0, fl] = sc.freeze; if (rt >= f0 && rt < f0 + fl) { lt = f0; fz = rt - f0; } else if (rt >= f0 + fl) lt = rt - fl; }
  const frozen = sc.freeze && rt >= sc.freeze[0] && rt < sc.freeze[0] + sc.freeze[1];
  const gtA = STARTS[i] + lt;
  labels = []; flashAt = -1;
  const { camPos, camTgt, push } = setup(name, lt, dur, gtA, rt);
  // 镜头: 切场景冲进去再回弹 + 慢推 + 手持晃动 + 震屏; 定格时再快速推近
  let k = push ? 1 - 0.07 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) : 1;
  if (frozen) k *= 1 - 0.16 * back(fz / 0.3);
  const sh = (SHAKE[name] || 0) * (frozen ? 0 : 1);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(k));
  const hand = frozen ? 0 : push ? 1 : 0.3;
  pos.x += hand * 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  if (!frozen && (name === 'tram' || name === 'call' || name === 'end')) camera.rotation.z += 0.006 * Math.sin(gt * 2.3);
  sparkle.material.uniforms.uTime.value = gtA; petals.material.uniforms.uTime.value = gtA;
  sparkle.position.copy(new THREE.Vector3(...camTgt)).setY(0); petals.position.copy(sparkle.position);
  composer.render();
  if (frozen) { ctx.filter = 'saturate(0.45) contrast(1.08)'; }
  ctx.drawImage(renderer.domElement, 0, 0); ctx.filter = 'none';
  if (frozen) {   // 定格: 暗角 + 画面边框
    const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  labels.forEach(f => f());
  if (frozen) stamp(sc.freeze[2], 540, 960, fz - 0.15, sc.freeze[3], 72);
  // 结尾: 渐暗 + 片尾卡 + 黑暗里睁眼
  if (name === 'end') {
    const d = clamp((rt - 4.2) / 0.8);
    ctx.fillStyle = `rgba(20,14,36,${0.96 * d})`; ctx.fillRect(0, 0, W, H);
    if (rt > 4.8) {
      const a = back((rt - 4.8) / 0.5);
      ctx.save(); ctx.translate(540, 640); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
      txt('墨尔本打工猫  第1集', 0, -62, 64, INK); txt('完', 0, 30, 54, ORANGE);
      txt('下集：周日早班，全店只有我一只猫', 0, 104, 40, '#8a5a7a');
      ctx.restore();
    }
    if (rt > 6.5) {   // 两只方眼睛 "唰" 地睁开
      const o = clamp((rt - 6.5) / 0.12);
      for (const ex of [440, 640]) {
        const hh = 150 * o; ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 62, 980 - hh / 2, 124, hh);
        ctx.fillStyle = '#1b1218'; if (o > 0.6) { ctx.fillRect(ex - 30, 990 - 40, 60, 80); ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 24, 956, 20, 20); }
      }
      pop('30 杯……', 540, 1150, 54, PINK, rt - 6.8);
    }
  }
  if (name !== 'end' || rt < 4.2) { drawHUD(sc, rt); drawScreenText(sc, rt); }
  drawCaption(sc, rt);
  drawDanmaku(gt);
  if (flashAt >= 0 && rt > flashAt && rt < flashAt + 0.35) { ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - (rt - flashAt) / 0.35)})`; ctx.fillRect(0, 0, W, H); }
  if (flashAt >= 0 && rt > flashAt && rt < flashAt + 1.5) pop('咔嚓！', 760, 1040, 54, SKY, rt - flashAt);
  if (rt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - rt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.5) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.5) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.96);
};
// 封面: 专门摆的一张 (不是成片截图). 标题和猫脸都放在中间 1080x810 带里, 3:4 和 4:3 裁切都不丢
window.renderCover = (kind = '9x16', o = {}) => {
  labels = []; flashAt = -1;
  setup('hook', 2.6, 5, 2.6, 2.6);
  mango.update(2.6, { eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, ears: 0.5, yaw: 0.12, tilt: -0.08, arm: [{ x: -0.4, z: 0.2 }, { x: -1.05, z: -0.05, bend: -0.3 }] });
  cup.update(1, 0.25);
  const cp = o.cam || [0.3, 2.35, 8.2], ct = o.tgt || [0.12, 2.1, 0.5];
  camera.position.set(...cp); camera.lookAt(...ct);
  sparkle.material.uniforms.uTime.value = 3; petals.material.uniforms.uTime.value = 3;
  sparkle.position.set(ct[0], 0, ct[2]); petals.position.copy(sparkle.position);
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 上下压一点暗角, 让字更跳
  let g = ctx.createLinearGradient(0, 480, 0, 900); g.addColorStop(0, 'rgba(66,38,63,0)'); g.addColorStop(0.5, 'rgba(66,38,63,0.28)'); g.addColorStop(1, 'rgba(66,38,63,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 480, W, 420);
  pill('猫咪芒果视频 · 第一集', 540, 330, 50, PINK, '#fff', 1);
  txt('上班第一天', 540, 618, 112, '#ffffff', INK, 22);
  txt('问题不大？', 540, 780, 168, '#ffe14a', INK, 28);
  drawLatteInset(cup, 860, 1130, 135, 1, '这是……我？');
  stamp('问题很大', 250, 1300, 1, '#e8455f', 66, -0.16);
  pill('上班第 47 分钟', 540, 1560, 46, INK, '#fff', 1);
  if (kind === '3x4') { const c = document.createElement('canvas'); c.width = 1080; c.height = 1440; c.getContext('2d').drawImage(out, 0, 240, 1080, 1440, 0, 0, 1080, 1440); return c.toDataURL('image/jpeg', 0.95); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
