// 横屏 3D《狗狗便便前为什么要转圈？》 — 方块狗 + 圆脸毛绒主人 + three.js + 2D 花字/字幕层. window.renderAt(t) 决定性渲染一帧.
// 画面红线: 不画便便, 不画蹲着用力的样子, 关键时刻用灌木丛挡住
import * as THREE from 'three';
import { renderer, scene, camera, render, hemi, sun, sky, setSky, setFx } from './stage.js';
import { clamp, smooth, lerp, back, std, mesh, heartTex, makeSparkles } from './lib.js';
import { makeBlockDog, DOGS } from './blockdog.js';
import { cast } from './people.js';
import { makeLab } from './room.js';
import { makeStage, makeClinic } from './sets.js';
import { makeClip } from './props.js';
import { makeLeash } from './tv.js';
import * as K3 from './park.js';

let W = 1920, H = 1080; const FONT = '"Noto Sans SC"', TL = await (await fetch('/timeline.json')).json();
await document.fonts.load(`900 80px ${FONT}`, [...new Set((await (await fetch('/web/scene.js')).text()).match(/[^\x00-\x7f]/g))].join('') + '0123456789%/' + TL.caps.map(c => c[2] + c[3]).join(''));
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.11 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#4b2550', Y = '#ffe14a', PK = '#ff6f9f', GR = '#3fb98a', out = document.getElementById('out'), ctx = out.getContext('2d'), V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b) => smooth((t - a) / (b - a));


// ---------------- 场景和演员
const WOLF = { fur: '#a7adbd', dk: '#8890a4', white: '#f8f1e4', ear: 'up', iris: '#ffc21f', brow: '#f8f1e4', mask: 'husky', tail: 'plume', collar: null };
const WORLDS = { park: K3.makePark(), wild: K3.makeWild(), stage: makeStage(), lab: makeLab(), clinic: makeClinic() }; scene.add(...Object.values(WORLDS).map(w => w.g)); const lab = WORLDS.lab;
const dog = makeBlockDog('doubao'), pal = makeBlockDog('naigai'), wolf = makeBlockDog(WOLF), girl = cast('owner'), sci = cast('sci'), vet = cast('vet'), pack = ['buding', 'doubao', 'naigai', 'lanmei', 'mashu', 'keke', 'pug'].map(k => makeBlockDog({ ...DOGS[k], s: 0.95 }));
const pawL = [...Array(14)].map(() => K3.makePaw());
const P = { tree: K3.makeBigTree(), bush: K3.bigBush(), squirrel: K3.makeSquirrel(), pebble: K3.makePebble(), bug: K3.makeLadybug(), ring: K3.makeRing(1.02), sight: K3.makeSight(), earth: K3.makeEarth(), flow: K3.makeFlow(), compass: K3.makeCompass(), bits: K3.makeBits(), leash: makeLeash(), clip: makeClip() };
const props = [...Object.values(P), ...pawL]; P.paws = pawL;
const actors = [dog, pal, wolf, girl, sci, vet, ...pack].map(a => a.root); scene.add(...actors, ...props);

const sparkle = makeSparkles(70, [12, 7, 8], '#fff4fa', 0.55, 7, 0.12), petals = makeSparkles(36, [12, 7, 8], '#ffd0dc', 0.8, 11, -0.3); scene.add(sparkle, petals);
const hearts = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
const put = (o, x, y, z, s = 1, ry = 0) => { o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
function heartsAt(p, t, n = 6, sp = 0.7) { if (t < 0) return; hearts.slice(0, n).forEach((h, i) => { const u = (t * 0.42 + i / n) % 1; if (t * 0.42 + i / n < (i / n > 0.01 ? 0.35 : 0)) return; h.visible = true; h.position.set(p.x + sp * Math.sin(i * 2.4 + t * 0.8), p.y + u * 1.3, p.z + 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.001); }); }

const world = n => { for (const k in WORLDS) WORLDS[k].g.visible = k === n; };
function reset() { actors.forEach(a => { a.visible = false; a.rotation.set(0, 0, 0); }); props.forEach(p => { p.visible = false; }); hearts.forEach(o => { o.visible = false; }); lab.chair.visible = lab.board.visible = false; hemi.intensity = 2.35; hemi.color.set('#ffffff'); sun.intensity = 2.25; sun.color.set('#fff6ea'); sun.position.set(-4, 9, 8); sun.target.position.set(0, 0, 0); setSky('#79b6f0', '#cfe6fb'); }
const tween = (t, ...ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks.at(-1)[1]; };
const arcTo = (a, b, k, h) => { const p = a.clone().lerp(b, clamp(k)); p.y += h * 4 * clamp(k) * (1 - clamp(k)); return p; };

// ---------------- 2D
const ease = x => 1 - (1 - clamp(x)) ** 3;
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); } ctx.fillStyle = fill; ctx.fillText(s, x, y); }
function rich(s, x, y, size, max, stroke, sw, base, hl, left = false) { const ps = s.split('*'), pl = ps.join(''); ctx.font = `900 ${size}px ${FONT}`; let w = ctx.measureText(pl).width; if (w > max) { size *= max / w; ctx.font = `900 ${size}px ${FONT}`; w = ctx.measureText(pl).width; } let u = left ? x : x - w / 2; txt(pl, u, y, size, stroke, stroke, sw, 'left'); ps.forEach((p, i) => { txt(p, u, y, size, i % 2 ? hl : base, null, 0, 'left'); u += ctx.measureText(p).width; }); }
// 花字: 画面左侧, 左对齐, 逐行弹出 (主体放右边)
const TX = 84; 
function title(lines, age, _y = 0, size = 112) { const y0 = lines.length > 1 ? 275 : 320; lines.forEach((s, i) => { const a = age - i * 0.14; if (a < 0) return; const k = back(clamp(a / 0.36)); ctx.save(); ctx.translate(TX, y0 + i * size * 1.22 + 3 * Math.sin(age * 2.2 + i)); ctx.scale(k, k); rich(s, 0, 0, size, 750, INK, 30, '#ffffff', Y, true); ctx.restore(); }); }
// 顶部居中一行标题 (分屏用)
function topTitle(s, age, size = 92) { if (age < 0) return; const k = back(clamp(age / 0.36)); ctx.save(); ctx.translate(W / 2, 112 + 3 * Math.sin(age * 2.2)); ctx.scale(k, k); rich(s, 0, 0, size, 1500, INK, 26, '#ffffff', Y); ctx.restore(); }
function pill(s, x, y, size, bg, fg, age, rot = 0) { if (age < 0) return; const k = back(clamp(age / 0.32)); ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.rotate(rot); ctx.scale(k, k); ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.62; ctx.fillStyle = 'rgba(75,37,80,0.22)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 7, w, h, h / 2); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); txt(s, 0, 3, size, fg); ctx.restore(); }
function caption(gt) { const c = CAPS.find(c => gt >= c.t0 && gt < c.t1) || (gt < CAPS[0].t0 ? CAPS[0] : null); if (!c) return; const k = gt < 0.2 ? 1 : 0.86 + 0.14 * back(clamp((gt - c.t0) / 0.2)); ctx.save(); ctx.translate(W / 2, 938); ctx.scale(k, k); rich(c.zh, 0, 0, 88, 1700, '#4d2238', 22, Y, '#ff9ec0'); ctx.restore(); ctx.font = `900 34px ${FONT}`; const w = ctx.measureText(c.en).width; txt(c.en, W / 2, 1026, 34 * Math.min(1, 1600 / w), '#ffffff', INK, 9); }
const proj = p => { const v = p.clone().project(camera), q = PAN; return q ? [q[0] + (v.x + 1) / 2 * q[2], q[1] + (1 - v.y) / 2 * q[3]] : [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
let PAN = null, labels = []; const L = f => labels.push(f);
function disc(im, x, y, r, bg, age, s = 1.9, oy = 0) { if (age < 0) return; const k = back(clamp(age / 0.35)); ctx.save(); ctx.translate(x, y + 5 * Math.sin(age * 2.6)); ctx.scale(k, k); ctx.fillStyle = 'rgba(75,37,80,0.2)'; ctx.beginPath(); ctx.arc(0, 9, r + 9, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, 7); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip(); ctx.drawImage(im, -r * s / 2, -r * s / 2 + oy * r, r * s, r * s); ctx.restore(); }
// 镜头: 主体中心 x 落在屏幕 sx 处, 1080 像素能看到 w 个单位 (再乘 K 缩放), 高度 fy 落在 860 - (1345 - py) * K 处
const K = 0.86, SX = 1310;
const raw = (x, w, o = {}) => ({ x, w, fy: 0, z: 0, py: 540, el: 0.11, az: 0, sx: W / 2, ...o });
const cam = (x, w, o = {}) => raw(x, w * W / 1080 / K, { sx: SX, ...o, py: 862 - (1345 - (o.py ?? 1345)) * K });
const mixc = (a, b, k) => Object.fromEntries(Object.keys(a).map(q => [q, lerp(a[q], b[q], k)]));
function aim(c, lt, gt, i, w = W, h = H) { const p = w / c.w, d = h / p / 2 / Math.tan(Math.PI / 12) * (1 + 0.06 * (lt < 0.5 && i ? 1 - back(clamp(lt / 0.5)) : 0)), ty = c.fy + (c.py * h / H - h / 2) / p, a = 0.004 * d; const t = V(c.x - (c.sx * w / W - w / 2) / p, ty, c.z); camera.position.set(t.x + d * Math.sin(c.az) * Math.cos(c.el) + a * Math.sin(gt * 0.7 + i), t.y + d * Math.sin(c.el) + a * 0.6 * Math.sin(gt * 0.9 + i * 2), t.z + d * Math.cos(c.az) * Math.cos(c.el)); camera.lookAt(t); camera.updateMatrixWorld(); }

// ---------------- 小图 (开场前渲好, 透明底)
const pic = {};
function portrait(id, setup, cy, size) { reset(); world(''); sky.visible = sparkle.visible = petals.visible = false; setup(); renderer.setSize(420, 420, false); renderer.setClearColor(0, 0); camera.aspect = 1; const d = size / 2 / Math.tan(Math.PI / 12); camera.position.set(0, cy + 0.1, d); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix(); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = c.height = 420; c.getContext('2d').drawImage(renderer.domElement, 0, 0); pic[id] = c; sky.visible = sparkle.visible = petals.visible = true; }
portrait('dog', () => { dog.place(0, -0.4, 0); dog.update(1, { look: 0, eyes: 'happy' }); }, 1.42, 2.3);
const NINE = ['doubao', 'buding', 'mashu', 'lanmei', 'keke', 'naigai', 'pug', 'old', 'puppy']; for (const k of NINE) { const d = makeBlockDog(k); scene.add(d.root); portrait('n_' + k, () => { d.place(0, -0.4, 0, 1 / (d.D.s || 1)); d.update(1, { look: 0, mouth: 'w' }); }, 1.42, 2.3); scene.remove(d.root); }
renderer.setSize(W, H, false);
const petY = (d, t, k = 0.13) => { const p = d.pt('crown'); p.x += k * Math.sin(t * 5); p.y += 0.09 + 0.02 * Math.cos(t * 10); return p; };

// 走位: ks = [[时间, x, z, 停下时的朝向], ...], 走动时自动朝前
const angL = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function track(t, ks) { const n = ks.length, hd = j => { const a = ks[j], b = ks[j + 1]; return b && Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.05 ? Math.atan2(b[1] - a[1], b[2] - a[2]) : a[3] ?? 0; }; let j = 0; while (j < n - 1 && t >= ks[j + 1][0]) j++; const a = ks[j], b = ks[j + 1], u = b ? clamp((t - a[0]) / (b[0] - a[0])) : 0, mv = !!b && Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.05; const v = mv ? lerp(u, smooth(u), 0.5) : 0; return { x: mv ? lerp(a[1], b[1], v) : a[1], z: mv ? lerp(a[2], b[2], v) : a[2], mv: mv ? 1 : 0, ry: angL(j ? hd(j - 1) : hd(0), hd(j), j ? smooth((t - a[0]) / 0.2) : 1) }; }
const starMask = v => { sparkle.visible = petals.visible = v; };

const WIDE = (o = {}) => raw(0, 7.3, { py: 872, el: 0.1, z: 0, ...o });
const shout = (s, p, dx, dy, a, size, bg, fg = '#fff', life = 9, top = 215) => L(() => { if (a < 0 || a > life) return; const [x, y] = proj(p); pill(s, clamp(x + dx, 150, 1770), Math.max(y + dy, top), size, bg, fg, a, 0.06); });
const qmark = (p, a, gt, s = 200, c = '？') => L(() => { if (a < 0) return; const [x, y] = proj(p), z = back(clamp(a / 0.4)); ctx.save(); ctx.translate(x, y + 8 * Math.sin(gt * 3)); ctx.rotate(0.12 * Math.sin(gt * 4)); ctx.scale(z, z); txt(c, s * 0.13, 0, s, Y, INK, 28); ctx.restore(); });
const TT = (s, a, size) => L(() => topTitle(s, a, size));

// ---------------- 动作小工具
// 转圈: 绕 (cx, cz) 小步走, 身体弯成弧, 头往圈里偏
const circ = (a, cx, cz, r = 0.45) => ({ x: cx + r * Math.sin(a), z: cz + r * Math.cos(a), ry: a + Math.PI / 2 });
const nose = (q = 1) => ({ up: -0.2 * q, fwd: 0.12 * q, pitch: 0.2 * q, lookY: 0.5 * q, sniff: q, yaw: 0.38 });
const goCirc = (d, a, cx, cz, t, o = {}, s = 1, r = 0.45) => { const q = circ(a, cx, cz, r); d.place(q.x, q.z, q.ry, s); d.update(t, { walk: 1, wag: 1.5, wagAmp: 0.6, ...nose(), ...o }); return q; };
const leash = (h, sag = 0.5) => { const n = dog.pt('neck'); const ry = dog.root.rotation.y; n.add(V(0.46 * Math.sin(ry), -0.1, 0.46 * Math.cos(ry))); P.leash.userData.set(h.clone().add(V(0, 0, 0.08)), h.clone().lerp(n, 0.5).add(V(0, -sag, 0.1)), n); };
const park = (gt, s = 0) => { world('park'); WORLDS.park.update(gt, s); setSky('#49aefc', '#d9f2ff'); sun.intensity = 2.5; };
const wisps = (p, gt, a, n = 3, col = '#ff8fb4', sp = 46) => L(() => { if (a < 0) return; const [x, y] = proj(p); ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (gt * 0.55 + i / n) % 1, al = Math.sin(Math.PI * u) * clamp(a * 3); for (const [c, w] of [['rgba(255,255,255,.9)', 17], [col, 10]]) { ctx.globalAlpha = al; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let j = 0; j <= 14; j++) { const q = j / 14; ctx.lineTo(x + (i - (n - 1) / 2) * sp + 13 * Math.sin(q * 7 + gt * 4 + i), y - u * 95 - q * 66); } ctx.stroke(); } } ctx.globalAlpha = 1; });
const wind = (gt, a, dir = -1) => L(() => { if (a <= 0) return; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const u = (gt * 0.5 + i * 0.37) % 1, x = dir < 0 ? lerp(1900, 500, u) : lerp(0, 1400, u), y = 300 + ((i * 97) % 380); ctx.globalAlpha = 0.85 * a * Math.sin(Math.PI * u); ctx.lineWidth = 9; ctx.beginPath(); for (let j = 0; j <= 20; j++) ctx.lineTo(x + j * 12, y + 11 * Math.sin(j * 0.55 + gt * 5 + i)); ctx.stroke(); } ctx.globalAlpha = 1; });
const PAWN = 14, pawAt = (i, cx, cz) => { const a = 0.6 + i * 6.283 / PAWN, r = i % 2 ? 0.95 : 0.6; return [cx + r * Math.sin(a), cz + r * Math.cos(a), a - Math.PI / 2]; };
const paws = (k, cx, cz, gt, al = 1) => P.paws.forEach((p, i) => { const q = clamp(k * PAWN - i); if (q <= 0) return; const [x, z, r] = pawAt(i, cx, cz); put(p, x, 0.04, z, 1.05 * back(q), r); p.userData.m.opacity = al * (0.85 + 0.15 * Math.sin(gt * 4 + i)); });
const ROW = ['buding', 'doubao', 'naigai', 'lanmei', 'mashu', 'keke', 'pug'];
function rowDogs(gt, mess) { ROW.forEach((n, i) => { const d = pack[i], x = (i - 3) * 1.42, base = i % 2 ? Math.PI : 0, m = mess * smooth(clamp(mess * 2.2 - i * 0.12)); d.place(x, 0.12 + 0.12 * (i % 2 ? -1 : 1), base + m * [1.9, -1.2, 2.5, 1.1, -2.2, 0.8, -1.7][i] + m * 0.5 * Math.sin(gt * 2.2 + i * 2) + 0.03 * Math.sin(gt * 2 + i), 0.9); d.update(gt + i * 0.37, { ph: i, wag: 1.6, wagAmp: 0.6, eyes: m > 0.5 ? 'wide' : 'happy', brow: m > 0.5 ? 'worried' : 0, walk: m > 0.02 ? 0.5 : 0, tilt: 0.16 * m * Math.sin(gt * 3 + i) }); }); }

// ---------------- 分镜. 返回镜头; lt = 镜头内时间, b(i) = 第 i 句开始, k(i) = 第 i 行字幕开始
function setup(name, lt, dur, gt, sh) {
  const b = i => sh.beats[i] ?? 99, k = i => sh.caps[i] ?? 99;
  switch (name) {
    case 'hook': {   // 原地转五圈, 主人等得打哈欠
      const T1 = 1.38, a = -0.95 + lt * 6.283 / T1, n = Math.floor(lt / T1), five = lt > 5 * T1 - 0.05, yw = seg(lt, 5.1, 5.7) * (1 - seg(lt, 7.9, 8.4)); park(gt); const cx = -0.75, cz = 0.5;
      put(P.ring, cx, 0.08, cz, 1); P.ring.rotation.y = -0.95; P.ring.userData.show((lt / T1) % 1); goCirc(dog, a, cx, cz, gt);
      const G0 = { eyes: yw > 0.3 ? 'happy' : 'open', yaw: lerp(-0.35, 0, yw), pitch: lerp(0.14, -0.22, yw), tilt: lerp(0.04, 0.12, yw), mouth: yw * 1.0, worry: lt > 2.4 && yw < 0.3 }; girl.place(2.25, -0.25, -0.22, 0.95); girl.update(gt, G0); const h = V(1.5, 1.4, 0.35); girl.update(gt, { ...G0, R: girl.head(0.2, -0.3, 0.62).lerp(girl.head(0.4, -0.95, 0.45), 1 - yw), L: h }); leash(h, 0.35);
      if (yw > 0.5) shout('哈——欠', girl.head(0, 0.45, 0), -235, 60, lt - 5.5, 62, '#ffffff', INK, 9, 250);
      if (n >= 1 && n <= 9) L(() => { const q = lt - Math.min(n, 5) * T1, z = n > 5 ? 1 : back(clamp(q / 0.3)); ctx.save(); ctx.translate(300, 420 + 5 * Math.sin(gt * 2.4)); ctx.rotate(-0.06); ctx.scale(z, z); txt(String(Math.min(n, 5)), -50, 0, 260, Y, INK, 34); txt('圈', 110, 48, 104, '#ffffff', INK, 24); ctx.restore(); });
      TT(five ? '转了5圈，*还没选好？*' : '狗狗便便前*为什么转圈*？', five ? lt - 5 * T1 + 0.05 : 9, 104); return mixc(WIDE({ w: 8.2, x: 0.25 }), WIDE({ w: 8.9, x: 0.25 }), seg(lt, 4.6, 6.0));
    }
    case 'hide': {   // 回头看一眼 -> 主人转脸看天 -> 躲到灌木后, 只露耳朵尖
      park(gt); const GO = 1.75, q = track(lt, [[0, 0.3, 0.55, 0.15], [GO, 0.3, 0.55, 0.15], [GO + 0.45, -0.6, -0.9], [GO + 0.95, -2.0, -1.0, -1.57]]), bh = seg(lt, GO + 0.95, GO + 1.25), tu = seg(lt, 1.0, 1.5); put(P.bush, -1.95, 0, 0.1, 1.2).rotation.z = 0.012 * Math.sin(gt * 9) * bh;
      dog.place(q.x, q.z, q.ry, 1, 0.24 * bh); dog.update(gt, { run: q.mv, eyes: 'half', look: 0.95, yaw: lt < GO ? 0.45 : 0, tilt: lt < GO ? 0.14 : 0, blush: 1.5, wag: 1.2, wagAmp: 0.4, sit: 0, lie: 0, tailDown: 0 });
      const wh = 0.16 + 0.05 * Math.sin(gt * 7), G0 = { eyes: lt > 1 && Math.sin(gt * 1.1) > 0.4 ? 'happy' : 'open', yaw: lerp(-0.45, 0.6, tu), pitch: lerp(0.12, -0.34, tu), tilt: lerp(0, 0.14, tu), mouth: tu > 0.6 ? wh : 0 }; girl.place(2.2, -0.2, lerp(-0.25, 0.35, tu), 0.95); girl.update(gt, G0); const h = V(1.45, 1.3, 0.3); girl.update(gt, { ...G0, L: h }); if (lt < GO + 0.5) leash(h, 0.4);
      if (tu > 0.5) ['♪', '♫', '♪'].forEach((c, i) => L(() => { const u = ((lt - 1.5) * 0.6 + i / 3) % 1; if ((lt - 1.5) * 0.6 < i / 3 - 0.3) return; const [x, y] = proj(girl.head(0.35, 0, 0.4)); ctx.globalAlpha = Math.sin(Math.PI * u); txt(c, x + 60 + 110 * u + 14 * Math.sin(gt * 4 + i), y - 20 - 120 * u, 74, '#ffffff', INK, 14); ctx.globalAlpha = 1; }));
      if (lt < GO) shout('别看…', dog.pt('crown'), -230, 30, lt - 0.35, 60, '#ffffff', INK); TT(lt < b(1) - 0.05 ? '便便前的*神秘仪式*' : '今天就来*解密*！', lt < b(1) - 0.05 ? lt + 0.1 : lt - b(1), 108); return mixc(WIDE({ w: 8.9, x: -0.15 }), WIDE({ w: 8.7, x: -0.3, py: 885 }), clamp(lt / dur));
    }
    case 'clear': {   // 小狼: 高草里 -> 转圈踩平 -> 踢石子 -> 草弹回来扫到尾巴
      const B1 = b(1), B2 = b(2), B3 = b(3), c = [-0.1, 0.1], T0 = B2 - 0.55, W0 = 4.1, TE = T0 + 2.15, a0 = -0.9, a = a0 + W0 * clamp(lt - T0, 0, TE - T0), KK = k(5) + 0.45, WH = B3 + 1.15, hit = lt - WH; world('wild'); WORLDS.wild.update(gt, { c, R: 1.75, a0: a0 - 0.5, a: lt > T0 ? a - a0 + 0.5 : 0 }); setSky('#58b4fb', '#fff0c8'); sun.intensity = 2.4; sun.color.set('#ffedc8');
      const r = 0.72 * (1 - seg(lt, TE, TE + 0.5)), q = circ(a, c[0], c[1], lt < T0 ? 0.72 : r), mv = lt > T0 && lt < TE ? 1 : 0, late = seg(lt, TE, TE + 0.45), rs = angL(q.ry, lt > B3 - 0.15 ? -0.62 : 0.62, late), sit = seg(lt, B3, B3 + 0.3) * (1 - seg(hit, 0, 0.08)) + seg(hit, 0.75, 1.0) * 0.9, ju = clamp(hit / 0.55), jy = 0.42 * 4 * ju * (1 - ju) * (hit > 0 ? 1 : 0), look = lt > TE + 0.4 && lt < B3 - 0.1, kick = clamp((lt - KK + 0.18) / 0.36), kp = Math.sin(Math.PI * kick);
      wolf.place(q.x, q.z, rs, 1.02, jy); wolf.update(gt, { walk: mv, sit, ...(mv ? nose() : {}), up: mv ? -0.16 : look ? -0.14 : 0, yaw: mv ? 0.34 : lt < T0 ? 0.35 * Math.sin(lt * 1.9) : hit > 0.05 ? 0.5 : 0, pitch: look ? 0.16 : mv ? 0.16 : 0, look: look ? 0.3 : lt < T0 ? Math.sin(lt * 1.9) : hit > 0.05 ? 0.8 : 0, lookY: look ? 0.6 : 0, pawL: kp, eyes: hit > 0 ? 'wide' : lt > B3 ? 'happy' : 'normal', brow: hit > 0 ? 'worried' : look ? 'up' : 0, wag: hit > 0 && hit < 0.8 ? 0 : 1.4, wagAmp: 0.55, tilt: look ? 0.1 * Math.sin(lt * 4) : hit > 0.6 ? 0.18 : 0, earsBack: hit > 0 ? 0.5 * (1 - seg(hit, 0.7, 1.1)) : 0 });
      if (lt > TE - 0.4) { const f = clamp((lt - KK) / 0.8), s = V(c[0] + 0.95, 0, c[1] + 0.85); if (f < 1) put(P.pebble, s.x + 4.2 * f, 2.9 * 4 * f * (1 - f) * 0.5, s.z - 1.2 * f, 1.25 * back(clamp((lt - TE + 0.4) / 0.3))).rotation.z = -f * 14; const e = clamp((lt - TE) / 5); put(P.bug, c[0] - 0.95 - 0.55 * e, 0.06, c[1] + 0.95 + 0.06 * Math.sin(gt * 8), 1.15, -1.2 + 0.2 * Math.sin(gt * 5)); }
      if (lt > B3 - 0.3) { const tb = wolf.pt('butt'), wb = WORLDS.wild.wb; wb.visible = true; wb.position.set(c[0] + 1.15, 0, c[1] - 0.35); wb.scale.setScalar(1.15); const pre = seg(lt, B3, B3 + 0.9); wb.rotation.z = hit < 0 ? -0.95 - 0.35 * pre + 0.02 * Math.sin(gt * 20) * pre : 0.62 * Math.exp(-hit * 2.2) * Math.cos(hit * 15) ; if (hit > 0) shout('啪！', V(c[0] + 1.0, 1.6, c[1]), 130, -60, hit, 96, PK, '#fff', 1.0); if (hit > 0.75) shout('痒痒的…', wolf.pt('crown'), -300, -20, hit - 0.75, 60, '#ffffff', INK); } else WORLDS.wild.wb.visible = false;
      if (kick > 0.4 && lt < KK + 1) shout('走你！', wolf.pt('crown'), 290, 20, lt - KK, 68, Y, INK, 0.9); if (lt > 0.3 && lt < T0 - 0.2) shout('草好高！', wolf.pt('crown'), 290, -10, lt - B1 - 0.5, 60, '#ffffff', INK);
      const tk = lt < B2 - 0.05 ? 0 : lt < k(4) - 0.05 ? 1 : lt < B3 - 0.05 ? 2 : 3; TT(['原因一：*清场*', '转几圈，*把草踩平*', '再看看*地面*', '草太高，*会粘屁股*'][tk], lt + 0.1 - [0, B2, k(4), B3][tk], 108); return mixc(WIDE({ w: 7.9, x: 0, el: 0.26, py: 800 }), WIDE({ w: 7.5, x: 0.05, el: 0.36, py: lerp(765, 812, seg(lt, B3 - 0.1, B3 + 0.4)) }), seg(lt, T0, TE));
    }
    case 'guard': {   // 边转边看 -> 和小松鼠对视 -> 一圈扫视 -> 闻风
      const B1 = b(1), B2 = b(2), B3 = b(3), FZ = B1 + 1.0, cx = -0.95, cz = 0.5, A0 = -0.35, back_ = seg(lt, B2 - 0.55, B2 - 0.3), pk = seg(lt, FZ - 0.35, FZ) * (1 - back_), fr = lt > FZ && lt < B2 - 0.3; park(gt); put(P.tree, 2.75, 0, -0.9, 1); const a = lt < FZ ? A0 + 3.4 * (lt - FZ) : lt < B2 ? A0 : A0 + 6.283 * smooth((lt - B2) / (B3 - B2 - 0.05)), q = circ(a, cx, cz), mv = lt < FZ || (lt > B2 && lt < B3 - 0.1), tt = lt > FZ + 0.2 && lt < FZ + 0.8 ? gt - (lt - FZ - 0.2) : gt, sc = lt > B2, sn = lt > B3 - 0.05;
      dog.place(q.x, q.z, q.ry, 1); dog.update(tt, { walk: mv ? 1 : 0, yaw: fr ? 0.05 : mv ? (sc ? 0.15 : 0.35) : 0.1, ...(sc || fr ? {} : { up: -0.1, sniff: 1, pitch: 0.06 }), eyes: fr || (sc && !sn) ? 'wide' : sn ? 'happy' : 'normal', brow: fr ? 'up' : 0, look: fr ? 0.9 : sc ? 0.5 * Math.sin(lt * 7) : 0, paw: fr ? 0.75 : 0, earsBack: fr ? -0.25 : 0, pitch: sn ? -0.22 : 0, sniff: sn ? 1 : 0, wag: fr ? 0 : 1.6, wagAmp: fr ? 0.02 : 0.6 });
      const sq = put(P.squirrel, lerp(2.75, 1.72, pk), 0, -0.55, pk > 0.01 ? 1.5 : 0, -0.55); sq.rotation.z = 0.1 * pk; sq.userData.update(tt, { wide: fr });
      if (sc && !sn) { put(P.sight, q.x, 0, q.z, 1, q.ry - 1.5708 + 1.5708); } girlBG(gt);
      if (fr) { L(() => { const A = proj(dog.pt('mid').add(V(0.75, 0.05, 0.2))), B = proj(V(1.12, 1.4, -0.4)); ctx.strokeStyle = Y; ctx.lineWidth = 9; ctx.setLineDash([24, 20]); ctx.lineDashOffset = -gt * 90; ctx.globalAlpha = clamp((lt - FZ - 0.1) * 5); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }); shout('！', dog.pt('crown'), -190, -20, lt - FZ - 0.05, 90, PK); shout('！', V(1.6, 2.5, -0.5), -60, -40, lt - FZ - 0.2, 74, '#ff9a3c'); } if (sn) { wind(gt, seg(lt, B3, B3 + 0.3)); shout('安全～', dog.pt('crown'), -250, -20, lt - B3 - 1.2, 66, '#8fe0b0', INK); }
      const tk = lt < B1 + 0.9 ? 0 : lt < B2 - 0.05 ? 1 : lt < B3 - 0.05 ? 2 : 3; TT(['原因二：*放哨*', '这时候*最没防备*', '转一圈，*看一遍*', '再闻闻*风里的味道*'][tk], lt + 0.1 - [0, B1 + 0.9, B2, B3][tk], 108); return mixc(WIDE({ w: 7.9, x: 0.3 }), WIDE({ w: 7.0, x: 0.35, py: 876 }), fr ? seg(lt, FZ, FZ + 0.5) : lt < FZ ? 0 : 1 - seg(lt, B2 - 0.3, B2 + 0.3));
    }
    case 'sign': {   // 爪垫和屁股附近的气味 -> 转着圈留下爪印
      const B1 = b(1), B2 = b(2), cir = lt > B2 - 0.15; park(gt); if (!cir) { dog.place(0.05, 0.5, 1.2, 1.12); dog.update(gt, { walk: 0.55, yaw: -0.55, eyes: 'happy', wag: 1.6, wagAmp: 0.7, tilt: 0.05 * Math.sin(gt * 3) }); if (lt > B1) { const f = lt - B1 - 0.1; [[0.62, 0.95], [0.05, 0.95], [1.0, 0.25]].forEach(([x, z], i) => wisps(V(x - 0.1, 0.1, z), gt + i * 0.4, f - i * 0.12, 2)); wisps(dog.pt('butt').add(V(-0.25, 0.25, 0)), gt + 0.7, f - 0.8, 3, '#ffb03c'); shout('爪垫', V(0.95, 0.35, 0.9), 260, 10, f - 0.1, 66, PK, '#fff', 9, 300); shout('屁股附近', dog.pt('butt'), -290, 30, f - 0.8, 62, '#ff9a3c', '#fff', 9, 300); } }
      else { const u = lt - B2 + 0.15, a = 0.4 + u * 3.9; paws(u / 2.6, 0, 0.45, gt); goCirc(dog, a, 0, 0.45, gt, { up: -0.08, pitch: 0.06, eyes: 'happy', lookY: 0 }); [1, 5, 9, 12].forEach(i => { const [x, z] = pawAt(i, 0, 0.45); wisps(V(x, 0.05, z), gt + i, u - i * 0.19, 1); }); }
      girlBG(gt); TT(cir ? '踩来踩去，*给别的狗留言*' : lt < B1 - 0.05 ? '原因三：*签到*' : '能*散发气味*的地方', cir ? u0(lt, B2) : lt < B1 - 0.05 ? lt + 0.1 : lt - B1, 108); return cir ? WIDE({ w: 7.0, x: 0, el: 0.28, py: 795 }) : mixc(WIDE({ w: 7.5, x: 0.15 }), WIDE({ w: 7.0, x: 0.15, py: 868 }), clamp(lt / B2));
    }
    case 'read': {   // 黑白小狗来读留言
      park(gt); paws(2, 0, 0.45, gt); girlBG(gt); [1, 4, 7, 10, 12].forEach(i => { const [x, z] = pawAt(i, 0, 0.45); wisps(V(x, 0.05, z), gt + i, 1, 1); }); const q = track(lt, [[0, -3.0, 0.1], [1.0, -1.15, 0.2, 1.05]]), sn = seg(lt, 0.95, 1.15) * (1 - seg(lt, 1.7, 1.95)), nod = lt > 2.0 ? Math.abs(Math.sin((lt - 2.0) * 6.5)) : 0; pal.place(q.x, q.z, q.ry, 1.2); pal.update(gt, { walk: q.mv, sniff: sn, up: -0.26 * sn, fwd: 0.16 * sn, pitch: 0.34 * sn + 0.3 * nod, lookY: 0.5 * sn, eyes: lt > 1.95 ? 'happy' : sn ? 'wide' : 'normal', wag: 1.8, wagAmp: 0.7 });
      const a = lt - 1.25; if (a > 0) L(() => { const [x, y] = proj(V(0.75, 1.55, 0.4)), z = back(clamp(a / 0.35)); ctx.save(); ctx.translate(x + 110, y - 20 + 6 * Math.sin(gt * 3)); ctx.scale(z, z); ctx.fillStyle = 'rgba(75,37,80,.2)'; rclip(-290, -128, 580, 270, 60); ctx.fill(); ctx.fillStyle = '#fff'; rclip(-290, -140, 580, 270, 60); ctx.fill(); ctx.beginPath(); ctx.moveTo(-170, 120); ctx.lineTo(-205, 205); ctx.lineTo(-90, 124); ctx.fill(); ctx.drawImage(pic.dog, -270, -112, 210, 210); txt('我来过！', 105, -30, 92, PK); txt('——豆包', 130, 62, 54, INK); ctx.restore(); });
      TT('爪印留言：*我来过*', lt + 0.1, 108); return WIDE({ w: 7.2, x: 0.1, el: 0.26, py: 795 });
    }
    case 'kick': {   // 灌木旁, 后腿往后蹬两下
      const B1 = b(1); park(gt); put(P.bush, -1.95, 0, 1.05, 1.25); const KS = [0.75, 1.25, B1 + 0.25, B1 + 0.75], kk = KS.map(s => lt - s), pu = kk.map(x => x > -0.12 && x < 0.3 ? Math.sin(Math.PI * (x + 0.12) / 0.42) : 0); dog.place(-0.5, 0.1, -1.45, 1.05); dog.update(gt, { eyes: 'happy', wag: 1.6, wagAmp: 0.7, lean: 0.06 * Math.max(...pu), yaw: 0.1 }); dog.legs[2].rotation.x = 1.15 * Math.max(pu[0], pu[2]); dog.legs[3].rotation.x = 1.15 * Math.max(pu[1], pu[3]);
      P.bits.visible = true; P.bits.userData.update(V(0.05, 0.12, 0.25), 1, [lt < B1 ? kk[0] : kk[2], lt < B1 ? kk[1] : kk[3]]); const dg = Math.max(...kk.map(x => x > 0 ? seg(x, 0, 0.3) * (1 - seg(x, 0.9, 1.5)) : 0)); girl.place(2.55 + 0.35 * dg, -0.3, -0.3, 0.95); const G0 = { eyes: 'happy', side: -0.17 * dg, tilt: -0.1 * dg, yaw: -0.3, mouth: 0.45 * dg }; girl.update(gt, G0); girl.update(gt, { ...G0, R: girl.head(0.65, -0.35 + 0.1 * Math.sin(gt * 9), 0.35).lerp(girl.head(0.45, -1, 0.4), 1 - dg), L: girl.head(-0.55, -0.55, 0.55).lerp(girl.head(-0.45, -1, 0.4), 1 - dg) });
      if (lt > B1) for (let i = 0; i < 6; i++) { const u = seg(lt, B1 + 0.2, B1 + 1.6); wisps(V(0.2 + u * (i - 1.5) * 0.75, 0.1 + 0.16 * i * u, 0.5), gt + i * 0.31, lt - B1 - 0.2, 1); }
      kk.forEach((x, i) => { if (x > 0 && x < 0.55) shout(i % 2 ? '噗！' : '噗！', V(0.35, 0.9, 0.3), i % 2 ? 130 : 20, i % 2 ? -90 : -30, x, 76, i % 2 ? Y : '#ffffff', INK, 0.5); }); TT(lt < B1 - 0.05 ? '完事*蹬两脚*' : '把气味*散得更开*', lt < B1 - 0.05 ? lt + 0.1 : lt - B1, 108); return WIDE({ w: 8.5, x: 0.3 });
    }
    case 'crazy': case 'earth': {   // 地球和磁感线
      const E = name === 'earth'; world('stage'); WORLDS.stage.update(gt); setSky('#ffe9cf', '#fff6e6'); const e = put(P.earth, -1.35, 2.0 + 0.06 * Math.sin(gt * 2), -0.4, 1.02 * (E ? 1 : back(clamp((lt + 0.25) / 0.5)))); e.userData.update(gt, { field: E ? 1 : seg(lt, 0.15, 1.2) }); dog.place(2.15, 0.5, -0.4, 1); dog.update(gt, { sit: 1, eyes: E ? 'happy' : 'wide', brow: E ? 0 : 'up', look: -0.8, lookY: -0.5, wag: 1.5, tilt: 0.13 * Math.sin(gt * 2.4) }); if (!E) shout('啊？', dog.pt('crown'), 190, -40, lt - 0.45, 72, PK);
      TT(E ? '地磁场*平稳*的时候' : '原因四：*最离谱*', lt + 0.1, 112); return WIDE({ w: 8.4, x: 0, py: 884 });
    }
    case 'study': {   // 2013 年的研究: 研究人员拿着写字板记
      const B1 = b(1), q2 = k(3); park(gt); sci.place(2.35, -0.35, -0.35, 0.92); const cp = V(1.95, 1.55, 0.3), wr = 0.06 * Math.sin(gt * 13); sci.update(gt, { R: cp.clone().add(V(0.3, -0.08, -0.02)), L: cp.clone().add(V(-0.12 + wr, 0.03, 0.14)), yaw: -0.3, pitch: 0.12, eyes: lt > q2 ? 'happy' : 'open' }); put(P.clip, cp.x, cp.y, cp.z, 1.0, -0.3).rotation.x = -0.3; goCirc(dog, 0.5 + lt * 3.1, -0.7, 0.55, gt, { up: -0.1, pitch: 0.08 }); put(P.compass, -3.0, 0.24, 0.5, 0.62 * back(clamp((lt - 0.4) / 0.4))).rotation.x = 0.35; P.compass.userData.nd.rotation.y = 0.5 * Math.exp(-lt) * Math.sin(lt * 7) + 0.03 * Math.sin(gt * 4);
      const n1 = Math.round(70 * ease((lt - B1) / 0.9)), n2 = Math.round(1893 * ease((lt - q2) / 1.1)); TT(lt < B1 - 0.05 ? '2013年，*捷克和德国*' : lt < q2 - 0.05 ? `观察了*${n1}只狗*` : `记下*${n2}次*便便`, lt < B1 - 0.05 ? lt + 0.1 : lt < q2 - 0.05 ? lt - B1 : lt - q2, 112);
      if (lt > B1) L(() => NINE.forEach((n, j) => { const q = lt - B1 - 0.1 - j * 0.09; disc(pic['n_' + n], W / 2 + (j - 4) * 172, 256, 58, ['#ffe2b8', '#cfe6ff', '#ffd3df'][j % 3], q, 2.0); })); return mixc(WIDE({ w: 8.9, x: 0.05 }), WIDE({ w: 10.4, x: 0.05, py: 880 }), seg(lt, B1 - 0.25, B1 + 0.35));
    }
    case 'north': case 'mess': {   // 俯视: 一排小狗顺着磁感线, 磁场一乱就各朝各的
      const M = name === 'mess', B1 = b(1), m = M ? seg(lt, 0.15, 1.1) : 0; world('park'); WORLDS.park.update(gt); sun.intensity = 2.3; sun.position.set(-4, 11, 5); rowDogs(gt, m); P.flow.visible = true; P.flow.userData.update(gt, m); put(P.compass, -5.75, 0.02, -0.55, 0.85); P.compass.userData.nd.rotation.y = m * (1.5 * Math.sin(gt * 4.1) + 0.9 * Math.sin(gt * 7)) + (M ? 0 : 0.7 * Math.exp(-lt * 1.6) * Math.cos(lt * 8)) + 0.02 * Math.sin(gt * 5);
      if (!M) L(() => { const a = lt - 0.9; if (a < 0) return; const z = ease(a / 0.5), [x, y] = proj(V(5.75, 0, 0)), l = 165 * z + 8 * Math.sin(gt * 5); arrow2(x, y, l); });
      if (M) ROW.forEach((n, i) => { if (i % 2 === 0) qmark(pack[i].pt('crown').add(V(0, 0.55, 0)), lt - 0.9 - i * 0.12, gt + i, 120); });
      const dn = lt - B1 - 0.1; if (M && dn > 0) L(() => { const z = back(clamp(dn / 0.35)), x = 1660, y = 400, u = ease(dn / 1.0); ctx.save(); ctx.translate(x, y + 5 * Math.sin(gt * 2)); ctx.scale(z, z); ctx.fillStyle = 'rgba(75,37,80,.2)'; ctx.beginPath(); ctx.arc(0, 10, 190, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 190, 0, 7); ctx.fill(); const pie = (f, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 168, -Math.PI / 2, -Math.PI / 2 + 6.283 * f); ctx.fill(); }; pie(1, '#e4def0'); pie(0.3 * u, '#9fd6ff'); pie(0.2 * u, '#3f9df5'); ctx.restore(); pill('平稳：两三成', x, y + 205, 52, '#3f9df5', '#fff', dn - 0.4); });
      TT(M ? (lt < B1 - 0.05 ? '磁场一乱，*偏好就没了*' : '平稳的时间*只有两三成*') : '身体朝着*南北方向*', M && lt > B1 - 0.05 ? lt - B1 : lt + 0.1, 108); return raw(0, M && lt > B1 - 0.3 ? lerp(12.6, 14.6, seg(lt, B1 - 0.3, B1 + 0.3)) : 12.6, { py: 625, el: 0.98, z: 0.1, x: M ? 1.1 * seg(lt, B1 - 0.3, B1 + 0.3) : 0 });
    }
    case 'doubt': {   // 研究人员也挠头
      const B1 = b(1); world('lab'); WORLDS.lab.update(gt); sci.place(1.25, -0.2, -0.12, 0.95); const G0 = { yaw: lt < B1 ? -0.1 : -0.3, pitch: lt < B1 ? 0.14 : 0.02, tilt: 0.1 * Math.sin(gt * 1.6), worry: 1 }; sci.update(gt, G0); const cp = V(1.0, 1.5, 0.62); sci.update(gt, { ...G0, R: cp.clone().add(V(0.28, -0.1, -0.04)), L: sci.head(-0.42, 0.34 + 0.05 * Math.sin(gt * 13), 0.18) }); put(P.clip, cp.x, cp.y, cp.z, 0.95, -0.1).rotation.x = -0.35; dog.place(-1.15, 0.5, 0.3, 1.02); dog.update(gt, { sit: 1, eyes: 'wide', brow: 'worried', look: 0.8, lookY: -0.5, tilt: 0.24 * Math.sin(gt * 2.2), wag: 1, wagAmp: 0.4 });
      [[-0.95, 0.12, 130], [0.85, 0.2, 170], [1.3, -0.25, 140]].forEach(([x, y, s], i) => qmark(sci.head(x, y, 0), lt - 0.5 - i * 0.28, gt + i, s)); TT(lt < B1 - 0.05 ? '只是*一项研究*，有人质疑' : '找方向？*还只是猜测*', lt < B1 - 0.05 ? lt + 0.1 : lt - B1, 104); return WIDE({ w: 8.5, x: 0.2 });
    }
    case 'okay': case 'wait': {   // 偶尔多转几圈没事 / 别催它
      const OK = name === 'okay'; park(gt); put(P.ring, -0.85, 0.08, 0.5, 1); const a = 0.3 + lt * 3.6; P.ring.rotation.y = 0.3; P.ring.userData.show((lt * 3.6 / 6.283 + 0.2) % 1); goCirc(dog, a, -0.85, 0.5, gt, { eyes: 'happy', up: -0.08, pitch: 0.06 }); const G0 = { eyes: 'happy', yaw: -0.3, tilt: 0.08 * Math.sin(gt * 2.4), mouth: 0.15 }; girl.place(2.1, -0.25, -0.2, 0.95); girl.update(gt, G0); const h = V(1.4, 1.35, 0.35); girl.update(gt, { ...G0, L: h, R: OK ? girl.head(0.75, -0.25 + 0.06 * Math.sin(gt * 10), 0.4) : girl.head(0.35, -0.85, 0.5) }); leash(h, 0.35); if (OK) shout('没事～', girl.head(0, 0.4, 0), -260, 60, lt - 0.3, 66, '#8fe0b0', INK, 9, 260); else { shout('慢慢选，不急～', girl.head(0, 0.45, 0), -360, 70, lt - 0.3, 58, '#ffffff', INK, 9, 250); heartsAt(girl.head(0, 0.3, 0), lt + 0.6, 5, 0.6); } TT(OK ? '偶尔多转几圈，*没关系*' : '下次它转圈，*别催它*', lt + 0.1, 104); return WIDE({ w: 8.6, x: 0.25 });
    }
    case 'vet': {   // 这些情况找兽医: 狗精神还好, 症状只用花字
      world('clinic'); hemi.intensity = 2.1; setSky('#b9def5', '#e8f6ff'); const TY = 1.13; dog.place(0.0, 0.05, -0.25, 0.92, TY); dog.update(gt, { eyes: lt > k(6) ? 'happy' : 'normal', wag: 1.5, wagAmp: 0.6, look: -0.3, tilt: 0.08 * Math.sin(gt * 1.9), yaw: -0.05 }); const rub = 0.07 * Math.sin(gt * 3.2), v0 = { eyes: Math.sin(gt * 1.1) > -0.2 ? 'happy' : 'open', yaw: -0.35, pitch: 0.16, tilt: 0.05 }; vet.place(1.5, -0.62, -0.3, 0.95); vet.update(gt, v0); vet.update(gt, { ...v0, L: V(0.42, 1.78 + rub, 0.15), R: V(0.62, 1.72 - rub, 0.5) }); girl.place(-1.5, -0.62, 0.3, 0.9); const g0 = { eyes: lt > k(6) ? 'happy' : 'open', yaw: 0.35, pitch: 0.1, tilt: -0.05, worry: lt < k(6) }; girl.update(gt, g0); girl.update(gt, { ...g0, R: petY(dog, gt, 0.06).add(V(-0.18, -0.02, 0)) });
      const cs = [['转很多圈，拉不出', k(0) + 0.3], ['反复蹲下用力', k(2)], ['一蹲就叫', k(3)], ['便里有血或虫', k(4)], ['两三天没拉', k(5)]]; cs.forEach(([s, t0], i) => L(() => { const a = lt - t0; if (a < 0) return; const z = back(clamp(a / 0.35)), x = 330, y = 262 + i * 122, now = i === 4 ? lt < k(6) : lt < cs[i + 1][1]; ctx.save(); ctx.translate(x, y + 3 * Math.sin(gt * 2.4 + i)); ctx.scale(z * (now ? 1.05 : 1), z * (now ? 1.05 : 1)); ctx.fillStyle = 'rgba(75,37,80,.2)'; rclip(-280, -46, 560, 104, 52); ctx.fill(); ctx.fillStyle = now ? '#fff3c4' : '#ffffff'; rclip(-280, -54, 560, 104, 52); ctx.fill(); ctx.fillStyle = '#ff6a6a'; ctx.beginPath(); ctx.arc(-228, -2, 34, 0, 7); ctx.fill(); txt('!', -228, 2, 52, '#fff'); txt(s, -176, 2, s.length > 7 ? 50 : 58, INK, null, 0, 'left'); ctx.restore(); }));
      TT(lt < k(6) - 0.05 ? '这些情况*要留意*' : '尽快*联系兽医*', lt < k(6) - 0.05 ? lt + 0.1 : lt - k(6), 112); return raw(0, 9.2, { sx: 1290, py: 905, el: 0.09 });
    }
    case 'walk': {   // 一身轻松, 继续散步
      const B1 = b(1), g = seg(lt, B1 + 0.5, B1 + 1.1), SP = B1 + 0.7; park(gt, -2.7 * Math.min(lt, SP)); const mv = lt < SP ? 1 : 0, ry = lerp(1.1, 0.05, g); girl.place(-1.35, -0.1, ry + 0.05, 0.97); dog.place(1.05 + 0.15 * Math.sin(lt * 2), 0.45, lerp(1.05, -0.1, g), 1.05); dog.update(gt, { run: lt < SP ? 0.55 : 0, walk: 0, sit: g, eyes: 'happy', mouth: 'tongue', wag: 2.6, wagAmp: 1.0, yaw: -0.35 * (1 - g), tilt: 0.14 * g * Math.sin(gt * 2.5) }); const h = V(-0.5, 1.7 + 0.05 * Math.sin(gt * 8), 0.45); girl.update(gt, { walk: mv ? 1.3 : 0, eyes: 'happy', yaw: -0.4 * (1 - g), tilt: 0.05 * Math.sin(gt * 3), R: h, L: g > 0.3 ? V(-2.2, 2.6 + 0.16 * Math.sin(gt * 9), 0.3) : undefined, mouth: 0.25 * g }); leash(h, 0.45); heartsAt(V(0, 2.5, 0.3), lt + 1, 9, 1.6);
      TT('关注我，*一起读懂狗狗*', lt + 0.1, 108); return mixc(WIDE({ w: 9.0, x: -0.1 }), WIDE({ w: 8.6, x: -0.1 }), g);
    }
    case 'cover': { const wd = W > H; park(1.0); const cx = 0, cz = 0.4; put(P.ring, cx, 0.08, cz, 1.28); P.ring.rotation.y = -0.9; P.ring.userData.show(0.86); dog.place(wd ? -0.05 : -0.05, 0.4, 0.62, 1.02); dog.update(1, { walk: 0.8, yaw: -0.42, eyes: 'wide', brow: 'up', look: 0.1, tilt: 0.16, wag: 1, earsBack: 0 }); put(P.compass, wd ? 1.2 : 1.08, 0.26, wd ? 0.8 : 0.75, wd ? 0.5 : 0.42).rotation.x = 0.5; P.compass.userData.nd.rotation.y = 0.35; return wd ? raw(0, 8.9, { py: 850, el: 0.2 }) : raw(0, 6.0, { py: 965, el: 0.2 }); }
  }
}
const u0 = (lt, B) => lt - B + 0.15;
const girlBG = () => {};   // 这几个镜头只留小狗, 画面更干净
const arrow2 = (x, y, l) => { for (const [c, w] of [[INK, 44], [Y, 24]]) { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x, y - l); ctx.lineTo(x, y + l); for (const s of [-1, 1]) { ctx.moveTo(x - 46, y + s * (l - 46)); ctx.lineTo(x, y + s * l); ctx.lineTo(x + 46, y + s * (l - 46)); } ctx.stroke(); } };

function shoot(name, lt, dur, gt, sh, i, w = W, h = H) { labels = []; reset(); setFx(); const c = setup(name, lt, dur, gt, sh); aim(c, lt, gt, i, w, h); sparkle.material.uniforms.uTime.value = petals.material.uniforms.uTime.value = gt; return render(w, h); }
const rclip = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const img = (id, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.drawImage(pic[id], -s / 2, -s / 2, s, s); ctx.restore(); };
const paper = (gt, a = '#fff3dc', z = '#ffe6d2') => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, z); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); for (let q = 0; q < 26; q++) { ctx.fillStyle = ['#ffd9c0', '#ffe9b0', '#d9ecff', '#dff3da'][q % 4]; ctx.beginPath(); ctx.arc((q * 463) % W, ((q * 397 - gt * 30) % 1160 + 1160) % 1160 - 40, 16 + (q % 4) * 9, 0, 7); ctx.fill(); } };
const two = (A, B, X, sh) => (lt, gt, sh, dur, i) => { const x = X(sh, dur); ctx.drawImage(lt < x ? shoot(A, lt, x, gt, sh, i) : shoot(B, lt - x, dur - x, gt, sh, i), 0, 0); labels.forEach(f => f()); };
// 小图标: 踩平的草 / 眼睛 / 爪印 / 打问号的指南针
const ICON = [
  gt => { ctx.fillStyle = '#8fd868'; ctx.beginPath(); ctx.ellipse(0, 30, 140, 52, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#6fbf4e'; ctx.beginPath(); ctx.ellipse(0, 30, 92, 32, 0, 0, 7); ctx.fill(); ctx.lineCap = 'round'; ctx.lineWidth = 13; for (let i = 0; i < 11; i++) { const s = i < 5 ? -1 : 1, j = i < 5 ? i : i - 6, x = i === 5 ? 999 : s * (78 + j * 15), w = 7 * Math.sin(gt * 3 + i); ctx.strokeStyle = ['#4fa83e', '#65bd50', '#82d063'][i % 3]; ctx.beginPath(); ctx.moveTo(x, 30); ctx.quadraticCurveTo(x, -30, x + s * 14 + w, -80 - (i % 3) * 24); ctx.stroke(); } ctx.strokeStyle = '#a9e88a'; ctx.lineWidth = 9; for (let i = 0; i < 5; i++) { const a = i * 1.256 + gt * 0.8; ctx.beginPath(); ctx.ellipse(0, 30, 62, 20, 0, a, a + 0.7); ctx.stroke(); } },
  gt => { const q = Math.sin(gt * 2.6); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-136, 0); ctx.quadraticCurveTo(0, -140, 136, 0); ctx.quadraticCurveTo(0, 140, -136, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c9802f'; ctx.beginPath(); ctx.arc(46 * q, 0, 56, 0, 7); ctx.fill(); ctx.fillStyle = '#2b1c1c'; ctx.beginPath(); ctx.arc(46 * q, 0, 35, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(46 * q - 15, -18, 14, 0, 7); ctx.fill(); },
  gt => { const s = 1 + 0.05 * Math.sin(gt * 5); ctx.save(); ctx.scale(s, s); ctx.fillStyle = PK; ctx.beginPath(); ctx.ellipse(0, 44, 72, 58, 0, 0, 7); ctx.fill(); for (const [x, y, r] of [[-90, -18, -0.4], [-34, -70, -0.1], [34, -70, 0.1], [90, -18, 0.4]]) { ctx.beginPath(); ctx.ellipse(x, y, 27, 38, r, 0, 7); ctx.fill(); } ctx.restore(); },
  gt => { ctx.fillStyle = '#ffb53c'; ctx.beginPath(); ctx.arc(0, 0, 128, 0, 7); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(0, 0, 104, 0, 7); ctx.fill(); ctx.save(); ctx.rotate(0.6 * Math.sin(gt * 2.2)); for (const [c, s] of [['#f0444f', -1], ['#b9c4d8', 1]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(0, s * 88); ctx.lineTo(22, 0); ctx.fill(); } ctx.restore(); txt('？', 30, 4, 130, Y, INK, 20); },
];
const SPECIAL = {
  north: two('earth', 'north', sh => sh.beats[1] - 0.05),
  sum(lt, gt, sh) { paper(gt, '#fff3dc', '#ffe8d2'); topTitle('转圈可能在*干这4件事*', lt + 0.1, 104); [['踩平', '#dff3da'], ['放哨', '#ffe9c2'], ['签到', '#ffdbe5'], ['对方向？', '#d8ecff']].forEach(([s, bg], i) => { const a = lt - sh.beats[i] + 0.05, x = 282 + i * 452, y = 520 + 6 * Math.sin(gt * 2 + i); if (a < 0.05) { ctx.fillStyle = 'rgba(255,255,255,.55)'; rclip(x - 206, y - 280, 412, 560, 56); ctx.fill(); txt('？', x + 20, y, 170, '#f3cdb4'); } if (a < 0) return; const now = i === 3 || lt < sh.beats[i + 1], z = back(clamp(a / 0.38)) * (now ? 1.04 : 1); ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.fillStyle = 'rgba(75,37,80,.16)'; rclip(-206, -268, 412, 560, 56); ctx.fill(); ctx.fillStyle = '#fff'; rclip(-206, -280, 412, 560, 56); ctx.fill(); ctx.fillStyle = bg; rclip(-186, -260, 372, 390, 42); ctx.fill(); ctx.save(); ctx.translate(0, -65); ICON[i](gt); ctx.restore(); txt(s, s.length > 3 ? 14 : 0, 207, 78, INK); ctx.restore(); }); },
};

window.renderAt = gt => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--; const sh = SHOTS[i], lt = gt - sh.t0, dur = sh.t1 - sh.t0;
  if (SPECIAL[sh.name]) SPECIAL[sh.name](lt, gt, sh, dur, i); else { ctx.drawImage(shoot(sh.name, lt, dur, gt, sh, i), 0, 0); labels.forEach(f => f()); }
  txt('动画演绎，仅供科普参考', W - 36, 42, 28, 'rgba(255,255,255,0.95)', 'rgba(75,37,80,0.65)', 6, 'right'); caption(gt);
  if (gt > TL.dur - 0.7) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 0.7) / 0.7)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.94);
};
// 封面: 0 = 16:9, 1 = 3:4 (1080x1440, 标题和整只狗都在正中 607x810 内)
window.renderCover = n => { [W, H] = n ? [1080, 1440] : [1920, 1080]; out.width = W; out.height = H; ctx.drawImage(shoot('cover', 5, 9, 1.0, { beats: [0], caps: [0] }, 0), 0, 0);
  if (n) { rich('狗狗便便前', W / 2, 382, 104, 560, INK, 32, '#ffffff', Y); rich('*为什么转圈？*', W / 2 + 12, 496, 94, 575, INK, 32, '#ffffff', Y); pill('解密奇怪仪式', W / 2, 1072, 50, PK, '#fff', 9); }
  else { rich('狗狗便便前', W / 2, 112, 134, 760, INK, 38, '#ffffff', Y); rich('*为什么转圈？*', W / 2 + 14, 262, 126, 770, INK, 40, '#ffffff', Y); pill('解密奇怪仪式', W / 2, 1000, 66, PK, '#fff', 9); }   // 抖音裁成正中 1440x1080, 主页方格再裁成正中 810x1080: 都要完整
  const u = out.toDataURL('image/jpeg', 0.95); [W, H] = [1920, 1080]; out.width = W; out.height = H; return u; };
window.READY = true;
