// 角色单人立绘: window.shot('dog' | 'girl') 返回 PNG dataURL (1080×1440, 粉色背景 + 圆台 + 光芒)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { canvasTex, std, mesh, makeSparkles, makeDog, makeBraidGirl, makeCat, CAT_GOLD, CAT_SILVER, DOG, DOG_SILVER, GIRL_GOLD, GIRL_SILVER } from './lib.js';

const W = 1080, H = 1440;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, canvas: document.getElementById('out') });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.15, 0.5, 1.0));
composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight('#fff4e8', '#c99bb8', 1.5));
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.position.set(4, 9, 6); scene.add(sun);
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#f597bc') }, bot: { value: new THREE.Color('#ffe0ea') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }` }));
scene.add(sky);
const raysTex = canvasTex(1024, 1024, (g) => { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? 'rgba(255,236,190,0.8)' : 'rgba(255,200,215,0.5)';
  g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + 900 * Math.cos(a), 512 + 900 * Math.sin(a)); g.lineTo(512 + 900 * Math.cos(a + 0.14), 512 + 900 * Math.sin(a + 0.14)); g.fill(); } });
const rays = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: raysTex, transparent: true, depthWrite: false })); rays.position.set(0, 2, -8); scene.add(rays);
const stage = mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.4, 48), std('#f9b6cd'), false, true); stage.position.y = -0.2; scene.add(stage);
const dust = makeSparkles(50, [8, 6, 6], '#ffd34a', 1.3, 33, 0.3); scene.add(dust);
const SETS = { gold: [makeDog(DOG), makeBraidGirl(GIRL_GOLD), makeCat(CAT_GOLD)], silver: [makeDog(DOG_SILVER), makeBraidGirl(GIRL_SILVER), makeCat(CAT_SILVER)] };
for (const l of Object.values(SETS)) for (const o of l) scene.add(o.root);
const BG = { gold: ['#f597bc', '#ffe0ea', '#f9b6cd', 'rgba(255,236,190,0.8)', 'rgba(255,200,215,0.5)', '#ffd34a'],
             silver: ['#8fb2ec', '#e4ecfb', '#c9d6f2', 'rgba(255,255,255,0.75)', 'rgba(200,215,250,0.5)', '#e8f0ff'] };
const mkRays = (a, b) => canvasTex(1024, 1024, (g) => { for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? a : b;
  g.beginPath(); g.moveTo(512, 512); g.lineTo(512 + 900 * Math.cos(t), 512 + 900 * Math.sin(t)); g.lineTo(512 + 900 * Math.cos(t + 0.14), 512 + 900 * Math.sin(t + 0.14)); g.fill(); } });
const RAYS = Object.fromEntries(Object.entries(BG).map(([k, c]) => [k, mkRays(c[3], c[4])]));

window.shot = (who, set = 'gold') => {
  for (const l of Object.values(SETS)) for (const o of l) o.root.visible = false;
  const [dog, girl, cat] = SETS[set], c = BG[set];
  sky.material.uniforms.top.value.set(c[0]); sky.material.uniforms.bot.value.set(c[1]); stage.material.color.set(c[2]);
  rays.material.map = RAYS[set]; dust.material.uniforms.uColor.value.set(c[5]);
  let tgt;
  if (who === 'cat') { cat.root.position.set(0.2, 0, 0.3); cat.root.rotation.y = 0.8; cat.update(1.37, { yaw: -0.6, tilt: 0.15, look: -0.3 }); tgt = [0, 0.95, -0.2]; camera.position.set(0, 2.1, 8.4); rays.rotation.z = 0.2; }
  else if (who === 'pair') { girl.root.position.set(-0.75, 0, -0.2); girl.root.rotation.y = 0.3; girl.update(0.6, { wave: true, headYaw: 0.2, headTilt: 0.08 });
    cat.root.position.set(0.85, 0, 0.5); cat.root.rotation.y = -0.35; cat.update(1.37, { eyes: 'happy', yaw: 0.2, tilt: 0.12 }); tgt = [0, 1.55, 0]; camera.position.set(0, 2.4, 10.5); rays.rotation.z = 0.25; }
  else if (who === 'dog') { dog.root.rotation.y = 0.45; dog.update(1.37, { wag: 1, yaw: -0.25, tilt: 0.15, look: -0.3 }); tgt = [0, 1.0, -0.3]; camera.position.set(0, 2.2, 8.6); rays.rotation.z = 0.1; }
  else { girl.root.position.set(0, 0, 0); girl.root.rotation.y = 0.3; girl.update(0.6, { wave: true, headYaw: -0.15, headTilt: 0.08 }); tgt = [0, 1.65, 0]; camera.position.set(0, 2.3, 9.6); rays.rotation.z = 0.3; }
  camera.lookAt(...tgt); dust.material.uniforms.uTime.value = 3;
  composer.render();
  return renderer.domElement.toDataURL('image/png');
};
window.READY = true;
