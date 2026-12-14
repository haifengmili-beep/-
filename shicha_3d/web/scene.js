// 《时差》 — 海外女儿与妈妈. three.js 场景 + 2D 字幕层, window.renderAt(t) 决定性渲染一帧.
// 画面核心: 上下分屏 —— 上面是女儿那边的白天, 下面是妈妈那边的夜里.
import * as THREE from 'three';
import { clamp, smooth, lerp, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './lib.js';
import { makeWoman, makePhone, makeSuitcase, makeJar } from './people.js';

const W = 1080, H = 1920, HALF = H / 2;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');
const PHOTO = new Image(); await new Promise((res, rej) => { PHOTO.onload = res; PHOTO.onerror = () => { console.error('photo load failed'); res(); }; PHOTO.src = '/web/photo.jpg'; });   // 用户本人的海边照片 (结尾用)

// ------------------------------------------------------------------ 文案 (时间单位: 秒)
const INTRO = ['我和妈妈之间，', '隔着一片海，', '还有好几个小时的时差。'];
const CAPS = [
  [2.9, 5.9, '我和妈妈之间，隔着一片海，\n还有好几个小时的时差。', 'Between my mom and me: an ocean, and a time difference of many hours.'],
  [6.4, 10.4, '走的那天，妈往我箱子里塞了三瓶辣酱。', 'The day I left, Mom packed three jars of chili sauce into my suitcase.'],
  [10.5, 13.2, '我拿出来，她又偷偷塞回去。', 'I took them out. She quietly put them back.'],
  [13.3, 15.8, '那时候，她的头发还是黑的。', 'Back then, her hair was still black.'],
  [16.4, 21.8, '我这边是中午，她那边已经是半夜。', 'Noon for me. Midnight for her.'],
  [22.0, 27.7, '她总说："我还不困，你忙你的。"', 'She always said: "I\'m not sleepy. Go on with your day."'],
  [34.6, 37.3, '每次视频，我们都说"挺好的"。', 'Every call, we both said "I\'m fine."'],
  [37.4, 39.8, '挂了电话以后的她，我从来没见过。', 'I never saw her after the call ended.'],
  [40.4, 42.9, '那天，她把镜头凑得很近，', 'That day, she held the camera close,'],
  [43.0, 45.5, '我才发现，她的头发什么时候白成这样了。', 'and I saw how white her hair had turned.'],
  [46.2, 51.7, '原来她一直在变老，\n只是隔着屏幕，我看不见。', "She had been growing old all along. Through a screen, I just couldn't see it."],
  [52.2, 54.8, '我买了最早的一班飞机。', 'I took the earliest flight home.'],
  [61.2, 63.8, '这一次，我们之间没有时差了。', 'This time, there was no time difference between us.'],
];
const SAYS = [   // 台词气泡: [t0, t1, 中文, 英文, y]
  [28.5, 31.4, '妈，我这边挺好的。', "Mom, I'm doing fine here.", 800],
  [31.2, 33.9, '都好都好，别惦记家里。', "All good here. Don't worry about home.", 1740],
  [57.9, 60.7, '回来啦……饭刚热好。', "You're back... dinner's just warmed up.", 1520],
];
const FADES = [6, 16, 28, 40, 45.6, 52];   // 过黑场的切点

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.setScissorTest(true);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 900);
const scene = new THREE.Scene();
const out = document.getElementById('out'); const ctx = out.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H; const bctx = buf.getContext('2d');

const hemi = new THREE.HemisphereLight('#ffffff', '#cccccc', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 6; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; }
scene.add(sun, sun.target);
const lamp = new THREE.PointLight('#ffb468', 0, 0, 2); scene.add(lamp);
const tvLight = new THREE.PointLight('#86a8ff', 0, 0, 2); scene.add(tvLight);
const fillL = new THREE.DirectionalLight('#ffd6b0', 0); fillL.position.set(1, 2, 6); scene.add(fillL);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#3f8fe3') }, bot: { value: new THREE.Color('#cfe8fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.5, vP.y)), 1.0); }`,
}));
scene.add(skyDome);

const MOODS = {
  beach:     { sky: ['#3f8fe3', '#d3ebfb'], hemi: ['#ffffff', '#d9c8a2', 1.5], sun: ['#fff3dd', 2.6, [4, 10, 7]], exp: 1.0 },
  beachGold: { sky: ['#d9876f', '#ffd6a2'], hemi: ['#ffe0c4', '#a88470', 1.15], sun: ['#ffbd84', 2.3, [-6, 4.5, 5]], exp: 1.0 },
  homeNight: { sky: ['#0d1230', '#1d2650'], hemi: ['#6a78aa', '#2a2028', 0.85], sun: ['#9fb2ee', 0.6, [2, 6, 6]], lamp: 7, tv: 1.6, exp: 1.0 },
  homeDay:   { sky: ['#8cc0ee', '#eaf4fb'], hemi: ['#fff3e3', '#c9a88a', 1.45], sun: ['#ffe2b8', 2.4, [3, 7, 5]], exp: 1.0 },
  airport:   { sky: ['#7fb6ea', '#e3f0fb'], hemi: ['#f2f6ff', '#bfc4cf', 1.6], sun: ['#ffffff', 2.0, [3, 9, 6]], exp: 1.0 },
  office:    { sky: ['#7fb6ea', '#e3f0fb'], hemi: ['#f6f8ff', '#d2d6de', 1.5], sun: ['#fff6ea', 2.2, [4, 8, 6]], exp: 1.0 },
};
function applyMood(name, t) {
  const m = MOODS[name];
  skyDome.material.uniforms.top.value.set(m.sky[0]); skyDome.material.uniforms.bot.value.set(m.sky[1]);
  hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2];
  sun.color.set(m.sun[0]); sun.intensity = m.sun[1]; sun.position.set(...m.sun[2]);
  lamp.intensity = m.lamp || 0; lamp.position.set(-0.15, 1.55, -0.95);
  tvLight.intensity = (m.tv || 0) * (0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 2.3 + 1)); tvLight.position.set(-2.2, 1.4, -0.4);
  renderer.toneMappingExposure = m.exp; fillL.intensity = name === 'homeNight' ? 0.7 : 0;
  windowMat.map = name === 'homeNight' ? winNight : winDay;
  lampShade.material.emissiveIntensity = m.lamp ? 1.2 : 0;
  tvScreen.material.color.set(m.tv ? '#9db8ff' : '#2a2c36');
}

// ------------------------------------------------------------------ 贴图
const winNight = canvasTex(512, 400, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1030'); gr.addColorStop(1, '#2a3166'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(8); g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillRect(r() * w, r() * h * 0.6, 2, 2); }
  g.globalAlpha = 1; g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(380, 80, 34, 0, 7); g.fill();
  g.fillStyle = '#2a3166'; g.beginPath(); g.arc(394, 72, 30, 0, 7); g.fill();
  for (let x = 0; x < w; x += 52) { const bh = 90 + r() * 140; g.fillStyle = '#151a38'; g.fillRect(x, h - bh, 48, bh);
    for (let wy = h - bh + 12; wy < h - 8; wy += 22) for (let wx = x + 6; wx < x + 42; wx += 13) if (r() < 0.22) { g.fillStyle = '#ffcf7a'; g.fillRect(wx, wy, 7, 10); } }
});
const winDay = canvasTex(512, 400, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8cc4f0'); gr.addColorStop(1, '#eaf5fc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(8); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(r() * w, 40 + r() * 100, 50, 16, 0, 0, 7); g.fill(); }
  for (let x = 0; x < w; x += 52) { const bh = 90 + r() * 140; g.fillStyle = ['#d8cfc6', '#c9d3dc', '#e2d6c4'][x / 52 % 3 | 0]; g.fillRect(x, h - bh, 48, bh);
    g.fillStyle = 'rgba(140,170,200,0.5)'; for (let wy = h - bh + 12; wy < h - 8; wy += 22) for (let wx = x + 6; wx < x + 42; wx += 13) g.fillRect(wx, wy, 7, 10); }
  g.fillStyle = '#6aa35c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(30 + i * 90, h - 10, 40, 0, 7); g.fill(); }
});
const clockTex = canvasTex(256, 256, () => {}); const clockTex2 = canvasTex(256, 256, () => {});
function drawClock(tex, hh, mm) {
  const g = tex.userData.g; g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.strokeStyle = '#6b4a3a'; g.lineWidth = 12; g.stroke();
  g.fillStyle = '#3a2a24'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 4, 8, 8); }
  const ah = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, am = mm / 60 * Math.PI * 2;
  g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ah) * 56, 128 - Math.cos(ah) * 56); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(am) * 86, 128 - Math.cos(am) * 86); g.stroke();
  g.fillStyle = '#c0392b'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill();
  tex.needsUpdate = true;
}
const boardTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#1d2230'; g.fillRect(0, 0, w, h);
  g.font = `bold 54px ${FONT}`; g.fillStyle = '#ffd35c'; g.textBaseline = 'middle';
  g.fillText('国际出发  INTERNATIONAL DEPARTURES', 40, 56);
  g.font = `38px ${FONT}`;
  const rows = [['08:15', 'CA 0151', '值机 Check-in'], ['08:40', 'MU 0735', '登机 Boarding'], ['09:05', 'CZ 0321', '值机 Check-in'], ['09:30', 'HO 1601', '准点 On time'], ['10:10', 'MF 0809', '准点 On time']];
  rows.forEach((r, i) => { const y = 140 + i * 72; g.fillStyle = i % 2 ? '#262c3c' : '#20263a'; g.fillRect(20, y - 32, w - 40, 64);
    g.fillStyle = '#ffffff'; g.fillText(r[0], 40, y); g.fillText(r[1], 220, y); g.fillStyle = i === 1 ? '#7ee08a' : '#ffd35c'; g.fillText(r[2], 520, y); });
});
const glassTex = canvasTex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#86bdf0'); gr.addColorStop(1, '#e6f2fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9aa0a8'; g.fillRect(0, h * 0.72, w, h * 0.28); g.fillStyle = '#ffffff'; for (let x = 0; x < w; x += 80) g.fillRect(x, h * 0.84, 44, 5);
  // 飞机剪影
  g.fillStyle = '#f4f6f9'; g.beginPath(); g.ellipse(560, h * 0.62, 230, 30, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(520, h * 0.62); g.lineTo(640, h * 0.62); g.lineTo(520, h * 0.82); g.lineTo(470, h * 0.82); g.fill();
  g.beginPath(); g.moveTo(330, h * 0.6); g.lineTo(380, h * 0.6); g.lineTo(350, h * 0.4); g.lineTo(320, h * 0.4); g.fill();
  g.fillStyle = '#e46a5a'; g.fillRect(320, h * 0.4, 30, 40);
  g.fillStyle = '#4a6fa5'; for (let x = 420; x < 760; x += 22) g.fillRect(x, h * 0.6, 10, 8);
});
const photoTex = canvasTex(256, 320, (g, w, h) => {   // 墙上的老照片: 妈妈牵着小女儿
  g.fillStyle = '#f2e3c6'; g.fillRect(0, 0, w, h); g.fillStyle = '#bcd6e6'; g.fillRect(16, 16, w - 32, h - 32);
  g.fillStyle = '#9cc58e'; g.fillRect(16, h - 110, w - 32, 94);
  const fig = (x, y, s, hair, cloth) => { g.fillStyle = cloth; g.fillRect(x - 22 * s, y, 44 * s, 70 * s); g.fillStyle = '#f0c8a8'; g.fillRect(x - 20 * s, y - 42 * s, 40 * s, 40 * s);
    g.fillStyle = hair; g.fillRect(x - 22 * s, y - 48 * s, 44 * s, 14 * s); g.fillStyle = '#4b4458'; g.fillRect(x - 18 * s, y + 70 * s, 14 * s, 40 * s); g.fillRect(x + 4 * s, y + 70 * s, 14 * s, 40 * s); };
  fig(100, 130, 1.25, '#2e2420', '#8e4b63'); fig(175, 190, 0.8, '#6a4029', '#e7887f');
});
const waterTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  const r = rng(12); g.strokeStyle = 'rgba(120,170,190,0.55)'; g.lineWidth = 2;
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); }
});
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(30, 30);
const sandTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e6cfa0'; g.fillRect(0, 0, w, h);
  const r = rng(6); for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(150,110,60,0.15)'; g.fillRect(r() * w, r() * h, 2, 2); }
});
sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(12, 6);
const plankTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#b98a62'; g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(110,70,40,${0.2 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.1)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
});
plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping; plankTex.repeat.set(3, 3);
const clothTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f4ecdc'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,90,90,0.25)';
  for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 14, h); g.fillRect(0, i * 32, w, 14); }
});

// ------------------------------------------------------------------ 场景: 海边 (女儿那边)
const sets = {};
{
  const s = new THREE.Group(); sets.beach = s;
  const water = mesh(new THREE.PlaneGeometry(400, 400), std('#5fb6cf', { map: waterTex, roughness: 0.25 }), false, true);
  water.rotation.x = -Math.PI / 2; water.position.y = -0.02; s.add(water); s.userData.water = water;
  const sand = mesh(new THREE.PlaneGeometry(60, 20), std('#ffffff', { map: sandTex }), false, true);
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.0, 9.2); s.add(sand);
  const shallow = mesh(new THREE.PlaneGeometry(60, 3), new THREE.MeshStandardMaterial({ color: '#9fd8cf', transparent: true, opacity: 0.7, roughness: 0.2 }), false, true);
  shallow.rotation.x = -Math.PI / 2; shallow.position.set(0, 0.005, -0.6); s.add(shallow);
  const foam = []; for (let i = 0; i < 3; i++) { const f = mesh(new THREE.PlaneGeometry(60, 0.08 + i * 0.03), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }), false, false); f.rotation.x = -Math.PI / 2; s.add(f); foam.push(f); }
  s.userData.foam = foam;
  const r = rng(40);
  for (let i = 0; i < 14; i++) { const rk = box(0.3 + r() * 0.6, 0.12 + r() * 0.25, 0.3 + r() * 0.5, ['#8a7560', '#9d8a6e', '#6f604f'][i % 3], 0.1); rk.position.set((r() - 0.5) * 12, 0.04, -0.4 - r() * 3); rk.rotation.y = r() * 3; s.add(rk); }
  // 远处的岸: 绿树 + 彩色小屋 + 白房子
  const land = box(220, 1.4, 8, '#7b9a58', 0.3); land.position.set(20, 0.3, -80); s.add(land);
  const strip = box(220, 0.2, 3, '#eadcb8', 0.05); strip.position.set(20, 0.08, -75.5); s.add(strip);
  for (let i = 0; i < 40; i++) { const tr = box(1.5 + r() * 2.5, 1.5 + r() * 3, 2, ['#4f7a3c', '#5e8a46', '#3f6a34'][i % 3], 0.5); tr.position.set(-40 + i * 3.2 + r() * 2, 1.6 + r(), -82); s.add(tr); }
  for (let i = 0; i < 12; i++) { const hb = box(0.8, 0.9, 0.7, ['#f3c3d0', '#bcd6f2', '#ffffff', '#f6e3a4'][i % 4], 0.05); hb.position.set(-14 + i * 1.6, 0.55, -76); s.add(hb); }
  for (let i = 0; i < 5; i++) { const hs = box(3, 1.6, 2, '#f7f7f4', 0.1); hs.position.set(10 + i * 7, 1.6, -83); s.add(hs); }
  const clouds = new THREE.Group(); s.add(clouds);
  for (let i = 0; i < 7; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const p = box(5 + r() * 4, 0.9, 2, '#ffffff', 0.4); p.castShadow = false; p.position.set(k * 3.5, (k % 2) * 0.4, 0); c.add(p); } c.position.set(-50 + i * 18, 22 + r() * 10, -120); clouds.add(c); }
  s.userData.clouds = clouds;
  const rock = box(1.1, 0.5, 0.8, '#8a7560', 0.12); rock.position.set(0, 0.25, -0.08); s.add(rock); s.userData.rock = rock;
  const glints = makeSparkles(70, [16, 0.3, 6], '#fff8e0', 0.7, 3, 0.0); glints.position.set(0, 0.02, -4); s.add(glints);
  s.userData.sparks = [glints];
}
// ------------------------------------------------------------------ 场景: 妈妈家 (夜里 / 白天)
let windowMat, lampShade, tvScreen, door, homeDishes;
{
  const s = new THREE.Group(); sets.home = s;
  plankTex.repeat.set(3, 6); const floor = mesh(new THREE.PlaneGeometry(16, 30), std('#ffffff', { map: plankTex }), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const wallM = std('#e3cfb2'), sideM = std('#d6bf9f');
  const back = mesh(new THREE.PlaneGeometry(16, 8), wallM, false, true); back.position.set(0, 4, -3); s.add(back);
  // 左墙 (带门洞)
  const wl = (len, h, z, y) => { const w = mesh(new THREE.PlaneGeometry(len, h), sideM, false, true); w.rotation.y = Math.PI / 2; w.position.set(-3.2, y, z); s.add(w); };
  wl(3.3, 8, -1.35, 4); wl(6, 8, 4.3, 4); wl(1.0, 5.6, 0.8, 5.2);
  const corridor = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.5), new THREE.MeshBasicMaterial({ color: '#fff1da' })); corridor.rotation.y = Math.PI / 2; corridor.position.set(-3.7, 1.2, 0.8); s.add(corridor);
  for (const [w, h, z, y] of [[0.1, 2.5, 0.27, 1.2], [0.1, 2.5, 1.33, 1.2], [1.16, 0.1, 0.8, 2.42]]) { const f = box(0.12, h, w, '#8a6248', 0.02); f.position.set(-3.18, y, z); s.add(f); }
  door = new THREE.Group(); door.position.set(-3.2, 0, 1.3); s.add(door);
  const dp = box(0.06, 2.36, 1.0, '#9b6f50', 0.03); dp.position.set(0, 1.18, -0.5); door.add(dp);
  const knob = mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#e0c070', { metalness: 0.6, roughness: 0.3 })); knob.position.set(0.06, 1.1, -0.88); door.add(knob);
  // 窗
  windowMat = new THREE.MeshBasicMaterial({ map: winNight });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), windowMat); win.position.set(1.5, 2.3, -2.98); s.add(win);
  for (const [w, h, x, y] of [[2.2, 0.12, 1.5, 3.12], [2.2, 0.12, 1.5, 1.48], [0.12, 1.75, 0.42, 2.3], [0.12, 1.75, 2.58, 2.3], [0.08, 1.6, 1.5, 2.3]]) { const f = box(w, h, 0.1, '#f4efe6', 0.02); f.position.set(x, y, -2.95); s.add(f); }
  const curtains = [];
  for (const x of [0.15, 2.85]) { const c = mesh(new THREE.PlaneGeometry(0.6, 2.2, 6, 8), std('#a8c4b0', { side: THREE.DoubleSide }), false, false); c.position.set(x, 2.25, -2.9); s.add(c); curtains.push([c, c.geometry.attributes.position.array.slice()]); }
  s.userData.curtains = curtains;
  // 桌子 + 桌布 + 椅子
  const table = box(1.7, 0.08, 0.95, std('#ffffff', { map: clothTex }), 0.02); table.position.set(0.5, 0.8, -0.8); s.add(table);
  for (const [x, z] of [[-0.25, -1.2], [1.25, -1.2], [-0.25, -0.4], [1.25, -0.4]]) { const l = box(0.07, 0.78, 0.07, '#7a5236', 0.02); l.position.set(x, 0.39, z); s.add(l); }
  const seat = box(0.6, 0.07, 0.55, '#8a6248', 0.02); seat.position.set(0.5, 0.5, -1.58); s.add(seat);
  const cback = box(0.6, 0.75, 0.06, '#8a6248', 0.02); cback.position.set(0.5, 0.88, -1.86); s.add(cback);
  for (const [x, z] of [[0.24, -1.34], [0.76, -1.34], [0.24, -1.82], [0.76, -1.82]]) { const l = box(0.05, 0.5, 0.05, '#7a5236', 0.01); l.position.set(x, 0.25, z); s.add(l); }
  // 台灯
  const lb = box(0.22, 0.05, 0.22, '#5a4a42', 0.02); lb.position.set(-0.15, 0.86, -0.95); s.add(lb);
  const lp = box(0.04, 0.5, 0.04, '#5a4a42', 0.01); lp.position.set(-0.15, 1.1, -0.95); s.add(lp);
  lampShade = mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.26, 20, 1, true), std('#f6dcae', { emissive: new THREE.Color('#ffb870'), emissiveIntensity: 1, side: THREE.DoubleSide }), false, false);
  lampShade.position.set(-0.15, 1.42, -0.95); s.add(lampShade);
  // 药盒 + 杯子
  const pill = box(0.42, 0.05, 0.12, '#f4f4f4', 0.01); pill.position.set(0.85, 0.87, -0.55); s.add(pill);
  ['#e86a6a', '#f0b04a', '#f4e06a', '#7cc87c', '#6aa8e8', '#9a7ae0', '#e87ab8'].forEach((c, i) => { const b = box(0.05, 0.02, 0.1, c, 0.005); b.position.set(0.67 + i * 0.06, 0.905, -0.55); s.add(b); });
  const cup = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 16), std('#ffffff')); cup.position.set(1.05, 0.9, -0.9); s.add(cup);
  // 墙上: 钟 + 老照片 + 日历
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.6 })); clock.position.set(-1.0, 2.7, -2.98); s.add(clock);
  const pf = box(0.5, 0.62, 0.04, '#7a5236', 0.02); pf.position.set(-2.0, 2.2, -2.98); s.add(pf);
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.53), new THREE.MeshStandardMaterial({ map: photoTex })); ph.position.set(-2.0, 2.2, -2.955); s.add(ph);
  const cal = box(0.4, 0.5, 0.02, '#ffffff', 0.01); cal.position.set(-1.0, 1.95, -2.98); s.add(cal);
  const calTop = box(0.4, 0.1, 0.03, '#d24b4b', 0.01); calTop.position.set(-1.0, 2.17, -2.97); s.add(calTop);
  // 电视柜 + 电视 (面向屋内)
  const cab = box(0.6, 0.6, 1.4, '#7a5236', 0.04); cab.position.set(-2.85, 0.3, -1.6); s.add(cab);
  const tv = box(0.12, 0.6, 0.95, '#1f1f26', 0.03); tv.position.set(-2.8, 0.95, -1.6); s.add(tv);
  tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.5), new THREE.MeshBasicMaterial({ color: '#9db8ff' })); tvScreen.rotation.y = Math.PI / 2; tvScreen.position.set(-2.735, 0.95, -1.6); s.add(tvScreen);
  // 绿植
  const pot = box(0.4, 0.4, 0.4, '#c7735a', 0.05); pot.position.set(2.7, 0.2, -2.5); s.add(pot);
  for (let i = 0; i < 6; i++) { const l = box(0.1, 0.7, 0.1, '#5f9a5a', 0.04); l.position.set(2.6 + i * 0.04, 0.75, -2.5); l.rotation.z = -0.6 + i * 0.24; s.add(l); }
  // 饭菜 (白天回家那段)
  homeDishes = new THREE.Group(); s.add(homeDishes);
  const plate = (x, z, food) => { const p = mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.03, 24), std('#ffffff')); p.position.set(x, 0.855, z); homeDishes.add(p);
    const f = box(0.2, 0.07, 0.16, food, 0.05); f.position.set(x, 0.89, z); homeDishes.add(f); };
  plate(0.15, -0.75, '#d9533c'); plate(0.6, -1.0, '#6fae4f'); plate(0.95, -0.7, '#c98a3c');
  for (const x of [0.35, 0.8]) { const b = mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.09, 16), std('#f2f2f2')); b.position.set(x, 0.88, -0.45); homeDishes.add(b); const rc = mesh(new THREE.SphereGeometry(0.08, 12, 8), std('#ffffff')); rc.scale.y = 0.5; rc.position.set(x, 0.92, -0.45); homeDishes.add(rc); }
  const steam = makeSparkles(26, [0.9, 0.9, 0.5], '#ffffff', 0.35, 21, 0.22); steam.position.set(0.55, 0.92, -0.75); homeDishes.add(steam);
  s.userData.steam = steam;
  const dust = makeSparkles(60, [6, 3, 4], '#ffe2b0', 0.45, 5, 0.04); dust.position.set(0, 0.2, -1); s.add(dust);
  s.userData.sparks = [dust, steam];
}
// ------------------------------------------------------------------ 场景: 机场
{
  const s = new THREE.Group(); sets.airport = s;
  const floor = mesh(new THREE.PlaneGeometry(30, 20), std('#d8dbe0', { roughness: 0.35 }), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), new THREE.MeshBasicMaterial({ map: glassTex })); glass.position.set(0, 3, -4); s.add(glass);
  for (let x = -12; x <= 12; x += 2) { const m = box(0.1, 6, 0.1, '#e9ecf0', 0.02); m.position.set(x, 3, -3.95); s.add(m); }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: boardTex })); board.position.set(-2.2, 3.3, -3.8); s.add(board);
  const bb = box(2.75, 1.42, 0.1, '#30364a', 0.03); bb.position.set(-2.2, 3.3, -3.88); s.add(bb);
  for (let i = 0; i < 5; i++) { const ch = box(0.5, 0.5, 0.5, '#6d7d96', 0.06); ch.position.set(1.8 + i * 0.56, 0.45, -2.6); s.add(ch); const cb = box(0.5, 0.5, 0.08, '#6d7d96', 0.03); cb.position.set(1.8 + i * 0.56, 0.9, -2.86); s.add(cb); }
  const dust = makeSparkles(50, [10, 4, 5], '#ffffff', 0.4, 9, 0.05); dust.position.set(0, 0.2, -1); s.add(dust);
  s.userData.sparks = [dust];
}
// ------------------------------------------------------------------ 场景: 办公室 (女儿那边的中午)
let laptopScreen;
{
  const s = new THREE.Group(); sets.office = s;
  const floor = mesh(new THREE.PlaneGeometry(16, 12), std('#cfc6bd'), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const back = mesh(new THREE.PlaneGeometry(16, 8), std('#eef0f3'), false, true); back.position.set(0, 4, -2.6); s.add(back);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ map: winDay })); win.position.set(1.0, 2.4, -2.58); s.add(win);
  for (const [w, h, x, y] of [[3.4, 0.1, 1.0, 3.4], [3.4, 0.1, 1.0, 1.4], [0.1, 2.0, -0.6, 2.4], [0.1, 2.0, 2.6, 2.4]]) { const f = box(w, h, 0.08, '#ffffff', 0.02); f.position.set(x, y, -2.55); s.add(f); }
  const desk = box(1.9, 0.07, 0.85, '#e9e2d8', 0.02); desk.position.set(0, 0.78, -0.35); s.add(desk);
  for (const x of [-0.9, 0.9]) { const l = box(0.06, 0.76, 0.75, '#b8b2aa', 0.02); l.position.set(x, 0.38, -0.35); s.add(l); }
  const base = box(0.5, 0.025, 0.34, '#b8bcc6', 0.01); base.position.set(0, 0.83, -0.42); s.add(base);
  const lid = box(0.5, 0.34, 0.02, '#b8bcc6', 0.01); lid.position.set(0, 1.0, -0.26); lid.rotation.x = -0.2; s.add(lid);
  laptopScreen = lid;
  const mug = mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 16), std('#f4f1ea')); mug.position.set(0.6, 0.87, -0.25); s.add(mug);
  const steam = makeSparkles(14, [0.15, 0.5, 0.15], '#ffffff', 0.25, 2, 0.2); steam.position.set(0.6, 0.93, -0.25); s.add(steam);
  const ph = makePhone(); ph.rotation.x = -Math.PI / 2; ph.position.set(-0.45, 0.83, -0.2); s.add(ph);
  const seat = box(0.6, 0.08, 0.55, '#4b4f5c', 0.03); seat.position.set(0, 0.5, -1.15); s.add(seat);
  const cback = box(0.6, 0.8, 0.08, '#4b4f5c', 0.03); cback.position.set(0, 0.95, -1.45); s.add(cback);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.28, 40), new THREE.MeshStandardMaterial({ map: clockTex2 })); clock.position.set(-1.5, 2.6, -2.58); s.add(clock);
  for (let i = 0; i < 4; i++) { const n = box(0.18, 0.18, 0.01, ['#ffe27a', '#ffb3c6', '#a8e0ff', '#c9f0a8'][i], 0.005); n.position.set(-1.9 + (i % 2) * 0.24, 1.6 + (i >> 1) * 0.24, -2.58); s.add(n); }
  const pot = box(0.3, 0.3, 0.3, '#f0f0f0', 0.05); pot.position.set(-0.75, 0.97, -0.55); s.add(pot);
  for (let i = 0; i < 5; i++) { const l = box(0.07, 0.42, 0.07, '#5f9a5a', 0.03); l.position.set(-0.8 + i * 0.025, 1.3, -0.55); l.rotation.z = -0.5 + i * 0.25; s.add(l); }
  const dust = makeSparkles(40, [6, 3, 4], '#fff6e0', 0.4, 4, 0.04); dust.position.set(0, 0.2, -1); s.add(dust);
  s.userData.sparks = [dust, steam];
}
Object.values(sets).forEach(s => scene.add(s));

// ------------------------------------------------------------------ 人物 + 道具
const girl = makeWoman('daughter'); scene.add(girl.root);
const mom = makeWoman('mom'); scene.add(mom.root);
const phoneG = makePhone(); girl.hands[1].add(phoneG); phoneG.position.set(0, -0.12, 0.1); phoneG.rotation.set(-1.4, 0, 0);
const phoneM = makePhone(); mom.hands[1].add(phoneM); phoneM.position.set(0, -0.12, 0.1); phoneM.rotation.set(-1.4, 0, 0);
const suit = makeSuitcase(); scene.add(suit.root);
const jars = [0, 1, 2].map(() => { const j = makeJar(); scene.add(j); return j; });

function showSet(name) { for (const k in sets) sets[k].visible = k === name; }
function resetProps() {
  girl.root.visible = false; mom.root.visible = false; suit.root.visible = false; jars.forEach(j => j.visible = false);
  phoneG.visible = false; phoneM.visible = false;
  for (const o of [girl.root, mom.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); }
  if (suit.root.parent !== scene) scene.add(suit.root);
  suit.root.position.set(0, 0, 0); suit.root.rotation.set(0, 0, 0); suit.lidPiv.rotation.set(0, 0, 0); suit.handleG.visible = true;
  girl.extras.hat.visible = true; girl.extras.pack.visible = true; girl.extras.straps.forEach(s => s.visible = true);
  homeDishes.visible = false; sets.beach.userData.rock.visible = false;
}
function girlGear(hat, pack) { girl.extras.hat.visible = hat; girl.extras.pack.visible = pack; girl.extras.straps.forEach(s => s.visible = pack); }
const _h = new THREE.Vector3();
function fitSuitcase() {   // 让拉杆顶端正好落在女儿右手里, 箱子轮子着地、向她倾斜
  girl.root.updateMatrixWorld(true);
  girl.hands[1].getWorldPosition(_h); girl.root.worldToLocal(_h);
  const L = 1.45, tilt = Math.acos(clamp((_h.y - 0.08) / L, 0.2, 1));
  suit.root.rotation.set(tilt, Math.PI, 0);
  const zt = L * Math.sin(tilt) + 0.1 * Math.cos(tilt);
  suit.root.position.set(_h.x, 0.02, _h.z - zt);
}
function attachSuitcase(tilt = 0.4) {   // 女儿拖着箱子 (挂在她身后右侧)
  girl.root.add(suit.root); suit.root.visible = true;
  suit.root.position.set(0.42, 0, -0.75); suit.root.rotation.set(-tilt, Math.PI, 0);
}

// ------------------------------------------------------------------ 渲染工具
function view(rect, setName, mood, cam, gt, pose) {
  resetProps(); showSet(setName); pose();
  if (suit.root.parent === girl.root) fitSuitcase();
  applyMood(mood, gt);
  const S = sets[setName];
  (S.userData.sparks || []).forEach(p => p.material.uniforms.uTime.value = gt);
  if (setName === 'beach') {
    S.userData.water.material.map.offset.set(gt * 0.01, gt * 0.02);
    S.userData.foam.forEach((f, i) => { const u = (gt * 0.25 + i / 3) % 1; f.position.set(0, 0.012, lerp(-1.6, -0.3, u)); f.material.opacity = 0.75 * Math.sin(Math.PI * u); });
    S.userData.clouds.position.x = gt * 0.6;
  }
  if (setName === 'home') S.userData.curtains.forEach(([c, b], k) => { const pa = c.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = b[i * 3 + 1]; pa.array[i * 3 + 2] = b[i * 3 + 2] + (1.1 - y) * 0.03 * Math.sin(gt * 1.2 + y * 2 + k); } pa.needsUpdate = true; });
  if (cam.fill) { lamp.position.set(cam.pos[0], cam.pos[1] - 0.2, cam.pos[2]); lamp.color.set('#dfe8ff'); lamp.intensity = cam.fill; } else lamp.color.set('#ffb468');
  camera.fov = cam.fov || 32; camera.aspect = rect.w / rect.h;
  // 手持感: 缓慢漂移
  const a = cam.sway ?? 0.04;
  camera.position.set(cam.pos[0] + a * Math.sin(gt * 0.37), cam.pos[1] + a * 0.6 * Math.sin(gt * 0.53 + 1), cam.pos[2]);
  camera.updateProjectionMatrix(); camera.lookAt(...cam.tgt);
  skyDome.position.copy(camera.position);
  const y = H - rect.y - rect.h;
  renderer.setViewport(rect.x, y, rect.w, rect.h); renderer.setScissor(rect.x, y, rect.w, rect.h);
  renderer.render(scene, camera);
}
const FULL = { x: 0, y: 0, w: W, h: H };
const TOP = { x: 0, y: 0, w: W, h: HALF }, BOT = { x: 0, y: HALF, w: W, h: HALF };
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const seg = (t, a, b) => smooth((t - a) / (b - a));   // a..b 之间 0->1

// ------------------------------------------------------------------ 各镜头的人物动作
function poseGirlBeachIntro(gt) {
  girl.root.rotation.y = -0.35;
  girl.update(gt, { yaw: 0.45, pitch: 0.05, eyes: 'open', mouth: 'flat', look: 0.6 });
}
function poseMomWindow(gt, gray) {
  mom.root.position.set(1.4, 0, -2.0); mom.root.rotation.y = Math.PI;
  phoneM.visible = true;
  mom.update(gt, { gray, stoop: 0.3, arms: ['rest', 'phoneLow'], pitch: 0.1, mouth: 'flat' });
}
function poseAirport(lt, gt) {
  const shotB = lt >= 7.3;
  if (!shotB) {
    suit.root.visible = true; suit.root.position.set(0, 0.2, -0.6); suit.root.rotation.set(-Math.PI / 2, 0, Math.PI);
    suit.lidPiv.rotation.x = lerp(1.9, 0, seg(lt, 6.4, 7.0)); suit.handleG.visible = false;
    girl.root.position.set(1.0, 0, 0.15); girl.root.rotation.y = lt > 4.2 && lt < 6.4 ? lerp(-0.7, -2.4, seg(lt, 4.2, 4.8)) : -0.7;
    mom.root.position.set(-1.0, 0, -0.1); mom.root.rotation.y = 0.55;
    const gTake = lt > 2.8 && lt < 4.3;
    girl.update(gt, { arms: ['rest', gTake ? 'down' : 'rest'], stoop: gTake ? 1.2 : 0, yaw: lt > 4.8 && lt < 6.4 ? 0 : -0.1, eyes: lt < 2.8 ? 'smile' : 'open',
      mouth: lt < 2.8 ? 'big' : lt < 4.3 ? 'smile' : 'flat', look: -0.4 });
    girlGear(false, true);
    const mPut = lt < 1.6 || (lt > 4.7 && lt < 6.2) || (lt > 6.4 && lt < 7.0);
    mom.update(gt, { gray: 0.12, stoop: mPut ? 1.5 : 0.3, arms: [mPut ? 'down' : 'rest', mPut ? 'down' : 'rest'],
      eyes: lt > 4.6 && lt < 6.4 ? 'open' : 'smile', look: lt > 4.6 && lt < 6.4 ? 1 : 0.4, mouth: lt > 2.8 && lt < 4.5 ? 'flat' : 'smile',
      yaw: lt > 4.6 && lt < 6.4 ? 0.6 : 0 });
    // 辣酱罐: 妈妈放进去 -> 女儿拿出来 -> 妈妈趁她转身又塞回去
    const slot = j => new THREE.Vector3(-0.18 + j * 0.18, 0.22, -0.05 + (j % 2) * 0.12);
    const side = j => new THREE.Vector3(0.55 + j * 0.16, 0, 0.75 + (j % 2) * 0.1);
    const hand = () => mom.handWorld(1).add(new THREE.Vector3(0, -0.15, 0));
    jars.forEach((jar, j) => {
      const k = [[0, hand], [0.4 + 0.4 * j, hand], [0.8 + 0.4 * j, slot(j)], [3.0 + 0.3 * j, slot(j)], [3.4 + 0.3 * j, side(j)], [4.9 + 0.35 * j, side(j)], [5.3 + 0.35 * j, slot(j)], [99, slot(j)]];
      let i = 0; while (i < k.length - 2 && lt >= k[i + 1][0]) i++;
      const P = x => typeof x === 'function' ? x() : x.clone();
      const u = seg(lt, k[i][0], k[i + 1][0]);
      const p = P(k[i][1]).lerp(P(k[i + 1][1]), u); p.y += 0.35 * Math.sin(Math.PI * u) * (k[i][1] !== k[i + 1][1] ? 1 : 0);
      jar.position.copy(p); jar.visible = lt < 6.6 && lt > j * 0.4 - 0.4;
    });
  } else {   // 镜头B: 女儿拖着箱子走远, 妈妈挥手 (头发还是黑的)
    const u = lt - 7.3;
    girl.root.position.set(0.6 + 0.55 * u, 0, 0.6 + 0.45 * u); girl.root.rotation.y = 2.25;
    attachSuitcase(0.45); girlGear(false, true);
    girl.update(gt, { walk: 1, walkHz: 1.3, arms: [u > 1.2 ? 'wave' : 'rest', 'drag'], yaw: u > 1.2 ? 0.9 : 0 });
    mom.root.position.set(-0.9, 0, -0.1); mom.root.rotation.y = 0.75;
    mom.update(gt, { gray: 0.12, arms: ['rest', 'wave'], eyes: 'smile', mouth: 'smile', tilt: 0.08 });
  }
}
function poseOffice(lt, gt) {
  girl.root.position.set(0, 0, -1.1); girlGear(false, false);
  const glance = (lt % 4.5) > 3.2;
  girl.update(gt, { sit: 1, arms: ['type', 'type'], pitch: 0.12, eyes: glance ? 'down' : 'open', look: glance ? -0.6 : 0.1, lookY: 0.4, yaw: glance ? -0.3 : 0, mouth: 'flat' });
  girl.shoulders.forEach((s, i) => s.rotation.x += 0.05 * Math.sin(gt * 14 + i * 2));   // 打字
  drawClock(clockTex2, 12, 3 + lt * 1.5);
}
function poseMomNight(lt, gt, gray) {
  mom.root.position.set(0.5, 0, -1.5);
  const nod = lt > 6.5 && lt < 10.5;
  const look = lt > 2 && lt < 4.5;
  const p = nod ? 0.35 * Math.max(0, Math.sin((lt - 6.5) * 1.7)) : 0;
  mom.update(gt, { gray, sit: 1, stoop: 0.4, arms: ['table', 'table'], yaw: look ? -0.9 : 0, pitch: (look ? -0.1 : 0.2) + p,
    eyes: nod ? (p > 0.15 ? 'closed' : 'half') : look ? 'open' : 'down', look: look ? -0.8 : 0, mouth: 'flat' });
  drawClock(clockTex, 0, 4 + lt * 1.5);
}
function poseCallGirl(lt, gt) {
  girlGear(true, true); phoneG.visible = lt < 5.8;
  girl.root.rotation.y = -0.1;
  const talking = lt > 0.5 && lt < 3.3, after = lt > 5.8;
  girl.update(gt, { arms: ['rest', after ? 'rest' : 'phone'], talk: talking, eyes: after ? 'down' : 'smile', mouth: after ? 'flat' : 'big', yaw: 0.1, pitch: after ? 0.2 : -0.05, brow: after ? 'sad' : 'normal' });
}
function poseCallMom(lt, gt, gray) {
  const walkU = seg(lt, 7.6, 9.4), sit = seg(lt, 9.4, 10.6);
  mom.root.position.set(lerp(-0.95, 0.5, walkU), 0, lerp(-1.45, -1.5, walkU));
  mom.root.rotation.y = lt < 7.4 ? 0 : lt < 9.4 ? lerp(0, Math.PI / 2, seg(lt, 7.4, 7.8)) : lerp(Math.PI / 2, 0, seg(lt, 9.4, 9.9));
  phoneM.visible = lt < 5.8;
  const talking = lt > 3.2 && lt < 5.8;
  const tired = lt > 6.4;
  mom.update(gt, { gray, sit, walk: lt > 7.8 && lt < 9.4 ? 0.45 : 0, walkHz: 0.9, stoop: tired ? lerp(0.4, 0.9, seg(lt, 6.4, 7.4)) : 0.25,
    arms: lt < 5.8 ? ['rest', 'phone'] : tired && lt < 9.6 ? ['back', 'table'] : ['table', 'table'],
    talk: talking, eyes: tired ? (lt > 10.6 ? 'down' : 'half') : 'smile', mouth: tired ? 'flat' : 'big', brow: tired ? 'sad' : 'normal',
    pitch: lt > 10.6 ? 0.3 : 0, look: lt > 10.6 ? 0.6 : 0 });
  drawClock(clockTex, 0, 30 + lt);
}
function poseMomClose(lt, gt) {   // 视频里凑近镜头的妈妈
  mom.root.position.set(-0.6, 0, -0.3);
  mom.update(gt, { gray: 0.92, lean: 0.12, arms: ['rest', 'rest'], talk: lt > 0.3 && lt < 2.6, eyes: lt > 2.6 ? 'smile' : 'open', mouth: 'big', lookY: 0.2, tilt: 0.05 });
  drawClock(clockTex, 0, 50);
}
function poseGirlPip(lt, gt) {
  girlGear(true, true);
  girl.update(gt, { arms: ['rest', 'rest'], eyes: lt < 2.8 ? 'open' : lt < 3.6 ? 'wide' : 'down', mouth: lt < 2.8 ? 'smile' : 'flat', brow: lt > 3 ? 'sad' : 'normal', tears: lt > 4 ? 0.4 : 0 });
}
function poseGirlRock(lt, gt) {
  girlGear(true, true); sets.beach.userData.rock.visible = true; phoneG.visible = true;
  girl.root.position.set(0, 0, 0.1);
  const wipe = lt > 3.4 && lt < 4.9;
  girl.update(gt, { sit: 1, arms: [wipe ? 'wipe' : 'lap', 'lap'], pitch: 0.38, eyes: 'down', mouth: 'tremble', brow: 'sad', tears: lerp(0.35, 1, seg(lt, 0.5, 3.0)) });
}
function poseArrive(lt, gt) {   // 机场到达, 拖着箱子
  girl.root.position.set(-1.6 + 0.95 * lt, 0, 0.2); girl.root.rotation.y = Math.PI / 2;
  attachSuitcase(0.45); girlGear(false, true);
  girl.update(gt, { walk: 1, walkHz: 1.5, arms: ['rest', 'drag'], yaw: -0.5, eyes: 'open', mouth: 'flat' });
}
function poseMomDishes(lt, gt) {
  homeDishes.visible = true; drawClock(clockTex, 8, 6 + lt);
  mom.root.position.set(0.5, 0, -1.55);
  mom.update(gt, { gray: 0.92, stoop: 0.8, arms: ['down', (lt % 2.4) < 1.2 ? 'down' : 'table'], eyes: 'down', mouth: 'flat', pitch: 0.25 });
}
function poseHome(lt, gt) {   // 推门回家 -> 拥抱
  homeDishes.visible = true;
  door.rotation.y = 1.5 * seg(lt, 0.2, 1.2); drawClock(clockTex, 8, 10 + lt);
  // 女儿
  const walkIn = seg(lt, 0.6, 2.4), meet = seg(lt, 4.6, 5.6);
  girlGear(false, true);
  girl.root.position.set(lerp(lerp(-3.9, -2.4, walkIn), -1.45, meet), 0, lerp(0.8, 0.45, meet)); girl.root.rotation.y = Math.PI / 2 - 0.45 * seg(lt, 2.2, 2.8) * (1 - seg(lt, 4.5, 5.0)) - 0.25 * seg(lt, 5.0, 5.6);
  if (lt < 2.5) attachSuitcase(0.45);
  else { suit.root.visible = true; suit.root.position.set(-3.0, 0, 0.42); suit.root.rotation.set(0, Math.PI / 2 + Math.PI, 0); }
  const hug = lt > 5.5;
  girl.update(gt, {
    walk: (lt > 0.6 && lt < 2.4) || (lt > 4.6 && lt < 5.6) ? 1 : 0, walkHz: 1.4,
    arms: hug ? ['hug', 'hug'] : lt < 2.5 ? ['rest', 'drag'] : lt > 3.0 && lt < 4.4 ? ['mouth', 'rest'] : ['rest', 'rest'],
    eyes: hug ? 'closed' : lt > 2.4 && lt < 3.0 ? 'wide' : 'open', mouth: hug ? 'tremble' : lt > 2.4 ? 'tremble' : 'flat',
    brow: lt > 2.4 ? 'sad' : 'normal', tears: lerp(0, 0.9, seg(lt, 2.6, 4.5)), tilt: hug ? -0.15 : 0, pitch: hug ? 0.1 : 0, yaw: hug ? -0.6 : 0 });
  // 妈妈
  const turn = seg(lt, 1.6, 2.4);
  mom.root.position.set(lerp(-0.2, -0.65, meet), 0, lerp(0.05, 0.45, meet));
  mom.root.rotation.y = lerp(Math.PI, Math.PI * 1.5 + 0.45, turn) - 0.2 * seg(lt, 4.6, 5.6);
  const talking = lt > 2.5 && lt < 5.3;
  mom.update(gt, { gray: 0.92, stoop: 0.6, walk: lt > 4.6 && lt < 5.6 ? 0.4 : 0, walkHz: 1.0,
    arms: hug ? ['hug', 'hug'] : lt < 1.6 ? ['down', 'down'] : ['rest', 'rest'],
    yaw: lt > 1.4 && lt < 1.8 ? -0.6 : 0,
    eyes: hug ? 'closed' : lt > 1.9 && lt < 2.5 ? 'wide' : lt > 1.6 ? 'smile' : 'down',
    mouth: hug ? 'smile' : lt > 1.9 && lt < 2.5 ? 'o' : 'smile', talk: talking, tears: lt > 2.5 ? 0.45 : 0, brow: lt > 2.5 ? 'sad' : 'normal', tilt: hug ? 0.15 : 0, ...(hug ? { yaw: 0.6 } : {}) });
}

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, align = 'center', shadow = true, weight = '') {
  ctx.font = `${weight}${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3; }
  ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(30,20,30,0.55)'; ctx.lineWidth = size * 0.14; ctx.strokeText(s, x, y);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function fitSize(lines, size, maxW) { ctx.font = `${size}px ${FONT}`; while (size > 30 && Math.max(...lines.map(l => ctx.measureText(l).width)) > maxW) { size -= 2; ctx.font = `${size}px ${FONT}`; } return size; }
function drawCaptions(gt) {
  for (const [a, b, zh, en] of CAPS) {
    if (gt < a || gt > b) continue;
    const al = clamp((gt - a) / 0.45) * clamp((b - gt) / 0.45);
    const lines = zh.split('\n'), fs = fitSize(lines, 54, 980);
    const y0 = 1660 - (lines.length - 1) * 36 - 10 * (1 - smooth((gt - a) / 0.6));
    ctx.globalAlpha = al;
    lines.forEach((l, i) => txt(l, 540, y0 + i * 72, fs, '#fff7ea'));
    let ew = 31; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(en).width > 1000) { ew--; ctx.font = `${ew}px ${FONT}`; }
    txt(en, 540, y0 + lines.length * 72 - 18, ew, '#e9dcc8');
    ctx.globalAlpha = 1;
  }
}
function drawSays(gt) {
  for (const [a, b, zh, en, y] of SAYS) {
    if (gt < a || gt > b) continue;
    const al = clamp((gt - a) / 0.35) * clamp((b - gt) / 0.4);
    const n = Math.min(zh.length, Math.floor((gt - a) * 9) + 1);   // 逐字出现
    ctx.globalAlpha = al;
    ctx.font = `58px ${FONT}`; const w = ctx.measureText(zh).width + 80;
    ctx.fillStyle = 'rgba(255,250,240,0.92)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y - 62, w, 104, 52); ctx.fill();
    ctx.font = `58px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a3a3a';
    ctx.fillText(zh.slice(0, n), 540 - w / 2 + 40, y - 12);
    ctx.font = `26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#8a6a5a'; ctx.fillText(en, 540, y + 26);
    ctx.globalAlpha = 1;
  }
}
function icon(kind, x, y, r) {
  if (kind === 'sun') {
    ctx.fillStyle = '#ffd45a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4); ctx.lineTo(x + Math.cos(a) * r * 1.85, y + Math.sin(a) * r * 1.85); ctx.stroke(); }
  } else {
    ctx.fillStyle = '#fff1c2'; ctx.beginPath(); ctx.arc(x, y, r * 1.2, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x + r * 0.7, y - r * 0.45, r * 1.05, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}
function splitLabels(alpha, topTxt, botTxt, splitY = HALF) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, splitY - 3, W, 6);
  const pw = s_ => { ctx.font = `36px ${FONT}`; return ctx.measureText(s_).width + 110; };
  ctx.fillStyle = 'rgba(20,20,40,0.45)'; ctx.beginPath(); ctx.roundRect(36, 60, pw(topTxt), 70, 35); ctx.fill();
  icon('sun', 80, 95, 15); txt(topTxt, 112, 96, 36, '#ffffff', 'left', false);
  if (splitY < H - 100) {
    ctx.fillStyle = 'rgba(20,20,40,0.45)'; ctx.beginPath(); ctx.roundRect(36, splitY + 50, pw(botTxt), 70, 35); ctx.fill();
    icon('moon', 80, splitY + 85, 15); txt(botTxt, 112, splitY + 86, 36, '#ffffff', 'left', false);
  }
  ctx.globalAlpha = 1;
}
function phoneUI(lt) {   // 视频通话界面
  const g = ctx.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 260);
  txt('妈妈', 540, 110, 50, '#ffffff', 'center', false);
  const sec = 754 + Math.floor(lt); txt(`${String(sec / 60 | 0).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`, 540, 170, 32, '#e6e6e6', 'center', false);
  const g2 = ctx.createLinearGradient(0, H - 330, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = g2; ctx.fillRect(0, H - 330, W, 330);
  [['#5b5b66', 300], ['#e5484d', 540], ['#5b5b66', 780]].forEach(([c, x]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, H - 150, 62, 0, 7); ctx.fill(); });
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(540, H - 140, 30, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(282, H - 172, 36, 44, 18); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(752, H - 170, 42, 36, 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(796, H - 160); ctx.lineTo(814, H - 170); ctx.lineTo(814, H - 134); ctx.lineTo(796, H - 144); ctx.stroke();
}
// 暗角 + 胶片颗粒
const vign = document.createElement('canvas'); vign.width = W; vign.height = H;
{ const g = vign.getContext('2d'); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,20,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
const grain = document.createElement('canvas'); grain.width = 256; grain.height = 256;
{ const g = grain.getContext('2d'); const d = g.createImageData(256, 256); const r = rng(77); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } g.putImageData(d, 0, 0); }
function post(gt) {
  ctx.drawImage(vign, 0, 0);
  const r = rng(Math.floor(gt * 30) + 1), ox = -r() * 256, oy = -r() * 256;
  ctx.globalCompositeOperation = 'overlay';
  for (let y = oy; y < H; y += 256) for (let x = ox; x < W; x += 256) ctx.drawImage(grain, x, y);
  ctx.globalCompositeOperation = 'source-over';
}
const blit = () => ctx.drawImage(renderer.domElement, 0, 0);
const snap = () => { bctx.drawImage(renderer.domElement, 0, 0); };

// ------------------------------------------------------------------ 主时间线
const camHome = { pos: [-0.9, 2.7, 10.5], tgt: [-1.6, 1.5, 0], fov: 33 };
window.renderAt = (gt) => {
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  renderer.setClearColor('#000000'); renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.clear();
  if (gt < 2.7) {   // ---------------- 开头暴击: 视频里妈妈的头发全白了
    const k = smooth(gt / 2.7), punch = 1 - (1 - Math.min(1, gt / 0.35)) ** 3;
    view(FULL, 'home', 'homeNight', { pos: lerp3([-0.6, 2.55, 2.9 - 0.9 * punch], [-0.6, 2.66, 1.75], k), tgt: lerp3([-0.6, 2.45, -0.3], [-0.6, 2.64, -0.3], k), fov: 38, sway: 0.015, fill: 2.2 }, gt, () => poseMomClose(gt + 0.2, gt));
    view({ x: 770, y: 290, w: 250, h: 380 }, 'beach', 'beach', { pos: [0, 2.45, 1.4], tgt: [0, 2.35, 0], fov: 36, sway: 0.01 }, gt, () => poseGirlPip(3.0 + gt, gt));
    blit();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(770, 290, 250, 380, 18); ctx.stroke();
    phoneUI(gt);
    const hook = (str, y, size, col, t0) => { const u = gt - t0; if (u < 0) return; const sc = 1 + 0.35 * Math.exp(-u * 9) * Math.cos(u * 20);
      ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc); txt(str, 0, 0, size, col); ctx.restore(); };
    hook('妈，你的头发', 760, 92, '#ffffff', 0.15);
    hook('什么时候全白了？', 880, 100, '#ffe066', 0.55);
    if (gt > 2.55) { ctx.fillStyle = `rgba(255,255,255,${seg(gt, 2.55, 2.7)})`; ctx.fillRect(0, 0, W, H); }
  } else if (gt < 6) {   // ---------------- 分屏: 我这边 / 妈妈那边
    const lt = gt - 2.7;
    view(TOP, 'beach', 'beach', { pos: lerp3([1.1, 1.9, 5.8], [1.4, 1.9, 6.8], smooth(lt / 3.3)), tgt: [-0.2, 1.65, -2] }, gt, () => poseGirlBeachIntro(gt));
    view(BOT, 'home', 'homeNight', { pos: lerp3([-0.6, 1.8, 2.4], [-0.4, 1.8, 2.0], lt / 3.3), tgt: [1.3, 1.9, -2.6] }, gt, () => poseMomWindow(gt, 0.3));
    blit();
    if (lt < 0.25) { ctx.fillStyle = `rgba(255,255,255,${1 - lt / 0.25})`; ctx.fillRect(0, 0, W, H); }
    splitLabels(seg(lt, 0.1, 0.5), '我这边', '妈妈那边');
    const ta = seg(lt, 0.3, 0.8);
    ctx.globalAlpha = ta; ctx.fillStyle = 'rgba(20,15,25,0.55)'; ctx.beginPath(); ctx.roundRect(340, HALF - 90, 400, 180, 30); ctx.fill();
    txt('时  差', 540, HALF - 18, 92, '#fff3dc'); txt('TIME DIFFERENCE', 540, HALF + 54, 26, '#e8d6bb');
    ctx.globalAlpha = 1;
  } else if (gt < 16) {   // ---------------- 机场离别
    const lt = gt - 6;
    const cam = lt < 7.3 ? { pos: lerp3([0.5, 3.4, 9.4], [0.3, 3.2, 8.6], lt / 7.3), tgt: [0, 1.15, 0] }
                         : { pos: lerp3([2.8, 2.2, 7.4], [3.2, 2.2, 7.9], (lt - 7.3) / 2.7), tgt: [-0.4, 1.6, -0.2], fov: 30 };
    view(FULL, 'airport', 'airport', cam, gt, () => poseAirport(lt, gt));
    blit();
  } else if (gt < 28) {   // ---------------- 分屏: 我这边中午 / 她那边半夜
    const lt = gt - 16;
    view(TOP, 'office', 'office', { pos: lerp3([1.4, 2.2, 3.6], [1.1, 2.1, 3.1], lt / 12), tgt: [0, 1.55, -0.8] }, gt, () => poseOffice(lt, gt));
    view(BOT, 'home', 'homeNight', { pos: lerp3([1.9, 2.1, 3.4], [1.5, 2.0, 2.9], lt / 12), tgt: [0.3, 1.45, -1.3] }, gt, () => poseMomNight(lt, gt, 0.38));
    blit(); splitLabels(1, '我这边 · 中午', '妈妈那边 · 半夜');
  } else if (gt < 40) {   // ---------------- 视频通话: 都说挺好的
    const lt = gt - 28;
    const splitY = lerp(HALF, 0, seg(lt, 6.2, 7.0));
    const bot = { x: 0, y: Math.round(splitY), w: W, h: H - Math.round(splitY) };
    if (splitY > 1) view({ x: 0, y: 0, w: W, h: Math.round(splitY) }, 'beach', 'beach', { pos: [0.7, 2.05, 4.0], tgt: [0, 1.95, 0] }, gt, () => poseCallGirl(lt, gt));
    const cs = seg(lt, 6.2, 8.5);
    view(bot, 'home', 'homeNight', { pos: lerp3([-0.7, 2.1, 2.6], [3.4, 3.2, 9.0], cs), tgt: lerp3([-0.95, 2.0, -1.4], [-0.1, 1.9, -1.3], cs) }, gt, () => poseCallMom(lt, gt, 0.5));
    blit();
    if (splitY > 1) splitLabels(1 - seg(lt, 6.0, 6.6), '我这边', '妈妈那边', splitY);
  } else if (gt < 45.6) {   // ---------------- 视频里, 妈妈凑近镜头: 头发白了
    const lt = gt - 40;
    const k = seg(lt, 0, 5.6);
    view(FULL, 'home', 'homeNight', { pos: lerp3([-0.6, 2.5, 2.3], [-0.6, 2.65, 1.75], k), tgt: lerp3([-0.6, 2.42, -0.3], [-0.6, 2.62, -0.3], k), fov: 38, sway: 0.015, fill: 2.2 }, gt, () => poseMomClose(lt, gt));
    view({ x: 770, y: 290, w: 250, h: 380 }, 'beach', 'beach', { pos: [0, 2.45, 1.4], tgt: [0, 2.35, 0], fov: 36, sway: 0.01 }, gt, () => poseGirlPip(lt, gt));
    blit();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(770, 290, 250, 380, 18); ctx.stroke();
    phoneUI(lt);
  } else if (gt < 52) {   // ---------------- 海边, 哭
    const lt = gt - 45.6;
    const k = seg(lt, 0, 6.4);
    view(FULL, 'beach', 'beachGold', { pos: lerp3([1.0, 2.0, 4.6], [2.8, 2.9, 10], k), tgt: lerp3([0, 1.5, 0], [0, 1.4, -1.2], k), sway: 0.02 }, gt, () => poseGirlRock(lt, gt));
    blit();
  } else if (gt < 64) {   // ---------------- 回家
    const lt = gt - 52;
    if (lt < 3.4) {
      view(TOP, 'airport', 'airport', { pos: [-1.6 + 0.95 * lt + 0.8, 2.0, 5.0], tgt: [-1.6 + 0.95 * lt, 1.5, 0] }, gt, () => poseArrive(lt, gt));
      view(BOT, 'home', 'homeDay', { pos: [1.6, 2.1, 2.8], tgt: [0.5, 1.35, -1.2] }, gt, () => poseMomDishes(lt, gt));
      if (lt > 2.6) {
        snap();
        renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.clear();
        view(FULL, 'home', 'homeDay', camHome, gt, () => poseHome(0, gt));
        blit(); ctx.globalAlpha = 1 - seg(lt, 2.6, 3.4); ctx.drawImage(buf, 0, 0); ctx.globalAlpha = 1;
        splitLabels(1 - seg(lt, 2.6, 3.0), '我这边', '妈妈那边');
      } else { blit(); splitLabels(1, '我这边', '妈妈那边'); }
    } else {
      const u = lt - 3.4, k = seg(u, 5.5, 8.6);
      view(FULL, 'home', 'homeDay', { pos: lerp3(camHome.pos, [-0.5, 2.5, 6.2], k), tgt: lerp3(camHome.tgt, [-1.1, 1.9, 0.45], k), fov: 33 }, gt, () => poseHome(u, gt));
      blit();
    }
  } else {   // ---------------- 结尾: 拥抱画面淡入 -> 真实照片 "故事里的女儿, 就是我"
    const lt = gt - 64;
    view(FULL, 'home', 'homeDay', { pos: [-0.5, 2.5, 6.2], tgt: [-1.1, 1.9, 0.45], fov: 33 }, gt, () => poseHome(8.6 + lt, gt));
    blit();
    const a = seg(lt, 0.1, 1.1);
    const z = 1 + 0.07 * lt / 6, sc = 0.96 * z;
    const dx = clamp(540 - 470 * sc, W - PHOTO.width * sc, 0), dy = clamp(760 - 650 * sc, H - PHOTO.height * sc, 0);
    ctx.globalAlpha = a; ctx.drawImage(PHOTO, dx, dy, PHOTO.width * sc, PHOTO.height * sc);
    const gr = ctx.createLinearGradient(0, 1150, 0, H); gr.addColorStop(0, 'rgba(30,20,30,0)'); gr.addColorStop(1, 'rgba(30,20,30,0.72)');
    ctx.fillStyle = gr; ctx.fillRect(0, 1150, W, H - 1150); ctx.globalAlpha = 1;
    const line = (str, y, size, col, t0) => { const al = seg(lt, t0, t0 + 0.7); if (al <= 0) return; ctx.globalAlpha = al; txt(str, 540, y - 12 * (1 - al), size, col); ctx.globalAlpha = 1; };
    line('故事里的女儿，就是我。', 1330, 56, '#ffe9b8', 1.0);
    line('走得再远，', 1470, 78, '#ffffff', 2.0);
    line('也别让妈妈等太久。', 1570, 78, '#ffffff', 2.5);
    line('今天，给妈妈打个电话吧。', 1700, 46, '#ffe9b8', 3.4);
    line("However far you go, don't make Mom wait too long.", 1770, 28, '#eee2d2', 3.7);
  }
  drawCaptions(gt); drawSays(gt);
  post(gt);
  // 黑场转场
  let blk = 0; for (const b of FADES) blk = Math.max(blk, 1 - smooth(Math.abs(gt - b) / 0.45));
  blk = Math.max(blk, seg(gt, 69.0, 70.0));
  if (blk > 0) { ctx.fillStyle = `rgba(0,0,0,${blk})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
