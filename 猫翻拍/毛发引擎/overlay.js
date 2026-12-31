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
function drops(t, [x, y]) { for (let i = 0; i < 4; i++) { const p = (t * 1.3 + i * 0.25) % 1, q = i % 2 ? 1 : -1; ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(x * W + q * (150 + 70 * p + i * 14), y * H + 70 - 60 * p + 110 * p * p); ctx.rotate(q * 0.6); ctx.scale(1 - 0.4 * p, 1 - 0.4 * p); const g = ctx.createRadialGradient(-5, 2, 1, 0, 6, 22); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#bfe6fb'); g.addColorStop(1, '#6db8e6'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(17, 0, 13, 12); ctx.arc(0, 12, 13, 0, Math.PI); ctx.quadraticCurveTo(-17, 0, 0, -26); ctx.fill(); ctx.restore(); } }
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
    if (e >= 16.7) { lines(['小时候 你牵着我看世界'], 540, 1600, 84, e - 16.7, t, S_R, '#fff', -0.01); lines(['长大了 我牵着你去远方'], 540, 1730, 84, e - 17.7, t, S_R, '#fff', 0.008); }
    hearts(e, [d.momTop[0], d.momTop[1]], 5, 17.8, 21, 90, -40);
  }
};
// ---- 06 我妈真的太唠叨了
function nagb(s, x, y, size, age, t, i) {   // 妈妈的唠叨泡泡: 越堆越多, 把儿子围住
  if (age < 0) return; const k = back(age / 0.3, 2.6); ctx.save(); ctx.translate(x + 6 * Math.sin(t * 2.3 + i * 2), y + 7 * Math.sin(t * 2.9 + i)); ctx.rotate(0.05 * Math.sin(i * 2.7) + 0.012 * Math.sin(t * 3 + i)); ctx.scale(k, k); ctx.font = `900 ${size}px ${F}`; const w = ctx.measureText(s).width + size * 0.95, h = size * 1.6;
  ctx.shadowColor = 'rgba(90,20,50,.30)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fillStyle = ['#ffe3ec', '#fff3c9', '#e2f6e6', '#ffe9d6', '#ffd9de', '#e6f2ff'][i % 6]; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#d13f6c'; ctx.lineWidth = 5; ctx.stroke(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#a02450'; ctx.fillText(s, 0, 3); ctx.restore();
}
function steam(t, [x, y], a) { for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const p = (t * 1.5 + i / 4) % 1; ctx.save(); ctx.globalAlpha = a * 0.85 * Math.sin(Math.PI * p); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(80,60,90,.35)'; ctx.shadowBlur = 14; ctx.beginPath(); const cx = x * W + q * (215 + 150 * p), cy = y * H + 60 - 130 * p, r = 24 + 38 * p; ctx.arc(cx, cy, r, 0, 7); ctx.arc(cx + r * 0.8, cy + 10, r * 0.7, 0, 7); ctx.arc(cx - r * 0.7, cy + 12, r * 0.65, 0, 7); ctx.fill(); ctx.restore(); } }
function vein(t, x, y, z) { const k = 1 + 0.12 * Math.sin(t * 16); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = `${z}px "Noto Color Emoji"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💢', 0, 0); ctx.restore(); }
const G_ = [['#2c3a1c', 0.40], ['#ffffff', 0.32], ['#5a7a2c', 0.18]], NAG = [['多喝热水！', 0.05, 235, 690, 70], ['鸡蛋带上！', 0.85, 235, 555, 70], ['香肠带上！', 1.65, 240, 420, 74], ['辣酱带上！', 2.4, 790, 390, 80], ['秋裤带上！', 3.1, 255, 285, 80], ['白菜也带上！', 3.85, 778, 240, 84]];
OVER.nag = (t, d) => {
  if (t < 7.6) fade(t, -1, 2.35, a => { title('我妈真的', 540, 150, 116, a, t, -0.02); title('太！唠！叨！了！', 540, 295, 116, a, t, 0.012); });
  if (t < 5.35) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 5.0, 5.35); NAG.forEach(([s, a, x, y, z], i) => nagb(s, x, y, z, t - a, t, i)); ctx.restore(); }
  if (t < 4.5) tag([d.sonB[0], d.sonB[1] - 0.01], '儿子', 0.95); if (t > 8.0 && t < 11.1) { tag([d.sonTop[0], d.sonTop[1] - 0.02], '儿子', 0.95); tag([d.momTop[0], d.momTop[1] - 0.03], '妈妈', 0.95); }
  if (t > 4.9 && t < 6.95) { const a = win(t, 4.95, 5.2, 6.7, 6.95); steam(t, d.sonTop, a); if (a > 0.5) vein(t, d.sonTop[0] * W + 215, d.sonTop[1] * H + 130, 120); }
  if (t >= 5.72 && t < 7.05) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 6.85, 7.05); lines(['妈！', '知道啦！'], 560, 1400, 190, t - 5.72, t, S_R, '#fff', -0.04); ctx.restore(); }
  say(t, '好好好，妈不说了……', 7.3, 8.75, 420, 1560, 66, P);
  if (t > 8.9 && t < 11.2) tag([d.dadTop[0], d.dadTop[1] - 0.03], '爸爸', 0.95);
  say(t, '你怎么这么啰嗦！', 9.0, 10.25, 690, 300, 72, '#3d4a2a'); say(t, '难怪儿子嫌你烦！', 10.3, 11.4, 690, 300, 76, '#3d4a2a');
  say(t, '……哦。', 11.7, 12.6, 420, 570, 76, P);
  if (t > 11.9 && t < 13.0) tear(t, d.momF, win(t, 11.95, 12.15, 12.75, 12.95));
  if (t >= 13.98 && t < 15.35) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 15.15, 15.35); lines(['不许说我妈！'], 565, 300, 146, t - 13.98, t, S_R, '#fff', -0.035); ctx.restore(); }
  say(t, '我能嫌她烦', 15.45, 16.95, 330, 230, 84, I); if (t >= 16.05 && t < 16.95) lines(['你，不行！'], 660, 400, 128, t - 16.05, t, S_R, '#fff', 0.02);
  if (t > 13.95 && t < 16.9) drops(t, d.dadTop); say(t, '我、我错了……', 17.0, 18.3, 800, 330, 60, '#3d4a2a');
  fade(t, 17.45, 19.35, a => { lines(['我的妈妈 我可以嫌她烦'], 540, 1590, 80, a, t, S_R, '#fff', -0.01); lines(['别人 一句都不能说'], 540, 1720, 96, a - 0.55, t, S_R, '#fff', 0.008); });
  hearts(t, [d.momTop[0], d.momTop[1]], 5, 17.5, 19.35, 95, -40);
  if (t >= 19.5) { lines(['那秋裤穿上！'], 575, 250, 150, t - 19.5, t, PK, '#fff', -0.03); say(t, '……妈！', 20.6, 21.6, 760, 420, 76, I); }
};
// ---- 07 跨年全家舞
const FWC = ['255,205,90', '255,120,140', '130,215,255', '190,150,255', '150,240,170', '255,170,90'], frac = x => x - Math.floor(x), rnd = i => frac(Math.sin(i * 127.1 + 3.7) * 43758.5453);
function fireworks(t, d) {   // 只在窗玻璃里放烟花
  const p = d.panes, x0 = p[0][0][0] * W, x1 = p[p.length - 1][1][0] * W, y0 = p[0][1][1] * H, y1 = p[0][0][1] * H; ctx.save(); ctx.beginPath(); for (const [a, b] of p) ctx.rect(a[0] * W, b[1] * H, (b[0] - a[0]) * W, (a[1] - b[1]) * H); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  const big = t > 17.2 ? 1.35 : 1, gap = t > 17.2 ? 0.34 : 0.72;
  for (let i = -3; i < 40; i++) {
    const T0 = i < 24 ? i * 0.72 : 17.28 + (i - 24) * 0.34, a = t - T0; if (a < -0.45 || a > 1.5) continue; const x = lerp(x0, x1, 0.08 + 0.84 * rnd(i)), y = lerp(y0, y1, 0.10 + 0.42 * rnd(i + 50)), c = FWC[(i + 6) % 6], R = (140 + 70 * rnd(i + 9)) * big;
    if (a < 0) { const k = 1 + a / 0.45, yy = lerp(y1, y, 1 - (1 - k) ** 2), g = ctx.createLinearGradient(0, yy, 0, yy + 70); g.addColorStop(0, `rgba(${c},.95)`); g.addColorStop(1, `rgba(${c},0)`); ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 70); ctx.stroke(); continue; }
    const e = 1 - Math.exp(-a * 3.6), al = Math.pow(1 - a / 1.5, 1.3); if (a < 0.35) { const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.3); g.addColorStop(0, `rgba(${c},${0.55 * (1 - a / 0.35)})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8); }
    for (let r = 0; r < 2; r++) for (let j = 0; j < 22; j++) { const an = j / 22 * 6.283 + i + r * 0.14, q = R * (r ? 0.58 : 1) * (0.92 + 0.16 * rnd(i * 31 + j)), X = x + Math.cos(an) * q * e, Y = y + Math.sin(an) * q * e + 46 * a * a, k = Math.max(0, e - 0.16), X0 = x + Math.cos(an) * q * k, Y0 = y + Math.sin(an) * q * k + 46 * Math.max(0, a - 0.05) ** 2; ctx.strokeStyle = `rgba(${r ? '255,244,214' : c},${al * (0.75 + 0.25 * Math.sin(t * 40 + j * 5))})`; ctx.lineWidth = 6.5 * (1 - 0.5 * a / 1.5); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X, Y); ctx.stroke(); }
  }
  ctx.restore();
}
function confetti(t, a0) { const a = t - a0; if (a < 0) return; const C = ['#ffd23f', '#ff6f91', '#5cc8ff', '#a78bfa', '#7be08a', '#ffffff']; for (let i = 0; i < 80; i++) { const d0 = rnd(i) * 1.3, b = a - d0; if (b < 0) continue; const y = -40 + b * (430 + 260 * rnd(i + 7)); if (y > H + 40) continue; const x = W * rnd(i + 90) + 46 * Math.sin(b * 2.6 + i), z = 13 + 11 * rnd(i + 33); ctx.save(); ctx.translate(x, y); ctx.rotate(b * 3 * (rnd(i + 4) - 0.5) * 2 + i); ctx.scale(1, Math.cos(b * 7 + i)); ctx.fillStyle = C[i % 6]; ctx.fillRect(-z / 2, -z * 0.8, z, z * 1.6); ctx.restore(); } }
function crownIcon(x, y, z, age, t) { if (age < 0) return; const k = back(age / 0.35, 2.4); ctx.save(); ctx.translate(x, y + 6 * Math.sin(t * 4)); ctx.rotate(0.06 * Math.sin(t * 3)); ctx.scale(k, k); ctx.font = `${z}px "Noto Color Emoji"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👑', 0, 0); ctx.restore(); }
function comment(s, y, a, b, t, i) { if (t < a || t > b) return; ctx.save(); ctx.globalAlpha = Math.min(seg(t, a, a + 0.3), 1 - seg(t, b - 0.3, b)); ctx.font = `900 50px ${F}`; const x = [500, 90][i % 2] - (t - a) * 60; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(70,30,80,.95)'; ctx.lineWidth = 12; ctx.strokeText(s, x, y); ctx.fillStyle = ['#fff', '#ffe45c'][i % 2]; ctx.fillText(s, x, y); ctx.restore(); }
OVER.dance = (t, d) => {
  fade(t, -1, 4.15, a => { title('跨年全家舞', 540, 165, 138, a, t, -0.02); title('说好了 动作要整齐！', 540, 325, 92, a, t, 0.012); });
  if (t < 2.6) fade(t, -1, 2.6, () => { tag([d.sonB[0], d.sonB[1]], '儿子', 1.05); tag([d.momB[0], d.momB[1]], '妈妈', 1.05); tag([d.dadB[0], d.dadB[1]], '爸爸', 1.05); });
  say(t, '让一让～', 4.25, 5.35, 560, 330, 78, P); say(t, '妈？！', 5.05, 6.2, 215, 470, 76, I);
  say(t, '你也让让～', 5.45, 6.35, 600, 330, 78, P); say(t, '哎哟！', 6.05, 7.0, 850, 470, 76, '#3d4a2a');
  fade(t, 7.0, 10.45, a => { lines(['妈妈开始', '自由发挥了'], 540, 160, 132, a, t, YE, '#fff', -0.025); });
  say(t, '说好的整齐呢……', 8.35, 10.3, 330, 1690, 66, I); comment('中间这位是谁请来的😂', 470, 8.9, 11.0, t, 0);
  if (t >= 10.75 && t < 13.05) fade(t, 10.75, 13.05, a => { lines(['看我！'], 300, 190, 170, a, t, S_R, '#fff', -0.07); lines(['看我！'], 780, 340, 180, a - 0.75, t, S_R, '#fff', 0.05); });
  say(t, '妈……挡镜头了', 12.05, 13.1, 370, 1700, 78, I);
  say(t, '……挡着你们啦？', 13.3, 14.35, 540, 300, 78, P); say(t, '妈站后面就行', 14.5, 15.75, 540, 330, 76, P);
  if (t >= 15.35) say(t, '妈，过来。', 15.75, 16.6, 270, 330, 84, I);
  if (t >= 16.3) { fade(t, 16.45, 18.45, a => { lines(['妈妈让了我们一辈子'], 540, 1625, 98, a, t, S_R, '#fff', -0.01); lines(['今年 换她站C位'], 540, 1770, 116, a - 0.75, t, S_R, '#fff', 0.008); }); }
  if (t >= 18.5) { lines(['新的一年 妈妈站C位'], 540, 1690, 112, t - 18.5, t, S_R, '#fff', -0.012); }
  if (t > 16.95 && t < 18.4) hearts(t, [d.momTop[0], d.momTop[1] - 0.065], 5, 17.0, 18.4, 170, 0);
  confetti(t, 17.05);
};
function tear(t, [x, y], a) { if (a <= 0) return; const p = clamp((t - 12.0) / 0.9), X = x * W - 118, Y = y * H + 40 + 95 * p * p; ctx.save(); ctx.globalAlpha = a; ctx.translate(X, Y); const g = ctx.createRadialGradient(-5, 2, 1, 0, 6, 24); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#cfeaff'); g.addColorStop(1, '#86c4ee'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(16, 0, 13, 12); ctx.arc(0, 12, 13, 0, Math.PI); ctx.quadraticCurveTo(-16, 0, 0, -24); ctx.fill(); ctx.restore(); }
const win = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
const cache = {}, load = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(u)); i.src = u; });
window.comp = async (movie, name, cover) => {
  const d = await (await fetch(`/c/${name}.json`)).json(), cat = await load(`/c/${name}.png`), pk = d.plate ?? d.set, pl = pk === d.set ? cache[pk] ??= await load(`/p/${pk}.png`) : await load(`/p/${pk}.png`), q = 1 / (d.zoom * d.pz * OV), w = pl.width * q, h = pl.height * q;
  ctx.imageSmoothingQuality = 'high'; ctx.filter = 'none'; ctx.filter = d.set === 'entrance' ? 'brightness(1.06) saturate(1.08)' : 'brightness(1.16) saturate(1.12)'; ctx.drawImage(pl, pl.width * (0.5 + d.cx * H / W / OV) - w / 2, pl.height * (0.5 - d.cy / OV) - h * 0.5, w, h, 0, 0, W, H);
  if (movie === 'rain') { ctx.filter = 'none'; rainy(d.rain, 1); }
  if (movie === 'dance') { ctx.filter = 'none'; fireworks(d.t, d); }
  const fy = d.foot[1] * H; if (!['entrance', 'living', 'belt', 'xray', 'home', 'party'].includes(d.set)) { ctx.save(); ctx.beginPath(); ctx.rect(0, fy - 6, W, H); ctx.clip(); if (movie === 'rain') { const c2 = cache._r ??= Object.assign(document.createElement('canvas'), { width: W, height: H }), x2 = c2.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.clearRect(0, 0, W, H); x2.setTransform(1, 0, 0, -1, 0, 2 * fy + 14); x2.drawImage(cat, 0, 0, W, H); x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'destination-in'; const g = x2.createLinearGradient(0, fy, 0, fy + 420); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x2.fillStyle = g; x2.fillRect(0, 0, W, H); ctx.filter = 'blur(6px)'; ctx.drawImage(c2, 0, 0); } else { ctx.globalAlpha = 0.17; ctx.filter = 'blur(7px)'; ctx.translate(0, 2 * fy + 14); ctx.scale(1, -1); ctx.drawImage(cat, 0, 0, W, H); } ctx.restore(); }
  ctx.filter = 'brightness(1.05) saturate(1.06)'; ctx.drawImage(cat, 0, 0, W, H); ctx.filter = 'none'; if (movie === 'rain') { rainy(d.rain, 0); if (d.set === 'school') { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,190,110,.20)'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
  const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 0.68); g.addColorStop(0, 'rgba(40,20,30,0)'); g.addColorStop(1, 'rgba(40,20,30,.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (cover === 'rain') { { const o = Object.assign(document.createElement('canvas'), { width: ctx.canvas.width, height: ctx.canvas.height }), x = o.getContext('2d'); x.filter = 'blur(26px)'; x.drawImage(ctx.canvas, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, o.height * 0.235); g.addColorStop(0, '#000'); g.addColorStop(0.9, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, o.width, o.height); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0); ctx.restore(); }   // 校牌虚掉, 让出标题
    lines(['伞往你那边斜'], 540, 335, 152, 1, 0, S_R, '#fff', -0.02); } else if (cover === 'security') { title('第一次坐飞机', 540, 1225, 142, 1, 0, -0.02); title('儿子带我过安检', 540, 1375, 122, 1, 0, 0.012); } else if (cover === 'nag') { lines(['我妈'], 190, 702, 146, 1, 0, YE, '#fff', -0.06); lines(['只有我能嫌！'], 560, 1293, 140, 1, 0, S_R, '#fff', -0.02); } else if (cover === 'dance') { lines(['跨年全家舞'], 540, 385, 150, 1, 0, YE, '#fff', -0.02); lines(['妈妈非要站C位'], 540, 1575, 132, 1, 0, S_R, '#fff', -0.015); } else if (cover === 'phone') { lines(['儿子接电话'], 410, 392, 112, 1, 0, YE, '#fff', -0.02); lines(['妈妈假装看报纸'], 410, 512, 104, 1, 0, YE, '#fff', 0.015); } else if (cover === 'proud') { title('高傲的儿子', 400, 345, 128, 1, 0, -0.03); title('掉价的妈', 800, 500, 118, 1, 0, 0.02); } else if (cover) lines(['带儿子来', '是对的'], 285, 345, 122, 1, 0, OR, '#fff', -0.03); else OVER[movie](d.t, d);
  return cv.toDataURL('image/jpeg', 0.95);
};
document.fonts.load('900 50px Title', '喵').then(() => { window.READY = true; });
