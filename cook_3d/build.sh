#!/usr/bin/env bash
# 一键: 配乐 -> 4 进程并行渲染 -> 编码 + 封面.  KEEP_FRAMES=1 续渲
set -euo pipefail
cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install
mkdir -p output; python3 make_audio.py & A=$!
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']))"); Q=$(((N + 23) / 24)); export PAGE="index.html?ss=${SS:-1}"
wait $A
seq 0 23 | xargs -P 4 -I{} sh -c "node render.js frames \$(({} * $Q)) \$((({} + 1) * $Q)) > /dev/null"
[ "$(ls output/frames | wc -l)" = $N ]
node render.js cover
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav -c:v libx264 -preset slow -crf ${CRF:-23} -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k -shortest output/mom_cooking_83.mp4
echo "done -> output/mom_cooking_83.mp4"
