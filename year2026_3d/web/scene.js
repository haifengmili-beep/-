// 《2026 它陪我走过》 3D 版 — 一只粉色方块猫陪主人走过的一年. window.renderAt(t) 决定性渲染一帧.
// 叙事: 开场 → 1月雪(团子) → 4月春游 → 6月加班 → 8月低谷(它靠过来) → 10月搬家 → 12月又下雪(首尾呼应)
//       → 翻相册: 每张照片里都有它 → 反转: 是它陪我走过了这一年 → 结尾卡片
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

// ------------------------------------------------------------------ 剧本 / 时间线
// [时长, 名字, 日期戳, [[出现时间, 中文字幕, 英文], ...]]
const SCENES = [
  [3.2, 'title', '', []],
  [4.2, 'jan', '2026.01.01', [[0, '1月 · 新年第一场雪\n它把自己团成了一个团子', 'January. The first snow of the year. It curled up into a little ball.']]],
  [4.2, 'spring', '2026.04.12', [[0, '4月 · 第一次带它出门\n它追了一下午的蝴蝶', 'April. Its first trip outside. It chased butterflies all afternoon.']]],
  [4.4, 'june', '2026.06.18  02:13', [[0, '6月 · 加班到凌晨两点\n它就趴在键盘上陪我', 'June. Working until 2 a.m. It kept me company, right on my keyboard.']]],
  [5.0, 'aug', '2026.08.27', [[0, '8月 · 那天，什么都不顺', 'August. That day, nothing went right.'],
                              [2.3, '它什么也没说\n只是轻轻靠了过来', "It didn't say a thing. It just leaned in close."]]],
  [4.0, 'oct', '2026.10.03', [[0, '10月 · 搬家\n它第一个住进了纸箱', 'October. Moving day. It moved into a box before anyone else.']]],
  [4.4, 'dec', '2026.12.24', [[0, '12月 · 又下雪了\n今年，我们一起看了两场雪', 'December. Snow again. This year we watched two snowfalls together.']]],
  [5.2, 'album', '', [[0.4, '翻相册才发现\n这一年的每张照片里，都有它', "Looking through the album: it's in every photo this year."]]],
  [5.0, 'twist', '', [[0, '我一直以为\n是我在照顾它', 'I always thought I was the one taking care of it.'],
                      [2.4, '其实是它\n陪我走过了2026', 'But really, it was the one who walked me through 2026.']]],
  [3.8, 'end', '', []],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

// ------------------------------------------------------------------ renderer + 调色
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
// 电影感调色: 色调 / 饱和度 / 暗角 / 颗粒
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uSat: { value: 1.08 },
              uVig: { value: 0.22 }, uGrain: { value: 0.025 }, uLift: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uSat, uVig, uGrain, uLift; uniform vec3 uTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * uTint;
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, uSat);
      c = c*(1.0-uLift) + uLift*vec3(1.0,0.96,0.98);
      c *= mix(1.0, smoothstep(1.0,0.3,length((vUv-0.5)*vec2(1.0,1.25))), uVig);
      c += (hash(vUv*vec2(1080.,1920.)+fract(uTime*7.)*91.)-0.5)*uGrain;
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lamp = new THREE.SpotLight('#ffc98a', 0, 9, 0.75, 0.6, 1.2); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); scene.add(lamp, lamp.target);
const glow = new THREE.PointLight('#ffb070', 0, 8, 1.5); scene.add(glow);
const screenLight = new THREE.PointLight('#8fc0ff', 0, 4, 1.5); scene.add(screenLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
const winTex = canvasTex(512, 384, () => {});
const glassMat = new THREE.MeshBasicMaterial({ map: winTex });
const curtains = [];
let backW, sideWs = [], catTree;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx < 0 ? -3.6 : 3.8, 4.5, 1.6); room.add(w); sideWs.push(w); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sill = box(3.1, 0.12, 0.4, '#ffffff', 0.03); sill.position.set(1.4, 2.14, -3.2); room.add(sill);
  for (const sx of [-1, 1]) {   // 窗帘 (会飘)
    const piv = new THREE.Group(); piv.position.set(1.4 + sx * 1.65, 4.45, -3.15); room.add(piv);
    const c = box(0.55, 2.6, 0.08, '#fff3c8', 0.04); c.position.y = -1.3; piv.add(c);
    curtains.push(piv);
  }
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.6, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.6, 1.2, -3.0); room.add(sr);
  for (const x of [-3.15, -0.05]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-2.3, -0.9]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  catTree = new THREE.Group(); room.add(catTree);
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); catTree.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); catTree.add(pl); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
  // 墙上挂一排小灯串
  for (let i = 0; i < 14; i++) { const b = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(['#ffd36b', '#ff9ec0', '#9fd8ff'][i % 3], { emissive: new THREE.Color(['#ffd36b', '#ff9ec0', '#9fd8ff'][i % 3]), emissiveIntensity: 1.2 })); b.position.set(-3.2 + i * 0.26, 4.4 - 0.25 * Math.sin(i / 13 * Math.PI), -3.35); room.add(b); }
}
// 窗外: 夜雪烟花 / 白天 / 下雨 / 黄昏
function drawWindow(mode, t) {
  const g = winTex.userData.g, w = 512, h = 384, r = rng(9);
  const pal = { night: ['#1d2457', '#5a3f8f'], day: ['#8fc6f5', '#d9ecfb'], rain: ['#56637f', '#8b95ad'], sunset: ['#f08a6a', '#ffd08a'] }[mode];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'night') {
    g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(400, 70, 28, 0, 7); g.fill();
    for (let i = 0; i < 30; i++) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); g.fillStyle = '#fff'; g.fillRect(r() * w, r() * 180, 3, 3); } g.globalAlpha = 1;
    for (const [bt, bx, by, col] of [[0.2, 140, 110, '#ff7aa8'], [1.1, 330, 90, '#ffd34d'], [2.0, 220, 70, '#7fd0ff'], [2.9, 90, 80, '#b28cff'], [3.6, 380, 120, '#ff9a5d']]) {
      const u = ((t - bt) % 4 + 4) % 4; if (u > 1.4) continue;     // 烟花
      const rad = 70 * Math.sqrt(u / 1.4); g.globalAlpha = clamp(1.3 - u);
      g.fillStyle = col; for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; g.beginPath(); g.arc(bx + Math.cos(a) * rad, by + Math.sin(a) * rad + u * 10, 4, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }
  }
  if (mode === 'sunset') { g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(260, 250, 60, 0, 7); g.fill(); }
  if (mode === 'day') { g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 3; i++) { const x = ((i * 190 + t * 20) % 700) - 100; g.beginPath(); g.ellipse(x, 60 + i * 30, 50, 18, 0, 0, 7); g.ellipse(x + 30, 50 + i * 30, 34, 20, 0, 0, 7); g.fill(); } }
  const cols = mode === 'rain' ? ['#6f7896', '#7c86a3', '#69728f'] : mode === 'night' ? ['#3c3570', '#4a3f80', '#36306a'] : mode === 'sunset' ? ['#b0608a', '#9a5a9a', '#c06c86'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) {
    const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46 | 0) % cols.length]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      const on = r() < (mode === 'day' ? 1 : 0.55);
      g.fillStyle = mode === 'day' ? 'rgba(255,255,255,0.85)' : on ? '#ffd98a' : 'rgba(0,0,0,0.15)'; g.fillRect(wx, wy, 7, 12);
    }
  }
  if (mode === 'night') { g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const sx = r() * w, sp = 30 + r() * 30, ph = r() * h; const y = (ph + t * sp) % h; g.globalAlpha = 0.9; g.beginPath(); g.arc(sx + 8 * Math.sin(t + i), y, 2 + r() * 2.5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (mode === 'rain') {
    g.strokeStyle = 'rgba(220,230,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 120; i++) { const sx = r() * w, ph = r() * h, y = (ph + t * 700) % h; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx - 6, y + 26); g.stroke(); }
    g.fillStyle = 'rgba(230,240,255,0.5)'; for (let i = 0; i < 25; i++) { const dx = r() * w, dy = (r() * h + t * 25 * r()) % h; g.beginPath(); g.ellipse(dx, dy, 4, 6, 0, 0, 7); g.fill(); }
  }
  winTex.needsUpdate = true;
}

// 6月: 书桌 + 台灯 + 笔记本
const desk = new THREE.Group(); room.add(desk);
const laptopTex = canvasTex(320, 200, () => {});
const keyboardZ = -0.95;
{
  const top = box(2.4, 0.08, 1.0, '#f6e6d8', 0.03); top.position.set(0, 1.05, -1.0); desk.add(top);
  const front = box(2.4, 1.0, 0.06, '#e9cdb8', 0.02); front.position.set(0, 0.52, -0.52); desk.add(front);
  for (const sx of [-1, 1]) { const s_ = box(0.06, 1.0, 1.0, '#e9cdb8', 0.02); s_.position.set(sx * 1.17, 0.52, -1.0); desk.add(s_); }
  const base = box(0.9, 0.04, 0.6, '#c9c9d6', 0.02); base.position.set(-0.15, 1.11, keyboardZ); desk.add(base);
  const lidG = new THREE.Group(); lidG.position.set(-0.15, 1.13, keyboardZ - 0.3); lidG.rotation.x = -0.25; desk.add(lidG);
  const lid = box(0.9, 0.6, 0.03, '#c9c9d6', 0.02); lid.position.y = 0.3; lidG.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.52), new THREE.MeshBasicMaterial({ map: laptopTex })); scr.position.set(0, 0.3, -0.02); scr.rotation.y = Math.PI; lidG.add(scr);
  const lampBase = box(0.3, 0.06, 0.3, '#ffffff', 0.03); lampBase.position.set(0.85, 1.12, -1.2); desk.add(lampBase);
  const arm = box(0.05, 0.8, 0.05, '#ffffff', 0.02); arm.position.set(0.85, 1.5, -1.2); desk.add(arm);
  const shade = mesh(new THREE.ConeGeometry(0.22, 0.26, 20, 1, true), std('#ffd0e0', { side: THREE.DoubleSide, emissive: new THREE.Color('#ffb07a'), emissiveIntensity: 0.6 })); shade.position.set(0.72, 1.9, -1.1); shade.rotation.z = 0.5; desk.add(shade);
  const mug = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), std('#7fb6ec')); mug.position.set(-0.85, 1.17, -0.85); desk.add(mug);
}
function drawLaptop(t, catOn) {
  const g = laptopTex.userData.g; g.fillStyle = '#20263d'; g.fillRect(0, 0, 320, 200);
  g.font = `20px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillStyle = '#9fd8ff'; g.fillText('方案_最终版_v7.doc', 14, 12);
  g.fillStyle = '#d6dcf0';
  const lines = ['第三季度总结', '一、项目进度……', '二、问题与对策', '三、下一步计划'];
  lines.forEach((l, i) => g.fillText(l, 14, 46 + i * 28));
  if (catOn) { g.fillStyle = '#ff9ec0'; g.font = `22px ${FONT}`; g.fillText('fffffffffffffffffffff', 14, 46 + 4 * 28 + 4); g.fillText('ggggggggggggg喵', 14, 46 + 5 * 28); }
  else if ((t % 1) < 0.5) { g.fillStyle = '#fff'; g.fillRect(14 + 120, 46 + 3 * 28, 10, 22); }
  laptopTex.needsUpdate = true;
}
// 10月: 纸箱
const boxes = new THREE.Group(); room.add(boxes);
const catBox = new THREE.Group(); boxes.add(catBox);
const carryBox = box(0.8, 0.55, 0.6, '#d9a86c', 0.03); scene.add(carryBox);
const flaps = [];
{
  const card = std('#d9a86c'), tape = std('#f2e3c4');
  for (const [w, h, d, x, y, z, ry] of [[1.1, 0.8, 0.9, -2.2, 0.4, -1.8, 0.1], [0.9, 0.7, 0.8, -2.1, 1.15, -1.8, -0.15], [1.0, 0.9, 1.0, 2.3, 0.45, -1.6, 0.25], [0.8, 0.6, 0.7, -2.6, 0.3, -0.4, 0.5]]) {
    const b = mesh(rbox(w, h, d, 0.03), card); b.position.set(x, y, z); b.rotation.y = ry; boxes.add(b);
    const tp = mesh(rbox(w * 0.2, 0.01, d + 0.01, 0.003), tape); tp.position.set(x, y + h / 2 + 0.005, z); tp.rotation.y = ry; boxes.add(tp);
  }
  // 打开的纸箱 (猫从这里冒出来)
  const bw = 1.3, bh = 0.8, bd = 1.4, th = 0.04;
  for (const [w, h, d, x, y, z] of [[bw, th, bd, 0, th / 2, 0], [bw, bh, th, 0, bh / 2, bd / 2], [bw, bh, th, 0, bh / 2, -bd / 2], [th, bh, bd, bw / 2, bh / 2, 0], [th, bh, bd, -bw / 2, bh / 2, 0]]) {
    const p = mesh(rbox(w, h, d, 0.01), card); p.position.set(x, y, z); catBox.add(p);
  }
  for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const piv = new THREE.Group(); piv.position.set(sx * bw / 2, bh, sz * bd / 2); catBox.add(piv);
    const f = mesh(rbox(sz ? bw : 0.45, 0.03, sz ? 0.45 : bd, 0.01), card); f.position.set(sx * 0.22, 0, sz * 0.22); piv.add(f);
    flaps.push([piv, sx, sz]);
  }
  const lbl = canvasTex(256, 128, (g) => { g.fillStyle = '#d9a86c'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#7a4d2a'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 112); g.fillStyle = '#7a4d2a'; g.font = `56px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('易碎·猫', 128, 66); });
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshStandardMaterial({ map: lbl })); lp.position.set(0, 0.42, bd / 2 + 0.025); catBox.add(lp);
}
// 12月: 圣诞树 + 礼物 + 吊着的小球
const xmas = new THREE.Group(); room.add(xmas);
const bulbs = [];
const ornament = new THREE.Group(); xmas.add(ornament);
const giftBox = new THREE.Group(); scene.add(giftBox);
{
  const green = std('#3f9e6a');
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.ConeGeometry(1.1 - i * 0.22, 0.9, 8), green); c.position.set(0, 0.9 + i * 0.55, 0); xmas.add(c); }
  const trunk = box(0.25, 0.5, 0.25, '#9a6440', 0.03); trunk.position.y = 0.25; xmas.add(trunk);
  const star = mesh(new THREE.OctahedronGeometry(0.2), std('#ffd34d', { emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 1.5 })); star.position.y = 3.05; xmas.add(star); bulbs.push(star);
  const r = rng(4);
  for (let i = 0; i < 26; i++) {
    const lvl = r(), y = 0.6 + lvl * 2.2, rad = (1.0 - lvl * 0.85) * 1.02, a = i * 2.4;
    const col = ['#ff5d7a', '#ffd34d', '#7fd0ff', '#b28cff', '#ffffff'][i % 5];
    const b = mesh(new THREE.SphereGeometry(0.06, 10, 8), std(col, { emissive: new THREE.Color(col), emissiveIntensity: 1 })); b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); xmas.add(b); bulbs.push(b);
  }
  for (const [x, z, c, s] of [[-0.9, 0.7, '#ff7aa8', 0.45], [0.8, 0.8, '#7fb6ec', 0.4], [-0.2, 1.0, '#ffd34d', 0.35]]) {
    const gb = box(s, s, s, c, 0.04); gb.position.set(x, s / 2, z); xmas.add(gb);
    const rb = box(s * 0.18, s + 0.01, s + 0.01, '#ffffff', 0.01); rb.position.set(x, s / 2, z); xmas.add(rb);
  }
  const str_ = box(0.015, 0.5, 0.015, '#ffffff', 0.005); str_.position.y = -0.25; ornament.add(str_);
  const ball = mesh(new THREE.SphereGeometry(0.12, 20, 14), std('#e2453f', { roughness: 0.3, metalness: 0.2 })); ball.position.y = -0.55; ornament.add(ball);
  const g1 = box(0.5, 0.42, 0.42, '#ff7aa8', 0.04); giftBox.add(g1);
  const g2 = box(0.1, 0.43, 0.43, '#ffffff', 0.01); giftBox.add(g2);
  const g3 = box(0.51, 0.1, 0.43, '#ffffff', 0.01); giftBox.add(g3);
}

// ------------------------------------------------------------------ 户外 (4月春游)
const park = new THREE.Group(); scene.add(park);
const clouds = [], butterflies = [];
{
  const grass = mesh(new THREE.PlaneGeometry(80, 80), std('#8fd17a'), false, true); grass.rotation.x = -Math.PI / 2; park.add(grass);
  const path = mesh(new THREE.PlaneGeometry(2.2, 60), std('#f3d9a4'), false, true); path.rotation.x = -Math.PI / 2; path.rotation.z = 0.25; path.position.set(0.3, 0.005, -10); park.add(path);
  const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ff9a7a'];
  const winT = canvasTex(64, 128, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(120,150,210,0.55)'; for (let y = 10; y < 120; y += 22) for (let x = 8; x < 60; x += 20) g.fillRect(x, y, 12, 14); });
  for (let i = 0; i < 14; i++) {
    const bw = 2 + r() * 2, bh = 3 + r() * 6;
    const b = mesh(rbox(bw, bh, 2, 0.1), std(cols[i % 6])); b.position.set(-24 + i * 3.6 + r(), bh / 2, -26 - r() * 6); park.add(b);
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.8, bh * 0.85), new THREE.MeshStandardMaterial({ map: winT, transparent: true, opacity: 0.8 })); wp.position.set(b.position.x, bh / 2, b.position.z + 1.01); park.add(wp);
  }
  const trunkM = std('#a9744f'), blossom = [std('#ffb3cf'), std('#ff9cc0'), std('#ffd0e2')];
  for (const [x, z, s] of [[-3.2, -3.5, 1.1], [3.4, -4.5, 1.2], [-5.5, -9, 1.3], [5.8, -11, 1.4], [-2.2, -14, 1.2], [1.8, -2.0, 0.8]]) {
    const tg = new THREE.Group(); tg.position.set(x, 0, z); tg.scale.setScalar(s); park.add(tg);
    const tr = box(0.35, 2.0, 0.35, trunkM, 0.05); tr.position.y = 1.0; tg.add(tr);
    for (let k = 0; k < 6; k++) { const bl = mesh(rbox(1.1, 0.9, 1.1, 0.25), blossom[k % 3]); bl.position.set((r() - 0.5) * 1.6, 2.3 + r() * 0.9, (r() - 0.5) * 1.4); tg.add(bl); }
  }
  for (let i = 0; i < 18; i++) { const f = mesh(new THREE.SphereGeometry(0.07, 8, 6), std(['#fff6a8', '#ffffff', '#ffb3cf'][i % 3])); f.position.set((r() - 0.5) * 9, 0.06, 1.5 - r() * 7); park.add(f); }
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group(); cg.position.set(-14 + i * 9, 10 + r() * 4, -30); park.add(cg);
    for (let k = 0; k < 3; k++) { const c = mesh(rbox(2.4, 1.2, 1.2, 0.5), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 }), false, false); c.position.set(k * 1.5 - 1.5, (k % 2) * 0.5, 0); cg.add(c); }
    clouds.push(cg);
  }
  const wingT = canvasTex(128, 128, (g) => { g.fillStyle = '#ffd34d'; g.beginPath(); g.ellipse(64, 44, 54, 38, 0.3, 0, 7); g.fill(); g.fillStyle = '#ff9ec0'; g.beginPath(); g.ellipse(56, 96, 34, 26, -0.3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(80, 40, 10, 0, 7); g.fill(); });
  for (let i = 0; i < 3; i++) {
    const bf = new THREE.Group(); scene.add(bf);
    const bd = box(0.04, 0.04, 0.22, '#5a3a4a', 0.015); bf.add(bd);
    const wings = [];
    for (const sx of [-1, 1]) { const piv = new THREE.Group(); bf.add(piv); const wg = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: wingT, transparent: true, side: THREE.DoubleSide, alphaTest: 0.1 })); wg.rotation.x = -Math.PI / 2; wg.position.x = sx * 0.15; wg.scale.x = sx; piv.add(wg); wings.push([piv, sx]); }
    butterflies.push({ bf, wings });
  }
}
function flap(b, t, x, y, z, yaw = 0) {
  b.bf.visible = true; b.bf.position.set(x, y, z); b.bf.rotation.set(0, yaw, 0.1 * Math.sin(t * 3));
  const a = 0.2 + 1.1 * Math.abs(Math.sin(t * 13));
  b.wings.forEach(([p, sx]) => { p.rotation.z = sx * a; });
}

const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkles = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkles);
const petals = makeSparkles(60, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const snow = makeSparkles(140, [14, 9, 10], '#ffffff', 0.8, 13, -0.5); scene.add(snow);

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
  ctx.globalAlpha = clamp((life - age) / 0.3);
  txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10);
  ctx.globalAlpha = 1;
}
function heart2d(x, y, s, col = '#ff6f9e') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 40);
  ctx.bezierCurveTo(-70, -10, -40, -60, 0, -25); ctx.bezierCurveTo(40, -60, 70, -10, 0, 40); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-24, -18, 9, 6, -0.6, 0, 7); ctx.fill(); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function dateStamp(s, lt) {   // 家用摄像机日期戳 (右上角)
  if (!s || lt < 0.25) return;
  ctx.globalAlpha = clamp((lt - 0.25) / 0.2);
  txt(s, W - 60, 150, 44, '#ffb547', 'rgba(60,20,40,0.55)', 6, 'right');
  ctx.globalAlpha = 1;
}
function drawCaption(caps, lt) {
  let c = null; for (const cc of caps) if (lt >= cc[0]) c = cc;
  if (!c) return;
  const [t0, cap, en] = c, age = lt - t0;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = age - i * 0.14; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5e2f45', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (age > 0.25) { ctx.globalAlpha = clamp((age - 0.25) / 0.2); txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6); ctx.globalAlpha = 1; }
}
function letterbox(k) { if (k <= 0) return; const h = 130 * smooth(k); ctx.fillStyle = '#1c1020'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
function zzz(x, y, lt) {
  for (let i = 0; i < 3; i++) { const u = (lt * 0.7 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('z', x + u * 70 + 10 * Math.sin(lt * 3 + i), y - u * 160, 40 + u * 30, '#ffffff', LAV, 8); }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 相册快照 (开场前先把每个月的画面渲染成照片)
const SNAPS = [['jan', 2.6, '1月 · 团子'], ['spring', 1.8, '4月 · 蝴蝶'], ['june', 3.4, '6月 · 键盘'], ['aug', 4.4, '8月 · 靠过来'], ['oct', 2.4, '10月 · 纸箱'], ['dec', 2.6, '12月 · 第二场雪']];
const snapCanvas = [];

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const hideAll = () => {
  room.visible = park.visible = stage.visible = desk.visible = boxes.visible = xmas.visible = false;
  catTree.visible = true; carryBox.visible = giftBox.visible = false;
  cat.root.visible = person.root.visible = false;
  butterflies.forEach(b => b.bf.visible = false); hearts.forEach(h => h.visible = false);
  sparkles.visible = true; petals.visible = true; snow.visible = false;
};

function setup(name, lt, dur, gt) {
  hideAll();
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  person.root.rotation.set(0, 0, 0);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8');
  sun.intensity = 2.3; sun.color.set('#fff0e0'); sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0);
  lamp.intensity = 0; glow.intensity = 0; screenLight.intensity = 0;
  G.uTint.value.setRGB(1, 1, 1); G.uSat.value = 1.08; G.uVig.value = 0.22; G.uLift.value = 0; bloom.strength = 0.2;
  backW.material.color.set('#f2a7c3'); sideWs.forEach(w => w.material.color.set('#b99ae6'));
  setSky('#79b6f0', '#cfe6fb');
  curtains.forEach((c, i) => { c.rotation.x = 0.04 * Math.sin(gt * 1.3 + i); c.rotation.z = 0.03 * Math.sin(gt * 0.9 + i * 2); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0]; camera.fov = 32;
  let letter = 0;
  switch (name) {
    case 'title': {
      stage.visible = true; stage.material.color.set('#ffd0e0'); setSky('#f7a8c8', '#ffe3ee');
      snow.visible = true;
      cat.root.position.set(0.75, 0, 0.4); cat.root.rotation.y = -0.35;
      cat.update(gt, { dropY: drop(lt - 0.3), hop: lt > 1.2 ? 0.6 : 0, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      person.root.position.set(-0.95, 0, 0.0); person.root.rotation.y = 0.35; person.update(lt, { wave: true, happy: lt > 1.0 && lt < 2.4 });
      camPos = [0, 2.2, 12.5]; camTgt = [0, 2.2, 0];
      break;
    }
    case 'jan': {      // 新年夜: 窗外下雪放烟花, 猫团成团子睡在地毯上, 她回头看它
      room.visible = true; drawWindow('night', gt);
      hemi.intensity = 0.7; hemi.color.set('#c9c6ff'); sun.intensity = 0.4; sun.color.set('#9fb4ff'); sun.position.set(1.4, 5, -6);
      glow.intensity = 9; glow.color.set('#ffb070'); glow.position.set(-1.5, 2.2, 1.5);
      backW.material.color.set('#e7a0c6');
      G.uTint.value.setRGB(1.0, 0.96, 1.04); bloom.strength = 0.35;
      cat.root.position.set(-0.4, 0, 0.7); cat.root.rotation.y = 0.9;
      cat.update(gt, { curl: 1, eyes: lt > 2.9 ? 'happy' : 'sleep', mouth: 'w', yaw: lt > 2.9 ? -0.5 : 0.3, tails: { mode: 'single' } });
      const turn = smooth((lt - 1.6) / 0.9);
      person.root.position.set(1.1, 0, -1.9); person.root.rotation.y = lerp(2.7, -0.75, turn);
      person.update(lt, { happy: turn > 0.9, headPitch: 0.25 * turn, look: -0.6 });
      camPos = [0.3, 2.7, 9.8]; camTgt = [0.3, 1.7, -1.0];
      L(() => { if (lt < 2.9) { const [x, y] = proj(cat.root, [0, 1.6, 0]); zzz(x, y, lt); } });
      L(() => pop('新年快乐', 820, 360, 64, '#ff7aa8', lt - 0.4, 1.8));
      break;
    }
    case 'spring': {   // 春游: 樱花 + 蝴蝶, 猫一路蹦着追
      park.visible = true; setSky('#6fb2f2', '#d8eefc'); petals.visible = true;
      sun.position.set(5, 10, 4); hemi.groundColor.set('#9fd08a');
      clouds.forEach((c, i) => { c.position.x = -14 + i * 9 + ((gt * 0.5) % 9); });
      const cx = lerp(-1.4, 1.4, lt / dur);
      cat.root.position.set(cx, 0, 0.4); cat.root.rotation.y = 1.2;
      const bx = cx + 0.9 + 0.3 * Math.sin(lt * 2.3), by = 1.1 + 0.35 * Math.sin(lt * 3.1);
      cat.update(gt, { hop: 1, walk: 1, yaw: -0.6, pitch: -0.35 - 0.15 * Math.sin(lt * 3.1), look: 0.8, lookY: -0.8, mouth: 'o' });
      flap(butterflies[0], gt, bx, by, 0.6 + 0.2 * Math.sin(lt * 1.7), -0.6);
      flap(butterflies[1], gt + 0.4, -2.2 + 0.4 * Math.sin(lt), 2.0 + 0.3 * Math.sin(lt * 2), -2.5, 0.8);
      flap(butterflies[2], gt + 0.9, 2.6 + 0.3 * Math.sin(lt * 1.3), 1.6, -3.5, -1.2);
      person.root.position.set(lerp(-2.3, -0.4, lt / dur), 0, -1.4); person.root.rotation.y = 0.5;
      person.update(lt, { happy: true, wave: lt > 2.0, headYaw: 0.4 });
      camPos = [lerp(-0.8, 0.8, lt / dur), 1.9, 9.5]; camTgt = [lerp(-0.6, 0.6, lt / dur), 1.4, -0.5];
      L(() => { const [x, y] = proj(butterflies[0].bf); pop('别跑！', clamp(x + 40, 200, 880), y - 110, 56, PINK, lt - 1.1, 1.6); });
      break;
    }
    case 'june': {     // 深夜加班: 台灯 + 屏幕光, 猫跳上键盘
      room.visible = true; desk.visible = true; drawWindow('night', gt + 7);
      hemi.intensity = 0.28; hemi.color.set('#8f9cff'); sun.intensity = 0.15; sun.color.set('#8fa0ff'); sun.position.set(1.4, 5, -6);
      lamp.intensity = 28; lamp.position.set(0.72, 1.95, -1.1); lamp.target.position.set(-0.1, 1.05, -0.9);
      screenLight.intensity = 2.2; screenLight.position.set(-0.15, 1.45, -0.95);
      backW.material.color.set('#c58fb8'); sideWs.forEach(w => w.material.color.set('#8f7cc0'));
      G.uTint.value.setRGB(1.02, 0.96, 1.05); bloom.strength = 0.45; G.uVig.value = 0.4;
      const onKb = lt > 2.0;
      drawLaptop(gt, onKb);
      person.root.position.set(-0.15, -0.62, -1.75);
      const yawn = lt < 1.4 ? smooth(lt / 0.4) * (1 - smooth((lt - 1.0) / 0.4)) : 0;
      person.update(lt, { type: !onKb, headPitch: onKb ? -0.05 : 0.18, happy: lt > 2.6, look: -0.2, shock: lt > 2.0 && lt < 2.6, headTilt: 0.15 * yawn });
      // 猫: 先坐在桌角, 再跳到键盘上趴下
      const j = smooth((lt - 1.6) / 0.45);
      cat.root.scale.setScalar(0.45);
      cat.root.position.set(lerp(0.75, -0.15, j), 1.09 + Math.sin(Math.PI * j) * 0.5, lerp(-0.65, keyboardZ + 0.05, j));
      cat.root.rotation.y = lerp(-0.4, 0.15, j);
      cat.update(gt, { curl: onKb ? smooth((lt - 2.1) / 0.3) : 0, eyes: onKb && lt > 2.6 ? 'happy' : 'normal', yaw: onKb ? 0.2 : -0.5 * Math.sin(lt * 1.5), tilt: onKb ? 0.2 : 0, look: onKb ? 0 : -0.7 });
      camPos = [0.5, 2.1, 4.3]; camTgt = [-0.05, 1.6, -1.1]; camera.fov = 40;
      L(() => pop('啪嗒', 760, 760, 72, '#ffb547', lt - 2.05, 1.0));
      L(() => { if (lt < 1.6) { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('…', x, y, 70, '#ffffff', lt - 0.5); } });
      break;
    }
    case 'aug': {      // 低谷: 下雨, 冷色, 她低着头; 猫走过来靠在她腿边
      room.visible = true; drawWindow('rain', gt);
      catTree.visible = true;
      hemi.intensity = 0.8; hemi.color.set('#b9c6ff'); hemi.groundColor.set('#7c7a9e');
      sun.intensity = 0.9; sun.color.set('#b8c8ff'); sun.position.set(1.4, 6, -6);
      backW.material.color.set('#b49ac8'); sideWs.forEach(w => w.material.color.set('#9a8cc8'));
      const warm = smooth((lt - 3.0) / 1.6);
      G.uTint.value.setRGB(lerp(0.88, 1.0, warm), lerp(0.93, 0.98, warm), lerp(1.08, 1.0, warm)); G.uSat.value = lerp(0.6, 0.95, warm); G.uVig.value = 0.45;
      glow.intensity = 6 * warm; glow.color.set('#ffb98a'); glow.position.set(0.5, 1.5, 0.8);
      sparkles.visible = false; petals.visible = false;
      letter = smooth(lt / 0.8);
      person.root.position.set(0.6, 0, -1.4); person.root.rotation.y = -0.25;
      const look = smooth((lt - 2.8) / 0.8);
      person.update(lt, { sad: look < 0.6, happy: false, tear: look < 0.6 ? (lt * 0.6) % 1 : -1, headPitch: lerp(0.35, 0.5, look), headYaw: lerp(0.1, 0.45, look), look: -0.5 });
      const w = smooth(clamp((lt - 0.6) / 2.0));
      cat.root.position.set(lerp(-2.6, 0.05, w), 0, lerp(0.9, -0.9, w)); cat.root.rotation.y = lerp(1.6, 0.9, w);
      cat.root.scale.setScalar(0.85);
      cat.update(gt, { walk: w < 0.98 ? 1 : 0, yaw: lt > 2.6 ? -0.3 : 0, pitch: lt > 2.6 ? -0.45 : 0, tilt: lt > 2.6 ? 0.3 + 0.08 * Math.sin(lt * 4) : 0, look: 0.6, lookY: -1, ears: 0.2 });
      camPos = [lerp(-0.6, -0.2, lt / dur), 1.9, 7.4]; camTgt = [0.1, 1.45, -1.0];
      L(() => { if (lt > 3.0) { const [x, y] = proj(cat.root, [0, 2.6, 0.4]); heart2d(x + 30, y - 20 * ((lt - 3) % 1.2), 50 * back((lt - 3.0) / 0.4), '#ff8fb1'); } });
      break;
    }
    case 'oct': {      // 搬家: 纸箱堆, 猫从纸箱里冒出来
      room.visible = true; boxes.visible = true; catTree.visible = false; drawWindow('day', gt);
      sun.position.set(3, 9, 5); G.uSat.value = 1.12;
      catBox.position.set(0.5, 0, 0.3); catBox.rotation.y = -0.2;
      const up = lt < 1.5 ? 0 : back((lt - 1.5) / 0.45, 2.4);
      flaps.forEach(([p, sx, sz], k) => { const a = 0.4 + 1.2 * up + 0.08 * Math.sin(gt * 4 + k); p.rotation.x = sz * a; p.rotation.z = -sx * a; });
      cat.root.scale.setScalar(0.6);
      cat.root.position.set(0.5 + 0.06 * Math.sin(lt * 1.3), lerp(-1.1, 0.12, up), 0.25); cat.root.rotation.y = -0.2;
      cat.update(gt, { yaw: 0.3 * Math.sin(lt * 2.2), tilt: lt > 2.3 ? 0.3 : 0, eyes: lt > 2.6 ? 'happy' : 'normal', mouth: lt > 1.5 && lt < 2.5 ? 'o' : 'w' });
      person.root.position.set(-1.0, 0, -0.9); person.root.rotation.y = 0.45;
      person.update(lt, { box: lt < 1.9, shock: lt > 1.55 && lt < 2.4, happy: lt >= 2.4, headYaw: 0.25 });
      carryBox.visible = lt < 1.9; carryBox.position.set(-1.0 + 0.4 * Math.sin(0.45) * 1.4, 1.45, -0.9 + 0.62 * Math.cos(0.45)); carryBox.rotation.y = 0.45;
      camPos = [0.2, 2.6, 8.8]; camTgt = [-0.2, 1.3, -0.4];
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pop('喵！', x + 60, y - 30, 80, PINK, lt - 1.65, 1.4); });
      L(() => pop('？！', 280, 620, 70, LAV, lt - 1.7, 0.9));
      break;
    }
    case 'dec': {      // 平安夜: 圣诞树 + 又下雪, 戴红围巾的猫拍挂球
      room.visible = true; xmas.visible = true; catTree.visible = false; drawWindow('night', gt + 3);
      xmas.position.set(2.0, 0, -2.0);
      hemi.intensity = 0.9; hemi.color.set('#ffe0d0'); sun.intensity = 0.5; sun.color.set('#a8b8ff'); sun.position.set(1.4, 5, -6);
      glow.intensity = 14; glow.color.set('#ffb070'); glow.position.set(1.6, 1.8, -1.0);
      bloom.strength = 0.45; G.uTint.value.setRGB(1.04, 0.98, 0.96);
      bulbs.forEach((b, i) => { b.material.emissiveIntensity = 0.5 + 1.6 * (0.5 + 0.5 * Math.sin(gt * 3 + i * 1.7)); });
      ornament.position.set(-0.55, 1.5, 0.75); ornament.rotation.z = 0.35 * Math.sin(gt * 3.5); ornament.rotation.x = 0.2 * Math.sin(gt * 2.3);
      cat.root.position.set(0.85, 0, -0.1); cat.root.rotation.y = 0.35;
      cat.update(gt, { scarf: true, bat: true, yaw: 0.25 * Math.sin(lt * 1.5), pitch: -0.18, look: 0.6, lookY: -1, tails: { mode: 'single' }, mouth: 'o' });
      person.root.position.set(-0.55, 0, -1.0); person.root.rotation.y = 0.35;
      person.update(lt, { box: true, happy: lt > 1.5, headYaw: 0.35 });
      giftBox.visible = true; giftBox.position.set(-0.55 + 0.62 * Math.sin(0.35), 1.42, -1.0 + 0.62 * Math.cos(0.35)); giftBox.rotation.y = 0.35;
      camPos = [0.3, 2.5, 10.0]; camTgt = [0.6, 1.6, -1.0];
      L(() => pop('Merry Christmas', 700, 380, 56, '#e2453f', lt - 0.5, 2.2));
      break;
    }
    case 'album': {    // 相册: 照片一张张挂上绳子, 下面猫抬头看
      stage.visible = true; stage.material.color.set('#e7d3ff'); setSky('#b89ae8', '#fbe3f0');
      cat.root.position.set(0, 0, 0.6); cat.root.rotation.y = 0.25 * Math.sin(lt * 0.8);
      cat.update(gt, { dropY: drop(lt - 1.0) - (lt < 1.0 ? 9 : 0), pitch: -0.4, yaw: 0.4 * Math.sin(lt * 1.2), look: Math.sin(lt * 1.2), lookY: -1, tilt: 0.15 * Math.sin(lt * 1.7) });
      camPos = [0, 3.0, 11]; camTgt = [0, 3.6, 0];
      L(() => drawAlbum(lt));
      break;
    }
    case 'twist': {    // 反转: 黄昏的窗边, 她把猫抱起来
      room.visible = true; drawWindow('sunset', gt);
      hemi.intensity = 1.1; hemi.color.set('#ffd8c0'); hemi.groundColor.set('#c98a9a');
      sun.intensity = 3.0; sun.color.set('#ffb070'); sun.position.set(1.4, 4.5, -7);
      glow.intensity = 8; glow.color.set('#ffb38a'); glow.position.set(0.6, 2.4, 2.0);
      backW.material.color.set('#f6a8b8'); G.uTint.value.setRGB(1.06, 0.98, 0.92); bloom.strength = 0.5; G.uVig.value = 0.35;
      letter = 1 - smooth((lt - 3.8) / 1.0);
      person.root.position.set(0.15, 0, -0.6); person.root.rotation.y = -0.15;
      person.update(lt, { hug: 0.85, happy: lt > 1.2, headPitch: 0.22, headTilt: 0.12 * Math.sin(lt * 0.9), look: 0 });
      cat.root.scale.setScalar(0.5); cat.root.rotation.y = 0.5;
      cat.root.position.set(0.15 + 0.15, 1.42 + 0.02 * Math.sin(lt * 2), -0.6 + 0.78);
      cat.update(gt, { eyes: lt > 2.4 ? 'happy' : 'normal', pitch: -0.25, yaw: -0.7, look: -0.8, lookY: -0.8, tilt: 0.2 });
      hearts.forEach((h, i) => { if (lt < 2.6) return; h.visible = true; const u = ((lt - 2.6) * 0.35 + i / 14) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 1.4 + 0.15 * Math.sin(lt * 2 + i), 1.6 + u * 2.6, -0.2 + Math.cos(i) * 0.4); h.scale.setScalar(0.28 * Math.sin(Math.PI * u) + 0.01); });
      const k = smooth(lt / dur);
      camPos = [lerp(-0.8, 0.0, k), lerp(2.0, 2.15, k), lerp(6.6, 4.2, k)]; camTgt = [0.2, lerp(1.7, 2.0, k), -0.6];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0'); snow.visible = true;
      cat.root.position.set(0.7, 0, 0.4); cat.root.scale.setScalar(0.8); cat.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', scarf: true, yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      person.root.position.set(-0.8, 0, 0); person.root.rotation.y = 0.3; person.update(lt, { wave: true, happy: true });
      camPos = [0, 1.8, 11]; camTgt = [0, 2.6, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, letter };
}

function drawAlbum(lt) {
  const rows = [[0, 1, 2], [3, 4, 5]];
  const pan = 18 * Math.sin(lt * 0.6);
  rows.forEach((row, ri) => {
    const sy = 300 + ri * 520;
    // 绳子
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-20, sy - 30); ctx.quadraticCurveTo(540 + pan, sy + 40, W + 20, sy - 30); ctx.stroke();
    row.forEach((k, ci) => {
      const age = lt - 0.3 - k * 0.32; if (age < 0) return;
      const x = 190 + ci * 350 + pan * 0.5, yHang = sy + 10 - 30 * Math.abs(ci - 1) + 12;
      const fall = 1 - back(age / 0.5, 1.4);
      const y = yHang - fall * 500;
      const rot = (0.07 * (ci - 1) + 0.045 * Math.sin(lt * 1.6 + k)) * (1 + fall * 3);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.shadowColor = 'rgba(80,30,70,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-150, 0, 300, 360); ctx.shadowColor = 'transparent';
      ctx.drawImage(snapCanvas[k], -132, 18, 264, 264);
      txt(SNAPS[k][2], 0, 318, 34, INK);
      ctx.fillStyle = '#e8a46a'; ctx.fillRect(-14, -22, 28, 46);   // 木夹子
      ctx.fillStyle = '#c98048'; ctx.fillRect(-14, 0, 28, 5);
      ctx.restore();
    });
  });
  // 每张照片上画个小爱心: 都有它
  if (lt > 2.6) for (let k = 0; k < 6; k++) {
    const ri = k / 3 | 0, ci = k % 3, a = lt - 2.6 - k * 0.12; if (a < 0) continue;
    heart2d(190 + ci * 350 + pan * 0.5 + 105, 300 + ri * 520 + 22 - 30 * Math.abs(ci - 1) + 40, 46 * back(a / 0.3), '#ff5d8f');
  }
}

window.renderAt = (gt, plain = false) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], dur = sc[0], name = sc[1], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, letter } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 缓慢推近 + 手持式轻晃
  const calm = name === 'aug' || name === 'twist';
  const push = 1 - 0.06 * (lt / dur) - (calm ? 0.05 : 0.13) * (1 - back(lt / 0.45));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = calm ? 0.06 : 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2);
  if (name === 'oct' && lt > 1.5 && lt < 1.9) { const s = 0.05 * (1 - (lt - 1.5) / 0.4); pos.x += s * Math.sin(gt * 53); pos.y += s * Math.cos(gt * 47); }
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  for (const p of [sparkles, petals, snow]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (plain) return;
  labels.forEach(f => f());
  letterbox(letter);
  if (name === 'title') {
    const a = back((lt - 0.1) / 0.55);
    if (a > 0) {
      ctx.save(); ctx.translate(540, 560 + 6 * Math.sin(lt * 2.5)); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-400, -200, 800, 400, 40); ctx.fill();
      const gr = ctx.createLinearGradient(-260, 0, 260, 0); gr.addColorStop(0, '#ff7aa8'); gr.addColorStop(1, '#a884f0');
      txt('2026', 0, -60, 190, gr);
      txt('它陪我走过', 0, 110, 92, INK);
      ctx.restore();
    }
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('一只猫 · 一个我 · 一整年', 540, 860, 54, '#ffffff', INK, 10);
    ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 520 + 6 * Math.sin(lt * 2.2)); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-400, -180, 800, 360, 40); ctx.fill();
    txt('谢谢你，陪我走过2026', 0, -70, 62, INK);
    txt('2027，也请多多指教', 0, 40, 66, '#e8588a');
    heart2d(0, 130, 70 * (1 + 0.08 * Math.sin(lt * 6)));
    ctx.restore();
    ctx.globalAlpha = clamp((lt - 1.0) / 0.4);
    txt('你家猫陪你走过几年了？', 540, 820, 54, '#ffffff', '#a2285e', 10);
    ctx.globalAlpha = 1;
  }
  dateStamp(sc[2], lt);
  drawCaption(sc[3], lt);
  // 转场: 进入低谷段用暗场, 其余白闪
  if (lt < 0.15 && i > 0) { ctx.fillStyle = name === 'aug' ? `rgba(28,16,32,${0.85 * (1 - lt / 0.15)})` : `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};

// 预先渲染相册里的 6 张照片 (取画面中间的正方形)
for (const [nm, t] of SNAPS) {
  window.renderAt(STARTS[IDX[nm]] + t, true);
  const c = document.createElement('canvas'); c.width = c.height = 400;
  c.getContext('2d').drawImage(out, 0, 420, 1080, 1080, 0, 0, 400, 400);
  snapCanvas.push(c);
}
window.READY = true;
