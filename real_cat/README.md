# 写实猫（真猫比例）

用 Blender Cycles 渲染：真实家猫的身体比例、约百万根毛、虎斑花纹、胡须、湿润的眼睛，明亮的家里做背景。
是电脑做出来的写实猫，不是实拍，也不是 AI 生成的照片。

- 依赖：Python 3.13，`pip install bpy scikit-image scipy numpy`
- 出图：`python cat.py output/full.png full 1080 36 1`（全身）、`python cat.py output/face.png face 1080 36 1`（近景）
- 参数依次是：输出文件、`full`/`face`、宽度、采样、毛量倍数；小样用 `432 12 .5`，约 1 分钟一张
- 毛色在 `WHITE / BASE / DARK / WARM`，花纹在 `headpat()` 和 `body()`，头的朝向用环境变量 `HY`
- `tex/` 的环境光和木地板贴图来自 three.js 官方示例（r165）

## 真实房间里走动（`./build.sh`）
- 房间是实拍：Poly Haven 的客厅全景 `lebombo`（CC0，可商用）。摄影机放在全景拍摄点，所以可以转动、变焦，但不能移动位置。
- 猫是电脑做的：`walk.py` 渲猫和地上的影子（光也来自这张全景），`comp.py` 合进房间，`path.py` 管路线、步伐、看镜头的时间和机位。
- 落脚点钉在地板上，不打滑；想换路线改 `B0/B1/B2`，要避开墙。
