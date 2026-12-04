// "全世界的猫": 用 InstancedMesh 画成百上千只方块猫 (各种毛色), 每帧重新摆放.
// 用法: crowd.begin(); crowd.add({x,y,z,yaw,s,id,q?,happy?,drop?}); ... crowd.end(t);
import * as THREE from 'three';
import { rbox, canvasTex, drawFace, rng } from './lib.js';

// 世界各地的猫: 橘猫 / 奶牛灰 / 黑猫 (偏灰紫, 好看清脸) / 白猫 / 三花奶油 / 蓝猫 / 狸花棕 / 暹罗奶咖
const FURS = [['#f6a85e', '#e07f3a'], ['#c9c3cf', '#9d95a6'], ['#5d5266', '#433a4b'], ['#fbf6f0', '#e8dccd'],
  ['#f3dcb8', '#d9a86f'], ['#a9b6cc', '#8695b0'], ['#c58f62', '#9a6844'], ['#efe0cc', '#8a6a5a'], ['#ffd1a6', '#f19a62']];

function faceTex(eyes) {
  const t = canvasTex(520, 440, () => {});
  if (eyes === 'sleep') drawFace(t.userData.g, { open: 0, eyes: 'normal', look: 0, lookY: 0, shine: 0, mouth: 'w' });
  else drawFace(t.userData.g, { open: 1, eyes, look: 0, lookY: 0, shine: 1, mouth: 'w' });
  return t;
}

export function makeCrowd(max = 2600) {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
  const parts = [];   // {mesh, local:Matrix4, head:bool, tail:bool, dark:bool}
  const add = (geo, local, o = {}) => {
    const m = new THREE.InstancedMesh(geo, o.mat || mat, max);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    if (!o.mat) m.setColorAt(0, new THREE.Color());
    root.add(m); parts.push({ mesh: m, local, ...o }); return m;
  };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  add(rbox(1.0, 0.82, 1.45, 0.08), M(0, 0.47, -0.5));
  for (const sx of [-1, 1]) {
    add(rbox(0.28, 0.44, 0.32, 0.05), M(sx * 0.25, 0.22, 0.14), { leg: sx });
    add(rbox(0.3, 0.42, 0.62, 0.08), M(sx * 0.42, 0.22, -0.92));
  }
  add(rbox(1.28, 1.06, 1.0, 0.07), M(0, 1.24, 0.2), { head: true });
  const ear = new THREE.ConeGeometry(0.3, 0.62, 4, 1); ear.rotateY(Math.PI / 4);
  for (const sx of [-1, 1]) add(ear, M(sx * 0.38, 2.04, 0.22, 0, 0, -sx * 0.14), { head: true, dark: true, ear: sx });
  add(rbox(0.17, 1.0, 0.17, 0.06), M(0, 0.55, 0), { tail: true, dark: true });
  const plane = new THREE.PlaneGeometry(1.2, 1.0);
  const faceN = add(plane, M(0, 1.23, 0.706), { head: true, mat: new THREE.MeshStandardMaterial({ map: faceTex('normal'), transparent: true, roughness: 0.6 }), face: 'normal' });
  const faceH = add(plane, M(0, 1.23, 0.706), { head: true, mat: new THREE.MeshStandardMaterial({ map: faceTex('happy'), transparent: true, roughness: 0.6 }), face: 'happy' });
  const faceS = add(plane, M(0, 1.23, 0.706), { head: true, mat: new THREE.MeshStandardMaterial({ map: faceTex('sleep'), transparent: true, roughness: 0.6 }), face: 'sleep' });
  faceN.castShadow = faceH.castShadow = faceS.castShadow = false;

  const list = [];
  const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _h = new THREE.Matrix4(), _t = new THREE.Matrix4(), _c = new THREE.Color();
  const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const neck = new THREE.Vector3(0, 0.78, 0.12), tailBase = new THREE.Vector3(0, 0.72, -1.18);
  return {
    root, FURS,
    begin() { list.length = 0; },
    add(c) { if (list.length < max) list.push(c); },
    get n() { return list.length; },
    end(t) {
      const counts = new Map(parts.map(p => [p, 0]));
      for (const c of list) {
        const id = c.id ?? 0, r = rng(id * 7919 + 13); r();
        const ph = r() * 10, fur = FURS[(c.fur ?? Math.floor(r() * FURS.length)) % FURS.length];
        const s = c.s ?? 0.4;
        const hop = (c.hop ?? 0.3) * Math.abs(Math.sin(t * 5 + ph)) * 0.35;
        _p.set(c.x, (c.y ?? 0) + (hop + (c.drop ?? 0)) * s, c.z);
        if (c.q) _q.copy(c.q); else _q.setFromEuler(_e.set(0, c.yaw ?? 0, c.roll ?? 0));
        _w.compose(_p, _q, _s.set(s * (c.sx ?? 1), s * (c.sy ?? 1) * (1 + 0.03 * Math.sin(t * 2.3 + ph)), s * (c.sz ?? 1)));
        // 头: 绕脖子扭/歪
        _q.setFromEuler(_e.set(0.05 * Math.sin(t * 1.9 + ph), (c.look ?? 0) + 0.3 * Math.sin(t * 1.1 + ph), 0.14 * Math.sin(t * 1.6 + ph * 2)));
        _h.makeTranslation(neck.x, neck.y, neck.z).multiply(_t.makeRotationFromQuaternion(_q)).multiply(_t.makeTranslation(-neck.x, -neck.y, -neck.z));
        for (const p of parts) {
          if (p.face && p.face !== (c.face ?? (c.happy ?? (id % 3 === 0) ? 'happy' : 'normal'))) continue;
          _m.copy(_w);
          if (p.head) _m.multiply(_h);
          if (p.tail) {
            _m.multiply(_t.makeTranslation(tailBase.x, tailBase.y, tailBase.z))
              .multiply(_t.makeRotationFromEuler(_e.set(-0.45, 0, 0.35 * Math.sin(t * 3 + ph))));
          }
          if (p.leg && c.walk) _m.multiply(_t.makeTranslation(0, 0.42, 0.12)).multiply(_t.makeRotationX(0.5 * Math.sin(t * 9 + ph + (p.leg > 0 ? Math.PI : 0)))).multiply(_t.makeTranslation(0, -0.42, -0.12));
          _m.multiply(p.local);
          if (p.ear) _m.multiply(_t.makeRotationX(-0.3 * Math.max(0, Math.sin(t * 1.7 + ph + p.ear)) ** 12));
          const k = counts.get(p);
          p.mesh.setMatrixAt(k, _m);
          if (!p.mat) p.mesh.setColorAt(k, _c.set(p.dark ? fur[1] : fur[0]));
          counts.set(p, k + 1);
        }
      }
      for (const p of parts) {
        p.mesh.count = counts.get(p); p.mesh.instanceMatrix.needsUpdate = true;
        if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
