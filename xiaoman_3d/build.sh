#!/usr/bin/env bash
# 一键: 配乐 (make_audio.py) -> 4 进程并行渲染 -> 编码 + 封面.  KEEP_FRAMES=1 续渲
set -euo pipefail
cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install; mkdir -p output
python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']))"); Q=$(((N + 23) / 24))
seq 0 23 | xargs -P 4 -I{} sh -c "node render.js frames \$(({} * $Q)) \$((({} + 1) * $Q)) > /dev/null"
[ "$(ls output/frames | wc -l)" = $N ]
node render.js cover; ffmpeg -y -v error -i output/cover.jpg -vf crop=1080:1440:0:240 -q:v 2 output/cover_3x4.jpg
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${CRF:-20} -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k output/xiaoman.mp4
echo "done -> output/xiaoman.mp4"
