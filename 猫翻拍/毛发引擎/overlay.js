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
const P = '#d13f6c', I = '#4a3a5e', PK = [['#5a1230', 0.44], ['#ffffff', 0.36], ['#e0366b', 0.22]], OVER = {
  show(t, d) {
    if (t < 4.0) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 3.7, 4.0); title('我妈表演悬浮术', 540, 175, 122, t + 0.5, t, -0.015); title('我爸负责站着不动', 540, 322, 98, t + 0.5, t, 0.012); ctx.restore(); }
    const fl = t < 8.3 ? 1 - seg(t, 8.0, 8.3) : 0; if (fl > 0) sparkle(t, d.leg, 9, 165, 0.75 * fl); if ((t > 1.3 && t < 6.4)) sparkle(t + 5, d.wand, 5, 60, 0.9);
    if (t < 4.0 || (t > 6.5 && t < 7.8)) { tag([d.momTop[0] - 0.13, d.momTop[1] + 0.005], '妈妈'); tag([d.sonTop[0], d.sonTop[1] - 0.032], '爸爸'); }
    say(t, '见证奇迹的时刻！', 0.15, 1.5, 420, 1500, 62, P); say(t, '上面，没线～', 1.6, 2.6, 380, 1500, 62, P); say(t, '下面，也没线～', 2.7, 3.85, 380, 1500, 62, P);
    say(t, '升——起——来——', 4.05, 5.0, 400, 330, 68, P); say(t, '（盯……）', 4.2, 5.0, 850, 470, 50, I);
    if (t >= 5.03 && t < 6.2) lines(['咳咳!!'], 350, 400, 160, t - 5.03, t, YE, '#fff', -0.06);
    say(t, '看！它自己升起来了！', 6.35, 7.75, 470, 320, 62, P); say(t, '咕咚……', 7.1, 8.0, 860, 1480, 56, I);
    say(t, '谢谢大家！谢谢！', 8.0, 9.2, 330, 1560, 56, P);
    if (t >= 9.33 && t < 10.9) { ctx.save(); ctx.globalAlpha = 1 - seg(t, 10.65, 10.9); lines(['嗷呜！'], 330, 330, 170, t - 9.33, t, OR, '#fff', -0.07); ctx.restore(); }
    crumbs(t, d.sonM, 9.35); crumbs(t, d.sonM, 10.05); showDM(t);
    say(t, '……这是谁的尾巴？', 11.4, 12.15, 400, 340, 64, P); if (t > 11.25 && t < 12.2) drops(t, d.sonTop); if (t > 15.05 && t < 16.4) drops(t, d.sonTop);
    say(t, '它自己飞过来的。', 12.15, 13.85, 640, 330, 74, I);
    say(t, '下一个魔术——', 14.0, 15.0, 420, 340, 72, P); if (t >= 15.0 && t < 16.5) lines(['让你爸消失！'], 540, 330, 158, t - 15.0, t, PK, '#fff', -0.03); say(t, '看，变没了～', 16.75, 18.1, 560, 350, 92, P);
  },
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
function sparkle(t, [x, y], n, r, al) { for (let i = 0; i < n; i++) { const p = (t * 0.8 + i * 0.317) % 1, a = i * 2.4 + t * 0.5, z = 22 * Math.sin(Math.PI * p); ctx.save(); ctx.globalAlpha = al * Math.sin(Math.PI * p); ctx.translate(x * W + Math.cos(a) * r * (0.75 + 0.35 * p), y * H + Math.sin(a) * r * (0.9 + 0.35 * p)); ctx.rotate(t + i); ctx.fillStyle = i % 3 ? '#fff6c8' : '#ffd84a'; ctx.shadowColor = '#ffc83a'; ctx.shadowBlur = 18; ctx.beginPath(); for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, l = k % 2 ? z * 0.28 : z; ctx.lineTo(Math.cos(q) * l, Math.sin(q) * l); } ctx.closePath(); ctx.fill(); ctx.restore(); } }
function crumbs(t, [x, y], t0) { const a = t - t0; if (a < 0 || a > 0.7) return; for (let i = 0; i < 12; i++) { const q = i * 2.4, v = 260 + 40 * (i % 5); ctx.save(); ctx.globalAlpha = 1 - a / 0.7; ctx.translate(x * W + Math.cos(q) * v * a, y * H + Math.sin(q) * v * a * 0.6 - 160 * a + 900 * a * a); ctx.rotate(q + a * 9); ctx.fillStyle = ['#d9822b', '#b85a18', '#f0c27a'][i % 3]; ctx.beginPath(); ctx.roundRect(-9, -7, 18 - (i % 3) * 3, 13, 4); ctx.fill(); ctx.restore(); } }
const SD = [['等等 那是尾巴?!', 9.7, 1400], ['叔叔把道具吃了😂', 10.15, 1495], ['倒回去看 尾巴一直都在', 10.6, 1590]];
function showDM(t) { SD.forEach(([s, t0, y], i) => { const a = Math.min(seg(t, t0, t0 + 0.25), 1 - seg(t, 12.5, 12.8)); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `900 54px ${F}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const w = ctx.measureText(s).width, x = 1000 - w - (t - t0) * 105 + i * 20; ctx.strokeStyle = 'rgba(58,35,80,.95)'; ctx.lineWidth = 12; ctx.strokeText(s, x, y); ctx.fillStyle = ['#fff', '#ffe45c', '#c9f5ff'][i]; ctx.fillText(s, x, y); ctx.restore(); }); }
const cache = {}, load = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error(u)); i.src = u; });
window.comp = async (movie, name, cover) => {
  const d = await (await fetch(`/c/${name}.json`)).json(), cat = await load(`/c/${name}.png`), pk = d.plate ?? d.set, pl = pk === d.set ? cache[pk] ??= await load(`/p/${pk}.png`) : await load(`/p/${pk}.png`), q = 1 / (d.zoom * d.pz * OV), w = pl.width * q, h = pl.height * q;
  ctx.imageSmoothingQuality = 'high'; ctx.filter = 'none'; ctx.filter = d.set === 'entrance' ? 'brightness(1.06) saturate(1.08)' : 'brightness(1.16) saturate(1.12)'; ctx.drawImage(pl, pl.width * (0.5 + d.cx * H / W / OV) - w / 2, pl.height * (0.5 - d.cy / OV) - h * 0.5, w, h, 0, 0, W, H);
  const fy = d.foot[1] * H; if (d.set !== 'entrance' && d.set !== 'living') { ctx.save(); ctx.beginPath(); ctx.rect(0, fy - 6, W, H); ctx.clip(); ctx.globalAlpha = 0.17; ctx.filter = 'blur(7px)'; ctx.translate(0, 2 * fy + 14); ctx.scale(1, -1); ctx.drawImage(cat, 0, 0, W, H); ctx.restore(); }
  ctx.filter = 'brightness(1.05) saturate(1.06)'; ctx.drawImage(cat, 0, 0, W, H); ctx.filter = 'none';
  const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 0.68); g.addColorStop(0, 'rgba(40,20,30,0)'); g.addColorStop(1, 'rgba(40,20,30,.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (cover === 'show') { lines(['我妈变魔术'], 540, 1120, 150, 1, 0, YE, '#fff', -0.02); lines(['我爸把道具吃了'], 540, 1268, 128, 1, 0, OR, '#fff', 0.012); } else if (cover === 'phone') { lines(['儿子接电话'], 410, 392, 112, 1, 0, YE, '#fff', -0.02); lines(['妈妈假装看报纸'], 410, 512, 104, 1, 0, YE, '#fff', 0.015); } else if (cover === 'proud') { title('高傲的儿子', 400, 345, 128, 1, 0, -0.03); title('掉价的妈', 800, 500, 118, 1, 0, 0.02); } else if (cover) lines(['带儿子来', '是对的'], 285, 345, 122, 1, 0, OR, '#fff', -0.03); else OVER[movie](d.t, d);
  return cv.toDataURL('image/jpeg', 0.95);
};
document.fonts.load('900 50px Title', '喵').then(() => { window.READY = true; });
