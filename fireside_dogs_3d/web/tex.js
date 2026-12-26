// 照片扫描材质 (CC0, 见 tex/SOURCES.md)
import * as THREE from 'three';
const L = new THREE.TextureLoader(), T = {}; await Promise.all(['brick_c', 'brick_n', 'snow_c', 'snow_n', 'snow_d', 'plank_c', 'plank_n', 'wood_c', 'wood_n', 'stone_c', 'stone_n', 'iron_n', 'cloth_n', 'sky'].map(async k => { T[k] = await L.loadAsync(`/tex/${k}.jpg`); }));
export const tex = (k, rep = [1, 1], rot = 0) => { const t = T[k].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.rotation = rot; t.anisotropy = 8; if (k.endsWith('_c') || k === 'sky') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export const pbr = (k, rep, o = {}) => { const { n = 1, rot = 0, ...q } = o; return new THREE.MeshStandardMaterial({ map: tex(k + '_c', rep, rot), normalMap: tex(k + '_n', rep, rot), normalScale: new THREE.Vector2(n, n), roughness: 0.85, metalness: 0, ...q }); };
