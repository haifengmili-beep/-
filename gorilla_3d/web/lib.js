// 毛绒 3D 工具: 壳层毛发 (shell fur)、圆润造型、灯串、雪、天空
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const back = (x, c = 1.9) => { x = clamp(x); return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const seg = (t, a, b) => smooth((t - a) / (b - a));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const glow = (color, k = 1.6) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: k, roughness: 1 });
export function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) { const m = new THREE.Mesh(geo, typeof mat === 'string' ? std(mat) : mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; return m; }
export const group = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
export const rbox = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.06) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z);
const SPH = new THREE.SphereGeometry(1, 28, 20), SPHL = new THREE.SphereGeometry(1, 12, 8);
export const ball = (mat, x, y, z, rx, ry = rx, rz = rx) => { const m = mesh(SPH, mat, x, y, z); m.scale.set(rx, ry, rz); return m; };
export const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, n = 28) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z);
export const cone = (r, h, mat, x = 0, y = 0, z = 0, n = 28) => mesh(new THREE.ConeGeometry(r, h, n), mat, x, y, z);
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
export const ribbonGeo = (pts, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, 10, closed);

// ------------------------------------------------------------------ 圆润块 + 毛发
// f(unit, out): 单位球面 -> 形状
export function blob(f, detail = 14) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, u = V(), o = V(), un = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { u.fromBufferAttribute(p, i).normalize(); un.set([u.x, u.y, u.z], i * 3); f(u, o); p.setXYZ(i, o.x, o.y, o.z); }
  g.computeVertexNormals(); g.userData.unit = un; return g;
}
export const ell = (rx, ry, rz, d = 12) => blob((u, o) => o.set(u.x * rx, u.y * ry, u.z * rz), d);
const NOISE = (() => {
  const n = 32, d = new Uint8Array(n ** 3), r = rng(77); let a = 7; for (let i = 0; i < d.length; i++) { a = (Math.imul(a, 1103515245) + 12345) >>> 0; d[i] = (a >>> 16) & 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
})();
const ID = new THREE.Matrix4();
/** geo + 颜色 (字符串 或 (pos,unit)=>[THREE.Color, 毛长系数]) -> 毛茸茸的组 */
export function fur(geo, color, { len = 0.07, freq = 70, n = 14, curl = 0, bend = [0, -0.7, 0], rough = 0.95, dark = 0.62, lift = 0 } = {}) {
  const cnt = geo.attributes.position.count, col = new Float32Array(cnt * 3), al = new Float32Array(cnt).fill(1), p = V(), u = V(), c0 = new THREE.Color();
  for (let i = 0; i < cnt; i++) {
    p.fromBufferAttribute(geo.attributes.position, i); let c = color;
    if (typeof color === 'function') { if (geo.userData.unit) u.fromArray(geo.userData.unit, i * 3); const r = color(p, u); c = r[0]; al[i] = r[1] ?? 1; }
    c0.set(c); col.set([c0.r, c0.g, c0.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aLen', new THREE.BufferAttribute(al, 1));
  const base = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(0.99, 0.97, 0.97) })); base.castShadow = true; const LIFT = f => f.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${lift.toFixed(3)};\n#include <opaque_fragment>`); if (lift) { base.material.onBeforeCompile = q => { q.fragmentShader = LIFT(q.fragmentShader); }; base.material.customProgramCacheKey = () => 'base' + lift; }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, alphaToCoverage: true, color: new THREE.Color(1.15, 1.13, 1.13) });
  const un = { uN: { value: n }, uLen: { value: len }, uFreq: { value: freq }, uCurl: { value: curl }, uDark: { value: dark }, uBend: { value: V(...bend) }, uNoise: { value: NOISE } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, un);
    s.vertexShader = 'attribute float aLen; uniform float uN, uLen, uFreq, uCurl; uniform vec3 uBend; varying float vH, vL; varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vH = (uN - float(gl_InstanceID)) / uN; float L = uLen * aLen; vL = aLen;
      vec3 sw = uCurl * vec3(sin(vH*5.0 + position.y*40.0), cos(vH*5.0 + position.x*40.0), sin(vH*4.0 + position.z*40.0));
      vQ = (position + sw * 0.03) * uFreq / 32.0; transformed += objectNormal * L * vH + uBend * L * vH * vH;`);
    s.fragmentShader = 'uniform highp sampler3D uNoise; uniform float uDark, uN; varying float vH, vL; varying vec3 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vL < 0.14) discard;
      float nz = texture(uNoise, vQ).r * 0.72 + texture(uNoise, vQ * 0.29 + 0.37).r * 0.28; float th = mix(0.2, 0.7, vH);
      float al = smoothstep(th - 0.05, th + 0.05, nz); if (al < 0.05) discard;
      diffuseColor.rgb *= mix(uDark, 1.0, vH) * (0.9 + 0.16 * nz); diffuseColor.a = al;`); if (lift) s.fragmentShader = LIFT(s.fragmentShader);
  };
  m.customProgramCacheKey = () => 'fur' + lift;
  const sh = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) sh.setMatrixAt(i, ID); sh.receiveShadow = false; sh.count = Math.ceil(n * 0.75); sh.frustumCulled = false;
  const g = group(base, sh); return g;
}
export const fball = (c, x, y, z, rx, ry = rx, rz = rx, o = {}) => { const g = fur(ell(rx, ry, rz, o.d ?? 9), c, o); g.position.set(x, y, z); return g; };
// 沿曲线、半径渐变的管子 (帽子 / 尾巴 / 围巾)
export function taper(pts, radii, rings = 18, sides = 20) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), fr = cv.computeFrenetFrames(rings), P = [], I = [];
  const rad = k => { const x = k * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(x)); return lerp(radii[i], radii[i + 1], x - i); };
  for (let i = 0; i <= rings; i++) { const c = cv.getPointAt(i / rings), r = rad(i / rings); for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; const v = c.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); P.push(v.x, v.y, v.z); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; I.push(a, b, c, b, d, c); }
  for (const [e, f] of [[0, 1], [rings, 0]]) { const c = cv.getPointAt(e / rings); const id = P.length / 3; P.push(c.x, c.y, c.z); for (let j = 0; j < sides; j++) { const a = e * sides + j, b = e * sides + (j + 1) % sides; f ? I.push(id, b, a) : I.push(id, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const ringGeo = (R, r, sy = 1) => { let g = new THREE.TorusGeometry(R, r, 12, 48); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); g.rotateX(Math.PI / 2); g.scale(1, sy, 1); g.computeVertexNormals(); return g; };

// ------------------------------------------------------------------ 光点 / 雪 / 天空
export const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export const halo = (color, s, x, y, z, o = 0.55) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); p.scale.setScalar(s); p.position.set(x, y, z); return p; };
export const SNOW = { px: 1080 };
export function snow(n, size, box, seed = 3, color = '#ffffff', speed = 0.7, op = 0.95) {
  const r = rng(seed), P = new Float32Array(n * 3), H = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P.set([(r() - 0.5) * box[0], r() * box[1], (r() - 0.5) * box[2]], i * 3); H.set([r(), 0.5 + r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('h', new THREE.BufferAttribute(H, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, H: { value: box[1] }, S: { value: size }, px: { value: 1080 }, c: { value: new THREE.Color(color) }, sp: { value: speed }, op: { value: op } },
    vertexShader: `attribute vec2 h; uniform float t,H,S,sp,px; varying float a; void main(){ vec3 p=position; p.y=mod(p.y-t*sp*(0.6+h.y*0.6),H); p.x+=sin(t*(0.5+h.x)+h.x*30.)*0.3; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(S*h.y*px/-v.z, px*0.02); a=smoothstep(0.,.6,p.y)*smoothstep(H,H-.8,p.y)*smoothstep(3.0,5.2,-v.z); }`,
    fragmentShader: `uniform vec3 c; uniform float op; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,op*a*smoothstep(.5,.3,d)); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.userData.tick = t => { m.uniforms.t.value = t + 40; m.uniforms.px.value = SNOW.px; }; return p;
}
export function sky(top, bot, extra = '', stars = 0) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, A: { value: new THREE.Color(top) }, B: { value: new THREE.Color(bot) }, st: { value: stars } },
    vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 A,B; uniform float t,st; varying vec3 p; float hs(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);} 
    void main(){ vec3 q=normalize(p); vec3 c=mix(B,A,smoothstep(-.02,.55,q.y)); if(st>0.){ vec3 g=q*70., f=floor(g); float h=hs(f); if(h>.985){ float d=length(fract(g)-.5); c+=st*smoothstep(.32,.0,d)*(.6+.4*sin(t*3.+h*900.)); } } ${extra} gl_FragColor=vec4(c,1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), m); s.userData.tick = t => { m.uniforms.t.value = t; }; return s;
}
export const AURORA = `float az=atan(q.x,-q.z); for(int i=0;i<3;i++){ float k=float(i); float w=.30+.09*k+.06*sin(az*3.+t*.5+k*2.)+.035*sin(az*7.-t*.8+k); float d=q.y-w; float ray=.6+.4*sin(az*60.+sin(az*9.+t)*4.+t*1.5); float b=smoothstep(-.02,.012,d)*exp(-max(d,0.)*(7.+2.*k))*ray; c+=b*mix(vec3(.12,.95,.55),vec3(.62,.28,.95),clamp(d*5.+k*.22,0.,1.))*.75; }`;
// 彩灯串: 5 种颜色共用材质, tick(t, beat) 轮流闪
export const BULB = ['#ff5a4d', '#ffd45a', '#5ee08a', '#5ab8ff', '#ff8ad0'];
export function lights(points, n, r = 0.07, cols = BULB, wire = '#3d5a45') {
  const cv = points.length ? new THREE.CatmullRomCurve3(points.map(p => V(...p))) : null, g = group(), mats = cols.map(c => glow(c, 1.8));
  for (let i = 0; i < n; i++) { const p = cv.getPointAt((i + 0.5) / n), m = new THREE.Mesh(SPHL, mats[i % mats.length]); m.position.copy(p); m.scale.set(r, r * 1.25, r); g.add(m); }
  if (wire) { const w = new THREE.Mesh(new THREE.TubeGeometry(cv, n * 2, r * 0.22, 5), std(wire)); w.position.y = r * 0.9; g.add(w); }
  g.userData.tick = (t, b = t * 2) => mats.forEach((m, i) => { m.emissiveIntensity = 0.9 + 1.5 * Math.pow(0.5 + 0.5 * Math.cos((b - i) * Math.PI * 2 / 2.5), 2); }); return g;
}
export const sag = (a, b, s, n = 5) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - s * 4 * k * (1 - k), lerp(a[2], b[2], k)]; });
export const heartShape = () => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.45, 0.75, 0, 0.3); s.bezierCurveTo(0.45, 0.75, 0.9, 0.1, 0, -0.5); return s; };
export function noteMesh(mat, two = false) {   // 金色音符
  const g = group(); const e = (x) => { const h = ball(mat, x, 0, 0, 0.17, 0.13, 0.09); h.rotation.z = 0.35; g.add(h, rbox(0.05, 0.62, 0.05, mat, x + 0.135, 0.31, 0, 0.02)); };
  e(0); if (two) { e(0.42); g.add(rbox(0.47, 0.12, 0.05, mat, 0.345, 0.6, 0, 0.03)); } else { const f = rbox(0.24, 0.09, 0.05, mat, 0.23, 0.53, 0, 0.03); f.rotation.z = -0.6; g.add(f); } return g;
}
export { THREE };

export const eyeTex = (iris, deep, mode = 'open', lid = '#caa070', k = 1) => canvasTex(256, 256, (g) => {
  g.fillStyle = '#1c1013'; g.fillRect(0, 0, 256, 256);
  const r = g.createRadialGradient(128, 150, 20, 128, 140, 118); r.addColorStop(0, iris); r.addColorStop(0.75, deep); r.addColorStop(1, '#1c1013'); g.fillStyle = r; g.beginPath(); g.ellipse(128, 136, 104, 112, 0, 0, 7); g.fill();
  g.fillStyle = '#120a0c'; g.beginPath(); g.ellipse(128, 124, 66, 74, 0, 0, 7); g.fill();
  const b = g.createLinearGradient(0, 160, 0, 250); b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,235,215,.35)'); g.fillStyle = b; g.fillRect(0, 150, 256, 106);
  g.fillStyle = '#fff'; const d = (x, y, a, c) => { g.beginPath(); g.ellipse(x, y, a, c, 0, 0, 7); g.fill(); }; if (mode === 'half') { d(98, 138, 22, 20); d(164, 182, 11, 11); } else { d(92, 78, 35, 38); d(168, 170, 17, 18); d(82, 168, 9, 9); }
  if (mode === 'half' || mode === 'glare') { const a = mode === 'half' ? 112 : (k < 0 ? 52 : 142), b = mode === 'half' ? 112 : (k < 0 ? 142 : 52); g.fillStyle = lid; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, b); g.lineTo(0, a); g.fill(); g.strokeStyle = '#241417'; g.lineWidth = 20; g.beginPath(); g.moveTo(-5, a); g.lineTo(261, b); g.stroke(); }
  if (mode === 'star') { g.fillStyle = '#fff3a8'; const st = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }; g.fillStyle = '#120a0c'; g.beginPath(); g.ellipse(128, 128, 100, 108, 0, 0, 7); g.fill(); g.fillStyle = '#ffe36a'; st(122, 122, 74); g.fillStyle = '#fff'; st(180, 186, 24); st(72, 190, 15); }
});
export const EYEG = (() => { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.5, 0.5 + p.getY(i) * 0.5); return g; })();
export const INK = std('#241417', { roughness: 0.35 });
export const arc = (r, tube, a0, a1) => { const g = new THREE.TorusGeometry(r, tube, 8, 24, a1 - a0); g.rotateZ(a0); return g; };
