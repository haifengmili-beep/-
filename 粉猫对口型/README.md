# 🎤 粉猫对口型

粉色虎斑猫女儿（形象见 `角色形象/妈妈和女儿.png`）对口型唱歌，每首一个文件夹。

| 编号 | 歌 | 段落 | 成片 |
|---|---|---|---|
| 01 | 回家（顺子） | 加长版，53.6 秒：副歌前三句 + 副歌，花环造型，女儿和妈妈流泪 | `01_回家/output/pink_cat_huijia_v2.mp4`，封面在 `output/v2/` |
| 01 旧版 | 回家（顺子） | 只有副歌，30 秒，草帽造型 | `01_回家/output/pink_cat_huijia.mp4` |

- 演出服：奶白三层亮片纱裙、泡泡袖、粉缎带蝴蝶结、珍珠项链、玫瑰花环（`DECO=flowers`，可换 `hat` / `bow` / `tiara`）、玫瑰金话筒
- 场景：马卡龙色车站，两个机位
- 代码在 `猫翻拍/毛发引擎/`：`singer.py` 猫和衣服、口腔；`sing.py` 口型时间线、动作、镜头、车站；`sing_comp.py` 歌词和花瓣；`./sing.sh` 一键出片
- 眼泪：`tears.py`（眼眶泪光、泪珠、泪痕，还有捧咖啡杯的三花妈妈），掉泪时间在 `sing.py` 的 `DROP` / `MDROP`
- 渲染约 3～4 小时，中断后重跑 `./sing.sh` 会接着渲
- 换歌：截出音频，看人声频谱逐字标 `sing.py` 里的 `KEY`（口型）和 `sing_comp.py` 里的 `LY`（歌词变色）；录屏里的歌词变色比人声慢约 0.3 秒，以人声为准

封面: `猫翻拍/毛发引擎/sing_cover.py` 先 `RW=1080 RH=1920 SPP=12 python sing_cover.py pose out/cover`, 再 `python sing_cover.py comp out/cover <输出目录>`。

母女同框封面: `sing_cover2.py`, 依次 `girl` / `mom` / `comp` (清晰度参数同上, 用法见文件开头)。
