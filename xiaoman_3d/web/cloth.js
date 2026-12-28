// 会动的被子 (每帧按公式算顶点, 决定性) + 手臂 IK
import * as THREE from 'three';
import { clamp, lerp, smooth, canvasTex, rng } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function floralTex(repeatPatch = true) {   // 碎花旧被面: 米白底, 小红花, 格边, 一角有妈妈缝的补丁
  return canvasTex(1536, 1536, (g, w, h) => {
    g.fillStyle = '#f7ead6'; g.fillRect(0, 0, w, h); const r = rng(77);
    const flower = (x, y, s, c, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7fa37a'; for (const q of [0.6, 2.4]) { g.beginPath(); g.ellipse(Math.cos(q) * s * 1.5, Math.sin(q) * s * 1.5, s * 0.8, s * 0.35, q, 0, 7); g.fill(); }
      g.fillStyle = c; for (let i = 0; i < 5; i++) { const b = i / 5 * 6.283; g.beginPath(); g.arc(Math.cos(b) * s * 0.7, Math.sin(b) * s * 0.7, s * 0.58, 0, 7); g.fill(); } g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(0, 0, s * 0.42, 0, 7); g.fill(); g.restore(); };
    const N = 9; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) flower((i + 0.5 + (j % 2) * 0.35) * w / N + (r() - 0.5) * 30, (j + 0.5) * h / N + (r() - 0.5) * 30, 26 + r() * 10, ['#d9534f', '#e58a8a', '#c9433f'][(i + j) % 3], r() * 6);
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(217,83,79,0.45)'; g.beginPath(); g.arc(r() * w, r() * h, 4, 0, 7); g.fill(); }
    g.strokeStyle = '#c9594f'; g.lineWidth = 54; g.strokeRect(27, 27, w - 54, h - 54); g.strokeStyle = '#f7ead6'; g.lineWidth = 5; g.setLineDash([22, 14]); g.strokeRect(27, 27, w - 54, h - 54);
    // 补丁 (canvas 左上 -> uv (0,1))
    g.setLineDash([]); g.save(); g.translate(250, 250); g.rotate(0.06); g.fillStyle = '#8fb0d6'; g.fillRect(-105, -105, 210, 210); g.fillStyle = '#fff6ea'; g.beginPath(); g.moveTo(0, 62); g.bezierCurveTo(-95, -5, -45, -80, 0, -32); g.bezierCurveTo(45, -80, 95, -5, 0, 62); g.fill();
    g.strokeStyle = '#4c5f86'; g.lineWidth = 6; g.setLineDash([16, 11]); g.strokeRect(-92, -92, 184, 184); g.restore();
  });
}
export function plainTex(a = '#eef3f8', b = '#d5e0ec') { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }); }

// 双层网格: fn(u in -1..1, v in 0..1, out Vector3) 给中面; 沿法线挤出厚度并做绗缝鼓包
export function makeCloth(tex, nu = 60, nv = 72, th = 0.02) {
  const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  const id = (i, j, s) => s * n + j * (nu + 1) + i;
  for (let s = 0; s < 2; s++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = id(i, j, s); uv[k * 2] = i / nu; uv[k * 2 + 1] = 1 - j / nv; }
  for (let s = 0; s < 2; s++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j, s), b = id(i + 1, j, s), c = id(i, j + 1, s), d = id(i + 1, j + 1, s); s ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  const mid = new Float32Array(n * 3), v = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0);
  m.userData.set = (fn) => {
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu * 2 - 1, j / nv, v); const k = (j * (nu + 1) + i) * 3; mid[k] = v.x; mid[k + 1] = v.y; mid[k + 2] = v.z; }
    const g = (i, j, o) => { const k = (j * (nu + 1) + i) * 3; return o.set(mid[k], mid[k + 1], mid[k + 2]); };
    const t1 = V(0, 0, 0), t2 = V(0, 0, 0);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      g(Math.min(nu, i + 1), j, a); g(Math.max(0, i - 1), j, b); t1.subVectors(a, b); g(i, Math.min(nv, j + 1), a); g(i, Math.max(0, j - 1), b); t2.subVectors(a, b);
      t1.cross(t2).normalize(); g(i, j, v);
      const U = i / nu, W = j / nv, e = Math.min(1, Math.min(U, 1 - U, W, 1 - W) * 22), q = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(U * Math.PI * 6) * Math.sin(W * Math.PI * 7)), 0.4), h = th * q * Math.sqrt(e) + 0.001;
      const k = id(i, j, 0) * 3, k2 = id(i, j, 1) * 3;
      pos[k] = v.x - t1.x * h * 0.3; pos[k + 1] = v.y - t1.y * h * 0.3; pos[k + 2] = v.z - t1.z * h * 0.3;
      pos[k2] = v.x + t1.x * h; pos[k2 + 1] = v.y + t1.y * h; pos[k2 + 2] = v.z + t1.z * h;
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); m.visible = true;
  };
  return m;
}
export const wrinkle = (x, y, t = 0) => 0.5 * Math.sin(x * 17 + 3 * Math.sin(y * 7 + 1)) + 0.3 * Math.sin(y * 23 + x * 9 + 2) + 0.2 * Math.sin((x + y) * 31 + 4);

// 手臂 IK: 腕部到世界坐标 target; pole = 肘部朝向 (世界方向); fing/palm = 手指方向 / 手心朝向 (世界方向, 可省)
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function reach(H, i, target, pole, fing, palm, curl, k = 1) {
  const A = H.arms[i]; H.root.updateMatrixWorld(true);
  const s0 = A.sh.quaternion.clone(), e0 = A.el.quaternion.clone(), w0 = A.wr.quaternion.clone();
  const L1 = 0.27, L2 = 0.24, par = A.sh.parent, T = par.worldToLocal(target.clone()).sub(A.sh.position), d = clamp(T.length(), 0.08, L1 + L2 - 0.004);
  const b = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  const lv = V(0, -L1 - L2 * Math.cos(b), L2 * Math.sin(b)).normalize(), dir = T.normalize();
  const pq = par.getWorldQuaternion(new THREE.Quaternion()).invert(), pl = pole.clone().applyQuaternion(pq);
  const q1 = new THREE.Quaternion().setFromUnitVectors(lv, dir);
  const el = V(0, -1, 0).applyQuaternion(q1); el.addScaledVector(dir, -el.dot(dir)).normalize(); pl.addScaledVector(dir, -pl.dot(dir)).normalize();
  const ang = Math.atan2(dir.dot(V(0, 0, 0).crossVectors(el, pl)), el.dot(pl));
  A.sh.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(dir, ang).multiply(q1)); A.el.rotation.set(-b, 0, 0);
  if (fing) {
    H.root.updateMatrixWorld(true);
    const y = fing.clone().normalize().negate(), x = palm.clone().addScaledVector(y, -palm.dot(y)).normalize().multiplyScalar(i === 0 ? -1 : 1), z = V(0, 0, 0).crossVectors(x, y);
    _m.makeBasis(x, y, z); _q.setFromRotationMatrix(_m);
    A.wr.quaternion.copy(A.el.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(_q));
  }
  if (k < 1) { A.sh.quaternion.copy(s0.slerp(A.sh.quaternion, k)); A.el.quaternion.copy(e0.slerp(A.el.quaternion, k)); A.wr.quaternion.copy(w0.slerp(A.wr.quaternion, k)); }
  if (curl !== undefined) { A.fingers.forEach(([f, k2]) => { f.rotation.z = (i ? 1 : -1) * curl * 1.2; k2.rotation.z = (i ? 1 : -1) * curl * 1.3; }); }
  H.root.updateMatrixWorld(true);
}

// 让头朝向指定的世界方向 (dir = 脸朝哪, up = 头顶朝哪)
export function aim(H, dir, up, k = 1) {
  H.root.updateMatrixWorld(true); const z = dir.clone().normalize(), x = V(0, 0, 0).crossVectors(up, z).normalize(), y = V(0, 0, 0).crossVectors(z, x);
  _m.makeBasis(x, y, z); _q.setFromRotationMatrix(_m); const l = H.headG.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(_q);
  H.headG.quaternion.slerp(l, k); H.root.updateMatrixWorld(true);
}
