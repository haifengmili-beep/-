// 《85岁的她，抱着58岁的儿子，哄他睡了最后一觉》 3D 剧情短片. window.renderAt(t) 决定性渲染一帧.
// 母题: 他这一辈子被妈妈拍着睡着过两次 — 来的时候, 走的时候. 同一个拍背的动作 + 同一支摇篮曲, 首尾呼应.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makePerson, POSE, mixPose } from './lib.js';
import { makeGirl, patTex } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');

// ------------------------------------------------------------------ 剧本 / 时间线
// 字幕: [起, 止, 中文行[], 英文, 行间隔]
const SCENES = [
  { n: 'hook', caps: [] },
  { n: 'home', caps: [
    [0.4, 5.6, ['那天是冬至，', '家里饺子都包好了。'], 'It was the winter solstice. The dumplings were all made.', 0.7]] },
  { n: 'doctor', caps: [
    [0.3, 3.4, ['58岁的儿子，却躺在医院里，', '醒不过来了。'], 'But her 58-year-old son lay in the hospital and would not wake.', 0.8],
    [3.6, 7.0, ['医生说，', '就这一两天的事。'], 'The doctor said it would be a day or two.', 0.6]] },
  { n: 'walk', caps: [
    [0.4, 4.4, ['85岁的老太太，耳背，腿也不好，', '平时出门都得有人扶着。'], 'She was 85, hard of hearing, bad legs. She never went out without someone\'s arm.', 0.8],
    [4.6, 9.5, ['那天她谁也没等，', '拄着拐，拎着一饭盒饺子，', '一步一步，挪到了医院。'], 'That day she waited for no one. With her cane and a box of dumplings, step by step, she made it there.', 0.8]] },
  { n: 'tough', caps: [
    [0.4, 7.0, ['儿子要强了一辈子，病成这样，', '在谁跟前都没掉过一滴泪。'], 'Her son had been tough all his life. Even this ill, he shed no tears in front of anyone.', 0.9]] },
  { n: 'enter', caps: [
    [0.4, 3.3, ['可老太太一进门，', '喊了一声他的小名——'], 'But the moment she walked in, she called him by his childhood name —', 0.7],
    [6.0, 9.2, ['他的眼泪，', '一下子就下来了。'], 'And the tears came at once.', 0.7]] },
  { n: 'hands', caps: [
    [0.4, 6.4, ['她攥着他的手，手是凉的，', '她就用自己的手一直捂着。'], 'She held his hand. It was cold, so she kept it warm in hers.', 0.9]] },
  { n: 'sweater', caps: [
    [0.4, 6.4, ['她把带来的旧毛衣，', '轻轻盖在他身上。'], 'She laid the old sweater she had brought over him.', 0.8]] },
  { n: 'knit', memory: true, chapter: '他二十多岁那年', caps: [
    [0.4, 3.5, ['那是他年轻时，', '她一针一线织的。'], 'She knitted it, stitch by stitch, when he was young.', 0.7],
    [3.8, 7.5, ['他穿了几十年，', '一直没舍得扔。'], 'He wore it for decades and never let it go.', 0.7]] },
  { n: 'lull', caps: [
    [0.4, 5.0, ['她让他把头靠在自己怀里，', '一只手轻轻拍着他的背，', '哼起了小时候哄他睡觉的调子。'], 'She let him rest his head in her arms, patted his back, and hummed the lullaby from his childhood.', 0.7],
    [5.2, 7.6, ['她耳朵不好，', '平时谁说话都听不清，'], 'Her hearing was poor. She could barely hear anyone.', 0.6],
    [7.8, 10.5, ['可那天，他每一口喘气，', '她都听着。'], 'But that day, she heard every breath he took.', 0.7]] },
  { n: 'sleep', caps: [
    [0.4, 4.0, ['哼着哼着，', '他的呼吸慢了下来，'], 'As she hummed, his breathing slowed,', 0.7],
    [4.2, 8.5, ['安安静静地，', '在妈妈怀里睡着了。'], 'and quietly, in his mother\'s arms, he fell asleep.', 0.8]] },
  { n: 'box', caps: [
    [0.3, 4.5, ['那盒饺子，', '后来谁也没吃。'], 'No one ever ate those dumplings.', 0.8]] },
  { n: 'born', memory: true, chapter: '五十八年前', caps: [
    [0.3, 3.0, ['这一辈子，他被妈妈这样拍着', '睡着过两次。'], 'Twice in his life, his mother patted him to sleep like this.', 0.7],
    [3.1, 5.5, ['一次，是他来的时候。'], 'Once, when he came into the world.']] },
  { n: 'last', caps: [
    [0.4, 5.5, ['一次，是他走的时候。'], 'And once, when he left it.']] },
  { n: 'end', caps: [] },
];
const TL = await (await fetch('/timeline.json')).json();
{ const ALL = Object.fromEntries(SCENES.map(s => [s.n, s])); SCENES.length = 0;
  for (const t of TL.scenes) SCENES.push({ ...ALL[t.n], d: t.d }); }
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.d; } }
const INK = '#42263f';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const SS = 2;   // 2 倍超采样: 按 2160x3840 渲染, 再缩到 1080x1920, 边缘更干净
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.004, maxblur: 0.012 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.25, 0.6, 0.85); composer.addPass(bloom);
composer.addPass(new OutputPass());
// 调色: 冷暖 + 回忆的旧照片色 + 暗角 + 胶片颗粒
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWarm: { value: 0 }, uVig: { value: 0.35 }, uLift: { value: 0 }, uSepia: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uWarm, uVig, uLift, uSepia; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c *= mix(vec3(1.0), uWarm > 0.0 ? vec3(1.08,1.0,0.88) : vec3(0.9,0.96,1.1), abs(uWarm));
      float l = dot(c, vec3(0.3,0.59,0.11));
      c = mix(c, vec3(l)*vec3(1.16,1.0,0.78) + vec3(0.04,0.02,0.0), uSepia);
      c = c + uLift*(1.0-c);
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*(0.012 + 0.018*uSepia);
      c *= mix(1.0, smoothstep(1.0,0.28,length((vUv-0.5)*vec2(1.0,1.25))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const P = () => { const l = new THREE.PointLight('#ffffff', 0, 6, 2); scene.add(l); return l; };
const ceilL = P(), doorL = P(), bulbL = P(), lampL = P(), warmL = P(), winL = P();
const lights = [ceilL, doorL, bulbL, lampL, warmL, winL];
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const glow = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });
const textTex = (w, h, draw) => canvasTex(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); });

// 窗外: 夜晚城市 / 清晨日出 (每帧重画, 星星闪, 灯会亮灭)
function drawCity(g, t, mode) {   // mode: 'night' | 'dawn' | 'snow'
  const w = 512, h = 384, r = rng(4);
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (mode === 'dawn') { gr.addColorStop(0, '#9fb8f0'); gr.addColorStop(0.55, '#ffc4b0'); gr.addColorStop(1, '#ffe6b8'); }
  else if (mode === 'winter') { gr.addColorStop(0, '#a9bde0'); gr.addColorStop(1, '#eef2fa'); }
  else if (mode === 'dusk') { gr.addColorStop(0, '#4a4a8e'); gr.addColorStop(0.6, '#d98aa0'); gr.addColorStop(1, '#ffc09a'); }
  else { gr.addColorStop(0, '#1d2458'); gr.addColorStop(1, '#5b4f9a'); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'winter' || mode === 'dusk') {} else if (mode === 'dawn') { g.fillStyle = 'rgba(255,240,190,0.95)'; g.beginPath(); g.arc(360, 250, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,180,0.35)'; g.beginPath(); g.arc(360, 250, 80, 0, 7); g.fill(); }
  else {
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * 160, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); g.fillStyle = `rgba(255,255,240,${a})`; g.fillRect(x, y, 3, 3); }
    g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(400, 80, 34, 0, 7); g.fill(); g.fillStyle = '#1d2458'; g.beginPath(); g.arc(386, 70, 30, 0, 7); g.fill();
  }
  const cols = mode === 'winter' ? ['#d8c8de', '#c4d2ea', '#e6d6c4', '#cbc4e4'] : mode === 'dusk' ? ['#7a5a8e', '#6a6aa0', '#8a6a8a', '#5a5a8a'] : mode === 'dawn' ? ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea'] : ['#3c3a78', '#4a3f86', '#35467e', '#503c7a'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 4 | 0]; g.fillRect(x, h - bh, 42, bh); if (mode === 'winter' || mode === 'dusk') { g.fillStyle = '#ffffff'; g.fillRect(x - 2, h - bh - 4, 46, 9); }
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      const on = r() < 0.45; g.fillStyle = mode === 'winter' ? 'rgba(255,255,255,0.75)' : mode === 'dawn' ? 'rgba(255,255,255,0.8)' : on ? (r() < 0.5 ? '#ffd98a' : '#ffb7c9') : 'rgba(20,20,50,0.6)'; g.fillRect(wx, wy, 7, 12); } }
  if (mode === 'snow' || mode === 'winter' || mode === 'dusk') { const rs = rng(5); g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) { const x = rs() * w, y = (rs() * h + t * (30 + rs() * 30)) % h; g.beginPath(); g.arc(x + 8 * Math.sin(t + i), y, 2 + rs() * 2.5, 0, 7); g.fill(); } }
}const plankTex = (c = '#d49a70') => { const t = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; };
const tileTex = (a, b, n = 8) => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 256 / n, y * 256 / n, 256 / n, 256 / n); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };// ------------------------------------------------------------------ 场景 1: 病房 (床头在后墙; 左后方是门, 右后方是窗; 墙上挂心电监护)
const ward = new THREE.Group(); scene.add(ward);
let wardWinTex, wardDoor, monTex, wardBlanket;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), std('#ffffff', { map: plankTex('#dcae88') }), false, true); fl.rotation.x = -Math.PI / 2; ward.add(fl);
  // 后墙: 门洞 x ∈ [-3.05, -1.95]
  for (const [w, x] of [[3.95, -5.025], [8.95, 2.525]]) { const a = mesh(new THREE.PlaneGeometry(w, 7), std('#f6e2d4'), false, true); a.position.set(x, 3.5, -2.8); ward.add(a); }
  const lin = mesh(new THREE.PlaneGeometry(1.1, 4.0), std('#f6e2d4'), false, true); lin.position.set(-2.5, 5.0, -2.8); ward.add(lin);
  const dado = std('#e9b9a6');
  for (const [w, x] of [[3.95, -5.025], [8.95, 2.525]]) { const d = box(w, 0.08, 0.06, dado, 0.02); d.position.set(x, 1.2, -2.77); ward.add(d); }
  const lw = mesh(new THREE.PlaneGeometry(10, 7), std('#efdfe8'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-4.2, 3.5, 1.5); ward.add(lw);
  // 门 + 门外走廊的光
  const behind = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.0, 2.0), new THREE.MeshStandardMaterial({ color: '#f4f8ff', emissive: '#e2ecff', emissiveIntensity: 0.8, side: THREE.BackSide }));
  behind.position.set(-2.5, 1.5, -3.8); ward.add(behind);
  for (const [w, h, x, y] of [[0.12, 3.0, -3.1, 1.5], [0.12, 3.0, -1.9, 1.5], [1.32, 0.14, -2.5, 3.0]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -2.76); ward.add(f); }
  wardDoor = new THREE.Group(); wardDoor.position.set(-3.04, 0, -2.78); ward.add(wardDoor);
  { const p = box(1.08, 2.94, 0.07, '#c99a78', 0.03); p.position.set(0.54, 1.47, 0); wardDoor.add(p);
    const win = mesh(new THREE.PlaneGeometry(0.3, 0.5), glow('#eaf4ff')); win.position.set(0.54, 2.1, 0.04); wardDoor.add(win);
    const hd = box(0.2, 0.05, 0.06, '#e8e0d0', 0.02); hd.position.set(0.95, 1.4, 0.07); wardDoor.add(hd); }
  const numT = textTex(160, 80, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 160, 80); g.fillStyle = '#4a7ab8'; g.font = 'bold 44px "WenQuanYi Zen Hei"'; g.fillText('12 床', 80, 43); });
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: numT })); num.position.set(-1.5, 2.4, -2.77); ward.add(num);
  // 窗 (右后方, 外面下着雪)
  wardWinTex = canvasTex(512, 384, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshBasicMaterial({ map: wardWinTex })); win.position.set(3.1, 3.0, -2.78); ward.add(win);
  for (const [w, h, x, y] of [[2.1, 0.1, 3.1, 3.85], [2.1, 0.1, 3.1, 2.15], [0.1, 1.8, 2.1, 3.0], [0.1, 1.8, 4.1, 3.0], [0.06, 1.6, 3.1, 3.0]]) { const f = box(w, h, 0.1, '#ffffff', 0.02); f.position.set(x, y, -2.74); ward.add(f); }
  for (const sx of [-1, 1]) { const c = box(0.45, 2.3, 0.08, '#f7c8b8', 0.04); c.position.set(3.1 + sx * 1.3, 2.9, -2.66); ward.add(c); }
  // 病床
  const frameM = std('#ffffff'), rail = std('#c9d3e0');
  const head = box(1.9, 1.5, 0.14, '#ffffff', 0.06); head.position.set(0.5, 1.05, -2.55); ward.add(head);
  const base = box(1.8, 0.5, 3.4, frameM, 0.06); base.position.set(0.5, 0.45, -0.9); ward.add(base);
  const mat_ = box(1.7, 0.25, 3.3, '#f4f8ff', 0.08); mat_.position.set(0.5, 0.82, -0.9); ward.add(mat_);
  const back_ = box(1.5, 0.12, 1.1, '#f4f8ff', 0.05); back_.position.set(0.5, 1.25, -2.15); back_.rotation.x = -0.9; ward.add(back_);
  const pil = box(1.0, 0.16, 0.5, '#ffffff', 0.08); pil.position.set(0.5, 1.6, -2.32); pil.rotation.x = -0.9; ward.add(pil);
  const stripe = canvasTex(64, 64, (c) => { c.fillStyle = '#f2f6ff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#a9c4ea'; for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 64, 4); });
  stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping; stripe.repeat.set(2, 3);
  wardBlanket = box(1.74, 0.34, 2.1, std('#ffffff', { map: stripe }), 0.12); wardBlanket.position.set(0.5, 1.03, -0.35); ward.add(wardBlanket);
  { const r_ = box(0.05, 0.3, 1.1, rail, 0.02); r_.position.set(1.4, 1.15, -0.4); ward.add(r_); }
  const foot = box(1.9, 0.9, 0.12, '#ffffff', 0.05); foot.position.set(0.5, 0.75, 0.82); ward.add(foot);
  const chart = box(0.5, 0.36, 0.03, '#8fd6c8', 0.02); chart.position.set(0.5, 0.95, 0.9); ward.add(chart);
  // 吊瓶 + 输液管 + 墙上的心电监护
  const ivp = box(0.05, 2.8, 0.05, rail, 0.01); ivp.position.set(1.75, 1.4, -1.9); ward.add(ivp);
  const ivb = box(0.22, 0.34, 0.1, '#e8f6ff', 0.05); ivb.position.set(1.85, 2.7, -1.9); ward.add(ivb);
  const tube = box(0.015, 1.4, 0.015, '#dfeeff', 0.005); tube.position.set(1.55, 1.9, -1.75); tube.rotation.z = 0.5; ward.add(tube);
  const mon = box(0.8, 0.6, 0.16, '#e6e9f0', 0.05); mon.position.set(1.95, 2.55, -2.62); mon.rotation.y = -0.35; ward.add(mon);
  monTex = canvasTex(400, 280, () => {});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.49), new THREE.MeshBasicMaterial({ map: monTex })); scr.position.set(0, 0, 0.085); mon.add(scr);
  const arm = box(0.08, 0.08, 0.3, '#c9d3e0', 0.02); arm.position.set(1.95, 2.55, -2.72); ward.add(arm);
  // 床头柜 + 小台灯 + 凳子
  const cab = box(0.7, 0.9, 0.6, '#f6e9cf', 0.05); cab.position.set(-0.85, 0.45, -2.3); ward.add(cab);
  const lampB = box(0.18, 0.06, 0.18, '#d8b48c', 0.02); lampB.position.set(-0.65, 0.93, -2.45); ward.add(lampB);
  const lampS = box(0.03, 0.4, 0.03, '#d8b48c', 0.01); lampS.position.set(-0.65, 1.13, -2.45); ward.add(lampS);
  const shade = mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.2, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffd9a0', emissiveIntensity: 0.0, side: THREE.DoubleSide })); shade.position.set(-0.65, 1.38, -2.45); ward.add(shade);
  ward.userData.shade = shade;
  const stoolG = box(0.55, 0.08, 0.55, '#c98e6a', 0.03); stoolG.position.set(-0.85, 0.46, -0.9); ward.add(stoolG);
  for (const [x, z] of [[-1.05, -1.1], [-0.65, -1.1], [-1.05, -0.7], [-0.65, -0.7]]) { const l = box(0.06, 0.44, 0.06, '#a8724f', 0.02); l.position.set(x, 0.22, z); ward.add(l); }
}
function drawMonitor(t, rate, amp, hr) {   // 心电监护: 绿色波形从左往右扫, 右上角心率
  const g = monTex.userData.g, w = 400, h = 280;
  g.fillStyle = '#0d1a22'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(80,140,120,0.25)'; g.lineWidth = 1; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.strokeStyle = '#5dff9a'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
  const speed = 130, head = (t * speed) % 330 + 20;
  for (let x = 20; x < 350; x += 2) {
    const tx = t - (head - x) / speed - (x > head ? 330 / speed : 0), ph = (tx * rate / 60) % 1;
    let y = 0; if (ph < 0.06) y = -Math.sin(ph / 0.06 * Math.PI) * 80 * amp; else if (ph < 0.1) y = Math.sin((ph - 0.06) / 0.04 * Math.PI) * 22 * amp; else if (ph > 0.3 && ph < 0.42) y = -Math.sin((ph - 0.3) / 0.12 * Math.PI) * 14 * amp;
    if (Math.abs(x - head) < 14) { g.stroke(); g.beginPath(); continue; }
    x === 20 ? g.moveTo(x, 160 + y) : g.lineTo(x, 160 + y);
  }
  g.stroke();
  g.fillStyle = '#5dff9a'; g.font = 'bold 46px sans-serif'; g.textAlign = 'right'; g.fillText(String(Math.round(hr)), 385, 50);
  g.font = '20px sans-serif'; g.fillText('HR', 385, 78);
  g.fillStyle = '#6fd3ff'; g.font = 'bold 30px sans-serif'; g.fillText('SpO2 ' + Math.round(88 + 4 * amp), 385, 260);
  monTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 场景 2: 老太太家 (冬至: 饺子包好了, 窗外下雪)
const home = new THREE.Group(); scene.add(home);
let homeWinTex;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), std('#ffffff', { map: plankTex('#c98c62') }), false, true); fl.rotation.x = -Math.PI / 2; home.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(14, 7), std('#f7d6ae'), false, true); bw.position.set(0, 3.5, -2.8); home.add(bw);
  const lw = mesh(new THREE.PlaneGeometry(10, 7), std('#f2c9a8'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.6, 3.5, 1.5); home.add(lw);
  homeWinTex = canvasTex(512, 384, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.5), new THREE.MeshBasicMaterial({ map: homeWinTex })); win.position.set(-1.6, 3.0, -2.78); home.add(win);
  for (const [w, h, x, y] of [[2.0, 0.1, -1.6, 3.8], [2.0, 0.1, -1.6, 2.2], [0.1, 1.7, -2.6, 3.0], [0.1, 1.7, -0.6, 3.0], [0.06, 1.5, -1.6, 3.0]]) { const f = box(w, h, 0.1, '#a8724f', 0.02); f.position.set(x, y, -2.74); home.add(f); }
  const cal = textTex(200, 260, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 200, 260); g.fillStyle = '#d0283e'; g.fillRect(0, 0, 200, 56);
    g.fillStyle = '#ffffff'; g.font = 'bold 34px "WenQuanYi Zen Hei"'; g.fillText('十二月', 100, 30); g.fillStyle = '#d0283e'; g.font = 'bold 110px "WenQuanYi Zen Hei"'; g.fillText('22', 100, 136);
    g.fillStyle = '#5a3e52'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.fillText('冬 至', 100, 222); });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.72), new THREE.MeshStandardMaterial({ map: cal })); cp.position.set(0.5, 3.15, -2.77); home.add(cp);
  // 墙上的相框: 年轻时的儿子
  const ph = textTex(180, 220, (g) => { g.fillStyle = '#7a5038'; g.fillRect(0, 0, 180, 220); g.fillStyle = '#e8dcc4'; g.fillRect(14, 14, 152, 192);
    g.fillStyle = '#b8434e'; g.fillRect(44, 130, 92, 76); g.fillStyle = '#f1c7a8'; g.fillRect(58, 62, 64, 66); g.fillStyle = '#2b2228'; g.fillRect(54, 52, 72, 20);
    g.fillStyle = '#2b2228'; g.fillRect(72, 86, 8, 10); g.fillRect(100, 86, 8, 10); g.strokeStyle = '#c0504a'; g.lineWidth = 4; g.beginPath(); g.arc(90, 106, 9, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); });
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ map: ph })); pp.position.set(1.35, 3.0, -2.77); home.add(pp);
  // 饭桌 + 一盘饺子 + 醋碟 + 筷子
  const top = box(2.0, 0.1, 1.2, '#b9835c', 0.03); top.position.set(0.3, 1.0, -1.2); home.add(top);
  for (const [x, z] of [[-0.6, -1.7], [1.2, -1.7], [-0.6, -0.7], [1.2, -0.7]]) { const l = box(0.08, 0.95, 0.08, '#94623f', 0.02); l.position.set(x, 0.48, z); home.add(l); }
  const plate = mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.04, 24), std('#ffffff')); plate.position.set(0.55, 1.07, -1.25); home.add(plate);
  home.userData.plate = plate;
  const vin = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.03, 16), std('#ffffff')); vin.position.set(1.0, 1.065, -1.0); home.add(vin);
  const vin2 = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16), std('#5a2a1a')); vin2.position.set(1.0, 1.08, -1.0); home.add(vin2);
  const chair = box(0.55, 0.08, 0.55, '#a8724f', 0.03); chair.position.set(-0.75, 0.46, -1.2); home.add(chair);
  const chairB = box(0.08, 0.7, 0.55, '#a8724f', 0.03); chairB.position.set(-1.02, 0.85, -1.2); home.add(chairB);
  // 锅 + 热气 (灶台在右边)
  const stove = box(1.2, 0.95, 0.7, '#e8e0d4', 0.04); stove.position.set(2.6, 0.48, -2.3); home.add(stove);
  const pot = mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.3, 20), std('#9aa6b8', { metalness: 0.4, roughness: 0.4 })); pot.position.set(2.5, 1.1, -2.3); home.add(pot);
}

// ------------------------------------------------------------------ 场景 3: 雪天的路 (小平房 + 路灯 + 路尽头的医院)
const road = new THREE.Group(); scene.add(road);
{
  const sn = mesh(new THREE.PlaneGeometry(50, 16), std('#eef1fb'), false, true); sn.rotation.x = -Math.PI / 2; road.add(sn);
  const path = mesh(new THREE.PlaneGeometry(50, 1.8), std('#cfcbdc'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.005, 0.2); road.add(path);
  const r = rng(8);
  for (let i = 0; i < 6; i++) {
    const x = -2 + i * 4, hh = 2.2 + r() * 1.2;
    const hs = box(3.0, hh, 2.0, ['#f2c6b0', '#cfe0f2', '#f6dca0', '#d9c8ee'][i % 4], 0.04); hs.position.set(x, hh / 2, -3.2); road.add(hs);
    const rf = box(3.3, 0.3, 2.3, '#ffffff', 0.08); rf.position.set(x, hh + 0.15, -3.2); road.add(rf);
    const wn = mesh(new THREE.PlaneGeometry(0.7, 0.6), glow(r() < 0.7 ? '#ffe0a0' : '#8a8ab0')); wn.position.set(x - 0.5, hh * 0.55, -2.19); road.add(wn);
    const dr = box(0.6, 1.3, 0.05, '#8f5a40', 0.02); dr.position.set(x + 0.7, 0.65, -2.18); road.add(dr);
  }
  // 路尽头: 医院 (白楼 + 红十字 + 招牌)
  const hosp = box(6.0, 6.5, 3.0, '#f4f6fb', 0.05); hosp.position.set(-7.5, 3.25, -3.6); road.add(hosp);
  for (let y = 0; y < 4; y++) for (let k = 0; k < 4; k++) { const w_ = mesh(new THREE.PlaneGeometry(0.8, 0.7), glow('#bcd4f0')); w_.position.set(-9.6 + k * 1.4, 1.6 + y * 1.3, -2.09); road.add(w_); }
  const crossM = glow('#e8333f');
  for (const [w, h] of [[0.9, 0.3], [0.3, 0.9]]) { const c = mesh(new THREE.PlaneGeometry(w, h), crossM); c.position.set(-7.5, 7.0, -2.08); road.add(c); }
  const signT = textTex(512, 96, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#d0283e'; g.font = 'bold 64px "WenQuanYi Zen Hei"'; g.fillText('人 民 医 院', 256, 52); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.64), new THREE.MeshStandardMaterial({ map: signT, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: 0.4 })); sg.position.set(-7.5, 6.2, -2.08); road.add(sg);
  const gate = box(1.8, 2.2, 0.1, '#bcd4f0', 0.02); gate.position.set(-6.6, 1.1, -2.06); road.add(gate);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(-4 + i * 4.2, 0, 1.3); road.add(g);
    const pole = box(0.1, 3.6, 0.1, '#5a5a70', 0.02); pole.position.y = 1.8; g.add(pole);
    const arm = box(0.6, 0.07, 0.07, '#5a5a70', 0.02); arm.position.set(-0.25, 3.55, 0); g.add(arm);
    const hd = box(0.3, 0.12, 0.2, '#5a5a70', 0.02); hd.position.set(-0.5, 3.48, 0); g.add(hd);
  }
  // 路边的树 (光秃秃的, 枝上积雪)
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-3 + i * 3.6, 0, -1.6); road.add(g);
    const tr = box(0.16, 2.0, 0.16, '#8a6a58', 0.03); tr.position.y = 1.0; g.add(tr);
    for (const [a, y] of [[0.7, 1.6], [-0.6, 1.9], [0.4, 2.2]]) { const b = box(0.07, 0.8, 0.07, '#8a6a58', 0.02); b.position.set(Math.sin(a) * 0.3, y, 0); b.rotation.z = -a; g.add(b); const s_ = box(0.12, 0.05, 0.1, '#ffffff', 0.02); s_.position.set(Math.sin(a) * 0.5, y + 0.3, 0); g.add(s_); }
    const cap = box(0.24, 0.07, 0.24, '#ffffff', 0.03); cap.position.y = 2.02; g.add(cap); }
}

// ------------------------------------------------------------------ 场景 4: 回忆里的老房子 (台灯 + 藤椅 + 摇篮)
const oldHome = new THREE.Group(); scene.add(oldHome);
let cradle;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), std('#ffffff', { map: plankTex('#c08a62') }), false, true); fl.rotation.x = -Math.PI / 2; oldHome.add(fl);
  const up = mesh(new THREE.PlaneGeometry(14, 4.6), std('#f2e4c8'), false, true); up.position.set(0, 3.9, -2.8); oldHome.add(up);
  const low = mesh(new THREE.PlaneGeometry(14, 1.6), std('#8fb89c'), false, true); low.position.set(0, 0.8, -2.79); oldHome.add(low);
  const lw = mesh(new THREE.PlaneGeometry(10, 7), std('#eadcbc'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.6, 3.5, 1.5); oldHome.add(lw);
  const win = mesh(new THREE.PlaneGeometry(1.4, 1.2), glow('#2d3570')); win.position.set(2.2, 3.0, -2.78); oldHome.add(win);
  for (const [w, h, x, y] of [[1.6, 0.1, 2.2, 3.65], [1.6, 0.1, 2.2, 2.35], [0.1, 1.4, 1.45, 3.0], [0.1, 1.4, 2.95, 3.0], [0.06, 1.2, 2.2, 3.0]]) { const f = box(w, h, 0.1, '#7a9c84', 0.02); f.position.set(x, y, -2.74); oldHome.add(f); }
  const cal = textTex(160, 120, (g) => { g.fillStyle = '#d0283e'; g.fillRect(0, 0, 160, 120); g.fillStyle = '#ffd24a'; g.font = 'bold 60px "WenQuanYi Zen Hei"'; g.fillText('福', 80, 64); });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshStandardMaterial({ map: cal })); cp.rotation.z = Math.PI / 4; cp.position.set(-0.6, 3.3, -2.77); oldHome.add(cp);
  const chest = box(1.6, 1.0, 0.6, '#9a5e3c', 0.04); chest.position.set(-1.9, 0.5, -2.35); oldHome.add(chest);
  const radio = box(0.5, 0.3, 0.22, '#6a4a3a', 0.03); radio.position.set(-2.2, 1.15, -2.35); oldHome.add(radio);
  // 落地台灯 (暖黄)
  const pole = box(0.05, 2.0, 0.05, '#6a4a3a', 0.01); pole.position.set(0.4, 1.0, -1.9); oldHome.add(pole);
  const shade = mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.32, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe8b8', emissive: '#ffcc80', emissiveIntensity: 0.9, side: THREE.DoubleSide })); shade.position.set(0.4, 2.1, -1.9); oldHome.add(shade);
  const chair = box(0.62, 0.1, 0.62, '#c9a06a', 0.04); chair.position.set(-0.55, 0.46, -1.2); oldHome.add(chair);
  const chairB = box(0.62, 0.8, 0.1, '#c9a06a', 0.04); chairB.position.set(-0.55, 0.9, -1.5); oldHome.add(chairB);
  // 摇篮 (木头 + 碎花小被子)
  cradle = new THREE.Group(); cradle.position.set(0.55, 0, -1.0); oldHome.add(cradle);
  const cb = box(1.0, 0.36, 0.6, '#d7a878', 0.05); cb.position.y = 0.62; cradle.add(cb);
  for (const sx of [-1, 1]) { const end = box(0.06, 0.6, 0.6, '#c08a5a', 0.03); end.position.set(sx * 0.5, 0.78, 0); cradle.add(end); }
  for (const sx of [-1, 1]) { const rk = box(1.2, 0.06, 0.08, '#a8724f', 0.02); rk.position.set(0, 0.36, sx * 0.25); cradle.add(rk); }
  const quilt = box(0.8, 0.08, 0.5, '#f4a6b8', 0.03); quilt.position.set(0.12, 0.84, 0); cradle.add(quilt);
}

// ------------------------------------------------------------------ 结尾: 粉色小台子
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 道具
function makeDumpling() {   // 元宝形饺子: 鼓鼓的肚子 + 一道捏起来的花边
  const g = new THREE.Group(), dough = std('#fbf4e6', { roughness: 0.9 });
  const b = mesh(new THREE.SphereGeometry(0.07, 14, 10), dough); b.scale.set(1.2, 0.55, 0.75); g.add(b);
  const crest = box(0.15, 0.035, 0.03, dough, 0.012); crest.position.set(0, 0.03, 0); g.add(crest);
  for (const sx of [-1, 1]) { const c = mesh(new THREE.SphereGeometry(0.03, 8, 6), dough); c.position.set(sx * 0.085, 0, 0.02); g.add(c); }
  return g;
}
const plateDumps = new THREE.Group(); scene.add(plateDumps);
{ let k = 0; for (let ring = 0; ring < 2; ring++) { const n = ring ? 9 : 4; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ring * 0.3, rr = ring ? 0.22 : 0.08; const d = makeDumpling(); d.position.set(Math.cos(a) * rr, 0.04 + ring * 0.0, Math.sin(a) * rr); d.rotation.y = -a + Math.PI / 2; plateDumps.add(d); k++; } } }
const lunchbox = new THREE.Group(); scene.add(lunchbox);   // 铝饭盒 (提手 + 盖子), 里面一排饺子
let lunchLid; const lunchDumps = [];
{
  const al = std('#cfd6e0', { metalness: 0.55, roughness: 0.35 });
  const b = box(0.44, 0.15, 0.28, al, 0.04); b.position.y = 0.075; lunchbox.add(b);
  const inner = box(0.4, 0.02, 0.24, std('#e8edf3'), 0.01); inner.position.y = 0.14; lunchbox.add(inner);
  for (let i = 0; i < 6; i++) { const d = makeDumpling(); d.scale.setScalar(0.72); d.rotation.y = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); d.position.set(-0.13 + (i % 3) * 0.13, 0.165, i < 3 ? -0.055 : 0.055); lunchbox.add(d); lunchDumps.push(d); }
  lunchLid = new THREE.Group(); lunchLid.position.set(0, 0.15, -0.14); lunchbox.add(lunchLid);
  const lid = box(0.45, 0.04, 0.29, al, 0.02); lid.position.set(0, 0.02, 0.145); lunchLid.add(lid);
  const hd = box(0.24, 0.02, 0.02, std('#9aa4b2', { metalness: 0.6, roughness: 0.3 }), 0.008); hd.position.set(0, 0.06, 0.145); lunchLid.add(hd);
  for (const sx of [-1, 1]) { const p = box(0.02, 0.05, 0.02, std('#9aa4b2'), 0.005); p.position.set(sx * 0.12, 0.035, 0.145); lunchLid.add(p); }
  lunchbox.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const cane = new THREE.Group(); scene.add(cane);   // 拐棍: 手柄在 (0,0,0), 往下 1.0
{ const wood = std('#8a5a3a'); const s = box(0.05, 1.0, 0.05, wood, 0.015); s.position.y = -0.5; cane.add(s);
  const h = box(0.16, 0.05, 0.06, wood, 0.02); h.position.set(0.05, 0.0, 0); cane.add(h);
  const tip = box(0.07, 0.05, 0.07, '#2b2228', 0.015); tip.position.y = -1.0; cane.add(tip); cane.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
const knitM = std('#ffffff', { map: patTex('knit', '#b8434e', ['#d86a72', 'rgba(70,10,20,0.18)']) });
const sweaterFold = box(0.48, 0.14, 0.36, knitM, 0.05); scene.add(sweaterFold);              // 叠好的旧毛衣
const sweaterSpread = new THREE.Group(); scene.add(sweaterSpread);                            // 摊开盖在身上的毛衣 (身子 + 两只袖子)
{ const b = box(1.0, 0.07, 0.9, knitM, 0.03); sweaterSpread.add(b);
  for (const sx of [-1, 1]) { const sl = box(0.34, 0.06, 0.75, knitM, 0.03); sl.position.set(sx * 0.62, -0.02, 0.15); sl.rotation.y = sx * 0.25; sweaterSpread.add(sl); }
  const col = box(0.4, 0.08, 0.1, std('#963440'), 0.02); col.position.set(0, 0.01, -0.42); sweaterSpread.add(col); }
const knitting = new THREE.Group(); scene.add(knitting);                                       // 织了一半的毛衣 + 两根毛衣针 + 毛线团
let yarnBall;
{ const half = box(0.4, 0.04, 0.28, knitM, 0.02); knitting.add(half);
  for (const sx of [-1, 1]) { const n = box(0.012, 0.012, 0.42, std('#e8e0d0'), 0.004); n.position.set(sx * 0.1, 0.03, -0.1); n.rotation.y = sx * 0.4; knitting.add(n); }
  yarnBall = mesh(new THREE.SphereGeometry(0.12, 14, 10), std('#b8434e')); scene.add(yarnBall); }
function makeBaby() {   // 襁褓里的小男孩 (天蓝色小被子)
  const g = new THREE.Group();
  const sw = box(0.5, 0.26, 0.3, '#bfe0f7', 0.12); g.add(sw);
  const fold = box(0.2, 0.28, 0.32, '#a8d2f2', 0.1); fold.position.x = 0.12; g.add(fold);
  const hd = box(0.24, 0.22, 0.24, '#f9d6c0', 0.08); hd.position.set(-0.3, 0.03, 0); g.add(hd);
  const hat = box(0.2, 0.12, 0.26, '#ffffff', 0.06); hat.position.set(-0.4, 0.05, 0); g.add(hat);
  const fT = canvasTex(128, 128, (c) => {
    c.strokeStyle = '#3a2230'; c.lineWidth = 7; c.lineCap = 'round';
    for (const x of [40, 88]) { c.beginPath(); c.arc(x, 56, 12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    c.fillStyle = 'rgba(246,128,150,0.7)'; for (const x of [28, 100]) { c.beginPath(); c.ellipse(x, 80, 14, 8, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#d2556f'; c.lineWidth = 5; c.beginPath(); c.arc(64, 86, 8, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshStandardMaterial({ map: fT, transparent: true })); face.position.set(-0.3, 0.03, 0.125); g.add(face);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const baby = makeBaby(); scene.add(baby);
const phoneM = box(0.08, 0.16, 0.02, '#2a2232', 0.01); scene.add(phoneM);

// ------------------------------------------------------------------ 角色
const asP = (g, sc) => { const u = g.update; g.update = (t, o = {}) => { g.root.visible = true; u(t, { s: sc, ...o }); }; g.sc = sc; return g; };
const gma = asP(makeGirl('N85'), 0.84);       // 85 岁的她 (满头白发, 背有点驼)
const ymom = asP(makeGirl('N30'), 0.9);       // 年轻时的她
const son = asP(makeGirl('S58'), 0.95);       // 58 岁的儿子 (病号服)
const yson = asP(makeGirl('S25'), 0.95);      // 二十多岁的他, 穿着妈妈织的毛衣
const kidSon = asP(makeGirl('S6'), 0.56);     // 结尾: 小时候的他
const wife = makePerson({ coat: '#8fa8d6', coatDk: '#6f88b6', skirt: '#5a6a9a', hair: '#3a2a2e', hairHi: '#4a3a3e', bow: '#8fa8d6' });   // 儿媳
const doctor = makePerson({ male: true, coat: '#ffffff', coatDk: '#8fd6c8' });
{ const st = box(0.22, 0.06, 0.06, '#3a3a50', 0.02); st.position.set(0.18, 0.86, 0.25); doctor.upper.add(st); }
const people = [gma, ymom, son, yson, kidSon, wife, doctor];
people.forEach(p => scene.add(p.root));
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const motes = makeSparkles(70, [12, 6, 10], '#fff1d6', 0.55, 7, 0.08); scene.add(motes);
const snow = makeSparkles(380, [30, 9, 14], '#ffffff', 0.85, 13, -0.5); scene.add(snow);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const steam = makeSparkles(40, [0.5, 1.2, 0.4], '#ffffff', 0.9, 21, 0.35); scene.add(steam);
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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; if (size < 3) return; y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - size * 0.4, y + h / 2 - 2); ctx.lineTo(x + size * 0.1, y + h / 2 + size * 0.6); ctx.lineTo(x + size * 0.4, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawCaptions(sc, lt) {
  for (const [t0, t1, lines, en, gap = 0.5] of sc.caps) {
    if (lt < t0 || lt > t1) continue;
    const outA = 1 - smooth((lt - (t1 - 0.35)) / 0.35);
    const y0 = 1500 - (lines.length - 1) * 42;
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
function drawClock(h, m) {
  const g = clockTex.userData.g; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#3a3f6e'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#3a3f6e'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(64 + 50 * Math.cos(a) - 2, 64 + 50 * Math.sin(a) - 2, 5, 5); }
  g.lineCap = 'round'; const hA = -Math.PI / 2 + 2 * Math.PI * ((h % 12) + m / 60) / 12, mA = -Math.PI / 2 + 2 * Math.PI * m / 60;
  g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 30 * Math.cos(hA), 64 + 30 * Math.sin(hA)); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 46 * Math.cos(mA), 64 + 46 * Math.sin(mA)); g.stroke(); clockTex.needsUpdate = true;
}
// ------------------------------------------------------------------ 每段场景
let labels = [], shake = 0;
const L = fn => labels.push(fn);
const at = (lt, a, b) => smooth((lt - a) / (b - a));
const wp = new THREE.Vector3();
const handPos = (p, idx) => { p.root.updateMatrixWorld(true); if (idx !== 'both') { p.hands[idx].getWorldPosition(wp); return wp.clone(); }
  p.hands[0].getWorldPosition(wp); const a = wp.clone(); p.hands[1].getWorldPosition(wp); return a.add(wp).multiplyScalar(0.5); };
const say = (p, text, t0, t1, lt, o = {}) => L(() => { if (lt < t0 || lt > t1) return; const [x, y] = proj(p.headG, [0, o.up ?? 1.25, 0]);
  ctx.globalAlpha = 1 - smooth((lt - t1 + 0.3) / 0.3); bubble(text, clamp(x + (o.dx || 0), 220, 860), y + (o.dy || 0), o.size || 38, lt - t0, o.bg, o.fg); ctx.globalAlpha = 1; });
const tag = (obj, off, text, t0, lt, o = {}) => L(() => { if (lt < t0 || (o.t1 && lt > o.t1)) return; const [x, y] = proj(obj, off);
  ctx.globalAlpha = o.t1 ? 1 - smooth((lt - o.t1 + 0.3) / 0.3) : 1; pill(text, clamp(x + (o.dx || 0), 200, 880), y + (o.dy || 0), o.size || 32, o.bg || 'rgba(66,38,63,0.85)', o.fg || '#fff', lt - t0); ctx.globalAlpha = 1; });
// 哼歌的小音符: 从头边上飘起来
const notes = (p, lt, t0, t1, k = 1) => L(() => { if (lt < t0 || lt > t1) return; const [x, y] = proj(p.headG, [0, 0.9, 0.2]);
  for (let i = 0; i < 4; i++) { const u = ((lt - t0) * 0.35 + i / 4) % 1; const a = Math.sin(Math.PI * u) * k * (1 - smooth((lt - t1 + 0.6) / 0.6));
    ctx.globalAlpha = a; txt(i % 2 ? '♪' : '♫', x + 60 + 50 * Math.sin(u * 5 + i) + i * 14, y - u * 260, 46 + 8 * (i % 2), '#fff4d6', '#a2285e', 7); }
  ctx.globalAlpha = 1; });

function nightLook(level = 1) {
  hemi.color.set('#8d8fe0'); hemi.groundColor.set('#5a4a7a'); hemi.intensity = 1.05 * level;
  sun.color.set('#b9c6ff'); sun.intensity = 0.9 * level; sun.position.set(2, 8, -6);
  setSky('#1d2458', '#5b4f9a'); G.uWarm.value = -0.5;
}
function winterDay() {   // 阴天的雪: 偏冷但不暗
  hemi.color.set('#eef2ff'); hemi.groundColor.set('#c4b8d0'); hemi.intensity = 1.45;
  sun.color.set('#f4f0ff'); sun.intensity = 1.6; sun.position.set(4, 9, 6); setSky('#a9bde0', '#e6ecf7'); G.uWarm.value = -0.15;
}
function dayLook() {
  hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5;
  sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(4, 9, 6); setSky('#79b6f0', '#cfe6fb'); G.uWarm.value = 0.5;
}

function setup(sc, lt, gt) {
  const name = sc.n, dur = sc.d;
  for (const g of [ward, home, road, oldHome, stage, snow, petals, steam, tearDrop, baby, phoneM, plateDumps, lunchbox, cane, sweaterFold, sweaterSpread, knitting, yarnBall]) g.visible = false;
  people.forEach(p => { p.root.visible = false; p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); });
  hearts.forEach(h => h.visible = false);
  lights.forEach(l => { l.intensity = 0; l.distance = 6; });
  bokeh.enabled = false; camera.fov = 30; G.uVig.value = 0.4; G.uLift.value = 0; G.uSepia.value = sc.memory ? 0.7 : 0; bloom.strength = 0.25;
  sun.target.position.set(0, 0, 0); motes.visible = true; shake = 0;
  wardDoor.rotation.y = 0; lunchLid.rotation.x = 0; lunchDumps.forEach(d => d.visible = true); ward.userData.shade.material.emissiveIntensity = 0;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const dof = (focus, ap = 0.006, mb = 0.014) => { bokeh.enabled = true; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = ap * 0.6; bokeh.uniforms.maxblur.value = mb * 0.5; };   // 背景虚化减半, 画面更清楚

  // 病房: 'day' 下午的雪光 / 'dusk' 黄昏, 床头小台灯亮着
  const wardOn = (mode = 'day', hr = 72, amp = 1, rate = hr) => {
    ward.visible = true;
    if (mode === 'day') { winterDay(); G.uWarm.value = 0.05; }
    else { nightLook(0.95); hemi.color.set('#a89ad8'); setSky('#3a3a78', '#c28aa0'); G.uWarm.value = 0.3;
      lampL.color.set('#ffc983'); lampL.position.set(-0.6, 1.7, -2.1); lampL.intensity = 7; lampL.distance = 5.5; ward.userData.shade.material.emissiveIntensity = 1.0; }
    drawCity(wardWinTex.userData.g, gt, mode === 'day' ? 'winter' : 'dusk'); wardWinTex.needsUpdate = true;
    winL.color.set(mode === 'day' ? '#e6eeff' : '#ffb98a'); winL.position.set(3.0, 3.0, -1.6); winL.intensity = mode === 'day' ? 5 : 3; winL.distance = 7;
    ceilL.color.set('#fff6ea'); ceilL.position.set(0.5, 4.6, 0.5); ceilL.intensity = mode === 'day' ? 4 : 0; ceilL.distance = 9;
    drawMonitor(gt, rate, amp, hr);
  };
  // 儿子半躺在病床上 (靠着摇起来的床背)
  const sonBed = (o = {}) => {
    son.root.position.set(o.x ?? 0.62, 0.86, o.z ?? -1.25); son.root.rotation.set(0, o.ry ?? 0, 0);
    son.update(o.t ?? lt, { keepPos: true, sitFloor: 1, lean: o.lean ?? -0.62, leanZ: o.leanZ ?? 0, mood: o.mood || 'tired', tears: o.tears || 0, red: o.red || 0, sob: o.sob || 0, noBlink: o.noBlink,
      armLX: o.armLX ?? 0.35, armRX: o.armRX ?? 0.35, armLZ: o.armLZ ?? -0.12, armRZ: o.armRZ ?? 0.12,
      headYaw: o.yaw ?? 0, tilt: o.tilt ?? 0, headPitch: o.pitch ?? 0.45, look: o.look ?? 0, lookY: o.lookY ?? 0.2 });
  };
  // 老太太坐在床沿, 让儿子靠在自己怀里, 一只手搂着, 一只手轻轻拍背
  const HOLD = window.HOLD || {};
  const cradleHold = (o = {}) => {
    const pat = Math.max(0, Math.sin(lt * (o.patHz ?? 3.4))) * (o.pat ?? 1);
    gma.root.position.set(HOLD.gx ?? -0.32, HOLD.gy ?? -0.09, HOLD.gz ?? -1.45); gma.root.rotation.set(0, HOLD.gry ?? 0.25, 0);
    gma.update(lt, { keepPos: true, sit: 1, mood: o.mood || 'hum', tears: o.tears ?? 0.6, red: o.red ?? 0.6, noBlink: true, lean: HOLD.glean ?? 0.12,
      armL: HOLD.armL || [-0.75, -0.6, -0.3], armR: HOLD.armR ? [HOLD.armR[0] - 0.18 * pat, HOLD.armR[1], HOLD.armR[2]] : [-1.55 - 0.15 * pat, 0.95, -1.2], headPitch: HOLD.gpitch ?? 0.15, headYaw: HOLD.gyaw ?? 0.25, headTilt: HOLD.gtilt ?? -0.28, look: 0.5, lookY: 0.6 });
    sonBed({ x: HOLD.sx ?? 0.9, z: HOLD.sz ?? -1.55, ry: HOLD.sry ?? 0, lean: HOLD.slean ?? -0.35, leanZ: HOLD.sleanZ ?? 0.45, mood: o.sonMood || 'sleep', tears: o.sonTears ?? 0.35, red: 0.3, yaw: HOLD.syaw ?? 0.05, tilt: HOLD.stilt ?? 0.3, pitch: 0.45, noBlink: true,
      armLX: 0.25, armLZ: -0.05, armRX: 0.3, armRZ: 0.1 });
  };

  switch (name) {
    case 'hook': {   // 冷开场: 先看到结局的那个拥抱 + 心电监护一下一下地跳
      wardOn('dusk', 58, 0.75, 54); snow.visible = false;
      cradleHold({ pat: 1 });
      notes(gma, lt, 0.6, 4.5, 0.8);
      const k = at(lt, 0, 4.5);
      camPos = [lerp(1.7, 1.5, k), 2.2, lerp(3.2, 2.8, k)]; camTgt = [0.0, 1.95, -1.35]; camera.fov = 34; dof(4.2, 0.004, 0.012);
      break;
    }
    case 'home': {   // 冬至. 饺子包好了一桌, 她把热乎的饺子一个一个装进饭盒
      home.visible = true; winterDay(); G.uWarm.value = 0.35; snow.visible = false;
      warmL.color.set('#ffcf8a'); warmL.position.set(0.4, 3.4, 0.2); warmL.intensity = 7; warmL.distance = 8;
      drawCity(homeWinTex.userData.g, gt, 'winter'); homeWinTex.needsUpdate = true;
      plateDumps.visible = true; plateDumps.position.set(0.55, 1.09, -1.25);
      steam.visible = true; steam.position.set(2.5, 1.2, -2.3);
      gma.root.position.set(-0.75, 0, -1.2); gma.root.rotation.y = 1.0;
      const pick = Math.max(0, Math.sin(lt * 2.2));
      gma.update(lt, { sit: 1, mood: lt < 3.6 ? 'smile' : 'sad', lean: 0.12, headPitch: 0.08, headYaw: 0.15, look: 0.2, lookY: 0.7,
        armL: [-0.9, 0.2, -0.9], armR: [-1.0 - 0.2 * pick, 0.35, -0.7 + 0.2 * pick] });
      lunchbox.visible = true; lunchbox.position.set(0.05, 1.05, -1.15); lunchbox.rotation.y = 0.1;
      lunchLid.rotation.x = -1.9;
      lunchDumps.forEach((d, i) => d.visible = i < 2 + Math.floor(lt / 1.4));
      tag(plateDumps, [0, 0.2, 0], '冬至 · 饺子包好了', 1.0, lt, { dy: -120, size: 32, bg: 'rgba(208,40,62,0.88)' });
      const k = at(lt, 0, dur);
      if (lt < 3.6) { camPos = [lerp(2.6, 2.3, k), 2.9, lerp(4.4, 4.0, k)]; camTgt = [0.1, 1.7, -1.4]; camera.fov = 40; }
      else { camPos = [0.35, 1.75, 0.2]; camTgt = [0.05, 1.15, -1.15]; camera.fov = 32; dof(1.6, 0.008, 0.014); }   // 饭盒特写
      break;
    }
    case 'doctor': {   // 病房里: 儿子闭着眼躺着, 医生对儿媳摇了摇头
      wardOn('day', 64, 0.85, 60);
      sonBed({ mood: 'sleep', noBlink: true, yaw: 0.05 });
      wife.root.position.set(-0.85, 0, -0.6); wife.root.rotation.y = 0.9;
      wife.update(lt, { mood: lt < 3.6 ? 'sad' : 'cry', tears: lt < 3.6 ? 0.3 : 1, red: 0.7, sob: lt > 3.8 ? 0.6 : 0, armL: lt > 3.8 ? POSE.cover : POSE.idle, armR: lt > 3.8 ? POSE.cover : [-0.5, 0.4, -1.0], headPitch: 0.15, look: 0.5 });
      doctor.root.position.set(-1.7, 0, 0.2); doctor.root.rotation.y = 0.7;
      doctor.update(lt, { mood: 'sad', armL: POSE.idle, armR: [-0.9, 0.3, -1.2], headPitch: 0.15, headYaw: 0.25 * Math.sin(lt * 5) * at(lt, 3.6, 4.0) * (1 - at(lt, 5.4, 5.8)), look: 0.6 });
      say(doctor, '就这一两天的事了……', 3.6, 6.8, lt, { size: 34, dx: -30 });
      tag(son.headG, [0, 1.0, 0], '醒不过来了', 1.0, lt, { t1: 3.5, size: 30 });
      if (lt < 3.5) { camPos = [2.3, 2.9, 2.9]; camTgt = [0.4, 1.9, -1.6]; camera.fov = 34; dof(4.0, 0.004, 0.012); }
      else { camPos = [0.9, 2.5, 3.6]; camTgt = [-1.2, 2.1, -0.2]; camera.fov = 36; dof(4.0, 0.005, 0.012); }
      break;
    }
    case 'walk': {   // 雪地里, 她拄着拐, 拎着饭盒, 一步一步往医院挪
      road.visible = true; snow.visible = true; winterDay(); setSky('#9fb2d8', '#e2e8f4'); G.uWarm.value = 0.0;
      const x = lerp(9, 1.5, lt / dur) - (lt > 5.2 ? 0 : 0);
      const stepT = lt * 2.6, step = Math.sin(stepT);
      gma.root.position.set(x, 0, 0.35); gma.root.rotation.y = -Math.PI / 2;
      gma.update(stepT * 0.38, { mood: 'sad', tears: 0.2, red: 0.4, walk: 1, walkHz: 2.6 / 0.38, walkAmp: 0.18, lean: 0.28, headPitch: -0.12, look: 0, lookY: 0,
        armR: [-0.55 + 0.1 * step, 0.12, -0.5], armL: [0.05, 0.15, -0.15] });
      cane.visible = true; { const h = handPos(gma, 1); cane.position.copy(h); cane.rotation.set(0, -Math.PI / 2, -0.12 - 0.1 * step); }
      lunchbox.visible = true; { const h = handPos(gma, 0); lunchbox.position.copy(h).add(new THREE.Vector3(0, -0.28, 0)); lunchbox.rotation.set(0.05 * step, -Math.PI / 2, 0.06 * Math.sin(stepT * 0.5)); lunchLid.rotation.x = 0; }
      tag(gma.headG, [0, 1.15, 0], '85岁 · 耳背 · 腿脚不好', 0.8, lt, { size: 30, t1: 4.4, bg: 'rgba(181,80,106,0.9)' });
      tag(lunchbox, [0, 0.3, 0], '一饭盒饺子', 5.0, lt, { size: 30, dy: 40 });
      L(() => { if (lt < 6.6) return; const [px, py] = proj(gma.root); pill('一步一步', clamp(px, 260, 820), py + 70, 32, 'rgba(66,38,63,0.85)', '#fff', lt - 6.8); });
      if (lt < 4.4) { const p = cane.position; camPos = [p.x - 1.6, 0.55, 2.6]; camTgt = [p.x - 0.1, 0.45, 0.35]; camera.fov = 34; dof(2.6, 0.008, 0.016); }   // 拐棍和脚的低机位
      else { camPos = [x - 2.2, 2.3, 6.6]; camTgt = [x - 0.6, 1.5, 0.3]; camera.fov = 40; }
      break;
    }
    case 'tough': {   // 儿子醒着, 儿媳在床边哭, 他反过来拍拍她的手, 一滴泪都没掉
      wardOn('day', 70, 0.9, 66);
      sonBed({ mood: 'tired', yaw: -0.35, look: -0.7, lookY: 0.4, armLX: -0.75, armLZ: -0.35 + 0.05 * Math.sin(lt * 4) });
      wife.root.position.set(-0.85, 0, -0.9); wife.root.rotation.y = 1.25;
      wife.update(lt, { sit: 1, mood: 'cry', tears: 1, red: 1, sob: 0.8, armL: POSE.wipe, armR: [-1.2, 0.2, -0.4], headPitch: 0.25, lean: 0.15, look: 0.3 });
      tag(son.headG, [0.3, 1.1, 0], '一滴泪都没掉', 2.8, lt, { size: 32, bg: 'rgba(74,122,184,0.92)', dx: 60 });
      say(son, '没事，别哭。', 1.0, 4.2, lt, { size: 32, dx: 120, up: 1.0 });
      const k = at(lt, 0, dur);
      camPos = [lerp(2.6, 2.3, k), 2.6, lerp(3.4, 3.0, k)]; camTgt = [-0.15, 1.7, -1.2]; camera.fov = 40; dof(4.2, 0.004, 0.012);
      break;
    }
    case 'enter': {   // 门开了. 白发的她拄着拐站在门口: “石头, 妈来了。” 他的眼泪一下子就下来了
      wardOn('day', lt < 4 ? 70 : 88, 1, lt < 4 ? 66 : 84);
      const open = at(lt, 0.3, 1.2), walk = at(lt, 4.2, 8.0);
      wardDoor.rotation.y = 1.6 * open;
      doorL.color.set('#eef4ff'); doorL.position.set(-2.5, 1.8, -2.2); doorL.intensity = 4 * open; doorL.distance = 4;
      const gx = lerp(-2.5, -1.4, walk), gz = lerp(-2.4, -1.2, walk);
      gma.root.position.set(gx, 0, gz); gma.root.rotation.y = lerp(0.3, 1.1, walk);
      const stepT = lt * 2.4;
      gma.update(lt, { mood: lt < 3.4 ? 'sad' : 'cry', tears: lt < 2 ? 0.3 : 0.8, red: 0.6, walk: walk > 0 && walk < 1 ? 1 : 0, walkHz: 2.4, walkAmp: 0.16, lean: 0.25,
        armR: [-0.55, 0.12, -0.5], armL: [0.05, 0.15, -0.15], headPitch: 0.05, headYaw: 0.2, look: 0.7 });
      cane.visible = true; { const h = handPos(gma, 1); cane.position.copy(h); cane.rotation.set(0, gma.root.rotation.y, -0.1); }
      lunchbox.visible = true; { const h = handPos(gma, 0); lunchbox.position.copy(h).add(new THREE.Vector3(0, -0.28, 0)); lunchbox.rotation.set(0, gma.root.rotation.y, 0); }
      const cry = at(lt, 5.6, 7.4);
      sonBed({ mood: lt < 5.4 ? 'tired' : 'sad', tears: cry, red: 0.3 + 0.6 * cry, sob: 0.4 * cry, yaw: lt < 1.0 ? 0 : -0.55, look: lt < 1.0 ? 0 : -0.9, lookY: 0.1, noBlink: lt > 3.4,
        armLX: -0.4 - 0.5 * at(lt, 6.0, 7.5), armLZ: -0.3 });
      wife.root.position.set(lerp(-0.85, -1.9, at(lt, 1.0, 2.6)), 0, lerp(-0.9, 0.5, at(lt, 1.0, 2.6))); wife.root.rotation.y = lerp(1.25, -0.6, at(lt, 1.0, 2.0));
      wife.update(lt, { sit: 1 - at(lt, 0.8, 1.3), mood: 'cry', tears: 0.8, red: 0.8, walk: lt > 1.0 && lt < 2.6 ? 1 : 0, armL: POSE.idle, armR: POSE.cover, headPitch: 0.1, look: -0.5 });
      say(gma, '石头，妈来了。', 3.4, 6.4, lt, { size: 46, dy: -10 });
      if (lt < 3.3) { camPos = [0.9, 2.2, 3.6]; camTgt = [-2.4, 1.6, -2.3]; camera.fov = 38; dof(5.0, 0.004, 0.012); }   // 越过病床看门口
      else if (lt < 5.6) { const h = gma.headG; h.updateMatrixWorld(true); h.getWorldPosition(wp); camPos = [wp.x + 1.6, wp.y + 0.15, wp.z + 2.4]; camTgt = [wp.x, wp.y + 0.25, wp.z]; camera.fov = 32; dof(2.9, 0.008, 0.016); }
      else { son.headG.updateMatrixWorld(true); son.headG.getWorldPosition(wp); camPos = [wp.x + 0.5, wp.y + 0.55, wp.z + 3.0]; camTgt = [wp.x - 0.1, wp.y + 0.2, wp.z]; camera.fov = 30; dof(3.0, 0.008, 0.016); }   // 他的脸: 眼泪下来
      break;
    }
    case 'hands': {   // 她攥着他凉凉的手, 用自己的两只手捂着
      wardOn('day', 84, 1, 80);
      gma.root.position.set(-0.78, 0, -1.25); gma.root.rotation.y = 1.25;
      const rub = Math.sin(lt * 3.2);
      gma.update(lt, { sit: 1, mood: 'cry', tears: 0.9, red: 0.9, lean: 0.18, headPitch: 0.12, headYaw: -0.25, look: 0.5, lookY: 0.5,
        armL: [-0.95 + 0.06 * rub, 0.32, -0.75], armR: [-0.95 - 0.06 * rub, 0.32, -0.75] });
      sonBed({ mood: 'sad', tears: 0.9, red: 0.8, yaw: -0.5, look: -0.8, lookY: 0.4, armLX: -0.55, armLZ: -0.55 });
      L(() => { if (lt < 1.2) return; const p = handPos(gma, 'both'); const [x, y] = projP(p); pill('手是凉的', clamp(x - 40, 200, 880), y - 120, 32, 'rgba(74,122,184,0.92)', '#fff', lt - 1.4); });
      // 暖意: 手上一圈小光点
      L(() => { if (lt < 2.6) return; const p = handPos(gma, 'both'); const [x, y] = projP(p);
        for (let i = 0; i < 6; i++) { const a = lt * 1.3 + i; ctx.globalAlpha = 0.5 * (0.5 + 0.5 * Math.sin(lt * 3 + i)) * at(lt, 2.6, 3.4); txt('✦', x + 90 * Math.cos(a), y + 50 * Math.sin(a), 26, '#ffe6a8'); } ctx.globalAlpha = 1; });
      { const k = at(lt, 0, dur); camPos = [lerp(2.3, 2.0, k), 2.5, lerp(3.2, 2.8, k)]; camTgt = [-0.25, 1.5, -1.15]; camera.fov = 34; dof(4.0, 0.006, 0.014); }
      break;
    }
    case 'sweater': {   // 从布包里拿出那件旧毛衣, 轻轻盖在他身上
      wardOn('day', 84, 1, 80);
      gma.root.position.set(-0.7, 0, -1.25); gma.root.rotation.y = 1.25;
      const lift = at(lt, 0.4, 1.4), spread = at(lt, 1.6, 3.4);
      gma.update(lt, { sit: 1 - at(lt, 1.4, 2.0), mood: 'cry', tears: 0.8, red: 0.8, lean: 0.2 + 0.2 * spread, headPitch: 0.12, headYaw: -0.2, look: 0.3, lookY: 0.7,
        armL: mixPose([-0.6, 0.3, -1.1], [-1.4, 0.15, -0.4], spread), armR: mixPose([-0.6, 0.3, -1.1], [-1.4, 0.15, -0.4], spread) });
      sonBed({ mood: 'sad', tears: 0.9, red: 0.8, yaw: -0.45, look: -0.7, lookY: 0.3 });
      if (spread < 0.98) { sweaterFold.visible = true; const p = handPos(gma, 'both'); son.upper.updateMatrixWorld(true); const target = son.upper.localToWorld(new THREE.Vector3(0, 0.42, 0.4));
        sweaterFold.position.copy(p.add(new THREE.Vector3(0, 0.08, 0))).lerp(target, spread); sweaterFold.rotation.set(0, gma.root.rotation.y * (1 - spread), 0);
        sweaterFold.scale.setScalar(1); sweaterFold.visible = spread < 0.65; }
      if (spread > 0.6) { sweaterSpread.visible = true; son.upper.updateMatrixWorld(true); wp.set(0, 0.42, 0.33); son.upper.localToWorld(wp); sweaterSpread.position.copy(wp);
        sweaterSpread.quaternion.copy(son.upper.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))); sweaterSpread.scale.setScalar(0.9 * lerp(0.6, 1, at(lt, 2.6, 3.6))); }
      tag(sweaterSpread, [0.4, 0.2, 0], '他年轻时穿的旧毛衣', 3.6, lt, { size: 30, bg: 'rgba(184,67,78,0.92)', dy: -90 });
      const k = at(lt, 0, dur);
      camPos = [lerp(2.9, 2.6, k), 2.8, lerp(3.6, 3.2, k)]; camTgt = [0.0, 1.6, -1.2]; camera.fov = 40; dof(4.4, 0.004, 0.012);
      break;
    }
    case 'knit': {   // 回忆: 灯下她一针一线织毛衣; 后来他穿上, 在妈妈面前转了一圈
      oldHome.visible = true; nightLook(1.15); G.uWarm.value = 0.4;
      lampL.color.set('#ffd08a'); lampL.position.set(0.4, 2.0, -1.5); lampL.intensity = 10; lampL.distance = 7;
      warmL.color.set('#ffdcae'); warmL.position.set(0.6, 2.6, 2.4); warmL.intensity = 9; warmL.distance = 8;
      ymom.root.position.set(-0.55, 0, -1.2); ymom.root.rotation.y = 0.35;
      const kn = Math.sin(lt * 9);
      if (lt < 3.6) {
        ymom.update(lt, { sit: 1, mood: 'smile', lean: 0.2, headPitch: 0.4, headYaw: 0.1, look: 0.2, lookY: 0.8,
          armL: [-0.75 + 0.05 * kn, 0.45, -1.15], armR: [-0.75 - 0.05 * kn, 0.45, -1.15] });
        knitting.visible = true; knitting.position.copy(handPos(ymom, 'both')).add(new THREE.Vector3(0, 0.06, 0.04)); knitting.rotation.set(0.5, 0.35, 0);
        yarnBall.visible = true; yarnBall.position.set(-0.1, 0.12, -0.6); yarnBall.rotation.y = lt;
        camPos = [0.6, 2.0, 2.4]; camTgt = [-0.45, 1.45, -1.1]; camera.fov = 32; dof(2.9, 0.006, 0.014);
      } else {
        const u = lt - 3.6, spin = at(u, 0.6, 2.2);
        ymom.update(lt, { sit: 1, mood: 'smile', tears: 0.4, lean: 0.05, headPitch: -0.15, headYaw: 0.5, look: 0.6, lookY: -0.4, armL: [-0.45, 0.4, -0.75], armR: POSE.reach });
        yson.root.position.set(0.9, 0, -0.6); yson.root.rotation.y = -0.6 + spin * Math.PI * 2;
        yson.update(lt, { mood: 'smile', armLZ: -0.5 - 0.3 * Math.sin(u * 4) * (1 - spin), armRZ: 0.5, armLX: 0, armRX: 0, tilt: 0.12, look: -0.6, wave: u > 2.4 });
        yarnBall.visible = true; yarnBall.position.set(-0.1, 0.12, -0.6);
        tag(yson.headG, [0, 1.2, 0], '一针一线', 0.3, u, { size: 32, bg: 'rgba(184,67,78,0.92)', dx: 80 });
        camPos = [0.6, 2.6, 5.4]; camTgt = [0.2, 1.7, -0.9]; camera.fov = 38;
      }
      break;
    }
    case 'lull': {   // 她坐到床上, 让他靠在自己怀里, 轻轻拍着背, 哼起小时候的调子
      wardOn('dusk', lerp(84, 66, lt / dur), 0.85, lerp(80, 62, lt / dur));
      cradleHold({ pat: 1, tears: lt < 5 ? 0.6 : 0.9 });
      notes(gma, lt, 1.2, dur, 1);
      L(() => { if (lt < 5.2 || lt > 7.6) return; const [x, y] = proj(gma.headG, [-0.42, 0.55, 0]); pill('耳背', clamp(x - 40, 200, 880), y, 30, 'rgba(66,38,63,0.85)', '#fff', lt - 5.4); });
      if (lt < 5.0) { const k = at(lt, 0, 5); camPos = [lerp(2.6, 2.2, k), 2.7, lerp(3.8, 3.2, k)]; camTgt = [0.3, 1.85, -1.8]; camera.fov = 36; dof(4.4, 0.004, 0.012); }
      else if (lt < 7.7) { gma.headG.updateMatrixWorld(true); gma.headG.getWorldPosition(wp); camPos = [wp.x + 1.0, wp.y + 0.35, wp.z + 1.8]; camTgt = [wp.x + 0.1, wp.y + 0.35, wp.z]; camera.fov = 30; dof(2.0, 0.008, 0.016); }   // 她的侧脸, 闭着眼哼
      else if (lt < 8.9) { camPos = [1.2, 2.45, -0.95]; camTgt = [1.95, 2.55, -2.62]; camera.fov = 34; }   // 监护仪: 心跳一下一下
      else { gma.headG.updateMatrixWorld(true); gma.headG.getWorldPosition(wp); camPos = [wp.x + 0.2, wp.y + 0.4, wp.z + 2.4]; camTgt = [wp.x + 0.25, wp.y + 0.3, wp.z]; camera.fov = 30; dof(2.4, 0.008, 0.016);
        tag(gma.headG, [0.3, 1.2, 0], '他每一口喘气，她都听着', 9.0, lt, { size: 30, bg: 'rgba(181,80,106,0.9)' }); }
      break;
    }
    case 'sleep': {   // 他的呼吸慢了下来, 安安静静地, 在妈妈怀里睡着了
      const fade = at(lt, 0, dur);
      wardOn('dusk', lerp(62, 40, fade), lerp(0.8, 0.35, fade), lerp(58, 30, fade));
      cradleHold({ pat: lerp(1, 0.25, at(lt, 2, 7)), patHz: lerp(3.4, 2.2, fade), tears: 1, sonMood: 'sleep', sonTears: 0.4 });
      notes(gma, lt, 0, dur - 0.8, lerp(1, 0.4, fade));
      for (let i = 0; i < 5; i++) { const h = hearts[i]; if (lt < 4.0) continue; const u = (lt * 0.25 + i / 5) % 1; h.visible = true; h.position.set(0.3 + Math.sin(i * 2.1) * 0.5, 2.5 + u * 1.4, -1.6 + Math.cos(i) * 0.2); h.scale.setScalar(0.16 * Math.sin(Math.PI * u) + 0.01); }
      G.uLift.value = 0.05 * at(lt, 5, dur);
      if (lt < 4.2) { camPos = [1.0, 2.25, 1.9]; camTgt = [0.0, 2.05, -1.35]; camera.fov = 30; dof(3.3, 0.008, 0.016); }
      else { const k = at(lt, 4.2, dur); camPos = [lerp(1.8, 2.6, k), lerp(2.6, 3.2, k), lerp(3.0, 4.6, k)]; camTgt = [0.3, 1.9, -1.8]; camera.fov = 36; }   // 慢慢拉远
      break;
    }
    case 'box': {   // 床头柜上那盒饺子, 盖子开着, 热气慢慢没了
      wardOn('dusk', 0, 0, 1);
      cradleHold({ pat: 0, tears: 1, mood: 'sad' });
      lunchbox.visible = true; lunchbox.position.set(-0.85, 0.9, -2.2); lunchbox.rotation.y = 0.35; lunchLid.rotation.x = -1.9;
      steam.visible = lt < 2.5; steam.position.set(-0.85, 0.95, -2.2); steam.scale.setScalar(0.5);
      camPos = [-2.1, 1.75, -0.9]; camTgt = [-0.75, 1.05, -2.15]; camera.fov = 32; dof(1.9, 0.008, 0.016);
      break;
    }
    case 'born': {   // 回忆: 五十八年前, 年轻的她坐在摇篮边, 也是这样一下一下拍着, 哼着同一个调子
      oldHome.visible = true; nightLook(1.15); G.uWarm.value = 0.4;
      lampL.color.set('#ffd08a'); lampL.position.set(0.4, 2.0, -1.5); lampL.intensity = 10; lampL.distance = 7;
      warmL.color.set('#ffdcae'); warmL.position.set(0.8, 2.6, 2.2); warmL.intensity = 8; warmL.distance = 8;
      ymom.root.position.set(0.5, 0, -1.75); ymom.root.rotation.y = 0.15;
      const pat = Math.max(0, Math.sin(lt * 3.4));
      ymom.update(lt, { sit: 1, mood: 'hum', lean: 0.22, headPitch: 0.18, headTilt: 0.15, noBlink: true, armL: [-0.8, 0.2, -0.6], armR: [-1.15 - 0.15 * pat, 0.2, -0.45] });
      cradle.rotation.z = 0.06 * Math.sin(lt * 1.7);
      baby.visible = true; cradle.updateMatrixWorld(true); wp.set(-0.05, 0.92, 0); cradle.localToWorld(wp); baby.position.copy(wp); baby.scale.setScalar(1.1);
      notes(ymom, lt, 0.5, dur, 0.9);
      tag(baby, [0, 0.3, 0], '他刚来到这个世界', 1.2, lt, { size: 30, dy: -60 });
      const k = at(lt, 0, dur);
      camPos = [lerp(1.4, 1.2, k), 2.2, lerp(3.0, 2.6, k)]; camTgt = [0.5, 1.4, -1.2]; camera.fov = 36; dof(3.6, 0.005, 0.012);
      break;
    }
    case 'last': {   // 回到病房: 同样的拍, 同样的调子; 窗外的雪还在下
      wardOn('dusk', 0, 0, 1); G.uLift.value = 0.04;
      cradleHold({ pat: 0.6, patHz: 2.0, tears: 1, mood: 'hum' });
      notes(gma, lt, 0.3, dur, 0.6);
      tag(son.headG, [0.2, 1.0, 0], '他离开这个世界', 1.4, lt, { size: 30, dx: 60 });
      const k = at(lt, 0, dur);
      camPos = [lerp(1.9, 1.6, k), 2.3, lerp(3.4, 3.0, k)]; camTgt = [0.0, 1.95, -1.35]; camera.fov = 34; dof(4.4, 0.005, 0.012);
      break;
    }
    case 'end': {   // 结尾卡: 白发的她抱着小时候的他
      stage.visible = true; stage.material.color.set('#f9b6cd'); dayLook(); setSky('#f597bc', '#ffd0e0'); petals.visible = true;
      gma.root.position.set(-0.35, 0, 0); gma.root.rotation.y = 0.4;
      gma.update(lt, { mood: 'smile', tears: 0.4, armL: POSE.hug, armR: [-1.35, 0.55, -0.9 - 0.15 * Math.max(0, Math.sin(lt * 3))], headTilt: 0.2, headPitch: 0.25, look: 0.5, lookY: 0.5, lean: 0.15 });
      kidSon.root.position.set(0.45, 0, 0.35); kidSon.root.rotation.y = -0.7;
      kidSon.update(lt, { mood: 'sleep', noBlink: true, armLZ: -0.9, armRZ: 0.6, armLX: -0.7, armRX: -0.5, tilt: -0.2 });
      hearts.forEach((h, i) => { const u = (lt * 0.3 + i / 14) % 1; h.visible = true; h.position.set(Math.sin(i * 2.1) * 2.2, 0.5 + u * 4, -0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.7, 10.5]; camTgt = [0, 2.3, 0]; G.uVig.value = 0.2;
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], lt = gt - STARTS[i];
  labels = [];
  camera.aspect = W / H;
  let { camPos, camTgt } = setup(sc, lt, gt);
  if (window.DEBUGCAM) { [camPos, camTgt] = [window.DEBUGCAM.slice(0, 3), window.DEBUGCAM.slice(3, 6)]; camera.fov = window.DEBUGCAM[6] || 40; camera.updateProjectionMatrix(); bokeh.enabled = false; }
  const push = 1 - 0.06 * (lt / sc.d) - 0.04 * (1 - smooth(lt / 0.8));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.06 * dir.length() / 8 + 0.01;
  pos.x += amp * Math.sin(gt * 0.7 + i) + shake * 0.05 * Math.sin(gt * 61); pos.y += amp * 0.6 * Math.sin(gt * 1.1 + i * 2) + shake * 0.04 * Math.sin(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  if (baby.visible) baby.rotation.y = Math.atan2(pos.x - baby.position.x, pos.z - baby.position.z);
  for (const p of [motes, snow, petals, steam]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(renderer.domElement, 0, 0, W, H);
  labels.forEach(f => f());
  if (sc.chapter && lt < 3.0) { ctx.globalAlpha = 1 - smooth((lt - 2.5) / 0.5); pill(sc.chapter, 540, 170, 48, '#fff4d6', '#6a4a3a', lt - 0.2); ctx.globalAlpha = 1; }
  if (sc.memory) {
    const gr = ctx.createRadialGradient(540, 960, 600, 540, 960, 1150); gr.addColorStop(0, 'rgba(255,244,220,0)'); gr.addColorStop(1, 'rgba(255,244,220,0.55)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  if (sc.n === 'hook') {   // 片名
    const a = smooth((lt - 0.3) / 0.6);
    ctx.globalAlpha = a; txt('85岁的她，抱着58岁的儿子，', 540, 300, 64, '#ffffff', '#4a2346', 13); txt('哄他睡了最后一觉', 540, 395, 76, '#ffe14a', '#4a2346', 14); ctx.globalAlpha = 1;
  }
  if (sc.n === 'end') {
    const l1 = smooth((lt - 0.3) / 0.6), l2 = smooth((lt - 1.8) / 0.6), l3 = smooth((lt - 3.4) / 0.6);
    ctx.globalAlpha = l1; txt('儿子再大，', 540, 330, 64, '#ffffff', '#a2285e', 12);
    ctx.globalAlpha = l2; txt('到了妈妈怀里，', 540, 430, 64, '#ffffff', '#a2285e', 12); txt('永远是个孩子。', 540, 540, 72, INK, '#ffffff', 13);
    ctx.globalAlpha = l3; const s = 1 + 0.04 * Math.sin(lt * 4);
    ctx.save(); ctx.translate(540, 1540); ctx.scale(s, s); pill('多回家看看妈妈 ♥', 0, 0, 56, '#e8588a', '#fff', lt - 3.4); ctx.restore();
    ctx.globalAlpha = l3 * 0.9; txt('However old a son grows, in his mother\'s arms he is still a child.', 540, 1640, 30, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
  drawCaptions(sc, lt);
  const fin = clamp(lt / (sc.memory !== SCENES[i - 1]?.memory ? 0.7 : 0.3));
  if (fin < 1 && i > 0) { ctx.fillStyle = sc.memory ? `rgba(255,244,220,${1 - fin})` : sc.n === 'end' ? `rgba(255,255,255,${1 - fin})` : `rgba(20,10,32,${1 - fin})`; ctx.fillRect(0, 0, W, H); }
  const fout = clamp((lt - sc.d + 0.2) / 0.2);
  if (fout > 0 && i < SCENES.length - 1) { ctx.fillStyle = `rgba(20,10,32,${0.85 * fout})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.96);
};
window.__P = { gma, son, ymom, yson, wife, doctor, THREE };
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].d;
window.READY = true;
