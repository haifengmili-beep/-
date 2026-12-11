// 《狗狗为什么一听“走”就疯了？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeDogFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 兴奋起, 兴奋止, 字幕, 英文, 状态, 标签]
const SCENES = [
  [3.5, 'title', 0, 0, '', '', '', ''],
  [5.0, 'hear', 0, 20, '原因1：它真的听得懂这个字\n“走” = 出门，早就记住了', 'Reason 1: It knows the word. "Walk" means going out — learned long ago.', '耳朵竖起来了', '+20 听懂了'],
  [5.0, 'cue', 20, 45, '原因2：它还记住了一整套信号\n拿绳子、拿钥匙、换鞋', 'Reason 2: It learned the whole routine — leash, keys, shoes.', '门口坐好等', '+25 信号齐了'],
  [5.0, 'joy', 45, 75, '原因3：期待本身就让它兴奋\n大脑的奖赏系统提前“开闸”', "Reason 3: Anticipation is a thrill — the brain's reward system fires early.", '原地转圈圈', '+30 期待中'],
  [5.0, 'door', 75, 100, '门一开——\n冲！', 'The door opens — GO!', '全速前进', '兴奋值爆表'],
  [5.5, 'sniff', 100, 100, '原因4：外面全是“新消息”\n闻一闻，就知道谁来过', 'Reason 4: Outside is full of "news" — one sniff tells who was here.', '正在刷“朋友圈”', '鼻子满载'],
  [6.0, 'why', 0, 0, '对狗狗来说，散步不只是上厕所\n是它一天里最精彩的事', "For a dog, a walk isn't just a potty break — it's the best part of the day.", '', ''],
  [6.0, 'back', 100, 100, '它疯的不是“走”这个字\n是“和你一起出去”', "It's not the word it loves. It's going out with you.", '和你在一起', '幸福值 满'],
  [4.5, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#3f7fd6', LAV = '#8464c4', RED = '#e8587e';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.14, 0.45, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.4, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 客厅
const room = new THREE.Group(); scene.add(room);
const DOOR = { x: 2.3, z: -3.98, w: 1.3, h: 2.6 };
let doorPivot, doorGlow, glassMat, leashHang, keys, shoesIn;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(18, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  // 墙: 后墙中间留门洞
  const wallM = std('#eea6c4');
  const wl = mesh(new THREE.PlaneGeometry(18, 9), wallM, false, true); wl.position.set(DOOR.x - DOOR.w / 2 - 9, 4.5, -4); room.add(wl);
  const wr = mesh(new THREE.PlaneGeometry(9, 9), wallM, false, true); wr.position.set(DOOR.x + DOOR.w / 2 + 4.5, 4.5, -4); room.add(wr);
  const wt = mesh(new THREE.PlaneGeometry(DOOR.w, 9 - DOOR.h), wallM, false, true); wt.position.set(DOOR.x, DOOR.h + (9 - DOOR.h) / 2, -4); room.add(wt);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 1.5); room.add(leftW);
  const skirtB = box(18, 0.16, 0.06, '#ffffff', 0.02); skirtB.position.set(0, 0.08, -3.96); room.add(skirtB);
  // 门洞外: 亮亮的户外 (门开时可见)
  const outTex = canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd0ff'); gr.addColorStop(0.62, '#e6f4ff'); gr.addColorStop(0.62, '#8fd07a'); gr.addColorStop(1, '#6fbf62');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const cols = ['#f39cb4', '#f6cf78', '#bba3ea'];
    for (let i = 0; i < 3; i++) { g.fillStyle = cols[i]; g.fillRect(10 + i * 85, 230 - i * 30, 70, 90 + i * 30); }
  });
  doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ map: outTex, color: '#ffffff' }));
  doorGlow.position.set(DOOR.x, DOOR.h / 2, -4.06); room.add(doorGlow);
  for (const [w, h, x, y] of [[0.14, DOOR.h + 0.1, DOOR.x - DOOR.w / 2 - 0.07, DOOR.h / 2], [0.14, DOOR.h + 0.1, DOOR.x + DOOR.w / 2 + 0.07, DOOR.h / 2], [DOOR.w + 0.28, 0.14, DOOR.x, DOOR.h + 0.07]]) {
    const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.95); room.add(f);
  }
  // 门板 (铰链在左边)
  doorPivot = new THREE.Group(); doorPivot.position.set(DOOR.x - DOOR.w / 2, 0, -3.98); room.add(doorPivot);
  const panel = box(DOOR.w, DOOR.h, 0.08, '#fff4e6', 0.03); panel.position.set(DOOR.w / 2, DOOR.h / 2, 0); doorPivot.add(panel);
  for (const y of [0.75, 1.85]) { const p = box(DOOR.w * 0.7, 0.75, 0.03, '#f6dfc6', 0.02); p.position.set(DOOR.w / 2, y, 0.05); doorPivot.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 16, 12), std('#f2c14e', { metalness: 0.4, roughness: 0.35 })); knob.position.set(DOOR.w - 0.16, 1.15, 0.1); doorPivot.add(knob);
  const heartSign = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: heartTex, transparent: true })); heartSign.position.set(DOOR.w / 2, 2.25, 0.07); doorPivot.add(heartSign);
  // 门边: 挂钩 + 牵引绳, 小柜子 + 钥匙, 门垫 + 小白鞋
  const hookBar = box(0.7, 0.1, 0.08, '#b98252', 0.03); hookBar.position.set(1.05, 2.05, -3.94); room.add(hookBar);
  leashHang = new THREE.Group(); leashHang.position.set(1.05, 1.98, -3.88); room.add(leashHang);
  const loop = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), std('#ff6f91')); loop.position.y = -0.17; leashHang.add(loop);
  const strap = box(0.06, 0.6, 0.04, std('#ff6f91'), 0.02); strap.position.y = -0.6; leashHang.add(strap);
  const clipM = box(0.08, 0.12, 0.06, std('#d9d9e0', { metalness: 0.5, roughness: 0.3 }), 0.02); clipM.position.y = -0.95; leashHang.add(clipM);
  const cab = box(0.9, 0.9, 0.5, '#c9b3f0', 0.06); cab.position.set(0.55, 0.45, -3.7); room.add(cab);
  const cabTop = box(0.96, 0.06, 0.56, '#ffffff', 0.02); cabTop.position.set(0.55, 0.93, -3.7); room.add(cabTop);
  const tray = mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.06, 24), std('#7fb6ec')); tray.position.set(0.4, 0.99, -3.65); room.add(tray);
  keys = new THREE.Group(); keys.position.set(0.4, 1.05, -3.65); room.add(keys);
  const ring = mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 16), std('#f2c14e', { metalness: 0.5, roughness: 0.3 })); ring.rotation.x = Math.PI / 2; keys.add(ring);
  for (const [x, a] of [[0.08, 0.3], [-0.06, -0.5]]) { const k = box(0.05, 0.02, 0.16, std('#d0d4dc', { metalness: 0.5, roughness: 0.3 }), 0.01); k.position.set(x, 0, 0.08); k.rotation.y = a; keys.add(k); }
  const mat = box(1.2, 0.03, 0.7, '#7fc8a9', 0.02); mat.position.set(DOOR.x, 0.015, -3.4); room.add(mat);
  shoesIn = new THREE.Group(); shoesIn.position.set(DOOR.x + 0.2, 0, -3.35); room.add(shoesIn);
  for (const sx of [-1, 1]) { const s = box(0.24, 0.13, 0.36, '#f4f4f8', 0.05); s.position.set(sx * 0.16, 0.1, 0); shoesIn.add(s); const so = box(0.25, 0.035, 0.37, '#ff8fab', 0.01); so.position.set(sx * 0.16, 0.035, 0); shoesIn.add(so); }
  // 窗户 + 窗外马卡龙小城 + 窗帘
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), glassMat); glass.position.set(-1.8, 3.0, -3.98); room.add(glass);
  for (const [w, h, x, y] of [[2.5, 0.14, -1.8, 3.85], [2.5, 0.14, -1.8, 2.15], [0.14, 1.84, -3.05, 3.0], [0.14, 1.84, -0.55, 3.0], [0.08, 1.6, -1.8, 3.0]]) {
    const f = box(w, h, 0.12, '#ffffff', 0.03); f.position.set(x, y, -3.92); room.add(f);
  }
  // 天蓝沙发 + 抱枕
  const sofaM = std('#86bdf0');
  const sb = box(2.8, 0.6, 1.1, sofaM, 0.12); sb.position.set(-1.8, 0.4, -3.3); room.add(sb);
  const sr = box(2.8, 0.9, 0.35, sofaM, 0.12); sr.position.set(-1.8, 1.05, -3.75); room.add(sr);
  for (const x of [-3.3, -0.3]) { const a = box(0.35, 0.95, 1.1, sofaM, 0.12); a.position.set(x, 0.48, -3.3); room.add(a); }
  for (const [x, c] of [[-2.5, '#ff8fab'], [-1.1, '#fff6ea']]) { const p = box(0.6, 0.55, 0.22, c, 0.12); p.position.set(x, 0.95, -3.45); p.rotation.z = (x < -2 ? 0.15 : -0.15); room.add(p); }
  // 绿植
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-3.95, 0.25, -3.4); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.85, 0.13, '#5aae73', 0.04); l.position.set(-4.08 + i * 0.05, 0.85, -3.4); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  // 地毯 (奶黄 + 天蓝) + 狗窝
  const rug = mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 48), std('#fff3c9'), false, true); rug.position.set(-0.3, 0.015, 0.6); room.add(rug);
  const rug2 = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.035, 48), std('#bfe3f7'), false, true); rug2.position.set(-0.3, 0.02, 0.6); room.add(rug2);
  const bedRim = mesh(new THREE.TorusGeometry(0.78, 0.2, 12, 32), std('#ff9fbd')); bedRim.rotation.x = Math.PI / 2; bedRim.position.set(-0.6, 0.2, 0.7); room.add(bedRim);
  const bedIn = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 32), std('#ffe3ec')); bedIn.position.set(-0.6, 0.08, 0.7); room.add(bedIn);
  const toy = box(0.32, 0.1, 0.12, '#ffd76a', 0.04); toy.position.set(0.7, 0.07, 1.4); toy.rotation.y = 0.6; room.add(toy);
}

// ------------------------------------------------------------------ 户外街道 (晴天 / 夕阳)
const town = new THREE.Group(); scene.add(town);
const clouds = [], trees = [], flowers = [];
let lampLight, bench;
{
  const grass = mesh(new THREE.PlaneGeometry(120, 60), std('#8fd07a'), false, true); grass.rotation.x = -Math.PI / 2; grass.position.z = -10; town.add(grass);
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f6dfbd'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4c69e'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(60, 1);
  const walk = mesh(new THREE.PlaneGeometry(120, 2.0), std('#ffffff', { map: tile }), false, true); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.01, 0); town.add(walk);
  const curb = box(120, 0.1, 0.12, '#ffffff', 0.02); curb.position.set(0, 0.05, 1.05); town.add(curb);
  const winTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,170,230,0.55)'; for (let y = 20; y < h - 20; y += 44) for (let x = 16; x < w - 20; x += 40) g.fillRect(x, y, 24, 28); });
  const cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea', '#ffb38a'], r = rng(21);
  for (let i = 0; i < 26; i++) {
    const x = -30 + i * 2.6, hgt = 2.6 + r() * 3.2, c = cols[i % cols.length];
    const b = mesh(rbox2(2.2, hgt, 1.8), std('#ffffff', { map: winTex, color: c }), true, true); b.position.set(x, hgt / 2, -6.5 - r() * 1.5); town.add(b);
    const roof = box(2.4, 0.25, 2.0, '#ffffff', 0.06); roof.position.set(x, hgt + 0.12, b.position.z); town.add(roof);
  }
  for (let i = 0; i < 12; i++) {   // 行道树: 树干 + 方块树冠
    const g = new THREE.Group(); g.position.set(-24 + i * 4.3 + (i % 2) * 0.6, 0, -2.0); town.add(g);
    const trunk = box(0.25, 1.4, 0.25, '#b98252', 0.04); trunk.position.y = 0.7; g.add(trunk);
    const crown = new THREE.Group(); crown.position.y = 1.7; g.add(crown);
    const c1 = box(1.3, 1.1, 1.3, i % 3 === 1 ? '#ff9fbd' : '#6cc27a', 0.25); crown.add(c1);
    const c2 = box(0.8, 0.7, 0.8, i % 3 === 1 ? '#ffc2d6' : '#8fd68f', 0.2); c2.position.set(0.25, 0.65, 0.1); crown.add(c2);
    trees.push(crown);
  }
  for (let i = 0; i < 70; i++) {   // 小花
    const f = box(0.1, 0.1, 0.1, ['#ff8fab', '#ffd76a', '#ffffff', '#bba3ea'][i % 4], 0.03);
    f.position.set(-20 + r() * 40, 0.08, (r() < 0.5 ? -1.4 - r() * 3 : 1.4 + r() * 2.5)); town.add(f); flowers.push(f);
  }
  for (let i = 0; i < 7; i++) {   // 云
    const g = new THREE.Group(); g.position.set(-20 + i * 7, 9 + (i % 3) * 1.2, -14); town.add(g);
    for (const [x, y, s] of [[0, 0, 1.6], [1.1, 0.25, 1.2], [-1.1, 0.1, 1.1], [0.4, 0.7, 1.0]]) { const c = mesh(rbox2(s * 1.4, s, s), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35 }), false, false); c.position.set(x, y, 0); g.add(c); }
    clouds.push(g);
  }
  // 路灯 (夕阳段会亮) + 长椅
  const lamp = new THREE.Group(); lamp.position.set(1.8, 0, -1.3); town.add(lamp);
  const pole = box(0.12, 2.8, 0.12, '#6b6f8a', 0.03); pole.position.y = 1.4; lamp.add(pole);
  const head_ = box(0.4, 0.3, 0.4, '#6b6f8a', 0.06); head_.position.y = 2.9; lamp.add(head_);
  const bulb = mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3c2' })); bulb.position.y = 2.7; lamp.add(bulb);
  lampLight = new THREE.PointLight('#ffd28a', 0, 7); lampLight.position.set(1.8, 2.6, -1.0); town.add(lampLight);
  bench = new THREE.Group(); bench.position.set(-0.4, 0, -1.4); town.add(bench);
  const seat = box(1.8, 0.1, 0.5, '#e8a066', 0.03); seat.position.y = 0.55; bench.add(seat);
  const backB = box(1.8, 0.4, 0.08, '#e8a066', 0.03); backB.position.set(0, 0.9, -0.22); bench.add(backB);
  for (const x of [-0.75, 0.75]) { const l = box(0.08, 0.55, 0.45, '#6b6f8a', 0.02); l.position.set(x, 0.27, 0); bench.add(l); }
}
const sniffSpot = new THREE.Group(); sniffSpot.position.set(6.2, 0, -1.25); town.add(sniffSpot);
{
  const bush = box(0.9, 0.7, 0.8, '#5fb86e', 0.25); bush.position.set(0.35, 0.35, -0.3); sniffSpot.add(bush);
  const bush2 = box(0.6, 0.5, 0.6, '#7cc98f', 0.2); bush2.position.set(0.75, 0.6, -0.1); sniffSpot.add(bush2);
  const hyd = box(0.32, 0.6, 0.32, '#ff6f6f', 0.08); hyd.position.set(-0.1, 0.3, 0.2); sniffSpot.add(hyd);
  const cap_ = box(0.38, 0.12, 0.38, '#e8455f', 0.05); cap_.position.set(-0.1, 0.66, 0.2); sniffSpot.add(cap_);
  for (const sx of [-1, 1]) { const n = box(0.12, 0.12, 0.14, '#e8455f', 0.03); n.position.set(-0.1 + sx * 0.2, 0.38, 0.2); sniffSpot.add(n); }
}
function rbox2(w, h, d) { return box(w, h, d, '#fff', Math.min(0.12, h / 3)).geometry; }

// ------------------------------------------------------------------ 台子 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
const stageRing = mesh(new THREE.TorusGeometry(2.45, 0.06, 8, 64), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5 })); stageRing.rotation.x = Math.PI / 2; stageRing.position.y = 0.01; scene.add(stageRing);

// ------------------------------------------------------------------ 角色
const girl = makeGirl('E2'); scene.add(girl.root);
const dogW = makeDogFor('E2'); scene.add(dogW.root);
const dog = { root: dogW.root, update: (t, o) => dogW.update(t, o), collar: v => dogW.raw.collar(v), raw: dogW.raw };
// 牵引绳 (手 → 项圈, 带下垂弧度)
const leashMat = std('#ff6f91', { roughness: 0.5 });
let leash = new THREE.Mesh(new THREE.BufferGeometry(), leashMat); leash.castShadow = true; scene.add(leash);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function setLeash(sag = 0.35) {
  girl.root.updateMatrixWorld(true); dog.root.updateMatrixWorld(true);
  girl.hand(1, _a); dog.collar(_b);
  const mid = _a.clone().lerp(_b, 0.5); mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(_a.clone(), mid, _b.clone());
  leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(curve, 24, 0.028, 6, false); leash.visible = true;
}
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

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
  ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); ctx.fill(); ctx.restore();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.35)), col, '#ffffff', 12); }
function bubble(s, x, y, size, age, tailDir = 1) {   // 对话气泡
  if (age < 0) return;
  const k = back(age / 0.4); y += 6 * Math.sin(age * 2.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.shadowColor = 'rgba(66,38,63,0.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2.2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tailDir * w * 0.12, h / 2 - 4); ctx.lineTo(tailDir * w * 0.3, h / 2 + 30); ctx.lineTo(tailDir * w * 0.3 - tailDir * 34, h / 2 - 4); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); txt(s, 0, 3, size, INK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , state, tag] = sc;
  if (!state) return;
  const isBack = name === 'back';
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.75)))));
  const x = 40, y = 330;
  txt(isBack ? '幸福值' : '兴奋值', x, y, 48, '#fff', INK, 9, 'left');
  txt(isBack ? 'HAPPINESS' : 'EXCITEMENT', x, y + 40, 22, '#fff', INK, 5, 'left');
  const ns = 104 * (0.75 + 0.25 * back(lt / 0.45));
  const col = v >= 100 ? '#ffe14a' : '#fff';
  txt(String(v), x, y + 118, ns, col, INK, 11, 'left');
  ctx.font = `bold ${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 136, 46, col, INK, 8, 'left');
  // 进度条
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 190, 280, 22, 11); ctx.fill();
  ctx.fillStyle = v >= 100 ? '#ffd23f' : '#ff7aa6'; ctx.beginPath(); ctx.roundRect(x + 3, y + 193, Math.max(16, 274 * v / 100), 16, 8); ctx.fill();
  txt(`状态：${state}`, x, y + 252, 34, '#fff', INK, 7, 'left');
  ctx.fillStyle = isBack ? MINT : RED; ctx.font = `bold 30px ${FONT}`; const tw = ctx.measureText(tag).width + 44;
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
function zzz(x, y, gt) {
  for (let i = 0; i < 3; i++) {
    const u = ((gt * 0.45) + i / 3) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * u);
    txt('Z', x + 40 * u + i * 6 + 10 * Math.sin(u * 6), y - 150 * u, 40 + 26 * u, '#ffffff', LAV, 8);
  }
  ctx.globalAlpha = 1;
}
function scentLine(x0, y0, x1, y1, col, gt, prog) {   // 气味线: 从地面弯弯曲曲升起
  ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85;
  ctx.beginPath();
  const n = 30;
  for (let i = 0; i <= n * prog; i++) {
    const u = i / n, x = lerp(x0, x1, u) + 26 * Math.sin(u * 9 - gt * 4), y = lerp(y0, y1, u);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke(); ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);

function setup(name, lt, dur, gt) {
  room.visible = true; town.visible = false; stage.visible = stageRing.visible = false;
  girl.root.visible = true; dog.root.visible = true; leash.visible = false; leashHang.visible = true;
  hearts.forEach(h => h.visible = false);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); lampLight.intensity = 0;
  setSky('#79b6f0', '#cfe6fb');
  doorPivot.rotation.y = 0; doorGlow.material.color.set('#ffffff');
  keys.position.set(0.4, 1.05, -3.65); keys.rotation.set(0, 0, 0); keys.visible = true;
  const bedPos = [-0.6, 0.06, 0.7];
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], fov = 30;
  switch (name) {
    case 'title': {   // 全景: 狗在窝里睡觉, 主人在门边
      dog.root.position.set(...bedPos); dog.root.rotation.y = 0.5;
      dog.update(gt, { lie: 1, eyes: 'sleep', headYaw: 0.1, look: 0 });
      girl.root.position.set(1.6, 0, -2.6); girl.root.rotation.y = -0.35; girl.update(gt, { headYaw: -0.3, look: -0.5 });
      camPos = [0.2, 3.4, 10.5]; camTgt = [0.2, 1.3, -0.8]; fov = 34;
      L(() => { const [x, y] = proj(dog.root, [0.3, 1.5, 0.3]); zzz(x + 50, y, gt); });
      break;
    }
    case 'hear': {    // 贴地低机位: “走～” → 耳朵一抖 → 睁眼 → 起身歪头
      girl.root.position.set(1.7, 0, -2.5); girl.root.rotation.y = -0.6;
      girl.update(gt, { headYaw: -0.2, look: -0.6, nod: lt > 0.4 && lt < 1.2 });
      const wake = smooth((lt - 2.0) / 0.35), up = smooth((lt - 2.5) / 0.6);
      dog.root.position.set(...bedPos); dog.root.position.y = 0.06; dog.root.rotation.y = lerp(0.1, 0.45, up);
      const flick = lt > 1.2 && lt < 1.6 ? Math.sin((lt - 1.2) / 0.4 * Math.PI) * 0.6 : 0;
      dog.update(gt, {
        lie: 1 - up, eyes: wake > 0.5 ? 'wide' : 'sleep', perk: Math.max(flick, wake), wag: lerp(0.3, 2.2, up),
        headYaw: lerp(0.1, 0.45, wake), tilt: up * 0.35 * Math.sin(lt * 2.2), pitch: lerp(0, -0.2, wake), look: 0.8 * wake, tongue: up > 0.5,
      });
      camPos = [-1.9, 1.2, 6.8]; camTgt = [0.1, 1.15, -1.0]; fov = 36;
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('走～', x, y, 60, lt - 0.4, -1); });
      L(() => { if (lt > 1.2 && lt < 1.9) { const [x, y] = proj(dog.root, [0.5, 1.3, 0.3]); pop('抖', x + 60, y, 54, LAV, lt - 1.2); } });
      L(() => { const [x, y] = proj(dog.root, [0, 1.75, 0.3]); pop('!', x + 90, y - 40, 130, '#ff3d6e', lt - 2.0); });
      L(() => pill('听到关键词：“走”', 540, 1300, 44, PINK, '#fff', lt - 2.7));
      if (lt < 2.0) L(() => { const [x, y] = proj(dog.root, [0.3, 1.5, 0.3]); ctx.globalAlpha = clamp((2.0 - lt) / 0.3); zzz(x + 30, y, gt); ctx.globalAlpha = 1; });
      break;
    }
    case 'cue': {     // 狗冲到门口坐好, 主人拿绳子 / 钥匙 / 换鞋
      const run = smooth(lt / 1.1);
      const dx = lerp(-0.2, 2.05, run), dz = lerp(0.5, -1.65, run);
      dog.root.position.set(dx, 0, dz); dog.root.rotation.y = lt < 1.1 ? 2.3 : lerp(2.3, 0.25, smooth((lt - 1.1) / 0.45));
      dog.update(gt, { run: lt < 1.1 ? 1 : 0, sit: smooth((lt - 1.2) / 0.3), wag: 2.4, headYaw: lt < 1.2 ? 0 : -0.75, pitch: -0.35, eyes: lt > 3.6 ? 'happy' : 'wide', look: 0.2, lookY: -1, hop: lt > 1.5 ? 0.25 : 0 });
      girl.root.position.set(1.05, 0, -3.0); girl.root.rotation.y = lerp(0, 0.35, smooth((lt - 1.4) / 0.6));
      const grab = smooth((lt - 0.6) / 0.5);
      girl.update(gt, { armRX: lt < 1.4 ? -2.6 * grab : lerp(-2.6, -0.5, smooth((lt - 1.4) / 0.4)), armRZ: 0.15,
        armLX: lt > 2.0 && lt < 3.0 ? -0.9 * Math.sin((lt - 2.0) * Math.PI) : 0, headYaw: lt < 1.4 ? 0.1 : 0.5, look: 0.6, nod: lt > 3.6 });
      leashHang.visible = lt < 1.05;
      if (lt >= 1.05) setLeash(0.55);
      if (lt > 2.0) { keys.visible = true; girl.root.updateMatrixWorld(true); const hp = girl.hand(0, new THREE.Vector3()); keys.position.copy(hp); keys.rotation.z = 0.5 * Math.sin(gt * 12); }
      camPos = [0.9, 1.7, 4.4]; camTgt = [1.75, 1.3, -2.4]; fov = 40;
      L(() => { const [x, y] = proj(girl.root, [0.9, 2.9, 0]); pill('拿牵引绳 ✓', clamp(x, 380, 880), y, 40, SKY, '#fff', lt - 1.1); });
      L(() => { const [x, y] = proj(girl.root, [-0.9, 2.3, 0]); pill('拿钥匙 ✓', clamp(x, 440, 880), y, 40, LAV, '#fff', lt - 2.2); });
      L(() => { const [x, y] = projW([DOOR.x + 0.2, 0.5, -3.35]); pill('换鞋 ✓', clamp(x, 380, 880), y + 40, 40, MINT, '#fff', lt - 3.2); });
      L(() => pill('三个信号 = 要出门了！', 540, 1300, 44, PINK, '#fff', lt - 3.9));
      break;
    }
    case 'joy': {     // 低角度环绕: 原地转圈、蹦、尾巴摇成螺旋桨
      dog.root.position.set(1.2, 0, -1.7); dog.root.rotation.y = gt * 5.2;
      dog.update(gt, { hop: 1, wag: 3.2, eyes: 'happy', perk: 0.6, tongue: true, headYaw: 0.2 * Math.sin(gt * 5) });
      girl.root.position.set(1.6, 0, -3.0); girl.root.rotation.y = 0.0;
      girl.update(gt, { armRX: -0.5, armRZ: 0.15, armLX: -0.4, look: 0.3, headYaw: -0.2, nod: true });
      setLeash(0.4);
      const ang = -0.5 + 0.35 * (lt / dur);
      camPos = [1.3 + Math.sin(ang) * 6.8, 1.2, -2.0 + Math.cos(ang) * 6.8]; camTgt = [1.4, 1.3, -2.3]; fov = 40;
      L(() => { const [x, y] = proj(dog.root, [0, 1.9, 0]); pop('转圈圈～', clamp(x, 200, 880), y - 30, 64, PINK, lt - 0.6); });
      L(() => pill('期待感 ↑↑', 290, 1180, 46, LAV, '#fff', lt - 1.6));
      L(() => pill('奖赏系统 · 多巴胺 ↑', 650, 1290, 42, SKY, '#fff', lt - 2.5));
      L(() => { const [x, y] = proj(dog.root, [0, 0.9, -0.9]); pop('尾巴 ×3', clamp(x + 160, 200, 880), y + 80, 48, RED, lt - 3.4); });
      break;
    }
    case 'door': {    // 开门 → 光涌进来 → 户外跟拍狂奔
      const IN = 1.6;
      if (lt < IN) {
        const op = smooth((lt - 0.25) / 0.9);
        doorPivot.rotation.y = -1.7 * op;
        doorGlow.material.color.setScalar(1 + op * 0.6);
        girl.root.position.set(1.3, 0, -3.25); girl.root.rotation.y = Math.PI - 0.4; girl.update(gt, { armRX: -1.0, armRZ: 0.2, armLX: -1.3 * (1 - op), look: 0 });
        dog.root.position.set(2.55, 0, -2.85); dog.root.rotation.y = Math.PI + 0.15;
        dog.update(gt, { hop: 1, wag: 3, perk: 0.7, eyes: 'wide', lookUp: true });
        setLeash(0.35);
        const push = smooth(lt / IN);
        camPos = [2.2, lerp(1.7, 1.55, push), lerp(3.4, 1.1, push)]; camTgt = [DOOR.x, 1.25, -4.2]; fov = 40;
        hemi.intensity = 1.5 + op * 0.8;
        L(() => { ctx.fillStyle = `rgba(255,252,235,${clamp((lt - 1.1) / 0.5) * 0.95})`; ctx.fillRect(0, 0, W, H); });
        L(() => pop('咔哒', 800, 540, 64, LAV, lt - 0.25));
      } else {
        room.visible = false; town.visible = true;
        const u = lt - IN, dx = -3 + 2.3 * u;
        dog.root.position.set(dx, 0, 0.15); dog.root.rotation.y = 1.25;
        dog.update(gt, { run: 1, wag: 3, perk: 0, eyes: 'happy', tongue: true, headYaw: 0.15, pitch: -0.1 });
        girl.root.position.set(dx - 1.45, 0, -0.1); girl.root.rotation.y = 1.3;
        girl.update(gt, { walk: true, walkHz: 12, walkAmp: 0.6, armRX: -1.25, armRZ: 0.05, armLX: 0.5 * Math.sin(gt * 12), blow: true, look: 0.6, headYaw: 0.2, shock: u < 1.4 });
        girl.root.rotation.z = -0.12;
        setLeash(0.05);
        camPos = [dx - 0.3, 1.5, 9.6]; camTgt = [dx - 0.3, 1.35, 0]; fov = 36;
        L(() => {   // 速度线
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineCap = 'round';
          for (let i = 0; i < 9; i++) { const y = 700 + i * 70, off = ((gt * 1600 + i * 377) % 1500); ctx.lineWidth = 6 + (i % 3) * 2; ctx.beginPath(); ctx.moveTo(W - off, y); ctx.lineTo(W - off + 160 + (i % 4) * 40, y); ctx.stroke(); }
        });
        L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('慢点慢点！', clamp(x, 220, 860), y, 46, u - 0.5, 1); });
        L(() => pill('兴奋值 100%', 700, 560, 56, '#ff3d6e', '#fff', u - 0.2));
        L(() => { if (u < 0.4) { ctx.fillStyle = `rgba(255,252,235,${0.95 * (1 - u / 0.4)})`; ctx.fillRect(0, 0, W, H); } });
      }
      break;
    }
    case 'sniff': {   // 树下埋头闻, 气味线升起变成“消息”
      room.visible = false; town.visible = true;
      const treeX = 6.2;
      dog.root.position.set(treeX - 1.05, 0, -0.95); dog.root.rotation.y = 1.35;
      const sn = Math.sin(gt * 14) * 0.05;
      dog.update(gt, { pitch: 0.55 + sn, headYaw: 0.25 * Math.sin(lt * 0.9), wag: 1.2, eyes: lt % 2.2 < 1.5 ? 'happy' : 'normal', tongue: false, look: 0.3, lookY: 1 });
      girl.root.position.set(treeX - 3.0, 0, -0.3); girl.root.rotation.y = 0.9;
      girl.update(gt, { armRX: -0.6, armRZ: 0.1, look: 0.7, headYaw: 0.35 });
      setLeash(0.5);
      camPos = [treeX + 1.0, 1.15, 5.6]; camTgt = [treeX - 1.6, 1.0, -0.9]; fov = 40;
      const msgs = [['小白 2小时前来过', SKY, [-0.5, 1.6], 0.8], ['有只猫路过 ！', LAV, [0.4, 2.3], 1.8], ['谁掉了半根烤肠？', RED, [-0.3, 3.0], 2.8]];
      msgs.forEach(([s, c, [ox, oy], t0]) => L(() => {
        const [x0, y0] = proj(dog.root, [0, 0.1, 0.9]); const [x1, y1] = proj(dog.root, [ox, oy, 0.6]);
        const p = smooth((lt - t0) / 0.6); if (p <= 0) return;
        scentLine(x0, y0, clamp(x1, 220, 860), y1 + 40, c, gt, p);
        pill(s, clamp(x1, 230, 850), y1, 40, c, '#fff', lt - t0 - 0.5);
      }));
      L(() => pill('嗅觉受体：狗 ≈ 3亿 · 人 ≈ 600万', 540, 1300, 38, '#ffffff', INK, lt - 3.7));
      L(() => { const [x, y] = proj(dog.root, [0, 1.2, 1.0]); if (lt % 1.1 < 0.6) pop('嗅嗅', clamp(x + 130, 200, 880), y - 40, 46, MINT, (lt % 1.1)); });
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = stageRing.visible = true; stage.material.color.set('#c7b2f0'); girl.root.visible = false;
      setSky('#a98ae0', '#d8c6f6');
      const drop = (1 - bounce(lt / 0.8)) * 5;
      dog.root.position.set(0, drop, 0); dog.root.rotation.y = 0.5 * Math.sin(lt * 0.6);
      dog.root.scale.setScalar(1.15);
      dog.update(gt, { eyes: 'happy', wag: 1.6, perk: 0.2, headYaw: -0.3 * Math.sin(lt * 1.1), tilt: 0.15 * Math.sin(lt * 1.5) });
      [['听得懂“走”：词语 = 出门', SKY], ['记住信号：绳子 · 钥匙 · 鞋', LAV], ['期待：大脑提前开心', PINK], ['外面：闻新消息 + 放放电', MINT]]
        .forEach(([s, c], i) => L(() => pill(s, 540, 300 + i * 124, 42, '#ffffff', c, lt - 0.5 - i * 0.8)));
      camPos = [0, 2.0, 9.0]; camTgt = [0, 1.55, 0]; fov = 30;
      break;
    }
    case 'back': {    // 夕阳下, 狗坐在主人脚边抬头看她, 被摸摸头
      room.visible = false; town.visible = true;
      setSky('#f6a07a', '#ffd9b0');
      hemi.color.set('#ffe0c8'); hemi.groundColor.set('#d79a9a'); hemi.intensity = 1.35; sun.color.set('#ffb070'); sun.intensity = 2.4; sun.position.set(-7, 4, 5);
      lampLight.intensity = 2.5;
      girl.root.position.set(-0.55, 0, -0.2); girl.root.rotation.y = 0.35;
      const pet = smooth((lt - 1.4) / 0.6);
      girl.update(gt, { armRZ: lerp(0.1, 0.55, pet), armRX: lerp(0, -0.45, pet) + 0.08 * Math.sin(gt * 4) * pet, look: 0.8, headYaw: 0.45, nod: false });
      dog.root.position.set(0.75, 0, 0.45); dog.root.rotation.y = -0.85;
      dog.update(gt, { sit: 1, lookUp: true, pitch: -0.45, eyes: pet > 0.5 ? 'happy' : 'normal', wag: 1.0, look: -0.4, lookY: -1, tilt: 0.12 });
      leash.visible = false;
      hearts.forEach((h, i) => { h.visible = lt > 2.0; const u = (lt * 0.3 + i / 14) % 1; h.position.set(0.1 + Math.sin(i * 2.1) * 1.6 + 0.2 * Math.sin(lt * 2 + i), 0.8 + u * 3.6, 0.2 + Math.cos(i) * 0.6); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0.3, 1.8, 9.0]; camTgt = [0.1, 1.5, 0]; fov = 34;
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = stageRing.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      girl.root.position.set(-0.75, 0, -0.3); girl.root.rotation.y = 0.25; girl.update(gt, { wave: true, armRZ: 0.1, look: 0.4, headYaw: 0.2 });
      dog.root.position.set(0.85, 0, 0.4); dog.root.rotation.y = -0.35;
      dog.update(gt, { hop: 0.7, eyes: 'happy', wag: 2, headYaw: 0.3 * Math.sin(lt * 2), perk: 0.3 });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.35 + i / 14) % 1; h.position.set(Math.sin(i * 2.1) * 2.4, 0.3 + u * 4.5, Math.cos(i * 1.3) * 0.8); h.scale.setScalar(0.32 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [0, 1.6, 10.5]; camTgt = [0, 2.9, 0]; fov = 30;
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
  // 镜头: 轻 punch-in 回弹 + 慢推 + 手持轻晃 (户外奔跑时加一点震动)
  const push = 1 - 0.06 * (lt / dur) - 0.08 * (1 - back(lt / 0.5));
  const run = name === 'door' && lt > 1.6;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.06, sh = run ? 0.025 : 0;
  pos.x += amp * Math.sin(lt * 0.8 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.1 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt); camera.updateMatrixWorld();
  // 环境动画
  trees.forEach((c, k) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + k); c.scale.setScalar(1 + 0.015 * Math.sin(gt * 2 + k)); });
  clouds.forEach((c, k) => { c.position.x = -20 + k * 7 + ((gt * 0.4) % 7); });
  flowers.forEach((f, k) => { f.rotation.y = gt * 1.5 + k; f.position.y = 0.08 + 0.02 * Math.sin(gt * 3 + k); });
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  if (window.CLEAN) return out.toDataURL('image/png');   // 图文用: 只要干净的 3D 画面
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.55);
    ctx.save(); ctx.translate(540, 430); ctx.scale(a, a);
    ctx.save(); ctx.shadowColor = 'rgba(66,38,63,0.3)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -170, 880, 340, 40); ctx.fill(); ctx.restore();
    txt('狗狗一听到“走”', 0, -62, 84, INK); txt('为什么就疯了？', 0, 62, 92, '#ee7a3c'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('一个字，就能把它从梦里叫醒', 540, 690, 48, '#fff', INK, 10);
    ctx.globalAlpha = 1;
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(540, 400); ctx.scale(back(lt / 0.55), back(lt / 0.55));
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -110, 860, 220, 36); ctx.fill();
    txt('今天，带它出去走走吧', 0, 0, 70, '#c23f74'); ctx.restore();
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家狗狗听到哪个词会疯？', 540, 575, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1.4) / 0.4);
    txt('评论区告诉我 ↓', 540, 665, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.9) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.9) / 0.9)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
