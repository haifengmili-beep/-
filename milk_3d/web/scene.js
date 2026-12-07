// 《猫喝牛奶会拉肚子？》 3D 版 — 分镜见 ../分镜脚本.md. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8344f', GOLD = '#f2a93a';

// ------------------------------------------------------------------ 分镜 (时长, 名字, 章节, 字幕, 英文, HUD)
// HUD: [起, 止, 状态, 标签, 标签色]
const MILK = '今日饮品：牛奶', GOATD = '今日饮品：低乳糖羊奶';
const SCENES = [
  [2.4, 'pour', 1, '', '', null],
  [2.2, 'turn', 1, '主人刚一转身……', 'The moment her owner turns around…', null],
  [1.8, 'paw', 1, '年糕偷偷舔了一口', 'Niangao sneaks a lick.', null],
  [2.0, 'star', 1, '好喝！！', 'So good!!', [0, 0, '状态：馋', '偷喝中', PINK]],
  [2.2, 'gulp', 2, '喝得正嗨……', 'Gulping away…', [0, 35, '状态：停不下来', '偷喝中', PINK]],
  [1.8, 'growl', 2, '咕噜~？', 'Rumble…?', [35, 80, '状态：不太对劲', '警报', RED]],
  [2.4, 'dash', 2, '冲！！', 'RUN!!', [80, 100, '状态：十万火急', '警报', RED]],
  [3.8, 'litter', 2, '别以为猫爱喝就等于能喝\n大部分成年猫都有乳糖不耐受', "Loving milk doesn't mean a cat can drink it. Most adult cats are lactose intolerant.", [100, 100, '状态：拉肚子', '乳糖不耐受', RED]],
  [3.0, 'dive', 3, '为什么会这样？', 'Why does this happen?', null],
  [4.0, 'lost', 3, '乳糖要靠乳糖酶“剪开”才能吸收\n可年糕肚子里的酶不够用', 'Lactose must be cut by lactase to be absorbed — and Niangao is short on lactase.', null],
  [4.0, 'grow', 3, '小猫刚出生时能分泌乳糖酶\n断奶后，酶的产量会逐渐下降', 'Newborn kittens make lactase. After weaning, production slowly drops.', null],
  [3.8, 'ferment', 3, '没被分解的乳糖在肠道里发酵\n导致胀气、腹泻', 'Undigested lactose ferments in the gut, causing gas and diarrhea.', null],
  [2.2, 'flop', 3, '年糕：喵生好难……', 'Niangao: life is hard…', [100, 100, '状态：蔫了', '乳糖不耐受', RED]],
  [2.8, 'three', 4, '那猫想喝奶怎么办？', 'So what if a cat wants milk?', [100, 100, '状态：观望', '实验中', LAV]],
  [1.6, 'sniff1', 4, '牛奶：含乳糖 ✗', 'Cow milk: has lactose ✗', [100, 100, '状态：后怕', '实验中', LAV]],
  [1.6, 'sniff2', 4, '舒化奶：零乳糖 ✓', 'Lactose-free milk ✓', [100, 60, '状态：可以', '实验中', LAV]],
  [3.0, 'goat', 4, '可以选零乳糖的舒化奶\n或宠物专用的低乳糖羊奶', 'Choose lactose-free milk, or low-lactose goat milk made for pets.', [60, 10, '状态：真香', '安全', MINT]],
  [6.0, 'rule', 4, '记住一个原则：\n不含乳糖的才是好奶', 'One rule to remember: lactose-free is the good stuff.', [10, 0, '状态：满足', '安全', MINT]],
  [2.8, 'burp', 5, '嗝~', '*burp*', null],
  [4.4, 'lap', 5, '你家猫喝过牛奶吗？', 'Has your cat ever had milk?', null],
  [3.6, 'ask', 5, '有没有拉肚子的经历？\n评论区说说～', 'Any tummy trouble? Tell us in the comments!', null],
  [3.6, 'end', 0, '', '', null],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const CHAPTERS = ['', '① 偷喝', '② 翻车', '③ 真相', '④ 实验', '⑤ 结局'];
const DANMAKU = ['年糕翻车了哈哈哈', '我家猫也这样', '原来猫不能乱喝牛奶', '乳糖不耐受实锤', '心疼年糕', '笑死', '快冲猫砂盆',
  '学到了', '+1', '我一直给猫喝牛奶…', '年糕：我错了', '前方高能', '肚子：咕噜噜', 'awsl'];

// ------------------------------------------------------------------ renderer + 调色
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({   // 冷色 (翻车) / 红闪 (闻到牛奶) / 暖金 (结局) / 暗角
  uniforms: { tDiffuse: { value: null }, uCool: { value: 0 }, uRed: { value: 0 }, uWarm: { value: 0 }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uCool, uRed, uWarm, uVig; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, mix(vec3(l), c, 0.6)*vec3(0.86,0.97,1.08), uCool);
      c = mix(c, vec3(l)*vec3(1.25,0.55,0.6), uRed);
      c = mix(c, c*vec3(1.06,0.98,0.9) + vec3(0.03,0.01,0.0), uWarm);
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff6e8', '#d9a98c', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const camLight = new THREE.PointLight('#ffe8f0', 0, 14, 1.2); scene.add(camLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 暖黄厨房
const room = new THREE.Group(); scene.add(room);
const TABLE_Y = 1.25;
let glassMat, sunsetTex, dayTex;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffd27e'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#ffc386'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.8, 4.5, 1.6); room.add(sw); }
  // 粉白格子墙砖 + 橱柜
  const tiles = canvasTex(512, 128, (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = ((x + y) / 32) % 2 ? '#ffffff' : '#ffc1d4'; g.fillRect(x, y, 32, 32); } });
  const tw = mesh(new THREE.PlaneGeometry(8, 1.0), std('#ffffff', { map: tiles }), false, true); tw.position.set(-1.2, 1.9, -3.38); room.add(tw);
  for (let i = 0; i < 4; i++) {
    const c = box(1.0, 1.2, 0.8, i % 2 ? '#8ed8c0' : '#ff9e8a', 0.06); c.position.set(-4.0 + i * 1.05 + 0.6, 0.6, -2.95); room.add(c);
    const k = box(0.3, 0.06, 0.06, '#ffffff', 0.02); k.position.set(-4.0 + i * 1.05 + 0.6, 1.0, -2.53); room.add(k);
    const u = box(1.0, 0.9, 0.6, i % 2 ? '#ff9e8a' : '#8ed8c0', 0.06); u.position.set(-4.0 + i * 1.05 + 0.6, 3.0, -3.05); room.add(u);
  }
  const top = box(4.3, 0.1, 0.86, '#fff4e6', 0.03); top.position.set(-1.85, 1.24, -2.95); room.add(top);
  // 冰箱 (主人转身去的地方)
  const fr = box(1.3, 2.9, 1.0, '#9fd6f2', 0.12); fr.position.set(2.9, 1.45, -2.7); room.add(fr);
  for (const y of [2.3, 1.1]) { const h_ = box(0.08, 0.5, 0.08, '#ffffff', 0.03); h_.position.set(2.4, y, -2.18); room.add(h_); }
  const mag = box(0.22, 0.22, 0.04, '#ff7aa6', 0.05); mag.position.set(3.1, 2.4, -2.19); room.add(mag);
  // 窗外马卡龙小城 (白天 / 夕阳)
  const town = (top, bot, sunCol) => canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (sunCol) { g.fillStyle = sunCol; g.beginPath(); g.arc(360, 230, 60, 0, 7); g.fill(); }
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  dayTex = town('#8fc6f5', '#d9ecfb'); sunsetTex = town('#f58fae', '#ffd28c', '#fff0b0');
  glassMat = new THREE.MeshBasicMaterial({ map: dayTex });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), glassMat); win.position.set(-1.6, 3.0, -3.37); room.add(win);
  for (const [w, h, x, y] of [[2.6, 0.14, -1.6, 3.8], [2.6, 0.14, -1.6, 2.2], [0.14, 1.7, -2.85, 3.0], [0.14, 1.7, -0.35, 3.0], [0.08, 1.5, -1.6, 3.0]]) {
    const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 吊灯
  const cord = box(0.04, 1.6, 0.04, '#ffffff', 0.01); cord.position.set(0, 5.6, 0); room.add(cord);
  const shade = mesh(new THREE.ConeGeometry(0.45, 0.4, 8, 1, true), std('#ff8fb0', { side: THREE.DoubleSide })); shade.position.set(0, 4.7, 0); room.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); bulb.position.set(0, 4.5, 0); room.add(bulb);
}
// 餐桌 (桌面高 1.25, 中心在原点)
const table = new THREE.Group(); room.add(table);
{
  const t = box(2.6, 0.12, 1.5, '#f6e2c4', 0.04); t.position.y = TABLE_Y - 0.06; table.add(t);
  const cloth = box(1.0, 0.02, 1.52, '#ff9ebb', 0.01); cloth.position.set(0, TABLE_Y + 0.005, 0); table.add(cloth);
  for (const [x, z] of [[-1.15, -0.6], [1.15, -0.6], [-1.15, 0.6], [1.15, 0.6]]) { const l = box(0.12, TABLE_Y - 0.12, 0.12, '#c98f62', 0.03); l.position.set(x, (TABLE_Y - 0.12) / 2, z); table.add(l); }
}
// 牛奶杯 (母题道具)
function makeGlass(r = 0.17, h = 0.45) {
  const g = new THREE.Group();
  const shell = mesh(new THREE.CylinderGeometry(r, r * 0.88, h, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.5, roughness: 0.05, emissive: new THREE.Color('#9fd0ff'), emissiveIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false }), false, false);
  shell.renderOrder = 2;
  shell.position.y = h / 2; g.add(shell);
  const bottom = mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.03, 32), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.5 })); bottom.position.y = 0.015; g.add(bottom);
  const milk = mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.86, 1, 32), std('#ffffff', { roughness: 0.35, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.12 }), false, false);
  g.add(milk);
  const rim = mesh(new THREE.TorusGeometry(r, 0.012, 8, 32), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  return { g, setLevel(k) { milk.visible = k > 0.01; const hh = Math.max(0.01, (h - 0.04) * k); milk.scale.y = hh; milk.position.y = 0.03 + hh / 2; } };
}
const glass = makeGlass(); room.add(glass.g);
const glass2 = makeGlass(); room.add(glass2.g);   // 结局: 桌上又一杯 (呼应开头)
// 奶瓶 + 奶流
const bottle = new THREE.Group(); room.add(bottle);
{
  const b = box(0.34, 0.6, 0.34, '#ffffff', 0.08); b.position.y = 0.3; bottle.add(b);
  const lab = box(0.35, 0.22, 0.35, '#7fb6ec', 0.04); lab.position.y = 0.3; bottle.add(lab);
  const neck = mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.16, 16), std('#ffffff')); neck.position.y = 0.68; bottle.add(neck);
  const cap = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16), std('#ff7aa6')); cap.position.y = 0.78; bottle.add(cap);
}
const stream = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 12), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.2 }), false, false); room.add(stream);
// 猫砂盆
const litter = new THREE.Group(); litter.position.set(-2.3, 0, 1.3); room.add(litter);
{
  const sandTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#efe0c2'; g.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? '#dccaa6' : '#fff6e2'; g.fillRect(r() * w, r() * h, 4, 4); } });
  const base = box(1.7, 0.08, 1.5, '#b99ae6', 0.03); base.position.y = 0.04; litter.add(base);
  for (const [w, d, x, z] of [[1.7, 0.1, 0, 0.7], [1.7, 0.1, 0, -0.7], [0.1, 1.5, 0.8, 0], [0.1, 1.5, -0.8, 0]]) { const wl = box(w, 0.4, d, '#b99ae6', 0.04); wl.position.set(x, 0.2, z); litter.add(wl); }
  const sand = mesh(new THREE.PlaneGeometry(1.5, 1.3), std('#ffffff', { map: sandTex }), false, true); sand.rotation.x = -Math.PI / 2; sand.position.y = 0.26; litter.add(sand);
}
// 三只碗 + 聚光灯光柱
const BOWL_X = [-1.35, 0, 1.35], BOWL_COL = ['#ffffff', '#eef6ff', '#fff1d0'], BOWL_RIM = ['#7fb6ec', '#8ed8c0', '#f6b24a'];
const bowls = BOWL_X.map((x, i) => {
  const g = new THREE.Group(); g.position.set(x, 0, 1.1); room.add(g);
  const b = mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.24, 32), std(BOWL_RIM[i])); b.position.y = 0.12; g.add(b);
  const m = mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 32), std(BOWL_COL[i], { emissive: new THREE.Color(BOWL_COL[i]), emissiveIntensity: 0.15 })); m.position.y = 0.22; g.add(m);
  g.userData.milk = m; return g;
});
const beams = BOWL_X.map(x => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.75, 4.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  c.position.set(x, 2.3, 1.1); room.add(c); return c;
});
const beamDisc = BOWL_X.map(x => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0.35, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.01, 1.1); room.add(d); return d; });
// 坐垫 (结局)
const cushion = box(2.0, 0.2, 1.6, '#ffb3c9', 0.1); cushion.position.set(1.0, 0.1, 1.2); room.add(cushion);
// 小乌云 + 雨
const cloud = new THREE.Group(); scene.add(cloud);
const drops = [];
{
  for (const [x, y, s] of [[0, 0, 0.5], [0.4, -0.05, 0.4], [-0.4, -0.05, 0.4], [0.15, 0.2, 0.42]]) { const c = box(s * 1.4, s, s, '#b8b2d8', 0.15); c.position.set(x, y, 0); cloud.add(c); }
  for (let i = 0; i < 10; i++) { const d = box(0.04, 0.16, 0.04, '#8fc6f5', 0.02); cloud.add(d); drops.push(d); }
}
// 放射线背景板 (星星眼特写)
const burst = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g) => {
  g.fillStyle = '#ffe58a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#ffb3cc' : '#fff2b8'; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 400, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
}), transparent: true, depthWrite: false }));
scene.add(burst);

// ------------------------------------------------------------------ 肠道 (微观)
const gut = new THREE.Group(); gut.position.set(0, 50, 0); scene.add(gut);
const GUT_R = 2.2;
{
  const wall = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f59ab4'; g.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 14; g.fillStyle = r() < 0.5 ? '#ffc0d2' : '#ec86a5'; g.beginPath(); g.ellipse(x, y, s, s * 1.3, 0, 0, 7); g.fill(); }
  });
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(4, 10);
  const tube = mesh(new THREE.CylinderGeometry(GUT_R, GUT_R, 60, 40, 1, true), std('#ffffff', { map: wall, side: THREE.BackSide, roughness: 0.55, emissive: new THREE.Color('#7a2850'), emissiveIntensity: 0.25 }), false, false);
  tube.rotation.x = Math.PI / 2; tube.position.z = -26; gut.add(tube);
  for (let i = 0; i < 18; i++) { const ring = mesh(new THREE.TorusGeometry(GUT_R - 0.05, 0.16, 12, 48), std('#ea7c9f', { roughness: 0.5 }), false, false); ring.position.z = 3 - i * 3; gut.add(ring); }
}
function makeLactose() {   // 乳糖 = 葡萄糖 (黄) + 半乳糖 (紫)
  const g = new THREE.Group();
  const hex = (c) => { const m = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 6), std(c, { roughness: 0.4, emissive: new THREE.Color(c), emissiveIntensity: 0.25 }), false, false); m.rotation.x = Math.PI / 2; return m; };
  const a = new THREE.Group(), b = new THREE.Group(); a.add(hex('#ffd25a')); b.add(hex('#b58cff'));
  a.position.x = -0.27; b.position.x = 0.27; g.add(a, b);
  const link = box(0.2, 0.06, 0.06, '#ffffff', 0.02); g.add(link);
  return { g, a, b, link, split(k) { a.position.x = -0.27 - k * 0.6; b.position.x = 0.27 + k * 0.6; a.position.y = 0.15 * k; b.position.y = -0.15 * k; link.visible = k < 0.05; } };
}
function makeScissor() {   // 乳糖酶: 会开合的小剪刀精灵
  const g = new THREE.Group(), blades = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); g.add(piv);
    const bl = box(0.08, 0.5, 0.05, '#4fd1a5', 0.02); bl.position.y = 0.22; piv.add(bl);
    const ring = mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 16), std('#ff8a7a')); ring.position.y = -0.13; piv.add(ring);
    blades.push({ piv, sx });
  }
  const bead = mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#ffffff')); g.add(bead);
  for (const sx of [-1, 1]) { const e = box(0.03, 0.05, 0.02, '#1b1218', 0.01); e.position.set(sx * 0.03, 0.01, 0.075); g.add(e); }
  return { g, set(open) { blades.forEach(b => { b.piv.rotation.z = b.sx * open * 0.45; }); } };
}
const gutMols = [];
{ const r = rng(31); for (let i = 0; i < 9; i++) { const m = makeLactose(); m.g.position.set((r() - 0.5) * 2.4, (r() - 0.5) * 2.0, -2 - i * 1.6); m.g.userData.ph = r() * 10; gut.add(m.g); gutMols.push(m); } }
const bacteria = [];
{ const r = rng(44);
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(); const c = r() < 0.5 ? '#6fd08c' : '#5cc6c0';
    const body = mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 10), std(c, { roughness: 0.5 }), false, false); body.rotation.z = Math.PI / 2; g.add(body);
    for (const sx of [-1, 1]) { const e = box(0.03, 0.04, 0.02, '#1b1218', 0.01); e.position.set(0.12 + sx * 0.04, 0.03, 0.09); g.add(e); }
    g.userData = { m: i % 6, a: r() * 6.28, sp: 1.5 + r() * 2, rr: 0.5 + r() * 0.4 }; gut.add(g); bacteria.push(g);
  } }
const bubbles = [];
{ const mat = new THREE.MeshStandardMaterial({ color: '#e8f7ff', transparent: true, opacity: 0.6, roughness: 0.1, emissive: new THREE.Color('#bfe8ff'), emissiveIntensity: 0.3 });
  const r = rng(55); for (let i = 0; i < 70; i++) { const b = mesh(new THREE.SphereGeometry(1, 16, 12), mat, false, false); b.userData = { x: (r() - 0.5) * 3.2, z: -1 - r() * 9, s: 0.06 + r() * 0.16, t0: r() * 2.6, sp: 0.6 + r() * 0.8 }; gut.add(b); bubbles.push(b); } }

// ------------------------------------------------------------------ 科普台 (紫) / 片尾台 (粉)
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const bars = [1.9, 0.95, 0.4].map((h, i) => { const b = box(0.36, 1, 0.36, ['#4fd1a5', '#f6c453', '#f07a8c'][i], 0.06); b.position.set(0.75 + i * 0.52, 0, 0.3); scene.add(b); b.userData.h = h; return b; });
const enzymes = []; for (let i = 0; i < 8; i++) { const s = makeScissor(); scene.add(s.g); enzymes.push(s); }
const stageMol = makeLactose(); scene.add(stageMol.g);

// ------------------------------------------------------------------ 角色
const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const milkBubble = mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 0.1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 }), false, false); scene.add(milkBubble);
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const goldDust = makeSparkles(70, [3, 3, 3], '#ffd36b', 1.0, 21, 0.5); scene.add(goldDust);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 12); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const hud = sc[5]; if (!hud) return;
  const [v0, v1, state, tag, tagCol] = hud;
  const v = Math.round(lerp(v0, v1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 34, y = 560;
  txt('肚子警报', x, y, 46, '#fff', INK, 8, 'left');
  txt('T U M M Y   A L E R T', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  const numCol = v >= 70 ? '#ff6b7f' : v <= 20 && v1 < v0 ? '#7de0b4' : '#fff';
  txt(String(v), x, y + 112, ns, numCol, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  const bw = 250; ctx.fillStyle = 'rgba(66,38,63,0.6)'; ctx.beginPath(); ctx.roundRect(x, y + 176, bw, 20, 10); ctx.fill();
  ctx.fillStyle = numCol === '#fff' ? '#ffb3cc' : numCol; ctx.beginPath(); ctx.roundRect(x, y + 176, Math.max(20, bw * v / 100), 20, 10); ctx.fill();
  [sc[1] === 'goat' || sc[1] === 'rule' ? GOATD : MILK, state].forEach((l, i) => txt(l, x, y + 232 + i * 42, 32, '#fff', INK, 7, 'left'));
  const blink = tagCol === RED && (lt % 0.5) < 0.25;
  ctx.fillStyle = blink ? '#ff8a9a' : tagCol; ctx.font = `30px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
  ctx.beginPath(); ctx.roundRect(x, y + 316, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 341, 30, '#fff');
}
function drawChapter(sc, lt) {
  const c = sc[2]; if (!c) return;
  const prev = IDX[sc[1]] > 0 ? SCENES[IDX[sc[1]] - 1][2] : 0;
  pill(CHAPTERS[c], W - 150, 120, 36, 'rgba(66,38,63,0.72)', '#fff', prev === c ? 1 : lt);
}
function drawCaption(sc, lt) {
  const cap = sc[3], en = sc[4]; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.dash] + 0.6, end = STARTS[IDX.dive] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 230 + Math.floor(r() * 7) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}
function rumble(x, y, age) {   // 肚子咕噜波纹
  for (let k = 0; k < 3; k++) {
    const u = (age * 1.6 + k / 3) % 1; ctx.strokeStyle = `rgba(255,120,140,${(1 - u) * 0.9})`; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(x, y, 60 + u * 220, 40 + u * 150, 0, 0, 7); ctx.stroke();
  }
}
function speedLines(gt, dir = 1) {
  const r = rng(77); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 250 + r() * 1100, L = 120 + r() * 260, sp = 1800 + r() * 900, ph = r() * 3000;
    const x = ((gt * sp + ph) % (W + L * 2)) - L; ctx.lineWidth = 4 + r() * 6;
    const xx = dir > 0 ? x : W - x; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + dir * L, y); ctx.stroke();
  }
}
function bubble(s, x, y, age) {   // 评论气泡
  if (age < 0) return; const k = back(age / 0.35); const yy = y - age * 30;
  ctx.save(); ctx.translate(x, yy); ctx.scale(k, k);
  ctx.font = `38px ${FONT}`; const w = ctx.measureText(s).width + 50;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -38, w, 76, 30); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, 34); ctx.lineTo(-36, 62); ctx.lineTo(4, 36); ctx.fill();
  txt(s, 0, 2, 38, INK); ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
// 猫后腿站立扒桌沿 (身体后仰, 头保持水平)
const STAND = -1.2;
function catStand(x, z, lt, o = {}) {
  cat.root.position.set(x, 1.14, z); cat.root.rotation.set(STAND, 0, 0);
  cat.update(lt, { pitch: -STAND + (o.pitch || 0), ...o, pitch: -STAND + (o.pitch || 0) });
}
const CAT_Z = -1.05;

function setup(name, lt, dur, gt) {
  const p = lt / dur;
  room.visible = true; gut.visible = false; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  bars.forEach(b => b.visible = false); enzymes.forEach(e => e.g.visible = false); stageMol.g.visible = false;
  hearts.forEach(h => h.visible = false); cloud.visible = false; burst.visible = false; milkBubble.visible = false; goldDust.visible = false;
  bubbles.forEach(b => b.visible = false); bacteria.forEach(b => b.visible = false); gutMols.forEach(m => m.g.scale.setScalar(1.7));
  bottle.visible = false; stream.visible = false; glass2.g.visible = false; litter.visible = true; cushion.visible = false;
  bowls.forEach(b => b.visible = false); beams.forEach(b => b.visible = false); beamDisc.forEach(b => b.visible = false);
  table.visible = true; glass.g.visible = true; glass.g.rotation.set(0, 0, 0); glass.g.position.set(0.1, TABLE_Y, -0.35); glass.setLevel(0.85);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  person.root.position.set(0, 0, 0); person.root.rotation.set(0, 0, 0);
  G.uCool.value = 0; G.uRed.value = 0; G.uWarm.value = 0; G.uVig.value = 0.22;
  camera.fov = 30; hemi.intensity = 1.5; hemi.color.set('#fff6e8'); hemi.groundColor.set('#d9a98c'); sun.intensity = 2.3; camLight.intensity = 0;
  glassMat.map = dayTex; setSky('#79b6f0', '#cfe6fb');
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], noPush = false;
  const tails1 = (lean, amp = 0.14, hz = 1.2) => ({ mode: 'fan', n: 1, a0: 0, a1: 0, lean, amp, hz });
  switch (name) {
    case 'pour': {   // 大特写倒奶 → 上摇, 杯后冒出一双眼睛
      bottle.visible = stream.visible = lt < 1.5;
      const tilt = smooth(lt / 0.4) * (1 - smooth((lt - 1.3) / 0.3));
      bottle.position.set(0.55, TABLE_Y + 0.75, -0.35); bottle.rotation.set(0, 0, 1.9 * tilt);
      glass.setLevel(0.2 + 0.65 * smooth(lt / 1.4));
      stream.scale.set(1, 0.62, 1); stream.position.set(0.12, TABLE_Y + 0.62, -0.35); stream.visible = lt > 0.25 && lt < 1.35;
      const rise = smooth((lt - 0.9) / 0.9);
      catStand(0.05, CAT_Z, gt, { eyes: 'normal', look: 0.3 * Math.sin(gt * 2), lookY: 0.5, drool: 0 });
      cat.root.position.y = lerp(-0.9, 1.14, rise);
      const up = smooth((lt - 0.7) / 1.4);
      camPos = [0.1, lerp(TABLE_Y + 0.35, TABLE_Y + 0.75, up), 1.6]; camTgt = [0.1, lerp(TABLE_Y + 0.2, TABLE_Y + 0.85, up), -0.5]; camera.fov = 50;
      break;
    }
    case 'turn': {   // 中景双人: 主人转身去冰箱, 年糕流口水
      const turn = smooth((lt - 0.3) / 0.7), walk = clamp((lt - 0.9) / 1.3);
      person.root.position.set(lerp(1.7, 2.6, walk), 0, lerp(-0.2, -1.0, walk)); person.root.rotation.y = lerp(-0.6, -2.6, turn);
      person.update(lt, { headYaw: lerp(-0.2, 0.3, turn) });
      bottle.visible = true; bottle.position.set(0.85, TABLE_Y, 0.15); bottle.rotation.set(0, 0, 0);
      catStand(0.05, CAT_Z, gt, { yaw: lerp(-0.5, 0.15, turn) + 0.05 * Math.sin(gt * 3), look: lerp(1, -0.6, turn), drool: smooth((lt - 0.8) / 1.0) });
      camPos = [1.0, 2.4, 9.0]; camTgt = [1.0, 1.6, -0.5]; camera.fov = 42;
      L(() => { const [x, y] = proj(cat.headPivot, [0.5, 1.0, 0.4]); pop('嘿嘿', x + 60, y, 56, PINK, lt - 1.0); });
      break;
    }
    case 'paw': {    // 低机位: 爪子伸进杯子, 舔一口
      const reach = smooth(lt / 0.45) * (1 - smooth((lt - 0.9) / 0.3));
      bottle.visible = true; bottle.position.set(0.85, TABLE_Y, 0.15);
      catStand(0.1, CAT_Z, gt, { yaw: -0.05, pitch: 0.35 * reach - (lt > 1.1 ? 0.15 : 0), look: 0, lookY: 0.8 * reach,
        mouth: lt > 1.1 ? 'tongue' : 'w', eyes: lt > 1.1 ? 'happy' : 'normal' });
      cat.legs[0].rotation.x = lerp(0, -0.9, reach) + (lt > 1.1 ? -1.6 * smooth((lt - 1.1) / 0.25) : 0);
      cat.legs[1].rotation.x = 0;
      camPos = [0.9, TABLE_Y + 0.35, 1.5]; camTgt = [0.1, TABLE_Y + 0.55, -0.6]; camera.fov = 45;
      L(() => { if (lt > 1.15) { pop('吧唧', 820, 640, 76, PINK, lt - 1.15); pop('吧唧', 260, 760, 60, LAV, lt - 1.4); } });
      break;
    }
    case 'star': {   // 脸部大特写: 星星眼 + 放射线
      burst.visible = true; burst.position.set(0.1, 2.4, -2.2); burst.rotation.set(0, 0, gt * 0.6);
      catStand(0.1, CAT_Z, gt, { eyes: 'star', mouth: 'tongue', milk: true, tilt: 0.15 * Math.sin(lt * 5), yaw: 0.1 * Math.sin(lt * 3) });
      cat.ears.forEach(e => { e.rotation.x -= 0.2; e.scale.setScalar(1 + 0.15 * back(lt / 0.4)); });
      table.visible = false; glass.g.visible = false;
      camPos = [0.1, 2.35, 3.0]; camTgt = [0.1, 2.25, -1]; camera.fov = 40;
      goldDust.visible = true; goldDust.position.set(-1.4, 1.0, -0.8);
      L(() => pop('好喝！！', 540, 470, 120, PINK, lt - 0.3));
      break;
    }
    case 'gulp': {   // 埋头狂喝, 杯子见底, 奶胡子
      cat.ears.forEach(e => e.scale.setScalar(1));
      glass.setLevel(lerp(0.85, 0.02, smooth(lt / 1.9)));
      glass.g.rotation.x = -0.35 - 0.05 * Math.sin(gt * 10); glass.g.position.set(0.1, TABLE_Y, -0.45);
      catStand(0.1, CAT_Z, gt, { pitch: 0.45 + 0.08 * Math.sin(gt * 10), eyes: 'happy', mouth: 'tongue', milk: lt > 0.6, tails: tails1(0.0, 0.5, 3) });
      camPos = [-1.4, 2.0, 3.2]; camTgt = [0.1, 1.7, -0.6]; camera.fov = 42;
      L(() => { pop('咕嘟', 760, 560, 64, SKY, lt - 0.2); pop('咕嘟', 300, 700, 56, SKY, lt - 0.8); pop('咕嘟！', 700, 860, 72, SKY, lt - 1.4); });
      break;
    }
    case 'growl': {  // 音乐骤停, 肚子咕噜, 冷色
      glass.setLevel(0); glass.g.position.set(0.1, TABLE_Y, -0.35);
      G.uCool.value = smooth(lt / 0.5) * 0.8;
      catStand(0.1, CAT_Z, gt, { eyes: 'dot', mouth: lt > 0.9 ? 'wave' : 'flat', milk: true, ears: smooth((lt - 0.8) / 0.4), sweat: lt > 1.0, yaw: lt > 0.6 ? 0.25 * Math.sin(lt * 14) * clamp(1.6 - lt) : 0 });
      camPos = [0.5, 1.9, 3.6]; camTgt = [0.1, 1.55, -0.8]; camera.fov = 42;
      L(() => { if (lt > 0.35) { const [x, y] = proj(cat.bodyPivot, [0, 0.47, -0.3]); rumble(x, y, lt); } });
      L(() => pop('咕噜噜~', 560, 620, 100, '#c05a7e', lt - 0.4));
      L(() => pop('？', 820, 470, 120, LAV, lt - 0.9));
      break;
    }
    case 'dash': {   // 夹尾巴冲向猫砂盆
      G.uCool.value = 0.6;
      const k = smooth(lt / 1.8);
      cat.root.position.set(lerp(0.6, -1.9, k), 0, lerp(0.8, 1.3, k)); cat.root.rotation.y = -Math.PI / 2 + 0.3;
      cat.update(gt * 1.6, { walk: k < 1 ? 1.4 : 0, hop: 0.6, ears: 1, eyes: 'x', mouth: 'wave', sweat: true, tails: tails1(-2.6, 0.05), yaw: 0.95 });
      camPos = [lerp(1.0, -1.2, k), 2.0, 8.6]; camTgt = [lerp(0.2, -1.8, k), 0.9, 1.0]; camera.fov = 42;
      L(() => speedLines(gt, 1));
      L(() => pop('冲！！', 600, 520, 130, RED, lt - 0.15));
      break;
    }
    case 'litter': { // 猫砂盆里 >< 脸
      G.uCool.value = 0.45;
      cat.root.position.set(-2.3 + 0.025 * Math.sin(gt * 40), 0.22, 1.25); cat.root.rotation.set(-0.35, 0.25, 0);
      cat.update(gt, { pitch: 0.35, eyes: 'x', mouth: 'wave', sweat: true, ears: 1, tails: tails1(-2.3, 0.04), tilt: 0.12 * Math.sin(lt * 3) });
      camPos = [-1.5, 2.3, 7.6]; camTgt = [-2.2, 1.0, 1.2]; camera.fov = 42;
      L(() => { const [x, y] = proj(cat.bodyPivot, [0, 0.47, -0.3]); rumble(x, y, lt); });
      L(() => pop('呜……', 790, 640, 80, LAV, lt - 0.5));
      break;
    }
    case 'dive': {   // 冲进空杯底 → 白 → 肠道隧道 (匹配剪辑)
      noPush = true;
      if (lt < 1.3) {
        glass.setLevel(0.06); glass.g.position.set(0, TABLE_Y, 0);
        const k = smooth(lt / 1.3) ** 1.6;
        camPos = [0, lerp(TABLE_Y + 1.6, TABLE_Y + 0.12, k), lerp(1.4, 0.0, k)]; camTgt = [0, TABLE_Y, 0]; camera.fov = lerp(45, 70, k);
      } else {
        room.visible = false; gut.visible = true; camLight.intensity = 6;
        hemi.color.set('#ffd6e4'); hemi.groundColor.set('#c25a86'); hemi.intensity = 1.2; sun.intensity = 0;
        const k = (lt - 1.3);
        camPos = [0, 50, 6 - k * 2.0]; camTgt = [0, 50, -6 - k * 2.0]; camera.fov = 70;
        L(() => pop('为什么会这样？', 540, 700, 92, '#ffe14a', lt - 1.6));
      }
      break;
    }
    case 'lost':
    case 'ferment': {
      room.visible = false; gut.visible = true; camLight.intensity = 6; noPush = name === 'lost';
      hemi.color.set('#ffd6e4'); hemi.groundColor.set('#c25a86'); hemi.intensity = 1.2; sun.intensity = 0;
      const fer = name === 'ferment';
      const z0 = fer ? -1.0 - lt * 0.4 : 3.4 - lt * 1.4;
      camPos = [0.3 * Math.sin(lt * 0.8), 50 + 0.2 * Math.sin(lt * 1.1), z0 + 4]; camTgt = [0, 50, z0 - 4]; camera.fov = 62;
      const inflate = fer ? 1 + 0.28 * smooth((lt - 0.8) / 2.0) + 0.04 * Math.sin(gt * 9) : 1;
      gut.scale.set(inflate, inflate, 1);
      gutMols.forEach((m, i) => {
        const ph = m.g.userData.ph;
        m.g.rotation.set(0.4 * Math.sin(gt * 0.7 + ph), gt * 0.6 + ph, 0.5 * Math.sin(gt + ph));
        m.g.position.y = (fer ? 0 : 0.3 * Math.sin(gt * 0.9 + ph)) + ((i * 37) % 10 - 5) * 0.18;
        m.split(0);
      });
      bacteria.forEach(b => {
        b.visible = fer; if (!fer) return;
        const u = b.userData, m = gutMols[u.m + 1].g, rr = lerp(2.2, u.rr, smooth(lt / 1.2));
        const a = u.a + gt * u.sp;
        b.position.set(m.position.x + rr * Math.cos(a), m.position.y + rr * Math.sin(a) * 0.7, m.position.z + 0.3 * Math.sin(a * 2));
        b.rotation.z = a + Math.PI / 2 + 0.3 * Math.sin(gt * 12);
      });
      bubbles.forEach((b, i) => {
        const u = b.userData, on = fer && lt > u.t0 * 0.9;
        b.visible = on; if (!on) return;
        const age = lt - u.t0 * 0.9, y = -1.4 + ((age * u.sp) % 3.2);
        b.position.set(u.x + 0.1 * Math.sin(age * 5 + i), y, u.z); b.scale.setScalar(u.s * (0.6 + 0.4 * clamp(age)));
      });
      if (fer) {
        L(() => { const [x, y] = projW([gutMols[2].g.position.x, 50 + gutMols[2].g.position.y + 0.6, gutMols[2].g.position.z]); pill('细菌发酵', x, y, 40, MINT, '#fff', lt - 0.4); });
        L(() => pill('产气 → 胀气', 300, 1220, 42, SKY, '#fff', lt - 1.5));
        L(() => pill('把水拉进肠道 → 腹泻', 680, 1320, 42, PINK, '#fff', lt - 2.2));
        L(() => pop('啵', 820, 520, 70, SKY, lt - 1.2)); L(() => pop('啵啵', 230, 620, 70, SKY, lt - 1.8));
      } else {
        L(() => { const m = gutMols[1].g; const [x, y] = projW([m.position.x, 50 + m.position.y + 0.55, m.position.z]); pill('乳糖', x, y, 42, '#f6a93a', '#fff', lt - 0.3); });
        [0, 2, 3].forEach((j, k) => L(() => { const m = gutMols[j].g; const [x, y] = projW([m.position.x, 50 + m.position.y + 0.5, m.position.z]); pop('？', x, y, 80 + 10 * k, '#ffffff', lt - 0.9 - k * 0.3); }));
        L(() => {
          if (lt < 1.6) return; const a = back((lt - 1.6) / 0.4);
          ctx.save(); ctx.translate(540, 470); ctx.scale(a, a);
          ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(-400, -70, 800, 140, 40); ctx.fill();
          ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.roundRect(-370, -40, 80, 80, 14); ctx.fill();
          ctx.fillStyle = '#b58cff'; ctx.beginPath(); ctx.roundRect(-280, -40, 80, 80, 14); ctx.fill();
          txt('乳糖 = 葡萄糖 + 半乳糖', 90, 2, 48, INK);
          ctx.restore();
        });
        L(() => pill('没有乳糖酶，剪不开 → 迷路', 540, 1250, 42, LAV, '#fff', lt - 2.3));
      }
      break;
    }
    case 'grow': {   // 紫色科普台: 小奶猫长大, 乳糖酶变少
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      const g = smooth((lt - 1.2) / 2.2);
      cat.root.position.set(-0.75, 0, 0.3); cat.root.rotation.y = 0.45; cat.root.scale.setScalar(lerp(0.42, 0.82, g));
      cat.update(gt, { hop: g < 0.05 ? 0.5 : 0, eyes: lt < 1.2 ? 'happy' : 'normal', yaw: 0.3 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 2) });
      // 开头: 一只乳糖酶剪开一个乳糖
      stageMol.g.visible = lt < 1.6; stageMol.g.position.set(-0.3, 1.9, 1.0); stageMol.g.rotation.set(0, 0, 0); stageMol.g.scale.setScalar(0.9);
      stageMol.split(smooth((lt - 0.75) / 0.4));
      const nOn = Math.round(lerp(8, 1, g));
      enzymes.forEach((e, i) => {
        e.g.visible = i < nOn; const a = i / 8 * Math.PI * 2 + gt * 0.8, rr = 1.0;
        e.g.position.set(-0.75 + rr * Math.cos(a), 1.1 + 0.3 * Math.sin(a * 2 + gt), 0.3 + rr * Math.sin(a) * 0.6);
        e.g.rotation.set(0, 0, 0.3 * Math.sin(gt * 3 + i)); e.g.scale.setScalar(0.6);
        e.set(0.5 + 0.5 * Math.sin(gt * 9 + i));
      });
      if (lt < 1.2) { const e = enzymes[0]; e.g.position.set(-0.3, 1.95, 1.08); e.g.scale.setScalar(0.9); e.g.rotation.set(0, 0, Math.PI / 2); e.set(lt < 0.75 ? 1 : 0); }
      bars.forEach((b, i) => { const on = clamp((lt - 0.4 - i * 0.9) / 0.5); b.visible = on > 0; const h = b.userData.h * back(on); b.scale.y = Math.max(0.01, h); b.position.y = h / 2; });
      camPos = [0.25, 2.2, 10.0]; camTgt = [0.25, 1.15, 0]; camera.fov = 38;
      L(() => { ['出生', '断奶', '成年'].forEach((s, i) => { const [x, y] = proj(bars[i], [0, 0, 0.3]); if (bars[i].visible) txt(s, x, projW([0, -0.05, 0.5])[1] + 30, 34, '#fff', INK, 7); }); });
      L(() => { const [x] = proj(bars[1]); pill('乳糖酶', x, 700, 44, MINT, '#fff', lt - 0.4); });
      L(() => { if (lt < 1.6) { const [x, y] = proj(stageMol.g, [0, 0.5, 0]); pop('咔嚓', x, y - 40, 60, MINT, lt - 0.75); } });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.4, 0]); pill(lt < 1.6 ? '小奶猫' : lt < 2.6 ? '断奶' : '成年猫', x, y, 38, '#ffffff', INK, lt - (lt < 1.6 ? 0.2 : lt < 2.6 ? 1.6 : 2.6)); });
      break;
    }
    case 'flop': {   // 蔫了: 趴地上, 空杯倒着, 头顶小乌云
      cat.root.position.set(0.2, 0.0, 1.1); cat.root.rotation.set(0, 0.35, 0);
      cat.update(gt, { eyes: 'half', mouth: 'flat', ears: 1, pitch: 0.25, tilt: 0.25, tails: tails1(-1.5, 0.03, 0.5) });
      cat.bodyPivot.scale.set(1.05, 0.72, 1.05);
      cat.legs.forEach(l => { l.rotation.x = -1.4; });
      glass.g.position.set(1.3, 0.17, 1.6); glass.g.rotation.set(0, 0.6, Math.PI / 2); glass.setLevel(0);
      cloud.visible = true; cloud.position.set(0.25, 2.7 + 0.08 * Math.sin(gt * 2), 1.2);
      drops.forEach((d, i) => { const u = (gt * 1.6 + i * 0.37) % 1; d.position.set(-0.5 + (i % 5) * 0.25, -0.3 - u * 1.4, (i % 2) * 0.2 - 0.1); d.visible = u < 0.9; });
      camPos = [0.6, 2.6, 8.4]; camTgt = [0.5, 1.5, 1.0]; camera.fov = 42;
      G.uCool.value = 0.25;
      break;
    }
    case 'three':
    case 'sniff1':
    case 'sniff2':
    case 'goat':
    case 'rule': {
      table.position.z = -2.0; glass.g.visible = false;
      bowls.forEach((b, i) => { b.visible = true; b.position.y = name === 'three' ? (1 - bounce(clamp((lt - 0.3 - i * 0.35) / 0.6))) * 2.5 : 0; });
      const stageLight = name !== 'rule';
      hemi.intensity = stageLight ? 0.75 : 1.5; sun.intensity = stageLight ? 1.0 : 2.3;
      beams.forEach((b, i) => { const on = name === 'three' ? clamp((lt - 0.2 - i * 0.35) / 0.2) : name === 'sniff1' ? (i === 0) : name === 'sniff2' ? (i === 1) : name === 'goat' ? (i === 2) : 0; beamDisc[i].visible = on > 0; b.visible = on > 0 && name === 'three'; b.material.opacity = 0.2 * on; beamDisc[i].material.opacity = 0.4 * on; });
      const BZ = 1.1, catZ = BZ - 1.5;
      if (name === 'three') {
        person.root.position.set(2.4, 0, 0.0); person.root.rotation.y = -0.5; person.update(lt, { hold: lt < 0.6, wave: lt > 1.4 });
        cat.root.position.set(-0.2, 0, -0.7); cat.root.rotation.y = 0.1;
        cat.update(gt, { yaw: 0.5 * Math.sin(lt * 2.2), look: Math.sin(lt * 2.2), lookY: 0.6, ears: 0.3, tails: tails1(-0.8, 0.1) });
        camPos = [0.3, 2.8, 10.0]; camTgt = [0.3, 1.0, 0.4]; camera.fov = 44;
        L(() => ['牛奶', '舒化奶', '羊奶'].forEach((s, i) => { const [x, y] = proj(bowls[i], [0, 0.75, 0]); pill(s, x, y, 40, [SKY, MINT, GOLD][i], '#fff', lt - 0.6 - i * 0.35); }));
      } else if (name === 'sniff1') {   // 牛奶: 闪回, 往后缩
        const back_ = smooth((lt - 0.55) / 0.3);
        cat.root.position.set(BOWL_X[0], 0, catZ - back_ * 0.5); cat.root.rotation.y = 0;
        cat.update(gt, { pitch: lerp(0.45, -0.1, back_), eyes: lt > 0.55 ? 'x' : 'normal', ears: back_, mouth: lt > 0.55 ? 'wave' : 'w', sweat: lt > 0.6, tails: tails1(-2.0, 0.05) });
        G.uRed.value = lt > 0.5 && lt < 0.9 ? 0.55 * (1 - (lt - 0.5) / 0.4) : 0;
        camPos = [BOWL_X[0] + 2.6, 1.9, BZ + 3.6]; camTgt = [BOWL_X[0], 0.75, BZ - 0.9]; camera.fov = 42;
        L(() => pop('✗', 780, 560, 220, RED, lt - 0.55));
        L(() => { const [x, y] = proj(bowls[0], [0, 0.6, 0]); pill('含乳糖', x, y, 40, RED, '#fff', lt - 0.7); });
      } else if (name === 'sniff2') {
        cat.root.position.set(BOWL_X[1], 0, catZ); cat.root.rotation.y = 0;
        cat.update(gt, { pitch: lt < 0.7 ? 0.45 : 0.45 * Math.abs(Math.cos((lt - 0.7) * 9)), eyes: lt > 0.7 ? 'happy' : 'normal', tails: tails1(-0.4, 0.15) });
        camPos = [BOWL_X[1] - 2.4, 1.9, BZ + 3.6]; camTgt = [BOWL_X[1], 0.75, BZ - 0.9]; camera.fov = 42;
        L(() => pop('✓', 800, 560, 200, MINT, lt - 0.7));
        L(() => { const [x, y] = proj(bowls[1], [0, 0.6, 0]); pill('零乳糖', x, y, 40, MINT, '#fff', lt - 0.8); });
      } else {   // goat / rule: 舔羊奶, 星星眼, 抱着碗喝, 尾巴翘高
        const rule = name === 'rule';
        cat.root.position.set(BOWL_X[2], 0, catZ); cat.root.rotation.y = 0;
        const lick = 0.5 + 0.06 * Math.sin(gt * 10);
        cat.update(gt, { pitch: rule ? lick : (lt < 0.8 ? lick : -0.05), eyes: rule ? 'happy' : (lt < 0.8 ? 'normal' : 'star'), mouth: 'tongue', milk: rule || lt > 0.8,
          tails: tails1(0.25, 0.25, 2.2), hop: !rule && lt > 0.8 ? 0.4 : 0 });
        goldDust.visible = !rule; goldDust.position.set(BOWL_X[2] - 1.5, 0.2, catZ - 1.0);
        bowls[2].userData.milk.scale.setScalar(rule ? lerp(1, 0.35, p) : 1);
        if (!rule) { camPos = [BOWL_X[2] - 0.6, 1.9, BZ + 2.9]; camTgt = [BOWL_X[2], 0.95, catZ]; camera.fov = 42; }
        else { camPos = [BOWL_X[2] - 1.6, 1.9, BZ + 4.0]; camTgt = [BOWL_X[2] - 0.2, 0.8, catZ]; camera.fov = 40;
          hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(BOWL_X[2] + Math.sin(i * 2.1) * 1.4, 0.5 + u * 3, catZ + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); }); }
        if (!rule) {
          L(() => pill('宠物专用 · 低乳糖羊奶', 560, 1290, 42, GOLD, '#fff', lt - 1.0));
          L(() => pop('哇！', 800, 520, 120, GOLD, lt - 0.85));
        } else {
          L(() => {
            if (lt < 0.5) return; const a = back((lt - 0.5) / 0.45);
            ctx.save(); ctx.translate(540, 330); ctx.scale(a, a);
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -120, 840, 240, 40); ctx.fill();
            ctx.strokeStyle = MINT; ctx.lineWidth = 10; ctx.stroke();
            txt('养猫小原则', 0, -60, 46, MINT); txt('乳糖越少，肚子越安心', 0, 20, 64, INK);
            txt('普通羊奶也含乳糖，要选标注低乳糖/零乳糖的', 0, 84, 28, '#8a6a86');
            ctx.restore();
          });
          L(() => pill('小贴士：当零食少量喝，不能代替水', 540, 1270, 38, SKY, '#fff', lt - 2.2));
          L(() => pop('尾巴翘得老高！', 760, 1000, 54, PINK, lt - 1.4));
        }
      }
      break;
    }
    case 'burp': {   // 大特写: 奶嗝, 奶泡泡
      table.position.z = -2.0;
      bowls.forEach(b => b.visible = true); bowls[2].userData.milk.scale.setScalar(0.05);
      cat.root.position.set(BOWL_X[2], 0, -0.4); cat.root.rotation.y = -0.15;
      const b = lt > 0.8 && lt < 1.1;
      cat.update(gt, { pitch: lt > 0.7 ? -0.25 : 0.1, mouth: lt > 0.75 && lt < 2.0 ? 'o' : 'w', eyes: lt > 0.75 ? 'happy' : 'normal', milk: true, tails: tails1(0.25, 0.25, 2.2), tilt: b ? 0.1 : 0 });
      const grow = smooth((lt - 0.85) / 0.9);
      milkBubble.visible = lt > 0.85 && lt < 1.85;
      cat.root.updateMatrixWorld(true); const mp = cat.headPivot.localToWorld(new THREE.Vector3(0.12, 0.12, 0.62));
      milkBubble.position.set(mp.x + grow * 0.2, mp.y - 0.05 + grow * 0.1, mp.z + 0.05 + grow * 0.25); milkBubble.scale.setScalar(0.04 + grow * 0.22);
      camPos = [BOWL_X[2] - 0.1, 1.9, 4.4]; camTgt = [BOWL_X[2] - 0.1, 1.35, -0.4]; camera.fov = 40;
      L(() => pop('嗝~', 760, 560, 130, '#c05a7e', lt - 0.8));
      L(() => pop('啵！', 540, 620, 90, SKY, lt - 1.85));
      break;
    }
    case 'lap':
    case 'ask': {    // 夕阳暖光: 窝在主人腿上揉肚子; 桌上又一杯牛奶, 年糕扭头不看
      const ask = name === 'ask';
      glassMat.map = sunsetTex; setSky('#f58fae', '#ffd28c'); hemi.color.set('#ffe0c8'); sun.color.set('#ffc890'); G.uWarm.value = 0.8;
      table.position.set(-1.7, 0, -1.0); glass.g.visible = false; glass2.g.visible = true; glass2.g.position.set(-1.4, TABLE_Y, -0.6); glass2.setLevel(0.85);
      litter.visible = false; cushion.visible = true;
      person.root.position.set(1.0, 0, 0.6); person.root.rotation.y = -0.25;
      person.update(lt, { sit: true, rub: true, headYaw: -0.2 });
      person.headG.rotation.x = 0.25;
      const look = ask ? 0 : smooth((lt - 0.8) / 0.4) * (1 - smooth((lt - 1.9) / 0.3));
      cat.root.position.set(1.15, 0.36, 1.45); cat.root.rotation.set(0, -Math.PI / 2 + 0.25, 0); cat.root.scale.setScalar(0.6);
      cat.update(gt, { eyes: ask ? 'happy' : look > 0.5 ? 'normal' : 'happy', yaw: lerp(1.0, -0.55, look) + (!ask && lt > 2.2 ? 0.15 * Math.sin((lt - 2.2) * 6) * clamp(3 - lt) : 0),
        tilt: 0.12, mouth: !ask && lt > 2.0 && lt < 3.2 ? 'flat' : 'w', tails: tails1(-0.2, 0.08, 0.6) });
      cat.legs.forEach(l => { l.rotation.x = -1.3; });
      cat.bodyPivot.scale.set(1.04, 0.8, 1.04);
      hearts.forEach((h, i) => { h.visible = ask || lt > 2.6; const u = (lt * 0.35 + i / 14) % 1; h.position.set(0.9 + Math.sin(i * 2.1) * 1.4, 1 + u * 3.2, 1.2 + Math.cos(i) * 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      if (!ask) {
        camPos = [0.0, 2.6, 7.4]; camTgt = [0.3, 1.2, 0.4]; camera.fov = 40;
        L(() => { const [x, y] = proj(glass2.g, [0, 0.7, 0]); pill('又一杯牛奶', Math.max(190, x), y, 36, SKY, '#fff', look > 0.2 ? lt - 0.9 : -1); });
        L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); pop('哼，不喝了', Math.min(860, x), y, 58, PINK, lt - 2.1); });
        L(() => pop('呼噜噜~', 780, 600, 56, '#c05a7e', lt - 3.2));
      } else {
        camPos = [0.6, 2.2, 6.4]; camTgt = [0.85, 1.35, 1.0]; camera.fov = 40;
        L(() => { bubble('我家猫喝过！', 300, 520, lt - 0.6); bubble('难怪它拉肚子…', 760, 420, lt - 1.2); bubble('学到了', 820, 640, lt - 1.8); });
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.8); cat.root.rotation.y = 0.25 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.5, eyes: 'happy', yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), tails: tails1(0.25, 0.3, 2) });
      cat.legs[1].rotation.x = -2.4 + 0.4 * Math.sin(lt * 9);
      camPos = [0, 1.9, 8.2]; camTgt = [0, 2.2, 0];
      break;
    }
  }
  if (!['three', 'sniff1', 'sniff2', 'goat', 'rule', 'burp', 'lap', 'ask'].includes(name)) table.position.set(0, 0, 0);
  if (!['lap', 'ask'].includes(name)) sun.color.set('#fff0d8');
  if (name !== 'ferment') gut.scale.set(1, 1, 1);
  const off = SCENES[IDX[name]][5] ? 120 : 0;
  if (off) camera.setViewOffset(W, H, -off, 0, W, H); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  return { camPos, camTgt, noPush };
}

const SHAKE = { growl: 0.015, dash: 0.03, litter: 0.025, ferment: 0.02, sniff1: 0.01 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, noPush } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = noPush ? 1 : 1 - 0.05 * (lt / dur) - 0.12 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) * (name === 'growl' ? clamp((lt - 0.35) * 3) : 1);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = noPush ? 0.02 : 0.06 * dir.length() / 6;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53) * 4; pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47) * 4;
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  camLight.position.copy(camera.position);
  for (const s of [sparkRoom, petals, goldDust]) s.material.uniforms.uTime.value = gt;
  sparkRoom.visible = petals.visible = room.visible || stage.visible;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'pour') {   // 标题: 不做静止片头, 直接压在倒奶画面上
    const a = back((lt - 0.5) / 0.5);
    if (lt > 0.5) {
      ctx.save(); ctx.translate(540, 1420); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 40); ctx.fill();
      txt('猫到底能不能', 0, -70, 70, INK); txt('喝牛奶？', 0, 30, 100, '#ee7a3c');
      ctx.restore();
      pill('90% 的人都搞错了', 540, 1660, 52, RED, '#fff', lt - 1.1);
    }
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('猫爱喝 ≠ 猫能喝', 540, 540, 76, '#ffffff', '#c23f74', 12);
    txt('关注我', 540, 680, 64, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 0.6) / 0.4);
    txt('每天一个养猫冷知识 ♥', 540, 790, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawChapter(sc, lt);
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (name === 'dash' || name === 'litter') { /* 高潮: 弹幕 */ }
  // 转场: 换章节 = 强白闪 + 叮; 同章节内 = 轻闪
  if (i > 0) {
    const strong = SCENES[i - 1][2] !== sc[2] || name === 'growl';
    const fl = strong ? 0.15 : 0.08, al = strong ? 0.75 : 0.3;
    if (lt < fl) { ctx.fillStyle = `rgba(255,255,255,${al * (1 - lt / fl)})`; ctx.fillRect(0, 0, W, H); }
  }
  if (name === 'dive' && lt > 1.05 && lt < 1.6) { const k = 1 - Math.abs(lt - 1.3) / 0.27; ctx.fillStyle = `rgba(255,255,255,${clamp(k * 1.3)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.STARTS = STARTS; window.SCENES = SCENES;
window.READY = true;
