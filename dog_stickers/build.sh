#!/bin/bash
# 渲染 14 个表情 -> output/gif_240 (微信规格), output/gif_480 (高清), output/png (静态), output/wechat (上架附图)
set -e; cd "$(dirname "$0")"
rm -rf output/png
[ -d node_modules/three ] || npm install
for k in 0 1 2 3; do node render.js shard $k 4 & pids="$pids $!"; done; for q in $pids; do wait $q; done   # 4 进程并行
cd output; rm -rf gif_240 gif_480 wechat; mkdir -p gif_240 gif_480 wechat/thumb_120
gif(){ # 目录 尺寸 颜色数 输出
  ffmpeg -v error -y -framerate 50/3 -i "$1/%02d.png" -filter_complex "[0]scale=$2:$2:flags=area,split[a][b];[a]palettegen=max_colors=$3:reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "$4"; }
for f in png/*.png; do (
  n=$(basename "$f" .png); i=$((10#${n%%_*} - 1))
  id=$(node -p "require('./frames/list.json')[$i].id")
  for c in 256 160 96 64; do gif frames/$id 240 $c "gif_240/$n.gif"; [ $(stat -c %s "gif_240/$n.gif") -le 500000 ] && break; done
  gif frames/$id 480 200 "gif_480/$n.gif"
  ffmpeg -v error -y -i "$f" -vf scale=120:120:flags=area "wechat/thumb_120/$n.png"
) & [ $(jobs -rp | wc -l) -ge 4 ] && wait -n
done; wait
ffmpeg -v error -y -i frames/pat_notext.png -vf scale=240:240:flags=area wechat/cover_240.png
ffmpeg -v error -y -i frames/miss_notext.png -vf "crop=500:500:300:130,scale=50:50:flags=area" wechat/icon_50.png
ffmpeg -v error -y -f lavfi -i "color=0xffc9dc:s=750x400,format=rgba" -i frames/yay_notext.png -i frames/pat_notext.png -i frames/slack_notext.png -filter_complex \
 "[1]scale=370:-1:flags=area[a];[2]scale=310:-1:flags=area[b];[3]scale=310:-1:flags=area[c];[0][b]overlay=-10:95[x];[x][c]overlay=450:95[y];[y][a]overlay=190:42,format=rgb24" -frames:v 1 wechat/banner_750x400.png
ffmpeg -v error -y -pattern_type glob -framerate 1 -i 'png/*.png' -vf "scale=400:-1:flags=area,split[a][b];[a]drawbox=c=0xffd9e6:t=fill:replace=1[bg];[bg][b]overlay,format=rgb24,tile=5x3:color=0xffd9e6" -frames:v 1 overview.png
rm -f dog_stickers.zip; python3 -c "
import zipfile,glob
z=zipfile.ZipFile('dog_stickers.zip','w',zipfile.ZIP_DEFLATED)
[z.write(f) for d in ('gif_240','gif_480','png','wechat') for f in sorted(glob.glob(d+'/**/*.*',recursive=True))]"
