// 横屏 3D《狗狗为什么转几圈才趴下》 — three.js 场景 + 2D 字幕层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makeDog, makeOwner, makeVet } from './lib.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", sans-serif';
await document.fonts.load(`80px ${FONT}`, '狗');
const TL = await (await fetch('/timeline.json')).json();
const SHOTS = TL.shots.map(([t0, name], i) => ({ t0, name, t1: i + 1 < TL.shots.length ? TL.shots[i + 1][0] : TL.dur }));
const shotStart = n => SHOTS.find(s => s.name === n).t0;
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e2445c', ORANGE = '#ee7a3c';

// ------------------------------------------------------------------ 口播字幕 (全稿, 按段落时间点均匀铺开)
const SCRIPT = [
  [['你家狗狗睡觉前，是不是也要在原地转上好几圈，转完了才扑通一声趴下？', 'Does your dog spin a few circles before bed, then flop down?'],
   ['明明窝已经很软了，它到底在转什么？', 'The bed is already soft. So what is all the circling for?'],
   ['今天我们看看兽医和研究者是怎么说的。', "Let's see what vets and researchers say."]],
  [['先说一个前提，狗狗睡前转圈，目前还没有哪项大型研究给出定论。', 'First: no large study has settled why dogs circle before lying down.'],
   ['兽医和行为学家比较认可的说法是，这是从祖先那里留下来的本能。', 'Vets and behaviorists mostly see it as an instinct handed down from ancestors.'],
   ['狗狗的祖先睡在野外，没有现成的窝，', 'Their ancestors slept outdoors, with no ready-made bed.'],
   ['转几圈、踩几下，可以把草压平，把小树枝和石子拨开，顺便把藏在草里的虫子赶走。', 'A few turns and stomps flatten the grass, push aside twigs and pebbles, and chase out bugs.'],
   ['今天的狗狗睡在软垫上，这个动作还一直留着。', "Today's dogs sleep on soft cushions, but the move has stayed."]],
  [['有没有证据呢？', 'Is there any evidence?'],
   ['加拿大的心理学教授斯坦利·科伦，写过很多关于狗的书，他做过一个小实验。', 'Canadian psychology professor Stanley Coren, author of many dog books, ran a small test.'],
   ['他找了62只狗，一半放在平整的薄地毯上，另一半放在故意铺得坑坑洼洼的长毛地毯上，看它们趴下之前转不转圈。', '62 dogs: half on a flat thin rug, half on a deliberately lumpy shag rug. Would they circle first?'],
   ['结果平整地毯上大约两成的狗转了圈，坑洼地毯上超过一半的狗转了圈，有的还先用爪子刨了几下。', 'About 1 in 5 circled on the flat rug. Over half did on the lumpy one, some pawing at it first.'],
   ['也就是说，地面越不平，狗越想先整理一下床铺。', 'So the bumpier the ground, the more a dog wants to make its bed first.'],
   ['不过这只是一个小规模的测试，没有发表在学术期刊上，', 'But it was a small test, not published in a journal,'],
   ['科伦自己也说，这不代表铺床就是唯一的原因。', 'and Coren himself says bed-making may not be the only reason.']],
  [['还有几种说法，听起来也有道理，但证据更少。', 'Other ideas sound reasonable too, but have even less evidence.'],
   ['一种说法是检查周围安不安全，转一圈，等于睡前最后再看一眼四周，闻一闻有没有危险的气味。', 'One: a safety check. A last look around, and a sniff for danger, before sleep.'],
   ['一种说法是保暖，转完以后蜷成一团，鼻子埋进尾巴里，热量不容易散掉，天冷的时候你会发现它蜷得特别紧。', 'Two: warmth. Curling up with the nose in the tail keeps heat in. On cold days they curl tighter.'],
   ['还有一种说法跟地球磁场有关，但那项研究看的是狗狗上厕所时身体朝哪个方向，并没有研究趴下睡觉，所以这个说法先听听就好。', "Three: Earth's magnetic field. But that study looked at how dogs face when they poop, not how they lie down."]],
  [['大多数狗狗转个一两圈、三四圈都很正常。', 'One to four circles is normal for most dogs.'],
   ['但如果你发现它比平时转得多很多，蹲下又站起来好几次还是趴不下去，', "But if it circles far more than usual, or keeps getting up and can't settle,"],
   ['或者转圈是最近突然出现的，还伴随走路不稳、歪头、精神变差，就要留意了。', 'or it started suddenly, with wobbly walking, a head tilt or low energy, take note.'],
   ['兽医资料提到，关节疼、背疼，或者神经和耳朵的问题，都可能让狗狗这样。', 'Vets note that joint or back pain, or nerve and ear problems, can cause this.'],
   ['这时候别自己猜，先录一段视频，带去给兽医看。', "Don't guess. Film a short video and show it to your vet."],
   ['上了年纪的狗狗尤其要多注意。', 'Keep a closer eye on older dogs.']],
  [['所以下次看到它转圈，别催它，它只是在按祖传的方法铺床。', "So next time it circles, don't rush it. It's making its bed the old way."],
   ['你家狗狗睡前一般转几圈？评论区告诉我，关注我，一起读懂狗狗。', 'How many circles does your dog do? Tell me in the comments, and follow for more.']],
];
const CAPS = [];
SCRIPT.forEach((sents, si) => {
  const items = [];
  sents.forEach(([zh, en]) => {
    let cl = zh.match(/[^，。？！、]+[，。？！、]?/g).map(c => c.replace(/[，。、]$/, ''));
    const merged = [];
    for (const c of cl) { const l = merged[merged.length - 1]; if (l && (l + c).length <= 15 && !/[？！]$/.test(l)) merged[merged.length - 1] = l + '，' + c; else merged.push(c); }
    const fin = [];
    for (const c of merged) { if (c.length > 22) { const m = Math.ceil(c.length / 2); fin.push(c.slice(0, m), c.slice(m)); } else fin.push(c); }
    fin.forEach(c => items.push({ zh: c, en, w: c.length + 2 }));
  });
  const a = TL.sections[si] + 0.3, b = TL.sections[si + 1] - (si === SCRIPT.length - 1 ? 1.2 : 0.3);
  const tot = items.reduce((s, x) => s + x.w, 0); let t = a;
  items.forEach(x => { const d = (b - a) * x.w / tot; CAPS.push({ ...x, t0: t, t1: t + d }); t += d; });
});
const BANNERS = [[12, '① 祖先留下来的习惯'], [40, '② 一个小实验'], [80, '③ 其他几种说法'], [120, '④ 转太多要留意']];
const DANMAKU = ['原来是在铺床', '我家狗转三圈', '祖传手艺', '62只狗辛苦了', '涨知识了', '坑洼地毯笑死', '+1', '我家的要转五圈',
  '铺床大师', '狗：别催', '哈哈哈哈', '学到了', '刨地毯实锤', '难怪老刨沙发'];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.16, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 卧室 (粉墙 + 焦糖地板 + 窗外小城 + 狗窝 + 蓝地毯)
const room = new THREE.Group(); scene.add(room);
const windowTex = canvasTex(512, 384, () => {});
const curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(5, 5);
  const floor = mesh(new THREE.PlaneGeometry(26, 26), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(26, 10), std('#f0a3c0'), false, true); backW.position.set(0, 5, -4); room.add(backW);
  const skirting = box(26, 0.25, 0.08, '#fff3f7', 0.02); skirting.position.set(0, 0.12, -3.95); room.add(skirting);
  const leftW = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); leftW.rotation.y = Math.PI / 2; leftW.position.set(-7.5, 5, 3); room.add(leftW);
  const rightW = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); rightW.rotation.y = -Math.PI / 2; rightW.position.set(7.5, 5, 3); room.add(rightW);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.1), new THREE.MeshBasicMaterial({ map: windowTex })); glass.position.set(2.6, 3.0, -3.98); room.add(glass);
  for (const [w, h, x, y] of [[3.3, 0.16, 2.6, 4.1], [3.3, 0.16, 2.6, 1.9], [0.16, 2.3, 0.95, 3.0], [0.16, 2.3, 4.25, 3.0], [0.1, 2.1, 2.6, 3.0]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.92); room.add(f);
  }
  for (const sx of [-1, 1]) { const c = box(0.7, 2.7, 0.12, '#fbd1df', 0.05); c.position.set(2.6 + sx * 1.95, 2.95, -3.82); room.add(c); curtains.push(c); }
  const rod = box(4.6, 0.08, 0.08, '#c98bb0', 0.03); rod.position.set(2.6, 4.35, -3.8); room.add(rod);
  // 沙发 + 书架 + 绿植 + 墙上爪印画
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-4.4, 0.45, -3.0); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-4.4, 1.2, -3.5); room.add(sr);
  for (const x of [-5.95, -2.85]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -3.0); room.add(a); }
  for (const x of [-5.1, -3.7]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.9); room.add(c); }
  const shelf = box(1.6, 0.12, 0.5, '#fff3f7', 0.03); shelf.position.set(-1.2, 2.9, -3.75); room.add(shelf);
  ['#7fb6ec', '#f6cf78', '#89cfa6', '#f07a9a', '#bba3ea'].forEach((c, i) => { const b = box(0.18, 0.5 - (i % 2) * 0.1, 0.36, c, 0.02); b.position.set(-1.8 + i * 0.22, 3.2 - (i % 2) * 0.05, -3.72); room.add(b); });
  const frameTex = canvasTex(256, 256, (g) => { g.fillStyle = '#fff6e8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f07a9a';
    g.beginPath(); g.ellipse(128, 150, 44, 36, 0, 0, 7); g.fill(); for (const [x, y] of [[74, 96], [108, 70], [148, 70], [182, 96]]) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); } });
  const fr = box(1.0, 1.0, 0.08, '#c98bb0', 0.03); fr.position.set(-1.2, 4.2, -3.92); room.add(fr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), new THREE.MeshStandardMaterial({ map: frameTex })); pic.position.set(-1.2, 4.2, -3.87); room.add(pic);
  const pot = box(0.6, 0.6, 0.6, '#ec8a74', 0.06); pot.position.set(5.6, 0.3, -3.0); room.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.14, 0.95, 0.14, '#5aae73', 0.04); l.position.set(5.45 + i * 0.05, 1.0, -3.0); l.rotation.z = -0.7 + i * 0.23; room.add(l); }
  // 蓝色圆地毯 (奶油色描边)
  const rugB = mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.03, 64), std('#f1dcb0'), false, true); rugB.scale.z = 0.7; rugB.position.set(0, 0.015, 0.3); room.add(rugB);
  const rug = mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.04, 64), std('#a9cbe6'), false, true); rug.scale.z = 0.7; rug.position.set(0, 0.025, 0.3); room.add(rug);
}
// 狗窝: 软垫 + 一圈靠枕
const dogBed = new THREE.Group(); room.add(dogBed);
{
  const base = mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.16, 40), std('#f6c2d3')); base.position.y = 0.1; dogBed.add(base);
  const rim = mesh(new THREE.TorusGeometry(1.15, 0.24, 14, 40), std('#f07a9a')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; dogBed.add(rim);
  const pad = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 40), std('#cfe3f6')); pad.position.y = 0.22; dogBed.add(pad);
  dogBed.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
const BED_Y = 0.27;
function drawWindow(t, mode) {
  const g = windowTex.userData.g, w = 512, h = 384;
  const cold = mode === 'cold';
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, cold ? '#3e4f8f' : '#8fc6f5'); gr.addColorStop(1, cold ? '#8da4d8' : '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
  for (let x = 0; x < w; x += 46) {
    const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.globalAlpha = cold ? 0.55 : 1; g.fillRect(x, h - bh, 42, bh); g.globalAlpha = 1;
    if (cold) { g.fillStyle = '#ffffff'; g.fillRect(x, h - bh - 8, 42, 10); }
    g.fillStyle = cold ? 'rgba(255,224,140,0.9)' : 'rgba(255,255,255,0.85)';
    for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12);
  }
  // 白云 / 雪花
  if (cold) { const rr = rng(77); g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const x = (rr() * w + 20 * Math.sin(t + i)) % w, y = (rr() * h + t * (30 + rr() * 30)) % h; g.beginPath(); g.arc(x, y, 2 + rr() * 3, 0, 7); g.fill(); } }
  else { g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 3; i++) { const x = ((t * 14 + i * 190) % (w + 160)) - 80, y = 50 + i * 36; g.beginPath(); g.ellipse(x, y, 50, 18, 0, 0, 7); g.ellipse(x + 30, y - 10, 30, 18, 0, 0, 7); g.fill(); } }
  windowTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 野外草地 (祖先的窝)
const wild = new THREE.Group(); scene.add(wild);
const NEST = new THREE.Vector3(0, 0, 0);
const N_GRASS = 1800;
const grass = new THREE.InstancedMesh(rbox(0.07, 0.6, 0.07, 0.03), std('#ffffff'), N_GRASS);
const grassData = [];
{
  const ground = mesh(new THREE.CircleGeometry(60, 64), std('#8fd27a'), false, true); ground.rotation.x = -Math.PI / 2; wild.add(ground);
  const r = rng(21), col = new THREE.Color();
  for (let i = 0; i < N_GRASS; i++) {
    const a = r() * Math.PI * 2, d = i < 700 ? Math.sqrt(r()) * 1.5 : 1.5 + r() * 6.5;
    const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9;
    grassData.push({ x, z, d, rot: r() * 3, lean: (r() - 0.5) * 0.4, h: 0.7 + r() * 0.6, ph: r() * 10, fa: r() * Math.PI * 2 });
    grass.setColorAt(i, col.set(['#5fb35a', '#74c464', '#4ea44f', '#8ed26f'][i % 4]));
  }
  grass.castShadow = true; grass.receiveShadow = true; wild.add(grass);
  for (const [x, z, s, c] of [[-14, -22, 9, '#7cc46a'], [8, -26, 11, '#6db85f'], [24, -20, 8, '#86cc72'], [-30, -18, 10, '#79c368']]) {
    const hl = mesh(new THREE.SphereGeometry(s, 24, 16), std(c), false, true); hl.scale.y = 0.45; hl.position.set(x, -1, z); wild.add(hl);
  }
  for (const [x, z, s] of [[-6.5, -6, 1.2], [6, -7.5, 1.5], [-9, -12, 1.8], [10, -4, 1.0], [3, -12, 1.4]]) {
    const tr = box(0.4 * s, 1.6 * s, 0.4 * s, '#a8724e', 0.05); tr.position.set(x, 0.8 * s, z); wild.add(tr);
    const lv = box(1.7 * s, 1.5 * s, 1.7 * s, '#4fae62', 0.2); lv.position.set(x, 2.1 * s, z); wild.add(lv);
    const lv2 = box(1.1 * s, 0.9 * s, 1.1 * s, '#67c473', 0.15); lv2.position.set(x + 0.2 * s, 3.0 * s, z); wild.add(lv2);
  }
  const fr = rng(5);
  for (let i = 0; i < 40; i++) { const a = fr() * 6.28, d = 3.4 + fr() * 5; const f = box(0.14, 0.14, 0.14, ['#ff8fb1', '#ffd34d', '#ffffff', '#b28cff'][i % 4], 0.05); f.position.set(Math.cos(a) * d, 0.5 + fr() * 0.3, Math.sin(a) * d * 0.9); wild.add(f); }
}
const clouds = [];
for (let i = 0; i < 5; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = box(2.2 - k * 0.5, 0.9, 1.2, '#ffffff', 0.4); b.position.set(k * 1.1 - 1, k === 1 ? 0.4 : 0, 0); c.add(b); } c.position.set(-20 + i * 10, 9 + (i % 2) * 2, -24); wild.add(c); clouds.push(c); }
const pebbles = [], bugs = [];
{
  const r = rng(31);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.2 + r() * 0.6; const p = i < 6 ? box(0.16 + r() * 0.1, 0.1, 0.14 + r() * 0.08, ['#b8b2b8', '#9d97a3', '#c9c0b8'][i % 3], 0.05) : box(0.5, 0.05, 0.05, '#8a5a3a', 0.02);
    p.position.set(Math.cos(a) * d, 0.06, Math.sin(a) * d); p.rotation.y = r() * 3; wild.add(p); pebbles.push({ m: p, a, d }); }
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); const shell = mesh(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e2445c', { roughness: 0.4 })); g.add(shell);
    const hd = box(0.08, 0.06, 0.06, '#2a1a22', 0.02); hd.position.set(0, 0.03, 0.1); g.add(hd);
    for (const [x, z] of [[0.04, 0.02], [-0.04, -0.04], [0.03, -0.05]]) { const dt = box(0.03, 0.02, 0.03, '#2a1a22', 0.01); dt.position.set(x, 0.085, z); g.add(dt); }
    g.scale.setScalar(1.4); const a = i * 1.05 + 0.3; wild.add(g); bugs.push({ g, a });
  }
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// press: 窝的压平进度 0..1;  paw: 爪子位置 (近景踩草)
function updateGrass(t, press, paw = null) {
  grassData.forEach((b, i) => {
    let flat = b.d < 1.15 ? smooth(press * 1.4 - b.d * 0.35) : 0;
    if (paw) { const dd = Math.hypot(b.x - paw.x, b.z - paw.z); if (dd < 0.28) flat = Math.max(flat, paw.k); }
    const sw = 0.12 * Math.sin(t * 1.8 + b.ph + b.x * 0.4) * (1 - flat);
    _e.set(lerp(b.lean + sw, 1.45, flat) * Math.cos(b.fa), b.rot, lerp(b.lean * 0.5 + sw, 1.45, flat) * Math.sin(b.fa));
    _q.setFromEuler(_e); _s.set(1, b.h * lerp(1, 0.6, flat), 1); _p.set(b.x, 0.3 * b.h * lerp(1, 0.3, flat), b.z);
    _m4.compose(_p, _q, _s); grass.setMatrixAt(i, _m4);
  });
  grass.instanceMatrix.needsUpdate = true;
}

// ------------------------------------------------------------------ 摄影棚 (小实验 / 图表 / 地磁 / 结尾)
const studio = new THREE.Group(); scene.add(studio);
const studioFloor = mesh(new THREE.CircleGeometry(40, 64), std('#e9dcf7'), false, true); studioFloor.rotation.x = -Math.PI / 2; studio.add(studioFloor);
const pen = new THREE.Group(); studio.add(pen);
// 坑洼长毛地毯: 高度场
const lump = (x, z) => { let h = 0; for (const [cx, cz, a] of [[-0.8, -0.6, 0.22], [0.6, -0.9, 0.18], [0.2, 0.3, 0.25], [-0.9, 0.8, 0.2], [0.9, 0.7, 0.22], [-0.2, -1.2, 0.15], [1.3, -0.1, 0.16], [-1.4, 0, 0.18]]) h += a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.18); return h; };
const SHAG_X = 2.6, FLAT_X = -2.6;
{
  for (let i = 0; i < 28; i++) {   // 白色小围栏
    const a = i / 28 * Math.PI * 2, p = box(0.12, 0.7, 0.12, '#ffffff', 0.03); p.position.set(Math.cos(a) * 5.6, 0.35, Math.sin(a) * 3.4); pen.add(p);
  }
  const railG = new THREE.TorusGeometry(1, 0.04, 6, 64); const rail = mesh(railG, std('#ffffff')); rail.rotation.x = Math.PI / 2; rail.scale.set(5.6, 3.4, 1); rail.position.y = 0.62; pen.add(rail);
  const flat = box(3.6, 0.04, 3.0, '#f4dfc4', 0.02); flat.position.set(FLAT_X, 0.02, 0); pen.add(flat);
  const flatEdge = box(3.7, 0.03, 3.1, '#e6c7a2', 0.02); flatEdge.position.set(FLAT_X, 0.012, 0); pen.add(flatEdge);
  const shagTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c98fb0'; g.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 900; i++) { g.strokeStyle = ['#b37a9c', '#dca6c4', '#c48aac'][i % 3]; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + 8); g.stroke(); } });
  const sg = new THREE.PlaneGeometry(3.6, 3.0, 48, 40); sg.rotateX(-Math.PI / 2);
  const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, 0.04 + lump(pa.getX(i), pa.getZ(i))); sg.computeVertexNormals();
  const shag = mesh(sg, std('#ffffff', { map: shagTex, roughness: 1 }), true, true); shag.position.x = SHAG_X; pen.add(shag);
  const tufts = new THREE.InstancedMesh(rbox(0.05, 0.14, 0.05, 0.02), std('#c48aac', { roughness: 1 }), 700); const r = rng(12);
  for (let i = 0; i < 700; i++) { const x = (r() - 0.5) * 3.5, z = (r() - 0.5) * 2.9; _e.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); _q.setFromEuler(_e); _m4.compose(_p.set(x + SHAG_X, 0.08 + lump(x, z), z), _q, _s.set(1, 0.7 + r() * 0.8, 1)); tufts.setMatrixAt(i, _m4); }
  tufts.castShadow = true; pen.add(tufts);
}
const chart = new THREE.Group(); studio.add(chart);
const bars = [];
{
  const stage = mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.4, 48), std('#c7b2f0'), false, true); stage.position.y = -0.2; chart.add(stage);
  for (const [x, c] of [[-1.6, '#7fb6ec'], [1.6, '#f07a9a']]) { const b = box(1.4, 1, 1.0, c, 0.08); b.position.x = x; chart.add(b); bars.push(b); }
  const axis = box(6.0, 0.06, 1.2, '#ffffff', 0.02); axis.position.y = 0.03; chart.add(axis);
}
const compass = new THREE.Group(); studio.add(compass);
const qMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { g.font = `bold 220px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = '#ffffff'; g.strokeText('?', 128, 136); g.fillStyle = '#8464c4'; g.fillText('?', 128, 136); }), transparent: true }));
let needle;
{
  const face = canvasTex(512, 512, (g) => {
    g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.strokeStyle = '#c98bb0'; g.lineWidth = 16; g.stroke();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.strokeStyle = '#d8b8ca'; g.lineWidth = i % 4 ? 4 : 8; g.beginPath(); g.moveTo(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200); g.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236); g.stroke(); }
    g.font = `bold 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['N', 256, 110, '#e2445c'], ['S', 256, 402, INK], ['E', 402, 256, INK], ['W', 110, 256, INK]].forEach(([s, x, y, c]) => { g.fillStyle = c; g.fillText(s, x, y); });
  });
  const disc = mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.16, 48), [std('#c98bb0'), std('#ffffff', { map: face }), std('#c98bb0')]); disc.position.y = 0.08; compass.add(disc);
  needle = new THREE.Group(); needle.position.y = 0.2; compass.add(needle);
  const n1 = mesh(new THREE.ConeGeometry(0.16, 1.2, 4), std('#e2445c')); n1.rotation.x = Math.PI / 2; n1.position.z = -0.6; n1.scale.y = 1; needle.add(n1);
  const n2 = mesh(new THREE.ConeGeometry(0.16, 1.2, 4), std('#ffffff')); n2.rotation.x = -Math.PI / 2; n2.position.z = 0.6; needle.add(n2);
  const pin = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), std('#ffd34d')); pin.position.y = 0.05; needle.add(pin);
  qMark.scale.setScalar(1.6); compass.add(qMark);
}
// ------------------------------------------------------------------ 宠物医院
const clinic = new THREE.Group(); scene.add(clinic);
{
  const tile = canvasTex(256, 256, (g) => { g.fillStyle = '#f7f3ff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ddd3f0'; g.lineWidth = 4; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(8, 8);
  const f = mesh(new THREE.PlaneGeometry(24, 24), std('#ffffff', { map: tile }), false, true); f.rotation.x = -Math.PI / 2; clinic.add(f);
  const bw = mesh(new THREE.PlaneGeometry(24, 10), std('#9edcc6'), false, true); bw.position.set(0, 5, -3.5); clinic.add(bw);
  const sign = box(1.4, 1.4, 0.1, '#ffffff', 0.2); sign.position.set(-2.6, 3.4, -3.4); clinic.add(sign);
  for (const [w, h] of [[0.9, 0.3], [0.3, 0.9]]) { const c = box(w, h, 0.06, '#f07a9a', 0.04); c.position.set(-2.6, 3.4, -3.33); clinic.add(c); }
  const table = box(2.4, 0.12, 1.3, '#e9eef7', 0.04); table.position.set(0.2, 1.0, -0.6); clinic.add(table);
  for (const sx of [-1, 1]) { const l = box(0.12, 1.0, 0.12, '#b7c1d6', 0.02); l.position.set(0.2 + sx * 1.0, 0.5, -0.6); clinic.add(l); }
  const cab = box(1.6, 2.2, 0.7, '#ffffff', 0.06); cab.position.set(3.6, 1.1, -3.0); clinic.add(cab);
  for (let i = 0; i < 3; i++) { const j = box(0.3, 0.4, 0.3, ['#f6cf78', '#7fb6ec', '#f07a9a'][i], 0.05); j.position.set(3.1 + i * 0.5, 2.4, -3.0); clinic.add(j); }
}

// ------------------------------------------------------------------ 角色
const dog = makeDog(); scene.add(dog.root);
const dog2 = makeDog(); scene.add(dog2.root);
const wolf = makeDog({ wolf: true }); scene.add(wolf.root);
const owner = makeOwner(); scene.add(owner.root);
const vet = makeVet(); scene.add(vet.root);
const hearts = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkle = makeSparkles(110, [22, 8, 14], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkle);
const petals = makeSparkles(60, [22, 9, 14], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1, align = 'center') {
  if (age < 0) return;
  size = Math.max(4, size * back(age / 0.35)); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  const x0 = align === 'left' ? x : x - w / 2;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x0 + w / 2, y + 2, size, fg);
}
function pop(s, x, y, size, col, age) { if (age < 0) return; txt(s, x, y, Math.max(4, size * back(age / 0.3)), col, '#ffffff', 10); }
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projW(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }

function drawHUD(h, lt) {
  if (!h) return;
  const x = 56, y = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.beginPath(); ctx.roundRect(x - 26, y - 56, 400, 340, 30); ctx.fill();
  txt(h.title, x, y - 14, 40, INK, null, 0, 'left');
  txt(h.sub, x, y + 22, 18, '#9a7894', null, 0, 'left');
  const v = String(h.count), ns = 120 * (0.75 + 0.25 * back(lt / 0.4));
  txt(v, x, y + 104, ns, PINK, '#ffffff', 8, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(v).width;
  txt(h.unit, x + w + 12, y + 126, 42, INK, null, 0, 'left');
  h.lines.forEach((l, i) => txt(l, x, y + 182 + i * 38, 28, INK, null, 0, 'left'));
  ctx.fillStyle = h.tagCol || RED; ctx.beginPath(); ctx.roundRect(x, y + 238, 220, 46, 23); ctx.fill();
  txt(h.tag, x + 110, y + 262, 28, '#fff');
}
function drawCaption(gt) {
  const c = CAPS.find(c => gt >= c.t0 && gt < c.t1); if (!c) return;
  const u = gt - c.t0;
  let fs = 56; ctx.font = `${fs}px ${FONT}`; while (fs > 40 && ctx.measureText(c.zh).width > 1500) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  txt(c.zh, W / 2, 948, Math.max(8, fs * (0.85 + 0.15 * back(u / 0.25))), '#ffe14a', '#5e2f45', 13);
  let ew = 26; ctx.font = `${ew}px ${FONT}`; while (ew > 18 && ctx.measureText(c.en).width > 1700) { ew--; ctx.font = `${ew}px ${FONT}`; }
  txt(c.en, W / 2, 1014, ew, '#fff', INK, 6);
}
function drawBanner(gt) {
  for (const [t0, s] of BANNERS) {
    const u = gt - t0; if (u < 0.1 || u > 3.2) continue;
    const k = u < 2.7 ? back(u / 0.5) : 1 - smooth((u - 2.7) / 0.5);
    const x = lerp(W + 40, W - 60, k);
    ctx.font = `46px ${FONT}`; const w = ctx.measureText(s).width + 70;
    ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(x - w, 96, w, 84, 42); ctx.fill();
    txt(s, x - w / 2, 140, 46, '#fff');
  }
}
function drawDanmaku(gt) {
  const start = shotStart('chart') + 1.5, end = shotStart('safety') + 0.3;
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 3.0) * (1 - clamp((gt - end + 2) / 2)) + 0.15, r = rng(2026);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 45; i++) {
    const t0 = start + (r() * (end - start + 3) - 3), sp = 300 + r() * 180, y = 200 + Math.floor(r() * 4) * 50;
    const col = cols[Math.floor(r() * 5)], s = DANMAKU[Math.floor(r() * DANMAKU.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 38, col, INK, 6, 'left');
  }
}
function dogIcons(lt, split) {   // 62 只小狗图标, 分成两组
  for (let i = 0; i < 62; i++) {
    const age = lt - 0.6 - i * 0.025; if (age < 0) continue;
    const grp = i < 31 ? 0 : 1, j = i % 31, col = j % 8, row = j / 8 | 0;
    const gx = lerp(300 + (i % 16) * 46, grp ? 1110 + col * 46 : 290 + col * 46, split), gy = lerp(250 + (i / 16 | 0) * 50, 250 + row * 50, split);
    const s = 34 * back(age / 0.3);
    ctx.fillStyle = grp && split > 0.5 ? '#f07a9a' : '#7fb6ec';
    ctx.beginPath(); ctx.roundRect(gx - s / 2, gy - s / 2, s, s * 0.8, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(gx - s * 0.25, gy - s * 0.15, s * 0.14, s * 0.14); ctx.fillRect(gx + s * 0.1, gy - s * 0.15, s * 0.14, s * 0.14);
    ctx.fillStyle = '#b9784f'; ctx.fillRect(gx - s / 2 - 4, gy - s / 2 + 2, 6, s * 0.5); ctx.fillRect(gx + s / 2 - 2, gy - s / 2 + 2, 6, s * 0.5);
  }
}

// ------------------------------------------------------------------ 转圈 + 趴下 动作
// 在 (cx,cz) 绕半径 r 转圈 (逆时针), 返回转了几圈
function circleAt(d, cx, cy, cz, r, lt, lapDur, laps) {
  const a = Math.min(lt / lapDur, laps) * Math.PI * 2 + Math.PI / 2;
  d.root.position.set(cx + r * Math.cos(a), cy, cz + r * Math.sin(a));
  d.root.rotation.y = -a;   // 朝向切线方向
  return Math.min(lt / lapDur, laps);
}
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
let labels = [], hud = null;
const L = fn => labels.push(fn);

function setup(name, lt, dur, gt) {
  room.visible = wild.visible = studio.visible = clinic.visible = false;
  pen.visible = chart.visible = compass.visible = false;
  for (const c of [dog, dog2, wolf, owner, vet]) { c.root.visible = false; c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); }
  hearts.forEach(h => h.visible = false);
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); hemi.groundColor.set('#c99bb8'); sun.intensity = 2.3; sun.color.set('#fff0e0');
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 32;
  curtains.forEach((c, i) => { c.rotation.z = 0.03 * Math.sin(gt * 1.3 + i); c.scale.x = 1 + 0.06 * Math.sin(gt * 1.7 + i * 2); });
  drawWindow(gt, 'day');
  let camPos = [0, 3, 10], camTgt = [0, 1, 0];
  hud = null;
  const bedDog = (d) => { d.root.position.y = BED_Y; };
  switch (name) {
    case 'title': {     // 狗在窝里转圈 + 主人挥手 + 标题卡
      room.visible = true;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.6, 9);
      dog.root.position.y = BED_Y + drop(lt);
      dog.update(gt, { walk: 1, wag: 1, yaw: 0.25, look: 0.5, mouth: 'tongue' });
      owner.root.position.set(1.5, 0, -0.9); owner.root.rotation.y = -0.4; owner.update(gt, { wave: lt > 0.6, headYaw: -0.3 });
      camPos = [-1.0, 3.4, 9.2]; camTgt = [-2.6, 1.3, 0];
      L(() => { const [x, y] = proj(dog.root, [0, 2.2, 0]); pill(`第 ${Math.floor(laps) + 1} 圈`, x, y, 40, PINK, '#fff', lt - 0.8); });
      break;
    }
    case 'flop': {      // 慢动作: 转完最后一圈, 扑通趴下, 长出一口气
      room.visible = true;
      const s = lt * 0.6;   // 慢动作
      const k = smooth((lt - 1.6) / 0.9);
      const a = Math.min(s / 1.6, 0.85) * Math.PI * 2 + Math.PI / 2;
      dog.root.position.set(0.32 * Math.cos(a), BED_Y, 0.15 + 0.32 * Math.sin(a)); dog.root.rotation.y = -a;
      const sigh = lt > 2.8 && lt < 4.2;
      dog.update(gt, { walk: 1 - k, lie: bounce(clamp((lt - 1.6) / 0.9)), wag: 0.3, eyes: lt > 4.2 ? 'closed' : 'normal', mouth: sigh ? 'o' : 'w', pitch: 0.1 });
      const dx = dog.root.position.x, dz = dog.root.position.z, fx = Math.sin(-a), fz = Math.cos(-a);
      camPos = [dx + fx * 4.2 + fz * 1.6, 1.7, dz + fz * 4.2 - fx * 1.6]; camTgt = [dx + fz * 0.9, 0.75, dz - fx * 0.9 - 0.2];
      L(() => pop('扑通！', 1500, 360, 110, ORANGE, lt - 2.4));
      L(() => pop('呼～', 1560, 520, 80, SKY, lt - 3.0));
      L(() => pill('慢动作', 1700, 220, 32, 'rgba(66,38,63,0.75)', '#fff', lt - 0.2));
      break;
    }
    case 'wild': case 'press': case 'pebble': case 'bugs': {   // 祖先: 野外没有现成的窝
      wild.visible = true; setSky('#6fb3f2', '#e3f2ff'); hemi.color.set('#fffaf0'); hemi.groundColor.set('#8fc07a');
      clouds.forEach((c, i) => c.position.x = ((-20 + i * 10 + gt * 0.6) % 50 + 50) % 50 - 25);
      const T = gt - shotStart('wild');   // 野外段的总时间
      const laps = circleAt(wolf, 0, 0, 0, 0.36, T - 1.0 < 0 ? 0 : T - 1.0, 2.6, 7);
      const press = clamp((T - 1.0) / 16);
      const lying = smooth((T - 19.5) / 1.2);
      if (T < 1.0) { wolf.root.position.set(lerp(-6, 0.36 * Math.cos(Math.PI / 2) , smooth(T)), 0, lerp(2, 0.36, smooth(T))); wolf.root.rotation.y = 1.2; }
      let paw = null;
      if (name === 'press') {   // 爪子特写: 一步一步把草压平
        const ph = (lt * 1.6) % 1;
        const step = Math.floor(lt * 1.6);
        paw = { x: 0.4 * Math.cos(step * 1.3) * 0.9, z: 0.9 * Math.sin(step * 1.3) * 0.5 + 0.2, k: smooth(ph * 2) };
      }
      updateGrass(gt, press, paw);
      wolf.update(gt, { walk: 1 - lying, lie: lying, wag: 0.4, dig: name === 'pebble' ? 1 : 0, sniff: name === 'bugs' ? 0.6 : 0, yaw: name === 'bugs' ? 0.5 * Math.sin(lt * 2) : 0 });
      pebbles.forEach((p, i) => {
        const k = smooth((gt - shotStart('pebble') - 0.3 - i * 0.15) / 0.8);
        p.m.position.set(Math.cos(p.a) * lerp(p.d, 1.7 + (i % 3) * 0.2, k), 0.06 + 0.25 * Math.sin(Math.PI * k), Math.sin(p.a) * lerp(p.d, 1.7 + (i % 3) * 0.2, k));
        p.m.rotation.x = k * 4;
      });
      bugs.forEach((b, i) => {
        const k = clamp((gt - shotStart('bugs') - 0.2 - i * 0.12) / 2.4);
        const d = lerp(0.5, 2.6, k);
        b.g.position.set(Math.cos(b.a) * d, 0.02 + 0.02 * Math.abs(Math.sin(gt * 20 + i)), Math.sin(b.a) * d);
        b.g.rotation.y = -b.a + Math.PI / 2 + 0.2 * Math.sin(gt * 12 + i);
        b.g.visible = gt < shotStart('today');
      });
      if (name === 'wild') {
        camPos = [0.4, 3.6, 9.5]; camTgt = [-1.3, 0.9, 0];
        hud = { title: '祖先的窝', sub: 'W I L D   N E S T', count: Math.floor(laps), unit: '圈', lines: ['床：没有，只有草地', '草：一圈圈压平中'], tag: '自己铺床', tagCol: MINT };
        L(() => pill('没有现成的窝', 520, 760, 44, MINT, '#fff', lt - 1.2, 'left'));
        L(() => { const [x, y] = projW(0, 0.2, 0); pop('压平中…', x + 120, y + 70, 52, '#3f8f3a', lt - 3.0); });
        L(() => { if (lt > 9) pop('躺好了', 1180, 300, 70, PINK, lt - 9.2); });
      } else if (name === 'press') {
        camPos = [2.2, 2.0, 2.9]; camTgt = [0, 0.2, 0.1]; camera.fov = 42;
        L(() => pill('压平草', 1500, 200, 54, MINT, '#fff', lt - 0.3));
      } else if (name === 'pebble') {
        camPos = [-1.6, 2.2, 2.6]; camTgt = [0, 0.2, 0.3]; camera.fov = 44;
        L(() => pill('拨开石子和小树枝', 1460, 200, 54, ORANGE, '#fff', lt - 0.3));
      } else {
        camPos = [0.2, 2.2, 3.2]; camTgt = [0, 0, 0.6]; camera.fov = 44;
        L(() => pill('赶走虫子', 1500, 200, 54, RED, '#fff', lt - 0.3));
        L(() => { const [x, y] = proj(bugs[1].g, [0, 0.2, 0]); pop('快跑！', x, y - 40, 46, RED, lt - 0.8); });
      }
      if (name !== 'wild') L(() => pill('压平草 · 拨开石子 · 赶走虫子', 56, 120, 34, 'rgba(66,38,63,0.78)', '#fff', 1, 'left'));
      break;
    }
    case 'today': {     // 切回今天: 软垫上照样转圈
      room.visible = true;
      dog.root.visible = true;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.7, 3);
      const k = smooth((lt - 5.2) / 0.8);
      dog.root.position.y = BED_Y + drop(lt);
      dog.update(gt, { walk: 1 - k, lie: k, wag: 0.8, eyes: lt > 6.2 ? 'happy' : 'normal' });
      camPos = [-1.6, 3.0, 8.0]; camTgt = [0.9, 0.9, 0];
      hud = { title: '睡前转圈', sub: 'C I R C L E S', count: Math.floor(laps), unit: '圈', lines: ['床：软垫 ✓', '本能：还在 ✓'], tag: '祖传动作' };
      L(() => pill('睡软垫了，本能还在', 520, 760, 46, PINK, '#fff', lt - 0.8, 'left'));
      break;
    }
    case 'pen': {       // 小实验: 62 只狗, 两种地毯
      studio.visible = true; pen.visible = true; setSky('#c9b5f2', '#f3ecff');
      dog.root.position.set(FLAT_X + 0.4, drop(lt), 0.2); dog.root.rotation.y = 0.5 * Math.sin(lt * 0.8);
      dog.update(gt, { sniff: lt > 3 ? 0.7 : 0, pitch: 0.3, wag: 0.6, look: -0.5 });
      dog2.root.position.set(SHAG_X - 0.4, 0.2 + drop(lt - 0.3), 0.2); dog2.root.rotation.y = -0.5 * Math.sin(lt * 0.8);
      dog2.update(gt + 1, { sniff: lt > 3 ? 0.7 : 0, pitch: 0.3, wag: 0.6, tilt: 0.2, look: 0.5 });
      camPos = [0, 6.0, 9.6]; camTgt = [0, 1.3, 0.4];
      L(() => dogIcons(lt, smooth((lt - 4.2) / 1.0)));
      L(() => pill('62 只狗', 960, 175, 46, INK, '#fff', lt - 0.4));
      L(() => { const [x, y] = projW(FLAT_X, 0.1, 1.6); pill('平整薄地毯', x, y + 50, 42, SKY, '#fff', lt - 5.4); });
      L(() => { const [x, y] = projW(SHAG_X, 0.1, 1.6); pill('坑洼长毛地毯', x, y + 50, 42, PINK, '#fff', lt - 5.8); });
      L(() => pill('斯坦利·科伦的小实验', 56, 120, 34, 'rgba(66,38,63,0.78)', '#fff', lt - 0.2, 'left'));
      break;
    }
    case 'split': {     // 分屏: 左边直接趴, 右边先刨再转圈
      studio.visible = true; pen.visible = true; setSky('#c9b5f2', '#f3ecff');
      dog.root.position.set(FLAT_X, 0.04, 0); dog.root.rotation.y = 0.3;
      const k1 = smooth((lt - 1.4) / 0.8);
      dog.update(gt, { lie: bounce(clamp((lt - 1.4) / 0.8)), wag: 0.3, eyes: lt > 3 ? 'happy' : 'normal' });
      const digOn = lt > 1.0 && lt < 3.6 ? 1 : 0;
      let laps2 = 0;
      if (lt < 3.6) { dog2.root.position.set(SHAG_X, 0.05 + lump(0, 0.3) * 0.8, 0.3); dog2.root.rotation.y = -0.3; }
      else laps2 = circleAt(dog2, SHAG_X, 0.05 + lump(0, 0.3) * 0.8, 0.3, 0.36, lt - 3.6, 1.8, 3);
      const k2 = smooth((lt - 9.2) / 0.8);
      dog2.update(gt + 1, { dig: digOn, walk: lt > 3.6 ? 1 - k2 : 0, lie: bounce(clamp((lt - 9.2) / 0.8)), pitch: digOn ? 0.35 : 0, wag: 0.5, eyes: lt > 10.5 ? 'happy' : 'normal', worried: lt > 1 && lt < 3.6 });
      camPos = [0, 4.2, 9.4]; camTgt = [0, 0.6, 0];
      L(() => { ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - 4, 0, 8, H); });
      L(() => pill('平整地毯', W * 0.25, 120, 46, SKY, '#fff', lt - 0.2));
      L(() => pill('坑洼地毯', W * 0.75, 120, 46, PINK, '#fff', lt - 0.4));
      L(() => pop('直接趴下', W * 0.25, 260, 64, SKY, lt - 2.0));
      L(() => { if (lt < 3.6) pop('先刨几下…', W * 0.75, 260, 64, ORANGE, lt - 1.2); });
      L(() => { if (lt > 3.6) pop(`再转圈 ×${Math.min(3, Math.floor(laps2) + 1)}`, W * 0.75, 260, 64, PINK, lt - 3.8); });
      L(() => pill('地面越不平，越想先铺床', W / 2, 800, 44, LAV, '#fff', lt - 10.4));
      break;
    }
    case 'chart': {     // 柱状图: 约两成 vs 超过一半
      studio.visible = true; chart.visible = true; setSky('#a98ae0', '#e3d6fa');
      const g1 = 0.2 * 5 * back(clamp((lt - 0.8) / 1.0), 1.2), g2 = 0.55 * 5 * back(clamp((lt - 1.8) / 1.0), 1.2);
      bars[0].scale.y = Math.max(0.01, g1); bars[0].position.y = bars[0].scale.y / 2;
      bars[1].scale.y = Math.max(0.01, g2); bars[1].position.y = bars[1].scale.y / 2;
      dog.root.scale.setScalar(0.55); dog.root.position.set(-3.1, drop(lt), 0.6); dog.root.rotation.y = 0.5;
      dog.update(gt, { lie: 1, eyes: 'happy', wag: 0.3 });
      dog2.root.scale.setScalar(0.55); circleAt(dog2, 3.2, 0, 0.6, 0.2, lt, 1.3, 99); dog2.root.position.y = drop(lt - 0.2);
      dog2.update(gt + 1, { walk: 1, wag: 1, mouth: 'tongue' });
      camPos = [0, 2.6, 11.5]; camTgt = [0, 1.3, 0];
      L(() => { const [x, y] = proj(bars[0], [0, 0.5, 0]); pill('约两成转圈', x, y - 50, 44, SKY, '#fff', lt - 1.4); });
      L(() => { const [x, y] = proj(bars[1], [0, 0.5, 0]); pill('超过一半转圈', x, y - 50, 48, PINK, '#fff', lt - 2.6); });
      L(() => { const [x, y] = projW(-1.6, 0, 0.8); txt('平整地毯', x, y + 40, 36, INK, '#fff', 8); });
      L(() => { const [x, y] = projW(1.6, 0, 0.8); txt('坑洼地毯', x, y + 40, 36, INK, '#fff', 8); });
      L(() => pill('小规模测试 · 非期刊论文', 56, 120, 34, 'rgba(66,38,63,0.78)', '#fff', lt - 3.5, 'left'));
      L(() => pill('铺床可能不是唯一原因', W / 2, 820, 42, LAV, '#fff', lt - 11.5));
      break;
    }
    case 'safety': {    // 说法一: 睡前再看一眼四周, 闻一闻
      room.visible = true; hemi.color.set('#ffe9e0'); sun.color.set('#ffd9b0'); drawWindow(gt, 'day');
      const pause = Math.floor(lt / 3) % 2 === 1;   // 走一段 → 停下来看看闻闻
      const walkT = Math.floor(lt / 6) * 3 + (pause ? 3 : lt % 3);
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, walkT, 2.4, 99);
      dog.update(gt, { walk: pause ? 0 : 1, sniff: pause ? 1 : 0, yaw: pause ? 0.9 * Math.sin(lt * 2.2) : 0, look: pause ? Math.sin(lt * 2.2) : 0, wag: 0.3 });
      const orb = lt * 0.12;
      camPos = [Math.sin(orb) * 7.5 - 1.5, 1.8, Math.cos(orb) * 7.5]; camTgt = [-1.4, 0.9, 0];
      hud = { title: '睡前转圈', sub: 'S A F E T Y   C H E C K', count: Math.floor(laps), unit: '圈', lines: ['四周：看一眼', '气味：闻一闻'], tag: '说法一', tagCol: SKY };
      L(() => pill('说法一：睡前再看一眼四周', 520, 780, 44, SKY, '#fff', lt - 0.5, 'left'));
      L(() => { if (pause) { const [x, y] = proj(dog.headPivot, [0, 1.2, 0]); pop(lt % 6 < 4.5 ? '看看' : '嗅嗅', x, y, 60, INK, (lt % 3)); } });
      L(() => pill('证据更少', 1700, 220, 32, 'rgba(66,38,63,0.75)', '#fff', lt - 1.0));
      break;
    }
    case 'warm': {      // 说法二: 蜷成一团保暖, 窗外下雪
      room.visible = true; drawWindow(gt, 'cold'); setSky('#3e4f8f', '#8da4d8');
      hemi.color.set('#cfdcff'); hemi.groundColor.set('#8c7fb0'); hemi.intensity = 1.2; sun.color.set('#cfe0ff'); sun.intensity = 1.6;
      dog.root.position.set(0.15, BED_Y, 0.35); dog.root.rotation.y = 0.4 + 0.02 * Math.sin(gt);
      const c = smooth((lt - 1.5) / 2.0);
      dog.update(gt, { lie: 1, curl: c, eyes: lt > 3.6 ? 'closed' : 'normal', wag: 0.1 });
      const kk = smooth((lt - 1.8) / 2.6);
      camPos = [lerp(-1.6, 0.6, kk), lerp(2.4, 7.2, kk), lerp(7.8, 3.4, kk)]; camTgt = [lerp(1.4, 0.1, kk), lerp(1.8, 0.3, kk), lerp(-1.5, 0.1, kk)]; camera.fov = 36;
      L(() => pill('说法二：蜷起来保暖', 56, 120, 40, SKY, '#fff', lt - 0.4, 'left'));
      L(() => pill('鼻子埋进尾巴', 56, 230, 36, '#ffffff', INK, lt - 3.6, 'left'));
      L(() => pill('热量不容易散掉', 56, 320, 36, '#ffffff', INK, lt - 5.2, 'left'));
      L(() => pill('天冷蜷得更紧', 56, 410, 36, '#ffffff', INK, lt - 8.0, 'left'));
      L(() => { if (lt > 4.5) { const [x, y] = proj(dog.root, [0, 1.0, -0.3]); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(gt * 3); ctx.fillStyle = '#ffb36b'; ctx.beginPath(); ctx.ellipse(x, y, 260, 170, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; pop('暖暖的', x + 220, y - 140, 56, ORANGE, lt - 4.8); } });
      L(() => pop('❄', 1700, 230 + 10 * Math.sin(gt * 2), 90, '#8da4d8', lt - 0.3));
      break;
    }
    case 'compass': {   // 说法三: 地磁? 研究看的是上厕所
      studio.visible = true; compass.visible = true; setSky('#9ec3f2', '#eef4ff');
      compass.position.set(-1.3, 0, 0);
      needle.rotation.y = 0.6 * Math.sin(lt * 1.3) + 0.25 * Math.sin(lt * 4.1);
      qMark.position.set(0.2, 2.6 + 0.15 * Math.sin(gt * 2), 0); qMark.material.rotation = 0.15 * Math.sin(gt * 1.7);
      dog.root.position.set(1.8, drop(lt), 0.4); dog.root.rotation.y = -1.1;
      dog.update(gt, { lie: 0.45, tilt: 0.35 * Math.sin(lt * 1.1), yaw: -0.2, look: -0.6, worried: lt > 4, mouth: lt > 4 ? 'flat' : 'w', wag: 0.2 });
      camPos = [0, 3.6, 9]; camTgt = [0.2, 1.0, 0];
      L(() => pill('说法三：跟地球磁场有关？', 56, 120, 40, LAV, '#fff', lt - 0.4, 'left'));
      L(() => pill('那项研究看的是：上厕所时身体朝哪个方向', W / 2, 760, 40, '#ffffff', INK, lt - 5.5));
      L(() => pill('并没有研究趴下睡觉', W / 2, 850, 40, RED, '#fff', lt - 8.5));
      L(() => pop('先听听就好', 1540, 330, 64, LAV, lt - 11.5));
      break;
    }
    case 'toomuch': {   // 转太多: 蹲下又站起来, 趴不下去
      room.visible = true; hemi.color.set('#f6e4ec'); hemi.intensity = 1.3; sun.intensity = 1.9;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt * (1 + lt * 0.03), 1.3, 99);
      const bob = Math.max(0, Math.sin(lt * 1.3 - 1)) * (lt > 5 ? 0.65 : 0);
      dog.update(gt, { walk: 1 - bob, lie: bob, worried: true, wag: 0.1, mouth: 'flat', tilt: lt > 10 ? 0.25 : 0 });
      camPos = [1.8, 2.8, 8.4]; camTgt = [-0.9, 1.0, 0];
      hud = { title: '睡前转圈', sub: 'T O O   M A N Y ?', count: Math.floor(laps), unit: '圈', lines: ['1～4 圈：正常', '比平时多很多：留意'], tag: '要留意', tagCol: RED };
      const warns = [[2.8, '比平时转得多很多'], [5.5, '蹲下又站起来，趴不下去'], [9.0, '最近突然出现'], [11.0, '走路不稳 · 歪头 · 精神变差'], [14.5, '可能：关节/背疼，神经或耳朵问题']];
      warns.forEach(([t0, s], i) => L(() => pill(s, 56, 520 + i * 70, 32, i < 4 ? '#ffffff' : RED, i < 4 ? RED : '#fff', lt - t0, 'left')));
      L(() => { if (lt > 0.6 && lt < 3) pill('1～4 圈都正常', 1500, 220, 44, MINT, '#fff', lt - 0.6); });
      break;
    }
    case 'film': {      // 先录一段视频
      room.visible = true;
      const laps = circleAt(dog, 0, BED_Y, 0.15, 0.32, lt, 1.4, 99);
      dog.update(gt, { walk: 1, worried: true, wag: 0.2 });
      owner.root.position.set(-2.0, 0, 1.4); owner.root.rotation.y = 2.0; owner.update(gt, { phone: true, headYaw: 0, headPitch: 0.2 });
      camPos = [3.6, 3.0, 9.6]; camTgt = [-0.9, 1.4, 0.6];
      L(() => pill('① 先录一段视频', 1500, 220, 48, PINK, '#fff', lt - 0.5));
      L(() => { const [x, y] = proj(owner.root, [0.4, 2.6, 0.6]); pop('REC ●', x, y - 30, 44, RED, lt - 1.0); });
      break;
    }
    case 'vet': {       // 再带去给兽医看
      clinic.visible = true; hemi.color.set('#f2fffa');
      dog.root.position.set(0.2, 1.06, -0.6); dog.root.rotation.y = 0.3; dog.root.scale.setScalar(0.8);
      dog.update(gt, { lie: 0.4, wag: 0.6, yaw: 0.4, look: 0.5 });
      owner.root.position.set(-1.9, 0, 0.6); owner.root.rotation.y = 0.9; owner.update(gt, { phone: true, headYaw: 0.2 });
      vet.root.position.set(2.1, 0, 0.5); vet.root.rotation.y = -0.9; vet.update(gt, { nod: lt > 2.5, look: -0.6, point: lt > 4.5 });
      camPos = [0, 2.8, 8.6]; camTgt = [0, 1.6, 0];
      L(() => pill('② 带去给兽医看', 1360, 220, 48, MINT, '#fff', lt - 0.4));
      L(() => pill('别自己猜', 56, 120, 40, RED, '#fff', lt - 1.2, 'left'));
      L(() => pill('老年狗狗多注意', 56, 220, 38, '#ffffff', INK, lt - 4.4, 'left'));
      break;
    }
    case 'end': {       // 趴好后抬头看镜头, 慢拉远
      room.visible = true; hemi.color.set('#ffe6d6');
      dog.root.position.set(0.1, BED_Y, 0.2); dog.root.rotation.y = 0.15;
      dog.update(gt, { lie: 1, eyes: lt > 4 && lt < 9 ? 'happy' : 'normal', pitch: -0.15 + 0.05 * Math.sin(lt), wag: 0.9, look: 0, lookY: 0.4 });
      owner.root.position.set(1.9, 0, -1.2); owner.root.rotation.y = -0.4; owner.update(gt, { wave: lt > 6, headYaw: -0.2 });
      const pull = smooth(lt / 14);
      camPos = [lerp(-0.4, -1.2, pull), lerp(1.4, 2.8, pull), lerp(3.4, 8.6, pull)]; camTgt = [lerp(0.1, 0.9, pull), lerp(0.8, 1.3, pull), 0];
      hearts.forEach((h, i) => { h.visible = lt > 5; const u = (lt * 0.35 + i / 14) % 1; h.position.set(0.2 + Math.sin(i * 2.1) * 2.2 + 0.2 * Math.sin(lt * 2 + i), 0.6 + u * 3.5, 0.2 + Math.cos(i) * 0.8); h.scale.setScalar(0.4 * Math.sin(Math.PI * u) + 0.01); });
      L(() => { if (lt > 5.5) { const a = smooth((lt - 5.5) / 0.8); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.roundRect(1080, 210, 760, 380, 40); ctx.fill();
        txt('它只是在按祖传方法铺床', 1460, 300, 50, '#c23f74');
        txt('你家狗狗睡前转几圈？', 1460, 400, 54, INK);
        ctx.globalAlpha = a * clamp((lt - 6.6) / 0.4); txt('评论区告诉我 ↓', 1460, 500, 52, ORANGE); ctx.globalAlpha = 1; } });
      L(() => { if (lt > 10) pill('＋ 关注，一起读懂狗狗', 1460, 680, 40, PINK, '#fff', lt - 10); });
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { flop: 0 };
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i].t0) i--;
  const sh = SHOTS[i], name = sh.name, dur = sh.t1 - sh.t0, lt = gt - sh.t0;
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  // 镜头: 冲进去回弹 + 慢推 + 手持晃动
  const push = 1 - 0.06 * (lt / dur) - 0.14 * (1 - back(lt / 0.45));
  const shake = name === 'flop' && lt > 2.4 && lt < 2.9 ? 0.05 * (1 - (lt - 2.4) / 0.5) : 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(name === 'end' ? 1 : push));
  const amp = dir.length() * 0.012;
  pos.x += amp * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkle.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  sparkle.visible = petals.visible = true;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'title') {
    const a = back(lt / 0.5);
    ctx.save(); ctx.translate(560, 330); ctx.scale(a, a);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-480, -150, 960, 300, 40); ctx.fill();
    txt('狗狗睡前', 0, -58, 72, INK); txt('为什么要转几圈？', 0, 50, 84, ORANGE); ctx.restore();
    txt('它到底在转什么？', 560, 560, 60, '#fff', INK, 12);
  }
  if (name === 'flop') pop('它到底在转什么？', 400, 200, 66, INK, lt - 0.3);
    drawHUD(hud, lt);
  drawBanner(gt);
  drawDanmaku(gt);
  txt('动画演绎，仅供科普参考', W - 30, 44, 24, 'rgba(255,255,255,0.92)', 'rgba(66,38,63,0.6)', 5, 'right');
  drawCaption(gt);
  if (lt < 0.15 && i > 0) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 0.15)})`; ctx.fillRect(0, 0, W, H); }
  if (i === SHOTS.length - 1 && lt > dur - 0.8) { ctx.fillStyle = `rgba(255,255,255,${clamp((lt - dur + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return out.toDataURL('image/jpeg', 0.9);
};
window.READY = true;
