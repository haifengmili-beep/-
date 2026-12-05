// 《假如你家猫的灵性每分钟升一级》 3D 版 — 猫的“灵性”其实是灵敏的感官 + 认真的观察. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeCat, makePerson } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 灵性起, 灵性止, 字幕, 英文, 看起来像, 其实是]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.6, 'stare', 0, 15, '第1级：盯着空墙看半天\n其实是听见了墙里的小动静', "Level 1: Staring at a blank wall? It hears tiny sounds you can't.", '看见了什么', '耳朵超灵'],
  [3.6, 'door', 15, 30, '第2级：你还没进门，它已经在等\n它熟悉你的脚步声和回家时间', 'Level 2: Waiting at the door. It knows your footsteps and your schedule.', '会预知', '记得你的声音'],
  [3.4, 'name', 30, 45, '第3级：叫它名字，耳朵一转\n它分得清自己的名字', 'Level 3: Call its name and the ears turn. Cats can tell their own name.', '听得懂人话', '认得名字发音'],
  [3.6, 'mood', 45, 60, '第4级：你难过时，它凑过来\n它会看你的表情、听你的语气', "Level 4: You're sad, it comes close. It reads your face and your voice.", '会读心', '会看脸色'],
  [3.4, 'blink', 60, 75, '第5级：对你慢慢眨眼\n在猫的语言里，这是“我很放心”', "Level 5: The slow blink. In cat language: 'I feel safe with you.'", '在发功', '友好的信号'],
  [3.6, 'zoom', 75, 90, '第6级：半夜突然狂奔\n不是看见了什么，是精力没处放', 'Level 6: Midnight zoomies. Not seeing things, just spare energy.', '看见了什么', '晨昏型动物'],
  [3.8, 'full', 90, 100, '灵性满格：它好像什么都知道\n你几点回家，哪天不开心', 'Max level: it seems to know everything. When you get home, when you feel down.', '无所不知', '一直在观察你'],
  [4.6, 'why', 0, 0, '猫的“灵性”= 灵敏的感官 + 认真的观察\n它没有超能力，只是一直在看你', 'Its "sixth sense" is sharp senses plus close attention. No magic. It just watches you.', '', ''],
  [4.8, 'back', 100, 100, '所谓灵性，是它把注意力都给了你\n今晚，也对它慢慢眨一下眼吧', 'Its magic is the attention it gives you. Tonight, slow-blink back.', '互相信任', '互相信任'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['难怪它老盯着墙', '我家猫也会等门', '叫它只动耳朵哈哈', '慢眨眼学会了', '半夜跑酷实锤', '被它看穿了',
  '它比我还懂我', '哈哈哈哈哈', '+1', '涨知识了', '灵性满格', '好暖', '我家猫：已读不回', '原来是耳朵灵'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4';

// ------------------------------------------------------------------ renderer + 滤镜
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.006, maxblur: 0.02 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
// 猫眼滤镜: 二色视觉 / 夜视增亮 / 广角畸变 / 去饱和; uSplit 左边保持人眼, 右边是猫眼
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uCat: { value: 0 }, uSplit: { value: 1 }, uNight: { value: 0 },
              uBarrel: { value: 0 }, uDesat: { value: 0 }, uVig: { value: 0.25 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uCat, uSplit, uNight, uBarrel, uDesat, uVig; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    vec3 catColor(vec3 c){
      vec3 d = vec3(dot(c, vec3(0.625,0.375,0.0)), dot(c, vec3(0.70,0.30,0.0)), dot(c, vec3(0.0,0.30,0.70)));
      float l = dot(d, vec3(0.299,0.587,0.114)); return mix(d, vec3(l), 0.25); }
    void main(){
      vec2 d = vUv - 0.5; float r2 = dot(d*vec2(1.0,1.78), d*vec2(1.0,1.78));
      vec2 uv = 0.5 + d*(1.0 - uBarrel*0.16*r2);
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (vUv.x > uSplit) {
        c = mix(c, catColor(c), uCat);
        vec3 nb = pow(c*5.0, vec3(0.8)); float l = dot(nb, vec3(0.299,0.587,0.114));
        nb = mix(vec3(l), nb, 0.35)*vec3(0.9,1.05,0.98) + (hash(vUv*vec2(1080.,1920.)+fract(uTime*7.)*91.)-0.5)*0.08;
        c = mix(c, nb, uNight);
        float l2 = dot(c, vec3(0.299,0.587,0.114)); c = mix(c, vec3(l2), uDesat);
      }
      if (uSplit > 0.002 && uSplit < 0.998 && abs(vUv.x - uSplit) < 0.0025) c = vec3(1.0);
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
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const moon = new THREE.PointLight('#9fb4ff', 0, 12); moon.position.set(1.4, 3.2, -2.6); scene.add(moon);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 + 道具
const room = new THREE.Group(); scene.add(room);
let glassMat;
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(3.8, 4.5, 1.6); room.add(rightW);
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
  // 珊瑚红沙发 (红色在猫眼里会变暗)
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-1.2, 0.45, -2.5); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-1.2, 1.2, -3.0); room.add(sr);
  for (const x of [-2.75, 0.35]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.5); room.add(a); }
  for (const x of [-1.9, -0.5]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.4); room.add(c); }
  // 猫爬架 + 绿植
  for (const x of [2.2, 3.1]) { const p = mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 16), std('#b98252')); p.position.set(x, 1.0, -2.6); room.add(p); }
  for (const y of [0.09, 2.05]) { const pl = box(1.6, 0.18, 1.0, '#c9b3f0', 0.05); pl.position.set(2.65, y, -2.6); room.add(pl); }
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(1.3, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(1.18 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.6); room.add(rug);
}
// 电视 (左墙)
const tvScreen = canvasTex(320, 200, () => {});
{
  const stand = box(0.8, 0.7, 2.0, '#a98ad8', 0.06); stand.position.set(-3.15, 0.35, -0.6); room.add(stand);
  const tv = box(0.12, 1.1, 1.8, '#2a2232', 0.04); tv.position.set(-3.2, 1.35, -0.6); room.add(tv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.95), new THREE.MeshBasicMaterial({ map: tvScreen }));
  scr.rotation.y = Math.PI / 2; scr.position.set(-3.13, 1.35, -0.6); room.add(scr);
}
function drawTV(t) {
  const g = tvScreen.userData.g; g.fillStyle = '#8fd0f7'; g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#7cc47e'; g.fillRect(0, 140, 320, 60);
  const x = 60 + ((t * 80) % 220);                                   // 电视里一只小鸟飞过
  g.fillStyle = '#f2c94c'; g.beginPath(); g.ellipse(x, 70 + 10 * Math.sin(t * 6), 22, 14, 0, 0, 7); g.fill();
  g.fillStyle = '#e8676f'; g.beginPath(); g.moveTo(x + 20, 66); g.lineTo(x + 34, 72); g.lineTo(x + 20, 78); g.fill();
  g.fillStyle = '#ffffff'; g.font = `28px ${FONT}`; g.fillText('小鸟频道', 12, 34);
  tvScreen.needsUpdate = true;
}
// 地毯上的三颗球 + 食盆 + 小鱼干
const balls = [['#e8333f', 0.75, 0.26, 0.9], ['#3d7fe0', -0.35, 0.26, 1.15], ['#f2c93a', 0.2, 0.2, 0.25]].map(([c, x, r, z]) => {
  const b = mesh(new THREE.SphereGeometry(r, 32, 20), std(c, { roughness: 0.5 })); b.position.set(x, r, z); room.add(b); return b;
});
const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 32), std('#7fb6ec')); bowl.position.set(1.2, 0.1, 2.3); room.add(bowl);
const treat = new THREE.Group(); treat.position.set(1.2, 0.24, 2.3); room.add(treat);
{ const b = box(0.26, 0.1, 0.12, '#f39a5d', 0.04); treat.add(b); const t = mesh(new THREE.ConeGeometry(0.08, 0.12, 4), std('#f39a5d')); t.rotation.z = Math.PI / 2; t.position.x = -0.17; treat.add(t); }
// 逗猫棒
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// 门 (左墙) + 门外的亮光
const doorPivot = new THREE.Group(); doorPivot.position.set(-3.55, 0, 2.55); room.add(doorPivot);
{
  const panel = box(0.08, 2.2, 1.1, '#f6e3c8', 0.03); panel.position.set(0, 1.1, -0.55); doorPivot.add(panel);
  for (const y of [0.6, 1.6]) { const p = box(0.1, 0.6, 0.8, '#efd2ad', 0.03); p.position.set(0.02, y, -0.55); doorPivot.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#e8b84a', { metalness: 0.4 })); knob.position.set(0.1, 1.05, -0.95); doorPivot.add(knob);
  for (const [w, h, y, z] of [[0.14, 2.4, 1.2, 2.62], [0.14, 2.4, 1.2, 1.38], [0.14, 0.16, 2.38, 2.0]]) {
    const f = box(0.12, h, w, '#ffffff', 0.03); f.position.set(-3.56, y, z); if (w > 0.14) f.scale.z = 1; room.add(f);
  }
  const top = box(0.12, 0.14, 1.3, '#ffffff', 0.03); top.position.set(-3.56, 2.3, 2.0); room.add(top);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
  outside.rotation.y = Math.PI / 2; outside.position.set(-3.62, 1.1, 2.0); room.add(outside);
}

const cat = makeCat(); scene.add(cat.root);
const person = makePerson(); scene.add(person.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const magic = makeSparkles(160, [5, 4, 4], '#ffe27a', 1.4, 21, 0.6); scene.add(magic);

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
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
function bubble(s, x, y, size, age, tailDir = 1) {   // 对话气泡
  if (age < 0) return;
  const k = back(age / 0.35); ctx.save(); ctx.translate(x, y + 6 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.moveTo(tailDir * 20, h / 2 - 2); ctx.lineTo(tailDir * 50, h / 2 + 34); ctx.lineTo(tailDir * 56, h / 2 - 2);
  ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(tailDir * 18 - (tailDir < 0 ? 40 : 0), h / 2 - 8, 42, 10);
  txt(s, 0, 2, size, PINK); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , looks, truth] = sc;
  if (!looks) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 560;
  txt('灵性值', x, y, 50, '#fff', INK, 8, 'left');
  txt('C A T   M A G I C', x, y + 38, 20, '#fff', INK, 4, 'left');
  const ns = 104 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 116, ns, '#ffe14a', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('级', x + w + 10, y + 134, 40, '#fff', INK, 8, 'left');
  if (name === 'back') {
    txt('看起来像：通灵', x, y + 196, 32, '#fff', INK, 7, 'left');
    txt('其实是：通你', x, y + 238, 32, '#fff', INK, 7, 'left');
  } else {
    txt(`看起来像：${looks}`, x, y + 196, 32, '#fff', INK, 7, 'left');
    if (lt > 1.0) txt(`其实是：${truth}`, x, y + 238, 32 * back((lt - 1.0) / 0.3), '#fff', INK, 7, 'left');
  }
  const isBack = name === 'back';
  ctx.fillStyle = isBack ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 220, 48, 24); ctx.fill();
  txt(isBack ? '互相信任' : '+1 灵性', x + 110, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.5; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), i ? '#ffffff' : '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.6) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.full], end = STARTS[IDX.why] + 0.8;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 160, y = 130 + Math.floor(r() * 8) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function waves(x, y, gt, dir, col) {   // 声波弧线
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const u = (gt * 1.2 + i / 4) % 1, r = 30 + u * 260;
    ctx.strokeStyle = col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(x, y, r, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; cat.root.visible = false; person.root.visible = false; magic.visible = false;
  hearts.forEach(h => h.visible = false);
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(1);
  G.uCat.value = 0; G.uSplit.value = 1; G.uNight.value = 0; G.uBarrel.value = 0; G.uDesat.value = 0; G.uVig.value = 0.25;
  bokeh.enabled = false; camera.fov = 30;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; moon.intensity = 0; glassMat.color.set('#ffffff');
  setSky('#79b6f0', '#cfe6fb');
  balls.forEach((b, i) => { b.position.y = b.geometry.parameters.radius + 0.04 * Math.abs(Math.sin(gt * 3 + i)); });
  doorPivot.rotation.y = 0;
  drawTV(gt);
  const heartsAt = (cx, cy, cz, k = 1) => hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.45 + i / 14) % 1; h.position.set(cx + Math.sin(i * 2.1) * 1.3 + 0.2 * Math.sin(lt * 2 + i), cy + u * 3, cz + Math.cos(i) * 0.5); h.scale.setScalar(k * 0.32 * Math.sin(Math.PI * u) + 0.01); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {   // 钩子: 猫死死盯着空墙
      cat.root.position.set(0.6, 0, 0.6); cat.root.rotation.y = 0.9;
      cat.update(gt, { dropY: drop(lt), yaw: 0.35 + 0.08 * Math.sin(lt * 7), look: 1, ears: 0 });
      person.root.position.set(-0.9, 0, -0.6); person.root.rotation.y = 0.5; person.update(lt, { headYaw: 0.5 });
      camPos = [-0.6, 2.4, 11.5]; camTgt = [0, 1.5, 0];
      L(() => { const [x, y] = proj(person.root, [0, 3.4, 0]); bubble('它在看什么？', x, y, 40, lt - 1.4, 1); });
      break;
    }
    case 'stare': {   // 盯墙: 墙里有小声音
      cat.root.position.set(1.6, 0, 1.0); cat.root.rotation.y = Math.PI / 2;
      const twitch = Math.sin(gt * 2.4) > 0.6 ? 0.08 : 0;
      cat.update(gt, { yaw: -0.05 + twitch, tilt: 0.25 * Math.sin(lt * 1.5), look: 1, lookY: -0.3 + 0.4 * Math.sin(lt * 2) });
      camPos = [-3.0, 2.4, 9.6]; camTgt = [2.0, 0.9, 0.6]; camera.fov = 40;
      L(() => pop('？', 560, 520, 120, LAV, lt - 0.2));
      L(() => { if (lt < 0.9) return; const [x, y] = projW(3.78, 0.6, 0.9); waves(x, y, gt, -1, 'rgba(255,255,255,0.95)');
        pop('吱…', x - 60, y - 160, 56, SKY, lt - 1.1); pop('沙沙', x - 130, y + 140, 46, SKY, lt - 1.4); });
      L(() => pill('人：约2万赫兹', 540, 1180, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.8));
      L(() => pill('猫：6万赫兹以上', 540, 1270, 46, PINK, '#fff', lt - 2.3));
      break;
    }
    case 'door': {    // 门外脚步声 → 开门 → 主人进来
      cat.root.position.set(-2.2, 0, 1.2); cat.root.rotation.y = -1.2;
      const open = smooth((lt - 1.9) / 0.5);
      doorPivot.rotation.y = -1.4 * open;
      cat.update(gt, { hop: open > 0.5 ? 0.8 : 0, yaw: 0.1 * Math.sin(lt * 3), eyes: open > 0.6 ? 'happy' : 'normal', look: -1 });
      person.root.position.set(lerp(-4.4, -2.9, smooth((lt - 2.0) / 0.8)), 0, 2.0); person.root.rotation.y = Math.PI / 2; person.update(lt, { wave: lt > 2.2, headPitch: 0.2 });
      camPos = [3.2, 3.0, 6.8]; camTgt = [-2.8, 1.1, 1.8]; camera.fov = 44;
      L(() => { ['哒', '哒', '哒'].forEach((s, i) => { const [x, y] = projW(-3.7, 2.0, 1.4 + i * 0.4); pop(s, x + 30, y - 40 - i * 30, 52 + i * 12, LAV, lt - 0.3 - i * 0.4); }); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.4, 0]); pop('是她！', x, y, 56, PINK, lt - 1.4); });
      L(() => pill('回家时间也记得', 540, 1270, 44, PINK, '#fff', lt - 2.4));
      break;
    }
    case 'name': {    // 叫名字: 耳朵转过去, 身子不动
      person.root.position.set(-1.6, 0, -0.5); person.root.rotation.y = 0.8; person.update(lt, { reach: true, headYaw: 0.2 });
      cat.root.position.set(1.0, 0, 0.8); cat.root.rotation.y = 1.9;
      const turn = smooth((lt - 0.9) / 0.4), peek = smooth((lt - 2.1) / 0.4) * (1 - smooth((lt - 2.9) / 0.3));
      cat.update(gt, { eyes: lt < 2.1 ? 'half' : 'normal', yaw: -0.9 * peek, look: -1 });
      cat.ears.forEach((ep, i) => { ep.rotation.y += -1.1 * turn + 0.15 * Math.sin(gt * 9) * turn; ep.rotation.z += (i ? -1 : 1) * 0.1 * turn; });
      camPos = [0.2, 2.4, 11.8]; camTgt = [-0.2, 1.3, 0.2]; camera.fov = 38;
      L(() => { const [x, y] = proj(person.root, [0, 3.3, 0]); bubble('咪咪～', x + 40, y, 50, lt - 0.2, -1); });
      L(() => { const [x, y] = proj(cat.root, [0, 2.6, 0]); pill('耳朵：听到了', x, y - 70, 38, MINT, '#fff', lt - 1.1); pill('身体：不想动', x, y + 10, 38, LAV, '#fff', lt - 1.7); });
      L(() => pop('偷看一眼', 760, 960, 52, PINK, lt - 2.2));
      break;
    }
    case 'mood': {    // 主人难过 → 猫走过来蹭
      person.root.position.set(-0.5, 0, -0.6); person.root.rotation.y = 0.3;
      const w = smooth((lt - 0.5) / 1.6), arrive = lt > 2.1;
      person.update(lt, { sad: !arrive || lt < 2.6, headPitch: arrive ? 0.3 : 0.2, reach: lt > 2.6 });
      cat.root.position.set(lerp(2.6, 0.35, w), 0, lerp(1.4, 0.15, w)); cat.root.rotation.y = arrive ? -1.2 + 0.25 * Math.sin(lt * 5) : -2.1;
      cat.update(gt, { walk: arrive ? 0 : 1, yaw: arrive ? -0.4 : 0, pitch: arrive ? -0.2 : 0, eyes: lt > 2.6 ? 'happy' : 'normal', look: -1, tilt: arrive ? 0.3 * Math.sin(lt * 5) : 0 });
      if (lt > 2.4) heartsAt(0, 1.2, -0.2, smooth((lt - 2.4) / 0.4));
      camPos = [0.8, 2.4, 11.6]; camTgt = [0.5, 1.3, 0]; camera.fov = 38;
      L(() => { if (lt > 2.5) return; const [x, y] = proj(person.root, [0, 3.7, 0]);   // 小乌云
        ctx.fillStyle = '#9aa3c4'; for (const [dx, r] of [[-50, 40], [0, 56], [50, 40]]) { ctx.beginPath(); ctx.arc(x + dx, y + 6 * Math.sin(gt * 3), r, 0, 7); ctx.fill(); }
        ctx.strokeStyle = '#7fb6ec'; ctx.lineWidth = 6; for (let i = 0; i < 4; i++) { const yy = y + 40 + ((gt * 160 + i * 30) % 90); ctx.beginPath(); ctx.moveTo(x - 45 + i * 30, yy); ctx.lineTo(x - 52 + i * 30, yy + 18); ctx.stroke(); } });
      L(() => pill('看表情 ✓', 330, 1250, 42, MINT, '#fff', lt - 1.6));
      L(() => pill('听语气 ✓', 750, 1250, 42, SKY, '#fff', lt - 1.9));
      break;
    }
    case 'blink': {   // 猫脸特写: 慢慢眨眼
      cat.root.position.set(0, 0, 0); cat.root.rotation.y = 0;
      const close = smooth((lt - 0.7) / 0.8) * (1 - smooth((lt - 2.0) / 0.8));
      cat.update(gt, { open: 1 - close, yaw: -0.12 * Math.sin(lt * 0.8), tilt: 0.12 + 0.05 * Math.sin(lt), look: 0.2 });
      camPos = [0, 1.5, 6.6]; camTgt = [0, 1.25, 0]; camera.fov = 32;
      bokeh.enabled = true; bokeh.uniforms.focus.value = 2.6; bokeh.uniforms.aperture.value = 0.004; bokeh.uniforms.maxblur.value = 0.015;
      L(() => ['慢～', '慢～', '眨～'].forEach((s, i) => pop(s, 260 + i * 280, 330, 70, PINK, lt - 0.6 - i * 0.35)));
      L(() => pill('慢眨眼 = 放松、友好', 540, 1260, 44, PINK, '#fff', lt - 2.0));
      break;
    }
    case 'zoom': {    // 凌晨跑酷
      hemi.intensity = 0.7; hemi.color.set('#b9b4ff'); sun.intensity = 0.5; moon.intensity = 4;
      glassMat.color.set('#5a6ab0'); setSky('#3c3f8f', '#7a6fc4');
      const u = lt * 1.15, x = 1.5 * Math.sin(u * Math.PI * 0.9), z = 0.6 + 0.9 * Math.sin(u * Math.PI * 1.8);
      const dx = Math.cos(u * Math.PI * 0.9), dz = Math.cos(u * Math.PI * 1.8);
      cat.root.position.set(x, 0, z); cat.root.rotation.y = Math.atan2(dx * 1.5, dz * 0.9 * 2);
      cat.update(gt * 1.8, { walk: 1.6, hop: 1.4, ears: 0.6, eyes: 'normal', look: 0.5 });
      camPos = [0, 3.4, 12]; camTgt = [0, 1.0, 0.3]; camera.fov = 36;
      L(() => { const [px, py] = proj(cat.root, [0, 0.6, -1.4]); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        const s = dx > 0 ? -1 : 1; for (let i = 0; i < 4; i++) { const yy = py - 60 + i * 40, o = ((gt * 600 + i * 50) % 80); ctx.beginPath(); ctx.moveTo(px + s * (20 + o), yy); ctx.lineTo(px + s * (120 + o), yy); ctx.stroke(); } });
      L(() => pill('凌晨 3:00', 840, 300, 44, 'rgba(66,38,63,0.85)', '#fff', lt - 0.1));
      L(() => pop('冲鸭！', 540, 520, 90, '#ffe14a', lt - 0.5));
      L(() => pill('黄昏、清晨最来劲', 540, 1260, 44, LAV, '#fff', lt - 1.8));
      break;
    }
    case 'full': {    // 高潮: 灵性满格
      magic.visible = true; magic.material.uniforms.uTime.value = gt;
      cat.root.position.set(0, 0, 0.4); cat.root.rotation.y = lt * 1.6;
      cat.update(gt, { hop: 1.2, eyes: 'normal', look: Math.sin(lt * 4), yaw: 0.3 * Math.sin(lt * 4), tilt: 0.2 * Math.sin(lt * 3) });
      person.root.position.set(-1.8, 0, -0.6); person.root.rotation.y = 0.5; person.update(lt, { shock: true });
      hemi.color.set('#fff0d8');
      camPos = [0, 2.2, 11]; camTgt = [0, 1.4, 0.3]; camera.fov = 36;
      L(() => { const [cx, cy] = proj(cat.root, [0, 1.0, 0]);
        ['耳朵灵', '鼻子灵', '记性好', '会看脸色'].forEach((s, i) => { const a = lt * 2.2 + i * Math.PI / 2;
          pill(s, cx + Math.cos(a) * 330, cy + Math.sin(a) * 200, 40, [PINK, SKY, MINT, LAV][i], '#fff', lt - 0.2 - i * 0.15); }); });
      L(() => pop('MAX!', 540, 1000 - 40, 120, '#ffe14a', lt - 1.2));
      break;
    }
    case 'why': {
      room.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      cat.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.15 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3) });
      ['耳朵：听得到更高的声音', '鼻子：比人灵敏得多', '记性：记得你的作息', '观察：会看表情、听语气']
        .forEach((s, i) => L(() => pill(s, 540, 290 + i * 116, 40, '#ffffff', INK, lt - 0.3 - i * 0.6)));
      camPos = [0, 2.1, 9.2]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {    // 温暖反转: 猫走过来, 和主人互相慢眨眼
      const w = smooth(lt / 1.8);
      cat.root.position.set(lerp(-1.6, 0.15, w), 0, lerp(1.2, 0.5, w)); cat.root.rotation.y = lerp(1.3, 0.7, w);
      const cl = smooth((lt - 2.2) / 0.6) * (1 - smooth((lt - 3.4) / 0.6));
      cat.update(gt, { walk: w < 1 ? 1 : 0, yaw: 0.1, pitch: -0.25 * w, open: lt > 2.0 ? 1 - cl : undefined, look: 1 });
      person.root.position.set(1.4, 0, -0.3); person.root.rotation.y = -0.7; person.update(lt, { headYaw: 0.3, headPitch: 0.15, blink: cl > 0.6, reach: lt > 3.8 });
      if (lt > 3.4) heartsAt(0.7, 1.0, 0.3, smooth((lt - 3.4) / 0.4));
      hemi.color.set('#ffe6d6');
      camPos = [-0.6, 2.2, 9.8]; camTgt = [0.7, 1.4, 0]; camera.fov = 38;
      L(() => { const [x, y] = proj(cat.root, [0, 2.5, 0]); pop('慢眨眼', x, y, 50, PINK, lt - 2.2); });
      L(() => { const [x, y] = proj(person.root, [0, 3.5, 0]); pop('回眨一下', x, y, 50, MINT, lt - 2.5); });
      break;
    }
    case 'end': {
      room.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      cat.update(gt, { hop: 0.6, eyes: 'happy', yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      heartsAt(0, 0.5, -0.5, 1);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { full: 0.03, zoom: 0.012 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const sh = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = name === 'blink' ? 0.05 : 0.18;
  pos.x += amp * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 575); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-430, -145, 860, 290, 36); ctx.fill();
    txt('假如你家猫的灵性', 0, -55, 76, INK); txt('每分钟升一级', 0, 50, 84, '#ee7a3c'); ctx.restore();
    txt('会发生什么？', 540, 790, 76, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('猫不通灵', 540, 500, 84, '#ffffff', '#c23f74', 14);
    txt('它只是通你', 540, 610, 84, '#ffffff', '#c23f74', 14);
    ctx.globalAlpha = clamp((lt - 0.8) / 0.4);
    txt('你家猫有什么“灵性”时刻？', 540, 750, 54, INK, '#ffffff', 10);
    txt('评论区说说 ↓', 540, 850, 54, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = a * 0.9;
    txt('科普内容参考公开动物行为研究 · 画面为夸张演示', 540, 1840, 26, '#ffffff', INK, 5);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
