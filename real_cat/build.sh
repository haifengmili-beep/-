#!/usr/bin/env bash
# 真实房间里走动的猫: 一键出片 (4 核约 1 小时; 中断后再跑会接着渲)
set -euo pipefail; cd "$(dirname "$0")"; PY=${PY:-python3}; mkdir -p out output
[ -f tex/room8k.hdr ] || curl -fL -o tex/room8k.hdr https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/8k/lebombo_8k.hdr
$PY walk.py out/cat 720 12 .4 0:144:1; $PY comp.py out/cat out/jpg 1080 0:144:1; $PY make_audio.py out/a.wav
ffmpeg -y -v error -framerate 24 -i out/jpg/%04d.jpg -i out/a.wav -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart -shortest output/cat_walk_room.mp4
