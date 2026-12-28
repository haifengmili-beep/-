// 真毛: 每根毛都是一条由粗到细的细带, 从皮肤上长出来, 顺着毛流倒伏, 再被重力往下拉.
// 光照用 Kajiya-Kay 发丝高光 (两层) + 逆光透亮. hair(geo, color, opts) 与 lib.js 的 fur 同样的用法
import { THREE, V, rng, clamp, lerp } from './lib.js';
export const HU = { uT: { value: 0 }, sunD: { value: V(0, 1, 0) }, sunC: { value: V(1, 1, 1) }, filD: { value: V(0, 0, 1) }, filC: { value: V(1, 1, 1) }, skyC: { value: V(1, 1, 1) }, gndC: { value: V(1, 1, 1) }, fogC: { value: V(1, 1, 1) }, fogR: { value: new THREE.Vector2(10, 40) } };
const cv = (o, c, k) => o.value.set(c.r * k, c.g * k, c.b * k);
export function lightHair(W, t) { HU.uT.value = t; HU.sunD.value.copy(W.sun.position).normalize(); cv(HU.sunC, W.sun.color, W.sun.intensity); HU.filD.value.copy(W.fill.position).normalize(); cv(HU.filC, W.fill.color, W.fill.intensity); cv(HU.skyC, W.hemi.color, W.hemi.intensity); cv(HU.gndC, W.hemi.groundColor, W.hemi.intensity); const f = W.scene.fog; cv(HU.fogC, f.color, 1); HU.fogR.value.set(f.near, f.far); }
const SEG = 5, STRIP = (() => { const P = [], I = []; for (let i = 0; i <= SEG; i++) P.push(-1, i / SEG, 0, 1, i / SEG, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return { p: new THREE.Float32BufferAttribute(P, 3), i: I }; })();
const MAT = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: HU, vertexShader: `
  attribute vec3 aP, aN, aD, aC; attribute vec4 aL; uniform float uT; varying vec3 vC, vT, vN, vW; varying float vK, vR, vZ;
  void main() { float k = position.y, L = aL.x, r = aL.z; vec3 dn = normalize(vec3(0., -1., 0.) * mat3(modelMatrix)); dn -= aN * min(0., dot(dn, aN)) * 1.15; vec3 g = dn * aL.w;
    vec3 sw = vec3(sin(uT * 1.9 + aP.x * 5. + aP.y * 3.), 0., cos(uT * 1.6 + aP.y * 4.)) * 0.05;
    vec3 c = aP + L * (aD * k + (g + sw) * k * k * 0.6), tn = aD + (g + sw) * k * 1.2;
    vec4 w = modelMatrix * vec4(c, 1.); vec3 T = normalize(mat3(modelMatrix) * tn), E = normalize(cameraPosition - w.xyz), S = normalize(cross(T, E)); float sc = length(modelMatrix[1].xyz); float d = length(cameraPosition - w.xyz);
    float wd = max(aL.y * sc, d * 0.00032) * (1. - 0.86 * k * k); w.xyz += S * position.x * wd;
    vC = aC; vT = T; vN = normalize(mat3(modelMatrix) * aN); vW = w.xyz; vK = k; vR = r; vec4 mv = viewMatrix * w; vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 sunD, sunC, filD, filC, skyC, gndC, fogC; uniform vec2 fogR; varying vec3 vC, vT, vN, vW; varying float vK, vR, vZ;
  float sp(vec3 T, vec3 H, float p) { float a = dot(T, H); return pow(max(0., 1. - a * a), p * .5); }
  vec3 lit(vec3 T, vec3 N, vec3 E, vec3 l, vec3 c, float sh) { c = mix(c, vec3(dot(c, vec3(.33))) * vec3(.98, 1., 1.03), .72); float a = dot(T, l), wr = clamp(dot(N, l) * .65 + .35, 0., 1.), df = sqrt(max(0., 1. - a * a)); vec3 H = normalize(l + E); vec3 t1 = normalize(T + N * (.10 + .16 * vR)), t2 = normalize(T - N * (.12 + .1 * vR));
    vec3 o = vC * df * wr * .62; o += (vec3(.12,.14,.18) + vC * .3) * sp(t1, H, 60.) * wr * .2; o += (vC * 1.3 + .02) * sp(t2, H, 16.) * wr * .3; float bk = pow(max(0., dot(-E, l)), 3.) * (1. - abs(dot(N, E))); o += (vC * 1.6 + .05) * bk * vK * .7; return o * c * sh; }
  void main() { vec3 T = normalize(vT), N = normalize(vN), E = normalize(cameraPosition - vW); float ao = mix(.3, 1.08, smoothstep(0., .75, vK)) * (.78 + .44 * vR);
    vec3 c = lit(T, N, E, sunD, sunC, ao) + lit(T, N, E, filD, filC, ao); c += vC * mix(gndC, vec3(dot(skyC, vec3(.33))), .5 + .5 * N.y) * .42 * ao; c += skyC * pow(1. - abs(dot(N, E)), 3.) * vK * .02;
    float f = smoothstep(fogR.x, fogR.y, vZ); gl_FragColor = vec4(mix(c, fogC, f), 1.); }` });
const nz = (x, y, z) => Math.sin(x * 1.7 + 2.1 * Math.sin(y * 1.3 + z)) * Math.cos(z * 1.5 + 1.7 * Math.sin(x * 0.9 + y * 1.1));
/** len 毛长, den 每单位面积根数, flow 毛流方向 (局部), up 蓬起程度, w 粗细, grav 下垂 */
export function hair(geo, color, { len = 0.2, den = 11000, flow = [0, -1, 0], up = 0.3, w = 0.0025, grav = 0.8, seed = 1, vary = 0.35, mat, noBase } = {}) {
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.userData.unit, I = geo.index.array, R = rng(seed * 7919 + P.count), a = V(), b = V(), c = V(), e1 = V(), e2 = V(), p = V(), n = V(), u = V(), d = V(), F = typeof flow === 'function' ? V() : V(...flow).normalize(), col = new THREE.Color();
  // 底皮: 比毛深, 挡住缝隙
  const bc = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); let q = [color, 1]; if (typeof color === 'function') { if (U) u.fromArray(U, i * 3); q = color(p, u); } col.set(q[0]); const k = lerp(1, 0.3, clamp(((q[1] ?? 1) - 0.03) / 0.09)); if (q[2]) col.set(q[2]); bc.set([col.r * k, col.g * k, col.b * k], i * 3); } if (!noBase) geo.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const base = new THREE.Mesh(geo, mat ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); base.castShadow = base.receiveShadow = true;
  const A = [], D = [], C = [], NN = [], LL = [];
  for (let t = 0; t < I.length; t += 3) { const i = I[t], j = I[t + 1], k = I[t + 2]; a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j); c.fromBufferAttribute(P, k); const ar = e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2, m = Math.floor(ar * den + R());
    for (let q = 0; q < m; q++) { let s = R(), v = R(); if (s + v > 1) { s = 1 - s; v = 1 - v; } const o = 1 - s - v; p.set(0, 0, 0).addScaledVector(a, o).addScaledVector(b, s).addScaledVector(c, v); n.set(N.getX(i) * o + N.getX(j) * s + N.getX(k) * v, N.getY(i) * o + N.getY(j) * s + N.getY(k) * v, N.getZ(i) * o + N.getZ(j) * s + N.getZ(k) * v).normalize(); let r = [color, 1]; if (typeof color === 'function') { if (U) u.set(U[i * 3] * o + U[j * 3] * s + U[k * 3] * v, U[i * 3 + 1] * o + U[j * 3 + 1] * s + U[k * 3 + 1] * v, U[i * 3 + 2] * o + U[j * 3 + 2] * s + U[k * 3 + 2] * v).normalize(); r = color(p, u); } const al = r[1] ?? 1; if (al < 0.14 || (al < 0.6 && R() > al * 1.7)) continue;
      // 毛流 = 贴着皮肤的方向 + 成绺的扰动 + 每根的随机
      if (typeof flow === 'function') F.set(...flow(p)).normalize(); const x = p.x * 9 + seed, y = p.y * 9, z = p.z * 9; d.copy(F).addScaledVector(n, -F.dot(n)); d.x += 0.3 * nz(x, y, z) + 0.26 * nz(x * 3.1, y * 2.2, z * 3.1) + 0.16 * (R() - 0.5); d.y += 0.12 * nz(z, x, y) + 0.1 * (R() - 0.5); d.z += 0.3 * nz(y, z, x) + 0.26 * nz(z * 3.1, x * 2.2, y * 3.1) + 0.16 * (R() - 0.5); d.normalize().addScaledVector(n, up * (0.75 + 0.5 * R())).normalize();
      const rr = R(), L = len * al * (1 - vary * R()) * (rr > 0.97 ? 1.25 : 1) * (1 + 0.18 * nz(x * 2.6, y * 1.8, z * 2.6)); col.set(r[0]); const g = 0.72 + 0.56 * R(); A.push(p.x, p.y, p.z); NN.push(n.x, n.y, n.z); D.push(d.x, d.y, d.z); C.push(col.r * g, col.g * g, col.b * g); LL.push(L, w * (0.7 + 0.6 * R()), R(), grav); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', STRIP.p); g.setIndex(STRIP.i); for (const [k, v, s] of [['aP', A, 3], ['aN', NN, 3], ['aD', D, 3], ['aC', C, 3], ['aL', LL, 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), s)); g.instanceCount = A.length / 3;
  const h = new THREE.Mesh(g, MAT); h.frustumCulled = false; const G = new THREE.Group(); if (!noBase) G.add(base); G.add(h); G.userData.n = g.instanceCount; return G;
}
