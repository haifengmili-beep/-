# 🎤 粉猫对口型

粉色虎斑猫女儿（形象见 `角色形象/妈妈和女儿.png`）对口型唱歌，每首一个文件夹。

| 编号 | 歌 | 段落 | 成片 |
|---|---|---|---|
| 01 | 回家（顺子） | 副歌，30 秒 | `01_回家/output/pink_cat_huijia.mp4` |

- 演出服：奶白三层亮片纱裙、泡泡袖、粉缎带蝴蝶结、珍珠项链、草帽（粉丝带 + 小花）、玫瑰金话筒
- 场景：马卡龙色车站，两个机位
- 代码在 `猫翻拍/毛发引擎/`：`singer.py` 猫和衣服、口腔；`sing.py` 口型时间线、动作、镜头、车站；`sing_comp.py` 歌词和花瓣；`./sing.sh` 一键出片
- 换歌：截出音频，看人声频谱逐字标 `sing.py` 里的 `KEY`（口型）和 `sing_comp.py` 里的 `LY`（歌词变色）；录屏里的歌词变色比人声慢约 0.3 秒，以人声为准

封面: `猫翻拍/毛发引擎/sing_cover.py` 先 `RW=1080 RH=1920 SPP=12 python sing_cover.py pose out/cover`, 再 `python sing_cover.py comp out/cover <输出目录>`。
