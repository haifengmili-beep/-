// 软体挤压: 两只猫贴在一起时不再互相穿插, 而是压在同一个接触面上 (脸压扁、腮肉往外鼓、接缝变暗)
// 接触面 x = xb(y): 每帧按两只猫真实顶点的左右轮廓取中间线, 顶点着色器里把各自的顶点"软"挡在自己这一侧
import { THREE, V, clamp, lerp } from './furlib.js';
const N = 48, Y0 = 0, Y1 = 3.6, HEAD = [1.0, 2.35];
const VERT = `
  { vec4 wp = modelMatrix * vec4(transformed, 1.0); vec3 q = wp.xyz;
    float s0 = (q.x - sqX(q.y)) * uSide, dy = q.y - uCen.x, dz = q.z - uCen.y;
    float puff = uCen.z * exp(-max(s0, 0.0) / 0.2) * exp(-dy * dy / 0.3) * exp(-dz * dz / 0.7);
    q.y += dy * puff; q.z += dz * puff;                                  // 被挤的肉往上下前后鼓
    float s = (q.x - sqX(q.y)) * uSide, w = 0.055, e = s / w, sp = e > 20.0 ? s : w * log(1.0 + exp(e));
    q.x = sqX(q.y) + uSide * (sp - 0.028);                               // 挡在接触面自己这一侧
    vSq = mix(1.0, smoothstep(-0.03, 0.15, sp), uAmt * uOn);
    wp.xyz = mix(wp.xyz, q, uAmt * uOn); mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; }`;
const HEAD_V = `uniform float uXb[${N}]; uniform vec3 uCen; uniform float uSide, uAmt, uTouch, uOn; varying float vSq;
float sqX(float y) { float f = clamp((y - ${Y0.toFixed(1)}) / ${(Y1 - Y0).toFixed(1)}, 0.0, 0.9999) * ${(N - 1).toFixed(1)}; int i = int(f); return mix(uXb[i], uXb[i + 1], fract(f)); }\n`;
export function makeSquish(left, right) {
  const shared = { uXb: { value: new Float32Array(N) }, uCen: { value: V(1.8, 0, 0) }, uTouch: { value: 1 }, uOn: { value: 0 } };
  const setup = (cat, side, ears) => {
    const uSide = { value: side }, amts = cat.arms.map(() => ({ value: 1 })), one = { value: 1 }, seen = new Map();
    cat.root.traverse(o => { if (!o.isMesh) return; let am = one; o.traverseAncestors(p => { const i = cat.arms.indexOf(p); if (i >= 0) am = amts[i]; });
      const m0 = o.material, isFur = m0.customProgramCacheKey?.() === 'fur', key = am === one ? m0 : null; let m = key && seen.get(key);
      if (!m) { m = isFur ? m0 : m0.clone(); const old = isFur ? m0.onBeforeCompile : null; m.onBeforeCompile = (s, r) => { old?.(s, r); Object.assign(s.uniforms, shared, { uSide, uAmt: am }); s.vertexShader = HEAD_V + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + VERT); s.fragmentShader = 'varying float vSq;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>').replace('#include <opaque_fragment>', 'outgoingLight *= mix(vec3(0.42, 0.33, 0.36), vec3(1.0), vSq);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => (isFur ? 'fur' : 'plain') + 'Sq'; m.needsUpdate = true; if (key) seen.set(key, m); }
      o.material = m; });
    // 轮廓采样用的网格: 头 + 身体的底层 (不含耳朵、胡须、四肢)
    const probe = []; [cat.bodyG, cat.head].forEach(g => g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.aLen && o.geometry.attributes.position.count > 700) { let ear = false; o.traverseAncestors(p => { if (cat.earPv?.includes(p)) ear = true; }); if (!ear || ears) probe.push(o); } }));
    return { amts, probe };
  };
  const A = setup(left, -1, false), B = setup(right, 1, true), p = V(), yOf = i => Y0 + (Y1 - Y0) * i / (N - 1);
  const profile = (S, sg) => { const r = new Float32Array(N).fill(-99); let zs = 0, zn = 0; for (const o of S.probe) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); const k = Math.round((p.y - Y0) / (Y1 - Y0) * (N - 1)); if (k >= 0 && k < N && p.x * sg > r[k]) r[k] = p.x * sg; } } return r; };
  /** press: 头部想要压进去多深 (米). 自动把右边的猫挪到刚好压这么深的位置 */
  return function squish(press, { armR = [1, 1], armL = [1, 1], share = 0.6, on = 1 } = {}) {
    shared.uOn.value = on; if (!on) return;
    left.root.updateMatrixWorld(true); right.root.updateMatrixWorld(true);
    const R = profile(A, 1), Lm = profile(B, -1); let ov = -9; for (let i = 0; i < N; i++) if (yOf(i) > HEAD[0] && yOf(i) < HEAD[1] && R[i] > -50 && Lm[i] > -50) ov = Math.max(ov, R[i] + Lm[i]);
    const dx = ov - press; right.root.position.x += dx; right.root.updateMatrixWorld(true);
    let sy = 0, sw = 0; const xb = new Float32Array(N);
    for (let i = 0; i < N; i++) { const r = R[i] > -50, l = Lm[i] > -50, L = -Lm[i] + dx; xb[i] = r && l ? R[i] - share * (R[i] - L) : r ? Math.max(R[i] + 0.05, (xb[i - 1] > -50 ? xb[i - 1] : -99) - 0.05) : l ? Math.min(L - 0.05, (xb[i - 1] < 50 ? xb[i - 1] : 99) + 0.05) : NaN; if (r && l) { const o = Math.max(0, R[i] - L); sy += o * yOf(i); sw += o; } }
    let last = xb.find(v => !isNaN(v)); for (let i = 0; i < N; i++) { if (isNaN(xb[i])) xb[i] = last; last = xb[i]; }
    { const k = Math.round((0.62 - Y0) / (Y1 - Y0) * (N - 1)); for (let i = 0; i < k; i++) xb[i] = xb[k]; }   // 脚的高度沿用肚子的接触面
    for (let it = 0; it < 5; it++) { const c = xb.slice(); for (let i = 0; i < N; i++) xb[i] = 0.25 * c[Math.max(0, i - 1)] + 0.5 * c[i] + 0.25 * c[Math.min(N - 1, i + 1)]; }
    shared.uXb.value.set(xb); shared.uCen.value.set(sw ? sy / sw : 1.8, (left.root.position.z + right.root.position.z) / 2 + 0.05, clamp(press * 0.8, 0, 0.45));
    A.amts.forEach((u, i) => { u.value = armL[i]; }); B.amts.forEach((u, i) => { u.value = armR[i]; });
  };
}
