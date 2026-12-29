#!/usr/bin/env bash
# 粉猫对口型一键出片: ./sing.sh   约 4 小时 (4 核), 中断后再跑会接着渲。依赖同 build.sh, 另加 bpy scikit-image pillow
set -euo pipefail
cd "$(dirname "$0")"; D="../../粉猫对口型/01_回家"; O=out/sing2; mkdir -p $O "$D/output"; export TH=1
[ -f out/Heavy.otf ] || curl -sfL -o out/Heavy.otf https://raw.githubusercontent.com/adobe-fonts/source-han-sans/release/SubsetOTF/CN/SourceHanSansCN-Heavy.otf
if [ "${ONLY:-}" != comp ]; then
  for v in front side mom; do [ -f out/pl_$v.png ] || { PS=24 python3 sing.py plate $v out/_pl_$v.png 1.0 > out/pl_$v.log 2>&1 && mv out/_pl_$v.png out/pl_$v.png; } & done; wait
  for k in 0 1 2 3; do python3 sing.py frames $k 4 $O > out/sing2.$k.log 2>&1 & done; wait
fi
rm -rf out/sing2.jpg; for k in 0 1 2 3; do python3 sing_comp.py out/pl_ $O out/sing2.jpg $k 4 & done; wait
ffmpeg -y -v error -framerate 24 -i out/sing2.jpg/c_%05d.jpg -i "$D/song_full.m4a" -c:v libx264 -preset medium -crf 18 -maxrate 10000k -bufsize 20M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=1080:1920:in_range=full:out_range=tv:out_color_matrix=bt709" -movflags +faststart -af "loudnorm=I=-15:TP=-1.5:LRA=11,afade=t=in:d=0.08,afade=t=out:st=51.9:d=1.65" -ar 44100 -c:a aac -b:a 192k -shortest "$D/output/pink_cat_huijia_v2.mp4"; echo done
