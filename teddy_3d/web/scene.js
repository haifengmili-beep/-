// 泰迪狗 3D 角色展示 — 粉色卧室里登场 + 360° 转一圈看卷毛. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeTeddy } from './teddy.js';

const W = 1080, H = 1920, DUR = 10;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const INK = '#42263f';

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#f2a7c3');
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

scene.add(new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5));
const sun = new THREE.DirectionalLight('#fff0e0', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -5; c.right = 5; c.top = 5; c.bottom = -5; c.near = 0.5; c.far = 30; }
const rim = new THREE.DirectionalLight('#ffd6e6', 1.0); rim.position.set(-5, 4, -5); scene.add(rim);

// ------------------------------------------------------------------ 卧室 (四面墙, 转圈时都好看)
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4);
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
  const floor = mesh(new THREE.PlaneGeometry(20, 20), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const walls = [['#f2a7c3', 0, -6, 0], ['#b99ae6', -6, 0, Math.PI / 2], ['#f6b9cf', 6, 0, -Math.PI / 2], ['#c7aef0', 0, 6, Math.PI]];
  for (const [c, x, z, ry] of walls) { const w = mesh(new THREE.PlaneGeometry(12, 10), std(c), false, true); w.position.set(x, 5, z); w.rotation.y = ry; scene.add(w); }
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.2, 3.0, -5.98); scene.add(glass);
  const rug = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 64), std('#f7c1d3'), false, true); rug.position.y = 0.015; scene.add(rug);
  const rug2 = mesh(new THREE.TorusGeometry(1.6, 0.04, 8, 64), std('#ffffff'), false, true); rug2.rotation.x = -Math.PI / 2; rug2.position.y = 0.035; scene.add(rug2);
  // 圆圆的道具: 狗窝 + 小球 + 骨头玩具
  const bed = mesh(new THREE.TorusGeometry(0.75, 0.28, 16, 40), std('#a98ad8')); bed.rotation.x = -Math.PI / 2; bed.position.set(-3, 0.28, -3.5); scene.add(bed);
  const cushion = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 40), std('#ffe6ef')); cushion.position.set(-3, 0.1, -3.5); scene.add(cushion);
  const ball = mesh(new THREE.SphereGeometry(0.22, 32, 20), std('#f6cf55')); ball.position.set(2.2, 0.22, 0.6); scene.add(ball);
  const bone = new THREE.Group(); bone.position.set(-2.0, 0.1, 1.2); bone.rotation.y = 0.6; scene.add(bone);
  const bm = std('#ffffff'); const bc = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 16), bm); bc.rotation.z = Math.PI / 2; bone.add(bc);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const k = mesh(new THREE.SphereGeometry(0.1, 16, 12), bm); k.position.set(sx * 0.32, 0, sz * 0.07); bone.add(k); }
}
const sparkles = makeSparkles(140, [10, 6, 10], '#fff3b0', 0.35, 7, 0.15); scene.add(sparkles);
const petals = makeSparkles(90, [10, 7, 10], '#ff9fc0', 0.5, 11, -0.35); scene.add(petals);
const hearts = [];
for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); hearts.push(s); }

const dog = makeTeddy(); scene.add(dog.root);

// ------------------------------------------------------------------ 2D 层
function text(s, x, y, size, fill, stroke = INK, lw = 0.16, align = 'center') {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * lw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, k) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `bold ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.7;
  ctx.fillStyle = bg; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  text(s, 0, 2, size, '#ffffff', null); ctx.restore();
}
const project = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
const pop = (t, t0) => back(clamp((t - t0) / 0.35));

window.renderAt = (t) => {
  // ---- 狗: 从天而降 → 歪头摇尾 → 原地转圈展示 → 开心蹦跳
  const drop = clamp(t / 0.9);
  const dropY = drop < 1 ? (1 - bounce(drop)) * 6 : 0;
  const turn = smooth(clamp((t - 4.2) / 3.0)) * Math.PI * 2;
  dog.root.rotation.y = turn;
  const hop = t > 7.5 ? 1 : 0;
  dog.update(t, {
    dropY, hop, wag: t > 7.5 ? 1.5 : 1,
    tilt: t > 1.6 && t < 4 ? 0.3 * smooth(clamp((t - 1.6) / 0.4)) * (1 - smooth(clamp((t - 3.6) / 0.4))) : 0,
    happy: t > 7.5 || (t > 2.4 && t < 3.0), pant: t > 1.2 ? 1 : 0.3,
  });

  // ---- 镜头: punch-in 回弹 + 缓慢推近 + 手持晃动
  const punch = 1 - back(clamp(t / 0.5));
  const dist = lerp(10.5, 8.6, smooth(t / DUR)) + punch * 3;
  const ang = 0.18 * Math.sin(t * 0.35);
  camera.position.set(Math.sin(ang) * dist + 0.04 * Math.sin(t * 2.1), 2.6 + 0.04 * Math.sin(t * 2.7), Math.cos(ang) * dist);
  camera.lookAt(0.03 * Math.sin(t * 1.7), 1.35, 0);
  sparkles.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  hearts.forEach((h, i) => {
    const u = (t - 7.5 - i * 0.18); h.visible = u > 0;
    if (u > 0) { const k = (u % 1.6) / 1.6; h.position.set(Math.sin(i * 2.4) * 1.1, 1.6 + k * 1.8, 0.3 + Math.cos(i * 2.4) * 0.5); h.scale.setScalar(0.35 * back(clamp(k * 4)) * (1 - k * 0.6)); h.material.opacity = 1 - k; }
  });
  composer.render();

  // ---- 2D 层
  ctx.drawImage(renderer.domElement, 0, 0);
  const fl = 1 - clamp(t / 0.3); if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
  // 标题
  const tk = pop(t, 0.5);
  if (tk > 0) { ctx.save(); ctx.translate(W / 2, 250 + 6 * Math.sin(t * 2)); ctx.scale(tk, tk); text('新角色：泰迪狗', 0, 0, 104, '#ffffff', INK, 0.2); ctx.restore(); }
  pill('圆滚滚 · 卷卷毛 · 不是方块！', W / 2, 390 + 5 * Math.sin(t * 2.3), 46, '#e8588a', pop(t, 0.9));
  // 部位标签 (3D 坐标投影跟着走, 转圈前出现)
  if (t > 1.4 && t < 4.3) {
    const L = [['卷毛头顶 + 蝴蝶结', new THREE.Vector3(0, 2.4, 0.5), 1.4, '#8464c4'], ['长长的垂耳', new THREE.Vector3(-0.55, 1.5, 0.5), 1.8, '#468cd6'],
               ['黑亮圆眼 + 吐舌头', new THREE.Vector3(0.2, 1.8, 1.05), 2.2, '#2ea47c'], ['脚底小毛球', new THREE.Vector3(0.3, 0.12, 0.45), 2.6, '#f08a3c']];
    for (const [s, v, t0, c] of L) {
      const [x, y] = project(v); const k = pop(t, t0) * (1 - smooth(clamp((t - 4.0) / 0.3)));
      const ox = x < W / 2 ? -200 : 200;
      if (k > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ox * 0.6, y - 40); ctx.stroke();
        pill(s, clamp(x + ox, 220, W - 220), y - 40 + 4 * Math.sin(t * 2.5 + t0), 36, c, k); }
    }
  }
  if (t > 4.3 && t < 7.6) { const k = pop(t, 4.3); ctx.save(); ctx.translate(W / 2, 1500); ctx.scale(k, k); text('转一圈看看 ↻', 0, 0, 72, '#fff27a', INK, 0.2); ctx.restore(); }
  // 字幕
  const sub = t < 4.2 ? ['我是泰迪，浑身都是圆的', "I'm a teddy poodle — round all over."]
            : t < 7.5 ? ['每一卷毛都是一颗小球', 'Every curl is a little ball.']
            : ['以后跟猫猫一起出镜！', 'See you in the next cat video!'];
  const sk = pop(t, t < 4.2 ? 1.1 : t < 7.5 ? 4.2 : 7.5);
  ctx.save(); ctx.translate(W / 2, 1640); ctx.scale(sk, sk);
  text(sub[0], 0, 0, 70, '#ffe14d', INK, 0.2); text(sub[1], 0, 80, 34, '#ffffff', INK, 0.18); ctx.restore();
  const fo = clamp((t - DUR + 0.5) / 0.5); if (fo > 0) { ctx.fillStyle = `rgba(255,255,255,${fo})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
