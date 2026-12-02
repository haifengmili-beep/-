#!/usr/bin/env bash
# 《你家的狗狗被打了，会记仇吗？》 配乐 -> 逐帧渲染 (4 进程并行) -> 编码. KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py output/_audio.wav
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 435 & node render.js frames 435 870 & node render.js frames 870 1305 & node render.js frames 1305 1740 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_grudge.mp4
for f in 90 315 630 1260 1545; do cp output/frames/f_0$(printf %04d $f).jpg output/still_$f.jpg; done
echo "done -> output/dog_grudge.mp4"
