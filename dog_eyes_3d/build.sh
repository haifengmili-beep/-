#!/usr/bin/env bash
# 一键生成《狗狗看你的眼神，暴露了它的内心》3D 版: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码. 分镜见 SCRIPT.md
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 537 & node render.js frames 537 1074 & node render.js frames 1074 1611 & node render.js frames 1611 2148 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_eyes_3d.mp4
echo "done -> output/dog_eyes_3d.mp4"
