// 《墨尔本打工猫 第五集：圣诞老人，我要妈妈》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './util.js';
import { fur, blob } from './furlib.js';
import { makeMangoS, makeMangoC, makeKid, makeKidS, makeMum, makeWombat, makeBunnyP, makeGoldenP, makeBald, DOGS, makeBeard, santaHat, santaCoat } from './cast.js';
import { makeUmbrella, makeHail, makeThermo, makeTree } from './chars5.js';

const W = 1080, H = 1920;
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线 (与 timeline.json / make_audio.py / SCRIPT.md 一致)
// dur 时长, name, scr 屏幕字 (字符串, 或 [[出现时间, 文字]]), cap 字幕 [[出现时间, 中文, 英文]],
// stamp [时间, 盖章字, 颜色, y]
const RED = '#e8455f', INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';
const SCENES = [
  { dur: 6.6, name: 'hook', scrY: 205, scr: [[0.5, '圣诞节　墨尔本　38°C']], cap: [[0.1, '', "Santa! I don't want a present."], [1.9, '', 'Oh, thank goodness.'], [2.9, '', 'I want my mum.'], [4.7, '', '...Are you sure you don\'t want a present?']] },
  { dur: 6.4, name: 'fake', scrY: 205, scr: '', cap: [[0.1, '问题是，我是假的。', "The problem is: I'm a fake."], [1.5, '胡子是假的，衣服是老板的，\n只有尾巴是真的。', "Fake beard. Boss's coat. Only the tail is real."], [4.1, '可它看着我，我就说了一个字。', 'But it looked at me, so I said one word.']] },
  { dur: 8.2, name: 'guess', scrY: 205, scr: '', cap: [[0.1, '', 'Mum has a big nose. She is fluffy. Her hugs are warm.'], [2.0, '第一位，自己跑来的。', 'Number one volunteered.'], [4.0, '第二位，毛不太够。', 'Number two: not enough fluff.'], [6.0, '第三位，是我老板。', 'Number three was my boss.']] },
  { dur: 6.6, name: 'street', scrY: 205, scr: [[0.3, '下午2:00　38°C']], cap: [[0.1, '我举着牌子，问遍了整条街。', 'I asked the whole street.'], [2.3, '金毛说，它可以学。', 'The golden said: I can learn!'], [4.2, '小考拉一直抓着我的尾巴。', 'The little one held on to my tail all the way.']] },
  { dur: 7.4, name: 'bench', scrY: 205, scr: '', cap: [[0.1, '走着走着，它不说话了。', 'Then it went quiet.'], [1.6, '', "Doesn't Mum want me anymore?"], [4.0, '', "She does. She's looking for you too."], [5.8, '圣诞老人说的，都算数。', "Santa's word counts."]] },
  { dur: 7.4, name: 'front', scrY: 205, scr: '', cap: [[0.1, '三点，变天了。', '3 p.m. The weather turned.'], [2.6, '十五分钟，\n三十八度掉到二十一度。', 'In fifteen minutes, 38 dropped to 21.'], [5.0, '我一回头——', 'I turned around...']] },
  { dur: 4.8, name: 'lost', scrY: 205, scr: '', cap: [[0.1, '小考拉不见了。', 'The little koala was gone.'], [2.3, '整条街都在跑，没人看见它。', 'Everyone was running. No one had seen it.']] },
  { dur: 8.8, name: 'search', scrY: 205, scr: '', cap: [[0.1, '胡子掉了，我没捡。', 'My beard fell off. I left it.'], [2.8, '它在桌子底下，抱着我的帽子。', 'Under a table, hugging my hat.'], [4.7, '', 'I got it back for you.'], [6.4, '', "Santa will be cold without his hat."]] },
  { dur: 7.8, name: 'wrap', scrY: 205, scr: '', stamp: [4.3, '嘴硬', RED, 1530], cap: [[0.1, '我把圣诞老人，脱给了它。', 'I took off Santa and gave him to it.'], [2.4, '', "What about you?"], [3.6, '', "I'm not c-c-cold."], [5.4, '问题不大，我自带一身毛。', 'No big deal. I come with fur.']] },
  { dur: 7.6, name: 'signal', scrY: 205, scr: '', cap: [[0.1, '然后我们把红衣服，\n举到全街最高。', 'Then we lifted that red coat as high as we could.'], [3.2, '所有躲雨的，都出来帮忙喊。', 'Everyone came out to call for her.']] },
  { dur: 8.4, name: 'mum', scrY: 205, scr: '', cap: [[0.1, '巷子那头，有人冲了过来。', 'Someone came running down the lane.'], [3.2, '大大的鼻子，毛毛的，', 'A big nose. Very fluffy.'], [5.4, '抱起来，很暖。', 'And her hugs are warm.']] },
  { dur: 9.6, name: 'reveal', scrY: 205, scr: '', cap: [[0.2, '', 'I always knew you were a cat.'], [2.4, '', "Santa doesn't have a tail."], [4.5, '', 'Then why did you follow me?'], [6.4, '', 'Because you said yes.']] },
  { dur: 12, name: 'end', scr: '', cap: [[0.1, '那天我没收到一分小费，', 'I made no tips that day.'], [2.4, '只收到一张画。', 'Just one drawing.'], [5.3, '', ''], [9.0, '', 'Where is my coat?'], [10.3, '', 'Santa took it.']] },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }

// ------------------------------------------------------------------ renderer
// 阴影采样 17 次 -> 5 次 (软件渲染提速)
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], i = c.indexOf('shadow = ('), j = c.indexOf(') * ( 1.0 / 17.0 );'); if (i < 0 || j < 0) throw new Error('shadow chunk'); const q = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + texelSize * vec2( ${x}, ${y} ), shadowCoord.z )`; THREE.ShaderChunk[k] = c.slice(0, i) + 'shadow = (' + [q('0.0', '0.0'), q('-0.9', '-0.4'), q('0.4', '-0.9'), q('0.9', '0.4'), q('-0.4', '0.9')].join(' + ') + ') * 0.2;' + c.slice(j + ') * ( 1.0 / 17.0 );'.length); }
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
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
const cR = Array.from({ length: 60 }, (_, i) => { const r = rng(i * 97 + 13); r(); return [r(), r(), r(), r()]; });

// ------------------------------------------------------------------ 角色 / 道具 (全体毛绒)
const mS = makeMangoS(), mC = makeMangoC(), kid = makeKid(), kidS = makeKidS(), mum = makeMum(), steve = makeWombat(), bunny = makeBunnyP(), golden = makeGoldenP(), bald = makeBald(); const dogs = {}; for (const k of Object.keys(DOGS)) dogs[k] = DOGS[k]();
const CAST = [mS, mC, kid, kidS, mum, steve, bunny, golden, bald, ...Object.values(dogs)]; CAST.forEach(c => { c.root.visible = false; scene.add(c.root); });
const umb = makeUmbrella(); umb.set(1); bunny.hop.add(umb.root); umb.root.position.set(0.72, 0.75, 0.25);
const flyHat = santaHat(0.66, 1); scene.add(flyHat); const kidHat = santaHat(0.62, 1); scene.add(kidHat); const beardFly = makeBeard(); scene.add(beardFly);
const coatFly = fur(blob((u, o) => { const k = (u.y + 1) / 2, y = lerp(0.2, 1.0, k), r = lerp(0.6, 0.45, k), e = Math.sign(u.x) * Math.pow(Math.abs(u.x), 0.7); o.set(e * r * (1 + 0.35 * Math.exp(-((k - 0.72) ** 2) * 30)), y, u.z * r * 0.8); }, 24), p => [santaCoat(p), 1], { len: 0.03, n: 6, freq: 100, bend: [0, 0, 0] }); scene.add(coatFly);
const hail = makeHail(); scene.add(hail.root);
const signB = new THREE.Group(); scene.add(signB); { at(box(0.09, 1.9, 0.09, '#b9783f', 0.02), 0, 0.95, 0, signB); at(box(1.62, 1.06, 0.08, '#fff7e8', 0.04), 0, 2.2, 0.02, signB); at(label(480, 300, 1.52, 0.95, (g, w, h) => { g.fillStyle = '#fff7e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0344a'; g.lineWidth = 14; g.strokeRect(9, 9, w - 18, h - 18); zh(g, '找妈妈', w / 2, 120, 104, '#e0344a'); zh(g, 'LOOKING FOR MUM', w / 2, 182, 42, INK); zh(g, '大鼻子 · 毛茸茸 · 很暖', w / 2, 246, 42, '#2f8f62'); }), 0, 2.2, 0.065, signB); }
const seat = new THREE.Group(); scene.add(seat); { at(box(1.3, 0.95, 1.1, '#5ab0ee', 0.05), 0, 0.47, 0, seat); at(box(0.2, 0.97, 1.12, '#ffd23a', 0.02), 0, 0.47, 0, seat); at(box(1.34, 0.2, 1.14, '#ffd23a', 0.03), 0, 0.88, 0, seat); }
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const steams = []; for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); steams.push(s); } let sN = 0;
const leaves = Array.from({ length: 26 }, (_, i) => { const m = box(0.16, 0.02, 0.1, ['#e2983a', '#7bbf5a', '#d9653a', '#ffffff'][i % 4], 0.008); scene.add(m); return m; });
const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);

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
  const [l1, l2] = s.split('\n'), s2 = size;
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

// ------------------------------------------------------------------ 每一场戏
const ENVS = { lane, cafe }, env = kind => { for (const [k, g] of Object.entries(ENVS)) g.visible = k === kind; };
let labels = []; const L = (fn) => labels.push(fn), between = (t, a, b) => t >= a && t < b, ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
const world = (obj, x, y, z) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };
const seen = (t0, t1, obj, off, fn) => L((rt) => { if (between(rt, t0, t1)) { const [x, y] = proj(obj, off); fn(x, y, rt - t0); } });
const say = (t0, t1, c, s, { bg, dx = 0, dy = 0, size = 60, h = 1.15 } = {}) => seen(t0, t1, c.head, [0, h, 0.2], (x, y, a) => bubble(s, x + dx, y + dy, size, a, bg));   // 台词气泡, 跟着头走
const PROPS = [...CAST.map(c => c.root), flyHat, kidHat, beardFly, coatFly, hail.root, signB, seat, corner, ...steams, ...leaves];
const put = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s); };
const lampOn = (x, y, z, i, c = '#ffc98a') => { warm.color.set(c); warm.position.set(x, y, z); warm.intensity = i; }, sunAt = (x, y, z, dx = -3.2, dy = 9, dz = 6) => { sun.target.position.set(x, y, z); sun.position.set(x + dx, y + dy, z + dz); };
let heatA = 0;
const COLD = (k = 1, h = 1) => { const c = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k); hemi.color.copy(c('#fff0d8', '#e6ebfa')); hemi.groundColor.copy(c('#d9a08a', '#9a92b8')); hemi.intensity = lerp(1.45, 1.85, k); sun.color.copy(c('#ffe6b8', '#d6deff')); sun.intensity = lerp(2.6, 1.5, k); warm.intensity = 0; setSky(c('#3f9df0', '#8d99b4'), c('#bfe4ff', '#c3cbdc')); cloudM.color.copy(c('#8f94ac', '#aeb4c4')); heatA = 0.0011 * (1 - k) * h; }, HOT = h => COLD(0, h);
const INDOOR = () => { hemi.color.set('#ffe9d6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.35; sun.color.set('#fff0e0'); sun.intensity = 1.9; setSky('#6fb4f2', '#cfe8fb'); heatA = 0; };
function burst(lt, T0, src, n, { v = [0, 1.2, 0], spread = 0.5, size = 0.6, life = 1.1, emit = 0.5, op = 0.85, seed = 0, grow = 1 } = {}) { for (let i = 0; i < n; i++) { const r = cR[(i + seed) % 60], a = lt - T0 - r[3] * emit; if (a < 0 || a > life || sN >= steams.length) continue; const s = steams[sN++], u = a / life; s.visible = true; s.position.set(src[0] + v[0] * a + (r[0] - 0.5) * spread * (0.4 + u * 1.6), src[1] + v[1] * a * (0.7 + 0.6 * r[1]), src[2] + v[2] * a + (r[2] - 0.5) * spread * 0.6); s.scale.setScalar(size * (0.45 + grow * u) * (0.7 + 0.6 * r[1])); s.material.opacity = op * Math.min(1, u * 8) * (1 - u); } }
const wind = (t, k, cz = 0) => leaves.forEach((m, i) => { const r = cR[i], u = ((t * (0.55 + 0.4 * r[0]) + r[1] * 5) % 1); if (r[2] > k) return; m.visible = true; m.position.set(5 - 10 * u, 0.3 + r[2] * 4.5 + 0.6 * Math.sin(u * 9 + i), cz - 1 + r[3] * 3); m.rotation.set(t * 7 + i, t * 5 * r[0], t * 9); });
const windLines = (k) => L((r) => { ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = cR[i], u = (r * (1.3 + q[0]) + q[1]) % 1, x = 1300 - 1700 * u, y = 380 + q[2] * 1050; ctx.lineWidth = 4 + 4 * q[3]; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 90, y - 22, x + 170, y + 22, x + 260, y); ctx.stroke(); } ctx.restore(); });
const hearts = (t0, t1, n = 7) => L(r => { if (!between(r, t0, t1)) return; for (let i = 0; i < n; i++) { const q = cR[i + 9], u = ((r - t0) * (0.28 + 0.12 * q[0]) + q[1]) % 1, x = 120 + 840 * q[2] + 40 * Math.sin(r * 2 + i), y = 1150 - 850 * u, s = (24 + 26 * q[3]) * Math.min(1, u * 6, (1 - u) * 4); ctx.fillStyle = ['#ff5c86', '#ffb0c8', '#e8455f'][i % 3]; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.4); ctx.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); ctx.fill(); } });
// 走路 = 毛绒玩具一蹦一蹦. sp 每秒几下
const hopping = (t, sp = 3, h = 0.22) => { const f = (t * sp) % 1; return { hop: h * Math.sin(Math.PI * f), squash: 0.09 * Math.exp(-f * 9) }; };
const UP = (a = 0) => [[-2.45, 0, -0.55 - a], [-2.45, 0, 0.55 + a]], HUG = [[-1.35, 0, 0.35], [-1.35, 0, -0.35]], OPEN = [[-1.4, 0, -0.85], [-1.4, 0, 0.85]], talkM = (t, a, b, k = 0.35) => between(t, a, b) ? k * Math.abs(Math.sin(t * 13)) : 0;
const hatOnKid = (k, t, s = 0.62) => { kidHat.visible = true; const p = world(k.head, 0.02, 0.6, 0); kidHat.position.copy(p); k.head.getWorldQuaternion(kidHat.quaternion); kidHat.scale.setScalar(s * k.root.scale.x * 1.1); };
const cut = (t, list) => { let c = list[0]; for (const q of list) if (t >= q[0]) c = q; return c; };   // 场内硬切: [时间, 机位, 看点, 推近速度]

function setup(name, lt, dur, gt, rt) {
  PROPS.forEach(o => o.visible = false); sN = 0; sparkle.visible = true; laneTable.visible = false; laneTable.scale.set(1, 1, 1); laneTable.position.set(1.55, 0, -2.4); xbox.visible = false; cPhone.visible = false; em.visible = false; umb.root.visible = true; mS.beard.visible = true; mS.beard.position.set(0, 0, 0); mS.beard.rotation.set(0, 0, 0); golden.bow.visible = false; thermo.root.rotation.z = 0; winLight.intensity = 0;
  INDOOR(); lampOn(0, 0, 0, 0); sunAt(0, 0, 0); clouds(0.1, gt); thermo.set(38); flags.forEach((f, i) => f.rotation.z = 0.12 * Math.sin(gt * 1.6 + i)); pendants.forEach((p, i) => p.rotation.z = 0.03 * Math.sin(gt * 1.2 + i));
  let camPos = [0, 2.4, 10], camTgt = [0, 1.4, 0], push = true, fov = 30, shake = 0;
  switch (name) {
    case 'hook': {   // 不要礼物 → 太好了 → 要妈妈 → 要不你还是要礼物吧
      env('lane'); HOT(0.4); corner.visible = seat.visible = true; const X = -3.45, KX = X + 1.25; seat.position.set(KX, 0, 0.75); push = false;
      put(mS, X, 0.86, 0.15, 0.32); const pull = 0.05 * Math.sin(lt * 7) * (lt < 1.8 ? 1 : 0.3); mS.beard.rotation.z = pull; mS.act(gt, lt < 1.9 ? { eyes: 'open', wide: 1, browUp: 1, yaw: 0.3, pitch: 0.1, arms: [0, 0] } : lt < 3.4 ? { eyes: 'happy', yaw: 0.25, mouth: talkM(lt, 1.9, 2.7), tilt: 0.1, ...hopping(lt, 2.4, 0.07), arms: OPEN } : { eyes: 'open', wide: 1, sad: ease(lt, 3.6, 3.9), browUp: 1, yaw: 0.35, pitch: 0.1, mouth: lt < 4.6 ? 0.25 : talkM(lt, 4.8, 6.2), earBack: 1 });
      const c = lt > 2.9; put(kid, KX, 0.95, 0.85, -0.42, 0.78); kid.act(gt, { yaw: -0.18, pitch: -0.12, sad: c ? 1 : 0.35, cry: c ? 1 : 0, mouth: c ? talkM(lt, 2.95, 3.9, 0.45) : talkM(lt, 0.1, 1.5, 0.4), arms: c ? [[-0.9, 0, 0.3], [-0.9, 0, -0.3]] : [[-1.7 - 0.2 * Math.sin(lt * 7), 0, 0.5], [-1.2, 0, 0]], tilt: 0.05 * Math.sin(lt * 3) });
      const q = cut(lt, [[0, [KX + 0.5, 2.2, 6.6], [KX - 0.3, 1.95, 0.6], 0.25], [1.9, [X + 0.5, 2.9, 7.4], [X + 0.1, 2.45, 0], 0.2], [2.9, [KX + 0.4, 2.1, 5.8], [KX - 0.02, 1.98, 0.7], 0.45], [4.6, [X + 0.7, 2.7, 9.8], [X + 0.62, 2.2, 0], 0.15]]); camPos = [...q[1]]; camPos[2] -= q[3] * (lt - q[0]); camTgt = q[2]; fov = 30;
      say(0.1, 1.85, kid, '圣诞老人！\n我不要礼物。', { dx: 40 }); say(1.95, 2.9, mS, '太好了。', { h: 1.35, dx: 120 }); say(2.95, 4.6, kid, '我要妈妈。', { bg: '#ffe14a', size: 72 }); say(4.75, 6.6, mS, '……要不，你还是要礼物吧？', { h: 1.4, dx: 160, size: 56 });
      break;
    }
    case 'fake': {   // 胡子一拉是假的 → 转一圈露尾巴 → "好。"
      env('lane'); HOT(0.6); clouds(0.12, gt); const sp = ease(lt, 2.6, 3.8), pullB = Math.sin(Math.PI * clamp((lt - 0.7) / 1.1)); put(mS, -0.62, 0, 0.3, 0.1 + Math.PI * 2 * sp); mS.beard.position.set(0, -0.35 * pullB, 0.35 * pullB); mS.act(gt, { eyes: lt > 4.2 ? 'open' : lt < 0.7 ? 'open' : 'open', sad: lt < 1.6 ? 0.8 : 0, browUp: lt > 4.2 ? 1 : 0, mouth: talkM(lt, 4.9, 5.3, 0.4), yaw: lt > 3.9 ? 0.5 : 0, pitch: lt > 3.9 ? 0.2 : 0, arms: pullB > 0.05 ? [[-1.6, 0, 0.5], [-1.6, 0, -0.5]] : sp > 0 && sp < 1 ? OPEN : lt > 4.8 ? [0, [-2.1, 0, 0.3]] : [0, 0], ...hopping(lt, sp > 0 && sp < 1 ? 3.5 : 0.001, 0.12) });
      put(kid, 1.12, 0, 0.85, -0.55, 0.74); kid.act(gt, { yaw: -0.2, pitch: lt > 3.9 ? -0.35 : 0.1 * Math.sin(lt * 3), tilt: lt < 3.9 ? 0.2 * Math.sin(lt * 2.4) : 0, wide: 1, sad: lt > 3.9 ? 0.6 : 0, browUp: 1, arms: lt > 3.9 ? HUG : [0, 0], eyes: lt > 5.3 ? 'happy' : 'open', ...(lt > 5.3 ? hopping(lt, 3, 0.2) : {}) }); camPos = [0.4, 2.0, 11.2]; camTgt = [0.28, 1.4, 0]; if (lt > 4.0) { camPos = [0.3, 1.5, 10 - 0.4 * (lt - 4)]; camTgt = [0.3, 1.5, 0]; }
      L(r => { if (between(r, 0.8, 1.6)) pop('弹！', 800, 640, 100, RED, r - 0.8); if (between(r, 3.0, 4.0)) pop('← 真的', 830, 820, 74, PINK, r - 3.0); }); say(4.9, 6.4, mS, '好。', { bg: '#ffe14a', size: 92, h: 1.35 });
      break;
    }
    case 'guess': {   // 三次认错妈妈
      env('lane'); HOT(0.6); clouds(0.16, gt); push = false; const seg = lt < 2 ? 0 : lt < 4 ? 1 : lt < 6 ? 2 : 3, a = lt - seg * 2, inn = back(clamp(a / 0.35), 1.6);
      if (seg === 0) { put(kid, 0.25, 0, 1.2, -0.1, 0.8); kid.act(gt, { mouth: talkM(lt, 0.1, 1.9, 0.4), eyes: lt > 1.1 ? 'happy' : 'open', browUp: 1, arms: lt < 0.8 ? [[-2.0, 0, 0.6], [-2.0, 0, -0.6]] : lt < 1.3 ? OPEN : HUG, tilt: 0.12 * Math.sin(lt * 4), ...hopping(lt, 2.5, 0.06) }); camPos = [0.4, 1.5, 7.6 - 0.35 * a]; camTgt = [0.25, 1.35, 0.8]; say(0.1, 2, kid, '妈妈鼻子大大的，毛毛的，\n抱起来很暖。', { size: 54, dy: -20 }); }
      else { put(mS, -1.15, 0, -0.35, 0.45); mS.act(gt, { yaw: 0.15, eyes: 'open', sad: a > 1 ? 0.7 : 0, browUp: 1, earBack: seg === 3 ? 1 : 0, mouth: 0, wide: seg === 3 ? 1 : 0 }); put(kid, -0.02, 0, 1.35, 0.7, 0.6); const o = seg === 1 ? { wide: 1, tilt: 0.15, mouth: talkM(a, 0.95, 1.9), pitch: -0.2 } : seg === 2 ? { wide: 1, browUp: 1, mouth: talkM(a, 0.95, 1.9, 0.6), pitch: -0.1, ...hopping(lt, a > 0.95 ? 5 : 0.001, 0.1) } : { eyes: 'happy', mouth: talkM(a, 0.15, 0.8, 0.5), arms: UP(), pitch: -0.25, ...hopping(lt, 3.5, 0.14) }; kid.act(gt, o);
        const X = lerp(4.0, 1.5, inn); if (seg === 1) { put(golden, X, 0, 0.35, -0.5, 1.0); golden.act(gt, { eyes: 'happy', mouth: 0.75, wag: 2, arms: UP(0.1 * Math.sin(lt * 9)), ...hopping(lt, 4, 0.25) }); say(2.25, 3.0, golden, '选我！选我！', { dx: 30 }); say(2.95, 4.0, kid, '鼻子对，嘴不对。', { size: 54, h: 1.1, dx: -40 }); }
        if (seg === 2) { put(bald, X, 0, 0.35, -0.5, 0.95); bald.act(gt, { shiver: 1, eyes: 'open', wide: 1, earBack: 0.5, sad: 0.5, arms: HUG }); say(4.35, 4.95, bald, '嗨……', { size: 50 }); say(4.95, 6.0, kid, '妈妈的毛呢？！', { h: 1.1, bg: '#ffe14a', dx: 20 }); }
        if (seg === 3) { put(steve, X + 0.05, 0, 0.2, -0.5, 1.12); steve.act(gt, { eyes: 'open', browUp: a > 0.9 ? 1 : 0, angry: a > 0.9 ? 0.7 : 0, mouth: talkM(a, 1.0, 1.9), tilt: -0.05, arms: a > 0.9 ? [[-0.9, 0, 0.4], [-0.9, 0, -0.4]] : [0, 0] }); say(6.15, 7.0, kid, '妈妈！！', { h: 1.1, bg: '#ffe14a', size: 72, dx: -20 }); say(7.0, 8.2, steve, '我是他老板。', { dx: -10 }); }
        camPos = [0.35, 2.05, 11.4 - 0.35 * a - (seg === 3 && a > 1 ? 0.5 : 0)]; camTgt = [0.18, 1.45, 0]; L(r => { const q = [0, '不是', '不是', '更不是'][seg], T = seg * 2 + (seg === 3 ? 1.35 : 1.15); if (r >= T) stamp(q, 540, 1530, r - T, RED, 72, -0.08); }); }
      break;
    }
    case 'street': {   // 边蹦边问, 小考拉抓着尾巴; 金毛戴蝴蝶结来应聘
      env('lane'); HOT(1.2); clouds(lerp(0.2, 0.4, lt / dur), gt); push = false; const z = lerp(-2.9, 2.6, clamp(lt / dur)), h = hopping(lt, 2.8, 0.22), b = lt >= 4.2; put(mS, 1.35, 0, z, 0); mS.act(gt, { ...h, eyes: 'open', mouth: talkM(lt, 0.2, 2, 0.4), sad: 0.35, arms: UP(-0.2) }); signB.visible = true; signB.position.set(1.35, h.hop + 1.42, z - 0.12); signB.rotation.z = 0.07 * Math.sin(lt * 8);
      const kh = hopping(lt + 0.17, 2.8, 0.2); put(kid, 2.3, 0, z - 0.7, -0.15, 0.66); kid.act(gt, { ...kh, arms: [[-1.5, 0, -0.5], [-0.4, 0, 0]], wide: 1, tilt: 0.1 * Math.sin(lt * 5) }); [[dogs.cn, 0.75, 3.2, 0.7], [dogs.fr, 1.75, 1.2, 0.7], [dogs.jp, 0.8, -3, 0.7]].forEach(([c, x, dz, s], i) => { const zz = -1 - lt * 1.4 * (i ? 1 : 1.3) + dz * 1.6 - 2; if (b) return; put(c, x, 0, Math.min(zz, z - 1.2), Math.PI, s); c.act(gt + i, { ...hopping(lt + i * 0.3, 2.4, 0.15) }); });
      if (between(lt, 2.2, 4.2)) { const u = lt - 2.2, inn = back(clamp(u / 0.35), 1.5); put(golden, lerp(-2.6, -0.2, inn), 0, Math.max(z + 0.6, -0.5), 0.6, 0.95); golden.bow.visible = true; golden.act(gt, { eyes: 'happy', mouth: 0.6, wag: 2, arms: [[-1.6, 0, 0.5], [-1.6, 0, -0.5]], tilt: 0.2 * Math.sin(lt * 5), ...hopping(lt, 3.5, 0.15) }); say(2.45, 4.2, golden, '我可以学！', { bg: '#ffe14a' }); }
      if (!b) { const g2 = ease(lt, 2.0, 2.6); camPos = [lerp(1.6, 0.85, g2), 1.8, z + 10.2]; camTgt = [lerp(1.45, 0.78, g2), 2.0, z]; } else { const u = lt - 4.2; put(mS, 0.75, 0, z, Math.PI + 0.35); mS.act(gt, { ...h, arms: [[-2.0, 0, -0.1], 0], yaw: 0 }); signB.visible = false; put(kid, -0.42, 0, z + 0.95, Math.PI - 0.1, 0.7); kid.act(gt, { ...kh, eyes: 'happy', yaw: 1.0, arms: [[-1.5, 0, 0.4], [-1.5, 0, -0.4]] }); camPos = [0.8, 2.0, z + 9.8 - 0.3 * u]; camTgt = [0.25, 1.35, z]; L(r => { if (r > 4.6) pop('抓紧', 300, 700, 90, PINK, r - 4.6); }); }
      break;
    }
    case 'bench': {   // 小声问: 妈妈是不是不要我了. 帽子给它戴上
      env('lane'); HOT(0.3); clouds(0.45, gt); hemi.color.set('#ffe2c4'); sun.color.set('#ffd092'); const give = ease(lt, 4.6, 5.3), lean = ease(lt, 5.6, 6.2); put(mS, -0.62, 0, 0.3, 0.28); mS.act(gt, { hat: lt < 4.6, yaw: 0.35, pitch: 0.14, tilt: 0.06, sad: 0.6, eyes: lt > 6 ? 'happy' : 'open', mouth: talkM(lt, 4.0, 5.2, 0.3), arms: between(lt, 4.3, 5.5) ? [0, [-1.9, 0, 0.7 * Math.sin(Math.PI * ease(lt, 4.3, 5.5)) + 0.2]] : lt > 5.5 ? [0, [-1.2, 0, 0.75]] : [0, 0] }); put(kid, 0.92 - 0.12 * lean, 0, 0.62, -0.18, 0.78); const up = ease(lt, 4.2, 4.8); kid.act(gt, { pitch: lerp(0.38, -0.12, up), yaw: -0.3 * up, sad: lt < 6 ? 1 : 0.2, cry: lt > 1.2 && lt < 6 ? 1 : 0, mouth: talkM(lt, 1.7, 3.3, 0.22), eyes: lt > 6 ? 'happy' : 'open', arms: [[-0.9, 0, 0.35], [-0.9, 0, -0.35]], tilt: 0.12 * lean });
      if (between(lt, 4.6, 5.3)) { flyHat.visible = true; const p = world(mS.head, 0, 0.62, 0), q = world(kid.head, 0.02, 0.62, 0); flyHat.position.lerpVectors(p, q, give); flyHat.position.y += 0.4 * Math.sin(Math.PI * give); flyHat.rotation.set(0, 0, 0.3 * Math.sin(Math.PI * give)); flyHat.scale.setScalar(lerp(0.74, 0.55, give)); } if (lt >= 5.3) hatOnKid(kid, gt); push = false; const c = ease(lt, 1.2, 2.2) * (1 - ease(lt, 3.6, 4.2)); camPos = [lerp(0.3, 0.8, c), lerp(1.7, 1.35, c), lerp(9.4, 6.4, c) - 0.1 * lt]; camTgt = [lerp(0.2, 0.75, c), lerp(1.4, 1.2, c), 0.3];
      say(1.6, 3.8, kid, '妈妈是不是\n不要我了？', { size: 62 }); say(4.0, 5.7, mS, '不会。她也在找你。', { bg: '#ffe14a', h: 1.3, dx: 90, size: 56 }); hearts(6.0, 7.4, 4);
      break;
    }
    case 'front': {   // 起风 → 帽子飞, 小考拉追出去 → 温度狂掉 → 冰雹 → 回头, 没了
      env('lane'); const k = ease(lt, 0.4, 2.4), T = lerp(38, 21, ease(lt, 2.6, 4.4)); COLD(k); clouds(lerp(0.55, 1, k), gt); thermo.set(T); wind(gt, k); flags.forEach((f, i) => f.rotation.z += k * (0.9 + 0.4 * Math.sin(gt * 17 + i))); if (lt > 0.4) windLines(0.7 * k); shake = 0.02 * k; push = false;
      if (lt < 2.6) { put(mS, -0.62, 0, 0.3, -0.2); mS.act(gt, { hat: false, yaw: -0.4, pitch: -0.45 * k, wide: 1, browUp: 1, earBack: k, eyes: 'open', mouth: 0.2 * k, shiver: 0.4 * k }); mS.beard.rotation.z = -0.35 * k; const run = clamp((lt - 1.35) / 1.2), fl = clamp((lt - 0.8) / 1.7); put(kid, 1.0 + 0.6 * run, 0, 0.6 - 9 * run * run, run > 0 ? Math.PI : -0.1, 0.78); kid.act(gt, run > 0 ? { ...hopping(lt, 5, 0.25), arms: UP() } : { wide: 1, browUp: 1, mouth: talkM(lt, 0.95, 1.35, 0.6), arms: lt > 0.8 ? UP() : [0, 0], pitch: lt > 0.8 ? -0.35 : 0 }); if (lt < 0.8) hatOnKid(kid, gt); else { flyHat.visible = true; flyHat.scale.setScalar(0.52); flyHat.position.set(0.95 + 0.8 * fl + 0.3 * Math.sin(lt * 6), 2.15 + 1.3 * Math.sin(Math.PI * fl * 0.8), 0.6 - 11 * fl * fl); flyHat.rotation.set(lt * 4, lt * 3, lt * 6); } camPos = [0.4, 1.9, 10.4]; camTgt = [0.3, 1.6, 0]; say(0.9, 1.7, kid, '帽子！', { size: 68 }); }
      else if (lt < 4.8) { camPos = [-0.6, 4.2, 5.2 - 0.1 * lt]; camTgt = [-0.7, 4.05, -1.3]; shake = 0.03; thermo.root.rotation.z = 0.08 * Math.sin(lt * 40) * (1 - ease(lt, 4.4, 4.6)); }
      else { hail.set(lt, 4.2, [0.4, 0.2, 5, 5]); const u = lt - 4.8, tn = ease(u, 0.2, 0.55); put(mS, 0.0, 0, 1.7, lerp(-0.5, 0.45, tn)); mS.act(gt, { hat: false, wide: 1, browUp: 1, sad: tn, eyes: 'open', mouth: lerp(0, 0.45, ease(u, 0.8, 1.2)), round: 1, yaw: lerp(-0.4, 0.5, tn), earBack: 1, shiver: 0.4, arms: u > 0.9 ? OPEN : [0, 0] }); [dogs.cn, dogs.fr, bunny].forEach((c, i) => { put(c, lerp(-4, 4, clamp(u / 2.4 + i * 0.12 - 0.1)) * (i % 2 ? -1 : 1), 0, -0.2 - i * 0.35, i % 2 ? -1.4 : 1.4, 0.85); c.act(gt + i, { ...hopping(lt + i * 0.2, 5, 0.25), arms: UP(), eyes: 'shut' }); }); umb.root.visible = false; camPos = [0.35, 1.8, 10 - 0.5 * u]; camTgt = [0.1, 1.55, 1.2]; say(5.9, 7.4, mS, '……考拉？', { size: 74, h: 1.0, dx: 60 }); }
      L((r) => { if (between(r, 0.2, 7.4)) { const v = Math.round(T), done = r > 4.4; ctx.save(); const s = done ? 1 + 0.12 * Math.exp(-(r - 4.4) * 5) : 1; ctx.translate(540, 205); ctx.scale(s, s); pill(r < 2.6 ? '下午3:00　38°C' : `下午3:00　38°C → ${v}°C`, 0, 0, 56, done ? '#3f78d0' : r < 2.6 ? '#ffffff' : '#e0344a', r < 2.6 ? INK : '#fff', 1); ctx.restore(); } if (between(r, 0.4, 1.5)) pop('呼————', 640, 480, 120, '#3a5aa8', r - 0.4); });
      break;
    }
    case 'lost': {   // 人群乱跑, 芒果原地打转
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.9); windLines(0.5); hail.set(lt + 3, 0, [0.2, 0.2, 5, 5]); push = false; shake = 0.03; umb.root.visible = false; const a = lt * 0.9; put(mS, 0.2, 0, 1.6, 0.6 * Math.sin(lt * 4.2)); mS.act(gt, { hat: false, wide: 1, sad: 1, browUp: 1, eyes: 'open', earBack: 1, yaw: 0.7 * Math.sin(lt * 5.4), mouth: talkM(lt, 0.4, 4.6, 0.55), arms: lt < 2.4 ? [[-1.9, 0, 0.5], [-1.9, 0, -0.5]] : OPEN, ...hopping(lt, 2.2, 0.08) }); [golden, dogs.cn, dogs.jp, dogs.gb, dogs.fr, dogs.au].forEach((c, i) => { const dir = i % 2 ? 1 : -1, u = ((lt * (0.42 + 0.05 * i) + i * 0.31) % 1); put(c, dir * lerp(-4.4, 4.4, u), 0, 0.3 - i * 0.24, dir * 1.45, 0.85); c.act(gt + i, { ...hopping(lt + i * 0.17, 5, 0.28), arms: UP(), mouth: 0.4, eyes: i % 2 ? 'shut' : 'open' }); });
      camPos = [0.3 + 2.6 * Math.sin(a - 1.6), 1.7 + 0.25 * lt, 10.6 - 0.35 * lt]; camTgt = [0.2, 1.5, 1.2]; L(r => { if (between(r, 0.4, 2.2)) pop('小考拉——！', 540, 470, 120, RED, r - 0.4); if (r > 2.6) pop('你在哪——！', 540, 430, 120, RED, r - 2.6); });
      break;
    }
    case 'search': {   // 顶着冰雹跑, 胡子掉了; 桌子底下找到
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.8); push = false; laneTable.visible = true; laneTable.scale.set(1.35, 1.5, 1.35);
      if (lt < 2.8) { laneTable.visible = false; const z = lerp(-9, 1.6, lt / 2.8), off = lt > 1.0; hail.set(lt + 3, 0, [1.5, z - 1, 4, 6]); windLines(0.5); shake = 0.035; put(mS, 1.45, 0, z, 0); mS.beard.visible = !off; mS.act(gt, { hat: false, ...hopping(lt, 5.2, 0.34), pitch: 0.12, eyes: 'open', sad: 1, angry: 0, cry: 0.7, mouth: 0.5, earBack: 1, arms: [[-1.3 + Math.sin(lt * 16), 0, 0], [-1.3 - Math.sin(lt * 16), 0, 0]] }); if (off) { const u = lt - 1.0, z0 = lerp(-9, 1.6, 1 / 2.8); beardFly.visible = true; beardFly.position.set(1.45 + 0.7 * u, Math.max(0.3, 1.5 + 1.5 * u - 3.2 * u * u), z0 + 1.5 * u); beardFly.rotation.set(u * 4, 0, u * 7); } laneTable.position.set(3.4, 0, -2.4); camPos = [1.7, 1.35, z + 8.4]; camTgt = [1.45, 1.6, z]; }
      else { const u = lt - 2.8; hail.set(lt + 3, 0, [0.3, 0.6, 5, 4], [[0.85, 0.2, 0.95, 1.62]]); laneTable.position.set(0.85, 0, 0.2); laneTable.children.forEach((c, i) => { }); const inn = back(clamp((u - 0.5) / 0.4), 1.4); put(mS, lerp(-3.4, -1.0, inn), 0, 0.9, 0.55); mS.beard.visible = false; mS.act(gt, { hat: false, yaw: 0.3, pitch: 0.14, lean: -0.08, eyes: 'open', wide: 1, sad: lt > 6.4 ? 1 : 0.4, cry: lt > 7.0 ? 1 : 0, browUp: 1, mouth: u < 1.4 ? 0.35 : 0, shiver: 0.3 }); put(kid, 0.85, 0, 0.62, -0.32, 0.66); kid.act(gt, { shiver: 1, eyes: 'open', sad: lt < 4.6 ? 1 : 0.4, pitch: -0.1, yaw: -0.15, mouth: talkM(lt, 4.7, 5.8, 0.3) + talkM(lt, 6.4, 7.8, 0.3), arms: [[-1.35, 0, 0.42], [-1.35, 0, -0.42]] }); kidHat.visible = true; const p = world(kid.hop, 0, 0.42, 0.72); kidHat.position.copy(p); kidHat.rotation.set(0.25, -0.3, 0.1); kidHat.scale.setScalar(0.42); const c = ease(lt, 4.3, 5.0); camPos = [lerp(0.25, 0.62, c), lerp(1.4, 1.1, c), lerp(9.2, 6.6, c) - 0.08 * u]; camTgt = [lerp(0.0, 0.3, c), lerp(1.25, 1.12, c), 0.4]; say(4.7, 6.3, kid, '我抓到你的帽子了。', { size: 56 }); say(6.4, 8.8, kid, '圣诞老人没有帽子，\n会冷。', { bg: '#ffe14a', size: 58 }); }
      break;
    }
    case 'wrap': {   // 大衣脱给它 → 我不冷 → 嘴硬 → 嘭!
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.7); hail.set(lt + 3, 0, [0.4, 0.4, 5, 5]); windLines(0.35); const fly = ease(lt, 0.7, 1.5), f = lt > 5.3 ? back(clamp((lt - 5.3) / 0.2), 2.6) : 0, worn = lt >= 1.5; const MX = -0.68, KX = 1.0;
      const m = lt < 0.7 ? mS : mC; put(m, MX, 0, 0.3, 0.3, 1 + 0.16 * f); mS.beard.visible = false; m.act(gt, { hat: false, yaw: lt < 5.2 ? 0.25 : 0, wide: 1, eyes: f ? 'happy' : between(lt, 4.6, 5.3) ? 'shut' : 'open', earBack: worn && !f ? 1 : 0, sad: worn && !f ? 0.5 : 0, shiver: worn && !f ? 1.3 : 0, mouth: talkM(lt, 3.6, 4.6, 0.35), squash: between(lt, 4.8, 5.3) ? 0.12 * ease(lt, 4.8, 5.25) : -0.03 * f, puff: f, arms: lt < 0.7 ? [[-1.2, 0, 0.3], [-1.2, 0, -0.3]] : between(lt, 0.7, 1.7) ? [[-1.5, 0, 0], [-1.6, 0, 0.6]] : f ? OPEN : HUG });
      if (between(lt, 0.7, 1.5)) { coatFly.visible = true; coatFly.position.set(lerp(MX, KX, fly), 0.8 * Math.sin(Math.PI * fly), lerp(0.35, 0.65, fly)); coatFly.rotation.set(0, 0, -0.5 * Math.sin(Math.PI * fly)); coatFly.scale.setScalar(lerp(1, 0.86, fly)); } const c = worn ? kidS : kid; put(c, KX, 0, 0.62, -0.32, 0.78); c.act(gt, { shiver: worn ? 0 : 1, wide: 1, eyes: between(lt, 1.6, 2.3) || lt > 5.8 ? 'happy' : 'open', sad: between(lt, 2.4, 5) ? 0.7 : 0, browUp: 1, yaw: -0.2, mouth: talkM(lt, 2.4, 3.3, 0.3) + (lt > 5.4 ? 0.3 : 0), arms: worn ? (lt > 5.4 ? UP() : [[-0.7, 0, 0], [-0.7, 0, 0]]) : HUG, ...hopping(lt, lt > 5.6 ? 3 : 0.001, 0.12) }); hatOnKid(c, gt);
      camPos = [0.35, 1.75, 10.6]; camTgt = [0.22, 1.42, 0]; shake = between(lt, 5.3, 5.6) ? 0.07 : 0; burst(lt, 5.3, [MX, 1.1, 0.9], 20, { v: [0, 0.4, 0], spread: 3.0, size: 0.7, life: 0.7, emit: 0.05, op: 0.8 }); say(2.4, 3.5, c, '那你呢？'); say(3.6, 5.2, m, '我我我不不冷。', { h: 1.05, dx: 40 }); L(r => { if (between(r, 5.3, 6.2)) { ctx.save(); ctx.translate(540, 470); ctx.rotate(-0.06); pop('嘭！', 0, 0, 200, RED, r - 5.3); ctx.restore(); } });
      break;
    }
    case 'signal': {   // 叠高高: Steve → 毛球芒果 → 穿红大衣的小考拉. 全街一起喊
      env('lane'); COLD(); clouds(1, gt); thermo.set(21); wind(gt, 0.7); hail.set(lt + 3, 0, [0.4, 0.2, 7, 4]); push = false; const j1 = back(clamp((lt - 0.25) / 0.4), 1.3), j2 = back(clamp((lt - 0.95) / 0.4), 1.3), sw = 0.05 * Math.sin(lt * 2.6), X = 0.15; put(steve, X, 0, 0, 0, 1.15); steve.act(gt, { arms: UP(), eyes: lt > 1 ? 'shut' : 'open', angry: 0.5, mouth: 0.25, shiver: 0.25 }); const y1 = lerp(0, 2.3, j1); put(mC, X + lerp(-2.4, 0, j1), y1, 0.05, 0, 1.0); mC.root.rotation.z = sw; mC.act(gt, { hat: false, puff: 1, eyes: 'open', angry: 0.3, mouth: talkM(lt, 1.6, 7.6, 0.6), arms: UP(), earBack: 0.3 }); const y2 = lerp(1.0, 4.3, j2); put(kidS, X + lerp(2.6, -2.2 * sw * 0.5, j2), y2, 0.1, 0, 0.92); kidS.root.rotation.z = 1.6 * sw; kidS.act(gt, { eyes: lt > 3 ? 'open' : 'happy', wide: 1, browUp: 1, mouth: talkM(lt, 1.6, 7.6, 0.65), arms: UP(0.25 * Math.sin(lt * 9)), sad: 0.3 }); hatOnKid(kidS, gt);
      [[golden, -1.35, 2.1, 2.6], [bunny, 2.0, 0.8, 2.9], [dogs.cn, -2.05, 0.6, 3.2], [dogs.fr, 1.35, 2.2, 3.4], [dogs.mx, -2.3, -0.6, 3.6], [dogs.jp, 2.6, -0.7, 3.8]].forEach(([c, x, z, T], i) => { if (lt < T) return; const n = back(clamp((lt - T) / 0.35), 1.4); put(c, lerp(x < 0 ? -5 : 5, x + 0.15, n), 0, z, -0.12 * x, 0.8); c.act(gt + i, { ...hopping(lt + i * 0.21, 3, 0.2), mouth: 0.35 + 0.3 * Math.abs(Math.sin(lt * 9 + i)), arms: c === bunny ? [[-2.45, 0, -0.5], 0] : UP(0.1 * Math.sin(lt * 8 + i)), eyes: i % 2 ? 'open' : 'happy' }); });
      const u = ease(lt, 0.9, 2.4); camPos = [0.4 + 0.5 * Math.sin(lt * 0.5), lerp(2.0, 2.2, u), lerp(11, 17.2, u) - 0.12 * lt]; camTgt = [0.15, lerp(1.6, 3.55, u), 0]; say(4.3, 6.2, golden, '我不当了！\n我帮你找！', { size: 50, bg: '#ffe14a', h: 1.2, dy: -210, dx: 20 }); L(r => { [[1.7, '考拉妈妈——！', 540, 270, 104], [4.0, '妈妈——！！', 540, 270, 118], [6.0, '考拉妈妈——！！', 540, 270, 108]].forEach(([T, s, x, y, z], i, A) => { if (between(r, T, A[i + 1]?.[0] ?? 9)) pop(s, x, y, z * (1 + 0.04 * Math.sin(r * 20)), RED, r - T); }); });
      break;
    }
    case 'mum': {   // 妈妈冲过来 → 抱住, 云开了
      env('lane'); push = false; const k = 1 - 0.75 * ease(lt, 3.4, 6.5); COLD(k, 0); clouds(lerp(0.45, 1, k), gt); thermo.set(21); wind(gt, 0.5 * k);
      if (lt < 3.0) { hail.set(lt + 3, 0, [1.0, -4, 5, 9]); const z = lerp(-21, 0.6, Math.pow(lt / 3.0, 0.85)); put(mum, lerp(1.5, 1.0, clamp(lt / 3)), 0, z, -0.05, 1.12); mum.act(gt, { ...hopping(lt, 4.4, 0.5), sad: 1, cry: 1, eyes: 'open', wide: 1, mouth: 0.6, arms: OPEN }); if (lt > 1.6) { put(kidS, -0.35, 0, 2.2, Math.PI - 0.5, 0.66); kidS.act(gt, { ...hopping(lt, 4, 0.2), arms: UP() }); hatOnKid(kidS, gt); } camPos = [1.1, 1.8, lerp(5.5, 10.2, lt / 3)]; camTgt = [lerp(1.4, 0.7, lt / 3), 1.6, lerp(-6, 0, lt / 3)]; shake = 0.02; L(r => { if (between(r, 1.5, 3.0)) pop('妈妈！！！', 480, 480, 150, RED, r - 1.5); }); }
      else { const u = lt - 3.0, in_ = back(clamp(u / 0.35), 1.6), sq = 0.05 * Math.exp(-u * 4); put(mum, 0.15, 0, 0, 0, 1.32); mum.act(gt, { eyes: 'shut', cry: 0.8, sad: 0.5, mouth: 0.1, pitch: 0.1, tilt: 0.13 + 0.04 * Math.sin(lt * 1.8), arms: [[-1.3, 0, 0.12], [-1.3, 0, -0.12]], squash: sq }); put(kidS, 0.22, lerp(0.6, 0.06, in_), 1.02, 0, 0.56); kidS.act(gt, { eyes: 'happy', cry: u < 3 ? 0.7 : 0, mouth: 0.2, tilt: -0.14 + 0.04 * Math.sin(lt * 1.8), pitch: -0.1, arms: [[-2.2, 0, -0.5], [-2.2, 0, 0.5]] }); put(mC, -1.75, 0, -1.1, 0.4, 0.95); mC.act(gt, { hat: false, puff: 0.75, eyes: 'happy', cry: 0.8, arms: HUG }); put(golden, 1.95, 0, -1.0, -0.4, 0.9); golden.bow.visible = true; golden.act(gt, { eyes: 'shut', cry: 1, sad: 1, mouth: 0.5, wag: 1, arms: HUG }); put(steve, 0.95, 0, -2.5, -0.1, 1.1); steve.act(gt, { eyes: 'shut', cry: 0.8, sad: 0.8 }); put(bunny, -0.75, 0, -1.2, 0.1, 1.05); bunny.act(gt, { eyes: 'happy' }); lampOn(1.2, 3.4, 3, 3 * ease(lt, 3.4, 6), '#ffd08a'); const c = ease(lt, 3.6, 8.0); camPos = [0.6 - 0.9 * c, 1.9, lerp(10.2, 8.4, c)]; camTgt = [0.15, lerp(1.55, 1.45, c), 0]; hearts(4.0, 8.4, 8); }
      break;
    }
    case 'reveal': {   // 我早就知道你是猫
      env('lane'); COLD(0.2, 0); hemi.color.set('#ffe6cc'); sun.color.set('#ffd49a'); clouds(0.4, gt); thermo.set(24); push = false; put(mC, -0.72, 0, 0.35, 0.42); const surprised = between(lt, 0.6, 4.3); mC.act(gt, { hat: lt > 8.3, puff: lerp(0.35, 0.05, ease(lt, 0, 3)) + (between(lt, 0.7, 1.5) ? 0.5 * Math.sin(Math.PI * (lt - 0.7) / 0.8) : 0), yaw: 0.2, pitch: 0.12, eyes: lt > 8.2 ? 'happy' : 'open', wide: 1, browUp: surprised ? 1 : 0, sad: lt > 4.4 && lt < 8 ? 0.6 : 0, cry: lt > 7.2 ? 0.8 : 0, mouth: between(lt, 0.7, 1.6) ? 0.4 : talkM(lt, 4.5, 6, 0.3), round: 1, arms: surprised ? OPEN : lt > 8.2 ? HUG : [0, 0] }); const jump = lt > 7.9 ? ease(lt, 7.9, 8.3) : 0; put(kidS, lerp(1.0, 0.28, jump), 0.3 * Math.sin(Math.PI * jump), 0.85, lerp(-0.5, -0.75, jump), 0.78); kidS.act(gt, { yaw: -0.15, pitch: -0.14, eyes: between(lt, 2.4, 4.3) || lt > 7.6 ? 'happy' : 'open', wide: 1, mouth: talkM(lt, 0.2, 1.9, 0.35) + talkM(lt, 2.4, 3.9, 0.35) + talkM(lt, 6.4, 7.7, 0.3), arms: lt < 2.2 ? [[-1.6, 0, 0.1], [-1.6, 0, -0.1]] : between(lt, 2.4, 4.2) ? [[-1.9, 0, 0.3], 0] : jump ? [[-1.7, 0, -0.3], [-1.7, 0, 0.3]] : [0, 0], tilt: 0.08 * Math.sin(lt * 2.4) }); if (lt < 8.3) hatOnKid(kidS, gt); mum.root.visible = true; put(mum, 1.95, 0, -2.2, -0.35, 1.05); mum.act(gt, { eyes: 'happy', tilt: 0.1 }); if (between(lt, 2.35, 4.4) || between(lt, 6.3, 7.8)) mum.root.visible = false;
      const q = cut(lt, [[0, [0.35, 1.7, 9.0], [0.15, 1.45, 0]], [2.35, [1.2, 1.5, 6.6], [0.7, 1.25, 0.5]], [4.4, [-0.4, 1.9, 7.2], [-0.45, 1.6, 0.2]], [6.3, [1.1, 1.45, 6.4], [0.65, 1.25, 0.5]], [7.8, [0.3, 1.7, 8.6], [0.05, 1.4, 0]]]); camPos = [...q[1]]; camPos[2] -= 0.16 * (lt - q[0]); camTgt = q[2]; say(0.2, 2.3, kidS, '我早就知道\n你是猫。', { dx: 10 }); say(2.4, 4.4, kidS, '圣诞老人没有尾巴。', { size: 56 }); say(4.5, 6.3, mC, '那你还跟着我？', { h: 1.05 }); say(6.4, 8.6, kidS, '因为你答应我了。', { bg: '#ffe14a', size: 62 }); hearts(7.9, 9.6, 8);
      break;
    }
    case 'end': {   // 没有小费, 有一张画 → 片尾 → 彩蛋: 我的衣服呢?
      env('cafe'); hemi.intensity = 1.2; hemi.color.set('#ffdcb8'); sun.intensity = 1.5; lampOn(0.4, 4.0, 3.4, 4); push = false; cafe.userData.menu.position.y = 4.6; const egg = lt > 8.4;
      if (!egg) { put(mC, 0.1, 0, 2.3, 0); mC.act(gt, { eyes: lt > 1.2 ? 'open' : 'open', pitch: 0.18 * ease(lt, 1, 1.5), wide: 1, sad: lt < 1.4 ? 0.7 : 0, browUp: lt > 1.4 ? 1 : 0, arms: [[-1.45, 0, 0.35], [-1.45, 0, -0.35]], tilt: 0.08 * Math.sin(lt * 2) }); camPos = [0.25, 1.9, 10.6 - 0.25 * lt]; camTgt = [0.1, 1.55, 2]; }
      else { const u = lt - 8.4; xbox.visible = true; xbox.position.set(0.0, 0, 2.7); put(steve, 1.0, 0, 1.75, -0.35, 1.1); steve.act(gt, { yaw: u < 0.6 ? -0.4 : -0.55, pitch: u < 0.6 ? 0.35 : 0, angry: u > 1.6 ? 0.8 : 0.3, browUp: 1, mouth: talkM(lt, 9.0, 9.8, 0.4), arms: u > 0.6 ? OPEN : HUG }); put(mC, -1.05, 0, 1.8, 0.1); mC.act(gt, { yaw: lt < 10 ? -0.75 : -0.6, eyes: between(lt, 10.0, 10.25) ? 'shut' : 'open', mouth: talkM(lt, 10.3, 11.2, 0.3), wide: 1, earBack: 0.8, browUp: 1, sweat: true }); camPos = [0.2, 2.0, 12.0 - 0.15 * u]; camTgt = [0.05, 1.55, 1]; say(9.0, 10.2, steve, '我的衣服呢？', { size: 62 }); say(10.3, 12, mC, '……圣诞老人\n穿走了。', { bg: '#ffe14a', dx: 60 }); }
      break;
    }
  }
  return { camPos, camTgt, push, fov, shake };
}
function render3D(camTgt, gtA) { hemi.intensity *= 0.72; sun.intensity *= 0.8; warm.intensity *= 0.7; bloom.strength = 0.02; gradeU.heat.value = heatA; gradeU.time.value = gtA; camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gtA; sparkle.position.set(camTgt[0], 0, camTgt[2]); composer.render(); }
// 小考拉画的画: 圣诞老人, 有猫耳朵和尾巴
function drawing(a) {
  const k = back(clamp(a / 0.4), 1.5), g = ctx; g.save(); g.translate(540, 700); g.rotate(-0.04 + 0.012 * Math.sin(a * 2)); g.scale(k * 0.95, k * 0.95); g.shadowColor = 'rgba(60,20,40,.45)'; g.shadowBlur = 60; rr(-430, -470, 860, 940, 14, '#fffdf4'); g.shadowBlur = 0; g.lineCap = g.lineJoin = 'round'; const S = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); }, F = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  S('#8fd08a', 26, () => { g.moveTo(-380, 330); for (let i = 0; i < 16; i++) g.lineTo(-380 + i * 50, 330 + (i % 2 ? 22 : -8)); }); S('#ffd23a', 14, () => { g.arc(-310, -350, 52, 0, 7); for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4; g.moveTo(-310 + 72 * Math.cos(b), -350 + 72 * Math.sin(b)); g.lineTo(-310 + 104 * Math.cos(b), -350 + 104 * Math.sin(b)); } });
  F('#f6a9bd', () => { g.moveTo(-215, -110); g.lineTo(-225, -270); g.lineTo(-90, -185); g.moveTo(75, -185); g.lineTo(205, -270); g.lineTo(200, -110); }); F('#f9c3d1', () => g.ellipse(-10, -60, 205, 165, 0.02, 0, 7)); S('#d9738f', 10, () => g.ellipse(-10, -60, 205, 165, 0.02, 0, 7)); F('#e23a3f', () => { g.moveTo(-120, -195); g.quadraticCurveTo(-20, -400, 130, -300); g.lineTo(95, -190); }); S('#ffffff', 34, () => { g.moveTo(-125, -190); g.quadraticCurveTo(-10, -225, 100, -185); }); F('#ffffff', () => g.arc(140, -292, 32, 0, 7)); S('#c9c2bb', 5, () => g.arc(140, -292, 32, 0, 7));
  F('#3a2230', () => { g.arc(-85, -70, 25, 0, 7); g.arc(70, -70, 25, 0, 7); }); F('#fff', () => { g.arc(-93, -80, 9, 0, 7); g.arc(62, -80, 9, 0, 7); }); F('#e8688a', () => g.arc(-8, -30, 13, 0, 7)); S('#8e3f52', 8, () => { g.arc(-30, -12, 22, 0.1, 2.9); g.moveTo(36, -12); g.arc(14, -12, 22, 0.2, 3.0); });
  F('#e23a3f', () => { g.moveTo(-120, 100); g.lineTo(105, 100); g.lineTo(150, 310); g.lineTo(-165, 310); }); S('#2a2026', 24, () => { g.moveTo(-140, 220); g.lineTo(128, 220); }); S('#ffffff', 26, () => { g.moveTo(-165, 312); g.lineTo(150, 312); });
  S('#f19ab2', 46, () => { g.moveTo(140, 270); g.bezierCurveTo(300, 290, 330, 150, 250, 60); }); S('#e8455f', 9, () => { g.ellipse(262, 150, 95, 130, 0.1, 0, 6.5); });
  F('#a7a5b4', () => { g.arc(-290, 215, 62, 0, 7); g.arc(-345, 165, 30, 0, 7); g.arc(-235, 165, 30, 0, 7); g.ellipse(-290, 300, 45, 48, 0, 0, 7); }); F('#2c262e', () => { g.ellipse(-290, 222, 15, 22, 0, 0, 7); g.arc(-315, 203, 8, 0, 7); g.arc(-265, 203, 8, 0, 7); }); S('#a7a5b4', 20, () => { g.moveTo(-250, 285); g.lineTo(-165, 240); });
  txt('真的圣诞老人', -10, 400, 84, '#e0344a'); g.restore();
}
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc.name, dur = sc.dur, rt = gt - STARTS[i], lt = rt, st = sc.stamp; labels = [];
  const { camPos, camTgt, push, fov, shake } = setup(name, lt, dur, gt, rt), k = push ? 1 - 0.07 * (lt / dur) - 0.12 * (1 - back(lt / 0.45)) : 1, T = new THREE.Vector3(...camTgt), pos = new THREE.Vector3(...camPos).sub(T).multiplyScalar(k * (name === 'signal' ? 1.04 : 1.16)).add(T), hand = push ? 1 : 0.35;
  pos.x += hand * 0.12 * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += hand * 0.06 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47); camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(pos); camera.lookAt(T);
  const card = name === 'end' && between(rt, 5.9, 8.2); if (!card) render3D(camTgt, gt); ctx.drawImage(renderer.domElement, 0, 0, W, H); labels.forEach(f => f(rt)); drawScreenText(sc, rt); if (st && between(rt, st[0], st[0] + 1.1)) stamp(st[1], 540, st[3], rt - st[0], st[2], 80, -0.07);
  if (name === 'end') { if (between(rt, 2.4, 5.6)) drawing(rt - 2.4); const d = ease(rt, 5.3, 5.8) * (1 - ease(rt, 8.3, 8.6)); if (d > 0) { ctx.fillStyle = `rgba(255,214,226,${d})`; ctx.fillRect(0, 0, W, H);
    for (let n = 0; n < 60; n++) { const q = cR[n], u = (rt * (0.16 + 0.14 * q[0]) + q[1]) % 1, x = q[2] * W + 50 * Math.sin(rt * 1.6 + n), y = -60 + (H + 120) * u, z = 16 + 26 * q[3]; ctx.globalAlpha = d * 0.95; if (n % 3) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, z * 0.6, 0, 7); ctx.fill(); } else { ctx.fillStyle = n % 2 ? '#ff8fb0' : '#e8455f'; ctx.save(); ctx.translate(x, y); ctx.rotate(0.5 * Math.sin(rt * 2 + n)); ctx.beginPath(); ctx.moveTo(0, z * 0.9); ctx.bezierCurveTo(-z * 1.5, -z * 0.1, -z * 0.8, -z * 1.1, 0, -z * 0.4); ctx.bezierCurveTo(z * 0.8, -z * 1.1, z * 1.5, -z * 0.1, 0, z * 0.9); ctx.fill(); ctx.restore(); } } ctx.globalAlpha = 1;
    const a = back((rt - 5.6) / 0.45) * (1 - ease(rt, 8.1, 8.35)); if (a > 0.01) { ctx.save(); ctx.translate(540, 860 + 14 * Math.sin(rt * 5)); ctx.rotate(0.03 * Math.sin(rt * 3.4)); const pu = a * (1 + 0.03 * Math.sin(rt * 7)); ctx.scale(pu, pu); txt('圣诞快乐', 0, -190, 150, '#e0344a', '#ffffff', 26); txt('愿你也被人找到', 0, -10, 76, INK); txt('Merry Christmas', 0, 80, 48, '#8a5a7a'); pill('墨尔本打工猫  第5集', 0, 210, 52, RED); ctx.restore(); } } }
  drawCaption(sc, rt); if (rt < 0.12 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - rt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && rt > dur - 0.4) { ctx.fillStyle = `rgba(20,14,36,${clamp((rt - dur + 0.4) / 0.4)})`; ctx.fillRect(0, 0, W, H); } return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = () => { labels = []; setup('hook', 4.2, 6.6, 4.2, 4.2); labels = []; camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(-2.4, 2.6, 9.4); camera.lookAt(-2.82, 2.42, 0); render3D([0, 1, 0], 2); ctx.drawImage(renderer.domElement, 0, 0, W, H); txt('圣诞老人', 540, 330, 170, '#ffffff', '#5a2a48', 34); txt('我要妈妈', 540, 530, 200, '#ffe14a', '#5a2a48', 38); pill('墨尔本打工猫  第5集', 540, 1600, 50, RED); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
