// 人物造型测试页: node render.js preview <t> 用 PAGE=test.html
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeHuman, mixFace, walkPose } from './human.js';
import { POSES } from './poses.js';
window.POSES = POSES; window.walkPose = walkPose;
import { CAST } from './cast.js';
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9dff0');
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 100);
scene.add(new THREE.HemisphereLight('#fff4f0', '#b8a0b0', 1.6));
const sun = new THREE.DirectionalLight('#fff2e6', 2.2); sun.position.set(2, 4, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
const fill = new THREE.DirectionalLight('#dfe8ff', 0.6); fill.position.set(-3, 2, 2); scene.add(fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#d8c4b4' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const comp = new EffectComposer(renderer); comp.addPass(new RenderPass(scene, camera)); comp.addPass(new OutputPass());
const people = Object.entries(CAST).map(([k, s]) => [k, makeHuman(s)]);
people.forEach(([k, p]) => scene.add(p.root));
const out = document.getElementById('out'); const ctx = out.getContext('2d');
window.renderAt = (t) => {
  const mode = window.MODE || 'line';
  const faces = ['neutral', 'smile', 'cold', 'shout', 'sad', 'cry', 'shocked', 'soft'];
  const poses = window.POSES || {};
  people.forEach(([k, p], i) => {
    p.root.visible = true;
    if (mode === 'line') { p.root.position.set((i - (people.length - 1) / 2) * 0.55, 0, 0); p.root.rotation.y = 0; p.update(t, {}, faces[i % faces.length]); }
    else { p.root.position.set(0, 0, 0);  p.update(t, poses[mode.split(':')[3]] ? (typeof poses[mode.split(':')[3]] === 'function' ? poses[mode.split(':')[3]](t) : poses[mode.split(':')[3]]) : {}, mode.split(':')[1] || 'neutral'); p.root.visible = k === mode.split(':')[0]; }
  });
  if (mode === 'line') { camera.position.set(0, 1.2, 9.5); camera.lookAt(0, 0.85, 0); camera.fov = 30; camera.aspect = W / H; }
  else { const [k, f, ang = 0] = mode.split(':'); const sc = people.find(([n]) => n === k)[1].spec.scale; const d = +(window.DIST || 0.75), hy = +(window.HY || 1.56) * sc;
    camera.position.set(Math.sin(+ang) * d, hy + d * 0.6, Math.cos(+ang) * d); camera.lookAt(0, hy, 0); camera.fov = 30; }
  camera.updateProjectionMatrix();
  comp.render(); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
