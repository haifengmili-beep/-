// 第六集引擎: 渲染器 + 灯光 + 调色 + 巷子布景 + 2D 字幕层 + 小工具 (从第五集沿用)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, makeSparkles } from './util.js';
export const W = 1080, H = 1920;
export const SS = +(new URLSearchParams(location.search).get('ss') || 2);   // 超采样倍数: 3D 和文字都按 SS 倍分辨率画 (2 = 2160x3840)
export const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');
export const RED = '#e8455f', INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', ORANGE = '#ef8a2c';
// ------------------------------------------------------------------ renderer
// 阴影采样 17 次 -> 5 次 (软件渲染提速)
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], i = c.indexOf('shadow = ('), j = c.indexOf(') * ( 1.0 / 17.0 );'); if (i < 0 || j < 0) throw new Error('shadow chunk'); const q = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + texelSize * vec2( ${x}, ${y} ), shadowCoord.z )`; THREE.ShaderChunk[k] = c.slice(0, i) + 'shadow = (' + [q('0.0', '0.0'), q('-0.9', '-0.4'), q('0.4', '-0.9'), q('0.9', '0.4'), q('-0.4', '0.9')].join(' + ') + ') * 0.2;' + c.slice(j + ') * ( 1.0 / 17.0 );'.length); }
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
export const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2;
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: +(new URLSearchParams(location.search).get('aa') || 0) }));
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95); composer.addPass(bloom); bloom.setSize(W / 2, H / 2);   // 泛光很弱, 小尺寸算就够
composer.addPass(new OutputPass());
// 调色: 压黑场 + S 曲线 + 饱和度 (去掉画面上那层发白的"反光"), 再轻微锐化
export const gradeP = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, heat: { value: 0 }, time: { value: 0 } },   // heat: 热浪扭曲
  vertexShader: `varying vec2 vUv0; void main(){ vUv0 = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float heat, time; varying vec2 vUv0;
    void main(){ vec2 vUv = vUv0 + heat*vec2(sin(vUv0.y*85.0 + time*7.0) + 0.6*sin(vUv0.y*37.0 - time*4.0), 0.4*sin(vUv0.x*40.0 + time*5.0))*(0.35 + smoothstep(0.1, 0.45, abs(vUv0.x - 0.42))); vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 b = (texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv-vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb + texture2D(tDiffuse, vUv-vec2(0.,px.y)).rgb)*0.25;
      c = clamp(c + (c - b)*0.35, 0.0, 1.0);
      c = clamp((c - 0.015)/0.985, 0.0, 1.0);
      c = mix(c, c*c*(3.0-2.0*c), 0.25);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = clamp(mix(vec3(l), c, 1.12), 0.0, 1.0);
      gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(gradeP); export const gradeU = gradeP.uniforms;
export const out = document.getElementById('out'); out.width = W * SS; out.height = H * SS; export const ctx = out.getContext('2d'); ctx.scale(SS, SS); ctx.imageSmoothingQuality = 'high';

export const hemi = new THREE.HemisphereLight('#fff4ea', '#c99bb8', 1.5); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.setScalar(+(new URLSearchParams(location.search).get('sm') || 4096));
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
export const amb = new THREE.AmbientLight('#ffffff', +(new URLSearchParams(location.search).get('amb') || 0.62)); scene.add(amb);   // 代替非金属的环境反射
export const warm = new THREE.PointLight('#ffc98a', 0, 12, 1.6); scene.add(warm);
export const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
export const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };
export const basic = (map, o = {}) => new THREE.MeshBasicMaterial({ map, ...o });
export const plane = (w, h, mat) => mesh(new THREE.PlaneGeometry(w, h), mat, false, true);

export const label = (w, h, pw, ph, draw, o = {}) => { const m = plane(pw, ph, std('#ffffff', { map: canvasTex(w, h, draw), roughness: 0.9, ...o })); m.castShadow = false; return m; };
export const zh = (g, s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px "WenQuanYi Zen Hei"`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
export const at = (m, x, y, z, p) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
export const boards = (c1, c2, n = 8) => { const t = canvasTex(64, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < n; i++) g.fillRect(0, i * h / n, w, 3); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export const winLight = new THREE.PointLight('#dff1ff', 0, 9, 1.5); scene.add(winLight);
// ------------------------------------------------------------------ 巷子: 左边是咖啡店正面 (z=-1.4, 到 x=0.3 为止), 右边巷子一直通到天边
export const lane = new THREE.Group(); scene.add(lane); export const whiteClouds = new THREE.Group(), grey = new THREE.Group(), flags = []; export let cloudM, laneTable; export const LX = 0.3, RX = 2.75;
{
  const brick = (h1, s1, l1) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = `hsl(${h1},${s1 - 6}%,${l1 - 13}%)`; g.fillRect(0, 0, w, h); const r = rng(4); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = `hsl(${h1 + r() * 7},${s1 + r() * 8}%,${l1 + r() * 7}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const bt = brick(8, 58, 52), bw = (w, h, x, y, z, ry = 0, tex = bt) => { const m = plane(w, h, std('#ffffff', { map: tex.clone() })); m.material.map.repeat.set(w / 1.7, h / 1.7); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; lane.add(m); return m; };
  const st = canvasTex(256, 256, g => { g.fillStyle = '#a89a9c'; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 256; x += 48) { g.fillStyle = `hsl(${20 + r() * 20},${12 + r() * 8}%,${70 + r() * 10}%)`; g.beginPath(); g.roundRect(x + 2, y + 2, 44, 28, 7); g.fill(); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(12, 20); const fl = plane(26, 44, std('#ffffff', { map: st })); fl.rotation.x = -Math.PI / 2; fl.position.z = -12; lane.add(fl);
  bw(9, 5.2, LX - 4.5, 2.6, -1.4); bw(26, 5.2, LX, 2.6, -14.4, Math.PI / 2, brick(24, 62, 60)); bw(34, 4.6, RX, 2.3, -11, -Math.PI / 2, brick(200, 34, 60));
  at(box(9.2, 0.2, 0.5, '#fff1dc', 0.04), LX - 4.5, 5.2, -1.4, lane); at(box(0.3, 0.18, 26, '#fff1dc', 0.04), LX, 5.2, -14.4, lane); at(box(0.3, 0.18, 34, '#fff1dc', 0.04), RX + 0.05, 4.6, -11, lane);
  // 涂鸦墙 + 小店招牌, 沿着巷子往里
  const art = (x, z, w, h, y, ry, c, draw) => { const m = label(300, 300 * h / w, w, h, (g, W1, H1) => { g.fillStyle = c; g.fillRect(0, 0, W1, H1); draw(g, W1, H1); }); m.rotation.y = ry; at(m, x, y, z, lane); };
  art(RX - 0.02, -4.4, 4.4, 3.0, 2.0, -Math.PI / 2, '#ffd23a', (g, w, h) => { g.fillStyle = '#ff7fa6'; g.beginPath(); g.arc(w * 0.72, h * 0.6, 62, 0, 7); g.fill(); g.beginPath(); g.moveTo(w * 0.53, h * 0.5); g.lineTo(w * 0.56, h * 0.1); g.lineTo(w * 0.7, h * 0.35); g.moveTo(w * 0.74, h * 0.35); g.lineTo(w * 0.88, h * 0.1); g.lineTo(w * 0.91, h * 0.5); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * 0.6, h * 0.5, 26, 30); g.fillRect(w * 0.76, h * 0.5, 26, 30); g.fillStyle = INK; g.fillRect(w * 0.63, h * 0.52, 14, 22); g.fillRect(w * 0.79, h * 0.52, 14, 22); zh(g, '喵', w * 0.24, h * 0.66, 100, '#468cd6'); });
  art(RX - 0.02, -10.5, 5, 3.0, 2.0, -Math.PI / 2, '#ff9fc2', (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#468cd6', '#ffd23a', '#7ed08a', '#fff', '#8464c4', '#ff7a3c'][i]; g.beginPath(); g.arc(40 + i * 45, h * (0.35 + 0.3 * (i % 2)), 34, 0, 7); g.fill(); } });
  art(LX + 0.02, -6, 5, 2.6, 1.9, Math.PI / 2, '#5bbfa5', (g, w, h) => { zh(g, 'MELB', w / 2, h * 0.62, 90, '#fff'); });
  for (const [x, z, c] of [[LX + 0.5, -8, '#e8588a'], [RX - 0.5, -7, '#468cd6'], [LX + 0.5, -14, '#ffb02e'], [RX - 0.5, -15, '#7e63c8']]) { at(box(0.9, 0.08, 1.8, c, 0.03), x, 2.9, z, lane); at(box(0.8, 0.5, 0.1, '#fff7e8', 0.03), x, 3.5, z, lane); }
  // 天边: 彩色小楼
  { const r = rng(41), cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882']; for (let i = 0; i < 9; i++) { const h = 1.8 + r() * 2.4; at(box(1.5, h, 1.5, cols[i % 6], 0.04), -5 + i * 1.55, h / 2, -29, lane); } }
  // 横拉的彩旗 + 灯串
  for (const [z, y] of [[-3.2, 4.5], [-8, 4.6]]) for (let i = 0; i < 9; i++) { const u = i / 8, f = mesh(new THREE.ConeGeometry(0.16, 0.34, 3), std(['#e8455f', '#ffffff', '#3f9a62', '#ffd23a'][i % 4])); f.scale.z = 0.2; f.rotation.x = Math.PI; const p = new THREE.Group(); at(p, lerp(LX, RX, u), y - 0.55 * Math.sin(Math.PI * u), z, lane); at(f, 0, -0.16, 0, p); flags.push(p); }
  // 店面: 窗 / 雨棚 / 门 + 花环 / 招牌 / 小黑板 / 温度计
  at(box(1.9, 1.9, 0.12, '#2f6f5e', 0.03), -2.75, 2.15, -1.38, lane); at(plane(1.66, 1.66, std('#ffd98f', { emissive: new THREE.Color('#ffb84a'), emissiveIntensity: 0.35 })), -2.75, 2.15, -1.31, lane); for (const [w, h] of [[0.07, 1.7], [1.7, 0.07]]) at(box(w, h, 0.05, '#2f6f5e', 0.01), -2.75, 2.15, -1.29, lane); for (let i = 0; i < 6; i++) { const s = at(box(0.38, 0.09, 0.95, i % 2 ? '#ffffff' : '#e0344a', 0.02), -3.7 + i * 0.38, 3.32, -0.98, lane); s.rotation.x = 0.42; }
  at(box(1.5, 2.9, 0.12, '#2f6f5e', 0.03), -5.0, 1.45, -1.36, lane); at(box(1.1, 1.3, 0.06, '#bfe0f2', 0.03), -5.0, 2.0, -1.28, lane); { const w = mesh(new THREE.TorusGeometry(0.34, 0.12, 10, 26), std('#3f9a62')); at(w, -5.0, 2.1, -1.18, lane); for (let i = 0; i < 7; i++) at(mesh(new THREE.SphereGeometry(0.06, 10, 8), std(i % 2 ? '#ffd23a' : '#e8455f')), -5 + 0.34 * Math.cos(i * 0.9), 2.1 + 0.34 * Math.sin(i * 0.9), -1.05, lane); }
  const sg = label(520, 130, 2.9, 0.72, (g, w, h) => { g.fillStyle = '#2d3a34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c98a3a'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); zh(g, 'COFFEE 咖啡', w / 2, 90, 68, '#ffe7a6'); }); at(sg, -2.9, 4.35, -1.36, lane);
  // 户外桌凳
  laneTable = new THREE.Group(); at(laneTable, 1.55, 0, -2.4, lane); { const c = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 32), std('#ffffff')); at(c, 0, 1.05, 0, laneTable); at(box(0.1, 1.05, 0.1, '#4a3a48', 0.02), 0, 0.52, 0, laneTable); const b = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24), std('#4a3a48')); at(b, 0, 0.04, 0, laneTable); for (const x of [-0.85, 0.85]) { const s = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 20), std('#e8588a')); at(s, x, 0.62, 0.1, laneTable); at(box(0.08, 0.6, 0.08, '#4a3a48', 0.02), x, 0.3, 0.1, laneTable); } }
  // 云: 白的在天上飘, 灰的从巷子尽头压过来
  lane.add(whiteClouds, grey); const wm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35 }); cloudM = std('#8a90a8', { emissive: new THREE.Color('#5c6072'), emissiveIntensity: 0.45 }); const sg_ = new THREE.SphereGeometry(1, 20, 14); { const r = rng(5); for (const [x, y, z] of [[-5, 13, -36], [3.5, 14.5, -38], [9, 11, -40]]) for (let i = 0; i < 6; i++) { const s = mesh(sg_, wm, false, false); s.scale.set(1.5 + r(), 0.7 + r() * 0.5, 1); at(s, x + (i - 2.5) * 0.9, y + r() * 0.7, z, whiteClouds); } for (let i = 0; i < 90; i++) { const s = mesh(sg_, cloudM, false, false), q = 0.9 + r() * 0.9; s.scale.set(q * 1.6, q, 1.2); at(s, (r() - 0.5) * 30, r() * 4.4, r() * 2, grey); } }
}
// k: 灰云推进 0..1
export function clouds(k, t) { grey.visible = k > 0.001; grey.position.set(0.9 + 0.3 * Math.sin(t * 0.3), lerp(1.2, 4.5, k), -36); grey.scale.set(1, lerp(0.35, 3.3, k), 1); whiteClouds.position.x = (t * 0.12) % 6; whiteClouds.visible = k < 0.8; }
export const cR = Array.from({ length: 60 }, (_, i) => { const r = rng(i * 97 + 13); r(); return [r(), r(), r(), r()]; });
export const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
export const steams = []; for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); steams.push(s); } let sN = 0;
export const leaves = Array.from({ length: 26 }, (_, i) => { const m = box(0.16, 0.02, 0.1, ['#e2983a', '#7bbf5a', '#d9653a', '#ffffff'][i % 4], 0.008); scene.add(m); return m; });
export const sparkle = makeSparkles(90, [14, 8, 12], '#fff4fa', 0.9 * SS, 7, 0.12); scene.add(sparkle);
// ------------------------------------------------------------------ 2D 叠加层
export function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
export function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
export function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
export function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  const k = back(age / 0.3); size *= k; if (size < 4) return; y += 5 * Math.sin(age * 3);
  const [l1, l2] = s.split('\n'), s2 = size;
  ctx.font = `${size}px ${FONT}`; let w = ctx.measureText(l1).width; if (l2) { ctx.font = `${s2}px ${FONT}`; w = Math.max(w, ctx.measureText(l2).width); }
  w += size * 1.2; const h = size * 1.7 + (l2 ? s2 * 1.25 : 0); if (l2) y -= s2 * 0.6;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16); y = Math.max(y, 640);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, size * 0.68); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 14 * k, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 22 * k); ctx.lineTo(x + 14 * k, y + h / 2 - 2); ctx.fill();
  txt(l1, x, y + 2 - (l2 ? s2 * 0.6 : 0), size, fg); if (l2) txt(l2, x, y + size * 0.62, s2, fg);
}
export const v3 = new THREE.Vector3();
export function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

export function drawScreenText(sc, lt) {   // 屏幕字: 画面上三分之一
  let s = sc.scr, t0 = 0.25; if (Array.isArray(s)) { let c = null; for (const q of s) if (lt >= q[0]) c = q; if (!c) return; [t0, s] = c; } if (!s) return;
  const lines = s.split('\n'); const age = lt - t0; if (age < 0) return;
  const k = back(age / 0.35), y = (sc.scrY || 520) + 5 * Math.sin(age * 2.6);
  let fs = 50; ctx.font = `${fs}px ${FONT}`; while (fs > 26 && ctx.measureText(lines[0]).width > 940) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const fs2 = Math.min(fs * 0.72, 34);
  ctx.save(); ctx.translate(540, y); ctx.scale(k, k);
  ctx.font = `${fs}px ${FONT}`; let w = ctx.measureText(lines[0]).width; if (lines[1]) { ctx.font = `${fs2}px ${FONT}`; w = Math.max(w, ctx.measureText(lines[1]).width); }
  const h = fs * 1.5 + (lines[1] ? fs2 * 1.4 : 0);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(-w / 2 - 34, -h / 2, w + 68, h, 30); ctx.fill();
  ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.roundRect(-w / 2 - 34, -h / 2, 14, h, [30, 0, 0, 30]); ctx.fill();
  txt(lines[0], 0, lines[1] ? -fs2 * 0.6 : 2, fs, INK);
  if (lines[1]) txt(lines[1], 0, fs * 0.55 + 4, fs2, '#8a5a7a');
  ctx.restore();
}
export function wrapLines(s, fs, maxW) {
  if (s.includes('\n')) return s.split('\n');   // 手动换行: 不拆开英文短语
  ctx.font = `${fs}px ${FONT}`; if (ctx.measureText(s).width <= maxW) return [s];
  let best = Math.floor(s.length / 2), bd = 1e9;
  for (let i = 4; i < s.length - 3; i++) { if ('，。、：, '.includes(s[i - 1])) { const d = Math.abs(i - s.length / 2); if (d < bd) { bd = d; best = i; } } }
  return [s.slice(0, best).trim(), s.slice(best).trim()];
}
export function drawCaption(sc, rt) {   // 字幕: 按时间点逐句出现 (芒果的内心独白)
  let i = -1; sc.cap.forEach((c, k) => { if (rt >= c[0]) i = k; });
  if (i < 0) return;
  const [t0, cn, en] = sc.cap[i], u = rt - t0;
  const lines = wrapLines(cn, 62, 980);
  const y0 = 1395 - (lines.length - 1) * 38;
  lines.forEach((l, j) => { const a = u - j * 0.1; if (a > 0) txt(l, 540, y0 + j * 80, Math.max(8, 62 * back(a / 0.3)), '#ffe14a', '#5a2a48', 14); });
  let ew = 40; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1010) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (u > 0.15) txt(en, 540, y0 + lines.length * 80 - 12, ew, '#fff', INK, 9);
}
// 盖章: 从大往下砸, 微微倾斜, 红框
export function stamp(s, x, y, age, col = '#e8455f', size = 70, rot = -0.12) {
  if (age < 0) return;
  const k = age < 0.18 ? lerp(2.4, 0.92, age / 0.18) : 0.92 + 0.08 * back((age - 0.18) / 0.25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.globalAlpha = clamp(age / 0.1);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 0.9, h = size * 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 10); ctx.stroke();
  txt(s, 0, 4, size, col);
  ctx.restore(); ctx.globalAlpha = 1;
}
export const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
export function phoneCard(age, x, y, w, h, title, col, draw) {   // 手机屏幕 (中心 x,y)
  if (age < 0) return; const k = back(age / 0.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 2)); ctx.scale(k, k);
  rr(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 46, '#2b2533'); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.clip(); ctx.fillStyle = '#f4f1fa'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, 74); if (title) txt(title, 0, -h / 2 + 39, 34, '#fff'); draw(-w / 2, -h / 2 + 74); ctx.restore();
}
export { THREE };
