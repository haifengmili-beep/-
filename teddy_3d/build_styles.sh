#!/usr/bin/env bash
# 一键生成《泰迪卷毛 5 种造型》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py styles
export PAGE=styles; rm -rf output/styles_frames
node render.js frames 0 123 & node render.js frames 123 246 & node render.js frames 246 369 & node render.js frames 369 492 & wait
ffmpeg -y -v error -framerate 30 -i output/styles_frames/f_%05d.jpg -i output/_audio_styles.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/teddy_curl_styles.mp4
echo "done -> output/teddy_curl_styles.mp4"
