// 《假如你家狗摇尾巴每分钟快一倍》 3D 版 — window.renderAt(t) 决定性渲染一帧.
import * as THREE from 'three';
import { clamp, smooth, lerp, back, bounce, rng, canvasTex, std, mesh, box, makePerson } from './lib.js';
import { makeAlien, makeDog, makeUFO, makeRoom } from './chars.js';
import { W, H, ctx, scene, camera, hemi, sun, setSky, showHearts, txt, pill, pop, bubble, proj, projP, run, titleCard, endCard,
         INK, PINK, MINT, SKY, LAV } from './engine.js';

// [时长, 名字, 速度起, 速度止, 字幕, 英文, HUD行1, HUD行2, 标签]
const SCENES = [
  [3.0, 'title', 1, 1, '', '', '', '', ''],
  [3.2, 'm1', 1, 1, '第1分钟：每秒摇1下\n正常的快乐小狗', 'Minute 1: one wag per second. A normal happy dog.', '风力：无', '主人：摸摸头', '每分钟快一倍'],
  [3.2, 'm2', 2, 2, '第2分钟：每秒2下\n尾巴开始“啪啪”拍沙发', 'Minute 2: two wags a second. Thwack, thwack on the sofa.', '风力：微风', '沙发：被拍了', '×2'],
  [3.2, 'm3', 4, 4, '第3分钟：每秒4下\n变成了一台小电扇', 'Minute 3: four a second. It\'s a little desk fan now.', '风力：3级', '主人：头发乱了', '×2'],
  [3.4, 'm4', 8, 8, '第4分钟：每秒8下\n作业被吹飞了', 'Minute 4: eight a second. The homework blows away.', '风力：6级', '作业：飞了', '×2'],
  [3.4, 'm5', 16, 16, '第5分钟：每秒16下\n后腿离地了……', 'Minute 5: sixteen a second. The back legs leave the floor...', '风力：9级', '重力：失效中', '×2'],
  [3.6, 'm6', 32, 32, '第6分钟：尾巴变成螺旋桨\n起飞！', 'Minute 6: the tail becomes a propeller. Liftoff!', '高度：300米', '主人：快回来！', '已起飞'],
  [3.8, 'm7', 64, 64, '第7分钟：飞出了地球\n外星人以为遇到了同类', 'Minute 7: out of the atmosphere. An alien thinks it found its own kind.', '高度：太空', '外星人：同类？', '已出圈'],
  [4.6, 'why', 0, 0, '真实的狗不会越摇越快\n但摇法能看出它的心情', 'Real dogs don\'t speed up forever, but the way they wag shows how they feel.', '', '', ''],
  [4.8, 'back', 64, 2, '外星人把它送回了家\n一见到你，尾巴摇得刚刚好', 'The alien flies it home. Seeing you, the tail wags just right.', '状态：回家了', '尾巴：偏右摇', '见到你了'],
  [3.6, 'end', 0, 0, '', '', '', '', ''],
];
const DANMAKU = ['螺旋桨小狗', '起飞了哈哈哈', '外星人：兄弟！', '这是什么品种', '摇出残影了', '作业被吹飞是真的', 'awsl', '+1',
  '我家狗见我也这样', '哈哈哈哈哈', '小狗无人机', '太空狗', '同类？？', '可以带我飞吗'];

// ------------------------------------------------------------------ 卧室
const R = makeRoom(); scene.add(R.room);
// ------------------------------------------------------------------ 马卡龙小城 (飞行段, 往后滚动)
const city = new THREE.Group(); scene.add(city);
const cityRoll = new THREE.Group(); city.add(cityRoll);
{
  const grass = mesh(new THREE.PlaneGeometry(200, 400), std('#8fd67a'), false, true); grass.rotation.x = -Math.PI / 2; city.add(grass);
  const winTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0)';
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let y = 10; y < h - 8; y += 22) for (let x = 8; x < w - 8; x += 20) g.fillRect(x, y, 10, 13); });
  const r = rng(31), cols = ['#f48fb1', '#7fb8f0', '#f9d56e', '#9ad7a0', '#b79cf0', '#ff9e80'];
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * 60, z = -r() * 160 + 20, h = 2 + r() * 9, w = 2 + r() * 2.5;
    if (Math.abs(x) < 3) continue;
    const c = cols[i % cols.length];
    const b = box(w, h, w, c, 0.2); b.position.set(x, h / 2, z); cityRoll.add(b);
    const roof = box(w * 0.7, 0.5, w * 0.7, '#ffffff', 0.15); roof.position.set(x, h + 0.25, z); cityRoll.add(roof);
    for (const sx of [-1, 1]) { const wp = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.85), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.7 })); wp.position.set(x, h / 2, z + w / 2 + 0.01); if (sx > 0) cityRoll.add(wp); }
  }
  for (let i = 0; i < 40; i++) {   // 树
    const x = (r() < 0.5 ? -1 : 1) * (2 + r() * 2), z = -i * 4 + 20;
    const tr = box(0.3, 0.8, 0.3, '#a8754a', 0.05); tr.position.set(x, 0.4, z); cityRoll.add(tr);
    const cr = box(1.2, 1.1, 1.2, '#5aae73', 0.3); cr.position.set(x, 1.3, z); cityRoll.add(cr);
  }
  const road = mesh(new THREE.PlaneGeometry(3, 400), std('#f6e1c8'), false, true); road.rotation.x = -Math.PI / 2; road.position.y = 0.01; city.add(road);
}
const clouds = [];
for (let i = 0; i < 10; i++) {
  const g = new THREE.Group(); const r = rng(50 + i);
  for (let k = 0; k < 4; k++) { const c = box(1.4 + r() * 1.2, 0.9 + r() * 0.5, 1.2, std('#ffffff', { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25 }), 0.4); c.position.set(k * 0.9 - 1.3, r() * 0.4, r() * 0.4); g.add(c); }
  scene.add(g); clouds.push(g);
}
// ------------------------------------------------------------------ 太空 T 台 (外星人在这里)
const space = new THREE.Group(); scene.add(space);
{
  const ground = mesh(new THREE.PlaneGeometry(80, 80), std('#c2a6ee'), false, true); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; space.add(ground);
  const runway = box(3.6, 0.12, 40, '#4b3a9a', 0.03); runway.position.set(0, 0.06, -14); space.add(runway);
  for (const sx of [-1, 1]) { const e = box(0.08, 0.14, 40, std('#9f8cff', { emissive: new THREE.Color('#7f6cf0'), emissiveIntensity: 0.8 }), 0.02); e.position.set(sx * 1.8, 0.08, -14); space.add(e); }
  for (let i = 0; i < 16; i++) { const d = box(0.1, 0.02, 0.9, std('#79d3a6', { emissive: new THREE.Color('#5fc79a'), emissiveIntensity: 0.4 }), 0.01); d.position.set(0, 0.13, 4 - i * 2.2); space.add(d); }
  const p1 = mesh(new THREE.SphereGeometry(5, 32, 20), std('#f59ab8'), false, false); p1.position.set(-22, 18, -70); space.add(p1);
  const r1 = mesh(new THREE.TorusGeometry(8, 0.6, 8, 60), std('#ffd36e'), false, false); r1.rotation.set(1.2, 0.3, 0); r1.position.copy(p1.position); space.add(r1);
  const earth = mesh(new THREE.SphereGeometry(4, 32, 20), std('#6fb6f0'), false, false); earth.position.set(16, 14, -50); space.add(earth);
  for (let i = 0; i < 5; i++) { const c = mesh(new THREE.SphereGeometry(1.4, 16, 10), std('#7fcf8a'), false, false); c.scale.set(1, 0.5, 1); const a = i * 1.3; c.position.set(16 + 3.4 * Math.cos(a), 14 + 2.2 * Math.sin(a * 1.7), -50 + 3.4 * Math.sin(a)); space.add(c); }
}
// 舞台
const stage = mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 48), std('#ffffff'), false, true); stage.position.y = -0.2; scene.add(stage);

const dog = makeDog(); scene.add(dog.root);
const girl = makePerson(); scene.add(girl.root);
const alien = makeAlien(); scene.add(alien.root);
const ufo = makeUFO(0); scene.add(ufo.root);
const fan = new THREE.Group(); scene.add(fan);   // 风的线条 (2D 画)

const drop = (lt, h = 6, d = 0.7) => (1 - bounce(lt / d)) * h;
function windLines(lt, x0, y0, n, len, strength, dir = 1) {   // 风: 白色弧线向一个方向吹
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round';
  const r = rng(77);
  for (let i = 0; i < n; i++) {
    const y = y0 + (r() - 0.5) * 700, sp = 900 + r() * 700, ph = r();
    const u = ((lt * sp / 1000) + ph) % 1, x = x0 + dir * u * 1100;
    ctx.globalAlpha = Math.sin(Math.PI * u) * strength; ctx.lineWidth = 6 + r() * 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dir * len / 2, y - 30, x + dir * len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function setup(name, lt, dur, gt, L) {
  R.room.visible = false; city.visible = false; space.visible = false; stage.visible = false;
  clouds.forEach(c => c.visible = false);
  dog.root.visible = girl.root.visible = alien.root.visible = ufo.root.visible = false;
  dog.root.position.set(0, 0, 0); dog.root.rotation.set(0, 0, 0); dog.root.scale.setScalar(1);
  girl.root.rotation.set(0, 0, 0); girl.root.scale.setScalar(1);
  alien.root.position.set(0, 0, 0); alien.root.rotation.set(0, 0, 0); alien.root.scale.setScalar(0.8);
  setSky('#79b6f0', '#cfe6fb'); sun.position.set(4, 9, 6); sun.target.position.set(0, 0, 0);
  let camPos = [0, 2.4, 12.5], camTgt = [0, 1.6, 0], shake = 0, zoom;
  // 卧室: 狗在地毯上 (侧身对镜头, 尾巴看得清), 主人在右边
  const roomBase = (wind, gOpt = {}) => {
    R.room.visible = true; R.update(gt, wind); hemi.color.set('#fff2ec');
    girl.root.position.set(1.25, 0, -0.5); girl.root.rotation.y = -0.6; girl.update(gt, gOpt);
    dog.root.position.set(-0.5, 0, 0.5); dog.root.rotation.y = 1.25;
  };
  switch (name) {
    case 'title': {
      roomBase(0, { reach: true, headYaw: -0.3 });
      dog.update(gt, { hz: 1, amp: 0.5, bias: 0.25, eyes: 'happy', yaw: -0.7, tilt: 0.15 * Math.sin(lt * 2) });
      camPos = [0, 2.4, 12]; camTgt = [0.3, 1.8, 0];
      break;
    }
    case 'm1': {
      roomBase(0, { reach: true, headYaw: -0.3 });
      dog.update(gt, { dropY: drop(lt, 6), hz: 1, amp: 0.5, bias: 0.2, eyes: 'happy', yaw: -0.5, tilt: 0.12 * Math.sin(lt * 2) });
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.9, 0]); pill('摇～ 摇～', x, y - 20, 40, MINT, '#fff', lt - 0.8); });
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('乖～', x, y - 30, 44, lt - 1.4, 1); });
      camPos = [0, 2.3, 11]; camTgt = [0.2, 1.6, 0];
      break;
    }
    case 'm2': {
      roomBase(0.1, { headYaw: -0.3 });
      dog.root.position.set(-0.6, 0, -1.2);
      dog.update(gt, { dropY: drop(lt, 6), hz: 2, amp: 0.7, bias: 0.1, eyes: 'happy', yaw: -0.4 });
      const hit = Math.sin(2 * Math.PI * 2 * gt) > 0.9;
      L(() => { if (hit && lt > 0.7) { const [x, y] = proj(dog.tailRoot, [0.6, 0.6, 0]); pop('啪！', x, y - 40, 70, '#f2a23a', 0.3); } });
      L(() => pill('沙发：+1 拍', 760, 1270, 44, PINK, '#fff', lt - 1.2));
      camPos = [0.3, 2.2, 10.5]; camTgt = [-0.2, 1.3, -1.0];
      break;
    }
    case 'm3': {
      const wind = smooth((lt - 0.4) / 0.6) * 0.4;
      roomBase(wind, { blow: lt > 0.6, shock: lt > 1.4 && lt < 2.2, headYaw: -0.4 });
      dog.update(gt, { dropY: drop(lt, 6), hz: 4, amp: 0.75, eyes: 'happy', yaw: -0.4 });
      L(() => { if (lt > 0.5) windLines(lt, 120, 1000, 10, 220, 0.8 * wind / 0.4, 1); });
      L(() => pill('呼——', 360, 1270, 46, SKY, '#fff', lt - 0.7));
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('我的刘海！', x, y - 30, 42, lt - 1.5, 1); });
      camPos = [0.2, 2.4, 11]; camTgt = [0.3, 1.7, 0];
      break;
    }
    case 'm4': {
      const wind = 0.4 + 0.6 * smooth((lt - 0.3) / 0.6);
      roomBase(wind, { blow: true, shock: true, reach: lt > 1.6, headYaw: -0.2 });
      dog.update(gt, { dropY: drop(lt, 6), hz: 8, amp: 0.8, eyes: 'happy', yaw: -0.4, fly: lt > 1 });
      L(() => windLines(lt, 60, 950, 16, 260, 0.9, 1));
      L(() => pop('作业！！', 760, 600, 90, '#e8455e', lt - 1.0));
      L(() => pill('摇出残影了', 330, 1270, 44, LAV, '#fff', lt - 1.6));
      camPos = [0.2, 2.6, 12]; camTgt = [0.2, 1.9, 0];
      shake = 0.02;
      break;
    }
    case 'm5': {      // 后腿离地, 开始悬浮
      const lift = smooth((lt - 0.6) / 1.8);
      roomBase(1, { blow: true, shock: true, reach: true, headYaw: -0.1 });
      dog.root.rotation.z = -0.25 * lift; dog.root.rotation.y = 1.25;
      dog.update(gt, { hz: 16, amp: 0.85, eyes: 'wide', yaw: -0.3, fly: true, dropY: lift * 1.1 + 0.08 * Math.sin(gt * 9) * lift });
      L(() => windLines(lt, 60, 950, 20, 300, 1, 1));
      L(() => { const [x, y] = proj(dog.root, [0, 0.0, 0]); if (lift > 0.2) pill('离地 ' + Math.round(lift * 50) + ' 厘米', x, y + 40, 40, SKY, '#fff', lt - 0.8); });
      L(() => { const [x, y] = proj(dog.headPivot, [0, 1.0, 0]); bubble('诶？', x, y - 30, 50, lt - 1.4, -1); });
      camPos = [0.2, 2.4, 11.5]; camTgt = [0.1, 1.9, 0];
      shake = 0.03;
      break;
    }
    case 'm6': {      // 螺旋桨起飞, 飞过马卡龙小城
      city.visible = true; setSky('#5fa8f2', '#d6ecff');
      cityRoll.position.z = gt * 0 + lt * 14;
      clouds.forEach((c, i) => { c.visible = true; const r = rng(i + 9); c.position.set((r() - 0.5) * 18, 4 + r() * 6, ((-60 + r() * 70 + lt * 10) % 70) - 50); });
      const up = smooth(lt / 1.2);
      dog.root.position.set(0, lerp(5, 9.5, up), 0); dog.root.rotation.set(0.25, 0.9 + 0.1 * Math.sin(lt * 2), 0.08 * Math.sin(lt * 3));
      dog.update(gt, { spin: 30, eyes: 'happy', fly: true, tongue: 1, yaw: -0.3 });
      sun.position.set(4, 18, 6); sun.target.position.set(0, 8, 0);
      L(() => pop('起飞！', 540, 470, 120, '#ff7a2e', lt - 0.3));
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.6, 0]); pill('螺旋桨模式', x, y - 70, 42, '#e8455e', '#fff', lt - 1.2); });
      camPos = [3.2, lerp(7.2, 12.2, up), 10]; camTgt = [0, lerp(5.2, 9.6, up), 0];
      zoom = 1;
      break;
    }
    case 'm7': {      // 飞到太空, 外星人以为是同类
      space.visible = true; setSky('#6a4fc8', '#f6b0d4'); hemi.color.set('#f3eaff');
      const d = smooth(lt / 1.2);
      dog.root.position.set(-0.6, lerp(7, 1.5, d) + 0.15 * Math.sin(gt * 3), 0.8); dog.root.rotation.y = 0.7;
      dog.update(gt, { spin: 34, eyes: 'happy', fly: true, yaw: 0.3 });
      alien.root.position.set(1.2, 0.12, 0); alien.root.rotation.y = -0.5;
      const sp = lt > 1.4;   // 外星人的天线也转成螺旋桨
      alien.update(gt, { shock: lt < 1.4, happy: lt > 2.4, ant: sp ? 0.9 * Math.sin(gt * 50) : null, yaw: -0.3, pitch: -0.15, wave: lt > 2.4, haloGlow: sp ? 1.2 : 0 });
      ufo.root.position.set(-2.8, 6.4, -4); ufo.update(gt, { beam: 0 });
      L(() => { const [x, y] = proj(alien.headG, [0, 1.6, 0]); bubble('同类？！', x, y - 50, 50, lt - 0.9, 1); });
      L(() => pill('外星人：兄弟！', 760, 1280, 44, MINT, '#fff', lt - 2.4));
      camPos = [0, 3.2, 13.5]; camTgt = [0, 2.6, 0];
      shake = 0.025 + 0.03 * smooth((lt - 1.4) / 0.4);
      break;
    }
    case 'why': {
      stage.visible = true; stage.material.color.set('#c7b2f0'); setSky('#a98ae0', '#d8c6f6');
      dog.root.position.set(-0.2, 0, 0.5); dog.root.rotation.y = Math.PI + 0.35 + 0.15 * Math.sin(lt * 0.8);
      const ph = lt < 2.4 ? 0 : 1;
      dog.update(gt, ph === 0 ? { dropY: drop(lt, 5), hz: 2.2, amp: 0.6, bias: 0.3, eyes: 'happy' }
                              : { hz: 6, amp: 0.15, bias: 0, eyes: 'wide', pitch: 0.1 });
      ['又宽又松地摇：友好、兴奋', '尾巴高高的、快速小幅抖：可能紧张', '见到主人：更多往右摇', '读心情要看耳朵和全身']
        .forEach((s, i) => L(() => pill(s, 540, 270 + i * 106, 38, '#ffffff', INK, lt - 0.3 - i * 0.75)));
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.9, 0]); pill(ph === 0 ? '大幅放松地摇' : '小幅快速地抖', x, y - 30, 38, ph === 0 ? MINT : '#e8455e', '#fff', ph === 0 ? lt - 0.8 : lt - 2.4); });
      camPos = [0, 2.3, 10.5]; camTgt = [0, 1.4, 0];
      break;
    }
    case 'back': {    // 光柱把狗送回家, 尾巴慢下来, 偏右摇
      R.room.visible = true; R.update(gt, 0); hemi.color.set('#ffe6d6');
      girl.root.position.set(1.3, 0, -0.3); girl.root.rotation.y = -0.7; girl.update(gt, { reach: lt > 1.6, shock: lt < 1.2, headYaw: -0.2 });
      dog.root.position.set(-0.3, 0, 0.4); dog.root.rotation.y = 1.3;
      const d = lt < 1.2 ? lerp(4.2, 0, smooth(lt / 1.2)) : 0;
      const hz = lt < 1.4 ? 10 : lerp(10, 2, smooth((lt - 1.4) / 1.2));
      dog.update(gt, { dropY: d, fly: d > 0.1, hz, amp: 0.55, bias: 0.4 * smooth((lt - 1.6) / 0.6), eyes: 'happy', yaw: -0.6, hop: lt > 2.8 ? 0.4 : 0 });
      ufo.root.position.set(-0.3, 7.2, 0.4); ufo.update(gt, { beam: 1 - smooth((lt - 1.4) / 0.5), beamLen: 7.2 });
      if (lt > 2.0) showHearts(lt, 0.4, 1.2, 0.5);
      L(() => { const [x, y] = proj(girl.root, [0, 3.6, 0]); bubble('回来啦！', x, y - 30, 46, lt - 1.4, 1); });
      L(() => { const [x, y] = proj(dog.tailRoot, [0, 0.9, 0]); pill('尾巴偏右 = 见到你开心', x, y - 40, 36, MINT, '#fff', lt - 2.6); });
      camPos = [0, 2.5, 11.5]; camTgt = [0.3, 1.7, 0];
      break;
    }
    case 'end': {
      stage.visible = true; stage.material.color.set('#f9b6cd'); setSky('#f597bc', '#ffd0e0');
      girl.root.position.set(0.85, 0, -0.3); girl.root.rotation.y = -0.3; girl.root.scale.setScalar(0.55); girl.update(gt, { wave: true });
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
  hud: { title: '狗狗摇尾速度', sub: 'T A I L   W A G S', fmt: v => String(Math.round(v)), unit: '次/秒',
         tagColor: n => n === 'back' ? MINT : n === 'm6' || n === 'm7' ? '#7c5ad6' : '#e8587e' },
  danmaku: { words: DANMAKU, from: 'm7', to: 'why' },
  shake: { m7: 0.01 }, camScale: 1.3,
  titleCard: lt => titleCard(lt, '假如你家狗摇尾巴', '每分钟快一倍', '会发生什么？'),
  endCard: lt => endCard(lt, '它摇得最快的时候，是你回家的时候', '你家狗狗尾巴摇多快？', '评论区告诉我 ↓'),
});
