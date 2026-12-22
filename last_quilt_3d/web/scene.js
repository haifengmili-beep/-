// 《她到最后，都舍不得叫醒我》 竖屏 3D 剧情短片. window.renderAt(t) 决定性渲染一帧.
// 核心设计: act(T) 是监控拍下的那 14 秒 —— 正片特写、监控画面、护士站回看, 用的都是同一段表演.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { clamp, smooth, lerp, makeSparkles, heartTex } from './util.js';
import { makeHuman, mixFace, FACE } from './human.js';
import { CAST } from './cast.js';
import { floralTex, plainTex, makeCloth, wrinkle, reach, aim } from './cloth.js';
import { buildWard, buildKid, buildDesk, drawSky, bedY } from './sets.js';

const W = 1080, H = 1920, PI = Math.PI, INK = '#2b1834', FONT = '"Noto Serif SC"';
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.scenes, STARTS = []; { let a = 0; for (const s of SHOTS) { STARTS.push(a); a += s.d; } }
const TITLE = ['妈妈临走前，', '用最后一把力气，', '给女儿盖了盖被子'], CLOCK = '02:17:0123456789 CAM 03 病房监控画面 ● REC 动画演绎';
await document.fonts.load(`900 80px ${FONT}`, SHOTS.flatMap(s => s.caps.map(c => c[2] + c[3])).join('') + TITLE.join('') + CLOCK + '趁她还在今晚也给妈妈盖盖被子吧她到最后都舍不得叫醒我“”。，');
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
const bokeh = new BokehPass(scene, camera, { focus: 2, aperture: 0.003, maxblur: 0.007 }); composer.addPass(bokeh);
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

// ------------------------------------------------------------------ 布景 + 人物
const TOP = 0.60, INCL = 0.5, SEAT = 0.46, KX = 30, KTOP = 0.5, DX = -30;
const WD = buildWard(scene, TOP, INCL, SEAT), KD = buildKid(scene, KX, KTOP), DK = buildDesk(scene, DX);
const P = {}; for (const [k, s] of Object.entries(CAST)) { P[k] = makeHuman(s); scene.add(P[k].root); }
const { old, dau, nurse, ymom, kid } = P;
const quilt = makeCloth(floralTex(), 64, 72, 0.026), sheet = makeCloth(plainTex(), 48, 60, 0.016); scene.add(quilt, sheet);
const motes = makeSparkles(50, [4, 2.6, 4], '#ffe9c4', 0.16, 7, 0.03); scene.add(motes);
const hideAll = () => { WD.g.visible = KD.g.visible = DK.g.visible = quilt.visible = sheet.visible = false; for (const p of Object.values(P)) p.root.visible = false; PL.forEach(l => l.intensity = 0); G.uCCTV.value = 0; G.uTint.value.set(1, 1, 1); G.uSat.value = 1; G.uExpo.value = 1; G.uVig.value = 0.35; motes.visible = true; };
const lamp = (i, x, y, z, c, v) => { PL[i].position.set(x, y, z); PL[i].color.set(c); PL[i].intensity = v; };
const sunAt = (x, y, z, tx, ty, tz, c, v) => { sun.position.set(x, y, z); sun.target.position.set(tx, ty, tz); sun.color.set(c); sun.intensity = v; };

function wardLook(mode, t) {
  WD.tube.visible = true; WD.drop.position.y = mode === 'predawn' || mode === 'morning' ? 1.605 : 1.605 - 0.035 * Math.pow((t % 1.5) / 1.5, 3);
  WD.g.visible = true; WD.win.sway(t); motes.position.set(0.3, 0, 0.2);
  if (mode === 'night') { hemi.color.set('#9fb0ea'); hemi.groundColor.set('#8a7088'); hemi.intensity = 1.25; G.uSat.value = 0.92; sunAt(4.2, 3.6, 0.9, 0.2, 0.7, -0.2, '#a9c0ff', 1.5); lamp(0, 0.05, 1.8, -1.15, '#ffcf98', 2.8); lamp(1, -1.5, 1.7, 1.6, '#ffb98a', 0.9); WD.lampM.emissiveIntensity = 1.1; drawSky(WD.win.tex, 'night', t); WD.clock(2.3); }
  if (mode === 'late') { wardLook('night', t); PL[0].intensity = 1.7; }
  if (mode === 'predawn') { hemi.color.set('#aebcf0'); hemi.groundColor.set('#8a7a92'); hemi.intensity = 1.6; G.uSat.value = 0.88; sunAt(4.2, 3.0, 0.9, 0.2, 0.7, -0.2, '#c3cdfb', 1.7); lamp(0, 0.05, 1.8, -1.15, '#ffc890', 1.2); lamp(1, -1.5, 1.6, 1.4, '#d9c0e0', 0.8); WD.lampM.emissiveIntensity = 0.7; drawSky(WD.win.tex, 'predawn', t); WD.clock(5.3); }
  if (mode === 'morning') { hemi.color.set('#fff2e2'); hemi.groundColor.set('#d0a898'); hemi.intensity = 1.5; sunAt(4.0, 3.0, 1.3, 0, 0.6, 0, '#ffd9a4', 3.0); lamp(1, -1.5, 1.8, 1.4, '#ffe2c8', 1.2); WD.lampM.emissiveIntensity = 0; drawSky(WD.win.tex, 'morning', t); WD.clock(7.6); }
}

// ------------------------------------------------------------------ 被子
// 盖在床上的被子: z0 上沿, x 中心, bump(x,z) 身体隆起
function onBed(cl, o) {
  const { X = 0, top = TOP, incl = INCL, z0 = -0.42, z1 = 1.0, hw = 0.72, sx = 0, bump, wr = 0.012, edge = 0.5, t = 0, fold = 0 } = o;
  cl.userData.set((u, v, p) => {
    const z = lerp(z0, z1, v), x = sx + u * hw, a = Math.abs(x) - edge;
    let y = bedY(z, top, incl) + 0.012 + bump(x, z) + wr * wrinkle(x, z) * (1 + fold * 3);
    let X2 = x; if (a > 0) { const s = Math.sign(x); y -= Math.max(0, a - 0.02) * 0.98; X2 = s * (edge + Math.min(a, 0.05) + 0.02 * Math.sin(z * 14 + 1) * clamp(a * 5)); }
    p.set(X + X2, y + 0.002 * Math.sin(t * 2 + x * 4), z);
  });
}
const body = (cx, hipz, s = 1, fz = 0.62, wd = 0.17) => (x, z) => { const w = z < hipz ? wd : lerp(wd, wd * 0.65, clamp((z - hipz) / 0.5)), h = z < hipz + 0.1 ? 0.175 : z < fz ? lerp(0.175, 0.13, (z - hipz - 0.1) / (fz - hipz - 0.1)) : 0.17 * (1 - smooth((z - fz) / 0.16)); return s * h * Math.exp(-Math.pow(Math.abs((x - cx) / (w * s ** 0.5)), 3)) ; };

// 披在女儿身上的碎花被: slide 0=盖到肩, 0.85=滑到地上; corner: 被角被拽到的世界坐标, cw 权重
function onDaughter(slide, corner, cw, t = 0, o = {}) {
  const c = dau.chest, h = dau.hips; dau.root.updateMatrixWorld(true);
  const lat = V(1, 0, 0).applyQuaternion(dau.root.getWorldQuaternion(new THREE.Quaternion()));   // 她的左边
  const pts = [c.localToWorld(V(0, 0.47, 0.03)), c.localToWorld(V(0, 0.47, -0.07)), c.localToWorld(V(0, 0.36, -0.125)), c.localToWorld(V(0, 0.18, -0.12)), c.localToWorld(V(0, 0.0, -0.125)), h.localToWorld(V(0, -0.02, -0.15))];
  const e = pts[5], bk = V(0, 0, -1).applyQuaternion(dau.root.getWorldQuaternion(new THREE.Quaternion()));
  pts[0].y += 0.035; pts[1].y += 0.02;
  pts.push(e.clone().addScaledVector(bk, 0.05).setY(e.y - 0.2), e.clone().addScaledVector(bk, 0.09).setY(0.07), e.clone().addScaledVector(bk, 0.2).setY(0.035), e.clone().addScaledVector(bk, 0.8).setY(0.035));
  const crv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), Ls = crv.getLengths(80), LL = Ls[80];
  const path = Array.from({ length: 73 }, (_, j) => { const v = j / 72; let s = slide + v * 1.3; const fl = LL - 0.65; if (s > fl) s = fl + (s - fl) * lerp(0.75, 0.42, clamp(slide)); return crv.getPointAt(clamp(s / LL)); });
  const hw = 0.66, tmp = V(0, 0, 0);
  // 被角的自然位置 (用来算拖拽位移)
  const place = (u, v, p) => {
    const q = path[Math.round(v * 72)], a = Math.abs(u) * hw, sg = Math.sign(u), up = smooth((q.y - 0.08) / 0.3), w0 = 0.2;
    const bx = Math.min(a, w0), ex = Math.max(0, a - w0);
    let y = q.y - up * (0.055 * (bx / w0) ** 2 + ex), l = lerp(a, bx + 0.035 * Math.min(1, ex * 8) + 0.1 * ex, up);
    const minY = q.x < 0.53 && !o.noBed ? TOP + 0.05 : 0.03; if (y < minY) { l += (minY - y) * 0.55 * up; y = minY; }
    const rum = clamp(slide * 1.3), wv = wrinkle(u * 1.2, v * 1.5);
    y += 0.01 * wv + (1 - up) * (0.035 + rum * 0.05 * (wv + 0.6)) * (0.6 + 0.4 * Math.sin(v * 21 + u * 3)) + 0.012 * up * clamp(ex * 6) * Math.sin(v * 26);
    p.copy(q).addScaledVector(lat, sg * l + up * 0.02 * clamp(ex * 5) * Math.sin(v * 24)); p.y = Math.max(0.03, y);
  };
  const base = V(0, 0, 0); place(-1, 0, base);
  const D = corner ? corner.clone().sub(base).multiplyScalar(cw) : V(0, 0, 0);
  quilt.userData.set((u, v, p) => {
    place(u, v, p);
    if (cw > 0) { const du = (u + 1) * hw, dv = v * 1.3, d = Math.hypot(du, dv), k = Math.exp(-(d * d) / (2 * 0.3 * 0.3)); p.addScaledVector(D, k); if (p.x > 0.4 && p.x < 0.56 && k > 0.2) p.y = Math.max(p.y, TOP + 0.02); p.y += 0.03 * k * (1 - k) * Math.sin(d * 40); }
  });
}

// ------------------------------------------------------------------ 表演
const SLEEP = { drop: 0.395, leg: [[1.5, 0.1, 1.5], [1.5, 0.1, 1.45]], spine: [1.02, 0, 0.02], head: [0.25, -1.0, -0.35], arm: [[1.6, 0.1, 0, 1.2], [1.6, 0.1, 0, 1.2]] };
const mFace = (o) => ({ ...mixFace('soft', 'soft', 0), ...o });
// 妈妈躺在摇起的病床上. o: { face, look, head, lh: 左腕目标, lf/lp: 手指/手心方向, curl, breath }
function mother(t, o = {}) {
  old.root.position.set(0.02, TOP + 0.1, 0.62); old.root.rotation.set(0, 0, 0);
  old.update(t, { bodyRot: [-PI / 2, 0, 0], spine: [0.44, 0, 0], head: o.head || [0.16, 0, 0], leg: [[0.02, 0.05, 0.03], [0.02, 0.05, 0.03]], arm: [[0.3, 0.2, 0, 0.3], [0.2, 0.25, 0, 0.3]] }, o.face || 'closed', { look: o.look || [0, 0], blink: o.blink ?? false, breath: o.breath ?? 0.9 });
  old.legs.forEach(l => l.hp.visible = false);
  const still = o.still ? 0 : 1;
  reach(old, 1, V(-0.17, 0.765 + 0.003 * still * Math.sin(t * 2.1), -0.02), V(-1, -0.5, 0), V(0.35, -0.12, 1), V(0, -1, 0), 0.25);
  reach(old, 0, o.lh || REST, o.pole || V(1, -0.45, 0.1), o.lf || V(0.25, -0.12, 1), o.lp || V(0, -1, 0), o.curl ?? 0.3);
  onBed(sheet, { z0: -0.4, z1: 1.02, bump: body(0.02, -0.1), t: o.still ? 0 : t });
}
const REST = V(0.19, 0.765, -0.02);
const SFACE = V(-0.78, 0.42, -0.42), SUP = V(-0.5, 0.35, 0.75);
// 女儿趴在床边睡着
function daughterSleep(t, o = {}) {
  dau.root.position.set(0.91, 0, -0.2); dau.root.rotation.set(0, -PI / 2, 0);
  dau.update(t, SLEEP, { ...FACE.tired, lid: 0, brow: [0, 0.3], mouth: [0.05, 0], blush: 0.25 }, { blink: false, breath: 1.3 });
  aim(dau, SFACE, SUP);
  reach(dau, 0, V(0.3, 0.69, -0.1), V(0.3, 0.5, 1), V(-0.5, 0, -1), V(0, -1, 0), 0.3);
  reach(dau, 1, V(0.2, 0.69, -0.24), V(0, -0.3, -1), V(-0.8, 0, 0.7), V(0, -1, 0), 0.3);
}
// 那 14 秒. 手腕 W, 被角 C, 滑落量 S
const W0 = V(0.33, 0.79, -0.4), W1 = V(0.35, 0.84, -0.42), W2 = V(0.42, 0.87, -0.41), W3 = V(0.5, 0.835, -0.36);
const C0 = V(0.45, 0.67, -0.42);
function act(T, t) {
  const tr = 0.006 * clamp(T / 0.6) * (1 - at(T, 12, 13.4)) * (1 - 0.75 * at(T, 9.2, 9.8));   // 手抖
  const sh = V(tr * Math.sin(t * 37), tr * Math.sin(t * 43 + 1), tr * Math.sin(t * 31 + 2));
  const pat = T > 9.6 && T < 12 ? Math.pow(Math.abs(Math.sin((T - 9.6) / 2.4 * PI * 3)), 1.5) : 0;
  const w = key(T, [[0, REST], [0.5, REST.clone().add(V(0.02, 0.05, -0.03))], [0.9, REST.clone().add(V(0.02, 0.03, -0.03))], [2.0, W0], [2.3, W0], [3.2, W1], [3.8, W0], [4.2, W0], [5.5, W2], [6.1, L3(W0, W2, 0.35)], [6.8, L3(W0, W2, 0.35)], [9.0, W3], [9.5, W3], [12.0, W3], [13.8, REST]]).add(sh);
  w.y += 0.035 * pat + 0.05 * Math.sin(PI * clamp((T - 12) / 1.8));
  const grab = at(T, 1.7, 2.1) * (1 - at(T, 9.0, 9.4));
  const S = key(T, [[0, 0.86], [2.3, 0.86], [3.2, 0.6], [3.8, 0.74], [4.2, 0.74], [5.5, 0.36], [6.1, 0.5], [6.8, 0.5], [9.0, 0.0]]);
  const f = V(0.95, -0.35 - 0.25 * grab, 0.25);
  const reachK = at(T, 0.2, 1.8) * (1 - at(T, 12.3, 13.8));
  const lf = L3(V(0.25, -0.12, 1), f, reachK).normalize();
  const tip = w.clone().addScaledVector(lf, 0.06); const C = T < 1.9 ? C0 : L3(C0, tip, at(T, 1.9, 2.3));
  return { w, pole: L3(V(1, -0.45, 0.1), V(0.4, 1, 0.5), reachK), lf, lp: L3(V(0, -1, 0), V(-0.35, -0.94, 0), reachK), S, C, cw: 1 - at(T, 7.6, 9.0), curl: 0.3 + 0.55 * grab - 0.22 * at(T, 9.2, 9.6) * (1 - at(T, 12.3, 13)), pat, effort: Math.max(at(T, 2.3, 3) * (1 - at(T, 3.4, 4)), at(T, 4.2, 5) * (1 - at(T, 5.6, 6.2)), at(T, 6.8, 7.6) * (1 - at(T, 8.8, 9.4))) };
}
// 完整摆一遍 14 秒里的 T 时刻
function stageAct(T, t, o = {}) {
  const a = act(T, t); daughterSleep(t);
  const lie = at(T, 12.6, 14), turn = at(T, -0.5, 0.2) * (1 - lie);
  const lid = lerp(lerp(0.72, 0.5, a.effort), 0, at(T, 13, 14));
  mother(t, { pole: a.pole, lh: a.w, lf: a.lf, lp: a.lp, curl: a.curl, head: [0.2 + 0.06 * a.effort, 0.75 * turn, 0.1 * turn], look: [0.45 * turn, -0.35], face: mFace({ lid, brow: [0.1, lerp(0.45, 0.9, a.effort)], mouth: [lerp(0.35, -0.35, a.effort), 0], blush: 0.12, low: 0.2 }), breath: 0.9 + a.effort, ...o });
  dau.root.updateMatrixWorld(true); onDaughter(a.S, a.C, a.cw, t); return a;
}

// ------------------------------------------------------------------ 镜头. 返回 {pos, tgt, fov, f 对焦距离, lift, push}
const S = {};
const cctvCam = { pos: [-1.75, 2.62, 2.35], tgt: [0.36, 0.42, -0.12], fov: 44, f: 3.6, lift: 0, push: 0, still: true, ap: 0 };
function cctv(T, t) { const q = Math.floor(T * 12) / 12; wardLook('night', q); hemi.intensity = 1.5; G.uCCTV.value = 1; G.uSat.value = 0.28; G.uTint.value.set(0.93, 1.04, 1.02); G.uExpo.value = 1.12; G.uVig.value = 0.5; motes.visible = false; stageAct(T, q); return cctvCam; }
function cctvHud(T, g, w, h, s) {   // 监控角标
  g.save(); g.font = `900 ${34 * s}px ${FONT}`; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,0.92)'; g.shadowColor = '#000'; g.shadowBlur = 6 * s;
  g.textAlign = 'left'; g.fillText('CAM 03  病房', 50 * s, 60 * s); g.fillText(`02:17:${String(Math.floor(6 + Math.max(0, T))).padStart(2, '0')}`, 50 * s, 108 * s);
  g.textAlign = 'right'; if (T % 1 < 0.6) { g.fillStyle = '#ff5a5a'; g.fillText('● REC', w - 50 * s, 60 * s); } g.restore();
}
S.cctv = (lt) => { const T = Math.max(0, lt - 0.6) * 0.75; const c = cctv(T, lt); L(() => cctvHud(T, ctx, W, H, 1.0)); L(() => title(lt)); return { ...c, push: 0.05 }; };
S.wake = (lt, d) => {   // 眼睛特写: 费力地睁开
  wardLook('night', lt); daughterSleep(lt); onDaughter(0.86, C0, 1, lt);
  const lid = key(lt, [[0, 0], [1.6, 0], [2.4, 0.18], [2.8, 0.05], [4.2, 0.55], [4.6, 0.35], [5.4, 0.68]]);
  mother(lt, { face: mFace({ lid, brow: [0.05, 0.4], mouth: [-0.05, 0.05], blush: 0.08 }), look: [0, lerp(0.3, 0, at(lt, 4, 5.4))], head: [0.12, 0.25 * at(lt, 0.5, 5), 0.03] });
  return { pos: [0.62, 1.42, -0.2], tgt: [0.03, 1.04, -0.7], fov: 32, push: 0.14 };
};
S.weak = (lt, d) => {   // 手: 抬起一点, 又落回去
  wardLook('night', lt); daughterSleep(lt); onDaughter(0.86, C0, 1, lt);
  const u = key(lt, [[0, 0], [1.6, 0], [2.6, 0.5], [3.1, 0.02], [4.0, 0], [5.4, 1], [6.4, 0.85]]), tr = 0.005 * clamp(u * 3);
  mother(lt, { lh: REST.clone().add(V(0.01 * u + tr * Math.sin(lt * 37), 0.1 * u + tr * Math.sin(lt * 43), 0)), lf: V(0.25, -0.12 - 0.5 * u, 1), curl: 0.3 + 0.2 * u, face: mFace({ lid: 0.6, brow: [0.1, 0.8], mouth: [-0.3, 0], blush: 0.08 }), look: [0.2, -0.4], head: [0.3, 0.3, 0] });
  return { pos: [0.5, 1.2, 0.72], tgt: [0.12, 0.86, -0.34], fov: 34, f: 0.95, push: 0.1 };
};
S.sleep = (lt, d) => {   // 女儿: 被子从背上滑到地上
  wardLook('night', lt); daughterSleep(lt); mother(lt, { face: 'closed' }); old.update;
  onDaughter(lerp(0.3, 0.86, at(lt, 4.6, 7.2)), C0, lerp(0.75, 1, at(lt, 4.6, 7.2)), lt);
  if (lt < 5.0) return { pos: [-0.2, 1.3, 0.2], tgt: [0.48, 0.76, -0.2], fov: 42, push: 0.1 };
  return { pos: [0.0, 1.7, 1.75], tgt: [1.0, 0.5, -0.2], fov: 44, push: 0.08 };
};
S.gaze = (lt) => {   // 侧过头看女儿, 越过女儿看妈妈的脸
  wardLook('night', lt); daughterSleep(lt); onDaughter(0.86, C0, 1, lt); const k = at(lt, 0.6, 2.4);
  mother(lt, { head: [0.2, 0.8 * k, 0.1 * k], look: [0.5 * k, -0.35 * k], blink: true, face: mFace({ lid: 0.75, low: 0.3 * k, brow: [0.1, lerp(0.4, 0.7, k)], mouth: [lerp(0, 0.45, at(lt, 2.6, 4)), 0], blush: 0.15, red: 0.45 * k, tears: 0 }) });
  return { pos: [1.02, 1.3, 0.26], tgt: [0.12, 0.95, -0.58], fov: 31, push: 0.12, f: 1.15 };
};
S.act1 = (lt) => { wardLook('night', lt); stageAct(lerp(0, 2.3, clamp(lt / 5.3)), lt); return { pos: [-0.5, 1.5, 0.75], tgt: [0.28, 0.8, -0.36], fov: 34, push: 0.1 }; };
S.act2 = (lt) => {   // 三次: 三个机位
  wardLook('night', lt); const T = key2(lt); stageAct(T, lt);
  if (lt < 3.0) return { pos: [1.0, 1.42, -1.12], tgt: [0.4, 0.86, -0.36], fov: 36, push: 0.06 };
  if (lt < 5.7) return { pos: [0.98, 1.5, 0.45], tgt: [0.16, 0.9, -0.52], fov: 36, push: 0.06 };
  return { pos: [-0.55, 1.72, -0.72], tgt: [0.46, 0.84, -0.28], fov: 42, push: 0.1 };
};
const key2 = (lt) => lt < 3.0 ? 2.2 + lt / 3.0 * 1.8 : lt < 5.7 ? 4.1 + (lt - 3.0) / 2.7 * 2.3 : 6.7 + (lt - 5.7) / 3.7 * 2.7;
const PATCAM = { pos: [-0.12, 1.5, -0.9], tgt: [0.47, 0.88, -0.34], fov: 34 };
S.pat = (lt) => { wardLook('night', lt); stageAct(lerp(9.5, 12.0, clamp(lt / 5.8)), lt); return { ...PATCAM, push: 0.08 }; };
S.rest = (lt) => {   // 躺回去, 带着一点笑, 闭眼
  wardLook(lt > 0 ? 'late' : 'night', lt); PL[0].intensity = lerp(2.6, 1.6, at(lt, 3, 7)); const a = act(lerp(12, 14, clamp(lt / 2.6)), lt); daughterSleep(lt); onDaughter(0, null, 0, lt);
  const turn = 1 - 0.55 * at(lt, 0.6, 2.6);
  mother(lt, { pole: a.pole, lh: a.w, lf: a.lf, lp: a.lp, curl: a.curl, head: [0.2, 0.75 * turn, 0.1 * turn], look: [0.5, -0.3], breath: lerp(0.9, 0.35, at(lt, 3, 7)), face: mFace({ lid: key(lt, [[0, 0.7], [3.4, 0.66], [4.2, 0.3], [4.6, 0.4], [6.0, 0]]), low: 0.3, brow: [0.05, 0.35], mouth: [0.5, 0], blush: 0.15, red: 0.4 }) });
  return { pos: [0.72, 1.52, 0.38], tgt: [0.1, 0.95, -0.55], fov: 36, push: 0.1 };
};
S.never = (lt) => {   // 静场: 母女一起在月光里, 越拉越远
  wardLook('late', lt * 0.2); PL[0].intensity = 1.6; daughterSleep(lt); onDaughter(0, null, 0, lt); mother(0, { still: true, breath: 0, face: mFace({ lid: 0, brow: [0, 0.1], mouth: [0.4, 0], blush: 0.05 }), head: [0.18, 0.4, 0.06] });
  return { pos: [-1.5, 1.95, 1.9], tgt: [0.35, 0.85, -0.25], fov: 40, push: -0.12 };
};
const gone = { still: true, breath: 0, face: mFace({ lid: 0, brow: [0, 0.1], mouth: [0.4, 0], blush: 0 }), head: [0.18, 0.4, 0.06] };
function daughterSit(t, k, o = {}) {   // k: 0 趴着 -> 1 坐直
  dau.root.position.set(0.91, 0, -0.2); dau.root.rotation.set(0, -PI / 2, 0);
  const s = SLEEP, L = (a, b) => a.map((v, i) => lerp(v, b[i], k));
  dau.update(t, { ...s, spine: L(s.spine, o.spine || [0.35, -0.15, 0]), head: L(s.head, o.head || [0.2, -0.55, 0]) }, o.face, { blink: k > 0.6, look: o.look || [0, 0], breath: o.breath ?? 1.2, talk: o.talk || 0 });
  aim(dau, L3(SFACE, o.dir || V(-0.85, -0.2, -0.45), k), L3(SUP, V(0, 1, 0.08), k));
  reach(dau, 0, L3(V(0.3, 0.69, -0.1), o.l || V(0.42, 0.68, 0.0), k), V(0.4, 0, 1), V(-1, 0, -0.4), V(0, -1, 0), 0.3);
  reach(dau, 1, L3(V(0.2, 0.69, -0.24), o.r || V(0.42, 0.68, -0.32), k), V(0.6, -0.2, -1), V(-1, -0.1, 0.1), V(0, -1, 0), 0.3);
}
S.dawn = (lt) => {   // 醒来, 发现被子在肩上
  wardLook('predawn', lt); const k = at(lt, 1.2, 3.4);
  daughterSit(lt, k, { r: V(0.56, 0.84, -0.24), head: [0.3, 0.35 * at(lt, 3.4, 4.2) - 0.35, 0.1], look: [0.2, -0.4], face: { ...FACE.tired, lid: key(lt, [[0, 0], [0.9, 0], [1.8, 0.4], [2.2, 0.2], [3.4, 0.75]]), mouth: [lerp(-0.1, 0.4, at(lt, 3.8, 4.8)), 0], brow: [0.1, 0.4] } });
  onDaughter(0, null, 0, lt); mother(0, gone);
  return { pos: [-0.75, 1.5, 0.75], tgt: [0.55, 0.92, -0.18], fov: 38, push: 0.08 };
};
const HANDR = V(0.232, 0.788, 0.02);
S.touch = (lt) => {   // 两只手的特写
  wardLook('predawn', lt); const k = at(lt, 0.3, 1.9), j = at(lt, 2.5, 2.8);
  daughterSit(lt, 1, { spine: [0.86, -0.1, 0], l: L3(V(0.5, 0.86, 0.0), HANDR.clone().add(V(0.012 * j, 0.012 * j, 0)), k), r: V(0.42, 0.7, -0.32), face: 'worried', head: [0.4, -0.4, 0], look: [0, -0.5] });
  onDaughter(0, null, 0, lt); mother(0, gone);
  return { pos: [-0.15, 1.3, 0.55], tgt: [0.24, 0.78, 0.02], fov: 32, push: 0.12 };
};
S.call = (lt) => {   // 一声轻, 一声重; 没有人应
  wardLook('predawn', lt); const w = at(lt, 2.2, 2.9), c = at(lt, 3.8, 5), sob = c * 0.03 * Math.sin(lt * 9), jolt = w * (1 - at(lt, 3.4, 4.2)) * 0.02 * Math.sin(lt * 14);
  daughterSit(lt, 1, { spine: [0.8 + 0.08 * w + sob, -0.15, 0], l: HANDR.clone().add(V(jolt, 0.005, 0)), r: V(0.42, 0.7, -0.3), head: [0.1 + 0.3 * c, -0.5, 0.05], look: [-0.2, -0.2],
    face: c > 0 ? mixFace('hurt', { ...FACE.cry, mouth: [-0.8, 0.35] }, c) : mixFace('worried', { ...FACE.hurt, mouth: [-0.4, 0.55 * (1 - at(lt, 3.6, 4))], red: 0.5 }, w), talk: (lt > 0.6 && lt < 1.1) || (lt > 2.8 && lt < 3.9) ? 0.9 : 0 });
  onDaughter(0, null, 0, lt); mother(0, gone);
  if (lt < 4.5) return { pos: [-0.5, 1.12, -0.32], tgt: [0.55, 0.8, -0.2], fov: 38, push: 0.1 };
  return { pos: [-1.35, 1.75, 1.45], tgt: [0.4, 0.84, -0.25], fov: 40, push: -0.08 };
};
function deskPeople(t, o = {}) {
  dau.root.position.set(DX - 0.28, 0, -0.12); dau.root.rotation.set(0, 0, 0);
  dau.update(t, { drop: 0.4, leg: [[1.55, 0.08, 1.5], [1.55, 0.08, 1.5]], spine: [0.16 + (o.sob || 0), 0, 0], head: o.head || [0.08, 0, 0], arm: [[0.6, 0.1, 0, 1.2], [0.6, 0.1, 0, 1.2]] }, o.face || 'teary', { look: o.look || [0, 0], breath: 1.4, talk: o.talk || 0 });
  const m = o.mouth || 0; reach(dau, 0, L3(V(DX - 0.18, 0.8, 0.25), V(DX - 0.25, 0.99, 0.2), m), V(1, -0.4, 0), L3(V(-0.6, 0, 0.8), V(-0.4, 1, 0), m), L3(V(0, -1, 0), V(0, 0, -1), m), 0.25); reach(dau, 1, V(DX - 0.4, 0.8, 0.25), V(-1, -0.3, 0), V(0.6, 0, 0.8), V(0, -1, 0), 0.3);
  nurse.root.position.set(DX - 0.8, 0, -0.26); nurse.root.rotation.set(0, 0.28, 0);
  nurse.update(t, { drop: 0.4, leg: [[1.55, 0.08, 1.5], [1.55, 0.08, 1.5]], spine: [0.14, -0.05, 0], head: [0.05, 0.3 * (o.nl ?? 0), 0] }, 'sad', { look: [0.3 * (o.nl ?? 0), -0.3] }); reach(nurse, 0, V(DX - 0.5, 0.93, -0.27), V(0.2, -1, -0.3), V(1, -0.15, 0.2), V(0, -1, 0), 0.25);
}
function deskLook(t, T) {
  DK.g.visible = true; motes.visible = false; hemi.color.set('#aab6e2'); hemi.groundColor.set('#8a7a8c'); hemi.intensity = 0.95; sunAt(DX + 1.8, 2.8, -1.6, DX, 0.9, 0, '#ffd2a6', 1.3); lamp(0, DX, 1.15, 0.6, '#b4dcff', 1.0); lamp(1, DX - 1.2, 2.0, 1.2, '#ffc9a0', 0.8); }
const scrC = document.createElement('canvas'); scrC.width = 640; scrC.height = 400;
function playScreen(T, gt) {   // 先把监控机位渲染一遍, 贴到显示器上
  hideAll(); const c = cctv(T, T); renderCam({ ...c, tgt: [0.28, 0.72, -0.3], fov: 52 }, 0, 1, gt, 0); const g = DK.scr.userData.g, s = renderer.domElement; const ch = s.width * 400 / 640; g.drawImage(s, 0, (s.height - ch) / 2, s.width, ch, 0, 0, 640, 400); cctvHud(T, g, 640, 400, 0.62); DK.scr.needsUpdate = true; hideAll();
}
S.room1 = (lt, d, gt) => {
  playScreen(clamp(2 + lt * 1.05, 0, 14), gt); deskLook(lt); deskPeople(lt, { face: 'worried', nl: 0 });
  const k = at(lt, 2.6, 5.6); return { pos: [DX + lerp(0.5, 0.14, k), lerp(1.75, 1.36, k), lerp(-1.95, -0.66, k)], tgt: [DX + lerp(-0.26, 0, k), lerp(1.02, 1.06, k), lerp(0.4, 0.76, k)], fov: lerp(50, 44, k), push: 0, f: lerp(2.2, 1.4, k) };
};
S.room2 = (lt) => {   // 她的脸, 屏幕的光
  deskLook(lt); const flick = 0.12 * Math.sin(lt * 5) + 0.08 * Math.sin(lt * 11); PL[0].intensity = 1.1 + flick;
  const c = at(lt, 0.6, 2.6), q = at(lt, 5.2, 5.8), z = at(lt, 8.0, 9.4);
  deskPeople(lt, { sob: 0.012 * Math.sin(lt * 8) * c + 0.08 * z, mouth: at(lt, 0.8, 1.8) * (1 - at(lt, 4.2, 5.0)), nl: 1, head: [0.08 + 0.3 * z, 0, 0.06 * z], talk: lt > 5.6 && lt < 8.2 && !(lt > 6.5 && lt < 6.8) ? 0.55 : 0,
    face: mixFace(mixFace('worried', { ...FACE.teary, red: 0.9, tears: 1 }, c), { ...FACE.cry, lid: 0.35, mouth: [-0.7, 0.2] }, Math.max(q * 0.55, z)), look: [0, lerp(0, -0.4, z)] });
  return { pos: [DX + 0.2, 1.34, 0.74], tgt: [DX - 0.36, 1.02, -0.05], fov: 54, push: 0.2 };
};
// 童年: 踹被子 -> 盖上, 三个夜晚 (月夜 / 雨夜 / 雪夜)
function kidNight(T, t, mode, o = {}) {   // T 0..1: 0 被子在身上 -> 踹开 -> 妈妈拉回来 -> 拍拍
  KD.g.visible = true; KD.win.sway(t); drawSky(KD.win.tex, mode, t); motes.position.set(KX, 0, 0.2);
  hemi.color.set('#ffeedd'); hemi.groundColor.set('#b88a80'); hemi.intensity = 1.35; G.uSat.value = 0.86; sunAt(KX + 3.6, 3.4, 0.9, KX, 0.6, -0.2, mode === 'snow' ? '#d9e4ff' : '#c2c8ff', 1.0); lamp(0, KX - 0.7, 1.05, -0.85, '#ffc88a', 2.6); lamp(1, KX - 1.3, 1.9, 1.2, '#ffdcb4', 1.4); G.uTint.value.set(1.05, 1.0, 0.9);
  const kick = at(T, 0.05, 0.14) * (1 - at(T, 0.2, 0.32)), offK = at(T, 0.08, 0.2) * (1 - at(T, 0.5, 0.72));
  kid.root.position.set(KX + 0.02, KTOP + 0.085, 0.16);
  kid.update(t, { bodyRot: [-PI / 2, 0, 0], head: [0.1, 0.45, 0.1], leg: [[0.9 * kick * Math.abs(Math.sin(T * 60)) + 0.35 * offK, 0.12 + 0.25 * offK, 0.8 * kick + 0.6 * offK], [0.7 * kick * Math.abs(Math.cos(T * 60)) + 0.1 * offK, 0.1 + 0.3 * offK, 0.5 * kick + 0.2 * offK]], arm: [[0.1, 0.08 + 1.0 * offK, 0, 0.1], [0.1, 1.6 * offK + 0.08, 0, 0.1 + 0.5 * offK]] }, { ...FACE.closed, mouth: [0.35, 0.1], blush: 0.5 }, { blink: false, breath: 1.4 });
  const zt = lerp(-0.56, 0.25, offK), pt = T > 0.76 ? Math.pow(Math.abs(Math.sin((T - 0.76) / 0.24 * PI * 3)), 1.5) : 0;
  onBed(quilt, { X: KX, top: KTOP, incl: 0, z0: zt, z1: 0.98, hw: 0.66, sx: -0.12 * offK, bump: body(0.02, -0.42, 0.8, 0.1, 0.27), wr: 0.012, fold: offK, t });
  const inn = at(T, 0.24, 0.44), bend = o.bend ?? at(T, 0.4, 0.55);
  ymom.root.position.set(KX + lerp(1.15, 0.84, inn), 0, lerp(0.9, -0.4, inn)); ymom.root.rotation.set(0, lerp(-PI * 0.85, -PI / 2, at(T, 0.36, 0.46)), 0);
  ymom.root.visible = true; ymom.update(t, { spine: [0.12 + 0.68 * bend, 0, 0], head: [0.25, -0.3, 0], leg: [[0.1 * bend, 0.04, 0.12 * bend], [0.1 * bend, 0.04, 0.12 * bend]] }, { ...FACE.soft, lid: 0.7 }, { look: [-0.1, -0.5] });
  aim(ymom, V(-0.75, -0.55, -0.12), V(-0.4, 1, 0), bend); const hz = zt - 0.02; const hk = at(T, 0.42, 0.54);
  reach(ymom, 1, V(KX + 0.25, KTOP + 0.215 + 0.035 * pt, Math.max(-0.5, hz)), V(0.4, 0.2, -1), V(-1, -0.25, 0.1), V(0, -1, 0), 0.45 - 0.3 * at(T, 0.72, 0.78), hk);
  reach(ymom, 0, V(KX + 0.34, KTOP + 0.2, hz + 0.3), V(0.4, 0.2, 1), V(-1, -0.25, -0.1), V(0, -1, 0), 0.45, hk);
}
S.kid = (lt, d) => {
  const n = Math.min(2, Math.floor(lt / 3.2)), u = (lt - n * 3.2) / 3.2; kidNight(lerp(0.0, 0.86, u), lt, ['night', 'rain', 'snow'][n]);
  const f = 1 - Math.abs(u - (u > 0.5 ? 1 : 0)) / 0.07; if (f > 0 && !(n === 0 && u < 0.5) && !(n === 2 && u > 0.5)) L(() => { ctx.fillStyle = `rgba(255,240,214,${f * 0.85})`; ctx.fillRect(0, 0, W, H); });
  return [{ pos: [KX - 1.25, 1.85, 1.55], tgt: [KX + 0.24, 0.78, -0.3], fov: 44, push: 0.08 }, { pos: [KX + 0.05, 1.8, 2.1], tgt: [KX + 0.36, 0.86, -0.35], fov: 42, push: 0.08 }, { pos: [KX - 1.3, 1.55, 0.35], tgt: [KX + 0.4, 1.0, -0.42], fov: 54, push: 0.1 }][n];
};
S.match = (lt) => {   // 匹配剪辑: 同一构图, 年轻的手拍孩子 -> 苍老的手拍女儿
  if (lt < 2.6) { kidNight(lerp(0.76, 0.92, lt / 2.6), lt, 'snow', { bend: 1 }); return KIDCAM(lt); }
  return matchB(lt);
};
const KIDCAM = () => ({ pos: [KX - 0.42, 1.3, -1.0], tgt: [KX + 0.16, 0.7, -0.5], fov: 34, push: 0.05 });
function matchB(lt) { wardLook('night', lt); PL[0].intensity = 3.2; hemi.intensity = 1.3; stageAct(9.6 + ((lt - 1.6) * 0.42) % 2.39, lt); const k = at(lt, 4.6, 8.8); return { pos: [lerp(-0.12, -0.62, k), lerp(1.5, 1.75, k), lerp(-0.9, -0.55, k)], tgt: [lerp(0.47, 0.4, k), lerp(0.88, 0.84, k), lerp(-0.34, -0.3, k)], fov: lerp(34, 44, k), push: 0 }; }
S.matchB = matchB;
S.love = (lt) => {   // 妈妈看女儿的眼睛 (最后一次看见的样子)
  wardLook('night', lt); PL[0].intensity = 3.0; hemi.intensity = 1.3; daughterSleep(lt); onDaughter(0, null, 0, lt);
  mother(lt, { head: [0.2, 0.75, 0.1], look: [0.5, -0.3], blink: true, face: mFace({ lid: 0.8, low: 0.45, brow: [0.1, 0.55], mouth: [lerp(0.4, 0.8, at(lt, 2, 5)), 0], blush: 0.25, red: 0.6, tears: 0.7 * at(lt, 3, 5) }) });
  if (lt < 4.6) return { pos: [0.7, 1.33, -0.05], tgt: [0.05, 1.02, -0.66], fov: 29, push: 0.12 };
  return { pos: [-0.5, 1.3, 0.05], tgt: [0.45, 0.82, -0.22], fov: 36, push: 0.12 };
};
S.empty = (lt) => {   // 早晨的空床: 她把那床被子铺好, 掖好, 也拍了拍
  wardLook('morning', lt); const p = lt > 3.2 && lt < 7.4 ? Math.pow(Math.abs(Math.sin((lt - 3.2) / 4.2 * PI * 3)), 1.5) : 0, k = at(lt, 0, 2.6), br = at(lt, 7.6, 9.2);
  dau.root.position.set(0.86, 0, -0.3); dau.root.rotation.set(0, -PI / 2, 0);
  dau.update(lt, { spine: [0.72 + 0.1 * br + 0.012 * br * Math.sin(lt * 9), 0, 0], head: [0.3 + 0.12 * br, -0.2, 0], leg: [[0.1, 0.04, 0.14], [0.1, 0.04, 0.14]] }, mixFace({ ...FACE.teary, tears: 0.3 }, { ...FACE.cry, lid: 0.25, mouth: [-0.6, 0.12] }, br), { look: [0, -0.5], breath: 1.4 });
  aim(dau, V(-0.8, -0.42, 0.25), V(-0.3, 1, 0));
  WD.tube.visible = false; const z0 = lerp(0.12, -0.42, k), sm = (x, z) => 0;
  onBed(quilt, { z0, z1: 0.98, hw: 0.7, bump: sm, wr: 0.008, fold: 1 - k, t: 0 });
  const y = bedY(z0, TOP, INCL) + 0.05; reach(dau, 1, V(0.26, y + 0.02 + 0.05 * p, z0 + 0.02), V(0.4, 0.2, -1), V(-1, -0.3, 0.1), V(0, -1, 0), 0.4 - 0.25 * at(lt, 2.6, 3.2)); reach(dau, 0, V(0.32, y + 0.015, z0 + 0.34), V(0.4, 0.2, 1), V(-1, -0.3, 0), V(0, -1, 0), 0.3);
  return { pos: [-1.35, 1.75, 1.35], tgt: [0.3, 0.88, -0.25], fov: 40, push: lt < 7 ? 0.1 : 0.1 };
};
S.end = (lt) => { const c = S.empty(11.4 + lt); L(() => { ctx.fillStyle = `rgba(255,248,238,${0.94 * at(lt, 0, 1.0)})`; ctx.fillRect(0, 0, W, H); endCard(lt); }); return { ...c, push: 0.1 }; };

// ------------------------------------------------------------------ 2D 层
let labels = []; const L = f => labels.push(f);
const heartImg = heartTex.userData.canvas;
function txt(s, x, y, size, fill, stroke, sw, sp = 2) { ctx.font = `900 ${size}px ${FONT}`; ctx.letterSpacing = sp + 'px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.letterSpacing = '0px'; }
function title(lt) {
  const a = 1 - at(lt, 2.35, 2.75); if (a <= 0) return; ctx.globalAlpha = a;
  TITLE.forEach((s, i) => { ctx.globalAlpha = a * (0.0 + clamp((lt + 0.35 - i * 0.18) / 0.3)); txt(s, W / 2, 330 + i * 126, 104, i === 1 ? '#ffd76a' : '#ffffff', INK, 22); }); ctx.globalAlpha = 1;
}
function endCard(lt) {
  const a = at(lt, 0.8, 1.5); ctx.globalAlpha = a; txt('趁她还在，', W / 2, 800 + 20 * (1 - a), 92, '#5a2f4a'); const b = at(lt, 1.3, 2.0); ctx.globalAlpha = b; txt('今晚，也给妈妈', W / 2, 930 + 20 * (1 - b), 92, '#5a2f4a'); txt('盖盖被子吧。', W / 2, 1060 + 20 * (1 - b), 92, '#d9536a');
  const h = at(lt, 1.8, 2.3) * (1 + 0.08 * Math.sin(lt * 5)); ctx.globalAlpha = clamp(h); const s = 130 * h; ctx.drawImage(heartImg, W / 2 - s / 2, 1220 - s / 2, s, s); ctx.globalAlpha = 1;
}
const STY = { big: [112, '#ffe08a'], say: [120, '#ffffff'], quote: [104, '#ffe08a'], def: [80, '#ffeec2'] };
function captions(sc, lt) {
  for (const [a, b, zh, en, st] of sc.caps) {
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
function shot(i, lt, gt, alpha) { const sc = SHOTS[i]; hideAll(); labels = []; const c = S[sc.n](lt, sc.d, gt); renderCam(c, lt, sc.d, gt, i); ctx.globalAlpha = alpha; ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.globalAlpha = 1; if (alpha === 1 || sc.n === 'cctv') labels.forEach(f => f()); }
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < STARTS[i] - 1e-6) i--; const sc = SHOTS[i], lt = gt - STARTS[i];
  ctx.imageSmoothingQuality = 'high'; const x = sc.x || 0;
  if (x && lt < x && i > 0) { shot(i - 1, SHOTS[i - 1].d + lt, gt, 1); shot(i, lt, gt, Math.max(0.0001, smooth(lt / x))); }
  else if (sc.n === 'match' && lt > 1.9 && lt < 2.6) { hideAll(); labels = []; kidNight(lerp(0.76, 0.92, lt / 2.6), lt, 'snow', { bend: 1 }); renderCam(KIDCAM(), lt, sc.d, gt, i); ctx.drawImage(renderer.domElement, 0, 0, W, H); hideAll(); renderCam(matchB(lt), lt, sc.d, gt, i); ctx.globalAlpha = smooth((lt - 1.9) / 0.7); ctx.drawImage(renderer.domElement, 0, 0, W, H); ctx.globalAlpha = 1; }
  else shot(i, lt, gt, 1);
  if (!window.CLEAN) { captions(sc, lt); txt('动画演绎', 118, 1840, 28, 'rgba(255,255,255,0.75)', 'rgba(43,24,52,0.5)', 5, 0); }
  const T = TL.dur; if (gt > T - 0.6) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - T + 0.6) / 0.55)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.95);
};
window.renderCover = () => {   // 封面: 盖被子的一刻 + 大字
  window.CLEAN = true; hideAll(); labels = []; wardLook('night', 1); PL[0].intensity = 3.4; hemi.intensity = 1.05; stageAct(10.0, 1); renderCam({ pos: [-0.62, 1.95, 1.2], tgt: [0.34, 0.95, -0.38], fov: 45, push: 0, lift: -0.09 }, 0, 1, 1, 1); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, 'rgba(30,16,36,0.75)'); g.addColorStop(1, 'rgba(30,16,36,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 900);
  txt('她到最后，', W / 2, 400, 150, '#ffffff', INK, 30, 4); txt('都舍不得', W / 2, 580, 170, '#ffd76a', INK, 34, 4); txt('叫醒我', W / 2, 775, 170, '#ffd76a', INK, 34, 4); window.CLEAN = false; return out.toDataURL('image/jpeg', 0.95);
};
window.__D = {  dau, old, kid, ymom, V, daughterSleep };
window.READY = true;
