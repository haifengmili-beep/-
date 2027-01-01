#!/usr/bin/env bash
# 一键生成竖屏《狗狗的鼻子为什么总是湿的？》: script.json (字幕稿) -> timing.py -> timeline.json -> 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲 (删掉要重渲的 f_*.jpg 即可)
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 timing.py > /dev/null && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
for i in 0 1 2 3; do node render.js frames $i 999999 4 & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -maxrate 6500k -bufsize 13000k -pix_fmt yuv420p -movflags +faststart \
  -af volume=-1.5dB -c:a aac -b:a 192k -shortest output/dog_nose_3d.mp4
node render.js cover; for c in cover cover_b; do ffmpeg -y -v error -i output/$c.jpg -vf crop=1080:1440:0:240 -q:v 2 output/${c}_3x4.jpg; done   # 封面 9:16 / 3:4
echo "done -> output/dog_nose_3d.mp4"
