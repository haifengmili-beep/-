// 《如果妈妈什么都忘了……只记得那首摇篮曲呢？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
//
// 导演思路 (镜头语言):
//  · 同一个房间拍两次: 1986 年的婴儿房 → 2026 年妈妈的房间. 墙、窗、钟、小鸟挂饰都没变, 变的是人.
//  · 两个"手"的特写用同一个机位 (匹配剪辑): 1986 宝宝的小手握住妈妈的手指 → 2026 安娜的手握住妈妈的手.
//  · 色彩: 1986 暖黄台灯; 2026 失忆时去饱和、偏冷; 妈妈认出歌的那一刻颜色回来、变成金色夕阳.
//  · 眼神: 老妈妈失忆时眼睛里没有高光 (spark=0); 听到歌后高光一点点回来.
//  · 小鸟母题: 歌词 "我的小鸟" → 摇篮上的小鸟挂饰 → 四十年后还挂在窗边 → 安娜的小鸟发卡 → 结尾窗外小鸟飞过.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson, makeBaby, makeHand, makeBird } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');
const TL = await (await fetch('/timeline.json')).json();
const SCENES = TL.scenes;
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[1]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[0], i]));
const S = (a, b, x) => smooth((x - a) / (b - a));
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', GOLD = '#f0a020', RED = '#e0445e';
const WHO = { '妈妈': '#8464c4', '安娜': '#ee7a3c', '妈妈心里': '#8464c4' };

// 字幕 (旁白): cap 中文, en 英文, d 出现时间, who 说话人
const TEXT = {
  sing86: { cap: '1986年，年轻的妈妈\n每晚给6个月大的安娜唱同一首歌', en: 'In 1986, a young mother sang the same lullaby to 6-month-old Anna every night.', d: 0.9 },
  finger: { cap: '这句歌词，她唱了一遍又一遍', en: 'She sang that line night after night.', d: 2.6 },
  years: { cap: '四十年过去了', en: 'Forty years went by.', d: 0.4 },
  forget: { cap: '妈妈老了，得了阿尔茨海默症\n不记得家，也不记得女儿', en: "Now old, she has Alzheimer's. She doesn't remember home, or her daughter.", d: 0.5 },
  nurse: { cap: '她把女儿，当成了新来的护士', en: 'She mistook her own daughter for a new nurse.', d: 2.6 },
  photos: { cap: '“它先夺走面孔，\n然后是名字。”', en: '"First it takes the faces. Then the names."', d: 1.4, who: '安娜' },
  iam: { cap: '她客气地笑了笑\n完全没认出自己的女儿', en: 'She smiled politely. No recognition at all.', d: 3.0 },
  hand: { cap: '安娜握住妈妈的手\n决定再试最后一次', en: "Anna took her mother's hand and tried one last time.", d: 1.0 },
  sings: { cap: '当年，妈妈唱给她听\n这一次，她唱给妈妈听', en: 'Once, her mother sang it to her. Now she sings it back.', d: 1.2 },
  remember: { cap: '妈妈愣住了……\n然后，接上了第二句', en: 'Her mother froze... then sang the next line.', d: 2.9 },
  knows: { cap: '病带走了很多东西\n可这首歌，一直都在', en: 'The disease took so much. But the song stayed.', d: 2.3 },
  bird: { cap: '“无论你飞到哪里，我都会找到你”\n四十年后，她真的找到了', en: '"Wherever you fly, I will find you." Forty years later, she did.', d: 3.0 },
  why: { cap: '研究发现：和长期音乐记忆有关的脑区\n是阿尔茨海默症里受损最轻的地方之一', en: "Brain areas tied to long-term musical memory are among the least damaged in Alzheimer's.", d: 0.3 },
};
const DANMAKU = ['破防了', '她记得！', '哭死我了', '泪目', '多陪陪爸妈', '我的小鸟……', '心记得', '回家给妈妈唱首歌',
  '音乐真的有用', '眼泪止不住', '她找到了', '呜呜呜', '想妈妈了', '这首歌救了她'];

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
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDesat: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
              uSepia: { value: 0 }, uVig: { value: 0.3 }, uGrain: { value: 0 }, uGlow: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uDesat, uSepia, uVig, uGrain, uGlow; uniform vec3 uTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, vec3(l), uDesat) * uTint;
      vec3 sep = vec3(l*1.08+0.06, l*0.92+0.03, l*0.72);
      c = mix(c, sep, uSepia);
      c += (hash(vUv*vec2(1080.,1920.)+fract(uTime*7.)*91.)-0.5)*uGrain;
      float r = length((vUv-0.5)*vec2(1.0,1.25));
      c = mix(c, vec3(1.0,0.97,0.92), uGlow*smoothstep(0.35,0.75,r));   // 回忆: 边缘发白光
      c *= mix(1.0, smoothstep(0.95,0.3,r), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
function aimSun(x, z, dir = [2.5, 8, 5]) { sun.target.position.set(x, 0, z); sun.position.set(x + dir[0], dir[1], z + dir[2]); }
const lampLight = new THREE.PointLight('#ffbe78', 0, 9, 1.4); lampLight.position.set(-2.55, 2.0, -2.2); scene.add(lampLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 房间 (同一个家, 1986 和 2026 都是它)
const room = new THREE.Group(); scene.add(room);
const wallTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.045)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 28, h);
  g.fillStyle = 'rgba(255,255,255,1)';
  for (const [x, y] of [[46, 40], [142, 120], [46, 200], [210, 220]]) {   // 小星星
    g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 4 : 10; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.fill();
  }
});
wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(5, 3);
const backMat = std('#f6b5c9', { map: wallTex }), sideMat = std('#c5a8ec', { map: wallTex });
const winTex = canvasTex(512, 384, () => {});
const curtains = [];
const clockHands = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), backMat, false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), sideMat, false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), sideMat, false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skirting = box(16, 0.18, 0.06, '#ffffff', 0.02); skirting.position.set(0, 0.09, -3.37); room.add(skirting);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshBasicMaterial({ map: winTex })); glass.position.set(1.5, 2.6, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.5, 3.5], [2.7, 0.16, 1.5, 1.7], [0.16, 1.95, 0.22, 2.6], [0.16, 1.95, 2.78, 2.6], [0.1, 1.8, 1.5, 2.6]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const sill = box(2.9, 0.1, 0.36, '#ffffff', 0.03); sill.position.set(1.5, 1.62, -3.22); room.add(sill);
  for (const x of [-0.05, 3.05]) {   // 窗帘 (会轻轻飘)
    const piv = new THREE.Group(); piv.position.set(x, 3.75, -3.2); room.add(piv);
    const c = box(0.5, 2.6, 0.12, '#fff0f5', 0.05); c.position.y = -1.3; piv.add(c);
    const tie = box(0.54, 0.1, 0.16, '#f294b5', 0.03); tie.position.y = -1.6; piv.add(tie);
    curtains.push(piv);
  }
  const rod = box(3.8, 0.06, 0.06, '#d9a3b8', 0.02); rod.position.set(1.5, 3.78, -3.18); room.add(rod);
  // 墙上的钟 (左墙): 1986 和 2026 都在走
  const clock = new THREE.Group(); clock.position.set(-3.55, 3.4, -1.6); clock.rotation.y = Math.PI / 2; room.add(clock);
  const face = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 32), std('#fffaf0')); face.rotation.x = Math.PI / 2; clock.add(face);
  const rim = mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 32), std('#f294b5')); clock.add(rim);
  for (let i = 0; i < 12; i++) { const m = box(0.03, i % 3 ? 0.05 : 0.09, 0.02, '#42263f', 0.005); const a = i * Math.PI / 6; m.position.set(0.34 * Math.sin(a), 0.34 * Math.cos(a), 0.05); m.rotation.z = -a; clock.add(m); }
  for (const [len, wd] of [[0.22, 0.05], [0.32, 0.035]]) {
    const p = new THREE.Group(); p.position.z = 0.06; clock.add(p);
    const hnd = box(wd, len, 0.02, '#42263f', 0.01); hnd.position.y = len / 2 - 0.03; p.add(hnd); clockHands.push(p);
  }
  // 落地灯
  const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), std('#c98a5a')); pole.position.set(-2.55, 0.95, -2.5); room.add(pole);
  const base = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 24), std('#c98a5a')); base.position.set(-2.55, 0.03, -2.5); room.add(base);
}
const shadeMat = std('#ffe2b8', { emissive: new THREE.Color('#ffb56a'), emissiveIntensity: 0 });
{ const shade = mesh(new THREE.CylinderGeometry(0.26, 0.46, 0.48, 24, 1, true), shadeMat); shade.material.side = THREE.DoubleSide; shade.position.set(-2.55, 2.05, -2.5); room.add(shade); }

// 窗外: 白天 / 夜晚 / 金色傍晚 三种天, 可以混合; 鸟飞过
function drawWindow(p) {
  const g = winTex.userData.g, w = 512, h = 384;
  const mix3 = (d, n, gd) => { const c = new THREE.Color(d).lerp(new THREE.Color(n), p.night).lerp(new THREE.Color(gd), p.gold); return '#' + c.getHexString(); };
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, mix3('#86c2f3', '#4b3f8f', '#ff9f8a')); gr.addColorStop(1, mix3('#dcedfb', '#a585cf', '#ffe1a8'));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (p.night > 0.05) {
    g.fillStyle = `rgba(255,250,220,${p.night})`;
    const r = rng(4); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * 200, s = 1 + r() * 2.5 * (0.6 + 0.4 * Math.sin(p.t * 3 + i)); g.fillRect(x, y, s, s); }
    g.beginPath(); g.arc(380, 80, 34, 0, 7); g.fill();
    g.fillStyle = mix3('#86c2f3', '#4b3f8f', '#ff9f8a'); g.beginPath(); g.arc(395, 70, 30, 0, 7); g.fill();
  }
  if (p.gold > 0.05) { g.fillStyle = `rgba(255,236,170,${p.gold})`; g.beginPath(); g.arc(150, 250, 48, 0, 7); g.fill(); }
  if (p.day > 0.3) {   // 云
    g.fillStyle = `rgba(255,255,255,${0.9 * p.day})`;
    for (const [x, y] of [[(p.t * 14) % 600 - 60, 70], [(p.t * 9 + 300) % 600 - 60, 130]]) { g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 12, 30, 18, 0, 0, 7); g.fill(); }
  }
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) {
    const bh = 70 + r() * 150; const c = new THREE.Color(cols[(x / 46) % 5 | 0]).lerp(new THREE.Color('#5a4a8a'), p.night * 0.45);
    g.fillStyle = '#' + c.getHexString(); g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = p.night > 0.5 ? 'rgba(255,220,120,0.95)' : 'rgba(255,255,255,0.85)';
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12);
  }
  if (p.birds > 0) for (let i = 0; i < 4; i++) {   // 小鸟飞过窗外
    const u = p.birds * 1.4 - i * 0.12, x = -60 + u * 640, y = 150 - u * 60 + 20 * Math.sin(u * 9 + i) + i * 26;
    if (x < -40 || x > 560) continue;
    const fl = Math.sin(p.t * 14 + i * 2);
    g.fillStyle = ['#ffd54a', '#ff8fb3', '#8fd0ff', '#ffd54a'][i];
    g.beginPath(); g.ellipse(x, y, 14, 9, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 14, y - 16 * fl); g.lineTo(x + 6, y - 2); g.fill();
    g.fillStyle = '#ff9a3d'; g.beginPath(); g.moveTo(x + 13, y - 3); g.lineTo(x + 21, y); g.lineTo(x + 13, y + 3); g.fill();
  }
  winTex.needsUpdate = true;
}

// 小鸟挂饰 (1986 挂在摇篮上, 2026 还挂在窗边)
const mobile = new THREE.Group(); room.add(mobile);
const mobileBirds = [];
{
  const hook = box(0.04, 0.5, 0.04, '#ffffff', 0.01); hook.position.y = 0.25; mobile.add(hook);
  const spin = new THREE.Group(); mobile.add(spin); mobile.userData.spin = spin;
  for (let i = 0; i < 2; i++) { const a = box(1.0, 0.04, 0.04, '#f6a3bf', 0.01); a.rotation.y = i * Math.PI / 2; spin.add(a); }
  ['#ffd54a', '#ff8fb3', '#8fd0ff', '#b6e39a'].forEach((c, i) => {
    const a = i * Math.PI / 2, x = 0.48 * Math.cos(a), z = 0.48 * Math.sin(a);
    const str = box(0.012, 0.35, 0.012, '#ffffff', 0.004); str.position.set(x, -0.18, z); spin.add(str);
    const b = makeBird(c, 0.55); b.root.position.set(x, -0.42, z); b.root.rotation.y = -a; spin.add(b.root); mobileBirds.push(b);
  });
}

// ---------- 1986 婴儿房
const set86 = new THREE.Group(); room.add(set86);
const CRIB = [0.25, -1.75];
const crib = new THREE.Group(); crib.position.set(CRIB[0], 0, CRIB[1]); set86.add(crib);
{
  const cream = std('#fff6ee'), rail = std('#f6a3bf');
  for (const [x, z] of [[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]]) { const l = box(0.1, 1.25, 0.1, rail, 0.03); l.position.set(x, 0.62, z); crib.add(l); }
  const base = box(1.2, 0.12, 1.6, cream, 0.03); base.position.y = 0.5; crib.add(base);
  const matt = box(1.1, 0.14, 1.5, std('#ffffff'), 0.06); matt.position.y = 0.62; crib.add(matt);
  for (const sx of [-1, 1]) {
    const r = box(0.08, 0.08, 1.6, rail, 0.03); r.position.set(sx * 0.6, 1.2, 0); crib.add(r);
    for (let z = -0.65; z <= 0.66; z += 0.16) { const b = box(0.04, 0.6, 0.04, cream, 0.01); b.position.set(sx * 0.6, 0.88, z); crib.add(b); }
  }
  for (const sz of [-1, 1]) {
    const r = box(1.2, 0.08, 0.08, rail, 0.03); r.position.set(0, 1.2, sz * 0.8); crib.add(r);
    for (let x = -0.45; x <= 0.46; x += 0.15) { const b = box(0.04, 0.6, 0.04, cream, 0.01); b.position.set(x, 0.88, sz * 0.8); crib.add(b); }
  }
  const pillow = box(0.6, 0.1, 0.36, std('#ffe6ef'), 0.05); pillow.position.set(0, 0.73, -0.5); crib.add(pillow);
  const rug = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 48), std('#ffd0de'), false, true); rug.position.set(0.2, 0.015, -0.3); set86.add(rug);
  ['#ff8fb3', '#ffd54a', '#8fd0ff'].forEach((c, i) => { const b = box(0.3, 0.3, 0.3, c, 0.05); b.position.set(1.6 + i * 0.34, 0.15, -0.2 + (i % 2) * 0.2); b.rotation.y = i * 0.4; set86.add(b); });
  const rb = box(0.3, 0.3, 0.3, '#b6e39a', 0.05); rb.position.set(1.75, 0.45, -0.1); rb.rotation.y = 0.8; set86.add(rb);
}
const baby = makeBaby(); baby.root.position.set(CRIB[0], 0.69, CRIB[1] + 0.1); set86.add(baby.root);

// ---------- 2026 妈妈的房间
const set26 = new THREE.Group(); room.add(set26);
const MOM = [-0.68, -0.85, 1.3], ANNA = [0.68, -0.85, -1.3];   // x, z, 朝向
const chair = new THREE.Group(); chair.position.set(MOM[0], 0, MOM[1]); chair.rotation.y = MOM[2]; set26.add(chair);
{
  const c = std('#e88c9c'), c2 = std('#f4a9b5');
  const seat = box(1.05, 0.36, 0.95, c, 0.1); seat.position.y = 0.19; chair.add(seat);
  const cush = box(0.85, 0.08, 0.8, c2, 0.04); cush.position.set(0, 0.38, 0.05); chair.add(cush);
  const bk = box(1.05, 1.25, 0.24, c, 0.1); bk.position.set(0, 0.8, -0.42); chair.add(bk);
  for (const sx of [-1, 1]) { const a = box(0.2, 0.62, 0.95, c, 0.08); a.position.set(sx * 0.56, 0.42, 0); chair.add(a); }
  const stool = new THREE.Group(); stool.position.set(ANNA[0], 0, ANNA[1]); set26.add(stool);
  const sl = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.36, 20), std('#c98a5a')); sl.position.y = 0.18; stool.add(sl);
  const sc = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), std('#ffd0de')); sc.position.y = 0.4; stool.add(sc);
  const rug = box(3.4, 0.03, 2.4, std('#cdb7ec'), 0.01); rug.position.set(0, 0.015, -0.6); set26.add(rug);
  const tbl = new THREE.Group(); tbl.position.set(-1.75, 0, -0.2); set26.add(tbl);
  const tt = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), std('#f6e3c8')); tt.position.y = 0.72; tbl.add(tt);
  const tl = mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 10), std('#c98a5a')); tl.position.y = 0.36; tbl.add(tl);
  const mb = box(0.3, 0.2, 0.22, '#f294b5', 0.04); mb.position.set(0.1, 0.85, 0); tbl.add(mb);   // 音乐盒
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.1, 0.25, -2.7); set26.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.85, 0.13, '#5aae73', 0.04); l.position.set(2.98 + i * 0.05, 0.85, -2.7); l.rotation.z = -0.6 + i * 0.24; set26.add(l); }
}
// 墙上的相框 (同一张 1986 照片也挂在墙上)
function drawPhoto(g, w, h, kind, faceFade = 0, nameFade = 0) {
  g.fillStyle = '#fff8ee'; g.fillRect(0, 0, w, h);
  const ph = h * 0.78;
  const bg = g.createLinearGradient(0, 0, 0, ph); bg.addColorStop(0, kind === 2 ? '#bfe3ff' : '#ffd6e4'); bg.addColorStop(1, kind === 2 ? '#e8f6ff' : '#fff0f5');
  g.fillStyle = bg; g.fillRect(w * 0.06, h * 0.05, w * 0.88, ph);
  const person = (x, y, s, hair, dress, clip) => {
    g.fillStyle = dress; g.beginPath(); g.roundRect(x - 30 * s, y + 30 * s, 60 * s, 70 * s, 14 * s); g.fill();
    g.fillStyle = hair; g.beginPath(); g.roundRect(x - 30 * s, y - 34 * s, 60 * s, 80 * s, 16 * s); g.fill();
    g.fillStyle = '#f7d3bd'; g.beginPath(); g.roundRect(x - 24 * s, y - 22 * s, 48 * s, 48 * s, 12 * s); g.fill();
    g.fillStyle = '#2b1820'; for (const dx of [-9, 9]) { g.beginPath(); g.arc(x + dx * s, y, 4 * s, 0, 7); g.fill(); }
    g.strokeStyle = '#d2556f'; g.lineWidth = 3 * s; g.beginPath(); g.arc(x, y + 8 * s, 7 * s, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.fillStyle = hair; g.fillRect(x - 24 * s, y - 24 * s, 48 * s, 12 * s);
    if (clip) { g.fillStyle = clip; g.beginPath(); g.arc(x + 18 * s, y - 28 * s, 7 * s, 0, 7); g.fill(); }
    return [x, y];
  };
  const faces = [];
  if (kind === 0) {   // 1986: 妈妈抱着宝宝
    faces.push(person(w * 0.42, ph * 0.42, 1.25 * w / 300, '#6b4134', '#3fb0a0', '#ff7aa6'));
    g.fillStyle = '#ffc6d9'; g.beginPath(); g.roundRect(w * 0.5, ph * 0.62, w * 0.26, h * 0.16, 20); g.fill();
    g.fillStyle = '#f9dcc8'; g.beginPath(); g.arc(w * 0.63, ph * 0.6, w * 0.07, 0, 7); g.fill();
    g.fillStyle = '#2b1820'; for (const dx of [-0.025, 0.025]) { g.beginPath(); g.arc(w * (0.63 + dx), ph * 0.6, 3, 0, 7); g.fill(); }
    faces.push([w * 0.63, ph * 0.6]);
  } else if (kind === 1) {   // 安娜 7 岁
    faces.push(person(w * 0.5, ph * 0.45, 1.3 * w / 300, '#4a2e26', '#f4a259', '#ffd54a'));
  } else {   // 安娜毕业 + 妈妈
    faces.push(person(w * 0.35, ph * 0.45, 1.0 * w / 300, '#4a2e26', '#2c2c4a', '#ffd54a'));
    faces.push(person(w * 0.66, ph * 0.45, 1.0 * w / 300, '#8a6a5e', '#b99ae6', '#ff7aa6'));
    g.fillStyle = '#2c2c4a'; g.fillRect(w * 0.35 - 30, ph * 0.45 - 48 * w / 300, 60, 10);
  }
  if (faceFade > 0) for (const [x, y] of faces) {   // 面孔被一点点抹掉
    const r = 44 * w / 300 * (kind === 0 && x > w * 0.6 ? 0.7 : 1);
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.3);
    gr.addColorStop(0, `rgba(235,226,232,${faceFade})`); gr.addColorStop(0.75, `rgba(235,226,232,${faceFade * 0.95})`); gr.addColorStop(1, 'rgba(235,226,232,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill();
  }
  const name = ['妈妈 和 安娜 · 1986', '安娜 · 7岁', '安娜毕业啦'][kind];
  g.font = `${Math.round(h * 0.085)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(name).width, tx = w / 2, ty = h * 0.91;
  g.save(); g.beginPath(); g.rect(tx - tw / 2 + tw * nameFade, ty - h * 0.06, tw + 4, h * 0.12); g.clip();
  g.fillStyle = '#6b4a5a'; g.fillText(name, tx, ty); g.restore();
  if (nameFade > 0 && nameFade < 1) { g.fillStyle = 'rgba(200,180,190,0.6)'; g.fillRect(tx - tw / 2 + tw * nameFade - 6, ty - h * 0.05, 10, h * 0.1); }
}
const wallPhotos = [[-2.65, 2.75, 0.8, 0.95, 0], [-1.75, 2.45, 0.7, 0.8, 1], [-0.85, 2.85, 0.75, 0.88, 2]].map(([x, y, w, h, k]) => {
  const tex = canvasTex(300, Math.round(300 * h / w), (g, cw, ch) => drawPhoto(g, cw, ch, k));
  const fr = box(w + 0.1, h + 0.1, 0.06, '#f294b5', 0.02); fr.position.set(x, y, -3.36); set26.add(fr);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: tex })); pl.position.set(x, y, -3.32); set26.add(pl);
  return pl;
});
// 手里拿着的那张 1986 照片
const heldTex = canvasTex(300, 360, () => {});
const held = new THREE.Group(); scene.add(held);
{ const fr = box(0.78, 0.92, 0.04, '#f294b5', 0.02); fr.position.z = -0.025; held.add(fr);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.84), std('#ffffff', { map: heldTex, emissive: new THREE.Color('#ffffff'), emissiveMap: heldTex, emissiveIntensity: 0.25 })); held.add(pl); }
// 托盘 + 茶杯
const tray = new THREE.Group(); scene.add(tray);
{ const t = box(0.7, 0.05, 0.42, '#f6e3c8', 0.02); tray.add(t);
  const cup = mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 16), std('#ffffff')); cup.position.set(-0.1, 0.1, 0); tray.add(cup);
  const tea = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 16), std('#d98a4a')); tea.position.set(-0.1, 0.17, 0); tray.add(tea);
  const pot = box(0.2, 0.18, 0.16, '#f294b5', 0.06); pot.position.set(0.16, 0.12, 0); tray.add(pot); }

// ---------- 人物
const youngMom = makePerson({ style: 'long', clip: 'bow' });
const oldMom = makePerson({ style: 'bun', clip: 'bow', hair: '#cfc8cc', hairHi: '#ebe5e8', dress: '#b99ae6', dressDk: '#9a7bd0', skin: '#f5cfba',
                            leg: '#8f78b0', shoe: '#e88c9c', old: true, glasses: true, collar: '#fff6fa', skirtLen: 0.95 });
const anna = makePerson({ style: 'pony', clip: 'bird', hair: '#4a2e26', hairHi: '#6a4436', dress: '#f4a259', dressDk: '#e08a3c', shoe: '#ffffff', collar: '#ffffff' });
oldMom.root.scale.setScalar(0.95);
for (const p of [youngMom, oldMom, anna]) scene.add(p.root);
const cat = makeCat(); scene.add(cat.root);

// ---------- 手的特写 (离房间很远的一个小布景)
const INS = new THREE.Vector3(40, 0, 0);
const insert = new THREE.Group(); insert.position.copy(INS); scene.add(insert);
const quiltTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#ffc9dc'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; g.setLineDash([12, 10]);
  for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
  g.setLineDash([]); g.fillStyle = '#ffe48a';
  for (const [x, y] of [[64, 64], [192, 192], [320, 64], [448, 192], [64, 320], [320, 320], [192, 448], [448, 448]]) { g.beginPath(); g.ellipse(x, y, 20, 14, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 30, y - 8); g.lineTo(x + 30, y + 8); g.fill(); }
});
quiltTex.wrapS = quiltTex.wrapT = THREE.RepeatWrapping; quiltTex.repeat.set(2, 2);
const armTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e88c9c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,230,235,0.5)'; g.lineWidth = 3; g.setLineDash([10, 8]);
  for (let y = 40; y < h; y += 120) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
});
const insSurface = mesh(new THREE.PlaneGeometry(8, 8), std('#ffffff', { map: quiltTex }), false, true); insSurface.rotation.x = -Math.PI / 2; insert.add(insSurface);
const insBack = mesh(new THREE.PlaneGeometry(14, 8), std('#f6b5c9'), false, false); insBack.position.set(0, 3, -3); insert.add(insBack);
const momHand86 = makeHand({ sleeve: '#3fb0a0' }), babyHand = makeHand({ skin: '#f9dcc8', sleeve: '#ffc6d9' });
const momHand26 = makeHand({ skin: '#f5cfba', sleeve: '#b99ae6', ring: true, spots: true }), annaHand = makeHand({ sleeve: '#f4a259' });
const momHand26b = makeHand({ skin: '#f5cfba', sleeve: '#b99ae6', spots: true });
for (const hd of [momHand86, babyHand, momHand26, annaHand, momHand26b]) insert.add(hd.root);
const skirtTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b99ae6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.12)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); });
skirtTex.wrapS = skirtTex.wrapT = THREE.RepeatWrapping; skirtTex.repeat.set(3, 3);

// ---------- 科普台子 + 方块大脑
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const bench = box(2.6, 0.42, 0.7, '#fff0f5', 0.08); bench.position.set(0, 0.21, -0.2); scene.add(bench);
const brain = new THREE.Group(); scene.add(brain);
const brainParts = { base: [], hip: [], mus: [] };
{
  const v = 0.15, r = rng(21);
  for (let x = -1.15; x <= 1.15; x += v) for (let y = -0.8; y <= 0.9; y += v) for (let z = -1.4; z <= 1.4; z += v) {
    if (Math.abs(x) < 0.06) continue;                                   // 左右脑中间的缝
    const d = (x / 1.15) ** 2 + (y / 0.9) ** 2 * (y < 0 ? 1.6 : 1) + (z / 1.4) ** 2;
    const bump = 0.08 * Math.sin(x * 9 + z * 7) * Math.sin(y * 8);
    if (d > 1 + bump || d < 0.55) continue;
    const temporal = y < -0.15 && y > -0.75 && Math.abs(x) > 0.55 && z > -0.5 && z < 0.55;   // 颞叶内侧 (海马体附近), 示意
    const musical = y > 0.2 && Math.abs(x) < 0.45 && z > 0.05 && z < 0.95;                     // 前扣带回尾部 / 前辅助运动区附近, 示意
    (temporal ? brainParts.hip : musical ? brainParts.mus : brainParts.base).push([x, y, z, r()]);
  }
  const mk = (arr, mat) => { const im = new THREE.InstancedMesh(rbox(v * 0.92, v * 0.92, v * 0.92, 0.03, 2), mat, arr.length); im.castShadow = true; im.receiveShadow = true; brain.add(im); return im; };
  brainParts.baseM = mk(brainParts.base, std('#f7a8c2', { roughness: 0.6 }));
  brainParts.hipM = mk(brainParts.hip, std('#f7a8c2', { roughness: 0.6 }));
  brainParts.musM = mk(brainParts.mus, std('#ffd36a', { emissive: new THREE.Color('#ffb020'), emissiveIntensity: 0.6, roughness: 0.4 }));
  const stem = box(0.36, 0.6, 0.36, '#f294b5', 0.1); stem.position.set(0, -0.85, -0.45); brain.add(stem);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function updateBrain(t, atrophy, glow) {
  const set = (im, arr, f) => { arr.forEach(([x, y, z, rr], i) => { const s = f(rr); _p.set(x, y, z); _s.setScalar(s); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); }); im.instanceMatrix.needsUpdate = true; };
  set(brainParts.baseM, brainParts.base, () => 1);
  set(brainParts.hipM, brainParts.hip, rr => 1 - atrophy * (0.35 + 0.4 * rr));
  set(brainParts.musM, brainParts.mus, rr => 1 + 0.06 * glow * Math.sin(t * 5 + rr * 6));
  brainParts.hipM.material.color.set(new THREE.Color('#f7a8c2').lerp(new THREE.Color('#a89aa4'), atrophy));
  brainParts.musM.material.emissiveIntensity = 0.25 + 0.75 * glow * (0.75 + 0.25 * Math.sin(t * 4));
}
const flyBirds = ['#ffd54a', '#ff8fb3', '#8fd0ff'].map(c => { const b = makeBird(c, 0.9); scene.add(b.root); return b; });

const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.8, 7, 0.1); scene.add(sparkRoom);
const petals = makeSparkles(45, [14, 9, 10], '#ff9fc2', 1.0, 11, -0.3); scene.add(petals);
const sparkIns = makeSparkles(40, [6, 4, 6], '#fff4fa', 0.5, 5, 0.08); sparkIns.position.copy(INS).add(new THREE.Vector3(0, 0, 0)); scene.add(sparkIns);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 2.5);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function noteGlyph(x, y, s, col, a) {   // 画一个音符 ♪
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 5 * s;
  ctx.beginPath(); ctx.ellipse(x, y, 13 * s, 10 * s, -0.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 11 * s, y - 3 * s); ctx.lineTo(x + 11 * s, y - 52 * s); ctx.quadraticCurveTo(x + 32 * s, y - 40 * s, x + 30 * s, y - 22 * s); ctx.stroke();
  ctx.restore();
}
function notes(x, y, age, col = PINK, n = 6, spread = 1) {   // 从嘴边飘出来的音符
  if (age < 0) return;
  for (let i = 0; i < n; i++) {
    const u = ((age * 0.45 + i / n) % 1);
    if (age * 0.45 < i / n) continue;
    const nx = x + spread * (40 * Math.sin(u * 6 + i * 2) + (i % 2 ? 50 : -30) * u), ny = y - u * 360;
    noteGlyph(nx, ny, 0.9 + 0.4 * Math.sin(i), ['#ff6f9e', '#ffb020', '#7fb8ff', '#b28cff'][i % 4] || col, Math.sin(Math.PI * u));
  }
}
// 对话气泡: kind = say 说话 / sing 唱 / think 心里想; 逐字打出来
function bubble(text, ax, ay, who, age, kind = 'say', o = {}) {
  if (age < 0 || (o.end && age > o.end)) return;
  const sc = back(clamp(age / 0.35));
  const n = Math.floor((age - 0.1) * (o.cps || 13));
  const lines = text.split('\n'); const fs = o.size || 46;
  ctx.font = `${fs}px ${FONT}`;
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const bw = tw + 72, bh = lines.length * fs * 1.32 + 54;
  let cx = clamp(ax + (o.dx || 0), bw / 2 + 30, W - bw / 2 - 30), cy = clamp(ay - (o.up ?? 150) - bh / 2, bh / 2 + 150, 1300 - bh / 2);
  if (o.hud !== false && cy - bh / 2 < 600 && cx - bw / 2 < 360) cx = Math.min(W - bw / 2 - 20, 370 + bw / 2);
  cy += 5 * Math.sin(age * 2.2);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
  const fill = kind === 'sing' ? '#fff2f7' : '#ffffff', edge = kind === 'sing' ? PINK : kind === 'think' ? '#b9a6d8' : INK;
  ctx.shadowColor = 'rgba(66,38,63,0.3)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = 5;
  if (kind === 'think') {
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.setLineDash([14, 10]); ctx.stroke(); ctx.setLineDash([]);
    const dx = ax - cx, dy = ay - cy, L = Math.hypot(dx, dy);
    for (const [k, r] of [[0.55, 16], [0.72, 11], [0.86, 7]]) { const px = dx / L * (bh / 2 + (L - bh / 2) * (k - 0.4)), py = dy / L * (bh / 2 + (L - bh / 2) * (k - 0.4)); ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.stroke(); }
  } else {
    const dx = ax - cx, dy = ay - cy; const tx = clamp(dx * 0.35, -bw / 2 + 50, bw / 2 - 50);
    const tipX = clamp(dx * 0.6, -bw / 2 - 40, bw / 2 + 40), tipY = Math.min(bh / 2 + 70, Math.max(bh / 2 + 30, dy * 0.5));
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 26, bh / 2 - 4); ctx.lineTo(tipX, tipY); ctx.lineTo(tx + 26, bh / 2 - 4); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 30); ctx.stroke();
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(tx - 24, bh / 2 - 6); ctx.lineTo(tipX, tipY); ctx.lineTo(tx + 24, bh / 2 - 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 26, bh / 2); ctx.lineTo(tipX, tipY); ctx.lineTo(tx + 26, bh / 2); ctx.stroke();
  }
  let left = n;
  lines.forEach((l, i) => {
    const s = [...l].slice(0, Math.max(0, left)).join(''); left -= [...l].length;
    ctx.font = `${fs}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = kind === 'sing' ? '#c2386e' : kind === 'think' ? '#6c55a0' : INK;
    ctx.fillText(s, -tw / 2, -bh / 2 + 27 + fs * 0.66 + i * fs * 1.32);
  });
  if (kind === 'sing') { noteGlyph(bw / 2 - 6, -bh / 2 + 6, 0.8, '#ff6f9e', 1); }
  if (who) {   // 说话人名牌
    ctx.font = `30px ${FONT}`; const ww = ctx.measureText(who).width + 34;
    ctx.fillStyle = WHO[who] || INK; ctx.beginPath(); ctx.roundRect(-bw / 2 + 18, -bh / 2 - 22, ww, 44, 22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(who, -bw / 2 + 18 + ww / 2, -bh / 2 + 1);
  }
  ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
const projV = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
const wpos = (obj, off = [0, 0, 0]) => { obj.updateMatrixWorld(true); return obj.localToWorld(new THREE.Vector3(...off)); };
const head = p => proj(p.headG, [0, 0.95, 0.2]);    // 头顶 (气泡指向这里)
const mouth = p => proj(p.headG, [0, 0.2, 0.4]);

// 左侧 HUD: 1986 → 年份; 2026 → "她还记得的东西" 计数
function hudState(name, lt) {
  if (['sing86', 'finger'].includes(name)) return { title: '故事开始', sub: 'Y E A R', big: '1986', rows: [['安娜：6个月', 0], ['每晚：同一首摇篮曲', 0]], tag: ['♪ 摇篮曲', PINK], bump: name === 'sing86' ? lt : -1 };
  if (name === 'years') { const y = Math.round(1986 + 40 * smooth(clamp((lt - 0.2) / 2.8))); return { title: '时间流逝', sub: 'Y E A R', big: String(y), rows: [['安娜长大了', 0], ['妈妈变老了', 0]], tag: ['四十年', LAV], bump: -1 }; }
  const memo = ['forget', 'nurse', 'photos', 'iam', 'hand', 'sings', 'remember', 'knows', 'bird'];
  if (!memo.includes(name)) return null;
  const got = (name === 'remember' && lt > 3.2) || ['knows', 'bird'].includes(name);
  const rows = [['家', -1], ['女儿', -1]];
  if (got) rows.push(['她的歌', 1]);
  if (name === 'bird' && lt > 1.2) rows[1] = ['女儿：我的小鸟？', 2];
  const tag = got ? ['1 —— 她的歌', MINT] : name === 'iam' && lt > 3.0 ? ['没认出来', RED] : ['阿尔茨海默症', RED];
  return { title: '她还记得的东西', sub: 'M E M O R I E S', big: got ? '1' : '0', rows, tag, bump: name === 'forget' ? lt : name === 'remember' ? lt - 3.2 : -1, shakeRow: name === 'iam' && lt > 3.0 && lt < 3.6 ? 1 : -1 };
}
function drawHUD(name, lt) {
  const h = hudState(name, lt); if (!h) return;
  const x = 34, y = 300;
  ctx.save(); ctx.translate(x, y); ctx.scale(0.85, 0.85); ctx.translate(-x, -y);
  ctx.fillStyle = 'rgba(66,38,63,0.28)'; ctx.beginPath(); ctx.roundRect(x - 14, y - 40, 400, 380, 26); ctx.fill();
  txt(h.title, x, y, 42, '#fff', INK, 8, 'left');
  txt(h.sub, x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (h.bump >= 0 ? 0.6 + 0.4 * back(h.bump / 0.5) : 1);
  if (h.bump >= 0 && h.bump < 1.2 && h.big === '1') {   // 数字变成 1 时: 金光
    const gr = ctx.createRadialGradient(x + 40, y + 115, 0, x + 40, y + 115, 160);
    gr.addColorStop(0, `rgba(255,220,120,${0.8 * (1 - h.bump / 1.2)})`); gr.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 120, y - 40, 340, 320);
  }
  txt(h.big, x, y + 115, ns, h.big === '1' ? '#ffe14a' : '#fff', INK, 10, 'left');
  h.rows.forEach(([s, st], i) => {
    const mark = st === -1 ? '  ✗' : st === 1 ? '  ✓' : st === 2 ? '  ♥' : '';
    const col = st === -1 ? '#ffd0d8' : st >= 1 ? '#c8ffd8' : '#fff';
    const sx = i === h.shakeRow ? 8 * Math.sin(lt * 60) : 0;
    txt(s + mark, x + sx, y + 196 + i * 44, 32, col, INK, 7, 'left');
  });
  const ty = y + 196 + h.rows.length * 44 + 10;
  ctx.font = `30px ${FONT}`; const tw = ctx.measureText(h.tag[0]).width + 40;
  ctx.fillStyle = h.tag[1]; ctx.beginPath(); ctx.roundRect(x, ty, tw, 48, 24); ctx.fill();
  txt(h.tag[0], x + tw / 2, ty + 25, 30, '#fff');
  ctx.restore();
}
function drawCaption(name, lt) {
  const T = TEXT[name]; if (!T) return;
  const u0 = lt - T.d; if (u0 < 0) return;
  const lines = T.cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 62; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  if (T.who) pill(T.who, 540, y0 - 92, 32, WHO[T.who], '#fff', u0);
  lines.forEach((l, i) => { const u = u0 - i * 0.14; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', INK, 14); });
  const en = T.en;
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 19 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (u0 > 0.25) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.knows] + 2.2, end = STARTS[IDX.bird] + 0.5;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.2) * clamp((end - gt) / 0.8), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 64; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 260 + r() * 150, y = 150 + Math.floor(r() * 8) * 52;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景 (返回机位)
let labels = [];
const L = fn => labels.push(fn);
const drop = (lt, h = 4) => (1 - bounce(lt / 0.7)) * h;
function place(p, [x, z, ry], y = 0) { p.root.position.set(x, y, z); p.root.rotation.set(0, ry, 0); }
function era(k) {   // k: 0 = 1986 夜晚台灯, 1 = 2026 白天
  hemi.color.set(new THREE.Color('#ffe2cc').lerp(new THREE.Color('#f4f0ff'), k)); hemi.groundColor.set('#c99bb8');
  hemi.intensity = lerp(1.15, 1.45, k);
  sun.color.set(new THREE.Color('#c8ccff').lerp(new THREE.Color('#fff4e6'), k)); sun.intensity = lerp(0.9, 2.0, k);
  lampLight.intensity = lerp(9, 0, k); shadeMat.emissiveIntensity = lerp(1.6, 0, k);
  backMat.color.set(new THREE.Color('#f8b3c8').lerp(new THREE.Color('#efbccb'), k));
  sideMat.color.set(new THREE.Color('#c7a6ee').lerp(new THREE.Color('#c3b0e6'), k));
  setSky('#79b6f0', '#cfe6fb');
}
function warmth(w) {   // 认出来之后: 金色夕阳
  hemi.color.lerp(new THREE.Color('#ffe0c8'), w); sun.color.lerp(new THREE.Color('#ffc58a'), w); sun.intensity = lerp(sun.intensity, 2.6, w);
  lampLight.intensity = Math.max(lampLight.intensity, 4 * w); shadeMat.emissiveIntensity = Math.max(shadeMat.emissiveIntensity, 0.9 * w);
}
function setGrade(desat, tint, vig = 0.3) { G.uDesat.value = desat; G.uTint.value.set(...tint); G.uVig.value = vig; }
const T86 = [1.06, 1.0, 0.93], TCOOL = [0.95, 0.99, 1.05], TWARM = [1.08, 1.0, 0.9];
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// 1986: 妈妈在摇篮后面边摇边唱
function pose86(lt, gt) {
  place(youngMom, [CRIB[0] - 0.05, CRIB[1] - 1.12, 0]);
  youngMom.update(gt, { lean: 0.32, sway: 0.06 * Math.sin(lt * 2.2), head: [0.15 * Math.sin(lt * 1.1), 0.42, 0.12 * Math.sin(lt * 2.2)],
    armL: [-1.15 + 0.12 * Math.sin(lt * 2.2), 0.25], armR: [-0.95 + 0.1 * Math.sin(lt * 2.2 + 1), -0.2],
    eyes: (lt % 3.4) < 1.6 ? 'soft' : 'open', lookY: 1.4, look: 0, mouth: 'sing' });
  baby.update(gt, {});
  baby.root.rotation.z = 0.03 * Math.sin(lt * 2.2);
  mobile.position.set(CRIB[0] + 1.15, 2.8, CRIB[1] + 0.6); mobile.userData.spin.rotation.y = gt * 0.5;
}
function pose26(lt, gt, o = {}) {   // 2026: 老妈妈坐在扶手椅里
  place(oldMom, [MOM[0] + 0.03, MOM[1], MOM[2]]);
  oldMom.update(gt, { sit: 1, armL: [-0.55, 0.12], armR: [-0.55, -0.12], eyes: 'blank', spark: 0.15, mouth: 'flat', look: 0, noBlink: false, blinkEvery: 4.3, ...o });
  mobile.position.set(2.95, 2.75, -2.75); mobile.userData.spin.rotation.y = gt * 0.25;
}
function annaSit(gt, o = {}) { place(anna, ANNA); anna.update(gt, { sit: 1, lean: 0.12, ...o }); }
function catAt(x, z, ry, gt, lt, o = {}, entry = false) {
  cat.root.visible = true; cat.root.scale.setScalar(0.5); cat.root.position.set(x, 0, z); cat.root.rotation.y = ry;
  cat.update(gt, { dropY: entry ? drop(lt, 6) : 0, ...o });
}
function insertShot(k26, lt) {   // 手的特写 (同一机位): k26 = false → 1986, true → 2026
  insert.visible = true; sparkIns.visible = true;
  insSurface.material.map = k26 ? armTex : quiltTex; insBack.material.color.set(k26 ? '#efbccb' : '#f8b3c8');
  const [lower, upper] = k26 ? [momHand26, annaHand] : [momHand86, babyHand];
  momHand86.root.visible = babyHand.root.visible = !k26; momHand26.root.visible = annaHand.root.visible = k26; momHand26b.root.visible = false;
  lower.root.position.set(0.75, 0.1, 0.05); lower.root.rotation.set(0, Math.PI, 0); lower.root.scale.setScalar(1);
  if (!k26) {
    lower.root.position.x = lerp(1.4, 0.75, S(0, 0.8, lt));
    lower.curl([0.05, 1.5, 1.5, 1.5], 0.6);       // 伸出一根手指
    const d = S(0.5, 1.4, lt);
    upper.root.scale.setScalar(0.42); upper.root.rotation.set(0, -Math.PI / 2, 0);
    upper.root.position.set(0.25, lerp(0.8, 0.26, d), lerp(-0.25, -0.06, d) + 0.02 * Math.sin(lt * 3));
    const c = S(1.3, 1.9, lt); upper.curl(0.3 + 1.6 * c + 0.06 * Math.sin(lt * 5), 0.2 + 1.0 * c);
  } else {
    lower.curl(0.3, 0.2);
    const d = S(0.2, 1.3, lt);
    upper.root.scale.setScalar(1); upper.root.rotation.set(0, -Math.PI / 2, 0);
    upper.root.position.set(0.42, lerp(1.0, 0.31, d), lerp(-0.9, -0.42, d));
    upper.curl(0.25 + 0.55 * S(1.1, 1.7, lt), 0.4 + 0.2 * Math.sin(lt * 2.4) * S(1.6, 2.0, lt));   // 大拇指轻轻摩挲
  }
  aimSun(INS.x, INS.z, [-3, 7, 4]);
  return { pos: [INS.x + 0.45, 1.8, INS.z + 2.7], tgt: [INS.x + 0.2, 0.2, INS.z - 0.05], fov: 30, hand: 0.03, dof: [0, 0.005, 0.014] };
}

function setup(name, lt, dur, gt) {
  room.visible = true; set86.visible = false; set26.visible = false; mobile.visible = true; insert.visible = false; sparkIns.visible = false;
  stage.visible = false; bench.visible = false; brain.visible = false; held.visible = false; tray.visible = false;
  for (const o of [youngMom, oldMom, anna]) o.root.visible = false;
  cat.root.visible = false; flyBirds.forEach(b => b.root.visible = false); hearts.forEach(h => h.visible = false);
  mobileBirds.forEach(b => b.update(gt, 0.25));
  curtains.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.04 + 0.03 * Math.sin(gt * 1.3 + i)); c.rotation.x = 0.04 * Math.sin(gt * 1.1 + i); });
  clockHands[0].rotation.z = -gt * 0.05; clockHands[1].rotation.z = -Math.floor(gt) * Math.PI / 30;   // 秒针一格一格走
  G.uSepia.value = 0; G.uGrain.value = 0; G.uGlow.value = 0; bloom.strength = 0.22;
  aimSun(0, -0.8); era(1); setGrade(0, [1, 1, 1], 0.3);
  const win = { day: 1, night: 0, gold: 0, birds: 0, t: gt };
  let c = { pos: [0, 2.4, 9], tgt: [0, 1.3, 0], fov: 30, hand: 0.12, punch: 1, push: 0.05, dof: null, sub: 0 };
  switch (name) {
    case 'title': case 'sing86': case 'flash86': {
      set86.visible = true; era(0); setGrade(0, T86, 0.38); Object.assign(win, { day: 0, night: 1 });
      pose86(lt, gt);
      if (name === 'title') { c = { ...c, pos: [0.4, 3.0, 8.2], tgt: [0.2, 1.6, -1.6], fov: 32, hand: 0.1 }; break; }
      if (name === 'flash86') {   // 回忆闪回: 1986 年妈妈唱歌的特写, 泛黄 + 颗粒 + 白边
        G.uSepia.value = 0.75; G.uGrain.value = 0.1; G.uGlow.value = 0.55;
        const hp = wpos(youngMom.headG, [0, 0.4, 0]);
        c = { ...c, pos: [hp.x - 0.8, hp.y + 0.4, hp.z + 3.0], tgt: [hp.x + 0.05, hp.y - 0.35, hp.z + 0.2], fov: 32, hand: 0.05, punch: 0, push: 0 };
        L(() => bubble('嘘，睡吧，我的小鸟……', ...head(youngMom), '', 0.2 + lt, 'sing', { cps: 99, size: 40 }));
        break;
      }
      // 开场: 从窗边的月亮摇下来, 推到摇篮 (建立 "1986 · 夜晚 · 摇篮曲")
      const k = S(0, 4.6, lt);
      c = { ...c, pos: [lerp(2.4, 0.9, k), lerp(3.6, 2.7, k), lerp(7.0, 4.3, k)], tgt: [lerp(1.3, 0.2, k), lerp(2.4, 1.6, k), lerp(-3, -2.0, k)], fov: 36, hand: 0.06, push: 0 };
      L(() => notes(...mouth(youngMom), lt - 0.4));
      L(() => bubble('嘘，睡吧，\n我的小鸟……', ...head(youngMom), '妈妈', lt - 0.5, 'sing', { dx: 160 }));
      L(() => { const [x, y] = proj(baby.root, [0, 0.4, -0.3]); pill('安娜 · 6个月', x + 40, y + 120, 36, '#ffffffdd', INK, lt - 2.2); });
      break;
    }
    case 'finger': {
      if (lt < 2.2) {   // 特写: 宝宝的小手握住妈妈的手指
        c = { ...c, ...insertShot(false, lt), punch: 1, push: 0.06 };
        era(0); setGrade(0, T86, 0.42);
        L(() => pill('小小的手，握住妈妈的手指', 540, 1250, 40, '#ffffffdd', INK, lt - 1.4));
      } else {          // 特写: 妈妈低头唱第二句 (这句是后面的伏笔)
        const u = lt - 2.2;
        set86.visible = true; era(0); setGrade(0, T86, 0.42); Object.assign(win, { day: 0, night: 1 });
        pose86(lt, gt);
        const hp = wpos(youngMom.headG, [0, 0.35, 0]);
        c = { ...c, pos: [hp.x - 0.9 + 0.2 * u, hp.y + 0.45, hp.z + 3.3 - 0.25 * u], tgt: [hp.x + 0.05, hp.y - 0.35, hp.z + 0.2], fov: 32, hand: 0.04, punch: 0, push: 0, sub: 2.2 };
        L(() => notes(...mouth(youngMom), u));
        L(() => bubble('无论你飞到哪里，\n我都会找到你。', ...head(youngMom), '妈妈', u - 0.1, 'sing', { dx: 120, up: 120 }));
      }
      break;
    }
    case 'years': {   // 同一个机位, 房间在四十年里慢慢变样 (定格延时)
      const u = smooth(clamp((lt - 0.2) / 2.8));
      era(u); setGrade(lerp(0, 0.25, u), lerp3(T86, TCOOL, u), 0.35);
      const cyc = 0.5 + 0.5 * Math.sin(lt * 9);
      Object.assign(win, { day: cyc, night: 1 - cyc });
      set86.visible = u < 0.55; set26.visible = u > 0.35;
      set86.scale.setScalar(1); set26.scale.setScalar(1);
      crib.scale.setScalar(Math.max(0.001, 1 - S(0.2, 0.5, u)));
      baby.root.visible = u < 0.2;
      chair.scale.setScalar(Math.max(0.001, back(S(0.42, 0.62, u))));
      mobile.position.set(lerp(CRIB[0], 2.95, S(0.3, 0.7, u)), lerp(2.3, 2.75, S(0.3, 0.7, u)), lerp(CRIB[1] + 0.1, -2.75, S(0.3, 0.7, u)));
      mobile.userData.spin.rotation.y = gt * 2;
      clockHands[0].rotation.z = -lt * 30; clockHands[1].rotation.z = -lt * 360;   // 钟飞快地转
      wallPhotos.forEach((p, i) => p.scale.setScalar(Math.max(0.001, back(S(0.5 + i * 0.12, 0.62 + i * 0.12, u)))));
      c = { ...c, pos: [0.4, 3.0, 8.6], tgt: [0.2, 1.7, -1.6], fov: 46, hand: 0.05, push: 0.06 };
      L(() => { const a = S(0.1, 0.5, lt) * (1 - S(3.2, 3.6, lt)); ctx.globalAlpha = a; txt('四十年后', 540, 800, 120, '#ffffff', INK, 16); ctx.globalAlpha = 1; });
      break;
    }
    case 'forget': {   // 空镜一样的构图: 妈妈很小, 一个人望着窗外
      set26.visible = true; wallPhotos.forEach(p => p.scale.setScalar(1)); chair.scale.setScalar(1);
      setGrade(0.32, TCOOL, 0.42);
      pose26(lt, gt, { head: [0.55 + 0.05 * Math.sin(lt * 0.6), -0.05, 0.05], look: 0.6, lookY: -0.4 });
      catAt(0.5, 0.35, -0.3, gt, lt, { yaw: -0.7, pitch: -0.3, ears: 0.25 }, true);
      const k = S(0, dur, lt);
      c = { ...c, pos: [lerp(3.0, 2.5, k), lerp(2.3, 2.1, k), lerp(5.6, 4.6, k)], tgt: [-0.2, 1.4, -1.2], fov: 40, hand: 0.06, push: 0.03 };
      L(() => { const [x, y] = head(oldMom); pill('不记得家', x + 30, y - 60, 38, 'rgba(66,38,63,0.78)', '#fff', lt - 1.8); pill('不记得女儿', x + 90, y + 20, 38, 'rgba(66,38,63,0.78)', '#fff', lt - 2.3); });
      break;
    }
    case 'nurse': {
      set26.visible = true; setGrade(0.32, TCOOL, 0.42);
      catAt(0.05, 0.25, -0.2, gt, lt, { yaw: lt > 2 ? 0.8 : 0.2, ears: lt > 2.2 ? 0.9 : 0.2, eyes: lt > 2.2 ? 'normal' : 'normal' });
      const wk = S(0, 1.7, lt);
      tray.visible = true;
      place(anna, [lerp(3.3, 1.35, wk), -0.75, -Math.PI / 2]);
      const shocked = lt > 2.55;
      anna.update(gt, { walk: wk < 1 ? 1 : 0, armL: [-1.25, 0.15], armR: [-1.25, -0.15], head: [0, 0.05, 0],
        eyes: shocked ? (lt > 3.4 ? 'open' : 'wide') : 'open', mouth: shocked ? (lt > 3.4 ? 'sad' : 'o') : 'smile', brows: lt > 3.2 ? 'sad' : 'normal', spark: 1, look: 0 });
      { const p = wpos(anna.root, [0, 1.8, 0.78]); tray.position.copy(p); tray.rotation.set(0, -Math.PI / 2, shocked ? 0.04 * Math.sin(gt * 25) * (1 - S(2.6, 3.4, lt)) : 0); }
      pose26(lt, gt, { head: [lerp(0.55, -0.15, S(0.8, 1.4, lt)), 0, 0.05], mouth: lt > 1.4 && lt < 2.6 ? 'polite' : 'flat', look: 0 });
      if (lt < 2.4) {   // 过肩镜头: 从妈妈身后看安娜走进来
        c = { ...c, pos: [-2.3, 2.5, 0.9], tgt: [1.3, 1.9, -0.9], fov: 50, hand: 0.05, push: 0.04 };
        L(() => bubble('你是新来的\n护士吧？', ...head(oldMom), '妈妈', lt - 1.45, 'say', { dx: 250, up: 60 }));
      } else {          // 反打: 安娜的脸, 笑容一点点没了
        const u = lt - 2.4;
        const hp = wpos(anna.headG, [0, 0.4, 0]);
        c = { ...c, pos: [hp.x - 2.4 + 0.2 * u, hp.y - 0.3, hp.z + 1.3], tgt: [hp.x, hp.y - 0.3, hp.z], fov: 38, hand: 0.03, punch: 0.6, push: 0, sub: 2.4, dof: [0, 0.004, 0.01] };
      }
      break;
    }
    case 'photos': {   // 俯拍特写: 一双老人的手捧着 1986 年那张照片, 照片里的脸和名字一点点被抹掉
      insert.visible = true; sparkIns.visible = true; setGrade(0.3, TCOOL, 0.5);
      insSurface.material.map = skirtTex; insBack.material.color.set('#c3b0e6');
      for (const hd of [momHand86, babyHand, annaHand]) hd.root.visible = false;
      momHand26.root.visible = momHand26b.root.visible = true;
      held.visible = true; held.position.set(INS.x, 0.16, INS.z - 0.1); held.rotation.set(-Math.PI / 2 + 0.2, 0, 0.04 * Math.sin(lt * 0.8));
      momHand26.root.position.set(INS.x - 0.75, 0.2, INS.z - 0.05); momHand26.root.rotation.set(0, 0.25, -0.15); momHand26.curl(0.35, 0.1);
      momHand26b.root.position.set(INS.x + 0.75, 0.2, INS.z - 0.05); momHand26b.root.rotation.set(0, Math.PI - 0.25, 0.15); momHand26b.curl(0.35, 0.1);
      const tr = 0.01 * Math.sin(gt * 7); momHand26.root.position.y += tr; momHand26b.root.position.y -= tr;   // 手微微发抖
      const ff = S(1.3, 2.5, lt), nf = S(2.7, 3.8, lt);
      drawPhoto(heldTex.userData.g, 300, 360, 0, ff, nf); heldTex.needsUpdate = true;
      aimSun(INS.x, INS.z, [-3, 7, 4]);
      const k = S(0, dur, lt);
      c = { ...c, pos: [INS.x + 0.1, lerp(2.5, 2.2, k), INS.z + lerp(1.7, 1.4, k)], tgt: [INS.x, 0.15, INS.z - 0.12], fov: 34, hand: 0.02, push: 0, punch: 0.6, dof: [0, 0.002, 0.008] };
      L(() => bubble('这个宝宝……\n是谁家的呀？', 540, 300, '妈妈', lt - 0.35, 'say', { up: 0, hud: false }));
      L(() => { if (lt > 1.4 && lt < 2.8) pill('先忘掉面孔', 540, 1330, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 1.4); if (lt > 2.8) pill('再忘掉名字', 540, 1330, 40, 'rgba(66,38,63,0.85)', '#fff', lt - 2.8); });
      break;
    }
    case 'iam': {   // 双人侧面镜头: 两人之间的空隙就是 "陌生"
      set26.visible = true; setGrade(0.32, TCOOL, 0.42);
      const pol = lt > 1.9;
      pose26(lt, gt, { head: [0, 0, pol ? 0.08 : 0], mouth: pol ? 'polite' : 'flat', eyes: 'blank', spark: 0.12, look: 0, armL: [-0.55, 0.12], armR: [-0.55, -0.12] });
      const sad = lt > 3.2;
      annaSit(gt, { lean: 0.22, armR: [-1.0, -0.15], armL: [-0.7, 0.1], head: [0, sad ? 0.18 : 0, sad ? -0.06 : 0],
        eyes: 'open', mouth: sad ? 'sad' : 'smile', brows: lt > 2.6 ? 'sad' : 'up', tears: S(3.4, 4.2, lt) * 0.7, look: 0, lookY: sad ? 0.7 : 0 });
      catAt(1.45, 0.2, -0.5, gt, lt, { yaw: -0.5 + 0.4 * Math.sin(lt * 1.5), pitch: -0.2, ears: 0.8, look: Math.sin(lt * 1.5) });
      const k = S(0, dur, lt);
      c = { ...c, pos: [0, lerp(2.05, 2.0, k), lerp(5.2, 4.3, k)], tgt: [0, 1.75, -0.85], fov: 46, hand: 0.05, push: 0 };
      L(() => bubble('妈，我是安娜。\n是你的女儿啊。', ...head(anna), '安娜', lt - 0.25, 'say', { dx: 40, end: 1.6 }));
      L(() => bubble('哦……你好，安娜。\n谢谢你来看我。', ...head(oldMom), '妈妈', lt - 1.9, 'say', { dx: -20, up: lt > 1.9 ? 380 : 150 }));
      break;
    }
    case 'hand': {   // 匹配剪辑: 和 1986 年宝宝握手指同一个机位
      c = { ...c, ...insertShot(true, lt), punch: 0.4, push: 0.06 };
      setGrade(lerp(0.3, 0.2, S(1, 3, lt)), TCOOL, 0.5);
      L(() => pill('四十年前，是她握着妈妈的手指', 540, 1210, 38, '#ffffffdd', INK, lt - 1.9));
      break;
    }
    case 'sings': {   // 缓慢环绕: 安娜闭眼唱, 妈妈一动不动
      set26.visible = true; setGrade(lerp(0.28, 0.2, S(0, dur, lt)), TCOOL, 0.45);
      pose26(lt, gt, { armL: [-0.95, 0.25], armR: [-0.55, -0.12], head: [0, 0.05, 0], eyes: 'blank', spark: lerp(0.12, 0.35, S(2.5, 4.5, lt)), look: 0, noBlink: true });
      annaSit(gt, { lean: 0.28, armR: [-1.05, -0.3], armL: [-1.0, 0.3], head: [0, 0.05, -0.08 + 0.05 * Math.sin(lt * 1.8)], sway: 0.04 * Math.sin(lt * 1.8),
        eyes: 'soft', mouth: 'sing', brows: 'sad', tears: 0.35 });
      catAt(0.0, 0.35, 0, gt, lt, { yaw: -0.4, pitch: -0.3, ears: 0.1 });
      const a = lerp(0.5, -0.3, S(0, dur, lt)), R = 4.4;
      c = { ...c, pos: [R * Math.sin(a), 2.4, -0.85 + R * Math.cos(a)], tgt: [0, 1.85, -0.85], fov: 50, hand: 0.03, push: 0 };
      L(() => notes(...mouth(anna), lt - 0.3, PINK, 7, 0.8));
      L(() => bubble('嘘，睡吧，\n我的小鸟……', ...head(anna), '安娜', lt - 0.4, 'sing', { cps: 8 }));
      break;
    }
    case 'remember': {   // 推到妈妈脸上: 眼神里的光回来了
      set26.visible = true;
      const w = S(3.0, 5.0, lt);
      warmth(w); setGrade(lerp(0.2, 0.0, w), lerp3(TCOOL, TWARM, w), 0.45); Object.assign(win, { day: 1 - w, gold: w });
      const sing = lt > 2.9;
      const spark = lt < 1.75 ? 0.35 : lerp(0.35, 1, S(1.75, 3.2, lt));
      pose26(lt, gt, { armL: [-0.95, 0.25], armR: [-0.55, -0.12], head: [0, lt > 1.75 ? -0.06 : 0.05, lt > 1.75 ? 0.06 : 0],
        eyes: lt > 1.75 && lt < 2.3 ? 'wide' : sing && lt > 4.2 ? 'soft' : 'open', spark, brows: lt > 1.75 ? 'up' : 'normal',
        mouth: sing ? 'sing' : lt > 1.75 ? 'o' : 'flat', look: 0, noBlink: lt < 1.75, tears: S(3.6, 4.6, lt) * 0.6 });
      annaSit(gt, { lean: 0.28, armR: [-1.05, -0.3], armL: [-1.0, 0.3], eyes: sing ? 'wide' : 'soft', mouth: sing ? 'o' : 'sing', brows: 'sad', tears: 0.4 });
      const hp = wpos(oldMom.headG, [0, 0.4, 0]);
      const fwd = new THREE.Vector3(Math.sin(MOM[2]), 0, Math.cos(MOM[2]));
      const k = S(0, 3.6, lt), d = lerp(3.6, 2.4, k);
      c = { ...c, pos: [hp.x + 0.55 * d, hp.y + 0.05, hp.z + 1.0 * d], tgt: [hp.x, hp.y - 0.05, hp.z], fov: 30, hand: 0.025, push: 0, punch: 0.5, dof: [0, 0.003, 0.01] };
      L(() => bubble('……我认得\n这首歌。', ...head(oldMom), '妈妈心里', lt - 1.85, 'think', { dx: -160, up: 260, end: 1.0 }));
      L(() => notes(...mouth(oldMom), lt - 2.9, GOLD, 7, 1.1));
      L(() => bubble('无论你飞到哪里，\n我都会找到你……', ...head(oldMom), '妈妈', lt - 2.95, 'sing', { dx: 60, up: 120, cps: 8 }));
      break;
    }
    case 'knows': {
      set26.visible = true; warmth(1); setGrade(0, TWARM, 0.32); Object.assign(win, { day: 0, gold: 1 });
      pose26(lt, gt, { armL: [-0.95, 0.25], armR: [-0.55, -0.12], eyes: 'soft', mouth: 'sing', spark: 1, tears: 0.5, head: [0, 0.02, 0.06 * Math.sin(lt * 1.6)] });
      annaSit(gt, { lean: 0.3, armR: [-1.05, -0.3], armL: [-1.0, 0.3], eyes: lt < 2.2 ? 'wide' : 'happy', mouth: 'open', brows: 'sad', tears: 1, spark: 1, head: [0, 0, 0.08 * Math.sin(lt * 2)] });
      catAt(0.0, 0.35, 0, gt, lt, { hop: lt > 2.2 ? 0.6 : 0, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2) });
      if (lt < 2.2) {   // 安娜的特写: 又哭又笑
        const hp = wpos(anna.headG, [0, 0.4, 0]);
        const fwd = new THREE.Vector3(Math.sin(ANNA[2]), 0, Math.cos(ANNA[2]));
        c = { ...c, pos: [hp.x + fwd.x * 2.0 - 0.2, hp.y + 0.05, hp.z + fwd.z * 2.0 + 1.6], tgt: [hp.x, hp.y - 0.08, hp.z], fov: 30, hand: 0.03, push: 0.04, dof: [0, 0.003, 0.01] };
        L(() => bubble('她记得……\n她记得！', ...head(anna), '安娜', lt - 0.3, 'say', { dx: -40, up: 100 }));
      } else {          // 拉开: 金色的房间, 小鸟挂饰在转
        const u = lt - 2.2;
        hearts.forEach((h, i) => { h.visible = true; const q = (u * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 1.7 + 0.15 * Math.sin(u * 2 + i), 1 + q * 3.2, -0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.32 * Math.sin(Math.PI * q) + 0.01); });
        c = { ...c, pos: [0.3, 2.5, 5.4 + 0.4 * u], tgt: [0, 1.6, -1.0], fov: 46, hand: 0.06, punch: 0.6, push: 0, sub: 2.2 };
      }
      break;
    }
    case 'bird': {   // 妈妈伸手摸女儿的脸: "我的小鸟？"
      set26.visible = true; warmth(1); setGrade(0, TWARM, 0.32);
      Object.assign(win, { day: 0, gold: 1, birds: S(2.6, 5.4, lt) });
      const reach = S(0.2, 1.2, lt);
      pose26(lt, gt, { armL: [lerp(-0.95, -1.75, reach), lerp(0.25, 0.05, reach)], armR: [-0.55, -0.12], lean: 0.15 * reach,
        eyes: 'open', spark: 1, mouth: lt > 0.5 && lt < 2.2 ? 'o' : 'smile', brows: 'up', look: 0, tears: 0.4, head: [0, -0.05, 0.12 * reach] });
      annaSit(gt, { lean: 0.3, armR: [-1.05, -0.3], armL: [-1.0, 0.3], eyes: lt > 2.4 ? 'happy' : 'wide', mouth: lt > 2.4 ? 'open' : 'smile', brows: 'sad', tears: 0.9, head: [0, 0, -0.18 * reach] });
      catAt(0.0, 0.35, 0, gt, lt, { eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.5), pitch: -0.3 });
      mobile.userData.spin.rotation.y = gt * 0.8;
      hearts.forEach((h, i) => { h.visible = true; const q = (lt * 0.3 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 1.6, 1.2 + q * 3, -0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.28 * Math.sin(Math.PI * q) + 0.01); });
      if (lt < 3.0) {
        const k = S(0, 3, lt);
        c = { ...c, pos: [0.1, 2.3, lerp(4.6, 3.9, k)], tgt: [0, 1.9, -0.85], fov: 50, hand: 0.04, push: 0 };
      } else {   // 摇臂拉起: 房间、窗外飞过的小鸟
        const u = S(3.0, 5.6, lt);
        c = { ...c, pos: [lerp(0.1, 0.9, u), lerp(2.2, 3.3, u), lerp(3.9, 7.4, u)], tgt: [lerp(0, 0.8, u), lerp(1.9, 2.2, u), -1.4], fov: 32, hand: 0.04, punch: 0, push: 0, sub: 3.0 };
      }
      L(() => bubble('……我的小鸟？\n是你吗？', ...head(oldMom), '妈妈', lt - 0.6, 'say', { dx: -120, up: 170, cps: 9, end: 1.75 }));
      L(() => bubble('是我，妈妈。', ...head(anna), '安娜', lt - 2.4, 'say', { dx: 140, up: 120 }));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      hemi.color.set('#fff2f6'); hemi.intensity = 1.5; sun.intensity = 2.2; sun.color.set('#fff0e0'); aimSun(0, 0);
      setGrade(0, [1, 1, 1], 0.25);
      brain.visible = true; brain.position.set(0, 1.55 + 0.05 * Math.sin(lt * 2) + drop(lt, 3), 0); brain.rotation.set(0.15, -0.6 + 0.35 * Math.sin(lt * 0.5), 0);
      updateBrain(gt, S(0.6, 2.2, lt), S(1.8, 2.8, lt));
      c = { ...c, pos: [0, 2.4, 9.6], tgt: [0, 1.6, 0], fov: 30, hand: 0.1 };
      L(() => { const v = new THREE.Vector3(-0.95, -0.4, 0.1); brain.localToWorld(v); const [x, y] = projV(v);
        pill('海马体附近：先受损', clamp(x, 300, 780), y + 150, 36, 'rgba(110,95,110,0.9)', '#fff', lt - 0.9); txt('（记新事、认人名）', clamp(x, 300, 780), y + 210, 28, '#fff', INK, 6); });
      L(() => { const v = new THREE.Vector3(0, 0.7, 0.5); brain.localToWorld(v); const [x, y] = projV(v);
        pill('音乐记忆相关脑区：受损较轻', clamp(x, 300, 780), y - 150, 36, GOLD, '#fff', lt - 2.2); txt('前扣带回尾部 · 前辅助运动区（示意）', clamp(x, 300, 780), y - 90, 26, '#fff', INK, 6);
        notes(x, y - 20, lt - 2.4, GOLD, 5, 1.6); });
      L(() => pill('所以：名字忘了，歌还在', 540, 250, 44, PINK, '#fff', lt - 3.6));
      L(() => txt('Jacobsen 等，《Brain》，2015 · 脑区位置为示意', 540, 1440, 28, '#fff', INK, 6));
      break;
    }
    case 'end': {   // 粉色台子: 妈妈和安娜并排坐着, 一起哼歌
      room.visible = false; stage.visible = true; bench.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      hemi.color.set('#ffe6ee'); hemi.intensity = 1.5; sun.intensity = 2.3; sun.color.set('#fff0e0'); aimSun(0, 0);
      setGrade(0, [1.03, 1, 0.97], 0.25);
      oldMom.root.position.set(-0.55, 0, 0); oldMom.root.rotation.set(0, 0.12, 0);
      oldMom.update(gt, { sit: 1, eyes: 'soft', mouth: 'sing', spark: 1, head: [0.15, 0, 0.1], armL: [-0.5, 0.1], armR: [-0.6, -0.25] });
      anna.root.position.set(0.6, 0, 0); anna.root.rotation.set(0, -0.15, 0);
      anna.update(gt, { sit: 1, eyes: 'happy', mouth: 'smile', head: [-0.2, 0.05, 0.25], sway: 0.1, armL: [-0.6, 0.25], armR: [-0.5, -0.1] });
      catAt(0, 0, 0.9, gt, lt, { hop: 0.5, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 2) }, true);
      cat.root.position.set(0.05, 0.42 + 0, 0.55); cat.root.scale.setScalar(0.42);
      flyBirds.forEach((b, i) => { b.root.visible = true; const a = lt * 0.9 + i * 2.1; b.root.position.set(1.9 * Math.cos(a), 3.4 + 0.3 * Math.sin(a * 2 + i), 0.6 * Math.sin(a)); b.root.rotation.set(0, -a, 0.2); b.update(gt, 1); });
      hearts.forEach((h, i) => { h.visible = true; const q = (lt * 0.3 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 2.2, 0.8 + q * 3.4, -0.4 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * q) + 0.01); });
      c = { ...c, pos: [0, 2.2, 9.8], tgt: [0, 2.6, 0], fov: 32, hand: 0.1 };
      break;
    }
  }
  drawWindow(win);
  return c;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  let name = SCENES[i][0]; const dur = SCENES[i][1], lt = gt - STARTS[i];
  labels = [];
  // 回忆闪回: "remember" 里插入三下 1986 年的画面
  const flash = name === 'remember' && [[0.75, 1.0], [1.3, 1.5], [1.95, 2.15]].some(([a, b]) => lt >= a && lt < b);
  const c = setup(flash ? 'flash86' : name, flash ? lt + 1.0 : lt, dur, gt);
  const st = lt - c.sub;   // 镜头内时间 (同一段里切了机位就从 0 算)
  const push = 1 - c.push * (lt / dur) - c.punch * 0.08 * (1 - back(st / 0.45));
  const dir = new THREE.Vector3(...c.pos).sub(new THREE.Vector3(...c.tgt));
  const pos = new THREE.Vector3(...c.tgt).add(dir.multiplyScalar(push));
  pos.x += c.hand * Math.sin(gt * 0.9 + i); pos.y += c.hand * 0.5 * Math.sin(gt * 1.3 + i * 2);
  camera.position.copy(pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(...c.tgt);
  camera.updateMatrixWorld();
  bokeh.enabled = !!c.dof;
  if (c.dof) { bokeh.uniforms.focus.value = pos.distanceTo(new THREE.Vector3(...c.tgt)); bokeh.uniforms.aperture.value = c.dof[1]; bokeh.uniforms.maxblur.value = c.dof[2]; }
  sparkRoom.visible = petals.visible = room.visible || stage.visible;
  for (const s of [sparkRoom, petals, sparkIns]) s.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (flash) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 20; ctx.strokeRect(10, 10, W - 20, H - 20); txt('1986', 900, 200, 60, '#fff', INK, 8); }
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 600); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -160, 880, 320, 40); ctx.fill();
    txt('如果妈妈什么都忘了……', 0, -62, 66, INK); txt('只记得那首摇篮曲呢？', 0, 52, 76, '#e8588a'); ctx.restore();
    pill('一个关于记忆和歌的故事', 540, 860, 40, 'rgba(66,38,63,0.75)', '#fff', lt - 0.6);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('大脑会遗忘，', 540, 470, 96, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.7) / 0.5);
    txt('心不会。', 540, 600, 120, '#ffffff', '#c23f74', 16);
    ctx.globalAlpha = clamp((lt - 1.6) / 0.5);
    txt('为你爱的人唱首歌吧 ♪', 540, 1500, 58, INK, '#ffffff', 10);
    txt('趁他们还记得，也趁你还来得及', 540, 1590, 40, '#a2285e', '#ffffff', 8);
    ctx.globalAlpha = 1;
  }
  drawHUD(name, lt);
  drawCaption(name, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (flash) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
