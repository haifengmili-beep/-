// 《高傲的儿子 掉价的妈》翻拍: 14 秒, 120 BPM (一拍 0.5 秒, 一步一拍)
import { THREE, clamp, smooth, lerp, back, seg, rng, group, ball, cyl, rbox, mesh, canvasTex, glowTex, furDense } from './furlib.js';
import { makeSparkles } from './util.js';
import { W, H, SS, renderer, camera, scene, composer, out, ctx, hemi, sun, amb, gradeU } from './engine.js';
import { makeCat } from './duo.js';
{ const f = new FontFace('Title', 'url(/mango_title.woff2)'.replace('/mango_title', '/web/title')); await f.load(); document.fonts.add(f); }
await document.fonts.load('60px "Noto Color Emoji"', '😂');
const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), CUT = 11, WALK = 0.95, clampSeg = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
// ------------------------------------------------------------------ 布景: 洒满阳光的走廊 (猫一直往前走, 镜头往后退)
scene.background = new THREE.Color('#f3c3e6'); scene.fog = new THREE.Fog('#f3c3e6', 13, 36);
const X0 = -2.9, X1 = 3.3, Z0 = -32, Z1 = 24, len = Z1 - Z0;
const floorT = canvasTex(512, 1024, (g, w, h) => { const r = rng(5); for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const yy = y * 256 + (x % 2) * 128; for (const q of [yy, yy - 1024]) { g.fillStyle = `hsl(${26 + r() * 5},${62 + r() * 8}%,${61 + r() * 7}%)`; g.fillRect(x * 128, q, 128, 256); g.strokeStyle = 'rgba(150,84,40,.16)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = x * 128 + 12 + r() * 104; g.beginPath(); g.moveTo(a, q + 8); g.bezierCurveTo(a + 8, q + 90, a - 8, q + 170, a + 4, q + 248); g.stroke(); } g.strokeStyle = 'rgba(120,62,30,.55)'; g.lineWidth = 3; g.strokeRect(x * 128, q, 128, 256); } } }, [2, len / 6]);
const fl = mesh(new THREE.PlaneGeometry(X1 - X0, len), L('#fff', { map: floorT }), (X0 + X1) / 2, 0, (Z0 + Z1) / 2); fl.rotation.x = -Math.PI / 2; fl.castShadow = false; scene.add(fl);
const wall = (x, ry, c1, c2) => { const t = canvasTex(256, 512, (g) => { g.fillStyle = c1; g.fillRect(0, 0, 256, 512); g.fillStyle = c2; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 30, 512); }, [len / 1.6, 1]); const m = mesh(new THREE.PlaneGeometry(len, 7), L('#fff', { map: t }), x, 3.5, (Z0 + Z1) / 2); m.rotation.y = ry; m.castShadow = false; scene.add(m); scene.add(rbox(0.1, 0.42, len, L('#fff3e2'), x + Math.sign(ry) * 0.05, 0.21, (Z0 + Z1) / 2, 0.03)); };
wall(X0, Math.PI / 2, '#dfa9ea', '#d79fe5'); wall(X1, -Math.PI / 2, '#f3a3cb', '#ee99c4');
// 走廊尽头: 大窗 + 天空
{ const t = canvasTex(512, 512, g => { const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#8fd0ff'); s.addColorStop(1, '#fff0cf'); g.fillStyle = s; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; for (const [x, y, r] of [[120, 150, 40], [165, 135, 52], [215, 155, 38], [360, 230, 34], [400, 215, 44], [440, 235, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }); scene.add(mesh(new THREE.PlaneGeometry(X1 - X0, 7), new THREE.MeshBasicMaterial({ map: t, fog: false }), 0.2, 3.5, Z0 + 0.1, false)); }
// 左墙: 窗帘 + 窗; 右墙: 挂画 / 绿植, 每隔一段一组
const curtains = [], leaves = [];
const pic = (i) => canvasTex(200, 240, g => { g.fillStyle = ['#9ee0d0', '#ffe08a', '#c9b6ff', '#a9dcff'][i % 4]; g.fillRect(0, 0, 200, 240); g.fillStyle = '#f7dfbd'; g.beginPath(); g.moveTo(42, 70); g.lineTo(56, 130); g.lineTo(96, 96); g.fill(); g.beginPath(); g.moveTo(158, 70); g.lineTo(144, 130); g.lineTo(104, 96); g.fill(); g.beginPath(); g.ellipse(100, 146, 62, 52, 0, 0, 7); g.fill(); g.fillStyle = '#33201f'; for (const x of [76, 124]) { g.beginPath(); g.ellipse(x, 144, 10, 13, 0, 0, 7); g.fill(); } g.strokeStyle = '#7a4a3c'; g.lineWidth = 4; g.beginPath(); g.arc(93, 166, 7, 0, 3.1); g.moveTo(114, 166); g.arc(107, 166, 7, 0, 3.1); g.stroke(); g.fillStyle = '#ff8fa6'; g.beginPath(); g.arc(100, 159, 5, 0, 7); g.fill(); });
for (let i = 0; i < 9; i++) {
  const z = Z0 + 4 + i * 5.6;
  const win = mesh(new THREE.PlaneGeometry(1.9, 3), new THREE.MeshBasicMaterial({ color: '#fff3d2', fog: false }), X0 + 0.03, 2.9, z, false); win.rotation.y = Math.PI / 2; scene.add(win);
  for (const y of [1.4, 2.9, 4.4]) scene.add(rbox(0.1, 0.09, 2, L('#fff8ee'), X0 + 0.06, y, z, 0.02)); for (const d of [-0.98, 0, 0.98]) scene.add(rbox(0.1, 3.05, 0.09, L('#fff8ee'), X0 + 0.06, 2.9, z + d, 0.02));
  for (const k of [-1, 1]) { const c = group(); for (let j = 0; j < 4; j++) c.add(cyl(0.12, 0.14, 4.3, L(j % 2 ? '#ff9f9a' : '#ff918f'), 0, -2.15, k * j * 0.19)); c.position.set(X0 + 0.22, 4.85, z + k * 1.15); scene.add(c); curtains.push([c, i + k]); }
  const f = rbox(0.09, 1.5, 1.25, L('#fffaf0'), X1 - 0.05, 3.1, z + 2.2, 0.03), p = mesh(new THREE.PlaneGeometry(1.02, 1.24), L('#fff', { map: pic(i) }), X1 - 0.105, 3.1, z + 2.2, false); p.rotation.y = -Math.PI / 2; scene.add(f, p);
  const pot = group(cyl(0.3, 0.22, 0.5, L(i % 2 ? '#6cc3d8' : '#ffd05e'), 0, 0.25, 0)); for (let j = 0; j < 9; j++) { const a = j * 2.4, l = ball(L(j % 2 ? '#5cbf74' : '#7ad085'), 0, 0.42, 0, 0.13, 0.46, 0.05), q = group(l); q.position.y = 0.45; q.rotation.set(0.5 * Math.cos(a), a, 0.55 * Math.sin(a)); pot.add(q); leaves.push([q, q.rotation.z, j + i]); } pot.position.set(X1 - 0.5, 0, z - 0.4); scene.add(pot);
  const patch = mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), -0.5, 0.012, z - 0.9, false); patch.rotation.set(-Math.PI / 2, 0, 0.28); scene.add(patch);
}
const flags = []; for (let i = 0; i < 13; i++) { const z = Z0 + 3 + i * 4, g0 = group(); for (let j = 0; j < 11; j++) { const k = j / 10, sh = new THREE.Shape(); sh.moveTo(-0.2, 0); sh.lineTo(0.2, 0); sh.lineTo(0, -0.46); const f = mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: ['#ff7d9c', '#ffd95a', '#6fd3c0', '#7fb8ff', '#ff9d5c'][j % 5], side: 2 }), lerp(X0, X1, k), -0.75 * 4 * k * (1 - k), 0, false); g0.add(f); flags.push([f, j + i]); } g0.position.set(0, 5.05, z); scene.add(g0); }
// 斜射进来的光束 (跟着镜头走)
const beams = group(); { const t = canvasTex(256, 256, g => { const l = g.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, 'rgba(255,240,190,0)'); l.addColorStop(0.5, 'rgba(255,240,190,1)'); l.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 256); }); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.PlaneGeometry(0.9 + i * 0.3, 8), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), -1.6 + i * 1.6, 3.2, -3 - i * 0.6, false); b.rotation.z = 0.75; beams.add(b); } scene.add(beams); }
const dust = makeSparkles(46, [5, 5, 6], '#fff0c0', 0.12, 4, 0.1), petals = makeSparkles(16, [5, 5, 4], '#ff9fbd', 0.2, 9, -0.35); scene.add(dust, petals);
hemi.color.set('#fff3e2'); hemi.groundColor.set('#f3c0b0'); hemi.intensity = 1.5; amb.intensity = 0.7; sun.shadow.normalBias = 0.07; sun.color.set('#ffe9c8'); sun.intensity = 1.9;
// ------------------------------------------------------------------ 演员
const son = makeCat(true), mom = makeCat(false); scene.add(son.root, mom.root); const MS = 0.84; mom.root.scale.setScalar(MS);
const hearts = Array.from({ length: 9 }, (_, i) => { const t = canvasTex(128, 128, g => { g.font = '96px "Noto Color Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['💕', '💗', '💖'][i % 3], 64, 70); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 9; scene.add(s); return s; });
// 妈妈说话的嘴型
const talk = t => 0.25 + 0.75 * Math.abs(Math.sin(t * 9.5) * Math.cos(t * 3.7 + 0.6));
let dense = 0;
function play(t) {
  const dn = t > 8.8 && t < CUT ? 1.7 : 1; if (dn !== dense) { dense = dn; furDense(son.root, dn); furDense(mom.root, dn); }   // 特写时毛层加密
  const z = t * WALK, st = t * 2, bob = 0.035 * Math.abs(Math.cos(st * Math.PI)), B = t >= CUT, sway = 0.035 * Math.sin(st * Math.PI);
  son.root.position.set(-0.62, 0, z); mom.root.position.set(B ? 1.02 : lerp(lerp(0.86, 1.06, seg(t, 6.8, 7.6)), 0.8, seg(t, 8.9, 9.5)), 0, z + (B ? 0.05 : lerp(0.05, 0.16, seg(t, 8.9, 9.5))));
  const s = { steps: st, hop: bob, lean: sway * 0.5, tilt: -sway * 0.6, pout: 1, lid: 0.5, wag: 0 }, m = { steps: st + 0.12, hop: bob * 1.3, lean: -sway, wag: 0 };
  if (!B) {
    // 0-3 妈妈蹭脸
    const nz = clampSeg(t, -1, 0.4, 3.9, 4.5), rub = Math.sin(t * 5) * 0.05;
    const push = nz * (0.5 + 0.5 * Math.sin(t * 5)); m.eyes = t < 4.1 ? 'happy' : 'open';
    m.mouth = t < 1.3 ? 0.6 + 0.3 * Math.sin(t * 9) : 0;
    m.tilt = 0.3 * nz + rub * nz; m.yaw = -0.35 * nz; m.hx = -0.13 * nz - 0.05 * push; m.hy = rub * nz;
    s.sqx = -0.02 * push; s.tilt += 0.07 * nz * (0.6 + 0.4 * push); s.hx = -0.03 * push;
    // 1.4-3 儿子闭眼仰头
    if (t > 1.4 && t < 3) { s.eyes = 'shut'; s.pitch = -0.13 * clampSeg(t, 1.3, 1.8, 2.7, 3); }
    // 3-5.2 斜眼
    const side = clampSeg(t, 3.05, 3.25, 5.0, 5.3); s.look = side; s.lid = 0.5 - 0.06 * side; s.yaw = -0.16 * side; s.browR = side;
    // 4.2-7 妈妈抬头看 + 搭爪子 + 说个不停
    const up = clampSeg(t, 4.2, 4.7, 8.8, 9.1); m.yaw += -0.42 * up; m.pitch = -0.14 * up; m.tilt += 0.12 * up * Math.sin(t * 6); m.wide = up;
    if (t > 4.9 && t < 8.7) m.mouth = talk(t) * (t < 6.9 || t > 7.2 ? 1 : 0.3);
    const paw = clampSeg(t, 5.0, 5.35, 6.7, 7.0); m.arms = [[0, 0.55, -1.75 + 0.13 * Math.sin(t * 14) * seg(t, 5.3, 5.5)], 0]; m.reach = paw; m.lean += 0.1 * paw;
    if (t > 5.6 && t < 6.05) s.eyes = 'shut'; if (t > 6.05) s.lid = 0.58;
    // 7-8.7 儿子张嘴叹气
    const sg = clampSeg(t, 7.05, 7.4, 8.3, 8.6); s.mouth = 0.95 * sg; s.round = 1; s.pitch = (s.pitch ?? 0) - 0.2 * sg; s.lid += 0.18 * sg; if (t > 7.55 && t < 8.2) s.eyes = 'shut'; s.hy = 0.05 * sg - 0.06 * clampSeg(t, 8.4, 8.7, 9, 9.3);
    // 8.9-11 特写强抱
    const hug = seg(t, 9.0, 9.5), r2 = Math.sin((t - 9) * 7.5); if (hug > 0) {
      m.eyes = t > 9.55 ? 'happy' : 'open'; m.mouth = 0; m.yaw = -0.3 * hug; m.pitch = 0; m.tilt = (0.36 + 0.07 * r2) * hug; m.hx = (-0.24 - 0.05 * r2) * hug; m.hy = 0.04 * r2 * hug;
      m.arms = [[0, 0.62, -1.55 + 0.06 * r2], 0]; m.reach = hug; m.armS = 1.0; m.armY = 0.3; s.lid = 0.5 + 0.12 * hug; s.tilt = (0.1 + 0.03 * r2) * hug; s.hx = (-0.05 - 0.03 * r2) * hug; s.sqx = -0.035 * hug * (1 + 0.5 * r2); s.look = 0.15 * hug; }
  } else {
    // 11-14 全景并排走; 12.6 之后儿子偷看一眼, 嘴角没压住
    m.eyes = 'happy'; m.mouth = 0.55 + 0.35 * Math.sin(t * 9); m.tilt = 0.1 + 0.08 * Math.sin(t * Math.PI * 2); m.yaw = -0.12; m.hop = 0.08 * Math.abs(Math.sin(t * Math.PI * 2));
    const pk = seg(t, 12.5, 12.75) * (1 - seg(t, 13.45, 13.6)); s.look = pk; s.yaw = 0.1 * pk; s.lid = 0.5 - 0.18 * pk; s.pout = t < 12.85; s.browUp = 0.8 * pk; s.browR = pk;
  }
  son.act(t, s); mom.act(t, m);
  hearts.forEach((h, i) => { const on = (t > 9.5 && t < CUT) || (t < 3 && i < 5), p = ((t * 0.55 + i * 0.37) % 1); h.visible = on; if (!on) return; const S = (t > 9 ? 0.2 : 0.3) * Math.sin(Math.PI * p) ** 0.5; h.scale.setScalar(S); h.position.set((t > 9 ? 0.75 : 0.55) + 0.45 * Math.sin(i * 2.4) + 0.1 * Math.sin(t * 3 + i), 2.25 + p * 1.0, z + 0.9); });
  curtains.forEach(([c, i]) => { c.rotation.z = 0.02 + 0.035 * Math.sin(t * 1.7 + i); }); flags.forEach(([f, i]) => { f.rotation.x = 0.3 * Math.sin(t * 2.6 + i * 0.9); f.rotation.z = 0.08 * Math.sin(t * 1.9 + i); }); leaves.forEach(([q, r, i]) => { q.rotation.z = r + 0.07 * Math.sin(t * 2 + i); });
}
function cam(t, cover) {
  const z = t * WALK, B = t >= CUT; let d, x, y, ty;
  if (cover) { d = 12.6; x = -0.02; y = 1.5; ty = 2.3; }
  else if (B) { const k = t - CUT; d = 11 - 0.16 * k + 0.9 * (1 - back(k / 0.45)); x = 0.1; y = 1.25; ty = 1.95; }
  else { const pu = seg(t, 8.5, 9.6), k = back(t / 0.45); d = lerp(10.5 - 0.1 * t + 0.4 * (1 - k), 7.5 - 0.16 * (t - 9.6), pu); x = lerp(-0.04, -0.16, pu); y = lerp(1.35, 1.7, pu); ty = lerp(1.95, 1.98, pu); }
  const hx = 0.035 * Math.sin(t * 1.9) + 0.015 * Math.sin(t * 4.3), hy = 0.025 * Math.sin(t * 2.3 + 1);
  camera.fov = 30; camera.position.set(x + hx, y + hy, z + d); camera.lookAt(x + hx * 0.5, ty + hy, z); camera.updateProjectionMatrix();
  sun.position.set(-4, 5.6, z + 9); sun.target.position.set(0, 1, z); beams.position.z = z; for (const [p, o] of [[dust, 1], [petals, 1.6]]) { p.position.set(0, 0, z + o); p.material.uniforms.uTime.value = t + 5; }
}
// ------------------------------------------------------------------ 文字
const RED = '#c22a45', F = 'Title, "Noto Color Emoji"';
function title(s, x, y, size, age, t, rot = 0) { if (age < 0) return; const k = age > 0.4 ? 1 : 0.4 + 0.6 * back(age / 0.35, 2.6); ctx.save(); ctx.translate(x, y + 5 * Math.sin(t * 2.6 + x)); ctx.rotate(rot + 0.012 * Math.sin(t * 2 + y)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a1c3a'; ctx.lineWidth = size * 0.3; ctx.strokeText(s, 0, 5); ctx.strokeStyle = RED; ctx.lineWidth = size * 0.2; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(s, 0, 0); ctx.restore(); }
const DM = ['妈你别贴了😂', '他嘴上嫌弃 身体很诚实', '哈哈哈哈哈', '这不就是我和我儿子', '儿子：别碰我', '妈妈好爱他呀💕', '脸都挤变形了😂', '高冷不过三秒', '救命 太真实了', '亲妈无疑', '儿子：我不认识她', '想要这样的妈妈', '😂😂😂', '贴贴！贴贴！'];
function danmu(t) { DM.forEach((s, i) => { const row = i % 6, t0 = 8.6 + [0, 0.35, 0.12, 0.5, 0.22, 0.62][row] + Math.floor(i / 6) * 1.12, x = 1120 - (t - t0) * 760; if (t < t0 || t > CUT) return; ctx.font = `900 44px ${F}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,28,58,.9)'; ctx.lineWidth = 9; ctx.strokeText(s, x, 150 + row * 68); ctx.fillStyle = ['#fff', '#ffe45c', '#ffd0dc', '#c9f5ff'][i % 4]; ctx.fillText(s, x, 150 + row * 68); }); }
function bubble(s, x, y, size, age, t, c = '#5a2a4a') { if (age < 0) return; const k = back(age / 0.3, 2.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(t * 4)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.75; ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.stroke(); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, 0, 3); ctx.restore(); }
function overlay(t) {
  const B = t >= CUT;
  if (t < 8.75 || B) { const a = B ? t - CUT + 0.1 : t + 0.5; title('高傲的儿子', 300, 250, 96, a, t, -0.03); title('掉价的妈', 800, 400, 96, a - (B ? 0.15 : 0), t, 0.03); }
  danmu(t);
  const say = (s, a, b, x, y, sz = 50, c) => { if (t >= a && t < b) bubble(s, x, y, sz, t - a, t, c); }, P = '#d13f6c', I = '#4a3a5e';
  say('……', 2.0, 3.0, 175, 560, 60, I); say('儿子～看看妈妈嘛！', 5.05, 6.8, 760, 560, 46, P); say('唉……', 7.35, 8.55, 175, 560, 58, I); say('妈妈最爱你啦！', 9.7, 10.95, 700, 1720, 58, P); say('（嘴角没压住）', 12.95, 14.1, 300, 560, 44, I);
}
function draw(t, cover) {
  play(t); cam(t, cover); gradeU.time.value = t; composer.render(); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  if (cover) { title('高傲的儿子', 540, 618, 118, 1, 0, -0.02); title('掉价的妈', 540, 762, 118, 1, 0, 0.02); } else overlay(t);
}
window.renderAt = t => { draw(t); return out.toDataURL('image/jpeg', 0.95); };
window.renderCover = () => { draw(4.05, true); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
