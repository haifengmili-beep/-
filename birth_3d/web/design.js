// 角色设计卡: ?card=mom (妈妈单人) | duo (妈妈 + 女儿 D)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { canvasTex, std, mesh, box } from './lib.js';
import { makeGirl, LOOKS } from './girl.js';
const W = 1080, H = 1920, FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');
const card = new URLSearchParams(location.search).get('card') || 'mom';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d47e96');
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.6));
const sun = new THREE.DirectionalLight('#fff0e0', 2.2); sun.position.set(-4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -5; c.right = 5; c.top = 5; c.bottom = -5; } scene.add(sun);
const wall = mesh(new THREE.PlaneGeometry(30, 20), std('#d47e96'), false, true); wall.position.set(0, 6, -4); scene.add(wall);
const plank = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d4925f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(140,80,50,0.35)'; g.fillRect(0, y, w, 4); } });
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 4);
const fl = mesh(new THREE.PlaneGeometry(30, 30), std('#ffffff', { map: plank }), false, true); fl.rotation.x = -Math.PI / 2; scene.add(fl);
const rim = mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.03, 64), std('#f1dcae'), false, true); rim.position.set(0, 0.015, 1.2); scene.add(rim);
const rug = mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.04, 64), std('#bcd6e6'), false, true); rug.position.set(0, 0.02, 1.2); scene.add(rug);

const mom = makeGirl('M'); scene.add(mom.root);
let girl = null;
if (card === 'duo') { girl = makeGirl('D'); scene.add(girl.root); }
const t = 1.3;
if (card === 'mom') {
  mom.root.position.set(0, 0.02, 0.4); mom.root.rotation.y = -0.6;
  mom.update(t, { mood: 'smile', look: 0.4, armLZ: -2.3, armLX: -0.3, headYaw: 0.3, tilt: 0.08, keepPos: true });
  camera.position.set(0.2, 2.4, 9.8); camera.lookAt(0, 2.05, 0.4);
} else {
  mom.root.position.set(-0.62, 0.02, 0.4); mom.root.rotation.y = 0.35;
  mom.update(t, { mood: 'smile', look: 0.6, armRZ: 0.75, armRX: -0.45, headYaw: 0.25, tilt: -0.12, keepPos: true });
  girl.root.position.set(0.62, 0.02, 0.45); girl.root.rotation.y = -0.35;
  girl.update(t, { mood: 'smile', look: -0.6, armLZ: -0.75, armLX: -0.45, headYaw: -0.25, tilt: 0.12, keepPos: true });
  camera.position.set(0, 2.2, 10.6); camera.lookAt(0, 1.6, 0.4);
}
composer.render();
const out = document.getElementById('out'), ctx = out.getContext('2d'); ctx.drawImage(renderer.domElement, 0, 0);
const txt = (s, x, y, size, fill) => { ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fill; ctx.fillText(s, x, y); };
ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(70, 70, 940, 220, 40); ctx.fill();
ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.roundRect(90, 90, 180, 180, 30); ctx.fill();
const L = LOOKS.M;
if (card === 'mom') {
  txt('M', 180, 182, 110, '#ffffff');
  txt(L.name, 620, 140, 56, '#42263f'); txt(L.sub, 620, 205, 40, '#a07090');
  const sw = ['#4a3438', '#a39aa0', '#ec8fa6', '#fff3e6', '#9a88c4', '#ffd76a', '#8a5a42'];
  sw.forEach((c, i) => { const x = 620 + (i - (sw.length - 1) / 2) * 44; ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 16, 236, 32, 32, 8); ctx.fill(); ctx.stroke(); });
  const notes = ['黑发里夹着几缕白发 · 脑后低盘发 + 发簪', '和女儿同款小雏菊发夹', '细框老花镜 · 眼角细纹'];
  notes.forEach((s, i) => { ctx.font = `34px ${FONT}`; const w = ctx.measureText(s).width + 44; const y = 1735 + i * 66;
    ctx.fillStyle = 'rgba(66,38,63,0.78)'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y - 30, w, 60, 30); ctx.fill(); txt(s, 540, y + 2, 34, '#ffffff'); });
} else {
  txt('M+D', 180, 182, 70, '#ffffff');
  txt('妈妈 & 女儿', 620, 145, 58, '#42263f'); txt('玫瑰开衫 × 星星卫衣 · 同款雏菊发夹', 620, 215, 34, '#a07090');
}
window.SHOT = out.toDataURL('image/png'); window.READY = true;
