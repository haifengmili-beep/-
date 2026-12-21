// 《为什么孩子最恨的永远是母亲》 竖屏 3D 短片 (正常比例的人物). window.renderAt(t) 决定性渲染一帧.
// 镜头和口播按文档分镜; 口播时间来自 timeline.json (make_vo.py 按配音长度排的).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, rng, canvasTex, makeSparkles, heartTex } from './util.js';
import { makeHuman, mixFace, walkPose, mixPose, POSE } from './human.js';
import { CAST } from './cast.js';
import { POSES } from './poses.js';
import { buildHome, buildSchool, buildDorm, buildStage, makeProps, makeBaby, FONT } from './sets.js';

const W = 1080, H = 1920, PI = Math.PI;
await document.fonts.load(`80px ${FONT}`, '妈');
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.scenes.map(s => ({ ...s }));
SHOTS.push({ n: 'end', d: TL.end, caps: [] });
const STARTS = []; { let a = 0; for (const s of SHOTS) { STARTS.push(a); a += s.d; } }
const INK = '#3d2140';

// ------------------------------------------------------------------ renderer
const SS = +(new URLSearchParams(location.search).get('ss') || 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 400);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.003, maxblur: 0.008 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.22, 0.5, 0.88); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWarm: { value: 0 }, uVig: { value: 0.3 }, uLift: { value: 0 }, uSepia: { value: 0 }, uSat: { value: 1 }, uExpo: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uWarm, uVig, uLift, uSepia, uSat, uExpo; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * uExpo;
      c *= mix(vec3(1.0), uWarm > 0.0 ? vec3(1.07,1.0,0.9) : vec3(0.88,0.95,1.12), abs(uWarm));
      float l = dot(c, vec3(0.3,0.59,0.11));
      c = mix(vec3(l), c, uSat);
      c = mix(c, vec3(l)*vec3(1.18,1.0,0.76) + vec3(0.05,0.03,0.0), uSepia);
      c = c + uLift*(1.0-c);
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*(0.008 + 0.03*uSepia);
      c *= mix(1.0, smoothstep(1.05,0.3,length((vUv-0.5)*vec2(1.0,1.25))), uVig);
      gl_FragColor = vec4(c,1.0); }`,
});
composer.addPass(grade);
const G = grade.uniforms;
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff4ee', '#c9a6a0', 1.4); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
const P = () => { const l = new THREE.PointLight('#ffffff', 0, 7, 2); scene.add(l); return l; };
const L1 = P(), L2 = P(), L3 = P(), L4 = P();
const lights = [L1, L2, L3, L4];
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#9ccaf2') }, bot: { value: new THREE.Color('#f4dfe8') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.5, vP.y)), 1.0); }` }));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 场景 + 人物
const HM = buildHome(scene), SC = buildSchool(scene), DM = buildDorm(scene), ST = buildStage(scene);
const PR = makeProps(scene), BABY = makeBaby(scene);
const SX = 40, DZ = 40, STX = -40;   // 教室 / 宿舍 / 台子的原点偏移
const H_ = {};
for (const [k, s] of Object.entries(CAST)) { H_[k] = makeHuman(s); scene.add(H_[k].root); }
const ex = [['stuA', { scale: 0.97, head: 1.04, hairStyle: 'boy', hair: '#1f1612', topKind: 'track', top: '#2f5fb8', accent: '#ffffff', pants: '#2f5fb8', stripe: '#ffffff', seed: 41 }],
  ['stuB', { scale: 0.94, female: true, head: 1.04, hairStyle: 'bob', hair: '#2a1a16', topKind: 'track', top: '#2f5fb8', accent: '#ffffff', pants: '#2f5fb8', stripe: '#ffffff', seed: 43 }],
  ['stuC', { scale: 0.98, head: 1.04, hairStyle: 'short', hair: '#241a17', glasses: true, topKind: 'track', top: '#2f5fb8', accent: '#ffffff', pants: '#2f5fb8', stripe: '#ffffff', seed: 47 }]];
for (const [k, s] of ex) { H_[k] = makeHuman(s); scene.add(H_[k].root); }
const { boy, mom, ymom, courier, classmate, teacher, dad, oldboy, adult } = H_;
const PEOPLE = Object.values(H_);
const motes = makeSparkles(60, [10, 5, 10], '#fff1d6', 0.45, 7, 0.06); scene.add(motes);
const rain = makeSparkles(260, [8, 8, 6], '#bcd6ff', 0.5, 13, -2.2); scene.add(rain);
const steam = makeSparkles(36, [0.35, 0.9, 0.35], '#ffffff', 0.9, 21, 0.3); scene.add(steam);
const burst = makeSparkles(90, [1.4, 1.4, 1.4], '#ff6f8a', 1.4, 5, 0); scene.add(burst);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.75, 48), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.0, depthWrite: false })); glowRing.rotation.x = -PI / 2; scene.add(glowRing);
const sparkM = new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#ffd23f'; g.strokeStyle = '#e0563a'; g.lineWidth = 6; g.beginPath(); g.moveTo(70, 6); g.lineTo(30, 70); g.lineTo(62, 70); g.lineTo(46, 122); g.lineTo(100, 50); g.lineTo(66, 50); g.lineTo(84, 6); g.closePath(); g.fill(); g.stroke(); }), transparent: true, depthWrite: false });
const sparks = [0, 1].map(() => { const s = new THREE.Sprite(sparkM); scene.add(s); return s; });

// 窗外贴图
function drawWindow(tex, mode, t) {
  const g = tex.userData.g, w = 512, h = 512, r = rng(4);
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (mode === 'day') { gr.addColorStop(0, '#7fc0f2'); gr.addColorStop(1, '#dff1fc'); }
  else if (mode === 'eve') { gr.addColorStop(0, '#6c6cb4'); gr.addColorStop(0.6, '#f0a0a8'); gr.addColorStop(1, '#ffd2a0'); }
  else { gr.addColorStop(0, '#141a3e'); gr.addColorStop(1, '#3c3a78'); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'day') { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 3; i++) { const x = (90 + i * 170 + t * 8) % 600 - 40; for (const [dx, dy, rr] of [[0, 0, 30], [30, -12, 36], [64, 0, 28]]) { g.beginPath(); g.arc(x + dx, 110 + i * 40 + dy, rr, 0, 7); g.fill(); } } }
  if (mode === 'night' || mode === 'rain') { for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,230,${0.3 + 0.6 * Math.abs(Math.sin(t * 1.3 + i))})`; g.fillRect(r() * w, r() * 200, 3, 3); } g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(400, 90, 30, 0, 7); g.fill(); g.fillStyle = '#141a3e'; g.beginPath(); g.arc(388, 80, 27, 0, 7); g.fill(); }
  const cols = mode === 'day' ? ['#f39cb4', '#9cbcf0', '#f6cf78', '#bba3ea'] : mode === 'eve' ? ['#8a6a9e', '#6a6aa0', '#9a6a8a', '#7a6aa0'] : ['#2c2c5a', '#36306a', '#28365e', '#3a2c5a'];
  for (let x = 0; x < w; x += 52) { const bh = 120 + r() * 220; g.fillStyle = cols[(x / 52) % 4 | 0]; g.fillRect(x, h - bh, 48, bh);
    for (let wy = h - bh + 16; wy < h - 10; wy += 28) for (let wx = x + 6; wx < x + 42; wx += 14) { const on = r() < 0.5; g.fillStyle = mode === 'day' ? 'rgba(255,255,255,0.75)' : on ? (r() < 0.6 ? '#ffd98a' : '#ffb7c9') : 'rgba(10,10,30,0.6)'; g.fillRect(wx, wy, 8, 13); } }
  if (mode === 'rain') { g.strokeStyle = 'rgba(200,220,255,0.55)'; g.lineWidth = 2; const rr = rng(9); for (let i = 0; i < 80; i++) { const x = rr() * w, y = (rr() * h + t * 600) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 24); g.stroke(); } }
  tex.needsUpdate = true;
}
function drawTV(t, mode) {
  const g = HM.tvTex.userData.g, w = 512, h = 288;
  if (mode === 'game') {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5ec8ff'); gr.addColorStop(1, '#b6f0ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5fc26a'; g.fillRect(0, 220, w, 68); for (let i = 0; i < 6; i++) { const x = ((i * 120 - t * 160) % 720 + 720) % 720 - 100; g.fillStyle = '#f2b24c'; g.fillRect(x, 160, 60, 60); g.fillStyle = '#c97a2a'; g.fillRect(x, 160, 60, 10); }
    const jy = 190 - Math.abs(Math.sin(t * 5)) * 60; g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(160, jy, 22, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(168, jy - 5, 6, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = `bold 34px ${FONT}`; g.textAlign = 'left'; g.fillText('★ ' + (1200 + Math.floor(t * 37)), 20, 40);
  } else { g.fillStyle = '#101218'; g.fillRect(0, 0, w, h); }
  HM.tvTex.needsUpdate = true;
}
function drawPhone(state, t) {   // 'mama' 通讯录 / 'game' / 'chat'
  const g = PR.phoneTex.userData.g, w = 150, h = 300;
  g.fillStyle = state === 'game' ? '#ffb36b' : '#f6f7fb'; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (state === 'mama') {
    g.fillStyle = '#e58f74'; g.beginPath(); g.arc(75, 90, 34, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = `bold 30px ${FONT}`; g.fillText('妈', 75, 92);
    g.fillStyle = '#333'; g.font = `bold 28px ${FONT}`; g.fillText('妈妈', 75, 150);
    const p = 1 + 0.06 * Math.sin(t * 5); g.fillStyle = '#3ccf6e'; g.beginPath(); g.arc(75, 235, 24 * p, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = `24px ${FONT}`; g.fillText('☎', 75, 236);
  } else if (state === 'game') { g.fillStyle = '#ff5a6e'; g.beginPath(); g.arc(75 + 30 * Math.sin(t * 6), 150, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `bold 22px ${FONT}`; g.fillText('LV.' + (8 + Math.floor(t)), 75, 40); }
  PR.phoneTex.needsUpdate = true;
}
function drawSign(text, color) {
  const g = PR.signTex.userData.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 300); g.strokeStyle = color; g.lineWidth = 16; g.strokeRect(10, 10, 492, 280);
  g.fillStyle = color; g.font = `bold 120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 156); PR.signTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center', weight = '') {
  ctx.font = `${weight}${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return; size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK, tailDx = 0) {
  if (age < 0) return; const k = back(age / 0.3); size *= k; if (size < 3) return; y += 4 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.75;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.42); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - size * 0.35 + tailDx * 0.3, y + h / 2 - 2); ctx.lineTo(x + tailDx, y + h / 2 + size * 0.6); ctx.lineTo(x + size * 0.35 + tailDx * 0.3, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function wrapLines(s, max = 13) {
  if (s.length <= max) return [s];
  const cut = [...s.matchAll(/[，、；：]/g)].map(m => m.index + 1).filter(i => i < s.length - 1);
  let best = Math.ceil(s.length / 2); let bd = 99; for (const c of cut) { const d = Math.abs(c - s.length / 2); if (d < bd && c <= max + 2 && s.length - c <= max + 2) { bd = d; best = c; } }
  return [s.slice(0, best), s.slice(best)];
}
function drawCaptions(sc, lt, Y = 1440) {
  for (const c of sc.caps) {
    const t0 = c.t0 - 0.12, t1 = c.t1 + 0.2; if (lt < t0 || lt > t1) continue;
    const lines = wrapLines(c.text.replace(/[，。；]$/, ''));
    const a = smooth((lt - t0) / 0.18) * (1 - smooth((lt - t1 + 0.15) / 0.15));
    let fs = 78; ctx.font = `bold ${fs}px ${FONT}`; while (fs > 48 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1010) { fs -= 2; ctx.font = `bold ${fs}px ${FONT}`; }
    const y0 = Y - (lines.length - 1) * 48;
    lines.forEach((l, i) => { const u = lt - t0 - i * 0.08; ctx.globalAlpha = a * smooth(u / 0.2); txt(l, 540, y0 + i * 98 + 10 * (1 - smooth(u / 0.25)), fs, '#ffe14a', '#3d1f3f', 14, 'center', 'bold '); });
    ctx.globalAlpha = 1;
  }
}
function topCard(text, lt, t0, t1, o = {}) {   // 文档里的 “字幕大字”: 白底大字卡 (弹出, 轻轻浮动)
  if (lt < t0 || lt > t1) return;
  const age = lt - t0, a = 1 - smooth((lt - t1 + 0.3) / 0.3);
  const k = back(age / 0.4), y = (o.y || 300) + 4 * Math.sin(age * 2.5);
  const lines = text.split('\n'); let fs = o.size || 70; ctx.font = `bold ${fs}px ${FONT}`;
  while (Math.max(...lines.map(l => ctx.measureText(l).width)) > 900 && fs > 40) { fs -= 2; ctx.font = `bold ${fs}px ${FONT}`; }
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 90, h = lines.length * fs * 1.3 + 60;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(540, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(61,33,64,0.18)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, 34); ctx.fill();
  ctx.fillStyle = o.bg || '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.fill();
  ctx.fillStyle = o.accent || '#ff6f91'; ctx.fillRect(-w / 2 + 40, h / 2 - 22, w - 80, 7);
  lines.forEach((l, i) => txt(l, 0, (i - (lines.length - 1) / 2) * fs * 1.3, fs, o.fg || INK, null, 0, 'center', 'bold '));
  ctx.restore(); ctx.globalAlpha = 1;
}
let labels = [], shake = 0;
const L = fn => labels.push(fn);
const at = (lt, a, b) => smooth((lt - a) / (b - a));
const wp = new THREE.Vector3();
function handPos(p, i) { p.root.updateMatrixWorld(true); p.hands[i].localToWorld(wp.set(0, -0.06, 0.02)); return wp.clone(); }
const say = (p, text, t0, t1, lt, o = {}) => L(() => { if (lt < t0 || lt > t1) return; const [x, y] = proj(p.head, [0, o.up ?? 0.3, 0]);
  ctx.globalAlpha = 1 - smooth((lt - t1 + 0.25) / 0.25); bubble(text, clamp(x + (o.dx || 0), 200, 880), y + (o.dy || 0), o.size || 44, lt - t0, o.bg, o.fg, -(o.dx || 0) * 0.3); ctx.globalAlpha = 1; });
const tag = (obj, off, text, t0, lt, o = {}) => L(() => { if (lt < t0 || (o.t1 && lt > o.t1)) return; const [x, y] = proj(obj, off);
  ctx.globalAlpha = o.t1 ? 1 - smooth((lt - o.t1 + 0.25) / 0.25) : 1; pill(text, clamp(x + (o.dx || 0), 170, 910), y + (o.dy || 0), o.size || 34, o.bg || 'rgba(61,33,64,0.85)', o.fg || '#fff', lt - t0); ctx.globalAlpha = 1; });
const corner = (text) => L(() => { pill(text, 960, 150, 28, 'rgba(255,255,255,0.8)', INK, 1); });

// ------------------------------------------------------------------ 光照预设
function look(kind) {
  G.uSepia.value = 0; G.uSat.value = 1; G.uLift.value = 0; G.uVig.value = 0.3; G.uExpo.value = 1;
  if (kind === 'day') { hemi.color.set('#fff4ee'); hemi.groundColor.set('#d2aca0'); hemi.intensity = 1.5; sun.color.set('#fff0dc'); sun.intensity = 2.0; G.uWarm.value = 0.35; setSky('#8cc4f0', '#eaf4fb'); }
  if (kind === 'eve') { hemi.color.set('#ffe0cc'); hemi.groundColor.set('#a88a9a'); hemi.intensity = 1.15; sun.color.set('#ffc49a'); sun.intensity = 1.3; G.uWarm.value = 0.45; setSky('#6c6cb4', '#ffc8a8'); }
  if (kind === 'dim') { hemi.color.set('#c8c8e8'); hemi.groundColor.set('#6a5a70'); hemi.intensity = 0.95; sun.color.set('#c8d0ff'); sun.intensity = 0.6; G.uWarm.value = -0.25; G.uSat.value = 0.8; setSky('#3a3f6e', '#6a6a9a'); }
  if (kind === 'night') { hemi.color.set('#8d96d8'); hemi.groundColor.set('#4a3f66'); hemi.intensity = 0.85; sun.color.set('#a8b8ff'); sun.intensity = 0.55; G.uWarm.value = -0.35; setSky('#141a3e', '#3c3a78'); }
  if (kind === 'stage') { hemi.color.set('#fff4fb'); hemi.groundColor.set('#b89ad0'); hemi.intensity = 1.6; sun.color.set('#fff2ea'); sun.intensity = 1.9; G.uWarm.value = 0.15; setSky('#cbb2ee', '#f6e8fb'); }
}
function sunAt(x, y, z, tx, ty, tz) { sun.position.set(x, y, z); sun.target.position.set(tx, ty, tz); sun.target.updateMatrixWorld(); const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 40; c.updateProjectionMatrix(); }
function lamp(l, x, y, z, color, I, d = 7) { l.position.set(x, y, z); l.color.set(color); l.intensity = I; l.distance = d; }

// ------------------------------------------------------------------ 人物摆放 / 动作小工具
const place = (p, x, z, ry = 0, y = 0) => { p.root.position.set(x, y, z); p.root.rotation.set(0, ry, 0); return p; };
const face2 = (a, b, k) => mixFace(a, b, k);
const yawTo = (p, x, z) => Math.atan2(x - p.root.position.x, z - p.root.position.z);
const nod = (lt, t0, t1, amp = 0.25, hz = 2.2) => (lt > t0 && lt < t1) ? amp * Math.max(0, Math.sin((lt - t0) * hz * PI * 2)) : 0;
const SIT_SOFA = { drop: 0.33, leg: [[1.5, 0.12, 1.45], [1.5, 0.12, 1.45]], foot: [0.1, 0.1] };
const SIT = { drop: 0.4, leg: [[1.57, 0.08, 1.57], [1.57, 0.08, 1.57]] };
const ARMS_REST_LAP = [[0.55, 0.12, 0, 1.0], [0.55, 0.12, 0, 1.0]];
const HOLD2 = [[0.55, 0.15, -0.35, 1.3], [0.55, 0.15, -0.35, 1.3]];   // 双手端在胸前
function hideAll() {
  for (const g of [HM.home, SC.g, DM.g, ST.g]) g.visible = false;
  for (const k of Object.keys(PR)) if (PR[k] && PR[k].isObject3D && !['signFace', 'balloonBall'].includes(k)) PR[k].visible = false;
  PR.ctrl.forEach(c => c.visible = false); BABY.g.visible = false; BABY.g.scale.setScalar(1); HM.chairs.forEach(c => c.visible = true);
  for (const p of PEOPLE) p.root.visible = false;
  for (const o of [motes, rain, steam, burst, glowRing, ...hearts, ...sparks]) o.visible = false;
  lights.forEach(l => { l.intensity = 0; });
  HM.books.forEach((b, i) => { b.visible = false; });
  ST.momTags.forEach(t => t.visible = false); ST.dadTag.visible = false;
  HM.knock.visible = false; HM.front.pv.rotation.y = -PI / 2; HM.roomDoor.pv.rotation.y = 0;
  HM.chairs[2].rotation.set(0, 0, 0); HM.chairs[2].position.set(0.3, 0, -0.65);
  HM.home.position.set(0, 0, 0); HM.blanket.visible = true;
  for (const p of PEOPLE) for (const a of p.arms) for (const c of [...a.hand.children]) if (c.userData.prop) a.hand.remove(c);
  bokeh.uniforms.aperture.value = 0.002; bokeh.uniforms.maxblur.value = 0.006;
}
function holdIn(p, i, obj, off = [0, -0.08, 0.03], rot = [0, 0, 0]) { obj.visible = true; obj.userData.prop = true; p.arms[i].hand.add(obj); obj.position.set(...off); obj.rotation.set(...rot); return obj; }
function putAt(obj, x, y, z, ry = 0) { if (obj.parent !== scene) scene.add(obj); obj.visible = true; obj.position.set(x, y, z); obj.rotation.set(0, ry, 0); obj.userData.prop = false; return obj; }
function between(obj, p) {   // 道具放在双手中间
  const a = handPos(p, 0), b = handPos(p, 1); if (obj.parent !== scene) scene.add(obj); obj.visible = true; obj.userData.prop = false;
  obj.position.copy(a).add(b).multiplyScalar(0.5); obj.rotation.set(0, p.root.rotation.y, 0); return obj;
}
function dof(focus, ap = 0.003, mb = 0.008) { bokeh.uniforms.focus.value = focus; bokeh.uniforms.aperture.value = ap; bokeh.uniforms.maxblur.value = mb; }

// ------------------------------------------------------------------ 镜头
// 每个函数摆好这一刻的场景, 返回 { pos, tgt, fov }
const SHOT = {};
SHOT.s1 = (lt, d) => {   // 玄关: 对快递员礼貌点头微笑, 回头看见妈妈, 脸一下沉下来
  HM.home.visible = true; look('day'); sunAt(6, 7, 6, -2, 0, 0); drawWindow(HM.winTex, 'day', lt);
  lamp(L1, -3.0, 2.3, 1.0, '#fff0d8', 0.9);
  HM.front.pv.rotation.y = -PI / 2 + 1.35;
  const turn = at(lt, 2.45, 2.85);
  place(courier, -4.75, 0.85, PI / 2 - 0.2).update(lt, { arm: [[0.7 * (1 - at(lt, 1.3, 1.6)) + 0.08, 0.15, -0.3, 1.2 * (1 - at(lt, 1.3, 1.6)) + 0.15], [0.7 * (1 - at(lt, 1.3, 1.6)) + 0.08, 0.15, -0.3, 1.2 * (1 - at(lt, 1.3, 1.6)) + 0.15]], head: [0.05, 0, 0] }, 'polite', { talk: lt > 0.3 && lt < 0.9 ? 0.6 : 0 });
  place(boy, -3.35, 1.0, lerp(-PI / 2, 2.35, turn));
  const hold = at(lt, 1.2, 1.5);
  boy.update(lt, { arm: [[0.6 * hold + 0.05, 0.15, -0.3 * hold, 1.3 * hold + 0.15], [0.6 * hold + 0.05, 0.15, -0.3 * hold, 1.3 * hold + 0.15]], head: [0.08 + nod(lt, 0.4, 1.2, 0.22, 1.6) - 0.15 * at(lt, 2.9, 3.3), 0, 0], spine: [0.05 * (1 - turn), 0, 0] },
    lt < 2.6 ? 'polite' : face2('polite', 'cold', at(lt, 2.8, 3.25)), { talk: lt > 0.5 && lt < 1.1 ? 0.5 : 0 });
  if (lt < 1.4) between(PR.parcel, courier); else between(PR.parcel, boy);
  place(mom, -1.65, -0.55, -0.83).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.35 + 0.15 * Math.sin(lt * 9) * (1 - at(lt, 3.3, 3.6)), 0.75, 0, 1.6]], head: [0, 0, 0.12] }, lt < 3.4 ? 'smile' : face2('smile', 'worried', at(lt, 3.4, 3.9)), { talk: lt > 2.6 && lt < 3.1 ? 0.6 : 0 });
  say(courier, '您的快递～', 0.2, 1.2, lt, { dx: 60 });
  say(boy, '谢谢！', 0.6, 1.5, lt, { dx: -40 });
  say(mom, '回来啦～', 2.6, 3.6, lt, { dx: -80 });
  L(() => topCard('为什么你只对妈妈发脾气？', lt, 3.0, d));
  if (lt < 2.5) return { pos: [-1.6, 1.55, 2.7], tgt: [-4.3, 1.3, 0.75], fov: 40, f: 2.8 };
  return { pos: [-0.75, 1.6, -0.35], tgt: [-3.3, 1.42, 1.0], fov: 32, f: 3.0 };
};

// 镜头2: 三格快切 (教室借橡皮 / 老师批评 / 厨房门口妈妈一问就吼)
const S2 = {
  a(lt) {   // 同学借橡皮, 他笑着递过去
    SC.g.visible = true; look('day'); sunAt(SX + 6, 7, 4, SX, 0, 0);
    lamp(L1, SX, 2.6, 0, '#ffffff', 0.8, 9);
    const bx = SX - 0.95, cx = SX + 0.2, z = 0.8;
    place(boy, bx, z, PI).update(lt, { ...SIT, arm: [[0.55 + 0.35 * at(lt, 0.9, 1.3), 0.12 + 0.3 * at(lt, 0.9, 1.3), 0, 0.9], [0.55, 0.12, 0, 1.0]], spine: [0.05, 0.25 * at(lt, 0.7, 1.1), 0], head: [0.05, 0.35 * at(lt, 0.6, 1.0), 0] }, 'smile', { talk: lt > 1.2 && lt < 1.8 ? 0.5 : 0 });
    place(classmate, cx, z, PI).update(lt, { ...SIT, arm: [[0.55, 0.12, 0, 1.0], [0.6 + 0.3 * at(lt, 0.3, 0.7), 0.35, 0, 0.6]], spine: [0.05, -0.3, 0], head: [0, -0.4, 0] }, 'smile', { talk: lt > 0.2 && lt < 0.8 ? 0.6 : 0 });
    if (lt < 1.3) holdIn(boy, 0, PR.eraser, [0, -0.09, 0.03]); else holdIn(classmate, 1, PR.eraser, [0, -0.09, 0.03]);
    place(H_.stuA, SX - 2.1, 2.15, PI).update(lt + 3, { ...SIT, arm: ARMS_REST_LAP, head: [0.3, 0, 0] }, 'neutral');
    place(H_.stuB, SX + 0.2, 2.15, PI).update(lt + 5, { ...SIT, arm: ARMS_REST_LAP, head: [0.35, 0.2, 0] }, 'neutral');
    say(classmate, '借个橡皮？', 0.2, 1.4, lt, { dx: 70, size: 40 });
    say(boy, '没关系，拿去！', 1.2, 3.0, lt, { dx: -70, size: 40 });
    return { pos: [SX - 0.4, 1.3, -1.55], tgt: [SX - 0.4, 1.15, 0.8], fov: 72, f: 2.4 };
  },
  b(lt) {   // 老师批评, 他低头点头
    SC.g.visible = true; look('day'); sunAt(SX + 6, 7, 4, SX, 0, 0); lamp(L1, SX, 2.6, 0, '#ffffff', 0.8, 9);
    const bx = SX - 0.95, z = 0.8;
    place(boy, bx, z, PI).update(lt, { ...SIT, arm: ARMS_REST_LAP, head: [0.35 + nod(lt, 0.3, 2.4, 0.2, 1.5), 0.1, 0] }, 'sad', { look: [0.3, -0.4] });
    place(teacher, SX - 1.6, 0.2, 0.75).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [1.15 + 0.08 * Math.sin(lt * 9), 0.25, 0, 0.25]], curl: [0.35, 0.85], head: [0.15, 0, 0] }, 'cold', { talk: 0.7 });
    place(classmate, SX + 0.2, z, PI).update(lt, { ...SIT, arm: ARMS_REST_LAP, head: [0.1, -0.3, 0] }, 'worried');
    say(teacher, '又没交作业！', 0.15, 2.0, lt, { dx: 60, size: 40 });
    say(boy, '我改……', 1.0, 2.6, lt, { dx: -80, size: 40 });
    return { pos: [SX + 0.35, 1.4, -1.35], tgt: [SX - 1.2, 1.2, 0.65], fov: 72, f: 2.4 };
  },
  c(lt, gl) {   // 厨房门口: 妈妈探头问 "吃饭了吗", 他猛地转身吼 "别管我!"
    HM.home.visible = true; look('eve'); sunAt(6, 6, 6, 0, 0, -1); drawWindow(HM.winTex, 'eve', gl); drawTV(gl, 'off');
    lamp(L1, 2.3, 2.2, -4.4, '#ffcf8a', 1.6); lamp(L2, 0.5, 2.3, 0.5, '#fff0d8', 0.8);
    const shout = at(lt, 2.2, 2.45);
    const spin = at(lt, 2.15, 2.4);
    place(mom, 2.15, -3.15, lerp(0.1, 0.25, at(lt, 0, 0.6)));
    mom.update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.75, 0.15, 0, 1.4]], spine: [0.08, 0, 0.12 * (1 - shout)], head: [0, -0.15, 0.15 * (1 - shout)], drop: 0 }, lt < 2.3 ? 'soft' : face2('shocked', 'hurt', at(lt, 3.0, 3.8)), { talk: lt > 0.1 && lt < 0.9 ? 0.6 : 0 });
    if (lt < 2.15) holdIn(mom, 1, PR.spatula, [0, -0.06, 0.03], [0.4, 0, 0]);
    const stand = at(lt, 2.15, 2.4);
    place(boy, lerp(1.1, 1.6, stand), lerp(0.55, 0.4, stand), lerp(PI / 2, 2.85, spin));
    boy.update(lt, { ...mixPose(SIT_SOFA, {}, stand), arm: stand < 0.5 ? [[0.75, 0.1, 0, 1.4], [0.75, 0.1, 0, 1.4]] : POSES.shout.arm, curl: stand < 0.5 ? [0.5, 0.5] : [1, 1], head: [0.3 * (1 - stand), 0, 0], spine: [-0.08 * shout, 0, 0] },
      lt < 2.1 ? face2('neutral', 'annoyed', at(lt, 1.0, 1.6)) : 'shout', { look: lt < 2.1 ? [0, -0.5] : [0, 0] });
    if (stand < 0.5) { holdIn(boy, 1, PR.phone, [0, -0.07, 0.04], [-1.2, 0, 0]); drawPhone('game', gl); }
    say(mom, '吃饭了吗？', 0.1, 1.9, lt, { dx: 40, size: 42 });
    say(boy, '别管我！', 2.25, 4.2, lt, { size: 66, bg: '#ff4d6d', fg: '#ffffff', dx: lt < 2.25 ? 0 : -20 });
    if (lt > 2.2 && lt < 2.9) shake = 1 - at(lt, 2.2, 2.9);
    if (lt < 2.15) return { pos: [2.55, 1.4, 0.7], tgt: [2.05, 1.3, -2.6], fov: 64, f: 3.6 };
    return { pos: [2.35, 1.55, -2.55], tgt: [1.15, 1.35, 0.55], fov: 34, f: 3.3 };
  },
};
SHOT.s2 = (lt) => S2.a(lt);   // 单格兜底 (正常走 renderPanels)

SHOT.s3 = (lt, d) => {   // 门 "砰" 地关上, 他背靠门滑坐到地上; 门外妈妈端着饭停在原地
  HM.home.visible = true; look('eve'); sunAt(-5, 6, -8, -2, 0, -4); drawWindow(HM.rwinTex, 'eve', lt); drawWindow(HM.winTex, 'eve', lt);
  L(() => topCard('为什么偏偏是她？', lt, 4.35, d));
  if (lt < 3.3) {
    lamp(L1, -0.4, 1.3, -6.0, '#ffd08a', 1.4, 5); lamp(L2, -2.6, 2.3, -4.6, '#c8d0ff', 0.6, 6);
    HM.roomDoor.pv.rotation.y = 1.25 * (1 - at(lt, 0, 0.22));
    if (lt < 0.6) shake = Math.max(0, 1 - lt / 0.6) * (lt > 0.2 ? 1 : 0);
    const slide = at(lt, 0.9, 2.4);
    place(boy, -1.55, -3.32, PI);
    boy.update(lt, mixPose({ arm: [[0.05, 0.25, 0, 0.3], [0.05, 0.25, 0, 0.3]], spine: [-0.05, 0, 0], head: [-0.1, 0, 0] }, POSES.floorSit, slide), lt < 0.9 ? 'angry' : face2('hurt', 'teary', at(lt, 1.6, 2.6)), { breath: 1.6 });
    return { pos: [-1.3, 1.25 - 0.3 * at(lt, 0.8, 2.6), -5.6], tgt: [-1.55, 1.1 - 0.45 * at(lt, 0.8, 2.6), -3.25], fov: 40, f: 2.3 };
  }
  lamp(L1, 2.3, 2.2, -4.4, '#ffcf8a', 1.2); lamp(L2, -0.5, 2.4, -1.5, '#fff0d8', 0.7);
  const u = lt - 3.3;
  place(mom, -1.5, -2.42, PI - 0.5).update(lt, { arm: HOLD2, head: [0.12, 0.1, 0.05], spine: [0.03, 0, 0] }, face2('hurt', 'sad', at(u, 0.5, 1.5)), { look: [0, -0.2], breath: 0.6 });
  between(PR.bowl, mom); PR.bowl.position.y += 0.05; steam.visible = true; steam.position.copy(PR.bowl.position).add(new THREE.Vector3(0, 0.05, 0)); steam.scale.setScalar(0.3); steam.material.uniforms.uSize.value = 0.25;
  return { pos: [0.35, 1.5, -1.55], tgt: [-1.45, 1.3, -2.5], fov: 44, f: 2.0 };
};

// 镜头4: 一天的时间轴 (起床 / 早饭 / 作业 / 收手机 / 睡前), 每格一个小场景
const DAY = [['07:00', '叫起床', 0, 2.2], ['07:30', '早饭', 2.2, 5.3], ['19:00', '盯作业', 5.3, 8.4], ['21:30', '收手机', 8.4, 10.2], ['22:30', '催睡觉', 10.2, 99]];
SHOT.s4 = (lt, d) => {
  HM.home.visible = true; corner('示意');
  const k = DAY.findIndex(([, , a, b]) => lt >= a && lt < b), u = lt - DAY[k][2];
  if (k === 0) {   // 叫起床: 他赖在床上, 妈妈拉被子
    look('day'); sunAt(-3, 6, -9, -3, 0, -5); drawWindow(HM.rwinTex, 'day', lt); lamp(L1, -2.5, 2.4, -4.5, '#fff4e0', 0.8);
    place(boy, -3.25, -4.05, 0, 0.5).update(lt, { bodyRot: [-PI / 2, 0, 0], arm: [[0.1, 0.1, 0, 0.3], [0.2, 0.3, 0, 1.6]], leg: [[0, 0.03, 0], [0.1, 0.03, 0.2]], head: [-0.2, 0.25 * Math.sin(lt * 2), 0] }, u < 1.2 ? 'closed' : 'annoyed', { blink: false });
    HM.blanket.position.z = 0.32 + 0.35 * at(u, 0.6, 1.2);
    place(mom, -2.5, -5.0, -PI / 2).update(lt, { arm: [[0.9, 0.15, 0, 0.5], [0.9 + 0.1 * Math.sin(lt * 8), 0.15, 0, 0.5]], spine: [0.35, 0, 0], head: [0.2, 0, 0] }, 'smile', { talk: 0.6 });
    say(mom, '起床啦！', 0.2, 2.0, lt, { dx: 40 });
    return { pos: [-1.2, 1.95, -3.35], tgt: [-2.9, 0.95, -4.8], fov: 48, f: 2.2, lift: 0.05 };
  }
  if (k === 1) {   // 早饭: 妈妈端来一碗, 他坐着吃
    look('day'); sunAt(6, 7, 6, -2, 0, -1); drawWindow(HM.winTex, 'day', lt); lamp(L1, -2.3, 2.3, -1.2, '#fff4e0', 0.8);
    place(boy, -2.6, -0.85, PI).update(lt, { ...SIT, arm: [[0.75, 0.15, 0, 1.2], [0.7 + 0.1 * Math.sin(lt * 6), 0.12, 0, 1.4]], head: [0.25, 0, 0] }, 'tired');
    const put = at(u, 0.3, 1.2);
    place(mom, -1.65, -1.25, lerp(-1.4, -1.9, put)).update(lt, { arm: HOLD2.map(a => [a[0] + 0.3 * put, a[1], a[2], a[3] - 0.5 * put]), spine: [0.25 * put, 0, 0], head: [0.15, 0, 0] }, 'smile', { talk: u > 1.3 && u < 2.3 ? 0.6 : 0 });
    if (put < 1) { between(PR.bowl, mom); } else putAt(PR.bowl, -2.55, 0.81, -1.35);
    say(mom, '多吃点', 1.2, 2.9, lt, { dx: 40 });
    return { pos: [-3.55, 1.7, 0.75], tgt: [-2.05, 1.05, -1.15], fov: 48, f: 2.4 };
  }
  if (k === 2) {   // 盯作业
    look('eve'); sunAt(-3, 6, -9, -1, 0, -5); drawWindow(HM.rwinTex, 'night', lt); lamp(L1, -0.3, 1.3, -6.1, '#ffe2a8', 1.6, 4); lamp(L2, -2.0, 2.4, -4.5, '#d8dcff', 0.5);
    place(boy, -0.75, -5.45, PI).update(lt, { ...SIT, arm: [[0.95, 0.15, 0, 1.1], [0.9, 0.15, 0, 1.2]], spine: [0.2, 0, 0], head: [0.35 - 0.2 * at(u, 1.5, 1.9), -0.4 * at(u, 1.5, 1.9), 0] }, u < 1.5 ? 'tired' : 'annoyed');
    place(mom, -0.2, -5.15, PI + 0.5).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.85, 0.15, 0, 0.3]], curl: [0.35, 0.9], spine: [0.25, 0, 0], head: [0.3, 0, 0] }, 'worried', { talk: u < 2.5 ? 0.6 : 0 });
    say(mom, '这题又错了', 0.2, 2.6, lt, { dx: 60 });
    return { pos: [-2.15, 1.65, -6.05], tgt: [-0.5, 1.15, -5.25], fov: 50, f: 1.8 };
  }
  if (k === 3) {   // 收手机
    look('eve'); sunAt(6, 6, 6, 1, 0, 0); drawWindow(HM.winTex, 'night', lt); lamp(L1, 0.5, 2.3, 0.5, '#fff0d8', 1.0);
    const take = at(u, 0.6, 1.0);
    place(boy, 1.1, 0.6, PI / 2).update(lt, { ...SIT_SOFA, arm: [[0.75 + 0.3 * take, 0.1, 0, 1.4 - 0.6 * take], [0.75, 0.1, 0, 1.4]], head: [0.3 - 0.4 * take, -0.4 * take, 0] }, take < 0.5 ? 'neutral' : 'annoyed', { look: take < 0.5 ? [0, -0.5] : [0, 0] });
    place(mom, 1.95, -0.1, -0.9).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.8 + 0.3 * take, 0.1, 0, 0.6 - 0.4 * take]], head: [0.2, 0, 0] }, 'cold', { talk: u < 1.2 ? 0.5 : 0 });
    if (take < 0.5) holdIn(boy, 1, PR.phone, [0, -0.07, 0.04], [-1.2, 0, 0]); else holdIn(mom, 1, PR.phone, [0, -0.07, 0.04], [-0.3, 0, 0]);
    drawPhone('game', lt);
    say(mom, '手机给我', 0.1, 1.6, lt, { dx: 60 });
    return { pos: [3.5, 1.6, 2.4], tgt: [1.55, 1.05, 0.15], fov: 50, f: 3.0 };
  }
  // 催睡觉: 妈妈在门口, 他在床上皱眉; 两人之间冒火花
  look('night'); sunAt(-3, 6, -9, -3, 0, -5); drawWindow(HM.rwinTex, 'night', lt); lamp(L1, -1.6, 2.2, -2.2, '#ffd9a0', 1.3, 5); lamp(L2, -2.8, 2.0, -5.0, '#c8d0ff', 0.5);
  HM.roomDoor.pv.rotation.y = 1.25;
  place(boy, -2.85, -4.35, 0.8).update(lt, { ...SIT, arm: [[0.7, 0.2, 0, 1.3], [0.7, 0.2, 0, 1.3]], head: [-0.05, 0, 0], spine: [-0.05, 0, 0] }, 'annoyed');
  holdIn(boy, 1, PR.phone, [0, -0.07, 0.04], [-1.2, 0, 0]); drawPhone('game', lt);
  place(mom, -1.62, -3.15, PI - 0.55).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.6, 0.6, 0, 1.6]], head: [0.05, 0, 0] }, 'annoyed', { talk: u < 1.5 ? 0.6 : 0 });
  say(mom, '几点了还玩！', 0.1, 1.8, lt, { dx: 40 });
  say(boy, '烦死了！', 1.4, 3.0, lt, { dx: -40, bg: '#ff8fab', fg: '#fff' });
  sparks.forEach((s, i) => { s.visible = u > 1.0; const mid = new THREE.Vector3(-2.25 + i * 0.1, 1.5 + i * 0.22, -3.75 - i * 0.12); s.position.copy(mid); s.scale.setScalar(0.28 * back(clamp((u - 1.0 - i * 0.2) / 0.3)) * (1 + 0.15 * Math.sin(lt * 20 + i))); });
  return { pos: [-0.25, 1.8, -6.35], tgt: [-2.2, 1.1, -3.8], fov: 56, f: 3.2 };
};

SHOT.s5 = (lt, d) => {   // 妈妈举 “关电视” “去写作业”; 另一个大人在陪孩子打游戏, 孩子朝妈妈皱眉
  HM.home.visible = true; look('eve'); sunAt(6, 6, 6, 1, 0, 0); drawWindow(HM.winTex, 'eve', lt); drawTV(lt, 'game');
  lamp(L1, 3.5, 1.2, 0.9, '#9fdcff', 1.4, 4); lamp(L2, 0.5, 2.3, 0.5, '#fff0d8', 0.9);
  const ctl = (p, sd) => ({ ...SIT_SOFA, arm: [[0.95, 0.15, -0.2, 1.45 + 0.06 * Math.sin(lt * 14 + sd)], [0.95, 0.15, -0.2, 1.45 + 0.06 * Math.cos(lt * 13 + sd)]], spine: [0.12, 0, 0] });
  place(dad, 1.1, 1.35, PI / 2).update(lt, { ...ctl(dad, 0), head: [0, 0, 0.1 * Math.sin(lt * 3)] }, 'grin');
  const glare = at(lt, 2.3, 2.7);
  place(boy, 1.1, 0.55, PI / 2).update(lt, { ...ctl(boy, 2), head: [0.05, -0.85 * glare, 0], spine: [0.12, -0.25 * glare, 0] }, lt < 2.3 ? 'grin' : 'annoyed');
  between(PR.ctrl[0], dad); between(PR.ctrl[1], boy);
  place(mom, 2.05, -0.75, -0.62).update(lt, { arm: [[1.05, 0.15, -0.3, 1.0], [1.05, 0.15, -0.3, 1.0]], head: [0, 0, 0.05] }, 'cold', { talk: (lt > 0.4 && lt < 1.2) || (lt > 4.2 && lt < 5.0) ? 0.6 : 0 });
  between(PR.sign, mom); PR.sign.position.y += 0.22; PR.sign.rotation.y = mom.root.rotation.y;
  const flip = at(lt, 3.9, 4.2); PR.sign.scale.x = Math.abs(Math.cos(flip * PI)) + 0.02;
  if (flip < 0.5) drawSign('关电视', '#e0563a'); else drawSign('去写作业', '#2f5fb8');
  tag(dad.head, [0, 0.28, 0], '只负责陪玩', 2.6, lt, { bg: '#6aa58a', size: 32 });
  tag(mom.head, [0, 0.3, 0], '定规矩的人', 1.0, lt, { bg: '#e0563a', size: 32 });
  return { pos: [3.2, 1.85, 3.7], tgt: [1.45, 1.1, 0.35], fov: 60, f: 3.4 };
};

SHOT.s6 = (lt, d) => {   // 情绪气球: 在学校越憋越大; 回到妈妈身边 “砰” 地炸开
  L(() => topCard('安全基地（依恋理论）', lt, 4.7, 8.3));
  const grow = 0.12 + 0.36 * at(lt, 0.3, 12.8);
  if (lt < 11.0) {
    SC.g.visible = true; look('day'); sunAt(SX + 6, 7, 4, SX, 0, 0); lamp(L1, SX, 2.6, 0, '#ffffff', 0.8, 9);
    const bx = SX - 0.95, z = 0.8;
    const clench = at(lt, 5.5, 6.5);
    place(boy, bx, z, PI).update(lt, { ...SIT, arm: [[0.6, 0.12, 0, 1.1], [0.6, 0.12, 0, 1.1]], curl: [0.35 + 0.6 * clench, 0.35 + 0.6 * clench], head: [0.15, 0.1 * Math.sin(lt * 0.8), 0] }, face2('tired', 'clench', clench), { breath: 1 + clench });
    place(classmate, SX + 0.2, z, PI).update(lt, { ...SIT, arm: ARMS_REST_LAP, spine: [0, -0.2, 0], head: [0, -0.3, 0] }, 'neutral', { talk: lt > 2.5 && lt < 4 ? 0.6 : 0 });
    place(H_.stuA, SX - 2.1, 2.15, PI).update(lt + 3, { ...SIT, arm: ARMS_REST_LAP, head: [0.3, 0, 0] }, 'neutral');
    place(H_.stuC, SX + 1.35, 2.15, PI).update(lt + 7, { ...SIT, arm: ARMS_REST_LAP, head: [0.2, 0.3, 0] }, 'smile');
    place(teacher, SX + 0.6, -2.4, 0.2).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [1.0, 0.4, 0, 0.3]], curl: [0.35, 0.85], head: [0, 0, 0] }, 'cold', { talk: 0.6 });
    say(teacher, '考这么差！', 2.6, 4.4, lt, { size: 36, dx: -60 });
    say(classmate, '借你作业抄抄', 6.0, 7.8, lt, { size: 34, dx: 80 });
    const pops = [['作业好多', 1.2, -1], ['被批评', 3.0, 1], ['不许哭', 5.0, -1], ['要懂事', 8.3, 1], ['忍着', 9.6, -1]];
    balloonOn(boy, grow, lt);
    for (const [s, t0, side] of pops) tag(PR.balloon, [side * 1.3, 0.3 - pops.findIndex(p => p[0] === s) * 0.25, 0], s, t0, lt, { size: 30, bg: 'rgba(255,90,110,0.92)' });
    return { pos: [SX - 0.75, 1.55, -1.55], tgt: [SX - 0.9, 1.55, 0.8], fov: 46, f: 2.4 };
  }
  // 回到家: 妈妈迎上来, 气球炸开, 他又哭又吼
  HM.home.visible = true; look('eve'); sunAt(6, 6, 6, -2, 0, 0); drawWindow(HM.winTex, 'eve', lt); lamp(L1, -2.8, 2.3, 0.8, '#ffe0b0', 1.2);
  const u = lt - 11.0; HM.front.pv.rotation.y = -PI / 2 + 1.35 * (1 - at(u, 1.2, 1.8));
  const popT = 2.1;
  const walk = at(u, 0, 1.0);
  place(boy, lerp(-3.7, -3.05, walk), lerp(1.0, 0.85, walk), PI / 2 + 0.3);
  const after = u > popT;
  boy.update(lt, after ? { arm: POSES.shout.arm, curl: [1, 1], spine: [0.1, 0, 0], head: [0.1, 0, 0] } : mixPose(walkPose(u * 7, 1 - walk), { arm: [[0.05, 0.12, 0, 0.2], [0.05, 0.12, 0, 0.2]] }, walk),
    after ? (Math.sin(u * 5) > 0 ? 'cry' : face2('cry', 'shout', 0.7)) : 'clench');
  place(mom, lerp(-1.75, -2.25, at(u, 0.2, 1.2)), lerp(0.2, 0.55, at(u, 0.2, 1.2)), -1.25).update(lt, { ...(u < 1.2 ? walkPose(u * 6, 1 - at(u, 0.9, 1.2)) : {}), arm: u < popT ? [[0.4, 0.3, 0, 0.6], [0.4, 0.3, 0, 0.6]] : [[0.3, 0.2, 0, 1.2], [0.3, 0.2, 0, 1.2]] }, u < popT ? 'smile' : face2('shocked', 'worried', at(u, popT + 0.6, popT + 1.5)), { talk: u > 0.3 && u < 1.1 ? 0.6 : 0 });
  glowRing.visible = true; glowRing.position.set(mom.root.position.x, 0.02, mom.root.position.z); glowRing.material.opacity = 0.45 * at(u, 0.2, 0.8) * (0.8 + 0.2 * Math.sin(lt * 3));
  tag(mom.root, [0, 0.12, 0], '安全基地', 0.4, lt - 11.0 + 11.0 - 11.0 + u, { size: 32, bg: '#f0a23a' });
  say(mom, '回来啦～', 0.4, 1.6, u, { dx: 50 });
  if (!after) balloonOn(boy, grow, lt);
  else { const b = at(u, popT, popT + 0.5); burst.visible = b < 1; burst.position.copy(PR.balloon.position); burst.scale.setScalar(0.3 + 1.6 * b); burst.material.uniforms.uSize.value = 1.6 * (1 - b);
    if (u < popT + 0.5) shake = 1 - at(u, popT, popT + 0.5);
    L(() => { if (u > popT + 0.7) return; const [x, y] = projP(PR.balloon.position); ctx.globalAlpha = 1 - at(u, popT + 0.4, popT + 0.7); txt('砰！', x, y, 130 * back(at(u, popT, popT + 0.2)), '#ffe14a', '#c0392b', 16, 'center', 'bold '); ctx.globalAlpha = 1; });
    say(boy, '你烦不烦啊！呜……', popT + 0.3, 5.3, u, { size: 46, bg: '#ff4d6d', fg: '#fff', dx: -30 }); }
  return { pos: [-3.45, 1.75, 4.1], tgt: [-2.7, 1.85, 0.7], fov: 54, f: 3.4 };
};
function balloonOn(p, r, lt) {
  PR.balloon.visible = true; PR.string.visible = true;
  p.root.updateMatrixWorld(true); const top = p.head.localToWorld(new THREE.Vector3(0, 0.14, 0));
  PR.balloon.position.set(top.x + 0.05 * Math.sin(lt * 1.3), top.y + 0.25 + r * 1.2, top.z); PR.balloon.scale.setScalar(r * (1 + 0.02 * Math.sin(lt * 7)));
  PR.balloon.rotation.z = 0.08 * Math.sin(lt * 1.1);
  const pos = PR.string.geometry.attributes.position; pos.setXYZ(0, top.x, top.y + 0.02, top.z); pos.setXYZ(1, PR.balloon.position.x, PR.balloon.position.y - r * 1.2, PR.balloon.position.z); pos.needsUpdate = true;
  PR.string.geometry.computeBoundingSphere();
  tag(PR.balloon, [0, 0, 1.05], '情绪', 0, 1, { size: 24 + r * 40, bg: 'rgba(0,0,0,0)', fg: '#ffffff' });
}

SHOT.s7 = (lt, d) => {   // 吵完以后, 妈妈一个人蹲在乱糟糟的客厅里, 把书一本本捡起来
  HM.home.visible = true; look('dim'); sunAt(6, 5, 4, 1, 0, 0); drawWindow(HM.winTex, 'night', lt); drawTV(lt, 'off');
  lamp(L1, -3.4, 1.5, -2.4, '#ffcf8a', 1.4, 5); lamp(L2, 2.9, 1.4, -0.9, '#ffd9b0', 1.4, 4);
  HM.chairs[2].rotation.set(0, 0.6, PI / 2); HM.chairs[2].position.set(0.6, 0.21, -0.9);
  const mx = 1.7, mz = 0.05, ry = PI / 2 + 0.3, fx = Math.sin(ry), fz = Math.cos(ry);
  place(mom, mx, mz, ry);
  // 单膝跪地, 一本一本慢慢捡: 弯腰够书 -> 拿到胸前看一眼 -> 侧身放到左边那摞上
  const T = 2.4, k = Math.floor(lt / T), u = (lt % T) / T, idx = 3 + k;
  const down = smooth(clamp(u / 0.3)) * (1 - smooth(clamp((u - 0.32) / 0.2)));
  const put = smooth(clamp((u - 0.72) / 0.2)) * (1 - smooth(clamp((u - 0.95) / 0.05)));
  const hold = u > 0.3 && u < 0.92;
  mom.update(lt, { ...POSES.kneel,
    arm: [[0.55 + 0.75 * down + 0.15 * put, 0.12, -0.2 * (1 - down), 0.9 - 0.7 * down + 0.6 * (hold ? 1 - put : 0)], [0.55 + 0.75 * down + 0.15 * put, 0.12, -0.2 * (1 - down), 0.9 - 0.7 * down + 0.6 * (hold ? 1 - put : 0)]],
    spine: [0.2 + 0.55 * down + 0.2 * put, 0.35 * put, 0], head: [0.35 + 0.15 * down - 0.1 * (hold ? 1 - put : 0), 0, 0.05] }, 'sad', { look: [0, -0.4], breath: 0.8 });
  const stack = new THREE.Vector3(mx + fx * 0.2 + fz * 0.45, 0, mz + fz * 0.2 - fx * 0.45);   // 她左手边
  HM.books.forEach((b, i) => { b.visible = true;
    if (i < idx) { putAt(b, stack.x, 0.035 + i * 0.037, stack.z, i * 0.3); }
    else if (i === idx && hold) { between(b, mom); b.rotation.set(-0.8 * (1 - put), ry, 0); if (put > 0.6) { b.position.lerp(new THREE.Vector3(stack.x, 0.035 + i * 0.037, stack.z), (put - 0.6) / 0.4); } }
    else if (i === idx) { putAt(b, mx + fx * 0.45, 0.035, mz + fz * 0.45, ry + 0.4); }
    else { const [x, y, z, r] = b.userData.floor; putAt(b, x, 0.035, z, r); } });
  L(() => topCard('你最确定不会离开你的那个人', lt, 2.0, d, { size: 60 }));
  return { pos: [2.45, 1.2, -2.25], tgt: [1.85, 0.5, -0.1], fov: 48, f: 2.2, lift: -0.04 };
};

function bars(lt, t0, t1, title, a, b) {   // 示意柱状图 (没有数字)
  if (lt < t0 || lt > t1) return; const k = at(lt, t0, t0 + 0.6), al = 1 - at(lt, t1 - 0.3, t1);
  ctx.globalAlpha = al; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(150, 170, 780, 330, 30); ctx.fill();
  txt(title, 540, 225, 40, INK, null, 0, 'center', 'bold ');
  for (const [i, [name, v, c]] of [a, b].entries()) { const y = 300 + i * 90; txt(name, 300, y, 36, INK, null, 0, 'right'); ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.roundRect(320, y - 26, 540, 52, 26); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(320, y - 26, Math.max(52, 540 * v * k), 52, 26); ctx.fill(); }
  txt('不少研究的共同发现 · 示意', 540, 470, 26, '#8a7a8a'); ctx.globalAlpha = 1;
}
SHOT.s8 = (lt, d) => {   // 房门贴着 “请敲门”, 妈妈端着水果站在门外; 几年后他在宿舍想拨又没拨
  L(() => bars(lt, 3.0, 6.9, '青少年更常和谁吵架？', ['妈妈', 0.82, '#ff6f91'], ['爸爸', 0.45, '#7aa0d8']));
  L(() => bars(lt, 7.0, 9.8, '更常和谁说心里话？', ['妈妈', 0.78, '#ff6f91'], ['爸爸', 0.4, '#7aa0d8']));
  if (lt < 7.0) {
    HM.home.visible = true; look('eve'); sunAt(6, 6, 6, -1, 0, -2); drawWindow(HM.winTex, 'eve', lt); lamp(L1, -0.6, 2.4, -1.6, '#fff0d8', 1.0); lamp(L2, 2.3, 2.2, -4.4, '#ffcf8a', 0.8);
    HM.knock.visible = true; HM.knock.scale.setScalar(Math.max(0.01, back(at(lt, 0.4, 0.8))));
    const raise = at(lt, 1.6, 2.2) * (1 - at(lt, 4.6, 5.4));
    place(mom, -1.45, -2.4, PI + 0.1).update(lt, { arm: [[0.55, 0.15, -0.3, 1.3], [0.3 + 0.9 * raise, 0.25, 0, 0.6 + 1.0 * raise]], curl: [0.5, 0.8], head: [0.05 + 0.15 * at(lt, 4.0, 4.8), 0.1, 0] }, face2('soft', 'worried', at(lt, 3.0, 4.0)), { look: [0, 0.1 - 0.4 * at(lt, 4.2, 4.8)] });
    holdIn(mom, 0, PR.plate, [0.04, -0.09, 0.08], [0, 0, 0]);
    tag(HM.knock, [0, 0.2, 0], '青春期', 0.8, lt, { size: 30, bg: '#7a5ab8', t1: 2.8 });
    return { pos: [-0.1, 1.55, -1.95], tgt: [-1.6, 1.4, -2.75], fov: 44, f: 1.6 };
  }
  DM.g.visible = true; look('night'); sunAt(2, 6, DZ - 6, 0, 0, DZ); drawWindow(DM.winTex, 'night', lt);
  lamp(L1, 1.6, 1.3, DZ - 2.0, '#ffd890', 1.3, 4); lamp(L2, -0.2, 1.6, DZ - 0.3, '#ffe0c8', 0.9, 3);
  const u = lt - 7.0; const hover = at(u, 1.8, 2.4) * (1 - at(u, 4.6, 5.2)); const lower = at(u, 5.4, 6.4);
  place(oldboy, -1.12, DZ - 0.9, PI / 2).update(lt, { ...SIT_SOFA, drop: 0.3, arm: [[0.55, 0.12, 0, 1.0], [0.95 - 0.4 * lower, 0.15, -0.2, 1.75 - 0.7 * lower]], spine: [0.15, 0, 0], head: [0.35 + 0.15 * lower, 0, 0] }, face2('soft', 'sad', at(u, 3.5, 5.0)), { look: [0, -0.3], breath: 0.8 });
  holdIn(oldboy, 1, PR.phone, [0, -0.07, 0.04], [-1.0, -0.2, 0]); drawPhone('mama', lt);
  oldboy.arms[1].th.rotation.x = 0.6 + 0.5 * hover;
  L(() => { if (u < 0.2 || u > 6.4) return; const p = handPos(oldboy, 1); const [x, y] = projP(p); ctx.globalAlpha = 1 - at(u, 6.0, 6.4); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(x - 120, y - 300, 240, 220, 28); ctx.fill();
    ctx.fillStyle = '#e58f74'; ctx.beginPath(); ctx.arc(x, y - 235, 34, 0, 7); ctx.fill(); txt('妈', x, y - 233, 34, '#fff', null, 0, 'center', 'bold '); txt('妈妈', x, y - 170, 34, INK, null, 0, 'center', 'bold ');
    ctx.fillStyle = '#3ccf6e'; ctx.beginPath(); ctx.arc(x, y - 112, 22 * (1 + 0.08 * Math.sin(lt * 6)), 0, 7); ctx.fill(); txt('☎', x, y - 111, 24, '#fff'); ctx.globalAlpha = 1; });
  tag(oldboy.root, [0, 2.0, 0], '几年后', 0.1, u, { size: 34, bg: '#7a5ab8', t1: 2.6 });
  return { pos: [0.45, 1.35, DZ + 0.25], tgt: [-1.1, 1.15, DZ - 0.95], fov: 38, f: 1.95, lift: 0.0 };
};

SHOT.s9 = (lt, d) => {   // 天平: 一边 “好妈妈应该……” 越堆越高, 另一边只有 “爸爸来了就好”
  ST.g.visible = true; look('stage'); sunAt(STX + 3, 8, 6, STX, 0, 0); lamp(L1, STX, 3.5, 2.5, '#ffffff', 1.0, 10);
  const n = ST.momTags.filter((_, i) => lt > 2.3 + i * 0.5).length, dadOn = lt > 4.4 ? 1 : 0;
  const tilt = clamp(0.035 * n - 0.02 * dadOn + 0.05 * at(lt, 8.8, 9.3), 0, 0.25);
  ST.beam.rotation.z = lerp(ST.beam.userData.prev ?? 0, tilt, 1) + 0.015 * Math.sin(lt * 4);
  ST.pans.forEach(p => p.hang.rotation.z = -ST.beam.rotation.z);
  ST.g.updateMatrixWorld(true);
  const panW = i => ST.pans[i].pan.getWorldPosition(new THREE.Vector3());
  ST.momTags.forEach((t, i) => { const t0 = 2.3 + i * 0.5; t.visible = lt > t0 - 0.4; if (!t.visible) return;
    const p = panW(0); const k = at(lt, t0 - 0.4, t0); t.position.set(p.x - STX + (i % 2 ? 0.05 : -0.05), p.y + 0.16 + i * 0.17 + (1 - k) * 2.5, p.z); t.rotation.set(0, (i % 3 - 1) * 0.12, (i % 2 ? 0.05 : -0.05)); });
  ST.dadTag.visible = lt > 4.0; if (ST.dadTag.visible) { const p = panW(1); const k = at(lt, 4.0, 4.4); ST.dadTag.position.set(p.x - STX, p.y + 0.16 + (1 - k) * 2.5, p.z); }
  if (lt > 8.8 && lt < 9.6) shake = 0.7 * (1 - at(lt, 8.8, 9.6));
  place(mom, STX - 0.5, 3.3, -0.2).update(lt, { arm: [[0.1, 0.15, 0, 0.3], [0.1, 0.15, 0, 0.3]], head: [-0.25, 0.25, 0] }, face2('worried', 'tired', at(lt, 6.7, 7.6)), { look: [-0.3, 0.6] });
  place(dad, STX + 0.5, 3.3, 0.2).update(lt, { arm: [[0.05, 0.12, 0, 0.2], [0.4 * at(lt, 4.4, 4.8), 0.9 * at(lt, 4.4, 4.8), 0, 1.6 * at(lt, 4.4, 4.8)]], curl: [0.35, 0.9] }, 'grin');
  tag(ST.pans[0].pan, [0, 1.45, 0], '好妈妈应该……', 2.3, lt, { bg: '#ff6f91', size: 36 });
  tag(dad.head, [0, 0.3, 0], '来一次 = 有心 👍', 4.5, lt, { bg: '#6aa58a', size: 32, dx: 120 });
  tag(mom.root, [0, 1.0, 0], '缺一次 = 失职', 6.8, lt, { bg: '#e0563a', size: 32, dx: -150 });
  tag(ST.beam, [0, 0.6, 0], '期待越高，失望越重', 8.8, lt, { bg: INK, size: 36 });
  corner('可能的原因');
  return { pos: [STX, 2.9, 8.9], tgt: [STX, 1.15, 1.5], fov: 52, f: 6.0, lift: 0 };
};

SHOT.s10 = (lt, d) => {   // 色调变暗变柔: 一个成年人独自坐在窗边, 头顶一小团乌云
  DM.g.visible = true; look('dim'); G.uSat.value = 0.65; G.uVig.value = 0.5; sunAt(1, 6, DZ - 7, 0, 0, DZ); drawWindow(DM.winTex, 'rain', lt);
  lamp(L1, 0.6, 1.6, DZ - 2.2, '#9fb4ff', 1.2, 4); lamp(L2, 1.0, 1.5, DZ - 2.0, '#d8c8f0', 0.8, 3);
  place(adult, 0.35, DZ - 1.25, PI + 0.25).update(lt, { ...SIT, arm: [[0.7, 0.15, 0, 1.1], [0.7, 0.15, 0, 1.1]], spine: [0.15, 0, 0], head: [0.15, 0.25, 0.08] }, 'sad', { look: [0.2, 0.1], breath: 0.6 });
  PR.cloud.visible = true; adult.root.updateMatrixWorld(true); const hp = adult.head.localToWorld(new THREE.Vector3(0, 0.3, 0));
  PR.cloud.position.copy(hp); PR.cloud.position.x += 0.03 * Math.sin(lt); PR.cloud.scale.setScalar(0.55 + 0.03 * Math.sin(lt * 2));
  PR.rain.forEach((r, i) => { const u = (lt * 1.2 + i / 8) % 1; r.position.set((i - 3.5) * 0.05, -0.05 - u * 0.22, Math.sin(i) * 0.04); r.material.opacity = 1; });
  rain.visible = true; rain.position.set(0.6, 0, DZ - 4.5);
  return { pos: [0.95, 1.3, DZ - 2.3], tgt: [0.3, 1.25, DZ - 1.2], fov: 48, f: 1.3 };
};

SHOT.s11 = (lt, d) => {   // 回到那天夜里: 他轻轻开门, 在妈妈门口放下一杯温水和一张便利贴 “对不起”
  HM.home.visible = true; look('night'); sunAt(6, 5, 4, 0, 0, -2); drawWindow(HM.winTex, 'night', lt); drawTV(lt, 'off');
  const open = at(lt, 0.2, 1.3);
  HM.roomDoor.pv.rotation.y = 1.1 * open;
  lamp(L1, -1.6, 1.6, -4.2, '#ffcf8a', 1.8 * open, 5); lamp(L2, 0.2, 0.4, -2.4, '#ffe2a8', 0.6, 3); lamp(L3, 2.0, 2.4, 1.0, '#8d96d8', 0.5);
  L(() => topCard('不是恨，是终于不用装了', lt, 4.95, d, { size: 64 }));
  let x, z, ry, pose;
  if (lt < 1.4) { x = -1.6; z = lerp(-3.95, -2.75, at(lt, 0.75, 1.4)); ry = 0; pose = walkPose(lt * 5, at(lt, 0.75, 0.9) * 0.6); }
  else if (lt < 3.9) { const k = at(lt, 1.4, 3.9); x = lerp(-1.6, 0.2, k); z = lerp(-2.75, -2.38, k); ry = lerp(0.6, PI / 2, at(lt, 1.4, 1.8)); pose = walkPose(lt * 5, 0.6); }
  else { x = 0.2; z = -2.38; ry = lerp(PI / 2, PI, at(lt, 3.9, 4.3)); pose = {}; }
  const crouch = at(lt, 4.2, 4.9) * (1 - at(lt, 6.0, 6.7));
  place(boy, x, z, ry).update(lt, { ...mixPose(pose, POSES.crouch, crouch), arm: crouch > 0.5 && lt > 5.4 ? [[0.3, 0.15, 0, 0.4], [0.3, 0.15, 0, 0.4]] : HOLD2, spine: [0.2 * crouch, 0, 0], head: [0.2 + 0.2 * crouch, 0, 0] },
    lt < 6.2 ? 'soft' : face2('soft', 'smile', at(lt, 6.3, 7.0)), { breath: 0.6 });
  if (lt < 5.35) { between(PR.glass, boy); PR.glass.position.y -= 0.02; } else putAt(PR.glass, 0.12, 0.0, -2.78);
  if (lt < 5.35) { holdIn(boy, 1, PR.note, [0, -0.06, 0.07], [-PI / 2, 0, 0]); } else { putAt(PR.note, 0.36, 0.004, -2.72); PR.note.rotation.set(-PI / 2, 0, 0.2); }
  steam.visible = true; steam.position.copy(PR.glass.position).add(new THREE.Vector3(0, 0.08, 0)); steam.scale.setScalar(0.3); steam.material.uniforms.uSize.value = 0.25;
  tag(PR.note, [0, 0, 0], '对不起', 5.5, lt, { dy: -70, size: 36, bg: '#ffcf3a', fg: '#5a3a2a' });
  if (lt > 5.4) { const up = at(lt, 5.9, 6.9); return { pos: [2.6, lerp(1.3, 1.55, up), -0.75], tgt: [0.3, lerp(0.55, 1.0, up), -2.6], fov: 50, f: 3.0, lift: lerp(0, -0.05, up) }; }
  // 镜头跟着他走: 从他房门口一路跟到妈妈门口
  const sw = at(lt, 3.7, 4.7);   // 他转身对着妈妈的门时, 镜头绕到他侧面, 看得到水杯和便利贴
  const P = [x * 0.55 + 1.15, 1.5, -0.45], Tg = [x * 0.85 + 0.05, 1.0, z + 0.05];
  return { pos: P.map((v, i) => lerp(v, [2.25, 1.35, -1.75][i], sw)), tgt: Tg.map((v, i) => lerp(v, [0.15, 0.65, -2.6][i], sw)), fov: 42, f: lerp(Math.hypot(x * 0.3 + 1.1, z + 0.5), 2.2, sw), fov: 46, lift: lerp(LIFT, -0.02, sw) };
};

SHOT.s12 = (lt, d, part) => {   // 旧照片: 年轻的妈妈抱着哭闹的婴儿手忙脚乱 -> 现在, 鬓角有了白发
  HM.home.visible = true; drawWindow(HM.winTex, 'day', lt);
  putAt(PR.pbooks, -2.15, 0.745, -1.45, 0.3); putAt(PR.bottle, -2.75, 0.745, -1.3);
  if (part === 'old') {
    look('day'); G.uSepia.value = 0.6; G.uVig.value = 0.45; sunAt(6, 7, 6, -2, 0, -1); lamp(L1, -2.3, 2.3, -1.0, '#fff0d8', 0.9); lamp(L2, -3.0, 1.8, 0.8, '#fff4e6', 0.7, 5);
    const rock = Math.sin(lt * 3.2), ry = -0.82; HM.chairs.forEach(c => c.visible = false);
    place(ymom, -1.75, -0.8, ry).update(lt, { arm: [[0.7, 0.12, -0.5, 1.65], [0.62, 0.15, -0.5, 1.45]], spine: [0.05, 0.1 * rock, 0.05 * rock], head: [0.35, 0.12 * rock, 0.08], bob: 0.01 * Math.abs(rock) }, 'worried', { look: [0.1, -0.6] });
    // 婴儿横抱在怀里, 脸朝外 (对着镜头), 一边摇一边哄
    BABY.g.visible = true; between(BABY.g, ymom); BABY.g.rotation.set(-0.7, ry, 0.12 + 0.05 * rock, 'YXZ'); BABY.g.scale.setScalar(0.72); BABY.g.position.y += 0.06; BABY.g.position.x -= 0.11 * Math.cos(ry); BABY.g.position.z += 0.11 * Math.sin(ry);
    BABY.mouth.scale.set(1, 0.8 + 0.5 * Math.abs(Math.sin(lt * 6)), 0.4);
    say(ymom, '乖，不哭不哭……', 0.6, 3.4, lt, { dx: 60, size: 40 });
    tag(BABY.head, [0, 0.14, 0], '哇——', 0.3, lt, { size: 36, bg: '#ff8fab', dx: 90 });
    tag(PR.pbooks, [0, 0.25, 0], '育儿书', 1.2, lt, { size: 30, bg: 'rgba(90,60,40,0.85)' });
    L(() => { ctx.strokeStyle = 'rgba(255,250,240,0.95)'; ctx.lineWidth = 46; ctx.strokeRect(23, 23, W - 46, H - 46); pill('很多年前', 250, 330, 48, 'rgba(120,85,55,0.9)', '#fff8ec', lt); });
    L(() => { const f = 1 - Math.abs(lt - 4.7) / 0.2; if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(0, 0, W, H); } });   // 白闪切到现在
    return { pos: [-3.2, 1.7, 0.75], tgt: [-1.85, 1.0, -1.05], fov: 48, f: 2.4, lift: 0.04 };
  }
  L(() => { const f = 1 - Math.abs(lt - 4.7) / 0.2; if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(0, 0, W, H); } });
  look('eve'); G.uSepia.value = 0.25 * (1 - at(lt, 4.6, 6.5)); sunAt(6, 6, 6, -2, 0, -1); lamp(L1, -2.3, 2.3, -1.0, '#ffe0b0', 1.1);
  place(mom, -2.0, -2.15, 0.35).update(lt, { ...SIT, arm: [[0.85, 0.1, -0.4, 1.45], [0.85, 0.1, -0.4, 1.45]], head: [0.35, -0.1, 0.05] }, 'soft', { look: [0, -0.6], breath: 0.6 });
  between(PR.photo, mom); PR.photo.rotation.x = -0.5; PR.photo.position.y += 0.05;
  const k = at(lt, 4.6, d);
  tag(mom.head, [0.12, 0.08, 0], '白头发', 6.0, lt, { size: 28, bg: 'rgba(61,33,64,0.75)', dx: 120 });
  return { pos: [lerp(-1.45, -1.62, k), lerp(1.4, 1.32, k), lerp(-0.85, -1.35, k)], tgt: [-1.98, 1.2, -2.1], fov: lerp(36, 30, k), f: lerp(1.45, 0.9, k) };
};

SHOT.s13 = (lt, d, part) => {   // 厨房门口: 张嘴像要吼, 停住了, 轻声叫了一句 “妈”; 妈妈回过头
  HM.home.visible = true; look('eve'); sunAt(5, 6, -2, 2, 0, -4); drawWindow(HM.winTex, 'eve', lt);
  lamp(L1, 2.3, 2.15, -4.4, '#ffcf8a', 2.0, 6); lamp(L2, 2.4, 2.3, -1.5, '#fff0d8', 0.7);
  const turn = at(lt, 9.3, 10.2);
  place(mom, 2.2, -5.05, lerp(PI, 0.2 - PI * 0 + 0.15, turn) + (turn > 0 ? 0 : 0));
  mom.root.rotation.y = lerp(PI, 0.15, turn);
  mom.update(lt, { arm: [[0.7, 0.15, -0.3, 1.3], [0.75 + 0.1 * Math.sin(lt * 7) * (1 - turn), 0.15, 0, 1.2]], spine: [0.08 * (1 - turn), 0, 0], head: [0.15 * (1 - turn), 0, 0.12 * turn] }, turn < 0.5 ? 'neutral' : face2('soft', 'grin', at(lt, 10.2, 11.0)), { talk: lt > 10.6 && lt < 11.3 ? 0.6 : 0 });
  holdIn(mom, 1, PR.spatula, [0, -0.06, 0.03], [0.6, 0, 0]);
  steam.visible = true; steam.position.set(2.2, 1.05, -5.55); steam.scale.setScalar(1); steam.material.uniforms.uSize.value = 0.6;
  const walk = at(lt, 0, 1.6);
  const prep = at(lt, 1.8, 2.3) * (1 - at(lt, 3.5, 4.2));
  place(boy, 2.4, lerp(-1.4, -2.85, walk), PI);
  boy.update(lt, { ...(walk < 1 ? walkPose(lt * 6.5, 1 - at(lt, 1.3, 1.6)) : {}), arm: walk < 1 ? undefined : [[0.1 + 0.25 * prep, 0.2 + 0.15 * prep, 0, 0.3 + 0.4 * prep], [0.1 + 0.25 * prep, 0.2 + 0.15 * prep, 0, 0.3 + 0.4 * prep]], curl: [0.35 + 0.6 * prep, 0.35 + 0.6 * prep], spine: [-0.06 * prep, 0, 0], head: [-0.05 * prep + 0.1 * at(lt, 4.0, 5.0), 0, 0] },
    lt < 1.8 ? 'annoyed' : lt < 3.6 ? mixFace('annoyed', { ...mixFace('shout', 'shout', 0), mouth: [-0.4, 0.55] }, prep) : lt < 9.0 ? face2('soft', 'worried', 0.3) : face2('call', 'smile', at(lt, 10.0, 11.0)), { talk: lt > 9.05 && lt < 9.6 ? 0.4 : 0, breath: 1 + prep });
  L(() => { if (lt > 2.0 && lt < 3.5) { const [x, y] = proj(boy.head, [0, 0.3, 0]); ctx.globalAlpha = at(lt, 2.0, 2.3) * (1 - at(lt, 3.2, 3.5)); bubble('别……', clamp(x - 40, 200, 880), y, 50, lt - 2.0, '#ff8fab', '#fff'); ctx.globalAlpha = 1; } });
  say(boy, '妈。', 9.05, d + 3, lt, { dx: -30, size: 56, bg: '#fff4d6' });
  if (lt > 10.4) say(mom, '诶～', 10.6, d + 3, lt, { dx: 40, size: 48, bg: '#ffffff' });
  if (part === 'end' || lt > d) {
    hearts.forEach((h, i) => { const u = (lt * 0.25 + i / 14) % 1; h.visible = true; h.position.set(2.25 + (i % 2 ? 1 : -1) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.1))), 0.4 + u * 2.4, -4.0 + Math.cos(i) * 0.6); h.scale.setScalar(0.18 * Math.sin(PI * u) + 0.01); });
  }
  if (lt < 9.25) return { pos: [3.2, 1.55, -5.55], tgt: [2.35, 1.35, -3.1], fov: 36, f: 2.6 };
  const k = at(lt, 9.25, d + 3);
  return { pos: [2.85, 1.62, lerp(-1.75, -2.2, k)], tgt: [2.2, 1.38, -4.9], fov: 34, f: 2.9 };
};

// ------------------------------------------------------------------ 渲染
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
const LIFT = 0.11;   // 默认整体上移 11% 画面高度
function frameShot(name, lt, gt, d, idx, extra) {
  hideAll(); labels = []; shake = 0;
  const c = (name === 'end' ? SHOT.s13 : SHOT[name])(lt, d, extra);
  camera.fov = c.fov; camera.aspect = W / H; camera.updateProjectionMatrix();
  // 画面整体往上挪 (人物脸离开底部字幕区): 用 view offset 把取景框往下移, 画面内容就往上走
  const lift = c.lift ?? LIFT; if (lift) camera.setViewOffset(W, H, 0, lift * H, W, H); else camera.clearViewOffset();
  camPos.set(...c.pos); camTgt.set(...c.tgt);
  const push = 1 - 0.05 * clamp(lt / Math.max(d, 1)) - 0.035 * (1 - smooth(lt / 0.7));
  const dir = camPos.clone().sub(camTgt);
  const pos = camTgt.clone().add(dir.multiplyScalar(push));
  const amp = 0.012 + 0.006 * dir.length();
  pos.x += amp * Math.sin(gt * 0.7 + idx) + shake * 0.04 * Math.sin(gt * 61); pos.y += amp * 0.6 * Math.sin(gt * 1.1 + idx * 2) + shake * 0.03 * Math.sin(gt * 47);
  camera.position.copy(pos); camera.lookAt(camTgt); camera.updateMatrixWorld();
  dof(c.f ?? pos.distanceTo(camTgt));
  for (const p of [motes, rain, steam, burst]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt;
  composer.render();
  return labels;
}
const panelCanvas = document.createElement('canvas'); panelCanvas.width = W; panelCanvas.height = H;
function drawFrame(dstX, dstY, dstW, dstH) {   // 把渲染结果按目标框的比例居中裁切后画上去
  const src = renderer.domElement, sw = src.width, sh = src.height;
  const ar = dstW / dstH; let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; }
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, dstX, dstY, dstW, dstH);
}
function runLabels(lbs, region) {   // 在面板里画 2D 标签: 先变换到面板坐标
  if (!region) { lbs.forEach(f => f()); return; }
  const [x, y, w, h] = region; const s = w / W; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x, y - (H * s - h) / 2); ctx.scale(s, s); lbs.forEach(f => f()); ctx.restore();
}

window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SHOTS[i]; let lt = gt - STARTS[i];
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fbeef2'; ctx.fillRect(0, 0, W, H);
  if (sc.n === 's2') {
    // 三格: 每格 1080 宽, 依次从侧边滑进来; 第三格在吼之前放大到全屏
    const PH = 470, gap = 22, y0 = 150;
    const exp = at(lt, 2.1 + 5.6 - 0.35, 2.1 + 5.6 - 0.05);   // 5.6 秒后才有第三格; 7.4~7.7 秒放大
    const tA = lt, tB = lt - 3.1, tC = lt - 5.6;
    const slots = [['a', tA, 0], ['b', tB, 1], ['c', tC, 2]];
    if (exp < 1) {
      ctx.fillStyle = '#fbeef2'; ctx.fillRect(0, 0, W, H);
      for (const [k, t, j] of slots) { if (t < 0) continue;
        const slide = back(clamp(t / 0.4)), x = (1 - slide) * (j % 2 ? -W : W);
        let reg = [x + 30, y0 + j * (PH + gap), W - 60, PH];
        if (k === 'c' && exp > 0) reg = [lerp(reg[0], 0, exp), lerp(reg[1], 0, exp), lerp(reg[2], W, exp), lerp(reg[3], H, exp)];
        const lbs = frameShotPanel(k, Math.max(0, t), gt, i);
        ctx.save(); ctx.beginPath(); ctx.roundRect(reg[0] - 8, reg[1] - 8, reg[2] + 16, reg[3] + 16, 30); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.roundRect(...reg, 24); ctx.clip(); drawFrame(...reg); ctx.restore();
        runLabels(lbs, reg);
        const nm = ['同学', '老师', '妈妈'][j]; ctx.globalAlpha = 1 - exp; pill(nm, reg[0] + 80, reg[1] + 50, 30, ['#7aa0d8', '#6aa58a', '#ff6f91'][j], '#fff', t); ctx.globalAlpha = 1;
      }
    } else { const lbs = frameShotPanel('c', tC, gt, i); drawFrame(0, 0, W, H); runLabels(lbs); }
  } else {
    const extra = sc.n === 's12' ? (lt < 4.7 ? 'old' : 'now') : sc.n === 'end' ? 'end' : undefined;
    if (sc.n === 'end') lt += SHOTS[i - 1].d;
    const lbs = frameShot(sc.n, lt, gt, sc.n === 'end' ? SHOTS[i - 1].d : sc.d, i, extra);
    drawFrame(0, 0, W, H); runLabels(lbs);
    if (sc.n === 'end') lt -= SHOTS[i - 1].d;
  }
  // 结尾卡: 一句话 + 爱心
  if (sc.n === 'end' || (sc.n === 's13' && lt > sc.d - 0.01)) {
    const u = sc.n === 'end' ? lt : 0;
    topCard('最坏的脾气，\n往往给了最信任的人', u, 0.1, 99, { size: 72, y: 330 });
    ctx.globalAlpha = at(u, 1.0, 1.6); pill('下次想吼之前，先叫一声“妈” ♥', 540, 1580, 46, '#ff6f91', '#fff', u - 1.0); ctx.globalAlpha = 1;
  }
  if (sc.n === 's13') topCard('最坏的脾气，往往给了最信任的人', lt, 3.9, sc.d, { size: 56, y: 280 });
  drawCaptions(sc, lt, sc.n === 's2' && lt < 7.4 ? 1700 : 1440);
  pill('动画演绎', 120, 150, 24, 'rgba(255,255,255,0.65)', INK, 1);
  // 转场: 每个镜头开头从深色淡入; 最后淡出到白
  const fin = clamp(lt / 0.3);
  if (fin < 1 && i > 0 && sc.n !== 'end') { ctx.fillStyle = `rgba(30,16,36,${1 - fin})`; ctx.fillRect(0, 0, W, H); }
  if (i === SHOTS.length - 1 && lt > sc.d - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - sc.d + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
function frameShotPanel(k, t, gt, idx) {
  hideAll(); labels = []; shake = 0;
  const c = S2[k](t, gt);
  camera.clearViewOffset(); camera.fov = c.fov; camera.aspect = W / H; camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(...c.pos).sub(new THREE.Vector3(...c.tgt));
  const pos = new THREE.Vector3(...c.tgt).add(dir.multiplyScalar(1 - 0.04 * clamp(t / 3)));
  pos.x += 0.02 * Math.sin(gt * 0.9 + idx) + shake * 0.05 * Math.sin(gt * 61); pos.y += 0.015 * Math.sin(gt * 1.3) + shake * 0.03 * Math.sin(gt * 47);
  camera.position.copy(pos); camera.lookAt(...c.tgt); camera.updateMatrixWorld();
  dof(c.f ?? 3);
  for (const p of [motes, rain, steam, burst]) p.material.uniforms.uTime.value = gt;
  G.uTime.value = gt; composer.render();
  return labels;
}
window.__H = H_;
window.TOTAL = STARTS[STARTS.length - 1] + SHOTS[SHOTS.length - 1].d;
window.READY = true;
