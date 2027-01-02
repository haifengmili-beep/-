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
composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(540, 960), 0.14, 0.5, 1.0)); composer.addPass(new OutputPass());
let cw = 0, ch = 0;
export function render(w = 1920, h = 1080) { if (w !== cw || h !== ch) { renderer.setSize(w, h, false); composer.setSize(w, h); cw = w; ch = h; } camera.aspect = w / h; camera.updateProjectionMatrix(); composer.render(); return renderer.domElement; }
export const hemi = new THREE.HemisphereLight('#ffffff', '#ecd0cc', 2.35); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff6ea', 2.25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.position.set(-4, 9, 8); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 8; c.bottom = -7; c.near = 0.5; c.far = 40; }
export const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }` })); scene.add(sky);
export const setSky = (a, b) => { sky.material.uniforms.top.value.set(a); sky.material.uniforms.bot.value.set(b); };

// ---------------- 狗眼滤镜: 把红绿合并成一类 (红绿色盲算法), 只剩蓝和黄; 可再加模糊和明暗
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const DOGFX = { uniforms: { tDiffuse: { value: null }, dog: { value: 0 }, blur: { value: 0 }, gain: { value: 1 }, lin: { value: 0 }, asp: { value: 1920 / 1080 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float dog, blur, gain, lin, asp; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; if (blur > 0.0001) { float n = 1.0; for (int i = 1; i < 40; i++) { float r = sqrt(float(i) / 40.0) * blur, a = float(i) * 2.39996; c += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a) * asp) * r).rgb; n += 1.0; } c /= n; }
      if (dog > 0.001) { vec3 l = lin > 0.5 ? max(c, 0.0) : pow(max(c, 0.0), vec3(2.2)); float y = 0.29275 * l.r + 0.70725 * l.g; float bb = max(0.0, l.b + 0.02234 * (l.g - l.r)), s = clamp((y - bb) / max(y, 0.001), 0.0, 1.0); vec3 d = vec3(y * (1.0 + 0.32 * s), y * (1.0 - 0.02 * s), bb); d = mix(vec3(dot(d, vec3(0.3, 0.6, 0.1))), d, 1.0); d = lin > 0.5 ? d : pow(d, vec3(1.0 / 2.2)); c = mix(c, d, dog); }
      gl_FragColor = vec4(c * gain, 1.0); }` };
const dogPass = new ShaderPass(DOGFX); dogPass.enabled = false; composer.addPass(dogPass);
export const setFx = (dog = 0, blur = 0, gain = 1) => { dogPass.uniforms.dog.value = dog; dogPass.uniforms.blur.value = blur; dogPass.uniforms.gain.value = gain; dogPass.enabled = dog > 0.001 || blur > 0.0001 || gain !== 1; };
// 电视节目: 先把“节目”场景渲到 tvA, 过滤镜到 tvB, 再当屏幕贴图
const RT = s => new THREE.WebGLRenderTarget(1024, 576, { type: THREE.HalfFloatType, samples: s, colorSpace: THREE.LinearSRGBColorSpace }), tvA = RT(4), tvB = RT(0); tvB.texture.generateMipmaps = true; tvB.texture.minFilter = THREE.LinearMipmapLinearFilter; tvB.texture.anisotropy = 8;
export const tvTex = tvB.texture, tvCam = new THREE.PerspectiveCamera(30, 1024 / 576, 0.1, 900);
const qm = new THREE.ShaderMaterial({ ...DOGFX, uniforms: THREE.UniformsUtils.clone(DOGFX.uniforms), depthTest: false }), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm)); qs.children[0].frustumCulled = false;
export function renderTV({ dog = 0, blur = 0, gain = 1 } = {}) { renderer.setRenderTarget(tvA); renderer.clear(); renderer.render(scene, tvCam); const u = qm.uniforms; u.tDiffuse.value = tvA.texture; u.dog.value = dog; u.blur.value = blur; u.gain.value = gain; u.lin.value = 1; renderer.setRenderTarget(tvB); renderer.render(qs, qc); renderer.setRenderTarget(null); }
