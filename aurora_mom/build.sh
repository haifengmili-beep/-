#!/usr/bin/env bash
# 《带妈妈看极光》一键出片 (中断后再跑会接着渲)。依赖: pip install bpy scikit-image scipy numpy pillow opencv-python-headless
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out output
python3 film.py out/cat 720 12 .4 all
for r in 0:90:1 90:180:1 180:270:1 270:360:1; do OPENBLAS_NUM_THREADS=1 python3 comp.py out/cat out/jpg 1080 $r & done; wait
python3 make_audio.py out/a.wav
ffmpeg -y -v error -framerate 24 -i out/jpg/%04d.jpg -i out/a.wav -af loudnorm=I=-16:TP=-1.5 -ar 44100 -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart -t 15 output/mom_aurora.mp4
