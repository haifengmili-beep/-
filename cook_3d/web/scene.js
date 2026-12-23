// 《83岁的妈妈，为什么非要抢着做饭？》 竖屏 3D 剧情短片. window.renderAt(t) 决定性渲染一帧.
// 暗线: 同一个盘子碎两次 (她 83 岁 / 我 7 岁), 同一头蒜递两次 (她给我 / 我给她).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, makeSparkles, heartTex, canvasTex, rng, rbox, std } from './util.js';
import { makeHuman, mixFace, FACE } from './human.js';
import { CAST } from './cast.js';
import { reach, aim } from './cloth.js';
import { buildKitchen, buildLiving, drawSky, chairGeo, tableGeo, cleaver, clove, garlic, plate, shards, bokchoy, bowl, spatula } from './sets.js';

const W = 1080, H = 1920, PI = Math.PI, INK = '#2b1834', FONT = '"Noto Serif SC"';
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.scenes, STARTS = []; { let a = 0; for (const s of SHOTS) { STARTS.push(a); a += s.d; } }
const TITLE = ['83岁的妈妈，', '为什么非要', '抢着做饭？'], END = ['今晚，喊她一声：', '“妈，来帮我', '剥头蒜。”'];
await document.fonts.load(`900 80px ${FONT}`, SHOTS.flatMap(s => s.caps.map(c => c[2] + c[3])).join('') + TITLE.join('') + END.join('') + '动画演绎她抢的不是活是我还有用“”。，？');
const V = (x, y, z) => new THREE.Vector3(x, y, z), L3 = (a, b, k) => a.clone().lerp(b, k);
const at = (t, a, b) => smooth((t - a) / (b - a));
const key = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [t0, a] = ks[i - 1], [t1, b] = ks[i], k = smooth((t - t0) / (t1 - t0)); return typeof a === 'number' ? lerp(a, b, k) : L3(a, b, k); } return ks[ks.length - 1][1]; };

// ------------------------------------------------------------------ 渲染器
const SS = +(new URLSearchParams(location.search).get('ss') || 1);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 60), scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 2, aperture: 0.003, maxblur: 0.007 }); composer.addPass(bokeh); bokeh.enabled = false;   // 不要景深: 更清晰, 也快四成
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W * SS / 2, H * SS / 2), 0.2, 0.5, 0.9)); composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uVig: { value: 0.35 }, uSat: { value: 1 }, uExpo: { value: 1 }, uCCTV: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uSat, uExpo, uCCTV; uniform vec3 uTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv; if (uCCTV > 0.5) { vec2 q = vUv - 0.5; uv = 0.5 + q * (0.93 + 0.22*dot(q,q)); }
      vec3 c = texture2D(tDiffuse, uv).rgb * uExpo * uTint; float l = dot(c, vec3(0.3,0.59,0.11)); c = mix(vec3(l), c, uSat);
      if (uCCTV > 0.5) { c *= 0.93 + 0.07*sin(vUv.y*1920.*0.785); c += (hash(floor(vUv*vec2(540.,960.)) + fract(uTime*7.)*91.) - 0.5)*0.07; c += 0.035*smoothstep(0.02,0.0,abs(fract(vUv.y + uTime*0.13)-0.5)); }
      c += (hash(vUv*vec2(1080.,1920.) + fract(uTime*7.)*91.) - 0.5)*0.012;
      c *= mix(1.0, smoothstep(1.0,0.3,length((vUv-0.5)*vec2(1.0,1.2))), uVig); gl_FragColor = vec4(c,1.0); }` });
composer.addPass(grade); const G = grade.uniforms;
const out = document.getElementById('out'), ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff', '#c9a6a0', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.015;
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 }); scene.add(sun, sun.target);
const PL = [0, 1, 2].map(() => { const l = new THREE.PointLight('#fff', 0, 7, 1.6); scene.add(l); return l; });

// ------------------------------------------------------------------ 布景 + 人物 + 道具
const OX = 30, LX = -30;
const KN = buildKitchen(scene, 0, false), KO = buildKitchen(scene, OX, true), LV = buildLiving(scene, LX);
const P = {}; for (const [k, s] of Object.entries(CAST)) { P[k] = makeHuman(s); scene.add(P[k].root); }
const { old, dau, ymom, kid } = P;
const T = { knife: cleaver(), garlic: garlic(1.35), garlic2: garlic(1.35), clove: clove(), dish: plate(true), plate: plate(false), shards: shards(), greens: bokchoy(3), greens2: bokchoy(4), bowl: bowl(), spat: spatula(), chair: chairGeo(), chair2: chairGeo('#8fb4a8', '#fff6e4'), table: tableGeo(), stool: chairGeo('#c98f5c', '#e8b98a'), rag: new THREE.Mesh(rbox(0.17, 0.025, 0.12, 0.012), std('#8fc3e8')) };
T.stool.scale.set(0.85, 0.8, 0.85); T.rag.castShadow = true; T.clove.scale.setScalar(1.5); for (const o of Object.values(T)) { o.visible = false; scene.add(o); }
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
// 热气
const puffTex = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,0.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const steam = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
function steamAt(x, y, z, t, k = 1) { steam.forEach((s, i) => { const u = (t * 0.4 + i / 16) % 1; s.visible = k > 0; s.position.set(x + 0.08 * Math.sin(i * 2.4) + 0.06 * Math.sin(t + i), y + u * 0.75, z + 0.06 * Math.cos(i * 3.1)); s.scale.setScalar(0.1 + u * 0.32); s.material.opacity = 0.42 * k * Math.sin(PI * Math.min(1, u * 1.3)) * (1 - u); }); }
const motes = makeSparkles(46, [4, 2.4, 3], '#ffe9c4', 0.15, 7, 0.03); scene.add(motes);
const hideAll = () => { KN.g.visible = KO.g.visible = LV.g.visible = false; KN.C.visible = KO.C.visible = true; for (const p of Object.values(P)) p.root.visible = false; for (const o of Object.values(T)) o.visible = false; steam.forEach(s => s.visible = false); PL.forEach(l => l.intensity = 0); G.uCCTV.value = 0; G.uTint.value.set(1, 1, 1); G.uSat.value = 1.06; G.uExpo.value = 1.06; G.uVig.value = 0.25; motes.visible = true; scene.background = null; };
const lamp = (i, x, y, z, c, v) => { PL[i].position.set(x, y, z); PL[i].color.set(c); PL[i].intensity = v; };
const sunAt = (x, y, z, tx, ty, tz, c, v) => { sun.position.set(x, y, z); sun.target.position.set(tx, ty, tz); sun.color.set(c); sun.intensity = v; };

function kitchen(t, mode = 'day', stir = 1) {   // day 白天 / gold 傍晚金色 / past 四十多年前
  const old_ = mode === 'past', K = old_ ? KO : KN, X = old_ ? OX : 0; K.g.visible = true; K.tick(t, stir); motes.position.set(X, 0, -0.6); drawSky(K.win.tex, mode === 'gold' ? 'dawn' : 'morning', t);
  if (mode === 'day') { hemi.color.set('#fff4e6'); hemi.groundColor.set('#e0b09a'); hemi.intensity = 1.55; sunAt(2.6, 3.0, 2.2, -0.1, 0.7, -0.3, '#ffe6c4', 2.1); lamp(0, -1.3, 2.0, 1.4, '#ffd9b8', 1.2); }
  if (mode === 'cold') { hemi.color.set('#eef0f6'); hemi.groundColor.set('#c9a8a4'); hemi.intensity = 1.35; sunAt(2.4, 3.0, 2.0, 0, 0.7, -0.6, '#ffeedd', 1.6); lamp(0, -1.3, 2.0, 1.2, '#f0d8d8', 0.7); G.uSat.value = 0.86; }
  if (mode === 'gold') { hemi.color.set('#ffeccf'); hemi.groundColor.set('#e2a184'); hemi.intensity = 1.45; sunAt(2.9, 2.2, 1.3, -0.1, 0.7, -0.7, '#ffc582', 2.9); lamp(0, -1.4, 1.9, 1.2, '#ffc79a', 1.5); }
  if (old_) { hemi.color.set('#ffefcf'); hemi.groundColor.set('#cf9c78'); hemi.intensity = 1.5; sunAt(OX + 2.7, 2.7, 1.8, OX - 0.1, 0.7, -0.4, '#ffd49a', 2.4); lamp(0, OX - 1.3, 1.9, 1.3, '#ffcf9a', 1.2); G.uTint.value.set(1.05, 1.0, 0.87); G.uSat.value = 0.86; G.uVig.value = 0.4; }
  return X;
}
function living(t, a = 1, b = 1, c = 1, door = 1) {   // a 吊灯, b 落地灯, c 厨房门里的光
  LV.g.visible = true; motes.position.set(LX, 0, 0.4); drawSky(LV.sky, 'night', t); LV.door(door);
  hemi.color.set('#ffe6d2').lerp(new THREE.Color('#7f8fd0'), 1 - (a + b) / 2); hemi.groundColor.set('#a87878'); hemi.intensity = 0.62 + 0.45 * a + 0.12 * b;
  sunAt(LX + 1.6, 2.6, 2.6, LX - 0.2, 0.5, 0, a + b > 0.05 ? '#ffe0c0' : '#a9baf5', 0.55 + 0.8 * a);
  lamp(0, LX - 0.25, 2.05, 0.5, '#ffe2b4', 2.6 * a); lamp(1, LX - 1.45, 1.3, -0.35, '#ffb469', 2.6 * b); lamp(2, LX + 0.95, 1.3, -1.15, '#ffc478', 3.4 * c * door);
  LV.ceM.emissiveIntensity = 1.1 * a + 0.02; LV.shM.emissiveIntensity = 1.1 * b + 0.02; LV.inM.color.setScalar(0.12 + 0.95 * c); G.uVig.value = 0.42;
}

// ------------------------------------------------------------------ 表演小工具
const F = (a, o = {}) => ({ ...mixFace(a, a, 0), ...o });
const mf = (a, b, k) => mixFace(a, b, k);
function stand(p, x, z, ry, t, o = {}) { p.root.position.set(x, o.y || 0, z); p.root.rotation.set(0, ry, 0); p.update(t, { spine: o.spine || [0.06, 0, 0], head: o.head || [0.05, 0, 0], leg: o.leg || [[0.02, 0.04, 0.02], [0.02, 0.04, 0.02]], arm: o.arm || [[0.25, 0.14, 0, 0.5], [0.25, 0.14, 0, 0.5]], sway: o.sway || 0, ground: o.ground, drop: o.drop, bob: o.bob }, o.face || 'neutral', { look: o.look || [0, 0], talk: o.talk || 0, breath: o.breath ?? 1, blink: o.blink ?? true }); }
function sit(p, x, z, ry, t, o = {}) { const s = p.spec, lk = s.leg ?? 1, hip = 0.855 - 0.76 * (1 - lk); stand(p, x, z, ry, t, { leg: [[1.42, 0.07, 1.4], [1.42, 0.07, 1.4]], ...o, drop: hip - ((o.h ?? 0.4) + 0.1) / s.scale }); }
const headOf = (p) => p.headG.localToWorld(V(0, 0.09, 0));
function look(p, tx, ty, tz, k = 1, tilt = 0) { p.root.updateMatrixWorld(true); const d = V(tx, ty, tz).sub(headOf(p)).normalize(); d.z += 0.35; const q = Math.hypot(d.x, d.z); d.y = Math.max(d.y, -0.42 * q) + 0.04; aim(p, d, V(tilt, 1, 0), k); }
const L_ = 0, R_ = 1;   // 人物自己的左手 (+x) / 右手
const DOWN = V(0, -1, 0), UP = V(0, 1, 0);
// 双手端盘子, 盘心 c, 人朝 ry
function carry(p, c, ry, ob, tilt = [0, 0], r = 0.12) { const lat = V(Math.cos(ry), 0, -Math.sin(ry)), f = V(Math.sin(ry), 0, Math.cos(ry)); for (const [i, s] of [[0, 1], [1, -1]]) reach(p, i, c.clone().addScaledVector(lat, s * (r + 0.045)).addScaledVector(f, -0.035).add(V(0, -0.012, 0)), lat.clone().multiplyScalar(s * 0.9).add(V(0, -0.7, 0)), lat.clone().multiplyScalar(-s).addScaledVector(f, 0.55), UP, 0.22); if (ob) put(ob, c.x, c.y, c.z, tilt[0], 0, tilt[1]); }
// 剥蒜: 两手在 c 附近搓, bob 搓动
function peel(p, c, t, sp = 1, o = {}) { const a = Math.sin(t * 9 * sp), b = Math.sin(t * 9 * sp + 1.4), ry = o.ry || 0, q = (v) => v.applyAxisAngle(UP, ry); 
  reach(p, L_, c.clone().add(q(V(0.085, -0.012, -0.05))), q(V(0.9, -0.6, 0.0)), q(V(-0.8, 0.05, 0.75)), q(V(-0.3, 0.95, 0)), 0.55); reach(p, R_, c.clone().add(q(V(-0.08 + 0.006 * a, 0.03 + 0.008 * b, -0.045))), q(V(-0.9, -0.6, 0)), q(V(0.85, -0.15, 0.7)), q(V(0.3, -0.95, 0)), 0.6); put(o.ob || T.garlic, c.x + 0.004 * a, c.y + 0.012, c.z + 0.012, 0.25 + 0.15 * b, ry + 0.2 * a, 0.3); }
// 女儿炒菜
function cook(p, X, t, o = {}) {
  stand(p, X + 0.62, 0.08, o.ry || 0, t, { spine: [0.14, 0.05 * Math.sin(t * 3), 0], sway: 0.008 * Math.sin(t * 3), ...o });
  const st = o.stir ?? 1, w = V(X + 0.5 + 0.045 * st * Math.cos(t * 6), 1.06 + 0.02 * st * Math.sin(t * 6), 0.42 + 0.03 * st * Math.sin(t * 6));
  reach(p, R_, w, V(-1, -0.5, 0), V(0.25, -0.75, 0.6), V(0.7, 0.2, -0.2), 0.75); T.spat.visible = true; const h = w.clone().add(V(0.02, -0.045, 0.045)); T.spat.position.copy(h.clone().add(V(-0.03, 0.07, -0.04))); T.spat.quaternion.setFromUnitVectors(V(0, -1, 0), V(X + 0.62 + 0.06 * Math.cos(t * 6), 0.92, 0.62).sub(h).normalize());
  reach(p, L_, V(X + 0.9, 1.0, 0.44), V(1, -0.6, 0), V(0.05, -0.3, 1), DOWN, 0.8); steamAt(X + 0.66, 0.98, 0.62, t, o.steam ?? 1);
}
const stoop = (o = {}) => ({ ...o, spine: [0.24 + (o.sp || 0), o.tw || 0, 0.02] });   // 八十三岁的背

// ------------------------------------------------------------------ 镜头. 返回 {pos, tgt, fov, f 对焦距离, lift, push}

let labels = []; const L = f => labels.push(f); const S = {};
S.hook = (lt) => {   // 抢菜刀: 你一下我一下
  kitchen(lt, 'day', 0.3); const s = Math.sin(lt * 4.2), tug = 0.05 * s, a = 0.5 + 0.5 * s; steamAt(0.66, 0.98, 0.62, lt, 0.6);
  stand(old, -0.36, 0.08, 0.42, lt, stoop({ sp: 0.04 - 0.05 * a, tw: 0.1 * s, face: F('clench', { lid: 1.0, brow: [0.1, -0.25], mouth: [-0.15 + 0.3 * s, 0], blush: 0.6 }), sway: 0.02 * s, leg: [[0.03, 0.1, 0.05], [-0.12, 0.06, 0.05]] }));
  stand(dau, 0.36, 0.05, -0.4, lt, { spine: [0.12 + 0.03 * s, -0.08 * s, 0], face: F('worried', { lid: 0.95 }), sway: 0.02 * s, talk: lt > 0.4 && lt < 2.6 ? 0.8 : 0 });
  look(old, 0.3, 1.36, 0.35, 0.85); look(dau, -0.3, 1.05, 0.45, 0.85);
  const kx = -0.02 + tug, ky = 1.0 + 0.012 * Math.sin(lt * 8.4);
  put(T.knife, kx, ky, 0.5, 0, 0.12, 0.12 * s); put(T.greens, -0.13, 0.84, 0.64, 0, 0.5, 0);
  reach(old, L_, V(kx + 0.035, ky + 0.045, 0.415), V(0.1, -1, 0.1), V(0.15, -0.15, 1), V(-0.2, -1, 0), 0.75); reach(old, R_, V(kx - 0.05 , ky - 0.03, 0.41), V(-1, -0.7, 0), V(0.9, 0.15, 0.7), V(0, 0.9, 0.3), 0.5);
  reach(dau, R_, V(kx + 0.12, ky + 0.045, 0.415), V(-0.1, -1, 0), V(-0.05, -0.15, 1), V(0.1, -1, 0), 0.8); reach(dau, L_, V(kx + 0.2, ky + 0.0, 0.42), V(1, -0.7, 0), V(-0.9, 0.1, 0.5), V(0, 0.4, 0.9), 0.5);
  L(() => title(lt));
  if (lt < 3.3) return { pos: [0.1, 1.6, 3.9], tgt: [0.0, 1.27, 0.1], fov: 38, push: 0.1, lift: 0 };
  return { pos: [-0.18, 1.5, 2.45], tgt: [0.03, 1.12, 0.2], fov: 44, push: 0.12 };
};
S.busy = (lt) => {   // 三拍: 洗菜 / 剥蒜 / 递盘子
  kitchen(lt); const u = lt < 2.4 ? 0 : lt < 4.7 ? 1 : 2;
  if (u === 0) { cook(dau, 0, lt, { head: [0.15, -0.2, 0], face: 'soft' }); stand(old, -0.93, 0.08, 0.05, lt, stoop({ face: 'smile', sway: 0.01 * Math.sin(lt * 7) })); look(old, -0.93, 0.8, 0.9); const q = Math.sin(lt * 7), c = V(-0.95 + 0.03 * q, 0.92 + 0.012 * Math.cos(lt * 14), 0.56); put(T.greens, c.x, c.y - 0.03, c.z + 0.03, 0.2, 0.3 * q, 0.15 * q); reach(old, L_, c.clone().add(V(0.09, 0.05, -0.08)), V(1, -0.4, 0), V(-0.5, -0.6, 0.8), V(-0.8, -0.3, -0.2), 0.45); reach(old, R_, c.clone().add(V(-0.09, 0.05, -0.08)), V(-1, -0.4, 0), V(0.5, -0.6, 0.8), V(0.8, -0.3, -0.2), 0.45); return { pos: [-0.75, 1.5, 2.25], tgt: [-0.78, 1.04, 0.2], fov: 40, push: 0.12 }; }
  if (u === 1) { cook(dau, 0, lt, { head: [0.15, -0.3, 0], face: 'soft' }); stand(old, -0.2, 0.08, 0, lt, stoop({ face: F('smile', { mouth: [0.8, 0] }) })); look(old, -0.15, 0.9, 0.8); peel(old, V(-0.17, 0.95, 0.5), lt); put(T.bowl, -0.02, 0.832, 0.68); T.bowl.userData.n(5 + Math.floor((lt - 2.4) * 1.6)); return { pos: [-0.42, 1.42, 1.72], tgt: [-0.12, 1.06, 0.28], fov: 42, push: 0.14 }; }
  const k = at(lt, 4.7, 5.8), hd = at(lt, 5.9, 6.4); cook(dau, 0, lt, { stir: 1 - 0.8 * k, face: mf('soft', F('worried', { mouth: [-0.1, 0] }), hd) }); stand(old, lerp(-0.55, -0.12, k), 0.1, lerp(0.5, 0.75, k), lt, stoop({ face: 'grin', bob: 0.012 * Math.abs(Math.sin(lt * 9)) * (1 - k) })); look(old, 0.6, 1.4, 0.35); look(dau, -0.1, 1.2, 0.3, 0.9 * k);
  carry(old, V(lerp(-0.3, 0.2, k), lerp(1.0, 1.08, k) + 0.012 * Math.sin(lt * 5), lerp(0.42, 0.42, k)), 0.75, T.plate, [0.25, 0]); return { pos: [0.25, 1.6, 3.4], tgt: [0.31, 1.08, 0.15], fov: 42, push: 0.1 };
};
S.sit = (lt) => {   // “妈你坐着歇着” / “哎好好”
  kitchen(lt); const n = lt > 3.0 ? Math.sin((lt - 3.0) * 8) * 0.1 * (1 - at(lt, 4.2, 5)) : 0;
  stand(dau, 0.36, -0.1, -0.75, lt, { face: F('polite', { brow: [0.2, 0.6] }), talk: lt > 0.4 && lt < 2.6 ? 0.9 : 0 }); stand(old, -0.38, -0.1, 0.8, lt, stoop({ face: mf(F('soft', { mouth: [0.1, 0] }), 'smile', at(lt, 2.8, 3.2)), talk: lt > 3.1 && lt < 4.5 ? 0.8 : 0 }));
  look(old, 0.36, 1.42 + n * 1.5, -0.1 + 0.25); look(dau, -0.38, 1.25, 0.1); const g = 0.02 * Math.sin(lt * 5);
  reach(dau, R_, V(-0.1, 1.16 + g, 0.06), V(-0.2, -1, 0), V(-1, -0.2, 0.1), V(0, -0.6, 0.8), 0.2); reach(dau, L_, V(0.52, 0.98, 0.16), V(1, -0.6, 0), V(-0.8, 0.1, 0.5), V(0, 0.2, -1), 0.4); peel(old, V(-0.2, 0.92, 0.12), 0, 0, { ry: 0.8 });
  KN.C.visible = false; return { pos: [0.05, 1.5, 3.1], tgt: [0.03, 1.1, -0.1], fov: 39, push: 0.14 };
};
S.wipe = (lt) => {   // 转身又擦上了
  kitchen(lt, 'day', 0.4); const q = Math.sin(lt * 5.5), k = at(lt, 0, 0.7);
  stand(old, lerp(-0.2, 0.06, k), 0.09, lerp(1.2, 0.15, k), lt, stoop({ sp: 0.06, tw: 0.08 * q, face: F('soft', { mouth: [0.55, 0], blush: 0.6 }), sway: 0.02 * q })); stand(dau, 0.72, 0.0, -0.55, lt, { face: mf(F('worried', { mouth: [-0.1, 0] }), F('soft', { mouth: [0.3, 0] }), at(lt, 2.4, 3.4)), spine: [0.02, 0, 0] }); look(dau, 0.05, 1.1, 0.4); look(old, 0.15 + 0.1 * q, 0.8, 0.75);
  const c = V(0.14 + 0.11 * q, 0.815, 0.56 + 0.04 * Math.cos(lt * 5.5)); put(T.rag, c.x, c.y, c.z + 0.04, 0, 0.2 * q, 0); reach(old, R_, c.clone().add(V(-0.02, 0.05, -0.06)), V(-1, 0.1, 0), V(0.1, -0.35, 1), DOWN, 0.15); reach(old, L_, V(0.24, 0.83, 0.36), V(1, 0, -0.3), V(-0.1, -0.2, 1), DOWN, 0.2);
  reach(dau, L_, V(0.87, 0.92, 0.12), V(1, 0, -0.5), V(-0.8, -0.4, 0.2), V(-0.3, 0, -1), 0.4); reach(dau, R_, V(0.55, 0.92, 0.14), V(-1, 0, -0.5), V(0.8, -0.4, 0.2), V(0.3, 0, -1), 0.4);
  return { pos: [0.35, 1.55, 3.1], tgt: [0.46, 1.06, 0.1], fov: 41, push: 0.12 };
};
// 盘子掉在地上 (两个年代用同一个机位)
const fallY = (u, y0) => Math.max(0.01, y0 - 4.9 * 0.55 * u * u);
function dropPlate(X, z, y0, lt, t0, rz) { const u = lt - t0, y = fallY(u, y0), tH = Math.sqrt((y0 - 0.01) / (4.9 * 0.55)); if (u < tH) put(T.dish, X, y, z, 0.3 * u * 2, 0, rz + u * 1.1); else { put(T.shards, X, 0, z); T.shards.userData.set(u - tH); } return u - tH; }
S.plate = (lt) => {
  kitchen(lt, 'cold', 0.2); KN.C.visible = false; const go = 3.1, sh = 0.007 * at(lt, 0.3, 2.4) * (1 + 1.2 * at(lt, 1.6, 2.8)), j = V(sh * Math.sin(lt * 33), sh * Math.sin(lt * 41 + 1), 0), lost = at(lt, go - 0.25, go + 0.1);
  stand(old, -0.05, -0.75, 0.1, lt, stoop({ face: mf(F('soft', { brow: [0.2, 0.6], mouth: [0.2, 0] }), F('shocked', { brow: [0.7, 0.9] }), lost), leg: [[0.1 * Math.sin(lt * 3), 0.05, 0.05], [-0.1 * Math.sin(lt * 3), 0.05, 0.05]] })); look(old, 0.0, 0.75, 0.0, 1);
  const c = V(0, 0.98, -0.36).add(j), til = 0.35 * at(lt, 2.4, go) + sh * 6 * Math.sin(lt * 33); carry(old, c, 0.1, null); if (lt < go) put(T.dish, c.x, c.y, c.z, 0, 0, -til); else dropPlate(0.04, -0.33, 0.97, lt, go, -0.35);
  if (lt < go + 0.12) return { pos: [0.42, 1.45, 1.15], tgt: [-0.02, 1.06, -0.6], fov: 44, push: 0.14 };
  const hit = lt - go - 0.6, q = hit > 0 ? 0.03 * Math.exp(-hit * 7) * Math.sin(hit * 60) : 0; return { pos: [0.32, 0.3 + q, 0.75], tgt: [0.02, 0.24 + q, -0.5], fov: 50, push: 0.06 };
};
function broken(X, z = -0.33) { put(T.shards, X + 0.04, 0, z); T.shards.userData.set(5); }
S.scold = (lt) => {
  kitchen(lt, 'cold', 0.2); KN.C.visible = false; broken(0); const b = lt > 3.7, sq = at(lt, 5.2, 7);
  stand(old, -0.32, -0.8, 0.75, lt, stoop({ sp: 0.08 + 0.05 * sq, breath: 1.4, face: mf(F('hurt', { lid: 1.05, mouth: [-0.2, 0.05] }), F('teary', { lid: 0.8, mouth: [0.05, 0], tears: 0 }), sq), talk: (lt > 4.2 && lt < 4.7) || (lt > 5.6 && lt < 7.2) ? 0.55 : 0 })); look(old, lerp(0.4, 0.15, sq), lerp(1.4, 0.95, sq), lerp(-0.4, 0.1, sq));
  stand(dau, 0.42, -0.85, -0.7, lt, { spine: [0.16 + 0.03 * Math.sin(lt * 9) * (lt < 3 ? 1 : 0), 0, 0], face: F('shout', { mouth: [-0.4, 0.5], brow: [0, -0.6] }), talk: lt > 0.3 && lt < 2.9 ? 1 : 0 }); look(dau, -0.32, 1.25, -0.5);
  const ar = 0.05 * Math.sin(lt * 7) * (lt < 3 ? 1 : 0); reach(dau, R_, V(0.12, 1.06 + ar, -0.5), V(-0.3, -1, 0), V(-0.6, -0.1, 0.8), V(0, 1, 0), 0.15); reach(dau, L_, V(0.62, 1.05 - ar, -0.52), V(1, -0.6, 0), V(0.3, 0.1, 1), V(0, 1, 0), 0.15);
  const rub = 0.01 * Math.sin(lt * 8); reach(old, L_, V(-0.13, 0.86 + rub, -0.52), V(1, -0.6, 0), V(-0.9, -0.3, 0.4), V(-0.3, 0.2, -1), 0.5); reach(old, R_, V(-0.22, 0.88 - rub, -0.48), V(-1, -0.6, 0), V(0.9, -0.3, 0.1), V(-0.2, -0.2, -1), 0.5);
  if (!b) { return { pos: [-0.2, 1.52, 1.15], tgt: [0.26, 1.24, -0.75], fov: 40, push: 0.1 }; } dau.root.visible = false;
  return { pos: [0.3, 1.36, 0.42], tgt: [-0.27, 1.12, -0.68], fov: 44, push: 0.16 };
};
// 客厅里的妈妈
const MX = LX - 0.35;
function momSofa(t, o = {}) { sit(old, MX, -0.18, o.ry ?? 0, t, { h: 0.4, spine: [0.2 + (o.sp || 0), 0, 0], face: o.face || F('sad', { lid: 0.8 }), talk: o.talk, breath: o.breath ?? 0.8, look: o.look }); if (o.at) look(old, ...o.at); }
function idle(t, sp = 1) { const a = 0.012 * Math.sin(t * 2.6 * sp), y = 0.62, z = 0.13; reach(old, L_, V(MX + 0.085 + a, y, z), V(1, -0.4, -0.3), V(-0.85, -0.15, 0.6), V(-0.2, -0.3, -1), 0.45); reach(old, R_, V(MX - 0.075 - a, y + 0.02, z + 0.03), V(-1, -0.4, -0.3), V(0.85, -0.2, 0.35), V(0.1, -0.5, -1), 0.4); }
S.alone = (lt) => {
  living(lt, 1, 1, 1, 0.75); if (lt < 4.3) { momSofa(lt, { at: [MX + 0.05, 0.4, 1.0] }); idle(lt); return { pos: [LX + 0.35, 1.5, 3.6], tgt: [LX - 0.1, 0.92, -0.3], fov: 42, push: 0.14 }; }
  momSofa(lt, { at: [MX, 0.45, 0.8] }); // 手: 搓一搓, 摊开, 又合上
  const u = lt - 4.3, o = Math.pow(Math.sin(clamp((u - 1.4) / 2.6) * PI), 0.7), a = 0.014 * Math.sin(u * 5) * (1 - o); reach(old, L_, V(MX + 0.085 + 0.05 * o + a, 0.62, 0.15), V(1, -0.4, -0.3), L3(V(-0.85, -0.15, 0.6), V(-0.2, 0, 1), o), L3(V(-0.2, -0.3, -1), V(0, 1, 0.1), o), lerp(0.45, 0.22, o)); reach(old, R_, V(MX - 0.075 - 0.06 * o - a, 0.64, 0.17), V(-1, -0.4, -0.3), L3(V(0.85, -0.2, 0.35), V(0.2, 0, 1), o), L3(V(0.1, -0.5, -1), V(0, 1, 0.1), o), lerp(0.4, 0.22, o));
  return { pos: [LX - 0.1, 1.22, 0.95], tgt: [MX + 0.02, 0.66, 0.12], fov: 42, push: 0.12 };
};
S.afraid = (lt) => { living(lt, 1, 1, 1, 0.75); const k = at(lt, 5, 7.5);
  momSofa(lt, { face: mf(F('sad', { lid: 0.85, mouth: [-0.2, 0] }), F('teary', { lid: 0.85, mouth: [-0.35, 0], tears: 0.9 }), k), at: [MX + lerp(0.55, 0.1, k), lerp(0.98, 0.8, k), lerp(0.7, 0.8, k)] }); idle(lt);
  if (lt < 4.9) return { pos: [LX + 0.38, 1.2, 1.35], tgt: [MX + 0.05, 0.98, -0.1], fov: 38, push: 0.12 };
  return { pos: [LX - 0.42, 1.12, 1.15], tgt: [MX, 1.0, -0.05], fov: 40, push: 0.18 }; };
S.lights = (lt) => {   // 一句话, 灭一盏灯, 镜头退一步
  const f = (t0) => { const u = lt - t0; return u < 0 ? 1 : u < 0.22 ? (Math.sin(u * 70) > 0 ? 0.5 : 0.1) : 0; }; const n = lt < 3.4 ? 0 : lt < 5.4 ? 1 : lt < 7.3 ? 2 : 3;
  living(lt, f(3.5), f(5.5), 1, 0.75 * (1 - at(lt, 7.5, 8.6))); G.uExpo.value = 1 + 0.12 * (n >= 2); momSofa(lt, { sp: 0.03 * n, face: F('teary', { tears: 0.5, lid: 0.75 }), at: [MX, 0.5, 0.9] }); idle(lt, 0.5);
  return [{ pos: [LX + 0.0, 1.3, 1.9], tgt: [LX - 0.25, 0.98, -0.3], fov: 42, push: 0.05 }, { pos: [LX + 0.1, 1.45, 2.5], tgt: [LX - 0.15, 1.0, -0.4], fov: 44, push: -0.05 }, { pos: [LX + 0.1, 1.6, 3.1], tgt: [LX - 0.1, 1.05, -0.5], fov: 46, push: -0.06 }, { pos: [LX + 0.15, 1.75, 3.7], tgt: [LX + 0.0, 1.08, -0.6], fov: 48, push: -0.08 }][n];
};
S.dark = (lt) => {   // 门开了一道光: 她在黑里剥蒜
  const k = at(lt, 0.7, 2.0); living(lt, 0, 0, 1, k); lamp(2, LX + 0.75, 2.1, -0.75, '#ffc478', 1.7 * k); G.uExpo.value = 1.12; put(T.bowl, MX + 0.32, 0.383, 0.6); T.bowl.userData.n(12);
  if (k > 0.05) { stand(dau, LX + 1.05, -1.42, -0.3, lt, { face: 'worried' }); look(dau, MX, 1, 0); reach(dau, L_, V(LX + 1.3, 1.1, -1.3), V(1, -0.4, 0), V(0.3, 0.6, 0.5), V(0, 0, -1), 0.3); }
  const c = V(MX, 0.7, 0.2), tr = at(lt, 4.2, 5.0);
  if (lt < 4.8) { momSofa(lt, { face: F('sad', { lid: 0.7 }), at: [MX, 0.55, 0.7] }); peel(old, c, lt, 0.6); return { pos: [LX - 0.35, 1.35, 2.5], tgt: [LX + 0.12, 0.98, -0.5], fov: 48, push: 0.1 }; }
  const u = lt - 4.8, up = at(u, 0.1, 0.9); lamp(1, LX + 0.6, 1.5, 1.0, '#ffcf98', 1.1); momSofa(lt, { face: { ...FACE.teary, lid: 0.92, brow: [0.25, 0.9], mouth: [0.35, 0], tears: 0.5 * at(u, 2, 3.4), blush: 0.4 }, talk: (u > 0.9 && u < 1.4) || (u > 2.0 && u < 3.3) ? 0.5 : 0, at: [MX + lerp(0, 0.75, up), lerp(0.55, 1.25, up), 0.55] }); peel(old, c.clone().add(V(0.03 * up, 0.08 * up, 0.05 * up)), lt, 0.6 * (1 - up)); 
  return { pos: [LX + 0.12, 1.2, 1.25], tgt: [MX + 0.03, 0.92, -0.02], fov: 44, push: 0.14 };
};
S.kid = (lt) => {   // 四十多年前
  kitchen(lt, 'past'); const X = OX;
  if (lt < 4.3) { cook(ymom, X, lt, { face: 'smile' }); put(T.stool, X - 0.2, 0, 0.0); kid.root.visible = true; stand(kid, X - 0.2, 0.05, 0.1, lt, { y: 0.31, spine: [0.16, 0, 0], face: F('grin', { mouth: [0.9, 0.3] }), bob: 0.012 * Math.abs(Math.sin(lt * 6)) }); look(kid, X + 0.1 * Math.sin(lt), 1.0 + 0.3 * at(lt, 2, 2.6), 1.0); peel(kid, V(X - 0.18, 0.96, 0.32), lt, 1.3); look(ymom, X - 0.2, 1.15, 0.3, at(lt, 1.6, 2.4)); put(T.bowl, X - 0.02, 0.832, 0.62); T.bowl.userData.n(2); return { pos: [X + 0.15, 1.55, 3.1], tgt: [X + 0.24, 1.06, 0.1], fov: 42, push: 0.13 }; }
  KO.C.visible = false;
  if (lt < 7.0) { const u = lt - 4.3, go = 0.45; stand(kid, X - 0.02, -0.68, 0.1, lt, { face: 'shocked' }); look(kid, X, 0.1, 0); carry(kid, V(X, 0.62, -0.38), 0.1, null, [0, 0], 0.1); if (u < go) put(T.dish, X, 0.62, -0.38, 0, 0, -0.6 * u); else dropPlate(X + 0.04, -0.33, 0.62, u, go, -0.3); const h = u - go - 0.46, q = h > 0 ? 0.03 * Math.exp(-h * 7) * Math.sin(h * 60) : 0; return { pos: [X + 0.32, 0.42 + q, 1.05], tgt: [X + 0.02, 0.42 + q, -0.5], fov: 50, push: 0.05 }; }
  broken(X, -0.25); const u = lt - 7.0, st = Math.sin(u * 3.2), h = at(u, 0.2, 1.0), sm = at(u, 2.6, 3.8);
  stand(kid, X - 0.26, -0.8, 0.95, lt, { face: mf(F('teary', { tears: 1, mouth: [-0.5, 0.1] }), F('smile', { tears: 0.2, red: 0.4 }), sm) }); 
  stand(ymom, X + 0.24, -0.84, -0.95, lt, { ground: true, spine: [0.18, 0, 0], leg: [[1.75, 0.1, 2.0], [0.5, 0.06, 2.0]], face: F('soft', { mouth: [0.6, 0], lid: 0.95 }), talk: u > 0.5 && u < 2.8 ? 0.7 : 0 }); const hh = headOf(kid), hm = headOf(ymom); look(kid, hm.x, hm.y, hm.z + 0.12); look(ymom, hh.x, hh.y, hh.z + 0.12);
  reach(ymom, R_, hh.clone().add(V(0.1 + 0.01 * st, 0.115, 0.02 + 0.03 * st)), V(0, -1, 0.3), V(-0.95, 0.35, 0), V(-0.3, -1, 0), 0.25, h); reach(ymom, L_, V(X - 0.05, 0.56, -0.62), V(0.6, -0.8, 0.3), V(-1, 0.1, 0.1), V(0, 0.4, -1), 0.3);
  if (u < 3.6) return { pos: [X + 0.12, 1.0, 1.35], tgt: [X - 0.0, 0.8, -0.75], fov: 42, push: 0.1 };
  return { pos: [X - 0.05, 1.15, 1.9], tgt: [X - 0.02, 0.8, -0.75], fov: 42, push: -0.12 };
};
// 餐桌戏: 桌子 z=-0.72, 妈妈坐左边, 女儿坐右边
const TZ = -0.62, SZ = -1.12;
function table(withFood = true) { KN.C.visible = false; put(T.table, 0, 0, TZ); if (withFood) { put(T.bowl, 0.02, 0.583, TZ + 0.08); T.bowl.userData.n(9); } }
S.chair = (lt) => { kitchen(lt, 'gold', 0); table(); T.table.visible = T.bowl.visible = false; const k = at(lt, 0.2, 2.2), d = at(lt, 2.0, 2.5), cx = lerp(0.75, -0.3, k), cz = lerp(-0.95, SZ, k), y = 0.22 * (1 - d) * at(lt, -0.4, 0.2);
  T.table.position.x = 0.1; T.bowl.position.x = 0.2; put(T.chair, cx, y, cz, 0, 0, 0.04 * Math.sin(lt * 8) * (1 - d)); const wx = cx + 0.42; stand(dau, wx, cz - 0.02, lerp(-1.4, -0.75, d), lt, { spine: [0.2 + 0.08 * d, 0, 0], leg: k < 1 ? [[0.3 * Math.sin(lt * 7), 0.03, 0.25], [-0.3 * Math.sin(lt * 7), 0.03, 0.25]] : undefined, face: F('soft', { mouth: [0.7, 0], brow: [0.2, 0.6] }), talk: lt > 3 && lt < 4.2 ? 0.8 : 0 }); look(dau, -0.8, 1.2, -0.7); reach(dau, R_, V(cx + 0.1, y + 0.8 + 0.03 * d * Math.abs(Math.sin(lt * 5)), cz - 0.12), V(0, -1, -0.3), V(-0.9, -0.3, 0.2), DOWN, 0.6); reach(dau, L_, V(cx + 0.24, y + 0.76, cz + 0.12), V(0.8, -0.6, 0.3), V(-0.9, -0.2, -0.3), DOWN, 0.5);
  stand(old, -0.78, -0.95, 0.9, lt, stoop({ face: mf(F('sad', { lid: 0.95 }), F('soft', { lid: 1, brow: [0.3, 0.9], mouth: [0.15, 0], red: 0.4 }), at(lt, 3.0, 4.2)) })); look(old, cx + 0.3 * d, lerp(0.5, 1.4, at(lt, 2.6, 3.4)), cz + 0.35); reach(old, L_, V(-0.52, 0.86, -0.72), V(1, -0.6, 0), V(-0.9, -0.3, 0.4), V(-0.3, 0.2, -1), 0.5); reach(old, R_, V(-0.62, 0.88, -0.68), V(-1, -0.6, 0), V(0.9, -0.3, 0.1), V(-0.2, -0.2, -1), 0.5);
  return { pos: [-0.1, 1.45, 2.3], tgt: [-0.24, 0.98, -0.85], fov: 46, push: 0.1 }; };
// 递蒜: 同一构图. 接的人在左 (手心朝上), 给的人在右
function handOver(t, k, rec, giv, C) { const y = -0.0; reach(rec, L_, C.clone().add(V(-0.1, -0.035, 0.045)), V(0, -1, 0.3), V(1, 0.05, -0.15), UP, 0.28); reach(rec, R_, C.clone().add(V(-0.1, -0.045, -0.045)), V(0, -1, 0.0), V(1, 0.05, 0.25), UP, 0.28);
  const h = lerp(0.12, 0.045, k), gx = lerp(0.2, 0.09, k); reach(giv, R_, C.clone().add(V(gx, h, 0.0)), V(0, -0.6, 0.6), V(-1, -0.35 , 0), V(0, -0.9, -0.3), lerp(0.75, 0.35, k)); put(T.garlic, lerp(C.x + gx - 0.09, C.x, k), lerp(C.y + h - 0.045, C.y - 0.005, k), C.z, 0.1, 0.4, 0.2 * (1 - k)); }
function matchA(lt) { kitchen(lt, 'past', 0); KO.C.visible = false; const X = OX, C = V(X, 0.66, -0.7); stand(kid, X - 0.3, -0.75, PI / 2 - 0.25, lt, { spine: [0.1, 0, 0], face: F('smile', { lid: 1 }) }); stand(ymom, X + 0.42, -0.78, -PI / 2 + 0.25, lt, { ground: true, spine: [0.28, 0, 0], leg: [[1.75, 0.1, 2.0], [0.5, 0.06, 2.0]], face: 'soft' }); look(kid, X + 0.1, 0.62, -0.4); look(ymom, X - 0.1, 0.6, -0.4); handOver(lt, at(lt, 0.6, 1.8), kid, ymom, C); return { pos: [X, 1.15, 1.0], tgt: [X, 0.86, -0.72], fov: 46, push: 0.08 }; }
function matchB(lt) { kitchen(lt, 'gold', 0); table(false); T.table.position.z = TZ; const C = V(0, 0.8, -0.72), k = at(lt, 3.4, 4.6); put(T.chair, -0.42, 0, SZ + 0.22, 0, 0.5, 0); sit(old, -0.4, SZ + 0.24, PI / 2 - 0.35, lt, { h: 0.4, spine: [0.16, 0, 0], face: mf(F('sad', { lid: 0.95, mouth: [0, 0] }), F('teary', { lid: 1, tears: 0, mouth: [0.3, 0], brow: [0.35, 0.8] }), k) }); put(T.chair2, 0.46, 0, SZ + 0.2, 0, -0.6, 0); sit(dau, 0.44, SZ + 0.22, -PI / 2 + 0.35, lt, { h: 0.4, spine: [0.22, 0, 0], face: F('soft', { mouth: [0.6, 0] }), talk: lt > 3.7 && lt < 5.6 ? 0.8 : 0 }); look(old, 0.05, 0.86, -0.42); look(dau, -0.3, 1.0, -0.42); handOver(lt, k, old, dau, C); return { pos: [0, 1.29, 1.0], tgt: [0, 1.0, -0.72], fov: 46, push: 0.08 }; }
S.match = (lt) => lt < 3.1 ? matchA(lt) : matchB(lt);
function seated(t, o = {}) {   // 两个人并排坐在桌边, 面朝镜头
  table(); put(T.chair, -0.32, 0, SZ); put(T.chair2, 0.34, 0, SZ); sit(old, -0.32, SZ + 0.02, o.mr ?? 0.2, t, { h: 0.4, spine: [0.2, 0, 0], ...o.m }); sit(dau, 0.34, SZ + 0.02, o.dr ?? -0.2, t, { h: 0.4, spine: [0.2, 0, 0], ...o.d }); }
function pickVeg(p, c, t, ph = 0) { const u = (t * 0.7 + ph) % 1, q = Math.sin(PI * u); reach(p, L_, c.clone().add(V(0.09, 0.05, -0.08)), V(1, -0.5, 0), V(-0.5, -0.3, 0.9), V(-0.6, -0.6, 0), 0.5); reach(p, R_, c.clone().add(V(-0.08 - 0.06 * q, 0.06 + 0.04 * q, -0.06)), V(-1, -0.5, 0), V(0.6, -0.4, 0.8), V(0.5, -0.8, 0), 0.6); }
S.need = (lt) => { kitchen(lt, 'gold', 0); const k = at(lt, 2.2, 3.6), j = at(lt, 4.0, 4.5); put(T.greens2, 0.32, 0.59, TZ + 0.02);
  seated(lt, { m: { face: mf({ ...FACE.teary, lid: 1, tears: 0, mouth: [0, 0], brow: [0.35, 0.9], red: 0.4 }, { ...FACE.grin, lid: 0.95, tears: 0.8, red: 0.5, brow: [0.3, 0.5] }, Math.max(0.4 * k, j)), talk: lt > 4.4 && lt < 5.1 ? 0.9 : 0 }, d: { face: F('soft', { mouth: [0.6, 0], brow: [0.2, 0.7] }), talk: lt > 0.3 && lt < 2.6 ? 0.8 : 0 } });
  pickVeg(dau, V(0.32, 0.64, TZ + 0.0), lt); const n = lt > 4.4 ? 0.05 * Math.sin((lt - 4.4) * 9) * (1 - at(lt, 5.4, 6.4)) : 0; look(old, 0.3, 1.32 + n, -0.7); look(dau, -0.3, 1.1, -0.7); peel(old, V(-0.27, 0.72, -0.72), lt, 0);
  if (lt < 3.6) return { pos: [0.02, 1.4, 1.75], tgt: [0.02, 0.98, -1.0], fov: 38, push: 0.1 }; return { pos: [0.08, 1.22, 0.42], tgt: [-0.29, 1.0, -0.98], fov: 40, push: 0.16 }; };
S.useful = (lt) => { kitchen(lt, 'gold', 0); put(T.greens2, 0.32, 0.59, TZ + 0.02); seated(lt, { m: { face: F('smile', { mouth: [1, 0], red: 0.25, blush: 0.6 }) }, d: { face: 'soft' } }); T.bowl.userData.n(6 + Math.floor(lt * 1.2)); T.bowl.position.x = -0.1; pickVeg(dau, V(0.32, 0.64, TZ), lt); look(dau, 0.3, 0.6, -0.4); look(old, -0.26, 0.72, -0.35, 1); peel(old, V(-0.27, 0.74, -0.7), lt, 1.0);
  if (lt < 2.8) return { pos: [-0.12, 1.2, 0.55], tgt: [-0.25, 0.92, -0.85], fov: 42, push: 0.1 }; return { pos: [-0.72, 1.2, 0.55], tgt: [-0.24, 0.95, -0.95], fov: 42, push: 0.16 }; };
S.dish = (lt) => {   // 她递盘子, 这次我双手去接
  kitchen(lt, 'gold', 0.5); steamAt(0.66, 0.98, 0.62, lt, 0.7); const k = at(lt, 0.2, 2.2), g = at(lt, 2.4, 3.3), sh = 0.004 * (1 - g), c = V(lerp(-0.12, 0.08, k) + sh * Math.sin(lt * 33), 1.04 + sh * Math.sin(lt * 41), 0.44);
  stand(old, -0.3, 0.08, 0.7, lt, stoop({ face: mf(F('soft', { lid: 1, brow: [0.3, 0.6] }), 'smile', g) })); stand(dau, 0.44, 0.06, -0.7, lt, { spine: [0.18, 0, 0], face: mf('soft', F('smile', { red: 0.5, mouth: [0.9, 0] }), g) }); look(old, 0.42, 1.42, 0.4); look(dau, lerp(0.05, -0.28, g), lerp(1.05, 1.3, g), 0.42);
  carry(old, c, 0.7, T.dish); const d = lerp(0.14, 0, g); reach(dau, R_, c.clone().add(V(0.02 + d, -0.055, 0.1)), V(-0.2, -1, 0.3), V(-1, 0.1, -0.1), UP, 0.25); reach(dau, L_, c.clone().add(V(0.17 + d, -0.03, -0.02)), V(0.8, -0.8, 0), V(-1, 0.1, 0.2), UP, 0.25);
  return { pos: [0.05, 1.5, 2.75], tgt: [0.06, 1.16, 0.18], fov: 42, push: 0.16 }; };
S.leave = (lt) => { kitchen(lt, 'gold', 0); put(T.greens2, 0.32, 0.59, TZ + 0.02);
  if (lt >= 3.5 && lt < 7.0) { table(false); put(T.chair, -0.32, 0, SZ + (lt < 5.3 ? 0.3 : 0), 0, lt < 5.3 ? 0.35 : 0, 0); put(T.chair2, 0.34, 0, SZ); if (lt < 5.3) { T.table.position.z = -1.35; T.table.position.x = 0.55; T.greens2.position.set(0.7, 0.59, -1.33); T.chair2.visible = false; return { pos: [0.15, 1.0, 1.05], tgt: [-0.26, 0.5, -0.85], fov: 38, push: 0.12 }; } put(T.garlic, -0.12, 0.612, TZ + 0.1, 0, 0.5, 0); put(T.garlic2, -0.04, 0.606, TZ + 0.05, 1.2, 0.4, 0.4); put(T.clove, -0.2, 0.596, TZ + 0.17, 1.5, 0.4, 0); T.garlic2.visible = false; return { pos: [0.06, 0.95, 0.3], tgt: [-0.12, 0.6, TZ + 0.1], fov: 30, push: 0.14 }; }
  const e = lt > 7, l = e ? 0.4 * at(lt, 7.4, 8.4) : 0; put(T.greens, -0.28, 0.59, TZ + 0.02); seated(lt, { mr: 0.12, dr: -0.12, m: { face: e ? 'grin' : 'smile' }, d: { face: e ? 'grin' : 'soft' } }); T.bowl.position.set(0.02, 0.583, TZ + 0.2); pickVeg(old, V(-0.28, 0.64, TZ), lt, 0.4); pickVeg(dau, V(0.32, 0.64, TZ), lt); const b = e ? 1 : 0; look(old, lerp(-0.25, 0.3, b), lerp(0.62, 1.3, b), -0.45); look(dau, lerp(0.3, -0.3, b), lerp(0.62, 1.12, b), -0.45);
  return e ? { pos: [0, 1.4, 1.7], tgt: [0, 1.0, -1.0], fov: 41, push: 0.08 } : { pos: [-0.1, 1.5, 2.1], tgt: [0, 0.95, -0.95], fov: 40, push: 0.1 }; };
S.last = (lt) => { kitchen(lt, 'gold', 0); put(T.greens2, 0.32, 0.59, TZ + 0.02); put(T.greens, -0.28, 0.59, TZ + 0.02); const k = at(lt, 1.6, 3.2);   // 头轻轻靠过来
  seated(lt, { mr: 0.1, dr: -0.1, m: { spine: [0.18, 0, -0.1 * k], face: F('smile', { lid: lerp(0.95, 0.0, k), mouth: [1, 0], blush: 0.6 }) }, d: { spine: [0.18, 0, 0.16 * k], face: mf('soft', F('smile', { lid: 0.12, mouth: [0.9, 0], red: 0.6, tears: 0.5 }), k) } }); T.bowl.position.set(0.02, 0.583, TZ + 0.2);
  aim(old, V(0.12, -0.05, 1), V(0.22 * k, 1, 0)); aim(dau, V(-0.18, -0.15, 1), V(-0.38 * k, 1, 0)); pickVeg(old, V(-0.28, 0.64, TZ), lt * (1 - 0.6 * k), 0.4); reach(dau, L_, V(0.34, 0.66, TZ - 0.05), V(1, -0.5, 0), V(-0.6, -0.3, 0.8), DOWN, 0.3); reach(dau, R_, V(0.02, 0.72, TZ - 0.12), V(-0.2, -1, 0), V(-0.9, -0.2, 0.3), DOWN, 0.3);
  return { pos: [0.1, 1.45, 2.35], tgt: [0.02, 0.98, -0.95], fov: 42, push: -0.12 }; };
S.end = (lt) => { const c = S.last(7.4 + lt); L(() => { ctx.fillStyle = `rgba(255,246,234,${0.93 * at(lt, 0, 1.0)})`; ctx.fillRect(0, 0, W, H); endCard(lt); }); return { ...c, push: -0.12 }; };

// ------------------------------------------------------------------ 2D 层

const heartImg = heartTex.userData.canvas;
function txt(s, x, y, size, fill, stroke, sw, sp = 2) { ctx.font = `900 ${size}px ${FONT}`; ctx.letterSpacing = sp + 'px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; }
function title(lt) {
  const a = 1 - at(lt, 3.0, 3.3); if (a <= 0) return; ctx.globalAlpha = a;
  TITLE.forEach((s, i) => { ctx.globalAlpha = a * (0.0 + clamp((lt + 0.35 - i * 0.18) / 0.3)); txt(s, W / 2, 270 + i * 134, 116, i === 2 ? '#ffd76a' : '#ffffff', INK, 22); }); ctx.globalAlpha = 1;
}
function endCard(lt) {
  END.forEach((q, i) => { const a = at(lt, 0.7 + i * 0.5, 1.3 + i * 0.5); ctx.globalAlpha = a; txt(q, W / 2, 780 + i * 140 + 20 * (1 - a), i ? 108 : 84, i ? '#d9534a' : '#5a2f4a'); });
  const h = at(lt, 2.0, 2.5) * (1 + 0.08 * Math.sin(lt * 5)); ctx.globalAlpha = clamp(h); const s = 130 * h; ctx.drawImage(heartImg, W / 2 - s / 2, 1240 - s / 2, s, s); ctx.globalAlpha = 1;
}
const STY = { big: [112, '#ffe08a'], say: [100, '#ffffff'], quote: [108, '#ffe08a'], def: [80, '#ffeec2'] };
function captions(sc, lt) {
  for (const [a, b, zh, en0, st] of sc.caps) { const en = en0.replace(/’/g, "'");
    if (lt < a || lt > b) continue; const [size, col] = STY[st] || STY.def, ls = zh.split('\n'), lh = size * 1.32, y0 = 1500 - (ls.length - 1) * lh / 2, o = clamp((b - lt) / 0.25);
    ls.forEach((s, i) => { const k = smooth((lt - a - i * (st === 'quote' ? 0.9 : 0.14)) / 0.35); ctx.globalAlpha = k * o; txt(s, W / 2, y0 + i * lh + 22 * (1 - k), size, col, INK, size * 0.2, st ? 6 : 2); });
    ctx.globalAlpha = smooth((lt - a - 0.3) / 0.4) * o * 0.92; ctx.font = `900 34px ${FONT}`; const e = ctx.measureText(en).width; txt(en, W / 2, y0 + (ls.length - 1) * lh + size * 0.5 + 50, e > 980 ? 34 * 980 / e : 34, '#ffffff', INK, 9, 0); ctx.globalAlpha = 1;
  }
}
// ------------------------------------------------------------------ 渲染一帧
function renderCam(c, lt, d, gt, idx) {
  camera.fov = c.fov; camera.aspect = W / H; const lift = c.lift ?? 0.09; lift ? camera.setViewOffset(W, H, 0, lift * H, W, H) : camera.clearViewOffset(); camera.updateProjectionMatrix();
  const T = V(...c.tgt), D = V(...c.pos).sub(T).multiplyScalar(1 - (c.push ?? 0.06) * smooth(0.15 + 0.7 * clamp(lt / d)) ), pos = T.clone().add(D);
  if (!c.still) { const a = 0.004 + 0.004 * D.length(); pos.x += a * Math.sin(gt * 0.7 + idx); pos.y += a * 0.7 * Math.sin(gt * 0.95 + idx * 2); }
  camera.position.copy(pos); camera.lookAt(T); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = c.f ?? pos.distanceTo(T); bokeh.uniforms.aperture.value = c.ap ?? 0.0035; bokeh.uniforms.aspect.value = W / H;
  G.uTime.value = motes.material.uniforms.uTime.value = gt; composer.render();
}
function shot(i, lt, gt, alpha) { const sc = SHOTS[i]; hideAll(); labels = []; const c = S[sc.n](lt, sc.d, gt); renderCam(c, lt, sc.d, gt, i); ctx.globalAlpha = alpha; ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.globalAlpha = 1; if (alpha === 1 ) labels.forEach(f => f()); }
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < STARTS[i] - 1e-6) i--; const sc = SHOTS[i], lt = gt - STARTS[i];
  ctx.imageSmoothingQuality = 'high'; const x = sc.x || 0;
  if (x && lt < x && i > 0) { shot(i - 1, SHOTS[i - 1].d + lt, gt, 1); shot(i, lt, gt, Math.max(0.0001, smooth(lt / x))); }
  else if (sc.n === 'match' && lt > 2.7 && lt < 3.5) { hideAll(); labels = []; renderCam(matchA(lt), lt, sc.d, gt, i); ctx.drawImage(renderer.domElement, 0, 0, W, H); hideAll(); renderCam(matchB(lt), lt, sc.d, gt, i); ctx.globalAlpha = smooth((lt - 2.7) / 0.8); ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.globalAlpha = 1; }
  else shot(i, lt, gt, 1);
  if (!window.CLEAN) { captions(sc, lt); txt('动画演绎', 118, 1840, 28, 'rgba(255,255,255,0.75)', 'rgba(43,24,52,0.5)', 5, 0); }
  const T = TL.dur; if (gt > T - 0.6) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - T + 0.6) / 0.55)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = () => {   // 封面: 抢菜刀 + 大字
  window.CLEAN = true; hideAll(); labels = []; S.hook(2.7, 6.4); renderCam({ pos: [0.05, 1.5, 2.75], tgt: [0.0, 1.45, 0.15], fov: 43, push: 0, lift: -0.02 }, 0, 1, 1, 1); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, 'rgba(60,24,40,0.72)'); g.addColorStop(1, 'rgba(60,24,40,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 900);
  txt('83岁的妈妈', W / 2, 360, 164, '#ffffff', INK, 32, 4); txt('为什么非要', W / 2, 550, 164, '#ffd76a', INK, 32, 4); txt('抢着做饭？', W / 2, 740, 164, '#ffd76a', INK, 32, 4); window.CLEAN = false; return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
