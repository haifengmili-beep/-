#!/bin/bash
# ./build.sh 1 = 日常用语 -> output/   ./build.sh 2 = 祝福语 -> output/祝福/
# 十只小猫表情包 (动图, 无缝循环): 4 进程渲染 -> output/{彩底动图,透明动图,抖音实况}/ + 总览.png
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install
export SET=${1:-1} ST=output/frames/st${1:-1}; rm -rf $ST; for r in 0 1 2 3; do node render.js frames $r 4 & done; wait
export O=output; [ $SET = 2 ] && O=output/祝福; mkdir -p $O/彩底动图 $O/透明动图 $O/抖音实况
one(){ IFS=$'\t' read -r id n c <<<"$1"; F=$ST/$id/%02d.png
  ffmpeg -v error -y -framerate 50/3 -i $F -filter_complex "[0]scale=400:400:flags=area,split[x][y];[x]drawbox=c=$c:t=fill:replace=1[g];[g][y]overlay=format=gbrp,format=rgb24,split[a][b];[a]palettegen=max_colors=200[p];[b][p]paletteuse=dither=none" -loop 0 "$O/彩底动图/$n.gif"
  ffmpeg -v error -y -framerate 50/3 -i $F -filter_complex "[0]scale=240:240:flags=area,split[a][b];[a]palettegen=max_colors=128:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "$O/透明动图/$n.gif"
  # 抖音评论区 GIF 不会动: 3 秒视频用剪映导出"实况"再发
  ffmpeg -v error -y -stream_loop 1 -framerate 64/3 -i $F -filter_complex "color=$c:s=1080x1080:r=64/3[b];[0]scale=1000:-1:flags=lanczos[s];[b][s]overlay=40:40:shortest=1,fps=30,format=yuv420p" -c:v libx264 -threads 1 -crf 18 -preset medium -movflags +faststart "$O/抖音实况/$n.mp4"; }
export -f one
node -e 'const c=["d9ecff","fff0c4","ffd9df","dff3dc","eadfff"];require("./"+process.env.ST+"/list.json").forEach((x,i)=>console.log([x.id,x.id+"_"+x.who+"_"+x.text,"0x"+c[i%5]].join("\t")))' | tr '\n' '\0' | xargs -0 -P 4 -I{} bash -c 'one "$1"' _ {}
i=0; for f in $O/彩底动图/*.gif; do ffmpeg -v error -y -ss 0.7 -i "$f" -frames:v 1 $ST/ov_$(printf %02d $i).png; i=$((i+1)); done
ffmpeg -v error -y -framerate 1 -i $ST/ov_%02d.png -vf "tile=5x2:padding=10:margin=10:color=white" -frames:v 1 $O/总览.png
