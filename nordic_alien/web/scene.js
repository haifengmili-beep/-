// 北欧外星人 (Nordic alien) 3D 方块风格海报
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { std, box, mesh, canvasTex, makeCat, makeSparkles } from './lib.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(36, W / H, 0.1, 200);
cam.position.set(0, 3.0, 11.8); cam.lookAt(0, 3.4, 0);

// 天空渐变球: 暮色 紫 -> 珊瑚粉 -> 天蓝
const sky = mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide,
  map: canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, '#2c2a7a'); l.addColorStop(0.32, '#7a4fc4'); l.addColorStop(0.47, '#ff8fb8'); l.addColorStop(0.52, '#ffc9a3'); l.addColorStop(1, '#ffb0c8');
    g.fillStyle = l; g.fillRect(0, 0, w, h); }) }), false, false);
scene.add(sky);
const stars = makeSparkles(260, [80, 40, 10], '#ffffff', 0.5, 7, 0); stars.position.set(0, 14, -40); scene.add(stars);

scene.add(new THREE.HemisphereLight('#c9d6ff', '#ffb6cf', 1.1));
const sun = new THREE.DirectionalLight('#fff1e6', 2.2); sun.position.set(5, 10, 7); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); sun.shadow.radius = 6; scene.add(sun);
const rim = new THREE.DirectionalLight('#8fe8ff', 1.6); rim.position.set(-6, 5, -6); scene.add(rim);

// 地面: 草地
const ground = box(40, 0.4, 40, '#7fd18b', 0.05); ground.position.y = -0.2; scene.add(ground);
// 远处马卡龙小房子 + 山
const cols = ['#ff9eb5', '#ffe27a', '#b79cff', '#8fd3ff', '#ffb38a'];
for (let i = 0; i < 9; i++) { const hh = 1.2 + (i * 7 % 5) * 0.5; const b = box(1.4, hh, 1.4, cols[i % 5], 0.1);
  b.position.set(-11 + i * 2.8, hh / 2, -14 - (i % 3)); scene.add(b);
  const roof = mesh(new THREE.ConeGeometry(1.1, 0.9, 4), std(cols[(i + 2) % 5])); roof.rotation.y = Math.PI / 4; roof.position.set(b.position.x, hh + 0.45, b.position.z); scene.add(roof); }
// 小花
for (let i = 0; i < 40; i++) { const f = box(0.14, 0.14, 0.14, cols[i % 5], 0.04);
  f.position.set(((i * 37) % 100) / 100 * 14 - 7, 0.08, ((i * 53) % 100) / 100 * 6 - 1); scene.add(f); }

// ---------- UFO
const ufo = new THREE.Group(); ufo.position.set(-1.6, 7.9, -6); ufo.rotation.set(0.25, 0, 0.1); ufo.scale.setScalar(0.85); scene.add(ufo);
const silver = std('#e8eefa', { metalness: 0.15, roughness: 0.3 });
const disc = mesh(new THREE.CylinderGeometry(2.6, 3.2, 0.5, 32), silver); ufo.add(disc);
const under = mesh(new THREE.CylinderGeometry(3.2, 1.6, 0.45, 32), std('#c3b6ea', { metalness: 0.1, roughness: 0.4 })); under.position.y = -0.47; ufo.add(under);
const dome = mesh(new THREE.SphereGeometry(1.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#9fe9ff', transmission: 0.3, transparent: true, opacity: 0.75, roughness: 0.05, emissive: '#5fd0ff', emissiveIntensity: 0.35 })); dome.position.y = 0.25; ufo.add(dome);
const lc = ['#ff7aa6', '#ffe27a', '#7af0ff', '#b79cff'];
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const l = mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: lc[i % 4] }), false, false);
  l.position.set(Math.cos(a) * 3.0, -0.12, Math.sin(a) * 3.0); ufo.add(l); }
// 光束
const beam = mesh(new THREE.CylinderGeometry(1.3, 3.2, 6.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#aef4ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), false, false);
beam.geometry = new THREE.CylinderGeometry(1.0, 2.4, 7.4, 32, 1, true); beam.position.set(-1.3, 3.7, -6); beam.material.opacity = 0.12; scene.add(beam);

// ---------- 北欧外星人: 高个、白皙、铂金长发、冰蓝眼睛、银色连体服
function drawNordicFace(g) {
  g.clearRect(0, 0, 300, 300);
  for (const sx of [-1, 1]) {
    const cx = 150 + sx * 62, cy = 140;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 34, 28, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 22); gr.addColorStop(0, '#bff4ff'); gr.addColorStop(0.6, '#3ba8e8'); gr.addColorStop(1, '#1b5fa8');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy + 2, 22, 0, 7); g.fill();
    g.fillStyle = '#0d2a4d'; g.beginPath(); g.arc(cx, cy + 2, 10, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(cx - 12, cy - 12, 10, 10); g.fillRect(cx + 6, cy + 6, 5, 5);
    g.strokeStyle = '#6d5a3a'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 35, 29, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = '#e8d9a8'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 32, cy - 48); g.quadraticCurveTo(cx, cy - 60, cx + 32, cy - 46); g.stroke(); // 浅金眉毛
    g.fillStyle = 'rgba(255,150,170,0.45)'; g.beginPath(); g.ellipse(cx + sx * 8, cy + 58, 26, 13, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#e2b3a6'; g.lineWidth = 4; g.beginPath(); g.moveTo(150, 170); g.lineTo(144, 205); g.lineTo(156, 207); g.stroke();
  g.strokeStyle = '#d9707f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(124, 232); g.quadraticCurveTo(150, 250, 176, 232); g.stroke();
}
function makeNordic() {
  const root = new THREE.Group();
  const skin = std('#fbe9e2', { emissive: new THREE.Color('#fbe9e2'), emissiveIntensity: 0.08 });
  const suit = std('#f1f4fb', { metalness: 0.1, roughness: 0.35, emissive: new THREE.Color('#dfe8ff'), emissiveIntensity: 0.12 }), suitDk = std('#9fb0d6', { metalness: 0.1, roughness: 0.4 });
  const glow = new THREE.MeshBasicMaterial({ color: '#7af0ff' });
  const hair = std('#f6ecc4', { emissive: new THREE.Color('#fff4cc'), emissiveIntensity: 0.12 }), hairHi = std('#fffbe6');
  for (const sx of [-1, 1]) {
    const l = box(0.26, 1.5, 0.28, suit, 0.08); l.position.set(sx * 0.19, 0.85, 0); root.add(l);
    const b = box(0.32, 0.26, 0.42, suitDk, 0.08); b.position.set(sx * 0.19, 0.13, 0.05); root.add(b);
    const st = mesh(new THREE.BoxGeometry(0.04, 1.3, 0.02), glow, false, false); st.position.set(sx * 0.19 + sx * 0.1, 0.9, 0.15); root.add(st);
  }
  const belt = box(0.78, 0.14, 0.42, suitDk, 0.05); belt.position.y = 1.66; root.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.02), glow, false, false); buckle.position.set(0, 1.66, 0.22); root.add(buckle);
  const torso = box(0.82, 1.05, 0.44, suit, 0.14); torso.position.y = 2.25; root.add(torso);
  const emblem = mesh(new THREE.CircleGeometry(0.11, 6), glow, false, false); emblem.position.set(0.2, 2.45, 0.225); root.add(emblem);
  const collar = box(0.5, 0.14, 0.4, suitDk, 0.05); collar.position.y = 2.82; root.add(collar);
  const neck = box(0.2, 0.2, 0.18, skin, 0.05); neck.position.y = 2.92; root.add(neck);
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.52, 2.68, 0); root.add(piv);
    const a = box(0.22, 1.1, 0.24, suit, 0.08); a.position.y = -0.55; piv.add(a);
    const c = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.26), glow, false, false); c.position.y = -1.0; piv.add(c);
    const hnd = box(0.2, 0.22, 0.22, skin, 0.07); hnd.position.y = -1.15; piv.add(hnd);
    piv.rotation.z = sx * 0.08;
    if (sx === 1) { piv.rotation.z = 2.55; piv.rotation.x = -0.2; } // 挥手
  }
  const headG = new THREE.Group(); headG.position.y = 3.0; headG.rotation.set(0.04, -0.12, 0.06); root.add(headG);
  const h = box(0.86, 0.9, 0.76, skin, 0.12); h.position.y = 0.45; headG.add(h);
  const faceTex = canvasTex(300, 300, drawNordicFace);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.42, 0.385); headG.add(face);
  const top = box(0.96, 0.24, 0.86, hair, 0.1); top.position.y = 0.94; headG.add(top);
  const part = box(0.5, 0.14, 0.1, hairHi, 0.04); part.position.set(-0.24, 0.9, 0.4); part.rotation.z = 0.25; headG.add(part);
  const part2 = box(0.4, 0.12, 0.1, hair, 0.04); part2.position.set(0.28, 0.9, 0.4); part2.rotation.z = -0.3; headG.add(part2);
  for (const sx of [-1, 1]) { const s = box(0.16, 1.5, 0.6, hair, 0.06); s.position.set(sx * 0.5, 0.15, -0.04); s.rotation.z = sx * 0.05; headG.add(s); }
  const back = box(0.96, 2.0, 0.24, hair, 0.08); back.position.set(0, -0.1, -0.4); back.rotation.x = 0.06; headG.add(back);
  const tip = box(0.8, 0.22, 0.22, hairHi, 0.08); tip.position.set(0, -1.12, -0.46); headG.add(tip);
  const circ = mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 48), glow, false, false); circ.rotation.x = Math.PI / 2 - 0.12; circ.position.y = 0.98; headG.add(circ); // 发光头环
  const gem = mesh(new THREE.OctahedronGeometry(0.06), glow, false, false); gem.position.set(0, 0.92, 0.52); headG.add(gem);
  root.traverse(o => { if (o.isMesh && o.material !== glow) o.castShadow = true; });
  return root;
}
const alien = makeNordic(); alien.position.set(0.45, 0, 0); alien.rotation.y = -0.18; scene.add(alien);
const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(170,240,255,0.55)'); r.addColorStop(1, 'rgba(170,240,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), depthWrite: false, transparent: true }));
aura.material.opacity = 0.5; aura.scale.set(4, 6, 1); aura.position.set(0.45, 2.4, -0.6); scene.add(aura);

// 粉色方块猫 (仰头看外星人)
const cat = makeCat(); cat.update(1.3, { pitch: -0.3, yaw: 0.35, look: 0.6, lookY: -0.5 });
cat.root.scale.setScalar(0.55); cat.root.position.set(-1.25, 0, 0.6); cat.root.rotation.y = 0.6; scene.add(cat.root);

const sp = makeSparkles(80, [10, 8, 4], '#fff6b0', 0.25, 3, 0.1); scene.add(sp);
[stars, sp].forEach(s => { s.material.uniforms.uTime.value = 1.3; });

const comp = new EffectComposer(renderer);
comp.addPass(new RenderPass(scene, cam));
comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.6, 0.82));
comp.addPass(new OutputPass());
comp.render();

// 2D 标题层
const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g = c2.getContext('2d');
g.drawImage(renderer.domElement, 0, 0);
g.textAlign = 'center'; g.lineJoin = 'round';
const txt = (s, y, size, fill) => { g.font = `900 ${size}px "Noto Sans CJK SC", sans-serif`; g.lineWidth = size * 0.18; g.strokeStyle = '#3a1f5c'; g.strokeText(s, W / 2, y); g.fillStyle = fill; g.fillText(s, W / 2, y); };
txt('北欧外星人', 190, 120, '#fff27a');
txt('NORDIC ALIEN', 270, 56, '#bff4ff');
txt('高个 · 金发 · 蓝眼 · 银色连体服', 1860, 46, '#ffffff');
window.OUT = c2.toDataURL('image/png');
window.READY = true;
