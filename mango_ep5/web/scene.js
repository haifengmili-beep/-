// 《墨尔本打工猫 第五集：三十八度的圣诞老人》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './util.js';
import { makeMango, makeSteve, makeBunny, makeKoala, makeGolden, makeCustomer, CUSTOMERS, makeJug } from './chars.js';
import { makeSuit, makeSantaHat, makeIce, makeHail, makeThermo, makeTree } from './chars5.js';
import { makeMate } from './chars3.js';

const W = 1080, H = 1920;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字 (字符串, 或 [[出现时间, 文字]]), cap 字幕 [[出现时间, 中文, 英文]],
// freeze [开始, 时长, 盖章字, 颜色, 盖章 y]
const RED = '#e8455f', INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';
const SCENES = [
  { dur: 6, name: 'hook', scrY: 205, scr: [[1.35, '12月25日 下午1:00　38°C']], freeze: [0.85, 0.5, '', RED, 1130],
    cap: [[1.35, '圣诞节，墨尔本三十八度。', 'Christmas Day. Melbourne. 38 degrees.'], [3.0, '我穿了两层毛：', "I'm wearing two coats of fur:"], [4.1, '一层我自己的，\n一层圣诞老人的。', "one is mine, one is Santa's."]] },
  { dur: 8, name: 'eve', scrY: 205, scr: [[0.25, '昨天'], [2.3, '圣诞节附加费 15%']], freeze: [6.5, 1.4, '毛：+1 层', RED, 1530],
    cap: [[0.2, '昨天 Steve 说，圣诞节照常开门，', 'Yesterday Steve said: we open on Christmas.'], [2.3, '菜单加收节假日附加费。', 'With a public holiday surcharge.'], [4.2, '客人多付一点钱，', 'Customers pay a little more.'], [5.8, '我多穿一层毛。', 'I wear a little more fur.']] },
  { dur: 8, name: 'mirror', scrY: 205, scr: '尺码：袋熊', freeze: [6.4, 1.5, '请轻放', RED, 1530],
    cap: [[0.2, '衣服是 Steve 去年穿的。', 'It was Steve\'s suit last year.'], [2.1, '袋熊是方的，衣服也是方的。', 'Wombats are square. So is the suit.'], [4.7, '我穿上像一个会走路的快递箱。', 'I look like a parcel that can walk.']] },
  { dur: 7, name: 'morning', scrY: 205, scr: '上午10:00　32°C', freeze: [5.6, 1.3, '全街唯一赢家', ORANGE, 1530],
    cap: [[0.2, '早上十点，三十二度。', '10 a.m. 32 degrees.'], [2.0, '整条街只有一只猫很开心：', 'Only one cat on the street was happy:'], [4.2, '我们家的无毛猫。', 'our hairless housemate.']] },
  { dur: 8, name: 'steam', scrY: 205, scr: [[0.3, '上午11:30　35°C'], [2.4, '点单：热 flat white ×12']], freeze: [6.3, 1.5, '胡子：已蒸熟', RED, 1530],
    cap: [[0.2, '三十五度，客人点得最多的，', "35 degrees. And the bestseller?"], [2.3, '还是热 flat white（澳白）。', 'Still a HOT flat white.'], [4.3, '每打一杯奶，\n蒸汽都喷在我胡子上。', 'Every jug steams my beard too.']] },
  { dur: 9, name: 'photo', scrY: 205, scr: '合影区：和圣诞老人拍照', freeze: [7.35, 1.6, '', RED, 1130],
    cap: [[0.2, '门口还有和圣诞老人合影。', 'There were also photos with Santa.'], [2.3, '小考拉问我，\n你的胡子为什么在滴水？', 'A little koala asked: why is your beard dripping?'], [5.7, '我说，北极化了。', 'I said: the North Pole melted.']] },
  { dur: 7, name: 'cold', scrY: 205, scr: '冷库 2°C',
    cap: [[0.2, '中午我躲进冷库，', 'At noon I hid in the cool room.'], [2.4, '终于明白，\n我梦游为什么总去开冰箱。', 'Now I know why I sleepwalk to the fridge.']] },
  { dur: 9, name: 'noon', scrY: 205, scr: '下午1:00　38°C', freeze: [7.5, 1.4, '确诊：热傻了', ORANGE, 1530],
    cap: [[0.2, '下午一点，三十八度。', '1 p.m. 38 degrees.'], [1.6, 'Steve 往我头上放了块冰，冰没了。', 'Steve put ice on my head. The ice was gone.'], [4.3, '黄雨衣兔子还撑着伞，', 'The raincoat bunny had her umbrella up.'], [6.2, '我觉得她热傻了。', "I think the heat got to her."]] },
  { dur: 10, name: 'front', scrY: 205, scr: '', freeze: [8.5, 1.45, '更正：她没傻', MINT, 1530],
    cap: [[1.0, '三点，风从海那边吹过来。', '3 p.m. The wind came in from the sea.'], [3.0, '十五分钟，\n三十八度掉到二十一度，', 'In fifteen minutes, 38 dropped to 21.'], [5.4, '还下起了冰雹。', 'Then came the hail.']] },
  { dur: 9, name: 'hug', scrY: 205, scr: '和圣诞老人取暖：排队中', freeze: [7.4, 1.5, '全街顶流', RED, 1530],
    cap: [[0.2, '上午大家排队跟圣诞老人合影，', 'This morning they queued for photos with Santa.'], [2.6, '下午排队抱圣诞老人取暖。', 'This afternoon they queued to hug him for warmth.'], [5.0, '第一个扑上来的是无毛猫。', 'First in line: the hairless cat.']] },
  { dur: 11, name: 'back', scrY: 205, scr: '', freeze: [9.4, 1.55, '顶流的是衣服', LAV, 1530],
    cap: [[0.2, '然后 Steve 拍拍我：', 'Then Steve tapped my shoulder:'], [1.4, 'mate，衣服能还我吗？', '"Mate, can I have the suit back?"'], [5.6, '袋熊穿上正合身，', 'On a wombat, it fits perfectly.'], [7.5, '队伍跟着衣服走了。', 'And the queue left with the suit.']] },
  { dur: 15, name: 'end', scr: '',
    cap: [[0.9, '问题不大。', 'No big deal.'], [2.9, '我本来就穿着一身毛，', "I've had a fur coat all along."], [4.9, '热了一上午，\n下午终于派上用场。', 'Useless all morning. Finally useful this afternoon.'], [8.1, '', '']] },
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
const gradeP = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, heat: { value: 0 }, time: { value: 0 } },   // heat: 热浪扭曲
  vertexShader: `varying vec2 vUv0; void main(){ vUv0 = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float heat, time; varying vec2 vUv0;
    void main(){ vec2 vUv = vUv0 + heat*vec2(sin(vUv0.y*85.0 + time*7.0) + 0.6*sin(vUv0.y*37.0 - time*4.0), 0.4*sin(vUv0.x*40.0 + time*5.0))*(0.35 + smoothstep(0.1, 0.45, abs(vUv0.x - 0.42))); vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 b = (texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv-vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb + texture2D(tDiffuse, vUv-vec2(0.,px.y)).rgb)*0.25;
      c = clamp(c + (c - b)*0.35, 0.0, 1.0);
      c = clamp((c - 0.015)/0.985, 0.0, 1.0);
      c = mix(c, c*c*(3.0-2.0*c), 0.25);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = clamp(mix(vec3(l), c, 1.12), 0.0, 1.0);
      gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(gradeP); const gradeU = gradeP.uniforms;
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

const label = (w, h, pw, ph, draw, o = {}) => { const m = plane(pw, ph, std('#ffffff', { map: canvasTex(w, h, draw), roughness: 0.9, ...o })); m.castShadow = false; return m; };
const zh = (g, s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
const at = (m, x, y, z, p) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
const boards = (c1, c2, n = 8) => { const t = canvasTex(64, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < n; i++) g.fillRect(0, i * h / n, w, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

const winLight = new THREE.PointLight('#dff1ff', 0, 9, 1.5); scene.add(winLight);

// ------------------------------------------------------------------ 巷子: 左边是咖啡店正面 (z=-1.4, 到 x=0.3 为止), 右边巷子一直通到天边
const lane = new THREE.Group(); scene.add(lane); const thermo = makeThermo(), whiteClouds = new THREE.Group(), grey = new THREE.Group(), corner = new THREE.Group(), flags = []; let cloudM, laneTable; const LX = 0.3, RX = 2.75;
{
  const brick = (h1, s1, l1) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = `hsl(${h1},${s1 - 6}%,${l1 - 13}%)`; g.fillRect(0, 0, w, h); const r = rng(4); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = `hsl(${h1 + r() * 7},${s1 + r() * 8}%,${l1 + r() * 7}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const bt = brick(8, 58, 52), bw = (w, h, x, y, z, ry = 0, tex = bt) => { const m = plane(w, h, std('#ffffff', { map: tex.clone() })); m.material.map.repeat.set(w / 1.7, h / 1.7); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; lane.add(m); return m; };
  const st = canvasTex(256, 256, g => { g.fillStyle = '#a89a9c'; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 256; x += 48) { g.fillStyle = `hsl(${20 + r() * 20},${12 + r() * 8}%,${70 + r() * 10}%)`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 7); g.fill(); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(12, 20); const fl = plane(26, 44, std('#ffffff', { map: st })); fl.rotation.x = -Math.PI / 2; fl.position.z = -12; lane.add(fl);
  bw(9, 5.2, LX - 4.5, 2.6, -1.4); bw(26, 5.2, LX, 2.6, -14.4, Math.PI / 2, brick(24, 62, 60)); bw(34, 4.6, RX, 2.3, -11, -Math.PI / 2, brick(200, 34, 60));
  at(box(9.2, 0.2, 0.5, '#fff1dc', 0.04), LX - 4.5, 5.2, -1.4, lane); at(box(0.3, 0.18, 26, '#fff1dc', 0.04), LX, 5.2, -14.4, lane); at(box(0.3, 0.18, 34, '#fff1dc', 0.04), RX + 0.05, 4.6, -11, lane);
  // 涂鸦墙 + 小店招牌, 沿着巷子往里
  const art = (x, z, w, h, y, ry, c, draw) => { const m = label(300, 300 * h / w, w, h, (g, W1, H1) => { g.fillStyle = c; g.fillRect(0, 0, W1, H1); draw(g, W1, H1); }); m.rotation.y = ry; at(m, x, y, z, lane); };
  art(RX - 0.02, -4.4, 4.4, 3.0, 2.0, -Math.PI / 2, '#ffd23a', (g, w, h) => { g.fillStyle = '#ff7fa6'; g.beginPath(); g.arc(w * 0.72, h * 0.6, 62, 0, 7); g.fill(); g.beginPath(); g.moveTo(w * 0.53, h * 0.5); g.lineTo(w * 0.56, h * 0.1); g.lineTo(w * 0.7, h * 0.35); g.moveTo(w * 0.74, h * 0.35); g.lineTo(w * 0.88, h * 0.1); g.lineTo(w * 0.91, h * 0.5); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * 0.6, h * 0.5, 26, 30); g.fillRect(w * 0.76, h * 0.5, 26, 30); g.fillStyle = INK; g.fillRect(w * 0.63, h * 0.52, 14, 22); g.fillRect(w * 0.79, h * 0.52, 14, 22); zh(g, '喵', w * 0.24, h * 0.66, 100, '#468cd6'); });
  art(RX - 0.02, -10.5, 5, 3.0, 2.0, -Math.PI / 2, '#ff9fc2', (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#468cd6', '#ffd23a', '#7ed08a', '#fff', '#8464c4', '#ff7a3c'][i]; g.beginPath(); g.arc(40 + i * 45, h * (0.35 + 0.3 * (i % 2)), 34, 0, 7); g.fill(); } });
  art(LX + 0.02, -6, 5, 2.6, 1.9, Math.PI / 2, '#5bbfa5', (g, w, h) => { zh(g, 'MELB', w / 2, h * 0.62, 90, '#fff'); });
  for (const [x, z, c] of [[LX + 0.5, -8, '#e8588a'], [RX - 0.5, -7, '#468cd6'], [LX + 0.5, -14, '#ffb02e'], [RX - 0.5, -15, '#7e63c8']]) { at(box(0.9, 0.08, 1.8, c, 0.03), x, 2.9, z, lane); at(box(0.8, 0.5, 0.1, '#fff7e8', 0.03), x, 3.5, z, lane); }
  // 天边: 彩色小楼
  { const r = rng(41), cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882']; for (let i = 0; i < 9; i++) { const h = 1.8 + r() * 2.4; at(box(1.5, h, 1.5, cols[i % 6], 0.04), -5 + i * 1.55, h / 2, -29, lane); } }
  // 横拉的彩旗 + 灯串
  for (const [z, y] of [[-3.2, 4.5], [-8, 4.6]]) for (let i = 0; i < 9; i++) { const u = i / 8, f = mesh(new THREE.ConeGeometry(0.16, 0.34, 3), std(['#e8455f', '#ffffff', '#3f9a62', '#ffd23a'][i % 4])); f.scale.z = 0.2; f.rotation.x = Math.PI; const p = new THREE.Group(); at(p, lerp(LX, RX, u), y - 0.55 * Math.sin(Math.PI * u), z, lane); at(f, 0, -0.16, 0, p); flags.push(p); }
  // 店面: 窗 / 雨棚 / 门 + 花环 / 招牌 / 小黑板 / 温度计
  at(box(1.9, 1.9, 0.12, '#2f6f5e', 0.03), -2.75, 2.15, -1.38, lane); at(plane(1.66, 1.66, std('#ffd98f', { emissive: new THREE.Color('#ffb84a'), emissiveIntensity: 0.35 })), -2.75, 2.15, -1.31, lane); for (const [w, h] of [[0.07, 1.7], [1.7, 0.07]]) at(box(w, h, 0.05, '#2f6f5e', 0.01), -2.75, 2.15, -1.29, lane); for (let i = 0; i < 6; i++) { const s = at(box(0.38, 0.09, 0.95, i % 2 ? '#ffffff' : '#e0344a', 0.02), -3.7 + i * 0.38, 3.32, -0.98, lane); s.rotation.x = 0.42; }
  at(box(1.5, 2.9, 0.12, '#2f6f5e', 0.03), -5.0, 1.45, -1.36, lane); at(box(1.1, 1.3, 0.06, '#bfe0f2', 0.03), -5.0, 2.0, -1.28, lane); { const w = mesh(new THREE.TorusGeometry(0.34, 0.12, 10, 26), std('#3f9a62')); at(w, -5.0, 2.1, -1.18, lane); for (let i = 0; i < 7; i++) at(mesh(new THREE.SphereGeometry(0.06, 10, 8), std(i % 2 ? '#ffd23a' : '#e8455f')), -5 + 0.34 * Math.cos(i * 0.9), 2.1 + 0.34 * Math.sin(i * 0.9), -1.05, lane); }
  const sg = label(520, 130, 2.9, 0.72, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c98a3a'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); zh(g, 'COFFEE 咖啡', w / 2, 90, 68, '#ffe7a6'); }); at(sg, -2.9, 4.35, -1.36, lane);
  thermo.root.scale.setScalar(1.15); at(thermo.root, -0.72, 4.28, -1.3, lane);
  // 户外桌凳
  laneTable = new THREE.Group(); at(laneTable, 1.55, 0, -2.4, lane); { const c = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 32), std('#ffffff')); at(c, 0, 1.05, 0, laneTable); at(box(0.1, 1.05, 0.1, '#4a3a48', 0.02), 0, 0.52, 0, laneTable); const b = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24), std('#4a3a48')); at(b, 0, 0.04, 0, laneTable); for (const x of [-0.85, 0.85]) { const s = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 20), std('#e8588a')); at(s, x, 0.62, 0.1, laneTable); at(box(0.08, 0.6, 0.08, '#4a3a48', 0.02), x, 0.3, 0.1, laneTable); } }
  // 云: 白的在天上飘, 灰的从巷子尽头压过来
  lane.add(whiteClouds, grey); const wm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35 }); cloudM = std('#8a90a8', { emissive: new THREE.Color('#5c6072'), emissiveIntensity: 0.45 }); const sg_ = new THREE.SphereGeometry(1, 20, 14); { const r = rng(5); for (const [x, y, z] of [[-5, 13, -36], [3.5, 14.5, -38], [9, 11, -40]]) for (let i = 0; i < 6; i++) { const s = mesh(sg_, wm, false, false); s.scale.set(1.5 + r(), 0.7 + r() * 0.5, 1); at(s, x + (i - 2.5) * 0.9, y + r() * 0.7, z, whiteClouds); } for (let i = 0; i < 90; i++) { const s = mesh(sg_, cloudM, false, false), q = 0.9 + r() * 0.9; s.scale.set(q * 1.6, q, 1.2); at(s, (r() - 0.5) * 30, r() * 4.4, r() * 2, grey); } }
  // 合影角
  lane.add(corner); at(box(3.3, 4.4, 0.12, '#2f8f62', 0.03), -3.3, 2.2, -0.75, corner); for (let i = 0; i < 9; i++) { const s = at(box(0.2, 0.2, 0.03, i % 2 ? '#ffd23a' : '#ffffff', 0.02), -4.6 + (i * 0.73) % 2.7, 1.2 + (i * 1.13) % 2.0, -0.67, corner); s.rotation.z = 0.785; }
  const bn = label(640, 190, 3.0, 0.89, (g, w, h) => { g.fillStyle = '#e0344a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); zh(g, '和圣诞老人合影', w / 2, 86, 66, '#fff'); zh(g, 'PHOTO WITH SANTA', w / 2, 150, 46, '#ffe14a'); }); at(bn, -3.3, 3.78, -0.66, corner); const tr = makeTree(); tr.scale.setScalar(1.05); at(tr, -4.75, 0, 0.0, corner); at(box(1.1, 0.16, 0.9, '#c98b5a', 0.04), -3.3, 0.78, 0.15, corner); for (const x of [-0.4, 0.4]) at(box(0.14, 0.75, 0.14, '#a86d45', 0.02), -3.3 + x, 0.37, 0.15, corner);
  for (const [x, z, c, r2] of [[-2.0, 0.0, '#5ab0ee', '#ffd23a'], [-1.95, 0.55, '#ff9fc2', '#e8455f']]) { at(box(0.55, 0.5, 0.5, c, 0.03), x, 0.25, z, corner); at(box(0.1, 0.52, 0.52, r2, 0.02), x, 0.25, z, corner); }
}
// k: 灰云推进 0..1
function clouds(k, t) { grey.visible = k > 0.001; grey.position.set(0.9 + 0.3 * Math.sin(t * 0.3), lerp(1.2, 4.5, k), -36); grey.scale.set(1, lerp(0.35, 3.3, k), 1); whiteClouds.position.x = (t * 0.12) % 6; whiteClouds.visible = k < 0.8; }

// ------------------------------------------------------------------ 咖啡店里 (第二集那间): 菜单写着附加费
const cafe = new THREE.Group(); scene.add(cafe); const pendants = []; const cPhone = new THREE.Group(); let cScr, xbox; const em = new THREE.Group(), counterG = new THREE.Group(); cafe.add(counterG);
{
  const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e5cfae'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = '#fbecd2'; g.fillRect(x + 2, y + 2, 60, 28); } }); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(6, 4);
  const ft = canvasTex(256, 256, g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#5a4a66' : '#f1e0c8'; g.fillRect(x * 64, y * 64, 64, 64); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(5, 5); const fl = plane(16, 16, std('#ffffff', { map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.z = 3; cafe.add(fl); at(plane(16, 10, std('#ffffff', { map: tiles })), 0, 5, -2.2, cafe);
  const menu = label(560, 470, 2.9, 2.43, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98252'; g.lineWidth = 18; g.strokeRect(0, 0, w, h); zh(g, 'MENU 菜单', w / 2, 72, 50, '#fff'); [['Flat white 澳白', '5.0'], ['Latte 拿铁', '5.0'], ['Long black 黑咖啡', '4.5'], ['Magic 魔法咖啡', '5.0']].forEach(([a, b], i) => { zh(g, a, 46, 136 + i * 50, 36, i % 2 ? '#ffe7a6' : '#fff', 'left'); zh(g, b, w - 46, 136 + i * 50, 36, '#fff', 'right'); }); g.fillStyle = '#ffe14a'; g.fillRect(28, 322, w - 56, 116); zh(g, '圣诞节附加费 +15%', w / 2, 372, 48, '#e0344a'); zh(g, 'Christmas Day surcharge 15%', w / 2, 420, 33, INK); }); at(menu, -0.35, 4.25, -2.17, cafe); cafe.userData.menu = menu;
  const wt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c98b5a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(120,70,40,0.35)'; g.fillRect(x, 0, 3, h); } }); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(4, 1); at(box(8, 1.1, 0.9, std('#ffffff', { map: wt }), 0.04), 0, 0.55, 1.0, counterG); at(box(8.1, 0.08, 1.0, '#fff4e6', 0.02), 0, 1.14, 1.0, counterG);
  at(em, 1.35, 1.18, 0.72, counterG); const steel = std('#dfe3ea', { metalness: 0.6, roughness: 0.3 }), red = std('#e2574c'); at(box(1.3, 0.95, 0.7, steel, 0.06), 0, 0.48, 0, em); at(box(1.32, 0.18, 0.72, red, 0.03), 0, 0.76, 0, em); for (const x of [-0.3, 0.3]) { at(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), steel), x, 0.24, 0.4, em); at(box(0.06, 0.06, 0.3, '#2b2b33', 0.02), x, 0.16, 0.55, em); } for (let i = 0; i < 4; i++) at(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.17, 16), std(['#ffffff', '#f6b3c7', '#9fd0f0', '#ffffff'][i])), -0.45 + i * 0.3, 1.04, 0, em); const wd = at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), steel), -0.78, 0.55, 0.32, em); wd.rotation.z = -0.35;
  for (const x of [-1.5, 1.4]) { const g_ = new THREE.Group(); at(g_, x, 6.4, 0.6, cafe); at(box(0.02, 1.4, 0.02, '#333', 0.005), 0, -0.7, 0, g_); at(mesh(new THREE.ConeGeometry(0.34, 0.32, 24, 1, true), std('#2f6f5e', { side: THREE.DoubleSide })), 0, -1.5, 0, g_); at(mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c4' }), false, false), 0, -1.6, 0, g_); pendants.push(g_); }
  // 圣诞灯串
  for (let i = 0; i < 16; i++) { const u = i / 15; at(mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: ['#ff5a6a', '#ffe14a', '#7dffb0', '#7ec8ff'][i % 4] }), false, false), lerp(-3, 3, u), 0.95 - 0.12 * Math.abs(Math.sin(u * 12)), 1.49, counterG); }
  at(cPhone, 0.18, 1.36, 1.3, cafe); cPhone.rotation.set(-0.35, 0.1, 0.0); at(box(0.32, 0.56, 0.04, '#2b2533', 0.04), 0, 0, 0, cPhone); cScr = mesh(new THREE.PlaneGeometry(0.27, 0.49), new THREE.MeshBasicMaterial({ color: '#2a3350' }), false, false); at(cScr, 0, 0, 0.024, cPhone);
  xbox = new THREE.Group(); at(xbox, 1.3, 0, 2.2, cafe); const cd = std('#e2bd8c'); at(box(1.1, 0.7, 0.8, cd, 0.02), 0, 0.35, 0, xbox); for (const s of [-1, 1]) { const f = at(box(0.4, 0.03, 0.8, '#d2a670', 0.01), s * 0.7, 0.62, 0, xbox); f.rotation.z = -s * 0.7; } at(label(240, 110, 0.9, 0.41, g => { g.fillStyle = '#e2bd8c'; g.fillRect(0, 0, 240, 110); zh(g, '圣诞 XMAS', 120, 70, 44, '#a81f36'); }), 0, 0.34, 0.41, xbox);
}
// 柜台反打: 从芒果这边看出去, 金毛趴在台面上, 后面一长串客人
const queueS = new THREE.Group(); scene.add(queueS);
{ const fl = plane(16, 20, std('#e8b98a')); fl.rotation.x = -Math.PI / 2; fl.position.z = -4; queueS.add(fl); at(plane(16, 10, std('#3f9f94')), 0, 5, -9, queueS); at(box(16, 0.3, 0.1, '#fff', 0.02), 0, 0.15, -8.9, queueS); for (const x of [-1.9, 1.9]) { at(plane(2.6, 3.2, new THREE.MeshBasicMaterial({ color: '#fff3c0' })), x, 3.7, -8.95, queueS); for (const [w, h] of [[0.12, 3.3], [2.7, 0.12]]) at(box(w, h, 0.08, '#ffffff', 0.02), x, 3.7, -8.9, queueS); } at(box(9, 0.12, 1.1, '#fff4e6', 0.03), 0, 1.2, 1.75, queueS); at(box(9, 1.2, 0.9, '#c98b5a', 0.03), 0, 0.58, 1.75, queueS); for (let i = 0; i < 12; i++) at(mesh(new THREE.ConeGeometry(0.2, 0.4, 3), std(['#e8455f', '#ffffff', '#ffd23a'][i % 3])), -3.3 + i * 0.6, 6.0 - 0.3 * Math.sin(i / 11 * Math.PI), -7, queueS).rotation.x = Math.PI; }

// ------------------------------------------------------------------ 后厨: 墙上开一扇"镜子", 镜子里是真的镜像世界 (z 翻转)
const backR = new THREE.Group(); scene.add(backR); const mirrorW = new THREE.Group(), MX = -0.05, MW = 2.5, MH = 3.7, MZ = -1.4; mirrorW.scale.z = -1; mirrorW.position.z = 2 * MZ; backR.add(mirrorW);
{ const wt = boards('#8fd0c4', '#74bbae', 8); const wall = (x0, x1, y0, y1) => { const m = plane(x1 - x0, y1 - y0, std('#ffffff', { map: wt.clone() })); m.material.map.repeat.set(1, (y1 - y0) / 2.6); m.material.map.offset.y = y0 / 2.6; m.position.set((x0 + x1) / 2, (y0 + y1) / 2, MZ); backR.add(m); }; wall(-9, MX - MW / 2, 0, 9); wall(MX + MW / 2, 9, 0, 9); wall(MX - MW / 2, MX + MW / 2, 0, 0.25); wall(MX - MW / 2, MX + MW / 2, 0.25 + MH, 9);
  const g = '#c98a3a', cy = 0.25 + MH / 2; for (const s of [-1, 1]) at(box(0.16, MH + 0.3, 0.18, g, 0.04), MX + s * (MW / 2 + 0.05), cy, MZ + 0.05, backR); for (const s of [-1, 1]) at(box(MW + 0.26, 0.16, 0.18, g, 0.04), MX, cy + s * (MH / 2 + 0.05), MZ + 0.05, backR);
  const fl = plane(18, 14, std('#e2a97a')); fl.rotation.x = -Math.PI / 2; fl.position.z = MZ + 7; backR.add(fl); const f2 = plane(18, 14, std('#d39c74')); f2.rotation.x = -Math.PI / 2; f2.position.z = MZ - 7; backR.add(f2); at(plane(18, 10, std('#a9c9ea')), 0, 5, MZ - 6, backR); for (const [x, c] of [[-0.6, '#ffe14a'], [0.9, '#ff9fc2']]) at(box(0.9, 1.2, 0.1, c, 0.02), x, 3.6, MZ - 5.9, backR);
  const shine = mesh(new THREE.PlaneGeometry(0.34, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }), false, false); shine.rotation.z = -0.5; at(shine, MX + 0.55, cy, MZ + 0.01, backR); backR.userData.shine = shine;
  at(box(1.7, 0.1, 0.6, '#b9783f', 0.02), -2.55, 2.7, MZ + 0.32, backR); [['#ffffff', 0.6, -3.1], ['#e8455f', 0.44, -2.7], ['#ffd23a', 0.5, -2.3], ['#5ab0ee', 0.36, -1.95]].forEach(([c, h, x]) => at(box(0.32, h, 0.3, c, 0.05), x, 2.75 + h / 2, MZ + 0.32, backR)); at(label(300, 120, 1.3, 0.52, q => { q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 300, 120); zh(q, 'STAFF 员工', 150, 78, 52, '#2f6f5e'); }), 2.35, 3.6, MZ + 0.02, backR); }
const fallBox = box(0.62, 0.62, 0.62, '#ffb86a', 0.04); backR.add(fallBox);

// ------------------------------------------------------------------ 冷库
const coolR = new THREE.Group(); scene.add(coolR); const crate = new THREE.Group();
{ const wt = canvasTex(128, 128, g => { g.fillStyle = '#a9cdea'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#8bb6da'; g.fillRect(0, 0, 5, 128); g.fillStyle = '#c5dff3'; g.fillRect(5, 0, 5, 128); }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(12, 1); at(plane(16, 10, std('#ffffff', { map: wt })), 0, 5, -2.2, coolR); const fl = plane(16, 14, std('#8fb2cf')); fl.rotation.x = -Math.PI / 2; fl.position.z = 3; coolR.add(fl);
  const mt = std('#dfe8f2'), R = rng(3); for (const y of [0.55, 1.95, 3.35, 4.7]) { at(box(6.4, 0.09, 1.0, mt, 0.02), 0, y, -1.55, coolR); at(box(6.4, 0.07, 1.04, '#ffffff', 0.03), 0, y + 0.06, -1.55, coolR); for (let i = 0; i < 11; i++) { const l = 0.12 + R() * 0.3, c = mesh(new THREE.ConeGeometry(0.045, l, 6), std('#e6f6ff', { emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.3 }), false); c.rotation.x = Math.PI; at(c, -2.8 + i * 0.55 + R() * 0.2, y - 0.04 - l / 2, -1.05, coolR); } for (let i = 0; i < 9; i++) { const k = (i + Math.round(y * 3)) % 4, h = [0.75, 0.5, 0.62, 0.42][k]; at(box(0.44, h, 0.5, ['#ffffff', '#ffd23a', '#e8588a', '#5bbfa5'][k], 0.05), -2.75 + i * 0.68, y + 0.09 + h / 2, -1.55, coolR); if (k === 0) at(box(0.45, 0.24, 0.51, '#468cd6', 0.02), -2.75 + i * 0.68, y + 0.4, -1.55, coolR); } } for (const x of [-3.2, 3.2]) at(box(0.1, 6, 0.1, mt, 0.02), x, 3, -1.1, coolR);
  const c = std('#3f7fd0'); for (const y of [0.06, 0.34]) { for (const s of [-1, 1]) { at(box(1.5, 0.14, 0.07, c, 0.02), 0, y, s * 0.46, crate); at(box(0.07, 0.14, 0.95, c, 0.02), s * 0.74, y, 0, crate); } } at(box(1.46, 0.05, 0.92, c, 0.01), 0, 0.02, 0, crate); for (const x of [-0.72, 0, 0.72]) at(box(0.09, 0.5, 0.05, c, 0.01), x, 0.22, 0.47, crate); for (let i = 0; i < 6; i++) { const x = -0.48 + (i % 3) * 0.48, z = i > 2 ? 0.2 : -0.22; at(box(0.36, 0.7, 0.34, '#ffffff', 0.06), x, 0.4, z, crate); at(box(0.37, 0.18, 0.35, '#5ab0ee', 0.02), x, 0.52, z, crate); at(box(0.16, 0.09, 0.16, '#e8455f', 0.03), x, 0.79, z, crate); } coolR.add(crate); at(label(240, 80, 0.72, 0.24, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 80); zh(g, 'MILK 牛奶', 120, 56, 44, '#3f7fd0'); }), 0, 0.22, 0.505, crate);
  crate.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
// ------------------------------------------------------------------ 片尾彩蛋: 夜里的围栏 + 圣诞帽 + 负鼠的尾巴
const nightF = new THREE.Group(); scene.add(nightF); const eggHat = makeSantaHat(), eggTail = [];
{ for (let i = 0; i < 26; i++) at(box(0.42, 3.0, 0.1, i % 2 ? '#8a6a5a' : '#7a5c50', 0.02), -5.8 + i * 0.45, 1.35, 0, nightF); at(box(12, 0.14, 0.5, '#a07c68', 0.03), 0, 2.88, 0, nightF); for (const [x, y, s] of [[-2.6, 3.6, 2.2], [2.8, 3.9, 2.4], [1.6, 3.0, 1.6]]) at(box(s, s, s, '#3f7a58', 0.4), x, y, -4, nightF); at(mesh(new THREE.SphereGeometry(0.75, 28, 20), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), false, false), -1.5, 6.1, -9, nightF); eggHat.root.scale.setScalar(0.95); at(eggHat.root, 0.0, 3.52, 0.12, nightF); eggHat.root.rotation.z = -1.28; let par = nightF; for (let i = 0; i < 8; i++) { const s = new THREE.Group(); s.position.set(i ? 0 : -0.1, i ? -0.22 : 3.42, i ? 0 : 0.3); const k = 0.17 + 0.13 * Math.sin((i + 1) / 8 * Math.PI * 0.85); at(box(k, 0.3, k, i < 2 ? '#83838f' : '#26222c', 0.08), 0, -0.1, 0, s); par.add(s); par = s; eggTail.push(s); } }
const cR = Array.from({ length: 60 }, (_, i) => { const r = rng(i * 97 + 13); r(); return [r(), r(), r(), r()]; });

// ------------------------------------------------------------------ 角色 / 道具
const mango = makeMango(); scene.add(mango.root); const mirM = makeMango(); mirrorW.add(mirM.root); const steve = makeSteve(); scene.add(steve.root); const bunny = makeBunny(); scene.add(bunny.root); const golden = makeGolden(); scene.add(golden.root); const sph = makeMate('sph'); scene.add(sph.root);
const koala = makeKoala('#3f9a5a'); scene.add(koala.root); { const s = label(120, 120, 0.4, 0.4, g => { g.clearRect(0, 0, 120, 120); g.fillStyle = '#ffe14a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 24 : 54; g.lineTo(60 + r * Math.cos(a), 60 + r * Math.sin(a)); } g.fill(); }, { transparent: true }); at(s, 0, 0.82, 0.36, koala.bodyG); }
const roo = makeCustomer({ fur: '#d6a56a', shirt: '#5ab0ee', ear: 'long', snout: '#f6dfbf', acc: 'elf' }); scene.add(roo.root); const cust = CUSTOMERS.filter((c, i) => i !== 4).map(c => { const k = makeCustomer(c); scene.add(k.root); return k; });
const suitP = makeSuit(); scene.add(suitP.root); const ice = makeIce(); scene.add(ice); const hail = makeHail(); scene.add(hail.root); const flyHat = makeSantaHat(); scene.add(flyHat.root);
const signB = new THREE.Group(); mango.arms[1].children[0].add(signB); { signB.position.set(0.05, -0.5, 0.2); signB.rotation.x = Math.PI / 2; const s = new THREE.Group(); signB.add(s); at(box(0.09, 1.7, 0.09, '#b9783f', 0.02), 0, 0.5, 0, s); at(box(1.4, 0.84, 0.08, '#fff7e8', 0.03), 0, 1.62, 0.02, s); at(label(420, 240, 1.32, 0.755, (g, w, h) => { g.fillStyle = '#fff7e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3f9a62'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); zh(g, 'Merry Christmas', w / 2, 98, 50, '#e0344a'); zh(g, '圣诞快乐', w / 2, 184, 72, '#2f8f62'); }), 0, 1.62, 0.065, s); }
const jug = makeJug(); scene.add(jug); const iced = new THREE.Group(); golden.arms[1].add(iced); let frost; { iced.position.set(0, -0.72, 0.28); iced.rotation.x = Math.PI / 2; const gm = new THREE.MeshLambertMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.55 }); at(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.46, 24), std('#a8693c')), 0, 0.2, 0, iced); at(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.56, 24), gm), 0, 0.24, 0, iced); at(box(0.05, 0.7, 0.05, '#e8455f', 0.02), 0.05, 0.56, 0, iced); frost = new THREE.Group(); iced.add(frost); at(box(0.56, 0.5, 0.5, new THREE.MeshLambertMaterial({ color: '#b9e8ff', transparent: true, opacity: 0.72, emissive: '#8fd2f7', emissiveIntensity: 0.4 }), 0.06), 0, 0.26, 0, frost); for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(0.05, 0.24, 6), std('#eafaff')); c.rotation.x = Math.PI; at(c, -0.24 + i * 0.08, -0.08 - (i % 3) * 0.03, 0.22, frost); } }
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const steams = []; for (let i = 0; i < 56; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); steams.push(s); } let sN = 0;
const dropM = std('#6fc4f5', { emissive: new THREE.Color('#58b4ee'), emissiveIntensity: 0.4 }), drops = Array.from({ length: 14 }, () => { const m = mesh(new THREE.SphereGeometry(0.055, 12, 10), dropM, false); m.scale.y = 1.5; scene.add(m); return m; }); let dN = 0;
const leaves = Array.from({ length: 26 }, (_, i) => { const m = box(0.16, 0.02, 0.1, ['#e2983a', '#7bbf5a', '#d9653a', '#ffffff'][i % 4], 0.008); scene.add(m); return m; });
const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle); const snowP = makeSparkles(110, [6, 6, 4], '#e6f6ff', 0.8 * SS, 11, -0.3); scene.add(snowP);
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
const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
function phoneCard(age, x, y, w, h, title, col, draw) {   // 手机屏幕 (中心 x,y)
  if (age < 0) return; const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 2)); ctx.scale(k, k);
  rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 46, '#2b2533'); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.clip(); ctx.fillStyle = '#f4f1fa'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, 74); if (title) txt(title, 0, -h / 2 + 39, 34, '#fff'); draw(-w / 2, -h / 2 + 74); ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
const ENVS = { lane, cafe, queueS, backR, coolR, nightF };
const env = kind => { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; };
let labels = []; const L = (fn) => labels.push(fn);
const mpos = (x, y, z, ry = 0) => { mango.root.position.set(x, y, z); mango.root.rotation.set(0, ry, 0); };
const between = (t, a, b) => t >= a && t < b;
const world = (obj, x, y, z) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const seen = (t0, t1, obj, off, fn) => L((rt) => { if (between(rt, t0, t1)) { const [x, y] = proj(obj, off); fn(x, y, rt - t0); } });
const PROPS = [mango.root, steve.root, bunny.root, golden.root, sph.root, koala.root, roo.root, ...cust.map(c => c.root), suitP.root, ice, hail.root, flyHat.root, jug, corner, fallBox, ...steams, ...drops, ...leaves];
const put = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s * (c.size || 1)); };
const lampOn = (x, y, z, i, c = '#ffc98a') => { warm.color.set(c); warm.position.set(x, y, z); warm.intensity = i; };
const sunAt = (x, y, z, dx = 4, dy = 9, dz = 6) => { sun.target.position.set(x, y, z); sun.position.set(x + dx, y + dy, z + dz); };
let heatA = 0;
const HOT = (h = 1) => { hemi.color.set('#fff0d8'); hemi.groundColor.set('#d9a08a'); hemi.intensity = 1.45; sun.color.set('#ffe6b8'); sun.intensity = 2.75; warm.intensity = 0; setSky('#3f9df0', '#bfe4ff'); cloudM.color.set('#8f94ac'); heatA = 0.0011 * h; };
const COLD = (k = 1) => { const c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k); hemi.color.copy(c('#fff0d8', '#dfe6fa')); hemi.groundColor.copy(c('#d9a08a', '#8f88b0')); hemi.intensity = lerp(1.45, 1.8, k); sun.color.copy(c('#ffe6b8', '#cfd8ff')); sun.intensity = lerp(2.75, 1.4, k); warm.intensity = 0; setSky(c('#3f9df0', '#8d99b4'), c('#bfe4ff', '#c3cbdc')); cloudM.color.copy(c('#8f94ac', '#aeb4c4')); heatA = 0.0011 * (1 - k); };
const INDOOR = () => { hemi.color.set('#fff4ea'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; warm.intensity = 0; setSky('#6fb4f2', '#cfe8fb'); heatA = 0; };
// 一团蒸汽: src 起点, v 速度, 每颗按 emit 秒内陆续冒出
function burst(lt, T0, src, n, { v = [0, 1.2, 0], spread = 0.5, size = 0.6, life = 1.1, emit = 0.5, op = 0.85, seed = 0, grow = 1 } = {}) { for (let i = 0; i < n; i++) { const r = cR[(i + seed) % 60], a = lt - T0 - r[3] * emit; if (a < 0 || a > life || sN >= steams.length) continue; const s = steams[sN++], u = a / life; s.visible = true; s.position.set(src[0] + v[0] * a + (r[0] - 0.5) * spread * (0.4 + u * 1.6), src[1] + v[1] * a * (0.7 + 0.6 * r[1]), src[2] + v[2] * a + (r[2] - 0.5) * spread * 0.6); s.scale.setScalar(size * (0.45 + grow * u) * (0.7 + 0.6 * r[1])); s.material.opacity = op * Math.min(1, u * 8) * (1 - u); } }
const drip = (p, a, T = 0.55) => { if (a < 0 || a > T || dN >= drops.length) return; const d = drops[dN++]; d.visible = true; const g = a < 0.18 ? a / 0.18 : 1; d.scale.set(g, 1.5 * g, g); d.position.copy(p); d.position.y -= a < 0.18 ? 0 : 7 * (a - 0.18) ** 2; };
const dripBeard = (t, n = 4) => { for (let i = 0; i < n; i++) { const per = 1.1, a = (t + i * 0.31) % per; drip(world(mango.beard.root, -0.24 + ((i * 0.37 + Math.floor((t + i * 0.31) / per) * 0.23) % 0.5), -0.6, 0.16), a, 0.7); } };
const wind = (t, k, cz = 0) => leaves.forEach((m, i) => { const r = cR[i], u = ((t * (0.55 + 0.4 * r[0]) + r[1] * 5) % 1); if (r[2] > k) return; m.visible = true; m.position.set(5 - 10 * u, 0.3 + r[2] * 4.5 + 0.6 * Math.sin(u * 9 + i), cz - 1 + r[3] * 3); m.rotation.set(t * 7 + i, t * 5 * r[0], t * 9); });
const windLines = (k) => L((r) => { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = cR[i], u = (r * (1.3 + q[0]) + q[1]) % 1, x = 1300 - 1700 * u, y = 380 + q[2] * 1050; ctx.lineWidth = 4 + 4 * q[3]; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 90, y - 22, x + 170, y + 22, x + 260, y); ctx.stroke(); } ctx.restore(); });
const SANTA = { outfit: 'santa', santaHat: true }, DOWN = [{ x: 0, z: 0.16 }, { x: 0, z: 0.16 }], shiver = (g, k = 1) => 0.022 * k * Math.sin(g * 57);
const HUGA = [{ x: -1.45, z: -0.25 }, { x: -1.45, z: -0.25 }];
// 抱团 (镜头 10 / 11). dx 整团平移, sp 往外散开, T0 每只扑上来的时间
const CROWD = [[sph, -1.12, 0.72, 0.62, 0.9, 0.55], [koala, -0.44, 1.12, 0.12, 0.6, 1.5], [roo, 0.5, 1.14, -0.12, 0.6, 1.9], [golden, 1.3, 0.42, -0.6, 0.86, 2.3], [cust[1], -1.75, -0.35, 0.5, 0.95, 2.9], [cust[6], 1.85, -0.55, -0.5, 0.95, 3.2], [cust[5], -0.7, -1.05, 0.2, 1.12, 3.5], [cust[2], 0.75, -1.1, -0.2, 1.12, 3.8], [cust[8], 2.55, -0.1, -0.7, 0.9, 4.1], [cust[7], -2.5, 0.0, 0.7, 0.9, 4.3]];
function crowd(gt, lt, { dx = 0, sp = 1, kids = 0, all = false, walk = 0, look = 0, cz = 0 } = {}) { CROWD.forEach(([c, x, z, ry, s, T], i) => { const u = all ? 1 : clamp((lt - T) / 0.42); if (u <= 0) return; const e = back(u, 1.4), kx = i === 1 ? -kids : i === 2 ? kids : 0, from = x < 0 ? -4.5 : 4.5; put(c, lerp(from, (x + kx) * sp, e) + dx + shiver(gt + i, walk ? 0.3 : 1), 0.9 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0) + walk * 0.12 * Math.abs(Math.sin(gt * 9 + (i % 2) * 1.57)), z + cz, ry, s); const cold = Math.sin(gt * 24 + i) > 0;
  if (c === sph) c.update(gt, { expr: cold ? 'hiss' : 'sleep', still: true, tilt: 0.2, yaw: look, arm: HUGA }); else if (c === koala) c.update(gt, { shut: lt % 3 < 2, yaw: look, arm: [{ x: 0, z: 0.5 }, { x: 0, z: 0.5 }], tilt: 0.12 }); else if (c === golden) c.update(gt, { happy: true, wag: 0.6, tilt: -0.18, yaw: look, arm: [{ x: -1.5, z: -0.2 }, { x: -1.5, z: -0.2 }] }); else c.update(gt + i, { expr: 'happy', yaw: look, arm: [{ x: -1.3, z: -0.2 }, { x: -1.3, z: -0.2 }] }); }); iced.visible = false; }

function setup(name, lt, dur, gt, rt, part) {
  PROPS.forEach(o => o.visible = false); sN = dN = 0; mango.root.scale.setScalar(1); mango.root.position.set(0, 0, 0); signB.visible = iced.visible = frost.visible = false; sparkle.visible = true; snowP.visible = false; laneTable.visible = true; xbox.visible = false; cPhone.visible = true;
  INDOOR(); sunAt(0, 0, 0); clouds(0, gt); thermo.set(38); bloom.strength = 0.2; renderer.toneMappingExposure = 1; flags.forEach((f, i) => f.rotation.z = 0.12 * Math.sin(gt * 1.6 + i)); pendants.forEach((p, i) => p.rotation.z = 0.03 * Math.sin(gt * 1.2 + i)); winLight.intensity = 0;
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true, fov = 30, shake = 0;
  switch (name) {
    case 'hook': {   // 1. 冰掉头上 → 滋 → 一眼不眨 → 拉远: 他是一个红方块
      env('lane'); HOT(); clouds(0.08, gt); push = false; const HX = -0.62, hit = 0.26; mpos(HX, 0, 0.2, 0.06); mango.update(gt, { ...SANTA, open: 1, eyes: 'half', mouth: 'flat', brow: 'flat', beard: 0.85, beardTilt: 0.13, look: 0, arm: DOWN, tilt: 0.03 }); mango.headPivot.rotation.set(0, 0, 0.03);
      const top = 3.14, melt = clamp((lt - hit) / 0.5); if (melt < 1) { ice.visible = true; ice.position.set(HX, lt < hit ? lerp(4.15, top, (lt / hit) ** 2) : top - 0.17 * melt, 0.3); ice.scale.set(1 + 0.5 * melt, 1 - 0.94 * melt, 1 + 0.5 * melt); ice.rotation.set(0, 0.25, lt < hit ? 0.3 * (1 - lt / hit) : 0); }
      burst(lt, hit, [HX, top - 0.1, 0.45], 34, { v: [0, 1.5, 0.1], spread: 1.5, size: 1.0, life: 1.25, emit: 0.42, op: 0.9 }); if (lt > 1.4) burst((lt * 0.7) % 1.5, 0, [HX, top, 0.4], 6, { v: [0, 0.7, 0], spread: 0.6, size: 0.4, life: 1.0, emit: 0.4, op: 0.5 }); if (lt > 1.4) dripBeard(lt, 3);
      const z = ease(lt, 2.5, 3.6); camPos = [lerp(-0.6, 0.32, z), lerp(2.95, 2.5, z), lerp(6.8, 13.2, z)]; camTgt = [lerp(-0.6, 0.3, z), lerp(2.78, 2.05, z), 0]; shake = between(lt, hit, 0.6) ? 0.025 : 0; L((r) => { if (between(r, 0.28, 1.35)) { ctx.save(); ctx.translate(540, 1270); ctx.rotate(-0.05); pop('滋————', 0, 0, 170, RED, r - 0.28); ctx.restore(); } });
      break;
    }
    case 'eve': {   // 2. 前一晚: 抖衣服 → 罩下来, 猫没了 → 从领口冒出头. 手机闪半秒
      env('cafe'); cafe.userData.menu.visible = true; hemi.intensity = 1.25; hemi.color.set('#ffe0c4'); sun.intensity = 1.7; lampOn(0, 4.2, 2.8, 5); em.visible = false; xbox.visible = true; const MXx = -0.72, up = ease(lt, 0.3, 0.9), over = ease(lt, 3.9, 4.35), popH = back(clamp((lt - 5.55) / 0.35), 2.4), hid = lt > 4.2; put(steve, 1.02, 0, 2.0, -0.32); const sh = between(lt, 0.9, 2.2) ? Math.sin(lt * 22) : 0;
      steve.update(gt, { talk: between(lt, 0.3, 2.2), yaw: -0.25, brow: true, arm: lt < 4.5 ? [{ x: lerp(-0.5, -1.75, up) + 0.12 * sh, z: -0.1 }, { x: lerp(-0.5, -1.75, up) + 0.12 * sh, z: -0.2 }] : [{ x: 0, z: 0.1 }, { x: -0.6, z: 1.7 }], thumb: false });
      suitP.root.visible = true; suitP.set(0, 0); const wob = 0.04 * Math.sin(lt * 40) * Math.exp(-Math.max(0, lt - 4.35) * 6) * (lt > 4.35 ? 1 : 0); suitP.root.position.set(lerp(lerp(1.3, 0.95, up), MXx, over), lerp(lerp(-0.15, 0.72 + 0.1 * sh, up), 0.03, over) + (between(lt, 3.9, 4.35) ? 1.2 * Math.sin(Math.PI * over) : 0), lerp(2.55, 2.3, over)); suitP.root.rotation.set(0.05 * sh, -0.1 * (1 - over), 0.12 * sh + wob); { const q = lerp(0.55, 1, up); suitP.root.scale.set(q, q * (1 + 0.06 * sh), q); }
      mpos(MXx, hid ? -1.28 + 1.19 * popH : 0, 2.3, 0.1); mango.root.visible = false; if (!hid || lt > 5.5) mango.update(gt, { outfit: 'apron', eyes: hid ? 'wide' : lt < 2.4 ? 'normal' : 'wide', brow: hid ? 'worry' : 'up', mouth: hid ? 'flat' : lt < 2.4 ? 'smile' : 'o', look: hid ? 0 : 0.7, yaw: hid ? 0 : 0.35, lookY: -0.4, ears: hid ? 0.5 : 0, arm: DOWN, tailAmp: 0 });
      cScr.material.color.set(between(lt, 2.95, 3.5) ? '#ffffff' : '#2a3350'); cPhone.position.set(0.08, 1.4, 1.32); seen(2.95, 3.5, cPhone, [0, 0.42, 0], (x, y, a) => pill('冷锋预警 下午3点', x - 10, y - 14, 36, '#2b2533', '#fff', a + 0.2)); camPos = [0.12, 2.9, 14.6]; camTgt = [0.12, 2.35, 1.0]; L((r) => { if (between(r, 0.95, 2.1)) pop('哗啦', 800, 560, 84, RED, r - 0.95); if (between(r, 4.35, 5.3)) pop('猫呢？', 330, 900, 78, INK, r - 4.5); if (between(r, 5.55, 6.4)) pop('啵！', 800, 860, 100, PINK, r - 5.55); });
      break;
    }
    case 'mirror': {   // 3. 背影 + 镜子 → 整块一格一格转过来 → 贴上"易碎"
      env('backR'); lampOn(0.5, 4.4, 2.6, 4); const st = [3.3, 3.85, 4.4, 4.95], k = st.reduce((a, T) => a + back(clamp((lt - T) / 0.22), 2.6) / 4, 0), ry = Math.PI * (1 - k) + 0.0, x = -0.72, z0 = 0.75; const o = { ...SANTA, eyes: k > 0.9 ? 'normal' : 'wide', brow: 'worry', mouth: k > 0.9 ? 'flat' : 'o', beard: 0, arm: DOWN, look: 0, frag: lt > 6.05, sweat: lt > 5.2, tailAmp: 0.1 };
      mpos(x, 0.05 * Math.abs(Math.sin(lt * 14)) * (between(lt, 3.3, 5.2) ? 1 : 0), z0, ry); mango.update(gt, o); mirM.root.position.copy(mango.root.position); mirM.root.rotation.y = ry; mirM.update(gt, o); const fall = clamp((lt - 3.95) / 0.5); fallBox.visible = true; fallBox.position.set(-2.05 + 0.0 * fall, lerp(3.06, 0.31, bounce(fall)), -0.55 + 0.5 * fall); fallBox.rotation.set(fall * 1.57, 0, 0.0); fallBox.visible = lt > 0; backR.userData.shine.position.x = MX - 1.4 + ((lt * 0.5) % 2.8);
      const c = ease(lt, 5.0, 5.8); camPos = [lerp(3.6, -0.4, c), lerp(3.1, 2.6, c), lerp(13.4, 10.6, c)]; camTgt = [lerp(-0.1, -0.7, c), lerp(1.5, 1.38, c), 0]; shake = st.some(T => between(lt, T + 0.05, T + 0.18)) ? 0.05 : 0; L((r) => { st.forEach((T, i) => { if (between(r, T, T + 0.4)) pop('嘎吱', [250, 820, 280, 800][i], [620, 700, 760, 620][i], 72, ORANGE, r - T); }); if (between(r, 6.05, 6.4)) pop('啪', 860, 800, 110, RED, r - 6.05); });
      break;
    }
    case 'morning': {   // 4. 举牌子的芒果; 无毛猫张开双臂走过去晒太阳
      env('lane'); HOT(0.7); clouds(0.1, gt); thermo.set(32); mpos(-0.55, 0, 0.2, 0.12); signB.visible = true; signB.rotation.x = 0; signB.position.set(0.06, -0.52, 0.16); signB.children[0].rotation.set(Math.PI / 2 - 0.0, 0, 0); const w = ease(lt, 0.8, 4.6), look = lerp(0.2, 0.9, w); mango.update(gt, { ...SANTA, eyes: lt > 2.2 ? 'half' : 'normal', brow: lt > 2.2 ? 'flat' : 'none', mouth: 'flat', beard: 0.12, look, yaw: 0.35 * w, sweat: true, arm: [{ x: 0, z: 0.16 }, { x: -1.57, z: 0.1 }] }); if (lt > 1) dripBeard(lt, 1);
      put(sph, lerp(1.75, 1.5, w), 0, lerp(-9, 1.0, w), -0.12, 0.92); sph.update(gt, { expr: 'happy', hop: w < 1 ? 0.5 : 0, tilt: 0.12 * Math.sin(gt * 3), pitch: -0.16, arm: [{ x: 0, z: 1.35 + 0.12 * Math.sin(gt * 4) }, { x: 0, z: 1.35 + 0.12 * Math.sin(gt * 4 + 1) }] }); laneTable.visible = false; camPos = [0.45, 2.6, 13.8]; camTgt = [0.42, 2.25, 0]; seen(3.4, 5.6, sph.headG, [0, 1.5, 0], (x, y, a) => bubble('舒服～', x, y, 50, a, '#ffe14a'));
      break;
    }
    case 'steam': {   // 5. 反打: 一长串客人都要热的 → 芒果打奶, 蒸汽喷胡子
      if (lt < 3.5) { env('queueS'); hemi.intensity = 1.55; lampOn(0, 4, 3, 4); put(golden, 0, 0.05, 0.55, 0, 0.95); golden.update(gt, { onCounter: true, wag: 1.4, yaw: 0, pitch: 0.05 }); cust.forEach((c, i) => { put(c, (i % 2 ? 1 : -1) * (1.15 + 0.1 * i) + 0.15 * Math.sin(i * 5), 0, -0.9 - i * 0.72, 0.1 * Math.sin(i * 3)); c.root.position.y = 0.16 * i * 0.5; const arm = lt > 1.7 + i * 0.12; c.update(gt + i * 1.3, { expr: 'happy', hop: arm ? 0.5 : 0, talk: arm && i % 2 === 0, arm: arm ? [{ x: 0, z: 0.1 }, { x: 0, z: 2.7 }] : null }); }); const u = ease(lt, 1.5, 2.6); camPos = [0.3, 2.9, 9.4 + 1.2 * u]; camTgt = [0.05, lerp(2.0, 2.25, u), 0]; seen(0.35, 1.65, golden.headG, [0, 1.3, 0], (x, y, a) => bubble('A HOT flat white!\n一杯热的澳白！', x + 60, y - 60, 48, a)); L((r) => { [[1.75, '我也要热的！', 250, 710], [2.0, '热的！', 860, 690], [2.25, '热的 +1', 620, 560], [2.5, '热的！！', 250, 520]].forEach(([T, s, x, y]) => { if (between(r, T, 3.5)) bubble(s, x, y, 44, r - T); }); }); }
      else { env('cafe'); em.visible = true; cafe.userData.menu.visible = false; hemi.intensity = 1.5; lampOn(-0.4, 4, 3, 3); cPhone.visible = false; const a = lt - 3.5, wet = clamp(0.1 + 0.33 * Math.floor(Math.max(0, a + 0.6) / 0.9)), sp = (a + 0.25) % 0.9, on = lt < 6.3 || true; em.position.set(1.12, 1.18, 0.95); mpos(-0.42, 0.42, -0.05, 0.12); mango.update(gt, { ...SANTA, eyes: sp < 0.4 ? 'closed' : 'half', mouth: 'flat', brow: 'flat', beard: Math.min(1, wet), beardTilt: 0.04, sweat: true, yaw: 0.05, arm: [{ x: -1.5, z: -0.1 }, { x: -1.4, z: -0.12 }] }); const h = world(mango.arms[1].children[0], -0.05, -0.55, 0.05); jug.visible = true; jug.position.set(0.36, 1.2 + 0.03 * Math.abs(Math.sin(lt * 9)), 1.22); jug.scale.setScalar(1.5); jug.rotation.set(0, Math.PI, 0.08 * Math.sin(lt * 20)); burst(sp, 0, [0.34, 1.85, 1.25], 30, { v: [-1.0, 0.55, 0.0], spread: 0.7, size: 0.8, life: 0.8, emit: 0.3, op: 0.95 }); burst((lt * 0.8) % 1, 0, [0.3, 2.1, 1.1], 8, { spread: 1.2, size: 0.9, life: 1, emit: 0.6, op: 0.35, seed: 9 }); if (a > 1.4) dripBeard(lt, 4);
        camPos = [0.12, 2.7, 9.8]; camTgt = [0.05, 1.85, 0]; L((r) => { for (const T of [3.55, 4.15, 5.05, 5.95]) if (between(r, T, T + 0.4)) pop('噗——', 760, 700, 110, SKY, r - T); }); }
      break;
    }
    case 'photo': {   // 6. 小考拉揪着胡子问; 一滴水; 停一拍; "北极化了"; 咔嚓
      env('lane'); HOT(0.4); corner.visible = true; const X = -3.3, drop = 2.0, ans = lt > 5.7; mpos(X, 0.62, 0.15, 0); mango.root.position.y = 0.62; mango.update(gt, { ...SANTA, sit: true, eyes: 'half', open: lt > 4.9 && lt < 5.7 ? 1 : undefined, mouth: ans && lt < 6.6 && Math.sin(lt * 16) > 0 ? 'o' : 'flat', brow: 'flat', beard: 0.9, beardTilt: 0.16 * (lt < 5 ? 1 : 0.4), look: 0.5, lookY: 0.5, yaw: 0.12, pitch: 0.06, arm: [{ x: 0, z: 0.16 }, { x: -0.7, z: 0.12 }] });
      const kx = X + 0.72, kz = 1.22, jump = bounce((lt - 0.05) / 0.5); put(koala, kx, lerp(1.6, 0.72, jump), kz, -0.72, 0.66); koala.update(gt, { pitch: lt > drop ? -0.34 : -0.12, wow: lt > drop + 0.1, talk: between(lt, 2.7, 4.6), tilt: lt > drop ? 0.12 : 0, arm: [{ x: 0, z: 0.2 }, { x: -2.05, z: -0.35 }] }); const nose = world(koala.headG, 0, 0.36, 0.42); if (between(lt, drop - 0.45, drop)) { const u = (lt - drop + 0.45) / 0.45, d = drops[dN++]; d.visible = true; d.scale.set(1.5, 2.2, 1.5); d.position.set(nose.x, lerp(nose.y + 1.0, nose.y, u * u), nose.z + 0.04); }
      if (between(lt, drop, drop + 0.35)) for (let i = 0; i < 5; i++) { const d = drops[dN++], q = (lt - drop) / 0.35; d.visible = true; d.scale.setScalar(0.7 * (1 - q)); d.position.set(nose.x + (i - 2) * 0.16 * q, nose.y + 0.35 * Math.sin(Math.PI * q), nose.z + 0.1); } if (between(lt, 5.0, 5.7)) drip(world(mango.beard.root, -0.12, -0.62, 0.2), lt - 5.0, 0.7);
      put(roo, X + 1.95, 0, 0.9, -0.5, 0.72); roo.update(gt, { hop: 1.2, expr: 'happy' }); put(cust[8], X - 1.6, 0, 0.7, 0.6, 0.9); cust[8].update(gt, { expr: 'happy' }); camPos = [X + 0.25, 2.8, 12.6]; camTgt = [X + 0.22, 2.3, 0]; const cl = ease(lt, 4.75, 5.2); if (cl > 0) { camPos = [X + 0.2, 2.75, lerp(12.6, 9.0, cl)]; camTgt = [X + 0.14, 2.3, 0]; }
      seen(drop, drop + 0.6, koala.headG, [0, 1.0, 0], (x, y, a) => pop('嗒', x + 120, y, 80, SKY, a)); seen(2.6, 5.0, koala.headG, [0, 1.35, 0], (x, y, a) => bubble('你的胡子为什么在滴水？', x + 60, y - 30, 48, a)); seen(5.75, 7.35, mango.headG, [0, 2.0, 0], (x, y, a) => bubble('北极化了。', x - 60, y + 40, 60, a, '#ffe14a'));
      break;
    }
    case 'cold': {   // 7. 冷库: 整只贴在牛奶箱上
      env('coolR'); hemi.color.set('#dcefff'); hemi.groundColor.set('#6f86b8'); sun.color.set('#cfe6ff'); sun.intensity = 1.8; snowP.visible = true; lampOn(1.6, 4, 2.4, 2, '#9fd4ff'); const rel = ease(lt, 1.6, 3.6); mpos(0.05, 0, 0, 0); crate.position.set(0.05, 0.62 + 0.0, 1.25); crate.rotation.y = 0; mango.update(gt, { ...SANTA, eyes: rel > 0.3 ? 'happy' : 'closed', mouth: 'smile', beard: lerp(0.95, 0.5, rel), beardTilt: 0.12, tilt: 0.3, pitch: 0.18, ears: 0.9 * (1 - rel), lean: 0.1, arm: [{ x: -1.15, z: -0.12 }, { x: -1.15, z: -0.12 }] }); mango.root.rotation.z = 0.02 * Math.sin(lt * 2.2);
      const m = world(mango.headG, 0.1, 0.18, 0.7); burst(lt, 1.5, [m.x, m.y, m.z], 18, { v: [0.7, 0.25, 0.5], spread: 0.5, size: 0.75, life: 1.6, emit: 1.0, op: 0.8 }); burst(lt, 4.2, [m.x, m.y, m.z], 18, { v: [0.7, 0.25, 0.5], spread: 0.5, size: 0.75, life: 1.6, emit: 1.0, op: 0.8, seed: 20 }); burst((lt * 0.4) % 1, 0, [0, 0.1, 1.6], 14, { v: [0, 0.15, 0], spread: 4, size: 1.6, life: 1, emit: 0.3, op: 0.4, seed: 30 });
      camPos = [0.1, 2.7, 11.6]; camTgt = [0.05, 1.95, 0]; L((r) => { if (between(r, 1.6, 3.4)) pop('呼～～', 810, 720, 84, SKY, r - 1.6); if (between(r, 4.3, 6.2)) pop('我和冰箱，是真爱', 540, 420, 60, PINK, r - 4.3); });
      break;
    }
    case 'noon': {   // 8. 冰没了 → 兔子撑伞走过, 芒果斜眼
      env('lane'); HOT(1.3); clouds(lerp(0.3, 0.52, lt / dur), gt); laneTable.visible = false; const on = 1.5, melt = clamp((lt - 2.0) / 0.7);
      if (lt < 4.1) { mpos(0.55, 0, 0.45, 0); mango.update(gt, { ...SANTA, eyes: 'half', mouth: 'flat', brow: 'flat', beard: 0.95, beardTilt: 0.13, sweat: true, arm: DOWN }); const place = ease(lt, 0.4, 1.4), away = ease(lt, 2.5, 3.0); put(steve, -1.12, 0, -0.25, 0.35); steve.update(gt, { yaw: 0.45, brow: lt > 2.6, talk: false, arm: [{ x: 0, z: 0.15 }, { x: lerp(-0.6, -0.3, away), z: lerp(lerp(0.3, 2.05, place), 1.0, away) }] }); const top = 3.12; if (melt < 1) { ice.visible = true; const h = world(steve.arms[1], 0, -0.95, 0.1), g = ease(lt, on - 0.1, on + 0.25); ice.position.set(lerp(h.x, 0.55, g), lerp(h.y, top - 0.17 * melt, g), lerp(h.z, 0.55, g)); ice.scale.set(1 + 0.5 * melt, 1 - 0.94 * melt, 1 + 0.5 * melt); ice.rotation.set(0, 0.3, 0); } burst(lt, 2.0, [0.55, top, 0.7], 30, { v: [0, 1.4, 0], spread: 1.4, size: 0.95, life: 1.2, emit: 0.6 }); dripBeard(lt, 3); seen(2.8, 4.1, steve.headG, [0, 1.3, 0], (x, y, a) => bubble('冰呢？', x + 40, y - 30, 54, a)); camPos = [-0.1, 2.7, 13.8]; camTgt = [-0.12, 2.2, 0]; L((r) => { if (between(r, 2.0, 2.75)) pop('滋——', 760, 560, 110, RED, r - 2.0); }); }
      else { const w = clamp((lt - 4.1) / 3.3); mpos(-0.62, 0, 0.6, 0.05); mango.update(gt, { ...SANTA, open: 1, eyes: 'half', mouth: 'flat', brow: 'flat', beard: 0.95, beardTilt: 0.13, look: 1.1, yaw: 0.42, arm: DOWN }); dripBeard(lt, 2); put(bunny, lerp(1.65, 1.28, w), 0, lerp(-6.5, 0.7, w), -0.05, 1.05); bunny.update(gt, { phone: false, umb: 1, umbAt: [0.3, 1.12, 0.42, 0], walk: w < 1 ? 1 : 0, yaw: 0 }); camPos = [0.36, 2.7, 13.0]; camTgt = [0.34, 2.15, 0]; }
      break;
    }
    case 'front': {   // 9. 冷锋: 帽子飞 → 温度狂掉 → 冰雹 → 冰咖啡结冰 → 只有兔子不动
      env('lane'); const k = ease(lt, 0.8, 2.6), T = lerp(38, 21, ease(lt, 2.0, 4.4)); COLD(k); clouds(lerp(0.55, 1, k), gt); thermo.set(T); wind(gt, k); flags.forEach((f, i) => f.rotation.z += k * (0.9 + 0.4 * Math.sin(gt * 17 + i))); if (lt > 0.8 && lt < 6.6) windLines(k); shake = 0.02 * k;
      if (lt < 2.0) { mpos(-0.5, 0, 0.3, 0.05); const fl = lt > 1.05; mango.update(gt, { ...SANTA, santaHat: !fl, wind: k, eyes: lt > 0.8 ? 'wide' : 'half', mouth: lt > 0.8 ? 'o' : 'flat', brow: lt > 0.8 ? 'up' : 'flat', beard: 0.9, beardTilt: 0.13 - 0.7 * k, ears: 0.8 * k, look: 0.6, arm: DOWN, tremble: k }); if (fl) { const u = lt - 1.05; flyHat.root.visible = true; flyHat.set(gt, 2); flyHat.root.position.set(-0.5 - 1.7 * u * u, 3.1 + 2.6 * u - 0.5 * u * u, 0.3 + 1.6 * u); flyHat.root.rotation.set(u * 3, u * 2, u * 6); } camPos = [0.36, 2.7, 13]; camTgt = [0.34, 2.3, 0]; }
      else if (lt < 4.7) { camPos = [-0.6, 4.2, 5.4]; camTgt = [-0.7, 4.0, -1.3]; push = false; shake = 0.03; thermo.root.rotation.z = 0.08 * Math.sin(lt * 40) * (1 - ease(lt, 4.3, 4.5)); }
      else if (lt < 7.0) { hail.set(lt, 4.3, [0.4, 0.2, 5, 5]); laneTable.visible = false; const f = ease(lt, 5.2, 5.6), j = lt > 5.6; put(golden, 0.28 + shiver(gt, j ? 1.4 : 0), 0, 0.9, 0, 0.98); iced.visible = true; iced.scale.setScalar(1.25); frost.visible = f > 0; frost.scale.setScalar(0.4 + 0.6 * back(f)); golden.update(gt, { gasp: j, shut: !j && lt > 5.0, wag: j ? 0.1 : 0.5, yaw: 0, arm: [{ x: -1.1, z: -0.3 }, { x: -1.12, z: 0.12 }] }); [[cust[0], -1.25, -0.5, 0.25], [cust[5], 1.7, -0.6, -0.25], [cust[1], -0.55, -2.1, 0.1], [cust[3], 1.1, -2.3, -0.1]].forEach(([c, x, z, r], i) => { put(c, x + shiver(gt + i, 1.5), 0, z, r, 1); c.update(gt, { expr: j ? 'gasp' : 'frown', arm: [{ x: -1.3, z: -0.55 }, { x: -1.3, z: -0.55 }] }); }); camPos = [0.32, 2.7, 13.0]; camTgt = [0.3, 2.1, 0]; L((r) => { if (between(r, 5.3, 6.1)) pop('咔啦', 800, 700, 100, SKY, r - 5.3); if (between(r, 6.1, 7.0)) pop('嘶——好冷！', 540, 600, 96, '#3a5aa8', r - 6.1); }); }
      else { const by = [[1.2, 0.8, 0.98, 3.05]]; hail.set(lt, 4.0, [0.4, 0.4, 5, 5], by); laneTable.visible = false; put(bunny, 1.2, 0, 0.7, -0.05, 1.12); bunny.update(gt, { phone: false, umb: 1, umbAt: [0.3, 1.12, 0.42, 0], yaw: 0 }); mpos(-0.75 + shiver(gt, 0.6), 0, 0.3, 0.1); mango.update(gt, { ...SANTA, santaHat: false, eyes: 'wide', brow: 'up', mouth: 'o', beard: 0.7, beardTilt: -0.3, ears: 0.9, look: 1, yaw: 0.4, arm: DOWN }); camPos = [0.36, 2.7, 13.2]; camTgt = [0.34, 2.2, 0]; }
      L((r) => { if (between(r, 0.3, 8.5)) { const v = Math.round(T), done = r > 4.4; ctx.save(); const s = done ? 1 + 0.12 * Math.exp(-(r - 4.4) * 5) : 1; ctx.translate(540, 205); ctx.scale(s, s); pill(r < 2.0 ? '下午3:00　38°C' : done ? '下午3:00　38°C → 21°C' : `下午3:00　38°C → ${v}°C`, 0, 0, 56, done ? '#3f78d0' : r < 2 ? '#ffffff' : '#e0344a', r < 2 ? INK : '#fff', 1); ctx.restore(); } if (between(r, 0.85, 2.0)) pop('呼————', 640, 620, 130, '#3a5aa8', r - 0.85); });
      break;
    }
    case 'hug': {   // 10. 无毛猫第一个扑上来 → 全街抱成一团
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.6); laneTable.visible = false; const all = lt > 4.6, bump = [0.75, 1.7, 2.1, 2.5, 3.1, 3.4, 3.7, 4.0].reduce((a, T) => a + (lt > T ? Math.exp(-(lt - T) * 9) : 0), 0); lampOn(0, 2.6, 2.8, 3 * ease(lt, 3, 5), '#ffb070'); mpos(0.05 + 0.05 * bump * Math.sin(lt * 40), 0.22 * ease(lt, 1.4, 2.4), 0, 0); mango.update(gt, { ...SANTA, santaHat: false, eyes: all ? 'happy' : lt < 1.6 ? 'wide' : 'normal', mouth: all ? 'smile' : lt < 1.6 ? 'o' : 'w', brow: all ? 'none' : 'up', beard: 0.45, look: lt < 1.6 ? -0.7 : 0, squash: 0.12 * Math.min(1, bump), arm: [{ x: 0, z: 0.35 }, { x: 0, z: 0.35 }], sparkle: all }); crowd(gt, lt); if (lt > 5) { hail.set(lt, 0, [0.4, -3.6, 5, 2.5]); } else hail.set(lt + 3, 0, [0.4, -3.2, 5, 3]);
      const c = ease(lt, 4.9, 5.5); camPos = [lerp(0.12, 0.05, c), 2.8, lerp(14.6, 11.6, c)]; camTgt = [lerp(0.12, 0.05, c), lerp(2.2, 2.15, c), 0]; L((r) => { if (between(r, 0.7, 1.5)) pop('扑！', 250, 700, 120, RED, r - 0.7); if (between(r, 5.2, 7.4)) for (let i = 0; i < 3; i++) if (between(r, 5.3 + i * 0.6, 5.85 + i * 0.6)) pop('咯咯咯', [270, 330, 250][i], [700, 640, 760][i], 66, '#3a5aa8', r - 5.3 - i * 0.6); });
      break;
    }
    case 'back': {   // 11. 衣服能还我吗 → 柜门打开 → Steve 住进去 → 队伍跟着衣服走
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.8); laneTable.visible = false; const open = ease(lt, 3.95, 4.25) * (1 - ease(lt, 5.35, 5.6)), out_ = ease(lt, 4.3, 4.85), inn = ease(lt, 4.75, 5.3), go = ease(lt, 6.4, 9.3), dx = 6.2 * go, tap = between(lt, 0.4, 1.4) ? Math.max(0, Math.sin((lt - 0.4) * 12)) : 0; crowd(gt, lt, { all: true, dx, sp: 1 + 0.32 * ease(lt, 3.2, 3.8) * (1 - ease(lt, 6.5, 7.1)), kids: 0.95 * ease(lt, 3.0, 3.6) * (1 - ease(lt, 6.5, 7.1)), walk: go > 0 && go < 1 ? 1 : 0, look: go > 0 && go < 1 ? 0.4 : 0 });
      if (lt < 3.95) { mpos(0.05, 0.2 * (1 - ease(lt, 2.8, 3.2)), 0, 0); mango.update(gt, { ...SANTA, santaHat: false, eyes: lt < 0.7 ? 'happy' : 'wide', mouth: lt < 0.7 ? 'smile' : 'flat', brow: lt < 0.7 ? 'none' : 'worry', beard: 0.45, look: lt > 0.7 ? 0.8 : 0, yaw: lt > 0.7 ? 0.35 : 0, arm: DOWN }); mango.suit.set(0, ease(lt, 3.3, 3.95)); }
      else { if (lt < 5.62) { suitP.root.visible = true; suitP.root.position.set(0.05, 0.12, 0); suitP.root.rotation.set(0, 0, 0); suitP.root.scale.set(1, 1, 1); suitP.set(open, 0); } const mx = lerp(0.05, -1.22, out_), gone = ease(lt, 8.3, 9.3); mpos(lerp(mx, -0.5, gone), 0.5 * Math.sin(Math.PI * out_) * (out_ < 1 ? 1 : 0), lerp(0, 1.75, out_), 0.15 * out_); const cold = lt > 5.0; mango.update(gt, { outfit: 'apron', eyes: gone > 0.6 ? 'half' : 'wide', mouth: cold ? 'wobble' : 'o', brow: 'worry', ears: cold ? 1 : 0.3, droop: gone, look: 0.9 * (1 - gone), yaw: 0.45 * ease(lt, 5.4, 6), tremble: cold ? 1.5 : 0, arm: cold ? [{ x: -0.9, z: -0.45 }, { x: -0.9, z: -0.45 }] : DOWN }); }
      const sIn = lt > 5.6; put(steve, sIn ? 0.05 + dx : lerp(1.55, 0.05, inn) + shiver(gt, 0.8 * (1 - inn)), sIn ? 0 : 0.7 * Math.sin(Math.PI * inn), sIn ? 0 : lerp(1.85, 0, inn), sIn ? 0.25 * ease(lt, 6.3, 6.8) : lerp(-0.75, 0, inn), 0.94); if (go < 1) steve.update(gt, { santa: sIn, talk: between(lt, 1.4, 3.0), walk: go > 0 ? 1 : 0, yaw: sIn ? 0 : -0.3, arm: sIn ? [{ x: 0, z: 0.16 }, { x: 0, z: 0.16 }] : [{ x: -1.3 - 0.3 * tap, z: lt < 1.6 ? 0.1 : -0.3 }, { x: -1.0, z: -0.4 }] }); else steve.root.visible = false;
      const c = ease(lt, 8.0, 9.2), z1 = ease(lt, 5.7, 6.1) * (1 - ease(lt, 6.4, 7.0)); camPos = [lerp(0.18, -0.3, c), 2.75, lerp(lerp(14.8, 12.6, z1), 11.6, c)]; camTgt = [lerp(0.18, -0.42, c), lerp(2.2, 1.95, c), 0]; push = lt < 5.7; seen(1.3, 3.2, steve.headG, [0, 1.4, 0], (x, y, a) => bubble('Mate, my suit?\n衣服能还我吗？', x - 90, y - 60, 50, a)); L((r) => { if (between(r, 3.3, 3.95)) pop('嘶啦——', 540, 1000, 100, RED, r - 3.3); if (between(r, 5.6, 6.4)) pop('咔。严丝合缝', 540, 560, 82, MINT, r - 5.6); for (let i = 0; i < 4; i++) if (between(r, 6.6 + i * 0.5, 7.05 + i * 0.5)) pop('沙沙', 300 + i * 160, 1150, 56, INK, r - 6.6 - i * 0.5); });
      break;
    }
    case 'end': {   // 12. 问题不大 → 嘭! 毛球 → 一把伞 → 片尾 → 彩蛋
      if (lt < 10.9) { env('lane'); COLD(); clouds(1, gt); thermo.set(21); laneTable.visible = false; wind(gt, 0.8 * (1 - 0.6 * ease(lt, 5, 6))); if (lt < 6) windLines(0.6); hail.set(lt + 3, 0, [0.4, 0.4, 5, 5], lt > 5.3 ? [[0.32, 0.3, 1.35, 3.9]] : []); const inh = ease(lt, 1.9, 2.55), bang = back(clamp((lt - 2.6) / 0.22), 2.8), f = lt > 2.6 ? bang : 0, um = ease(lt, 4.6, 5.4); mpos(lerp(-0.15, -0.35, um), 0.3 * f, 0.3, 0.05); mango.update(gt, { outfit: 'apron', eyes: f ? (lt > 5.4 ? 'normal' : 'happy') : inh > 0.2 ? 'closed' : 'half', mouth: f ? 'smile' : inh > 0.2 ? 'o' : 'flat', brow: f ? 'none' : 'flat', sparkle: lt > 5.4, ears: f ? 0 : 1 - 0.5 * inh, look: lt > 5.4 ? 0.7 : 0, lookY: lt > 5.4 ? -0.5 : 0, yaw: 0.3 * um, fluff: f, bodyStretch: 0.12 * inh * (1 - Math.min(1, f)), tremble: f ? 0 : 1.6 * (1 - inh), arm: f ? [{ x: 0, z: 0.7 }, { x: 0, z: 0.7 }] : [{ x: -0.9, z: -0.45 * (1 - inh) }, { x: -0.9, z: -0.45 * (1 - inh) }] }); mango.root.rotation.z = f ? 0.05 * Math.sin(lt * 2.4) : 0;
        if (um > 0) { put(bunny, lerp(4.2, 1.42, um), 0, 0.35, -0.35, 1.05); bunny.update(gt, { phone: false, umb: 1, umbAt: [-0.98, 1.62, 0.1, 0.16], umbArm: [-0.5, -1.9], walk: um < 1 ? 1 : 0, yaw: -0.3 }); } camPos = [0.36, 2.7, 13.0]; camTgt = [0.36, 2.15, 0]; shake = between(lt, 2.6, 2.85) ? 0.06 : 0; L((r) => { if (between(r, 2.6, 3.4)) { ctx.save(); ctx.translate(540, 620); ctx.rotate(-0.06); pop('嘭！', 0, 0, 190, RED, r - 2.6); ctx.restore(); } }); burst(lt, 2.6, [-0.15, 1.3, 0.9], 22, { v: [0, 0.4, 0], spread: 3.4, size: 0.8, life: 0.8, emit: 0.06, op: 0.8 }); }
      else { env('nightF'); hemi.color.set('#b9b4f6'); hemi.groundColor.set('#5a4a90'); hemi.intensity = 1.35; sun.color.set('#c0c0ff'); sun.intensity = 1.0; setSky('#1c2458', '#5a4f9e'); push = false; eggHat.set(gt * 0.5, 0); const br = 0.5 + 0.5 * Math.sin(lt * 2.4); eggHat.root.scale.set(0.95 * (1 + 0.05 * br), 0.95 * (1 + 0.03 * br), 0.95 * (1 + 0.05 * br)); eggTail.forEach((s, i) => { s.rotation.z = (i ? 0.1 : 0.12) * Math.sin(lt * 1.7 - i * 0.5) + (i > 4 ? -0.32 : 0); s.rotation.x = 0; }); lampOn(1.5, 4.4, 3, 3, '#ffd9a0'); camPos = [-0.05, 3.7, lerp(9.0, 8.0, ease(lt, 10.9, 15))]; camTgt = [-0.05, 3.3, 0]; L((r) => { if (r > 11.4) for (let i = 0; i < 3; i++) { const u = (r * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('Z', 700 + i * 40 + 26 * Math.sin(u * 6), 800 - 190 * u, 40 + 44 * u, '#ffe14a', INK, 10); ctx.globalAlpha = 1; } }); }
      break;
    }
  }
  return { camPos, camTgt, push, fov, shake };
}

function render3D(camTgt, gtA) {
  hemi.intensity *= 0.88; sun.intensity *= 0.9; warm.intensity *= 0.7; bloom.strength = 0.03; gradeU.heat.value = heatA; gradeU.time.value = gtA;
  camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gtA; snowP.material.uniforms.uTime.value = gtA; sparkle.position.set(camTgt[0], 0, camTgt[2]); snowP.position.set(camTgt[0], 0, 1.5); composer.render();
}
let last3D = '';
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, rt = gt - STARTS[i];
  let lt = rt, fz = 0; const frozen = sc.freeze && rt >= sc.freeze[0] && rt < sc.freeze[0] + sc.freeze[1];
  if (frozen) { lt = sc.freeze[0] - 1e-3; fz = rt - sc.freeze[0]; }
  const gtA = STARTS[i] + lt; labels = []; const black = name === 'end' && between(rt, 8.75, 10.9);
  const { camPos, camTgt, push, fov, shake } = setup(name, lt, dur, gtA, rt);
  let k = push ? 1 - 0.07 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) : 1; if (frozen && name !== 'hook') k *= 1 - 0.08 * back(fz / 0.3);
  const sh = frozen ? 0 : shake, T = new THREE.Vector3(...camTgt), pos = new THREE.Vector3(...camPos).sub(T).multiplyScalar(k).add(T), hand = frozen ? 0 : push ? 1 : 0.2;
  pos.x += hand * 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(T);
  const still = (frozen && fz > 0.36) || black, key = `${name}${still}`; if (!still || key !== last3D) render3D(camTgt, gtA); last3D = key;
  ctx.filter = frozen && !['hook', 'photo'].includes(name) ? 'saturate(0.6) contrast(1.05)' : 'none'; ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  if (frozen && name !== 'hook') { const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f(rt));
  if (name === 'photo' && rt >= 7.35) polaroid(rt - 7.35);
  drawScreenText(sc, rt); if (frozen && sc.freeze[2]) stamp(sc.freeze[2], 540, sc.freeze[4], fz - 0.15, sc.freeze[3], 68, -0.07);
  if (name === 'end') {
    const d = clamp((rt - 8.0) / 0.7) * (1 - ease(rt, 10.75, 11.1)); if (d > 0) { ctx.fillStyle = `rgba(20,14,36,${0.97 * d})`; ctx.fillRect(0, 0, W, H); }
    if (between(rt, 8.5, 10.95)) { const a = back((rt - 8.5) / 0.45) * (1 - ease(rt, 10.65, 10.9)); ctx.save(); ctx.translate(540, 860); ctx.scale(a, a); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-490, -210, 980, 420, 36); ctx.fill(); txt('墨尔本打工猫  第5集', 0, -118, 66, INK); txt('下集：节礼日大减价', 0, -6, 66, RED); txt('排在我前面的是六个室友', 0, 100, 56, '#8a5a7a'); ctx.restore(); }
  }
  drawCaption(sc, rt);
  if (rt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - rt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.4) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.4) / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
function polaroid(a) {   // 镜头 6 结尾: 闪光灯 + 拍立得
  const k = back(clamp(a / 0.35), 1.4); ctx.fillStyle = 'rgba(40,20,50,0.35)'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(540, 800); ctx.rotate(-0.045 * k); const s = lerp(1.25, 1, k); ctx.scale(s, s); ctx.shadowColor = 'rgba(30,10,40,0.5)'; ctx.shadowBlur = 50; rr(-430, -400, 860, 840, 10, '#fffdf8'); ctx.shadowBlur = 0; ctx.drawImage(renderer.domElement, 60 * SS, 400 * SS, 960 * SS, 800 * SS, -390, -360, 780, 650); txt('圣诞老人（38°C）', 0, 366, 58, INK); ctx.restore(); if (a < 0.3) { ctx.fillStyle = `rgba(255,255,255,${1 - a / 0.3})`; ctx.fillRect(0, 0, W, H); }
}
// 封面: 正午巷口, 头顶的冰在冒烟, 后面黄雨衣兔子撑伞路过
window.renderCover = () => {
  labels = []; const t = 2; setup('noon', 5, 9, t, t); bunny.root.position.set(1.5, 0, -1.6); bunny.update(1, { phone: false, umb: 1, umbAt: [0.3, 1.12, 0.42, 0], yaw: 0 }); clouds(0.25, 0); mpos(-0.42, 0, 0.8, 0.08); mango.update(1, { ...SANTA, open: 1, eyes: 'half', mouth: 'flat', brow: 'flat', beard: 0.6, beardTilt: 0.17, sweat: true, look: 0, arm: DOWN }); steams.forEach(s => s.visible = false); sN = 0; ice.visible = true; ice.position.set(-0.42, 3.24, 0.9); ice.scale.set(1.35, 1.05, 1.35); ice.rotation.set(0, 0.35, 0.08); burst(0.62, 0, [-0.42, 3.15, 1.0], 26, { v: [0, 1.3, 0], spread: 1.6, size: 0.95, life: 1.2, emit: 0.5, op: 0.9 });
  camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0.25, 2.9, 12.6); camera.lookAt(0.2, 2.72, 0); render3D([0, 1, 0], t); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  txt('38°C', 540, 350, 230, '#ffe14a', '#5a2a48', 38); txt('圣诞老人', 540, 560, 150, '#ffffff', '#5a2a48', 30); pill('墨尔本打工猫  第5集', 540, 1600, 50, RED); return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
