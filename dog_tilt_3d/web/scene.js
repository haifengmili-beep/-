// 《狗狗为什么歪头听你说话》 3D 竖屏科普 — three.js 场景 + 2D 花字/字幕层. window.renderAt(t) 决定性渲染一帧.
// 脚本和分镜来自用户的 Doc (12 个镜头, 约 1分38秒); 角色用造型 E2 (长卷发 + 蓝色棒球帽女生 + 浅棕骨头花纹小狗).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles, makeDog } from './lib.js';
import { makeGirl, patTex } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 分镜 (Doc 的 9:16 分镜表)
// [时长, 名字, 花字]
const SHOTS = [
  [4, 'hook', '你一说话，它为什么歪头？'],
  [6, 'q', '没有定论，但有几种说法'],
  [8, 'ears', '说法一：为了听清楚'],
  [9, 'words', '想听清你说的是哪个词'],
  [11, 'pov', '说法二：长嘴挡住了你的嘴'],
  [12, 'survey', '长嘴约71% vs 扁脸约52%\n（主人问卷）'],
  [10, 'study', '匈牙利研究：\n会记玩具名字的狗'],
  [7, 'bars', '约43% vs 约2% 会歪头'],
  [7, 'match', '可能在对号入座\n（只有7只狗，待研究）'],
  [5, 'reward', '你一笑，它可能歪得更多'],
  [12, 'vet', '一直歪头 + 走不稳 / 转圈 / 眼珠抖\n→ 看兽医'],
  [7, 'end', '你家狗狗听到哪个词会歪头？'],
];
const STARTS = []; { let a = 0; for (const s of SHOTS) { STARTS.push(a); a += s[0]; } }
export const TOTAL = STARTS[STARTS.length - 1] + SHOTS[SHOTS.length - 1][0];
// 口播全稿 (Doc), 按段落的时间区间铺成字幕; 没有配音, 字幕就是口播
const VO = [
  [0, 10, '你一开口说话，它就把头一歪，好像在认真琢磨你的话。狗狗为什么会歪头？科学家到现在也没有定论，不过有几种说得通的解释。'],
  [10, 27, '第一种说法，是为了听清楚。歪一下头，两只耳朵的位置就变了，听到的声音会有细微差别，可能帮它判断声音从哪来。也有动物行为学家认为，你就站在它面前的时候，它歪头更像是想听清你说的到底是哪个词。'],
  [27, 50, '第二种说法，是为了看清你的脸。加拿大心理学教授斯坦利·科伦提出，狗狗的长嘴巴会挡住一部分视线，正好挡住你的嘴。歪一下头，就能看全你的表情。他做过一个网上问卷，五百多位主人参与，长嘴的狗大约七成经常歪头，扁脸的狗大约一半。不过这只是主人自己填的问卷，算不上定论。'],
  [50, 74, '第三个线索，来自匈牙利的一项研究。主人叫狗狗去拿某个玩具，7只特别会记玩具名字的狗，大约四成的时候会歪头；33只普通家犬，只有百分之二左右。研究人员推测，歪头可能说明它听到了对自己有意义的词，正在脑子里对号入座。但会记名字的狗只有7只，还不能说爱歪头的狗就更聪明。'],
  [74, 79, '还有一点：它一歪头，你就笑、就夸它、甚至给零食，它就可能越歪越多。'],
  [79, 91, '不过要留意，如果没人跟它说话，它也一直歪着头，还走路不稳、往一边转圈，或者眼珠来回抖，可能是耳朵发炎或者平衡系统出了问题，要尽快带去看兽医。'],
  [91, 98, '你家狗狗听到哪个词最爱歪头？评论区告诉我，关注我，一起读懂狗狗。'],
];
const CAPS = [];   // [t0, t1, 文字]
for (const [a, b, text] of VO) {
  let parts = text.split(/[，。？；：！]/).map(s => s.trim()).filter(Boolean);
  const merged = [];
  for (const p of parts) { const l = merged[merged.length - 1]; if (l && l.length + p.length <= 12 && l.length < 7) merged[merged.length - 1] = l + ' ' + p; else merged.push(p); }
  const n = merged.reduce((s, p) => s + p.length + 2, 0); let t = a;
  for (const p of merged) { const d = (b - a) * (p.length + 2) / n; CAPS.push([t, t + d, p]); t += d; }
}
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d5e', ORANGE = '#f07a2e';

// ------------------------------------------------------------------ renderer + 调色
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const SS = 2;   // 超采样: 按 2160×3840 渲染再缩到 1080×1920
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
// 冷色调 (看兽医那段) + 暗角
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uCool: { value: 0 }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uCool, uVig; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, mix(vec3(l), c, 0.7) * vec3(0.9, 0.98, 1.1), uCool);
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
sun.position.set(4, 10, 6); sun.target.position.set(0, 0, 0);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#5fa8f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 室内: 门口
const room = new THREE.Group(); scene.add(room);
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.7, 4.5, 1.6); room.add(sw); }
  // 大门: 薄荷绿, 带小窗和把手
  const door = box(1.5, 2.9, 0.16, '#6cc9b0', 0.05); door.position.set(1.55, 1.45, -3.3); room.add(door);
  for (const [w, h, x, y] of [[1.8, 0.16, 1.55, 3.0], [0.16, 3.0, 0.7, 1.5], [0.16, 3.0, 2.4, 1.5]]) { const f = box(w, h, 0.22, '#ffffff', 0.03); f.position.set(x, y, -3.28); room.add(f); }
  const dwin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: '#bfe3fb' })); dwin.position.set(1.55, 2.25, -3.21); room.add(dwin);
  const knob = mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#ffd24a', { metalness: 0.5, roughness: 0.3 })); knob.position.set(2.05, 1.35, -3.18); room.add(knob);
  // 鞋柜 + 挂钩 + 地垫 + 绿植
  const rack = box(1.4, 0.7, 0.6, '#f6c77a', 0.06); rack.position.set(-1.2, 0.35, -2.9); room.add(rack);
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.14, 0.42, ['#f27aa0', '#7fb6ec', '#ffffff'][i], 0.05); s.position.set(-1.6 + i * 0.4, 0.77, -2.85); room.add(s); }
  const mat = mesh(new THREE.BoxGeometry(1.8, 0.03, 0.9), std('#f7c1d3'), false, true); mat.position.set(1.55, 0.015, -2.5); room.add(mat);
  const rug = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 48), std('#c9b3f0'), false, true); rug.position.set(-0.5, 0.015, 0.4); room.add(rug);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-2.9, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.02 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const frame = box(1.0, 0.8, 0.06, '#ffffff', 0.03); frame.position.set(-1.2, 2.4, -3.35); room.add(frame);
  const pic = canvasTex(200, 160, (g) => { g.fillStyle = '#ffe7a8'; g.fillRect(0, 0, 200, 160); g.fillStyle = '#e7a676'; g.fillRect(70, 50, 60, 50); g.fillRect(55, 45, 18, 40); g.fillRect(127, 45, 18, 40); g.fillStyle = '#1b1218'; g.fillRect(84, 66, 10, 10); g.fillRect(106, 66, 10, 10); });
  const picM = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.64), new THREE.MeshBasicMaterial({ map: pic })); picM.position.set(-1.2, 2.4, -3.31); room.add(picM);
}

// 科普台子 (紫色 / 粉色); 上下分屏用两层台子
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageTop = mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.3, 48), std('#f4c6db'), true, true); scene.add(stageTop);
// 玩具球
const balls = [['#ff6f91', 0.26], ['#ffd34d', 0.22], ['#7fb6ec', 0.24]].map(([c, r]) => {
  const g = new THREE.Group();
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.45 })); g.add(b);
  const band = mesh(new THREE.TorusGeometry(r * 1.0, r * 0.12, 8, 32), std('#ffffff')); band.rotation.x = Math.PI / 2; g.add(band);
  g.userData.r = r; scene.add(g); return g;
});
// 小骨头零食
const treat = new THREE.Group(); scene.add(treat);
{ const m = std('#f3d9a8'); const b = box(0.28, 0.08, 0.08, m, 0.03); treat.add(b); for (const x of [-0.15, 0.15]) for (const y of [-0.05, 0.05]) { const k = mesh(new THREE.SphereGeometry(0.06, 12, 8), m); k.position.set(x, y, 0); treat.add(k); } }

// ------------------------------------------------------------------ 角色
// 造型 E2 小狗: 蓝色棒球帽 + 天空蓝爱心领巾
function dressDog(d, capColor = '#3f7fd6') {
  d.tag.visible = false;
  const cap = new THREE.Group(), cm = std(capColor), w = 0.82, dd = 0.72;
  const crown = box(w, w * 0.32, dd, cm, w * 0.14); crown.position.y = w * 0.1; cap.add(crown);
  const brim = box(w * 0.8, w * 0.05, dd * 0.5, cm, 0.02); brim.position.set(0, -w * 0.03, dd * 0.68); brim.rotation.x = 0.12; cap.add(brim);
  const btn = box(w * 0.1, w * 0.06, w * 0.1, '#ffffff', 0.01); btn.position.y = w * 0.28; cap.add(btn);
  const logo = box(w * 0.22, w * 0.16, 0.02, '#ffffff', 0.01); logo.position.set(0, w * 0.12, dd / 2 + 0.005); cap.add(logo);
  const hrt = box(w * 0.09, w * 0.09, 0.02, '#ff6f91', 0.01); hrt.position.set(0, w * 0.12, dd / 2 + 0.015); hrt.rotation.z = Math.PI / 4; cap.add(hrt);
  cap.position.set(0, 0.97, 0.06); cap.rotation.z = 0.12; d.headPivot.add(cap);
  const bt = patTex('heart', '#86bdf0', ['#ffffff', '#ff8fab']);
  const band = mesh(new THREE.ConeGeometry(0.5, 0.56, 3), std('#ffffff', { map: bt, emissive: new THREE.Color('#86bdf0'), emissiveIntensity: 0.15 }));
  band.scale.z = 0.22; band.rotation.set(Math.PI, 0, 0); band.position.set(0, 0.92, 0.46); d.bodyPivot.add(band);
  d.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return band;
}
const dog = makeDog(); scene.add(dog.root);
const dogBandana = dressDog(dog);
// 扁脸狗 (镜头6 对比): 奶油色身体, 深色短嘴套, 戴粉色项圈
const flat = makeDog({ body: '#f3e3c8', head: '#f3e3c8', ear: '#6b4f45', muzzle: '#6b4f45', tail: '#f3e3c8', tip: '#d9c3a0', paw: '#fff6ea', collar: '#ff8fab', nose: '#2a1a1a' });
flat.muz.scale.set(1.1, 1.05, 0.32); flat.muz.position.z = 0.53; flat.nose.position.set(0, 0.27, 0.6); flat.mouth.position.z = 0.592;
scene.add(flat.root);
const girl = makeGirl('E2'); scene.add(girl.root);
function girlUpdate(t, o = {}) { girl.root.visible = true; girl.update(t, o); }

const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(90, [16, 9, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(55, [16, 9, 12], '#ff9fc2', 1.1 * SS, 11, -0.35); scene.add(petals);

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 说话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, y + h / 2 - 2); ctx.lineTo(x + 4 * k, y + h / 2 + 26 * k); ctx.lineTo(x + 18 * k, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

// 花字卡片: 上三分之一, 白底圆角, 弹出回弹 + 轻轻浮动; 第二行用强调色
function flower(s, age) {
  if (!s || age < 0) return;
  const lines = s.split('\n'), k = back(age / 0.4), y = 300 + 5 * Math.sin(age * 2.2);
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  while (fs > 36 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 880) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 90, lh = fs * 1.35, h = lines.length * lh + 50;
  ctx.save(); ctx.translate(540, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, 34); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.fill();
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(-w / 2 + 30, -h / 2 - 12, 120, 24, 12); ctx.fill();
  lines.forEach((l, i) => txt(l, 0, -h / 2 + 25 + lh * (i + 0.5) + 2, i ? fs * 0.92 : fs, i ? '#ee7a3c' : INK));
  ctx.restore();
}
function caption(gt) {   // 口播字幕: 画面中下部, 单行不超过 14 个字, 数字高亮
  const c = CAPS.find(c => gt >= c[0] && gt < c[1]); if (!c) return;
  const age = gt - c[0], k = back(age / 0.25), y = 1440;
  let s = c[2]; const lines = s.length > 14 ? [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))] : [s];
  lines.forEach((l, i) => {
    const fs = 60 * k, yy = y + (i - (lines.length - 1) / 2) * 80;
    ctx.font = `${fs}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const parts = l.split(/(\d+%?|百分之二|七成|一半|四成|五百多)/).filter(Boolean);
    let x = 540 - ctx.measureText(l).width / 2;
    for (const p of parts) {
      const hi = /\d|百分之二|七成|一半|四成|五百多/.test(p);
      ctx.textAlign = 'left'; ctx.strokeStyle = '#5a2e48'; ctx.lineWidth = 13; ctx.strokeText(p, x, yy);
      ctx.fillStyle = hi ? '#7ff0ff' : '#ffe14a'; ctx.fillText(p, x, yy);
      x += ctx.measureText(p).width;
    }
  });
}
function soundRings(x, y, age, dir = 1, col = '#ffffff') {   // 声波 (朝一个方向)
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const u = ((age * 1.3) + k / 4) % 1, r = 40 + u * 330;
    ctx.strokeStyle = col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 12 * (1 - u) + 3;
    const a0 = dir > 0 ? -Math.PI * 0.22 : Math.PI * 0.78;
    ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + Math.PI * 0.44); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function glow(x, y, r, col, a = 1) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col.replace('A', String(0.9 * a))); gr.addColorStop(0.5, col.replace('A', String(0.45 * a))); gr.addColorStop(1, col.replace('A', '0'));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function dogIcon(x, y, s, col, earCol) {   // 小狗头图标
  ctx.fillStyle = earCol; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.roundRect(x + sx * s * 0.52 - s * 0.14, y - s * 0.38, s * 0.28, s * 0.62, s * 0.1); ctx.fill(); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - s * 0.45, y - s * 0.45, s * 0.9, s * 0.86, s * 0.18); ctx.fill();
  ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.roundRect(x - s * 0.22, y + s * 0.02, s * 0.44, s * 0.3, s * 0.1); ctx.fill();
  ctx.fillStyle = '#2a1a22'; for (const sx of [-1, 1]) ctx.fillRect(x + sx * s * 0.2 - s * 0.07, y - s * 0.2, s * 0.14, s * 0.16);
  ctx.fillRect(x - s * 0.08, y + s * 0.02, s * 0.16, s * 0.1);
}
function corner(s, age, y = 1330) { pill(s, 780, y, 34, 'rgba(66,38,63,0.78)', '#fff', age); }
function vetBadge(x, y, age) {
  if (age < 0) return;
  const k = back(age / 0.35); y += 6 * Math.sin(age * 2.5);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 86, 0, 7); ctx.fill();
  ctx.strokeStyle = MINT; ctx.lineWidth = 10; ctx.stroke();
  ctx.fillStyle = MINT; ctx.fillRect(-14, -52, 28, 74); ctx.fillRect(-37, -29, 74, 28);
  txt('看兽医', 0, 50, 30, INK);
  ctx.restore();
}
function viewfinder(gt) {   // 狗狗视角取景框
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 8;
  for (const [x, y, sx, sy] of [[40, 480, 1, 1], [W - 40, 480, -1, 1], [40, 1340, 1, -1], [W - 40, 1340, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + sy * 70); ctx.lineTo(x, y); ctx.lineTo(x + sx * 70, y); ctx.stroke();
  }
  if ((gt % 1) < 0.6) { ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(80, 540, 12, 0, 7); ctx.fill(); }
  txt('狗狗视角', 110, 540, 38, '#fff', INK, 8, 'left');
}

// 歪头: keys = [[时间, 角度], ...], 每次 0.32 秒带回弹地歪过去
function tiltSeq(lt, keys, a = 0) { for (const [t, v] of keys) { const k = clamp((lt - t) / 0.32); if (k <= 0) break; a = lerp(a, v, back(k, 2.2)); } return a; }

// ------------------------------------------------------------------ 每个镜头
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - Math.min(1, 1 - Math.pow(1 - clamp(lt / 0.7), 2) * (1 - 0.25 * Math.sin(clamp(lt / 0.7) * Math.PI * 2)))) * 4;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; stageTop.visible = false;
  dog.root.visible = flat.root.visible = girl.root.visible = false;
  balls.forEach(b => b.visible = false); treat.visible = false; hearts.forEach(h => h.visible = false);
  for (const o of [dog.root, flat.root, girl.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  G.uCool.value = 0; G.uVig.value = 0.22;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#f2a7c3', '#f2a7c3'); camera.fov = 30;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], roll = 0;
  const onStage = (col, sky) => { room.visible = false; stage.visible = true; stage.material.color.set(col); setSky(...sky); };
  switch (name) {
    case 'hook': {   // 主角狗正面坐着, 听到声音, 头往一边一歪, 耳朵一抖
      dog.root.position.set(0.35, 0, 0.6); dog.root.rotation.y = -0.15;
      dog.update(gt, { tilt: tiltSeq(lt, [[1.1, 0.5]]), yaw: lt < 1.0 ? -0.25 : -0.1, look: lt < 1.0 ? -0.8 : -0.3, wag: 0.5, mouth: lt > 1.4 ? 'o' : 'smile' });
      girl.root.position.set(-1.35, 0, -0.8); girl.root.rotation.y = 0.7; girlUpdate(lt, { headYaw: 0.2, nod: lt < 1.2 });
      camPos = [0.2, 2.1, 7.6]; camTgt = [0.1, 2.0, 0];
      L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); bubble('乖乖～', clamp(x, 170, 900), Math.max(y, 560), 48, lt - 0.2); });
      L(() => { const [x, y] = proj(dog.headPivot, [0.7, 1.2, 0]); pop('？', x, y, 90, LAV, lt - 1.5); });
      break;
    }
    case 'q': {      // 特写: 又往另一边歪, 头顶冒出三个问号
      dog.root.position.set(0, 0, 0.6);
      dog.update(gt, { tilt: tiltSeq(lt, [[0.7, -0.5], [3.6, 0.45]], 0.5), yaw: 0.1 * Math.sin(lt), look: 0.5 * Math.sin(lt * 0.8), wag: 0.4 });
      camPos = [0, 2.0, 4.9]; camTgt = [0, 2.05, 0.6];
      ['？', '？', '？'].forEach((s, i) => L(() => { const [x, y] = proj(dog.headPivot, [(i - 1) * 0.6, 1.25 + (i === 1 ? 0.15 : 0), 0.2]); pop(s, x, y - 10 * Math.sin(gt * 3 + i), 96, [LAV, PINK, SKY][i], lt - 1.1 - i * 0.25); }));
      break;
    }
    case 'ears': {   // 示意: 声波从侧面传来, 歪头后两只耳朵先后亮起
      onStage('#c7b2f0', ['#a98ae0', '#d8c6f6']);
      dog.root.position.set(0.2, 0, 0.4);
      dog.update(gt, { dropY: Math.max(0, 4 * (1 - lt / 0.5)) * (lt < 0.5 ? 1 : 0), tilt: tiltSeq(lt, [[2.0, 0.5], [5.4, -0.45]]), yaw: lt < 2 ? -0.3 : 0, look: -0.6, wag: 0.3 });
      camPos = [0, 2.3, 8.6]; camTgt = [0.1, 2.05, 0];
      L(() => { if (lt > 0.6) { const [x, y] = proj(dog.headPivot, [0, 0.5, 0]); soundRings(60, y - 40, lt - 0.6, 1, '#ffe36a'); } });
      L(() => {
        dog.ears.forEach((e, i) => {
          const t0 = i === 0 ? 2.7 : 3.3, a = smooth((lt - t0) / 0.25) * (0.75 + 0.25 * Math.sin(gt * 9));
          if (lt < t0) return;
          const [x, y] = proj(e, [(i ? 1 : -1) * 0.12, -0.3, 0]);
          glow(x, y, 120, i === 0 ? 'rgba(255,225,80,A)' : 'rgba(120,230,255,A)', a);
        });
      });
      L(() => pill('左耳先听到', 250, 1250, 40, ORANGE, '#fff', lt - 2.8));
      L(() => pill('右耳慢一点点', 830, 1250, 40, SKY, '#fff', lt - 3.4));
      L(() => pill('差一点点 → 判断声音从哪来', 540, 1340, 40, '#ffffff', INK, lt - 4.3));
      break;
    }
    case 'words': {  // 主人蹲在狗面前说话, 气泡里飘出"散步""零食", 狗歪头
      girl.root.position.set(-0.85, 0, -0.5); girl.root.rotation.y = 0.55; girlUpdate(lt, { headYaw: 0.25, nod: true, armRZ: 0.55 + 0.1 * Math.sin(lt * 3) });
      dog.root.position.set(0.85, 0, 0.7); dog.root.rotation.y = -0.55;
      dog.update(gt, { tilt: tiltSeq(lt, [[1.6, 0.5], [4.6, -0.5], [7.2, 0.45]]), yaw: -0.15, pitch: -0.12, look: -0.5, lookY: -0.4, wag: 0.6 });
      camPos = [0.4, 2.3, 9.4]; camTgt = [0.1, 2.0, 0];
      [['散步', 1.0, PINK], ['零食', 3.9, ORANGE], ['球球', 6.6, SKY]].forEach(([s, t0, c]) => L(() => {
        const a = lt - t0; if (a < 0 || a > 2.6) return;
        const [x, y] = proj(girl.root, [0.2, 3.6, 0.3]);
        bubble(s, x + 60 + a * 90, Math.max(560, y - 20 - a * 50), 54, a, '#ffffff', c);
      }));
      L(() => { if ([1.9, 4.9, 7.5].some(t0 => lt > t0 && lt < t0 + 1.1)) { const [x, y] = proj(dog.headPivot, [0.5, 1.3, 0]); pop('哪个词？', clamp(x, 200, 880), y, 56, LAV, (lt - 1.9) % 3 > 0 ? 0.6 : 0); } });
      break;
    }
    case 'pov': {    // 狗的视角: 长嘴挡住主人的嘴; 视角一歪, 整张脸露出来
      girl.root.position.set(0, 0, -1.7); girlUpdate(lt, { headYaw: 0.05 * Math.sin(lt), nod: true, wave: lt > 6.5 && lt < 8.5, look: 0 });
      const k = smooth((lt - 3.6) / 0.6) * (1 - smooth((lt - 9.6) / 0.6));
      camPos = [0, 1.6, 0.9]; camTgt = [0, 2.55, -1.7]; camera.fov = 52; roll = 0.38 * k;
      L(() => {
        const [mx, my] = proj(girl.headG, [0, 0.2, 0.39]);
        // 长嘴: 从画面底部伸上来的奶白色大嘴套 + 黑鼻子
        ctx.save(); ctx.translate(540, 1920); ctx.rotate(-0.38 * k); ctx.translate(-540, -1920);
        const top = lerp(my - 70, my + 430, k);
        // 鼻梁: 浅棕色, 越往前越窄; 两边奶白色嘴套; 尖上是黑鼻子
        const gr = ctx.createLinearGradient(0, top, 0, 1920); gr.addColorStop(0, '#f6d3a4'); gr.addColorStop(1, '#e0ae76');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-60, 1960); ctx.lineTo(330, top + 90); ctx.quadraticCurveTo(540, top - 10, 750, top + 90); ctx.lineTo(1140, 1960); ctx.fill();
        ctx.fillStyle = '#fff6ea';
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(540 + sx * 230, top + 120); ctx.quadraticCurveTo(540 + sx * 330, top + 160, 540 + sx * 620, 1960); ctx.lineTo(540 + sx * 760, 1960); ctx.lineTo(540 + sx * 250, top + 90); ctx.fill(); }
        ctx.strokeStyle = 'rgba(160,110,70,0.35)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(540, top + 150); ctx.lineTo(540, 1960); ctx.stroke();
        ctx.fillStyle = '#4a2c2c'; ctx.beginPath(); ctx.roundRect(400, top - 10, 280, 130, 50); ctx.fill();
        ctx.fillStyle = '#2a1818'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(540 + sx * 62, top + 70, 26, 16, sx * 0.3, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.roundRect(440, top + 6, 80, 24, 12); ctx.fill();
        ctx.restore();
      });
      L(() => viewfinder(gt));
      L(() => { if (lt > 1.2 && k < 0.2) pop('嘴呢？', 820, 760, 64, LAV, lt - 1.2); });
      L(() => { if (k > 0.8) { const [x, y] = proj(girl.headG, [0, 0.2, 0.39]); pop('看见了！', clamp(x + 230, 200, 880), y + 80, 62, PINK, lt - 4.3); } });
      L(() => pill('歪一下头 = 看全你的表情', 540, 1250, 42, '#ffffff', INK, lt - 4.8));
      break;
    }
    case 'survey': { // 上下分屏: 上面长嘴狗, 下面扁脸狗, 各配一根进度条
      onStage('#c7b2f0', ['#a98ae0', '#d8c6f6']);
      stageTop.visible = true; stageTop.position.set(-0.75, 2.45, -0.4); stageTop.material.color.set('#f4c6db');
      stage.position.set(-0.75, -0.2, 0.4);
      dog.root.position.set(-0.75, 2.6, -0.4); dog.root.scale.setScalar(0.85); dog.root.rotation.y = 0.25;
      dog.update(gt, { tilt: tiltSeq(lt, [[2.0, 0.5], [5.5, -0.45], [9.0, 0.45]]), wag: 0.6, look: 0.4 });
      flat.root.position.set(-0.75, 0, 0.4); flat.root.scale.setScalar(0.85); flat.root.rotation.y = 0.25;
      flat.update(gt + 1, { tilt: tiltSeq(lt, [[3.2, -0.45], [8.0, 0.4]]), wag: 0.6, look: 0.4, mouth: 'smile' });
      camPos = [0, 2.6, 13.5]; camTgt = [0, 2.45, 0];
      const bar = (dg, label, pct, col, t0) => L(() => {
        const [, y] = proj(dg.root, [0, 1.3, 0]); const a = lt - t0; if (a < 0) return;
        const x0 = 560, wMax = 420, f = smooth(a / 1.4) * pct / 100;
        txt(label, x0, y - 70, 40, '#fff', INK, 8, 'left');
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(x0, y - 26, wMax, 52, 26); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x0 + 6, y - 20, Math.max(40, (wMax - 12) * f), 40, 20); ctx.fill();
        txt(`约${Math.round(f * 100)}%`, x0 + wMax / 2, y + 70, 54, '#fff', INK, 9);
      });
      bar(dog, '长嘴狗', 71, PINK, 1.0); bar(flat, '扁脸狗', 52, SKY, 2.6);
      L(() => corner('主人问卷 · 582位主人', lt - 4.5, 500));
      L(() => pill('自报问卷，不是定论', 300, 1330, 40, '#ffffff', INK, lt - 8.6));
      break;
    }
    case 'study': {  // 7 个和 33 个狗狗小图标分两组, 主人喊"拿球球"
      onStage('#c7b2f0', ['#a98ae0', '#d8c6f6']); stage.position.set(0, -0.2, 0);
      girl.root.position.set(-1.0, 0, -0.3); girl.root.rotation.y = 0.5; girlUpdate(lt, { headYaw: 0.2, armRZ: lt > 4.6 && lt < 6.5 ? 1.0 + 0.15 * Math.sin(lt * 8) : undefined });
      dog.root.position.set(0.9, 0, 0.5); dog.root.rotation.y = -0.5;
      dog.update(gt, { tilt: tiltSeq(lt, [[5.3, 0.5], [8.4, 0]]), yaw: -0.2, look: -0.5, wag: lt > 5.3 ? 0.9 : 0.4 });
      balls.forEach((b, i) => { b.visible = true; b.position.set(0.4 + i * 0.55, b.userData.r + 0.02 * Math.abs(Math.sin(gt * 3 + i)), 1.4 - (i % 2) * 0.3); b.rotation.y = gt * 0.5 + i; });
      camPos = [0.3, 2.4, 10.2]; camTgt = [0.1, 2.75, 0];
      L(() => {
        const a = lt - 0.5; if (a < 0) return;
        ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect(60, 470, 960, 420, 36); ctx.fill();
        for (let i = 0; i < 7; i++) { const s = 58 * back(clamp((a - i * 0.08) / 0.3)); if (s > 1) dogIcon(110 + (i % 4) * 80, 580 + Math.floor(i / 4) * 90, s, '#f6d3a4', '#e6b57e'); }
        for (let i = 0; i < 33; i++) { const s = 42 * back(clamp((a - 0.8 - i * 0.03) / 0.3)); if (s > 1) dogIcon(495 + (i % 9) * 56, 550 + Math.floor(i / 9) * 60, s, '#d8cfe6', '#9a8fae'); }
        ctx.strokeStyle = '#e6d8f2'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(450, 500); ctx.lineTo(450, 860); ctx.stroke();
        if (a > 0.5) txt('会记玩具名字 7只', 255, 830, 38, PINK);
        if (a > 1.6) txt('普通家犬 33只', 745, 830, 38, LAV);
      });
      L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); bubble('拿球球！', clamp(x + 40, 200, 880), Math.max(y, 980), 50, lt - 4.6); });
      L(() => { if (lt > 5.6) { const [x, y] = proj(dog.headPivot, [0.4, 1.3, 0]); pop('歪', x, y, 70, PINK, lt - 5.6); } });
      break;
    }
    case 'bars': {   // 两根柱子长起来, 一高一矮
      onStage('#c7b2f0', ['#a98ae0', '#d8c6f6']); stage.position.set(0, -0.2, 0);
      dog.root.position.set(0, 0, 0.4); dog.root.scale.setScalar(0.8);
      dog.update(gt, { tilt: tiltSeq(lt, [[1.4, 0.5], [3.6, -0.5], [5.6, 0.45]]), look: 0.3 * Math.sin(lt * 1.5), wag: 0.7 });
      camPos = [0, 2.2, 10.5]; camTgt = [0, 2.1, 0];
      L(() => {
        const base = 1000, a = lt - 0.4; if (a < 0) return;
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(110, 470, 860, 610, 36); ctx.fill();
        ctx.strokeStyle = '#d6c6ea'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(170, base); ctx.lineTo(910, base); ctx.stroke();
        for (const [x, pct, col, lab, t0] of [[370, 43, PINK, '会记名字的 7只', 0], [710, 2, SKY, '普通的 33只', 0.5]]) {
          const f = smooth((a - t0) / 1.3) * pct, hgt = Math.max(6, f / 50 * 400);
          ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - 80, base - hgt, 160, hgt, [20, 20, 0, 0]); ctx.fill();
          txt(`约${Math.round(f)}%`, x, base - hgt - 50, 64, col, '#ffffff', 10);
          txt(lab, x, base + 44, 34, INK);
        }
      });
      L(() => corner('小规模研究 · 40只狗', lt - 2.4));
      break;
    }
    case 'match': {  // 狗歪头, 头顶的"球球"两个字和一个球连在一起
      room.visible = true;
      dog.root.position.set(-0.2, 0, 0.6); dog.root.rotation.y = 0.15;
      dog.update(gt, { tilt: tiltSeq(lt, [[0.8, 0.5], [4.5, -0.45]]), yaw: 0.2, look: 0.6, lookY: -0.5, wag: lt > 2.5 ? 1 : 0.5, mouth: lt > 2.5 ? 'pant' : 'smile' });
      const b = balls[0]; b.visible = true; b.position.set(0.9, 3.0 + 0.08 * Math.sin(gt * 2.5), 0.4); b.rotation.set(gt, gt * 0.7, 0); b.scale.setScalar(1.3 * back(clamp((lt - 1.2) / 0.4)) + 0.001);
      camPos = [0.2, 2.4, 7.8]; camTgt = [0.2, 2.35, 0];
      L(() => {
        const a = lt - 1.0; if (a < 0) return;
        const p = [250, 760]; const [bx, by] = proj(b, [0, 0, 0]);
        pill('球球', p[0], p[1], 60, PINK, '#fff', a);
        if (a > 0.6) {
          const f = smooth((a - 0.6) / 0.7);
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -gt * 60;
          ctx.beginPath(); ctx.moveTo(p[0] + 90, p[1]); ctx.lineTo(lerp(p[0] + 90, bx - 60, f), lerp(p[1], by, f)); ctx.stroke(); ctx.setLineDash([]);
        }
        pop('✓ 对上了', 540, 610, 62, MINT, a - 1.4);
      });
      L(() => pill('听到有意义的词 → 脑子里对号入座？', 540, 1290, 38, '#ffffff', INK, lt - 3.0));
      break;
    }
    case 'reward': { // 狗一歪头, 主人笑着递零食, 狗马上又歪一次
      girl.root.position.set(1.0, 0, -0.3); girl.root.rotation.y = -0.6;
      const give = smooth((lt - 1.0) / 0.4) * (1 - smooth((lt - 2.4) / 0.4));
      girlUpdate(lt, { headYaw: -0.2, armRX: -1.2 * give, armRZ: 0.1, nod: lt > 0.6 });
      dog.root.position.set(-0.55, 0, 0.6); dog.root.rotation.y = 0.55;
      dog.update(gt, { tilt: tiltSeq(lt, [[0.4, 0.5], [2.0, 0], [2.8, -0.55]]), yaw: 0.1, pitch: -0.1, eyes: lt > 2.0 ? 'happy' : 'normal', mouth: lt > 2.0 ? 'pant' : 'smile', wag: lt > 1.8 ? 1 : 0.5, hop: lt > 2.0 && lt < 2.7 ? 0.5 : 0 });
      scene.updateMatrixWorld(true);
      if (lt < 2.1) { treat.visible = true; treat.position.copy(girl.hand(1)); treat.rotation.set(0, 0.5, 0.3 * Math.sin(gt * 4)); }
      if (lt > 2.6) hearts.forEach((h, i) => { h.visible = true; const u = ((lt - 2.6) * 0.5 + i / 14) % 1; h.position.set(-0.3 + Math.sin(i * 2.1) * 1.5, 1 + u * 3.2, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.1, 2.3, 8.8]; camTgt = [0.1, 1.9, 0];
      L(() => pop('好乖！', 800, 620, 72, PINK, lt - 0.9));
      L(() => { const [x, y] = proj(dog.headPivot, [0.3, 1.4, 0]); pop('再歪一次！', clamp(x, 220, 860), y, 58, ORANGE, lt - 3.0); });
      break;
    }
    case 'vet': {    // 安静的房间, 没人说话, 狗一直歪着头, 走路往一边偏 (柔和表现, 不画痛苦)
      G.uCool.value = smooth(lt / 0.8) * 0.9 * (1 - smooth((lt - 11.0) / 0.8)); G.uVig.value = 0.32;
      hemi.intensity = 1.25; sun.intensity = 1.8;
      const ang = 1.2 - lt * 0.12, R = 1.0;
      dog.root.position.set(0.2 + R * Math.sin(ang), 0, -0.4 + R * Math.cos(ang)); dog.root.rotation.y = ang - Math.PI / 2;
      dog.update(gt, { walk: 0.35, tilt: 0.5 + 0.04 * Math.sin(gt * 1.3), yaw: 0.2, brow: 'worry', mouth: 'flat', wag: 0.05, ears: 0.2, look: 0.3 * Math.sin(gt * 9) * (lt > 6.5 && lt < 9 ? 1 : 0) });
      camPos = [0.3, 2.2, 10.4]; camTgt = [0.2, 1.9, -0.3];
      L(() => pill('没人说话，也一直歪着头', 540, 600, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 0.6));
      ['走路不稳', '往一边转圈', '眼珠来回抖'].forEach((s, i) => L(() => pill(s, 210 + i * 330, 720, 38, ['#e8587e', ORANGE, LAV][i], '#fff', lt - 3.0 - i * 1.6)));
      L(() => vetBadge(900, 880, lt - 8.0));
      L(() => pill('可能是耳朵或平衡出了问题', 400, 880, 38, '#ffffff', MINT, lt - 8.6));
      break;
    }
    case 'end': {    // 狗坐正, 再朝镜头歪一下头
      onStage('#f9b6cd', ['#f597bc', '#ffd0e0']); stage.position.set(0, -0.2, 0);
      dog.root.rotation.y = 0.12 * Math.sin(lt * 1.2);
      dog.update(gt, { tilt: tiltSeq(lt, [[1.6, 0.5], [4.4, -0.45]]), eyes: lt > 2.2 ? 'happy' : 'normal', mouth: 'pant', wag: 1, yaw: 0.1 * Math.sin(lt * 2), hop: lt > 2.2 && lt < 3.6 ? 0.4 : 0 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.6 + u * 3.6, -0.4 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.0, 7.6]; camTgt = [0, 2.1, 0];
      L(() => { const a = smooth((lt - 0.6) / 0.6); ctx.globalAlpha = a; txt('评论区告诉我 ↓', 540, 560, 56, '#a2285e', '#ffffff', 10); txt('关注我，一起读懂狗狗', 540, 650, 48, INK, '#ffffff', 9); ctx.globalAlpha = 1; });
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, roll };
}

const DIST = { q: 1.55, end: 1.3, survey: 1.12, bars: 1.2 };
function swayBandana(gt) { dogBandana.rotation.z = 0.06 * Math.sin(gt * 4); }
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SHOTS[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  stage.position.set(0, -0.2, 0);
  const { camPos, camTgt, roll } = setup(name, lt, dur, gt);
  swayBandana(gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 (狗狗视角时晃得轻一点)
  const pov = name === 'pov';
  const push = 1 - (pov ? 0.02 : 0.06) * (lt / dur) - (pov ? 0.04 : 0.12) * (1 - back(lt / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push * (pov ? 1 : DIST[name] ?? 1.35)));
  const amp = pov ? 0.03 : 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.rotateZ(roll);
  camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  labels.forEach(f => f());
  flower(sc[2], lt - 0.15);
  txt('动画演绎 · 仅供科普参考', W - 30, 150, 28, 'rgba(255,255,255,0.92)', 'rgba(66,38,63,0.6)', 6, 'right');
  caption(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SHOTS.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.97);
};
window.READY = true;
