// 金色主人 + 金毛方块狗 两张图. window.renderPic(n) 返回 jpg dataURL.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles, makePerson, makeDog } from './lib.js';

const W = 1080, H = 1920, FONT = '"WenQuanYi Zen Hei", sans-serif', INK = '#42263f';
await document.fonts.load(`80px ${FONT}`, '金');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.22, 0.5, 0.95));
composer.addPass(new OutputPass());
const ctx = document.getElementById('out').getContext('2d');

const hemi = new THREE.HemisphereLight('#fff4e0', '#c9a08a', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe2b0', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#7fb4ee') }, bot: { value: new THREE.Color('#ffd9a0') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.4, vP.y)), 1.0); }`,
})); scene.add(sky);

// ---------------- 户外: 金色黄昏草地
const outside = new THREE.Group(); scene.add(outside);
{
  const grass = mesh(new THREE.PlaneGeometry(200, 200), std('#9acb6e'), false, true); grass.rotation.x = -Math.PI / 2; outside.add(grass);
  const path = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.02, 40), std('#f3d9a4'), false, true); path.position.set(0, 0.01, 0.3); outside.add(path);
  const cols = ['#f39cb4', '#8fb6ee', '#f6cf78', '#84cda2', '#b79ce8', '#f7a882'], r = rng(21);
  const winTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,190,90,0.55)'; for (let y = 16; y < h; y += 40) for (let x = 14; x < w; x += 38) g.fillRect(x, y, 22, 26); });
  for (let i = 0; i < 22; i++) {
    const h = 3 + r() * 8, w = 1.8 + r() * 1.4, ang = Math.PI * 1.1 + (i / 22) * Math.PI * 0.8, rad = 18 + r() * 8;
    const b = mesh(rbox(w, h, 2, 0.08), std(cols[i % 6])); b.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad); b.lookAt(0, h / 2, 0); outside.add(b);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.85), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.9 })); win.position.z = 1.01; b.add(win);
  }
  for (let i = 0; i < 6; i++) { // 树
    const x = [-3.4, 3.6, -5.5, 5.2, -2.2, 2.6][i], z = [-2.5, -3, -6, -6.5, -9, -9.5][i];
    const tr = box(0.3, 1.4, 0.3, '#b47a4c', 0.05); tr.position.set(x, 0.7, z); outside.add(tr);
    const cr = box(1.5, 1.4, 1.5, ['#6fbf6a', '#88cf72', '#f6a6c0'][i % 3], 0.3); cr.position.set(x, 2.0, z); outside.add(cr);
  }
  const petal = ['#f58fb0', '#f7d264', '#b597ec', '#ffffff'];
  for (let i = 0; i < 70; i++) { const f = box(0.12, 0.12, 0.12, petal[i % 4], 0.04); const a = r() * 6.28, d = 2.4 + r() * 5; f.position.set(Math.cos(a) * d, 0.08, Math.sin(a) * d - 1); outside.add(f); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const p = box(1.4 + r(), 0.7 + r() * 0.4, 1, '#fff6ea', 0.25); p.castShadow = false; p.position.set(k * 0.9, (k % 2) * 0.3, 0); c.add(p); } c.position.set(-14 + i * 6, 9 + r() * 5, -20); outside.add(c); }
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff0b8' })); sunBall.position.set(-12, 9, -60); outside.add(sunBall);
}
// ---------------- 室内: 粉紫卧室
const room = new THREE.Group(); scene.add(room);
{
  const plank = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h); const r = rng(3); for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); } });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 16), std('#fff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(16, 9), std('#f2a7c3'), false, true); backW.position.set(0, 4.5, -3.4); room.add(backW);
  const leftW = mesh(new THREE.PlaneGeometry(10, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-3.6, 4.5, 1.6); room.add(leftW);
  const skyline = canvasTex(512, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb98a'); gr.addColorStop(1, '#ffe6b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea']; for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh); } });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(1.4, 3.2, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 1.4, 4.2], [2.9, 0.16, 1.4, 2.2], [0.16, 2.1, 0, 3.2], [0.16, 2.1, 2.8, 3.2], [0.1, 1.9, 1.4, 3.2]]) { const f = box(w, h, 0.14, '#fff', 0.03); f.position.set(x, y, -3.33); room.add(f); }
  const curtain = box(0.8, 2.3, 0.06, '#ec86ad', 0.03); curtain.position.set(-0.3, 3.2, -3.28); room.add(curtain);
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.2, 0.015, 0.2); room.add(rug);
  const cab = box(1.4, 1.1, 0.8, '#a98ad8', 0.06); cab.position.set(-2.5, 0.55, -2.8); room.add(cab);
  const pot = box(0.45, 0.45, 0.45, '#ec8a74', 0.06); pot.position.set(-2.5, 1.33, -2.8); room.add(pot);
  for (let i = 0; i < 5; i++) { const l = box(0.12, 0.6, 0.12, '#5aae73', 0.04); l.position.set(-2.62 + i * 0.06, 1.85, -2.8); l.rotation.z = -0.5 + i * 0.25; room.add(l); }
  const bed = box(1.4, 0.4, 0.9, '#ffd36b', 0.15); bed.position.set(2.3, 0.2, -2.3); room.add(bed);   // 狗窝
  const bone = box(0.5, 0.12, 0.14, '#ffffff', 0.05); bone.position.set(-1.3, 0.07, 1.1); bone.rotation.y = 0.6; room.add(bone);
  const ball = mesh(new THREE.SphereGeometry(0.16, 20, 14), std('#7fd0f0')); ball.position.set(1.6, 0.16, 1.2); room.add(ball);
}

// ---------------- 角色: 金发主人 + 金毛狗
const girl = makePerson({ hair: '#f2c24e', hairHi: '#ffdc7a', dress: '#3fb0a0', dressDk: '#2f9384' }); scene.add(girl.root);
const dog = makeDog(); scene.add(dog.root);
const sparkle = makeSparkles(90, [10, 7, 6], '#ffd98a', 0.5, 7); sparkle.position.set(0, 0, -1); scene.add(sparkle);
const hearts = [];
for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, color: '#ff6f9c', depthWrite: false })); scene.add(s); hearts.push(s); }

function caption(lines) {
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  lines.forEach(([txt, size, col, y]) => {
    ctx.font = `bold ${size}px ${FONT}`; ctx.lineWidth = size * 0.22; ctx.strokeStyle = INK; ctx.strokeText(txt, W / 2, y);
    ctx.fillStyle = col; ctx.fillText(txt, W / 2, y);
  });
}

window.renderPic = (n) => {
  const t = n === 1 ? 2.3 : 1.25;
  if (n === 1) {
    outside.visible = true; room.visible = false; scene.background = null; sky.visible = true;
    sun.position.set(-6, 6, 5); hemi.intensity = 1.6;
    girl.root.position.set(-0.55, 0, 0); girl.root.rotation.y = 0.35;
    girl.update(t, { wave: true, headYaw: 0.35 });
    dog.root.position.set(0.75, 0, 0.5); dog.root.rotation.y = -0.6;
    dog.update(t, { sit: true, headYaw: 0.1, headTilt: 0.18, headPitch: -0.15, look: -0.4 });
    hearts.forEach((h, i) => { h.visible = i < 3; h.position.set(0.3 + i * 0.35, 3.0 + i * 0.4, 0.4); h.scale.setScalar(0.32 - i * 0.05); });
    camera.position.set(0.3, 2.6, 12.5); camera.lookAt(0.15, 2.05, 0);
  } else {
    outside.visible = false; room.visible = true; sky.visible = true;
    sun.position.set(4, 9, 6); hemi.intensity = 1.5;
    girl.root.position.set(-0.6, 0, -0.1); girl.root.rotation.y = 0.55;
    girl.update(t, { reach: false, wave: false, headYaw: 0.25 });
    // 两只手都伸向狗狗
    girl.root.children.filter(c => c.isGroup && Math.abs(c.position.x) === 0.48).forEach((a, i) => { a.rotation.x = -1.0; a.rotation.z = i ? 0.15 : -0.15; });
    dog.root.position.set(0.65, 0, 0.7); dog.root.rotation.y = -0.75;
    dog.update(t, { jump: 0.25, pitch: -0.55, paws: true, headPitch: 0.45, headTilt: -0.2, headYaw: 0.15, look: -0.6 });
    hearts.forEach((h, i) => { h.visible = true; const a = i * 0.9; h.position.set(0.1 + Math.cos(a) * 1.1, 2.7 + (i % 3) * 0.45 + i * 0.08, 0.3 + Math.sin(a) * 0.4); h.scale.setScalar(0.22 + (i % 3) * 0.07); });
    camera.position.set(1.2, 2.6, 12); camera.lookAt(0.2, 2.0, 0);
  }
  if (n === 3) {   // 单人: 金发主人
    outside.visible = true; room.visible = false; sun.position.set(-6, 6, 5); hemi.intensity = 1.6;
    girl.root.visible = true; dog.root.visible = false;
    girl.root.position.set(0, 0, 0); girl.root.rotation.y = 0.2;
    girl.update(2.3, { wave: true, headYaw: 0.15 });
    hearts.forEach((h, i) => { h.visible = i < 4; h.position.set(-0.9 + i * 0.6, 3.6 + (i % 2) * 0.4, 0.3); h.scale.setScalar(0.28 - (i % 2) * 0.06); });
    camera.position.set(0.2, 2.2, 9.5); camera.lookAt(0, 1.85, 0);
  } else if (n === 4) {   // 单狗: 金毛
    outside.visible = true; room.visible = false; sun.position.set(-6, 6, 5); hemi.intensity = 1.6;
    girl.root.visible = false; dog.root.visible = true;
    dog.root.position.set(0, 0, 0); dog.root.rotation.y = -0.45;
    dog.update(2.3, { sit: true, headYaw: 0.35, headTilt: 0.2, headPitch: -0.05, look: 0.2 });
    hearts.forEach((h, i) => { h.visible = i < 3; h.position.set(-0.7 + i * 0.6, 2.15 + (i % 2) * 0.15, 0.3); h.scale.setScalar(0.2 - (i % 2) * 0.04); });
    camera.position.set(0.3, 1.8, 8.0); camera.lookAt(0, 1.15, 0);
  } else { girl.root.visible = true; dog.root.visible = true; }
  sparkle.material.uniforms.uTime.value = t * 3 + n;
  composer.render();
  ctx.clearRect(0, 0, W, H); ctx.drawImage(renderer.domElement, 0, 0);
  if (n === 1) caption([['金色主人 & 金毛狗狗', 82, '#ffe15a', 210], ['Golden girl & her golden pup', 40, '#ffffff', 280]]);
  else if (n === 3) caption([['金色头发的主人', 82, '#ffe15a', 210], ['The golden-haired owner', 40, '#ffffff', 280]]);
  else if (n === 4) caption([['金毛狗狗', 90, '#ffe15a', 210], ['The golden pup', 40, '#ffffff', 280]]);
  else caption([['一回家，它就扑过来了', 76, '#ffe15a', 210], ['Home again. Here comes the hug!', 40, '#ffffff', 280]]);
  return document.getElementById('out').toDataURL('image/jpeg', 0.93);
};
window.READY = true;
