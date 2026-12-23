// 角色造型 (正常比例, 圆脸大眼的卡通人)
export const CAST = {
  // 83 岁的妈妈: 银发圆髻 + 小白花, 圆脸红扑扑, 杏橘针织马甲 + 碎花衬衫 + 雾蓝裤子
  old: { cute: true, scale: 0.96, head: 1.2, leg: 0.8, hem: 1.12, wide: true, female: true, hairStyle: 'granny', hair: '#e9e5e4', gray: 0.9, iris: '#6b4327', skin: '#fad9c4', lips: '#e58a88', old: 1, topKind: 'knit', top: '#f6b88a', inner: '#fffaf0', print: ['#fff6ea', '#ef8f9f', '#8fb4e3', 2], tie: '#ef8f7f', pants: '#8ba6c9', shoes: '#e58f8a', slippers: true, seed: 5 },
  // 五十出头的女儿: 及肩直发, 薄荷绿上衣 + 奶油色围裙
  dau: { cute: true, scale: 1.04, head: 1.12, leg: 0.88, female: true, hairStyle: 'shoulder', hair: '#5a3a2c', iris: '#6b4327', skin: '#fbdcc8', topKind: 'print', top: '#7cc0b0', print: ['#7fc4b5', '#8fd0c2', '#8fd0c2', 2], apron: '#fff2d6', pants: '#4f5f86', shoes: '#f3efe8', slippers: true, seed: 9 },
  // 年轻时的妈妈: 同一双眼睛, 黑发低盘, 同样的碎花布
  ymom: { cute: true, scale: 1.02, head: 1.12, leg: 0.88, female: true, hairStyle: 'lowbun', tie: '#ef8f7f', hair: '#33211c', iris: '#6b4327', skin: '#fbdcc8', topKind: 'print', top: '#fff6ea', print: ['#fff1e0', '#ef8f9f', '#8fb4e3', 2], pants: '#5d7196', shoes: '#c9776a', slippers: true, seed: 6 },
  // 小时候的女儿
  kid: { cute: true, scale: 0.68, head: 1.5, leg: 0.72, female: true, hairStyle: 'pigtails', tie: '#ff7a7a', hair: '#4a2e24', iris: '#6b4327', skin: '#fddfcc', topKind: 'tee', top: '#ffd25e', pants: '#7fb2e0', shoes: '#ef8f7f', seed: 3 },
};
