// 《咋看咋稀罕》 银虎斑母子散步 15 秒 — window.renderAt(t) 决定性渲染一帧
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, rng, makeCat } from './cat.js';
const W = 1080, H = 1920, FONT = 'Kuaile, "WenQuanYi Zen Hei"', DUR = 15, TAU = Math.PI * 2;
await document.fonts.load(`80px ${FONT}`, '咋看稀罕妈儿子');
const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 300), scene = new THREE.Scene();
scene.fog = new THREE.Fog('#f0b060', 14, 75);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .28, .6, .85)); composer.addPass(new OutputPass());
const out = document.getElementById('out'), ctx = out.getContext('2d');
const SUN = new THREE.Vector3(.5, .52, -.8);
const sun = new THREE.DirectionalLight('#ffb765', 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -.001;
sun.position.copy(SUN).multiplyScalar(14); { const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 1; c.far = 40; } scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#ffd9a8', '#8a5a48', 1.5));

// ------------------------------------------------ 贴图 (预先虚化 = 浅景深)
function tex(w, h, draw, blur = 0) {
  const a = document.createElement('canvas'); a.width = w; a.height = h; draw(a.getContext('2d'), w, h); let c = a;
  if (blur) { c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.filter = `blur(${blur}px)`; g.drawImage(a, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const plane = (w, h, t, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, ...o })); m.position.set(x, y, z); scene.add(m); return m; };
// 天空 + 楼群
plane(78, 78, tex(1024, 1024, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h * .62); s.addColorStop(0, '#e8862c'); s.addColorStop(.5, '#ffb244'); s.addColorStop(1, '#ffd27a'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const r = rng(12); for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) { const x = i * 82 - 20 + r() * 30, bw = 50 + r() * 50, bh = (k ? 90 : 170) + r() * 130 - (i == 7 ? 120 : 0); g.fillStyle = k ? `rgba(150,96,66,.75)` : `rgba(214,146,88,.65)`; g.fillRect(x, 600 - bh, bw, bh + 60); g.fillStyle = 'rgba(255,226,150,.5)'; for (let j = 0; j < 9; j++) g.fillRect(x + 6 + r() * (bw - 14), 600 - r() * bh, 6, 8); }
  g.fillStyle = '#8a6038'; g.fillRect(0, 610, w, h);
}, 7), 0, 9, -72).renderOrder = -20;
const glow = tex(256, 256, (g) => { const a = g.createRadialGradient(128, 128, 0, 128, 128, 128); a.addColorStop(0, 'rgba(255,240,190,1)'); a.addColorStop(.18, 'rgba(255,190,80,.75)'); a.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); });
const sunSp = plane(46, 46, glow, 9, 19, -70, { blending: THREE.AdditiveBlending }); sunSp.renderOrder = -19;

// 树: 画好枝干和叶团, 按远近虚化
const treeTex = (seed, blur, dark) => tex(1024, 1024, (g) => {
  const r = rng(seed); g.lineCap = 'round'; const tips = []; g.translate(512, 1024); g.scale(.68, .68); g.translate(-512, -1024);
  const br = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; g.strokeStyle = dark ? '#452b1c' : '#5c3b25'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + (r() - .5) * 26, (y + Y) / 2, X, Y); g.stroke(); if (d < 4) tips.push([X, Y]); if (d > 0) { const n = d > 3 ? 3 : 2; for (let i = 0; i < n; i++) br(X, Y, a + (i - (n - 1) / 2) * (.62 + r() * .3) + (r() - .5) * .25, l * (.7 + r() * .12), w * .62, d - 1); } };
  br(512, 1024, -Math.PI / 2 + .04, 330, 62, 5);
  const cols = ['#5c4320', '#7a5626', '#a0702b', '#c98c33', '#eab04a', '#ffd67a'];
  for (let k = 0; k < 6; k++) for (const [x, y] of tips) for (let i = 0; i < 7; i++) { const a = r() * TAU, d = r() * 74; g.fillStyle = cols[Math.min(5, Math.max(0, k + (r() * 2 - 1 | 0)))]; g.globalAlpha = .85; const s = 7 + r() * 9 - k * .5; g.beginPath(); g.ellipse(x + Math.cos(a) * d + k * 5, y + Math.sin(a) * d * .8 - k * 7, s, s * .6, r() * 3, 0, TAU); g.fill(); }
}, blur);
const TT = [treeTex(3, 5, 1), treeTex(8, 9, 0), treeTex(21, 13, 0)];
const movers = [];  // 随步行缓慢后退的物体 [mesh, z0]
const mv = (m, z) => { movers.push([m, z]); return m; };
for (const [x, z, s, k] of [[-4.2, -5, 14, 0], [6.2, -7, 11, 1], [-7.2, -15, 15, 1], [9.4, -19, 13, 2], [-10.5, -26, 16, 2], [13.5, -33, 14, 2], [-14, -38, 18, 2], [-4.4, 7, 13.5, 0], [6, 4.5, 11, 0]]) mv(plane(s, s, TT[k], x, s / 2 - .5, z), z).userData.tree = 1;
// 灌木
const bush = (seed, bl) => tex(512, 384, (g) => { const r = rng(seed); for (let k = 0; k < 6; k++) for (let i = 0; i < 420; i++) { const a = Math.PI * (1 + r()), d = Math.sqrt(r()); g.fillStyle = ['#33301a', '#453f1f', '#5a5026', '#77652c', '#a98a36', '#ecbb55'][k]; g.globalAlpha = k > 3 ? .5 : .9; if (k > 3 && r() > .35) continue; g.beginPath(); g.ellipse(256 + Math.cos(a) * d * 215 + k * 4, 350 + Math.sin(a) * d * 270 - k * 7, 11, 7, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }, bl);
const BU = [bush(4, 3), bush(7, 5)];
for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const z = 4 - i * 3.6 - (s > 0 ? 1.5 : 0); mv(plane(4.2, 3, BU[i > 3 ? 1 : 0], s * (4.0 + (i % 3) * .3), 1.15, z), z); }

// 地面: 石板路, 路两侧草地
const paveT = tex(1024, 1024, (g, w, h) => {
  const r = rng(9); g.fillStyle = '#5f4838'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 341 + (j % 2) * 170, y = j * 256, l = 60 + r() * 9; g.fillStyle = `hsl(${27 + r() * 6},${13 + r() * 6}%,${l + 8}%)`; g.beginPath(); g.roundRect(x + 5, y + 5, 331, 246, 12); g.fill(); g.strokeStyle = 'rgba(255,235,200,.35)'; g.lineWidth = 3; g.stroke(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(80,50,35,.13)' : 'rgba(255,235,205,.13)'; const s = 1 + r() * 5; g.fillRect(r() * w, r() * h, s, s); }
  for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6); g.fillStyle = ['#d99a35', '#b8702a', '#efc052'][i % 3]; g.beginPath(); g.ellipse(0, 0, 15, 7, 0, 0, TAU); g.fill(); g.restore(); }
}); paveT.wrapS = paveT.wrapT = THREE.RepeatWrapping; paveT.repeat.set(1.5, 20);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 80), new THREE.MeshStandardMaterial({ map: paveT, roughness: .72 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -28); ground.receiveShadow = true; scene.add(ground);
const grassT = tex(512, 512, (g, w, h) => { const r = rng(2); g.fillStyle = '#7c7a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = ['#5f6428', '#939040', '#c2a548', '#6f7230'][i % 4]; g.fillRect(r() * w, r() * h, 3, 8 + r() * 10); } }, 1); grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(8, 20);
for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(32, 80), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(s * 19, -.02, -28); m.receiveShadow = true; scene.add(m); const c = new THREE.Mesh(new THREE.BoxGeometry(.22, .2, 80), new THREE.MeshStandardMaterial({ color: '#cda98a', roughness: .9 })); c.position.set(s * 3.1, .06, -28); c.receiveShadow = true; scene.add(c); }

// 光斑
const disc = tex(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 60); a.addColorStop(0, 'rgba(255,255,255,.72)'); a.addColorStop(.8, 'rgba(255,255,255,.85)'); a.addColorStop(.93, 'rgba(255,255,255,.95)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
const bok = []; const B = (x, y, z, s, c, a, move = true) => { const m = plane(s, s, disc, x, y, z, { blending: THREE.AdditiveBlending, color: c, opacity: a }); bok.push([m, a, bok.length * 1.7]); if (move) mv(m, z); };
{ const r = rng(77);
  for (let i = 0; i < 46; i++) { const k = i / 46; B(-2.75 - .5 * Math.sin(k * 9) - r() * .3, .8 + (k * 5 % 1) * 2.4, 3 - k * 16, .09 + r() * .12, '#ffca6a', .6); }
  for (let i = 0; i < 40; i++) B((r() - .5) * 22, 3 + r() * 9, -22 - r() * 22, .35 + r() * .65, ['#ffd98c', '#ffb65a', '#fff0bf'][i % 3], .16 + r() * .16);
  for (const [x, y, c] of [[-.95, 3.9, '#ff4a38'], [.3, 3.55, '#ff5040'], [-.5, 2.95, '#58c79a'], [1.0, 1.3, '#ffe9b8'], [1.7, 1.3, '#ffe9b8'], [-1.6, 1.4, '#ff6a50'], [3.2, 1.4, '#ffe9b8']]) B(x, y, -26, .62, c, .75, false); }
// 飘叶与浮尘
const leafT = tex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 4); g.quadraticCurveTo(62, 30, 32, 60); g.quadraticCurveTo(2, 30, 32, 4); g.fill(); g.strokeStyle = 'rgba(120,60,20,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 58); g.stroke(); });
const leaves = []; { const r = rng(5); for (let i = 0; i < 20; i++) { const m = plane(.15, .19, leafT, 0, 0, 0, { color: ['#f0a838', '#d9822b', '#ffcf5a'][i % 3], side: THREE.DoubleSide, depthWrite: true, alphaTest: .4 }); leaves.push([m, r() * 6 - 3, r() * 7, -4 + r() * 8.5, .5 + r() * .4, r() * 9]); } }
const dust = []; { const r = rng(15); for (let i = 0; i < 45; i++) { const s = .02 + r() * .05; dust.push([plane(s, s, glow, 0, 0, 0, { blending: THREE.AdditiveBlending, opacity: .8 }), r() * 5 - 2.5, r() * 5, r() * 7 - 3, r() * 9]); } }

// ------------------------------------------------ 角色
const CALICO = new URLSearchParams(location.search).get('coat') === 'calico';
const mom = makeCat({ coat: CALICO ? 1.3 : 0, iris: [.46, .60, .16], iris2: [.17, .27, .06], pupil: .070, sun: SUN, off: 0, tailSide: -.03 }), son = makeCat({ coat: CALICO ? 2.9 : 0, flip: -1, iris: [.95, .55, .08], iris2: [.48, .19, .02], pupil: .045, sun: SUN, off: 2.2, tailSide: .03 });
mom.grp.position.set(-.80, 0, 0); son.grp.position.set(.80, 0, 0); son.grp.scale.setScalar(1.07); scene.add(mom.grp, son.grp);

// 关键帧插值: [[t, 值], ...]
const K = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks[ks.length - 1][1]; };
const pulse = (t, a, b, r = .22) => smooth((t - a) / r) * (1 - smooth((t - b) / r));
const blink = (t, ts) => { let b = 0; for (const x of ts) b = Math.max(b, 1 - clamp(Math.abs(t - x) / .11)); return b; };
const PH = 1 / 1.25;
function act(t) {
  // 妈妈: 看儿子 → 摸头 → 大笑 → 亲脸 → 再笑
  const laugh = Math.max(pulse(t, 7.0, 9.1), pulse(t, 13.75, 16)), pat = pulse(t, 2.5, 4.75, .5), kiss = pulse(t, 10.35, 12.1, .45);
  const hap = Math.max(laugh, pulse(t, 2.9, 4.5), pulse(t, 10.55, 12.05));
  const lb = laugh * Math.sin(t * 21), patW = Math.sin((t - 2.9) * TAU * 1.45) * pulse(t, 2.95, 4.55);
  const mo = Math.max(0, 1.03 * (1 - hap) * (1 - blink(t, [1.35, 5.9, 9.75])));
  mom.pose({ t, phase: t * PH, yaw: lerp(.78, .16, laugh) + .05 * Math.sin(t * 1.3), headPitch: lerp(-.13, -.06, laugh) - .05 * kiss, roll: -.05 + .035 * Math.sin(t * 1.7) + .03 * lb - .10 * pat - .1 * kiss, lean: -.05 * pat - .13 * kiss + .012 * lb, rise: .05 * pat + .1 * kiss + .018 * Math.abs(lb), neck: -.1 * kiss, hx: .26 * kiss, hz: .12 * kiss,
    arm: pat, armT: new THREE.Vector3(1.31 + .07 * patW, 3.44 + .07 * Math.abs(patW), .42), pawRoll: -.9, earFlat: .35 * laugh,
    eye: [mo, 0, 1, 1], look: [.75 * (1 - laugh), .2], mouth: [1, laugh * (.86 + .14 * Math.sin(t * 21)), lerp(.17, .2, laugh)] });
  // 儿子: 面无表情; 被摸/被亲眯眼; 斜眼嫌弃; 最后偷偷笑
  const side = Math.max(pulse(t, 5.1, 6.7, .3), pulse(t, 12.35, 13.3, .25)), sq = Math.max(pulse(t, 2.85, 4.7), pulse(t, 10.7, 12.1)), soft = smooth((t - 13.45) / .5);
  const press = pulse(t, 2.95, 4.55), so = Math.max(0, lerp(.8, .92, soft) * (1 - sq) * (1 - blink(t, [1.9, 7.9, 9.4, 14.2])));
  son.pose({ t, phase: t * PH + .5, yaw: -.36 * side + .08 * Math.sin(t * .9) * (1 - side) - .22 * soft, headPitch: .06 + .07 * press - .03 * Math.abs(patW) * press, roll: .02 * patW + .07 * pulse(t, 10.7, 12.0) * -1 + .03 * side, lean: -.02 * press - .05 * pulse(t, 10.7, 12.0), rise: -.05 * press + .02 * patW * press, earFlat: Math.max(sq * .9, side * .35),
    eye: [so, lerp(.27, .0, soft), lerp(-.9, 1, soft), lerp(.022, .1, soft)], look: [-.95 * side - .55 * soft, lerp(-.05, .1, soft)], mouth: [lerp(-1, .85, soft), 0, lerp(.105, .15, soft)] });
}

// ------------------------------------------------ 2D 文字
const star = (x, y, s, a) => { if (s <= 0) return; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = '#ffe58a'; ctx.shadowColor = '#ffb93c'; ctx.shadowBlur = 14; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .28 : s, k = i * Math.PI / 4; ctx.lineTo(Math.sin(k) * r, -Math.cos(k) * r); } ctx.fill(); ctx.restore(); };
const heart = (x, y, s, a, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(0, .9); ctx.bezierCurveTo(-1.5, -.1, -.9, -1.1, 0, -.45); ctx.bezierCurveTo(.9, -1.1, 1.5, -.1, 0, .9); ctx.lineWidth = .28; ctx.strokeStyle = '#fff6e4'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = '#ff5f7c'; ctx.fill(); ctx.restore(); };
const layers = (s, x, y, size, ls, fill) => { ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; for (const [c, w, dy = 0] of ls) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.strokeText(s, x, y + dy); } ctx.fillStyle = fill; ctx.fillText(s, x, y); };
const v = new THREE.Vector3(), proj = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
function overlay(t) {
  const chars = [...'咋看咋稀罕']; // 标题: 逐字弹出 + 轻轻波浪
  for (const pass of [0, 1, 2]) chars.forEach((c, i) => {
    const a = back((t + .25 - i * .07) / .4); if (a <= .01) return; ctx.save(); ctx.translate(540 + (i - 2) * 148, 245 + 7 * Math.sin(t * 2.6 - i * .7)); ctx.rotate((i % 2 ? .035 : -.035)); ctx.scale(a, a);
    const g = ctx.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#fffdf0'); g.addColorStop(1, '#ffdf8e');
    layers(c, 0, 0, 158, pass === 0 ? [['#fff3d2', 62, 5]] : pass === 1 ? [['#c4573f', 44, 4]] : [['#6b2a26', 18, 3]], pass === 2 ? g : 'rgba(0,0,0,0)'); ctx.restore();
  });
  [[112, 180, 30], [140, 335, 17], [972, 168, 21], [962, 340, 32], [540, 112, 17]].forEach(([x, y, s], i) => star(x, y, s * (.65 + .35 * Math.sin(t * 4 + i * 2)), .95));
  for (const [s, c, dx] of [['妈妈', mom, 0], ['儿子', son, .02]]) {
    const p = c.hg.getWorldPosition(new THREE.Vector3()), [x, y] = proj(p.x * .85 + dx, p.y + 1.02, p.z), a = back((t - .15) / .4); if (a <= .01) continue;
    const Y = y + 5 * Math.sin(t * 2.2 + dx * 99); ctx.save(); ctx.translate(x, Y); ctx.scale(a, a); layers(s, 0, 0, 88, [['#3b2119', 20, 3]], '#fff4d6'); ctx.restore();
    star(x + 118, Y - 26, 17 * (.6 + .4 * Math.sin(t * 5 + x)), 1); star(x - 116, Y + 24, 13 * (.6 + .4 * Math.cos(t * 4 + x)), 1);
  }
  const hs = [[2.95, 0], [3.4, 1], [3.9, 2], [4.35, 3], [11.0, 0], [11.12, 1], [11.24, 2], [11.5, 3], [11.75, 4], [13.9, 1], [14.2, 2], [14.5, 3]];
  for (const [t0, k] of hs) { const u = (t - t0) / 1.5; if (u < 0 || u > 1) continue; const [x, y] = proj(t0 > 10 && t0 < 13 ? .12 : .1, 3.1, .8); heart(x + (k - 1.6) * 46 * Math.sqrt(u) + 14 * Math.sin(u * 7 + k), y - 40 - 270 * u, (27 + k % 3 * 7) * back(u / .18), 1 - smooth((u - .65) / .35), .25 * Math.sin(u * 6 + k)); }
}

window.renderAt = t => {
  act(t);
  const d = .93 * t; paveT.offset.y = -((d / 4) % 1); // 一张贴图 = 4 单位长; 石板随步伐向后退
  for (const [m, z] of movers) { m.position.z = z - d; m.userData.fade = m.userData.tree ? clamp((-1.8 - m.position.z) / 2.5) : clamp((3.2 - m.position.z) / 1.5); m.material.opacity = m.userData.fade; }
  for (const [m, a, p] of bok) m.material.opacity = a * (m.userData.fade ?? 1) * (.78 + .22 * Math.sin(t * 3 + p));
  for (const [m, x, y, z, s, p] of leaves) { const yy = 7 - ((y + t * s) % 7); m.position.set(x + .5 * Math.sin(t * 1.3 + p), yy, z - (t * .3)); m.rotation.set(t * 1.7 + p, t * 1.1 + p, t + p); }
  for (const [m, x, y, z, p] of dust) { m.position.set(x + .25 * Math.sin(t * .6 + p), (y + t * .12) % 5, z); m.material.opacity = .45 + .4 * Math.sin(t * 2 + p); }
  sunSp.scale.setScalar(1 + .03 * Math.sin(t * 1.4));
  const z = 11.9 - .4 * smooth(t / DUR) - .5 * pulse(t, 10.4, 12.3, .7) - .35 * pulse(t, 13.4, 16, .7);
  camera.position.set(.07 * Math.sin(t * .8), 1.75 + .035 * Math.sin(t * 1.7), z); camera.lookAt(.02 * Math.sin(t * 1.1), 2.62, 0);
  composer.render(); ctx.globalAlpha = 1; ctx.drawImage(renderer.domElement, 0, 0);
  // 右上方斜射的光 + 暗角
  ctx.save(); ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(980, 120, 0, 980, 120, 1500); g.addColorStop(0, `rgba(255,190,90,${.42 + .04 * Math.sin(t * 1.5)})`); g.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  const vg = ctx.createRadialGradient(540, 960, 700, 540, 960, 1250); vg.addColorStop(0, 'rgba(60,20,10,0)'); vg.addColorStop(1, 'rgba(60,20,10,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  overlay(t);
  return out.toDataURL('image/jpeg', .93);
};
window.READY = true;
