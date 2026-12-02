// 《假如你第一次失恋，妈妈会怎么做？》 3D 治愈短片. window.renderAt(t) 决定性渲染一帧.
// 母题: 门 (关着 → 妈妈不敲门进来 → 门外哼歌 → 门口放饭 → 你自己打开) · 色温 (冷蓝雨夜 → 金色早晨 → 旧照片的暖褐)
//       饼 (第 8 天妈妈把饼扣在头上 ↔ 旧照片里小时候的妈妈头顶一张饼) · 帽子 (挂在椅背上 → 第 9 天戴上出门)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl, LOOKS } from './girl.js';
import { makeCatFor } from './pets.js';
import { makePerson, POSE, mixPose } from './people.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
const INK = '#42263f';

// ------------------------------------------------------------------ 剧本
// hud: [剩几天, 第几天, 状态1, 状态2, 红标签]   caps: [起, 止, 中文行[], 英文, 行间隔]
const SCENES = [
  { n: 'open', d: 3.8, night: true },
  { n: 'd1', d: 6.0, night: true, hud: [8, '第 1 天', '房门：关着', '你说的话：0 句', '不敲门'], caps: [
    [0.3, 2.2, ['第 1 天，妈妈没有敲门。'], 'Day 1. Mom didn\'t knock.'],
    [2.4, 6.0, ['她只是进来，', '静静坐在你身边。'], 'She just came in and sat quietly beside you.', 0.5]] },
  { n: 'd2', d: 4.8, hud: [7, '第 2 天', '窗外：天亮了', '妈妈：在门外', '哼歌'], caps: [
    [0.3, 4.8, ['第 2 天天亮，', '她在门外哼你最爱的那首歌。'], 'Day 2, at dawn, she hummed your favorite song outside the door.', 0.5]] },
  { n: 'd3', d: 4.4, night: true, hud: [6, '第 3 天', '晚饭：放在门口', '催你：0 次', '不催'], caps: [
    [0.3, 4.4, ['第 3 天，晚饭放在门外。', '不催，也不问。'], 'Day 3. Dinner left outside the door. No pushing, no questions.', 0.6]] },
  { n: 'd4', d: 4.8, hud: [5, '第 4 天', '空盘子：×3', '妈妈：松了口气', '你在吃饭'], caps: [
    [0.3, 4.8, ['第 4 天，盘子每次端回来，', '都是空的。'], 'Day 4. Every plate came back empty.', 0.5]] },
  { n: 'd5', d: 4.6, hud: [4, '第 5 天', '学校：请假了', '理由：妈妈说的', '在家也没关系'], caps: [
    [0.3, 4.6, ['第 5 天，妈妈说：', '“今天不去学校了，在家待着。”'], 'Day 5. Mom said: "Skip school today. Just stay home."', 0.5]] },
  { n: 'd6', d: 4.2, hud: [3, '第 6 天', '你：走出了房间', '距离：一个沙发', '一点点'], caps: [
    [0.3, 4.2, ['第 6 天，你裹着被子走出房间。', '妈妈只是往旁边挪了挪。'], 'Day 6. You came out wrapped in a blanket. Mom just made room.', 0.6]] },
  { n: 'd7', d: 6.2, hud: [2, '第 7 天', '你：哭出来了', '大道理：0 句', '只是听'], caps: [
    [0.3, 3.3, ['第 7 天，妈妈没有试图', '去“修好”什么。'], 'Day 7. Mom didn\'t try to "fix" anything.', 0.4],
    [3.5, 6.2, ['她没讲道理，', '只是听你哭完。'], 'No lectures. She just listened until you were done.', 0.5]] },
  { n: 'd8', d: 11.4, night: true, hud: [1, '第 8 天', '凌晨 1:00', '睡不着：第 8 晚', '做饼！'], caps: [
    [0.3, 2.4, ['第 8 天，凌晨一点。'], 'Day 8. 1 a.m.'],
    [2.6, 5.9, ['妈妈拿着打蛋器：', '“饿不饿？我们做饼吧。”'], 'Mom, holding a whisk: "Hungry? Let\'s make pancakes."', 0.5],
    [6.1, 8.6, ['然后，她把一张饼', '扣在了自己头上。'], 'Then she put a pancake on her own head.', 0.5],
    [8.8, 11.4, ['你差一点，', '就笑出来了。'], 'You almost laughed.', 0.5]] },
  { n: 'd9', d: 6.4, hud: [0, '第 9 天', '房门：你自己打开的', '帽子：戴上了', '你笑了 ♥'], caps: [
    [0.3, 3.0, ['第 9 天，', '你自己打开了门。'], 'Day 9. You opened the door yourself.', 0.5],
    [3.2, 6.4, ['“妈，早！”', '你终于笑了。'], '"Morning, Mom!" You finally smiled.', 0.6]] },
  { n: 'reveal', d: 7.4, caps: [
    [0.3, 3.4, ['“妈，你怎么知道', '要这样陪我？”'], '"Mom, how did you know to do all this?"', 0.4],
    [3.6, 7.4, ['“因为我妈妈当年，', '也是这么陪我的。”'], '"Because my mom did the same for me."', 0.6]] },
  { n: 'photo', d: 6.0, caps: [
    [1.2, 6.0, ['照片里，小时候的妈妈，', '头顶着一张饼，在笑。'], 'In the photo, little Mom is laughing, a pancake on her head.', 0.6]] },
  { n: 'end', d: 5.6 },
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.d; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s.n, i]));

// ------------------------------------------------------------------ renderer + 调色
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
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWarm: { value: 0 }, uVig: { value: 0.35 }, uLift: { value: 0 }, uSepia: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uWarm, uVig, uLift, uSepia; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c *= mix(vec3(1.0), uWarm > 0.0 ? vec3(1.08,1.0,0.88) : vec3(0.9,0.96,1.1), abs(uWarm));
      c = c + uLift*(1.0-c);
      float l = dot(c, vec3(0.3,0.59,0.11));
      vec3 sep = vec3(l*1.08+0.06, l*0.9+0.04, l*0.68+0.02);
      c = mix(c, sep, uSepia);
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*(0.035 + 0.05*uSepia);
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
const lampL = P(), hallL = P(), pendL = P(), phoneL = P(), fillL = P(), winL = P();
const lights = [lampL, hallL, pendL, phoneL, fillL, winL];
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
const glow = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });

// ------------------------------------------------------------------ 窗外 (按时段画): night 雨夜 / dawn 天亮 / day 白天 / eve 傍晚 / gold 金色早晨
function drawWindow(g, w, h, mode, t) {
  const C = { night: ['#1d2458', '#4b4590'], dawn: ['#ffa8b8', '#ffe0b8'], day: ['#8fc6f5', '#d9ecfb'], eve: ['#f59a7a', '#ffd59a'], gold: ['#ffd38a', '#fff1c8'] }[mode];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(4);
  if (mode === 'night') for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h * 0.4; g.fillStyle = `rgba(255,255,240,${0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))})`; g.fillRect(x, y, 3, 3); }
  if (mode === 'dawn' || mode === 'gold') { g.fillStyle = mode === 'dawn' ? '#fff0c8' : '#fffbe6'; g.beginPath(); g.arc(w * 0.72, h * (mode === 'dawn' ? 0.62 : 0.3), 30, 0, 7); g.fill(); }
  if (mode === 'day' || mode === 'gold' || mode === 'dawn') {   // 云慢慢飘
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) { const x = ((i * 190 + t * 14) % (w + 160)) - 80, y = 40 + i * 34; for (const [dx, dy, rr] of [[0, 0, 22], [24, -8, 26], [50, 0, 20]]) { g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); } }
  }
  const cols = mode === 'night' ? ['#3c3a78', '#4a3f86', '#35467e'] : ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea', '#ff9f8a'];
  for (let x = 0; x < w; x += 46) { const bh = 70 + r() * 150; g.fillStyle = cols[(x / 46) % cols.length | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      const on = r() < 0.5; g.fillStyle = mode === 'night' ? (on ? '#ffd98a' : 'rgba(20,20,50,0.6)') : 'rgba(255,255,255,0.85)'; g.fillRect(wx, wy, 7, 12); } }
  if (mode === 'night') {   // 雨 + 玻璃上的水珠
    g.strokeStyle = 'rgba(200,215,255,0.55)'; g.lineWidth = 2; const rr = rng(77);
    for (let i = 0; i < 110; i++) { const x = rr() * w, sp = 500 + rr() * 300, y = ((rr() * h + t * sp) % (h + 40)) - 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 22); g.stroke(); }
    const rd = rng(78); g.fillStyle = 'rgba(220,230,255,0.5)';
    for (let i = 0; i < 24; i++) { const x = rd() * w, y = (rd() * h + t * (10 + rd() * 30)) % h, s = 3 + rd() * 5; g.beginPath(); g.ellipse(x, y, s * 0.7, s, 0, 0, 7); g.fill(); }
  }
}
const winTexA = canvasTex(512, 384, () => {}), winTexB = canvasTex(512, 384, () => {}), winTexC = canvasTex(512, 384, () => {});
const plankTex = (base = '#d49a70', rep = 3) => { const t = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; };
const frameWin = (parent, tex, w, h, x, y, z, ry = 0) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); g.add(gl);
  for (const [fw, fh, fx, fy] of [[w + 0.3, 0.15, 0, h / 2], [w + 0.3, 0.15, 0, -h / 2], [0.15, h + 0.2, -w / 2, 0], [0.15, h + 0.2, w / 2, 0], [0.08, h, 0, 0]]) {
    const f = box(fw, fh, 0.14, '#ffffff', 0.03); f.position.set(fx, fy, 0.05); g.add(f); }
  const sill = box(w + 0.5, 0.1, 0.36, '#ffffff', 0.03); sill.position.set(0, -h / 2 - 0.1, 0.16); g.add(sill);
  const curt = [];
  for (const sx of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(sx * (w / 2 + 0.2), h / 2 + 0.3, 0.16); g.add(c);
    for (let i = 0; i < 3; i++) { const p = box(0.22, h + 0.7, 0.08, i % 2 ? '#fbe3ee' : '#f7cfe0', 0.04); p.position.set(sx * (i * 0.16 - 0.16), -(h + 0.7) / 2, i * 0.02); c.add(p); }
    curt.push(c);
  }
  const rod = box(w + 1.2, 0.06, 0.06, '#c98e6a', 0.02); rod.position.set(0, h / 2 + 0.32, 0.18); g.add(rod);
  g.userData.curt = curt; return g;
};
const label = (s, w = 256, h = 128, bg = '#fff6a8', fg = '#5a3e52', size = 40) => canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `${size}px "WenQuanYi Zen Hei"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  s.split('\n').forEach((l, i, a) => g.fillText(l, w / 2, h / 2 + (i - (a.length - 1) / 2) * size * 1.2));
});

// ------------------------------------------------------------------ 场景 1: 家 (剖面) — 右边你的卧室, 左边走廊, 中间是那扇门
// 卧室 x ∈ [0, 4.2], 走廊 x ∈ [-3, 0], 隔墙在 x = 0, 门洞 z ∈ [0.6, 1.7] (合页在 z = 0.6, 向卧室里开)
const house = new THREE.Group(); scene.add(house);
let door, wedge, bedRoot, blanketLie, blanketSit, chair, capOnChair, schoolbag, deskLamp, bedWin, hallSconce;
{
  const fl = mesh(new THREE.PlaneGeometry(4.4, 9), std('#ffffff', { map: plankTex() }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(2.1, 0, 0.5); house.add(fl);
  const hf = mesh(new THREE.PlaneGeometry(3.2, 9), std('#ffffff', { map: plankTex('#c98e6a', 2) }), false, true); hf.rotation.x = -Math.PI / 2; hf.position.set(-1.6, 0, 0.5); house.add(hf);
  const bw = mesh(new THREE.PlaneGeometry(4.4, 6), std('#f2a7c3'), false, true); bw.position.set(2.1, 3, -3); house.add(bw);
  const hw = mesh(new THREE.PlaneGeometry(3.2, 6), std('#c9b3ee'), false, true); hw.position.set(-1.6, 3, -3); house.add(hw);
  const rw = mesh(new THREE.PlaneGeometry(9, 6), std('#b99ae6'), false, true); rw.rotation.y = -Math.PI / 2; rw.position.set(4.2, 3, 0.5); house.add(rw);
  const lw = mesh(new THREE.PlaneGeometry(9, 6), std('#b9a6e0'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.2, 3, 0.5); house.add(lw);
  // 踢脚线
  for (const [w, x] of [[4.4, 2.1], [3.2, -1.6]]) { const b = box(w, 0.16, 0.06, '#ffffff', 0.02); b.position.set(x, 0.08, -2.96); house.add(b); }
  // 隔墙 + 门洞
  const wm = std('#f4e6f0');
  for (const [d, z, h, y] of [[3.6, -1.2, 6, 3], [1.1, 1.15, 2.7, 4.65]]) { const p = box(0.2, h, d, wm, 0.02); p.position.set(0, y, z); house.add(p); }
  for (const [w, h, z, y] of [[0.26, 3.4, 0.56, 1.7], [0.26, 3.4, 1.74, 1.7], [0.26, 0.1, 1.15, 3.33]]) { const f = box(0.26, h, w === 0.26 && h === 0.1 ? 1.3 : 0.1, '#ffffff', 0.02); f.position.set(0, y, z); house.add(f); }
  door = new THREE.Group(); door.position.set(0, 0, 0.6); house.add(door);
  const dp = box(0.08, 3.25, 1.1, '#fff1f6', 0.03); dp.position.set(0, 1.63, 0.55); door.add(dp);
  for (const sx of [-1, 1]) { const k = box(0.1, 0.08, 0.08, '#e8b860', 0.03); k.position.set(sx * 0.07, 1.45, 0.95); door.add(k); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24), new THREE.MeshStandardMaterial({ map: label('请勿打扰', 256, 140, '#ffd3e0', '#a2285e', 44) }));
  sign.rotation.y = -Math.PI / 2; sign.position.set(-0.05, 2.3, 0.55); door.add(sign); door.userData.sign = sign;
  // 门缝 / 门开时走廊灯光在卧室地上的光楔
  const wt = canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,215,150,0.9)'); gr.addColorStop(1, 'rgba(255,215,150,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.85, 0); g.lineTo(w, h); g.lineTo(0, h); g.fill(); });
  wedge = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), new THREE.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  wedge.rotation.set(-Math.PI / 2, 0, Math.PI / 2); wedge.position.set(1.25, 0.012, 1.2); house.add(wedge);
  // 床 (靠后墙 + 右墙), 床面高 0.5
  bedRoot = new THREE.Group(); house.add(bedRoot);
  const frame = box(1.9, 0.3, 3.7, '#c98e6a', 0.06); frame.position.set(3.2, 0.15, -1.15); bedRoot.add(frame);
  const mat_ = box(1.8, 0.24, 3.6, '#fff7fb', 0.1); mat_.position.set(3.2, 0.4, -1.15); bedRoot.add(mat_);
  const hb = box(2.0, 1.4, 0.16, '#c98e6a', 0.06); hb.position.set(3.2, 0.7, -2.95); bedRoot.add(hb);
  const pil = box(1.1, 0.24, 0.6, '#ffffff', 0.12); pil.position.set(3.2, 0.62, -2.5); bedRoot.add(pil);
  const plush = box(0.36, 0.36, 0.26, '#ffc2d6', 0.1); plush.position.set(3.85, 0.72, -2.55); bedRoot.add(plush);   // 床头的小熊抱枕
  for (const sx of [-1, 1]) { const e = box(0.12, 0.12, 0.08, '#ffc2d6', 0.04); e.position.set(3.85 + sx * 0.13, 0.94, -2.55); bedRoot.add(e); }
  blanketLie = box(1.84, 0.5, 2.3, '#f6a6c1', 0.14); blanketLie.position.set(3.2, 0.62, -0.5); bedRoot.add(blanketLie);
  blanketSit = box(1.7, 0.36, 2.0, '#f6a6c1', 0.14); blanketSit.position.set(3.2, 0.58, -0.4); bedRoot.add(blanketSit);
  // 窗 (后墙, 书桌上方) + 书桌 + 椅子 (帽子挂在椅背) + 台灯 + 书包
  bedWin = frameWin(house, winTexA, 1.5, 1.4, 1.05, 2.55, -2.93);
  const desk = box(1.6, 0.08, 0.8, '#f2d2b0', 0.03); desk.position.set(1.05, 1.15, -2.55); house.add(desk);
  for (const [x, z] of [[0.35, -2.85], [1.75, -2.85], [0.35, -2.25], [1.75, -2.25]]) { const l = box(0.07, 1.15, 0.07, '#c98e6a', 0.02); l.position.set(x, 0.575, z); house.add(l); }
  for (let i = 0; i < 3; i++) { const b = box(0.14, 0.4 - i * 0.05, 0.3, ['#86bdf0', '#ff8fab', '#ffd76a'][i], 0.02); b.position.set(0.5 + i * 0.15, 1.38 - i * 0.025, -2.75); house.add(b); }
  deskLamp = new THREE.Group(); deskLamp.position.set(1.6, 1.19, -2.7); house.add(deskLamp);
  deskLamp.add(box(0.2, 0.04, 0.2, '#ffffff', 0.02)); { const p = box(0.04, 0.5, 0.04, '#ffffff', 0.01); p.position.y = 0.25; deskLamp.add(p); }
  const shade = mesh(new THREE.ConeGeometry(0.18, 0.2, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe8c8', emissive: '#ffcf8a', emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.y = 0.55; deskLamp.add(shade); deskLamp.userData.shade = shade;
  chair = new THREE.Group(); chair.position.set(1.05, 0, -1.75); house.add(chair);
  { const seat = box(0.6, 0.08, 0.6, '#ffffff', 0.03); seat.position.y = 0.62; chair.add(seat);
    const bk = box(0.6, 0.7, 0.08, '#ffffff', 0.03); bk.position.set(0, 1.0, 0.28); chair.add(bk);
    for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const l = box(0.06, 0.62, 0.06, '#e8c9a0', 0.02); l.position.set(x, 0.31, z); chair.add(l); } }
  capOnChair = new THREE.Group(); capOnChair.position.set(0, 1.38, 0.32); chair.add(capOnChair);   // 你的玫瑰粉棒球帽 (挂在椅背上)
  { const m = std(LOOKS.E.hatC); const cr = box(0.5, 0.15, 0.46, m, 0.07); capOnChair.add(cr); const br = box(0.4, 0.03, 0.22, m, 0.015); br.position.set(0, -0.06, 0.3); br.rotation.x = 0.5; capOnChair.add(br);
    const lg = box(0.1, 0.08, 0.02, '#ffffff', 0.01); lg.position.set(0, 0.0, 0.24); capOnChair.add(lg); capOnChair.rotation.set(0.25, Math.PI, 0.1); }
  schoolbag = new THREE.Group(); house.add(schoolbag);
  { const b = box(0.55, 0.62, 0.26, '#b9a3ea', 0.1); b.position.y = 0.31; schoolbag.add(b); const fp = box(0.42, 0.28, 0.08, '#ff8fab', 0.05); fp.position.set(0, 0.22, 0.15); schoolbag.add(fp);
    for (const sx of [-1, 1]) { const s_ = box(0.06, 0.5, 0.05, '#8e7cc3', 0.02); s_.position.set(sx * 0.16, 0.36, -0.15); schoolbag.add(s_); }
    const tag = box(0.08, 0.08, 0.03, '#ffd76a', 0.02); tag.position.set(0.18, 0.6, 0.14); schoolbag.add(tag); }
  const rug = mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 40), std('#ffd3e0'), false, true); rug.position.set(1.4, 0.015, 0.4); house.add(rug);
  // 卧室墙上的小星星串灯
  for (let i = 0; i < 7; i++) { const s = mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff1b8', emissive: '#ffd76a', emissiveIntensity: 0.8 })); s.position.set(2.4 + i * 0.25, 2.6 + 0.12 * Math.sin(i * 1.3), -2.95); house.add(s); }
  // 走廊: 全家福相框 + 壁灯 + 小柜子 + 花
  const photoTex = canvasTex(192, 150, (g) => { g.fillStyle = '#fff4d6'; g.fillRect(0, 0, 192, 150);
    g.fillStyle = '#4e3029'; g.fillRect(36, 32, 46, 44); g.fillStyle = '#f7d3bd'; g.fillRect(42, 44, 34, 30); g.fillStyle = '#f59a8c'; g.fillRect(30, 80, 58, 52);
    g.fillStyle = '#9a6448'; g.fillRect(110, 40, 40, 40); g.fillStyle = '#ff8fab'; g.fillRect(106, 34, 48, 12); g.fillStyle = '#f9d6c0'; g.fillRect(116, 50, 28, 26); g.fillStyle = '#86bdf0'; g.fillRect(104, 82, 52, 50);
    g.fillStyle = '#ff6f9e'; g.font = '24px sans-serif'; g.fillText('♥', 84, 28); });
  for (const [x, y, s] of [[-1.6, 2.5, 1], [-2.5, 2.9, 0.7], [-0.75, 3.0, 0.6]]) {
    const f = box(0.9 * s, 0.74 * s, 0.05, ['#ffffff', '#ffd3e0', '#c9e4ff'][Math.round(s * 10) % 3], 0.02); f.position.set(x, y, -2.96); house.add(f);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.78 * s, 0.62 * s), new THREE.MeshStandardMaterial({ map: photoTex })); p.position.set(x, y, -2.93); house.add(p);
  }
  const con = box(1.2, 0.8, 0.45, '#f6e9cf', 0.04); con.position.set(-1.9, 0.4, -2.7); house.add(con);
  const vase = box(0.2, 0.3, 0.2, '#86bdf0', 0.05); vase.position.set(-2.2, 0.95, -2.7); house.add(vase);
  for (let i = 0; i < 4; i++) { const f = mesh(new THREE.SphereGeometry(0.08, 10, 8), std(['#ff8fab', '#ffd76a', '#ffffff', '#ff8fab'][i])); f.position.set(-2.2 + (i - 1.5) * 0.08, 1.25 + (i % 2) * 0.08, -2.7); house.add(f); }
  hallSconce = new THREE.Group(); hallSconce.position.set(-1.0, 3.4, -2.9); house.add(hallSconce);
  { const s = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 16), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffcf8a', emissiveIntensity: 0.8 })); hallSconce.add(s); }
}

// ------------------------------------------------------------------ 场景 2: 客厅 (沙发 + 落地灯 + 雨窗)
const living = new THREE.Group(); scene.add(living);
let livWin, tissue, laundry, floorLampShade, sofaBlanket;
{
  const fl = mesh(new THREE.PlaneGeometry(12, 10), std('#ffffff', { map: plankTex() }), false, true); fl.rotation.x = -Math.PI / 2; living.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(12, 7), std('#f2a7c3'), false, true); bw.position.set(0, 3.5, -2.8); living.add(bw);
  livWin = frameWin(living, winTexB, 2.4, 1.6, -0.2, 2.9, -2.76);
  // 沙发 (座面高 0.5)
  const sm = std('#ffb3c9'), smDk = std('#f28fae');
  const base = box(3.6, 0.42, 1.1, sm, 0.12); base.position.set(0, 0.25, -1.6); living.add(base);
  const cush = box(3.4, 0.14, 1.0, std('#ffc6d6'), 0.06); cush.position.set(0, 0.48, -1.55); living.add(cush);
  const bk = box(3.6, 0.95, 0.32, sm, 0.14); bk.position.set(0, 0.85, -2.08); living.add(bk);
  for (const sx of [-1, 1]) { const a = box(0.34, 0.7, 1.12, smDk, 0.12); a.position.set(sx * 1.85, 0.42, -1.6); living.add(a); }
  for (const [x, c] of [[-1.3, '#86bdf0'], [1.3, '#ffd76a']]) { const p = box(0.5, 0.45, 0.16, c, 0.1); p.position.set(x, 0.85, -1.85); p.rotation.z = x < 0 ? 0.15 : -0.15; living.add(p); }
  const rug = box(4.2, 0.03, 2.6, '#c9b3ee', 0.01); rug.position.set(0, 0.015, 0.0); living.add(rug);
  const tbl = box(1.6, 0.08, 0.8, '#f2d2b0', 0.03); tbl.position.set(0, 0.55, 0.15); living.add(tbl);
  for (const [x, z] of [[-0.7, -0.15], [0.7, -0.15], [-0.7, 0.45], [0.7, 0.45]]) { const l = box(0.07, 0.55, 0.07, '#c98e6a', 0.02); l.position.set(x, 0.27, z); living.add(l); }
  tissue = new THREE.Group(); tissue.position.set(0.4, 0.66, 0.15); living.add(tissue);
  { tissue.add(box(0.4, 0.16, 0.24, '#ffd3e0', 0.04)); const t = box(0.12, 0.14, 0.08, '#ffffff', 0.03); t.position.y = 0.12; t.rotation.z = 0.3; tissue.add(t); }
  const mug = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.18, 16), std('#ffffff')); mug.position.set(-0.4, 0.68, 0.2); living.add(mug);
  const mugIn = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), std('#c98e6a')); mugIn.position.set(-0.4, 0.76, 0.2); living.add(mugIn);
  laundry = new THREE.Group(); laundry.position.set(1.15, 0.55, -1.45); living.add(laundry);
  for (let i = 0; i < 4; i++) { const c = box(0.42, 0.07, 0.32, ['#86bdf0', '#ffffff', '#ff8fab', '#ffd76a'][i], 0.03); c.position.y = i * 0.075; c.rotation.y = (i % 2 - 0.5) * 0.15; laundry.add(c); }
  const lamp = new THREE.Group(); lamp.position.set(2.5, 0, -2.1); living.add(lamp);
  { lamp.add(box(0.4, 0.05, 0.4, '#ffffff', 0.02)); const p = box(0.05, 2.4, 0.05, '#ffffff', 0.01); p.position.y = 1.2; lamp.add(p);
    floorLampShade = mesh(new THREE.CylinderGeometry(0.25, 0.38, 0.45, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffe8c8', emissive: '#ffcf8a', emissiveIntensity: 0.7, side: THREE.DoubleSide })); floorLampShade.position.y = 2.5; lamp.add(floorLampShade); }
  const plant = new THREE.Group(); plant.position.set(-2.6, 0, -2.2); living.add(plant);
  { const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.y = 0.25; plant.add(pot);
    for (let i = 0; i < 6; i++) { const l = box(0.13, 0.9, 0.13, '#5aae73', 0.04); l.position.set(-0.12 + i * 0.05, 0.85, 0); l.rotation.z = -0.6 + i * 0.24; plant.add(l); } }
  const frameP = box(0.8, 0.6, 0.05, '#ffffff', 0.02); frameP.position.set(1.7, 2.9, -2.76); living.add(frameP);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.46), new THREE.MeshStandardMaterial({ map: canvasTex(128, 96, (g) => { g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(64, 52, 26, 0, 7); g.fill(); g.fillStyle = '#86bdf0'; g.fillRect(0, 72, 128, 24); }) }));
  art.position.set(1.7, 2.9, -2.73); living.add(art);
  sofaBlanket = box(1.05, 1.5, 0.9, '#f6a6c1', 0.3); living.add(sofaBlanket);   // 你裹着的被子
}

// ------------------------------------------------------------------ 场景 3: 厨房 (中岛 + 小电饼铛 + 吊灯 + 冰箱). 旧照片也是这个厨房 (三十年前)
const kitchen = new THREE.Group(); scene.add(kitchen);
let kWin, pan, panBatter, bowlMix, batter, plateStack, pendant, stools = [], fridgeMagnets;
{
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff1e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d2c4'; g.lineWidth = 4; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(6, 4);
  const bw = mesh(new THREE.PlaneGeometry(12, 7), std('#ffffff', { map: tile }), false, true); bw.position.set(0, 3.5, -2.6); kitchen.add(bw);
  const chk = canvasTex(256, 256, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#ffe3ec' : '#f6c3d4'; g.fillRect(x * 64, y * 64, 64, 64); } });
  chk.wrapS = chk.wrapT = THREE.RepeatWrapping; chk.repeat.set(5, 4);
  const fl = mesh(new THREE.PlaneGeometry(12, 10), std('#ffffff', { map: chk }), false, true); fl.rotation.x = -Math.PI / 2; kitchen.add(fl);
  // 后面一排橱柜
  const counter = box(5.0, 1.3, 0.9, '#c9b3ee', 0.04); counter.position.set(-0.6, 0.65, -2.1); kitchen.add(counter);
  const topB = box(5.1, 0.08, 0.95, '#fff6ee', 0.02); topB.position.set(-0.6, 1.33, -2.1); kitchen.add(topB);
  for (let i = 0; i < 4; i++) { const d = box(1.15, 1.0, 0.04, '#d8c8f2', 0.03); d.position.set(-2.5 + i * 1.25, 0.62, -1.63); kitchen.add(d); const k = box(0.2, 0.05, 0.05, '#ffffff', 0.02); k.position.set(-2.5 + i * 1.25, 1.0, -1.6); kitchen.add(k); }
  kWin = frameWin(kitchen, winTexC, 1.6, 1.1, -0.9, 2.55, -2.58);
  for (const x of [1.4]) { const c = box(1.6, 0.9, 0.55, '#d8c8f2', 0.04); c.position.set(x, 3.3, -2.3); kitchen.add(c); }
  for (let i = 0; i < 3; i++) { const j = box(0.22, 0.3, 0.22, ['#ffd76a', '#ff8fab', '#86bdf0'][i], 0.05); j.position.set(0.7 + i * 0.3, 1.52, -2.25); kitchen.add(j); }
  const fridge = box(1.0, 2.6, 0.9, '#ffd3e0', 0.08); fridge.position.set(2.7, 1.3, -2.0); kitchen.add(fridge);
  fridgeMagnets = new THREE.Group(); kitchen.add(fridgeMagnets);
  for (const [x, y, c] of [[2.5, 1.9, '#86bdf0'], [2.85, 1.6, '#ffd76a'], [2.6, 1.3, '#ff6f9e']]) { const m = box(0.16, 0.16, 0.03, c, 0.02); m.position.set(x, y, -1.54); fridgeMagnets.add(m); }
  const draw = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.34), new THREE.MeshStandardMaterial({ map: canvasTex(128, 108, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 108); g.strokeStyle = '#ff6f9e'; g.lineWidth = 5; g.strokeRect(20, 40, 30, 50); g.strokeRect(70, 30, 36, 60); g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(100, 20, 12, 0, 7); g.fill(); }) }));
  draw.position.set(2.85, 2.1, -1.54); fridgeMagnets.add(draw);
  // 中岛 (面朝镜头), 台面高 1.35
  const island = box(3.0, 1.27, 1.1, '#ffffff', 0.05); island.position.set(0, 0.635, 0); kitchen.add(island);
  const itop = box(3.2, 0.1, 1.25, '#f2d2b0', 0.03); itop.position.set(0, 1.32, 0); kitchen.add(itop);
  for (let i = 0; i < 3; i++) { const pnl = box(0.9, 1.0, 0.03, '#ffe3ec', 0.03); pnl.position.set(-1.0 + i * 1.0, 0.62, 0.56); kitchen.add(pnl); }
  // 电饼铛 + 平底锅
  const stove = box(0.7, 0.1, 0.6, '#5c5470', 0.03); stove.position.set(-0.6, 1.42, -0.1); kitchen.add(stove);
  pan = new THREE.Group(); pan.position.set(-0.6, 1.5, -0.1); kitchen.add(pan);
  { const p = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.07, 28), std('#3c3446', { roughness: 0.4 })); pan.add(p);
    const h = box(0.42, 0.05, 0.08, '#c98e6a', 0.02); h.position.set(-0.5, 0.02, 0); pan.add(h); }
  panBatter = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), std('#f2c46e')); panBatter.position.y = 0.045; pan.add(panBatter);
  bowlMix = new THREE.Group(); bowlMix.position.set(0.55, 1.37, 0.05); kitchen.add(bowlMix);
  { const b = mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.26, 24, 1, true), std('#ffffff', { side: THREE.DoubleSide })); b.position.y = 0.13; bowlMix.add(b);
    const bt = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), std('#ffffff')); bowlMix.add(bt);
    const rim = mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 24), std('#ff8fab')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.26; bowlMix.add(rim); }
  batter = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 24), std('#ffe7a8')); batter.position.y = 0.19; bowlMix.add(batter);
  plateStack = new THREE.Group(); plateStack.position.set(1.15, 1.37, 0.15); kitchen.add(plateStack);
  { const pl = mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.04, 24), std('#ffffff')); plateStack.add(pl); }
  // 面粉袋 + 鸡蛋 + 牛奶
  const flour = box(0.3, 0.42, 0.2, '#fff6ea', 0.06); flour.position.set(1.2, 1.58, -0.35); kitchen.add(flour);
  const fl2 = box(0.31, 0.12, 0.21, '#ff8fab', 0.03); fl2.position.set(1.2, 1.6, -0.35); kitchen.add(fl2);
  for (let i = 0; i < 2; i++) { const e = mesh(new THREE.SphereGeometry(0.07, 12, 10), std('#fff3e0')); e.scale.y = 1.25; e.position.set(-1.25 + i * 0.16, 1.45, 0.25); kitchen.add(e); }
  const milk = box(0.18, 0.4, 0.18, '#ffffff', 0.04); milk.position.set(-1.25, 1.57, -0.25); kitchen.add(milk);
  const mc = box(0.19, 0.08, 0.19, '#86bdf0', 0.02); mc.position.set(-1.25, 1.66, -0.25); kitchen.add(mc);
  for (const x of [-0.75, 0.75]) { const s = new THREE.Group(); s.position.set(x, 0, -0.95); kitchen.add(s); stools.push(s);
    const seat = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20), std('#ff8fab')); seat.position.y = 0.45; s.add(seat);
    const leg = box(0.08, 0.42, 0.08, '#ffffff', 0.02); leg.position.y = 0.21; s.add(leg); }
  pendant = new THREE.Group(); pendant.position.set(0, 4.6, 0); kitchen.add(pendant);
  { const cord = box(0.02, 0.9, 0.02, '#5a3e52', 0.01); cord.position.y = -0.45; pendant.add(cord);
    const sh = mesh(new THREE.ConeGeometry(0.42, 0.36, 16, 1, true), std('#ffcf8a', { side: THREE.DoubleSide, emissive: '#ffb060', emissiveIntensity: 0.5 })); sh.position.y = -1.0; pendant.add(sh);
    const bulb = mesh(new THREE.SphereGeometry(0.1, 12, 8), glow('#fff1c8')); bulb.position.y = -1.12; pendant.add(bulb); }
}

// ------------------------------------------------------------------ 结尾: 粉色小台子
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 道具
const mkPancake = (r = 0.24) => { const g = new THREE.Group();
  const b = mesh(new THREE.CylinderGeometry(r, r * 0.97, 0.05, 28), std('#e9b061')); g.add(b);
  const tp = mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.052, 28), std('#d99441')); tp.position.y = 0.002; g.add(tp);
  const bt = mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.03, 4), std('#fff3c4')); bt.position.y = 0.035; bt.rotation.y = 0.5; g.add(bt);   // 一小块黄油
  return g; };
const pancakeStack = new THREE.Group(); plateStack.add(pancakeStack);
for (let i = 0; i < 4; i++) { const p = mkPancake(0.23); p.position.y = 0.05 + i * 0.05; p.rotation.y = i; pancakeStack.add(p); }
const momCake = mkPancake(0.5), flipCake = mkPancake(0.22), kidCake = mkPancake(0.5), catCake = mkPancake(0.26), girlCake = mkPancake(0.42), momCake2 = mkPancake(0.42);
momCake.children.forEach(c => { c.scale.y = 1; }); scene.add(flipCake);
const whisk = new THREE.Group();
{ const h = box(0.06, 0.34, 0.06, '#ff8fab', 0.02); h.position.y = 0.17; whisk.add(h);
  for (let i = 0; i < 4; i++) { const w = mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 20), std('#e6e9f0', { metalness: 0.6, roughness: 0.3 })); w.scale.set(0.7, 1.6, 1); w.position.y = -0.12; w.rotation.y = i * Math.PI / 4; whisk.add(w); } }
const whisk2 = whisk.clone();
const phone = new THREE.Group();
const phoneTex = canvasTex(160, 300, () => {});
{ phone.add(box(0.26, 0.48, 0.04, '#2b2232', 0.03)); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.42), new THREE.MeshBasicMaterial({ map: phoneTex })); s.position.z = 0.025; phone.add(s); }
const tray = new THREE.Group(); house.add(tray);
const noodles = new THREE.Group(), stickyNote = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), new THREE.MeshStandardMaterial({ map: label('饿了就吃一点\n♥ 妈妈', 256, 196, '#fff6a8', '#a2285e', 36) }));
{ const t = box(0.9, 0.05, 0.6, '#f2d2b0', 0.02); t.position.y = 0.025; tray.add(t);
  const bowl = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.16, 20), std('#ffffff')); bowl.position.set(-0.12, 0.13, 0); tray.add(bowl);
  const rim = mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20), std('#86bdf0')); rim.rotation.x = Math.PI / 2; rim.position.set(-0.12, 0.21, 0); tray.add(rim);
  tray.add(noodles); noodles.position.set(-0.12, 0.19, 0);
  { const n = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), std('#ffe7a8')); noodles.add(n); const egg = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#ffffff')); egg.scale.y = 0.5; egg.position.set(0.04, 0.03, 0.02); noodles.add(egg);
    const yolk = mesh(new THREE.SphereGeometry(0.035, 10, 8), std('#ffc23a')); yolk.position.set(0.04, 0.05, 0.02); noodles.add(yolk);
    for (let i = 0; i < 3; i++) { const g = box(0.04, 0.02, 0.04, '#5aae73', 0.01); g.position.set(-0.06 + i * 0.04, 0.03, -0.06); noodles.add(g); } }
  for (const dz of [-0.02, 0.02]) { const c = box(0.02, 0.02, 0.4, '#c98e6a', 0.01); c.position.set(0.2, 0.07, dz); tray.add(c); }
  const milkC = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 14), std('#ffffff')); milkC.position.set(0.3, 0.14, -0.15); tray.add(milkC);
  stickyNote.rotation.x = -Math.PI / 2 + 0.25; stickyNote.position.set(0.2, 0.06, 0.18); tray.add(stickyNote); }
const steam = makeSparkles(14, [0.3, 0.7, 0.3], '#ffffff', 0.5, 17, 0.35); tray.add(steam); steam.position.set(-0.12, 0.25, 0);
const emptyBowl = new THREE.Group(); house.add(emptyBowl);
{ const b = mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.16, 20), std('#ffffff')); emptyBowl.add(b);
  const rim = mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20), std('#86bdf0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; emptyBowl.add(rim);
  for (const dz of [-0.02, 0.02]) { const c = box(0.02, 0.02, 0.4, '#c98e6a', 0.01); c.position.set(0.05, 0.1, dz); c.rotation.z = 0.3; emptyBowl.add(c); } }
const oldPhoto = new THREE.Group();
{ oldPhoto.add(box(0.44, 0.52, 0.01, '#fff8ea', 0.005)); const b = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.46), new THREE.MeshStandardMaterial({ map: label('1996\n第 9 天', 200, 230, '#f4ead6', '#8a6a5a', 40) })); b.position.z = 0.007; oldPhoto.add(b); }

// ------------------------------------------------------------------ 角色
const girl = makeGirl('E'); const dW = new THREE.Group(); dW.add(girl.root); scene.add(dW); girl.root.scale.setScalar(0.94);   // 你 (女儿)
const mom = makePerson({ kind: 'mom' }); scene.add(mom.root);
const kidMom = makePerson({ kind: 'kid' }); scene.add(kidMom.root);         // 小时候的妈妈
const youngGran = makePerson({ kind: 'young' }); scene.add(youngGran.root); // 年轻时的外婆
const cat = makeCatFor('E'); scene.add(cat.root);
kidMom.headG.add(kidCake); kidCake.position.set(0.05, 1.04, 0.05); kidCake.rotation.set(0.45, 0, 0.15);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const noteTex = canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.font = 'bold 100px "WenQuanYi Zen Hei"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 64, 70); });
const notes = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false, color: ['#ff8fab', '#ffd76a', '#86bdf0', '#ffffff'][i % 4] })); scene.add(s); notes.push(s); }
const motes = makeSparkles(70, [12, 6, 10], '#fff1d6', 0.55, 7, 0.08); scene.add(motes);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const flourPuff = makeSparkles(40, [0.9, 0.9, 0.9], '#ffffff', 0.6, 23, 0.25); scene.add(flourPuff);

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
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, crossed = 0) {   // 对话气泡 (crossed: 被划掉的话)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.moveTo(x - 14, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 24 * k); ctx.lineTo(x + 14, y + h / 2 - 2);
  ctx.fill(); ctx.stroke(); ctx.fillRect(x - 12, y + h / 2 - 8, 24, 8);
  txt(s, x, y + 2, size, crossed > 0 ? '#9a8aa0' : INK);
  if (crossed > 0) {   // 红线划掉 + ✗
    ctx.strokeStyle = '#e8425e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 20, y); ctx.lineTo(x - w / 2 + 20 + (w - 40) * smooth(crossed / 0.25), y); ctx.stroke();
    if (crossed > 0.25) txt('✗', x + w / 2 - 6, y - h / 2, 52 * back((crossed - 0.25) / 0.3), '#e8425e', '#ffffff', 8);
  }
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  if (!sc.hud) return;
  const [left, day, s1, s2, tag] = sc.hud;
  const x = 40, y = 250, k = back(lt / 0.45);
  ctx.save(); ctx.globalAlpha = 0.95;
  txt('距离你重新笑出来', x, y, 36, '#ffffff', INK, 8, 'left');
  txt('DAYS UNTIL YOU SMILE AGAIN', x, y + 36, 18, '#ffffff', INK, 4, 'left');
  const zero = left === 0, num = zero && lt > 3.2 ? '笑了' : String(left);
  const ns = (zero && lt > 3.2 ? 96 : 150) * (0.7 + 0.3 * k);
  ctx.save(); if (sc.n === 'd8' && lt > 8.6) ctx.translate(4 * Math.sin(lt * 40), 0);   // 第 8 天: 数字快撑不住了
  txt(num, x, y + 125, ns, zero && lt > 3.2 ? '#ffe14a' : '#ffffff', INK, 12, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(num).width;
  if (!(zero && lt > 3.2)) txt('天', x + w + 12, y + 150, 50, '#ffffff', INK, 9, 'left');
  ctx.restore();
  txt(day, x, y + 226, 40, '#ffe14a', INK, 9, 'left');
  txt(s1, x, y + 276, 30, '#ffffff', INK, 7, 'left');
  txt(s2, x, y + 316, 30, '#ffe3ef', INK, 7, 'left');
  const a = lt - 0.5; if (a > 0) {
    const ts = 30 * back(a / 0.35); ctx.font = `${ts}px ${FONT}`; const tw = ctx.measureText(tag).width + 40;
    ctx.fillStyle = zero ? '#ff6f9e' : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 344, tw, 50, 25); ctx.fill();
    txt(tag, x + tw / 2, y + 370, ts, '#ffffff');
  }
  ctx.restore();
}
function drawCaptions(sc, lt) {
  for (const [t0, t1, lines, en, gap = 0.5] of sc.caps || []) {
    if (lt < t0 || lt > t1) continue;
    const outA = 1 - smooth((lt - (t1 - 0.3)) / 0.3);
    const y0 = 1560 - (lines.length - 1) * 42;
    let fs = 66; ctx.font = `${fs}px ${FONT}`;
    while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 980) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
    lines.forEach((l, i) => {
      const u = lt - t0 - i * gap; if (u <= 0) return;
      ctx.globalAlpha = smooth(u / 0.3) * outA;
      txt(l, 540, y0 + i * 86 + 12 * (1 - smooth(u / 0.4)), fs * (0.92 + 0.08 * back(u / 0.4)), '#ffe14a', '#4a2346', 13);
    });
    let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
    ctx.globalAlpha = smooth((lt - t0 - 0.3) / 0.5) * outA;
    txt(en, 540, y0 + lines.length * 86 - 20, ew, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
}
const DANMAKU = ['哈哈哈哈妈妈好可爱', '饼：我做错了什么', '这就是亲妈', '凌晨一点做饼 绝了', '破防了', '我妈也会这样', '笑出来就好了', '看哭了家人们',
  '妈妈的头：我很忙', '想回家了', '不讲道理只是陪着', '这才是安慰', '第九天 泪目', '谁还不是个宝宝', '眼睛里进饼了', '给妈妈打个电话吧'];
function drawDanmaku(gt) {
  const start = STARTS[IDX.d8] + 6.6, end = STARTS[IDX.d9] + SCENES[IDX.d9].d - 0.3;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.2) * (1 - clamp((gt - end + 0.8) / 0.8)), r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#ffd6a8'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 260 + r() * 140, y = [150, 205, 1190, 1245, 1300, 1355, 1410][Math.floor(r() * 7)];
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -520 || x > W || !keep) continue;
    ctx.globalAlpha = 0.92; txt(s, x, y, 38, col, INK, 6, 'left'); ctx.globalAlpha = 1;
  }
}
function drawPhoneScreen(lt) {   // 手机屏幕: 对话框 "我们还是算了吧。"
  const g = phoneTex.userData.g; g.fillStyle = '#f4eef8'; g.fillRect(0, 0, 160, 300);
  g.fillStyle = '#c9b3ee'; g.fillRect(0, 0, 160, 40); g.fillStyle = '#ffffff'; g.font = '18px "WenQuanYi Zen Hei"'; g.fillText('他', 70, 26);
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(12, 70, 120, 50, 14); g.fill(); g.fillStyle = '#42263f'; g.font = '16px "WenQuanYi Zen Hei"'; g.fillText('我们还是', 22, 92); g.fillText('算了吧。', 22, 112);
  g.fillStyle = '#86bdf0'; g.beginPath(); g.roundRect(60, 140, 88, 34, 14); g.fill(); g.fillStyle = '#ffffff'; g.fillText('为什么', 76, 162);
  g.fillStyle = '#e8425e'; g.font = '13px sans-serif'; g.fillText('已读', 30, 160);
  phoneTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const at = (lt, a, b) => smooth((lt - a) / (b - a));
const face = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
let ss = 0, roll = 0, amp = 0.05, punch = 0.06;
const wp = new THREE.Vector3();
const handW = (p, i) => { p.root.updateMatrixWorld(true); p.hands[i].getWorldPosition(wp); return wp.clone(); };
function holdPan(p, i, yaw) {   // 平底锅端平: 锅在手前方, 手柄朝向手
  const h = handW(p, i); pan.position.set(h.x + Math.sin(yaw) * 0.42, h.y + 0.02, h.z + Math.cos(yaw) * 0.42); pan.rotation.set(0, yaw - Math.PI / 2, 0);
}   // 当前镜头起点 / 荷兰角 / 手持幅度 / 冲进去的力度

function look(mode) {
  if (mode === 'night') { hemi.color.set('#8d8fe0'); hemi.groundColor.set('#5a4a7a'); hemi.intensity = 1.3; sun.color.set('#b9c6ff'); sun.intensity = 1.0; sun.position.set(-3, 8, 6); setSky('#1d2458', '#5b4f9a'); G.uWarm.value = -0.5; }
  if (mode === 'dawn') { hemi.color.set('#ffe6ee'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.35; sun.color.set('#ffc8a8'); sun.intensity = 2.0; sun.position.set(-2, 5, 7); setSky('#ffa8b8', '#ffe0b8'); G.uWarm.value = 0.3; }
  if (mode === 'day') { hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5; sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(3, 9, 6); setSky('#79b6f0', '#cfe6fb'); G.uWarm.value = 0.2; }
  if (mode === 'eve') { hemi.color.set('#ffe0d0'); hemi.groundColor.set('#b98aa8'); hemi.intensity = 1.25; sun.color.set('#ffb98a'); sun.intensity = 1.7; sun.position.set(-4, 5, 6); setSky('#f59a7a', '#ffd59a'); G.uWarm.value = 0.4; }
  if (mode === 'gold') { hemi.color.set('#fff4e0'); hemi.groundColor.set('#e0b0a0'); hemi.intensity = 1.6; sun.color.set('#ffe2b0'); sun.intensity = 2.6; sun.position.set(-3, 7, 7); setSky('#ffd38a', '#fff1c8'); G.uWarm.value = 0.55; }
}
// 你躺在床上: side = 'wall' 面朝墙 (背对妈妈) / 'door' 面朝门 / 'up' 仰躺
function lie(side, o = {}) {
  dW.visible = true; blanketLie.visible = true;
  dW.position.set(3.2, side === 'up' ? 0.78 : 0.98, 0.3); dW.rotation.set(0, 0, side === 'wall' ? -Math.PI / 2 : side === 'door' ? Math.PI / 2 : 0);
  girl.root.rotation.set(-Math.PI / 2, 0, 0);
  girl.update(o.t, { mood: o.mood || 'sad', tears: o.tears || 0, red: o.red || 0, headYaw: o.headYaw ?? 0, headPitch: o.headPitch ?? 0, headTilt: 0, look: o.look ?? 0, noBlink: o.noBlink,
    armL: o.armL || [-0.4, 0, -0.2], armR: o.armR || [-0.5, 0, 0.3] });
  girl.hat.visible = false; girl.clip.visible = true;
}
function sitBed(o = {}) {   // 你靠着床头坐着, 腿伸在被子里
  dW.visible = true; blanketSit.visible = true;
  dW.position.set(3.2, -0.62, -2.35); dW.rotation.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  girl.update(o.t, { mood: o.mood || 'tired', sit: 1, look: o.look ?? 0, headYaw: o.headYaw ?? 0, headPitch: o.headPitch ?? 0.1, armL: o.armL || [-0.5, 0, 0.1], armR: o.armR || [-0.5, 0, -0.1], tears: o.tears || 0 });
  girl.hat.visible = false; girl.clip.visible = true;
}
function catLie(x, y, z, ry, gt, o = {}) {   // 猫趴着
  cat.root.visible = true; cat.root.position.set(x, y, z); cat.root.rotation.set(0, ry, 0); cat.root.scale.setScalar(o.s || 0.5);
  cat.update(gt, { eyes: o.eyes || 'normal', yaw: o.yaw || 0, pitch: o.pitch || 0.1, tilt: o.tilt || 0, look: o.look || 0, ears: o.ears || 0, open: o.open });
  cat.raw.bodyPivot.position.y -= o.down ?? 0.2;
}

function setup(sc, lt, gt) {
  const name = sc.n, dur = sc.d;
  ss = 0; roll = 0; amp = 0.05; punch = 0.06;
  pan.visible = true;
  for (const g of [house, living, kitchen, stage, petals, flourPuff, blanketLie, blanketSit, sofaBlanket, tray, emptyBowl, flipCake, whisk, whisk2, phone, oldPhoto, momCake, girlCake, catCake, momCake2]) g.visible = false;
  for (const p of [kidMom, youngGran]) p.root.visible = false;
  dW.visible = false; mom.root.visible = false; cat.root.visible = false;
  dW.position.set(0, 0, 0); dW.rotation.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  for (const p of [mom, kidMom, youngGran]) { p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); }
  cat.root.scale.setScalar(0.5); cat.root.rotation.set(0, 0, 0);
  hearts.forEach(h => h.visible = false); notes.forEach(n => n.visible = false);
  lights.forEach(l => { l.intensity = 0; l.distance = 6; l.color.set('#ffffff'); });
  bokeh.enabled = false; camera.fov = 30; G.uVig.value = 0.38; G.uLift.value = 0; G.uSepia.value = 0; bloom.strength = 0.25;
  sun.target.position.set(0, 0, 0); motes.visible = true;
  door.rotation.y = 0; wedge.visible = false; door.userData.sign.visible = true;
  schoolbag.visible = true; schoolbag.position.set(1.6, 0, -1.55); schoolbag.rotation.set(0, -0.3, 0);
  capOnChair.visible = true; deskLamp.userData.shade.material.emissiveIntensity = 0.15;
  stools.forEach(s => s.visible = false); panBatter.visible = false; batter.visible = true; pancakeStack.visible = true; fridgeMagnets.visible = true;
  for (const c of [bedWin, livWin, kWin]) c.userData.curt.forEach((cc, i) => { cc.rotation.z = (i ? -1 : 1) * 0.02 + 0.035 * Math.sin(gt * 0.9 + i * 2); cc.rotation.x = 0.02 * Math.sin(gt * 1.3 + i); });
  [winTexA, winTexB, winTexC].forEach(t => t.userData.mode = null);
  const win = (tex, mode) => { drawWindow(tex.userData.g, 512, 384, mode, gt); tex.needsUpdate = true; };
  const hallOn = (k = 1) => { hallL.color.set('#ffcf8a'); hallL.position.set(-1.2, 3.0, -1.5); hallL.intensity = 7 * k; hallL.distance = 7; };
  const lampOn = (k = 1) => { lampL.color.set('#ffb867'); lampL.position.set(1.6, 1.9, -2.3); lampL.intensity = 4 * k; lampL.distance = 5; deskLamp.userData.shade.material.emissiveIntensity = 0.9 * k; };
  const homeNight = () => { house.visible = true; look('night'); win(winTexA, 'night'); hallOn(); };
  const momIdle = (o) => mom.update(lt, o);
  let camPos = [0.6, 3.0, 12], camTgt = [0.6, 1.6, 0];

  switch (name) {
    case 'open': {   // 冷开场: 俯拍她蜷在床上, 手机屏幕上 "我们还是算了吧。" → 摇臂升起, 门缝下是走廊的灯
      homeNight(); lampOn(0.25); G.uVig.value = 0.55;
      drawPhoneScreen(lt);
      const drop = at(lt, 1.6, 2.1);
      lie('door', { t: lt, mood: lt < 1.6 ? 'sad' : 'cry', tears: 0.4 + 0.6 * at(lt, 1.4, 2.6), red: 0.6, look: 0, armL: [-1.2 + 0.7 * drop, 0, -0.2], armR: [-1.1 + 0.5 * drop, 0, 0.2], headYaw: 0, headPitch: 0.1 });
      phone.visible = true; girl.arms[1].add(phone); phone.position.set(0.0, -1.02 + 0.1 * drop, 0.12); phone.rotation.set(-1.4 + 1.2 * drop, 0, Math.PI);
      phoneL.color.set('#cfe2ff'); phoneL.intensity = 2.2 * (1 - drop * 0.8); girl.root.updateMatrixWorld(); phone.getWorldPosition(phoneL.position); phoneL.position.x -= 0.4; phoneL.distance = 2.5;
      catLie(3.25, 0.5, 0.55, Math.PI, gt, { eyes: 'normal', yaw: 0.3, pitch: -0.2, look: 0.5 });
      wedge.visible = true; wedge.scale.set(0.12, 1, 1);   // 门缝下的一线光
      L(() => { if (lt > 2.2) return; const [x, y] = proj(phone, [0, 0, 0]); ctx.globalAlpha = 1 - smooth((lt - 1.8) / 0.4);
        pill('他：我们还是算了吧。', x + 40, y + 120, 40, 'rgba(255,255,255,0.95)', INK, lt - 0.9); pill('已读', x + 260, y + 190, 26, 'rgba(232,66,94,0.9)', '#fff', lt - 1.3); ctx.globalAlpha = 1; });
      const u = at(lt, 1.9, 3.8);
      camPos = [lerp(0.9, 0.6, u), lerp(2.3, 5.6, u), lerp(-0.2, 8.0, u)]; camTgt = [lerp(2.9, 2.0, u), lerp(1.45, 1.0, u), lerp(-2.0, -0.6, u)];
      camera.fov = lerp(40, 44, u); punch = 0;
      if (lt < 1.8) { bokeh.enabled = true; bokeh.uniforms.focus.value = 2.4; bokeh.uniforms.aperture.value = 0.008; bokeh.uniforms.maxblur.value = 0.015; }
      break;
    }
    case 'd1': {   // 走廊: 手举起来要敲门 → 停住, 放下, 掌心贴门 / 卧室: 门慢慢开, 妈妈进来坐在床尾, 一句话不说
      homeNight();
      if (lt < 2.3) {
        const knock = at(lt, 0.2, 0.7), down = at(lt, 1.3, 1.9);
        mom.root.position.set(-0.7, 0, 2.0); mom.root.rotation.y = Math.PI / 2 - 0.75;
        momIdle({ mood: 'sad', armR: mixPose(mixPose(POSE.idle, [-1.55, 0.05, -1.3], knock), [-1.4, 0.0, -0.35], down), armR: POSE.idle, headYaw: 0, headPitch: 0.1 + 0.15 * down, look: 0.3, lean: 0.05 * down });
        L(() => { if (lt < 0.8 || lt > 1.4) return; const [x, y] = proj(mom.headG, [0, 1.2, 0]); pill('……', x, y, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 0.8); });
        camPos = [-1.5, 2.6, 7.4]; camTgt = [-0.35, 2.2, 1.5]; camera.fov = 36; amp = 0.03;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.0; bokeh.uniforms.aperture.value = 0.006; bokeh.uniforms.maxblur.value = 0.012;
      } else {
        ss = 2.3; const l2 = lt - 2.3;
        const op = at(l2, 0, 0.8); door.rotation.y = 1.25 * op; wedge.visible = true; wedge.scale.set(op, 1, 1);
        const walk = at(l2, 0.4, 1.9), sit = at(l2, 1.9, 2.5);
        const wx = lerp(-0.4, 1.8, walk), wz = lerp(1.15, 0.45, walk);
        mom.root.position.set(lerp(wx, 2.2, sit), -0.26 * sit, wz);
        mom.root.rotation.y = walk < 1 ? lerp(Math.PI / 2, Math.PI * 0.75, walk) : lerp(Math.PI * 0.75, -Math.PI / 2 + 0.7, sit);
        momIdle({ mood: 'sad', walk: walk > 0 && walk < 1 ? 1 : 0, sit: sit, armL: mixPose(POSE.idle, POSE.knee, sit), armR: mixPose(POSE.idle, [-0.3, -0.4, -0.2], sit), headYaw: sit > 0.9 ? 0.7 + 0.08 * Math.sin(lt) : 0, headPitch: 0.15 * sit, look: 0.8 });
        lie('wall', { t: lt, mood: 'sad', tears: 0.6, red: 0.6 });
        catLie(3.7, 0.5, 0.0, Math.PI * 0.85, gt, { yaw: -0.4, pitch: -0.2, look: -0.6 });
        camPos = [lerp(0.7, 1.0, at(l2, 0, 3.7)), 5.0, 8.8]; camTgt = [2.6, 1.0, -1.0]; camera.fov = 38; punch = 0.03;
      }
      break;
    }
    case 'd2': {   // 天亮: 妈妈靠着门坐在走廊地上哼歌, 音符从门缝飘进卧室. 你面朝门, 睁着眼睛在听
      house.visible = true; look('dawn'); win(winTexA, 'dawn'); hallOn(0.8);
      winL.color.set('#ffc0a8'); winL.position.set(1.0, 2.6, -2.2); winL.intensity = 4; winL.distance = 6;
      mom.root.position.set(-0.55, 0.02, 1.25); mom.root.rotation.y = -Math.PI / 2 + 0.25;
      momIdle({ mood: 'smile', floor: 1, kneeBend: 0.9, armL: [-0.95, 0.35, -0.6], armR: [-0.95, 0.35, -0.6], headTilt: -0.25 + 0.08 * Math.sin(lt * 2.2), headPitch: -0.05, noBlink: false, look: 0, lean: -0.15 });
      lie('door', { t: lt, mood: lt < 2.6 ? 'tired' : 'normal', tears: 0.15, red: 0.4, look: -0.3 });
      catLie(2.8, 0.5, -0.4, -Math.PI / 2, gt, { eyes: 'sleep', yaw: 0.2, pitch: 0.1 });
      notes.forEach((n, i) => {   // 音符: 从她嘴边飘起, 穿过门, 飘到你枕边
        const u = ((lt * 0.32 + i / notes.length) % 1); n.visible = true;
        n.position.set(lerp(-0.5, 3.0, u) , 2.6 + 0.6 * Math.sin(u * Math.PI) + 0.15 * Math.sin(lt * 3 + i), lerp(1.2, -1.9, smooth(u)) + 0.2 * Math.sin(i));
        n.scale.setScalar(0.5 * Math.sin(Math.PI * u) + 0.01); });
      const u = at(lt, 0, dur);
      camPos = [lerp(1.0, 1.6, u), 4.2, 12.5]; camTgt = [lerp(0.9, 1.3, u), 1.4, -0.6]; camera.fov = 44;
      break;
    }
    case 'd3': {   // 低机位: 门口地上的托盘 (热面 + 便利贴), 妈妈的脚走开, 小猫过来闻一闻
      homeNight(); G.uWarm.value = 0.1; hallOn(1.2);
      tray.visible = true; tray.position.set(-0.6, 0, 1.15); tray.rotation.y = 0.15; noodles.visible = true; steam.visible = true;
      const walk = at(lt, 0.3, 2.4);
      mom.root.position.set(lerp(-1.05, -3.6, walk), 0, lerp(1.6, 1.9, walk)); mom.root.rotation.y = -Math.PI / 2 + 0.2;
      momIdle({ mood: 'soft', walk: walk < 1 ? 1 : 0, headYaw: 0.6, look: 0.5 });
      const cw = at(lt, 1.6, 3.0);
      cat.root.visible = true; cat.root.scale.setScalar(0.5); cat.root.position.set(lerp(-2.8, -1.15, cw), 0, lerp(-0.6, 0.3, cw)); cat.root.rotation.y = lerp(0.7, 0.75, cw);
      cat.update(gt, { walk: cw > 0 && cw < 1 ? 1 : 0, yaw: cw >= 1 ? 0.3 * Math.sin(lt * 2) : 0, pitch: cw >= 1 ? 0.3 : 0, look: 0.4, tailPose: cw >= 1 ? 'up' : undefined });
      L(() => { const [x, y] = proj(tray, [0.2, 0.15, 0.18]); pill('饿了就吃一点 ♥', x + 60, y - 140, 32, '#fff6a8', '#a2285e', lt - 0.9); });
      camPos = [-0.95, 0.75, 3.9]; camTgt = [-0.75, 0.55, 1.1]; camera.fov = 38; amp = 0.025;
      bokeh.enabled = true; bokeh.uniforms.focus.value = 2.8; bokeh.uniforms.aperture.value = 0.008; bokeh.uniforms.maxblur.value = 0.014;
      break;
    }
    case 'd4': {   // 延时摄影: 同一个机位, 窗外 白天→傍晚→夜, 托盘满了又空, 空盘 ×1 ×2 ×3 → 妈妈端着空碗, 松了口气
      house.visible = true;
      const k = Math.min(2, Math.floor(lt / 1.15));
      const modes = ['day', 'eve', 'night'];
      if (lt < 3.45) {
        look(modes[k]); win(winTexA, modes[k]); if (k === 2) { hallOn(1); G.uWarm.value = 0.1; } else hallOn(0.3);
        tray.visible = true; tray.position.set(-0.6, 0, 1.15); tray.rotation.y = 0.15 + k * 0.3;
        const ph = (lt - k * 1.15) / 1.15; noodles.visible = ph < 0.45; steam.visible = ph < 0.45;
        const hand = at(ph, 0.55, 0.8) * (1 - at(ph, 0.85, 1));   // 一只手伸进来端走
        for (let j = 0; j <= k; j++) { const show = j < k || ph > 0.45; if (!show) continue;
          L(() => { const a = j < k ? 1 : (ph - 0.45) * 1.15; pill(`空盘子 ×${j + 1}`, 540 + (j - 1) * 300, 860, 42, '#ffffff', '#e8587e', a); }); }
        camPos = [-0.6, 1.9, 4.2]; camTgt = [-0.6, 0.6, 1.1]; camera.fov = 40; amp = 0.01; punch = 0.02;
      } else {
        ss = 3.45; look('night'); win(winTexA, 'night'); hallOn(1.2); G.uWarm.value = 0.25;
        mom.root.position.set(-1.5, 0, 0.9); mom.root.rotation.y = 0.25;
        noodles.visible = false; steam.visible = false;
        momIdle({ mood: lt > 4.0 ? 'smile' : 'soft', armR: [-0.95, 0.3, -0.9], armL: mixPose([-0.95, 0.3, -0.9], [-0.6, 0.6, -1.8], at(lt, 3.9, 4.3)), headPitch: 0.2, look: -0.4, lookY: 0.6, tears: 0.25 });
        emptyBowl.visible = true; { const h = handW(mom, 1); emptyBowl.position.set(h.x, h.y + 0.08, h.z); }
        L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); pill('呼——', x + 120, y, 36, 'rgba(66,38,63,0.85)', '#fff', lt - 3.9); });
        camPos = [-0.9, 2.5, 6.0]; camTgt = [-1.4, 2.1, 0.8]; camera.fov = 34;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 4.4; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.01;
      }
      break;
    }
    case 'd5': {   // 早上: 你靠着床头坐着, 书包在被子上. 妈妈拿走书包挂回椅子, 摇摇头: 今天不去了
      house.visible = true; look('day'); win(winTexA, 'day');
      winL.color.set('#fff0d8'); winL.position.set(1.0, 2.6, -2.2); winL.intensity = 3; winL.distance = 6;
      sitBed({ t: lt, mood: lt < 2.8 ? 'tired' : 'soft', look: -0.6, headYaw: -0.35, headPitch: 0.05 });
      const take = at(lt, 1.0, 1.7), hang = at(lt, 2.2, 3.0);
      mom.root.position.set(lerp(2.0, 1.75, hang), 0, lerp(-0.4, -1.0, hang)); mom.root.rotation.y = lerp(0.9, -0.2, hang);
      momIdle({ mood: 'soft', armR: mixPose(mixPose(POSE.idle, POSE.reach, take), [-0.6, 0.1, -0.2], hang), headYaw: 0.25, headTilt: 0.1, look: 0.6, nod: false });
      if (take < 0.5) { if (schoolbag.parent !== house) house.add(schoolbag); schoolbag.position.set(2.85, 0.55, -0.3); schoolbag.rotation.set(0, -0.5, 0); }
      else { const h = handW(mom, 1); schoolbag.position.set(h.x, h.y - 0.6, h.z); schoolbag.rotation.set(0, mom.root.rotation.y, 0); }
      L(() => { const [x, y] = proj(mom.headG, [0, 1.2, 0]); bubble('今天不去了，在家歇着。', 640, 720, 40, lt - 1.4); });
      catLie(3.6, 0.5, -0.1, -2.2, gt, { yaw: 0.5, pitch: -0.2, look: -0.5 });
      const u = at(lt, 0, dur);
      camPos = [lerp(3.7, 3.4, u), 3.1, 6.4]; camTgt = [2.2, 1.7, -1.2]; camera.fov = 38;
      break;
    }
    case 'd6': {   // 客厅, 下雨的午后: 你裹着被子坐在沙发一头; 妈妈在另一头叠衣服, 往旁边挪了挪
      living.visible = true; look('day'); win(winTexB, 'night'); G.uWarm.value = 0.05; hemi.intensity = 1.25; sun.intensity = 1.5;
      fillL.color.set('#ffcf8a'); fillL.position.set(2.5, 2.4, -1.6); fillL.intensity = 4; fillL.distance = 6;
      dW.visible = true; dW.position.set(-1.0, -0.72, -1.45); dW.rotation.set(0, 0.25, 0);
      girl.update(lt, { mood: 'tired', sit: 1, look: 0.4, headYaw: 0.25, headPitch: 0.12, armL: [-0.6, 0, 0.1], armR: [-0.6, 0, -0.1] });
      girl.hat.visible = false; girl.clip.visible = true;
      sofaBlanket.visible = true; sofaBlanket.position.set(-1.0, 0.95, -1.4); sofaBlanket.rotation.set(0, 0.25, 0); sofaBlanket.scale.set(1, 1, 1);
      const scoot = at(lt, 1.6, 2.4);
      mom.root.position.set(lerp(1.3, 0.95, scoot), -0.21, -1.55); mom.root.rotation.y = -0.2;
      const fold = Math.sin(lt * 2.4);
      momIdle({ mood: 'soft', sit: 1, armL: [-0.9, 0.3 + 0.1 * fold, -0.6], armR: [-0.9, 0.3 - 0.1 * fold, -0.6], headPitch: 0.2, headYaw: lt > 2.6 ? -0.45 : 0, look: lt > 2.6 ? -0.7 : 0, lookY: 0.4 });
      laundry.position.set(lerp(1.75, 1.5, scoot), 0.55, -1.45);
      catLie(0.0, 0.52, -1.5, 0.4, gt, { yaw: -0.3 + 0.5 * Math.sin(lt * 0.8), pitch: -0.1, look: Math.sin(lt * 0.8) });
      const u = at(lt, 0, dur);
      camPos = [lerp(-0.8, 0.0, u), 2.4, lerp(8.4, 7.4, u)]; camTgt = [0.0, 1.35, -1.4]; camera.fov = 36;
      break;
    }
    case 'd7': {   // 你哭出来了. 妈妈心里冒出的大道理一句句被划掉 → 只说了一句 "嗯, 妈妈在。" 你靠在她肩上
      living.visible = true; look('eve'); win(winTexB, 'eve'); hemi.intensity = 1.15;
      fillL.color.set('#ffc27a'); fillL.position.set(2.5, 2.4, -1.6); fillL.intensity = 6; fillL.distance = 6;
      const lean = at(lt, 3.6, 4.4);
      dW.visible = true; dW.position.set(-0.35, -0.72, -1.45); dW.rotation.set(0, 0.35, 0);
      girl.update(lt, { mood: lt < 4.4 ? 'cry' : 'sad', tears: 1, red: 1, sit: 1, look: 0.4, headYaw: 0.3, headTilt: -0.35 * lean, headPitch: lt < 3.6 ? 0.25 : 0.05,
        armL: [-1.0, 0, 0.2], armR: mixPose([-1.3, 0, -0.5], [-0.6, 0, -0.1], lean) });
      girl.hat.visible = false; girl.clip.visible = true;
      dW.position.x += 0.18 * lean; dW.rotation.z = -0.12 * lean;
      sofaBlanket.visible = true; sofaBlanket.position.set(-0.6, 0.62, -1.15); sofaBlanket.rotation.set(-1.2, 0.3, 0); sofaBlanket.scale.set(1.3, 0.7, 0.4);
      mom.root.position.set(0.75, -0.21, -1.55); mom.root.rotation.y = -0.3;
      momIdle({ mood: lt < 3.6 ? 'sad' : 'soft', sit: 1, tears: 0.3 * lean, armL: mixPose([-0.5, 0.35, -0.9], [-0.4, -0.95, -0.9], lean), armR: mixPose(POSE.knee, [-0.7, 0.5, -0.6], lean), headYaw: -0.5, headTilt: 0.15 * lean, look: -0.8, lookY: 0.2 });
      catLie(-1.4, 0.52, -1.55, 0.6, gt, { yaw: 0.6, pitch: -0.1, look: 0.8, ears: 0.3 });
      tissue.position.set(0.4, 0.66, 0.15);
      const lines = [['他配不上你', 0.5], ['下一个会更好', 1.2], ['别哭了，不值得', 1.9]];
      lines.forEach(([s, t0], i) => L(() => { if (lt > 3.4) return; const [x, y] = proj(mom.headG, [0, 1.2, 0]); bubble(s, 720, 330 + i * 125, 38, lt - t0, lt - t0 - 0.55); }));
      L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('嗯，妈妈在。', x + 20, y - 30, 44, lt - 4.4); });
      if (lt < 3.4) { camPos = [0.3, 2.6, 6.6]; camTgt = [0.1, 1.9, -1.4]; camera.fov = 34; }
      else { ss = 3.4; const u = at(lt, 3.4, dur); camPos = [lerp(1.6, 1.2, u), 2.45, lerp(4.6, 4.0, u)]; camTgt = [0.15, 1.95, -1.45]; camera.fov = 32;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.6; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.01; }
      break;
    }
    case 'd8': {   // 高潮. A 凌晨一点你睁着眼; 门开一条缝, 妈妈举着打蛋器探头 / B 深夜厨房一起做饼 / C 妈妈把饼扣在头上 / D 你差点笑出来
      if (lt < 2.5) {
        homeNight(); lampOn(0);
        const op = at(lt, 0.9, 1.4); door.rotation.y = 0.45 * op; wedge.visible = true; wedge.scale.set(0.12 + 0.45 * op, 1, 1);
        lie('up', { t: lt, mood: 'tired', tears: 0, red: 0.5, look: op > 0.5 ? -0.8 : 0, headYaw: op > 0.5 ? 0.9 * at(lt, 1.4, 1.9) : 0, noBlink: true });
        mom.root.position.set(0.25, 0, 1.45); mom.root.rotation.y = Math.PI / 2 + 0.55;
        mom.hands[1].add(whisk); whisk.visible = true; whisk.position.set(0, -0.05, 0.05); whisk.rotation.set(0, 0, Math.PI);
        momIdle({ mood: 'smile', armR: [-2.4, 0.1, -0.4], armL: POSE.idle, headTilt: -0.3, headYaw: 0.2, look: 0.5, lean: 0.12 });
        fillL.color.set('#ffd09a'); fillL.position.set(1.2, 2.6, 1.1); fillL.intensity = 5 * op; fillL.distance = 3.5;
        L(() => { const [x, y] = proj(mom.headG, [0, 1.15, 0]); bubble('饿不饿？', x, y - 30, 42, lt - 1.5); });
        L(() => pill('01:00', 800, 330, 46, 'rgba(46,52,110,0.85)', '#ffe14a', lt - 0.2));
        catLie(3.6, 0.5, -0.4, -2.2, gt, { eyes: lt > 1.3 ? 'normal' : 'sleep', yaw: 0.6, pitch: -0.1, look: -0.8 });
        camPos = [3.4, 2.0, -2.5]; camTgt = [0.4, 1.9, 1.3]; camera.fov = 40; amp = 0.03;
        break;
      }
      // 厨房 (深夜暖灯)
      kitchen.visible = true; look('night'); win(winTexC, 'night'); G.uWarm.value = 0.45; hemi.intensity = 1.1;
      pendL.color.set('#ffc27a'); pendL.position.set(0, 3.3, 0.2); pendL.intensity = 16; pendL.distance = 9;
      fillL.color.set('#ffb0c8'); fillL.position.set(2.5, 2.5, 3); fillL.intensity = 4; fillL.distance = 8;
      dW.visible = true; dW.position.set(0.75, 0, -0.95); dW.rotation.set(0, -0.15, 0);
      mom.root.position.set(-0.75, 0, -0.95); mom.root.rotation.y = 0.2;
      girl.hat.visible = false; girl.clip.visible = true;
      catLie(1.25, 1.37, 0.35, -0.5, gt, { down: 0.1, s: 0.42, yaw: 0, pitch: 0, look: 0 });
      if (lt < 6.0) {   // B: 你搅面糊, 妈妈摊饼, 一翻 —— 饼飞起来
        ss = 2.5; const l2 = lt - 2.5;
        girl.arms[0].add(whisk2); whisk2.visible = true; whisk2.position.set(0, -0.95, 0.05); whisk2.rotation.set(0.4, 0, Math.PI);
        const stir = Math.sin(lt * 14);
        girl.update(lt, { mood: l2 < 2.4 ? 'tired' : 'normal', armL: [-1.05 + 0.08 * stir, 0.15 * Math.cos(lt * 14), 0.35], armR: [-0.9, 0, -0.25], headPitch: 0.35, look: 0.3, headYaw: l2 > 2.4 ? -0.4 : 0 });
        flourPuff.visible = l2 < 1.6; flourPuff.position.set(0.55, 1.4, 0.05);
        panBatter.visible = true;
        const flipT = 2.3, fl = clamp((l2 - flipT) / 0.9);
        momIdle({ mood: l2 > flipT ? 'smile' : 'soft', armR: [-1.15 + (l2 > flipT && l2 < flipT + 0.25 ? -0.3 : 0), 0.2, -0.5], armL: [-0.9, 0.3, -0.9], headPitch: 0.3 - 0.5 * fl * (1 - fl) * 4 * 0.5, look: 0.2, lookY: 0.6 - 1.2 * Math.sin(Math.PI * fl) });
        holdPan(mom, 1, mom.root.rotation.y + 0.3); panBatter.visible = fl <= 0 || fl >= 1;
        if (fl > 0 && fl < 1) { flipCake.visible = true; mom.root.updateMatrixWorld(); pan.getWorldPosition(v3); flipCake.position.set(v3.x, v3.y + 1.1 * Math.sin(Math.PI * fl), v3.z); flipCake.rotation.set(Math.PI * 2 * fl, 0, 0.3 * fl); }
        cat.update(gt, { yaw: -0.4 - 0.4 * clamp(l2 - 2.2), pitch: fl > 0 && fl < 1 ? -0.5 * Math.sin(Math.PI * fl) : 0.1, tilt: 0.3 * Math.sin(lt * 2), look: -0.6, lookY: fl > 0 && fl < 1 ? -1 : 0 }); cat.raw.bodyPivot.position.y -= 0.1;
        const u = at(l2, 0, 3.5);
        camPos = [lerp(-3.6, 3.0, u), lerp(2.9, 3.1, u), lerp(5.4, 5.6, u)]; camTgt = [0, 2.1, -0.5]; camera.fov = 34;
      } else {
        const onHead = at(lt, 6.4, 7.1);
        mom.headG.add(momCake); momCake.visible = true;
        momCake.position.set(0, lerp(0.15, 1.04, onHead), lerp(0.75, 0.02, onHead)); momCake.rotation.set(lerp(1.5, 0.04, onHead), 0, lerp(0, -0.08, onHead));
        if (lt < 9.0) {   // C: 急推妈妈 —— 饼扣在头上, 一本正经地摆个造型
          ss = 6.0;
          const pose = at(lt, 7.1, 7.4);
          momIdle({ mood: lt < 7.2 ? 'smile' : lt < 8.2 ? 'smile' : 'laugh', armL: mixPose([-1.5, 0.5, -1.6], [-0.3, -1.3, -0.4], pose), armR: mixPose([-1.5, 0.5, -1.6], [-0.3, -1.3, -0.4], pose), headTilt: 0.12 * pose, headYaw: 0.35 * pose, look: 0.7 * pose });
          girl.update(lt, { mood: 'tired', armL: [-1.0, 0, 0.3], armR: [-0.9, 0, -0.25], headYaw: -0.5, look: -0.8 });
          cat.update(gt, { yaw: -0.8, tilt: 0.35, look: -0.8, eyes: lt > 7.4 ? 'normal' : 'normal' }); cat.raw.bodyPivot.position.y -= 0.1;
          L(() => { if (lt < 7.3) return; const [x, y] = proj(mom.headG, [0, 1.4, 0]); pill('妈妈牌 · 饼帽子', x, y - 40, 40, '#ff6f9e', '#fff', lt - 7.3); });
          const z = back((lt - 7.1) / 0.35);
          camPos = [-0.4, lerp(3.4, 4.1, lt < 7.1 ? 0 : z), lerp(7.4, 4.8, lt < 7.1 ? 0 : z)]; camTgt = [-0.7, 2.95, -0.95]; camera.fov = 32; amp = 0.04; punch = 0.04;
          if (lt > 7.1 && lt < 7.45) roll = 0.04 * Math.sin((lt - 7.1) * 30);
        } else {   // D: 反打 —— 你: 愣住 → 嘴角绷不住 → "噗"
          ss = 9.0;
          momIdle({ mood: 'laugh', armL: [-0.3, -1.3, -0.4], armR: [-0.3, -1.3, -0.4], headTilt: 0.12, headYaw: 0.35, look: 0.7 });
          const puh = lt > 9.9;
          girl.update(lt, { mood: lt < 9.9 ? 'shock' : 'tiny', armL: puh ? [-1.6, 0, 0.55] : [-1.0, 0, 0.3], armR: [-0.9, 0, -0.25], headYaw: -0.5, headTilt: puh ? 0.15 : 0, look: -0.8, noBlink: lt < 9.9 });
          cat.update(gt, { yaw: 0.6, tilt: -0.3, look: 0.8, eyes: 'happy' }); cat.raw.bodyPivot.position.y -= 0.1;
          L(() => { if (lt < 9.9) return; const [x, y] = proj(girl.headG, [0, 1.0, 0]); pill('噗——', x + 80, y - 30, 52, '#ffffff', '#e8587e', lt - 9.9); });
          camPos = [1.5, 3.0, 4.8]; camTgt = [0.7, 2.45, -0.9]; camera.fov = 34;
          bokeh.enabled = true; bokeh.uniforms.focus.value = 4.4; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.01;
        }
      }
      break;
    }
    case 'd9': {   // 金色早晨. A 走廊: 门从里面打开, 你戴着帽子走出来 / B 厨房: 妈妈回头, 你笑了
      if (lt < 3.0) {
        house.visible = true; look('gold'); win(winTexA, 'gold'); hallOn(0.3);
        winL.color.set('#ffe2a8'); winL.position.set(1.0, 2.6, -2.2); winL.intensity = 6; winL.distance = 7;
        const op = at(lt, 0.3, 1.0); door.rotation.y = 1.3 * op; door.userData.sign.visible = false;
        capOnChair.visible = false;
        const walk = at(lt, 0.7, 2.6);
        dW.visible = true; dW.position.set(lerp(0.9, -1.2, walk), 0, lerp(1.0, 1.6, walk)); dW.rotation.set(0, -Math.PI / 2 + 0.5 * walk, 0);
        girl.update(lt, { mood: 'soft', walk: walk > 0 && walk < 1 ? 1 : 0, look: 0.4, headYaw: 0.2 });
        girl.hat.visible = true; girl.clip.visible = false;
        cat.root.visible = true; cat.root.scale.setScalar(0.5); cat.root.position.set(lerp(1.6, -0.6, at(lt, 0.9, 2.8)), 0, lerp(0.6, 0.9, walk)); cat.root.rotation.y = -Math.PI / 2;
        cat.update(gt, { walk: lt > 0.9 && lt < 2.8 ? 1 : 0, tailPose: 'up', yaw: 0.2 });
        camPos = [-2.6, 1.2, 6.8]; camTgt = [-0.4, 2.3, 1.2]; camera.fov = 40;   // 低机位仰拍: 你自己走出来
        bloom.strength = 0.4;
      } else {
        ss = 3.0;
        kitchen.visible = true; look('gold'); win(winTexC, 'gold'); G.uWarm.value = 0.5; bloom.strength = 0.35;
        pendL.color.set('#ffd9a0'); pendL.position.set(0, 3.3, 0.2); pendL.intensity = 6; pendL.distance = 9;
        winL.color.set('#ffe2a8'); winL.position.set(-0.9, 2.5, -1.8); winL.intensity = 6; winL.distance = 7;
        const turn = at(lt, 3.2, 3.8);
        mom.root.position.set(-0.75, 0, -0.95); mom.root.rotation.y = lerp(-0.9, 0.45, turn);
        panBatter.visible = true;
        momIdle({ mood: lt < 4.4 ? 'shock' : 'smile', tears: 0.7 * at(lt, 4.6, 5.6), red: 0.5 * at(lt, 4.6, 5.6), armR: [-1.0, 0.2, -0.5], armL: mixPose(POSE.idle, [-0.6, 0.55, -2.0], at(lt, 5.2, 5.6)), headYaw: 0.25, look: 0.8 });
        holdPan(mom, 1, mom.root.rotation.y + 0.3);
        const walk = at(lt, 3.0, 3.9);
        dW.visible = true; dW.position.set(lerp(2.4, 0.85, walk), 0, lerp(0.2, -0.85, walk)); dW.rotation.set(0, lerp(-1.4, -0.55, walk), 0);
        girl.update(lt, { mood: lt > 4.0 ? 'laugh' : 'soft', walk: walk > 0 && walk < 1 ? 1 : 0, wave: lt > 4.0 && lt < 5.2, look: -0.8, headYaw: -0.2 });
        girl.hat.visible = true; girl.clip.visible = false;
        catLie(1.3, 1.37, 0.35, -0.5, gt, { down: 0.1, s: 0.42, eyes: lt > 4.2 ? 'happy' : 'normal', yaw: -0.4 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('妈，早！我还想吃饼。', x - 40, y - 20, 38, lt - 4.0); });
        hearts.forEach((h, i) => { const u = (lt * 0.35 + i / 16) % 1; h.visible = lt > 4.2; h.position.set(Math.sin(i * 2.1) * 1.6, 2.0 + u * 2.6, -0.9 + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); });
        const u = at(lt, 3.0, dur);
        camPos = [lerp(0.6, 0.1, u), 2.9, lerp(7.0, 6.0, u)]; camTgt = [0.0, 2.45, -0.9]; camera.fov = 34;
      }
      break;
    }
    case 'reveal': {   // 早饭桌 (中岛): 你问; 妈妈笑着从围裙口袋里拿出一张旧照片 (背面写着 1996 · 第 9 天)
      kitchen.visible = true; look('gold'); win(winTexC, 'gold'); G.uWarm.value = 0.5;
      pendL.color.set('#ffd9a0'); pendL.position.set(0, 3.3, 0.2); pendL.intensity = 5; pendL.distance = 9;
      winL.color.set('#ffe2a8'); winL.position.set(-0.9, 2.5, -1.8); winL.intensity = 5; winL.distance = 7;
      stools.forEach(s => s.visible = true); pan.visible = false;
      dW.visible = true; dW.position.set(0.75, -0.62, -0.95); dW.rotation.set(0, -0.3, 0);
      girl.update(lt, { mood: lt < 3.4 ? 'normal' : 'soft', sit: 1, look: -0.8, headYaw: -0.35, headTilt: 0.12, armL: [-1.1, 0, 0.2], armR: [-1.1, 0, -0.2] });
      girl.hat.visible = true; girl.clip.visible = false;
      mom.root.position.set(-0.75, -0.08, -0.95); mom.root.rotation.y = 0.3;
      const take = at(lt, 3.6, 4.4);
      momIdle({ mood: lt < 3.6 ? 'smile' : 'soft', sit: 1, tears: 0.35 * at(lt, 4.5, 5.5), armR: mixPose([-1.0, 0.2, -0.4], [-1.25, 0.1, -0.2], take), armL: [-1.0, 0.2, -0.4], headYaw: lt < 3.6 ? 0.35 : 0.1, headPitch: lt < 3.6 ? 0 : 0.25, look: lt < 3.6 ? 0.7 : 0, lookY: lt < 3.6 ? 0 : 0.7 });
      if (take > 0) { oldPhoto.visible = true; kitchen.add(oldPhoto); const sl = at(lt, 4.2, 5.0); oldPhoto.scale.setScalar(1.5); oldPhoto.position.set(lerp(-0.5, -0.1, sl), 1.385, lerp(-0.05, 0.32, sl)); oldPhoto.rotation.set(-Math.PI / 2, 0, lerp(0.4, -0.12, sl)); }
      plateStack.position.set(0, 1.37, 0.15);
      catLie(1.4, 1.37, 0.3, -0.6, gt, { down: 0.1, s: 0.42, yaw: -0.3, eyes: 'happy' });
      L(() => { if (lt > 3.4) return; const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('妈，你怎么知道要这样陪我？', x - 60, y - 30, 34, lt - 0.4); });
            if (lt < 3.6) { camPos = [0.0, 2.75, 6.2]; camTgt = [0.0, 2.2, -0.9]; camera.fov = 34; }
      else { ss = 3.6; const u = at(lt, 3.6, dur); camPos = [lerp(0.2, 0.0, u), lerp(3.6, 3.3, u), lerp(4.0, 3.3, u)]; camTgt = [-0.3, 1.85, -0.25]; camera.fov = 36;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.4; bokeh.uniforms.aperture.value = 0.006; bokeh.uniforms.maxblur.value = 0.012; }
      plateStack.position.set(1.15, 1.37, 0.15);
      break;
    }
    case 'photo': {   // 旧照片 (同一个厨房, 三十年前): 小时候的妈妈头顶一张饼在笑, 年轻的外婆举着锅也在笑
      kitchen.visible = true; look('day'); win(winTexC, 'day'); G.uSepia.value = 0.85; G.uVig.value = 0.7; G.uWarm.value = 0.3; fridgeMagnets.visible = false;
      pendL.color.set('#ffd9a0'); pendL.position.set(0, 3.3, 0.2); pendL.intensity = 6; pendL.distance = 9;
      batter.visible = false; pancakeStack.visible = true;
      const alive = at(lt, 2.0, 2.6);   // 照片 "活" 过来一下
      kidMom.root.position.set(-0.25, 0.5, -0.75); kidMom.root.rotation.y = 0.1; stools[0].visible = true; stools[0].position.set(-0.25, 0, -0.75);
      kidMom.update(2.0 + alive * (lt - 2.0), { mood: 'laugh', armL: [-0.3, -1.4 - 0.2 * alive * Math.sin(lt * 9), -0.5], armR: [-0.3, -1.4, -0.5], headTilt: 0.15 + 0.05 * alive * Math.sin(lt * 7), headYaw: 0.1 });
      youngGran.root.position.set(1.0, 0, -1.05); youngGran.root.rotation.y = -0.35;
      panBatter.visible = false;
      youngGran.update(2.0 + alive * (lt - 2.0), { mood: 'laugh', armL: [-0.5, 0.5, -1.8], armR: [-0.7, -0.4, -0.6], headTilt: -0.12, headYaw: -0.25, look: -0.6 });
      holdPan(youngGran, 1, youngGran.root.rotation.y + 1.3);
      camPos = [0.35, 3.4, 5.8]; camTgt = [0.35, 2.3, -0.8]; camera.fov = 34; amp = 0.0; punch = 0;
      break;
    }
    case 'end': {   // 粉色台子: 你和妈妈都顶着饼, 小猫也顶着一张小饼
      stage.visible = true; look('day'); setSky('#f597bc', '#ffd0e0'); petals.visible = true; G.uWarm.value = 0.25;
      const drop = (t0) => (1 - bounce((lt - t0) / 0.7)) * 5;
      dW.visible = true; dW.position.set(-0.85, drop(0.1) * 0.7, 0); dW.rotation.set(0, 0.3, 0);
      girl.update(lt, { mood: 'laugh', wave: true, look: 0.3, headYaw: 0.2 }); girl.hat.visible = false; girl.clip.visible = true;
      girl.headG.add(girlCake); girlCake.visible = true; girlCake.position.set(0, 1.0, 0); girlCake.rotation.set(0.35, 0, -0.1 + 0.05 * Math.sin(lt * 3));
      mom.root.position.set(0.85, drop(0.35) * 0.7, -0.1); mom.root.rotation.y = -0.3;
      momIdle({ mood: 'laugh', armL: POSE.idle, armR: [0, -2.4 + 0.3 * Math.sin(lt * 8), -0.3], headYaw: -0.2, look: -0.4 });
      mom.headG.add(momCake2); momCake2.visible = true; momCake2.position.set(0, 1.04, 0); momCake2.rotation.set(0.35, 0, 0.08 + 0.05 * Math.sin(lt * 3 + 1));
      cat.root.visible = true; cat.root.scale.setScalar(0.55); cat.root.position.set(0.0, 0, 0.9); cat.root.rotation.y = 0.15 * Math.sin(lt);
      cat.update(gt, { dropY: drop(0.6), eyes: 'happy', hop: lt > 1.4 ? 0.4 : 0, yaw: 0.2 * Math.sin(lt * 1.5), tilt: 0.12 * Math.sin(lt * 2), tailPose: 'up' });
      cat.raw.headPivot.add(catCake); catCake.visible = true; catCake.position.set(0, 1.25, 0.1);
      hearts.forEach((h, i) => { const u = (lt * 0.3 + i / 16) % 1; h.visible = true; h.position.set(Math.sin(i * 2.1) * 2.4, 0.5 + u * 4.2, -0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.4, 11.5]; camTgt = [0, 3.5, 0]; G.uVig.value = 0.2; camera.fov = 34;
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
  // 道具归位 (上一帧可能挂在手上)
  for (const [o, p] of [[pan, kitchen], [tray, house], [schoolbag, house]]) if (o.parent !== p) p.add(o);
  pan.position.set(-0.6, 1.5, -0.1); pan.rotation.set(0, 0, 0);
  const { camPos, camTgt } = setup(sc, lt, gt);
  // 镜头: 每个镜头轻轻冲进去再回弹 + 缓推 + 手持呼吸感
  const sl = lt - ss;
  const push = 1 - 0.05 * (sl / sc.d) - punch * (1 - back(sl / 0.5));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const a = amp * dir.length() / 8 + 0.008;
  pos.x += a * Math.sin(gt * 0.7 + i); pos.y += a * 0.6 * Math.sin(gt * 1.1 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt); if (roll) camera.rotateZ(roll);
  camera.updateMatrixWorld();
  for (const p of [motes, petals, flourPuff, steam]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  if (sc.n === 'photo') {   // 旧照片: 拍立得白边 + 微微倾斜, 慢慢推近
    const k = lerp(0.72, 0.88, smooth(lt / sc.d)), rot = lerp(-0.05, -0.015, smooth(lt / sc.d));
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#c98e6a'); bg.addColorStop(1, '#a8714f'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(540, 800); ctx.rotate(rot); ctx.scale(k, k);
    const pw = 960, ph = 1180;
    ctx.shadowColor = 'rgba(40,20,10,0.5)'; ctx.shadowBlur = 40; ctx.fillStyle = '#fbf4e4'; ctx.fillRect(-pw / 2 - 40, -ph / 2 - 40, pw + 80, ph + 240); ctx.shadowBlur = 0;
    ctx.drawImage(renderer.domElement, (W - pw) / 2, (H - ph) / 2 - 80, pw, ph, -pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = 'rgba(255,240,210,0.08)'; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    txt('1996 · 第 9 天  她终于笑了', 0, ph / 2 + 100, 54, '#7a5a4a');
    ctx.restore();
  } else ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (sc.n === 'open') {   // 标题卡 (白色圆角卡片)
    const a = back((lt - 0.3) / 0.5), fade = 1 - smooth((lt - 3.3) / 0.4);
    if (lt > 0.3) {
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(540, 560); ctx.scale(a, a);
      ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 40); ctx.fill();
      txt('假如你第一次失恋', 0, -55, 74, INK); txt('妈妈会怎么做？', 0, 55, 86, '#e8588a'); ctx.restore();
      ctx.globalAlpha = fade * smooth((lt - 1.0) / 0.5); txt('—— 9 天 ——', 540, 790, 52, '#ffe14a', INK, 10); ctx.globalAlpha = 1;
    }
  }
  if (sc.n === 'end') {
    const l1 = smooth((lt - 0.3) / 0.6), l2 = smooth((lt - 1.6) / 0.6), l3 = smooth((lt - 2.9) / 0.6);
    ctx.globalAlpha = l1; txt('心碎不用马上修好，', 540, 420, 70, '#ffffff', '#a2285e', 12); txt('有人陪着，就会慢慢长好。', 540, 515, 66, '#ffffff', '#a2285e', 12);
    ctx.globalAlpha = l2; txt('有些温柔，是一代一代传下来的。', 540, 640, 48, INK, '#ffffff', 10);
    ctx.globalAlpha = l3; const s = 1 + 0.04 * Math.sin(lt * 4);
    pill('今天，抱抱妈妈吧 ♥', 540, 780, 56 * s, '#e8588a', '#fff', lt - 2.9);
    ctx.globalAlpha = l3 * 0.9; txt('Go hug your mom today.', 540, 880, 34, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaptions(sc, lt);
  drawDanmaku(gt);
  // 转场: 每段开头白闪 (叮); 段内切镜轻闪
  if (lt < 0.25 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - lt / 0.25)})`; ctx.fillRect(0, 0, W, H); }
  if (ss > 0 && lt - ss < 0.12 && lt >= ss) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (lt - ss) / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (sc.n === 'd8' && lt > 7.1 && lt < 7.35) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - (lt - 7.1) / 0.25)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].d;
window.STARTS = Object.fromEntries(SCENES.map((s, i) => [s.n, STARTS[i]]));
window.READY = true;
