# 你不回消息那天，妈妈有多煎熬（毛绒芒果版）
和 `mom_waiting_cat/` 同一个故事、字幕和配乐，用户嫌写实猫不好看，换成毛绒芒果。
- `web/scene.js`：角色（芒果妈妈 / 上班芒果 / 奶芒果）、道具、灯光、每个镜头的动作；`cast.js plushcat.js pup.js furlib.js` 来自 `mango_ep10`
- `bg.py`：全景照片（Poly Haven CC0）虚化成背景；`comp.py`：聊天气泡和字幕；`make_audio.py`：配乐；`cover.py`：封面
- 出片：`./build.sh`（约半小时），只改字幕或音乐用 `SKIP=1 ./build.sh`；时间线在 `film.py` 和 `scene.js` 各一份，要一起改
