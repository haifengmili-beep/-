// 写实材质: 世界坐标噪声 (泥土 / 树皮 / 叶脉), 景深
import { THREE } from './lib.js';
import { CELL } from './sculpt.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
// kind: leaf 叶脉+斑驳, bark 竖向裂纹, soil 泥土落叶苔藓, canopy 树冠
export function nat(m, kind, wind) {
  m.onBeforeCompile = s => { s.uniforms.uCell = { value: CELL }; if (wind) { s.uniforms.uT = wind.t; s.uniforms.uS = wind.s; }
    s.vertexShader = `varying vec3 vWp; varying vec2 vLf; ${kind === 'leaf' ? 'attribute vec2 aV;' : ''} ${wind ? 'uniform float uT, uS;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLf = ${kind === 'leaf' ? 'aV' : 'vec2(0.)'}; vec3 ip = vec3(0.);
      #ifdef USE_INSTANCING
        ip = vec3(instanceMatrix[3]); vWp = (instanceMatrix * vec4(position, 1.)).xyz;
      #else
        vWp = position;
      #endif
      ${wind ? `{ float w = ${wind.amp.toFixed(3)} * length(position); transformed.x += w * (1. + 5. * uS) * sin(uT * (1.6 + 7. * uS) + ip.x * 1.3 + ip.z * 0.9 + position.y); transformed.z += w * 0.6 * cos(uT * 1.3 + ip.x); }` : ''}`);
    const C = { leaf: `{ float n = texture(uCell, vWp * .55).r, a = abs(vLf.x), v = smoothstep(.75, 1., abs(sin(vLf.y * 26. - a * 5.))) * step(.12, a); diffuseColor.rgb *= .62 + .62 * n; diffuseColor.rgb *= 1. - .22 * v; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + .012, smoothstep(.1, .0, a) * .6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .15, .05), smoothstep(.62, .95, texture(uCell, vWp * 1.7 + .4).r) * .3 * vLf.y); diffuseColor.rgb *= .55 + .6 * smoothstep(0., .6, vLf.y); }`,
      bark: `{ gH = texture(uCell, vWp * vec3(1.6, .28, 1.6)).r * .7 + texture(uCell, vWp * vec3(4.5, .9, 4.5)).r * .5; diffuseColor.rgb *= .35 + .85 * gH; float ms = smoothstep(.35, .7, texture(uCell, vWp * .35 + .2).r + .25 * texture(uCell, vWp * 3.).r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .1, .03) * (.5 + gH), ms * .75); }`,
      soil: `{ float a = texture(uCell, vWp * .23).r, b = texture(uCell, vWp * 1.1 + .3).r, d = texture(uCell, vWp * 3.7).r; gH = b * .5 + d * .5; vec3 so = vec3(.075, .047, .028), li = vec3(.17, .11, .058), mo = vec3(.07, .092, .028); vec3 c = mix(so, li, smoothstep(.15, .6, b) * .8); c = mix(c, mo, smoothstep(.3, .75, a + .3 * d - .15) * vColor.r); diffuseColor.rgb = c * (.5 + .9 * d); }`,
      cane: `{ gH = 0.; diffuseColor.rgb *= .55 + .4 * texture(uCell, vWp * vec3(2.2, .5, 2.2)).r + .35 * texture(uCell, vWp * vec3(.4, .3, .4)).r; }`,
      canopy: `{ float a = texture(uCell, vWp * .5).r, b = texture(uCell, vWp * 1.7).r; gH = a * .6 + b * .6; diffuseColor.rgb *= .3 + .95 * gH; }` }[kind];
    s.fragmentShader = 'uniform highp sampler3D uCell; varying vec3 vWp; varying vec2 vLf; float gH;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + C).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${kind === 'leaf' ? '' : `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 g = sign(dt) * (dFdx(gH) * r1 + dFdy(gH) * r2) * ${kind === 'canopy' ? '.25' : '.03'}; normal = normalize(max(abs(dt), 1e-8) * normal - g); }`}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${kind === 'leaf' ? 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.2, .24, .07);' : ''}`); };
  m.customProgramCacheKey = () => 'nat' + kind + (wind ? wind.amp : ''); return m;
}
// ---- 景深: 主体前后按距离虚化, 顺手把颜色收一点
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class DOF extends Pass {
  constructor(cam, w, h) { super(); this.cam = cam; this.near = 1; this.far = 100; this.k = 1; const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.A = new THREE.WebGLRenderTarget(w / 3, h / 3, o); this.B = this.A.clone();
    const U = this.u = { tC: { value: null }, tD: { value: null }, tB: { value: null }, nf: { value: new THREE.Vector2() }, fr: { value: new THREE.Vector2() }, k: { value: 1 }, px: { value: new THREE.Vector2(3 / w, 3 / h) }, dir: { value: new THREE.Vector2() } };
    const COC = `uniform sampler2D tC, tD, tB; uniform vec2 nf, fr, px, dir; uniform float k; varying vec2 vUv; float coc(vec2 u) { float d = texture2D(tD, u).x, z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); return k * max(clamp((z - fr.y) / (fr.y * .55), 0., 1.), clamp((fr.x - z) / (fr.x * .4), 0., 1.)); }\n`, M = f => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: COC + f, depthTest: false, depthWrite: false });
    this.q1 = new FullScreenQuad(M('void main() { vec4 s = vec4(0.); for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(float(i & 1), float(i >> 1)) - .5) * px * .6; float c = coc(u) + .002; s += vec4(min(texture2D(tC, u).rgb, vec3(4.)) * c, c); } gl_FragColor = s * .25; }'));
    this.q2 = new FullScreenQuad(M('void main() { vec4 s = vec4(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float g = exp(-float(i * i) / 22.); s += texture2D(tB, vUv + dir * px * float(i)) * g; w += g; } gl_FragColor = s / w; }'));
    this.q3 = new FullScreenQuad(M('void main() { vec4 b = texture2D(tB, vUv); vec3 c = texture2D(tC, vUv).rgb; float a = smoothstep(.02, .5, coc(vUv)); c = mix(c, b.rgb / max(b.a, 1e-4), a); float l = dot(c, vec3(.25, .65, .1)); c = mix(vec3(l), c, .9); gl_FragColor = vec4(c, 1.); }')); }
  render(R, wb, rb) { const u = this.u, S = (q, t) => { R.setRenderTarget(t); q.render(R); }; u.tC.value = rb.texture; u.tD.value = rb.depthTexture; u.nf.value.set(this.cam.near, this.cam.far); u.fr.value.set(this.near, this.far); u.k.value = this.k; S(this.q1, this.A); u.tB.value = this.A.texture; u.dir.value.set(1, 0); S(this.q2, this.B); u.tB.value = this.B.texture; u.dir.value.set(0, 1); S(this.q2, this.A); u.tB.value = this.A.texture; S(this.q3, this.renderToScreen ? null : wb); }
}
