#!/usr/bin/env bash
# 一键生成《墨尔本打工猫 第一集：咖啡店上班第一天》3D 版: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
rm -rf output/frames
node render.js frames 0 720 & node render.js frames 720 1440 & node render.js frames 1440 2160 & node render.js frames 2160 2880 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/mango_ep1.mp4
echo "done -> output/mango_ep1.mp4"
