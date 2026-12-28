#!/usr/bin/env bash
# 特写检查拼图: ./shots.sh out.jpg "yin|{json}" ...
cd "$(dirname "$0")"; o=$1; shift; n=$#; i=(); k=0; for a in "$@"; do node render.js portrait "_p$k.jpg|$a" & i+=(-i output/_p$k.jpg); k=$((k+1)); [ $((k%4)) = 0 ] && wait; done; wait
f=""; for ((k=0;k<n;k++)); do f+="[$k]crop=1080:1500,scale=540:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done; ffmpeg -y -v error "${i[@]}" -filter_complex "${f}hstack=$n" "$o"
