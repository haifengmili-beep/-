#!/usr/bin/env bash
# 新女主人 + 狗狗 角色展示短片: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
rm -rf output/frames
node render.js frames 0 68 & node render.js frames 68 135 & node render.js frames 135 203 & node render.js frames 203 270 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/owner_dog_showcase.mp4
echo "done -> output/owner_dog_showcase.mp4"
