#!/usr/bin/env bash
# 一键生成 3D 版《假如你家猫每分钟可爱一倍》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy pillow), node + playwright (自带 Chromium), ffmpeg
# KEEP_FRAMES=1 可以从中断处继续渲染
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(node -e "const t=require('./timeline.json');console.log(Math.round(t.fps*t.dur))")
Q=$(( (N + 3) / 4 ))
for k in 0 1 2 3; do node render.js frames $((k*Q)) $(((k+1)*Q)) & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/cat_cuteness_3d.mp4
echo "done -> output/cat_cuteness_3d.mp4"
