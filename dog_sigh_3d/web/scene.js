// 竖屏 3D《狗狗为什么会叹气？》 — 方块狗 + 圆脸毛绒主人 + three.js + 2D 花字/字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { renderer, scene, camera, render, hemi, sun, sky, setSky } from './stage.js';
import { clamp, smooth, lerp, back, std, mesh, heartTex, makeSparkles } from './lib.js';
import { makeBlockDog } from './blockdog.js';
import { cast } from './people.js';
import { makeRoom, makeMeadow, makeLab } from './room.js';
import { makeBall, makeClip, bx } from './props.js';
import { makeMouse, makeStage, makeSacs, makeClinic, makeDoor, makeHook, makeLead, makeDesk, makeStool, makeCarton, makeScrap, makeLabTable } from './sets.js';

const W = 1080, H = 1920, FONT = '"Noto Sans SC"', TL = await (await fetch('/timeline.json')).json();
await document.fonts.load(`900 80px ${FONT}`, [...new Set((await (await fetch('/web/scene.js')).text()).match(/[^\x00-\x7f]/g))].join('') + '0123456789%/' + TL.caps.map(c => c[2] + c[3]).join(''));
const CAPS = TL.caps.map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));
const SHOTS = TL.shots.map(([t0, name, beats], i) => { const t1 = i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur; return { t0, name, beats, t1, caps: CAPS.filter(c => c.t0 >= t0 - 0.11 && c.t0 < t1 - 0.01).map(c => c.t0 - t0) }; });
const INK = '#4b2550', Y = '#ffe14a', PK = '#ff6f9f', GR = '#3fb98a', out = document.getElementById('out'), ctx = out.getContext('2d'), V = (x, y, z) => new THREE.Vector3(x, y, z), seg = (t, a, b) => smooth((t - a) / (b - a));

// ---------------- 场景和演员
const room = makeRoom(), meadow = makeMeadow(), lab = makeLab(), stage = makeStage(), clinic = makeClinic(), WORLDS = { room, meadow, lab, stage, clinic }; scene.add(...Object.values(WORLDS).map(w => w.g));
const dog = makeBlockDog('doubao'), mouse = makeMouse(), girl = cast('owner'), sci = cast('sci'), vet = cast('vet'), sacs = makeSacs();
const P = { ball: makeBall(), clip: makeClip(), door: makeDoor(), hook: makeHook(), lead: makeLead(), desk: makeDesk(), stool: makeStool(), box1: makeCarton(), box2: makeCarton(), box3: makeCarton(), scrap: makeScrap(), table: makeLabTable(), sacs: sacs.g, chest: mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 28), std('#c9d2e0', { metalness: 0.4, roughness: 0.3 })),
  duck: (() => { const g = new THREE.Group(); g.add(bx(0.4, 0.26, 0.5, '#ffd23c', 0, 0.14, 0, 0.11), bx(0.28, 0.26, 0.28, '#ffd23c', 0, 0.36, 0.12, 0.1), bx(0.16, 0.07, 0.14, '#ff9a3c', 0, 0.33, 0.3, 0.03), bx(0.05, 0.06, 0.03, '#2b1c1c', -0.09, 0.41, 0.26, 0.01), bx(0.05, 0.06, 0.03, '#2b1c1c', 0.09, 0.41, 0.26, 0.01)); return g; })(),
  bone: (() => { const g = new THREE.Group(), m = std('#8fc4f5'); g.add(bx(0.5, 0.14, 0.14, m, 0, 0.12, 0, 0.06)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(bx(0.2, 0.2, 0.2, m, x * 0.25, 0.12, z * 0.09, 0.08)); return g; })() };
const actors = [dog, mouse, girl, sci, vet].map(a => a.root); scene.add(...actors, ...Object.values(P));
const tubeM = { red: std('#f0444f'), steth: std('#5b6b86') }, leash = new THREE.Mesh(new THREE.BufferGeometry(), tubeM.red); leash.frustumCulled = false; leash.castShadow = true; scene.add(leash);
const sparkle = makeSparkles(70, [12, 7, 8], '#fff4fa', 0.55, 7, 0.12), petals = makeSparkles(36, [12, 7, 8], '#ffd0dc', 0.8, 11, -0.3); scene.add(sparkle, petals);
const hearts = [...Array(12)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); return s; });
const airM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef8ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.82 }), airs = [...Array(36)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), airM); scene.add(m); return m; }); let airN = 0;
const put = (o, x, y, z, s = 1, ry = 0) => { o.visible = s > 0.001; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(Math.max(s, 0.001)); return o; };
function rope(a, b, sag = 0.25, mat = 'red', r = 0.028) { const m = a.clone().lerp(b, 0.5); m.y -= sag; leash.material = tubeM[mat]; leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 24, r, 8); leash.visible = true; }
function heartsAt(p, t, n = 6, sp = 0.7) { if (t < 0) return; hearts.slice(0, n).forEach((h, i) => { const u = (t * 0.42 + i / n) % 1; if (t * 0.42 + i / n < (i / n > 0.01 ? 0.35 : 0)) return; h.visible = true; h.position.set(p.x + sp * Math.sin(i * 2.4 + t * 0.8), p.y + u * 1.3, p.z + 0.4); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.001); }); }
const world = n => { for (const k in WORLDS) WORLDS[k].g.visible = k === n; };
function reset() { actors.forEach(a => { a.visible = false; }); Object.values(P).forEach(o => { o.visible = false; }); leash.visible = false; hearts.forEach(h => { h.visible = false; }); airs.forEach(h => { h.visible = false; }); airN = 0; lab.chair.visible = lab.board.visible = false; hemi.intensity = 2.35; hemi.color.set('#ffffff'); sun.intensity = 2.25; sun.color.set('#fff6ea'); sun.position.set(-4, 9, 8); sun.target.position.set(0, 0, 0); setSky('#79b6f0', '#cfe6fb'); }
function living(t, o = {}) { world('room'); room.update(t, o.on ?? 0.25, { mode: o.mode || 'day' }); room.sofa.visible = o.sofa !== false; room.sofa.position.set(o.sx ?? 0, 0, -2.55); room.bed.visible = !!o.bed; room.bed.scale.setScalar(o.bs ?? 0.86); if (o.bed) room.bed.position.set(...o.bed); room.lamp.visible = o.lamp !== false; room.lamp.position.set(o.lx ?? 2.15, 0, -2.7); room.win.visible = o.win !== false; room.win.position.x = o.wx ?? -0.9; room.win.position.y = 3.3; room.shelf.visible = false; room.plant.visible = o.plant !== false; room.plant.position.set(o.px ?? -2.2, 0, -2.6); room.pics.position.x = o.picx ?? -0.9; room.pics.visible = !!o.pics; room.rug.position.set(o.rx ?? 0, 0, 0.3); }
const warm = () => { hemi.intensity = 2.15; hemi.color.set('#fff3e8'); sun.intensity = 1.9; sun.color.set('#ffe4c2'); sun.position.set(5, 7, 7); };

// ---------------- 叹气: 先慢慢鼓起来, 停半秒, 再长长地呼出去 (闭着嘴, 从鼻子出气). b = 胸口鼓起, e = 正在呼气, u = 呼气进度
function sigh(t, ...starts) { let b = 0, e = 0, u = -1; for (const s of starts) { const q = t - s; if (q < 0 || q > 3.4) continue; b = smooth(q / 0.95) * (1 - smooth((q - 1.35) / 1.15)) - 0.16 * Math.sin(Math.PI * clamp((q - 2.1) / 1.2)); u = (q - 1.35) / 1.5; e = u > 0 && u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.7)) : 0; } return { b, e, u }; }
const S = (s, o = {}) => ({ breath: s.b, puff: 0.62 * s.e, ...o, up: (o.up || 0) + 0.09 * s.b - 0.03 * s.e, pitch: (o.pitch || 0) - 0.13 * s.b + 0.05 * s.e, earsBack: (o.earsBack || 0) + 0.3 * s.e });
const LIE = { lie: 1, up: -0.36, fwd: 0.18 };   // 趴着, 下巴搭在爪子上
function blow(from, dir, s, k = 1) { if (s.u <= 0 || s.u >= 1.25) return; for (let i = 0; i < 9; i++) { const q = s.u * 1.5 - i * 0.085; if (q <= 0 || q >= 1) continue; const m = airs[airN++ % 36], r = k * (0.035 + 0.1 * q) * Math.sin(Math.PI * Math.min(1, q * 1.05)); m.visible = r > 0.002; m.position.copy(from).addScaledVector(dir, k * (0.08 + 0.95 * ease(q))); m.position.y += k * (0.05 * Math.sin(i * 2.1) + 0.12 * q * q); m.position.x += k * 0.07 * Math.sin(i * 1.7); m.scale.setScalar(Math.max(r, 0.001)); } }
const snout = (d, y = -0.12) => { const n = d.pt('nose'), m = d.pt('mid'), v = n.clone().sub(m); v.y = -0.05; return [n.clone().add(V(0, y * d.root.scale.x, 0)), v.normalize()]; };
const dogBlow = (s, k = 1) => { const [a, b] = snout(dog); blow(a, b, s, k); };
const ai = (p, dx, dy, a, s = '唉～', size = 62) => { L(() => { if (a < 0) return; const [x, y] = proj(p); pill(s, x + dx, y + dy, size, '#ffffff', INK, a, -0.05); }); };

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


// ---------------- 小图 (开场前渲好, 透明底)
const pic = {};
function portrait(id, setup, cy, size) { reset(); world(''); sky.visible = sparkle.visible = petals.visible = false; setup(); renderer.setSize(420, 420, false); renderer.setClearColor(0, 0); camera.aspect = 1; const d = size / 2 / Math.tan(Math.PI / 12); camera.position.set(0, cy + 0.1, d); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix(); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = c.height = 420; c.getContext('2d').drawImage(renderer.domElement, 0, 0); pic[id] = c; sky.visible = sparkle.visible = petals.visible = true; }
for (const [k, e] of [['half', 'half'], ['round', 'wide']]) portrait(k, () => { dog.place(0, -0.4, 0); dog.update(1, { look: 0, eyes: e, brow: e === 'wide' ? 'up' : 0 }); }, 1.42, 2.15);
portrait('lead', () => put(P.lead, 0, 1.2, 0), 0.62, 1.5);
renderer.setSize(W, H, false);

const petY = (d, t, k = 0.13) => { const p = d.pt('crown'); p.x += k * Math.sin(t * 5); p.y += 0.09 + 0.02 * Math.cos(t * 10); return p; };
const nap = (t, s, land) => {   // 小纸屑: 被呼气吹起来, 飘一圈又落下
  const [n, v] = snout(dog, -0.3), o = P.scrap, u = clamp(s.u * 1.5 / 2.3 + 0); put(o, n.x, 0.05, n.z, 1.25); const f = s.u > 0 ? clamp(s.u / 1.7) : 0, h = Math.sin(Math.PI * Math.pow(f, 0.6)); o.position.set(n.x + 0.42 + 0.35 * h + v.x * (0.2 + 0.55 * h) + 0.22 * Math.sin(f * 9) * h, land + 1.05 * h, n.z + v.z * (0.2 + 0.3 * h) + 0.05); o.rotation.set(-1.2 + f * 9 * (h > 0 ? 1 : 0) * h, 0.4 + 3 * f, h * Math.sin(t * 7)); };
// ---------------- 分镜. 返回镜头; lt = 镜头内时间, b(i) = 第 i 句开始, k(i) = 第 i 行字幕开始
function setup(name, lt, dur, gt, sh) {
  reset(); const b = i => sh.beats[i] ?? 99, k = i => sh.caps[i] ?? 99;
  switch (name) {
    case 'sigh': case 'cover': {
      const cv = name === 'cover', s = cv ? { b: 0.35, e: 0.35, u: 0.42 } : sigh(lt, -0.55, k(2) - 0.35); living(gt, { bed: [0.02, 0, 0.0], bs: 0.98, sx: -0.3, lx: 1.75, wx: -1.2, on: 1.1, plant: false }); warm();
      dog.place(cv ? -0.02 : -0.14, cv ? -0.1 : -0.22, cv ? 0.22 : 0.52, 1.02, 0.2); dog.update(gt, S(s, { ...LIE, eyes: cv ? 'wide' : s.e > 0.25 ? 'half' : lt < 2.3 || lt > k(3) + 0.2 ? 'normal' : 'half', brow: cv ? 'up' : 0, look: cv ? 0.1 : 0.1, lookY: cv ? -1 : 0, yaw: cv ? -0.1 : -0.26, tilt: 0.05, wag: 0.3, wagAmp: 0.15, tailDown: 0.4 })); dogBlow(s, 1.05); nap(gt, s, 0.42);
      if (cv) { P.scrap.visible = false; return cam(0.0, 3.35, { z: 0.6, py: 1395, el: 0.17 }); }
      L(() => { if (lt < k(2) - 0.1) { const a = lt + 0.35; ctx.save(); ctx.translate(W / 2, 300); const q = 1 + 0.03 * Math.sin(lt * 5); ctx.scale(q, q); ctx.translate(-W / 2, -300); title(['*唉——*'], a, 300, 230); ctx.restore(); if (lt > 1.6) title(['狗也会*叹气*？'], lt - 1.6, 500, 118); } else { title(['*唉——*'], lt - k(2), 300, 230); if (lt > k(3) - 0.1) title(['像刚下班的*打工人*'], lt - k(3), 500, 96); } });
      return mixc(cam(0.12, 3.6, { z: 0.5, el: 0.2 }), cam(0.16, 2.95, { z: 0.6, el: 0.17 }), lt / dur);
    }
    case 'lungs': {
      world('stage'); stage.update(gt); setSky('#ffe3c2', '#fff3e0'); const s = sigh(lt, 0.7, 3.5), x = seg(lt, 0.5, 1.3); dog.place(0.42, -0.1, -0.98, 1.06); dog.update(gt, S({ ...s, b: s.b + 0.12 * Math.sin(gt * 2.6) }, { sit: 0.85, xray: x, yaw: 0.5, look: -0.2, tilt: 0.05, eyes: s.e > 0.3 ? 'happy' : 'normal', wag: 0.5 })); dogBlow(s);
      L(() => { title(['先是身体的', '*本能*'], lt - 0.05, 290, 132); const a = lt - k(3); if (a > 0) { const p = dog.body.localToWorld(V(0.3, 0.12, 0.36)), [x, y] = proj(p); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; const e = ease(a / 0.35), X = lerp(x, x + 170, e), Yy = lerp(y, y - 210, e); ctx.beginPath(); ctx.moveTo(x + 20, y - 30); ctx.lineTo(X, Yy); ctx.stroke(); pill('肺泡在这里', Math.min(860, X), Yy - 30, 52, PK, '#fff', a - 0.2); } });
      return mixc(cam(0.05, 3.5, { z: 0 }), cam(0.1, 3.05, { z: 0 }), lt / dur);
    }
    case 'sacs': {
      world('stage'); stage.update(gt); setSky('#ffe3c2', '#fff3e0'); const B1 = b(1), w = clamp((lt - B1 - 0.35) / 1.5), fl = [0, 1, 0, 1, 0, 1, 0, 1, 1, 0].map((q, i) => { const d = q * seg(lt, 0.5 + i * 0.12, 2.0 + i * 0.12), r = clamp((lt - B1 - 0.75 - i * 0.05) / 0.55); return r > 0 ? d * (1 - back(r, 2.6)) : d; });
      put(P.sacs, 0, 1.62, 0, 1.0); sacs.update(gt, fl);
      if (w > 0 && w < 1) for (let i = 0; i < 30; i++) { const q = w * 1.9 - i * 0.03; if (q <= 0 || q >= 1) continue; const m = airs[airN++ % 36], side = Math.sin(i * 2.7), sp = Math.max(0, q - 0.42) * 2.4; m.visible = true; m.position.set(side * (0.1 + sp * 1.1), 4.0 - 2.9 * q, 0.55 + 0.2 * Math.cos(i * 1.9)); m.scale.setScalar(0.09 * Math.sin(Math.PI * q) + 0.001); }
      const s2 = w > 0 && w < 1; L(() => { if (lt < B1 - 0.05) title(['呼吸浅', '肺泡会*瘪下去*'], lt - 0.05, 270, 122); else { title(['叹一口', '重新*撑开*！'], lt - B1, 270, 132); } if (s2) { ctx.strokeStyle = 'rgba(140,205,255,.9)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = 340 + i * 100, q = (w * 2.4 + i * 0.17) % 1, y0 = 560 + 260 * q; ctx.globalAlpha = Math.sin(Math.PI * q); ctx.beginPath(); ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + 22, y0 + 50, x, y0 + 100); ctx.stroke(); } ctx.globalAlpha = 1; } });
      return cam(0, 3.55, { z: 0, el: 0.05, py: 1370 });
    }
    case 'mouse': {
      world('lab'); lab.update(gt); const B1 = b(1), B2 = b(2), B3 = b(3), z = seg(lt, B1 - 0.1, B1 + 1.1), x = seg(lt, B1 + 0.6, B1 + 1.4), s = sigh(lt, 0.0, B1 + 0.75, B2 - 0.35); put(P.table, 0, 0, 0); const lit = 10 * (lt < B3 ? seg(lt, B1 + 1.2, B1 + 2.4) : 1 - clamp((lt - B3 - 0.2) / 1.5)), off = lt > B3 + 0.1;
      const q = off ? { b: 0.06 * Math.sin(gt * 3), e: 0, u: -1 } : s; mouse.place(-0.32, 1.07, 0.18, lerp(0.35, 0.95, z), 1.0); mouse.update(gt, { breath: q.b, out: q.e, xray: x, lit, flare: q.e, eyes: q.e > 0.25 ? 'happy' : 'normal', yaw: lerp(0, -0.12, z), tilt: off ? 0.1 * Math.sin(lt * 1.6) : 0.05 }); { const n = mouse.pt('nose'), v = V(Math.sin(mouse.root.rotation.y), -0.05, Math.cos(mouse.root.rotation.y)); blow(n, v, q, 0.62); }
      sci.place(0.95, -1.15, -0.35, 1.0); const c0 = V(0.72, 1.85, -0.62); sci.update(gt, { R: c0.clone().add(V(0.26, -0.16, 0)), L: c0.clone().add(V(-0.26, -0.16, 0)), pitch: 0.16, yaw: -0.25, eyes: q.e > 0.3 ? 'happy' : 'open', browUp: 0.5 }); const cp = put(P.clip, c0.x, c0.y, c0.z + 0.02, 0.95, -0.3); cp.rotation.x = -0.35;
      if (q.e > 0.05 && z < 0.4) ai(mouse.pt('above'), -90, -10, s.u * 1.5);
      L(() => { const nn = clamp((lt - B2) / 1.7); if (lt < B1 - 0.05) title(['*2016年*', '《自然》杂志的研究'], lt - 0.05, 270, 112); else if (lt < B2 - 0.05) { title(['脑干里有一小群', '*管叹气*的细胞'], lt - B1, 270, 112); if (lt > B1 + 1.7) { const [x, y] = proj(mouse.pt('stem')), e = ease((lt - B1 - 1.7) / 0.35); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -gt * 50; ctx.beginPath(); ctx.arc(x, y, lerp(190, 120, e), 0, 7); ctx.stroke(); ctx.setLineDash([]); } } else if (lt < B3 - 0.05) { title(['老鼠每小时约叹', `*${Math.max(1, Math.round(40 * ease(nn)))}次*`], lt - B2, 270, 118); } else title(['关掉这群细胞', '*几乎不叹了*'], lt - B3, 270, 122); });
      return mixc(cam(0.1, 3.55, { fy: 1.07, z: 0, py: 1270, el: 0.1 }), cam(-0.36, 1.75, { fy: 1.07, z: 0.1, py: 1290, el: 0.08 }), z);
    }
    case 'p0': case 'p1': case 'p2': {   // 三格: 小白鼠 / 狗 / 主人, 各叹一口气
      const s = sigh(lt, 0.15, 3.35);
      if (name === 'p0') { world('stage'); stage.update(gt); setSky('#ffe3c2', '#fff3e0'); mouse.place(0.1, 0, 0, 0.45, 1.25); mouse.update(gt, { breath: s.b, out: s.e, eyes: s.e > 0.25 ? 'happy' : 'normal' }); blow(mouse.pt('nose'), V(0.5, 0, 0.85), s, 0.9); return cam(0.05, 6.4, { fy: 1.62, z: 0, py: 960, el: 0.04 }); }
      if (name === 'p1') { living(gt, { sx: 0.2, wx: 0.2, plant: false, lx: 2.6 }); dog.place(-0.12, 0, 0.62, 1.05); dog.update(gt, S(s, { ...LIE, yaw: -0.25, eyes: s.e > 0.2 ? 'half' : 'normal', look: 0, wag: 0.4, wagAmp: 0.2 })); dogBlow(s); return cam(0.1, 5.0, { fy: 0.92, z: 0.5, py: 960, el: 0.12 }); }
      living(gt, { sx: 0.1, wx: 0.2, plant: false, lx: 2.6 }); girl.place(0, -2.2, 0.1, 0.95, 0.88); const up_ = seg(lt, 0.15, 1.1) * (1 - seg(lt, 1.5, 2.6)), hd = girl.head(0, 0.5, 0); girl.update(gt, { pose: 'sit', breath: s.b, L: V(lerp(-0.75, -0.62, up_), lerp(1.2, 3.2, up_), -1.7), R: V(lerp(0.75, 0.62, up_), lerp(1.2, 3.2, up_), -1.7), eyes: s.e > 0.1 || up_ > 0.5 ? 'happy' : 'open', mouth: 0.6 * s.e, pitch: -0.1 * s.b + 0.12 * s.e, tilt: 0.08 * s.e }); blow(girl.head(0, -0.18, 0.5), V(0.25, -0.1, 0.95), s, 0.9); return cam(0, 5.6, { fy: 2.05, z: -2, py: 960, el: 0.04 });
    }
    case 'eyeL': case 'eyeR': {
      living(gt, { sx: 0, plant: false, lamp: false, wx: name === 'eyeL' ? -1.5 : 1.2 }); const h = name === 'eyeL', bl = Math.max(0, 1 - Math.abs(lt - 3.95) / 0.1); dog.place(0, 0.1, h ? 0.16 : -0.16, 1.0); dog.update(gt, { sit: 1, ph: 1.65 - (gt % 3.3) + 0.0, eyes: bl > 0.3 ? 'sleep' : h ? 'half' : 'wide', brow: h ? 0 : 'up', look: 0, yaw: 0, tilt: (h ? 0.07 : -0.05) + 0.03 * Math.sin(gt * 1.7), earsBack: h ? 0.35 : 0, wag: 0.6 }); const c = cam(0, lerp(1.62, 1.42, seg(lt, 0, dur)), { fy: 1.38, z: 0.7, py: 1030, el: 0.03 }); return c;
    }
    case 'cozy': {
      living(gt, { sx: 0.2, bed: false, lx: 2.3, on: 0.9 }); warm(); const B1 = b(1), d = seg(lt, k(1) - 0.1, k(1) + 0.9), s = sigh(lt, B1 + 0.45); dog.place(0.42, 0.35, lerp(-0.25, 0.32, d), 1.0);
      dog.update(gt, S(s, { sit: 1 - d, lie: d, up: -0.36 * d, fwd: 0.18 * d, eyes: lt < k(1) ? 'happy' : lt > B1 - 0.3 ? 'half' : 'happy', look: 0, lookY: 0.2, yaw: lerp(0.05, -0.14, d), tilt: lerp(0.12 * Math.sin(gt * 3), 0.06, d), earsBack: 0.45, wag: lerp(1.2, 0.35, d), wagAmp: 0.4, mouth: lt < k(1) - 0.2 ? 'tongue' : 'w' })); dogBlow(s);
      girl.place(-0.86, -0.25, 0.5, 0.95); const chin = dog.pt('cheekL').add(V(-0.03, -0.24 + 0.05 * Math.sin(gt * 9), 0.2)), top = petY(dog, gt, 0.1).add(V(-0.12, 0, 0)); girl.update(gt, { pose: 'kneel', R: chin.lerp(top, d), L: V(-0.95, 0.62, 0.55), eyes: 'happy', lean: lerp(0.16, 0.42, d), yaw: 0.25, pitch: 0.16, tilt: 0.06 });
      if (s.u > 0.1) heartsAt(dog.pt('above').add(V(0.1, -0.5, 0)), s.u * 1.5 + (s.u > 1 ? 0 : 0), 6, 0.6); if (s.u > 0) ai(dog.pt('above'), 160, 120, s.u * 1.5);
      L(() => title(lt < B1 - 0.05 ? ['摸得好*舒服*'] : ['*半眯*：真舒服'], lt < B1 - 0.05 ? lt - 0.05 : lt - B1, 320, 138)); return mixc(cam(-0.05, 3.7, { z: 0.2 }), cam(0.2, 3.15, { z: 0.4, el: 0.13 }), seg(lt, k(1), B1 + 0.8));
    }
    case 'wait': {
      living(gt, { sofa: false, wx: -3.4, lamp: false, plant: false }); const B1 = b(1), w = clamp(lt / 1.7), sit = lt > 1.95, s = sigh(lt, 1.95, B1 + 1.5); put(P.hook, -0.35, 3.05, -3.7, 1.15); put(P.lead, -0.35, 2.98, -3.46, 1.05).rotation.z = 0.05 * Math.sin(gt * 1.6); put(P.desk, 1.72, 0, -1.55, 1.08); put(P.stool, 0.78, 0, -1.55, 1.0);
      if (!sit) { girl.place(lerp(-1.5, 0.62, w), lerp(-2.4, -1.5, w), 1.4, 0.95); girl.update(gt, { walk: 1, eyes: 'open', yaw: -0.25 }); } else { girl.place(0.78, -1.55, 1.12, 0.95, 0.88); girl.update(gt, { pose: 'sit', L: V(1.42, 1.62, -1.3 + 0.03 * Math.sin(gt * 13)), R: V(1.42, 1.62, -1.75 + 0.03 * Math.cos(gt * 15)), lean: 0.06, pitch: 0.12, yaw: 0.05 }); }
      dog.place(-0.58, 0.75, 0.62, 1.0); dog.update(gt, S(s, { ...LIE, eyes: 'wide', brow: 'worried', look: lt < 1.9 ? lerp(-0.6, 0.9, w) : 0.95, lookY: -0.75, yaw: lerp(-0.45, -0.2, w), tilt: -0.08, wag: lt < 1.2 ? 1.4 : 0.2, wagAmp: 0.25, tailDown: lt > 2 ? 0.7 : 0, mouth: lt > 2 ? 'frown' : 'w', earsBack: lt > 2 ? 0.35 : 0 })); dogBlow(s);
      if (s.u > 0) ai(dog.pt('above'), -150, 90, s.u * 1.5);
      L(() => { title(lt < B1 - 0.05 ? ['眼睛*睁圆*'] : ['说好的*出门*呢？'], lt < B1 - 0.05 ? lt - 0.05 : lt - B1, 280, 132); const a = lt - B1 - 0.5, pop = lt - B1 - 3.4, [x0, y0] = proj(dog.pt('above')); if (a > 0 && pop < 0.35) { const x = 300, y = 610 + 6 * Math.sin(gt * 2.2), z = back(clamp(a / 0.45)) * (1 + 0.35 * clamp(pop / 0.16)); ctx.save(); ctx.globalAlpha = 1 - clamp(pop / 0.18); for (let i = 0; i < 2; i++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lerp(x, x0 + 20, 0.55 + i * 0.25), y + 170 + i * 55, 24 - i * 9, 0, 7); ctx.fill(); } ctx.translate(x, y); ctx.scale(z, z); const cl = g => { ctx.beginPath(); for (let q = 0; q < 11; q++) { const an = q / 11 * 6.283, cx = Math.cos(an) * 150, cy = Math.sin(an) * 82; ctx.moveTo(cx + 62 + g, cy); ctx.arc(cx, cy, 62 + g, 0, 7); } ctx.rect(-150, -82, 300, 164); }; ctx.fillStyle = '#fff'; cl(12); ctx.fill(); cl(0); ctx.clip(); const g = ctx.createLinearGradient(0, -140, 0, 140); g.addColorStop(0, '#6fc0fa'); g.addColorStop(0.55, '#e3f6ff'); ctx.fillStyle = g; ctx.fillRect(-240, -160, 480, 320); ctx.fillStyle = '#ffd84f'; ctx.beginPath(); ctx.arc(135, -70, 34, 0, 7); ctx.fill(); ctx.fillStyle = '#a6dd84'; ctx.beginPath(); ctx.ellipse(-80, 90, 220, 70, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7fcd62'; ctx.beginPath(); ctx.ellipse(90, 125, 260, 80, 0, 0, 7); ctx.fill(); const by = 36 - 62 * Math.abs(Math.sin(gt * 4)); ctx.fillStyle = '#f0444f'; ctx.beginPath(); ctx.arc(30, by, 36, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(30, by, 36, 0.35, 2.2); ctx.stroke(); ctx.restore(); if (pop > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 13; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const an = i * 0.7, r = 180 + 330 * pop; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.7); ctx.lineTo(x + Math.cos(an) * (r + 46), y + Math.sin(an) * (r + 46) * 0.7); ctx.stroke(); } } } });
      return cam(0.12, 3.95, { z: 0, el: 0.13 });
    }
    case 'rain': {
      living(gt, { mode: 'storm', sofa: false, wx: 0.1, lx: 2.05, on: 1.0, plant: false }); hemi.intensity = 1.95; hemi.color.set('#e2e8ff'); sun.intensity = 1.25; sun.color.set('#dfe6ff'); room.win.position.y = 3.05; const s = sigh(lt, 0.5); put(P.ball, 1.25, 0.17, 0.75, 1, gt * 0.1); dog.place(-0.12, -0.35, 0.78, 1.0); dog.update(gt, S(s, { ...LIE, eyes: s.e > 0.2 ? 'half' : 'bored', look: 0.5, lookY: -0.4, yaw: -0.3, tilt: 0.1, wag: 0.2, wagAmp: 0.12, tailDown: 0.7, mouth: 'w' })); dogBlow(s); if (s.u > 0) ai(dog.pt('above'), -170, 80, s.u * 1.5);
      L(() => title(['*无聊*'], lt - 0.05, 320, 180)); const c = cam(0.08, 3.6, { z: 0 }); return c;
    }
    case 'mess': {
      living(gt, { sx: 0.4, wx: 0.3, lx: 2.3, plant: false }); put(P.box1, -1.15, 0, -0.5, 1.05, 0.3); put(P.box2, -1.05, 0.72, -0.62, 0.72, -0.25); put(P.box3, 1.3, 0, 0.0, 0.9, -0.4); put(P.duck, -0.95, 0, 0.72, 0.95, 0.5); put(P.bone, 1.15, 0, 0.95, 0.95, 0.5); put(P.ball, 0.65, 0.17, 1.15);
      const q = (gt * 0.42) % 2, dir = q < 1 ? 1 : -1, x = dir > 0 ? lerp(-2.6, 2.6, q) : lerp(2.6, -2.6, q - 1); girl.place(x, -1.35, dir * 1.35, 0.95); const gb = V(x + dir * 0.45, 1.55, -1.1); girl.update(gt, { walk: 1.25, eyes: 'open' });
      const s = sigh(lt, 0.0), ya = Math.sin(Math.PI * clamp((lt - 2.75) / 1.5)), li = lt > 4.35; dog.place(0.08, 0.3, 0.1, 0.98); dog.update(gt, S(s, { sit: 1, open: 0.8 * Math.pow(Math.max(0, ya), 0.7), eyes: ya > 0.3 ? 'sleep' : 'normal', brow: 'worried', mouth: li ? 'lick' : 'frown', earsBack: 0.75, look: li ? 0.8 * Math.sin(gt * 2.2) : -0.6, pitch: -0.2 * Math.max(0, ya), wag: 0.3, wagAmp: 0.15, tailDown: 0.8, yaw: 0.06 })); dogBlow(s); if (s.u > 0 && s.u < 1) ai(dog.pt('above'), 200, 40, s.u * 1.5, '唉～', 56);
      L(() => { title(['有点*紧张*'], lt - 0.05, 290, 150); [['叹气', 215, 0.5], ['打哈欠', 520, 2.8], ['舔嘴唇', 845, 4.35]].forEach(([w, x, t0]) => pill(w, x, 470, 56, '#ffffff', INK, lt - t0)); }); return cam(0.05, 3.7, { z: 0.1 });
    }
    case 'learn': {
      living(gt, { sx: 0, lx: 2.35, px: -2.3 }); const B1 = b(1), s = sigh(lt, -0.1), p = seg(lt, 1.7, 2.3); dog.place(0.5, 0.05, 0.28, 0.96); dog.update(gt, S(s, { ...LIE, eyes: lt < 1.7 ? 'half' : lt > B1 - 0.35 ? 'peek' : 'sleep', look: 0, yaw: -0.05, tilt: 0.06 + (lt > B1 ? 0.05 * Math.sin(gt * 6) : 0), wag: lt > B1 - 0.35 ? 1.7 : 0.4, wagAmp: 0.6, blush: 1 })); dogBlow(s); if (s.u > 0 && lt < 2.6) ai(dog.pt('above'), 170, 110, s.u * 1.5);
      girl.place(-0.72, -1.5, 0.42, 0.95, 0.88); room.sofa.position.z = -1.95; girl.update(gt, { pose: 'sit', lean: 0.1 + 0.62 * p, R: V(-0.15, 1.35, -0.75).lerp(petY(dog, gt, 0.12), p), L: V(-1.05, 1.3, -0.8), eyes: p > 0.5 ? 'happy' : lt > 1.0 ? 'shock' : 'open', yaw: 0.25, pitch: 0.16, twist: 0.12 * p, talk: p > 0.6 && lt < B1 });
      L(() => { const a = lt - B1; if (a <= 0) title(['一叹气，就有人*摸*'], lt - 0.05, 300, 108); else { title(['*学会了！*'], a, 270, 170); const [x, y] = proj(dog.pt('cheekR')), q = back(clamp((a - 0.05) / 0.3)) * (1 - seg(a, 1.6, 1.9)); if (q > 0) { ctx.save(); ctx.translate(x + 70, y - 95); ctx.scale(q, q); ctx.rotate(gt * 0.9); ctx.fillStyle = Y; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 16 : 54, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); } } });
      return mixc(cam(-0.05, 3.7, { z: -0.1, el: 0.14 }), cam(0.12, 3.15, { z: 0.1, el: 0.15 }), seg(lt, B1 - 0.6, B1 + 0.5));
    }
    case 'vet': {
      world('clinic'); clinic.update(gt); const TY = 1.13, l = 0.5 + 0.5 * Math.sin(lt * 1.6); dog.place(0.0, -0.12, 0.12, 0.92, TY); dog.update(gt, { sit: 1, eyes: lt > 11 ? 'happy' : 'normal', look: 0.4 * Math.sin(lt * 0.9), wag: 1.2, wagAmp: 0.5, tilt: 0.06 * Math.sin(gt * 1.3), breath: 0.1 + 0.1 * Math.sin(gt * 2.2), mouth: 'w' }); const c = dog.body.localToWorld(V(0.1, 0.12, 0.86)); c.x += 0.05 * Math.sin(gt * 1.2);
      put(P.chest, c.x, c.y, c.z, 1).rotation.set(1.25, 0, 0); vet.place(1.12, -0.45, -0.55, 1.02); vet.update(gt, { L: c.clone().add(V(0.09, -0.01, 0.06)), R: V(0.85, 1.35, 0.35), eyes: Math.sin(gt * 0.9) > 0.5 ? 'happy' : 'open', yaw: -0.2, pitch: 0.12, lean: 0.12, tilt: -0.05, talk: lt > b(1) && lt < b(3) }); rope(vet.p.tor.localToWorld(V(0, 0.42, 0.4)), c.clone().add(V(0.02, 0, 0.03)), 0.28, 'steth', 0.026);
      girl.place(-1.12, -0.45, 0.55, 0.95); girl.update(gt, { R: dog.pt('back').add(V(-0.12, 0.12 + 0.03 * Math.sin(gt * 4), 0.05)), L: undefined, yaw: 0.15, pitch: 0.1, lean: 0.08, eyes: lt < b(1) ? 'happy' : 'open', browUp: 0.6 });
      L(() => { const B1 = b(1), B3 = b(3); if (lt < B1 - 0.05) title(['单纯叹气', '*不用担心*'], lt - 0.05, 270, 138); else if (lt < B3 - 0.05) { title(['这些情况要*当心*'], lt - B1, 215, 108); [['呼吸费力', 300, 385, k(1)], ['喘不上气', 780, 385, k(2)], ['有杂音', 300, 515, k(3)], ['哼哼、碰了就躲', 755, 515, k(4)]].forEach(([s, x, y, t0], i) => pill(s, x, y, 58, ['#ff8a5c', '#ff6f7f', '#f29a2e', '#e8609a'][i], '#fff', lt - t0 - 0.05)); } else { title(['别等', '*尽快联系兽医*'], lt - B3, 270, 138); } });
      return mixc(cam(0.02, 4.15, { fy: TY, z: 0, py: 1310, el: 0.08 }), cam(0.02, 3.8, { fy: TY, z: 0, py: 1310, el: 0.08 }), lt / dur);
    }
    case 'sum': {
      world('stage'); stage.update(gt); setSky('#ffe3c2', '#fff3e0'); const B1 = b(1), K3 = k(3), e = lt < B1 ? 'normal' : lt < K3 ? 'half' : 'wide'; dog.place(0, 0.1, 0, 0.95); dog.update(gt, { sit: 1, eyes: e, brow: e === 'wide' ? 'up' : 0, look: lt < B1 ? 0.3 * Math.sin(lt * 2) : 0, tilt: lt < K3 && lt > B1 ? 0.12 : -0.1 * (lt > K3), wag: 1.3, earsBack: e === 'half' ? 0.35 : 0 });
      L(() => { title(['先*看眼睛*'], lt - 0.05, 240, 140); [['half', 295, '半眯＝满足', '#ffd3df', B1 - 0.1, '#ff6f9f'], ['round', 785, '睁着＝在等你', '#cfe6ff', K3 - 0.1, '#4c9be8']].forEach(([p, x, s, bg, t0, c], i) => { const a = lt - t0; disc(pic[p], x, 540 + 10 * Math.sin(gt * 2 + i * 2), 168 * (1 + 0.12 * Math.sin(Math.PI * clamp(a / 0.4))), bg, lt - 0.25 - i * 0.2, 2.0); pill(s, x, 775, 58, c, '#fff', a - 0.1); const q = back(clamp((a - 0.35) / 0.35)); if (q > 0) { ctx.save(); ctx.translate(x + 150, 405 + 6 * Math.sin(gt * 4)); ctx.scale(q, q); ctx.rotate(0.15 * Math.sin(gt * 5)); if (i) { ctx.drawImage(pic.lead, -95, -95, 190, 190); } else { ctx.fillStyle = '#fff'; hpath(62); ctx.fill(); ctx.fillStyle = PK; hpath(50); ctx.fill(); } ctx.restore(); } }); });
      return cam(0, 4.5, { z: 0.2, py: 1360 });
    }
    case 'door': {
      living(gt, { sofa: false, win: false, lx: 2.6, lamp: false, plant: true, px: -2.05 }); const op = seg(lt, 1.0, 1.7), tk = seg(lt, 0.15, 0.75), j = clamp((lt - 0.7) / 1.6), hopH = 0.42 * Math.abs(Math.sin(j * Math.PI * 3)) * (j < 1 ? 1 : 0); put(P.door, 0.62, 0, -3.72, 1.12); P.door.userData.leaf.rotation.y = -2.0 * op; put(P.hook, -1.05, 2.7, -3.7, 1.0);
      const go = seg(lt, 2.0, dur + 0.5); girl.place(-0.72, lerp(-1.6, -1.9, go), lerp(0.55, 0.75, go), 0.95); const hl = V(-1.02, 2.35, -1.5).lerp(V(-0.15, 1.95 + 0.12 * Math.sin(lt * 14) * (lt < 2.2), -0.85), tk); girl.update(gt, { R: hl, eyes: 'happy', yaw: 0.15, talk: lt > 0.6 && lt < 2, lean: 0.05 }); const h = girl.hand(1); put(P.lead, h.x, h.y - 0.02, h.z + 0.1, 0.9).rotation.z = 0.25 * Math.sin(lt * 14) * tk;
      dog.place(0.55, lerp(0.45, 0.1, go), -0.18, 0.95, hopH); dog.update(gt, { lie: 1 - seg(lt, 0.35, 0.75), up: -0.36 * (1 - seg(lt, 0.35, 0.75)), lean: -0.28 * Math.sin(j * Math.PI * 3) * (j < 1), eyes: lt < 0.35 ? 'wide' : lt < 0.75 ? 'wide' : 'happy', mouth: lt < 0.6 ? 'w' : 'tongue', wag: 2.0, wagAmp: 0.9, perk: 1, look: -0.6, yaw: -0.1, tilt: 0.1 * Math.sin(lt * 9) }); if (lt > 0.8) heartsAt(dog.pt('above').add(V(0, -0.3, 0)), lt - 0.8, 5, 0.6);
      L(() => title(['不如*出去走走*'], lt - 0.05, 320, 138)); return cam(0.0, 3.9, { z: 0, el: 0.1 });
    }
    case 'out': {
      world('meadow'); meadow.update(gt, -lt * 1.7); setSky('#6fb8f7', '#d6efff'); girl.place(-0.72, -0.1, 0.95, 0.95); girl.update(gt, { walk: 1, R: V(-0.05, 1.4 + 0.05 * Math.sin(gt * 6.5), 0.35), yaw: -0.35, eyes: 'happy' }); dog.place(0.85, 0.35, 1.0, 0.92); dog.update(gt, { walk: 1, yaw: -0.5, wag: 1.8, wagAmp: 0.7, eyes: 'happy', mouth: 'tongue' }); rope(dog.pt('neck'), girl.hand(1), 0.3); heartsAt(V(0.3, 2.2, 0.4), lt, 8, 1.1); L(() => title(['关注我', '*一起读懂狗狗*'], lt - 0.05, 280, 132)); return mixc(cam(0.1, 3.75, { z: 0.1, py: 1440 }), cam(0.05, 4.2, { z: 0.1 }), seg(lt, 0, 2.6));
    }
  }
}
function shoot(name, lt, dur, gt, sh, i, w = W, h = H) { labels = []; const c = setup(name, lt, dur, gt, sh); aim(c, lt, gt, i, w, h); sparkle.material.uniforms.uTime.value = petals.material.uniforms.uTime.value = gt; return render(w, h); }
const rclip = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
window.renderAt = gt => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--; const sh = SHOTS[i], lt = gt - sh.t0, dur = sh.t1 - sh.t0, k = j => sh.caps[j] ?? 99;
  if (sh.name === 'three') {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff3dc'); g.addColorStop(1, '#ffe6d2'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); for (let q = 0; q < 26; q++) { ctx.fillStyle = ['#ffd9c0', '#ffe9b0', '#d9ecff', '#dff3da'][q % 4]; ctx.beginPath(); ctx.arc((q * 263) % 1080, ((q * 397 - gt * 30) % 1960 + 1960) % 1960 - 20, 16 + (q % 4) * 9, 0, 7); ctx.fill(); }
    [['p0', 0, '小白鼠', '#ffb3c6'], ['p1', 0.5, '狗狗', '#ffc978'], ['p2', 1.0, '人', '#a9d4ff']].forEach(([n, t0, s, c], j) => { const a = lt - t0, x = 80, y = 262 + j * 372, w = 920, h = 346; if (a < 0) return; const z = back(clamp((a + (j ? 0 : 0.15)) / 0.4)), im = shoot(n, a, 9, gt, sh, 0, w, h); ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(z, z); ctx.fillStyle = c; rclip(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 48); ctx.fill(); rclip(-w / 2, -h / 2, w, h, 38); ctx.clip(); ctx.drawImage(im, -w / 2, -h / 2); ctx.restore(); pill(s, x + 130, y + 58, 56, '#ffffff', INK, a - 0.15); if (a > 1.5) pill('唉～', x + w - 150, y + 72, 58, c, INK, a - 1.5, 0.06); });
    title(['*哺乳动物*都会叹气'], lt - 0.05, 176, 92);
  } else if (sh.name === 'eyes') {
    const o = seg(lt, 0, 0.45); ['eyeL', 'eyeR'].forEach((n, j) => { const im = shoot(n, lt, dur, gt, sh, 0, W / 2, H); ctx.drawImage(im, j * W / 2 + (j ? 1 : -1) * 0, 0); }); ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 7, 0, 14, H); if (lt < sh.beats[1] - 0.05) title(['也带着*情绪*'], lt - 0.05, 300, 140); else title(['窍门：*看眼睛*'], lt - sh.beats[1], 300, 140); pill('半眯', W / 4, 520, 72, PK, '#fff', lt - 0.5); pill('睁圆', W * 3 / 4, 520, 72, '#4c9be8', '#fff', lt - 0.7);
  } else { ctx.drawImage(shoot(sh.name, lt, dur, gt, sh, i), 0, 0); const ls = labels; ls.forEach(f => f()); }
  txt('动画演绎，仅供科普参考', W - 40, 100, 28, 'rgba(255,255,255,0.95)', 'rgba(75,37,80,0.65)', 6, 'right'); caption(gt);
  if (gt > TL.dur - 0.7) { ctx.fillStyle = `rgba(255,255,255,${clamp((gt - TL.dur + 0.7) / 0.7)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.94);
};
window.renderCover = () => { const im = shoot('cover', 5, 9, 1.0, { beats: [0], caps: [0] }, 0); ctx.drawImage(im, 0, 0); rich('狗狗为什么', W / 2, 630, 128, 800, INK, 34, '#ffffff', Y); rich('会*叹气*？', W / 2, 785, 150, 800, INK, 38, '#ffffff', Y); rich('*看眼睛*就知道', W / 2, 1500, 84, 820, INK, 24, '#ffffff', Y); return out.toDataURL('image/jpeg', 0.95); };
window.READY = true;
