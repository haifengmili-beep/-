#!/usr/bin/env bash
# 一键生成 3D 催泪版《假如你能看到，爸爸为你放弃了什么？》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy pillow), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 369 & node render.js frames 369 738 & node render.js frames 738 1107 & node render.js frames 1107 1476 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dad_gave_up_3d.mp4
echo "done -> output/dad_gave_up_3d.mp4"
