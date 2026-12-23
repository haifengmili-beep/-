#!/bin/bash
# 各国狗狗表情包: 4 进程渲染 -> output/stickers/{color 彩底,transparent 透明}/*.gif + overview.png
set -e; cd "$(dirname "$0")"; [ -d node_modules/three ] || npm install
rm -rf output/frames/st; for r in 0 1 2 3; do node stickers_render.js frames $r 4 & done; wait
O=output/stickers; rm -rf $O; mkdir -p $O/color $O/transparent
one(){ IFS=$'\t' read -r id n c <<<"$1"; F=output/frames/st/$id/%02d.png; O=output/stickers
  ffmpeg -v error -y -framerate 50/3 -i $F -filter_complex "[0]scale=300:300:flags=area,split[a][b];[a]palettegen=max_colors=160:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "$O/transparent/$n.gif"
  ffmpeg -v error -y -framerate 50/3 -i $F -filter_complex "[0]scale=400:400:flags=area,split[x][y];[x]drawbox=c=$c:t=fill:replace=1[g];[g][y]overlay=format=gbrp,format=rgb24,split[a][b];[a]palettegen=max_colors=200[p];[b][p]paletteuse=dither=none" -loop 0 "$O/color/$n.gif"; }
export -f one
node -e 'const l=require("./output/frames/st/list.json"),c=["ffd9df","d9ecff","fff0c4","dff3dc","eadfff"];l.forEach((x,i)=>console.log([x.id,String(i+1).padStart(2,"0")+"_"+x.who+"_"+x.text,"0x"+c[i%5]].join("\t")))' | tr '\n' '\0' | xargs -0 -P 4 -I{} bash -c 'one "$1"' _ {}
i=0; for f in $O/color/*.gif; do ffmpeg -v error -y -ss 0.5 -i "$f" -frames:v 1 output/frames/st/ov_$(printf %02d $i).png; i=$((i+1)); done
ffmpeg -v error -y -framerate 1 -i output/frames/st/ov_%02d.png -vf "tile=4x5:padding=10:margin=10:color=white" -frames:v 1 $O/overview.png
# 抖音评论区用小图 (240px, 大图发出去会变静态)
mkdir -p $O/small; for f in $O/color/*.gif; do echo "$f"; done | tr '\n' '\0' | xargs -0 -P 4 -I{} bash -c 'for c in 96 64 48 32; do o="output/stickers/small/$(basename "$1")"; ffmpeg -v error -y -i "$1" -filter_complex "[0]fps=12.5,scale=240:240:flags=area,split[a][b];[a]palettegen=max_colors=$c[p];[b][p]paletteuse=dither=none" -loop 0 "$o"; [ $(stat -c %s "$o") -le 320000 ] && break; done' _ {}
# 透明底小图 (240px, 抖音用)
mkdir -p $O/transparent_small
tiny(){ IFS=$'\t' read -r id n c <<<"$1"; o="output/stickers/transparent_small/透明小图_$n.gif"; for k in 96 64 48 32 24; do ffmpeg -v error -y -framerate 50/3 -i output/frames/st/$id/%02d.png -filter_complex "[0]fps=12.5,scale=240:240:flags=area,split[a][b];[a]palettegen=max_colors=$k:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128" -loop 0 "$o"; [ $(stat -c %s "$o") -le 314000 ] && break; done; echo "$k $(stat -c %s "$o") $n"; }
export -f tiny
node -e 'require("./output/frames/st/list.json").forEach((x,i)=>console.log([x.id,String(i+1).padStart(2,"0")+"_"+x.who+"_"+x.text].join("\t")))' | tr '\n' '\0' | xargs -0 -P 4 -I{} bash -c 'tiny "$1"' _ {}
# 3 秒视频: 用剪映导出成"实况"再发抖音评论区 (GIF 在评论区不会动, 实况图会动)
mkdir -p $O/live
live(){ IFS=$'\t' read -r id n c <<<"$1"; ffmpeg -v error -y -stream_loop 1 -framerate 64/3 -i output/frames/st/$id/%02d.png -filter_complex "color=$c:s=1080x1080:r=64/3[b];[0]scale=1000:-1:flags=lanczos[s];[b][s]overlay=40:40:shortest=1,fps=30,format=yuv420p" -c:v libx264 -threads 1 -crf 18 -preset medium -movflags +faststart "output/stickers/live/实况_$n.mp4"; }
export -f live
node -e 'const c=["ffd9df","d9ecff","fff0c4","dff3dc","eadfff"];require("./output/frames/st/list.json").forEach((x,i)=>console.log([x.id,String(i+1).padStart(2,"0")+"_"+x.who+"_"+x.text,"0x"+c[i%5]].join("\t")))' | tr '\n' '\0' | xargs -0 -P 4 -I{} bash -c 'live "$1"' _ {}
