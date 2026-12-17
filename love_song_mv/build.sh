#!/usr/bin/env bash
# 一键生成 3D 韩中双语歌词 MV《내 사랑은 아직 끝나지 않았어》: 音轨 -> 逐帧渲染 (4 进程并行) -> 编码
# 用法: ./build.sh <歌曲录屏.mp4>   (若 output/_audio.wav 已存在可省略参数)
# 依赖: python3 (numpy, scipy), node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可续渲
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output
if [ $# -ge 1 ]; then python3 make_audio.py "$1"; fi
[ -f output/_audio.wav ] || { echo "need recording: ./build.sh <song.mp4>"; exit 1; }
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 1258 & node render.js frames 1258 2516 & node render.js frames 2516 3774 & node render.js frames 3774 5031 & wait
# 2-pass 定码率 ~3.8 Mbps: 168 秒成片 < 100MB (GitHub 单文件上限)
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -c:v libx264 -preset slow -b:v 3800k -pass 1 \
  -passlogfile output/_x264 -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slow -b:v 3800k -pass 2 -passlogfile output/_x264 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 160k -shortest output/love_song_mv.mp4
echo "done -> output/love_song_mv.mp4"
