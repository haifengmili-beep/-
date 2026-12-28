// 短毛虎斑猫: 扁宽大头 + 小尖耳 + 黑边杏仁眼 + 三角粉鼻 + 白嘴套 / 白肚皮 / 白手套, 两条腿站着走
import { THREE, V, clamp, smooth, lerp, group, ball, mesh, fur, fball, blob, taper, ribbonGeo, canvasTex } from './furlib.js';
const C = c => new THREE.Color(c), M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), INK = M('#1c1214');
const arc = (r, tube, a0, a1) => { const g = new THREE.TorusGeometry(r, tube, 8, 28, a1 - a0); g.rotateZ(a0); return g; };
export const COAT = {
  son: { base: '#5b4a48', dark: '#33282a', white: '#fffaf4', ear: '#c98d88', iris: '#ffb52e', deep: '#c96f0c', cheek: '#ff8a86' },     // 深色虎斑
  mom: { base: '#ffd7a6', dark: '#f4b06c', white: '#fffdf8', ear: '#ffb3b0', iris: '#f0c23c', deep: '#a87a14', cheek: '#ff8f9e' },     // 浅奶油橘
  ginger: { base: '#f39a3e', dark: '#d8721f', white: '#fffaf2', ear: '#ffb0a0', iris: '#e8b83a', deep: '#8a5a14', cheek: '#ff8f80' },
  grey: { base: '#9aa6bb', dark: '#7280a0', white: '#ffffff', ear: '#ffb8c4', iris: '#8fdc7a', deep: '#3c8a3a', cheek: '#ff9fb0' },
  calico: { base: '#f3a24a', dark: '#d9802c', white: '#fffaf4', ear: '#ffb3b0', iris: '#e8b83a', deep: '#8a5a14', cheek: '#ff8f9e', half: '#4b4249' },
};
const eyeMap = (a, b) => canvasTex(512, 512, g => { g.fillStyle = '#fffdf8'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); const d = (x, y, r, s, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, s, 0, 0, 7); g.fill(); }; d(0, 0, 178, 186, '#1c1214'); const q = g.createRadialGradient(0, 70, 20, 0, 0, 170); q.addColorStop(0, '#ffe9a8'); q.addColorStop(0.4, a); q.addColorStop(1, b); d(0, 0, 160, 168, q); d(0, 0, 122, 134, '#120b0d'); d(-46, -56, 44, 46, '#fff'); d(48, 56, 20, 22, '#fff'); });
const EYEG = (() => { const g = new THREE.SphereGeometry(1, 36, 28), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 + p.getY(i) * 0.5); return g; })();
const tri = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, h / 2); s.lineTo(w - r, h / 2); s.quadraticCurveTo(w, h / 2, w * 0.86, h * 0.22); s.lineTo(r * 0.8, -h / 2 + r * 0.4); s.quadraticCurveTo(0, -h / 2 - r * 0.2, -r * 0.8, -h / 2 + r * 0.4); s.lineTo(-w * 0.86, h * 0.22); s.quadraticCurveTo(-w, h / 2, -w + r, h / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 10 }); };
export function makeTabby(kind, o = {}) {
  const c = COAT[kind], W = o.W ?? 1, F = { len: 0.055, freq: 92, n: 13, bend: [0, -0.8, 0], dark: 0.74 }, Fs = { ...F, len: 0.04, n: 9 };
  const root = group(), hop = group(), bodyG = group(); root.add(hop); hop.add(bodyG);
  const side = p => c.half && p.x > 0.02 ? C(c.half) : null;
  // ---- 身体: 梨形, 白肚皮, 两侧横条纹
  const bg = blob((u, q) => { const k = (u.y + 1) / 2, r = lerp(0.56, 0.35, smooth(k * 1.15 - 0.05)) * W; q.set(u.x * r, lerp(0.26, 1.5, k), u.z * r * 0.86); }, 26);
  bodyG.add(fur(bg, (p, u) => { const st = Math.sin(p.y * 19 + 2.2 * Math.sin(p.x * 3 + p.z * 4)); let b = side(p) ?? C(st > 0.5 ? c.dark : c.base); const w = smooth((0.3 * W - Math.abs(p.x) + 0.1 * Math.sin(p.y * 2.4) + 0.012 * Math.sin(p.y * 40)) / 0.05) * smooth((u.z - 0.05) / 0.12); return [b.lerp(C(c.white), w), 1]; }, F));
  // ---- 四肢: 上半截毛色, 下半截白手套
  const limb = (len, r, x, y, z, glove) => { const pv = group(); pv.position.set(x, y, z); const g = blob((u, q) => { const k = (1 - u.y) / 2; q.set(u.x * r * lerp(1.05, 0.88, k), -len / 2 + u.y * (len / 2 + r * 0.5), u.z * r * lerp(1.05, 0.9, k)); }, 10); pv.add(fur(g, p => [C(Math.sin(p.y * 26) > 0.5 ? c.dark : c.base).lerp(C(c.white), smooth((-p.y / len - glove) / 0.08)), 1], Fs)); pv.add(fball(c.white, 0, -len, r * 0.25, r * 1.16, r * 0.92, r * 1.25, { ...Fs, d: 9 })); for (const k of [-1, 0, 1]) { const d = ball(M('#d9b9ad'), k * r * 0.44, -len - r * 0.1, r * 1.55 - Math.abs(k) * r * 0.12, 0.009, r * 0.32, 0.012); d.castShadow = false; pv.add(d); } return pv; };
  const arms = [-1, 1].map(k => limb(0.52, 0.125, k * 0.37 * W, 1.2, 0.03, o.glove ?? 0.5)), legs = [-1, 1].map(k => limb(0.3, 0.17, k * 0.24 * W, 0.44, 0.04, 0.2)); hop.add(...arms, ...legs);
  const tail = group(fur(taper([[0, 0, 0], [0.24, -0.06, -0.14], [0.5, 0.12, -0.12], [0.62, 0.44, -0.06], [0.58, 0.76, 0]], [0.1, 0.11, 0.11, 0.105, 0.05], 30), p => [C(Math.sin((p.y + p.x) * 17) > 0.25 ? c.dark : c.base), 1], F)); tail.position.set(0.05, 0.5, -0.36); if (o.tailL) tail.scale.x = -1; hop.add(tail);
  // ---- 衣服: 短绒布料, 跟着身体和手臂一起动
  if (o.wear) {
    const q0 = o.wear, K = { len: 0.02, freq: 130, n: 6, bend: [0, -0.4, 0], dark: 0.8 }, cl = C(q0.c), dk = C(q0.d);
    const lo = q0.hood ? 0.5 : 0.42; bodyG.add(fur(blob((u, q) => { const v = (u.y + 1) / 2, yy = lerp(lo, 1.5, v), k = (yy - 0.26) / 1.24, r = lerp(0.56, 0.35, smooth(k * 1.15 - 0.05)) * W + 0.07, cap = Math.sqrt(Math.max(0, 1 - Math.abs(u.y) ** 7)), h = Math.hypot(u.x, u.z) || 1; q.set(u.x / h * r * cap, yy, u.z / h * r * cap * 0.89); }, 24), p => [p.y < lo + 0.13 ? dk : cl, 1], K));
    arms.forEach(a => { const g = blob((u, q) => { const v = (1 - u.y) / 2, cap = Math.sqrt(Math.max(0, 1 - Math.abs(u.y) ** 6)), h = Math.hypot(u.x, u.z) || 1, r = lerp(0.19, 0.165, v) * cap; q.set(u.x / h * r, lerp(0.1, -0.44, v), u.z / h * r); }, 11); a.add(fur(g, p => [p.y < -0.34 ? dk : cl, 1], K)); });
    if (q0.hood) { const hd = fur(taper([[0.3 * W, 1.42, 0.2], [0.42 * W, 1.46, -0.08], [0.2 * W, 1.5, -0.38], [-0.2 * W, 1.5, -0.38], [-0.42 * W, 1.46, -0.08], [-0.3 * W, 1.42, 0.2], [0, 1.33, 0.36]], [0.12, 0.13, 0.15, 0.15, 0.13, 0.12, 0.09], 40), () => [cl, 1], K); bodyG.add(hd); for (const k of [-1, 1]) { const s = mesh(ribbonGeo([[k * 0.1, 1.3, 0.42], [k * 0.12, 1.12, 0.47], [k * 0.11, 0.98, 0.52]], 0.014, 14), M('#ffffff')); bodyG.add(s, ball(M('#ffffff'), k * 0.11, 0.97, 0.52, 0.024, 0.04, 0.024)); }
      bodyG.add(fur(blob((u, q) => { q.set(u.x * 0.3 * W * (1 - 0.18 * u.y), 0.76 + u.y * 0.13, 0.0); q.z = Math.sqrt(Math.max(0.01, 1 - (q.x / (0.62 * W)) ** 2)) * 0.555 * W * lerp(0.98, 0.9, (u.y + 1) / 2) + u.z * 0.035; }, 14), () => [dk, 1], K)); }
    else { for (const k of [-1, 1]) { const cc = fur(blob((u, q) => q.set(u.x * 0.17, u.y * 0.085, u.z * 0.045), 9), '#ffffff', K); cc.position.set(k * 0.15, 1.34, 0.36); cc.rotation.set(-0.45, k * 0.35, -k * 0.5); bodyG.add(cc); } for (let i = 0; i < 3; i++) bodyG.add(ball(M('#ffffff'), 0, 1.14 - i * 0.22, 0.45 + i * 0.05, 0.034, 0.034, 0.02)); }
  }
  // ---- 头
  const neck = group(); neck.position.set(0, 1.42, 0.02); hop.add(neck); const head = group(); head.position.set(0, 0.4, 0.05); neck.add(head);
  const hg = blob((u, q) => { const y = Math.sign(u.y) * Math.abs(u.y) ** 0.88; q.set(u.x * 0.74 * (1 + 0.13 * Math.exp(-((u.y + 0.3) ** 2) * 5)), y * 0.55, u.z * 0.55); }, 28);
  head.add(fur(hg, (p, u) => {
    const ax = Math.abs(p.x), f = u.z > 0; let b = side(p) ?? C(c.base);
    if (!side(p)) { const top = p.y > 0.2 && (Math.abs(ax - 0.2) < 0.035 + 0.02 * Math.sin(p.y * 20) || ax < 0.03) , ch = ax > 0.5 && Math.abs(((p.y * 6.2 + ax * 1.5) % 1 + 1) % 1 - 0.5) < 0.15 && p.y < 0.14, bk = !f && Math.sin(p.y * 20 + ax * 4) > 0.45; if (top || ch || bk) b = C(c.dark); }
    if (f) { const blaze = smooth((0.05 + clamp((0.22 - p.y) * 0.2, 0, 0.1) - ax) / 0.03) * smooth((0.34 - p.y) / 0.08), low = smooth(1.35 - Math.hypot(p.x / 0.42, (p.y + 0.36) / 0.24)); b.lerp(C(c.white), Math.max(blaze, low)); const bl = Math.exp(-(((ax - 0.52) / 0.12) ** 2 + ((p.y + 0.16) / 0.08) ** 2)); b.lerp(C(c.cheek), 0.4 * bl); }
    const e = f ? Math.exp(-(((ax - 0.29) / 0.2) ** 2 + ((p.y - 0.06) / 0.18) ** 2)) : 0; return [b, lerp(1, 0.2, e)];
  }, F));
  // 嘴套 (两小团 + 下巴)
  const muz = group(); muz.position.set(0, -0.2, 0.5); head.add(muz); for (const k of [-1, 1]) muz.add(fball(c.white, k * 0.095, 0, 0, 0.15, 0.12, 0.13, { ...Fs, len: 0.03 })); const jaw = fball(c.white, 0, -0.12, -0.03, 0.13, 0.08, 0.12, { ...Fs, len: 0.03 }); muz.add(jaw);
  const zf = 0.165, nose = mesh(tri(0.075, 0.085, 0.03), M('#f58d8d'), 0, 0.1, zf - 0.05), rim = mesh(tri(0.09, 0.1, 0.035), INK, 0, 0.099, zf - 0.062); nose.castShadow = rim.castShadow = false; const nh = ball(new THREE.MeshBasicMaterial({ color: '#fff' }), -0.028, 0.124, zf + 0.004, 0.016, 0.009, 0.006); muz.add(rim, nose, nh);
  const line = mesh(new THREE.CapsuleGeometry(0.008, 0.05, 4, 8), INK, 0, 0.022, zf - 0.006), smile = group(mesh(arc(0.06, 0.0115, Math.PI * 1.02, Math.PI * 2), INK, -0.06, -0.005, zf - 0.008), mesh(arc(0.06, 0.0115, Math.PI, Math.PI * 1.98), INK, 0.06, -0.005, zf - 0.008)), pout = group(mesh(arc(0.085, 0.0125, 0.16 * Math.PI, 0.84 * Math.PI), INK, 0, -0.1, zf - 0.012));
  const mouth = group(ball(INK, 0, -0.5, -0.1, 1.13, 1.1, 1), ball(M('#7d2338'), 0, -0.5, 0, 1, 1, 1), ball(M('#ff8c9d'), 0, -0.76, 0.42, 0.68, 0.42, 0.72)); mouth.position.set(0, -0.022, zf - 0.03); muz.add(line, smile, pout, mouth);
  const wm = M('#ffffff'); for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) { const w = mesh(ribbonGeo([[k * 0.17, 0.05 - i * 0.032, 0.08], [k * 0.42, 0.1 - i * 0.055, 0.12], [k * (0.72 - 0.04 * Math.abs(i - 1)), 0.1 - i * 0.1, 0.0]], 0.0058, 16), wm); w.castShadow = false; muz.add(w); } for (let i = 0; i < 2; i++) { const w = mesh(ribbonGeo([[k * (0.24 + i * 0.06), 0.3, 0.46], [k * (0.3 + i * 0.09), 0.5, 0.52], [k * (0.42 + i * 0.12), 0.64, 0.46]], 0.005, 12), wm); w.castShadow = false; head.add(w); } }
  // 眼睛: 黑边 + 贴图 + 上下眼皮
  const map = eyeMap(c.iris, c.deep), em = new THREE.MeshBasicMaterial({ map }), RX = 0.158, RY = 0.148, lidC = k => M(c.half && k > 0 ? c.half : c.base), LG = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), EG = new THREE.TorusGeometry(1, 0.075, 8, 40); EG.rotateX(Math.PI / 2);
  const eyes = [-1, 1].map(k => { const g = group(); g.position.set(k * 0.29, 0.055, 0.5); g.rotation.set(-0.04, k * 0.36, k * 0.1); const rimE = new THREE.Mesh(EYEG, INK), b = new THREE.Mesh(EYEG, em); rimE.scale.set(RX * 1.09, RY * 1.1, 0.05); b.scale.set(RX, RY, 0.066); const up = group(new THREE.Mesh(LG, lidC(k)), new THREE.Mesh(EG, INK)); up.scale.set(RX * 1.16, RY * 1.22, 0.082); const open = group(rimE, b, up), hp = mesh(arc(0.115, 0.02, 0.14 * Math.PI, 0.86 * Math.PI), INK, 0, -0.055, 0.05), sl = mesh(arc(0.115, 0.019, 1.16 * Math.PI, 1.84 * Math.PI), INK, 0, 0.055, 0.05); g.add(open, hp, sl); head.add(g); return { g, open, b, rimE, up, hp, sl, k }; });
  const brows = [-1, 1].map(k => { const b = fball(c.half && k > 0 ? '#2e272c' : c.dark, k * 0.27, 0.28, 0.5, 0.08, 0.022, 0.03, { len: 0.02, n: 5, d: 6 }); head.add(b); return b; });
  // 耳朵: 小三角, 在头的两个角上
  const ears = [-1, 1].map(k => { const pv = group(), col = c.half && k > 0 ? c.half : c.base, eg = (w, h, d) => blob((u, q) => { const y = (u.y + 1) / 2; q.set(u.x * w * (1 - Math.pow(y, 1.4) * 0.84), y * h, u.z * d); }, 11); pv.position.set(k * 0.46, 0.36, 0.0); pv.add(fur(eg(0.24, 0.4, 0.1), p => [C(col).lerp(C(c.dark), smooth((p.y - 0.24) / 0.12)), 1], Fs)); const i = fur(eg(0.145, 0.28, 0.05), c.ear, { ...Fs, len: 0.02, n: 4 }); i.position.set(0, 0.03, 0.1); pv.add(i); pv.rotation.set(0.05, k * 0.25, -k * 0.36); head.add(pv); return { pv, k }; });
  root.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.receiveShadow = false; } });
  const seed = o.seed ?? 1, lift = [0, 0];
  const c2 = { earPv: ears.map(e => e.pv), root, hop, bodyG, neck, head, arms, legs, tail, eyes };
  c2.act = (t, a = {}) => {
    const br = Math.sin(t * 2.6 + seed), sq = a.squash ?? 0; bodyG.scale.set(1 + 0.012 * br, 1, 1 + 0.015 * br); hop.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); hop.position.y = a.hop ?? 0; hop.rotation.set(0, a.twist ?? 0, a.lean ?? 0);
    neck.rotation.set(a.pitch ?? 0, a.yaw ?? 0, a.tilt ?? 0); neck.position.set(a.hx ?? 0, 1.42 + (a.hy ?? 0) + 0.008 * br, 0.02); head.scale.set(1 + (a.sqx ?? 0), 1 - (a.sqx ?? 0) * 0.6, 1);
    // 走路: 腿前后迈, 手臂反向摆; a.pose = [左, 右] 时手臂按 a.reach 过渡到指定姿势
    const w = (a.steps ?? 0) * Math.PI, st = a.stride ?? 0; legs.forEach((p, i) => { const ph = w + (i ? Math.PI : 0); p.rotation.x = st * Math.sin(ph); p.position.y = 0.44 + (st ? 0.08 : 0) * Math.max(0, -Math.cos(ph)); });
    arms.forEach((p, i) => { const k = i ? 1 : -1, sw = [st * 1.1 * Math.sin(w + (i ? 0 : Math.PI)), 0, k * 0.2], q = a.pose?.[i], r = q ? (q[3] ?? a.reach ?? 1) : 0; p.rotation.set(...[0, 1, 2].map(j => lerp(sw[j], q ? q[j] : 0, r))); p.scale.y = 1 + (a.armS ?? 0) * r; });
    // 眼睛
    const per = 2.9 + (seed * 0.37) % 1.2, bt = (t + seed * 1.7) % per, bl = a.eyes || a.noBlink ? 1 : clamp(Math.abs(bt - 0.09) / 0.09), ey = a.eyes ?? 'open', lid = clamp(Math.max(a.lid ?? 0, 1 - bl)); map.offset.set(-(a.look ?? 0) * 0.17, -(a.lookY ?? 0) * 0.1);
    const wd = 1 + 0.16 * (a.wide ?? 0); for (const e of eyes) { e.open.visible = ey === 'open' && lid < 0.93; e.hp.visible = ey === 'happy'; e.sl.visible = ey === 'shut' || (ey === 'open' && lid >= 0.93); e.open.scale.set(wd, wd, 1); e.up.position.y = lerp(RY * 1.02, -RY * 0.55, lid); e.up.scale.y = lerp(0.012, RY * 1.62, Math.min(1, lid * 1.15)); e.up.scale.x = RX * lerp(0.35, 1.17, Math.min(1, lid * 3.2)); e.up.rotation.z = -e.k * 0.2 * (a.cross ?? 0); }
    brows.forEach((b, i) => { const k = i ? 1 : -1; b.rotation.z = -k * 0.12 + k * 0.42 * (a.cross ?? 0) - k * 0.35 * (a.worry ?? 0); b.position.y = 0.285 - 0.04 * (a.cross ?? 0) + 0.05 * (a.browUp ?? 0) + (i ? 0.06 * (a.browR ?? 0) : 0); });
    // 嘴
    const m = clamp(a.mouth ?? 0), op = m > 0.05, rd = a.round ? 1 : 0; mouth.visible = op; pout.visible = !op && !!a.pout; smile.visible = !(op && rd) && !(!op && a.pout); mouth.scale.set(lerp(0.07, 0.06, rd), Math.max(0.001, lerp(0.1, 0.105, rd) * m), 0.05); jaw.position.y = -0.12 - 0.085 * m; 
    const fl = Math.max(0, Math.sin(t * 1.3 + seed * 2)) ** 16 * Math.sin(t * 40) * 0.18; ears.forEach(({ pv, k }) => { pv.rotation.z = -k * (0.36 + 0.05 * Math.sin(t * 2.3 + k + seed) + 0.5 * (a.earBack ?? 0)) + (k > 0 ? fl : 0); });
    tail.rotation.set(0, 0.2 * Math.sin(t * 2.4 + seed), 0.12 * Math.sin(t * 3 + seed));
  };
  c2.act(0); return c2;
}
