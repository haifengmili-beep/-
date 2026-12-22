// 小狗表情包的脸: 圆角方眼 + 豆豆眉 (眉毛负责情绪); 嘴画在 3D 嘴套正面的一张小贴图上
const INK = '#2b1c1c';
export function drawDogStickerFace(g, s) {
  g.clearRect(0, 0, 640, 520); g.lineCap = g.lineJoin = 'round';
  const { eyes = 'normal', brow = 'normal', look = 0, lookY = 0, open = 1, blush = 0.55, p = 0 } = s;
  g.fillStyle = `rgba(246,110,140,${blush})`; for (const x of [40, 506]) { g.beginPath(); g.roundRect(x, 326, 94, 46, 20); g.fill(); }
  [178, 462].forEach((ex, i) => {
    const sx = i ? 1 : -1, ey = 232;
    g.strokeStyle = INK; g.lineWidth = 24;
    const line = (...q) => { g.beginPath(); q.forEach(([x, y], k) => k ? g.lineTo(ex + x, ey + y) : g.moveTo(ex + x, ey + y)); g.stroke(); };
    if (eyes === 'happy') line([-54, 22], [0, -26], [54, 22]);
    else if (eyes === 'sleep') { g.beginPath(); g.arc(ex, ey - 14, 48, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); }
    else if (eyes === 'squeeze') line([sx * 46, -40], [-sx * 40, 2], [sx * 46, 44]);
    else if (eyes === 'dizzy') { g.lineWidth = 13; g.beginPath(); for (let a = 0; a < 17; a += 0.25) g.lineTo(ex + Math.cos(a + sx * p * Math.PI * 4) * a * 3.6, ey + Math.sin(a + sx * p * Math.PI * 4) * a * 3.6); g.stroke(); }
    else {
      const K = eyes === 'wet' || eyes === 'star' ? 1.14 : 1, w = 62 * K, h = 76 * K * open, lx = look * 16, ly = lookY * 14;
      if (h < 12) line([-50, 6], [50, 6]);
      else {
        g.save(); g.beginPath(); g.roundRect(ex - w, ey - h, w * 2, h * 2, Math.min(30, h)); g.clip();
        g.fillStyle = INK; g.fillRect(ex - w, ey - h, w * 2, h * 2);
        if (eyes === 'star') { g.fillStyle = '#ffd84a'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 24 : 54) * (1 + 0.1 * Math.sin(p * Math.PI * 8)), a = k * Math.PI / 5 - Math.PI / 2; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); } g.fill(); }
        else {
          const q = eyes === 'wet' ? 4 * Math.sin(p * Math.PI * 8) : 0;
          if (eyes === 'wet') { g.fillStyle = '#8fd0ff'; g.fillRect(ex - w, ey + 48 + q, w * 2, 60); }
          g.fillStyle = '#fff'; g.beginPath(); g.roundRect(ex - 46 + lx + q, ey - 58 + ly, 52, 52, 12); g.roundRect(ex + 10 + lx - q, ey + 14 + ly, 28, 28, 8); g.fill();
        }
        g.restore();
      }
    }
    const [r, dy] = { normal: [0, 0], worried: [0.5, -14], angry: [-0.5, 14], up: [0, -20] }[brow];
    g.save(); g.translate(ex, 104 + dy); g.rotate(sx * r); g.fillStyle = brow === 'normal' || brow === 'up' ? '#dca569' : '#a86f3c'; g.beginPath(); g.ellipse(0, 0, 38, 17, 0, 0, 7); g.fill(); g.restore();
  });
}
// 嘴 (贴在嘴套正面, 300x260, 鼻子在上沿)
export function drawDogMouth(g, m, p) {
  g.clearRect(0, 0, 300, 260); g.strokeStyle = '#7a4636'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round';
  const line = (...q) => { g.beginPath(); q.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  if (m === 'w' || m === 'tongue') {
    if (m === 'tongue') { const d = 8 * Math.sin(p * Math.PI * 16); g.fillStyle = '#f2708f'; g.beginPath(); g.roundRect(118, 120, 64, 88 + d, [6, 6, 32, 32]); g.fill(); g.strokeStyle = '#d6506f'; g.lineWidth = 6; line([150, 132], [150, 172 + d]); g.strokeStyle = '#7a4636'; g.lineWidth = 11; }
    line([150, 88], [150, 116]); g.beginPath(); g.arc(114, 112, 36, 0, 0.85 * Math.PI); g.stroke(); g.beginPath(); g.arc(186, 112, 36, 0.15 * Math.PI, Math.PI); g.stroke();
  }
  if (m === 'frown') line([104, 156], [128, 134], [172, 134], [196, 156]);
  if (m === 'wave') line([92, 146], [111, 132], [130, 148], [150, 132], [170, 148], [189, 132], [208, 146]);
  if (m === 'laugh') {
    g.fillStyle = '#7c2440'; g.beginPath(); g.roundRect(78, 104, 144, 118, [14, 14, 66, 66]); g.fill(); g.save(); g.clip();
    g.fillStyle = '#f2708f'; g.beginPath(); g.ellipse(150, 212, 54, 44, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(92, 100, 22, 24); g.fillRect(186, 100, 22, 24); g.restore();
  }
  if (m === 'o') { g.fillStyle = '#7c2440'; g.beginPath(); g.ellipse(150, 148, 26, 30, 0, 0, 7); g.fill(); }
}
