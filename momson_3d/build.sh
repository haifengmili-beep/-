#!/usr/bin/env bash
# 一键生成《咋看咋稀罕》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-}" = 1 ] || rm -rf output/frames
for s in 0 113 226 339; do node render.js frames $s $((s + 113)) & done; wait
[ "$(ls output/frames | wc -l)" = 450 ]
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 25 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k -shortest output/za_kan_za_xihan.mp4
echo "done -> output/za_kan_za_xihan.mp4"
