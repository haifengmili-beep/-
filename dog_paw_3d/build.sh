#!/usr/bin/env bash
# 《为什么摸狗狗时，它总爱把爪子搭给你？》 配乐 -> 逐帧渲染 (4 进程并行) -> 编码. KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py output/_audio.wav
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 450 & node render.js frames 450 900 & node render.js frames 900 1350 & node render.js frames 1350 1800 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_paw.mp4
for f in 40 225 615 1290 1590; do cp output/frames/f_0$(printf %04d $f).jpg output/still_$f.jpg; done
echo "done -> output/dog_paw.mp4"
