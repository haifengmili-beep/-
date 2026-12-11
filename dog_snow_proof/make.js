// 生成提交给抖音的说明材料 (3 张图)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const IMG = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'stills_grid.jpg')).toString('base64');
const css = `body{margin:0;width:1080px;font-family:"WenQuanYi Zen Hei",sans-serif;background:#fff6f9;color:#3a2438}
.wrap{padding:56px 60px} h1{font-size:54px;margin:0 0 10px;color:#c23f74} .sub{font-size:28px;color:#8a6a80;margin-bottom:36px}
h2{font-size:36px;margin:38px 0 14px;color:#3f7fd6} p,li{font-size:30px;line-height:1.6} ul{padding-left:36px;margin:0}
.box{background:#fff;border-radius:28px;padding:30px 36px;box-shadow:0 6px 20px rgba(80,40,70,.12);margin-bottom:26px}
table{border-collapse:collapse;width:100%;font-size:28px} td{padding:12px 10px;border-bottom:1px solid #f0dbe5;vertical-align:top} td:first-child{white-space:nowrap;color:#8a6a80;width:250px}
.note{font-size:26px;color:#8a6a80} img{width:100%;border-radius:20px;display:block}`;
const pages = {
'1_制作说明': `<h1>视频制作说明</h1><div class="sub">《你家狗狗怕雪吗？》 · 2026-12-11 18:20 发布</div>
<div class="box"><h2 style="margin-top:0">视频性质</h2><ul>
<li><b>3D 动画科普</b>，不是实拍：狗狗、主人、小屋、雪景都是用电脑程序（three.js 3D 引擎）搭建的卡通方块角色，逐帧渲染而成。</li>
<li>剧情（第一次见雪 → 愣住 → 试探 → 玩耍 → 发抖 → 穿衣服）是为讲解知识<b>编排的虚构演绎</b>，不是某只真实狗狗的经历。</li>
<li>制作中使用了 AI 工具辅助编写脚本和程序。配乐由程序合成，无真人配音。</li>
<li>画面里的“勇气值、暖和值、安全感”百分比只是动画表现手法，<b>不是测量数据</b>。</li></ul></div>
<div class="box"><h2 style="margin-top:0">制作记录（北京时间）</h2><table>
<tr><td>12-11 17:10</td><td>建立 3D 动画工程：分镜脚本、角色、场景、配乐程序</td></tr>
<tr><td>12-11 17:22</td><td>修正“发抖”镜头里角色身体变形的问题</td></tr>
<tr><td>12-11 17:32</td><td>渲染完成，导出成片（51 秒，1080×1920）</td></tr>
<tr><td>12-11 18:20</td><td>发布到抖音</td></tr></table>
<p class="note">以上时间来自制作工程的版本记录，可提供工程文件、分镜脚本和渲染原始画面。</p></div>
<div class="box"><h2 style="margin-top:0">后续改进</h2><p>会补充“虚构演绎 / AI 生成”作品声明；之后的视频会在画面中加“动画演绎，仅供科普参考”的提示。</p></div>`,
'2_信息来源': `<h1>科普内容信息来源</h1><div class="sub">视频中每个知识点与参考资料</div>
<div class="box"><table>
<tr><td>多数狗第一次见雪会好奇</td><td>常见养犬经验；陌生环境（颜色、脚感、声音变化）会让部分狗先犹豫观察</td></tr>
<tr><td>积雪会吸收声音</td><td>新雪蓬松多孔，能吸收声波，下雪后环境更安静（常见物理/气象科普）</td></tr>
<tr><td>脚趾缝会结小冰球</td><td>美国养犬俱乐部（AKC）、美国防止虐待动物协会（ASPCA）冬季护理建议</td></tr>
<tr><td>融雪剂刺激脚垫，回家要擦干洗净</td><td>ASPCA、美国兽医协会（AVMA）寒冷天气宠物安全建议</td></tr>
<tr><td>短毛、小型、幼犬和老年犬更怕冷</td><td>AVMA、AKC 冬季护理建议</td></tr>
<tr><td>发抖、抬脚、走得慢是冷的信号</td><td>AVMA 寒冷天气宠物安全建议（失温、冻伤提醒）</td></tr>
<tr><td>怕冷的狗可穿衣服、鞋套</td><td>ASPCA、AKC 冬季护理建议</td></tr>
<tr><td>哈士奇、萨摩耶等厚毛犬多半爱雪</td><td>犬种常识：双层厚毛的北方犬种耐寒</td></tr></table></div>
<div class="box"><p class="note">视频中的数值（勇气值、暖和值、安全感）为表现手法，非测量数据。如果狗狗持续发抖、没精神，应尽快回到温暖处并咨询兽医。</p></div>`,
'3_原始素材': `<h1>原始素材：3D 渲染画面</h1><div class="sub">工程直接渲染的无字幕原始画面，可见全部为 3D 动画角色和场景</div>
<img src="${IMG}"><p class="note" style="margin-top:20px">从左到右、从上到下：开场客厅 · 门口愣住 · 闻雪 · 院子玩耍 · 发抖抬脚 · 穿毛衣小靴子</p>`,
};
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 1 });
  for (const [name, body] of Object.entries(pages)) {
    await pg.setContent(`<html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="wrap">${body}</div></body></html>`, { waitUntil: 'load' });
    await pg.evaluate(() => Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => i.onload = r))));
    await pg.screenshot({ path: path.join(__dirname, name + '.png'), fullPage: true }); console.log(name);
  }
  await b.close();
})();
