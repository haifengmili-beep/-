// 《狗狗为什么爱叼你的鞋和袜子》 3D 横屏版 — three.js 场景 + 2D 字幕/花字层. window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, rbox, mesh, box, heartTex, makeSparkles,
         makePerson, makeDog, makeSock, sockMat, makeSlipper, makeSneaker, makeTreat, makeRope } from './lib.js';

const W = 1920, H = 1080;
const FONT = '"WenQuanYi Zen Hei", "Noto Color Emoji", sans-serif';
await document.fonts.load(`80px "WenQuanYi Zen Hei"`, '狗');
const INK = '#42263f', PINK = '#e8588a', MINT = '#2ea47c', SKY = '#468cd6', LAV = '#8464c4', RED = '#e8434f', ORANGE = '#f08a3c';

// ------------------------------------------------------------------ 时间线 (按脚本分镜表)
// [开始, 时长, 名字, 花字, 指数起, 指数止, HUD行1, HUD行2, 标签, 标签色]
const SHOTS = [
  [0, 6, 'grab', '', 0, 15, '目标：刚脱的袜子', '状态：已叼走', '袜子失踪 1只', PINK],
  [6, 7, 'chase', '你越追，它越开心', 15, 30, '主人：在追', '狗狗：超开心', '追逐中', PINK],
  [13, 12, 'sniff', '上面全是你的味道', 30, 45, '原因①：你的味道', '鼻子：全力工作', '+味道', PINK],
  [25, 20, 'mri', '埃默里大学研究：12只狗，熟人的气味反应最强', 45, 55, '研究：12只狗', '熟人气味：反应最强', '+研究', LAV],
  [45, 13, 'game', '叼袜子 = 追逐游戏开始', 55, 65, '原因②：追逐游戏', '主人注意力：100%', '+追逐', PINK],
  [58, 10, 'loop', '行为学上叫“强化”', 65, 75, '行为学：强化', '越追越来劲', '+强化', PINK],
  [68, 10, 'puppy', '软、有弹性、好咬', 75, 82, '原因③：软、好咬', '换牙期：特别爱咬', '+好咬', PINK],
  [78, 9, 'retriever', '寻回犬天生爱叼', 82, 88, '寻回犬：天生爱叼', '叼着：很满足', '+天性', PINK],
  [87, 9, 'mood', '太兴奋 · 太无聊', 88, 95, '太兴奋 / 太无聊', '正在找“玩具”', '+情绪', PINK],
  [96, 21, 'danger', '怀疑吞了袜子？尽快去宠物医院', 95, 99, '警告：别吞下去', '呕吐/不吃/没精神', '⚠ 尽快就医', RED],
  [117, 10, 'tidy', '第一招：收好鞋袜', 99, 70, '第一招：收好鞋袜', '脏衣篮：带盖', '- 收好', MINT],
  [127, 15, 'trade', '第二招：用零食交换，别追', 70, 40, '第二招：零食交换', '别追，别打骂', '- 交换', MINT],
  [142, 18, 'tug', '第三招：给它能咬的拔河绳', 40, 10, '第三招：拔河绳', '说“放下”就松口', '- 拔河', MINT],
  [160, 10, 'end', '你家狗最爱叼什么？评论区告诉我', 10, 0, '袜子：安全', '狗狗：很满足', '♥ 读懂狗狗', MINT],
];
const DUR = 170;
const CUTS = [...SHOTS.map(s => s[0]).slice(1), 91.5];
// 段落小标题卡
const CARDS = [[13, '原因 ①', '上面全是你的味道'], [45, '原因 ②', '你一追，它就更来劲'], [68, '原因 ③', '软、好咬，还有天性和情绪'],
  [96, '注意！', '叼可以，吞下去就危险'], [117, '怎么办？', '三招改掉偷袜子']];
// 口播字幕 (逐段, 每段内按字数分配时长)
const SUBS = [
  [0, 13, [['你是不是也遇到过：', 'Ever had this happen?'], ['刚脱下来的袜子，一转眼就不见了', 'The sock you just took off vanishes in a blink.'],
    ['回头一看，狗狗叼着它满屋跑', 'Then you spot your dog racing around with it,'], ['你越追它跑得越欢？', 'and the more you chase, the happier it runs?'],
    ['今天就来说说', "So today, let's talk about"], ['狗狗为什么偏偏爱叼你的鞋和袜子', 'why dogs love to grab your shoes and socks.']]],
  [13, 45, [['第一个原因，是上面全是你的味道', "Reason 1: they're full of your scent."], ['穿过的袜子和鞋', 'Worn socks and shoes'],
    ['是家里沾你气味最浓的东西之一', 'are among the things at home that smell most like you.'], ['而狗狗主要靠鼻子认识世界', 'And dogs get to know the world mainly by nose.'],
    ['美国埃默里大学做过一项研究', 'Researchers at Emory University in the US'], ['让12只狗在清醒状态下', 'had 12 dogs, fully awake,'],
    ['做脑部核磁共振', 'lie in an MRI scanner'], ['分别闻不同人和狗的气味', 'and sniff the scents of different people and dogs.'],
    ['结果大脑里和“期待好事”有关的区域', 'A brain area linked to expecting good things'], ['对熟悉的人的气味反应最强', "responded most to a familiar person's scent,"],
    ['哪怕那个人根本不在场', "even though that person wasn't there."], ['研究者认为', 'The researchers think'],
    ['狗狗不光认得熟人的气味', "dogs don't just recognize familiar scents —"], ['还对它有好的联想', 'they link them with good things.']]],
  [45, 68, [['第二个原因，其实是你教出来的', 'Reason 2: you actually taught it.'], ['狗狗叼起一只袜子', 'When a dog picks up a sock,'],
    ['大多数人会喊它、追它、伸手去抢', 'most people shout, chase it and grab for it.'], ['在狗狗看来，这就是一场追逐游戏', "To the dog, that's a game of chase,"],
    ['而且主人的注意力全在它身上', 'and all your attention is on it.'], ['一个动作只要能换来好玩的结果', 'If an action leads to something fun,'],
    ['它就会越做越多', 'the dog will do it more and more.'], ['行为学上叫“强化”', 'Behavior science calls this "reinforcement".'],
    ['所以有的狗专挑你忙着、', "That's why some dogs choose the moments"], ['没空理它的时候去叼袜子', "when you're too busy for them to steal a sock."]]],
  [68, 96, [['还有几个原因', 'There are a few more reasons.'], ['袜子又软又有弹性，咬起来很舒服', 'Socks are soft and stretchy — nice to chew.'],
    ['换牙期的小狗', 'Teething puppies'], ['本来就爱用嘴到处探索', 'explore everything with their mouths anyway.'],
    ['金毛、拉布拉多这类寻回犬', 'Retrievers like Goldens and Labradors'], ['祖上就是被培育来帮猎人叼回猎物的', 'were bred to carry game back for hunters,'],
    ['嘴里叼着东西会让它们很满足', 'so holding something in their mouth feels satisfying.'], ['有的狗在你回家时会叼只鞋来迎接你', 'Some dogs greet you at the door with a shoe.'],
    ['常见的解释是它太兴奋了', "A common explanation: it's overexcited,"], ['嘴里咬个东西能让自己平静一点', 'and holding something helps it calm down.'],
    ['再就是无聊', "Then there's boredom."], ['运动和动脑不够的狗', 'Dogs without enough exercise and brain work'],
    ['更容易自己找“玩具”', 'are more likely to find their own "toys".']]],
  [96, 117, [['叼着玩问题不大', 'Carrying a sock around is mostly fine.'], ['要警惕的是吞下去', 'The real worry is swallowing it.'],
    ['兽医提醒，狗狗吞袜子并不少见', "Vets say dogs swallowing socks isn't rare."], ['袜子可能卡在肠胃里', 'A sock can get stuck in the stomach or intestines,'],
    ['小狗和拉布拉多尤其多见', 'especially in puppies and Labradors.'], ['如果你怀疑它吞了袜子', 'If you think your dog swallowed a sock,'],
    ['或者它反复呕吐、不吃东西、没精神', "or it keeps vomiting, won't eat, or seems listless,"], ['别在家等它自己排出来', "don't wait at home for it to pass,"],
    ['也别自己催吐', "and don't make it vomit yourself."], ['尽快带去宠物医院', 'Get to a vet as soon as possible.']]],
  [117, 160, [['想改掉这个习惯，记住三件事', 'To break the habit, remember three things.'], ['第一，把鞋袜收好', 'One: put shoes and socks away.'],
    ['脏袜子放进带盖的脏衣篮', 'Dirty socks go in a laundry basket with a lid.'], ['它拿不到，就没机会练', "If it can't reach them, it can't practice."],
    ['第二，它叼着袜子时别追也别打骂', "Two: when it has a sock, don't chase or scold."], ['拿一块它爱吃的零食到它鼻子前换', 'Hold a favorite treat at its nose to trade.'],
    ['它一松口就说“放下”，再给零食', 'The moment it lets go, say "drop", then give the treat.'], ['如果它护着袜子冲你低吼', 'If it guards the sock and growls at you,'],
    ['别硬抢，先用交换的办法', "don't force it — trade first."], ['情况严重就找训练师', "If it's serious, get a trainer."],
    ['第三，给它一个可以光明正大', 'Three: give it something it is allowed'], ['叼和咬的东西，比如拔河绳玩具', 'to carry and chew, like a tug rope toy.'],
    ['英国有研究让14只金毛和人玩拔河', 'A UK study had 14 Golden Retrievers play tug with people.'], ['不管狗赢还是输', 'Whether the dog won or lost,'],
    ['都没有变得更“霸道”', 'it did not become more "dominant",'], ['玩完以后反而更专注地听指令', 'and afterwards it paid closer attention to commands.'],
    ['玩的时候定好规则：', 'Set rules when you play:'], ['你说开始才开始', 'it starts only when you say so,'],
    ['说“放下”它松口就给奖励', 'and when it lets go on "drop", reward it.']]],
  [160, 170, [['你家狗狗最爱叼的是袜子、拖鞋', 'Is your dog into socks, slippers,'], ['还是什么奇怪的东西？', 'or something stranger?'],
    ['评论区告诉我', 'Tell me in the comments.'], ['关注我，一起读懂狗狗', "Follow me and let's understand dogs together."]]],
];
const SUBT = SUBS.map(([s, e, lines]) => {   // 每行的开始时间
  const tot = lines.reduce((a, l) => a + l[0].length + 3, 0), span = e - s - 0.5;
  let acc = s + 0.25; return lines.map(l => { const t0 = acc; acc += span * (l[0].length + 3) / tot; return [t0, acc]; });
});
const subAt = (sec, line) => SUBT[sec][line][0];
const DANMAKU_A = ['我家狗一模一样', '越追越来劲哈哈', '袜子：救命', '主人追不上', '哈哈哈哈哈', '+1', '狗：来追我呀', '破案了', '每天上演', '我家的专叼拖鞋', '真的越追越开心', 'awsl'];
const DANMAKU_B = ['我家狗叼拖鞋', '专叼内裤哈哈', '遥控器！', '袜子失踪案破了', '原来是喜欢我的味道', '学到了', '拔河绳安排上', '纸巾！', '毛绒玩具', '我家叼鞋垫', '涨知识了', '哈哈哈哈'];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 900);
const scene = new THREE.Scene();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.18, 0.5, 1.0));
composer.addPass(new OutputPass());
const out = document.getElementById('out'); const ctx = out.getContext('2d');

const hemi = new THREE.HemisphereLight('#fff2f6', '#c99bb8', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0e0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0); scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 8; c.bottom = -8; c.near = 0.5; c.far = 40; }
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#79b6f0') }, bot: { value: new THREE.Color('#cfe6fb') } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top, bot; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.1, 0.45, vP.y)), 1.0); }`,
}));
scene.add(skyDome);
const setSky = (a, b) => { skyDome.material.uniforms.top.value.set(a); skyDome.material.uniforms.bot.value.set(b); };

// ------------------------------------------------------------------ 房间: 粉紫墙 + 焦糖木地板 + 窗外马卡龙小城
const room = new THREE.Group(); scene.add(room);
let doorPanel, cabDoors = [], basketLid, curtains = [];
{
  const plank = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d49a70'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < h; y += 64) { g.fillStyle = `rgba(150,90,60,${0.15 + r() * 0.15})`; g.fillRect(0, y, w, 4); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(r() * w, y + 10 + r() * 40, 80 + r() * 120, 3); } }
  });
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(4, 3);
  const floor = mesh(new THREE.PlaneGeometry(24, 18), std('#ffffff', { map: plank }), false, true); floor.rotation.x = -Math.PI / 2; room.add(floor);
  const backW = mesh(new THREE.PlaneGeometry(24, 10), std('#f2a7c3'), false, true); backW.position.set(0, 5, -3.4); room.add(backW);
  const skirting = box(24, 0.18, 0.06, '#ffffff', 0.02); skirting.position.set(0, 0.09, -3.36); room.add(skirting);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(14, 10), std('#b99ae6'), false, true); sw.rotation.y = -sx * Math.PI / 2; sw.position.set(sx * 7.2, 5, 3.6); room.add(sw); }
  // 窗户 + 窗帘
  const skyline = canvasTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6f5'); gr.addColorStop(1, '#d9ecfb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(9), cols = ['#f39cb4', '#9cbcf0', '#f6cf78', '#89cfa6', '#bba3ea'];
    for (let x = 0; x < w; x += 46) { const bh = 90 + r() * 200; g.fillStyle = cols[(x / 46) % 5 | 0]; g.fillRect(x, h - bh, 42, bh);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let wy = h - bh + 14; wy < h - 10; wy += 26) for (let wx = x + 6; wx < x + 36; wx += 14) g.fillRect(wx, wy, 7, 12); }
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: skyline })); glass.position.set(2.4, 3.3, -3.38); room.add(glass);
  for (const [w, h, x, y] of [[2.9, 0.16, 2.4, 4.3], [2.9, 0.16, 2.4, 2.3], [0.16, 2.1, 1.0, 3.3], [0.16, 2.1, 3.8, 3.3], [0.1, 1.9, 2.4, 3.3]]) {
    const f = box(w, h, 0.14, '#ffffff', 0.03); f.position.set(x, y, -3.33); room.add(f);
  }
  for (const sx of [-1, 1]) { const c = box(0.5, 2.5, 0.08, '#fff3a8', 0.04); c.position.set(2.4 + sx * 1.75, 3.25, -3.25); room.add(c); curtains.push(c); }
  // 门 (左边), 门开了露出亮亮的走廊
  const doorway = mesh(new THREE.PlaneGeometry(1.5, 3.5), new THREE.MeshBasicMaterial({ color: '#fff4d2' }), false, false); doorway.position.set(-5.4, 1.75, -3.37); room.add(doorway);
  for (const [w, h, x, y] of [[1.8, 0.16, -5.4, 3.55], [0.16, 3.6, -6.22, 1.8], [0.16, 3.6, -4.58, 1.8]]) { const f = box(w, h, 0.16, '#ffffff', 0.03); f.position.set(x, y, -3.3); room.add(f); }
  doorPanel = new THREE.Group(); doorPanel.position.set(-6.12, 0, -3.3); room.add(doorPanel);
  const dp = box(1.42, 3.42, 0.1, '#ffd9a8', 0.03); dp.position.set(0.72, 1.73, 0); doorPanel.add(dp);
  for (const y of [0.9, 2.5]) { const pnl = box(1.0, 1.1, 0.04, '#ffe7c7', 0.02); pnl.position.set(0.72, y, 0.06); doorPanel.add(pnl); }
  const knob = mesh(new THREE.SphereGeometry(0.07, 12, 8), std('#f2c14e', { metalness: 0.4, roughness: 0.3 })); knob.position.set(1.25, 1.7, 0.1); doorPanel.add(knob);
  // 鞋柜
  const cab = box(1.6, 1.2, 0.8, '#c9b3f0', 0.06); cab.position.set(-3.3, 0.6, -2.85); room.add(cab);
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(-3.3 + sx * 0.78, 0.6, -2.43); room.add(piv);
    const d = box(0.76, 1.08, 0.05, '#b79be8', 0.03); d.position.x = -sx * 0.38; piv.add(d);
    const h = box(0.05, 0.22, 0.05, '#ffffff', 0.02); h.position.set(-sx * 0.66, 0.1, 0.05); piv.add(h);
    piv.userData.sx = sx; cabDoors.push(piv);
  }
  const s1 = makeSneaker('#f39cb4'); s1.position.set(-3.6, 1.2, -2.8); s1.rotation.y = 0.3; room.add(s1);
  // 沙发
  const sofaM = std('#e8676f');
  const sb = box(3.0, 0.7, 1.2, sofaM, 0.12); sb.position.set(-0.3, 0.45, -2.6); room.add(sb);
  const sr = box(3.0, 1.0, 0.4, sofaM, 0.12); sr.position.set(-0.3, 1.2, -3.1); room.add(sr);
  for (const x of [-1.85, 1.25]) { const a = box(0.4, 1.1, 1.2, sofaM, 0.12); a.position.set(x, 0.55, -2.6); room.add(a); }
  for (const x of [-1.0, 0.4]) { const c = box(1.2, 0.25, 1.0, '#f39aa0', 0.1); c.position.set(x, 0.92, -2.5); room.add(c); }
  // 带盖脏衣篮
  const weave = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#9fd6c8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) g.fillRect(x, y, 16, 8); });
  weave.wrapS = THREE.RepeatWrapping;
  const bask = mesh(new THREE.CylinderGeometry(0.55, 0.48, 1.0, 24, 1, true), std('#ffffff', { map: weave, side: THREE.DoubleSide })); bask.position.set(3.4, 0.5, -2.3); room.add(bask);
  const bbot = mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24), std('#7fc1b1')); bbot.position.set(3.4, 0.02, -2.3); room.add(bbot);
  basketLid = new THREE.Group(); basketLid.position.set(3.4, 1.0, -2.85); room.add(basketLid);
  const lid = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 24), std('#7fc1b1')); lid.position.set(0, 0.04, 0.55); basketLid.add(lid);
  const lk = box(0.2, 0.08, 0.08, '#ffffff', 0.03); lk.position.set(0, 0.11, 0.55); basketLid.add(lk);
  // 绿植 + 地毯
  const pot = box(0.6, 0.6, 0.6, '#ec8a74', 0.06); pot.position.set(5.2, 0.3, -2.6); room.add(pot);
  for (let i = 0; i < 7; i++) { const l = box(0.14, 0.95, 0.14, '#5aae73', 0.04); l.position.set(5.05 + i * 0.05, 0.95, -2.6); l.rotation.z = -0.7 + i * 0.23; room.add(l); }
  const rug = mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48), std('#f7c1d3'), false, true); rug.scale.set(1.6, 1, 1); rug.position.set(0.2, 0.015, 0.7); room.add(rug);
  // 墙上挂的骨头画框
  const frame = box(1.1, 0.8, 0.06, '#ffffff', 0.03); frame.position.set(-1.0, 3.4, -3.35); room.add(frame);
  const pic = mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(180, 120, (g) => {
    g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 180, 120); g.fillStyle = '#f0ae68';
    g.fillRect(50, 52, 80, 18); for (const [x, y] of [[50, 50], [50, 72], [130, 50], [130, 72]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  }) }));
  pic.position.set(-1.0, 3.4, -3.31); room.add(pic);
}
const stage = mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.4, 64), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);
// 核磁共振仪 (示意)
const mri = new THREE.Group(); scene.add(mri);
const mriGlow = mesh(new THREE.TorusGeometry(0.86, 0.05, 12, 64), new THREE.MeshBasicMaterial({ color: '#8fe8ff' }), false, false);
{
  const ring = mesh(new THREE.TorusGeometry(1.15, 0.3, 24, 64), std('#ffffff', { roughness: 0.4 })); ring.scale.z = 1.6; mri.add(ring);
  mriGlow.position.z = 0.42; mri.add(mriGlow);
  const base = box(1.2, 0.5, 0.9, '#ffffff', 0.08); base.position.set(0, -1.2, 0); mri.add(base);
  const bed = box(1.3, 0.3, 3.2, '#e9e3ff', 0.08); bed.position.set(0, -0.95, -1.0); mri.add(bed);
  const legB = box(0.9, 0.7, 0.6, '#ffffff', 0.06); legB.position.set(0, -1.35, -2.2); mri.add(legB);
  const pad = box(1.1, 0.12, 2.6, '#9fd6c8', 0.05); pad.position.set(0, -0.75, -1.0); mri.add(pad);
}
mri.position.set(-2.3, 1.45, 0.4);
const puffs = []; for (let i = 0; i < 10; i++) { const p = mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), false, false); scene.add(p); puffs.push(p); }

// ------------------------------------------------------------------ 角色 + 道具
const dog = makeDog(); scene.add(dog.root);
const girl = makePerson(); scene.add(girl.root);
const sockHeld = makeSock(); dog.hold.add(sockHeld);
const slipperHeld = makeSlipper(); slipperHeld.rotation.y = Math.PI / 2; slipperHeld.position.y = -0.02; dog.hold.add(slipperHeld);
const sockA = makeSock(), sockB = makeSock(), sockG = makeSock(); scene.add(sockA, sockB, sockG);
const stretch = mesh(rbox(1, 1, 1, 0.3), sockMat); scene.add(stretch);
const stretchToe = mesh(rbox(0.2, 0.15, 0.2, 0.05), std('#ff8fb1')); scene.add(stretchToe);
const shoe1 = makeSneaker('#7fb6ec'), shoe2 = makeSneaker('#7fb6ec'); scene.add(shoe1, shoe2);
const slipperF = makeSlipper(); scene.add(slipperF);
const treat = makeTreat(); scene.add(treat);
const rope = makeRope(); scene.add(rope.root);
const hearts = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); scene.add(s); hearts.push(s); }
const sparkRoom = makeSparkles(110, [18, 8, 12], '#fff4fa', 0.9, 7, 0.12); scene.add(sparkRoom);
const petals = makeSparkles(60, [18, 9, 12], '#ff9fc2', 1.1, 11, -0.35); scene.add(petals);

// ------------------------------------------------------------------ 2D 叠加层
function txt(s, x, y, size, fill, stroke = null, sw = 0, align = 'center') {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function pill(s, x, y, size, bg, fg = '#fff', age = 1, until = 1e9) {
  if (age < 0 || age > until + 0.25) return;
  const out_ = age > until ? 1 - (age - until) / 0.25 : 1;
  size = Math.max(4, size * back(age / 0.35) * out_); y += 5 * Math.sin(age * 3);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.1;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
  txt(s, x, y + 2, size, fg);
}
function pop(s, x, y, size, col, age, until = 1e9) {
  if (age < 0 || age > until + 0.25) return;
  const k = age > until ? 1 - (age - until) / 0.25 : 1;
  txt(s, x, y + 4 * Math.sin(age * 4), Math.max(4, size * back(age / 0.3) * k), col, '#ffffff', 10);
}
function bubble(s, x, y, size, age, until = 1e9, col = INK) {   // 对话气泡 (尾巴朝下)
  if (age < 0 || age > until + 0.25) return;
  const k = (age > until ? 1 - (age - until) / 0.25 : 1) * back(age / 0.3);
  y = Math.max(y, 250);
  ctx.save(); ctx.translate(x, y + 4 * Math.sin(age * 3)); ctx.scale(k, k);
  ctx.font = `${size}px ${FONT}`; const w = ctx.measureText(s).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h - 22, w, h, 22); ctx.moveTo(-14, -24); ctx.lineTo(0, 0); ctx.lineTo(14, -24); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, -28, 24, 8);
  txt(s, 0, -h / 2 - 20, size, col); ctx.restore();
}
const v3 = new THREE.Vector3();
function proj(obj, off = [0, 0, 0]) { v3.set(...off); obj.updateWorldMatrix(true, false); obj.localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function projP(p) { v3.copy(p).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
function drawSockIcon(x, y, s, a = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(10, -26); ctx.lineTo(10, 8); ctx.lineTo(26, 8); ctx.quadraticCurveTo(32, 20, 22, 26); ctx.lineTo(-6, 26); ctx.quadraticCurveTo(-12, 22, -10, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff8fb1'; ctx.fillRect(-9, -18, 18, 5); ctx.fillRect(-9, -8, 18, 5);
  ctx.restore();
}
function drawHeart(x, y, s, col = '#ff6f9e') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 30);
  ctx.bezierCurveTo(-60, -10, -30, -50, 0, -20); ctx.bezierCurveTo(30, -50, 60, -10, 0, 30); ctx.fill(); ctx.restore();
}

function drawHUD(sh, lt) {
  const [, dur, , , v0, v1, l1, l2, tag, tc] = sh;
  const v = Math.round(lerp(v0, v1, smooth(clamp(lt / (dur * 0.8)))));
  const x = 40, y = 70;
  txt('偷袜子指数', x, y, 40, '#fff', INK, 8, 'left');
  txt('S O C K   T H I E F   I N D E X', x, y + 34, 16, '#fff', INK, 4, 'left');
  const ns = 92 * (0.7 + 0.3 * back(lt / 0.4));
  const col = v >= 90 ? '#ffd1d6' : '#fff';
  txt(String(v), x, y + 112, ns, col, INK, 10, 'left');
  ctx.font = `${ns}px ${FONT}`; const w = ctx.measureText(String(v)).width;
  txt('%', x + w + 10, y + 130, 40, '#fff', INK, 8, 'left');
  // 指数条
  ctx.fillStyle = 'rgba(66,38,63,0.55)'; ctx.beginPath(); ctx.roundRect(x, y + 168, 300, 16, 8); ctx.fill();
  ctx.fillStyle = v >= 90 ? RED : v > 50 ? ORANGE : MINT; ctx.beginPath(); ctx.roundRect(x, y + 168, Math.max(16, 3 * v), 16, 8); ctx.fill();
  [l1, l2].forEach((l, i) => txt(l, x, y + 214 + i * 38, 28, '#fff', INK, 7, 'left'));
  const pulse = tc === RED ? 1 + 0.06 * Math.sin(lt * 8) : 1;
  ctx.save(); ctx.translate(x + 110, y + 312); ctx.scale(pulse, pulse);
  ctx.fillStyle = tc; ctx.beginPath(); ctx.roundRect(-110, -23, 220, 46, 23); ctx.fill();
  txt(tag, 0, 1, 28, '#fff'); ctx.restore();
}
function drawFlower(sh, lt, gt) {
  const s = sh[3]; if (!s) return;
  const card = CARDS.find(c => Math.abs(c[0] - sh[0]) < 0.01);
  const age = lt - (card ? 1.4 : 0.35);
  if (age < 0) return;
  let fs = 50; ctx.font = `${fs}px ${FONT}`;
  while (ctx.measureText(s).width > 1200) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
  const k = back(age / 0.4), wv = ctx.measureText(s).width + fs * 1.4;
  const x = 1060, y = 118 + 5 * Math.sin(gt * 2.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.012);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-wv / 2 + 8, -fs * 0.85 + 8, wv, fs * 1.7, 22); ctx.fill();
  ctx.fillStyle = sh[9] === RED ? RED : sh[9] === MINT ? MINT : PINK; ctx.beginPath(); ctx.roundRect(-wv / 2, -fs * 0.85, wv, fs * 1.7, 22); ctx.fill();
  txt(s, 0, 3, fs, '#ffffff'); ctx.restore();
}
function drawCard(gt) {
  for (const [t0, a, b] of CARDS) {
    const u = gt - t0; if (u < 0 || u > 1.4) continue;
    const k = u < 1.1 ? back(u / 0.35) : 1 - smooth((u - 1.1) / 0.3);
    ctx.save(); ctx.translate(960, 470); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(66,38,63,0.35)'; ctx.beginPath(); ctx.roundRect(-470 + 10, -120 + 12, 940, 240, 40); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-470, -120, 940, 240, 40); ctx.fill();
    const c = a === '注意！' ? RED : a === '怎么办？' ? MINT : PINK;
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-110, -150, 220, 64, 32); ctx.fill();
    txt(a, 0, -117, 38, '#fff'); txt(b, 0, 20, 70, INK); ctx.restore();
  }
}
function drawSubs(gt) {
  for (let si = 0; si < SUBS.length; si++) {
    const lines = SUBS[si][2];
    for (let li = 0; li < lines.length; li++) {
      const [t0, t1] = SUBT[si][li]; if (gt < t0 || gt >= t1) continue;
      const [zh, en] = lines[li], u = gt - t0;
      let fs = 58; ctx.font = `${fs}px ${FONT}`; while (ctx.measureText(zh).width > 1500) { fs -= 2; ctx.font = `${fs}px ${FONT}`; }
      txt(zh, 960, 948, Math.max(8, fs * (0.85 + 0.15 * back(u / 0.25))), '#ffe14a', '#5a2e48', 13);
      if (u > 0.12) txt(en, 960, 1014, 26, '#ffffff', INK, 6);
    }
  }
}
function drawDanmaku(gt, start, end, list, seed, y0 = 460) {
  if (gt < start || gt > end) return;
  const dens = clamp((gt - start) / 1.5) * clamp((end - gt) / 1.0), r = rng(seed);
  const cols = ['#ffffff', '#ffe98f', '#a9e4ff', '#ffb3cf', '#bdf7c6'];
  for (let i = 0; i < 24; i++) {
    const t0 = start + (r() * (end - start + 2) - 2), sp = 380 + r() * 200, y = y0 + Math.floor(r() * 5) * 60;
    const col = cols[Math.floor(r() * 5)], s = list[Math.floor(r() * list.length)], keep = r() <= dens;
    const x = W - (gt - t0) * sp;
    if (x < -500 || x > W || !keep) continue;
    txt(s, x, y, 40, col, INK, 6, 'left');
  }
}

// ------------------------------------------------------------------ 竖屏版排版 (1080×1920, 横屏画面放中间)
const PW = 1080, PH = 1920, FH = Math.round(PW * H / W), FY = Math.round((PH - FH) / 2 - 40);
const port = document.createElement('canvas'); port.width = PW; port.height = PH;
const pctx = port.getContext('2d');
function ptxt(s, x, y, size, fill, stroke = null, sw = 0) {
  pctx.font = `${size}px ${FONT}`; pctx.textAlign = 'center'; pctx.textBaseline = 'middle'; pctx.lineJoin = 'round';
  if (stroke) { pctx.strokeStyle = stroke; pctx.lineWidth = sw; pctx.strokeText(s, x, y); }
  pctx.fillStyle = fill; pctx.fillText(s, x, y);
}
function drawPortraitText(gt) {
  const k = 0.9 + 0.1 * back(gt / 0.6);
  pctx.save(); pctx.translate(540, 0);
  ptxt('狗狗为什么', 0, FY - 390, 112 * k, '#ffffff', '#ffffff', 5);
  ptxt('爱叼你的鞋和袜子', 0, FY - 255, 112 * k, '#ffffff', '#ffffff', 5);
  ptxt('3个原因 + 3招改掉偷袜子', 0, FY - 110, 58, '#ffe14a', '#ffe14a', 2);
  pctx.restore();
  // 下方字幕 (跟口播同步)
  for (let si = 0; si < SUBS.length; si++) {
    const lines = SUBS[si][2];
    for (let li = 0; li < lines.length; li++) {
      const [t0, t1] = SUBT[si][li]; if (gt < t0 || gt >= t1) continue;
      const [zh, en] = lines[li];
      let fs = 64; pctx.font = `${fs}px ${FONT}`; while (pctx.measureText(zh).width > 1000) { fs -= 2; pctx.font = `${fs}px ${FONT}`; }
      ptxt(zh, 540, FY + FH + 110, fs, '#ffffff', '#ffffff', 2);
      ptxt(en, 540, FY + FH + 190, 30, '#bdbdbd');
    }
  }
  ptxt('动画演绎，仅供科普参考', 540, PH - 140, 30, '#8a8a8a');
  if (gt >= 142.8 && gt < 160) {
    const u = gt - 142.8, k = back(u / 0.4) * (1 + 0.04 * Math.sin(gt * 5));
    pctx.save(); pctx.translate(540, FY + FH + 330); pctx.scale(k, k);
    pctx.fillStyle = PINK; pctx.beginPath(); pctx.roundRect(-330, -50, 660, 100, 50); pctx.fill();
    ptxt('同款拔河绳 · 橱窗有售', 0, 3, 54, '#ffffff'); pctx.restore();
  }
}

// 橱窗提示: 同款拔河绳 · 橱窗有售 (只放橱窗, 不挂小黄车)
function shopBadge(x, y, age, gt) {
  if (age < 0) return;
  const k = back(age / 0.4);
  ctx.save(); ctx.translate(x, y + 6 * Math.sin(gt * 2.4)); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(66,38,63,0.3)'; ctx.beginPath(); ctx.roundRect(-175 + 6, -78 + 8, 350, 156, 28); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-175, -78, 350, 156, 28); ctx.fill();
  ctx.strokeStyle = PINK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-175, -78, 350, 156, 28); ctx.stroke();
  // 小购物袋图标
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(-150, -36, 64, 60, 10); ctx.fill();
  ctx.strokeStyle = PINK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-118, -36, 16, Math.PI, 0); ctx.stroke();
  // 迷你拔河绳
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f2bd1c' : '#ffd23a'; ctx.fillRect(-146 + i * 8, -6 + 4 * Math.sin(i + gt * 4), 8, 8); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-92, -2 + 4 * Math.sin(6 + gt * 4), 8, 0, 7); ctx.fill();
  txt('同款拔河绳', 40, -26, 38, INK);
  const p = 1 + 0.06 * Math.sin(gt * 6);
  ctx.save(); ctx.translate(40, 30); ctx.scale(p, p);
  ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(-110, -24, 220, 48, 24); ctx.fill();
  txt('橱窗有售 →', 0, 2, 32, '#ffffff'); ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ 每个镜头
let labels = [];
const L = fn => labels.push(fn);
const DS = 0.8;   // 狗的默认大小
const drop = lt => (1 - bounce(lt / 0.7)) * 5;
const layFlat = (o, x, z, ry = 0) => { o.visible = true; o.position.set(x, 0.065, z); o.rotation.set(0, ry, Math.PI / 2); };
function heartsAt(cx, cy, cz, lt, spread = 1.2, n = 12, sz = 0.3) {
  hearts.forEach((h, i) => { if (i >= n) return; h.visible = true; const u = (lt * 0.45 + i / n) % 1;
    h.position.set(cx + Math.sin(i * 2.1) * spread + 0.15 * Math.sin(lt * 2 + i), cy + u * 2.6, cz + Math.cos(i * 1.3) * 0.4); h.scale.setScalar(sz * Math.sin(Math.PI * u) + 0.01); });
}
function setRope(p0, p1, sag, t, wig) { rope.root.visible = true; rope.set(p0, p1, sag, t, wig); }

function setup(name, lt, dur, gt) {
  room.visible = true; stage.visible = false; mri.visible = false;
  for (const o of [dog.root, girl.root, sockHeld, slipperHeld, sockA, sockB, sockG, stretch, stretchToe, shoe1, shoe2, slipperF, treat, rope.root]) o.visible = false;
  puffs.forEach(p => p.visible = false); hearts.forEach(h => h.visible = false);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(DS); dog.headPivot.scale.setScalar(1);
  sockHeld.rotation.set(0.15, 0, 0.25 * Math.sin(gt * 3)); sockHeld.position.set(0, 0, 0);
  girl.root.position.set(0, 0, 0); girl.root.rotation.set(0, 0, 0);
  doorPanel.rotation.y = 0; basketLid.rotation.x = 0; cabDoors.forEach(d => d.rotation.y = 0);
  curtains.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(gt * 1.3 + i * 2); c.scale.x = 1 + 0.05 * Math.sin(gt * 1.7 + i); });
  hemi.intensity = 1.5; hemi.color.set('#fff2f6'); sun.intensity = 2.3;
  setSky('#79b6f0', '#cfe6fb'); camera.fov = 32;
  let camPos = [0, 2.4, 10], camTgt = [0, 1.2, 0];
  const onStage = (top, bot, col) => { room.visible = false; stage.visible = true; stage.material.color.set(col); setSky(top, bot); };
  switch (name) {
    case 'grab': {   // 低机位特写: 狗从左边入画, 叼走地上的袜子
      const walkK = smooth(lt / 2.2), x = lerp(-4.5, -0.02, walkK);
      const bowK = smooth((lt - 2.1) / 0.6) * (1 - smooth((lt - 3.0) / 0.5));
      const got = lt > 2.75;
      dog.root.position.set(x, 0, 0.75); dog.root.rotation.y = Math.PI / 2;
      dog.update(gt, { walk: lt < 2.2 ? 1 : 0, bow: bowK, pitch: 0.95 * bowK - (got ? 0.1 : 0), yaw: got ? -0.75 * smooth((lt - 3.4) / 0.5) : 0, sniff: lt > 1.6 && !got ? 1 : 0,
        wag: got ? 1.1 : 0.5, eyes: got && lt > 3.8 ? 'happy' : 'normal', look: got ? -0.8 : 0.6, tilt: got ? 0.2 * Math.sin(lt * 2) : 0 });
      if (got) sockHeld.visible = true; else layFlat(sockA, 0.66, 0.6, 0.3);
      camPos = [1.2, 1.55, 7.4]; camTgt = [-0.1, 1.45, 0.7];
      L(() => { if (lt > 2.75) pop('叼走！', 1350, 600, 84, PINK, lt - 2.8, 2.0); });
      break;
    }
    case 'chase': {  // 狗叼着袜子满屋跑, 主人在后面追
      const cx = 0.3, cz = 0.7, a = 2.9, b = 1.25, th = 1.6 * lt - 0.6;
      const dx = cx + a * Math.cos(th), dz = cz + b * Math.sin(th);
      dog.root.position.set(dx, 0, dz); dog.root.rotation.y = Math.atan2(-a * Math.sin(th), b * Math.cos(th));
      dog.update(gt, { run: 1, wag: 1.4, eyes: 'happy', tongue: false, yaw: 0.2 * Math.sin(lt * 3) });
      sockHeld.visible = true; sockHeld.rotation.z = 0.5 * Math.sin(gt * 15);
      const tg = th - 1.25, gx = cx + a * Math.cos(tg), gz = cz + b * Math.sin(tg);
      girl.root.position.set(gx, 0, gz); girl.root.rotation.y = Math.atan2(-a * Math.sin(tg), b * Math.cos(tg));
      girl.update(gt, { walk: 1, bothF: 0.75, shock: (lt % 2.4) < 1.6, headYaw: 0 });
      camPos = [dx * 0.3, 2.6, 10.5]; camTgt = [dx * 0.4, 1.2, 0.5];
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.3, 0]); pop('嘿嘿~', x, y, 56, PINK, lt - 1.2, 2.2); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); bubble('还给我！', x, y, 40, lt - 3.6, 2.4, RED); });
      break;
    }
    case 'sniff': {  // 鼻子凑近鞋袜深闻, 气味线条飘向鼻子
      shoe1.visible = true; shoe1.position.set(-0.1, 0, 1.0); shoe1.rotation.y = 0.5; shoe1.scale.setScalar(0.8); shoe2.scale.setScalar(0.8);
      shoe2.visible = true; shoe2.position.set(-0.55, 0, 1.45); shoe2.rotation.y = -0.2;
      layFlat(sockA, 0.38, 1.55, 1.2); layFlat(sockB, -0.25, 1.9, -0.4);
      dog.root.position.set(1.15, 0, 1.25); dog.root.rotation.y = -Math.PI / 2 + 0.55;
      const deep = 0.5 + 0.5 * Math.sin(lt * 1.4);
      dog.update(gt, { bow: 0.55, pitch: 0.4 + 0.12 * deep, sniff: 1, wag: 0.9, eyes: lt % 4 < 2.2 ? 'normal' : 'happy', look: -0.6, yaw: 0.15 * Math.sin(lt * 0.9) });
      camPos = [-1.3, 1.4, 6.2]; camTgt = [0.4, 0.7, 1.25];
      L(() => {   // 气味线 (从鞋袜飘向鼻子)
        const nose = projP(dog.mouth([0, 0.3, 0.1]));
        const srcs = [proj(shoe1, [0, 0.35, 0]), proj(shoe2, [0, 0.3, 0]), proj(sockA, [0, 0, 0]), proj(sockB, [0, 0, 0])];
        const cols = ['rgba(255,111,158,0.85)', 'rgba(170,130,240,0.85)', 'rgba(255,190,80,0.85)', 'rgba(120,200,255,0.85)'];
        srcs.forEach(([sx, sy], i) => {
          ctx.strokeStyle = cols[i]; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([26, 22]); ctx.lineDashOffset = -gt * 120;
          ctx.beginPath(); ctx.moveTo(sx, sy);
          for (let k = 1; k <= 24; k++) { const u = k / 24; ctx.lineTo(lerp(sx, nose[0], u) + 26 * Math.sin(u * 9 + gt * 4 + i), lerp(sy, nose[1], u) - 120 * Math.sin(Math.PI * u) + 14 * Math.cos(u * 7 + gt * 3)); }
          ctx.stroke(); ctx.setLineDash([]);
          const u = (gt * 0.5 + i * 0.27) % 1;
          drawHeart(lerp(sx, nose[0], u) + 26 * Math.sin(u * 9 + gt * 4 + i), lerp(sy, nose[1], u) - 120 * Math.sin(Math.PI * u), 0.35 + 0.1 * Math.sin(gt * 5));
        });
        pop('嗅嗅嗅', nose[0] + 200, nose[1] - 250, 52, LAV, lt - 0.8);
      });
      L(() => pill('穿过的鞋袜 = 你的味道最浓', 720, 520, 42, PINK, '#fff', lt - 2.0));
      L(() => pill('狗狗主要靠鼻子认识世界', 720, 620, 42, LAV, '#fff', lt - (subAt(1, 3) - 13)));
      break;
    }
    case 'mri': {    // 示意: 狗趴在扫描仪里, 依次闻不同气味, “熟悉的人”那一项最亮
      onStage('#a98ae0', '#d8c6f6', '#c7b2f0');
      mri.visible = true; mriGlow.material.color.setHSL(0.52, 0.9, 0.7 + 0.15 * Math.sin(gt * 4));
      mriGlow.rotation.z = gt;
      dog.root.position.set(-2.3, 0.62, -0.1); dog.root.scale.setScalar(0.72);
      const best = lt > 8.6;
      dog.update(gt, { lie: 1, wag: best ? 1 : 0.3, eyes: best ? (lt % 3 < 2 ? 'happy' : 'normal') : 'normal', look: 0.6 * Math.sin(lt * 0.8), sniff: 1, pitch: 0.05, ears: 0 });
      // 气味小球飞进扫描仪
      const rowT = i => 1.0 + i * 1.6, cols = ['#ffd34d', '#9fd6ff', '#c9b3f0', '#a0e8b0', '#ff7fa8'];
      const nose = dog.mouth([0, 0.3, 0.1]);
      puffs.forEach((p, k) => {
        const i = k % 5, rep = Math.floor(k / 5), u = (lt - rowT(i) - rep * 0.35) / 1.1;
        if (u < 0 || u > 1) return;
        p.visible = true; p.material.color.set(cols[i]);
        p.position.set(lerp(1.4, nose.x, u), lerp(2.2, nose.y, u) + 0.5 * Math.sin(Math.PI * u), lerp(0.8, nose.z + 0.2, u)); p.scale.setScalar(1 - 0.5 * u);
      });
      camPos = [0.2, 2.2, 10.2]; camTgt = [0.2, 1.4, 0];
      L(() => {   // 右侧面板: 气味列表 + 反应条 (示意)
        const a = smooth(lt / 0.5); if (a <= 0) return;
        const px = 1090, py = 245, pw = 760, ph = 560;
        ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.fill();
        txt('闻一闻：谁的气味？', px + 34, py + 52, 40, INK, null, 0, 'left'); txt('脑区反应（示意）', px + pw - 30, py + 54, 24, '#8a7090', null, 0, 'right');
        const rows = [['自己的气味', 0.38], ['熟悉的狗', 0.46], ['陌生的狗', 0.3], ['陌生人', 0.4], ['熟悉的人', 1.0]];
        rows.forEach(([nm, lv], i) => {
          const u = lt - rowT(i); if (u < 0) return;
          const y = py + 130 + i * 88, k = back(u / 0.35);
          ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(px + 54, y, 20 * k, 0, 7); ctx.fill();
          txt(nm, px + 90, y, 34, i === 4 && best ? PINK : INK, null, 0, 'left');
          ctx.fillStyle = '#efe6f6'; ctx.beginPath(); ctx.roundRect(px + 300, y - 16, 420, 32, 16); ctx.fill();
          const bw = 420 * lv * smooth(u / 1.0);
          ctx.fillStyle = i === 4 ? PINK : '#b9a6d8'; ctx.beginPath(); ctx.roundRect(px + 300, y - 16, Math.max(32, bw), 32, 16); ctx.fill();
          if (i === 4 && best) {
            ctx.strokeStyle = `rgba(255,111,158,${0.5 + 0.5 * Math.sin(gt * 8)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(px + 294, y - 22, 432, 44, 22); ctx.stroke();
            pop('最强！', px + 640, y - 52, 44, PINK, lt - 8.6);
          }
        });
        ctx.globalAlpha = 1;
      });
      L(() => {   // 狗头上方的小脑袋示意图, 奖励相关区域亮起
        const [x, y] = proj(dog.headPivot, [0, 2.2, 0]); const u = lt - 2.0; if (u < 0) return;
        const k = back(u / 0.4); ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.fillStyle = '#ffd3e1'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, 0, 110, 78, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#e48aa8'; ctx.lineWidth = 4;
        for (const [a0, r0] of [[-2.4, 50], [-1.4, 60], [-0.4, 52], [0.6, 46], [2.0, 40]]) { ctx.beginPath(); ctx.arc(Math.cos(a0) * 40, Math.sin(a0) * 26, r0 * 0.5, a0, a0 + 2.2); ctx.stroke(); }
        if (best) { const g = 0.6 + 0.4 * Math.sin(gt * 7); const gr = ctx.createRadialGradient(10, 6, 0, 10, 6, 46); gr.addColorStop(0, `rgba(255,236,120,${g})`); gr.addColorStop(1, 'rgba(255,236,120,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(10, 6, 46, 0, 7); ctx.fill(); }
        ctx.restore();
        if (lt > 10.5) pill('“期待好事”的脑区（尾状核）亮了', x, y + 120, 32, '#f5a524', '#fff', lt - 10.5);
      });
      L(() => pill('12只狗 · 清醒状态 · 脑部核磁共振', 560, 860, 34, LAV, '#fff', lt - (subAt(1, 5) - 25), (subAt(1, 9) - 25) - (subAt(1, 5) - 25)));
      L(() => pill('主人不在场，也照样亮！', 560, 860, 38, PINK, '#fff', lt - (subAt(1, 10) - 25)));
      L(() => pill('熟人的味道 = 好事要来了', 1470, 880, 36, MINT, '#fff', lt - (subAt(1, 13) - 25)));
      break;
    }
    case 'game': {   // 狗视角低机位: 叼起袜子回头看主人, 主人起身去追
      const grab = lt < 1.7, bowK = smooth(lt / 0.5) * (1 - smooth((lt - 1.6) / 0.5));
      const run = smooth((lt - 9.6) / 0.6);
      const dx = 0.9 + Math.max(0, lt - 9.8) * 2.4;
      dog.root.position.set(dx, 0, 1.5); dog.root.rotation.y = lerp(Math.PI, Math.PI / 2, run);
      const playBow = lt > 5.2 && lt < 9.4 ? smooth((lt - 5.2) / 0.4) * (1 - smooth((lt - 9.0) / 0.4)) : 0;
      dog.update(gt, { bow: Math.max(bowK, playBow * 0.9), pitch: 0.9 * bowK - 0.3 * playBow, yaw: lt > 2.0 && lt < 9.6 ? 0.55 * smooth((lt - 2.0) / 0.5) : 0,
        sniff: grab ? 1 : 0, wag: lt > 2 ? 1.4 : 0.5, hop: playBow * 0.5, run: run, eyes: lt > 4.5 ? 'happy' : 'normal', look: 0.8, flap: playBow });
      if (grab) layFlat(sockA, 0.9, 0.78, 0.4); else sockHeld.visible = true;
      const rise = smooth((lt - 3.6) / 1.0), walk = lt > 4.8 ? 1 : 0;
      const gk = smooth((lt - 4.8) / 5.5);
      girl.root.position.set(lerp(-1.6, 0.2, gk) + Math.max(0, lt - 10.4) * 1.6, 0, lerp(-1.0, 0.4, gk));
      girl.root.rotation.y = lerp(0.5, 1.2, gk) + (lt > 10.2 ? 0.4 : 0);
      girl.update(gt, { kneel: 1 - rise, walk, bothF: walk * 0.7, shock: lt > 3.4 && lt < 6.5, headYaw: 0.2 });
      camPos = [lerp(2.8, 3.6, run), 1.5, 7.6]; camTgt = [lerp(-0.4, 1.4, run), 1.25, -0.4];
      L(() => { if (lt > 5.6 && lt < 9.4) { const [x, y] = proj(dog.headPivot, [0, 1.3, 0]); pill('主人的注意力：全在我身上！', x + 60, y + 40, 36, PINK, '#fff', lt - 5.6); } });
      L(() => { if (lt > 9.0) { const [x, y] = proj(dog.headPivot, [0, 1.2, 0]); bubble('来追我呀~', x, y, 40, lt - 9.0, 3.5, PINK); } });
      L(() => { const [x, y] = proj(girl.root, [0, 3.6 - 0.8 * (1 - rise), 0]); bubble('喂！别跑！', x, y, 36, lt - 3.8, 2.6, RED); });
      break;
    }
    case 'loop': {   // 循环示意: 叼袜子 → 主人追 → 好玩 → 再叼
      onStage('#7fbdf0', '#d6ecfb', '#b9dcf5');
      const th = lt * 2.4;
      dog.root.position.set(3.0 + 0.7 * Math.cos(th), 0, 0.2 + 0.5 * Math.sin(th)); dog.root.rotation.y = Math.atan2(-0.7 * Math.sin(th), 0.5 * Math.cos(th));
      dog.update(gt, { run: 1, wag: 1.5, eyes: 'happy', dropY: drop(lt), yaw: 0.2 * Math.sin(lt * 3) });
      sockHeld.visible = true; sockHeld.rotation.z = 0.5 * Math.sin(gt * 15);
      camPos = [0.2, 2.1, 10.5]; camTgt = [0.2, 1.4, 0];
      L(() => {
        const cx = 700, cy = 520, R = 245;
        const nodes = [['叼袜子', '#ff7fa8'], ['主人追', '#f5a524'], ['好玩！', MINT], ['再叼', LAV]];
        const sp = 1.6 + lt * 0.35, ang = -Math.PI / 2 + Math.max(0, lt - 0.8) * sp;
        ctx.lineWidth = 12; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {   // 箭头弧线
          const a0 = -Math.PI / 2 + i * Math.PI / 2 + 0.38, a1 = a0 + Math.PI / 2 - 0.76, u = clamp((lt - 0.3 - i * 0.3) / 0.4); if (u <= 0) continue;
          ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, R, a0, lerp(a0, a1, u)); ctx.stroke();
          if (u >= 1) { const ax = cx + R * Math.cos(a1), ay = cy + R * Math.sin(a1), ta = a1 + Math.PI / 2;
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(ax + 26 * Math.cos(ta), ay + 26 * Math.sin(ta)); ctx.lineTo(ax + 18 * Math.cos(ta + 2.3), ay + 18 * Math.sin(ta + 2.3)); ctx.lineTo(ax + 18 * Math.cos(ta - 2.3), ay + 18 * Math.sin(ta - 2.3)); ctx.fill(); }
        }
        if (lt > 0.8) { const dx = cx + R * Math.cos(ang), dy = cy + R * Math.sin(ang);   // 跑圈的小光点
          const gr = ctx.createRadialGradient(dx, dy, 0, dx, dy, 34); gr.addColorStop(0, 'rgba(255,240,120,1)'); gr.addColorStop(1, 'rgba(255,240,120,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(dx, dy, 34, 0, 7); ctx.fill(); }
        nodes.forEach(([s, c], i) => {
          const a = -Math.PI / 2 + i * Math.PI / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), u = lt - 0.2 - i * 0.3; if (u < 0) return;
          const d = Math.abs(Math.atan2(Math.sin(ang - a), Math.cos(ang - a))), hit = lt > 0.8 && d < 0.35 ? 1.15 : 1;
          ctx.save(); ctx.translate(x, y); ctx.scale(back(u / 0.35) * hit, back(u / 0.35) * hit);
          ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-95, -40, 190, 80, 40); ctx.fill(); txt(s, 0, 2, 40, '#fff'); ctx.restore();
        });
        const laps = Math.max(0, Math.floor((ang + Math.PI / 2) / (2 * Math.PI)));
        if (lt > 3.2) { const u = lt - 3.2; txt('强化', cx, cy - 14, 84 * back(u / 0.4), '#ffffff', INK, 12); txt(`第 ${laps + 1} 圈 · 越来越熟练`, cx, cy + 60, 30, '#ffffff', INK, 6); }
      });
      L(() => pill('你越忙，它越要叼', 1500, 830, 40, PINK, '#fff', lt - (subAt(2, 8) - 58)));
      break;
    }
    case 'puppy': {  // 小狗趴着啃软袜子, 袜子被拉长
      dog.root.position.set(0.7, 0, 0.95); dog.root.rotation.y = -Math.PI / 2 + 0.35; dog.root.scale.setScalar(0.55); dog.headPivot.scale.setScalar(1.18);
      const tug = 0.5 + 0.5 * Math.sin(lt * 3.2);
      dog.update(gt, { lie: 1, pitch: 0.55 - 0.45 * tug, yaw: 0.3 * Math.sin(lt * 1.6), wag: 1.2, eyes: tug > 0.75 ? 'closed' : 'normal', look: -0.5, mouth: tug > 0.5 ? 'open' : 'w' });
      // 一头压在爪子前的地上, 一头在嘴里, 拉长
      const fwd = new THREE.Vector3(Math.sin(dog.root.rotation.y), 0, Math.cos(dog.root.rotation.y));
      const pin = new THREE.Vector3(0.7, 0.07, 0.95).addScaledVector(fwd, 0.95);
      const m = dog.mouth([0, -0.02, -0.05]);
      const len = pin.distanceTo(m);
      stretch.visible = stretchToe.visible = true;
      stretch.position.addVectors(pin, m).multiplyScalar(0.5); stretch.lookAt(m); stretch.scale.set(0.15 - 0.03 * tug, 0.11, len);
      stretchToe.position.copy(pin); stretchToe.lookAt(m);
      camPos = [-0.9, 0.85, 3.1]; camTgt = [0.35, 0.38, 0.95];
      L(() => { const [x, y] = projP(m); if ((lt % 1.96) < 1.0) pop(lt % 3.9 < 1.96 ? '嚼嚼' : '扯~', x + 120, y - 140, 52, ORANGE, (lt % 1.96)); });
      L(() => pill('软软的、有弹性', 520, 470, 42, PINK, '#fff', lt - 1.2));
      L(() => pill('换牙期：用嘴到处探索', 520, 570, 42, LAV, '#fff', lt - (subAt(3, 2) - 68)));
      break;
    }
    case 'retriever': {   // 金毛/拉布拉多: 叼着拖鞋神气地走来走去
      const x = -3.4 + 0.78 * lt;
      dog.root.position.set(x, 0, 0.8); dog.root.rotation.y = Math.PI / 2;
      dog.update(gt, { walk: 1, wag: 1.3, pitch: -0.15, eyes: lt % 3 < 1.8 ? 'happy' : 'normal', look: -0.7, yaw: -0.25 + 0.15 * Math.sin(lt * 1.3) });
      slipperHeld.visible = true; slipperHeld.rotation.z = 0.1 * Math.sin(gt * 9);
      camPos = [x + 0.6, 1.5, 6.2]; camTgt = [x + 0.5, 1.05, 0.8];
      L(() => pill('金毛 · 拉布拉多 = 寻回犬', 560, 480, 42, PINK, '#fff', lt - 0.8));
      L(() => {   // 想象气泡: 祖先帮猎人叼回猎物
        const u = lt - (subAt(3, 5) - 78); if (u < 0) return;
        const [hx, hy] = proj(dog.headPivot, [0, 1.3, 0]);
        const bx = hx + 430, by = hy + 30, k = back(u / 0.4);
        ctx.save(); ctx.translate(bx, by); ctx.scale(k, k);
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(-230, -95, 460, 190, 60); ctx.fill(); ctx.stroke();
        for (const [cx, cy, r] of [[-250, 90, 20], [-290, 130, 12]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke(); }
        // 小鸭子 (被叼回的“猎物”玩偶)
        const dy = 6 * Math.sin(gt * 4);
        ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.ellipse(-140, 10 + dy, 46, 30, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(-110, -26 + dy, 22, 0, 7); ctx.fill();
        ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.moveTo(-92, -28 + dy); ctx.lineTo(-68, -22 + dy); ctx.lineTo(-92, -16 + dy); ctx.fill();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-106, -30 + dy, 4, 0, 7); ctx.fill();
        txt('祖先的工作：', 50, -28, 34, INK); txt('帮猎人叼回猎物', 50, 26, 38, PINK);
        ctx.restore();
      });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.25, 0]); pop('叼着好满足~', x, y - 20, 46, ORANGE, lt - (subAt(3, 6) - 78)); });
      break;
    }
    case 'mood': {   // 前半: 主人回家, 狗叼拖鞋迎接 (太兴奋); 后半: 狗无聊趴着
      if (lt < 4.5) {
        doorPanel.rotation.y = -1.7 * smooth((lt - 0.1) / 0.8);
        const gk = smooth((lt - 0.6) / 2.2);
        girl.root.position.set(lerp(-5.4, -4.3, gk), 0, lerp(-3.3, -1.0, gk)); girl.root.rotation.y = 0.45;
        girl.update(gt, { walk: lt > 0.6 && lt < 2.8 ? 1 : 0, wave: lt > 2.8, headPitch: lt > 2.6 ? 0.2 : 0, headYaw: 0.3 });
        const dk = smooth((lt - 0.5) / 1.8);
        const turn = smooth((lt - 2.2) / 0.4);
        dog.root.position.set(lerp(1.0, -2.5, dk), 0, lerp(0.8, 0.1, dk)); dog.root.rotation.y = lerp(-Math.PI / 2 - 0.2, -0.5, turn);
        dog.update(gt, { run: lt < 2.3 ? 1 : 0, hop: lt > 2.3 ? 1 : 0, wag: 2.0, eyes: 'happy', flap: 1, yaw: -0.55 * turn, pitch: -0.15 });
        slipperHeld.visible = true; slipperHeld.rotation.z = 0.2 * Math.sin(gt * 12);
        if (lt > 2.4) heartsAt(-3.3, 1.4, -0.4, lt, 1.0, 10, 0.32);
        camPos = [-2.2, 2.2, 7.2]; camTgt = [-3.3, 1.3, -0.9];
        L(() => { const [x, y] = proj(girl.root, [0, 3.7, 0]); bubble('我回来啦！', x, y, 38, lt - 1.4, 2.6); });
        L(() => pill('太兴奋 → 叼个东西让自己平静点', 1300, 470, 40, PINK, '#fff', lt - 2.4));
      } else {
        const u = lt - 4.5, perk = smooth((u - 3.2) / 0.4);
        dog.root.position.set(0.3, 0, 0.8); dog.root.rotation.y = -0.25;
        dog.update(gt, { lie: 1, pitch: 0.35 * (1 - perk) - 0.1 * perk, wag: 0.05 + 0.6 * perk, eyes: perk > 0.5 ? 'normal' : 'half', ears: 1 - perk, look: perk > 0.5 ? 0.9 : -0.3, yaw: 0.45 * perk, tilt: 0.2 * perk, mouth: perk > 0.5 ? 'w' : 'flat' });
        layFlat(sockA, 2.0, 1.2, 0.6);
        camPos = [1.0, 1.8, 6.2]; camTgt = [0.5, 0.8, 0.8];
        L(() => { const [x, y] = proj(dog.headPivot, [0, 1.2, 0]); bubble('好无聊…', x, y, 40, u - 0.3, 2.6, '#8a7090'); });
        L(() => { if (u > 3.4) { const [x, y] = proj(sockA, [0, 0.1, 0]); pop('！', x, y - 80, 90, PINK, u - 3.4); } });
        L(() => pill('运动和动脑不够 → 自己找“玩具”', 640, 480, 40, LAV, '#fff', u - 1.2));
      }
      break;
    }
    case 'danger': {   // 示意动画: 袜子进肚子卡住, 症状图标, 尽快去宠物医院
      onStage('#8f8fd8', '#cfd0f4', '#b7b6e8');
      hemi.intensity = 1.35;
      dog.root.position.set(3.1, 0, 0.1); dog.root.rotation.y = -0.35;
      dog.update(gt, { sit: 1, eyes: 'sad', ears: 1, wag: 0.05, look: -0.4, mouth: 'frown', tear: (lt % 2.5) / 2.5, dropY: drop(lt), tilt: 0.1 * Math.sin(lt) });
      camPos = [0.2, 2.1, 10.5]; camTgt = [0.2, 1.45, 0];
      const T = k => subAt(4, k) - 96;
      L(() => {
        const a = smooth(lt / 0.5); if (a <= 0) return;
        const px = 130, py = 215, pw = 1040, ph = 600;
        ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 30); ctx.fill(); ctx.globalAlpha = 1;
        txt('示意图', px + pw - 30, py + 40, 24, '#8a7090', null, 0, 'right');
        // 侧面方块狗 (朝右) + 消化道
        const ox = px + 40, oy = py + 40;
        ctx.fillStyle = '#f7d2a6';
        ctx.beginPath(); ctx.roundRect(ox + 90, oy + 200, 330, 160, 30); ctx.fill();                  // 身体
        ctx.beginPath(); ctx.roundRect(ox + 370, oy + 90, 150, 140, 28); ctx.fill();                  // 头
        ctx.beginPath(); ctx.roundRect(ox + 500, oy + 150, 70, 60, 16); ctx.fill();                   // 嘴套
        for (const lx of [110, 180, 330, 390]) { ctx.beginPath(); ctx.roundRect(ox + lx, oy + 340, 42, 110, 12); ctx.fill(); }
        ctx.beginPath(); ctx.roundRect(ox + 40, oy + 170, 70, 30, 14); ctx.fill();                    // 尾巴
        ctx.fillStyle = '#d6874a'; ctx.beginPath(); ctx.roundRect(ox + 400, oy + 110, 46, 100, 16); ctx.fill();   // 耳朵
        ctx.fillStyle = INK; ctx.fillRect(ox + 480, oy + 125, 18, 22); ctx.fillRect(ox + 556, oy + 150, 18, 16);
        const path = [[ox + 545, oy + 200], [ox + 470, oy + 230], [ox + 400, oy + 250], [ox + 330, oy + 268]];
        ctx.strokeStyle = '#f48aa6'; ctx.lineWidth = 16; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(...path[0]); path.forEach(p => ctx.lineTo(...p)); ctx.stroke();       // 食道
        ctx.fillStyle = '#ff9cb6'; ctx.beginPath(); ctx.ellipse(ox + 300, oy + 275, 56, 40, -0.3, 0, 7); ctx.fill();   // 胃
        txt('胃', ox + 300, oy + 276, 26, '#ffffff');
        ctx.strokeStyle = '#ffb8c9'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(ox + 250, oy + 295);
        for (let k = 0; k <= 30; k++) { const u = k / 30; ctx.lineTo(ox + 250 - u * 140, oy + 300 + 26 * Math.sin(u * 12)); } ctx.stroke();   // 肠子
        // 袜子移动: 嘴 → 胃 → 肠道口卡住
        const sTrav = clamp((lt - 1.2) / 3.0), sStk = clamp((lt - 4.6) / 1.4);
        let sx, sy;
        if (lt < 4.6) { const f = sTrav * 3, i = Math.min(2, Math.floor(f)), r = f - i; sx = lerp(path[i][0], path[i + 1][0], r); sy = lerp(path[i][1], path[i + 1][1], r); if (sTrav >= 1) { sx = ox + 300; sy = oy + 275; } }
        else { sx = lerp(ox + 300, ox + 240, sStk); sy = lerp(oy + 275, oy + 300, sStk); }
        if (lt > 1.0) drawSockIcon(sx, sy, 0.9, 0.3 * Math.sin(gt * 3));
        if (lt > 6.0) {
          const pr = (lt * 1.5) % 1; ctx.strokeStyle = `rgba(232,67,79,${1 - pr})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sx, sy, 30 + 50 * pr, 0, 7); ctx.stroke();
          pop('卡住！', sx - 10, sy - 90, 48, RED, lt - 6.0);
        }
        // 右侧: 症状
        const ix = px + 760;
        [['反复呕吐', '🤮'], ['不吃东西', '🍽️'], ['没精神', '😴']].forEach(([s, e], i) => {
          const u = lt - T(6) - i * 0.8; if (u < 0) return;
          const y = py + 120 + i * 110, k = back(u / 0.35);
          ctx.save(); ctx.translate(ix, y); ctx.scale(k, k);
          ctx.fillStyle = '#ffe3e6'; ctx.beginPath(); ctx.roundRect(-130, -44, 260, 88, 24); ctx.fill();
          txt(e, -82, 2, 44, '#000'); txt(s, 30, 2, 36, RED); ctx.restore();
        });
        if (lt > T(2)) pill('兽医：吞袜子并不少见', ix, py + 470, 32, LAV, '#fff', lt - T(2), T(6) - T(2));
        if (lt > T(4) && lt < T(6)) pill('小狗、拉布拉多更常见', ix, py + 540, 32, ORANGE, '#fff', lt - T(4), T(6) - T(4));
      });
      L(() => { const u = lt - T(7); if (u < 0) return; pill('✗ 别在家等它自己排出来', 890, 690, 32, '#8a7090', '#fff', u); });
      L(() => { const u = lt - T(8); if (u < 0) return; pill('✗ 别自己催吐', 890, 765, 32, '#8a7090', '#fff', u); });
      L(() => {   // ✓ 尽快去宠物医院 (红十字)
        const u = lt - T(9); if (u < 0) return;
        const k = back(u / 0.4) * (1 + 0.04 * Math.sin(gt * 6));
        ctx.save(); ctx.translate(1530, 340); ctx.scale(k * 0.8, k * 0.8);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-190, -150, 380, 300, 40); ctx.fill();
        ctx.fillStyle = RED; ctx.fillRect(-26, -120, 52, 140); ctx.fillRect(-70, -76, 140, 52);
        txt('尽快去宠物医院', 0, 92, 42, RED); ctx.restore();
      });
      break;
    }
    case 'tidy': {   // 袜子丢进带盖脏衣篮, 鞋放进鞋柜
      const lidK = smooth((lt - 0.5) / 0.6) * (1 - smooth((lt - 2.2) / 0.5));
      basketLid.rotation.x = -1.7 * lidK;
      const wk = smooth((lt - 3.2) / 2.4);
      girl.root.position.set(lerp(2.5, -2.0, wk), 0, lerp(-1.75, -1.6, wk));
      girl.root.rotation.y = lt < 3.2 ? Math.PI / 2 - 0.2 : lt < 5.6 ? -Math.PI / 2 + 0.4 : -Math.PI / 2 + 0.3;
      girl.update(gt, { walk: lt > 3.2 && lt < 5.6 ? 1 : 0, reachF: lt < 1.7 ? 0.7 : lt > 5.8 && lt < 8.6 ? 0.6 : 0, headPitch: 0.15 });
      if (lt < 2.0) { sockG.visible = true;   // 袜子在手里 → 掉进篮子
        const hp = girl.hand(1); const f = smooth((lt - 1.5) / 0.4);
        sockG.position.set(lerp(hp.x, 3.4, f), lerp(hp.y + 0.1, 0.7, f), lerp(hp.z, -2.3, f)); sockG.rotation.set(0, 0, f * 2); }
      const cab = smooth((lt - 5.8) / 0.5) * (1 - smooth((lt - 7.9) / 0.5));
      cabDoors.forEach(d => { d.rotation.y = d.userData.sx * 1.6 * cab; });
      const sh = smooth((lt - 6.4) / 1.1);
      for (const [o, i] of [[shoe1, 0], [shoe2, 1]]) {   // 鞋子蹦进鞋柜
        const u = clamp(sh * 1.3 - i * 0.3); if (u >= 1) continue;
        o.visible = true; o.position.set(lerp(-2.6 + i * 0.4, -3.3 + (i - 0.5) * 0.5, u), 0.9 * Math.sin(Math.PI * u) + 0.4 * u, lerp(-1.1, -2.7, u)); o.rotation.y = 0.3 + u * 2;
      }
      dog.root.position.set(0.3, 0, 0.8); dog.root.rotation.y = 0;
      const gx = girl.root.position.x;
      dog.update(gt, { sit: 1, yaw: clamp((gx - 0.3) * 0.22, -0.7, 0.7), look: clamp(gx * 0.3, -1, 1), tilt: (lt > 1.8 && lt < 3.6) ? 0.35 : 0.05, wag: 0.6, eyes: 'normal' });
      camPos = [0.4, 2.4, 9.0]; camTgt = [0.0, 1.2, -1.2];
      L(() => { if (lt > 2.7) { const v = new THREE.Vector3(3.4, 1.9, -2.3); const [x, y] = projP(v); pill('✓ 带盖脏衣篮', x, y, 38, MINT, '#fff', lt - 2.7); } });
      L(() => { if (lt > 8.3) { const v = new THREE.Vector3(-3.3, 2.0, -2.6); const [x, y] = projP(v); pill('✓ 鞋放进鞋柜', x, y, 38, MINT, '#fff', lt - 8.3); } });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.25, 0]); pop('？', x + 40, y, 80, LAV, lt - 1.9, 1.6); });
      L(() => pill('拿不到 = 没机会练', 1060, 840, 40, PINK, '#fff', lt - (subAt(5, 3) - 117)));
      break;
    }
    case 'trade': {    // 零食换袜子: 一松口就说“放下”, 再给零食
      girl.root.position.set(-1.25, 0, 0.35); girl.root.rotation.y = Math.PI / 2;
      const reach = smooth(lt / 1.6) * (1 - smooth((lt - 5.2) / 0.6));
      girl.update(gt, { kneel: 0.75, reachFL: reach, headPitch: 0.25, headYaw: 0, look: 0.5 });
      dog.root.position.set(1.15, 0, 0.35); dog.root.rotation.y = -Math.PI / 2;
      const open = lt > 2.9, ate = lt > 4.5;
      dog.update(gt, { sit: 1, sniff: lt > 1.2 && lt < 2.9 ? 1 : 0, pitch: 0.15, eyes: ate ? (lt % 2 < 1.4 ? 'happy' : 'normal') : 'normal', look: 0.4,
        mouth: ate ? ((lt * 4) % 1 < 0.5 ? 'open' : 'w') : open ? 'open' : 'w', wag: ate ? 1.5 : 0.7, yaw: 0.05 });
      if (!open) sockHeld.visible = true;
      else { const mp = dog.mouth(); const f = smooth((lt - 2.9) / 0.35);
        sockA.visible = true; sockA.position.set(mp.x - 0.1 * f, lerp(mp.y, 0.065, f), mp.z); sockA.rotation.set(0, 0.4, lerp(0, Math.PI / 2, f)); }
      if (lt < 4.6) { treat.visible = true; const hp = girl.hand(0, [0, -0.12, 0]); const mp = dog.mouth([0, 0.05, 0.1]); const f = smooth((lt - 4.0) / 0.5);
        treat.position.lerpVectors(hp, mp, f); treat.rotation.set(0, gt * 2, 0.3); }
      if (ate) heartsAt(1.0, 1.4, 0.4, lt - 4.5, 0.6, 8, 0.28);
      camPos = [0.0, 1.9, 8.0]; camTgt = [0.0, 1.2, 0.35];
      L(() => { const [x, y] = proj(girl.root, [0, 3.0, 0]); bubble('放下', x + 40, y, 46, lt - 3.0, 2.2, PINK); });
      L(() => { const mp = projP(dog.mouth([0, 0.2, 0])); pop('嗅嗅', mp[0] + 30, mp[1] - 150, 44, LAV, lt - 1.3, 1.4); });
      L(() => { if (ate) { const mp = projP(dog.mouth([0, 0.2, 0])); pop('好吃！', mp[0] + 60, mp[1] - 170, 52, ORANGE, lt - 4.7, 2.0); } });
      const T = k => subAt(5, k) - 127, tips = [[4, '✗ 别追  ✗ 别打骂', '#8a7090'], [6, '一松口：说“放下” → 给零食', PINK], [7, '低吼护着袜子？别硬抢，先交换', ORANGE], [9, '情况严重：找专业训练师', LAV]];
      tips.forEach(([k, s, c], i) => L(() => { const t0 = T(k), t1 = i < 3 ? T(tips[i + 1][0]) : 99; pill(s, 1180, 260, 38, c, '#fff', lt - t0, t1 - t0 - 0.2); }));
      break;
    }
    case 'tug': {      // 拔河绳: 说开始 → 拽 → 说放下 → 松口 → 奖励, 两轮
      const cyc = lt < 10 ? lt : lt - 10, round2 = lt >= 10;
      const tug = cyc > 1.6 && cyc < 7.4, rel = cyc > 7.6;
      girl.root.position.set(-1.7, 0, 0.4); girl.root.rotation.y = Math.PI / 2 + 0.1 * (tug ? Math.sin(lt * 5) : 0);
      girl.update(gt, { kneel: 0.5, bothF: 0.85, headPitch: 0.15, look: 0.5, shock: false });
      const sway = tug ? Math.sin(lt * 5) : 0;
      dog.root.position.set(1.25 + (tug ? 0.12 + 0.06 * Math.sin(lt * 7) : 0), 0, 0.4 + 0.1 * sway); dog.root.rotation.y = -Math.PI / 2 + 0.25 * sway;
      dog.update(gt, { bow: tug ? 0.8 : cyc < 1.6 ? 0.5 : 0, yaw: 0.45 * sway, pitch: tug ? -0.1 : 0.05, wag: tug ? 1.8 : 1.2, eyes: rel ? 'happy' : tug ? 'normal' : 'happy', flap: tug ? 1 : 0, look: 0.4,
        mouth: rel && cyc < 8.6 ? 'open' : 'w', hop: cyc < 1.5 ? 0.4 : 0 });
      const hp = girl.hand(0, [0, -0.1, 0]).lerp(girl.hand(1, [0, -0.1, 0]), 0.5);
      const mp = dog.mouth([0, 0, 0.05]);
      const endP = rel ? new THREE.Vector3().lerpVectors(mp, new THREE.Vector3(mp.x - 0.3, 0.12, mp.z + 0.2), smooth((cyc - 7.6) / 0.4)) : mp;
      setRope(hp, endP, rel ? 0.35 : tug ? 0.06 : 0.2, gt, tug ? 0.05 : 0);
      if (rel && cyc > 8.0 && cyc < 8.6) { treat.visible = true; treat.position.lerpVectors(hp, mp, smooth((cyc - 8.0) / 0.5)); treat.rotation.y = gt * 3; }
      if (rel && cyc > 8.5) heartsAt(1.1, 1.4, 0.4, cyc - 8.5, 0.6, 8, 0.26);
      camPos = [0.0, 1.8, 7.8]; camTgt = [0.0, 1.15, 0.4];
      L(() => { const [x, y] = proj(girl.root, [0, 2.9, 0]); bubble('开始！', x + 30, y, 44, cyc - 0.6, 1.4, MINT); bubble('放下', x + 30, y, 44, cyc - 7.2, 1.3, PINK); });
      L(() => { if (tug) { const [x, y] = projP(mp); pop('嘿咻！', x + 40, y - 170, 48, ORANGE, (cyc - 1.6) % 2.2, 1.6); } });
      L(() => { if (rel && cyc > 8.3) { const [x, y] = projP(mp); pop('奖励！', x + 60, y - 180, 50, PINK, cyc - 8.3, 1.4); } });
      L(() => { if (tug) pill('左右拉，别往上猛提', 1240, 840, 34, '#8a7090', '#fff', cyc - 2.4, 4.6); });
      L(() => shopBadge(1715, 420, lt - 0.8, gt));
      const T = k => subAt(5, k) - 142;
      L(() => pill('英国研究：14只金毛和人玩拔河', 1240, 230, 36, LAV, '#fff', lt - T(12), T(16) - T(12)));
      L(() => pill('赢或输，都没变得更“霸道”', 1240, 310, 36, PINK, '#fff', lt - T(14), T(16) - T(14)));
      L(() => pill('玩完反而更专注听指令', 1240, 230, 36, MINT, '#fff', lt - T(15), T(16) - T(15) + 0.6));
      L(() => pill('规则①：你说开始才开始', 1240, 230, 36, ORANGE, '#fff', lt - T(17)));
      L(() => pill('规则②：说“放下”就松口 → 奖励', 1240, 310, 36, PINK, '#fff', lt - T(18)));
      break;
    }
    case 'end': {      // 狗叼着拔河绳趴在主人脚边, 抬头看镜头, 慢拉远
      girl.root.position.set(-0.75, 0, 0.0); girl.root.rotation.y = 0.35;
      girl.update(gt, { headPitch: 0.3, headYaw: 0.25, look: 0.6, wave: lt > 5.5 && lt < 8.5 });
      dog.root.position.set(0.55, 0, 0.9); dog.root.rotation.y = -0.2;
      dog.update(gt, { lie: 1, wag: 1.3, eyes: lt % 3.2 < 2.0 ? 'normal' : 'happy', pitch: -0.12, tilt: 0.2 * Math.sin(lt * 1.3), look: 0.2, lookY: -0.4 });
      setRope(dog.mouth([-0.5, -0.06, -0.05]), dog.mouth([0.5, -0.06, -0.05]), 0.18, gt, 0);
      heartsAt(0.0, 1.6, 0.6, lt, 1.6, 14, 0.3);
      hemi.color.set('#ffe6d6');
      const pb = smooth(lt / dur);
      camPos = [0.1, lerp(1.9, 2.3, pb), lerp(7.2, 9.4, pb)]; camTgt = [0.0, lerp(1.45, 1.5, pb), 0.5];
      break;
    }
  }
  camera.updateProjectionMatrix();
  return { camPos, camTgt };
}

const SHAKE = { chase: 0.02, tug: 0.012 };
window.renderAt = (gt) => {
  let i = SHOTS.length - 1; while (i > 0 && gt < SHOTS[i][0]) i--;
  const sh = SHOTS[i], name = sh[2], dur = sh[1];
  let lt = gt - sh[0];
  labels = [];
  const { camPos, camTgt } = setup(name, lt, dur, gt);
  const cut = name === 'mood' && lt >= 4.5 ? 4.5 : 0, cl = lt - cut;   // 镜头内二次切换
  const push = 1 - 0.05 * (cl / dur) - 0.14 * (1 - back(cl / 0.45));
  const shake = SHAKE[name] || 0;
  const dir = new THREE.Vector3(...camPos).sub(new THREE.Vector3(...camTgt));
  const pos = new THREE.Vector3(...camTgt).add(dir.multiplyScalar(push));
  const amp = 0.12;
  pos.x += amp * Math.sin(lt * 0.9 + i) + shake * Math.sin(gt * 53); pos.y += amp * 0.5 * Math.sin(lt * 1.3 + i * 2) + shake * Math.cos(gt * 47);
  camera.position.copy(pos); camera.lookAt(...camTgt);
  camera.updateMatrixWorld();
  sparkRoom.material.uniforms.uTime.value = gt; petals.material.uniforms.uTime.value = gt;
  composer.render();
  ctx.drawImage(renderer.domElement, 0, 0);
  labels.forEach(f => f());
  if (name === 'grab') {   // 开场白色标题卡
    const u = lt - 0.25, k = u < 5.0 ? back(u / 0.5) : 1 - smooth((u - 5.0) / 0.4);
    if (u > 0 && k > 0) {
      ctx.save(); ctx.translate(960, 190 + 6 * Math.sin(gt * 2)); ctx.scale(k * 0.82, k * 0.82);
      ctx.fillStyle = 'rgba(66,38,63,0.3)'; ctx.beginPath(); ctx.roundRect(-560 + 10, -150 + 12, 1120, 300, 40); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-560, -150, 1120, 300, 40); ctx.fill();
      txt('狗狗为什么爱叼', 0, -50, 84, INK); txt('你的鞋和袜子？', 0, 60, 92, ORANGE);
      drawSockIcon(470, -70, 1.3, 0.3 * Math.sin(gt * 3)); drawSockIcon(-480, 50, 1.1, -0.4 + 0.3 * Math.sin(gt * 2.5));
      ctx.restore();
    }
  } else {
    drawHUD(sh, lt);
  }
  drawFlower(sh, lt, gt);
  drawCard(gt);
  drawDanmaku(gt, 6.5, 12.8, DANMAKU_A, 2026);
  drawDanmaku(gt, 160.8, 166.2, DANMAKU_B, 77, 250);
  if (name === 'end') {   // 结尾卡片 + 爱心
    const u = lt - 6.0;
    if (u > 0) {
      const k = back(u / 0.5);
      ctx.save(); ctx.translate(960, 470); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(66,38,63,0.3)'; ctx.beginPath(); ctx.roundRect(-480 + 10, -150 + 12, 960, 300, 40); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-480, -150, 960, 300, 40); ctx.fill();
      txt('关注我，一起读懂狗狗', 0, -30, 72, INK);
      drawHeart(0, 80, 1.0 + 0.12 * Math.sin(gt * 6));
      ctx.restore();
    }
  }
  txt('动画演绎，仅供科普参考', 1890, 36, 24, '#ffffff', INK, 5, 'right');
  for (const c of CUTS) { const u = gt - c; if (u >= 0 && u < 0.15) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u / 0.15)})`; ctx.fillRect(0, 0, W, H); } }
  // 竖屏版: 黑底 + 上方大标题 + 中间横屏画面 + 下方大字幕
  pctx.fillStyle = '#000'; pctx.fillRect(0, 0, PW, PH);
  pctx.drawImage(out, 0, FY, PW, FH);
  drawPortraitText(gt);
  drawSubs(gt);
  if (gt > DUR - 0.9) {
    const a = clamp((gt - DUR + 0.9) / 0.9);
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(0, 0, W, H);
    pctx.fillStyle = `rgba(255,255,255,${a})`; pctx.fillRect(0, 0, PW, PH);
  }
  return { a: out.toDataURL('image/jpeg', 0.9), b: port.toDataURL('image/jpeg', 0.9) };
};
window.READY = true;
