// 设定图: 泰迪豆豆 不同毛量 + 主人 E 款
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeTeddy } from './teddy.js';
import { makeGirl } from './girl.js';
import { std, mesh } from './lib.js';
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d47f98');
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5));
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.position.set(4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; } scene.add(sun);
const fl = mesh(new THREE.PlaneGeometry(30, 30), std('#e8b48a'), false, true); fl.rotation.x = -Math.PI / 2; scene.add(fl);
const dogs = [0, 0.5, 1.0, 1.6, 'ball'].map(() => { const d = makeTeddy(); scene.add(d.root); return d; });
const girl = makeGirl('E'); scene.add(girl.root);
const out = document.getElementById('out'); const ctx = out.getContext('2d');
window.renderAt = (mode) => {
  const t = 1.3;
  if (mode === 0) {   // 毛量阵列
    dogs.forEach((d, i) => { d.root.visible = true; const row = i < 3 ? 0 : 1; d.root.position.set(row ? (i - 3.5) * 3 : (i - 1) * 2.2, 0, row ? -3 : 1.5); d.root.rotation.y = 0.5; d.root.scale.setScalar(0.8);
      d.update(t, i === 4 ? { fluff: 1.8, ball: 1, peek: 1, tailPeek: 1 } : { fluff: [0, 0.5, 1.0, 1.6][i], bangs: i >= 2 ? (i - 1) * 0.5 : 0, mats: i === 3 ? 1 : 0, stash: i === 3 ? 1 : 0 }); });
    girl.root.visible = false;
    camera.position.set(0, 4, 13); camera.lookAt(0, 1, -0.5);
  } else {   // 特写 + 主人
    dogs.forEach((d, i) => d.root.visible = i === 1);
    dogs[1].root.position.set(0.7, 0, 1.6); dogs[1].root.rotation.y = -1.3; dogs[1].root.scale.setScalar(0.9); dogs[1].update(t, { fluff: 0.1, tongue: true, dress: 1 });
    girl.root.visible = true; girl.root.position.set(-0.6, 0, 0); girl.root.rotation.y = 0.3; girl.update(t, { wave: true });
    camera.position.set(0, 2.6, 8.5); camera.lookAt(0.1, 1.5, 0);
  }
  camera.aspect = W / H; camera.updateProjectionMatrix();
  composer.render(); ctx.drawImage(renderer.domElement, 0, 0);
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
