#!/usr/bin/env bash
# 一键生成 3D 剧情短片《她也是妈妈的孩子》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=2835   # 94.5s x 30fps
node render.js frames 0 710 & node render.js frames 710 1420 & node render.js frames 1420 2130 & node render.js frames 2130 $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/birth_mom_tears_3d.mp4
echo "done -> output/birth_mom_tears_3d.mp4"
