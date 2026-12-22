// 角色造型 (正常比例的人)
export const CAST = {
  // 78 岁的妈妈: 银白短发, 很瘦, 条纹病号服
  old: { scale: 0.9, female: true, hairStyle: 'neat', hair: '#dedad7', gray: 0.9, iris: '#5a4030', skin: '#ecccb4', lips: '#c98f88', old: 1, thin: 0.74, topKind: 'shirt', top: '#f3f6fb', accent: '#dfe7f4', stripes: '#9db7dd', pants: '#c3d2ea', shoes: '#e8c8c0', slippers: true, seed: 5 },
  // 五十多岁的女儿: 中长发夹白丝, 灰绿开衫 (累)
  dau: { scale: 0.97, female: true, hairStyle: 'neat', tie: '#8a5a4a', hair: '#3d2a23', gray: 0.2, iris: '#5a4030', skin: '#f0cdb6', topKind: 'cardigan', top: '#86b3a8', inner: '#f3e9da', pants: '#4a5068', shoes: '#e9e4de', seed: 9 },
  // 护士
  nurse: { scale: 0.97, female: true, hairStyle: 'pony', hair: '#2a1c18', iris: '#5a4030', topKind: 'shirt', top: '#f7c9d2', accent: '#ffffff', pants: '#f3f3f6', shoes: '#ffffff', tie: '#ffffff', seed: 21 },
  // 年轻时的妈妈: 黑色长发, 暖红毛衣
  ymom: { scale: 0.95, female: true, hairStyle: 'neat', tie: '#e8b04a', hair: '#2a1b17', iris: '#5a4030', topKind: 'cardigan', top: '#d9776a', inner: '#fbf0dd', pants: '#4b4a5e', shoes: '#c98a7a', slippers: true, seed: 6 },
  // 小时候的女儿
  kid: { scale: 0.62, head: 1.42, female: true, hairStyle: 'bob', hair: '#2a1a15', iris: '#5a4030', topKind: 'tee', top: '#ffe08a', pants: '#8fc3e8', shoes: '#f4d2bd', seed: 3 },
};
