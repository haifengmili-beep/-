#!/usr/bin/env bash
# 多个时间点并行预览, 拼成一张图: ./sheet.sh out.jpg t1 t2 ...
o=$1; shift;
N=4; a=("$@"); for k in 0 1 2 3; do s=(); for ((i=k;i<${#a[@]};i+=N)); do s+=("${a[$i]}"); done; [ ${#s[@]} -gt 0 ] && node render.js preview "${s[@]}" & done; wait
f=(); for t in "$@"; do f+=(-i output/_preview_$t.jpg); done; n=$#; c=${COLS:-6}; r=$(((n+c-1)/c))
ffmpeg -y -v error "${f[@]}" -filter_complex "$(for((i=0;i<n;i++));do echo -n "[$i]scale=360:-1[a$i];";done)$(for((i=0;i<n;i++));do echo -n "[a$i]";done)concat=n=$n:v=1,tile=${c}x$r" -frames:v 1 $o
