// 《高傲的儿子 掉价的妈》虎斑版: 14 秒, 120 BPM (一步一拍), 场景 = 机场大厅
import { THREE, clamp, smooth, lerp, back, seg, rng, group, ball, cyl, rbox, mesh, canvasTex, furDense, V } from './furlib.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { W, H, renderer, camera, scene, composer, out, ctx, hemi, sun, amb, gradeU } from './engine.js';
import { makeTabby } from './tabby.js';
import { makeSquish } from './squish.js';
{ const f = new FontFace('Title', 'url(/web/title.woff2)'); await f.load(); document.fonts.add(f); }
const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o }), F = 'Title, "Noto Color Emoji", sans-serif', CUT = 11, WALK = 0.9;
const win = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
const plane = (w, h, m, x, y, z, ry = 0) => { const q = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, false); q.rotation.y = ry; scene.add(q); return q; };
// ------------------------------------------------------------------ 机场大厅
const X0 = -3.7, X1 = 3.9, Z0 = -36, Z1 = 20, LEN = Z1 - Z0, ZM = (Z0 + Z1) / 2, HT = 7.2;
scene.background = new THREE.Color('#cfe6ff'); scene.fog = new THREE.Fog('#cfe6ff', 20, 56);
// 天空 + 停机坪 (玻璃外面)
const skyT = canvasTex(1024, 512, g => { const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#3f9bf0'); s.addColorStop(0.7, '#a9dcff'); s.addColorStop(1, '#eaf7ff'); g.fillStyle = s; g.fillRect(0, 0, 1024, 512); g.fillStyle = 'rgba(255,255,255,.95)'; const r = rng(6); for (let i = 0; i < 9; i++) { const x = i * 118 + r() * 60, y = 90 + r() * 230, k = 0.7 + r() * 0.8; for (const [dx, dy, R] of [[-46, 8, 26], [-14, -8, 38], [26, -2, 32], [56, 10, 22]]) { g.beginPath(); g.arc(x + dx * k, y + dy * k, R * k, 0, 7); g.fill(); } } });
{ const a = skyT.clone(); a.wrapS = THREE.RepeatWrapping; a.repeat.set(3, 1); plane(90, 24, B('#fff', { map: a, fog: false }), X0 - 9, 8, -12, Math.PI / 2); plane(34, 18, B('#fff', { map: skyT, fog: false }), 0, 6.5, Z0 - 4); const g = plane(8.6, 90, B('#a9bccb'), X0 - 4.6, -0.1, -12); g.rotation.set(-Math.PI / 2, 0, 0); }
// 小飞机
const jet = (c) => { const g = group(), w = L('#ffffff'), b = ball(w, 0, 0, 0, 0.55, 0.55, 2.4); g.add(b, rbox(4.4, 0.1, 0.8, w, 0, -0.1, 0.1, 0.04), rbox(1.7, 0.08, 0.45, L(c), 0, 0.35, -2, 0.03), rbox(0.1, 1.1, 0.7, L(c), 0, 0.75, -2, 0.04), cyl(0.2, 0.2, 0.6, L(c), 1.2, -0.35, 0.3), cyl(0.2, 0.2, 0.6, L(c), -1.2, -0.35, 0.3)); g.children.slice(-2).forEach(q => { q.rotation.x = Math.PI / 2; }); for (let i = 0; i < 7; i++) for (const k of [-1, 1]) g.add(ball(B('#4a83c4'), k * 0.52, 0.12, 1.4 - i * 0.42, 0.05, 0.09, 0.09)); scene.add(g); return g; };
const j1 = jet('#ff7d9c'), j2 = jet('#ffb531'), j3 = jet('#4fc3b0');
// 左: 玻璃幕墙 (蓝白窗框) ; 右: 小店; 尽头: 大玻璃
const mul = L('#5f9be0'), white = L('#f4f8ff'), col = L('#dfe8fb');
for (let z = Z0; z <= Z1; z += 1.75) scene.add(rbox(0.1, HT, 0.1, mul, X0, HT / 2, z, 0.02)); for (const y of [0.25, 2.1, 3.95, 5.8]) scene.add(rbox(0.1, y < 1 ? 0.5 : 0.1, LEN, y < 1 ? white : mul, X0, y, ZM, 0.02));
for (let x = X0; x <= X1; x += 1.27) scene.add(rbox(0.1, HT, 0.1, mul, x, HT / 2, Z0, 0.02)); for (const y of [2.1, 4, 5.8]) scene.add(rbox(X1 - X0, 0.1, 0.1, mul, (X0 + X1) / 2, y, Z0, 0.02));
for (let z = Z0 + 3; z < Z1; z += 7) scene.add(cyl(0.2, 0.2, HT, col, X0 + 0.45, HT / 2, z));
const SHOP = [['猫猫奶茶', '#ff8fb0', '🧋'], ['罐头便利店', '#4fbfa8', '🥫'], ['小鱼干特产', '#ff9d4a', '🐟'], ['纸箱酒店', '#b98cf0', '📦'], ['失物招领', '#5aa8f2', '🧶'], ['毛线书店', '#ffc93f', '📚'], ['猫薄荷咖啡', '#69c46d', '☕'], ['猫猫奶茶', '#ff8fb0', '🧋']];
await document.fonts.load('60px "Noto Color Emoji"', '🧋');
SHOP.forEach(([n, c, e], i) => {
  const z = Z0 + 5 + i * 7; const t = canvasTex(640, 480, g => { g.fillStyle = '#fff6e4'; g.fillRect(0, 0, 640, 480); g.fillStyle = c; g.globalAlpha = 0.25; g.fillRect(0, 0, 640, 480); g.globalAlpha = 1; for (let y = 0; y < 3; y++) { g.fillStyle = '#c98d5c'; g.fillRect(40, 150 + y * 110, 560, 14); g.font = '66px "Noto Color Emoji"'; for (let x = 0; x < 6; x++) g.fillText(e, 52 + x * 92, 142 + y * 110); } });
  plane(6.2, 3.3, B('#fff', { map: t }), X1 - 0.02, 1.65, z, -Math.PI / 2); scene.add(rbox(0.25, 7.2 - 3.3, 6.95, L('#f3e9ff'), X1, 3.3 + 1.95, z, 0.03), rbox(0.34, HT, 0.5, white, X1, HT / 2, z + 3.45, 0.04));
  const s = canvasTex(640, 130, g => { g.fillStyle = c; g.beginPath(); g.roundRect(0, 0, 640, 130, 40); g.fill(); g.font = `900 84px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(n, 320, 70); }); plane(4.4, 0.9, B('#fff', { map: s, transparent: true }), X1 - 0.2, 4.1, z, -Math.PI / 2);
  const hang = plane(1.5, 0.42, B('#fff', { map: s, transparent: true, side: 2 }), X1 - 0.95, 4.75, z + 2.6); scene.add(rbox(1.5, 0.04, 0.05, white, X1 - 0.75, 5.0, z + 2.58, 0.01));
  for (let j = 0; j < 10; j++) { const a = rbox(0.95, 0.07, 0.62, L(j % 2 ? '#fff' : c), X1 - 0.5, 3.12, z - 2.8 + j * 0.62, 0.02); a.rotation.z = 0.35; scene.add(a); }
  if (i % 2) { const b = group(rbox(0.6, 0.12, 2.2, L('#ff9f5a'), 0, 0.5, 0, 0.05), rbox(0.1, 0.55, 2.2, L('#ff9f5a'), 0.28, 0.85, 0, 0.05), rbox(0.5, 0.45, 0.1, L('#8b9ab8'), 0, 0.23, 0.8), rbox(0.5, 0.45, 0.1, L('#8b9ab8'), 0, 0.23, -0.8)); b.position.set(X1 - 0.6, 0, z); scene.add(b); }
});
// 天花板 + 灯带
{ const c = plane(X1 - X0, LEN, L('#e9f0ff'), (X0 + X1) / 2, HT, ZM); c.rotation.set(Math.PI / 2, 0, 0); for (let z = Z0 + 1; z < Z1; z += 2.8) for (const x of [-1.9, 0.1, 2.1]) scene.add(rbox(1.2, 0.06, 0.42, B('#ffffff', { fog: false }), x, HT - 0.05, z, 0.02)); for (let z = Z0; z < Z1; z += 5.6) scene.add(rbox(X1 - X0, 0.22, 0.2, L('#b9cdf2'), 0.1, HT - 0.12, z, 0.03)); }
// 航班牌
const FL = [['MM520', '鱼干岛', 'A1', '准点'], ['CAT88', '纸箱城', 'B2', '登机中'], ['MG666', '罐头镇', 'C3', '最后登机'], ['ZZZ01', '沙发湾', 'D4', '延误·打盹'], ['PUR77', '暖气片', 'E5', '准点'], ['MEW12', '猫薄荷谷', 'F6', '登机中'], ['NYA33', '毛线球山', 'G7', '准点']];
const boardT = k => canvasTex(720, 440, g => { g.fillStyle = '#232a6b'; g.fillRect(0, 0, 720, 440); g.fillStyle = '#ffc62e'; g.fillRect(0, 0, 720, 62); g.textBaseline = 'middle'; const X = [28, 200, 408, 520]; g.font = `900 34px Title, Arial, "Liberation Sans", sans-serif`; g.fillStyle = '#3a2a10'; ['航班', '目的地', '登机口', '状态'].forEach((s, i) => g.fillText(s, X[i], 33)); for (let r = 0; r < 6; r++) { const q = FL[(r + k * 2) % 7]; if (r % 2) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 66 + r * 62, 720, 62); } q.forEach((s, i) => { g.fillStyle = i < 3 ? '#fff' : s === '准点' ? '#6ff29a' : s === '登机中' ? '#7fe0ff' : '#ff7a7a'; g.fillText(s, X[i], 98 + r * 62); }); } });
const boards = []; for (let i = 0; i < 4; i++) { const g = group(rbox(2.3, 1.45, 0.16, L('#1b2154'), 0, 0, 0, 0.05), mesh(new THREE.PlaneGeometry(2.18, 1.33), B('#fff', { map: boardT(i), fog: true }), 0, 0, 0.09, false), rbox(0.05, 1.6, 0.05, L('#8792bd'), -0.8, 1.45, 0, 0.01), rbox(0.05, 1.6, 0.05, L('#8792bd'), 0.8, 1.45, 0, 0.01)); const bk = g.children[1].clone(); bk.rotation.y = Math.PI; bk.position.z = -0.09; g.add(bk); g.position.set(i % 2 ? 1.75 : -1.05, 5.05, Z0 + 3 + i * 9.5); scene.add(g); boards.push(g); }
// 左侧花盆 + 黄色引导带
const leaves = []; for (let i = 0; i < 18; i++) { const p = group(cyl(0.27, 0.2, 0.46, L(i % 2 ? '#ff7f66' : '#ffb84d'), 0, 0.23, 0)); for (let j = 0; j < 8; j++) { const a = j * 2.4, q = group(ball(L(j % 2 ? '#35a85c' : '#58c876'), 0, 0.34, 0, 0.13, 0.38, 0.05)); q.position.y = 0.42; q.rotation.set(0.5 * Math.cos(a), a, 0.55 * Math.sin(a)); p.add(q); leaves.push([q, q.rotation.z, i + j]); } p.position.set(X0 + 0.95, 0, Z0 + 2 + i * 3); scene.add(p); }
// 地面: 大瓷砖半透明盖在镜面上 = 光亮的倒影
const mir = new Reflector(new THREE.PlaneGeometry(X1 - X0, LEN), { textureWidth: 540, textureHeight: 960, multisample: 4, clipBias: 0.002 }); mir.rotation.x = -Math.PI / 2; mir.position.set((X0 + X1) / 2, -0.012, ZM); scene.add(mir);
const tile = canvasTex(1024, 1024, g => { const r = rng(3); for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { g.fillStyle = ['#d5e2fb', '#c3d5f6', '#cbdbf8', '#dbe6fc'][x * 2 + y]; g.fillRect(x * 512, y * 512, 512, 512); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 10; i++) g.fillRect(x * 512 + r() * 500, y * 512 + r() * 500, 30 + r() * 50, 3); g.strokeStyle = '#8fa9dc'; g.lineWidth = 7; g.strokeRect(x * 512, y * 512, 512, 512); } }, [(X1 - X0) / 3.2, LEN / 3.2]);
const fl = plane(X1 - X0, LEN, L('#fff', { map: tile, transparent: true, opacity: 0.74 }), (X0 + X1) / 2, 0, ZM); fl.rotation.set(-Math.PI / 2, 0, 0);
{ const s = plane(0.5, LEN, L('#ffcf3f', { transparent: true, opacity: 0.92 }), X0 + 1.75, 0.006, ZM); s.rotation.set(-Math.PI / 2, 0, 0); }
hemi.color.set('#ffffff'); hemi.groundColor.set('#c3cdf0'); hemi.intensity = 1.55; amb.intensity = 0.68; sun.color.set('#fff3dc'); sun.intensity = 2.0; sun.shadow.normalBias = 0.07;
// ------------------------------------------------------------------ 演员
const son = makeTabby('son', { W: 1.12, glove: 0.86, seed: 5, tailL: true }), mom = makeTabby('mom', { W: 1, seed: 9 }), SS1 = 1.06, MS = 0.88; scene.add(son.root, mom.root); son.root.scale.setScalar(SS1); mom.root.scale.setScalar(MS);
const squish = makeSquish(son, mom);
const npc = [['grey', 2.7, 0.5], ['ginger', -2.1, -6.5], ['calico', 2.75, -10], ['grey', -2.0, -16], ['ginger', 2.7, -20]].map(([k, x, z], i) => { const c = makeTabby(k, { seed: 20 + i * 3 }); c.root.scale.setScalar(0.74); furDense(c.root, 0.6); scene.add(c.root); const b = group(rbox(0.5, 0.66, 0.3, L(['#ff7d9c', '#5aa8f2', '#69c46d', '#b98cf0', '#ffcb45'][i]), 0, 0.4, 0, 0.09), rbox(0.3, 0.05, 0.05, L('#39406b'), 0, 1.0, 0, 0.02), rbox(0.03, 0.3, 0.03, L('#6d7898'), -0.12, 0.86, 0, 0.01), rbox(0.03, 0.3, 0.03, L('#6d7898'), 0.12, 0.86, 0, 0.01)); b.position.set(x + (x > 0 ? -0.62 : 0.62) * -1, 0, z + 0.1); scene.add(b); return { c, x, z, i }; });
const hearts = Array.from({ length: 9 }, (_, i) => { const t = canvasTex(128, 128, g => { g.font = '96px "Noto Color Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['💕', '💗', '💖'][i % 3], 64, 70); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.renderOrder = 9; scene.add(s); return s; });
const talk = t => 0.25 + 0.75 * Math.abs(Math.sin(t * 9.5) * Math.cos(t * 3.7 + 0.6));
let dense = 0;
function play(t) {
  const dn = t > 8.8 ? 1.6 : 1; if (dn !== dense) { dense = dn; furDense(son.root, dn); furDense(mom.root, dn); }
  const z = t * WALK, st = t * 2, B2 = t >= CUT, sw = Math.sin(st * Math.PI), bob = 0.05 * Math.abs(Math.cos(st * Math.PI)), hug = B2 ? 0 : seg(t, 8.95, 9.5);
  son.root.position.set(-0.6, 0, z); mom.root.position.set(B2 ? 0.66 : lerp(lerp(0.58, 0.68, seg(t, 6.8, 7.5)), 0.54, hug), 0, z + 0.16);
  const s = { steps: st, stride: 0.48, hop: bob, lean: 0.03 * sw, tilt: -0.03 * sw, pout: 1, lid: 0.42, cross: 0.35 }, m = { steps: st + 0.12, stride: 0.48, hop: bob * 1.2, lean: -0.04 * sw };
  // 抱臂: 高冷招牌动作
  const fold = B2 ? 1 : win(t, 1.3, 1.7, 8.7, 9.1); s.pose = [[-1.3, 0, 0.72, fold], [-1.02, 0, -0.72, fold]]; s.armS = 0.42;
  if (!B2) {
    const nz = win(t, -1, 0.4, 3.9, 4.4), rub = 0.05 * Math.sin(t * 5), push = nz * (0.5 + 0.5 * Math.sin(t * 5));
    m.eyes = t < 4.1 ? 'happy' : 'open'; m.mouth = t < 1.3 ? 0.6 + 0.3 * Math.sin(t * 9) : 0; m.tilt = (0.3 + rub) * nz; m.yaw = -0.3 * nz; m.hx = (-0.12 - 0.05 * push) * nz; m.hy = rub * nz; m.lean += 0.06 * nz;
    s.sqx = -0.02 * push; s.tilt += 0.06 * nz * (0.6 + 0.4 * push); s.hx = -0.03 * push;
    // 一被贴就翻白眼: 眼珠从妈妈那边往上翻, 露着眼白停在上面
    const roll = (a, b, c, d) => { const on = win(t, a, a + 0.3, c, d), an = Math.PI * lerp(0.12, 0.72, seg(t, a, b)); s.look = (s.look ?? 0) + on * Math.cos(an) * 0.95; s.lookY = (s.lookY ?? 0) + on * (2.1 * Math.sin(an) + 0.12 * Math.sin(t * 6)); s.lid -= 0.2 * on; s.pitch = (s.pitch ?? 0) - 0.07 * on; s.noBlink = s.noBlink || on > 0.02; };
    roll(0.15, 1.5, 2.7, 3.0);
    const side = win(t, 3.05, 3.25, 5.0, 5.3); s.look = (s.look ?? 0) + side; s.yaw = -0.14 * side; s.browR = side; s.lid = 0.42 - 0.06 * side;
    const up = win(t, 4.2, 4.7, 8.8, 9.1); m.yaw -= 0.42 * up; m.pitch = -0.14 * up; m.tilt += 0.1 * up * Math.sin(t * 6); m.wide = up; m.browUp = up; if (t > 4.9 && t < 8.7) m.mouth = talk(t) * (t < 6.9 || t > 7.2 ? 1 : 0.3);
    const paw = win(t, 5.0, 5.35, 6.7, 7.0); m.lean += 0.07 * paw;
    m.pose = [[0, 0.55, -1.62 + 0.14 * Math.sin(t * 14) * seg(t, 5.3, 5.5), paw], [-1.5, 0, 0.35 + 0.25 * Math.sin(t * 8), win(t, 5.4, 5.7, 8.5, 8.8)]]; m.armS = 0.3 * paw;
    if (t > 5.6 && t < 6.05) s.eyes = 'shut'; if (t > 6.05) s.lid = 0.5;
    const sg = win(t, 7.05, 7.4, 8.3, 8.6); s.mouth = 0.95 * sg; s.round = 1; s.pitch = (s.pitch ?? 0) - 0.17 * sg; s.lid += 0.12 * sg; if (t > 7.55 && t < 8.2) s.eyes = 'shut'; s.hy = 0.05 * sg - 0.05 * win(t, 8.4, 8.7, 9, 9.3); s.cross *= 1 - 0.8 * sg;
    if (hug > 0) { const r2 = Math.sin((t - 9) * 7.5); m.eyes = t > 9.5 ? 'happy' : 'open'; m.mouth = 0; m.yaw = -0.28 * hug; m.pitch = 0; m.tilt = (0.34 + 0.06 * r2) * hug; m.hx = (-0.2 - 0.04 * r2) * hug; m.hy = 0.04 * r2 * hug; m.pose = [[0, 0.75, -1.5 + 0.06 * r2, hug], [-1.35, 0, -1.0 + 0.06 * r2, hug]]; m.armS = 0.75 * hug; s.lid = 0.46 + 0.08 * hug; s.tilt = (0.1 + 0.03 * r2) * hug; s.hx = (-0.05 - 0.03 * r2) * hug; s.sqx = -0.035 * hug * (1 + 0.5 * r2); roll(9.4, 10.6, 11.2, 11.5); }
  } else {
    m.eyes = 'happy'; m.mouth = 0.55 + 0.35 * Math.sin(t * 9); m.tilt = 0.08 + 0.08 * Math.sin(t * Math.PI * 2); m.yaw = -0.12; m.hop = 0.09 * Math.abs(Math.sin(t * Math.PI * 2)); m.pose = [[0, 0.3, -0.9 + 0.3 * Math.sin(t * Math.PI * 4), 0.8], null];
    // 12.3 斜眼瞟妈妈 -> 12.95 眼珠从妈妈那边往上翻一圈 (白眼) -> 13.5 扭头不理
    const gl = seg(t, 12.3, 12.5), ro = seg(t, 12.95, 13.5), aw = seg(t, 13.3, 13.65), an = Math.PI * ro; s.pout = 1; s.look = gl * Math.cos(an) * 1.05; s.lookY = 2.3 * Math.sin(an) + 0.9 * seg(t, 13.4, 13.5); s.lid = 0.42 + 0.06 * gl - 0.26 * win(t, 12.9, 13.05, 13.45, 13.65); s.cross = 0.35 + 0.55 * gl; s.yaw = 0.05 * gl * (1 - ro) - 0.3 * aw; s.pitch = -0.1 * ro; s.tilt += -0.05 * gl * (1 - ro) + 0.07 * aw; s.noBlink = t > 12.2; s.earBack = 0.7 * gl; s.browR = 0.5 * gl * (1 - ro);
  }
  son.act(t, s); mom.act(t, m);
  // 贴多紧: 蹭脸时一下一下往里压, 抱的时候压得最深, 其它时候轻轻挨着
  const press = B2 ? 0.22 + 0.04 * Math.sin(t * Math.PI * 2) : lerp(lerp(0.17, 0.4 + 0.08 * Math.sin(t * 5), win(t, -1, 0.4, 3.9, 4.4)), 0.54 + 0.06 * Math.sin((t - 9) * 7.5), hug);
  squish(press, { armR: [0, 1].map(i => 1 - (m.pose?.[i]?.[3] ?? 0)) });
  hearts.forEach((h, i) => { const on = (t > 9.5 && t < CUT) || (t < 3 && i < 5), p = (t * 0.55 + i * 0.37) % 1; h.visible = on; if (!on) return; h.scale.setScalar((t > 9 ? 0.2 : 0.28) * Math.sin(Math.PI * p) ** 0.5); h.position.set((t > 9 ? 0.7 : 0.65) + 0.42 * Math.sin(i * 2.4) + 0.1 * Math.sin(t * 3 + i), 2.45 + p * 0.95, z + 0.9); });
  npc.forEach(({ c, x, z: nz, i }) => { c.root.position.set(x, 0, nz); c.root.rotation.y = -Math.sign(x) * 0.45; c.act(t + i, { hop: 0.05 * Math.abs(Math.sin(t * 3 + i)), tilt: 0.1 * Math.sin(t * 1.8 + i), yaw: 0.3 * Math.sin(t * 1.1 + i * 2), pose: [[0, 0, i % 2 ? -2.3 + 0.35 * Math.sin(t * 8) : -0.2, 1], null], eyes: i % 3 === 1 ? 'happy' : undefined, mouth: i % 3 === 1 ? 0.5 : 0 }); });
  leaves.forEach(([q, r, i]) => { q.rotation.z = r + 0.06 * Math.sin(t * 2 + i); }); boards.forEach((b, i) => { b.rotation.x = 0.02 * Math.sin(t * 1.6 + i); });
  j1.position.set(X0 - 6, 5.2 + 0.25 * t, z - 26 + t * 1.6); j1.rotation.set(-0.15, 0, 0.1); j2.position.set(X0 - 4.2, 0.75, z - 14 + 0.3 * t); j2.rotation.y = 0.35; j3.position.set(-3 + 0.35 * t, 7.4 + 0.1 * t, Z0 - 3); j3.rotation.y = 1.3;
}
function cam(t, cover) {
  const z = t * WALK, k = t - CUT, pu = seg(t, 8.5, 9.6); let d, x, y, ty;
  if (cover) { d = 11.6; x = 0; y = 1.5; ty = 2.45; }
  else if (k >= 0) { const pz = seg(t, 12.1, 13.0); d = 6.6 - 0.2 * smooth(k / 0.5) - 0.05 * k - 0.4 * pz; x = lerp(-0.1, -0.22, pz); y = 1.75; ty = lerp(2.12, 2.2, pz); }
  else { d = lerp(10 - 0.1 * t + 0.4 * (1 - back(t / 0.45)), 6.9 - 0.15 * (t - 9.6), pu); x = lerp(0, -0.08, pu); y = lerp(1.35, 1.75, pu); ty = lerp(2.2, 2.12, pu); }
  const hx = 0.035 * Math.sin(t * 1.9) + 0.015 * Math.sin(t * 4.3), hy = 0.025 * Math.sin(t * 2.3 + 1);
  camera.fov = 36; camera.position.set(x + hx, y + hy, z + d); camera.lookAt(x + hx * 0.5, ty + hy, z); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sun.position.set(-4.5, 6.4, z + 8.5); sun.target.position.set(0, 1, z);
}
// ------------------------------------------------------------------ 文字
const RED = '#c22a45';
function title(s, x, y, size, age, t, rot = 0) { if (age < 0) return; const k = age > 0.4 ? 1 : 0.4 + 0.6 * back(age / 0.35, 2.6); ctx.save(); ctx.translate(x, y + 5 * Math.sin(t * 2.6 + x)); ctx.rotate(rot + 0.012 * Math.sin(t * 2 + y)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a1c3a'; ctx.lineWidth = size * 0.3; ctx.strokeText(s, 0, 5); ctx.strokeStyle = RED; ctx.lineWidth = size * 0.2; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(s, 0, 0); ctx.restore(); }
// 弹幕: 只留 5 条, 整句直接出现在画面里再慢慢左移, 留够时间看清 (8.8 ~ 12.2 秒)
const DM = ['妈你别贴了😂', '他嘴上嫌弃 身体很诚实', '这不就是我和我儿子', '儿子：我不认识她', '脸都挤变形了😂'], DM_END = 12.2;
function danmu(t) { DM.forEach((s, i) => { const t0 = 8.8 + i * 0.3, a = Math.min(seg(t, t0, t0 + 0.25), 1 - seg(t, DM_END - 0.3, DM_END)); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 54px ${F}`; const w = ctx.measureText(s).width, y = 150 + i * 86, x = Math.min(1040 - w, 500 + [60, 0, 90, 20, 70][i]) - (t - t0) * 135; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,28,58,.95)'; ctx.lineWidth = 12; ctx.strokeText(s, x, y); ctx.fillStyle = ['#fff', '#ffe45c', '#ffd0dc', '#c9f5ff'][i % 4]; ctx.fillText(s, x, y); ctx.restore(); }); }
function bubble(s, x, y, size, age, t, c = '#5a2a4a') { if (age < 0) return; const k = back(age / 0.3, 2.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(t * 4)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.75; ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.stroke(); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, 0, 3); ctx.restore(); }
function overlay(t) {
  const B = t >= CUT;
  if (t < 8.75 || t > DM_END) { const a = B ? t - DM_END : t + 0.5; title('高傲的儿子', 300, 250, 96, a, t, -0.03); title('掉价的妈', 800, 400, 96, a - (B ? 0.15 : 0), t, 0.03); }
  // 肚皮上的名字
  { const k = t > 9 && !B ? 1.25 : 1, tag = (c, n, y) => { const v = c.bodyG.localToWorld(V(0, y, 0.5)).project(camera), x = (v.x + 1) / 2 * W, yy = (1 - v.y) / 2 * H; ctx.save(); ctx.font = `900 ${54 * k}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a2350'; ctx.lineWidth = 14 * k; ctx.strokeText(n, x, yy); ctx.fillStyle = '#ffe23a'; ctx.fillText(n, x, yy); ctx.restore(); }; tag(son, '儿子', 0.66); if (t < 9.3 || (B && t < 12.2)) tag(mom, '我', 0.66); }
  danmu(t);
  const say = (s, a, b, x, y, sz = 50, c) => { if (t >= a && t < b) bubble(s, x, y, sz, t - a, t, c); }, P = '#d13f6c', I = '#4a3a5e';
  say('……', 2.0, 3.0, 175, 560, 60, I); say('儿子～看看妈妈嘛！', 5.05, 6.8, 760, 560, 46, P); say('唉……', 7.35, 8.55, 175, 560, 58, I); say('妈妈最爱你啦！', 9.7, 10.95, 700, 1720, 58, P); say('（翻白眼）', 13.0, 14.1, 230, 560, 50, I);
}
function draw(t, cover) {
  play(t); cam(t, cover); gradeU.time.value = t; composer.render(); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  if (cover) { title('高傲的儿子', 540, 625, 122, 1, 0, -0.02); title('掉价的妈', 540, 772, 122, 1, 0, 0.02); } else overlay(t);
}
window.renderAt = t => { draw(t); return out.toDataURL('image/jpeg', 0.95); };
window.renderCover = () => { draw(4.05, true); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
