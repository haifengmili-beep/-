#!/usr/bin/env bash
# 一键生成横屏 3D《小狗的圣诞愿望清单》: 台词时间轴 -> 合成小狗语、配乐和音效 -> 逐帧渲染 (4 进程交错) -> 编码
# 依赖: python3 (numpy, pypinyin), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 script.py && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
for i in 0 1 2 3; do node render.js frames $i 999999 4 & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -crf 17 -maxrate 8800k -bufsize 17600k -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 256k -shortest output/wish_dogs_3d.mp4
node render.js cover & node render.js coverv & wait   # 封面 16:9 和 3:4
echo "done -> output/wish_dogs_3d.mp4"
