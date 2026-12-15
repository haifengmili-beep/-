#!/usr/bin/env bash
# 一键生成 3D 横屏版《狗狗为什么爱叼你的鞋和袜子》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 同时出竖屏版 (1080×1920, 黑底 + 大标题 + 横屏画面放中间 + 下方字幕).
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames output/frames_v
node render.js frames 0 1275 & node render.js frames 1275 2550 & node render.js frames 2550 3825 & node render.js frames 3825 5100 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_socks_3d.mp4
ffmpeg -y -v error -framerate 30 -i output/frames_v/f_%05d_v.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/dog_socks_3d_vertical.mp4
echo "done -> output/dog_socks_3d.mp4 + output/dog_socks_3d_vertical.mp4"
