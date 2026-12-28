// 角色造型 (正常比例, 圆脸大眼的卡通人)
const C = { cute: true };
export const CAST = {
  // 妈妈 89 岁: 雪白短发, 蓝白条病号服, 鼻氧管
  mom: { ...C, scale: 0.95, head: 1.2, leg: 0.8, female: true, hairStyle: 'grannyshort', hair: '#efebe9', gray: 0.9, iris: '#6b4327', skin: '#f8d8c5', lips: '#dd9a94', old: 1, topKind: 'shirt', top: '#eaf1f9', tearRun: 0.046, stripes: '#a8c2e0', accent: '#dce8f4', pants: '#cfdcec', shoes: '#f4f4f4', seed: 5 },
  // 他 (小名小满) 66 岁: 白头发, 藏青开衫 + 米色衬衣
  man: { ...C, scale: 1.08, head: 1.13, leg: 0.88, female: false, hairStyle: 'guy', hair: '#e6e2df', gray: 0.9, iris: '#5c3b26', skin: '#f0cdb4', lips: '#cf9284', old: 1, topKind: 'cardigan', top: '#4a6084', inner: '#f0e4cf', pants: '#5a5560', shoes: '#4a3a34', seed: 21 },
  nurse: { ...C, scale: 1.02, head: 1.1, leg: 0.92, female: true, hairStyle: 'lowbun', tie: '#6fa9d8', hair: '#3a2620', iris: '#5c3b26', skin: '#fbdcc8', topKind: 'shirt', top: '#8ec6dc', accent: '#ffffff', pants: '#8ec6dc', shoes: '#ffffff', seed: 9 },
  doc: { ...C, scale: 1.12, head: 1.08, leg: 0.95, female: false, hairStyle: 'guy', hair: '#2c211f', iris: '#54351f', skin: '#f5d2ba', lips: '#d98f84', topKind: 'cardigan', top: '#fbfcfd', inner: '#8ec6dc', skirt: '#fbfcfd', tights: true, pants: '#5d7196', shoes: '#ffffff', seed: 14 },
  // 六十年前: 年轻的妈妈 (同一双眼睛) + 六岁的小满
  ymom: { ...C, scale: 1.02, head: 1.12, leg: 0.88, female: true, hairStyle: 'lowbun', tie: '#d9534f', hair: '#33211c', iris: '#6b4327', skin: '#fbdac4', topKind: 'print', top: '#fff6ea', print: ['#f6e3cc', '#d9606a', '#6f95cc', 2], pants: '#46587a', shoes: '#3a2c2a', seed: 6 },
  kid: { ...C, scale: 0.68, head: 1.48, leg: 0.72, female: false, hairStyle: 'guy', hair: '#2f201b', iris: '#5c3b26', skin: '#fbd9c2', topKind: 'tee', top: '#e0664c', pants: '#4f6a94', shoes: '#4a3a34', seed: 3 },
  // 集上的路人
  p1: { ...C, scale: 1.1, head: 1.08, leg: 0.9, hairStyle: 'guy', hair: '#2c211f', skin: '#edc6a8', topKind: 'shirt', top: '#5a7398', accent: '#5a7398', pants: '#454c5e', shoes: '#33292a', seed: 31 },
  p2: { ...C, scale: 1.0, head: 1.12, leg: 0.85, female: true, hairStyle: 'lowbun', hair: '#35241f', skin: '#f6d2ba', topKind: 'print', print: ['#8fb59c', '#f6e6c4', '#d98a6a', 2], pants: '#5b4a56', shoes: '#33292a', seed: 32 },
  p3: { ...C, scale: 1.06, head: 1.1, leg: 0.88, hairStyle: 'guy', hair: '#cfcac7', gray: 0.9, old: 1, skin: '#ecc4a6', topKind: 'cardigan', top: '#7a6a58', inner: '#efe2c8', pants: '#4d4744', shoes: '#33292a', seed: 33 },
  p4: { ...C, scale: 1.02, head: 1.12, leg: 0.88, female: true, hairStyle: 'shoulder', hair: '#30201c', skin: '#f8d6be', topKind: 'shirt', top: '#b5525a', accent: '#c96a6a', pants: '#46587a', shoes: '#33292a', seed: 34 },
};
