// 渲染器 + 灯光 + 调色 + 2D 文字层 (从 mango_2026 精简)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export const W = 1080, H = 1920, Q = new URLSearchParams(location.search), SS = +(Q.get('ss') || 1.5);
// 阴影采样 17 次 -> 5 次 (软件渲染提速)
{ const k = 'shadowmap_pars_fragment', c = THREE.ShaderChunk[k], i = c.indexOf('shadow = ('), j = c.indexOf(') * ( 1.0 / 17.0 );'); if (i < 0 || j < 0) throw new Error('shadow chunk'); const q = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + texelSize * vec2( ${x}, ${y} ), shadowCoord.z )`; THREE.ShaderChunk[k] = c.slice(0, i) + 'shadow = (' + [q('0.0', '0.0'), q('-0.9', '-0.4'), q('0.4', '-0.9'), q('0.9', '0.4'), q('-0.4', '0.9')].join(' + ') + ') * 0.2;' + c.slice(j + ') * ( 1.0 / 17.0 );'.length); }
export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
export const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2;
export const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: +(new URLSearchParams(location.search).get('aa') || 0) }));
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95); composer.addPass(bloom); bloom.setSize(W / 2, H / 2);   // 泛光很弱, 小尺寸算就够
composer.addPass(new OutputPass());
// 调色: 压黑场 + S 曲线 + 饱和度 (去掉画面上那层发白的"反光"), 再轻微锐化
export const gradeP = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, heat: { value: 0 }, time: { value: 0 } },   // heat: 热浪扭曲
  vertexShader: `varying vec2 vUv0; void main(){ vUv0 = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; uniform float heat, time; varying vec2 vUv0;
    void main(){ vec2 vUv = vUv0 + heat*vec2(sin(vUv0.y*85.0 + time*7.0) + 0.6*sin(vUv0.y*37.0 - time*4.0), 0.4*sin(vUv0.x*40.0 + time*5.0))*(0.35 + smoothstep(0.1, 0.45, abs(vUv0.x - 0.42))); vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 b = (texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv-vec2(px.x,0.)).rgb + texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb + texture2D(tDiffuse, vUv-vec2(0.,px.y)).rgb)*0.25;
      c = clamp(c + (c - b)*0.35, 0.0, 1.0);
      c = clamp((c - 0.015)/0.985, 0.0, 1.0);
      c = mix(c, c*c*(3.0-2.0*c), 0.25);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = clamp(mix(vec3(l), c, 1.12), 0.0, 1.0);
      gl_FragColor = vec4(c, 1.0); }` }); composer.addPass(gradeP); export const gradeU = gradeP.uniforms;
export const out = document.getElementById('out'); out.width = W * SS; out.height = H * SS; export const ctx = out.getContext('2d'); ctx.scale(SS, SS); ctx.imageSmoothingQuality = 'high';

export const hemi = new THREE.HemisphereLight('#fff4ea', '#c99bb8', 1.5); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.setScalar(+(new URLSearchParams(location.search).get('sm') || 4096));
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
export const amb = new THREE.AmbientLight('#ffffff', +(new URLSearchParams(location.search).get('amb') || 0.62)); scene.add(amb);   // 代替非金属的环境反射
