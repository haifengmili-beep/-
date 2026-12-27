#!/bin/bash
# 8 个表情 -> output/gif_240 (微信, <=500KB), gif_480 (高清), png (静态透明), mp4 (1080 方形 3 秒, 剪映导出实况后发抖音评论)
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install
rm -rf output/{png,gif_240,gif_480,mp4,frames}; mkdir -p output/{gif_240,gif_480,mp4}
for k in 0 1 2 3; do node render.js shard $k 4 & pids="$pids $!"; done; for q in $pids; do wait $q; done
cd output
gif(){ ffmpeg -v error -y -framerate 50/3 -i "$1/_%02d.png" -filter_complex "[0]scale=$2:$2:flags=area,split[a][b];[a]palettegen=max_colors=$3:reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "$4"; }
BG=(ffe3a8 cdeaff ffe9b0 ffd3e0 d9f3cf d8d0ff ffd9c4 ffd0dc); i=0
for d in frames/*/; do d=${d%/}; n=$(basename "$d"); bg=${BG[$i]}; i=$((i+1)); (
  for k in $(seq 0 44); do ln -sf $(printf %02d $((k*2))).png "$d/_$(printf %02d $k).png"; done
  for c in 256 160 96 64 48; do gif "$d" 240 $c "gif_240/$n.gif"; [ $(stat -c %s "gif_240/$n.gif") -le 500000 ] && break; done
  gif "$d" 480 200 "gif_480/$n.gif"
  ffmpeg -v error -y -f lavfi -i "color=0x$bg:s=1080x1080:r=30:d=3" -framerate 30 -i "$d/%02d.png" -filter_complex "[1]scale=1000:-1[s];[0][s]overlay=40:40,format=yuv420p" -frames:v 90 -c:v libx264 -crf 17 -movflags +faststart "mp4/$n.mp4"
) & [ $(jobs -rp | wc -l) -ge 4 ] && wait -n; done; wait
ffmpeg -v error -y -pattern_type glob -framerate 1 -i 'png/*.png' -vf "scale=480:-1,split[a][b];[a]drawbox=c=0xffd9e6:t=fill:replace=1[bg];[bg][b]overlay,format=rgb24,tile=4x2:color=0xffd9e6:padding=10:margin=20" -frames:v 1 overview.png
rm -f *.zip; python3 -c "
import zipfile,glob
z=zipfile.ZipFile('block_dog_stickers.zip','w',zipfile.ZIP_DEFLATED)
[z.write(f) for d in ('gif_240','gif_480','png','mp4') for f in sorted(glob.glob(d+'/*'))]"
