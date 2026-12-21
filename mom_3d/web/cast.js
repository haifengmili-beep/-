// 角色造型表 (正常比例的人, 不是方块)
export const CAST = {
  // 主角: 15 岁的少年, 蓝白校服运动服
  boy: { scale: 1.0, head: 1.04, hairStyle: 'boy', hair: '#2a1d19', iris: '#5a3a24', topKind: 'track', top: '#2f5fb8', accent: '#ffffff', pants: '#2f5fb8', stripe: '#ffffff', shoes: '#f4f4f4', seed: 2 },
  // 妈妈: 四十多岁, 低盘发 + 鬓角几根白发, 珊瑚色开衫 + 围裙, 拖鞋
  mom: { scale: 0.96, female: true, hairStyle: 'soft', hair: '#4a2f24', gray: 0.15, iris: '#5e3b26', topKind: 'cardigan', top: '#e58f74', inner: '#fbf1e2',
         pants: '#56607a', apron: '#f4c9a0', shoes: '#f0a9b8', slippers: true, tie: '#c95a6a', seed: 5 },
  // 年轻时的妈妈 (旧照片): 黑色长发, 浅黄毛衣
  ymom: { scale: 0.96, female: true, hairStyle: 'long', hair: '#1f1512', iris: '#5e3b26', topKind: 'cardigan', top: '#f2cf7a', inner: '#ffffff', pants: '#6c7aa0', shoes: '#f4f4f4', seed: 6 },
  // 快递员
  courier: { scale: 1.02, hairStyle: 'capped', topKind: 'vest', top: '#2e7d5b', accent: '#ffd34d', inner: '#e6e6e6', pants: '#3b3f48', cap: '#2e7d5b', shoes: '#3a3a3a', seed: 11 },
  // 同学 (女生, 高马尾, 同款校服)
  classmate: { scale: 0.95, female: true, head: 1.04, hairStyle: 'pony', hair: '#2a1a16', topKind: 'track', top: '#2f5fb8', accent: '#ffffff', pants: '#2f5fb8', stripe: '#ffffff', tie: '#ff6f91', seed: 13 },
  // 老师 (戴眼镜, 衬衫)
  teacher: { scale: 1.02, hairStyle: 'dad', hair: '#2a2220', glasses: true, topKind: 'shirt', top: '#9fb6d8', accent: '#ffffff', pants: '#3a3a44', shoes: '#3a2a22', seed: 17 },
  // 爸爸 (陪玩的大人)
  dad: { scale: 1.04, hairStyle: 'dad', hair: '#241a17', topKind: 'polo', top: '#6aa58a', accent: '#ffffff', pants: '#5a5550', shoes: '#ffffff', seed: 19 },
  // 长大后的他 (大学宿舍): 灰色卫衣
  oldboy: { scale: 1.03, hairStyle: 'short', hair: '#2a1d19', iris: '#5a3a24', topKind: 'hoodie', top: '#8a93a6', accent: '#7a8296', pants: '#3a4256', shoes: '#f4f4f4', seed: 2 },
  // 窗边的成年人 (镜头10)
  adult: { scale: 0.97, female: true, hairStyle: 'bob', hair: '#2b201c', topKind: 'cardigan', top: '#8c9bc0', inner: '#eef0f6', pants: '#4a4e60', shoes: '#ddd', seed: 23 },
};
