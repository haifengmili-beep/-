// 方块人物: 主人 (双马尾 + 紫色星星卫衣) / 研究人员 (短卷发 + 圆眼镜 + 白大褂). 手臂两段 IK, 手能准确摸到东西
import * as THREE from 'three';
import { canvasTex, std, mesh, box, drawGirlFace, rng, lerp } from './lib.js';
const bx = (w, h, d, m, x, y, z, r = 0.05) => { const b = box(w, h, d, m, r); b.position.set(x, y, z); return b; };
const DOWN = new THREE.Vector3(0, -1, 0), L1 = 0.42, L2 = 0.48;
const starCloth = () => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#bda2ea'; g.fillRect(0, 0, w, h); const r = rng(31); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const cx = x * 85 + 30 + (y % 2) * 30 + r() * 12, cy = y * 85 + 32 + r() * 12, a0 = r(); g.fillStyle = (x + y) % 2 ? '#ffffff' : '#ffd84f'; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 8 : 18, a = i * Math.PI / 5 + a0; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export function makeGirl(kind = 'owner') {
  const sci = kind === 'sci', root = new THREE.Group(), up = new THREE.Group(); root.add(up);   // up = 上半身 (可前倾)
  const skin = std('#ffdcc8'), white = std('#ffffff'), hair = std(sci ? '#a5673f' : '#4a3236'), hi = std(sci ? '#bd7d50' : '#664650'), cloth = sci ? white : std('#ffffff', { map: starCloth() }), trim = std(sci ? '#f1f3f8' : '#fff6ea'), acc = std('#ffd84f'), pants = std(sci ? '#6b86b8' : '#fff6ea');
  // 腿: 大腿 + 小腿 (膝盖能弯)
  const legs = [-1, 1].map(sx => { const h = new THREE.Group(), k = new THREE.Group(); h.position.set(sx * 0.18, 1.14, 0); root.add(h); k.position.y = -0.52; h.add(k);
    if (sci) { h.add(bx(0.27, 0.62, 0.29, pants, 0, -0.26, 0, 0.09)); k.add(bx(0.25, 0.5, 0.27, pants, 0, -0.22, 0, 0.08), bx(0.28, 0.16, 0.4, '#8a5a42', 0, -0.52, 0.05, 0.06)); }
    else { h.add(bx(0.22, 0.6, 0.24, skin, 0, -0.27, 0, 0.09), bx(0.32, 0.3, 0.34, pants, 0, -0.1, 0, 0.08)); k.add(bx(0.23, 0.46, 0.25, white, 0, -0.22, 0, 0.08), bx(0.245, 0.06, 0.265, acc, 0, -0.04, 0, 0.025), bx(0.28, 0.16, 0.4, white, 0, -0.52, 0.05, 0.06), bx(0.29, 0.05, 0.41, '#7cb8f0', 0, -0.58, 0.05, 0.02), bx(0.13, 0.04, 0.12, '#7cb8f0', 0, -0.435, 0.13, 0.015)); }
    return { h, k }; });
  up.position.y = 1.14;
  up.add(bx(0.78, 0.24, 0.46, pants, 0, 0.02, 0, 0.1), bx(0.86, 0.86, 0.52, cloth, 0, 0.5, 0, 0.17));
  if (sci) { up.add(bx(0.9, 0.5, 0.56, white, 0, -0.08, 0, 0.08), bx(0.24, 0.5, 0.03, '#8fc7e8', 0, 0.62, 0.262, 0.01), bx(0.02, 0.9, 0.02, '#c9d0dd', 0, 0.12, 0.285, 0.005)); for (const sx of [-1, 1]) { const l = bx(0.13, 0.42, 0.04, trim, sx * 0.16, 0.7, 0.275, 0.02); l.rotation.z = sx * 0.28; up.add(l, bx(0.2, 0.18, 0.03, trim, sx * 0.25, 0.08, 0.285, 0.02)); } }
  else up.add(bx(0.88, 0.11, 0.54, trim, 0, 0.1, 0, 0.05), bx(0.44, 0.09, 0.3, trim, 0, 0.9, 0.1, 0.04));
  up.add(bx(0.2, 0.16, 0.18, skin, 0, 0.96, 0, 0.05));
  // 手臂
  const arms = [-1, 1].map(sx => { const s = new THREE.Group(), e = new THREE.Group(); s.position.set(sx * 0.5, 0.78, 0); up.add(s); e.position.y = -L1; s.add(e); s.add(bx(0.28, L1 + 0.16, 0.3, cloth, 0, -L1 / 2, 0, 0.11)); e.add(bx(0.25, 0.34, 0.27, cloth, 0, -0.14, 0, 0.1), bx(0.24, 0.1, 0.26, trim, 0, -0.31, 0, 0.04), bx(0.2, 0.19, 0.22, skin, 0, -0.43, 0, 0.08)); const hand = new THREE.Object3D(); hand.position.y = -L2; e.add(hand); return { s, e, sx, hand }; });
  // 头
  const head = new THREE.Group(); head.position.y = 1.02; up.add(head); head.add(bx(0.98, 0.9, 0.84, skin, 0, 0.44, 0, 0.19));
  const faceTex = canvasTex(900, 840, g => g.scale(3, 3)), face = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.82), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.5, emissive: '#ffffff', emissiveMap: faceTex, emissiveIntensity: 0.1 })); face.position.set(0, 0.38, 0.428); face.renderOrder = 2; head.add(face);
  const chains = [];
  if (!sci) {
    head.add(bx(1.06, 0.3, 0.94, hair, 0, 0.88, -0.02, 0.13), bx(1.06, 0.8, 0.22, hair, 0, 0.56, -0.4, 0.1)); for (const sx of [-1, 1]) head.add(bx(0.13, 0.56, 0.62, hair, sx * 0.49, 0.62, -0.1, 0.055));
    [[-0.35, 0.22], [-0.12, 0.17], [0.12, 0.19], [0.35, 0.21]].forEach(([x, h], i) => { const b = bx(0.25, h, 0.1, i % 2 ? hi : hair, x, 0.86 - h / 2, 0.42, 0.045); b.rotation.z = (i % 2 ? 1 : -1) * 0.07; head.add(b); });
    for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * 0.54, 0.84, -0.08); head.add(p); const t = mesh(new THREE.TorusGeometry(0.12, 0.055, 10, 18), acc); t.rotation.y = Math.PI / 2; p.add(t); const g = []; let q = p; for (let i = 0; i < 5; i++) { const n = new THREE.Group(); n.position.y = i ? -0.2 : 0; q.add(n); const w = [0.24, 0.28, 0.26, 0.21, 0.14][i]; n.add(bx(w, 0.25, w * 0.92, i % 2 ? hi : hair, 0, -0.1, 0, w * 0.32)); g.push(n); q = n; } chains.push({ p, g, sx }); }
    const c = new THREE.Group(); c.position.set(0.37, 0.8, 0.49); c.scale.setScalar(0.85); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; const p = bx(0.1, 0.14, 0.05, white, Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0, 0.024); p.rotation.z = -a; c.add(p); } c.add(bx(0.08, 0.08, 0.08, acc, 0, 0, 0.02, 0.03)); head.add(c);
  } else {
    const r = rng(8), curl = (x, y, z, s) => head.add(bx(s, s, s, r() > 0.5 ? hair : hi, x, y, z, s * 0.36)); head.add(bx(1.04, 0.34, 0.92, hair, 0, 0.88, -0.04, 0.14), bx(1.04, 0.8, 0.24, hair, 0, 0.52, -0.38, 0.1));
    for (let i = 0; i < 6; i++) curl(-0.44 + i * 0.176, 0.92 + 0.05 * Math.sin(i * 2), 0.34, 0.26); for (let i = 0; i < 5; i++) for (const z of [0.05, -0.28]) curl(-0.4 + i * 0.2, 1.05, z, 0.28); for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) for (const z of [0.12, -0.16, -0.4]) curl(sx * 0.54, 0.86 - j * 0.2, z, 0.26);
    for (const sx of [-1, 1]) { const g = mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 32), std('#5a4a78')); g.position.set(sx * 0.165, 0.37, 0.47); head.add(g); } head.add(bx(0.06, 0.02, 0.02, '#5a4a78', 0, 0.38, 0.48, 0.008));
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = o !== face; }); face.receiveShadow = false;
  const st = {}, T = new THREE.Vector3(), S = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3(), E = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const ik = (a, world) => { up.worldToLocal(T.copy(world)); S.copy(a.s.position); dir.copy(T).sub(S); const d = Math.min(Math.max(dir.length(), 0.2), L1 + L2 - 0.005); dir.normalize(); const c = (L1 * L1 + d * d - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - c * c)); pole.set(a.sx * 0.75, -0.7, -0.35); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); E.copy(dir).multiplyScalar(c).addScaledVector(pole, h); q1.setFromUnitVectors(DOWN, S.copy(E).normalize()); T.copy(dir).multiplyScalar(d).sub(E).normalize(); q2.setFromUnitVectors(DOWN, T); a.s.quaternion.copy(q1); a.e.quaternion.copy(q1.invert().multiply(q2)); };
  return {
    root, head, up, arms, legs,
    place(x, z, ry = 0, s = 1, y = 0) { root.position.set(x, y, z); root.rotation.set(0, ry, 0); root.scale.setScalar(s); return this; },
    hand(i, v = new THREE.Vector3()) { root.updateWorldMatrix(true, true); return arms[i].hand.getWorldPosition(v); },
    // pose: stand / sit (坐沙发, y = 坐面高) / kneel; L R: 手要到的世界坐标; lean yaw pitch tilt; eyes: happy shock
    update(t, o = {}) {
      root.visible = true; const P = o.pose || 'stand', ry = root.position.y; let hip = 1.14;
      legs.forEach(({ h, k }, i) => { const sx = i ? 1 : -1, w = o.walk ? Math.sin(t * 6.5 + i * Math.PI) * 0.45 * o.walk : 0; if (P === 'sit') { h.rotation.set(-1.45, sx * -0.05, 0); k.rotation.x = 1.4 + 0.06 * Math.sin(t * 2.4 + i); hip = 0.16; } else if (P === 'kneel') { h.rotation.set(-1.5, sx * -0.16, 0); k.rotation.x = 2.95; hip = 0.34; } else { h.rotation.set(w, 0, 0); k.rotation.x = Math.max(0, -w) * 0.9; } h.position.y = hip; });
      const b = Math.sin(t * 2.3); up.position.y = hip + 0.008 * b; up.rotation.set(o.lean || 0, o.twist || 0, o.side || 0); up.scale.y = 1 + 0.008 * b;
      const yaw = (o.yaw || 0) + 0.04 * Math.sin(t * 0.9); head.rotation.set((o.pitch || 0) - (o.lean || 0) * 0.6 + 0.02 * Math.sin(t * 1.7) + (o.nod ? 0.09 * Math.sin(t * 6) : 0), yaw, (o.tilt || 0) + 0.03 * Math.sin(t * 1.1));
      st.happy = o.eyes === 'happy'; st.shock = o.eyes === 'shock'; st.blink = o.eyes === 'closed' || (!st.happy && !st.shock && (t % 2.9) < 0.12); st.look = o.look ?? 0.5 * Math.sin(t * 0.7); st.talk = o.talk ? Math.abs(Math.sin(t * 11)) * 0.7 : 0; drawGirlFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      chains.forEach(({ p, g, sx }) => { p.rotation.set(0.05 * b, 0, sx * (0.42 + 0.06 * Math.sin(t * 2.6 + sx) + (o.walk ? 0.12 * Math.sin(t * 6.5) : 0))); g.forEach((n, i) => { if (i) n.rotation.z = -sx * 0.1 + 0.05 * Math.sin(t * 2.6 - i * 0.6); }); });
      root.updateWorldMatrix(true, true); [o.L, o.R].forEach((v, i) => { const a = arms[i]; if (v) ik(a, v); else { a.s.quaternion.setFromEuler(new THREE.Euler(-0.08 + (o.walk ? (i ? 1 : -1) * 0.35 * Math.sin(t * 6.5) : 0), 0, a.sx * (0.12 + 0.02 * b))); a.e.quaternion.setFromEuler(new THREE.Euler(-0.25, 0, 0)); } }); return this;
    },
  };
}
