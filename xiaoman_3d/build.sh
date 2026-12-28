#!/usr/bin/env bash
# 一键: 4 进程并行渲染 -> 编码 (声音直接用原片音轨 output/_src.m4a) + 封面.  KEEP_FRAMES=1 续渲
#   第一次先取原片声音: ffmpeg -i 小满_修改版.mp4 -vn -c:a copy output/_src.m4a
set -euo pipefail
cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install; mkdir -p output
[ -f output/_src.m4a ] || ffmpeg -v error -i output/xiaoman.mp4 -vn -c:a copy output/_src.m4a
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=$(python3 -c "import json;t=json.load(open('timeline.json'));print(round(t['fps']*t['dur']))"); Q=$(((N + 23) / 24))
seq 0 23 | xargs -P 4 -I{} sh -c "node render.js frames \$(({} * $Q)) \$((({} + 1) * $Q)) > /dev/null"
[ "$(ls output/frames | wc -l)" = $N ]
node render.js cover
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_src.m4a -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${CRF:-20} -pix_fmt yuv420p -movflags +faststart -c:a copy output/xiaoman.mp4
echo "done -> output/xiaoman.mp4"
