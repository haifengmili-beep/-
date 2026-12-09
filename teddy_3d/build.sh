#!/usr/bin/env bash
# 一键生成泰迪狗 3D 角色展示: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
rm -rf output/frames
node render.js frames 0 75 & node render.js frames 75 150 & node render.js frames 150 225 & node render.js frames 225 300 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/teddy_3d.mp4
echo "done -> output/teddy_3d.mp4"
