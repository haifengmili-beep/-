#!/usr/bin/env bash
# 一键生成《当闺女带我出门时》: 配乐 -> 逐帧渲染 (4 进程并行, 1.5 倍超采样) -> 编码.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-}" = 1 ] || rm -rf output/frames
for k in 0 1 2 3; do node render.js frames $k 450 4 & done; wait
[ "$(ls output/frames | wc -l)" = 450 ]
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -vf "scale=1080:1920:in_range=full:out_range=tv:out_color_matrix=bt709" -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -af "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100" -c:v libx264 -preset medium -crf 19 -maxrate 14M -bufsize 20M -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k -shortest output/station_cats_3d.mp4
echo "done -> output/station_cats_3d.mp4"
