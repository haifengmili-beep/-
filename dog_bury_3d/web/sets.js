// 宠物医院
import * as THREE from 'three';
import { std, mesh } from './lib.js';
import { bx, cyl, sph, G } from './props.js';
// 浅蓝色宠物医院诊室
export function makeClinic() {
  const g = G(), BZ = -2.6, fl = mesh(new THREE.PlaneGeometry(40, 24), std('#f3e6d6'), false, true); fl.rotation.x = -Math.PI / 2; g.add(fl); const wall = mesh(new THREE.PlaneGeometry(40, 14), std('#b9def5'), false, true); wall.position.set(0, 7, BZ); g.add(wall, bx(40, 1.2, 0.06, '#ffffff', 0, 0.6, BZ + 0.03, 0.02), bx(40, 0.09, 0.1, '#8cc7ec', 0, 1.23, BZ + 0.05, 0.02)); for (let i = 0; i < 16; i++) { const l = bx(0.03, 0.01, 24, '#e3d2bd', -12 + i * 1.6, 0.003, 0, 0.004); l.castShadow = false; g.add(l); }
  g.add(bx(1.5, 1.5, 0.08, '#ffffff', -1.35, 3.5, BZ + 0.05, 0.12), sph(0.32, '#ff9fb8', -1.35, 3.32, BZ + 0.12, 1.15, 0.9, 0.15), ...[-0.4, -0.14, 0.14, 0.4].map((d, i) => sph(0.13, '#ff9fb8', -1.35 + d, 3.7 + (i % 3 ? 0.14 : 0), BZ + 0.12, 0.85, 1.1, 0.2)));
  g.add(bx(1.9, 0.09, 0.42, '#ffffff', 1.4, 3.0, BZ + 0.23, 0.03)); ['#ff9fb8', '#8fd0b0', '#ffd36a', '#c4b0f0', '#ffb08a'].forEach((c, i) => g.add(cyl(0.12, 0.13, 0.34 + (i % 3) * 0.08, c, 0.7 + i * 0.34, 3.23 + (i % 3) * 0.04, BZ + 0.25), cyl(0.07, 0.07, 0.09, '#ffffff', 0.7 + i * 0.34, 3.47 + (i % 3) * 0.08, BZ + 0.25)));
  const T = G(bx(2.5, 0.14, 1.25, '#ffffff', 0, 0.94, 0, 0.06), bx(2.3, 0.16, 1.08, '#9fd8cf', 0, 1.05, 0, 0.07), bx(1.6, 0.86, 0.75, '#e6edf5', 0, 0.44, 0, 0.08), bx(0.66, 0.6, 0.04, '#ffffff', -0.38, 0.46, 0.38, 0.03), bx(0.66, 0.6, 0.04, '#ffffff', 0.38, 0.46, 0.38, 0.03)); g.add(T); return { g, update() {} };
}
