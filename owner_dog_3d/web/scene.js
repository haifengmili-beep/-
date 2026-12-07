// 三套造型: 女主人 + 配套小猫 + 配套小狗, 轮流出场 (各 3.2 秒), 最后三组并排给你选. window.renderAt(t)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, back, rng, canvasTex, std, mesh, box, makeSparkles, makeCat, makeDog, OWNER, DOG } from './lib.js';
import { makeGirl, LOOKS } from './girl.js';
import { makeCatFor, makeDogFor } from './pets.js';

const W = 1080, H = 1920, FONT = '"WenQuanYi Zen Hei", sans-serif', INK = '#42263f';
await document.fonts.load(`80px ${FONT}`, '猫');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#f2a7c3');
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.15, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'), ctx = out.getContext('2d');
scene.add(new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5));
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.position.set(4, 9, 6); scene.add(sun);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; }

// 卧室: 焦糖木地板 + 粉紫墙 + 圆地毯
const plank = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); }
});
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
const floor = mesh(new THREE.PlaneGeometry(30, 30), std('#fff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 40), std('#fff3c9'), false, true); rug.position.y = 0.015; scene.add(rug);
const rug2 = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.035, 40), std('#bfe3f7'), false, true); rug2.position.y = 0.02; scene.add(rug2);
const wall = mesh(new THREE.PlaneGeometry(30, 12), std('#f2a7c3'), false, true); wall.position.set(0, 6, -5); scene.add(wall);
const sparkle = makeSparkles(70, [10, 6, 6], '#fff7c0', 0.12, 4); scene.add(sparkle);
const petals = makeSparkles(40, [10, 7, 6], '#ffc4d6', 0.16, 8, -0.5); scene.add(petals);


const KEYS = Object.keys(LOOKS), SEG = 3.2, GRID_T = KEYS.length * SEG;
const sets = KEYS.map(k => {
  const g = makeGirl(k), c = makeCatFor(k), d = makeDogFor(k);
  g.root.position.set(0, 0, 0);
  c.root.position.set(-1.35, 0, 0.8); c.root.rotation.y = 0.45; c.root.scale.setScalar(0.68);
  d.root.position.set(1.45, 0, 0.75); d.root.rotation.y = -0.45; d.root.scale.setScalar(0.9);
  const grp = new THREE.Group(); grp.add(g.root, c.root, d.root); grp.visible = false; scene.add(grp);
  return { grp, g, c, d };
});

function txt(s, x, y, size, fill, stroke = INK, lw = 10) {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function swatches(L, cx, y, sz) {
  const cols = [L.topC, L.pat[1][1] || L.pat[1][0], L.botC, L.acc, L.hairC[0]];
  cols.forEach((c, i) => { const x = cx + (i - 2) * (sz + 14); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - sz / 2, y - sz / 2, sz, sz, sz * 0.22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(66,38,63,0.25)'; ctx.stroke(); });
}
function draw3D(k, t, ang, dist, ty, pose) {
  sets.forEach((s_, i) => { s_.grp.visible = i === k; });
  const S = sets[k];
  camera.position.set(Math.sin(ang) * dist, ty + 1.0 + 0.06 * Math.sin(t * 1.3), Math.cos(ang) * dist);
  camera.lookAt(0, ty, 0);
  S.g.update(t, pose);
  S.c.update(t, { yaw: pose.look ? 0.5 : 0.25 * Math.sin(t * 0.9), hop: pose.wave ? 0.6 : 0, eyes: pose.look ? 'happy' : 'normal', look: 0.5 });
  S.d.update(t, { hop: !!pose.wave, excited: true, happy: !pose.look, headYaw: pose.look ? -0.3 : undefined, lookUp: !!pose.look });
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  composer.render();
}
// 最后的对比页: 每组单独渲染一次 (固定姿势), 缓存
let cells = null;
function buildCells() {
  cells = KEYS.map((k, i) => {
    draw3D(i, 1.3 + i * 0.41, 0.25, 32, 1.7, {});
    const c = document.createElement('canvas'); c.width = 972; c.height = 420;
    c.getContext('2d').drawImage(renderer.domElement, 54, 735, 972, 420, 0, 0, 972, 420);
    return c;
  });
}
window.renderAt = (t) => {
  if (t < GRID_T) {
    const k = Math.min(KEYS.length - 1, Math.floor(t / SEG)), lt = t - k * SEG, L = LOOKS[KEYS[k]];
    const ang = -0.45 + 0.8 * (lt / SEG);
    const dist = 13.8 - 0.8 * (1 - back(clamp(lt / 0.45)));
    draw3D(k, t, ang, dist, 1.4, { wave: lt < 1.3, look: lt > 2.0 ? 1 : undefined, headYaw: lt > 2.0 ? -0.45 : undefined });
    ctx.drawImage(renderer.domElement, 0, 0);
    const a = back(clamp(lt / 0.4));
    ctx.save(); ctx.translate(540, 175); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-470, -115, 940, 230, 36); ctx.fill();
    ctx.fillStyle = L.acc; ctx.beginPath(); ctx.roundRect(-450, -95, 150, 190, 28); ctx.fill();
    txt(KEYS[k], -375, 0, 120, '#ffffff', null);
    txt(L.name.split(' · ')[0], 85, -50, 54, INK, null);
    txt(L.name.split(' · ')[1], 85, 18, 44, '#8a6a84', null);
    swatches(L, 85, 78, 34);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(150, 1700, 780, 110, 55); ctx.fill();
    txt(`主人 + 小猫 + 小狗 · ${L.sub}`, 540, 1755, 42, INK, null);
    if (lt < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  } else {
    if (!cells) buildCells();
    const lt = t - GRID_T;
    ctx.fillStyle = '#f7c6d8'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const x = (i * 197) % W, y = (i * 331) % H, s = 0.5 + 0.5 * Math.sin(t * 3 + i); ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * s})`; ctx.beginPath(); ctx.arc(x, y, 3 + 3 * s, 0, 7); ctx.fill(); }
    txt('你最喜欢哪一套？', 540, 115, 74, '#ffffff', INK, 12);
    KEYS.forEach((k, i) => {
      const cy = 480 + i * 545, a = back(clamp((lt - i * 0.12) / 0.45)), bob = 5 * Math.sin(t * 3 + i), L = LOOKS[k];
      ctx.save(); ctx.translate(540, cy + bob); ctx.scale(a, a);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-500, -250, 1000, 500, 34); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-486, -236, 972, 400, 24); ctx.clip();
      ctx.drawImage(cells[i], -486, -246, 972, 420); ctx.restore();
      ctx.fillStyle = L.acc; ctx.beginPath(); ctx.roundRect(-486, -236, 84, 84, 22); ctx.fill();
      txt(k, -444, -194, 60, '#ffffff', null);
      txt(L.name.replace(' · ', '  ·  '), 0, 206, 36, INK, null);
      ctx.restore();
    });
    txt('评论区告诉我字母 ↓', 540, 1860, 46, '#ffffff', INK, 10);
    if (lt < 0.15) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  }
  return out.toDataURL('image/jpeg', 0.92);
};
// 单人立绘: 只留一个角色 (主人 / 小猫 / 小狗), 居中, 稍侧一点能看到辫子和配饰
const WHO = { girl: ['主人', 'g'], cat: ['小猫', 'c'], dog: ['小狗', 'd'] };
// 合照: 主人 + 小狗 (或小猫) 站在一起, 主人一手挥手一手伸向狗狗, 狗狗抬头看她
window.renderPair = (key, pet = 'dog', t = 1.3) => {
  const k = KEYS.indexOf(key), S = sets[k], L = LOOKS[key], P = pet === 'dog' ? S.d : S.c;
  sets.forEach((s_, i) => { s_.grp.visible = i === k; });
  const all = [S.g.root, S.c.root, S.d.root], saved = all.map(r => [r.visible, r.position.clone(), r.rotation.y, r.scale.x]);
  all.forEach(r => { r.visible = r === S.g.root || r === P.root; });
  S.g.root.position.set(-0.6, 0, 0); S.g.root.rotation.y = 0.15; S.g.root.scale.setScalar(1);
  P.root.position.set(0.95, 0, 0.55); P.root.rotation.y = -0.6; P.root.scale.setScalar(pet === 'dog' ? 1.05 : 0.8);
  camera.position.set(0.3 + Math.sin(0.12) * 12, 2.4, Math.cos(0.12) * 12); camera.lookAt(0.3, 1.7, 0);
  S.g.update(t, { wave: true, reach: true, look: 0.8, headYaw: 0.3 });
  if (pet === 'dog') S.d.update(t, { excited: true, happy: true, headYaw: -0.35, lookUp: true });
  else S.c.update(t, { yaw: -0.4, pitch: -0.2, eyes: 'normal', look: -0.6 });
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0);
  saved.forEach(([v, p, ry, sc], i) => { const r = all[i]; r.visible = v; r.position.copy(p); r.rotation.y = ry; r.scale.setScalar(sc); });
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(70, 70, 940, 220, 36); ctx.fill();
  ctx.fillStyle = L.hatC || L.acc; ctx.beginPath(); ctx.roundRect(90, 90, 180, 180, 28); ctx.fill();
  txt(L.tone ? key : key[0], 180, 180, L.tone ? 90 : 110, '#ffffff', null);
  txt(`${L.name.split(' · ')[0]} · 和${pet === 'dog' ? '狗狗' : '猫猫'}`, 620, 140, 50, INK, null);
  txt(L.name.split(' · ')[1] + (L.tone ? `（${L.tone}）` : ''), 620, 205, 40, '#8a6a84', null);
  swatches(L, 620, 252, 30);
  return out.toDataURL('image/png');
};
window.renderPortrait = (key, who, t = 1.3) => {
  const k = KEYS.indexOf(key), S = sets[k], L = LOOKS[key], part = S[WHO[who][1]];
  sets.forEach((s_, i) => { s_.grp.visible = i === k; });
  const saved = [S.g.root, S.c.root, S.d.root].map(r => [r.visible, r.position.clone(), r.rotation.y, r.scale.x]);
  [S.g.root, S.c.root, S.d.root].forEach(r => { r.visible = r === part.root; });
  part.root.position.set(0, 0, 0); part.root.rotation.y = 0; part.root.scale.setScalar(1);
  const F = { girl: [9.4, 2.2, 0.32], cat: [8.0, 1.05, 0.55], dog: [7.2, 0.95, -0.55] }[who];
  camera.position.set(Math.sin(F[2]) * F[0], F[1] + 0.7, Math.cos(F[2]) * F[0]); camera.lookAt(0, F[1], 0);
  if (who === 'girl') S.g.update(t, { wave: true, look: 0.3 });
  if (who === 'cat') S.c.update(t, { yaw: -0.25, tilt: 0.12, eyes: 'normal', look: -0.4 });
  if (who === 'dog') S.d.update(t, { excited: true, happy: true, headYaw: 0.25 });
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0);
  saved.forEach(([v, p, ry, sc], i) => { const r = [S.g.root, S.c.root, S.d.root][i]; r.visible = v; r.position.copy(p); r.rotation.y = ry; r.scale.setScalar(sc); });
  // 名牌
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(70, 70, 940, 220, 36); ctx.fill();
  ctx.fillStyle = L.acc; ctx.beginPath(); ctx.roundRect(90, 90, 180, 180, 28); ctx.fill();
  txt(key, 180, 180, 110, '#ffffff', null);
  txt(`${L.name.split(' · ')[0]} · ${WHO[who][0]}`, 620, 140, 56, INK, null);
  txt(who === 'girl' ? L.name.split(' · ')[1] : L.sub, 620, 205, 42, '#8a6a84', null);
  swatches(L, 620, 252, 30);
  return out.toDataURL('image/png');
};
window.READY = true;
