// 圆润卡通人 (和圣诞老人同一种毛绒质感): 主人 / 邮递员 / 亲戚
import { THREE, V, clamp, smooth, lerp, std, mesh, group, rbox, ball, cyl, blob, fur, fball, taper, ringGeo } from './lib.js';
import { eyeTex, EYEG, INK, arc } from './dog.js';
const K = { len: 0.02, n: 5, freq: 105, bend: [0, 0, 0], dark: 0.85, lift: 0.16 };
let EM;
export function makePerson(o = {}) {
  const s = { skin: '#ffd8bd', hair: '#2a2024', style: 'short', top: '#9fd0ee', pants: '#5d6f96', shoe: '#fff6ea', blush: '#ff9e96', ...o }; EM ??= new THREE.MeshBasicMaterial({ map: eyeTex('#8a5a3c', '#4a2a1e') });
  const root = group(), body = group(), skin = std(s.skin, { roughness: 0.62 }); root.add(body);
  const legs = [-1, 1].map(k => { const p = group(); p.position.set(k * 0.17, 0.82, 0); const kn = group(); kn.position.y = -0.36; p.add(cyl(0.165, 0.15, 0.4, s.pants, 0, -0.18, 0), ball(std(s.pants), 0, -0.36, 0, 0.15), kn); kn.add(cyl(0.15, 0.13, 0.36, s.pants, 0, -0.18, 0), ball(std(s.shoe, { roughness: 0.5 }), 0, -0.4, 0.06, 0.15, 0.1, 0.23)); body.add(p); return { p, kn }; });
  const tor = group(); tor.position.y = 0.8; body.add(tor);
  tor.add(fur(blob((u, q) => { const k = (u.y + 1) / 2, r = lerp(s.skirt ? 0.46 : 0.38, 0.27, smooth(k)) * (s.fat ?? 1); q.set(u.x * r, -0.06 + k * 0.82, u.z * r * 0.86); }, 14), s.pat ?? s.top, K));
  const hem = fur(ringGeo((s.skirt ? 0.37 : 0.3) * (s.fat ?? 1), 0.06), s.trim ?? s.top, K); hem.position.y = 0.02; const col = fur(ringGeo(0.19, 0.075), s.trim ?? s.top, K); col.position.y = 0.76; tor.add(hem, col);
  const arms = [-1, 1].map(k => { const p = group(); p.position.set(k * 0.27 * (s.fat ?? 1), 0.62, 0); const el = group(); el.position.set(k * 0.06, -0.34, 0); p.add(fur(taper([[0, 0.04, 0], [k * 0.05, -0.16, 0], [k * 0.06, -0.34, 0]], [0.13, 0.12, 0.11]), s.top, K), ball(std(s.top), k * 0.06, -0.34, 0, 0.108), el); el.add(fur(taper([[0, 0, 0], [0, -0.15, 0.0], [0, -0.3, 0]], [0.11, 0.105, 0.1]), s.top, K)); const h = group(ball(skin, 0, -0.06, 0, 0.095, 0.115, 0.08), ball(skin, -k * 0.075, -0.03, 0.045, 0.036, 0.06, 0.036)); h.position.y = -0.33; el.add(h); const fg = mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), skin, 0, -0.2, 0); fg.visible = !!s.point; h.add(fg); tor.add(p); return { p, el, h }; });
  const head = group(); head.position.set(0, 1.18, 0.02); tor.add(head);
  head.add(mesh(blob((u, q) => q.set(u.x * 0.46 * (1 + 0.06 * Math.exp(-((u.y + 0.4) ** 2) * 6)), u.y * 0.43, u.z * 0.42), 16), skin)); for (const k of [-1, 1]) head.add(ball(skin, k * 0.455, -0.03, 0, 0.06, 0.085, 0.05), ball(std(s.blush, { transparent: true, opacity: 0.75 }), k * 0.265, -0.115, 0.335, 0.085, 0.052, 0.03));
  head.add(ball(skin, 0, -0.055, 0.42, 0.038, 0.032, 0.035));
  const lip = std('#a24a4a'), smile = mesh(arc(0.07, 0.012, Math.PI * 1.15, Math.PI * 1.85), lip, 0, -0.1, 0.405), flat = rbox(0.1, 0.02, 0.02, lip, 0, -0.165, 0.4, 0.008), open = ball(std('#93304a'), 0, -0.175, 0.388, 0.055, 0.05, 0.03); head.add(smile, flat, open);
  const eyes = [-1, 1].map(k => { const g = group(); g.position.set(k * 0.165, 0.03, 0.392); g.rotation.y = k * 0.3; const e = new THREE.Mesh(EYEG, EM); e.scale.set(0.064, 0.084, 0.03); const hp = mesh(arc(0.055, 0.013, 0.14 * Math.PI, 0.86 * Math.PI), INK, 0, -0.03, 0.022), ln = rbox(0.12, 0.018, 0.015, INK, 0, 0.035, 0.03, 0.006); g.add(e, hp, ln); head.add(g); const br = mesh(new THREE.CapsuleGeometry(0.014, 0.09, 4, 8), std(s.browCol ?? s.hair), k * 0.17, 0.175, 0.385); head.add(br); return { e, hp, ln, br, k }; });
  // ---- 头发 / 帽子
  const HF = { len: 0.035, n: 8, freq: 80 }, cap = (y0, r = 1.07, back = 0) => fur(blob((u, q) => { const f = Math.max(u.y, y0 - (u.z < 0.25 ? back : 0) * smooth((0.25 - u.z) / 0.4)); q.set(u.x * 0.47 * r, f * 0.44 * r + 0.015, u.z * 0.44 * r - 0.015); }, 18), s.hair, HF);
  if (s.style !== 'bald') { head.add(cap(0.38, 1.07, 0.75)); const n = s.style === 'short' ? 5 : 4; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.5; head.add(fball(s.hair, Math.sin(a) * 0.36, 0.265 - 0.03 * Math.abs(a), Math.cos(a) * 0.36, 0.115, 0.075, 0.07, { ...HF, d: 6 })); } }
  if (s.style === 'bun') head.add(fball(s.hair, 0, 0.47, -0.14, 0.17, 0.15, 0.17, HF)); if (s.style === 'perm') for (let i = 0; i < 11; i++) { const a = i / 10 * Math.PI * 1.5 - Math.PI * 0.75; head.add(fball(s.hair, Math.sin(a) * 0.43, 0.12 + 0.2 * Math.cos(a * 0.8), Math.cos(a) * 0.32 - 0.08, 0.15, 0.15, 0.15, { ...HF, curl: 1, d: 6 })); }
  if (s.style === 'long') for (const k of [-1, 1]) head.add(fball(s.hair, k * 0.4, -0.2, -0.1, 0.12, 0.32, 0.16, HF)); if (s.style === 'bald') for (const k of [-1, 1]) head.add(fball(s.hair, k * 0.42, 0.03, -0.1, 0.08, 0.13, 0.2, HF));
  if (s.glasses) for (const k of [-1, 1]) { const g = mesh(new THREE.TorusGeometry(0.105, 0.011, 8, 28), std('#5a4038'), k * 0.165, 0.02, 0.43); g.rotation.y = k * 0.22; head.add(g); }
  if (s.cap) { const c = std(s.cap, { roughness: 0.7 }); head.add(mesh(blob((u, q) => q.set(u.x * 0.54, 0.23 + Math.max(u.y, -0.2) * 0.3, u.z * 0.52 - 0.02), 14), c), mesh(blob((u, q) => q.set(u.x * 0.36, 0.2 + u.y * 0.03 - 0.06 * Math.max(0, u.z), 0.42 + u.z * 0.24), 10), std(s.brim ?? '#24406e')), ball(std('#ffcf4a', { roughness: 0.3, metalness: 0.3 }), 0, 0.36, 0.48, 0.05)); }
  if (s.scarf) { const c = fur(ringGeo(0.24, 0.095), s.scarf, K); c.position.y = 0.78; tor.add(c); }
  root.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); const seed = s.seed ?? 1;
  function update(t, a = {}) {
    const m = clamp(a.mouth ?? 0), bt = (t + seed * 1.31) % 3.3, bl = bt < 0.13 && !a.eyes, ey = a.eyes ?? 'open'; body.position.y = (a.y ?? 0) + 0.008 * Math.sin(t * 2.5 + seed); body.rotation.z = a.lean ?? 0;
    tor.rotation.set(a.bend ?? 0, a.twist ?? 0, 0.02 * Math.sin(t * 1.7 + seed)); head.rotation.set(a.pitch ?? 0, a.yaw ?? 0, a.tilt ?? 0); smile.visible = m < 0.08 && !a.flat; flat.visible = m < 0.08 && !!a.flat; open.visible = m >= 0.08; open.scale.y = 0.015 + 0.05 * m;
    for (const e of eyes) { e.e.visible = ey === 'open' && !bl; e.hp.visible = ey === 'happy'; e.ln.visible = bl || ey === 'flat'; e.br.rotation.z = Math.PI / 2 + e.k * (a.worry ? -0.35 : 0.08); e.br.position.y = 0.175 + 0.03 * m + (a.browUp ?? 0) * 0.04; }
    const D = [[0, 0, -0.12], [0, 0, 0.12]], A = [a.armL ?? D[0], a.armR ?? D[1]], E = [a.elL ?? -0.15, a.elR ?? -0.15]; arms.forEach((q, i) => { q.p.rotation.set(...A[i]); if (Array.isArray(E[i])) q.el.rotation.set(...E[i]); else q.el.rotation.set(E[i], 0, 0); });
    legs.forEach((l, i) => { const w = a.walk != null ? Math.sin(a.walk * Math.PI + i * Math.PI) : 0; l.p.rotation.set((a.sit ? -1.45 : 0) + 0.5 * w, 0, a.sit ? (i ? 1 : -1) * 0.18 : 0); l.kn.rotation.x = a.sit ? (a.knee ?? 0.25) : Math.max(0, -w) * 0.6; });
  }
  update(0); return { root, body, tor, head, arms, legs, update };
}
