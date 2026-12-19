// 《假如你能读懂你家猫咪的眼神》 3D 版 — three.js 场景 + 眼神解码器 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 解读率起, 解读率止, 字幕, 英文, 读懂, 提示, 翻译气泡]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.8, 'slowblink', 0, 15, '慢慢地眨一下眼\n＝“我信任你”', 'A slow blink means: "I trust you."', '我信任你', '慢慢眨回去', '我信任你 ♥'],
  [3.4, 'halfclose', 15, 30, '眯着眼、眼神软软的\n＝很放松，很舒服', 'Soft, half-closed eyes: relaxed and content.', '好舒服', '继续摸头', '别停~'],
  [3.4, 'bigpupil', 30, 45, '瞳孔突然变得又圆又大\n＝兴奋了，准备扑！', 'Pupils suddenly big and round: excited, ready to pounce!', '兴奋', '小心你的手', '我要扑了！'],
  [3.4, 'slit', 45, 58, '瞳孔缩成一条细缝\n多半只是光太亮了', 'Slit-thin pupils: most often just bright light.', '太亮了', '配合耳朵一起看', '好晒…'],
  [3.4, 'wide', 58, 72, '眼睛瞪得溜圆 + 飞机耳\n＝害怕了，想躲起来', 'Wide eyes plus flattened ears: scared, wants to hide.', '害怕', '别追，让它躲', '那是什么怪物！'],
  [3.4, 'stare', 72, 86, '一直盯着你、不眨眼\n＝在警戒，别跟它硬瞪', "A hard, unblinking stare: on alert. Don't stare back.", '警戒中', '轻轻移开视线', '……'],
  [3.8, 'bowl', 86, 100, '看你→看碗→再看你\n意思大概是：饭呢？', "You, the bowl, you again: \"Where's dinner?\"", '饭呢', '该开饭了', '饭呢？？'],
  [4.6, 'why', 0, 0, '在猫的世界里，直直瞪眼像挑衅\n慢慢眨眼，才是“我没有敌意”', 'Among cats, a hard stare is a challenge; a slow blink says "no threat."', '', '', ''],
  [5.0, 'back', 100, 100, '研究发现：你对猫慢慢眨眼\n它更愿意眨回来，也更愿意靠近你', 'A study found cats blink back, and come closer, when people slow-blink at them.', '我也爱你', '无', ''],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DECODE = new Set(['slowblink', 'halfclose', 'bigpupil', 'slit', 'wide', 'stare', 'bowl']);
const DANMAKU = ['饭呢哈哈哈', '我家猫天天这样', '原来慢眨眼是爱我', '已经对猫眨眼了', '它眨回来了！！', '猫语十级', '+1',
  '涨知识了', '难怪不能瞪它', '扫地机器人是猫的天敌', '哈哈哈哈哈', 'awsl', '眼神杀', '快去开罐头'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

// ------------------------------------------------------------------ renderer + 滤镜
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.006, maxblur: 0.02 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
// 猫眼滤镜: 二色视觉 / 夜视增亮 / 广角畸变 / 去饱和; uSplit 左边保持人眼, 右边是猫眼
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uCat: { value: 0 }, uSplit: { value: 1 }, uNight: { value: 0 },
              uBarrel: { value: 0 }, uDesat: { value: 0 }, uVig: { value: 0.25 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uCat, uSplit, uNight, uBarrel, uDesat, uVig; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 catColor(vec3 c){
      vec3 d = vec3(dot(c, vec3(0.625,0.375,0.0)), dot(c, vec3(0.70,0.30,0.0)), dot(c, vec3(0.0,0.30,0.70)));
      float l = dot(d, vec3(0.299,0.587,0.114)); return mix(d, vec3(l), 0.25); }
    void main(){
      vec2 d = vUv - 0.5; float r2 = dot(d*vec2(1.0,1.78), d*vec2(1.0,1.78));
      vec2 uv = 0.5 + d*(1.0 - uBarrel*0.16*r2);
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (vUv.x > uSplit) {
        c = mix(c, catColor(c), uCat);
        vec3 nb = pow(c*5.0, vec3(0.8)); float l = dot(nb, vec3(0.299,0.587,0.114));
        nb = mix(vec3(l), nb, 0.35)*vec3(0.9,1.05,0.98) + (hash(vUv*vec2(1080.,1920.)+fract(uTime*7.)*91.)-0.5)*0.08;
        c = mix(c, nb, uNight);
        float l2 = dot(c, vec3(0.299,0.587,0.114)); c = mix(c, vec3(l2), uDesat);
      }
      if (uSplit > 0.002 && uSplit < 0.998 && abs(vUv.x - uSplit) < 0.0025) c = vec3(1.0);
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#9fb4ff', 0, 12); moon.position.set(1.4, 3.2, -2.6); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 + 道具
const room = new THREE.Group(); scene.add(room);
let glassMat;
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
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 珊瑚红沙发 (红色在猫眼里会变暗)
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 + 绿植
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 电视 (左墙)
const tvScreen = canvasTex(320, 200, () => {});
{
  const stand = box(0.8, 0.7, 2.0, '#a98ad8', 0.06); stand.position.set(-3.15, 0.35, -0.6); room.add(stand);
  const tv = box(0.12, 1.1, 1.8, '#2a2232', 0.04); tv.position.set(-3.2, 1.35, -0.6); room.add(tv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.95), new THREE.MeshBasicMaterial({ map: tvScreen }));
  scr.rotation.y = Math.PI / 2; scr.position.set(-3.13, 1.35, -0.6); room.add(scr);
}
function drawTV(t) {
  const g = tvScreen.userData.g; g.fillStyle = '#8fd0f7'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#7cc47e'; g.fillRect(0, 140, 320, 60);
  const x = 60 + ((t * 80) % 220);                                   // 电视里一只小鸟飞过
  g.fillStyle = '#f2c94c'; g.beginPath(); g.ellipse(x, 70 + 10 * Math.sin(t * 6), 22, 14, 0, 0, 7); g.fill();
  g.fillStyle = '#e8676f'; g.beginPath(); g.moveTo(x + 20, 66); g.lineTo(x + 34, 72); g.lineTo(x + 20, 78); g.fill();
  g.fillStyle = '#ffffff'; g.font = `28px ${FONT}`; g.fillText('小鸟频道', 12, 34);
  tvScreen.needsUpdate = true;
}
// 地毯上的三颗球 + 食盆 + 小鱼干
const balls = [['#e8333f', 0.75, 0.26, 0.9], ['#3d7fe0', -0.35, 0.26, 1.15], ['#f2c93a', 0.2, 0.2, 0.25]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); room.add(b); return b;
});
const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(1.2, 0.1, 2.3); room.add(bowl);
const treat = new THREE.Group(); treat.position.set(1.2, 0.24, 2.3); room.add(treat);
{ const b = box(0.26, 0.1, 0.12, '#f39a5d', 0.04); treat.add(b); const t = mesh(new THREE.ConeGeometry(0.08, 0.12, 4), std('#f39a5d')); t.rotation.z = Math.PI / 2; t.position.x = -0.17; treat.add(t); }
// 扫地机器人 (吓猫用) + 阳光光柱
const robot = new THREE.Group(); scene.add(robot);
{
  const b = mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.22, 40), std('#f4f1f6', { roughness: 0.4 })); b.position.y = 0.13; robot.add(b);
  const top = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 40), std('#8fd6c8')); top.position.y = 0.26; robot.add(top);
  const bump = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 20), std('#5b5f78')); bump.position.set(0, 0.29, 0.18); robot.add(bump);
  for (const sx of [-1, 1]) { const e = box(0.1, 0.05, 0.03, '#2a2232', 0.01); e.position.set(sx * 0.16, 0.16, 0.56); robot.add(e); }
}
const robotLed = mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff4d6d' })); robotLed.position.set(0, 0.3, 0.35); robot.add(robotLed);
const brushes = []; for (const sx of [-1, 1]) { const g = new THREE.Group(); g.position.set(sx * 0.4, 0.03, 0.4); robot.add(g); for (let i = 0; i < 3; i++) { const br = box(0.32, 0.02, 0.04, '#c9b3f0', 0.01); br.rotation.y = i * Math.PI / 3; g.add(br); } brushes.push(g); }
const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7, 1.6), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }));
beam.position.set(1.2, 2.2, -1.2); beam.rotation.set(0.5, 0, 0.18); scene.add(beam);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 设计 G: 外翘短发 + 樱桃红发箍 · 樱桃卫衣 + 阔腿裤; 小猫同款发箍 + 抹茶樱桃领巾
const catG = makeCatFor('G'); scene.add(catG.root);
const cat = { root: catG.root, headPivot: catG.raw.headPivot, update: (t, o) => catG.update(t, o) };
const girl = makeGirl('G'); scene.add(girl.root);
const person = { root: girl.root, update(t, o = {}) {   // 慢眨眼 = 闭眼; 摸头 = 右手往前伸
  const q = { ...o }; if (o.blink) q.sleep = true;
  if (o.pet) { q.armRZ = 0.25; q.armRX = -1.35 + 0.12 * Math.sin(t * 5); }
  girl.root.visible = true; girl.update(t, q);
} };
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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// 眼神解码器: 两只眼睛上的扫描框 → “解码中” → 翻译气泡
function decoder(sc, lt, gt) {
  const say = sc[8]; if (!say) return;
  const [ex, ey] = proj(cat.headPivot, [0, 0.62, 0.6]);
  const [rx] = proj(cat.headPivot, [0.55, 0.62, 0.6]);
  const half = clamp(Math.abs(rx - ex), 70, 420);
  const scan = clamp((lt - 0.15) / 0.5), done = lt > 1.0;
  if (scan > 0) {
    const a = back(scan), bw = half * 1.25 * a, bh = half * 0.6 * a;
    ctx.strokeStyle = done ? '#2ee6a6' : '#57e3ff'; ctx.lineWidth = 8;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath(); ctx.moveTo(ex + sx * bw, ey + sy * bh * 0.4); ctx.lineTo(ex + sx * bw, ey + sy * bh); ctx.lineTo(ex + sx * bw * 0.75, ey + sy * bh); ctx.stroke();
    }
    if (!done) {   // 扫描线上下扫
      const yy = ey + bh * Math.sin(gt * 9);
      ctx.fillStyle = 'rgba(87,227,255,0.45)'; ctx.fillRect(ex - bw, yy - 4, bw * 2, 8);
      txt('眼神解码中' + '.'.repeat(1 + Math.floor(gt * 6) % 3), ex, ey - bh - 46, 40, '#ffffff', '#1f6f8a', 8);
    }
  }
  if (done) {   // 翻译气泡
    const age = lt - 1.0, k = back(age / 0.35), fs = 54;
    ctx.font = `${fs}px ${FONT}`; const w = ctx.measureText(say).width + 80, h = 110;
    const bx = clamp(ex, w / 2 + 30, W - w / 2 - 30), by = clamp(ey - half * 0.6 - 150, 420, 1300) + 6 * Math.sin(age * 3);
    ctx.save(); ctx.translate(bx, by); ctx.scale(k, k);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 40); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, h / 2 - 4); ctx.lineTo(clamp(ex - bx, -w / 2 + 40, w / 2 - 40) * 0.4, h / 2 + 46); ctx.lineTo(26, h / 2 - 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-26, h / 2); ctx.lineTo(clamp(ex - bx, -w / 2 + 40, w / 2 - 40) * 0.4, h / 2 + 46); ctx.lineTo(26, h / 2); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-30, h / 2 - 10, 60, 8);
    txt('翻译', -w / 2 + 50, -h / 2 - 2, 26, '#fff', PINK, 10);
    txt(say, 0, 4, fs, INK);
    ctx.restore();
  }
}
function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , read, tip] = sc;
  if (!read) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('眼神解读率', x, y, 46, '#fff', INK, 8, 'left');
  txt('E Y E   D E C O D E R', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`读懂: ${read}`, `提示: ${tip}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(isBack ? '双向奔赴' : '+1 眼神密码', x + 120, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.bowl] + 1.2, end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 2.0), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 120 + Math.floor(r() * 5) * 46;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
// 慢眨眼曲线: t0 开始, 0.7s 闭上, 停 0.35s, 0.7s 睁开
const slowBlink = (lt, t0) => 1 - smooth((lt - t0) / 0.7) + smooth((lt - t0 - 1.05) / 0.7);

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false;
  robot.visible = false; beam.material.opacity = 0; bowl.position.set(1.2, 0.1, 2.3); hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  G.uCat.value = 0; G.uSplit.value = 1; G.uNight.value = 0; G.uBarrel.value = 0; G.uDesat.value = 0; G.uVig.value = 0.25;
  bokeh.enabled = false; camera.fov = 34;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); moon.intensity = 0; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  const BP = name === 'title' ? [[0.75, 0, 0.9], [-0.35, 0, 1.15], [0.2, 0, 0.25]] : [[2.0, 0, -1.4], [1.6, 0, -1.9], [-2.2, 0, -1.6]];
  balls.forEach((b, i) => { b.position.set(...BP[i]); b.position.y = b.geometry.parameters.radius + 0.04 * Math.abs(Math.sin(gt * 3 + i)); });
  drawTV(gt);
  const d = drop(lt);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      cat.root.position.set(0.75, 0, 0.6); cat.root.rotation.y = -0.35;
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), pupil: 0.7 + 0.3 * Math.sin(lt * 3) });
      person.root.position.set(-0.95, 0, 0.2); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'slowblink': {   // 猫看着主人, 慢慢眨一下
      cat.root.position.set(0.45, 0, 0.9); cat.root.rotation.y = -0.2;
      cat.update(gt, { dropY: d, open: slowBlink(lt, 0.9), yaw: -0.2, tilt: 0.12 * Math.sin(lt * 1.2), pupil: 0.75, look: -0.5 });
      person.root.position.set(-0.8, 0, -1.2); person.root.rotation.y = 0.45; person.update(lt, { headYaw: 0.25 });
      camPos = [1.3, 2.0, 8.6]; camTgt = [-0.1, 1.55, 0];
      L(() => { if (lt > 0.9 && lt < 2.6) pop('慢——慢——眨', 540, 1390, 56, LAV, lt - 0.9); });
      break;
    }
    case 'halfclose': {   // 主人摸头, 猫眯眼, 头往手里蹭
      cat.root.position.set(0.35, 0, 0.7); cat.root.rotation.y = -0.45;
      cat.update(gt, { dropY: d, eyes: lt > 0.6 ? 'half' : 'normal', tilt: -0.22 + 0.1 * Math.sin(lt * 4), yaw: 0.25, ears: 0.15, pupil: 0.6 });
      person.root.position.set(-0.55, 0, 0.35); person.root.rotation.y = 0.75; person.update(lt, { pet: lt > 0.3, headYaw: 0.1 });
      camPos = [1.8, 2.1, 8.4]; camTgt = [0.0, 1.5, 0.4];
      L(() => { const [x, y] = proj(cat.headPivot, [0.6, 0.9, 0]); for (let i = 0; i < 3; i++) pop('呼噜', x + 60 + i * 30, y - 40 - i * 70 - 10 * Math.sin(gt * 4 + i), 44 - i * 6, PINK, lt - 0.8 - i * 0.3); });
      break;
    }
    case 'bigpupil': {    // 球滚过来, 瞳孔放大, 屁股扭扭, 扑
      const k = smooth((lt - 0.4) / 0.9), pounce = smooth((lt - 2.6) / 0.35);
      balls[0].position.set(lerp(2.2, 0.55, smooth(lt / 1.2)), 0.26, 1.9); balls[0].rotation.z = lt * 4;
      cat.root.position.set(lerp(-0.2, 0.2, pounce), pounce * 0.6 * Math.sin(Math.PI * pounce), lerp(0.4, 1.1, pounce)); cat.root.rotation.y = 0.45;
      cat.root.rotation.z = lt > 1.4 && lt < 2.6 ? 0.07 * Math.sin(lt * 22) : 0;
      cat.update(gt, { dropY: d - 0.12 * smooth((lt - 1.2) / 0.3), pupil: lerp(0.3, 1, k), eyes: 'wide', yaw: 0.3, pitch: 0.12, look: 0.6, ears: 0.1, noBlink: true });
      camPos = [1.4, 1.6, 7.2]; camTgt = [0.5, 1.0, 1.0];
      L(() => pill('瞳孔 ↑  兴奋值 ↑', 540, 1240, 44, PINK, '#fff', lt - 0.9));
      L(() => pill('（光线暗时瞳孔也会变大）', 540, 1330, 32, 'rgba(66,38,63,0.75)', '#fff', lt - 1.4));
      L(() => pop('扭扭', 300, 860, 60, LAV, lt > 1.4 && lt < 2.6 ? lt - 1.4 : -1));
      L(() => pop('扑！', 680, 640, 130, '#ff3d6e', lt - 2.65));
      break;
    }
    case 'slit': {        // 阳光照进来, 瞳孔缩成细缝
      const k = smooth((lt - 0.3) / 0.9);
      sun.intensity = lerp(2.3, 4.2, k); sun.color.set('#fff2c4'); hemi.color.set('#fff3dc'); hemi.intensity = lerp(1.5, 1.9, k);
      beam.material.opacity = 0.18 * k * (0.85 + 0.15 * Math.sin(gt * 3));
      glassMat.color.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#fff6c8'), k));
      cat.root.position.set(0.9, 0, -0.6); cat.root.rotation.y = -0.15;
      cat.update(gt, { dropY: d, pupil: lerp(0.85, 0.04, k), yaw: 0.1, pitch: -0.05, tilt: 0.08 * Math.sin(lt * 1.3) });
      camPos = [-0.2, 1.8, 6.4]; camTgt = [0.7, 1.4, -0.6];
      L(() => pill('光很亮 → 瞳孔变细', 540, 1230, 44, '#e8a33a', '#fff', lt - 0.9));
      L(() => pill('耳朵放松 ＝ 只是在晒太阳', 540, 1320, 36, MINT, '#fff', lt - 1.7));
      break;
    }
    case 'wide': {        // 扫地机器人开过来: 瞪圆眼 + 飞机耳 + 往后缩
      const k = smooth((lt - 0.2) / 1.4), scare = smooth((lt - 0.9) / 0.25);
      robot.visible = true; robot.position.set(lerp(-2.4, -0.45, k), 0, lerp(2.2, 1.5, k)); robot.rotation.y = 0.9 + 0.2 * Math.sin(gt * 2);
      brushes.forEach((b, i) => b.rotation.y = gt * 14 * (i ? 1 : -1)); robotLed.visible = (gt % 0.5) < 0.3;
      cat.root.position.set(lerp(0.75, 1.05, scare) + 0.025 * scare * Math.sin(gt * 70), 0, lerp(0.6, 0.1, scare)); cat.root.rotation.y = -0.55;
      cat.update(gt, { dropY: d - 0.1 * scare, eyes: lt > 0.9 ? 'wide' : 'normal', pupil: lt > 0.9 ? lerp(0.5, 1, scare) : undefined, ears: scare, yaw: -0.15, mouth: lt > 0.9 ? 'o' : 'w', noBlink: lt > 0.9 });
      camPos = [0.0, 2.2, 8.4]; camTgt = [0.3, 0.9, 0.9];
      L(() => { const [x, y] = proj(robot, [0, 0.6, 0]); pop('嗡嗡嗡', x, y, 50, '#6f7896', lt - 0.3); });
      L(() => { const [x, y] = proj(cat.headPivot, [0, 1.7, 0]); pop('！！', x, Math.max(y + 120, 380), 100, '#ff3d6e', lt - 0.95); });
      L(() => pill('飞机耳 ✈', 540, 1240, 44, SKY, '#fff', lt - 1.5));
      break;
    }
    case 'stare': {       // 猫死死盯着镜头(就是你), 不眨眼, 镜头越推越近
      cat.root.position.set(0, 0, 0.6);
      const look = lt > 2.4 ? smooth((lt - 2.4) / 0.4) : 0;
      cat.update(gt, { dropY: d, pupil: 0.45, noBlink: true, yaw: 0.5 * look, tilt: 0, look: 0, ears: 0.25 });
      camPos = [0, 1.3, lerp(7.6, 4.8, smooth(lt / 2.4))]; camTgt = [0, 1.25, 0.6];
      bokeh.enabled = true; bokeh.uniforms.focus.value = 3.2; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.014;
      G.uVig.value = lerp(0.25, 0.7, smooth(lt / 2.4));
      L(() => pill(`眨眼次数：0`, 540, 1240, 42, 'rgba(66,38,63,0.8)', '#fff', lt - 0.5));
      L(() => pop('盯——', 820, 560, 72, LAV, lt < 2.4 ? lt - 0.4 : -1));
      L(() => pill('移开视线 ＝ “我没恶意”', 540, 1330, 38, MINT, '#fff', lt - 2.5));
      break;
    }
    case 'bowl': {        // 看你 → 看碗 → 再看你
      bowl.position.set(1.25, 0.1, 1.25); treat.visible = false;
      cat.root.position.set(0.4, 0, 0.3); cat.root.rotation.y = -0.15;
      const ph = lt < 1.0 ? 0 : lt < 1.9 ? 1 : lt < 2.8 ? 2 : 3;
      const tgt = [[-0.75, -0.1], [0.75, 0.5], [-0.75, -0.1], [-0.75, -0.1]][ph];
      const sw = smooth(((lt < 1 ? lt : (lt - 1) % 0.9)) / 0.25);
      const prev = [[0, 0], [-0.75, -0.1], [0.75, 0.5], [-0.75, -0.1]][ph];
      cat.update(gt, { dropY: d, yaw: lerp(prev[0], tgt[0], sw), pitch: lerp(prev[1], tgt[1], sw), look: tgt[0] < 0 ? -1 : 1, lookY: tgt[1] > 0 ? 1 : 0, pupil: 0.95,
                       tilt: ph === 3 ? 0.3 : 0, mouth: ph === 3 ? 'o' : 'w', hop: ph === 3 ? 0.5 : 0 });
      person.root.position.set(-0.75, 0, 0.1); person.root.rotation.y = 0.5; person.update(lt, { headYaw: 0.3 });
      camPos = [0.9, 2.4, 10.2]; camTgt = [0.3, 1.4, 1.0];
      L(() => { const [x, y] = proj(person.root, [0, 3.4, 0]); pill('看你', clamp(x, 150, 930), y, 44, LAV, '#fff', lt - 0.4); });
      L(() => { const [x, y] = proj(bowl, [0, 0.4, 0]); pill('看碗', clamp(x, 150, 930), y - 60, 44, SKY, '#fff', lt - 1.1); });
      L(() => { const [x, y] = proj(person.root, [0, 3.4, 0]); pill('再看你', clamp(x, 150, 930), y + 100, 44, PINK, '#fff', lt - 2.0); });
      L(() => { const [x, y] = proj(bowl, [0, 0.2, 0]); pop('空的', clamp(x, 150, 930), y + 50, 46, '#9a7ac8', lt - 1.3); });
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: d, yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), pupil: 0.7, open: (lt % 2.2) > 1.2 && (lt % 2.2) < 2.0 ? slowBlink((lt % 2.2), 1.2) : undefined });
      ['直直瞪眼 ＝ 挑战', '移开视线 ＝ 礼貌', '慢慢眨眼 ＝ 友好', '瞳孔大小 ＝ 光线 + 情绪']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 42, '#ffffff', INK, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {        // 主人先慢眨眼, 猫慢眨回来, 然后走过来
      const w = clamp((lt - 2.8) / 1.8);
      person.root.position.set(-0.9, 0, -0.3); person.root.rotation.y = 0.55;
      const pb = lt > 0.5 && lt < 1.3;
      person.update(lt, { blink: pb, headYaw: 0.2, reach: w >= 1 });
      cat.root.position.set(lerp(0.9, 0.05, smooth(w)), 0, lerp(0.9, 0.6, w)); cat.root.rotation.y = -0.9 + 0.3 * w;
      cat.update(gt, { open: lt < 2.8 ? slowBlink(lt, 1.4) : undefined, eyes: lt > 3.2 ? 'happy' : 'normal', walk: w > 0 && w < 1 ? 1 : 0, yaw: -0.2, pupil: lt > 3.2 ? undefined : 0.8, tilt: 0.15 * Math.sin(lt) });
      if (lt > 2.4) hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.4 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      hemi.color.set('#ffe6d6');
      camPos = [0.3, 2.2, 10.0]; camTgt = [0.1, 1.6, 0.3];
      L(() => { if (lt < 2.8) { const [x, y] = proj(person.root, [0, 3.5, 0]); pill('你：慢慢眨眼', clamp(x, 200, 880), y, 40, LAV, '#fff', lt - 0.5); } });
      L(() => { if (lt < 2.8) { const [x, y] = proj(cat.headPivot, [0, 1.8, 0]); pill('猫：眨回来了！', clamp(x, 200, 880), y, 40, PINK, '#fff', lt - 1.6); } });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: lt % 1.6 < 0.9 ? 'happy' : 'normal', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  treat.visible = name !== 'bowl';
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { bowl: 0.015, wide: 0.012 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'bigpupil' && lt > 2.6 && lt < 3.0 ? 0.06 : 0) + (name === 'wide' && lt > 0.9 && lt < 1.3 ? 0.05 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'stare' ? 0.03 : 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (DECODE.has(name)) decoder(sc, lt, gt);
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -145, 840, 290, 36); ctx.fill();
    txt('假如你能读懂', 0, -55, 72, INK); txt('你家猫咪的眼神', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('原来它一直在用眼神说爱你', 540, 560, 64, '#ffffff', '#c23f74', 12);
    txt('你家猫对你慢眨眼过吗？', 540, 690, 58, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
