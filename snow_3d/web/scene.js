// 《狗狗怕下雪吗？》 3D 科普 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 导演思路见 ../STORYBOARD.md: 愣住 → 试探 → 好奇 → 玩疯 → (转折) 冷 → 帮它 → 总结 → 回扣“回头看你那一眼” → 结尾
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 值起, 值止, 字幕, 英文, 状态, 标签, 仪表名, 仪表英文]
const SCENES = [
  [3.5, 'title', 0, 0, '', '', '', ''],
  [5.0, 'freeze', 0, 10, '第一反应：先愣住\n世界突然变白、变安静了', 'First reaction: freeze. The world just turned white and quiet.', '门口愣住', '陌生感', '勇气值', 'COURAGE'],
  [5.0, 'step', 10, 35, '第一步：用爪子试探\n会陷下去，还咯吱咯吱响', 'Step one: test with a paw. It sinks — and it crunches.', '小心试探', '+25 第一步', '勇气值', 'COURAGE'],
  [5.0, 'sniff', 35, 65, '第二步：闻一闻、舔一舔\n确认没危险，好奇心就赢了', "Step two: sniff and lick. Once it's safe, curiosity wins.", '边闻边舔', '+30 好奇心', '勇气值', 'COURAGE'],
  [5.0, 'play', 65, 100, '结果：大多数狗狗根本不怕\n熟悉以后，直接玩疯', "Result: most dogs aren't scared at all. Once it's familiar, they go wild.", '玩疯了', '勇气值 满', '勇气值', 'COURAGE'],
  [5.5, 'cold', 80, 30, '但如果它发抖、抬脚、不肯走\n多半不是怕雪，是冷了、脚疼了', "Shivering, lifting paws, won't walk? It's usually cold or sore paws, not fear.", '发抖 · 抬脚', '不是怕，是冷', '暖和值', 'WARMTH'],
  [5.5, 'care', 30, 100, '怎么帮它适应雪天？\n记住这四条', 'How to help your dog on snow days: four tips.', '', '', '', ''],
  [6.0, 'why', 0, 0, '狗狗怕下雪吗？大多数不怕\n它在意的是冷，和陌生', "Are dogs afraid of snow? Most aren't. It's the cold and the unfamiliar.", '', ''],
  [6.0, 'back', 100, 100, '还记得它踩雪前，回头看你的那一眼吗？\n你在，它就敢往前走', 'Remember that look back before its first step? You were there, so it went.', '和你一起', '安全感 满', '安全感', 'SAFE'],
  [4.5, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#3f7fd6', LAV = '#8464c4', RED = '#e8587e', ICE = '#4aa3d8';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.12, 0.45, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.02, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅 (只用于开场: 狗趴在沙发上看窗外下雪)
const room = new THREE.Group(); scene.add(room);
const winTex = canvasTex(512, 384, () => {});
function drawWindow(t) {   // 窗外: 雪中的马卡龙小城 + 飘雪
  const g = winTex.userData.g, w = 512, h = 384;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8db9ec'); gr.addColorStop(1, '#dce9fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 52) {
    const bh = 110 + r() * 150; g.fillStyle = cols[(x / 52) % 5 | 0]; g.fillRect(x + 2, h - 60 - bh, 46, bh);
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x - 2, h - 70 - bh, 54, 16, 8); g.fill();
    g.fillStyle = 'rgba(255,240,200,0.9)'; for (let wy = h - 40 - bh; wy < h - 80; wy += 30) for (let wx = x + 9; wx < x + 40; wx += 16) g.fillRect(wx, wy, 8, 12);
  }
  g.fillStyle = '#f4f7ff'; g.fillRect(0, h - 64, w, 64);
  g.fillStyle = '#ffffff'; const q = rng(4);
  for (let i = 0; i < 70; i++) {
    const x = (q() * w + 18 * Math.sin(t * 1.2 + i)) % w, y = (q() * h + t * (40 + q() * 40)) % h, s = 2 + q() * 4;
    g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
  winTex.needsUpdate = true;
}
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(18, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallM = std('#eea6c4');
  const backW = mesh(new THREE.PlaneGeometry(18, 9), wallM, false, true); backW.position.set(0, 4.5, -4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 1.5); room.add(leftW);
  const skirtB = box(18, 0.16, 0.06, '#ffffff', 0.02); skirtB.position.set(0, 0.08, -3.96); room.add(skirtB);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: winTex })); glass.position.set(-1.6, 2.85, -3.98); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.14, -1.6, 3.85], [2.9, 0.14, -1.6, 1.85], [0.14, 2.14, -3.05, 2.85], [0.14, 2.14, -0.15, 2.85], [0.08, 1.9, -1.6, 2.85]]) {
    const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.92); room.add(f);
  }
  const sill = box(3.1, 0.1, 0.36, '#ffffff', 0.03); sill.position.set(-1.6, 1.78, -3.82); room.add(sill);
  // 窗帘 (两边)
  for (const x of [-3.35, 0.15]) { const c = box(0.5, 2.6, 0.1, '#ffc2d6', 0.05); c.position.set(x, 2.75, -3.85); room.add(c); }
  // 天蓝沙发 (背靠窗) + 抱枕
  const sofaM = std('#86bdf0');
  const sb = box(2.8, 0.6, 1.1, sofaM, 0.12); sb.position.set(-1.6, 0.4, -3.2); room.add(sb);
  const sr = box(2.8, 0.75, 0.3, sofaM, 0.12); sr.position.set(-1.6, 0.98, -3.7); room.add(sr);
  for (const x of [-3.1, -0.1]) { const a = box(0.35, 0.95, 1.1, sofaM, 0.12); a.position.set(x, 0.48, -3.2); room.add(a); }
  const pil = box(0.6, 0.55, 0.22, '#ff8fab', 0.12); pil.position.set(-2.6, 0.95, -3.4); pil.rotation.z = 0.15; room.add(pil);
  // 圣诞小树 + 礼物
  const tree = new THREE.Group(); tree.position.set(1.6, 0, -3.1); room.add(tree);
  const pot = box(0.5, 0.4, 0.5, '#ec8a74', 0.06); pot.position.y = 0.2; tree.add(pot);
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.ConeGeometry(0.75 - i * 0.18, 0.8, 4), std('#4fae6a')); c.rotation.y = Math.PI / 4; c.position.y = 0.75 + i * 0.5; tree.add(c); }
  const star_ = box(0.16, 0.16, 0.06, std('#ffd76a', { emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.8 }), 0.03); star_.rotation.z = Math.PI / 4; star_.position.y = 2.15; tree.add(star_);
  for (const [x, z, c] of [[0.6, 0.3, '#ff8fab'], [-0.5, 0.45, '#86bdf0']]) { const gb = box(0.36, 0.3, 0.36, c, 0.04); gb.position.set(x, 0.15, z); tree.add(gb); const rb = box(0.38, 0.06, 0.08, '#ffffff', 0.01); rb.position.set(x, 0.31, z); tree.add(rb); }
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#fff3c9'), false, true); rug.position.set(-0.3, 0.015, 0.2); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#bfe3f7'), false, true); rug2.position.set(-0.3, 0.02, 0.2); room.add(rug2);
}

// ------------------------------------------------------------------ 雪地院子: 小屋 + 松树 + 雪人 + 远处小城
const yard = new THREE.Group(); scene.add(yard);
const DOORX = 0, WALLZ = -2.3;
const warmMats = [], trees = [], lampMats = [];
let lampLight, porchLight, snowman;
const snowM = std('#f6f8ff', { roughness: 0.9 });
{
  const snowTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,175,225,${0.05 + r() * 0.07})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 4 + r() * 10, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(r() * w, r() * h, 2, 2); }
  });
  snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(14, 10);
  const ground = mesh(new THREE.PlaneGeometry(140, 100), std('#eef2fc', { map: snowTex, roughness: 0.95 }), false, true); ground.rotation.x = -Math.PI / 2; ground.position.z = -20; yard.add(ground);
  // 小屋正面 (墙上留门洞)
  const wallM = std('#f3a6c4'), trimM = std('#ffffff'), roofM = std('#9c7fdb');
  const DW = 1.2, DH = 2.3, HW = 6.6, HH = 3.3;
  const wl = box((HW - DW) / 2, HH, 0.24, wallM, 0.03); wl.position.set(DOORX - DW / 2 - (HW - DW) / 4, HH / 2, WALLZ); yard.add(wl);
  const wr = box((HW - DW) / 2, HH, 0.24, wallM, 0.03); wr.position.set(DOORX + DW / 2 + (HW - DW) / 4, HH / 2, WALLZ); yard.add(wr);
  const wt = box(DW, HH - DH, 0.24, wallM, 0.03); wt.position.set(DOORX, DH + (HH - DH) / 2, WALLZ); yard.add(wt);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ color: '#ffd99a' })); inside.position.set(DOORX, DH / 2, WALLZ - 0.4); yard.add(inside); warmMats.push(inside.material);
  for (const sx of [-1, 1]) { const sw = box(0.06, DH, 0.4, '#f7c9a4', 0.01); sw.position.set(DOORX + sx * DW / 2, DH / 2, WALLZ - 0.2); yard.add(sw); }
  const doorPanel = box(0.08, DH, DW * 0.95, '#fff4e6', 0.02); doorPanel.position.set(DOORX - DW / 2 - 0.04, DH / 2, WALLZ + 0.55); yard.add(doorPanel);   // 门板开着, 贴在左边
  for (const [w, h, x, y] of [[0.14, DH + 0.1, DOORX - DW / 2 - 0.07, DH / 2], [0.14, DH + 0.1, DOORX + DW / 2 + 0.07, DH / 2], [DW + 0.28, 0.14, DOORX, DH + 0.07]]) {
    const f = box(w, h, 0.3, trimM, 0.03); f.position.set(x, y, WALLZ + 0.02); yard.add(f);
  }
  // 窗户 (暖光) + 窗台积雪
  for (const sx of [-1, 1]) {
    const wm = new THREE.MeshBasicMaterial({ color: '#ffe0a3' }); warmMats.push(wm);
    const gw = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), wm); gw.position.set(sx * 2.1, 1.85, WALLZ + 0.125); yard.add(gw);
    for (const [w, h, x, y] of [[1.26, 0.1, 0, 0.5], [1.26, 0.1, 0, -0.5], [0.1, 1.0, -0.58, 0], [0.1, 1.0, 0.58, 0], [0.06, 0.9, 0, 0]]) { const f = box(w, h, 0.08, trimM, 0.02); f.position.set(sx * 2.1 + x, 1.85 + y, WALLZ + 0.16); yard.add(f); }
    const sn = box(1.34, 0.12, 0.3, snowM, 0.05); sn.position.set(sx * 2.1, 1.38, WALLZ + 0.24); yard.add(sn);
    const hrt = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: heartTex, transparent: true })); hrt.position.set(sx * 2.1 + 0.28, 2.1, WALLZ + 0.14); yard.add(hrt);
  }
  // 屋顶 + 厚厚的积雪 (边缘垂下来一点)
  const roof = box(7.4, 0.5, 3.0, roofM, 0.08); roof.position.set(0, HH + 0.25, WALLZ - 1.2); yard.add(roof);
  const roofSnow = box(7.5, 0.32, 3.1, snowM, 0.14); roofSnow.position.set(0, HH + 0.62, WALLZ - 1.2); yard.add(roofSnow);
  for (let i = 0; i < 9; i++) { const d = box(0.6 + (i % 3) * 0.2, 0.16 + (i % 2) * 0.08, 0.2, snowM, 0.07); d.position.set(-3.3 + i * 0.82, HH + 0.04, WALLZ + 0.3); yard.add(d); }
  const chim = box(0.5, 0.9, 0.5, '#e98a74', 0.05); chim.position.set(2.2, HH + 1.0, WALLZ - 1.6); yard.add(chim);
  const chimS = box(0.6, 0.14, 0.6, snowM, 0.06); chimS.position.set(2.2, HH + 1.5, WALLZ - 1.6); yard.add(chimS);
  // 门廊: 木台阶 + 粉色门垫 + 小雨棚 (上面积雪) + 门灯
  const porch = box(2.2, 0.2, 1.2, '#c99067', 0.04); porch.position.set(DOORX, 0.1, WALLZ + 0.72); yard.add(porch);
  const mat = box(1.0, 0.03, 0.6, '#ff8fab', 0.02); mat.position.set(DOORX, 0.215, WALLZ + 0.62); yard.add(mat);
  const canopy = box(2.0, 0.12, 0.9, roofM, 0.04); canopy.position.set(DOORX, DH + 0.35, WALLZ + 0.5); canopy.rotation.x = 0.12; yard.add(canopy);
  const canS = box(2.06, 0.14, 0.92, snowM, 0.06); canS.position.set(DOORX, DH + 0.46, WALLZ + 0.48); canS.rotation.x = 0.12; yard.add(canS);
  const bulbM = new THREE.MeshBasicMaterial({ color: '#fff1c4' }); lampMats.push(bulbM);
  const pl = mesh(new THREE.SphereGeometry(0.09, 12, 8), bulbM); pl.position.set(DOORX + 0.9, DH - 0.1, WALLZ + 0.2); yard.add(pl);
  porchLight = new THREE.PointLight('#ffcf8a', 0, 5); porchLight.position.set(DOORX + 0.9, DH - 0.2, WALLZ + 0.6); yard.add(porchLight);
  // 松树: 四棱锥叠三层 + 雪帽
  const pine = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); yard.add(g);
    const trunk = box(0.22, 0.5, 0.22, '#a87048', 0.04); trunk.position.y = 0.25; g.add(trunk);
    const crown = new THREE.Group(); g.add(crown);
    for (let i = 0; i < 3; i++) {
      const c = mesh(new THREE.ConeGeometry(0.95 - i * 0.22, 0.95, 4), std(i % 2 ? '#3f9e63' : '#4fae6a')); c.rotation.y = Math.PI / 4; c.position.y = 0.85 + i * 0.55; crown.add(c);
      const sc = mesh(new THREE.ConeGeometry(0.62 - i * 0.16, 0.42, 4), snowM); sc.rotation.y = Math.PI / 4; sc.position.y = 1.12 + i * 0.55; crown.add(sc);
    }
    trees.push(crown); return g;
  };
  for (const [x, z, s] of [[-4.6, -3.2, 1.4], [4.7, -3.0, 1.5], [-6.4, -1.0, 1.2], [6.6, -0.6, 1.25], [-8.5, -5.5, 1.7], [8.8, -5.0, 1.6], [-11, -2, 1.3], [11.5, -2.5, 1.4], [-5.8, 3.5, 1.1], [7.5, 3.2, 1.0]]) pine(x, z, s);
  // 雪人: 三个雪球 + 胡萝卜鼻子 + 樱花粉围巾 + 蓝色小桶帽
  snowman = new THREE.Group(); snowman.position.set(1.85, 0, -1.3); snowman.rotation.y = -0.5; yard.add(snowman);
  for (const [y, r] of [[0.42, 0.5], [1.1, 0.36], [1.62, 0.26]]) { const b = mesh(new THREE.SphereGeometry(r, 24, 16), snowM); b.position.y = y; snowman.add(b); }
  const nose = mesh(new THREE.ConeGeometry(0.06, 0.3, 8), std('#ff8a3d')); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.62, 0.36); snowman.add(nose);
  for (const sx of [-1, 1]) { const e = box(0.06, 0.06, 0.04, '#2a1a22', 0.02); e.position.set(sx * 0.09, 1.72, 0.24); snowman.add(e); }
  for (let i = 0; i < 3; i++) { const b = box(0.06, 0.06, 0.04, '#2a1a22', 0.02); b.position.set(0, 0.95 + i * 0.15 - 0.05, 0.36 - Math.abs(i - 1) * 0.02); snowman.add(b); }
  const smScarf = box(0.62, 0.12, 0.62, '#ff8fab', 0.05); smScarf.position.y = 1.4; snowman.add(smScarf);
  const smTail = box(0.14, 0.36, 0.06, '#ff8fab', 0.03); smTail.position.set(0.18, 1.22, 0.28); smTail.rotation.z = 0.2; snowman.add(smTail);
  const bucket = mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.24, 12), std('#3f7fd6')); bucket.position.set(0, 1.92, 0); bucket.rotation.z = 0.15; snowman.add(bucket);
  for (const sx of [-1, 1]) { const arm = box(0.04, 0.55, 0.04, '#8a5a3a', 0.01); arm.position.set(sx * 0.48, 1.18, 0); arm.rotation.z = sx * 1.0; snowman.add(arm); }
  // 路灯 (黄昏会亮)
  const lamp = new THREE.Group(); lamp.position.set(-2.6, 0, -0.4); yard.add(lamp);
  const pole = box(0.12, 2.8, 0.12, '#6b6f8a', 0.03); pole.position.y = 1.4; lamp.add(pole);
  const lh = box(0.42, 0.3, 0.42, '#6b6f8a', 0.06); lh.position.y = 2.9; lamp.add(lh);
  const lhs = box(0.5, 0.1, 0.5, snowM, 0.04); lhs.position.y = 3.1; lamp.add(lhs);
  const lb = mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c2' })); lb.position.y = 2.7; lamp.add(lb); lampMats.push(lb.material);
  lampLight = new THREE.PointLight('#ffcf8a', 0, 8); lampLight.position.set(-2.6, 2.5, -0.1); yard.add(lampLight);
  // 远处的马卡龙小城 (屋顶积雪, 窗户暖光)
  const winT = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,214,140,0.9)'; for (let y = 24; y < h - 20; y += 44) for (let x = 16; x < w - 20; x += 40) g.fillRect(x, y, 24, 28); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'], r = rng(21);
  for (let i = 0; i < 18; i++) {
    const x = -26 + i * 3.1, hgt = 2.8 + r() * 3.4, c = cols[i % cols.length], z = -10 - r() * 2;
    const b = box(2.6, hgt, 2.0, std('#ffffff', { map: winT, color: c }), 0.1); b.position.set(x, hgt / 2, z); yard.add(b);
    const roofS = box(2.8, 0.35, 2.2, snowM, 0.12); roofS.position.set(x, hgt + 0.16, z); yard.add(roofS);
  }
  // 矮矮的白色栅栏
  for (let i = 0; i < 22; i++) {
    const x = -10.5 + i, skip = x > -3.6 && x < 3.6; if (skip) continue;
    const p = box(0.12, 0.7, 0.08, '#ffffff', 0.03); p.position.set(x, 0.35, -3.6); yard.add(p);
  }
  for (const y of [0.25, 0.5]) for (const sx of [-1, 1]) { const rail = box(7, 0.07, 0.05, '#ffffff', 0.02); rail.position.set(sx * 7.1, y, -3.62); yard.add(rail); }
}

// ------------------------------------------------------------------ 台子 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageSnow = mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.06, 48), snowM, false, true); stageSnow.position.y = 0.02; scene.add(stageSnow);
const stageRing = mesh(new THREE.TorusGeometry(2.45, 0.06, 8, 64), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 })); stageRing.rotation.x = Math.PI / 2; stageRing.position.y = 0.01; scene.add(stageRing);

// ------------------------------------------------------------------ 飘雪 (点精灵, 柔和圆片, 普通混合)
const SNOWBOX = [26, 14, 22];
const snow = (() => {
  const n = 1400, r = rng(77), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = r() * SNOWBOX[0]; pos[i * 3 + 1] = r() * SNOWBOX[1]; pos[i * 3 + 2] = r() * SNOWBOX[2]; ph[i] = r() * 100; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFall: { value: 0.9 }, uWind: { value: 0.15 }, uSize: { value: 0.28 }, uAlpha: { value: 1 }, uBox: { value: new THREE.Vector3(...SNOWBOX) } },
    vertexShader: `attribute float phase; uniform float uTime, uFall, uWind, uSize; uniform vec3 uBox; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y - uTime*uFall*(0.7+0.6*fract(phase*1.7)), uBox.y);
        p.x = mod(p.x + uTime*uWind + 0.35*sin(uTime*0.9 + phase), uBox.x) - uBox.x*0.5;
        p.z = mod(p.z + 0.25*cos(uTime*0.7 + phase*1.3), uBox.z) - uBox.z*0.5;
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
        vA = smoothstep(0.0, 1.2, -mv.z) * (1.0 - smoothstep(14.0, 22.0, -mv.z));
        gl_PointSize = uSize*(0.55+0.9*fract(phase*3.1))*(420.0 / -mv.z); }`,
    fragmentShader: `uniform float uAlpha; varying float vA;
      void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5, 0.3, d);
        vec3 c = mix(vec3(0.72,0.8,0.95), vec3(1.0), smoothstep(0.48, 0.25, d));
        gl_FragColor = vec4(c, a*vA*uAlpha); }`,
    transparent: true, depthWrite: false,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; scene.add(p); return p;
})();

// ------------------------------------------------------------------ 角色 + 道具
const girl = makeGirl('W'); scene.add(girl.root);
const dogW = makeDogFor('E2'); scene.add(dogW.root);
const D = dogW.raw;
const dog = { root: dogW.root, update: (t, o) => dogW.update(t, o) };
// 狗狗冬装: 樱花粉毛衣 (白色爱心花纹 + 高领) + 四只蓝色小靴子 —— 在“帮它”段弹出来
const knit = patTex('heart', '#ff8fab', ['#ffffff', '#ffd3e0']);
const sweater = new THREE.Group(); D.bodyPivot.add(sweater);
{
  const sw = box(0.8, 0.68, 0.86, std('#ffffff', { map: knit }), 0.13); sw.position.set(0, 0.68, -0.14); sweater.add(sw);
  for (const z of [0.29, -0.55]) { const rib = box(0.82, 0.7, 0.08, std('#f0709a'), 0.05); rib.position.set(0, 0.68, z); sweater.add(rib); }
  const neck = box(0.72, 0.16, 0.5, std('#f0709a'), 0.07); neck.position.set(0, 0.98, 0.16); sweater.add(neck);
}
const boots = D.legs.map(l => { const b = box(0.26, 0.2, 0.3, std('#3f7fd6'), 0.06); b.position.set(0, -0.37, 0.02); l.add(b); const c = box(0.28, 0.06, 0.3, std('#ffffff'), 0.03); c.position.set(0, -0.25, 0.02); b.add(c); c.position.set(0, 0.12, 0); return b; });
// 脚缝里的小雪球 (左前爪)
const iceBalls = new THREE.Group(); D.legs[0].add(iceBalls); iceBalls.position.set(0, -0.47, 0.04);
for (const [x, z, s] of [[-0.06, 0.06, 0.07], [0.05, 0.04, 0.06], [0.0, -0.06, 0.065], [0.08, -0.05, 0.05]]) { const b = box(s, s, s, std('#ffffff', { emissive: new THREE.Color('#cfe3ff'), emissiveIntensity: 0.3 }), 0.02); b.position.set(x, 0, z); iceBalls.add(b); }
// 头上一小撮雪 (刨完雪抬头)
const headSnow = box(0.42, 0.14, 0.36, snowM, 0.06); headSnow.position.set(0.05, 0.72, 0.18); D.headPiv.add(headSnow);
const noseSnow = box(0.12, 0.08, 0.1, snowM, 0.03); noseSnow.position.set(0, 0.2, 0.7); D.headPiv.add(noseSnow);
// 一片大雪花 (落在鼻尖上)
const flakeTex = canvasTex(128, 128, (g) => {
  g.translate(64, 64); g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 9;
  g.shadowColor = 'rgba(90,140,220,0.9)'; g.shadowBlur = 6;
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(0, -30); g.lineTo(-14, -44); g.moveTo(0, -30); g.lineTo(14, -44); g.stroke(); g.restore(); }
});
const flake = new THREE.Sprite(new THREE.SpriteMaterial({ map: flakeTex, transparent: true, depthWrite: false })); scene.add(flake);
// 雪粒子池 (溅起的雪 / 喷嚏)
const PUFF = 90;
const puffs = []; { const m = std('#ffffff', { emissive: new THREE.Color('#dfe9ff'), emissiveIntensity: 0.35 }); for (let i = 0; i < PUFF; i++) { const p = mesh(new THREE.BoxGeometry(1, 1, 1), m, false, false); scene.add(p); puffs.push(p); } }
// 脚印池
const PRINTS = 70;
const prints = []; { const m = std('#c3d1ee', { roughness: 1 }); for (let i = 0; i < PRINTS; i++) { const p = mesh(new THREE.BoxGeometry(1, 1, 1), m, false, true); scene.add(p); prints.push(p); } }
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }

const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
let puffUsed = 0, printUsed = 0;
// 连续喷雪: emit(tb) -> {p:[x,y,z], v:[vx,vy,vz], on} ; 粒子寿命 life, 数量 n
function sprayStream(n, life, now, emit, size = 0.07) {
  for (let k = 0; k < n && puffUsed < PUFF; k++) {
    const cyc = (now + k * life / n) / life, age = (cyc % 1) * life, tb = now - age, e = emit(tb, Math.floor(cyc) * 31 + k);
    const p = puffs[puffUsed++]; if (!e.on || tb < 0) continue;
    const j = Math.floor(cyc) * 7 + k, rx = hash(j, 1) - 0.5, ry = hash(j, 2), rz = hash(j, 3) - 0.5;
    const vx = e.v[0] + rx * 1.4, vy = e.v[1] * (0.6 + ry * 0.8), vz = e.v[2] + rz * 1.4;
    const y = e.p[1] + vy * age - 4.9 * age * age; if (y < 0) continue;
    p.visible = true; p.position.set(e.p[0] + vx * age, y, e.p[2] + vz * age);
    const s = size * (0.6 + hash(j, 4) * 0.8) * (1 - 0.5 * age / life); p.scale.setScalar(s); p.rotation.set(age * 5 + k, age * 3, 0);
  }
}
function burst(n, t0, now, origin, dir, spread = 1.2, size = 0.07) {   // 一次性炸开
  const age = now - t0; if (age < 0 || age > 0.9) return;
  for (let k = 0; k < n && puffUsed < PUFF; k++) {
    const p = puffs[puffUsed++];
    const vx = dir[0] + (hash(k, 11) - 0.5) * spread * 2, vy = dir[1] * (0.5 + hash(k, 12)), vz = dir[2] + (hash(k, 13) - 0.5) * spread * 2;
    const y = origin[1] + vy * age - 4.9 * age * age; if (y < 0) continue;
    p.visible = true; p.position.set(origin[0] + vx * age, y, origin[2] + vz * age);
    p.scale.setScalar(size * (0.6 + hash(k, 14) * 0.8) * (1 - age / 0.9)); p.rotation.set(age * 6 + k, age * 4, 0);
  }
}
function print(x, z, rot = 0, big = false, show = 1) {
  if (printUsed >= PRINTS || show <= 0) return; const p = prints[printUsed++];
  p.visible = true; p.position.set(x, 0.004, z); p.rotation.set(0, rot, 0);
  p.scale.set(big ? 0.17 : 0.13, 0.006, (big ? 0.3 : 0.15) * Math.min(1, show));
}
function sinkSnow() {}

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.4)); y += 5 * Math.sin(age * 2.6);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); ctx.fill(); ctx.restore();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.35)), col, '#ffffff', 12); }
function bubble(s, x, y, size, age, tailDir = 1) {
  if (age < 0) return;
  const k = back(age / 0.4); y += 6 * Math.sin(age * 2.2);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 24, W - w / 2 - 24);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tailDir * w * 0.12, h / 2 - 4); ctx.lineTo(tailDir * w * 0.3, h / 2 + 30); ctx.lineTo(tailDir * w * 0.3 - tailDir * 34, h / 2 - 4); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); txt(s, 0, 3, size, INK); ctx.restore();
}
function arrow(x0, y0, x1, y1, col, age) {   // 指示箭头 (画出来)
  if (age < 0) return; const p = smooth(age / 0.35);
  const x = lerp(x0, x1, p), y = lerp(y0, y1, p);
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
  if (p > 0.9) { const a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 30 * Math.cos(a - 0.5), y1 - 30 * Math.sin(a - 0.5)); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 30 * Math.cos(a + 0.5), y1 - 30 * Math.sin(a + 0.5)); ctx.stroke(); }
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , state, tag, meter, meterEn] = sc;
  if (!state) return;
  const warm = meter === '暖和值', safe = meter === '安全感';
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.75)))));
  const x = 40, y = 330;
  txt(meter, x, y, 48, '#fff', INK, 9, 'left');
  txt(meterEn, x, y + 40, 22, '#fff', INK, 5, 'left');
  const ns = 104 * (0.75 + 0.25 * back(lt / 0.45));
  const col = v >= 100 ? '#ffe14a' : warm && v < 50 ? '#9fd4ff' : '#fff';
  txt(String(v), x, y + 118, ns, col, INK, 11, 'left');
  ctx.font = `bold ${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 136, 46, col, INK, 8, 'left');
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 190, 280, 22, 11); ctx.fill();
  ctx.fillStyle = v >= 100 ? '#ffd23f' : warm ? (v < 50 ? '#6fc0f5' : '#ffab5e') : '#ff7aa6'; ctx.beginPath(); ctx.roundRect(x + 3, y + 193, Math.max(16, 274 * v / 100), 16, 8); ctx.fill();
  txt(`状态：${state}`, x, y + 252, 34, '#fff', INK, 7, 'left');
  ctx.fillStyle = safe ? MINT : warm ? ICE : RED; ctx.font = `bold 30px ${FONT}`; const tw = ctx.measureText(tag).width + 44;
  const tk = back(clamp((lt - 0.3) / 0.4));
  ctx.save(); ctx.translate(x + tw / 2, y + 316); ctx.scale(tk, tk);
  ctx.beginPath(); ctx.roundRect(-tw / 2, -25, tw, 50, 25); ctx.fill(); txt(tag, 0, 2, 30, '#fff'); ctx.restore();
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1555 - (lines.length - 1) * 44;
  let fs = 70; ctx.font = `bold ${fs}px ${FONT}`;
  while (fs > 44 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `bold ${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.15 - i * 0.25; if (u > 0) txt(l, 540, y0 + i * 92, Math.max(8, fs * back(u / 0.4)), '#ffe14a', '#5a2c48', 15); });
  let ew = 30; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1010) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.5) { ctx.globalAlpha = clamp((lt - 0.5) / 0.3); txt(en, 540, y0 + lines.length * 92 - 20, ew, '#fff', INK, 7, 'center', false); ctx.globalAlpha = 1; }
}
function card(lines, y, age, w = 900) {   // 白色清单卡片
  if (age < 0) return;
  const k = back(age / 0.45), h = 86 + lines.length * 96;
  ctx.save(); ctx.translate(540, y + h / 2); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(66,38,63,0.28)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 36); ctx.fill(); ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const PORCH_Y = 0.2;

function setup(name, lt, dur, gt) {
  room.visible = false; yard.visible = true; stage.visible = stageSnow.visible = stageRing.visible = false;
  girl.root.visible = true; dog.root.visible = true; flake.visible = false; snow.visible = true;
  hearts.forEach(h => h.visible = false); puffs.forEach(p => p.visible = false); prints.forEach(p => p.visible = false); puffUsed = printUsed = 0;
  sweater.visible = false; boots.forEach(b => b.visible = false); iceBalls.visible = false; headSnow.visible = false; noseSnow.visible = false;
  sweater.scale.setScalar(1); boots.forEach(b => b.scale.setScalar(1)); D.bodyPivot.scale.set(1, 1, 1);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  hemi.intensity = 1.55; hemi.color.set('#f4f6ff'); hemi.groundColor.set('#b8b4d8'); sun.intensity = 2.2; sun.color.set('#fff3e6');
  sun.position.set(4, 9, 7); sun.target.position.set(0, 0, 0); lampLight.intensity = 0; porchLight.intensity = 0;
  warmMats.forEach(m => m.color.set('#ffd99a')); lampMats.forEach(m => m.color.set('#e8e4d6'));
  setSky('#6fa8ea', '#dce9fb');
  const U = snow.material.uniforms; U.uFall.value = 0.9; U.uWind.value = 0.15; U.uAlpha.value = 1; U.uSize.value = 0.28;
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  switch (name) {
    case 'title': {   // 屋里: 狗狗站在沙发上, 鼻子贴着窗户看雪; 主人穿好冬装在旁边
      room.visible = true; yard.visible = false; snow.visible = false;
      drawWindow(gt);
      dog.root.position.set(-1.6, 0.7, -3.05); dog.root.rotation.y = Math.PI;
      dog.update(gt, { lookUp: true, pitch: -0.35, wag: 1.6, perk: 0.3, headYaw: 0.25 * Math.sin(gt * 1.2) });
      D.legs[0].rotation.x = D.legs[1].rotation.x = -0.5;
      girl.root.position.set(0.9, 0, -2.3); girl.root.rotation.y = -0.45;
      girl.update(gt, { look: -0.7, headYaw: -0.45, wave: lt > 1.4 });
      camPos = [-0.2, 2.0, 8.6]; camTgt = [-0.35, 1.6, -2.6]; fov = 40;
      sun.position.set(2, 8, 6); sun.target.position.set(-0.6, 0, -2.5);
      L(() => { const [x, y] = proj(dog.root, [0, 2.0, 0]); pop('?', x + 60, y - 30, 90, LAV, lt - 1.8); });
      break;
    }
    case 'freeze': {   // 门一开 → 狗冲出来 → 爪子刚碰到雪就僵住 → 回头看主人 → 主人：别怕，我在
      const out = smooth(lt / 0.9);
      const dz = lerp(WALLZ - 0.6, WALLZ + 1.05, out);
      dog.root.position.set(0.05, PORCH_Y, dz); dog.root.rotation.y = 0;
      const look = smooth((lt - 2.3) / 0.4) * (1 - smooth((lt - 3.7) / 0.4));
      dog.update(gt, { walk: lt < 0.9, walkHz: 12, wag: lt < 0.9 ? 2.4 : lt < 3.8 ? 0.15 : 1.0, perk: lt < 1.0 ? 0.6 : 0,
        eyes: lt < 0.9 ? 'happy' : lt < 3.8 ? 'worried' : 'normal', headYaw: look * 1.25 + (1 - look) * (lt > 1.0 && lt < 2.3 ? 0.08 * Math.sin(lt * 9) : 0),
        tilt: lt > 1.2 && lt < 2.3 ? 0.3 : 0, pitch: lt > 1.0 && lt < 2.3 ? 0.2 : 0, look: look ? 1 : 0.2 * Math.sin(lt * 5), lookY: 0.3, tongue: lt < 0.9 });
      if (lt > 0.9) { const lift = smooth((lt - 0.9) / 0.2) * (1 - smooth((lt - 4.0) / 0.4)); D.legs[0].rotation.x = -1.0 * lift; }
      girl.root.position.set(0.95, 0, WALLZ + 0.55); girl.root.rotation.y = -0.35;
      girl.update(gt, { look: -0.6, headYaw: -0.3, nod: lt > 2.9 && lt < 3.7, reach: lt > 3.0 && lt < 4.4 });
      girl.root.position.y += PORCH_Y;
      camPos = [1.3, 1.3, 7.3]; camTgt = [0.4, 1.5, WALLZ + 0.9]; fov = 38;
      sun.target.position.set(0, 0, WALLZ);
      L(() => { const [x, y] = proj(dog.root, [0, 1.65, 0.3]); pop('？', x - 70, y - 40, 110, LAV, lt - 1.15); });
      L(() => pill('地面全白了', 540, 1300, 42, SKY, '#fff', lt - 1.5));
      L(() => pill('声音也变小了（雪会吸音）', 540, 1395, 40, LAV, '#fff', lt - 2.0));
      L(() => { const [x, y] = proj(girl.root, [0, 3.5, 0]); bubble('别怕，我在', x - 60, y, 50, lt - 2.9, 1); });
      L(() => { if (lt > 2.3 && lt < 3.8) { const [x, y] = proj(dog.root, [-0.3, 1.9, 0]); pop('回头看', x + 170, y - 60, 48, PINK, lt - 2.4); } });
      break;
    }
    case 'step': {     // 贴地低机位: 爪子慢慢放下 → 陷进去咯吱一声 → 缩回 → 再试 → 一步一步走出去
      const walkU = smooth((lt - 2.9) / 2.0), dz = lerp(-0.85, 0.35, walkU);
      dog.root.position.set(0, -0.03 * smooth((lt - 1.0) / 0.2), dz);
      dog.update(gt, { walk: lt > 2.9, walkHz: 7, wag: lt < 2.8 ? 0.4 : 1.6, eyes: lt < 1.9 ? 'worried' : lt < 2.4 ? 'wide' : 'normal', pitch: lt < 2.9 ? 0.4 : 0.15,
        headYaw: lt < 2.9 ? 0.05 : 0.15 * Math.sin(lt * 2), lookY: 1, look: 0, perk: lt > 1.9 && lt < 2.4 ? 1 : 0, tongue: false });
      // 左前爪: 悬空 → 慢慢放下 (1.0 落雪) → 1.9 猛地缩回 → 2.4 再放下
      let a = -0.9;
      if (lt < 1.0) a = lerp(-0.9, 0, smooth(lt / 1.0));
      else if (lt < 1.9) a = 0;
      else if (lt < 2.15) a = lerp(0, -1.2, smooth((lt - 1.9) / 0.15));
      else if (lt < 2.9) a = lerp(-1.2, 0, smooth((lt - 2.4) / 0.4));
      else a = D.legs[0].rotation.x;
      D.legs[0].rotation.x = a;
      // 脚印
      const pz = -0.85 + 0.08 + 0.04;
      print(-0.22, pz + 0.05, 0, false, lt > 1.0 ? 1 : 0);
      for (let i = 0; i < 8; i++) { const z = -0.6 + i * 0.16, sx = i % 2 ? 0.22 : -0.22; print(sx, z, 0, false, (dz - 0.2 - z) / 0.05); }
      burst(16, 1.0, lt, [-0.22, 0.06, pz + 0.1], [0, 1.4, 0.2], 0.7, 0.05);
      burst(12, 2.4 + 0.4, lt, [-0.22, 0.06, pz + 0.1], [0, 1.0, 0.2], 0.5, 0.045);
      if (lt > 2.9) sprayStream(20, 0.4, lt, tb => ({ on: tb > 2.9, p: [hash(Math.floor(tb * 8)) > 0.5 ? 0.22 : -0.22, 0.03, lerp(-0.85, 0.35, smooth((tb - 2.9) / 2.0)) + 0.1], v: [0, 0.8, 0.3] }), 0.04);
      girl.visible = true; girl.root.position.set(-1.4, 0, -2.6); girl.root.rotation.y = 0.5; girl.update(gt, { look: 0.6, headYaw: 0.3, nod: lt > 3 });
      camPos = [2.0, 0.42, 4.3]; camTgt = [-0.1, 0.4, -0.45]; fov = 38;
      L(() => { const [x, y] = projW([-0.22, 0.1, pz]); pop('咯吱～', x - 40, y - 140, 70, SKY, lt - 1.0); });
      L(() => { const [x, y] = projW([-0.22, 0.6, pz]); pop('凉！', x + 160, y - 120, 80, ICE, lt - 1.9); });
      L(() => pill('踩下去会陷，还会响', 540, 1300, 44, LAV, '#fff', lt - 2.4));
      L(() => pill('再试一次…… 走起！', 760, 440, 44, PINK, '#fff', lt - 3.3));
      break;
    }
    case 'sniff': {    // 中近景: 低头嗅雪 → 抬头, 一片大雪花落在鼻尖 → 对眼 → 阿嚏! → 伸舌头接雪花, 开心
      dog.root.position.set(0, 0, 0); dog.root.rotation.y = 0.55;
      const sneeze = lt > 2.55 && lt < 2.95, jerk = sneeze ? Math.sin((lt - 2.55) / 0.4 * Math.PI) : 0;
      const sn = lt < 1.5 ? Math.sin(gt * 16) * 0.05 : 0;
      dog.update(gt, {
        pitch: (lt < 1.5 ? 0.6 + sn : lt < 2.55 ? -0.1 : -0.05) + 0.45 * jerk, headYaw: lt < 1.5 ? 0.15 * Math.sin(lt * 1.7) : 0.05,
        eyes: sneeze ? 'squint' : lt < 1.5 ? 'normal' : lt < 2.55 ? 'wide' : lt > 3.3 ? 'happy' : 'normal',
        look: lt > 1.6 && lt < 2.55 ? -0.2 : 0.2, lookY: lt > 1.6 && lt < 2.55 ? 1 : 0.4, wag: lt > 3.0 ? 2.6 : 1.0, perk: sneeze ? 1 : 0, tongue: lt > 3.2, hop: lt > 3.9 ? 0.5 : 0,
      });
      noseSnow.visible = lt < 1.6;
      // 雪花: 从上方飘下, 2.2 停在鼻尖, 喷嚏时飞走
      D.headPiv.updateMatrixWorld(true); const nosePt = new THREE.Vector3(0, 0.26, 0.72); D.headPiv.localToWorld(nosePt);
      if (lt > 1.5 && lt < 2.6) {
        flake.visible = true; const f = smooth((lt - 1.5) / 0.7);
        flake.position.set(nosePt.x + 0.5 * (1 - f) * Math.sin(lt * 4), nosePt.y + 0.06 + 1.6 * (1 - f), nosePt.z + 0.05);
        flake.scale.setScalar(0.16 + 0.02 * Math.sin(lt * 6)); flake.material.rotation = lt * 1.5;
      }
      burst(30, 2.6, lt, [nosePt.x, nosePt.y, nosePt.z], [0.7, 1.2, 1.4], 1.0, 0.05);
      // 第二片雪花: 被舌头接住
      if (lt > 3.0 && lt < 3.8) { flake.visible = true; const f = smooth((lt - 3.0) / 0.7); const tp = new THREE.Vector3(0, 0.0, 0.66); D.headPiv.localToWorld(tp); flake.position.set(tp.x, tp.y + 1.2 * (1 - f), tp.z + 0.05); flake.scale.setScalar(0.12 * (1 - smooth((lt - 3.6) / 0.2))); }
      girl.root.position.set(-1.7, 0, -1.6); girl.root.rotation.y = 0.7; girl.update(gt, { look: 0.6, headYaw: 0.3, shock: sneeze });
      camPos = [2.3, 1.3, 4.7]; camTgt = [0.0, 1.0, 0.1]; fov = 36;
      L(() => pill('鼻子先检查：没有危险', 540, 1300, 44, MINT, '#fff', lt - 0.5));
      L(() => { const [x, y] = proj(D.headPiv, [0, 0.9, 0.5]); pop('阿嚏！', x + 160, y - 60, 96, RED, lt - 2.6); });
      L(() => pill('好奇心 ＞ 紧张', 760, 440, 46, PINK, '#fff', lt - 3.5));
      break;
    }
    case 'play': {     // 全景: 绕着院子撒欢跑圈 (雪花四溅) → 一头扎进雪里刨 → 抬头顶着一撮雪
      const RUN = 2.9, C = [0.3, 0, 0.5], R = 1.2;
      const ang = t => -0.6 + Math.min(t, RUN) * 2.6;
      const dpos = t => [C[0] + Math.cos(ang(t)) * R, 0, C[2] + Math.sin(ang(t)) * R * 0.8];
      if (lt < RUN) {
        const [x, , z] = dpos(lt); dog.root.position.set(x, 0, z); dog.root.rotation.y = -ang(lt) + Math.PI;
        dog.update(gt, { run: 1, wag: 3, eyes: 'happy', tongue: true, perk: 0, headYaw: 0.1 });
        sprayStream(60, 0.55, lt, (tb, k) => { const [px, , pz] = dpos(tb); const a = ang(tb); return { on: tb < RUN, p: [px, 0.1, pz], v: [Math.sin(a) * 1.2, 2.2, -Math.cos(a) * 1.0] }; }, 0.075);
        for (let i = 0; i < 26; i++) { const tb = i * 0.11; if (tb > lt) break; const [px, , pz] = dpos(tb); print(px + (i % 2 ? 0.12 : -0.12) * Math.sin(ang(tb)), pz, -ang(tb), false); }
      } else {
        const [x, , z] = dpos(RUN); dog.root.position.set(x, 0, z);
        const turn = smooth((lt - RUN) / 0.3); dog.root.rotation.y = lerp(-ang(RUN) + Math.PI, 0.35, turn);
        const dig = lt < 4.1, up = smooth((lt - 4.1) / 0.25);
        dog.update(gt, { pitch: dig ? 0.65 : lerp(0.65, -0.1, up), eyes: dig ? 'squint' : 'happy', wag: 3.4, tongue: !dig, perk: dig ? 0 : 0.5, headYaw: 0, hop: lt > 4.4 ? 0.5 : 0 });
        if (dig) { D.legs[0].rotation.x = -0.9 + 0.8 * Math.sin(gt * 22); D.legs[1].rotation.x = -0.9 + 0.8 * Math.sin(gt * 22 + Math.PI); D.bodyPivot.rotation.x = 0.2; }
        headSnow.visible = lt > 4.1;
        if (dig) sprayStream(60, 0.6, lt, (tb) => { const yaw = dog.root.rotation.y; return { on: tb > RUN + 0.3 && tb < 4.1, p: [x + Math.sin(yaw) * 0.4, 0.15, z + Math.cos(yaw) * 0.4], v: [-Math.sin(yaw) * 1.6, 2.8, -Math.cos(yaw) * 1.6] }; }, 0.08);
        for (let i = 0; i < 26; i++) { const tb = i * 0.11; const [px, , pz] = dpos(tb); print(px + (i % 2 ? 0.12 : -0.12) * Math.sin(ang(tb)), pz, -ang(tb), false); }
      }
      girl.root.position.set(-0.7, 0, -1.4); girl.root.rotation.y = 0.3;
      girl.update(gt, { wave: true, look: 0.5, headYaw: 0.3 * Math.sin(lt * 2.6), nod: true });
      camPos = [0.3, 2.8, 10.6]; camTgt = [0.3, 1.25, -0.3]; fov = 40;
      L(() => { if (lt < RUN) { const [x, y] = proj(dog.root, [0, 1.8, 0]); pop('冲呀～', x, y - 30, 64, PINK, lt - 0.4); } });
      L(() => pill('刨雪 · 打滚 · 跑圈圈', 540, 1300, 46, SKY, '#fff', lt - 3.1));
      L(() => { const [x, y] = proj(dog.root, [0, 1.95, 0.3]); pop('哈哈哈', x + 40, y - 40, 60, MINT, lt - 4.2); });
      break;
    }
    case 'cold': {     // 转折: 风大了, 狗狗站着发抖、一直抬左前爪 (脚缝结了雪球), 尾巴夹起来
      setSky('#7e9bd6', '#cfd9f0'); hemi.color.set('#e6ecff'); hemi.intensity = 1.35; sun.intensity = 1.6; sun.color.set('#e8efff');
      U.uWind.value = 2.6; U.uFall.value = 1.3;
      dog.root.position.set(0.3, 0, 0.3); dog.root.rotation.y = -0.4;
      const shiver = 0.018 * Math.sin(gt * 70);
      dog.root.position.x += shiver;
      dog.update(gt, { eyes: 'worried', wag: 0.05, perk: 0, pitch: 0.12, headYaw: lt < 2.0 ? -0.15 : -0.6 * smooth((lt - 2.0) / 0.4), look: lt < 2.0 ? 0 : -0.8, lookY: 0.3, tongue: false });
      D.tailPiv.rotation.x = -2.3; D.tailPiv.rotation.z = 0.06 * Math.sin(gt * 40);
      D.bodyPivot.scale.set(1, 0.96, 1);
      const lift = 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, (lt - 0.8) / 0.5)) * Math.PI) * (lt < 4.6 ? 1 : 1 - smooth((lt - 4.6) / 0.3));
      D.legs[0].rotation.x = -1.1 * clamp(lift) - 0.15 * Math.max(0, Math.sin(gt * 5)) * (lt > 1.3 ? 1 : 0);
      iceBalls.visible = true;
      girl.root.position.set(-1.25, 0, -0.5); girl.root.rotation.y = 0.75;
      girl.update(gt, { shock: lt > 0.6 && lt < 2.4, look: 0.6, headYaw: 0.25, reach: lt > 3.4, blow: true });
      camPos = [-0.9, 1.2, 6.6]; camTgt = [-0.05, 1.0, 0.1]; fov = 38;
      L(() => { const [x, y] = proj(dog.root, [0.55, 1.0, -0.2]); pill('发抖 → 可能是冷了', x + 150, y - 60, 40, ICE, '#fff', lt - 0.5); });
      L(() => { if (lt > 1.6) { const [px, py] = proj(D.legs[0], [0, -0.45, 0.05]); arrow(540, 1250, px - 10, py + 40, '#ffffff', lt - 1.6); pill('抬脚 → 脚缝里结了小雪球', 540, 1300, 40, SKY, '#fff', lt - 1.7); } });
      L(() => pill('融雪剂也会刺激脚垫', 760, 440, 40, LAV, '#fff', lt - 2.8));
      L(() => pill('短毛 · 小体型 · 老年和幼犬 更怕冷', 540, 1395, 38, '#ffffff', INK, lt - 3.8));
      break;
    }
    case 'care': {     // 主人给它穿上毛衣和小靴子 → 一下子精神了; 清单逐条弹出
      dog.root.position.set(0.55, 0, 0.35); dog.root.rotation.y = -0.55;
      const sw = smooth((lt - 0.5) / 0.01), swk = back(clamp((lt - 0.5) / 0.4));
      const happy = lt > 1.9;
      dog.update(gt, { eyes: happy ? 'happy' : 'normal', wag: happy ? 2.6 : 0.6, hop: lt > 2.2 ? 0.4 : 0, tongue: happy, headYaw: -0.4, look: -0.6, perk: happy ? 0.4 : 0 });
      sweater.visible = lt > 0.5; sweater.scale.setScalar(Math.max(0.01, swk));
      boots.forEach((b, i) => { const a = lt - 1.0 - i * 0.18; b.visible = a > 0; b.scale.setScalar(Math.max(0.01, back(clamp(a / 0.3)))); });
      girl.root.position.set(-0.75, 0, -0.1); girl.root.rotation.y = 0.85;
      girl.update(gt, { reach: lt > 0.2 && lt < 1.9, look: 0.6, headYaw: 0.2, nod: lt > 2.0 });
      if (sw) burst(14, 0.5, lt, [0.55, 0.9, 0.35], [0, 1.6, 0], 1.2, 0.05);
      camPos = [0.0, 2.6, 16.5]; camTgt = [-0.05, 2.2, 0]; fov = 30;
      const tips = [['① 第一次：只玩几分钟', SKY], ['② 怕冷的：穿衣服 + 鞋套', PINK], ['③ 回家：擦干脚掌、洗掉融雪剂', MINT], ['④ 别硬拉：让它自己慢慢探索', LAV]];
      L(() => card(tips, 250, lt - 0.3));
      tips.forEach(([s, c], i) => L(() => { const a = lt - 0.7 - i * 0.85; if (a < 0) return; const k = back(clamp(a / 0.35)); ctx.save(); ctx.translate(150, 343 + i * 96); ctx.scale(k, k); txt(s, 0, 0, 44, c, null, 0, 'left'); ctx.restore(); }));
      L(() => { const [x, y] = proj(dog.root, [0, 1.75, 0]); pop('暖和了！', x + 30, y - 20, 60, PINK, lt - 2.0); });
      break;
    }
    case 'why': {      // 紫色台子: 小结
      yard.visible = false; stage.visible = stageSnow.visible = stageRing.visible = true; stage.material.color.set('#c7b2f0'); girl.root.visible = false;
      setSky('#9b7ee0', '#d8c6f6'); U.uAlpha.value = 0.9;
      const drop = (1 - bounce(lt / 0.8)) * 5;
      dog.root.position.set(0, drop, 0); dog.root.rotation.y = 0.5 * Math.sin(lt * 0.6); dog.root.scale.setScalar(1.15);
      sweater.visible = true; boots.forEach(b => b.visible = true);
      dog.update(gt, { eyes: 'happy', wag: 1.6, perk: 0.2, headYaw: -0.3 * Math.sin(lt * 1.1), tilt: 0.15 * Math.sin(lt * 1.5) });
      [['愣住 ≠ 害怕：它在观察', SKY], ['发抖、抬脚：先想到冷和脚', ICE], ['哈士奇、萨摩耶等厚毛犬多半爱雪', MINT], ['一直发抖、没精神：马上回暖和的地方', RED]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 300 + i * 124, 40, '#ffffff', c, lt - 0.5 - i * 0.8)));
      camPos = [0, 2.0, 9.0]; camTgt = [0, 1.55, 0]; fov = 30;
      break;
    }
    case 'back': {     // 黄昏: 两串脚印从门口一路延伸过来; 狗狗穿着毛衣坐在她脚边, 抬头看她, 被摸摸头
      setSky('#7d6fd0', '#ffbfa3');
      hemi.color.set('#ffe2d0'); hemi.groundColor.set('#a89ad8'); hemi.intensity = 1.25; sun.color.set('#ffb27a'); sun.intensity = 2.0; sun.position.set(-7, 4, 5);
      lampLight.intensity = 3.0; porchLight.intensity = 2.0; warmMats.forEach(m => m.color.set('#ffcf7a')); lampMats.forEach(m => m.color.set('#fff3c2'));
      U.uFall.value = 0.6; U.uWind.value = 0.05; U.uSize.value = 0.26;
      sweater.visible = true; boots.forEach(b => b.visible = true);
      girl.root.position.set(-0.45, 0, 0.6); girl.root.rotation.y = 0.35;
      const pet = smooth((lt - 1.4) / 0.6);
      girl.update(gt, { armRZ: lerp(0.1, 0.55, pet), armRX: lerp(0, -0.45, pet) + 0.08 * Math.sin(gt * 4) * pet, look: 0.8, headYaw: 0.45 });
      dog.root.position.set(0.8, 0, 1.15); dog.root.rotation.y = -0.85;
      dog.update(gt, { sit: 1, lookUp: true, pitch: -0.45, eyes: pet > 0.5 ? 'happy' : 'normal', wag: 1.0, look: -0.4, lookY: -1, tilt: 0.12 });
      // 两串脚印: 从门廊到现在的位置
      for (let i = 0; i < 9; i++) { const u = i / 8; print(lerp(0.15, -0.45, u) + (i % 2 ? 0.14 : -0.14), lerp(WALLZ + 1.5, 0.35, u), 0.1, true); }
      for (let i = 0; i < 16; i++) { const u = i / 15; print(lerp(0.55, 0.75, u) + (i % 2 ? 0.1 : -0.1) + 0.08 * Math.sin(u * 9), lerp(WALLZ + 1.45, 0.9, u), 0, false); }
      hearts.forEach((h, i) => { h.visible = lt > 2.0; const u = (lt * 0.3 + i / 14) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.6, 0.8 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      const crane = smooth(lt / dur);
      camPos = [lerp(3.4, 1.8, crane), lerp(3.6, 2.4, crane), lerp(11.0, 10.2, crane)]; camTgt = [0.1, 1.55, 0.3]; fov = 36;
      sun.target.position.set(0, 0, 0);
      break;
    }
    case 'end': {
      yard.visible = false; stage.visible = stageSnow.visible = stageRing.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      U.uAlpha.value = 0.9;
      sweater.visible = true; boots.forEach(b => b.visible = true);
      girl.root.position.set(-0.75, 0, -0.3); girl.root.rotation.y = 0.25; girl.update(gt, { wave: true, look: 0.4, headYaw: 0.2 });
      dog.root.position.set(0.85, 0, 0.4); dog.root.rotation.y = -0.35;
      dog.update(gt, { hop: 0.7, eyes: 'happy', wag: 2, headYaw: 0.3 * Math.sin(lt * 2), perk: 0.3 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.4, 0.3 + u * 4.5, Math.cos(i * 1.3) * 0.8); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.6, 10.5]; camTgt = [0, 3.3, 0]; fov = 30;
      break;
    }
  }
  camera.fov = fov; camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 轻 punch-in 回弹 + 慢推 + 手持轻晃; 跑圈时轻微震动
  const push = 1 - 0.06 * (lt / dur) - 0.08 * (1 - back(lt / 0.5));
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'step' || name === 'sniff' ? 0.025 : 0.06, sh = name === 'play' && lt < 2.9 ? 0.012 : name === 'cold' ? 0.006 : 0;
  pos.x += amp * Math.sin(lt * 0.8 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.1 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  // 环境动画: 松树在风里轻摇, 雪人的围巾飘
  const wind = name === 'cold' ? 3 : 1;
  trees.forEach((c, k) => { c.rotation.z = 0.025 * wind * Math.sin(gt * 1.3 * wind + k); });
  snowman.rotation.y = -0.25 + 0.03 * Math.sin(gt * 1.1);
  snow.position.set(camTgt[0], 0, camTgt[2]);
  snow.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (window.CLEAN) return out.toDataURL('image/png');
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.55);
    ctx.save(); ctx.translate(540, 360); ctx.scale(a, a);
    ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -170, 900, 340, 40); ctx.fill(); ctx.restore();
    txt('假如狗狗第一次见到雪', 0, -62, 80, INK); txt('会发生什么？', 0, 62, 96, '#3f7fd6'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('它会害怕吗？', 540, 1520, 72, '#ffe14a', '#5a2c48', 14);
    txt('Is your dog afraid of snow?', 540, 1600, 32, '#fff', INK, 7, 'center', false);
    ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(540, 330); ctx.scale(back(lt / 0.55), back(lt / 0.55));
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -110, 900, 220, 36); ctx.fill();
    txt('下雪天，陪它踩第一脚雪吧', 0, 0, 66, '#c23f74'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家狗狗第一次见雪是什么反应？', 540, 500, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.4) / 0.4);
    txt('评论区告诉我 ↓', 540, 585, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.9) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.9) / 0.9)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
