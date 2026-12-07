#!/usr/bin/env bash
# 一键生成 3D 版《猫舔你，是在嫌你脏吗？》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 节奏同《狗狗舔脸》: 每段约 7 秒、1-3 个镜头、章节牌、无弹幕; 成片 1.25 倍速 (timeline.json 的 speed)
# 依赖: python3 (numpy pillow), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']/t.get('speed',1)))"); Q=$(( (N + 3) / 4 ))
for k in 0 1 2 3; do node render.js frames $((k * Q)) $(((k + 1) * Q)) & done; wait
SP=$(python3 -c "import json;print(json.load(open('timeline.json')).get('speed',1))")
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -af "atempo=$SP" -c:a aac -b:a 192k -shortest output/cat_lick_3d.mp4
echo "done -> output/cat_lick_3d.mp4"
