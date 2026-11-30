// 《假如外星人第一次养狗，会发生什么？》 3D 版 — window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box } from './lib.js';
import { makeAlien, makeDog, makeUFO, makeRoom } from './chars.js';
import { W, H, ctx, scene, camera, hemi, sun, setSky, showHearts, txt, pill, pop, bubble, proj, projP, run, titleCard, endCard,
         INK, PINK, MINT, SKY, LAV } from './engine.js';

// [时长, 名字, 理解度起, 理解度止, 字幕, 英文, HUD行1, HUD行2, 标签]
const SCENES = [
  [3.0, 'title', 0, 0, '', '', '', '', ''],
  [3.4, 'scan', 0, 10, '第1天：从天上掉下来一只\n毛茸茸的未知生物', 'Day 1: A fluffy unknown creature drops from the sky.', '观察：会喘气、热乎乎', '结论：可能是暖手宝', '+10% 理解度'],
  [3.4, 'wag', 10, 25, '它一摇尾巴\n外星人的天线就跟着摇', 'It wags its tail — the alien\'s antennas wag along.', '观察：尾巴一直在摇', '结论：它在发电报', '+15% 理解度'],
  [3.2, 'lick', 25, 40, '第一次被舔脸\n脸从蓝色变成了粉色', 'First face lick. Blue turns to pink.', '观察：舌头湿湿的', '结论：被盖章了', '+15% 理解度'],
  [3.2, 'tilt', 40, 55, '它歪头，外星人也歪头\n越歪越快', 'It tilts its head. So does the alien. Faster and faster.', '观察：会歪头', '结论：在对暗号', '+15% 理解度'],
  [3.6, 'fetch', 55, 70, '扔个球试试……\n用力过猛，扔到了月亮上', 'Let\'s throw a ball... a bit too hard. It lands on the Moon.', '观察：球一定要捡回来', '结论：月亮也不远', '+15% 理解度'],
  [3.8, 'fleet', 70, 85, '尾巴摇得太快\n把整支飞碟舰队都召来了！', 'The tail wags so fast it summons the whole UFO fleet!', '观察：尾巴快到看不清', '结论：信号太强了', '舰队已抵达'],
  [4.6, 'why', 0, 0, '其实摇尾巴是狗在“说话”\n见到主人时，往右摇得更多', 'Tail wags are how dogs talk. Seeing their owner, they wag more to the right.', '', '', ''],
  [4.8, 'home', 85, 100, '在外星人的星球，没有谁等它回家\n现在，门一开就有尾巴在摇', 'On its planet, no one waited for it. Now a wagging tail greets it at the door.', '观察：每天在门口等我', '结论：这叫“家”', '理解完成'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const DANMAKU = ['外星人也顶不住', '天线同步了哈哈', '狗：你也是狗吗', '舰队来了！', '摇出残影了', '这谁顶得住', 'awsl', '+1',
  '我家狗也这样', '哈哈哈哈哈', '螺旋桨尾巴', '外星人被盖章了', '求外星人账号', '球扔到月亮上了'];

// ------------------------------------------------------------------ 太空 T 台 (第一张图的紫色跑道 + 星空 + 飞碟)
const space = new THREE.Group(); scene.add(space);
const ground = mesh(new THREE.PlaneGeometry(80, 80), std('#c2a6ee'), false, true); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; space.add(ground);
const runway = box(3.6, 0.12, 40, '#4b3a9a', 0.03); runway.position.set(0, 0.06, -14); runway.receiveShadow = true; space.add(runway);
for (const sx of [-1, 1]) { const e = box(0.08, 0.14, 40, std('#9f8cff', { emissive: new THREE.Color('#7f6cf0'), emissiveIntensity: 0.8 }), 0.02); e.position.set(sx * 1.8, 0.08, -14); space.add(e); }
for (let i = 0; i < 16; i++) { const d = box(0.1, 0.02, 0.9, std('#79d3a6', { emissive: new THREE.Color('#5fc79a'), emissiveIntensity: 0.4 }), 0.01); d.position.set(0, 0.13, 4 - i * 2.2); space.add(d); }
const lamps = [];
for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) {
  const l = box(0.18, 0.5, 0.18, std('#ffffff', { emissive: new THREE.Color('#ffd1ec'), emissiveIntensity: 1 }), 0.05); l.position.set(sx * 2.3, 0.25, 3 - i * 4); space.add(l); lamps.push(l);
}
// 星球们
const planets = new THREE.Group(); space.add(planets);
{
  const p1 = mesh(new THREE.SphereGeometry(5, 32, 20), std('#f59ab8'), false, false); p1.position.set(-22, 18, -70); planets.add(p1);
  const r1 = mesh(new THREE.TorusGeometry(8, 0.6, 8, 60), std('#ffd36e'), false, false); r1.rotation.set(1.2, 0.3, 0); r1.position.copy(p1.position); planets.add(r1);
  const p2 = mesh(new THREE.SphereGeometry(2.5, 24, 16), std('#7fd3c0'), false, false); p2.position.set(20, 24, -60); planets.add(p2);
  const p3 = mesh(new THREE.SphereGeometry(1.4, 20, 14), std('#a9c4ff'), false, false); p3.position.set(9, 10, -40); planets.add(p3);
}
// 月亮 (捡球段): 在头顶 y=50 处
const moonG = new THREE.Group(); moonG.position.set(0, 50, 0); scene.add(moonG);
const moonMat = std('#f6e7a6');
const moonBall = mesh(new THREE.SphereGeometry(10, 64, 40), moonMat, false, true); moonBall.position.y = -10; moonG.add(moonBall);
{ const r = rng(4); for (let i = 0; i < 16; i++) { const a = r() * 6.28, b = 0.05 + r() * 0.5; const c = mesh(new THREE.SphereGeometry(0.4 + r() * 0.9, 20, 10), std('#e2cf86'), false, true); c.scale.y = 0.15;
  c.position.set(10 * Math.sin(b) * Math.cos(a), -10 + 10 * Math.cos(b), 10 * Math.sin(b) * Math.sin(a)); c.lookAt(0, -10, 0); c.rotateX(Math.PI / 2); moonG.add(c); } }
const flag = new THREE.Group(); flag.position.set(-1.6, 0, -1.0); moonG.add(flag);
{ const pole = box(0.05, 1.4, 0.05, '#ffffff', 0.01); pole.position.y = 0.7; flag.add(pole);
  const cloth = box(0.7, 0.42, 0.02, '#ff7aa6', 0.01); cloth.position.set(0.37, 1.18, 0); flag.add(cloth); }
// 宅家 (结尾反转段)
const R = makeRoom(); scene.add(R.room);
// 舞台 (科普 / 结尾)
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const alien = makeAlien(); scene.add(alien.root);
const dog = makeDog(); scene.add(dog.root);
const ufo = makeUFO(0); scene.add(ufo.root);
const fleet = []; for (let i = 0; i < 9; i++) { const u = makeUFO(i * 1.7); u.root.scale.setScalar(0.8); scene.add(u.root); fleet.push(u); }
const ball = mesh(new THREE.SphereGeometry(0.16, 24, 16), std('#ff6b8b', { roughness: 0.45 })); scene.add(ball);
const ballLine = box(0.33, 0.03, 0.03, '#ffffff', 0.01); ball.add(ballLine);
const scanPlane = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 2.6), new THREE.MeshBasicMaterial({ color: '#7ff5c0', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(scanPlane);

const drop = (lt, h = 6, d = 0.7) => (1 - bounce(lt / d)) * h;
const antTip = (i) => proj(alien.antennas[i], [0, 0.58, 0]);
function rings(x, y, lt, col = 'rgba(127,245,192,', n = 3, speed = 1.4, maxR = 220) {   // 信号圈
  ctx.lineWidth = 8;
  for (let k = 0; k < n; k++) { const u = (lt * speed + k / n) % 1; ctx.strokeStyle = col + (0.9 * (1 - u)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(x, y, 20 + u * maxR, 0, 7); ctx.stroke(); }
}

function setup(name, lt, dur, gt, L) {
  space.visible = true; planets.visible = true; R.room.visible = false; stage.visible = false; moonG.visible = false;
  alien.root.visible = dog.root.visible = ufo.root.visible = ball.visible = scanPlane.visible = false;
  fleet.forEach(f => f.root.visible = false);
  alien.root.position.set(0, 0, 0); alien.root.rotation.set(0, 0, 0); alien.root.scale.setScalar(0.8);
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  setSky('#6a4fc8', '#f6b0d4'); hemi.color.set('#f3eaff'); hemi.groundColor.set('#a68ad8');
  sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0);
  lamps.forEach((l, i) => { l.material.emissiveIntensity = 0.6 + 0.6 * (Math.floor(gt * 4 - i * 0.5) % 4 === 0); });
  planets.rotation.y = 0.02 * Math.sin(gt * 0.3);
  let camPos = [0, 2.4, 12.5], camTgt = [0, 1.7, 0], shake = 0, zoom;
  switch (name) {
    case 'title': {   // 外星人抱着头盔在 T 台上走秀, 背后飞碟
      const w = smooth(lt / 2.4);
      alien.root.position.set(0, 0.12, lerp(-6, 0, w));
      alien.update(gt, { walk: w < 1 ? 1 : 0, yaw: 0.25 * Math.sin(lt * 2) });
      ufo.root.position.set(-2.6, 6.2, -6); ufo.update(gt, { beam: 0.7, beamLen: 6 });
      camPos = [0, 2.6, 13.5]; camTgt = [0, 2.6, -1];
      break;
    }
    case 'scan': {    // 狗从飞碟光柱里掉下来, 外星人扫描
      alien.root.position.set(1.15, 0.12, 0); alien.root.rotation.y = -0.45;
      alien.update(gt, { scan: lt > 1.0, yaw: -0.2, pitch: 0.2, shock: lt > 0.6 && lt < 1.0, look: -0.8 });
      dog.root.position.set(-0.7, 0.12, 0.4); dog.root.rotation.y = 0.5;
      const d = lt < 0.4 ? 9 : drop(lt - 0.4, 6);
      dog.update(gt, { dropY: d, fly: d > 0.5, hz: 1.5, yaw: 0.3, look: 0.6 });
      ufo.root.position.set(-0.7, 7.5, 0.4); ufo.update(gt, { beam: 1 - smooth((lt - 1.2) / 0.6), beamLen: 7.4 });
      if (lt > 1.1) { scanPlane.visible = true; scanPlane.position.set(-0.7, 0.2 + 1.6 * (0.5 + 0.5 * Math.sin((lt - 1.1) * 5)), 0.0); scanPlane.rotation.y = 0.5; }
      L(() => { if (lt > 1.1) { const [x, y] = proj(dog.headPivot, [0, 1.1, 0]); pill('扫描中…', x, y - 20, 40, MINT, '#fff', lt - 1.1); } });
      L(() => pill('未知生物：毛茸茸', 600, 1250, 44, LAV, '#fff', lt - 1.8));
      L(() => pill('体温 38.5℃', 760, 1340, 36, PINK, '#fff', lt - 2.3));
      camPos = [0, 2.3, 11]; camTgt = [0, 1.6, 0];
      break;
    }
    case 'wag': {     // 摇尾巴 = 发电报; 天线跟着同步摆
      alien.root.position.set(1.2, 0.12, 0); alien.root.rotation.y = -0.5;
      dog.root.position.set(-0.6, 0.12, 0.4); dog.root.rotation.y = -0.9;
      const hz = 1.6, ang = 0.6 * Math.sin(2 * Math.PI * hz * gt), sync = smooth((lt - 0.9) / 0.5);
      dog.update(gt, { hz, amp: 0.6, yaw: 0.9, look: 1, eyes: 'happy' });
      alien.update(gt, { ant: sync * ang * 0.8, tilt: sync * ang * 0.1, yaw: -0.3, shock: lt > 0.5 && lt < 0.9 });
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.7, 0]); rings(x, y, lt, 'rgba(255,214,110,', 3, 1.2, 160); });
      L(() => { if (sync > 0.5) { const [x, y] = antTip(1); rings(x, y, lt, 'rgba(127,245,192,', 3, 1.2, 120); } });
      L(() => { const n = Math.min(3, Math.floor((lt - 1.0) / 0.5) + 1); if (lt > 1.0) pill(`收到信号 ×${n}`, 330, 1260, 44, MINT, '#fff', lt - 1.0); });
      L(() => { const [x, y] = proj(alien.headG, [0, 1.6, 0]); bubble('它在发电报？', x - 60, y - 60, 44, lt - 1.9, 1); });
      camPos = [0.3, 2.2, 11]; camTgt = [0.1, 1.6, 0];
      break;
    }
    case 'lick': {    // 狗跳起来舔外星人的脸
      alien.root.position.set(0.55, 0.12, 0); alien.root.rotation.y = -0.35;
      const j = lt > 0.5 && lt < 1.5 ? Math.sin(Math.PI * (lt - 0.5)) : 0;
      dog.root.position.set(-0.45, 0.12, 0.9); dog.root.rotation.y = 0.6;
      dog.update(gt, { dropY: j * 1.9, hz: 3, amp: 0.7, lick: j > 0.5 ? 1 : 0, pitch: -0.3 * j, eyes: 'happy', fly: j > 0.2 });
      const blush = smooth((lt - 1.0) / 0.5);
      alien.update(gt, { shock: lt > 0.9 && lt < 1.6, blush, happy: lt > 2.2, yaw: -0.25, tongue: false });
      L(() => pop('舔！', 380, 620, 110, PINK, lt - 0.9));
      L(() => { const [x, y] = proj(alien.headG, [0, 0.5, 0.4]); pill('警告：脸被盖章了', x, y - 230, 40, '#e8455e', '#fff', lt - 1.4); });
      L(() => pill('蓝 → 粉', 760, 1270, 46, PINK, '#fff', lt - 1.9));
      camPos = [0, 2.6, 9.5]; camTgt = [0.2, 2.2, 0];
      break;
    }
    case 'tilt': {    // 一起歪头, 越歪越快
      alien.root.position.set(1.1, 0.12, 0); alien.root.rotation.y = -0.45;
      dog.root.position.set(-0.6, 0.12, 0.5); dog.root.rotation.y = 0.45;
      const f = 1.2 + lt * 1.4, ph = 2 * Math.PI * (1.2 * lt + 0.7 * lt * lt);
      const s = Math.sin(ph);
      dog.update(gt, { tilt: 0.45 * s, hz: 2, yaw: 0.25, look: 0.8 });
      alien.update(gt, { tilt: -0.4 * Math.sin(ph - 0.6), yaw: -0.25, look: -0.8, ant: 0.3 * Math.sin(ph) });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.0, 0]); bubble('？', x, y - 40, 60, lt - 0.3, -1); });
      L(() => { const [x, y] = proj(alien.headG, [0, 1.6, 0]); bubble('？？', x, y - 60, 60, lt - 0.8, 1); });
      L(() => pill(`歪头速度 ×${Math.round(f)}`, 330, 1260, 44, LAV, '#fff', lt - 1.4));
      camPos = [0, 2.2, 10.5]; camTgt = [0.2, 1.7, 0];
      break;
    }
    case 'fetch': {   // 扔球 → 月亮 → 飞碟带狗去捡
      if (lt < 1.3) {
        alien.root.position.set(0.9, 0.12, 0); alien.root.rotation.y = -0.3;
        const a = smooth(lt / 0.55);
        alien.update(gt, { throwA: a, yaw: -0.1, pitch: -0.3 * a, shock: lt > 0.75 });
        dog.root.position.set(-0.7, 0.12, 0.5); dog.root.rotation.y = 0.2;
        dog.update(gt, { hz: 4, amp: 0.7, pitch: -0.6 * smooth((lt - 0.5) / 0.4), eyes: 'wide', look: 0 });
        ball.visible = true;
        if (lt < 0.55) { const h = new THREE.Vector3(0, -1.08, 0); alien.arms[0].localToWorld(h); ball.position.copy(h); }
        else { const u = (lt - 0.55); ball.position.set(0.6 - u * 0.4, 3.2 + u * u * 22 + u * 6, -u * 1.5); }
        ball.rotation.z = gt * 8;
        L(() => pop('嗖——', 700, 420, 90, SKY, lt - 0.6));
        L(() => pill('用力过猛', 760, 1260, 46, '#e8455e', '#fff', lt - 0.8));
        camPos = [0, 2.4, 10.5]; camTgt = [0, lerp(2.0, 3.4, smooth((lt - 0.5) / 0.6)), 0];
      } else {
        const u = lt - 1.3;
        space.visible = false; moonG.visible = true;
        setSky('#3d2e8a', '#9a7ce0'); sun.position.set(4, 59, 6); sun.target.position.set(0, 50, 0);
        ball.visible = true; ball.position.set(0.4, 50 + 0.16 + drop(u, 3, 0.6), 0.3);
        ufo.root.position.set(lerp(-8, 0.4, smooth(u / 0.9)), 50 + 4.2, 0.2); ufo.update(gt, { beam: smooth((u - 0.7) / 0.3), beamLen: 4 });
        dog.root.position.set(ufo.root.position.x, 50, 0.3); dog.root.rotation.y = 0.6;
        const g = smooth((u - 1.0) / 0.5), back_ = smooth((u - 1.8) / 0.4);
        dog.update(gt, { dropY: lerp(1.4, 0, g) + back_ * 1.4, fly: true, hz: 5, amp: 0.7, eyes: 'happy', tongue: 0 });
        if (u > 1.5) { const p = new THREE.Vector3(0, 0.08, 0.66); dog.headPivot.localToWorld(p); ball.position.copy(p); }
        L(() => pop('砰', 620, 980, 90, '#f2a23a', u - 0.15));
        L(() => pill('月球', 820, 380, 40, 'rgba(66,38,63,0.8)', '#fff', u));
        L(() => pill('捡回来了！', 540, 1270, 48, MINT, '#fff', u - 1.6));
        camPos = [0.5, 53.2, 11.5]; camTgt = [0.2, 52.0, 0]; zoom = 1;
      }
      break;
    }
    case 'fleet': {   // 高潮: 尾巴快到出残影, 天线狂转, 舰队降临
      alien.root.position.set(1.1, 0.12, 0); alien.root.rotation.y = -0.35;
      dog.root.position.set(-0.6, 0.12, 0.6); dog.root.rotation.y = -0.4;
      dog.update(gt, { hz: 7, amp: 0.8, eyes: 'happy', hop: 0.6, yaw: 0.4 });
      alien.update(gt, { ant: 0.7 * Math.sin(gt * 40), shock: true, haloGlow: 1.5 + Math.sin(gt * 20), blow: true, yaw: -0.3 });
      fleet.forEach((f, i) => {
        const r = rng(i + 20), a = smooth((lt - 0.3 - i * 0.12) / 1.0);
        f.root.position.set(lerp((r() - 0.5) * 40, (i - 4) * 1.05 + 0.2, a), lerp(30, 4.5 + (i % 3) * 1.1 + 0.3 * Math.sin(gt * 2 + i), a), lerp(-30, -3 - (i % 3) * 3, a));
        f.update(gt, { beam: a > 0.95 ? 0.5 : 0, beamLen: 5 });
      });
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.7, 0]); rings(x, y, lt, 'rgba(255,214,110,', 4, 3, 420); });
      L(() => { for (const k of [0, 1]) { const [x, y] = antTip(k); rings(x, y, lt + k * 0.2, 'rgba(127,245,192,', 3, 2.5, 300); } });
      L(() => pop('信号太强了！', 540, 420 + 0 * lt, 84, '#ff3d6e', lt - 0.2));
      L(() => pill('摇尾速度 ×7', 330, 1280, 46, '#e8455e', '#fff', lt - 1.0));
      camPos = [0, 3.4, 14]; camTgt = [0, 3.4, -1];
      shake = 0.04 + 0.04 * smooth((lt - 1.2) / 0.6);
      break;
    }
    case 'why': {     // 科普: 摇尾巴的左右
      space.visible = false; planets.visible = false; stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(-0.4, 0, 0.6); dog.root.rotation.y = Math.PI + 0.35 + 0.15 * Math.sin(lt * 0.8);   // 背对一点, 看得见尾巴
      const right = lt < 2.6;
      dog.update(gt, { dropY: drop(lt, 5), hz: 2.2, amp: 0.38, bias: right ? 0.4 : -0.4, eyes: right ? 'happy' : 'wide', yaw: 0.3 });
      alien.root.position.set(1.6, 0, -0.6); alien.root.rotation.y = -0.6;
      alien.update(gt, { scan: true, yaw: -0.2, pitch: 0.15, noHelmet: true });
      ['摇尾巴：主要是给别人看的信号', '见到主人：更多往右摇', '见到陌生的大狗：更多往左摇', '摇得快≠一定开心，要看全身']
        .forEach((s, i) => L(() => pill(s, 540, 270 + i * 106, 38, '#ffffff', INK, lt - 0.3 - i * 0.75)));
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.9, 0]); pill(right ? '→ 偏右：放松、开心' : '← 偏左：紧张、警惕', x, y - 30, 38, right ? MINT : '#e8455e', '#fff', right ? lt - 0.8 : lt - 2.6); });
      camPos = [0, 2.3, 10.5]; camTgt = [0, 1.5, 0];
      break;
    }
    case 'home': {    // 反转: 外星人回到家, 狗在门口等
      space.visible = false; planets.visible = false; R.room.visible = true; R.update(gt, 0);
      hemi.color.set('#ffe6d6');
      const w = smooth(lt / 1.6);
      alien.root.position.set(lerp(-3.0, -1.2, w), 0, lerp(0.9, 0.5, w)); alien.root.rotation.y = lerp(1.4, 0.7, w);
      alien.update(gt, { walk: w < 1 ? 1 : 0, antDroop: lt < 1.4, happy: lt > 1.8, reach: lt > 2.2, noHelmet: true, yaw: 0.2 });
      const run_ = smooth((lt - 0.6) / 1.0);
      dog.root.position.set(lerp(2.4, 0.3, run_), 0, lerp(-1.8, -0.2, run_)); dog.root.rotation.y = lerp(-2.2, -1.75, run_);
      dog.update(gt, { run: run_ < 1 ? 1 : 0, hop: run_ >= 1 ? 0.8 : 0, hz: 3, amp: 0.55, bias: 0.35, eyes: 'happy', yaw: -0.2 });
      if (lt > 1.8) showHearts(lt, -0.5, 1.2, 0.8);
      L(() => { const [x, y] = proj(alien.headG, [0, 1.6, 0]); bubble('我回来了', x + 60, y - 40, 46, lt - 0.4, -1); });
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.9, 0]); pill('尾巴偏右 = 见到你开心', x, y - 40, 36, MINT, '#fff', lt - 2.4); });
      camPos = [0.4, 2.4, 10.5]; camTgt = [-0.4, 1.5, 0];
      break;
    }
    case 'end': {
      space.visible = false; planets.visible = false; stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      alien.root.position.set(0.85, 0, -0.3); alien.root.rotation.y = -0.3; alien.root.scale.setScalar(0.55);
      alien.update(gt, { happy: true, wave: true, noHelmet: true, tilt: 0.12 * Math.sin(lt * 2) });
      dog.root.position.set(-0.7, 0, 0.4); dog.root.rotation.y = 0.4; dog.root.scale.setScalar(0.8);
      dog.update(gt, { hop: 0.7, hz: 2.5, bias: 0.3, eyes: 'happy', tilt: 0.2 * Math.sin(lt * 2.4) });
      showHearts(lt, 0, 1.2, 0.5, 1.8);
      camPos = [0, 1.8, 10]; camTgt = [0, 2.4, 0];
      break;
    }
  }
  return { camPos, camTgt, shake, zoom };
}

run({
  SCENES, setup,
  hud: { title: '外星人对狗的理解度', sub: 'A L I E N   ×   D O G', fmt: v => String(Math.round(v)), unit: '%',
         tagColor: n => n === 'home' ? MINT : n === 'fleet' ? '#7c5ad6' : '#e8587e' },
  danmaku: { words: DANMAKU, from: 'fleet', to: 'why' },
  shake: { fleet: 0.02 }, camScale: 1.25,
  titleCard: lt => titleCard(lt, '假如外星人第一次养狗', '会发生什么？', ''),
  endCard: lt => endCard(lt, '原来“欢迎回家”，不需要翻译', '你家狗狗怎么迎接你？', '评论区告诉我 ↓'),
});
