#!/usr/bin/env bash
# 三套造型 (女主人 + 配套小猫 + 配套小狗) 展示 + 投票页: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py 13.0
rm -rf output/frames
node render.js frames 0 98 & node render.js frames 98 195 & node render.js frames 195 293 & node render.js frames 293 390 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/owner_pets_looks.mp4
cp output/frames/f_00380.jpg output/looks_grid.jpg
for f in 48 144 240; do cp output/frames/f_00$(printf %03d $f).jpg output/look_$f.jpg; done
echo "done -> output/owner_pets_looks.mp4"
