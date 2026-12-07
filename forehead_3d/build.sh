#!/usr/bin/env bash
# 一键生成《猫用额头贴你，是什么意思？》3D 科普短片: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']))")
Q=$(( (N + 3) / 4 ))
node render.js frames 0 $Q & node render.js frames $Q $((2*Q)) & node render.js frames $((2*Q)) $((3*Q)) & node render.js frames $((3*Q)) $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/cat_forehead_3d.mp4
echo "done -> output/cat_forehead_3d.mp4"
