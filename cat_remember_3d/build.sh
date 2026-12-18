#!/usr/bin/env bash
# 一键生成 3D 科普《猫真的比狗更难忘掉主人吗？》: 配乐 -> 逐帧渲染 (4 进程并行, 2 倍超采样) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 305 & node render.js frames 305 610 & node render.js frames 610 915 & node render.js frames 915 1218 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -crf 15 -tune animation -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/cat_remember_3d.mp4
echo "done -> output/cat_remember_3d.mp4"
