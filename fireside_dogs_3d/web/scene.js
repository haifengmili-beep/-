// 《毛绒小狗雪天围炉烤红薯》竖屏 26 秒. window.renderAt(t) 决定性渲染一帧, 镜头和字幕时间读 timeline.json
import { THREE, V, clamp, smooth, lerp, back, seg, std, glow, mesh, group, ball, glowTex, SNOW } from './lib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CAST, reset, aim, pawAt, flop } from './cast.js';
import { tex } from './tex.js';
import { yard, brazier, potato, half, mug, kettle, tongs, table, plate, basket, PLAID, cloak, hood } from './set.js';
const W = 1080, H = 1920, TL = await (await fetch('/timeline.json')).json(), SH = TL.shots.map(([t0, n], i) => ({ n, t0, t1: TL.shots[i + 1]?.[0] ?? TL.dur }));
const F = s => `900 ${s}px "Noto Sans SC", sans-serif`, INK = '#4d2238';
await document.fonts.load(F(80), '毛绒小狗给馋嘴弟烤了一炉红薯福' + JSON.stringify(TL)); await document.fonts.ready;
const out = document.getElementById('out'), ctx = out.getContext('2d');
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.localClippingEnabled = true;
const SKY = tex('sky'); SKY.mapping = THREE.EquirectangularReflectionMapping; const Y = yard(new THREE.PMREMGenerator(R).fromEquirectangular(SKY).texture), sc = Y.scene; sc.environmentRotation.set(0, 2.4, 0); sc.backgroundRotation.set(0, +(new URLSearchParams(location.search).get('r') ?? 4.2), 0); sc.backgroundIntensity = 1.5; R.setClearColor(0, 0);
const cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 700), comp = new EffectComposer(R, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(sc, cam)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), 0.12, 0.4, 1.0));
const op = new OutputPass(); op.material.fragmentShader = op.material.fragmentShader.replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv ); float al = clamp( gl_FragColor.a, 0., 1. ); gl_FragColor.rgb /= max( al, 1e-3 );').replace(/}\s*$/, 'gl_FragColor.rgb *= al; gl_FragColor.a = al; }'); comp.addPass(op);
// 背景虚化: 房子和天空先单独拍一层, 模糊后垫在前景 (狗、火炉、雪地) 下面, 像大光圈镜头
const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; const bgx = bgc.getContext('2d');

// ---- 角色和道具: 都放进同一个院子, 每帧先藏起来再摆
const P = {}; const add = (k, o) => { P[k] = o; sc.add(o); return o; };
const hero = CAST.hero(), corgi = CAST.corgi(); add('hero', hero.root); add('corgi', corgi.root);
add('stove', brazier()); add('kettle', kettle()); add('tongs', tongs()); add('table', table()); add('plate', plate()); add('basket', basket());
for (let i = 0; i < 7; i++) add('po' + i, potato()); for (let i = 0; i < 4; i++) add('half' + i, half(i % 2 ? 1 : -1)); add('mugA', mug()); add('mugB', mug());
const M = PLAID(); add('cloak', cloak(M)); const HD = hood(M); add('hood', HD); P.bench = Y.bench; P.mat = sc.userData.mat;
add('stream', mesh(new THREE.CylinderGeometry(0.017, 0.013, 1, 12), std('#fffaf0', { emissive: '#fff3dc', emissiveIntensity: 0.25 })));
{ const f = group(); for (let i = 0; i < 3; i++) { const q = mesh(new THREE.CapsuleGeometry(0.012, 0.13, 4, 8), glow('#ffffff', 0.9)); q.rotation.z = i * Math.PI / 3; f.add(q); for (const k of [-1, 1]) for (const j of [-1, 1]) { const b = mesh(new THREE.CapsuleGeometry(0.009, 0.035, 4, 8), glow('#ffffff', 0.9)); const a = i * Math.PI / 3; b.position.set(-Math.sin(a) * 0.05 * k, Math.cos(a) * 0.05 * k, 0); b.rotation.z = a + j * 0.9; b.translateY(k * 0.018); f.add(b); } } add('flake', f); }
const smokeTex = glowTex, sm = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#fffaf4', transparent: true, opacity: 0, depthWrite: false })); sc.add(s); return s; });
const sp = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb04a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(s); return s; });
let si = 0;
const puff = (x, y, z, s, o) => { if (si >= sm.length || o <= 0) return; const q = sm[si++]; q.visible = true; q.position.set(x, y, z); q.scale.setScalar(s); q.material.opacity = o; };
// 一缕一缕往上飘的热气; dx = 被吹歪的量
function steam(t, x, y, z, { n = 6, h = 0.8, s = 0.28, o = 0.3, dx = 0, r = 0.08, sd = 0, v = 0.45 } = {}) { for (let i = 0; i < n; i++) { const c = t * v + i / n + sd, u = c - Math.floor(c), id = Math.floor(c) * 7 + i * 3; puff(x + r * Math.sin(id * 2.4) + 0.09 * Math.sin(u * 5 + id) + dx * u, y + h * u * (1 - 0.35 * Math.min(1, Math.abs(dx))), z + r * Math.cos(id * 1.7), s * (0.45 + 1.0 * u), o * Math.sin(Math.PI * Math.pow(u, 0.7))); } }
// 嘴边呼出的白气
function breath(p, t, per = 2.3, ph = 0, k = 1) { const u = ((t + ph) % per) / 1.3; if (u > 1) return; p.root.updateMatrixWorld(true); const a = p.muz.localToWorld(V(0, -0.05, 0.3)), b = p.muz.localToWorld(V(0.08, 0.02, 0.95)); for (let i = 0; i < 3; i++) { const q = clamp(u * 1.2 - i * 0.1); if (q > 0) puff(lerp(a.x, b.x, q), lerp(a.y, b.y, q) + 0.12 * q * q, lerp(a.z, b.z, q), 0.14 + 0.36 * q, 0.3 * k * Math.sin(Math.PI * Math.min(1, q))); } }
const sparks = (t, x, z) => sp.forEach((s, i) => { const u = (t * (0.5 + (i % 5) * 0.08) + i * 0.377) % 1; s.visible = i % 2 === 0 || Math.sin(t * 3 + i) > 0; s.position.set(x + Math.sin(i * 2.3) * 0.32 + 0.12 * Math.sin(u * 8 + i), 0.72 + 1.05 * u, z + Math.cos(i * 3.1) * 0.32); s.scale.setScalar(0.055 * (1 - u * 0.6)); s.material.opacity = (1 - u) * 0.95; });
const put = (k, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => { const o = P[k]; o.visible = true; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz); return o; };
const dog = (p, x, y, z, s, ry) => { p.root.visible = true; p.root.position.set(x, y, z); p.root.scale.setScalar(s); p.root.rotation.set(0, ry, 0); reset(p); };
function stove(t, x, z, ry = 0) { put('stove', x, 0, z, 1, 0, ry, 0); P.stove.userData.tick(t); Y.fire.position.set(x, 1.1, z + 0.15); Y.fire.intensity = 1.5 * P.stove.userData.f; sparks(t, x, z); steam(t, x, 0.95, z, { dx: -0.25, n: 7, h: 1.25, s: 0.4, o: 0.1, r: 0.25 }); }
const at = (p, x, y, z) => { p.root.updateMatrixWorld(true); return p.muz.localToWorld(V(x, y, z)); }, mixv = (a, b, k) => a.clone().lerp(b, k), G = 0.875;
const pulse = (x, a, b, c, d) => seg(x, a, b) * (1 - seg(x, c, d));
const GR = [[-0.24, -0.12, 0.5], [0.2, -0.2, -0.4], [0.05, 0.2, 0.1]];   // 三个红薯在网上的位置和朝向

// ------------------------------------------------------------------ 7 个镜头; 返回机位 a -> b, 看向 c -> c2
const S = {
  grill(t, lt) {   // 1. 一个个摆上红薯, 柯基趴在草垫上盯着
    const bx = 0.35, bz = 0.35; stove(t, bx, bz, -0.25); put('mat', 0.95, 0.2, -2.3); put('kettle', 1.35, 0.02, 0.75, 0.95, 0, -0.5, 0); put('basket', -0.8, 0.02, 1.15, 0.92);
    dog(hero, -1.0, 0, 0.0, 1.0, 0.95); const cyc = [[-1.6, 0.05], [0.0, 1.3], [1.35, 2.65]]; let tw = 0, carry = null, look = 0;
    cyc.forEach(([a, b], i) => { const w = put('po' + i, 0, 0, 0, 1, 0, GR[i][2], 0), u = (lt - a) / (b - a), B = V(-0.8, 0.38, 1.15), T = V(bx + GR[i][0], G, bz + GR[i][1]); if (u <= 0.32) w.position.copy(B).add(V((i - 1) * 0.16, -0.08, 0.03 * i)); else if (u >= 0.95) w.position.copy(T); else { const k = smooth((u - 0.32) / 0.63); w.position.copy(mixv(B, T, k)); w.position.y += 0.42 * Math.sin(Math.PI * k); carry = w.position; } if (u > 0 && u < 1) { tw = -1.0 * (u < 0.32 ? smooth(u / 0.25) : 1 - smooth((u - 0.32) / 0.5)); look = u < 0.4 ? 1 : 0.3; if (!carry) carry = mixv(T, B, smooth(u / 0.28)).add(V(0, 0.18 * (1 - smooth(u / 0.28)), 0)); } });
    [[-0.12, 0], [0.15, 0.05]].forEach(([x, z], i) => put('po' + (3 + i), -0.8 + x, 0.24, 1.15 + z, 0.95, 0, 0.5 + i, 0));
    hero.update(t, { twist: tw, pitch: 0.26 + 0.1 * look, yaw: 0.1, wag: 0.7, mouth: 0.12, tilt: 0.05 * Math.sin(t * 2), lean: 0.02 * Math.sin(t * 3) }); if (carry) [0, 1].forEach(i => aim(hero, i, carry.clone().add(V(i ? 0.1 : -0.1, 0, 0.02)), 2.0)); else [0, 1].forEach(i => aim(hero, i, V(bx - 0.45 + 0.15 * i, 0.9, bz + 0.3 - 0.3 * i), 1.8));
    dog(corgi, 0.98, 0.25, -2.55, 0.92, -0.12); corgi.update(t, { wag: 0.5, yaw: -0.18 + 0.06 * Math.sin(t * 1.6), pitch: 0.05, tilt: 0.07 * Math.sin(t * 1.3), perk: 0.5, wide: 1, eyes: 'open' }); flop(corgi, 1);
    breath(hero, t, 2.4, 1.2); breath(corgi, t, 2.9, 0.4); return { a: [0.35, 2.75, 11.6], b: [0.25, 2.45, 9.6], c: [0.05, 1.75, -0.4], c2: [0.02, 1.6, -0.3] };
  },
  turn(t, lt) {   // 2. 用木夹子翻面, 黑鼻子从画面下方伸进来
    stove(t, 0, 0, 0); dog(hero, -0.22, 0.05, -1.5, 1.08, 0.08); const which = lt < 2.05 ? 0 : 2, u = which ? lt - 2.05 : lt, k = smooth((u - 0.55) / 0.8), ap = smooth((u - 0.05) / 0.35) * (1 - smooth((u - 1.5) / 0.35)), up = pulse(u, 0.45, 0.8, 1.1, 1.4);
    GR.forEach(([x, z, ry], i) => { const o = put('po' + i, x, G, z, 1.08, 0, ry, 0); if (i === which) { o.rotation.x = Math.PI * k; o.position.y += 0.17 * up; } else if (i === 0 && which === 2) o.rotation.x = Math.PI; });
    const [px, pz] = GR[which], tip = V(px, G + 0.17 * up + lerp(0.28, 0.02, ap), pz - 0.02), hd = V(0.7, 1.1 + 0.08 * up, 0.15), T = P.tongs; T.visible = true; T.position.copy(hd); T.lookAt(tip); T.scale.set(1, 1, hd.distanceTo(tip) / 0.95); T.rotateZ(k * 0.5 * Math.sin(Math.PI * k)); for (const s of [-1, 1]) T.getObjectByName('a' + s).rotation.y = s * lerp(0.16, 0.09, ap), T.getObjectByName('a' + s).position.x = s * 0.045;
    const nz = smooth((lt - 0.9) / 1.7), notice = smooth((lt - 3.0) / 0.35); hero.update(t, { pitch: 0.3 - 0.06 * notice, yaw: lerp(px * 0.5, 0.42, notice), tilt: 0.06 * Math.sin(t * 1.7) + 0.1 * notice, wag: 0.4, mouth: lt > 3.0 ? 0.25 : 0.06, browUp: notice }); hero.root.updateMatrixWorld(true); aim(hero, 1, hd.clone().add(V(0.08, -0.05, 0.0)), 2.6); aim(hero, 0, V(-0.66, 0.74, -0.35), 1.8);
    const sn = Math.sin(t * 17) * 0.018 * nz; dog(corgi, lerp(1.25, 0.98, nz), lerp(-1.75, -0.8, nz) + sn, 1.05, 0.88, -1.2); corgi.update(t, { pitch: -0.42 + sn * 2, yaw: -0.05, wag: 0.6, earBack: 0.1 }); corgi.nose.scale.set(0.082 * (1 + 3 * sn), 0.06 * (1 - 2 * sn), 0.055); if (nz > 0.7) { const n = at(corgi, 0, 0.1, 0.34); puff(n.x - 0.05, n.y + 0.05, n.z, 0.16 + 0.05 * Math.sin(t * 17), 0.16); }
    breath(hero, t, 2.6, 0.3, 0.7); return { a: [0.12, 2.5, 6.1], b: [0.12, 2.5, 6.1], c: [0.08, 1.5, -0.3], blur: 10 };
  },
  steal(t, lt) {   // 3. 够不着 -> 被按下去 -> 摇头 -> 趴下生闷气
    stove(t, 0, 0.15, 0); GR.forEach(([x, z, ry], i) => put('po' + i, x, G, z + 0.15, 1.05, Math.PI, ry, 0)); put('kettle', -0.2, 0.02, 1.2, 0.95, 0, 0.5, 0);
    const reach = smooth((lt - 0.15) / 0.45), press = smooth((lt - 1.12) / 0.5), rel = smooth((lt - 2.45) / 0.35), sulk = smooth((lt - 2.55) / 0.6), try_ = reach * (1 - press), grab = 0.5 + 0.5 * Math.sin(lt * 15);
    dog(corgi, 1.08, 0, 0.3, 0.9, -0.62); corgi.update(t, { squash: -0.09 * try_, hop: 0.05 * try_ * grab, lean: 0.12 * try_, pitch: lerp(-0.12, 0.12, press) + 0.02 * sulk, yaw: lerp(-0.3, 0.25, sulk), wag: lerp(0.8, 0.05, press), mouth: 0.28 * try_, wide: 1, eyes: sulk > 0.6 ? 'half' : 'open', browUp: 1, tilt: 0.1 * sulk, earBack: 0 }); flop(corgi, sulk);
    const drop = 1.35 * smooth((lt - 1.5) / 0.6); corgi.head.children.forEach(() => {}); EARS(corgi, drop);
    const far = V(0.5 - 0.06 * grab, 0.98 + 0.06 * grab, 0.82), low = V(0.48, 0.52, 1.0), pc = mixv(far, low, press); if (sulk < 0.05) aim(corgi, 0, mixv(V(0.85, 0.25, 0.8), pc, reach), 2.0);
    const shake = pulse(lt, 1.65, 1.85, 2.9, 3.15) * Math.sin((lt - 1.65) * 8.2) * 0.34; dog(hero, -0.92, 0, 0.05, 1.0, 0.55); hero.update(t, { yaw: 0.22 + shake, pitch: 0.1, tilt: 0.05 * Math.sin(t * 1.5), wag: 0.35, eyes: lt > 1.7 && lt < 2.9 ? 'shut' : lt > 3.1 ? 'happy' : 'open', mouth: lt > 3.1 ? 0.2 : 0, lean: -0.1 * press * (1 - rel) });
    const top = pawAt(corgi, 0).add(V(-0.14, 0.1, 0.1)), k = smooth((lt - 0.95) / 0.3) * (1 - rel); if (k > 0) aim(hero, 1, mixv(V(-0.7, 0.35, 0.6), top, k).add(V(0, -0.12 * Math.sin(Math.PI * k) * (1 - press), 0)), 3.4);
    if (lt > 3.15) { const u = (lt - 3.15) / 0.8, n = at(corgi, 0, -0.08, 0.32); for (let i = 0; i < 4; i++) puff(n.x - 0.4 * u * (1 - i * 0.2), n.y + 0.05 * u, n.z + 0.5 * u * (1 - i * 0.2), 0.14 + 0.45 * u, 0.45 * Math.sin(Math.PI * clamp(u))); } breath(hero, t, 2.5, 0.8);
    return { a: [0.08, 2.5, 10.6], b: [0.08, 2.5, 10.6], c: [0.06, 1.62, 0] };
  },
  pour(t, lt) {   // 4. 倒羊奶 -> 摇到红薯 -> 掰开
    stove(t, -2.0, -1.6); put('table', 0, 0, 0.3, 1.15).scale.set(1.15, 1.15, 0.72); const ty = 0.69, mx = [-0.62, -0.18], mz = 0.66, fl = [seg(lt, 0.22, 0.85), seg(lt, 1.12, 1.75)]; ['mugA', 'mugB'].forEach((k, i) => { const m = put(k, mx[i], ty, mz, 1.05, 0, i ? 0.12 : -0.25, 0); m.userData.fill(fl[i]); if (fl[i] > 0.1) steam(t, mx[i], ty + 0.36, mz, { n: 5, h: 0.6, s: 0.2, o: 0.32 * fl[i], sd: i * 0.4, r: 0.05 }); });
    const pan = smooth((lt - 1.75) / 0.75), pr = pulse(lt, 0.02, 0.22, 0.8, 0.95) + pulse(lt, 0.98, 1.13, 1.7, 1.85), tx = lerp(mx[0], mx[1], smooth((lt - 0.82) / 0.28)), tz = 0.42 * pr, br = smooth((lt - 2.55) / 0.55);
    dog(hero, lerp(-0.25, 0.62, pan), 0.02, -0.98, 1.0, 0.05); hero.update(t, { pitch: 0.42, yaw: lerp(-0.18, 0.06, pan), tilt: 0.04 * Math.sin(t * 2), wag: 0.4, mouth: br * 0.2, eyes: lt > 3.2 ? 'happy' : 'open' });
    if (pan < 0.5) { const K = put('kettle', 0, 0, 0, 0.9, 0, 0, tz), tip = V(-0.48, 0.41, 0).multiplyScalar(0.9).applyAxisAngle(V(0, 0, 1), tz), lift = 0.5 * smooth((lt - 1.85) / 0.5), G0 = V(tx - 0.01, ty + 0.62 + lift, mz - 0.02); K.position.copy(G0).sub(tip); [0, 1].forEach(i => aim(hero, i, K.position.clone().add(V(i ? 0.38 : 0.3, i ? 0.22 : 0.02, i ? 0.04 : 0.0)), 2.4)); const a = pr > 0.75, y0 = G0.y - 0.045, y1 = ty + lerp(0.08, 0.29, fl[lt < 0.98 ? 0 : 1]); if (a) { const s = P.stream; s.visible = true; s.position.set(tx, (y0 + y1) / 2, mz - 0.02); s.scale.set(1 + 0.12 * Math.sin(t * 40), y0 - y1, 1); s.rotation.set(0, 0, 0); } }
    put('plate', 0.72, ty, 0.45, 1.05); const gap = 0.02 + 0.2 * br, y = ty + 0.2 + 0.1 * smooth((lt - 1.9) / 0.5), A = 0.75 * br; put('half0', 0.72 - gap, y, 0.5, 1.3, 0, -A, 0.1 * br); put('half1', 0.72 + gap, y, 0.5, 1.3, 0, A, -0.1 * br); if (pan >= 0.5) { aim(hero, 0, V(0.72 - gap - 0.33, y - 0.02, 0.36), 2.4); aim(hero, 1, V(0.72 + gap + 0.33, y - 0.02, 0.36), 2.4); }
    if (br > 0.05) { steam(t, 0.72, y + 0.05, 0.55, { n: 9, h: 0.85, s: 0.32, o: 0.42 * br, r: 0.12, v: 0.7 }); const u = (lt - 2.65) / 0.7; if (u > 0 && u < 1) for (let i = 0; i < 6; i++) puff(0.72 + Math.cos(i * 1.05) * 0.5 * u, y + 0.1 + 0.4 * u + 0.1 * Math.sin(i), 0.55, 0.3 + 0.4 * u, 0.4 * (1 - u)); }
    const x = lerp(-0.36, 0.7, pan); return { a: [x + 0.1, 2.1, 5.3], b: [x + 0.02, 2.05, 5.0], c: [x, 1.2, 0.2], blur: 12 };
  },
  blow(t, lt) {   // 5. 吹凉, 推过去, 尾巴螺旋桨
    stove(t, -2.3, -1.5); put('table', 0, 0, 0.75, 1).scale.set(1.35, 0.8, 0.62); const ty = 0.48, push = smooth((lt - 1.55) / 0.55), b = pulse(lt, 0.3, 0.55, 1.15, 1.35), X = lerp(-0.28, 0.42, push), Z = 0.92; const A = put('mugA', X, ty, Z, 1.15, 0, 0.2 - 0.4 * push, 0), B = put('mugB', -1.0, ty, 1.05, 1.15, 0, -0.4, 0); A.userData.fill(1); B.userData.fill(1);
    steam(t, X, ty + 0.4, Z, { n: 8, h: 0.75, s: 0.26, o: lerp(0.42, 0.14, smooth((lt - 1.1) / 0.4)), dx: 0.95 * b, r: 0.05, v: 0.6 }); steam(t, -1.0, ty + 0.4, 1.05, { n: 5, h: 0.6, s: 0.22, o: 0.3, sd: 0.3 });
    dog(hero, -0.86, 0, -0.1, 0.97, 0.5); hero.update(t, { pitch: 0.34 + 0.12 * b + 0.12 * pulse(lt, 1.35, 1.55, 2.0, 2.3), yaw: 0.12, lean: -0.1 * push * (1 - seg(lt, 2.2, 2.5)), round: 1 * b, mouth: Math.max(0.5 * b, lt > 2.35 ? 0.25 : 0), eyes: lt > 2.35 ? 'happy' : b > 0.3 ? 'shut' : 'open', wag: 0.5, tilt: -0.05 }); aim(hero, 0, V(-0.98, ty + 0.05, 0.62), 1.7); aim(hero, 1, V(lerp(X - 0.4, -0.45, smooth((lt - 2.2) / 0.3)), ty + 0.12, Z - 0.12), 2.4);
    if (b > 0.1) { const m = at(hero, 0, -0.08, 0.3); for (let i = 0; i < 5; i++) { const u = (lt * 1.9 + i / 5) % 1; puff(lerp(m.x, X + 0.4, u), lerp(m.y, ty + 0.5, u) + 0.04 * Math.sin(u * 9 + i), lerp(m.z, Z, u), 0.09 + 0.25 * u, 0.3 * b * Math.sin(Math.PI * u)); } }
    const joy = smooth((lt - 1.9) / 0.3); dog(corgi, 0.76, 0, -0.1, 0.88, -0.42); corgi.update(t, { pitch: 0.16 - 0.1 * joy, yaw: -0.12, tilt: 0.1 * Math.sin(t * 2.2), wag: 0, hop: 0.07 * joy * Math.abs(Math.sin(t * 9)), mouth: 0.15 + 0.4 * joy, wide: 1, browUp: 1, perk: 1, eyes: joy > 0.5 && lt < 2.7 ? 'star' : 'open' }); const w = t * lerp(16, 27, joy); corgi.tail.rotation.set(0.45 * Math.cos(w), 0.2, -0.85 + 0.45 * Math.sin(w)); corgi.tail.position.set(0.5, 0.36, -0.2); if (joy > 0.3) [0, 1].forEach(i => aim(corgi, i, V(X + (i ? 0.33 : -0.24), ty + 0.14, Z - 0.06), 1.7)); else [0, 1].forEach(i => aim(corgi, i, V(0.62 + i * 0.36, ty + 0.05, 0.6), 1.7));
    return { a: [0.02, 2.2, 10.0], b: [0.02, 2.2, 10.0], c: [0.02, 1.55, 0] };
  },
  sip(t, lt) { duo(t, lt, 0); stove(t, -0.1, 1.35, 0); P.stove.position.y = -0.0; return { a: [0.0, 2.35, 8.6], b: [0.05, 2.75, 11.6], c: [0, 1.95, -1.9], c2: [0, 1.95, -1.9], blur: 3 }; },
  sneeze(t, lt) { duo(t, lt, 1); stove(t, -0.1, 1.35, 0); return { a: [0.05, 2.7, 11.6], b: [0.05, 2.7, 11.6], c: [0, 1.95, -1.9], blur: 3 }; },
};
const EARB = new Map(); function EARS(p, d) { p.head.children.forEach(o => { if (o.isGroup && Math.abs(o.position.x) > 0.35 && o.position.y > 0.3 && o.children.length === 2 && o.rotation.y !== 0) { o.rotation.z += -Math.sign(o.position.x) * d; } }); }
// 屋檐下: 一条红格子毯子裹着两只狗
function duo(t, lt, sn) {
  const bz = -2.0, by = 0.57; put('bench', 0, 0, bz); put('cloak', 0, by, bz); const br = 0.02 * Math.sin(t * 1.9), HX = -0.72, CX = 0.72;
  dog(hero, HX, by, bz + 0.05, 0.92, 0.12); dog(corgi, CX, by, bz + 0.05, 0.86, -0.12);
  put('plate', 0.02, by, bz + 0.72, 0.62); put('half0', -0.09, by + 0.12, bz + 0.72, 0.85, -0.5, -1.0, 0); put('half1', 0.1, by + 0.12, bz + 0.76, 0.85, -0.5, 1.0, 0); steam(t, 0, by + 0.2, bz + 0.75, { n: 3, h: 0.35, s: 0.14, o: 0.12 });
  const hold = (p, k, up, x, s) => { const m = put(k, x, by + 0.5 + 0.17 * up, bz + 0.05 + 0.83 * s, 0.95, -0.42 * up, 0, 0); m.userData.fill(0.85); if (up < 0.9) steam(t, x, m.position.y + 0.34, m.position.z, { n: 4, h: 0.45, s: 0.16, o: 0.26, sd: x, r: 0.04 }); [0, 1].forEach(i => aim(p, i, m.position.clone().add(V((i ? 1 : -1) * 0.17, 0.16, -0.03)), 1.7)); };
  if (!sn) {
    const u1 = pulse(lt, 0.0, 0.35, 1.4, 1.8) + pulse(lt, 2.4, 2.8, 3.5, 3.9), u2 = pulse(lt, 0.2, 0.55, 1.15, 1.5) + pulse(lt, 1.9, 2.25, 3.0, 3.4); const lk = lt > 1.4 && lt < 2.0 ? 0.3 : 0;
    hero.update(t, { pitch: 0.06 + 0.12 * u1, tilt: 0.06 + 0.05 * Math.sin(t * 1.4), yaw: 0.06, lean: 0.03 + br, eyes: 'happy', wag: 0.2, mouth: 0.1 * (1 - u1) }); corgi.update(t, { pitch: 0.04 + 0.14 * u2, tilt: -0.02 + 0.06 * Math.sin(t * 1.4 + 0.6), lean: 0.05 + br, eyes: 'happy', wag: 0.2, mouth: lk, hop: 0.012 * u2 * Math.sin(t * 20) }); hold(hero, 'mugA', u1, HX + 0.1, 0.92); hold(corgi, 'mugB', u2, CX - 0.1, 0.86); if (u1 < 0.2) breath(hero, lt, 9, -1.7); breath(corgi, lt, 9, -3.2);
    return;
  }
  // 雪花 1.05s 落到鼻尖, 1.75s 喷嚏, 2.35s 盖毯子
  const inh = pulse(lt, 1.35, 1.72, 1.74, 1.82), sz = lt > 1.76 ? Math.exp(-(lt - 1.76) * 5.5) : 0, cov = smooth((lt - 2.3) / 0.55), look = smooth((lt - 1.95) / 0.3) * (1 - smooth((lt - 3.2) / 0.4));
  corgi.update(t, { pitch: -0.12 - 0.16 * inh + 0.5 * sz, yaw: -0.05 + 0.1 * Math.sin(t * 1.1) * (1 - inh), tilt: 0.05 * Math.sin(t * 1.4) + 0.06 * cov * Math.sin(t * 5), eyes: lt > 1.4 && lt < 2.15 ? 'shut' : 'open', wide: 1, mouth: 0.35 * inh + 0.7 * sz, round: 1, squash: 0.12 * sz - 0.05 * inh, hop: 0.03 * sz, wag: 0.2 }); hold(corgi, 'mugB', 0, CX - 0.1, 0.86);
  hero.update(t, { yaw: 0.05 + 0.42 * look, pitch: 0.05, tilt: 0.05 + 0.04 * Math.sin(t * 1.4) + 0.07 * cov, lean: 0.03 - 0.05 * look, eyes: lt > 2.9 ? 'happy' : 'open', mouth: lt > 2.5 ? 0.28 : 0.05, browUp: look, wag: 0.3 }); hold(hero, 'mugA', 0, HX + 0.1, 0.92);
  const n = at(corgi, 0, 0.1, 0.3); if (lt < 1.78) { const k = clamp(lt / 1.05), q = 1 - k; put('flake', n.x + 0.42 * Math.sin(q * 5.5) * q + 0.1 * q, n.y + 1.75 * q, n.z + 0.05 + 0.25 * q, 1.35 - 0.35 * k, 0, 0, t * 1.2 * q); } else if (lt < 2.6) { const u = (lt - 1.78) / 0.82, m = at(corgi, 0, -0.1, 0.32); put('flake', n.x - 0.5 * u, n.y + 0.5 * u - 0.6 * u * u, n.z + 1.0 * u, 1 - u, 0, 0, u * 9); for (let i = 0; i < 9; i++) { const a = i * 0.7; puff(m.x + Math.cos(a) * 0.35 * u, m.y - 0.1 * u + Math.sin(a) * 0.25 * u, m.z + 0.95 * u * (0.5 + 0.06 * i), 0.16 + 0.42 * u, 0.55 * (1 - u)); } }
  if (cov > 0) { corgi.root.updateMatrixWorld(true); corgi.head.add(HD); HD.visible = true; HD.position.set(0, 0.0, 0.03); HD.scale.setScalar(1); HD.rotation.set(0, 0, 0); HD.updateMatrixWorld(true); const w = corgi.head.getWorldPosition(V()), y = w.y + lerp(-0.85, 1.05, cov) * 0.86; HD.userData.plane.set(V(0.18, -1, -0.2).normalize(), 0); HD.userData.plane.setFromNormalAndCoplanarPoint(V(0.18, -1, -0.2).normalize(), V(w.x, y, w.z)); if (cov < 0.98 || lt < 3.05) { const e = V(w.x - 0.62, lerp(1.05, w.y + 0.52, cov), w.z + 0.42); aim(hero, 1, mixv(pawAt(hero, 1), e, Math.min(1, cov * 3) * (1 - smooth((lt - 2.95) / 0.3))), 2.6); } corgi.muz.visible = cov < 0.7; } else corgi.muz.visible = true;
  breath(hero, t, 2.4, 0.9);
}

// ------------------------------------------------------------------ 字幕 (画面中上部)
const ms = (s, z) => { ctx.font = F(z); return ctx.measureText(s).width; };
function txt(s, x, y, z, f, st, sw, al = 'center') { ctx.font = F(z); ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (st) { ctx.strokeStyle = st; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } if (f) { ctx.fillStyle = f; ctx.fillText(s, x, y); } }
function caption(t) {
  const c = TL.caps.find(c => t >= c[0] && t < c[1]); if (!c) return; const a = t - c[0], ps = c[2].split('*'), s = ps.join(''), z = 100, w = ms(s, z), k = c[0] === 0 ? 1 : 0.8 + 0.2 * back(clamp(a / 0.3)); ctx.save(); ctx.translate(W / 2, 345 + 4 * Math.sin(t * 2.2)); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, (c[0] === 0 ? 1 : a / 0.12), c[1] >= TL.dur ? 1 : (c[1] - t) / 0.15);
  txt(s, -w / 2, 0, z, null, INK, 26, 'left'); let x = -w / 2; ps.forEach((p, i) => { txt(p, x, 0, z, i % 2 ? '#ff9f7a' : '#ffe14a', null, 0, 'left'); x += ms(p, z); }); txt(c[3], 0, 96, 40, '#ffffff', INK, 11); ctx.restore(); ctx.globalAlpha = 1;
}
function frame(t, i, lt, r0) {
  for (const k in P) P[k].visible = false; sm.forEach(s => { s.visible = false; }); sp.forEach(s => { s.visible = false; }); si = 0; corgi.muz.visible = true; SNOW.px = H; const s = SH[i], d = s.t1 - s.t0; Y.tick(t); Y.fall.visible = s.n === 'sneeze'; sc.userData.spk.forEach(o => { o.visible = s.n !== 'pour' && s.n !== 'turn'; }); const r = S[s.n](t, lt, d), q = r0 ?? r, k = smooth(clamp(lt / d)) * 0.5 + 0.5 * clamp(lt / d), po = V(...q.a).lerp(V(...q.b), k), tg = V(...q.c).lerp(V(...(q.c2 ?? q.c)), k);
  if (i && !r0) po.lerp(tg, -0.045 * (1 - back(clamp(lt / 0.45)))); const am = po.distanceTo(tg) * 0.0022; po.x += am * Math.sin(t * 0.8 + i); po.y += am * 0.7 * Math.sin(t * 1.1 + i * 2); cam.position.copy(po); cam.lookAt(tg); cam.updateMatrixWorld(); 
  const vis = sc.children.map(o => o.visible), L = o => o.isLight || o === Y.house; sc.children.forEach(o => { if (!L(o)) o.visible = false; }); Y.house.visible = true; sc.background = SKY; comp.render(); bgx.drawImage(R.domElement, 0, 0); sc.children.forEach((o, i) => { o.visible = vis[i]; }); Y.house.visible = false; sc.background = null; comp.render();
  const bl = q.blur ?? 6; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = `blur(${bl}px)`; ctx.drawImage(bgc, -14, -25, W + 28, H + 50); ctx.filter = 'none'; ctx.drawImage(R.domElement, 0, 0); const v = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.34, W / 2, H * 0.52, H * 0.68); v.addColorStop(0, 'rgba(40,20,30,0)'); v.addColorStop(1, 'rgba(40,20,30,.26)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
window.renderAt = t => { let i = SH.length - 1; while (i > 0 && t < SH[i].t0 - 1e-6) i--; frame(t, i, t - SH[i].t0); caption(t); return out.toDataURL('image/jpeg', 0.95); };
// 封面: 标题 + 两张脸都在中间 1080x810 里 (3:4 和 4:3 裁切都完整)
const cover = () => { frame(7.55, 2, 0.55, { a: [0, 2.6, 13.6], b: [0, 2.6, 13.6], c: [0, 2.0, 0] }); [['给馋嘴弟弟', 130, 650, '#ffffff'], ['烤了一炉红薯', 130, 800, '#ffe14a']].forEach(([s, z, y, c]) => { txt(s, W / 2, y, z, '#fff', '#fff', 50); txt(s, W / 2, y, z, c, INK, 30); }); };
window.renderCover = () => { cover(); return out.toDataURL('image/jpeg', 0.95); };
window.renderCoverV = () => { cover(); const c = document.createElement('canvas'); c.width = 1080; c.height = 1440; c.getContext('2d').drawImage(out, 0, -240); return c.toDataURL('image/jpeg', 0.95); };
window.READY = true;
