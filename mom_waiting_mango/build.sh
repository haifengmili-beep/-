#!/usr/bin/env bash
# 一键出片: 渲猫 (4 进程, 已有的帧会跳过) -> 配乐 -> 字幕合成 -> 编码。只改字幕/音乐: SKIP=1 ./build.sh
# 依赖: npm install (three), playwright, python3 (numpy scipy pillow opencv), ffmpeg
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p out output; [ -d node_modules/three ] || npm install; python3 bg.py plates
N=1742; C=1613   # 总帧数; 结尾卡片 (1613 起) 用最后一张虚化, 不另渲
if [ -z "${SKIP:-}" ]; then for k in 0 1 2 3; do node render.js frames $k $C 4 & done; wait; fi
[ "$(ls out/cat/*.jpg | wc -l)" = $C ] || { echo 缺帧, 再跑一次; exit 1; }
rm -rf out/jpg; python3 make_audio.py & for i in 0 1 2 3; do python3 comp.py out/cat out/jpg $((i*N/4)):$(((i+1)*N/4)):1 & done; wait
ffmpeg -y -v error -framerate 24 -i out/jpg/%04d.jpg -i out/audio.wav -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -movflags +faststart -shortest output/mom_waiting_mango.mp4
