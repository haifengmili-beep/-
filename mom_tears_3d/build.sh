#!/usr/bin/env bash
# 一键生成 3D 剧情短片《妈妈藏起的眼泪》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=2595   # 86.5s x 30fps
node render.js frames 0 650 & node render.js frames 650 1300 & node render.js frames 1300 1950 & node render.js frames 1950 $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/mom_hidden_tears_3d.mp4
echo "done -> output/mom_hidden_tears_3d.mp4"
