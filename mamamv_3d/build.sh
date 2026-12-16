#!/usr/bin/env bash
# 一键生成《它把我当成妈妈》3D MV: 逐帧渲染 (4 进程并行) -> 编码.
#   bash build.sh /path/to/song.wav   配上原曲 (歌曲文件不放进仓库)
#   bash build.sh                     只出无声画面版 (可以在抖音里自己配这首歌)
# 依赖: node + playwright (自带 Chromium), ffmpeg.  KEEP_FRAMES=1 可接着上次中断的渲染继续
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(node -e "const t=require('./timeline.json');console.log(Math.round(t.fps*t.dur))"); Q=$(( (N + 3) / 4 ))
for k in 0 1 2 3; do node render.js frames $((k * Q)) $(((k + 1) * Q)) & done; wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart output/mama_mv_3d_silent.mp4
if [ -n "${1:-}" ]; then
  ffmpeg -y -v error -i output/mama_mv_3d_silent.mp4 -i "$1" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k \
    -af "afade=t=out:st=161.2:d=1.2" -shortest output/mama_mv_3d.mp4
  echo "done -> output/mama_mv_3d.mp4"
fi
echo "done -> output/mama_mv_3d_silent.mp4"
