// 《妈妈的“不喜欢”》 3D 版 — 妈妈和女儿的一辈子. three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, HUD{n, title, say, truth, tag}, 字幕 [[起始秒, 中文, 英文], ...]]
const SCENES = [
  [3.6, 'title', null, []],
  [5.4, 'fish', { n: 1, who: '妈妈说“不喜欢”', say: '不喜欢吃肉', truth: '？？？', tag: '小时候' },
    [[0, '小时候，饭桌上只有一条鱼\n妈妈把鱼肚子夹给我，自己啃鱼头', 'As a kid: one fish on the table. Mom gave me the belly and ate the head.']]],
  [5.2, 'rain', { n: 2, who: '妈妈说“不喜欢”', say: '不喜欢打伞', truth: '？？？', tag: '上学路上' },
    [[0, '下雨天只有一把伞\n伞一直往我这边歪', 'One umbrella on a rainy day. It always leaned my way.'],
     [2.6, '她说：我不喜欢打伞\n半边肩膀全湿透了', '"I don\'t like umbrellas," she said — half soaked.']]],
  [5.4, 'station', { n: 3, who: '妈妈说“不喜欢”', say: '不喜欢送人', truth: '？？？', tag: '离家那天' },
    [[0, '离家那天，她塞给我一大包吃的\n说：我不喜欢送人，快走吧', 'The day I left: a huge bag of snacks. "I don\'t like goodbyes. Go."'],
     [2.9, '她转过身去\n却一直挥手，直到火车看不见', 'She turned away — then waved until the train was gone.']]],
  [5.2, 'jacket', { n: 4, who: '妈妈说“不喜欢”', say: '不喜欢这颜色', truth: '？？？', tag: '第一份工资' },
    [[0, '我用第一份工资给她买了件羽绒服\n她说：我不喜欢这颜色', 'I bought her a down jacket with my first pay. "I don\'t like the color."'],
     [2.4, '转身叠好，收进柜子\n吊牌都没剪', 'She folded it into the closet. The tag still on.']]],
  [5.4, 'phone', { n: 5, who: '妈妈说“不喜欢”', say: '不喜欢热闹', truth: '？？？', tag: '那年过年' },
    [[0, '那年过年我说不回去了\n她说：没事，我不喜欢热闹', '"Not coming home this New Year." — "It\'s fine. I don\'t like crowds."'],
     [2.8, '挂了电话我才知道\n日历上那天，她早就圈好了', 'Later I learned she had circled that day long ago.']]],
  [8.8, 'old', { n: 1, who: '我说“不喜欢”', say: '不喜欢吃肉', truth: '我爱你', tag: '轮到我了', mine: true },
    [[1.5, '很多年后，妈妈老了\n饭桌上，又是一条鱼', 'Years later. Mom is old. One fish on the table again.'],
     [3.4, '“妈，我不喜欢吃肉。”', '"Mom, I don\'t like the meat."'],
     [5.0, '她愣了一下，然后笑了\n眼眶一下子就红了', 'She froze. Then she smiled — her eyes turning red.']]],
  [6.4, 'reveal', null,
    [[0.3, '原来妈妈所有的“不喜欢”\n都是说不出口的“我爱你”', 'Every "I don\'t like it" was an "I love you" she never said.']]],
  [5.6, 'walk', { n: 2, who: '我说“不喜欢”', say: '不喜欢打伞', truth: '我爱你', tag: '这一次', mine: true },
    [[0, '又是一个雨天，她穿上了那件羽绒服\n这一次，伞往她那边歪', 'Another rainy day. She wears the jacket. This time the umbrella leans her way.'],
     [2.8, '换我说：我不喜欢打伞', 'Now I\'m the one who "doesn\'t like umbrellas."']]],
  [5.0, 'end', null, []],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '眼泪止不住', '想妈妈了', '我妈也说不喜欢吃肉', '现在就去打电话', '泪目', '鱼头是妈妈的',
  '吊牌那里绷不住了', '妈妈也是第一次当妈妈', '今年一定回家', '哭死', '轮到我们了', '谁在切洋葱', '妈，我爱你'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', CORAL = '#ef6d5e';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 1.0));
composer.addPass(new OutputPass());
// 调色: 暖色 / 回忆柔光 / 暗角
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uWarm: { value: 0 }, uVig: { value: 0.3 }, uSoft: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm, uVig, uSoft; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = mix(c, c*vec3(1.08,0.98,0.86) + vec3(0.03,0.01,0.0), uWarm);
      c = mix(c, c*0.85 + 0.15, uSoft);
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
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lamp = new THREE.PointLight('#ffc98a', 0, 9, 1.4); lamp.position.set(0, 3.0, 0.6); scene.add(lamp);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家 (粉紫墙 + 焦糖木地板)
const room = new THREE.Group(); scene.add(room);
let glassMat, backWall;
const skylineDay = canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
});
const skylineNight = canvasTex(512, 384, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c2f6e'); gr.addColorStop(1, '#6a5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#5a3f7e', '#45508c', '#6b4a86', '#3f5a86', '#5e4a90'];
  g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(400, 70, 30, 0, 7); g.fill();
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(r() * w, r() * 160, 3, 3); }
  for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) { g.fillStyle = r() < 0.6 ? '#ffd27a' : 'rgba(255,255,255,0.15)'; g.fillRect(wx, wy, 7, 12); } }
});
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  backWall = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backWall.position.set(0, 4.5, -3.4); room.add(backWall);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  glassMat = new THREE.MeshBasicMaterial({ map: skylineDay });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(3.0, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.88 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0, 0.015, 0.6); room.add(rug);
}
// 窗帘 (一直轻轻飘)
const curtains = [];
for (const x of [-0.2, 3.0]) { const c = box(0.5, 2.3, 0.08, '#fff0c9', 0.04); c.position.set(x, 3.1, -3.2); room.add(c); curtains.push(c); }
// 日历 (腊月三十 圈好了“回家”)
const calTex = canvasTex(256, 320, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8475f'; g.fillRect(0, 0, w, 70);
  g.fillStyle = '#fff'; g.font = `40px ${FONT}`; g.textAlign = 'center'; g.fillText('腊月', w / 2, 50);
  g.fillStyle = '#5a3a4a'; g.font = `22px ${FONT}`;
  for (let i = 0; i < 30; i++) { const x = 24 + (i % 6) * 42, y = 104 + Math.floor(i / 6) * 44; g.fillText(String(i + 1), x + 10, y); }
  g.strokeStyle = '#e8263f'; g.lineWidth = 5; g.beginPath(); g.arc(24 + 5 * 42 + 10, 104 + 4 * 44 - 8, 22, 0, 7); g.stroke();
  g.fillStyle = '#e8263f'; g.font = `30px ${FONT}`; g.fillText('回家!', 190, 300);
});
const calendar = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.12), std('#ffffff', { map: calTex, emissive: '#ffffff', emissiveIntensity: 0.15 }));
calendar.position.set(-0.9, 2.9, -3.37); room.add(calendar);
// 衣柜 (左边, 门开着)
const wardrobe = new THREE.Group(); wardrobe.position.set(-2.5, 0, -2.4); room.add(wardrobe);
{
  const wm = std('#f6e3c8');
  const back_ = box(1.6, 2.8, 0.1, '#e8cfae', 0.03); back_.position.set(0, 1.4, -0.45); wardrobe.add(back_);
  for (const x of [-0.78, 0.78]) { const s = box(0.08, 2.8, 0.95, wm, 0.03); s.position.set(x, 1.4, 0); wardrobe.add(s); }
  for (const y of [0.04, 1.05, 1.95, 2.8]) { const s = box(1.6, 0.08, 0.95, wm, 0.03); s.position.set(0, y, 0); wardrobe.add(s); }
  const cols = ['#9fc8f2', '#ffd35c', '#b99ae6', '#9fd8b4'];
  for (let i = 0; i < 4; i++) { const c = box(0.6, 0.12, 0.6, cols[i], 0.05); c.position.set(i < 2 ? -0.32 : 0.32, 0.16 + (i % 2) * 0.13, 0); wardrobe.add(c); }
}
// 矮饭桌 + 碗 + 盘子里的鱼
const table = new THREE.Group(); room.add(table);
const runner = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fff3e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(232,88,138,0.35)'; for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32); });
{
  const top = box(2.3, 0.12, 1.45, '#c98d62', 0.05); top.position.set(0, 0.55, 0.6); table.add(top);
  const cloth = mesh(new THREE.PlaneGeometry(1.8, 1.0), std('#ffffff', { map: runner }), false, true); cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, 0.615, 0.6); table.add(cloth);
  for (const [x, z] of [[-1.0, 0.05], [1.0, 0.05], [-1.0, 1.15], [1.0, 1.15]]) { const l = box(0.12, 0.5, 0.12, '#a9714d', 0.03); l.position.set(x, 0.25, z); table.add(l); }
  const plate = mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.05, 40), std('#ffffff', { roughness: 0.4 })); plate.scale.z = 0.7; plate.position.set(0, 0.64, 0.6); table.add(plate);
}
function makeBowl(x, z, empty = false) {
  const g = new THREE.Group(); g.position.set(x, 0.61, z); table.add(g);
  const b = mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.18, 28), std('#ffffff', { roughness: 0.35 })); b.position.y = 0.09; g.add(b);
  const rim = mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 28), std('#6f9fe0')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; g.add(rim);
  const rice = mesh(new THREE.SphereGeometry(0.19, 20, 12), std('#fffaf2')); rice.scale.y = 0.45; rice.position.y = 0.17; g.add(rice);
  rice.visible = !empty;
  return g;
}
const bowlMom = makeBowl(-0.75, 1.0), bowlKid = makeBowl(0.75, 1.0);
const steams = [bowlMom, bowlKid].map((b, i) => { const s = makeSparkles(10, [0.35, 0.9, 0.2], '#ffffff', 0.45, 30 + i, 0.35); s.position.set(b.position.x, 0.8, b.position.z); table.add(s); return s; });
const cushion = box(0.9, 0.32, 0.9, '#ffd35c', 0.12); cushion.position.set(1.4, 0.16, 0.75); room.add(cushion);
const fish = new THREE.Group(); fish.position.set(0, 0.74, 0.6); table.add(fish);
const fishParts = {};
{
  const skin = std('#e6a15f', { roughness: 0.45 }), skinD = std('#d1854a', { roughness: 0.45 });
  const body = box(0.95, 0.16, 0.34, skin, 0.07); fish.add(body);
  const bones = new THREE.Group(); bones.position.y = 0.09; fish.add(bones);
  const bm = std('#fff8ee');
  { const sp = box(0.8, 0.03, 0.03, bm, 0.01); bones.add(sp); for (let i = 0; i < 6; i++) { const rb = box(0.025, 0.02, 0.26, bm, 0.008); rb.position.x = -0.32 + i * 0.13; bones.add(rb); } }
  const belly = new THREE.Group(); fish.add(belly);
  { const m = box(0.5, 0.09, 0.26, std('#fff1dc', { roughness: 0.6 }), 0.04); belly.add(m);
    for (let i = 0; i < 3; i++) { const sc = box(0.05, 0.03, 0.05, '#6cc46a', 0.01); sc.position.set(-0.12 + i * 0.12, 0.06, 0.04 * (i - 1)); belly.add(sc); } }
  belly.position.y = 0.1;
  const head = new THREE.Group(); fish.add(head);
  { const h = box(0.32, 0.22, 0.36, skinD, 0.08); head.add(h);
    for (const sz of [-1, 1]) { const e = box(0.07, 0.07, 0.02, '#ffffff', 0.02); e.position.set(-0.06, 0.04, sz * 0.18); head.add(e);
      const p = box(0.035, 0.035, 0.02, '#2a1a22', 0.01); p.position.set(-0.07, 0.04, sz * 0.19); head.add(p); } }
  const tail = new THREE.Group(); tail.position.x = 0.55; fish.add(tail);
  for (const s of [-1, 1]) { const t = box(0.26, 0.06, 0.12, skinD, 0.03); t.position.set(0.1, 0, s * 0.08); t.rotation.y = s * 0.5; tail.add(t); }
  Object.assign(fishParts, { belly, head, bones, tail, headHome: new THREE.Vector3(-0.62, 0.01, 0), bellyHome: new THREE.Vector3(0, 0.1, 0) });
}
// 快递盒 + 新羽绒服 (带吊牌)
const parcel = new THREE.Group(); parcel.position.set(0.9, 0, 0.9); room.add(parcel);
{ const b = box(0.95, 0.5, 0.75, '#d9a066', 0.03); b.position.y = 0.25; parcel.add(b); const tape = box(0.97, 0.02, 0.12, '#f3e2b0', 0.01); tape.position.y = 0.505; parcel.add(tape);
  for (const s of [-1, 1]) { const f = box(0.95, 0.03, 0.36, '#cf955c', 0.01); f.position.set(0, 0.5, s * 0.36); f.rotation.x = s * 1.1; parcel.add(f); } }
const jacketProp = new THREE.Group(); room.add(jacketProp);
const tagG = new THREE.Group();
{
  const jm = std('#e8475f'), jd = std('#c93a50');
  for (let i = 0; i < 4; i++) { const b = box(0.9, 0.24, 0.32, i % 2 ? jd : jm, 0.11); b.position.y = -0.36 + i * 0.22; jacketProp.add(b); }
  for (const s of [-1, 1]) { const sl = box(0.24, 0.8, 0.28, jm, 0.11); sl.position.set(s * 0.58, 0.0, 0); sl.rotation.z = s * 0.25; jacketProp.add(sl); }
  const hood = box(0.6, 0.22, 0.3, '#fff3f0', 0.1); hood.position.y = 0.5; jacketProp.add(hood);
  const zip = box(0.05, 0.9, 0.03, '#ffffff', 0.01); zip.position.set(0, 0.02, 0.17); jacketProp.add(zip);
  tagG.position.set(0.72, -0.4, 0.12); jacketProp.add(tagG);
  const str = box(0.015, 0.2, 0.015, '#ffffff', 0.005); str.position.y = -0.1; tagG.add(str);
  const tag = mesh(rbox(0.16, 0.24, 0.02, 0.01), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 })); tag.position.y = -0.3; tagG.add(tag);
  const tagR = box(0.12, 0.05, 0.025, '#e8475f', 0.005); tagR.position.y = -0.24; tagG.add(tagR);
}
// 手机
const phoneG = new THREE.Group(); scene.add(phoneG);
{ const p = box(0.2, 0.36, 0.05, '#4a3a5a', 0.03); phoneG.add(p); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.3), new THREE.MeshBasicMaterial({ color: '#bfe6ff' })); sc.position.z = 0.03; phoneG.add(sc); }
const pendant = new THREE.Group(); room.add(pendant);
{ const c = box(0.03, 1.4, 0.03, '#ffffff', 0.01); c.position.y = 4.0; pendant.add(c);
  const s = mesh(new THREE.ConeGeometry(0.45, 0.35, 8, 1, true), std('#ffd99a', { side: THREE.DoubleSide, emissive: '#ffb860', emissiveIntensity: 0.4 })); s.position.y = 3.2; pendant.add(s);
  const bulb = mesh(new THREE.SphereGeometry(0.12, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff4c8' })); bulb.position.y = 3.05; pendant.add(bulb); }
pendant.position.set(0, 0, 0.6);

// ------------------------------------------------------------------ 户外 (街道 / 站台)
const outdoor = new THREE.Group(); scene.add(outdoor);
const groundMat = std('#a9c98a', { roughness: 0.6 });
{
  const g = mesh(new THREE.PlaneGeometry(80, 80), groundMat, false, true); g.rotation.x = -Math.PI / 2; outdoor.add(g);
  const road = mesh(new THREE.PlaneGeometry(4, 80), std('#b9b3cf', { roughness: 0.35 }), false, true); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; outdoor.add(road);
  const r = rng(21), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'];
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1, h = 3 + r() * 5, z = -2 - Math.floor(i / 2) * 3.2;
    const b = box(2.4, h, 2.4, cols[i % cols.length], 0.1); b.position.set(side * (4.6 + r() * 0.8), h / 2, z); outdoor.add(b);
    for (let wy = 1; wy < h - 0.6; wy += 1.1) for (const dz of [-0.6, 0.0, 0.6]) { const wv = box(0.06, 0.5, 0.36, '#fffbe8', 0.02); wv.position.set(side * (4.6 + 0.0) - side * 1.22 + (b.position.x - side * 4.6), wy, z + dz); outdoor.add(wv); }
  }
  for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, z = 1.5 - Math.floor(i / 2) * 3.4;
    const tr = box(0.2, 1.0, 0.2, '#a9714d', 0.04); tr.position.set(side * 2.8, 0.5, z); outdoor.add(tr);
    const lf = box(1.0, 1.0, 1.0, '#6cc47e', 0.2); lf.position.set(side * 2.8, 1.45, z); outdoor.add(lf); }
}
const puddles = [];
for (const [x, z, s] of [[-1.2, 1.6, 0.6], [1.0, 2.4, 0.45], [0.3, -0.8, 0.7], [-0.6, -3, 0.5], [1.4, -1.8, 0.4]]) {
  const p = mesh(new THREE.CircleGeometry(s, 32), std('#dbe6ff', { roughness: 0.1, metalness: 0.3 }), false, true); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, z); outdoor.add(p);
  const ring = mesh(new THREE.TorusGeometry(1, 0.02, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), false, false); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.03, z); outdoor.add(ring);
  puddles.push({ ring, s, ph: x * 3.1 + z });
}
// 站台 + 火车
const station = new THREE.Group(); scene.add(station);
{
  const pf = box(14, 0.4, 3.2, '#d9cfe8', 0.04); pf.position.set(0, 0.2, 0.6); station.add(pf);
  const edge = box(14, 0.02, 0.18, '#ffd34d', 0.01); edge.position.set(0, 0.41, -0.8); station.add(edge);
  for (const z of [-1.9, -2.9]) { const rl = box(30, 0.06, 0.08, '#8f88a8', 0.01); rl.position.set(0, 0.05, z); station.add(rl); }
  for (const x of [-4, 4]) { const p = box(0.2, 4.6, 0.2, '#ffffff', 0.04); p.position.set(x, 2.5, 1.8); station.add(p); }
  const roof = box(10, 0.15, 2.0, '#f39cb4', 0.05); roof.position.set(0, 4.8, 1.2); station.add(roof);
}
const train = new THREE.Group(); station.add(train);
{
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group(); car.position.x = i * 4.4; train.add(car);
    const b = box(4.2, 1.9, 1.6, '#8fc3f0', 0.15); b.position.y = 1.25; car.add(b);
    const st_ = box(4.22, 0.16, 1.62, '#ff8fb0', 0.04); st_.position.y = 0.75; car.add(st_);
    for (let k = 0; k < 4; k++) { const wv = box(0.6, 0.5, 0.04, '#fff8d8', 0.06); wv.position.set(-1.5 + k * 1.0, 1.55, 0.81); car.add(wv); }
    if (i === 0) { const nose = box(0.6, 1.5, 1.5, '#8fc3f0', 0.3); nose.position.set(-2.25, 1.1, 0); car.add(nose); }
  }
  train.position.set(-4.0, 0, -2.4);
}
const snackBag = new THREE.Group(); scene.add(snackBag);
{ const b = box(0.7, 0.6, 0.5, '#ffd35c', 0.08); b.position.y = 0.3; snackBag.add(b);
  const cs = ['#ff8fb0', '#7fd0ff', '#9fd8b4', '#f39a5d'];
  for (let i = 0; i < 4; i++) { const s = box(0.18, 0.3, 0.14, cs[i], 0.04); s.position.set(-0.22 + i * 0.15, 0.68, (i % 2) * 0.1 - 0.05); s.rotation.z = (i - 1.5) * 0.18; snackBag.add(s); } }
const suitcase = box(0.6, 0.8, 0.3, '#b99ae6', 0.08); scene.add(suitcase);

// 伞
function makeUmbrella(col) {
  const g = new THREE.Group();
  const stickM = std('#7a5a48');
  const st_ = box(0.05, 1.7, 0.05, stickM, 0.02); st_.position.y = 0.85; g.add(st_);
  const hk = box(0.18, 0.05, 0.05, stickM, 0.02); hk.position.set(0.07, 0.02, 0); g.add(hk);
  const can = mesh(new THREE.ConeGeometry(1.25, 0.5, 8, 1, true), std(col, { side: THREE.DoubleSide, roughness: 0.5 })); can.position.y = 1.85; g.add(can);
  const tip = box(0.06, 0.16, 0.06, stickM, 0.02); tip.position.y = 2.15; g.add(tip);
  for (let i = 0; i < 8; i++) { const s = box(0.05, 0.05, 0.05, '#ffffff', 0.01); const a = i * Math.PI / 4 + Math.PI / 8; s.position.set(Math.cos(a) * 1.15, 1.6, Math.sin(a) * 1.15); g.add(s); }
  return g;
}
const umbrella = makeUmbrella('#ff7f9f'); scene.add(umbrella);
// 雨
const RAIN_N = 900;
const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(RAIN_N * 6);
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.75 }));
rain.frustumCulled = false; scene.add(rain);
const rainSeed = []; { const r = rng(77); for (let i = 0; i < RAIN_N; i++) rainSeed.push([(r() - 0.5) * 10, r() * 8, -3 + r() * 9, 7 + r() * 3]); }
function updateRain(t, n, shelter) {
  for (let i = 0; i < RAIN_N; i++) {
    const [x, y0, z, sp] = rainSeed[i]; let y = ((y0 - t * sp) % 8 + 8) % 8 * 1.2;
    let hide = i >= n;
    if (shelter && Math.hypot(x - shelter.x, z - shelter.z) < (shelter.r || 1.15) && y < shelter.y) hide = true;
    if (hide) y = -10;
    rainPos.set([x, y, z, x - 0.05, y + 0.38, z], i * 6);
  }
  rainGeo.attributes.position.needsUpdate = true;
}

const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 人物: 女儿 (造型 E) + 妈妈 (年轻 / 老了 / 老了穿上那件羽绒服)
const LOOK_MOM = { hair: 'bob', bangs: 'air', hairC: ['#3e2a2a', '#5e4040'], acc: '#ff8a7a', brow: '#3e2a2a',
  top: 'cardigan', topC: '#ffb9a6', topDk: '#f39a84', pat: ['dots', ['#ffffff', '#ffe0d6']], trim: '#ffffff',
  bottom: 'jeans', botC: '#8fa6d8', botDk: '#7088c0', socks: 'none', shoe: 'mary', shoeC: '#8a5a42' };
const LOOK_OLD = { ...LOOK_MOM, hairC: ['#d9d5de', '#bdb7c6'], brow: '#9a9098', topC: '#c9b3e6', topDk: '#a991d4', pat: ['dots', ['#ffffff', '#e6dcf6']], botC: '#8f8aa6', botDk: '#77728e' };
const LOOK_OLDJ = { ...LOOK_OLD, top: 'sweat', topC: '#e8475f', topDk: '#c93a50', pat: ['stripe', ['#d63c55']], trim: '#fff3f0' };
const girl = makeGirl('E'), momY = makeGirl(LOOK_MOM), momO = makeGirl(LOOK_OLD), momJ = makeGirl(LOOK_OLDJ);
const PEOPLE = [girl, momY, momO, momJ];
PEOPLE.forEach(p => scene.add(p.root));
// 老花镜
for (const p of [momO, momJ]) {
  const gl = new THREE.Group(); gl.position.set(0, 0.4, 0.4); p.headG.add(gl); const fm = std('#9a6a4c', { roughness: 0.4 });
  for (const sx of [-1, 1]) for (const [w, h, x, y] of [[0.22, 0.025, 0, 0.11], [0.22, 0.025, 0, -0.11], [0.025, 0.22, -0.11, 0], [0.025, 0.22, 0.11, 0]]) { const b = box(w, h, 0.03, fm, 0.01); b.position.set(sx * 0.145 + x, y, 0); gl.add(b); }
  const br = box(0.08, 0.025, 0.03, fm, 0.01); br.position.y = 0.05; gl.add(br);
}
// 筷子 (右手 arms[1])
const chop = new Map();
for (const p of PEOPLE) { const c = new THREE.Group(); c.position.set(0, -0.95, 0.04); p.arms[1].add(c); for (const dx of [-0.03, 0.03]) { const s_ = box(0.025, 0.5, 0.025, '#b0784e', 0.008); s_.position.set(dx, -0.22, 0); c.add(s_); } chop.set(p, c); }
// 书包 (女儿上学) + 湿掉的半边肩膀 (妈妈 / 女儿)
const schoolBag = box(0.66, 0.7, 0.26, '#ffd35c', 0.1); schoolBag.position.set(0, 1.85, -0.38); girl.root.add(schoolBag);
{ const fl = box(0.5, 0.24, 0.05, '#ffa94d', 0.05); fl.position.set(0, -0.12, -0.15); schoolBag.add(fl); }
const wetM = std('#5a4a7a', { transparent: true, opacity: 0.35, roughness: 0.2 });
function addWet(p, arm) { const a = box(0.33, 0.8, 0.37, wetM, 0.08); a.position.y = -0.3; arm.add(a); const s_ = box(0.12, 0.7, 0.54, wetM, 0.05); s_.position.set(Math.sign(arm.position.x) * 0.4, 1.95, 0); p.root.add(s_); return [a, s_]; }
const wets = new Map([[momY, addWet(momY, momY.arms[0])], [girl, addWet(girl, girl.arms[0])]]);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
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
  x = clamp(x, w / 2 + 20, W - w / 2 - 20);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
// 说话气泡: 白底圆角 + 小尾巴, 指向 (tx, ty)
function bubble(s, x, y, tx, ty, age, size = 50, bg = '#ffffff', fg = INK, until = 99) {
  if (age < 0 || age > until) return;
  const k = back(age / 0.35) * (age > until - 0.25 ? clamp((until - age) / 0.25) : 1); if (k <= 0.01) return;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24); y = Math.max(y, 660) + 6 * Math.sin(age * 2.6);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(66,38,63,0.18)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 6, -h / 2 + 8, w, h, h / 2.4); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.4); ctx.fill();
  const dx = clamp((tx - x) / k, -w / 2 + 40, w / 2 - 40), ddy = (ty - y) / k;
  if (Math.abs(ddy) > h / 2) { const sy = Math.sign(ddy); ctx.beginPath(); ctx.moveTo(dx * 0.5 - 22, sy * h / 2 - sy * 2); ctx.lineTo(dx * 0.5 + 22, sy * h / 2 - sy * 2); ctx.lineTo(dx * 0.8, sy * (h / 2 + 44)); ctx.fill(); }
  txt(s, 0, 4, size, fg);
  ctx.restore();
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const hud = sc[2]; if (!hud) return;
  if (sc[1] === 'old' && lt > 4.8) return;   // 高潮让给弹幕和表情
  const x = 34, y = 250;
  txt(hud.who, x, y, 44, '#fff', INK, 8, 'left');
  txt(hud.mine ? 'I SAID "I DON\'T LIKE IT"' : 'MOM SAID "I DON\'T LIKE IT"', x, y + 36, 19, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(hud.n), x, y + 112, ns, hud.mine ? '#bdf7c6' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(hud.n)).width;
  txt('次', x + w + 10, y + 130, 44, '#fff', INK, 8, 'left');
  txt(`说的是：${hud.say}`, x, y + 192, 32, '#fff', INK, 7, 'left');
  txt(`真心话：${hud.truth}`, x, y + 234, 32, hud.mine ? '#ffd0e0' : '#fff', INK, 7, 'left');
  const tw = 54 + hud.tag.length * 30;
  ctx.fillStyle = hud.mine ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 268, tw, 48, 24); ctx.fill();
  txt(hud.tag, x + tw / 2, y + 293, 30, '#fff');
}
function drawCaption(sc, lt) {
  const caps = sc[3]; let c = null;
  for (const cc of caps) if (lt >= cc[0]) c = cc;
  if (!c) return;
  const [t0, cap, en] = c, u0 = lt - t0;
  const lines = cap.split('\n');
  const y0 = 1580 - (lines.length - 1) * 42;
  let fs = 64; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = u0 - i * 0.15; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#5a2a44', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (u0 > 0.25) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.old] + 5.0, end = STARTS[IDX.reveal] + 0.5;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5) * clamp((end - gt) / 0.8), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 34; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 240 + r() * 120, y = 110 + Math.floor(r() * 8) * 58;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const tmpV = new THREE.Vector3();
// 把物体沿抛物线从 a 飞到 b (世界坐标 → table 本地)
function flyTo(obj, homeLocal, worldTo, k, arc = 0.5) {
  const a = homeLocal.clone(); fish.localToWorld(a);
  const p = a.clone().lerp(worldTo, smooth(k)); p.y += arc * Math.sin(Math.PI * clamp(k));
  obj.parent.worldToLocal(p); obj.position.copy(p);
}
const bowlTop = (b) => { const p = new THREE.Vector3(0, 0.28, 0); b.localToWorld(p); return p; };
const ears = (v) => v;

function resetProps(gt) {
  room.visible = false; outdoor.visible = false; station.visible = false; stage.visible = false; table.visible = false;
  umbrella.visible = false; rain.visible = false; jacketProp.visible = false; parcel.visible = false;
  phoneG.visible = false; snackBag.visible = false; suitcase.visible = false; pendant.visible = false; wardrobe.visible = true; calendar.visible = false; cushion.visible = false; cushion.scale.set(1, 1, 1);
  hearts.forEach(h => h.visible = false);
  PEOPLE.forEach(p => { p.root.visible = false; chop.get(p).visible = false; });
  schoolBag.visible = false; wets.forEach(w => w.forEach(m => m.visible = false));
  fish.rotation.y = 0;
  fishParts.belly.position.copy(fishParts.bellyHome); fishParts.belly.rotation.set(0, 0, 0); fishParts.belly.visible = true;
  fishParts.head.position.copy(fishParts.headHome); fishParts.head.rotation.set(0, 0, 0);
  fishParts.tail.rotation.y = 0.15 * Math.sin(gt * 2);
  G.uWarm.value = 0.2; G.uVig.value = 0.3; G.uSoft.value = 0;
  camera.fov = 40;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0'); lamp.intensity = 0;
  glassMat.map = skylineDay; glassMat.color.set('#ffffff'); backWall.material.color.set('#f2a7c3');
  setSky('#79b6f0', '#cfe6fb'); groundMat.color.set('#a9c98a');
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i); c.scale.x = 1 + 0.06 * Math.sin(gt * 2.1 + i); });
  steams.forEach(s => { s.visible = true; s.material.uniforms.uTime.value = gt; });
  puddles.forEach(p => { const u = ((gt * 0.9 + p.ph) % 1 + 1) % 1; p.ring.scale.setScalar(0.05 + p.s * u); p.ring.material.opacity = 0.8 * (1 - u); });
}
// 摆一个人: 位置/朝向/缩放 + 动作; 返回人
function put(p, t, x, y, z, ry, s, o = {}) {
  p.root.visible = true; p.update(t, o);
  const dy = p.root.position.y; p.root.position.set(x, y + dy * s, z); p.root.rotation.set(0, ry, 0); p.root.scale.multiplyScalar(s);
  return p;
}
const headTop = (p) => proj(p.headG, [0, 1.05, 0]);
const handW = (p, i) => { const v = new THREE.Vector3(0, -0.92, 0); p.arms[i].localToWorld(v); return v; };
const SEAT_MOM = [-1.75, 0, 0.75], SEAT_KID = [1.75, 0, 0.75];
table.scale.setScalar(1.3); table.position.z = -0.05;

function setup(name, lt, dur, gt) {
  resetProps(gt);
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      room.visible = true;
      put(momY, gt, -0.9, 0, 0.3, 0.35, 1, { headYaw: 0.25, headTilt: 0.08, look: 0.6, mood: lt > 1.6 ? 'soft' : 'normal' });
      const drop = (1 - bounce(lt / 0.9)) * 4;
      put(girl, gt + 0.7, 0.85, drop, 0.9, -0.35, 0.62, { wave: lt > 1.0, headYaw: -0.2 });
      momY.arms[1].rotation.set(-0.5, 0, 0.35);
      camPos = [0, 2.8, 12.5]; camTgt = [0, 2.0, 0.4];
      break;
    }
    case 'fish': {   // 小时候: 鱼肚子 → 女儿碗里, 鱼头 → 妈妈碗里
      room.visible = true; table.visible = true; cushion.visible = true; G.uWarm.value = 0.45;
      hemi.color.set('#fff0dc'); sun.color.set('#ffe2c0');
      cushion.position.set(1.6, 0.25, 0.85); cushion.scale.set(1, 1.6, 1);
      const kb = clamp((lt - 0.9) / 1.1), kh = clamp((lt - 2.5) / 0.8);
      flyTo(fishParts.belly, fishParts.bellyHome, bowlTop(bowlKid), kb, 0.7);
      if (kh > 0) flyTo(fishParts.head, fishParts.headHome, bowlTop(bowlMom), kh, 0.4);
      const nib = lt > 3.4;
      put(momY, gt, ...SEAT_MOM, 1.05, 1, { sit: 1, headYaw: lt < 3.4 ? -0.45 : -0.2, headPitch: nib ? 0.25 + 0.06 * Math.sin(gt * 9) : 0.08,
        look: lt < 2.2 ? 0.8 : -0.3, mood: lt > 2.2 && lt < 3.4 ? 'soft' : 'normal' });
      chop.get(momY).visible = true;
      const reach = Math.sin(Math.PI * clamp((lt - 0.7) / 1.5)) + Math.sin(Math.PI * kh) * 0.7;
      momY.arms[1].rotation.set(-0.35 - 0.95 * reach, 0, 0.1);
      const eat = lt > 2.1;
      put(girl, gt + 1.3, 1.6, 0.5, 0.85, -1.05, 0.6, { sit: 1, headYaw: 0.45, headPitch: eat ? 0.3 + 0.12 * Math.abs(Math.sin(gt * 9)) : 0,
        mood: eat ? 'soft' : 'normal', look: -0.6, kick: true });
      chop.get(girl).visible = true; girl.arms[1].rotation.set(eat ? -1.0 - 0.2 * Math.abs(Math.sin(gt * 9)) : -0.4, 0, 0.1);
      camPos = [0, 3.4, 11.4]; camTgt = [0, 1.35, 0.6];
      L(() => { const [x, y] = headTop(momY); bubble('妈不喜欢吃肉', x + 150, y - 70, x, y, lt - 2.2, 52, '#ffffff', INK, 5); });
      L(() => { const [x, y] = proj(bowlKid, [0, 0.4, 0]); pill('最好吃的鱼肚子', x - 20, y - 70, 36, PINK, '#fff', lt - 2.0); });
      L(() => { const [x, y] = proj(bowlMom, [0, 0.4, 0]); pill('鱼头', x + 10, y - 60, 36, 'rgba(66,38,63,0.8)', '#fff', lt - 3.3); });
      break;
    }
    case 'rain': {   // 一把伞, 往女儿那边歪; 妈妈半边肩膀湿透
      outdoor.visible = true; rain.visible = true; umbrella.visible = true; schoolBag.visible = true;
      setSky('#9aa8dc', '#dfe4f6'); hemi.intensity = 1.35; hemi.color.set('#eef0ff'); sun.intensity = 1.2; groundMat.color.set('#93b88a');
      G.uWarm.value = 0; G.uSoft.value = 0.12;
      const z = lerp(-1.2, 0.6, lt / dur);
      wets.get(momY).forEach(m => m.visible = true);
      put(momY, gt, -0.85, 0, z, 0, 1, { walk: true, headYaw: lt > 1.6 && lt < 3.4 ? 0.45 : 0.2, look: 0.6, mood: lt > 2.6 && lt < 3.6 ? 'soft' : 'normal', headTilt: 0.1 });
      momY.arms[1].rotation.set(-0.75, 0, 0.35);
      put(girl, gt + 0.4, 0.55, 0, z + 0.15, 0, 0.78, { walk: true, headYaw: -0.25 * Math.sin(lt * 1.2), look: -0.3 });
      const hd = handW(momY, 1);
      umbrella.scale.setScalar(1.45); umbrella.position.copy(hd); umbrella.rotation.set(0.05 * Math.sin(gt * 3), 0, -0.4 + 0.03 * Math.sin(gt * 2));
      const can = new THREE.Vector3(0, 1.85, 0); umbrella.localToWorld(can);
      updateRain(gt, RAIN_N, { x: can.x, z: can.z, y: can.y + 0.2, r: 1.7 });
      camPos = [0.2, 3.0, z + 12.5]; camTgt = [0, 2.1, z];
      L(() => { const [x, y] = headTop(momY); bubble('我不喜欢打伞', x - 20, y - 60, x, y, lt - 2.6, 50); });
      L(() => { const [x, y] = proj(momY.arms[0], [0, -0.3, 0]); pill('半边肩膀湿透了', x + 40, y + 140, 38, SKY, '#fff', lt - 3.4); });
      L(() => { const [x, y] = proj(umbrella, [1.0, 2.1, 0]); pill('伞往女儿那边歪', clamp(x, 260, 820), y - 50, 36, PINK, '#fff', lt - 0.9); });
      break;
    }
    case 'station': {   // 离家: 塞吃的, “我不喜欢送人”, 转身, 一直挥手
      outdoor.visible = true; station.visible = true; snackBag.visible = true; suitcase.visible = true;
      setSky('#7fbdf2', '#fde3d0'); G.uWarm.value = 0.35;
      const by = 0.4;
      const go = clamp((lt - 2.6) / 2.6);
      train.position.x = -4.0 + 18 * go * go;
      const turn = smooth((lt - 1.7) / 0.5) * (1 - smooth((lt - 3.0) / 0.5));
      const ry = lerp(0.9, -0.15, turn) + (lt > 3.0 ? 0.3 * smooth((lt - 3.0) / 0.5) : 0);
      const waving = lt > 3.2;
      put(momY, gt, -1.1, by, 0.9, ry, 1, { wave: waving, headYaw: turn > 0.5 ? 0 : -0.3, look: turn > 0.5 ? 0 : 0.6, noBlink: turn > 0.5,
        mood: turn > 0.5 ? 'sad' : 'normal', wet: lt > 2.0 ? clamp((lt - 2.0) / 0.8) : 0, red: lt > 2.2 ? 0.6 : 0, tears: waving ? clamp((lt - 3.6) / 1.2) * 0.8 : 0 });
      if (lt < 1.0) momY.arms[1].rotation.set(-1.1, 0, 0);
      const kidGone = lt > 2.5;
      const kx = lerp(1.0, 1.8, smooth((lt - 1.9) / 0.6)), kz = lerp(0.9, -0.4, smooth((lt - 1.9) / 0.6));
      if (!kidGone) { put(girl, gt + 0.3, kx, by, kz, lt < 1.9 ? -1.0 : lerp(-1.0, 3.1, smooth((lt - 1.9) / 0.4)), 0.95, { walk: lt > 1.9, headYaw: 0.2, look: -0.5, mood: lt > 1.2 && lt < 1.9 ? 'soft' : 'normal' }); schoolBag.visible = true; }
      const give = smooth(clamp(lt / 1.0));
      const bagP = new THREE.Vector3(lerp(-0.3, 0.45, give), by + 0.9 + 0.3 * Math.sin(Math.PI * give), 1.15);
      if (lt > 1.0 && !kidGone) { const h_ = handW(girl, 0); bagP.set(h_.x, h_.y - 0.55, h_.z); }
      if (kidGone) snackBag.visible = false;
      snackBag.position.copy(bagP); snackBag.scale.setScalar(0.9);
      suitcase.position.set(kx + 0.6, by + 0.4, kz + 0.2); if (kidGone) suitcase.visible = false;
      camPos = [0.4, 3.2, 13.0]; camTgt = [0.2, 2.2, 0.3];
      if (lt > 2.0 && lt < 3.2) { const k = smooth((lt - 2.0) / 0.6); camPos = [lerp(0.4, -0.8, k), lerp(3.2, 3.0, k), lerp(13.0, 6.0, k)]; camTgt = [lerp(0.2, -1.1, k), lerp(2.2, 2.9, k), 0.9]; }
      L(() => { const [x, y] = headTop(momY); bubble('我不喜欢送人，快走吧', clamp(x + 120, 330, 750), y - 60, x, y, lt - 1.1, 46, '#ffffff', INK, 1.4); });
      L(() => { if (lt > 2.2 && lt < 3.2) pop('其实，眼睛已经红了', 540, 1260, 54, PINK, lt - 2.3); });
      L(() => { const [x, y] = headTop(momY); pill('一直挥到看不见', clamp(x + 160, 300, 780), y - 40, 40, PINK, '#fff', lt - 3.7); });
      break;
    }
    case 'jacket': {   // 新羽绒服 → “不喜欢这颜色” → 叠好收进柜子, 吊牌没剪
      room.visible = true; parcel.visible = true; jacketProp.visible = true; G.uWarm.value = 0.3;
      const rise = back(clamp((lt - 0.2) / 0.6), 1.2), fold = smooth((lt - 2.0) / 0.5), fly = clamp((lt - 2.5) / 0.9);
      const P0 = new THREE.Vector3(0.95, lerp(0.4, 2.2, rise), 1.1), P1 = new THREE.Vector3(-2.5, 1.32, -2.3);
      const p = P0.clone().lerp(P1, smooth(fly)); p.y += 0.9 * Math.sin(Math.PI * fly);
      jacketProp.position.copy(p);
      jacketProp.rotation.set(lerp(0, -Math.PI / 2 + 0.25, fold), 0.3 * Math.sin(gt * 1.5) * (1 - fold), 0);
      jacketProp.scale.set(lerp(1.2, 0.9, fold), lerp(1.2, 0.5, fold), 1.1);
      tagG.rotation.z = 0.25 * Math.sin(gt * 3.5);
      const love = lt > 0.6 && lt < 1.4;
      put(momY, gt, -0.35, 0, 0.9, 0.35, 1, { headYaw: lt < 1.4 ? 0.35 : (lt < 2.4 ? -0.45 : -0.8), headPitch: lt < 1.4 ? -0.1 : 0.05, look: lt < 1.4 ? 0.8 : -0.8,
        mood: love ? 'shock' : (lt < 2.4 ? 'normal' : 'soft') });
      if (lt > 0.5 && lt < 1.4) { momY.arms[1].rotation.set(-1.2, 0, 0.2); }
      if (lt > 1.9 && lt < 2.8) { momY.arms[1].rotation.set(-1.3, 0, 0); momY.arms[0].rotation.set(-1.3, 0, 0); }
      camPos = [0.3, 3.0, 12.6]; camTgt = [-0.2, 2.0, 0.3];
      if (lt > 3.2) { const k = smooth((lt - 3.2) / 0.8); camPos = [lerp(0.3, -1.5, k), lerp(3.0, 1.9, k), lerp(12.6, 2.8, k)]; camTgt = [lerp(-0.2, -2.5, k), lerp(2.0, 1.2, k), lerp(0.3, -2.3, k)]; }
      L(() => { if (love) { const [x, y] = proj(jacketProp, [0, 0.9, 0]); pop('好看！', x + 120, y - 40, 60, PINK, lt - 0.6); } });
      L(() => { const [x, y] = headTop(momY); bubble('我不喜欢这颜色', x + 60, y - 70, x, y, lt - 1.3, 50, '#ffffff', INK, 2.0); });
      L(() => { const [x, y] = proj(tagG, [0, -0.3, 0]); pill('吊牌都没剪', clamp(x + 60, 260, 820), y + 90, 42, PINK, '#fff', lt - 3.5); });
      break;
    }
    case 'phone': {   // 夜里一个人, 电话 “我不喜欢热闹”, 日历早就圈好了
      room.visible = true; table.visible = true; pendant.visible = true; calendar.visible = true;
      steams[1].visible = false;
      hemi.intensity = 0.55; hemi.color.set('#b7a8ee'); hemi.groundColor.set('#6a4c86'); sun.intensity = 0.35; sun.color.set('#9fb0ff');
      lamp.intensity = 7; glassMat.map = skylineNight; backWall.material.color.set('#d48fb6'); G.uWarm.value = 0.35; G.uVig.value = 0.5;
      const onCall = lt < 2.6, lookCal = lt > 2.9;
      put(momY, gt, ...SEAT_MOM, 0.8, 1, { sit: 1, headYaw: lookCal ? -1.1 : -0.15, headPitch: lookCal ? -0.3 : 0.05, headTilt: onCall ? 0.2 : 0.05,
        look: lookCal ? -1 : 0.3, mood: lt > 1.4 && lt < 2.6 ? 'normal' : (lookCal ? 'sad' : 'normal'), wet: lookCal ? clamp((lt - 3.2) / 0.8) : 0, noBlink: lookCal });
      if (onCall) momY.arms[0].rotation.set(-2.25, 0, -0.45);
      phoneG.visible = lt < 2.9;
      if (onCall) { const h_ = handW(momY, 0); phoneG.position.copy(h_); phoneG.position.y += 0.1; phoneG.rotation.set(0, 0.8, 0); }
      else { phoneG.position.set(-0.8, 0.95, 0.9); phoneG.rotation.set(-Math.PI / 2, 0, 0.3); }
      camPos = [0.1, 3.2, 11.5]; camTgt = [-0.6, 1.8, 0.3];
      if (lookCal) pendant.visible = false;
      if (lookCal) { const k = smooth((lt - 2.9) / 0.9); camPos = [lerp(0.1, -0.5, k), lerp(3.2, 2.7, k), lerp(11.5, 1.4, k)]; camTgt = [lerp(-0.6, -0.9, k), lerp(1.8, 2.75, k), lerp(0.3, -3.3, k)]; }
      L(() => bubble('📱 妈，今年加班，不回去了', 640, 700, 640, 640, lt - 0.2, 42, '#e8f4ff', '#2b4a7a', 1.6));
      L(() => { const [x, y] = headTop(momY); bubble('没事，我不喜欢热闹', clamp(x + 160, 320, 760), y - 60, x, y, lt - 1.4, 48, '#ffffff', INK, 1.4); });
      L(() => { const [x, y] = proj(calendar, [0, -0.7, 0]); pill('日历上早就圈好了', x + 60, y + 30, 42, PINK, '#fff', lt - 3.3); });
      L(() => { if (lt > 2.6 && lt < 3.2) { const [x, y] = proj(bowlKid, [0, 0.8, 0]); pop('……', x, y, 70, '#fff', lt - 2.6); } });
      break;
    }
    case 'old': {   // 反转: 妈妈老了, 女儿把鱼肚子夹给妈妈 “妈，我不喜欢吃肉”
      room.visible = true; table.visible = true;
      hemi.color.set('#ffe8d2'); sun.color.set('#ffc890'); sun.intensity = 2.0; G.uWarm.value = 0.55;
      const momReach = Math.sin(Math.PI * clamp((lt - 1.6) / 1.4));            // 习惯性地想把鱼肚子夹给女儿
      const kb = clamp((lt - 2.3) / 1.0);                                       // 女儿先一步, 夹给妈妈
      const lift = clamp((lt - 1.9) / 0.4) * (1 - kb) * 0.08;
      flyTo(fishParts.belly, fishParts.bellyHome, bowlTop(bowlMom), kb, 0.6); fishParts.belly.position.y += lift;
      const kh = clamp((lt - 6.0) / 0.9); if (kh > 0) flyTo(fishParts.head, fishParts.headHome, bowlTop(bowlKid), kh, 0.4);
      const freeze = lt > 3.4 && lt < 5.0, cry = lt >= 5.0;
      put(momO, freeze ? STARTS[IDX.old] + 3.4 : gt, SEAT_MOM[0], 0, SEAT_MOM[2], 1.05, 0.95, { sit: 1, age: 1,
        headYaw: lt < 3.2 ? -0.4 : -0.75, headPitch: lt < 3.2 ? 0.1 : -0.05, headTilt: cry ? 0.1 + 0.04 * Math.sin(gt * 2) : 0.03,
        mood: freeze ? 'shock' : (lt > 7.2 ? 'soft' : 'normal'), noBlink: freeze, look: lt < 3.2 ? 0.6 : -0.3,
        wet: lt > 3.8 && lt <= 7.2 ? clamp((lt - 3.8) / 1.0) : 0, red: cry ? clamp((lt - 5.0) / 0.8) : 0, tears: cry ? clamp((lt - 5.4) / 1.4) : 0 });
      chop.get(momO).visible = true;
      momO.arms[1].rotation.set(freeze ? -0.9 : -0.35 - 0.8 * momReach, 0, 0.1);
      if (cry) momO.arms[0].rotation.set(-0.6, 0, 0.2);
      put(girl, gt + 0.9, SEAT_KID[0], 0, SEAT_KID[2], -1.05, 1, { sit: 1, headYaw: 0.5, look: 0.8, mood: lt > 5.4 ? 'soft' : 'normal',
        headPitch: lt > 6.9 ? 0.2 + 0.1 * Math.abs(Math.sin(gt * 8)) : 0 });
      chop.get(girl).visible = true;
      girl.arms[1].rotation.set(-0.35 - 1.0 * (Math.sin(Math.PI * kb) + Math.sin(Math.PI * kh) * 0.7), 0, 0.1);
      // 镜头: 远景 → 慢慢推到妈妈脸上
      const hp = new THREE.Vector3(0, 0.42, 0.2); momO.headG.localToWorld(hp);
      const face = new THREE.Vector3(0.75, 0.28, 1.2).normalize();
      const k = smooth((lt - 3.6) / 2.4);
      const close = hp.clone().add(face.multiplyScalar(5.4));
      camPos = [lerp(0.0, close.x, k), lerp(3.4, close.y + 0.1, k), lerp(11.6, close.z, k)];
      camTgt = [lerp(0, hp.x + 0.15, k), lerp(1.4, hp.y - 0.35, k), lerp(0.6, hp.z, k)];
      if (cry) hearts.forEach((h, i) => { if (i > 7) return; h.visible = true; const u = (lt * 0.3 + i / 8) % 1; h.position.set(hp.x + Math.sin(i * 2.3) * 1.3, hp.y - 0.7 + u * 2.2, hp.z + Math.cos(i * 1.7) * 0.6); h.scale.setScalar(0.22 * Math.sin(Math.PI * u) * clamp(lt - 5.5) + 0.001); });
      L(() => { if (lt < 1.5) { const a = clamp(lt / 0.3) * clamp((1.5 - lt) / 0.3); ctx.fillStyle = `rgba(255,248,240,${0.92 * a})`; ctx.fillRect(0, 0, W, H);
        const r = rng(4); for (let i = 0; i < 9; i++) { const yr = 2008 + i * 2, x = 120 + r() * 840, y = (r() * 2200 + lt * 1500) % 2200 - 140;
          ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.6); ctx.beginPath(); ctx.roundRect(-80, -60, 160, 120, 10); ctx.fill();
          ctx.fillStyle = '#e8475f'; ctx.fillRect(-80, -60, 160, 30); txt(String(yr), 0, 12, 40, INK); ctx.restore(); }
        ctx.globalAlpha = a; txt('很多年以后', 540, 860, 96, INK, '#ffffff', 14); ctx.globalAlpha = 1; } });
      L(() => { const [x, y] = headTop(girl); bubble('妈，我不喜欢吃肉。', clamp(x - 120, 300, 760), y - 60, x, y, lt - 3.4, 52, '#fff6c8', INK, 1.7); });
      L(() => { const [x, y] = proj(bowlMom, [0, 0.4, 0]); if (k < 0.5) pill('鱼肚子', x, y - 60, 36, PINK, '#fff', lt - 3.2); });
      L(() => { if (freeze) { const [x, y] = headTop(momO); pop('……', clamp(x, 200, 880), y - 20, 80, INK, lt - 3.6); } });
      break;
    }
    case 'reveal': {   // 揭晓: 每一句“不喜欢”背后; 女儿抱住妈妈
      stage.visible = true; stage.material.color.set('#ffc7a8'); setSky('#ff9fb6', '#ffe2c0'); G.uWarm.value = 0.4; G.uSoft.value = 0.08;
      put(momO, gt, -0.5, 0, 0.3, 0.55, 0.8, { age: 1, mood: 'soft', headTilt: -0.15 + 0.03 * Math.sin(gt * 1.5), headYaw: 0.2, tears: 0.6, red: 0.6, hug: 0.8 });
      put(girl, gt, 0.55, 0, 0.35, -0.6, 0.85, { mood: 'soft', headTilt: 0.18 + 0.03 * Math.sin(gt * 1.5), headYaw: -0.25, hug: 1 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 2.0 + 0.2 * Math.sin(lt * 2 + i), 0.5 + u * 3.6, 0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 2.2, 10.5]; camTgt = [0, 2.3, 0]; camera.fov = 36;
      const rows = [['不喜欢吃肉', '想把最好的留给你'], ['不喜欢打伞', '怕你淋雨'], ['不喜欢送人', '怕你看见她哭'], ['不喜欢这颜色', '舍不得穿'], ['不喜欢热闹', '怕你为难']];
      rows.forEach(([a, b], i) => L(() => {
        const age = lt - 0.2 - i * 0.6; if (age < 0) return;
        const y = 220 + i * 104, s = back(age / 0.35);
        ctx.save(); ctx.translate(540, y + 4 * Math.sin(age * 2.5)); ctx.scale(s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(-470, -42, 940, 84, 42); ctx.fill();
        txt(a, -250, 2, 38, '#9a8a96');
        const sk = clamp((age - 0.25) / 0.3); ctx.strokeStyle = '#e8475f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-370, 2); ctx.lineTo(-370 + 240 * sk, 2); ctx.stroke();
        if (age > 0.4) { txt('→', -60, 2, 40, PINK); txt(b, 200, 2, Math.max(4, 42 * back((age - 0.4) / 0.3)), '#c23f74'); }
        ctx.restore();
      }));
      break;
    }
    case 'walk': {   // 呼应: 又一个雨天, 她穿上那件羽绒服; 伞往妈妈那边歪
      outdoor.visible = true; rain.visible = true; umbrella.visible = true;
      setSky('#ffa8b8', '#ffe6c4'); hemi.color.set('#ffeedd'); sun.color.set('#ffc890'); sun.intensity = 1.9; G.uWarm.value = 0.45;
      const z = lerp(-1.4, 0.4, lt / dur);
      wets.get(girl).forEach(m => m.visible = true);
      put(girl, gt + 0.5, -0.75, 0, z, 0, 1, { walk: true, headYaw: 0.4, look: 0.7, mood: lt > 2.8 ? 'soft' : 'normal' });
      girl.arms[1].rotation.set(-0.75, 0, 0.35);
      put(momJ, gt, 0.75, 0, z + 0.1, 0, 0.92, { walk: true, age: 1, headYaw: -0.35, look: -0.6, mood: lt > 3.0 ? 'soft' : 'normal', wet: 0.5 });
      const hd = handW(girl, 1);
      umbrella.scale.setScalar(1.45); umbrella.position.copy(hd); umbrella.rotation.set(0.04 * Math.sin(gt * 3), 0, -0.4 + 0.03 * Math.sin(gt * 2));
      const can = new THREE.Vector3(0, 1.85, 0); umbrella.localToWorld(can);
      updateRain(gt, 260, { x: can.x, z: can.z, y: can.y + 0.2, r: 1.7 });
      camPos = [-0.1, 3.0, z + 12.5]; camTgt = [0.1, 2.1, z];
      L(() => { const [x, y] = proj(momJ.root, [0, 1.6, 0.3]); pill('那件羽绒服，吊牌终于剪了', clamp(x + 30, 380, 700), y + 120, 36, CORAL, '#fff', lt - 1.0); });
      L(() => { const [x, y] = headTop(girl); bubble('我不喜欢打伞~', clamp(x - 60, 260, 800), y - 60, x, y, lt - 2.8, 48, '#fff6c8', INK); });
      L(() => { const [x, y] = proj(umbrella, [1.0, 2.1, 0]); pill('这次，伞往妈妈那边歪', clamp(x, 300, 780), y - 50, 36, PINK, '#fff', lt - 0.5); });
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0'); G.uWarm.value = 0.2;
      put(momJ, gt, -0.55, 0, 0.3, 0.35, 0.68, { age: 1, mood: 'soft', headTilt: -0.12, headYaw: 0.2 * Math.sin(lt * 1.2) });
      put(girl, gt, 0.6, 0, 0.3, -0.35, 0.72, { mood: 'soft', headTilt: 0.15, wave: true });
      momJ.arms[1].rotation.set(-0.3, 0, 0.5); 
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 16) % 1; h.position.set(Math.sin(i * 2.1) * 2.0, 0.3 + u * 3.6, 0.6 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.9, 10.5]; camTgt = [0, 2.3, 0]; camera.fov = 36;
      break;
    }
  }
  bowlKid.visible = name !== 'phone'; fish.visible = name !== 'phone';
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 轻轻冲进去回弹 + 慢推 + 手持晃动 (温柔版)
  const push = 1 - 0.06 * (lt / dur) - 0.08 * (1 - back(lt / 0.5));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'old' && lt > 3.4 ? 0.04 : 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('我妈妈有很多', 0, -58, 70, INK); txt('“不喜欢”', 0, 52, 96, '#e8475f'); ctx.restore();
    if (lt > 1.4) txt('……真的吗？', 540, 790, Math.max(4, 72 * back((lt - 1.4) / 0.35)), '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(110, 390, 860, 260, 36); ctx.fill();
    txt('她说的“不喜欢”', 540, 470, 70, INK); txt('你听懂了吗？', 540, 570, 76, '#e8475f');
    ctx.globalAlpha = clamp((lt - 1.2) / 0.4);
    txt('今天，给妈妈打个电话吧', 540, 760, 60, '#ffffff', '#c23f74', 12);
    const hs = 1 + 0.12 * Math.abs(Math.sin(lt * 4));
    ctx.save(); ctx.translate(540, 880); ctx.scale(hs, hs); ctx.drawImage(heartTex.userData.canvas, -50, -50, 100, 100); ctx.restore();
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.9) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.9) / 0.9)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
