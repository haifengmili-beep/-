// 女主人 · 可换装版: 发型 / 上衣 / 下装 / 配色 都可以自由组合. makeGirl('D' | 'E' | 'F') 或 makeGirl({...自定义})
import * as THREE from 'three';
import { rng, canvasTex, std, mesh, box, drawPersonFace } from './lib.js';

// ------------------------------------------------------------------ 花纹贴图 (无缝平铺)
const texCache = {};
export function patTex(kind, base, cols) {
  const key = kind + base + cols.join();
  if (texCache[key]) return texCache[key];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(kind.length * 7 + 3);
    const tile = (fn, n = 3) => {
      for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
        const s_ = w / n, x = gx * s_ + s_ * 0.35 + (gy % 2) * s_ * 0.45 + r() * 10, y = gy * s_ + s_ * 0.35 + r() * 10, a = (r() - 0.5) * 0.7, k = gx + gy;
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h], [w, -h], [-w, h]]) fn(x + dx, y + dy, a, k);
      }
    };
    const dot = (x, y, rr, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); };
    if (kind === 'tulip') tile((x, y, a, k) => {
      if (k % 2) return dot(x, y, 4.5, 'rgba(255,255,255,0.8)');
      g.save(); g.translate(x, y); g.rotate(a); g.scale(2, 2);
      g.strokeStyle = '#7cc98f'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 18); g.stroke();
      g.fillStyle = '#7cc98f'; g.beginPath(); g.ellipse(5, 13, 6, 2.6, -0.6, 0, 7); g.fill();
      g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(-9, -8); g.lineTo(-4.5, -3); g.lineTo(0, -10); g.lineTo(4.5, -3); g.lineTo(9, -8); g.quadraticCurveTo(10, 4, 0, 5); g.quadraticCurveTo(-10, 4, -9, -8); g.fill();
      g.restore();
    });
    if (kind === 'strawberry') tile((x, y, a, k) => {
      if (k % 2) return dot(x, y, 4, 'rgba(255,255,255,0.85)');
      g.save(); g.translate(x, y); g.rotate(a); g.scale(1.9, 1.9);
      g.fillStyle = cols[0]; g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(0, -10, 10, -4); g.quadraticCurveTo(8, 10, 0, 14); g.quadraticCurveTo(-8, 10, -10, -4); g.fill();
      g.fillStyle = '#5fbf7a'; for (const dx of [-6, 0, 6]) { g.beginPath(); g.ellipse(dx, -7, 4, 2.4, dx * 0.08, 0, 7); g.fill(); }
      g.fillStyle = '#ffe9a8'; for (const [sx, sy] of [[-4, 0], [3, 1], [-1, 6], [5, 6], [-5, 6]]) { g.beginPath(); g.ellipse(sx, sy, 1, 1.5, 0, 0, 7); g.fill(); }
      g.restore();
    });
    if (kind === 'stripe') { g.fillStyle = cols[0]; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 14); }
    if (kind === 'star') tile((x, y, a, k) => {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cols[k % cols.length]; g.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 17, an = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      g.closePath(); g.fill(); g.restore();
    });
    if (kind === 'heart') tile((x, y, a, k) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(2, 2); g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-10, -2, -6, -10, 0, -4); g.bezierCurveTo(6, -10, 10, -2, 0, 6); g.fill(); g.restore();
    });
    if (kind === 'dots') tile((x, y, a, k) => dot(x, y, 9, cols[k % cols.length]), 4);
    if (kind === 'plaid') {
      g.globalAlpha = 0.45; g.fillStyle = cols[0];
      for (let i = 0; i < w; i += 64) { g.fillRect(i, 0, 26, h); g.fillRect(0, i, w, 26); }
      g.globalAlpha = 0.9; g.fillStyle = cols[1]; for (let i = 0; i < w; i += 64) { g.fillRect(i + 40, 0, 4, h); g.fillRect(0, i + 40, w, 4); }
      g.globalAlpha = 1;
    }
    if (kind === 'cherry') tile((x, y, a, k) => {
      if (k % 2) return dot(x, y, 4, 'rgba(255,255,255,0.75)');
      g.save(); g.translate(x, y); g.rotate(a); g.scale(1.8, 1.8);
      g.strokeStyle = '#4f8a4a'; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-3, -6, 2, -12); g.moveTo(6, 5); g.quadraticCurveTo(5, -4, 2, -12); g.stroke();
      g.fillStyle = '#5fae5a'; g.beginPath(); g.ellipse(7, -12, 6, 2.6, -0.4, 0, 7); g.fill();
      g.fillStyle = cols[0]; for (const [cx, cy] of [[-5, 7], [6, 8]]) { g.beginPath(); g.arc(cx, cy, 5.5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (const [cx, cy] of [[-7, 5], [4, 6]]) { g.beginPath(); g.arc(cx, cy, 1.6, 0, 7); g.fill(); }
      g.restore();
    });
    if (kind === 'quilt') {   // 羽绒服: 一格一格鼓起来 (上亮下暗) + 绗线
      for (let y = 0; y < h; y += 64) {
        const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, (cols[1] || 'rgba(30,60,120,0.22)'));
        g.fillStyle = gr; g.fillRect(0, y, w, 64); g.fillStyle = cols[0]; g.fillRect(0, y + 60, w, 4);
      }
    }
    if (kind === 'knit') {   // 手织毛衣: 竖着的麻花 + 罗纹
      g.strokeStyle = cols[0]; g.lineWidth = 6; g.lineCap = 'round';
      for (let x = 16; x < w; x += 64) { for (let y = -16; y < h + 16; y += 32) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y + 16, x, y + 32); g.stroke(); g.beginPath(); g.moveTo(x + 22, y); g.quadraticCurveTo(x, y + 16, x + 22, y + 32); g.stroke(); } }
      g.fillStyle = cols[1] || 'rgba(0,0,0,0.12)'; for (let x = 48; x < w; x += 64) g.fillRect(x, 0, 6, h);
    }
    if (kind === 'pin') { g.fillStyle = cols[0]; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 9, h); }
    if (kind === 'pleat') { g.fillStyle = cols[0]; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 5, h); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; texCache[key] = t; return t;
}

// ------------------------------------------------------------------ 六套造型
export const LOOKS = {
  D: { name: '双马尾 · 星星卫衣 + 短裤', sub: '薰衣草紫 + 奶白', hair: 'twintails', bangs: 'air', hairC: ['#3c2a2e', '#5c4048'], acc: '#ffd76a',
       top: 'sweat', topC: '#c9b3ee', topDk: '#a98fdc', pat: ['star', ['#ffffff', '#ffd76a']], trim: '#fff6ea',
       bottom: 'shorts', botC: '#fff6ea', botDk: '#ecdcc4', socks: 'knee', shoe: 'sneaker', shoeC: '#86bdf0' },
  E: { name: '长卷发 + 棒球帽 · 爱心大T + 牛仔短裤', sub: '天空蓝 + 玫瑰粉', hair: 'wavy', bangs: 'side', hat: 'cap', hatC: '#ff8fab', hairC: ['#9a6448', '#bb8464'], acc: '#ff8fab',
       top: 'tee', topC: '#86bdf0', topDk: '#5f9fdf', pat: ['heart', ['#ffffff', '#ff8fab']], trim: '#ffffff', long: true,
       bottom: 'shorts', botC: '#9cc4ea', botDk: '#7aa9d8', socks: 'ankle', shoe: 'sneaker', shoeC: '#ffffff' },
  F: { name: '低麻花辫 · 波点开衫 + 格纹裙', sub: '奶油黄 + 樱花粉', hair: 'braids', bangs: 'air', hairC: ['#6b4134', '#8a5a46'], acc: '#ff8fab',
       top: 'cardigan', topC: '#fff0b8', topDk: '#f2d97a', pat: ['dots', ['#ffffff', '#ffc2d6']], trim: '#ffffff',
       bottom: 'pleated', botC: '#ffd3e0', botDk: '#f5a9c2', botPat: ['plaid', ['#f08fb2', '#ffffff']], socks: 'knee', shoe: 'mary', shoeC: '#8a5a42' },
  G: { name: '外翘短发 + 发箍 · 樱桃卫衣 + 阔腿裤', sub: '抹茶绿 + 奶咖 + 樱桃红', hair: 'flip', bangs: 'curtain', headband: '#e8455f', hairC: ['#3b2a2c', '#5a4044'], acc: '#e8455f',
       top: 'sweat', topC: '#a8d5a2', topDk: '#7dbb7a', pat: ['cherry', ['#e8455f']], trim: '#ffffff', bag: '#e8455f',
       bottom: 'jeans', wide: true, botC: '#d9b38c', botDk: '#b88f68', socks: 'ankle', shoe: 'sneaker', shoeC: '#e8455f' },
};

// 妈妈 (和女儿 D 同一画风): 低盘发 (黑发里夹着几缕白) + 和女儿同款小雏菊发夹 + 细框老花镜 · 玫瑰针织开衫 + 雾紫长裙
LOOKS.M = { name: '妈妈 · 低盘发 + 老花镜', sub: '玫瑰针织开衫 + 雾紫长裙', hair: 'lowbun', bangs: 'side', hairC: ['#4a3438', '#a39aa0'], acc: '#ffd76a',
  top: 'cardigan', topC: '#ec8fa6', topDk: '#d06f8a', pat: ['dots', ['#fff3e6', '#ffd0dc']], trim: '#fff3e6',
  bottom: 'midi', botC: '#9a88c4', botDk: '#7c6aa8', socks: 'ankle', shoe: 'mary', shoeC: '#8a5a42', elder: true, glasses: true };

// 二十八年前的妈妈: 同样的低盘发 + 雏菊发夹 + 玫瑰开衫, 头发全黑, 不戴眼镜
LOOKS.M0 = { ...LOOKS.M, name: '年轻的妈妈', hairC: ['#3a2a2e', '#5a4048'], elder: false, glasses: false };

// E 的蓝帽子版本: 深一点的海蓝色棒球帽, 和天空蓝爱心T 拉开层次
LOOKS.E2 = { ...LOOKS.E, name: '长卷发 + 蓝色棒球帽 · 爱心大T + 牛仔短裤', sub: '天空蓝 + 海蓝 + 玫瑰粉', hatC: '#3f7fd6' };

// E 的冬装版: 蓝色毛线帽(白色毛球) + 天空蓝羽绒服 + 樱花粉围巾 + 粉手套 + 牛仔长裤 + 白色雪地靴
LOOKS.W = { ...LOOKS.E2, name: '长卷发 + 毛线帽 · 羽绒服 + 围巾', sub: '天空蓝 + 海蓝 + 樱花粉 (冬装)', hat: 'beanie', hatC: '#3f7fd6',
  top: 'puffer', topC: '#86bdf0', topDk: '#5f9fdf', pat: ['quilt', ['#6a9fd8']], trim: '#ffffff', long: false,
  scarf: '#ff8fab', scarfDk: '#f0709a', mitten: '#ff8fab',
  bottom: 'jeans', botC: '#6f9fd6', botDk: '#5788c4', socks: 'none', shoe: 'boot', shoeC: '#fff6ea' };

// F 的换色版: 藕荷色 / 蓝色
LOOKS.F2 = { ...LOOKS.F, tone: '藕荷色', name: '低麻花辫 · 波点开衫 + 格纹裙', sub: '藕荷色 + 奶白 + 灰紫', acc: '#a8789a',
  topC: '#ecd3df', topDk: '#d3aec1', pat: ['dots', ['#ffffff', '#b8869f']],
  botC: '#dcbccd', botDk: '#bf97ad', botPat: ['plaid', ['#9a6a86', '#ffffff']], shoeC: '#7a4f63' };
LOOKS.F3 = { ...LOOKS.F, tone: '蓝色', name: '低麻花辫 · 波点开衫 + 格纹裙', sub: '雾蓝 + 奶白 + 海军蓝', acc: '#4a7fc8',
  topC: '#d3e5f8', topDk: '#a6c6ea', pat: ['dots', ['#ffffff', '#5b8fd1']],
  botC: '#bcd5f1', botDk: '#8fb2de', botPat: ['plaid', ['#355f9e', '#ffffff']], shoeC: '#2f4470' };

// F 的换色版: 藕荷色 (和猫猫 F2 配套)
LOOKS.F2 = { ...LOOKS.F, tone: '藕荷色', name: '低麻花辫 · 波点开衫 + 格纹裙', sub: '藕荷色 + 奶白 + 灰紫', acc: '#a8789a',
  topC: '#ecd3df', topDk: '#d3aec1', pat: ['dots', ['#ffffff', '#b8869f']],
  botC: '#dcbccd', botDk: '#bf97ad', botPat: ['plaid', ['#9a6a86', '#ffffff']], shoeC: '#7a4f63' };
// F2 的冬装: 灰紫毛线帽(白毛球) + 藕荷色羽绒服 + 奶白围巾 + 灰紫手套 + 格纹裙 + 奶白厚袜 + 雪地靴
LOOKS.WF = { ...LOOKS.F2, name: '低麻花辫 + 毛线帽 · 羽绒服 + 围巾', sub: '薄荷绿 + 樱花粉 + 白 (冬装)',
  hat: 'beanie', hatC: '#ffffff', hatRib: '#ffd3e0', hatHeart: '#ff8fab',
  top: 'puffer', topC: '#a8e2c8', topDk: '#7cc9a8', pat: ['quilt', ['#7cc9a8', 'rgba(30,110,80,0.22)']], trim: '#ffffff',
  scarf: '#ff9fb8', scarfDk: '#f07fa0', mitten: '#ff9fb8', bootSole: '#ff8fab', socks: 'knee', shoe: 'boot', shoeC: '#fff6ea',
  acc: '#ff8fab', botC: '#ffd3e0', botDk: '#f5a9c2', botPat: ['plaid', ['#f08fb2', '#ffffff']] };

// ---- 这条片子的人物
// 85 岁的老太太: 满头白发低盘发 + 老花镜 + 和年轻时同款小雏菊发夹 · 枣红波点开衫 + 灰紫长裙
LOOKS.N85 = { ...LOOKS.M, name: '85岁的妈妈', hairC: ['#ece8ea', '#cfc8cc'], topC: '#b5506a', topDk: '#963c55', pat: ['dots', ['#fff3e6', '#e6a2b4']], trim: '#fff3e6',
  botC: '#77708e', botDk: '#5f5876', shoeC: '#4a3438', elder: true, glasses: true };
// 年轻时的她 (同一身打扮 + 同一个发夹, 头发全黑)
LOOKS.N30 = { ...LOOKS.N85, name: '年轻的妈妈', hairC: ['#3a2a2e', '#5a4048'], elder: false, glasses: false };
// 58 岁的儿子: 花白短发 · 蓝白条纹病号服
LOOKS.S58 = { name: '58岁的儿子', hair: 'short', bangs: 'crop', male: true, elder: true, glasses: false, hairC: ['#5a5258', '#a49ca2'], acc: '#8fb4e0',
  top: 'sweat', topC: '#eef3fb', topDk: '#c9d6ea', pat: ['pin', ['#9dbbe4']], trim: '#eef3fb',
  bottom: 'jeans', botC: '#eef3fb', botDk: '#c9d6ea', socks: 'ankle', shoe: 'mary', shoeC: '#6a5a50' };
// 二十多岁的他: 黑短发 · 穿着妈妈织的枣红毛衣
LOOKS.S25 = { ...LOOKS.S58, name: '年轻时的儿子', elder: false, hairC: ['#2b2228', '#3d3036'], topC: '#b8434e', topDk: '#963440', pat: ['knit', ['#d86a72', 'rgba(70,10,20,0.18)']], trim: '#963440',
  botC: '#4f5f86', botDk: '#3d4b70', shoeC: '#3a2e2a' };
// 小时候的他 (结尾): 黑短发 · 天蓝条纹T
LOOKS.S6 = { ...LOOKS.S25, name: '小时候的他', top: 'tee', topC: '#9fd0f2', topDk: '#7ab6e4', pat: ['stripe', ['#ffffff']], trim: '#ffffff', bottom: 'shorts', botC: '#4f5f86', botDk: '#3d4b70', shoe: 'sneaker', shoeC: '#ff8fab' };

// ---- 《送爸爸最后一程》的人物
// 40 岁的女儿: 及肩短发 · 黑开衫 + 深灰长裙 · 头上白孝布, 胸前一朵白纸花
LOOKS.DT = { name: '40岁的女儿', hair: 'bob', bangs: 'side', hairC: ['#2e2226', '#4a383e'], acc: '#ffffff', mourn: true,
  top: 'cardigan', topC: '#3b3742', topDk: '#2c2932', pat: ['pin', ['#36323d']], trim: '#f4f2f0',
  bottom: 'midi', botC: '#34303a', botDk: '#26232b', socks: 'ankle', shoe: 'mary', shoeC: '#2b2228' };
// 70 岁的爸爸: 满头白发 · 灰蓝中山装 · 拄拐
LOOKS.D70 = { name: '70岁的爸爸', hair: 'short', bangs: 'crop', male: true, elder: true, hairC: ['#e6e2e4', '#c9c2c6'], acc: '#6f7f99',
  top: 'sweat', topC: '#6f7f99', topDk: '#5a6982', pat: ['pin', ['#6a7a94']], trim: '#5a6982', buttons: '#3e4656',
  bottom: 'jeans', botC: '#4a5060', botDk: '#3a3f4c', socks: 'ankle', shoe: 'mary', shoeC: '#2b2228' };
// 55 岁的爸爸: 花白短发 · 藏蓝工装夹克 + 卡其裤
LOOKS.D55 = { ...LOOKS.D70, name: '55岁的爸爸', hairC: ['#4a4044', '#9a9296'], topC: '#3f6aa6', topDk: '#2f5590', pat: ['pin', ['#3b64a0']], trim: '#2f5590', buttons: '#e8d8a8',
  botC: '#b8a27a', botDk: '#9a8660', shoeC: '#5a4030' };
// 30 岁的爸爸: 黑短发 · 白衬衫 + 藏青裤
LOOKS.D30 = { ...LOOKS.D70, name: '30岁的爸爸', elder: false, hairC: ['#231c20', '#3a2e34'], topC: '#f6f4ee', topDk: '#dedad0', pat: ['pin', ['#efece4']], trim: '#e4e0d6', buttons: '#c8c0b0',
  botC: '#34406a', botDk: '#283258', shoeC: '#2b2228' };
// 8 岁的他: 光脚, 裤腿卷得老高, 洗旧的蓝布褂子 (打着补丁)
LOOKS.B8 = { name: '8岁的他', hair: 'short', bangs: 'crop', male: true, hairC: ['#231c20', '#3a2e34'], acc: '#8fa8c8',
  top: 'tee', topC: '#9cb4cf', topDk: '#7f99b8', pat: ['pin', ['#94accb']], trim: '#7f99b8', long: true, patch: '#c9a878',
  bottom: 'shorts', capri: true, botC: '#3f4a6a', botDk: '#323b58', socks: 'none', shoe: 'bare', shoeC: '#f9d6c0' };
// 小时候的她: 羊角辫 · 红色小褂
LOOKS.KG = { name: '小时候的她', hair: 'twintails', bangs: 'blunt', hairC: ['#231c20', '#3a2e34'], acc: '#e8455f',
  top: 'tee', topC: '#e8455f', topDk: '#c7354d', pat: ['dots', ['#ffd0d8']], trim: '#ffffff',
  bottom: 'shorts', botC: '#ffd0d8', botDk: '#f5a9c2', socks: 'ankle', shoe: 'mary', shoeC: '#e8455f' };
// 年轻时的奶奶: 黑发低盘发 · 蓝底碎花布褂 + 黑长裙, 提着马灯
LOOKS.NN = { name: '年轻时的奶奶', hair: 'lowbun', bangs: 'side', hairC: ['#231c20', '#3a2e34'], acc: '#e8b04a', noClip: true,
  top: 'cardigan', topC: '#5f86b8', topDk: '#4a6fa0', pat: ['dots', ['#ffffff', '#ffd0dc']], trim: '#f4efe4',
  bottom: 'midi', botC: '#2e2a33', botDk: '#221f27', socks: 'ankle', shoe: 'mary', shoeC: '#2b2228' };

export function makeGirl(look = 'E') {
  const L = typeof look === 'string' ? LOOKS[look] : look;
  const root = new THREE.Group();
  const skin = std('#f9d6c0'), white = std('#ffffff');
  const hair = std(L.hairC[0]), hairHi = std(L.hairC[1]), acc = std(L.acc);
  const cloth = std('#ffffff', { map: patTex(L.pat[0], L.topC, L.pat[1]) }), clothDk = std(L.topDk), trim = std(L.trim);
  const bot = L.botPat ? std('#ffffff', { map: patTex(L.botPat[0], L.botC, L.botPat[1]) }) : std(L.botC), botDk = std(L.botDk);
  const shoeM = std(L.shoeC);
  const swingers = [];   // 会晃的东西: [group, axis, amp, speed, phase]
  // ---------------- 腿 + 袜子 + 鞋
  const legs = [];
  const longPants = L.bottom === 'jeans' || L.bottom === 'overalls';
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.17, 1.3, 0); root.add(piv);
    if (longPants) {
      const l = box(L.wide ? 0.3 : 0.25, L.wide ? 1.1 : 1.02, L.wide ? 0.33 : 0.27, bot, 0.05); l.position.y = L.wide ? -0.6 : -0.55; piv.add(l);
      if (L.wide) { const crease = box(0.02, 1.0, 0.02, botDk, 0.005); crease.position.set(0, -0.6, 0.17); piv.add(crease); }
      else if (L.shoe !== 'boot') { const roll = box(0.27, 0.09, 0.29, botDk, 0.03); roll.position.y = -1.04; piv.add(roll); }
    } else {
      const l = box(0.2, L.shoe === 'bare' ? 1.16 : 1.06, 0.22, skin, 0.06); l.position.y = L.shoe === 'bare' ? -0.63 : -0.6; piv.add(l);
      if (L.capri) {   // 裤腿卷到小腿肚: 长裤 + 卷起的裤边
        const pt = box(0.27, 0.82, 0.29, bot, 0.05); pt.position.y = -0.37; piv.add(pt);
        const roll = box(0.3, 0.11, 0.32, botDk, 0.04); roll.position.y = -0.78; piv.add(roll);
      } else if (L.bottom === 'shorts') { const sh_ = box(0.27, 0.3, 0.29, bot, 0.05); sh_.position.y = -0.1; piv.add(sh_); const cf = box(0.28, 0.06, 0.3, botDk, 0.02); cf.position.y = -0.25; piv.add(cf); }
      if (L.socks === 'knee') { const so = box(0.22, 0.46, 0.24, white, 0.05); so.position.y = -0.92; piv.add(so); const band = box(0.23, 0.05, 0.25, acc, 0.02); band.position.y = -0.72; piv.add(band); }
    }
    if (L.socks === 'frill') { const so = box(0.22, 0.16, 0.24, white, 0.04); so.position.y = -1.08; piv.add(so); const fr = box(0.27, 0.05, 0.29, white, 0.02); fr.position.y = -0.99; piv.add(fr); }
    if (L.socks === 'ankle' && !longPants) { const so = box(0.22, 0.12, 0.24, white, 0.04); so.position.y = -1.1; piv.add(so); }
    if (longPants && !L.wide && L.shoe !== 'boot') { const ank = box(0.16, 0.06, 0.16, skin, 0.03); ank.position.y = -1.11; piv.add(ank); }
    if (L.shoe === 'boot') {   // 雪地靴: 高筒 + 毛绒翻边 + 粉色鞋底
      const bt = box(0.29, 0.36, 0.4, shoeM, 0.07); bt.position.set(0, -1.12, 0.04); piv.add(bt);
      const fur = box(0.33, 0.1, 0.36, std('#ffffff'), 0.05); fur.position.set(0, -0.93, 0.0); piv.add(fur);
      const sole = box(0.3, 0.05, 0.42, std(L.bootSole || '#ff8fab'), 0.02); sole.position.set(0, -1.29, 0.05); piv.add(sole);
      const toe = box(0.2, 0.06, 0.04, std(L.bootSole || '#ff8fab'), 0.02); toe.position.set(0, -1.2, 0.25); piv.add(toe);
    } else if (L.shoe === 'bare') {   // 光脚丫
      const ft = box(0.21, 0.1, 0.32, skin, 0.05); ft.position.set(0, -1.24, 0.05); piv.add(ft);
    } else if (L.shoe === 'sneaker') {
      const sh = box(0.27, 0.15, 0.38, L.shoeC === '#ffffff' ? std('#f4f4f8') : white, 0.05); sh.position.set(0, -1.21, 0.05); piv.add(sh);
      const sole = box(0.28, 0.04, 0.39, L.shoeC === '#ffffff' ? std('#ff8fab') : shoeM, 0.02); sole.position.set(0, -1.27, 0.05); piv.add(sole);
      const lace = box(0.12, 0.03, 0.12, L.shoeC === '#ffffff' ? std('#ff8fab') : shoeM, 0.01); lace.position.set(0, -1.13, 0.14); piv.add(lace);
    } else {
      const sh = box(0.26, 0.13, 0.36, shoeM, 0.05); sh.position.set(0, -1.22, 0.05); piv.add(sh);
      const strap = box(0.27, 0.03, 0.06, shoeM, 0.01); strap.position.set(0, -1.13, 0.06); piv.add(strap);
    }
    legs.push(piv);
  }
  // ---------------- 下装 (腰/裙子/背带)
  if (L.bottom === 'jeans' || L.bottom === 'shorts') { const hips = box(0.74, 0.2, 0.44, bot, 0.06); hips.position.y = 1.32; root.add(hips); }
  let skirt = null;
  if (L.bottom === 'pleated') {
    skirt = mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.5, 16, 1, true), bot); skirt.material.side = THREE.DoubleSide;
    skirt.scale.z = 0.78; skirt.position.y = 1.22; root.add(skirt);
    const wb = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 16), botDk); wb.scale.z = 0.78; wb.position.y = 1.47; root.add(wb);
  }
  if (L.bottom === 'midi') {
    skirt = mesh(new THREE.CylinderGeometry(0.43, 0.68, 0.84, 18, 1, true), bot); skirt.material.side = THREE.DoubleSide;
    skirt.scale.z = 0.78; skirt.position.y = 1.06; root.add(skirt);
    const wb = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.09, 18), botDk); wb.scale.z = 0.78; wb.position.y = 1.47; root.add(wb);
    const hemL = mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.04, 18, 1, true), botDk); hemL.material = botDk.clone(); hemL.material.side = THREE.DoubleSide; hemL.scale.z = 0.78; hemL.position.y = 0.68; root.add(hemL);
  }
  if (L.bottom === 'overalls') {
    const hips = box(0.76, 0.24, 0.46, bot, 0.06); hips.position.y = 1.32; root.add(hips);
    const bib = box(0.5, 0.46, 0.06, bot, 0.04); bib.position.set(0, 1.62, 0.27); root.add(bib);
    const pk = box(0.24, 0.14, 0.03, botDk, 0.02); pk.position.set(0, 1.62, 0.31); root.add(pk);
    for (const sx of [-1, 1]) {
      const strap = box(0.1, 0.62, 0.05, bot, 0.02); strap.position.set(sx * 0.2, 2.0, 0.24); root.add(strap);
      const strapB = box(0.1, 0.7, 0.05, bot, 0.02); strapB.position.set(sx * 0.2, 1.85, -0.27); root.add(strapB);
      const btn = box(0.07, 0.07, 0.04, std('#ffffff', { metalness: 0.3, roughness: 0.4 }), 0.02); btn.position.set(sx * 0.2, 1.8, 0.29); root.add(btn);
    }
  }
  // ---------------- 上衣
  const tuck = L.bottom === 'pleated' || L.bottom === 'overalls' || L.bottom === 'midi';
  const puffer = L.top === 'puffer';
  const tH = puffer ? 1.06 : tuck ? 0.72 : 0.86, tY = puffer ? 1.74 : tuck ? 1.9 : 1.83, tW = puffer ? 0.96 : 0.84, tD = puffer ? 0.6 : 0.5;
  const torso = box(tW, tH, tD, cloth, puffer ? 0.18 : 0.12); torso.position.y = tY; root.add(torso);
  if (!tuck) { const hem = box(tW + 0.02, 0.1, tD + 0.02, L.top === 'tee' || puffer ? clothDk : trim, 0.04); hem.position.y = tY - tH / 2 + 0.03; root.add(hem); }
  let scarfTail = null;
  if (puffer) {
    const zip = box(0.04, tH - 0.12, 0.03, std('#ffffff'), 0.01); zip.position.set(0, tY - 0.02, tD / 2 + 0.005); root.add(zip);
    for (const sx of [-1, 1]) { const pk = box(0.22, 0.05, 0.03, clothDk, 0.015); pk.position.set(sx * 0.27, tY - 0.25, tD / 2 + 0.01); pk.rotation.z = sx * 0.25; root.add(pk); }
    const badge = box(0.1, 0.1, 0.03, std(L.scarf), 0.02); badge.position.set(-0.26, tY + 0.2, tD / 2 + 0.01); badge.rotation.z = Math.PI / 4; root.add(badge);
    const hoodFur = box(0.86, 0.26, 0.26, std('#ffffff'), 0.12); hoodFur.position.set(0, 2.26, -0.26); root.add(hoodFur);
    // 围巾: 一圈 + 前面垂下来的一条 (带白色流苏)
    const sc = std(L.scarf), scDk = std(L.scarfDk);
    const wrap = box(0.62, 0.2, 0.54, sc, 0.09); wrap.position.set(0, 2.28, 0.03); root.add(wrap);
    for (let i = 0; i < 3; i++) { const st_ = box(0.63, 0.03, 0.55, scDk, 0.01); st_.position.set(0, 2.21 + i * 0.07, 0.03); root.add(st_); }
    scarfTail = new THREE.Group(); scarfTail.position.set(0.17, 2.22, 0.3); root.add(scarfTail);
    const tl = box(0.18, 0.56, 0.07, sc, 0.03); tl.position.y = -0.28; scarfTail.add(tl);
    for (const y of [-0.2, -0.36]) { const st_ = box(0.19, 0.04, 0.075, scDk, 0.01); st_.position.y = y; scarfTail.add(st_); }
    for (let i = 0; i < 4; i++) { const fr = box(0.03, 0.08, 0.03, std('#ffffff'), 0.01); fr.position.set(-0.065 + i * 0.043, -0.6, 0); scarfTail.add(fr); }
  }
  const strings = [];
  if (L.top === 'hoodie') {
    const pocket = box(0.5, 0.2, 0.04, clothDk, 0.03); pocket.position.set(0, 1.6, 0.26); root.add(pocket);
    const hood = box(0.7, 0.3, 0.2, cloth, 0.1); hood.position.set(0, 2.2, -0.3); hood.rotation.x = 0.3; root.add(hood);
    const rim = box(0.62, 0.08, 0.36, trim, 0.04); rim.position.set(0, 2.25, -0.12); root.add(rim);
    for (const sx of [-1, 1]) {
      const sp = new THREE.Group(); sp.position.set(sx * 0.11, 2.2, 0.27); root.add(sp);
      const s_ = box(0.035, 0.26, 0.03, trim, 0.01); s_.position.y = -0.13; sp.add(s_);
      const tip = box(0.05, 0.06, 0.05, acc, 0.015); tip.position.y = -0.28; sp.add(tip);
      strings.push(sp);
    }
  } else if (L.top === 'vest') {
    const v = box(0.26, 0.3, 0.04, white, 0.02); v.position.set(0, 2.08, 0.25); root.add(v);
    for (const sx of [-1, 1]) {
      const vb = box(0.05, 0.4, 0.05, clothDk, 0.015); vb.position.set(sx * 0.1, 2.06, 0.26); vb.rotation.z = sx * 0.32; root.add(vb);
      const pc = box(0.2, 0.06, 0.16, white, 0.03); pc.position.set(sx * 0.11, 2.25, 0.2); pc.rotation.z = -sx * 0.22; root.add(pc);
    }
    for (let i = 0; i < 3; i++) { const b_ = box(0.05, 0.05, 0.04, white, 0.015); b_.position.set(0, 1.86 - i * 0.14, 0.27); root.add(b_); }
    const rib = box(0.86, 0.08, 0.52, clothDk, 0.03); rib.position.y = tY - tH / 2 + 0.04; root.add(rib);
  } else if (L.top === 'cardigan') {
    const inner = box(0.24, tH - 0.06, 0.04, white, 0.02); inner.position.set(0, tY, 0.25); root.add(inner);
    for (const sx of [-1, 1]) { const edge = box(0.04, tH - 0.04, 0.05, trim, 0.01); edge.position.set(sx * 0.13, tY, 0.26); root.add(edge); }
    for (let i = 0; i < 3; i++) { const b_ = box(0.05, 0.05, 0.04, acc, 0.015); b_.position.set(0.17, tY + 0.2 - i * 0.2, 0.27); root.add(b_); }
    const collar = box(0.5, 0.08, 0.3, trim, 0.03); collar.position.set(0, 2.24, 0.06); root.add(collar);
  } else if (!puffer) {
    const collar = box(0.36, 0.06, 0.06, L.top === 'tee' ? clothDk : trim, 0.02); collar.position.set(0, 2.22, 0.24); root.add(collar);
  }
  let bagG = null;
  if (L.bag) {   // 斜挎小包: 一条斜带 + 腰侧小方包 (会轻轻晃)
    const bm = std(L.bag);
    const strap = box(0.05, 1.0, 0.03, bm, 0.01); strap.position.set(0.02, 1.86, 0.27); strap.rotation.z = -0.72; root.add(strap);
    const strapB = box(0.05, 0.9, 0.03, bm, 0.01); strapB.position.set(0.02, 1.86, -0.27); strapB.rotation.z = 0.72; root.add(strapB);
    bagG = new THREE.Group(); bagG.position.set(-0.36, 1.5, 0.3); root.add(bagG);
    const bag = box(0.26, 0.22, 0.12, bm, 0.05); bag.position.y = -0.1; bagG.add(bag);
    const flap = box(0.27, 0.1, 0.13, std('#c7354d'), 0.03); flap.position.y = -0.03; bagG.add(flap);
    const ch = makeCherry(0.7); ch.position.set(0.0, -0.12, 0.08); bagG.add(ch);
  }
  const neck = box(0.18, 0.14, 0.16, skin, 0.04); neck.position.y = 2.28; root.add(neck);
  // ---------------- 手臂
  const arms = [];
  const shortSleeve = L.top === 'tee' || L.top === 'vest';
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * (puffer ? 0.56 : 0.52), 2.12, 0); root.add(piv);
    if (puffer) {   // 鼓鼓的羽绒袖 + 白色袖口
      const sl = box(0.32, 0.76, 0.36, cloth, 0.13); sl.position.y = -0.38; piv.add(sl);
      const cuff = box(0.27, 0.08, 0.31, trim, 0.03); cuff.position.y = -0.78; piv.add(cuff);
    } else if (shortSleeve) {
      const puff = L.top === 'vest';   // 白色泡泡袖衬衫
      const sl = box(puff ? 0.34 : 0.3, L.long ? 0.42 : 0.32, puff ? 0.38 : 0.34, puff ? white : cloth, puff ? 0.14 : 0.08); sl.position.y = L.long ? -0.17 : -0.1; piv.add(sl);
      if (puff) { const band = box(0.3, 0.05, 0.34, std(L.acc), 0.02); band.position.y = -0.27; piv.add(band); }
      const a = box(0.16, 0.6, 0.18, skin, 0.05); a.position.y = -0.52; piv.add(a);
    } else {
      const sl = box(0.26, 0.74, 0.3, cloth, 0.08); sl.position.y = -0.36; piv.add(sl);
      const cuff = box(0.24, 0.1, 0.28, trim, 0.03); cuff.position.y = -0.76; piv.add(cuff);
    }
    const hnd = box(L.mitten ? 0.21 : 0.18, L.mitten ? 0.2 : 0.16, L.mitten ? 0.23 : 0.2, L.mitten ? std(L.mitten) : skin, 0.07); hnd.position.y = -0.88; piv.add(hnd);
    if (L.mitten) { const th = box(0.07, 0.1, 0.08, std(L.mitten), 0.03); th.position.set(-sx * 0.1, -0.84, 0.06); piv.add(th); }
    arms.push(piv);
  }
  // ---------------- 头 + 脸
  const headG = new THREE.Group(); headG.position.y = 2.33; root.add(headG);
  const h = box(0.84, 0.8, 0.76, skin, 0.1); h.position.y = 0.42; headG.add(h);
  const faceTex = canvasTex(600, 560, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.73), new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.6 }));
  face.position.set(0, 0.4, 0.385); headG.add(face);
  // ---------------- 头发: 通用底 (头顶 + 后脑 + 两侧)
  const top = box(0.92, 0.2, 0.84, hair, 0.09); top.position.y = 0.88; headG.add(top);
  const backLen = L.hair === 'short' ? 0.5 : L.hair === 'bob' ? 0.92 : L.hair === 'wavy' ? 0.9 : L.hair === 'flip' ? 0.98 : 0.72;
  const backH = box(0.94, backLen, 0.14, hair, 0.05); backH.position.set(0, 0.88 - backLen / 2 + 0.02, -0.42); headG.add(backH);
  const sideLen = L.hair === 'short' ? 0.34 : L.hair === 'bob' ? 0.86 : L.hair === 'flip' ? 0.92 : 0.6;
  for (const sx of [-1, 1]) { const sd = box(0.09, sideLen, 0.66, hair, 0.04); sd.position.set(sx * 0.47, 0.86 - sideLen / 2, -0.05); headG.add(sd); }
  // 刘海
  if (L.bangs === 'air') {
    [[-0.27, 0.18], [-0.09, 0.15], [0.09, 0.17], [0.27, 0.13]].forEach(([x, hh], i) => {
      const b = box(0.16, hh, 0.06, i % 2 ? hairHi : hair, 0.03); b.position.set(x, 0.84 - hh / 2, 0.4); b.rotation.z = 0.1 * (i % 2 ? 1 : -1); headG.add(b);
    });
  } else if (L.bangs === 'blunt') {
    const b = box(0.86, 0.24, 0.08, hair, 0.04); b.position.set(0, 0.74, 0.4); headG.add(b);
    const b2 = box(0.5, 0.05, 0.09, hairHi, 0.02); b2.position.set(-0.1, 0.8, 0.41); headG.add(b2);
  } else if (L.bangs === 'curtain') {   // 中分八字刘海
    for (const sx of [-1, 1]) {
      const b = box(0.4, 0.15, 0.08, sx < 0 ? hair : hairHi, 0.04); b.position.set(sx * 0.24, 0.79, 0.4); b.rotation.z = -sx * 0.28; headG.add(b);
    }
  } else if (L.bangs === 'crop') {   // 男生短发: 额前一圈短短的发茬 + 鬓角
    const b = box(0.9, 0.1, 0.1, hair, 0.04); b.position.set(0, 0.83, 0.38); headG.add(b);
    const b2 = box(0.36, 0.06, 0.11, hairHi, 0.02); b2.position.set(-0.18, 0.86, 0.39); b2.rotation.z = -0.1; headG.add(b2);
    for (const sx of [-1, 1]) { const sb = box(0.07, 0.24, 0.12, hair, 0.02); sb.position.set(sx * 0.44, 0.62, 0.22); headG.add(sb); }
  } else if (L.bangs === 'side') {
    const b = box(0.62, 0.17, 0.08, hair, 0.04); b.position.set(-0.12, 0.76, 0.4); b.rotation.z = -0.22; headG.add(b);
    const b2 = box(0.3, 0.1, 0.09, hairHi, 0.03); b2.position.set(0.25, 0.79, 0.4); b2.rotation.z = -0.3; headG.add(b2);
  }
  // 脸旁两缕 (外翘)
  const side = [];
  if (L.hair !== 'bob' && L.hair !== 'short') for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.4, 0.8, 0.36); headG.add(piv);
    const s1 = box(0.09, 0.46, 0.07, hairHi, 0.035); s1.position.y = -0.23; piv.add(s1);
    const s2 = box(0.09, 0.13, 0.07, hairHi, 0.035); s2.position.set(sx * 0.035, -0.5, 0); s2.rotation.z = sx * 0.6; piv.add(s2);
    side.push(piv);
  }
  // 方块链 (马尾/双马尾/麻花辫/卷发) 工具
  const chain = (parent, n, len, w0, w1, mats, zig = 0) => {
    const segs = []; let p = parent;
    for (let i = 0; i < n; i++) {
      const g_ = new THREE.Group(); g_.position.y = i ? -len : 0; p.add(g_);
      const w_ = w0 + (w1 - w0) * i / Math.max(1, n - 1);
      const s_ = box(w_, len * 1.08, w_ * 0.9, mats[i % mats.length], Math.min(0.06, w_ * 0.3)); s_.position.set(zig ? (i % 2 ? zig : -zig) : 0, -len / 2, 0); g_.add(s_);
      segs.push(g_); p = g_;
    }
    return segs;
  };
  const scrunchie = (parent, r = 0.11) => { const s_ = mesh(new THREE.TorusGeometry(r, 0.05, 8, 16), acc); s_.rotation.x = Math.PI / 2; parent.add(s_); return s_; };
  const chains = [];   // {piv, segs, base:[x,z], amp}
  if (L.hair === 'lowbun') {   // 低盘发: 脑后一个圆发髻 + 一根发簪
    const piv = new THREE.Group(); piv.position.set(0, 0.42, -0.5); headG.add(piv);
    const bun = box(0.42, 0.36, 0.26, hair, 0.12); piv.add(bun);
    const hi = box(0.2, 0.06, 0.05, hairHi, 0.02); hi.position.set(-0.06, 0.08, -0.13); piv.add(hi);
    const pin = box(0.62, 0.05, 0.05, acc, 0.02); pin.position.set(0.05, 0.04, -0.06); pin.rotation.z = 0.35; piv.add(pin);
    for (const sx of [-1, 1]) { const ball = box(0.08, 0.08, 0.08, acc, 0.03); ball.position.set(0.05 + sx * 0.3, 0.04 + sx * 0.11, -0.06); piv.add(ball); }
    swingers.push({ g: piv, bun: true, ph: 0.3 });
  }
  if (L.hair === 'buns') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.96, -0.08); piv.rotation.z = -sx * 0.25; headG.add(piv);
      scrunchie(piv, 0.12).position.y = 0.02;
      const bun = box(0.3, 0.28, 0.3, hair, 0.12); bun.position.y = 0.17; piv.add(bun);
      const hi = box(0.12, 0.06, 0.06, hairHi, 0.02); hi.position.set(-0.05, 0.25, 0.14); piv.add(hi);
      swingers.push({ g: piv, bun: true, ph: sx });
    }
  }
  if (L.hair === 'ponytail') {   // 高马尾: 从头顶后方翘出来, 甩到身后, 侧面能看到
    const piv = new THREE.Group(); piv.position.set(0, 0.95, -0.36); headG.add(piv);
    scrunchie(piv, 0.12);
    const segs = chain(piv, 7, 0.21, 0.28, 0.12, [hair, hairHi]);
    chains.push({ piv, segs, bx: 1.7, bz: 0.55, amp: 0.3, curl: 0.2 });
  }
  if (L.hair === 'twintails') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.48, 0.86, -0.1); headG.add(piv);
      scrunchie(piv, 0.1).rotation.y = Math.PI / 2;
      const segs = chain(piv, 6, 0.19, 0.22, 0.1, [hair, hairHi]);
      chains.push({ piv, segs, bx: 0.15, bz: sx * 0.75, amp: 0.22, curl: -sx * 0.1, sideways: sx });
    }
  }
  if (L.hair === 'braids') {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.42, 0.2, -0.12); headG.add(piv);
      const segs = chain(piv, 7, 0.13, 0.16, 0.12, [hair, hairHi], 0.025);
      const tie = mesh(new THREE.TorusGeometry(0.06, 0.035, 6, 12), acc); tie.rotation.x = Math.PI / 2; tie.position.y = -0.14; segs[6].add(tie);
      const tuft = box(0.12, 0.12, 0.12, hairHi, 0.04); tuft.position.y = -0.22; segs[6].add(tuft);
      chains.push({ piv, segs, bx: -0.35, bz: sx * 0.12, amp: 0.08, curl: 0 });
    }
  }
  if (L.hair === 'wavy') {   // 长卷发: 背后宽宽一片波浪 + 两侧垂到胸前
    for (const sx of [-1, 0, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.3, 0.42, sx === 0 ? -0.46 : -0.36); headG.add(piv);
      const segs = chain(piv, 5, 0.2, 0.34, 0.24, [hair, hairHi], 0.035);
      chains.push({ piv, segs, bx: 0.05, bz: 0, amp: 0.06, curl: 0 });
    }
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.45, 0.32, 0.12); headG.add(piv);
      const segs = chain(piv, 5, 0.18, 0.18, 0.12, [hairHi, hair], 0.03);
      chains.push({ piv, segs, bx: -0.12, bz: sx * 0.1, amp: 0.07, curl: 0 });
    }
  }
  if (L.hair === 'flip') {   // 及肩外翘
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.46, -0.06, -0.08); headG.add(piv);
      const e = box(0.2, 0.13, 0.6, hairHi, 0.05); e.position.set(sx * 0.06, 0, 0); e.rotation.z = sx * 0.38; piv.add(e);
      swingers.push({ g: piv, flip: sx, ph: sx });
    }
    const eb = box(0.9, 0.13, 0.26, hairHi, 0.05); eb.position.set(0, -0.08, -0.5); eb.rotation.x = -0.5; headG.add(eb);
  }
  if (L.headband) {   // 发箍 + 小樱桃
    const hb = std(L.headband);
    const topB = box(0.98, 0.08, 0.16, hb, 0.03); topB.position.set(0, 0.99, 0.12); headG.add(topB);
    for (const sx of [-1, 1]) { const sb = box(0.08, 0.36, 0.16, hb, 0.03); sb.position.set(sx * 0.5, 0.8, 0.1); headG.add(sb); }
    const ch = makeCherry(1.1); ch.position.set(-0.32, 1.06, 0.24); headG.add(ch); swingers.push({ g: ch, cherry: true, ph: 0.5 });
  }
  if (L.hair === 'bob') {   // 波波头: 发尾内扣
    for (const sx of [-1, 1]) { const e = box(0.16, 0.12, 0.62, hairHi, 0.05); e.position.set(sx * 0.43, 0.0, -0.06); e.rotation.z = -sx * 0.4; headG.add(e); }
    const eb = box(0.9, 0.12, 0.18, hairHi, 0.05); eb.position.set(0, 0.0, -0.38); eb.rotation.x = 0.4; headG.add(eb);
  }
  // 帽子
  let hat = null;
  if (L.hat === 'beret') {
    hat = new THREE.Group(); hat.position.set(0.12, 1.02, -0.02); hat.rotation.z = -0.22; headG.add(hat);
    const cap = mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.16, 20), std(L.hatC)); hat.add(cap);
    const nub = box(0.06, 0.1, 0.06, std(L.hatC), 0.02); nub.position.y = 0.12; hat.add(nub);
  }
  if (L.hat === 'beanie') {   // 毛线帽: 罗纹翻边 + 白色毛球 + 粉色小爱心
    hat = new THREE.Group(); hat.position.set(0, 0.9, -0.01); headG.add(hat);
    const hm = std(L.hatC);
    const crown = box(0.98, 0.4, 0.92, hm, 0.18); crown.position.y = 0.16; hat.add(crown);
    for (let i = -3; i <= 3; i++) { const rib = box(0.04, 0.34, 0.94, std(L.hatRib || '#3570c2'), 0.015); rib.position.set(i * 0.13, 0.15, 0); hat.add(rib); }
    const band = box(1.02, 0.18, 0.96, std('#ffffff'), 0.08); band.position.y = -0.04; hat.add(band);
    const pom = mesh(new THREE.IcosahedronGeometry(0.17, 1), std('#ffffff', { flatShading: true })); pom.position.y = 0.44; hat.add(pom);
    const hrt = box(0.11, 0.11, 0.03, std(L.hatHeart || L.scarf || L.acc), 0.02); hrt.position.set(0.24, -0.04, 0.485); hrt.rotation.z = Math.PI / 4; hat.add(hrt);
    hat.userData.pom = pom;
  }
  if (L.hat === 'cap') {
    hat = new THREE.Group(); hat.position.set(0, 0.92, 0); headG.add(hat);
    const crown = box(0.96, 0.26, 0.9, std(L.hatC), 0.14); crown.position.y = 0.06; hat.add(crown);
    const brim = box(0.78, 0.05, 0.42, std(L.hatC), 0.03); brim.position.set(0, -0.05, 0.6); brim.rotation.x = 0.1; hat.add(brim);
    const btn = box(0.08, 0.05, 0.08, white, 0.02); btn.position.y = 0.21; hat.add(btn);
    const logo = box(0.2, 0.14, 0.02, white, 0.02); logo.position.set(0, 0.08, 0.455); hat.add(logo);
    const heart = box(0.08, 0.08, 0.02, std(L.acc), 0.02); heart.position.set(0, 0.08, 0.465); heart.rotation.z = Math.PI / 4; hat.add(heart);
  }
  // 发夹 (没戴帽子时): 白色小雏菊
  let clip = null;
  if (!L.hat && !L.headband && !L.male && !L.mourn && !L.noClip) {
    clip = new THREE.Group(); clip.position.set(0.36, 0.78, 0.42); clip.scale.setScalar(0.75); headG.add(clip);
    for (let k = 0; k < 5; k++) { const p = box(0.08, 0.13, 0.05, white, 0.03); const a = k / 5 * Math.PI * 2; p.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.07, 0); p.rotation.z = -a; clip.add(p); }
    const ctr = box(0.07, 0.07, 0.07, std('#ffd76a'), 0.02); ctr.position.z = 0.02; clip.add(ctr);
  }
  if (L.mourn) {   // 白孝布: 额头一圈 + 脑后垂下两条
    const wm = std('#fbfaf6');
    const fb = box(0.98, 0.11, 0.9, wm, 0.03); fb.position.set(0, 0.86, 0); headG.add(fb);
    for (const sx of [-1, 1]) { const tl = box(0.1, 0.5, 0.03, wm, 0.01); tl.position.set(sx * 0.08, 0.6, -0.48); tl.rotation.z = sx * 0.12; headG.add(tl); }
    const fl = new THREE.Group(); fl.position.set(-0.24, tY + 0.22, tD / 2 + 0.04); root.add(fl);
    for (let k = 0; k < 6; k++) { const p = box(0.07, 0.11, 0.03, wm, 0.02); const a = k / 6 * Math.PI * 2; p.position.set(Math.sin(a) * 0.055, Math.cos(a) * 0.055, 0); p.rotation.z = -a; fl.add(p); }
    const c = box(0.05, 0.05, 0.04, std('#e8e4d8'), 0.015); c.position.z = 0.015; fl.add(c);
  }
  if (L.patch) { const pc = box(0.2, 0.18, 0.03, std(L.patch), 0.02); pc.position.set(0.18, tY - 0.12, tD / 2 + 0.005); pc.rotation.z = 0.15; root.add(pc); }
  if (L.buttons) for (let i = 0; i < 4; i++) { const b_ = box(0.05, 0.05, 0.03, std(L.buttons), 0.012); b_.position.set(0, tY + 0.28 - i * 0.18, tD / 2 + 0.01); root.add(b_);
    if (i === 0) for (const sx of [-1, 1]) { const pk = box(0.18, 0.12, 0.03, std(L.topDk), 0.02); pk.position.set(sx * 0.22, tY + 0.18, tD / 2 + 0.01); root.add(pk); } }
  const strands = [];
  if (!L.male) for (let i = 0; i < 5; i++) { const s_ = box(0.08, 0.45, 0.08, hair, 0.03); s_.position.set(-0.3 + i * 0.15, 0.95, -0.2); headG.add(s_); strands.push(s_); }
  // ---------------- 关节: 手肘 / 膝盖 / 上半身 (后加的: 把跨关节的方块切成两段, 关节以下的挂到关节上)
  const splitAt = (parent, jy) => {
    const j = new THREE.Group(); j.position.y = jy;
    for (const c of [...parent.children]) {
      let h = 0; if (c.isMesh) { c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox; h = (bb.max.y - bb.min.y) * c.scale.y; }
      const top = c.position.y + h / 2, bot = c.position.y - h / 2;
      if (c.isMesh && top > jy + 0.03 && bot < jy - 0.03) {
        const c2 = c.clone(), hT = top - jy, hB = jy - bot;
        c.scale.y *= hT / h; c.position.y = jy + hT / 2; c2.scale.y *= hB / h; c2.position.y = -hB / 2; j.add(c2);
      } else if (c.position.y < jy) { parent.remove(c); c.position.y -= jy; j.add(c); }
    }
    parent.add(j); return j;
  };
  const elbows = arms.map(a => splitAt(a, -0.42)), knees = legs.map(l => splitAt(l, -0.6));
  const hands = elbows.map(e => { const hp = new THREE.Group(); hp.position.y = -0.46; e.add(hp); return hp; });
  const upper = new THREE.Group(); upper.position.y = 1.3; root.add(upper);
  for (const c of [...root.children]) if (c !== upper && !legs.includes(c) && c.position.y >= 1.4) { root.remove(c); c.position.y -= 1.3; upper.add(c); }
  const skirtY = skirt ? skirt.position.y : 0;
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const st = { blink: false, mood: 'smile', look: 0, lookY: 0, tears: 0, red: 0, t: 0, elder: !!L.elder, glasses: !!L.glasses, male: !!L.male };
  return {
    root, look: L, arms, headG, hands, upper, elbows, knees, legs,
    hand(i = 1, v = new THREE.Vector3()) { return hands[i].getWorldPosition(v); },
    update(t, o = {}) {
      const sc = o.s || 1;
      const sit = o.sit || 0;
      if (!o.keepPos) root.position.y = 0.02 * Math.sin(t * 2.4) - 0.78 * sc * sit;
      root.scale.set(sc, sc * (1 + 0.008 * Math.sin(t * 2.4)), sc);
      Object.assign(st, { mood: o.mood || (o.shock ? 'shock' : 'smile'), tears: o.tears || 0, red: o.red || 0, sweat: o.sweat || 0, t, look: o.look ?? 0.6 * Math.sin(t * 0.7), lookY: o.lookY || 0 });
      st.blink = o.sleep || ((t % 2.9) < 0.12 && st.mood !== 'shock' && !o.noBlink);
      drawPersonFace(faceTex.userData.g, st); faceTex.needsUpdate = true;
      const sob = o.sob || 0; if (sob) root.position.y += 0.02 * sob * Math.abs(Math.sin(t * 7.5));
      arms[0].rotation.z = o.wave ? -2.5 + 0.35 * Math.sin(t * 8) : -0.1 - 0.03 * Math.sin(t * 2.4);
      arms[1].rotation.z = o.reach ? 1.25 + 0.1 * Math.sin(t * 6) : 0.1 + 0.03 * Math.sin(t * 2.4);
      arms[0].rotation.x = o.armLX ?? 0; arms[1].rotation.x = o.armRX ?? 0;
      if (o.armLZ !== undefined) arms[0].rotation.z = o.armLZ;
      if (o.armRZ !== undefined) arms[1].rotation.z = o.armRZ;
      [o.armL, o.armR].forEach((p_, i) => {   // 和 makePerson 一样的姿势写法: [前后, 往里收, 手肘弯]
        if (!p_) { elbows[i].rotation.x = 0; return; }
        const sx = i ? 1 : -1; arms[i].rotation.set(p_[0], 0, -sx * (p_[1] + 0.03 * Math.sin(t * 2.4)) + (i === 0 && o.wave ? 0 : 0)); elbows[i].rotation.x = p_[2];
      });
      if (o.wave && o.armL) { arms[0].rotation.set(0, 0, -2.5 + 0.35 * Math.sin(t * 8)); elbows[0].rotation.x = -0.2; }
      upper.rotation.x = (o.lean || 0) + sob * 0.05 * Math.abs(Math.sin(t * 7.5)); upper.rotation.z = o.leanZ || 0;
      if (o.armsUp) { arms[0].rotation.z = -2.6 + 0.2 * Math.sin(t * 9); arms[1].rotation.z = 2.6 - 0.2 * Math.sin(t * 9 + 1); }
      const wk = o.walk ? Math.sin(t * (o.walkHz || 7)) * (o.walkAmp || 0.4) : 0;
      legs[0].rotation.x = wk - 1.5 * sit; legs[1].rotation.x = -wk - 1.5 * sit;
      knees.forEach((k_, i) => { k_.rotation.x = 1.5 * sit + (o.walk ? 0.3 * Math.max(0, (i ? -1 : 1) * Math.sin(t * (o.walkHz || 7))) : 0); });
      if (skirt) skirt.visible = !o.lie;
      if (skirt) { skirt.scale.y = 1 - 0.55 * sit; skirt.position.y = skirtY + 0.22 * sit; skirt.position.z = 0.12 * sit; }
      if (o.sitFloor) {   // 坐在地上: 腿向前伸, 整个人往下沉 (髋 1.3 → 贴地)
        const k = o.sitFloor; root.position.y = (o.keepPos ? root.position.y : 0) - 1.16 * sc * k;
        legs.forEach((l, i) => { l.rotation.x = -1.5 * k; l.rotation.z = (i ? -1 : 1) * 0.12 * k; });
      } else legs.forEach(l => { l.rotation.z = 0; });
      const yaw = o.headYaw ?? 0.15 * Math.sin(t * 0.8);
      headG.rotation.set((o.nod ? 0.12 * Math.sin(t * 6) : 0) + (o.headDown || o.headPitch || 0) + sob * 0.06 * Math.sin(t * 7.5), yaw, (o.tilt || o.headTilt || 0) + 0.06 * Math.sin(t * 1.1));
      if (skirt) skirt.rotation.y = 0.05 * Math.sin(t * 2.6);
      if (bagG) bagG.rotation.z = 0.08 * Math.sin(t * 2.6) + (o.walk ? 0.15 * Math.sin(t * 7) : 0);
      if (clip) clip.rotation.z = 0.08 * Math.sin(t * 3);
      if (hat) hat.rotation.x = 0.03 * Math.sin(t * 2);
      if (hat && hat.userData.pom) hat.userData.pom.position.x = 0.03 * Math.sin(t * 3.1);
      if (scarfTail) scarfTail.rotation.set(-0.08 + 0.05 * Math.sin(t * 2.2) + (o.blow ? -0.3 : 0), 0, 0.08 * Math.sin(t * 2.7) + (o.walk ? 0.15 * Math.sin(t * 7) : 0));
      strings.forEach((sp, i) => { sp.rotation.z = 0.12 * Math.sin(t * 3.2 + i * 1.3); sp.rotation.x = -0.05 + 0.06 * Math.sin(t * 2.4 + i); });
      const lively = (o.walk || o.wave || o.nod) ? 2 : 1, blow = !!o.blow, sp = blow ? 12 : 3.2;
      swingers.forEach(s_ => {
        const k = Math.sin(t * sp + s_.ph * 1.2), b = 0.04 * lively;
        if (s_.flip) s_.g.rotation.z = s_.flip * (blow ? 0.5 : 0.08 * lively) * k;
        else if (s_.cherry) s_.g.rotation.z = 0.25 * Math.sin(t * 4.2);
        else s_.g.scale.set(1 + b * 0.5 * k, 1 - b * k, 1 + b * 0.5 * k);
      });
      // 发辫/马尾: 根部朝向 + 惯性甩动 (头转时反向甩)
      chains.forEach((c, ci) => {
        const amp = c.amp * lively * (blow ? 2.5 : 1);
        c.piv.rotation.set(c.bx + (blow ? 0.6 : 0) + 0.05 * Math.sin(t * sp * 0.6 + ci), 0, c.bz + amp * Math.sin(t * sp + ci) - yaw * 0.3);
        c.segs.forEach((g_, i) => { if (i) { g_.rotation.x = -(c.curl || 0) * (c.sideways ? 0 : 1) + 0.04 * Math.sin(t * sp - i); g_.rotation.z = (c.sideways ? c.curl : 0) + amp * 0.35 * Math.sin(t * sp - i * 0.7 + ci); } });
      });
      side.forEach((s_, i) => { s_.rotation.z = (i ? -1 : 1) * 0.04 + (blow ? 0.4 : 0.04) * Math.sin(t * (blow ? 13 : 1.8) + i); });
      strands.forEach((s_, i) => { s_.visible = blow; s_.rotation.z = 1.2 + 0.3 * Math.sin(t * 14 + i); });
    },
  };
}

// 一对小樱桃 (发箍/发夹装饰)
export function makeCherry(sc = 1) {
  const g = new THREE.Group(), red = std('#e8455f', { emissive: new THREE.Color('#e8455f'), emissiveIntensity: 0.15, roughness: 0.4 }), green = std('#4f8a4a');
  for (const [x, rz] of [[-0.06, 0.35], [0.07, -0.3]]) {
    const c = mesh(new THREE.SphereGeometry(0.065, 14, 10), red); c.position.set(x, -0.05, 0.02); g.add(c);
    const st_ = box(0.02, 0.14, 0.02, green, 0.005); st_.position.set(x * 0.5, 0.03, 0.02); st_.rotation.z = rz; g.add(st_);
  }
  const leaf = box(0.1, 0.04, 0.02, std('#5fae5a'), 0.015); leaf.position.set(0.06, 0.1, 0.02); leaf.rotation.z = 0.4; g.add(leaf);
  g.scale.setScalar(sc); return g;
}
