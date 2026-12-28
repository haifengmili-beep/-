// 《当我崽带我出门时》 15 秒 — window.renderAt(t) 决定性渲染一帧
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, smooth, lerp, rng, makeCat } from './cat.js';
const W = 1080, H = 1920, SS = +(new URLSearchParams(location.search).get('ss') || 1.5), TAU = Math.PI * 2;
const KL = '"ZCOOL KuaiLe", "WenQuanYi Zen Hei"', HY = '"ZCOOL QingKe HuangYou", "WenQuanYi Zen Hei"';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TITLE = ['当我崽带我出门时，我已经成', '了被照顾一方'];
const ALL = TITLE.join('') + '闺女我看导航车票拉行李不带脑子跟着满头大汗一脸迷茫去这是哪里糟糕走错了妈快跑啊来及啦懵圈呆傻列次终点检口状态大小长正停止候～！？*0123456789ABG:';
await Promise.all([document.fonts.load(`80px ${KL}`, ALL), document.fonts.load(`80px ${HY}`, ALL)]);
const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const K = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))); return ks[ks.length - 1][1]; };
const pulse = (t, a, b, r = .22) => smooth((t - a) / r) * (1 - smooth((t - b) / r));
const blink = (t, ts) => { let b = 0; for (const x of ts) b = Math.max(b, 1 - clamp(Math.abs(t - x) / .1)); return b; };

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.autoClear = true;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(44, W / H, .1, 200), scene = new THREE.Scene(), BG = new THREE.Group(), FG = new THREE.Group(); scene.add(BG, FG);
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
{ const m = add(BG, new THREE.PlaneGeometry(64, 11), basic(windowT), -5.2, 5.5, -22); m.rotation.y = Math.PI / 2; }
const shopT = tex(2048, 700, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#e2e8f8'); s.addColorStop(1, '#b3c0e4'); g.fillStyle = s; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 8; i++) { const x = i * 256 + 14, c = ['#ffd0a0', '#ffe3a6', '#ffc0c4', '#c8ead2'][i % 4]; const l = g.createLinearGradient(0, 300, 0, h); l.addColorStop(0, c); l.addColorStop(1, '#fff3dc'); g.fillStyle = l; g.fillRect(x, 330, 228, h - 330); g.fillStyle = ['#e4574f', '#3f73c9', '#e88b2e', '#3ba37c'][i % 4]; g.beginPath(); g.roundRect(x, 262, 228, 66, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + 54 + j * 40, 295, 13, 0, TAU); g.fill(); } for (let j = 0; j < 14; j++) { g.fillStyle = ['#c96f4a', '#7d8fd0', '#e6b04c', '#6cae8d'][j % 4]; g.fillRect(x + 16 + (j % 7) * 29, 400 + (j / 7 | 0) * 110, 20, 40 + r() * 38); } }
});
{ const m = add(BG, new THREE.PlaneGeometry(64, 11), basic(shopT), 5.2, 5.5, -22); m.rotation.y = -Math.PI / 2; }
const ceilT = tex(1024, 2048, (g, w, h) => { g.fillStyle = '#a9b8de'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b3c1e4' : '#a0b0da'; g.fillRect(0, i * 128, w, 118); for (const x of [150, 390, 634, 874]) { g.fillStyle = '#fff'; g.shadowColor = '#dff0ff'; g.shadowBlur = 30; g.beginPath(); g.roundRect(x - 46, i * 128 + 44, 92, 20, 10); g.fill(); g.shadowBlur = 0; } } });
{ const m = add(BG, new THREE.PlaneGeometry(18, 64), basic(ceilT), 0, 10.6, -22); m.rotation.x = Math.PI / 2; }
add(BG, new THREE.PlaneGeometry(10.4, 11), basic(tex(1024, 640, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#6fb4ee'); s.addColorStop(1, '#eaf6ff'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#6377a8'; for (let i = 0; i < 9; i++) g.fillRect(i * 128 - 5, 0, 10, h); g.fillRect(0, 220, w, 10); g.fillRect(0, 430, w, 10); })), 0, 5.5, -46);
{ const cm = stdm('#c9d3ee', { roughness: .4 }), bm = stdm('#5d6fa6'); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { add(BG, new THREE.CylinderGeometry(.3, .3, 11, 28), cm, s * 4.5, 5.5, 4 - i * 6.5); add(BG, new THREE.CylinderGeometry(.38, .38, .5, 28), bm, s * 4.5, .25, 4 - i * 6.5); } }
// 列车信息屏
const boardT = tex(1024, 560, (g, w, h) => { g.fillStyle = '#1c2a78'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0b429'; g.fillRect(0, 0, w, 74); g.textBaseline = 'middle'; g.fillStyle = '#23306f'; g.font = `44px ${KL}`; ['车次', '终点', '检票口', '状态'].forEach((s, i) => g.fillText(s, [50, 290, 540, 790][i], 39)); const r = rng(6); for (let j = 0; j < 6; j++) { const y = 118 + j * 76; if (j % 2) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y - 38, w, 76); } g.font = `42px ${KL}`; g.fillStyle = '#e9f1ff'; g.fillText('G' + (100 + (r() * 899 | 0)), 50, y); g.fillText(['大口', '小里', '长口', '正里', '大里', '小口'][j], 290, y); g.fillText((1 + j * 2) + 'AB'[j % 2], 575, y); g.fillStyle = j === 1 ? '#ff7a6b' : '#7df0a4'; g.fillText(j === 1 ? '停止检票' : j === 3 ? '候车' : '正在检票', 780, y); } });
const hang = (t, x, y, z, w, h, g = BG) => { const o = new THREE.Group(); o.position.set(x, y, z); add(o, box(w + .2, h + .2, .22, .06), stdm('#2b3768')); add(o, new THREE.PlaneGeometry(w, h), basic(t), 0, 0, .13); for (const s of [-1, 1]) add(o, new THREE.CylinderGeometry(.035, .035, 5, 8), stdm('#5d6a96'), s * w * .36, h / 2 + 2.5, 0); g.add(o); return o; };
const kids0 = BG.children.length; hang(boardT, 2.5, 5.7, -7, 3.3, 1.8); hang(boardT, -1.6, 6.0, -17, 3.3, 1.8); hang(boardT, 2.2, 6.0, -27, 3.3, 1.8); hang(boardT, -1.6, 6.0, -37, 3.3, 1.8); const boards = BG.children.slice(kids0);
// 幕墙前的栏杆
{ const al = stdm('#dfe6f5', { roughness: .3 }); for (const y of [.55, 1.05]) add(BG, new THREE.BoxGeometry(.06, .06, 60), al, -4.75, y, -20); for (let i = 0; i < 30; i++) add(BG, new THREE.CylinderGeometry(.035, .035, 1.1, 8), al, -4.75, .55, 9 - i * 2); }
// 路过的小猫旅客 (远处, 会虚化)
const walkerT = (c, d, b) => tex(256, 384, g => { g.fillStyle = c; g.beginPath(); g.ellipse(128, 255, 70, 92, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(128, 120, 66, 58, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 62, 105); g.lineTo(128 + s * 56, 34); g.lineTo(128 + s * 14, 70); g.fill(); g.beginPath(); g.ellipse(128 + s * 34, 345, 24, 24, 0, 0, TAU); g.fill(); } g.fillStyle = b; g.beginPath(); g.roundRect(72, 185, 112, 90, 30); g.fill(); g.fillStyle = d; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 26, 118, 9, 0, TAU); g.fill(); } });
const walkers = []; [['#8c94a8', '#e2675c', -2.4, -13, .4], ['#f2d7b0', '#4d8fd6', 3.0, -17, -.5], ['#5c5668', '#f0b63e', -1.4, -24, .7], ['#e9e6e2', '#e88aa6', 2.2, -27, -.5], ['#c08a5a', '#55ab86', -3.0, -20, .4]].forEach(([c, b, x, z, v], i) => { const m = add(BG, new THREE.PlaneGeometry(1.5, 2.25), basic(walkerT(c, '#2a2230', b), { transparent: true }), x, 1.1, z); walkers.push([m, x, v, i]); });

// 两侧道具: 绿植、座椅、隔离柱. 背景层里虚化, 靠近镜头时在前景层淡入清晰版
const sideBG = new THREE.Group(), sideFG = []; BG.add(sideBG);
{ const M = (c, o) => stdm(c, { ...o }), kinds = [
    g => { add(g, new THREE.CylinderGeometry(.36, .27, .62, 24), M('#ff8f7d'), 0, .31, 0); const r = rng(5); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = .12 + r() * .3, m = add(g, new THREE.SphereGeometry(.2, 12, 10), M(['#3fae62', '#58c676', '#2f9153'][i % 3]), Math.cos(a) * q, .78 + r() * .95, Math.sin(a) * q); m.scale.set(.75, 1.5, .5); m.rotation.set(Math.sin(a) * .5, -a, -Math.cos(a) * .5); } },
    g => { for (let i = 0; i < 2; i++) { const z = (i - .5) * .72; add(g, box(.66, .12, .64, .05), M(i ? '#ffc94d' : '#5aa8ff'), 0, .55, z); add(g, box(.12, .72, .64, .05), M(i ? '#ffc94d' : '#5aa8ff'), .32, .95, z); } add(g, box(.12, .5, .12, .02), M('#6d7796'), 0, .26, 0); add(g, box(.5, .07, 1.2, .03), M('#6d7796'), 0, .04, 0); },
    g => { add(g, new THREE.CylinderGeometry(.2, .23, .06, 24), M('#39415f'), 0, .03, 0); add(g, new THREE.CylinderGeometry(.045, .045, 1.15, 14), M('#e8edf8'), 0, .6, 0); add(g, new THREE.SphereGeometry(.09, 16, 12), M('#ff5f86'), 0, 1.2, 0); add(g, box(.03, .13, 2.3, .01), M('#ff5f86'), 0, .98, 1.15); }];
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const k = (i + (s > 0 ? 1 : 0)) % 2, z = 9 - i * 2.4; for (const fg of [0, 1]) { const g = new THREE.Group(); kinds[k](g); g.position.set(s * 3.55, 0, z); if (s < 0) g.scale.x = -1; if (fg) { const ms = []; g.traverse(q => { if (q.isMesh) { q.material.transparent = true; q.castShadow = true; ms.push(q.material); } }); FG.add(g); sideFG.push([g, z, ms]); } else sideBG.add(g); } } }
// ------------------------------------------------ 反光地面 (镜面渲染 + 竖向模糊)
const RT = new THREE.WebGLRenderTarget(W / 2, H / 2, { samples: 2, type: THREE.UnsignedByteType }), mcam = camera.clone();
const FU = { uM: { value: RT.texture }, uMat: { value: new THREE.Matrix4() }, uFg: { value: 0 }, uFade: { value: new THREE.Vector2(4, 10) } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: FU, vertexShader: 'uniform mat4 uMat; varying vec4 vP; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=uMat*w; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform sampler2D uM; uniform float uFg; uniform vec2 uFade; varying vec4 vP; varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
  void main(){ vec2 g=vW.xz/2.0+vec2(.5,.1), f=fract(g), id=floor(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float dist=length(cameraPosition-vW), aa=.0012*dist;
    vec3 c=mix(vec3(.64,.71,.87),vec3(.82,.87,.96),mod(id.x+id.y,2.)); c*=.97+.05*h(id); c=mix(vec3(.36,.43,.64),c,smoothstep(.006,.011+aa,e));
    float sx=abs(vW.x+2.75); vec2 b=fract(vec2(vW.x+2.75+.36,vW.z)/.18)-.5; float sm=smoothstep(.36+aa,.36,sx), seam=smoothstep(.012,.02+aa,abs(fract(vW.z/.72)-.5)*.72);
    vec3 yc=mix(vec3(.80,.52,.06),mix(vec3(.96,.72,.14),vec3(1.,.86,.40),smoothstep(.34,.24,length(b))),seam); c=mix(c,yc,sm);
    vec2 uv=vP.xy/vP.w; vec3 r=vec3(0.); float w=0.; for(int i=-4;i<=4;i++) for(int j=-1;j<=1;j++){ float k=exp(-float(i*i)*.12); r+=k*texture2D(uM,uv+vec2(float(j)*.0035,float(i)*.0045)).rgb; w+=k; } r/=w;
    vec3 v=normalize(cameraPosition-vW); float fr=.30+.38*pow(1.-max(v.y,0.),4.); fr*=mix(1.,.55,sm); c=mix(c,r,fr);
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
const phone = new THREE.Group(); add(phone, box(.40, .80, .06, .06), stdm('#565d78', { roughness: .35 })); add(phone, box(.35, .74, .02, .04), basic(null, { color: '#d8f0ff' }), 0, 0, -.03); add(phone, box(.16, .2, .03, .05), stdm('#6d7592', { roughness: .3 }), -.085, .25, .035); for (const y of [.2, .3]) { const l = add(phone, new THREE.CylinderGeometry(.035, .035, .02, 20), stdm('#2a2f48', { roughness: .15 }), -.085, y, .055); l.rotation.x = Math.PI / 2; }
{ const p = stdm('#fff', { roughness: .5 }), b = add(phone, new THREE.SphereGeometry(.055, 20, 12), p, .01, -.1, .03); b.scale.set(1.15, .9, .2); for (let i = 0; i < 4; i++) { const q = add(phone, new THREE.SphereGeometry(.024, 14, 10), p, .01 + (i - 1.5) * .045, -.03 + (i % 3 ? .018 : 0), .03); q.scale.z = .4; } } cast(phone); FG.add(phone);
// 奶茶
const cup = new THREE.Group(), teaM = stdm('#d39a63', { roughness: .4 }), tea = add(cup, new THREE.CylinderGeometry(.205, .155, .50, 32), teaM, 0, .27, 0);
add(cup, new THREE.CylinderGeometry(.232, .17, .62, 36, 1, true), stdm('#ffffff', { transparent: true, opacity: .30, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 0, .31, 0).renderOrder = 3;
add(cup, new THREE.CylinderGeometry(.245, .245, .05, 36), stdm('#fffaf5', { roughness: .3 }), 0, .635, 0); add(cup, new THREE.CylinderGeometry(.17, .21, .06, 36), stdm('#fffaf5', { roughness: .3 }), 0, .68, 0);
{ const r = rng(3); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .05 + r() * .13; add(cup, new THREE.SphereGeometry(.034, 12, 10), stdm('#3a1f1a', { roughness: .25 }), Math.cos(a) * (.145 + y * .1), y, Math.sin(a) * (.145 + y * .1)); } }
const lab = add(cup, new THREE.CylinderGeometry(.216, .197, .2, 24, 1, true, -.75, 1.5), basic(tex(256, 128, g => { g.fillStyle = '#ff7d96'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 104); g.bezierCurveTo(40, 58, 78, 8, 128, 42); g.bezierCurveTo(178, 8, 216, 58, 128, 104); g.fill(); })), 0, .36, 0); lab.visible = false;
const straw = add(cup, new THREE.CylinderGeometry(.026, .026, .64, 14), stdm("#ff6f8b", { roughness: .4 }), 0, .62, -.03); straw.rotation.x = -.10; cast(cup); tea.castShadow = true; FG.add(cup);
// 行李箱 (原点=轮子着地处, +y=拉杆方向)
const bag = new THREE.Group(); { const m = stdm('#343947', { roughness: .62 }), d = stdm('#22262f', { roughness: .45 }), k = stdm('#333a55', { roughness: .5 }), al = stdm('#dfe5f0', { roughness: .25, metalness: .2 });
  add(bag, box(.86, 1.12, .44, .13), m, 0, .70, 0); for (let i = 0; i < 5; i++) add(bag, box(.055, .98, .05, .025), d, -.28 + i * .14, .70, .215); for (const s of [-1, 1]) { add(bag, new THREE.CylinderGeometry(.022, .022, .62, 12), al, s * .16, 1.5, -.12); for (const z of [-.13, .13]) { const w = add(bag, new THREE.CylinderGeometry(.085, .085, .07, 20), k, s * .32, .085, z); w.rotation.z = Math.PI / 2; } }
  add(bag, box(.42, .085, .10, .04), k, 0, 1.81, -.12); add(bag, box(.3, .06, .1, .03), k, 0, 1.29, 0); add(bag, new THREE.CylinderGeometry(.13, .13, .02, 28), stdm('#ffd84f'), .16, .95, .235).rotation.x = Math.PI / 2; const h = add(bag, new THREE.CylinderGeometry(.1, .1, .02, 28), stdm('#ff7d96'), -.18, .5, .235); h.rotation.x = Math.PI / 2; } cast(bag); FG.add(bag);
const LH = 1.80, Y = V(0, 1, 0);
// 箱子: 在猫自身坐标里从手拖到地上, 再跟着猫转
const setBag = (c, hand, b = {}) => { const gy = c.grp.position.y, base = V(hand.x + (b.dx || 0), (b.y || 0) - gy, 0); base.z = hand.z - Math.sqrt(Math.max(.05, LH * LH - (hand.y - base.y) ** 2 - (b.dx || 0) ** 2)); const d = hand.clone().sub(base).normalize(); bag.position.copy(wp(c, base)); bag.quaternion.copy(c.grp.quaternion).multiply(new THREE.Quaternion().setFromUnitVectors(Y, d)); if (b.tw) bag.rotateY(b.tw); const q = wp(c, base.addScaledVector(d, .4)); bC.position.set(q.x, .009, q.z); };
const wp = (c, v) => c.grp.localToWorld(v.clone());

const puffT = tex(128, 128, g => { const a = g.createRadialGradient(64, 60, 0, 64, 64, 62); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.6, 'rgba(250,252,255,.75)'); a.addColorStop(1, 'rgba(240,246,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
const puffs = Array.from({ length: 48 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 5; FG.add(m); return m; });
function dust(i, u) {
  const P = i === 4 ? runAt : i === 2 ? v => ({ x: -.93, z: -1.55 + 1.55 * (1 - (1 - clamp(v / .5)) ** 2) }) : FWD[i]; let n = 0;
  if (P) { const keep = [girl.grp.position.clone(), girl.grp.rotation.y, mom.grp.position.clone(), mom.grp.rotation.y];
    for (let k = Math.floor(u / .075); k >= -8 && n < 46; k--) { const u0 = k * .075, q = (u - u0) / .6; if (q > 1) break; if (i === 2 && u0 > .5) continue; const w = P(i === 4 || i === 2 ? Math.max(0, u0) : u0), r = rng(k + 40); if ((i === 4 || i === 2) && k < 0) break;
      for (let j = 0; j < 4; j++) { const m = puffs[n++], sd = i === 4 ? -1 : 1; m.visible = true; m.position.set(w.x + [-.45, .4, 1.55, 2.3][j] + (r() - .5) * .5, .12 + .5 * q * (.6 + r() * .6), w.z + sd * (i === 4 ? -.3 : -.35) + (r() - .5) * .4); m.scale.setScalar((.35 + 1.0 * q) * (.7 + .5 * r())); m.material.opacity = .62 * (1 - q) * smooth(q * 6); } }
    girl.grp.position.copy(keep[0]); girl.grp.rotation.y = keep[1]; mom.grp.position.copy(keep[2]); mom.grp.rotation.y = keep[3]; }
  for (; n < 48; n++) puffs[n].visible = false;
}
// ------------------------------------------------ 分镜  [开始, 结束, act(u=镜头内秒, t)]
const CAM = { p: V(0, 0, 0), l: V(0, 0, 0) };
const cam = (x, y, z, lx, ly, lz) => { CAM.p.set(x, y, z); CAM.l.set(lx, ly, lz); };
const N = [0, 0, 1, 1], calm = { eye: N, look: [0, 0], mouth: [.5, 0, .13] };
// 妈妈: 双手捧奶茶, u01=吸的强度
function holdCup(u, up = 0, dx = 0) { const c = V(dx, 1.40 + up, .98); return { c, hr: V(dx + .25, 1.60 + up, .96), hl: V(dx - .25, 1.60 + up, .96) }; }
function placeCup(h, tilt = 0, tz = 0) { cup.position.copy(wp(mom, h.c)); cup.quaternion.copy(mom.grp.quaternion); cup.rotateX(tilt); cup.rotateZ(tz); cup.scale.setScalar(1.0); }
function placePhone(p, rx, ry, rz = 0) { phone.position.copy(wp(girl, p)); phone.rotation.set(rx, ry + girl.grp.rotation.y, rz, 'YXZ'); }
const S1 = 3.4, S2 = 5.4, S3 = 7.1, S4 = 9.1, S5 = 12.3;
const HR = V(.93, 1.10, -.22), HB = HR.clone().add(V(.06, -.05, 0));
// 真走路: 沿朝向 a 前进 dist, 步态相位由走过的距离决定 (脚不打滑). 妈妈在 (右 mx, 后 mz)
const go = (x, z, a, dist, mx, mz, S, st = .6) => {
  const dx = Math.sin(a), dz = Math.cos(a), gx = x + dx * dist, gz = z + dz * dist;
  girl.grp.position.set(gx, 0, gz); girl.grp.rotation.y = a; mom.grp.position.set(gx + mx * dz - mz * dx, 0, gz - mx * dx - mz * dz); mom.grp.rotation.y = a;
  return { x: gx, z: gz, pg: dist * st / (2 * S), pm: dist * st / (2 * S * .84) + .3 };
};
// 朝镜头狂奔: 和背影那段同一个速度 RV、同一套步态; 身体前倾 LEAN, 手和道具跟着前倾
const RV = 6.2, LEAN = .82, XA = V(1, 0, 0), run = { S: .52, st: .42, lift: .55, bob: .10, pitch: LEAN, tailUp: .85, tailV: 15 };
const pit = (v, p = LEAN) => { const q = v.clone(); q.y -= 1.2; q.applyAxisAngle(XA, p * .5); q.y += .65; q.applyAxisAngle(XA, p * .6); q.y += .55; return q; };
const FWD = { 0: u => go(-.55, -27, -.02, RV * u, 1.95, .55, .52, .42), 1: u => go(-.55, -17, -.02, RV * u, 1.95, .95, .52, .42), 5: u => go(-.55, -23, -.02, RV * u, 1.95, .55, .52, .42) };
function dash(i, u, t, G, M, slosh = 1) {
  const g = FWD[i](u); girl.grp.position.y = .18 * Math.abs(Math.sin(g.pg * TAU)); mom.grp.position.y = .17 * Math.abs(Math.sin(g.pm * TAU));
  const hr = V(1.04, 1.26 + .06 * Math.sin(u * 30), -.40), ph = V(-.60, 1.98 + .05 * Math.sin(u * 31), .98);
  girl.pose({ t, ...run, phase: g.pg, hl: pit(ph).add(V(-.07, -.30, -.01)), hr, earFlat: .5, ...G }); placePhone(pit(ph), .30, .05, .06 * Math.sin(u * 31));
  setBag(girl, hr, { dx: .06 + .16 * Math.sin(u * 13), y: .16 * Math.abs(Math.sin(u * 15)), tw: .3 * Math.sin(u * 13) });
  const ML = .66, c = pit(V(0, 2.70, .12), ML).add(V(.62 * Math.sin(M.yaw), -1.24 + .02 * Math.sin(u * 31), .60)), h = { c, hr: c.clone().add(V(.25, .24, -.03)), hl: c.clone().add(V(-.25, .24, -.03)) }; // 吸管对准嘴
  mom.pose({ t, ...run, pitch: ML, S: .50, lift: .52, phase: g.pm, tailV: 16, hr: h.hr, hl: h.hl, earFlat: .35, ...M }); placeCup(h, .10 * Math.sin(u * 20) * slosh, .13 * Math.sin(u * 17) * slosh);
  return g;
}
const chase = (u, g, near, far, T) => { const k = u / T; cam(g.x + 2.95 + .06 * Math.sin(u * 31), 1.3 + .06 * Math.sin(u * 37), g.z + lerp(far, near, k), g.x + .62, 2.1 + .04 * Math.sin(u * 41), g.z); };
const shots = [
  [0, S1, (u, t) => { // 一路小跑看手机, 妈妈抱着奶茶跟着跑
    const gl = pulse(u, .75, 1.95, .2), sip = pulse(u, .2, 1.5, .25) + pulse(u, 2.2, 3.3, .25);
    const g = dash(0, u, t, { yaw: lerp(.02, .42, gl), headPitch: lerp(.16, -.04, gl), eye: [.88 * (1 - blink(u, [.5, 2.6])), .16 * (1 - gl), 1, lerp(.055, .2, gl)], look: [lerp(-.45, .3, gl), lerp(-.75, .3, gl)], mouth: [lerp(-.35, -.3, gl), .42 * gl, .09] },
      { yaw: .26 + .14 * Math.sin(u * 1.6), headPitch: .02 + .05 * sip, roll: .10 * Math.sin(u * 15.5), eye: [.97 * (1 - blink(u, [1.7, 3.0])), 0, 1, 1], look: [.7 * Math.sin(u * 1.9 + 1), .45], mouth: [.75, .12 * sip, lerp(.12, .06, sip)], eyeS: 1.08 });
    chase(u, g, 9.8, 13.6, S1); }],
  [S1, S2, (u, t) => { // 越跑越急, 满头大汗
    const sc = pulse(u, .95, 1.55, .15);
    const g = dash(1, u, t, { yaw: .06 + .42 * sc, headPitch: .08 - .08 * sc, roll: -.04, eye: [.85 * (1 - blink(u, [.5, 1.8])), .30, 1, lerp(.035, .07, sc)], look: [lerp(-.75, .8, sc), lerp(-.35, .1, sc)], mouth: [-.9, .24 + .12 * Math.sin(u * 11), .11], pant: 1.6 },
      { yaw: .2, headPitch: .04, roll: .12 * Math.sin(u * 15.5), eye: [.95 * (1 - blink(u, [1.3])), 0, 1, 1], look: [.6 * Math.sin(u * 2.4), .5], mouth: [.75, .12, .06], eyeS: 1.08 });
    chase(u, g, 9.2, 10.9, 2); }],
  [S2, S3, (u, t) => { // 急停: 我去, 这是哪里?
    const q = clamp(u / .5), g = go(-.88, -1.55, -.05, 1.55 * (1 - (1 - q) ** 2), 1.95, -.05, .3), L = K(u, [[0, 0], [.18, 0], [.42, 1.15], [.80, 1.15], [1.02, -.75], [1.4, -.75], [1.6, .5]]), al = smooth((u - .2) / .25);
    const pc = lerp(.7, 0, smooth(u / .16)) - .34 * pulse(u, .06, .44, .12);
    girl.grp.position.y = .12 * Math.sin(Math.PI * clamp((u - .3) / .22));
    girl.pose({ t, phase: g.pg, S: .3 * (1 - q), pitch: pc, yaw: L, headPitch: -.12 * al, twist: .16 * L, eye: [1 - blink(u, [.91]), 0, 1, 1], eyeS: lerp(1, 1.18, al), look: [.5 * Math.sign(L) * al, .3], mouth: [-.35, .62 * al, .095], hl: pit(V(-.56, lerp(1.44, 1.17, al), .97), pc), hr: HR, tailV: 8 });
    placePhone(pit(V(-.50, lerp(1.70, 1.42, al), 1.04), pc), .3, 0); setBag(girl, HB, { dx: .05 });
    const ML = K(u, [[.4, 0], [.75, -.6], [1.05, -.6], [1.3, .7], [2, .7]]), h = holdCup(u, .02); for (const k of ['c', 'hr', 'hl']) h[k] = pit(h[k], pc > 0 ? pc : pc * .3);
    mom.pose({ t, phase: g.pm, S: .3 * (1 - q), pitch: pc, yaw: ML, headPitch: -.08, roll: .16 * Math.sin(u * 3), eye: [.97 * (1 - blink(u, [.4, 1.2])), 0, 1, 1], eyeS: 1.1, look: [ML * .6, .5], mouth: [.2, 0, .09], hr: h.hr, hl: h.hl }); placeCup(h);
    cam(.9 + .5 * u, 1.55, 11.4 - .4 * back(u / .4), .15, 2.35, 0); }],
  [S3, S4, (u, t) => { // 特写: 糟糕, 走错了 → 伸手去拽妈妈
    const a = smooth(u / .16), lk = smooth((u - .7) / .2), gr = smooth((u - 1.5) / .3), sh = Math.sin(u * 46) * .012 * pulse(u, .1, 1.9);
    girl.grp.position.set(-.88 + sh, 0, 0); girl.grp.rotation.y = .06 + .25 * gr; mom.grp.position.set(.95, 0, .35); mom.grp.rotation.y = -.06;
    const h = holdCup(u, -.02), hr = HR.clone().lerp(V(1.05, 1.60, 1.0), gr);
    girl.pose({ t, yaw: .02 + .70 * lk, headPitch: -.04, roll: -.04 + .06 * lk, lean: -.08 * gr, rise: .05 * a, eye: [1 - blink(u, [.55]), .25 * gr, 1, lerp(1, .1, gr)], eyeS: lerp(1, 1.24, a), look: [.75 * lk, .1], mouth: [-.4, lerp(.45, .66, lk) * a + .08 * Math.sin(u * 30) * lk, lerp(.08, .10, lk)], hl: V(-.72, 1.55, .95), hr, earFlat: .5 * a, tailV: 12 });
    placePhone(V(-.68, 1.82, 1.0), .15, -.2, .15); if (gr < .05) setBag(girl, HR, {}); else { setBag(girl, HR, {}); }
    mom.pose({ t, yaw: -.03 - .66 * lk, headPitch: -.04, roll: .05 - .05 * lk, eye: [1 - blink(u, [.6]), 0, 1, 1], eyeS: lerp(1.05, 1.24, a), look: [-.75 * lk, .15], mouth: [-.3, .32 * a, .07], hr: h.hr, hl: h.hl }); placeCup(h);
    cam(.05 + sh * 2, 2.35, 7.9 - .6 * back(u / .3) - .15 * u, .03, 2.45 + sh, 0); }],
  [S4, S5, (u, t) => { // 背影狂奔: 妈妈快跑啊! 来不及啦!
    const g = runAt(u), hop = Math.abs(Math.sin(g.pg * TAU)), look = pulse(u, .5, 1.15, .18) + pulse(u, 1.9, 2.4, .18);
    girl.grp.position.y = .20 * hop; mom.grp.position.y = .18 * Math.abs(Math.sin(g.pm * TAU));
    const hr = V(1.02, 1.28 + .06 * Math.sin(u * 30), -.45);
    girl.pose({ t, phase: g.pg, S: .52, st: .42, lift: .55, bob: .10, pitch: .55, yaw: -1.25 * look, headPitch: -.42, eye: [1, 0, 1, 1], eyeS: 1.15, look: [-.7, .1], mouth: [.2, .75 * look, .12], hr, hl: V(-.95, 1.30, .10), tailUp: .85, tailV: 15, earFlat: .8 });
    phone.visible = false; setBag(girl, hr, { dx: .10 + .22 * Math.sin(u * 13), y: .20 * Math.abs(Math.sin(u * 15)), tw: .35 * Math.sin(u * 13) });
    const mh = mom.grp.worldToLocal(wp(girl, V(-.99, 1.27, .08)));
    mom.pose({ t, phase: g.pm, S: .50, st: .42, lift: .52, bob: .10, pitch: .48, roll: .16 * Math.sin(u * 17), yaw: .55 * pulse(u, -.5, .8, .3), headPitch: -.35, eye: [1, 0, 1, 1], eyeS: 1.15, look: [.4, .2], mouth: [.3, .4, .09], hr: mh, hl: V(-.86, 1.72, .72), tailUp: .85, tailV: 16, earFlat: .7 });
    placeCup({ c: V(-1.02, 1.55, .78) }, .22 * Math.sin(u * 20), .28 * Math.sin(u * 17));
    const k = Math.exp(-u * .5); cam(3.0 + .06 * Math.sin(u * 31), 1.3 + .06 * Math.sin(u * 37), g.z + 8.8 + 2.6 * u, g.x + .55, 2.2 + .04 * Math.sin(u * 41), g.z); }],
  [S5, 15.01, (u, t) => { // 接着往前冲: 闺女边跑边喊, 妈妈继续吸奶茶
    const sh = Math.max(pulse(u, .7, 1.4, .15), pulse(u, 1.7, 9, .15));
    const g = dash(5, u, t, { yaw: lerp(.02, .35, sh), headPitch: lerp(.13, -.08, sh), eye: [.92 * (1 - blink(u, [.45, 1.55])), .28 * (1 - sh), 1, lerp(.05, .2, sh)], look: [lerp(-.5, .3, sh), lerp(-.7, .3, sh)], mouth: [.2, sh * (.6 + .12 * Math.sin(u * 23)), .12], pant: 1.6 },
      { yaw: .22 + .18 * Math.sin(u * 1.7), headPitch: .04, roll: .13 * Math.sin(u * 15.5), eye: [.97 * (1 - blink(u, [1.2, 2.3])), 0, 1, 1], look: [.7 * Math.sin(u * 2.2), .6], mouth: [.75, .12, .06], eyeS: 1.14 });
    chase(u, g, 9.8, 13.0, 2.7); }],
];
function runAt(u) { const d = RV * (u - .22 * (1 - Math.exp(-u / .22))); return go(-1.7, 3.2, Math.PI - .05, d, -1.90, .10, .52, .42); }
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
  const st = shots[i][0];
  if (i === 1) sweat(t, girl, 7, 1.3); if (i === 3) sweat(t, girl, 6, 1.7); if (i === 5) sweat(t, girl, 5, 1.5);
  if (i === 4) { sweat(t, girl, 6, 1.9); sweat(t, mom, 4, 1.8); }
  if (i === 4 || FWD[i]) { // 速度线
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineCap = 'round'; const r = rng(Math.floor(t * 15)); for (let k = 0; k < 28; k++) { const a = r() * TAU, q = 640 + r() * 260, l = 160 + r() * 280; ctx.lineWidth = 3 + r() * 6; ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * q * .8, 960 + Math.sin(a) * q); ctx.lineTo(540 + Math.cos(a) * (q + l) * .8, 960 + Math.sin(a) * (q + l)); ctx.stroke(); } ctx.restore(); }
  // 标题卡 (一直在, 每次切镜轻弹一下)
  const p = 1 + .03 * Math.sin(Math.PI * clamp(u / .22)) * (t > .3 ? 1 : 0); ctx.save(); ctx.translate(540, 196); ctx.scale(p, p); ctx.shadowColor = 'rgba(30,20,80,.35)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-492, -104, 984, 208, 22); ctx.fill(); ctx.restore();
  TITLE.forEach((s, k) => text(s, 540, 196 + (k ? 44 : -44) * p, 76 * p, '#ffd91f', [[DK, 17]], KL, 1, 0));
  // 名字: 贴在肚子上
  const g = (dx, dy) => headP(girl, dx, dy), m = (dx, dy) => headP(mom, dx, dy), gp = girl.grp.position, mp = mom.grp.position;
  const nm = (s, p, y, sz = 60) => { const [x, Y] = proj(V(p.x, y, p.z)); text(s, x, Y, sz, '#ffe23a', [[DK, 14]], KL, 1); };
  if (i === 3) { nm('闺女', gp, 1.0, 76); nm('我', mp, .62, 76); } else { nm('闺女', gp, .62); nm('我', mp, .52); }
  const bp = () => proj(V(gp.x + 1.0, 1.55, gp.z));
  if (i === 0 || i === 5) { const [a, b] = g(-.95, .98), c = proj(wp(girl, V(-1.15, -.12, 1.2))); white('*看导航', a, b, t, i ? st : -.4, 56); white('*看车票', c[0], c[1], t, i ? st + .08 : -.2, 56); const e = bp(); white('*拉行李', e[0] + 10, e[1], t, i ? st + .16 : 0, 52); }
  if (i === 0) pink('*不带脑子跟着', m(0, 1.05)[0], m(0, 1.05)[1], t, .1, 58);
  if (i === 1) { white('*满头大汗～', g(-.9, 1.15)[0], g(0, 1.15)[1], t, st + .05, 62); pink('*不带脑子跟着', m(.3, 1.05)[0], m(0, 1.05)[1], t, st + .1, 58); }
  if (i === 2) { white('*我去！这是哪里？', g(.1, 0)[0], g(0, 1.15)[1], t, st + .25, 64); pink('*一脸迷茫～', m(.2, 0)[0], m(0, 1.02)[1], t, st + .5, 60); }
  if (i === 3) text('*糟糕～走错了！', 540, 400 + 4 * Math.sin(t * 40), 96, '#ffffff', [[DK, 22]], KL, back((t - st - .08) / .25), -.03);
  if (i === 4) text('*妈妈快跑啊！来不及啦！', 540, 430 + 4 * Math.sin(t * 34), 82, '#ffffff', [[DK, 20]], KL, back((t - st - .08) / .25), -.02);
  if (i === 5) { pink('*一脸懵圈', m(.1, 0)[0], m(0, 1.02)[1], t, st + .25, 58); pink('呆呆傻傻', m(0, 0)[0] + 10, proj(V(mp.x, -.38, mp.z))[1], t, st + .6, 62); }
}

// 封面: 标题和两张脸都在正中 1080x810 里 (主页裁成 3:4 或 4:3 都完整)
function coverText(t) {
  sweat(t, girl, 7, 1.3);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineCap = 'round'; const r = rng(11); for (let k = 0; k < 40; k++) { const a = r() * TAU, q = 700 + r() * 240, l = 180 + r() * 300; ctx.lineWidth = 4 + r() * 8; if (Math.sin(a) < -.25) continue; ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * q * .8, 1100 + Math.sin(a) * q); ctx.lineTo(540 + Math.cos(a) * (q + l) * .8, 1100 + Math.sin(a) * (q + l)); ctx.stroke(); } ctx.restore();
  text('当我崽带我出门时', 540, 652, 122, '#ffffff', [['#ffffff', 48], [DK, 30]], KL, 1, 0);
  text('我已经成了被照顾一方', 540, 790, 98, '#ffd91f', [['#ffffff', 44], [DK, 27]], KL, 1, 0);
  for (const [n, c, y] of [['闺女', girl, .62], ['我', mom, .52]]) { const p = c.grp.position, [x, Y] = proj(V(p.x, y, p.z)); text(n, x, Y, 72, '#ffe23a', [[DK, 17]]); }
}
// 无字封面: 不要标题、名字、汗滴、速度线、车次牌; 闺女拉箱子回头对妈妈笑, 妈妈捧奶茶看着她
function cleanPose(t) {
  const u = t - S5; dash(5, u, t, { yaw: .20, headPitch: -.02, roll: .05, eye: [1, 0, 1, 1], eyeS: 1.12, look: [.45, .15], mouth: [.95, .42, .12], earFlat: 0 },
    { yaw: -.16, headPitch: .02, roll: -.05, eye: [1, 0, 1, 1], eyeS: 1.16, look: [-.45, .25], mouth: [.8, .1, .07], earFlat: 0 }, 0);
}
window.renderAt = (t, cover) => {
  const clean = cover && cover.clean; for (const b of boards) b.visible = !clean;
  const i = cutOf(t), u = t - shots[i][0]; phone.visible = bag.visible = bC.visible = true;
  shots[i][2](u, t); dust(i, u); if (clean) { cleanPose(t); for (const p of puffs) p.visible = false; }
  if (cover) { const g = girl.grp.position; cam(g.x + (clean ? 1.6 : 2.6), 1.5, g.z + cover.d, g.x + (clean ? .62 : .66), cover.y, g.z); }
  tea.scale.y = [.96, .84, .74, .7, .62, .55][i]; tea.position.y = .02 + .25 * tea.scale.y;
  for (const [m, x, v, k] of walkers) { m.material.opacity = smooth((girl.grp.position.z - m.position.z - 4) / 4); m.visible = !clean && m.material.opacity > .05; m.position.x = x + v * (t - 7); m.position.y = 1.1 + .06 * Math.abs(Math.sin(t * 7 + k)); m.rotation.z = .05 * Math.sin(t * 7 + k); }
  for (const [b, c] of [[bG, girl], [bM, mom]]) { b.position.set(c.grp.position.x, .008, c.grp.position.z + .05); b.material.opacity = 1; }
  camera.position.copy(CAM.p); camera.up.set(0, 1, 0); camera.lookAt(CAM.l); camera.updateMatrixWorld(true);
  const f = CAM.l; sun.target.position.set(f.x, 0, f.z); sun.position.copy(SUN).multiplyScalar(14).add(sun.target.position); shad.position.set(f.x, .004, f.z); scene.updateMatrixWorld(true);
  const cd = CAM.p.distanceTo(f); FU.uFade.value.set(cd + 1.5, cd + 7);
  // 镜面
  mcam.position.set(CAM.p.x, -CAM.p.y, CAM.p.z); mcam.up.set(0, -1, 0); mcam.lookAt(f.x, -f.y, f.z); mcam.updateMatrixWorld(true); mcam.projectionMatrix.copy(camera.projectionMatrix);
  FU.uMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
  for (const q of sideFG) q[0].visible = false; BG.visible = FG.visible = true; floor.visible = shad.visible = bG.visible = bM.visible = false; const cv = bC.visible; bC.visible = false; renderer.setRenderTarget(RT); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#9fb4dc', 1); renderer.clear(); renderer.render(scene, mcam); renderer.setRenderTarget(null);
  floor.visible = shad.visible = bG.visible = bM.visible = true; bC.visible = cv;
  // 背景 (虚化) → 前景
  FG.visible = false; FU.uFg.value = 0; renderer.setClearColor('#9fb4dc', 1); renderer.render(scene, camera);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = `blur(${i === 3 ? 6 : 2.2}px)`; ctx.drawImage(renderer.domElement, -14, -24, W + 28, H + 48); ctx.filter = 'none';
  for (const [g, z, ms] of sideFG) { const a = 1 - smooth((CAM.p.z - z - cd - 1) / 5); g.visible = a > .02 && z < CAM.p.z - 1.5; for (const m of ms) m.opacity = a; }
  BG.visible = false; FG.visible = true; FU.uFg.value = 1; renderer.setClearColor(0, 0); renderer.render(scene, camera); ctx.drawImage(renderer.domElement, 0, 0, W, H);
  // 轻柔窗光
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 200, W, 1500); g.addColorStop(0, 'rgba(255,246,220,.5)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,50,130,.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (clean) ; else if (cover) coverText(t); else overlay(t, i, u);
  return out.toDataURL('image/jpeg', .95);
};
window.READY = true;
