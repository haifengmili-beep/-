// 合成: 背景图 + 倒影 + 猫 + 字幕
const W = 1080, H = 1920, cv = document.getElementById('c'), ctx = cv.getContext('2d'), F = 'Title, "Noto Color Emoji", sans-serif', RED = '#c22a45', OV = 1.06;
const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, seg = (t, a, b) => smooth((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, back = (x, s = 1.7) => { x = clamp(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
const C1 = 6.5, C2 = 8.7, C3 = 13, CUT = 11;
function title(s, x, y, size, age, t, rot = 0) { if (age < 0) return; const k = age > 0.4 ? 1 : 0.4 + 0.6 * back(age / 0.35, 2.6); ctx.save(); ctx.translate(x, y + 5 * Math.sin(t * 2.6 + x)); ctx.rotate(rot + 0.012 * Math.sin(t * 2 + y)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a1c3a'; ctx.lineWidth = size * 0.3; ctx.strokeText(s, 0, 5); ctx.strokeStyle = RED; ctx.lineWidth = size * 0.2; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(s, 0, 0); ctx.restore(); }
const DM = ['妈你别贴了😂', '他嘴上嫌弃 身体很诚实', '这不就是我和我儿子', '儿子：我不认识她', '脸都挤变形了😂'], DM_END = 12.2;
function danmu(t) { DM.forEach((s, i) => { const t0 = 8.8 + i * 0.3, a = Math.min(seg(t, t0, t0 + 0.25), 1 - seg(t, DM_END - 0.3, DM_END)); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 54px ${F}`; const w = ctx.measureText(s).width, y = 105 + i * 74, x = Math.min(1040 - w, 500 + [60, 0, 90, 20, 70][i]) - (t - t0) * 135; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,28,58,.95)'; ctx.lineWidth = 12; ctx.strokeText(s, x, y); ctx.fillStyle = ['#fff', '#ffe45c', '#ffd0dc', '#c9f5ff'][i % 4]; ctx.fillText(s, x, y); ctx.restore(); }); }
function bubble(s, x, y, size, age, t, c = '#5a2a4a') { if (age < 0) return; const k = back(age / 0.3, 2.4); ctx.save(); ctx.translate(x, y + 4 * Math.sin(t * 4)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; const w = ctx.measureText(s).width + size * 1.1, h = size * 1.75; ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.stroke(); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, 0, 3); ctx.restore(); }
function lines(ls, x, y, size, age, t, st, fill = '#fff', rot = -0.05) { if (age < 0) return; const k = age > 0.4 ? 1 : 0.4 + 0.6 * back(age / 0.35, 2.6); ctx.save(); ctx.translate(x, y + 5 * Math.sin(t * 2.6)); ctx.rotate(rot + 0.012 * Math.sin(t * 2)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; for (const [c, w] of st) { ctx.strokeStyle = c; ctx.lineWidth = size * w; ls.forEach((s, i) => ctx.strokeText(s, 0, i * size * 1.16)); } ctx.fillStyle = fill; ls.forEach((s, i) => ctx.fillText(s, 0, i * size * 1.16)); ctx.restore(); }
const OR = [['#7a2c14', 0.44], ['#ffffff', 0.36], ['#f26a1b', 0.24]], YE = [['#6b3b00', 0.42], ['#ffe93b', 0.34], ['#c98a00', 0.18]];
function cloud(s, x, y, age, t) { if (age < 0) return; const k = back(age / 0.35, 2.4); ctx.save(); ctx.translate(x, y + 6 * Math.sin(t * 3 + x)); ctx.scale(k, k); ctx.fillStyle = '#fff27a'; ctx.strokeStyle = '#8a5a1a'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-95, -40); ctx.lineTo(-88, -88); ctx.lineTo(-48, -60); ctx.lineTo(48, -60); ctx.lineTo(88, -88); ctx.lineTo(95, -40); ctx.quadraticCurveTo(138, 0, 92, 46); ctx.quadraticCurveTo(50, 62, 18, 56); ctx.lineTo(0, 86); ctx.lineTo(-18, 56); ctx.quadraticCurveTo(-50, 62, -92, 46); ctx.quadraticCurveTo(-138, 0, -95, -40); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.font = `900 68px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a2f12'; ctx.fillText(s, 0, 0); ctx.restore(); }
const say = (t, s, a, b, x, y, sz = 50, c) => { if (t >= a && t < b) bubble(s, x, y, sz, t - a, t, c); };
const tag = ([x, y], n, k = 1) => { ctx.save(); ctx.font = `900 ${50 * k}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a2350'; ctx.lineWidth = 14 * k; ctx.strokeText(n, x * W, y * H); ctx.fillStyle = '#ffe23a'; ctx.fillText(n, x * W, y * H); ctx.restore(); };
function hearts(t, [x, y], n, a, b, w = 190, dx = 0) { if (t < a || t > b) return; for (let i = 0; i < n; i++) { const p = (t * 0.5 + i * 0.37) % 1, z = 74 * Math.sin(Math.PI * p) ** 0.5 * (1 + 0.25 * Math.sin(i * 5)); if (z < 6) continue; ctx.save(); ctx.globalAlpha = Math.min(1, 2.2 * (1 - p)); ctx.translate(x * W + dx + w * Math.sin(i * 2.4 + 0.6) + 24 * Math.sin(t * 3 + i), y * H + 60 - p * 300); ctx.rotate(0.25 * Math.sin(t * 2 + i * 2)); ctx.font = `${z}px "Noto Color Emoji"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(120,20,50,.35)'; ctx.shadowBlur = 14; ctx.fillText(['💗', '💕', '❤️'][i % 3], 0, 0); ctx.restore(); } }
function drops(t, [x, y], K = 1) { for (let i = 0; i < 4; i++) { const p = (t * 1.3 + i * 0.25) % 1, q = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(x * W + q * (150 + 70 * p + i * 14), y * H + 70 - 60 * p + 110 * p * p); ctx.rotate(q * 0.6); ctx.scale(K * (1 - 0.4 * p), K * (1 - 0.4 * p)); if (K > 1) { ctx.shadowColor = 'rgba(20,60,110,.75)'; ctx.shadowBlur = 8; } const g = ctx.createRadialGradient(-5, 2, 1, 0, 6, 22); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#bfe6fb'); g.addColorStop(1, '#6db8e6'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(17, 0, 13, 12); ctx.arc(0, 12, 13, 0, Math.PI); ctx.quadraticCurveTo(-17, 0, 0, -26); ctx.fill(); ctx.restore(); } }
const S_R = [['#5b1024', 0.42], ['#ffffff', 0.34], ['#d8303f', 0.20]];
function rainy(R, layer) {   // layer 1: 猫后面的雨  0: 猫前面的雨
  ctx.save(); ctx.lineCap = 'round';
  for (const [x1, y1, x0, y0, k] of R.seg) { const front = k === 0 || k === 3; if (front === !!layer) continue; if (k === 3 || k === 4) { ctx.strokeStyle = 'rgba(236,246,255,.85)'; ctx.lineWidth = 4.4; } else { const g = ctx.createLinearGradient(x0 * W, y0 * H, x1 * W, y1 * H); g.addColorStop(0, 'rgba(225,238,255,0)'); g.addColorStop(1, `rgba(238,246,255,${[0.78, 0.68, 0.42][k]})`); ctx.strokeStyle = g; ctx.lineWidth = [4.6, 3.4, 2][k]; } ctx.beginPath(); ctx.moveTo(x0 * W, y0 * H); ctx.lineTo(x1 * W, y1 * H); ctx.stroke(); }
  for (const [x, y, w, f, k] of R.ring) { if ((k === 0) === !!layer) continue; ctx.strokeStyle = `rgba(240,248,255,${0.62 * (1 - f)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x * W, y * H, w * W, w * W * 0.24, 0, 0, 7); ctx.stroke(); if (f < 0.35) { ctx.strokeStyle = 'rgba(245,250,255,.7)'; ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.lineTo(x * W, y * H - 26 * Math.sin(Math.PI * f / 0.35)); ctx.stroke(); } }
  if (!layer) for (const [x, y, f, id] of R.spl) { ctx.fillStyle = `rgba(244,250,255,${0.95 * (1 - f)})`; for (let i = 0; i < 4; i++) { const a = -Math.PI * (0.18 + 0.21 * i) + 0.3 * Math.sin(id * 3 + i), d = 8 + 40 * f * (0.7 + 0.3 * Math.sin(id + i * 2)); ctx.beginPath(); ctx.arc(x * W + Math.cos(a) * d, y * H + Math.sin(a) * d + 26 * f * f, 4.2 * (1 - 0.5 * f), 0, 7); ctx.fill(); } }
  ctx.restore();
}
const fade = (t, a, b, f) => { if (t < a || t >= b) return; ctx.save(); ctx.globalAlpha = 1 - seg(t, b - 0.25, b); f(t - a); ctx.restore(); };
const P = '#d13f6c', I = '#4a3a5e', PK = [['#5a1230', 0.44], ['#ffffff', 0.36], ['#e0366b', 0.22]], OVER = {
  phone(t, d) {
    if (t < 5.2) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 4.9, 5.2); title('儿子一接电话', 540, 175, 108, t + 0.5, t, -0.02); title('我立马假装看报纸', 540, 315, 96, t + 0.5, t, 0.015); ctx.restore(); }
    if (t < 5.0 || (t > 11.05 && t < 13.7)) { tag([d.sonTop[0], d.sonTop[1] - 0.034], '儿子'); tag([d.momTop[0], d.momTop[1] - 0.03], '妈妈'); }
    say(t, '嗯嗯，好呀～', 0.5, 2.6, 800, 1350, 54, I); say(t, '那周末一起看电影？', 3.35, 5.2, 760, 1350, 54, I);
    say(t, '📱 好呀好呀，等你哟～', 5.3, 6.65, 740, 215, 52, P);
    say(t, '到时候我去接你呀～', 6.75, 8.75, 720, 215, 56, I);
    if (t >= 6.45 && t < 9.1) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 8.85, 9.1); lines(['是个女孩的声音?!'], 540, 1500, 108, t - 6.45, t, YE, '#fff', -0.03); ctx.restore(); }
    say(t, '……妈？', 9.95, 10.75, 800, 330, 66, I);
    say(t, '我看报呢，啥也没听见！', 10.73, 12.0, 470, 1390, 58, P);
    say(t, '妈，报纸拿反了。', 12.02, 13.5, 660, 290, 72, I);
    if (t > 10.0 && t < 14) drops(t, d.momTop); say(t, '咳……我练眼力呢！', 13.95, 15.1, 430, 1400, 62, P); say(t, '……', 14.3, 15.1, 850, 345, 62, I);
  },
  proud(t, d) {
    const B = t >= CUT; hearts(t, d.momTop, 5, 0, 3, 95, 110); hearts(t, d.momTop, 5, 9.5, CUT, 80, 125);
    if (t < 8.75 || t > DM_END) { const a = B ? t - DM_END : t + 0.5; title('高傲的儿子', 300, 200, 96, a, t, -0.03); title('掉价的妈', 800, 330, 96, a - (B ? 0.15 : 0), t, 0.03); }
    const k = t > 9 && !B ? 1.2 : 1; if (t < 8.8 || B) tag(d.sonB, '儿子', k); if (t < 8.8 || (B && t < 12.2)) tag(d.momB, '我', k);
    danmu(t); say(t, '……', 2.0, 3.0, 165, 335, 60, I); say(t, '儿子～看看妈妈嘛！', 5.05, 6.8, 800, 445, 46, P); say(t, '唉……', 7.35, 8.55, 165, 335, 58, I); say(t, '妈妈最爱你啦！', 9.7, 10.95, 700, 1760, 58, P); say(t, '（翻白眼）', 13.0, 14.1, 230, 385, 50, I);
  },
  market(t, d) {
    hearts(t, d.momTop, 5, 7.7, C2, 110, -60); hearts(t, d.momTop, 5, 15.3, 18, 95, -70); if (t > C2 && t < 11.1) drops(t, d.momTop);
    if (t < 1.9) cloud('儿子', d.sonTop[0] * W, d.sonTop[1] * H - 105, t + 0.5, t); if (t < 1.4) cloud('妈妈', d.momTop[0] * W, d.momTop[1] * H - 105, t + 0.5, t);
    if (t >= C2 && t < 15.0) { tag(d.sonB, '儿子'); if (t < 10.9 || t > C3) tag(d.momB, '妈妈'); }
    say(t, '嘿咻！', 1.55, 2.4, 800, 330, 56, P); say(t, '就差一点点！', 2.55, 3.9, 770, 330, 54, P); say(t, '唉……', 2.75, 3.45, 290, 262, 60, I);
    if (t > 4.4 && t < C1) { const a = t - 4.4, k = back(a / 0.35, 2.2); ctx.save(); ctx.translate(330, 1690); ctx.rotate(-0.06 + 0.015 * Math.sin(t * 3)); ctx.scale(k, k); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2030'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-190, -70); ctx.lineTo(-60, -70); ctx.lineTo(-50, -130); ctx.lineTo(0, -70); ctx.lineTo(190, -70); ctx.lineTo(190, 70); ctx.lineTo(-190, 70); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.font = `900 66px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a2030'; ctx.fillText('个子高真好', 0, 4); ctx.restore(); }
    if (t >= C1 && t < C3) lines(['带儿子来', '是对的'], 270, t < C2 ? 230 : 250, 104, t - C1 - 0.1, t, OR);
    say(t, '好重啊……', 9.3, 10.85, 270, 640, 54, P); say(t, '给我！', 10.95, 12.1, 860, 300, 64, I); say(t, '哼，就知道叫我来当苦力', 13.4, 14.9, 600, 300, 54, I);
    if (t >= 15.05) lines(['被他识破了', '我的小心思'], 268, 372, 90, t - 15.05, t, YE);
  } };
OVER.rain = (t, d) => {
  if (t < 5.2) {
    fade(t, -1, 2.0, a => { title('下雨了', 540, 130, 112, a, t, -0.02); title('儿子来接我', 540, 262, 112, a, t, 0.012); });
    if (t < 5.0) { tag([d.sonB[0], d.sonB[1] + 0.035], '儿子', 0.95); tag([d.momB[0], d.momB[1] + 0.075], '妈妈', 0.95); }
    say(t, '哎，你肩膀都湿了！', 2.15, 3.6, 420, 215, 66, P); say(t, '没湿。', 3.65, 5.2, 800, 215, 78, I);
  } else if (t < 9.2) {
    fade(t, 5.2, 9.2, a => lines(['那年放学'], 200, 80, 78, a, t, YE, '#fff', -0.04));
    say(t, '妈妈，你肩膀湿了', 6.0, 7.45, 650, 1690, 66, I); say(t, '没湿，妈妈不冷', 7.5, 9.2, 430, 1690, 72, P);
    if (t > 8.45) hearts(t, [d.sonTop[0] + 0.15, d.sonTop[1] - 0.02], 4, 8.45, 9.2, 50, 0);
  } else {
    fade(t, 9.45, 12.8, a => { lines(['小时候 我把伞往他那边斜'], 540, 1560, 82, a, t, S_R, '#fff', -0.012); lines(['长大了 他把伞往我这边斜'], 540, 1690, 82, a - 1.15, t, S_R, '#fff', 0.008); });
    say(t, '……看路。', 11.75, 12.85, 800, 150, 68, I); say(t, '一人一半！', 12.95, 15.1, 400, 1600, 96, P);
    hearts(t, [d.momTop[0] - 0.12, d.momTop[1]], 5, 13.4, 15.1, 70, 0);
  }
};
OVER.security = (t, d) => {
  const e = t - 0.5;   // 探测仪以后的镜头整体晚半秒
  if (t < 5) {
    fade(t, -1, 2.45, a => { title('第一次坐飞机', 540, 150, 118, a, t, -0.02); title('儿子带我过安检', 540, 290, 108, a, t, 0.012); });
    if (t < 2.45) { tag([d.sonB[0], d.sonB[1] - 0.012], '儿子'); tag([d.momTop[0], d.momTop[1] - 0.022], '妈妈'); }
    say(t, '饮料不能带进去哦～', 0.4, 2.45, 700, 1530, 60, I);
    say(t, '那我喝完它！', 2.6, 3.4, 330, 330, 66, P); if (t >= 3.1 && t < 4.3) lines(['吨', '吨', '吨'].slice(0, 1 + Math.floor((t - 3.1) / 0.3)), 120, 560, 104, t - 3.1, t, YE, '#fff', -0.05);
    say(t, '嗝～', 4.45, 5, 250, 560, 84, P);
  } else if (t < 8.6) {
    say(t, '包包放这儿～', 5.7, 6.75, 330, 250, 60, P); say(t, '护照、钥匙……都齐啦！', 6.85, 8.55, 410, 250, 60, P);
  } else if (t < 11.3) {
    say(t, '儿子的背包过一下机～', 8.65, 9.45, 540, 180, 58, I);
    fade(t, 9.95, 11.3, a => lines(['好家伙', '全是妈妈塞的吃的'], 540, 1480, 112, a, t, YE, '#fff', -0.02));
  } else if (t < 14.1) {
    say(e, '胳膊抬一下～', 10.85, 11.65, 300, 330, 58, I);
    if (e >= 11.68 && e < 12.3) lines(['滴滴滴！'], 330, 1660, 120, e - 11.68, t, S_R, '#fff', -0.06);
    say(e, '肚子里……装了什么？', 12.0, 12.75, 400, 330, 60, I); say(e, '刚喝的奶茶……嘿嘿', 12.78, 13.6, 430, 1660, 66, P);
  } else {
    if (e < 15.4) { tag(d.sonB, '儿子', 0.95); }
    say(e, '包里的小鱼干，记得吃啊', 13.95, 15.5, 480, 250, 62, P); say(e, '……知道了。', 15.55, 16.6, 790, 250, 68, I);
    if (e >= 16.7) { lines(['小时候 你牵着我看世界'], 540, 132, 88, e - 16.7, t, S_R, '#fff', -0.01); lines(['长大了 我牵着你去远方'], 540, 262, 88, e - 17.7, t, S_R, '#fff', 0.008); }
    hearts(e, [d.momTop[0], d.momTop[1]], 5, 17.8, 21, 90, -40);
  }
};
OVER.sea = (T, d) => {   // t = "老时间" (见 sea_time.py), d.sh = 第几段
  const t = d.ot, cap = (s, a, x = 540, y = 190, z = 128) => lines([s], x, y, z, t - a, t, S_R, '#fff', -0.012);
  if (d.sh === 0) {
    title('带妈妈去旅游', 540, 140, 122, t + 1, t, -0.02); title('就像带个小孩', 540, 286, 118, t + 1, t, 0.012);
    if (t < 2.2) tag([d.momTop[0], d.momTop[1] - 0.045], '妈妈', 0.95); if (t < 3.0) drops(t, [d.momTop[0], d.momTop[1] + 0.02], 1.7);
    say(t, '累不累？', .6, 2.5, 250, 560, 84, I); cap('包 我来背', 3.6, 540, 1785, 116); say(t, '不累！', 5.35, 6.6, 215, d.momTop[1] * H - 105, 80, P);
  } else if (d.sh === 1) {
    cap('瓶盖 我来拧', 3.8, 540, 175, 118); if (t < 3.95) drops(t, [d.momTop[0], d.momTop[1] + 0.03], 1.9);
    if (t >= 4.63 && t < 5.25) lines(['啵！'], 205, 560, 170, t - 4.63, t, YE, '#fff', -0.08);
  } else if (d.sh === 2) {
    const u = t - 6.8; cap('照片 我来拍', 7.0);
    const x0 = d.momTop[0] * W - 235, x1 = d.momTop[0] * W + 235, y0 = d.momTop[1] * H - 120, y1 = y0 + 960, L = 80; ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(30,40,80,.5)'; ctx.shadowBlur = 8; for (const [x, y, a, b] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x + a * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + b * L); ctx.stroke(); } ctx.restore();
    for (const f of [0.62, 1.24]) if (u >= f && u < f + 0.55) { if (u < f + 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - (u - f) / 0.14)})`; ctx.fillRect(0, 0, W, H); } lines(['咔嚓！'], 235, 1740, 104, u - f, t, YE, '#fff', -0.07); }
  } else if (d.sh === 3) {
    const u = t - 8.3; say(t, '妈？！', 8.48, 9.1, 800, 330, 92, I); say(t, '妈——？', 9.88, 10.38, 760, 330, 92, I); cap('人多 我来捞', 11.62, 540, 175, 124);
    if (u >= 2.16 && u < 2.75) lines(['！'], d.sonTop[0] * W + 10, d.sonTop[1] * H - 95, 170, u - 2.16, t, YE, '#fff', 0.08);
  }
};
const cache = {}, load = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(u)); i.src = u; });
// 路人猫: 跟背景用同一个取景窗口, 每只绕着脚底轻轻晃、一颠一颠
async function crowd(d, pl, w, h, L) {
  for (const n of L.split(' ')) { const im = cache['cw' + n] ??= softShadow(await load(`/p/cw_${n}.png`)), f = cache['cj' + n] ??= await (await fetch(`/p/cw_${n}.json`)).json(), r = +n[1], front = n[0] === 'f', a = d.ot * (3.1 + r * 0.43) + r * 2.1, k = W / w, x0 = pl.width * (0.5 + d.cx * H / W / OV) - w / 2, y0 = pl.height * (0.5 - d.cy / OV) - h / 2;
    const u = front ? Math.min(1, Math.max(0, (d.ot - 11.54 - r * 0.02) / 0.34)) : 0, e = u * u * (3 - 2 * u), dx = -[0.14, 0.19][r] * e * pl.width, lean = -0.12 * Math.sin(Math.PI * u);   // 儿子往外拽时前排被挤开
    ctx.save(); ctx.filter = `brightness(1.05) saturate(1.06) blur(${front ? 1.2 : r > 4 ? 3.5 : 1.6}px)`; ctx.scale(k, k); ctx.translate(-x0 + f[0] * pl.width + (front ? dx : 0), -y0 + f[1] * pl.height); ctx.rotate(0.016 * Math.sin(a) + lean); ctx.scale(1, 1 + 0.008 * Math.sin(a * 2)); ctx.drawImage(im, -f[0] * pl.width, -f[1] * pl.height, pl.width, pl.height); ctx.restore(); }
}
// 渲出来的地面影子压在真沙滩上太黑: 只把影子 (纯黑半透明的像素) 减淡
function softShadow(im) { const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), x = c.getContext('2d', { willReadFrequently: true }), y0 = Math.round(im.height * 0.55); x.drawImage(im, 0, 0); const q = x.getImageData(0, y0, im.width, im.height - y0), p = q.data; for (let i = 0; i < p.length; i += 4) { const a = p[i + 3]; if (a && p[i] + p[i + 1] + p[i + 2] < 24) { const u = a / 255; p[i] = 46; p[i + 1] = 30; p[i + 2] = 26; p[i + 3] = 255 * u * (0.50 + 0.34 * u); } } x.putImageData(q, 0, y0); return c; }
// 真实照片背景 (realbg.py): 海面一行一行地起伏, 近处浪大远处浪小; 云慢慢飘
const SEA = { seadrink: [0.472, 0.72], seaphoto: [0.484, 0.77], seadusk: [0.50, 0.82] }, SKY = { seawalk: 0.24, seacrowd: 0.23, seadusk: 0.44 };
async function livePhoto(d, pk, pl, w, h) {
  const X = pl.width, Y = pl.height, t = d.t, win = [X * (0.5 + d.cx * H / W / OV) - w / 2, Y * (0.5 - d.cy / OV) - h / 2, w, h, 0, 0, W, H], c = cache._l ??= Object.assign(document.createElement('canvas'), { width: X, height: Y }), x = c.getContext('2d'), s = SEA[pk], k = SKY[pk]; ctx.drawImage(pl, ...win);
  if (s) { const m = cache[pk + '_sea'] ??= await load(`/p/${pk}_sea.png`), a = s[0] * Y, b = s[1] * Y; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, X, Y);
    for (let y = a; y < b; y += 3) { const p = (y - a) / (b - a), A = 1 + 9 * p, q = 46 * Math.log(1 + 9 * p) / 4.2; x.drawImage(pl, 0, y + A * (Math.sin(q - t * 2.3) + 0.4 * Math.sin(q * 2.3 - t * 3.1)), X, 4, A * 0.9 * Math.sin(q * 0.6 + t * 1.3), y, X, 4); }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); ctx.drawImage(c, ...win); }
  if (k) { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, X, Y); x.drawImage(pl, 5 * d.ot % 40, 0); x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, (k - 0.05) * Y, 0, k * Y); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, X, Y); ctx.drawImage(c, ...win); }
}
window.comp = async (movie, name, cover) => {
  const d = await (await fetch(`/c/${name}.json`)).json(), cat = movie === 'sea' ? softShadow(await load(`/c/${name}.png`)) : await load(`/c/${name}.png`), pk = d.plate ?? d.set, pl = pk === d.set ? cache[pk] ??= await load(`/p/${pk}.png`) : await load(`/p/${pk}.png`), q = 1 / (d.zoom * d.pz * OV), w = pl.width * q, h = pl.height * q;
  ctx.imageSmoothingQuality = 'high'; ctx.filter = 'none'; if (movie === 'sea') await livePhoto(d, pk, pl, w, h); else { ctx.filter = d.set === 'entrance' ? 'brightness(1.06) saturate(1.08)' : 'brightness(1.16) saturate(1.12)'; ctx.drawImage(pl, pl.width * (0.5 + d.cx * H / W / OV) - w / 2, pl.height * (0.5 - d.cy / OV) - h * 0.5, w, h, 0, 0, W, H); }
  if (movie === 'rain') { ctx.filter = 'none'; rainy(d.rain, 1); }
  const fy = d.foot[1] * H; if (!['entrance', 'living', 'belt', 'xray'].includes(d.set) && movie !== 'sea') { ctx.save(); ctx.beginPath(); ctx.rect(0, fy - 6, W, H); ctx.clip(); if (movie === 'rain') { const c2 = cache._r ??= Object.assign(document.createElement('canvas'), { width: W, height: H }), x2 = c2.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.clearRect(0, 0, W, H); x2.setTransform(1, 0, 0, -1, 0, 2 * fy + 14); x2.drawImage(cat, 0, 0, W, H); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'destination-in'; const g = x2.createLinearGradient(0, fy, 0, fy + 420); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x2.fillStyle = g; x2.fillRect(0, 0, W, H); ctx.filter = 'blur(6px)'; ctx.drawImage(c2, 0, 0); } else { ctx.globalAlpha = 0.17; ctx.filter = 'blur(7px)'; ctx.translate(0, 2 * fy + 14); ctx.scale(1, -1); ctx.drawImage(cat, 0, 0, W, H); } ctx.restore(); }
  if (d.crowd) await crowd(d, pl, w, h, 'b9 b7 b6 b5 b8 b2 b1 b3 b0 b4');
  ctx.filter = 'brightness(1.05) saturate(1.06)'; ctx.drawImage(cat, 0, 0, W, H); if (d.crowd) await crowd(d, pl, w, h, 'f0 f1'); ctx.filter = 'none'; if (movie === 'rain') { rainy(d.rain, 0); if (d.set === 'school') { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,190,110,.20)'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
  const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 0.68); g.addColorStop(0, 'rgba(40,20,30,0)'); g.addColorStop(1, 'rgba(40,20,30,.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (cover === 'rain') { { const o = Object.assign(document.createElement('canvas'), { width: ctx.canvas.width, height: ctx.canvas.height }), x = o.getContext('2d'); x.filter = 'blur(26px)'; x.drawImage(ctx.canvas, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, o.height * 0.235); g.addColorStop(0, '#000'); g.addColorStop(0.9, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, o.width, o.height); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0); ctx.restore(); }   // 校牌虚掉, 让出标题
    lines(['伞往你那边斜'], 540, 335, 152, 1, 0, S_R, '#fff', -0.02); } else if (cover === 'security') { title('第一次坐飞机', 540, 1225, 142, 1, 0, -0.02); title('儿子带我过安检', 540, 1375, 122, 1, 0, 0.012); } else if (cover === 'sea') { title('带妈妈去旅游', 540, 1335, 124, 1, 0, -0.015); title('就像带个小孩', 540, 1482, 134, 1, 0, 0.01); } else if (cover === 'phone') { lines(['儿子接电话'], 410, 392, 112, 1, 0, YE, '#fff', -0.02); lines(['妈妈假装看报纸'], 410, 512, 104, 1, 0, YE, '#fff', 0.015); } else if (cover === 'proud') { title('高傲的儿子', 400, 345, 128, 1, 0, -0.03); title('掉价的妈', 800, 500, 118, 1, 0, 0.02); } else if (cover) lines(['带儿子来', '是对的'], 285, 345, 122, 1, 0, OR, '#fff', -0.03); else OVER[movie](d.t, d);
  return cv.toDataURL('image/jpeg', 0.95);
};
document.fonts.load('900 50px Title', '喵').then(() => { window.READY = true; });
