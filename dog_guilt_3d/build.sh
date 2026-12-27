#!/usr/bin/env bash
# 一键生成 3D 横屏《狗狗的“愧疚脸”是真的知错吗》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 流程: script.json (字幕稿) -> timing.py -> timeline.json -> 画面 + 配乐
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 timing.py > /dev/null && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']))")
for i in 0 1 2 3; do node render.js frames $i 999999 4 & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 21 -maxrate 4200k -bufsize 8400k -pix_fmt yuv420p -movflags +faststart \
  -af volume=-1.5dB -c:a aac -b:a 192k -shortest output/dog_guilt_3d.mp4
node render.js cover; node render.js coverv   # 封面 16:9 / 3:4
echo "done -> output/dog_guilt_3d.mp4"
