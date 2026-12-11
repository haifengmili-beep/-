// 《假如你家猫每分钟踩你一下》3D 重制版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 分镜见 ../剧本分镜.md: 每段 5~7 秒、一段只讲一件事, 镜头按 全景 → 特写 → 反应 来切.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, CAT, fishTex, speckTex } from './lib.js';
import { makeGirl, makeCherry, patTex } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
const TL = await (await fetch('../timeline.json')).json();

// ------------------------------------------------------------------ 时间线 (时长/踩奶频率在 timeline.json, 配乐共用)
const TEXT = {
  title: ['', ''],
  min1: ['第1分钟：它在你肚子上踩了一下\n软软的，像肉垫按摩', 'Minute 1: one soft press on your belly. A paw-pad massage.'],
  min10: ['第10分钟 = 10下\n左一下，右一下，节奏比闹钟还准', 'Minute 10: left, right — steadier than your alarm clock.'],
  hour: ['1小时 = 60下\n它眯着眼，还打起了呼噜', '1 hour = 60 presses. Eyes half closed, purring away.'],
  day: ['1天 = 1440下\n踩得开心，爪子会一伸一缩', '1 day = 1,440 presses. When it is happy, the claws flex in and out.'],
  week: ['1周 = 10,080下\n它给自己发了张“上岗证”', '1 week = 10,080 presses. It has certified itself.'],
  year: ['1年 = 525,600下\n你成了它专属的“面团”', '1 year = 525,600 presses. You are its personal dough now.'],
  kitten: ['踩奶，是小猫吃奶时学会的\n踩踩妈妈的肚子，奶水流得更顺', 'Kneading starts in kittenhood: pressing mom\'s belly helps the milk flow.'],
  paw: ['爪垫之间有气味腺\n踩你，也是在你身上留下它的味道', 'Scent glands between the paw pads leave its smell on you.'],
  tips: ['被踩疼了，别推开它\n垫条厚毯子，常给它剪指甲', 'If it hurts, don\'t push it away. Add a thick blanket and trim the claws.'],
  night: ['它每踩你一下\n都是在说：在你身边，我很安心', 'Every press says: next to you, I feel safe.'],
  end: ['', ''],
};
// HUD: [标题, 数字起, 数字止, 第一行, 第二行, 红标签]
const HUDS = {
  min1: ['被踩次数', 0, 1, '时间：第 1 分钟', '主人：被踩醒', '+1 踩'],
  min10: ['被踩次数', 1, 10, '时间：第 10 分钟', '主人：数不过来', '+1 踩'],
  hour: ['被踩次数', 10, 60, '时间：第 1 小时', '主人：成了面团', '+1 踩'],
  day: ['被踩次数', 60, 1440, '时间：第 1 天', '主人：有点疼', '+1 踩'],
  week: ['被踩次数', 1440, 10080, '时间：第 1 周', '主人：习惯了', '持证上岗'],
  year: ['被踩次数', 10080, 525600, '时间：第 1 年', '主人：满身爪印', '面团认证'],
  night: ['安心值', -1, -1, '时间：今晚', '猫：好安心', '最安心'],
};
const SCENES = TL.scenes.map(([name, dur, hz]) => ({ name, dur, hz }));
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.dur; } }
const DANMAKU = ['原来这就是踩奶', '我家猫天天踩', '揉面团师傅上线', '爪子是真的疼', '被踩成面团了', '每天被踩醒',
  '踩奶yyds', '呼噜声好治愈', '我也想被踩', '+1', '猫：今天也在上班', '面团本团', '人形面团', '持证踩奶师'];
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
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.14, 0.4, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb36b', 0, 9, 1.4); lampLight.position.set(-2.95, 1.95, -1.4); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室: 床(纵向, 适合竖屏) + 床头柜台灯 + 窗 + 日历
const room = new THREE.Group(); scene.add(room);
const MATTRESS = 0.85, HEAD_Z = -3.2, FOOT_Z = 1.0;
let glassMat, curtains = [], calTex, blanketTop;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallTex = canvasTex(512, 512, (g, w, h) => {   // 粉色墙 + 浅色小圆点
    g.fillStyle = '#f2a7c3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.28)';
    for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 32; x < w; x += 64) { g.beginPath(); g.arc(x + 16, y + 16, 6, 0, 7); g.fill(); }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(6, 3.4);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#ffffff', { map: wallTex }), false, true); backW.position.set(0, 4.5, -3.6); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 2.0); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.6, 4.5, 2.0); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const WX = 1.75, WY = 2.75;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.6), glassMat); glass.position.set(WX, WY, -3.58); room.add(glass);
  for (const [w, h, x, y] of [[1.95, 0.14, WX, WY + 0.85], [1.95, 0.14, WX, WY - 0.85], [0.14, 1.8, WX - 0.92, WY], [0.14, 1.8, WX + 0.92, WY], [0.08, 1.6, WX, WY]]) {
    const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.53); room.add(f);
  }
  for (const sx of [-1, 1]) {   // 窗帘: 上端固定, 轻轻摆
    const piv = new THREE.Group(); piv.position.set(WX + sx * 1.15, WY + 1.05, -3.45); room.add(piv);
    const c = box(0.4, 2.3, 0.08, '#fff3c4', 0.04); c.position.y = -1.15; piv.add(c); curtains.push(piv);
  }
  // 床 (床头靠墙, 床尾朝镜头)
  const L_ = FOOT_Z - HEAD_Z, CZ = (FOOT_Z + HEAD_Z) / 2;
  const frame = box(2.5, 0.5, L_ + 0.1, '#f6f0fb', 0.08); frame.position.set(0, 0.3, CZ); room.add(frame);
  const matt = box(2.35, 0.3, L_, '#ffffff', 0.12); matt.position.set(0, MATTRESS - 0.15, CZ); room.add(matt);
  const sheet = box(2.37, 0.06, L_ + 0.02, '#ffd6e4', 0.03); sheet.position.set(0, MATTRESS - 0.02, CZ); room.add(sheet);
  const head = box(2.7, 1.9, 0.22, '#c9a9f0', 0.1); head.position.set(0, 0.95, HEAD_Z - 0.15); room.add(head);
  const foot = box(2.7, 0.95, 0.2, '#c9a9f0', 0.1); foot.position.set(0, 0.48, FOOT_Z + 0.12); room.add(foot);
  const pillow = box(1.5, 0.26, 0.8, '#ffffff', 0.13); pillow.position.set(0, MATTRESS + 0.08, HEAD_Z + 0.5); room.add(pillow);
  // 被子 (浅蓝 + 白色小爱心), 盖到她的腰
  const quilt = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a8c6f6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let y = 64; y < h; y += 128) for (let x = 64; x < w; x += 128) { g.save(); g.translate(x, y); g.scale(0.22, 0.22); g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-70, 0, -40, -60, 0, -25); g.bezierCurveTo(40, -60, 70, 0, 0, 50); g.fill(); g.restore(); }
  });
  quilt.wrapS = quilt.wrapT = THREE.RepeatWrapping; quilt.repeat.set(2, 2);
  const BL0 = -1.5;
  const bl = box(2.45, 0.42, FOOT_Z - BL0 + 0.05, std('#ffffff', { map: quilt }), 0.16); bl.position.set(0, MATTRESS + 0.12, (FOOT_Z + BL0) / 2); room.add(bl);
  blanketTop = MATTRESS + 0.33;
  // 床头柜 + 台灯
  const ns = box(0.8, 0.85, 0.8, '#f3c98b', 0.06); ns.position.set(-1.85, 0.43, HEAD_Z + 0.2); room.add(ns);
  const lampBase = box(0.14, 0.55, 0.14, '#ffffff', 0.04); lampBase.position.set(-1.85, 1.12, HEAD_Z + 0.2); room.add(lampBase);
  const shade = mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.38, 6), std('#fff1c9', { emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0.2 }));
  shade.position.set(-1.85, 1.55, HEAD_Z + 0.2); room.add(shade); room.userData.shade = shade;
  // 墙上日历 (高潮段翻页)
  calTex = canvasTex(256, 300, () => {});
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.82), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.8 }));
  cal.position.set(-1.6, 2.75, -3.57); room.add(cal);
  // 地毯 + 绿植
  const rug = mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(1.9, 0.015, 1.8); room.add(rug);
  const pot = box(0.45, 0.45, 0.45, '#ec8a74', 0.06); pot.position.set(2.9, 0.23, -2.9); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.12, 0.75, 0.12, '#5aae73', 0.04); l.position.set(2.78 + i * 0.05, 0.8, -2.9); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
}
function drawCal(month) {
  const g = calTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 300);
  g.fillStyle = '#e8588a'; g.fillRect(0, 0, 256, 70);
  g.fillStyle = '#fff'; g.font = `40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('日 历', 128, 38);
  g.fillStyle = INK; g.font = `120px ${FONT}`; g.fillText(String(month), 128, 175); g.font = `40px ${FONT}`; g.fillText('月', 128, 262);
  calTex.needsUpdate = true;
}
// 爪印贴图 + 被子上的爪印 (高潮段越积越多)
const pawPrintTex = canvasTex(128, 128, (g) => {
  g.fillStyle = '#ee6f9c';
  g.beginPath(); g.ellipse(64, 80, 30, 24, 0, 0, 7); g.fill();
  for (const [x, y] of [[30, 44], [52, 30], [76, 30], [98, 44]]) { g.beginPath(); g.ellipse(x, y, 11, 14, 0, 0, 7); g.fill(); }
});
const prints = [];
{
  const r = rng(77), mat = new THREE.MeshBasicMaterial({ map: pawPrintTex, transparent: true, depthWrite: false });
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), mat);
    m.rotation.set(-Math.PI / 2, 0, (r() - 0.5) * 1.5);
    m.position.set(-1.05 + r() * 2.1, blanketTop + 0.012, -1.3 + r() * 2.2);
    room.add(m); prints.push(m);
  }
}

// ------------------------------------------------------------------ 角色
// 小粉 (G 款: 抹茶绿/白/樱桃红/奶咖小鱼 + 樱桃发箍 + 樱桃领巾)
const cat = makeCat(); scene.add(cat.root);
const catAcc = [];
let catCherry;
{
  const fish = fishTex(['#7dbb7a', '#ffffff', '#e8455f', '#c9a079']);
  cat.root.traverse(o => { if (o.isMesh && o.material.map === speckTex) { o.material = o.material.clone(); o.material.map = fish; } });
  const bd = mesh(new THREE.ConeGeometry(0.48, 0.5, 3), std('#ffffff', { map: patTex('cherry', '#a8d5a2', ['#e8455f']), emissive: new THREE.Color('#a8d5a2'), emissiveIntensity: 0.15 }));
  bd.scale.z = 0.22; bd.rotation.set(Math.PI, 0, 0); bd.position.set(0, 0.5, 0.66); cat.bodyPivot.add(bd); catAcc.push(bd);
  const neck = box(0.86, 0.08, 0.5, '#e8455f', 0.03); neck.position.set(0, 0.74, 0.36); cat.bodyPivot.add(neck); catAcc.push(neck);
  const band = box(1.32, 0.12, 0.2, '#e8455f', 0.04); band.position.set(0, 1.04, 0.2); cat.headPivot.add(band); catAcc.push(band);
  catCherry = makeCherry(1.6); catCherry.position.set(-0.05, 1.1, 0.26); cat.headPivot.add(catCherry); catAcc.push(catCherry);
  cat.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const mom = makeCat({ head: '#fbecd3', body: '#f5dfbd', ear: '#e9b98a', earIn: '#fff0dc', paw: '#fbecd3', tail: '#efd2a6', tip: '#e2b57f' }); scene.add(mom.root);
const person = makeGirl('G');
const girl = new THREE.Group(); girl.add(person.root); scene.add(girl);
const GIRL_S = 0.95, GIRL_HEAD_Z = HEAD_Z + 0.62;
function lieDown() {   // 她躺在床上: 头在枕头上, 脸朝上, 下半身在被子里
  girl.quaternion.identity(); girl.rotation.set(-Math.PI / 2, 0, 0);
  girl.scale.setScalar(GIRL_S); girl.position.set(0, MATTRESS + 0.26, GIRL_HEAD_Z + 2.75 * GIRL_S);
}
function standUp(x, z, ry) { girl.rotation.set(0, 0, 0); girl.scale.setScalar(1); girl.position.set(x, 0, z); girl.rotation.y = ry; }

// 舞台 (科普段 / 结尾) + 软毯子 + 大爪子
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const rugTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c3b0f2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
  for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
});
rugTex.wrapS = rugTex.wrapT = THREE.RepeatWrapping; rugTex.repeat.set(3, 3);
const softRug = box(3.4, 0.22, 2.4, std('#ffffff', { map: rugTex }), 0.1); softRug.position.y = 0.11; scene.add(softRug);
const glowPrint = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: pawPrintTex, transparent: true, depthWrite: false, opacity: 0 }));
glowPrint.rotation.x = -Math.PI / 2; glowPrint.position.set(0, 0.235, 0.1); scene.add(glowPrint);
const paw = new THREE.Group(); scene.add(paw);
const glands = [];
{
  const leg = box(1.3, 2.6, 1.3, std(CAT.paw), 0.22); paw.add(leg);
  const padM = std('#e9628f', { roughness: 0.45 });
  const pad = box(0.82, 0.14, 0.62, padM, 0.06); pad.position.set(0, -1.33, -0.18); paw.add(pad);
  for (const [x, z] of [[-0.44, 0.3], [-0.15, 0.47], [0.15, 0.47], [0.44, 0.3]]) { const b = box(0.24, 0.14, 0.26, padM, 0.06); b.position.set(x, -1.33, z); paw.add(b); }
  for (const [x, z] of [[-0.3, 0.32], [0, 0.4], [0.3, 0.32]]) {
    const gl = mesh(new THREE.SphereGeometry(0.06, 16, 10), new THREE.MeshStandardMaterial({ color: '#fff3a0', emissive: new THREE.Color('#ffd84a'), emissiveIntensity: 1 }), false, false);
    gl.position.set(x, -1.33, z); paw.add(gl); glands.push(gl);
  }
}
// 卧室里的厚毯子 (第 7 段)
const thick = box(1.5, 0.22, 1.2, std('#ffffff', { map: rugTex }), 0.1); scene.add(thick);
const hearts = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(80, [14, 8, 10], '#fff4fa', 0.8, 7, 0.1); scene.add(sparkRoom);
const petals = makeSparkles(40, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.28); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.4)); y += 5 * Math.sin(age * 2.4);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
// 对话气泡 (白底深紫字, 尾巴指向说话的人)
function bubble(s, x, y, age, tx = x, ty = y + 120, size = 44) {
  if (age < 0) return;
  const k = back(age / 0.4); y += 5 * Math.sin(age * 2.2);
  const lines = s.split('\n'); ctx.font = `${size}px ${FONT}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 56, h = lines.length * size * 1.3 + 34;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24); y = clamp(y, 530 + h / 2, 1400 - h / 2);   // 不出屏, 不挡 HUD 和字幕
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 26);
  ctx.moveTo(-18, h / 2); ctx.lineTo(clamp((tx - x) * 0.5, -70, 70), h / 2 + 36); ctx.lineTo(18, h / 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-16, h / 2 - 6, 32, 8);
  lines.forEach((l, i) => txt(l, 0, -h / 2 + 17 + size * 0.65 + i * size * 1.3, size, INK));
  ctx.restore();
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 4 * Math.sin(age * 3), Math.max(4, size * back(age / 0.35)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(name, lt, dur) {
  const h = HUDS[name]; if (!h) return;
  const [title, a, b, l1, l2, tag] = h;
  const x = 44, y = 210;
  ctx.fillStyle = 'rgba(66,38,63,0.45)'; ctx.beginPath(); ctx.roundRect(x - 20, y - 46, 370, 340, 28); ctx.fill();
  txt(title, x, y, 42, '#fff', null, 0, 'left');
  txt(name === 'night' ? 'SECURITY' : 'KNEAD COUNT', x, y + 36, 22, '#ffd9e6', null, 0, 'left');
  const v = a < 0 ? '∞' : Math.round(lerp(a, b, smooth(clamp((lt - 0.3) / (dur * 0.7))))).toLocaleString('en-US');
  const ns = 92 * (0.8 + 0.2 * back(lt / 0.45));
  txt(v, x, y + 110, ns, '#fff', INK, 10, 'left');
  [l1, l2].forEach((l, i) => txt(l, x, y + 180 + i * 40, 30, '#fff', null, 0, 'left'));
  ctx.fillStyle = name === 'night' ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 238, 200, 48, 24); ctx.fill();
  txt(tag, x + 100, y + 263, 29, '#fff');
}
function drawCaption(name, lt, dur) {
  const [cap, en] = TEXT[name]; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1530;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 44 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 990) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const fade = clamp((dur - lt) / 0.25);
  ctx.globalAlpha = fade;
  lines.forEach((l, i) => { const u = lt - 0.25 - i * 0.35; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.4)), '#ffe14a', '#5e2f4a', 14); });
  let ew = 32; ctx.font = `${ew}px ${FONT}`; while (ew > 24 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.9) { ctx.globalAlpha = fade * clamp((lt - 0.9) / 0.3); txt(en, 540, y0 + lines.length * 86 - 14, ew, '#fff', INK, 7); }
  ctx.globalAlpha = 1;
}
function drawDanmaku(name, lt) {   // 只在高潮段出现约 3 秒
  if (name !== 'year' || lt < 1.0 || lt > 4.5) return;
  const r = rng(2026), cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  ctx.globalAlpha = clamp((4.5 - lt) / 0.4);
  for (let i = 0; i < 26; i++) {
    const t0 = 1.0 + r() * 2.2, sp = 260 + r() * 120, y = 110 + Math.floor(r() * 4) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)];
    const x = W - (lt - t0) * sp;
    if (lt < t0 || x < -500) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
  ctx.globalAlpha = 1;
}
function purrRings(x, y, age, col = 'rgba(255,255,255,0.85)') {   // 呼噜声波
  if (age < 0) return;
  ctx.strokeStyle = col; ctx.lineWidth = 6;
  for (let k = 0; k < 3; k++) {
    const u = ((age * 0.8 + k / 3) % 1), r = 60 + u * 200;
    ctx.globalAlpha = (1 - u) * 0.9; ctx.beginPath(); ctx.arc(x, y, r, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function scentLines(x, y, age, n = 3) {   // 气味: 往上飘的波浪线
  if (age < 0) return;
  ctx.strokeStyle = 'rgba(255,170,210,0.95)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const x0 = x + (k - (n - 1) / 2) * 60, h = 170 * clamp(age / 0.8);
    ctx.globalAlpha = 0.9 * clamp(age / 0.4);
    ctx.beginPath();
    for (let s = 0; s <= 1.001; s += 0.05) { const yy = y - s * h, xx = x0 + 16 * Math.sin(s * 9 - age * 5 + k); s === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function badge(x, y, age) {   // 金色“持证踩奶师 No.1”小牌子
  if (age < 0) return;
  const k = back(age / 0.4); y += 5 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.06 + 0.04 * Math.sin(age * 2.5));
  ctx.fillStyle = '#f6c343'; ctx.strokeStyle = '#a8701c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-210, -48, 420, 96, 20); ctx.fill(); ctx.stroke();
  txt('★ 持证踩奶师 No.1 ★', 0, 2, 40, '#6b3a10'); ctx.restore();
}
function stamp(s, x, y, age) {   // 红色印章, 砰地盖下来
  if (age < 0) return;
  const k = age < 0.18 ? lerp(2.2, 1, age / 0.18) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2); ctx.scale(k, k); ctx.globalAlpha = clamp(age / 0.12);
  ctx.strokeStyle = '#d8304c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(-150, -62, 300, 124, 16); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-136, -48, 272, 96, 10); ctx.stroke();
  txt(s, 0, 4, 64, '#d8304c'); ctx.restore(); ctx.globalAlpha = 1;
}
function milkDrops(x, y, age) {
  if (age < 0) return;
  for (let k = 0; k < 4; k++) {
    const u = (age * 0.6 + k / 4) % 1, xx = x + (k - 1.5) * 50 + 12 * Math.sin(u * 6 + k), yy = y - u * 260, s = 34 * (1 - u * 0.4);
    ctx.globalAlpha = Math.sin(Math.PI * u);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b79ee0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(xx, yy - s * 1.6); ctx.quadraticCurveTo(xx + s, yy - s * 0.2, xx, yy + s * 0.8); ctx.quadraticCurveTo(xx - s, yy - s * 0.2, xx, yy - s * 1.6); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// 踩奶的“噗”: 每次按下爪子时, 在爪子上方冒一个小字
function kneadPops(gt, hz, lt, word, pawProj) {
  for (let m = 0; m < 4; m++) {
    const per = 1 / hz / 2;
    const k = Math.floor((gt * hz - 0.75) * 2) - m, tp = (0.75 + 0.5 * k) / hz, age = gt - tp;
    if (age < 0 || age > 0.7 || tp - (gt - lt) < 0.3) continue;
    const i = ((k % 2) + 2) % 2;  // 哪只爪子
    const [x, y] = pawProj(i);
    ctx.globalAlpha = 1 - age / 0.7;
    txt(Array.isArray(word) ? word[i] : word, x + (i ? 40 : -40), y - 60 - age * 90, 52 * back(age / 0.25), '#ffffff', PINK, 9);
    ctx.globalAlpha = 1;
    void per;
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.8)) * 5;
const CAT_ON_GIRL = [0.42, blanketTop, -1.0];

function setup(name, lt, dur, gt, hz) {
  room.visible = true; stage.visible = false; softRug.visible = false; glowPrint.visible = false; paw.visible = false; thick.visible = false;
  cat.root.visible = false; mom.root.visible = false; girl.visible = true;
  hearts.forEach(h => h.visible = false); prints.forEach(p => p.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  lampLight.intensity = 0; room.userData.shade.material.emissiveIntensity = 0.2; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb'); drawCal(1);
  curtains.forEach((c, i) => { c.rotation.x = 0.05 + 0.04 * Math.sin(gt * 1.3 + i); c.rotation.z = 0.03 * Math.sin(gt * 0.9 + i * 2); });
  lieDown();
  let cam = { pos: [0.4, 3.4, 6.6], tgt: [-0.3, 1.2, -1.0], fov: 32 };
  const catOnGirl = (o = {}) => {
    cat.root.position.set(...CAT_ON_GIRL); cat.root.scale.setScalar(0.45); cat.root.rotation.y = -0.35;
    cat.update(gt, { knead: 1, kneadHz: hz, yaw: 0.1, ...o });
  };
  const pawProj = i => proj(cat.legs[i], [0, -0.42, 0.15]);
  catAcc.forEach(m => { m.visible = true; }); catCherry.rotation.z = 0.25 * Math.sin(gt * 4.2);
  switch (name) {
    case 'title': {   // 全景: 她躺着, 小粉从天而降落在被子上
      const d = drop(lt - 0.35);
      cat.root.position.set(0.5, blanketTop, -0.2); cat.root.scale.setScalar(0.45); cat.root.rotation.y = -0.3;
      cat.update(gt, { dropY: d * 1.6, yaw: 0.3 + 0.25 * Math.sin(lt * 1.6), tilt: 0.25 * Math.sin(lt * 2.1), hop: lt > 1.8 ? 0.4 : 0, eyes: lt > 1.9 ? 'happy' : 'normal' });
      person.update(gt, { headPitch: 0.25, headYaw: lt > 1.2 ? 0.35 : 0.1, shock: lt > 1.0 && lt < 1.6 });
      cam = { pos: [0.3, 4.9, 4.6], tgt: [0.1, 1.5, -1.4], fov: 36 };
      L(() => { const [x, y] = proj(person.root, [0, 3.1, 0.4]); bubble('嗯？', x - 190, y - 40, lt - 1.0, x - 60, y + 20); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); bubble('嘿嘿，准备好\n被踩了吗？', x + 60, y - 150, lt - 1.8, x + 30, y + 30, 40); });
      break;
    }
    case 'min1': {    // 0-2.0 中景俯拍 → 2.0 切爪子特写
      catOnGirl({ yaw: 0.5 + 0.15 * Math.sin(lt * 1.2), eyes: 'normal', look: 0.4 });
      person.update(gt, { headPitch: 0.35, headYaw: 0.25, shock: lt < 0.6 });
      if (lt < 2.0) {
        cam = { pos: [0.7, 3.9, 2.7], tgt: [0.1, 1.25, -1.6], fov: 34 };
        L(() => { const [x, y] = proj(person.root, [0, 3.1, 0.4]); bubble('早上好…\n按摩师上岗？', x - 160, y - 90, lt - 0.4, x - 40, y + 10, 40); });
      } else {
        const [cx, cy, cz] = CAT_ON_GIRL;
        cam = { pos: [cx + 1.5, cy + 0.9, cz + 3.4], tgt: [cx - 0.05, cy + 0.32, cz], fov: 30 };
        L(() => kneadPops(gt, hz, lt - 2.0, '踩', pawProj));
        L(() => pill('软软的 · 肉垫按摩', 540, 1370, 46, PINK, '#fff', lt - 2.3));
      }
      break;
    }
    case 'min10': {   // 侧面中景: 左！右！节拍器一样准
      catOnGirl({ yaw: 0.25 * Math.sin(lt * 2.4), tilt: 0.1 * Math.sin(lt * 4.8), eyes: 'normal', look: Math.sin(lt * 2.4) });
      person.update(gt, { headPitch: 0.35, headYaw: 0.3 });
      const [cx, cy, cz] = CAT_ON_GIRL;
      cam = { pos: [-0.9, 3.1, 2.4], tgt: [0.25, 1.45, -1.3], fov: 32 };
      L(() => kneadPops(gt, hz, lt, ['左！', '右！'], pawProj));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.5, 0]); bubble('左脚！右脚！\n我是专业的', x + 170, y - 60, lt - 0.6, x, y + 20, 40); });
      break;
    }
    case 'hour': {    // 猫脸近景, 慢慢拉远: 眯眼 + 呼噜
      catOnGirl({ eyes: 'half', yaw: 0.6 + 0.08 * Math.sin(lt), tilt: 0.12 * Math.sin(lt * 0.9) });
      person.update(gt, { headPitch: 0.35, headYaw: 0.3, pet: lt > 1.6 });
      const k = smooth(lt / dur);
      const [cx, cy, cz] = CAT_ON_GIRL;
      cam = { pos: [lerp(cx + 0.3, 0.7, k), lerp(cy + 1.0, 3.9, k), lerp(cz + 3.4, 2.7, k)], tgt: [lerp(cx - 0.05, 0.1, k), lerp(cy + 0.6, 1.25, k), lerp(cz, -1.6, k)], fov: 30 };
      L(() => { const [x, y] = proj(cat.headPivot, [0, 0.5, 0.3]); purrRings(x, y, lt - 0.3); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.4, 0]); pop('呼噜呼噜～', x, y - 30, 56, LAV, lt - 0.4); });
      L(() => { if (k < 0.5) return; const [x, y] = proj(person.root, [0, 3.1, 0.4]); bubble('我……是面团吗？', x - 120, y - 80, lt - 2.2, x - 20, y + 10, 40); });
      break;
    }
    case 'day': {     // 0-2.0 爪尖特写 → 切她的反应 → 猫一脸无辜
      catOnGirl({ claws: 1, eyes: lt < 2.0 ? 'happy' : 'normal', yaw: lt < 2.0 ? 0.5 : 0.75, tilt: lt > 3.0 ? 0.35 : 0, look: lt > 3.0 ? -0.8 : 0 });
      if (lt < 2.0) {
        person.update(gt, { headPitch: 0.35, headYaw: 0.25 });
        const [cx, cy, cz] = CAT_ON_GIRL;
        cam = { pos: [cx + 1.1, cy + 0.55, cz + 3.0], tgt: [cx - 0.05, cy + 0.25, cz], fov: 30 };
        L(() => pill('爪子伸出来了', 540, 1370, 46, PINK, '#fff', lt - 0.5));
        L(() => kneadPops(gt, hz, lt, '咔', pawProj));
      } else {
        person.update(gt, { shock: true, headPitch: 0.3, headYaw: 0.35 });
        cam = { pos: [-0.9, 3.9, 0.3], tgt: [0.05, 1.35, -1.9], fov: 32 };
        L(() => { const [x, y] = proj(person.root, [0, 3.2, 0.4]); bubble('嘶——\n有点疼！', x - 150, y - 260, lt - 2.1, x, y - 60, 50); });
        L(() => { const [x, y] = proj(cat.headPivot, [0, 1.5, 0]); bubble('？（无辜）', x + 60, y - 50, lt - 3.1, x, y + 20, 42); });
      }
      break;
    }
    case 'week': {    // 中景: 自封“持证踩奶师”, 她无奈
      catOnGirl({ eyes: 'happy', yaw: 0.35, tilt: 0.12 * Math.sin(lt * 2), pitch: -0.1 });
      person.update(gt, { headPitch: 0.35, headYaw: 0.25 });
      cam = { pos: [1.4, 3.4, 2.4], tgt: [0.25, 1.45, -1.5], fov: 32 };
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.75, 0.2]); badge(clamp(x + 60, 240, 840), Math.max(y - 40, 560), lt - 0.3); });
      L(() => { const [x, y] = proj(person.root, [0, 3.1, 0.4]); bubble('你还挺敬业……', x - 200, y + 120, lt - 1.9, x - 20, y + 10, 42); });
      break;
    }
    case 'year': {    // 全景环绕: 昼夜飞转 + 日历翻页 + 爪印越来越多
      catOnGirl({ claws: 0.6, eyes: 'happy', yaw: 0.45 });
      person.update(gt, { headPitch: 0.3, headYaw: 0.3, shock: lt > 2.4 });
      const p = clamp(lt / (dur * 0.85));
      const night = 0.5 - 0.5 * Math.cos(lt * 8);
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#2a3570'), night));
      hemi.intensity = lerp(1.5, 1.0, night); sun.intensity = lerp(2.3, 1.2, night);
      drawCal(1 + Math.min(11, Math.floor(p * 12)));
      const nPrint = Math.floor(smooth(p) * prints.length);
      prints.forEach((m, i) => { m.visible = i < nPrint; });
      const a = lerp(-0.45, 0.35, smooth(lt / dur));
      cam = { pos: [6.4 * Math.sin(a), 4.6, -1.0 + 6.4 * Math.cos(a)], tgt: [0, 1.3, -1.1], fov: 36 };
      L(() => { const [x, y] = proj(person.root, [0, 3.1, 0.4]); bubble('我成了猫的床垫！', x - 60, y - 90, lt - 2.4, x, y + 10, 42); });
      break;
    }
    case 'kitten': {  // 紫色台子: 猫妈妈趴着, 小时候的小粉踩妈妈胸口
      room.visible = false; girl.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#e0d2f8');
      catAcc.forEach(m => { m.visible = false; });   // 小时候还没有发箍和领巾
      mom.root.position.set(-0.45, 0, -0.5); mom.root.scale.setScalar(1.05); mom.root.rotation.set(0, 0.35, 0);
      mom.update(gt, { loaf: 1, eyes: lt > 2.4 ? 'half' : 'closed', yaw: 0.25 + 0.08 * Math.sin(lt * 0.7), pitch: 0.12, tilt: 0.12, tails: { mode: 'single' } });
      cat.root.position.set(0.72, 0, 0.42); cat.root.scale.setScalar(0.42); cat.root.rotation.y = -Math.PI / 2 - 0.3;
      cat.update(gt, { knead: 1, kneadHz: hz, eyes: lt < 1.4 ? 'happy' : 'closed', pitch: 0.15, yaw: 0.65 });
      const k = smooth(lt / dur);
      cam = { pos: [lerp(0.6, 0.8, k), lerp(2.9, 2.4, k), lerp(9.2, 7.6, k)], tgt: [0.1, 1.05, 0], fov: 34 };
      L(() => pill('小粉小时候', 540, 330, 46, LAV, '#fff', lt - 0.2));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); bubble('妈！开饭啦！', x + 70, y - 70, lt - 0.4, x, y + 20, 42); });
      L(() => { const [x, y] = proj(cat.root, [0, 1.3, 1.1]); milkDrops(x, y, lt - 1.3); });
      L(() => { const [x, y] = proj(mom.headPivot, [0, 1.5, 0]); bubble('又来了……', x, y - 60, lt - 2.5, x, y + 30, 42); });
      L(() => pill('踩一踩 → 奶水来了', 540, 1370, 44, '#ffffff', INK, lt - 1.6));
      break;
    }
    case 'paw': {     // 爪垫大特写 → 按到毯子上 → 盖章“已认领”
      room.visible = false; girl.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#e0d2f8');
      paw.visible = true; softRug.visible = true; glowPrint.visible = true;
      glands.forEach((g, i) => { g.material.emissiveIntensity = 0.6 + 0.8 * (0.5 + 0.5 * Math.sin(gt * 5 + i)); });
      if (lt < 2.0) {
        paw.position.set(0, 2.1, 0.2); paw.rotation.set(-Math.PI / 2 + 0.12 * Math.sin(lt * 0.8), 0.15 * Math.sin(lt * 0.6), 0);
        cam = { pos: [0.3, 2.3, 7.2], tgt: [0, 2.1, 0.5], fov: 30 };
        glowPrint.material.opacity = 0; softRug.scale.set(1, 1, 1);
        L(() => { const [x, y] = proj(glands[1]); pill('气味腺', x, y - 120, 48, '#f2a51f', '#fff', lt - 0.3); });
        L(() => { const [x, y] = proj(glands[1]); scentLines(x, y - 180, lt - 0.7); });
      } else {
        const u = lt - 2.0;   // 0-0.5 放下, 0.5-0.9 按住, 0.9-1.3 抬起
        const yb = 1.33 + 0.22;
        const y = u < 0.5 ? lerp(yb + 1.6, yb - 0.04, smooth(u / 0.5)) : u < 0.9 ? yb - 0.04 : lerp(yb - 0.04, yb + 1.4, smooth((u - 0.9) / 0.4));
        paw.position.set(0, y, 0.1); paw.rotation.set(0, 0.2, 0);
        glowPrint.material.opacity = smooth((u - 0.95) / 0.3);
        softRug.scale.set(1, u > 0.45 && u < 0.95 ? 0.82 : 1, 1);
        cam = { pos: [2.0, 3.6, 6.4], tgt: [0, 1.0, 0], fov: 32 };
        L(() => { const [x, y] = projW(0, 0.25, 0.1); scentLines(x, y - 40, u - 1.0, 4); });
        L(() => { const [x, y] = projW(0, 0.25, 0.1); stamp('已认领', x + 190, y + 120, u - 1.4); });
      }
      break;
    }
    case 'tips': {    // 中景: 她站在床边, 给小粉垫上厚毯子
      standUp(1.5, 0.2, -0.95);
      const put = smooth((lt - 0.2) / 0.8);
      thick.visible = true; thick.position.set(lerp(1.15, -0.15, put), lerp(2.0, blanketTop + 0.11, put), lerp(0.4, -0.5, put));
      person.update(gt, { hold: lt < 1.0, headYaw: -0.2 });
      cat.root.position.set(-0.15, blanketTop + 0.22, -0.6); cat.root.scale.setScalar(0.45); cat.root.rotation.y = 0.3;
      cat.update(gt, { knead: lt > 1.1 ? 1 : 0, kneadHz: hz, eyes: lt > 1.1 ? 'happy' : 'normal', yaw: 0.3 * Math.sin(lt * 0.8), look: 0.5, tilt: lt > 2.6 ? 0.25 : 0 });
      cam = { pos: [1.3, 3.3, 7.9], tgt: [0.85, 1.45, -0.4], fov: 38 };
      L(() => { const [x, y] = proj(person.root, [0, 3.3, 0]); bubble('给你垫个毯子～', x - 250, y - 20, lt - 0.3, x, y - 20); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.6, 0]); bubble('毯子也行！\n但要有你的味道', x + 40, y - 90, lt - 2.6, x, y + 20, 38); });
      ['✓ 垫一条厚毯子', '✓ 定期剪指甲', '✗ 别推开、别凶它'].forEach((s, i) =>
        L(() => pill(s, 290, 1080 + i * 96, 40, i < 2 ? MINT : PINK, '#fff', lt - 1.2 - i * 0.45)));
      break;
    }
    case 'night': {   // 夜景暖光: 她睡着, 小粉越踩越慢, 最后趴下睡着
      hemi.intensity = 1.0; hemi.color.set('#a9a2f0'); hemi.groundColor.set('#6a4a7a'); sun.intensity = 0.7; sun.color.set('#b7c3ff');
      lampLight.intensity = 14; room.userData.shade.material.emissiveIntensity = 1.6; glassMat.color.set('#33407e');
      setSky('#27305e', '#3c4a88');
      const settle = smooth((lt - 2.6) / 1.0);
      catOnGirl({ knead: 1 - settle, loaf: settle, eyes: settle > 0.3 ? 'closed' : 'half', yaw: lerp(0.45, 0.2, settle), pitch: 0.15 * settle });
      person.update(gt, { sleep: true, headPitch: 0.2, headYaw: 0.3 });
      const k = smooth(lt / dur);
      cam = { pos: [lerp(0.9, 0.5, k), lerp(5.0, 4.2, k), lerp(3.2, 1.9, k)], tgt: [0.15, 1.2, -1.7], fov: 34 };
      hearts.forEach((h, i) => {
        if (i > 5) return; h.visible = lt > 3.0; const u = (lt * 0.25 + i / 6) % 1;
        h.position.set(Math.sin(i * 2.1) * 1.0, 1.6 + u * 1.8, -1.5 + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01);
      });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.5, 0]); bubble('晚安，小面包', x + 230, y - 40, lt - 0.5, x, y + 20, 40); });
      L(() => { if (settle < 0.5) return; const [x, y] = proj(cat.headPivot, [0.4, 1.4, 0]);
        ctx.globalAlpha = clamp((lt - 3.0) / 0.5); [0, 1, 2].forEach(j => txt('z', x + 40 + j * 36 + 6 * Math.sin(gt * 2 + j), y - j * 44 - 10 * ((gt * 0.6 + j / 3) % 1), 40 + j * 10, '#fff', LAV, 8)); ctx.globalAlpha = 1; });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      standUp(-0.75, 0.1, 0.35); person.update(gt, { wave: lt > 0.4 });
      cat.root.position.set(0.75, 0, 0.6); cat.root.scale.setScalar(0.7); cat.root.rotation.y = -0.4;
      cat.update(gt, { hop: 0.5, eyes: lt > 2.2 && lt < 2.5 ? 'happy' : 'normal', yaw: -0.35 + 0.25 * Math.sin(lt * 1.6), tilt: 0.12 * Math.sin(lt * 2) });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 12) % 1; h.position.set(Math.sin(i * 2.4) * 2.2, 0.8 + u * 3.8, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      cam = { pos: [0, 2.2, 12.0], tgt: [0, 1.7, 0], fov: 34 };
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.5, 0]); bubble('明天继续\n准时上班！', x + 40, y - 80, lt - 1.4, x, y + 20, 40); });
      break;
    }
  }
  return cam;
}

let lastShot = '';
let shotStart = 0;
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const { name, dur, hz } = SCENES[i], lt = gt - STARTS[i];
  labels = [];
  const cam = setup(name, lt, dur, gt, hz);
  person.lower.forEach(m => { m.visible = girl.rotation.x === 0; });
  // 镜头: 每个镜头开头轻轻推进去再回落 (幅度小), 之后缓慢推近 + 很轻的手持漂移. 只有高潮段带一点震动.
  const shotKey = name + ':' + cam.fov + ':' + cam.pos.map(v => Math.round(v)).join();
  if (shotKey !== lastShot) { lastShot = shotKey; }
  const shotAge = (name === 'min1' || name === 'day' || name === 'paw') && lt >= 2.0 ? lt - 2.0 : lt;
  shotStart = gt - shotAge;
  const push = 1 - 0.035 * (lt / dur) - 0.05 * (1 - back(shotAge / 0.6, 1.2));
  const dir = new THREE.Vector3(...cam.pos).sub(new THREE.Vector3(...cam.tgt));
  const pos = new THREE.Vector3(...cam.tgt).add(dir.multiplyScalar(push));
  const amp = 0.05 * dir.length() / 6, sh = name === 'year' && lt > 1.0 && lt < 3.8 ? 0.012 : 0;
  pos.x += amp * Math.sin(gt * 0.7 + i) + sh * Math.sin(gt * 41); pos.y += amp * 0.5 * Math.sin(gt * 0.9 + i * 2) + sh * Math.cos(gt * 37);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  camera.position.copy(pos); camera.lookAt(...cam.tgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.6);
    ctx.save(); ctx.translate(540, 380); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(-414, -150, 836, 310, 40); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -160, 840, 310, 40); ctx.fill();
    txt('假如你家猫', 0, -70, 76, INK); txt('每分钟踩你一下', 0, 40, 88, '#e8588a'); ctx.restore();
    if (lt > 0.6) txt('会发生什么？', 540, 1540, 84 * back((lt - 0.6) / 0.4), '#fff', INK, 14);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('被猫踩，', 540, 360, 80, '#ffffff', '#c23f74', 14);
    txt('是被它当成了家人', 540, 470, 80, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.5);
    txt('你家猫踩过你吗？', 540, 1560, 62, INK, '#ffffff', 12);
    txt('评论区晒一晒 ↓', 540, 1660, 60, '#a2285e', '#ffffff', 12);
    ctx.globalAlpha = 1;
  }
  drawHUD(name, lt, dur);
  drawCaption(name, lt, dur);
  drawDanmaku(name, lt);
  if (lt < 0.12 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - lt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 1.0) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 1.0) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
