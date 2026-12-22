// 小狗表情包的脸: 水润大圆眼 + 豆豆眉 + 圆腮红 (眉毛负责情绪); 嘴画在 3D 嘴套正面的一张小贴图上
const INK = '#2b1c1c';
export function drawDogStickerFace(g, s) {
  g.clearRect(0, 0, 640, 520); g.lineCap = g.lineJoin = 'round';
  const { eyes = 'normal', brow = 'normal', look = 0, lookY = 0, open = 1, blush = 0.75, p = 0 } = s;
  for (const x of [84, 556]) {          // 圆腮红 + 两道小斜线
    g.fillStyle = `rgba(255,112,142,${blush * 0.85})`; g.beginPath(); g.ellipse(x, 366, 52, 33, 0, 0, 7); g.fill();
    g.strokeStyle = `rgba(226,72,110,${blush * 0.7})`; g.lineWidth = 7; for (const d of [-14, 14]) { g.beginPath(); g.moveTo(x + d + 5, 354); g.lineTo(x + d - 5, 378); g.stroke(); }
  }
  [170, 470].forEach((ex, i) => {
    const sx = i ? 1 : -1, ey = 262;
    g.strokeStyle = INK; g.lineWidth = 22;
    const line = (...q) => { g.beginPath(); q.forEach(([x, y], k) => k ? g.lineTo(ex + x, ey + y) : g.moveTo(ex + x, ey + y)); g.stroke(); };
    if (eyes === 'happy') { g.beginPath(); g.arc(ex, ey + 30, 52, 1.14 * Math.PI, 1.86 * Math.PI); g.stroke(); }
    else if (eyes === 'sleep') { g.beginPath(); g.arc(ex, ey - 14, 48, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke(); }
    else if (eyes === 'squeeze') line([sx * 46, -40], [-sx * 40, 2], [sx * 46, 44]);
    else if (eyes === 'dizzy') { g.lineWidth = 13; g.beginPath(); for (let a = 0; a < 17; a += 0.25) g.lineTo(ex + Math.cos(a + sx * p * Math.PI * 4) * a * 3.6, ey + Math.sin(a + sx * p * Math.PI * 4) * a * 3.6); g.stroke(); }
    else {
      const K = eyes === 'wet' || eyes === 'star' ? 1.1 : 1, w = 66 * K, h = 84 * K * open, lx = look * 12, ly = lookY * 10;
      if (h < 12) line([-50, 6], [50, 6]);
      else {                              // 又大又圆的水润眼睛: 底部棕色渐变 + 大小高光
        g.save(); g.beginPath(); g.roundRect(ex - w, ey - h, w * 2, h * 2, Math.min(56, h)); g.clip();
        const gr = g.createLinearGradient(0, ey - 84, 0, ey + 90); gr.addColorStop(0, INK); gr.addColorStop(0.5, '#3a2222'); gr.addColorStop(1, '#a8643e'); g.fillStyle = gr; g.fillRect(ex - w, ey - h, w * 2, h * 2);
        if (eyes === 'star') { g.fillStyle = '#ffd84a'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 26 : 56) * (1 + 0.1 * Math.sin(p * Math.PI * 8)), a = k * Math.PI / 5 - Math.PI / 2; g.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); } g.fill(); }
        else {
          const q = eyes === 'wet' ? 4 * Math.sin(p * Math.PI * 8) : 0, dot = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
          if (eyes === 'wet') { g.fillStyle = '#8fd0ff'; dot(ex, ey + 96 + q, w * 1.1, 44); }
          g.fillStyle = '#fff'; dot(ex - 18 + lx + q, ey - 36 + ly, 28, 31); dot(ex + 28 + lx - q, ey + 24 + ly, 14, 15); dot(ex - 28 + lx, ey + 32 + ly, 8, 8);
        }
        g.restore();
      }
    }
    const [r, dy] = { normal: [0, 0], worried: [0.5, -14], angry: [-0.5, 14], up: [0, -20] }[brow];
    g.save(); g.translate(ex - sx * 8, 134 + dy); g.rotate(sx * r); g.fillStyle = brow === 'normal' || brow === 'up' ? '#dca569' : '#a86f3c'; g.beginPath(); g.ellipse(0, 0, 28, 13, 0, 0, 7); g.fill(); g.restore();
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
  if (m === 'laugh') {   // 开心: 小小的 ω 嘴, 中间露一点粉舌头 (不画牙, 不张大)
    const h = 40 + 5 * Math.sin(p * Math.PI * 8);
    g.fillStyle = '#b54a62'; g.beginPath(); g.moveTo(121, 134); g.lineTo(179, 134); g.bezierCurveTo(180, 134 + h * 1.3, 120, 134 + h * 1.3, 121, 134); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#ff9db3'; g.beginPath(); g.ellipse(150, 136 + h, 26, 24, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = 9; g.beginPath(); g.moveTo(121, 134); g.bezierCurveTo(120, 134 + h * 1.3, 180, 134 + h * 1.3, 179, 134); g.stroke(); g.lineWidth = 11;
    line([150, 88], [150, 112]); g.beginPath(); g.arc(118, 110, 32, 0, 0.85 * Math.PI); g.stroke(); g.beginPath(); g.arc(182, 110, 32, 0.15 * Math.PI, Math.PI); g.stroke();
  }
  if (m === 'o') { g.fillStyle = '#7c2440'; g.beginPath(); g.ellipse(150, 148, 26, 30, 0, 0, 7); g.fill(); }
}
