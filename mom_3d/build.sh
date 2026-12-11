#!/usr/bin/env bash
# 一键生成 3D 版《假如妈妈的时间可以倒流》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
# 角色定妆图: PAGE=sheet.html node render.js preview 0 1 1.2 2
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 329 & node render.js frames 329 658 & node render.js frames 658 986 & node render.js frames 986 1314 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/mom_time_3d.mp4
echo "done -> output/mom_time_3d.mp4"
