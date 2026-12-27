// 第五集全体毛绒角色. 每只都是 makePup 出来的, 外面再包一层: 难过的眉毛、眼泪、蓬毛、大衣
import { THREE, V, clamp, smooth, lerp, std, mesh, group, rbox, ball, cyl, fur, fball, taper, ringGeo, blob, canvasTex } from './furlib.js';
import { makePup, santaHat, bow, scarf, PUPS } from './pup.js';
import { makePlushCat } from './plushcat.js';
const C = c => new THREE.Color(c), RED = '#e0343c', WHT = '#fffaf2';
export { santaHat };
// 圣诞大衣的颜色: 白边 + 白门襟 + 黑腰带 + 金扣
export const santaCoat = p => { if (p.y < 0.29 || p.y > 0.93) return WHT; if (p.y > 0.46 && p.y < 0.56) return p.z > 0.2 && Math.abs(p.x) < 0.085 ? '#ffc93a' : '#2a2026'; return p.z > 0 && Math.abs(p.x) < 0.05 ? WHT : RED; };
const rainCoat = p => p.y < 0.26 ? '#f3b400' : (p.z > 0 && Math.abs(p.x) < 0.035 && Math.sin(p.y * 40) > 0.6) ? '#ffffff' : '#ffce2e';

export function dress(p, { eyeX = 0.3, eyeY = 0.0, browCol = '#5a3a40' } = {}) {   // 加表情
  const ink = std(browCol, { roughness: 0.6 }), brows = [-1, 1].map(k => { const b = mesh(new THREE.CapsuleGeometry(0.018, 0.13, 4, 8), ink, k * eyeX, eyeY + 0.27, 0.62); b.castShadow = false; p.head.add(b); return b; });
  const wet = new THREE.MeshStandardMaterial({ color: '#8fd8ff', emissive: '#5cbcf2', emissiveIntensity: 0.55, roughness: 0.1 }), tears = [-1, 1].map(k => [0, 1].map(j => { const b = ball(wet, 0, 0, 0, 0.05, 0.07, 0.04); b.castShadow = false; p.head.add(b); return b; }));
  const furs = []; p.root.traverse(o => { if (o.userData.un) furs.push(o); }); const inHead = new Set(); p.head.traverse(o => inHead.add(o));
  const up = p.update, hat = p.spec.hatObj; p.hat = hat || null;
  p.act = (t, a = {}) => {   // sad 0..1, cry 0..1, angry 0..1, puff 0..1 (毛炸开), shiver, hat
    p.root.visible = true; const sh = (a.shiver || 0) * 0.03 * Math.sin(t * 58); up(t, { ...a, lean: (a.lean || 0) + sh, twist: (a.twist || 0) }); p.hop.position.x = sh * 0.6; if (hat) hat.visible = a.hat !== false;
    const s = a.sad || 0, g = a.angry || 0; brows.forEach((b, i) => { const k = i ? 1 : -1; b.visible = s > 0.05 || g > 0.05 || !!a.browUp; b.rotation.set(0, k * 0.3, Math.PI / 2 + k * (-0.45 * s + 0.4 * g)); b.position.y = eyeY + 0.29 + 0.05 * (a.browUp || 0) + 0.02 * s; b.position.z = 0.665 - 0.05; });
    const c = a.cry || 0; tears.forEach((pr, i) => pr.forEach((b, j) => { const k = i ? 1 : -1, u = (t * 0.75 + j * 0.5 + i * 0.23) % 1; b.visible = c > 0.05 && u < 0.92; const q = c * Math.min(1, u * 6) * (0.7 + 0.5 * u); b.scale.set(0.05 * q, 0.072 * q, 0.04 * q); const y = eyeY - 0.13 - 0.36 * u * u; b.position.set(k * (eyeX + 0.04 + 0.09 * u), y, 0.645 * Math.sqrt(Math.max(0.05, 1 - (y / 0.75) ** 2 - ((eyeX + 0.1) / 1.0) ** 2)) + 0.12); }));
    const f = a.puff || 0; furs.forEach(o => { o.userData.un.uLen.value = o.userData.len * (1 + (inHead.has(o) ? 0.45 : 1.9) * f); o.userData.un.uBend.value.y = lerp(o.userData.by ??= o.userData.un.uBend.value.y, -0.05, f); });
  };
  p.root.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); return p;
}
export function makeBeard() { const g = group(), F = { len: 0.1, n: 12, d: 9, freq: 52 }; for (const [x, y, z, r, q] of [[0, -0.46, 0.42, 0.27, 0.26], [-0.26, -0.38, 0.4, 0.2, 0.18], [0.26, -0.38, 0.4, 0.2, 0.18], [0, -0.68, 0.38, 0.17, 0.2], [-0.47, -0.2, 0.32, 0.13, 0.16], [0.47, -0.2, 0.32, 0.13, 0.16]]) g.add(fball(WHT, x, y, z, r, q, 0.15, F)); return g; }
// 芒果: 圣诞装 / 平常 (抹茶樱桃领巾) 两套身体, 换装时切换
export function makeMangoS() { const p = dress(makePlushCat('pink', { coat: santaCoat }), { eyeX: 0.3, eyeY: -0.075, browCol: '#a8506a' }); p.beard = makeBeard(); p.head.add(p.beard); return p; }
export function makeMangoC() { const cherry = () => { const g = group(), sc = scarf('#9cc98a', 0.36, 0.0); g.add(sc); for (const k of [-1, 1]) g.add(ball(std('#e0344a', { roughness: 0.25 }), k * 0.075, -0.2, 0.52, 0.06)); return g; }; return dress(makePlushCat('pink', { neck: cherry }), { eyeX: 0.3, eyeY: -0.075, browCol: '#a8506a' }); }
export function koalaLike(o) {
  const G = '#c3c6dc', W = '#ffffff', p = makePup({ seed: o.seed ?? 3, base: G, belly: W, sock: G, ear: 'round', earCol: '#b9bcd4', earIn: '#ffd9de', earS: 1.12, len: 0.095, tail: 'none', brow: null, muzS: 0.62, muzL: 0.62, muzY: -0.24, muzZ: 0.53, muz: '#eceaf4', lipT: 0.012, lipZ: 0.045, lip: '#6d3c48', nose: '#2c262e', eye: 1.02, eyeX: 0.33, eyeY: -0.03, iris: '#c98a5a', deep: '#5c3018', blush: '#ff9fb0', blX: 0.52, blY: -0.26, blR: 0.11, furO: { bend: [0, -0.6, 0], dark: 0.74 }, face: (q, u) => u.z > 0 ? C(G).lerp(C(W), 0.75 * smooth(1.3 - Math.hypot(q.x / 0.34, (q.y + 0.42) / 0.2))) : null, ...o });
  p.nose.scale.set(0.105, 0.15, 0.075); p.nose.position.y = 0.13; p.tail.clear(); p.neck.scale.setScalar(1.1); return dress(p, { eyeX: 0.33, eyeY: -0.03 });
}
export const makeKid = () => koalaLike({ neck: () => scarf('#58b7f0', 0.37, 0.18) });
export const makeKidS = () => koalaLike({ coat: santaCoat });
export const makeMum = () => koalaLike({ seed: 9, neck: () => scarf('#ff8fb4', 0.38, -0.18), extra: head => { const b = bow('#ff6f9f', 1.15); b.position.set(0.36, 0.62, 0.2); b.rotation.z = -0.3; head.add(b); } });
export function makeWombat() {   // Steve: 圆眼镜 + 大胡子 + 皮围裙
  const B = '#a07f66', p = makePup({ seed: 12, base: B, belly: '#c9ab8e', ear: 'round', earS: 0.62, earX: 0.52, earY: 0.5, earCol: '#8d6d56', earIn: '#e8b9a6', len: 0.07, tail: 'stub', brow: null, muzS: 0.95, muzL: 0.9, nose: '#33262a', eye: 0.8, eyeX: 0.28, eyeY: 0.03, sock: '#7d5f4a', furO: { bend: [0, -0.6, 0], dark: 0.72 }, coat: q => q.z > 0.12 && Math.abs(q.x) < 0.4 && q.y < 0.86 ? (Math.abs(q.y - 0.42) < 0.02 ? '#5e3820' : '#8f5a34') : '#9fc4e6',
    extra: head => { const f = std('#d9a53a', { roughness: 0.25, metalness: 0.5 }), g = group(); for (const k of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.175, 0.018, 10, 36), f, k * 0.28, 0, 0); r.rotation.y = k * 0.28; g.add(r); } g.add(rbox(0.2, 0.025, 0.025, f, 0, 0.03, 0.04)); g.position.set(0, 0.03, 0.7); head.add(g); for (const k of [-1, 1]) { const m = fball('#efe6da', k * 0.17, -0.24, 0.76, 0.19, 0.07, 0.07, { len: 0.06, n: 9, d: 7 }); m.rotation.z = k * -0.25; head.add(m); } } });
  p.nose.scale.set(0.12, 0.085, 0.07); p.fog = [-1, 1].map(k => { const f = mesh(new THREE.CircleGeometry(0.17, 28), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.82 }), k * 0.28, 0.03, 0.715, false); f.rotation.y = k * 0.28; f.visible = false; p.head.add(f); return f; }); return dress(p, { eyeX: 0.28, eyeY: 0.05, browCol: '#4a3024' });
}
export function makeBunnyP() { const p = makePup({ seed: 8, base: '#fffaf6', belly: '#ffffff', ear: 'long', earIn: '#ffb9c6', len: 0.08, tail: 'stub', brow: null, muzS: 0.62, muzL: 0.6, muzY: -0.22, muzZ: 0.53, lipT: 0.012, lipZ: 0.045, nose: '#ff8fa6', eye: 1.05, eyeX: 0.31, eyeY: -0.03, coat: rainCoat, furO: { bend: [0, -0.6, 0], dark: 0.8 } }); p.nose.scale.set(0.05, 0.036, 0.034); return dress(p, { eyeX: 0.31, eyeY: -0.03 }); }
export const makeBald = () => { const p = dress(makePlushCat('bald', { fluff: 0.1, hat: false }), { eyeX: 0.3, eyeY: -0.075, browCol: '#a06a60' }); p.neck.scale.setScalar(0.98); return p; };
const D = (k, i, hx) => dress(k === 'us' ? PUPS.us(i || 0) : PUPS[k](), { eyeX: 0.3, eyeY: 0 });
export const makeGoldenP = () => { const p = D('us', 0), b = bow('#ff6f9f', 1.5); b.position.set(0, 0.66, 0.22); p.head.add(b); b.visible = false; p.bow = b; return p; };
export const DOGS = { mx: () => D('mx'), cn: () => D('cn'), jp: () => D('jp'), gb: () => D('gb'), fr: () => D('fr'), au: () => D('au') };
