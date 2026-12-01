// 《妈妈藏起的眼泪》 3D 剧情短片 — 猫的第一人称独白. window.renderAt(t) 决定性渲染一帧.
// 母题: 电话两头都说“我挺好的” (三个星期天, 一次比一次难) → 除夕外婆按错成视频, 两张哭脸都来不及藏 → 说真话, 团圆.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeDog, POSE, mixPose } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 剧本 / 时间线
// 字幕: [起, 止, 中文行[], 英文, 行间隔]
const SCENES = [
  { n: 'open', d: 5.5, night: true, caps: [[0.5, 5.3, ['妈妈每个星期天，都给外婆打电话。', '她从来不开视频。'], 'Every Sunday, Mom calls Grandma. She never turns on the video.', 1.8]] },
  { n: 'title', d: 4.0, night: true, caps: [] },
  { n: 'week1', d: 13.0, night: true, split: true, capY: 930, chapter: '第一个星期天', tl: ['她那边 · 国外 深夜 11:40', '外婆那边 · 老家 清晨 6:40'], caps: [
    [0.3, 4.5, ['妈妈每个星期天，都给外婆打电话。', '她从来不开视频。'], 'Every Sunday, Mom calls Grandma. She never turns on the video.', 1.2],
    [4.8, 7.6, ['她：“妈，我挺好的。”'], 'Her: “Mom, I\'m fine.”'],
    [7.7, 10.2, ['外婆：“妈也挺好的。”'], 'Grandma: “I\'m fine too.”'],
    [10.5, 13.0, ['挂了电话，', '两个人的笑，同时没了。'], 'The moment they hung up, both smiles were gone.', 0.7]] },
  { n: 'week2', d: 12.0, night: true, split: true, capY: 930, chapter: '第二个星期天', tl: ['她那边 · 国外 深夜 11:40', '外婆那边 · 老家 清晨 6:40'], caps: [
    [4.3, 6.6, ['她（嗓子哑着）：', '“妈，我挺好的，就是有点忙。”'], 'Her (hoarse): “Mom, I\'m fine. Just a bit busy.”', 0.4],
    [6.7, 9.0, ['外婆：“妈也挺好的，', '刚去公园转了一圈。”'], 'Grandma: “I\'m fine too. Just took a walk in the park.”', 0.4],
    [9.2, 12.0, ['我趴在她身边，', '她烫得像个小暖炉。'], 'I lay next to her. She was burning up like a little heater.', 0.7]] },
  { n: 'eve', d: 15.0, night: true, split: true, capY: 930, chapter: '除夕', tl: ['她那边 · 国外 清晨 5:00 · 普通的周日', '外婆那边 · 老家 除夕夜 12:00'], caps: [
    [0.6, 3.9, ['外婆那边是除夕，', '她这边，只是一个普通的星期天。'], 'For Grandma it was New Year\'s Eve. For her, just another Sunday.', 0.7],
    [4.2, 7.4, ['她：“妈，今年太忙了，', '回不去了。”'], 'Her: “Mom, I\'m too busy this year. I can\'t come home.”', 0.5],
    [7.6, 10.8, ['外婆（笑）：“没事，', '妈一个人过，热闹着呢。”'], 'Grandma (smiling): “It\'s fine. I\'m having a lively time on my own.”', 0.5],
    [11.0, 15.0, ['两个人都在笑，', '两个人都在哭。'], 'Both of them smiling. Both of them crying.', 1.0]] },
  { n: 'video', d: 16.0, night: true, split: true, capY: 930, tl: ['她那边 · 国外 清晨 5:00', '外婆那边 · 老家 除夕夜 12:00'], caps: [
    [0.2, 1.9, ['外婆：“那……妈挂了啊。”'], 'Grandma: “Well... I\'ll hang up now.”'],
    [5.2, 8.2, ['外婆：“妞妞……你瘦了。”'], 'Grandma: “Sweetie... you\'ve gotten so thin.”'],
    [8.4, 11.6, ['她终于哭出了声：', '“妈，我不好。”'], 'She finally broke down: “Mom, I\'m not fine.”', 0.8],
    [11.8, 16.0, ['“妈也不好……', '妈想你。”'], '“I\'m not fine either... I miss you.”', 1.0]] },
  { n: 'home', d: 12.0, night: true, caps: [[0.4, 3.6, ['那年春节，', '她回家了。'], 'That Spring Festival, she went home.', 0.8],
    [7.3, 12.0, ['外婆家的第二副碗筷，', '终于不是空的了。'], 'Grandma\'s second bowl was finally not empty.', 0.8]] },
  { n: 'epi', d: 9.0, night: true, split: true, capY: 930, tl: ['她那边 · 国外 深夜', '外婆那边 · 老家 清晨'], caps: [
    [0.4, 2.9, ['她：“妈，我今天不太好。”'], 'Her: “Mom, today wasn\'t great.”'],
    [3.0, 5.4, ['外婆：“妈也是。说给妈听听。”'], 'Grandma: “Me neither. Tell me about it.”'],
    [5.6, 9.0, ['后来，她们还是每个星期天打电话，', '只是再也不说“我挺好的”了。'], 'They still call every Sunday. They just never say “I\'m fine” anymore.', 0.8]] },
  { n: 'end', d: 7.0, caps: [] },
];
// 剪辑节奏在 timeline.json: 用哪些场、每场多长, warp = [[新时间, 原时间], ...] 分段线性压缩 (动作/字幕/音效一起缩)
const TL = await (await fetch('/timeline.json')).json();
{ const ALL = Object.fromEntries(SCENES.map(s => [s.n, s])); SCENES.length = 0;
  for (const t of TL.scenes) SCENES.push({ ...ALL[t.n], d0: ALL[t.n].d, d: t.d, warp: t.warp }); }
const warpT = (sc, t) => { const w = sc.warp; let k = 1; while (k < w.length - 1 && t > w[k][0]) k++;
  const [a0, b0] = w[k - 1], [a1, b1] = w[k]; return b0 + (b1 - b0) * (t - a0) / (a1 - a0); };
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.d; } }
const INK = '#42263f';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.004, maxblur: 0.012 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.6, 0.85); composer.addPass(bloom);
composer.addPass(new OutputPass());
// 调色: 冷暖 + 暗角 + 胶片颗粒 (剧情片质感)
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWarm: { value: 0 }, uVig: { value: 0.35 }, uLift: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uWarm, uVig, uLift; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c *= mix(vec3(1.0), uWarm > 0.0 ? vec3(1.08,1.0,0.88) : vec3(0.9,0.96,1.1), abs(uWarm));
      c = c + uLift*(1.0-c);
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*0.035;
      c *= mix(1.0, smoothstep(1.0,0.28,length((vUv-0.5)*vec2(1.0,1.25))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
// 分屏专用: 半高 (1080x960) 的第二条渲染管线, 分屏时每半边只渲染需要的那一半, 省一半时间
const HH = 960;
const renderer2 = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer2.setPixelRatio(1); renderer2.setSize(W, HH, false);
renderer2.shadowMap.enabled = true; renderer2.shadowMap.type = THREE.PCFSoftShadowMap; renderer2.toneMapping = THREE.NeutralToneMapping;
const composer2 = new EffectComposer(renderer2, new THREE.WebGLRenderTarget(W, HH, { type: THREE.HalfFloatType, samples: 4 }));
composer2.addPass(new RenderPass(scene, camera));
camera.aspect = W / HH; const bokeh2 = new BokehPass(scene, camera, { focus: 3, aperture: 0.004, maxblur: 0.012 }); composer2.addPass(bokeh2); camera.aspect = W / H;
const bloom2 = new UnrealBloomPass(new THREE.Vector2(W / 2, HH / 2), 0.25, 0.6, 0.85); composer2.addPass(bloom2);
composer2.addPass(new OutputPass());
const grade2 = new ShaderPass(grade.material.clone()); composer2.addPass(grade2);
let RH = H;   // 当前渲染画面的高度 (2D 标签投影用)
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
// 实用光源 (数量固定, 不用时强度为 0, 避免重新编译着色器)
const P = n => { const l = new THREE.PointLight('#ffffff', 0, 6, 2); scene.add(l); return l; };
const lamp = P(), bathL = P(), coldL = P(), warmL = P(), lanternL = P(), pendL = P(), phoneL = P();
const lights = [lamp, bathL, coldL, warmL, lanternL, pendL, phoneL];
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const glow = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });
const gradTex = (stops, w = 64, h = 256) => canvasTex(w, h, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// ------------------------------------------------------------------ 道具
function makeFishToy() {   // 猫最喜欢的小鱼玩具 (和猫身上的小鱼花纹呼应)
  const g = new THREE.Group();
  const b = box(0.42, 0.22, 0.14, '#ff8f7a', 0.07); g.add(b);
  const t = mesh(new THREE.ConeGeometry(0.13, 0.18, 4), std('#ff8f7a')); t.rotation.z = -Math.PI / 2; t.position.x = -0.28; g.add(t);
  for (const sz of [-1, 1]) { const e = box(0.05, 0.05, 0.02, '#3a2230', 0.01); e.position.set(0.12, 0.03, sz * 0.075); g.add(e); }
  const stripe = box(0.05, 0.23, 0.15, '#ffffff', 0.02); stripe.position.x = -0.02; g.add(stripe);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ------------------------------------------------------------------ 场景 1: 出租屋 (卧室 + 浴室门 + 床 + 窗)
const apt = new THREE.Group(); scene.add(apt);
const nightSky = canvasTex(512, 384, () => {}), daySky = canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
});
function drawNightCity(g, t, rain = 0) {   // 夜晚城市: 深蓝天 + 月亮 + 星星一闪一闪 + 亮灯的窗户 (+ 雨)
  const w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2458'); gr.addColorStop(1, '#5b4f9a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(4);
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * 160, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); g.fillStyle = `rgba(255,255,240,${a * (1 - rain)})`; g.fillRect(x, y, 3, 3); }
  if (!rain) { g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(400, 80, 34, 0, 7); g.fill(); g.fillStyle = '#1d2458'; g.beginPath(); g.arc(386, 70, 30, 0, 7); g.fill(); }
  const cols = ['#3c3a78', '#4a3f86', '#35467e', '#503c7a'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 4 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      const on = r() < 0.45; g.fillStyle = on ? (r() < 0.5 ? '#ffd98a' : '#ffb7c9') : 'rgba(20,20,50,0.6)'; g.fillRect(wx, wy, 7, 12); } }
  if (rain) {
    g.strokeStyle = 'rgba(200,215,255,0.55)'; g.lineWidth = 2;
    const rr = rng(77);
    for (let i = 0; i < 120; i++) { const x = rr() * w, sp = 500 + rr() * 300, y = ((rr() * h + t * sp) % (h + 40)) - 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 22); g.stroke(); }
    const rd = rng(78); g.fillStyle = 'rgba(220,230,255,0.5)';   // 玻璃上的水珠往下滑
    for (let i = 0; i < 26; i++) { const x = rd() * w, y = (rd() * h + t * (10 + rd() * 30)) % h, s = 3 + rd() * 5; g.beginPath(); g.ellipse(x, y, s * 0.7, s, 0, 0, 7); g.fill(); }
  }
}
let aptGlass, curtains = [], bathDoor, bathRoom, gapGlow, spill, frosted, bed, fishToy;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; apt.add(floor);
  const wallM = std('#f2a7c3');
  // 后墙 (中间留出浴室门洞)
  for (const [w, h, x, y] of [[5.55, 9, -5.225, 4.5], [9.35, 9, 3.325, 4.5], [1.1, 5.45, -1.9, 6.275]]) {
    const p = mesh(new THREE.PlaneGeometry(w, h), wallM, false, true); p.position.set(x, y, -3.4); apt.add(p);
  }
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); apt.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); apt.add(rightW);
  // 窗 + 窗帘
  aptGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: daySky }));
  aptGlass.position.set(1.4, 3.2, -3.38); apt.add(aptGlass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); apt.add(f);
  }
  for (const sx of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(1.4 + sx * 1.55, 4.45, -3.22); apt.add(c);
    for (let i = 0; i < 3; i++) { const p = box(0.22, 2.6, 0.08, i % 2 ? '#fbe3ee' : '#f7cfe0', 0.04); p.position.set(sx * (i * 0.16 - 0.16), -1.3, i * 0.02); c.add(p); }
    curtains.push(c);
  }
  // 浴室: 门 + 门后亮着的小房间 + 门缝的光
  bathRoom = new THREE.Mesh(new THREE.BoxGeometry(2.4, 4.0, 2.2), new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffe2b0', emissiveIntensity: 0.9, side: THREE.BackSide }));
  bathRoom.position.set(-1.9, 2.0, -4.52); apt.add(bathRoom);
  for (const [w, h, x, y] of [[0.14, 3.6, -2.52, 1.8], [0.14, 3.6, -1.28, 1.8], [1.38, 0.14, -1.9, 3.57]]) { const f = box(w, h, 0.18, '#ffffff', 0.03); f.position.set(x, y, -3.35); apt.add(f); }
  bathDoor = new THREE.Group(); bathDoor.position.set(-2.45, 0, -3.38); apt.add(bathDoor);
  const panel = box(1.1, 3.45, 0.08, '#fff6ee', 0.03); panel.position.set(0.55, 1.765, 0); bathDoor.add(panel);
  frosted = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshBasicMaterial({ color: '#ffe8bf' }));
  frosted.position.set(0.55, 2.5, 0.045); bathDoor.add(frosted);
  const knob = box(0.08, 0.08, 0.1, '#e8b860', 0.03); knob.position.set(0.95, 1.5, 0.07); bathDoor.add(knob);
  gapGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.05), new THREE.MeshBasicMaterial({ color: '#ffe6b5' }));
  gapGlow.position.set(-1.9, 0.025, -3.33); apt.add(gapGlow);
  const spillTex = canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,225,170,0.9)'); gr.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.2, 0); g.lineTo(w * 0.8, 0); g.lineTo(w, h); g.lineTo(0, h); g.fill(); });
  spill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), new THREE.MeshBasicMaterial({ map: spillTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  spill.rotation.x = -Math.PI / 2; spill.position.set(-1.9, 0.012, -2.48); apt.add(spill);
  // 床 (靠后墙, 窗下) + 床头柜台灯
  bed = new THREE.Group(); apt.add(bed);
  const frame = box(1.8, 0.45, 3.6, '#c98e6a', 0.06); frame.position.set(1.9, 0.23, -1.5); bed.add(frame);
  const mat_ = box(1.7, 0.3, 3.5, '#fff7fb', 0.1); mat_.position.set(1.9, 0.6, -1.5); bed.add(mat_);
  const head = box(1.9, 1.5, 0.16, '#c98e6a', 0.06); head.position.set(1.9, 0.75, -3.3); bed.add(head);
  const pil = box(1.1, 0.24, 0.6, '#ffffff', 0.12); pil.position.set(1.9, 0.86, -2.85); bed.add(pil);
  const blanket = box(1.78, 0.5, 2.3, '#f6a6c1', 0.12); blanket.position.set(1.9, 1.05, -0.7); bed.add(blanket); bed.userData.blanket = blanket;
  const ns = box(0.7, 0.75, 0.6, '#b98ae0', 0.06); ns.position.set(3.25, 0.38, -2.95); apt.add(ns);
  const shade = mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 16), new THREE.MeshStandardMaterial({ color: '#ffe8c8', emissive: '#ffcf8a', emissiveIntensity: 0.6 })); shade.position.set(3.25, 1.2, -2.95); apt.add(shade);
  const pole = box(0.05, 0.3, 0.05, '#ffffff', 0.02); pole.position.set(3.25, 0.9, -2.95); apt.add(pole);
  apt.userData.shade = shade;
  // 地毯 + 绿植 + 相框
  const rug = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(-0.6, 0.015, 0.4); apt.add(rug);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.0, 0.25, -2.7); apt.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.12 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; apt.add(l); }
  const photo = canvasTex(160, 128, (g) => {   // 墙上的合照: 妈妈 + 外婆
    g.fillStyle = '#fff4d6'; g.fillRect(0, 0, 160, 128);
    g.fillStyle = '#6b4134'; g.fillRect(28, 30, 40, 40); g.fillStyle = '#f7d3bd'; g.fillRect(34, 40, 28, 26);
    g.fillStyle = '#b7b0b6'; g.fillRect(90, 26, 42, 22); g.fillStyle = '#f3cdb4'; g.fillRect(94, 40, 32, 28);
    g.fillStyle = '#3fb0a0'; g.fillRect(24, 74, 48, 40); g.fillStyle = '#b65a78'; g.fillRect(86, 74, 50, 40);
    g.fillStyle = '#ff6f9e'; g.font = '22px sans-serif'; g.fillText('♥', 70, 26);
  });
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.56), new THREE.MeshStandardMaterial({ map: photo })); ph.position.set(-0.5, 2.9, -3.37); apt.add(ph);
  const pf = box(0.8, 0.66, 0.04, '#ffffff', 0.02); pf.position.set(-0.5, 2.9, -3.39); apt.add(pf);
}

// ------------------------------------------------------------------ 场景 2: 门口 (剖面: 左边冷冷的楼道, 右边暖暖的家)
const entry = new THREE.Group(); scene.add(entry);
const rainTex = canvasTex(512, 384, () => {});
let entryDoor;
{
  const fl = mesh(new THREE.PlaneGeometry(5, 14), std('#8f99bd'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(-2.5, 0, 4); entry.add(fl);
  const plank = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 48) { g.fillStyle = 'rgba(150,90,60,0.25)'; g.fillRect(0, y, w, 4); } });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 3);
  const fr = mesh(new THREE.PlaneGeometry(5, 14), std('#ffffff', { map: plank }), false, true); fr.rotation.x = -Math.PI / 2; fr.position.set(2.5, 0, 4); entry.add(fr);
  const bl = mesh(new THREE.PlaneGeometry(5, 6), std('#7f8fc0'), false, true); bl.position.set(-2.5, 3, -2.6); entry.add(bl);
  const br = mesh(new THREE.PlaneGeometry(5, 6), std('#f4a9c4'), false, true); br.position.set(2.5, 3, -2.6); entry.add(br);
  // 隔墙 (门洞 z ∈ [-0.55, 0.55])
  const wm = std('#e9dff0');
  for (const [d, z, h, y] of [[2.05, -1.575, 6, 3], [1.6, 1.35, 6, 3], [1.1, 0, 2.5, 4.75]]) { const p = box(0.24, h, d, wm, 0.02); p.position.set(0, y, z); entry.add(p); }
  entryDoor = new THREE.Group(); entryDoor.position.set(0.0, 0, -0.55); entry.add(entryDoor);
  const dp = box(0.1, 3.45, 1.1, '#c98e6a', 0.03); dp.position.set(0, 1.73, 0.55); entryDoor.add(dp);
  for (const sx of [-1, 1]) { const k = box(0.1, 0.08, 0.08, '#e8b860', 0.03); k.position.set(sx * 0.08, 1.5, 0.95); entryDoor.add(k); }
  const num = canvasTex(64, 32, (g) => { g.fillStyle = '#f6e7c8'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#5a3e52'; g.font = 'bold 22px sans-serif'; g.fillText('1203', 6, 24); });
  const np = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: num })); np.rotation.y = -Math.PI / 2; np.position.set(-0.06, 2.9, 0.55); entryDoor.add(np);
  // 楼道: 下雨的窗 + 冷色顶灯; 家里: 鞋柜 + 挂钩 + 暖灯 + 猫碗
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.5), new THREE.MeshBasicMaterial({ map: rainTex })); win.position.set(-2.6, 2.8, -2.58); entry.add(win);
  for (const [w, h, x, y] of [[2.2, 0.12, -2.6, 3.58], [2.2, 0.12, -2.6, 2.02], [0.12, 1.6, -3.66, 2.8], [0.12, 1.6, -1.54, 2.8]]) { const f = box(w, h, 0.1, '#d6dcf0', 0.03); f.position.set(x, y, -2.55); entry.add(f); }
  const fix = box(0.7, 0.08, 0.3, '#eef2ff', 0.03); fix.position.set(-1.6, 4.4, -0.2); entry.add(fix);
  const fixGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.22), new THREE.MeshBasicMaterial({ color: '#dfe8ff' })); fixGlow.rotation.x = Math.PI / 2; fixGlow.position.set(-1.6, 4.35, -0.2); entry.add(fixGlow);
  entry.userData.fixGlow = fixGlow;
  const cab = box(1.4, 0.9, 0.6, '#fff1f6', 0.05); cab.position.set(2.4, 0.45, -2.2); entry.add(cab);
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.14, 0.4, ['#f27aa0', '#7fb6ec', '#f6cf78'][i], 0.04); s.position.set(1.95 + i * 0.45, 0.97, -2.2); entry.add(s); }
  for (let i = 0; i < 3; i++) { const h = box(0.06, 0.2, 0.1, '#c98e6a', 0.02); h.position.set(1.6 + i * 0.6, 2.6, -2.55); entry.add(h); }
  const scarf = box(0.25, 0.9, 0.06, '#ffb3cf', 0.04); scarf.position.set(1.6, 2.1, -2.5); entry.add(scarf);
  const mat_ = box(1.0, 0.03, 0.8, '#ff9fc2', 0.02); mat_.position.set(0.8, 0.015, 0); entry.add(mat_);
  const bowl = mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.14, 24), std('#7fb6ec')); bowl.position.set(2.9, 0.07, 0.8); entry.add(bowl);
}

// ------------------------------------------------------------------ 场景 3: 外婆家门口 (雪夜, 红灯笼, 春联)
const home = new THREE.Group(); scene.add(home);
let homeLanterns = [];
{
  const snowG = mesh(new THREE.PlaneGeometry(30, 20), std('#f4f6ff'), false, true); snowG.rotation.x = -Math.PI / 2; home.add(snowG);
  const path = mesh(new THREE.PlaneGeometry(1.4, 6), std('#d9d2e6'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0.9, 0.005, 1.5); home.add(path);
  const wall = box(9, 3.8, 0.4, '#f4dcc0', 0.04); wall.position.set(0, 1.9, -1.6); home.add(wall);
  for (let i = 0; i < 8; i++) { const r = box(1.25, 0.3, 1.0, i % 2 ? '#a33a4a' : '#8f2f40', 0.06); r.position.set(-4.4 + i * 1.25, 3.95, -1.3); r.rotation.x = 0.35; home.add(r); }
  const roofSnow = box(10, 0.14, 0.9, '#ffffff', 0.06); roofSnow.position.set(0, 4.15, -1.4); roofSnow.rotation.x = 0.35; home.add(roofSnow);
  // 门开着, 里面暖光
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.3), new THREE.MeshBasicMaterial({ color: '#ffd59a' })); inside.position.set(0.9, 1.65, -1.39); home.add(inside);
  const door = box(0.1, 3.3, 1.3, '#d8323f', 0.03); door.position.set(1.6, 1.65, -0.9); door.rotation.y = 0.5; home.add(door);
  const fuTex = canvasTex(128, 128, (g) => { g.fillStyle = '#e0303e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffd24a'; g.font = 'bold 84px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 64, 68); });
  const fu = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshStandardMaterial({ map: fuTex })); fu.position.set(0.9, 2.55, -1.38); fu.rotation.z = Math.PI / 4; home.add(fu);
  const couplet = (s) => canvasTex(64, 320, (g) => { g.fillStyle = '#e0303e'; g.fillRect(0, 0, 64, 320); g.fillStyle = '#ffd24a'; g.font = 'bold 48px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; [...s].forEach((c, i) => g.fillText(c, 32, 50 + i * 62)); });
  for (const [x, s] of [[-0.05, '岁岁平安'], [1.85, '年年团圆']]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.7), new THREE.MeshStandardMaterial({ map: couplet(s), emissive: '#5a0000', emissiveIntensity: 0.3 })); p.position.set(x, 1.6, -1.38); home.add(p); }
  // 窗户暖光 + 窗花
  const hw = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ color: '#ffc983' })); hw.position.set(-2.3, 2.0, -1.38); home.add(hw);
  const flower = mesh(new THREE.CircleGeometry(0.3, 6), glow('#e0303e')); flower.position.set(-2.3, 2.0, -1.37); home.add(flower);
  for (const [w, h, x, y] of [[1.6, 0.1, -2.3, 2.6], [1.6, 0.1, -2.3, 1.4], [0.1, 1.2, -3.05, 2.0], [0.1, 1.2, -1.55, 2.0]]) { const f = box(w, h, 0.08, '#8f2f40', 0.02); f.position.set(x, y, -1.36); home.add(f); }
  // 红灯笼
  for (const x of [-0.65, 2.45]) {
    const g = new THREE.Group(); g.position.set(x, 3.35, -0.95); home.add(g);
    const l = box(0.55, 0.5, 0.55, new THREE.MeshStandardMaterial({ color: '#f23a3a', emissive: '#ff3020', emissiveIntensity: 0.9, roughness: 0.6 }), 0.2); g.add(l);
    for (const y of [0.28, -0.28]) { const c = box(0.36, 0.06, 0.36, '#ffcf4a', 0.02); c.position.y = y; g.add(c); }
    const tas = box(0.05, 0.3, 0.05, '#ffcf4a', 0.02); tas.position.y = -0.45; g.add(tas);
    const str = box(0.02, 0.3, 0.02, '#5a3e52', 0.01); str.position.y = 0.45; g.add(str);
    homeLanterns.push(g);
  }
  // 雪人 + 松树
  const sm1 = mesh(new THREE.SphereGeometry(0.45, 20, 14), std('#ffffff')); sm1.position.set(-3.4, 0.42, 0.3); home.add(sm1);
  const sm2 = mesh(new THREE.SphereGeometry(0.3, 20, 14), std('#ffffff')); sm2.position.set(-3.4, 1.05, 0.3); home.add(sm2);
  const scarf = box(0.5, 0.1, 0.5, '#e0303e', 0.04); scarf.position.set(-3.4, 0.82, 0.3); home.add(scarf);
  const nose = mesh(new THREE.ConeGeometry(0.05, 0.22, 8), std('#f39a5d')); nose.rotation.x = Math.PI / 2; nose.position.set(-3.4, 1.05, 0.65); home.add(nose);
  for (const sx of [-1, 1]) { const e = box(0.05, 0.05, 0.02, '#2a1a22', 0.01); e.position.set(-3.4 + sx * 0.1, 1.13, 0.58); home.add(e); }
  for (const [x, z, s] of [[3.6, -0.4, 1], [4.4, 0.6, 0.8]]) for (let i = 0; i < 3; i++) {
    const c = mesh(new THREE.ConeGeometry((0.8 - i * 0.2) * s, 0.9 * s, 6), std(i % 2 ? '#4e9c78' : '#5aae86')); c.position.set(x, (0.6 + i * 0.5) * s, z); home.add(c);
    const sn = mesh(new THREE.ConeGeometry((0.45 - i * 0.12) * s, 0.35 * s, 6), std('#ffffff')); sn.position.set(x, (0.95 + i * 0.5) * s, z); home.add(sn);
  }
}
const suitcase = new THREE.Group(); scene.add(suitcase);
{ const b = box(0.55, 0.8, 0.3, '#ffb3cf', 0.06); b.position.y = 0.48; suitcase.add(b); const s = box(0.57, 0.08, 0.32, '#f27aa0', 0.03); s.position.y = 0.55; suitcase.add(s);
  const h = box(0.05, 0.5, 0.05, '#7d6a88', 0.02); h.position.y = 1.12; suitcase.add(h); for (const sx of [-1, 1]) { const w = box(0.08, 0.08, 0.08, '#4a3a52', 0.03); w.position.set(sx * 0.2, 0.05, 0); suitcase.add(w); } }

// ------------------------------------------------------------------ 场景 4: 外婆家厨房 (水槽 + 水龙头 + 吊灯)
const kitchen = new THREE.Group(); scene.add(kitchen);
let water, splash, tapHandle, pendant, kWinTex;
{
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8f3ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4dccb'; g.lineWidth = 4; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(6, 4);
  const bw = mesh(new THREE.PlaneGeometry(12, 7), std('#ffffff', { map: tile }), false, true); bw.position.set(0, 3.5, -2.4); kitchen.add(bw);
  const lw = mesh(new THREE.PlaneGeometry(8, 7), std('#f6d6a8'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.2, 3.5, 1.2); kitchen.add(lw);
  const fl = mesh(new THREE.PlaneGeometry(12, 10), std('#c98e6a'), false, true); fl.rotation.x = -Math.PI / 2; kitchen.add(fl);
  const chk = canvasTex(256, 256, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f4e2c8' : '#e8c9a0'; g.fillRect(x * 64, y * 64, 64, 64); } });
  chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(5, 4); fl.material.map = chk; fl.material.color.set('#ffffff');
  const counter = box(5.4, 1.3, 0.95, '#f6e9cf', 0.04); counter.position.set(-0.2, 0.65, -1.92); kitchen.add(counter);
  const top = box(5.5, 0.08, 1.0, '#9fc3b0', 0.02); top.position.set(-0.2, 1.33, -1.92); kitchen.add(top);
  for (let i = 0; i < 4; i++) { const d = box(1.2, 1.0, 0.04, '#efdcbc', 0.03); d.position.set(-2.1 + i * 1.3, 0.62, -1.43); kitchen.add(d); const k = box(0.2, 0.05, 0.05, '#c98e6a', 0.02); k.position.set(-2.1 + i * 1.3, 1.0, -1.4); kitchen.add(k); }
  const basin = box(1.1, 0.04, 0.6, '#5c6f86', 0.02); basin.position.set(0.2, 1.37, -1.95); kitchen.add(basin);
  for (const [w, d, x, z] of [[1.2, 0.08, 0.2, -1.62], [1.2, 0.08, 0.2, -2.28], [0.08, 0.7, -0.38, -1.95], [0.08, 0.7, 0.78, -1.95]]) { const r = box(w, 0.08, d, '#d7dde6', 0.02); r.position.set(x, 1.4, z); kitchen.add(r); }
  // 水龙头
  const chrome = std('#dfe6ee', { metalness: 0.6, roughness: 0.25 });
  const pipe = mesh(rbox(0.09, 0.55, 0.09, 0.03), chrome); pipe.position.set(0.2, 1.65, -2.25); kitchen.add(pipe);
  const spout = mesh(rbox(0.08, 0.08, 0.34, 0.03), chrome); spout.position.set(0.2, 1.9, -2.1); kitchen.add(spout);
  tapHandle = new THREE.Group(); tapHandle.position.set(0.2, 1.95, -2.25); kitchen.add(tapHandle);
  const th = mesh(rbox(0.06, 0.06, 0.26, 0.02), std('#e0303e')); th.position.z = 0.1; tapHandle.add(th);
  const wTex = canvasTex(32, 128, (g) => { for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(210,235,255,0.95)'; g.fillRect(0, y, 32, 9); g.fillStyle = 'rgba(160,205,245,0.7)'; g.fillRect(0, y + 9, 32, 7); } });
  wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping; wTex.repeat.set(1, 3);
  water = mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.5, 12, 1, true), new THREE.MeshBasicMaterial({ map: wTex, transparent: true, opacity: 0.85 }), false, false);
  water.position.set(0.2, 1.63, -1.95); kitchen.add(water);
  splash = makeSparkles(40, [0.5, 0.25, 0.4], '#cfe8ff', 0.25, 31, 1.4); splash.position.set(0.2, 1.38, -1.95); kitchen.add(splash);
  // 窗 (雪夜) + 吊柜 + 吊灯 + 碗碟 + 冰箱
  kWinTex = canvasTex(256, 192, () => {});
  const kw = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: kWinTex })); kw.position.set(0.2, 2.65, -2.38); kitchen.add(kw);
  for (const [w, h, x, y] of [[1.7, 0.1, 0.2, 3.25], [1.7, 0.1, 0.2, 2.05], [0.1, 1.3, -0.6, 2.65], [0.1, 1.3, 1.0, 2.65], [0.06, 1.1, 0.2, 2.65]]) { const f = box(w, h, 0.08, '#ffffff', 0.02); f.position.set(x, y, -2.34); kitchen.add(f); }
  for (const x of [2.2]) { const c = box(1.6, 1.0, 0.6, '#f6e9cf', 0.04); c.position.set(x, 3.3, -2.1); kitchen.add(c); }
  for (let i = 0; i < 3; i++) { const p = mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 20), std(['#ffffff', '#f7c1d3', '#9fc8f2'][i])); p.position.set(-1.6, 1.42 + i * 0.09, -1.95); kitchen.add(p); }
  const fridge = box(1.0, 2.6, 0.9, '#bfe0f0', 0.08); fridge.position.set(2.9, 1.3, -1.8); kitchen.add(fridge);
  const mag = box(0.2, 0.2, 0.03, '#ff7aa6', 0.02); mag.position.set(2.7, 1.9, -1.34); kitchen.add(mag);
  pendant = new THREE.Group(); pendant.position.set(0.2, 4.6, -1.1); kitchen.add(pendant);
  const cord = box(0.02, 0.9, 0.02, '#5a3e52', 0.01); cord.position.y = -0.45; pendant.add(cord);
  const sh = mesh(new THREE.ConeGeometry(0.4, 0.35, 16, 1, true), std('#ffcf8a', { side: THREE.DoubleSide, emissive: '#ffb060', emissiveIntensity: 0.4 })); sh.position.y = -1.0; pendant.add(sh);
  const bulb = mesh(new THREE.SphereGeometry(0.1, 12, 8), glow('#fff1c8')); bulb.position.y = -1.12; pendant.add(bulb);
}

// ------------------------------------------------------------------ 外婆家餐桌: 两副碗筷 + 药瓶 + 日历 (清晨也用厨房这一套)
let bowl2;
{
  const wood = std('#c98e6a');
  const top = box(1.9, 0.1, 1.1, wood, 0.03); top.position.set(-1.5, 1.35, 0.05); kitchen.add(top);
  const cloth = canvasTex(128, 128, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#f4a0b0'; g.fillRect(x * 16, y * 16, 16, 16); } });
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.9), new THREE.MeshStandardMaterial({ map: cloth })); cl.rotation.x = -Math.PI / 2; cl.position.set(-1.5, 1.41, 0.05); kitchen.add(cl);
  for (const [x, z] of [[-2.35, -0.4], [-0.65, -0.4], [-2.35, 0.5], [-0.65, 0.5]]) { const l = box(0.1, 1.3, 0.1, wood, 0.02); l.position.set(x, 0.65, z); kitchen.add(l); }
  const mkBowl = () => { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.13, 20), std('#ffffff')); g.add(b);
    const rim = mesh(new THREE.TorusGeometry(0.165, 0.015, 6, 20), std('#6a9be0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; g.add(rim);
    const rice = mesh(new THREE.SphereGeometry(0.15, 14, 8), std('#fffaf0')); rice.scale.y = 0.4; rice.position.y = 0.05; g.add(rice);
    for (const dx of [-0.03, 0.03]) { const c = box(0.025, 0.02, 0.45, '#b5714a', 0.01); c.position.set(0.25 + dx, -0.04, 0); g.add(c); } return g; };
  const b1 = mkBowl(); b1.position.set(-1.5, 1.48, -0.25); kitchen.add(b1);
  bowl2 = mkBowl(); bowl2.position.set(-1.5, 1.48, 0.4); kitchen.add(bowl2);
  const dish = mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.05, 20), std('#fff3e0')); dish.position.set(-1.0, 1.43, 0.1); kitchen.add(dish);
  for (let i = 0; i < 3; i++) { const v = box(0.1, 0.08, 0.06, ['#5aae73', '#f39a5d', '#5aae73'][i], 0.02); v.position.set(-1.05 + i * 0.06, 1.48, 0.1); kitchen.add(v); }
  for (let i = 0; i < 3; i++) {   // 药瓶
    const b = box(0.11, 0.2, 0.11, '#ffffff', 0.03); b.position.set(-2.25 + i * 0.14, 1.5, -0.25 + (i % 2) * 0.1); kitchen.add(b);
    const c = box(0.12, 0.06, 0.12, ['#e0303e', '#f2b84b', '#e0303e'][i], 0.02); c.position.set(-2.25 + i * 0.14, 1.63, -0.25 + (i % 2) * 0.1); kitchen.add(c);
  }
  const cal = canvasTex(256, 320, (g) => {   // 日历: 春节那天画了红圈
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#e0303e'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#ffffff'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.fillText('2 月', 128, 46);
    g.fillStyle = '#5a3e52'; g.font = '22px "WenQuanYi Zen Hei"';
    for (let d = 1; d <= 28; d++) { const x = 22 + ((d + 2) % 7) * 35, y = 100 + Math.floor((d + 2) / 7) * 46; g.fillText(String(d), x, y);
      if (d < 16) { g.strokeStyle = 'rgba(120,120,140,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 12, y + 6); g.lineTo(x + 12, y - 16); g.stroke(); } }
    const x = 22 + ((17 + 2) % 7) * 35, y = 100 + Math.floor(19 / 7) * 46;
    g.strokeStyle = '#e0303e'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y - 8, 22, 20, 0, 0, 7); g.stroke();
    g.fillStyle = '#e0303e'; g.font = 'bold 20px "WenQuanYi Zen Hei"'; g.fillText('回家', x, y + 22);
  });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), new THREE.MeshStandardMaterial({ map: cal })); cp.position.set(-1.9, 3.0, -2.37); kitchen.add(cp);
}
let dumplingPlate, bowlDumplings;
{
  const dm = std('#fffaf2');
  dumplingPlate = new THREE.Group(); dumplingPlate.position.set(-1.45, 1.43, 0.08); kitchen.add(dumplingPlate);
  const pl = mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.04, 24), std('#ffffff')); dumplingPlate.add(pl);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = i === 8 ? 0 : 0.2; const d = mesh(rbox(0.13, 0.07, 0.08, 0.03), dm); d.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); d.rotation.y = a; dumplingPlate.add(d); }
  bowlDumplings = new THREE.Group(); bowl2.add(bowlDumplings);
  for (let i = 0; i < 4; i++) { const d = mesh(rbox(0.11, 0.06, 0.07, 0.025), dm); d.position.set((i % 2 - 0.5) * 0.12, 0.1 + (i > 1 ? 0.04 : 0), (i > 1 ? 0 : 0.04)); d.rotation.y = i; bowlDumplings.add(d); }
}
const paperTex = (title, color) => canvasTex(128, 170, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 170); g.fillStyle = color; g.fillRect(10, 12, 108, 20);
  g.fillStyle = '#9aa0b8'; for (let y = 46; y < 160; y += 14) g.fillRect(12, y, 70 + (y * 7) % 34, 5); g.fillStyle = color; g.font = 'bold 15px sans-serif'; g.fillText(title, 14, 28); });
const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshStandardMaterial({ map: paperTex('NOTICE', '#d0283e'), side: THREE.DoubleSide }));
letter.position.set(0, -0.12, 0.12); letter.rotation.x = -0.3;
const report = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshStandardMaterial({ map: paperTex('检查报告', '#3a7fd0'), side: THREE.DoubleSide }));
report.position.set(0, -0.12, 0.12); report.rotation.x = -0.3;
function drawKWin(gt, mode) {   // mode: true = 清晨, false = 雪夜, 'fire' = 除夕烟花
  const morning = mode === true, g = kWinTex.userData.g, gr = g.createLinearGradient(0, 0, 0, 192);
  if (morning) { gr.addColorStop(0, '#ffb59a'); gr.addColorStop(1, '#ffe7c4'); } else { gr.addColorStop(0, '#1d2458'); gr.addColorStop(1, '#3a3f86'); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  if (morning) { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(180, 150, 26, 0, 7); g.fill(); }
  if (mode === 'fire') {
    for (let k = 0; k < 4; k++) {
      const per = 1.7 + k * 0.37, u = ((gt + k * 0.6) % per) / per, r = rng(100 + Math.floor((gt + k * 0.6) / per) * 7 + k);
      const cx = 30 + r() * 196, cy = 30 + r() * 80, col = ['#ff6f9e', '#ffd24a', '#7fd0ff', '#ff8f5a', '#b28cff'][Math.floor(r() * 5)];
      if (u < 0.2) { g.fillStyle = col; g.fillRect(cx - 1, cy + (1 - u / 0.2) * 90, 3, 10); continue; }
      const e = (u - 0.2) / 0.8; g.globalAlpha = 1 - e; g.strokeStyle = col; g.lineWidth = 3;
      for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2, rr = 10 + e * 46; g.beginPath(); g.moveTo(cx + Math.cos(a) * rr * 0.6, cy + Math.sin(a) * rr * 0.6 + e * 10); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr + e * 14); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
  const r = rng(5); g.fillStyle = '#ffffff';
  for (let i = 0; i < 50; i++) { const x = r() * 256, y = (r() * 192 + gt * (20 + r() * 20)) % 192; g.beginPath(); g.arc(x + 6 * Math.sin(gt + i), y, 2 + r() * 2, 0, 7); g.fill(); }
  g.fillStyle = morning ? '#e9e2f2' : '#4a4a8a'; g.fillRect(0, 150, 256, 42); kWinTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 场景 5: 国外的办公室 (老板骂人)
const office = new THREE.Group(); scene.add(office);
const papers = []; let officeWinTex, clockTex;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 14), std('#aeb4cc'), false, true); fl.rotation.x = -Math.PI / 2; office.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(14, 8), std('#c3cbe4'), false, true); bw.position.set(0, 4, -3.0); office.add(bw);
  officeWinTex = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f6aa8'); gr.addColorStop(1, '#c7a6c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(21);
    for (let x = 0; x < w; x += 38) { const bh = 70 + r() * 150; g.fillStyle = ['#4a5188', '#5b4f8a', '#434a7a'][(x / 38) % 3 | 0]; g.fillRect(x, h - bh, 34, bh);
      if (r() < 0.3) { g.fillRect(x + 14, h - bh - 30, 6, 30); }
      for (let wy = h - bh + 10; wy < h - 6; wy += 18) for (let wx = x + 5; wx < x + 30; wx += 10) { g.fillStyle = r() < 0.5 ? '#ffd98a' : '#3a3f6e'; g.fillRect(wx, wy, 5, 9); } }
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.0), new THREE.MeshBasicMaterial({ map: officeWinTex })); win.position.set(-0.6, 3.3, -2.98); office.add(win);
  for (const [w, h, x, y] of [[4.4, 0.12, -0.6, 4.33], [4.4, 0.12, -0.6, 2.27], [0.12, 2.1, -2.75, 3.3], [0.12, 2.1, 1.55, 3.3], [0.08, 2.0, -0.6, 3.3]]) { const f = box(w, h, 0.1, '#eef0f8', 0.02); f.position.set(x, y, -2.95); office.add(f); }
  clockTex = canvasTex(128, 128, () => {});
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ map: clockTex })); ck.position.set(2.6, 3.8, -2.97); office.add(ck);
  // 老板的桌子 + 电脑 + 一摞文件; 旁边同事的空桌
  const desk = box(2.0, 0.1, 1.0, '#8a7a9a', 0.03); desk.position.set(1.7, 1.35, -1.9); office.add(desk);
  for (const [x, z] of [[0.8, -2.3], [2.6, -2.3], [0.8, -1.5], [2.6, -1.5]]) { const l = box(0.08, 1.3, 0.08, '#5a5068', 0.02); l.position.set(x, 0.65, z); office.add(l); }
  const mon = box(0.9, 0.6, 0.06, '#2a2232', 0.03); mon.position.set(2.0, 1.85, -2.2); office.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), glow('#9fd0ff')); scr.position.set(2.0, 1.85, -2.165); office.add(scr);
  const stack = box(0.45, 0.2, 0.32, '#ffffff', 0.01); stack.position.set(1.2, 1.5, -1.8); office.add(stack);
  const desk2 = box(1.8, 0.1, 0.9, '#9a8aaa', 0.03); desk2.position.set(-2.6, 1.35, -2.0); office.add(desk2);
  const mon2 = box(0.8, 0.55, 0.06, '#2a2232', 0.03); mon2.position.set(-2.6, 1.8, -2.3); office.add(mon2);
  const cab = box(0.9, 1.8, 0.6, '#d6dcef', 0.04); cab.position.set(3.3, 0.9, -2.5); office.add(cab);
  for (let i = 0; i < 7; i++) { const pp = mesh(rbox(0.42, 0.012, 0.3, 0.004), std('#ffffff'), true, false); scene.add(pp); papers.push(pp); }
}
const boss = makePerson({ male: true }); scene.add(boss.root);

// ------------------------------------------------------------------ 结尾: 粉色小台子
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const cat = makeCat(); scene.add(cat.root);
const mom = makePerson(); scene.add(mom.root);
const gran = makePerson({ elder: true }); scene.add(gran.root);
const dog = makeDog(); scene.add(dog.root);   // 外婆家的小狗: 女儿有猫陪, 外婆有狗陪
const stool = new THREE.Group(); kitchen.add(stool);   // 小狗坐的凳子 (外婆旁边)
{ const seat = box(0.8, 0.1, 0.7, '#e0a878', 0.04); seat.position.set(-0.2, 1.0, -0.45); stool.add(seat);
  for (const [x, z] of [[-0.52, -0.73], [0.12, -0.73], [-0.52, -0.17], [0.12, -0.17]]) { const l = box(0.08, 1.0, 0.08, '#c98e6a', 0.02); l.position.set(x, 0.5, z); stool.add(l); } }
fishToy = makeFishToy(); scene.add(fishToy);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const motes = makeSparkles(70, [12, 6, 10], '#fff1d6', 0.55, 7, 0.08); scene.add(motes);       // 空气里的微尘 (一直在飘)
const snow = makeSparkles(260, [16, 9, 12], '#ffffff', 0.8, 13, -0.55); scene.add(snow);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const tearDrop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#9fd0ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }));
scene.add(tearDrop);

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
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * RH]; }

// 字幕: 黄色大字 + 深紫描边, 逐行轻轻浮现 (剧情片不用弹跳, 用淡入上浮)
function drawCaptions(sc, lt) {
  for (const [t0, t1, lines, en, gap = 0.5] of sc.caps) {
    if (lt < t0 || lt > t1) continue;
    const outA = 1 - smooth((lt - (t1 - 0.35)) / 0.35);
    const y0 = (sc.capY ?? 1520) - (lines.length - 1) * 42;
    let fs = 64; ctx.font = `${fs}px ${FONT}`;
    while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 960) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
    lines.forEach((l, i) => {
      const u = lt - t0 - i * gap; if (u <= 0) return;
      const a = smooth(u / 0.45) * outA; ctx.globalAlpha = a;
      txt(l, 540, y0 + i * 84 + 14 * (1 - smooth(u / 0.45)), fs, '#ffe14a', '#4a2346', 13);
    });
    let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
    ctx.globalAlpha = smooth((lt - t0 - 0.3) / 0.5) * outA;
    txt(en, 540, y0 + lines.length * 84 - 18, ew, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
}

// 冷开场的手机界面: 手指在“视频”上停住, 晃了晃, 最后按了“语音”
function drawPhoneUI(lt) {
  const fade = 1 - smooth((lt - 4.6) / 0.6); if (fade <= 0) return;
  ctx.save(); ctx.globalAlpha = fade; const cx = 540, cy = 760, w = 560, h = 900;
  ctx.fillStyle = 'rgba(15,10,25,0.35)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1420'; ctx.beginPath(); ctx.roundRect(cx - w / 2 - 14, cy - h / 2 - 14, w + 28, h + 28, 60); ctx.fill();
  const gr = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); gr.addColorStop(0, '#3b2f6e'); gr.addColorStop(1, '#8a5a8e');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 48); ctx.fill();
  ctx.fillStyle = '#f3cdb4'; ctx.beginPath(); ctx.roundRect(cx - 80, cy - 300, 160, 160, 40); ctx.fill();   // 外婆头像
  ctx.fillStyle = '#b7b0b6'; ctx.beginPath(); ctx.roundRect(cx - 86, cy - 312, 172, 52, 20); ctx.fill();
  ctx.strokeStyle = '#8a3a4a'; ctx.lineWidth = 4; for (const dx of [-36, 36]) { ctx.beginPath(); ctx.roundRect(cx + dx - 26, cy - 238, 52, 40, 12); ctx.stroke(); }
  ctx.fillStyle = '#2b1820'; for (const dx of [-36, 36]) { ctx.beginPath(); ctx.arc(cx + dx, cy - 218, 8, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#d2556f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy - 190, 18, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  txt('外婆', cx, cy - 90, 64, '#ffffff');
  txt(lt < 3.4 ? '每周日 · 老家清晨 6:40' : '正在呼叫…', cx, cy - 20, 32, 'rgba(255,255,255,0.8)');
  const press = smooth((lt - 3.2) / 0.15) * (1 - smooth((lt - 3.45) / 0.2));
  const btn = (x, label, col, p) => { const r = 78 * (1 - 0.12 * p); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, cy + 250, r, 0, 7); ctx.fill(); txt(label, x, cy + 370, 34, '#ffffff'); };
  btn(cx - 140, '语音', '#2ea47c', press); btn(cx + 140, '视频', '#468cd6', 0);
  if (lt < 3.5) {   // 手指: 先停在“视频”上犹豫 → 移到“语音”
    const mv = smooth((lt - 2.4) / 0.6), hes = lt > 0.8 && lt < 2.4 ? 10 * Math.sin(lt * 9) : 0;
    const fx = lerp(cx + 140, cx - 140, mv) + hes, fy = cy + 260 + 20 * (1 - smooth(lt / 0.6));
    ctx.fillStyle = 'rgba(247,211,189,0.95)'; ctx.beginPath(); ctx.roundRect(fx - 34, fy - 10, 68, 190, 34); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.roundRect(fx - 22, fy, 44, 34, 14); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const FACE = [null, null], FACEXY = [[540, 700], [540, 700]];
const halfCv = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = HH; return c; });
const L = fn => labels.push(fn);
const drop = (lt, t0 = 0) => (1 - bounce((lt - t0) / 0.7)) * 5;
const at = (lt, a, b) => smooth((lt - a) / (b - a));   // a→b 之间 0→1
const wp = new THREE.Vector3();

function nightLook(level = 1) {
  hemi.color.set('#8d8fe0'); hemi.groundColor.set('#5a4a7a'); hemi.intensity = 1.05 * level;
  sun.color.set('#b9c6ff'); sun.intensity = 0.9 * level; sun.position.set(2, 8, -6);
  setSky('#1d2458', '#5b4f9a'); G.uWarm.value = -0.6;
}
function dayLook() {
  hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5;
  sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(4, 9, 6); setSky('#79b6f0', '#cfe6fb'); G.uWarm.value = 0.5;
}

function setup(sc, lt, gt, half = 0) {
  const name = sc.n, dur = sc.d0;
  for (const g of [apt, entry, home, kitchen, office, stage, suitcase, snow, petals, tearDrop, ...papers]) g.visible = false;
  cat.root.visible = mom.root.visible = gran.root.visible = boss.root.visible = dog.root.visible = false;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(0.55);
  bowl2.position.set(-1.5, 1.48, 0.4); water.visible = splash.visible = false; tapHandle.rotation.y = 0;
  dumplingPlate.visible = bowlDumplings.visible = false; letter.visible = report.visible = false; FACE[half] = null; fishToy.visible = false;
  hearts.forEach(h => h.visible = false);
  lights.forEach(l => { l.intensity = 0; l.distance = 6; });
  for (const p of [cat, mom, gran, boss]) { p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); }
  cat.root.scale.setScalar(0.72);
  bokeh.enabled = false; camera.fov = 30; G.uVig.value = 0.4; G.uLift.value = 0; bloom.strength = 0.25;
  sun.target.position.set(0, 0, 0);
  motes.visible = true;
  if (fishToy.parent !== scene) scene.attach(fishToy);
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 0.9 + i * 2); c.rotation.x = 0.03 * Math.sin(gt * 1.3 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const aptNight = () => {
    apt.visible = true; nightLook();
    drawNightCity(nightSky.userData.g, gt); nightSky.needsUpdate = true; aptGlass.material.map = nightSky;
    lamp.color.set('#ffb867'); lamp.position.set(3.25, 1.5, -2.7); lamp.intensity = 5; lamp.distance = 5;
    apt.userData.shade.material.emissiveIntensity = 0.9;
  };
  const bathOn = (k = 1) => {
    bathL.color.set('#ffd9a0'); bathL.position.set(-1.9, 0.5, -3.0); bathL.intensity = 4 * k * (0.92 + 0.08 * Math.sin(gt * 3.1)); bathL.distance = 2.6;
    gapGlow.visible = spill.visible = frosted.visible = true; spill.material.opacity = k;
  };
  const granHome = () => {   // 外婆家的清晨 (时差: 她那边深夜, 这边清晨)
    kitchen.visible = true; hemi.color.set('#fff0e0'); hemi.groundColor.set('#d8b0a0'); hemi.intensity = 1.4;
    sun.color.set('#ffd6a8'); sun.intensity = 2.0; sun.position.set(-3, 7, 6); setSky('#ffb59a', '#ffe3c8'); G.uWarm.value = 0.45;
    drawKWin(gt, true); pendL.color.set('#ffc27a'); pendL.position.set(0.2, 3.4, -1.1); pendL.intensity = 3; pendL.distance = 8;
  };
  const momOffice = () => {   // 国外办公室: 老板吼, 文件甩一地, 她低头说 sorry
      office.visible = true;
    hemi.color.set('#e6ecff'); hemi.groundColor.set('#9a9ab8'); hemi.intensity = 1.35; sun.color.set('#eef2ff'); sun.intensity = 1.6; sun.position.set(3, 8, 5);
    setSky('#8090c0', '#c8cce0'); G.uWarm.value = -0.35;
    coldL.color.set('#e0e8ff'); coldL.position.set(0, 4.2, 0); coldL.intensity = 8; coldL.distance = 8;
    { const g = clockTex.userData.g; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#3a3f6e'; g.lineWidth = 6; g.stroke();
      g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 30 * Math.cos(-Math.PI / 2 + 2 * Math.PI * 9.6 / 12), 64 + 30 * Math.sin(-Math.PI / 2 + 2 * Math.PI * 9.6 / 12)); g.stroke();
      const mA = -Math.PI / 2 + 2 * Math.PI * (36 + lt * 0.3) / 60; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 46 * Math.cos(mA), 64 + 46 * Math.sin(mA)); g.stroke(); clockTex.needsUpdate = true; }
    boss.root.position.set(0.95, 0, -0.85); boss.root.rotation.y = -0.7;
    const fling = at(lt, 1.0, 1.2), shake = 0.5 + 0.5 * Math.sin(lt * 11);
    boss.update(lt, { mood: 'angry', armL: lt < 1.0 ? mixPose(POSE.point, POSE.fist, shake) : mixPose(POSE.fist, POSE.point, fling), armR: lt > 3.2 ? POSE.fist : POSE.idle,
      headYaw: -0.15 + 0.08 * Math.sin(lt * 7), look: -0.8, lean: 0.08 });
    const bow = at(lt, 1.5, 2.1), pick = at(lt, 4.4, 5.4);
    mom.root.position.set(-0.85, 0, 0.05); mom.root.rotation.y = 0.7;
    mom.update(lt, { mood: lt < 1.4 ? 'shock' : 'sad', tears: at(lt, 5.5, 7.5) * 0.6, red: at(lt, 3, 6), lean: 0.4 * bow + 0.5 * pick, headPitch: 0.3 * bow,
      lookY: 0.9 * bow, look: 0, armL: mixPose(POSE.idle, POSE.reach, pick), armR: mixPose(POSE.idle, POSE.reach, pick) });
    papers.forEach((pp, k) => {
      pp.visible = true; const r = rng(40 + k), t0 = 1.1 + k * 0.05, u = clamp((lt - t0) / (0.8 + r() * 0.4));
      const ex = -0.7 + (r() - 0.5) * 1.6, ez = 0.35 + (r() - 0.5) * 1.0;
      if (lt < t0) { pp.position.set(1.2, 1.6 + k * 0.012, -1.8); pp.rotation.set(0, 0, 0); return; }
      pp.position.set(lerp(0.6, ex, u), lerp(2.1, 0.02 + k * 0.003, u) + 0.9 * Math.sin(Math.PI * u), lerp(-0.6, ez, u));
      pp.rotation.set((1 - u) * (3 + r() * 4) * Math.sin(lt * 5 + k), r() * 6, (1 - u) * 2 * Math.sin(lt * 4 + k));
    });
    L(() => { if (lt < 0.2 || lt > 3.6) return; const [x, y] = proj(boss.headG, [0, 1.3, 0]); const j = 6 * Math.sin(gt * 40);
      pill('WRONG!! Do it again!!', clamp(x + j, 360, 720), y - 40, 42, '#ffffff', '#d0283e', lt - 0.2); });
    L(() => { if (lt < 1.9 || lt > 4.4) return; const [x, y] = proj(mom.headG, [0, 1.25, 0]); pill('Sorry… sorry…', clamp(x, 260, 700), y, 32, 'rgba(66,38,63,0.8)', '#fff', lt - 1.9); });
    return { camPos: [0.3, 2.6, 7.6], camTgt: [0.1, 2.15, -0.5] };
  };
  const granNight = (fire) => {
    kitchen.visible = true; nightLook(0.9); drawKWin(gt, fire ? 'fire' : false);
    pendL.color.set('#ffc27a'); pendL.position.set(0.2, 3.4, -1.1); pendL.intensity = 10; pendL.distance = 8;
    warmL.color.set('#ffcf9a'); warmL.position.set(-1.3, 2.8, 1.6); warmL.intensity = 7; warmL.distance = 6;
    if (fire) { const f = Math.max(0, Math.sin(gt * 3.7)) ** 6; lanternL.color.set(['#ff6f9e', '#ffd24a', '#7fd0ff'][Math.floor(gt * 1.3) % 3]); lanternL.position.set(0.2, 2.6, -2.0); lanternL.intensity = 8 * f; lanternL.distance = 5; }
  };
  const handPos = (p, idx) => { p.root.updateMatrixWorld(); if (idx !== 'both') { p.hands[idx].getWorldPosition(wp); return wp.clone(); }
    p.hands[0].getWorldPosition(wp); const a = wp.clone(); p.hands[1].getWorldPosition(wp); return a.add(wp).multiplyScalar(0.5); };
  const tag = (ph, text, on, age) => L(() => { const v = ph.clone().project(camera);
    pill(text, clamp((v.x + 1) / 2 * W, 300, 780), (1 - v.y) / 2 * RH + 90, 30, on ? 'rgba(46,164,124,0.92)' : 'rgba(110,100,130,0.9)', '#fff', age); });
  const paperTag = (obj, text, col, age) => L(() => { const [x, y] = proj(obj); pill(text, clamp(x, 220, 860), y - 70, 30, col, '#fff', age); });
  // 上半屏: 她在国外的出租屋 (窗前打电话)
  const momApt = (o) => {
    aptNight(); lamp.intensity = o.dark ? 0.4 : 2.5; if (o.dark) { hemi.intensity *= 0.8; apt.userData.shade.material.emissiveIntensity = 0.1; }
    mom.root.position.set(-0.35, 0, -2.25); mom.root.rotation.y = 0.2;
    const hold = o.hold ?? 1;
    if (o.letter) { mom.hands[1].add(letter); letter.visible = true; }
    mom.update(lt, { mood: o.mood, tears: o.tears || 0, red: o.red || 0, sob: o.sob || 0, noBlink: o.mood === 'shock',
      armL: mixPose(POSE.idle, POSE.phone, hold), armR: o.letter ? [-0.45, 0.15, -0.9] : mixPose(o.armR || POSE.idle, POSE.phone, hold),
      headPitch: 0.2 + 0.1 * hold + (o.pitch || 0), look: 0, lookY: 0.4 + 0.5 * hold });
    const ph = handPos(mom, o.letter ? 0 : 'both');
    phoneL.color.set('#cfe2ff'); phoneL.position.copy(ph).add(new THREE.Vector3(0, 0.25, 0.25)); phoneL.intensity = (o.video ? 2.4 : 1.4) * hold; phoneL.distance = 2.2;
    if (o.tag) tag(ph, o.tag, o.on, lt - (o.tagAt || 0));
    if (o.letter) paperTag(letter, '合同终止', '#d0283e', lt - 0.4);
    cat.root.position.set(0.75, 0, -0.95); cat.root.rotation.y = -0.9;
    cat.update(gt, { pitch: -0.35, yaw: 0.2, tilt: 0.2 * Math.sin(lt), look: 0.7, lookY: -0.8, ears: (o.tears || 0) > 0.4 ? 0.5 : 0.1 });
    FACE[half] = () => proj(mom.headG, [0, 0.42, 0.3]);
    return { camPos: [0.4, 2.6, 4.3], camTgt: [-0.3, 2.35, -2.25] };
  };
  // 上半屏: 她发烧躺在床上, 猫趴在旁边
  const momSick = (o) => {
    aptNight(1.1); lamp.intensity = 1.6; bed.userData.blanket.visible = true;
    mom.root.position.set(1.9, 0.98, 0.25); mom.root.rotation.set(-Math.PI / 2, 0, 0);
    mom.update(lt, { mood: o.mood, tears: o.tears || 0, red: 1, headYaw: 0.4, noBlink: true, armL: [0, 0.05, 0], armR: [0, 0.05, 0], look: -0.5 });
    cat.root.position.set(1.0, 0.72, -1.75); cat.root.rotation.y = Math.PI * 0.75;
    cat.update(gt, { eyes: 'normal', pitch: 0.15, yaw: 0.35, ears: 0.35, look: 0.8 });
    cat.bodyPivot.position.y -= 0.22;
    L(() => { const [x, y] = proj(mom.headG, [0, 0.2, 0.5]); pill('38.9℃', clamp(x + 200, 200, 900), y - 60, 36, '#e0303e', '#fff', lt - 0.5); });
    if (o.tag) L(() => { const [x, y] = proj(mom.headG, [0, 0.4, 0.5]); pill(o.tag, clamp(x - 120, 260, 820), y + 130, 30, o.on ? 'rgba(46,164,124,0.92)' : 'rgba(110,100,130,0.9)', '#fff', lt - (o.tagAt || 0)); });
    FACE[half] = () => proj(mom.headG, [0, 0.42, 0.3]);
    return { camPos: [1.1, 4.4, -0.2], camTgt: [1.75, 1.1, -2.6] };
  };
  // 下半屏: 外婆在老家的厨房 (清晨 / 除夕夜)
  const granAt = (o) => {
    o.morning ? granHome() : granNight(o.fire);
    dumplingPlate.visible = !!o.dumplings;
    gran.root.position.set(-1.5, 0, -0.75); gran.root.rotation.y = 0.12;
    const hold = o.hold ?? 0, knee = o.knee || 0;
    if (o.report) { gran.hands[0].add(report); report.visible = true; }
    gran.update(lt, { mood: o.mood, tears: o.tears || 0, red: o.red || 0, sob: o.sob || 0, noBlink: o.mood === 'shock',
      armL: o.report ? [-0.45, 0.2, -0.9] : mixPose(mixPose(POSE.idle, POSE.tap, knee), POSE.phone, hold),
      armR: mixPose(mixPose(POSE.idle, POSE.knee, knee), POSE.phone, hold), lean: 0.35 * knee,
      headPitch: 0.12 + 0.15 * hold + (o.pitch || 0), look: 0, lookY: 0.3 + 0.4 * hold });
    const ph = handPos(gran, o.report ? 1 : 'both');
    if (o.tag) tag(ph, o.tag, o.on, lt - (o.tagAt || 0));
    if (o.report) paperTag(report, '检查报告', '#3a7fd0', lt - 0.4);
    if (o.ouch) L(() => { const [x, y] = proj(gran.headG, [0, 1.2, 0]); pill('哎哟……', clamp(x + 150, 200, 880), y, 32, 'rgba(66,38,63,0.8)', '#fff', o.ouch); });
    // 小狗蹲在旁边的凳子上: 外婆打电话时歪头听, 外婆难过时压着耳朵抬头看她
    const sadG = (o.tears || 0) > 0.3 || o.mood === 'sad' || o.mood === 'cry';
    dog.root.position.set(-0.2, 1.05, -0.4); dog.root.rotation.y = -0.55;
    dog.update(gt, { sit: 1, sad: sadG, eyes: !sadG && o.mood === 'smile' && !hold ? 'happy' : 'normal', wag: sadG ? 0.15 : 0.8,
      yaw: -0.35, pitch: sadG ? -0.3 : -0.1, tilt: hold ? 0.3 * Math.sin(lt * 0.9) : 0.1, look: -0.8 });
    FACE[half] = () => proj(gran.headG, [0, 0.42, 0.3]);
    return { camPos: [-1.0, 2.6, 6.8], camTgt: [-1.35, 2.15, -0.7] };
  };
  bathDoor.rotation.y = 0; gapGlow.visible = spill.visible = false;
  bed.userData.blanket.visible = false;

  switch (name) {
    case 'open': {   // 冷开场: 手机屏幕. 手指停在“视频”上, 犹豫, 按了“语音”. 她擦了一下眼睛
      ({ camPos, camTgt } = momApt({ mood: 'sad', tears: 0.3, red: 0.5, hold: 1, armR: POSE.phone }));
      camPos = [0.2, 2.7, 3.4]; camTgt = [-0.3, 2.55, -2.25];
      bokeh.enabled = true; bokeh.uniforms.focus.value = 1.2; bokeh.uniforms.aperture.value = 0.01; bokeh.uniforms.maxblur.value = 0.02;
      break;
    }
    case 'title': {
      ({ camPos, camTgt } = momApt({ mood: 'sad', tears: 0.2, red: 0.4, hold: 1 }));
      camPos = [0.6, lerp(2.2, 2.7, at(lt, 0, dur)), 6.5]; camTgt = [-0.3, 2.0, -2.25];
      bokeh.enabled = true; bokeh.uniforms.focus.value = 1.0; bokeh.uniforms.aperture.value = 0.01; bokeh.uniforms.maxblur.value = 0.02;
      break;
    }
    case 'week1': {   // 第一个星期天: 她挨骂 / 外婆腿疼 → 都说“我挺好的” → 挂了电话, 笑同时没了
      const callOn = at(lt, 4.6, 5.0), off = at(lt, 10.3, 10.8), on = lt < 10.3;
      if (half === 0) {
        if (lt < 4.6) ({ camPos, camTgt } = momOffice());
        else ({ camPos, camTgt } = momApt({ mood: on ? 'fake' : 'sad', tears: on ? 0.15 : 0.15 + 0.6 * at(lt, 10.5, 12), red: on ? 0.3 : 0.7, hold: callOn * (1 - off),
          tag: on ? '外婆 · 语音通话中' : '通话结束', on, tagAt: 4.8 }));
      } else {
        if (lt < 4.6) ({ camPos, camTgt } = granAt({ morning: true, mood: 'sad', knee: at(lt, 0.8, 1.5) * (1 - at(lt, 3.8, 4.4)), tears: 0.2, red: 0.3, ouch: lt - 1.3 }));
        else ({ camPos, camTgt } = granAt({ morning: true, mood: on ? 'smile' : 'sad', tears: on ? 0 : 0.6 * at(lt, 10.6, 12), red: on ? 0 : 0.6, hold: callOn * (1 - off),
          tag: on ? '女儿 · 语音通话中' : '通话结束', on, tagAt: 4.8 }));
      }
      camera.fov = 50;
      break;
    }
    case 'week2': {   // 第二个星期天: 她发烧 38.9℃ / 外婆拿着检查报告 → 还是“我挺好的”
      const on = lt >= 4.0 && lt < 9.1, hold = at(lt, 4.0, 4.4) * (1 - at(lt, 9.1, 9.6));
      if (half === 0) ({ camPos, camTgt } = momSick({ mood: on ? 'fake' : 'sad', tears: on ? 0.15 : lt < 4 ? 0.25 : 0.25 + 0.5 * at(lt, 9.2, 11),
        tag: lt >= 4.0 ? (on ? '外婆 · 语音通话中' : '通话结束') : null, on, tagAt: 4.1 }));
      else ({ camPos, camTgt } = granAt({ morning: true, report: true, mood: on ? 'smile' : 'sad', tears: on ? 0 : lt < 4 ? 0.3 : 0.3 + 0.5 * at(lt, 9.2, 11),
        red: on ? 0.2 : 0.6, hold, pitch: on ? 0 : 0.25, tag: lt >= 4.0 ? (on ? '女儿 · 语音通话中' : '通话结束') : null, on, tagAt: 4.1 }));
      camera.fov = 50;
      break;
    }
    case 'eve': {   // 除夕: 外婆一个人守着一桌饺子, 窗外放烟花 / 她在国外的清晨, 拿着解约信
      const hold = at(lt, 3.8, 4.3), cryK = at(lt, 8, 12);
      if (half === 0) ({ camPos, camTgt } = momApt({ dark: true, letter: true, mood: lt < 3.8 ? 'sad' : 'fake', tears: 0.3 + 0.7 * cryK, red: 0.5 + 0.5 * cryK, hold,
        pitch: lt < 3.8 ? 0.25 : 0, tag: lt >= 3.9 ? '外婆 · 语音通话中' : null, on: true, tagAt: 4.0 }));
      else ({ camPos, camTgt } = granAt({ fire: true, dumplings: true, mood: lt < 3.8 ? 'sad' : 'fake', tears: lt < 3.8 ? 0.25 : 0.25 + 0.75 * cryK, red: 0.3 + 0.7 * cryK, hold,
        pitch: lt < 3.8 ? 0.3 : 0, tag: lt >= 3.9 ? '女儿 · 语音通话中' : null, on: true, tagAt: 4.0 }));
      camera.fov = 50;
      break;
    }
    case 'video': {   // 外婆想挂电话, 手一抖按成了视频. 两张脸, 都来不及藏
      const v = lt >= 1.8, mood0 = lt < 1.8 ? 'fake' : lt < 5.0 ? 'shock' : null;
      const mm = mood0 || (lt < 8.4 ? 'sad' : 'cry'), gm = mood0 || (lt < 11.8 ? 'sad' : 'cry');
      const k = at(lt, 2, 16);
      if (half === 0) ({ camPos, camTgt } = momApt({ dark: true, letter: true, mood: mm, tears: 1, red: 1, sob: lt > 8.4 ? 0.8 : 0, hold: 1, video: v,
        tag: v ? '外婆 · 视频通话中' : '外婆 · 语音通话中', on: true, tagAt: v ? 1.8 : -1 }));
      else ({ camPos, camTgt } = granAt({ fire: true, dumplings: true, mood: gm, tears: 1, red: 1, sob: lt > 11.8 ? 0.8 : 0, hold: 1,
        tag: v ? '女儿 · 视频通话中' : '女儿 · 语音通话中', on: true, tagAt: v ? 1.8 : -1 }));
      camPos = camPos.map((x, j) => lerp(x, camTgt[j], 0.3 * k));
      camera.fov = 50;
      break;
    }
    case 'home': {   // 外婆家: 雪夜, 红灯笼. 外婆笑着挥手. 拥抱. 越过肩膀: 外婆偷偷擦眼泪
      home.visible = true; snow.visible = true; suitcase.visible = true; nightLook(0.95);
      setSky('#25306e', '#7562b0');
      lanternL.color.set('#ff7a4a'); lanternL.position.set(0.9, 3.0, 0.2); lanternL.intensity = 7; lanternL.distance = 8;
      warmL.color.set('#ffc983'); warmL.position.set(0.9, 1.6, -0.6); warmL.intensity = 4; warmL.distance = 4;
      homeLanterns.forEach((g, i) => { g.rotation.z = 0.08 * Math.sin(gt * 1.4 + i); });
      const walk = at(lt, 0, 2.6);
      const hug = at(lt, 2.7, 3.3);
      mom.root.position.set(lerp(-3.6, -0.15, walk), 0, -0.25); mom.root.rotation.y = lerp(Math.PI / 2 + 0.3, Math.PI / 2, walk);
      gran.root.position.set(0.55, 0, lerp(-0.5, -0.55, hug)); gran.root.rotation.y = lerp(-0.2, -0.4, at(lt, 1.6, 2.6));
      mom.update(lt, { mood: lt > 3 ? 'cry' : 'smile', tears: lt > 3.4 ? 0.6 : 0, walk: walk > 0 && walk < 1 ? 1 : 0, headTilt: -0.15 * hug,
        armL: mixPose(POSE.idle, POSE.hug, hug), armR: hug > 0 ? mixPose(POSE.pull, POSE.hug, hug) : POSE.pull, headYaw: 0 });
      const tears = at(lt, 4.8, 5.6), wipe = clamp(1 - Math.abs(lt - 6.6) / 0.7);
      gran.update(lt, { mood: lt < 4.8 ? 'smile' : lt < 7.4 ? 'sad' : 'fake', tears: tears * (1 - 0.6 * at(lt, 6.5, 7.0)), red: tears,
        armL: lt < 2.5 ? POSE.wave : mixPose(POSE.idle, POSE.hug, hug), armR: mixPose(mixPose(POSE.idle, POSE.hug, hug), POSE.wipe, wipe), headTilt: 0.12 * hug, headYaw: 0.1 * hug, look: -0.3 * hug });
      suitcase.position.set(mom.root.position.x - 0.55, 0, -0.05); suitcase.rotation.z = lt < 2.7 ? -0.35 : 0;
      cat.root.position.set(lerp(-4.2, -0.9, at(lt, 0.2, 2.8)), 0, 0.55); cat.root.rotation.y = lt < 2.8 ? Math.PI / 2 : lerp(Math.PI / 2, 0.4, at(lt, 2.8, 3.4));
      cat.update(gt, { walk: lt < 2.8 ? 1 : 0, yaw: 0.3, pitch: -0.3, look: 0.6, lookY: -0.6 });
      dog.root.scale.setScalar(0.6); dog.root.position.set(lerp(1.5, 1.1, at(lt, 1.0, 2.6)), 0, lerp(0.4, 0.6, at(lt, 1.0, 2.6))); dog.root.rotation.y = -1.1;   // 小狗在门口蹦着迎接
      dog.update(gt, { hop: 1, eyes: 'happy', wag: 1, yaw: 0.2, pitch: -0.1, walk: lt > 1.0 && lt < 2.6 ? 1 : 0 });
      if (lt >= 7.0) {   // 团圆饭: 第二副碗筷终于盛满了
        home.visible = suitcase.visible = snow.visible = false; granNight(false); pendL.intensity = 16; G.uWarm.value = 0.5;
        dumplingPlate.visible = true; bowlDumplings.visible = true;
        gran.root.position.set(-2.0, 0, -0.75); gran.root.rotation.y = 0.3; mom.root.position.set(-1.0, 0, -0.75); mom.root.rotation.y = -0.3;
        gran.update(lt, { mood: 'smile', tears: 0.35, red: 0.4, headTilt: -0.15, armR: POSE.reach, look: 0.5 });
        mom.update(lt, { mood: 'smile', tears: 0.3, red: 0.4, headTilt: 0.15, armL: POSE.reach, look: -0.5 });
        cat.root.position.set(-2.25, 1.4, 0.35); cat.root.rotation.y = 0.35; cat.root.scale.setScalar(0.45);
        dog.root.position.set(-0.2, 1.05, -0.4); dog.root.rotation.y = -0.55; dog.update(gt, { sit: 1, eyes: 'happy', wag: 1, yaw: -0.4, tilt: 0.2 * Math.sin(lt * 1.5) });
        cat.update(gt, { eyes: 'happy', yaw: 0.3 * Math.sin(lt), tilt: 0.15 * Math.sin(lt * 1.3) });
        hearts.forEach((h, i) => { const u = (lt * 0.3 + i / 14) % 1; h.visible = true; h.position.set(-1.5 + Math.sin(i * 2.1) * 1.8, 1.4 + u * 3, -0.4 + Math.cos(i) * 0.5); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
        camPos = [-1.1, 2.7, 6.8]; camTgt = [-1.15, 2.0, -0.3]; camera.fov = 40;
        break;
      }
      if (lt < 3.9) { camPos = [-0.8, 2.4, 10.5]; camTgt = [-0.5, 1.8, -0.4]; camera.fov = 40; }
      else { camPos = [1.6, 3.0, 6.2]; camTgt = [0.35, 2.4, -0.5]; camera.fov = 30; }   // 越过妈妈的肩膀看外婆
      if (lt >= 3.9) { bokeh.enabled = true; bokeh.uniforms.focus.value = 6.6; bokeh.uniforms.aperture.value = 0.003; bokeh.uniforms.maxblur.value = 0.012; }
      break;
    }
    case 'epi': {   // 尾声: 又一个星期天, 她直接按了“视频”. 不好就说不好
      if (half === 0) ({ camPos, camTgt } = momApt({ mood: lt < 3 ? 'sad' : 'smile', tears: 0.35, red: 0.4, hold: 1, video: true, tag: '外婆 · 视频通话中', on: true }));
      else ({ camPos, camTgt } = granAt({ morning: true, mood: lt < 3 ? 'smile' : 'smile', tears: 0.35, red: 0.3, hold: 1, tag: '女儿 · 视频通话中', on: true }));
      camera.fov = 50;
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); dayLook(); setSky('#f597bc', '#ffd0e0'); petals.visible = true;
      cat.root.scale.setScalar(0.7); cat.root.position.x = -0.75; cat.root.rotation.y = 0.35 + 0.2 * Math.sin(lt * 1.0);
      dog.root.scale.setScalar(0.6); dog.root.position.set(0.8, 0, -0.1); dog.root.rotation.y = -0.45;
      dog.update(gt, { hop: lt > 0.8 ? 0.6 : 0, eyes: 'happy', wag: 1, yaw: -0.3 + 0.2 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.8) });
      dog.root.position.y = drop(lt, 0.3) * 0.6;
      fishToy.visible = true; fishToy.position.set(0.05, 0.15, 0.9); fishToy.rotation.set(0, -0.4, 0.1 * Math.sin(lt * 2));
      cat.update(gt, { dropY: drop(lt, 0.1), eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.5), tilt: 0.15 * Math.sin(lt * 2) });
      hearts.forEach((h, i) => { const u = (lt * 0.3 + i / 14) % 1; h.visible = true; h.position.set(Math.sin(i * 2.1) * 2.2, 0.5 + u * 4, -0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.6, 10]; camTgt = [0, 2.2, 0]; G.uVig.value = 0.2;
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], ltn = gt - STARTS[i], lt = warpT(sc, ltn);   // ltn: 成片里的时间, lt: 场景原始时间
  const shoot = (half) => {
    labels = [];
    camera.aspect = W / H;
    const { camPos, camTgt } = setup(sc, lt, gt, half);
    // 镜头: 慢慢推近 + 手持呼吸感 (剧情片: 轻, 不冲)
    const push = 1 - 0.06 * (lt / sc.d0) - 0.04 * (1 - smooth(lt / 0.8));
    const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
    const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
    const amp = 0.06 * dir.length() / 8 + 0.01;
    pos.x += amp * Math.sin(gt * 0.7 + i + half); pos.y += amp * 0.6 * Math.sin(gt * 1.1 + i * 2 + half);
    camera.position.copy(pos); camera.lookAt(...camTgt);
    if (sc.split) {   // 半高画面: 视角取原来全屏中间那一条
      camera.aspect = W / HH; camera.fov = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) / 2) * 180 / Math.PI; camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    for (const p of [motes, snow, petals]) p.material.uniforms.uTime.value = gt;
    G.uTime.value = gt;
    RH = sc.split ? HH : H;
    if (sc.split) {
      bokeh2.enabled = bokeh.enabled; for (const k of ['focus', 'aperture', 'maxblur']) bokeh2.uniforms[k].value = bokeh.uniforms[k].value;
      bloom2.strength = bloom.strength; for (const k of ['uTime', 'uWarm', 'uVig', 'uLift']) grade2.uniforms[k].value = G[k].value;
      composer2.render();
    } else composer.render();
    FACEXY[half] = FACE[half] ? FACE[half]() : [540, 700];
  };
  if (sc.split) {   // 上下分屏: 两边各渲染一次, 取画面中间一条
    for (const half of [0, 1]) {
      shoot(half);
      ctx.save(); ctx.beginPath(); ctx.rect(0, half * 960, W, 960); ctx.clip(); ctx.translate(0, half * 960);
      ctx.drawImage(renderer2.domElement, 0, 0); labels.forEach(f => f()); ctx.restore();
      halfCv[half].getContext('2d').drawImage(renderer2.domElement, 0, 0);
    }
    // 视频通话: 每半屏的手机小窗里, 是另一边的脸 (实时)
    const vt = sc.n === 'video' ? lt - 1.8 : sc.n === 'epi' ? lt + 1 : -1;
    if (vt > 0) for (const half of [0, 1]) {
      const o = 1 - half, [fx, fy] = FACEXY[o], sc_ = back(vt / 0.5) * lerp(0.9, 1.1, sc.n === 'video' ? at(lt, 5, 16) : 1);
      const w = 330 * sc_, h = 440 * sc_, x = 1050 - w, y = half * 960 + 110;
      ctx.save(); ctx.fillStyle = '#1b1420'; ctx.beginPath(); ctx.roundRect(x - 10, y - 10, w + 20, h + 20, 34); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.clip();
      ctx.drawImage(halfCv[o], fx - 195, fy - 230, 390, 520, x, y, w, h); ctx.restore();
      pill(o ? '外婆' : '女儿', x + w / 2, y + h - 30, 26, 'rgba(0,0,0,0.5)', '#fff', vt);
    }
    if (sc.n === 'video' && lt > 1.8 && lt < 2.3) { ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - (lt - 1.8) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 955, W, 10);
    const tl = sc.tl || ['', ''];
    pill(tl[0], 40 + 15 * tl[0].length, 60, 30, 'rgba(46,52,110,0.85)', '#fff', lt);
    pill(tl[1], 40 + 15 * tl[1].length, 1866, 30, 'rgba(200,96,70,0.88)', '#fff', lt);
    if (sc.chapter && lt < 3.4) { ctx.globalAlpha = 1 - smooth((lt - 2.9) / 0.5); pill(sc.chapter, 540, 170, 50, '#ffe14a', '#4a2346', lt - 0.2); ctx.globalAlpha = 1; }
  } else {
    shoot(0);
    ctx.drawImage(renderer.domElement, 0, 0);
    labels.forEach(f => f());
  }
  if (sc.n === 'open') drawPhoneUI(lt);
  if (sc.n === 'title') {
    ctx.fillStyle = 'rgba(25,14,40,0.45)'; ctx.fillRect(0, 0, W, H);
    const a = smooth((lt - 0.3) / 1.0), b = smooth((lt - 1.3) / 0.8);
    ctx.globalAlpha = a; ctx.shadowColor = 'rgba(255,190,220,0.9)'; ctx.shadowBlur = 40;
    txt('妈妈藏起的眼泪', 540, 820 - 20 * (1 - a), 104, '#ffffff', '#4a2346', 10);
    ctx.shadowBlur = 0; ctx.globalAlpha = b;
    txt('The Tears Mom Hid', 540, 940, 40, '#ffd6e6');
    txt('—— 一只猫看见的事 ——', 540, 1020, 40, '#ffe14a', '#4a2346', 7);
    ctx.globalAlpha = 1;
  }
  if (sc.n === 'end') {
    const l1 = smooth((lt - 0.3) / 0.6), l2 = smooth((lt - 2.0) / 0.6), l3 = smooth((lt - 3.6) / 0.6);
    ctx.globalAlpha = l1; txt('《妈妈藏起的眼泪》', 540, 340, 46, '#a2285e', '#ffffff', 8); txt('你上一次听妈妈说', 540, 470, 66, '#ffffff', '#a2285e', 12); txt('“我挺好的”，是什么时候？', 540, 560, 62, '#ffffff', '#a2285e', 12);
    ctx.globalAlpha = l2; txt('她说的，也许和你一样，', 540, 690, 52, INK, '#ffffff', 10); txt('不是真的。', 540, 765, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = l3; const s = 1 + 0.04 * Math.sin(lt * 4);
    ctx.save(); ctx.translate(540, 950); ctx.scale(s, s); pill('今天，给她打个视频吧 ♥', 0, 0, 56, '#e8588a', '#fff', lt - 3.6); ctx.restore();
    ctx.globalAlpha = l3 * 0.9; txt("Video-call your mom today.", 540, 1050, 34, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
  drawCaptions(sc, lt);
  // 转场: 夜景从深紫淡入, 白天从白色淡入; 每段结尾轻轻压暗
  const fin = clamp(ltn / 0.3);
  if (fin < 1 && i > 0) { ctx.fillStyle = sc.night ? `rgba(20,10,32,${1 - fin})` : `rgba(255,255,255,${1 - fin})`; ctx.fillRect(0, 0, W, H); }
  const fout = clamp((ltn - sc.d + 0.2) / 0.2);
  if (fout > 0 && i < SCENES.length - 1) { ctx.fillStyle = `rgba(20,10,32,${0.85 * fout})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && ltn > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((ltn - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].d;


window.READY = true;
