// 新女主人 + 狗狗 角色展示: 卧室里转一圈镜头, 下方显示配色卡. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, back, rng, canvasTex, std, mesh, box, makeSparkles, makeCat, makeGirl, makeDog, OWNER, DOG } from './lib.js';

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

const girl = makeGirl(); girl.root.position.set(-0.75, 0, 0); scene.add(girl.root);
const dog = makeDog(); dog.root.position.set(0.95, 0, 0.5); dog.root.rotation.y = -0.35; scene.add(dog.root);

function txt(s, x, y, size, fill, stroke = INK, lw = 10) {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
const SW = [['樱花粉', OWNER.main], ['奶白', OWNER.trim], ['天空蓝', OWNER.sash], ['柠檬黄', '#ffd76a'], ['牛仔蓝', OWNER.denim], ['奶油杏', DOG.fur]];

window.renderAt = (t, opt = {}) => {
  const ang = opt.angle ?? (0.55 * Math.sin(t * 0.45));
  const dist = opt.dist ?? 11.5, ty = opt.ty ?? 1.35;
  camera.position.set(Math.sin(ang) * dist, ty + 0.9 + 0.08 * Math.sin(t * 1.3), Math.cos(ang) * dist);
  camera.lookAt(0.1, ty, 0);
  const phase = Math.floor(t / 3) % 3;
  girl.update(t, { wave: phase === 0, headYaw: phase === 1 ? 0.5 : undefined, look: phase === 1 ? 1 : undefined, nod: phase === 2 });
  dog.update(t, { hop: phase === 0, excited: true, happy: phase !== 1, headYaw: phase === 1 ? -0.15 : undefined, lookUp: phase === 1 });
  sparkle.material.uniforms.uTime.value = t; petals.material.uniforms.uTime.value = t;
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0);
  if (!opt.clean) {
    const a = back(clamp(t / 0.5));
    ctx.save(); ctx.translate(540, 210); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-380, -100, 760, 200, 36); ctx.fill();
    txt('新主人 & 狗狗', 0, -28, 76, INK, null); txt('颜色一套搭配', 0, 50, 50, OWNER.mainDk, null); ctx.restore();
    // 配色卡
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect(60, 1590, 960, 250, 30); ctx.fill();
    SW.forEach(([n, c], i) => {
      const x = 140 + i * 160, y = 1680 - 6 * Math.abs(Math.sin(t * 3 + i));
      ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - 50, y - 50, 100, 100, 20); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(66,38,63,0.25)'; ctx.stroke();
      txt(n, x, 1790, 34, INK, null);
    });
  }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
