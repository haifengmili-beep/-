// 竖屏 3D《狗狗为什么非要上床睡？》 — 方块狗 + 圆脸毛绒主人 + three.js + 2D 花字/字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { renderer, scene, camera, render, hemi, sun, sky, setSky } from './stage.js';
import { clamp, smooth, lerp, back, heartTex, makeSparkles } from './lib.js';
import { makeBlockDog } from './blockdog.js';
import { cast } from './people.js';
import { makeRoom, makeLab } from './room.js';
import { makeStage } from './sets.js';
import { makeBigBed, makeEdge, makePaws, makeStand, makeCrown, makeScanner, makeShirt, TOP } from './bedroom.js';

const W = 1080, H = 1920, FONT = '"Noto Sans SC"', TL = await (await fetch('/timeline.json')).json();
await document.fonts.load(`900 80px ${FONT}`, [...new Set((await (await fetch('/web/scene.js')).text()).match(/[^\x00-\x7f]/g))].join('') + '0123456789%/' + TL.caps.map(c => c[2] + c[3]).join(''));
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.11 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#4b2550', Y = '#ffe14a', PK = '#ff6f9f', GR = '#3fb98a', out = document.getElementById('out'), ctx = out.getContext('2d'), V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b) => smooth((t - a) / (b - a));

// ---------------- 场景和演员
const room = makeRoom(), lab = makeLab(), stage = makeStage(), WORLDS = { room, lab, stage }; scene.add(...Object.values(WORLDS).map(w => w.g));
const dog = makeBlockDog('doubao'), pups = ['naigai', 'buding', 'mashu'].map(k => makeBlockDog(k)), girl = cast('owner'), sci = cast('sci'), big = makeBigBed();
const P = { big: big.g, edge: makeEdge(), paws: makePaws(), stand: makeStand(), crown: makeCrown(), scanner: makeScanner(), shirt: makeShirt() };
const actors = [dog, ...pups, girl, sci].map(a => a.root); scene.add(...actors, ...Object.values(P));
const sparkle = makeSparkles(70, [12, 7, 8], '#fff4fa', 0.55, 7, 0.12), petals = makeSparkles(36, [12, 7, 8], '#ffd0dc', 0.8, 11, -0.3); scene.add(sparkle, petals);
const hearts = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
const put = (o, x, y, z, s = 1, ry = 0) => { o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
function heartsAt(p, t, n = 6, sp = 0.7) { if (t < 0) return; hearts.slice(0, n).forEach((h, i) => { const u = (t * 0.42 + i / n) % 1; if (t * 0.42 + i / n < (i / n > 0.01 ? 0.35 : 0)) return; h.visible = true; h.position.set(p.x + sp * Math.sin(i * 2.4 + t * 0.8), p.y + u * 1.3, p.z + 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.001); }); }
const world = n => { for (const k in WORLDS) WORLDS[k].g.visible = k === n; };
function reset() { actors.forEach(a => { a.visible = false; a.rotation.set(0, 0, 0); }); Object.values(P).forEach(o => { o.visible = false; }); hearts.forEach(h => { h.visible = false; }); lab.chair.visible = lab.board.visible = false; hemi.intensity = 2.35; hemi.color.set('#ffffff'); sun.intensity = 2.25; sun.color.set('#fff6ea'); sun.position.set(-4, 9, 8); sun.target.position.set(0, 0, 0); setSky('#79b6f0', '#cfe6fb'); }
// 卧室. night: 夜里 (偏蓝, 但不暗); nest: 狗窝位置 [x, z]
function bedroom(t, o = {}) { world('room'); room.update(t, 0, { mode: o.night ? 'nye' : 'day', close: o.close ?? 0.15 }); room.sofa.visible = room.lamp.visible = room.shelf.visible = room.pics.visible = false; room.plant.visible = false; room.bed.visible = !!o.nest; room.bed.scale.setScalar(o.ns ?? 0.8); if (o.nest) room.bed.position.set(o.nest[0], 0, o.nest[1]); room.win.visible = true; room.win.position.set(o.wx ?? 0, 3.55, -3.75); room.rug.position.set(0, 0, 0.9); if (o.big !== false) put(P.big, 0, 0, 0); put(P.stand, 2.15, 0, -3.1, 1); P.stand.userData.l.intensity = o.night ? 11 : 2;
  if (o.night) { hemi.intensity = 2.05; hemi.color.set('#e4e2ff'); sun.intensity = 1.6; sun.color.set('#f0e9ff'); } }
// 躺在枕头上睡: gx 横向位置. 返回被子隆起参数
const hump = (gx, h = 0.4) => [[gx, h, 0.66, -2.05, -0.5], [gx - 0.14, 0.1, 0.16, -1.2, -0.5], [gx + 0.14, 0.1, 0.16, -1.2, -0.5]];
function sleeper(t, gx, o = {}) { const br = 0.5 + 0.5 * Math.sin(t * 1.7); girl.place(gx, -0.62, 0, 0.95, 0.52); girl.root.rotation.x = o.rx ?? -1.24; girl.root.rotation.z = o.rz || 0; girl.update(t, { eyes: 'flat', pitch: 0.52, tilt: 0.1, breath: 0.5 * br, L: V(gx - 0.3, TOP + 0.56 + 0.03 * br, -2.0), R: V(gx + 0.3, TOP + 0.56 + 0.03 * br, -2.0), ...o }); }
const zzz = (p, t, k = 1) => L(() => { const [x, y] = proj(p); for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * u); txt('z', x + 60 + 90 * u * k, y - 40 - 170 * u, 46 + 44 * u, '#ffffff', INK, 12); ctx.restore(); } });
const LIE = { lie: 1, up: -0.36, fwd: 0.18 };   // 趴着, 下巴搭在爪子上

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


const bedcam = (x, w, o = {}) => cam(x, w, { fy: 1.0, z: -1.7, py: 1185, el: 0.36, ...o });
const arc3 = (a, b, u, h) => a.clone().lerp(b, u).add(V(0, h * 4 * u * (1 - u), 0));
const big_ = (s, x, y, size, a, col = Y) => { if (a < 0) return; const k = back(clamp(a / 0.3)); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); txt(s, 0, 0, size, col, INK, size * 0.24); ctx.restore(); };
const strike = (x, y, r, a) => { if (a < 0) return; const e = ease(a / 0.3); ctx.lineCap = 'round'; for (const [c, lw] of [['#ffffff', 40], ['#ff4d5e', 24]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x - r, y + 22); ctx.lineTo(x - r + 2 * r * e, y + 22 - 44 * e); ctx.stroke(); } };
const clue = (n, s, a) => { pill(`线索 ${n}`, W / 2, 218, 54, PK, '#fff', a); title([s], a - 0.12, 350, 128); };

// ---------------- 分镜. 返回镜头; lt = 镜头内时间, b(i) = 第 i 句开始, k(i) = 第 i 行字幕开始
function setup(name, lt, dur, gt, sh) {
  reset(); const b = i => sh.beats[i] ?? 99, k = i => sh.caps[i] ?? 99;
  switch (name) {
    case 'peek': case 'cover': {   // 镜头趴在床上: 床沿后面冒出耳朵、眼睛、两只爪子
      const cv = name === 'cover', B1 = b(1); bedroom(gt, { big: false, night: true, wx: -0.5 }); P.stand.position.set(1.75, 0.55, -2.6); put(P.edge, 0, 0, 0.6);
      const up = cv ? 1 : clamp(0.62 + 0.38 * back(clamp((lt - 1.45) / 0.5)) - 0.5 * seg(lt, 0.45, 0.8) * (1 - seg(lt, 1.3, 1.5)), 0, 1.1), sway = cv ? 0 : lt > 2.2 ? 1 : 0, y = lerp(-0.72, 0.12, up);
      dog.place(0.0, -0.95, 0, 1.12, y - 0.18); dog.update(gt, { eyes: 'wide', brow: 'up', look: cv ? 0 : sway * 0.8 * Math.sin((lt - 2.2) * 2.6), lookY: cv ? -0.4 : 0, tilt: cv ? 0.08 : sway * 0.12 * Math.sin((lt - 2.2) * 2.0), wag: 1.6, perk: 1, earsBack: up < 0.4 ? 0.5 : 0 });
      const pw = put(P.paws, 0, 0, 0); pw.visible = up > 0.7; pw.userData.p.forEach((p, i) => { const q = cv ? 1 : back(clamp((lt - 1.75 - i * 0.18) / 0.3)), tap = cv ? 0 : lt > 2.4 ? 0.07 * Math.max(0, Math.sin(lt * 9 + i * Math.PI)) : 0; p.visible = q > 0.01; p.position.set((i ? 1 : -1) * 0.66, 0.72 + 0.28 * q + tap, -0.12); p.scale.setScalar(Math.max(0.01, q)); });
      if (cv) return cam(0, 3.0, { fy: 0.9, z: -0.3, py: 1425, el: 0.13 });
      L(() => title(['狗狗为什么', '非要*上床睡*？'], lt + 1, 270, 142));
      return mixc(cam(0, 3.35, { fy: 0.9, z: -0.3, py: 1290, el: 0.14 }), cam(0, 2.75, { fy: 0.9, z: -0.3, py: 1290, el: 0.12 }), lt / dur);
    }
    case 'loop': {   // 抱下去 -> 跳上来, 三遍, 越来越快
      bedroom(gt, { night: true, nest: [0.75, 0.75] }); const T = [0, 1.75, 3.1, 4.23], n = lt < T[1] ? 0 : lt < T[2] ? 1 : 2, u = (lt - T[n]) / (T[n + 1] - T[n]), top = V(0.7, TOP + 0.07, -1.0), low = V(0.72, 0.2, 0.75), d = clamp((u - 0.08) / 0.4), j = clamp((u - 0.62) / 0.3), dn = u < 0.55;
      const p = dn ? arc3(top, low, smooth(d), 0.25) : arc3(low, top, j, 0.75); dog.place(p.x, p.z, -0.12, 0.88, p.y); const air = !dn && j > 0 && j < 1; dog.update(gt, { sit: dn && d > 0.05 && d < 0.95 ? 0.3 : u > 0.94 || u < 0.08 || (dn && d >= 0.95) ? 1 : 0, lean: air ? -0.5 * Math.cos(j * Math.PI) : 0, run: air ? 0.5 : 0, eyes: dn ? (d > 0.02 ? 'bored' : 'wide') : 'happy', mouth: dn ? 'w' : 'tongue', look: -0.4, wag: dn ? 0.3 : 2, wagAmp: 0.7 });
      const hold = dn && d < 1; girl.place(-0.78, 0.15, 0.85, 0.95); const c1 = dog.pt('cheekL'); girl.update(gt, { lean: hold ? 0.2 + 0.4 * d : 0.1, L: hold ? V(p.x - 0.42, p.y + 0.5, p.z + 0.35) : V(-0.95, 1.05, 0.55), R: hold ? V(p.x - 0.35, p.y + 0.42, p.z - 0.25) : V(-0.35, 1.05, 0.05), eyes: n === 2 && !dn ? 'shock' : hold ? 'open' : 'flat', pitch: 0.15, yaw: 0.1, worry: n > 0 });
      big.quilt(gt, [[0, 0.03, 1, -2, -0.5]], -2.3, [[top.x, top.z, 0.45, dn ? 0.05 * (1 - d) : j >= 1 ? 0.07 : 0]]);
      L(() => { title(['抱下去', '又*上来*'], lt - 0.02, 270, 136); const a = lt - T[n] - (T[n + 1] - T[n]) * 0.9, a2 = n ? lt - T[n] : -1, m = a > 0 ? n + 1 : n, q = a > 0 ? a + 0.05 : 1; if (m) { ctx.save(); ctx.rotate(-0.04); pill(`第 ${m} 次`, 225, 640, 78, PK, '#fff', q); ctx.restore(); } });
      return cam(0.05, 4.3, { fy: 0, z: -0.3, py: 1390, el: 0.26 });
    }
    case 'boss': {
      bedroom(gt, { wx: 0 }); const B1 = b(1), f = clamp((lt - B1 - 0.35) / 0.75), gone = lt > B1 + 0.35; big.quilt(gt, [], -2.3, [[0, -1.3, 0.6, 0.08]]); dog.place(0, -1.45, 0, 1.18, TOP + 0.05); dog.update(gt, { sit: 1, eyes: lt < B1 - 0.05 ? 'glare' : lt < B1 + 1.2 ? 'wide' : 'happy', brow: lt < B1 ? 0 : 'up', look: 0, up: lt < B1 ? 0.05 : 0, pitch: lt < B1 ? -0.1 : 0, tilt: lt > B1 + 0.6 ? 0.17 * Math.sin((lt - B1) * 2.2) : 0, wag: lt < B1 ? 0.4 : 1.7, mouth: lt < B1 + 1.2 ? 'w' : 'tongue' });
      const c = dog.pt('crown'), dr = 1 - back(clamp(lt / 0.55)); put(P.crown, c.x + 1.1 * f, gone ? lerp(c.y, TOP + 0.1, f * f) + 0.5 * Math.sin(Math.PI * f) : c.y - 0.02 + 1.6 * Math.max(0, dr), c.z - 0.05 + 0.95 * f, 1.1); P.crown.rotation.z = gone ? -2.0 * f : 0.06 * Math.sin(gt * 3);
      L(() => { if (lt < B1 - 0.05) title(['想当*老大*？'], lt - 0.05, 320, 165); else { txt('想当老大？', W / 2, 320, 140, '#ffffff', INK, 32); strike(W / 2, 326, 385, lt - B1 - 0.15); pill('老误会', W / 2, 500, 72, GR, '#fff', lt - k(3) + 0.1); } });
      return mixc(bedcam(0, 3.9, { el: 0.17, z: -1.4, py: 1270 }), bedcam(0, 3.35, { el: 0.17, z: -1.4, py: 1270 }), lt / dur);
    }
    case 'smell': {
      bedroom(gt, { wx: 0 }); const B1 = b(1); big.quilt(gt, [], -2.25, [[0.75, -1.7, 0.6, 0.08]]); const cl = seg(lt, B1 - 0.3, B1 + 0.6); dog.place(lerp(0.75, 0.62, cl), lerp(-1.55, -1.85, cl), lerp(-0.45, -0.62, cl), 1.0, TOP + 0.05); dog.update(gt, { sit: 1 - cl, ...(cl > 0.5 ? { lie: 1, up: -0.3 } : { lie: cl, up: -0.3 * cl }), sniff: 1, eyes: lt < B1 ? 'normal' : 'happy', look: -0.8, lookY: 0.3, pitch: 0.08 + 0.05 * Math.sin(gt * 9), tilt: 0.05 * Math.sin(gt * 3), wag: 1.3, wagAmp: 0.5 });
      if (lt > B1 + 0.6) heartsAt(dog.pt('above').add(V(0, -0.5, 0)), lt - B1 - 0.6, 5, 0.5);
      L(() => { clue(1, lt < B1 - 0.05 ? '*鼻子*' : '全是*你的味道*', lt < B1 - 0.05 ? lt - 0.05 : lt - B1);
        const [nx, ny] = proj(dog.pt('nose')); for (let i = 0; i < 9; i++) { const u = (gt * 0.3 + i / 9) % 1, src = i % 3, [sx, sy] = proj([V(-1.45, 1.35, -3.0), V(-1.3, 1.05, -0.7), V(-0.75, 1.1, -1.7)][src]), ap = clamp((lt - 0.4 - i * 0.12) / 0.5); if (!ap) continue; const n = 16; ctx.lineCap = 'round'; for (const [lw, col] of [[34, 'rgba(255,255,255,.85)'], [19, src === 1 ? '#ffb43d' : '#ff86b4']]) { ctx.globalAlpha = ap * Math.sin(Math.PI * u); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); for (let q = 0; q <= n; q++) { const v = clamp(u * 0.75 + q / n * 0.25), x = lerp(sx, nx, v), y = lerp(sy, ny, v) - 70 * Math.sin(Math.PI * v) + 24 * Math.sin(v * 13 + i - gt * 2); q ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); } } ctx.globalAlpha = 1; });
      return mixc(bedcam(0.05, 3.7), bedcam(0.05, 3.3, { py: 1240 }), lt / dur);
    }
    case 'scan': {
      world('lab'); lab.update(gt); const B1 = b(1); put(P.scanner, 0, 0, -0.9, 1); P.scanner.userData.l.material.emissiveIntensity = 0.9 + 0.5 * Math.sin(gt * 6); dog.place(0, -0.35, 0, 0.98, 1.02); dog.update(gt, { ...LIE, eyes: lt > k(4) ? 'happy' : 'normal', sniff: 1, look: lt > B1 ? 0.2 : 0.7 * Math.sin(lt * 1.4), wag: lt > k(4) ? 1.8 : 0.5, still: 1 }); sci.place(1.42, -0.1, -0.5, 0.95); sci.update(gt, { L: V(0.72, 1.5 + 0.03 * Math.sin(gt * 3), 0.72), R: V(1.75, 1.15, 0.5), eyes: lt > k(4) ? 'happy' : 'open', yaw: -0.2, pitch: 0.1 });
      if (lt > k(4)) heartsAt(dog.pt('above').add(V(0, -0.5, 0)), lt - k(4), 6, 0.6);
      L(() => { title(lt < B1 - 0.05 ? ['*12只狗*闻5种味道'] : ['*熟悉的人* 反应最强'], lt < B1 - 0.05 ? lt - 0.05 : lt - B1, 205, 100);
        const a = lt - k(1) + 0.2, z = back(clamp(a / 0.4)); if (a < 0) return; ctx.save(); ctx.translate(W / 2, 480); ctx.scale(z, z); ctx.fillStyle = 'rgba(75,37,80,.16)'; ctx.beginPath(); ctx.roundRect(-470, -186, 940, 392, 46); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-470, -196, 940, 392, 46); ctx.fill();
        [['自己', 0.4], ['熟人', 1], ['生人', 0.4], ['熟狗', 0.55], ['生狗', 0.4]].forEach(([s, v], i) => { const x = -368 + i * 184, me = i === 1, g = lt < B1 ? 0.2 + 0.06 * Math.sin(gt * 5 + i) : lerp(0.2, v, back(clamp((lt - B1 - 0.2 - (me ? 0.5 : 0)) / 0.6), 1.2)), h = 225 * g, e = back(clamp((a - 0.2 - i * 0.12) / 0.3)); ctx.fillStyle = me ? PK : '#b9cdf2'; ctx.beginPath(); ctx.roundRect(x - 52, 108 - h * e, 104, h * e + 1, 20); ctx.fill(); txt(s, x, 150, 48, me ? '#e8457d' : INK); if (me && lt > B1 + 1) { ctx.save(); ctx.translate(x, 108 - h / 2); const q = 1 + 0.12 * Math.sin(gt * 7); ctx.scale(q, q); ctx.fillStyle = '#fff'; hpath(34); ctx.fill(); ctx.restore(); } }); ctx.restore(); txt('柱高仅为示意', 965, 716, 30, 'rgba(75,37,80,.85)', '#ffffff', 7, 'right'); });
      return cam(0.1, 4.3, { fy: 0.95, z: 0, py: 1270, el: 0.1 });
    }
    case 'pups': {
      bedroom(gt, { big: false, nest: [0, 0.3], ns: 0.98, wx: -0.3 }); P.stand.visible = false; const B1 = b(1), g = seg(lt, 0.3, B1 + 0.9); [[-1.15, 0.1, 0.45, -0.52, 0.18], [1.15, 0.05, -0.45, 0.55, 0.12], [0.0, 1.0, 0.0, 0.02, 0.72]].forEach(([x, z, r, x1, z1], i) => { const d = pups[i], w = g > 0 && g < 1 ? 1 : 0; d.place(lerp(x * 1.1, x1, g), lerp(z, z1, g), lerp(r, r * 0.45, g), [0.88, 0.72, 0.64][i], 0.2 + 0.05 * w * Math.abs(Math.sin(gt * 11 + i))); const s = seg(lt, B1 + 0.7, B1 + 1.2); d.update(gt, { ph: i * 1.3, lie: s, up: -0.3 * s, fwd: 0.1 * s, walk: w * 0.6 * (1 - s), eyes: lt > B1 + 1.7 + i * 0.25 ? 'sleep' : s > 0.5 ? 'happy' : 'normal', tilt: [0.12, -0.12, 0.05][i], wag: 1.4, wagAmp: 0.4, breath: 0.08 + 0.08 * Math.sin(gt * 2 + i) }); });
      if (lt > B1 + 1) heartsAt(V(0, 1.5, 0.4), lt - B1 - 1, 6, 0.9);
      L(() => { clue(2, lt < B1 - 0.05 ? '*暖和*' : '*挤成一团*', lt < B1 - 0.05 ? lt - 0.05 : lt - B1); });
      return mixc(cam(0, 4.1, { z: 0.2, py: 1290, el: 0.24 }), cam(0, 3.3, { z: 0.2, py: 1290, el: 0.24 }), lt / dur);
    }
    case 'cuddle': case 'studyR': {
      const st = name === 'studyR'; bedroom(gt, { night: true }); const s = st ? 1 : seg(lt, 0.2, 1.1), gx = lerp(-0.5, -0.62, s); big.quilt(gt, hump(gx), -2.32, [[lerp(1.1, 0.5, s), -2.1, 0.6, 0.07]]); sleeper(gt, gx, st ? { eyes: lt % 3 > 2.2 ? 'open' : 'flat', yaw: 0.2 } : { eyes: 'happy', yaw: 0.3 * s, tilt: -0.05 });
      dog.place(lerp(1.05, 0.42, s) + 0.025 * Math.sin(gt * 12) * (1 - Math.abs(2 * s - 1)), -2.22, lerp(-0.3, -0.08, s), 0.96, TOP + 0.04); dog.update(gt, { ...LIE, eyes: st ? 'sleep' : s > 0.8 ? 'happy' : 'half', tilt: 0.16 * s, roll: 0.05 * s, look: -0.6, wag: 1.2, wagAmp: 0.4, breath: 0.1 + 0.1 * Math.sin(gt * 2) });
      if (st) { zzz(dog.pt('above').add(V(0, -0.5, 0)), gt); return bedcam(-0.05, 2.75, { z: -2.2, py: 1010 }); }
      if (lt > 1) heartsAt(V(0, 2.2, -2.2), lt - 1, 8, 1.0); L(() => title(['长大就*挤着你*'], lt - 0.05, 300, 124)); return mixc(bedcam(0, 3.7), bedcam(-0.05, 3.0, { z: -2.0, py: 1130 }), lt / dur);
    }
    case 'wake': {   // 一整夜: 睡 16 分钟, 醒 5 分钟
      bedroom(gt, { night: true }); const B1 = b(1), B2 = b(2), B3 = b(3); big.quilt(gt, hump(-0.62), -2.32, [[0.72, -1.75, 0.6, 0.08]]); let up = 0, cnt = 0;
      if (lt < B1) up = lt > 1.0 && lt < 2.4 ? 1 : 0; else if (lt < B2) { up = lt > k(3) + 1.05 ? 1 : 0; } else if (lt < B3) { const v = clamp((lt - B2 - 0.1) / 2.5); cnt = Math.min(23, Math.floor(v * 23.01)); up = v < 1 && v > 0 ? (v * 23 % 1 > 0.6 ? 1 : 0) : 1; } else up = lt < B3 + 2.7 ? 1 : 0;
      const see = lt > B3 + 0.5 && lt < B3 + 2.7, near = seg(lt, B3 + 2.2, B3 + 3.0); sleeper(gt, -0.62, { yaw: 0.15 }); dog.place(lerp(0.75, 0.5, near), lerp(-1.8, -2.05, near), see || near > 0.3 ? -0.5 : -0.15, 0.96, TOP + 0.04); dog.update(gt, { ...LIE, up: -0.36 + 0.26 * up, eyes: up ? (see ? 'wide' : 'normal') : 'sleep', look: see ? -1 : up ? 0.8 * Math.sin(gt * 3) : 0, lookY: see ? -0.2 : 0, tilt: up ? 0 : 0.1, wag: see ? 1.5 : 0.2, wagAmp: 0.4, breath: up ? 0 : 0.1 + 0.1 * Math.sin(gt * 2.4) }); if (!up && !(lt > B2 && lt < B3)) zzz(dog.pt('above').add(V(0, -0.5, 0)), gt); if (lt > B3 + 1) heartsAt(dog.pt('above').add(V(0, -0.3, 0)), lt - B3 - 1, 6, 0.6);
      L(() => { if (lt < B1 - 0.05) clue(3, '睡得*很碎*', lt - 0.05); else if (lt < B2 - 0.05) { title(['睡睡，醒醒'], lt - B1, 250, 118); const a = lt - k(3); [['睡 16分钟', 300, '#6f7fd8', a], ['醒 5分钟', 775, '#ff9a3c', a - 1.0]].forEach(([s, x, c, q]) => pill(s, x, 430, 74, c, '#fff', q)); } else if (lt < B3 - 0.05) {
          title(['一晚醒'], lt - B2, 205, 92); const q = clamp((lt - B2 - 0.1) / 2.5), pop = 1 + 0.12 * (1 - (q * 23 % 1)) * (q < 1); ctx.save(); ctx.translate(W / 2, 390); ctx.scale(pop, pop); rich(`*${cnt}*次`, 0, 0, 230, 900, INK, 44, '#ffffff', Y); ctx.restore(); const an = q * Math.PI * 2 * 8, cx = 175, cy = 385; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, 92, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineCap = 'round'; for (const [r, w, c, l] of [[an / 12 - 0.6, 13, INK, 46], [an, 9, PK, 66]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(r) * l, cy - Math.cos(r) * l); ctx.stroke(); } }
        else { title(['一睁眼', '*你在*'], lt - B3, 260, 140); } });
      const z = seg(lt, B3 - 0.1, B3 + 1.2); return mixc(bedcam(0, 3.75), bedcam(0.05, 3.05, { z: -2.0, py: 1130 }), z);
    }
    case 'pos1': case 'pos2': case 'pos3': {
      bedroom(gt, { night: true }); const n = +name[3], h = -0.62;
      if (n === 1) { big.quilt(gt, hump(-0.6), -2.3); sleeper(gt, -0.6, { tilt: -0.1, yaw: 0.25, eyes: lt > 1.6 ? 'happy' : 'flat' }); dog.place(0.42, -2.75, -0.2, 0.96, TOP + 0.2); dog.update(gt, { ...LIE, eyes: 'happy', roll: 0.1, tilt: 0.2, wag: 1.3, wagAmp: 0.4, look: -0.7 }); heartsAt(V(-0.05, 2.2, -2.5), lt - 0.6, 6, 0.6); }
      if (n === 2) { big.quilt(gt, hump(-0.4), -2.3, [[0.55, -0.85, 0.5, 0.08]]); sleeper(gt, -0.4); const w = seg(lt, 1.2, 1.7); dog.place(0.62, -0.95, lerp(-0.2, 0.55, w), 0.92, TOP + 0.04); dog.update(gt, { ...LIE, up: -0.36 + 0.24 * w, eyes: w > 0.3 ? 'normal' : 'half', look: w > 0.3 ? 0.9 : 0, perk: 1, yaw: 0.25 * w, wag: 0.8, wagAmp: 0.3 }); L(() => { if (lt > k(1)) { const q = back(clamp((lt - k(1) - 0.2) / 0.3)), x = 905 + 14 * Math.sin(gt * 6); if (q > 0) { ctx.save(); ctx.translate(x, 800); ctx.scale(q, q); ctx.beginPath(); ctx.moveTo(-90, -24); ctx.lineTo(10, -24); ctx.lineTo(10, -66); ctx.lineTo(92, 0); ctx.lineTo(10, 66); ctx.lineTo(10, 24); ctx.lineTo(-90, 24); ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.stroke(); ctx.fillStyle = Y; ctx.fill(); ctx.restore(); pill('门口', x, 690, 56, '#fff', INK, lt - k(1) - 0.2); } } }); }
      if (n === 3) { const sh_ = seg(lt, 0.15, 0.9), gx = lerp(-0.7, -1.2, sh_); big.quilt(gt, hump(gx, 0.46), -2.3, [[0.25, -1.75, 0.8, 0.08]]); sleeper(gt, gx, { eyes: lt > 1.0 ? 'open' : 'flat', worry: 1, yaw: 0.35, tilt: 0.05, L: V(gx - 0.2, TOP + 0.58, -2.0) }); dog.place(lerp(0.35, 0.0, sh_) - 0.3, -1.75, 1.15, 1.12, TOP + 0.05); dog.update(gt, { ...LIE, eyes: lt > k(1) ? 'half' : 'sleep', yaw: -0.75, tilt: 0.1, look: 0, wag: 0.6, wagAmp: 0.25, tailDown: 0.9, breath: 0.15 + 0.15 * Math.sin(gt * 2.4) }); if (lt < k(1)) zzz(dog.pt('above').add(V(0, -0.5, 0)), gt); }
      L(() => { title([['*枕头边*'], ['*脚边*'], ['*正中间*']][n - 1], lt - 0.05, 300, 165); pill(['想亲近你', '陪你 + 放哨', '就是舒服'][n - 1], W / 2, 480, 66, [PK, '#4c9be8', '#ff9a3c'][n - 1], '#fff', lt - k(1)); txt('每只狗习惯不同', 40, 100, 28, 'rgba(255,255,255,.95)', 'rgba(75,37,80,.65)', 6, 'left'); });
      return n === 2 ? bedcam(0.1, 3.95, { py: 1160, el: 0.4 }) : mixc(bedcam(-0.05, 3.7), bedcam(-0.05, 3.25, { z: -1.95, py: 1160 }), lt / dur);
    }
    case 'studyL': {
      bedroom(gt, { night: true, nest: [0.0, 0.55], ns: 0.72 }); big.quilt(gt, hump(-0.1), -2.3); sleeper(gt, -0.1, { eyes: 'flat' }); dog.place(0, 0.62, 0, 0.82, 0.18); dog.update(gt, { ...LIE, eyes: 'sleep', wag: 0.2, wagAmp: 0.2, breath: 0.1 + 0.1 * Math.sin(gt * 2) }); zzz(girl.head(0, 0.4, 0), gt); return cam(0, 3.0, { fy: 0, z: 0, py: 1280, el: 0.42 });
    }
    case 'care': {
      world('stage'); stage.update(gt); setSky('#ffe3c2', '#fff3e0'); const B1 = b(1), B2 = b(2), K3 = k(3); const hurt = lt > B2, guard = lt > K3 - 0.1 && !hurt; dog.place(0, -0.1, 0, 1.05); dog.update(gt, { sit: 1, eyes: hurt ? 'squint' : guard ? 'glare' : 'normal', brow: hurt ? 'worried' : 0, mouth: guard || hurt ? 'frown' : 'w', earsBack: guard || hurt ? 0.8 : 0, look: 0, paw: hurt ? 0.45 + 0.1 * Math.sin(gt * 5) : 0, tilt: lt < B1 ? 0.12 * Math.sin(lt * 3) : hurt ? 0.12 : 0, wag: hurt || guard ? 0.2 : 1, wagAmp: 0.4, tailDown: hurt ? 0.7 : 0, pitch: guard ? 0.1 + 0.02 * Math.sin(gt * 40) : 0 });
      L(() => { title(['*先别*一起睡'], lt - 0.05, 235, 145); [['有小宝宝', 285, 440, k(2), '#ff8a5c'], ['护床低吼', 790, 440, K3, '#e8609a'], ['腿脚不好', W / 2, 580, B2, '#8a74e0']].forEach(([s, x, y, t0, c]) => pill(s, x, y, 72, c, '#fff', lt - t0)); });
      return mixc(cam(0, 4.1, { z: 0, py: 1335 }), cam(0, 3.75, { z: 0, py: 1335 }), lt / dur);
    }
    case 'near': {
      const B1 = b(1), s = back(clamp((lt - k(1) + 0.1) / 0.8), 1.2), z = lerp(2.6, 0.72, s), x = lerp(1.6, 0.2, s); bedroom(gt, { night: true, nest: [x, z], ns: 0.82 }); big.quilt(gt, hump(-0.45), -2.3); const a = lt - k(1); sleeper(gt, -0.45, { eyes: 'happy' }); const d = clamp((lt - B1 - 0.2) / 0.5); dog.place(x - 0.05, z, -0.12, 0.88, 0.2); dog.update(gt, { ...LIE, up: lerp(-0.1, -0.36, seg(lt, B1 + 0.7, B1 + 1.2)), eyes: lt > B1 + 0.9 ? 'happy' : s < 0.98 ? 'wide' : 'normal', tilt: 0.1, sniff: lt > B1 + 0.5 ? 1 : 0, look: 0.2, wag: 1.3, wagAmp: 0.5 });
      if (lt > B1 + 0.1) { put(P.shirt, x + 0.72, 0.3 + 2.2 * (1 - smooth(d)), z + 0.42, 0.9, -0.5); heartsAt(dog.pt('above').add(V(0, -0.3, 0)), lt - B1 - 0.9, 5, 0.6); }
      L(() => { title(lt < B1 - 0.05 ? ['狗窝*挪到床边*'] : ['放件*旧衣服*'], lt < B1 - 0.05 ? lt - 0.05 : lt - B1, 300, 128); }); return cam(0.05, 4.0, { fy: 0, z: 0, py: 1190, el: 0.36 });
    }
    case 'nights': {   // 主人往旁边挪, 狗爬上来
      bedroom(gt, { night: true }); const B1 = b(1), j = clamp((lt - B1 - 0.35) / 0.7), mv = seg(lt, k(3) - 0.1, k(3) + 0.7), gx = lerp(0.0, -0.72, mv), a = V(1.75, 0.0, -0.1), c = V(0.95, TOP + 0.05, -1.2), e = V(0.48, TOP + 0.04, -2.1), w = seg(lt, k(3) + 0.35, k(3) + 1.3); big.quilt(gt, hump(gx), -2.32, [[0.5, -2.0, 0.6, 0.07 * w]]);
      sleeper(gt, gx, { eyes: mv > 0.05 ? 'happy' : 'flat', yaw: 0.3 * mv, tilt: -0.05 * mv }); if (lt > B1 + 0.2) { const p = w > 0 ? c.clone().lerp(e, w) : arc3(a, c, smooth(j), 0.7); const l = seg(lt, k(3) + 1.0, k(3) + 1.6); dog.place(p.x, p.z, w > 0 ? lerp(-2.6, 0, seg(lt, k(3) + 0.9, k(3) + 1.5)) * 0 - 0.15 : -0.6, 0.94, p.y); dog.update(gt, { lie: l, up: -0.36 * l, fwd: 0.18 * l, walk: w > 0 && w < 1 ? 0.8 : 0, lean: j < 1 ? -0.3 * Math.cos(j * Math.PI) : 0, eyes: l > 0.8 ? 'happy' : 'wide', brow: 'up', look: -0.7, tilt: 0.15 * l, wag: 1.8, wagAmp: 0.6 }); }
      if (lt > k(3) + 1.4) heartsAt(V(-0.05, 2.2, -2.1), lt - k(3) - 1.4, 9, 1.0);
      L(() => { if (lt < B1 - 0.05) { const v = Math.round(4380 * ease((lt - 0.4) / 2.2)); title(['大约'], lt - 0.05, 205, 92); ctx.save(); ctx.translate(W / 2, 370); rich(`*${v}*晚`, 0, 0, 205, 960, INK, 42, '#ffffff', Y); ctx.restore(); pill('12年 × 365天', W / 2, 540, 56, '#ffffff', INK, lt - 0.7); } else title(['往旁边', '*挪一挪*'], lt - B1, 270, 142); });
      return mixc(bedcam(0, 4.1), bedcam(-0.08, 3.15, { z: -2.0, py: 1150 }), seg(lt, k(3) + 0.6, dur - 0.5));
    }
    case 'end': {
      bedroom(gt, { wx: 0 }); const B1 = b(1); big.quilt(gt, hump(-0.65, 0.42), -2.2, [[0.55, -1.6, 0.6, 0.07]]); sun.color.set('#ffe9c8'); girl.place(-0.65, -2.35, 0.1, 0.95, 0.52); girl.root.rotation.x = -0.22; const wv = 0.35 * Math.sin(gt * 8); girl.update(gt, { pose: 'sit', eyes: 'happy', L: V(-1.25 + 0.25 * wv, 2.35, -1.75), R: dog.pt('back').add(V(-0.2, 0.1, 0)), yaw: 0.12, pitch: 0.12, tilt: 0.08 * Math.sin(gt * 2), talk: lt < B1 }); dog.place(0.55, -1.65, -0.12, 1.02, TOP + 0.05); dog.update(gt, { sit: 1, eyes: 'happy', mouth: 'tongue', wag: 2, wagAmp: 0.7, tilt: 0.12 * Math.sin(gt * 2.4), pawL: 0.0, paw: lt > B1 ? 0.8 + 0.25 * Math.sin(gt * 9) : 0 }); heartsAt(V(0, 2.5, -1.6), lt, 9, 1.2);
      L(() => { if (lt < B1 - 0.05) title(['你家狗', '睡*哪儿*？'], lt - 0.05, 270, 150); else title(['关注我', '*一起读懂狗狗*'], lt - B1, 270, 132); }); return mixc(bedcam(0, 3.5, { z: -1.6, py: 1240, el: 0.24 }), bedcam(0, 3.8, { z: -1.6, py: 1240, el: 0.24 }), lt / dur);
    }
  }
}
function shoot(name, lt, dur, gt, sh, i, w = W, h = H) { labels = []; const c = setup(name, lt, dur, gt, sh); aim(c, lt, gt, i, w, h); sparkle.material.uniforms.uTime.value = petals.material.uniforms.uTime.value = gt; return render(w, h); }
window.renderAt = gt => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--; const sh = SHOTS[i], lt = gt - sh.t0, dur = sh.t1 - sh.t0;
  if (sh.name === 'study') {   // 左右对比: 狗在卧室 / 狗在床上
    const B1 = sh.beats[1], B2 = sh.beats[2]; ['studyL', 'studyR'].forEach((n, j) => { const im = shoot(n, lt, dur, gt, sh, 0, W / 2, H); ctx.drawImage(im, j * W / 2, 0); }); ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 7, 0, 14, H);
    if (lt < B1 - 0.05) title(['一起睡*好不好*？'], lt - 0.05, 270, 128); else { title(['*40人*的研究'], lt - B1, 215, 118); txt('睡眠效率', W / 2, 335, 50, '#ffffff', INK, 14); }
    pill('狗在卧室', W / 4, 455, 62, '#4c9be8', '#fff', lt - 0.4); pill('狗在床上', W * 3 / 4, 455, 62, PK, '#fff', lt - 0.6); big_('约83%', W / 4, 595, 118, lt - sh.caps[2]); big_('约80%', W * 3 / 4, 595, 118, lt - B2, '#ffb3cc');
  } else { ctx.drawImage(shoot(sh.name, lt, dur, gt, sh, i), 0, 0); const ls = labels; ls.forEach(f => f()); }
  txt('动画演绎，仅供科普参考', W - 40, 100, 28, 'rgba(255,255,255,0.95)', 'rgba(75,37,80,0.65)', 6, 'right'); caption(gt);
  if (gt > TL.dur - 0.7) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 0.7) / 0.7)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.94);
};
window.renderCover = () => { const im = shoot('cover', 5, 9, 1.0, { beats: [0], caps: [0] }, 0); ctx.drawImage(im, 0, 0); rich('狗狗为什么', W / 2, 615, 118, 800, INK, 34, '#ffffff', Y); rich('非要*上床睡*？', W / 2, 752, 134, 860, INK, 38, '#ffffff', Y); rich('它图的*不是床*', W / 2, 1545, 92, 820, INK, 26, '#ffffff', Y); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
