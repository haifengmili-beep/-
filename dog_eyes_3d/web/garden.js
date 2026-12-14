// 户外草地花园: 草坪 + 野餐垫 + 花 + 树 + 白栅栏 + 远山 + 云 + 长椅 + 路灯 + 串灯; 白天 / 金色傍晚 / 粉色日落 / 星空夜晚
import * as THREE from 'three';
import { rng, canvasTex, std, mesh, box, makeSparkles } from './lib.js';

export function makeGarden(scene, { sun, hemi, lampLight, setSky }) {
  const group = new THREE.Group(); scene.add(group);
  const R = rng(21);
  // 草坪: 亮绿 + 深浅草叶
  const grassTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#86d65a'; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 10;
      g.strokeStyle = ['#6fc24a', '#9be36b', '#7ccd52', '#b4ec7c'][i % 4]; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - l); g.stroke();
    }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(26, 26);
  const ground = mesh(new THREE.PlaneGeometry(90, 90), std('#ffffff', { map: grassTex }), false, true); ground.rotation.x = -Math.PI / 2; group.add(ground);
  // 小草丛 (实例化)
  {
    const geo = new THREE.ConeGeometry(0.05, 0.22, 4); geo.translate(0, 0.11, 0);
    const tufts = new THREE.InstancedMesh(geo, std('#5fbf45'), 700); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 700; i++) {
      const a = R() * Math.PI * 2, d = 2.9 + R() * 12;
      e.set((R() - 0.5) * 0.5, R() * 3, (R() - 0.5) * 0.5); q.setFromEuler(e);
      m.compose(new THREE.Vector3(Math.cos(a) * d, 0, 0.5 + Math.sin(a) * d), q, new THREE.Vector3(1, 0.7 + R() * 0.8, 1)); tufts.setMatrixAt(i, m);
    }
    tufts.receiveShadow = true; group.add(tufts);
  }
  // 粉白格子野餐垫
  const gingham = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,120,165,0.55)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); }
    g.strokeStyle = '#ff7aa8'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  });
  const blanket = mesh(new THREE.BoxGeometry(3.4, 0.03, 3.0), std('#ffffff', { map: gingham }), false, true); blanket.position.set(0.15, 0.015, 0.6); blanket.rotation.y = 0.12; group.add(blanket);
  // 花
  const flowers = [];
  const petalCols = ['#ff6fa5', '#ffd23f', '#b48cff', '#ffffff', '#ff8a5c', '#5cc8ff'];
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, d = 2.7 + R() * 6.5;
    const f = new THREE.Group(); f.position.set(Math.cos(a) * d, 0, 0.5 + Math.sin(a) * d); group.add(f);
    const hgt = 0.3 + R() * 0.25;
    const st = box(0.04, hgt, 0.04, '#4fae3c', 0.01); st.position.y = hgt / 2; f.add(st);
    const head = new THREE.Group(); head.position.y = hgt; f.add(head);
    const col = petalCols[i % petalCols.length];
    for (let k = 0; k < 4; k++) { const p = box(0.09, 0.04, 0.09, col, 0.03); p.position.set(Math.cos(k * Math.PI / 2) * 0.07, 0, Math.sin(k * Math.PI / 2) * 0.07); head.add(p); }
    const c = box(0.07, 0.06, 0.07, col === '#ffd23f' ? '#ff8a5c' : '#ffd23f', 0.02); c.position.y = 0.02; head.add(c);
    flowers.push({ f, ph: R() * 6 });
  }
  // 树 (绿色 + 樱花粉)
  const trees = [];
  const treeSpots = [[-5.5, -5.5], [5.8, -5.2], [-8.5, -1.5], [8.8, -0.5], [-3.0, -9.0], [3.6, -9.5], [-9.0, 4.5], [9.4, 5.0], [0.4, -12], [-7, -10], [7.5, -10.5]];
  treeSpots.forEach(([x, z], i) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); group.add(t);
    const s = 0.9 + R() * 0.5; t.scale.setScalar(s);
    const trunk = box(0.4, 1.8, 0.4, '#a8693f', 0.06); trunk.position.y = 0.9; t.add(trunk);
    const pink = i % 4 === 1;
    const cols = pink ? ['#ffb3cf', '#ff9cc2', '#ffc8dc'] : ['#4fbf5a', '#6fd36a', '#3fae52'];
    [[0, 2.3, 0, 2.0], [0.5, 2.9, 0.2, 1.4], [-0.5, 3.1, -0.2, 1.2]].forEach(([fx, fy, fz, fs], k) => { const fl = box(fs, fs * 0.85, fs, cols[k], 0.25); fl.position.set(fx, fy, fz); t.add(fl); });
    trees.push(t);
  });
  // 白色栅栏 (后面一圈)
  for (let a = -Math.PI * 0.95; a < -Math.PI * 0.05; a += 0.085) {
    const x = Math.cos(a) * 5.6, z = 0.3 + Math.sin(a) * 4.6;
    const p = box(0.12, 0.8, 0.08, '#ffffff', 0.03); p.position.set(x, 0.4, z); p.rotation.y = -a + Math.PI / 2; group.add(p);
  }
  for (const y of [0.3, 0.6]) {
    const pts = []; for (let a = -Math.PI * 0.95; a <= -Math.PI * 0.05; a += 0.02) pts.push(new THREE.Vector3(Math.cos(a) * 5.6, y, 0.3 + Math.sin(a) * 4.6));
    const rail = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.03, 6), std('#ffffff')); group.add(rail);
  }
  // 远山 + 小房子
  [[-28, -38, 22, '#7fd08a'], [8, -45, 28, '#5fbf86'], [34, -30, 20, '#9adf86'], [-45, -10, 20, '#6cc98f'], [45, 8, 22, '#83d47e']].forEach(([x, z, r, c]) => {
    const h = mesh(new THREE.SphereGeometry(r, 32, 16), std(c), false, false); h.scale.y = 0.35; h.position.set(x, -1, z); group.add(h);
  });
  [[-12, -16, '#ff9cc0'], [-9, -17, '#ffd36b'], [11, -16, '#9cc7ff'], [14, -15, '#c7a6ff'], [-15, -13, '#ffb08a']].forEach(([x, z, c]) => {
    const hs = new THREE.Group(); hs.position.set(x, 0, z); group.add(hs);
    const b = box(1.6, 1.4, 1.4, c, 0.08); b.position.y = 0.7; hs.add(b);
    const roof = mesh(new THREE.ConeGeometry(1.3, 0.9, 4), std('#ff6f7a')); roof.rotation.y = Math.PI / 4; roof.position.y = 1.85; hs.add(roof);
    const w = box(0.4, 0.4, 0.05, '#fff6c8', 0.02); w.position.set(0, 0.8, 0.71); hs.add(w); hs.userData.win = w;
  });
  // 云
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group(); const cm = std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35 });
    for (let k = 0; k < 4; k++) { const s = mesh(new THREE.SphereGeometry(1.3 + R() * 0.8, 16, 12), cm, false, false); s.position.set(k * 1.5 - 2.2, R() * 0.6, R() * 0.6); c.add(s); }
    c.userData = { x0: -40 + i * 13 + R() * 5, y: 11 + R() * 6, z: -35 - R() * 10, sp: 0.25 + R() * 0.2 };
    group.add(c); clouds.push(c);
  }
  // 长椅 (晚上坐着刷手机), 座面高 0.45
  const bench = new THREE.Group(); bench.position.set(-1.1, 0, -2.5); group.add(bench);
  { const wood = '#ff8a8a';
    const seat = box(2.4, 0.1, 0.7, wood, 0.04); seat.position.y = 0.4; bench.add(seat);
    for (const y of [0.75, 1.0]) { const bk = box(2.4, 0.16, 0.08, wood, 0.04); bk.position.set(0, y, -0.32); bench.add(bk); }
    for (const x of [-1.05, 1.05]) for (const z of [-0.28, 0.28]) { const l = box(0.1, 0.4, 0.1, '#ffffff', 0.03); l.position.set(x, 0.2, z); bench.add(l); }
    for (const x of [-1.05, 1.05]) { const l = box(0.1, 0.7, 0.1, '#ffffff', 0.03); l.position.set(x, 0.75, -0.32); bench.add(l); } }
  // 路灯
  const lamp = new THREE.Group(); lamp.position.set(-2.75, 0, -2.4); group.add(lamp);
  const pole = box(0.12, 2.6, 0.12, '#3d5a6a', 0.03); pole.position.y = 1.3; lamp.add(pole);
  const shade = box(0.42, 0.5, 0.42, '#fff3c4', 0.08); shade.material = std('#fff3c4', { emissive: new THREE.Color('#ffc96b'), emissiveIntensity: 0 }); shade.position.y = 2.8; lamp.add(shade);
  const cap = mesh(new THREE.ConeGeometry(0.4, 0.25, 4), std('#3d5a6a')); cap.rotation.y = Math.PI / 4; cap.position.y = 3.17; lamp.add(cap);
  lampLight.position.set(-2.75, 2.7, -2.2);
  // 串灯 (栅栏上方)
  const bulbs = [];
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * 0.9 + i * (Math.PI * 0.8 / 25);
    const b = mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#ffffff', { emissive: new THREE.Color(['#ffd36b', '#ff8ab8', '#8fd8ff', '#c7a6ff'][i % 4]), emissiveIntensity: 0 }), false, false);
    b.position.set(Math.cos(a) * 5.6, 1.15 - 0.12 * Math.sin((i % 5) / 4 * Math.PI), 0.3 + Math.sin(a) * 4.6); group.add(b); bulbs.push(b);
  }
  // 星星 / 月亮 / 萤火虫 / 蝴蝶
  const starGeo = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < 400; i++) { const a = R() * Math.PI * 2, e = 0.12 + R() * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 300, Math.sin(e) * 300, Math.sin(a) * Math.cos(e) * 300); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false })); group.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff4c8', fog: false })); moon.position.set(30, 45, -120); group.add(moon);
  const fireflies = makeSparkles(70, [12, 2.6, 10], '#ffe46b', 1.0, 31, 0.08); fireflies.position.set(0, 0.2, -0.5); group.add(fireflies);
  const butterflies = [];
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Group(); const col = i ? '#ffd23f' : '#ff7ab0';
    for (const sx of [-1, 1]) { const wg = new THREE.Group(); const w = mesh(new THREE.PlaneGeometry(0.22, 0.18), std(col, { side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.x = sx * 0.11; wg.add(w); b.add(wg); }
    const bd = box(0.04, 0.04, 0.16, '#4a2a3a', 0.015); b.add(bd);
    group.add(b); butterflies.push(b);
  }

  const MOODS = {
    day: { top: '#45a6ff', bot: '#c2ecff', sun: '#fff3e0', si: 2.6, sp: [5, 10, 6], hs: '#eaf6ff', hg: '#7cc46a', hi: 1.3, fog: '#cdeeff' },
    gold: { top: '#ff9a5a', bot: '#ffe2a8', sun: '#ffb46e', si: 2.5, sp: [8, 4.5, 4], hs: '#ffe4c8', hg: '#9cc46a', hi: 1.25, fog: '#ffdcaa' },
    sunset: { top: '#ee7cb2', bot: '#ffd3a3', sun: '#ffa088', si: 2.2, sp: [-7, 4, 5], hs: '#ffdcec', hg: '#9cc47a', hi: 1.3, fog: '#ffd2be' },
    night: { top: '#141d58', bot: '#5a3e90', sun: '#a9b8ff', si: 0.7, sp: [-4, 9, 5], hs: '#8f9ae6', hg: '#2f4a5a', hi: 0.85, fog: '#33306c' },
  };
  scene.fog = new THREE.Fog('#cdeeff', 22, 75);
  return {
    group, bench, lamp,
    setMood(name, gt, wide = true) {
      const m = MOODS[name];
      setSky(m.top, m.bot); sun.color.set(m.sun); sun.intensity = m.si; sun.position.set(...m.sp);
      hemi.color.set(m.hs); hemi.groundColor.set(m.hg); hemi.intensity = m.hi; scene.fog.color.set(m.fog);
      const night = name === 'night';
      stars.visible = moon.visible = night; fireflies.visible = night;
      lampLight.intensity = night ? 7 : 0; shade.material.emissiveIntensity = night ? 1.6 : 0;
      bulbs.forEach((b, i) => { b.material.emissiveIntensity = night ? 1.4 + 0.6 * Math.sin(gt * 2 + i) : 0; });
      fireflies.material.uniforms.uTime.value = gt;
      flowers.forEach(({ f, ph }) => { f.rotation.z = 0.08 * Math.sin(gt * 1.6 + ph); f.rotation.x = 0.05 * Math.sin(gt * 1.2 + ph * 2); });
      trees.forEach((t, i) => { t.rotation.z = 0.015 * Math.sin(gt * 0.8 + i); });
      clouds.forEach(c => { const u = c.userData; c.position.set(((u.x0 + gt * u.sp + 60) % 120) - 60, u.y, u.z); });
      butterflies.forEach((b, i) => {
        b.visible = wide && !night;
        const t = gt * 0.5 + i * 3;
        b.position.set(2.2 * Math.sin(t) + (i ? -1.2 : 1.4), 1.3 + 0.4 * Math.sin(t * 2.3) + i * 0.4, 1.8 + 1.2 * Math.cos(t * 0.8));
        b.rotation.y = -t; b.children[0].rotation.z = -0.9 * Math.sin(gt * 18); b.children[1].rotation.z = 0.9 * Math.sin(gt * 18);
      });
    },
    setStage() { scene.fog.color.set('#ffd0e0'); stars.visible = moon.visible = fireflies.visible = false; lampLight.intensity = 0; },
  };
}
