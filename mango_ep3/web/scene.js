// 《墨尔本打工猫 第三集：周六看房》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './util.js';
import { makeMango, makeBunny, makeSteve } from './chars.js';
import { CATS, makeCat, makeRagdoll, makeShorthair, makeCockatoo } from './chars3.js';

const W = 1080, H = 1920;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字 (字符串, 或 [[出现时间, 文字]]), cap 字幕 [[出现时间, 中文, 英文]],
// freeze [开始, 时长, 盖章字, 颜色, 盖章 y]
const RED = '#e8455f', INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';
const SCENES = [
  { dur: 6, name: 'hook', scr: '周六 10:00 看房', freeze: [4.4, 1.4, '排队：81 号', RED, 1130],
    cap: [[0.15, '一间一居室，\n门口排了八十只猫。', 'A one-bedroom flat. Eighty cats at the door.'], [3.2, '我是第八十一只。', "I'm number eighty-one."]] },
  { dur: 8, name: 'box', scr: '现住址：客厅·纸箱', freeze: [6.4, 1.5, '不是这种喜欢', RED, 1130],
    cap: [[0.2, '我现在住客厅。', 'Right now, I live in a living room.'], [1.9, '准确地说，住客厅里的一个纸箱。', 'To be precise: in a cardboard box in a living room.'], [4.5, '猫是喜欢纸箱，', 'Yes, cats like boxes.'], [6.0, '但不是这种喜欢。', 'Just not like this.']] },
  { dur: 8, name: 'folder', scr: '对手：文件夹带目录', freeze: [6.3, 1.5, '我的材料：1 张', '#468cd6', 1130],
    cap: [[0.2, '前面那只布偶猫，带了一整本文件夹，', 'The ragdoll ahead of me brought a whole binder.'], [2.6, '还有目录。', 'With a table of contents.'], [4.0, '我只带了一张纸，', 'I brought one sheet of paper.'], [5.6, '叠了四折。', 'Folded into quarters.']] },
  { dur: 8, name: 'bird', scr: '中介：一只鸟', freeze: [6.3, 1.5, '中介，请保持冷静', RED, 1130],
    cap: [[0.2, '中介是一只凤头鹦鹉。', 'The agent is a cockatoo.'], [2.3, '八十只猫同时盯着他看，', 'Eighty cats stared at him. All at once.'], [4.2, '他把登记表举得很高很高。', 'He held the clipboard up very, very high.']] },
  { dur: 10, name: 'cupboard', scr: '看房第一步：钻柜子', freeze: [8.2, 1.5, '尺寸：刚刚好', MINT, 1130],
    cap: [[0.2, '一进门，所有猫干的第一件事都一样：', 'Once inside, every cat does the same first thing:'], [2.3, '钻柜子。', 'climb into the cupboards.'], [3.7, '三十秒，每个柜子里都有一只猫。', 'Thirty seconds later, one cat per cupboard.'], [7.3, '我在洗碗机里。', "I'm in the dishwasher."]] },
  { dur: 7, name: 'sun', scr: '看房第二步：抢阳光', freeze: [5.2, 1.5, '阳光：已满', ORANGE, 1130],
    cap: [[0.2, '窗边有一块阳光，我一眼就看中了。', 'A patch of sun by the window. Love at first sight.'], [2.7, '等我挤过去，', 'By the time I squeezed through,'], [4.0, '上面已经躺了二十只猫。', 'twenty cats were already lying in it.']] },
  { dur: 10, name: 'bribe', scr: [[0.25, '戴金链子的英短'], [4.4, '维州规定：租金按广告价\n不收加价']], freeze: [8.3, 1.5, '鱼干：退回', '#468cd6', 1130],
    cap: [[0.2, '一只戴金链子的英短小声说：', 'A British shorthair in a gold chain whispered:'], [2.0, '我每周多给两条鱼干。', '"I\'ll pay two extra dried fish a week."'], [4.3, '鹦鹉摇摇头：维州不让加价，', 'The cockatoo shook his head: no bidding in Victoria.'], [6.6, '广告写多少就是多少。', 'The advertised rent is the rent.']] },
  { dur: 10, name: 'bank', scr: '银行流水：消费明细可以遮掉', freeze: [8.2, 1.5, '这条，必须遮掉', RED, 985],
    cap: [[0.2, '晚上填申请，要交银行流水。', 'That night: the application. They want bank statements.'], [2.5, '还好规定说，消费明细可以遮掉。', "Luckily, you're allowed to black out your spending."], [5.2, '不然中介就知道，', 'Or the agent would find out'], [6.6, '我上个月买了三十个罐头。', 'I bought thirty cans of cat food last month.']] },
  { dur: 10, name: 'ref', scrY: 96, scr: [[0.25, '推荐人：Steve（老板）'], [5.8, '']],
    cap: [[0.2, '推荐人一栏，我填了 Steve。', 'For my reference, I put Steve.'], [2.6, "他说 You'll be right, mate\n（放心，没问题的）", 'He said: "You\'ll be right, mate."'], [5.5, '然后在推荐信里写：', 'Then he wrote in the letter:'], [7.0, '这只猫周日一个人能开整家店。', '"This cat can run the whole shop alone on a Sunday."']] },
  { dur: 5, name: 'mail', scr: '3 天后',
    cap: [[0.2, '等了三天，邮件终于来了。', 'Three days later, the email finally came.'], [2.6, '我深吸一口气，点开。', 'I took a deep breath and tapped.']] },
  { dur: 7, name: 'unfort', scr: '',
    cap: [[0.7, '第一个词是 Unfortunately\n（很遗憾）。', 'The first word was "Unfortunately".'], [3.3, '我英语不好，', "My English isn't great."], [4.7, '但这个词，我认识。', 'But I know that word.']] },
  { dur: 10, name: 'end', scr: '',
    cap: [[0.3, '问题不大。', 'No big deal.'], [2.3, '纸箱，也算一居室。', 'A box is a one-bedroom too.'], [4.4, '', '']] },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: +(new URLSearchParams(location.search).get('aa') || 0) }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95); composer.addPass(bloom); bloom.setSize(W / 2, H / 2);   // 泛光很弱, 小尺寸算就够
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
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.setScalar(+(new URLSearchParams(location.search).get('sm') || 4096));
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const amb = new THREE.AmbientLight('#ffffff', +(new URLSearchParams(location.search).get('amb') || 0.62)); scene.add(amb);   // 代替非金属的环境反射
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

// ------------------------------------------------------------------ 咖啡店里 (镜头 9: Steve 那边)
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

// ------------------------------------------------------------------ 街道 + 公寓门 (镜头 1 / 3 / 4 / 封面). 门在 z=0, 队伍沿 +z 排到街角再往 +x 拐
const street = new THREE.Group(); scene.add(street); let door, tram;
const label = (w, h, pw, ph, draw, o = {}) => { const m = plane(pw, ph, std('#ffffff', { map: canvasTex(w, h, draw), roughness: 0.9, ...o })); m.castShadow = false; return m; };
const zh = (g, s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
{
  const pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9cfd0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bfb2b8'; g.lineWidth = 4; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } });
  pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(30, 30);
  const fl = plane(90, 90, std('#ffffff', { map: pave })); fl.rotation.x = -Math.PI / 2; fl.position.set(10, 0, 20); street.add(fl);
  const road = plane(80, 6.5, std('#8b8fa0')); road.rotation.x = -Math.PI / 2; road.position.set(20, 0.01, 32.5); street.add(road);
  for (let i = 0; i < 20; i++) { const d = plane(1.6, 0.14, std('#ffffff')); d.rotation.x = -Math.PI / 2; d.position.set(-14 + i * 3.4, 0.02, 32.5); street.add(d); }
  // 维多利亚式联排小楼: 铁花阳台
  const COL = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'];
  const facT = COL.map((c, k) => canvasTex(200, 270, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < h; y += 18) g.fillRect(0, y, w, 2);
    const win = (x, y, a, b) => { g.fillStyle = '#fffaf0'; g.fillRect(x - 6, y - 6, a + 12, b + 12); g.fillStyle = k % 2 ? '#5f8fc4' : '#6b7fb5'; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x, y + b * 0.6); g.lineTo(x + a * 0.7, y); g.lineTo(x + a, y); g.lineTo(x, y + b); g.fill(); g.fillStyle = '#fffaf0'; g.fillRect(x + a / 2 - 2, y, 4, b); g.fillRect(x, y + b / 2 - 2, a, 4); };
    win(26, 40, 52, 72); win(122, 40, 52, 72); win(26, 178, 62, 66); g.fillStyle = '#fffaf0'; g.fillRect(114, 164, 66, 106); g.fillStyle = ['#2f6f5e', '#e2574c', '#3f5da3', '#8464c4', '#e8588a', '#3f7fd0'][k]; g.fillRect(121, 171, 52, 99); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(163, 222, 4, 0, 7); g.fill();
    g.fillStyle = '#fffaf0'; g.fillRect(0, 132, w, 10); g.strokeStyle = '#fffaf0'; g.lineWidth = 3; for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x, 146, 7, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(x, 112); g.lineTo(x, 132); g.stroke(); } g.fillRect(0, 108, w, 5); g.fillRect(0, 0, w, 12); }));
  const house = (x, z, ry, i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const hh = 7.4 + (i % 3) * 0.3; const b = box(5.2, hh, 3, COL[i % 6], 0.04); b.position.set(0, hh / 2, -1.52); g.add(b); const f = plane(5.2, 7, std('#ffffff', { map: facT[i % 6] })); f.position.set(0, 3.5, 0.0); g.add(f);
    const p = box(5.3, 0.5, 0.5, '#fffaf0', 0.05); p.position.set(0, hh + 0.1, 0); g.add(p); const a = box(1.6, 0.7, 0.4, '#fffaf0', 0.15); a.position.set(0, hh + 0.55, 0); g.add(a); const bal = box(5.2, 0.12, 0.9, '#fffaf0', 0.03); bal.position.set(0, 3.55, 0.4); g.add(bal); street.add(g); };
  for (let i = 0; i < 7; i++) house(-5.2, 3.2 + i * 5.3, Math.PI / 2, i);
  for (let i = 0; i < 3; i++) house(5.4, 3.2 + i * 5.3, -Math.PI / 2, i + 3);
  for (let i = 0; i < 9; i++) house(8.1 + i * 5.3, 19.2, 0, i + 1); for (let i = 0; i < 12; i++) house(-10 + i * 5.3, 40, Math.PI, i + 2);
  for (const [x, z] of [[-2.7, 9], [3.0, 14], [-2.7, 20], [8, 21.4], [15.5, 21.4], [26, 21.4], [6, 28], [30, 28]]) { const tr = box(0.24, 2.2, 0.24, '#a8744a', 0.05); tr.position.set(x, 1.1, z); street.add(tr); for (const [dx, dy, dz, s] of [[0, 2.9, 0, 1.5], [0.4, 3.6, 0.2, 1.1], [-0.45, 3.4, -0.2, 1.0]]) { const l = box(s, s, s, dy > 3.5 ? '#8fd06f' : '#6fbf62', 0.22); l.position.set(x + dx, dy, z + dz); street.add(l); } }
  // 电车
  tram = new THREE.Group(); street.add(tram); { const b = box(9, 2.6, 2.2, '#2f8f5e', 0.2); b.position.y = 1.75; tram.add(b); const s = box(9.04, 0.7, 2.24, '#ffd23a', 0.1); s.position.y = 1.0; tram.add(s); for (let i = 0; i < 6; i++) { const w_ = box(1.1, 0.9, 2.26, '#cfeaff', 0.06); w_.position.set(-3.6 + i * 1.44, 2.2, 0); tram.add(w_); } }
  // 公寓楼正面 (两面都看得到) + 门 + 台阶
  const wallM = std('#f0a98c'); for (const [w, h, x, y] of [[4.2, 9, -3.0, 4.5], [4.2, 9, 3.0, 4.5], [1.8, 5.6, 0, 6.2]]) { const b = mesh(new THREE.BoxGeometry(w, h, 0.4), wallM); b.position.set(x, y, 0); street.add(b); }
  for (const [w, h, x, y] of [[0.16, 3.5, -0.94, 1.72], [0.16, 3.5, 0.94, 1.72], [2.04, 0.18, 0, 3.46]]) { const f = box(w, h, 0.56, '#fffaf0', 0.03); f.position.set(x, y, 0); street.add(f); }
  door = new THREE.Group(); door.position.set(0.86, 0, 0.1); street.add(door); { const d = box(1.7, 3.3, 0.1, '#2f8f7e', 0.03); d.position.set(-0.85, 1.7, 0); door.add(d); for (const y of [0.9, 2.4]) { const p = box(1.2, 1.1, 0.14, '#27796b', 0.04); p.position.set(-0.85, y, 0); door.add(p); } const k = mesh(new THREE.SphereGeometry(0.09, 12, 10), std('#f2c230', { metalness: 0.5, roughness: 0.3 })); k.position.set(-1.55, 1.6, -0.12); door.add(k); const k2 = k.clone(); k2.position.z = 0.12; door.add(k2); }
  const sg = label(300, 150, 1.5, 0.75, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 300, 150); g.fillStyle = '#e2574c'; g.fillRect(0, 0, 300, 52); zh(g, 'FOR LEASE', 150, 39, 36, '#fff'); zh(g, '出租 · 一居室', 150, 112, 40, INK); }); sg.position.set(-2.2, 2.7, 0.22); street.add(sg);
  const nm = label(120, 80, 0.6, 0.4, g => { g.fillStyle = '#2f4a86'; g.fillRect(0, 0, 120, 80); zh(g, '8 号', 60, 54, 42, '#fff'); }); nm.position.set(1.55, 2.6, 0.22); street.add(nm);
  const inF = plane(6, 6, std('#d9a77a')); inF.rotation.x = -Math.PI / 2; inF.position.set(0, 0.015, -3); street.add(inF);
  const step = box(2.6, 0.5, 1.7, '#e3d6d2', 0.06); step.position.set(0, 0.25, 1.05); step.name = 'step'; street.add(step); street.userData.step = step;
}
// 80 只猫 (合并网格). 其中镜头 5/6 借用前 20 只
const crowd = []; { for (let i = 0; i < 80; i++) { const c = makeCat(CATS[(i * 7 + (i / 10 | 0) * 3) % 10], i); scene.add(c.root); crowd.push(c); } }
const cR = crowd.map((_, i) => { const r = rng(i * 97 + 13); r(); return [r(), r(), r(), r()]; });
function queueP(i) { const s = i * 0.56, side = i % 2 ? 0.5 : -0.5, L1 = 21.5;   // 两列并排, 过街角拐弯
  if (s < L1) return [side * 1.05 + 0.18 * Math.sin(i * 2.3), 2.3 + s, 0]; const u = s - L1; return [side * -0.6 + 0.9 + u, 24.2 + side * 1.05 + 0.15 * Math.sin(i * 1.7), 1]; }
const TAIL = [25.6, 24.3];   // 芒果: 第 81 只

// ------------------------------------------------------------------ 合租屋客厅 + 纸箱 (镜头 2 / 8 / 9 / 10 / 11 / 12)
const living = new THREE.Group(); scene.add(living); let lWin, lamp; const flaps = {}; const carton = new THREE.Group(); living.add(carton);
const BW = 2.0, BD = 1.7, BH = 1.05;
{
  const wd = canvasTex(256, 256, (g, w, h) => { const r = rng(6); for (let y = 0; y < 8; y++) { g.fillStyle = `hsl(${24 + r() * 5},${50 + r() * 8}%,${58 + r() * 6}%)`; g.fillRect(0, y * 32, w, 31); g.fillStyle = 'rgba(110,60,30,0.4)'; g.fillRect(0, y * 32 + 30, w, 2); g.fillRect(r() * 240, y * 32, 2, 32); } }); wd.wrapS = wd.wrapT = THREE.RepeatWrapping; wd.repeat.set(4, 4);
  living.userData.wood = wd; const fl = plane(16, 16, std('#ffffff', { map: wd })); fl.rotation.x = -Math.PI / 2; living.add(fl);
  const wall = plane(16, 9, std('#c9b2ea')); wall.position.set(0, 4.5, -3.2); living.add(wall); const sk = box(16, 0.3, 0.1, '#fff6ee', 0.02); sk.position.set(0, 0.15, -3.15); living.add(sk);
  const rug = mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.05, 40), std('#ffb7c9')); rug.position.set(0, 0.03, 0.2); living.add(rug); const rug2 = mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 40), std('#ffe0ea')); rug2.position.set(0, 0.032, 0.2); living.add(rug2);
  // 沙发
  const sf = std('#4fae9a'), sg = new THREE.Group(); sg.position.set(-1.9, 0, -2.0); living.add(sg); for (const [w, h, d, x, y, z] of [[3.2, 0.7, 1.4, 0, 0.45, 0], [3.2, 1.2, 0.5, 0, 1.2, -0.55], [0.5, 1.1, 1.4, -1.6, 0.7, 0], [0.5, 1.1, 1.4, 1.6, 0.7, 0]]) { const b = box(w, h, d, sf, 0.16); b.position.set(x, y, z); sg.add(b); } for (const [x, c, r] of [[-0.8, '#ffd23a', 0.2], [0.7, '#ff8aa8', -0.25]]) { const p = box(0.8, 0.7, 0.3, c, 0.12); p.position.set(x, 1.1, -0.12); p.rotation.set(-0.25, 0, r); sg.add(p); }
  // 窗
  const view = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8cc8ff'); gr.addColorStop(1, '#ffe9c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(3); for (let x = 0; x < w; x += 32) { g.fillStyle = ['#f6a3b8', '#a8c3f2', '#f9d47e', '#9ad6b2'][x / 32 % 4 | 0]; const bh = 60 + r() * 110; g.fillRect(x, h - bh, 30, bh); g.fillStyle = '#fff6d0'; for (let y = h - bh + 10; y < h; y += 20) { g.fillRect(x + 6, y, 6, 9); g.fillRect(x + 18, y, 6, 9); } } });
  lWin = basic(view); const win = plane(2.0, 1.9, lWin); win.position.set(1.5, 4.0, -3.17); living.add(win); for (const [w, h, x, y] of [[2.24, 0.14, 1.5, 5.0], [2.24, 0.14, 1.5, 3.0], [0.14, 2.1, 0.45, 4.0], [0.14, 2.1, 2.55, 4.0], [0.08, 1.9, 1.5, 4.0]]) { const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.12); living.add(f); }
  // 落地灯 / 晾衣架 / 杂物
  lamp = new THREE.Group(); lamp.position.set(2.3, 0, -1.9); living.add(lamp); { const p = box(0.07, 2.7, 0.07, '#6b4a3a', 0.02); p.position.y = 1.35; lamp.add(p); const bs = mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.08, 24), std('#6b4a3a')); bs.position.y = 0.04; lamp.add(bs); const sh = mesh(new THREE.CylinderGeometry(0.32, 0.55, 0.62, 28, 1, true), std('#ffd98a', { side: THREE.DoubleSide, emissive: '#ffb84a', emissiveIntensity: 0.5 }), false); sh.position.y = 2.75; lamp.add(sh); lamp.userData.sh = sh; }
  const rack = new THREE.Group(); rack.position.set(-2.6, 0, 0.1); living.add(rack); living.userData.socks = []; for (const x of [-0.7, 0.7]) { const p = box(0.06, 2.4, 0.06, '#e8ecf4', 0.02); p.position.set(0, 1.2, x); rack.add(p); } const rb_ = box(0.06, 0.06, 1.6, '#e8ecf4', 0.02); rb_.position.y = 2.4; rack.add(rb_); ['#ff8aa8', '#8fc6f0', '#ffe14a', '#9ad6b2'].forEach((c, i) => { const s = new THREE.Group(); s.position.set(0, 2.38, -0.5 + i * 0.34); const a = box(0.1, 0.6, 0.22, c, 0.04); a.position.y = -0.3; const f = box(0.1, 0.18, 0.36, c, 0.05); f.position.set(0, -0.58, 0.07); s.add(a, f); rack.add(s); living.userData.socks.push(s); });
  for (const [x, z, c, r] of [[2.7, 0.5, '#ff9a4c', 0.3], [2.5, 0.55, '#8fc6f0', -0.2]]) { const b = box(0.7, 0.5, 0.6, c, 0.05); b.position.set(x, c === '#ff9a4c' ? 0.25 : 0.72, z); b.rotation.y = r; living.add(b); }
  const po = label(180, 240, 1.2, 1.6, g => { g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 180, 240); g.fillStyle = '#e2574c'; g.fillRect(0, 0, 180, 50); zh(g, '室友公约', 90, 36, 32, '#fff'); ['1. 洗碗', '2. 洗碗', '3. 别睡纸箱', '   （芒果除外）'].forEach((s, i) => zh(g, s, 18, 92 + i * 38, 22, INK, 'left')); }); po.position.set(-1.6, 3.9, -3.15); living.add(po);
  // 纸箱: 四面 + 四片盖子
  const cd = std('#e2bd8c'), cd2 = std('#d2a670'); const wl = (w, h, d, x, y, z) => { const b = box(w, h, d, cd, 0.015); b.position.set(x, y, z); carton.add(b); };
  wl(BW, BH, 0.06, 0, BH / 2, BD / 2); wl(BW, BH, 0.06, 0, BH / 2, -BD / 2); wl(0.06, BH, BD, -BW / 2, BH / 2, 0); wl(0.06, BH, BD, BW / 2, BH / 2, 0);
  const tag = label(300, 150, 1.7, 0.85, g => { g.clearRect(0, 0, 300, 150); g.save(); g.translate(150, 75); g.rotate(-0.03); zh(g, '一居室', 0, 32, 88, '#2a1c2e'); g.restore(); }, { transparent: true }); tag.position.set(0, 0.52, BD / 2 + 0.035); carton.add(tag);
  const fp = (n, w, d, px, pz, ox, oz) => { const p = new THREE.Group(); p.position.set(px, BH, pz); const b = box(w, 0.04, d, cd2, 0.012); b.position.set(ox, 0, oz); p.add(b); carton.add(p); flaps[n] = p; };
  fp('f', BW - 0.04, BD / 2, 0, BD / 2, 0, BD / 4); fp('b', BW - 0.04, BD / 2, 0, -BD / 2, 0, -BD / 4); fp('l', BW / 2 - 0.1, BD - 0.1, -BW / 2, 0, -BW / 4, 0); fp('r', BW / 2 - 0.1, BD - 0.1, BW / 2, 0, BW / 4, 0);
}
// k 0 = 敞开耷拉, 1 = 合上
function setFlaps(f = 0, b = 0, l = 0, r = 0, t = 0) { const w = 0.03 * Math.sin(t * 1.7); flaps.f.rotation.x = lerp(1.25, -Math.PI - 0.0, f) + w * (1 - f); flaps.b.rotation.x = lerp(-0.95, Math.PI, b) - w * (1 - b); flaps.l.rotation.z = lerp(0.85, -Math.PI - 0.02, l) + w * (1 - l); flaps.r.rotation.z = lerp(-0.85, Math.PI + 0.02, r) - w * (1 - r); flaps.f.position.y = BH + 0.05; flaps.b.position.y = BH + 0.045; }
// 室友的腿 (前景走来走去)
const legs = [['#f2a24e', '#8fc6f0'], ['#8d93a3', '#ff8aa8'], ['#5a5463', '#ffe14a']].map(([f, s]) => { const g = new THREE.Group(); living.add(g); const L_ = []; for (let i = 0; i < 2; i++) { const p = new THREE.Group(); p.position.set(0, 3.2, i * 0.5 - 0.25); const a = box(0.56, 3.0, 0.5, f, 0.16); a.position.y = -1.5; const sl = box(1.0, 0.34, 0.6, s, 0.14); sl.position.set(0.18, -3.0, 0); p.add(a, sl); g.add(p); L_.push(p); } g.userData.L = L_; return g; });
function walkLegs(g, x, z, dir, t) { g.visible = true; g.position.set(x, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI; g.userData.L.forEach((p, i) => { p.rotation.z = 0.32 * Math.sin(t * 6 + i * Math.PI); p.position.y = 3.2 + 0.12 * Math.max(0, Math.cos(t * 6 + i * Math.PI)); }); }

// ------------------------------------------------------------------ 出租的一居室: 厨房墙 (镜头 5) + 起居室窗边 (镜头 6 / 7)
const flat = new THREE.Group(); scene.add(flat); const cabs = [];
{
  const fl = plane(16, 14, std('#ffffff', { map: living.userData.wood })); fl.rotation.x = -Math.PI / 2; fl.position.z = 2; flat.add(fl);
  const wall = plane(16, 9, std('#a9dccb')); wall.position.set(0, 4.5, -1.4); flat.add(wall);
  const tl = canvasTex(128, 128, g => { g.fillStyle = '#e6f4ee'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.roundRect(x * 32 + 2, y * 32 + 2, 28, 28, 4); g.fill(); } }); tl.wrapS = tl.wrapT = THREE.RepeatWrapping; tl.repeat.set(8, 1.4);
  const sp = plane(7.4, 1.2, std('#ffffff', { map: tl })); sp.position.set(-0.5, 2.25, -1.38); flat.add(sp);
  const front_ = '#ff9db4', ins = std('#8a5f46'), D = 1.15;
  // [x, y底, w, h, 类型, 猫, 开门时间]
  const C = [[-3.1, 0.1, 1.5, 1.45, 'door', 0, 3.75], [-1.55, 0.1, 1.5, 0.72, 'drawer', 1, 4.75], [-1.55, 0.84, 1.5, 0.71, 'drawer', 2, 5.2], [0.0, 0.1, 1.5, 1.45, 'dish', -1, 7.1], [1.55, 0.1, 1.5, 1.45, 'door', 3, 5.6], [-2.7, 3.0, 1.5, 1.5, 'door', 4, 4.25], [-1.1, 3.0, 1.5, 1.5, 'door', 5, 5.95], [0.5, 3.0, 1.5, 1.5, 'door', 6, 6.25], [3.35, 0.1, 1.9, 4.4, 'ward', 7, 6.5]];
  for (const [x, y, w, h, type, cat, T] of C) {
    const g = new THREE.Group(); g.position.set(x, y, -1.35); flat.add(g); const d = y > 2 ? 0.95 : D; const col = type === 'ward' ? '#ffd27a' : type === 'dish' ? '#eef2f8' : front_, shell = std(type === 'dish' ? '#dfe5ee' : '#fff3ea');
    if (type !== 'drawer') { for (const [a, b, c, px, py, pz, m] of [[0.06, h, d, -w / 2 + 0.03, h / 2, d / 2, shell], [0.06, h, d, w / 2 - 0.03, h / 2, d / 2, shell], [w, 0.06, d, 0, 0.03, d / 2, shell], [w, 0.06, d, 0, h - 0.03, d / 2, shell], [w, h, 0.05, 0, h / 2, 0.03, type === 'dish' ? std('#b8c2d0') : ins]]) { const p = box(a, b, c, m, 0.01); p.position.set(px, py, pz); g.add(p); } }
    const piv = new THREE.Group(); g.add(piv); const kn = std('#f2c230', { metalness: 0.5, roughness: 0.3 });
    if (type === 'drawer') { const f = box(w - 0.05, h - 0.05, 0.08, front_, 0.03); f.position.set(0, h / 2, d); piv.add(f); for (const sx of [-1, 1]) { const s = box(0.05, h * 0.7, d, '#fff3ea', 0.01); s.position.set(sx * (w / 2 - 0.08), h * 0.4, d / 2); piv.add(s); } const bt = box(w - 0.1, 0.05, d, '#fff3ea', 0.01); bt.position.set(0, 0.06, d / 2); piv.add(bt); const k = box(0.4, 0.07, 0.08, kn, 0.02); k.position.set(0, h / 2, d + 0.07); piv.add(k); }
    else if (type === 'dish') { piv.position.set(0, 0.04, d); const f = box(w - 0.04, h - 0.06, 0.09, col, 0.03); f.position.set(0, h / 2 - 0.03, 0.04); piv.add(f); const pn = box(w - 0.2, 0.18, 0.03, '#40384a', 0.02); pn.position.set(0, h - 0.2, 0.1); piv.add(pn); for (let i = 0; i < 3; i++) { const l = box(0.06, 0.06, 0.03, ['#6fe08a', '#ffd23a', '#ff6f7d'][i], 0.02); l.position.set(-0.4 + i * 0.14, h - 0.2, 0.12); piv.add(l); }
      const rk = new THREE.Group(); g.add(rk); g.userData.rack = rk; const wm = std('#9fb0c8', { metalness: 0.4, roughness: 0.4 }); for (let i = 0; i < 9; i++) { const r = box(0.03, 0.3, 0.03, wm, 0.01); r.position.set(-0.6 + i * 0.15, 0.32, 0.55); rk.add(r); } for (const yy of [0.18, 0.46]) { const r = box(1.3, 0.03, 0.03, wm, 0.01); r.position.set(0, yy, 0.55); rk.add(r); } for (const [x_, c_] of [[-0.55, '#8fc6f0'], [0.56, '#ffe14a']]) { const p = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 28), std(c_)); p.rotation.z = Math.PI / 2; p.position.set(x_, 0.45, 0.2); rk.add(p); } }
    else { const two = type === 'ward'; const mk = (sx, ww) => { const p = new THREE.Group(); p.userData.s = sx; p.position.set(sx * (w / 2 - 0.02), 0, d); const f = box(ww, h - 0.05, 0.08, col, 0.03); f.position.set(-sx * ww / 2, h / 2, 0.02); p.add(f); const i_ = box(ww - 0.26, h - 0.32, 0.1, type === 'ward' ? '#ffe0a0' : '#ffb7c9', 0.03); i_.position.set(-sx * ww / 2, h / 2, 0.02); p.add(i_); const k = mesh(new THREE.SphereGeometry(0.06, 12, 8), kn); k.position.set(-sx * (ww - 0.12), h / 2, 0.12); p.add(k); piv.add(p); return p; }; g.userData.doors = two ? [mk(-1, w / 2 - 0.02), mk(1, w / 2 - 0.02)] : [mk(x > 1 ? 1 : -1, w - 0.04)]; }
    cabs.push({ g, piv, type, cat, T, w, h, d, x, y });
  }
  const ct = box(6.3, 0.1, 1.3, '#fffaf2', 0.03); ct.position.set(-0.75, 1.6, -0.72); flat.add(ct);
  const tapM = std('#cfd5de', { metalness: 0.6, roughness: 0.3 }); const tp = box(0.07, 0.6, 0.07, tapM, 0.03); tp.position.set(-1.5, 1.95, -1.1); flat.add(tp); const tp2 = box(0.07, 0.07, 0.4, tapM, 0.03); tp2.position.set(-1.5, 2.24, -0.93); flat.add(tp2);
  const kt = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 20), std('#e8455f')); kt.position.set(1.4, 1.86, -0.8); flat.add(kt); const pt = box(0.36, 0.34, 0.36, '#e2785a', 0.05); pt.position.set(-3.4, 1.82, -0.8); flat.add(pt); for (let i = 0; i < 5; i++) { const l = box(0.1, 0.5, 0.05, '#4fa36a', 0.03); l.position.set(-3.4 + (i - 2) * 0.07, 2.15, -0.8); l.rotation.z = -(i - 2) * 0.28; flat.add(l); }
}
const room = new THREE.Group(); scene.add(room); let sunPatch, sunPatchM; const roomBeams = []; let flyer;
{
  const fl = plane(16, 16, std('#ffffff', { map: living.userData.wood })); fl.rotation.x = -Math.PI / 2; fl.position.z = 2; room.add(fl); const wall = plane(16, 9, std('#ffc9a3')); wall.position.set(0, 4.5, -2.6); room.add(wall); const sk = box(16, 0.3, 0.1, '#fffaf0', 0.02); sk.position.set(0, 0.15, -2.55); room.add(sk);
  const view = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7cc0ff'); gr.addColorStop(1, '#fff0c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6b8'; g.beginPath(); g.arc(180, 62, 34, 0, 7); g.fill(); for (let x = 0; x < w; x += 42) { g.fillStyle = ['#f6a3b8', '#a8c3f2', '#f9d47e'][x / 42 % 3 | 0]; const bh = 60 + (x * 37) % 80; g.fillRect(x, h - bh, 38, bh); } });
  const wx = 0.9; const win = plane(2.8, 2.6, basic(view)); win.position.set(wx, 4.0, -2.57); room.add(win); for (const [w, h, x, y] of [[3.1, 0.16, wx, 5.36], [3.3, 0.2, wx, 2.64], [0.16, 2.8, wx - 1.46, 4], [0.16, 2.8, wx + 1.46, 4], [0.1, 2.6, wx, 4], [2.8, 0.1, wx, 4]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -2.5); room.add(f); }
  sunPatchM = new THREE.MeshBasicMaterial({ color: '#ffe98a', transparent: true, opacity: 0.75, depthWrite: false }); sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), sunPatchM); sunPatch.rotation.x = -Math.PI / 2; sunPatch.position.set(0.1, 0.02, 0.9); room.add(sunPatch); for (const [a, b] of [[0.1, 3.2], [3.2, 0.1]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshBasicMaterial({ color: '#d9a066' })); s.rotation.x = -Math.PI / 2; s.position.set(0.1, 0.025, 0.9); room.add(s); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 6.4), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b.position.set(-0.4 + i * 0.95, 2.2, -0.6); b.rotation.set(0.72, 0, 0.12); room.add(b); roomBeams.push(b); }
  flyer = new THREE.Group(); room.add(flyer); flyer.position.set(-1.85, 3.95, -2.5); flyer.scale.setScalar(0.95); { const p = label(300, 400, 2.1, 2.8, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 300, 400); g.fillStyle = '#e2574c'; g.fillRect(0, 0, 300, 84); zh(g, 'FOR LEASE', 150, 42, 36, '#fff'); zh(g, '出 租', 150, 74, 26, '#fff'); g.fillStyle = '#a9dccb'; g.fillRect(28, 102, 244, 110); g.fillStyle = '#ff9db4'; g.beginPath(); g.moveTo(80, 158); g.lineTo(150, 112); g.lineTo(220, 158); g.fill(); g.fillStyle = '#fff3ea'; g.fillRect(96, 158, 108, 54); g.fillStyle = '#2f8f7e'; g.fillRect(136, 174, 28, 38); zh(g, 'One-bedroom unit', 150, 244, 24, INK); zh(g, '一居室', 150, 276, 28, INK); g.fillStyle = '#ffe14a'; g.fillRect(16, 292, 268, 92); zh(g, 'FIXED PRICE', 150, 330, 34, '#e8455f'); zh(g, '固定价 · 不加价', 150, 370, 30, INK); }); flyer.add(p); for (const x of [-0.9, 0.9]) { const pin = mesh(new THREE.SphereGeometry(0.07, 10, 8), std('#468cd6')); pin.position.set(x, 1.28, 0.05); flyer.add(pin); } }
}

// ------------------------------------------------------------------ 角色 / 道具
const mango = makeMango(); scene.add(mango.root); const bunny = makeBunny(); scene.add(bunny.root); const steve = makeSteve(); scene.add(steve.root);
const steveThumb = box(0.13, 0.32, 0.15, '#6f5d50', 0.06); steveThumb.position.set(-0.06, -0.94, 0.04); steve.arms[1].add(steveThumb);
const doll = makeRagdoll(); scene.add(doll.root); const chain = makeShorthair(); scene.add(chain.root); const bird = makeCockatoo(); scene.add(bird.root);
const phoneM = new THREE.Group(); mango.torsoG.add(phoneM); phoneM.position.set(0, 0.62, 0.86); phoneM.rotation.x = -0.55; phoneM.scale.setScalar(1.25);
{ const b = box(0.24, 0.42, 0.04, '#40384a', 0.03); phoneM.add(b); const s = mesh(new THREE.PlaneGeometry(0.2, 0.36), new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), false, false); s.position.z = -0.022; s.rotation.y = Math.PI; phoneM.add(s); }
// 芒果那张叠了四折的纸: open 0 = 四折小方块, 1 = 展开 (还是皱的)
const sheet = new THREE.Group(); scene.add(sheet); const sheetT = canvasTex(180, 240, g => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 180, 240); g.strokeStyle = 'rgba(120,90,120,0.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 0); g.lineTo(90, 240); g.moveTo(0, 120); g.lineTo(180, 120); g.stroke(); zh(g, '租房申请', 90, 40, 28, INK); zh(g, '姓名：芒果', 16, 82, 21, INK, 'left'); zh(g, '职业：咖啡师', 16, 108, 21, INK, 'left'); zh(g, '特长：早起', 16, 152, 21, INK, 'left'); zh(g, '缺点：掉毛', 16, 178, 21, INK, 'left'); g.fillStyle = 'rgba(160,110,60,0.35)'; g.beginPath(); g.arc(140, 204, 22, 0, 7); g.arc(140, 204, 17, 0, 7, true); g.fill(); });
const sheetGeo = new THREE.PlaneGeometry(0.9, 1.2, 8, 8), sheetB = sheetGeo.attributes.position.array.slice(); const sheetM = mesh(sheetGeo, std('#ffffff', { map: sheetT, side: THREE.DoubleSide, roughness: 0.95 })); sheet.add(sheetM); const sheetF = box(0.46, 0.6, 0.06, '#fffdf6', 0.01); sheet.add(sheetF);
function setSheet(open, t) { sheetM.visible = open > 0.02; sheetF.visible = open <= 0.02; sheetM.scale.set(lerp(0.5, 1, clamp(open * 2 - 1)), lerp(0.5, 1, clamp(open * 2)), 1); const a = sheetGeo.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = 0.16 * (Math.abs(sheetB[i]) + Math.abs(sheetB[i + 1]) * 0.7) + 0.015 * Math.sin(sheetB[i] * 14 + sheetB[i + 1] * 9 + t * 3); sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals(); }
const mkFish = () => { const fish = new THREE.Group(); scene.add(fish); const m = std('#7fb0dc', { metalness: 0.2, roughness: 0.4 }); const b = mesh(new THREE.SphereGeometry(0.13, 16, 10), m); b.scale.set(1.6, 0.75, 0.4); fish.add(b); const t = mesh(new THREE.ConeGeometry(0.12, 0.17, 4), m); t.rotation.z = Math.PI / 2; t.scale.z = 0.4; t.position.x = 0.26; fish.add(t); const e = mesh(new THREE.SphereGeometry(0.025, 8, 6), std('#222')); e.position.set(-0.12, 0.02, 0.05); fish.add(e); fish.scale.setScalar(1.45); return fish; };
const fishes = [mkFish(), mkFish()];
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const dust = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); dust.push(s); }
const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [14, 9, 12], '#ff9fc2', 1.1 * SS, 11, -0.35); scene.add(petals);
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

function drawScreenText(sc, lt) {   // 屏幕字: 画面上三分之一
  let s = sc.scr, t0 = 0.25; if (Array.isArray(s)) { let c = null; for (const q of s) if (lt >= q[0]) c = q; if (!c) return; [t0, s] = c; } if (!s) return;
  const lines = s.split('\n'); const age = lt - t0; if (age < 0) return;
  const k = back(age / 0.35), y = (sc.scrY || 520) + 5 * Math.sin(age * 2.6);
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
// ------------------------------------------------------------------ 第三集的 2D 卡片
function thought(s, x, y, size, age) {   // 内心独白云朵
  if (age < 0) return; const k = back(age / 0.35); size *= k; if (size < 4) return; ctx.font = `${size}px ${FONT}`; const lines = s.split('\n'), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.8, h = lines.length * size * 1.35 + size * 0.9; y += 5 * Math.sin(age * 2.4); x = clamp(x, w / 2 + 30, W - w / 2 - 30);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.42); ctx.fill(); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + w * (i + 0.5) / 6, y - h / 2 + 4, w / 11, 0, 7); ctx.arc(x - w / 2 + w * (i + 0.5) / 6, y + h / 2 - 4, w / 12, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x + 40, y + h / 2 + 50 * k, 15 * k, 0, 7); ctx.arc(x + 58, y + h / 2 + 82 * k, 9 * k, 0, 7); ctx.fill(); lines.forEach((l, i) => txt(l, x, y + (i - (lines.length - 1) / 2) * size * 1.35, size, INK));
}
const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
function phoneCard(age, x, y, w, h, title, col, draw) {   // 手机屏幕 (中心 x,y)
  if (age < 0) return; const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 2)); ctx.scale(k, k);
  rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 46, '#2b2533'); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.clip(); ctx.fillStyle = '#f4f1fa'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, 74); txt(title, 0, -h / 2 + 39, 34, '#fff'); draw(-w / 2, -h / 2 + 74); ctx.restore();
}
function drawListings(rt) {   // 镜头 2: 看房软件
  phoneCard(rt - 1.0, 800, 890, 440, 560, '看房软件', '#2ea47c', (x, y) => {
    const sc = 190 * ease(rt, 2.6, 3.1) + 190 * ease(rt, 3.7, 4.2);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, 440, 486); ctx.clip();
    [['合租 · 客厅', '帘子一挂就是房', '#ffd9a8'], ['合租 · 阳台', '夏天很暖和', '#ffc2d0'], ['一居室', '周六 10:00 看房', '#a9dccb'], ['车库', '车也住', '#cfc4ee']].forEach(([a, b, c], i) => { const yy = y + 20 + i * 190 - sc, hot = i === 2 && rt > 4.3; rr(x + 20, yy, 400, 170, 22, hot ? '#ffe14a' : '#ffffff'); rr(x + 36, yy + 20, 124, 130, 16, c); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 52, yy + 84); ctx.lineTo(x + 98, yy + 42); ctx.lineTo(x + 144, yy + 84); ctx.fill(); ctx.fillRect(x + 64, yy + 84, 68, 46); txt(a, x + 178, yy + 58, 36, INK, null, 0, 'left'); txt(b, x + 178, yy + 110, 26, hot ? RED : '#8a7a96', null, 0, 'left'); }); ctx.restore(); });
}
const BILL = [['鱼干店', 2.7], ['猫抓板', 3.2], ['逗猫棒', 3.65], ['猫薄荷', 4.05], ['又是鱼干店', 4.4]];
function drawBank(rt) {   // 镜头 8: 银行流水, 一条条涂黑
  const z = 1 + 0.12 * ease(rt, 6.3, 7.0), last = rt > 6.4;
  ctx.save(); ctx.translate(782, 905); ctx.scale(z, z); ctx.translate(-782, -905);
  phoneCard(rt - 0.8, 782, 905, 470, 590, '银行流水', '#468cd6', (x, y) => {
    txt('上个月的消费明细', x + 24, y + 36, 25, '#8a7a96', null, 0, 'left');
    [...BILL, ['罐头 × 30', 99]].forEach(([s, T], i) => { const yy = y + 62 + i * 74, hl = i === 5 && last; rr(x + 16, yy, 438, 64, 14, hl ? '#ffe14a' : '#ffffff'); txt(s, x + 36, yy + 34, hl ? 42 : 34, hl ? RED : INK, null, 0, 'left');
      const u = clamp((rt - T) / 0.28); if (u > 0) { ctx.strokeStyle = '#1b1620'; ctx.lineWidth = 19; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); const n = 14, m = Math.ceil(n * u); for (let k = 0; k <= m; k++) { const px = x + 34 + 400 * k / n, py = yy + 32 + (k % 2 ? 14 : -14); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      if (i === 5 && rt > 9.72) { rr(x + 16, yy, 438 * clamp((rt - 9.72) / 0.12), 64, 8, '#1b1620'); } }); });
  ctx.restore();
}
function drawLetter(rt) {   // 镜头 9: Steve 的推荐信
  const a = rt - 5.5; if (a < 0) return; const k = back(a / 0.45); ctx.save(); ctx.translate(540, 800 + 5 * Math.sin(a * 1.8)); ctx.rotate(-0.035); ctx.scale(k, k); ctx.shadowColor = 'rgba(60,30,60,0.4)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14; rr(-440, -330, 880, 660, 18, '#fffaf0'); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#c9e0f2'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-400, -160 + i * 72); ctx.lineTo(400, -160 + i * 72); ctx.stroke(); }
  txt('Reference  推荐信', 0, -262, 58, INK); txt('致：中介（那只鸟）', -396, -186, 34, '#8a5a7a', null, 0, 'left');
  const s1 = '这只猫周日一个人', s2 = '能开整家店。', n = Math.floor((rt - 6.9) * 9); if (n > 0) { const q = 74; const w = clamp((rt - 7.0) / 1.0), w2 = clamp((rt - 8.0) / 0.5); ctx.fillStyle = '#ffe98a'; ctx.fillRect(-396, -112, 592 * w, 34); ctx.fillRect(-396, -8, 444 * w2, 34); txt(s1.slice(0, n), -396, -106, q, INK, null, 0, 'left'); txt(s2.slice(0, Math.max(0, n - s1.length)), -396, -2, q, INK, null, 0, 'left'); }
  if (rt > 7.6) { const e = back((rt - 7.6) / 0.3); txt('This cat can run the whole shop', -396, 76, 38 * e, '#7a6a96', null, 0, 'left'); txt('alone on a Sunday.', -396, 124, 38 * e, '#7a6a96', null, 0, 'left'); }
  if (rt > 8.6) { const e = clamp((rt - 8.6) / 0.5); ctx.save(); ctx.beginPath(); ctx.rect(40, 150, 400 * e, 170); ctx.clip(); ctx.save(); ctx.translate(190, 232); ctx.rotate(-0.1); ctx.font = 'italic 92px "DejaVu Serif", serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#2f4a86'; ctx.fillText('Steve', 0, 20); ctx.strokeStyle = '#2f4a86'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-130, 44); ctx.quadraticCurveTo(0, 66, 150, 30); ctx.stroke(); ctx.restore(); ctx.restore(); if (rt > 9.0) { const p = back((rt - 9.0) / 0.25); ctx.fillStyle = 'rgba(140,86,52,0.75)'; for (const [dx, dy, r] of [[0, 14, 24], [-28, -14, 11], [-10, -28, 11], [12, -28, 11], [30, -14, 11]]) { ctx.beginPath(); ctx.arc(370 + dx * p, 252 + dy * p, r * p, 0, 7); ctx.fill(); } } }
  ctx.restore();
}
function drawMail(rt) {   // 镜头 10: 新邮件提示
  const a = rt - 1.3; if (a < 0) return; const k = back(a / 0.35), sh = a < 0.7 ? 10 * Math.sin(a * 60) * (1 - a / 0.7) : 0, tap = between(rt, 4.35, 4.6) ? 0.94 : 1; ctx.save(); ctx.translate(540 + sh, 700 + 5 * Math.sin(a * 2)); ctx.scale(k * tap, k * tap); ctx.shadowColor = 'rgba(60,30,60,0.35)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10; rr(-400, -92, 800, 184, 40, '#ffffff'); ctx.shadowColor = 'transparent';
  rr(-368, -58, 116, 116, 28, '#468cd6'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeRect(-346, -30, 72, 54); ctx.beginPath(); ctx.moveTo(-346, -30); ctx.lineTo(-310, 2); ctx.lineTo(-274, -30); ctx.stroke(); txt('1 封新邮件', -224, -28, 44, INK, null, 0, 'left'); txt('中介：关于您申请的一居室', -224, 32, 36, '#8a5a7a', null, 0, 'left'); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(388, -82, 26, 0, 7); ctx.fill(); txt('1', 388, -80, 32, '#fff'); ctx.restore();
}
function drawEmail(rt) {   // 镜头 11: 邮件特写, 第一个词越来越大
  const z = ease(rt, 0.35, 1.1); rr(60, 560, 960, 600, 44, '#2b2533'); rr(78, 578, 924, 564, 32, '#ffffff'); ctx.save(); ctx.beginPath(); ctx.roundRect(78, 578, 924, 564, 32); ctx.clip();
  rr(78, 578, 924, 84, 0, '#468cd6'); txt('收件箱', 540, 622, 38, '#fff'); ctx.globalAlpha = 1 - 0.75 * z; txt('芒果 你好：', 130, 716, 40, INK, null, 0, 'left'); ctx.fillStyle = '#d6cfe0'; for (let i = 0; i < 4; i++) ctx.fillRect(130, 960 + i * 44, 820 - (i % 3) * 130, 16); ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(255,225,74,${z})`; ctx.fillRect(100, 770, 880 * z, 190); const s = lerp(48, 124, z) * (1 + 0.015 * Math.sin(rt * 3)); txt('Unfortunately…', lerp(300, 540, z), lerp(800, 838, z), s, z > 0.5 ? RED : INK); if (z > 0.6) txt('很遗憾……', 540, 922, 50 * back((rt - 0.9) / 0.3), INK); ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
const ENVS = { street, living, flat, room, cafe };
const env = kind => { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; };
let labels = [];
const L = (fn) => labels.push(fn);
const mpos = (x, y, z, ry = 0) => { mango.root.position.set(x, y, z); mango.root.rotation.set(0, ry, 0); };
const between = (t, a, b) => t >= a && t < b;
const world = (obj, x, y, z) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const seen = (t0, t1, obj, off, fn) => L((rt) => { if (between(rt, t0, t1)) { const [x, y] = proj(obj, off); fn(x, y, rt - t0); } });
const PROPS = [bunny.root, mango.root, steve.root, doll.root, chain.root, bird.root, sheet, ...fishes, ...legs, ...dust, ...crowd.map(c => c.root)];
const put = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s); };
const NIGHT = () => { hemi.color.set('#c0b8f8'); hemi.groundColor.set('#6a5296'); hemi.intensity = 1.0; sun.color.set('#c6c2ff'); sun.intensity = 0.7; lWin.color.set('#4a4690'); warm.color.set('#ffc98a'); warm.position.set(2.0, 3.2, 0.6); warm.intensity = 9; };
const sunAt = (x, y, z, dx = 4, dy = 9, dz = 6) => { sun.target.position.set(x, y, z); sun.position.set(x + dx, y + dy, z + dz); };
// 芒果坐在纸箱里 (carton 在原点)
const inBox = (o = {}) => { mpos(o.x || 0, o.y ?? 0.3, 0, o.ry || 0); };
// 队伍: look(i) 返回 0..1 看镜头的程度
function queue(t, snap, camP) {
  street.userData.step.visible = false;
  crowd.forEach((c, i) => { const [x, z, leg] = queueP(i), [a, b, d] = cR[i]; const ry = leg ? -Math.PI / 2 : Math.PI + 0.12 * (a - 0.5); put(c, x, 0, z, ry, 0.94 + 0.12 * b);
    let want = Math.atan2(camP.x - x, camP.z - z) - ry; want = Math.atan2(Math.sin(want), Math.cos(want)); want = clamp(want, -1.5, 1.5); const s = clamp((snap - 0.012 * (i % 5)) / 0.1); const over = snap > 0 ? 0.18 * Math.exp(-snap * 9) * Math.sin(snap * 40) : 0;
    const idle = (a - 0.5) * 2.4 + 0.3 * Math.sin(t * 1.1 + i); c.update(t, { yaw: lerp(idle, want, s) + over, pitch: s > 0.5 ? 0 : 0.1 + 0.2 * d, still: s > 0.5, expr: s > 0.5 ? 'mid' : 'idle', arm: i % 3 === 0 ? [{ x: -1.1 }, { x: -1.1 }] : undefined }); });
}
const HOOK_P = new THREE.CatmullRomCurve3([[0, 1.95, -3.7], [0.1, 2.2, 0.6], [1.6, 6.2, 8], [2.0, 8.4, 19], [11.5, 7.2, 29.5], [22.3, 2.7, 32.6]].map(p => new THREE.Vector3(...p)));
const HOOK_T = new THREE.CatmullRomCurve3([[0, 1.55, 6], [0, 1.4, 9], [0.4, 0.4, 17], [5, 0.4, 25.5], [21, 1.2, 24.2], [25.1, 1.7, 24.3]].map(p => new THREE.Vector3(...p)));
const holdSheet = (o, t, y = 0.5, z = 0.72, s = 0.62) => { sheet.visible = true; setSheet(o, t); sheet.position.copy(world(mango.torsoG, 0, y, z)); sheet.rotation.set(-0.12, mango.root.rotation.y, 0.03 * Math.sin(t * 3)); sheet.scale.setScalar(s); };
const POPS = cabs.filter(c => c.type !== 'dish').sort((a, b) => a.T - b.T);
// lt: 画面时间 (定格时停住), rt: 真实时间 (字幕/盖章用)
function setup(name, lt, dur, gt, rt, part) {
  PROPS.forEach(o => o.visible = false); mango.root.scale.setScalar(1); bunny.root.scale.setScalar(1); steve.root.scale.setScalar(1); phoneM.visible = false; lamp.visible = true; lamp.userData.sh.material.emissiveIntensity = 0.5; carton.visible = true; carton.position.set(0, 0, 0); carton.rotation.set(0, 0, 0); setFlaps(0, 0, 0, 0, gt);
  petals.visible = sparkle.visible = true; pot.visible = em.visible = counterG.visible = true; street.userData.step.visible = true; tram.position.set(-20 + (gt * 5) % 70, 0, 32.5);
  hemi.color.set('#fff4ea'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; sunAt(0, 0, 0); { const c = sun.shadow.camera; if (c.right !== 7) { c.left = c.bottom = -7; c.right = c.top = 7; c.updateProjectionMatrix(); } } warm.intensity = 0; warm.color.set('#ffc98a'); lWin.color.set('#ffffff');
  renderer.toneMappingExposure = 1.0; bloom.strength = 0.2; setSky('#6fb4f2', '#cfe8fb'); living.userData.socks.forEach((s, i) => s.rotation.x = 0.12 * Math.sin(gt * 1.6 + i)); pendants.forEach((g_, i) => g_.rotation.z = 0.04 * Math.sin(gt * 1.2 + i));
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true, fov = 30, shake = 0, crop = null;
  switch (name) {
    case 'hook': {   // 1. 门一开, 80 只猫齐刷刷转头 → 镜头冲出去飞过整条队伍 → 队尾是芒果
      env('street'); push = false; petals.visible = false; const o = back(clamp((lt + 0.12) / 0.4), 1.2); door.rotation.y = -1.75 * o; const fly = smooth(clamp((lt - 1.95) / 2.15)); const p = HOOK_P.getPoint(fly), q = HOOK_T.getPoint(fly); if (lt < 1.95) p.z += 0.5 * ease(lt, 0.6, 1.95);
      queue(gt, lt - 0.5, p); fov = lerp(48, 34, fly); camPos = [p.x, p.y, p.z]; camTgt = [q.x, q.y, q.z]; const c = sun.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.updateProjectionMatrix(); sunAt(q.x, 0, q.z - (fly < 0.3 ? 0 : 1), 5, 11, 5); hemi.intensity = 1.55;
      if (fly > 0.35) { const at = lt > 3.7; mpos(TAIL[0], 0, TAIL[1], -0.5); mango.update(gt, { outfit: 'tee', tote: true, eyes: at ? 'wide' : 'normal', brow: 'worry', mouth: 'wobble', sweat: true, ears: 0.4, look: -0.5, hop: 0, tremble: 0.5, arm: [{ x: -1.25, z: -0.2, bend: -0.3 }, { x: -1.25, z: -0.2, bend: -0.3 }] }); holdSheet(0, gt); }
      L((r) => { if (between(r, 0.5, 1.7)) pop('唰！', 540, 720, 130, RED, r - 0.5); }); shake = between(lt, 0.5, 0.75) ? 0.05 : 0;
      break;
    }
    case 'box': {   // 2. 合租屋客厅, 纸箱里刷看房软件, 室友的腿走来走去
      env('living'); NIGHT(); petals.visible = false; bloom.strength = 0.3; phoneM.visible = true; const tired = lt > 4.5;
      inBox({ x: -0.05 }); const duck = 0.16 * (ease(lt, 1.7, 2.1) - ease(lt, 2.9, 3.4)) + 0.16 * (ease(lt, 4.6, 5.0) - ease(lt, 5.6, 6.0)); mango.root.position.y -= duck;
      mango.update(gt, { outfit: 'tee', sit: true, eyes: lt > 6 ? 'half' : between(lt, 4.3, 4.6) ? 'wide' : 'normal', brow: tired ? 'flat' : 'none', mouth: lt > 6 ? 'flat' : 'w', lookY: 0.7, look: duck > 0.05 ? -0.8 : 0.3, ears: duck * 5, pitch: 0.14, yaw: lt > 6 ? 0 : 0.12, droop: lt > 6 ? 0.8 : 0, arm: [{ x: -1.35, z: -0.12, bend: -0.35 }, { x: -1.35 - 0.12 * Math.max(0, Math.sin(lt * 5)), z: -0.12, bend: -0.35 }] });
      if (lt < 3.7) walkLegs(legs[0], lerp(-4.2, 4.4, clamp((lt - 0.9) / 2.6)), 2.3, 1, gt); if (between(lt, 3.6, 6.4)) walkLegs(legs[1], lerp(4.2, -4.4, clamp((lt - 3.7) / 2.6)), 2.5, -1, gt);
      L((r) => { if (r < 6.3) drawListings(r); }); seen(1.9, 3.2, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('借过借过~', 270, 690, 42, a_));
      camPos = [0.5, 4.3, 12.2]; camTgt = [0.42, 1.5, 0]; if (lt > 6.0) { camPos = [0, 3.7, 9.8]; camTgt = [0, 1.6, 0]; }
      break;
    }
    case 'folder': {   // 3. 队伍里: 布偶猫的文件夹 vs 一张叠了四折的纸
      env('street'); door.rotation.y = -1.75; tram.position.x = 200; const X = 14; sunAt(X, 0, 24.3, 4, 9, 7); street.userData.step.visible = false;
      const op = ease(lt, 1.0, 1.7), me = lt > 3.9; put(doll, X - 1.05, 0, 24.2, me ? -0.5 : 0.28); doll.setBinder(op); doll.binder.position.set(0, 0.92, 0.66); doll.binder.rotation.set(-0.35, 0, 0.03 * Math.sin(gt * 2)); doll.binder.scale.setScalar(1.0);
      doll.update(gt, { expr: lt > 1.6 && !me ? 'happy' : 'idle', yaw: 0.1, tilt: 0.06, pitch: 0.06, arm: [{ x: -1.15, z: -0.12 }, { x: -1.15, z: -0.12 }] });
      const o = lt < 5.0 ? 0 : ease(lt, 5.0, 5.9); mpos(X + 1.0, 0, 24.5, me ? -0.1 : -0.35); mango.update(gt, { outfit: 'tee', tote: true, eyes: between(lt, 1.6, 3.9) ? 'wide' : 'normal', look: me ? 0 : -0.9, lookY: me ? 0.8 : 0.2, yaw: me ? 0 : -0.3, pitch: me ? 0.16 : 0, brow: lt > 1.6 ? 'worry' : 'none', mouth: lt > 1.6 ? 'wobble' : 'w', sweat: lt > 1.8, ears: ease(lt, 1.6, 2.2) * 0.6, droop: ease(lt, 5, 6) * 0.7, arm: [{ x: -1.25, z: -0.2, bend: -0.3 }, { x: -1.25 + (o > 0 ? 0.15 * Math.sin(lt * 14) * (1 - ease(lt, 6, 6.3)) : 0), z: -0.2, bend: -0.3 }] }); holdSheet(o, gt, 0.42, 0.78, lerp(0.62, 0.78, o));
      put(bunny, X + 0.1, 0, 22.4, 0.1); bunny.root.scale.setScalar(1.05); bunny.update(gt, { wave: between(lt, 2.2, 5.0), phone: true, yaw: 0.1 });
      [[-2.6, 24.1, -0.8], [2.55, 24.0, -0.7], [-1.5, 22.4, -0.5], [1.75, 22.5, -0.6], [-3.4, 22.5, -0.6], [3.3, 22.6, -0.4]].forEach(([x, z, r], i) => { const c = crowd[i * 3 + 1]; put(c, X + x, 0, z, r); c.update(gt, { yaw: 0.5 * Math.sin(gt * 0.7 + i), arm: i % 2 ? [{ x: -1.1 }, { x: -1.1 }] : undefined, talk: i === 2 && lt < 4 }); });
      seen(1.8, 3.9, doll.headG, [0, 1.1, 0], (x, y, a_) => bubble('附录在第 48 页~', x + 60, y - 20, 42, a_)); seen(4.0, 6.2, mango.headPivot, [0, 1.7, 0], (x, y, a_) => bubble('……', x, y - 10, 60, a_)); if (o > 0) L((r) => { if (between(r, 5.1, 6.2)) pop('捋平 捋平', 800, 1090, 52, ORANGE, r - 5.1); });
      if (me) { camPos = [X + 0.5, 2.5, 33.0]; camTgt = [X + 0.62, 1.5, 24.4]; } else { camPos = [X - 0.1, 2.6, 34.6]; camTgt = [X - 0.05, 1.7, 24.3]; } if (between(lt, 2.6, 3.9)) { camPos = [X - 0.55, 2.7, 30.4]; camTgt = [X - 0.85, 1.4, 24.5]; }
      break;
    }
    case 'bird': {   // 4. 八十只猫盯一只鸟
      env('street'); door.rotation.y = -1.75; const look = between(lt, 2.3, 4.2), up = ease(lt, 4.4, 5.9), cr = back(clamp((lt - 4.9) / 0.25)); petals.visible = !look; sunAt(0, 0, 3, 3, 9, 8);
      street.userData.step.scale.y = 1.9; street.userData.step.position.y = 0.47; put(bird, 0, 0.95, 1.25, 0); const sc = lt > 1.7; bird.update(gt, { talk: lt < 1.5, wave: lt < 1.5, scared: sc, sweat: lt > 4.2, look: Math.sin(gt * 5), crest: lt < 4.9 ? 0.06 : cr, lift: up, tremble: lt > 4.2 ? 1.6 : 0 });
      const st = lt < 2.9 ? 'idle' : lt < 3.35 ? 'mid' : 'big';
      if (look) { crowd.slice(0, 34).forEach((c, i) => { const row = Math.floor(i / 5), x = (i % 5 - 2) * 1.12 + (row % 2 ? 0.5 : 0), z = 4.3 + row * 1.15; put(c, x, 0, z, Math.PI); c.update(gt, { still: true, pitch: -0.36, yaw: Math.atan2(-x, 6) * -0.7, expr: st }); }); bird.root.visible = false; street.userData.step.visible = false; hemi.intensity = 1.7; sunAt(0, 0, 6, -3, 9, -5); camPos = [0.1, 4.0, 0.2]; camTgt = [0, 0.95, 6.6]; fov = 40; push = false; camPos[2] += 0.5 * ease(lt, 2.3, 4.2); L((r) => { if (between(r, 3.35, 4.2)) pop('瞳孔放大——', 540, 700, 74, INK, r - 3.35); }); }
      else { [[-1.5, 3.6], [1.5, 3.6], [-0.72, 4.7], [0.78, 4.8], [-2.2, 4.9], [2.3, 4.9]].forEach(([x, z], i) => { const c = crowd[i * 2]; put(c, x, 0, z, Math.PI); c.update(gt, { still: true, pitch: -0.25, tilt: 0, wag: sc ? 7 : 2 }); }); const h = up * 0.75; camPos = [0.25, 4.0, 13.2]; camTgt = [0, 2.45 + h, 1.2]; }
      seen(0.2, 1.7, bird.headG, [0, 1.5, 0], (x, y, a_) => bubble('大家好，一个一个来~', x, y - 40, 44, a_)); L((r) => { if (between(r, 5.3, 6.3)) pop('咕咚。', 215, 960, 84, SKY, r - 5.3); });
      break;
    }
    case 'cupboard': {   // 5. 冲进门 → 柜门关上 → 一个接一个弹开 → 洗碗机里是芒果
      env('flat'); petals.visible = false; push = false; setSky('#a9dccb', '#a9dccb'); warm.intensity = 2.5; warm.position.set(0, 4, 3); sunAt(0, 1, 0, 3, 8, 9); const rush = lt < 2.3; let act = null; POPS.forEach(c => { if (lt >= c.T - 0.04) act = c; });
      cabs.forEach((c) => { let u = clamp((lt - c.T) / 0.16); let o = u <= 0 ? 0 : back(u, 2.4); if (rush && c.type !== 'dish') o = clamp((lt - 0.2) * 6) * (1 - ease(lt, 1.75 + c.cat * 0.05, 1.9 + c.cat * 0.05)); const wob = lt > 2.3 && lt < c.T ? 0.015 * Math.max(0, Math.sin(lt * 23 + c.x * 5)) : 0;
        if (c.type === 'drawer') c.piv.position.z = o + wob; else if (c.type === 'dish') { c.piv.rotation.x = o * 1.5; c.g.userData.rack.position.z = o * 0.25; } else c.g.userData.doors.forEach((d, i) => { d.rotation.y = d.userData.s * (o * 1.95 + wob); });
        if (c.cat >= 0 && lt > 2.2) { const k = crowd[c.cat], s = c.type === 'ward' ? 0.98 : c.type === 'drawer' ? 0.66 : 0.57; const y0 = c.type === 'drawer' ? (c.y > 0.5 ? c.y - 0.25 : c.y - 0.3 - 0.3 * ease(lt, 4.95, 5.15)) : c.y + 0.06; const vis = u > 0; if (vis || lt > 2.3) { put(k, c.x, y0, -1.35 + (c.type === 'drawer' ? 0.5 + o : 0.5), 0, s); k.update(gt, { expr: lt - c.T < 0.35 ? 'big' : 'idle', tilt: 0.12 * Math.sin(c.x * 3), pitch: 0, still: false }); k.root.visible = vis; } } });
      if (rush) crowd.slice(10, 22).forEach((c, i) => { const u = clamp((lt - 0.05 - i * 0.1) / 0.85); if (u <= 0 || u >= 1) return; const t_ = POPS[i % POPS.length]; const x = lerp(i % 2 ? 4.5 : -4.5, t_.x, u), z = lerp(4.5, 0.6, u); put(c, x, Math.abs(Math.sin(u * 9)) * 0.35 + (u > 0.75 ? (u - 0.75) * 4 * Math.max(0, t_.y - 0.4) : 0), z, Math.atan2(t_.x - x, -4), lerp(1, 0.6, clamp(u * 4 - 3))); c.update(gt, { run: true, expr: 'big' }); });
      if (lt > 6.9) { const c = cabs.find(q => q.type === 'dish'); mpos(c.x, c.y + 0.1, -0.62); mango.root.scale.setScalar(0.52); mango.update(gt, { outfit: 'tee', sit: true, eyes: between(lt, 7.6, 7.75) || between(lt, 7.95, 8.1) ? 'closed' : 'normal', mouth: 'flat', open: 1, ears: 0.35, tailAmp: 0, arm: [{ x: 0, z: 0.05 }, { x: 0, z: 0.05 }] }); }
      if (rush) { camPos = [0, 3.7, 17]; camTgt = [0, 1.75, 0]; fov = 32; } else if (lt < 3.62) { camPos = [0, 3.0, lerp(17, 14.5, ease(lt, 2.3, 3.6))]; camTgt = [0, 1.75, 0]; fov = 32; }
      else if (lt < 6.72 && act) { const cy = act.y + act.h / 2 - (act.type === 'ward' ? 0.9 : 0), u = clamp((lt - act.T + 0.04) / 0.25), d = act.type === 'ward' ? 9.4 : 6.6; camPos = [act.x + 0.5, cy + (act.y > 2 ? -0.1 : 1.1), d - 0.5 * back(u)]; camTgt = [act.x, cy + 0.1, 0]; }
      else if (lt < 7.0) { camPos = [0, 3.4, 18]; camTgt = [0, 1.75, 0]; fov = 32; } else { const u = back(clamp((lt - 7.0) / 0.35)); camPos = [0.2, 1.9, lerp(8, 5.6, u)]; camTgt = [0, 1.12, -0.4]; }
      L((r) => { POPS.forEach((c, i) => { if (between(r, c.T, Math.min(c.T + 0.45, (POPS[i + 1]?.T ?? 9) - 0.05))) pop('啪！', i % 2 ? 900 : 180, 640 + (i * 57) % 80, 92, [RED, ORANGE, SKY, LAV, MINT][i % 5], r - c.T); }); if (between(r, 7.1, 8.1)) pop('叮——', 540, 700, 100, MINT, r - 7.1); if (between(r, 1.95, 3.5)) pop(r < 2.6 ? '砰！' : '……', 540, 720, 100, INK, r < 2.6 ? r - 1.95 : r - 2.6); });
      break;
    }
    case 'sun': {   // 6. 一块阳光 → 二十只猫已经躺满
      env('room'); warm.intensity = 1.5; warm.position.set(0, 4, 3); sunPatchM.opacity = 0.62 + 0.08 * Math.sin(gt * 2); roomBeams.forEach((b, i) => b.material.opacity = 0.13 + 0.04 * Math.sin(gt * 1.3 + i)); sun.color.set('#ffe9b8'); sunAt(0, 0, 1, 2, 9, 5); bloom.strength = 0.3; flyer.visible = false;
      if (lt < 2.5) { mpos(0.1, 0, 3.4, 0.15); mango.update(gt, { outfit: 'tee', tote: true, eyes: lt < 0.8 ? 'normal' : 'wide', sparkle: true, mouth: lt < 0.8 ? 'w' : 'smile', tailUp: true, hop: lt > 1.0 ? 0.6 : 0, brow: lt > 0.8 ? 'up' : 'none', yaw: lt < 0.8 ? 0.7 * (1 - lt) : 0, arm: lt > 1 ? [{ x: -1.6, z: 0.5 }, { x: -1.6, z: 0.5 }] : undefined }); camPos = [0.1, 3.0, 12.4]; camTgt = [0.1, 1.9, 2.0]; seen(0.9, 2.4, mango.headPivot, [0, 1.6, 0], (x, y, a_) => bubble('是我的！', x + 120, y - 20, 50, a_, '#ffe14a')); }
      else { for (let i = 0; i < 20; i++) { const c = crowd[i + 20], r = cR[i + 20], col = i % 4, row = Math.floor(i / 4) % 3, up2 = i >= 12; const x = up2 ? -1.0 + (i - 12) % 4 * 0.75 : -1.25 + col * 0.92 + (row % 2) * 0.12, z = up2 ? 0.2 + Math.floor((i - 12) / 4) * 1.3 : -0.35 + row * 1.25; put(c, x, up2 ? 0.92 : 0.33, z, 0, 0.78); c.root.rotation.set(-Math.PI / 2, 0, (r[0] - 0.5) * (up2 ? 2.8 : 0.9)); c.update(gt, { expr: i % 5 === 2 ? 'happy' : i % 7 === 3 && lt > 4 ? 'mid' : 'sleep', arm: [{ x: 0, z: 0.4 + r[1] * 1.2 }, { x: 0, z: 0.4 + r[2] * 1.2 }], wag: 1.4 }); }
        const inn = ease(lt, 2.6, 3.6), sad = lt > 4.0; mpos(lerp(3.6, 1.55, inn), 0, 2.75, -0.75 + 0.55 * ease(lt, 4.4, 4.8)); mango.update(gt, { outfit: 'tee', tote: true, walk: inn < 1 ? 1 : 0, eyes: sad ? 'half' : 'wide', brow: sad ? 'worry' : 'up', mouth: sad ? 'wobble' : 'o', teary: sad, ears: sad ? 0.9 : 0, droop: ease(lt, 3.9, 4.5), look: lt < 4.4 ? -0.8 : 0, lookY: 0.4 });
        L((r) => { for (let i = 0; i < 3; i++) { const u = (r * 0.5 + i / 3) % 1; if (r > 3) txt('Z', 330 + i * 70 + 30 * Math.sin(u * 6), 850 - 150 * u, 30 + 34 * u, `rgba(132,100,196,${Math.sin(Math.PI * u)})`, `rgba(255,255,255,${Math.sin(Math.PI * u)})`, 8); } });
        camPos = [0.5, 5.7, 12.3]; camTgt = [0.55, 1.05, 1.1]; }
      break;
    }
    case 'bribe': {   // 7. 两条鱼干 → 鹦鹉摇头 → 指广告单
      env('room'); warm.intensity = 1.5; warm.position.set(0, 4, 3); flyer.visible = true; sunPatchM.opacity = 0.5; sunAt(0, 0, 1, 3, 9, 7); const no = lt > 4.1, pt = ease(lt, 6.1, 6.6), sly = lt < 4.1;
      put(chain, 1.0, 0, 1.2, no ? -0.45 : -0.75); const lean = sly ? 0.16 * ease(lt, 0.3, 1.0) : 0; chain.root.rotation.z = lean; chain.update(gt, { talk: between(lt, 1.9, 4.0), expr: no ? (lt > 5 ? 'big' : 'idle') : 'smug', yaw: no ? -0.1 : 0.2, tilt: sly ? 0.12 : 0, arm: [{ x: lt > 1.9 ? -1.9 : -0.4, z: 0.15 }, { x: -0.2, z: 0.15 }] });
      put(bird, -0.95, 0, 0.9, 0.35 - 0.2 * pt); bird.update(gt, { scared: between(lt, 2.0, 4.1), look: 0.8, shake: between(lt, 4.2, 6.1) ? 1 : 0, point: pt, crest: between(lt, 2.0, 4.1) ? 0.5 : 0.08, talk: lt > 4.3 && Math.sin(lt * 2) > -0.6, clip: true, yaw: lt > 6.1 ? -0.1 : 0.15 });
      if (lt > 1.9) fishes.forEach((f, i) => { f.visible = true; const bk = ease(lt, 7.3, 8.0), p = world(chain.arms[0], 0, -0.62, 0.1); f.position.set(p.x - 0.32 + i * 0.3, p.y + 0.02 + 0.1 * i - 0.5 * bk + (1 - back(clamp((lt - 1.9 - i * 0.15) / 0.3))) * -0.6, p.z + 0.2); f.rotation.set(0, 0, 1.2 + 0.25 * Math.sin(lt * 5 + i) - bk); });
      if (between(lt, 5.4, 9)) { mpos(2.75, 0, -0.6, -0.55); mango.update(gt, { outfit: 'tee', eyes: 'wide', look: -0.8, mouth: 'o' }); }
      seen(2.0, 4.1, chain.headG, [0, 1.1, 0], (x, y, a_) => bubble('每周多两条，懂？', x - 40, y - 20, 46, a_)); seen(4.3, 6.1, bird.headG, [0, 1.5, 0], (x, y, a_) => bubble('不行！', x + 40, y - 30, 64, a_, '#ffe14a'));
      camPos = [0.1, 2.9, 11.8]; camTgt = [0.05, 1.95, 0.6]; if (lt > 6.1) { camPos = [-0.55, 3.4, 15.2]; camTgt = [-0.68, 2.3, 0]; } if (between(lt, 2.0, 4.1)) { camPos = [0.2, 2.6, 10.2]; camTgt = [0.1, 1.75, 1.0]; }
      break;
    }
    case 'bank': {   // 8. 夜里填申请, 一条一条涂黑, 停在最后一条
      env('living'); NIGHT(); petals.visible = false; bloom.strength = 0.3; phoneM.visible = true; const sc = between(lt, 2.6, 4.75), oh = lt > 6.4; inBox({ x: -0.05 });
      mango.update(gt, { outfit: 'tee', sit: true, eyes: oh ? 'wide' : sc ? 'happy' : 'normal', brow: oh ? 'up' : 'none', mouth: oh ? 'o' : sc ? 'smile' : lt > 5.2 ? 'flat' : 'w', sweat: oh, ears: oh ? 0.9 : 0, puff: between(lt, 6.4, 6.9) ? 0.6 : 0, tremble: oh ? 1.2 : 0, lookY: oh ? 0 : 0.7, look: oh ? 0.9 : 0.4, pitch: oh ? 0 : 0.14, yaw: oh ? 0.35 : 0.15, arm: [{ x: -1.35, z: -0.12, bend: -0.35 }, { x: -1.35 + (sc ? 0.14 * Math.sin(lt * 26) : 0), z: -0.12 + (sc ? 0.1 * Math.sin(lt * 26) : 0), bend: -0.35 }] });
      L((r) => drawBank(r)); L((r) => { if (between(r, 2.7, 4.7)) pop('唰唰唰', 250, 740, 66, INK, r - 2.7); });
      camPos = [0.5, 4.0, 12.2]; camTgt = [0.5, 1.5, 0]; if (oh) { camPos = [0.45, 3.5, 10.6]; camTgt = [0.45, 1.6, 0]; }
      break;
    }
    case 'ref': {   // 9. 上下分屏视频电话 → 推荐信
      const thumb = between(lt, 2.6, 5.2); push = false; petals.visible = false;
      if (part === 'steve') { env('cafe'); setSky('#f3b79a', '#ffe9cf'); warm.intensity = 2.2; warm.position.set(0, 3.5, 3); put(steve, 0.3, 0.12, -0.35, 0); steve.root.scale.setScalar(1.12); pot.visible = false; em.position.x = 2.1; steve.update(gt, { talk: between(lt, 1.0, 4.6), nod: lt > 1.0, brow: true }); const up_ = back(clamp((lt - 2.6) / 0.3)) * (1 - ease(lt, 5.2, 5.5)); steveThumb.visible = thumb; if (thumb) steve.arms[1].rotation.set(-2.35 * up_, 0, 0.42 * up_ + 0.06 * Math.sin(lt * 7)); camPos = [0, 2.2, 12]; camTgt = [0, 1.22, 0]; crop = 'bottom'; seen(2.7, 5.4, steve.headG, [0, 1, 0], (x, y, a_) => bubble("You'll be right, mate!\n放心，没问题的！", 240, 1085, 38, a_, '#ffe14a')); }
      else { env('living'); lamp.visible = true; inBox(); if (lt < 5.5) { phoneM.visible = false; mango.update(gt, { outfit: 'tee', sit: true, eyes: lt > 3.4 ? 'happy' : 'normal', mouth: lt > 3.4 ? 'grin' : 'w', brow: lt < 3.2 ? 'worry' : 'none', sweat: lt > 3.4, lookY: 0.4, twitch: lt > 3.4, arm: [{ x: -1.3, z: -0.1, bend: -0.3 }, lt > 3.2 ? { x: -2.2 + 0.05 * Math.sin(lt * 30), z: 0.35, bend: -0.2 } : { x: -1.3, z: -0.1, bend: -0.3 }] }); camPos = [0, 3.0, 9.6]; camTgt = [0, 1.92, 0]; crop = 'top'; }
        else { mango.update(gt, { outfit: 'tee', sit: true, eyes: lt > 8 ? 'half' : 'wide', mouth: lt > 8 ? 'flat' : 'o', brow: lt > 8 ? 'flat' : 'up', lookY: -0.6, pitch: -0.12, ears: 0.3, arm: [{ x: -0.6, z: 0.2 }, { x: -0.6, z: 0.2 }] }); camPos = [0, 3.6, 13.0]; camTgt = [0, 2.75, 0]; push = true; } }
      break;
    }
    case 'mail': {   // 10. 三天后: 胡须一抖, 深吸一口气, 点开
      env('living'); warm.intensity = 1.5; warm.position.set(1, 4, 3); lamp.userData.sh.material.emissiveIntensity = 0; inBox(); phoneM.visible = true; const got = lt > 1.3, inh = ease(lt, 2.6, 3.8) - ease(lt, 4.1, 4.3); mango.root.position.y += 0.12 * inh;
      mango.update(gt, { outfit: 'tee', sit: true, eyes: lt < 1.3 ? 'half' : inh > 0.3 ? 'closed' : 'wide', mouth: inh > 0.2 ? 'o' : got ? 'wobble' : 'flat', brow: got ? 'up' : 'flat', puff: 0, squash: -0.28 * inh, swivel: between(lt, 1.3, 1.9), ears: 0, lookY: 0.6, tremble: got ? 0.7 : 0, sweat: got, arm: [{ x: -1.35, z: -0.12, bend: -0.35 }, { x: lt > 4.3 ? -1.65 : -1.35, z: -0.12, bend: -0.35 }] });
      L((r) => drawMail(r)); seen(2.8, 4.1, mango.headPivot, [0, 0.4, 0], (x, y, a_) => pop('吸——', x + 310, y - 60, 72, SKY, a_)); camPos = [0, 3.6, 11.6]; camTgt = [0, 2.25, 0];
      break;
    }
    case 'unfort': {   // 11. Unfortunately → 音乐停, 耳朵和樱桃一点点耷拉
      env('living'); warm.intensity = 1.0; lamp.userData.sh.material.emissiveIntensity = 0; petals.visible = sparkle.visible = false; const cut = lt > 3.2, sad = cut ? ease(lt, 3.7, 6.0) : 0; inBox(); hemi.color.set('#dfe4ff'); hemi.intensity = lerp(1.4, 1.1, ease(lt, 0.4, 1.2)); push = true;
      mango.update(gt * 0.3, { outfit: 'tee', sit: true, open: 1, eyes: sad > 0.75 ? 'half' : 'normal', mouth: 'flat', brow: sad > 0.4 ? 'worry' : 'none', ears: sad, droop: sad, lookY: 0.3, tailAmp: 0, arm: [{ x: -1.35, z: -0.12, bend: -0.35 }, { x: -1.35, z: -0.12, bend: -0.35 }] }); phoneM.visible = !cut;
      if (!cut) { L((r) => { ctx.fillStyle = 'rgba(40,24,56,0.45)'; ctx.fillRect(0, 0, W, H); drawEmail(r); }); camPos = [0, 3.0, 9.6]; camTgt = [0, 1.9, 0]; } else { camPos = [0, 2.6, 7.4]; camTgt = [0, 1.72, 0]; L((r) => { if (r > 5.4) pop('……', 905, 660, 90, INK, r - 5.4); }); }
      break;
    }
    case 'end': {    // 12. 从里面把盖子一片片合上 → 侧面写着"一居室" → 片尾卡 → 冰箱亮起, 七双眼睛
      env('living'); hemi.color.set('#ffdcc0'); hemi.intensity = 1.2; sun.color.set('#ffc890'); sun.intensity = 1.5; warm.intensity = 7; warm.position.set(2.0, 3.2, 1.5); lWin.color.set('#f2a98c'); petals.visible = false; const down = ease(lt, 0.9, 1.5); inBox({ y: 0.3 - 2.5 * down }); if (down < 0.98) mango.update(gt, { outfit: 'tee', sit: true, eyes: lt < 0.8 ? 'normal' : 'half', mouth: lt < 0.8 ? 'smile' : 'flat', ears: 0.5, droop: 0.6, arm: [{ x: 0, z: 0.05 }, { x: 0, z: 0.05 }], tailAmp: 0 });
      setFlaps(ease(lt, 2.5, 2.85), ease(lt, 2.05, 2.35), ease(lt, 1.35, 1.65), ease(lt, 1.7, 2.0), gt); const jig = Math.exp(-Math.max(0, lt - 2.85) * 7) * (lt > 2.85 ? 1 : 0); carton.rotation.z = 0.05 * jig * Math.sin(lt * 40); carton.position.y = 0; L((r) => { [1.6, 1.95, 2.3, 2.8].forEach((T, i) => { if (between(r, T, T + 0.35)) pop('啪', 300 + i * 160, 760 + (i % 2) * 60, 64, ORANGE, r - T); }); });
      camPos = [0.5, 5.6, 9.8]; camTgt = [0, 0.3, 0.1];
      break;
    }
  }
  return { camPos, camTgt, push, fov, shake, crop };
}

function render3D(camTgt, gtA) {
  hemi.intensity *= 0.88; sun.intensity *= 0.9; warm.intensity *= 0.7; bloom.strength = bloom.strength > 0.25 ? 0.12 : 0.02;
  camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gtA; petals.material.uniforms.uTime.value = gtA;
  sparkle.position.set(camTgt[0], 0, camTgt[2]); petals.position.copy(sparkle.position); composer.render();
}
let last3D = '';
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, rt = gt - STARTS[i];
  // 定格: 画面时间停住, 之后从停住的地方直接跳到当前时间 (动作时间点都按真实时间写)
  let lt = rt, fz = 0; const frozen = sc.freeze && rt >= sc.freeze[0] && rt < sc.freeze[0] + sc.freeze[1];
  if (frozen) { lt = sc.freeze[0] - 1e-3; fz = rt - sc.freeze[0]; }
  const gtA = STARTS[i] + lt; labels = [];
  const split = name === 'ref' && lt < 5.5;
  for (const part of split ? ['mango', 'steve'] : ['mango']) {
    const { camPos, camTgt, push, fov, shake, crop } = setup(name, lt, dur, gtA, rt, part);
    let k = push ? 1 - 0.07 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) : 1;
    if (frozen) k *= 1 - 0.08 * back(fz / 0.3);
    const sh = frozen ? 0 : shake;
    const T = new THREE.Vector3(...camTgt), pos = new THREE.Vector3(...camPos).sub(T).multiplyScalar(k).add(T);
    const hand = frozen ? 0 : push ? 1 : 0.2;
    pos.x += hand * 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(T);
    // 定格 (推镜头结束后) 和片尾全黑时 3D 画面不变, 沿用上一帧
    const still = (frozen && fz > 0.36) || (name === 'end' && rt > 4.7), key = `${name}${still}`;
    if (!still || key !== last3D) render3D(camTgt, gtA); last3D = key;
    if (crop) { ctx.drawImage(renderer.domElement, 0, 480 * SS, W * SS, 960 * SS, 0, crop === 'top' ? 0 : 960, W, 960); continue; }
    if (frozen) ctx.filter = 'saturate(0.55) contrast(1.06)';
    ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  }
  if (split) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 951, W, 18); pill('芒果 · 纸箱', 180, 900, 34, 'rgba(66,38,63,0.75)'); pill('Steve · 咖啡店', 850, 1020, 34, 'rgba(66,38,63,0.75)'); }
  if (frozen) { const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (name !== 'end') { drawScreenText(sc, rt); }
  labels.forEach(f => f(rt));
  if (name === 'ref') drawLetter(rt);
  if (frozen) stamp(sc.freeze[2], 540, sc.freeze[4], fz - 0.15, sc.freeze[3], 68, -0.07);
  if (name === 'end') {
    const d = clamp((rt - 4.0) / 0.6); ctx.fillStyle = `rgba(20,14,36,${0.96 * d})`; ctx.fillRect(0, 0, W, H);
    if (between(rt, 4.5, 7.0)) {
      const a = back((rt - 4.5) / 0.5) * (1 - ease(rt, 6.8, 7.0)); ctx.save(); ctx.translate(540, 860); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -190, 900, 380, 36); ctx.fill();
      txt('墨尔本打工猫  第3集', 0, -100, 66, INK); txt('下集：搬进合租屋', 0, 8, 62, ORANGE); txt('七只猫抢一个冰箱', 0, 104, 54, '#8a5a7a'); ctx.restore();
    }
    if (rt > 7.1) {   // 黑暗里冰箱门开了一条缝, 七双眼睛一双一双亮起来
      const o = ease(rt, 7.1, 7.5), g = ctx.createLinearGradient(540 - 300 * o, 0, 540 + 300 * o, 0); g.addColorStop(0, 'rgba(255,236,170,0)'); g.addColorStop(0.5, `rgba(255,240,190,${0.55 * o})`); g.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 380, W, 1000); ctx.fillStyle = '#fff6d8'; ctx.fillRect(540 - 22 * o, 470, 44 * o, 640);
      [[230, 640], [840, 610], [200, 850], [870, 830], [330, 1040], [760, 1050], [545, 1180]].forEach(([x, y], j) => { const u = clamp((rt - 7.6 - j * 0.13) / 0.1); if (u <= 0) return; const bl = (rt * 1.0 + j * 0.37) % 1.6 < 0.1 ? 0.1 : 1; for (const s of [-1, 1]) { ctx.fillStyle = CATS[j].iris; ctx.beginPath(); ctx.roundRect(x + s * 46 - 34, y - 38 * u * bl, 68, 76 * u * bl, 14); ctx.fill(); const pw = rt > 8.8 ? 50 : 18; ctx.fillStyle = '#1b1218'; ctx.beginPath(); ctx.roundRect(x + s * 46 - pw / 2, y - 32 * u * bl, pw, 64 * u * bl, 8); ctx.fill(); if (bl === 1) { ctx.fillStyle = '#fff'; ctx.fillRect(x + s * 46 - 20, y - 24, 15, 15); } } });
      bubble('谁动了我的罐头？', 540, 760, 60, rt - 8.8, '#ffe14a');
    }
  }
  drawCaption(sc, rt);
  if (rt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - rt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.4) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.4) / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
// 封面: 从队尾往门口看, 整条队伍同时回头盯着镜头; 队尾 (最前景) 是捏着四折纸的芒果
window.renderCover = () => {
  labels = []; const t = 1.6; setup('hook', 1.6, 6, t, t); door.rotation.y = -0.75; hemi.intensity = 1.65; const cam = new THREE.Vector3(0.3, 5.6, 28.6);
  crowd.forEach((c, i) => { const s = i % 2 ? 0.62 : -0.62, z = 19.0 - i * 0.5; if (z < 2) { c.root.visible = false; return; } put(c, s + 0.25 * Math.sin(i * 1.3), 0, z, Math.PI); c.root.rotation.y = 0.25 * Math.sin(i * 2.1); c.update(t, { still: true, expr: 'mid', yaw: -c.root.rotation.y * 0.8, pitch: -0.1 }); });
  mpos(0.75, 0, 20.9, 0.02); mango.update(t, { outfit: 'tee', tote: true, eyes: 'wide', brow: 'worry', mouth: 'wobble', sweat: true, ears: 0.4, arm: [{ x: -1.25, z: -0.2, bend: -0.3 }, { x: -1.25, z: -0.2, bend: -0.3 }] }); holdSheet(0, t, 0.42, 0.8, 0.8); sunAt(0, 0, 18, 4, 11, 7);
  camera.fov = 40; camera.updateProjectionMatrix(); camera.position.copy(cam); camera.lookAt(0.1, 2.35, 18); render3D([0, 1, 18], t); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  txt('一居室', 540, 370, 200, '#ffe14a', '#5a2a48', 36); txt('八十只猫来看', 540, 560, 128, '#ffffff', '#5a2a48', 28); pill('墨尔本打工猫  第3集', 540, 1800, 50, RED);
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
