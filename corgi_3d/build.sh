#!/usr/bin/env bash
# 一键生成 3D 科普长版《柯基的腿为什么这么短？》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 675 & node render.js frames 675 1350 & node render.js frames 1350 2025 & node render.js frames 2025 2697 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/corgi_science_3d.mp4
echo "done -> output/corgi_science_3d.mp4"
