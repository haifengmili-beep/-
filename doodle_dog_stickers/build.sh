#!/usr/bin/env bash
# 渲染 10 个表情 -> output/微信动图 (240 透明 GIF) + output/抖音实况 (3 秒 1080 MP4, 用剪映导出成实况)
set -euo pipefail; cd "$(dirname "$0")"; [ -d node_modules/@fontsource ] || npm install
for r in 0 1 2 3; do node render.js frames $r 4 & done; wait
mkdir -p output/微信动图 output/抖音实况
N=(笑到打滚 吃瓜中 萌化了 求关注 你最棒 不听不听 让我看看 溜了溜了 不想起床 我裂开了)
one() { F=output/frames/$1; n=$(printf %02d $(($1 + 1)))_$2
  ffmpeg -y -v error -stream_loop -1 -framerate 30 -i $F/mp4_%03d.jpg -t 3 -c:v libx264 -threads 1 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart "output/抖音实况/$n.mp4"
  for k in 128 80 48; do ffmpeg -y -v error -framerate 16 -i $F/png_%03d.png -filter_complex "scale=240:240:flags=area,split[a][b];[a]palettegen=max_colors=$k:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "output/微信动图/$n.gif"; [ $(stat -c %s "output/微信动图/$n.gif") -le 480000 ] && break; done; }
export -f one; for i in ${!N[@]}; do echo $i ${N[$i]}; done | xargs -P 4 -L 1 bash -c 'one $0 $1'
