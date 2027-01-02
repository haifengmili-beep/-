#!/usr/bin/env bash
# 一键出片 (4 核约 4 小时; 中断后再跑会接着渲)。只改字幕/背景/配乐: SKIP=1 ./build.sh
# 依赖: pip install bpy scikit-image scipy numpy pillow opencv-python-headless
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out output
[ "${SKIP:-}" ] || ./render.sh
python3 make_audio.py; N=$(python3 -c "from film import *; print(round(TOTAL*FPS))"); rm -rf out/jpg
for i in 0 1 2 3; do python3 comp.py out/cat out/jpg $((i*N/4)):$(((i+1)*N/4)):1 & done; wait
ffmpeg -y -v error -framerate 24 -i out/jpg/%04d.jpg -i out/audio.wav -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart -shortest output/mom_waiting.mp4
