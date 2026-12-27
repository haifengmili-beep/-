// 竖屏 3D《狗狗会吃醋吗？》 — 方块狗 + three.js + 2D 花字/字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { renderer, scene, camera, render, hemi, sun, sky, setSky } from './stage.js';
import { clamp, smooth, lerp, back, std, mesh, heartTex, makeSparkles } from './lib.js';
import { DOGS, makeBlockDog } from './blockdog.js';
import { makeGirl } from './people.js';
import { makeRoom, makeMeadow, makeLab } from './room.js';
import { makeBed, makePumpkin, makeBook, makeCar, makeBall, makeTreat, makeClip, makeFence, makeBowl, makeLemon } from './props.js';

const W = 1080, H = 1920, FONT = '"Noto Sans SC"', TL = await (await fetch('/timeline.json')).json();
const EXTRA = '狗狗会吃醋吗科学家用假狗测了一下一摸别的狗这是动画演绎仅供科普参考年只的测试玩具南瓜桶立体书推主人碰咬了过去闻屁股没测出来意大利匈牙利换成真看不见也使劲拉可能有简单跟人一样还好说作息变单独陪它安静就奖励低吼龇牙先分开关注我起读懂新西兰看嘛？！～…“”·，%/0123456789×不理对照各';
for (const s of [EXTRA + TL.caps.map(c => c[2]).join('')]) await document.fonts.load(`900 80px ${FONT}`, s);
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.11 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#4b2550', Y = '#ffe14a', PK = '#ff6f9f', out = document.getElementById('out'), ctx = out.getContext('2d'), V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b) => smooth((t - a) / (b - a));

// ---------------- 场景和演员
const room = makeRoom(), meadow = makeMeadow(), lab = makeLab(); scene.add(room.g, meadow.g, lab.g);
const dog = makeBlockDog('doubao'), pal = makeBlockDog('naigai'), toy = makeBlockDog('toy'), plastic = makeBlockDog('plastic'), extra = ['buding', 'mashu', 'lanmei', 'keke'].map(makeBlockDog), girl = makeGirl(), sci = makeGirl('sci');
const P = { pumpkin: makePumpkin(), book: makeBook(), car: makeCar(), ball: makeBall(), treat: makeTreat(), clip: makeClip(), fence: makeFence(), bowl: makeBowl(), bed2: makeBed('#8fc0ea', '#e6f2ff'), bed1: makeBed('#f0a0ae', '#ffeaee'), lemon: makeLemon() };
const actors = [dog, pal, toy, plastic, ...extra, girl, sci].map(a => a.root); scene.add(...actors, ...Object.values(P));
const leash = new THREE.Mesh(new THREE.BufferGeometry(), std('#f0444f')); leash.frustumCulled = false; leash.castShadow = true; scene.add(leash);
const sparkle = makeSparkles(70, [12, 7, 8], '#fff4fa', 0.55, 7, 0.12), petals = makeSparkles(36, [12, 7, 8], '#ffd0dc', 0.8, 11, -0.3); scene.add(sparkle, petals);
const hearts = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
const put = (o, x, y, z, s = 1, ry = 0) => { o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
function rope(a, b, sag = 0.25) { const m = a.clone().lerp(b, 0.5); m.y -= sag; leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 24, 0.028, 8); leash.visible = true; }
function heartsAt(p, t, n = 6, sp = 0.7) { if (t < 0) return; hearts.slice(0, n).forEach((h, i) => { const u = (t * 0.42 + i / n) % 1; if (t * 0.42 + i / n < (i / n > 0.01 ? 0.35 : 0)) return; h.visible = true; h.position.set(p.x + sp * Math.sin(i * 2.4 + t * 0.8), p.y + u * 1.3, p.z + 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.001); }); }
const world = n => { room.g.visible = n === 'room'; meadow.g.visible = n === 'meadow'; lab.g.visible = n === 'lab'; };
function reset() { actors.forEach(a => { a.visible = false; }); Object.values(P).forEach(o => { o.visible = false; }); leash.visible = false; hearts.forEach(h => { h.visible = false; }); lab.chair.visible = lab.board.visible = false; hemi.intensity = 2.35; hemi.color.set('#ffffff'); sun.intensity = 2.25; sun.color.set('#fff6ea'); sun.position.set(-4, 9, 8); sun.target.position.set(0, 0, 0); setSky('#79b6f0', '#cfe6fb'); }
function living(t, o = {}) { world('room'); room.update(t, o.on ?? 0.25, { mode: o.mode || 'day' }); room.sofa.visible = o.sofa !== false; room.sofa.position.set(o.sx ?? 0, 0, -2.55); room.bed.visible = !!o.bed; room.bed.scale.setScalar(1); if (o.bed) room.bed.position.set(...o.bed); room.lamp.visible = o.lamp !== false; room.lamp.position.set(o.lx ?? 2.15, 0, -2.7); room.win.position.x = o.wx ?? -0.9; room.shelf.visible = false; room.plant.visible = o.plant !== false; room.plant.position.set(o.px ?? -2.2, 0, -2.6); room.pics.position.x = o.picx ?? -0.9; room.pics.visible = !!o.pics; room.rug.position.set(0, 0, 0.3); }

// ---------------- 2D
const ease = x => 1 - (1 - clamp(x)) ** 3;
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); }
function rich(s, x, y, size, max, stroke, sw, base, hl) { const ps = s.split('*'), pl = ps.join(''); ctx.font = `900 ${size}px ${FONT}`; let w = ctx.measureText(pl).width; if (w > max) { size *= max / w; ctx.font = `900 ${size}px ${FONT}`; w = ctx.measureText(pl).width; } let u = x - w / 2; txt(pl, u, y, size, stroke, stroke, sw, 'left'); ps.forEach((p, i) => { txt(p, u, y, size, i % 2 ? hl : base, null, 0, 'left'); u += ctx.measureText(p).width; }); }
// 花字: 画面上方三分之一, 逐行弹出
function title(lines, age, y0 = 300, size = 112) { lines.forEach((s, i) => { const a = age - i * 0.14; if (a < 0) return; const k = back(clamp(a / 0.36)); ctx.save(); ctx.translate(W / 2, y0 + i * size * 1.22 + 3 * Math.sin(age * 2.2 + i)); ctx.scale(k, k); rich(s, 0, 0, size, 930, INK, 30, '#ffffff', Y); ctx.restore(); }); }
function pill(s, x, y, size, bg, fg, age, rot = 0) { if (age < 0) return; const k = back(clamp(age / 0.32)); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.rotate(rot); ctx.scale(k, k); ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.62; ctx.fillStyle = 'rgba(75,37,80,0.22)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 7, w, h, h / 2); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); txt(s, 0, 3, size, fg); ctx.restore(); }
function caption(gt) { const c = CAPS.find(c => gt >= c.t0 && gt < c.t1) || (gt < CAPS[0].t0 ? CAPS[0] : null); if (!c) return; const k = gt < 0.2 ? 1 : 0.86 + 0.14 * back(clamp((gt - c.t0) / 0.2)); ctx.save(); ctx.translate(W / 2, 1448); ctx.scale(k, k); rich(c.zh, 0, 0, 82, 900, '#4d2238', 22, Y, '#ff9ec0'); ctx.restore(); ctx.font = `900 34px ${FONT}`; const w = ctx.measureText(c.en).width; txt(c.en, W / 2, 1528, 34 * Math.min(1, 860 / w), '#ffffff', INK, 9); }
const proj = p => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
let labels = []; const L = f => labels.push(f);
function disc(im, x, y, r, bg, age, s = 1.9, oy = 0) { if (age < 0) return; const k = back(clamp(age / 0.35)); ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 2.6)); ctx.scale(k, k); ctx.fillStyle = 'rgba(75,37,80,0.2)'; ctx.beginPath(); ctx.arc(0, 9, r + 9, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, 7); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip(); ctx.drawImage(im, -r * s / 2, -r * s / 2 + oy * r, r * s, r * s); ctx.restore(); }
function hpath(s) { ctx.beginPath(); ctx.moveTo(0, s * 0.92); ctx.bezierCurveTo(-s * 1.5, -s * 0.05, -s * 0.8, -s * 1.15, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.8, -s * 1.15, s * 1.5, -s * 0.05, 0, s * 0.92); }

// 镜头: 可视宽 w, 地面高度 fy 落在屏幕 py 处
const cam = (x, w, o = {}) => ({ x, w, fy: 0, z: 0, py: 1345, el: 0.11, az: 0, ...o });
const mixc = (a, b, k) => Object.fromEntries(Object.keys(a).map(q => [q, lerp(a[q], b[q], k)]));
function aim(c, lt, gt, i, w = W, h = H) { const p = w / c.w, d = h / p / 2 / Math.tan(Math.PI / 12) * (1 + 0.06 * (lt < 0.5 && i ? 1 - back(clamp(lt / 0.5)) : 0)), ty = c.fy + (c.py * h / H - h / 2) / p, a = 0.004 * d; const t = V(c.x, ty, c.z); camera.position.set(t.x + d * Math.sin(c.az) * Math.cos(c.el) + a * Math.sin(gt * 0.7 + i), t.y + d * Math.sin(c.el) + a * 0.6 * Math.sin(gt * 0.9 + i * 2), t.z + d * Math.cos(c.az) * Math.cos(c.el)); camera.lookAt(t); camera.updateMatrixWorld(); }

// ---------------- 头像小图 (开场前渲好, 透明底)
const pic = {};
function portrait(id, obj, setup, cy, size) { reset(); world(''); sky.visible = sparkle.visible = petals.visible = false; setup(); const bg = renderer.getClearAlpha(); renderer.setSize(420, 420, false); renderer.setClearColor(0, 0); camera.aspect = 1; const d = size / 2 / Math.tan(Math.PI / 12); camera.position.set(0, cy + 0.1, d); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix(); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = c.height = 420; c.getContext('2d').drawImage(renderer.domElement, 0, 0); pic[id] = c; sky.visible = sparkle.visible = petals.visible = true; }
for (const [k, d] of [['doubao', dog], ['naigai', pal], ['toy', toy], ['buding', extra[0]], ['mashu', extra[1]], ['lanmei', extra[2]], ['keke', extra[3]]]) portrait(k, d, () => { d.place(0, -0.4, 0, 1 / (d.D.s || 1)); d.update(1, { look: 0, still: 1 }); }, 1.42, 2.15);
portrait('dogbite', dog, () => { dog.place(0, -0.4, 0.35); dog.update(1, { open: 1, eyes: 'squint', look: 0 }); }, 1.42, 2.15);
portrait('girl', girl, () => { girl.place(0, 0, 0); girl.update(1, { eyes: 'happy' }); }, 2.62, 2.0);
portrait('pumpkin', 0, () => put(P.pumpkin, 0, 0, 0, 1, -0.25), 0.42, 1.2); portrait('book', 0, () => { put(P.book, 0, 0, 0, 1); P.book.rotation.x = 0.5; }, 0.18, 1.35); portrait('lemon', 0, () => put(P.lemon, 0, 0, 0, 1, 0.3), 0, 1.3);
renderer.setSize(W, H, false);
const HEADS = ['doubao', 'naigai', 'buding', 'mashu', 'lanmei', 'keke'];

const petY = (d, t, k = 0.13) => { const p = d.pt('crown'); p.x += k * Math.sin(t * 5); p.y += 0.07 + 0.02 * Math.cos(t * 10); return p; };
// ---------------- 分镜. 返回镜头; lt = 镜头内时间, b(i) = 第 i 句开始, k(i) = 第 i 行字幕开始
function setup(name, lt, dur, gt, sh) {
  reset(); const b = i => sh.beats[i] ?? 99, k = i => sh.caps[i] ?? 99;
  switch (name) {
    case 'rush': case 'paw': {
      const s2 = name === 'paw'; living(gt, { lx: 2.5, sx: 0.1 }); const SY = 0.88;
      const T = s2 ? 9 : lt + 0.3, r = clamp(T / 0.75), j = clamp((T - 0.7) / 0.42), sq = seg(T, 1.0, 1.5);
      pal.place(0.78 + 0.32 * sq, -2.15, -0.2 - 0.1 * sq, 0.78, SY); pal.update(gt, { sit: 1, ph: 1, eyes: T < 1.0 ? 'happy' : 'normal', brow: T > 1 ? 'up' : 0, look: T > 1 ? -0.9 : 0, yaw: T > 1 ? -0.25 : -0.1, tilt: 0.1 * sq, wag: 0.8, wagAmp: 0.4 });
      const nud = s2 ? Math.sin(lt * 5.2) : 0;
      if (T < 1.12) { dog.place(lerp(0.75, 0.2, r), lerp(1.7, -0.9, r) - 1.15 * j, lerp(Math.PI * 1.03, Math.PI, r) - (Math.PI - 0.05) * seg(T, 0.72, 1.15), 0.8, SY * smooth(j * 1.3) + 0.55 * Math.sin(Math.PI * j)); dog.update(gt, { run: 1 - j, wag: 1.8 }); }
      else { dog.place(0.2 - 0.05 * Math.sin(lt * 9) * (s2 ? 0.3 : 1), -2.02, s2 ? -0.12 : 0.05, 0.8, SY); dog.update(gt, { sit: 1, wag: 1.9, wagAmp: 0.8, eyes: s2 ? (lt > b(1) ? 'normal' : 'wet') : 'happy', yaw: s2 ? -0.12 : 0.1 * Math.sin(lt * 9), look: -0.4, lookY: s2 ? -0.8 : 0, pitch: s2 ? -0.1 - 0.07 * nud : -0.05, tilt: s2 ? -0.1 : 0.12 * Math.sin(lt * 9), pawL: s2 ? 0.62 + 0.3 * Math.max(0, Math.sin(lt * 6)) : 0, mouth: 'w', up: s2 ? 0.03 * nud : 0 }); }
      girl.place(-0.78, -2.3, 0.18, 0.95, SY); const pr = petY(pal, gt), dr = dog.pt('crown'); dr.x -= 0.12; dr.y += 0.08; if (T < 1.15) dr.copy(pr); const h = pr.lerp(dr, seg(T, 1.15, 1.7)); girl.update(gt, { pose: 'sit', R: h, L: s2 ? undefined : undefined, yaw: 0.4, pitch: 0.12, tilt: 0.05, eyes: T > 1.0 && T < 2.1 ? 'shock' : 'happy', look: 0.8 });
      if (s2) { L(() => { if (lt < b(1) - 0.05) return; title(['这是*吃醋*？'], lt - b(1), 320, 150); disc(pic.toy, 830, 590, 130, '#ffe3a0', lt - k(3), 2.0); pill('假狗', 830, 760, 48, '#ffffff', INK, lt - k(3) - 0.15); }); return mixc(cam(0.0, 2.7, { fy: SY, z: -2, py: 1300 }), cam(0.14, 1.95, { fy: SY, z: -1.7, py: 1330, el: 0.08 }), seg(lt, 0, 3.6)); }
      L(() => title(['一摸*别的狗*……'], lt + 0.6, 330, 132)); return cam(0.08, 3.25, { fy: SY, z: -2, py: 1290, el: 0.13 });
    }
    case 'test': {
      living(gt, { sofa: true, sx: 0.3 }); const dn = seg(lt, 0.1, 0.9), on = lt > 1.0;
      toy.place(0.0, 0.35, 0.62, 0.92, 0.5 * (1 - dn)); toy.update(gt, { wag: on ? 1 : 0, still: 1, open: on ? 0.5 * Math.max(0, Math.sin(lt * 9)) : 0 });
      dog.place(1.12, 0.15, -0.75, 0.82); dog.update(gt, { sit: 1, yaw: -0.12, tilt: 0.34 * seg(lt, 1.1, 1.5) * (lt < 2.9 ? 1 : lerp(1, -1, seg(lt, 2.9, 3.3))), look: -0.7, eyes: on ? 'wide' : 'normal', brow: 'up', wag: 0.6 });
      sci.place(-1.1, -0.35, 0.55, 0.9); const m = toy.pt('mid'), rel = seg(lt, 1.0, 1.5); m.y -= 0.35; const l = m.clone().add(V(-0.42, 0, 0.1)), r = m.clone().add(V(0.2, 0.25, -0.35)); r.lerp(toy.pt('back').add(V(-0.3, 0.3, 0)), rel); sci.update(gt, { pose: 'kneel', L: rel < 0.99 ? l.lerp(V(-1.1, 0.75, 0.35), rel) : V(-1.1, 0.75, 0.35), R: r, lean: 0.25 - 0.12 * rel, pitch: 0.1, yaw: 0.2, look: 0.7 });
      L(() => { title(['*2014年*', '36只狗的“*吃醋测试*”'], lt - 0.05, 205, 104); const a = lt - k(1) + 0.1; if (a > 0) for (let i = 0; i < 36; i++) { const q = a - i * 0.025; if (q < 0) continue; const s = back(clamp(q / 0.25)), x = 120 + (i % 12) * 76.4, y = 462 + Math.floor(i / 12) * 76 + 4 * Math.sin(gt * 4 + i); ctx.fillStyle = ['#ffe3ec', '#dff0ff', '#fff3c4', '#e9e0ff'][(i + Math.floor(i / 12)) % 4]; ctx.beginPath(); ctx.arc(x, y, 37 * s, 0, 7); ctx.fill(); ctx.drawImage(pic[HEADS[(i * 5 + Math.floor(i / 12)) % 6]], x - 37 * s, y - 39 * s, 74 * s, 74 * s); } });
      return mixc(cam(0.05, 4.05, { z: 0.1 }), cam(0.05, 3.85, { z: 0.1 }), lt / dur);
    }
    case 'p0': case 'p1': case 'p2': {   // 三格分屏里的一格
      living(gt, { sx: 0.2, wx: 0.2, plant: false, lx: 2.6 }); girl.place(-0.62, -0.25, 0.4, 0.92); dog.place(1.5, 0.1, -0.5, 0.86);
      if (name === 'p0') { toy.place(0.4, 0.3, 0.35, 0.95); toy.update(gt, { open: 0.5 * Math.max(0, Math.sin(gt * 9)) }); girl.update(gt, { pose: 'kneel', R: petY(toy, gt), L: V(-0.7, 0.7, 0.5), lean: 0.15, eyes: 'happy', yaw: 0.2, pitch: 0.1, talk: 1 }); dog.update(gt, { sit: 1, eyes: 'glare', mouth: 'pout', puff: 1, look: -0.8, wag: 0.3 }); }
      if (name === 'p1') { put(P.pumpkin, 0.12, 0.36, 0.5, 1.05, 0.1 + 0.1 * Math.sin(gt * 3)); girl.update(gt, { pose: 'kneel', R: V(0.3 + 0.1 * Math.sin(gt * 5), 1.0, 0.5), L: V(-0.3, 0.6, 0.62), lean: 0.12, eyes: 'happy', yaw: 0.2, pitch: 0.12, talk: 1 }); dog.update(gt, { sit: 1, tilt: 0.2 * Math.sin(gt * 1.4), look: -0.7 }); }
      if (name === 'p2') { const o = put(P.book, -0.12, 0.72, 0.72, 1.0, 0.25); o.rotation.x = 0.35; o.userData.pop.scale.setScalar(0.3 + 0.7 * back(clamp((lt - 0.3) / 0.5))); girl.update(gt, { pose: 'kneel', R: V(0.38, 0.7, 0.62), L: V(-0.62, 0.7, 0.8), lean: 0.06, yaw: 0.15, pitch: 0.2, talk: 1, look: 0.6 }); dog.update(gt, { lie: 1, eyes: Math.sin(gt * 0.9) > 0 ? 'bored' : 'normal', look: -0.5 }); }
      return cam(-0.12, 5.7, { z: 0.2, py: 1720, el: 0.08 });
    }
    case 'push': case 'cover': {
      const cv = name === 'cover'; living(gt, { sx: 0.2 }); const B1 = b(1), B2 = b(2), sn = !cv && lt > B1 && lt < B2 - 0.2 ? lt - B1 - 0.5 : -1, bite = sn > 0 ? Math.max(0, Math.sin(clamp((sn % 1.25) / 0.6) * Math.PI)) : 0;
      const arr = cv ? 1 : seg(lt, 0.2, 1.1), mid = cv ? 1 : seg(lt, 2.2, 3.0), nud = lt < 2.3 ? Math.max(0, Math.sin((lt - 1) * 7)) * arr : 0;
      toy.place(lerp(0.42, 0.98, mid) + 0.08 * bite, 0.45, -0.15 - 0.15 * mid, 0.92); toy.update(gt, { open: 0.5 * Math.max(0, Math.sin(lt * 9)) * (bite ? 0 : 1) }); toy.root.rotation.z = -0.2 * bite;
      const x = lerp(lerp(1.7, -0.05, arr), 0.05, mid) - 0.08 * nud + 0.1 * bite, z = lerp(-0.75, 0.5, mid) + 0.1 * bite; dog.place(x, z, lerp(-0.95, sn > 0 ? 0.75 : cv ? 0.12 : 0.1, mid), 0.86);
      dog.update(gt, { walk: (lt > 0.2 && lt < 1.1) || (lt > 2.2 && lt < 3) ? 1 : 0, sit: cv ? 1 : 0, wag: 1.5, yaw: sn > 0 ? 0.2 : cv ? 0.06 : 0, pitch: -0.18 * nud + 0.05 * bite, open: bite, eyes: cv ? 'glare' : bite > 0.3 ? 'squint' : lt > 3 && lt < B1 ? 'happy' : lt > B1 ? 'glare' : 'normal', mouth: lt > B1 || cv ? 'pout' : 'w', puff: cv ? 1 : lt > B1 && !bite ? 1 : 0, look: lt > B1 || cv ? 0.9 : -0.5, fwd: 0.16 * bite, lean: 0.12 * bite, perk: bite });
      girl.place(-1.02, -0.15, 0.5, 0.92); const pt = petY(toy, gt), h = pt.lerp(V(-0.35, 1.0 + 0.1 * nud, 0.55), cv ? 0 : seg(lt, 2.1, 2.7)); girl.update(gt, { pose: 'kneel', R: cv ? dog.pt('crown').add(V(-0.3, 0.05, 0.05)) : h, L: V(-1.0, 0.72, 0.62), lean: 0.14, yaw: 0.15, pitch: 0.08, eyes: sn > 0 && sn < 1.2 ? 'shock' : 'happy', side: 0.06 * nud, tilt: 0.05 });
      if (bite > 0.5) L(() => { const [x, y] = proj(dog.pt('nose')); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 60 + 40 * Math.cos(a), y + 70 * Math.sin(a)); ctx.lineTo(x + 60 + 90 * Math.cos(a), y + 130 * Math.sin(a)); ctx.stroke(); } });
      if (!cv) L(() => { if (lt < B1 - 0.05) title(['*78%*', '推主人、碰主人'], lt - k(1) + 0.1, 270, 128); else if (lt < B2 - 0.05) { title(['*1/4* 咬了过去'], lt - B1, 270, 132); for (let i = 0; i < 4; i++) disc(i ? pic[HEADS[i + 1]] : pic.dogbite, 255 + i * 190, 490, 78, i ? '#f1ecf6' : '#ffc2cf', lt - B1 - 0.25 - i * 0.1, 2.05); } else { title(['换成别的，*很少咬*'], lt - B2, 270, 112); [['pumpkin', 330, '南瓜桶'], ['book', 750, '立体书']].forEach(([q, x, s], i) => { disc(pic[q], x, 490, 105, '#fff3d0', lt - B2 - 0.2 - i * 0.2, 1.75); pill(s + ' 1只', x, 642, 46, '#ffffff', INK, lt - B2 - 0.4 - i * 0.2); }); } });
      return cv ? cam(0.0, 3.6, { z: 0.3, py: 1385 }) : mixc(cam(0.05, 3.7, { z: 0.2 }), cam(0.15, 3.3, { z: 0.3 }), seg(lt, 2, B1 + 0.6));
    }
    case 'butt': {
      living(gt, { sx: 0.2, plant: false }); const up = seg(lt, 2.5, 2.9), inn = seg(lt, 0, 0.7);
      toy.place(-0.62, 0.3, -1.15, 1.15); toy.update(gt, {}); toy.tail.rotation.x = -0.25;
      dog.place(lerp(1.35, 0.72, inn), 0.45, -1.12, 0.95); dog.update(gt, { walk: 1 - inn, pitch: 0.3 * (1 - up) * inn + 0.04 * Math.sin(lt * 9) * (1 - up), sniff: 1 - up, fwd: 0.1 * (1 - up), yaw: lerp(-0.05, 0.75, up), tilt: 0.25 * up, eyes: up > 0.5 ? 'wide' : 'normal', brow: 'up', look: up > 0.5 ? 0 : -0.8, lookY: up > 0.5 ? 0 : 0.6, wag: 0.8 });
      L(() => { title(['*86%*', '闻了它的*屁股*'], lt - 0.05, 260, 128); if (up < 0.1) { const [x, y] = proj(dog.pt('nose')); for (let i = 0; i < 3; i++) { const u = (lt * 1.3 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * u); txt('嗅', x - 30 + i * 40 - 20 * u, y - 190 - 90 * u, 50 + 10 * i, '#ffffff', INK, 10); } ctx.globalAlpha = 1; } else { const [x, y] = proj(dog.pt('above')), q = back(clamp((lt - 2.6) / 0.35)); ctx.save(); ctx.translate(x + 215, y + 40); ctx.rotate(0.12 * Math.sin(lt * 5)); ctx.scale(q, q); txt('？', 20, 0, 190, Y, INK, 28); ctx.restore(); } });
      return mixc(cam(0.05, 3.2, { z: 0.3 }), cam(0.15, 3.05, { z: 0.3 }), seg(lt, 1.6, 3));
    }
    case 'italy': {
      world('lab'); lab.update(gt); lab.chair.visible = true; lab.chair.position.set(-1.1, 0, -0.75); lab.chair.rotation.y = 0.35; const B1 = b(1), y = Math.sin(Math.PI * clamp((lt - B1 - 0.35) / 1.7));
      plastic.place(-0.2, 0.25, 0.15, 0.9); plastic.update(gt, { wag: 0, still: 1 });
      girl.place(-1.02, -0.6, 0.4, 0.92, 0.8); girl.update(gt, { pose: 'sit', R: petY(plastic, gt, 0.1), lean: 0.3, yaw: 0.1, pitch: 0.1, eyes: lt > B1 ? 'normal' : 'happy', look: lt > B1 ? 0.9 : 0.3 });
      sci.place(1.2, -1.9, -0.2, 0.92); const c0 = V(1.0, 1.72, -1.4); sci.update(gt, { R: c0.clone().add(V(0.22, -0.18, 0.02)), L: c0.clone().add(V(-0.22, -0.18, 0.02)), pitch: lt > B1 ? 0 : 0.2, yaw: -0.15 }); const cp = put(P.clip, 1.0, 1.72, -1.36, 0.95, -0.15); cp.rotation.x = -0.35;
      const w1 = seg(lt, 0, 1.0), w2 = seg(lt, 3.0, 4.3), ly = seg(lt, 4.4, 5.0); dog.place(lerp(lerp(1.9, 0.72, w1), 0.75, w2), lerp(0.35, 0.75, w2), lerp(-1.1, 0.1, w2) , 0.86); if (lt > 3.0 && lt < 4.3) dog.root.rotation.y = lerp(-1.1, 0.1, w2);
      dog.update(gt, { walk: lt < 1.0 || (lt > 3.0 && lt < 4.3) ? 1 : 0, sniff: lt > 1 && lt < 2.8 ? 1 : 0, pitch: lt > 1 && lt < 2.8 ? 0.16 + 0.05 * Math.sin(lt * 9) : -0.28 * y, lie: ly, yaw: lt < 2.8 ? 0 : 0.05, eyes: y > 0.2 ? 'sleep' : lt > 2.6 ? 'bored' : 'normal', look: lt < 2.6 ? -0.7 : 0.3, open: y * 0.95, wag: 0.4, wagAmp: 0.2, earsBack: 0.5 * y, tilt: 0.06 });
      L(() => { if (lt < B1 - 0.02) title(['*2018年* 意大利', '用不会动的*假狗*重做'], lt - 0.1, 250, 104); else { const a = lt - B1 - 0.35, kk = 1 + 0.05 * Math.sin(lt * 4); ctx.save(); ctx.translate(W / 2, 330); ctx.scale(kk, kk); ctx.translate(-W / 2, -330); title(['*没测出来*'], a, 330, 200); ctx.restore(); if (y > 0.3) { const [x, yy] = proj(dog.pt('above')); pill('哈～欠', x + 40, yy + 10, 50, '#ffffff', INK, lt - B1 - 0.9, 0.06); } } });
      return mixc(cam(0.05, 3.85, { z: 0 }), cam(0.25, 3.35, { z: 0.4 }), seg(lt, B1 - 0.7, B1 + 0.7));
    }
    case 'real': {
      living(gt, { sx: 0.1 }); const c = lt % 3.4, go = lt > b(1) - 0.2 ? lt - b(1) + 0.2 : lt, run = seg(go, 0.15, 0.9), nud = run > 0.98 ? Math.max(0, Math.sin((go - 0.9) * 5)) : 0, take = seg(go, 1.6, 2.2), first = lt < b(1) - 0.2;
      pal.place(0.28 + (first ? 0 : 0.42 * take), 0.35 - (first ? 0 : 0.25 * take), -0.1, 0.92); pal.update(gt, { sit: 1, eyes: first || take < 0.3 ? 'happy' : 'normal', look: -0.9, yaw: first ? 0 : -0.2 * take, brow: 'up', wag: 0.9 });
      if (!first) { dog.place(lerp(2.1, lerp(0.5, 0.02, take), run), lerp(-0.6, lerp(0.05, 0.75, take), run), lerp(-1.2, 0.02, take), 0.86); dog.update(gt, { run: run < 0.98 ? 1 : 0, sit: take, pitch: -0.24 * nud * (1 - take), up: 0.05 * nud, eyes: take > 0.6 ? 'happy' : 'normal', look: -0.8, lookY: -0.6, wag: 1.8, wagAmp: 0.75, yaw: -0.05 }); }
      girl.place(-0.95, -0.3, 0.45, 0.92); const h = petY(pal, gt); h.y += 0.25 * nud * (first ? 0 : 1); if (!first && take > 0) h.lerp(dog.pt('crown').add(V(-0.08 + 0.1 * Math.sin(gt * 5), 0.08, 0)), take); girl.update(gt, { pose: 'kneel', R: h, L: V(-0.9, 0.7, 0.5), lean: 0.12, yaw: 0.2, pitch: 0.1, eyes: !first && go < 1.5 ? 'shock' : 'happy' });
      if (!first && take > 0.9) heartsAt(dog.pt('above').add(V(0, -0.4, 0)), go - 2.1, 5, 0.5);
      return cam(0.1, 3.75, { z: 0.1 });
    }
    case 'pip': {   // 上方小画面: 主人摆弄玩具车, 主角狗趴着不理
      living(gt, { sx: 0.2, wx: 0.2, plant: false }); girl.place(-0.75, -0.25, 0.4, 0.9); const x = 0.18 + 0.22 * Math.sin(gt * 3); put(P.car, x, 0, 0.7, 1.1, 0.1); girl.update(gt, { pose: 'kneel', R: V(x, 0.66, 0.66), L: V(-0.7, 0.7, 0.5), lean: 0.42, eyes: 'happy', pitch: 0.12, yaw: 0.15 }); dog.place(1.25, -0.1, 0.35, 0.82); dog.update(gt, { lie: 1, eyes: 'bored', look: 0.7, wag: 0, yaw: 0.2 }); return cam(0.25, 4.7, { z: 0.2, py: 1700, el: 0.08 });
    }
    case 'wall': {
      world('lab'); lab.update(gt); lab.board.visible = true; lab.board.position.set(-0.42, 0, 0.1); lab.board.rotation.y = 0.0; const B1 = b(1), pull = seg(lt, B1 - 0.2, B1 + 0.3), str = 0.5 + 0.5 * Math.sin(lt * 7);
      toy.place(-0.86, 0.35, -0.1, 0.8); toy.update(gt, {}); girl.place(-1.55, -0.35, 0.45, 0.86); girl.update(gt, { pose: 'kneel', R: petY(toy, gt, 0.08), lean: 0.12, eyes: 'happy', yaw: 0.1, pitch: 0.1 });
      dog.place(0.62 - 0.1 * pull * str, 0.55, -1.0, 0.84); dog.update(gt, { walk: pull ? 0.7 : 0, lean: 0.17 * pull * (0.7 + 0.3 * str), yaw: 0.28, pitch: -0.05, eyes: pull ? 'wide' : 'normal', brow: 'worried', mouth: pull ? 'frown' : 'w', look: -0.9, wag: 1.2, earsBack: 0.35 * pull, tilt: 0.05 });
      sci.place(1.62, -0.25, -0.75, 0.86); const n = dog.pt('neck'), hd = V(1.22 - 0.06 * pull * str, 1.02, 0.3); sci.update(gt, { R: hd.clone().add(V(0.05, 0.05, -0.05)), L: hd, side: 0, lean: -0.06 * pull, yaw: -0.1, look: -0.8, eyes: pull ? 'normal' : 'happy' }); rope(n, hd, 0.22 * (1 - pull));
      L(() => { if (pull > 0.5) { const [x, y] = proj(dog.pt('mid')); for (let i = 0; i < 3; i++) { const u = (lt * 1.6 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.fillStyle = '#6fc2ff'; ctx.beginPath(); ctx.ellipse(x + 110 + 70 * u, y - 90 - 40 * i + 60 * u * u, 10, 16, -0.6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } });
      return mixc(cam(-0.02, 4.45, { z: 0.2, el: 0.14, az: 0.06 }), cam(0.12, 3.9, { z: 0.3, el: 0.12, az: 0.06 }), seg(lt, B1 - 0.6, B1 + 0.8));
    }
    case 'think': { living(gt, { sofa: false, plant: false, lamp: false, wx: 5, on: 0.2 }); toy.place(0.42, 0.3, -0.1, 0.95); toy.update(gt, {}); girl.place(-0.5, -0.3, 0.4, 0.9); girl.update(gt, { pose: 'kneel', R: petY(toy, gt), lean: 0.12, eyes: 'happy', yaw: 0.1, pitch: 0.1 }); return cam(-0.1, 4.0, { z: 0, py: 1640, el: 0.08 }); }
    case 'heart': {
      const B1 = b(1), f = seg(lt, B1 - 0.2, B1 + 0.5); living(gt, { sofa: false, bed: [-0.1, 0, 0.0], lx: 1.35, wx: -1.7, on: 1.15, plant: true, px: -1.9 }); room.lamp.position.z = -1.6; room.bed.scale.setScalar(0.86); hemi.intensity = 1.75; hemi.color.set('#ffe9d8'); sun.intensity = 1.6; sun.color.set('#ffcf9a'); sun.position.set(6, 6, 6);
      dog.place(0, 0.15, 0.05, 1.0, 0.2); dog.update(gt, { sit: 1, eyes: 'normal', look: f > 0.5 ? 0.5 : 0, lookY: -0.8, pitch: -0.12, tilt: lerp(0.1, -0.2, f) + 0.03 * Math.sin(gt), brow: 'worried', wag: 0.5, mouth: 'w' });
      L(() => { if (lt < B1 - 0.05) title(['可能有*简单的*', '“*吃醋*”'], lt - 0.1, 230, 118); else title(['跟人一样吗？', '*还不好说*'], lt - B1, 230, 118);
        const [x0, y0] = proj(dog.pt('above')), a = lt - 0.5; if (a > 0) { const x = lerp(W / 2, 330, f), y = lerp(585, 600, f), s = back(clamp(a / 0.45)) * lerp(125, 115, f) * (1 + 0.04 * Math.sin(lt * 6)); ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(255,255,255,0.95)'; hpath(s * 1.13); ctx.fill(); ctx.fillStyle = '#ff8fb0'; hpath(s); ctx.fill(); hpath(s); ctx.clip(); ctx.drawImage(pic.girl, -s * 0.88, -s * 0.83, s * 1.76, s * 1.76); ctx.restore(); }
        const c = lt - B1 - 0.15; if (c > 0) { ctx.save(); ctx.translate(690, 600 + 6 * Math.sin(lt * 3)); const s = back(clamp(c / 0.45)); ctx.scale(s, s); ctx.rotate(-0.12 + 0.05 * Math.sin(lt * 4)); ctx.drawImage(pic.lemon, -135, -135, 270, 270); ctx.restore(); const q = back(clamp((c - 0.35) / 0.35)); if (q > 0) { ctx.save(); ctx.translate(875, 585); ctx.rotate(0.12 * Math.sin(lt * 5)); ctx.scale(q, q); txt('？', 14, 0, 170, Y, INK, 26); ctx.restore(); } } });
      return mixc(cam(0, 4.0, { z: 0.2, py: 1350 }), cam(0, 3.65, { z: 0.2, py: 1355 }), lt / dur);
    }
    case 'walk': {
      world('meadow'); meadow.update(gt, -lt * 1.7); setSky('#6fb8f7', '#d6efff'); girl.place(-0.72, -0.1, 1.05, 0.95); girl.update(gt, { walk: 1, R: V(-0.05, 1.25 + 0.05 * Math.sin(gt * 6.5), 0.35), yaw: -0.45, eyes: 'happy' }); dog.place(0.85, 0.35, 1.05, 0.88); dog.update(gt, { walk: 1, yaw: -0.5, wag: 1.6, eyes: 'happy', mouth: 'tongue' }); rope(dog.pt('neck'), girl.hand(1), 0.3); L(() => title(['*作息不变*'], lt - 0.05, 330, 160)); return cam(0.05, 3.8, { z: 0.1 });
    }
    case 'play': {
      world('meadow'); meadow.update(gt, 3); setSky('#6fb8f7', '#d6efff'); const fly = clamp(lt / 0.75), back_ = seg(lt, 1.05, 2.0); girl.place(-0.85, -0.6, 0.5, 0.92); girl.update(gt, { R: V(lerp(-0.1, 0.15, fly), lerp(2.4, 1.5, clamp(lt * 4)), 0.3), L: undefined, eyes: 'happy', yaw: 0.05, lean: 0.12 });
      const dx = lerp(lerp(0.1, 1.25, seg(lt, 0, 0.95)), 0.42, back_), dz = lerp(0.1, 0.75, seg(lt, 0, 0.95)); dog.place(dx, dz, lerp(1.2, -0.25, seg(lt, 0.9, 1.25)), 0.9); dog.update(gt, { run: lt < 2.0 ? 1 : 0, sit: seg(lt, 2.05, 2.35), eyes: lt > 1 ? 'happy' : 'normal', open: lt > 0.95 ? 0.4 : 0, wag: 1.9, wagAmp: 0.8 }); const n = dog.pt('nose'); n.y -= 0.25; if (lt < 0.95) put(P.ball, lerp(0.1, 1.28, fly), lerp(1.7, 0.45, fly) + 0.9 * Math.sin(Math.PI * fly), lerp(0.3, 1.2, fly), 1); else put(P.ball, n.x, n.y, n.z + 0.03, 0.8); if (lt > 1.9) heartsAt(dog.pt('above'), lt - 1.9, 5, 0.5); L(() => title(['*单独*陪它'], lt - 0.05, 330, 160)); return cam(0.05, 3.7, { z: 0.2 });
    }
    case 'treat': {
      living(gt, { sx: 0.2 }); const g = seg(lt, 0.7, 1.2), eat = lt > 1.3; dog.place(0.62, 0.45, -0.5, 0.95); dog.update(gt, { sit: 1, eyes: eat ? 'happy' : 'wide', look: -0.6, lookY: -0.3, wag: eat ? 1.9 : 0.6, wagAmp: 0.6, pitch: eat ? 0.05 * Math.sin(lt * 18) : 0, open: eat ? 0 : 0.35 * g, tilt: 0.08 }); const n = dog.pt('nose').add(V(-0.16, -0.12, 0.12)); girl.place(-0.85, -0.15, 0.5, 0.92); const h = V(-0.35, 0.95, 0.75).lerp(n.clone().add(V(-0.12, -0.02, 0)), eat ? 1 - seg(lt, 1.35, 1.8) : g); girl.update(gt, { pose: 'kneel', R: h, L: V(-0.85, 0.7, 0.6), eyes: 'happy', lean: 0.12, yaw: 0.12, pitch: 0.05 }); if (!eat) { const q = girl.hand(1); put(P.treat, q.x + 0.12, q.y, q.z + 0.12, 1.1, 0.3); } else heartsAt(dog.pt('above').add(V(0, -0.2, 0)), lt - 1.3, 6, 0.55); L(() => title(['*安静*就奖励'], lt - 0.05, 330, 160)); return cam(0.0, 3.5, { z: 0.2 });
    }
    case 'fence': {
      living(gt, { sx: 0.1, plant: false }); put(P.fence, 0, 0, 0.3, 1.05); put(P.bed1, -0.95, 0, 0.2, 0.56); put(P.bed2, 0.95, 0, 0.2, 0.56); dog.place(-0.95, 0.15, 0.45, 0.8, 0.08); dog.update(gt, { lie: 1, eyes: Math.sin(gt * 0.8 + 1) > 0.2 ? 'sleep' : 'normal', wag: 0.4, wagAmp: 0.3, look: 0.3, pitch: 0.06 }); pal.place(0.95, 0.15, 0.2, 0.86, 0.08); pal.update(gt, { lie: 1, ph: 2, eyes: Math.sin(gt * 0.8 + 2.5) > 0.2 ? 'sleep' : 'normal', wag: 0.4, look: -0.3, pitch: 0.06 });
      L(() => { title(['低吼、龇牙', '*先分开*'], lt - 0.05, 250, 132); const a = lt - k(2); if (a > 0) pill('找兽医 / 专业训练师', W / 2, 600, 62, '#4fbf95', '#ffffff', a); }); return cam(0, 3.75, { z: 0.2, el: 0.22, az: 0.32 });
    }
    case 'end': {
      const B1 = b(1), pop = i => back(clamp((lt - B1 + 0.1 - i * 0.13) / 0.45)); living(gt, { sx: 0, sofa: true, lx: 2.4 });
      extra.forEach((d, i) => { const q = lt > B1 - 0.1 ? pop(i) : 0; if (q <= 0) return; d.place([-1.8, -0.92, 0.92, 1.8][i], -2.1, [0.18, 0.05, -0.05, -0.18][i], 0.76, [1.0, 1.2, 1.2, 1.0][i] - 0.5 * (1 - q)); d.update(gt, { sit: 1, ph: i, eyes: i % 2 ? 'happy' : 'normal', look: 0, tilt: 0.14 * Math.sin(gt * 2.4 + i * 1.6), mouth: i % 2 ? 'w' : 'tongue', wag: 1.5, hop: 0.3 }); });
      girl.place(0, -0.35, 0, 0.92); dog.place(-0.78, 0.42, 0.28, 0.82); pal.place(0.78, 0.4, -0.28, 0.88); const lk = lt > k(1) && lt < B1 - 0.2; dog.update(gt, { sit: 1, eyes: lk ? 'wet' : 'happy', wag: 1.6, tilt: 0.16, yaw: 0.05, look: 0, mouth: lk ? 'w' : 'tongue' }); pal.update(gt, { sit: 1, ph: 1, eyes: 'happy', wag: 1.6, tilt: -0.14 }); girl.update(gt, { pose: 'kneel', L: petY(dog, gt, 0.08).add(V(0.12, 0, -0.05)), R: petY(pal, gt + 0.4, 0.08).add(V(-0.12, 0, -0.05)), eyes: 'happy', pitch: 0.04, tilt: 0.05 * Math.sin(gt * 1.3), yaw: lk ? -0.3 : 0 }); heartsAt(V(0, 1.9, 0.6), lt - B1, 10, 1.4);
      L(() => { if (lt < B1 - 0.05) { const [x, y] = proj(dog.pt('above')); pill('也看看我嘛～', x + 60, y - 30, 58, '#ffffff', PK, lk ? lt - k(1) - 0.3 : -1, -0.04); } else title(['关注我', '*一起读懂狗狗*'], lt - B1, 250, 128); }); return mixc(cam(-0.3, 2.7, { z: 0.35 }), cam(0, 4.05, { z: 0.1 }), seg(lt, 1.2, B1 + 0.4));
    }
  }
}
function shoot(name, lt, dur, gt, sh, i, w = W, h = H) { labels = []; const c = setup(name, lt, dur, gt, sh); aim(c, lt, gt, i, w, h); sparkle.material.uniforms.uTime.value = petals.material.uniforms.uTime.value = gt; return render(w, h); }
const rclip = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
window.renderAt = gt => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--; const sh = SHOTS[i], lt = gt - sh.t0, dur = sh.t1 - sh.t0, k = j => sh.caps[j] ?? 99;
  if (sh.name === 'three') {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff3dc'); g.addColorStop(1, '#ffe6d2'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); for (let q = 0; q < 26; q++) { ctx.fillStyle = ['#ffd9c0', '#ffe9b0', '#d9ecff', '#dff3da'][q % 4]; ctx.beginPath(); ctx.arc((q * 263) % 1080, ((q * 397 - gt * 30) % 1960 + 1960) % 1960 - 20, 16 + (q % 4) * 9, 0, 7); ctx.fill(); }
    [['p0', 0.0, '玩具狗', '#ffb3c6'], ['p1', k(2) - 0.15, '南瓜桶', '#ffc978'], ['p2', k(3) - 0.15, '立体书', '#a9d4ff']].forEach(([n, t0, s, c], j) => { const a = lt - t0, x = 80, y = 170 + j * 402, w = 920, h = 376; if (a < 0.12 && j) { ctx.save(); ctx.setLineDash([34, 24]); ctx.lineDashOffset = -gt * 40; ctx.lineWidth = 9; ctx.strokeStyle = c; rclip(x + 6, y + 6, w - 12, h - 12, 38); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(); ctx.stroke(); ctx.restore(); txt('？', x + w / 2 + 20, y + h / 2 + 6 * Math.sin(gt * 4 + j), 170, c); } if (a < 0) return; const z = j || lt > 0.0 ? back(clamp((a + (j ? 0 : 0.15)) / 0.4)) : 1; const im = shoot(n, a, 9, gt, sh, 0, w, h); ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(z, z); ctx.fillStyle = c; rclip(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 48); ctx.fill(); rclip(-w / 2, -h / 2, w, h, 38); ctx.clip(); ctx.drawImage(im, -w / 2, -h / 2); ctx.restore(); pill(s, x + 150, y + 62, 60, '#ffffff', INK, a - 0.15); });
  } else {
    ctx.drawImage(shoot(sh.name, lt, dur, gt, sh, i), 0, 0); const ls = labels;
    if (sh.name === 'wall') { const [x0, y0] = proj(dog.pt('above')), a = lt - k(2) + 0.1; if (a > 0) { const im = shoot('think', a, 9, gt, sh, 0, 520, 330), z = back(clamp(a / 0.45)), x = 490, y = 548 + 5 * Math.sin(lt * 2.5), cl = g => { ctx.beginPath(); for (let q = 0; q < 12; q++) { const an = q / 12 * 6.283, cx = Math.cos(an) * 205, cy = Math.sin(an) * 112; ctx.moveTo(cx + 62 + g, cy); ctx.arc(cx, cy, 62 + g, 0, 7); } ctx.rect(-205, -112, 410, 224); }; ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.fillStyle = '#ffffff'; cl(12); ctx.fill(); cl(0); ctx.clip(); ctx.drawImage(im, -275, -178, 550, 349); ctx.restore(); for (let q = 0; q < 2; q++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(x + 40, x0, (q + 1) / 2.6), lerp(y + 190, y0 + 40, (q + 0.6) / 2), 24 - q * 9, 0, 7); ctx.fill(); } } title([lt < sh.beats[1] ? '*2021年* 新西兰' : '看不见，也*使劲拉*'], lt < sh.beats[1] ? lt : lt - sh.beats[1], 270, 118); }
    if (sh.name === 'real') { title(['匈牙利：换成*真狗*'], lt - 0.05, 270, 118); const a = lt - k(3) + 0.1; if (a > 0) { const w = 640, h = 330, im = shoot('pip', a, 9, gt, sh, 0, w, h), z = back(clamp(a / 0.4)); ctx.save(); ctx.translate(W / 2 + 60, 540); ctx.scale(z, z); ctx.rotate(0.012 * Math.sin(lt * 2)); ctx.fillStyle = '#ffffff'; rclip(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 40); ctx.fill(); rclip(-w / 2, -h / 2, w, h, 30); ctx.clip(); ctx.drawImage(im, -w / 2, -h / 2); ctx.restore(); pill('玩具车：不理', 330, 392, 46, '#ffd84f', INK, a - 0.3, -0.05); } }
    ls.forEach(f => f());
  }
  txt('动画演绎，仅供科普参考', W - 40, 120, 28, 'rgba(255,255,255,0.95)', 'rgba(75,37,80,0.65)', 6, 'right'); caption(gt);
  if (gt > TL.dur - 0.9) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 0.9) / 0.9)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.94);
};
window.renderCover = () => { dog.tail.visible = false; const im = shoot('cover', 5, 9, 1.2, { beats: [0, 99, 99], caps: [0] }, 0); dog.tail.visible = true; ctx.drawImage(im, 0, 0); rich('狗狗会*吃醋*吗？', W / 2, 662, 160, 860, INK, 38, '#ffffff', Y); rich('科学家用*假狗*测了一下', W / 2, 1490, 72, 820, INK, 22, '#ffffff', Y); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
