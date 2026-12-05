// 《狗狗睡着了为什么会抽抽？它梦到了什么？》 3D 版 — 现实卧室 + 梦境公园两个场景, 梦境段右下角插入"现实"小窗.
// window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makeDog, makeOwner } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();

// ------------------------------------------------------------------ 剧本
// 名字 -> [抽抽次数起, 止, 字幕, 英文, 睡眠阶段, 梦境]
const SCRIPT = {
  title: [0, 0, '', '', '', ''],
  sleep: [0, 0, '狗狗一天要睡12到14个小时\n刚睡着时，呼吸又慢又稳', 'Adult dogs sleep about 12–14 hours a day. At first, breathing is slow and steady.', '浅睡', '还没开始'],
  rem: [0, 6, '大约20分钟后进入快速眼动睡眠\n眼皮底下，眼珠开始乱转', 'About 20 minutes in, REM sleep begins. The eyes dart under the lids.', 'REM 快速眼动', '加载中…'],
  paddle: [6, 25, '接着腿开始“空中跑步”\n还会哼哼唧唧', "Then the legs start 'running' in midair, with little whimpers.", 'REM 快速眼动', '开始播放'],
  ball: [25, 48, '它在梦里干嘛？\n很可能在重播白天：追球！', "What's it dreaming? Most likely a replay of the day: chasing the ball!", 'REM 快速眼动', '追球'],
  cat: [48, 70, '梦里追猫追得正起劲……\n猫一回头，当场认怂', 'Chasing the cat in the dream… the cat turns around. Instant retreat.', 'REM 快速眼动', '追猫（失败）'],
  feast: [70, 92, '梦到天上掉骨头\n现实里：吧唧吧唧舔嘴', "Bones raining from the sky? In real life: lip-smacking.", 'REM 快速眼动', '天降骨头'],
  bark: [92, 120, '梦里有个快递盒走过来\n现实：闭着眼睛“汪”了一声', 'A box walks up in the dream. In real life: one sleepy "woof".', 'REM 快速眼动', '保卫家门'],
  why: [0, 0, '为什么会抽？做梦时大脑在喊“跑！”\n脑干会把指令拦下，但拦不严', 'Why the twitching? In REM the brain says "run!" The brainstem blocks it — mostly.', '', ''],
  rbd: [0, 0, '少数狗的闸门会失灵\n睡着后真的爬起来跑、咬、撞东西', 'In a few dogs the gate fails (REM sleep behavior disorder): they run, bite or bump into things while asleep.', '', ''],
  tip: [0, 0, '抽几下是正常的，别去摇它\n想叫醒，就轻轻喊它名字', "A few twitches are normal. Don't shake it — just say its name softly.", '', ''],
  you: [120, 126, '有心理学家推测：狗狗梦里最常见的\n可能就是你', 'Some psychologists think the thing dogs dream about most might be you.', 'REM 快速眼动', '你'],
  wake: [0, 0, '醒来的第一件事：找你', 'First thing after waking up: find you.', '', ''],
  end: [0, 0, '', '', '', ''],
};
const SCENES = TL.scenes.map(([n, d]) => [d, n, ...SCRIPT[n]]);
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DREAM = new Set(['ball', 'cat', 'feast', 'you']);
const DANMAKU = ['我家狗也蹬腿', '梦里在跑马拉松', '哈哈哈秒怂', '笑死 闭眼汪', '狗：别吵我在追球', '快递盒有罪', '梦话狗+1',
  '涨知识了', 'awsl', '原来是在追猫', '它梦到我了吗', '+1', '心疼又好笑', '汪！', '保卫家门！'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const camInset = new THREE.PerspectiveCamera(34, 440 / 320, 0.05, 200);
const real = new THREE.Scene(), dream = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
const renderPass = new RenderPass(real, camera); composer.addPass(renderPass);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
// 梦境滤镜: 画面轻轻波动 + 四周泛粉紫柔光
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDream: { value: 0 }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uDream, uVig; varying vec2 vUv;
    void main(){
      vec2 uv = vUv; float e = length((vUv-0.5)*vec2(1.0,1.3));
      uv.x += uDream*0.004*sin(vUv.y*28.0 + uTime*3.0)*smoothstep(0.2,0.7,e);
      uv.y += uDream*0.003*cos(vUv.x*24.0 + uTime*2.4)*smoothstep(0.2,0.7,e);
      vec3 c = texture2D(tDiffuse, uv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(c, mix(vec3(l), c, 1.15), uDream);
      c = mix(c, vec3(1.0,0.86,0.96), uDream*0.75*smoothstep(0.38,0.85,e));
      c *= mix(1.0, smoothstep(0.95,0.3,e), uVig*(1.0-uDream));
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

function makeSky(scene, a, b) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(a) }, bot: { value: new THREE.Color(b) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
  }));
  scene.add(m);
  return (x, y) => { m.material.uniforms.top.value.set(x); m.material.uniforms.bot.value.set(y); };
}
function lights(scene, shadowSize = 7) {
  const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  sun.position.set(4, 9, 6); scene.add(sun, sun.target);
  const c = sun.shadow.camera; c.left = -shadowSize; c.right = shadowSize; c.top = shadowSize; c.bottom = -shadowSize; c.near = 0.5; c.far = 40;
  return { hemi, sun };
}

// ------------------------------------------------------------------ 现实: 卧室
const RL = lights(real);
const setRealSky = makeSky(real, '#79b6f0', '#cfe6fb');
const room = new THREE.Group(); real.add(room);
const clockTex = canvasTex(256, 256, () => {});
const lamp = new THREE.PointLight('#ffc98a', 0, 6); lamp.position.set(-2.2, 1.9, -2.2); real.add(lamp);
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 3.7, 4.5, 1.6); room.add(w); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0.0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  // 主人的床 (左后方)
  const bedF = box(2.4, 0.5, 2.2, '#f6d7a8', 0.08); bedF.position.set(-2.2, 0.25, -2.2); room.add(bedF);
  const mat = box(2.3, 0.3, 2.1, '#ffffff', 0.12); mat.position.set(-2.2, 0.65, -2.2); room.add(mat);
  const blanket = box(2.36, 0.12, 1.4, '#9fc8f2', 0.06); blanket.position.set(-2.2, 0.82, -1.8); room.add(blanket);
  const pillow = box(1.0, 0.24, 0.5, '#ffd0de', 0.1); pillow.position.set(-2.2, 0.9, -3.0); room.add(pillow);
  const head = box(2.4, 1.3, 0.16, '#f6d7a8', 0.06); head.position.set(-2.2, 0.9, -3.3); room.add(head);
  // 床头灯 + 绿植 + 墙上的钟
  const stand = box(0.6, 0.7, 0.6, '#c9b3f0', 0.06); stand.position.set(0.0, 0.35, -2.9); room.add(stand);
  const shade = mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.32, 20), std('#fff1c9', { emissive: new THREE.Color('#ffe2a8'), emissiveIntensity: 0.5 })); shade.position.set(0.0, 1.05, -2.9); room.add(shade);
  const lampS = box(0.06, 0.3, 0.06, '#ffffff', 0.02); lampS.position.set(0.0, 0.8, -2.9); room.add(lampS);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(2.9, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(2.78 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const clock = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), [std('#ffffff'), std('#ffffff', { map: clockTex }), std('#ffffff')]);
  clock.rotation.x = Math.PI / 2; clock.position.set(-0.6, 2.9, -3.3); room.add(clock);
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.3, 0.015, 0.6); room.add(rug);
  // 狗窝: 圆垫 + 一圈软边
  const cush = mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.16, 40), std('#a9cdea'), false, true); cush.position.set(0.3, 0.08, 0.5); room.add(cush);
  const rim = mesh(new THREE.TorusGeometry(1.3, 0.2, 14, 40), std('#86b4e0')); rim.rotation.x = Math.PI / 2; rim.position.set(0.3, 0.2, 0.5); room.add(rim);
  // 地上的玩具球
  const toy = mesh(new THREE.SphereGeometry(0.2, 24, 16), std('#d8ef5a')); toy.position.set(2.0, 0.2, 1.4); room.add(toy);
}
function drawClock(t, speed) {
  const g = clockTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#f07aa0'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
  g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(128 + Math.sin(a) * 88 - 5, 128 - Math.cos(a) * 88 - 5, 10, 10); }
  const m = t * speed, hA = m / 12 * 2 * Math.PI / 60 * 1 + 2.2, mA = (m / 60) * 2 * Math.PI;
  g.lineCap = 'round'; g.strokeStyle = INK;
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(hA) * 50, 128 - Math.cos(hA) * 50); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(mA) * 80, 128 - Math.cos(mA) * 80); g.stroke();
  clockTex.needsUpdate = true;
}
// 撞墙用的软凳 (只在"梦游"段出现)
const ottoman = new THREE.Group(); room.add(ottoman);
{ const o1 = box(1.2, 0.7, 1.0, '#ffb8cf', 0.18); o1.position.y = 0.35; ottoman.add(o1); const o2 = box(1.24, 0.12, 1.04, '#f58db0', 0.05); o2.position.y = 0.72; ottoman.add(o2); }
ottoman.position.set(3.25, 0, 2.6); ottoman.rotation.y = 0.9;
// 科普舞台 (紫色) + 大脑 + 脑干闸门
const stageG = new THREE.Group(); real.add(stageG);
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#c7b2f0'), false, true); stage.position.y = -0.2; stageG.add(stage);
const brain = new THREE.Group(); stageG.add(brain);
{
  const bt = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f7a3c0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e07aa0'; g.lineWidth = 7; g.lineCap = 'round';
    const r = rng(4); for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.quadraticCurveTo(x + 20, y - 20, x, y); } g.stroke(); }
  });
  for (const sx of [-1, 1]) { const b = mesh(rbox(0.82, 1.0, 1.4, 0.3), std('#ffffff', { map: bt, emissive: new THREE.Color('#ff9fc0'), emissiveIntensity: 0.15 })); b.position.x = sx * 0.43; brain.add(b); }
  const stem = mesh(rbox(0.3, 0.6, 0.3, 0.1), std('#e98bb0')); stem.position.set(0, -0.6, -0.2); brain.add(stem);
}
const gate = new THREE.Group(); stageG.add(gate);
const gateLight = std('#3ad17a', { emissive: new THREE.Color('#3ad17a'), emissiveIntensity: 1.2 });
const gateBar = box(1.5, 0.14, 0.14, '#ff6f8f', 0.05);
{
  for (const sx of [-1, 1]) { const p = box(0.18, 1.0, 0.18, '#ffffff', 0.05); p.position.set(sx * 0.8, 0.5, 0); gate.add(p); }
  gateBar.position.y = 0.75; gate.add(gateBar);
  const l = mesh(new THREE.SphereGeometry(0.13, 16, 12), gateLight); l.position.set(0.8, 1.12, 0); gate.add(l);
}

// ------------------------------------------------------------------ 梦境: 马卡龙公园
const DL = lights(dream, 9);
DL.hemi.color.set('#fff0fa');
const setDreamSky = makeSky(dream, '#9ec7f7', '#ffd6ec');
const dreamWorld = new THREE.Group(); dream.add(dreamWorld);
const clouds = [];
const tennisBall = new THREE.Group();
{
  const grassT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8fd27c'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,140,70,0.12)'; g.fillRect(r() * w, r() * h, 3, 9); }
  });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(40, 12);
  const ground = mesh(new THREE.PlaneGeometry(240, 70), std('#ffffff', { map: grassT }), false, true); ground.rotation.x = -Math.PI / 2; ground.position.set(40, 0, -10); dreamWorld.add(ground);
  const path = mesh(new THREE.PlaneGeometry(240, 1.6), std('#f6dca8'), false, true); path.rotation.x = -Math.PI / 2; path.position.set(40, 0.01, 0); dreamWorld.add(path);
  const r = rng(31), canopy = ['#ffa9c6', '#9fe0b4', '#ffe27a', '#c6aef5', '#8fd0f7'];
  for (let x = -20; x < 110; x += 3.2 + r() * 2) {
    for (const z of [-3.6 - r() * 2, -9 - r() * 4]) {
      const tr = box(0.3, 1.2, 0.3, '#b98252', 0.06); tr.position.set(x + r(), 0.6, z); dreamWorld.add(tr);
      const c = box(1.4 + r() * 0.6, 1.2 + r() * 0.6, 1.4, canopy[(r() * 5) | 0], 0.3); c.position.set(tr.position.x, 1.7, z); dreamWorld.add(c);
    }
    for (let k = 0; k < 3; k++) { const f = box(0.14, 0.14, 0.14, ['#ff7aa8', '#fff27a', '#ffffff', '#b28cff'][(r() * 4) | 0], 0.04); f.position.set(x + r() * 3, 0.08, 1.2 + r() * 2.4); dreamWorld.add(f); }
  }
  const houseC = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = -30; x < 130; x += 6) {
    const hh = 2 + r() * 3, hs = box(3, hh, 2, houseC[(r() * 5) | 0], 0.1); hs.position.set(x, hh / 2, -20 - r() * 4); dreamWorld.add(hs);
    const roof = mesh(new THREE.ConeGeometry(2.2, 1.4, 4), std('#fff4f8')); roof.rotation.y = Math.PI / 4; roof.position.set(x, hh + 0.7, hs.position.z); dreamWorld.add(roof);
  }
  const rb = ['#ff8fae', '#ffc07a', '#ffef86', '#9ee6a8', '#8fd0f7', '#c6aef5'];
  rb.forEach((c, i) => { const a = mesh(new THREE.TorusGeometry(16 - i * 0.6, 0.3, 8, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }), false, false); a.position.set(20, -2, -34); dreamWorld.add(a); clouds.push(null); });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = box(1.4 + r(), 0.8 + r() * 0.4, 1, '#ffffff', 0.35); b.position.set(k * 0.9 - 1.3, r() * 0.4, 0); cg.add(b); }
    cg.position.set(-20 + i * 8 + r() * 4, 6 + r() * 4, -14 - r() * 8); dreamWorld.add(cg); clouds.push(cg);
  }
  // 网球
  const bt = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#d8ef5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 9;
    g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin(x / w * 4 * Math.PI) * 30); g.stroke(); });
  tennisBall.add(mesh(new THREE.SphereGeometry(0.55, 32, 20), std('#ffffff', { map: bt, roughness: 0.9 })));
  dream.add(tennisBall);
}
// 天降骨头 + 香肠
const treats = [];
{
  const r = rng(77), boneM = std('#fff3e2'), sausM = std('#e4735a');
  for (let i = 0; i < 26; i++) {
    const g = new THREE.Group();
    if (i % 3) { const s = mesh(rbox(0.7, 0.16, 0.16, 0.06), boneM); g.add(s); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const k = mesh(rbox(0.16, 0.16, 0.16, 0.06), boneM); k.position.set(sx * 0.38, sy * 0.09, 0); g.add(k); } }
    else { const s = mesh(rbox(0.7, 0.22, 0.22, 0.1), sausM); g.add(s); }
    g.userData = { x: (r() - 0.5) * 7, z: (r() - 0.5) * 3, ph: r(), spin: (r() - 0.5) * 6 };
    dream.add(g); treats.push(g);
  }
}
// 会走路的快递盒
const parcel = new THREE.Group(); dream.add(parcel);
const parcelLegs = [];
{
  const b = box(1.1, 0.9, 1.0, '#d9a46a', 0.06); b.position.y = 0.75; parcel.add(b);
  const tape = box(1.12, 0.92, 0.22, '#f3dcb0', 0.05); tape.position.y = 0.75; parcel.add(tape);
  for (const sx of [-1, 1]) { const e = box(0.12, 0.16, 0.04, '#2a1416', 0.02); e.position.set(sx * 0.2, 0.85, 0.51); parcel.add(e); }
  const lbl = box(0.4, 0.24, 0.03, '#ffffff', 0.02); lbl.position.set(0.25, 0.5, 0.51); parcel.add(lbl);
  for (const sx of [-1, 1]) { const l = box(0.12, 0.34, 0.12, '#b98252', 0.04); l.position.set(sx * 0.28, 0.17, 0); parcel.add(l); parcelLegs.push(l); }
}

// ------------------------------------------------------------------ 角色
const dog = makeDog(); real.add(dog.root);           // 现实里睡觉的狗
const dreamDog = makeDog(); dream.add(dreamDog.root); // 梦里的狗
const owner = makeOwner(); real.add(owner.root);
const dreamOwner = makeOwner(); dream.add(dreamOwner.root);
const cat = makeCat();
const mkHearts = (scene) => { const a = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); a.push(s); } return a; };
const hearts = mkHearts(real), dHearts = mkHearts(dream);
const sparkR = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); real.add(sparkR);
const petalsR = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); real.add(petalsR);
const sparkD = makeSparkles(160, [30, 10, 16], '#fff8c8', 1.2, 17, 0.18); dream.add(sparkD);
const petalsD = makeSparkles(90, [30, 10, 16], '#ffa8cc', 1.2, 19, -0.4); dream.add(petalsD);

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
function pop(s, x, y, size, col, age, rot = 0) {
  if (age < 0) return;
  ctx.save(); ctx.translate(x, y + 8 * Math.sin(age * 4)); ctx.rotate(rot);
  txt(s, 0, 0, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); ctx.restore();
}
function bubble(s, x, y, size, age, col = INK) {   // 对话气泡
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 20 * k, y + h / 2 - 2); ctx.lineTo(x + 4, y + h / 2 + 30 * k); ctx.lineTo(x + 18 * k, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, col);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0], cam = camera) { v3.set(...off); obj.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p, cam = camera) { v3.set(...p).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function zzz(x, y, lt, n = 3, size = 60) {   // 飘起来的 Z
  for (let i = 0; i < n; i++) {
    const u = (lt * 0.55 + i / n) % 1;
    ctx.globalAlpha = Math.sin(Math.PI * u);
    txt('Z', x + 60 * u + 14 * Math.sin(u * 9), y - 160 * u, size * (0.6 + 0.6 * u), '#ffffff', LAV, 8);
  }
  ctx.globalAlpha = 1;
}
function drawHUD(sc, lt, dur) {
  const [, name, c0, c1, , , stg, dr] = sc;
  if (!stg) return;
  const v = Math.round(lerp(c0, c1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('抽抽次数', x, y, 46, '#fff', INK, 8, 'left');
  txt('T W I T C H   C O U N T', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('下', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`睡眠: ${stg}`, `梦境: ${dr}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const dreaming = DREAM.has(name) || name === 'bark';
  ctx.fillStyle = dreaming ? '#e8587e' : name === 'you' ? MINT : '#8a73c9'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  if (dreaming && (lt % 0.8) < 0.5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 30, y + 300, 9, 0, 7); ctx.fill(); }
  txt(dreaming ? '正在做梦' : '睡觉中', x + 130, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.bark], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function dreamFrame(gt, lt) {   // 梦境: 四周的云朵边框 + "梦境中" 标签
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const r = rng(5);
  for (let i = 0; i < 46; i++) {
    const u = i / 46, per = 2 * (W + H), d = u * per;
    let x, y;
    if (d < W) { x = d; y = 0; } else if (d < W + H) { x = W; y = d - W; } else if (d < 2 * W + H) { x = W - (d - W - H); y = H; } else { x = 0; y = H - (d - 2 * W - H); }
    const rad = 70 + 30 * r() + 10 * Math.sin(gt * 2 + i);
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  pill('梦境中 · · ·', W - 210, 250, 38, LAV, '#fff', lt);
}
const INSET = { x: 600, y: 1040, w: 440, h: 320 };
function insetFrame(lt, label) {
  const { x, y, w, h } = INSET;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.stroke();
  pill(label, x + w / 2, y - 6, 34, PINK, '#fff', lt - 0.3);
  if ((lt % 1) < 0.6) { ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(x + 34, y + 36, 10, 0, 7); ctx.fill(); }
  txt('现实', x + 54, y + 37, 28, '#fff', INK, 6, 'left');
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const DOGPOS = [0.3, 0.12, 0.35];   // 狗窝上
let inset = null;

function sleepingDog(gt, o = {}) {
  dog.root.position.set(DOGPOS[0] - 0.2, 0, DOGPOS[2]); dog.root.rotation.y = 0.5;
  dog.update(gt, { pose: 'sleep', baseY: DOGPOS[1], eyes: 'closed', wag: 0.05, ...o });
}

function setup(name, lt, dur, gt) {
  const p = lt / dur;
  inset = null; ottoman.visible = false;
  room.visible = true; stageG.visible = false;
  for (const o of [dog.root, owner.root, dreamDog.root, dreamOwner.root, cat.root, parcel, tennisBall]) o.visible = false;
  real.add(cat.root);
  hearts.forEach(h => h.visible = false); dHearts.forEach(h => h.visible = false); treats.forEach(t => t.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  G.uDream.value = 0; G.uVig.value = 0.22;
  camera.fov = 36;
  RL.hemi.intensity = 1.5; RL.hemi.color.set('#fff2f6'); RL.sun.intensity = 2.3; lamp.intensity = 0;
  setRealSky('#79b6f0', '#cfe6fb'); setDreamSky('#9ec7f7', '#ffd6ec');
  drawClock(gt, 3);
  clouds.forEach((c, i) => { if (c) c.position.x += 0; });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0], scene = real;
  const dreamCam = (x, dx = 1.2) => { camPos = [x + dx, 2.1, 10.5]; camTgt = [x + 0.9, 1.2, 0]; };
  const realInset = (o = {}) => {
    inset = () => {
      sleepingDog(gt, o);
      camInset.position.set(2.6, 1.6, 3.6); camInset.lookAt(0.0, 0.55, 0.3);
    };
  };
  switch (name) {
    case 'title': {
      sleepingDog(gt, { rem: 1, paddle: 0.6, twitch: 1 });
      owner.root.position.set(-1.5, 0, -0.4); owner.root.rotation.y = 0.5; owner.update(gt, { shock: lt > 1.2, headPitch: 0.25, headYaw: 0.3 });
      camPos = [0.8, 3.8, 12.5]; camTgt = [-0.5, 2.3, 0];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.9, 0.3]); zzz(x, y, gt); });
      break;
    }
    case 'sleep': {   // 从天而降 → 落地弹两下 → 秒睡
      const lie = smooth((lt - 1.0) / 0.35);
      dog.root.position.set(DOGPOS[0] - 0.2 * lie, 0, DOGPOS[2]); dog.root.rotation.y = 0.5 * lie + (1 - lie) * 0.2;
      dog.update(gt, { lie, baseY: DOGPOS[1], dropY: drop(lt), eyes: lt < 0.95 ? 'open' : lt < 1.35 ? 'happy' : 'closed', wag: lt < 1 ? 1 : 0.05, hop: 0 });
      drawClock(lt, lt > 1.5 ? 300 : 3);
      camPos = [1.9, 3.0, 9.0]; camTgt = [0.0, 0.9, 0.2];
      L(() => pop('秒睡', 760, 560, 96, LAV, lt - 1.25, -0.12));
      L(() => { if (lt > 1.5) { const [x, y] = proj(dog.headPivot, [0, 0.9, 0.3]); zzz(x, y, gt); } });
      L(() => { if (lt > 1.6) { const m = Math.min(20, Math.floor((lt - 1.6) * 9)); pill(`入睡 ${String(m).padStart(2, '0')} 分钟`, 540, 1290, 46, LAV, '#fff', lt - 1.6); } });
      break;
    }
    case 'rem': {     // 脸部特写: 眼皮底下眼珠乱转
      sleepingDog(gt, { rem: smooth((lt - 0.4) / 0.6), twitch: lt > 2 ? 1 : 0, paddle: 0.1 });
      dog.root.updateMatrixWorld(true);
      const hc = dog.headPivot.localToWorld(new THREE.Vector3(0, 0.45, 0.7)), nrm = dog.headPivot.localToWorld(new THREE.Vector3(0, 0.45, 1.7)).sub(hc);
      camTgt = [hc.x, hc.y - 0.15, hc.z]; camPos = [hc.x + nrm.x * 3.6 + 0.4, hc.y + nrm.y * 3.6 + 0.9, hc.z + nrm.z * 3.6]; camera.fov = 34;
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.55, 0.7]); pop('眼珠在转！', x + 40, y - 330, 76, PINK, lt - 1.0); });
      L(() => pill('REM：快速眼动睡眠，做梦主要在这时', 540, 1280, 38, LAV, '#fff', lt - 2.0));
      L(() => pop('耳朵一抖', 830, 760, 56, ORANGE, lt - 2.6, 0.12));
      break;
    }
    case 'paddle': {  // 四条腿空中跑步 + 主人震惊
      const pad = smooth((lt - 0.2) / 0.5);
      sleepingDog(gt, { paddle: pad, twitch: 1, rem: 1, eyes: lt > 2.2 && lt < 3.2 ? 'tear' : 'closed' });
      owner.root.position.set(-1.8, 0, -0.6); owner.root.rotation.y = 0.55; owner.update(gt, { shock: lt > 0.8, headPitch: 0.2, headYaw: 0.2 });
      camPos = [3.0, 2.8, 8.6]; camTgt = [-0.6, 1.0, 0.0];
      L(() => { const [x, y] = proj(dog.body, [0, -0.9, 0]); for (let k = 0; k < 3; k++) pop('蹬', x + 70 + k * 90, y - 40 + 30 * Math.sin(gt * 9 + k), 64, PINK, lt - 0.5 - k * 0.25, 0.2 * (k - 1)); });
      L(() => { const [x, y] = proj(owner.headG, [0, 1.0, 0]); bubble('它怎么了？！', x + 40, y - 60, 46, lt - 0.9); });
      L(() => pop('呜~ 呜~', 700, 1180, 56, SKY, lt - 2.2, -0.08));
      L(() => {   // 思考气泡: 准备进入梦境
        const a = lt - 3.6; if (a < 0) return;
        const [x, y] = proj(dog.headPivot, [0, 0.9, 0.4]);
        ctx.fillStyle = '#ffffff';
        [[30, 40, 16], [70, 110, 26], [130, 200, 44]].forEach(([dx, dy, r_], i) => { const k = back((a - i * 0.12) / 0.3); if (k > 0) { ctx.beginPath(); ctx.arc(x + dx, y - dy, r_ * k, 0, 7); ctx.fill(); } });
        const k = back((a - 0.4) / 0.4); if (k > 0) { ctx.beginPath(); ctx.ellipse(x + 230, y - 360, 190 * k, 120 * k, 0, 0, 7); ctx.fill(); txt('？', x + 230, y - 360, 110 * k, LAV); }
      });
      break;
    }
    case 'ball': {    // 梦: 追球
      scene = dream; G.uDream.value = 1;
      const dx = lt * 3.4;
      dreamDog.root.position.set(dx, 0, 0); dreamDog.root.rotation.y = Math.PI / 2;
      dreamDog.update(gt, { run: 1, eyes: 'happy', wag: 1, yaw: -0.25, tongue: true });
      tennisBall.visible = true; tennisBall.position.set(dx + 2.6 + 0.3 * Math.sin(lt * 2), 0.55 + 1.1 * Math.abs(Math.sin(lt * 4.2)), 0.1); tennisBall.rotation.z = -lt * 8;
      dreamCam(dx, 1.6);
      realInset({ paddle: 1, twitch: 1, rem: 1 });
      L(() => pill('科学家发现：老鼠睡觉时会“重放”白天跑过的路线', 540, 400, 30, 'rgba(66,38,63,0.85)', '#fff', lt - 0.8));
      L(() => { const [x, y] = proj(tennisBall, [0, 0.9, 0]); pop('球！球！球！', x - 60, y - 40, 66, ORANGE, lt - 0.5); });
      L(() => insetFrame(lt, '梦里在跑 = 现实在蹬腿'));
      break;
    }
    case 'cat': {     // 梦: 追猫 → 猫回头变大 → 认怂
      scene = dream; G.uDream.value = 1; dream.add(cat.root);
      const turn = smooth((lt - 2.0) / 0.25), flee = smooth((lt - 2.9) / 0.3);
      const dx = lt < 2.2 ? lt * 3.2 : 2.2 * 3.2 + 0.3 * smooth((lt - 2.2) / 0.3) - Math.max(0, lt - 2.9) * 4.0;
      dreamDog.root.position.set(dx, 0, 0); dreamDog.root.rotation.y = Math.PI / 2 - Math.PI * flee;
      const scared = lt > 2.35;
      dreamDog.update(gt, { run: lt < 2.2 || lt > 2.9 ? 1 : 0, eyes: scared ? 'wide' : 'happy', wag: scared ? 0 : 1, earUp: scared && lt < 2.9 ? 0.6 : 0, yaw: scared ? 0 : -0.2 });
      const cx = Math.min(lt, 2.0) * 3.2 + 2.7;
      cat.root.position.set(cx, 0, 0.1); cat.root.rotation.y = Math.PI / 2 - (Math.PI / 2 + 0.5) * turn;
      cat.root.scale.setScalar(lerp(0.8, 1.9, back(clamp((lt - 2.2) / 0.4))));
      cat.update(gt, { walk: lt < 2.0 ? 1 : 0, hop: lt < 2.0 ? 0.6 : 0, yaw: lt < 2.0 ? -0.9 : 0, ears: lt > 2.2 ? 1 : 0, mouth: lt > 2.2 ? 'o' : 'w', eyes: 'normal', tails: { mode: 'single' } });
      dreamCam(Math.min(dx, 6.8), 1.6);
      camPos[2] = lt > 2.2 ? 12.5 : 10.5; if (lt > 2.2) camTgt[1] = 1.8;
      realInset({ paddle: lt > 2.9 ? 1 : 0.4, twitch: 1, rem: 1, eyes: lt > 2.6 ? 'tear' : 'closed' });
      L(() => { const [x, y] = proj(cat.root, [0, 2.0, 0]); pop('哈——！', x, y - 40, 92, PINK, lt - 2.25, -0.1); });
      L(() => { const [x, y] = proj(dreamDog.root, [0, 2.3, 0]); pop('告辞！', x, y - 30, 70, SKY, lt - 2.95, 0.1); });
      L(() => insetFrame(lt, lt > 2.6 ? '现实：哼哼唧唧' : '现实：蹬腿'));
      break;
    }
    case 'feast': {   // 梦: 天上掉骨头
      scene = dream; G.uDream.value = 1; setDreamSky('#ffb8d6', '#ffe9c4');
      const X = 30;
      dreamDog.root.position.set(X, 0, 0.4); dreamDog.root.rotation.y = 0.35 * Math.sin(lt * 2);
      dreamDog.update(gt, { hop: 1, eyes: 'happy', bark: 0.6 + 0.4 * Math.sin(gt * 10), wag: 1.2, pitch: -0.25 });
      treats.forEach((g, i) => {
        const u = g.userData, y = 9 - ((lt * 3.2 + u.ph * 9) % 9.5);
        g.visible = true; g.position.set(X + u.x, Math.max(0.12, y), u.z); g.rotation.set(lt * u.spin, 0, lt * u.spin * 0.7);
      });
      camPos = [X + 0.3, 2.4, 10.5]; camTgt = [X, 1.6, 0];
      realInset({ lick: 1, rem: 1, paddle: 0.2 });
      L(() => pop('骨头雨！', 540, 420, 100, ORANGE, lt - 0.4, -0.08));
      L(() => insetFrame(lt, '现实：吧唧吧唧'));
      break;
    }
    case 'bark': {    // 高潮: 梦里冲快递盒叫 → 切回现实闭眼“汪”
      if (lt < 2.1) {
        scene = dream; G.uDream.value = 1; setDreamSky('#c6aef5', '#ffd6ec');
        const X = 60;
        dreamDog.root.position.set(X, 0, 0); dreamDog.root.rotation.y = Math.PI / 2 - 0.3;
        const b = lt > 0.9 ? Math.max(0, Math.sin((lt - 0.9) * 11)) : 0;
        dreamDog.update(gt, { eyes: lt > 0.9 ? 'wide' : 'open', bark: b, earUp: 0.5 * b, wag: 1.5, hop: lt > 0.9 ? 0.4 : 0 });
        parcel.visible = true; parcel.position.set(X + lerp(5.5, 2.4, smooth(lt / 1.0)), 0.06 * Math.abs(Math.sin(lt * 12)), 0.2); parcel.rotation.y = -Math.PI / 2;
        parcelLegs.forEach((l, i) => { l.rotation.x = 0.6 * Math.sin(lt * 14 + i * Math.PI); });
        camPos = [X + 1.3, 2.0, 10.6]; camTgt = [X + 1.2, 1.1, 0];
        L(() => pop('汪！', 330, 860, 150, PINK, lt - 0.95, -0.15));
        L(() => pop('汪汪！', 720, 980, 120, ORANGE, lt - 1.35, 0.12));
        L(() => { const [x, y] = proj(parcel, [0, 1.6, 0]); pop('？', x, y, 90, LAV, lt - 0.3); });
      } else {
        const a = lt - 2.1;
        sleepingDog(gt, { bark: a > 0.4 && a < 0.9 ? 0.7 : 0, twitch: 1, rem: 1, paddle: 0.5 });
        owner.root.position.set(-2.2, 0.85 + 0.5 * Math.max(0, Math.sin(clamp((a - 0.5) / 0.4) * Math.PI)), -2.0); owner.root.rotation.y = 0.6;
        owner.update(gt, { sit: 1, shock: a > 0.5, headYaw: 0.3 });
        camPos = [2.2, 3.0, 8.6]; camTgt = [-0.8, 1.0, -0.6];
        L(() => { const [x, y] = proj(dog.headPivot, [0, 0.4, 0.6]); pop('(小声) 呜汪', x + 80, y - 120, 80, PINK, a - 0.45, -0.1); });
        L(() => { const [x, y] = proj(owner.headG, [0, 1.0, 0]); bubble('吓我一跳！', x + 60, y - 70, 46, a - 0.75); });
      }
      break;
    }
    case 'why': {     // 科普: 大脑 → 脑干闸门 → 腿
      room.visible = false; stageG.visible = true; stage.material.color.set('#c7b2f0'); setRealSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(0.6, 0, 0.6); dog.root.rotation.y = 0.35;
      const leak = (lt % 1.3) > 1.05;
      dog.update(gt, { pose: 'sleep', eyes: 'closed', rem: 1, dropY: drop(lt), paddle: leak ? 0.8 : 0.05, twitch: leak ? 1 : 0, wag: 0.05 });
      brain.position.set(-1.3, 3.5 + 0.08 * Math.sin(gt * 2), -0.5); brain.rotation.y = 0.4 + 0.15 * Math.sin(gt);
      gate.position.set(-0.9, 0, 1.3); gate.rotation.y = 0.3;
      gateBar.position.y = 0.75 + (leak ? 0.25 : 0); gateLight.color.set(leak ? '#ffb02e' : '#3ad17a'); gateLight.emissive.set(leak ? '#ffb02e' : '#3ad17a');
      camPos = [0.2, 2.6, 9.4]; camTgt = [-0.1, 1.8, 0];
      L(() => {   // 信号小球: 大脑 → 闸门, 大部分被挡下, 偶尔漏过去
        const A = proj(brain, [0, -0.9, 0]), B = proj(gate, [0, 1.0, 0]), C = proj(dog.body, [0, -0.6, 0]);
        for (let i = 0; i < 6; i++) {
          const u = (lt * 1.1 + i / 6) % 1;
          const pass = i === 2 && leak;
          const [x, y] = u < 0.6 ? [lerp(A[0], B[0], u / 0.6), lerp(A[1], B[1], u / 0.6)] : pass ? [lerp(B[0], C[0], (u - 0.6) / 0.4), lerp(B[1], C[1], (u - 0.6) / 0.4)] : B;
          if (!pass && u >= 0.6) { if (u < 0.75) txt('×', x + 30, y - 10, 54, '#ff3d6e', '#fff', 8); continue; }
          ctx.fillStyle = pass ? '#ffb02e' : '#ff5f8f'; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
        }
      });
      L(() => { const [x, y] = proj(brain, [0, 0.9, 0]); bubble('跑！快追！', x + 60, y - 50, 46, lt - 0.4, PINK); });
      L(() => { const [x, y] = proj(gate, [0, 1.6, 0]); pill('脑干：拦住！', x - 60, y - 10, 40, MINT, '#fff', lt - 1.2); });
      L(() => { const [x, y] = proj(dog.body, [0, -0.9, 0]); pill('漏一点 → 抽一下', x + 120, y + 70, 40, '#ff8a3d', '#fff', lt - 2.2); });
      L(() => pill('幼犬、老年犬：拦得更松，抽得更多', 540, 1290, 40, LAV, '#fff', lt - 3.6));
      break;
    }
    case 'rbd': {     // 少数狗闸门失灵 (REM 睡眠行为障碍): 闭着眼爬起来跑, 撞到墙
      const up = smooth((lt - 0.7) / 0.4), run = clamp((lt - 1.1) / 1.8), bonk = lt > 2.9;
      const rx = lerp(DOGPOS[0] - 0.2, 2.3, smooth(run)) - (bonk ? 0.5 * back(clamp((lt - 2.9) / 0.35)) : 0);
      dog.root.position.set(rx, 0, lerp(DOGPOS[2], 1.9, run) - (bonk ? 0.3 * back(clamp((lt - 2.9) / 0.35)) : 0)); dog.root.rotation.y = lerp(0.5, 0.9, smooth((lt - 0.9) / 0.3));
      dog.root.rotation.z = bonk ? 0.15 * Math.sin((lt - 2.9) * 9) * Math.exp(-(lt - 2.9) * 1.5) : 0;
      dog.update(gt, { lie: 1 - up, baseY: DOGPOS[1] * (1 - run), eyes: bonk && lt > 3.1 ? 'tear' : 'closed', rem: 1,
        run: run > 0 && !bonk ? 1 : 0, wag: bonk ? 0.1 : 0.8, earUp: bonk ? 0.5 : 0, tilt: bonk ? 0.25 * Math.sin(lt * 5) : 0 });
      ottoman.visible = true;
      camTgt = [lerp(0.3, 1.9, smooth(run)), 1.0, 1.0]; camPos = [camTgt[0] - 0.6, 2.8, 9.4];
      L(() => pill('少数狗：快速眼动睡眠行为障碍', 540, 300, 38, 'rgba(66,38,63,0.85)', '#fff', lt - 0.2));
      L(() => pill('脑干闸门：失灵', 540, 390, 40, '#e8445a', '#fff', lt - 0.5));
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.3, 0.3]); if (!bonk) pop('眼睛还闭着！', clamp(x, 260, 820), y - 40, 62, PINK, lt - 1.3, -0.06); });
      L(() => { if (bonk) { const [x, y] = proj(dog.headPivot, [0, 1.1, 0.5]); pop('咚！', x + 120, y - 60, 120, ORANGE, lt - 2.9, 0.15);
        for (let k = 0; k < 4; k++) { const a = gt * 4 + k * Math.PI / 2; txt('★', x + Math.cos(a) * 90, y + Math.sin(a) * 30 - 20, 44, '#ffe14a', INK, 6); } } });
      L(() => pill('大多数狗闸门正常：只会抽几下', 540, 1290, 38, MINT, '#fff', lt - 3.7));
      break;
    }
    case 'tip': {     // 别摇醒 → 轻声叫名字
      sleepingDog(gt, { paddle: 0.4, twitch: 1, rem: 1 });
      const stop = lt > 1.4;
      owner.root.position.set(-1.6, 0, 1.0); owner.root.rotation.y = 1.1;
      owner.update(gt, { sit: 1, reach: lt > 0.3 && !stop, shh: lt > 2.2, lean: stop ? 0 : 0.25 * smooth((lt - 0.3) / 0.6), headYaw: 0.1, headPitch: 0.2 });
      camPos = [1.6, 3.0, 9.2]; camTgt = [-0.5, 1.0, 0.6];
      L(() => { if (lt > 1.3 && lt < 2.4) { const k = back((lt - 1.3) / 0.3); ctx.save(); ctx.translate(600, 760); ctx.scale(k * 0.8, k * 0.8); ctx.strokeStyle = '#ff3d6e'; ctx.lineWidth = 34; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-110, -110); ctx.lineTo(110, 110); ctx.moveTo(110, -110); ctx.lineTo(-110, 110); ctx.stroke(); ctx.restore(); txt('别摇醒', 600, 920, 64, '#ff3d6e', '#fff', 10); } });
      L(() => { const [x, y] = proj(owner.headG, [0, 1.0, 0]); bubble('（小声）旺财~', x + 40, y - 60, 44, lt - 2.4); });
      L(() => pill('全身僵硬、怎么叫都不醒 → 可能不是做梦，快找兽医', 540, 420, 32, '#e8445a', '#fff', lt - 3.0));
      L(() => { const [x, y] = proj(dog.headPivot, [0, 0.9, 0.3]); zzz(x, y, gt, 2, 50); });
      break;
    }
    case 'you': {     // 梦里最常出现的: 你
      scene = dream; G.uDream.value = 1; setDreamSky('#ffb3cf', '#ffe2c6');
      const X = 80, arrive = smooth(lt / 2.2);
      dreamDog.root.position.set(X + lerp(3.8, 0.5, arrive), 0, 0.3); dreamDog.root.rotation.y = -Math.PI / 2 + (lt > 2.2 ? 0.5 : 0);
      dreamDog.update(gt, { run: lt < 2.2 ? 1 : 0, hop: lt > 2.2 ? 0.7 : 0, eyes: 'happy', wag: 1.5, yaw: 0.3 });
      dreamOwner.root.position.set(X - 1.2, 0, 0.0); dreamOwner.root.rotation.y = 0.9; dreamOwner.update(gt, { wave: lt < 2.2, hug: lt >= 2.2, headYaw: -0.2 });
      dHearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(X - 0.4 + Math.sin(i * 2.1) * 2.4, 0.6 + u * 4, Math.cos(i) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [X - 0.2, 2.1, 9.6]; camTgt = [X - 0.2, 1.4, 0];
      realInset({ wag: 1.2, rem: 0.6, paddle: 0.2, eyes: 'closed' });
      L(() => insetFrame(lt, '现实：睡着在摇尾巴'));
      break;
    }
    case 'wake': {    // 醒来 → 扑向主人
      const up = smooth((lt - 0.2) / 0.35), go = smooth((lt - 0.8) / 1.0);
      dog.root.position.set(lerp(DOGPOS[0] - 0.2, -0.5, go), 0, lerp(DOGPOS[2], 1.1, go)); dog.root.rotation.y = lerp(0.5, -0.75, smooth((lt - 0.6) / 0.3));
      dog.update(gt, { lie: 1 - up, baseY: DOGPOS[1] * (1 - go), eyes: lt < 0.25 ? 'closed' : 'happy', wag: 1.6, run: go > 0 && go < 1 ? 1 : 0, hop: go >= 1 ? 0.6 : 0, earUp: up * 0.3 });
      owner.root.position.set(-2.5, 0, 1.0); owner.root.rotation.y = 0.8; owner.update(gt, { sit: 1, hug: lt > 1.4, headYaw: 0.1 });
      hearts.forEach((h, i) => { h.visible = lt > 1.5; const u = (lt * 0.4 + i / 14) % 1; h.position.set(-1.3 + Math.sin(i * 2.1) * 1.6, 1 + u * 3, 1.2 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      RL.hemi.color.set('#ffe6d6');
      camPos = [-0.6, 2.6, 9.8]; camTgt = [-1.3, 1.1, 0.9];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.2, 0.3]); pop('!', x, y - 20, 110, ORANGE, lt - 0.3); });
      break;
    }
    case 'end': {
      room.visible = false; stageG.visible = true; stage.material.color.set('#f9b6cd'); setRealSky('#f597bc', '#ffd0e0');
      brain.visible = gate.visible = false;
      dog.root.position.set(0.7, 0, 0.3); dog.root.rotation.y = -0.3 + 0.2 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.6, eyes: 'happy', wag: 1.5, yaw: 0.3 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      owner.root.position.set(-0.9, 0, 0); owner.root.rotation.y = 0.35; owner.update(gt, { wave: true });
      camPos = [0, 1.8, 10.5]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  if (name !== 'end') brain.visible = gate.visible = true;
  if (name !== 'rbd') { brain.scale.setScalar(1); gateBar.rotation.z = 0; }
  camera.updateProjectionMatrix();
  return { camPos, camTgt, scene };
}

const SHAKE = { bark: 0.03 };
const ZOOM = { rem: 0.85, title: 1.25, end: 1.2 };   // 其余镜头统一拉远 1.35 倍
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt, scene } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = (SHAKE[name] || 0) + (name === 'bark' && lt > 0.9 && lt < 1.8 ? 0.05 : 0) + (name === 'bark' && lt > 2.55 && lt < 3.0 ? 0.06 : 0);
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push * (ZOOM[name] ?? 1.35)));
  pos.x += 0.16 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.08 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  for (const s of [sparkR, petalsR, sparkD, petalsD]) s.material.uniforms.uTime.value = gt;
  if (scene === dream) { sparkD.position.x = camTgt[0]; petalsD.position.x = camTgt[0]; }
  clouds.forEach((c, k) => { if (c) c.position.x += Math.sin(gt * 0.3 + k) * 0.002; });
  G.uTime.value = gt;
  renderPass.scene = scene;
  composer.render();
  if (inset) {   // 右下角"现实"小窗: 直接渲染到画布的一块区域
    inset(); camInset.updateMatrixWorld();
    const { x, y, w, h } = INSET;
    renderer.setScissorTest(true); renderer.setScissor(x, H - y - h, w, h); renderer.setViewport(x, H - y - h, w, h);
    renderer.render(real, camInset);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  }
  ctx.drawImage(renderer.domElement, 0, 0);
  if (scene === dream) dreamFrame(gt, lt);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-440, -150, 880, 300, 36); ctx.fill();
    txt('狗狗睡着了还在抽抽', 0, -58, 70, INK); txt('它到底梦到了啥？', 0, 50, 84, ORANGE); ctx.restore();
    txt('一分钟科普 →', 540, 620, 60, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它的梦里，有球、有骨头', 540, 480, 64, '#ffffff', '#c23f74', 12);
    txt('还有你', 540, 590, 96, '#ffffff', '#c23f74', 14);
    txt('你家狗睡觉会“跑步”吗？', 540, 720, 56, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 820, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (name === 'bark' && lt > 2.1 && lt < 2.25) { ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - (lt - 2.1) / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
