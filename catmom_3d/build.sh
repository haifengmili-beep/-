#!/usr/bin/env bash
# 一键生成 3D 版《假如猫把你当成了妈咪，会发生什么？》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy pillow), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可接着上次中断的渲染继续
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 348 & node render.js frames 348 696 & node render.js frames 696 1044 & node render.js frames 1044 1392 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/cat_mom_3d.mp4
echo "done -> output/cat_mom_3d.mp4"
