// 横屏 3D《狗狗为什么怕烟花和打雷？》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl, patTex } from './girl.js';
import { makeDogFor } from './pets.js';
import { make, sph, bx, cyl, G, glow, makeTent, makeBath, makeBigBed } from './props.js';
import { makeRoom, makeMeadow, drawFW, FWC } from './room.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.01 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 场景: 客厅 / 傍晚小区 / 图表台 / 小窝 / 浴室 / 大床
const room = makeRoom(); scene.add(room.g);
const meadow = makeMeadow(); scene.add(meadow.g);
const plaid = patTex('plaid', '#c9b3ee', ['#a98fdc', '#ffffff']);
const tent = makeTent(plaid), bath = makeBath(), bigbed = makeBigBed(plaid); scene.add(tent, bath, bigbed);
const stageG = new THREE.Group(); scene.add(stageG);
{
  const fl = mesh(new THREE.CircleGeometry(60, 48), std('#fbe6d2'), false, true); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.2; stageG.add(fl);
  const st_ = mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.2, 64), std('#fff4e6'), false, true); st_.position.y = -0.1; stageG.add(st_);
  const rim = mesh(new THREE.TorusGeometry(6.3, 0.07, 8, 80), glow('#d7c6f6', 0.25)); rim.rotation.x = Math.PI / 2; stageG.add(rim);
  const r = rng(12);
  for (let i = 0; i < 20; i++) { const a = Math.PI + r() * Math.PI, d = 9 + r() * 6, s = 0.5 + r() * 0.7; const b = box(s, 0.5 + r() * 1.5, s, ['#ffd3dc', '#fff0b8', '#c9e2f8', '#d7c6f6', '#c8f0de'][i % 5], 0.1); b.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d); b.rotation.y = r() * 3; stageG.add(b); }
}
const FX = {};
const mk = (id, o) => { o.visible = false; scene.add(o); FX[id] = o; return o; };
for (const k in make) mk(k, make[k]());
const use = (id, x, y, z, s = 1, ry = 0) => { const o = FX[id]; o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
// 电视: 里面放着小动画
const tvTex = canvasTex(640, 370, () => {}), tvM = new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }), TVG = G(bx(2.5, 0.62, 0.7, '#c98a56', 0, 0.31, 0, 0.05), bx(1.1, 0.4, 0.04, '#e0a873', -0.58, 0.32, 0.35, 0.02), bx(1.1, 0.4, 0.04, '#e0a873', 0.58, 0.32, 0.35, 0.02), bx(0.5, 0.12, 0.3, '#4a3f66', 0, 0.68, 0, 0.03), bx(2.3, 1.38, 0.12, '#4a3f66', 0, 1.42, 0, 0.05)); { const m = mesh(new THREE.PlaneGeometry(2.12, 1.2), tvM, false, false); m.position.set(0, 1.42, 0.066); TVG.add(m); } scene.add(TVG);
function drawTV(t, on) { const c = tvTex.userData.g, w = 640, h = 370; c.globalAlpha = 1; c.fillStyle = '#2b2542'; c.fillRect(0, 0, w, h); c.globalAlpha = on; c.fillStyle = '#9fdcff'; c.fillRect(0, 0, w, h); const dt = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }; dt(520, 90, 48, '#ffe066'); for (let i = 0; i < 3; i++) { const x = (i * 260 + t * 40) % 800 - 80; dt(x, 90, 28, '#fff'); dt(x + 34, 96, 22, '#fff'); dt(x - 32, 98, 20, '#fff'); } dt(140, 480, 230, '#8fdc7a'); dt(480, 500, 240, '#74cc66'); const x = 320 + 170 * Math.sin(t * 1.1), y = 262 - 46 * Math.abs(Math.sin(t * 5)); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x - 34, y - 26, 68, 54, 22); c.fill(); c.beginPath(); c.roundRect(x - 22, y - 74, 15, 56, 8); c.roundRect(x + 7, y - 74, 15, 56, 8); c.fill(); dt(x - 13, y - 4, 5, '#3a2424'); dt(x + 13, y - 4, 5, '#3a2424'); dt(x, y + 7, 4, '#ff8fab'); c.globalAlpha = 1; tvTex.needsUpdate = true; }

// ------------------------------------------------------------------ 角色: 造型 D
const dog = makeDogFor('D'), girl = makeGirl('D'); scene.add(dog.root, girl.root);
{ const u = dog.update; dog.update = (t, o = {}) => u(t, o.sit ? { ...o, pitch: (o.pitch || 0) + 0.4 * o.sit } : o); }   // 坐着时低一点头, 鼻子不挡眼睛
// 圆形金属狗牌 (换掉小爱心牌)
const bigTag = new THREE.Group(); { const m = std('#ffd45a', { metalness: 0.45, roughness: 0.28, emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.12 }), d = cyl(0.15, 0.15, 0.035, m, 0, -0.17, 0, 40); d.rotation.x = Math.PI / 2; const e = mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 40), m); e.position.y = -0.17; const r = mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 20), std('#d5dbe8', { metalness: 0.5, roughness: 0.3 })); bigTag.add(d, e, r); } bigTag.position.set(0, 0.78, 0.66); dog.raw.bodyPivot.add(bigTag);
const mouth = bx(0.17, 0.13, 0.05, '#a8415a', 0, -0.045, 0.625, 0.02); dog.raw.headPiv.add(mouth);   // 打哈欠的小嘴
const hairs = []; for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, h = mesh(new THREE.ConeGeometry(0.028, 0.24, 6), std('#d99a5b')); h.position.set(u * 0.33, 0.76 - 0.03 * Math.abs(u), 0.02 + 0.12 * (i % 2)); h.userData.z = -u * 0.55; dog.raw.headPiv.add(h); hairs.push(h); }
const leash = new THREE.Mesh(new THREE.BufferGeometry(), std('#ff6f9f')); leash.frustumCulled = false; leash.castShadow = true; scene.add(leash);
const glowU = new THREE.PointLight('#ffd9c0', 7, 7, 1.5); glowU.position.set(1.4, 1.2, 2.6); scene.add(glowU);   // 床底补一点柔光, 不阴森
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.8, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ffd9a0', 1.0, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
const ease = x => 1 - (1 - clamp(x)) ** 3;
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  ctx.globalAlpha = ease(age / 0.4); ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg); ctx.globalAlpha = 1;
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function title(s, age, accent = PINK) {
  if (age < 0) return;
  const k = back(clamp(age / 0.5)), y = 128 + 3 * Math.sin(age * 2.2);
  ctx.save(); ctx.translate(80, y); ctx.scale(k, k); txt(s, 0, 2, 84, '#ffffff', INK, 18, 'left');
  const w = ctx.measureText(s).width; ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(0, 58, w * ease((age - 0.3) / 0.5), 11, 5); ctx.fill(); ctx.restore();
}
function card(s, age, slot, accent = PINK, size = 46) {
  if (age < 0) return;
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + 76, hh = size * 0.9, k = ease(age / 0.4), x = 80 - 40 * (1 - k), y = 272 + slot * 102 + 2.5 * Math.sin(age * 2 + slot);
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x, y - hh, w, hh * 2, 18); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(x, y - hh, 14, hh * 2, [18, 0, 0, 18]); ctx.fill(); txt(s, x + 42, y + 2, size, INK, null, 0, 'left'); ctx.globalAlpha = 1;
}
function drawCaption(gt) {   // 大号字幕: 黄字深描边, *重点词* 换亮粉色
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const parts = c.zh.split('*'), plain = parts.join('');
  let fs = 82; ctx.font = `${fs}px ${FONT}`; while (fs > 60 && ctx.measureText(plain).width > 1720) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const w = ctx.measureText(plain).width, k = 0.86 + 0.14 * back(clamp((gt - c.t0) / 0.22));
  ctx.save(); ctx.translate(W / 2, 926); ctx.scale(k, k);
  let x = -w / 2; txt(plain, x, 0, fs, '#4d2238', '#4d2238', 20, 'left');
  parts.forEach((p, i) => { ctx.font = `${fs}px ${FONT}`; txt(p, x, 0, fs, i % 2 ? '#ff9ec0' : '#ffe14a', null, 0, 'left'); x += ctx.measureText(p).width; });
  ctx.restore(); txt(c.en, W / 2, 1016, 38, '#ffffff', INK, 9);
}
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let labels = [];
const L = fn => labels.push(fn);
const bubble = (o, off, s, age, bg = '#ffffff', fg = INK, size = 46) => L(() => { if (age < 0) return; const [x, y] = proj(o, off); pill(s, x, y + 4 * Math.sin(age * 3), size, bg, fg, age); });
function zzz(o, off, gt, a = 1) { L(() => { const [x, y] = proj(o, off); for (let i = 0; i < 3; i++) { const u = (gt * 0.32 + i / 3) % 1; ctx.globalAlpha = a * Math.sin(Math.PI * u); txt('Z', x + 30 + 90 * u + 12 * Math.sin(gt * 2 + i), y - 150 * u, 38 + 36 * u, '#ffffff', '#6a57b0', 9); } ctx.globalAlpha = 1; }); }
function panel(x, y, w, h, age, bg = 'rgba(255,255,255,0.95)', r = 28) { const k = ease(age / 0.5); ctx.globalAlpha = k; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y + 24 * (1 - k), w, h, r); ctx.fill(); return k; }

const line = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
// ------------------------------------------------------------------ 2D 小图标 (图表镜头用): 100 单位大小, 画在 (0,0)
const at = (x, y, s, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); fn(); ctx.restore(); };
// 小狗图标: q=0 放松坐着, q=1 缩成一团 (耳朵往后, 八字眉)
function iDog(q, t, sh = 1) {
  const F = '#f3c990', D = '#d9a066', x = q * sh * 1.8 * Math.sin(t * 58); ctx.save(); ctx.translate(x, 0);
  rr(lerp(-24, -40, q), lerp(2, 16, q), lerp(48, 80, q), lerp(46, 32, q), 16, F); if (q < 0.5) { rr(-22, 38, 18, 12, 6, '#fff6ea'); rr(4, 38, 18, 12, 6, '#fff6ea'); } else { rr(-30, 40, 24, 11, 5, '#fff6ea'); rr(6, 40, 24, 11, 5, '#fff6ea'); }
  ctx.translate(0, 20 * q); for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 30, -40); ctx.rotate(s * lerp(-0.12, 1.0, q)); rr(-9, -2, 18, 38, 8, D); ctx.restore(); ctx.save(); ctx.translate(s * 13, -46); ctx.rotate(s * 0.45); rr(-5, -15, 10, 17, 4, D); rr(-6, -3, 12, 6, 3, '#ffd76a'); ctx.restore(); }
  if (q < 0.6) { ctx.fillStyle = '#c9b3ee'; ctx.beginPath(); ctx.moveTo(-22, 6); ctx.lineTo(22, 6); ctx.lineTo(0, 30); ctx.fill(); }
  rr(-33, -47, 66, 54, 17, F); rr(-15, -17, 30, 21, 9, '#fff6ea'); rr(-6, -18, 12, 8, 4, '#4a2c2c'); for (const s of [-1, 1]) { rr(s * 18 - 6, -31, 12, 15, 5, '#2b1c1c'); rr(s * 18 - 4, -29, 5, 5, 2, '#fff'); if (q > 0.4) line([[s * 25, -36], [s * 13, -41]], D, 4); ctx.fillStyle = 'rgba(246,128,150,0.5)'; ctx.fillRect(s * 25 - 5, -12, 9, 5); }
  ctx.restore();
}
function iGirl() { rr(-34, -44, 68, 62, 20, '#7a4a34'); for (const s of [-1, 1]) { rr(s * 40 - 9, -34, 18, 62, 9, '#7a4a34'); rr(s * 38 - 8, -36, 16, 9, 4, '#ffd76a'); } rr(-28, -26, 56, 50, 15, '#f9d6c0'); rr(-30, -40, 60, 20, 9, '#8d5a40'); for (const s of [-1, 1]) { rr(s * 13 - 4, -8, 8, 12, 4, '#3a2424'); dot(s * 19, 9, 5, 'rgba(246,128,150,0.5)'); } ctx.strokeStyle = '#b5524a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 9, 6, 0.2, Math.PI - 0.2); ctx.stroke(); rr(-26, 25, 52, 24, 10, '#c9b3ee'); }
const iBolt = c => { ctx.fillStyle = c; ctx.beginPath(); [[14, -46], [-24, 6], [-2, 6], [-14, 46], [26, -10], [4, -10]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = c; ctx.stroke(); ctx.fill(); };
const iFW = (t, k = 0) => { const u = 0.8 + 0.2 * Math.sin(t * 4 + k); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = ['#ff6f9f', '#ffc02e', '#46a8e8'][i % 3]; line([[Math.cos(a) * 13, Math.sin(a) * 13], [Math.cos(a) * 36 * u, Math.sin(a) * 36 * u]], c, 7); dot(Math.cos(a) * 45 * u, Math.sin(a) * 45 * u, 4.5, c); } dot(0, 0, 7, '#ffc02e'); };
const iTarget = () => { for (const [r, c] of [[44, RED], [31, '#fff'], [18, RED], [6, '#fff']]) dot(0, 0, r, c); };
const iBandaid = () => { ctx.save(); ctx.rotate(-0.6); rr(-52, -20, 104, 40, 20, '#f2b98c'); rr(-20, -20, 40, 40, 4, '#ffe0c2'); for (const x of [-9, 0, 9]) for (const y of [-9, 0, 9]) dot(x, y, 2.4, '#d99a6c'); for (const s of [-1, 1]) for (const y of [-7, 7]) dot(s * 36, y, 2.6, '#d99a6c'); ctx.restore(); };
const iCal = t => { for (let i = 2; i >= 0; i--) rr(-42 + i * 5, -38 + i * 5, 84, 86, 10, i ? '#d9cdf2' : '#ffffff'); rr(-42, -38, 84, 24, 10, LAV); for (const x of [-22, 22]) rr(x - 4, -48, 8, 18, 4, '#ffd76a'); for (let i = 0; i < 9; i++) rr(-32 + (i % 3) * 24, -6 + Math.floor(i / 3) * 17, 16, 11, 3, i < 1 + (t * 1.6) % 8 ? ORANGE : '#e6dff5'); const u = (t * 0.8) % 1; if (u < 0.6) { ctx.save(); ctx.globalAlpha *= 1 - u / 0.6; ctx.translate(40 * u, -60 * u); ctx.rotate(0.9 * u); rr(-40, -12, 80, 58, 8, '#ffffff'); ctx.restore(); } };
const iHospital = () => { rr(-56, -26, 112, 76, 8, '#ffffff'); rr(-62, -36, 124, 16, 7, '#5fc4a0'); rr(-24, -66, 48, 40, 9, '#ffffff'); rr(-15, -50, 30, 9, 2, RED); rr(-4.5, -60, 9, 29, 2, RED); rr(-14, 12, 28, 38, 5, '#7cc4f0'); for (const s of [-1, 1]) rr(s * 37 - 11, -4, 22, 22, 4, '#ffe08a'); };
const disc = (x, y, r, c, k = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); dot(0, 0, r + 8, '#ffffff'); dot(0, 0, r, c); ctx.restore(); };
const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
// 英国轮廓 (经纬度简化)
const GB = [[-5.7, 50.1], [-5.2, 49.96], [-4.1, 50.35], [-3.65, 50.22], [-3.4, 50.6], [-2.45, 50.55], [-1.2, 50.72], [0.25, 50.76], [0.97, 50.92], [1.38, 51.13], [1.4, 51.36], [0.6, 51.48], [1.2, 51.8], [1.76, 52.48], [1.3, 52.93], [0.45, 52.95], [0.1, 52.92], [0.33, 53.15], [0.05, 53.62], [-0.1, 54.12], [-0.6, 54.49], [-1.2, 54.65], [-1.45, 55.0], [-2.0, 55.77], [-3.2, 55.97], [-2.6, 56.28], [-2.9, 56.45], [-2.05, 57.15], [-1.8, 57.5], [-2.0, 57.69], [-3.3, 57.72], [-4.1, 57.55], [-3.8, 57.87], [-3.05, 58.64], [-5.0, 58.62], [-5.4, 58.1], [-5.7, 57.5], [-5.6, 57.1], [-6.1, 56.73], [-5.5, 56.4], [-5.7, 55.4], [-5.3, 55.8], [-4.85, 55.95], [-4.65, 55.45], [-5.1, 54.85], [-4.4, 54.72], [-3.1, 54.97], [-3.6, 54.5], [-3.1, 54.1], [-3.0, 53.45], [-3.5, 53.33], [-4.5, 53.4], [-4.75, 52.82], [-4.1, 52.85], [-4.1, 52.4], [-5.25, 51.9], [-5.0, 51.65], [-4.2, 51.62], [-3.2, 51.4], [-2.7, 51.6], [-3.0, 51.2], [-4.2, 51.2], [-4.5, 51.0], [-5.05, 50.4]];
const NI = [[-5.5, 54.3], [-6.1, 54.05], [-7.3, 54.15], [-8.1, 54.45], [-7.4, 54.95], [-7.0, 55.2], [-6.1, 55.2], [-5.7, 54.75]];

// ------------------------------------------------------------------ 摆位工具
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
const place = (c, x, z, yaw, sc = 1, y = 0) => { c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0); c.root.scale.setScalar(sc); };
const HV = [new THREE.Vector3(), new THREE.Vector3()];
const hands = () => { girl.root.updateMatrixWorld(true); girl.hand(0, HV[0]); girl.hand(1, HV[1]); return HV; };
const gLegs = girl.root.children.filter(c => Math.abs(c.position.y - 1.3) < 1e-3 && Math.abs(Math.abs(c.position.x) - 0.17) < 1e-3);
const kneel = (k = 1) => { girl.root.position.y -= 1.14 * k * girl.root.scale.x; gLegs.forEach((l, i) => { l.rotation.x = 1.5 * k; l.rotation.z = (i ? 1 : -1) * 0.1 * k; }); };
const crouch = (d, c = 1) => { const h = d.raw.headPiv; h.position.y -= 0.3 * c; h.position.z += 0.14 * c; };
const shiver = (d, gt, a = 1) => { d.root.position.x += 0.011 * a * Math.sin(gt * 57); d.raw.headPiv.rotation.z += 0.012 * a * Math.sin(gt * 63 + 1); };
const SCARED = { tuck: 1, earsBack: 1, eyes: 'worried', tongue: false, wagAmp: 0 };
const fwAt = gt => TL.fw.filter(f => gt >= f[0] && gt < f[0] + 1.9).map(([t, x, y, c, s]) => ({ x, y, c, s, age: gt - t }));
const flashAt = gt => TL.bolt.reduce((m, b) => { const a = gt - b; return a < 0 || a > 1.4 ? m : Math.max(m, Math.min(1, a / 0.1) * Math.exp(-a * 3.0)); }, 0);
function heartsAt(x, y, z, a, n = 10, sp = 1) { if (a < 0) return; hearts.forEach((h, i) => { h.visible = i < n; const q = (a * 0.45 + i / n) % 1; h.position.set(x + Math.sin(i * 2.1) * sp, y + q * 1.9, z); h.scale.setScalar(0.4 * Math.sin(Math.PI * q) * ease(a) + 0.01); }); }

// ------------------------------------------------------------------ 每个镜头 (狗在右, 花字和示意图在左)
function setup(name, lt, dur, gt, B, K) {
  for (const o of [room.g, stageG, meadow.g, tent, bath, bigbed]) o.visible = false;
  room.bed.visible = true; room.bed.position.set(2.6, 0, 0.3); room.sofa.visible = room.shelf.visible = room.plant.visible = true; room.sofa.position.set(-1.6, 0, -2.55); room.plant.position.set(5.3, 0, -2.4); room.lamp.position.set(3.95, 0, -2.5); room.bulb.intensity = room.burstL.intensity = 0;
  for (const k in FX) FX[k].visible = false; leash.visible = false; bigTag.visible = false; mouth.visible = false; dog.raw.muzzle.position.y = 0.12; dog.raw.headPiv.position.set(0, 0.96, 0.18);
  for (const c of [dog, girl]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); } hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.45; hemi.color.set('#fff4ea'); hemi.groundColor.set('#d9a58c'); sun.intensity = 2.2; sun.color.set('#ffeccf'); sun.position.set(4, 9, 7); camera.fov = 32;
  let cam0 = [0, 3, 10], cam1 = null, tgt0 = [0, 1, 0], tgt1 = null, move = smooth(lt / dur);
  const k = i => K[i] ?? 1e9, b = i => B[i] ?? 1e9, fw = fwAt(gt);
  const night = (o = {}) => { const on = o.on ?? 1; room.g.visible = true; room.update(gt, on, { mode: 'nye', fw, ...o }); setSky('#1d2a6b', '#3d4fa6'); hemi.intensity = lerp(0.85, 1.15, on); hemi.color.set('#fff0e6'); hemi.groundColor.set('#c79aa8'); sun.intensity = lerp(0.9, 1.9, on); sun.color.set('#ffe6c8'); sun.position.set(-2.5, 7, 9); };
  const chart = () => { stageG.visible = true; setSky('#d9ccf6', '#fff3e6'); };
  const watcher = o => { place(dog, 3.3, 0.3, -0.6, 1.35); dog.update(gt, { sit: 1, headYaw: -0.3, look: -0.8, tilt: 0.3 * Math.sin(gt * 1.2), wag: 0.8, tongue: false, ...o }); };
  const T = (s, c, d = 0.25) => L(() => title(s, lt - d, c));
  const C = (s, at_, slot, col, size) => L(() => card(s, lt - at_, slot, col, size));
  const tag = (s, x, y, at_ = 0.6, size = 40, bg = 'rgba(255,255,255,0.94)', fg = INK) => L(() => { ctx.font = `${size}px ${FONT}`; pill(s, x + (ctx.measureText(s).width + size * 1.1) / 2, y, size, bg, fg, lt - at_); });
  switch (name) {
    case 'party': {
      night(); room.sofa.position.set(-4.1, 0, -1.9); room.shelf.visible = false; place(girl, 0.75, -1.9, Math.PI + 0.95, 1.0); girl.update(gt, { armLX: -1.55, armRX: -1.62, armLZ: 0.32, armRZ: -0.32, headYaw: -0.1, headDown: -0.1 }); hands();
      const p = use('phone', (HV[0].x + HV[1].x) / 2, HV[0].y + 0.12, HV[0].z - 0.08, 1.25, girl.root.rotation.y + Math.PI); p.rotation.z = Math.PI / 2;
      room.bed.position.set(2.7, 0, -0.2); L(() => { const [x, y] = projW(2.7, 1.25, -0.2); txt('？', x, y - 10 + 8 * Math.sin(gt * 3), 120 * back(clamp((lt - 1.5) / 0.4)), '#ffffff', LAV, 18); });
      cam0 = [0.4, 3.3, 9.4]; cam1 = [-0.3, 3.2, 7.6]; tgt0 = [0.1, 2.1, -1]; tgt1 = [-0.2, 2.35, -1.6]; T('跨年夜零点，它去哪了？', PINK, 0.35); break;
    }
    case 'under': {
      night({ on: 0.35 }); hemi.intensity = 1.0; sun.intensity = 0.75; room.sofa.visible = room.bed.visible = room.shelf.visible = room.plant.visible = false; bigbed.visible = true; bigbed.position.set(2.2, 0, -0.3); bigbed.scale.y = 0.8;
      const e = fw.reduce((m, f) => { const v = Math.exp(-f.age * 2.6) * Math.min(1, f.age / 0.08) * f.s; return v > m[0] ? [v, f.c] : m; }, [0, 0]); room.burstL.position.set(-1.2, 1.5, 2.4); room.burstL.color.set(FWC[e[1]]); room.burstL.intensity = 15 * e[0];
      place(dog, 2.0, 0.45, -0.32, 0.98); dog.update(gt, { ...SCARED, lie: 1, pitch: -0.2 + 0.06 * e[0], headYaw: 0.12 * Math.sin(gt * 0.9), tilt: 0.04, look: 0.8 * Math.sin(gt * 1.3) }); shiver(dog, gt, 1.2); crouch(dog); glowU.visible = true;
      cam0 = [0.3, 1.0, 7.0]; cam1 = [0.75, 0.95, 5.6]; tgt0 = [0.6, 1.2, 0]; tgt1 = [0.95, 0.98, 0]; bubble(dog.raw.headPiv, [0.75, 0.75, 0.3], '呜…', lt < b(1) ? lt - k(1) : -1); T('狗狗为什么怕烟花和打雷？', PINK, 0.4); break;
    }
    case 'grid': {
      chart(); watcher({ eyes: lt > k(3) ? 'worried' : 'normal' }); cam0 = [0, 2.8, 9.8]; cam1 = [0, 2.7, 9.3]; tgt0 = [0, 1.35, 0]; T('一半以上，明显受影响', ORANGE); tag('伯尔尼大学问卷 · 1225只狗', 80, 254, k(1), 42);
      L(() => { for (let i = 0; i < 50; i++) { const c = i % 10, r = Math.floor(i / 10), x = 140 + c * 112, y = 376 + r * 112, a = lt - 0.5 - (c + r) * 0.07; if (a < 0) continue; const od = (i * 17) % 50, q = od < 26 ? smooth((lt - k(3) + 0.3 - od * 0.055) / 0.35) : 0, kk = back(clamp(a / 0.35)) * (1 + 0.12 * Math.sin(Math.PI * q)); disc(x, y, 45, mixC('#a9d3f5', '#ffb06a', q), kk); at(x, y + 2, 0.72 * kk, () => iDog(q, gt + i)); } });
      L(() => pill('放松', 1225, 744, 36, '#a9d3f5', INK, lt - k(3))); L(() => pill('受影响', 1245, 812, 36, '#ff9a4a', '#fff', lt - k(3) - 0.2)); break;
    }
    case 'uk': {
      chart(); watcher({}); cam0 = [0, 2.8, 9.8]; cam1 = [0, 2.7, 9.3]; tgt0 = [0, 1.35, 0]; T('英国约一半的狗被烟花吓到', SKY); tag('Dogs Trust 估计', 80, 254, k(1), 42);
      L(() => { const q = back(clamp((lt - 0.4) / 0.6)); if (lt < 0.4) return; const px = (lo, la) => [400 + (lo + 2.9) * 38, 572 - (la - 54.35) * 62]; ctx.save(); ctx.translate(420, 566); ctx.scale(q, q); ctx.translate(-420, -566); for (const [st, w] of [['#ffffff', 26], ['#9fd0f5', 6]]) for (const P of [GB, NI]) { ctx.beginPath(); P.forEach(([a, c], i) => i ? ctx.lineTo(...px(a, c)) : ctx.moveTo(...px(a, c))); ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = st; ctx.lineWidth = w; ctx.stroke(); ctx.fillStyle = '#9fd0f5'; ctx.fill(); } ctx.restore();
        const s1 = back(clamp((lt - 1.0) / 0.4)), s2 = back(clamp((lt - 1.3) / 0.4)), f = smooth((lt - k(2)) / 0.4); if (s1 > 0) at(362, 420, 1.25 * s1, () => iDog(0, gt)); if (s2 > 0) at(456, 690, 1.35 * s2, () => iDog(f, gt));
        for (const [x, y, d] of [[620, 540, 0], [230, 690, 0.35]]) if (lt > k(2) + d) at(x, y, 0.95 * back(clamp((lt - k(2) - d) / 0.35)), () => iFW(gt, d * 9));
        const a = lt - k(2); if (a > 0) { const z = back(clamp(a / 0.45)); ctx.save(); ctx.translate(950, 500); ctx.scale(z, z); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 178, 0, 7); ctx.fill(); ctx.fillStyle = '#a9d3f5'; ctx.beginPath(); ctx.arc(0, 0, 162, 0, 7); ctx.fill(); ctx.fillStyle = '#ff9a4a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 162, -Math.PI / 2, -Math.PI / 2 + Math.PI * 0.98 * smooth(a / 0.8)); ctx.fill(); at(82, 6, 1.15, () => iDog(1, gt)); at(-82, 0, 1.15, () => iDog(0, gt)); ctx.restore(); pill('约一半', 950, 742, 56, ORANGE, '#fff', a - 0.3); } }); break;
    }
    case 'ear': {
      const h = smooth((lt - k(1) + 0.35) / 0.7); chart(); place(dog, lerp(2.0, 3.3, h), 0.3, lerp(-0.75, -0.6, h), lerp(1.6, 1.35, h)); const pk = 0.55 + 0.25 * Math.sin(gt * 5) * (1 - h); dog.update(gt, { sit: 1, perk: pk + 0.15, headYaw: -0.1, look: -0.9, tilt: -0.05, wag: 0.8, tongue: false, eyes: lt > k(3) && lt < k(3) + 1.0 ? 'wide' : 'normal' });
      cam0 = [0.9, 2.6, 6.2]; cam1 = [0, 2.75, 9.6]; tgt0 = [0.9, 2.05, 0]; tgt1 = [0, 1.35, 0]; move = h; T('原因一：耳朵太灵', SKY);
      L(() => { const a = 1 - h; if (lt < 0.4) return; const [x, y] = proj(dog.raw.ears[0], [0.05, -0.18, 0.1]); ctx.save(); ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const u = (gt * 0.55 + i / 6) % 1, R = lerp(980, 70, u); ctx.globalAlpha = (a * 0.95 + 0) * Math.sin(Math.PI * u) ** 0.7; ctx.strokeStyle = ['#ff7aa8', '#ffc02e', '#46a8e8', '#5fc98a', '#a67bf0', '#ff9a4a'][i]; ctx.lineWidth = 9 + 9 * (1 - u); ctx.beginPath(); ctx.arc(x - 60, y, R, Math.PI - 0.42, Math.PI + 0.42); ctx.stroke(); } ctx.restore(); ctx.globalAlpha = 1; });
      L(() => { const a = lt - k(1); if (a < 0) return; panel(80, 236, 1130, 584, a); ctx.globalAlpha = 1; const X0 = 270, W1 = 860, g1 = ease(a / 1.4), g2 = ease((lt - k(3)) / 1.6), lim = 23 / 45; at(174, 392, 1.25, () => iGirl()); rr(X0, 350, W1, 84, 42, '#efe8f6'); rr(X0, 350, Math.max(84, W1 * lim * g1), 84, 42, '#5b9be6'); pill('人：约2万多赫兹', X0 + 250, 312, 42, 'rgba(255,255,255,0)', '#2f5fc0', lt - k(2)); 
        if (lt > k(3) - 0.2) { at(174, 612, 1.35 * back(clamp((lt - k(3) + 0.2) / 0.4)), () => iDog(0, gt)); rr(X0, 570, W1, 84, 42, '#efe8f6'); const w = Math.max(84, W1 * g2); rr(X0, 570, w, 84, 42, '#ff9a4a'); if (w > W1 * lim) { ctx.save(); ctx.beginPath(); ctx.roundRect(X0, 570, w, 84, 42); ctx.clip(); ctx.fillStyle = mixC('#ffb400', '#ffd84a', 0.5 + 0.5 * Math.sin(gt * 6)); ctx.fillRect(X0 + W1 * lim, 570, W1, 84); ctx.restore(); } pill('狗：约4.5万赫兹', X0 + 250, 530, 42, 'rgba(255,255,255,0)', '#c7560f', lt - k(3)); }
        const n = lt - k(4); if (n > 0) { const x = X0 + W1 * lim; ctx.save(); ctx.setLineDash([12, 12]); line([[x, 330], [x, 690]], '#b9a6dd', 5); ctx.restore(); pill('这一段，人耳听不到', x + 215, 730, 42, ORANGE, '#fff', n); } }); break;
    }
    case 'far': {
      stageG.visible = false; meadow.g.visible = true; meadow.update(gt, 3); setSky('#26358a', '#8f86dc'); hemi.intensity = 1.25; hemi.color.set('#efeaff'); hemi.groundColor.set('#a9a08a'); sun.intensity = 2.0; sun.color.set('#ffeedd'); sun.position.set(-4, 8, 7);
      const X = -5.0, D = 2.35, per = 2.2, q = (lt + 0.9) % per, hit = Math.exp(-(((q - 1.05) / 0.35) ** 2)); place(girl, X + D, 0.4, 0.25, 0.82); girl.update(gt, { headYaw: 0.3, happy: false, armLX: -0.1, armRX: -0.1, look: 0.5 }); const pk = smooth((lt - 0.9) / 0.4); place(dog, X + D * 4, 0.4, -0.75, 1.15); dog.update(gt, { perk: pk * (0.75 + 0.2 * hit), headYaw: -0.45, look: -0.9, wag: 0.5, tongue: false, eyes: hit > 0.5 ? 'wide' : 'normal', earsBack: 0 });
      cam0 = [-0.1, 3.1, 12.6]; cam1 = [0.35, 2.9, 11.8]; tgt0 = [-0.1, 1.3, 0]; tgt1 = [0.25, 1.25, 0];
      L(() => { const [fx, fy] = projW(X, 2.5, -0.5); drawFW(ctx, fx + 30, fy, 165, q - 0.05, '#ff6fa3', 22, 'source-over'); const [gx, gy] = projW(X, 0.05, 1.1);
        for (let i = 0; i < 3; i++) { const u = (q - 0.1 - i * 0.14) / 1.3; if (u <= 0 || u > 1) continue; ctx.globalAlpha = 0.75 * (1 - u); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(fx + 30, fy + 60, 90 + u * 1420, -0.22, 0.24); ctx.stroke(); } ctx.globalAlpha = 1;
        const a = lt - k(1) + 0.3; if (a < 0) return; ctx.save(); ctx.setLineDash([26, 18]); const e = projW(X + 4 * D * ease(a / 1.1), 0.05, 1.1); line([[gx, gy], e], '#ffffff', 9); ctx.restore(); for (let i = 0; i <= 4; i++) { if (ease(a / 1.1) < i / 4 - 0.01) break; const [x, y] = projW(X + D * i, 0.05, 1.1); line([[x, y - 18], [x, y + 18]], i === 1 ? '#7fc4ff' : i === 4 ? '#ffb347' : '#ffffff', 10); }
        const [px, py] = projW(X + D, 0.05, 1.1), [dx, dy] = projW(X + 4 * D, 0.05, 1.1); pill('1倍远', px, py + 56, 44, SKY, '#fff', a); pill('约4倍远', dx - 20, dy + 56, 52, ORANGE, '#fff', a - 0.9); });
      L(() => { if (lt < b(1) - 0.1) title('同一个声音，约4倍远就能听到', lt - 0.25, ORANGE); else title('可能更多、更刺耳', lt - b(1) + 0.1, PINK); }); bubble(dog.raw.headPiv, [0.1, 1.35, 0.2], '！', lt > 0.9 && hit > 0.25 ? 1 : -1, PINK, '#fff', 58); break;
    }
    case 'where': {
      const last = fw.filter(f => f.age > 0.12).sort((a, c) => a.age - c.age)[0], prev = fw.filter(f => f.age > 0.12).sort((a, c) => a.age - c.age)[1]; const sd = f => f ? (f.x < 0.5 ? -1 : 1) : 0, yw = lerp(sd(prev), sd(last), last ? smooth((last.age - 0.12) / 0.28) : 0), jump = last ? Math.exp(-(((last.age - 0.2) / 0.1) ** 2)) : 0;
      night(); room.sofa.position.set(-4.6, 0, -2.4); room.shelf.visible = room.bed.visible = false; place(dog, 1.9, 0.6, -0.1 + 0.25 * yw, 1.45, 0.09 * jump); dog.update(gt, { ...SCARED, headYaw: 0.75 * yw, look: 0.9 * yw, pitch: -0.05, tilt: 0.06 * yw }); shiver(dog, gt, 0.7);
      L(() => { const [x, y] = proj(dog.raw.headPiv, [0, 1.15, 0.1]); for (let i = 0; i < 3; i++) { const a = lt - 0.9 - i * 0.35; if (a > 0) txt('？', x + (i - 1) * 105, y - [0, 44, 0][i] + 9 * Math.sin(gt * 3 + i), [84, 118, 84][i] * back(clamp(a / 0.4)), ['#ffe14a', '#ffffff', '#ffb9d0'][i], '#5a3f9c', 14); } });
      cam0 = [0.2, 2.9, 9.4]; cam1 = [0.3, 2.75, 8.2]; tgt0 = [0.1, 1.95, 0]; tgt1 = [0.25, 1.85, 0]; T('原因二：突然，又找不到来源', LAV); L(() => { if (lt < b(2) - 0.1) { card('兽医行为学教授 米尔斯', lt - k(3), 4, SKY); card('不知道从哪来，可能更可怕', lt - k(5), 5, PINK); } else { card('左一声，右一声', lt - b(2), 4, ORANGE); card('判断不了危险在哪', lt - k(8), 5, PINK); } }); break;
    }
    case 'storm': {
      const f = flashAt(gt), dk = smooth((lt - 0.1) / 1.1); night({ mode: 'storm', flash: f, dark: dk, on: lerp(1, 0.75, dk) }); setSky('#46506e', '#8e97ae'); hemi.color.set('#e2e8ff'); hemi.intensity = lerp(1.35, 1.0, dk) + 0.55 * f; sun.color.set('#dfe6ff'); sun.intensity = lerp(1.7, 1.2, dk); room.sofa.position.set(-4.6, 0, -2.4); room.shelf.visible = room.bed.visible = false;
      const w = gt * 1.35, v = Math.cos(w), yaw = (Math.PI / 2 - 0.3) * Math.tanh(v * 5); place(dog, 1.9 + 1.25 * Math.sin(w), 0.7, yaw, 1.25); dog.update(gt, { ...SCARED, earsBack: 0.7, tuck: 0.8, walk: 1, walkHz: 11, headYaw: (v > 0 ? -1 : 1) * 0.35 * smooth(Math.sin(gt * 0.9)), pitch: 0.12, look: 0 });
      cam0 = [0.2, 3.0, 9.6]; cam1 = [0.25, 2.85, 8.9]; tgt0 = [0.1, 1.95, 0]; tgt1 = [0.15, 1.9, 0]; T('打雷之前，它就紧张了', SKY); C('大风、闪电', 0.7, 0, SKY); C('天变暗', k(1), 1, LAV); C('气压变化', k(1) + 0.7, 2, ORANGE); break;
    }
    case 'tub': {
      const f = flashAt(gt); bath.visible = true; setSky('#8ea6cc', '#dfe8f8'); hemi.intensity = 1.2 + 0.5 * f; hemi.color.set('#eaf0ff'); hemi.groundColor.set('#b9a9c8'); sun.intensity = 1.5; sun.color.set('#fff0e0'); sun.position.set(-3, 8, 8); bath.userData.duck.rotation.z = 0.08 * Math.sin(gt * 3);
      place(dog, 1.75, -0.05, -0.35, 1.32, 0.45); dog.update(gt, { ...SCARED, earsBack: 0.8, lie: 1, pitch: -0.18, headYaw: 0.1 * Math.sin(gt * 1.1), look: 0.6 * Math.sin(gt * 0.9) }); shiver(dog, gt, 0.8); hairs.forEach((h, i) => { h.visible = true; h.rotation.z = h.userData.z + 0.1 * Math.sin(gt * 9 + i); });
      L(() => { for (let i = 0; i < 7; i++) { const u = (gt * 0.8 + i * 0.37) % 1, a = [-1.05, 1.0, -0.8, 0.85, -0.35, 0.45, 1.15][i], [x, y] = proj(dog.raw.headPiv, [a, 0.35 + (i * 3 % 5) * 0.17, 0.2]); ctx.globalAlpha = Math.sin(Math.PI * u); at(x, y - 22 * u, 0.42 + 0.2 * Math.sin(Math.PI * u), () => { ctx.save(); ctx.rotate(0.3 * Math.sin(i * 2)); iBolt('#ffffff'); ctx.restore(); at(0, 0, 0.72, () => iBolt('#5cc0ff')); }); } ctx.globalAlpha = 1; });
      L(() => { const a = lt - k(4) + 0.2; if (a < 0) return; const z = back(clamp(a / 0.45)); at(260, 590, z, () => { ctx.rotate(0.07 * Math.sin(gt * 2.4)); dot(0, 0, 128, '#ffffff'); dot(0, 0, 112, '#ffe14a'); txt('？', 4, 6, 170, LAV); }); pill('只是一种假说', 640, 590, 66, PINK, '#fff', a - 0.15); });
      cam0 = [0.2, 3.1, 8.4]; cam1 = [0.4, 2.9, 7.3]; tgt0 = [0.1, 1.75, 0]; tgt1 = [0.25, 1.7, 0]; T('为什么爱躲进浴缸？', SKY); C('猜测：和身上的静电有关', k(2), 0, SKY); break;
    }
    case 'sound': {
      const hit = [k(1) + 0.1, k(2) + 0.35, k(3) + 0.5], lp = hit.filter(h => lt > h).length, hj = lp ? lt - hit[lp - 1] : 9; chart(); watcher({ eyes: lp ? 'worried' : 'normal', earsBack: 0.33 * lp }); cam0 = [0, 2.8, 9.8]; cam1 = [0, 2.7, 9.3]; tgt0 = [0, 1.35, 0]; T('原因三：越怕越怕', RED);
      L(() => { hit.forEach((h, i) => { const x = 250 + i * 390, a = lt - h, bg = ['#ffe3c2', '#ffc98f', '#ffa95e'][i]; panel(x - 170, 244, 340, 590, lt - 0.45 - i * 0.12, a > 0 ? bg : 'rgba(255,255,255,0.75)', 34); ctx.globalAlpha = 1; if (i < 2 && a > 0.6) line([[x + 176, 540], [x + 208, 540], [x + 196, 526], [x + 208, 540], [x + 196, 554]], ORANGE, 9);
          if (a > 0) { const z = back(clamp(a / 0.35)); at(x, 346, 1.25 * z * (1 + 0.05 * Math.sin(gt * 8)), () => iFW(gt, i)); for (let j = 0; j < 2; j++) { const u = clamp((a - j * 0.12) / 0.6); if (u < 1) { ctx.globalAlpha = 1 - u; ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, 346, 60 + 120 * u, 0, 7); ctx.stroke(); } } ctx.globalAlpha = 1; }
          const s = [2.35, 1.95, 1.5][i], jp = a > 0 && a < 0.5 ? Math.sin(Math.PI * a / 0.5) * 60 : 0; if (lt > 0.6 + i * 0.12) at(x, 800 - 52 * s * (a > 0 ? 1 : 1) - jp, s * back(clamp((lt - 0.6 - i * 0.12) / 0.4)), () => iDog(a > 0.25 ? 1 : 0, gt, 0.5 + i * 0.7));
          pill(['第一次', '第二次', '第三次'][i], x, 466, 42, a > 0 ? '#ffffff' : 'rgba(255,255,255,0.9)', a > 0 ? RED : INK, lt - 0.6 - i * 0.12); }); }); break;
    }
    case 'link': {
      chart(); watcher({ eyes: 'worried' }); cam0 = [0, 2.8, 9.8]; cam1 = [0, 2.7, 9.3]; tgt0 = [0, 1.35, 0]; T('怕烟花，也常怕打雷和枪声', LAV);
      L(() => { const P = [[230, 370, '#e6dcfb', () => iFW(gt), k(1) - 0.2, '烟花'], [620, 370, '#d3e6fb', () => iBolt('#ffb400'), k(2) + 0.2, '打雷'], [1010, 370, '#ffe3d6', iTarget, k(2) + 0.75, '枪声']]; P.forEach(([x, y, , , t0], i) => { if (i && lt > t0 - 0.25) line([[P[i - 1][0] + 118, y], [lerp(P[i - 1][0] + 118, x - 118, ease((lt - t0 + 0.25) / 0.35)), y]], LAV, 14); }); P.forEach(([x, y, c, fn, t0, s], i) => { const a = lt - t0; if (a < 0) return; const z = back(clamp(a / 0.4)); disc(x, y, 98, c, z); at(x, y - 4 + 4 * Math.sin(gt * 3 + i), 1.35 * z, fn); pill(s, x, y + 132, 44, LAV, '#fff', a - 0.1); });
        const a = lt - k(3) + 0.1; if (a > 0) { panel(80, 566, 1090, 282, a); ctx.globalAlpha = 1; for (let i = 0; i < 4; i++) { const q = i === 0 ? smooth((a - 0.5) / 0.4) : 0, x = 170 + i * 118; disc(x, 756, 48, mixC('#a9d3f5', '#ff9a4a', q), back(clamp((a - i * 0.07) / 0.35))); at(x, 757, 0.76, () => iDog(q, gt)); } txt('四分之一多', 122, 638, 68, RED, null, 0, 'left'); const u = ease((lt - k(4) + 0.1) / 1.3), A = [670, 800], E = [1080, 636]; if (lt > k(4) - 0.1) { ctx.strokeStyle = ORANGE; ctx.lineWidth = 20; ctx.lineCap = 'round'; ctx.beginPath(); let e = A, p = A; for (let i = 0; i <= 30 * u; i++) { const v = i / 30; p = e; e = [lerp(A[0], E[0], v), lerp(A[1], E[1], v ** 1.7)]; i ? ctx.lineTo(...e) : ctx.moveTo(...e); } ctx.stroke(); const an = Math.atan2(e[1] - p[1], e[0] - p[0]); ctx.save(); ctx.translate(...e); ctx.rotate(an); ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(-12, -34); ctx.lineTo(-12, 34); ctx.fill(); ctx.restore(); pill('越来越怕', 780, 640, 52, ORANGE, '#fff', lt - k(4) - 0.2); } } }); break;
    }
    case 'walk': case 'tag': {
      const cl = name === 'tag', wk = cl ? 0 : 1; meadow.g.visible = true; meadow.update(gt, cl ? -20 : -(lt * 2.1 + 8)); setSky('#ff9f7a', '#ffe3b0'); hemi.intensity = 1.55; hemi.color.set('#ffe9d2'); hemi.groundColor.set('#c9a070'); sun.intensity = 2.6; sun.color.set('#ffc98a'); sun.position.set(-7, 6, 6); bigTag.visible = true; bigTag.rotation.z = 0.22 * Math.sin(gt * 4.5); dog.root.updateMatrixWorld(true);
      if (!cl) { place(girl, -0.75, 0.05, RIGHT - 0.45, 1.0); girl.update(gt, { walk: 1, armRX: 0.25 * Math.sin(gt * 7), armLX: -0.75, armLZ: 0.05, headYaw: -0.25, happy: true, headDown: 0.08 }); place(dog, 2.1, 0.5, RIGHT - 0.5, 1.2); dog.update(gt, { walk: 1, wag: 1.8, headYaw: -0.3, look: -0.3, tilt: 0.05, tongue: true, eyes: 'happy' }); hands(); dog.root.updateMatrixWorld(true);
        const a = HV[0].clone(), e = dog.raw.collar(); e.y += 0.02; const m = a.clone().lerp(e, 0.5); m.y -= 0.22 + 0.05 * Math.sin(gt * 7); leash.visible = true; leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, e]), 24, 0.032, 8);
        cam0 = [0.0, 2.7, 9.6]; cam1 = [0.2, 2.5, 8.8]; tgt0 = [0.1, 1.75, 0]; T('跨年夜前，这样准备', MINT); C('天黑前遛完狗', k(1), 0, ORANGE, 54); C('出门牵好绳', k(2), 1, PINK, 54); }
      else { place(dog, 1.15, 0.4, -0.22, 1.5); dog.update(gt, { sit: 0.6, headYaw: -0.12, look: -0.6, pitch: -0.12, tilt: 0.08, wag: 1.6, tongue: false, eyes: 'normal' }); cam0 = [0.0, 1.9, 7.4]; cam1 = [0.42, 1.75, 4.9]; tgt0 = [0.1, 1.75, 0.3]; tgt1 = [0.35, 1.6, 0.4]; move = smooth(lt / 1.3); T('挂上狗牌', MINT); C('写上你的电话', 0.7, 0, SKY, 54); C('受惊乱跑最危险', k(1), 1, RED, 54);
        L(() => { const [x, y] = proj(bigTag, [0, -0.17, 0]), a = ease((lt - 1.1) / 0.4); if (a <= 0) return; ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, y, 96 + 5 * Math.sin(gt * 5), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }); }
      break;
    }
    case 'prep': {
      const cl = smooth((lt - 0.45) / 1.5), tv = smooth((lt - k(1) - 0.35) / 0.25), go = smooth((lt - k(1) + 0.35) / 0.7); night({ close: cl }); hemi.intensity = 1.2; room.sofa.visible = room.bed.visible = false; TVG.visible = true; TVG.position.set(2.35, 0, -3.05); drawTV(gt, tv); room.lamp.position.set(4.75, 0, -2.7); room.plant.visible = false;
      const gx = lerp(-1.6, 0.0, go), y = lerp(Math.PI, 0.95, go); place(girl, gx, lerp(-2.7, -1.3, go), y, 1.0); const sp = 1 - cl; girl.update(gt, { walk: go > 0.02 && go < 0.98 ? 1 : 0, armLX: lerp(-1.7, 0, go), armRX: lerp(-1.7, lerp(-1.35, -1.35, tv), go), armLZ: lerp(-0.75 * sp - 0.05, -0.1, go), armRZ: lerp(0.75 * sp + 0.05, 0.1, go), headYaw: 0.1 * go, happy: tv > 0.5 }); hands(); if (go > 0.6) use('remote', HV[1].x, HV[1].y + 0.05, HV[1].z + 0.08, 1.1, y);
      place(dog, 3.0, 0.9, lerp(-0.5, -0.25, go), 1.15); dog.update(gt, { sit: 1, headYaw: -0.5 + 0.2 * go, look: -0.7, wag: 0.9, tongue: false, tilt: 0.12 * Math.sin(gt * 1.4) });
      L(() => { if (tv < 0.5) return; const [x, y_] = projW(2.35, 2.2, -2.9); for (let i = 0; i < 4; i++) { const u = (gt * 0.42 + i / 4) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt(i % 2 ? '♪' : '♫', x - 150 + i * 100 + 16 * Math.sin(gt * 2 + i), y_ - 130 * u, 74, ['#ffe14a', '#ff9ec0', '#9fe0ff', '#b8f0c8'][i], '#5a3f9c', 9); } ctx.globalAlpha = 1; });
      cam0 = [-0.1, 3.1, 9.4]; cam1 = [0.15, 3.0, 8.7]; tgt0 = [-0.1, 1.95, -0.6]; tgt1 = [0.1, 1.9, -0.6]; T('挡住光，盖住声', MINT); C('关窗、拉窗帘', 0.5, 0, LAV, 54); C('开电视或轻音乐', k(1), 1, SKY, 54); break;
    }
    case 'nest': {
      night({ close: 1 }); room.sofa.position.set(-2.3, 0, -2.4); room.bed.visible = false; room.plant.visible = false; room.lamp.position.set(4.9, 0, -2.8); tent.visible = true; tent.position.set(2.1, 0, -0.3); tent.rotation.y = -0.22; const pop1 = back(clamp((lt - k(1) + 0.55) / 0.5)); tent.scale.setScalar(Math.max(0.01, pop1)); tent.userData.lights.forEach((o, i) => { o.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(gt * 3 + i); });
      const drop = (id, at_, x, y, z, s, ry) => { const a = lt - at_; if (a > 0) use(id, x, y + 2.6 * (1 - ease(a / 0.35)) + 0.15 * Math.abs(Math.sin(a * 8)) * Math.exp(-a * 5), z, s, ry); }; drop('ball', k(2) + 0.35, 0.72, 0.24, 1.35, 1.1, 0); drop('toyBone', k(2) + 0.7, 3.25, 0.13, 1.5, 1.1, 0.6); if (FX.toyBone.visible) FX.toyBone.rotation.x = Math.PI / 2;
      const go = smooth((lt - k(3) - 0.1) / 1.3); place(dog, lerp(-0.6, 2.08, go), lerp(1.1, 0.25, go), lerp(0.75 + 0.8 * smooth(go * 5), lt > k(3) + 1.1 ? -0.3 : 1.55, smooth((lt - k(3) - 0.9) / 0.6)), 1.05, 0.28 * smooth((go - 0.55) / 0.2)); dog.update(gt, { walk: go > 0.02 && go < 0.97 ? 1 : 0, sit: go < 0.02 ? 1 : 0, lie: smooth((lt - k(3) - 1.45) / 0.4), headYaw: go < 0.02 ? 0.3 : 0, wag: 1.4, tongue: false, eyes: go > 0.97 ? 'happy' : 'normal', pitch: go > 0.97 ? -0.2 : 0 }); 
      cam0 = [0.1, 3.0, 9.4]; cam1 = [0.35, 2.7, 8.0]; tgt0 = [0.1, 1.45, 0]; tgt1 = [0.45, 1.15, 0]; T('给它一个安全小窝', PINK); C('毯子 + 玩具', k(2), 0, LAV, 54); C('门别关死，想进就进', k(3), 1, MINT, 54); break;
    }
    case 'hide': {
      night({ close: 0.93 }); room.burstL.intensity *= 2; room.sofa.position.set(-2.6, 0, -2.5); room.bed.visible = room.plant.visible = false; room.lamp.position.set(4.9, 0, -2.8); tent.visible = true; tent.position.set(2.6, 0, -0.5); tent.rotation.y = -0.22; tent.scale.setScalar(1); tent.userData.lights.forEach((o, i) => { o.material.emissiveIntensity = 0.6; });
      const go = smooth((lt - b(1) + 0.55) / 1.25), hug = smooth((lt - k(5) + 0.1) / 0.45); place(girl, -0.6, 0.55, 0.95, 1.0); girl.update(gt, { armLX: lerp(-0.45, -1.35, hug), armRX: lerp(-0.45, -1.35, hug), armLZ: lerp(0.15, 0.25, hug), armRZ: lerp(-0.15, -0.25, hug), headDown: 0.14, headYaw: lerp(0.15, 0.1, hug), tilt: 0.1 * hug, happy: hug > 0.4 }); kneel(1);
      place(dog, lerp(2.56, 0.45, go), lerp(0.1, 0.87, go), lerp(-0.45, LEFT + 0.35, smooth(go * 1.6)), lerp(1.05, 1.15, go), 0.28 * (1 - smooth((go - 0.3) / 0.3))); dog.update(gt, { ...SCARED, tuck: 1 - hug, earsBack: 1 - 0.9 * hug, eyes: hug > 0.5 ? 'happy' : 'worried', lie: 1 - smooth((lt - b(1) + 0.75) / 0.4), walk: go > 0.02 && go < 0.98 ? 1 : 0, walkHz: 7, sit: 0.75 * hug, headYaw: lerp(-0.25, 0.5, go), pitch: lerp(-0.1, -0.2, go), look: -0.6, wag: 1.2, wagAmp: hug }); shiver(dog, gt, 0.9 * (1 - hug)); heartsAt(0.1, 2.0, 1.2, lt - k(5) - 0.3, 10, 1.1);
      cam0 = [0.5, 2.9, 9.0]; cam1 = [0.1, 2.5, 7.4]; tgt0 = [0.5, 1.6, 0]; tgt1 = [-0.05, 1.45, 0]; move = smooth((lt - b(1) + 0.6) / 1.6); L(() => { if (lt < b(1) - 0.1) title('陪着它，想躲就让它躲', lt - 0.25, MINT); else title('来找你，就抱抱它', lt - b(1) + 0.1, PINK); }); C('尽量别让它独自在家', k(1), 0, SKY, 50); L(() => { if (lt < b(1)) card('别硬拉出来', lt - k(3), 1, RED, 50); }); break;
    }
    case 'chew': {
      night({ close: 1, fw: [] }); room.sofa.position.set(-0.5, 0, -1.7); room.bed.visible = false; const calm = Math.sin(gt * 1.6); place(girl, -0.75, -1.35, 0.32, 1.0); girl.update(gt, { sitFloor: 1, armLX: -0.5, armRX: lerp(-0.5, -0.5, 0), armLZ: 0.18, armRZ: -0.18, headDown: 0.12 + 0.02 * calm, headYaw: 0.25, happy: lt > b(1), look: 0.8 }); girl.root.position.y = -0.36 + 0.012 * calm; gLegs.forEach((l, i) => { l.rotation.x = -1.32 + 0.05 * Math.sin(gt * 2 + i); });
      const has = smooth((lt - b(1) + 0.1) / 0.4), ch = has * Math.sin(gt * 9); place(dog, 2.1, 0.5, -0.42, 1.3); dog.update(gt, { lie: 1, pitch: lerp(-0.1, 0.16, has) + 0.05 * ch, tilt: lerp(0.05, 0.14 * Math.sin(gt * 2.2), has), headYaw: lerp(-0.35, 0.02, has), look: lerp(-0.7, 0, has), eyes: has > 0.5 ? 'happy' : 'normal', wag: 0.7, wagAmp: 2.5, tongue: false, earsBack: 0 }); dog.raw.muzzle.position.y = 0.12 + 0.012 * ch;
      if (has > 0.01) { dog.root.updateMatrixWorld(true); v3.set(0, 0.13, 1.02).applyMatrix4(dog.root.matrixWorld); const o = use('bone', v3.x, v3.y + 1.4 * (1 - has) + 0.03 * ch, v3.z, 1.35, -0.42); o.rotation.z = Math.PI / 2 + 0.1 * ch; }
      cam0 = [0.2, 2.7, 8.4]; cam1 = [0.3, 2.45, 7.2]; tgt0 = [0.1, 1.25, 0]; tgt1 = [0.25, 0.95, 0]; L(() => { if (lt < b(1) - 0.1) { title('安慰，不会让它更怕', lt - 0.25, PINK); card('害怕是情绪', lt - k(2), 0, SKY, 54); card('不是奖励出来的', lt - k(3), 1, LAV, 54); } else { title('别骂，别罚', lt - b(1) + 0.1, RED); card('给一根耐咬零食', lt - k(4) - 0.2, 0, ORANGE, 54); card('你也保持平静', lt - k(6), 1, MINT, 54); } }); break;
    }
    case 'practice': {
      room.g.visible = true; room.update(gt, 0.15, { mode: 'day' }); setSky('#79b6f0', '#e6f5ff'); hemi.intensity = 1.6; hemi.color.set('#fffaf0'); sun.intensity = 2.5; sun.color.set('#fff3d8'); sun.position.set(-4, 9, 7); room.bed.visible = false; room.sofa.position.set(-2.4, 0, -2.5);
      use('coffee', -0.95, 0, 0.35, 1.0); const ph = use('phone', -1.15, 1.03, 0.5, 1.7, 0.1); ph.rotation.x = -0.5; use('bowl', -0.35, 0.78, 0.3, 1);
      const lv = 1 + smooth((lt - k(3)) / 0.3) + smooth((lt - k(3) - 0.8) / 0.3), eat = lt > k(2) - 0.2, cyc = ((lt - k(2) + 0.2) * 0.75) % 1, give = eat ? Math.sin(Math.PI * clamp(cyc / 0.6)) ** 0.8 : 0; place(girl, 0.75, -0.25, 0.75, 1.0); girl.update(gt, { armLX: -0.3, armRX: lerp(-0.7, -1.5, give), armRZ: 0.0, armLZ: 0, headDown: 0.12, headYaw: 0.05, happy: true }); kneel(1); hands();
      place(dog, 2.45, 0.75, -0.75, 1.2); dog.update(gt, { sit: 1, headYaw: -0.3, pitch: -0.08 + 0.1 * (eat && cyc > 0.55 ? Math.sin(gt * 16) : 0), look: -0.6, eyes: eat && cyc > 0.5 ? 'happy' : 'normal', wag: 1.7, tongue: eat && cyc < 0.45, tilt: 0.06, perk: 0.25 }); if (eat && cyc < 0.55) use('treat', HV[1].x + 0.06, HV[1].y - 0.02, HV[1].z + 0.12, 1.2);
      L(() => { const [x, y] = proj(FX.phone, [0, 0.2, 0.05]); for (let i = 0; i < Math.round(lv); i++) { const u = (gt * 0.8 + i * 0.33) % 1; ctx.globalAlpha = 1 - u; ctx.strokeStyle = PINK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, 34 + 20 * i + 40 * u, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke(); } ctx.globalAlpha = 1; drawFW(ctx, x, y - 6, 38, (gt * 0.7) % 1.4, '#ff8fb8', 10);
        const a = lt - 0.6; if (a < 0) return; panel(80, 244, 560, 170, a); ctx.globalAlpha = 1; at(150, 330, 1, () => { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-34, -14); ctx.lineTo(-14, -14); ctx.lineTo(8, -34); ctx.lineTo(8, 34); ctx.lineTo(-14, 14); ctx.lineTo(-34, 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(8, 0, 24, -0.7, 0.7); ctx.stroke(); }); for (let i = 0; i < 8; i++) { const q = clamp(lv - i), hh = 34 + i * 11; rr(220 + i * 49, 382 - hh, 34, hh, 9, '#e6dff0'); if (q > 0) { ctx.globalAlpha = q; rr(220 + i * 49, 382 - hh, 34, hh, 9, ['#5fc98a', '#8fd05a', '#ffc02e'][Math.min(i, 2)]); ctx.globalAlpha = 1; } } });
      cam0 = [0.2, 2.9, 9.2]; cam1 = [0.35, 2.7, 8.2]; tgt0 = [0.1, 1.5, 0]; tgt1 = [0.25, 1.35, 0]; T('小音量 + 零食，一点点调大', MINT); L(() => card('还没开始怕时练，最好', lt - k(4), 2, ORANGE, 50)); break;
    }
    case 'vet': {
      const s2 = lt > b(1) - 0.1; chart(); watcher({ eyes: lt < k(4) || s2 ? 'worried' : 'normal', wag: 0.4 }); cam0 = [0, 2.8, 9.8]; cam1 = [0, 2.7, 9.3]; tgt0 = [0, 1.35, 0]; L(() => { if (!s2) title('严重就看兽医', lt - 0.25, RED); else title('别自己喂人吃的药', lt - b(1) + 0.1, RED); });
      L(() => { const V = [[240, '#ffe0c4', () => iDog(1, gt, 2), 0.35, '抖个不停'], [620, '#ffd9df', iBandaid, k(1), '乱撞、受伤'], [1000, '#e6dcfb', () => iCal(gt), k(2) + 0.1, '几天缓不过来']]; V.forEach(([x, c, fn, t0, s], i) => { const a = lt - t0; if (a < 0) return; const z = back(clamp(a / 0.4)); disc(x, 372, 112, c, z); at(x, 372, 1.5 * z, fn); pill(s, x, 520, 46, '#ffffff', RED, a - 0.1); });
        const a = lt - k(4) + 0.1; if (a > 0) { const u = ease(a / 0.5); V.forEach(([x]) => line([[x, 566], [x, lerp(566, 610, u)]], '#ffffff', 16)); line([[lerp(620, 240, u), 610], [lerp(620, 1000, u), 610]], '#ffffff', 16); V.forEach(([x]) => line([[x, 566], [x, lerp(566, 610, u)]], ORANGE, 9)); line([[lerp(620, 240, u), 610], [lerp(620, 1000, u), 610]], ORANGE, 9); const z = back(clamp((a - 0.35) / 0.45)); if (z > 0) { at(620, 760 + 3 * Math.sin(gt * 3), 1.65 * z, iHospital); pill('带它看兽医', 930, 760, 58, MINT, '#fff', a - 0.6); } } }); if (s2) L(() => { const a = lt - k(6); if (a < 0) return; pill('用药听兽医的', 270, 760, 50, SKY, '#fff', a); }); break;
    }
    case 'end': {
      night({ close: 0.36, on: 0.9 }); room.bed.visible = false; room.sofa.position.set(-0.4, 0, -2.2); const yaw_ = lt - 0.7, y = Math.sin(Math.PI * clamp(yaw_ / 1.7)), sl = smooth((lt - 2.5) / 0.6); place(girl, -1.15, -1.95, 0.22, 1.0); girl.update(gt, { sitFloor: 1, armLX: -0.45, armRX: -0.75, armLZ: 0.15, armRZ: 0.5, headDown: 0.08, headYaw: 0.35, tilt: -0.16, happy: true }); girl.root.position.y = -0.34; gLegs.forEach((l, i) => { l.rotation.x = -1.32 + 0.04 * Math.sin(gt * 2 + i); });
      place(dog, 0.4, -1.75, -0.2, 1.05, 0.86); dog.update(gt, { lie: 1, pitch: -0.15 - 0.3 * y + 0.12 * sl, headYaw: -0.12, tilt: lerp(0.05, 0.22, sl), eyes: y > 0.25 ? 'squint' : sl > 0.3 ? 'sleep' : 'normal', tongue: false, wag: 0.4, earsBack: 0.4 * y }); if (y > 0.05) { mouth.visible = true; mouth.scale.set(1, 0.2 + 1.3 * y, 1); dog.raw.muzzle.position.y = 0.12 + 0.03 * y; } if (sl > 0.8) zzz(dog.raw.headPiv, [0.3, 0.8, 0.2], gt, 0.8); heartsAt(-0.4, 2.7, -1.2, lt - b(1), 8, 1.2);
      cam0 = [0.1, 2.6, 5.2]; cam1 = [0.2, 3.1, 9.2]; tgt0 = [-0.45, 1.95, -1.8]; tgt1 = [-0.3, 2.15, -1.6]; move = smooth((lt - 0.8) / (dur - 2.6)); L(() => { if (lt < b(1) - 0.1) title('今年跨年，也替它想一想', lt - 0.3, PINK); else title('关注我，一起读懂狗狗', lt - b(1) + 0.1, PINK); }); break;
    }
    case 'cover': case 'cover34': {
      const F = [{ x: 0.3, y: 0.4, c: 0, s: 1.35, age: 0.42 }, { x: 0.74, y: 0.3, c: 1, s: 1.3, age: 0.5 }, { x: 0.53, y: 0.62, c: 2, s: 0.85, age: 0.35 }], v = name === 'cover34'; night({ fw: F }); room.sofa.position.set(v ? -4.9 : 4.7, 0, -0.9); room.bed.visible = room.shelf.visible = room.plant.visible = false; room.lamp.visible = room.pics.visible = false; room.win.position.x = v ? 0 : 1.7; room.win.scale.setScalar(v ? 1.15 : 1.2);
      place(dog, v ? 0.1 : 2.1, 0.9, v ? -0.1 : -0.3, v ? 1.75 : 1.85); dog.update(gt, { ...SCARED, lie: 1, pitch: -0.18, headYaw: -0.05, tilt: 0.05, look: -0.4 }); crouch(dog, 0.7); if (v) { cam0 = [0.1, 2.21, 13.25]; tgt0 = [0.1, 2.06, 0]; } else { cam0 = [0.3, 2.6, 8.6]; tgt0 = [0.3, 2.0, 0]; }
      if (!v) L(() => { txt('狗狗为什么', 80, 330, 170, '#ffe14a', '#4d2238', 42, 'left'); txt('怕烟花？', 80, 540, 210, '#ffffff', '#e0447c', 48, 'left'); }); break;
    }
  }
  if (!name.startsWith('cover')) { room.lamp.visible = true; }
  if (name !== 'prep') TVG.visible = false; if (name !== 'tub') hairs.forEach(h => h.visible = false); glowU.visible = name === 'under';
  camera.updateProjectionMatrix();
  return { camPos: cam1 ? mix3(cam0, cam1, move) : cam0, camTgt: tgt1 ? mix3(tgt0, tgt1, move) : tgt0 };
}
function shoot(name, lt, dur, gt, sh, i) {
  labels = []; const r = setup(name, lt, dur, gt, sh.beats, sh.caps); const pos = new THREE.Vector3(...r.camPos), tg = new THREE.Vector3(...r.camTgt);
  pos.lerp(tg, 0.07 * (back(clamp(lt / 0.55)) - 1));   // 切镜头时轻轻冲一下再回弹
  const amp = pos.distanceTo(tg) * 0.004; pos.x += amp * Math.sin(gt * 0.7 + i); pos.y += amp * 0.6 * Math.sin(gt * 0.9 + i * 2);
  camera.position.copy(pos); camera.lookAt(tg); camera.updateMatrixWorld(); sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; composer.render();
}
function drawShot(i, gt, sh = SHOTS[i], lt = gt - sh.t0) { shoot(sh.name, lt, sh.t1 - sh.t0, gt, sh, i); ctx.drawImage(renderer.domElement, 0, 0); labels.forEach(f => f()); }
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const lt = gt - SHOTS[i].t0; drawShot(i, gt); if (i && lt < 0.2) { ctx.fillStyle = `rgba(255,250,240,${0.35 * (1 - lt / 0.2)})`; ctx.fillRect(0, 0, W, H); }
  txt('动画演绎，仅供科普参考', W - 30, 36, 26, 'rgba(255,255,255,0.95)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (gt > TL.dur - 1.0) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 1.0) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = (v34) => {
  const S = { name: v34 ? 'cover34' : 'cover', t0: 0, t1: 6, beats: [0], caps: [0] };
  if (!v34) { drawShot(0, 3.03, S); return out.toDataURL('image/jpeg', 0.96); }
  const w = 1080, h = 1440; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; out.width = w; out.height = h; drawShot(0, 3.03, S);   // 3:4 封面: 标题和整张狗脸都在中间 (x 237–843, y 375–1070) 里, 比 4:3 横版裁切框 (y 315–1125) 上下各多留约 55px, 手机上稍微放大或拖偏也不会切到
  const bold = (t, x, y, fs, c, o, lw) => { txt(t, x, y, fs, c, o, lw); txt(t, x, y, fs, c, c, 6); };
  bold('狗狗为什么', w / 2, 444, 102, '#ffe14a', '#4d2238', 30); bold('怕烟花？', w / 2 + 12, 570, 126, '#ffffff', '#e0447c', 32); return out.toDataURL('image/jpeg', 0.96);
};
window.READY = true;
