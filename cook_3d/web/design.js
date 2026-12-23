// 定妆照: t = 0 全员正面, 1 妈妈特写 (笑/愣/哭), 2 女儿+妈妈半身
import * as THREE from 'three'; import { makeHuman, mixFace, FACE } from './human.js'; import { CAST } from './cast.js';
const W = 1600, H = 1000, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#f8dfc6'); sc.add(new THREE.HemisphereLight('#fff6ea', '#e0b8a0', 1.9)); const s = new THREE.DirectionalLight('#ffe9cc', 2.0); s.position.set(2, 4, 4); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = 0.015; Object.assign(s.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sc.add(s);
const fl = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshStandardMaterial({ color: '#efc9a2' })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
const P = {}; for (const k in CAST) { P[k] = makeHuman(CAST[k]); sc.add(P[k].root); }
const olds = [0, 1].map(() => { const h = makeHuman(CAST.old); sc.add(h.root); return h; });
const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 50);
window.renderAt = (t) => { const all = [...Object.values(P), ...olds]; all.forEach(p => { p.root.visible = false; }); const put = (p, x, ry, pose, f, o) => { p.root.position.set(x, 0, 0); p.root.rotation.y = ry; p.update(1, pose, f, { blink: false, ...o }); };
  if (t === 0) { put(P.old, -1.05, 0.15, { spine: [0.1, 0, 0] }, 'smile'); put(P.dau, -0.35, -0.1, {}, 'smile'); put(P.ymom, 0.4, 0.1, {}, 'soft'); put(P.kid, 1.05, -0.2, {}, 'grin'); cam.position.set(0, 1.15, 4.6); cam.lookAt(0, 0.8, 0); }
  if (t === 1) { put(P.old, -0.42, 0.12, {}, 'smile'); put(olds[0], 0, 0, {}, 'worried'); put(olds[1], 0.42, -0.3, {}, { ...FACE.teary, mouth: [0.6, 0] }); cam.position.set(0, 1.45, 2.05); cam.lookAt(0, 1.3, 0); }
  if (t === 2) { put(P.old, -0.55, 0.9, {}, 'soft'); put(P.dau, 0.0, -0.5, {}, 'tired'); put(P.kid, 0.55, -0.4, {}, 'smile'); cam.position.set(0, 1.3, 2.6); cam.lookAt(0, 1.1, 0); }
  r.render(sc, cam); const c = document.getElementById('out').getContext('2d'); c.drawImage(r.domElement, 0, 0); return document.getElementById('out').toDataURL('image/jpeg', 0.93); };
window.READY = true;
