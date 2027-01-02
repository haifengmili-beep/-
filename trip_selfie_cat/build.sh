#!/usr/bin/env bash
# 一键出片 (4 核约 3 小时; 中断后再跑会接着渲)。依赖: pip install bpy scikit-image scipy numpy pillow
set -euo pipefail; mkdir -p "$(dirname "$0")/output"; cd "$(dirname "$0")"; ./render.sh; python3 make_audio.py
N=$(python3 -c "from film import *; print(round(CUT['END']*FPS))")
for i in 0 1 2 3; do python3 comp.py out/cat out/jpg $i:$N:4 & done; for j in $(jobs -p); do wait $j; done
ffmpeg -y -v error -framerate 24 -i out/jpg/%04d.jpg -i out/audio.wav -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart -shortest output/trip_selfie_cat.mp4
