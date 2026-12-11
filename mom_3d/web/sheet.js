// 角色定妆图: PAGE=sheet.html node render.js preview 0  (t=0 女主, t=1 妈妈各年龄, t=2 小时候的你)
import * as THREE from 'three';
import { makePerson, makeMom, makeKid, makeBaby, box } from './lib.js';
const W = 1080, H = 1920, FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '妈');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#f2a7c3');
scene.add(new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.6));
const sun = new THREE.DirectionalLight('#fff0e0', 2.2); sun.position.set(3, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#d49a70' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
const out = document.getElementById('out'), ctx = out.getContext('2d');
const girl = makePerson(); scene.add(girl.root);
const AGES = [22, 28, 35, 46, 50, 58];
const moms = AGES.map(() => { const m = makeMom(); scene.add(m.root); return m; });
const kid = makeKid(), teen = makeKid(), baby = makeBaby(); scene.add(kid.root, teen.root, baby.root);
const OUT = { 22: { skirt: true, short: true, top: '#fff3c4' }, 28: { top: '#f2a2b8', bottom: '#f2a2b8' }, 35: { top: '#4fa39a', bottom: '#3f4a6e' },
  46: { top: '#e58a6a', bottom: '#6a5a78' }, 50: { top: '#7b6fc8', bottom: '#4d4a63' }, 58: { top: '#b6536b', apron: true } };
window.renderAt = (t) => {
  [girl.root, kid.root, teen.root, baby.root, ...moms.map(m => m.root)].forEach(r => r.visible = false);
  const labels = [];
  if (t < 0.5) {
    girl.root.position.set(0, 0, 0); girl.update(0.5, { wave: true, headYaw: 0.15 });
    cam.position.set(1.2, 2.4, 9); cam.lookAt(0, 1.8, 0);
  } else if (t < 1.5) {
    const row = t < 1.1 ? 0 : 1;
    moms.forEach((m, i) => { if ((i / 3 | 0) !== row) return; const x = (i % 3 - 1) * 1.9; m.root.position.set(x, 0, 0); m.root.rotation.y = -0.15 * (i % 3 - 1);
      m.update(0.5 + i, { age: AGES[i], ...OUT[AGES[i]] }); labels.push(['妈妈 ' + AGES[i] + '岁', m.root]); });
    cam.position.set(0, 2.2, 19); cam.lookAt(0, 1.7, 0);
  } else {
    kid.root.position.set(-1.6, 0, 0); kid.update(0.5, { hood: true, top: '#ffd34d', bottom: '#5b7fd6' });
    teen.root.position.set(0.2, 0, 0); teen.root.scale.setScalar(1.25); teen.update(0.5, { top: '#ffffff', bottom: '#3d5aa8', pack: false });
    baby.root.position.set(1.8, 1.0, 0.5); baby.update(0.5);
    labels.push(['7岁', kid.root], ['17岁', teen.root], ['婴儿', baby.root]);
    cam.position.set(0, 2.0, 15); cam.lookAt(0.1, 1.2, 0);
  }
  cam.updateMatrixWorld(); renderer.render(scene, cam); ctx.drawImage(renderer.domElement, 0, 0);
  ctx.font = `52px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = '#42263f'; ctx.fillStyle = '#fff';
  for (const [s, o] of labels) { const v = new THREE.Vector3(0, -0.4, 0); o.localToWorld(v); v.project(cam);
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H + 40; ctx.strokeText(s, x, y); ctx.fillText(s, x, y); }
  return out.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
