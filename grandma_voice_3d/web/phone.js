// 手机 (3D 机身 + 画布屏幕). 自己做的通用聊天界面, 不含任何真实 App 的标志.
//   makePhone(kind) -> group; group.userData.draw(state)
import * as THREE from 'three';
import { clamp, smooth, back, lerp, canvasTex, rbox, rng } from './util.js';
import { mat } from './human.js';
export const UI = '"Noto Sans SC"';
const SW = 640, SH = 1180, PI = Math.PI;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export function thumb(g, x, y, s, fill = '#ffc83d', line = '#c98a1c') {   // 自己画的 “竖大拇指”
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = line; g.fillStyle = fill;
  g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(2, -22, 2, -44); g.quadraticCurveTo(4, -56, 15, -52); g.quadraticCurveTo(27, -46, 20, -14); g.lineTo(42, -14); g.quadraticCurveTo(54, -12, 50, 2); g.quadraticCurveTo(54, 12, 46, 18); g.quadraticCurveTo(48, 28, 40, 32); g.quadraticCurveTo(38, 44, 24, 44); g.lineTo(-2, 44); g.quadraticCurveTo(-10, 42, -14, 38); g.closePath(); g.fill(); g.stroke();
  for (const yy of [2, 18, 32]) { g.beginPath(); g.moveTo(26, yy); g.lineTo(46, yy); g.stroke(); }
  g.fillStyle = '#6d8fd0'; g.strokeStyle = '#46639c'; g.beginPath(); g.roundRect(-42, -10, 26, 54, 6); g.fill(); g.stroke(); g.restore();
}
export function waves(g, x, y, s, flip, col, t = -1) {   // 语音小喇叭纹
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(-10, 0, 4, 0, 7); g.fill();
  const n = t < 0 ? 2 : Math.floor(t * 3) % 3; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(-10, 0, 14 + i * 11, -0.75, 0.75); g.stroke(); } g.restore();
}
// 消息: { me, v 秒 | text, up 大拇指, time 上方时间条, pop 0..1 弹出进度 }
const F = 58, LH = 76;
const wrap = (g, s, w) => { const o = ['']; for (const c of s) { if (!'，。？！'.includes(c) && g.measureText(o[o.length - 1] + c).width > w) o.push(c); else o[o.length - 1] += c; } return o; };
const hOf = (g, m) => { if (m.h) return m.h; let h = 0; if (m.time) h += 74; if (m.v) h += 104; else { g.font = `500 ${F}px ${UI}`; m.lines = wrap(g, m.text, 420); h += m.lines.length * LH + 38 + 22; } return (m.h = h); };
export function drawChat(g, st) {
  g.fillStyle = '#e9e6e1'; g.fillRect(0, 0, SW, SH); const kbH = 400 * (st.kb || 0), top = 136, bot = SH - 112 - kbH;
  g.save(); g.beginPath(); g.rect(0, top, SW, bot - top); g.clip();
  let y = bot - 16; if (st.scroll) { let H = 0; for (const m of st.msgs) H += hOf(g, m); y += Math.min(st.scroll, Math.max(0, H - (bot - top) + 40)); }
  for (let i = st.msgs.length - 1; i >= 0; i--) {
    const m = st.msgs[i], pop = m.pop ?? 1; if (pop <= 0) continue; const h = hOf(g, m); const y1 = y; y -= h * smooth(Math.min(1, pop * 2.5)); if (y1 < top || y > bot) { if (y1 < top) break; continue; }
    let yy = y; if (m.time) { g.font = `500 28px ${UI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = m.hot ? '#d9534a' : '#8d8781'; if (m.hot) g.font = `500 ${lerp(28, 46, m.hot)}px ${UI}`; g.fillText(m.time, SW / 2, yy + 40); yy += 74; }
    const me = m.me, ax = me ? SW - 58 : 58; g.globalAlpha = clamp(pop * 3);
    // 头像: 小方块, 不放人脸 (一朵花 / 一顶帽子 / 耳机)
    const av = m.av || (me ? st.avMe : st.avYou); g.fillStyle = { gran: '#d98a94', papa: '#8f9fb8', lei: '#5b6072' }[av]; rr(g, ax - 38, yy + 2, 76, 76, 14); g.fill(); g.fillStyle = '#fff';
    if (av === 'gran') { for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(ax + 13 * Math.cos(q * 1.257 - 1.57), yy + 40 + 13 * Math.sin(q * 1.257 - 1.57), 10.5, 0, 7); g.fill(); } g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(ax, yy + 40, 8, 0, 7); g.fill(); }
    else { rr(g, ax - 28, yy + 44, 56, 9, 4); g.fill(); g.beginPath(); g.arc(ax, yy + 46, 19, PI, 0); g.fill(); }
    const s = pop < 1 ? 0.6 + 0.4 * back(pop) : 1, col = me ? '#8fdc76' : '#ffffff'; let bw, bh;
    if (m.v) { bw = 150 + Math.min(m.v, 60) * 4.6; bh = 80; } else { g.font = `500 ${F}px ${UI}`; bw = Math.max(...m.lines.map(l => g.measureText(l).width)) + 48 + (m.up ? 74 : 0); bh = m.lines.length * LH + 30; }
    const bx = me ? ax - 56 - bw : ax + 56; g.save(); const px = me ? bx + bw : bx; g.translate(px, yy + 40); g.scale(s, s); g.translate(-px, -yy - 40);
    g.fillStyle = m.play !== undefined ? (me ? '#74c85a' : '#fff2d2') : col; rr(g, bx, yy, bw, bh, 16); g.fill(); g.beginPath(); g.moveTo(px - (me ? 6 : -6), yy + 26); g.lineTo(px + (me ? 13 : -13), yy + 40); g.lineTo(px - (me ? 6 : -6), yy + 54); g.fill();
    g.textBaseline = 'middle'; g.fillStyle = '#2b2622';
    if (m.v) { g.font = `500 38px ${UI}`; if (me) { g.textAlign = 'right'; g.fillText(m.v + '″', bx + bw - 62, yy + 42); waves(g, bx + bw - 34, yy + 40, 0.85, true, '#2b2622', m.play); } else { g.textAlign = 'left'; g.fillText(m.v + '″', bx + 64, yy + 42); waves(g, bx + 34, yy + 40, 0.85, false, '#2b2622', m.play); } }
    else { g.textAlign = 'left'; m.lines.forEach((l, k) => g.fillText(l, bx + 24, yy + 16 + LH * (k + 0.5))); if (m.up) thumb(g, bx + bw - 52, yy + bh / 2 + 2, 0.62); }
    g.restore(); g.globalAlpha = 1;
  }
  g.restore();
  // 状态栏 + 标题
  g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, SW, top); g.fillStyle = '#d8d3cc'; g.fillRect(0, top - 2, SW, 2); g.fillStyle = '#4a4440'; g.textBaseline = 'middle'; g.font = `500 28px ${UI}`; g.textAlign = 'left'; g.fillText(st.clock, 28, 28); g.strokeStyle = '#4a4440'; g.lineWidth = 3; rr(g, SW - 74, 17, 42, 22, 5); g.stroke(); g.fillRect(SW - 70, 21, 24, 14); for (let i = 0; i < 4; i++) g.fillRect(SW - 122 + i * 9, 38 - i * 5 - 5, 6, i * 5 + 5);
  g.textAlign = 'center'; g.font = `500 48px ${UI}`; g.fillStyle = '#2b2622'; g.fillText(st.name, SW / 2, 90); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#4a4440'; g.beginPath(); g.moveTo(44, 74); g.lineTo(28, 90); g.lineTo(44, 106); g.stroke();
  // 输入栏
  g.fillStyle = '#f7f5f1'; g.fillRect(0, bot, SW, 112); const txt = st.input !== undefined, send = txt && st.input.length; g.fillStyle = st.rec ? '#cfe9c4' : '#ffffff'; rr(g, 24, bot + 16, send ? 456 : 592, 80, 14); g.fill(); g.fillStyle = '#2b2622';
  if (txt) { g.font = `500 ${st.input.length > 7 ? 42 : 50}px ${UI}`; g.textAlign = 'left'; g.fillText(st.input, 42, bot + 58); if (st.cur) { const w = g.measureText(st.input).width; g.fillStyle = '#4caf50'; g.fillRect(46 + w, bot + 32, 4, 48); } if (send) { g.fillStyle = st.press ? '#3f9a45' : '#56bd5b'; rr(g, 494, bot + 16, 124, 80, 14); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `500 40px ${UI}`; g.fillText('发送', 556, bot + 58); } }
  else { g.textAlign = 'center'; g.font = `500 42px ${UI}`; g.fillText(st.rec ? '松开 发送' : '按住 说话', SW / 2, bot + 58); }
  if (kbH > 0) { const y0 = SH - kbH; g.fillStyle = '#cfd1d6'; g.fillRect(0, y0, SW, 400); ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, j) => { const w = 58, x0 = (SW - row.length * 63) / 2; [...row].forEach((c, i) => { const hot = st.key === c; g.fillStyle = hot ? '#9fb4e0' : '#ffffff'; rr(g, x0 + i * 63 + 2, y0 + 16 + j * 94, w, 80, 9); g.fill(); g.fillStyle = '#2b2622'; g.textAlign = 'center'; g.font = `500 34px ${UI}`; g.fillText(c, x0 + i * 63 + 2 + w / 2, y0 + 58 + j * 94); }); }); g.fillStyle = '#ffffff'; rr(g, 140, y0 + 300, 360, 80, 9); g.fill(); }
  if (st.rec) { g.fillStyle = 'rgba(40,34,40,0.72)'; rr(g, 150, 470, 340, 220, 30); g.fill(); g.fillStyle = '#8fdc76'; for (let i = 0; i < 17; i++) { const h = 16 + 74 * Math.abs(Math.sin(st.rec * 7 + i * 0.9) * Math.sin(st.rec * 3.1 + i * 0.4)); rr(g, 178 + i * 17, 562 - h / 2, 9, h, 4); g.fill(); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `500 32px ${UI}`; g.fillText('正在录音', 320, 650); }
}
export function drawCall(g, name, t) {   // 通话界面
  const q = g.createLinearGradient(0, 0, 0, SH); q.addColorStop(0, '#4a5a78'); q.addColorStop(1, '#2a3148'); g.fillStyle = q; g.fillRect(0, 0, SW, SH); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 64px ${UI}`; g.fillText(name, SW / 2, 330); g.font = `500 36px ${UI}`; g.fillText('00:' + String(Math.floor(t)).padStart(2, '0'), SW / 2, 420); g.fillStyle = '#e0554f'; g.beginPath(); g.arc(SW / 2, 930, 74, 0, 7); g.fill();
}
export const PW = 0.092, PH = 0.182;
export function makePhone(kind) {
  const g = new THREE.Group(), C = { gran: ['#d9cfc4', '#c2b6aa'], papa: ['#3b3a40', '#4c4a50'], lei: ['#2e3350', '#3f4568'] }[kind], old = kind !== 'lei', sh = old ? 0.146 : 0.166, sw = sh * SW / SH;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m, { roughness: 0.35 }) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(rbox(PW, PH, old ? 0.013 : 0.009, 0.0062), C[0], 0, 0, 0); const fz = (old ? 0.013 : 0.009) / 2;
  if (old) { const hb = add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.0016, 24), C[1], 0, -0.0818, fz); hb.rotation.x = PI / 2; add(rbox(0.018, 0.0024, 0.0012, 0.0005), '#6a625c', 0, 0.0825, fz); }
  add(rbox(0.018, 0.018, 0.003, 0.0014), C[1], 0.026, 0.066, -fz); 
  const tex = canvasTex(SW, SH, (c) => { c.fillStyle = '#111'; c.fillRect(0, 0, SW, SH); }); tex.anisotropy = 8; const sm = new THREE.MeshBasicMaterial({ map: tex }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sm); scr.position.set(0, old ? 0.002 : 0, fz + 0.0006); g.add(scr);
  if (kind === 'papa') {   // 背面贴的纸条
    const nt = canvasTex(420, 300, (c) => { c.fillStyle = '#ffe58f'; c.fillRect(0, 0, 420, 300); c.fillStyle = 'rgba(180,130,40,0.15)'; c.fillRect(0, 0, 420, 40); c.fillStyle = '#3a2e2a'; c.font = `900 150px "Noto Serif SC"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('爷爷', 210, 168); }); const n = add(new THREE.PlaneGeometry(0.074, 0.053), new THREE.MeshStandardMaterial({ map: nt, roughness: 0.9 }), 0, 0.002, -fz - 0.0012); n.rotation.set(0, PI, 0.05); }
  g.scale.setScalar(1.12);
  g.userData = { sw, sh, scr, chat(st) { drawChat(tex.userData.g, st); tex.needsUpdate = true; sm.color.setScalar(st.dim ?? 0.93); }, call(n, t) { drawCall(tex.userData.g, n, t); tex.needsUpdate = true; sm.color.setScalar(0.9); }, off() { sm.color.setScalar(0.03); },
    at(px, py) { return g.localToWorld(new THREE.Vector3((px / SW - 0.5) * sw, (0.5 - py / SH) * sh + scr.position.y, scr.position.z)); } };   // 屏幕像素 -> 世界坐标
  return g;
}
