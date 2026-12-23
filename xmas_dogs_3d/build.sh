#!/usr/bin/env bash
# 一键生成横屏 3D《全世界狗狗汪汪合唱圣诞歌》: 旋律时间轴 -> 合成歌声和伴奏 -> 逐帧渲染 (4 进程交错) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 song.py && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
for i in 0 1 2 3; do node render.js frames $i 999999 4 & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -crf 17 -maxrate 8800k -bufsize 17600k -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 256k -shortest output/xmas_dogs_3d.mp4
node render.js cover > /dev/null   # 封面 output/cover.jpg
echo "done -> output/xmas_dogs_3d.mp4"
