// 渲染器 + 灯光 + 天空 (横屏 1920x1080)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1920 / 1080, 0.1, 900);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(960, 540), 0.14, 0.5, 1.0)); composer.addPass(new OutputPass());
let cw = 0, ch = 0;
export function render(w = 1920, h = 1080) { if (w !== cw || h !== ch) { renderer.setSize(w, h, false); composer.setSize(w, h); cw = w; ch = h; } camera.aspect = w / h; camera.updateProjectionMatrix(); composer.render(); return renderer.domElement; }
export const hemi = new THREE.HemisphereLight('#ffffff', '#ecd0cc', 2.35); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff6ea', 2.25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.position.set(-4, 9, 8); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -7; c.near = 0.5; c.far = 40; }
export const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }` })); scene.add(sky);
export const setSky = (a, b) => { sky.material.uniforms.top.value.set(a); sky.material.uniforms.bot.value.set(b); };
