// 表情包专用的脸: 沿用方块猫的大方眼 / 粉腮红 / 桃色嘴套, 多了哭、笑、怒、星星眼等表情
const INK = '#1b1218';
function heart(g, x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0.9);
  g.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.35); g.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.9); g.fill(); g.restore();
}
export function drawStickerFace(g, s) {
  g.clearRect(0, 0, 520, 440); g.lineJoin = 'round';
  const { eyes = 'normal', mouth = 'w', look = 0, lookY = 0, open = 1, blush = 0.75, red = 0, p = 0 } = s;
  if (red) { const gr = g.createLinearGradient(0, 60, 0, 440); gr.addColorStop(0, 'rgba(255,70,80,0)'); gr.addColorStop(1, `rgba(255,70,80,${red})`); g.fillStyle = gr; g.fillRect(0, 0, 520, 440); }
  g.fillStyle = `rgba(238,92,138,${blush})`;
  for (const x of [46, 396]) { g.beginPath(); g.roundRect(x, 290, 78, 36, 10); g.fill(); }
  [150, 370].forEach((ex, i) => {
    const sx = i ? 1 : -1, ey = 190, lx = look * 16, ly = lookY * 12;
    g.strokeStyle = INK; g.lineWidth = 24; g.lineCap = 'round';
    const line = (...pts) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(ex + x, ey + y) : g.moveTo(ex + x, ey + y)); g.stroke(); };
    if (eyes === 'happy') return line([-52, 30], [0, -24], [52, 30]);
    if (eyes === 'sleep') return line([-52, 8], [-26, 30], [26, 30], [52, 8]);
    if (eyes === 'squeeze') return line([sx * 48, -40], [-sx * 40, 4], [sx * 48, 48]);
    if (eyes === 'heart') return heart(g, ex, ey, 78 * (1 + 0.12 * Math.sin(p * Math.PI * 8)), '#f0325f');
    if (eyes === 'dot') { g.fillStyle = INK; g.fillRect(ex - 20 + lx, ey - 20 + ly, 40, 40); return; }
    const K = eyes === 'wide' ? 1.2 : 1, EW = 62 * K;
    let top = ey - 75 * K, h = 150 * K;
    if (eyes === 'half') { top += 62; h -= 62; }
    if (open < 1) { top += (1 - open) * h * 0.55; h *= open; }
    if (h < 16) { g.fillStyle = INK; g.fillRect(ex - EW, ey + 4, EW * 2, 16); return; }
    if (eyes === 'wide') {      // 瞪圆: 白眼眶 + 小瞳孔
      g.fillStyle = '#fff'; g.fillRect(ex - EW, top, EW * 2, h); g.lineWidth = 14; g.lineJoin = 'miter'; g.strokeRect(ex - EW, top, EW * 2, h);
      g.fillStyle = INK; g.fillRect(ex - 22 + lx, ey - 24 + ly, 44, 48); g.fillStyle = '#fff'; g.fillRect(ex - 14 + lx, ey - 16 + ly, 15, 15); return;
    }
    g.save();
    if (eyes === 'angry') { g.beginPath(); g.moveTo(ex - sx * 90, ey - 16); g.lineTo(ex + sx * 90, ey - 84); g.lineTo(ex + sx * 90, ey + 100); g.lineTo(ex - sx * 90, ey + 100); g.clip(); }
    g.fillStyle = INK; g.fillRect(ex - EW, top, EW * 2, h);
    if (eyes === 'half') {      // 死鱼眼: 平眼皮 + 小高光
      g.fillRect(ex - EW - 12, top - 8, EW * 2 + 24, 16); g.fillStyle = '#fff'; g.fillRect(ex - 12 + look * 34, top + 22, 26, 26); g.restore(); return;
    }
    g.fillStyle = '#fff'; g.beginPath(); g.rect(ex - EW, top, EW * 2, h); g.clip();
    if (eyes === 'wet') {       // 泪汪汪: 高光更多还会晃
      const q = Math.sin(p * Math.PI * 8) * 4;
      g.fillRect(ex - 46 + q, ey - 58, 48, 48); g.fillRect(ex + 12 - q, ey + 4, 32, 32);
      g.fillStyle = '#8fd0ff'; g.fillRect(ex - EW, ey + 48 + q, EW * 2, 40);
    } else { g.fillRect(ex - 44 + lx, ey - 57 + ly, 42, 42); g.fillRect(ex + 14 + lx, ey + 11 + ly, 26, 26); g.fillRect(ex - 20 + lx, ey + 24 + ly, 14, 14); }
    g.restore();
    if (eyes === 'angry') {     // 斜切眼皮 + 粗眉毛
      line([sx * 70, -78], [-sx * 66, -24]);
    }
  });
  // 嘴套 + 嘴 + 鼻子
  const big = mouth === 'laugh' || mouth === 'cry';
  g.fillStyle = '#f5b39c'; g.beginPath(); g.roundRect(190, 300, 140, big ? 124 : 80, 14); g.fill();
  g.strokeStyle = '#a3466c'; g.lineWidth = 9; g.lineCap = 'round';
  const path = (...pts) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  if (mouth === 'w') path([224, 344], [242, 360], [260, 344], [278, 360], [296, 344]);
  if (mouth === 'flat') path([234, 356], [286, 356]);
  if (mouth === 'frown') path([230, 364], [246, 348], [274, 348], [290, 364]);
  if (mouth === 'wave') path([222, 352], [235, 362], [248, 348], [261, 362], [274, 348], [287, 362], [298, 352]);
  if (mouth === 'o') { g.fillStyle = '#7c2444'; g.beginPath(); g.roundRect(236, 334, 48, 40, 12); g.fill(); }
  if (big) {
    g.fillStyle = '#7c2444'; g.beginPath();
    if (mouth === 'laugh') g.roundRect(206, 334, 108, 78, [8, 8, 40, 40]); else g.roundRect(210, 334, 100, 76, [40, 40, 12, 12]);
    g.fill(); g.save(); g.clip(); g.fillStyle = '#f27aa0'; g.beginPath(); g.roundRect(226, 384, 68, 50, 16); g.fill(); g.restore();
    g.fillStyle = '#fff'; for (const x of [216, 288]) { g.beginPath(); g.moveTo(x, 335); g.lineTo(x + 16, 335); g.lineTo(x + 8, 354); g.fill(); }
  }
  g.fillStyle = '#ea6e93'; g.beginPath(); g.roundRect(226, 288, 68, 36, 10); g.fill();
}
