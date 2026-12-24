// 《墨尔本打工猫 第四集：七只猫一个冰箱》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './util.js';
import { makeMango } from './chars.js';
import { makeMate, makePossum, makeCan, makeNote, makeChicken, NOTE7 } from './chars3.js';

const W = 1080, H = 1920;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字 (字符串, 或 [[出现时间, 文字]]), cap 字幕 [[出现时间, 中文, 英文]],
// freeze [开始, 时长, 盖章字, 颜色, 盖章 y]
const RED = '#e8455f', INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';
const SCENES = [
  { dur: 6, name: 'hook', scrY: 330, scr: [[1.7, '合租第2天 早上7:00']], freeze: [0.95, 0.65, '', RED, 1130],
    cap: [[1.0, '一个罐头，\n贴了七张“我的”。', 'One can. Seven "MINE" notes.'], [3.3, '合租第二天早上，\n冰箱里只剩它了。', 'Day two in the share house. It was all that was left.']] },
  { dur: 8, name: 'laundry', scr: [[0.25, '前一天'], [2.9, '我的房间：洗衣房']], freeze: [6.4, 1.5, '自带按摩', LAV, 1130],
    cap: [[0.2, '我昨天搬进来，行李就一个纸箱。', 'I moved in yesterday. Luggage: one box.'], [2.9, '我的房间以前是洗衣房，', 'My room used to be the laundry.'], [4.7, '现在也是，', 'It still is.'], [5.8, '只是多了一只猫。', 'Now with one extra cat.']] },
  { dur: 12, name: 'mates', scr: [[0.2, '二房东 · 缅因'], [3.0, '健身 · 无毛'], [5.2, '读博 · 黑猫'], [7.5, '夜班 · 三花'], [9.7, '情侣 · 暹罗 ×2']], freeze: [10.75, 1.2, '同步率 100%', SKY, 1130],
    cap: [[0.2, '室友六只：', 'I have six housemates:'], [1.0, '规矩都塑封过的二房东，', 'a head tenant who laminates the rules,'], [3.0, '鸡胸肉上写克数的无毛猫，', 'a sphynx who labels his chicken by the gram,'], [5.2, '凌晨三点还在敲键盘的博士，', 'a PhD still typing at 3 a.m.,'], [7.5, '没见过她睁眼的夜班护士，', "a night nurse I've never seen awake,"], [9.7, '和一对永远一起出现的暹罗猫。', 'and two Siamese who only come as a pair.']] },
  { dur: 7, name: 'fridge', scrY: 330, scr: '冰箱分配：芒果→鸡蛋格', freeze: [5.5, 1.4, '我的面积：3 颗蛋', MINT, 1130],
    cap: [[0.2, '冰箱用胶带分成七格。', 'The fridge is taped into seven zones.'], [2.3, '我分到门上放鸡蛋那一格，', 'I got the egg rack in the door.'], [4.2, '罐头得侧着塞。', 'The can only fits sideways.']] },
  { dur: 8, name: 'chat', scrY: 380, scr: '群名：温馨小家（99+）', freeze: [6.5, 1.4, '并不温馨', RED, 1130],
    cap: [[0.2, '家里的群叫“温馨小家”。', 'Our group chat is called "Cozy Little Home".'], [2.4, '一晚上九十九条消息，', 'Ninety-nine messages in one night.'], [4.5, '九十条是：谁吃了我的。', 'Ninety of them: "Who ate my food?"']] },
  { dur: 8, name: 'gone', scrY: 380, scr: [[0.25, '第3天 早上'], [3.7, '嫌疑人：6']],
    cap: [[0.2, '第三天，我的罐头没了，', 'Day three. My can was gone.'], [2.1, '只剩一张“我的”。', 'Only the "MINE" note was left.'], [3.8, '嫌疑人六只，', 'Six suspects.'], [5.7, '每只看着都很饿。', 'All of them looked hungry.']] },
  { dur: 8, name: 'roof', scrY: 330, scr: '屋顶：有动静', freeze: [6.6, 1.3, '嫌疑人 +1', RED, 1130],
    cap: [[0.2, '而且屋顶上，每天半夜都有脚步声。', 'And every midnight: footsteps on the roof.'], [3.4, '墨尔本的老房子，', 'In old Melbourne houses,'], [5.0, '屋顶上常住着一只负鼠。', 'a possum often lives up there.']] },
  { dur: 8, name: 'ambush', scr: '凌晨1:00 埋伏',
    cap: [[0.2, '我决定抓现行。', 'I decided to catch the thief red-handed.'], [1.8, '手机架好录像，我躲进纸箱盯着冰箱。', 'Phone recording. Me in a box, watching the fridge.'], [4.8, '盯着……盯着……', 'Watching… watching…']] },
  { dur: 8, name: 'replay', scrY: 360, scr: [[0.25, '早上 7:00'], [2.6, '监控回放']], freeze: [6.4, 1.5, '破案了！', RED, 1130],
    cap: [[0.2, '醒来，新买的罐头又没了。', 'I woke up. My new can was gone too.'], [2.5, '打开录像，三点十二分，', 'I checked the video. 3:12 a.m.'], [4.6, '窗外果然出现一只负鼠。', 'Sure enough: a possum at the window.']] },
  { dur: 10, name: 'cctv', scr: [[0.2, '监控回放 03:12'], [8.5, '嫌疑人：我']], freeze: [8.3, 1.65, '', RED, 1130],
    cap: [[0.5, '然后它吓跑了。', 'Then it got scared and ran.'], [3.4, '因为冰箱前站着一只猫，', 'Because in front of the fridge stood a cat,'], [5.1, '闭着眼，在吃无毛猫的鸡胸肉。', "eyes shut, eating the sphynx's chicken."], [8.5, '那是我。', 'That was me.']] },
  { dur: 7, name: 'steve', scr: '',
    cap: [[0.2, '群里那九十条，答案都是我。', 'Those ninety messages? The answer was me.'], [2.8, '我问 Steve 能不能多排两个班。', 'I asked Steve for two extra shifts.']] },
  { dur: 13, name: 'end', scr: '',
    cap: [[0.2, '问题不大。', 'No big deal.'], [1.6, '多打两个班，\n七个罐头，一只一个。', 'Two extra shifts. Seven cans. One each.'], [4.1, '从今晚起，\n我睡觉前先把自己封箱。', 'From tonight, I tape myself in before bed.'], [7.4, '', '']] },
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

const label = (w, h, pw, ph, draw, o = {}) => { const m = plane(pw, ph, std('#ffffff', { map: canvasTex(w, h, draw), roughness: 0.9, ...o })); m.castShadow = false; return m; };
const zh = (g, s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
const at = (m, x, y, z, p) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
const boards = (c1, c2, n = 8) => { const t = canvasTex(64, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < n; i++) g.fillRect(0, i * h / n, w, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// ------------------------------------------------------------------ 厨房: 台面 + 水槽 + 窗 (外面是围栏) + 冰箱 (门铰链在右边). 墙在 z=-1.6
const kitchen = new THREE.Group(); scene.add(kitchen); let kLamp, fDoor, trayCan, trayNote, fGlow, fence, phoneShelf, spare; const WX = -1.75, FX = 1.35, FW = 2.0, FH = 4.3, FZ = -0.35;
const GONE = []; const winLight = new THREE.PointLight('#dff1ff', 0, 9, 1.5); scene.add(winLight);
{
  const floorT = canvasTex(256, 256, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f3dfc2' : '#e79a72'; g.fillRect(x * 64, y * 64, 64, 64); } }); floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(6, 6);
  const fl = plane(20, 20, std('#ffffff', { map: floorT })); fl.rotation.x = -Math.PI / 2; fl.position.z = 4; kitchen.add(fl);
  const wt = boards('#ffd98f', '#eebd66', 8), wm = std('#ffffff', { map: wt }); wt.repeat.set(1, 1);
  const wall = (x0, x1, y0, y1) => { const m = plane(x1 - x0, y1 - y0, wm.clone()); m.material.map = wt.clone(); m.material.map.repeat.set(1, (y1 - y0) / 2.6); m.material.map.offset.y = y0 / 2.6; m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -1.6); kitchen.add(m); };
  wall(-9, WX - 1.1, 0, 9); wall(WX + 1.1, 9, 0, 9); wall(WX - 1.1, WX + 1.1, 0, 2.45); wall(WX - 1.1, WX + 1.1, 4.45, 9);
  for (const [w, h, x, y] of [[2.5, 0.16, WX, 4.5], [2.7, 0.18, WX, 2.42], [0.16, 2.2, WX - 1.14, 3.45], [0.16, 2.2, WX + 1.14, 3.45]]) at(box(w, h, 0.3, '#ffffff', 0.03), x, y, -1.55, kitchen);
  for (const sx of [-1, 1]) { const c = at(box(0.42, 2.1, 0.1, '#ff8fa8', 0.05), WX + sx * 1.1, 3.4, -1.3, kitchen); c.name = 'curtain'; } at(box(2.9, 0.07, 0.07, '#b9783f', 0.03), WX, 4.62, -1.28, kitchen);
  // 台面 / 柜子 / 水槽
  at(box(5.2, 1.5, 1.1, '#3f9f94', 0.03), -2.35, 0.75, -1.05, kitchen); at(box(5.3, 0.12, 1.25, '#fff4e2', 0.03), -2.35, 1.56, -1.0, kitchen); for (let i = 0; i < 4; i++) { at(box(1.1, 1.2, 0.06, '#57b8ab', 0.04), -4.2 + i * 1.22, 0.78, -0.49, kitchen); at(box(0.3, 0.06, 0.06, '#f2c230', 0.02), -4.2 + i * 1.22, 1.24, -0.44, kitchen); }
  const metal = std('#cfd5de', { metalness: 0.6, roughness: 0.3 }); at(box(0.08, 0.5, 0.08, metal, 0.03), WX - 0.75, 1.85, -1.3, kitchen); at(box(0.08, 0.08, 0.42, metal, 0.03), WX - 0.75, 2.1, -1.12, kitchen); at(box(0.9, 0.05, 0.6, '#aab6c6', 0.02), WX - 0.75, 1.61, -1.0, kitchen);
  spare = new THREE.Group(); kitchen.add(spare); const kt = mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.4, 20), std('#e8455f')); at(kt, -0.35, 1.84, -1.1, spare); at(box(0.34, 0.5, 0.3, '#ffffff', 0.05), WX + 0.5, 1.87, -1.15, spare); at(box(0.2, 0.24, 0.2, '#e2785a', 0.05), WX + 0.05, 1.74, -1.2, spare); for (let i = 0; i < 5; i++) { const l = at(box(0.07, 0.36, 0.04, '#4fa36a', 0.02), WX + 0.05 + (i - 2) * 0.05, 2.0, -1.2, spare); l.rotation.z = -(i - 2) * 0.28; }
  // 窗外: 围栏 + 树 + 月亮
  fence = new THREE.Group(); kitchen.add(fence); for (let i = 0; i < 26; i++) at(box(0.42, 3.0, 0.1, i % 2 ? '#8a6a5a' : '#7a5c50', 0.02), -8 + i * 0.45, 1.35, -4.2, fence); at(box(12, 0.12, 0.34, '#a07c68', 0.03), -2.4, 2.88, -4.2, fence); at(box(8, 0.2, 0.7, '#d8c9b8', 0.03), WX, 2.24, -2.0, fence);
  for (const [x, y, s] of [[-4.6, 4.6, 2.0], [-3.8, 5.4, 1.6], [0.4, 4.9, 2.2]]) at(box(s, s, s, '#3f7a58', 0.4), x, y, -7, fence); const moon = mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), false, false); at(moon, -2.75, 5.0, -8, fence); fence.userData.moon = moon;
  // 吊灯
  kLamp = new THREE.Group(); kLamp.position.set(-0.1, 6.6, 0.8); kitchen.add(kLamp); at(box(0.03, 1.6, 0.03, '#4a3a48', 0.01), 0, -0.8, 0, kLamp); const sh = mesh(new THREE.ConeGeometry(0.5, 0.42, 28, 1, true), std('#e8588a', { side: THREE.DoubleSide })); at(sh, 0, -1.7, 0, kLamp); kLamp.userData.bulb = at(mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff1c4' }), false, false), 0, -1.86, 0, kLamp);
  // 冰箱
  const f = new THREE.Group(); f.position.set(FX, 0, FZ); kitchen.add(f); const wh = std('#f3f5fa'), inn = std('#ffffff', { emissive: new THREE.Color('#e6f4ff'), emissiveIntensity: 0.25 }), D = 1.2; fGlow = inn;
  for (const [w, h, d, x, y, z, m] of [[0.1, FH, D, -FW / 2 + 0.05, FH / 2, -D / 2, wh], [0.1, FH, D, FW / 2 - 0.05, FH / 2, -D / 2, wh], [FW, 0.14, D, 0, FH - 0.07, -D / 2, wh], [FW, 0.3, D, 0, 0.15, -D / 2, wh], [FW, FH, 0.06, 0, FH / 2, -D + 0.03, inn], [0.02, FH - 0.4, D - 0.1, -FW / 2 + 0.11, FH / 2, -D / 2, inn], [0.02, FH - 0.4, D - 0.1, FW / 2 - 0.11, FH / 2, -D / 2, inn]]) at(box(w, h, d, m, 0.02), x, y, z, f);
  const rows = [0.3, 1.55, 2.8]; for (const y of [1.55, 2.8]) at(box(FW - 0.2, 0.05, D - 0.12, '#bfe0f2', 0.01), 0, y, -D / 2 - 0.02, f); at(box(0.05, FH - 0.5, D - 0.14, inn, 0.01), 0, FH / 2, -D / 2 - 0.04, f);
  const tape = std('#ffc21f'); f.userData.tapes = []; for (const y of rows.slice(1)) { const t = at(box(FW - 0.16, 0.1, 0.03, tape, 0.005), 0, y, 0.0, f); f.userData.tapes.push(t); } const vt = at(box(0.1, FH - 0.44, 0.03, tape, 0.005), 0, FH / 2 + 0.1, 0.005, f); f.userData.tapes.push(vt);
  const Z = [['二房东', '#c9e2a8'], ['健身', '#ffb98a'], ['博士', '#cdb5ff'], ['护士', '#9fe3dc'], ['暹罗 A', '#d8dce8'], ['暹罗 B', '#d8dce8']];
  const food = (i, g) => { const put = (m, x, y, z = 0) => at(m, x, y, z, g);
    if (i === 0) { put(box(0.3, 0.42, 0.26, '#ff8a5c', 0.05), -0.18, 0.22); put(box(0.26, 0.3, 0.26, '#7ec86a', 0.1), 0.18, 0.16); }
    if (i === 1) { for (let k = 0; k < 3; k++) { put(box(0.6, 0.12, 0.4, '#f6c9a4', 0.05), 0, 0.08 + k * 0.15); } const n = label(160, 70, 0.46, 0.2, q => { q.fillStyle = '#fff'; q.fillRect(0, 0, 160, 70); zh(q, '150 g', 80, 50, 46, '#e8455f'); }); put(n, 0, 0.22, 0.23); }
    if (i === 2) { for (let k = 0; k < 4; k++) { const c = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 16), std(['#ff5a6a', '#468cd6'][k % 2])); put(c, -0.27 + k * 0.18, 0.17); } }
    if (i === 3) { put(box(0.28, 0.5, 0.26, '#ffffff', 0.04), -0.14, 0.26); put(box(0.29, 0.16, 0.27, '#5ab0ee', 0.02), -0.14, 0.24); put(box(0.3, 0.2, 0.28, '#ffd23a', 0.05), 0.2, 0.1); }
    if (i >= 4) { put(box(0.5, 0.1, 0.34, '#8fc6f0', 0.03), 0, 0.06); put(box(0.42, 0.14, 0.2, '#f59a7c', 0.06), 0, 0.16); } };
  Z.forEach(([n, c], i) => { const col = i % 2, row = 2 - (i >> 1), g = new THREE.Group(); at(g, (col ? 1 : -1) * 0.47, rows[row] + (row ? 0.03 : 0.0), -0.45, f); food(i, g); GONE.push(g); const l = label(200, 70, 0.62, 0.217, q => { q.fillStyle = c; q.fillRect(0, 0, 200, 70); zh(q, n, 100, 50, 44, INK); }); at(l, (col ? 1 : -1) * 0.47, rows[row] + (row ? -0.02 : -0.06), 0.045, f); });
  f.userData.g = f; kitchen.userData.f = f;
  // 冰箱门 (0 关, 正角度往外往右开)
  fDoor = new THREE.Group(); fDoor.position.set(FW / 2, 0, 0.02); f.add(fDoor); at(box(FW, FH - 0.04, 0.16, wh, 0.05), -FW / 2, FH / 2, 0.1, fDoor); at(box(FW - 0.2, FH - 0.3, 0.05, inn, 0.02), -FW / 2, FH / 2, 0.0, fDoor); at(box(0.09, 1.2, 0.12, '#aab4c4', 0.04), -FW + 0.22, 2.4, 0.24, fDoor); at(box(FW - 0.02, 0.03, 0.17, '#c9d0dc', 0.005), -FW / 2, 3.1, 0.1, fDoor);
  [['我的', '#ffe14a', -1.0, 3.6, 0.1], ['别动', '#ff9fc2', -0.5, 3.75, -0.12], ['谁吃\n了', '#9fd2ff', -1.35, 2.7, -0.08], ['我的', '#9be3b4', -0.75, 2.55, 0.14], ['150g', '#ffb86a', -0.35, 2.85, -0.1], ['规矩', '#ffffff', -1.0, 1.85, 0.06], ['我的', '#cdb5ff', -0.45, 1.7, 0.12], ['洗碗', '#ffe14a', -1.45, 1.5, 0.1], ['我的', '#ff9fc2', -1.0, 1.0, -0.12], ['我的!', '#9fd2ff', -0.4, 0.8, 0.07]].forEach(([s, c, x, y, r]) => { const n = makeNote(s, c, 0.42); n.position.set(x, y, 0.19); n.rotation.z = r; fDoor.add(n); });
  // 鸡蛋格: 在门内侧 (-z 方向), 托盘 y=2.5
  const TY = 2.5; const tr = std('#a9d6ee'); at(box(1.7, 0.06, 0.52, tr, 0.02), -1.0, TY, -0.28, fDoor); at(box(1.7, 0.16, 0.04, tr, 0.01), -1.0, TY + 0.06, -0.53, fDoor); at(box(1.7, 0.08, 0.5, tr, 0.02), -1.0, TY + 0.56, -0.27, fDoor); for (const x of [-1.85, -0.15]) at(box(0.05, 0.6, 0.5, tr, 0.01), x, TY + 0.28, -0.27, fDoor);
  for (const x of [-0.3, -0.52, -1.7, -1.5]) { const e = mesh(new THREE.SphereGeometry(0.115, 18, 14), std(x > -0.4 || x < -1.6 ? '#f6d2b0' : '#fff6ea')); e.scale.y = 1.25; at(e, x, TY + 0.17, -0.28, fDoor); }
  const tl = label(240, 70, 0.72, 0.21, q => { q.fillStyle = '#ffc6d6'; q.fillRect(0, 0, 240, 70); zh(q, '芒果', 120, 52, 50, INK); }); tl.rotation.y = Math.PI; at(tl, -1.0, TY + 0.72, -0.05, fDoor); const tp = at(box(1.7, 0.09, 0.02, tape, 0.004), -1.0, TY + 0.6, -0.53, fDoor); fDoor.userData.tape = tp;
  for (const [y, k] of [[0.6, 1], [1.5, 0]]) { at(box(1.7, 0.06, 0.45, tr, 0.02), -1.0, y, -0.25, fDoor); at(box(1.7, 0.2, 0.04, tr, 0.01), -1.0, y + 0.1, -0.47, fDoor); for (let i = 0; i < 4; i++) at(box(0.26, 0.56 + (i % 2) * 0.12, 0.26, (k ? ['#ffffff', '#e8455f', '#ffd23a', '#7ec86a'] : ['#5a3a2a', '#ff8a5c', '#5ab0ee', '#ffffff'])[i], 0.06), -1.62 + i * 0.4, y + 0.34, -0.25, fDoor); }
  trayCan = makeCan([['我的', '#ffe14a', 0, 0.02, 0.05]]); fDoor.add(trayCan); trayNote = makeNote('我的', '#ffe14a', 0.3); trayNote.rotation.set(0, Math.PI, 0.1); at(trayNote, -1.0, TY + 0.24, -0.1, fDoor);
  // 架手机的小架子 (镜头 8 前景)
  phoneShelf = new THREE.Group(); kitchen.add(phoneShelf); at(box(1.5, 0.09, 0.5, '#b9783f', 0.03), 0, 0, 0, phoneShelf); const ph = new THREE.Group(); ph.position.set(-0.1, 0.42, 0); ph.rotation.x = -0.16; phoneShelf.add(ph); at(box(0.44, 0.78, 0.05, '#2b2533', 0.04), 0, 0, 0, ph); const scr = label(220, 390, 0.38, 0.7, q => { q.fillStyle = '#3a4460'; q.fillRect(0, 0, 220, 390); q.fillStyle = '#5a6688'; q.fillRect(130, 130, 60, 190); q.fillStyle = '#8fa2c8'; q.fillRect(26, 130, 70, 70); q.fillStyle = 'rgba(0,0,0,0.4)'; q.fillRect(0, 0, 220, 60); zh(q, 'REC 录像', 130, 40, 30, '#fff'); q.fillStyle = '#fff'; q.beginPath(); q.arc(110, 352, 24, 0, 7); q.fill(); q.fillStyle = '#ff3b4a'; q.beginPath(); q.arc(110, 352, 17, 0, 7); q.fill(); }); scr.material = basic(scr.material.map); at(scr, 0, 0, 0.03, ph); const rd = mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff2a3c' }), false, false); at(rd, -0.13, 0.285, 0.035, ph); phoneShelf.userData.red = rd; at(box(0.3, 0.42, 0.3, '#ffd23a', 0.05), 0.5, 0.24, -0.02, phoneShelf);
}
const fridgeOpen = a => { fDoor.rotation.y = a; };
const trayPos = (x, y, z, rx, ry, rz) => { trayCan.visible = true; trayCan.position.set(x, y, z); trayCan.rotation.set(rx, ry, rz); };

// ------------------------------------------------------------------ 洗衣房: 滚筒洗衣机 + 水槽 + 晾衣绳 + 灯
const laundry = new THREE.Group(); scene.add(laundry); let washer, drum, lLamp, lWin; const hang = [];
{
  const ft = canvasTex(256, 256, g => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#8fb4d8' : '#dbeaf6'; g.fillRect(x * 64, y * 64, 64, 64); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6);
  const fl = plane(18, 18, std('#ffffff', { map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.z = 4; laundry.add(fl);
  const wt = boards('#c3b0ea', '#a792d6', 8); wt.repeat.set(1, 3.4); const wl = plane(16, 9, std('#ffffff', { map: wt })); at(wl, 0, 4.5, -1.6, laundry); at(box(16, 0.26, 0.1, '#ffffff', 0.02), 0, 0.13, -1.55, laundry);
  washer = new THREE.Group(); washer.position.set(1.5, 0, -0.75); laundry.add(washer); const wh = std('#f6f8fc'); at(box(1.75, 2.1, 1.4, wh, 0.08), 0, 1.07, 0, washer); at(box(1.6, 0.34, 0.04, '#d7deea', 0.02), 0, 1.86, 0.71, washer); at(box(0.5, 0.2, 0.04, '#3f4a66', 0.03), 0.42, 1.86, 0.735, washer); const kn = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 24), std('#e8588a')); kn.rotation.x = Math.PI / 2; at(kn, -0.05, 1.86, 0.75, washer);
  const sp = label(150, 60, 0.42, 0.168, q => { q.fillStyle = '#2a3350'; q.fillRect(0, 0, 150, 60); zh(q, 'SPIN 甩干', 75, 40, 28, '#7dffb0'); }); at(sp, 0.42, 1.86, 0.76, washer); const rg = mesh(new THREE.TorusGeometry(0.58, 0.09, 14, 48), std('#aeb9cc')); at(rg, 0, 0.95, 0.72, washer); const gl = mesh(new THREE.CircleGeometry(0.56, 48), std('#36507e'), false); at(gl, 0, 0.95, 0.712, washer);
  drum = new THREE.Group(); at(drum, 0, 0.95, 0.73, washer); ['#ff8aa8', '#ffe14a', '#ffffff', '#8fe0c0', '#ff9a4c'].forEach((c, i) => { const a = i / 5 * 6.28, b = box(0.3, 0.22, 0.05, c, 0.02); at(b, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, drum); b.rotation.z = a; }); const shn = mesh(new THREE.PlaneGeometry(0.14, 0.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }), false, false); shn.rotation.z = -0.6; at(shn, -0.24, 1.12, 0.8, washer);
  for (const [x, c, h] of [[-0.55, '#468cd6', 0.6], [-0.2, '#ffd23a', 0.46], [0.5, '#ff8aa8', 0.3]]) at(box(0.28, h, 0.24, c, 0.06), x, 2.12 + h / 2, -0.1, washer);
  at(box(1.4, 0.7, 1.1, '#e3e9f2', 0.08), -2.05, 1.55, -1.0, laundry); at(box(1.15, 0.06, 0.85, '#8fa2ba', 0.02), -2.05, 1.9, -1.0, laundry); for (const x of [-2.6, -1.5]) at(box(0.1, 1.3, 0.1, '#aab4c4', 0.02), x, 0.65, -0.7, laundry); const mt = std('#cfd5de', { metalness: 0.6, roughness: 0.3 }); at(box(0.08, 0.6, 0.08, mt, 0.03), -2.05, 2.2, -1.45, laundry); at(box(0.08, 0.08, 0.45, mt, 0.03), -2.05, 2.48, -1.25, laundry);
  const view = canvasTex(128, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#8cc8ff'); gr.addColorStop(1, '#ffeccb'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7bbf77'; g.beginPath(); g.arc(30, 122, 40, 0, 7); g.arc(96, 130, 48, 0, 7); g.fill(); }); lWin = basic(view); at(plane(1.1, 0.9, lWin), -1.9, 4.0, -1.57, laundry); for (const [w, h, x, y] of [[1.3, 0.1, -1.9, 4.48], [1.3, 0.1, -1.9, 3.52], [0.1, 1.0, -2.48, 4], [0.1, 1.0, -1.32, 4], [0.06, 0.9, -1.9, 4]]) at(box(w, h, 0.1, '#ffffff', 0.02), x, y, -1.53, laundry);
  at(box(7, 0.03, 0.03, '#ffffff', 0.01), 0, 4.75, -0.9, laundry); [['#ff8aa8', 0.0], ['#8fc6f0', 0.62], ['#ffe14a', 1.2], ['#9ad6b2', 1.85]].forEach(([c, x], i) => { const p = new THREE.Group(); at(p, x, 4.75, -0.9, laundry); if (i % 2) { at(box(0.42, 0.55, 0.06, c, 0.04), 0, -0.32, 0, p); at(box(0.7, 0.2, 0.06, c, 0.04), 0, -0.14, 0, p); } else { at(box(0.17, 0.5, 0.08, c, 0.04), 0, -0.28, 0, p); at(box(0.32, 0.15, 0.08, c, 0.04), 0.07, -0.52, 0, p); } at(box(0.05, 0.16, 0.07, '#b9783f', 0.01), 0, 0.02, 0, p); hang.push(p); });
  const sg = label(300, 130, 1.3, 0.56, q => { q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 300, 130); q.strokeStyle = '#468cd6'; q.lineWidth = 8; q.strokeRect(6, 6, 288, 118); zh(q, 'LAUNDRY', 150, 58, 44, '#468cd6'); zh(q, '洗衣房', 150, 106, 38, INK); }); at(sg, -0.62, 3.0, -1.56, laundry);
  lLamp = new THREE.Group(); lLamp.position.set(-0.3, 5.8, 0.2); laundry.add(lLamp); at(box(0.03, 0.9, 0.03, '#4a3a48', 0.01), 0, -0.45, 0, lLamp); at(mesh(new THREE.ConeGeometry(0.46, 0.36, 28, 1, true), std('#ffb02e', { side: THREE.DoubleSide })), 0, -1.02, 0, lLamp); lLamp.userData.bulb = at(mesh(new THREE.SphereGeometry(0.13, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff1c4' }), false, false), 0, -1.16, 0, lLamp);
}
// k: 甩干强度 0..1
function spin(k, t) { washer.position.set(1.5 + 0.035 * k * Math.sin(t * 61), 0.03 * k * Math.abs(Math.sin(t * 47)), -0.75); washer.rotation.z = 0.018 * k * Math.sin(t * 53); drum.rotation.z = -t * (k > 0.05 ? 16 : 0); hang.forEach((h, i) => h.rotation.z = 0.05 * Math.sin(t * 1.7 + i) + 0.16 * k * Math.sin(t * 31 + i * 2)); }

// ------------------------------------------------------------------ 走廊 (镜头 2 开头 / 镜头 3 室友快剪): 墙色跟着换, 一扇小门
const hall = new THREE.Group(); scene.add(hall); let hWall, hDoor, hDoorG; const mateP = {};
{
  const wt = canvasTex(256, 256, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(80,40,90,0.10)'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256); }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(5, 1); hWall = std('#ffffff', { map: wt }); at(plane(18, 10, hWall), 0, 5, -1.6, hall); at(box(18, 0.3, 0.1, '#fff6ee', 0.02), 0, 0.15, -1.55, hall);
  const wd = canvasTex(256, 256, (g, w, h) => { const r = rng(6); for (let y = 0; y < 8; y++) { g.fillStyle = `hsl(${24 + r() * 5},${50 + r() * 8}%,${58 + r() * 6}%)`; g.fillRect(0, y * 32, w, 31); g.fillStyle = 'rgba(110,60,30,0.4)'; g.fillRect(0, y * 32 + 30, w, 2); } }); wd.wrapS = wd.wrapT = THREE.RepeatWrapping; wd.repeat.set(4, 4); const fl = plane(18, 18, std('#ffffff', { map: wd })); fl.rotation.x = -Math.PI / 2; fl.position.z = 4; hall.add(fl);
  hDoorG = new THREE.Group(); hDoorG.position.set(-0.9, 0, -1.5); hall.add(hDoorG); at(plane(1.6, 2.9, new THREE.MeshBasicMaterial({ color: '#3b3158' })), 0, 1.45, 0.0, hDoorG); at(box(0.14, 3.0, 0.2, '#fff', 0.02), -0.87, 1.5, 0, hDoorG); at(box(0.14, 3.0, 0.2, '#fff', 0.02), 0.87, 1.5, 0, hDoorG); at(box(1.88, 0.14, 0.2, '#fff', 0.02), 0, 3.0, 0, hDoorG); hDoor = new THREE.Group(); hDoor.position.set(-0.8, 0, 0.08); hDoorG.add(hDoor); at(box(1.6, 2.86, 0.09, '#5b9be0', 0.03), 0.8, 1.45, 0, hDoor); at(box(1.2, 1.0, 0.12, '#4a87ca', 0.03), 0.8, 0.8, 0, hDoor); at(mesh(new THREE.SphereGeometry(0.08, 14, 10), std('#f2c230')), 1.45, 1.35, 0.1, hDoor); const s = label(260, 120, 1.1, 0.5, q => { q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 260, 120); zh(q, 'LAUNDRY', 130, 54, 42, '#468cd6'); zh(q, '洗衣房', 130, 100, 36, INK); }); at(s, 0.8, 2.15, 0.06, hDoor);
  // 每个室友身后的道具
  const G = n => { const g = new THREE.Group(); hall.add(g); mateP[n] = g; return g; };
  { const g = G('coon'); [['1. 洗碗', '#fff'], ['2. 别动别人的', '#fff'], ['3. 晚10点静音', '#fff'], ['4. 见第1条', '#fff']].forEach(([s], i) => { const l = label(260, 170, 1.35, 0.88, q => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, 260, 170); q.fillStyle = '#7f9e62'; q.fillRect(0, 0, 260, 46); zh(q, '规矩', 130, 35, 32, '#fff'); zh(q, s, 130, 112, 34, INK); q.strokeStyle = 'rgba(120,170,220,0.8)'; q.lineWidth = 6; q.strokeRect(3, 3, 254, 164); }); at(l, i % 2 ? 1.1 : -1.1, i < 2 ? 4.2 : 3.2, -1.55, g); l.rotation.z = (i - 1.5) * 0.04; }); }
  { const g = G('sph'); at(box(2.6, 0.12, 0.8, '#5a5463', 0.04), 0, 0.5, -1.0, g); for (const x of [-1.5, 1.5]) { const b = at(box(0.12, 1.1, 0.8, '#5a5463', 0.03), x * 0.85, 0.55, -1.0, g); } for (const [x, c] of [[-0.9, '#e8455f'], [0, '#468cd6'], [0.9, '#ffb02e']]) { for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 20), std(c)); w.rotation.z = Math.PI / 2; at(w, x + s * 0.24, 0.78, -1.0, g); } at(box(0.4, 0.09, 0.09, '#d5dae3', 0.03), x, 0.78, -1.0, g); } const p = label(240, 300, 1.4, 1.75, q => { q.fillStyle = '#ffd23a'; q.fillRect(0, 0, 240, 300); zh(q, 'NO PAIN', 120, 100, 44, '#e8455f'); zh(q, 'NO TUNA', 120, 156, 44, '#e8455f'); zh(q, '不练没鱼吃', 120, 224, 38, INK); }); at(p, -1.0, 3.5, -1.55, g); }
  { const g = G('phd'); at(box(3.6, 0.12, 1.0, '#c98b5a', 0.03), 0, 1.1, 1.0, g); for (const x of [-1.5, 1.5]) at(box(0.12, 1.1, 0.8, '#a86d45', 0.02), x, 0.55, 1.0, g); const cols = ['#e2574c', '#468cd6', '#ffd23a', '#5bbfa5', '#b58cf2', '#ff9a4c']; for (let i = 0; i < 9; i++) { const b = at(box(0.75 - (i % 3) * 0.08, 0.14, 0.55, cols[i % 6], 0.02), -1.35 + 0.05 * Math.sin(i * 3), 1.24 + i * 0.145, 0.9, g); b.rotation.y = 0.2 * Math.sin(i * 5); } for (let i = 0; i < 4; i++) at(mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.26, 18), std(['#ffffff', '#ff8aa8', '#8fc6f0', '#ffe14a'][i])), 0.95 + (i % 2) * 0.32, 1.3, 0.9 + (i >> 1) * 0.3 - 0.1, g); const cl = label(200, 200, 1.0, 1.0, q => { q.clearRect(0, 0, 200, 200); q.fillStyle = '#fff'; q.beginPath(); q.arc(100, 100, 94, 0, 7); q.fill(); q.strokeStyle = '#e8455f'; q.lineWidth = 12; q.stroke(); q.strokeStyle = INK; q.lineCap = 'round'; q.lineWidth = 12; q.beginPath(); q.moveTo(100, 100); q.lineTo(146, 100); q.stroke(); q.lineWidth = 7; q.beginPath(); q.moveTo(100, 100); q.lineTo(100, 34); q.stroke(); }, { transparent: true }); at(cl, 1.1, 3.9, -1.55, g);
    const lap = new THREE.Group(); at(lap, 0, 1.17, 1.05, g); at(box(1.1, 0.05, 0.6, '#c3c9d6', 0.02), 0, 0.03, 0, lap); const lid = new THREE.Group(); at(lid, 0, 0.05, 0.3, lap); lid.rotation.x = 0.25; at(box(1.1, 0.54, 0.05, '#c3c9d6', 0.03), 0, 0.27, 0, lid); [['PhD', '#ffe14a', -0.36, 0.3, 0.2], ['猫', '#ff9fc2', 0.34, 0.28, -0.2], ['再改\n一版', '#9be3b4', 0, 0.24, 0.05]].forEach(([s, c, x, y, r]) => { const n = makeNote(s, c, 0.26); n.position.set(x, y, 0.03); n.rotation.z = r; lid.add(n); }); }
  { const g = G('nurse'); at(box(0.7, 3.0, 0.16, '#fff6ee', 0.03), 1.5, 1.5, -1.5, g); const r = label(240, 260, 1.4, 1.52, q => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, 240, 260); q.fillStyle = '#28a7a4'; q.fillRect(0, 0, 240, 60); zh(q, '本周排班', 120, 44, 36, '#fff'); ['一 夜班', '二 夜班', '三 夜班', '四 还是夜班'].forEach((s, i) => zh(q, s, 120, 104 + i * 42, 30, INK)); }); at(r, -0.98, 3.65, -1.55, g); const cr = at(box(0.7, 0.2, 0.05, '#e8455f', 0.02), 1.0, 4.0, -1.52, g); at(box(0.2, 0.7, 0.05, '#e8455f', 0.02), 1.0, 4.0, -1.52, g); }
  { const g = G('sia'); for (const x of [-1, 1]) { const p = label(200, 240, 1.15, 1.38, q => { q.fillStyle = '#ffe9f0'; q.fillRect(0, 0, 200, 240); q.fillStyle = '#ff7fa6'; q.beginPath(); q.moveTo(100, 190); q.bezierCurveTo(-10, 110, 40, 30, 100, 82); q.bezierCurveTo(160, 30, 210, 110, 100, 190); q.fill(); zh(q, x < 0 ? '一' : '对', 100, 140, 56, '#fff'); }); at(p, x * 0.85, 3.85, -1.55, g); } }
}

// ------------------------------------------------------------------ 从冰箱里往外拍 (镜头 1 / 封面): 相机在冰箱最里面, 猫在 -z 那头朝着镜头
const pov = new THREE.Group(); scene.add(pov); let povCan;
{
  const inn = std('#e8f3fb'), D = 3.2; at(plane(16, 10, std('#3a3260')), 0, 3, -5, pov); const dk = plane(16, 10, std('#4a4274')); dk.rotation.x = -Math.PI / 2; at(dk, 0, -2.4, -2, pov);
  at(box(5.2, 0.1, D, '#bfe0f2', 0.02), 0, -0.05, D / 2, pov); at(box(5.2, 0.12, D, inn, 0.02), 0, 3.55, D / 2, pov); for (const sx of [-1, 1]) at(box(0.12, 4.2, D, inn, 0.02), sx * 1.24, 2, D / 2, pov); at(box(5.2, 0.1, 0.05, '#ffc21f', 0.01), 0, 0.0, 0.0, pov);
  povCan = makeCan(NOTE7); povCan.scale.setScalar(1.75); at(povCan, 0, 0.42, 1.25, pov);
}
// ------------------------------------------------------------------ 纸箱: 四面 + 四片盖子 (第三集那个"一居室")
const carton = new THREE.Group(); scene.add(carton); const flaps = {}; const BW = 2.0, BD = 1.7, BH = 1.05; let sealTape;
{
  const cd = std('#e2bd8c'), cd2 = std('#d2a670'); const wl = (w, h, d, x, y, z) => at(box(w, h, d, cd, 0.015), x, y, z, carton);
  wl(BW, BH, 0.06, 0, BH / 2, BD / 2); wl(BW, BH, 0.06, 0, BH / 2, -BD / 2); wl(0.06, BH, BD, -BW / 2, BH / 2, 0); wl(0.06, BH, BD, BW / 2, BH / 2, 0); wl(BW, 0.05, BD, 0, 0.03, 0);
  const tag = label(300, 150, 1.7, 0.85, g => { g.clearRect(0, 0, 300, 150); g.save(); g.translate(150, 75); g.rotate(-0.03); zh(g, '一居室', 0, 32, 88, '#2a1c2e'); g.restore(); }, { transparent: true }); at(tag, 0, 0.52, BD / 2 + 0.035, carton);
  const fp = (n, w, d, px, pz, ox, oz) => { const p = new THREE.Group(); p.position.set(px, BH, pz); at(box(w, 0.04, d, cd2, 0.012), ox, 0, oz, p); carton.add(p); flaps[n] = p; };
  fp('f', BW - 0.04, BD / 2, 0, BD / 2, 0, BD / 4); fp('b', BW - 0.04, BD / 2, 0, -BD / 2, 0, -BD / 4); fp('l', BW / 2 - 0.1, BD - 0.1, -BW / 2, 0, -BW / 4, 0); fp('r', BW / 2 - 0.1, BD - 0.1, BW / 2, 0, BW / 4, 0);
  sealTape = box(1, 0.02, 0.3, '#ffc21f', 0.005); carton.add(sealTape); }
// k 0 = 敞开耷拉, 1 = 合上
function setFlaps(f = 0, b = 0, l = 0, r = 0, t = 0) { const w = 0.03 * Math.sin(t * 1.7); flaps.f.rotation.x = lerp(0.12, -Math.PI - 0.0, f) + w * (1 - f); flaps.b.rotation.x = lerp(-0.95, Math.PI, b) - w * (1 - b); flaps.l.rotation.z = lerp(0.85, -Math.PI - 0.02, l) + w * (1 - l); flaps.r.rotation.z = lerp(-0.85, Math.PI + 0.02, r) - w * (1 - r); flaps.f.position.y = BH + 0.05; flaps.b.position.y = BH + 0.045; }
const cR = Array.from({ length: 40 }, (_, i) => { const r = rng(i * 97 + 13); r(); return [r(), r(), r(), r()]; });

// ------------------------------------------------------------------ 角色 / 道具
const mango = makeMango(); scene.add(mango.root); const possum = makePossum(); scene.add(possum.root);
const MID = ['coon', 'sph', 'phd', 'nurse', 'siaA', 'siaB']; const mates = {}, pjs = {}; for (const id of MID) { mates[id] = makeMate(id); scene.add(mates[id].root); pjs[id] = makeMate(id, true); scene.add(pjs[id].root); }
const phoneM = new THREE.Group(); mango.torsoG.add(phoneM); phoneM.position.set(0, 0.62, 0.86); phoneM.rotation.x = -0.55; phoneM.scale.setScalar(1.25);
{ const b = box(0.24, 0.42, 0.04, '#40384a', 0.03); phoneM.add(b); const s = mesh(new THREE.PlaneGeometry(0.2, 0.36), new THREE.MeshBasicMaterial({ color: '#cfe8ff' }), false, false); s.position.z = -0.022; s.rotation.y = Math.PI; phoneM.add(s); }
const chicken = makeChicken(); mango.torsoG.add(chicken); chicken.position.set(0.06, 0.66, 0.86); chicken.scale.setScalar(1.25);
// 室友的道具
const rules = new THREE.Group(); mates.coon.bodyG.add(rules); { rules.position.set(0.1, 0.95, 0.78); rules.rotation.x = -0.12; at(box(0.86, 1.06, 0.025, '#cfe6f8', 0.02), 0, 0, 0, rules); const l = label(220, 270, 0.78, 0.96, q => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, 220, 270); q.fillStyle = '#e8455f'; q.fillRect(0, 0, 220, 54); zh(q, '合租规矩', 110, 40, 36, '#fff'); ['1. 各吃各的', '2. 各洗各的', '3. 别掉毛', '（尽量）'].forEach((s, i) => zh(q, s, 22, 98 + i * 44, 29, INK, 'left')); }); at(l, 0, 0, 0.018, rules); const gl = mesh(new THREE.PlaneGeometry(0.12, 0.8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }), false, false); gl.rotation.z = -0.5; at(gl, 0, 0, 0.03, rules); rules.userData.gl = gl; }
const shaker = new THREE.Group(); mates.sph.arms[1].add(shaker); { shaker.position.set(0, -0.62, 0.14); at(mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.42, 24), std('#d9ecff')), 0, 0.02, 0, shaker); at(mesh(new THREE.CylinderGeometry(0.145, 0.142, 0.24, 24), std('#d9a47c')), 0, -0.05, 0.012, shaker); at(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 24), std('#e8455f')), 0, 0.28, 0, shaker); shaker.scale.setScalar(1.15); }
const torch = new THREE.Group(); scene.add(torch); { const a = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 20), std('#e8455f')); a.rotation.x = Math.PI / 2; torch.add(a); const b = mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.16, 20), std('#ffd23a')); b.rotation.x = Math.PI / 2; at(b, 0, 0, 0.3, torch); const l = mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: '#fffbe0' }), false, false); at(l, 0, 0, 0.385, torch); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.rotation.x = -Math.PI / 2; at(cone, 0, 0, 2.15, torch); torch.userData.cone = cone; }
const handCan = makeCan([['我的', '#ffe14a', 0, 0.02, 0.05]]); scene.add(handCan); const emptyCan = makeCan([['我的', '#ffe14a', 0, 0, 0.1]], true); scene.add(emptyCan);
const milk = box(0.32, 0.6, 0.3, '#ffffff', 0.04); at(box(0.33, 0.2, 0.31, '#5ab0ee', 0.02), 0, -0.02, 0, milk); scene.add(milk);
const sorry = ['#ffe14a', '#ff9fc2', '#9be3b4', '#9fd2ff', '#ffb86a', '#cdb5ff', '#ffffff'].map((c, i) => { const k = makeCan([['对不\n起', c, 0, 0.0, 0.05 * Math.sin(i * 3), 0.01, 0.33]]); scene.add(k); return k; }); const mineNote = makeNote('我的', '#ffe14a', 0.24); scene.add(mineNote);
const stool = new THREE.Group(); scene.add(stool); at(box(1.1, 0.12, 0.8, '#ff9a4c', 0.04), 0, 0.72, 0, stool); for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) at(box(0.12, 0.7, 0.12, '#e07a2c', 0.02), x, 0.35, z, stool);
const lastTape = box(1, 0.1, 0.035, '#ffc21f', 0.005); scene.add(lastTape);
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const dust = []; for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); dust.push(s); }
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
const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
function phoneCard(age, x, y, w, h, title, col, draw) {   // 手机屏幕 (中心 x,y)
  if (age < 0) return; const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 2)); ctx.scale(k, k);
  rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 46, '#2b2533'); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.clip(); ctx.fillStyle = '#f4f1fa'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, 74); if (title) txt(title, 0, -h / 2 + 39, 34, '#fff'); draw(-w / 2, -h / 2 + 74); ctx.restore();
}
// ------------------------------------------------------------------ 第四集的 2D 卡片
const AV = { 健身: '#f2b9ab', 博士: '#5a5270', 护士: '#f2a24e', '暹罗 A': '#c9b49a', '暹罗 B': '#8a6a58', 二房东: '#a9794f' };
const MSG = [['二房东', '欢迎新室友～'], ['健身', '谁吃了我的鸡胸肉？'], ['博士', '谁吃了我的泡面？'], ['护士', '谁喝了我的牛奶？'], ['暹罗 A', '谁吃了我们的三文鱼？'], ['暹罗 B', '谁吃了我们的三文鱼？'], ['二房东', '谁吃了我的胡萝卜？？'], ['健身', '150 克！少了 150 克！'], ['博士', '谁吃了我的。'], ['护士', '谁吃了我的……'], ['健身', '谁！吃了！我的！']];
function drawChat(rt) {   // 镜头 5: 合租群, 越刷越快
  const p = rt < 1.2 ? 0 : 0.55 * (rt - 1.2) + 0.36 * Math.max(0, rt - 2.2) ** 2.05, n = Math.min(99, 4 + Math.floor(p * 3.1 + rt));
  phoneCard(rt - 0.5, 782, 880, 500, 640, '', '#2ea47c', (x, y) => {
    txt('温馨小家（7）', x + 26, y - 36, 34, '#fff', null, 0, 'left'); rr(x + 372, y - 62, 108, 52, 26, RED); txt(rt > 2.4 ? '99+' : String(n), x + 426, y - 34, 34, '#fff');
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, 500, 566); ctx.clip(); const H1 = 112, base = p * H1;
    for (let i = Math.max(0, Math.floor(base / H1) - 1); i < base / H1 + 6; i++) { const m = i === 0 ? MSG[0] : MSG[1 + (i - 1) % 10], yy = y + 16 + i * H1 - base; ctx.fillStyle = AV[m[0]]; ctx.beginPath(); ctx.arc(x + 48, yy + 48, 30, 0, 7); ctx.moveTo(x + 22, yy + 34); ctx.lineTo(x + 26, yy + 4); ctx.lineTo(x + 46, yy + 22); ctx.moveTo(x + 50, yy + 22); ctx.lineTo(x + 70, yy + 4); ctx.lineTo(x + 74, yy + 34); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 34, yy + 40, 9, 12); ctx.fillRect(x + 53, yy + 40, 9, 12);
      txt(m[0], x + 94, yy + 14, 22, '#8a7a96', null, 0, 'left'); const hot = i > 0; ctx.font = `30px ${FONT}`; const w = ctx.measureText(m[1]).width + 40; rr(x + 90, yy + 30, w, 58, 18, hot ? '#ffe9a0' : '#ffffff'); txt(m[1], x + 110, yy + 60, 30, hot ? RED : INK, null, 0, 'left'); }
    ctx.restore(); });
}
function drawEyes(rt, look) {   // 镜头 6: 芒果眯眼扫视 (横条特写)
  const k = back((rt - 3.35) / 0.3); if (rt < 3.35) return; const h = 200 * k, y = 640; ctx.save(); ctx.beginPath(); ctx.rect(0, y - h / 2, W, h); ctx.clip(); ctx.fillStyle = '#fde0e9'; ctx.fillRect(0, y - h / 2, W, h); ctx.fillStyle = 'rgba(238,92,138,0.6)'; ctx.fillRect(60, y + 66, 130, 40); ctx.fillRect(890, y + 66, 130, 40);
  for (const s of [-1, 1]) { const x = 540 + s * 215; ctx.fillStyle = '#1b1218'; ctx.fillRect(x - 105, y - 22, 210, 82); const lx = look * 52; ctx.fillStyle = '#fff'; ctx.fillRect(x - 42 + lx, y - 8, 46, 40); ctx.fillRect(x + 22 + lx, y + 26, 22, 22); ctx.strokeStyle = '#1b1218'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x - 118, y - 24 + (s < 0 ? -20 : 20)); ctx.lineTo(x + 118, y - 24 + (s < 0 ? 20 : -20)); ctx.stroke(); } ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, y - h / 2 - 8, W, 8); ctx.fillRect(0, y + h / 2, W, 8);
}
// 监控画面: 黑白 + 扫描线 + 噪点 + 时间
const noiseC = document.createElement('canvas'); { noiseC.width = noiseC.height = 270; const g = noiseC.getContext('2d'), im = g.createImageData(270, 270), r = rng(77); for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 34; } g.putImageData(im, 0, 0); }
const NV = 'grayscale(1) contrast(1.18) brightness(1.12)';
function cctvFx(c, w, h, gt, clock, big) {
  const f = Math.round(gt * 30); c.save(); c.imageSmoothingEnabled = false; const ox = (f * 97) % 270, oy = (f * 61) % 270, s = big ? 3 : 2; for (let y = -oy * s; y < h; y += 270 * s) for (let x = -ox * s; x < w; x += 270 * s) c.drawImage(noiseC, x, y, 270 * s, 270 * s); c.restore();
  c.fillStyle = 'rgba(0,0,0,0.13)'; const st = big ? 8 : 5; for (let y = 0; y < h; y += st) c.fillRect(0, y, w, st * 0.36); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, (gt * 260) % (h + 200) - 100, w, big ? 90 : 40);
  const g = c.createRadialGradient(w / 2, h / 2, h * 0.22, w / 2, h / 2, h * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (!big) return; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 7; for (const [x, y, a, b] of [[60, 380, 1, 1], [1020, 380, -1, 1], [60, 1560, 1, -1], [1020, 1560, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 80, y); c.lineTo(x, y); c.lineTo(x, y + b * 80); c.stroke(); }
  if (gt % 1 < 0.6) { c.fillStyle = '#ff3b4a'; c.beginPath(); c.arc(104, 432, 15, 0, 7); c.fill(); } txt('REC 录像', 134, 434, 36, '#fff', 'rgba(0,0,0,0.75)', 9, 'left'); txt(clock, 976, 434, 40, '#fff', 'rgba(0,0,0,0.75)', 9, 'right');
}
const camC = document.createElement('canvas'); camC.width = 540; camC.height = 640; const camX = camC.getContext('2d');
function replayT(rt) { const u = ease(rt, 2.9, 4.7), m = 60 + Math.round(132 * u); return `0${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
function drawReplay(rt) {   // 镜头 9: 手机里的录像
  const z = 1 + 0.16 * ease(rt, 4.7, 5.3); ctx.save(); ctx.translate(540, 850); ctx.scale(z, z); ctx.translate(-540, -850);
  phoneCard(rt - 2.4, 540, 850, 540, 714, '', '#2b2533', (x, y) => { ctx.drawImage(camC, x, y, 540, 640); const ff = between(rt, 2.9, 4.7); txt(replayT(rt), x + 270, y - 35, 44, rt > 4.7 ? '#ffe14a' : '#fff'); if (ff) { txt('▶▶ 快进 ×16', x + 270, y + 300, 44, '#fff', 'rgba(0,0,0,0.6)', 8); } rr(x + 30, y + 596, 480, 12, 6, 'rgba(255,255,255,0.35)'); rr(x + 30, y + 596, 480 * lerp(0.05, 0.62, ease(rt, 2.9, 4.7)), 12, 6, RED); if (rt > 4.8) { const k = back((rt - 4.8) / 0.3); ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x + 270, y + 310, 200 / Math.max(k, 0.2), 0, 7); ctx.stroke(); } }); ctx.restore();
}
function drawSteve(rt) {   // 镜头 11: 给 Steve 发消息
  phoneCard(rt - 0.3, 775, 850, 540, 640, '', '#8a5634', (x, y) => { txt('Steve 老板', x + 30, y - 35, 36, '#fff', null, 0, 'left'); const q = '能多排两个班吗？', n = clamp(Math.floor((rt - 1.5) * 5), 0, q.length), sent = rt > 3.4;
    if (sent) { const k = back((rt - 3.4) / 0.25); ctx.save(); ctx.translate(x + 510, y + 60); ctx.scale(k, k); rr(-370, -36, 360, 84, 26, '#a5e8a0'); txt(q, -190, 7, 36, INK); ctx.restore(); }
    if (between(rt, 3.6, 4.0)) { rr(x + 24, y + 150, 150, 74, 26, '#fff'); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#9a8aa6'; ctx.beginPath(); ctx.arc(x + 62 + i * 36, y + 187 - 8 * Math.max(0, Math.sin(rt * 14 - i)), 9, 0, 7); ctx.fill(); } }
    if (rt > 4.0) { const k = back((rt - 4.0) / 0.3); ctx.save(); ctx.translate(x + 24, y + 216); ctx.scale(k, k); rr(0, -60, 470, 142, 28, '#ffffff'); txt("You'll be right, mate", 235, -20, 42, INK); txt('放心，没问题的', 235, 42, 38, '#8a5a7a'); ctx.restore(); }
    if (rt > 4.8) { const k = back((rt - 4.8) / 0.3); ctx.save(); ctx.translate(x + 24, y + 380); ctx.scale(k, k); rr(0, -50, 390, 134, 28, '#ffffff'); txt('Hungry, mate?', 195, -10, 40, INK); txt('饿了吧，伙计？', 195, 44, 36, '#8a5a7a'); ctx.restore(); }
    rr(x + 20, y + 486, 500, 66, 33, '#ffffff'); if (!sent) txt(q.slice(0, n) + (rt % 0.6 < 0.3 ? '|' : ''), x + 46, y + 520, 34, INK, null, 0, 'left'); });
}

// ------------------------------------------------------------------ 每个镜头
const ENVS = { kitchen, laundry, hall, pov };
const env = kind => { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; };
let labels = [];
const L = (fn) => labels.push(fn);
const mpos = (x, y, z, ry = 0) => { mango.root.position.set(x, y, z); mango.root.rotation.set(0, ry, 0); };
const between = (t, a, b) => t >= a && t < b;
const world = (obj, x, y, z) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const seen = (t0, t1, obj, off, fn) => L((rt) => { if (between(rt, t0, t1)) { const [x, y] = proj(obj, off); fn(x, y, rt - t0); } });
const PROPS = [mango.root, possum.root, carton, torch, handCan, emptyCan, milk, mineNote, stool, lastTape, ...sorry, ...dust, ...MID.flatMap(id => [mates[id].root, pjs[id].root])];
const put = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s * (c.size || 1)); };
const DAY = () => { hemi.color.set('#fff4ea'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; warm.intensity = 0; lWin.color.set('#ffffff'); fence.userData.moon.visible = false; setSky('#6fb4f2', '#cfe8fb'); kLamp.userData.bulb.material.color.set('#fff1c4'); lLamp.userData.bulb.material.color.set('#fff1c4'); };
const NIGHT = (k = 1) => { hemi.color.set('#b9b4f6'); hemi.groundColor.set('#5a4a90'); hemi.intensity = 0.95 * k; sun.color.set('#c0c0ff'); sun.intensity = 0.65 * k; lWin.color.set('#3a3a80'); fence.userData.moon.visible = true; setSky('#1c2458', '#5a4f9e'); };
const lampOn = (x, y, z, i, c = '#ffc98a') => { warm.color.set(c); warm.position.set(x, y, z); warm.intensity = i; };
const sunAt = (x, y, z, dx = 4, dy = 9, dz = 6) => { sun.target.position.set(x, y, z); sun.position.set(x + dx, y + dy, z + dz); };
const inBox = (x = 0, z = 0, ry = 0, y = 0.3) => { carton.visible = true; carton.position.set(x, 0, z); carton.rotation.set(0, ry, 0); mpos(x, y, z, ry); };
const HOLD = [{ x: -1.35, z: -0.12, bend: -0.35 }, { x: -1.35, z: -0.12, bend: -0.35 }], HUG = [{ x: -1.25, z: -0.2, bend: -0.3 }, { x: -1.25, z: -0.2, bend: -0.3 }];
const zzz = (x0, y0, a, b) => L((r) => { if (between(r, a, b)) for (let i = 0; i < 3; i++) { const u = (r * 0.55 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('Z', x0 + i * 40 + 26 * Math.sin(u * 6), y0 - 170 * u, 38 + 40 * u, LAV, '#fff', 10); ctx.globalAlpha = 1; } });
const fridgeStock = (full, coonOnly) => GONE.forEach((g, i) => g.visible = full && !(coonOnly || []).includes(i));
// lt: 画面时间 (定格时停住), rt: 真实时间 (字幕/盖章用)
function setup(name, lt, dur, gt, rt, part) {
  PROPS.forEach(o => o.visible = false); mango.root.scale.setScalar(1); phoneM.visible = chicken.visible = false; carton.rotation.set(0, 0, 0); setFlaps(0, 0, 0, 0, gt); sealTape.visible = false; phoneShelf.visible = false; spare.visible = true; trayCan.visible = trayNote.visible = false; rules.visible = shaker.visible = true; winLight.intensity = 0;
  petals.visible = false; sparkle.visible = true; fridgeOpen(0); fridgeStock(true); fDoor.userData.tape.visible = true; kitchen.userData.f.userData.tapes.forEach(m => m.visible = true); spin(0, gt); fGlow.emissiveIntensity = 0.25; kLamp.rotation.z = 0.02 * Math.sin(gt * 1.2); lLamp.rotation.z = 0.02 * Math.sin(gt * 1.3); camera.up.set(0, 1, 0);
  DAY(); sunAt(0, 0, 0); { const c = sun.shadow.camera; if (c.right !== 7) { c.left = c.bottom = -7; c.right = c.top = 7; c.updateProjectionMatrix(); } }
  renderer.toneMappingExposure = 1.0; bloom.strength = 0.2;
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true, fov = 30, shake = 0, cctv = false;
  const FXw = FX, dg = kitchen.userData.f;
  switch (name) {
    case 'hook': {   // 1. 全黑 → 啪 → 七张脸七只爪子, 齐声哈气, 定格 → 焦点拉回罐头
      env('pov'); sparkle.visible = false; push = false; hemi.color.set('#e4f1ff'); hemi.groundColor.set('#6a5a98'); hemi.intensity = 1.35; sun.color.set('#f2f8ff'); sun.intensity = 1.6; sunAt(0, 1, -1, 0.6, 5, 8); winLight.position.set(0, 3.4, 2.0); winLight.intensity = 7;
      const lunge = back(clamp((lt - 0.3) / 0.3), 2.2), hiss = lt < 1.75, foc = ease(lt, 1.75, 2.6), tug = 1 - ease(lt, 1.7, 2.2); sevenCats(gt, lt, lunge, hiss, tug);
      camPos = [0, lerp(1.95, 1.7, foc), lerp(6.0, 5.3, foc)]; camTgt = [0, lerp(1.75, 1.42, foc), 0]; fov = 42; shake = between(lt, 0.3, 0.95) ? 0.03 : 0;
      L((r) => { if (r < 0.3) { ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, W, H); } else if (r < 0.42) { ctx.fillStyle = `rgba(235,248,255,${0.8 * (1 - (r - 0.3) / 0.12)})`; ctx.fillRect(0, 0, W, H); } if (between(r, 0.35, 1.6)) { ctx.save(); ctx.translate(540, 330); ctx.rotate(-0.06); pop('哈——！！', 0, 0, 150, RED, r - 0.35); ctx.restore(); } });
      break;
    }
    case 'laundry': {   // 2. 前一天: 缅因猫推开小门 → 洗衣房 → 洗衣机轰地甩干
      if (lt < 2.75) { env('hall'); hWall.color.set('#ffd08a'); hDoorG.visible = true; Object.values(mateP).forEach(g => g.visible = false); hDoor.rotation.y = -1.9 * back(clamp((lt - 1.25) / 0.5), 1.2); put(mates.coon, -2.15 + 0.55, 0, 0.35, 0.35); rules.visible = false; mates.coon.update(gt, { yaw: 0.35, pitch: 0.05, talk: between(lt, 0.4, 2.4), arm: [{ x: -0.3 }, { x: lt > 1.0 ? -1.5 : -0.3, z: 0.5 }] });
        const inn = ease(lt, 0.0, 1.1); mpos(lerp(3.6, 0.95, inn), 0, 0.9, -0.55); mango.update(gt, { outfit: 'tee', walk: inn < 1 ? 1 : 0, eyes: lt > 1.5 ? 'wide' : 'normal', mouth: lt > 1.6 ? 'o' : 'smile', look: -0.6, yaw: -0.15, tailUp: true, arm: [{ x: -1.3, z: 0.42 }, { x: -1.3, z: 0.42 }] }); carton.visible = true; carton.scale.setScalar(0.62); carton.position.copy(world(mango.torsoG, 0, -0.2, 0.92)); carton.rotation.y = -0.55;
        camPos = [-0.35, 2.9, 12.6]; camTgt = [-0.35, 1.75, 0]; seen(0.5, 2.5, mates.coon.headG, [0, 1.3, 0], (x, y, a) => bubble('这间采光最好。', x + 90, y - 40, 44, a)); }
      else { env('laundry'); carton.scale.setScalar(1); lampOn(-0.3, 4.4, 1.4, 5); const on = lt > 5.0 ? clamp((lt - 5.0) / 0.25) : 0, drop = bounce((lt - 2.75) / 0.5); inBox(-0.62, 0.35, 0); carton.position.y = 1.2 * (1 - drop); mango.root.position.y += 1.2 * (1 - drop); spin(on, gt); const j = on * 0.03; carton.position.x += j * Math.sin(gt * 59); mango.root.position.x += j * Math.sin(gt * 59); mango.root.position.y += 0.03 * on * Math.abs(Math.sin(gt * 43));
        mango.update(gt, { outfit: 'tee', sit: true, eyes: on ? 'spiral' : lt < 4.4 ? 'normal' : 'half', mouth: on ? 'wobble' : lt < 4.4 ? 'smile' : 'flat', look: 0.4, puff: on, tremble: on * 3, ears: on * 0.6, arm: [{ x: -0.5, z: 0.4 }, { x: -0.5, z: 0.4 }] }); shake = on * 0.035;
        camPos = [0.35, 3.3, 13.2]; camTgt = [0.35, 2.05, 0]; L((r) => { if (between(r, 5.0, 6.3)) pop('轰————', 700, 690, 120, RED, r - 5.0); }); }
      break;
    }
    case 'mates': {   // 3. 五张快剪, 每只一个动作
      env('hall'); hDoorG.visible = false; const k = lt < 3.0 ? 0 : lt < 5.2 ? 1 : lt < 7.5 ? 2 : lt < 9.7 ? 3 : 4, a = lt - [0, 3.0, 5.2, 7.5, 9.7][k], ids = ['coon', 'sph', 'phd', 'nurse', 'sia']; Object.entries(mateP).forEach(([n, g]) => g.visible = n === ids[k]); hWall.color.set(['#ff9f7a', '#7fc3f2', '#7d6cc4', '#ffc24e', '#ff9ec2'][k]); const y0 = 0.7 * (1 - bounce(a / 0.4)); camPos = [0, 2.3, 10.9 - 0.9 * (1 - Math.exp(-a * 5))]; camTgt = [0, 1.55, 0];
      if (k === 0) { put(mates.coon, 0, y0, 0); const tap = lt > 1.2 ? Math.max(0, Math.sin(lt * 9)) : 0; rules.position.y = 0.95 + 0.02 * tap; rules.rotation.y = 0.08 * Math.sin(lt * 14) * Math.exp(-lt * 2); rules.userData.gl.position.x = -0.28 + ((lt * 0.5) % 0.56); mates.coon.update(gt, { expr: 'half', talk: false, pitch: 0.08, arm: [{ x: -1.25, z: -0.1 }, { x: -1.35 - 0.18 * tap, z: -0.34 }] }); }
      if (k === 1) { put(mates.sph, 0, y0, 0); const sh = lt > 3.3; mates.sph.update(gt, { expr: 'smug', hop: 0.4, tilt: 0.08, arm: [{ x: 0, z: 2.35 + 0.1 * Math.sin(gt * 6) }, { x: -1.7 + (sh ? 0.32 * Math.sin(gt * 27) : 0), z: 0.2 }] }); seen(3.4, 5.15, mates.sph.headG, [0, 1.4, 0], (x, y, q) => bubble('今日份：150 g', x + 150, y - 20, 44, q)); }
      if (k === 2) { NIGHT(1.15); lampOn(0.2, 2.6, 2.2, 5, '#9fd0ff'); put(mates.phd, 0, y0 + 0.4, 0.05); mates.phd.update(gt, { expr: 'mid', still: true, pitch: 0.12, arm: [{ x: -1.15 + 0.16 * Math.max(0, Math.sin(gt * 26)), z: -0.12 }, { x: -1.15 + 0.16 * Math.max(0, -Math.sin(gt * 26)), z: -0.12 }] }); L((r) => { for (let i = 0; i < 3; i++) if (between(r, 5.4 + i * 0.6, 6.0 + i * 0.6)) pop('哒哒哒', [250, 830, 260][i], [820, 900, 1000][i], 60, '#5a49b0', r - 5.4 - i * 0.6); }); }
      if (k === 3) { put(mates.nurse, 0, y0, 0); const nod = 0.42 * Math.max(0, Math.sin((lt - 7.7) * 2.6)); mates.nurse.update(gt, { expr: 'sleep', still: true, pitch: nod, tilt: 0.12 * Math.sin(lt * 1.5), arm: [{ x: 0, z: 0.1 }, { x: 0, z: 0.1 }] }); mates.nurse.root.rotation.z = 0.07 * Math.sin(lt * 1.9); zzz(690, 800, 7.8, 9.7); }
      if (k === 4) { const snap = back(clamp((lt - 10.4) / 0.14), 2.6), yw = lerp(-0.85, 0, snap); for (const [id, x, r] of [['siaA', -0.56, 0.05], ['siaB', 0.56, -0.05]]) { put(mates[id], x, y0, 0, r); mates[id].update(gt - (id === 'siaA' ? 0 : 0), { expr: lt < 10.4 ? 'idle' : 'big', still: true, yaw: yw, tilt: 0.04 * Math.sin(gt * 2), arm: [{ x: 0, z: 0.06 }, { x: 0, z: 0.06 }] }); } L((r) => { if (between(r, 10.4, 10.75)) pop('唰！', 540, 720, 120, RED, r - 10.4); }); seen(12.0, 12.0, mates.siaA.headG, [0, 1, 0], () => {}); }
      break;
    }
    case 'fridge': {   // 4. 贴最后一条胶带 → 罐头竖着塞不进 → 侧着"咔"
      env('kitchen'); lampOn(0.4, 4.4, 2.5, 3); fridgeOpen(2.5); fGlow.emissiveIntensity = 0.4; spare.visible = true; const hx = FX + 1; 
      if (lt < 2.2) { const u = ease(lt, 0.5, 1.5); put(mates.coon, FX - 1.05, 0, 1.0, 0.75); rules.visible = false; mates.coon.update(gt, { expr: lt > 1.5 ? 'happy' : 'idle', yaw: 0.3, arm: [{ x: 0 }, { x: -1.9 + 0.25 * u, z: 0.1 }] }); dg.userData.tapes[0].visible = false; lastTape.visible = true; lastTape.scale.x = Math.max(0.02, (FW - 0.16) * u); lastTape.position.set(FX - (FW - 0.16) / 2 * (1 - u), 1.55, FZ + 0.03); mpos(3.55, 0, 1.3, -0.45); mango.update(gt, { outfit: 'tee', look: -0.6, eyes: 'normal', brow: 'up', arm: HUG, tailUp: true }); handCan.visible = true; handCan.position.copy(world(mango.torsoG, 0, 0.42, 0.72)); handCan.rotation.set(0, -0.45, 0); camPos = [1.9, 3.2, 16.4]; camTgt = [1.9, 2.25, 0]; L((r) => { if (between(r, 0.5, 1.6)) pop('嘶啦——', 330, 700, 70, ORANGE, r - 0.5); }); }
      else { const ry = 2.5; stool.visible = true; stool.position.set(4.15, 0, 1.15); mpos(4.15, 0.78, 1.15, -0.75); const bonk = lt < 4.15, t1 = lt < 4.15 ? 0.5 + 0.5 * Math.sin((lt - 2.4) * 9) : 0, u = ease(lt, 4.45, 4.75), ok = lt > 4.75; if (bonk) trayPos(-1.0, 2.80, -0.62 - 0.22 * t1, 0, Math.PI, 0); else trayPos(-1.0, 2.76, lerp(-0.84, -0.27, u), 0, Math.PI, Math.PI / 2 * ease(lt, 4.15, 4.4)); if (ok) trayCan.position.x += 0.01 * Math.sin(lt * 60) * Math.exp(-(lt - 4.75) * 8);
        mango.update(gt, { outfit: 'tee', eyes: ok ? 'happy' : bonk ? 'normal' : 'wide', mouth: ok ? 'smile' : bonk ? 'flat' : 'o', brow: ok ? 'none' : 'worry', sweat: bonk, look: -0.7, yaw: ok ? 0.5 : -0.1, pitch: ok ? 0.25 * Math.max(0, Math.sin((lt - 4.8) * 8)) : 0, arm: ok ? [{ x: -0.2, z: 0.3 }, { x: -0.2, z: 0.3 }] : [{ x: -1.45 - 0.1 * t1, z: -0.2 }, { x: -1.45 - 0.1 * t1, z: -0.2 }] });
        camPos = [2.9, 3.5, 9.6]; camTgt = [3.45, 2.35, 0.4]; L((r) => { for (const T of [2.75, 3.45, 4.0]) if (between(r, T, T + 0.3)) pop('咚', 330, 760, 80, INK, r - T); if (between(r, 4.75, 5.45)) pop('咔！', 330, 740, 110, MINT, r - 4.75); }); }
      break;
    }
    case 'chat': {   // 5. 当晚, 纸箱里刷合租群
      env('laundry'); NIGHT(); inBox(-0.62, 0.35, 0.08); phoneM.visible = true; const sp = lt < 2.2 ? 1.5 : 3 + 5 * ease(lt, 2.2, 6), fl = 0.7 + 0.5 * Math.sin(gt * sp * 2.2) * (lt > 2 ? 1 : 0.3); winLight.color.set('#cfe8ff'); winLight.position.set(-0.6, 1.7, 1.75); winLight.intensity = 3.4 * fl; lampOn(2.4, 4.4, 1, 3, '#a89cff'); lLamp.userData.bulb.material.color.set('#6a5a8a'); const w = lt > 2.4, hot = lt > 4.5;
      mango.update(gt, { outfit: 'tee', sit: true, eyes: w ? 'wide' : 'normal', brow: w ? 'up' : 'none', mouth: hot ? 'o' : w ? 'wobble' : 'w', sweat: hot, lookY: 0.5, look: 0.3, pitch: 0.1, ears: hot ? 0.7 : 0, tremble: hot ? 0.8 : 0, arm: HOLD }); L((r) => { if (r < 6.45 || true) drawChat(Math.min(r, 6.5)); });
      camPos = [0.45, 3.4, 11.8]; camTgt = [0.38, 1.75, 0]; bloom.strength = 0.3;
      break;
    }
    case 'gone': {   // 6. 鸡蛋格空了 → 眯眼扫视三组嫌疑人
      if (lt < 3.4) { env('kitchen'); lampOn(1, 4.4, 3, 2.5); fridgeOpen(2.5); trayNote.visible = true; trayNote.rotation.z = 0.1 + 0.12 * Math.sin(lt * 5) * Math.exp(-lt * 0.8); stool.visible = true; stool.position.set(4.15, 0, 1.15); mpos(4.15, 0.78, 1.15, -0.55); const sad = ease(lt, 1.2, 2.6); mango.update(gt, { outfit: 'tee', eyes: sad > 0.7 ? 'half' : 'wide', brow: sad > 0.4 ? 'worry' : 'up', mouth: sad > 0.4 ? 'wobble' : 'o', look: -0.6, yaw: -0.1, ears: sad, droop: sad, teary: lt > 2.3, arm: [{ x: 0, z: 0.1 }, { x: 0, z: 0.1 }] }); camPos = [2.8, 3.6, 9.8]; camTgt = [3.4, 2.45, 0.4]; if (lt < 1.0) { camPos = [3.2, 3.4, 6.6]; camTgt = [3.4, 2.75, 0.2]; } }
      else { env('kitchen'); lampOn(0, 4.4, 3, 2); sunAt(0, 0, 0); const k = lt < 4.9 ? 0 : lt < 6.4 ? 1 : 2, a = lt - [3.4, 4.9, 6.4][k]; const X = -1.0; camPos = [X, 2.4, 11.6 - 0.8 * ease(a, 0, 1.4)]; camTgt = [X, 1.95, 0];
        if (k === 0) { put(mates.sph, X, 0, 0.6, 0.3); const dr = between(a, 0.1, 1.1); mates.sph.update(gt, { expr: dr ? 'drink' : 'smug', pitch: dr ? -0.25 : 0, yaw: -0.2, arm: [{ x: 0, z: 0.3 }, dr ? { x: -2.35, z: -0.5 } : { x: -1.2, z: 0 }] }); }
        if (k === 1) { put(mates.phd, X, 0, 0.6, 0); const y = between(a, 0.2, 1.2); mates.phd.update(gt, { expr: y ? 'yawn' : 'half', pitch: y ? -0.2 : 0.1, arm: [{ x: 0, z: 0.1 }, y ? { x: -2.2, z: -0.35 } : { x: 0, z: 0.1 }] }); seen(5.2, 6.4, mates.phd.headG, [0, 1, 0], (x, y_, q) => pop('哈～欠', x + 260, y_ + 190, 56, '#5a49b0', q)); }
        if (k === 2) { for (const [id, x, r] of [['siaA', -0.64, 0.42], ['siaB', 0.64, -0.42]]) { put(mates[id], X + x, 0, 0.6, r); const g_ = lt > 7.35; mates[id].update(gt, { expr: g_ ? 'big' : 'smug', still: true, yaw: g_ ? -r : 0.15 * Math.sign(x) * -1, tilt: x * 0.18, arm: x < 0 ? [{ x: 0, z: 0.1 }, { x: -2.1, z: -0.2 }] : [{ x: -2.1, z: -0.2 }, { x: 0, z: 0.1 }] }); } seen(6.6, 7.35, mates.siaA.headG, [0.5, 1, 0], (x, y, q) => pop('叽叽咕咕', x + 40, y + 60, 54, '#6d4c40', q)); }
        L((r) => { drawEyes(r, [-0.9, 0.05, 0.9][k] * 1 + 0.1 * Math.sin(r * 3)); pill(['嫌疑人 1 · 在喝，可疑', '嫌疑人 2 · 没睡，可疑', '嫌疑人 3+4 · 咬耳朵，可疑'][k], 540, 795, 42, [RED, LAV, SKY][k], '#fff', a - 0.1); }); }
      break;
    }
    case 'roof': {   // 7. 天花板咚咚咚 → 窗外围栏上的负鼠
      NIGHT(); if (lt < 4.3) { env('laundry'); lampOn(-0.3, 4.4, 1.2, 5); inBox(-0.62, 0.35, 0); const st = [0.8, 1.5, 2.2, 2.9, 3.6]; let imp = 0, n = 0; st.forEach((T, i) => { if (lt >= T) { imp = Math.exp(-(lt - T) * 5); n = i; } }); lLamp.rotation.z = 0.22 * imp * Math.sin((lt * 24)); lLamp.position.y = 5.8 - 0.09 * imp; const X = -2 + n * 0.95; mango.update(gt, { outfit: 'tee', sit: true, eyes: lt > 0.8 ? 'wide' : 'half', brow: lt > 0.8 ? 'up' : 'none', mouth: 'o', look: clamp(X * 0.5, -1, 1), lookY: -1, pitch: -0.32, yaw: 0.25 * clamp(X, -1, 1.5), swivel: imp > 0.4, ears: 0.1, arm: [{ x: -1.0, z: 0.3 }, { x: -1.0, z: 0.3 }] }); shake = imp * 0.03;
        dust.forEach((d, i) => { const r = cR[i], T = st[i % 5], a = lt - T; if (a < 0 || a > 1.6) return; d.visible = true; d.position.set(-2 + (i % 5) * 0.95 + (r[0] - 0.5) * 0.9, 5.4 - 1.3 * a - 0.9 * a * a, 0.5 + r[1]); d.scale.setScalar(0.12 + 0.22 * r[2] + 0.2 * a); d.material.opacity = 0.75 * (1 - a / 1.6); }); L((r) => st.forEach((T, i) => { if (between(r, T, T + 0.55)) pop('咚', 170 + i * 175, 640 + (i % 2) * 40, 92, INK, r - T); })); camPos = [0.1, 2.5, 13.4]; camTgt = [0.05, 2.6, 0]; }
      else { env('kitchen'); lampOn(0, 2.4, 2, 1.0, '#8f8cff'); kLamp.userData.bulb.material.color.set('#5a4a78'); winLight.color.set('#c4ccff'); winLight.position.set(WX, 4.2, -3.2); winLight.intensity = 9; const u = clamp((lt - 4.4) / 1.6), stop = lt > 6.0; put(possum, lerp(WX - 2.2, WX + 0.05, u), 2.94, -4.15, stop ? lerp(Math.PI / 2, 0.15, ease(lt, 6.0, 6.3)) : Math.PI / 2, 0.92); possum.update(gt, { walk: u < 1 ? 1 : 0, glow: true, eye: 1.05, yaw: stop ? 0 : 0.7 * Math.max(0, Math.sin(lt * 2)) }); camPos = [WX + 0.35, 3.5, 6.6]; camTgt = [WX, 3.42, -1.6]; fov = 32; bloom.strength = 0.3; }
      break;
    }
    case 'ambush': {   // 8. 手机架好录像, 纸箱里只露两只眼睛和一支手电 → 睡着滑进箱子
      env('kitchen'); NIGHT(0.95); lampOn(-1, 3.4, 3.2, 2.6, '#a8a0ff'); kLamp.userData.bulb.material.color.set('#5a4a78'); phoneShelf.visible = true; phoneShelf.position.set(-0.55, 2.95, 4.6); phoneShelf.scale.setScalar(0.8); phoneShelf.userData.red.visible = gt % 1 < 0.6; const cx = -0.62, cz = 1.5, ry = 0.5; trayNote.visible = false;
      const nod1 = lt > 4.6 ? 0.16 * Math.max(0, Math.sin((lt - 4.6) * 3.4)) : 0, sink = ease(lt, 6.7, 7.5), sl = ease(lt, 4.3, 5.4); inBox(cx, cz, ry, 0.02 - 1.55 * sink - nod1 * 1.2); carton.rotation.z = 0.02 * Math.sin(lt * 30) * (between(lt, 7.3, 7.6) ? 1 : 0); mango.update(gt, { outfit: 'tee', sit: true, eyes: sl > 0.9 ? (Math.sin((lt - 4.6) * 3.4) > 0.2 || sink > 0 ? 'closed' : 'half') : 'normal', open: sl > 0.9 ? undefined : 1 - 0.45 * sl, brow: sl > 0.5 ? 'flat' : 'angry', mouth: sl > 0.8 ? 'o' : 'flat', look: 0.6, yaw: 0.2, pitch: nod1 * 2.4, ears: sl * 0.4, tailAmp: 0, arm: [{ x: 0, z: 0.05 }, { x: 0, z: 0.05 }] });
      torch.visible = true; const roll = ease(lt, 7.2, 7.9), d = torch.userData.cone; if (roll <= 0) { torch.position.set(cx + 0.72 - 0.0, 1.2 - nod1, cz + 0.75); torch.rotation.set(0.05 + nod1 * 2, 1.15 + 0.05 * Math.sin(gt * 3), 0); } else { torch.position.set(cx + 0.95 + 0.7 * roll, lerp(1.1, 0.16, bounce(roll)), cz + 1.05); torch.rotation.set(0, 1.6, roll * 9); } d.material.opacity = 0.17 + 0.02 * Math.sin(gt * 30);
      camPos = [0.0, 3.6, 11.6]; camTgt = [0.15, 1.95, 0]; zzz(560, 1010, 7.2, 8.0); if (lt > 4.6) { camPos = [-0.1, 3.0, 9.0]; camTgt = [-0.15, 1.5, 1.0]; phoneShelf.visible = false; } bloom.strength = 0.3;
      break;
    }
    case 'replay': {   // 9. 早上醒来, 快进录像, 停在负鼠的脸
      if (part === 'cam') { env('kitchen'); NIGHT(1.5); lampOn(0, 4, 4, 5, '#ffffff'); kLamp.userData.bulb.material.color.set('#888888'); const ap = ease(lt, 4.7, 4.95); carton.visible = true; if (ap > 0) { put(possum, WX + 0.05, lerp(1.5, 2.36, ap), -2.05, 0, 0.98); possum.update(gt, { paws: 0.5, awake: true, eye: 1.05, tilt: 0.12 * Math.sin(lt * 2) }); } push = false; camPos = [WX + 0.1, 3.5, 4.6]; camTgt = [WX + 0.05, 3.35, -1.6]; fov = 30; carton.visible = false; break; }
      env('kitchen'); lampOn(1, 4.4, 3, 2.5); fridgeOpen(0.5); fGlow.emissiveIntensity = 0.5; const up = back(clamp((lt - 0.25) / 0.35)); inBox(-0.75, 1.2, 0.1, lerp(-1.2, 0.3, up)); const ph = lt > 2.0, got = lt > 4.8; emptyCan.visible = true; emptyCan.position.set(0.95, 0.24, 1.75); emptyCan.rotation.set(0, 0.2, 0); phoneM.visible = ph;
      mango.update(gt, { outfit: 'tee', sit: true, eyes: got ? 'normal' : ph ? 'normal' : lt < 0.9 ? 'half' : 'wide', brow: got ? 'angry' : ph ? 'flat' : 'up', mouth: got ? 'grin' : ph ? 'flat' : 'o', look: ph ? 0 : 0.8, lookY: 0.4, ears: ph ? 0 : 0.6, puff: between(lt, 1.0, 1.4) ? 0.6 : 0, shred: true, arm: ph ? HOLD : [{ x: -0.5, z: 0.6 }, { x: -0.5, z: 0.6 }] }); camPos = [0.0, 3.3, 11.6]; camTgt = [0.05, 1.75, 0.6]; seen(1.1, 2.3, emptyCan, [0, 0.6, 0], (x, y, a) => bubble('又没了！', x - 40, y - 120, 52, a, '#ffe14a')); L((r) => drawReplay(r));
      break;
    }
    case 'cctv': {   // 10. 黑白夜视: 负鼠越瞪越大 → 后退消失 → 摇到冰箱: 闭着眼的芒果
      env('kitchen'); cctv = true; NIGHT(1.35); push = false; sparkle.visible = false; lampOn(1.3, 3.2, 2.4, 3.6, '#ffffff'); kLamp.userData.bulb.material.color.set('#888888'); fridgeOpen(1.75); fGlow.emissiveIntensity = 0.6; fridgeStock(true, [1]); const scare = ease(lt, 0.9, 1.9), go = ease(lt, 2.1, 3.2), pan = smooth(clamp((lt - 3.3) / 1.15));
      if (lt < 3.5) { put(possum, WX + 0.05 - 0.6 * go, 2.36 - 1.7 * ease(lt, 2.6, 3.25), -2.05 - 1.6 * go, -0.25 * go, 0.98); possum.update(gt, { paws: 0.5 * (1 - go), eye: 1 + 0.55 * scare, gasp: scare > 0.5, tilt: 0.1 * Math.sin(lt * 2) * (1 - scare), yaw: 0.35 * scare }); }
      const CX = FX - 0.62, bite = lt > 4.4 ? Math.max(0, Math.sin((lt - 4.4) * 3.6)) : 0, reach = ease(lt, 6.4, 7.2), me = ease(lt, 8.35, 8.6); mpos(CX, 0, 1.15, 0.22); chicken.visible = true; chicken.scale.setScalar(1.05); chicken.position.set(0.02, 0.5 + 0.3 * bite, 0.82); chicken.rotation.set(-0.35, 0.2, 0.1 * bite); mango.root.rotation.z = 0.05 * Math.sin(lt * 1.6);
      mango.update(gt, { outfit: 'tee', eyes: 'closed', open: 0, mouth: Math.sin(lt * 15) > 0 ? 'o' : 'w', shred: true, tilt: 0.1, pitch: 0.12 * bite, ears: 0.15, tailHz: 1, arm: [{ x: -1.4 - 0.18 * bite, z: -0.24, bend: -0.25 }, reach > 0 ? { x: lerp(-1.4, -1.25, reach), z: lerp(-0.24, 0.85, reach), y: 0 } : { x: -1.4 - 0.18 * bite, z: -0.24, bend: -0.25 }] }); emptyCan.visible = true; emptyCan.position.set(CX - 0.72, 0.24, 1.75); emptyCan.rotation.set(0, -0.2, 0); milk.visible = true; milk.position.set(CX + 1.42, 1.72, 0.85); milk.rotation.set(0, 0.2, 0.08 * Math.sin(lt * 6) * reach); if (reach < 0.98) { milk.position.set(CX + 1.42, 1.72, 0.85); }
      stool.visible = true; stool.position.set(CX + 1.42, 0.62, 0.85); zzz(790, 830, 5.0, 8.3);
      camPos = [lerp(WX + 0.15, CX + 0.45, pan), lerp(3.45, 3.0, pan), lerp(4.6, 10.6, pan)]; camTgt = [lerp(WX + 0.05, CX + 0.42, pan), lerp(3.35, 1.85, pan), lerp(-1.6, 0.6, pan)]; if (lt > 8.2) { camPos = [CX + 0.1, 2.3, 7.6]; camTgt = [CX, 1.7, 1.1]; } L((r) => { if (between(r, 1.3, 2.4)) pop('！！！', 540, 700, 130, '#ffffff', r - 1.3); for (let i = 0; i < 5; i++) { const T = 4.75 + i * 0.62; if (between(r, T, T + 0.4)) pop('咔嚓', i % 2 ? 850 : 230, 900 + (i % 3) * 60, 56, INK, r - T); } });
      break;
    }
    case 'steve': {   // 11. 给 Steve 发消息
      env('laundry'); lampOn(-0.3, 4.4, 1.4, 3); inBox(-0.78, 0.35, 0.1); phoneM.visible = true; const ty = between(lt, 1.5, 3.4), out_ = lt > 4.3; mango.update(gt, { outfit: 'tee', sit: true, eyes: out_ ? (lt > 5.2 ? 'wide' : 'happy') : 'half', brow: out_ ? 'none' : 'worry', mouth: out_ ? (lt > 5.2 ? 'wobble' : 'smile') : 'flat', sweat: lt > 5.0, lookY: 0.7, pitch: out_ ? 0 : 0.16, ears: out_ ? 0 : 0.7, droop: out_ ? 0 : 0.6, shred: true, arm: [HOLD[0], { x: -1.35 - (ty ? 0.16 * Math.max(0, Math.sin(lt * 15)) : 0), z: -0.12, bend: -0.35 }] });
      camPos = [0.42, 3.4, 13.2]; camTgt = [0.4, 1.95, 0]; L((r) => drawSteve(r));
      break;
    }
    case 'end': {   // 12. 七个"对不起" → 从里面封箱 → 甩干 → 片尾 → 负鼠贴"我的"
      if (lt < 4.0) { env('kitchen'); lampOn(-1, 4, 3, 2.5); spare.visible = false; const sl = ease(lt, 0.1, 3.4); sorry.forEach((c, i) => { c.visible = true; const u = bounce((lt - 0.05 - i * 0.1) / 0.45); c.position.set(-4.0 + i * 0.62, 1.86 + 0.8 * (1 - u), -0.62); c.rotation.set(0, 0.12, 0); }); if (false) { mpos(-0.35, 0, 0.5, -0.6); mango.update(gt, { outfit: 'tee', eyes: 'happy', mouth: 'smile', tailUp: true, look: -0.6, arm: [{ x: -1.5, z: 0.3 }, { x: 0, z: 0.1 }], hop: 0.2 }); } camPos = [lerp(-3.3, -2.14, sl), 2.9, lerp(4.8, 14.0, sl)]; camTgt = [lerp(-3.3, -2.14, sl), 2.05, -0.6]; push = false; }
      else if (lt < 9.9) { env('laundry'); NIGHT(1.25); lampOn(-0.3, 4.4, 1.4, 6); inBox(-0.62, 0.35, 0); const down = ease(lt, 4.45, 4.95), k = lt - 3.35; mango.root.position.y = 0.3 - 2.6 * down; if (down < 0.98) mango.update(gt, { outfit: 'tee', sit: true, eyes: lt < 4.4 ? 'normal' : 'half', mouth: 'smile', ears: 0.3, arm: [{ x: 0, z: 0.05 }, { x: 0, z: 0.05 }], tailAmp: 0 }); setFlaps(ease(k, 2.2, 2.45), ease(k, 1.95, 2.2), ease(k, 1.45, 1.7), ease(k, 1.7, 1.95), gt);
        const tp = ease(lt, 6.0, 6.5); sealTape.visible = tp > 0; sealTape.scale.x = Math.max(0.01, 2.0 * tp); sealTape.position.set(-1.0 + tp, BH + 0.085, 0); const on = clamp((lt - 6.8) / 0.25); spin(on, gt); carton.position.x += 0.04 * on * Math.sin(gt * 59); carton.position.y = 0.04 * on * Math.abs(Math.sin(gt * 43)); shake = on * 0.03; camPos = [0.35, 5.0, 13.0]; camTgt = [0.33, 1.65, 0]; L((r) => { [4.95, 5.2, 5.45, 5.7].forEach((T, i) => { if (between(r, T, T + 0.25)) pop('啪', 230 + i * 150, 760 + (i % 2) * 60, 64, ORANGE, r - T); }); if (between(r, 6.0, 6.7)) pop('嘶啦——', 400, 720, 90, RED, r - 6.0); if (between(r, 6.85, 7.7)) pop('轰————', 700, 660, 100, INK, r - 6.85); }); }
      else { env('kitchen'); NIGHT(1.15); lampOn(-1.4, 3.6, 2.6, 4, '#ffd9a0'); spare.visible = false; kLamp.userData.bulb.material.color.set('#5a4a78'); winLight.color.set('#c4ccff'); winLight.position.set(WX, 4.2, -2.6); winLight.intensity = 7; push = false; const up = back(clamp((lt - 10.35) / 0.4), 1.6), reach = ease(lt, 11.0, 11.35), stuck = lt > 11.4; sorry.forEach((c, i) => { c.visible = true; c.position.set(-3.55 + i * 0.6, 1.86, -0.55); c.rotation.set(0, 0, 0); if (i === 4 && stuck) c.rotation.z = 0.06 * Math.sin(lt * 40) * Math.exp(-(lt - 11.4) * 6); }); const px = -1.12;
        put(possum, px, lerp(0.4, 1.72, up), -1.12, 0, 0.72); possum.update(gt, { paws: 0.5, eye: 1.06, tilt: lt > 11.7 ? 0.2 : 0.05, yaw: lt < 11.0 ? 0.4 * Math.sin(lt * 5) : 0 }); mineNote.visible = lt > 10.9; const nz = stuck ? -0.29 : lerp(0.35, -0.29, reach); mineNote.position.set(px - 0.03, stuck ? 1.9 : lerp(2.6, 1.9, reach), nz); mineNote.rotation.z = stuck ? 0.1 : 0.4 * (1 - reach); camPos = [-1.5, 2.9, lt > 11.4 ? 5.0 : 6.4]; camTgt = [-1.4, 2.35, -0.8]; }
      break;
    }
  }
  if (name !== 'laundry') carton.scale.setScalar(1);
  return { camPos, camTgt, push, fov, shake, cctv };
}
// 七只睡衣猫挤在冰箱门口 (镜头 1 / 封面)
const SEVEN = [['coon', -0.86, 0.42, -0.62, 0.8], ['sph', 0.88, 0.5, -0.68, 0.76], ['phd', -0.42, 1.36, -1.2, 0.8], ['siaA', -0.92, -0.62, -0.18, 0.74], ['siaB', 0.92, -0.62, -0.18, 0.74], ['nurse', 0.46, 1.3, -1.1, 0.8]];
function sevenCats(t, lt, lunge, hiss, tug) {
  SEVEN.forEach(([id, x, y, z, s], i) => { const c = pjs[id], j = hiss ? 0.03 * Math.sin(t * 43 + i * 2) : 0; put(c, x + j, y - 0.75 * (1 - lunge) - 0.1, z - 0.9 * (1 - lunge), -x * 0.16, s / (c.size || 1) * 1.02); c.update(t, { still: true, expr: hiss ? 'hiss' : id === 'nurse' ? 'sleep' : i % 2 ? 'idle' : 'half', yaw: -x * 0.12, pitch: hiss ? -0.1 : 0.06, tilt: 0.07 * Math.sin(i * 2.3 + t * 1.2), arm: x < 0 ? [{ x: -0.3, z: 0.1 }, { x: -1.62, z: -0.3 * tug }] : [{ x: -1.62, z: -0.3 * tug }, { x: -0.3, z: 0.1 }] }); });
  mpos(0.0, 0.05 - 0.75 * (1 - lunge), 0.0 - 0.9 * (1 - lunge)); mango.root.scale.setScalar(0.74); mango.update(t, { outfit: 'pj', eyes: 'normal', open: 1, brow: hiss ? 'angry' : 'worry', mouth: hiss ? 'hiss' : 'w', shred: true, ears: hiss ? 0.8 : 0.2, look: 0, lookY: hiss ? 0 : 0.8, arm: [{ x: -1.55, z: -0.3 }, { x: -1.55, z: -0.3 }] }); povCan.rotation.z = hiss ? 0.05 * Math.sin(t * 37) : 0;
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
  const gtA = STARTS[i] + lt; labels = []; const nightCam = name === 'cctv', black = name === 'end' && between(rt, 8.35, 10.25);
  for (const part of name === 'replay' && lt > 2.3 ? ['cam', 'main'] : ['main']) {
    labels = []; const { camPos, camTgt, push, fov, shake } = setup(name, lt, dur, gtA, rt, part);
    let k = push ? 1 - 0.07 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) : 1;
    if (frozen && part === 'main') k *= 1 - 0.08 * back(fz / 0.3);
    const sh = frozen ? 0 : shake;
    const T = new THREE.Vector3(...camTgt), pos = new THREE.Vector3(...camPos).sub(T).multiplyScalar(k).add(T);
    const hand = frozen ? 0 : push ? 1 : 0.2;
    pos.x += hand * 0.14 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += hand * 0.07 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(T);
    // 定格 (推镜头结束后) 和片尾全黑时 3D 画面不变, 沿用上一帧
    const still = (frozen && fz > 0.36) || black, key = `${name}${part}${still}`;
    if (!still || key !== last3D) render3D(camTgt, gtA); last3D = key;
    if (part === 'cam') { camX.filter = NV; camX.drawImage(renderer.domElement, 0, 320 * SS, W * SS, 1280 * SS, 0, 0, 540, 640); camX.filter = 'none'; cctvFx(camX, 540, 640, frozen ? gtA : gt, '', false); continue; }
    ctx.filter = nightCam ? NV : frozen && name !== 'hook' ? 'saturate(0.55) contrast(1.06)' : 'none';
    ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.filter = 'none';
  }
  if (nightCam) cctvFx(ctx, W, H, gt, `03:12:${String(7 + Math.floor(rt)).padStart(2, '0')}`, true);
  if (frozen && !nightCam) { const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(40,20,50,0)'); g.addColorStop(1, 'rgba(40,20,50,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  labels.forEach(f => f(rt));
  drawScreenText(sc, rt);
  if (frozen && sc.freeze[2]) stamp(sc.freeze[2], 540, sc.freeze[4], fz - 0.15, sc.freeze[3], 68, -0.07);
  if (name === 'end') {
    const d = clamp((rt - 7.7) / 0.6) * (1 - ease(rt, 10.0, 10.3)); if (d > 0) { ctx.fillStyle = `rgba(20,14,36,${0.97 * d})`; ctx.fillRect(0, 0, W, H); }
    if (between(rt, 8.2, 10.2)) {
      const a = back((rt - 8.2) / 0.45) * (1 - ease(rt, 9.95, 10.15)); ctx.save(); ctx.translate(540, 860); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-480, -210, 960, 420, 36); ctx.fill();
      txt('墨尔本打工猫  第4集', 0, -118, 66, INK); txt('下集：圣诞节上班', 0, -6, 66, RED); txt('三十几度穿圣诞老人的衣服', 0, 100, 56, '#8a5a7a'); ctx.restore();
    }
    if (rt > 11.45) pop('啪', 760, 760, 84, ORANGE, rt - 11.45 < 0.5 ? rt - 11.45 : -1);
  }
  drawCaption(sc, rt);
  if (rt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - rt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.4) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.4) / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
// 封面: 从冰箱里往外拍, 前景贴满"我的"的罐头, 七只睡衣猫瞪着它; 芒果嘴边挂着一丝鸡肉
window.renderCover = () => {
  labels = []; const t = 2.8; setup('hook', t, 6, t, t); SEVEN.forEach(([id, x], i) => pjs[id].update(t, { still: true, expr: ['idle', 'mid', 'mid', 'big', 'big', 'half'][i], yaw: -x * 0.12, pitch: 0.1, arm: x < 0 ? [{ x: -0.3 }, { x: -1.62, z: -0.1 }] : [{ x: -1.62, z: -0.1 }, { x: -0.3 }] })); mango.update(t, { outfit: 'pj', open: 1, brow: 'worry', mouth: 'w', shred: true, lookY: 0.8, arm: [{ x: -1.55, z: -0.3 }, { x: -1.55, z: -0.3 }] });
  camera.fov = 42; camera.updateProjectionMatrix(); camera.position.set(0, 2.0, 6.9); camera.lookAt(0, 1.85, 0); render3D([0, 1, 0], t); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  txt('七只猫', 540, 360, 190, '#ffe14a', '#5a2a48', 36); txt('一个冰箱', 540, 560, 150, '#ffffff', '#5a2a48', 30); pill('墨尔本打工猫  第4集', 540, 1800, 50, RED);
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
