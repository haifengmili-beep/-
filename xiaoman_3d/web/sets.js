// 布景: 抢救室走廊 (x=0) / 抢救室 / 六十年前的集市 / 麦田. 单位米.
import * as THREE from 'three';
import { rbox, canvasTex, rng, clamp, lerp } from './util.js';
import { mat } from './human.js';
import { makeCloth, plainTex } from './cloth.js';
const PI = Math.PI, SANS = '"Noto Sans SC"';
export const add = (g, geo, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
export const cyl = (r, h, r2 = r, s = 24) => new THREE.CylinderGeometry(r, r2, h, s);
const glow = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k });
const text = (g, s, x, y, size, c, w = 700, al = 'center') => { g.font = `${w} ${size}px ${SANS}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
const lit = (tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
const paper = (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
const metal = () => mat('#c9d2da', { metalness: 0.55, roughness: 0.3 });

function shell(g, x0, x1, z0, z1, h, wall, low, floorM) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  add(g, new THREE.PlaneGeometry(w, d), floorM, cx, 0, cz, false).rotation.x = -PI / 2;
  add(g, new THREE.PlaneGeometry(w, d), '#eef2f4', cx, h, cz, false).rotation.x = PI / 2;
  for (const [ww, x, z, ry] of [[w, cx, z0, 0], [w, cx, z1, PI], [d, x0, cz, PI / 2], [d, x1, cz, -PI / 2]]) {
    const n = [Math.sin(ry), Math.cos(ry)];
    add(g, new THREE.PlaneGeometry(ww, h), wall, x, h / 2, z, false).rotation.y = ry;
    add(g, new THREE.PlaneGeometry(ww, 1.0), low, x + n[0] * 0.006, 0.5, z + n[1] * 0.006, false).rotation.y = ry;
    add(g, rbox(ww, 0.03, 0.02, 0.008), '#ffffff', x + n[0] * 0.012, 1.01, z + n[1] * 0.012, false).rotation.y = ry;
    add(g, rbox(ww, 0.1, 0.02, 0.006), '#8fa6b4', x + n[0] * 0.012, 0.05, z + n[1] * 0.012, false).rotation.y = ry;
  }
}
const floorTex = (a, b, rx, ry) => { const t = canvasTex(512, 512, (g) => { const r = rng(4); g.fillStyle = a; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,110,130,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 3, 3); } g.strokeStyle = b; g.lineWidth = 4; for (const q of [0, 256]) { g.strokeRect(q, -5, 256, 522); g.strokeRect(-5, q, 522, 256); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
export function drawSky(tex, mode, t) {
  const g = tex.userData.g, w = 512, h = 512, r = rng(4), C = { night: ['#0e1a40', '#3d4a86'], dawn: ['#86a9dc', '#ffcfa0'] }[mode], gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (mode === 'night') for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,230,${0.25 + 0.6 * Math.abs(Math.sin(t * 0.9 + i))})`; g.fillRect(r() * w, r() * 220, 3, 3); }
  else { const s = g.createRadialGradient(256, 330, 10, 256, 330, 260); s.addColorStop(0, 'rgba(255,246,214,1)'); s.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
  for (let i = 0, x = 0; x < w; x += 58, i++) { const bh = 90 + r() * 170; g.fillStyle = (mode === 'night' ? ['#20264f', '#2a2f60', '#1f2c54'] : ['#c79fb4', '#a3a8d0', '#dcae9f'])[i % 3]; g.fillRect(x, h - bh, 54, bh); for (let wy = h - bh + 16; wy < h - 10; wy += 30) for (let wx = x + 7; wx < x + 46; wx += 15) if (r() < 0.2) { g.fillStyle = mode === 'night' ? '#ffd98a' : '#fff1d0'; g.fillRect(wx, wy, 8, 13); } }
  tex.needsUpdate = true;
}
// 两只黑布鞋 (白布底, 红里子, 一根搭带). 鞋尖朝 +z
export function clothShoes() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.x = s * 0.043; g.add(q);
    const sole = add(q, cyl(0.5, 1, 0.5, 40), '#fbf6ea', 0, 0.009, 0); sole.scale.set(0.076, 0.018, 0.225);
    const geo = new THREE.SphereGeometry(1, 40, 24, 0, PI * 2, 0, PI / 2), p = geo.attributes.position; // 鞋面: 前高后低, 中间开口
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 0.036, Math.min(y, 0.72) * 0.062 + (z < -0.1 ? 0.004 : 0), z * 0.108); } geo.computeVertexNormals();
    add(q, geo, mat('#2b2a33', { roughness: 0.95 }), 0, 0.016, 0);
    const hole = add(q, new THREE.CircleGeometry(1, 36), mat('#b8433f', { roughness: 1 }), 0, 0.0615, -0.03, false); hole.rotation.x = -PI / 2; hole.scale.set(0.0245, 0.052, 1);
    const rim = add(q, new THREE.TorusGeometry(1, 0.07, 8, 40), mat('#f1e7d2', { roughness: 1 }), 0, 0.0612, -0.03, false); rim.rotation.x = -PI / 2; rim.scale.set(0.025, 0.053, 0.03);
    const st = add(q, rbox(0.06, 0.006, 0.013, 0.003), mat('#2b2a33'), 0, 0.066, -0.012); st.rotation.z = 0; add(q, new THREE.SphereGeometry(0.0055, 12, 10), '#f1e7d2', s * 0.027, 0.068, -0.012);
    const fl = add(q, new THREE.SphereGeometry(0.007, 12, 8), '#d9534f', 0, 0.056, 0.058, false); fl.scale.y = 0.5; for (let i = 0; i < 5; i++) { const a = i * 1.257, e = add(q, new THREE.SphereGeometry(0.006, 10, 8), '#ef8f8a', 0.0105 * Math.cos(a), 0.0555, 0.058 + 0.0105 * Math.sin(a), false); e.scale.y = 0.45; }
  }
  return g;
}
export function bench(n = 2) {
  const g = new THREE.Group(), w = n * 0.52;
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.52; add(g, rbox(0.48, 0.045, 0.44, 0.02), '#6fa6cf', x, 0.4, 0.02); const b = add(g, rbox(0.48, 0.42, 0.04, 0.02), '#6fa6cf', x, 0.67, -0.21); b.rotation.x = -0.12; }
  add(g, rbox(w, 0.05, 0.06, 0.01), metal(), 0, 0.35, 0); for (const s of [-1, 1]) { add(g, cyl(0.018, 0.35), metal(), s * (w / 2 - 0.08), 0.175, 0); add(g, rbox(0.05, 0.03, 0.42, 0.01), metal(), s * (w / 2 - 0.08), 0.015, 0); }
  return g;
}
export function clipboard() {   // 家属登记表
  const g = new THREE.Group();
  const tex = canvasTex(900, 1200, (c) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 900, 1200); text(c, '急诊患者家属登记表', 450, 95, 66, '#26354a'); c.fillStyle = '#26354a'; c.fillRect(60, 150, 780, 5);
    text(c, '患者：陈桂兰　　女　　89岁', 70, 215, 44, '#3b4a60', 500, 'left'); const Y = [290, 410, 530, 650, 770], X = [60, 340, 580, 840]; c.strokeStyle = '#7b8ba0'; c.lineWidth = 4; for (const y of [...Y, 890]) { c.beginPath(); c.moveTo(60, y); c.lineTo(840, y); c.stroke(); } for (const x of X) { c.beginPath(); c.moveTo(x, 290); c.lineTo(x, 890); c.stroke(); }
    c.fillStyle = 'rgba(120,170,210,0.22)'; c.fillRect(62, 292, 776, 116); [['姓名', '关系', '年龄'], ['李国强', '儿子', '66'], ['李秀英', '女儿', '62'], ['王美芳', '儿媳', '64'], ['李浩', '孙子', '38']].forEach((r, i) => r.forEach((s, j) => text(c, s, (X[j] + X[j + 1]) / 2, Y[i] + 62, i ? 56 : 46, i ? '#1f3f8a' : '#26354a', i ? 500 : 700)));
    });
  add(g, rbox(0.23, 0.31, 0.008, 0.004), '#a8764c', 0, 0, 0); add(g, new THREE.PlaneGeometry(0.21, 0.28), paper(tex), 0, -0.006, 0.0052, false); add(g, rbox(0.09, 0.025, 0.014, 0.005), metal(), 0, 0.146, 0.006);
  return g;
}
export function buildCorridor(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g); const Z0 = -1.5, Z1 = 6.4, H = 2.75;
  shell(g, -1.3, 2.3, Z0, Z1, H, '#e9f1f1', '#a9d2cb', new THREE.MeshStandardMaterial({ map: floorTex('#d3dee4', '#b9c8d0', 3, 6), roughness: 0.32 }));
  // 顶灯
  const lampM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4fbff', emissiveIntensity: 0.9 }); for (const z of [-0.4, 1.8, 4.0]) { add(g, rbox(1.1, 0.04, 0.32, 0.01), lampM, 0.5, H - 0.02, z, false); }
  // 抢救室的双开门 (往外开, 铰链在两侧)
  const inner = canvasTex(512, 640, (c) => { const q = c.createLinearGradient(0, 0, 0, 640); q.addColorStop(0, '#e3f6f3'); q.addColorStop(0.7, '#b4dcd8'); q.addColorStop(1, '#8fb9bb'); c.fillStyle = q; c.fillRect(0, 0, 512, 640); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? 'rgba(90,170,175,0.28)' : 'rgba(255,255,255,0.22)'; c.fillRect(i * 32, 60, 32, 470); } c.fillStyle = '#ffffff'; c.fillRect(140, 18, 240, 26); c.fillStyle = '#7fa6a8'; c.fillRect(0, 56, 512, 8); });
  add(g, new THREE.PlaneGeometry(1.68, 2.15), lit(inner), 0, 1.075, Z0 + 0.012, false).material.color.setScalar(0.95);
  for (const s of [-1, 1]) add(g, rbox(0.09, 2.2, 0.1, 0.015), '#dfe7ea', s * 0.88, 1.1, Z0 + 0.04); add(g, rbox(1.85, 0.09, 0.1, 0.015), '#dfe7ea', 0, 2.19, Z0 + 0.04);
  const frost = canvasTex(128, 256, (c) => { const q = c.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#f1fffb'); q.addColorStop(1, '#a9dcd8'); c.fillStyle = q; c.fillRect(0, 0, 128, 256); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(20, 0, 26, 256); });
  const leaves = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 0.835, 0, Z0 + 0.06); g.add(h); const q = -s * 0.415; add(h, rbox(0.82, 2.13, 0.045, 0.012), '#5fa79f', q, 1.07, 0); add(h, rbox(0.82, 0.02, 0.05, 0.004), '#4a8d86', q, 0.95, 0.002); add(h, rbox(0.8, 0.26, 0.052, 0.01), '#cfd8de', q, 0.15, 0);
    add(h, rbox(0.27, 0.62, 0.054, 0.03), '#e8f0f0', q - s * 0.1, 1.5, 0); add(h, new THREE.PlaneGeometry(0.21, 0.56), new THREE.MeshStandardMaterial({ map: frost, emissive: '#dffaf4', emissiveMap: frost, emissiveIntensity: 0.55, roughness: 0.4 }), q - s * 0.1, 1.5, 0.0285, false);
    add(h, new THREE.CapsuleGeometry(0.012, 0.26, 6, 12), metal(), q - s * 0.33, 1.05, 0.055); return h; });
  const sign = canvasTex(1024, 256, (c) => { c.fillStyle = '#c92f2f'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#ffd9d0'; c.lineWidth = 8; c.strokeRect(14, 14, 996, 228); text(c, '抢 救 室', 512, 134, 150, '#ffffff'); });
  add(g, rbox(1.34, 0.36, 0.1, 0.02), '#eceff0', 0, 2.47, Z0 + 0.06); add(g, new THREE.PlaneGeometry(1.28, 0.31), lit(sign), 0, 2.47, Z0 + 0.114, false);
  const stop = canvasTex(400, 200, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 400, 200); c.fillStyle = '#d23c3c'; c.beginPath(); c.arc(100, 100, 66, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(58, 86, 84, 28); text(c, '家属', 280, 66, 62, '#c92f2f'); text(c, '止步', 280, 138, 62, '#c92f2f'); });
  const doorSign = add(leaves[0], new THREE.PlaneGeometry(0.3, 0.15), paper(stop), 0.42, 1.12, 0.027, false); doorSign.visible = true;
  // 钟: 2:07 (sethm 可改)
  const clk = new THREE.Group(); clk.position.set(1.62, 2.12, Z0 + 0.03); g.add(clk); add(clk, cyl(0.17, 0.03, 0.17, 48), '#4a5a6a').rotation.x = PI / 2; add(clk, new THREE.CircleGeometry(0.152, 48), '#ffffff', 0, 0, 0.017, false); for (let i = 0; i < 12; i++) { const a = i / 6 * PI; add(clk, rbox(0.008, i % 3 ? 0.016 : 0.03, 0.004, 0.001), '#33404e', 0.128 * Math.sin(a), 0.128 * Math.cos(a), 0.019, false).rotation.z = -a; }
  const hd = [[0.075, 0.012, '#26323e'], [0.112, 0.008, '#26323e'], [0.12, 0.003, '#d23c3c']].map(([l, w, c], i) => { const p = new THREE.Group(); p.position.z = 0.021 + i * 0.002; clk.add(p); add(p, rbox(w, l, 0.003, 0.001), c, 0, l / 2 - 0.012, 0, false); return p; });
  // 墙上: 扶手, 宣传板
  add(g, new THREE.CapsuleGeometry(0.022, 7.2, 6, 12), '#d9b48a', -1.23, 0.9, 2.4).rotation.x = PI / 2; add(g, new THREE.CapsuleGeometry(0.022, 7.2, 6, 12), '#d9b48a', 2.23, 0.9, 2.4).rotation.x = PI / 2;
  const post = (title, c1, c2) => canvasTex(360, 480, (c) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, 360, 480); c.fillStyle = c1; c.fillRect(0, 0, 360, 100); text(c, title, 180, 52, 50, '#fff'); c.fillStyle = c2; c.beginPath(); c.arc(180, 215, 74, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(168, 170, 24, 90); c.fillRect(135, 203, 90, 24); for (let i = 0; i < 5; i++) { c.fillStyle = '#c4d0d6'; c.fillRect(40, 325 + i * 27, i === 4 ? 160 : 280, 10); } });
  for (const [t, a, b, z] of [['急诊须知', '#4f9e96', '#8fcfc4', 0.6], ['保持安静', '#5a8fc4', '#a9cdec', 2.6], ['关爱家人', '#e08a6a', '#f6c0a4', 4.5]]) { const tx = paper(post(t, a, b)); for (const s of [-1, 1]) { const x = s > 0 ? 2.285 : -1.285; const f = add(g, rbox(0.03, 0.8, 0.6, 0.01), '#dfe7ea', x, 1.62, z, false); const p = add(g, new THREE.PlaneGeometry(0.54, 0.74), tx, x - s * 0.018, 1.62, z, false); p.rotation.y = -s * PI / 2; } }
  const b1 = bench(2); b1.position.set(1.53, 0, Z0 + 0.3); g.add(b1); const b2 = bench(3); b2.position.set(0.5, 0, Z1 - 0.32); b2.rotation.y = PI; g.add(b2);
  // 尽头的窗
  const sky = canvasTex(512, 512, () => {}); add(g, new THREE.PlaneGeometry(1.5, 1.25), lit(sky), 0.5, 1.75, Z1 - 0.012, false).rotation.y = PI; for (const y of [1.12, 2.38]) add(g, rbox(1.62, 0.06, 0.06, 0.01), '#ffffff', 0.5, y, Z1 - 0.03, false); for (const x of [-0.27, 0.5, 1.27]) add(g, rbox(0.055, 1.3, 0.06, 0.01), '#ffffff', x, 1.75, Z1 - 0.03, false);
  // 绿植
  for (const [x, z] of [[-1.0, 5.9], [2.0, 5.9]]) { add(g, cyl(0.16, 0.3, 0.12), '#f0e6d8', x, 0.15, z); const r = rng(8); for (let i = 0; i < 16; i++) { const a = r() * 6.3, l = add(g, new THREE.SphereGeometry(0.5, 12, 8), ['#5fa86a', '#74bd7c', '#4c955c'][i % 3], x + Math.cos(a) * 0.12, 0.5 + r() * 0.45, z + Math.sin(a) * 0.12); l.scale.set(0.13, 0.5, 0.05); l.rotation.set((r() - 0.5) * 0.9, a, (r() - 0.5) * 0.9); } }
  // 地面倒影里的红光
  const halo = canvasTex(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,110,90,0.55)'); q.addColorStop(1, 'rgba(255,110,90,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }); const ha = add(g, new THREE.PlaneGeometry(2.0, 1.3), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false }), 0, 0.006, Z0 + 0.75, false); ha.rotation.x = -PI / 2; ha.castShadow = ha.receiveShadow = false;
  return { g, Z0, Z1, lampM, sky, halo: ha, door(a, b = a) { leaves[0].rotation.y = -a * 1.75; leaves[1].rotation.y = b * 1.75; }, clock(h, m, s) { hd[0].rotation.z = -(h % 12 + m / 60) / 6 * PI; hd[1].rotation.z = -m / 30 * PI; hd[2].rotation.z = -Math.floor(s) / 30 * PI; } };
}
export const BED = { top: 0.62, hip: -0.75, rec: 0.6 };
export function buildRoom(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g);
  shell(g, -2.0, 2.4, -2.1, 3.4, 2.75, '#e4f2ef', '#9fd0c8', new THREE.MeshStandardMaterial({ map: floorTex('#cfe0df', '#b3cbca', 4, 5), roughness: 0.35 }));
  // 床: 平的一段 + 抬起来的靠背
  const { top, hip, rec } = BED, sheet = mat('#ffffff', { roughness: 0.95 });
  add(g, rbox(0.96, 0.08, 1.5, 0.03), '#d6dfe4', 0, top - 0.17, hip + 0.68); add(g, rbox(0.92, 0.13, 1.42, 0.05), sheet, 0, top - 0.065, hip + 0.66);
  const bk = new THREE.Group(); bk.position.set(0, top, hip); bk.rotation.x = rec; g.add(bk); add(bk, rbox(0.92, 0.13, 1.05, 0.05), sheet, 0, -0.065, -0.5); add(bk, rbox(0.96, 0.05, 1.05, 0.03), '#d6dfe4', 0, -0.15, -0.5); const pl = add(bk, new THREE.SphereGeometry(1, 40, 24), mat('#eaf4fb', { roughness: 1 }), 0, 0.03, -0.66); pl.scale.set(0.34, 0.075, 0.2);
  for (const s of [-1, 1]) for (const z of [hip - 0.35, hip + 1.2]) { add(g, cyl(0.022, 0.4), metal(), s * 0.4, 0.25, z); add(g, cyl(0.045, 0.03), '#4a5a6a', s * 0.4, 0.045, z).rotation.z = PI / 2; } add(g, rbox(0.9, 0.05, 1.9, 0.02), metal(), 0, 0.36, hip + 0.35);
  add(g, rbox(0.98, 0.5, 0.05, 0.03), '#a9d2cb', 0, 0.62, hip + 1.42); add(g, rbox(0.98, 0.6, 0.05, 0.03), '#a9d2cb', 0, 1.02, hip - 1.02);
  for (const y of [0.66, 0.8]) add(g, new THREE.CapsuleGeometry(0.012, 0.75, 6, 12), metal(), -0.5, y, hip + 0.35).rotation.x = PI / 2;
  // 被子
  const q = makeCloth(plainTex('#dcebf7', '#b7d2ea'), 60, 60, 0.02); g.add(q);
  q.userData.set((u, v, o) => { const z = lerp(hip - 0.16, hip + 1.32, v), up = Math.max(0, hip - z) * 0.684, s = Math.abs(u) * 0.8, sg = Math.sign(u) || 1, flat = Math.min(s, 0.455), body = 0.2 * Math.exp(-((s / 0.21) ** 4)) * lerp(1, 0.8, v) + 0.012; const over = Math.max(0, s - 0.455); o.set(sg * (flat + 0.035 * Math.min(1, over * 9) + 0.01 * Math.sin(z * 17) * Math.min(1, over * 5)), top + 0.012 + up + body + 0.008 * Math.sin(z * 15 + u * 5) - over, z); });
  // 监护仪
  const mt = canvasTex(640, 440, () => {}); const mg = new THREE.Group(); mg.position.set(-0.82, 1.5, -1.5); mg.rotation.y = 0.5; g.add(mg); add(mg, rbox(0.62, 0.46, 0.1, 0.03), '#e8edf0', 0, 0, 0); add(mg, new THREE.PlaneGeometry(0.55, 0.38), lit(mt), 0, 0.012, 0.0515, false); add(g, cyl(0.02, 1.3), metal(), -0.82, 0.65, -1.52); add(g, cyl(0.2, 0.03, 0.22), '#4a5a6a', -0.82, 0.02, -1.52);
  const mon = (t, hr) => { const c = mt.userData.g; c.fillStyle = '#0a1a22'; c.fillRect(0, 0, 640, 440); const beat = 60 / hr, wave = (p) => { p = ((p % 1) + 1) % 1; const e = (a, b, k) => k * Math.exp(-(((p - a) / b) ** 2)); return e(0.18, 0.03, 0.14) + e(0.29, 0.011, -0.16) + e(0.32, 0.013, 1) + e(0.35, 0.012, -0.26) + e(0.55, 0.05, 0.24); };
    const line = (y, a, col, f) => { c.strokeStyle = col; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); const head = (t * 130) % 430; for (let x = 0; x < 430; x += 3) { const age = (head - x + 430) % 430; if (age > 405) { c.stroke(); c.beginPath(); continue; } const v = f(t - age / 130); c.lineTo(18 + x, y - a * v); } c.stroke(); };
    line(150, 90, '#5dff9b', (s) => wave(s / beat)); line(275, 34, '#6fd6ff', (s) => Math.pow(Math.max(0, Math.sin((s / beat) * PI * 2)), 1.6) + 0.25 * Math.max(0, Math.sin((s / beat) * PI * 2 - 1.2))); line(385, 26, '#ffd86a', (s) => Math.sin(s * 1.9));
    text(c, String(hr), 545, 110, 104, '#5dff9b'); text(c, '95', 545, 252, 80, '#6fd6ff'); text(c, '20', 545, 372, 70, '#ffd86a'); if ((t % beat) < 0.15) { c.fillStyle = '#ff6a7a'; c.beginPath(); c.arc(610, 40, 13, 0, 7); c.fill(); } mt.needsUpdate = true; };
  // 输液架
  const iv = new THREE.Group(); iv.position.set(-0.62, 0, -1.05); g.add(iv); add(iv, cyl(0.012, 1.95), metal(), 0, 0.98, 0); add(iv, rbox(0.3, 0.015, 0.015, 0.004), metal(), 0, 1.95, 0); const bag = add(iv, rbox(0.12, 0.2, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: '#e9f7ff', transparent: true, opacity: 0.8, roughness: 0.15 }), 0.12, 1.82, 0); add(iv, rbox(0.08, 0.08, 0.002, 0.001), '#ffffff', 0.12, 1.82, 0.027, false);
  add(iv, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.12, 1.72, 0], [0.13, 1.4, 0.03], [0.2, 1.05, 0.12], [0.36, 0.9, 0.28]].map(p => new THREE.Vector3(...p))), 30, 0.0035, 6), new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.2, transparent: true, opacity: 0.8 }));
  // 墙上的设备带 + 氧气流量瓶
  add(g, rbox(2.3, 0.18, 0.06, 0.02), '#f6f8f8', 0.3, 1.72, -2.06); for (let i = 0; i < 5; i++) add(g, rbox(0.09, 0.09, 0.02, 0.01), ['#7fc4b5', '#ffd27a', '#8fb4e3'][i % 3], -0.55 + i * 0.38, 1.72, -2.02); add(g, cyl(0.035, 0.16), new THREE.MeshStandardMaterial({ color: '#a9e0f4', roughness: 0.1, transparent: true, opacity: 0.75 }), 0.78, 1.52, -1.98); add(g, cyl(0.02, 0.09), '#5aa06a', 0.78, 1.64, -1.98);
  // 隔帘 (两侧)
  const cur = (x0, z0, x1, z1, c) => { const n = 90, geo = new THREE.PlaneGeometry(1, 2.0, n, 1), p = geo.attributes.position, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, f = 0.045 * Math.sin(u * l * 28); p.setXYZ(i, x0 + dx * u - dz / l * f, p.getY(i) + 1.25, z0 + dz * u + dx / l * f); } geo.computeVertexNormals(); add(g, geo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.95 })); const r = add(g, cyl(0.012, l), metal(), (x0 + x1) / 2, 2.27, (z0 + z1) / 2); r.rotation.set(PI / 2, 0, 0); if (Math.abs(dx) > Math.abs(dz)) r.rotation.set(0, 0, PI / 2); };
  cur(-1.35, -2.0, -1.35, 0.9, '#8fcfd0'); cur(1.75, -2.0, 1.75, -0.9, '#8fcfd0');
  // 床头柜
  add(g, rbox(0.42, 0.62, 0.4, 0.03), '#f3ead8', 0.86, 0.31, -1.8); add(g, rbox(0.36, 0.22, 0.01, 0.01), '#e0d2b8', 0.86, 0.44, -1.595); add(g, cyl(0.035, 0.09), '#8fb4e3', 0.8, 0.665, -1.75); add(g, cyl(0.06, 0.22), '#d9534f', 0.95, 0.73, -1.84);
  return { g, mon };
}
// ---------------- 六十年前的集市: 一条石板街, 两边是摊子和老房子, 傍晚
const skyDome = (g, stops, sunX, sunY) => { const t = canvasTex(1024, 1024, (c) => { const q = c.createLinearGradient(0, 0, 0, 1024); stops.forEach(([a, b]) => q.addColorStop(a, b)); c.fillStyle = q; c.fillRect(0, 0, 1024, 1024); const s = c.createRadialGradient(sunX, sunY, 14, sunX, sunY, 330); s.addColorStop(0, 'rgba(255,252,226,1)'); s.addColorStop(0.13, 'rgba(255,240,190,0.95)'); s.addColorStop(0.2, 'rgba(255,220,150,0.5)'); s.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = s; c.fillRect(0, 0, 1024, 1024);
  const r = rng(6); for (let i = 0; i < 9; i++) { const x = r() * 1024, y = 160 + r() * 330; for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(255,236,214,0.16)'; c.beginPath(); c.ellipse(x + (k - 3) * 34, y + (k % 2) * 8, 62, 15, 0, 0, 7); c.fill(); } }
  for (const [y, a, col] of [[640, 46, '#d9a985'], [690, 36, '#c4936a'], [735, 24, '#ab8650']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 1024); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, y - a * Math.sin(x * 0.008 + y) - a * 0.5 * Math.sin(x * 0.021 + y * 2)); c.lineTo(1024, 1024); c.fill(); } }); return add(g, new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }), 0, 6.2, -19, false); };
export function buildMarket(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g); const r = rng(17);
  const st = canvasTex(512, 512, (c) => { c.fillStyle = '#b08d6c'; c.fillRect(0, 0, 512, 512); const q = rng(3); for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const x = i * 110 - (j % 2) * 55, y = j * 64; c.fillStyle = ['#cbab88', '#c2a07c', '#d3b592', '#b99874'][Math.floor(q() * 4)]; c.beginPath(); c.roundRect(x + 4, y + 4, 102, 56, 12); c.fill(); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(5, 14);
  add(g, new THREE.PlaneGeometry(12, 32), new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 }), 0, 0, -4, false).rotation.x = -PI / 2;
  const tile = canvasTex(256, 256, (c) => { c.fillStyle = '#6a5f66'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#7d7178' : '#5a5058'; c.fillRect(i * 16, 0, 9, 256); } c.fillStyle = 'rgba(40,30,40,0.25)'; for (let j = 0; j < 8; j++) c.fillRect(0, j * 32, 256, 5); }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(2, 1); const tileM = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.95, side: THREE.DoubleSide });
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = 4 - i * 2.9, h = 2.6 + r() * 0.6, x = s * 3.5; add(g, rbox(1.6, h, 2.75, 0.02), ['#f3e2c6', '#eed6b4', '#e9d3bb'][i % 3], x, h / 2, z); add(g, rbox(0.04, 1.0, 2.75, 0.01), '#a9713f', x - s * 0.8, 0.5, z);
    const rf = add(g, new THREE.PlaneGeometry(2.95, 1.35), tileM, x - s * 0.62, h + 0.24, z); rf.rotation.set(-PI / 2, 0, 0); rf.rotation.order = 'ZXY'; rf.rotation.set(-PI / 2, 0, PI / 2); rf.rotation.set(0, 0, 0); rf.quaternion.setFromEuler(new THREE.Euler(-PI / 2 + 0.0, 0, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0))).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -s * -0.42));
    add(g, rbox(0.05, 1.85, 0.95, 0.01), '#8a5a3a', x - s * 0.8, 0.95, z - 0.5); for (const d of [-0.75, -0.25]) add(g, rbox(0.06, 1.7, 0.42, 0.01), '#a56d44', x - s * 0.805, 0.95, z + d); add(g, rbox(0.06, 0.75, 0.75, 0.01), '#7a4c30', x - s * 0.8, 1.5, z + 0.75); add(g, rbox(0.065, 0.65, 0.65, 0.01), glow('#ffdb94', 0.55), x - s * 0.8, 1.5, z + 0.75); for (const d of [0.55, 0.75, 0.95]) add(g, rbox(0.075, 0.68, 0.02, 0.004), '#7a4c30', x - s * 0.8, 1.5, z + d);
    // 红灯笼
    const L = add(g, new THREE.SphereGeometry(0.15, 24, 18), glow('#e0482f', 0.45), x - s * 1.05, 2.1, z + 0.1); L.scale.y = 0.85; for (const y of [0.13, -0.13]) add(g, cyl(0.06, 0.03), '#ffd27a', x - s * 1.05, 2.1 + y, z + 0.1); }
  const goods = [['#e0562f', '#ef7a3a', 0.055], ['#6fae4f', '#8cc46a', 0.07], ['#f0c04a', '#e8a83a', 0.05], ['#c9423f', '#e06a5a', 0.045], ['#8a5fa0', '#a97cba', 0.05], ['#f3ead0', '#e4d3a8', 0.06]];
  const flags = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 2.6 - i * 2.3 - (s > 0 ? 0.9 : 0), x = s * 1.95, c = ['#d9695a', '#5f97b8', '#e3a94c', '#7aa86a'][(i + (s > 0 ? 2 : 0)) % 4]; add(g, rbox(0.85, 0.06, 1.35, 0.015), '#b57f4e', x, 0.68, z); for (const a of [-1, 1]) for (const b of [-1, 1]) { add(g, cyl(0.025, 0.68), '#8a5a3a', x + a * 0.36, 0.34, z + b * 0.6); add(g, cyl(0.018, 1.95 + (a === s ? 0.25 : 0)), '#8a5a3a', x + a * 0.4, 0.98 + (a === s ? 0.12 : 0), z + b * 0.66); }
    const cl = canvasTex(256, 64, (k) => { for (let q = 0; q < 8; q++) { k.fillStyle = q % 2 ? '#f8ecd6' : c; k.fillRect(q * 32, 0, 32, 64); } }); const cm = new THREE.MeshStandardMaterial({ map: cl, side: THREE.DoubleSide, roughness: 0.95 }); const aw = add(g, new THREE.PlaneGeometry(1.5, 1.05), cm, x - s * 0.03, 2.07, z); aw.quaternion.setFromEuler(new THREE.Euler(-PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * 0.25));
    const fr = add(g, new THREE.PlaneGeometry(1.5, 0.16), cm, x - s * 0.54, 1.86, z); fr.rotation.y = PI / 2; flags.push(fr);
    for (let b = 0; b < 3; b++) { const G2 = goods[Math.floor(r() * goods.length)], bz = z - 0.43 + b * 0.43; add(g, cyl(0.19, 0.11, 0.15), '#c99a5f', x, 0.765, bz); for (let k = 0; k < 13; k++) { const a = r() * 6.3, q = 0.13 * Math.sqrt(r()); add(g, new THREE.SphereGeometry(G2[2], 14, 10), G2[k % 2], x + q * Math.cos(a), 0.83 + (0.13 - q) * 0.5, bz + q * Math.sin(a)); } } }
  skyDome(g, [[0, '#6f8fc4'], [0.38, '#f0b48c'], [0.62, '#ffd59a'], [1, '#ffdca8']], 512, 590);
  return { g, tick(t) { flags.forEach((f, i) => { f.rotation.x = 0; f.position.y = 1.86 + 0.012 * Math.sin(t * 2.4 + i); }); } };
}
export function buildWheat(scene, X) {
  const g = new THREE.Group(); g.position.x = X; scene.add(g); const r = rng(23);
  skyDome(g, [[0, '#7fa6da'], [0.36, '#ffc896'], [0.6, '#ffe2a4'], [1, '#ffe6b4']], 512, 560);
  add(g, new THREE.PlaneGeometry(40, 40), '#c99a3e', 0, 0, -4, false).rotation.x = -PI / 2; const path = add(g, new THREE.PlaneGeometry(1.35, 40), '#d8b07a', 0, 0.006, -4, false); path.rotation.x = -PI / 2;
  const tx = canvasTex(256, 512, (c) => { c.clearRect(0, 0, 256, 512); const q = rng(8); for (let i = 0; i < 13; i++) { const x = 24 + i * 17 + q() * 8, top = 60 + q() * 90, dx = (q() - 0.5) * 36; c.strokeStyle = ['#d3a03c', '#e2b552', '#bd8a2c'][i % 3]; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 512); c.quadraticCurveTo(x, 300, x + dx, top + 60); c.stroke(); c.fillStyle = ['#f0c456', '#e8b440', '#f7d274'][i % 3]; for (let k = 0; k < 7; k++) { for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + dx + s * 5.5, top + k * 11, 7, 10, s * 0.45, 0, 7); c.fill(); } } c.strokeStyle = '#f5d787'; c.lineWidth = 2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + dx, top + 8); c.lineTo(x + dx + k * 8, top - 38); c.stroke(); } if (i % 3 === 0) { c.strokeStyle = '#c9a044'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 420); c.quadraticCurveTo(x + 22, 330, x + 46, 370); c.stroke(); } } });
  const U = { value: 0 }, m = new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, emissive: '#ffd27a', emissiveMap: tx, emissiveIntensity: 0.16 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = U; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 ip = instanceMatrix[3].xyz; float k = uv.y*uv.y; transformed.x += k*(0.05*sin(uT*1.6 + ip.x*1.3 + ip.z*0.9) + 0.02*sin(uT*3.7 + ip.x*4.)); }`); };
  const N = 5200, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.86), m, N), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color(); let n = 0;
  while (n < N) { const z = 3.6 - Math.pow(r(), 1.3) * 17, x = (r() - 0.5) * lerp(7, 17, clamp((3.6 - z) / 14)); if (Math.abs(x) < 0.82) continue; const s = 0.85 + r() * 0.35; Q.setFromEuler(new THREE.Euler(0, (r() - 0.5) * 2.2, 0)); M4.compose(new THREE.Vector3(x, 0.42 * s, z), Q, new THREE.Vector3(s, s, s)); im.setMatrixAt(n, M4); im.setColorAt(n, col.setHSL(0.11 + r() * 0.02, 0.6, 0.72 + r() * 0.2)); n++; }
  im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; g.add(im);
  return { g, tick(t) { U.value = t; } };
}
// 鼻氧管: 挂在头上
export function cannula(head) {   // 每个点都贴着脸的表面走, 侧脸时也不会悬空
  const m = new THREE.MeshStandardMaterial({ color: '#bfeee0', roughness: 0.2, transparent: true, opacity: 0.92 }), g = new THREE.Group(); head.add(g);
  const face = head.children.find(c => c.geometry && c.visible && c.geometry.attributes.position.count === 73 * 55); face.updateWorldMatrix(true, false); face.geometry.computeBoundingSphere();
  const ray = new THREE.Raycaster(), inv = face.matrixWorld;
  const on = (x, y, z, off) => { const d = new THREE.Vector3(x, y, z).normalize(), o = d.clone().multiplyScalar(0.4).applyMatrix4(inv), e = new THREE.Vector3().applyMatrix4(inv); ray.set(o, e.clone().sub(o).normalize()); const h = ray.intersectObject(face)[0]; return face.worldToLocal(h.point.clone()).add(d.multiplyScalar(off)); };
  const path = (pts, off, r) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), q = []; for (let i = 0; i <= 26; i++) { const p = c.getPoint(i / 26); const v = on(Math.abs(p.x), p.y, p.z, off); if (p.x < 0) v.x *= -1; q.push(v); } add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 60, r, 8), m); };
  for (const s of [-1, 1]) {
    path([[0, -0.0505, 0.119], [0.03, -0.047, 0.1155], [0.058, -0.038, 0.105], [0.088, -0.022, 0.076], [0.108, 0.002, 0.03], [0.116, 0.022, 0.0]].map(([x, y, z]) => [s * x, y, z]), 0.0016, 0.0024);
    path([[0.116, 0.0, 0.004], [0.112, -0.04, 0.01], [0.088, -0.085, 0.015], [0.04, -0.118, 0.012]].map(([x, y, z]) => [s * x, y, z]), 0.0014, 0.002);
    add(g, cyl(0.0024, 0.01), m, s * 0.0065, -0.0465, 0.1165);
  }
  return g;
}
