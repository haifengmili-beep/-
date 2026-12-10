// 泰迪卷毛 5 种造型 — 每种 2.6 秒登场转一圈, 最后 5 只合影. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeTeddy, CURL_STYLES } from './teddy.js';

const W = 1080, H = 1920, SEG = 2.6, KEYS = ['pom', 'ring', 'spring', 'swirl', 'cloud'], T_ALL = SEG * 5, DUR = T_ALL + 3.4;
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

const DESC = {
  pom:    ['一颗颗圆毛球，最Q弹', 'Round little balls — super bouncy.'],
  ring:   ['一个个小毛圈圈', 'Lots of tiny fluffy loops.'],
  spring: ['一根根小弹簧垂下来', 'Little corkscrews hanging down.'],
  swirl:  ['像小羊一样一圈一圈', 'Swirly like a little lamb.'],
  cloud:  ['大朵大朵蓬蓬的，像棉花糖', 'Big puffy clouds, like cotton candy.'],
};
const COLS = ['#e8588a', '#8464c4', '#2ea47c', '#468cd6', '#f08a3c'];
const dogs = KEYS.map(k => { const d = makeTeddy({ style: k }); scene.add(d.root); return d; });
const GROUP = [[-1.95, -1.8], [0, -2.0], [1.0, 1.9], [-1.0, 1.9], [1.95, -1.8]];   // 合影站位 (x, z)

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
  const seg = Math.min(Math.floor(t / SEG), 5), u = t - seg * SEG, all = t >= T_ALL, ua = t - T_ALL;
  dogs.forEach((d, i) => {
    const on = all || i === seg; d.root.visible = on; if (!on) return;
    const t0 = all ? i * 0.12 : 0, uu = all ? ua - t0 : u;
    const drop = clamp(uu / 0.8), dropY = (1 - bounce(drop)) * 6;
    if (all) { d.root.position.set(GROUP[i][0], 0, GROUP[i][1]); d.root.rotation.y = -0.15 * GROUP[i][0] + 0.15 * Math.sin(t * 1.3 + i); d.root.scale.setScalar(1); }
    else { d.root.position.set(0, 0, 0); d.root.scale.setScalar(1); d.root.rotation.y = smooth(clamp((u - 1.0) / 1.3)) * Math.PI * 2; }
    d.update(t + i, { dropY: uu < 0 ? 6 : dropY, hop: all && ua > 1.4 ? 1 : 0, wag: all ? 1.5 : 1, happy: all && ua > 1.4,
      tilt: !all && u > 0.6 && u < 1.0 ? 0.3 * Math.sin((u - 0.6) / 0.4 * Math.PI) : 0, pant: 1 });
  });
  // 镜头: 每段 punch-in 回弹 + 缓慢推近 + 手持晃动; 合影拉远
  const uc = all ? ua : u, punch = 1 - back(clamp(uc / 0.45));
  const dist = (all ? lerp(19.5, 18, smooth(ua / 3)) : lerp(9.6, 8.6, smooth(u / SEG))) + punch * 3;
  const ang = 0.15 * Math.sin(t * 0.35);
  camera.position.set(Math.sin(ang) * dist + 0.04 * Math.sin(t * 2.1), (all ? 6.8 : 2.6) + 0.04 * Math.sin(t * 2.7), Math.cos(ang) * dist);
  camera.lookAt(0.03 * Math.sin(t * 1.7), all ? 1.9 : 1.3, all ? 0 : 0);
  sparkles.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  hearts.forEach((h, i) => {
    const v = ua - 1.4 - i * 0.18; h.visible = all && v > 0;
    if (h.visible) { const k = (v % 1.6) / 1.6; h.position.set(Math.sin(i * 2.4) * 2.4, 2.0 + k * 2.2, -0.3 + Math.cos(i * 2.4) * 0.8); h.scale.setScalar(0.45 * back(clamp(k * 4)) * (1 - k * 0.6)); h.material.opacity = 1 - k; }
  });
  composer.render();

  ctx.drawImage(renderer.domElement, 0, 0);
  const fl = 1 - clamp(uc / 0.25); if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
  const tk = back(clamp((t - 0.3) / 0.35));
  if (tk > 0) { ctx.save(); ctx.translate(W / 2, 230 + 6 * Math.sin(t * 2)); ctx.scale(tk, tk); text('泰迪卷毛 · 5 种造型', 0, 0, 92, '#ffffff', INK, 0.2); ctx.restore(); }
  if (!all) {
    const S = CURL_STYLES[KEYS[seg]];
    pill(`${seg + 1}/5  ${S.name} · ${S.en}`, W / 2, 370 + 5 * Math.sin(t * 2.3), 50, COLS[seg], pop(u, 0.25));
    const sk = pop(u, 0.45);
    ctx.save(); ctx.translate(W / 2, 1640); ctx.scale(sk, sk);
    text(DESC[KEYS[seg]][0], 0, 0, 70, '#ffe14d', INK, 0.2); text(DESC[KEYS[seg]][1], 0, 80, 34, '#ffffff', INK, 0.18); ctx.restore();
  } else {
    dogs.forEach((d, i) => {
      const [x, y] = project(new THREE.Vector3(GROUP[i][0], GROUP[i][1] < 0 ? 2.9 : 2.75, GROUP[i][1]));
      const S = CURL_STYLES[KEYS[i]];
      pill(`${S.name}`, clamp(x, 150, W - 150), y - 10 + 4 * Math.sin(t * 2.5 + i), 34, COLS[i], pop(ua, 0.5 + i * 0.12));
    });
    const sk = pop(ua, 1.2);
    ctx.save(); ctx.translate(W / 2, 1640); ctx.scale(sk, sk);
    text('你最喜欢哪一种？', 0, 0, 74, '#ffe14d', INK, 0.2); text('Which curls do you like best?', 0, 84, 34, '#ffffff', INK, 0.18); ctx.restore();
  }
  const fo = clamp((t - DUR + 0.5) / 0.5); if (fo > 0) { ctx.fillStyle = `rgba(255,255,255,${fo})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
