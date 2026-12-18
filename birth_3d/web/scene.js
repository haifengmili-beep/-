// 《她也是妈妈的孩子》 3D 剧情短片 — 女儿生孩子那天, 妈妈在产房外哭得最厉害. window.renderAt(t) 决定性渲染一帧.
// 母题: 所有人都在等一个孩子出生, 只有她在等“她的孩子”平安出来. 二十八年前她一个人生孩子 → 发誓不让女儿吃苦 → 这一关替不了.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makePerson, POSE, mixPose } from './lib.js';
import { makeGirl } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');

// ------------------------------------------------------------------ 剧本 / 时间线
// 字幕: [起, 止, 中文行[], 英文, 行间隔]
const SCENES = [
  { n: 'hook', d: 3.5, night: true, caps: [   // 冷开场: 先给结论, 3 秒内抓住人
    [0.4, 3.5, ['女儿生孩子那天，', '哭得最厉害的，是门外的她。'], 'The day her daughter gave birth, the one who cried hardest was outside the door.', 0.9]] },
  { n: 'hall', d: 7.0, night: true, caps: [
    [0.4, 2.4, ['凌晨两点，产房外。'], '2 a.m., outside the delivery room.'],
    [2.6, 4.7, ['婆婆在打电话报喜，', '丈夫走过来，又走过去。'], 'The mother-in-law is phoning the good news. The husband paces back and forth.', 0.5],
    [4.9, 7.0, ['只有她，坐在最角落，', '两只手攥着一个旧布包。'], 'Only she sits in the corner, clutching an old cloth bag.', 0.6]] },
  { n: 'wait', d: 8.0, night: true, caps: [
    [1.0, 4.3, ['婆婆：“头胎都这样，', '熬一熬就过去了。”'], 'Mother-in-law: “First babies are always like this. She\'ll get through it.”', 0.5],
    [4.6, 8.0, ['她“嗯”了一声，', '眼泪就掉下来了。'], '“Mm,” she said. And the tears fell.', 0.7]] },
  { n: 'past', d: 10.0, night: true, memory: true, chapter: '二十八年前 · 县医院', caps: [
    [0.5, 3.3, ['二十八年前，也是冬天。'], 'Twenty-eight years ago. Also winter.'],
    [3.5, 6.5, ['她生女儿那天，丈夫在外地，', '她自己的妈妈，早就不在了。'], 'Her husband was away. Her own mother was long gone.', 0.7],
    [6.7, 10.0, ['隔壁床都有妈妈陪着。', '她一个人咬着被角，一声没吭。'], 'Every other bed had a mother beside it. She bit the blanket and made no sound.', 0.8]] },
  { n: 'vow', d: 8.5, night: true, memory: true, caps: [
    [0.4, 2.9, ['护士：“女孩，要看看吗？”'], 'Nurse: “It\'s a girl. Want to see her?”'],
    [3.1, 8.5, ['她看了一眼，心里说：', '“我吃过的苦，', '绝不让她再吃一遍。”'], '“The pain I went through — she will never go through it again.”', 0.8]] },
  { n: 'carry', d: 6.5, night: true, memory: true, caps: [
    [0.4, 5.5, ['女儿发烧，', '她背着走了三里路。'], 'When her daughter had a fever, she carried her three miles on her back.', 0.7]] },
  { n: 'clinic', d: 5.0, night: true, memory: true, caps: [   // 伏笔: 捂眼睛 (产房外那句“都要我捂着眼睛的”在这里埋下)
    [0.3, 5.0, ['打针的时候，她捂着女儿的眼睛：', '“不怕，妈在。”'], 'At every shot, she covered her daughter\'s eyes: “Don\'t be scared. Mom\'s here.”', 0.9]] },
  { n: 'smile', d: 8.5, night: true, memory: true, caps: [
    [0.4, 4.0, ['女儿考上大学那天，', '她一个人在楼道里哭了很久。'], 'The day her daughter got into college, she cried alone in the stairwell.', 0.7],
    [4.3, 8.5, ['转身进门，脸上全是笑。', '女儿一直以为，妈妈是不会哭的。'], 'Then she walked in smiling. Her daughter always thought Mom never cried.', 0.8]] },
  { n: 'mama', d: 10.5, night: true, caps: [
    [0.7, 3.1, ['产房里，传来一声——'], 'From the delivery room came a cry —'],
    [3.3, 5.6, ['婆婆：“亲家，你这是……”'], 'Mother-in-law: “What\'s wrong?”'],
    [5.8, 10.5, ['“我闺女怕疼……', '她从小打针，都要我捂着眼睛的……”'], '“My girl is scared of pain... She needed me to cover her eyes for every shot...”', 0.9]] },
  { n: 'born', d: 10.5, caps: [
    [0.5, 3.3, ['早上六点十七分，门开了。'], '6:17 a.m. The door opened.'],
    [3.5, 5.8, ['所有人都围了上去。'], 'Everyone rushed over.'],
    [6.0, 10.5, ['只有她拉住医生：', '“大夫，我闺女呢？', '我闺女好不好？”'], 'Only she grabbed the doctor: “Doctor, where\'s my daughter? Is she okay?”', 0.7]] },
  { n: 'ward', d: 17.0, caps: [
    [0.4, 3.6, ['她没说话，倒了半杯红糖水，', '吹凉了，一勺一勺喂她。'], 'She said nothing. She poured brown-sugar water, cooled it, and fed her spoon by spoon.', 0.7],
    [3.8, 6.9, ['“这是你出生那天穿的，', '妈给你留了二十八年。”'], '“You wore these the day you were born. I kept them for 28 years.”', 0.6],
    [7.1, 10.9, ['“本来想留给孩子穿……', '可你再大，也是妈的孩子啊。”'], '“I meant them for the baby... but no matter how old you are, you\'re still my child.”', 0.9],
    [11.1, 14.4, ['女儿：“妈，那年……', '你一个人，疼不疼啊？”'], 'Daughter: “Mom... that year, all alone... did it hurt?”', 0.9],
    [14.6, 17.0, ['妈妈笑了笑：“早忘了。”'], 'Mom smiled. “I\'ve forgotten.”']] },
  { n: 'end', d: 7.5, caps: [] },
];
const TL = await (await fetch('/timeline.json')).json();
{ const ALL = Object.fromEntries(SCENES.map(s => [s.n, s])); SCENES.length = 0;
  for (const t of TL.scenes) SCENES.push({ ...ALL[t.n], d: t.d }); }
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
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*(0.035 + 0.04*uSepia);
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
  else { gr.addColorStop(0, '#1d2458'); gr.addColorStop(1, '#5b4f9a'); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'dawn') { g.fillStyle = 'rgba(255,240,190,0.95)'; g.beginPath(); g.arc(360, 250, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,180,0.35)'; g.beginPath(); g.arc(360, 250, 80, 0, 7); g.fill(); }
  else {
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * 160, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); g.fillStyle = `rgba(255,255,240,${a})`; g.fillRect(x, y, 3, 3); }
    g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(400, 80, 34, 0, 7); g.fill(); g.fillStyle = '#1d2458'; g.beginPath(); g.arc(386, 70, 30, 0, 7); g.fill();
  }
  const cols = mode === 'dawn' ? ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea'] : ['#3c3a78', '#4a3f86', '#35467e', '#503c7a'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 4 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) {
      const on = r() < 0.45; g.fillStyle = mode === 'dawn' ? 'rgba(255,255,255,0.8)' : on ? (r() < 0.5 ? '#ffd98a' : '#ffb7c9') : 'rgba(20,20,50,0.6)'; g.fillRect(wx, wy, 7, 12); } }
  if (mode === 'snow') { const rs = rng(5); g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) { const x = rs() * w, y = (rs() * h + t * (30 + rs() * 30)) % h; g.beginPath(); g.arc(x + 8 * Math.sin(t + i), y, 2 + rs() * 2.5, 0, 7); g.fill(); } }
}
const plankTex = (c = '#d49a70') => { const t = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; };
const tileTex = (a, b, n = 8) => { const t = canvasTex(256, 256, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 256 / n, y * 256 / n, 256 / n, 256 / n); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// ------------------------------------------------------------------ 场景 1: 医院走廊 (产房门 + 一排椅子 + 窗 + 钟)
const hall = new THREE.Group(); scene.add(hall);
let hallWinTex, clockTex, doorPanels = [], doorSign, doorBehind;
{
  const ft = tileTex('#dfe6f2', '#cfd8ea', 8); ft.repeat.set(6, 4);
  const fl = mesh(new THREE.PlaneGeometry(20, 12), std('#ffffff', { map: ft }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.z = 2; hall.add(fl);
  const up = std('#f5efe6'), low = std('#a9dcc8');
  // 后墙: 产房门洞 x ∈ [1.7, 3.3]
  for (const [w, x] of [[9.7, -3.15], [5.7, 6.15]]) {
    const a = mesh(new THREE.PlaneGeometry(w, 4.2), up, false, true); a.position.set(x, 3.9, -2.6); hall.add(a);
    const b = mesh(new THREE.PlaneGeometry(w, 1.8), low, false, true); b.position.set(x, 0.9, -2.6); hall.add(b);
    const rail = box(w, 0.1, 0.12, '#ffffff', 0.03); rail.position.set(x, 1.82, -2.55); hall.add(rail);
  }
  const lintel = mesh(new THREE.PlaneGeometry(1.6, 2.6), up, false, true); lintel.position.set(2.5, 4.7, -2.6); hall.add(lintel);
  const lw = mesh(new THREE.PlaneGeometry(10, 6), std('#ece4f2'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.2, 3, 1.5); hall.add(lw);
  // 产房门: 两扇对开 (带圆窗), 门后是亮着的产房
  doorBehind = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.4, 2.0), new THREE.MeshStandardMaterial({ color: '#f2fbff', emissive: '#d8f0ff', emissiveIntensity: 0.9, side: THREE.BackSide }));
  doorBehind.position.set(2.5, 1.7, -3.62); hall.add(doorBehind);
  for (const [w, h, x, y] of [[0.14, 3.5, 1.63, 1.75], [0.14, 3.5, 3.37, 1.75], [1.88, 0.16, 2.5, 3.46]]) { const f = box(w, h, 0.2, '#d8dde6', 0.03); f.position.set(x, y, -2.55); hall.add(f); }
  for (const [hx, dir] of [[1.7, 1], [3.3, -1]]) {
    const piv = new THREE.Group(); piv.position.set(hx, 0, -2.58); hall.add(piv);
    const p = box(0.79, 3.36, 0.08, '#cfe9f2', 0.03); p.position.set(dir * 0.4, 1.7, 0); piv.add(p);
    const kick = box(0.79, 0.35, 0.09, '#9fc6d6', 0.02); kick.position.set(dir * 0.4, 0.2, 0.005); piv.add(kick);
    const port = mesh(new THREE.CircleGeometry(0.17, 24), glow('#eaf7ff')); port.position.set(dir * 0.4, 2.35, 0.046); piv.add(port);
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 24), std('#ffffff')); ring.position.set(dir * 0.4, 2.35, 0.05); piv.add(ring);
    const push = box(0.06, 0.4, 0.04, '#c0c8d2', 0.01); push.position.set(dir * 0.7, 1.5, 0.06); piv.add(push);
    piv.userData.dir = dir; doorPanels.push(piv);
  }
  // 门上方的牌子 “产房” + 红色指示灯 “分娩中”
  const signT = textTex(256, 96, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#3a7fd0'; g.font = 'bold 60px "WenQuanYi Zen Hei"'; g.fillText('产  房', 128, 52); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.42), new THREE.MeshStandardMaterial({ map: signT })); sign.position.set(2.5, 4.05, -2.58); hall.add(sign);
  const litT = textTex(256, 80, (g) => { g.fillStyle = '#e8333f'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#ffffff'; g.font = 'bold 50px "WenQuanYi Zen Hei"'; g.fillText('分娩中', 128, 43); });
  doorSign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.25), new THREE.MeshStandardMaterial({ map: litT, emissive: '#ffffff', emissiveMap: litT, emissiveIntensity: 1 }));
  doorSign.position.set(2.5, 3.66, -2.56); hall.add(doorSign);
  // 一排连排椅 (粉色)
  const seatM = std('#f4a3b8'), legM = std('#c0c8d2');
  for (let i = 0; i < 4; i++) {
    const x = -2.6 + i * 0.68;
    const s = box(0.62, 0.08, 0.52, seatM, 0.04); s.position.set(x, 0.46, -2.1); hall.add(s);
    const bk = box(0.62, 0.6, 0.08, seatM, 0.04); bk.position.set(x, 0.82, -2.38); bk.rotation.x = -0.08; hall.add(bk);
  }
  const beam = box(2.8, 0.08, 0.1, legM, 0.02); beam.position.set(-1.58, 0.3, -2.15); hall.add(beam);
  for (const x of [-2.75, -0.45]) { const l = box(0.08, 0.3, 0.4, legM, 0.02); l.position.set(x, 0.15, -2.15); hall.add(l); }
  // 窗 (椅子上方) + 钟 + 宣传画 + 洗手液
  hallWinTex = canvasTex(512, 384, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: hallWinTex })); win.position.set(-1.5, 3.25, -2.58); hall.add(win);
  for (const [w, h, x, y] of [[2.1, 0.1, -1.5, 3.95], [2.1, 0.1, -1.5, 2.55], [0.1, 1.5, -2.5, 3.25], [0.1, 1.5, -0.5, 3.25], [0.06, 1.3, -1.5, 3.25]]) { const f = box(w, h, 0.1, '#ffffff', 0.02); f.position.set(x, y, -2.55); hall.add(f); }
  clockTex = canvasTex(128, 128, () => {});
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ map: clockTex })); ck.position.set(0.55, 3.9, -2.57); hall.add(ck);
  const poster = textTex(200, 260, (g) => { g.fillStyle = '#fff3f6'; g.fillRect(0, 0, 200, 260); g.fillStyle = '#f27aa0'; g.fillRect(0, 0, 200, 50);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px "WenQuanYi Zen Hei"'; g.fillText('母婴安康', 100, 27);
    g.fillStyle = '#f7c1d3'; g.beginPath(); g.arc(100, 140, 52, 0, 7); g.fill(); g.fillStyle = '#ff6f9e'; g.font = '64px sans-serif'; g.fillText('♥', 100, 146);
    g.fillStyle = '#9aa0b8'; for (let y = 210; y < 250; y += 14) g.fillRect(30, y, 140, 6); });
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.78), new THREE.MeshStandardMaterial({ map: poster })); pp.position.set(0.55, 2.6, -2.57); hall.add(pp);
  const disp = box(0.18, 0.3, 0.12, '#ffffff', 0.03); disp.position.set(4.0, 1.4, -2.5); hall.add(disp);
  // 天花板灯条
  for (const x of [-2, 1.5]) { const fx = box(1.4, 0.06, 0.3, '#f2f6ff', 0.02); fx.position.set(x, 5.6, -0.5); hall.add(fx); }
  const plant = box(0.45, 0.5, 0.45, '#8fd6c8', 0.06); plant.position.set(-2.85, 0.25, -0.9); hall.add(plant);
  for (let i = 0; i < 5; i++) { const l = box(0.11, 0.7, 0.11, '#5aae73', 0.04); l.position.set(-2.95 + i * 0.05, 0.8, -0.9); l.rotation.z = -0.5 + i * 0.25; hall.add(l); }
}

// ------------------------------------------------------------------ 场景 2: 二十八年前的县医院病房 (绿墙裙 + 铁床 + 晃的灯泡 + 雪)
const oldWard = new THREE.Group(); scene.add(oldWard);
let oldWinTex, bulbG, oldBeds = [];
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), std('#b4aa98'), false, true); fl.rotation.x = -Math.PI / 2; oldWard.add(fl);
  const up = mesh(new THREE.PlaneGeometry(14, 4), std('#efe6cf'), false, true); up.position.set(0, 3.6, -2.8); oldWard.add(up);
  const low = mesh(new THREE.PlaneGeometry(14, 1.6), std('#7fae8e'), false, true); low.position.set(0, 0.8, -2.79); oldWard.add(low);
  const line = box(14, 0.06, 0.05, '#5d8c6d', 0.01); line.position.set(0, 1.6, -2.76); oldWard.add(line);
  const lw = mesh(new THREE.PlaneGeometry(10, 6), std('#e6dcc2'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-5, 3, 1.5); oldWard.add(lw);
  oldWinTex = canvasTex(512, 384, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ map: oldWinTex })); win.position.set(1.9, 3.0, -2.78); oldWard.add(win);
  for (const [w, h, x, y] of [[1.8, 0.1, 1.9, 3.75], [1.8, 0.1, 1.9, 2.25], [0.1, 1.6, 1.0, 3.0], [0.1, 1.6, 2.8, 3.0], [0.06, 1.4, 1.9, 3.0], [1.6, 0.06, 1.9, 3.0]]) { const f = box(w, h, 0.1, '#6f9c7d', 0.02); f.position.set(x, y, -2.74); oldWard.add(f); }
  const cal = textTex(200, 240, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#d0283e'; g.fillRect(0, 0, 200, 60);
    g.fillStyle = '#ffffff'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.fillText('1998', 100, 32); g.fillStyle = '#5a3e52'; g.font = 'bold 90px "WenQuanYi Zen Hei"'; g.fillText('12', 100, 140);
    g.font = '28px "WenQuanYi Zen Hei"'; g.fillText('腊月 · 冬至', 100, 205); });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshStandardMaterial({ map: cal })); cp.position.set(-0.6, 3.1, -2.77); oldWard.add(cp);
  const iron = std('#e8eef4', { metalness: 0.3, roughness: 0.5 });
  const mkBed = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); oldWard.add(g);
    for (const z of [-2.35, 0.6]) {
      for (const sx of [-1, 1]) { const p = box(0.07, z < 0 ? 1.6 : 1.1, 0.07, iron, 0.02); p.position.set(sx * 0.82, z < 0 ? 0.8 : 0.55, z); g.add(p); }
      for (const y of z < 0 ? [1.55, 1.25, 0.95] : [1.05, 0.8]) { const r = box(1.7, 0.05, 0.05, iron, 0.02); r.position.set(0, y, z); g.add(r); }
    }
    for (const sx of [-1, 1]) { const s = box(0.05, 0.05, 3.0, iron, 0.02); s.position.set(sx * 0.82, 0.58, -0.88); g.add(s); }
    const mat_ = box(1.6, 0.22, 2.9, '#f4f1ea', 0.08); mat_.position.set(0, 0.72, -0.88); g.add(mat_);
    const pil = box(0.9, 0.18, 0.45, '#ffffff', 0.08); pil.position.set(0, 0.92, -2.0); g.add(pil);
    const stripe = canvasTex(64, 64, (c) => { c.fillStyle = '#f4f4f8'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#8fb4e0'; for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 64, 5); });
    stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping; stripe.repeat.set(2, 3);
    const blanket = box(1.7, 0.3, 1.75, std('#ffffff', { map: stripe }), 0.1); blanket.position.set(0, 1.2, -0.3); g.add(blanket);
    g.userData.blanket = blanket; oldBeds.push(g); return g;
  };
  mkBed(0.1); mkBed(-3.3);
  const stand = box(0.6, 0.7, 0.5, '#c9a77c', 0.04); stand.position.set(1.4, 0.35, -2.2); oldWard.add(stand);
  const thermos = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 16), std('#e0505e')); thermos.position.set(1.3, 0.95, -2.2); oldWard.add(thermos);
  const flw = mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.16, 16), std('#ffd24a')); flw.position.set(1.3, 0.95, -2.2); oldWard.add(flw);
  // 吊着的灯泡 (会晃)
  bulbG = new THREE.Group(); bulbG.position.set(0.1, 5.6, -0.8); oldWard.add(bulbG);
  const cord = box(0.02, 1.8, 0.02, '#3a2e34', 0.005); cord.position.y = -0.9; bulbG.add(cord);
  const shade = mesh(new THREE.ConeGeometry(0.32, 0.22, 16, 1, true), std('#e8e0c8', { side: THREE.DoubleSide })); shade.position.y = -1.85; bulbG.add(shade);
  const bulb = mesh(new THREE.SphereGeometry(0.1, 12, 8), glow('#fff1c8')); bulb.position.y = -1.98; bulbG.add(bulb);
}

// ------------------------------------------------------------------ 场景 3: 雪夜小路 (路灯 + 小平房)
const road = new THREE.Group(); scene.add(road);
let roadLamps = [];
{
  const sn = mesh(new THREE.PlaneGeometry(40, 16), std('#eef1fb'), false, true); sn.rotation.x = -Math.PI / 2; road.add(sn);
  const path = mesh(new THREE.PlaneGeometry(40, 1.8), std('#c9c6d8'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.005, 0.2); road.add(path);
  const r = rng(8);
  for (let i = 0; i < 7; i++) {
    const x = -12 + i * 4, hh = 2.2 + r() * 1.2;
    const hs = box(3.0, hh, 2.0, ['#d9c3a8', '#c9b49c', '#d6bfa6'][i % 3], 0.04); hs.position.set(x, hh / 2, -3.2); road.add(hs);
    const rf = box(3.3, 0.3, 2.3, '#ffffff', 0.08); rf.position.set(x, hh + 0.15, -3.2); road.add(rf);
    const wn = mesh(new THREE.PlaneGeometry(0.7, 0.6), glow(r() < 0.7 ? '#ffd58a' : '#6a6a90')); wn.position.set(x - 0.5, hh * 0.55, -2.19); road.add(wn);
    const dr = box(0.6, 1.3, 0.05, '#8f5a40', 0.02); dr.position.set(x + 0.7, 0.65, -2.18); road.add(dr);
  }
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(-8 + i * 4.2, 0, 1.3); road.add(g);
    const pole = box(0.1, 3.6, 0.1, '#4a4a60', 0.02); pole.position.y = 1.8; g.add(pole);
    const arm = box(0.6, 0.07, 0.07, '#4a4a60', 0.02); arm.position.set(-0.25, 3.55, 0); g.add(arm);
    const hd = box(0.3, 0.12, 0.2, '#4a4a60', 0.02); hd.position.set(-0.5, 3.48, 0); g.add(hd);
    const lit = mesh(new THREE.PlaneGeometry(0.24, 0.14), glow('#ffe1a0')); lit.rotation.x = Math.PI / 2; lit.position.set(-0.5, 3.41, 0); g.add(lit);
    const cone = mesh(new THREE.ConeGeometry(1.1, 3.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe1a0', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }), false, false);
    cone.position.set(-0.5, 1.7, 0); g.add(cone);
    roadLamps.push(g);
  }
}

// ------------------------------------------------------------------ 场景 4: 家门口 (剖面: 左边冷冷的楼道, 右边暖暖的家)
const entry = new THREE.Group(); scene.add(entry);
let entryDoor, letterMesh;
{
  const fl = mesh(new THREE.PlaneGeometry(5, 14), std('#8f99bd'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(-2.5, 0, 4); entry.add(fl);
  const fr = mesh(new THREE.PlaneGeometry(5, 14), std('#ffffff', { map: plankTex() }), false, true); fr.rotation.x = -Math.PI / 2; fr.position.set(2.5, 0, 4); entry.add(fr);
  const bl = mesh(new THREE.PlaneGeometry(5, 6), std('#7f8fc0'), false, true); bl.position.set(-2.5, 3, -2.6); entry.add(bl);
  const br = mesh(new THREE.PlaneGeometry(5, 6), std('#f4a9c4'), false, true); br.position.set(2.5, 3, -2.6); entry.add(br);
  const wm = std('#e9dff0');
  for (const [d, z, h, y] of [[2.05, -1.575, 6, 3], [1.6, 1.35, 6, 3], [1.1, 0, 2.5, 4.75]]) { const p = box(0.24, h, d, wm, 0.02); p.position.set(0, y, z); entry.add(p); }
  entryDoor = new THREE.Group(); entryDoor.position.set(0.0, 0, -0.55); entry.add(entryDoor);
  const dp = box(0.1, 3.45, 1.1, '#c98e6a', 0.03); dp.position.set(0, 1.73, 0.55); entryDoor.add(dp);
  for (const sx of [-1, 1]) { const k = box(0.1, 0.08, 0.08, '#e8b860', 0.03); k.position.set(sx * 0.08, 1.5, 0.95); entryDoor.add(k); }
  const fu = textTex(64, 64, (g) => { g.fillStyle = '#e0303e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd24a'; g.font = 'bold 44px "WenQuanYi Zen Hei"'; g.fillText('福', 32, 35); });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: fu })); fp.rotation.set(0, -Math.PI / 2, Math.PI / 4); fp.position.set(-0.06, 2.3, 0.55); entryDoor.add(fp);
  // 楼道: 小窗 + 冷色声控灯 + 楼梯扶手; 家里: 暖灯 + 鞋柜 + 墙上的奖状
  const win = mesh(new THREE.PlaneGeometry(1.2, 1.0), glow('#3b4380')); win.position.set(-2.6, 3.0, -2.58); entry.add(win);
  for (let i = 0; i < 6; i++) { const s = box(1.6, 0.2, 0.5, '#9ca6c8', 0.02); s.position.set(-3.6, 0.1 + i * 0.2, -2.3 + i * 0.0); s.scale.x = 1; s.position.x = -4.4 + i * 0.3; entry.add(s); }
  const rail = box(2.2, 0.06, 0.06, '#5a5f80', 0.02); rail.position.set(-3.6, 2.2, -1.9); rail.rotation.z = 0.35; entry.add(rail);
  const fix = box(0.5, 0.08, 0.3, '#eef2ff', 0.03); fix.position.set(-1.6, 4.4, -0.2); entry.add(fix);
  const cab = box(1.4, 0.9, 0.6, '#fff1f6', 0.05); cab.position.set(2.4, 0.45, -2.2); entry.add(cab);
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.14, 0.4, ['#f27aa0', '#7fb6ec', '#f6cf78'][i], 0.04); s.position.set(1.95 + i * 0.45, 0.97, -2.2); entry.add(s); }
  const awardT = textTex(200, 140, (g) => { g.fillStyle = '#fff4d6'; g.fillRect(0, 0, 200, 140); g.strokeStyle = '#e0303e'; g.lineWidth = 8; g.strokeRect(6, 6, 188, 128);
    g.fillStyle = '#e0303e'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.fillText('奖 状', 100, 60); g.fillStyle = '#9aa0b8'; g.fillRect(40, 92, 120, 8); });
  for (const [x, y] of [[1.9, 3.3], [2.9, 3.5]]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshStandardMaterial({ map: awardT })); a.position.set(x, y, -2.58); entry.add(a); }
  const mat_ = box(1.0, 0.03, 0.8, '#ff9fc2', 0.02); mat_.position.set(0.8, 0.015, 0); entry.add(mat_);
  const lT = textTex(256, 180, (g) => { g.fillStyle = '#d0283e'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#ffd24a'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 160);
    g.fillStyle = '#ffd24a'; g.font = 'bold 40px "WenQuanYi Zen Hei"'; g.fillText('录取通知书', 128, 92); });
  letterMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.44), new THREE.MeshStandardMaterial({ map: lT, side: THREE.DoubleSide })); scene.add(letterMesh);
}

// ------------------------------------------------------------------ 场景 5: 病房 (清晨阳光, 病床 + 婴儿床 + 吊瓶)
const ward = new THREE.Group(); scene.add(ward);
let wardWinTex, wardBlanket;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), std('#ffffff', { map: plankTex('#e2b48c') }), false, true); fl.rotation.x = -Math.PI / 2; ward.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(14, 7), std('#fbe0e6'), false, true); bw.position.set(0, 3.5, -2.8); ward.add(bw);
  const lw = mesh(new THREE.PlaneGeometry(10, 7), std('#f3d7f0'), false, true); lw.rotation.y = Math.PI / 2; lw.position.set(-3.4, 3.5, 1.5); ward.add(lw);
  wardWinTex = canvasTex(512, 384, () => {});
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshBasicMaterial({ map: wardWinTex })); win.position.set(-1.6, 3.2, -2.78); ward.add(win);
  for (const [w, h, x, y] of [[2.2, 0.1, -1.6, 4.05], [2.2, 0.1, -1.6, 2.35], [0.1, 1.8, -2.7, 3.2], [0.1, 1.8, -0.5, 3.2], [0.06, 1.6, -1.6, 3.2]]) { const f = box(w, h, 0.1, '#ffffff', 0.02); f.position.set(x, y, -2.74); ward.add(f); }
  for (const sx of [-1, 1]) { const c = box(0.5, 2.4, 0.08, '#ffc4da', 0.04); c.position.set(-1.6 + sx * 1.35, 3.0, -2.66); ward.add(c); }
  // 病床: 床头在后墙, 床尾朝镜头
  const frameM = std('#ffffff'), rail = std('#c9d3e0');
  const head = box(1.9, 1.5, 0.14, '#ffffff', 0.06); head.position.set(0.5, 1.05, -2.55); ward.add(head);
  const base = box(1.8, 0.5, 3.4, frameM, 0.06); base.position.set(0.5, 0.45, -0.9); ward.add(base);
  const mat_ = box(1.7, 0.25, 3.3, '#f4f8ff', 0.08); mat_.position.set(0.5, 0.82, -0.9); ward.add(mat_);
  const back_ = box(1.5, 0.25, 1.0, '#f4f8ff', 0.08); back_.position.set(0.5, 1.3, -2.15); back_.rotation.x = -1.0; ward.add(back_);
  const pil = box(1.0, 0.24, 0.55, '#ffffff', 0.1); pil.position.set(0.5, 1.55, -2.2); pil.rotation.x = -1.0; ward.add(pil);
  wardBlanket = box(1.74, 0.36, 2.0, '#ffb3cf', 0.12); wardBlanket.position.set(0.5, 1.05, -0.35); ward.add(wardBlanket);
  for (const sx of [-1, 1]) { const r_ = box(0.05, 0.35, 1.3, rail, 0.02); r_.position.set(0.5 + sx * 0.9, 1.2, -1.6); ward.add(r_); }
  const foot = box(1.9, 0.9, 0.12, '#ffffff', 0.05); foot.position.set(0.5, 0.75, 0.82); ward.add(foot);
  const chart = box(0.5, 0.36, 0.03, '#8fd6c8', 0.02); chart.position.set(0.5, 0.95, 0.9); ward.add(chart);
  // 吊瓶架 + 床头柜 + 保温杯 + 婴儿床
  const ivp = box(0.05, 2.8, 0.05, rail, 0.01); ivp.position.set(1.8, 1.4, -2.3); ward.add(ivp);
  const ivb = box(0.22, 0.34, 0.1, '#e8f6ff', 0.05); ivb.position.set(1.9, 2.7, -2.3); ward.add(ivb);
  const cab = box(0.7, 0.9, 0.6, '#f6e9cf', 0.05); cab.position.set(-0.85, 0.45, -2.3); ward.add(cab);
  const fl_ = box(0.3, 0.3, 0.3, '#ffffff', 0.05); fl_.position.set(-1.0, 1.05, -2.35); ward.add(fl_);
  for (let i = 0; i < 4; i++) { const f = mesh(new THREE.SphereGeometry(0.08, 10, 8), std(['#ff8fab', '#ffd24a', '#ff8fab', '#b28cff'][i])); f.position.set(-1.08 + i * 0.06, 1.32 + (i % 2) * 0.06, -2.35); ward.add(f); }
  const crib = new THREE.Group(); crib.position.set(2.35, 0, -0.9); ward.add(crib);
  const cb = box(0.9, 0.5, 0.6, '#ffffff', 0.04); cb.position.y = 0.75; crib.add(cb);
  const cg = mesh(rbox(0.9, 0.4, 0.6, 0.04), new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.4 })); cg.position.y = 1.2; crib.add(cg);
  for (const [x, z] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) { const l = box(0.05, 0.5, 0.05, rail, 0.01); l.position.set(x, 0.25, z); crib.add(l); }
  ward.userData.crib = crib;
  const stoolG = box(0.55, 0.08, 0.55, '#c98e6a', 0.03); stoolG.position.set(-0.85, 0.46, -0.9); ward.add(stoolG);
  for (const [x, z] of [[-1.05, -1.1], [-0.65, -1.1], [-1.05, -0.7], [-0.65, -0.7]]) { const l = box(0.06, 0.44, 0.06, '#a8724f', 0.02); l.position.set(x, 0.22, z); ward.add(l); }
}

// ------------------------------------------------------------------ 结尾: 粉色小台子
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 道具: 婴儿 (粉色襁褓 + 小脸 + 粉色小毛线袜), 粉袜子, 布包, 勺子, 保温杯
function makeBaby(socks = true) {
  const g = new THREE.Group();
  const sw = box(0.5, 0.26, 0.3, '#ffd3e0', 0.12); g.add(sw);
  const fold = box(0.2, 0.28, 0.32, '#ffc0d4', 0.1); fold.position.x = 0.12; g.add(fold);
  const hd = box(0.24, 0.22, 0.24, '#f9d6c0', 0.08); hd.position.set(-0.3, 0.03, 0); g.add(hd);
  const hat = box(0.2, 0.12, 0.26, '#ffffff', 0.06); hat.position.set(-0.4, 0.05, 0); g.add(hat);
  const fT = canvasTex(128, 128, (c) => {
    c.strokeStyle = '#3a2230'; c.lineWidth = 7; c.lineCap = 'round';
    for (const x of [40, 88]) { c.beginPath(); c.arc(x, 56, 12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    c.fillStyle = 'rgba(246,128,150,0.7)'; for (const x of [28, 100]) { c.beginPath(); c.ellipse(x, 80, 14, 8, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#d2556f'; c.lineWidth = 5; c.beginPath(); c.arc(64, 86, 8, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshStandardMaterial({ map: fT, transparent: true })); face.rotation.y = 0; face.position.set(-0.3, 0.03, 0.125); g.add(face);
  if (socks) for (const z of [-0.06, 0.06]) { const s = box(0.08, 0.06, 0.07, '#ff9fc2', 0.025); s.position.set(0.28, -0.02, z); g.add(s); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function makeSocks() {   // 洗得发白的粉色毛线袜 (一对, 小得只能套进两根手指)
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    const s = new THREE.Group(); s.position.x = sx * 0.07; s.rotation.z = sx * 0.12; g.add(s);
    const leg = box(0.1, 0.14, 0.08, '#ffc4d6', 0.03); s.add(leg);
    const ft = box(0.1, 0.07, 0.13, '#ffc4d6', 0.03); ft.position.set(0, -0.08, 0.03); s.add(ft);
    const band = box(0.105, 0.03, 0.085, '#ffffff', 0.01); band.position.y = 0.06; s.add(band);
    const hrt = box(0.03, 0.03, 0.01, '#ff7aa6', 0.008); hrt.position.set(0, -0.01, 0.042); hrt.rotation.z = Math.PI / 4; s.add(hrt);
  }
  return g;
}
function makeBag() {   // 旧布包 (碎花)
  const g = new THREE.Group();
  const flo = canvasTex(64, 64, (c) => { c.fillStyle = '#7fa3c8'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#ffffff'; for (const [x, y] of [[12, 14], [44, 20], [26, 44], [54, 52]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } });
  const b = box(0.5, 0.42, 0.22, std('#ffffff', { map: flo }), 0.08); g.add(b);
  for (const sx of [-1, 1]) { const h = box(0.04, 0.22, 0.04, '#5f7fa8', 0.01); h.position.set(sx * 0.12, 0.28, 0); h.rotation.z = -sx * 0.3; g.add(h); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const baby = makeBaby(); scene.add(baby);
const oldBaby = makeBaby(); scene.add(oldBaby);
baby.userData.face = oldBaby.userData.face = true;
const socks = makeSocks(); scene.add(socks);
const bag = makeBag(); scene.add(bag);
const spoon = new THREE.Group(); { const s = box(0.03, 0.02, 0.22, '#ffffff', 0.008); spoon.add(s); const b = box(0.07, 0.03, 0.08, '#ffffff', 0.015); b.position.z = 0.13; spoon.add(b); } scene.add(spoon);
const cup = new THREE.Group(); { const c = mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 16), std('#f27aa0')); cup.add(c); const l = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 16), std('#ffffff')); l.position.y = 0.15; cup.add(l); } scene.add(cup);
const phoneM = box(0.08, 0.16, 0.02, '#2a2232', 0.01); scene.add(phoneM);
const clinicStool = box(0.7, 0.5, 0.6, '#9a6a4a', 0.05); scene.add(clinicStool);   // 诊所的木凳
const syringe = new THREE.Group(); { const b = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 12), std('#eaf6ff', { transparent: true, opacity: 0.85 })); b.rotation.z = Math.PI / 2; syringe.add(b);
  const n = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), std('#c0c8d0')); n.rotation.z = Math.PI / 2; n.position.x = -0.19; syringe.add(n);
  const pl = box(0.03, 0.09, 0.09, '#ffffff', 0.01); pl.position.x = 0.15; syringe.add(pl); } scene.add(syringe);
const LIE = [1.22, 0.75];
const CARRY = { kid: [0, 1.75, -0.6], arm: [0.75, 0.25, 0.3] };
const CLINIC = { cover: [-1.3, 0.78, -1.05], hold: [-0.7, 0.55, -1.0], lap: [0, 0.62, 0.42] };

// ------------------------------------------------------------------ 角色
// 妈妈用设计好的造型 M (低盘发 + 老花镜 + 玫瑰开衫), 年轻时是 M0 (同一身打扮, 头发全黑). 统一缩放到和女儿差不多高
const asP = (g, sc) => { const u = g.update; g.update = (t, o = {}) => { g.root.visible = true; u(t, { s: sc, ...o }); }; g.sc = sc; return g; };
const mom = asP(makeGirl('M'), 0.9);                                                  // 妈妈 (现在, 五十多岁: 花白鬓角 + 老花镜)
const youngMom = asP(makeGirl('M0'), 0.9);                                            // 二十八年前的她
const inlaw = makePerson({ elder: true, noGlasses: true, coat: '#6f8fd0', coatDk: '#4f6fb0', skirt: '#4a5a8a', hair: '#3a2a2e', hairHi: '#5a4048' });   // 婆婆 (染黑的头发, 蓝外套)
const husband = makePerson({ male: true, coat: '#8fc3e8', coatDk: '#4a5470' });       // 女婿
const nurse = makePerson({ coat: '#8fd6c8', coatDk: '#6cc0b0', skirt: '#8fd6c8', pants: true, hair: '#3a2a2e', hairHi: '#4a3a3e', bow: '#ffffff' });
const doctor = makePerson({ male: true, coat: '#ffffff', coatDk: '#8fd6c8' });
const nbPatient = makePerson({ coat: '#e8e0d0', hair: '#4a3430' });                   // 隔壁床的产妇
const nbMom = makePerson({ elder: true, noGlasses: true, coat: '#7a9a6a', coatDk: '#5a7a4a', skirt: '#4a5a4a' });   // 隔壁床产妇的妈妈
const girl = makeGirl('D');                                                          // 女儿 (用户给的造型 D: 双马尾 + 星星卫衣)
const kid = makeGirl('D');                                                           // 小时候的女儿 (被背着)
const people = [mom, youngMom, inlaw, husband, nurse, doctor, nbPatient, nbMom];
people.forEach(p => scene.add(p.root));
scene.add(girl.root);
const carryG = new THREE.Group(); scene.add(carryG); carryG.add(kid.root);
for (const p of [nurse]) { const cap = box(0.5, 0.16, 0.3, '#ffffff', 0.05); cap.position.set(0, 1.0, 0.12); p.headG.add(cap);
  const crs = box(0.1, 0.1, 0.02, '#e8455f', 0.01); crs.position.set(0, 1.0, 0.28); p.headG.add(crs); }
{ const st = box(0.22, 0.06, 0.06, '#3a3a50', 0.02); st.position.set(0.18, 1.86, 0.25); doctor.upper.add(st); st.position.y -= 1.0; }   // 听诊器的一截
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const motes = makeSparkles(70, [12, 6, 10], '#fff1d6', 0.55, 7, 0.08); scene.add(motes);
const snow = makeSparkles(320, [26, 9, 12], '#ffffff', 0.8, 13, -0.55); scene.add(snow);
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
const girlHands = () => { girl.root.updateMatrixWorld(true); const a = girl.hand(0, new THREE.Vector3()), b = girl.hand(1, new THREE.Vector3()); return a.add(b).multiplyScalar(0.5); };
const say = (p, text, t0, t1, lt, o = {}) => L(() => { if (lt < t0 || lt > t1) return; const [x, y] = proj(p.headG, [0, o.up ?? 1.25, 0]);
  ctx.globalAlpha = 1 - smooth((lt - t1 + 0.3) / 0.3); bubble(text, clamp(x + (o.dx || 0), 220, 860), y, o.size || 38, lt - t0, o.bg, o.fg); ctx.globalAlpha = 1; });

function nightLook(level = 1) {
  hemi.color.set('#8d8fe0'); hemi.groundColor.set('#5a4a7a'); hemi.intensity = 1.05 * level;
  sun.color.set('#b9c6ff'); sun.intensity = 0.9 * level; sun.position.set(2, 8, -6);
  setSky('#1d2458', '#5b4f9a'); G.uWarm.value = -0.5;
}
function dayLook() {
  hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); hemi.intensity = 1.5;
  sun.color.set('#fff0e0'); sun.intensity = 2.3; sun.position.set(4, 9, 6); setSky('#79b6f0', '#cfe6fb'); G.uWarm.value = 0.5;
}

function setup(sc, lt, gt) {
  const name = sc.n, dur = sc.d;
  for (const g of [hall, oldWard, road, entry, ward, stage, snow, petals, tearDrop, baby, oldBaby, socks, bag, spoon, cup, phoneM, letterMesh, carryG, clinicStool, syringe]) g.visible = false;
  people.forEach(p => { p.root.visible = false; p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); });
  girl.root.visible = false; girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(1);
  hearts.forEach(h => h.visible = false);
  lights.forEach(l => { l.intensity = 0; l.distance = 6; });
  bokeh.enabled = false; camera.fov = 30; G.uVig.value = 0.4; G.uLift.value = 0; G.uSepia.value = sc.memory ? 0.75 : 0; bloom.strength = 0.25;
  sun.target.position.set(0, 0, 0); motes.visible = true; shake = 0;
  doorPanels.forEach(p => p.rotation.y = 0); entryDoor.rotation.y = 0;
  oldBeds.forEach(b => b.userData.blanket.visible = true);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];

  const hallOn = (dawn = 0) => {
    hall.visible = true;
    if (dawn) { hemi.color.set('#fff0e6'); hemi.groundColor.set('#d8b8c0'); hemi.intensity = 1.35; sun.color.set('#ffd6b0'); sun.intensity = 1.9; sun.position.set(-4, 6, 6); setSky('#ffb59a', '#ffe3c8'); G.uWarm.value = 0.35; }
    else nightLook(1.05);
    drawCity(hallWinTex.userData.g, gt, dawn ? 'dawn' : 'night'); hallWinTex.needsUpdate = true;
    ceilL.color.set(dawn ? '#fff4e8' : '#e6eeff'); ceilL.position.set(-0.5, 4.8, 0.2); ceilL.intensity = dawn ? 6 : 9; ceilL.distance = 10;
    const blink = 0.75 + 0.25 * Math.sin(gt * 2.4);
    doorSign.material.emissiveIntensity = dawn ? 0.2 : blink; doorL.color.set('#ff6a6a'); doorL.position.set(2.5, 3.4, -2.0); doorL.intensity = dawn ? 0 : 2.4 * blink; doorL.distance = 3.5;
  };
  // 妈妈坐在最角落的椅子上, 抱着布包
  const momSit = (o = {}) => {
    mom.root.position.set(-2.6, 0, -2.08); mom.root.rotation.y = o.ry ?? 0.12;
    const hug = o.bag === false ? 0 : 1;
    mom.update(lt, { sit: o.sit ?? 1, mood: o.mood || 'sad', tears: o.tears || 0, red: o.red || 0, sob: o.sob || 0, lean: (o.lean || 0) + 0.12,
      armL: o.armL || mixPose(POSE.idle, [-0.45, 0.4, -0.75], hug), armR: o.armR || mixPose(POSE.idle, [-0.45, 0.4, -0.75], hug),
      headPitch: o.pitch ?? 0.25, headYaw: o.yaw ?? 0.1 * Math.sin(lt * 0.6), look: o.look ?? 0, lookY: o.lookY ?? 0.5, noBlink: o.noBlink });
    if (hug) { bag.visible = true; const p = handPos(mom, 'both'); bag.position.copy(p).add(new THREE.Vector3(0, 0.04, 0.08)); bag.scale.setScalar(0.8); bag.rotation.set(0.1, mom.root.rotation.y, 0.04 * Math.sin(lt * 1.3)); }
  };

  switch (name) {
    case 'hook': {   // 冷开场: “分娩中” 的灯一闪一闪, 门里一声闷喊 → 她攥着布包的手在抖
      hallOn(); drawClock(3, 10 + lt * 0.4);
      momSit({ mood: 'sad', tears: 0.8, red: 0.7, pitch: 0.35, sob: 0.25,
        armL: [-0.45 + 0.03 * Math.sin(gt * 23), 0.4, -0.75], armR: [-0.45 + 0.03 * Math.sin(gt * 19 + 1), 0.4, -0.75] });   // 手在抖
      bag.rotation.z += 0.03 * Math.sin(gt * 21);
      L(() => { if (lt < 0.35 || lt > 1.7) return; const [x, y] = proj(doorSign); const j = 5 * Math.sin(gt * 40);
        ctx.globalAlpha = 0.85 * (1 - smooth((lt - 1.3) / 0.4)); bubble('嗯——！', clamp(x + j, 300, 800), y + 220, 50, lt - 0.35, 'rgba(255,255,255,0.85)', '#d0283e'); ctx.globalAlpha = 1; });
      if (lt > 0.35 && lt < 0.8) shake = 0.6 * (1 - (lt - 0.35) / 0.45);
      if (lt < 1.7) { doorSign.updateMatrixWorld(true); doorSign.getWorldPosition(wp); const k = at(lt, 0, 1.7);
        camPos = [wp.x - 0.3 + 0.2 * k, wp.y - 0.35, wp.z + 2.6 - 0.5 * k]; camTgt = [wp.x, wp.y - 0.15, wp.z]; camera.fov = 34;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 2.5; bokeh.uniforms.aperture.value = 0.008; bokeh.uniforms.maxblur.value = 0.016; }
      else { const p = bag.position, k = at(lt, 1.7, 3.5);
        camPos = [p.x + 0.55, p.y + 0.45 + 0.35 * k, p.z + 1.6 - 0.2 * k]; camTgt = [p.x, p.y + 0.25 + 0.35 * k, p.z]; camera.fov = 34;   // 从手慢慢摇到她的下巴
        bokeh.enabled = true; bokeh.uniforms.focus.value = 1.7; bokeh.uniforms.aperture.value = 0.01; bokeh.uniforms.maxblur.value = 0.016; }
      break;
    }
    case 'hall': {   // 凌晨两点. 婆婆打电话报喜, 女婿来回踱步, 妈妈在最角落攥着布包
      hallOn(); drawClock(2, 0 + lt * 0.4);
      momSit({ mood: 'sad', tears: 0.25, red: 0.3, pitch: 0.3 + 0.05 * Math.sin(lt * 0.8) });
      inlaw.root.position.set(0.3, 0, -1.3); inlaw.root.rotation.y = -0.25;
      inlaw.update(lt, { mood: 'smile', armR: POSE.phone, armL: POSE.idle, headYaw: 0.25 * Math.sin(lt * 1.1), headTilt: 0.1, look: 0.4 });
      phoneM.visible = true; phoneM.position.copy(handPos(inlaw, 1)).add(new THREE.Vector3(0, 0.08, 0.06)); phoneM.rotation.set(0, -0.25, 0);
      const ph = (lt * 0.42) % 2, dir = ph < 1 ? 1 : -1, u = ph < 1 ? ph : 2 - ph;   // 来回走
      husband.root.position.set(lerp(0.9, 2.1, smooth(u)), 0, -0.4); husband.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      husband.update(lt, { mood: 'sad', walk: 1, armL: POSE.idle, armR: POSE.cover, headPitch: 0.1, look: 0 });
      say(inlaw, '喂？快生了快生了！', 0.6, 3.6, lt, { dx: 60, size: 36 });
      if (lt < 4.7) { camPos = [-0.5, 3.1, 11.5]; camTgt = [-0.4, 1.9, -1.3]; camera.fov = 50; }
      else {   // 慢慢推到角落里的她
        const k = at(lt, 4.7, 7.0);
        camPos = [lerp(-1.4, -1.7, k), 2.5, lerp(4.6, 4.0, k)]; camTgt = [-2.55, 1.75, -2.0]; camera.fov = 36;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 5.4; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.012;
        L(() => { const [x, y] = proj(bag, [0, -0.3, 0]); pill('旧布包', clamp(x + 150, 200, 880), y, 32, 'rgba(66,38,63,0.85)', '#fff', lt - 5.4); });
      }
      break;
    }
    case 'wait': {   // 产房里一声喊. 婆婆过来劝, 她“嗯”了一声, 眼泪掉下来
      hallOn(); drawClock(2, 40 + lt * 0.5);
      const drop = at(lt, 4.8, 5.2);
      momSit({ mood: lt < 4.6 ? 'sad' : 'sad', tears: lt < 4.6 ? 0.3 : 0.3 + 0.7 * at(lt, 4.8, 6.5), red: 0.4 + 0.5 * at(lt, 4.6, 7), pitch: lt < 0.8 ? 0 : 0.3,
        yaw: lt < 0.8 ? 0.5 : lt < 4.5 ? 0.35 : 0.05, look: lt < 4.5 ? 0.7 : 0, lookY: lt < 0.8 ? -0.3 : 0.4, noBlink: lt > 4.6 && lt < 5.2 });
      inlaw.root.position.set(-1.3, 0, -1.25); inlaw.root.rotation.y = -0.8;
      inlaw.update(lt, { mood: 'smile', armL: lt > 1.0 ? mixPose(POSE.idle, [-0.9, 0.3, -0.4], at(lt, 1.0, 1.5)) : POSE.idle, armR: POSE.idle, headPitch: 0.25, headYaw: -0.1, look: -0.5, lookY: 0.4 });
      husband.root.position.set(1.9, 0, -0.9); husband.root.rotation.y = Math.PI * 0.85;
      husband.update(lt, { mood: 'sad', armL: POSE.idle, armR: POSE.cover, headPitch: -0.15, headYaw: 0.3, look: 0.3, lookY: -0.4 });
      L(() => { if (lt < 0.15 || lt > 1.8) return; const [x, y] = proj(doorSign); const j = 5 * Math.sin(gt * 40);
        ctx.globalAlpha = 1 - smooth((lt - 1.4) / 0.4); bubble('啊——！', clamp(x + j, 300, 800), y + 90, 60, lt - 0.15, '#ffffff', '#d0283e'); ctx.globalAlpha = 1; });
      if (lt > 0.15 && lt < 0.6) shake = 1 - (lt - 0.15) / 0.45;
      // 眼泪: 一颗从脸上掉到布包上
      if (lt > 5.0 && lt < 6.4) { tearDrop.visible = true; const [x0, y0] = [0, 0]; const s_ = mom.headG; s_.updateMatrixWorld(true);
        wp.set(0.2, 0.36, 0.42); s_.localToWorld(wp); const u = clamp((lt - 5.0) / 0.9); tearDrop.position.set(wp.x, wp.y - u * u * 1.1, wp.z + 0.04); tearDrop.scale.setScalar(1.3 * (1 - 0.3 * u)); }
      if (lt < 4.5) { camPos = [-0.9, 2.5, 4.6]; camTgt = [-1.9, 1.9, -1.6]; camera.fov = 38; }
      else { camPos = [-1.9, 2.2, 2.4]; camTgt = [-2.5, 1.95, -2.0]; camera.fov = 32;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 4.4; bokeh.uniforms.aperture.value = 0.006; bokeh.uniforms.maxblur.value = 0.014; }
      break;
    }
    case 'past': {   // 1998 冬. 县医院. 她一个人抓着床栏杆, 咬着被角; 隔壁床有妈妈陪着
      oldWard.visible = true; nightLook(1.0); G.uWarm.value = 0.2;
      drawCity(oldWinTex.userData.g, gt, 'snow'); oldWinTex.needsUpdate = true;
      bulbG.rotation.z = 0.12 * Math.sin(gt * 1.3); bulbG.rotation.x = 0.05 * Math.sin(gt * 0.9);
      bulbG.updateMatrixWorld(true); wp.set(0, -2.0, 0); bulbG.localToWorld(wp); bulbL.color.set('#ffd9a0'); bulbL.position.copy(wp); bulbL.intensity = 9 * (0.93 + 0.07 * Math.sin(gt * 13)); bulbL.distance = 7;
      const wave = 0.5 + 0.5 * Math.sin(lt * 1.9);   // 一阵一阵地疼
      youngMom.root.position.set(0.1, LIE[0], LIE[1]); youngMom.root.rotation.set(-Math.PI / 2, 0, 0);
      youngMom.update(lt, { keepPos: true, lie: true, mood: 'pain', sweat: 1, tears: 0.4, red: 0.7, sob: 0.4 * wave, headYaw: 0.35 * Math.sin(lt * 1.4), noBlink: true,
        armL: [-2.6 - 0.15 * wave, 0.25, -0.3], armR: [-0.6, 0.4, -1.9 - 0.2 * wave], look: 0 });   // 一只手往上抓栏杆, 一只手捂嘴咬被角
      
      nbPatient.root.position.set(-3.3, 1.05, 0.62); nbPatient.root.rotation.set(-Math.PI / 2, 0, 0);
      nbPatient.update(lt, { mood: 'pain', sweat: 0.6, headYaw: 0.4, armL: POSE.idle, armR: [-1.2, 0.1, -0.4], noBlink: true });
      nbMom.root.position.set(-2.2, 0, -0.9); nbMom.root.rotation.y = -1.3;
      nbMom.update(lt, { mood: 'sad', armL: mixPose(POSE.reach, [-1.4, 0.2, -0.8], 0.5 + 0.5 * Math.sin(lt * 2)), armR: [-1.0, 0.2, -0.2], lean: 0.25, headPitch: 0.3, look: 0 });
      L(() => { if (lt < 6.8) return; const [x, y] = proj(nbMom.headG, [0, 1.2, 0]); pill('有妈妈陪着', clamp(x, 220, 860), y, 30, 'rgba(66,38,63,0.8)', '#fff', lt - 7.0); });
      L(() => { if (lt < 7.4) return; const [x, y] = proj(youngMom.headG, [0, 0.4, 1.0]); pill('一个人', clamp(x + 60, 220, 860), y - 40, 34, '#d0283e', '#fff', lt - 7.6); });
      if (lt < 3.4) { camPos = [2.6, 3.6, 3.4]; camTgt = [0.2, 1.5, -1.2]; camera.fov = 38; }
      else if (lt < 6.6) { camPos = [1.5, 2.9, 0.2]; camTgt = [0.1, 1.3, -1.9]; camera.fov = 32; }
      else { camPos = [-1.2, 3.4, 6.8]; camTgt = [-1.4, 1.4, -1.2]; camera.fov = 40; }
      break;
    }
    case 'vow': {   // 护士抱来一个小女孩. 她看了一眼, 心里发誓
      oldWard.visible = true; nightLook(1.05); G.uWarm.value = 0.35; G.uSepia.value = lerp(0.6, 0.4, at(lt, 3, 8));
      drawCity(oldWinTex.userData.g, gt, 'snow'); oldWinTex.needsUpdate = true;
      bulbG.rotation.z = 0.1 * Math.sin(gt * 1.3); bulbG.updateMatrixWorld(true); wp.set(0, -2.0, 0); bulbG.localToWorld(wp); bulbL.color.set('#ffd9a0'); bulbL.position.copy(wp); bulbL.intensity = 10; bulbL.distance = 7;
      youngMom.root.position.set(0.1, LIE[0], LIE[1]); youngMom.root.rotation.set(-Math.PI / 2, 0, 0);
      const look = at(lt, 2.6, 3.4);
      youngMom.update(lt, { keepPos: true, lie: true, mood: lt < 3.6 ? 'tired' : 'smile', sweat: 0.6, tears: 0.3 + 0.7 * at(lt, 3.6, 6), red: 0.6, headYaw: lerp(0, -0.7, look) * (1 - at(lt, 3.2, 4.0)), headPitch: 0.35 * at(lt, 3.2, 4.0),
        armL: lt > 4.5 ? mixPose(POSE.idle, [-0.6, -0.2, -0.6], at(lt, 4.5, 5.5)) : POSE.idle, armR: POSE.idle, look: -0.8 * look * (1 - at(lt, 3.2, 4.0)), lookY: 0.3 + 0.6 * at(lt, 3.2, 4.0) });
      nurse.root.position.set(-1.25, 0, -1.3); nurse.root.rotation.y = 1.1;
      nurse.update(lt, { mood: 'smile', armL: mixPose([-1.0, 0.45, -0.9], POSE.idle, at(lt, 3.6, 4.4)), armR: mixPose([-1.0, 0.45, -0.9], POSE.idle, at(lt, 3.6, 4.4)), lean: 0.25 * look, headPitch: 0.3, look: 0.6, lookY: 0.5 });
      oldBaby.visible = true; { const give = at(lt, 3.0, 3.9); oldBaby.position.copy(handPos(nurse, 'both')).add(new THREE.Vector3(-0.05, 0.12, 0)).lerp(new THREE.Vector3(0.15, 1.55, -1.2), give); } oldBaby.rotation.set(0, 1.1 + Math.PI / 2, 0.15 + 0.05 * Math.sin(lt * 2));
      say(nurse, '女孩，要看看吗？', 0.4, 2.9, lt, { size: 34 });
      L(() => { if (lt < 1.2 || lt > 5.2) return; const p = oldBaby.position.clone().add(new THREE.Vector3(0, -0.15, 0.25)); const [x, y] = projP(p);
        pill('小小的一团', clamp(x + 120, 220, 860), y + 70, 28, 'rgba(66,38,63,0.8)', '#fff', lt - 1.4); });
      L(() => { if (lt < 5.4) return; const [x, y] = proj(oldBaby, [0.3, -0.02, 0]);   // 伏笔: 这双袜子二十八年后会从布包里拿出来
        pill('脚上一双粉色小毛线袜', clamp(x + 40, 260, 820), y + 90, 30, 'rgba(232,88,138,0.92)', '#fff', lt - 5.6); });
      if (lt < 3.0) { camPos = [1.6, 3.1, 5.0]; camTgt = [-0.4, 1.8, -1.2]; camera.fov = 38; }
      else { camPos = [0.55, 4.4, 0.9]; camTgt = [0.1, 1.4, -1.45]; camera.fov = 34;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.6; bokeh.uniforms.aperture.value = 0.006; bokeh.uniforms.maxblur.value = 0.014; }
      break;
    }
    case 'carry': {   // 雪夜, 她背着发烧的小女儿往诊所走
      road.visible = true; snow.visible = true; nightLook(1.0); setSky('#25306e', '#7562b0'); G.uWarm.value = 0.1;
      lampL.color.set('#ffd9a0'); warmL.color.set('#ffd9a0');
      const x = lerp(5, -4, lt / dur);
      // 离她最近的两盏路灯亮着
      const lamps = roadLamps.map(g => g.position.x - 0.5).sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
      lampL.position.set(lamps[0], 3.2, 1.3); lampL.intensity = 8; lampL.distance = 6; warmL.position.set(lamps[1], 3.2, 1.3); warmL.intensity = 6; warmL.distance = 6;
      youngMom.root.position.set(x, 0, 0.3); youngMom.root.rotation.y = -Math.PI / 2;
      youngMom.update(lt * 0.8, { mood: 'sad', tears: 0.3, red: 0.5, walk: 1, lean: 0.32, headPitch: -0.15, armL: CARRY.arm, armR: CARRY.arm, look: 0, blow: 0 });
      carryG.visible = true; carryG.position.set(x, 0.03 * Math.abs(Math.sin(lt * 5.6)), 0.3); carryG.rotation.y = -Math.PI / 2;
      kid.root.position.set(...CARRY.kid); kid.root.rotation.set(0.3, 0, 0);
      kid.update(lt, { s: 0.55, keepPos: true, sitFloor: 1, mood: 'sleep', red: 1, sweat: 0.5, armLX: -1.6, armRX: -1.6, armLZ: -0.35, armRZ: 0.35, headYaw: 0.35, tilt: -0.3, noBlink: true });
      L(() => { const [px, py] = proj(kid.headG, [0, 1.0, 0]); pill('39.2℃', clamp(px + 120, 200, 900), py - 30, 36, '#e0303e', '#fff', lt - 0.8); });
      L(() => { if (lt < 2.2) return; const [px, py] = proj(youngMom.root, [0, 0, 0]); pill('三里路 · 没有车', clamp(px, 260, 820), py + 60, 30, 'rgba(66,38,63,0.85)', '#fff', lt - 2.4); });
      camPos = [x - 3.2, 2.7, 5.6]; camTgt = [x - 0.2, 2.1, 0.2]; camera.fov = 36;
      break;
    }
    case 'clinic': {   // 县里的小诊所. 女儿坐在她腿上打针, 她一只手捂住女儿的眼睛, 一只手搂着: “不怕, 妈在。”
      oldWard.visible = true; nightLook(1.0); G.uWarm.value = 0.25;
      drawCity(oldWinTex.userData.g, gt, 'snow'); oldWinTex.needsUpdate = true;
      bulbG.rotation.z = 0.1 * Math.sin(gt * 1.3); bulbG.updateMatrixWorld(true); wp.set(0, -2.0, 0); bulbG.localToWorld(wp); bulbL.color.set('#ffd9a0'); bulbL.position.copy(wp); bulbL.intensity = 9; bulbL.distance = 7;
      clinicStool.visible = true; clinicStool.position.set(-1.4, 0.25, 2.2);
      youngMom.root.position.set(-1.4, 0, 2.2); youngMom.root.rotation.y = 0.3;
      const cover = at(lt, 0.3, 0.9);
      youngMom.update(lt, { sit: 1, mood: 'sad', tears: 0.4, red: 0.5, lean: 0.12, headPitch: 0.35, headYaw: -0.15, tilt: 0.12, look: 0.2, lookY: 0.6,
        armL: mixPose([-0.45, 0.4, -0.75], CLINIC.cover, cover), armR: CLINIC.hold });
      carryG.visible = true; carryG.position.set(0, 0, 0); carryG.rotation.set(0, 0, 0);
      youngMom.root.updateMatrixWorld(true); wp.set(0, CLINIC.lap[1], CLINIC.lap[2]); youngMom.root.localToWorld(wp);
      kid.root.position.copy(wp); kid.root.rotation.set(0, youngMom.root.rotation.y, 0);
      const poke = at(lt, 2.2, 2.6);
      kid.update(lt, { s: 0.5, keepPos: true, sit: 1, mood: lt < 2.4 ? 'sad' : 'cry', tears: 0.3 + 0.7 * poke, red: 0.6, sob: 0.5 * poke, headYaw: -0.1, tilt: 0.15,
        armLX: -0.5, armLZ: -0.15, armRX: -0.3, armRZ: 0.5, noBlink: true });
      nurse.root.position.set(0.0, 0, 1.75); nurse.root.rotation.y = -1.15;
      nurse.update(lt, { mood: 'smile', armL: [-1.0, 0.15, -0.6], armR: [-1.05 - 0.15 * poke, 0.35, -0.5], lean: 0.25, headPitch: 0.35, look: 0, lookY: 0.5 });
      syringe.visible = true; syringe.position.copy(handPos(nurse, 1)).add(new THREE.Vector3(-0.08, 0.04, 0)); syringe.rotation.set(0, nurse.root.rotation.y, 0.25);
      say(youngMom, '不怕，妈在。', 1.2, 5.0, lt, { size: 40, dx: -60 });
      { const k = at(lt, 0, 5); camPos = [lerp(-1.3, -1.5, k), 2.0, lerp(7.6, 7.1, k)]; camTgt = [-0.9, 1.75, 2.0]; camera.fov = 38; }
      warmL.color.set('#ffd9a0'); warmL.position.set(-0.6, 3.2, 4.2); warmL.intensity = 7; warmL.distance = 7;
      bokeh.enabled = true; bokeh.uniforms.focus.value = 5.2; bokeh.uniforms.aperture.value = 0.005; bokeh.uniforms.maxblur.value = 0.012;
      break;
    }
    case 'smile': {   // 楼道里哭够了, 擦干眼泪, 开门笑着进去
      entry.visible = true; nightLook(0.95); G.uWarm.value = 0.0;
      ceilL.color.set('#c8d6ff'); ceilL.position.set(-1.6, 4.0, 0.2); ceilL.intensity = 5 * (lt < 4.6 ? 1 : 0.6); ceilL.distance = 6;
      warmL.color.set('#ffc983'); warmL.position.set(2.4, 3.6, 0.6); warmL.intensity = 9; warmL.distance = 7;
      const wipe = clamp(1 - Math.abs(lt - 4.0) / 0.6), open = at(lt, 4.8, 5.6), walk = at(lt, 5.4, 7.0);
      mom.root.position.set(lerp(-1.2, 1.0, walk), 0, lerp(0.6, 0.4, walk)); mom.root.rotation.y = lt < 4.4 ? 0.2 : lerp(0.2, Math.PI / 2, at(lt, 4.4, 5.0));
      mom.update(lt, { mood: lt < 4.2 ? 'cry' : lt < 5.0 ? 'fake' : 'smile', tears: lt < 4.2 ? 1 : lerp(1, 0.1, at(lt, 3.6, 4.6)), red: lt < 5 ? 1 : 0.5, sob: lt < 3.8 ? 1 : 0,
        armL: lt < 3.4 ? POSE.cover : mixPose(POSE.wipe, POSE.idle, at(lt, 4.4, 4.9)), armR: lt < 3.4 ? POSE.cover : lt < 4.8 ? POSE.idle : mixPose(POSE.idle, POSE.reach, open * (1 - walk)),
        headPitch: lt < 3.6 ? 0.35 : 0, lean: lt < 3.6 ? 0.25 : 0, walk: walk > 0 && walk < 1 ? 1 : 0, look: 0.6 });
      if (lt < 3.4) { mom.update(lt, { mood: 'cry', tears: 1, red: 1, sob: 1, armL: wipe > 0 ? POSE.wipe : POSE.cover, armR: POSE.cover, headPitch: 0.35, lean: 0.25 }); }
      entryDoor.rotation.y = -1.3 * open;
      girl.root.visible = true; girl.root.position.set(2.7, 0, 0.5); girl.root.rotation.y = lt < 5.2 ? -0.2 : -1.0;
      girl.update(lt, { s: 0.88, mood: 'smile', armLX: -1.1, armRX: -1.1, armLZ: -0.25, armRZ: 0.25, wave: lt > 6.0, tilt: 0.1 * Math.sin(lt * 2), look: lt > 5.2 ? -0.8 : 0.3 });
      letterMesh.visible = true; letterMesh.position.copy(girlHands()).add(new THREE.Vector3(0, 0.15, 0.12)); letterMesh.rotation.set(-0.2, girl.root.rotation.y, 0.05 * Math.sin(lt * 3));
      if (lt > 6.0) { letterMesh.position.copy(girl.hand(1, new THREE.Vector3())).add(new THREE.Vector3(0.05, 0.15, 0.1)); }
      L(() => { if (lt < 0.6 || lt > 4.6) return; const [x, y] = proj(letterMesh); pill('考上了！', clamp(x, 220, 860), y - 120, 34, '#e8588a', '#fff', lt - 0.8); });
      say(mom, '回来啦～ 妈给你做好吃的！', 6.0, 8.5, lt, { size: 30, dx: 40 });
      if (lt < 4.6) { camPos = [-0.6, 2.5, 7.6]; camTgt = [-0.9, 2.0, 0]; camera.fov = 38; }
      else { camPos = [1.9, 2.6, 7.8]; camTgt = [1.5, 1.9, 0.1]; camera.fov = 40; }
      break;
    }
    case 'mama': {   // “妈——” 她再也忍不住, 捂着脸哭出了声. 婆婆过来拍她的背
      hallOn(); drawClock(4, 30 + lt * 0.5);
      const hit = at(lt, 1.6, 2.2);
      if (lt < 1.6) momSit({ mood: lt < 1.0 ? 'sad' : 'shock', tears: 0.4, red: 0.5, pitch: 0, yaw: 0.6, look: 0.9, lookY: -0.2, noBlink: true });
      else momSit({ mood: 'cry', tears: 1, red: 1, sob: 1, bag: false, armL: mixPose(POSE.idle, [-0.45, 0.4, -0.75], hit), armR: mixPose(POSE.idle, mixPose(POSE.cover, POSE.wipe, 0.5 + 0.5 * Math.sin(lt * 1.3)), hit), pitch: 0.2 + 0.1 * hit, lean: 0.15 * hit, yaw: 0.15 });
      if (lt >= 1.6) { bag.visible = true; bag.position.set(-2.38, 0.58, -2.0); bag.rotation.set(0, 0.3, 0); }
      const come = at(lt, 1.9, 2.8);
      const sitK = at(lt, 2.8, 3.4);
      inlaw.root.position.set(lerp(0.2, -1.92, come), 0, lerp(-1.0, lerp(-1.5, -2.08, sitK), come)); inlaw.root.rotation.y = lerp(-1.2, -0.55, sitK);
      inlaw.update(lt, { sit: sitK, mood: lt < 3.4 ? 'shock' : 'sad', walk: come > 0 && come < 1 ? 1 : 0, lean: 0.15 * sitK, armL: come > 0.9 ? [-1.25, 0.25, -0.5 + 0.25 * Math.sin(lt * 5)] : POSE.idle, armR: POSE.idle, headPitch: 0.3 * come, look: -0.6 });
      husband.root.position.set(1.6, 0, -0.8); husband.root.rotation.y = -1.6 + 0.6 * at(lt, 2.0, 3.0);
      husband.update(lt, { mood: 'shock', armL: POSE.idle, armR: POSE.idle, headYaw: 0.2, look: -0.5 });
      // 产房里的那一声 “妈——”
      L(() => { if (lt < 0.25 || lt > 2.8) return; const [x, y] = proj(doorSign); const j = 4 * Math.sin(gt * 30);
        ctx.globalAlpha = 1 - smooth((lt - 2.4) / 0.4); const s = back((lt - 0.25) / 0.4) * (1 + 0.06 * Math.sin(lt * 9));
        ctx.save(); ctx.translate(clamp(x, 300, 780) + j, y + 160); ctx.scale(s, s); bubble('妈——', 0, 0, 110, 1, '#ffffff', '#d0283e'); ctx.restore(); ctx.globalAlpha = 1; });
      if (lt > 0.25 && lt < 0.9) shake = 1.2 * (1 - (lt - 0.25) / 0.65);
      if (lt < 1.6) { camPos = [-0.6, 2.9, 9.5]; camTgt = [-0.5, 2.0, -2.0]; camera.fov = 48; }
      else if (lt < 5.6) { camPos = [-1.5, 2.3, 3.4]; camTgt = [-2.25, 1.75, -2.0]; camera.fov = 36; }
      else { camPos = [-1.9, 2.2, 2.6]; camTgt = [-2.5, 1.95, -2.0]; camera.fov = 32;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 4.6; bokeh.uniforms.aperture.value = 0.008; bokeh.uniforms.maxblur.value = 0.016; }
      break;
    }
    case 'born': {   // 6:17 门开了. 大家围着孩子, 只有她拉住医生问女儿
      hallOn(1); drawClock(6, 17 + lt * 0.2);
      const open = at(lt, 0.4, 1.2);
      doorPanels.forEach(p => p.rotation.y = -p.userData.dir * 1.35 * open);
      warmL.color.set('#ffffff'); warmL.position.set(2.5, 2.4, -2.2); warmL.intensity = 5 * open; warmL.distance = 4;
      const nOut = at(lt, 0.9, 2.4);
      const away = at(lt, 6.0, 8.5);
      nurse.root.position.set(lerp(2.5, 0.7, nOut) - 4.5 * away, 0, lerp(-3.0, -0.35, nOut)); nurse.root.rotation.y = lt < 2.4 ? -0.6 : lt < 6 ? 0.1 : -Math.PI / 2;
      nurse.update(lt, { mood: 'smile', walk: (nOut > 0 && nOut < 1) || (away > 0 && away < 1) ? 1 : 0, armL: [-1.0, 0.45, -0.9], armR: [-1.0, 0.45, -0.9], headPitch: 0.1, look: 0 });
      baby.visible = true; baby.position.copy(handPos(nurse, 'both')).add(new THREE.Vector3(0, 0.12, 0.05)); baby.rotation.set(0, nurse.root.rotation.y, 0.12);
      const rush = at(lt, 2.4, 3.6);
      inlaw.root.position.set(lerp(-1.0, -0.15, rush) - 4.5 * at(lt, 6.2, 8.7), 0, lerp(-1.3, 0.25, rush)); inlaw.root.rotation.y = lt < 6.2 ? 1.0 : -Math.PI / 2;
      inlaw.update(lt, { mood: lt > 2.6 ? 'smile' : 'shock', walk: (rush > 0 && rush < 1) || (lt > 6.2 && lt < 8.7) ? 1 : 0, armL: POSE.reach, armR: lt > 3.6 ? POSE.wave : POSE.reach, wave: lt > 3.6, headPitch: 0.2, look: 0.5 });
      husband.root.position.set(lerp(2.0, 2.4, rush) - 5.5 * at(lt, 6.0, 8.8), 0, lerp(-0.5, 0.35, rush)); husband.root.rotation.y = lt < 6.0 ? -1.35 : -Math.PI / 2;
      husband.update(lt, { mood: lt > 2.6 ? 'smile' : 'shock', walk: (rush > 0 && rush < 1) || (lt > 6.0 && lt < 8.8) ? 1 : 0, armL: POSE.phone, armR: POSE.phone, headPitch: 0.1, look: -0.5 });
      phoneM.visible = true; phoneM.position.copy(handPos(husband, 'both')).add(new THREE.Vector3(0, 0.1, 0)); phoneM.rotation.set(0, -1.0, 0);
      // 妈妈: 站起来, 从人群后面绕过去, 拉住刚出来的医生
      const up = at(lt, 4.6, 5.3), go = at(lt, 5.3, 6.8);
      mom.root.position.set(lerp(-2.6, 2.1, go), 0, lerp(-2.08, -1.9, go)); mom.root.rotation.y = lt < 5.3 ? lerp(0.12, Math.PI / 2, up) : lerp(Math.PI / 2, 0.45, at(lt, 6.5, 7.0));
      mom.update(lt, { sit: 1 - up, mood: lt < 6.8 ? 'sad' : 'cry', tears: 0.8, red: 0.9, walk: go > 0 && go < 1 ? 1 : 0, headPitch: 0.05,
        armL: lt > 6.6 ? [-1.25, 0.25, -0.35] : POSE.idle, armR: lt > 6.9 ? [-1.0, 0.45, -0.9] : POSE.idle, look: 0.6, lookY: -0.2 });
      if (lt < 4.6) { bag.visible = true; bag.position.set(-2.38, 0.58, -2.0); bag.rotation.set(0, 0.3, 0); }
      const dOut = at(lt, 4.8, 6.2);
      doctor.root.position.set(lerp(2.5, 2.75, dOut), 0, lerp(-3.0, -0.55, dOut)); doctor.root.rotation.y = lerp(0, -2.7, at(lt, 7.0, 7.6));
      doctor.update(lt, { mood: lt < 9 ? 'smile' : 'smile', walk: dOut > 0 && dOut < 1 ? 1 : 0, armL: POSE.idle, armR: POSE.idle, headPitch: 0.2, look: -0.8 });
      say(nurse, '恭喜！六斤八两，男孩！', 1.6, 5.0, lt, { size: 36 });
      const cheers = [['像爸爸！', 3.4, -150, 120], ['鼻子像奶奶！', 3.8, 170, 40], ['快拍照快拍照！', 4.2, -90, -60]];
      for (const [s, t0, dx, dy] of cheers) L(() => { if (lt < t0 || lt > 6.4) return; const [x, y] = proj(baby);
        ctx.globalAlpha = 1 - smooth((lt - 6.0) / 0.4); pill(s, clamp(x + dx, 200, 880), y - 220 + dy, 32, 'rgba(255,255,255,0.92)', '#e8588a', lt - t0); ctx.globalAlpha = 1; });
      if (lt > 3.0 && lt < 6) L(() => { const f = Math.max(0, Math.sin((lt - 3.0) * 5.3)) ** 14; if (f > 0.02) { ctx.fillStyle = `rgba(255,255,255,${0.5 * f})`; ctx.fillRect(0, 0, W, H); } });
      say(doctor, '大人很好，就是累。', 9.0, 10.5, lt, { size: 34, dx: 60 });
      if (lt < 3.2) { camPos = [0.3, 2.6, 7.0]; camTgt = [1.6, 1.9, -1.6]; camera.fov = 40; }
      else if (lt < 6.0) { camPos = [0.5, 2.6, 4.8]; camTgt = [0.6, 2.1, -0.3]; camera.fov = 40; }
      else { camPos = [0.4, 2.9, 3.4]; camTgt = [2.25, 2.3, -1.3]; camera.fov = 36;
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.4; bokeh.uniforms.aperture.value = 0.005; bokeh.uniforms.maxblur.value = 0.012; }
      break;
    }
    case 'ward': {   // 病床: 喂红糖水 → 粉色小袜子 → “你再大也是我的孩子” → “你一个人疼不疼” → “早忘了”
      ward.visible = true; dayLook(); setSky('#ffc9a8', '#ffe9d0'); G.uWarm.value = 0.45; sun.position.set(-5, 6, 3);
      drawCity(wardWinTex.userData.g, gt, 'dawn'); wardWinTex.needsUpdate = true;
      winL.color.set('#ffe2b8'); winL.position.set(-1.6, 3.0, -1.6); winL.intensity = 5; winL.distance = 6;
      const cry = at(lt, 10.8, 11.6), hug = at(lt, 14.8, 15.6);
      girl.root.visible = true; girl.root.position.set(0.5, 0.95 - 0.14 * 0.92, -1.55); girl.root.rotation.set(-0.22, 0, 0);
      const holdS = at(lt, 6.6, 7.2);
      girl.update(lt, { s: 0.92, keepPos: true, sitFloor: 1, mood: lt < 7 ? 'tired' : lt < 10.8 ? 'sad' : lt < 14.6 ? 'cry' : 'cry', tears: lt < 7 ? 0.2 : lerp(0.5, 1, cry), red: lt < 7 ? 0.3 : 0.8, sweat: lt < 7 ? 0.6 : 0.2,
        sob: cry * (1 - hug * 0.5), armLX: mixPose([-0.25], [-1.1], holdS)[0], armRX: mixPose([-0.25], [-1.1], holdS)[0], armLZ: -0.1 - 0.25 * holdS, armRZ: 0.1 + 0.25 * holdS,
        headYaw: lerp(-0.55, -0.25, hug), tilt: lerp(0, -0.25, hug), look: -0.8, lookY: 0.2, noBlink: lt > 11 && lt < 14 });
      // 妈妈坐在床边凳子上
      mom.root.position.set(lerp(-0.75, -0.55, hug), 0, lerp(-0.95, -1.05, hug)); mom.root.rotation.y = 1.25;
      const feed = lt < 3.8, give = at(lt, 4.0, 4.6) * (1 - at(lt, 6.6, 7.2));
      mom.update(lt, { sit: 1, mood: lt < 7.1 ? 'sad' : lt < 14.6 ? 'cry' : 'smile', tears: lt < 7.1 ? 0.5 : 1, red: 0.8, sob: lt > 7.1 && lt < 14.6 ? 0.6 : 0, lean: 0.15 + 0.12 * hug,
        armL: hug > 0 ? mixPose(POSE.reach, POSE.hug, hug) : feed ? [-1.15, 0.25 + 0.05 * Math.sin(lt * 3), -0.6 - 0.25 * Math.max(0, Math.sin(lt * 2.4))] : mixPose(POSE.idle, POSE.reach, give),
        armR: hug > 0 ? POSE.hug : feed ? [-0.9, 0.5, -1.1] : mixPose(POSE.idle, POSE.reach, give),
        ...(lt > 3.6 && lt < 4.2 ? { armL: [-0.35, -0.35, -0.2], lean: 0.35 } : !feed && hug === 0 ? { armL: mixPose(POSE.idle, [-1.5, 0.35, -0.9], give), armR: mixPose(POSE.idle, [-1.5, 0.35, -0.9], give) } : {}), headPitch: 0.1, headYaw: 0, headTilt: 0.1 * hug, look: 0.7, lookY: -0.1 });
      if (feed) {
        spoon.visible = true; cup.visible = true; const hp = handPos(mom, 0); spoon.position.copy(hp).add(new THREE.Vector3(0.05, 0.05, 0)); spoon.rotation.set(0, mom.root.rotation.y, 0);
        cup.position.copy(handPos(mom, 1)).add(new THREE.Vector3(0, 0.12, 0)); cup.rotation.set(0, 0, 0);
      }
      // 旧布包 (产房外攥了一夜的那个) 放在凳子边上: 红糖水和小袜子都是从里面拿出来的
      bag.visible = true; bag.scale.setScalar(0.8); bag.position.set(-1.05, 0.17, -0.3); bag.rotation.set(0, 0.9, 0);
      // 粉色小袜子: 从布包里 → 妈妈手里 → 放到女儿手心
      if (lt >= 3.8) {
        socks.visible = true;
        const a = handPos(mom, 'both').add(new THREE.Vector3(0, 0.12, 0)), b = girlHands().add(new THREE.Vector3(0, 0.1, 0.06));
        a.lerp(bag.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 1 - at(lt, 3.9, 4.6));   // 从旧布包里拿出来
        socks.position.copy(a.lerp(b, holdS)); socks.rotation.set(0.25, lerp(mom.root.rotation.y, 0, holdS), 0.05 * Math.sin(lt * 2));
        socks.scale.setScalar(1.3);
        L(() => { if (lt < 4.2 || lt > 7.4) return; const [x, y] = proj(socks); ctx.globalAlpha = 1 - smooth((lt - 7.0) / 0.4); pill('粉色小毛线袜 · 留了 28 年', clamp(x, 300, 780), y - 150, 30, 'rgba(232,88,138,0.92)', '#fff', lt - 4.4); ctx.globalAlpha = 1; });
      }
      ward.userData.crib.visible = true; baby.visible = true; baby.position.set(2.35, 1.12, -0.9); baby.rotation.set(0, 0.2, 0);   // 小宝宝在婴儿床里睡着 (光着小脚丫)
      for (let i = 0; i < 6; i++) { const h = hearts[i]; if (lt < 14.6) continue; const u = (lt * 0.35 + i / 6) % 1; h.visible = true; h.position.set(-0.1 + Math.sin(i * 2.1) * 0.7, 2.6 + u * 1.6, -1.2 + Math.cos(i) * 0.3); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); }
      if (lt < 3.8) { camPos = [2.2, 2.6, 2.2]; camTgt = [-0.1, 2.0, -1.3]; camera.fov = 34; }
      else if (lt < 7.1) { const p = socks.position; camPos = [p.x + 1.4, p.y + 0.35, p.z + 1.3]; camTgt = [p.x - 0.2, p.y + 0.15, p.z - 0.1]; camera.fov = 30;   // 越过女儿这边: 袜子在前, 妈妈哭的脸在后面虚着
        bokeh.enabled = true; bokeh.uniforms.focus.value = 1.9; bokeh.uniforms.aperture.value = 0.012; bokeh.uniforms.maxblur.value = 0.018; }
      else if (lt < 10.9) { camPos = [1.7, 2.35, 2.0]; camTgt = [-0.6, 2.05, -1.1]; camera.fov = 30;   // 越过女儿看妈妈
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.3; bokeh.uniforms.aperture.value = 0.005; bokeh.uniforms.maxblur.value = 0.012; }
      else if (lt < 14.5) { camPos = [0.55, 2.85, 2.3]; camTgt = [0.1, 2.25, -1.4]; camera.fov = 30;   // 越过妈妈看女儿
        bokeh.enabled = true; bokeh.uniforms.focus.value = 3.0; bokeh.uniforms.aperture.value = 0.005; bokeh.uniforms.maxblur.value = 0.012; }
      else { camPos = [1.3, 2.9, 4.4]; camTgt = [0.0, 2.0, -1.3]; camera.fov = 36; G.uLift.value = 0.05 * at(lt, 15, 17); }
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); dayLook(); setSky('#f597bc', '#ffd0e0'); petals.visible = true;
      mom.root.position.set(-0.55, 0, 0); mom.root.rotation.y = 0.45;
      mom.update(lt, { mood: 'smile', tears: 0.3, armL: POSE.hug, armR: POSE.hug, headTilt: 0.15, look: 0.5, lean: 0.08 });
      girl.root.visible = true; girl.root.position.set(0.55, 0, 0.05); girl.root.rotation.y = -0.45;
      girl.update(lt, { s: 0.95, mood: 'smile', tears: 0.3, armLZ: -0.9, armRZ: 0.6, armLX: -0.6, armRX: -0.5, tilt: -0.15, look: -0.6 });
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
  const { camPos, camTgt } = setup(sc, lt, gt);
  // 镜头: 慢慢推近 + 手持呼吸感 (+ 喊声时震一下)
  const push = 1 - 0.06 * (lt / sc.d) - 0.04 * (1 - smooth(lt / 0.8));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.06 * dir.length() / 8 + 0.01;
  pos.x += amp * Math.sin(gt * 0.7 + i) + shake * 0.05 * Math.sin(gt * 61); pos.y += amp * 0.6 * Math.sin(gt * 1.1 + i * 2) + shake * 0.04 * Math.sin(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  for (const b of [baby, oldBaby]) if (b.visible && b.userData.face) {   // 小宝宝的脸转向镜头 (只绕竖轴, 头朝左)
    b.rotation.y = Math.atan2(pos.x - b.position.x, pos.z - b.position.z); }
  for (const p of [motes, snow, petals]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (sc.chapter && lt < 3.4) { ctx.globalAlpha = 1 - smooth((lt - 2.9) / 0.5); pill(sc.chapter, 540, 170, 50, '#fff4d6', '#6a4a3a', lt - 0.2); ctx.globalAlpha = 1; }
  if (sc.memory) {   // 回忆: 四角一圈柔光
    const gr = ctx.createRadialGradient(540, 960, 600, 540, 960, 1150); gr.addColorStop(0, 'rgba(255,244,220,0)'); gr.addColorStop(1, 'rgba(255,244,220,0.55)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  if (sc.n === 'end') {
    const l1 = smooth((lt - 0.3) / 0.6), l2 = smooth((lt - 2.0) / 0.6), l3 = smooth((lt - 3.8) / 0.6);
    ctx.globalAlpha = l1; txt('那天产房外，', 540, 330, 60, '#ffffff', '#a2285e', 12); txt('所有人都在等一个孩子出生。', 540, 420, 60, '#ffffff', '#a2285e', 12);
    ctx.globalAlpha = l2; txt('只有一个人，', 540, 560, 60, INK, '#ffffff', 12); txt('在等她的孩子平安出来。', 540, 650, 60, INK, '#ffffff', 12);
    ctx.globalAlpha = l3; const s = 1 + 0.04 * Math.sin(lt * 4);
    ctx.save(); ctx.translate(540, 1540); ctx.scale(s, s); pill('你再大，也是妈妈的孩子 ♥', 0, 0, 56, '#e8588a', '#fff', lt - 3.8); ctx.restore();
    ctx.globalAlpha = l3 * 0.9; txt('No matter how old you are, you are still her child.', 540, 1640, 32, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
  drawCaptions(sc, lt);
  // 转场: 回忆从暖白淡入, 夜景从深紫淡入, 白天从白色淡入; 每段结尾轻轻压暗
  const fin = clamp(lt / (sc.memory && !SCENES[i - 1]?.memory ? 0.7 : 0.3));
  if (fin < 1 && i > 0) { ctx.fillStyle = sc.memory ? `rgba(255,244,220,${1 - fin})` : sc.night ? `rgba(20,10,32,${1 - fin})` : `rgba(255,255,255,${1 - fin})`; ctx.fillRect(0, 0, W, H); }
  const fout = clamp((lt - sc.d + 0.2) / 0.2);
  if (fout > 0 && i < SCENES.length - 1) { ctx.fillStyle = `rgba(20,10,32,${0.85 * fout})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].d;
window.READY = true;
