#!/usr/bin/env bash
# 一键生成 3D 剧情短片《85岁的她，抱着58岁的儿子，哄他睡了最后一觉》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 画面: 2 倍超采样渲染 (scene.js 的 SS), 轻颗粒; 编码 x264 slower + tune animation, 默认 CRF 20
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=3180   # 106s x 30fps
Q=$((N / 4))
node render.js frames 0 $Q & node render.js frames $Q $((2 * Q)) & node render.js frames $((2 * Q)) $((3 * Q)) & node render.js frames $((3 * Q)) $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slower -tune animation -crf ${CRF:-20} -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/mother_son_lullaby_3d.mp4
echo "done -> output/mother_son_lullaby_3d.mp4"
