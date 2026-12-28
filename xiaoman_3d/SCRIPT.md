# 小满（竖屏剧情短片，有人物版）
1080×1920，30fps，114.6 秒，34 个镜头。由纯文字版《小满_修改版》改成：台词、字幕时间点不变，画面换成 3D 人物；原片音轨只有一条不变的低音嗡鸣，手机上听不见，换成了 `make_audio.py` 合成的原创配乐。人物、情节均为虚构。

- 场景：抢救室走廊 / 抢救室内 / 六十年前的集市 / 麦田（呼应“小满”节气）。布鞋从头到尾串线：攥着 → 贴门时夹着 → 放到床底下。
- 角色：`web/cast.js`；骨架 `web/human.js`；手臂 IK `web/cloth.js`；布景 `web/sets.js`；分镜表演 `web/scene.js`；字幕和切点 `timeline.json`。
- 重新生成：`npm install && ./build.sh` → `output/xiaoman.mp4` + `output/cover.jpg`（`KEEP_FRAMES=1` 续渲）。
- 预览：`COLS=6 ./sheet.sh output/_x.jpg 1.5 20 45`。
