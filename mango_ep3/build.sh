#!/usr/bin/env bash
# 一键生成《墨尔本打工猫 第二集：周日早班》3D 版: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 画面按 2160x3840 渲染再缩到 1080x1920 (超采样, 边缘更锐); 4 核上约 1 小时
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-}" = 1 ] || rm -rf output/frames
# 只改了前面的镜头时: KEEP_FRAMES=1 END=2760 ./build.sh  (END 之后沿用已有的帧)
END=${END:-3000}; Q=$((END / 4))
node render.js frames 0 $Q & node render.js frames $Q $((Q * 2)) & node render.js frames $((Q * 2)) $((Q * 3)) & node render.js frames $((Q * 3)) "$END" & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 17 -maxrate 24M -bufsize 48M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=1080:1920:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709" -movflags +faststart \
  -af "acompressor=threshold=-24dB:ratio=3:attack=8:release=180:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9" -ar 44100 -c:a aac -b:a 192k -shortest output/mango_ep2.mp4
node render.js cover && ffmpeg -y -v error -i output/_cover.jpg -vf scale=1080:1920:flags=lanczos -q:v 2 output/cover_9x16.jpg && ffmpeg -y -v error -i output/_cover.jpg -vf scale=1080:1920:flags=lanczos,crop=1080:1440:0:200 -q:v 2 output/cover_3x4.jpg
# 聊天里发送用的小文件 (约 30MB)
ffmpeg -y -v error -i output/mango_ep2.mp4 -c:v libx264 -preset faster -crf 24 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart -c:a copy output/_mango_ep2_small.mp4
echo "done -> output/mango_ep2.mp4"
