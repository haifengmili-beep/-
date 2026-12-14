#!/usr/bin/env bash
# 一键生成《时差》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
rm -rf output/frames
node render.js frames 0 525 & node render.js frames 525 1050 & node render.js frames 1050 1575 & node render.js frames 1575 2100 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -crf 25 -tune grain -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 160k -shortest output/shicha_3d.mp4
echo "done -> output/shicha_3d.mp4"
