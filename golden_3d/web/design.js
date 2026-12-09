// 金毛角色设定图: 四视图 + 表情 + 和猫/主人的身高对比 + 配色. window.renderSheet() 返回 PNG dataURL.
import * as THREE from 'three';
import { makeDog, makeCat, makeOwner, DOG, mesh } from './lib.js';
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '金');
const out = document.getElementById('out'), ctx = out.getContext('2d');
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#fff6ee', '#d9b2c4', 1.7));
const sun = new THREE.DirectionalLight('#fff0e0', 2.2); sun.position.set(4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; } sun.shadow.radius = 5; scene.add(sun);
const ground = mesh(new THREE.CircleGeometry(30, 48), new THREE.ShadowMaterial({ opacity: 0.18 }), false, true); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const dog = makeDog(), cat = makeCat(), owner = makeOwner(); scene.add(dog.root, cat.root, owner.root);
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
function shot(w, h, pos, tgt) {
  R.setSize(w, h, false); cam.aspect = w / h; cam.position.set(...pos); cam.lookAt(...tgt); cam.updateProjectionMatrix();
  R.render(scene, cam); return R.domElement;
}
function txt(s, x, y, size, fill, align = 'center', stroke = null, sw = 0) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function card(x, y, w, h, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill();
  if (label) { ctx.fillStyle = '#e39a2a'; ctx.beginPath(); ctx.roundRect(x + 18, y + 16, ctx.measureText ? 0 : 0, 0, 0); txt(label, x + w / 2, y + 34, 30, '#8a4a1a'); }
}
const INK = '#42263f';
window.renderSheet = () => {
  const bg = ctx.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#ffe7c2'); bg.addColorStop(1, '#ffd0de');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1920, 1080);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = 0; x < 1920; x += 48) for (let y = (x / 48 % 2) * 24; y < 1080; y += 48) ctx.fillRect(x, y, 6, 6);
  txt('金毛 · 角色设定', 60, 64, 64, INK, 'left'); txt('GOLDEN RETRIEVER — character sheet', 60, 116, 26, '#a0603a', 'left');
  txt('暖心大狗「阿金」· 圆角方块风 · 和浅粉方块猫同一世界', 1860, 76, 30, '#8a4a1a', 'right');
  // 四视图
  cat.root.visible = owner.root.visible = false; dog.root.visible = true; dog.root.position.set(0, 0, 0); dog.root.scale.setScalar(1);
  const views = [['正面', 0, 7.8], ['3/4 侧', 0.75, 10], ['侧面', Math.PI / 2, 11.8], ['背面', Math.PI, 7.8]];
  views.forEach(([lab, ry, d], i) => {
    const x = 50 + i * 345, y = 160;
    card(x, y, 325, 470, lab);
    dog.root.rotation.y = ry; dog.update(1.7, { wag: 0.5, yaw: 0, tilt: 0, pant: true });
    dog.headPivot.rotation.set(0, 0, 0);
    ctx.drawImage(shot(325, 420, [0, 1.15 + d * 0.1, d], [0, 1.2, 0]), x, y + 50);
  });
  txt('奶油色用在胸口、嘴套、爪子、腿后和尾巴下的羽毛', 740, 655, 24, '#a0603a');
  // 表情
  const ex = [['开心吐舌', { eyes: 'normal', pant: true }], ['眯眼笑', { eyes: 'happy', pant: true }], ['闭嘴乖巧', { eyes: 'normal', pant: false }], ['舔舔！', { eyes: 'happy', lick: 1 }]];
  dog.root.rotation.y = 0.35;
  ex.forEach(([lab, o], i) => {
    const x = 50 + i * 345, y = 680;
    card(x, y, 325, 360, lab);
    const t = lab === '舔舔！' ? Math.PI / 18 : 2.0;   // 舔舔时舌头最长
    dog.update(t, { wag: 0.5, ...o }); dog.headPivot.rotation.set(0.05, 0.15, 0.05);
    ctx.drawImage(shot(325, 300, [1.5, 2.0, 5.4], [0.45, 1.72, 1.0]), x, y + 56);
  });
  // 身高对比
  const cx = 1440, cy = 160;
  card(cx, cy, 440, 560, '身高对比');
  dog.root.visible = cat.root.visible = owner.root.visible = true;
  owner.root.position.set(-1.6, 0, -0.6); owner.root.rotation.y = 0.3; owner.update(1.0, { salute: true });
  dog.root.position.set(0.2, 0, 0); dog.root.rotation.y = 0.7; dog.update(2.0, { wag: 0.6 });
  cat.root.position.set(1.9, 0, 0.6); cat.root.scale.setScalar(0.62); cat.root.rotation.y = -0.4; cat.update(1.0, {});
  ctx.drawImage(shot(440, 500, [0.2, 2.4, 14], [0.2, 1.5, 0]), cx, cy + 56);
  txt('主人 · 阿金 · 小粉猫', cx + 220, cy + 535, 24, '#a0603a');
  // 配色
  const px = 1440, py = 740;
  card(px, py, 440, 300, '配色');
  [[DOG.fur, '金色毛'], [DOG.light, '奶油色'], [DOG.dark, '耳朵'], [DOG.tongue, '舌头'], [DOG.collar, '珊瑚项圈'], [DOG.nose, '鼻子']]
    .forEach(([c, n], i) => {
      const x = px + 30 + (i % 2) * 210, y = py + 90 + Math.floor(i / 2) * 66;
      ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, 48, 48, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(66,38,63,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      txt(n, x + 60, y + 24, n.length > 6 ? 17 : 22, INK, 'left');
    });
  return out.toDataURL('image/png');
};
window.READY = true;
