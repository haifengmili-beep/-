// 《奶奶的语音》 竖屏 3D 剧情短片, 15 个镜头. window.renderAt(t) 决定性渲染一帧.
// 构图对照: 奶奶的书桌台灯 / 小磊的书桌台灯是同一个构图; 空椅子 (爷爷的, 绿坐垫) 在镜头 2 / 11 / 12 都在.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, back, makeSparkles, canvasTex } from './util.js';
import { makeHuman, mixFace, FACE } from './human.js';
import { CAST } from './cast.js';
import { reach, aim } from './cloth.js';
import { buildKitchen, buildLiving, drawSky, chairGeo, tableGeo } from './sets.js';
import * as S2 from './sets2.js';
import { makePhone, UI, thumb, waves } from './phone.js';

const W = 1080, H = 1920, PI = Math.PI, INK = '#22161c', FONT = '"Noto Serif SC"';
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.scenes, STARTS = []; { let a = 0; for (const s of SHOTS) { STARTS.push(a); a += s.d; } }
const END = ['有些号码一直开着，', '不是为了等谁打来，', '是为了让想念', '有个地方放。'];
const ALL = SHOTS.flatMap(s => s.caps.map(c => c[2] + c[3])).join('') + END.join('') + '剧情演绎，非真实事件奶爷小磊他回消息了降压药2嗡老头子';
await document.fonts.load(`900 80px ${FONT}`, ALL);
await document.fonts.load(`500 50px ${UI}`, ALL + '按住说话松开发送正在录音物业维修西红柿贵，就买黄瓜。你是谁是我那边冷不？多穿点记得时吃早睡盖好被子关窗″月日0123456789:QWERTYUIOPASDFGHJKLZXCVBNM');
const V = (x, y, z) => new THREE.Vector3(x, y, z), L3 = (a, b, k) => a.clone().lerp(b, k);
const at = (t, a, b) => smooth((t - a) / (b - a));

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
const LX = -30, BX = 60, RX = -60, SX = 90, YX = 120;
const KN = buildKitchen(scene, 0, false), LV = buildLiving(scene, LX), BD = S2.buildBedroom(scene, BX), RT = S2.buildRental(scene, RX), ST = S2.buildStairs(scene, SX), BY = S2.buildBalcony(scene, YX);
const pic = S2.portrait(); pic.position.set(-0.05, 1.46, -2.28); KN.g.add(pic);
const P = {}; for (const [k, s] of Object.entries(CAST)) { P[k] = makeHuman(s); scene.add(P[k].root); }
const { gran, lei } = P;
const PH = { gran: makePhone('gran'), papa: makePhone('papa'), lei: makePhone('lei') };
const T = { ...PH, table: tableGeo(), chairG: chairGeo('#c98f5c', '#e8b98a'), chairP: chairGeo('#8a5a3a', '#6fae8c'), chairL: chairGeo('#c98f5c', '#e8b98a'), cup1: S2.teacup(), cup2: S2.teacup('#dff0ea'), kettle: S2.kettle(), kettle2: S2.kettle(), pills: S2.pills(), bag: S2.oranges(), r1: S2.rice(), r2: S2.rice(), r3: S2.rice(), rib: S2.dishOf('rib'), egg: S2.dishOf('egg'), veg: S2.dishOf('veg'), one: S2.rib(), one2: S2.rib(), st1: S2.sticks(), st2: S2.sticks(), st3: S2.sticks(), stool1: S2.stool(), stool2: S2.stool() };
for (const o of Object.values(T)) { o.visible = false; scene.add(o); }
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0028, 1, 8), new THREE.MeshStandardMaterial({ color: '#c98a4c', roughness: 0.1 })); scene.add(stream);
const puffTex = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,0.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const steams = Array.from({ length: 3 }, () => Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false })); scene.add(s); return s; }));
function steamAt(n, x, y, z, t, k = 1, sc = 1) { steams[n].forEach((s, i) => { const u = (t * 0.35 + i / 12) % 1; s.visible = k > 0; s.position.set(x + sc * (0.04 * Math.sin(i * 2.4) + 0.05 * u * Math.sin(t + i)), y + u * 0.6 * sc, z + 0.03 * sc * Math.cos(i * 3.1)); s.scale.setScalar(sc * (0.07 + u * 0.26)); s.material.opacity = 0.42 * k * Math.sin(PI * Math.min(1, u * 1.3)) * (1 - u); }); }
const dropM = new THREE.MeshStandardMaterial({ color: '#dff1ff', roughness: 0.05, transparent: true, opacity: 0.9 }); const drops = [0, 1, 2, 3].map(() => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 14, 12), dropM); scene.add(d); return d; });
const motes = makeSparkles(40, [3.4, 2.4, 3], '#ffe9c4', 0.13, 7, 0.03); scene.add(motes);
const SETS = [KN, LV, BD, RT, ST, BY];
const hideAll = () => { SETS.forEach(s => { s.g.visible = false; }); KN.C.visible = true; for (const p of Object.values(P)) { p.root.visible = false; p.head.visible = true; (p.hid || []).forEach(o => { o.visible = true; }); p.hid = null; } for (const o of Object.values(T)) o.visible = false; steams.flat().forEach(s => { s.visible = false; }); drops.forEach(d => { d.visible = false; }); stream.visible = false; PL.forEach(l => { l.intensity = 0; }); G.uCCTV.value = 0; G.uTint.value.set(1, 1, 1); G.uSat.value = 1.06; G.uExpo.value = 1.06; G.uVig.value = 0.3; motes.visible = true; scene.background = null; gran.wear.glasses(false); lei.wear.phones(false); };
const lamp = (i, x, y, z, c, v) => { PL[i].position.set(x, y, z); PL[i].color.set(c); PL[i].intensity = v; };
const sunAt = (x, y, z, tx, ty, tz, c, v) => { sun.position.set(x, y, z); sun.target.position.set(tx, ty, tz); sun.color.set(c); sun.intensity = v; };
const hemiL = (a, b, k) => { hemi.color.set(a); hemi.groundColor.set(b); hemi.intensity = k; };

function kitchen(t, mode = 'day') { KN.g.visible = true; KN.C.visible = false; KN.tick(t, 0); motes.position.set(0, 0, -0.6); drawSky(KN.win.tex, 'morning', t);
  if (mode === 'morning') { hemiL('#fff0dc', '#e0b09a', 1.35); sunAt(2.6, 2.7, 1.6, -0.1, 0.7, -0.6, '#ffdca8', 2.4); lamp(0, -1.3, 2.0, 1.3, '#ffd9b8', 0.9); }
  else { hemiL('#fff2e2', '#e0b09a', 1.45); sunAt(2.4, 3.0, 2.0, 0, 0.7, -0.7, '#ffe2bc', 2.1); lamp(0, -1.3, 2.0, 1.4, '#ffd9b8', 1.1); } }
function bedroom(t, k = 1) { BD.g.visible = true; motes.position.set(BX, 0, 0); drawSky(BD.sky, 'night', t); hemiL('#f1e2dc', '#77708c', 0.72); sunAt(BX + 1.0, 2.6, 2.0, BX, 0.6, -0.2, '#ffe6d0', 0.75); lamp(0, BX - 0.06, 0.98, 0.42, '#ffcf96', 0.6 * k); lamp(1, BX + 0.5, 1.9, 1.1, '#ffe0c4', 1.2 * k); G.uVig.value = 0.42; BD.setQ(0.25); }
function rental(t) { RT.g.visible = true; RT.tick(t); motes.position.set(RX, 0, 0); drawSky(RT.sky, 'night', t); hemiL('#d5dcf5', '#6c6a86', 0.75); sunAt(RX - 1.0, 2.5, 2.0, RX, 0.6, -0.2, '#cfd8ff', 0.7); lamp(0, RX - 0.31, 0.98, 0.42, '#ffcf94', 0.75); lamp(1, RX - 0.35, 1.9, 1.1, '#ffd9b4', 1.2); G.uVig.value = 0.42; RT.door(0); }
function stairs(t) { ST.g.visible = true; motes.position.set(SX, 0.3, -0.3); hemiL('#f2efe4', '#9aa59a', 1.0); sunAt(SX + 0.35, 3.1, 1.3, SX, 0.7, -0.4, '#fff0d0', 1.3); const f = 1 + 0.03 * Math.sin(t * 9); lamp(0, SX, 2.55, 0.12, '#ffd896', 3.0 * f); lamp(1, SX - 0.4, 1.9, 1.6, '#ffe6c0', 1.1); ST.halo.material.opacity = 0.9 * f; }
function balcony(t, night = false) { BY.g.visible = true; BY.tick(t); drawSky(BY.sky, night ? 'night' : 'dawn', t); if (night) { const c = BY.sky.userData.g; for (let i = 0; i < 9; i++) { const x = i * 60 - 14, h = 190 + (i * 53) % 90; c.fillStyle = ['#4a4f86', '#5a5c96', '#40457a'][i % 3]; c.fillRect(x, 512 - h, 54, h); for (let k = 0; k < 18; k++) if ((i * 7 + k * 5) % 11 < 5) { c.fillStyle = `rgba(255,${205 + k},150,${0.6 + 0.25 * Math.sin(t * 0.5 + i * 3 + k)})`; c.fillRect(x + 8 + (k % 3) * 14, 512 - h + 12 + Math.floor(k / 3) * 22, 8, 11); } } BY.sky.needsUpdate = true; } motes.position.set(YX, 0, 0); 
  if (night) { hemiL('#c9cdf0', '#8a6a78', 0.75); sunAt(YX + 1.5, 2.8, 1.8, YX, 0.6, -0.3, '#cdd4ff', 0.75); lamp(0, YX - 1.0, 1.5, 0.5, '#ffc27a', 2.4); lamp(1, YX + 0.3, 1.8, 1.6, '#ffd3a0', 1.5); G.uVig.value = 0.4; }
  else { hemiL('#ffe3cb', '#b98a86', 1.15); sunAt(YX + 1.9, 1.9, 1.0, YX, 0.7, -0.3, '#ffbf86', 2.3); lamp(0, YX - 1.0, 1.5, 0.5, '#ffc27a', 0.9); } }
function living(t) { LV.g.visible = true; motes.position.set(LX, 0, 0.4); drawSky(LV.sky, 'morning', t); LV.ceM.emissiveIntensity = 0.2; LV.shM.emissiveIntensity = 0.1; LV.inM.color.setScalar(0.85); hemiL('#fff2e2', '#d9a68c', 1.4); sunAt(LX - 1.8, 2.8, 2.2, LX + 0.4, 0.7, -0.7, '#ffe6c4', 1.9); lamp(0, LX + 0.2, 2.0, 1.3, '#ffe0c0', 1.0); }

// ------------------------------------------------------------------ 表演小工具
const F = (a, o = {}) => ({ ...mixFace(a, a, 0), ...o });
const mf = (a, b, k) => mixFace(a, b, k);
function stand(p, x, z, ry, t, o = {}) { p.root.position.set(x, o.y || 0, z); p.root.rotation.set(0, ry, 0); p.update(t, { spine: o.spine || [0.06, 0, 0], head: o.head || [0.05, 0, 0], leg: o.leg || [[0.02, 0.04, 0.02], [0.02, 0.04, 0.02]], arm: o.arm || [[0.25, 0.14, 0, 0.5], [0.25, 0.14, 0, 0.5]], sway: o.sway || 0, ground: o.ground, drop: o.drop, bob: o.bob }, o.face || 'neutral', { look: o.look || [0, 0], talk: o.talk || 0, breath: o.breath ?? 1, blink: o.blink ?? true }); }
function sit(p, x, z, ry, t, o = {}) { const s = p.spec, lk = s.leg ?? 1, hip = 0.855 - 0.76 * (1 - lk); stand(p, x, z, ry, t, { leg: [[1.42, 0.07, 1.4], [1.42, 0.07, 1.4]], ...o, drop: hip - ((o.h ?? 0.4) + 0.1) / s.scale }); }
const headOf = (p) => p.headG.localToWorld(V(0, 0.09, 0));
function look(p, tx, ty, tz, k = 1, tilt = 0) { p.root.updateMatrixWorld(true); const d = V(tx, ty, tz).sub(headOf(p)).normalize(); d.z += 0.35; const q = Math.hypot(d.x, d.z); d.y = Math.max(d.y, -0.42 * q) + 0.04; aim(p, d, V(tilt, 1, 0), k); }
const L_ = 0, R_ = 1;   // 人物自己的左手 (+x) / 右手
const DOWN = V(0, -1, 0), UP = V(0, 1, 0);
// 手拿手机: c = 手机中心, n = 屏幕朝向
function orient(ph, c, n, roll = 0) { n = n.clone().normalize(); const u = UP.clone().addScaledVector(n, -n.y); if (u.lengthSq() < 1e-4) u.set(0, 0, 1); u.normalize(); if (roll) u.applyAxisAngle(n, roll); const x = V(0, 0, 0).crossVectors(u, n); ph.visible = true; ph.position.copy(c); ph.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, n)); ph.updateMatrixWorld(true); return { x, u, n }; }
function hold(p, i, ph, c, n, o = {}) { const { x, u, n: m } = orient(ph, c, n, o.roll), s = i ? 1 : -1; reach(p, i, c.clone().addScaledVector(u, -0.088).addScaledVector(x, s * 0.036).addScaledVector(m, -0.04), o.pole || V(i ? -0.8 : 0.8, -1, -0.2), u.clone().multiplyScalar(0.8).addScaledVector(x, -s * 0.6), m, o.curl ?? 0.42); }
// 伸出食指点 tip
function poke(p, i, tip, n, o = {}) { const u = UP.clone().addScaledVector(n, -n.y).normalize(), x = V(0, 0, 0).crossVectors(u, n), sd = i ? 1 : -1, f = n.clone().multiplyScalar(-0.42).addScaledVector(u, 0.42).addScaledVector(x, -sd * 0.85).normalize(), len = 0.112 * p.spec.scale; reach(p, i, tip.clone().addScaledVector(f, -len).addScaledVector(n, 0.006), o.pole || V(i ? -1 : 1, -0.5, 0), f, n.clone().multiplyScalar(-1).addScaledVector(u, -0.25), 0.05); const A = p.arms[i]; A.fingers.forEach(([a, b], j) => { if (j) { a.rotation.z = (i ? 1 : -1) * 1.5; b.rotation.z = (i ? 1 : -1) * 1.7; } }); p.root.updateMatrixWorld(true); }
// 电话贴耳朵
function toEar(p, i, ph) { p.root.updateMatrixWorld(true); const s = i ? -1 : 1, q = p.headG.getWorldQuaternion(new THREE.Quaternion()), c = p.head.localToWorld(V(s * 0.142, -0.035, 0.03)), n = V(-s, 0.05, -0.15).applyQuaternion(q).normalize(); const u0 = V(0, 0.9, -0.42).applyQuaternion(q); const u = u0.addScaledVector(n, -u0.dot(n)).normalize(), x = V(0, 0, 0).crossVectors(u, n); ph.visible = true; ph.position.copy(c); ph.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, n)); ph.updateMatrixWorld(true); reach(p, i, c.clone().addScaledVector(u, -0.085).addScaledVector(n, -0.022), V(s * 0.8, -1, 0.3), u.clone(), n, 0.4); }
// 筷子: 右手, 尖在 tip
function chop(p, st, tip, dir, o = {}) { dir = dir.clone().normalize(); const end = tip.clone().addScaledVector(dir, -0.23), grip = tip.clone().addScaledVector(dir, -0.15); st.visible = true; st.position.copy(end); st.quaternion.setFromUnitVectors(DOWN, dir); const lat = V(Math.cos(o.ry || 0), 0, -Math.sin(o.ry || 0)); reach(p, R_, grip.clone().addScaledVector(dir, -0.055).addScaledVector(lat, -0.03).add(V(0, 0.018, 0)), o.pole || lat.clone().multiplyScalar(-1).add(V(0, -0.8, 0)), dir.clone().addScaledVector(lat, 0.35), lat.clone().add(V(0, -0.45, 0)), 0.75); }
// 手机特写: 从 “本人眼睛” 的位置看屏幕, 自己的头不画
function insert(p, ph, o = {}) { p.hid = [...p.chest.children.filter(c => c !== p.arms[0].sh && c !== p.arms[1].sh && c.visible), ...p.hips.children.filter(c => c.isMesh && c.visible)]; p.hid.forEach(c => { c.visible = false; }); p.arms[0].fingers.forEach(([a, b]) => { a.rotation.z = -0.1; b.rotation.z = -0.1; }); const n = V(0, 0, 1).applyQuaternion(ph.quaternion), u = V(0, 1, 0).applyQuaternion(ph.quaternion), c = ph.position.clone().addScaledVector(u, o.uy ?? 0); return { pos: c.clone().addScaledVector(n, o.d ?? 0.335).toArray(), tgt: c.toArray(), fov: 40, push: o.push ?? 0.06, lift: o.lift ?? 0.09 }; }

// ------------------------------------------------------------------ 聊天记录: 三百天, 每天一条语音
const D0 = new Date(2026, 1, 24), day = (i) => { const d = new Date(D0.getTime() + i * 864e5 + 36e5 * 2); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const hist = (me) => { const a = [{ me: !me, v: 4, time: '2月20日 17:20' }]; for (let i = 0; i < 300; i++) a.push({ me, v: 8 + (i * 37 % 41), time: `${day(i)} ${17 + (i * 7 % 2)}:${String(10 + i * 13 % 48).padStart(2, '0')}` }); a.push(); return a; };
const HG = hist(true), HP = hist(false); HG[300].v = HP[300].v = 18; HG[300].time = HP[300].time = `${day(299)} 17:46`;
const REPLY = '西红柿贵，就买黄瓜。';
const chatG = (msgs, o = {}) => PH.gran.userData.chat({ name: '老头子', clock: '23:32', avMe: 'gran', avYou: 'papa', msgs, ...o });
const chatP = (msgs, o = {}) => PH.papa.userData.chat({ name: '奶奶', clock: '23:30', avMe: 'papa', avYou: 'gran', msgs, ...o });
const tail = (a, n = 6) => a.slice(-n);
const m_ = (me, text, pop = 1, o = {}) => ({ me, text, pop, ...o });

// ------------------------------------------------------------------ 镜头. 返回 {pos, tgt, fov, lift, push}
let labels = []; const L = f => labels.push(f); const S = {};
// 奶奶坐在书桌前 (台灯在左)
const GX = BX + 0.2, GZ = -0.16, PC = V(GX, 0.79, 0.2), PN = V(0, 0.72, -0.62);
function granDesk(t, o = {}) { put(T.chairG, GX, 0, GZ - 0.02); sit(gran, GX, GZ, 0, t, { h: 0.4, spine: [0.16 + (o.sp || 0), 0, 0], ...o }); if (o.at) look(gran, ...o.at); }
S.hook = (lt) => {
  bedroom(lt); const k = clamp((lt - 0.75) / 0.45), sh = 0.0032 * Math.exp(-Math.max(0, lt - 1.0) * 0.9) * (lt > 1.0 ? 1 : 0); granDesk(lt, { sp: 0.05 });
  chatG([...tail(HG), m_(false, REPLY, k, { time: '23:32' })]); hold(gran, L_, PH.gran, PC.clone().add(V(sh * Math.sin(lt * 47), sh * Math.sin(lt * 39 + 1), 0)), PN); return insert(gran, PH.gran, { push: 0.1 });
};
S.tea = (lt) => {   // 两杯茶, 一杯推到空椅子前
  kitchen(lt, 'morning'); const tz = -0.62; put(T.table, 0, 0, tz); put(T.chairG, -0.62, 0, -0.84, 0, 0.95); put(T.chairP, 0.7, 0, -0.86, 0, -0.95); steamAt(0, 0.45, 1.05, -2.02, lt, 1, 1.2); put(T.kettle2, 0.55, 0.9, -2.02).visible = lt > 3.0;
  const pour = lt < 2.7, u = at(lt, 3.3, 5.0), c2 = V(lerp(-0.1, 0.33, u), 0.583, tz + lerp(0.12, 0.03, u)); put(T.cup1, -0.32, 0.583, tz + 0.12, 0, 2.6); put(T.cup2, c2.x, c2.y, c2.z, 0, -0.5); steamAt(1, -0.32, 0.64, tz + 0.12, lt, 0.8, 0.45); steamAt(2, c2.x, 0.64, c2.z, lt, 0.8 * at(lt, 1.6, 2.4), 0.45);
  sit(gran, -0.6, -0.82, 0.75, lt, { h: 0.4, spine: [0.16 + 0.16 * u * (1 - at(lt, 5.2, 6)), 0, 0], face: mf(F('soft', { mouth: [0.4, 0] }), F('sad', { lid: 0.85, mouth: [0.25, 0] }), at(lt, 5, 6)) });
  if (pour) { look(gran, c2.x, 0.5, c2.z); const e = at(lt, 0.0, 0.5) * (1 - at(lt, 2.0, 2.5)), K = put(T.kettle, c2.x + 0.15, 0.74 + 0.05 * (1 - e), c2.z + 0.02, 0, 0, 0.62 * e); K.updateMatrixWorld(true); const h = K.localToWorld(V(0, 0.205, 0)); reach(gran, R_, h.clone().add(V(-0.075, 0.03, -0.03)), V(-0.6, 0.2, -1), V(0.95, -0.25, 0.3), DOWN, 0.85); reach(gran, L_, V(-0.12, 0.6, tz + 0.2), V(1, -0.4, 0), V(0.4, -0.2, 0.8), DOWN, 0.3);
    if (e > 0.85) { const s = K.localToWorld(V(-0.142, 0.122, 0)), b = V(c2.x, 0.64, c2.z), m = L3(s, b, 0.5); stream.visible = true; stream.position.copy(m); stream.scale.y = s.distanceTo(b); stream.quaternion.setFromUnitVectors(UP, s.clone().sub(b).normalize()); } }
  else { look(gran, lerp(0.1, 0.7, u), lerp(0.55, 0.95, at(lt, 4.6, 5.6)), -0.7); const back_ = at(lt, 5.1, 5.9); reach(gran, L_, L3(V(c2.x - 0.12, 0.645, c2.z - 0.05), V(-0.2, 0.62, tz + 0.05), back_), V(0.5, -0.8, 0.4), V(1, -0.1, 0.3), V(0.1, -0.3, 1).applyAxisAngle(UP, 2.8), 0.4); reach(gran, R_, V(-0.36, 0.62, tz + 0.2), V(-1, -0.6, 0), V(1, -0.2, 0.3), V(0, -0.6, -0.8), 0.5); }
  return lt < 3.0 ? { pos: [-0.12, 1.42, 1.75], tgt: [-0.2, 0.98, -0.9], fov: 46, push: 0.08 } : { pos: [0.05, 1.45, 2.9], tgt: [0.03, 1.02, -0.9], fov: 45, push: 0.08 };
};
const VX = YX - 0.05;
S.voice = (lt) => {
  balcony(lt); const c = lt > 8.2, say = (lt > 0.4 && lt < 8.0); put(T.stool1, VX, 0, -0.18, 0, 0.2).scale.set(1, 1.32, 1);
  sit(gran, VX, -0.2, 0.32, lt, { h: 0.4, spine: [0.13, 0, 0], face: lt < 5.4 ? F('soft', { mouth: [0.5, 0], lid: 0.95 }) : mf('soft', F('worried', { mouth: [0, 0], lid: 0.88 }), at(lt, 5.4, 6.4)), talk: say ? 0.75 : 0 }); look(gran, VX + 0.35, lerp(0.95, 1.05, at(lt, 2.6, 3.2)), 0.9);
  const e = at(lt, 0, 0.4) * (1 - at(lt, 8.0, 8.6)); PH.gran.userData.chat({ name: '老头子', clock: '17:46', avMe: 'gran', avYou: 'papa', msgs: c ? tail(HG) : tail(HG, 7).slice(0, 6), rec: say ? lt : 0 }); const m = gran.head.localToWorld(V(0, -0.055, 0.12)); hold(gran, L_, PH.gran, V(VX + lerp(0.12, 0.1, e), m.y - lerp(0.2, 0.115, e), m.z + 0.13), V(-0.32, 0.75, -0.75)); reach(gran, R_, V(VX - 0.04, 0.6, 0.12), V(-1, -0.4, -0.3), V(0.7, -0.3, 0.6), DOWN, 0.4);
  if (lt < 3.05) return { pos: [YX + 0.5, 1.35, 2.75], tgt: [YX + 0.0, 1.0, -0.4], fov: 43, push: 0.12 };
  if (lt < 8.1) return { pos: [YX + 0.62, 1.12, 1.35], tgt: [YX + 0.04, 0.97, -0.2], fov: 40, push: 0.14 };
  return { pos: [YX + 0.9, 1.65, 3.2], tgt: [YX + 0.05, 1.1, -0.6], fov: 46, push: -0.08 };
};
S.oldvoice = (lt) => {   // 往上翻三百天, 点开爷爷的旧语音
  bedroom(lt); const list = HG, total = 178 * 300; const u = clamp(lt / 2.5), sc = total * (u < 1 ? smooth(Math.pow(u, 1.25)) : 1), play = (lt > 2.95 && lt < 6.2) ? lt : lt > 6.95 ? lt : undefined; const top = { ...HG[0], play };
  chatG([top, ...list.slice(1)], { scroll: sc, clock: '20:15' });
  if (lt < 3.3) { granDesk(lt, { sp: 0.05 }); hold(gran, L_, PH.gran, PC, PN); const sw = (lt * 1.9) % 1; if (lt < 2.45) poke(gran, R_, PH.gran.userData.at(430, lerp(420, 900, smooth(sw * 1.4))).addScaledVector(PN, 0.006 + 0.02 * Math.max(0, sw - 0.7)), PN.clone().normalize(), { up: V(0, 0.65, 0.75) }); else poke(gran, R_, PH.gran.userData.at(190, 268).addScaledVector(PN, 0.02 * Math.abs(at(lt, 2.5, 2.9) - 1)), PN.clone().normalize(), { up: V(0, 0.65, 0.75) }); return insert(gran, PH.gran); }
  if (lt < 6.35) { const k = at(lt, 3.5, 5.2); granDesk(lt, { face: mf(F('soft', { mouth: [0.1, 0] }), { ...FACE.soft, mouth: [0.65, 0], lid: 0.7, tears: 0, red: 0.45, brow: [0.25, 0.9] }, k), at: [GX + 0.12, 0.85, 0.9], spine: [0.12, 0, 0.05] }); hold(gran, L_, PH.gran, V(GX + 0.16, 0.95, 0.12), V(-0.5, 0.6, -0.55)); aim(gran, V(0.12, -0.18, 1), V(0.22, 1, 0), 0.8); reach(gran, R_, V(GX + 0.05, 0.62, 0.2), V(-1, -0.4, 0), V(0.8, -0.1, 0.4), DOWN, 0.3); return { pos: [GX - 0.22, 1.12, 1.3], tgt: [GX + 0.02, 0.95, -0.1], fov: 41, push: 0.14 }; }
  granDesk(lt, { sp: 0.05 }); hold(gran, L_, PH.gran, PC, PN); poke(gran, R_, PH.gran.userData.at(190, 268).addScaledVector(PN, 0.03 * (1 - Math.sin(clamp((lt - 6.55) / 0.6) * PI))), PN.clone().normalize(), { up: V(0, 0.65, 0.75) }); return insert(gran, PH.gran);
};
S.who = (lt) => {   // 戴上老花镜, 一个字一个字地打
  bedroom(lt);
  if (lt < 3.1) { const g = at(lt, 0.7, 1.35), wear = lt > 1.4; gran.wear.glasses(wear); const lean = at(lt, 1.7, 2.7); granDesk(lt, { sp: -0.02 + 0.14 * lean, face: F('shocked', { lid: lerp(1.2, 1.05, lean), mouth: [0, lerp(0.35, 0.12, lean)], brow: [0.55, 0.5] }), blink: false, at: [GX + 0.03, 0.86, 0.5] }); chatG([...tail(HG), m_(false, REPLY, 1, { time: '23:32' })]); hold(gran, L_, PH.gran, V(GX + 0.09, 0.78, 0.24), V(-0.12, 0.66, -0.7));
    const e = gran.head.localToWorld(V(-0.085, -0.012, 0.125)), ch = gran.chest.localToWorld(V(-0.05, 0.2, 0.12)), rest = V(GX - 0.12, 0.61, 0.2), a = at(lt, 0.3, 0.7), b = at(lt, 1.75, 2.3); const h = L3(L3(L3(rest, ch, a), e, g), rest, b); reach(gran, R_, h.clone().add(V(-0.05, -0.06, 0.02)), V(-1, -0.6, 0), V(0.5, 0.75, 0.1), V(0.6, 0, -0.8), 0.5); return { pos: [GX - 0.14, 1.14, 1.5], tgt: [GX + 0.0, 0.99, -0.1], fov: 40, push: 0.12 }; }
  gran.wear.glasses(true); const u = lt - 3.1, s = '你是谁', nn = u < 0.6 ? 0 : u < 1.25 ? 1 : u < 1.9 ? 2 : 3, sent = u > 2.7, k = sent ? clamp((u - 2.7) / 0.3) : 0, r = clamp((u - 3.35) / 0.4); granDesk(lt, { sp: 0.05 });
  chatG([...tail(HG, 4), m_(false, REPLY, 1, { time: '23:32' }), m_(true, s, k), m_(false, '是我。', r)], { clock: u < 2.7 ? '23:35' : '23:36', kb: u < 3.1 ? 1 : 1 - at(u, 3.1, 3.3), input: sent ? (u < 3.1 ? '' : undefined) : s.slice(0, nn), cur: Math.sin(u * 8) > 0, press: u > 2.55 && u < 2.75, key: u > 0.45 && u < 0.65 ? 'N' : u > 1.1 && u < 1.3 ? 'S' : u > 1.75 && u < 1.95 ? 'S' : 0 });
  hold(gran, L_, PH.gran, PC, PN); const K = [[0, 380, 920], [0.35, 398, 1040], [0.85, 300, 960], [1.05, 170, 940], [1.55, 260, 960], [1.7, 170, 940], [2.4, 556, 724], [2.95, 556, 724], [3.3, 620, 1250]]; let kx = K[K.length - 1]; for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const q = at(u, K[i - 1][0], K[i][0]); kx = [0, lerp(K[i - 1][1], K[i][1], q), lerp(K[i - 1][2], K[i][2], q)]; break; }
  const tapd = [0.52, 1.17, 1.82, 2.62].reduce((m, a) => Math.min(m, Math.abs(u - a)), 1); if (u < 3.4) poke(gran, R_, PH.gran.userData.at(kx[1], kx[2]).addScaledVector(PN, Math.min(0.02, tapd * 0.14)), PN.clone().normalize(), { up: V(0, 0.65, 0.75) }); return insert(gran, PH.gran, { push: 0.04 });
};
// 躺着的奶奶
const HB = BX + BD.bx;
function lie(p, x, t, o = {}) { p.root.position.set(x, 0.53, 0.02); p.root.rotation.set(-PI / 2, 0, 0); p.update(t, { spine: [0.05, 0, 0], head: o.head || [0.25, 0, 0], arm: [[0.05, 0.1, 0, 0.1], [0.05, 0.1, 0, 0.1]] }, o.face, { look: o.look || [0, 0], breath: 1.6, blink: o.blink ?? true }); }
S.bed = (lt) => {
  bedroom(lt); BD.setQ(1); lamp(0, BX - 0.35, 1.15, -0.5, '#ffc27a', 1.0); lamp(1, HB + 0.4, 1.7, -0.4, '#ffcfa0', 1.1); const q1 = m_(true, '你那边冷不冷？', clamp((lt - 1.2) / 0.35), { time: '23:41' }), a1 = m_(false, '不冷。你多穿点。', clamp((lt - 3.2) / 0.45)); const msgs = [...tail(HG, 3), m_(false, REPLY), m_(true, '你是谁'), m_(false, '是我。'), q1, a1];
  const typed = '你那边冷不冷？'.slice(0, Math.floor(clamp((lt + 0.6) / 1.5) * 7)); chatG(msgs, { clock: '23:41', dim: 0.85, ...(lt < 1.2 ? { input: typed, kb: 1 } : {}) });
  if (lt < 5.4) { lie(gran, HB, lt, { face: 'soft' }); hold(gran, L_, PH.gran, V(HB + 0.03, 0.9, -0.92), V(0, -0.86, -0.45), { pole: V(1, -0.4, 0.4) }); const c = insert(gran, PH.gran, {}); return c; }
  const u = lt - 5.4, k = at(u, 0.2, 1.4); lie(gran, HB, lt, { face: { ...FACE.smile, lid: lerp(0.7, 0.36, k), mouth: [1, 0.22], red: 0.6, brow: [0.3, 0.9], tears: 0 }, head: [0.12, -0.12, 0.06] });
  const ch = gran.chest.localToWorld(V(0.0, 0.27, 0.13)); PH.gran.visible = true; PH.gran.position.copy(ch); PH.gran.rotation.set(PI / 2, 0, 0.12); PH.gran.updateMatrixWorld(true); reach(gran, L_, ch.clone().add(V(0.11, 0.035, 0.05)), V(1, -0.3, 0.6), V(-0.9, 0.05, -0.4), DOWN, 0.15); reach(gran, R_, ch.clone().add(V(-0.1, 0.045, 0.07)), V(-1, -0.3, 0.6), V(0.9, 0.05, -0.4), DOWN, 0.15);
  drops.forEach((d, i) => { const s = i % 2 ? 1 : -1, w = (u * 0.42 + (i >> 1) * 0.5 + (s > 0 ? 0.2 : 0)) % 1; d.visible = u > 0.9; const p = [V(s * 0.078, -0.022, 0.112), V(s * 0.106, -0.014, 0.09), V(s * 0.126, -0.006, 0.055), V(s * 0.135, 0.0, 0.01)], a = w * 3, j = Math.min(2, Math.floor(a)); d.position.copy(gran.head.localToWorld(L3(p[j], p[j + 1], a - j))); d.scale.setScalar(Math.sin(clamp(w * 1.1) * PI) * 1.4); });
  return { pos: [HB + 0.26, 1.85, -0.5], tgt: [HB + 0.02, 0.6, -1.1], fov: 38, push: 0.12 };
};
S.clues = (lt) => {   // 三个小破绽
  bedroom(lt);
  if (lt < 3.4) { const st = at(lt, 1.1, 1.3); granDesk(lt, { face: mf(F('soft', { mouth: [0.3, 0] }), F('worried', { lid: 1.1, mouth: [0, 0.08], brow: [0.6, 0.2] }), st), at: [GX + 0.06, 0.8, 0.6] }); chatG([...tail(HG, 4), m_(false, '记得按时吃降压药。', 1)]); hold(gran, L_, PH.gran, V(GX + 0.13, 0.8, 0.22), V(-0.2, 0.7, -0.65)); const y = lerp(0.72, 0.83, at(lt, 0, 1.0)), c = V(GX - 0.15, y + 0.004 * Math.sin(lt * 9) * (1 - st), 0.26); put(T.pills, c.x, c.y - 0.03, c.z, 0, 0.1, 0).scale.setScalar(1.25); reach(gran, R_, c.clone().add(V(-0.055, 0.0, -0.075)), V(-1, -0.7, 0), V(0.35, 0.1, 0.95), V(0.95, 0, -0.35), 0.75);
    L(() => bubble(770, 735, '记得按时吃降压药。', clamp((lt - 0.15) / 0.4), 380)); return { pos: [GX - 0.02, 1.14, 1.5], tgt: [GX + 0.0, 0.95, 0], fov: 41, push: 0.1 }; }
  if (lt < 6.2) { const u = lt - 3.4, st = at(u, 1.0, 1.7); gran.wear.glasses(true); granDesk(lt, { face: mf(F('soft', { mouth: [0, 0], lid: 0.95 }), F('smile', { mouth: [0.75, 0], brow: [0.5, 0.1], lid: 0.9 }), st), at: [GX + 0.05, 0.82, 0.55] }); chatG([...tail(HG, 4), m_(false, '早点睡', 1, { up: 1 })]); hold(gran, L_, PH.gran, V(GX + 0.08, 0.8, 0.22), V(-0.12, 0.7, -0.65)); reach(gran, R_, V(GX - 0.12, 0.64, 0.2), V(-1, -0.4, 0), V(0.8, -0.1, 0.4), DOWN, 0.3); L(() => bubble(700, 985, '早点睡', clamp((u - 0.15) / 0.4), 400, true)); return { pos: [GX + 0.16, 1.12, 1.35], tgt: [GX + 0.02, 0.98, -0.05], fov: 40, push: 0.12 }; }
  const u = lt - 6.2; granDesk(lt, { sp: 0.05 }); const hot = (a) => at(u, a, a + 0.25); chatG([{ me: true, v: 21 }, m_(false, '记得关窗。', 1, { time: '23:32', hot: hot(0.2) }), { me: true, v: 33 }, m_(false, '盖好被子。', 1, { time: '23:41', hot: hot(1.0) }), { me: true, v: 16 }, m_(false, '早点睡', 1, { time: '23:37', hot: hot(1.8), up: 1 })], { clock: '23:37' }); hold(gran, L_, PH.gran, PC, PN); return insert(gran, PH.gran, { d: 0.31, uy: 0.004, push: 0.08, lift: 0.02 });
};
const QX = RX + 0.05, QC = V(QX, 0.86, 0.24);
function leiDesk(t, o = {}) { put(T.chairL, QX, 0, -0.2); sit(lei, QX, -0.18, 0, t, { h: 0.4, spine: [0.16 + (o.sp || 0), 0, 0], ...o }); if (o.at) look(lei, ...o.at); }
const deskPhone = (ph, x, z, face, ry = 0) => { ph.visible = true; ph.position.set(x, 0.594, z); const u = V(Math.sin(ry), 0, Math.cos(ry)), n = V(0, face ? 1 : -1, 0); ph.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(u, n), u, n)); ph.updateMatrixWorld(true); };
S.rental = (lt) => {
  rental(lt); PH.lei.userData.off();
  if (lt < 2.6) { chatP(tail(HP)); deskPhone(PH.papa, QX - 0.07, 0.22, false); deskPhone(PH.lei, QX + 0.12, 0.24, true, 0.1); RT.door(1 - at(lt, 1.0, 1.9)); const u = at(lt, 0.1, 2.5), ph = lt * 5.4; put(T.chairL, QX, 0, -0.2); const pw = { ground: true }; stand(lei, lerp(RX + 0.78, RX + 0.46, u), lerp(-1.45, -0.5, u), lerp(-0.1, -0.35, u), lt, { ...pw, spine: [0.14, 0, 0], leg: [[0.34 * Math.sin(ph), 0.02, 0.25], [-0.34 * Math.sin(ph), 0.02, 0.25]], arm: [[0.25 - 0.25 * Math.sin(ph), 0.1, 0, 0.3], [0.25 + 0.25 * Math.sin(ph), 0.1, 0, 0.3]], face: F('tired', { lid: 0.72 }) }); look(lei, RX, 0.7, 0.3); return { pos: [RX - 0.15, 1.5, 2.3], tgt: [RX + 0.08, 0.98, -0.6], fov: 47, push: 0.1 }; }
  if (lt < 4.2) { const u = lt - 2.6; leiDesk(lt); lei.head.visible = false; chatP(tail(HP)); deskPhone(PH.papa, QX + 0.03, 0.24, false, 0.06); deskPhone(PH.lei, QX - 0.1, 0.23, true, -0.12); const e = at(u, 0.7, 1.5); reach(lei, L_, V(QX + lerp(0.26, 0.115, e), lerp(0.7, 0.655, e), lerp(0.02, 0.17, e)), V(1, 0.3, -0.5), V(-0.45, -0.35, 0.8), DOWN, 0.3); lei.arms[1].sh.visible = false; return { pos: [QX - 0.02, 1.1, 0.03], tgt: [QX - 0.025, 0.59, 0.235], fov: 42, push: 0.1, lift: 0.04 }; }
  const u = lt - 4.2, cr = at(u, 1.2, 4.2); lei.wear.phones(true); leiDesk(lt, { face: { ...mixFace(F('tired', { lid: 0.85, mouth: [0, 0] }), { ...FACE.teary, lid: 0.82, mouth: [-0.45, 0], tears: 0 }, cr), red: cr, tears: at(u, 4.6, 5.8) * 0.8 }, breath: 1 + cr * 1.6, at: [QX + 0.0, 0.88, 0.7] });
  chatP([...tail(HP, 5).slice(0, 4), { ...HP[300], play: lt }]); hold(lei, L_, PH.papa, V(QX + 0.06, 0.79, 0.25), V(-0.1, 0.72, -0.6)); const e = 1 - at(u, 0.4, 0.9); reach(lei, R_, L3(V(QX - 0.12, 0.65, 0.22), V(QX - 0.02, 0.8, 0.14), e), V(-1, -0.4, 0), V(0.7, -0.1, 0.6), DOWN, 0.3);
  return u < 2.6 ? { pos: [QX + 0.22, 1.25, 1.6], tgt: [QX, 1.0, -0.05], fov: 40, push: 0.12 } : { pos: [QX - 0.2, 1.18, 1.18], tgt: [QX + 0.0, 1.08, -0.05], fov: 38, push: 0.2 };
};
S.send = (lt) => {
  rental(lt); const N = V(0, 0.72, -0.64); PH.lei.userData.off();
  if (lt < 6.5) { leiDesk(lt, { sp: 0.04 }); deskPhone(PH.lei, QX - 0.2, 0.3, true, -0.2); const total = 178 * 260, sc = total * (1 - at(lt, 2.0, 2.7)) * at(lt, -0.3, 2.0); const s = REPLY, n = Math.floor(clamp((lt - 3.9) / 1.5) * s.length + 0.001), sent = lt > 5.85, k = clamp((lt - 5.85) / 0.35);
    chatP([...HP, m_(true, s, k, { time: '23:32' })], { scroll: sc, clock: '23:32', ...(lt > 2.7 && !sent ? { input: s.slice(0, n), cur: Math.sin(lt * 7) > 0, press: lt > 5.7 } : {}), kb: at(lt, 2.7, 3.0) * (1 - at(lt, 5.95, 6.2)), key: lt > 3.9 && lt < 5.4 ? 'XHSGJMHG'[Math.floor((lt - 3.9) * 5.3)] : 0 });
    hold(lei, L_, PH.papa, QC, N); const A = PH.papa.userData.at, sw = (lt * 2.1) % 1; let tip, up = 0; if (lt < 2.2) { tip = A(440, lerp(420, 880, smooth(sw * 1.4))); up = 0.02 * Math.max(0, sw - 0.7); } else if (lt < 3.9) { tip = L3(A(440, 640), A(360, 800), at(lt, 2.3, 3)); up = 0.02 + 0.004 * Math.sin(lt * 6); } else if (lt < 5.4) { const q = Math.floor((lt - 3.9) * 5.3); tip = A(150 + (q * 173) % 360, 850 + (q % 3) * 85); up = 0.012 * Math.abs(Math.sin((lt - 3.9) * 5.3 * PI)); } else { tip = L3(A(330, 900), A(556, 724), at(lt, 5.4, 5.65)); up = 0.02 * Math.abs(at(lt, 5.5, 5.75) - 1) + 0.05 * at(lt, 5.95, 6.4); } poke(lei, R_, tip.addScaledVector(N, up), N.clone().normalize(), { up: V(0, 0.65, 0.75) }); return insert(lei, PH.papa, { push: 0.05 }); }
  const u = lt - 6.5; chatP([...tail(HP, 4), m_(true, REPLY, 1, { time: '23:32' })]); deskPhone(PH.papa, QX + 0.1, 0.3, true, 0.1); PH.lei.userData.call('物业维修', u); leiDesk(lt, { face: { ...F('worried', { lid: 0.9, mouth: [0, 0] }), red: 0.6 }, talk: (u > 0.2 && u < 4.7) ? 0.6 : 0, spine: [0.1, 0.05, 0.03] }); look(lei, QX + 0.3 + 0.15 * Math.sin(u * 0.8), 1.0, 0.9); toEar(lei, R_, PH.lei); reach(lei, L_, V(QX + 0.12, 0.65, 0.2), V(1, -0.4, 0), V(-0.8, -0.1, 0.5), DOWN, 0.35);
  return { pos: [QX + 0.26, 1.22, 1.55], tgt: [QX - 0.01, 1.02, -0.05], fov: 41, push: 0.12 };
};
S.stairs = (lt) => {   // 楼道灯亮着
  stairs(lt); const wk = clamp(lt / 4.0), z = lerp(-1.75, -0.02, wk), ph = wk * 6 * PI, m = lt < 4.0 ? 1 : 0, x = SX + 0.28, up = at(lt, 4.3, 5.4), sm = at(lt, 5.7, 6.7);
  stand(gran, x, z, -0.05, lt, { y: S2.stairY(z), spine: [0.14 - 0.1 * up, 0, 0], leg: [[0.3 * Math.max(0, Math.sin(ph)) * m, 0.03, 0.45 * Math.max(0, Math.sin(ph)) * m], [0.3 * Math.max(0, -Math.sin(ph)) * m, 0.03, 0.45 * Math.max(0, -Math.sin(ph)) * m]], sway: 0.012 * Math.sin(ph) * m, face: mf(F('neutral', { lid: 0.85, mouth: [0.1, 0] }), F('smile', { mouth: [0.85, 0], brow: [0.35, 0.7], red: 0.35 }), sm) });
  if (up < 0.5) look(gran, x, 0.3 + 0.4 * S2.stairY(z), z + 1.0, 1 - up); if (up > 0) aim(gran, V(-0.18, 0.62, 0.7), V(0, 1, 0), up);
  const ry = lerp(1.68, 0.8, clamp((z + 0.12 + 2.05) / 1.82)); reach(gran, L_, V(SX + 0.66, ry + 0.05, z + 0.12), V(0.8, -0.6, -0.4), V(0.05, -0.4, 1), DOWN, 0.55, 1 - at(lt, 3.1, 3.8)); reach(gran, R_, V(x - 0.2, S2.stairY(z) + 0.62, z + 0.08), V(-1, 0, -0.6), V(0, -1, 0.2), V(1, 0, 0), 0.4);
  if (lt < 4.25) return { pos: [SX - 0.12, 1.55, 2.7], tgt: [SX + 0.08, 1.35, -0.6], fov: 50, push: 0.12 };
  if (lt < 5.6) return { pos: [SX - 0.45, 1.1, 2.7], tgt: [SX + 0.06, 1.72, 0.0], fov: 56, push: 0.06, lift: 0.02 };
  return { pos: [SX - 0.08, 1.95, 1.15], tgt: [SX + 0.24, 1.17, 0.0], fov: 41, push: 0.12 };
};
// 饭桌: 奶奶左, 小磊右, 中间是爷爷的空椅子
const TZ = -0.62, TY = 0.583;
const lap = (k = 1) => reach(lei, L_, V(0.63, 0.61, -0.5), V(1, 0.1, -0.3), V(-0.6, -0.25, 0.6), DOWN, 0.3);
function dining(t, g = {}, l = {}, o = {}) {
  kitchen(t); put(T.table, 0, 0, TZ).scale.set(1.02, 1, 1); put(T.chairP, 0, 0, -1.2); put(T.chairG, -0.73, 0, -0.82, 0, 0.8); put(T.chairL, 0.77, 0, -0.82, 0, -0.8); put(T.rib, 0, TY, TZ + 0.1); put(T.egg, -0.17, TY, TZ - 0.1).scale.setScalar(0.75); put(T.veg, 0.18, TY, TZ - 0.1).scale.setScalar(0.75); put(T.r1, -0.38, TY, TZ + 0.1); put(T.r2, 0.38, TY, TZ + 0.1); put(T.r3, 0, TY, TZ - 0.2); if (!o.st3) put(T.st3, 0.075, TY + 0.007, TZ - 0.09, PI / 2, 0, 0); steamAt(0, 0, 0.66, TZ + 0.1, t, 0.7, 0.5);
  sit(gran, -0.71, -0.8, 0.75, t, { h: 0.4, spine: [0.14, 0, 0], ...g }); sit(lei, 0.75, -0.8, -0.75, t, { h: 0.4, spine: [0.12, 0, 0], ...l });
}
const handRest = (p, i, x, z) => reach(p, i, V(x, 0.635, z), V(i ? -1 : 1, -0.4, -0.3), V(-Math.sign(x) * 0.8, -0.15, 0.5), DOWN, 0.35);
const GT = V(0.6, -0.7, 0.35), LT = V(-0.6, -0.7, 0.35);   // 筷子方向
S.visit = (lt) => {
  if (lt < 4.7) { living(lt); const u = at(lt, 0.2, 1.6), ph = lt * 6; LV.door(at(lt, -0.3, 0.6) * 0.9); const lx = LX + lerp(1.08, 0.78, u), lz = lerp(-1.75, -0.62, u), m = 1 - at(lt, 1.4, 1.6), show = at(lt, 1.7, 2.3);
    stand(lei, lx, lz, lerp(-0.1, -0.7, u), lt, { spine: [0.06, 0, 0], leg: [[0.34 * Math.sin(ph) * m, 0.02, 0.2 * m + 0.02], [-0.34 * Math.sin(ph) * m, 0.02, 0.2 * m + 0.02]], face: F('grin', { mouth: [0.9, 0.15] }), talk: lt > 1.9 && lt < 4.3 ? 0.85 : 0 }); stand(gran, LX + 0.1, -0.45, 0.85, lt, { spine: [0.1, 0, 0], face: mf('soft', F('grin', { mouth: [1, 0.12], lid: 0.8 }), at(lt, 0.6, 1.2)) }); look(gran, lx, 1.4, lz + 0.25); look(lei, LX + 0.1, 1.2, -0.2, u);
    const h = V(lx - lerp(0.24, 0.3, show), lerp(0.66, 0.98, show), lz + 0.24); put(T.bag, h.x, h.y - 0.02, h.z, 0.06 * Math.sin(lt * 5), 0.4, 0.08 * Math.sin(lt * 4)); reach(lei, R_, h.clone().add(V(0.03, 0.075, -0.03)), V(-0.5, -1, -0.4), V(-0.2, -1, 0.15), V(-0.3, 0, -1), 0.95); lei.arms[0].sh.rotation.z = 0.15;
    const g = at(lt, 2.4, 3.2); reach(gran, L_, L3(V(LX + 0.25, 0.75, -0.2), V(h.x - 0.06, h.y - 0.33, h.z + 0.06), g), V(0.5, -1, 0), V(0.75, 0.05, 0.2), V(0, 0.9, 0.2), 0.3); reach(gran, R_, L3(V(LX - 0.05, 0.75, -0.1), V(h.x - 0.12, h.y - 0.35, h.z + 0.02), g), V(-0.8, -1, 0), V(0.85, 0.05, 0.1), V(0, 0.9, 0.2), 0.3);
    return { pos: [LX + 0.35, 1.5, 2.55], tgt: [LX + 0.48, 1.08, -0.6], fov: 43, push: 0.12 }; }
  const u = lt - 4.7, bz = u > 2.7 && u < 3.75, press = at(u, 2.95, 3.15); const g3 = at(u, 0.5, 1.5) * (1 - at(u, 1.9, 2.5)); dining(lt, { spine: [0.14 + 0.1 * g3, 0.0, 0], face: 'soft' }, { face: mf('smile', F('shocked', { mouth: [-0.1, 0.05], lid: 1.15 }), press), spine: [0.12 + 0.06 * press, 0, 0] }, { st3: u < 1.7 });
  if (u < 1.75) { const c = V(lerp(-0.18, 0.09, g3), TY + lerp(0.12, 0.012, g3), TZ - 0.05); T.st3.visible = true; put(T.st3, c.x - 0.015, c.y, c.z - 0.04 , PI / 2, 0, 0); reach(gran, L_, c.clone().add(V(-0.09, 0.05, 0.05)), V(0.3, -1, 0.5), V(0.9, -0.35, 0.1), DOWN, 0.6); } else handRest(gran, L_, -0.52, TZ + 0.25);
  handRest(gran, R_, -0.5, TZ + 0.22); look(gran, lerp(-0.1, 0.0, g3), lerp(0.75, 0.6, g3), -0.6); look(lei, lerp(0.0, 0.62, press), lerp(0.8, 0.5, press), lerp(-0.6, -0.2, press)); chop(lei, T.st2, V(0.36, 0.68, TZ + 0.12), LT, { ry: -0.75 });
  lei.root.updateMatrixWorld(true); const pk = lei.legs[0].hp.localToWorld(V(0.05, -0.11, 0.02)); const thigh = pk.clone().add(V(0.0, 0.085, 0.0)); reach(lei, L_, L3(V(0.42, 0.64, TZ + 0.24), thigh.clone().add(V(0.06, 0.03, -0.08)), press), V(1, 0.3, -0.3), L3(V(-0.8, -0.1, 0.5), V(-0.5, -0.45, 0.7), press), DOWN, 0.25);
  if (u < 2.6) return { pos: [0, 1.52, 2.7], tgt: [0.02, 1.05, -1.1], fov: 46, push: 0.06 };
  if (bz) { lamp(2, pk.x + 0.08, pk.y + 0.06, pk.z + 0.12, '#9fd0ff', 0.5 + 0.3 * Math.sin(lt * 40)); L(() => buzz(pk.clone().add(V(0.03, 0.02, 0.08)), u - 2.7)); }
  return { pos: [1.05, 1.18, 1.1], tgt: [0.62, 0.83, -0.62], fov: 44, push: 0.1 };
};
function eat(p, st, c, dir, t, ry, k = 1) { chop(p, st, c.clone().add(V(0.006 * Math.sin(t * 3), 0.012 * k * Math.abs(Math.sin(t * 2.2)), 0)), dir, { ry }); }
S.thumb = (lt) => {   // 反转二
  const fr = lt > 6.1, blk = !fr; const line = (lt > 1.4 && lt < 3.6) || (lt > 3.9 && lt < 5.4);
  dining(lt, { face: F('soft', { mouth: [0.35, 0], lid: 0.8, brow: [0.15, 0.3] }), talk: line ? 0.7 : 0, spine: [0.17, 0, 0] }, { face: fr ? F('shocked', { lid: 1.22, mouth: [0, 0.22], brow: [0.6, 0.5] }) : mf('smile', F('worried', { lid: 1.1, mouth: [0, 0.05] }), at(lt, 2.2, 3.4)), blink: blk, breath: fr ? 0 : 1 });
  const u = at(lt, 0.3, 1.0), v = at(lt, 5.2, 6.0), pk = L3(L3(V(-0.33, 0.67, TZ + 0.13), V(-0.06, 0.655, TZ + 0.12), u), V(-0.35, 0.675, TZ + 0.12), v); eat(gran, T.st1, pk, GT, lt, 0.75, fr ? 0.3 : 1); if (lt > 4.9) put(T.one, pk.x, pk.y - 0.004, pk.z, 0, 0.4, 0); handRest(gran, L_, -0.52, TZ + 0.25); look(gran, pk.x + 0.02, 0.62, TZ + 0.18);
  const f2 = V(0.3, 0.75, TZ + 0.14); chop(lei, T.st2, f2, LT, { ry: -0.75 }); put(T.one2, f2.x, f2.y - 0.004, f2.z, 0, 0.6, 0); lap(); const tn = at(lt, 6.1, 6.6); look(lei, lerp(0.2, -0.62, tn), lerp(0.72, 1.02, tn), lerp(-0.4, -0.62, tn));
  if (lt < 6.2) return { pos: [-0.12, 1.25, 1.0], tgt: [-0.55, 0.96, -0.72], fov: 43, push: 0.16 };
  if (lt < 8.7) return { pos: [0.16, 1.28, 0.95], tgt: [0.56, 1.07, -0.72], fov: 42, push: 0.2 };
  return { pos: [0, 1.45, 2.7], tgt: [0.02, 1.02, -1.1], fov: 46, push: 0.05 };
};
S.known = (lt) => {
  const cry = at(lt, 10.4, 12.2), dn = at(lt, 10.9, 12.0), warm = at(lt, 5.8, 7.0);
  dining(lt, { face: lt < 3.3 ? F('soft', { mouth: [0.4, 0], lid: 0.82 }) : mf(F('soft', { lid: 0.95 }), { ...FACE.smile, mouth: [0.7, 0], lid: 0.88, brow: [0.3, 0.85], red: 0.35, tears: 0 }, warm), talk: (lt > 0.3 && lt < 3.0) || (lt > 5.9 && lt < 7.2) || (lt > 8.4 && lt < 10.2) || (lt > 10.6 && lt < 11.5) ? 0.65 : 0, spine: [0.16, 0, 0] },
    { face: mf(F('shocked', { lid: 1.12, mouth: [0, 0.1], brow: [0.5, 0.8], red: 0.4 }), { ...FACE.cry, lid: 0.4, mouth: [-0.6, 0.12], tears: 1, red: 1 }, cry), talk: lt > 3.5 && lt < 5.4 ? 0.6 : 0, spine: [0.12 + 0.16 * dn, 0, 0], breath: 1 + 2.2 * cry });
  const mv = at(lt, 12.2, 13.7), up = Math.sin(clamp((lt - 12.2) / 1.5) * PI), rib = L3(V(-0.05, 0.665, TZ + 0.12), V(0.37, 0.665, TZ + 0.11), mv).add(V(0, 0.09 * up, 0)); const gT = lt < 11.8 ? V(-0.33, 0.68, TZ + 0.13) : L3(L3(V(-0.33, 0.68, TZ + 0.13), V(-0.05, 0.665, TZ + 0.12), at(lt, 11.8, 12.2)), rib, lt > 12.2 ? 1 : 0); const retr = at(lt, 13.9, 14.7); const tip = L3(gT, V(0.0, 0.76, TZ + 0.14), retr); 
  if (lt > 12.1) { const far = clamp((tip.x + 0.05) / 0.4); sit(gran, -0.71 + 0.17 * far, -0.78, 0.85, lt, { h: 0.4, spine: [0.16 + 0.3 * far, 0, 0], face: { ...FACE.smile, mouth: [0.7, 0], lid: 0.85, brow: [0.3, 0.85], red: 0.4, tears: 0 } }); put(T.one, lt > 13.75 ? 0.37 : rib.x, lt > 13.75 ? 0.662 : rib.y - 0.004, TZ + (lt > 13.75 ? 0.11 : 0.12), 0, 0.4, 0); }
  chop(gran, T.st1, tip, V(0.75, -0.55, 0.25), { ry: 0.75 }); handRest(gran, L_, -0.52, TZ + 0.25); const lk = lt < 3.2 ? 0 : at(lt, 5.4, 6.1); look(gran, lerp(-0.2, 0.68, lt > 11.8 ? 1 - 0.4 * at(lt, 11.8, 12.4) : lk), lerp(0.6, 1.22, lt > 11.8 ? 1 - at(lt, 11.8, 12.4) * 0.6 : lk), -0.45);
  const low = at(lt, 5.4, 6.4), f2 = V(0.31, lerp(0.75, 0.66, low), TZ + 0.17); chop(lei, T.st2, f2, LT, { ry: -0.75 }); lap(); look(lei, lerp(-0.62, 0.38, dn), lerp(1.02, 0.5, dn), lerp(-0.62, -0.38, dn));
  if (lt > 12.0) { const e = lei.head.localToWorld(V(0.02, -0.06, 0.125)); drops.slice(0, 2).forEach((d, i) => { const w = ((lt - 12.0) * 0.75 + i * 0.5) % 1; d.visible = w < 0.7; d.position.set(lerp(e.x, 0.39, w), lerp(e.y, 0.66, clamp(w / 0.7) ** 2), lerp(e.z, TZ + 0.1, w)); d.scale.setScalar(1.1); }); }
  if (lt < 3.3) return { pos: [-0.12, 1.25, 1.0], tgt: [-0.55, 0.96, -0.72], fov: 43, push: 0.1 };
  if (lt < 5.8) return { pos: [0.16, 1.28, 0.95], tgt: [0.56, 1.07, -0.72], fov: 42, push: 0.16 };
  if (lt < 10.5) return { pos: [-0.2, 1.2, 0.72], tgt: [-0.58, 1.0, -0.74], fov: 42, push: 0.2 };
  if (lt < 12.0) return { pos: [0.1, 1.2, 0.95], tgt: [0.54, 1.02, -0.72], fov: 42, push: 0.1 };
  return { pos: [0.12, 1.32, 1.35], tgt: [0.36, 0.92, -0.7], fov: 45, push: 0.12 };
};
S.balcony = (lt) => {
  balcony(lt, true); const g0 = YX - 0.24, l0 = YX + 0.27, say = lt > 0.8 && lt < 5.0, tk = at(lt, 6.4, 7.2); put(T.stool1, g0, 0, -0.18).scale.set(1, 1.32, 1); put(T.stool2, l0, 0, -0.18).scale.set(1, 1.32, 1);
  sit(gran, g0, -0.2, 0.14, lt, { h: 0.4, spine: [0.13, 0, -0.03 * tk], face: mf(F('smile', { mouth: [0.7, 0], lid: 0.9 }), F('smile', { mouth: [0.9, 0], lid: 0.8, red: 0.4 }), tk), talk: say && !(lt > 3.0 && lt < 3.4) ? 0.7 : 0 }); sit(lei, l0, -0.22, -0.14, lt, { h: 0.4, spine: [0.14, 0, 0.03 * tk], face: mf(F('soft', { red: 0.3 }), F('smile', { mouth: [0.8, 0], red: 0.5, lid: 0.85 }), tk) });
  const e = at(lt, 0.2, 0.8) * (1 - at(lt, 5.0, 5.7)); PH.gran.userData.chat({ name: '老头子', clock: '19:08', avMe: 'gran', avYou: 'papa', msgs: [...tail(HG, 3), m_(false, '早点睡', 1, { up: 1 }), ...(lt > 5.2 ? [{ me: true, v: 6, pop: clamp((lt - 5.2) / 0.3) }] : [])], rec: say ? lt : 0 });
  look(gran, g0 + lerp(0.0, 0.3, tk), lerp(1.0, 1.15, tk), 1.0); look(lei, lerp(g0, l0 - 0.25, at(lt, 4.8, 6)), lerp(1.1, 0.75, at(lt, 5.4, 6.0) * (1 - tk)) + 0.4 * tk * 0.5, 0.9); const m = gran.head.localToWorld(V(0, -0.055, 0.12)); hold(gran, R_, PH.gran, V(g0 - lerp(0.12, 0.08, e), m.y - lerp(0.28, 0.12, e), m.z + 0.12), V(0.25, 0.75, -0.75));
  const hand = V(YX + 0.0, 0.565, 0.13); reach(gran, L_, hand.clone().add(V(-0.07, -0.005, -0.06)), V(0.6, -0.8, -0.4), V(0.7, -0.15, 0.6), DOWN, 0.25); reach(lei, R_, L3(V(l0 - 0.06, 0.6, 0.1), hand.clone().add(V(0.055, 0.04, -0.045)), tk), V(-0.5, -0.7, -0.5), V(-0.85, -0.15, 0.4), DOWN, lerp(0.3, 0.5, tk)); reach(lei, L_, V(l0 + 0.1, 0.6, 0.12), V(1, -0.4, -0.3), V(-0.5, -0.2, 0.8), DOWN, 0.3);
  const gl = lt > 5.4 && lt < 7.6 ? Math.sin(clamp((lt - 5.4) / 2.2) * PI) : 0; if (gl) { const pk = lei.legs[0].hp.localToWorld(V(0.055, -0.1, 0.06)); lamp(2, pk.x + 0.08, pk.y + 0.05, pk.z + 0.1, '#9fd0ff', 0.9 * gl); L(() => glowAt(pk.clone().add(V(0.02, 0.02, 0.02)), gl)); }
  if (lt < 5.3) return { pos: [YX - 0.1, 1.25, 2.25], tgt: [YX + 0.02, 0.98, -0.3], fov: 42, push: 0.12 };
  if (lt < 7.9) return { pos: [YX + 0.2, 0.95, 1.2], tgt: [YX + 0.14, 0.6, 0.0], fov: 42, push: 0.08, lift: 0.03 };
  return { pos: [YX + 0.1, 1.5, 2.9], tgt: [YX + 0.02, 1.15, -0.5], fov: 46, push: -0.1 };
};

// ------------------------------------------------------------------ 2D 层
function txt(s, x, y, size, fill, stroke, sw, sp = 2, font = FONT, wt = 900) { ctx.font = `${wt} ${size}px ${font}`; ctx.letterSpacing = sp + 'px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; }
const proj = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
function bubble(x, y, s, k, w, up) { if (k <= 0) return; const sc = k < 1 ? 0.5 + 0.5 * back(k) : 1; ctx.save(); ctx.globalAlpha = clamp(k * 3); ctx.font = `500 60px ${UI}`; const ls = [], n = up ? 9 : 5; for (let i = 0; i < s.length; i += n) ls.push(s.slice(i, i + n)); const bw = Math.max(...ls.map(l => ctx.measureText(l).width)) + 72 + (up ? 96 : 0), bh = ls.length * 80 + 44; ctx.translate(x, y + bh / 2); ctx.scale(sc, sc); ctx.shadowColor = 'rgba(30,10,10,0.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 30); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.beginPath(); ctx.moveTo(-bw / 2 + 60, bh / 2 - 4); ctx.lineTo(-bw / 2 + 40, bh / 2 + 42); ctx.lineTo(-bw / 2 + 120, bh / 2 - 4); ctx.fill(); ctx.fillStyle = '#2b2622'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ls.forEach((l, i) => ctx.fillText(l, -bw / 2 + 36, (i - (ls.length - 1) / 2) * 80 + 3)); if (up) thumb(ctx, bw / 2 - 72, 0, 0.8 + 0.06 * Math.sin(performance.now() * 0)); ctx.restore(); }
function buzz(v, u) { const [x, y] = proj(v); for (let i = 0; i < 3; i++) { const k = (u * 1.6 + i / 3) % 1; ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 40 + 110 * k, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; txt('嗡——', x + 10 + 6 * Math.sin(u * 60), y - 175, 66, '#ffffff', INK, 12); }
function glowAt(v, k) { const [x, y] = proj(v), g = ctx.createRadialGradient(x, y, 4, x, y, 190); g.addColorStop(0, `rgba(190,225,255,${0.75 * k})`); g.addColorStop(1, 'rgba(190,225,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 200, y - 200, 400, 400); }
const WHO = { gran: ['奶奶', '#a8384a'], lei: ['小磊', '#46608f'], papa: ['爷爷', '#7a5a3a'] };
function captions(sc, lt) {
  for (const [a, b, zh, en, st, vo] of sc.caps) { if (lt < a || lt > b) continue; const who = WHO[st], ls = zh.split('\n'), mx = Math.max(...ls.map(s => s.length)), size = st === 'small' ? 72 : Math.min(98, Math.floor(1000 / (mx + 0.2))), lh = size * 1.32, y0 = 1500 - (ls.length - 1) * lh / 2, inn = a < 0.1 ? 1 : 0, o = clamp((b - lt) / 0.2);
    if (who) { const k = smooth((lt - a) / 0.25) * o; ctx.globalAlpha = k; const w = vo ? 214 : 142, y = y0 - size * 0.5 - 62; ctx.fillStyle = who[1]; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - 33, w, 66, 33); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.stroke(); txt(who[0], W / 2 - (vo ? 32 : 0), y + 1, 42, '#fff', null, 0, 2); if (vo) waves(ctx, W / 2 + 52, y, 0.95, false, '#fff', lt); }
    ls.forEach((s, i) => { const k = inn || smooth((lt - a - i * 0.14) / 0.3); ctx.globalAlpha = k * o; txt(s, W / 2, y0 + i * lh + 20 * (1 - k), size, '#ffffff', INK, size * 0.15, 2); });
    ctx.globalAlpha = (inn || smooth((lt - a - 0.25) / 0.35)) * o * 0.92; ctx.font = `900 32px ${FONT}`; const e = ctx.measureText(en).width; txt(en, W / 2, y0 + (ls.length - 1) * lh + size * 0.5 + 48, e > 980 ? 32 * 980 / e : 32, '#ffffff', INK, 7, 0); ctx.globalAlpha = 1; }
}
function endCard(lt) { ctx.fillStyle = '#0b0809'; ctx.fillRect(0, 0, W, H); END.forEach((q, i) => { ctx.globalAlpha = at(lt, 0.3 + i * 0.6, 1.2 + i * 0.6); txt(q, W / 2, 760 + i * 128, 84, '#ffffff', null, 0, 4); }); ctx.globalAlpha = 0.75 * at(lt, 2.8, 3.5); txt('剧情演绎，非真实事件', W / 2, 1400, 40, '#d8cfc8', null, 0, 3); ctx.globalAlpha = 1; }
// ------------------------------------------------------------------ 渲染一帧
function renderCam(c, lt, d, gt, idx) {
  camera.fov = c.fov; camera.aspect = W / H; const lift = c.lift ?? 0.09; lift ? camera.setViewOffset(W, H, 0, lift * H, W, H) : camera.clearViewOffset(); camera.updateProjectionMatrix();
  const T = V(...c.tgt), D = V(...c.pos).sub(T).multiplyScalar(1 - (c.push ?? 0.06) * smooth(0.15 + 0.7 * clamp(lt / d)) ), pos = T.clone().add(D);
  if (!c.still) { const a = 0.004 + 0.004 * D.length(); pos.x += a * Math.sin(gt * 0.7 + idx); pos.y += a * 0.7 * Math.sin(gt * 0.95 + idx * 2); }
  camera.position.copy(pos); camera.lookAt(T); camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = c.f ?? pos.distanceTo(T); bokeh.uniforms.aperture.value = c.ap ?? 0.0035; bokeh.uniforms.aspect.value = W / H;
  G.uTime.value = motes.material.uniforms.uTime.value = gt; composer.render();
}
function shot(i, lt, gt) { const sc = SHOTS[i]; hideAll(); labels = []; lei.arms[1].sh.visible = true; if (sc.n === 'end') return endCard(lt); for (const k in T) if (k !== 'pills') { } T.table.scale.set(1, 1, 1); renderCam(S[sc.n](lt, sc.d, gt), lt, sc.d, gt, i); ctx.drawImage(renderer.domElement, 0, 0, W, H); labels.forEach(f => f()); }
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < STARTS[i] - 1e-6) i--; const sc = SHOTS[i], lt = gt - STARTS[i]; ctx.imageSmoothingQuality = 'high'; shot(i, lt, gt);
  if (!window.CLEAN && sc.n !== 'end') { captions(sc, lt); txt('剧情演绎', 118, 1840, 28, 'rgba(255,255,255,0.75)', 'rgba(34,22,28,0.5)', 5, 0); }
  const fade = (k) => { if (k > 0) { ctx.fillStyle = `rgba(11,8,9,${clamp(k)})`; ctx.fillRect(0, 0, W, H); } };
  if (sc.n === 'balcony') fade((lt - sc.d + 0.7) / 0.7); if (sc.n === 'tea') fade(1 - lt / 0.45); if (sc.n === 'stairs') fade(1 - lt / 0.4); if (sc.n === 'send') fade((lt - sc.d + 0.35) / 0.35);
  return out.toDataURL('image/jpeg', 0.95);
};
// 封面: 镜头 1 的手机屏幕 + 大字 “他回消息了”. 标题在正中 1080x810 里, 3:4 和 4:3 裁切都完整.
window.renderCover = () => {
  hideAll(); labels = []; T.table.scale.set(1, 1, 1); const c = S.hook(3.2); c.push = 0; c.lift = 0; renderCam(c, 0, 1, 1, 0); ctx.drawImage(renderer.domElement, 0, 0, W, H); const g = ctx.createLinearGradient(0, 560, 0, 1010); g.addColorStop(0, 'rgba(30,12,18,0)'); g.addColorStop(0.3, 'rgba(30,12,18,0.72)'); g.addColorStop(0.75, 'rgba(30,12,18,0.72)'); g.addColorStop(1, 'rgba(30,12,18,0)'); ctx.fillStyle = g; ctx.fillRect(0, 560, W, 450);
  txt('爷爷走了三百天', W / 2, 700, 76, '#ffffff', INK, 14, 4); txt('他回消息了', W / 2, 840, 168, '#ffd76a', INK, 28, 2); return out.toDataURL('image/jpeg', 0.95);
};
window.READY = true;
