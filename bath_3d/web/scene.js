// 《假如小猫以为你洗澡是溺水了，会发生什么？》 3D 版 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
// 主题: 猫不懂“洗澡”, 只看见你泡进了它最怕的水里 —— 它怕水, 但更怕你不见了. (分镜见 ../SHOTLIST.md)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, heartTex, makeSparkles } from './lib.js';
import { makeGirl } from './girl.js';
import { makeCatFor } from './pets.js';

const W = 1080, H = 1920;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '猫');

// ------------------------------------------------------------------ 时间线
// [时长, 名字, 分钟起, 分钟止, 字幕, 英文, 你的状态, 猫的状态, 红标签]
const SCENES = [
  [4.5, 'title', 0, 0, '', '', '', '', ''],
  [6.0, 'm1', 0, 1, '第1分钟：浴室里传来水声\n猫的耳朵先转了过去', 'Minute 1: Water sounds from the bathroom. Its ears turn first.', '哼歌泡澡', '门外偷听', '警报：可疑水声'],
  [6.0, 'm3', 1, 3, '第3分钟：它推门进来\n看见你泡在它最怕的水里', 'Minute 3: It pushes the door open. You are sitting in its worst fear.', '闭眼放松', '蹲浴缸边', '警报：主人泡水里'],
  [6.0, 'm5', 3, 5, '第5分钟：你沉下去冲头发\n猫：人呢？！', 'Minute 5: You dip under to rinse your hair. The cat: "Where did she go?!"', '沉下去冲头', '当场炸毛', '警报：主人消失！'],
  [6.0, 'm8', 5, 8, '第8分钟：你又沉下去了\n它把最爱的小鱼丢给你', 'Minute 8: You go under again. It throws you its favorite fish toy.', '水下哼歌', '丢救生圈', '警报：拉响！！'],
  [7.5, 'climax', 8, 10, '第10分钟：它那么怕水\n还是跳下来救你了', 'Minute 10: It is terrified of water, and it jumped in anyway.', '刚冲完头', '跳水救人', '最高警报：跳！'],
  [7.5, 'why', 0, 0, '猫不懂什么是溺水\n只知道你泡在它最怕的东西里', 'Cats don\'t know what drowning is. They just see you in the thing they fear most.', '', '', ''],
  [7.0, 'back', 0, 0, '以后洗澡给它留条门缝\n让它知道你一直都在', 'Next time, leave the door open a crack so it knows you\'re still there.', '给猫擦干', '守在门口', '警报解除'],
  [4.5, 'end', 0, 0, '', '', '', '', ''],
];
const STARTS = []; { let a = 0; for (const s of SCENES) { STARTS.push(a); a += s[0]; } }
const IDX = Object.fromEntries(SCENES.map((s, i) => [s[1], i]));
const DANMAKU = ['笑死我了', '怕水还跳，真爱了', '猫：我来救你！', '主人：？？？', '湿猫一只', '救驾来迟', '哈哈哈哈哈', '它好勇',
  '感动又好笑', '这就是爱吧', '我家猫也守门', '+1', '小鱼救生圈笑死', '浴室门口常驻猫', '谁懂啊', '猫：我尽力了'];
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#ff3d6e', GOLD = '#f0a020', TEAL = '#2b9bb5';

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 0.5; c.far = 40; }
const aimSun = (x, z, dir = [4, 9, 6]) => { sun.target.position.set(x, 0, z); sun.position.set(x + dir[0], dir[1], z + dir[2]); };
const bathLight = new THREE.PointLight('#fff1d6', 0, 9); scene.add(bathLight);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 布景: 前面是客厅过道, 后墙上一扇浴室门, 门后是浴室
const DS = THREE.DoubleSide;
const room = new THREE.Group(); scene.add(room);        // 客厅
const bath = new THREE.Group(); scene.add(bath);        // 浴室
const frontWall = new THREE.Group(); scene.add(frontWall); // 两边共用的那面墙 + 门 (在浴室里拍时藏起来 = 第四面墙)
let glassMat; const curtains = [];
const DX = -1.0, DW = 1.4, DH = 3.4, WALL_Z = -3.4, GAP = 0.13;   // 门: 中心 x / 宽 / 高 / 门缝
const TX = -1.0, TZ = -7.6, WL = 0.8, RIM = 0.92;                  // 浴缸中心 / 水面 / 台面高度
const BX0 = -4.4, BX1 = 2.6, BZ1 = -8.9;                          // 浴室墙
const doorPiv = new THREE.Group();
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 3);
  const floor = mesh(new THREE.PlaneGeometry(16, 12), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 2.6; room.add(floor);
  // 前墙 (三块拼出门洞), 两面都能看见
  const wallM = std('#f2a7c3', { side: DS });
  const L0 = -8, R0 = 8, dl = DX - DW / 2, dr = DX + DW / 2;
  const wl = mesh(new THREE.PlaneGeometry(dl - L0, 9), wallM, false, true); wl.position.set((L0 + dl) / 2, 4.5, WALL_Z); frontWall.add(wl);
  const wr = mesh(new THREE.PlaneGeometry(R0 - dr, 9), wallM, false, true); wr.position.set((dr + R0) / 2, 4.5, WALL_Z); frontWall.add(wr);
  const wt = mesh(new THREE.PlaneGeometry(DW, 9 - DH), wallM, false, true); wt.position.set(DX, DH + (9 - DH) / 2, WALL_Z); frontWall.add(wt);
  const leftW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-4.6, 4.5, 2.6); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(12, 9), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(4.2, 4.5, 2.6); room.add(rightW);
  // 门框 + 门 (薄荷绿, 金色把手, 浴室小牌子)
  for (const [w, h, x, y] of [[DW + 0.3, 0.16, DX, DH + 0.08], [0.15, DH, dl - 0.075, DH / 2], [0.15, DH, dr + 0.075, DH / 2]]) {
    const f = box(w, h, 0.24, '#ffffff', 0.03); f.position.set(x, y, WALL_Z); frontWall.add(f);
  }
  doorPiv.position.set(dl, 0, WALL_Z); frontWall.add(doorPiv);
  const panel = box(DW - 0.04, DH - GAP - 0.02, 0.09, '#8fd8c0', 0.03); panel.position.set(DW / 2, GAP + (DH - GAP) / 2, 0); doorPiv.add(panel);
  for (const y of [1.0, 2.45]) for (const z of [0.05, -0.05]) { const inset = box(DW - 0.5, 0.9, 0.04, '#aee6d2', 0.02); inset.position.set(DW / 2, y, z); doorPiv.add(inset); }
  for (const z of [0.1, -0.1]) { const knob = mesh(new THREE.SphereGeometry(0.07, 12, 10), std('#ffd76a', { metalness: 0.4, roughness: 0.35 })); knob.position.set(DW - 0.2, 1.55, z); doorPiv.add(knob); }
  const sign = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, w, h, 30); g.fill();
    g.fillStyle = '#7fc6ef'; g.beginPath(); g.roundRect(46, 70, 164, 46, 18); g.fill();          // 小浴缸
    g.fillStyle = '#ffffff'; for (const [x, y, r] of [[80, 66, 16], [110, 58, 20], [145, 64, 16], [175, 60, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.strokeStyle = '#7fc6ef'; g.lineWidth = 5; for (const [x, y, r] of [[80, 66, 16], [110, 58, 20], [145, 64, 16], [175, 60, 13]]) { g.beginPath(); g.arc(x, y, r, Math.PI, 2 * Math.PI); g.stroke(); }
    g.fillStyle = '#ff8fab'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('BATH', 128, 146);
    g.fillStyle = '#7fc6ef'; for (const x of [70, 186]) g.fillRect(x - 5, 116, 10, 16);
  });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39), std('#ffffff', { map: sign })); sg.position.set(DW / 2, 2.55, 0.1); doorPiv.add(sg);
  // 门口地垫 (猫的“岗位”)
  const mat = box(1.3, 0.03, 0.75, '#ffd36e', 0.01); mat.position.set(DX, 0.015, WALL_Z + 0.65); room.add(mat);
  for (let i = 0; i < 4; i++) { const st_ = box(1.3, 0.035, 0.08, '#ff9fbd', 0.01); st_.position.set(DX, 0.016, WALL_Z + 0.38 + i * 0.18); room.add(st_); }
  // 窗 + 马卡龙小城
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  glassMat = new THREE.MeshBasicMaterial({ map: skyline });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), glassMat); glass.position.set(1.9, 3.2, WALL_Z + 0.02); frontWall.add(glass);
  for (const [w, h, x, y] of [[2.7, 0.16, 1.9, 4.2], [2.7, 0.16, 1.9, 2.2], [0.16, 2.1, 0.6, 3.2], [0.16, 2.1, 3.2, 3.2], [0.1, 1.9, 1.9, 3.2]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, WALL_Z + 0.07); frontWall.add(f);
  }
  for (const x of [0.4, 3.4]) {   // 会飘的窗帘
    const piv = new THREE.Group(); piv.position.set(x, 4.45, WALL_Z + 0.2); room.add(piv);
    const c = box(0.5, 2.7, 0.1, '#ffd36e', 0.04); c.position.y = -1.35; piv.add(c); curtains.push(piv);
  }
  const rug = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.03, 48), std('#f7c1d3'), false, true); rug.position.set(0.6, 0.015, 1.2); room.add(rug);
  // 左墙: 照片 + 一盆植物
  const photo = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fd4f0'; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#fde0e9'; g.fillRect(60, 96, 70, 60); g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(160, 80, 26, 0, 7); g.fill();
  });
  for (const [z, y] of [[-1.6, 2.9], [-0.4, 3.3]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), std('#ffffff', { map: photo })); p.rotation.y = Math.PI / 2; p.position.set(-4.58, y, z); room.add(p); }
  const pot = box(0.6, 0.6, 0.6, '#ffffff', 0.08); pot.position.set(-3.6, 0.3, -2.6); room.add(pot);
  for (let i = 0; i < 5; i++) { const lf = box(0.22, 0.7, 0.08, '#6cc48e', 0.04); lf.position.set(-3.6 + Math.sin(i * 1.3) * 0.15, 0.9, -2.6 + Math.cos(i * 1.3) * 0.15); lf.rotation.set(Math.cos(i * 1.3) * 0.5, i, Math.sin(i * 1.3) * 0.5); room.add(lf); }
}
// 浴室: 瓷砖墙 + 内嵌式浴缸 (宽台面给猫蹲) + 泡泡 + 小黄鸭
const foams = [], water = {};
{
  const tile = (base, line, n) => { const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.fillRect(i * w / n + 8, j * h / n + 8, 10, 4);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const wallT = tile('#a8e2d8', '#ffffff', 4); wallT.repeat.set(4, 4);
  const floorT = tile('#ffffff', '#ffc9da', 4); floorT.repeat.set(4, 3);
  const bf = mesh(new THREE.PlaneGeometry(BX1 - BX0, WALL_Z - BZ1), std('#ffffff', { map: floorT }), false, true); bf.rotation.x = -Math.PI / 2; bf.position.set((BX0 + BX1) / 2, 0.003, (WALL_Z + BZ1) / 2); bath.add(bf);
  const wm = std('#ffffff', { map: wallT, side: DS });
  const bw = mesh(new THREE.PlaneGeometry(BX1 - BX0, 9), wm, false, true); bw.position.set((BX0 + BX1) / 2, 4.5, BZ1); bath.add(bw);
  for (const x of [BX0, BX1]) { const s_ = mesh(new THREE.PlaneGeometry(WALL_Z - BZ1, 9), wm, false, true); s_.rotation.y = Math.PI / 2; s_.position.set(x, 4.5, (WALL_Z + BZ1) / 2); bath.add(s_); }
  // 墙腰线 (粉色)
  const band = box(BX1 - BX0, 0.16, 0.06, '#ff9fbd', 0.02); band.position.set((BX0 + BX1) / 2, 2.3, BZ1 + 0.03); bath.add(band);
  // 内嵌浴缸: 台面 (粉色瓷砖) 四条 + 缸内白色内壁
  const tubT = tile('#ffc2d6', '#ffffff', 3); tubT.repeat.set(2, 1);
  const tm = std('#ffffff', { map: tubT });
  const ix0 = TX - 1.5, ix1 = TX + 1.5, iz0 = TZ - 0.8, iz1 = TZ + 0.8;     // 缸内
  const ox0 = TX - 1.9, ox1 = TX + 1.9, oz0 = BZ1, oz1 = TZ + 2.3;           // 台面外沿
  for (const [x0, x1, z0, z1] of [[ox0, ox1, oz0, iz0], [ox0, ox1, iz1, oz1], [ox0, ix0, iz0, iz1], [ix1, ox1, iz0, iz1]]) {
    const b = box(x1 - x0, RIM, z1 - z0, tm, 0.03); b.position.set((x0 + x1) / 2, RIM / 2, (z0 + z1) / 2); bath.add(b);
  }
  const rimTop = box(ox1 - ox0 + 0.04, 0.05, 0.1, '#ffffff', 0.02); rimTop.position.set(TX, RIM, oz1); bath.add(rimTop);
  // 水面: 浅蓝 + 泡沫纹理
  const wtex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#9fdcf5'; g.fillRect(0, 0, w, h); const r = rng(4);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 22, 0, 7); g.fill(); }
  });
  water.mesh = mesh(new THREE.PlaneGeometry(ix1 - ix0, iz1 - iz0), std('#ffffff', { map: wtex, roughness: 0.25, emissive: new THREE.Color('#5fb8e0'), emissiveIntensity: 0.12 }), false, true);
  water.mesh.rotation.x = -Math.PI / 2; water.mesh.position.set(TX, WL, TZ); bath.add(water.mesh);
  water.tex = wtex;
  // 泡沫团 (一团团白色小球, 会轻轻起伏)
  const r = rng(12), fm = std('#ffffff', { roughness: 0.4, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.18 }), fm2 = std('#ffe3ee', { roughness: 0.4 }), fm3 = std('#e2f4ff', { roughness: 0.4 });
  for (let i = 0; i < 46; i++) {
    const s = 0.1 + r() * 0.16, m = mesh(new THREE.SphereGeometry(s, 12, 8), [fm, fm, fm2, fm3][i % 4]);
    let x = ix0 + 0.15 + r() * 2.7, z = iz0 + 0.12 + r() * 1.36;
    m.position.set(x, WL + s * 0.3, z); m.userData = { y: WL + s * 0.3, ph: r() * 7, s }; bath.add(m); foams.push(m);
  }
  // 浴室墙上的东西: 毛巾架 + 毛巾, 花洒, 小镜子
  const rail = box(1.4, 0.06, 0.08, '#ffd76a', 0.02); rail.position.set(1.9, 2.6, BZ1 + 0.1); bath.add(rail);
  const towelM = std('#ff9fbd'); const tw = box(0.7, 1.0, 0.08, towelM, 0.03); tw.position.set(1.9, 2.1, BZ1 + 0.14); bath.add(tw);
  const tw2 = box(0.7, 0.12, 0.09, '#ffffff', 0.02); tw2.position.set(1.9, 1.75, BZ1 + 0.15); bath.add(tw2);
  const pipe = box(0.08, 1.6, 0.08, '#d8dbe6', 0.03); pipe.position.set(TX + 1.2, 2.2, BZ1 + 0.1); bath.add(pipe);
  const head_ = mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 20), std('#d8dbe6', { metalness: 0.3, roughness: 0.3 })); head_.position.set(TX + 1.2, 3.05, BZ1 + 0.25); head_.rotation.x = 0.9; bath.add(head_);
  const mir = mesh(new THREE.CircleGeometry(0.55, 32), std('#d9f2ff', { roughness: 0.1, emissive: new THREE.Color('#bfe8ff'), emissiveIntensity: 0.3 })); mir.position.set(-3.1, 3.2, BZ1 + 0.02); bath.add(mir);
  const mirF = mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 32), std('#ffd76a')); mirF.position.set(-3.1, 3.2, BZ1 + 0.04); bath.add(mirF);
  const bm = box(1.6, 0.03, 0.8, '#bfe3ff', 0.01); bm.position.set(TX + 0.4, 0.016, TZ + 3.0); bath.add(bm);   // 浴室地垫
}
// 小黄鸭
const duck = new THREE.Group(); bath.add(duck);
{ const y = std('#ffd84a'); const b = box(0.38, 0.24, 0.3, y, 0.1); b.position.y = 0.1; duck.add(b);
  const h = box(0.22, 0.22, 0.22, y, 0.08); h.position.set(0.12, 0.32, 0); duck.add(h);
  const bk = box(0.12, 0.05, 0.1, '#ff9a3c', 0.02); bk.position.set(0.26, 0.29, 0); duck.add(bk);
  for (const z of [-0.08, 0.08]) { const e = box(0.03, 0.04, 0.03, '#2b1820', 0.01); e.position.set(0.2, 0.37, z); duck.add(e); }
  const tl = box(0.1, 0.1, 0.16, y, 0.04); tl.position.set(-0.2, 0.22, 0); tl.rotation.z = 0.5; duck.add(tl); }
// 猫的宝贝: 小鱼玩具 (“救生圈”)
const fishToy = new THREE.Group(); scene.add(fishToy);
{ const m = std('#ff8fab'); const b = box(0.42, 0.24, 0.14, m, 0.08); fishToy.add(b);
  const t = mesh(new THREE.ConeGeometry(0.14, 0.2, 4), std('#ffb3cb')); t.rotation.z = Math.PI / 2; t.position.x = -0.28; fishToy.add(t);
  for (const z of [-0.075, 0.075]) { const e = box(0.05, 0.05, 0.02, '#2b1820', 0.01); e.position.set(0.12, 0.04, z); fishToy.add(e); }
  const st_ = box(0.06, 0.2, 0.15, '#ffffff', 0.02); st_.position.x = -0.02; fishToy.add(st_); }
// 门缝里伸进来的小爪子 (浴室里面的反打用)
const paw = new THREE.Group(); scene.add(paw);
{ const p = box(0.24, 0.1, 0.4, '#fde0e9', 0.05); p.position.z = -0.1; paw.add(p);
  for (const x of [-0.07, 0, 0.07]) { const b = box(0.05, 0.03, 0.05, '#f294b5', 0.01); b.position.set(x, 0.055, -0.27); paw.add(b); }
  const pad = box(0.11, 0.03, 0.09, '#f294b5', 0.01); pad.position.set(0, 0.055, -0.16); paw.add(pad); }
// 毛巾“饭团” (擦干的湿猫)
const towelWrap = new THREE.Group();
{ const tt = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb3cb'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32 + 10, w, 10); });
  const tb = box(1.25, 0.98, 1.65, std('#ffffff', { map: tt }), 0.2); tb.position.set(0, 0.5, -0.45); towelWrap.add(tb);
  const fold = box(1.3, 0.25, 0.35, '#ffb3cb', 0.1); fold.position.set(0, 0.88, 0.25); towelWrap.add(fold); }
// 水花 / 甩水的水滴
function makeBits(n, size, colors, seed, vel = [3.6, 2.4, 2.8, 2.4]) {
  const r = rng(seed), arr = [];
  for (let i = 0; i < n; i++) {
    const s = size * (0.6 + r() * 0.8);
    const m = mesh(new THREE.SphereGeometry(s, 8, 6), std(colors[i % colors.length], { roughness: 0.2, emissive: new THREE.Color('#9fdcf5'), emissiveIntensity: 0.25 }), false, false);
    m.userData = { v: [(r() - 0.5) * vel[0], vel[1] + r() * vel[2], (r() - 0.5) * vel[3]], h: 0 };
    scene.add(m); arr.push(m);
  }
  return arr;
}
function burst(arr, t, o, k = 1, floorY = 0) {
  arr.forEach(m => {
    m.visible = t >= 0; if (!m.visible) return;
    const { v } = m.userData, vx = v[0] * k, vy = v[1] * k, vz = v[2] * k;
    const g = 7.0, y = o[1] + vy * t - g / 2 * t * t;
    m.visible = y > floorY;
    m.position.set(o[0] + vx * t, y, o[2] + vz * t);
    m.scale.set(1, 1 + 0.6 * clamp(-(vy - g * t) / 6), 1);
  });
}
const splash = makeBits(46, 0.08, ['#bfe6ff', '#ffffff', '#9fd4f5'], 21, [4.0, 3.0, 3.4, 3.0]);
const flick = makeBits(12, 0.04, ['#bfe6ff', '#ffffff'], 5, [2.2, 1.2, 1.4, 1.6]);
const drips = []; for (let i = 0; i < 10; i++) { const m = mesh(new THREE.SphereGeometry(0.035, 8, 6), std('#bfe6ff', { emissive: new THREE.Color('#9fdcf5'), emissiveIntensity: 0.4 }), false, false); scene.add(m); drips.push(m); }
const ripple = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: DS }));
ripple.rotation.x = -Math.PI / 2; scene.add(ripple);
// 水下冒上来的泡泡 (精灵): 观众看得到泡泡里的音符 = 她没事, 只有猫不知道
const bubTex = canvasTex(128, 128, (g) => {
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke();
  g.fillStyle = 'rgba(190,230,255,0.35)'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(44, 42, 12, 8, -0.6, 0, 7); g.fill();
});
const noteTex = canvasTex(128, 128, (g) => {
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,190,215,0.45)'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
  g.fillStyle = '#e8588a'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 64, 68);
});
const bubbles = []; for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 4 === 0 ? noteTex : bubTex, transparent: true, depthWrite: false })); scene.add(s); bubbles.push(s); }
function gurgle(t, o, n = 18, spread = 0.7, rise = 1.6) {
  if (t < 0) return;
  bubbles.slice(0, n).forEach((s, i) => {
    const u = (t * 0.7 + i / n) % 1;
    s.visible = true; s.position.set(o[0] + Math.sin(i * 2.4) * spread * (0.4 + u * 0.6) + 0.06 * Math.sin(t * 5 + i), o[1] + u * rise, o[2] + Math.cos(i * 1.9) * spread * 0.5);
    s.scale.setScalar((i % 4 === 0 ? 0.3 : 0.12 + 0.1 * ((i * 7) % 3) / 2) * Math.sin(Math.PI * Math.min(1, u * 1.3)) + 0.001);
  });
}
const stage = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const cat = makeCatFor('E'); scene.add(cat.root); const C = cat.raw;   // 主角猫: E 款 (棒球帽 + 天空蓝爱心领巾)
C.bodyPivot.add(towelWrap);
const girl = makeGirl('E'); scene.add(girl.root);                     // 主人: E 款 (长卷发 + 棒球帽 · 爱心大T + 牛仔短裤)
// 泡澡时换的粉色浴帽 (白色波点 + 荷叶边)
const showerCap = new THREE.Group(); girl.headG.add(showerCap); showerCap.position.set(0, 0.78, -0.02);
{ const dots = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffb3cb'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 32 + 16 + (y % 2) * 16, y * 32 + 16, 6, 0, 7); g.fill(); } });
  const crown = box(1.18, 0.52, 1.12, std('#ffffff', { map: dots }), 0.24); crown.position.y = 0.16; showerCap.add(crown);
  const frill = box(1.24, 0.12, 1.18, '#ffffff', 0.05); frill.position.y = -0.1; showerCap.add(frill); }
// 毛巾 (出场时搭在肩上) + 手里的小黄鸭
const shoulderTowel = box(0.42, 0.12, 0.62, '#ff9fbd', 0.04); girl.root.add(shoulderTowel); shoulderTowel.position.set(-0.36, 2.28, 0.0);
const handDuck = duck.clone(); handDuck.scale.setScalar(0.8); girl.arms[1].add(handDuck); handDuck.position.set(0.05, -0.95, 0.15);

const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(90, [14, 8, 10], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(50, [14, 9, 10], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);
const steam = makeSparkles(70, [3.4, 3.2, 2.0], '#ffffff', 2.4, 17, 0.35); steam.position.set(TX, WL, TZ); scene.add(steam);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1) {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 6 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function bubble(s, x, y, size, age, bg = '#ffffff', fg = INK) {   // 对话气泡 (带小尾巴)
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  x = clamp(x, w / 2 + 16, W - w / 2 - 16);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2.4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 18, y + h / 2 - 2); ctx.lineTo(x, y + h / 2 + 26); ctx.lineTo(x + 18, y + h / 2 - 2); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, stroke = '#ffffff') { if (age < 0) return; txt(s, x, y + 5 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3)), col, stroke, 10); }
function rings(x, y, age, col = '#ffffff', n = 3, maxR = 170, speed = 1.4) {   // 声波
  if (age < 0) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((age * speed + i / n) % 1);
    ctx.strokeStyle = col; ctx.globalAlpha = 0.9 * (1 - u); ctx.lineWidth = 10 * (1 - u) + 3;
    ctx.beginPath(); ctx.arc(x, y, 30 + u * maxR, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 30 + u * maxR, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function shockLines(x, y, age, col = '#ffffff') {   // 炸毛时的放射线
  if (age < 0) return;
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 9;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.2, j = (i * 37 + Math.floor(age * 12)) % 3, r0 = 250 + j * 20, r1 = r0 + 70 + 30 * j;
    ctx.globalAlpha = clamp(age / 0.15); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function redAlert(age, gt) {   // 警报: 屏幕边缘红光闪烁
  if (age < 0) return;
  const a = 0.35 * (0.5 + 0.5 * Math.sin(gt * 18));
  const gr = ctx.createRadialGradient(540, 960, 500, 540, 960, 1150); gr.addColorStop(0, 'rgba(255,60,90,0)'); gr.addColorStop(1, `rgba(255,60,90,${a})`);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(p) { v3.set(...p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(sc, lt) {
  const [, name, d0, d1, , , girlS, catS, tag] = sc;
  if (!catS) return;
  const isBack = name === 'back';
  const v = Math.round(lerp(d0, d1, smooth(clamp((lt - 0.3) / 1.6))));
  const vs = isBack ? '♥' : String(v);
  const x = 34, y = 470;
  txt(isBack ? '猫守着你' : '泡澡时间', x, y, 46, '#fff', INK, 8, 'left');
  txt(isBack ? 'S T A Y I N G   C L O S E' : 'B A T H   T I M E', x, y + 36, 20, '#fff', INK, 4, 'left');
  const ns = (name === 'climax' ? 112 : 96) * (0.7 + 0.3 * back(lt / 0.4));
  const hot = name === 'climax' || name === 'm8';
  const col = hot && (lt * 4) % 1 < 0.5 ? '#ffe14a' : '#fff';
  txt(vs, x, y + 110, ns, isBack ? '#ff8fab' : col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(vs).width;
  if (!isBack) txt('分钟', x + w + 10, y + 128, 44, '#fff', INK, 8, 'left');
  [`你: ${girlS}`, `猫: ${catS}`].forEach((l, i) => txt(l, x, y + 186 + i * 42, 32, '#fff', INK, 7, 'left'));
  const lv = { m1: '#f0a020', m3: '#f07a30', m5: '#ec4f5c', m8: '#ff3d6e', climax: '#e0204e', back: MINT }[name];
  ctx.font = `30px ${FONT}`; const tw = Math.max(200, ctx.measureText(tag).width + 50);
  const blink = (name === 'm8' || name === 'climax') && (lt * 3) % 1 < 0.25;
  ctx.fillStyle = blink ? '#ffffff' : lv; ctx.beginPath(); ctx.roundRect(x, y + 276, tw, 48, 24); ctx.fill();
  txt(tag, x + tw / 2, y + 301, 30, blink ? lv : '#fff');
}
function drawCaption(sc, lt) {
  const [, , , , cap, en] = sc; if (!cap) return;
  const lines = cap.split('\n');
  const y0 = 1560 - (lines.length - 1) * 40;
  let fs = 66; ctx.font = `${fs}px ${FONT}`;
  while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > 1000) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  lines.forEach((l, i) => { const u = lt - 0.15 - i * 0.35; if (u > 0) txt(l, 540, y0 + i * 84, Math.max(8, fs * back(u / 0.35)), '#ffe14a', '#6e3a3c', 14); });
  let ew = 28; ctx.font = `${ew}px ${FONT}`; while (ew > 20 && ctx.measureText(en).width > 1020) { ew--; ctx.font = `${ew}px ${FONT}`; }
  if (lt > 0.8) txt(en, 540, y0 + lines.length * 84 - 22, ew, '#fff', INK, 6);
}
function drawDanmaku(gt) {
  const start = STARTS[IDX.climax] + 4.9, end = STARTS[IDX.why] - 0.02;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 0.6), r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 70; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 320 + r() * 160, y = 130 + Math.floor(r() * 7) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 每段场景
let labels = [];
const L = fn => labels.push(fn);
const drop = lt => (1 - bounce(Math.max(0, lt) / 0.7)) * 5;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function wp(obj, off) { obj.updateMatrixWorld(true); return obj.localToWorld(V3(...off)).toArray(); }
function frontCam(obj, off, dist, dy = 0, side = 0) { return { camPos: wp(obj, [off[0] + side, off[1] + dy, off[2] + dist]), camTgt: wp(obj, off) }; }
function localCam(obj, camOff, tgtOff) { return { camPos: wp(obj, camOff), camTgt: wp(obj, tgtOff) }; }
function shotOf(lt, cuts) { let k = 0; while (k < cuts.length && lt >= cuts[k]) k++; return [k, k ? cuts[k - 1] : 0]; }
const openDoor = k => { doorPiv.rotation.y = -1.7 * smooth(k); };
// 片中反复出现的“浴室门口机位”: 低机位, 从猫身后看向浴室门
const DOOR_SHOT = (dx = 0) => ({ camPos: [1.5 + dx, 2.4, 6.6], camTgt: [DX + 0.3, 1.25, WALL_Z], fov: 32 });
// 猫蹲在浴缸台面上 (右前角, 看着她)
const LEDGE = [TX + 0.95, RIM, TZ + 1.3];
const TUBWIDE = { camPos: [-2.6, 4.2, -1.4], camTgt: [-0.5, 1.15, -7.0], fov: 40 };
// 相机挂在猫身上 (按猫的朝向): back 往后, up 往上, side 往右; 看向猫前方 fwd 处
function catCam(back_, up, side, fwd, tUp) {
  const ry = cat.root.rotation.y, f = [Math.sin(ry), Math.cos(ry)], rt = [Math.cos(ry), -Math.sin(ry)], p = cat.root.position;
  return { camPos: [p.x - f[0] * back_ + rt[0] * side, p.y + up, p.z - f[1] * back_ + rt[1] * side], camTgt: [p.x + f[0] * fwd, p.y + tUp, p.z + f[1] * fwd] };
}
const GIRL_TUB = [TX - 0.15, TZ - 0.3];
const faceGirl = (p) => Math.atan2(GIRL_TUB[0] - p[0], GIRL_TUB[1] - p[2]);
// 事件时间 (与 make_audio.py 保持一致)
const EV = {
  tEnter: 2.3, tClose: 3.5,
  m1Water: 0.2, m1Paw: 2.5, m1Meow: 4.4,
  m3Push: 0.3, m3Jump: 1.9, m3Tap: 4.4,
  m5Sink: 1.0, m5Freeze: 2.0, m5Up: 4.4,
  m8Sink: 0.15, m8Siren: 1.8, m8Toss: 4.0, m8Plop: 4.55,
  cxPaw: 0.4, cxLeap: 3.0, cxSplash: 4.6, cxUp: 4.75,
  blink: 3.0,
};
// 她在浴缸里: sink = 0 坐着 (肩膀在水面), 1 = 整个人沉进泡泡里冲头发
let GIRL_Y = -0.1;
function girlInTub(lt, sink = 0, o = {}) {
  girl.root.position.set(GIRL_TUB[0], 0, GIRL_TUB[1]); girl.root.rotation.y = 0.12;
  girl.update(lt, { sit: 1, ...o });
  girl.root.position.y += GIRL_Y - 1.5 * sink;
  girl.root.rotation.x = -0.35 * sink;
  if (girl.hat) girl.hat.visible = false; showerCap.visible = true; shoulderTowel.visible = false; handDuck.visible = false;
}
function wet(k, gt) {   // 湿透的猫: 瘦一圈, 飞机耳, 一直往下滴水
  if (k <= 0) return;
  C.bodyPivot.scale.x *= 1 - 0.14 * k; C.bodyPivot.scale.z *= 1 - 0.06 * k;
  C.headPivot.scale.set(1 - 0.06 * k, 1 - 0.04 * k, 1);
  C.ears.forEach((e, i) => { e.rotation.z += (i ? -1 : 1) * 0.7 * k; e.rotation.x -= 0.3 * k; });
  const base = wp(C.bodyPivot, [0, 0.1, -0.3]);
  drips.forEach((d, i) => {
    const u = (gt * 1.3 + i / drips.length) % 1;
    d.visible = true; d.position.set(base[0] + Math.sin(i * 2.1) * 0.35, base[1] - u * 0.9, base[2] + Math.cos(i * 1.7) * 0.4); d.scale.set(1, 1.5, 1);
  });
}
function puff(k) {   // 炸毛: 身体鼓起来, 尾巴竖直变粗
  if (k <= 0) return;
  C.bodyPivot.scale.multiplyScalar(1 + 0.16 * k);
  C.chains[0].root.scale.set(1 + 0.9 * k, 1, 1 + 0.9 * k);
}

function setup(name, lt, dur, gt) {
  room.visible = true; bath.visible = true; frontWall.visible = true; stage.visible = false;
  cat.root.visible = false; girl.root.visible = false; fishToy.visible = false; paw.visible = false; towelWrap.visible = false; steam.visible = false;
  [...splash, ...flick, ...drips, ...hearts, ...bubbles].forEach(m => m.visible = false); ripple.visible = false;
  cat.root.position.set(0, 0, 0); cat.root.rotation.set(0, 0, 0); cat.root.scale.setScalar(0.75); C.legs.forEach(l => l.rotation.set(0, 0, 0));
  C.headPivot.scale.set(1, 1, 1); C.chains[0].root.scale.set(1, 1, 1);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  if (girl.hat) girl.hat.visible = true; showerCap.visible = false; shoulderTowel.visible = false; handDuck.visible = false;
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3; sun.color.set('#fff0e0'); aimSun(0, 0); bathLight.intensity = 0; bathLight.position.set(TX, 3.4, TZ + 1.2);
  glassMat.color.set('#ffffff'); setSky('#79b6f0', '#cfe6fb'); openDoor(0);
  curtains.forEach((c, i) => { c.rotation.z = 0.06 * Math.sin(gt * 1.3 + i * 2); c.rotation.x = 0.05 * Math.sin(gt * 0.9 + i); });
  // 泡泡起伏 + 小黄鸭漂
  foams.forEach((f, i) => { const u = f.userData; f.position.y = u.y + 0.03 * Math.sin(gt * 1.6 + u.ph); f.scale.setScalar(1 + 0.06 * Math.sin(gt * 2.2 + u.ph)); });
  water.tex.offset.set(0.02 * Math.sin(gt * 0.5), gt * 0.01);
  duck.position.set(TX + 0.8 + 0.15 * Math.sin(gt * 0.6), WL - 0.02 + 0.03 * Math.sin(gt * 2.1), TZ + 0.1 + 0.2 * Math.sin(gt * 0.4)); duck.rotation.set(0.08 * Math.sin(gt * 1.7), 2.4 + 0.3 * Math.sin(gt * 0.5), 0.06 * Math.sin(gt * 2.3));
  let r = { camPos: [0, 2.4, 11.5], camTgt: [0, 1.3, 0], fov: 30, st: 0, shake: 0, calm: false, zoom: 0 };
  const set = o => Object.assign(r, o);
  const inside = () => { frontWall.visible = false; room.visible = false; aimSun(TX, TZ + 1, [3, 9, 5]); bathLight.intensity = 6; steam.visible = true; hemi.intensity = 1.7; };
  switch (name) {
    case 'title': {
      // 0 门口机位母版: 摇臂从高处降到猫的视线高度. 她搭着毛巾、拿着小黄鸭挥手, 进浴室, 门关上; 猫落在前景盯着门
      openDoor(1 - (lt - EV.tClose) / 0.5); bathLight.intensity = 4;
      const ex = clamp((lt - EV.tEnter) / 1.0);
      girl.root.position.set(DX + 0.1, 0, lerp(-1.9, WALL_Z - 1.4, smooth(ex))); girl.root.rotation.y = lt > EV.tEnter - 0.3 ? Math.PI : 0.15;
      girl.update(lt, { wave: lt < EV.tEnter - 0.3, walk: ex > 0 && ex < 1, headYaw: 0 });
      shoulderTowel.visible = true; handDuck.visible = true;
      cat.root.position.set(0.4, 0, 0.3); cat.root.rotation.y = Math.PI + 0.45;
      cat.update(gt, { dropY: drop(lt - 0.2), yaw: 0.15 * Math.sin(lt * 1.2), tilt: lt > EV.tClose ? 0.25 : 0, look: 0 });
      const k = smooth(lt / 4.5);
      set({ camPos: [lerp(1.8, 1.5, k), lerp(4.6, 2.4, k), lerp(7.4, 6.6, k)], camTgt: [DX + 0.3, lerp(2.0, 1.25, k), WALL_Z], fov: 32, calm: true });
      L(() => { const [x, y] = proj(girl.headG, [0, 1.25, 0]); bubble('我去洗澡啦～', x, y - 30, 40, lt - 0.9); });
      break;
    }
    case 'm1': {
      // 1A 猫 3/4 近景 (锁机位): 先听见哗啦啦的水声, 耳朵一点点转向浴室 (先声后画)
      // 1B 浴室里面的反打, 贴地机位: 门缝底下伸进来一只粉色小爪子
      // 1C 门口机位 (母版构图): 猫歪着头坐在门口 “喵？”
      const [k, st] = shotOf(lt, [2.2, 4.0]);
      const heard = smooth((lt - EV.m1Water - 0.4) / 0.9);
      if (k === 0) {
        cat.root.position.set(0.4, 0, 0.3); cat.root.rotation.y = 0.35;
        cat.update(gt, { yaw: lerp(0.1, -0.9, heard), pitch: 0.05, look: lerp(0.2, -1, heard), mouth: 'w' });
        C.ears.forEach((e, i) => { e.rotation.y += (i ? -0.3 : -0.9) * heard; e.rotation.x -= 0.25 * heard; });
        set({ st, ...localCam(C.headPivot, [-4.2, 1.6, 4.0], [-0.2, 0.8, 0.2]), fov: 28, calm: true });
        L(() => { rings(60, 330, lt - EV.m1Water, '#bfe6ff'); pop('哗啦啦……', 330, 300, 64, SKY, lt - EV.m1Water - 0.1); });
        L(() => pill('门还没开，耳朵先听见了', 540, 1290, 40, SKY, '#fff', lt - 1.2));
      } else if (k === 1) {
        inside(); frontWall.visible = true; openDoor(0); steam.visible = false;
        paw.visible = true;
        const pin = smooth((lt - EV.m1Paw) / 0.35) - smooth((lt - 3.7) / 0.3);
        paw.scale.setScalar(1.3); paw.position.set(DX + 0.05 + 0.18 * Math.sin((lt - EV.m1Paw) * 5) * pin, 0.05, WALL_Z + 0.25 - 0.55 * pin); paw.rotation.y = 0.25 * Math.sin((lt - EV.m1Paw) * 5);
        set({ st, camPos: [DX + 0.35, 0.36, WALL_Z - 1.9], camTgt: [DX, 0.3, WALL_Z], fov: 40, calm: true });
        L(() => pill('门缝里伸进来一只小爪子', 540, 1290, 40, PINK, '#fff', lt - 2.6));
        L(() => { const [x, y] = proj(paw, [0, 0.1, 0]); pop('摸摸', x + 150, y - 160, 54, PINK, lt - 2.9); });
      } else {
        cat.root.position.set(DX + 0.2, 0, WALL_Z + 0.95); cat.root.rotation.y = Math.PI + 0.1;
        cat.update(gt, { yaw: 0.25 * Math.sin(lt * 1.5), tilt: 0.35 * smooth((lt - 4.2) / 0.4), pitch: -0.15, mouth: lt > EV.m1Meow && lt < EV.m1Meow + 0.6 ? 'o' : 'w' });
        bathLight.intensity = 4; steam.visible = true; steam.position.set(DX, 0, WALL_Z + 0.1);
        set({ st, ...DOOR_SHOT(0) });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.7, 0]); bubble('喵？', x, y - 20, 52, lt - EV.m1Meow); });
        L(() => pill('关着的门 = 猫最大的疑问', 540, 1290, 40, LAV, '#fff', lt - 4.6));
      }
      break;
    }
    case 'm3': {
      // 3A 浴室内对着门: 门被一颗猫头慢慢顶开   3B 浴缸全景: 她闭眼哼歌; 猫跳上浴缸台面盯着她
      // 3C 爪子特写: 伸爪碰一下水 —— “咦！” 疯狂甩爪 (伏笔: 它最怕水)
      inside();
      const [k, st] = shotOf(lt, [1.8, 3.8]);
      girlInTub(lt, 0, { mood: 'soft', headTilt: 0.15 * Math.sin(lt * 2), headPitch: -0.1 });
      if (k === 0) {
        frontWall.visible = true; openDoor(0.75 * smooth((lt - EV.m3Push) / 1.0));
        const ck = smooth((lt - 0.7) / 1.1);
        cat.root.position.set(DX + 0.2, 0, lerp(WALL_Z + 0.9, WALL_Z - 0.7, ck)); cat.root.rotation.y = Math.PI;
        cat.update(gt, { walk: ck > 0 && ck < 1 ? 0.9 : 0, yaw: -0.2, pitch: 0.1, look: -0.5 });
        set({ st, camPos: [DX + 0.4, 2.1, WALL_Z - 4.0], camTgt: [DX + 0.25, 1.1, WALL_Z], fov: 52 });
        L(() => pill('它自己推门进来了', 540, 1290, 40, PINK, '#fff', lt - 0.5));
      } else {
        const jk = clamp((lt - EV.m3Jump) / 0.45);
        const from = [TX + 1.6, 0, TZ + 3.0];
        cat.root.position.set(lerp(from[0], LEDGE[0], smooth(jk)), lerp(0, RIM, jk) + 0.9 * Math.sin(Math.PI * jk), lerp(from[2], LEDGE[2], smooth(jk)));
        cat.root.rotation.y = faceGirl(LEDGE);
        const tap = lt - EV.m3Tap, shake = tap > 0.2 && tap < 1.3;
        cat.update(gt, { yaw: k === 1 ? 0.15 * Math.sin(lt) : 0.1, pitch: k === 2 ? 0.35 : 0.15, tilt: 0.15 * Math.sin(lt * 1.3), look: 0, lookY: k === 2 ? 1 : 0.4,
          eyes: shake ? 'dot' : 'normal', mouth: shake ? 'o' : 'w', ears: shake ? 0.5 : 0 });
        if (k === 2) {
          const reach = smooth((lt - 3.9) / 0.5) * (tap < 0.2 ? 1 : 0.4);
          cat.root.rotation.x = 0.22 * reach;
          C.legs[0].rotation.x = -1.3 * reach + (shake ? 0.6 * Math.sin(tap * 45) : 0);
          C.legs[0].rotation.z = shake ? 0.4 * Math.sin(tap * 38) : 0;
          if (shake) burst(flick, tap - 0.2, wp(C.legs[0], [0, -0.4, 0.05]), 1);
        }
        if (k === 1) {
          set({ st, ...TUBWIDE });
          L(() => { const [x, y] = proj(girl.headG, [0, 1.6, 0]); pop('♪ 啦啦啦～', x - 60, y - 20, 50, PINK, lt - 1.9); });
          L(() => pill('你泡在它最怕的水里', 540, 1290, 40, SKY, '#fff', lt - 2.4));
        } else {
          set({ st, camPos: [0.4, 1.75, -8.55], camTgt: [0.0, 1.35, -6.5], fov: 50 });
          L(() => { const [x, y] = proj(C.headPivot, [0, 1.6, 0]); pop('咦！！', x, y, 92, SKY, tap - 0.2); });
          L(() => pill('猫天生不爱湿爪子', 540, 1290, 40, SKY, '#fff', lt - 4.8));
        }
      }
      break;
    }
    case 'm5': {
      // 5A 过猫肩的双人镜头: “冲一下头发～” 往后一仰, 沉进泡泡里
      // 5B 急推猫脸特写 + 音乐急停: 瞳孔变成小点, 飞机耳, 全身炸毛 “人呢？！”
      // 5C 浴缸全景: 她冒出来 “噗哈～”, 猫瘫在台面上 “呼……”
      inside();
      const [k, st] = shotOf(lt, [2.0, 4.2]);
      const sink = smooth((lt - EV.m5Sink) / 0.5) * (1 - smooth((lt - EV.m5Up) / 0.35));
      girlInTub(lt, sink, { mood: lt > EV.m5Up ? 'normal' : 'soft', headPitch: -0.2 });
      if (lt > EV.m5Sink + 0.4 && lt < EV.m5Up) gurgle(lt - EV.m5Sink, [GIRL_TUB[0], WL, GIRL_TUB[1] + 0.3], 14);
      cat.root.position.set(...LEDGE); cat.root.rotation.y = faceGirl(LEDGE);
      const fz = lt > EV.m5Freeze && lt < EV.m5Up + 0.3;
      const relief = smooth((lt - EV.m5Up - 0.4) / 0.5);
      cat.update(gt, { yaw: fz ? 0 : 0.1 * Math.sin(lt), pitch: 0.15, look: 0, lookY: 0.5, eyes: fz ? 'dot' : relief > 0.5 ? 'half' : 'normal', mouth: fz ? 'o' : 'w', ears: fz ? 1 : 0 });
      if (fz) { puff(smooth((lt - EV.m5Freeze) / 0.15)); cat.root.position.x += 0.02 * Math.sin(gt * 70); }
      if (relief > 0) { C.bodyPivot.position.y -= 0.2 * relief; C.legs.forEach(l => { l.rotation.x = -1.3 * relief; }); }
      if (k === 0) {
        set({ st, ...catCam(2.4, 3.2, -1.3, 2.4, 0.2), fov: 40 });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.5, 0]); bubble('冲一下头发～', x, y - 20, 42, lt - 0.2); });
        L(() => { const [x, y] = projW([GIRL_TUB[0], WL + 0.6, GIRL_TUB[1]]); pop('咕噜咕噜…', x, y - 80, 52, SKY, lt - EV.m5Sink - 0.5); });
      } else if (k === 1) {
        set({ st, ...frontCam(C.headPivot, [0, 0.2, 0.5], 2.4, 0.15, 0), fov: 50, calm: true, zoom: 0.16 * back((lt - 2.0) / 0.25) });
        L(() => shockLines(540, 900, lt - 2.15, '#ffffff'));
        L(() => pop('人呢？！', 540, 520, 120, RED, lt - 2.2));
        L(() => pill('瞪眼 · 飞机耳 · 全身炸毛', 540, 1290, 40, RED, '#fff', lt - 2.7));
      } else {
        set({ st, ...TUBWIDE });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.5, 0]); bubble('噗哈～', x, y - 20, 46, lt - EV.m5Up - 0.1); });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.5, 0]); pop('呼……', x + 40, y, 70, LAV, lt - EV.m5Up - 0.5); });
        L(() => pill('吓死猫了', 540, 1290, 42, LAV, '#fff', lt - 4.9));
      }
      break;
    }
    case 'm8': {
      // 8A 俯拍: 她又沉下去, 水面只剩泡泡和小黄鸭 (泡泡里冒音符: 观众知道她没事)
      // 8B 猫正面中景 + 轻微震屏 + 红光: 拉响警报 “喵嗷——！！！”
      // 8C 侧面中景: 叼着最爱的小鱼丢进水里 “给你救生圈！”
      inside();
      const [k, st] = shotOf(lt, [1.6, 3.6]);
      girlInTub(lt, smooth((lt - EV.m8Sink) / 0.4), { headPitch: -0.2 });
      if (lt > EV.m8Sink + 0.3) gurgle(lt - EV.m8Sink, [GIRL_TUB[0], WL, GIRL_TUB[1] + 0.3], 18);
      cat.root.position.set(...LEDGE); cat.root.rotation.y = faceGirl(LEDGE);
      const siren = lt > EV.m8Siren && lt < 3.4;
      cat.update(gt, { yaw: siren ? 0.1 * Math.sin(lt * 20) : 0.1, pitch: siren ? -0.35 : 0.2, look: 0, lookY: siren ? -0.4 : 0.6, eyes: siren ? 'dot' : 'normal', mouth: siren || (lt > EV.m8Toss - 0.6 && lt < EV.m8Toss) ? 'o' : 'w', ears: siren ? 0.7 : 0.2 });
      if (siren) puff(0.6);
      // 小鱼: 先叼在嘴里, 再甩出去, 落水后漂着
      const mouth = wp(C.headPivot, [0, 0.12, 0.72]);
      const target = [GIRL_TUB[0] + 0.45, WL + 0.05, GIRL_TUB[1] + 0.35];
      if (lt > 2.6) {
        fishToy.visible = true; fishToy.scale.setScalar(0.75);
        if (lt < EV.m8Toss) { fishToy.position.set(...mouth); fishToy.rotation.set(0, cat.root.rotation.y + Math.PI / 2, 0.2 * Math.sin(lt * 9)); }
        else if (lt < EV.m8Plop) { const u = (lt - EV.m8Toss) / (EV.m8Plop - EV.m8Toss); fishToy.position.set(lerp(mouth[0], target[0], u), lerp(mouth[1], target[1], u) + 0.8 * Math.sin(Math.PI * u), lerp(mouth[2], target[2], u)); fishToy.rotation.set(u * 6, 0.5, u * 3); }
        else { fishToy.position.set(target[0] + 0.05 * Math.sin(lt * 1.3), WL + 0.06 + 0.04 * Math.sin(lt * 3), target[2]); fishToy.rotation.set(0.1 * Math.sin(lt * 2.4), 0.5 + 0.2 * Math.sin(lt), 0.08 * Math.sin(lt * 2)); }
        if (lt > EV.m8Plop) { burst(flick, (lt - EV.m8Plop), [target[0], WL, target[2]], 1.2, WL - 0.05); const u = clamp((lt - EV.m8Plop) / 0.9); ripple.visible = u < 1; ripple.position.set(target[0], WL + 0.03, target[2]); ripple.scale.setScalar(0.2 + u * 0.7); ripple.material.opacity = 1 - u; }
      }
      if (lt > EV.m8Toss - 0.7) { cat.root.rotation.x = lt < EV.m8Toss ? 0.1 : -0.25 * Math.exp(-(lt - EV.m8Toss) * 4); }
      if (k === 0) {
        set({ st, camPos: [TX + 0.3, 7.6, TZ + 2.2], camTgt: [TX + 0.1, WL, TZ + 0.1], fov: 34, calm: true });
        L(() => pill('她又沉下去了……', 540, 1290, 42, SKY, '#fff', lt - 0.3));
        L(() => pill('（其实只是在冲头发）', 540, 1390, 32, 'rgba(66,38,63,0.6)', '#fff', lt - 0.8));
      } else if (k === 1) {
        set({ st, ...frontCam(C.headPivot, [0, 0.1, 0.5], 2.4, 0.2, -0.3), fov: 50, shake: 0.004 });
        L(() => redAlert(lt - EV.m8Siren, gt));
        L(() => { const [x, y] = proj(C.headPivot, [0, 0.5, 0.6]); rings(x, y, lt - EV.m8Siren, '#ff6f8e', 3, 300, 2.4); });
        L(() => pop('喵嗷——！！！', 540, 470, 104, RED, lt - EV.m8Siren - 0.05));
        L(() => pill('拉响警报', 540, 1290, 42, RED, '#fff', lt - 2.2));
      } else {
        set({ st, camPos: [-3.8, 3.5, -2.7], camTgt: [-0.6, 1.1, -7.0], fov: 40 });
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.6, 0]); bubble('给你救生圈！', x, y - 20, 44, lt - EV.m8Toss + 0.1, '#ffffff', PINK); });
        L(() => pill('把最爱的小鱼丢给你', 540, 1290, 40, PINK, '#fff', lt - 4.7));
      }
      break;
    }
    case 'climax': {
      // CA 猫脸近景, 锁机位, 音乐抽空只剩心跳: 看着水, 抬爪、又缩回 (回收伏笔: 它怕水) …… 眼神一定
      // CB 低机位贴着水面: 压低身子, 屁股扭扭
      // CC 侧面 + 慢动作 (遮幅): 腾空跃向浴缸
      // CD 双人近景慢推: 扑通! 她吓得冒出来, 接住一只湿透的猫, 满屏弹幕
      inside();
      const [k, st] = shotOf(lt, [1.8, 3.0, 4.6]);
      const up = smooth((lt - EV.cxUp) / 0.3);
      const hugK = smooth((lt - 5.0) / 0.5);
      girlInTub(lt, 1 - up, { mood: lt > EV.cxUp ? (lt > 6.3 ? 'soft' : 'shock') : undefined, hug: hugK > 0 ? hugK : undefined, headPitch: lt > 5.2 ? 0.2 : 0 });
      if (lt < EV.cxSplash) gurgle(lt + 3, [GIRL_TUB[0], WL, GIRL_TUB[1] + 0.3], 12);
      const landed = lt > EV.cxSplash;
      const water0 = [GIRL_TUB[0] + 0.2, WL - 0.3, GIRL_TUB[1] + 0.6];
      if (!landed) {
        let p = [...LEDGE], s = 0.75;
        const det = smooth((lt - 1.3) / 0.3);
        if (lt < EV.cxLeap) {
          cat.root.position.set(...p); cat.root.rotation.y = faceGirl(LEDGE);
          const pawUp = smooth((lt - EV.cxPaw) / 0.35) * (1 - smooth((lt - 1.0) / 0.3));
          cat.update(gt, { yaw: 0, pitch: lerp(0.35, 0.1, det), look: 0, lookY: lerp(0.8, 0, det), eyes: 'normal', open: lt > 1.3 ? 0.78 : undefined, mouth: lt > 1.3 ? 'flat' : 'w', ears: lerp(0.8, 0, det) });
          C.legs[0].rotation.x = -0.9 * pawUp;
          if (lt > 1.8) { const c_ = smooth((lt - 1.8) / 0.3); C.bodyPivot.position.y -= 0.18 * c_; cat.root.rotation.x = 0.12 * c_; cat.root.rotation.y += 0.1 * Math.sin(lt * 16) * c_; C.legs.forEach(l => { l.rotation.x = -0.4 * c_; }); }
        } else {
          const u = clamp((lt - EV.cxLeap) / (EV.cxSplash - EV.cxLeap));
          cat.root.position.set(lerp(p[0], water0[0], u), lerp(p[1], WL, u) + 1.0 * Math.sin(Math.PI * u), lerp(p[2], water0[2], u));
          cat.root.rotation.y = faceGirl(LEDGE); cat.root.rotation.x = -0.5 + 1.0 * u;
          cat.update(STARTS[IDX.climax] + EV.cxLeap + (lt - EV.cxLeap) * 0.25, { eyes: 'normal', mouth: 'o', ears: 0.3, pitch: -0.2 });
          C.legs.forEach(l => { l.rotation.x = -1.2; });
          C.chains[0].root.rotation.x = -1.4;
        }
        cat.root.scale.setScalar(s);
      } else {
        // 落水 → 被她捞起来抱住
        const lift = smooth((lt - 5.0) / 0.5);
        const held = wp(girl.headG, [0.6, -0.5, 0.8]);
        cat.root.position.set(lerp(water0[0], held[0], lift), lerp(WL - 0.55, held[1], lift), lerp(water0[2], held[2], lift));
        cat.root.rotation.set(0, lerp(Math.PI + 0.12, 0.35, lift), 0); cat.root.scale.setScalar(lerp(0.75, 0.5, lift));
        cat.update(gt, { eyes: lt > 6.3 ? 'happy' : 'normal', mouth: lt > 5.3 ? 'o' : 'w', yaw: 0.1 * Math.sin(lt * 2), pitch: -0.25, tilt: 0.2, ears: 0.6 });
        C.legs.forEach(l => { l.rotation.x = -1.0; });
        wet(lift, gt);
        burst(splash, lt - EV.cxSplash, [water0[0], WL, water0[2]], 1, WL - 0.1);
        const u = clamp((lt - EV.cxSplash) / 1.2); ripple.visible = u < 1; ripple.position.set(water0[0], WL + 0.03, water0[2]); ripple.scale.setScalar(0.3 + u * 1.3); ripple.material.opacity = 1 - u;
      }
      fishToy.visible = true; fishToy.scale.setScalar(0.75);
      fishToy.position.set(GIRL_TUB[0] + 0.5 + 0.05 * Math.sin(lt * 1.3) + (landed ? 0.4 * smooth((lt - EV.cxSplash) / 0.6) : 0), WL + 0.06 + 0.04 * Math.sin(lt * 3), GIRL_TUB[1] + 0.65); fishToy.rotation.set(0.1 * Math.sin(lt * 2.4), 0.5, 0.08 * Math.sin(lt * 2));
      if (k === 0) {
        set({ st, ...frontCam(C.headPivot, [0, 0.45, 0.5], 2.4, 0.2, 0.3), fov: 44, calm: true });
        L(() => pill('它最怕水……', 540, 1290, 42, LAV, '#fff', lt - 0.3));
      } else if (k === 1) {
        set({ st, camPos: [TX - 0.9, WL + 0.25, TZ - 0.6], camTgt: [LEDGE[0], RIM + 0.6, LEDGE[2]], fov: 50, calm: true });
        L(() => pill('……但它更怕你不见了', 540, 1290, 42, PINK, '#fff', lt - 1.95));
      } else if (k === 2) {
        const a = (lt - 3.0) * 0.12;
        set({ st, camPos: [-3.4 + a, 2.4, -4.0 - a], camTgt: [-0.55, 2.35, -6.8], fov: 50, calm: true });
        L(() => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 90); ctx.fillRect(0, H - 90, W, 90); });
        L(() => pill('慢 动 作', 540, 170, 38, 'rgba(66,38,63,0.75)', '#fff', lt - 3.1));
      } else {
        const z = smooth((lt - 4.6) / 2.6);
        set({ st, camPos: [TX + 1.0, lerp(2.7, 2.5, z), lerp(TZ + 5.4, TZ + 4.6, z)], camTgt: [GIRL_TUB[0] + 0.1, 1.6, GIRL_TUB[1] + 0.4], fov: 32, shake: lt < 5.1 ? 0.01 : 0 });
        L(() => pop('扑通！！', 540, 520, 120, SKY, lt - EV.cxSplash));
        L(() => { const [x, y] = proj(C.headPivot, [0, 1.6, 0]); bubble('我来救你了！！', x + 120, y - 40, 44, lt - 5.4, '#ffffff', PINK); });
        L(() => { const [x, y] = proj(girl.headG, [0, 1.8, 0]); bubble('我……在洗澡啊！', x - 120, y - 110, 42, lt - 6.2); });
      }
      break;
    }
    case 'why': {
      room.visible = false; bath.visible = false; frontWall.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      cat.root.scale.setScalar(1.05); cat.root.position.set(-0.1, 0, 0.6); cat.root.rotation.y = 0.35 + 0.2 * Math.sin(lt * 0.5);
      const shakeOff = (lt % 2.6) > 2.0;   // 隔一会儿甩一下水
      cat.update(gt, { dropY: drop(lt - 0.35), yaw: -0.3 * Math.sin(lt * 0.9) + (shakeOff ? 0.5 * Math.sin(lt * 50) : 0), tilt: 0.12 * Math.sin(lt * 1.3), look: Math.sin(lt * 0.9), eyes: shakeOff ? 'happy' : 'half', mouth: 'flat' });
      wet(1, gt);
      if (shakeOff) { cat.root.rotation.z = 0.12 * Math.sin(lt * 50); burst(flick, (lt % 2.6) - 2.0, wp(C.headPivot, [0, 0.5, 0]), 1.4, 0); }
      const facts = [
        ['天生怕水', '猫的祖先是干燥地区的野猫，很少下水（非洲野猫）'],
        ['湿了难受', '猫毛湿透后又重又难干，还会让身体变冷'],
        ['想确认你在', '关着的门后面看不见你，它会想去确认（依恋 + 好奇）'],
      ];
      facts.forEach(([h, s], i) => L(() => {
        const age = lt - 0.6 - i * 1.4; if (age < 0) return;
        const sc = back(age / 0.4), y = 330 + i * 170 + 4 * Math.sin(age * 2);
        ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-500, -74, 1000, 148, 32); ctx.fill();
        ctx.fillStyle = [SKY, TEAL, PINK][i]; ctx.beginPath(); ctx.roundRect(-480, -50, 220, 100, 24); ctx.fill();
        txt(h, -370, 2, 40, '#fff');
        let fs = 38; ctx.font = `${fs}px ${FONT}`;
        const cut = s.indexOf('，'), l1 = s.slice(0, cut + 1), l2 = s.slice(cut + 1);
        while (fs > 26 && Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) > 690) { fs--; ctx.font = `${fs}px ${FONT}`; }
        txt(l1, -235, -22, fs, INK, null, 0, 'left'); txt(l2, -235, 28, fs - 4, '#8a6f90', null, 0, 'left');
        ctx.restore();
      }));
      L(() => pill('它不懂“溺水”，但它看得懂“你不见了”', 540, 1300, 40, RED, '#fff', lt - 5.0));
      const p = smooth(lt / 7.5);
      set({ camPos: [lerp(-0.4, 0.4, p), 2.6, lerp(10.6, 9.8, p)], camTgt: [0, 2.1, 0], calm: true });
      break;
    }
    case 'back': {
      // BA 傍晚, 双人中景, 锁机位: 她把湿猫裹成小饭团, 轻轻擦干
      // BB 猫近景: 慢慢眨眼 = 我信任你
      // BC 门口机位 (母版构图): 下次洗澡, 门留了一条缝, 猫趴在门口地垫上安心听水声
      hemi.color.set('#ffe0c8'); sun.color.set('#ffb27a'); sun.intensity = 2.6; aimSun(0, 0, [6, 4, 5]);
      setSky('#f7a26b', '#ffd9a8'); glassMat.color.set('#ffc890');
      const [k, st] = shotOf(lt, [2.6, 4.8]);
      if (k < 2) {
        girl.root.position.set(0.9, 0, 1.0); girl.root.rotation.y = -0.6;
        girl.update(lt, { sit: 1, mood: 'soft', headPitch: 0.3, headYaw: 0.05, pet: 1 });
        towelWrap.visible = true;
        cat.root.position.set(...wp(girl.root, [0.05, 1.42, 0.8])); cat.root.rotation.y = girl.root.rotation.y - Math.PI / 2 + 0.3; cat.root.scale.setScalar(0.58);
        const sb = (lt - EV.blink) / 1.4, open = sb > 0 && sb < 1 ? 1 - 0.95 * Math.sin(Math.PI * sb) : undefined;
        cat.update(gt, { eyes: lt > 4.3 ? 'happy' : 'normal', open, yaw: 0.6 + 0.1 * Math.sin(lt * 3), pitch: -0.2, tilt: 0.15 * Math.sin(lt * 1.5), look: 0.3, ears: 0.4 * (1 - smooth(lt / 2)) });
        C.legs.forEach(l => { l.visible = false; });
        hearts.slice(0, 8).forEach((h, i) => { h.visible = true; const u = ((lt) * 0.4 + i / 8) % 1; const cp = cat.root.position; h.position.set(cp.x + Math.sin(i * 2.1) * 0.9, cp.y + 0.5 + u * 2.2, cp.z + Math.cos(i) * 0.4); h.scale.setScalar(0.24 * Math.sin(Math.PI * u) + 0.01); });
        if (k === 0) {
          set({ st, camPos: [-1.0, 3.0, 7.6], camTgt: [0.6, 1.3, 1.0], fov: 34, calm: true });
          L(() => pill('把湿猫裹成小饭团', 540, 1290, 40, MINT, '#fff', lt - 0.5));
          L(() => { const [x, y] = proj(C.headPivot, [0, 1.5, 0]); pop('擦擦擦～', x + 80, y - 40, 56, PINK, lt - 0.9); });
        } else {
          set({ st, ...frontCam(C.headPivot, [0, 0.45, 0.5], 4.2, 0.3, -0.5), fov: 32, calm: true });
          L(() => { const [x, y] = proj(C.headPivot, [0, 1.6, 0]); pill('慢 慢 眨 眼', x, y, 42, MINT, '#fff', lt - EV.blink); });
          L(() => pill('猫的慢眨眼 = “我信任你”', 540, 1290, 42, MINT, '#fff', lt - 3.4));
        }
      } else {
        openDoor(0.12); bathLight.intensity = 5; steam.visible = true; steam.position.set(DX + 0.3, 0, WALL_Z - 0.2);
        cat.root.position.set(DX + 0.15, 0, WALL_Z + 0.85); cat.root.rotation.y = Math.PI + 0.15;
        cat.update(gt, { eyes: 'happy', yaw: 0.2 * Math.sin(lt * 0.8), tilt: 0.2, pitch: 0.1 });
        C.legs.forEach(l => { l.rotation.x = -1.4; }); C.bodyPivot.position.y -= 0.22;
        C.ears.forEach((e, i) => { e.rotation.y -= 0.4; });
        set({ st, ...DOOR_SHOT(0.1), calm: true });
        L(() => { const [x, y] = projW([DX + 0.5, 2.2, WALL_Z]); rings(x, y, lt - 5.0, '#ffffff'); bubble('咪咪～我在呢♪', x, y - 140, 42, lt - 5.1, '#ffe7f0', PINK); });
        L(() => pill('下次洗澡，给它留一条门缝', 540, 1290, 40, MINT, '#fff', lt - 4.9));
        L(() => pill('（浴缸水别放太满，别让猫掉进去哦）', 540, 1390, 30, 'rgba(66,38,63,0.6)', '#fff', lt - 5.6));
      }
      break;
    }
    case 'end': {
      room.visible = false; bath.visible = false; frontWall.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      cat.root.scale.setScalar(0.75); cat.root.position.set(-0.3, 0, 0.3); cat.root.rotation.y = 0.3 + 0.15 * Math.sin(lt * 0.9);
      towelWrap.visible = true; C.legs.forEach(l => { l.visible = false; });
      cat.update(gt, { hop: 0.4, eyes: 'happy', yaw: 0.3 * Math.sin(lt * 1.4), tilt: 0.12 * Math.sin(lt * 1.8) });
      fishToy.visible = true; fishToy.scale.setScalar(1.2); fishToy.position.set(1.3, 0.35 + 0.08 * Math.sin(lt * 2.5), 0.6); fishToy.rotation.set(0, -0.6 + 0.2 * Math.sin(lt), 0.15 * Math.sin(lt * 2));
      hearts.forEach((h, i) => { h.visible = true; const u = (lt * 0.3 + i / 16) % 1; h.position.set(Math.sin(i * 2.3) * 2.2, 0.5 + u * 4, Math.cos(i * 1.7) * 0.8); h.scale.setScalar(0.3 * Math.sin(Math.PI * u) + 0.01); });
      set({ camPos: [0, 1.8, lerp(10.4, 9.6, smooth(lt / 4.5))], camTgt: [0, 2.4, 0], calm: true });
      break;
    }
  }
  if (!towelWrap.visible) C.legs.forEach(l => { l.visible = true; });
  return r;
}

window.renderAt = (gt) => {
  let i = SCENES.length - 1; while (i > 0 && gt < STARTS[i]) i--;
  const sc = SCENES[i], name = sc[1], dur = sc[0], lt = gt - STARTS[i];
  labels = [];
  C.chains[0].root.rotation.x = 0;
  const r = setup(name, lt, dur, gt);
  const sl = lt - r.st;   // 本镜头已经过的时间
  camera.fov = r.fov; camera.updateProjectionMatrix();
  // 运镜: 每段第一个镜头切进来先冲一下再回弹 (安静的镜头例外: 只慢推), 之后慢推 + 手持晃动; zoom = 急推
  const punch = r.calm || r.st > 0 ? 0 : 0.06 * (1 - back(sl / 0.6));
  const push = 1 - 0.05 * clamp(sl / 4) - punch - r.zoom;
  const dir = V3(...r.camPos).sub(V3(...r.camTgt));
  const pos = V3(...r.camTgt).add(dir.multiplyScalar(push));
  const L_ = dir.length(), amp = (r.calm ? 0.002 : 0.006) * L_;
  pos.x += amp * Math.sin(lt * 0.6 + i) + r.shake * Math.sin(gt * 53) * L_;
  pos.y += amp * 0.5 * Math.sin(lt * 0.8 + i * 2) + r.shake * Math.cos(gt * 47) * L_ * 0.6;
  camera.position.copy(pos); camera.lookAt(...r.camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt; steam.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(540, 400); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-450, -150, 900, 300, 36); ctx.fill();
    txt('假如小猫以为', 0, -58, 70, INK); txt('你洗澡是溺水了', 0, 50, 88, '#e8486e'); ctx.restore();
    txt('会发生什么？', 540, 620, 62, '#fff', INK, 12);
  }
  if (name === 'end') {
    const a = smooth(lt / 0.8);
    ctx.globalAlpha = a;
    txt('它怕水，但更怕你不见了', 540, 560, 66, '#ffffff', '#c23f74', 12);
    txt('你家猫会守在浴室门口吗？', 540, 690, 52, INK, '#ffffff', 10);
    ctx.globalAlpha = clamp((lt - 1) / 0.4);
    txt('评论区告诉我 ↓', 540, 800, 58, '#a2285e', '#ffffff', 10);
    ctx.globalAlpha = 1;
  }
  drawHUD(sc, lt);
  drawCaption(sc, lt);
  drawDanmaku(gt);
  // 转场: 每段开头白闪 (段内是硬切); 高潮 → 科普 是硬切 + 静音, 不闪
  if (lt < 0.3 && i > 0 && name !== 'why') { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - lt / 0.3)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SCENES.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
window.DBG = () => ({ head: wp(girl.headG, [0, 0, 0]).map(v => +v.toFixed(2)), cat: wp(C.headPivot, [0, 0, 0]).map(v => +v.toFixed(2)), catRoot: cat.root.position.toArray().map(v => +v.toFixed(2)), cam: camera.position.toArray().map(v => +v.toFixed(2)) });
