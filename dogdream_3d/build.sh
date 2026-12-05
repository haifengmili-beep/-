#!/usr/bin/env bash
# 一键生成《狗狗睡着了为什么会抽抽？它梦到了什么？》3D 版: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
N=$(python3 -c "import json;print(round(30*sum(s[1] for s in json.load(open('timeline.json'))['scenes'])))")
Q=$(( (N + 3) / 4 ))
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
for k in 0 1 2 3; do node render.js frames $((k*Q)) $(((k+1)*Q)) & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_dream_3d.mp4
echo "done -> output/dog_dream_3d.mp4"
