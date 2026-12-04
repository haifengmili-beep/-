#!/usr/bin/env bash
# 《假如全世界的猫都想坐你腿上》 配乐 -> 逐帧渲染 (4 进程并行) -> 编码. KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py output/_audio.wav
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 344 & node render.js frames 344 688 & node render.js frames 688 1032 & node render.js frames 1032 1374 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/cats_on_lap_3d.mp4
echo "done -> output/cats_on_lap_3d.mp4"
