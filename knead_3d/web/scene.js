// 《假如你家猫每分钟踩你一下》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
//
// 分镜 (导演思路: 先用“数字翻倍”的喜剧钩子拉住人, 高潮后急刹车讲原因, 最后落在“安心”上):
//  1 title  舞台+放射背景  升降镜头落下 + 冲入        标题卡
//  2 min1   卧室 高位大全景  猫从天而降踩第一下         建立空间、人物关系
//  3 min10  微距低机位 浅景深 前景爪子→后景女孩 跟焦    节奏感
//  4 hour1  中景双人 环绕运镜  呼噜声波                 第一个科普点: 放松
//  5 day1   爪子特写 急推 → 甩镜头到女孩表情            小反差: 有点扎
//  6 year1  高速环绕 + 日夜交替 + 满屏爪印 + 弹幕       情绪高潮
//  7 why1   紫色科普台  小猫踩妈妈肚子 (闪回)           原因 1: 吃奶本能
//  8 why2   紫色科普台  巨大肉垫特写 环绕               原因 2: 气味腺
//  9 tip    卧室 中景 慢推  铺毯子                       实用建议
// 10 turn   夜晚 台灯暖光  慢推到两张睡脸               温暖反转
// 11 end    粉色舞台 (还原用户截图的构图)  结尾卡       一句话 + 爱心
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeGirl, kneadState, CAT_SAKURA, CAT_CREAM } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
const TL = await (await fetch('/timeline.json')).json();

// ------------------------------------------------------------------ 文案
// name: [被踩次数起, 止, 时间, 状态, 字幕, 英文]
const TEXT = {
  min1: [0, 1, '第 1 分钟', '主人：被萌醒', '第1分钟：猫踩了你一下\n软软的，像肉垫按摩', 'Minute 1: one soft press. A paw-pad massage.'],
  min10: [1, 10, '第 10 分钟', '主人：数不过来', '第10分钟：左一下，右一下\n节奏比闹钟还准', 'Minute 10: left, right, left. More regular than your alarm.'],
  hour1: [10, 60, '第 1 小时', '主人：成了面团', '1小时 = 60下\n还自带呼噜伴奏', '1 hour = 60 presses, with a purring soundtrack.'],
  day1: [60, 1440, '第 1 天', '主人：有点扎', '1天 = 1440下\n踩开心了，爪子会一伸一缩', "1 day = 1,440 presses. When it's happy, the claws flex in and out."],
  year1: [1440, 525600, '第 1 年', '主人：全身爪印', '1年 = 525,600下\n你被盖满了猫爪印', '1 year = 525,600 presses. You are covered in paw prints.'],
  why1: [0, 0, '', '', '踩奶，是小猫吃奶时就会的动作\n踩踩妈妈肚子，奶水流得更顺', "Kneading starts in kittenhood: pressing mom's belly helps the milk flow."],
  why2: [0, 0, '', '', '爪垫之间有气味腺\n踩你，也是给你留下它的味道', 'Scent glands between the paw pads leave its smell on you.'],
  tip: [0, 0, '', '', '被踩疼了也别凶它\n垫条厚毯子，常剪指甲就好', "If it hurts, don't scold. Add a thick blanket and trim the claws."],
  turn: [0, 0, '安心时刻', '猫：好安心', '它每踩你一下\n都是在说：在你身边，我很安心', 'Every press says: next to you, I feel safe.'],
};
const SCENES = TL.scenes;
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[1]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[0], i]));
const KN = Object.fromEntries(Object.entries(TL.knead).map(([k, [s, rate, e]]) => [k, { s, rate, e }]));
const DANMAKU = ['被踩醒+1', '猫：今天也在上班', '肉垫按摩yyds', '我家猫天天踩被子', '踩完还打呼噜', '爪子扎但我不说',
  '太幸福了吧', '哈哈哈哈哈', '525600下！', '猫：这是我的人', 'awsl', '求同款猫', '被踩是福气', '踩奶工准时打卡',
  '我就是那个面团', '哆来咪发唆', '持证上岗哈哈', '猫：加班不加钱', '面包烤好了吗', '肉垫盖章！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee8a2c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.006, maxblur: 0.02 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
// 调色: 暗角 + 暖/冷色偏 (夜晚用)
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.25 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uLift; uniform vec3 uTint; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * uTint + uLift;
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(3, 9, 6); sun.target.position.set(-1, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const lampLight = new THREE.PointLight('#ffb867', 0, 9, 1.4); lampLight.position.set(-3.0, 1.9, -1.7); scene.add(lampLight);
const moon = new THREE.PointLight('#9fb4ff', 0, 12); moon.position.set(1.4, 3.2, -2.6); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);

// 舞台放射背景 (参考截图: 粉色/奶油色放射条纹, 慢慢转)
const rays = canvasTex(1080, 1920, () => {});
function drawRays(t, a, b) {
  const g = rays.userData.g; g.fillStyle = a; g.fillRect(0, 0, W, H);
  g.save(); g.translate(540, 900); g.rotate(t * 0.12); g.fillStyle = b;
  const n = 18;
  for (let i = 0; i < n; i++) { const a0 = i * 2 * Math.PI / n; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2400, a0, a0 + Math.PI / n * 0.9); g.closePath(); g.fill(); }
  g.restore();
  const gr = g.createRadialGradient(540, 900, 0, 540, 900, 1000); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  rays.needsUpdate = true;
}

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
let skyNight = -1;
const skyline = canvasTex(512, 384, () => {});
function drawSkyline(night) {   // night: 0 白天 .. 1 夜晚 (窗外)
  const q = Math.round(night * 20) / 20; if (q === skyNight) return; skyNight = q;
  const g = skyline.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, `rgb(${lerp(143, 32, q)},${lerp(198, 44, q)},${lerp(245, 104, q)})`); gr.addColorStop(1, `rgb(${lerp(217, 92, q)},${lerp(236, 80, q)},${lerp(251, 150, q)})`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (q > 0.3) {
    g.globalAlpha = (q - 0.3) / 0.7; g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(380, 80, 34, 0, 7); g.fill();
    g.fillStyle = `rgb(${lerp(143, 32, q)},${lerp(198, 44, q)},${lerp(245, 104, q)})`; g.beginPath(); g.arc(395, 70, 30, 0, 7); g.fill();
    const r = rng(4); g.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) g.fillRect(r() * w, r() * 180, 3, 3);
    g.globalAlpha = 1;
  } else { g.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y] of [[90, 70], [300, 110]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 34, 18, 0, 0, 7); g.fill(); } }
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) {
    const bh = 90 + r() * 200; const c = new THREE.Color(cols[(x / 46) % 5 | 0]).lerp(new THREE.Color('#2a2850'), q * 0.6);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      g.fillStyle = q > 0.5 ? (r() < 0.6 ? '#ffd77a' : '#3a3560') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12);
    }
  }
  skyline.needsUpdate = true;
}
const bulbs = [];
let quilt, quiltTop, blanket, lampShade;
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
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 窗帘 (会飘)
  for (const x of [-0.25, 3.05]) { const c = box(0.5, 2.6, 0.08, '#fbd8a0', 0.04); c.position.set(x, 3.0, -3.25); c.name = 'curtain'; room.add(c); }
  // 墙上的爪印画框
  const pawPic = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff6e8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f0a022';
    g.beginPath(); g.ellipse(128, 160, 52, 42, 0, 0, 7); g.fill();
    for (const [x, y] of [[70, 100], [105, 72], [151, 72], [186, 100]]) { g.beginPath(); g.ellipse(x, y, 20, 25, 0, 0, 7); g.fill(); }
  });
  const pf = box(1.1, 1.1, 0.08, '#ffffff', 0.04); pf.position.set(-1.5, 3.3, -3.35); room.add(pf);
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), std('#ffffff', { map: pawPic })); pp.position.set(-1.5, 3.3, -3.3); room.add(pp);
  // 串灯
  const bulbCols = ['#ffd36e', '#ff9fc2', '#9fd8ff', '#bdf7a6'];
  for (let i = 0; i < 16; i++) {
    const x = -3.2 + i * 0.42, y = 4.55 - 0.35 * Math.sin(Math.PI * ((i % 8) / 7.5));
    const b = mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: bulbCols[i % 4], emissive: new THREE.Color(bulbCols[i % 4]), emissiveIntensity: 0.4 }), false, false);
    b.position.set(x, y, -3.3); room.add(b); bulbs.push(b);
  }
  // 床: 床架 + 床垫 + 床头板 + 枕头 + 被子
  const wood = std('#c98b5e');
  const frame = box(4.1, 0.45, 2.15, wood, 0.06); frame.position.set(-1.4, 0.225, 0); room.add(frame);
  const matt = box(4.0, 0.3, 2.05, '#fffaf5', 0.1); matt.position.set(-1.4, 0.6, 0); room.add(matt);
  const hb = box(0.2, 1.7, 2.25, '#c9a2ea', 0.1); hb.position.set(-3.45, 0.85, 0); room.add(hb);
  const hbTop = box(0.24, 0.24, 2.35, '#b48ae0', 0.1); hbTop.position.set(-3.45, 1.72, 0); room.add(hbTop);
  const fb = box(0.18, 0.95, 2.2, wood, 0.08); fb.position.set(0.66, 0.48, 0); room.add(fb);
  const pillow = box(0.75, 0.24, 1.3, '#ffe3ec', 0.12); pillow.position.set(-2.95, 0.86, 0); room.add(pillow);
  const quiltTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#b9d6ee'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + 32 + (y % 2) * 32, cy = y * 64 + 32;
      g.beginPath(); g.moveTo(cx, cy + 10); g.bezierCurveTo(cx - 16, cy, cx - 10, cy - 14, cx, cy - 6); g.bezierCurveTo(cx + 10, cy - 14, cx + 16, cy, cx, cy + 10); g.fill();
    }
  });
  quiltTex.wrapS = quiltTex.wrapT = THREE.RepeatWrapping; quiltTex.repeat.set(2, 2);
  quilt = mesh(rbox(2.55, 0.5, 2.2, 0.16), std('#ffffff', { map: quiltTex })); quilt.position.set(-0.68, 1.02, 0); room.add(quilt);
  quiltTop = 1.27;
  // 厚毯子 (建议段)
  const blTex = canvasTex(128, 128, (g) => { g.fillStyle = '#b9a3f0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d6c8fa'; for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 14, 128); g.fillRect(0, i, 128, 14); } });
  blTex.wrapS = blTex.wrapT = THREE.RepeatWrapping;
  blanket = mesh(rbox(1.3, 0.26, 1.3, 0.12), std('#ffffff', { map: blTex })); room.add(blanket);
  // 床头柜 + 台灯
  const ns = box(0.8, 0.8, 0.7, '#f4d6a6', 0.06); ns.position.set(-3.0, 0.4, -1.75); room.add(ns);
  const lb = box(0.12, 0.6, 0.12, '#ffffff', 0.04); lb.position.set(-3.0, 1.1, -1.75); room.add(lb);
  lampShade = mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 16), new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: new THREE.Color('#ffc766'), emissiveIntensity: 0.2 }));
  lampShade.position.set(-3.0, 1.5, -1.75); room.add(lampShade);
  // 猫爬架 + 绿植 + 地毯
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; l.name = 'leaf'; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(1.8, 0.015, 1.6); room.add(rug);
}
const curtains = room.children.filter(o => o.name === 'curtain'), leaves = room.children.filter(o => o.name === 'leaf');

// 舞台 (标题/科普/结尾)
const stage = mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.5, 64), std('#f4a3b8'), false, true); stage.position.y = -0.25; scene.add(stage);

// 巨大肉垫 (why2)
const bigPaw = new THREE.Group(); scene.add(bigPaw);
const scentPts = makeSparkles(70, [1.8, 2.6, 0.6], '#d18cff', 1.3, 21, 0.45); bigPaw.add(scentPts); scentPts.position.set(0, 0.6, 0.6);
{
  const furTex = canvasTex(128, 128, (g) => { g.fillStyle = CAT_SAKURA.body; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 40; i++) g.fillRect((i * 37) % 128, (i * 53) % 128, 6, 2); });
  const fur = std('#ffffff', { map: furTex }), pad = std('#e4587e', { roughness: 0.45 }), padHi = std('#ffb3c6', { roughness: 0.4 });
  const blk = mesh(rbox(2.0, 2.2, 1.2, 0.3), fur); blk.position.set(0, 1.3, 0); bigPaw.add(blk);
  const leg = mesh(rbox(1.6, 1.8, 1.0, 0.25), fur); leg.position.set(0, 2.9, -0.2); bigPaw.add(leg);
  const main = mesh(rbox(1.0, 0.72, 0.16, 0.12), pad); main.position.set(0, 0.95, 0.62); bigPaw.add(main);
  const mh = mesh(rbox(0.3, 0.12, 0.05, 0.04), padHi); mh.position.set(-0.2, 1.15, 0.71); bigPaw.add(mh);
  for (const [x, y] of [[-0.7, 1.6], [-0.25, 1.9], [0.25, 1.9], [0.7, 1.6]]) {
    const b = mesh(rbox(0.36, 0.42, 0.16, 0.12), pad); b.position.set(x, y, 0.62); bigPaw.add(b);
    const bh = mesh(rbox(0.1, 0.1, 0.05, 0.03), padHi); bh.position.set(x - 0.07, y + 0.1, 0.71); bigPaw.add(bh);
  }
  bigPaw.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
// 奶滴 (why1)
const milk = []; for (let i = 0; i < 6; i++) { const d = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 })); scene.add(d); milk.push(d); }

const cat = makeCat(CAT_SAKURA); scene.add(cat.root);
const mom = makeCat(CAT_CREAM); scene.add(mom.root);
const girl = makeGirl(); scene.add(girl.root);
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
function pop(s, x, y, size, col, age, life = 99) {
  if (age < 0 || age > life) return;
  const a = age > life - 0.25 ? (life - age) / 0.25 : 1;
  ctx.globalAlpha = a; txt(s, x, y - age * 20, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); ctx.globalAlpha = 1;
}
// 漫画对话气泡: (x,y) 气泡中心, (tx,ty) 尾巴指向的人; think=想法泡泡
function bubble(s, x, y, tx, ty, age, life = 99, o = {}) {
  if (age < 0 || age > life) return;
  const k = back(age / 0.3) * (age > life - 0.2 ? (life - age) / 0.2 : 1);
  const size = o.size || 44, lines = s.split('\n');
  ctx.font = `${size}px ${FONT}`;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + size * 1.2, h = lines.length * size * 1.25 + size * 0.7;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24); y = Math.max(y, h / 2 + 40); y += 5 * Math.sin(age * 4);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  ctx.fillStyle = o.bg || '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  if (o.think) {
    for (const [f, r] of [[0.82, 9], [0.62, 14]]) { ctx.beginPath(); ctx.arc(lerp(x, tx, f), lerp(y + h / 2, ty, f), r, 0, 7); ctx.fill(); ctx.stroke(); }
  } else {
    const bx = clamp(tx, x - w / 2 + 40, x + w / 2 - 40), by = ty > y ? y + h / 2 - 3 : y - h / 2 + 3;
    ctx.beginPath(); ctx.moveTo(bx - 22, by); ctx.lineTo(lerp(bx, tx, 0.6), lerp(by, ty, 0.6)); ctx.lineTo(bx + 22, by); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(40, h / 2)); ctx.fill(); ctx.stroke();
  if (!o.think) { const bx = clamp(tx, x - w / 2 + 40, x + w / 2 - 40), by = ty > y ? y + h / 2 - 3 : y - h / 2 + 3; ctx.fillStyle = o.bg || '#ffffff'; ctx.fillRect(bx - 18, by - 6, 36, 12); }
  lines.forEach((l, i) => txt(l, x, y + (i - (lines.length - 1) / 2) * size * 1.25 + 2, size, o.col || INK));
  ctx.restore();
}
function sweat(x, y, age) {   // 漫画汗滴
  if (age < 0) return;
  const yy = y + Math.min(age, 1) * 40;
  ctx.fillStyle = '#8fd0ff'; ctx.strokeStyle = '#3a7fc0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, yy - 40); ctx.quadraticCurveTo(x + 24, yy, x, yy + 12); ctx.quadraticCurveTo(x - 24, yy, x, yy - 40); ctx.fill(); ctx.stroke();
}
function stamp(s, x, y, age, col = '#e8334f') {   // 盖章
  if (age < 0) return;
  const k = age < 0.18 ? lerp(2.4, 1, age / 0.18) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.22); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, age / 0.1) * 0.9;
  ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.font = `88px ${FONT}`; const w = ctx.measureText(s).width + 60;
  ctx.beginPath(); ctx.roundRect(-w / 2, -70, w, 140, 20); ctx.stroke(); txt(s, 0, 4, 88, col);
  ctx.restore(); ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function pawPrint(x, y, s, rot, col, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, 14, 26, 21, 0, 0, 7); ctx.fill();
  for (const [px, py] of [[-29, -16], [-11, -31], [11, -31], [29, -16]]) { ctx.beginPath(); ctx.ellipse(px, py, 9.5, 12, 0, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
}
function purrWaves(x, y, lt, col = 'rgba(255,255,255,0.9)') {
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const u = ((lt * 0.9 + k / 3) % 1);
    ctx.strokeStyle = col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 9 * (1 - u) + 2;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x, y, 120 + u * 160, sx < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, sx < 0 ? Math.PI * 1.2 : Math.PI * 0.2); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}

function drawHUD(name, lt, dur) {
  const T = TEXT[name]; if (!T || !T[2]) return;
  const x = 34, y = 270;
  ctx.fillStyle = 'rgba(66,38,63,0.28)'; ctx.beginPath(); ctx.roundRect(x - 14, y - 40, 400, 400, 28); ctx.fill();
  if (name === 'turn') {
    txt('安心值', x, y, 46, '#fff', INK, 8, 'left');
    txt('S E C U R I T Y', x, y + 36, 20, '#fff', INK, 4, 'left');
    txt('∞', x, y + 120, 120 * (0.7 + 0.3 * back(lt / 0.5)), '#ffe14a', INK, 10, 'left');
  } else {
    const [n0, n1] = T;
    const k = name === 'year1' ? smooth(clamp(lt / (dur * 0.8))) ** 2 : smooth(clamp(lt / (dur * 0.85)));
    const v = Math.round(lerp(n0, n1, k));
    txt('被踩次数', x, y, 46, '#fff', INK, 8, 'left');
    txt('K N E A D   C O U N T', x, y + 36, 20, '#fff', INK, 4, 'left');
    const ns = (v > 99999 ? 84 : 100) * (0.7 + 0.3 * back(lt / 0.4));
    txt(v.toLocaleString('en-US'), x, y + 120, ns, '#fff', INK, 10, 'left');
  }
  [`时间：${T[2]}`, T[3]].forEach((l, i) => txt(l, x, y + 200 + i * 44, 32, '#fff', INK, 7, 'left'));
  const isTurn = name === 'turn';
  ctx.fillStyle = isTurn ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 288, 200, 50, 25); ctx.fill();
  txt(isTurn ? '最安心' : '+1 踩', x + 100, y + 314, 30, '#fff');
}
function drawCaption(name, lt) {
  const T = TEXT[name]; if (!T || !T[4]) return;
  const cap = T[4], en = T[5], lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.1 - i * 0.14; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a48', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.3) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.year1], end = STARTS[IDX.why1] + 0.6;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 180, y = 720 + Math.floor(r() * 12) * 56;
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
const kn = (name, lt) => { const k = KN[name]; return k && lt < k.e + 0.01 ? { s: k.s, rate: k.rate } : null; };
// 女孩躺床上: 头朝 -x, 脸朝上 (root 先绕 x 再绕 y)
function girlLie() { girl.root.position.set(-0.13, 0.98, 0); girl.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0); }
function girlSit() { girl.root.position.set(-2.45, 0.02, 0); girl.root.rotation.set(0, Math.PI / 2, 0); }
const camOrbit = (c, r, h, a) => [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)];

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; bigPaw.visible = false; scene.background = null; skyDome.visible = true;
  cat.root.visible = false; mom.root.visible = false; girl.root.visible = false; milk.forEach(m => m.visible = false);
  hearts.forEach(h => h.visible = false); quilt.visible = true; blanket.visible = false;
  for (const c of [cat, mom]) { c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(1);
  G.uVig.value = 0.25; G.uTint.value.set(1, 1, 1); G.uLift.value = 0;
  bokeh.enabled = false; camera.fov = 30; bloom.strength = 0.18;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  moon.intensity = 0; lampLight.intensity = 0; lampShade.material.emissiveIntensity = 0.2;
  bulbs.forEach((b, i) => b.material.emissiveIntensity = 0.4 + 0.3 * Math.sin(gt * 3 + i));
  curtains.forEach((c, i) => { c.rotation.z = 0.03 * Math.sin(gt * 1.3 + i); });
  leaves.forEach((l, i) => { l.rotation.x = 0.06 * Math.sin(gt * 1.7 + i); });
  drawSkyline(0);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], push = true;
  const K = kn(name, lt);
  switch (name) {
    case 'title': {   // 舞台: 升降镜头从高处落下
      room.visible = false; stage.visible = true; skyDome.visible = false; stage.material.color.set('#bcd6e8');
      drawRays(gt, '#f3bfd2', '#f8dcb8'); scene.background = rays;
      girl.root.position.set(-1.05, 0, 0.2); girl.root.rotation.y = 0.3; girl.update(gt, { wave: true, mouth: 'laugh' });
      cat.root.position.set(1.0, 0, 0.5); cat.root.rotation.y = -0.35; cat.root.scale.setScalar(0.85);
      cat.update(gt, { hop: 1, eyes: lt > 1.3 ? 'wink' : 'happy', mouth: lt > 1.3 ? 'blep' : 'w', yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.3, 0]); bubble('嘿嘿，准备好\n被踩了吗？', x - 330, y + 380, x - 150, y + 200, lt - 1.3); });
      const k = smooth(lt / 1.6);
      camPos = [0, lerp(7.0, 2.2, k), lerp(11.5, 10.2, k)]; camTgt = [0, lerp(2.4, 1.5, k), 0]; camera.fov = 40;
      break;
    }
    case 'min1': {    // 大全景: 女孩熟睡, 猫从天而降, 踩下第一下
      girlLie();
      const woke = lt > 2.0;
      girl.update(gt, { lie: true, eyes: woke ? 'open' : 'closed', mouth: woke ? 'o' : 'smile', headYaw: 0, headPitch: 0.4, look: 0 });
      cat.root.position.set(-0.85, quiltTop, 0.05); cat.root.rotation.y = Math.PI / 2 + 0.3; cat.root.scale.setScalar(0.48);
      cat.update(gt, { dropY: drop(lt - 0.2) * 1.4, knead: K, kt: lt, yaw: 0.2, pitch: -0.45, eyes: lt > 1.4 && lt < 1.9 ? 'happy' : 'normal' });
      const k = smooth(lt / dur);
      camPos = [lerp(2.3, 1.8, k), lerp(5.9, 5.4, k), lerp(0.4, 0.1, k)]; camTgt = [-2.0, 1.0, 0.5]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.root, [0, -0.1, 0.4]); pop('噗', x + 120, y - 40, 90, PINK, lt - 1.5, 1.2); });
      L(() => { const [x, y] = proj(cat.root, [0, 0, 1.0]); pill('持证踩奶师 No.1', clamp(x, 200, 880), 1330, 36, ORANGE, '#fff', lt - 0.9); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('早上好~\n按摩师上岗！', x + 170, y - 120, x + 40, y, lt - 0.95, 1.9); });
      L(() => { const [x, y] = projW(-2.85, 1.7, 0); bubble('谁…谁在按我？', x + 200, y - 120, x + 60, y - 20, lt - 2.1); pop('？', x - 60, y - 80, 90, LAV, lt - 2.0); });
      break;
    }
    case 'min10': {   // 微距: 前景爪子踩踩踩, 景深从爪子跟焦到后面女孩的笑脸
      girlLie();
      girl.update(gt, { lie: true, eyes: lt > 2.2 ? 'happy' : 'open', mouth: lt > 2.2 ? 'laugh' : 'smile', headYaw: 0, headPitch: 0.4, look: 0 });
      cat.root.position.set(-0.85, quiltTop, 0.05); cat.root.rotation.y = Math.PI / 2 + 0.3; cat.root.scale.setScalar(0.48);
      cat.update(gt, { knead: K, kt: lt, yaw: 0.1, pitch: 0.15, eyes: 'happy' });
      const k = smooth(lt / dur);
      const tu = smooth((lt - 1.9) / 0.7);   // 先拍爪子, 再摇上去看猫的笑脸
      camPos = [lerp(1.5, 1.3, k), lerp(1.6, 2.0, tu), lerp(0.8, 0.6, k)]; camTgt = [-0.75, lerp(1.35, 1.75, tu), -0.05];
      camera.fov = 40;
      bokeh.enabled = true; bokeh.uniforms.focus.value = lerp(2.3, 2.4, tu); bokeh.uniforms.aperture.value = 0.012; bokeh.uniforms.maxblur.value = 0.014;
      push = false;
      const KS = kneadState(lt, K?.s, K?.rate || 1);
      L(() => {   // 每踩一下弹一个“踩”
        for (let j = 0; j <= KS.k; j++) {
          const age = lt - (K.s + j / K.rate); if (age > 0.6) continue;
          const [x, y] = proj(cat.legs[j % 2], [0, -0.45, 0.2]);
          pop(['哆♪', '来♪', '咪♪', '发♪', '唆♪', '啦♪', '西♪', '哆♪'][j % 8], x + (j % 2 ? 70 : -70), y - 30, 66, j % 2 ? PINK : ORANGE, age, 0.6);
        }
      });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.25, 0]); bubble('左脚！右脚！\n我是专业的', x + 60, 560, x, y, lt - 1.9, 99, { think: true }); });
      break;
    }
    case 'hour1': {   // 中景双人 + 环绕: 坐起来, 猫在腿上踩奶打呼噜
      girlSit(); quilt.visible = false;
      girl.update(gt, { sit: true, eyes: 'happy', mouth: 'laugh', headPitch: 0.25, headYaw: 0.35, pet: lt > 1.5 });
      cat.root.position.set(-1.55, 0.88, 0.05); cat.root.rotation.y = 0.55; cat.root.scale.setScalar(0.5);
      cat.update(gt, { knead: K, kt: lt, eyes: lt > 1.6 ? 'heart' : 'happy', yaw: 0.1, pitch: -0.05, tailAmp: 0.2 });
      const a = lerp(0.55, 0.95, smooth(lt / dur));
      camPos = camOrbit([-1.8, 1.2, 0], 5.6, 1.1, a); camTgt = [-1.85, 1.5, 0]; camera.fov = 40;
      L(() => { const [x, y] = proj(cat.headPivot, [0, 0.4, 0]); purrWaves(x, y, lt); pop('呼噜~', x + 150, y - 150, 58, ORANGE, lt - 0.6); });
      L(() => pill('踩奶+呼噜 = 很放松', 540, 1330, 42, MINT, '#fff', lt - 1.2));
      L(() => { const [x, y] = proj(girl.headG, [0, 0.9, 0]); bubble('我…是面团吗？', x + 120, y - 110, x, y, lt - 0.7, 1.3); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('揉揉面团~\n做个大面包！', x + 120, y - 330, x, y - 120, lt - 2.0); });
      break;
    }
    case 'day1': {    // 爪子特写急推, 再甩到女孩的表情
      girlSit(); quilt.visible = false;
      const whip = smooth((lt - 1.75) / 0.3);
      girl.update(gt, { sit: true, eyes: lt > 1.8 ? 'wince' : 'happy', mouth: lt > 1.8 ? 'wave' : 'smile', headPitch: 0.25, headYaw: 0.35 });
      cat.root.position.set(-1.55, 0.88, 0.05); cat.root.rotation.y = 0.55; cat.root.scale.setScalar(0.5);
      const cl = smooth((lt - 0.5) / 0.3);
      cat.update(gt, { knead: K, kt: lt, eyes: 'happy', claws: cl * (0.75 + 0.25 * Math.sin(lt * 12)), tailAmp: 0.2 });
      const zoom = smooth((lt - 0.45) / 0.35);
      camPos = [lerp(-0.4, 0.9, whip), lerp(1.2, 2.9, whip), lerp(1.9, 3.3, whip)];
      camTgt = [lerp(-1.4, -2.4, whip), lerp(0.95, 2.75, whip), lerp(0.25, 0.0, whip)];
      camera.fov = lerp(lerp(50, 32, zoom), 34, whip); push = false;
      L(() => { if (lt < 1.75) { const [x, y] = proj(cat.legs[1], [0, -0.42, 0.3]); pill('爪子伸出来了', x, y + 160, 42, PINK, '#fff', lt - 0.8);
        bubble('太舒服了\n爪子自己跑出来了', 600, 700, x, y - 200, lt - 0.9, 0.85, { think: true }); } });
      L(() => pop('嘶——', 760, 600, 96, PINK, lt - 1.95));
      L(() => { if (lt > 1.9) { const [x, y] = proj(girl.headG, [0.42, 0.65, 0.3]); sweat(x, y, lt - 2.0); bubble('痛并快乐着…', 560, 1250, x, y + 150, lt - 2.3); } });
      break;
    }
    case 'year1': {   // 高潮: 高速环绕, 日夜交替, 满屏爪印
      girlSit(); quilt.visible = false;
      drawSkyline(0.5 + 0.5 * Math.sin(lt * 7));
      const laugh = Math.sin(lt * 9) > 0;
      girl.update(gt, { sit: true, eyes: lt < 0.8 ? 'shock' : 'happy', mouth: lt < 0.8 ? 'o' : laugh ? 'laugh' : 'smile', headPitch: 0.15, headYaw: 0.3 * Math.sin(lt * 4), wave: lt > 1.0 });
      cat.root.position.set(-1.55, 0.88, 0.05); cat.root.rotation.y = 0.55; cat.root.scale.setScalar(0.5);
      cat.update(gt, { knead: K, kt: lt, eyes: 'happy', hop: 0.4, tailAmp: 0.35 });
      const a = lerp(0.2, 2.2, smooth(lt / dur));
      camPos = camOrbit([-1.8, 1.2, 0], lerp(7.0, 5.8, smooth(lt / dur)), 2.8, a); camTgt = [-1.8, 1.5, 0]; camera.fov = 42;
      hemi.intensity = 1.5 - 0.4 * (0.5 + 0.5 * Math.sin(lt * 7));
      L(() => {   // 爪印越盖越多 (越来越快)
        const r = rng(77), cols = ['#f05a8a', '#f0a022', '#b077e6', '#4aa3e8'];
        for (let i = 0; i < 90; i++) {
          const t0 = 3.4 * Math.sqrt(i / 90), x = 80 + r() * 920, y = 240 + r() * 1150, rot = (r() - 0.5) * 1.2, c = cols[i % 4];
          const age = lt - t0; if (age < 0) continue;
          pawPrint(x, y, 1.1 * back(age / 0.25) + 0.2 * (age < 0.2 ? 0 : 0), rot, c, 0.75);
        }
      });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('全年无休！\n踩奶打卡 ✓', x + 150, y - 160, x, y, lt - 0.8, 1.5); });
      L(() => { const [x, y] = proj(girl.headG, [0, 0.9, 0]); bubble('我成了猫的床垫！', x + 100, y - 120, x, y, lt - 2.3); });
      L(() => {   // 日历: 1月 → 12月
        const m = Math.min(12, 1 + Math.floor(lt / dur * 13)), x = 880, y = 300;
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - 110, y - 90, 220, 200, 22); ctx.fill();
        ctx.fillStyle = '#e8587e'; ctx.beginPath(); ctx.roundRect(x - 110, y - 90, 220, 60, [22, 22, 0, 0]); ctx.fill();
        txt('日历', x, y - 60, 32, '#fff'); txt(`${m}月`, x, y + 30, 80 * (0.85 + 0.15 * back(((lt / dur * 13) % 1) / 0.4)), INK);
      });
      break;
    }
    case 'why1': {    // 科普台: 小猫踩妈妈肚子 (闪回)
      room.visible = false; stage.visible = true; skyDome.visible = false; stage.material.color.set('#c7b2f0');
      drawRays(gt, '#cdb8f2', '#e4d8fb'); scene.background = rays;
      mom.root.position.set(0.55, 0.55, -0.2); mom.root.rotation.set(0, 0, Math.PI / 2); mom.root.scale.setScalar(1.05);
      mom.update(gt, { eyes: 'happy', yaw: 0.1, tilt: -0.1, tailAmp: 0.08 });
      mom.headPivot.rotation.z += 0.0;
      cat.root.position.set(0.85, 0, 0.35); cat.root.rotation.y = -1.25; cat.root.scale.setScalar(0.42);
      cat.update(gt, { knead: K, kt: lt, eyes: 'happy', pitch: -0.15, dropY: drop(lt) });
      milk.forEach((m, i) => { const u = ((lt * 0.7 + i / 6) % 1); m.visible = lt > 0.8; m.position.set(0.35 + 0.15 * Math.sin(i * 2), 0.35 + u * 1.8, 0.2 + 0.2 * Math.cos(i)); m.scale.setScalar(Math.sin(Math.PI * u) + 0.01); });
      G.uTint.value.set(1.04, 1.0, 0.95);
      const k = smooth(lt / dur);
      camPos = [lerp(0.6, 0.3, k), lerp(2.0, 1.7, k), lerp(9.0, 8.0, k)]; camTgt = [-0.15, 1.0, 0]; camera.fov = 42;
      L(() => pill('小时候', 540, 300, 44, LAV, '#fff', lt - 0.2));
      L(() => pill('踩踩妈妈肚子 → 刺激乳汁流出', 540, 420, 40, '#ffffff', INK, lt - 1.0));
      L(() => pill('长大后：吃饱、放松时还会踩', 540, 530, 40, '#ffffff', INK, lt - 2.2));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('妈！开饭啦！', x - 80, y - 170, x, y, lt - 0.7, 1.8); });
      L(() => { const [x, y] = proj(mom.headPivot, [0, 0.5, 0.6]); bubble('又来了…', x + 40, y - 260, x, y - 40, lt - 2.6); });
      break;
    }
    case 'why2': {    // 科普台: 巨大肉垫 + 气味腺
      room.visible = false; stage.visible = true; skyDome.visible = false; stage.material.color.set('#c7b2f0');
      drawRays(gt, '#cdb8f2', '#e4d8fb'); scene.background = rays;
      bigPaw.visible = true; bigPaw.position.set(0, lift(lt), 0); bigPaw.rotation.set(-0.08 + 0.05 * Math.sin(lt * 2), 0.3 * Math.sin(lt * 0.8), 0);
      scentPts.material.uniforms.uTime.value = gt;
      function lift(lt) { return (1 - bounce(clamp(lt / 0.7))) * 4; }
      const k = smooth(lt / dur);
      camPos = camOrbit([0, 1.4, 0], lerp(8.4, 7.4, k), 0.6, lerp(-0.25, 0.2, k)); camTgt = [0, 1.9, 0]; camera.fov = 40;
      bloom.strength = 0.3;
      L(() => { const [x, y] = proj(bigPaw, [0.45, 1.35, 0.7]); pill('气味腺', Math.min(x + 160, 900), y - 140, 46, LAV, '#fff', lt - 0.9);
        if (lt > 0.9) { ctx.strokeStyle = LAV; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(Math.min(x + 160, 900) - 40, y - 110); ctx.lineTo(x + 10, y - 10); ctx.stroke(); } });
      L(() => pill('你身上 = 它的味道', 540, 1330, 44, PINK, '#fff', lt - 2.0));
      L(() => pop('这是我的人', 540, 330, 70, ORANGE, lt - 2.6));
      L(() => stamp('已盖章', 760, 560, lt - 3.0));
      break;
    }
    case 'tip': {     // 中景慢推: 铺毯子, 猫踩毯子, 女孩摸猫
      girlSit(); quilt.visible = false;
      const bl = 1 - bounce(clamp((lt - 0.15) / 0.6));
      blanket.visible = true; blanket.position.set(-1.6, 0.93 + bl * 3, 0); blanket.rotation.y = 0.2 + bl;
      girl.update(gt, { sit: true, eyes: 'happy', mouth: 'smile', headPitch: 0.25, headYaw: 0.35, pet: lt > 1.6, reach: lt > 0.6 && lt <= 1.6 });
      cat.root.position.set(-1.55, 1.06, 0.05); cat.root.rotation.y = 0.55; cat.root.scale.setScalar(0.5);
      cat.update(gt, { knead: K, kt: lt, eyes: 'happy', dropY: drop(lt - 0.75) * 0.8, tailAmp: 0.18 });
      if (lt < 0.75) cat.root.visible = false;
      const k = smooth(lt / dur);
      camPos = camOrbit([-1.8, 1.2, 0], lerp(6.2, 5.4, k), 1.0, 0.75); camTgt = [-1.9, 1.5, 0]; camera.fov = 40;
      L(() => { const [x, y] = proj(girl.headG, [0, 0.9, 0]); bubble('给你垫个毯子~', x + 60, y - 120, x, y, lt - 0.2, 1.4); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('毯子也行！\n但要有你的味道', x - 260, y - 60, x - 80, y + 40, lt - 1.9); });
      ['✓ 垫一条厚毯子', '✓ 定期修剪指甲', '✗ 别推开或凶它'].forEach((s, i) =>
        L(() => pill(s, 760, 330 + i * 110, 40, i < 2 ? '#ffffff' : '#ffe1ea', i < 2 ? MINT : PINK, lt - 0.5 - i * 0.6)));
      break;
    }
    case 'turn': {    // 夜晚: 台灯暖光, 猫慢慢踩几下后趴下睡, 镜头慢推到两张睡脸
      girlLie(); drawSkyline(1);
      hemi.intensity = 1.0; hemi.color.set('#8fa0e0'); hemi.groundColor.set('#4a3a6a'); sun.intensity = 0.35; sun.color.set('#9fb4ff');
      lampLight.intensity = 14; lampShade.material.emissiveIntensity = 1.6; moon.intensity = 2.5; bloom.strength = 0.45;
      bulbs.forEach((b, i) => b.material.emissiveIntensity = 1.6 + 0.5 * Math.sin(gt * 2 + i));
      G.uTint.value.set(1.05, 0.98, 1.02); G.uVig.value = 0.45;
      girl.update(gt, { lie: true, eyes: 'closed', mouth: 'smile', headYaw: 0, headPitch: 0.4 });
      const lie = smooth((lt - 2.7) / 0.9);
      cat.root.position.set(-0.9, quiltTop, 0.05); cat.root.rotation.y = Math.PI / 2 + 0.3; cat.root.scale.setScalar(0.48);
      cat.update(gt, { knead: K, kt: lt, eyes: lt > 2.4 ? 'sleep' : 'happy', lie, pitch: -0.4 * (1 - lie) });
      hearts.forEach((h, i) => { h.visible = lt > 2.0; const u = ((lt - 2.0) * 0.25 + i / 14) % 1; h.position.set(-1.9 + Math.sin(i * 2.1) * 1.0, 1.5 + u * 2.4, Math.cos(i * 1.7) * 0.9); h.scale.setScalar(0.28 * Math.sin(Math.PI * u) + 0.01); });
      const k = smooth(lt / dur);
      camPos = [lerp(2.8, 1.2, k), lerp(6.4, 5.2, k), lerp(1.4, 0.3, k)]; camTgt = [lerp(-1.6, -2.1, k), 1.05, 0.45]; camera.fov = 40;
      L(() => { if (lt > 3.4) { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); const a = lt - 3.4; [0, 1, 2].forEach(j => pop('z', x - 40 + j * 40, y - j * 50, 50 + j * 12, '#9fb4ff', a - j * 0.25)); } });
      L(() => pill('像回到了妈妈身边', 540, 1300, 44, MINT, '#fff', lt - 3.0));
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('就这儿…\n最安心了', x + 150, y - 150, x, y, lt - 1.6, 1.8, { think: true, size: 40 }); });
      L(() => { const [x, y] = projW(-2.85, 1.7, 0); bubble('晚安，小面包', x + 160, y - 110, x, y, lt - 3.7, 99, { think: true, size: 38 }); });
      break;
    }
    case 'end': {     // 粉色舞台: 还原截图构图
      room.visible = false; stage.visible = true; skyDome.visible = false; stage.material.color.set('#bcd6e8');
      drawRays(gt, '#f3bfd2', '#f8dcb8'); scene.background = rays;
      girl.root.position.set(-0.95, 0, 0.1); girl.root.rotation.y = 0.35; girl.update(gt, { eyes: 'happy', mouth: 'laugh', pet: true, headYaw: 0.25, headTilt: 0.1 });
      cat.root.position.set(0.75, 0, 0.6); cat.root.rotation.y = -0.4; cat.root.scale.setScalar(0.85);
      cat.update(gt, { eyes: lt > 1.4 ? 'wink' : 'happy', mouth: 'blep', yaw: 0.25 + 0.15 * Math.sin(lt * 2), tilt: -0.15 + 0.1 * Math.sin(lt * 2.5), knead: { s: 0.6, rate: 1.4 }, kt: lt });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.4, 0.5 + u * 4.5, Math.cos(i * 1.3) * 1.0); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.2, 0]); bubble('明天继续\n准时上班！', x - 30, y - 170, x, y, lt - 1.4); });
      camPos = [0, 1.9, 10.6]; camTgt = [0, 1.75, 0]; camera.fov = 40;
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, push };
}

const SHAKE = { year1: 0.035 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const name = SCENES[i][0], dur = SCENES[i][1], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, push: doPush } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动; 温柔段晃得更轻
  const soft = ['turn', 'why1', 'why2', 'end'].includes(name);
  const push = doPush ? 1 - 0.05 * (lt / dur) - (soft ? 0.07 : 0.14) * (1 - back(lt / 0.45)) : 1 - 0.06 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'min1' && lt > 0.85 && lt < 1.1 ? 0.06 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = (name === 'min10' || name === 'day1') ? 0.025 : soft ? 0.08 : 0.14;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back((lt - 0.15) / 0.5);
    if (a > 0) {
      ctx.save(); ctx.translate(540, 520); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 38); ctx.fill();
      txt('假如你家猫', 0, -60, 74, INK); txt('每分钟踩你一下', 0, 52, 88, ORANGE); ctx.restore();
    }
    if (lt > 0.6) txt('会发生什么？', 540, 760, 78 * back((lt - 0.6) / 0.4), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('被猫踩，', 540, 330, 70, '#ffffff', '#c23f74', 12);
    txt('是被它当成了家人', 540, 430, 76, '#ffffff', '#c23f74', 12);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家猫踩过你吗？', 540, 1540, 60, INK, '#ffffff', 10);
    txt('评论区晒一晒 ↓', 540, 1640, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(name, lt, dur);
  drawCaption(name, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${(soft ? 0.45 : 0.75) * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
