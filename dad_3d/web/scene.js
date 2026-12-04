// 《假如你能看到，爸爸为你放弃了什么？》 3D 催泪版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 导演结构: 每个“放弃”段 = 交代 → 插入镜头(手机/真相) → 反差 → 小账本记一笔 (重复母题); 多年后由“你”翻到账本, 回礼吉他.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeHuman, makeGuitar, makeTaxi, makeSneaker, makeLeatherShoe } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '爸');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, HUD数字, HUD两行, HUD标签, 字幕, 英文]
const SCENES = [
  [3.2, 'title', 0, null, '', '', ''],
  [5.0, 'lunch', 1, ['放弃：午饭', '他说：买！'], '+1 没告诉你', '第1样：午饭\n你的一双球鞋，是他一个月的午饭', 'No.1 Lunch: your ¥499 sneakers cost a month of his lunches.'],
  [5.0, 'sleep', 2, ['放弃：睡觉', '他说：爸不累'], '+1 没告诉你', '第2样：睡觉\n夜班出租开了11年，早上照样送你上学', 'No.2 Sleep: 11 years of night-shift taxi, and he still walked you to school.'],
  [5.0, 'guitar', 3, ['放弃：吉他', '他说：拿着'], '+1 没告诉你', '第3样：吉他\n跟了他20年，卖了800块给你交夏令营', 'No.3 His guitar: 20 years with him, sold for ¥800 for your summer camp.'],
  [4.8, 'shoes', 4, ['放弃：新鞋', '他说：还能穿'], '+1 没告诉你', '第4样：新鞋\n他的皮鞋穿了6年，你的鞋小了就换', 'No.4 New shoes: he wore one pair for 6 years. Yours were replaced the moment they got small.'],
  [4.2, 'never', 4, ['抱怨：0 次', '微信头像：你'], '从没说过', '他从来没抱怨过\n也从来没跟任何人说过', 'He never complained. He never told anyone.'],
  [6.0, 'found', 4, ['你发现了', '他的小账本'], '原来如此', '很多年后，你在他的抽屉里\n翻到了这个小账本', 'Years later, you found this little notebook in his drawer.'],
  [6.0, 'gift', 4, ['你还给他：', '一把吉他'], '回礼', '那年他生日，你把一把新吉他\n放进了他手里', 'On his birthday, you put a new guitar in his hands.'],
  [5.0, 'end', 0, null, '', '', ''],
  [5.0, 'bill', 0, null, '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['破防了', '我爸也是这样', '看哭了', '爸，我想你了', '保温杯那里绷不住了', '谁在切洋葱', '今晚给我爸打电话',
  '泪目', '父爱如山', '我爸从来不说', '馒头就咸菜…', '粘鞋底那里哭了', '他只会说没事', '爸爸辛苦了', '吉他…', '呜呜呜'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2394f';
const ENTRIES = [['午饭', '—— 馒头就行'], ['睡觉', '—— 夜班11年'], ['吉他', '—— 卖了800'], ['新鞋', '—— 再穿穿']];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const lamp = new THREE.PointLight('#ffcf8a', 0, 14); scene.add(lamp);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 家 (福字、挂历、沙发巾、墙上的吉他)
const plank = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
});
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
const txtTex = (w, h, draw) => canvasTex(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); });
const room = new THREE.Group(); scene.add(room);
let glassMat;
const wallGuitar = makeGuitar(); const guitarMark = new THREE.Group();
const drawer = new THREE.Group(); const cabinet = new THREE.Group();
{
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f4bfa4'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#e6a9c4'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#e6a9c4'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), glassMat); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  const fu = canvasTex(256, 256, (g) => {
    g.translate(128, 128); g.rotate(Math.PI / 4); g.fillStyle = '#e0303f'; g.fillRect(-84, -84, 168, 168); g.strokeStyle = '#f6c453'; g.lineWidth = 5; g.strokeRect(-74, -74, 148, 148);
    g.rotate(Math.PI * 3 / 4); g.fillStyle = '#f6c453'; g.font = `120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 0, 6);
  });
  const fuM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: fu, transparent: true })); fuM.position.set(-1.2, 3.4, -3.37); room.add(fuM);
  const cal = txtTex(200, 260, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 260); g.fillStyle = '#e0303f'; g.fillRect(0, 0, 200, 64);
    g.fillStyle = '#fff'; g.font = `36px ${FONT}`; g.fillText('九月', 100, 34);
    g.fillStyle = '#e0303f'; g.font = `120px ${FONT}`; g.fillText('1', 100, 150); g.fillStyle = '#888'; g.font = `28px ${FONT}`; g.fillText('开学', 100, 232);
  });
  const calM = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.72), new THREE.MeshStandardMaterial({ map: cal })); calM.rotation.y = Math.PI / 2; calM.position.set(-3.58, 2.8, -0.6); room.add(calM);
  // 沙发 + 白色沙发巾
  const sofaM = std('#7fb3a0');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#9cc8b6', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  const lace = canvasTex(256, 128, (g) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(220,200,190,0.8)';
    for (let x = 8; x < 256; x += 24) for (let y = 8; y < 128; y += 24) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
  const lc = mesh(rbox(2.4, 0.5, 0.06, 0.02), std('#ffffff', { map: lace })); lc.position.set(-1.2, 1.5, -2.77); room.add(lc);
  // 地毯
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1a6'), false, true); rug.position.set(0.3, 0.015, 0.6); room.add(rug);
  // 右墙: 挂着的吉他 / 卖掉之后留下的印子
  wallGuitar.position.set(3.68, 1.7, -1.6); wallGuitar.rotation.set(0, -Math.PI / 2, 0.12); room.add(wallGuitar);
  const mk = mesh(rbox(0.06, 2.1, 0.8, 0.25), std('#f3c9d9'), false, true); mk.position.set(3.79, 2.15, -1.6); mk.rotation.x = 0.12; guitarMark.add(mk);
  const hook = box(0.12, 0.06, 0.06, '#8a8f9a', 0.02); hook.position.set(3.72, 3.3, -1.75); guitarMark.add(hook); room.add(guitarMark);
  // 抽屉柜 + 全家福
  const cb = box(1.4, 1.0, 0.8, '#c48a5e', 0.05); cb.position.set(0, 0.5, 0); cabinet.add(cb);
  const df = box(1.2, 0.32, 0.72, '#d9a072', 0.04); df.position.set(0, 0, 0.06); drawer.add(df);
  const kn = box(0.2, 0.06, 0.06, '#f6c453', 0.02); kn.position.set(0, 0, 0.44); drawer.add(kn);
  drawer.position.set(0, 0.7, 0); cabinet.add(drawer);
  const photo = txtTex(200, 160, (g) => {
    g.fillStyle = '#fff6e8'; g.fillRect(0, 0, 200, 160); g.fillStyle = '#9fd0f0'; g.fillRect(10, 10, 180, 140);
    g.fillStyle = '#3b5a8c'; g.fillRect(60, 70, 40, 60); g.fillStyle = '#efc6a6'; g.fillRect(62, 36, 36, 34);
    g.fillStyle = '#ffcf4a'; g.fillRect(112, 96, 28, 34); g.fillStyle = '#f7d3bd'; g.fillRect(112, 70, 28, 26);
    g.fillStyle = '#2b2326'; g.fillRect(62, 32, 36, 8); g.fillRect(112, 66, 28, 7);
  });
  const pf = box(0.5, 0.42, 0.06, '#8a5a3c', 0.02); pf.position.set(-0.3, 1.22, 0); pf.rotation.x = -0.15; cabinet.add(pf);
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), new THREE.MeshStandardMaterial({ map: photo })); pp.position.set(-0.3, 1.22, 0.035); pp.rotation.x = -0.15; cabinet.add(pp);
  cabinet.position.set(2.7, 0, -2.85); room.add(cabinet);
}
const stool = new THREE.Group(); { const s = box(0.7, 0.1, 0.7, '#c94f4f', 0.03); s.position.y = 0.5; stool.add(s); for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) { const l = box(0.08, 0.5, 0.08, '#c94f4f', 0.02); l.position.set(x, 0.25, z); stool.add(l); } }
stool.traverse(o => { if (o.isMesh) o.castShadow = true; }); room.add(stool);

// ------------------------------------------------------------------ 户外: 工地 / 夜里的街 / 校门口
const outdoor = new THREE.Group(); scene.add(outdoor);
const groundMat = std('#c9a47a'); const ground = mesh(new THREE.PlaneGeometry(80, 80), groundMat, false, true); ground.rotation.x = -Math.PI / 2; outdoor.add(ground);
const winTex = canvasTex(64, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#ffe9a8'; for (let y = 8; y < 128; y += 20) for (let x = 8; x < 64; x += 20) if ((x * 7 + y * 3) % 5 > 1) g.fillRect(x, y, 10, 12); });
const cityMats = [];
{
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'], r = rng(21);
  for (let i = 0; i < 14; i++) {
    const h = 3 + r() * 6, m = std(cols[i % 5], { emissive: new THREE.Color('#ffffff'), emissiveMap: winTex, emissiveIntensity: 0 }); cityMats.push(m);
    const b = mesh(rbox(2.2, h, 2.2, 0.1), m); b.position.set(-16 + i * 2.6, h / 2, -12 - r() * 3); outdoor.add(b);
  }
}
const site = new THREE.Group(); outdoor.add(site);
{
  const bricks = std('#c8634a');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const b = box(0.5, 0.22, 0.26, bricks, 0.03); b.position.set(0.2 + (j % 2) * 0.52, 0.11 + i * 0.24, -0.1 + (j >> 1) * 0.28); site.add(b); }
  const concrete = std('#b8b4b0');
  for (let f = 0; f < 4; f++) { const s = box(6, 0.18, 3, concrete, 0.04); s.position.set(-0.5, 0.1 + f * 1.6, -5.5); site.add(s); }
  for (let x = -3.2; x <= 2.4; x += 1.4) { const c = box(0.25, 4.9, 0.25, concrete, 0.03); c.position.set(x, 2.45, -4.3); site.add(c); }
  const pole = std('#8a8f9a');
  for (let x = -3.6; x <= 2.8; x += 1.6) { const p = box(0.07, 5.5, 0.07, pole, 0.02); p.position.set(x, 2.75, -3.6); site.add(p); }
  for (let y = 1; y < 5.5; y += 1.2) { const p = box(6.6, 0.06, 0.06, pole, 0.02); p.position.set(-0.4, y, -3.6); site.add(p); }
  const net = mesh(new THREE.PlaneGeometry(3.2, 3.0), new THREE.MeshStandardMaterial({ color: '#4fa86a', transparent: true, opacity: 0.6, side: THREE.DoubleSide })); net.position.set(1.2, 3.4, -3.55); site.add(net);
}
const street = new THREE.Group(); outdoor.add(street);
const streetLight = new THREE.PointLight('#ffd08a', 0, 12);
{
  const road = mesh(new THREE.PlaneGeometry(80, 4.6), std('#3e3b48'), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -0.8); street.add(road);
  for (let x = -20; x < 20; x += 2.4) { const d = mesh(new THREE.PlaneGeometry(1.2, 0.12), std('#f4f0e0'), false, true); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, -0.8); street.add(d); }
  const curb = box(80, 0.15, 0.3, '#9a96a6', 0.02); curb.position.set(0, 0.07, 1.6); street.add(curb);
  const pole = box(0.12, 4.0, 0.12, '#5a5866', 0.03); pole.position.set(-2.4, 2.0, 1.9); street.add(pole);
  const arm = box(1.0, 0.1, 0.12, '#5a5866', 0.03); arm.position.set(-2.0, 4.0, 1.9); street.add(arm);
  const bulb = box(0.4, 0.12, 0.3, new THREE.MeshStandardMaterial({ color: '#fff3c8', emissive: '#ffd590', emissiveIntensity: 3 }), 0.04); bulb.position.set(-1.6, 3.93, 1.9); street.add(bulb);
  streetLight.position.set(-1.6, 3.6, 1.9); streetLight.castShadow = false; street.add(streetLight);
}
const taxi = makeTaxi(); taxi.position.set(0.8, 0, -0.7); street.add(taxi);
const school = new THREE.Group(); outdoor.add(school);
{
  for (const x of [-2.4, 2.4]) { const p = box(0.7, 3.0, 0.7, '#f2f0ea', 0.06); p.position.set(x, 1.5, -2.6); school.add(p); }
  const sign = txtTex(512, 96, (g) => { g.fillStyle = '#e0303f'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#f6d36a'; g.font = `62px ${FONT}`; g.fillText('阳 光 小 学', 256, 52); });
  const beam = mesh(rbox(5.6, 0.6, 0.5, 0.06), std('#ffffff', { map: sign })); beam.position.set(0, 3.1, -2.6); school.add(beam);
  for (let x = -9; x <= 9; x += 0.5) if (Math.abs(x) > 2.9) { const f = box(0.06, 1.3, 0.06, '#5b8fe0', 0.02); f.position.set(x, 0.65, -2.6); school.add(f); }
  for (const s of [-1, 1]) { const rl = box(6.4, 0.08, 0.08, '#5b8fe0', 0.02); rl.position.set(s * 6.1, 1.2, -2.6); school.add(rl); }
  const bld = box(8, 3.2, 2, '#f6d9a8', 0.08); bld.position.set(0, 1.6, -7); school.add(bld);
  for (let i = 0; i < 6; i++) { const w = box(0.7, 0.6, 0.05, '#9cc8f0', 0.03); w.position.set(-3 + i * 1.2, 2.2, -5.98); school.add(w); }
  const fp = box(0.08, 4.6, 0.08, '#d8d8de', 0.02); fp.position.set(-4.2, 2.3, -4.2); school.add(fp);
  const flag = mesh(new THREE.PlaneGeometry(0.9, 0.6, 8, 1), new THREE.MeshStandardMaterial({ color: '#e0303f', side: THREE.DoubleSide })); flag.position.set(-3.73, 4.3, -4.2); flag.name = 'flag'; school.add(flag);
  for (const [x, z] of [[-6, -1.8], [5.5, -1.6], [7.5, -3]]) { const tr = box(0.25, 1.4, 0.25, '#8a5a3c', 0.04); tr.position.set(x, 0.7, z); school.add(tr); const cr = box(1.4, 1.3, 1.4, '#6cc27a', 0.3); cr.position.set(x, 2.0, z); school.add(cr); }
}
const flagMesh = school.getObjectByName('flag'); const flagBase = flagMesh.geometry.attributes.position.array.slice();
outdoor.traverse(o => { if (o.isMesh && o !== ground) o.castShadow = true; });

// ------------------------------------------------------------------ 小道具
const mantouMat = std('#fbf6ea');
const mantou = () => mesh(rbox(0.26, 0.2, 0.26, 0.1), mantouMat);
const handMantou = mantou();
const lunchbox = new THREE.Group(); { const b = box(0.6, 0.14, 0.4, '#c9ccd3', 0.04); lunchbox.add(b); const p = box(0.5, 0.03, 0.3, '#4f7a3a', 0.02); p.position.y = 0.06; lunchbox.add(p); const m = mantou(); m.position.set(0.15, 0.15, 0); lunchbox.add(m); }
scene.add(lunchbox);
const thermos = new THREE.Group(); { const b = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 16), std('#4a6fb0', { metalness: 0.4, roughness: 0.4 })); thermos.add(b); const c = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 16), std('#d9dbe2')); c.position.y = 0.22; thermos.add(c); }
const money = new THREE.Group(); for (let i = 0; i < 8; i++) { const n = box(0.46, 0.012, 0.22, i % 2 ? '#e8616b' : '#ef7b84', 0.004); n.position.set((i % 3) * 0.01, i * 0.014, 0); n.rotation.y = (i - 4) * 0.03; money.add(n); }
scene.add(money);
const heldGuitar = makeGuitar(); scene.add(heldGuitar);
const giftGuitar = makeGuitar('#8a3b2a', '#d99a5c'); scene.add(giftGuitar);
const bow = new THREE.Group(); { const m = std('#e8384f'); for (const s of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.14, 0.26, 4), m); w.rotation.z = s * Math.PI / 2; w.position.x = s * 0.13; bow.add(w); } const k = box(0.1, 0.1, 0.1, m, 0.03); bow.add(k); const rb = box(0.04, 0.9, 0.17, m, 0.01); rb.position.y = -0.4; bow.add(rb); }
bow.position.set(0, 0.55, 0.1); giftGuitar.add(bow);
const oldShoe = makeLeatherShoe(), oldShoe2 = makeLeatherShoe(); scene.add(oldShoe.root, oldShoe2.root);
const glue = new THREE.Group(); { const t = box(0.08, 0.3, 0.08, '#f2f2f2', 0.02); glue.add(t); const c = box(0.05, 0.08, 0.05, '#e2394f', 0.01); c.position.y = 0.19; glue.add(c); } scene.add(glue);
const kidShoes = [makeSneaker('#ffffff', '#3d7fe0'), makeSneaker('#ffffff', '#3d7fe0')]; kidShoes.forEach(s => scene.add(s));
const smallBook = box(0.55, 0.06, 0.75, '#c9533f', 0.03); scene.add(smallBook);

// ------------------------------------------------------------------ 小账本特写台
const DESK = new THREE.Vector3(40, 0, 0);
const desk = new THREE.Group(); desk.position.copy(DESK); scene.add(desk);
const pageL = canvasTex(512, 700, () => {}), pageR = canvasTex(512, 700, () => {});
const pen = new THREE.Group(), hand = new THREE.Group();
const sleeveMat = std('#3b5a8c');
{
  const top = mesh(new THREE.PlaneGeometry(8, 8), std('#ffffff', { map: plank }), false, true); top.rotation.x = -Math.PI / 2; desk.add(top);
  const cover = box(2.3, 0.04, 1.52, '#c9533f', 0.02); cover.position.y = 0.02; desk.add(cover);
  for (const [tex, x, rz] of [[pageL, -0.55, -0.035], [pageR, 0.55, 0.035]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.44), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    p.rotation.set(-Math.PI / 2, rz, 0); p.position.set(x, 0.07, 0); p.receiveShadow = true; desk.add(p);
  }
  const body = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 12), std('#3a3a48')); body.position.y = 0.5; pen.add(body);
  const tip = mesh(new THREE.ConeGeometry(0.035, 0.09, 12), std('#c9a24a')); tip.rotation.x = Math.PI; tip.position.y = 0.04; pen.add(tip);
  pen.rotation.set(0.35, 0, -0.45); desk.add(pen);
  const hb = box(0.34, 0.16, 0.42, '#efc6a6', 0.08); hand.add(hb); const sl = box(0.42, 0.24, 0.42, sleeveMat, 0.1); sl.position.set(0.25, 0.06, 0.32); hand.add(sl); desk.add(hand);
  const dl = new THREE.PointLight('#ffd9a8', 6, 8); dl.position.set(1.2, 2.6, -1.0); desk.add(dl);
  desk.traverse(o => { if (o.isMesh && o !== top) o.castShadow = true; });
}
function drawPages(n, cur = -1, prog = 0, final = 0, blot = 0) {
  let g = pageL.userData.g;
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 700);
  g.strokeStyle = 'rgba(120,160,220,0.35)'; g.lineWidth = 2; for (let y = 150; y < 700; y += 64) { g.beginPath(); g.moveTo(30, y); g.lineTo(490, y); g.stroke(); }
  g.fillStyle = '#c9533f'; g.font = `66px ${FONT}`; g.textAlign = 'center'; g.fillText('小账本', 256, 110);
  // 孩子的蜡笔画: 爸爸牵着我
  g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#3b5a8c'; g.beginPath(); g.arc(196, 270, 34, 0, 7); g.moveTo(196, 304); g.lineTo(196, 410); g.moveTo(196, 410); g.lineTo(166, 480); g.moveTo(196, 410); g.lineTo(226, 480); g.moveTo(150, 340); g.lineTo(256, 360); g.stroke();
  g.strokeStyle = '#f0a020'; g.beginPath(); g.arc(306, 330, 24, 0, 7); g.moveTo(306, 354); g.lineTo(306, 420); g.lineTo(286, 470); g.moveTo(306, 420); g.lineTo(326, 470); g.moveTo(256, 360); g.lineTo(340, 380); g.stroke();
  g.fillStyle = '#e8588a'; g.font = `44px ${FONT}`; g.fillText('爸爸', 196, 210); g.fillText('我', 306, 280);
  g.fillStyle = '#7a6a80'; g.font = `34px ${FONT}`; g.fillText('2008', 256, 580);
  pageL.needsUpdate = true;
  g = pageR.userData.g;
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 700);
  g.strokeStyle = 'rgba(120,160,220,0.35)'; g.lineWidth = 2; for (let y = 150; y < 700; y += 64) { g.beginPath(); g.moveTo(30, y); g.lineTo(490, y); g.stroke(); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let tipPos = [256, 300];
  const hw = (s, x, y, size, col, nShow, seed) => {
    const r = rng(seed); g.font = `${size}px ${FONT}`; g.fillStyle = col;
    for (let k = 0; k < Math.min(nShow, s.length); k++) {
      const c = s[k], w = g.measureText(c).width;
      g.save(); g.translate(x + w / 2, y + (r() - 0.5) * 6); g.rotate((r() - 0.5) * 0.14); g.fillText(c, -w / 2, 0); g.restore();
      x += w + 1;
    }
    return x;
  };
  ENTRIES.forEach(([item, note], i) => {
    if (i > n - 1 && i !== cur) return;
    const y = 128 + i * 118, p = i === cur ? prog : 1;
    const s = item + ' ' + note, nShow = Math.floor(clamp(p / 0.75) * s.length + 0.0001);
    g.font = `52px ${FONT}`; const iw = g.measureText(item).width;
    const x1 = hw(s, 40, y, 50, '#2b3570', nShow, 7 + i);
    tipPos = [x1, y - 10];
    const sp = clamp((p - 0.78) / 0.2);
    if (sp > 0) { g.strokeStyle = '#2b3570'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(34, y - 18); g.lineTo(34 + (iw + 14) * sp, y - 22); g.stroke(); tipPos = [34 + (iw + 14) * sp, y - 22]; }
  });
  if (final > 0) { g.globalAlpha = final; hw('孩子喜欢就好。', 60, 128 + 4 * 118 + 30, 54, '#c9533f', 99, 99); g.globalAlpha = 1; }
  if (blot > 0) {   // 眼泪滴在纸上晕开
    g.fillStyle = `rgba(110,150,210,${0.28 * blot})`; g.beginPath(); g.ellipse(330, 560, 30 * blot + 6, 24 * blot + 5, 0.3, 0, 7); g.fill();
  }
  pageR.needsUpdate = true;
  return tipPos;
}
const pageToDesk = ([cx, cy]) => new THREE.Vector3(0.01 + cx / 512 * 1.08, 0.08, -0.72 + cy / 700 * 1.44);

// ------------------------------------------------------------------ 高潮: 环绕的四样东西
const orbit = new THREE.Group(); scene.add(orbit);
const orbitItems = [];
{
  const m = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = mesh(rbox(0.4, 0.3, 0.4, 0.14), mantouMat); b.position.set((i - 1) * 0.3, i === 1 ? 0.2 : 0, 0); m.add(b); }
  const tx = makeTaxi(); tx.scale.setScalar(0.32); tx.children.forEach(c => c.position.y -= 0.9);
  const gt = makeGuitar(); gt.scale.setScalar(0.7);
  const sh = makeLeatherShoe().root; sh.scale.setScalar(1.6); sh.rotation.x = 0.4;
  for (const it of [m, tx, gt, sh]) { orbit.add(it); orbitItems.push(it); }
  orbit.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const dad = makeHuman('dad'); scene.add(dad.root);
const kid = makeHuman('kid'); kid.root.scale.setScalar(0.62); scene.add(kid.root);
const son = makeHuman('son'); scene.add(son.root);
const phone = box(0.22, 0.4, 0.05, '#2a2232', 0.03); phone.position.set(0, -0.85, 0.08); kid.arms[1].add(phone);
thermos.position.set(0, -0.86, 0.1); dad.arms[1].add(thermos);
handMantou.position.set(0, -0.86, 0.12); dad.arms[1].add(handMantou);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ffb3c8', 1.1, 11, -0.35); scene.add(petals);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 3), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, age, size = 50, tailX = 0) {
  if (age < 0) return;
  const k = back(age / 0.3); y += 5 * Math.sin(age * 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.3, h = size * 1.8;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(tailX - 22, h / 2 - 2); ctx.lineTo(tailX + 10, h / 2 + 46); ctx.lineTo(tailX + 26, h / 2 - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(tailX - 18, h / 2 - 9, 42, 12);
  txt(s, 0, 2, size, INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function bowlIcon(x, y, s, crossed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#f6c453'; ctx.fillRect(-22, -4, 44, 6);
  ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(14, -26); ctx.moveTo(2, -4); ctx.lineTo(20, -24); ctx.stroke();
  if (crossed > 0) { ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.lineCap = 'round'; const c = clamp(crossed);
    ctx.beginPath(); ctx.moveTo(-24, -24); ctx.lineTo(-24 + 48 * c, -24 + 48 * c); ctx.moveTo(24, -24); ctx.lineTo(24 - 48 * c, -24 + 48 * c); ctx.stroke(); }
  ctx.restore();
}
function phoneInsert(kind, age) {
  ctx.fillStyle = `rgba(40,22,38,${0.55 * smooth(age / 0.25)})`; ctx.fillRect(0, 0, W, H);
  const k = back(age / 0.4), cx = 540 + 8 * Math.sin(age * 1.7), cy = 880 + (1 - k) * 900 + 6 * Math.sin(age * 2.3);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.02 * Math.sin(age * 1.3));
  ctx.fillStyle = '#231b2a'; ctx.beginPath(); ctx.roundRect(-330, -560, 660, 1120, 80); ctx.fill();
  ctx.fillStyle = '#fff7f3'; ctx.beginPath(); ctx.roundRect(-300, -530, 600, 1060, 60); ctx.fill();
  ctx.fillStyle = '#231b2a'; ctx.beginPath(); ctx.roundRect(-70, -515, 140, 30, 15); ctx.fill();
  if (kind === 'shoe') {
    ctx.fillStyle = '#ff7a45'; ctx.fillRect(-300, -470, 600, 90); txt('运动鞋 · 新款', 0, -425, 42, '#fff');
    ctx.fillStyle = '#e3efff'; ctx.beginPath(); ctx.roundRect(-240, -350, 480, 380, 30); ctx.fill();
    ctx.save(); ctx.translate(0, -150);   // 球鞋插画
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-170, -40, 300, 110, 50); ctx.fill(); ctx.beginPath(); ctx.roundRect(-170, -110, 150, 120, 40); ctx.fill();
    ctx.fillStyle = '#3d7fe0'; ctx.beginPath(); ctx.moveTo(-120, 20); ctx.quadraticCurveTo(0, -60, 110, 10); ctx.lineTo(90, 30); ctx.quadraticCurveTo(0, -30, -110, 40); ctx.fill();
    ctx.fillStyle = '#d0d6e0'; ctx.fillRect(-175, 60, 315, 22); ctx.restore();
    txt('男童 篮球鞋', 0, 100, 44, INK); txt('¥499', 0, 200, 96, RED);
    ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.roundRect(-220, 320, 440, 110, 55); ctx.fill(); txt('立即购买', 0, 376, 50, '#fff');
  } else {
    ctx.fillStyle = '#f6c453'; ctx.fillRect(-300, -470, 600, 90); txt('二手闲置', 0, -425, 42, INK);
    ctx.fillStyle = '#fff1dc'; ctx.beginPath(); ctx.roundRect(-240, -350, 480, 380, 30); ctx.fill();
    ctx.save(); ctx.translate(0, -160); ctx.rotate(-0.5);   // 吉他插画
    ctx.fillStyle = '#b5652f'; ctx.beginPath(); ctx.ellipse(0, 60, 80, 70, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -30, 62, 54, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2218'; ctx.beginPath(); ctx.arc(0, 10, 22, 0, 7); ctx.fill(); ctx.fillStyle = '#7a4426'; ctx.fillRect(-10, -200, 20, 150); ctx.fillStyle = '#3a2218'; ctx.fillRect(-16, -236, 32, 40); ctx.restore();
    txt('木吉他 · 跟了我20年', 0, 100, 42, INK); txt('¥800', 0, 200, 96, '#ff7a45');
    const done = age > 0.75;
    ctx.fillStyle = '#e9e1ee'; ctx.beginPath(); ctx.roundRect(-220, 320, 440, 110, 55); ctx.fill(); txt('确认卖出', 0, 376, 50, INK);
    if (age > 0.5) { const a = clamp((age - 0.5) / 0.3); ctx.strokeStyle = `rgba(66,38,63,${1 - a})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(40, 376, 30 + 80 * a, 0, 7); ctx.stroke(); }
    if (done) {
      const s = 1 + 1.5 * (1 - back((age - 0.75) / 0.25));
      ctx.save(); ctx.translate(90, -120); ctx.rotate(-0.35); ctx.scale(s, s);
      ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(-170, -70, 340, 140, 20); ctx.stroke();
      txt('已卖出', 0, 4, 84, RED); ctx.restore();
    }
  }
  ctx.restore();
}
function drawHUD(sc, lt, hidden) {
  const [, name, n, lines, tag] = sc;
  if (!lines || hidden) return;
  const x = 34, y = 520;
  txt('爸爸偷偷放弃的', x, y, 44, '#fff', INK, 8, 'left');
  txt('WHAT DAD GAVE UP', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 110 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(n), x, y + 116, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(n)).width;
  txt('样', x + w + 12, y + 134, 48, '#fff', INK, 8, 'left');
  lines.forEach((l, i) => txt(l, x, y + 196 + i * 44, 34, '#fff', INK, 7, 'left'));
  const warm = name === 'found' || name === 'gift';
  ctx.font = `30px ${FONT}`; const pw = ctx.measureText(tag).width + 48;
  ctx.fillStyle = warm ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 290, pw, 50, 25); ctx.fill();
  txt(tag, x + pw / 2, y + 316, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.15; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.25) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.never] - 0.3, end = STARTS[IDX.found] + 0.4;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.4) * (1 - clamp((gt - end + 0.6) / 0.6)), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 280 + r() * 160, y = 120 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 镜头系统
function pickShot(lt, shots) {
  let k = 0; while (k < shots.length - 1 && lt >= shots[k + 1][0]) k++;
  const [a, b, o] = shots[k]; const u = smooth(clamp((lt - a) / (b - a)));
  const L3 = (x, y) => y ? x.map((v, j) => lerp(v, y[j], u)) : x;
  return { k, age: lt - a, u, p: L3(o.p, o.p2), t: L3(o.t, o.t2), fov: o.fov2 ? lerp(o.fov, o.fov2, u) : (o.fov || 40), hand: o.hand ?? 1, insert: o.insert };
}
const D = (x, y, z) => [DESK.x + x, DESK.y + y, DESK.z + z];
const NOTE_SHOT = (a, b) => [a, b, { p: D(0.6, 3.4, 1.7), p2: D(0.58, 3.0, 1.45), t: D(0.5, 0, 0.0), t2: D(0.5, 0, -0.02), fov: 34, hand: 0.15, insert: 'note' }];
function noteWrite(i, age) {
  const prog = clamp((age - 0.1) / 0.75);
  const tip = pageToDesk(drawPages(i, i, prog));
  pen.visible = hand.visible = true; sleeveMat.color.set('#3b5a8c');
  pen.position.copy(tip).add(new THREE.Vector3(0, 0.02 * Math.abs(Math.sin(age * 30)), 0));
  hand.position.copy(tip).add(new THREE.Vector3(0.42, 0.62, 0.26)); hand.rotation.set(0.3, 0.4, -0.5); hand.scale.setScalar(0.7);
}
// 爸爸抱吉他: 吉他挂在身前, 琴颈朝他左手边
function holdGuitar(g, who, t) {
  g.visible = true; g.position.set(0.05, 1.28, 0.36); g.rotation.set(0.15, 0, -1.15);
  who.root.add(g);
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);

function setup(name, lt, dur, gt) {
  room.visible = true; outdoor.visible = false; stage.visible = false; orbit.visible = false;
  site.visible = street.visible = school.visible = false;
  for (const o of [dad.root, kid.root, son.root, lunchbox, money, heldGuitar, giftGuitar, oldShoe.root, oldShoe2.root, glue, ...kidShoes, smallBook, stool, pen, hand]) o.visible = false;
  phone.visible = thermos.visible = handMantou.visible = false;
  wallGuitar.visible = true; guitarMark.visible = false; drawer.position.z = 0;
  hearts.forEach(h => h.visible = false);
  for (const p of [dad, kid, son]) { p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); }
  scene.add(heldGuitar); scene.add(giftGuitar);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0'); sun.position.set(4, 9, 6);
  lamp.intensity = 0; streetLight.intensity = 0; glassMat.color.set('#ffffff'); bloom.strength = 0.18;
  cityMats.forEach(m => m.emissiveIntensity = 0);
  setSky('#79b6f0', '#cfe6fb');
  drawPages(4, -1, 0, 0);
  let S;
  switch (name) {
    case 'title': {   // 骑在爸爸脖子上
      dad.root.position.set(0, 0, 0.3); dad.update(lt, { armL: [0, -2.7], armR: [0, 2.7], headPitch: -0.05, headYaw: 0.1 * Math.sin(lt * 1.5) });
      kid.root.position.set(0, 1.75 + 0.04 * Math.abs(Math.sin(lt * 4)), -0.15); kid.update(lt, { keepPos: true, straddle: true, armL: [-1.7, 0.25], armR: [-1.7, -0.25], headPitch: 0.1 });
      S = pickShot(lt, [[0, 3.2, { p: [0, 2.6, 14], p2: [0, 2.5, 12.6], t: [0, 2.6, 0], fov: 30 }]]);
      break;
    }
    case 'lunch': {
      S = pickShot(lt, [
        [0, 1.4, { p: [-0.3, 1.3, 7.2], p2: [-0.2, 1.35, 6.2], t: [0.2, 1.6, 0], fov: 44 }],                       // 低机位: 孩子举着手机
        [1.4, 2.9, { p: [0.9, 3.0, 2.6], t: [0.9, 2.5, -0.4], fov: 36, insert: 'phone' }],                           // 插入: 球鞋 → 心算
        [2.9, 3.9, { p: [-4.6, 2.2, 9.6], p2: [-4.2, 2.1, 8.8], t: [0.0, 1.5, 0], fov: 34, hand: 0.4 }],            // 工地: 一个人啃馒头 (留白)
        NOTE_SHOT(3.9, 5.0),
      ]);
      if (S.k < 2) {
        dad.root.position.set(1.0, 0, -0.4); dad.root.rotation.y = -0.45; dad.update(lt, { headPitch: 0.3, headYaw: -0.2, look: -0.6 });
        kid.root.position.set(-0.6, 0, 0.6); kid.root.rotation.y = 0.6; kid.update(lt, { armR: [-2.3, 0.1], headPitch: -0.25, talk: S.k === 0 && S.age > 0.3 && S.age < 1.0 });
        phone.visible = true;
        if (S.k === 0) L(() => { const [x, y] = proj(kid.root, [0, 4.6, 0]); bubble('爸，我想要这双！', clamp(x, 330, 750), y - 80, S.age - 0.25, 50, -40); });
      } else if (S.k === 2) {
        room.visible = false; outdoor.visible = true; site.visible = true; groundMat.color.set('#c9a47a');
        setSky('#7fb8ee', '#f3e2c8'); sun.position.set(-3, 9, 5);
        dad.root.position.set(0.7, -0.17, 0.25); dad.root.rotation.y = 0.15;
        dad.update(lt, { keepPos: true, sit: true, hat: true, armR: [-2.0 + 0.25 * Math.sin(lt * 3), 0.35], armL: [-0.9, -0.1], headPitch: 0.1, look: 0 });
        handMantou.visible = true;
        lunchbox.visible = true; lunchbox.position.set(0.7, 0.77, 0.9);
        L(() => pill('他的午饭：馒头就咸菜', 540, 1250, 44, '#7a6a80', '#fff', S.age - 0.25));
      }
      if (S.insert === 'phone') L(() => {
        phoneInsert('shoe', S.age);
        if (S.age > 0.55) {   // 心算: ¥499 ≈ 一个月的午饭
          const a = S.age - 0.55;
          ctx.save(); ctx.globalAlpha = smooth(a / 0.15);
          ctx.fillStyle = 'rgba(255,255,255,0.97)'; ctx.beginPath(); ctx.roundRect(90, 960, 900, 400, 40); ctx.fill();
          txt('¥499 ≈ 他一个月的午饭', 540, 1020, 50, INK); txt('每天十六块 × 30 天', 540, 1076, 32, '#7a6a80');
          for (let j = 0; j < 30; j++) bowlIcon(150 + (j % 10) * 87, 1150 + Math.floor(j / 10) * 70, 0.9 * back(clamp((a - j * 0.012) / 0.2)), clamp((a - 0.35 - j * 0.012) / 0.15));
          ctx.restore();
        }
        bubble('买！喜欢就买', 540, 250, S.age - 1.0, 60, 0);
      });
      if (S.insert === 'note') noteWrite(0, S.age);
      break;
    }
    case 'sleep': {
      S = pickShot(lt, [
        [0, 2.0, { p: [-1.0, 1.8, 7.8], p2: [-0.7, 1.7, 6.6], t: [-0.2, 1.4, -0.4], fov: 42, hand: 0.6 }],         // 凌晨: 出租车旁, 保温杯, 哈欠
        [2.0, 3.8, { p: [0.6, 2.1, 7.6], p2: [0.4, 2.0, 6.8], t: [-0.4, 1.6, -0.5], fov: 42 }],                     // 早上: 校门口挥手
        NOTE_SHOT(3.8, 5.0),
      ]);
      room.visible = false;
      if (S.k === 0) {
        outdoor.visible = street.visible = true; groundMat.color.set('#4a4658');
        hemi.color.set('#7e8fd8'); hemi.groundColor.set('#3a3050'); hemi.intensity = 0.7; sun.intensity = 0.25; sun.color.set('#9fb4ff');
        streetLight.intensity = 9; cityMats.forEach(m => m.emissiveIntensity = 0.9); setSky('#141a40', '#2e3370'); bloom.strength = 0.35;
        dad.root.position.set(-1.3, 0, 0.6); dad.root.rotation.y = 0.35;
        const yawn = S.age > 0.5 && S.age < 1.3;
        dad.update(lt, { tired: true, yawn, armR: [-1.0 - (yawn ? 0 : 0.4 * smooth(clamp((S.age - 1.3) / 0.3))), 0.15], armL: yawn ? [0, -2.4] : null, headPitch: yawn ? -0.25 : 0.05 });
        thermos.visible = true;
        L(() => pill('凌晨 3:00', 800, 400, 50, SKY, '#fff', S.age - 0.2));
        L(() => pill('夜班出租 · 第11年', 540, 1250, 42, '#5a4a7a', '#fff', S.age - 0.8));
      } else if (S.k === 1) {
        outdoor.visible = school.visible = true; groundMat.color.set('#cfc4b6');
        hemi.color.set('#ffe8d6'); sun.color.set('#ffd9b0'); sun.position.set(6, 6, 6); setSky('#86c3f2', '#ffe3c8');
        const a = S.age, run = smooth(clamp(a / 1.4));
        kid.root.position.set(lerp(0.4, 0.8, run), 0, lerp(0.8, -2.4, run)); kid.root.rotation.y = Math.PI + 0.3;
        kid.update(gt, { pack: true, walk: 1.4, wave: a > 0.5 && a < 1.3, headYaw: a > 0.5 && a < 1.3 ? 1.2 : 0 });
        kid.root.position.y = 0.08 * Math.abs(Math.sin(gt * 8));
        dad.root.position.set(-1.1, 0, 1.0); dad.root.rotation.y = -0.15;
        dad.update(lt, { tired: true, wave: true, headYaw: -0.2 });
        const pa = flagMesh.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = flagBase[i * 3]; pa.array[i * 3 + 2] = 0.08 * Math.sin(gt * 6 + x * 6) * (x + 0.45); } pa.needsUpdate = true;
        L(() => pill('早上 7:30', 800, 400, 50, '#f0a020', '#fff', S.age - 0.15));
        L(() => { const [x, y] = proj(dad.root, [0, 3.4, 0]); bubble('快进去吧，爸不累', clamp(x + 60, 330, 750), y - 110, S.age - 0.6, 50, -60); });
      }
      if (S.insert === 'note') noteWrite(1, S.age);
      break;
    }
    case 'guitar': {
      lamp.position.set(-1.0, 3.0, 1.2); hemi.color.set('#ffe0c8'); hemi.intensity = 1.25; sun.color.set('#ffc49a'); sun.intensity = 1.8; sun.position.set(3, 4, 4);
      glassMat.color.set('#ffb98a'); setSky('#f2a46a', '#ffd9a8');
      S = pickShot(lt, [
        [0, 1.6, { p: [-1.4, 2.0, 5.4], p2: [-1.1, 2.0, 4.5], t: [0.9, 1.5, -0.4], fov: 40, hand: 0.4 }],          // 傍晚: 最后弹一次
        [1.6, 2.8, { p: [0.9, 2.6, 2.6], t: [0.9, 2.0, -0.4], fov: 36, insert: 'phone' }],                           // 插入: 卖掉
        [2.8, 3.9, { p: [-2.6, 2.3, 5.6], p2: [-2.3, 2.3, 5.0], t: [1.0, 1.6, -1.0], fov: 40 }],                     // 把钱给你, 墙上只剩印子
        NOTE_SHOT(3.9, 5.0),
      ]);
      if (S.k < 2) {
        wallGuitar.visible = false; guitarMark.visible = true;
        stool.visible = true; stool.position.set(1.0, 0, -0.4);
        dad.root.position.set(1.0, -0.33, -0.4); dad.root.rotation.y = -0.3;
        dad.update(lt, { keepPos: true, sit: true, closed: true, strum: true, armL: [-0.75, -0.2], armR: [-1.0, 0.55], headPitch: 0.15, headTilt: 0.12 });
        holdGuitar(heldGuitar, dad, lt);
        L(() => pill('跟了他20年的吉他', 540, 1250, 44, '#c9533f', '#fff', S.age - 0.3));
        L(() => { const [x, y] = proj(dad.root, [0.6, 3.6, 0]); txt('♪', x + 40 * Math.sin(lt * 2), y - 60 * (lt % 1), 64, '#ffffff', INK, 6); txt('♫', x - 120, y - 40 - 50 * ((lt + 0.5) % 1), 56, '#ffe14a', INK, 6); });
      } else if (S.k === 2) {
        wallGuitar.visible = false; guitarMark.visible = true;
        dad.root.position.set(0.5, 0, -0.5); dad.root.rotation.y = -0.6; dad.update(lt, { armR: [-1.2, -0.1], headPitch: 0.3, headYaw: -0.1 });
        money.visible = true; money.position.set(0.55, 1.08, 0.35);
        kid.root.position.set(-0.75, 0.25 * Math.abs(Math.sin(lt * 6)), 0.55); kid.root.rotation.y = 0.75;
        kid.update(lt, { keepPos: true, armL: [0, -2.6], armR: [0, 2.6], headPitch: -0.3 });
        L(() => { const [x, y] = proj(dad.root, [0, 3.4, 0]); bubble('夏令营的钱，拿着', clamp(x, 330, 750), y - 120, S.age - 0.15, 50, 40); });
        L(() => { const [x, y] = proj(guitarMark, [3.78, 2.2, -1.6]); if (S.age > 0.6) pop('……', x - 60, y, 60, LAV, S.age - 0.6); });
      }
      if (S.insert === 'phone') L(() => phoneInsert('sell', S.age));
      if (S.insert === 'note') noteWrite(2, S.age);
      break;
    }
    case 'shoes': {
      hemi.color.set('#ffe8d8'); sun.position.set(-3, 6, 6);
      S = pickShot(lt, [
        [0, 1.8, { p: [1.2, 1.25, 2.9], p2: [1.0, 1.2, 2.4], t: [0.0, 0.95, 0.3], fov: 40, hand: 0.5 }],          // 近景: 蹲着粘鞋底
        [1.8, 3.4, { p: [-0.8, 2.6, 5.9], p2: [0.0, 2.5, 5.6], t: [-0.15, 0.15, 1.5], t2: [-0.05, 0.15, 1.5], fov: 34, hand: 0.3 }], // 地面滑轨: 两双鞋
        NOTE_SHOT(3.4, 4.8),
      ]);
      if (S.k === 0) {
        stool.visible = true; stool.position.set(0, 0, -0.3);
        dad.root.position.set(0, -0.33, -0.3); dad.update(lt, { keepPos: true, sit: true, armL: [-1.0, 0.25], armR: [-1.0, -0.25], headPitch: 0.5, look: 0, sad: false });
        oldShoe.root.visible = true; oldShoe.root.position.set(0, 0.95, 0.55); oldShoe.root.rotation.set(-0.5, 0.3, 0);
        oldShoe.sole.rotation.x = 0.35 * (1 - smooth(clamp((S.age - 0.4) / 1.0)));
        glue.visible = true; glue.position.set(0.3, 1.15, 0.75); glue.rotation.z = -0.9;
        L(() => pill('这双皮鞋，穿了6年', 540, 1250, 44, '#6b4a35', '#fff', S.age - 0.3));
        L(() => pop('开胶了，粘粘还能穿', 560, 420, 48, INK, S.age - 0.9));
      } else if (S.k === 1) {
        oldShoe.root.visible = oldShoe2.root.visible = true; oldShoe.sole.rotation.x = 0.05; oldShoe2.sole.rotation.x = 0;
        oldShoe.root.position.set(-0.75, 0, 1.5); oldShoe.root.rotation.set(0, 0.1, 0); oldShoe2.root.position.set(-0.38, 0, 1.45); oldShoe2.root.rotation.set(0, -0.1, 0);
        kidShoes.forEach((s, i) => { s.visible = true; s.position.set(0.3 + i * 0.36, 0, 1.55); s.rotation.y = 0.1 - i * 0.2; s.scale.setScalar(0.85); });
        L(() => pill('他的：一双穿6年', 300, 1180, 40, '#6b4a35', '#fff', S.age - 0.3));
        L(() => pill('你的：小了就换', 780, 1180, 40, SKY, '#fff', S.age - 0.8));
      }
      if (S.insert === 'note') noteWrite(3, S.age);
      break;
    }
    case 'never': {   // 高潮: 一镜到底 360° 环绕, 只有他一个人
      room.visible = false; stage.visible = true; stage.material.color.set('#e7b0c8'); setSky('#7a5ab8', '#ffb59a');
      hemi.color.set('#ffe3ee'); sun.position.set(-4, 8, 6);
      dad.root.position.set(0, 0, 0); dad.update(lt, { gray: 0.3, headPitch: 0.12, headYaw: 0.15 * Math.sin(lt), tired: true });
      orbit.visible = true;
      orbitItems.forEach((it, j) => {
        const a = lt * 1.1 + j * Math.PI / 2, sc = back(clamp((lt - 0.2 - j * 0.15) / 0.4));
        it.position.set(Math.cos(a) * 2.4, 2.4 + 0.25 * Math.sin(lt * 2 + j), Math.sin(a) * 2.4); it.rotation.y = lt * 1.5 + j; it.scale.setScalar(sc * [1, 0.32, 0.7, 1.6][j]);
      });
      const ang = 0.4 + lt * 0.75 + 0.5 * smooth(lt / dur);
      S = { k: 0, age: lt, p: [Math.sin(ang) * 9, 3.0 + 0.4 * Math.sin(lt), Math.cos(ang) * 9], t: [0, 2.0, 0], fov: lerp(38, 32, lt / dur), hand: 1.5 };
      orbitItems.forEach((it, j) => L(() => {
        const [x, y] = proj(it); const a = lt - 0.7 - j * 0.4; if (a < 0) return;
        const s = 56 * back(a / 0.25); ctx.strokeStyle = RED; ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke();
      }));
      L(() => pop('抱怨：0 次', 540, 1200, 76, PINK, lt - 2.3));
      L(() => pill('他的微信头像，是你小时候的照片', 540, 1310, 40, LAV, '#fff', lt - 3.0));
      break;
    }
    case 'found': {   // 很多年以后: 黄昏, 安静, 几乎不晃
      hemi.color.set('#ffd9b8'); hemi.intensity = 1.15; sun.color.set('#ffb070'); sun.intensity = 2.6; sun.position.set(3, 3.5, -1);
      glassMat.color.set('#ffc890'); setSky('#f2a46a', '#ffd9a8'); bloom.strength = 0.3;
      wallGuitar.visible = false; guitarMark.visible = true;
      S = pickShot(lt, [
        [0, 1.3, { p: [0.0, 2.3, 4.2], p2: [0.2, 2.25, 3.8], t: [3.0, 1.9, -1.6], fov: 40, hand: 0.2 }],              // 空镜: 墙上吉他的印子
        [1.3, 2.8, { p: [0.3, 2.2, -0.9], p2: [0.5, 2.1, -1.1], t: [2.6, 1.0, -2.4], fov: 44, hand: 0.3 }],              // 拉开抽屉
        [2.8, 4.6, { p: D(0.6, 3.6, 1.8), p2: D(0.58, 3.0, 1.5), t: D(0.45, 0, 0.05), fov: 34, hand: 0.12, insert: 'note' }], // 俯拍: 账本
        [4.6, 6.0, { p: [1.0, 2.75, 2.6], p2: [1.05, 2.7, 2.1], t: [1.75, 2.45, -1.1], fov: 30, hand: 0.15 }],        // 特写: 你的眼泪
      ]);
      if (S.k === 1) {
        drawer.position.z = 0.45 * smooth(clamp(S.age / 0.8));
        son.root.position.set(3.35, 0, -1.75); son.root.rotation.y = Math.PI * 1.2; son.update(lt, { armL: [-1.0, 0], armR: [-1.0, 0], headPitch: 0.4 });
        smallBook.visible = true; smallBook.position.set(2.7, 0.88, -2.4 + 0.45 * smooth(clamp(S.age / 0.8))); smallBook.scale.set(1, 1, 1);
        L(() => pop('这是…？', 700, 480, 64, INK, S.age - 0.8));
      } else if (S.k === 2) {
        const fin = smooth(clamp((S.age - 0.3) / 0.6)), drop = clamp((S.age - 1.0) / 0.35);
        drawPages(4, -1, 0, fin, clamp((S.age - 1.35) / 0.3));
        hand.visible = true; sleeveMat.color.set('#8cc0ea'); hand.position.set(1.15, 0.2, 0.6); hand.rotation.set(0, -0.3, 0.1); hand.scale.setScalar(0.85);
        if (drop > 0 && drop < 1) L(() => {   // 一滴眼泪落下
          const p = pageToDesk([330, 560]).add(DESK); v3.copy(p).project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
          const yy = lerp(-40, y, drop * drop); ctx.fillStyle = 'rgba(150,205,255,0.95)';
          ctx.beginPath(); ctx.moveTo(x, yy - 34); ctx.quadraticCurveTo(x + 22, yy + 4, x, yy + 14); ctx.quadraticCurveTo(x - 22, yy + 4, x, yy - 34); ctx.fill();
        });
      } else if (S.k === 3) {
        son.root.position.set(1.8, 0, -1.2); son.root.rotation.y = -0.3;
        son.update(lt, { tear: true, sad: true, headPitch: 0.18, look: 0, armL: [-0.9, 0.2], armR: [-0.9, -0.2] });
        smallBook.visible = true; smallBook.position.set(1.85, 1.35, -0.45); smallBook.rotation.set(1.1, -0.3, 0);
      }
      break;
    }
    case 'gift': {
      hemi.color.set('#ffe0c8'); hemi.intensity = 1.35; sun.color.set('#ffc08a'); sun.intensity = 2.4; sun.position.set(3, 4.5, 2);
      glassMat.color.set('#ffd2a0'); setSky('#f2a46a', '#ffd9a8'); bloom.strength = 0.28;
      wallGuitar.visible = false; guitarMark.visible = true;
      dad.root.position.set(-1.6, 0.2, -2.55);
      S = pickShot(lt, [
        [0, 1.8, { p: [-3.0, 2.3, 2.8], p2: [-2.8, 2.2, 2.4], t: [1.2, 1.8, 0.4], t2: [0.3, 1.7, -0.4], fov: 40, hand: 0.5 }],   // 爸爸的视角: 你抱着吉他走来
        [1.8, 3.6, { p: [-1.3, 2.55, 0.4], p2: [-1.35, 2.55, 0.0], t: [-1.6, 2.5, -2.5], fov: 30, hand: 0.15 }],                // 特写: “买这干啥…”
        [3.6, 6.0, { p: [-0.8, 2.1, 2.8], p2: [-0.9, 2.7, 7.0], t: [-1.1, 1.8, -2.5], t2: [-1.0, 2.0, -2.3], fov: 38, hand: 0.3 }], // 拉远: 他弹起来了
      ]);
      if (S.k === 0) {
        const w = smooth(clamp(lt / 1.8));
        son.root.position.set(lerp(2.2, 0.2, w), 0, lerp(1.6, -0.6, w)); son.root.rotation.y = -2.3;
        son.update(gt, { walk: 1 - w * 0.6, armL: [-0.9, -0.1], armR: [-0.9, 0.1], headYaw: 0.1 });
        giftGuitar.visible = true; son.root.add(giftGuitar); giftGuitar.position.set(0, 1.4, 0.55); giftGuitar.rotation.set(0.1, 0, 0.1);
        dad.update(lt, { gray: 0.55, keepPos: true, sit: true });
      } else if (S.k === 1) {
        const a = S.age;
        dad.update(lt, { gray: 0.55, keepPos: true, sit: true, shock: a < 0.5, talk: a > 0.5 && a < 1.3, tear: a > 0.9, sad: a > 1.3,
          armL: [-0.9, -0.1], armR: [-0.9, 0.1], headPitch: 0.05, look: 0 });
        giftGuitar.visible = true; giftGuitar.position.set(-1.0, 1.35, -1.85); giftGuitar.rotation.set(0.2, 0, -0.35);
        L(() => bubble('买这干啥…乱花钱', 540, 330, a - 0.5, 56, -40));
      } else {
        const a = S.age;
        dad.update(gt, { gray: 0.55, keepPos: true, sit: true, strum: true, tear: true, armL: [-0.75, -0.2], armR: [-1.0, 0.55], headPitch: 0.1, headTilt: 0.1 });
        holdGuitar(giftGuitar, dad, gt);
        son.root.position.set(-0.3, 0.2, -2.45); son.root.rotation.y = -0.35;
        son.update(lt, { keepPos: true, sit: true, headYaw: -0.4, headTilt: -0.12, armL: [-0.4, 0.8], tear: a > 0.8 });
        hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(-1.0 + Math.sin(i * 2.1) * 1.8, 1.4 + u * 3.5, -1.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
        L(() => { for (let j = 0; j < 4; j++) { const u = (lt * 0.5 + j / 4) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(j % 2 ? '♪' : '♫', 380 + j * 90 + 30 * Math.sin(lt + j), 700 - u * 380, 64, '#ffffff', INK, 6); } ctx.globalAlpha = 1; });
      }
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9c3b0'); setSky('#f29bb8', '#ffd8c0');
      dad.root.position.set(-0.6, 0, -0.1); dad.root.rotation.y = 0.25; dad.update(lt, { gray: 0.55, armR: [0, 1.35], headYaw: 0.25 });
      son.root.position.set(0.65, 0, 0.1); son.root.rotation.y = -0.25; son.update(lt, { headYaw: -0.3, headTilt: 0.08 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.4, 0.5 + u * 4.8, Math.cos(i) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      S = { k: 0, age: lt, p: [0, 1.7, 13 - 1.0 * smooth(lt / dur)], t: [0, 2.9, 0], fov: 30, hand: 0.5 };
      break;
    }
    case 'bill': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9c3b0'); setSky('#f29bb8', '#ffd8c0');
      dad.root.position.set(-0.6, 0, -0.1); dad.root.rotation.y = 0.25; dad.update(gt, { gray: 0.55, armR: [0, 1.35], headYaw: 0.25 });
      son.root.position.set(0.65, 0, 0.1); son.root.rotation.y = -0.25; son.update(gt, { headYaw: -0.3, headTilt: 0.08 });
      S = { k: 0, age: lt, p: [0, 1.7, 12 - 0.4 * smooth(lt / dur)], t: [0, 2.9, 0], fov: 30, hand: 0.3 };
      break;
    }
  }
  return S;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const S = setup(name, lt, dur, gt);
  const first = S.k === 0; S.u = S.u ?? lt / dur;
  const calm = name === 'found' || name === 'gift' || name === 'end' || name === 'bill';
  const push = 1 - 0.04 * S.u - (first && name !== 'bill' ? (calm ? 0.05 : 0.13) * (1 - back(lt / 0.45)) : 0);
  const dir = new THREE.Vector3(...S.p).sub(new THREE.Vector3(...S.t));
  const pos = new THREE.Vector3(...S.t).add(dir.multiplyScalar(push));
  const amp = 0.08 * S.hand, sh = name === 'never' ? 0.025 : 0;
  pos.x += amp * Math.sin(gt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(gt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.fov = S.fov; camera.updateProjectionMatrix();
  camera.position.copy(pos); camera.lookAt(...S.t); camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  sparkRoom.visible = petals.visible = !S.insert;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -150, 860, 300, 36); ctx.fill();
    txt('假如你能看到', 0, -58, 70, INK); txt('爸爸为你放弃了什么？', 0, 50, 76, '#ee7a3c'); ctx.restore();
  }
  if (name === 'found' && S.k === 0) {
    const a = smooth(S.age / 0.3) * (1 - smooth((S.age - 0.9) / 0.35));
    ctx.fillStyle = `rgba(40,22,38,${0.5 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a; txt('很 多 年 以 后', 540, 860, 84, '#fff3d6', '#5a3040', 10); ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    let a = smooth(lt / 0.6); ctx.globalAlpha = a;
    txt('去问问你爸，他为你放弃了什么', 540, 380, 58, '#ffffff', '#a8325e', 12);
    a = smooth((lt - 1.2) / 0.6); ctx.globalAlpha = a;
    txt('他只会说：', 540, 520, 56, INK, '#ffffff', 10);
    a = smooth((lt - 2.0) / 0.6); ctx.globalAlpha = a;
    txt('“没什么。”', 540, 640, 96, '#a8325e', '#ffffff', 14);
    ctx.globalAlpha = 1;
  }
  if (name === 'bill') {   // 结尾数据卡: 他从来没给你寄过账单
    const a = smooth(lt / 0.6);
    ctx.fillStyle = `rgba(36,20,40,${0.88 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    txt('在中国，把一个孩子养到 17 岁', 540, 640, 50, '#ffffff');
    const v = (53.8 * smooth(clamp((lt - 0.5) / 1.2))).toFixed(1);
    txt(`约 ${v} 万元`, 540, 800, 120, '#ffe14a');
    txt('全国家庭平均估算 ·《中国生育成本报告2024版》育娲人口研究', 540, 900, 26, '#bfaecb');
    ctx.globalAlpha = smooth((lt - 2.0) / 0.8);
    txt('他从来没给你', 540, 1120, 76, '#ffffff'); txt('寄过一张账单。', 540, 1230, 76, '#ffffff');
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, !!S.insert || (name === 'found' && S.k === 0));
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0 && name !== 'bill') { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
