// 《내 사랑은 아직 끝나지 않았어 · 我的爱还没结束》3D 歌词 MV — 夜晚江边 + 音乐喷泉. window.renderAt(t) 决定性渲染一帧.
// 导演方案 / 分镜见 ../导演方案_分镜.md
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, rbox, mesh, box, heartTex, starTex, makeSparkles,
         makeCat, makePerson, makeGirlE, makeBoy, makeWalker } from './lib.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '사랑 爱');
const ENV = await (await fetch('env.json')).json();
const envAt = (key, t) => { const a = ENV[key], i = clamp(Math.floor(t * ENV.fps), 0, a.length - 1); return a[i]; };

// ------------------------------------------------------------------ 字幕 (按原曲每句的起止时间; 句子是按歌词意境原创的)
const LINES = [
  [11.8, 19.4, '강물 위에 불빛이 번져 가', '江面上的灯光，慢慢晕开'],
  [19.9, 25.4, '우리가 걷던 그 길은 그대로야', '我们走过的那条路，还是老样子'],
  [26.3, 29.9, '봄이 가고 또 겨울이 와도', '春天走了，冬天又来'],
  [30.3, 33.4, '나는 그대로야', '我还是原来的我'],
  [33.5, 39.9, '같은 자리에서 너를 기다려', '在同一个地方，等着你'],
  [40.4, 43.9, '이제 그만하라고들 하지만', '大家都劝我，算了吧'],
  [44.0, 47.4, '마음은 말을 듣지 않아', '可是心，不听话'],
  [47.9, 50.9, '분수가 높이 솟을 때마다', '每当喷泉高高升起'],
  [51.3, 56.9, '네 웃음이 떠올라', '就会想起你的笑'],
  [57.9, 64.9, '이 밤이 지나도 난 여기 있을게', '就算今夜过去，我也会在这里'],
  [65.0, 71.9, '넌 먼 하늘 아래 있겠지만', '虽然你在远方的另一片天空下'],
  [72.4, 79.9, '흩어진 별빛을 하나씩 모아', '我把散落的星光，一颗颗收好'],
  [80.0, 85.9, '너에게 닿기를 빌어', '祈祷它能照到你'],
  [86.4, 92.9, '내 마음은 아직 이 강가에 있어', '我的心，还留在这条江边'],
  [93.9, 100.4, '혼자서도 하루는 흘러가는데', '一个人的日子，也在慢慢流走'],
  [101.4, 107.4, '빈자리는 점점 커져만 가', '可身边的空位，越来越大'],
  [107.9, 114.4, '이 밤이 지나도 난 여기 있을게', '就算今夜过去，我也会在这里'],
  [114.9, 122.4, '고양이만 내 마음을 알아줘', '只有猫，懂我的心'],
  [122.9, 130.9, '따뜻한 털 위로 눈물이 떨어져', '眼泪落在它暖暖的毛上'],
  [131.4, 137.9, '내 마음은 아직 이 강가에 있어', '我的心，还留在这条江边'],
  [138.4, 144.9, '언젠가 네가 뒤돌아본다면', '如果有一天，你回头看'],
  [145.4, 151.9, '불빛을 따라 이 길로 와 줘', '就顺着灯光，走到这条路上'],
  [152.4, 158.9, '나는 여기서', '我就在这里'],
  [159.4, 165.4, '끝나지 않은 마음으로 기다릴게', '带着还没结束的心，等你'],
];
// 段落 (分镜)
const SECS = [
  ['intro', 0], ['v1a', 11.8], ['v1b', 19.9], ['seasons', 26.3], ['crowd', 40.4], ['memory', 47.9],
  ['c1a', 57.9], ['c1b', 65.0], ['c1c', 72.4], ['c1d', 80.0], ['c1e', 86.4], ['walk', 93.9], ['bench', 101.4],
  ['c2low', 107.9], ['cat', 114.9], ['hug', 122.9], ['heart', 131.4], ['lanterns', 138.4], ['path', 145.4],
  ['far', 152.4], ['finale', 159.4],
];
const TOTAL = 167.7;
const INK = '#42263f';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 1200);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#5a3f96', 45, 170);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.45, 0.78); composer.addPass(bloom);
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#a79cff', '#4a2f5e', 1.15); scene.add(hemi);
const moonL = new THREE.DirectionalLight('#d9d2ff', 1.3); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
moonL.shadow.radius = 4; moonL.shadow.bias = -0.0005; moonL.shadow.normalBias = 0.03;
moonL.position.set(-6, 12, -8); moonL.target.position.set(0, 0, 0); scene.add(moonL, moonL.target);
{ const c = moonL.shadow.camera; c.left = -12; c.right = 12; c.top = 12; c.bottom = -12; c.near = 0.5; c.far = 50; }
const warmA = new THREE.PointLight('#ffc98a', 14, 14, 1.6); warmA.position.set(3.2, 4.2, 2.2); scene.add(warmA);
const warmB = new THREE.PointLight('#ffb3cf', 9, 12, 1.6); warmB.position.set(-3.0, 3.8, 2.5); scene.add(warmB);
const fountL = new THREE.PointLight('#88ccff', 10, 22, 1.4); fountL.position.set(0, 4, -6); scene.add(fountL);

const skyDome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, mid, bot; varying vec3 vP; void main(){ float y = vP.y;
    vec3 c = mix(bot, mid, smoothstep(-0.02, 0.16, y)); c = mix(c, top, smoothstep(0.16, 0.55, y)); gl_FragColor = vec4(c, 1.0); }`,
}));
scene.add(skyDome);
const SKY = { night: ['#1f1a5c', '#5b3ea6', '#ee82b4'], spring: ['#2a2368', '#7a52b8', '#ff9cc6'], summer: ['#17255e', '#3c5fb4', '#7fd6d0'],
              autumn: ['#2a1a4a', '#7a3f8a', '#ff9d6a'], winter: ['#1d2550', '#5468a8', '#c9d8ff'], dusk: ['#2b1f66', '#8c4fae', '#ffb08a'] };
const setSky = (a, b, k) => { const u = skyDome.material.uniforms; ['top', 'mid', 'bot'].forEach((n, i) => u[n].value.set(a[i]).lerp(new THREE.Color(b[i]), k)); };

// ------------------------------------------------------------------ 江边步道 + 栏杆 + 路灯 + 长椅
const WATER_Y = -0.9;
const glowTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const glow = (color, size, opacity = 0.9) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
const lampGlows = [];
{
  const tile = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c9b0cf'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) { g.fillStyle = `rgba(${150 + r() * 40},${120 + r() * 30},${160 + r() * 30},0.35)`; g.fillRect(x + ((y / 64) % 2) * 64 + 3, y + 3, 122, 58); }
    g.strokeStyle = 'rgba(120,90,130,0.5)'; g.lineWidth = 3; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(16, 3);
  const prom = mesh(new THREE.PlaneGeometry(80, 14), std('#ffffff', { map: tile, roughness: 0.55 }), false, true); prom.rotation.x = -Math.PI / 2; prom.position.set(0, 0, 5.8); scene.add(prom);
  const wall = box(80, 1.0, 0.4, '#8f7aa8', 0.02); wall.position.set(0, -0.45, -1.2); scene.add(wall);
  // 栏杆: 细柱 + 两道扶手 (上面一道是粉色灯带) + 每 4 米一根方柱
  const postM = std('#f4eefa', { roughness: 0.4 });
  for (let x = -30; x <= 30; x += 0.8) { const p = mesh(rbox(0.07, 1.05, 0.07, 0.02), postM); p.position.set(x, 0.52, -1.0); scene.add(p); }
  const rail = mesh(rbox(60, 0.09, 0.12, 0.03), std('#ffe3f2', { emissive: '#ff8fc4', emissiveIntensity: 1.1 })); rail.position.set(0, 1.07, -1.0); scene.add(rail);
  const rail2 = mesh(rbox(60, 0.06, 0.06, 0.02), postM); rail2.position.set(0, 0.55, -1.0); scene.add(rail2);
  for (let x = -28; x <= 28; x += 4) {
    const p = mesh(rbox(0.42, 1.2, 0.42, 0.05), std('#e9ddf5')); p.position.set(x, 0.6, -1.0); scene.add(p);
    const cap = mesh(rbox(0.5, 0.08, 0.5, 0.03), std('#ffffff')); cap.position.set(x, 1.22, -1.0); scene.add(cap);
  }
  // 路灯 (沿栏杆, 错开猫坐的柱子)
  for (let x = -27; x <= 27; x += 6) {
    const pole = mesh(rbox(0.12, 3.6, 0.12, 0.03), std('#3b2f55')); pole.position.set(x + 3, 1.8, -0.7); scene.add(pole);
    const head = mesh(rbox(0.42, 0.32, 0.42, 0.06), std('#fff1d6', { emissive: '#ffd58a', emissiveIntensity: 2.2 })); head.position.set(x + 3, 3.7, -0.7); scene.add(head);
    const gl = glow('#ffcf8a', 2.6, 0.75); gl.position.set(x + 3, 3.7, -0.7); scene.add(gl); lampGlows.push(gl);
  }
  // 长椅
  const bench = new THREE.Group(); bench.position.set(-7.5, 0, 0.6); scene.add(bench);
  const wood = std('#d9a27a'), iron = std('#4a3a66');
  for (const [y, z, h] of [[0.62, 0, 0.08], [0.62, -0.2, 0.08], [0.62, 0.2, 0.08], [1.05, -0.33, 0.1], [1.3, -0.36, 0.1]]) { const b = box(2.4, h, 0.16, wood, 0.03); b.position.set(0, y, z); bench.add(b); }
  for (const x of [-1.0, 1.0]) { const l = box(0.1, 0.62, 0.5, iron, 0.02); l.position.set(x, 0.31, 0); bench.add(l); const bk = box(0.1, 0.8, 0.08, iron, 0.02); bk.position.set(x, 1.0, -0.36); bench.add(bk); }
  bench.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // 方块树 + 小彩灯
  for (const x of [-15, 12, -24, 21]) {
    const t = new THREE.Group(); t.position.set(x, 0, 4.5); scene.add(t);
    const tr = box(0.4, 2, 0.4, '#7a5a5a', 0.06); tr.position.y = 1; t.add(tr);
    for (const [cx, cy, cs] of [[0, 2.6, 2.0], [0.6, 3.5, 1.2], [-0.5, 3.4, 1.2]]) { const c = box(cs, cs, cs, '#4f8a7a', 0.15); c.position.set(cx, cy, 0); t.add(c); }
    const rr = rng(x + 99); for (let i = 0; i < 14; i++) { const d = glow(['#fff0a8', '#ffb3d9', '#b3e6ff'][i % 3], 0.35, 1); d.position.set((rr() - 0.5) * 2.2, 2 + rr() * 2.2, (rr() - 0.5) * 2.2 + 0.6); t.add(d); }
  }
}

// ------------------------------------------------------------------ 江面 + 对岸城市 (水里有倒影)
const city = new THREE.Group(); scene.add(city);
const roofMats = [], screens = {};
{
  const winTex = (seed, cols) => canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#1a1430'; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let y = 8; y < h - 6; y += 14) for (let x = 6; x < w - 6; x += 14) { if (r() < 0.62) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.55 + r() * 0.45; g.fillRect(x, y, 9, 8); } }
    g.globalAlpha = 1;
  });
  const winSets = [winTex(1, ['#ffe7a8', '#fff6e0']), winTex(2, ['#9fe6ff', '#e0f8ff']), winTex(3, ['#ffb3d9', '#ffe3f2']), winTex(4, ['#ffe7a8', '#b9a8ff'])];
  const bodyCols = ['#8a6cff', '#ff7ab8', '#5ec8e6', '#ffb35c', '#7ad6a8', '#c48cff', '#ff8f8f', '#6aa0ff'];
  const neon = ['#ff5fa8', '#5fe0ff', '#ffd75f', '#a87bff', '#7bff9e'];
  neon.forEach(c => roofMats.push(std(c, { emissive: c, emissiveIntensity: 2 })));
  const r = rng(77);
  for (let i = 0; i < 46; i++) {
    const x = -70 + i * 3.1 + (r() - 0.5) * 1.2, z = -30 - r() * 14, w = 2.2 + r() * 2.2, d = 2.2 + r() * 2, h = 5 + r() * 15 + (Math.abs(x) < 12 ? 4 : 0);
    if (x > -13 && x < -4 && z > -36) continue;   // 楼阁的位置
    const t = winSets[i % 4].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 2.4)), Math.max(1, Math.round(h / 5)));
    const m = new THREE.Mesh(rbox(w, h, d, 0.12), new THREE.MeshStandardMaterial({ color: bodyCols[i % 8], map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.1, roughness: 0.6 }));
    m.position.set(x, h / 2 + WATER_Y, z); city.add(m);
    const strip = new THREE.Mesh(rbox(w + 0.05, 0.18, d + 0.05, 0.05), roofMats[i % neon.length]); strip.position.set(x, h + WATER_Y - 0.1, z); city.add(strip);
    if (i % 3 === 0) { const s2 = new THREE.Mesh(rbox(0.12, h * 0.9, 0.12, 0.03), roofMats[(i + 2) % neon.length]); s2.position.set(x - w / 2, h * 0.45 + WATER_Y, z + d / 2); city.add(s2); }
  }
  // 两块大屏 (副歌时出现大爱心)
  for (const [key, x, z, w, h] of [['A', 7, -27, 6, 22], ['B', -22, -29, 5, 17]]) {
    const b = new THREE.Mesh(rbox(w, h, 3, 0.15), std('#2a2350')); b.position.set(x, h / 2 + WATER_Y, z); city.add(b);
    const tex = canvasTex(256, 448, () => {});
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, h * 0.62), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(x, h * 0.6 + WATER_Y, z + 1.52); city.add(scr);
    screens[key] = tex;
  }
  // 江边楼阁 (金色灯光)
  const pav = new THREE.Group(); pav.position.set(-8.5, WATER_Y, -27); city.add(pav);
  const gold = std('#ffcf7a', { emissive: '#ffb347', emissiveIntensity: 1.4 }), roofM = std('#5a2f4a', { emissive: '#ff9a3c', emissiveIntensity: 0.35 });
  const base = box(9, 1.6, 6, gold, 0.05); base.position.y = 0.8; pav.add(base);
  for (let k = 0; k < 3; k++) {
    const s = 1 - k * 0.22, y = 1.6 + k * 2.6;
    const body = box(6 * s, 1.8, 4.2 * s, gold, 0.05); body.position.y = y + 0.9; pav.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6 * s, 1.1, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.y = y + 2.3; pav.add(roof);
  }
  const spire = box(0.3, 1.6, 0.3, gold, 0.05); spire.position.y = 10.4; pav.add(spire);
  // 江对岸的堤 + 灯带
  const bank = box(160, 0.6, 3, '#3a2f60', 0.02); bank.position.set(0, WATER_Y + 0.1, -24); city.add(bank);
  const bankLight = new THREE.Mesh(rbox(160, 0.08, 0.1, 0.02), roofMats[1]); bankLight.position.set(0, WATER_Y + 0.42, -22.5); city.add(bankLight);
}
const cityMirror = city.clone(); cityMirror.scale.y = -1; cityMirror.position.y = 2 * WATER_Y; scene.add(cityMirror);
// 水面: 半透明, 透出倒影 + 波光
const water = mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshStandardMaterial({ color: '#2b2f78', transparent: true, opacity: 0.68, roughness: 0.2, metalness: 0.1 }), false, false);
water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, -61.3); scene.add(water);
const shimmerTex = canvasTex(256, 256, (g, w, h) => { const r = rng(5); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; g.fillRect(r() * w, r() * h, 10 + r() * 40, 1.5); } });
shimmerTex.wrapS = shimmerTex.wrapT = THREE.RepeatWrapping; shimmerTex.repeat.set(20, 10);
const shimmer = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshBasicMaterial({ map: shimmerTex, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
shimmer.rotation.x = -Math.PI / 2; shimmer.position.set(0, WATER_Y + 0.01, -61.3); scene.add(shimmer);
// 月亮
const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: '#fff4dc', fog: false })); moon.position.set(-38, 46, -150); scene.add(moon);
const moonGlow = glow('#ffe6c8', 26, 0.55); moonGlow.material.fog = false; moonGlow.position.copy(moon.position); scene.add(moonGlow);

// ------------------------------------------------------------------ 音乐喷泉 (粒子)
const NJ = 27, PER = 230, FZ = -10;
const fountUni = { uTime: { value: 0 }, uH: { value: new Array(NJ).fill(0) }, uLean: { value: new Array(NJ).fill(0) },
  uCol: { value: Array.from({ length: NJ }, () => new THREE.Color('#ffffff')) }, uTex: { value: starTex } };
function makeFountain(alpha) {
  const n = NJ * PER, jet = new Float32Array(n), ph = new Float32Array(n), rnd = new Float32Array(n * 2), r = rng(4);
  for (let i = 0; i < n; i++) { jet[i] = Math.floor(i / PER); ph[i] = r(); rnd[i * 2] = r() - 0.5; rnd[i * 2 + 1] = r() - 0.5; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aJet', new THREE.BufferAttribute(jet, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fountUni, uAlpha: { value: alpha } },
    vertexShader: `attribute float aJet, aPh; attribute vec2 aRnd; uniform float uTime, uH[${NJ}], uLean[${NJ}]; uniform vec3 uCol[${NJ}];
      varying vec3 vC; varying float vA;
      void main(){ int j = int(aJet + 0.5); float h = uH[j];
        float l = fract(aPh + uTime * 0.6);
        float x = -13.0 + aJet + uLean[j] * h * 0.45 * l + aRnd.x * (0.12 + 0.5 * l * l);
        float y = 4.0 * h * l * (1.0 - l) + aRnd.y * 0.15 * l;
        float z = ${FZ.toFixed(1)} + aRnd.y * (0.2 + 0.4 * l * l);
        vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.22 + 0.55 * l) * (300.0 / -mv.z) * step(0.05, h);
        vC = uCol[j]; vA = (1.0 - smoothstep(0.75, 1.0, l)) * smoothstep(0.0, 0.05, l); }`,
    fragmentShader: `uniform sampler2D uTex; uniform float uAlpha; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC * 1.3, t.a * vA * uAlpha); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
const fountain = makeFountain(0.85); scene.add(fountain);
const fountainMirror = makeFountain(0.3); fountainMirror.scale.y = -1; fountainMirror.position.y = 2 * WATER_Y; scene.add(fountainMirror);
fountain.position.y = WATER_Y + 0.05;
const fBase = new THREE.Mesh(rbox(28, 0.2, 0.6, 0.05), std('#5a4a8a', { emissive: '#88aaff', emissiveIntensity: 0.6 })); fBase.position.set(0, WATER_Y + 0.05, FZ); scene.add(fBase);

// ------------------------------------------------------------------ 角色 + 粒子
const girl = makeGirlE({ cap: 'pink' }); scene.add(girl.root);
const cat = makeCat(); scene.add(cat.root);
const boy = makeBoy(); scene.add(boy.root);
const walkers = Array.from({ length: 7 }, (_, i) => { const w = makeWalker(i * 13 + 5); scene.add(w.root); return w; });
const G = new THREE.Vector3(0.95, 0, -0.35), PILLAR = new THREE.Vector3(0, 1.26, -1.0);
const stars = makeSparkles(160, [220, 60, 80], '#ffffff', 1.4, 3, 0.0); stars.position.set(0, 22, -120); scene.add(stars);
const sparkle = makeSparkles(60, [24, 8, 12], '#fff4fa', 0.8, 7, 0.1); scene.add(sparkle);
const SEASON = {
  spring: makeSparkles(110, [24, 10, 14], '#ffa8c8', 1.3, 11, -0.45),
  summer: makeSparkles(70, [24, 5, 12], '#d8ff7a', 1.0, 12, 0.08),
  autumn: makeSparkles(90, [24, 10, 14], '#ff9a4a', 1.4, 13, -0.55),
  winter: makeSparkles(160, [24, 10, 14], '#ffffff', 1.0, 14, -0.6),
};
Object.values(SEASON).forEach(p => { p.position.set(0, 0, 0); scene.add(p); });
// 星光聚到手心 + 光球 + 爱心灯笼
const NS = 60, gatherGeo = new THREE.BufferGeometry(); gatherGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3), 3));
const gather = new THREE.Points(gatherGeo, new THREE.PointsMaterial({ map: starTex, color: '#fff1b8', size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gather.frustumCulled = false; scene.add(gather);
const gatherSrc = (() => { const r = rng(21), a = []; for (let i = 0; i < NS; i++) a.push(new THREE.Vector3((r() - 0.5) * 14, 2 + r() * 8, -2 - r() * 14)); return a; })();
const orb = glow('#ffe9a8', 1, 1); scene.add(orb);
const lantern = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(lantern);
const lanternGlow = glow('#ff8fbf', 2.2, 0.8); scene.add(lanternGlow);
const hearts = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
// 灯笼路
const pathL = Array.from({ length: 20 }, (_, i) => {
  const g = new THREE.Group(); g.position.set(-1.8 - i * 2.3, 0, i % 2 ? 2.4 : 1.2); scene.add(g);
  const st_ = mesh(rbox(0.06, 0.9, 0.06, 0.02), std('#4a3a66')); st_.position.y = 0.45; g.add(st_);
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); h.position.y = 1.15; h.scale.setScalar(0.55); g.add(h);
  const gl = glow('#ff9cc8', 1.6, 0.9); gl.position.y = 1.15; g.add(gl);
  return { g, h, gl };
});
const tears = Array.from({ length: 6 }, () => { const s = glow('#dff3ff', 0.14, 1); scene.add(s); return s; });

// ------------------------------------------------------------------ 动态贴图: 大屏
function drawScreen(tex, t, mode, beat) {
  const g = tex.userData.g, w = 256, h = 448;
  const gr = g.createLinearGradient(0, 0, 0, h);
  const hue = (t * 25) % 360;
  gr.addColorStop(0, `hsl(${hue},80%,55%)`); gr.addColorStop(1, `hsl(${(hue + 80) % 360},80%,45%)`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { g.fillStyle = '#ffffff'; g.fillRect(0, ((t * 60 + i * 80) % (h + 40)) - 40, w, 10); } g.globalAlpha = 1;
  if (mode === 'heart') {
    const s = 0.9 + 0.12 * beat + 0.05 * Math.sin(t * 6);
    g.save(); g.translate(128, 230); g.scale(s, s);
    g.fillStyle = '#ff3d7f'; g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(-150, 0, -80, -110, 0, -40); g.bezierCurveTo(80, -110, 150, 0, 0, 90); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-50, -40, 22, 14, -0.6, 0, 7); g.fill(); g.restore();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 9; i++) { const x = (i * 53 + t * 30) % w, y = 60 + ((i * 97) % 330); g.beginPath(); g.arc(x, y, 4 + 3 * Math.sin(t * 3 + i), 0, 7); g.fill(); }
  }
  tex.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, glowC = null) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (glowC) { ctx.shadowColor = glowC; ctx.shadowBlur = 28; }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.shadowBlur = 0; ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function fit(s, size, maxW) { ctx.font = `${size}px ${FONT}`; while (size > 30 && ctx.measureText(s).width > maxW) { size -= 2; ctx.font = `${size}px ${FONT}`; } return size; }
function drawLyrics(t) {
  for (const [s, e, ko, zh] of LINES) {
    if (t < s - 0.05 || t > e + 0.35) continue;
    const a = clamp((t - s + 0.05) / 0.35) * clamp((e + 0.35 - t) / 0.35), rise = 18 * (1 - smooth((t - s + 0.05) / 0.45));
    ctx.globalAlpha = a;
    const ks = fit(ko, 70, 1000), zs = fit(zh, 54, 980);
    txt(ko, 540, 1540 + rise, ks, '#ffffff', '#b0306a', 12, 'rgba(255,120,190,0.9)');
    txt(zh, 540, 1640 + rise * 1.3, zs, '#ffe14a', '#4a2250', 10);
    ctx.globalAlpha = 1;
  }
}
function titleCard(a, t) {
  if (a <= 0) return;
  ctx.globalAlpha = a;
  const y = 560 - 14 * (1 - a);
  txt('내 사랑은', 540, y - 70, 76, '#ffffff', '#b0306a', 12, 'rgba(255,120,190,0.95)');
  txt('아직 끝나지 않았어', 540, y + 20, 76, '#ffffff', '#b0306a', 12, 'rgba(255,120,190,0.95)');
  txt('我的爱还没结束', 540, y + 140, 96, '#ffe14a', '#4a2250', 14, 'rgba(255,200,80,0.7)');
  ctx.font = `40px ${FONT}`; txt('♪', 540 - 300 + 10 * Math.sin(t * 3), y + 140, 56, '#ffb3d9');
  txt('♪', 540 + 300 + 10 * Math.cos(t * 3), y + 140, 56, '#b3e6ff');
  ctx.globalAlpha = 1;
}
function seasonTag(name, a) { if (a <= 0) return; ctx.globalAlpha = a;
  ctx.font = `42px ${FONT}`; const w = ctx.measureText(name).width + 60;
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(W - 60 - w, 150, w, 70, 35); ctx.fill();
  txt(name, W - 60 - w / 2, 186, 42, '#ffffff'); ctx.globalAlpha = 1; }

// ------------------------------------------------------------------ 编舞: 每段的喷泉能量
const FE = { intro: 0.25, v1a: 0.3, v1b: 0.35, seasons: 0.3, crowd: 0.35, memory: 0.5, c1a: 1, c1b: 0.9, c1c: 0.9, c1d: 1, c1e: 1.1,
             walk: 0.3, bench: 0.3, c2low: 1, cat: 0.4, hug: 0.45, heart: 1.05, lanterns: 0.6, path: 0.6, far: 0.7, finale: 1.25 };
const CHORUS = new Set(['c1a', 'c1b', 'c1c', 'c1d', 'c1e', 'c2low', 'heart', 'finale']);
const tmpC = new THREE.Color();
function choreograph(t, sec, k01) {
  const beat = envAt('beat', t), E = FE[sec] * (sec === 'memory' ? 0.4 + 0.6 * k01 : 1);
  const ch = CHORUS.has(sec);
  for (let j = 0; j < NJ; j++) {
    const c = Math.abs(j - 13);
    let h = E * (2.0 + 1.5 * Math.sin(t * (ch ? 2.1 : 1.1) - c * 0.42)) * (0.85 + 0.35 * beat);
    if (ch && c === 0) h *= 1.7;
    if (ch && j % 2 === 0) h *= 0.75 + 0.4 * Math.sin(t * 3.3);
    fountUni.uH.value[j] = Math.max(0, h);
    fountUni.uLean.value[j] = ch ? 0.9 * Math.sin(t * 0.9 + j * 0.25) : 0.15 * (j - 13) / 13;
    if (ch) tmpC.setHSL((t * 0.07 + j * 0.025) % 1, 0.85, 0.66); else tmpC.set(j % 3 ? '#fff2d6' : '#bfe6ff');
    fountUni.uCol.value[j].copy(tmpC);
  }
  fountL.color.setHSL(ch ? (t * 0.07) % 1 : 0.6, 0.7, 0.65); fountL.intensity = 6 + 12 * E * (0.7 + 0.5 * beat);
  roofMats.forEach((m, i) => { m.emissiveIntensity = 1.3 + (ch ? 1.6 : 0.6) * (0.5 + 0.5 * Math.sin(t * 2 + i)) + 1.2 * beat * (ch ? 1 : 0.3); });
  lampGlows.forEach((g, i) => { g.material.opacity = 0.65 + 0.1 * Math.sin(t * 2 + i); });
  drawScreen(screens.A, t, sec === 'heart' || sec === 'finale' ? 'heart' : 'wave', beat);
  drawScreen(screens.B, t + 3, 'wave', beat);
  return beat;
}

// ------------------------------------------------------------------ 每段分镜
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LV = (a, b, k) => a.clone().lerp(b, k);
function setup(sec, lt, sd, t) {
  const p = clamp(lt / sd), e = smooth(p);
  // 默认状态
  girl.root.position.copy(G); girl.root.rotation.set(0, Math.PI, 0); girl.root.scale.setScalar(1);
  cat.root.position.copy(PILLAR); cat.root.rotation.set(0, Math.PI, 0); cat.root.scale.setScalar(0.5);
  boy.root.visible = false; walkers.forEach(w => w.root.visible = false);
  Object.values(SEASON).forEach(s => s.visible = false);
  gather.visible = false; orb.visible = false; lantern.visible = false; lanternGlow.visible = false;
  hearts.forEach(h => h.visible = false); tears.forEach(s => s.visible = false);
  pathL.forEach(l => { l.g.visible = false; });
  setSky(SKY.night, SKY.night, 0);
  let go = { headYaw: 0.12 * Math.sin(t * 0.5), look: 0 }, co = { yaw: -0.25 + 0.15 * Math.sin(t * 0.7), tilt: 0.1 * Math.sin(t * 0.9), tails: { mode: 'single' } };
  let pos = V(0, 3, 8), tgt = V(0, 2, -10), fov = 36;
  switch (sec) {
    case 'intro': {
      pos = LV(V(0, 16, 18), V(1.4, 3.1, 6.8), e); tgt = LV(V(0, 9, -40), V(0.6, 2.3, -10), e); fov = 40;
      break;
    }
    case 'v1a': {   // 从江面这一侧拍她的 3/4 侧脸
      pos = LV(V(3.6, 3.0, -4.6), V(3.0, 2.85, -3.9), e); tgt = V(0.7, 2.55, -0.35); fov = 34;
      go = { headYaw: -0.15 + 0.08 * Math.sin(t * 0.6), look: -0.5 };
      break;
    }
    case 'v1b': {   // 低机位全景: 路灯、她和猫、对岸
      pos = LV(V(-2.2, 1.0, 7.2), V(-1.6, 1.15, 6.0), e); tgt = V(0.6, 2.0, -9); fov = 38;
      break;
    }
    case 'seasons': {   // 延时: 春夏秋冬
      const q = lt / sd, si = Math.min(3, Math.floor(q * 4)), sk = (q * 4) % 1;
      const names = ['spring', 'summer', 'autumn', 'winter'];
      SEASON[names[si]].visible = true;
      const nxt = names[Math.min(3, si + 1)];
      setSky(SKY[names[si]], SKY[nxt], si < 3 ? smooth((sk - 0.7) / 0.3) : 0);
      pos = V(7.0 - 0.6 * e, 2.7, 3.4); tgt = V(-0.2, 1.9, -1.2); fov = 38;
      go = { headYaw: 0.05 * Math.sin(t * 0.4), look: 0 };
      break;
    }
    case 'crowd': {     // 路人快速走过, 她不动
      walkers.forEach((w, i) => {
        w.root.visible = true; const dir = i % 2 ? 1 : -1, sp = 5 + (i % 3) * 1.6, z = 0.6 + (i % 4) * 0.75;
        const x = ((i * 7.3 + lt * sp) % 30) - 15; w.root.position.set(dir * x, 0, z); w.root.rotation.y = dir * Math.PI / 2; w.update(t * 1.6 + i);
      });
      pos = LV(V(0.9, 1.7, -6.0), V(0.9, 1.9, -5.2), e); tgt = V(0.9, 2.2, 1.0); fov = 40;
      go = { headYaw: 0, look: 0, headPitch: 0.08 };
      break;
    }
    case 'memory': {   // 喷泉升起; 身边出现回忆里的他
      const a = smooth((lt - 3.2) / 1.2);
      boy.root.position.set(2.45, 0, -0.35); boy.root.rotation.y = Math.PI - 0.25; boy.update(t, { a, headYaw: -0.3 });
      pos = LV(V(2.0, 2.7, 6.0), V(1.8, 2.6, 5.0), e); tgt = V(1.4, 2.3, -8); fov = 38;
      go = { headYaw: -0.6 * a, look: -1 };
      break;
    }
    case 'c1a': {      // 环绕运镜
      boy.root.position.set(2.45, 0, -0.35); boy.root.rotation.y = Math.PI - 0.25; boy.update(t, { a: 1, headYaw: -0.4 + 0.2 * Math.sin(t), wave: lt > 3 && lt < 5.5 });
      const ang = lerp(0.55, -0.45, e), c = V(1.4, 2.2, -0.6);
      pos = c.clone().add(V(Math.sin(ang) * 7.5, 0.9, Math.cos(ang) * 7.5)); tgt = V(1.2, 2.6, -6); fov = 40;
      go = { headYaw: -0.45 + 0.1 * Math.sin(t), look: -1 };
      break;
    }
    case 'c1b': {      // 他散成光点飘走; 她的脸
      const dz = smooth((lt - 0.6) / 4.0);
      boy.root.position.set(2.45, 0, -0.35); boy.root.rotation.y = Math.PI - 0.25; boy.update(t, { a: 1, dissolve: dz, drift: [-0.2, 0.9, -3] });
      pos = LV(V(-0.4, 3.05, -4.2), V(-0.2, 3.0, -3.6), e); tgt = V(1.3, 2.65, -0.35); fov = 34;
      go = { headYaw: lerp(-0.6, -0.1, smooth((lt - 3.5) / 2)), headPitch: lerp(0, -0.15, dz), look: -1 };
      break;
    }
    case 'c1c': {      // 把散落的星光聚到手心
      gather.visible = true; const arr = gatherGeo.attributes.position.array, hand = V(0.95, 1.5, -0.95);
      gatherSrc.forEach((s0, i) => { const k = clamp((lt - i * 0.06) / 4.2); const q = s0.clone().lerp(hand, smooth(k)); q.y += Math.sin(k * Math.PI) * 1.2; q.x += 0.2 * Math.sin(t * 3 + i) * (1 - k); arr[i * 3] = q.x; arr[i * 3 + 1] = q.y; arr[i * 3 + 2] = q.z; });
      gatherGeo.attributes.position.needsUpdate = true;
      orb.visible = true; orb.position.copy(hand); orb.scale.setScalar(0.3 + 1.1 * smooth(lt / 6) + 0.1 * Math.sin(t * 4));
      pos = LV(V(2.6, 2.6, -4.8), V(2.2, 2.4, -4.2), e); tgt = V(0.95, 1.85, -0.4); fov = 36;
      go = { cup: smooth(lt / 0.8), headPitch: 0.3, headYaw: 0, look: 0 };
      co = { ...co, yaw: 0.4, pitch: -0.2 };
      break;
    }
    case 'c1d': {      // 放飞爱心灯笼
      const rl = smooth(lt / 0.8), up = smooth((lt - 0.8) / 5.2);
      const lp = V(0.95, 1.95, -1.0).lerp(V(2.5, 11, -14), up); lp.x += 0.4 * Math.sin(t * 1.3);
      lantern.visible = lanternGlow.visible = true; lantern.position.copy(lp); lantern.scale.setScalar(0.7 + 0.05 * Math.sin(t * 3)); lanternGlow.position.copy(lp); lanternGlow.scale.setScalar(2.4 + 0.3 * Math.sin(t * 5));
      orb.visible = lt < 1.0; orb.position.copy(lp); orb.scale.setScalar(1.3);
      pos = LV(V(1.6, 1.5, 5.2), V(1.4, 1.7, 4.6), e); tgt = LV(V(0.95, 2.6, -2), lp, 0.6 + 0.4 * up); fov = 40;
      go = { release: rl * (1 - smooth((lt - 3.0) / 1.0)), headPitch: -0.35 * up, look: 0 };
      co = { ...co, pitch: -0.4, yaw: 0 };
      break;
    }
    case 'c1e': {      // 航拍全景
      const lp = V(2.5 + 2 * e, 11 + 6 * e, -14 - 8 * e);
      lantern.visible = lanternGlow.visible = true; lantern.position.copy(lp); lantern.scale.setScalar(0.9); lanternGlow.position.copy(lp); lanternGlow.scale.setScalar(3);
      pos = LV(V(10, 12, 15), V(-8, 11, 13), e); tgt = V(0, 2.5, -12); fov = 42;
      break;
    }
    case 'walk': {     // 她独自沿江走, 猫跟着
      const x = lerp(5, -5.8, lt / sd);
      girl.root.position.set(x, 0, 0.9); girl.root.rotation.y = -Math.PI / 2;
      cat.root.position.set(x + 1.8, 0, 1.15); cat.root.rotation.y = -Math.PI / 2; cat.root.scale.setScalar(0.42);
      pos = V(x - 1.2, 2.4, 7.0); tgt = V(x - 1.6, 1.9, 0.4); fov = 36;
      go = { walk: 1, headYaw: 0.1 * Math.sin(t), headPitch: 0.12, look: 0 };
      co = { walk: 1, yaw: -0.3, tails: { mode: 'single' } };
      break;
    }
    case 'bench': {    // 空长椅, 他的轮廓一闪一闪
      girl.root.position.set(-5.6, 0, 1.0); girl.root.rotation.y = -Math.PI / 2 - 0.5;
      cat.root.position.set(-4.6, 0, 1.6); cat.root.rotation.y = -Math.PI / 2 - 0.3; cat.root.scale.setScalar(0.42);
      const fl = Math.max(0, Math.sin(lt * 1.3)) * (0.35 + 0.15 * Math.sin(t * 13)) * (lt < 5 ? 1 : 0);
      boy.root.position.set(-7.6, 0, 0.75); boy.root.rotation.y = 0.2; boy.update(t, { a: fl });
      pos = LV(V(-6.4, 2.3, 7.0), V(-6.6, 2.2, 6.2), e); tgt = V(-6.8, 1.5, 0.5); fov = 36;
      go = { headYaw: 0.3, headPitch: 0.3, look: 0.6 };
      co = { yaw: 0.3, pitch: -0.2, tails: { mode: 'single' } };
      break;
    }
    case 'c2low': {    // 贴着水面看喷泉
      pos = LV(V(4.5, -0.35, -3.2), V(-3.5, -0.3, -3.4), e); tgt = V(0, 3.2, -10); fov = 46;
      girl.root.position.set(-5.6, 0, 1.0); girl.root.rotation.y = Math.PI; cat.root.position.copy(PILLAR);
      break;
    }
    case 'cat': {      // 只有猫懂她: 猫抬头看她, 她伸手摸
      pos = LV(V(-1.2, 2.2, -3.9), V(-0.9, 2.1, -3.4), e); tgt = V(0.25, 1.6, -0.9); fov = 34;
      go = { pet: lt > 1.2, headYaw: 0.5, headPitch: 0.35, look: 1 };
      co = { yaw: 0.7 + 0.25 * Math.sin(t * 2.2), pitch: -0.35, tilt: 0.25 * Math.sin(t * 1.7), eyes: lt > 2 ? 'happy' : 'normal', tails: { mode: 'single' } };
      if (lt > 2.5) hearts.slice(0, 5).forEach((h, i) => { h.visible = true; const u = ((lt - 2.5) * 0.35 + i / 5) % 1; h.position.set(0.2 + 0.4 * Math.sin(i * 2), 2.2 + u * 1.6, -1.0); h.scale.setScalar(0.25 * Math.sin(Math.PI * u) + 0.01); });
      break;
    }
    case 'hug': {      // 抱着猫, 眼泪闪光
      cat.root.position.set(G.x, 1.3, G.z - 0.45); cat.root.rotation.set(0, Math.PI, 0); cat.root.scale.setScalar(0.42);
      pos = LV(V(1.9, 2.9, -4.3), V(1.6, 2.8, -3.6), e); tgt = V(0.95, 2.05, -0.4); fov = 34;
      go = { hug: 1, headPitch: 0.25, headTilt: 0.15, headYaw: 0, look: 0 };
      co = { yaw: 0, pitch: -0.1, eyes: 'happy', tails: { mode: 'single' } };
      tears.forEach((s, i) => { const u = ((lt * 0.45 + i / 6) % 1); s.visible = lt > 1.5; s.position.set(G.x + (i % 2 ? -0.18 : 0.18), 2.55 - u * 1.0, G.z - 0.42); s.material.opacity = 1 - u; });
      break;
    }
    case 'heart': {    // 大屏亮出大爱心
      cat.root.position.set(G.x, 1.3, G.z - 0.45); cat.root.scale.setScalar(0.42);
      pos = LV(V(0.2, 2.4, 5.8), V(0.8, 2.7, 4.8), e); tgt = V(4, 5, -26); fov = 38;
      go = { hug: 1, headPitch: -0.1, look: 0 };
      co = { yaw: 0, eyes: 'happy', tails: { mode: 'single' } };
      break;
    }
    case 'lanterns': { // 灯笼一盏盏亮起, 铺成一条路
      pathL.forEach((l, i) => { const k = smooth((lt - i * 0.3) / 0.4); l.g.visible = k > 0.01; l.h.scale.setScalar(0.55 * back(k)); l.gl.material.opacity = 0.9 * k * (0.85 + 0.15 * Math.sin(t * 4 + i)); });
      pos = LV(V(2.6, 0.9, 3.4), V(2.0, 1.0, 3.0), e); tgt = V(-14, 1.0, 1.6); fov = 40;
      break;
    }
    case 'path': {     // 沿着灯笼路推向她
      pathL.forEach((l, i) => { l.g.visible = true; l.h.scale.setScalar(0.55); l.gl.material.opacity = 0.9 * (0.85 + 0.15 * Math.sin(t * 4 + i)); });
      pos = LV(V(-20, 1.7, 3.6), V(-4.5, 2.2, 3.4), e); tgt = V(0.8, 2.0, -0.6); fov = 38;
      go = { headYaw: 0.5, look: 0.8 };
      break;
    }
    case 'far': {      // 路的尽头, 隐约有一点光
      pathL.forEach((l, i) => { l.g.visible = true; l.h.scale.setScalar(0.55); l.gl.material.opacity = 0.9 * (0.85 + 0.15 * Math.sin(t * 4 + i)); });
      boy.root.position.set(-36, 0, 1.8); boy.root.rotation.y = Math.PI / 2; boy.update(t, { a: 0.35 * smooth((lt - 2) / 2) });
      pos = LV(V(4.5, 2.8, 4.6), V(4.0, 2.6, 4.0), e); tgt = V(-16, 1.8, 0.6); fov = 38;
      go = { headYaw: 1.0, look: 1 };
      co = { yaw: -0.9, tails: { mode: 'single' } };
      break;
    }
    case 'finale': {   // 喷泉全开, 爱心灯笼升空, 摇臂升起
      pathL.forEach((l, i) => { l.g.visible = true; l.h.scale.setScalar(0.55); });
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.18 + i / 24) % 1; h.position.set(-12 + (i * 5.3) % 24, 1 + u * 14, -3 - (i * 3.7) % 10); h.scale.setScalar(0.5 * Math.sin(Math.PI * u) + 0.02); });
      pos = LV(V(1.6, 2.6, 6.2), V(0, 14, 18), e); tgt = LV(V(0.6, 2.4, -5), V(0, 7, -34), e); fov = 40;
      go = { headPitch: -0.2, headYaw: 0, look: 0 };
      co = { pitch: -0.3, yaw: 0, eyes: 'happy', tails: { mode: 'single' } };
      break;
    }
  }
  return { pos, tgt, fov, go, co };
}

window.renderAt = (t) => {
  let si = SECS.length - 1; while (si > 0 && t < SECS[si][1]) si--;
  const [sec, s0] = SECS[si], s1 = si + 1 < SECS.length ? SECS[si + 1][1] : TOTAL, lt = t - s0, sd = s1 - s0;
  const cam = setup(sec, lt, sd, t);
  girl.update(t, cam.go); cat.update(t, cam.co);
  const beat = choreograph(t, sec, clamp(lt / sd));
  // 镜头: 缓慢推轨 + 轻微手持晃动; 副歌随鼓点轻颤
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  const p = cam.pos.clone();
  p.x += 0.06 * Math.sin(t * 0.7 + si); p.y += 0.04 * Math.sin(t * 0.9 + si * 2);
  if (CHORUS.has(sec)) p.y += 0.02 * beat * Math.sin(t * 40);
  camera.position.copy(p); camera.lookAt(cam.tgt); camera.updateMatrixWorld();
  fountUni.uTime.value = t;
  shimmerTex.offset.set((t * 0.01) % 1, (t * 0.03) % 1);
  for (const pp of [stars, sparkle, ...Object.values(SEASON)]) pp.material.uniforms.uTime.value = t;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  // 段落切换: 柔和的粉色光晕过渡 (不用硬白闪)
  if (lt < 0.4 && si > 0) { ctx.fillStyle = `rgba(255,220,238,${0.4 * (1 - lt / 0.4)})`; ctx.fillRect(0, 0, W, H); }
  if (sec === 'seasons') { const q = lt / sd, i = Math.min(3, Math.floor(q * 4)); seasonTag(['봄 · 春', '여름 · 夏', '가을 · 秋', '겨울 · 冬'][i], clamp(((q * 4) % 1) / 0.12) * clamp((1 - ((q * 4) % 1)) / 0.12)); }
  titleCard(sec === 'intro' ? clamp((t - 0.8) / 1.0) * clamp((11.2 - t) / 0.8) : 0, t);
  titleCard(t > 164.6 ? clamp((t - 164.6) / 1.0) : 0, t);
  drawLyrics(t);
  if (t > TOTAL - 1.3) { ctx.fillStyle = `rgba(255,255,255,${clamp((t - TOTAL + 1.3) / 1.3)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
