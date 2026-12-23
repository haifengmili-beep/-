// 圆脸胖爷爷 (原创) + 小圆鹿 + 红木雪橇
import { THREE, V, clamp, smooth, lerp, std, glow, mesh, group, rbox, ball, cyl, canvasTex, blob, ell, fur, fball, taper, ringGeo, halo, ribbonGeo } from './lib.js';
import { santaHat, makePup, bow } from './dog.js';
const RED = '#d8323a', WHT = '#fffaf2', FL = { len: 0.022, n: 5, freq: 110, bend: [0, 0, 0] }, WF = { len: 0.09, n: 13, freq: 42, curl: 0.7 };
export function makeSanta() {
  const root = group(), body = group(); root.add(body);
  body.add(fur(blob((u, o) => { const k = (u.y + 1) / 2, r = lerp(0.98, 0.6, smooth(k)); o.set(u.x * r, 0.42 + k * 1.5, u.z * r * 0.92); }, 16), RED, FL));
  const hem = fur(ringGeo(0.93, 0.12, 0.9), WHT, WF); hem.position.y = 0.52; hem.scale.z = 0.93; body.add(hem);
  body.add(fur(blob((u, o) => o.set(u.x * 0.12, 1.1 + u.y * 0.55, 0.62 + 0.29 * Math.cos((u.y + 0.45) * 1.2) + u.z * 0.07), 9), WHT, { ...WF, len: 0.05 }));
  const belt = mesh(ringGeo(0.95, 0.085, 1.5), std('#33222a', { roughness: 0.4 })); belt.position.y = 0.9; belt.scale.set(0.985, 1, 0.92); body.add(belt);
  const gd = std('#ffc845', { roughness: 0.25, metalness: 0.35 }), bk = group(rbox(0.36, 0.05, 0.06, gd, 0, 0.12, 0), rbox(0.36, 0.05, 0.06, gd, 0, -0.12, 0), rbox(0.05, 0.28, 0.06, gd, -0.16, 0, 0), rbox(0.05, 0.28, 0.06, gd, 0.16, 0, 0)); bk.position.set(0, 0.9, 0.98); body.add(bk);
  const legs = [-1, 1].map(k => { const p = group(); p.position.set(k * 0.34, 0.5, 0); p.add(cyl(0.25, 0.23, 0.4, RED, 0, -0.12, 0)); const cf = fur(ringGeo(0.23, 0.07), WHT, { ...WF, len: 0.04 }); cf.position.y = -0.27; const bt = std('#33222a', { roughness: 0.4 }); p.add(cf, cyl(0.21, 0.22, 0.2, bt, 0, -0.36, 0), ball(bt, 0, -0.4, 0.12, 0.22, 0.13, 0.32)); body.add(p); return p; });
  const arms = [-1, 1].map(k => { const p = group(); p.position.set(k * 0.62, 1.56, 0.05); p.add(fur(taper([[0, 0.05, 0], [k * 0.08, -0.3, 0.02], [k * 0.06, -0.62, 0.06]], [0.24, 0.23, 0.2]), RED, FL)); const c = fur(ringGeo(0.18, 0.085), WHT, { ...WF, len: 0.05 }); c.position.set(k * 0.06, -0.64, 0.06); p.add(c); p.add(fball('#2f8f57', k * 0.06, -0.82, 0.08, 0.17, 0.19, 0.17, FL), fball('#2f8f57', -k * 0.1, -0.76, 0.16, 0.07, 0.11, 0.07, FL)); body.add(p); return p; });
  const head = group(); head.position.set(0, 2.2, 0.08); body.add(head); const skin = std('#ffd3b4', { roughness: 0.6 });
  head.add(ball(skin, 0, 0, 0, 0.6, 0.55, 0.53)); for (const k of [-1, 1]) { head.add(ball(skin, k * 0.59, -0.02, 0, 0.09, 0.13, 0.08), ball(std('#ff9e96', { roughness: 0.7 }), k * 0.34, -0.09, 0.4, 0.135, 0.1, 0.07)); }
  const beard = group(); head.add(beard); for (const [x, y, z, r] of [[0, -0.5, 0.33, 0.32], [-0.3, -0.38, 0.3, 0.24], [0.3, -0.38, 0.3, 0.24], [-0.5, -0.18, 0.12, 0.18], [0.5, -0.18, 0.12, 0.18], [-0.2, -0.72, 0.34, 0.23], [0.2, -0.72, 0.34, 0.23], [0, -0.88, 0.36, 0.19]]) beard.add(fball(WHT, x, y, z, r, r, r * 0.9, { ...WF, d: 8 }));
  const mus = [-1, 1].map(k => { const m = fball(WHT, k * 0.155, -0.16, 0.56, 0.185, 0.095, 0.1, { ...WF, len: 0.05, d: 7 }); m.rotation.z = -k * 0.28; head.add(m); return m; });
  head.add(ball(std('#ff9d8c', { roughness: 0.5 }), 0, -0.045, 0.6, 0.095, 0.08, 0.08)); const mouth = ball(std('#a13247'), 0, -0.3, 0.6, 0.09, 0.05, 0.05); head.add(mouth);
  const ink = std('#2a181b', { roughness: 0.3 }), mkArc = (r, a) => { const g = new THREE.TorusGeometry(r, 0.02, 8, 20, Math.PI * 0.8); g.rotateZ(Math.PI * 0.1 + a); return mesh(g, ink); };
  const es = [-1, 1].map(k => { const o = ball(ink, k * 0.21, 0.09, 0.485, 0.062, 0.078, 0.04), h = ball(new THREE.MeshBasicMaterial({ color: '#fff' }), k * 0.21 - 0.02, 0.12, 0.522, 0.02), a = mkArc(0.085, 0); a.position.set(k * 0.21, 0.06, 0.52); h.castShadow = false; head.add(o, h, a); const gl = mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 36), gd, k * 0.21, 0.085, 0.555); gl.rotation.y = k * 0.22; head.add(gl); const br = fball(WHT, k * 0.22, 0.29, 0.47, 0.11, 0.045, 0.05, { ...WF, len: 0.04, d: 6 }); br.rotation.z = -k * 0.15; head.add(br); return { o, h, a, br, k }; });
  head.add(rbox(0.1, 0.018, 0.02, gd, 0, 0.1, 0.59, 0.008));
  const hat = santaHat(1.36); hat.position.set(0, 0.36, -0.03); hat.rotation.x = -0.12; head.add(hat);
  const soot = [-0.14, 0.18, 0.04].map((x, i) => { const s = ball(std('#8d8286', { transparent: true, opacity: 0.55 }), x, -0.52 - i * 0.12, 0.66, 0.1, 0.06, 0.05); s.castShadow = false; s.visible = false; head.add(s); return s; });
  function update(t, a = {}) {
    const m = clamp(a.mouth ?? 0), ey = a.eyes ?? 'happy', bl = Math.abs((t % 3.1) - 0.1) < 0.07; body.position.y = (a.y ?? 0) + 0.012 * Math.sin(t * 2.4); body.scale.set(1 + 0.03 * m, 1 - 0.02 * m, 1 + 0.03 * m); body.rotation.z = a.lean ?? 0;
    head.rotation.set(a.pitch ?? 0, a.yaw ?? 0, (a.tilt ?? 0)); mouth.visible = m > 0.05; mouth.scale.set(0.07 + 0.03 * m, 0.02 + 0.07 * m, 0.05); mouth.position.y = -0.27 - 0.03 * m; beard.position.y = -0.05 * m; beard.rotation.z = 0.02 * Math.sin(t * 3); mus.forEach((x, i) => { x.position.y = -0.16 + 0.03 * m; });
    for (const e of es) { e.o.visible = e.h.visible = ey === 'open' && !bl; e.a.visible = !(ey === 'open' && !bl); e.a.scale.y = ey === 'open' ? 0.2 : 1; e.br.position.y = 0.29 + 0.03 * m + (a.worry ? 0.03 : 0); e.br.rotation.z = -e.k * (a.worry ? -0.35 : 0.15); }
    const L = a.armL ?? [0, 0, -0.6], R = a.armR ?? [0, 0, 0.6]; arms[0].rotation.set(...L); arms[1].rotation.set(...R); const w = a.walk ?? 0; legs.forEach((p, i) => { p.rotation.x = (a.sit ? -1.35 : 0) + w * 0.5 * Math.sin(t * 9 + i * Math.PI); }); soot.forEach(s => s.visible = !!a.soot); hat.userData.pom.rotation.z = Math.sin(t * 3);
  }
  update(0); root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return { root, head, body, arms, update };
}
export function makeDeer() {
  const horn = std('#b98352', { roughness: 0.7 }); let nose;
  const p = makePup({ seed: 21, base: '#c89463', belly: '#fff3e2', pose: 'stand', L: 0.6, leg: 0.34, ear: 'bat', earS: 0.62, len: 0.06, tail: 'stub', tailCol: '#fff3e2', sock: '#7b5138', toe: '#5a3826', brow: '#e8c79f', muzL: 1.1,
    body: q => (q.y > 0.75 && Math.sin(q.x * 17 + 1) * Math.sin(q.z * 14) > 0.62) ? new THREE.Color('#fff3e2') : null,
    neck: () => { const g = group(mesh(ringGeo(0.375, 0.055, 1.2), std('#2f9a58', { roughness: 0.5 }))); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; g.add(ball(std('#ffcf4a', { roughness: 0.25, metalness: 0.35 }), Math.sin(a) * 0.42, -0.07, Math.cos(a) * 0.42, 0.07)); } return g; },
    extra: head => { for (const k of [-1, 1]) { const g = group(mesh(taper([[0, 0, 0], [k * 0.08, 0.2, 0], [k * 0.22, 0.42, 0.02]], [0.06, 0.055, 0.045]), horn), mesh(taper([[k * 0.09, 0.2, 0], [k * 0.02, 0.33, 0.03], [k * -0.01, 0.42, 0.05]], [0.045, 0.045, 0.035]), horn)); for (const q of [[k * 0.22, 0.42, 0.02], [-k * 0.01, 0.42, 0.05]]) g.add(ball(horn, ...q, 0.045)); g.position.set(k * 0.2, 0.58, 0.02); head.add(g); } } });
  nose = p.nose; nose.scale.set(0.115, 0.1, 0.1); nose.position.z += 0.03; nose.material = new THREE.MeshStandardMaterial({ color: '#a8565a', emissive: '#ff2a22', emissiveIntensity: 0, roughness: 0.3 }); const hl = halo('#ff5040', 0.9, 0, 0.09, 0.36, 0); p.muz.add(hl);
  const pl = q => { const a = Math.floor((q.x + 9) * 6) % 3 === 0, b = Math.floor((q.z + 9) * 6) % 3 === 0; return [new THREE.Color(a && b ? '#8e1d2a' : a || b ? '#c22a35' : '#ea5a55').lerp(new THREE.Color('#fff'), (Math.floor((q.x + 9) * 18) % 9 === 0 || Math.floor((q.z + 9) * 18) % 9 === 0) ? 0.45 : 0), 1]; };
  const bl = group(fur(blob((u, o) => { const q = Math.min(1, Math.sqrt(1 - u.z * u.z) * 2) / Math.max(1e-3, Math.hypot(u.x, u.y)); o.set(u.x * q * 0.46, 0.64 + Math.max(u.y * q, -0.75) * 0.44, u.z * 0.56 - 0.02); }, 16), pl, { ...FL, len: 0.03 })); p.hop.add(bl); p.blanket = bl;
  const up = p.update; p.update = (t, a = {}) => { up(t, a); const n = a.nose ?? 0; nose.material.color.set(n > 0.05 ? '#ff3a30' : '#a8565a'); nose.material.emissiveIntensity = n * 1.6; hl.material.opacity = 0.75 * n; hl.scale.setScalar(0.9 + 0.5 * n); const b = a.blanket ?? 0; bl.visible = b < 0.98; bl.position.set(0.9 * b, -0.45 * b, -0.5 * b); bl.rotation.z = -1.1 * b; bl.scale.set(1, 1 - 0.6 * b, 1); }; return p;
}
export function gift(w, h, d, c, rb) { const g = group(rbox(w, h, d, std(c, { roughness: 0.55 }), 0, h / 2, 0, 0.05), rbox(w * 1.02, h * 1.02, d * 0.16, std(rb, { roughness: 0.4 }), 0, h / 2, 0, 0.02), rbox(w * 0.16, h * 1.02, d * 1.02, std(rb, { roughness: 0.4 }), 0, h / 2, 0, 0.02)); const b = bow(rb, w * 0.75); b.position.y = h + 0.05; g.add(b); return g; }
// 雪橇朝 +x
export function makeSleigh() {
  const g = group(), red = std('#cf2b33', { roughness: 0.4 }), gd = std('#ffc845', { roughness: 0.3, metalness: 0.3 });
  const sh = new THREE.Shape(); sh.moveTo(-1.35, 0.45); sh.bezierCurveTo(-1.7, 1.1, -1.75, 1.6, -1.5, 1.85); sh.bezierCurveTo(-1.25, 1.75, -1.2, 1.3, -0.7, 1.12); sh.bezierCurveTo(-0.1, 0.98, 0.5, 1.02, 0.9, 1.0); sh.bezierCurveTo(1.2, 1.05, 1.3, 1.4, 1.62, 1.32); sh.bezierCurveTo(1.7, 0.95, 1.45, 0.5, 1.0, 0.42); sh.lineTo(-1.35, 0.42);
  const ex = z => { const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 }), red); m.position.z = z; return m; }; g.add(ex(0.62), ex(-0.7), rbox(2.5, 0.12, 1.3, red, -0.15, 0.5, 0), rbox(0.12, 0.75, 1.3, red, 1.15, 0.85, 0), rbox(0.14, 1.1, 1.3, red, -1.4, 1.1, 0));
  const p = sh.getPoints(20).slice(20, 105).map(q => [q.x, q.y, 0]); for (const z of [0.72, -0.72]) { const t = mesh(ribbonGeo(p, 0.035, 90), gd); t.position.z = z; g.add(t); }
  for (const z of [0.55, -0.55]) { g.add(mesh(ribbonGeo([[-1.7, 0.08, z], [-0.5, 0.05, z], [1.1, 0.05, z], [1.85, 0.2, z], [2.1, 0.62, z], [1.85, 0.85, z]], 0.05, 60), gd)); for (const x of [-1, 0, 0.9]) g.add(cyl(0.035, 0.035, 0.42, gd, x, 0.25, z)); }
  for (let i = 0; i < 3; i++) { const s = ball(gd, -0.65 + i * 0.6, 0.76, 0.75, 0.075, 0.075, 0.03); g.add(s); }
  const G = [[-1.0, 1.0, 0.25, 0.6, 0.55, 0.55, '#3f9e62', '#ffd35c'], [-1.02, 1.0, -0.35, 0.6, 0.75, 0.5, '#ffd9a0', '#d8323a'], [-0.98, 1.55, 0.2, 0.48, 0.42, 0.45, '#e85a6a', '#fff6e6'], [-1.0, 1.74, -0.32, 0.4, 0.4, 0.4, '#5aa6e0', '#fff6e6'], [-1.0, 1.95, 0.12, 0.32, 0.3, 0.32, '#ffd35c', '#d8323a']]; for (const [x, y, z, w, h, d, c, r] of G) { const b = gift(w, h, d, c, r); b.position.set(x, y - 0.15, z); b.rotation.y = z; g.add(b); }
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return g;
}
// 飞行编队: 雪橇 + 圣诞老人 + 驯鹿, 朝 +x
export function makeFlyer(santa, deer) {
  const g = group(), sl = makeSleigh(); g.add(sl); const rein = [0.3, -0.3].map(z => { const m = mesh(ribbonGeo([[0.62, 1.55, z], [1.5, 1.2, z], [2.5, 1.05, z * 1.1], [3.1, 1.0, z * 1.1]], 0.022, 30), '#6b3c26'); g.add(m); return m; });
  return { root: g, sleigh: sl, rein, take(t, a = {}) {
    g.add(santa.root, deer.root); santa.root.visible = deer.root.visible = true; santa.root.position.set(0.1, 0.5, 0); santa.root.scale.setScalar(0.64); santa.root.rotation.set(0, a.face ?? 0.75, 0); deer.root.position.set(3.0, 0.05 + 0.1 * Math.sin(t * 6), 0); deer.root.rotation.set(0, Math.PI / 2, 0); deer.root.scale.setScalar(1);
    santa.update(t, { sit: 1, mouth: a.mouth ?? 0, armL: a.armL ?? [-1.0, 0, 0], armR: a.armR ?? [-2.5 + 0.25 * Math.sin(t * 7), 0, 0.5], ...a.santa }); deer.update(t, { nose: 1, blanket: 1, steps: t * 2, yaw: a.dyaw ?? -0.9, eyes: a.deyes, mouth: a.dmouth ?? 0, ...a.deer });
  } };
}
