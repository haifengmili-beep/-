// 《送爸爸最后一程，每个路口他都年轻一截》 3D 剧情短片. window.renderAt(t) 决定性渲染一帧.
// 一条河边的路: 送葬队伍 → 老槐树 (70岁) → 旧自行车 (55岁) → 庙会 (30岁, 肩上坐着小时候的她) → 渡口 (8岁) → 石桥 (年轻的奶奶提着马灯来接).
// 母题: 小时候他把她扛在肩上, 最后她把他背在背上; 她送爸爸, 桥那头也有一个妈妈在等他.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, mesh, box, heartTex, starTex, makeSparkles,
         makePerson, POSE, mixPose } from './lib.js';
import { makeGirl } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '爸');

// ------------------------------------------------------------------ 剧本 / 时间线
// 字幕: [起, 止, 中文行[], 英文, 行间隔]
const SCENES = [
  { n: 'hook', caps: [] },
  { n: 'procession', caps: [
    [0.4, 3.7, ['女儿送爸爸出殡那天，', '队伍走到河边渡口，'], 'The day she walked her father to his grave, the procession reached the river ferry.', 0.7],
    [3.9, 7.3, ['她听见有人喊她的小名。'], 'She heard someone call her childhood name.']] },
  { n: 'tree', caps: [
    [0.4, 4.5, ['回头一看，70岁的爸爸拄着拐，', '站在老槐树下冲她笑。'], 'She turned. Her 70-year-old father stood under the old locust tree, leaning on his cane, smiling.', 0.8],
    [4.7, 7.8, ['他说：“丫头，陪爸走一段。”'], '"Come walk a little way with me, girl."']] },
  { n: 'bike', chapter: '第一个路口', caps: [
    [0.4, 3.9, ['走着走着，', '爸爸的拐杖不见了，'], 'As they walked, his cane was gone,', 0.7],
    [4.1, 8.8, ['变成了55岁的样子，', '推着那辆旧自行车。'], 'and he was 55 again, pushing that old bicycle.', 0.8]] },
  { n: 'peanut', caps: [
    [0.4, 3.5, ['他从口袋里掏出一把炒花生，', '塞给她：'], 'He pulled a handful of roasted peanuts from his pocket and pressed them into her hand:', 0.7],
    [3.7, 7.3, ['“你小时候最爱吃这个。”'], '"You loved these when you were little."']] },
  { n: 'pigtail', caps: [
    [0.3, 3.1, ['女儿哭着说：', '“爸，我都四十了。”'], 'She cried, "Dad, I\'m forty now."', 0.6],
    [3.3, 8.3, ['他愣了一下：', '“在我这儿，你永远是', '那个扎羊角辫的丫头。”'], 'He paused. "To me, you\'ll always be that little girl with pigtails."', 0.7]] },
  { n: 'fair', chapter: '第二个路口', caps: [
    [0.4, 3.9, ['再往前走，', '爸爸变成了30岁，'], 'Further on, her father was 30,', 0.7],
    [4.1, 8.3, ['怀里抱着个小女孩，', '举得高高的。'], 'holding a little girl up high.', 0.7]] },
  { n: 'timid', caps: [
    [0.3, 3.1, ['那是小时候的她，', '坐在爸爸肩膀上看庙会。'], 'It was her, as a child, on her father\'s shoulder at the temple fair.', 0.7],
    [3.3, 6.4, ['“你小时候胆子小，', '上哪儿都得爸抱着。”'], '"You were such a scaredy-cat. I had to carry you everywhere."', 0.7]] },
  { n: 'touch', chapter: '第三个路口', caps: [
    [0.4, 3.5, ['女儿伸手想摸摸他的脸，'], 'She reached out to touch his face,'],
    [3.7, 6.8, ['他却退后一步，', '变成了8岁的小男孩。'], 'but he stepped back, and became an 8-year-old boy.', 0.7]] },
  { n: 'boy', caps: [
    [0.4, 3.8, ['光着脚，裤腿卷得老高，', '站在渡口边哭：'], 'Barefoot, trousers rolled up high, crying at the ferry:', 0.7],
    [4.0, 7.3, ['“我找不着我娘了。”'], '"I can\'t find my mum."']] },
  { n: 'carry', caps: [
    [0.4, 4.0, ['女儿蹲下来，给他擦眼泪，', '把他背起来：'], 'She knelt, wiped his tears, and lifted him onto her back:', 0.7],
    [4.2, 8.3, ['“不怕，我送你回家。”'], '"Don\'t be scared. I\'ll take you home."']] },
  { n: 'lantern', caps: [
    [0.4, 4.0, ['走到桥头，', '远处有人提着马灯走来，'], 'At the bridge, someone came towards them carrying a lantern.', 0.7],
    [4.2, 7.8, ['是奶奶年轻时的样子。'], 'It was Grandma, young again.']] },
  { n: 'handover', caps: [
    [0.4, 3.6, ['奶奶接过小男孩，', '抱在怀里，'], 'Grandma took the little boy into her arms,', 0.6],
    [3.8, 8.8, ['回头对女儿说：', '“送到这儿就行了，', '往后的路，我来陪他走。”'], 'and turned to her: "This is far enough. From here, I\'ll walk with him."', 0.7]] },
  { n: 'apart', caps: [
    [0.4, 7.2, ['女儿站在桥这头，', '看着他们走远。'], 'She stood at this end of the bridge and watched them go.', 0.9]] },
  { n: 'reveal', caps: [
    [0.3, 3.3, ['原来送爸爸最后一程的尽头，'], 'At the end of her father\'s last road,'],
    [3.5, 6.8, ['也有一个妈妈，', '在等他回家。'], 'there was a mother, too, waiting to take him home.', 0.8]] },
  { n: 'end', caps: [] },
];
const TL = await (await fetch('/timeline.json')).json();
{ const ALL = Object.fromEntries(SCENES.map(s => [s.n, s])); SCENES.length = 0;
  for (const t of TL.scenes) SCENES.push({ ...ALL[t.n], d: t.d }); }
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s.d; } }
const INK = '#42263f';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 2 倍超采样: 按 2160x3840 渲染再缩小, 边缘更干净
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.004, maxblur: 0.012 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.3, 0.6, 0.82); composer.addPass(bloom);
composer.addPass(new OutputPass());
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
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*0.01;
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
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 50; }
const P = () => { const l = new THREE.PointLight('#ffffff', 0, 6, 2); scene.add(l); return l; };
const lampL = P(), lampL2 = P(), fairL = P(), fairL2 = P(), winL = P(), fillL = P();
const lights = [lampL, lampL2, fairL, fairL2, winL, fillL];
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
scene.fog = new THREE.Fog('#ffd9b8', 30, 120);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); scene.fog.color.set(b); };
const glow = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op });
const textTex = (w, h, draw) => canvasTex(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); });

// ------------------------------------------------------------------ 世界: 一条沿着河的土路 (沿 x 轴, 人往 -x 走); 河在路后面 (z<-1.6); 远处对岸
const X = { proc: 6, tree: 2.2, bike: -3, fair: -10, ferry: -16.5, bridge: -23 };
const world = new THREE.Group(); scene.add(world);
let waterTex, sunDisc, moon, stars;
const BR = { x: X.bridge, z0: -1.5, z1: -12.5, h: 1.25 };   // 石拱桥: 从 z0 跨到对岸 z1
const bridgeY = z => { const u = clamp((BR.z0 - z) / (BR.z0 - BR.z1)); return 0.12 + BR.h * Math.sin(Math.PI * u); };
const bridgeSlope = z => { const u = clamp((BR.z0 - z) / (BR.z0 - BR.z1)); return BR.h * Math.PI * Math.cos(Math.PI * u) / (BR.z0 - BR.z1); };
const grassTex = (() => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9fcf7a'; g.fillRect(0, 0, w, h); const r = rng(9);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,150,70,0.35)' : 'rgba(230,240,150,0.35)'; g.fillRect(r() * w, r() * h, 3, 7); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24, 4); return t; })();
const dirtTex = (() => { const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#d9b88e'; g.fillRect(0, 0, w, h); const r = rng(4);
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,120,80,0.3)' : 'rgba(255,240,210,0.3)'; g.fillRect(r() * w, r() * h, 4 + r() * 6, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 1); return t; })();
const treeM = (c) => std(c, { roughness: 0.9 });
function makeTree(sc = 1, leaf = '#7fbf6a', leaf2 = '#a3d47e', seed = 1) {   // 方块树: 树干 + 几团叶子
  const g = new THREE.Group(), r = rng(seed);
  const tr = box(0.34, 2.4, 0.34, '#8a6448', 0.05); tr.position.y = 1.2; g.add(tr);
  for (let i = 0; i < 6; i++) { const s = 1.0 + r() * 0.8; const b = box(s, s * 0.8, s, treeM(i % 2 ? leaf : leaf2), 0.2);
    b.position.set((r() - 0.5) * 1.5, 2.6 + r() * 1.2, (r() - 0.5) * 1.2); b.rotation.y = r(); g.add(b); }
  g.scale.setScalar(sc); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
{
  const gr = mesh(new THREE.PlaneGeometry(90, 12), std('#ffffff', { map: grassTex }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.set(-8, 0, 5.4); world.add(gr);
  const path = mesh(new THREE.PlaneGeometry(90, 1.9), std('#ffffff', { map: dirtTex }), false, true); path.rotation.x = -Math.PI / 2; path.position.set(-8, 0.004, 0); world.add(path);
  const bank = mesh(new THREE.PlaneGeometry(90, 0.9), std('#8fbf6e'), false, true); bank.rotation.x = -Math.PI / 2 - 0.35; bank.position.set(-8, -0.12, -1.3); world.add(bank);
  // 河: 每帧重画的水面 (天色倒影 + 粼粼波光)
  waterTex = canvasTex(512, 512, () => {});
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 16), new THREE.MeshBasicMaterial({ map: waterTex, fog: true })); water.rotation.x = -Math.PI / 2; water.position.set(-8, -0.3, -9.6); world.add(water);
  // 对岸: 草坡 + 柳树 + 小村子 + 远山
  const fb = mesh(new THREE.PlaneGeometry(90, 30), std('#8cc070'), false, true); fb.rotation.x = -Math.PI / 2; fb.position.set(-8, -0.1, -32); world.add(fb);
  const r = rng(12);
  for (let i = 0; i < 16; i++) { const t = makeTree(0.9 + r() * 0.5, '#6fb46a', '#93cc78', i + 3); t.position.set(-40 + i * 5 + r() * 2, 0, -19 - r() * 4); world.add(t); }
  for (let i = 0; i < 9; i++) { const x = -34 + i * 7 + r() * 2, hh = 1.6 + r() * 0.8;
    const hs = box(2.4, hh, 1.8, ['#f4e4d0', '#efd6c8', '#e8e0d0'][i % 3], 0.04); hs.position.set(x, hh / 2, -23); world.add(hs);
    const rf = box(2.8, 0.5, 2.2, ['#5c6a8a', '#7a5a5a', '#5a6a6a'][i % 3], 0.06); rf.position.set(x, hh + 0.2, -23); world.add(rf);
    const wn = mesh(new THREE.PlaneGeometry(0.5, 0.45), glow('#ffd88a')); wn.position.set(x - 0.4, hh * 0.55, -22.09); wn.userData.win = true; world.add(wn); }
  for (let i = 0; i < 7; i++) { const m = mesh(new THREE.ConeGeometry(10 + r() * 6, 7 + r() * 5, 5), std(['#9db6d8', '#b0b8e0', '#a8c4d8'][i % 3], { flatShading: true }), false, false);
    m.position.set(-60 + i * 18, 2.5, -55 - r() * 10); m.rotation.y = r(); world.add(m); }
  sunDisc = mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#fff0c8', fog: false })); world.add(sunDisc);
  moon = new THREE.Group(); world.add(moon);
  { const m1 = mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: '#fff6d6', fog: false })); moon.add(m1); }
  stars = makeSparkles(260, [160, 40, 6], '#fffbe8', 2.4, 31, 0.0); stars.position.set(-10, 14, -110); world.add(stars);
  // 近处: 芦苇 + 路边小野花
  for (let i = 0; i < 90; i++) { const x = -40 + r() * 60, z = -1.0 - r() * 0.5; const rd = box(0.04, 0.6 + r() * 0.5, 0.04, '#c9b77a', 0.01); rd.position.set(x, 0.25, z); rd.rotation.z = (r() - 0.5) * 0.3; world.add(rd);
    if (i % 3 === 0) { const top = box(0.07, 0.2, 0.07, '#e8dcc0', 0.02); top.position.set(x, 0.65 + r() * 0.2, z); world.add(top); } }
  for (let i = 0; i < 120; i++) { const f = box(0.08, 0.05, 0.08, ['#ffffff', '#ffd95a', '#ff9fb8', '#c9b3ee'][i % 4], 0.02); f.position.set(-40 + r() * 60, 0.05, 1.1 + r() * 4); world.add(f); }
}
// 老槐树 (歪着长, 树冠很大, 挂着一串串白槐花)
const locust = new THREE.Group(); world.add(locust);
{ const bark = std('#7a5a44', { roughness: 1 });
  const t1 = box(0.7, 2.2, 0.7, bark, 0.12); t1.position.set(0, 1.1, 0); t1.rotation.z = 0.12; locust.add(t1);
  const t2 = box(0.55, 1.8, 0.55, bark, 0.1); t2.position.set(-0.3, 2.9, 0); t2.rotation.z = 0.3; locust.add(t2);
  for (const [a, y, l] of [[0.9, 3.3, 1.6], [-0.8, 3.6, 1.8], [0.2, 4.0, 1.3]]) { const b = box(0.3, l, 0.3, bark, 0.08); b.position.set(Math.sin(a) * 0.7 - 0.3, y + 0.4, 0); b.rotation.z = -a; locust.add(b); }
  const r = rng(77);
  for (let i = 0; i < 11; i++) { const s = 1.3 + r() * 1.0; const b = box(s, s * 0.75, s, treeM(i % 2 ? '#6aa860' : '#8cc474'), 0.25); b.position.set((r() - 0.5) * 3.6 - 0.3, 4.4 + r() * 1.4, (r() - 0.5) * 2.4); b.rotation.y = r(); locust.add(b); }
  for (let i = 0; i < 26; i++) { const c = box(0.12, 0.3, 0.12, '#fbf8ec', 0.04); c.position.set((r() - 0.5) * 3.8 - 0.3, 3.8 + r() * 0.8, (r() - 0.5) * 2.6); locust.add(c); }
  const stone = box(0.9, 0.35, 0.6, '#b8b0a8', 0.1); stone.position.set(0.9, 0.17, 0.5); locust.add(stone);
  locust.traverse(o => { if (o.isMesh) o.castShadow = true; });
  locust.position.set(X.tree - 0.4, 0, -1.4); }
// 庙会: 红灯笼串 + 小摊 (糖葫芦 / 风车 / 糖人) + 戏台牌楼
const fair = new THREE.Group(); world.add(fair);
const fairLanterns = [], pinwheels = [];
function makeRedLantern(sc = 1) {
  const g = new THREE.Group();
  const b = mesh(new THREE.SphereGeometry(0.2, 16, 12), std('#e8333f', { emissive: '#ff4a3a', emissiveIntensity: 0.6, roughness: 0.5 })); b.scale.y = 0.85; g.add(b);
  for (const y of [0.17, -0.17]) { const c = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), std('#e8b04a', { metalness: 0.3 })); c.position.y = y; g.add(c); }
  const tas = box(0.04, 0.2, 0.04, '#ffd24a', 0.01); tas.position.y = -0.32; g.add(tas);
  g.scale.setScalar(sc); return g;
}
{
  // 牌楼 (红柱 + 绿瓦 + 匾 “庙会”)
  const red = std('#c8323f'), tile = std('#3f8a6a');
  for (const sx of [-1, 1]) { const c = box(0.25, 3.6, 0.25, red, 0.04); c.position.set(sx * 1.6, 1.8, 0); fair.add(c); }
  const beam = box(3.8, 0.3, 0.35, red, 0.04); beam.position.y = 3.4; fair.add(beam);
  const roof = box(4.4, 0.35, 0.9, tile, 0.08); roof.position.y = 3.85; fair.add(roof);
  const ridge = box(4.6, 0.12, 0.3, std('#2f6a50'), 0.04); ridge.position.y = 4.08; fair.add(ridge);
  const sgT = textTex(320, 120, (g) => { g.fillStyle = '#1f3a6a'; g.fillRect(0, 0, 320, 120); g.strokeStyle = '#e8b04a'; g.lineWidth = 8; g.strokeRect(6, 6, 308, 108); g.fillStyle = '#ffd24a'; g.font = 'bold 72px "WenQuanYi Zen Hei"'; g.fillText('庙 会', 160, 64); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshStandardMaterial({ map: sgT, emissive: '#ffffff', emissiveMap: sgT, emissiveIntensity: 0.25 })); sg.position.set(0, 3.0, 0.14); fair.add(sg);
  fair.userData.gate = [];
  // 小摊: 三个带红白条纹棚子的摊位, 沿河岸一排
  const stripe = canvasTex(64, 64, (c) => { for (let x = 0; x < 64; x += 16) { c.fillStyle = (x / 16) % 2 ? '#ffffff' : '#e8455f'; c.fillRect(x, 0, 16, 64); } }); stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(3, 1);
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Group(); s.position.set(-3.6 + i * 2.8 + (i > 0 ? 1.6 : 0), 0, -0.4); fair.add(s);
    const tb = box(1.6, 0.9, 0.7, '#c98e5a', 0.04); tb.position.y = 0.45; s.add(tb);
    for (const sx of [-1, 1]) { const p = box(0.07, 2.2, 0.07, '#8a5a3a', 0.02); p.position.set(sx * 0.78, 1.1, 0.3); s.add(p); }
    const aw = box(1.9, 0.08, 1.0, std('#ffffff', { map: stripe }), 0.03); aw.position.set(0, 2.2, 0.1); aw.rotation.x = 0.25; s.add(aw);
    if (i === 0) {   // 糖葫芦: 草把子上插满一串串红果
      const st = box(0.12, 1.3, 0.12, '#d8c07a', 0.04); st.position.set(0.3, 1.5, 0); s.add(st);
      const hay = box(0.34, 0.5, 0.34, '#e8d08a', 0.12); hay.position.set(0.3, 1.9, 0); s.add(hay);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, sk = new THREE.Group(); sk.position.set(0.3 + Math.cos(a) * 0.2, 1.95, Math.sin(a) * 0.2); sk.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); s.add(sk);
        const stick = box(0.015, 0.5, 0.015, '#e8d8b0', 0.004); stick.position.y = 0.25; sk.add(stick);
        for (let j = 0; j < 4; j++) { const hw = mesh(new THREE.SphereGeometry(0.045, 10, 8), std('#d8202e', { emissive: '#ff3030', emissiveIntensity: 0.25, roughness: 0.3 })); hw.position.y = 0.2 + j * 0.085; sk.add(hw); } }
    } else if (i === 1) {   // 风车: 一排五彩小风车, 会转
      for (let k = 0; k < 5; k++) { const pw = new THREE.Group(); pw.position.set(-0.6 + k * 0.3, 1.25 + (k % 2) * 0.2, 0.35); s.add(pw);
        const stick = box(0.02, 0.4, 0.02, '#e8d8b0', 0.005); stick.position.y = -0.2; pw.add(stick);
        const blades = new THREE.Group(); pw.add(blades);
        for (let j = 0; j < 4; j++) { const bl = box(0.14, 0.05, 0.01, ['#ffd24a', '#5fb0f0', '#ff6f8f', '#7cd38a'][(j + k) % 4], 0.01); bl.position.x = 0.07; const bp = new THREE.Group(); bp.rotation.z = j * Math.PI / 2; bp.add(bl); blades.add(bp); }
        pinwheels.push(blades); }
    } else {   // 糖人 / 小玩具
      for (let k = 0; k < 4; k++) { const toy = box(0.16, 0.22, 0.06, ['#ffcf6a', '#f4a63a', '#ffe08a', '#e89a3a'][k], 0.04); toy.position.set(-0.5 + k * 0.33, 1.15, 0.2); s.add(toy); }
    }
  }
  // 灯笼串: 横跨路面的三条绳子
  for (let j = 0; j < 3; j++) {
    const x0 = -4.5 + j * 3.0;
    for (const sz of [-1, 1]) { const p = box(0.08, 3.4, 0.08, '#8a5a3a', 0.02); p.position.set(x0 + 1.2, 1.7, sz * 1.5 - 0.3); fair.add(p); }
    for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6, z = lerp(-1.8, 1.2, u), y = 3.3 - 0.45 * Math.sin(Math.PI * u);
      const l = makeRedLantern(0.75); l.position.set(x0 + 1.2, y, z); fair.add(l); fairLanterns.push(l); }
  }
  fair.traverse(o => { if (o.isMesh) o.castShadow = true; });
  fair.position.set(X.fair, 0, -1.0);
}
// 渡口: 木栈桥伸进河里 + 一条拴着的小木船 + 木牌 “渡口”
const ferry = new THREE.Group(); world.add(ferry);
let boat;
{ const wood = std('#a87a52'), dk = std('#7a5638');
  for (let i = 0; i < 9; i++) { const pl = box(1.4, 0.08, 0.36, i % 2 ? wood : std('#b88a5e'), 0.02); pl.position.set(0, 0.05, -1.2 - i * 0.38); ferry.add(pl); }
  for (const z of [-1.4, -2.6, -3.9]) for (const sx of [-1, 1]) { const p = box(0.14, 1.0, 0.14, dk, 0.03); p.position.set(sx * 0.62, -0.2, z); ferry.add(p); }
  const post = box(0.12, 1.4, 0.12, dk, 0.03); post.position.set(-0.9, 0.7, -0.9); ferry.add(post);
  const sgT = textTex(240, 110, (g) => { g.fillStyle = '#f2e2c4'; g.fillRect(0, 0, 240, 110); g.strokeStyle = '#7a5638'; g.lineWidth = 8; g.strokeRect(4, 4, 232, 102); g.fillStyle = '#5a3a2a'; g.font = 'bold 62px "WenQuanYi Zen Hei"'; g.fillText('渡 口', 120, 58); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.37), new THREE.MeshStandardMaterial({ map: sgT })); sg.position.set(-0.9, 1.25, -0.83); ferry.add(sg);
  boat = new THREE.Group(); ferry.add(boat); boat.position.set(-1.3, -0.22, -3.0);
  { const hull = box(0.8, 0.3, 2.4, '#8a5a3a', 0.12); boat.add(hull); const inner = box(0.62, 0.05, 2.1, '#c99a6a', 0.02); inner.position.y = 0.13; boat.add(inner);
    const roof = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12, 1, true, 0, Math.PI), std('#6a5a48', { side: THREE.DoubleSide })); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.rotation.order = 'YXZ'; roof.rotation.set(0, 0, 0);
    const rf = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12, 1, true, -Math.PI / 2, Math.PI), std('#6a5a48', { side: THREE.DoubleSide })); rf.rotation.x = Math.PI / 2; rf.position.set(0, 0.2, 0); boat.add(rf);
    const oar = box(0.05, 0.05, 1.6, '#c9a06a', 0.01); oar.position.set(0.3, 0.2, 1.0); oar.rotation.y = 0.3; boat.add(oar); }
  ferry.traverse(o => { if (o.isMesh) o.castShadow = true; });
  ferry.position.set(X.ferry, 0, 0); }
// 石拱桥 + 桥头柳树 + 对岸桥头的小屋 (窗子亮着灯)
const bridge = new THREE.Group(); world.add(bridge);
{ const stone = std('#c9c2bc', { roughness: 0.95 }), stone2 = std('#b5aca6', { roughness: 0.95 });
  const N = 18, L = (BR.z0 - BR.z1) / N;
  for (let i = 0; i < N; i++) {
    const z = BR.z0 - (i + 0.5) * L, y = bridgeY(z), sl = bridgeSlope(z);
    const seg = box(1.9, 0.5, L * 1.25 / Math.cos(Math.atan(sl)), i % 2 ? stone : stone2, 0.015); seg.position.set(0, y - 0.25, z); seg.rotation.x = -Math.atan(sl); bridge.add(seg);
    for (const sx of [-1, 1]) { const post = box(0.16, 0.7, 0.16, stone2, 0.04); post.position.set(sx * 0.92, y + 0.3, z); bridge.add(post);
      const rail = box(0.1, 0.1, L * 1.05 / Math.cos(Math.atan(sl)), stone, 0.02); rail.position.set(sx * 0.92, y + 0.55, z); rail.rotation.x = -Math.atan(sl); bridge.add(rail); }
  }
  // 拱 (三个桥洞的桥墩)
  for (const u of [0.25, 0.5, 0.75]) { const z = lerp(BR.z0, BR.z1, u); const pier = box(2.0, 1.0, 0.7, stone2, 0.05); pier.position.set(0, -0.3, z); bridge.add(pier); }
  bridge.traverse(o => { if (o.isMesh) o.castShadow = true; });
  bridge.position.set(BR.x, 0, 0);
  const willow = new THREE.Group(); willow.position.set(BR.x + 3.4, 0, -1.3); world.add(willow);
  { const tr = box(0.4, 2.6, 0.4, '#7a5a44', 0.08); tr.position.y = 1.3; willow.add(tr); const r = rng(5);
    const cr = box(2.4, 0.9, 2.0, treeM('#8cc474'), 0.3); cr.position.y = 3.0; willow.add(cr);
    for (let i = 0; i < 22; i++) { const s = box(0.08, 1.4 + r() * 0.8, 0.08, treeM(i % 2 ? '#7cba66' : '#a2d47e'), 0.02); s.position.set((r() - 0.5) * 2.4, 2.2 - r() * 0.3, (r() - 0.5) * 2.0); willow.add(s); }
    willow.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  const hut = new THREE.Group(); hut.position.set(BR.x + 0.6, 0, BR.z1 - 2.4); world.add(hut);
  { const w = box(3.0, 2.0, 2.2, '#efe2cc', 0.04); w.position.y = 1.0; hut.add(w); const rf = box(3.5, 0.5, 2.7, '#5c6a8a', 0.08); rf.position.y = 2.2; hut.add(rf);
    const win = mesh(new THREE.PlaneGeometry(0.7, 0.6), glow('#ffcf7a')); win.position.set(0.6, 1.1, 1.11); hut.add(win);
    const dr = mesh(new THREE.PlaneGeometry(0.6, 1.3), glow('#ffd89a')); dr.position.set(-0.6, 0.65, 1.11); hut.add(dr); }
}

// ------------------------------------------------------------------ 道具
const cane = new THREE.Group(); scene.add(cane);   // 拐棍: 手柄在 (0,0,0), 往下 1.0
{ const wood = std('#8a5a3a'); const s = box(0.05, 1.0, 0.05, wood, 0.015); s.position.y = -0.5; cane.add(s);
  const h = box(0.16, 0.05, 0.06, wood, 0.02); h.position.set(0.05, 0.0, 0); cane.add(h);
  const tip = box(0.07, 0.05, 0.07, '#2b2228', 0.015); tip.position.y = -1.0; cane.add(tip); cane.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
// 旧自行车 (二八大杠, 墨绿色, 后座)
const bike = new THREE.Group(); scene.add(bike);
const wheels = [];
{ const frame = std('#2f4a3e', { metalness: 0.3, roughness: 0.5 }), chrome = std('#c9ced6', { metalness: 0.7, roughness: 0.3 }), tire = std('#2a2628');
  for (const x of [-0.55, 0.55]) { const w = new THREE.Group(); w.position.set(x, 0.36, 0); bike.add(w); wheels.push(w);
    const t = mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 28), tire); w.add(t);
    for (let k = 0; k < 8; k++) { const sp = box(0.008, 0.64, 0.008, chrome, 0.002); sp.rotation.z = k * Math.PI / 8; w.add(sp); }
    const hub = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10), chrome); hub.rotation.x = Math.PI / 2; w.add(hub); }
  const bar = (x1, y1, x2, y2, m = frame, th = 0.04) => { const l = Math.hypot(x2 - x1, y2 - y1); const b = box(l, th, th, m, 0.01); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); b.rotation.z = Math.atan2(y2 - y1, x2 - x1); bike.add(b); };
  bar(-0.55, 0.36, -0.1, 0.36); bar(-0.1, 0.36, -0.2, 0.86); bar(-0.2, 0.86, 0.42, 0.88); bar(-0.1, 0.36, 0.42, 0.88); bar(0.55, 0.36, 0.44, 0.96); bar(-0.55, 0.36, -0.2, 0.86);
  const seat = box(0.22, 0.06, 0.12, '#4a3428', 0.03); seat.position.set(-0.22, 0.93, 0); bike.add(seat);
  const hb = box(0.04, 0.04, 0.56, chrome, 0.01); hb.position.set(0.44, 1.0, 0); bike.add(hb);
  for (const sz of [-1, 1]) { const gp = box(0.07, 0.05, 0.1, '#2a2628', 0.02); gp.position.set(0.44, 1.0, sz * 0.27); bike.add(gp); }
  const rack = box(0.42, 0.03, 0.18, chrome, 0.01); rack.position.set(-0.55, 0.74, 0); bike.add(rack); bar(-0.75, 0.74, -0.55, 0.36, chrome, 0.025);
  const bell = mesh(new THREE.SphereGeometry(0.04, 10, 8), chrome); bell.position.set(0.44, 1.05, 0.17); bike.add(bell);
  const basket = box(0.26, 0.18, 0.28, '#c9a06a', 0.03); basket.position.set(0.62, 0.86, 0); bike.add(basket);
  bike.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
// 一把炒花生
function makePeanuts(n, seed) { const g = new THREE.Group(), r = rng(seed); const m = std('#d9b07a', { roughness: 0.95 });
  for (let i = 0; i < n; i++) { const p = new THREE.Group(); const a = mesh(new THREE.SphereGeometry(0.035, 8, 6), m); a.position.x = -0.025; p.add(a); const b = mesh(new THREE.SphereGeometry(0.032, 8, 6), m); b.position.x = 0.028; p.add(b);
    p.position.set((r() - 0.5) * 0.14, r() * 0.06, (r() - 0.5) * 0.12); p.rotation.set(r() * 3, r() * 3, r() * 3); g.add(p); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
const peanutsA = makePeanuts(9, 3); scene.add(peanutsA);
// 马灯 (玻璃罩里一团暖火 + 铁皮顶 + 提手)
const lantern = new THREE.Group(); scene.add(lantern);   // 提手顶端在 (0,0,0)
let flame;
{ const tin = std('#5a4a3a', { metalness: 0.4, roughness: 0.5 });
  const hd = mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16, Math.PI), tin); hd.position.y = -0.11; lantern.add(hd);
  const cap = mesh(new THREE.ConeGeometry(0.12, 0.08, 10), tin); cap.position.y = -0.16; lantern.add(cap);
  const glass = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.2, 14), new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffcf80', emissiveIntensity: 1.2, transparent: true, opacity: 0.75 })); glass.position.y = -0.3; lantern.add(glass);
  flame = mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2b0' })); flame.scale.y = 1.6; flame.position.y = -0.3; lantern.add(flame);
  for (const a of [0, 2.1, 4.2]) { const w = box(0.012, 0.22, 0.012, tin, 0.004); w.position.set(Math.cos(a) * 0.1, -0.3, Math.sin(a) * 0.1); lantern.add(w); }
  const base = mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.08, 14), std('#8a3a2a', { metalness: 0.3 })); base.position.y = -0.44; lantern.add(base); }
// 遗像 (黑框 + 黑绸花) 和 花圈 / 白幡 (送葬队伍)
const portrait = new THREE.Group(); scene.add(portrait);
{ const fr = box(0.36, 0.46, 0.04, '#1e1a20', 0.01); portrait.add(fr);
  const pt = textTex(180, 230, (g) => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, 180, 230); g.fillStyle = '#6f7f99'; g.fillRect(36, 150, 108, 80);
    g.fillStyle = '#f1c7a8'; g.fillRect(52, 66, 76, 82); g.fillStyle = '#e6e2e4'; g.fillRect(48, 56, 84, 18);
    g.fillStyle = '#2b1820'; g.fillRect(70, 98, 9, 11); g.fillRect(101, 98, 9, 11); g.strokeStyle = '#c0504a'; g.lineWidth = 4; g.beginPath(); g.arc(90, 118, 10, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 180, 230); });
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.38), new THREE.MeshStandardMaterial({ map: pt })); ph.position.z = 0.022; portrait.add(ph);
  const bow = box(0.14, 0.08, 0.05, '#2b2228', 0.03); bow.position.set(0, 0.25, 0.03); portrait.add(bow); }
const wreath = new THREE.Group(); scene.add(wreath);
{ for (const sx of [-1, 1]) { const l = box(0.04, 1.6, 0.04, '#6a5040', 0.01); l.position.set(sx * 0.35, 0.8, 0); l.rotation.z = -sx * 0.12; wreath.add(l); }
  const r = rng(6);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const f = box(0.14, 0.14, 0.08, i % 4 === 0 ? '#ffe08a' : '#fbfaf6', 0.05); f.position.set(Math.cos(a) * 0.48, 1.9 + Math.sin(a) * 0.48, 0); f.rotation.z = r(); wreath.add(f); }
  const ct = textTex(120, 120, (g) => { g.fillStyle = '#fbfaf6'; g.beginPath(); g.arc(60, 60, 58, 0, 7); g.fill(); g.fillStyle = '#2b2228'; g.font = 'bold 76px "WenQuanYi Zen Hei"'; g.fillText('奠', 60, 64); });
  const c = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ map: ct })); c.position.set(0, 1.9, 0.02); wreath.add(c);
  for (const sx of [-1, 1]) { const rb = box(0.08, 0.7, 0.01, '#fbfaf6', 0.005); rb.position.set(sx * 0.2, 1.3, 0.05); wreath.add(rb); } }
const banner = new THREE.Group(); scene.add(banner); const bannerStrips = [];
{ const pole = box(0.05, 2.8, 0.05, '#8a6a4a', 0.01); pole.position.y = 1.4; banner.add(pole);
  for (let i = 0; i < 5; i++) { const s = new THREE.Group(); s.position.set(0.06, 2.75, -0.15 + i * 0.075); banner.add(s); const st = box(0.06, 1.0 + (i % 2) * 0.3, 0.01, '#fbfaf6', 0.005); st.position.y = -0.5 - (i % 2) * 0.15; s.add(st); bannerStrips.push(s); } }

// ------------------------------------------------------------------ 角色
const asP = (g, sc) => { const u = g.update; g.update = (t, o = {}) => { g.root.visible = true; u(t, { s: sc, ...o }); }; g.sc = sc; return g; };
const dt = asP(makeGirl('DT'), 0.92);      // 40 岁的女儿
const d70 = asP(makeGirl('D70'), 0.9);     // 70 岁的爸爸
const d55 = asP(makeGirl('D55'), 0.95);    // 55 岁
const d30 = asP(makeGirl('D30'), 0.98);    // 30 岁
const boy = asP(makeGirl('B8'), 0.6);      // 8 岁的他
const kg = asP(makeGirl('KG'), 0.5);       // 小时候的她 (羊角辫)
const nn = asP(makeGirl('NN'), 0.92);      // 年轻时的奶奶
const mourners = [0, 1, 2, 3].map(i => makePerson({ coat: '#f4f2ec', coatDk: '#dedad0', skirt: '#e8e4da', hair: '#2b2228', hairHi: '#3a2e34', bow: '#fbfaf6', male: i % 2 === 1, pants: true }));
const people = [dt, d70, d55, d30, boy, kg, nn, ...mourners];
people.forEach(p => { scene.add(p.root); const mats = new Set(); p.root.traverse(o => { if (o.isMesh) mats.add(o.material); }); p.mats = [...mats]; p.mats.forEach(m => { m.userData.op0 = m.opacity; m.userData.tr0 = m.transparent; }); });
const fadeP = (p, a) => { p.root.visible = a > 0.01; p.mats.forEach(m => { const t = a < 0.999 || m.userData.tr0; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = m.userData.op0 * a; m.depthWrite = a > 0.6; }); };
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const motes = makeSparkles(80, [14, 6, 10], '#fff1d6', 0.6, 7, 0.08); scene.add(motes);
const paper = makeSparkles(70, [16, 8, 10], '#ffffff', 1.3, 11, -0.3); scene.add(paper);         // 飘落的白色纸花
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 13, -0.35); scene.add(petals);
const fireflies = makeSparkles(90, [16, 3.5, 12], '#ffe27a', 0.9, 17, 0.04); scene.add(fireflies);
const burst = makeSparkles(70, [1.6, 2.6, 1.6], '#fff2c0', 1.6, 23, 0.9); scene.add(burst);       // 变年轻时的一阵光
const burstGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#fff2c8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(burstGlow);
const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#ffc870', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); scene.add(lanternGlow);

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {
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
function drawWater(t, mode) {   // 河面: 天色 + 横向的波光线
  const g = waterTex.userData.g, w = 512, h = 512;
  const C = { gold: ['#ffd6a8', '#8fb8e0'], dusk: ['#ffb0b8', '#6a6ab0'], night: ['#3a4a8a', '#1a2050'], pink: ['#ffd0e0', '#f0a0c0'] }[mode];
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let i = 0; i < 140; i++) { const y = r() * h, x = (r() * w + t * (8 + r() * 10)) % (w + 60) - 30, l = 10 + r() * 34, a = 0.25 + 0.45 * Math.abs(Math.sin(t * 1.6 + i));
    g.fillStyle = mode === 'night' ? `rgba(255,236,190,${a * 0.5})` : `rgba(255,255,255,${a * 0.6})`; g.fillRect(x, y, l, 2); }
  if (mode === 'night') { for (let i = 0; i < 26; i++) { const y = h * 0.05 + i * 7, wv = 18 * Math.sin(t * 2 + i); g.fillStyle = `rgba(255,240,200,${0.5 - i * 0.017})`; g.fillRect(w * 0.42 + wv, y, 46 - i, 3); } }
  waterTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 每段场景
let labels = [], shake = 0;
const L = fn => labels.push(fn);
const at = (lt, a, b) => smooth((lt - a) / (b - a));
const wp = new THREE.Vector3();
const handPos = (p, idx) => { p.root.updateMatrixWorld(true); if (idx !== 'both') { p.hands[idx].getWorldPosition(wp); return wp.clone(); }
  p.hands[0].getWorldPosition(wp); const a = wp.clone(); p.hands[1].getWorldPosition(wp); return a.add(wp).multiplyScalar(0.5); };
const KGW = 0.84;   // 小女孩 (0.5 倍) 腰的高度
const RIDE = { y: 0.62, z: 0.25, spread: 0.75, sit: 0, knee: 0, s: 0.78 };   // 骑脖子: 坐在头顶后上方, 两腿分开垂在头两边
const aimArm = (p, i, target) => { const arm = p.arms[i]; arm.parent.updateMatrixWorld(true);
  const v = arm.parent.worldToLocal(target.clone()).sub(arm.position);
  const l1 = 0.42, l2 = 0.46, D = clamp(v.length(), 0.3, l1 + l2 - 0.002); v.normalize();
  const c = Math.asin(clamp(v.x, -1, 1)), ac = Math.atan2(-v.z, -v.y);
  const al = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), g = Math.acos(clamp((l1 * l1 + l2 * l2 - D * D) / (2 * l1 * l2), -1, 1));
  arm.rotation.set(ac + al, 0, c); p.elbows[i].rotation.x = -(Math.PI - g); p.root.updateMatrixWorld(true);
  if (window.DBG) { const h = handPos(p, i); console.log(i, 'tgt', target.toArray().map(v => v.toFixed(2)).join(','), 'hand', h.toArray().map(v => v.toFixed(2)).join(','), 'D', D.toFixed(2), 'v', v.toArray().map(q => q.toFixed(2)).join(',')); } };
const headPos = (p, up = 0.42) => { p.root.updateMatrixWorld(true); p.headG.updateMatrixWorld(true); return p.headG.localToWorld(new THREE.Vector3(0, up, 0)); };
const say = (p, text, t0, t1, lt, o = {}) => L(() => { if (lt < t0 || lt > t1) return; const [x, y] = proj(p.headG, [0, o.up ?? 1.25, 0]);
  ctx.globalAlpha = 1 - smooth((lt - t1 + 0.3) / 0.3); bubble(text, clamp(x + (o.dx || 0), 240, 840), y + (o.dy || 0), o.size || 38, lt - t0, o.bg, o.fg); ctx.globalAlpha = 1; });
const tag = (obj, off, text, t0, lt, o = {}) => L(() => { if (lt < t0 || (o.t1 && lt > o.t1)) return; const [x, y] = proj(obj, off);
  ctx.globalAlpha = o.t1 ? 1 - smooth((lt - o.t1 + 0.3) / 0.3) : 1; pill(text, clamp(x + (o.dx || 0), 200, 880), y + (o.dy || 0), o.size || 32, o.bg || 'rgba(66,38,63,0.85)', o.fg || '#fff', lt - t0); ctx.globalAlpha = 1; });
// 变年轻: 旧的淡出, 新的淡入, 中间一阵光 + 年龄标签
const AGE_BG = 'rgba(224,120,60,0.92)';
function morph(A, B, lt, t0, pos, label) {
  const k = at(lt, t0, t0 + 1.1);
  fadeP(A, 1 - k); fadeP(B, k);
  const u = (lt - t0 + 0.3) / 2.0;
  if (u > 0 && u < 1) { burst.visible = true; burst.position.set(pos.x, pos.y - 0.2, pos.z); burst.scale.setScalar(0.6 + 0.8 * u); burst.material.uniforms.uSize.value = 1.6 * Math.sin(Math.PI * u);
    burstGlow.visible = true; burstGlow.position.set(pos.x, pos.y + 1.2, pos.z + 0.3); burstGlow.scale.setScalar(5 * Math.sin(Math.PI * Math.min(1, u * 1.6))); burstGlow.material.opacity = 0.85 * Math.sin(Math.PI * Math.min(1, u * 1.4)); }
  if (label) L(() => { if (lt < t0 + 0.3 || lt > t0 + 3.6) return; const [x, y] = projP(new THREE.Vector3(pos.x, pos.y + 2.75, pos.z)); ctx.globalAlpha = 1 - smooth((lt - t0 - 3.3) / 0.3);
    pill(label, clamp(x, 220, 860), y, 40, AGE_BG, '#fff', lt - t0 - 0.3); ctx.globalAlpha = 1; });
  return k;
}
const mode = { cur: 'gold' };
function look(m) {
  mode.cur = m;
  if (m === 'gold') {   // 傍晚前的金色阳光
    hemi.color.set('#fff0e0'); hemi.groundColor.set('#c9a088'); hemi.intensity = 1.45;
    sun.color.set('#ffd9a8'); sun.intensity = 2.4; setSky('#86aee6', '#ffd2a0'); G.uWarm.value = 0.35;
    sunDisc.visible = true; sunDisc.position.set(-40, 9, -90); sunDisc.material.color.set('#fff2cc'); moon.visible = false; stars.visible = false;
  } else if (m === 'dusk') {   // 黄昏: 粉紫的天, 灯笼亮了
    hemi.color.set('#f6c8dc'); hemi.groundColor.set('#8a6a9a'); hemi.intensity = 1.3;
    sun.color.set('#ffb08a'); sun.intensity = 1.7; setSky('#7a70c0', '#ffb0a8'); G.uWarm.value = 0.25;
    sunDisc.visible = true; sunDisc.position.set(-60, 3.5, -95); sunDisc.material.color.set('#ffc9a0'); moon.visible = false; stars.visible = true; stars.material.uniforms.uSize.value = 1.2;
  } else {   // 夜: 蓝紫色, 月亮 + 星星 + 萤火虫, 不压得太暗
    hemi.color.set('#9aa8ec'); hemi.groundColor.set('#5a5a8a'); hemi.intensity = 1.15;
    sun.color.set('#c4ceff'); sun.intensity = 1.0; setSky('#1e2a66', '#5a5aa6'); G.uWarm.value = -0.15;
    sunDisc.visible = false; moon.visible = true; moon.position.set(-30, 26, -100); stars.visible = true; stars.material.uniforms.uSize.value = 2.4;
  }
  world.traverse(o => { if (o.userData.win) o.material.color.set(m === 'gold' ? '#e8e0d0' : '#ffd88a'); });
  fairLanterns.forEach(l => { l.children[0].material.emissiveIntensity = m === 'gold' ? 0.15 : 0.9; });
}

function setup(sc, lt, gt) {
  const name = sc.n, dur = sc.d;
  bike.scale.setScalar(1);
  for (const g of [cane, bike, peanutsA, lantern, portrait, wreath, banner, paper, petals, fireflies, burst, burstGlow, lanternGlow]) g.visible = false;
  people.forEach(p => { fadeP(p, 1); p.root.visible = false; p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); });
  hearts.forEach(h => h.visible = false); world.visible = true;
  lights.forEach(l => { l.intensity = 0; l.distance = 6; });
  bokeh.enabled = false; camera.fov = 30; G.uVig.value = 0.38; G.uLift.value = 0; G.uSepia.value = 0; bloom.strength = 0.3;
  motes.visible = true; shake = 0;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  const dof = (focus, ap = 0.006, mb = 0.014) => { bokeh.enabled = true; bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = ap * 0.6; bokeh.uniforms.maxblur.value = mb * 0.5; };
  const sunAt = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 7, 8, z + 6); };
  const holdCane = (p, ry) => { cane.visible = true; const h = handPos(p, 1); cane.position.copy(h); cane.rotation.set(0, ry, -0.08); };
  // 马灯挂在手上 + 一盏暖光跟着走
  const holdLantern = (p, idx = 0) => { lantern.visible = true; const h = handPos(p, idx); lantern.position.copy(h).add(new THREE.Vector3(0, -0.05, 0)); lantern.rotation.set(0.12 * Math.sin(gt * 2.1), 0, 0.15 * Math.sin(gt * 1.7));
    flame.scale.set(1 + 0.12 * Math.sin(gt * 13), 1.6 + 0.25 * Math.sin(gt * 9), 1);
    lampL.color.set('#ffbe6a'); lampL.position.copy(lantern.position).add(new THREE.Vector3(0, -0.25, 0.15)); lampL.intensity = 6 + 0.8 * Math.sin(gt * 11); lampL.distance = 6;
    lanternGlow.visible = true; lanternGlow.position.copy(lantern.position).add(new THREE.Vector3(0, -0.3, 0.05)); lanternGlow.scale.setScalar(1.6 + 0.1 * Math.sin(gt * 9)); };
  // 机位: 看向 (tx,ty,tz), 画面竖直方向装下 h 米; yaw 0 = 从 +z 看, 正值从 +x 那边; pitch 往下俯
  const shot = (tx, ty, tz, h, yaw = 0, pitch = 8, fov = 34) => { const d = h / 2 / Math.tan(fov * Math.PI / 360), yr = yaw * Math.PI / 180, pr = pitch * Math.PI / 180; camera.fov = fov;
    camPos = [tx + d * Math.cos(pr) * Math.sin(yr), ty + d * Math.sin(pr), tz + d * Math.cos(pr) * Math.cos(yr)]; camTgt = [tx, ty, tz]; return d; };
  const shotOn = (v, h, yaw, pitch, fov, ap = 0.006) => { const d = shot(v.x, v.y, v.z, h, yaw, pitch, fov); dof(d, ap, 0.014); return d; };
  const walk = (p, x, z, t, o = {}) => { p.root.position.set(x, o.y || 0, z); p.root.rotation.y = o.ry ?? -Math.PI / 2;
    p.update(t * (o.hzK || 1), { walk: 1, walkHz: o.hz || 6, walkAmp: o.amp || 0.32, keepPos: !!o.y, ...o.u }); if (o.y) p.root.position.y = o.y + 0.02 * Math.abs(Math.sin(t * 6)); };

  switch (name) {
    case 'hook': {   // 冷开场: 夜里的石桥, 她站在桥这头的背影; 年轻的奶奶抱着小男孩、提着马灯, 走在桥上
      look('night'); drawWater(gt, 'night'); fireflies.visible = true; fireflies.position.set(BR.x, 0.3, -4);
      const z = lerp(-6.5, -8.5, lt / dur);
      carriedByGma(z, lt, { look: 'back' });
      holdLantern(nn, 1);
      dt.root.position.set(BR.x + 0.15, 0, 0.1); dt.root.rotation.y = Math.PI;
      dt.update(lt, { mood: 'cry', tears: 1, red: 0.8, headPitch: -0.05, armL: [-0.15, 0.1, -0.2], armR: [-0.15, 0.1, -0.2] });
      sunAt(BR.x, -4);
      const k = at(lt, 0, dur);
      camPos = [BR.x + lerp(2.4, 2.1, k), lerp(2.7, 2.6, k), lerp(4.6, 4.0, k)]; camTgt = [BR.x - 0.3, 2.3, -6.5]; camera.fov = 34; dof(9, 0.003, 0.008);
      break;
    }
    case 'procession': {   // 送葬的队伍走到河边渡口. 她走在前面, 捧着爸爸的遗像; 后面的人举着花圈、白幡
      look('gold'); drawWater(gt, 'gold'); paper.visible = true; paper.position.set(X.proc - 2, 0, 0);
      const x0 = lerp(X.proc + 1.5, X.proc - 1.2, lt / dur);
      const turn = at(lt, 4.6, 5.6);
      dt.root.position.set(x0, 0, 0.15); dt.root.rotation.y = -Math.PI / 2 + turn * 1.9;
      dt.update(lt * (1 - turn * 0.7), { walk: turn < 0.5 ? 1 : 0, walkHz: 5, walkAmp: 0.25, mood: lt < 4.6 ? 'sad' : 'shock', tears: 0.7, red: 0.7, headPitch: lt < 4.6 ? 0.15 : -0.05, headYaw: 0.4 * turn,
        armL: [-0.75, 0.42, -1.0], armR: [-0.75, 0.42, -1.0] });
      portrait.visible = true; portrait.position.copy(handPos(dt, 'both')).add(new THREE.Vector3(0, 0.18, 0)); portrait.rotation.set(0, dt.root.rotation.y, 0);
      portrait.translateZ(0.12);
      mourners.forEach((m, i) => { const x = x0 + 1.3 + i * 0.95, z = (i % 2 ? -0.35 : 0.35);
        m.root.position.set(x, 0, z); m.root.rotation.y = -Math.PI / 2; m.root.scale.setScalar(0.9);
        m.update(lt + i * 0.7, { walk: 1, mood: 'sad', tears: 0.4, headPitch: 0.2, armL: i === 0 ? [-1.2, 0.3, -0.6] : i === 1 ? [-1.5, 0.2, -0.3] : POSE.idle, armR: i === 0 ? [-1.2, 0.3, -0.6] : POSE.idle }); });
      wreath.visible = true; { const m = mourners[0]; m.root.updateMatrixWorld(true); wreath.position.set(m.root.position.x - 0.55, 0.02 + 0.03 * Math.abs(Math.sin(lt * 7)), m.root.position.z); wreath.rotation.y = -Math.PI / 2; wreath.scale.setScalar(0.85); }
      banner.visible = true; { const h = handPos(mourners[1], 0); banner.position.set(h.x, h.y - 1.4, h.z); banner.rotation.y = -Math.PI / 2; bannerStrips.forEach((s, i) => { s.rotation.x = 0.25 + 0.15 * Math.sin(gt * 3 + i); s.rotation.z = 0.06 * Math.sin(gt * 2 + i * 1.7); }); }
      sunAt(x0, 0);
      L(() => { if (lt < 4.0 || lt > 7.2) return; ctx.globalAlpha = 1 - smooth((lt - 6.9) / 0.3); bubble('丫头——', 790 + 6 * Math.sin(lt * 9), 330, 50, lt - 4.0, '#fff7e6', '#a2285e'); ctx.globalAlpha = 1; });
      if (lt < 4.4) { const k = at(lt, 0, 4.4); shot(x0 + 1.4, 1.7, 0, lerp(6.6, 6.0, k), -48, 9, 34); }
      else { const h = headPos(dt); h.y -= 0.35; shotOn(h, 2.2, -10, 4, 32); }
      break;
    }
    case 'tree': {   // 老槐树下, 70 岁的爸爸拄着拐冲她笑. “丫头, 陪爸走一段。”
      look('gold'); drawWater(gt, 'gold'); paper.visible = true; paper.position.set(X.tree, 0, 0); petals.visible = false;
      d70.root.position.set(X.tree, 0, -0.55); d70.root.rotation.y = 0.55;
      d70.update(lt, { mood: 'smile', lean: 0.12, headPitch: -0.02, headYaw: 0.15, look: 0.5, armR: [-0.4, 0.15, -0.35], armL: lt > 4.6 ? [-0.9 - 0.15 * Math.sin(lt * 5), 0.1, -0.5] : POSE.idle });
      holdCane(d70, 0.55);
      dt.root.position.set(X.tree + 2.3, 0, 0.5); dt.root.rotation.y = -1.9;
      dt.update(lt, { mood: lt < 2.5 ? 'shock' : 'cry', tears: lt < 2.5 ? 0.6 : 1, red: 0.8, headYaw: -0.1, armL: lt > 2.5 ? POSE.cover : POSE.idle, armR: POSE.idle });
      say(d70, '丫头，陪爸走一段。', 4.7, 7.8, lt, { size: 40, dx: -40 });
      tag(d70.headG, [0, 1.15, 0], '70岁', 0.8, lt, { size: 34, t1: 4.4, bg: AGE_BG });
      sunAt(X.tree, 0);
      if (lt < 4.4) { const k = at(lt, 0, 4.4); shot(X.tree + 1.0, 2.2, -0.1, lerp(7.2, 6.4, k), 12, 7, 34); }
      else { const h = headPos(d70); h.y -= 0.5; shotOn(h, 2.6, 35, 5, 32); }
      break;
    }
    case 'bike': {   // 走着走着, 拐杖不见了, 他变成 55 岁, 推着那辆旧自行车
      look('gold'); drawWater(gt, 'gold'); petals.visible = true; petals.position.set(X.bike, 0, 0);
      const x = lerp(X.tree - 0.5, X.bike - 0.5, lt / dur);
      walk(dt, x, 0.7, lt, { hz: 5.5, amp: 0.26, u: { mood: 'cry', tears: 0.8, red: 0.8, headYaw: -0.45, look: -0.6, armL: [-0.2, 0.1, -0.2], armR: [-0.2, 0.1, -0.2] } });
      const dpos = new THREE.Vector3(x, 0, -0.55);
      for (const p of [d70, d55]) { p.root.position.copy(dpos); p.root.rotation.y = -Math.PI / 2; }
      const k = morph(d70, d55, lt, 3.0, dpos, '70岁 → 55岁');
      if (k < 1) { d70.update(lt, { walk: 1, walkHz: 5.5, walkAmp: 0.18, mood: 'smile', lean: 0.12, headYaw: 0.35, look: 0.6, armR: [-0.4, 0.15, -0.35] }); if (k < 0.6) holdCane(d70, -Math.PI / 2); }
      if (k > 0) { d55.update(lt, { walk: 1, walkHz: 5.5, walkAmp: 0.26, mood: 'smile', headYaw: 0.35, look: 0.6, armL: [-0.75, 0.25, -0.55], armR: [-0.75, -0.05, -0.55] });
        // 推车: 车在他身侧 (靠河那边), 两只手都握在车把上
        const BS = 1.35; bike.scale.setScalar(BS);
        bike.visible = true; bike.position.set(x + 0.05, 0, -0.55 - 0.62); bike.rotation.y = Math.PI; wheels.forEach(w => w.rotation.z = lt * 2.4);
        bike.updateMatrixWorld(true);
        const gNear = bike.localToWorld(new THREE.Vector3(0.44, 1.0, -0.27)), gFar = bike.localToWorld(new THREE.Vector3(0.44, 1.0, 0.05));
        d55.root.updateMatrixWorld(true); const h0 = handPos(d55, 0), h1 = handPos(d55, 1);
        const inner = h0.z < h1.z ? 0 : 1;   // 靠车那只手握远一点, 另一只手握近处车把
        aimArm(d55, inner, gFar); aimArm(d55, 1 - inner, gNear);
        bike.traverse(o => { if (o.isMesh) { o.material.transparent = k < 1; o.material.opacity = k; } }); }
      tag(bike, [0, 1.35, 0], '那辆旧自行车', 5.0, lt, { size: 30, dx: -40 });
      sunAt(x, 0);
      const kk = at(lt, 0, dur);
      shot(x - 0.45, 1.5, -0.2, lerp(6.2, 5.6, kk), -62, 9, 34);
      break;
    }
    case 'peanut': {   // 他从口袋里掏出一把炒花生塞给她
      look('gold'); drawWater(gt, 'gold'); petals.visible = true; petals.position.set(X.bike, 0, 0);
      const x = X.bike - 0.8;
      bike.visible = true; bike.position.set(x - 0.4, 0, -1.25); bike.rotation.y = Math.PI; bike.traverse(o => { if (o.isMesh) { o.material.transparent = false; o.material.opacity = 1; } });
      d55.root.position.set(x, 0, -0.15); d55.root.rotation.y = Math.PI / 2 - 0.45;
      const give = at(lt, 1.2, 2.6);
      d55.update(lt, { mood: 'smile', headPitch: 0.1, headYaw: 0.1, look: 0.5, lookY: 0.3, armL: POSE.idle, armR: mixPose([-0.3, 0.2, -1.6], [-1.05, 0.5, -0.5], give) });
      dt.root.position.set(x + 1.35, 0, 0.15); dt.root.rotation.y = -Math.PI / 2 + 0.45;
      dt.update(lt, { mood: lt < 3.6 ? 'sad' : 'cry', tears: 0.9, red: 0.9, headPitch: 0.25, look: 0, lookY: 0.6, armL: mixPose(POSE.idle, [-1.0, 0.45, -0.7], at(lt, 1.6, 2.6)), armR: mixPose(POSE.idle, [-1.0, 0.45, -0.7], at(lt, 1.6, 2.6)) });
      peanutsA.visible = true; { const a = handPos(d55, 1), b = handPos(dt, 'both'); const u = at(lt, 2.3, 3.0); peanutsA.position.copy(a.lerp(b, u)).add(new THREE.Vector3(0, 0.06, 0)); }
      tag(peanutsA, [0, 0.1, 0], '炒花生', 1.6, lt, { size: 30, dy: -70, bg: 'rgba(184,120,60,0.92)' });
      say(d55, '你小时候最爱吃这个。', 3.7, 7.2, lt, { size: 38, dx: -30 });
      sunAt(x, 0);
      if (lt < 3.4) { const m = peanutsA.position.clone(); m.y += 0.15; shotOn(m, 2.2, -15, 22, 32, 0.008); }   // 手和花生特写
      else { const k = at(lt, 3.4, dur); shot(x + 0.65, 1.95, 0.0, lerp(4.8, 4.3, k), 8, 6, 34); dof(8, 0.004, 0.01); }
      break;
    }
    case 'pigtail': {   // “爸, 我都四十了。” — “在我这儿, 你永远是那个扎羊角辫的丫头。” (她身边浮出小时候扎羊角辫的自己)
      look('gold'); drawWater(gt, 'gold'); petals.visible = true; petals.position.set(X.bike, 0, 0);
      const x = X.bike - 0.8;
      bike.visible = true; bike.position.set(x - 0.4, 0, -1.25); bike.rotation.y = Math.PI;
      d55.root.position.set(x, 0, -0.15); d55.root.rotation.y = Math.PI / 2 - 0.45;
      d55.update(lt, { mood: lt < 3.3 ? 'shock' : 'smile', tears: lt > 3.3 ? 0.6 : 0, headPitch: 0.08, headYaw: 0.1, look: 0.5, lookY: 0.2, armL: POSE.idle, armR: lt > 4.0 ? [-1.1, 0.35, -0.6] : POSE.idle });
      dt.root.position.set(x + 1.35, 0, 0.15); dt.root.rotation.y = -Math.PI / 2 + 0.45;
      dt.update(lt, { mood: 'cry', tears: 1, red: 1, sob: lt < 3.3 ? 0.8 : 0.4, headPitch: 0.05, lookY: 0.1, armL: [-1.0, 0.45, -0.7], armR: [-1.0, 0.45, -0.7] });
      peanutsA.visible = true; peanutsA.position.copy(handPos(dt, 'both')).add(new THREE.Vector3(0, 0.06, 0));
      // 小时候的她: 半透明地出现在她身边
      const ga = at(lt, 4.8, 6.0) * (1 - at(lt, 7.8, 8.4));
      if (ga > 0) { kg.root.position.set(x + 2.05, 0, 0.95); kg.root.rotation.y = -0.7; kg.update(lt, { mood: 'smile', headTilt: 0.15, look: -0.5, wave: true }); fadeP(kg, ga * 0.75);
        burst.visible = true; burst.position.set(x + 2.05, 0.2, 0.95); burst.scale.setScalar(0.6); burst.material.uniforms.uSize.value = 0.9 * ga; }
      tag(kg.headG, [0, 1.3, 0], '羊角辫', 5.6, lt, { size: 30, t1: 8.2, bg: 'rgba(232,69,95,0.9)' });
      say(dt, '爸，我都四十了。', 0.4, 3.2, lt, { size: 38, dx: 40 });
      sunAt(x, 0);
      if (lt < 3.3) { const h = headPos(dt); h.y -= 0.45; shotOn(h, 2.4, -38, 4, 32); }
      else if (lt < 5.4) { const h = headPos(d55); h.y -= 0.45; shotOn(h, 2.4, 40, 4, 32); }
      else { const k = at(lt, 5.4, dur); shot(x + 1.1, 1.45, 0.2, lerp(5.4, 4.9, k), 6, 6, 34); dof(9, 0.004, 0.01); }
      break;
    }
    case 'fair': {   // 再往前走: 庙会. 他变成 30 岁, 把小时候的她举得高高的
      look('dusk'); drawWater(gt, 'dusk'); petals.visible = true; petals.position.set(X.fair, 0, 0);
      fairL.color.set('#ff7a5a'); fairL.position.set(X.fair - 1.5, 3.0, 0); fairL.intensity = 8; fairL.distance = 9;
      fairL2.color.set('#ffb070'); fairL2.position.set(X.fair + 1.8, 2.6, 0.6); fairL2.intensity = 6; fairL2.distance = 8;
      pinwheels.forEach((p, i) => p.rotation.z = gt * (4 + i));
      const x = lerp(X.fair + 3.0, X.fair + 0.6, at(lt, 0, 3.2));
      walk(dt, x + 0.9, 0.55, lt, { hz: 5.5, amp: 0.26 * (1 - at(lt, 2.8, 3.2)), u: { mood: 'cry', tears: 0.7, red: 0.7, headYaw: -0.4, look: -0.6, armL: POSE.idle, armR: POSE.idle } });
      const dpos = new THREE.Vector3(x - 0.2, 0, -0.25);
      for (const p of [d55, d30]) { p.root.position.copy(dpos); p.root.rotation.y = lerp(-Math.PI / 2, 0.4, at(lt, 2.8, 3.4)); }
      const k = morph(d55, d30, lt, 1.6, dpos, '55岁 → 30岁');
      if (k < 1) d55.update(lt, { walk: 1, walkHz: 5.5, walkAmp: 0.26, mood: 'smile', headYaw: 0.35, look: 0.6 });
      if (k > 0) { // 把她举高高: 两只手举着她, 一颠一颠
        const lift = at(lt, 3.2, 4.2), bob = 0.12 * Math.max(0, Math.sin(lt * 6)) * lift;
        d30.update(lt, { mood: 'smile', headPitch: -0.35 * lift, headYaw: 0.1, look: 0, lookY: -0.8 * lift, armL: mixPose(POSE.idle, [-2.75, 0.18, -0.2], lift), armR: mixPose(POSE.idle, [-2.75, 0.18, -0.2], lift) });
        if (lt > 3.0) { // 两只手真的掐在她腰上, 把她举过头顶
          d30.root.updateMatrixWorld(true); const ry = d30.root.rotation.y, fw = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
          const s0 = d30.arms[0].getWorldPosition(new THREE.Vector3()), s1 = d30.arms[1].getWorldPosition(new THREE.Vector3()), mid = s0.clone().add(s1).multiplyScalar(0.5);
          const sd = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)); const waist = mid.clone().addScaledVector(fw, lerp(0.5, 0.3, lift)).addScaledVector(sd, -0.36 * lift); waist.y += lerp(-0.25, 0.82, lift) + bob;
          kg.root.position.set(waist.x, waist.y - KGW, waist.z); kg.root.rotation.y = ry - 0.35;
          kg.update(lt, { keepPos: true, mood: 'smile', armsUp: lift > 0.5, headPitch: 0.15, lookY: -0.5, look: 0 }); kg.root.position.set(waist.x, waist.y - KGW, waist.z);
          for (const i of [0, 1]) { const sp = i ? s1 : s0, side = sp.clone().sub(mid).setY(0).normalize(); aimArm(d30, i, waist.clone().addScaledVector(side, 0.08)); }
          { const hm = handPos(d30, 'both'); kg.root.position.set(hm.x, hm.y - KGW, hm.z); }   // 手够到哪, 她就在哪: 手一定掐在她腰上
          fadeP(kg, at(lt, 3.0, 3.4)); } }
      fairLanterns.forEach((l, i) => l.rotation.z = 0.08 * Math.sin(gt * 2 + i));
      sunAt(X.fair, 0);
      const kk = at(lt, 0, dur);
      shot(X.fair + 1.0, 2.4, -0.2, lerp(7.0, 6.2, kk), -12, 5, 34); dof(11, 0.003, 0.008);
      break;
    }
    case 'timid': {   // 她坐在爸爸肩膀上看庙会. “你小时候胆子小, 上哪儿都得爸抱着。”
      look('dusk'); drawWater(gt, 'dusk'); petals.visible = true; petals.position.set(X.fair, 0, 0);
      fairL.color.set('#ff7a5a'); fairL.position.set(X.fair - 1.5, 3.0, 0); fairL.intensity = 8; fairL.distance = 9;
      fairL2.color.set('#ffb070'); fairL2.position.set(X.fair + 1.8, 4.2, -1.6); fairL2.intensity = 6; fairL2.distance = 8;
      pinwheels.forEach((p, i) => p.rotation.z = gt * (4 + i)); fairLanterns.forEach((l, i) => l.rotation.z = 0.08 * Math.sin(gt * 2 + i));
      const x = X.fair + 0.4;
      d30.root.position.set(x, 0, -0.25); d30.root.rotation.y = 0.45;
      d30.update(lt, { mood: 'smile', headYaw: lt > 3.3 ? 0.25 : -0.15, headTilt: lt > 3.3 ? 0.08 : 0.1, look: lt > 3.3 ? 0.7 : -0.4, armR: POSE.idle, armL: POSE.idle });
      // 她骑在爸爸脖子上: 屁股坐在他头顶后侧, 两条腿分开垂在他脑袋两边, 爸爸两只手握着她的小腿
      const KS = RIDE.s; d30.root.updateMatrixWorld(true); d30.headG.updateMatrixWorld(true);
      const top = d30.headG.localToWorld(new THREE.Vector3(0, RIDE.y, RIDE.z));
      kg.root.rotation.y = 0.45;
      kg.update(lt, { s: KS, keepPos: true, sit: RIDE.sit, mood: lt < 3.3 ? 'smile' : 'shock', headYaw: lt < 3.3 ? 0.5 * Math.sin(lt * 1.3) : 0.2, headTilt: 0.1, look: 0.4 * Math.sin(lt * 1.3), armL: [-0.7, 0.35, -0.9], armR: [-0.7, 0.35, -0.9] });
      kg.root.position.copy(top).add(new THREE.Vector3(0, -1.3 * KS + 0.015 * Math.sin(lt * 5), 0));
      kg.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * RIDE.spread; }); kg.knees.forEach(k_ => k_.rotation.x = RIDE.knee);
      kg.root.updateMatrixWorld(true);
      for (const i of [0, 1]) { const kp = kg.knees[i].localToWorld(new THREE.Vector3(0, -0.32, 0.12)); aimArm(d30, i, kp); }
      dt.root.position.set(x + 1.7, 0, 0.4); dt.root.rotation.y = -Math.PI / 2 + 0.4;
      dt.update(lt, { mood: 'cry', tears: 1, red: 0.9, headPitch: -0.18, headYaw: 0.05, lookY: -0.4, look: -0.3, armL: POSE.idle, armR: lt > 2 ? POSE.cover : POSE.idle });
      tag(kg.headG, [0, 1.35, 0], '小时候的她', 0.8, lt, { size: 30, t1: 3.2, bg: 'rgba(232,69,95,0.9)' });
      say(d30, '上哪儿都得爸抱着', 3.4, 6.4, lt, { size: 36, dx: -40, up: 1.9 });
      sunAt(X.fair, 0);
      const k = at(lt, 0, dur);
      shot(x + 0.45, 2.4, 0.0, lerp(5.2, 4.7, k), -14, 4, 34); dof(8, 0.004, 0.01);
      break;
    }
    case 'touch': {   // 她伸手想摸摸他的脸, 他却退后一步, 变成了 8 岁的小男孩
      look('dusk'); drawWater(gt, 'dusk'); G.uWarm.value = 0.15;
      fairL.color.set('#ff7a5a'); fairL.position.set(X.fair - 3.5, 3.0, 0); fairL.intensity = 5; fairL.distance = 9;
      const x = X.fair - 2.6;
      const stepB = at(lt, 3.6, 4.4);
      const dpos = new THREE.Vector3(x - 0.5 * stepB, 0, -0.2);
      for (const p of [d30, boy]) { p.root.position.copy(dpos); p.root.rotation.y = 0.9; }
      const k = morph(d30, boy, lt, 4.2, dpos, '30岁 → 8岁');
      if (k < 1) { d30.update(lt, { mood: 'smile', tears: 0.5, headYaw: -0.1, look: 0.3, armL: POSE.idle, armR: POSE.idle, lean: -0.08 * stepB });
        d30.root.updateMatrixWorld(true); const sh = d30.upper.localToWorld(new THREE.Vector3(-0.36, 1.0, -0.02));
        kg.root.position.copy(sh).add(new THREE.Vector3(0, -0.66, 0)); kg.root.rotation.y = 0.9; kg.update(lt, { keepPos: true, sit: 1, mood: 'smile', armL: [-1.2, 0.7, -0.9], armR: [-0.5, -0.2, -0.6] });
        kg.root.position.copy(sh).add(new THREE.Vector3(0, -0.66, 0)); fadeP(kg, 1 - k); }
      if (k > 0) boy.update(lt, { mood: 'sad', tears: 0.6, red: 0.6, headPitch: 0.15, look: 0.2, armL: POSE.idle, armR: POSE.idle });
      dt.root.position.set(x + 1.35, 0, 0.35); dt.root.rotation.y = -Math.PI / 2 + 0.35;
      const reach = at(lt, 0.6, 2.4) * (1 - 0.5 * at(lt, 4.0, 5.5));
      dt.update(lt, { mood: lt < 4.2 ? 'cry' : 'shock', tears: 1, red: 0.9, headPitch: lt > 5 ? 0.2 : -0.08, lookY: lt > 5 ? 0.5 : -0.2, armL: POSE.idle, armR: mixPose(POSE.idle, [-1.45, 0.25, -0.15], reach), lean: 0.08 * reach });
      sunAt(x, 0);
      const kk = at(lt, 0, dur);
      shot(x + 0.55, 1.85 - 0.3 * at(lt, 4.2, 5.4), 0.15, lerp(5.2, 4.6, kk), -6, 6, 34); dof(8, 0.004, 0.01);
      break;
    }
    case 'boy': {   // 渡口边: 光着脚、裤腿卷得老高的小男孩在哭. “我找不着我娘了。”
      look('dusk'); drawWater(gt, 'dusk'); G.uWarm.value = 0.1; sunDisc.position.set(-60, 1.5, -95);
      boat.rotation.z = 0.04 * Math.sin(gt * 1.3); boat.position.y = -0.22 + 0.02 * Math.sin(gt * 1.7);
      const x = X.ferry;
      boy.root.position.set(x - 0.1, 0.09, -2.0); boy.root.rotation.y = 0.5;
      boy.update(lt, { keepPos: true, mood: 'cry', tears: 1, red: 1, sob: 0.9, armL: lt > 4 ? POSE.wipe : [-0.3, 0.2, -0.6], armR: [-0.4, 0.25, -1.4], headPitch: 0.05 });
      boy.root.position.y = 0.09 + 0.015 * Math.abs(Math.sin(lt * 7.5));
      dt.root.position.set(x - 1.5, 0, 0.3); dt.root.rotation.y = 2.6;
      dt.update(lt, { mood: 'cry', tears: 1, red: 1, headPitch: 0.15, lookY: 0.4, look: -0.3, armL: POSE.idle, armR: POSE.idle });
      tag(boy.headG, [0, 1.3, 0], '8岁 · 光着脚', 0.9, lt, { size: 30, t1: 3.9, bg: AGE_BG });
      say(boy, '我找不着我娘了……', 4.0, 7.3, lt, { size: 38, up: 1.4 });
      sunAt(x, -1);
      if (lt < 2.2) { shotOn(new THREE.Vector3(x - 0.1, 0.35, -2.0), 1.5, 28, 6, 32, 0.008); }   // 光脚丫的低机位
      else { const k = at(lt, 2.2, dur); shotOn(new THREE.Vector3(x + 0.3, 1.25, -1.5), lerp(3.6, 3.1, k), 28, 8, 32); }
      break;
    }
    case 'carry': {   // 她蹲下来, 给他擦眼泪, 把他背起来: “不怕, 我送你回家。”
      look('dusk'); drawWater(gt, 'dusk'); G.uWarm.value = 0.1; sunDisc.position.set(-60, 0.5, -95); setSky('#5a5ab0', '#f0a0b0');
      const x = X.ferry;
      if (lt < 4.0) {
        boy.root.position.set(x - 0.45, 0.09, -1.95); boy.root.rotation.y = Math.PI / 2 - 0.55;
        boy.update(lt, { keepPos: true, mood: lt < 2.5 ? 'cry' : 'sad', tears: lt < 2.5 ? 1 : 0.7, red: 1, sob: lt < 2.5 ? 0.6 : 0.1, armL: POSE.idle, armR: POSE.idle, headPitch: -0.2, lookY: -0.4 });
        const kneel = at(lt, 0.2, 1.0);
        dt.root.position.set(x + 0.32, 0.09, -1.95); dt.root.rotation.y = -Math.PI / 2 + 0.6;
        dt.update(lt, { keepPos: true, sitFloor: 0, sit: 0.75 * kneel, mood: 'cry', tears: 0.9, red: 0.9, headPitch: 0.0, lookY: 0.2, armL: POSE.idle, armR: POSE.idle });
        dt.root.position.y = 0.09 - 0.55 * kneel;
        { const w = at(lt, 1.1, 1.8) * (1 - at(lt, 3.4, 3.9)); if (w > 0) {   // 真的伸手去擦他脸上的眼泪
          const hi = 0, h0 = handPos(dt, hi), f = headPos(boy, 0.44); f.x += 0.04; f.y += 0.04 * Math.sin(lt * 6); f.z += 0.4; aimArm(dt, hi, h0.lerp(f, w)); } }
        tag(boy.headG, [0.3, 1.15, 0], '擦擦眼泪', 1.6, lt, { size: 30, t1: 3.8 });
        shotOn(new THREE.Vector3(x - 0.05, 1.45, -1.95), 3.6, 4, 5, 32);
      } else {   // 背着他, 往桥那边走
        const u = lt - 4.0, xx = lerp(x + 0.6, x - 2.2, u / 4.5);
        dt.root.position.set(xx, 0, 0.1); dt.root.rotation.y = -Math.PI / 2;
        dt.update(u, { walk: 1, walkHz: 4.5, walkAmp: 0.22, mood: 'cry', tears: 0.8, red: 0.8, lean: 0.32, headPitch: -0.25, headYaw: 0.25, look: 0.5, armL: [0.55, 0.3, -0.9], armR: [0.55, 0.3, -0.9] });
        dt.root.updateMatrixWorld(true); const bk = dt.upper.localToWorld(new THREE.Vector3(0, 0.5, -0.62));
        boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75, 0)); boy.root.rotation.y = -Math.PI / 2; boy.root.rotation.z = 0;
        boy.update(u, { keepPos: true, sit: 0.8, mood: 'sad', tears: 0.5, red: 0.7, lean: 0.25, headTilt: 0.35, headPitch: 0.1, look: 0.6, armL: [-1.45, 0.55, -0.9], armR: [-1.45, 0.55, -0.9] });
        boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75 + 0.02 * Math.abs(Math.sin(u * 4.5)), 0));
        say(dt, '不怕，我送你回家。', 0.2, 4.3, u, { size: 38, dx: 60, up: 1.25 });
        const k = at(u, 0, 4.5); shot(xx + 0.1, 1.75, 0.1, lerp(5.0, 4.5, k), -12, 7, 34); dof(8, 0.004, 0.01);
      }
      sunAt(x, -0.5);
      break;
    }
    case 'lantern': {   // 走到桥头, 远处有人提着马灯走过来: 是奶奶年轻时的样子
      look('night'); drawWater(gt, 'night'); fireflies.visible = true; fireflies.position.set(BR.x, 0.3, -3);
      const z = lerp(BR.z1 + 0.5, -5.0, at(lt, 0, dur));
      walkOnBridge(nn, z, lt, { dir: 1, u: { mood: 'smile', headYaw: 0, look: 0, armL: POSE.idle, armR: [-0.35, 0.1, -0.3] } });
      holdLantern(nn, 1);
      dt.root.position.set(BR.x + 0.1, 0, -0.6); dt.root.rotation.y = Math.PI;
      dt.update(lt, { mood: 'sad', tears: 0.8, red: 0.8, lean: 0.3, headPitch: -0.35, armL: [0.55, 0.3, -0.9], armR: [0.55, 0.3, -0.9] });
      dt.root.updateMatrixWorld(true); const bk = dt.upper.localToWorld(new THREE.Vector3(0, 0.5, -0.62));
      boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75, 0)); boy.root.rotation.y = Math.PI;
      boy.update(lt, { keepPos: true, sit: 0.8, mood: lt > 4 ? 'shock' : 'sad', tears: 0.5, lean: 0.25, headTilt: 0.15, headPitch: -0.1, look: 0, armL: [-1.45, 0.55, -0.9], armR: [-1.45, 0.55, -0.9] });
      boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75, 0));
      tag(nn.headG, [0, 1.25, 0], '年轻时的奶奶', 4.4, lt, { size: 32, bg: 'rgba(95,134,184,0.92)' });
      sunAt(BR.x, -4);
      const k = at(lt, 0, dur);
      camPos = [BR.x + lerp(2.6, 2.3, k), lerp(2.8, 2.6, k), lerp(4.4, 3.8, k)]; camTgt = [BR.x - 0.3, 1.6, -5.5]; camera.fov = lerp(34, 30, k); dof(lerp(11, 8, k), 0.003, 0.008);
      break;
    }
    case 'handover': {   // 奶奶接过小男孩, 抱在怀里, 回头对女儿说: “送到这儿就行了, 往后的路, 我来陪他走。”
      look('night'); drawWater(gt, 'night'); fireflies.visible = true; fireflies.position.set(BR.x, 0.3, -2);
      const z = -2.15, y = bridgeY(z);
      nn.root.position.set(BR.x + 0.05, 0, z); nn.root.rotation.y = 0.15;
      const take = at(lt, 0.4, 2.0);
      dt.root.position.set(BR.x + 0.1 - 0.5 * at(lt, 2.0, 3.4), 0, -0.85); dt.root.rotation.y = Math.PI - 0.15 + 0.35 * at(lt, 2.0, 3.4);
      if (lt < 1.4) {   // 还背在她背上, 奶奶伸手来接
        dt.update(lt, { mood: 'cry', tears: 1, red: 1, lean: 0.3, headPitch: -0.2, armL: [0.55, 0.3, -0.9], armR: [0.55, 0.3, -0.9] });
        dt.root.updateMatrixWorld(true); const bk = dt.upper.localToWorld(new THREE.Vector3(0, 0.5, -0.62));
        boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75, 0)); boy.root.rotation.y = Math.PI - 0.15;
        boy.update(lt, { keepPos: true, sit: 0.8, mood: 'shock', lean: 0.2, armL: [-1.45, 0.55, -0.9], armR: [-1.45, 0.55, -0.9] });
        boy.root.position.copy(bk).add(new THREE.Vector3(0, -0.75, 0));
        nn.update(lt, { keepPos: true, mood: 'smile', tears: 0.3, armL: mixPose(POSE.idle, POSE.reach, take), armR: [-0.35, 0.1, -0.3], headPitch: 0.15, lookY: 0.4 });
      } else { carriedByGma(z, lt, { stand: true, ry: 0.15, turnBack: at(lt, 3.6, 4.4) });
        dt.update(lt, { mood: 'cry', tears: 1, red: 1, sob: 0.5, headPitch: -0.1, lookY: -0.2, armL: POSE.idle, armR: mixPose(POSE.reach, POSE.idle, at(lt, 1.4, 3.0)) }); }
      nn.root.position.y = y; holdLantern(nn, 1);
      say(nn, '往后的路，我来陪他走。', 5.6, 8.8, lt, { size: 38, up: 1.35 });
      sunAt(BR.x, -2);
      if (lt < 3.6) { shot(BR.x, 1.9, -1.5, 5.4, -72, 6, 34); dof(9, 0.004, 0.01); }
      else { const h = headPos(nn); h.y -= 0.6; const k = at(lt, 3.6, dur); shotOn(h, lerp(3.0, 2.6, k), 34, 8, 32); }
      break;
    }
    case 'apart': {   // 她站在桥这头, 看着他们走远 (小男孩趴在奶奶肩上, 回头冲她挥手)
      look('night'); drawWater(gt, 'night'); fireflies.visible = true; fireflies.position.set(BR.x, 0.3, -4);
      const z = lerp(-2.4, -6.2, at(lt, 0, dur));
      carriedByGma(z, lt, { look: 'back', wave: lt > 2.5 });
      holdLantern(nn, 1);
      dt.root.position.set(BR.x + 0.15, 0, -0.85); dt.root.rotation.y = Math.PI;
      dt.update(lt, { mood: 'cry', tears: 1, red: 1, sob: 0.3, armL: POSE.idle, armR: lt > 3.0 ? [-0.2, -2.3 + 0.3 * Math.sin(lt * 6), -0.3] : POSE.idle });
      sunAt(BR.x, -4);
      const k = at(lt, 0, dur);
      camPos = [BR.x + lerp(2.7, 3.0, k), lerp(2.9, 3.2, k), lerp(4.4, 5.0, k)]; camTgt = [BR.x - 0.4, 1.4, -4.5]; camera.fov = 34; dof(lerp(9, 11, k), 0.003, 0.008);
      break;
    }
    case 'reveal': {   // 大远景: 桥那头的小屋亮着灯, 马灯的光越来越小
      look('night'); drawWater(gt, 'night'); fireflies.visible = true; fireflies.position.set(BR.x, 0.3, -5);
      const z = lerp(-7.4, -10.6, at(lt, 0, dur));
      carriedByGma(z, lt, { look: 'back' });
      holdLantern(nn, 1);
      dt.root.position.set(BR.x + 0.15, 0, -0.85); dt.root.rotation.y = Math.PI;
      dt.update(lt, { mood: 'sad', tears: 1, red: 1, armL: POSE.idle, armR: POSE.idle });
      G.uLift.value = 0.05 * at(lt, 3.5, dur);
      for (let i = 0; i < 8; i++) { const h = hearts[i]; if (lt < 3.6) continue; const u = (lt * 0.22 + i / 8) % 1; h.visible = true; h.position.set(BR.x + Math.sin(i * 2.1) * 1.2, 1.5 + u * 2.2, z + Math.cos(i) * 0.4); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) + 0.01); }
      sunAt(BR.x, -6);
      const k = at(lt, 0, dur);
      camPos = [BR.x + lerp(4.5, 5.5, k), lerp(4.2, 5.4, k), lerp(5.5, 7.5, k)]; camTgt = [BR.x - 0.3, 1.3, -6.5]; camera.fov = 38;
      break;
    }
    case 'end': {   // 结尾卡: 粉色台子, 年轻的奶奶抱着小男孩, 提着马灯
      world.visible = false; stage.visible = true; look('gold'); setSky('#f597bc', '#ffd0e0'); G.uWarm.value = 0.3; sunDisc.visible = false; petals.visible = true; petals.position.set(0, 0, 0);
      sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0);
      nn.root.position.set(0, 0, 0); nn.root.rotation.y = 0.25;
      nn.root.rotation.y = 0.5;
      nn.update(lt, { mood: 'smile', tears: 0.3, headTilt: -0.15, headPitch: 0.1, headYaw: -0.45, look: -0.4, lookY: 0.2, armL: [-0.75, 0.05, -1.35], armR: [-0.35, 0.1, -0.3] });
      sideCarry(nn, lt, { mood: 'smile', tears: 0, yaw: -0.6, wave: lt > 2 });
      holdLantern(nn, 1); lampL.intensity = 3;
      hearts.forEach((h, i) => { const u = (lt * 0.3 + i / 14) % 1; h.visible = true; h.position.set(Math.sin(i * 2.1) * 2.2, 0.5 + u * 4, -0.5 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.75, 9.8]; camTgt = [0, 2.2, 0]; G.uVig.value = 0.2;
      break;
    }
  }
  if (name !== 'end') stage.visible = false;
  camera.updateProjectionMatrix();
  return { camPos, camTgt };

  // ---- 共用动作
  function walkOnBridge(p, z, t, o = {}) {   // 在拱桥上走: 高度跟着桥面, 身子跟着坡度
    p.root.position.set(BR.x + (o.dx || 0), 0, z); p.root.rotation.set(0, o.dir === 1 ? 0 : Math.PI, 0);
    p.update(t, { walk: 1, walkHz: 5, walkAmp: 0.26, keepPos: true, ...o.u });
    p.root.position.y = bridgeY(z) + 0.02 * Math.abs(Math.sin(t * 5));
  }
  function sideCarry(m, t, o = {}) {   // 他坐在奶奶左臂弯里, 脸朝奶奶, 从她肩膀上回头看
    m.root.updateMatrixWorld(true); const hp = m.upper.localToWorld(new THREE.Vector3(-0.5, 0.2, 0.18));
    boy.root.position.copy(hp); boy.root.rotation.set(0, m.root.rotation.y + Math.PI - 0.6, 0);
    boy.update(t, { keepPos: true, sit: 1, mood: o.mood || (o.look === 'back' ? 'smile' : 'sad'), tears: o.tears ?? 0.4, headYaw: o.yaw ?? (o.look === 'back' ? 0.5 : 0.2), headTilt: -0.15, look: 0.3,
      armL: [-1.5, 0.5, -0.7], armR: o.wave ? [-0.2, -2.4 + 0.3 * Math.sin(t * 7), -0.3] : [-1.3, 0.2, -0.8] });
    boy.root.position.copy(hp).add(new THREE.Vector3(0, -0.4 * boy.sc - 0.02, 0));
  }
  function carriedByGma(z, t, o = {}) {   // 奶奶左臂抱着他 (他趴在她肩上, 脸朝她身后), 右手提马灯
    const stand = !!o.stand;
    nn.root.position.set(BR.x + 0.05, 0, z); nn.root.rotation.set(0, (o.ry ?? Math.PI) + (o.turnBack ? 0 : 0), 0);
    nn.update(t, { walk: stand ? 0 : 1, walkHz: 4.5, walkAmp: 0.22, keepPos: true, mood: o.turnBack ? 'smile' : 'smile', tears: 0.3, headYaw: (o.turnBack || 0) * 0.7, look: (o.turnBack || 0) * 0.8,
      armL: [-0.75, 0.05, -1.35], armR: [-0.35, 0.1, -0.3], headTilt: -0.12 });
    nn.root.position.y = bridgeY(z) + (stand ? 0 : 0.02 * Math.abs(Math.sin(t * 4.5)));
    sideCarry(nn, t, o);
  }
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);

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
  const amp = 0.05 * dir.length() / 8 + 0.01;
  pos.x += amp * Math.sin(gt * 0.7 + i) + shake * 0.05 * Math.sin(gt * 61); pos.y += amp * 0.6 * Math.sin(gt * 1.1 + i * 2) + shake * 0.04 * Math.sin(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  for (const p of [motes, paper, petals, fireflies, burst, stars]) p.material.uniforms.uTime.value = gt;
  motes.position.set(camTgt[0], 0, camTgt[2]);
  G.uTime.value = gt;
  composer.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(renderer.domElement, 0, 0, W, H);
  labels.forEach(f => f());
  if (sc.chapter && lt < 2.6) { ctx.globalAlpha = 1 - smooth((lt - 2.2) / 0.4); pill(sc.chapter, 540, 170, 46, '#fff4d6', '#6a4a3a', lt - 0.2); ctx.globalAlpha = 1; }
  if (sc.n === 'hook') {   // 片名
    const a = smooth((lt - 0.3) / 0.6), b = smooth((lt - 1.0) / 0.6);
    ctx.globalAlpha = a; txt('送爸爸最后一程，', 540, 300, 70, '#ffffff', '#4a2346', 13);
    ctx.globalAlpha = b; txt('每个路口他都年轻一截', 540, 400, 74, '#ffe14a', '#4a2346', 14); ctx.globalAlpha = 1;
  }
  if (sc.n === 'end') {
    const l1 = smooth((lt - 0.3) / 0.6), l2 = smooth((lt - 1.6) / 0.6), l3 = smooth((lt - 3.2) / 0.6);
    ctx.globalAlpha = l1; txt('爸爸，', 540, 330, 66, '#ffffff', '#a2285e', 12);
    ctx.globalAlpha = l2; txt('奶奶接你回家了。', 540, 440, 72, INK, '#ffffff', 13);
    ctx.globalAlpha = l3; const s = 1 + 0.04 * Math.sin(lt * 4);
    ctx.save(); ctx.translate(540, 1540); ctx.scale(s, s); pill('趁他还在，多陪陪爸爸 ♥', 0, 0, 52, '#e8588a', '#fff', lt - 3.2); ctx.restore();
    ctx.globalAlpha = l3 * 0.9; txt('Dad, Grandma has come to take you home.', 540, 1640, 30, '#ffffff', INK, 6);
    ctx.globalAlpha = 1;
  }
  drawCaptions(sc, lt);
  const fin = clamp(lt / 0.45);
  if (fin < 1 && i > 0) { ctx.fillStyle = sc.n === 'end' ? `rgba(255,255,255,${1 - fin})` : `rgba(20,10,32,${1 - fin})`; ctx.fillRect(0, 0, W, H); }
  const fout = clamp((lt - sc.d + 0.2) / 0.2);
  if (fout > 0 && i < SCENES.length - 1) { ctx.fillStyle = `rgba(20,10,32,${0.85 * fout})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.96);
};
window.__P = { dt, d70, d55, d30, boy, kg, nn, THREE };
window.TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].d;
window.READY = true;
