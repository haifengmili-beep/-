// 《假如全世界的猫咪都在唱圣诞歌》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 场景时间和每个音符都来自 timeline.json (make_audio.py 生成), 猫跟着音符张嘴、跟着拍子点头.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeSharedFaces, COATS, starTex } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫喵');
const TL = await (await fetch('/timeline.json')).json();
const SCN = TL.scenes, NOTES = TL.notes;
const IDX = Object.fromEntries(SCN.map((s, i) => [s.name, i]));
const SONG = new Set(['one', 'trio', 'street', 'city', 'world', 'sky', 'finale', 'back']);
const CAP = {
  one: ['家里的猫突然开嗓\n喵喵喵～喵喵喵～', 'Your cat suddenly starts singing: meow meow meow~'],
  trio: ['隔壁两只猫闻声赶来\n三只猫，三个声部', 'Two neighbor cats rush over. Three cats, three-part harmony.'],
  street: ['整条街的猫都爬上屋顶\n跟着铃铛一起打拍子', 'Every cat on the street climbs a roof and keeps the beat.'],
  city: ['全城的猫围着大圣诞树\n彩灯跟着节拍一闪一闪', 'Cats across town circle the giant tree. The lights blink to the beat.'],
  world: ['全世界的猫同时开唱\n地球都在跟着点头', 'Every cat on Earth sings at once. Even the planet nods along.'],
  sky: ['猫咪们拉着雪橇飞上天\n整个夜空都是“喵”', 'Cats pull the sleigh into the sky. The whole night goes "meow".'],
  finale: ['最后一个音：喵～～～\n全世界一起拖长音', 'The final note: meowww~ The whole world holds it together.'],
  why: ['其实成年猫之间很少喵喵叫\n“喵”多半是说给人听的', 'Adult cats rarely meow at each other. Meows are mostly meant for people.'],
  back: ['全世界那么多声“喵”\n最用心的一声，是唱给你的', 'Of all the meows in the world, the sweetest one is sung for you.'],
};
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8404f';

// ------------------------------------------------------------------ 节奏工具
function singAt(t) {   // 当前音符的张嘴程度 0..1
  for (let i = 0; i < NOTES.length; i++) {
    const n = NOTES[i];
    if (t >= n.t && t < n.t + n.d) {
      const a = t - n.t, rel = Math.max(0.05, Math.min(0.12, n.d * 0.2));
      const v = smooth(a / 0.05) * (0.78 + 0.22 * Math.exp(-a * 4)) * clamp((n.d - a) / rel);
      return { v, n, i, a };
    }
  }
  return { v: 0, n: null, i: -1, a: 0 };
}
const sceneSing = (name, t) => { const r = singAt(t); return r.n && r.n.s === name ? r : { v: 0, n: null, i: -1, a: 0 }; };
function beatOf(sc, gt) { return sc.bpm ? (gt - sc.start) * sc.bpm / 60 : 0; }
const bobOf = b => b > 0 ? 0.09 * Math.pow(1 - (b % 1), 3) : 0;

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
const setShadowBox = (s) => { const c = sun.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = 60; c.updateProjectionMatrix(); };
setShadowBox(7);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 圣诞树 (卧室小树 / 广场大树共用)
const BULB_COLS = ['#ff5a6e', '#ffd34d', '#6fd0ff', '#9cff8a', '#ff9de0'];
const bulbMats = BULB_COLS.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 1 }));
function makeTree() {
  const g = new THREE.Group();
  const trunk = box(0.4, 0.6, 0.4, '#a06a45', 0.05); trunk.position.y = 0.3; g.add(trunk);
  const leaf = std('#3fae6a'), leaf2 = std('#4cc27a');
  [[1.35, 1.3, 0.95], [1.05, 1.15, 1.75], [0.72, 1.0, 2.45]].forEach(([r, h, y], i) => {
    const c = mesh(new THREE.ConeGeometry(r, h, 8, 1), i % 2 ? leaf2 : leaf); c.position.y = y; c.rotation.y = i * 0.4; g.add(c);
  });
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: new THREE.Color('#ffc21a'), emissiveIntensity: 1.4 });
  const star = new THREE.Group(); star.position.y = 3.1; g.add(star);
  for (let i = 0; i < 5; i++) { const p = mesh(new THREE.ConeGeometry(0.12, 0.34, 4), starMat); p.position.set(Math.sin(i * 1.2566) * 0.16, Math.cos(i * 1.2566) * 0.16, 0); p.rotation.z = -i * 1.2566; star.add(p); }
  const core = mesh(new THREE.SphereGeometry(0.13, 12, 8), starMat); star.add(core);
  const r = rng(4), bulbs = [], balls = [];
  for (let i = 0; i < 34; i++) {   // 彩灯: 螺旋绕树
    const u = i / 34, y = 0.55 + u * 2.3, rad = lerp(1.25, 0.32, u) + 0.04, a = u * Math.PI * 7;
    const b = mesh(new THREE.SphereGeometry(0.065, 8, 6), bulbMats[i % 5], false, false); b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b); bulbs.push(b);
  }
  for (let i = 0; i < 12; i++) {   // 彩球
    const u = r(), y = 0.6 + u * 2.0, rad = lerp(1.2, 0.4, u) - 0.05, a = r() * 7;
    const b = mesh(new THREE.SphereGeometry(0.13, 14, 10), std(['#e8404f', '#f6c445', '#7fb6ec', '#f48fb8'][i % 4], { roughness: 0.3, metalness: 0.2 }));
    b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); g.add(b); balls.push(b);
  }
  return { g, star, bulbs };
}
// 彩灯跟着拍子轮流亮
function blinkBulbs(bulbs, beat) {
  const k = Math.floor(beat * 2);
  bulbs.forEach((b, i) => { b.scale.setScalar((i + k) % 3 === 0 ? 1.35 : 0.9); });
  bulbMats.forEach((m, i) => { m.emissiveIntensity = 0.5 + 1.3 * Math.pow(1 - (beat % 1), 2) * ((i + Math.floor(beat)) % 2 ? 1 : 0.4); });
}
function makeGift(w, h, d, col, rib) {
  const g = new THREE.Group();
  const b = box(w, h, d, col, 0.04); b.position.y = h / 2; g.add(b);
  const r1 = box(w + 0.02, h + 0.02, 0.1, rib, 0.02); r1.position.y = h / 2; g.add(r1);
  const r2 = box(0.1, h + 0.02, d + 0.02, rib, 0.02); r2.position.y = h / 2; g.add(r2);
  for (const sx of [-1, 1]) { const bw = mesh(new THREE.ConeGeometry(0.1, 0.2, 4), std(rib)); bw.rotation.z = sx * Math.PI / 2; bw.position.set(sx * 0.1, h + 0.06, 0); g.add(bw); }
  return g;
}

// ------------------------------------------------------------------ 卧室
const room = new THREE.Group(); scene.add(room);
const roomTree = makeTree();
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
  const snowCity = canvasTex(512, 384, (g, w, h) => {   // 窗外: 下雪的马卡龙小城
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fb6f5'); gr.addColorStop(1, '#f6d3ea'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = '#ffffff'; g.fillRect(x - 2, h - bh - 8, 46, 12);
      g.fillStyle = 'rgba(255,236,160,0.95)'; for (let wy = h - bh + 18; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: snowCity })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 花环
  const wreath = mesh(new THREE.TorusGeometry(0.42, 0.13, 10, 24), std('#3fae6a')); wreath.position.set(-1.0, 3.3, -3.3); room.add(wreath);
  const wb = makeGift(0.01, 0.01, 0.01, '#e8404f', '#e8404f'); wb.position.set(-1.0, 2.85, -3.2); room.add(wb);
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.SphereGeometry(0.06, 8, 6), bulbMats[i % 5], false, false); const a = i * 1.047; b.position.set(-1.0 + Math.cos(a) * 0.42, 3.3 + Math.sin(a) * 0.42, -3.15); room.add(b); roomTree.bulbs.push(b); }
  // 墙上一串彩灯
  for (let i = 0; i < 22; i++) { const x = -3.4 + i * 0.32, y = 4.6 - 0.25 * Math.sin((i / 21) * Math.PI); const b = mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMats[i % 5], false, false); b.position.set(x, y, -3.3); room.add(b); roomTree.bulbs.push(b); }
  roomTree.g.position.set(-2.3, 0, -2.2); room.add(roomTree.g);
  [[0.7, 0.5, 0.6, '#7fb6ec', '#ffffff', -1.3, -1.6], [0.5, 0.4, 0.5, '#f6c445', '#e8404f', -1.1, -0.9], [0.6, 0.6, 0.6, '#e8404f', '#ffd34d', -2.9, -0.9], [0.45, 0.35, 0.45, '#bba3ea', '#ffffff', 2.6, -1.8]]
    .forEach(([w, h, d, c, rb, x, z]) => { const gg = makeGift(w, h, d, c, rb); gg.position.set(x, 0, z); gg.rotation.y = x * 0.4; room.add(gg); });
  // 沙发 + 地毯
  const sofaM = std('#e8676f');
  const sb = box(2.6, 0.7, 1.2, sofaM, 0.12); sb.position.set(1.7, 0.45, -2.5); room.add(sb);
  const sr = box(2.6, 1.0, 0.4, sofaM, 0.12); sr.position.set(1.7, 1.2, -3.0); room.add(sr);
  for (const x of [0.4, 3.0]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}

// ------------------------------------------------------------------ 雪地街道 / 广场 (共用雪地)
const town = new THREE.Group(); scene.add(town);
const street = new THREE.Group(); town.add(street);
const plaza = new THREE.Group(); town.add(plaza);
const roofTops = [];
const lampMats = [];
const winTex = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let y = 24; y < h - 50; y += 56) for (const x of [18, 74]) { g.fillStyle = '#ffe9a0'; g.fillRect(x, y, 36, 40); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x + 16, y, 4, 40); g.fillRect(x, y + 18, 36, 4); }
  g.fillStyle = '#a0603f'; g.fillRect(46, h - 56, 36, 56);
});
{
  const snow = mesh(new THREE.PlaneGeometry(80, 80), std('#f3f6ff', { roughness: 0.95 }), false, true); snow.rotation.x = -Math.PI / 2; town.add(snow);
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#f5a582'];
  const r = rng(12);
  for (let i = 0; i < 7; i++) {   // 一排房子 (屋顶上坐猫)
    const x = -6.6 + i * 2.2, hgt = 2.6 + r() * 1.6;
    const hs = mesh(rbox(2.0, hgt, 2.0, 0.08), std(cols[i % 6], { map: winTex })); hs.position.set(x, hgt / 2, -3.5); street.add(hs);
    const cap = box(2.2, 0.28, 2.2, '#ffffff', 0.12); cap.position.set(x, hgt + 0.1, -3.5); street.add(cap);
    for (let k = 0; k < 3; k++) { const ic = mesh(new THREE.ConeGeometry(0.06, 0.25, 4), std('#dff4ff')); ic.rotation.x = Math.PI; ic.position.set(x - 0.7 + k * 0.6, hgt - 0.1, -2.45); street.add(ic); }
    roofTops.push([x, hgt + 0.24, -3.5]);
  }
  for (const x of [-5.5, -1.1, 3.3]) {   // 路灯 + 小花环
    const p = box(0.14, 3.0, 0.14, '#5b4a7a', 0.04); p.position.set(x, 1.5, -1.6); street.add(p);
    const lm = new THREE.MeshStandardMaterial({ color: '#fff2b0', emissive: new THREE.Color('#ffd96b'), emissiveIntensity: 1.2 }); lampMats.push(lm);
    const l = mesh(rbox(0.4, 0.4, 0.4, 0.08), lm); l.position.set(x, 3.1, -1.6); street.add(l);
    const wr = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 18), std('#3fae6a')); wr.position.set(x, 2.4, -1.5); street.add(wr);
  }
  for (const [x, z, s] of [[-4.2, 0.2, 1], [4.6, 0.0, 1.2], [-2.6, -1.8, 0.8]]) {   // 雪人
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s * 0.6); street.add(g);
    const b1 = mesh(new THREE.SphereGeometry(0.7, 20, 14), std('#ffffff')); b1.position.y = 0.6; g.add(b1);
    const b2 = mesh(new THREE.SphereGeometry(0.48, 20, 14), std('#ffffff')); b2.position.y = 1.55; g.add(b2);
    const n = mesh(new THREE.ConeGeometry(0.08, 0.4, 8), std('#f39a5d')); n.rotation.x = Math.PI / 2; n.position.set(0, 1.55, 0.6); g.add(n);
    const sc = mesh(new THREE.TorusGeometry(0.42, 0.1, 8, 18), std('#e8404f')); sc.rotation.x = Math.PI / 2; sc.position.y = 1.15; g.add(sc);
    for (const sx of [-1, 1]) { const e = box(0.08, 0.08, 0.04, '#2a1a22', 0.02); e.position.set(sx * 0.16, 1.68, 0.44); g.add(e); }
  }
}
const bigTree = makeTree(); bigTree.g.scale.setScalar(2.4); bigTree.g.position.set(0, 0, -4); plaza.add(bigTree.g);
{
  const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#f5a582'];
  for (let i = 0; i < 12; i++) {   // 远处一圈楼
    const a = -1.35 + i * 0.245, hgt = 5 + r() * 5;
    const b = mesh(rbox(2.6, hgt, 2.6, 0.1), std(cols[i % 6], { map: winTex })); b.position.set(Math.sin(a) * 14, hgt / 2, -Math.cos(a) * 14 - 2); b.rotation.y = -a; plaza.add(b);
    const cap = box(2.8, 0.3, 2.8, '#ffffff', 0.12); cap.position.set(b.position.x, hgt + 0.1, b.position.z); cap.rotation.y = -a; plaza.add(cap);
  }
  [[-3.2, -2.6, '#e8404f', '#ffd34d'], [3.0, -2.8, '#7fb6ec', '#ffffff'], [-2.2, -1.4, '#f6c445', '#e8404f'], [2.4, -1.2, '#bba3ea', '#ffffff']]
    .forEach(([x, z, c, rb]) => { const g = makeGift(1.0, 0.8, 1.0, c, rb); g.position.set(x, 0, z); g.rotation.y = x * 0.3; plaza.add(g); });
}
const podium = makeGift(1.6, 0.7, 1.4, '#e8404f', '#ffd34d'); podium.position.set(0, 0, 1.6); plaza.add(podium);

// ------------------------------------------------------------------ 地球 + 雪橇 + 月亮 + 烟花
const globe = new THREE.Group(); scene.add(globe);
const earthTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#5fb2f0'; g.fillRect(0, 0, w, h);
  const r = rng(33);
  for (let i = 0; i < 9; i++) {   // 马卡龙大陆
    const cx = r() * w, cy = h * (0.25 + r() * 0.5), col = ['#8fd48a', '#b5e08a', '#f6d88a', '#9fd9a8'][i % 4];
    g.fillStyle = col;
    for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 160, cy + (r() - 0.5) * 90, 30 + r() * 50, 20 + r() * 34, r() * 3, 0, 7); g.fill(); }
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 46); g.fillRect(0, h - 40, w, 40);
});
const earth = mesh(new THREE.SphereGeometry(3.2, 48, 32), std('#ffffff', { map: earthTex, roughness: 0.7 })); globe.add(earth);
const globeSpin = new THREE.Group(); globe.add(globeSpin);
const moon = mesh(new THREE.SphereGeometry(2.2, 32, 20), new THREE.MeshStandardMaterial({ color: '#fff6c8', emissive: new THREE.Color('#ffeaa0'), emissiveIntensity: 1.1 }), false, false); scene.add(moon);
const sleigh = new THREE.Group(); scene.add(sleigh);
{
  const red = std('#e8404f'), gold = std('#f2c14e', { metalness: 0.4, roughness: 0.4 });
  const b = box(1.8, 0.7, 1.2, red, 0.14); b.position.set(0, 0.65, 0); sleigh.add(b);
  const bk = box(0.4, 1.3, 1.2, red, 0.14); bk.position.set(-0.75, 1.0, 0); sleigh.add(bk);
  const fr = box(0.3, 0.5, 1.2, red, 0.12); fr.position.set(0.95, 0.85, 0); sleigh.add(fr);
  for (const sz of [-0.5, 0.5]) {
    const run = box(2.4, 0.08, 0.1, gold, 0.03); run.position.set(0.1, 0.04, sz); sleigh.add(run);
    const curl = mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16, Math.PI * 1.3), gold); curl.position.set(1.3, 0.26, sz); curl.rotation.z = -1.2; sleigh.add(curl);
    for (const x of [-0.6, 0.6]) { const st = box(0.06, 0.32, 0.06, gold, 0.02); st.position.set(x, 0.2, sz); sleigh.add(st); }
  }
  const trim = box(1.84, 0.1, 1.24, gold, 0.04); trim.position.set(0, 1.0, 0); sleigh.add(trim);
  const sack = mesh(new THREE.SphereGeometry(0.5, 16, 12), std('#a07a55')); sack.scale.set(1, 1.2, 1); sack.position.set(-0.55, 1.5, 0); sleigh.add(sack);
  const g1 = makeGift(0.4, 0.35, 0.4, '#7fb6ec', '#ffffff'); g1.position.set(-0.3, 1.0, 0.35); sleigh.add(g1);
}
const reinGeo = new THREE.BufferGeometry(); reinGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
const reins = new THREE.LineSegments(reinGeo, new THREE.LineBasicMaterial({ color: '#f2c14e' })); reins.frustumCulled = false; scene.add(reins);
// 烟花
const FW_N = 8, FW_P = 70;
const fwGeo = new THREE.BufferGeometry();
fwGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3));
fwGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3));
const fireworks = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 0.55, map: starTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
fireworks.frustumCulled = false; scene.add(fireworks);
function updateFireworks(lt, t0, center, spread) {
  const P = fwGeo.attributes.position.array, Cc = fwGeo.attributes.color.array, cc = new THREE.Color();
  const r = rng(77);
  for (let b = 0; b < FW_N; b++) {
    const start = t0 + b * 0.32 + r() * 0.1, cx = center[0] + (r() - 0.5) * spread, cy = center[1] + r() * spread * 0.4, cz = center[2] - r() * 3;
    cc.set(['#ff6f9e', '#ffd84a', '#7fd0ff', '#b28cff', '#9cff8a', '#ff9a5d'][b % 6]);
    const age = lt - start;
    for (let p = 0; p < FW_P; p++) {
      const k = (b * FW_P + p) * 3, th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1), sp = 2.4 + r() * 0.6;
      if (age < 0 || age > 1.8) { P[k] = 0; P[k + 1] = -100; P[k + 2] = 0; continue; }
      const d = sp * (1 - Math.exp(-age * 3)) / 1.0;
      P[k] = cx + Math.sin(ph) * Math.cos(th) * d; P[k + 1] = cy + Math.cos(ph) * d - 0.6 * age * age; P[k + 2] = cz + Math.sin(ph) * Math.sin(th) * d;
      const f = clamp(1 - age / 1.8) * (0.7 + 0.3 * Math.sin(age * 30 + p));
      Cc[k] = cc.r * f; Cc[k + 1] = cc.g * f; Cc[k + 2] = cc.b * f;
    }
  }
  fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true;
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色: 主角猫 + 两只邻居猫 + 合唱团
const cat = makeCat({ maxTails: 1 }); scene.add(cat.root);
const cat2 = makeCat({ maxTails: 1, coat: COATS[1] }); scene.add(cat2.root);
const cat3 = makeCat({ maxTails: 1, coat: COATS[2] }); scene.add(cat3.root);
const FACES = makeSharedFaces();
const crowd = [];
for (let i = 0; i < 30; i++) {
  const c = makeCat({ maxTails: 1, coat: COATS[(i + 1) % COATS.length], faces: FACES });
  c.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  scene.add(c.root); crowd.push(c);
}
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
// 音符精灵
const noteTexs = ['#ff6f9e', '#ffd84a', '#6fc3ff', '#b28cff', '#5fd08a'].map(c => canvasTex(128, 128, (g) => {
  g.fillStyle = c; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
  g.beginPath(); g.ellipse(48, 94, 22, 16, -0.4, 0, 7); g.stroke(); g.fill();
  g.fillRect(64, 22, 10, 74); g.strokeRect(64, 22, 10, 74); g.fillRect(64, 22, 10, 74);
  g.beginPath(); g.moveTo(70, 22); g.quadraticCurveTo(110, 34, 100, 66); g.quadraticCurveTo(98, 46, 72, 44); g.closePath(); g.stroke(); g.fill();
}));
const noteSprites = []; for (let i = 0; i < 60; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTexs[i % 5], transparent: true, depthWrite: false })); scene.add(s); noteSprites.push(s); }
const sparkle = makeSparkles(90, [16, 9, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const snowfall = makeSparkles(260, [22, 12, 16], '#ffffff', 0.7, 11, -0.6); scene.add(snowfall);
const petals = makeSparkles(40, [16, 9, 12], '#ff9fc2', 1.0, 13, -0.35); scene.add(petals);
const starField = makeSparkles(220, [120, 70, 30], '#fff6d0', 2.6, 19, 0.0); starField.position.set(0, -10, -40); scene.add(starField);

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
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; }
// 猫头上弹出“喵”: 每个音符一个, 放大回弹 + 往上飘 + 淡出
function meowPop(c, gt, size = 64, col = '#ffffff', sceneName = null, delay = 0) {
  const r = singAt(gt - delay); if (!r.n || (sceneName && r.n.s !== sceneName)) return;
  const age = r.a; if (age > r.n.d + 0.15) return;
  const [x, y, z] = proj(c.headPivot, [0, 2.0, 0]); if (z > 1) return;
  const s = r.n.d > 0.6 ? '喵～' : '喵';
  const sway = (r.i % 2 ? 1 : -1) * 24;
  ctx.globalAlpha = clamp(1 - (age - r.n.d * 0.7) / 0.3);
  txt(s, x + sway, y - 40 * age, Math.max(4, size * back(age / 0.22)), col, PINK, Math.max(2, size * 0.16));
  ctx.globalAlpha = 1;
}
// 顶部歌词条: 当前小节的“喵”, 正在唱的那个放大变色
function karaoke(sc, gt) {
  if (!sc.bpm) return;
  const spb = 60 / sc.bpm, barLen = 4 * spb;
  const bar = Math.max(0, Math.floor((gt - sc.start) / barLen - 1e-6));
  const b0 = sc.start + bar * barLen, b1 = b0 + barLen + 0.001;
  const toks = NOTES.filter(n => n.s === sc.name && n.t >= b0 - 0.001 && n.t < b1);
  if (!toks.length) return;
  const age = gt - sc.start;
  const a = back(age / 0.4);
  const y = 300, size = 64, gap = 18;
  ctx.font = `${size}px ${FONT}`;
  const words = toks.map(n => n.d > 0.75 * spb * 1.9 ? '喵～' : '喵');
  const widths = words.map(w => ctx.measureText(w).width);
  const total = widths.reduce((p, q) => p + q + gap, -gap);
  ctx.save(); ctx.translate(540, y); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect(-total / 2 - 90, -62, total + 180, 124, 62); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -gt * 40; ctx.stroke(); ctx.setLineDash([]);
  txt('♪', -total / 2 - 50, 0, 50, RED);
  txt('♪', total / 2 + 50, 0, 50, MINT);
  let x = -total / 2;
  toks.forEach((n, i) => {
    const on = gt >= n.t && gt < n.t + n.d, done = gt >= n.t + n.d;
    const k = on ? 1 + 0.35 * (1 - back(clamp((gt - n.t) / 0.18))) + 0.25 : 1;
    const cx = x + widths[i] / 2;
    ctx.save(); ctx.translate(cx, on ? -8 : 0); ctx.scale(k, k);
    txt(words[i], 0, 0, size, on ? PINK : done ? '#c2558a' : '#c9b4c6', on ? '#ffffff' : null, 8);
    ctx.restore();
    x += widths[i] + gap;
  });
  ctx.restore();
}
function drawCaption(name, lt) {
  const c = CAP[name]; if (!c) return;
  const [cap, en] = c, lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 68; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 86, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 86 - 22, ew, '#fff', INK, 6);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = (lt, d = 0.7) => (1 - bounce(lt / d)) * 6;
let singers = [];   // [{c, delay}] 本帧会弹音符的猫
const place = (c, x, y, z, ry = 0, s = 1) => { c.root.position.set(x, y, z); c.root.rotation.set(0, ry, 0); c.root.scale.setScalar(s); };

function singCat(c, gt, sc, extra = {}, delay = 0) {
  const r = sceneSing(sc.name, gt - delay);
  const b = beatOf(sc, gt - delay);
  const pitchUp = r.n ? -(r.n.m - 64) * 0.025 : 0;
  c.update(gt + delay * 7, { sing: r.v, bob: bobOf(b) + pitchUp * r.v, eyes: r.n && r.n.d > 0.8 && r.a > 0.25 ? 'happy' : 'normal', tilt: 0.12 * Math.sin(b * Math.PI / 2), ...extra });
  singers.push({ c, delay, v: r.v });
}

function setup(sc, lt, gt) {
  const name = sc.name, dur = sc.dur, beat = beatOf(sc, gt);
  room.visible = false; town.visible = false; street.visible = false; plaza.visible = false; globe.visible = false; moon.visible = false;
  sleigh.visible = false; reins.visible = false; fireworks.visible = false; stage.visible = false; starField.visible = false;
  cat.root.visible = cat2.root.visible = cat3.root.visible = false; person.root.visible = false;
  crowd.forEach(c => { c.root.visible = false; });
  [cat, cat2, cat3, ...crowd].forEach(c => { if (c.root.parent !== scene) scene.add(c.root); });
  hearts.forEach(h => h.visible = false);
  [cat, cat2, cat3, ...crowd].forEach(c => { c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); c.hat.g.visible = true; });
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); setShadowBox(7);
  setSky('#79b6f0', '#cfe6fb'); bloom.strength = 0.22;
  snowfall.visible = true; petals.visible = true; sparkle.visible = true;
  snowfall.position.set(0, 0, 0); sparkle.position.set(0, 0, 0);
  singers = [];
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0]; camera.fov = 30;
  switch (name) {
    case 'title': {
      room.visible = true; blinkBulbs(roomTree.bulbs, gt * 1.5);
      place(cat, 0.75, 0, 0.6, -0.35);
      cat.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6) });
      person.root.position.set(-0.95, 0, 0.2); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'one': {     // 卧室: 主角猫突然开唱, 主人吓一跳
      room.visible = true; blinkBulbs(roomTree.bulbs, beat);
      place(cat, 0.15, 0, 0.7, 0.1);
      singCat(cat, gt, sc, { dropY: drop(lt, 0.6) });
      person.root.position.set(1.6, 0, -0.9); person.root.rotation.y = -0.5; person.update(lt, { shock: lt > 0.5, headYaw: -0.3 });
      camPos = [0, 2.0, 9.5]; camTgt = [0.3, 1.5, 0];
      L(() => { if (lt > 0.6) { const [x, y] = proj(person.root, [0, 3.6, 0]); pill('？！', x, y, 52, LAV, '#fff', lt - 0.6); } });
      break;
    }
    case 'trio': {    // 两只邻居猫从天而降, 三声部
      room.visible = true; blinkBulbs(roomTree.bulbs, beat);
      place(cat, 0, 0, 0.6, 0); singCat(cat, gt, sc, { dropY: 0 });
      place(cat2, -1.75, 0, 0.1, 0.35); singCat(cat2, gt, sc, { dropY: drop(lt - 0.1) }, 0.02);
      place(cat3, 1.75, 0, 0.1, -0.35); singCat(cat3, gt, sc, { dropY: drop(lt - 0.35) }, 0.015);
      camPos = [0, 2.3, 11]; camTgt = [0, 1.4, 0];
      [[cat2, '低音', SKY, 0.4], [cat, '高音', PINK, 0.2], [cat3, '中音', MINT, 0.6]].forEach(([c, s, col, d]) =>
        L(() => { const [x, y] = proj(c.root, [0, -0.15, 0.6]); pill(s, x, y + 40, 38, col, '#fff', lt - d - 0.4); }));
      break;
    }
    case 'street': {  // 雪地街道: 屋顶上全是猫
      town.visible = true; street.visible = true;
      setSky('#7fb0f2', '#ffd3e6'); hemi.color.set('#f4f0ff');
      lampMats.forEach((m, i) => m.emissiveIntensity = 0.6 + 1.6 * Math.pow(1 - (beat % 1), 2) * ((Math.floor(beat) + i) % 2 ? 1 : 0.3));
      setShadowBox(10);
      place(cat, 0, 0, 1.4, 0); singCat(cat, gt, sc);
      roofTops.forEach(([x, y, z], i) => {
        const c = crowd[i]; c.root.visible = true; place(c, x, y, z + 0.2, (i - 3) * -0.08, 0.8);
        singCat(c, gt, sc, { dropY: drop(lt - 0.1 - i * 0.12) }, (i % 3) * 0.012);
      });
      [[-2.5, 0.4], [2.6, 0.5], [-1.2, -0.6], [1.3, -0.5]].forEach(([x, z], k) => {
        const c = crowd[7 + k]; c.root.visible = true; place(c, x, 0, z, -x * 0.1, 0.85);
        singCat(c, gt, sc, { dropY: drop(lt - 0.2 - k * 0.15) }, 0.01 * k);
      });
      camPos = [0, 3.0, 15]; camTgt = [0, 2.6, -1];
      break;
    }
    case 'city': {    // 广场大树 + 一圈猫
      town.visible = true; plaza.visible = true;
      setSky('#8a78e0', '#ffc2d6'); hemi.color.set('#fff0f6'); sun.intensity = 2.0; setShadowBox(12);
      blinkBulbs(bigTree.bulbs, beat);
      bigTree.star.rotation.y = gt * 2; bigTree.star.scale.setScalar(1 + 0.25 * Math.pow(1 - (beat % 1), 3));
      place(cat, 0, 0.7, 1.6, 0); singCat(cat, gt, sc);
      for (let i = 0; i < 22; i++) {
        const row = i < 12 ? 0 : 1, k = row ? i - 12 : i, nk = row ? 10 : 12;
        const a = lerp(-1.25, 1.25, k / (nk - 1)), rad = row ? 4.8 : 3.6;
        const c = crowd[i]; c.root.visible = true;
        place(c, Math.sin(a) * rad * 1.3, 0, -4 + Math.cos(a) * rad + (row ? 0 : 0.4), a * 0.9, row ? 0.75 : 0.85);
        singCat(c, gt, sc, { dropY: drop(lt - 0.05 * i) }, (i % 4) * 0.01);
      }
      camPos = [0, 4.2, 17]; camTgt = [0, 3.4, -1.5];
      break;
    }
    case 'world': {   // 地球上站满了猫 (猫站着不动, 地球在脚下转), 地球跟着拍子点头
      globe.visible = true; starField.visible = true; snowfall.visible = false; petals.visible = false;
      setSky('#4c3fa6', '#f0a0c8'); hemi.intensity = 1.7; hemi.color.set('#f6eeff'); hemi.groundColor.set('#8a6fd0'); bloom.strength = 0.3;
      sun.position.set(6, 8, 10); setShadowBox(8);
      globe.position.set(0, -2.4, 0); globe.scale.setScalar(1); globe.rotation.set(0, 0, 0);
      const nod = 0.05 * Math.pow(1 - (beat % 1), 3);
      earth.rotation.set(0.3, lt * 0.5, 0);
      const pulse = 1 + 0.025 * Math.pow(1 - (beat % 1), 3); earth.scale.setScalar(pulse);
      globeSpin.rotation.set(nod, 0, 0);
      const toCam = new THREE.Vector3(0, 0.35, 1).normalize();
      const seat = (c, n, s) => {   // 脚踩球面, 脸朝镜头
        n.normalize(); globeSpin.add(c.root);
        c.root.position.copy(n).multiplyScalar(3.2 * pulse - 0.02);
        const fwd = toCam.clone().sub(n.clone().multiplyScalar(toCam.dot(n))).normalize();
        const xx = new THREE.Vector3().crossVectors(n, fwd);
        c.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, n, fwd));
        c.root.scale.setScalar(s);
      };
      let k = 0;   // 沿着地球轮廓站一圈 + 前面一排 (都在镜头看得到的一侧)
      const rows = [[13, 0.12, 1.7, 0.44], [8, 0.6, 1.0, 0.4]];
      for (const [cnt, d, span, sz] of rows) {
        for (let j = 0; j < cnt; j++) {
          const th = lerp(-span, span, cnt > 1 ? j / (cnt - 1) : 0.5);
          if (Math.abs(th) < 0.2 && d < 0.3) continue;
          const n = new THREE.Vector3(Math.sin(th), Math.cos(th) - d * 0.35, d);
          const c = crowd[k]; c.root.visible = true; seat(c, n, sz);
          singCat(c, gt, sc, { dropY: drop(lt - 0.04 * k) }, (k % 4) * 0.01); k++;
        }
      }
      seat(cat, new THREE.Vector3(0, 1, 0.3), 0.7); singCat(cat, gt, sc);
      camPos = [0, 2.2, 16]; camTgt = [0, 1.2, 0];
      break;
    }
    case 'sky': {     // 高潮: 猫拉雪橇飞过地球 (前 3/4 视角, 雪橇在后, 拉车的猫在前)
      globe.visible = true; starField.visible = true; moon.visible = true; sleigh.visible = true; reins.visible = true; petals.visible = false;
      setSky('#3e3596', '#d98ac0'); hemi.intensity = 1.6; hemi.color.set('#f2ecff'); hemi.groundColor.set('#7a5fc8'); bloom.strength = 0.4;
      sun.position.set(8, 9, 6); setShadowBox(6);
      globe.position.set(0, -14, -2); globe.scale.setScalar(3.4); globe.rotation.set(0, 0, 0); earth.scale.setScalar(1);
      earth.rotation.set(0.2, lt * 0.12, 0); globeSpin.rotation.set(0, 0, 0);
      const r = rng(9);
      for (let i = 0; i < 18; i++) {   // 地球上的猫, 抬头唱
        const lon = 0.2 + (i % 9) * 0.16 + r() * 0.05, lat = 0.62 + Math.floor(i / 9) * 0.14 + r() * 0.04;
        const c = crowd[8 + i]; c.root.visible = true; globeSpin.add(c.root);
        const nrm = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
        c.root.position.copy(nrm).multiplyScalar(3.2); c.root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
        c.root.rotateY(1.0); c.root.scale.setScalar(0.12);
        singCat(c, gt, sc, { pitch: -0.4 }, (i % 4) * 0.01);
      }
      moon.position.set(-6, 7, -14);
      const bob = 0.25 * Math.sin(lt * 2.2), bank = 0.08 * Math.sin(lt * 1.3);
      sleigh.position.set(-1.0, 1.0 + bob, 0); sleigh.rotation.set(bank, 0, 0.06 * Math.sin(lt * 2.2 + 1));
      place(cat, 0, 0, 0, 0, 0.62); sleigh.add(cat.root); cat.root.position.set(0.15, 0.95, 0); cat.root.scale.setScalar(0.78); cat.root.rotation.y = 1.0;
      singCat(cat, gt, sc, { yaw: 0.2 });
      const rp = reinGeo.attributes.position.array; let rk = 0;
      for (let i = 0; i < 4; i++) {   // 四只猫拉雪橇 (两两一排), 在空中跑
        const c = crowd[i]; c.root.visible = true;
        const row = Math.floor(i / 2), side = i % 2 ? 0.8 : -0.8;
        const x = 2.6 + row * 1.5, y = 1.0 + bob - 0.1 + 0.15 * Math.sin(lt * 9 + i * 1.3) + 0.15 * Math.sin(lt * 2.2 - row * 0.6);
        place(c, x, y, side, Math.PI / 2 + 0.25, 0.42);
        singCat(c, gt, sc, { walk: 1.6, yaw: 0.25, pitch: -0.05 }, i * 0.01);
        if (rk < 24) { rp.set([0.25, 1.0 + bob + 0.95, side * 0.5, x - 0.15, y + 0.35, side], rk); rk += 6; }
      }
      reinGeo.attributes.position.needsUpdate = true;
      snowfall.position.set(-((lt * 3) % 22), 0, 0);
      const a = lerp(1.05, 1.4, smooth(lt / dur));
      camPos = [1.2 + Math.sin(a) * 12, 4.0 + 0.4 * Math.sin(lt * 0.8), Math.cos(a) * 12]; camTgt = [1.2, 2.1, 0];
      break;
    }
    case 'finale': {  // 广场全员 + 烟花, 拖最后的长音
      town.visible = true; plaza.visible = true; fireworks.visible = true;
      setSky('#5a48b8', '#ff9fc6'); hemi.intensity = 1.6; hemi.color.set('#fff0fa'); sun.intensity = 1.8; setShadowBox(12); bloom.strength = 0.45;
      blinkBulbs(bigTree.bulbs, beat * 2);
      bigTree.star.rotation.y = gt * 3; bigTree.star.scale.setScalar(1.2 + 0.4 * Math.pow(1 - ((beat * 2) % 1), 3));
      place(cat, 0, 0.7, 1.6, 0); singCat(cat, gt, sc, { hop: lt > dur - 1.2 ? 0.7 : 0 });
      for (let i = 0; i < 28; i++) {
        const row = i < 12 ? 0 : i < 22 ? 1 : 2, k = row === 0 ? i : row === 1 ? i - 12 : i - 22, nk = [12, 10, 6][row];
        const a = lerp(-1.3, 1.3, (k + 0.5) / nk), rad = [3.4, 4.8, 2.4][row];
        const c = crowd[i]; c.root.visible = true;
        if (row === 2) place(c, (k - 2.5) * 1.05, 0, 3.2 + (k % 2) * 0.3, -(k - 2.5) * 0.1, 0.8);
        else place(c, Math.sin(a) * rad * 1.3, 0, -4 + Math.cos(a) * rad + 0.4, a * 0.9, row ? 0.75 : 0.85);
        singCat(c, gt, sc, {}, (i % 4) * 0.01);
      }
      updateFireworks(lt, 1.3, [0, 10, -8], 14);
      const k = smooth((lt - 1.4) / 2.0);
      camPos = [0, lerp(4.0, 5.5, k), lerp(14, 19, k)]; camTgt = [0, lerp(2.6, 4.5, k), -1.5];
      break;
    }
    case 'why': {
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6'); snowfall.visible = false;
      place(cat, 0, 0, 0, 0.5 * Math.sin(lt * 0.7));
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), mouth: lt > 1.2 && lt < 1.6 ? 'o' : 'w' });
      [['小猫找妈妈：喵', '#ffffff', INK], ['长大后，猫对猫：很少喵', '#ffffff', INK], ['猫对人：喵个不停', PINK, '#fff'], ['每只猫的喵声都不一样', '#ffffff', INK]]
        .forEach(([s, bg, fg], i) => L(() => pill(s, 540, 290 + i * 116, 42, bg, fg, lt - 0.3 - i * 0.7)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {    // 卧室: 猫走到主人面前, 轻轻唱给她听
      room.visible = true; blinkBulbs(roomTree.bulbs, gt * 0.8); hemi.color.set('#ffe6d6');
      const w = smooth(clamp(lt / 1.2));
      place(cat, lerp(-1.4, -0.35, w), 0, lerp(1.2, 0.6, w), 0.9 - 0.3 * w);
      if (lt < 1.2) cat.update(gt, { walk: 1, yaw: -0.2 });
      else singCat(cat, gt, sc, { yaw: -0.25, pitch: -0.15, walk: 0 });
      person.root.position.set(1.15, 0, -0.1); person.root.rotation.y = -0.75;
      const r = sceneSing('back', gt);
      person.update(lt, { headYaw: 0.25, reach: lt > dur - 1.3 });
      hearts.forEach((h, i) => { if (lt < 1.3) return; h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(0.3 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.5 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [-0.4, 2.2, 8.5]; camTgt = [0.3, 1.5, 0];
      L(() => { if (r.v > 0) { const [x, y] = proj(person.root, [0, 3.5, 0]); pill('只唱给你听', x, y, 40, PINK, '#fff', lt - 1.6); } });
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      place(cat, 0, 0, 0, 0.3 * Math.sin(lt * 1.2), 0.75);
      const r = sceneSing('end', gt);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5), sing: r.v });
      singers.push({ c: cat, delay: 0, v: r.v });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, -0.5 + Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

// 音符精灵: 每个音符从几只正在唱的猫头上飘出来
function updateNotes(gt, sceneName) {
  let k = 0;
  noteSprites.forEach(s => s.visible = false);
  if (!singers.length) return;
  const wp = new THREE.Vector3();
  for (let ni = 0; ni < NOTES.length && k < noteSprites.length; ni++) {
    const n = NOTES[ni]; if (n.s !== sceneName) continue;
    const age = gt - n.t; if (age < 0 || age > 1.6) continue;
    const r = rng(ni * 13 + 1), cnt = Math.min(singers.length, singers.length > 6 ? 4 : 2);
    for (let j = 0; j < cnt && k < noteSprites.length; j++) {
      const src = singers[Math.floor(r() * singers.length)].c;
      src.headPivot.localToWorld(wp.set(0, 1.4, 0.3));
      const sc = src.root.getWorldScale(new THREE.Vector3()).x;
      const s = noteSprites[k++]; s.visible = true;
      const dx = (r() - 0.5) * 2, u = age / 1.6;
      s.position.set(wp.x + dx * sc + 0.5 * Math.sin(age * 5 + j) * sc, wp.y + age * 1.4 * Math.max(0.5, sc), wp.z + 0.2);
      s.scale.setScalar(Math.max(0.01, 0.55 * Math.max(0.45, sc) * back(age / 0.25) * (1 - u * u)));
      s.material.rotation = 0.3 * Math.sin(age * 6 + j);
    }
  }
}

const SHAKE = { sky: 0.015, finale: 0.02 };
window.renderAt = (gt) => {
  let i = SCN.length - 1; while (i > 0 && gt < SCN[i].start) i--;
  const sc = SCN[i], name = sc.name, dur = sc.dur, lt = gt - sc.start;
  labels = [];
  const { camPos, camTgt } = setup(sc, lt, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动 + 每拍轻轻一顶
  const beat = beatOf(sc, gt);
  const kick = sc.bpm && name !== 'back' ? 0.012 * Math.pow(1 - (beat % 1), 4) : 0;
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45)) - kick;
  const lastNote = name === 'finale' && lt > dur - 1.3 - 1.5;
  const sh = (SHAKE[name] || 0) + (lastNote ? 0.04 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
  updateNotes(gt, name);
  for (const p of [sparkle, snowfall, petals, starField]) p.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  // 猫头上的“喵”: 主角每个音符都弹, 合唱团挑几只
  if (SONG.has(name) || name === 'end') {
    const lead = singers.filter(s => s.c === cat || s.c === cat2 || s.c === cat3);
    lead.forEach((s, j) => meowPop(s.c, gt, s.c === cat ? 72 : 56, ['#ffffff', '#fff3b0', '#d8f0ff'][j % 3], null, s.delay));
    const rest = singers.filter(s => !lead.includes(s));
    const cur = singAt(gt);
    if (cur.n && rest.length) { const r = rng(cur.i * 7 + 3); for (let j = 0; j < Math.min(3, rest.length); j++) { const s = rest[Math.floor(r() * rest.length)]; meowPop(s.c, gt, 44, '#ffffff', null, s.delay); } }
  }
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.setLineDash([30, 18]); ctx.lineDashOffset = -lt * 60; ctx.stroke(); ctx.setLineDash([]);
    txt('假如全世界的猫咪', 0, -58, 72, INK); txt('都在唱圣诞歌', 0, 52, 88, RED); ctx.restore();
    txt('会发生什么？', 540, 800, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = back(clamp(lt / 0.6));
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    txt('圣诞快乐，喵～', 0, 0, 96, '#ffffff', '#c23f74', 14); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.4) / 0.4);
    txt('Merry Christmas, meow~', 540, 670, 40, INK, '#ffffff', 8);
    ctx.globalAlpha = clamp((lt - 0.9) / 0.4);
    txt('今晚听听你家猫唱的歌', 540, 770, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  karaoke(sc, gt);
  drawCaption(name, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCN.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
