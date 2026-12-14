#!/usr/bin/env bash
# 一键生成横屏 3D 版《你出门时狗狗在想什么》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码 + 封面
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 1350 & node render.js frames 1350 2700 & node render.js frames 2700 4050 & node render.js frames 4050 5400 & wait
node render.js cover 177
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_home_3d.mp4
echo "done -> output/dog_home_3d.mp4"
