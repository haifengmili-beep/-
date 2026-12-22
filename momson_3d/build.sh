#!/usr/bin/env bash
# 一键生成《咋看咋稀罕》: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码.  KEEP_FRAMES=1 可续渲
#   ./build.sh          银虎斑版 za_kan_za_xihan.mp4
#   ./build.sh calico   三花版   za_kan_za_xihan_calico.mp4
set -euo pipefail
cd "$(dirname "$0")"
export COAT="${1:-}"; FR=output/frames/${COAT:-tabby}; OUT=output/za_kan_za_xihan${COAT:+_$COAT}.mp4
[ -d node_modules/three ] || npm install
mkdir -p output && python3 make_audio.py
[ "${KEEP_FRAMES:-}" = 1 ] || rm -rf "$FR"
for s in 0 113 226 339; do node render.js frames $s $((s + 113)) & done; wait
[ "$(ls "$FR" | wc -l)" = 450 ]
ffmpeg -y -v error -framerate 30 -i "$FR"/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 25 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k -shortest "$OUT"
echo "done -> $OUT"
