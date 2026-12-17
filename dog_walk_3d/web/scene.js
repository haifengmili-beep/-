// 《狗狗为什么不喜欢出门？》 3D 科普版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makePerson } from './lib.js';
import { makeGirl, patTex } from './girl.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 抗拒值起, 抗拒值止, 字幕, 英文, 原因, 表现]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', ''],
  [3.4, 'leash', 0, 15, '拿起牵引绳，狗狗却趴地不走\n不一定是懒，可能另有原因', "You grab the leash, your dog lies down and won't move. It may not be laziness.", '？？？', '趴地刹车'],
  [3.6, 'noise', 15, 30, '原因1：怕噪音\n狗能听到更高、更细的声音', 'Reason 1: Noise. Dogs hear higher-pitched and fainter sounds than we do.', '怕噪音', '耳朵后压、发抖'],
  [3.4, 'social', 30, 45, '原因2：小时候见得少\n陌生人、陌生狗都像怪兽', 'Reason 2: Little exposure as a puppy. Strangers and other dogs look like monsters.', '见识少', '躲到主人身后'],
  [3.4, 'bad', 45, 60, '原因3：在外面被吓过\n它会记住那个地方', 'Reason 3: A scary moment outside. Dogs remember where it happened.', '被吓过', '到路口就不走'],
  [3.4, 'hot', 60, 72, '原因4：地面太烫\n气温30℃时，柏油路可能超过50℃', 'Reason 4: Hot ground. At 30°C air, asphalt can top 50°C.', '烫爪子', '一直抬脚'],
  [3.4, 'pain', 72, 86, '原因5：身体不舒服\n关节疼、太胖、年纪大，走路就累', 'Reason 5: Pain or discomfort. Sore joints, extra weight or old age make walks hard.', '身体疼', '走两步就停'],
  [3.2, 'harness', 86, 100, '原因6：项圈勒、被猛拽\n出门 = 难受的回忆', 'Reason 6: A tight collar and hard tugs. Going out means discomfort.', '被勒疼', '一拽就往后退'],
  [4.6, 'why', 0, 0, '不想出门，往往是在说：\n我怕、我疼、我不舒服', 'Not wanting to go out often means: I\'m scared, I hurt, I\'m uncomfortable.', '', ''],
  [4.8, 'back', 100, 10, '慢慢来，让出门变成开心的事\n它会自己往门口跑', 'Take it slow and make walks fun. Soon it will run to the door on its own.', '慢慢来', '尾巴摇成螺旋桨'],
  [3.6, 'end', 0, 0, '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['我家狗就这样', '原来不是懒', '刹车狗实锤', '马上换胸背带', '夏天先摸地面', '心疼狗狗', '涨知识了', '+1',
  '汪汪汪', '慢慢来', '别再猛拽了', '它只是害怕', '哈哈哈哈', '学到了', '原来要看兽医'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d5e', ORANGE = '#f07a2e';

// ------------------------------------------------------------------ renderer + 调色
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
const SS = 2;   // 超采样: 3D 画面按 2 倍分辨率 (2160×3840) 渲染再缩到 1080×1920, 边缘和贴图更清晰
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
// 回忆(褐色) / 热浪(扭曲 + 暖色) / 暗角
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSepia: { value: 0 }, uHeat: { value: 0 }, uVig: { value: 0.22 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uSepia, uHeat, uVig; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      uv.x += sin(uv.y*90.0 + uTime*9.0) * 0.0022 * uHeat * smoothstep(0.75, 0.25, uv.y);
      vec3 c = texture2D(tDiffuse, uv).rgb;
      c *= mix(vec3(1.0), vec3(1.07, 0.97, 0.86), uHeat);
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(c, vec3(l)*vec3(1.12,0.96,0.76) + (hash(vUv*vec2(540.,960.)+fract(uTime*9.)*77.)-0.5)*0.07, uSepia);
      c *= mix(1.0, smoothstep(0.95,0.3,length((vUv-0.5)*vec2(1.0,1.3))), uVig + 0.5*uSepia);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const aimSun = (x, z) => { sun.position.set(x + 4, 10, z + 6); sun.target.position.set(x, 0, z); };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#5fa8f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 室内: 门口
const room = new THREE.Group(); scene.add(room);
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 3.7, 4.5, 1.6); room.add(sw); }
  // 大门: 薄荷绿, 带小窗和把手
  const door = box(1.5, 2.9, 0.16, '#6cc9b0', 0.05); door.position.set(1.55, 1.45, -3.3); room.add(door);
  for (const [w, h, x, y] of [[1.8, 0.16, 1.55, 3.0], [0.16, 3.0, 0.7, 1.5], [0.16, 3.0, 2.4, 1.5]]) { const f = box(w, h, 0.22, '#ffffff', 0.03); f.position.set(x, y, -3.28); room.add(f); }
  const dwin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: '#bfe3fb' })); dwin.position.set(1.55, 2.25, -3.21); room.add(dwin);
  const knob = mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#ffd24a', { metalness: 0.5, roughness: 0.3 })); knob.position.set(2.05, 1.35, -3.18); room.add(knob);
  // 鞋柜 + 挂钩 + 地垫 + 绿植
  const rack = box(1.4, 0.7, 0.6, '#f6c77a', 0.06); rack.position.set(-1.2, 0.35, -2.9); room.add(rack);
  for (let i = 0; i < 3; i++) { const s = box(0.3, 0.14, 0.42, ['#f27aa0', '#7fb6ec', '#ffffff'][i], 0.05); s.position.set(-1.6 + i * 0.4, 0.77, -2.85); room.add(s); }
  const mat = mesh(new THREE.BoxGeometry(1.8, 0.03, 0.9), std('#f7c1d3'), false, true); mat.position.set(1.55, 0.015, -2.5); room.add(mat);
  const rug = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 48), std('#c9b3f0'), false, true); rug.position.set(-0.5, 0.015, 0.4); room.add(rug);
  const pot = box(0.5, 0.5, 0.5, '#ec8a74', 0.06); pot.position.set(-2.9, 0.25, -2.6); room.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.13, 0.8, 0.13, '#5aae73', 0.04); l.position.set(-3.02 + i * 0.05, 0.85, -2.6); l.rotation.z = -0.6 + i * 0.24; room.add(l); }
  const frame = box(1.0, 0.8, 0.06, '#ffffff', 0.03); frame.position.set(-1.2, 2.4, -3.35); room.add(frame);
  const pic = canvasTex(200, 160, (g) => { g.fillStyle = '#ffe7a8'; g.fillRect(0, 0, 200, 160); g.fillStyle = '#e7a676'; g.fillRect(70, 50, 60, 50); g.fillRect(55, 45, 18, 40); g.fillRect(127, 45, 18, 40); g.fillStyle = '#1b1218'; g.fillRect(84, 66, 10, 10); g.fillRect(106, 66, 10, 10); });
  const picM = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.64), new THREE.MeshBasicMaterial({ map: pic })); picM.position.set(-1.2, 2.4, -3.31); room.add(picM);
}

// ------------------------------------------------------------------ 室外: 马卡龙小街
const town = new THREE.Group(); scene.add(town);
const clouds = [], trees = [];
{
  const grass = mesh(new THREE.PlaneGeometry(120, 80), std('#86cf62'), false, true); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.01; town.add(grass);
  const tiles = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f6d5c4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e4b6a2'; g.lineWidth = 6;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(60, 4);
  const walk = mesh(new THREE.BoxGeometry(120, 0.06, 4), std('#ffffff', { map: tiles }), false, true); walk.position.set(0, 0.03, 0.5); town.add(walk);
  const curb = mesh(new THREE.BoxGeometry(120, 0.14, 0.25), std('#ffffff'), false, true); curb.position.set(0, 0.07, -1.55); town.add(curb);
  const road = mesh(new THREE.BoxGeometry(120, 0.02, 4.2), std('#7d7289'), false, true); road.position.set(0, 0.01, -3.75); town.add(road);
  for (let x = -60; x < 60; x += 3) { const d = mesh(new THREE.BoxGeometry(1.5, 0.03, 0.14), std('#ffe36a'), false, true); d.position.set(x, 0.02, -3.75); town.add(d); }
  const walk2 = mesh(new THREE.BoxGeometry(120, 0.06, 2), std('#ffffff', { map: tiles }), false, true); walk2.position.set(0, 0.03, -6.8); town.add(walk2);
  // 房子: 马卡龙色 + 白窗
  const cols = ['#f39cb4', '#7fb3f0', '#f6cf5c', '#7fd0a3', '#b79cf0', '#ff9f7a'];
  const r = rng(21);
  for (let x = -40, i = 0; x < 40; i++) {
    const w = 2.6 + r() * 1.6, h = 3.5 + r() * 4.5, c = cols[i % cols.length];
    const b = box(w, h, 2.4, c, 0.12); b.position.set(x + w / 2, h / 2, -9.4); town.add(b);
    const win = canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.roundRect(28, 24, 72, 80, 10); g.fill(); g.fillStyle = 'rgba(140,190,240,0.6)'; g.fillRect(40, 36, 48, 56); });
    win.wrapS = win.wrapT = THREE.RepeatWrapping; win.repeat.set(Math.round(w / 0.9), Math.round(h / 1.1));
    const wp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.6), new THREE.MeshBasicMaterial({ map: win, transparent: true })); wp.position.set(x + w / 2, h / 2 + 0.1, -8.19); town.add(wp);
    const roof = box(w + 0.3, 0.3, 2.7, '#ffffff', 0.1); roof.position.set(x + w / 2, h + 0.15, -9.4); town.add(roof);
    x += w + 0.25;
  }
  // 树 + 路灯 + 小花
  for (let x = -30; x < 30; x += 5.2) {
    const t = new THREE.Group(); t.position.set(x + 1.3, 0, -6.6); town.add(t);
    const tr = box(0.3, 1.4, 0.3, '#b98252', 0.06); tr.position.y = 0.7; t.add(tr);
    const c1 = box(1.5, 1.2, 1.5, '#5fbf6e', 0.3); c1.position.y = 1.9; t.add(c1);
    const c2 = box(1.0, 0.8, 1.0, '#7fd884', 0.25); c2.position.y = 2.75; t.add(c2);
    trees.push(t);
  }
  for (let x = -28; x < 30; x += 7) {
    const p = box(0.12, 3.0, 0.12, '#ffffff', 0.04); p.position.set(x, 1.5, -1.3); town.add(p);
    const l = box(0.4, 0.25, 0.4, '#ffe68a', 0.08); l.position.set(x, 3.05, -1.3); town.add(l);
  }
  const fc = ['#ff7aa8', '#ffd34d', '#ffffff', '#b28cff', '#ff9f7a'];
  for (let i = 0; i < 70; i++) { const f = box(0.16, 0.16, 0.16, fc[i % 5], 0.05); f.position.set(-25 + r() * 50, 0.08, 2.8 + r() * 4); town.add(f); }
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group(); c.userData = { x0: -24 + i * 9, y: 9 + r() * 4, z: -22 - r() * 6 }; town.add(c);
    for (const [w, h, x, y] of [[3, 1.2, 0, 0], [1.8, 1.0, -0.6, 0.7], [1.6, 0.9, 0.8, 0.5]]) { const p = mesh(rbox(w, h, 1.4, 0.4), std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 }), false, false); p.position.set(x, y, 0); c.add(p); }
    clouds.push(c);
  }
}
// 大卡车 (按喇叭)
const truck = new THREE.Group(); town.add(truck);
const wheels = [];
{
  const cargo = box(2.6, 1.6, 1.6, '#ffd36b', 0.1); cargo.position.set(-0.6, 1.15, 0); truck.add(cargo);
  const stripe = box(2.62, 0.25, 1.62, '#ff8fb0', 0.05); stripe.position.set(-0.6, 1.0, 0); truck.add(stripe);
  const cab = box(1.1, 1.25, 1.5, '#f28b6b', 0.12); cab.position.set(1.35, 0.98, 0); truck.add(cab);
  const ws = box(0.06, 0.5, 1.2, '#bfe3fb', 0.02); ws.position.set(1.91, 1.25, 0); truck.add(ws);
  for (const [x, z] of [[-1.3, 0.75], [-1.3, -0.75], [1.3, 0.75], [1.3, -0.75]]) {
    const w = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 20), std('#3a3040')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.33, z); truck.add(w); wheels.push(w);
  }
  const lamp = box(0.08, 0.2, 0.3, '#fff4b0', 0.03); lamp.position.set(1.92, 0.65, 0.5); truck.add(lamp);
}
// 回忆里的电动车
const scooter = new THREE.Group(); town.add(scooter);
{
  const b = box(1.4, 0.4, 0.4, '#ff7aa8', 0.1); b.position.y = 0.55; scooter.add(b);
  const st_ = box(0.1, 0.9, 0.1, '#5a4a66', 0.03); st_.position.set(0.6, 1.1, 0); scooter.add(st_);
  const hb = box(0.1, 0.1, 0.7, '#5a4a66', 0.03); hb.position.set(0.6, 1.55, 0); scooter.add(hb);
  for (const x of [-0.55, 0.6]) { const w = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 16), std('#3a3040')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.25, 0); scooter.add(w); }
}
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

// ------------------------------------------------------------------ 角色
const dog = makeDog(); scene.add(dog.root);
// 造型 E2: 狗狗戴同款蓝色棒球帽 + 天空蓝爱心领巾 (和主人的爱心大T 配套)
let dogBandana;
{
  dog.tag.visible = false;
  const cap = new THREE.Group(), cm = std('#3f7fd6'), w = 0.82, d = 0.72;
  const crown = box(w, w * 0.32, d, cm, w * 0.14); crown.position.y = w * 0.1; cap.add(crown);
  const brim = box(w * 0.8, w * 0.05, d * 0.5, cm, 0.02); brim.position.set(0, -w * 0.03, d * 0.68); brim.rotation.x = 0.12; cap.add(brim);
  const btn = box(w * 0.1, w * 0.06, w * 0.1, '#ffffff', 0.01); btn.position.y = w * 0.28; cap.add(btn);
  const logo = box(w * 0.22, w * 0.16, 0.02, '#ffffff', 0.01); logo.position.set(0, w * 0.12, d / 2 + 0.005); cap.add(logo);
  const hrt = box(w * 0.09, w * 0.09, 0.02, '#ff6f91', 0.01); hrt.position.set(0, w * 0.12, d / 2 + 0.015); hrt.rotation.z = Math.PI / 4; cap.add(hrt);
  cap.position.set(0, 0.97, 0.06); cap.rotation.z = 0.12; dog.headPivot.add(cap);
  const bt = patTex('heart', '#86bdf0', ['#ffffff', '#ff8fab']);
  dogBandana = mesh(new THREE.ConeGeometry(0.5, 0.56, 3), std('#ffffff', { map: bt, emissive: new THREE.Color('#86bdf0'), emissiveIntensity: 0.15 }));
  dogBandana.scale.z = 0.22; dogBandana.rotation.set(Math.PI, 0, 0); dogBandana.position.set(0, 0.92, 0.46); dog.bodyPivot.add(dogBandana);
  dog.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
const bigDog = makeDog({ body: '#9a8fae', head: '#b3a9c6', ear: '#5e5472', muzzle: '#e9e4f2', tail: '#9a8fae', tip: '#5e5472', paw: '#e9e4f2', collar: '#3d3550' });
bigDog.root.scale.setScalar(1.45); scene.add(bigDog.root);
// 主人: 造型 E2 女生 (长卷发 + 蓝色棒球帽 + 爱心大T + 牛仔短裤), 包一层和原来一样的接口 (hold / pull / walk / worry)
const girl = makeGirl('E2'); scene.add(girl.root);
const person = {
  root: girl.root, hand: new THREE.Object3D(),
  update(t, o = {}) {
    const q = { headYaw: o.headYaw, wave: o.wave, shock: o.shock };
    if (o.walk) Object.assign(q, { walk: true, walkAmp: 0.45 * o.walk, walkHz: 8 });
    if (o.hold) Object.assign(q, { armRZ: 0.2, armRX: -0.75 + (o.pull || 0) * 0.5 + 0.05 * Math.sin(t * 3) });
    if (o.worry) Object.assign(q, { armLZ: -0.5, armLX: -1.1 + 0.08 * Math.sin(t * 4) });
    girl.root.visible = true; girl.update(t, q);
    if (o.walk) girl.root.position.y += o.walk * 0.04 * Math.abs(Math.sin(t * 8));
    girl.root.rotation.x = -(o.pull || 0) * 0.12;
  },
};
person.hand.position.set(0, -0.86, 0.02); girl.arms[1].add(person.hand);
const strangers = [
  makePerson({ dress: '#f6b93b', dressDk: '#d99a1f', hair: '#2a2028', hairHi: '#3e3040', shoe: '#5b8fe0', bow: '#5b8fe0' }),
  makePerson({ dress: '#8f7be0', dressDk: '#7262c4', hair: '#d9a35c', hairHi: '#e8b874', shoe: '#ffffff', bow: '#ffd34d' }),
];
strangers.forEach(s => scene.add(s.root));
// 牵引绳: 一串小方块
const leashSegs = []; const leashMat = std('#ff6f91');
for (let i = 0; i < 28; i++) { const m = mesh(rbox(0.05, 0.05, 1, 0.02), leashMat); scene.add(m); leashSegs.push(m); }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
function setLeash(sag) {
  scene.updateMatrixWorld(true);
  person.hand.getWorldPosition(_a); dog.anchor.getWorldPosition(_b);
  const mid = _a.clone().add(_b).multiplyScalar(0.5); mid.y -= sag;
  const pt = (u, v) => v.set(0, 0, 0).addScaledVector(_a, (1 - u) ** 2).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(_b, u * u);
  leashSegs.forEach((m, i) => {
    m.visible = true; pt(i / leashSegs.length, _p); pt((i + 1) / leashSegs.length, _q);
    m.position.copy(_p).add(_q).multiplyScalar(0.5); m.scale.set(1, 1, _p.distanceTo(_q) + 0.01); m.lookAt(_q);
  });
}
const glowTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60); gr.addColorStop(0, 'rgba(255,60,80,1)'); gr.addColorStop(0.5, 'rgba(255,60,80,0.5)'); gr.addColorStop(1, 'rgba(255,60,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const glows = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthTest: false, blending: THREE.AdditiveBlending })); scene.add(s); return s; });
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(90, [16, 9, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(55, [16, 9, 12], '#ff9fc2', 1.1 * SS, 11, -0.35); scene.add(petals);
const heatPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), new THREE.MeshBasicMaterial({ color: '#ff7a3c', transparent: true, opacity: 0, depthWrite: false }));
heatPlane.rotation.x = -Math.PI / 2; heatPlane.position.set(0, 0.07, 0.5); town.add(heatPlane);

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
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 说话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.35); size *= k; y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, y + h / 2 - 2); ctx.lineTo(x + 4 * k, y + h / 2 + 26 * k); ctx.lineTo(x + 18 * k, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt, dur) {
  const [, name, s0, s1, , , why, act] = sc;
  if (!why) return;
  const v = Math.round(lerp(s0, s1, smooth(clamp(lt / (dur * 0.85)))));
  const x = 34, y = 470;
  txt('出门抗拒值', x, y, 46, '#fff', INK, 8, 'left');
  txt('W A L K   R E F U S A L', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = 96 * (0.7 + 0.3 * back(lt / 0.4));
  txt(String(v), x, y + 110, ns, v > 80 ? '#ffd2da' : '#fff', INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`原因: ${why}`, `表现: ${act}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const ok = name === 'back';
  ctx.fillStyle = ok ? MINT : '#e8587e'; ctx.beginPath(); ctx.roundRect(x, y + 276, 240, 48, 24); ctx.fill();
  txt(ok ? '愿意出门啦' : name === 'leash' ? '找原因 →' : '+1 原因', x + 120, y + 301, 30, '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - i * 0.12; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.2) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.harness], end = STARTS[IDX.why] + 0.3;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.6), r = rng(2027);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 60; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 300 + r() * 160, y = 130 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function soundRings(x, y, age, col = '#ffffff') {   // 声波
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const u = ((age * 1.6) + k / 4) % 1, r = 40 + u * 300;
    ctx.strokeStyle = col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 12 * (1 - u) + 3;
    for (const a0 of [Math.PI * 0.75, -Math.PI * 0.25]) { ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + Math.PI * 0.5); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}
function warnSign(x, y, age) {
  if (age < 0) return;
  const s = 110 * back(age / 0.35); y += 8 * Math.sin(age * 4);
  ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x + s * 0.6, y + s * 0.45); ctx.lineTo(x - s * 0.6, y + s * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke();
  txt('!', x, y + s * 0.08, s * 0.7, INK);
}
function thermo(x, y, k, age) {   // 温度计
  if (age < 0) return;
  const a = back(age / 0.35); ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-30, -230, 60, 260, 30); ctx.fill(); ctx.beginPath(); ctx.arc(0, 40, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(0, 40, 38, 0, 7); ctx.fill();
  const hh = lerp(60, 210, k); ctx.beginPath(); ctx.roundRect(-14, 20 - hh, 28, hh + 10, 14); ctx.fill();
  ctx.strokeStyle = '#e8b8b8'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(14, -200 + i * 36); ctx.lineTo(28, -200 + i * 36); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(lt / 0.7)) * 5;

function setup(name, lt, dur, gt) {
  room.visible = false; town.visible = true; stage.visible = false;
  dog.root.visible = bigDog.root.visible = person.root.visible = false; strangers.forEach(s => s.root.visible = false);
  leashSegs.forEach(m => m.visible = false); glows.forEach(g => g.visible = false); hearts.forEach(h => h.visible = false);
  truck.visible = scooter.visible = false; heatPlane.material.opacity = 0;
  for (const o of [dog.root, person.root, bigDog.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); }
  dog.root.scale.setScalar(1);
  G.uSepia.value = 0; G.uHeat.value = 0; G.uVig.value = 0.22;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#5fa8f0', '#d4ecfb'); aimSun(0, 0); camera.fov = 30;
  clouds.forEach((c, i) => c.position.set(c.userData.x0 + ((gt * 0.5 + i * 3) % 54) - 27 + 27 * 0, c.userData.y + 0.3 * Math.sin(gt + i), c.userData.z));
  trees.forEach((t, i) => { t.rotation.z = 0.03 * Math.sin(gt * 1.4 + i); });
  let camPos = [0, 2.4, 11.5], camTgt = [0, 1.3, 0];
  switch (name) {
    case 'title': {
      dog.root.position.set(0.7, 0, 0.6); dog.root.rotation.y = -0.35;
      dog.update(gt, { hop: 1, yaw: 0.35 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.6), wag: 1, mouth: 'pant', eyes: 'happy' });
      person.root.position.set(-1.0, 0, 0.2); person.root.rotation.y = 0.35; person.update(lt, { wave: true });
      camPos = [0, 2.6, 13]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'leash': {   // 门口: 主人拿起绳子, 狗趴地刹车
      room.visible = true; town.visible = false;
      setSky('#f2a7c3', '#f2a7c3');
      person.root.position.set(1.4, 0, -1.7); person.root.rotation.y = -0.55;
      const pull = 0.35 + 0.25 * Math.max(0, Math.sin(lt * 5));
      person.update(lt, { hold: true, pull, headYaw: -0.2 });
      dog.root.position.set(-0.7, 0, 0.6); dog.root.rotation.y = 0.9;
      const k = smooth((lt - 0.3) / 0.5);
      dog.update(gt, { crouch: k, yaw: lerp(0, -0.7, k), pitch: 0.15 * k, ears: 0.5 * k, tuck: 0.3, wag: 0.05, eyes: k > 0.5 ? 'normal' : 'normal', brow: 'worry', mouth: 'flat', tug: 0.25 * pull });
      setLeash(0.15);
      camPos = [0.2, 2.1, 8.6]; camTgt = [0.1, 1.1, -0.5];
      L(() => { const [x, y] = proj(person.root, [0, 4.1, 0]); bubble('出门啦～', Math.min(x, 900), y, 46, lt - 0.1); });
      L(() => { const [x, y] = proj(dog.root, [0, 2.0, 0]); pop('不去！', x + 170, y + 60, 84, RED, lt - 1.0); });
      L(() => pill('趴地刹车 ×1', 540, 1260, 44, PINK, '#fff', lt - 1.7));
      break;
    }
    case 'noise': {   // 大卡车按喇叭: 狗耳朵后压、发抖
      const tx = lerp(-16, 16, lt / 3.4);
      truck.visible = true; truck.position.set(tx, 0, -3.2); wheels.forEach(w => w.rotation.y = -gt * 12);
      dog.root.position.set(0.2, 0, 0.6); dog.root.rotation.y = 0.15;
      const fear = smooth((lt - 0.9) / 0.3);
      dog.update(gt, { crouch: 0.45 * fear, ears: fear, tuck: fear, wag: 0, shake: fear, eyes: fear > 0.3 ? 'scared' : 'normal', brow: fear > 0.3 ? 'worry' : '', mouth: fear > 0.3 ? 'wobble' : 'smile', yaw: lerp(0, -0.5, fear) + 0.2 * Math.sin(lt * 3) * (1 - fear), look: -fear });
      person.root.position.set(1.7, 0, 0.1); person.root.rotation.y = -0.3; person.update(lt, { hold: true, headYaw: -0.4 });
      setLeash(0.35);
      camPos = [0.6, 2.2, 10.5]; camTgt = [0.4, 1.3, -1.0];
      L(() => { if (lt > 0.8 && lt < 2.6) { const [x, y] = proj(truck, [1.9, 1.2, 0]); soundRings(x, y, lt - 0.8, '#ffe36a'); pop('嘀——！', x, y - 230, 80, ORANGE, lt - 0.85); } });
      L(() => pill('人耳：最高约 2万赫兹', 540, 1150, 40, 'rgba(66,38,63,0.8)', '#fff', lt - 1.5));
      L(() => pill('狗耳：最高约 4.5万赫兹', 540, 1260, 44, PINK, '#fff', lt - 2.0));
      break;
    }
    case 'social': {  // 陌生人 + 大狗走过来, 小狗躲到主人身后
      const k = smooth(lt / 2.2);
      person.root.position.set(0.9, 0, 0.6); person.root.rotation.y = -0.4; person.update(lt, { hold: true, headYaw: -0.3 });
      dog.root.position.set(lerp(0.2, 1.55, smooth(lt / 0.9)), 0, lerp(0.8, -0.2, smooth(lt / 0.9))); dog.root.rotation.y = -0.6;
      dog.update(gt, { crouch: 0.35, ears: 1, tuck: 1, wag: 0, shake: 1, eyes: 'scared', brow: 'worry', mouth: 'wobble', yaw: 0.5, look: -1 });
      strangers[0].root.position.set(lerp(-5.5, -2.4, k), 0, 0.2); strangers[0].root.rotation.y = 1.0; strangers[0].update(lt + 1, { walk: 1 - k, wave: k > 0.8 });
      strangers[1].root.position.set(lerp(-7.5, -3.6, k), 0, -0.6); strangers[1].root.rotation.y = 1.2; strangers[1].update(lt + 2, { walk: 1 - k });
      bigDog.root.position.set(lerp(-5.0, -1.9, k), 0, 1.0); bigDog.root.rotation.y = 1.3;
      bigDog.update(gt, { walk: 1 - k, wag: 0.8, mouth: Math.sin(lt * 7) > 0 ? 'o' : 'smile', yaw: 0.2, hop: k > 0.9 ? 0.4 : 0 });
      setLeash(0.25);
      camPos = [0.3, 2.5, 11.5]; camTgt = [0.1, 1.4, 0];
      L(() => { const [x, y] = proj(bigDog.root, [0, 2.3, 0.5]); if (lt > 1.2) pop('汪！汪！', Math.max(x, 400), Math.min(y, 380), 70, LAV, lt - 1.2); });
      L(() => { const [x, y] = proj(dog.root, [0, 2.1, 0]); pop('救命…', Math.min(x + 60, 940), y - 40, 56, SKY, lt - 1.6); });
      L(() => pill('社会化关键期：约3～14周', 540, 1260, 42, PINK, '#fff', lt - 1.9));
      break;
    }
    case 'bad': {     // 回忆: 电动车冲过来; 现在: 到路口就不走
      const mem = lt > 0.25 && lt < 1.55;
      G.uSepia.value = mem ? smooth((lt - 0.25) / 0.15) * (1 - smooth((lt - 1.4) / 0.15)) : 0;
      dog.root.position.set(0, 0, 0.7); dog.root.rotation.y = 0.9;
      person.root.position.set(1.8, 0, 0.4); person.root.rotation.y = 1.1;
      if (mem) {
        scooter.visible = true; scooter.position.set(lerp(9, -9, (lt - 0.25) / 1.3), 0, 1.5);
        dog.update(gt, { ears: 1, tuck: 1, crouch: 0.3, shake: 1, eyes: 'scared', brow: 'worry', mouth: 'o', yaw: 0.6, look: 1 });
        person.update(lt, { hold: true });
      } else {
        const tug = lt > 1.55 ? 0.6 + 0.3 * Math.max(0, Math.sin(lt * 6)) : 0;
        dog.update(gt, { ears: 0.8, tuck: 0.8, crouch: 0.35, tug, eyes: lt > 1.55 ? 'scared' : 'normal', brow: 'worry', mouth: 'flat', yaw: -0.3, wag: 0.05 });
        person.update(lt, { hold: true, pull: lt > 1.55 ? 0.6 : 0, headYaw: -0.6, walk: 0 });
      }
      setLeash(lt > 1.55 ? 0.02 : 0.3);
      camPos = [-0.6, 2.4, 10.2]; camTgt = [0.6, 1.2, 0.3];
      L(() => { if (mem) { pill('回忆', 540, 300, 50, 'rgba(66,38,63,0.85)', '#fff', lt - 0.3); const [x, y] = proj(scooter, [0.6, 1.8, 0]); pop('嘀嘀！', x, y, 76, ORANGE, lt - 0.35); } });
      L(() => { warnSign(880, 330, lt - 1.7); pill('危险路口', 880, 450, 40, RED, '#fff', lt - 1.9); });
      L(() => pill('它把"路口"和"害怕"连在了一起', 540, 1260, 40, PINK, '#fff', lt - 2.0));
      break;
    }
    case 'hot': {     // 烈日 + 烫地面: 抬脚跳
      G.uHeat.value = smooth(lt / 0.8); setSky('#3f9cf2', '#ffe9b8'); sun.color.set('#ffe2b0'); sun.intensity = 3.0; hemi.color.set('#fff0d0');
      heatPlane.material.opacity = 0.18 + 0.08 * Math.sin(gt * 6);
      dog.root.position.set(0, 0, 0.6); dog.root.rotation.y = 0.35;
      const k = smooth((lt - 0.5) / 0.3);
      dog.update(gt, { pawLift: k, mouth: 'pant', eyes: k > 0.5 ? 'scared' : 'normal', brow: 'worry', ears: 0.4 * k, wag: 0.1, yaw: 0.2 * Math.sin(lt * 4), pitch: 0.25 * k, look: 0, lookY: 1 });
      person.root.position.set(1.7, 0, 0.2); person.root.rotation.y = -0.4; person.update(lt, { hold: true, headYaw: -0.4 });
      setLeash(0.35);
      camPos = [0.4, 1.9, 9.2]; camTgt = [0.4, 1.1, 0];
      L(() => {   // 地面热气
        ctx.strokeStyle = 'rgba(255,160,90,0.75)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const u = ((gt * 0.7 + i * 0.37) % 1), x = 150 + i * 130, y = 1250 - u * 260;
          ctx.globalAlpha = Math.sin(Math.PI * u); ctx.beginPath(); ctx.moveTo(x, y); for (let j = 1; j <= 6; j++) ctx.lineTo(x + 16 * Math.sin(j * 1.4 + gt * 5), y - j * 18); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });
      L(() => thermo(900, 620, smooth((lt - 0.4) / 1.6), lt - 0.3));
      L(() => pill('气温 30℃', 900, 830, 40, SKY, '#fff', lt - 0.5));
      L(() => pill('路面 50℃+', 900, 920, 46, RED, '#fff', lt - 1.6));
      L(() => { const [x, y] = proj(dog.root, [0, 2.1, 0]); pop('烫烫烫！', x - 60, y - 30, 80, ORANGE, lt - 0.9); });
      break;
    }
    case 'pain': {    // 一瘸一拐, 关节发红
      dog.root.position.set(lerp(-0.6, 0.3, lt / dur), 0, 0.6); dog.root.rotation.y = 1.2;
      dog.update(gt, { walk: 0.35, limp: 1, ears: 0.5, tuck: 0.4, wag: 0.05, eyes: 'normal', brow: 'worry', mouth: 'flat', pitch: 0.2, tear: lt > 1.2 });
      person.root.position.set(1.9, 0, 0.0); person.root.rotation.y = -0.6; person.update(lt, { hold: true, worry: true, headYaw: -0.3 });
      setLeash(0.4);
      glows.forEach((g, i) => { g.visible = true; v3.set(i ? 0.27 : -0.27, i ? 0.55 : 0.4, i ? 0.1 : -1.0); dog.bodyPivot.localToWorld(v3); g.position.copy(v3); g.scale.setScalar(0.7 + 0.25 * Math.sin(gt * 8 + i)); });
      camPos = [0.6, 1.9, 9.0]; camTgt = [0.4, 1.1, 0];
      ['关节疼', '太胖', '年纪大'].forEach((s, i) => L(() => pill(s, 250 + i * 290, 1150, 44, ['#e8587e', ORANGE, LAV][i], '#fff', lt - 0.5 - i * 0.4)));
      L(() => pill('突然不爱出门 → 先带去看兽医', 540, 1260, 40, MINT, '#fff', lt - 1.9));
      break;
    }
    case 'harness': { // 被猛拽, 项圈勒脖子
      const yank = 0.55 + 0.45 * Math.max(0, Math.sin(lt * 7));
      person.root.position.set(1.9 + 0.08 * Math.sin(lt * 7), 0, 0.3); person.root.rotation.y = 1.5;
      person.update(lt, { hold: true, pull: yank, headYaw: -1.2, walk: 0.4 });
      dog.root.position.set(-0.4 + 0.1 * yank, 0, 0.5); dog.root.rotation.y = 1.4;
      dog.update(gt, { tug: yank, crouch: 0.2, ears: 1, tuck: 1, wag: 0, eyes: Math.sin(lt * 7) > 0.6 ? 'x' : 'scared', brow: 'worry', mouth: 'wobble', shake: 0.6 });
      setLeash(0.0);
      camPos = [0.4, 2.2, 9.6]; camTgt = [0.6, 1.2, 0];
      L(() => {  // 脖子周围的红色"勒"线
        const [x, y] = proj(dog.anchor, [0, -0.1, 0.05]);
        ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, r0 = 70 + 10 * yank, r1 = r0 + 36 * yank; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke(); }
        pop('勒！', x - 40, y - 170, 96, RED, lt - 0.3);
      });
      L(() => pill('项圈勒脖子，越拽越抗拒', 540, 1260, 42, PINK, '#fff', lt - 1.3));
      break;
    }
    case 'why': {
      town.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.rotation.y = 0.5 * Math.sin(lt * 0.7);
      dog.update(gt, { dropY: drop(lt), yaw: -0.4 * Math.sin(lt * 1.3), tilt: 0.2 * Math.sin(lt * 1.9), look: Math.sin(lt * 1.3), brow: 'worry', wag: 0.2, ears: 0.3 });
      [['怕：噪音、陌生人和狗', SKY], ['被吓过：记住那条路', LAV], ['疼：烫爪子、关节痛', ORANGE], ['难受：项圈勒、被猛拽', '#e8587e']]
        .forEach(([s, c], i) => L(() => pill(s, 540, 270 + i * 112, 42, '#ffffff', c, lt - 0.3 - i * 0.6)));
      camPos = [0, 2.1, 9.4]; camTgt = [0, 1.3, 0];
      break;
    }
    case 'back': {    // 温暖反转: 换胸背带, 一起开心散步
      const x = lerp(-2.5, 2.5, lt / dur);
      hemi.color.set('#ffe6d6'); setSky('#6fb2f2', '#ffe1ea');
      person.root.position.set(x + 1.1, 0, 0.0); person.root.rotation.y = 1.45; person.update(lt, { hold: true, walk: 1, headYaw: -0.9 });
      dog.root.position.set(x - 0.4, 0, 0.9); dog.root.rotation.y = 1.45;
      dog.update(gt, { walk: 1, harness: true, wag: 1, eyes: 'happy', mouth: 'pant', yaw: -0.5 + 0.2 * Math.sin(lt * 2), pitch: -0.15, hop: 0.25 });
      setLeash(0.45); aimSun(x, 0);
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.4 + i / 14) % 1; h.position.set(x + Math.sin(i * 2.1) * 2 + 0.2 * Math.sin(lt * 2 + i), 1 + u * 3.5, 0.6 + Math.cos(i) * 0.5); h.scale.setScalar(0.35 * Math.sin(Math.PI * u) + 0.01); });
      camPos = [x + 0.2, 2.3, 10.5]; camTgt = [x + 0.3, 1.3, 0];
      [['换胸背带，不猛拽', SKY], ['挑安静的时间和路线', LAV], ['带零食，走一小步奖一口', ORANGE], ['手背贴地7秒，烫就别去', '#e8587e']]
        .forEach(([s, c], i) => L(() => pill(s, 540, 1060 + i * 98, 38, '#ffffff', c, lt - 0.2 - i * 0.55)));
      break;
    }
    case 'end': {
      town.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      dog.root.scale.setScalar(0.8); dog.root.rotation.y = 0.3 * Math.sin(lt * 1.2);
      dog.update(gt, { hop: 0.6, eyes: 'happy', mouth: 'pant', wag: 1, harness: true, yaw: 0.4 * Math.sin(lt * 2), tilt: 0.15 * Math.sin(lt * 2.5) });
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

function swayBandana(gt) { dogBandana.rotation.z = 0.06 * Math.sin(gt * 4); }
const SHAKE = { noise: 0.025, harness: 0.035 };
window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  swayBandana(gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.05 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  let sh = SHAKE[name] || 0;
  if (name === 'noise' && (lt < 0.9 || lt > 2.6)) sh = 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push * (name === "end" || name === "why" ? 1.15 : 1.4)));
  pos.x += 0.18 * Math.sin(lt * 0.9 + i) + sh * Math.sin(gt * 53); pos.y += 0.09 * Math.sin(lt * 1.3 + i * 2) + sh * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  sparkle.position.x = petals.position.x = camTgt[0];
  G.uTime.value = gt;
  composer.render();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 560); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-420, -150, 840, 300, 36); ctx.fill();
    txt('狗狗为什么', 0, -55, 80, INK); txt('不喜欢出门？', 0, 55, 92, '#ee7a3c'); ctx.restore();
    pop('原因可能不是"懒"', 540, 800, 66, PINK, lt - 0.6);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它不是不爱出门', 540, 540, 70, '#ffffff', '#c23f74', 12);
    txt('只是需要你多一点耐心', 540, 650, 62, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('你家狗狗怕什么？', 540, 780, 56, '#a2285e', '#ffffff', 10);
    txt('评论区告诉我 ↓', 540, 870, 56, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt, dur);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.97);
};
window.READY = true;
