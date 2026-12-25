// 《当闺女带我出门》 15 秒 — window.renderAt(t) 决定性渲染一帧
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, smooth, lerp, rng, makeCat } from './cat.js';
const W = 1080, H = 1920, SS = +(new URLSearchParams(location.search).get('ss') || 1.5), TAU = Math.PI * 2;
const KL = '"ZCOOL KuaiLe", "WenQuanYi Zen Hei"', HY = '"ZCOOL QingKe HuangYou", "WenQuanYi Zen Hei"';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TITLE = ['当闺女带我出门时', '我只负责带张嘴'];
const ALL = TITLE.join('') + '闺女我看导航车票拉行李不带脑子跟着满头大汗哪边来一脸迷茫去这是里糟糕走错了出口妈快跑啊及啦赶上还想再一杯小时候牵着你长大换检票停止列次终点状态正晚候车～！？…*0123456789ABG:';
await Promise.all([document.fonts.load(`80px ${KL}`, ALL), document.fonts.load(`80px ${HY}`, ALL)]);
const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const K = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks[ks.length - 1][1]; };
const pulse = (t, a, b, r = .22) => smooth((t - a) / r) * (1 - smooth((t - b) / r));
const blink = (t, ts) => { let b = 0; for (const x of ts) b = Math.max(b, 1 - clamp(Math.abs(t - x) / .1)); return b; };

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.autoClear = true;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 200), scene = new THREE.Scene(), BG = new THREE.Group(), FG = new THREE.Group(); scene.add(BG, FG);
const out = document.getElementById('out'), ctx = out.getContext('2d'); ctx.imageSmoothingQuality = 'high';
const SUN = V(-.75, .75, -.25);
const sun = new THREE.DirectionalLight('#fff4e2', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 8; sun.shadow.bias = -.0008; { const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 1; c.far = 40; } scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#dfe9ff', 1.2); fill.position.set(-3, 5, 9); scene.add(fill, new THREE.HemisphereLight('#e4eeff', '#8f96b8', 1.9));

// ------------------------------------------------ 车站大厅
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const basic = (t, o = {}) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false, ...o }), stdm = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
const box = (w, h, d, r = .05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.02, h / 2.02, d / 2.02));
const windowT = tex(2048, 1024, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#3f97e6'); s.addColorStop(.65, '#9ed3f8'); s.addColorStop(1, '#dff1fb'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const r = rng(4); g.filter = 'blur(7px)'; for (let i = 0; i < 17; i++) { const x = r() * w, y = 150 + r() * 480; for (let j = 0; j < 9; j++) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x + (j - 4) * 34, y - 24 * Math.sin(j * .39) * (1 + r()), 46, 30, 0, 0, TAU); g.fill(); } }
  for (let i = 0; i < 40; i++) { g.fillStyle = ['#8fb4d6', '#a9c6e2', '#7fa3cb'][i % 3]; const bh = 90 + r() * 210; g.fillRect(i * 54, h - 60 - bh, 44, bh); } g.fillStyle = '#7fbf8a'; g.fillRect(0, h - 78, w, 78); g.filter = 'none';
  g.fillStyle = '#4b5d86'; for (let i = 0; i <= 16; i++) g.fillRect(i * 128 - 7, 0, 14, h); for (const y of [0, 330, 660, 1000]) g.fillRect(0, y, w, 16);
});
{ const m = add(BG, new THREE.PlaneGeometry(64, 11), basic(windowT), -9, 5.5, -22); m.rotation.y = Math.PI / 2; }
const shopT = tex(2048, 700, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#e2e8f8'); s.addColorStop(1, '#b3c0e4'); g.fillStyle = s; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 8; i++) { const x = i * 256 + 14, c = ['#ffd0a0', '#ffe3a6', '#ffc0c4', '#c8ead2'][i % 4]; const l = g.createLinearGradient(0, 300, 0, h); l.addColorStop(0, c); l.addColorStop(1, '#fff3dc'); g.fillStyle = l; g.fillRect(x, 330, 228, h - 330); g.fillStyle = ['#e4574f', '#3f73c9', '#e88b2e', '#3ba37c'][i % 4]; g.beginPath(); g.roundRect(x, 262, 228, 66, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + 54 + j * 40, 295, 13, 0, TAU); g.fill(); } for (let j = 0; j < 14; j++) { g.fillStyle = ['#c96f4a', '#7d8fd0', '#e6b04c', '#6cae8d'][j % 4]; g.fillRect(x + 16 + (j % 7) * 29, 400 + (j / 7 | 0) * 110, 20, 40 + r() * 38); } }
});
{ const m = add(BG, new THREE.PlaneGeometry(64, 11), basic(shopT), 9, 5.5, -22); m.rotation.y = -Math.PI / 2; }
const ceilT = tex(1024, 2048, (g, w, h) => { g.fillStyle = '#a9b8de'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b3c1e4' : '#a0b0da'; g.fillRect(0, i * 128, w, 118); for (const x of [150, 390, 634, 874]) { g.fillStyle = '#fff'; g.shadowColor = '#dff0ff'; g.shadowBlur = 30; g.beginPath(); g.roundRect(x - 46, i * 128 + 44, 92, 20, 10); g.fill(); g.shadowBlur = 0; } } });
{ const m = add(BG, new THREE.PlaneGeometry(18, 64), basic(ceilT), 0, 10.6, -22); m.rotation.x = Math.PI / 2; }
add(BG, new THREE.PlaneGeometry(18, 11), basic(tex(1024, 640, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#6fb4ee'); s.addColorStop(1, '#eaf6ff'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#6377a8'; for (let i = 0; i < 9; i++) g.fillRect(i * 128 - 5, 0, 10, h); g.fillRect(0, 220, w, 10); g.fillRect(0, 430, w, 10); })), 0, 5.5, -46);
{ const cm = stdm('#c9d3ee', { roughness: .4 }), bm = stdm('#5d6fa6'); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { add(BG, new THREE.CylinderGeometry(.42, .42, 11, 28), cm, s * 5.6, 5.5, -4 - i * 7.5); add(BG, new THREE.CylinderGeometry(.5, .5, .5, 28), bm, s * 5.6, .25, -4 - i * 7.5); } }
// 列车信息屏
const boardT = tex(1024, 560, (g, w, h) => { g.fillStyle = '#1c2a78'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0b429'; g.fillRect(0, 0, w, 74); g.textBaseline = 'middle'; g.fillStyle = '#23306f'; g.font = `44px ${KL}`; ['车次', '终点', '检票口', '状态'].forEach((s, i) => g.fillText(s, [50, 290, 540, 790][i], 39)); const r = rng(6); for (let j = 0; j < 6; j++) { const y = 118 + j * 76; if (j % 2) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y - 38, w, 76); } g.font = `42px ${KL}`; g.fillStyle = '#e9f1ff'; g.fillText('G' + (100 + (r() * 899 | 0)), 50, y); g.fillText(['大口', '小里', '长口', '正里', '大里', '小口'][j], 290, y); g.fillText((1 + j * 2) + 'AB'[j % 2], 575, y); g.fillStyle = j === 1 ? '#ff7a6b' : '#7df0a4'; g.fillText(j === 1 ? '停止检票' : j === 3 ? '候车' : '正在检票', 780, y); } });
const hang = (t, x, y, z, w, h, g = BG) => { const o = new THREE.Group(); o.position.set(x, y, z); add(o, box(w + .2, h + .2, .22, .06), stdm('#2b3768')); add(o, new THREE.PlaneGeometry(w, h), basic(t), 0, 0, .13); for (const s of [-1, 1]) add(o, new THREE.CylinderGeometry(.035, .035, 5, 8), stdm('#5d6a96'), s * w * .36, h / 2 + 2.5, 0); g.add(o); return o; };
hang(boardT, 3.1, 5.6, -11, 4.4, 2.4); hang(boardT, -3.3, 6.2, -22, 4.4, 2.4); hang(boardT, 3.3, 6.6, -34, 4.4, 2.4);
const signT = (a, b, c) => tex(1024, 300, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `170px ${HY}`; g.fillText(a, w / 2 - (b ? 110 : 0), h / 2 + 6); if (b) { g.fillStyle = '#ffe14a'; g.fillText(b, w - 175, h / 2 + 6); } });
const exitS = hang(signT('← 出站口', '', '#e2504a'), -.25, 4.45, -5, 3.5, 1.03), gateS = hang(signT('检票口', '8B', '#2f63d8'), -.95, 4.5, -4.5, 3.3, .97);
// 检票闸机 (结尾)
const gates = new THREE.Group(); BG.add(gates); for (let i = 0; i < 6; i++) { const x = -5 + i * 2; add(gates, box(.42, 1.15, 1.7, .12), stdm('#d9e0f2', { roughness: .35 }), x, .57, -5.4); add(gates, box(.3, .05, .5, .02), basic(null, { color: '#46e08a' }), x, 1.17, -4.95); add(gates, box(.26, .4, .03, .01), basic(null, { color: '#46e08a' }), x, .72, -4.53); if (i < 5) add(gates, box(.75, .6, .04, .02), stdm('#ff8f7d', { transparent: true, opacity: .7 }), x + .6, .75, -5.3); }
// 路过的小猫旅客 (远处, 会虚化)
const walkerT = (c, d, b) => tex(256, 384, g => { g.fillStyle = c; g.beginPath(); g.ellipse(128, 255, 70, 92, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(128, 120, 66, 58, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 62, 105); g.lineTo(128 + s * 56, 34); g.lineTo(128 + s * 14, 70); g.fill(); g.beginPath(); g.ellipse(128 + s * 34, 345, 24, 24, 0, 0, TAU); g.fill(); } g.fillStyle = b; g.beginPath(); g.roundRect(72, 185, 112, 90, 30); g.fill(); g.fillStyle = d; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 26, 118, 9, 0, TAU); g.fill(); } });
const walkers = []; [['#8c94a8', '#e2675c', -3.4, -14, .5], ['#f2d7b0', '#4d8fd6', 4.2, -17, -.6], ['#5c5668', '#f0b63e', -1.4, -24, .7], ['#e9e6e2', '#e88aa6', 2.2, -27, -.5], ['#c08a5a', '#55ab86', -4.6, -20, .4]].forEach(([c, b, x, z, v], i) => { const m = add(BG, new THREE.PlaneGeometry(1.5, 2.25), basic(walkerT(c, '#2a2230', b), { transparent: true, alphaTest: .3 }), x, 1.1, z); walkers.push([m, x, v, i]); });

// ------------------------------------------------ 反光地面 (镜面渲染 + 竖向模糊)
const RT = new THREE.WebGLRenderTarget(W / 2, H / 2, { samples: 2, type: THREE.UnsignedByteType }), mcam = camera.clone();
const FU = { uM: { value: RT.texture }, uMat: { value: new THREE.Matrix4() }, uFg: { value: 0 }, uFade: { value: new THREE.Vector2(4, 10) } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: FU, vertexShader: 'uniform mat4 uMat; varying vec4 vP; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=uMat*w; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform sampler2D uM; uniform float uFg; uniform vec2 uFade; varying vec4 vP; varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
  void main(){ vec2 g=vW.xz/2.0+vec2(.5,.1), f=fract(g), id=floor(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float dist=length(cameraPosition-vW), aa=.0012*dist;
    vec3 c=mix(vec3(.72,.77,.89),vec3(.77,.82,.93),h(id)); c=mix(vec3(.54,.60,.76),c,smoothstep(.004,.008+aa,e));
    vec2 uv=vP.xy/vP.w; vec3 r=vec3(0.); float w=0.; for(int i=-4;i<=4;i++) for(int j=-1;j<=1;j++){ float k=exp(-float(i*i)*.12); r+=k*texture2D(uM,uv+vec2(float(j)*.0035,float(i)*.0045)).rgb; w+=k; } r/=w;
    vec3 v=normalize(cameraPosition-vW); float fr=.30+.38*pow(1.-max(v.y,0.),4.); c=mix(c,r,fr);
    float a=uFg>.5?1.-smoothstep(uFade.x,uFade.y,dist):1.; gl_FragColor=vec4(c,a); }` })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -22); scene.add(floor);
const shad = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.ShadowMaterial({ opacity: .24, color: '#1a2350', depthWrite: false })); shad.rotation.x = -Math.PI / 2; shad.position.y = .004; shad.receiveShadow = true; FG.add(shad);
const blobT = tex(128, 128, g => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(20,24,66,.62)'); a.addColorStop(.55, 'rgba(20,24,66,.3)'); a.addColorStop(1, 'rgba(20,24,66,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
const blob = s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), basic(blobT, { transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .008; m.renderOrder = 2; FG.add(m); return m; };

// ------------------------------------------------ 角色与道具
const girl = makeCat({ coat: 0, headScale: 1.24, iris: [.93, .58, .12], iris2: [.50, .22, .04], pupil: .058, sun: SUN, off: 0, tailSide: -.5, tailCurl: -.06 });
const mom = makeCat({ coat: 2.9, flip: 1, headScale: 1.30, iris: [.90, .68, .22], iris2: [.46, .28, .06], pupil: .068, sun: SUN, off: 2.2, tailSide: .5, tailCurl: .06 });
FG.add(girl.grp, mom.grp); mom.grp.scale.setScalar(.84); const bG = blob(2.7), bM = blob(2.2), bC = blob(1.5);
const cast = o => { o.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); return o; };
// 手机
const phone = new THREE.Group(); add(phone, box(.40, .80, .06, .06), stdm('#ff8fab', { roughness: .35 })); add(phone, box(.35, .74, .02, .04), basic(null, { color: '#d8f0ff' }), 0, 0, -.03); add(phone, box(.16, .2, .03, .05), stdm('#fff3f6', { roughness: .3 }), -.085, .25, .035); for (const y of [.2, .3]) { const l = add(phone, new THREE.CylinderGeometry(.035, .035, .02, 20), stdm('#2a2f48', { roughness: .15 }), -.085, y, .055); l.rotation.x = Math.PI / 2; }
{ const p = stdm('#fff', { roughness: .5 }), b = add(phone, new THREE.SphereGeometry(.055, 20, 12), p, .01, -.1, .03); b.scale.set(1.15, .9, .2); for (let i = 0; i < 4; i++) { const q = add(phone, new THREE.SphereGeometry(.024, 14, 10), p, .01 + (i - 1.5) * .045, -.03 + (i % 3 ? .018 : 0), .03); q.scale.z = .4; } } cast(phone); FG.add(phone);
// 奶茶
const cup = new THREE.Group(), teaM = stdm('#d39a63', { roughness: .4 }), tea = add(cup, new THREE.CylinderGeometry(.205, .155, .50, 32), teaM, 0, .27, 0);
add(cup, new THREE.CylinderGeometry(.232, .17, .62, 36, 1, true), stdm('#ffffff', { transparent: true, opacity: .30, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 0, .31, 0).renderOrder = 3;
add(cup, new THREE.CylinderGeometry(.245, .245, .05, 36), stdm('#fffaf5', { roughness: .3 }), 0, .635, 0); add(cup, new THREE.CylinderGeometry(.17, .21, .06, 36), stdm('#fffaf5', { roughness: .3 }), 0, .68, 0);
{ const r = rng(3); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .05 + r() * .13; add(cup, new THREE.SphereGeometry(.034, 12, 10), stdm('#3a1f1a', { roughness: .25 }), Math.cos(a) * (.145 + y * .1), y, Math.sin(a) * (.145 + y * .1)); } }
const lab = add(cup, new THREE.CylinderGeometry(.216, .197, .2, 24, 1, true, -.75, 1.5), basic(tex(256, 128, g => { g.fillStyle = '#ff7d96'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 104); g.bezierCurveTo(40, 58, 78, 8, 128, 42); g.bezierCurveTo(178, 8, 216, 58, 128, 104); g.fill(); })), 0, .36, 0); lab.renderOrder = 4;
const straw = add(cup, new THREE.CylinderGeometry(.026, .026, .64, 14), stdm("#ff6f8b", { roughness: .4 }), 0, .62, -.03); straw.rotation.x = -.10; cast(cup); tea.castShadow = true; FG.add(cup);
// 行李箱 (原点=轮子着地处, +y=拉杆方向)
const bag = new THREE.Group(); { const m = stdm('#2fb3a4', { roughness: .32 }), d = stdm('#1f8a80', { roughness: .4 }), k = stdm('#333a55', { roughness: .5 }), al = stdm('#dfe5f0', { roughness: .25, metalness: .2 });
  add(bag, box(.86, 1.12, .44, .13), m, 0, .70, 0); for (let i = 0; i < 5; i++) add(bag, box(.055, .98, .05, .025), d, -.28 + i * .14, .70, .215); for (const s of [-1, 1]) { add(bag, new THREE.CylinderGeometry(.022, .022, .62, 12), al, s * .16, 1.5, -.12); for (const z of [-.13, .13]) { const w = add(bag, new THREE.CylinderGeometry(.085, .085, .07, 20), k, s * .32, .085, z); w.rotation.z = Math.PI / 2; } }
  add(bag, box(.42, .085, .10, .04), k, 0, 1.81, -.12); add(bag, box(.3, .06, .1, .03), k, 0, 1.29, 0); add(bag, new THREE.CylinderGeometry(.13, .13, .02, 28), stdm('#ffd84f'), .16, .95, .235).rotation.x = Math.PI / 2; const h = add(bag, new THREE.CylinderGeometry(.1, .1, .02, 28), stdm('#ff7d96'), -.18, .5, .235); h.rotation.x = Math.PI / 2; } cast(bag); FG.add(bag);
const LH = 1.80, Y = V(0, 1, 0);
const setBag = (hand, b) => { const y = hand.y, base = V(hand.x + (b.dx || 0), b.y || 0, 0), k = Math.sqrt(Math.max(.05, LH * LH - (y - base.y) ** 2 - (b.dx || 0) ** 2)); base.z = hand.z - k * (b.dir ?? 1); bag.position.copy(base); const d = hand.clone().sub(base).normalize(); bag.quaternion.setFromUnitVectors(Y, d); if (b.dir === -1) bag.rotateY(Math.PI); bC.position.set(base.x + d.x * .4, .009, base.z + d.z * .4); };
const wp = (c, v) => c.grp.localToWorld(v.clone());

// ------------------------------------------------ 分镜  [开始, 结束, act(u=镜头内秒, t)]
const CAM = { p: V(0, 0, 0), l: V(0, 0, 0) };
const cam = (x, y, z, lx, ly, lz) => { CAM.p.set(x, y, z); CAM.l.set(lx, ly, lz); };
const PW = .86, SG = .30, vel = (S, st, P, sc = 1) => 2 * S * sc / (st * P);
const N = [0, 0, 1, 1], calm = { eye: N, look: [0, 0], mouth: [.5, 0, .13] };
// 妈妈: 双手捧奶茶, u01=吸的强度
function holdCup(u, up = 0, dx = 0) { const c = V(dx, 1.40 + up, .98); return { c, hr: V(dx + .25, 1.60 + up, .96), hl: V(dx - .25, 1.60 + up, .96) }; }
function placeCup(h, tilt = 0, tz = 0) { cup.position.copy(wp(mom, h.c)); cup.quaternion.copy(mom.grp.quaternion); cup.rotateX(tilt); cup.rotateZ(tz); cup.scale.setScalar(1.0); }
function placePhone(p, rx, ry, rz = 0) { phone.position.copy(wp(girl, p)); phone.rotation.set(rx, ry + girl.grp.rotation.y, rz, 'YXZ'); }
const S1 = 3.5, S2 = 5.9, S3 = 7.9, S4 = 9.6, S5 = 11.7;
const shots = [
  [0, S1, (u, t) => { // 边走边看手机, 妈妈抱着奶茶跟在后面
    const v = vel(SG, .6, PW), z = -3.4 + v * u, gl = pulse(u, 1.15, 1.9, .2);
    girl.grp.position.set(-.90, 0, z); girl.grp.rotation.y = .10; mom.grp.position.set(1.16, 0, z - .75 + .05 * Math.sin(u * 2)); mom.grp.rotation.y = -.10;
    const ph = V(-.46, 1.66 + .02 * Math.sin(u * 7), 1.02), hr = V(.93, 1.10, -.22);
    girl.pose({ t, phase: u / PW, S: SG, yaw: lerp(-.20, .16, gl), headPitch: lerp(.17, -.04, gl), eye: [.86 * (1 - blink(u, [.7, 2.6])), .16 * (1 - gl), 1, lerp(.055, .2, gl)], look: [lerp(-.45, .5, gl), lerp(-.75, .3, gl)], mouth: [lerp(-.35, .1, gl), .35 * gl, .10], hl: V(-.52, 1.40, .98), hr });
    placePhone(ph, .30, -.10); setBag(wp(girl, hr.clone().add(V(.06, -.05, 0))), { dx: -.16 });
    const sip = pulse(u, .3, 1.5, .25) + pulse(u, 2.3, 3.3, .25), h = holdCup(u, .07 * sip);
    mom.pose({ t, phase: u / PW * 1.0 + .35, S: .27, lift: .17, yaw: .10 * Math.sin(u * 1.4) - .06, headPitch: .03 + .06 * sip, roll: .05 * Math.sin(u * 2.1), eye: [.96 * (1 - blink(u, [1.9, 3.1])), 0, 1, 1], look: [.7 * Math.sin(u * 1.9 + 1), .45], mouth: [.75, .12 * sip, lerp(.12, .06, sip)], hr: h.hr, hl: h.hl, eyeS: 1.06 }); placeCup(h);
    cam(.12 + .05 * Math.sin(t), 1.95, z + 12.7 - .35 * smooth(u / S1), .12, 2.22, z - .2); }],
  [S1, S2, (u, t) => { // 近景: 越走越急, 满头大汗
    const P = .62, v = vel(SG, .6, P), z = -2.6 + v * u, sc = pulse(u, 1.15, 1.75, .15);
    girl.grp.position.set(-.55, 0, z); girl.grp.rotation.y = .12; mom.grp.position.set(1.14, 0, z - 1.9); mom.grp.rotation.y = -.12;
    const hr = V(.93, 1.10, -.22), ph = V(-.62, 1.86 + .03 * Math.sin(u * 13), 1.0);
    girl.pose({ t, phase: u / P, S: SG, yaw: -.22 + .42 * sc, headPitch: .10 - .08 * sc, roll: -.04, eye: [.8 * (1 - blink(u, [.5, 2.1])), .34, 1, lerp(.03, .07, sc)], look: [lerp(-.75, .8, sc), lerp(-.35, .1, sc)], mouth: [-.9, .22 + .12 * Math.sin(u * 11), .11], hl: V(-.68, 1.58, .97), hr, earFlat: .45, pant: 1.6 });
    placePhone(ph, .22, -.28, .1); setBag(wp(girl, hr.clone().add(V(.06, -.05, 0))), { dx: -.16 });
    const h = holdCup(u, .07); mom.pose({ t, phase: u / P + .3, S: .30, lift: .2, yaw: -.04, headPitch: .06, roll: .06 * Math.sin(u * 5), eye: [.95 * (1 - blink(u, [1.3])), 0, 1, 1], look: [.6 * Math.sin(u * 2.4), .5], mouth: [.75, .12, .06], hr: h.hr, hl: h.hl, eyeS: 1.06 }); placeCup(h);
    cam(.10 + .06 * Math.sin(t * 1.3), 2.15, z + 10.6 - .5 * smooth(u / 2.4), .10, 2.38, z); }],
  [S2, S3, (u, t) => { // 停下: 我去, 这是哪里?
    const L = K(u, [[0, -.1], [.28, -.1], [.52, .95], [.95, .95], [1.2, -.85], [1.75, -.85], [1.95, .3]]), jmp = .10 * Math.sin(Math.PI * clamp((u - .28) / .24));
    girl.grp.position.set(-.86, jmp, 0); girl.grp.rotation.y = .12 * L; mom.grp.position.set(1.02, 0, .05); mom.grp.rotation.y = -.05;
    const hr = V(.93, 1.10, -.22), al = smooth((u - .25) / .25), ph = V(-.50, lerp(1.66, 1.42, al), 1.02);
    girl.pose({ t, yaw: L * .85, headPitch: -.10 * al, roll: .05 * L, twist: .12 * L, eye: [1 - blink(u, [1.07]), 0, 1, 1], eyeS: lerp(1, 1.16, al), look: [.55 * Math.sign(L) * al, .3], mouth: [-.35, .62 * al, .095], hl: V(-.56, lerp(1.40, 1.17, al), .97), hr, tailV: 8 });
    placePhone(ph, .3, -.1); setBag(wp(girl, hr.clone().add(V(.06, -.05, 0))), { dx: -.16 });
    const ML = K(u, [[.6, 0], [.95, .7], [1.35, .7], [1.6, -.55], [2, -.55]]), h = holdCup(u, .02);
    mom.pose({ t, yaw: ML, headPitch: -.06, roll: .16 * Math.sin(u * 3), eye: [.97 * (1 - blink(u, [.5, 1.5])), 0, 1, 1], eyeS: 1.1, look: [ML * .6, .5], mouth: [.2, 0, .09], hr: h.hr, hl: h.hl }); placeCup(h);
    cam(.08 + .04 * Math.sin(t), 1.9, 12.3 - .5 * back(u / .4) - .25 * u, .08, 2.3, 0); }],
  [S3, S4, (u, t) => { // 大特写: 糟糕, 走错了
    const a = smooth(u / .16), lk = smooth((u - .72) / .2), sh = Math.sin(u * 46) * .012 * pulse(u, .1, 1.6);
    girl.grp.position.set(-.72 + sh, 0, 0); girl.grp.rotation.y = .06; mom.grp.position.set(.76, 0, .42); mom.grp.rotation.y = -.06;
    const hr = V(.93, 1.10, -.22);
    girl.pose({ t, yaw: .02 + .62 * lk, headPitch: -.04, roll: -.04 + .06 * lk, rise: .05 * a, eye: [1, 0, 1, 1], eyeS: lerp(1, 1.24, a), look: [.75 * lk, .1], mouth: [-.4, lerp(.45, .62, lk) * a + .07 * Math.sin(u * 30) * lk, lerp(.08, .10, lk)], hl: V(-.75, 1.75, .92), hr, earFlat: .5 * a, tailV: 12 });
    placePhone(V(-.72, 2.0, .98), .15, -.2, .15); setBag(wp(girl, hr), {});
    const h = holdCup(u, -.02); mom.pose({ t, yaw: -.03 - .60 * lk, headPitch: -.04, roll: .05 - .05 * lk, eye: [1 - blink(u, [.62]), 0, 1, 1], eyeS: lerp(1.05, 1.24, a), look: [-.75 * lk, .15], mouth: [-.3, .32 * a, .07], hr: h.hr, hl: h.hl }); placeCup(h);
    cam(.02 + sh * 2, 2.5, 9.6 - .75 * back(u / .3) - .2 * u, .02, 2.52 + sh, 0); }],
  [S4, S5, (u, t) => { // 背影: 妈妈快跑啊
    const P = .34, S = .40, v = 4.6, z = 1.0 - v * u, f = Math.PI, hop = .13 * Math.abs(Math.sin(u / P * TAU));
    girl.grp.position.set(-.30, hop, z); girl.grp.rotation.y = f - .10; mom.grp.position.set(1.12, .11 * Math.abs(Math.sin(u / P * TAU + 1)), z + .55); mom.grp.rotation.y = f + .10; // 朝里跑: 自身 +x = 画面左
    const hr = V(1.02, 1.25, -.30), look = pulse(u, .45, 1.25, .2);
    // 闺女: 左手 (画面右) 拽妈妈, 右手拖箱子, 回头喊
    girl.pose({ t, phase: u / P, S, st: .45, lift: .42, bob: .09, pitch: .30, yaw: -1.35 * look, headPitch: -.22, eye: [1, 0, 1, 1], eyeS: 1.15, look: [-.7, .1], mouth: [.2, .8 * look, .12], hr, hl: V(-.92, 1.28, -.12), tailUp: .75, tailV: 13, earFlat: .7 });
    phone.visible = false; const bw = wp(girl, hr); setBag(bw, { dir: -1, dx: -.20 + .12 * Math.sin(u * 15), y: .14 * Math.abs(Math.sin(u * 17)) });
    const mh = mom.grp.worldToLocal(wp(girl, V(-.98, 1.24, -.14))), c = V(-.62, 1.75 + .06 * Math.sin(u * 30), .62);
    mom.pose({ t, phase: u / P + .3, S, st: .45, lift: .42, bob: .09, pitch: .24, roll: .12 * Math.sin(u * 18), yaw: .85, headPitch: -.2, eye: [1, 0, 1, 1], eyeS: 1.15, look: [.4, .2], mouth: [.3, .4, .09], hr: mh, hl: V(-.72, 1.80, .55), tailUp: .8, tailV: 14, earFlat: .6 });
    placeCup({ c: V(-.88, 1.60, .66) }, .15 * Math.sin(u * 20), .2 * Math.sin(u * 17));
    cam(.05 + .05 * Math.sin(u * 31), 1.75 + .05 * Math.sin(u * 37), z + 12.6 + 1.2 * smooth(u / 2.1), .02, 2.1, z); }],
  [S5, 15, (u, t) => { // 检票口: 赶上了 → 还想再来一杯 → 牵手
    const E = smooth((u - 1.95) / .5), side = pulse(u, 1.1, 1.85, .22), pant = 1 - smooth((u - .5) / .6);
    girl.grp.position.set(-.74, 0, 0); girl.grp.rotation.y = lerp(.06, .16, E); mom.grp.position.set(lerp(.98, .84, E), 0, .30); mom.grp.rotation.y = lerp(-.05, -.16, E);
    const sw = .05 * Math.sin(u * 5) * E, hand = V(.17, 1.30 + sw, 1.02), hr = V(.92, 1.12, .30).lerp(girl.grp.worldToLocal(hand.clone()), E);
    girl.pose({ t, pant: 1 + 6 * pant, yaw: lerp(.02 + .55 * side, .42, E), headPitch: .10 * pant - .02 + .03 * E, roll: .03 * Math.sin(u * 2) + .07 * E, lean: -.05 * E, pitch: .10 * pant, eye: [lerp(.9, .96, E) * (1 - pulse(u, .15, .75, .12)) * (1 - blink(u, [2.75])), .30 * side, lerp(-.6, 1, E), lerp(1, .035, side)], look: [lerp(.95 * side, .7, E), -.1], mouth: [lerp(lerp(.5, -.9, side), 1, E), .45 * pant, .13], hl: V(-.50, 1.18, .97), hr, earFlat: .4 * side });
    placePhone(V(-.44, 1.42, 1.03), .25, -.1); bag.visible = bC.visible = false;
    const up = pulse(u, .75, 1.9, .25), c = V(.42, 1.36 + .42 * up, .94), wob = .16 * Math.sin(u * 15) * up;
    mom.pose({ t, yaw: lerp(-.08 - .45 * up, -.42, E), headPitch: -.10 * up, roll: .10 * up * Math.sin(u * 4) - .08 * E, lean: .07 * E, eye: [.98 * (1 - E * pulse(u, 2.3, 9, .2)) * (1 - blink(u, [.5])), 0, 1, 1], eyeS: 1.12 + .06 * up, look: [-.75 * up, .35], mouth: [1, .22 * up * Math.abs(Math.sin(u * 9)), .13], hr: V(.58, c.y + .2, .93), hl: V(-.35, 1.5, .95).lerp(mom.grp.worldToLocal(hand.clone().add(V(.10, -.04, .10))), E) });
    placeCup({ c }, .1 * up, wob);
    cam(.06 + .03 * Math.sin(t), 2.0, 11.9 - .5 * back(u / .4) - .8 * smooth((u - 1.9) / 1.2), .06, 2.32, 0); }],
];
const cutOf = t => { let i = shots.findIndex(s => t < s[1]); return i < 0 ? shots.length - 1 : i; };

// ------------------------------------------------ 2D 文字
const v3 = V(0, 0, 0), proj = p => { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
const headP = (c, dx, dy) => proj(c.hg.localToWorld(V(0, 0, 0)).add(V(dx, dy, 0)));
function text(s, x, y, size, fill, ls, font = KL, a = 1, rot = 0) { if (a <= .01) return; ctx.save(); ctx.font = `${size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const hw = ctx.measureText(s).width / 2 + 16; x = clamp(x, 34 + hw, W - 34 - hw); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(a, a); for (const [c, w] of ls) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.strokeText(s, 0, 0); } ctx.fillStyle = fill; ctx.fillText(s, 0, 0); ctx.restore(); }
const DK = '#2d1d4d', white = (s, x, y, t, t0, sz = 62) => text(s, x, y + 5 * Math.sin(t * 2.4 + x), sz, '#ffffff', [[DK, 15]], KL, back((t - t0) / .32), -.02), pink = (s, x, y, t, t0, sz = 62) => text(s, x, y + 5 * Math.sin(t * 2.7 + x), sz, '#ff5f9a', [['#ffffff', 17]], KL, back((t - t0) / .32), .02);
const drop = (x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -1.5); ctx.bezierCurveTo(.25, -.8, .85, -.3, .85, .25); ctx.arc(0, .25, .85, 0, Math.PI); ctx.bezierCurveTo(-.85, -.3, -.25, -.8, 0, -1.5); ctx.fillStyle = '#6fcbff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = .28; ctx.stroke(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-.3, .2, .18, .32, .3, 0, TAU); ctx.fill(); ctx.restore(); };
const heart = (x, y, s, a, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(0, .9); ctx.bezierCurveTo(-1.5, -.1, -.9, -1.1, 0, -.45); ctx.bezierCurveTo(.9, -1.1, 1.5, -.1, 0, .9); ctx.lineWidth = .28; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = '#ff5f86'; ctx.fill(); ctx.restore(); };
const sweat = (t, c, n, sp) => { for (let i = 0; i < n; i++) { const u = (t * sp + i * .37) % 1, s = i % 2 ? 1 : -1, [x, y] = headP(c, s * (.62 + .55 * u), .55 + .75 * Math.sin(u * 2.5) - .5 * u + (i % 3) * .1); ctx.globalAlpha = 1 - smooth((u - .7) / .3); drop(x, y, 17 + (i % 3) * 4, s * (.9 - .7 * u)); ctx.globalAlpha = 1; } };
function overlay(t, i, u) {
  if (i === 4) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineCap = 'round'; const r = rng(Math.floor(t * 15)); for (let k = 0; k < 26; k++) { const a = r() * TAU, q = 720 + r() * 260, l = 150 + r() * 260; ctx.lineWidth = 3 + r() * 7; ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * q * .8, 1000 + Math.sin(a) * q); ctx.lineTo(540 + Math.cos(a) * (q + l) * .8, 1000 + Math.sin(a) * (q + l)); ctx.stroke(); } ctx.restore(); }
  // 标题卡 (一直在, 每次切镜轻弹一下)
  const p = 1 + .03 * Math.sin(Math.PI * clamp(u / .22)) * (t > .3 ? 1 : 0); ctx.save(); ctx.translate(540, 226); ctx.scale(p, p); ctx.shadowColor = 'rgba(30,20,80,.35)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-462, -138, 924, 276, 34); ctx.fill(); ctx.restore();
  TITLE.forEach((s, k) => text(s, 540, 226 + (k ? 62 : -60) * p, (k ? 116 : 106) * p, k ? '#ff5f9a' : '#ffd91f', [[DK, 14]], HY, 1, 0));
  const st = shots[i][0], E = i === 5 ? smooth((u - 1.95) / .3) : 0;
  if (i === 1) sweat(t, girl, 7, 1.3); if (i === 3) sweat(t, girl, 6, 1.7); if (i === 4) sweat(t, mom, 5, 1.8);
  // 名字: 贴在肚子上
  const nm = (s, c, y) => { const [x, Y] = proj(c.grp.localToWorld(V(0, y, .8))); text(s, x, Y, 74, '#ffe23a', [[DK, 17]], KL, 1 - E); };
  if (i !== 3) { nm('闺女', girl, .72); nm('我', mom, .66); } else { const [a, b] = [headP(girl, 0, -1.55), headP(mom, 0, -1.72)]; text('闺女', a[0] - 40, a[1], 78, '#ffe23a', [[DK, 17]]); text('我', b[0] + 170, b[1] - 60, 78, '#ffe23a', [[DK, 17]]); }
  const g = (dx, dy) => headP(girl, dx, dy), m = (dx, dy) => headP(mom, dx, dy);
  if (i === 0) { white('*看导航', 170, g(0, .95)[1], t, -.4, 60); white('*看车票', 150, g(0, -1.55)[1], t, -.2, 60); { const [x, y] = proj(V(bag.position.x, 1.75, bag.position.z + .5)); white('*拉行李', x + 6, g(0, -2.25)[1], t, .0, 56); } pink('*不带脑子跟着', 850, m(0, 1.18)[1], t, .15, 62); }
  if (i === 1) { white('*满头大汗', 210, g(0, 1.25)[1], t, st + .05, 66); pink('*不带脑子跟着', 850, m(0, 1.12)[1], t, st + .1, 60); white('*导航说往左…', 720, 1715, t, st + 1.0, 78); }
  if (i === 2) { text('*我去！这是哪里？', 540, 1715 + 5 * Math.sin(t * 5), 96, '#ffffff', [[DK, 20]], KL, back((t - st - .3) / .3), -.02); pink('*一脸迷茫～', 850, m(0, 1.28)[1] - 0, t, st + .6, 64); const [x, y] = m(.75, .9); text('？', x, y + 60, 110, '#ffe23a', [[DK, 18]], KL, back((t - st - .7) / .3), .2 * Math.sin(t * 6)); }
  if (i === 3) { text('*糟糕！走错了！', 540, 520 + 4 * Math.sin(t * 40), 100, '#ffffff', [[DK, 22]], KL, back((t - st - .08) / .25), -.03); }
  if (i === 4) { text('*妈妈快跑啊！来不及啦！', 540, 545 + 4 * Math.sin(t * 34), 84, '#ffffff', [[DK, 20]], KL, back((t - st - .08) / .25), -.02); }
  if (i === 5) {
    const e = smooth((u - 1.95) / .35); if (e < .99) { ctx.globalAlpha = 1 - e; white('*呼…赶上了', 300, 1715, t, st + .1, 78); pink('*还想再来一杯～', 800, m(0, 1.3)[1] + 25, t, st + .8, 66); ctx.globalAlpha = 1; }
    for (let k = 0; k < 9; k++) { const q = (u - 2.0 - k * .14) / 1.5; if (q < 0 || q > 1) continue; const x = 540 + [-430, -120, 395, 60, -300, 230, -440, 430, -30][k] + 26 * Math.sin(q * 6 + k); heart(x, 830 - 330 * q - (k % 3) * 25, (24 + k % 3 * 9) * back(q / .18), 1 - smooth((q - .6) / .4), .25 * Math.sin(q * 6 + k)); }
    const o = [['#8a2352', 20]]; text('小时候我牵着你', 540, 1575, 100, '#ffffff', o, KL, back((u - 2.05) / .32)); text('长大了你牵着我', 540, 1702, 100, '#ffe23a', o, KL, back((u - 2.4) / .32));
  }
}

window.renderAt = t => {
  const i = cutOf(t), u = t - shots[i][0]; phone.visible = bag.visible = bC.visible = true;
  shots[i][2](u, t);
  tea.scale.y = [.96, .8, .62, .55, .5, .06][i]; tea.position.y = .02 + .25 * tea.scale.y;
  exitS.visible = i === 2 || i === 3; gateS.visible = gates.visible = i === 5; exitS.rotation.z = .02 * Math.sin(t * 2);
  for (const [m, x, v, k] of walkers) { m.position.x = x + v * (t - 7); m.position.y = 1.1 + .06 * Math.abs(Math.sin(t * 7 + k)); m.rotation.z = .05 * Math.sin(t * 7 + k); }
  for (const [b, c] of [[bG, girl], [bM, mom]]) { b.position.set(c.grp.position.x, .008, c.grp.position.z + .05); b.material.opacity = 1; }
  camera.position.copy(CAM.p); camera.up.set(0, 1, 0); camera.lookAt(CAM.l); camera.updateMatrixWorld(true);
  const f = CAM.l; sun.target.position.set(f.x, 0, f.z); sun.position.copy(SUN).multiplyScalar(14).add(sun.target.position); shad.position.set(f.x, .004, f.z); scene.updateMatrixWorld(true);
  const cd = CAM.p.distanceTo(f); FU.uFade.value.set(cd + 1.5, cd + 7);
  // 镜面
  mcam.position.set(CAM.p.x, -CAM.p.y, CAM.p.z); mcam.up.set(0, -1, 0); mcam.lookAt(f.x, -f.y, f.z); mcam.updateMatrixWorld(true); mcam.projectionMatrix.copy(camera.projectionMatrix);
  FU.uMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
  BG.visible = FG.visible = true; floor.visible = shad.visible = bG.visible = bM.visible = false; const cv = bC.visible; bC.visible = false; renderer.setRenderTarget(RT); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#9fb4dc', 1); renderer.clear(); renderer.render(scene, mcam); renderer.setRenderTarget(null);
  floor.visible = shad.visible = bG.visible = bM.visible = true; bC.visible = cv;
  // 背景 (虚化) → 前景
  FG.visible = false; FU.uFg.value = 0; renderer.setClearColor('#9fb4dc', 1); renderer.render(scene, camera);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = `blur(${i === 3 ? 9 : 5}px)`; ctx.drawImage(renderer.domElement, -14, -24, W + 28, H + 48); ctx.filter = 'none';
  BG.visible = false; FG.visible = true; FU.uFg.value = 1; renderer.setClearColor(0, 0); renderer.render(scene, camera); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  // 轻柔窗光
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 200, W, 1500); g.addColorStop(0, 'rgba(255,246,220,.5)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,50,130,.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  overlay(t, i, u);
  return out.toDataURL('image/jpeg', .95);
};
window.READY = true;
