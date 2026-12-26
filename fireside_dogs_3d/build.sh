#!/usr/bin/env bash
# 一键生成竖屏《下雪天，给馋嘴弟弟烤了一炉红薯》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码 -> 封面.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output; python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
for i in 0 1 2 3; do node render.js frames $i 999999 4 & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k -shortest output/fireside_dogs_3d.mp4
node render.js cover; node render.js coverv   # 封面 9:16 / 3:4
echo "done -> output/fireside_dogs_3d.mp4"
