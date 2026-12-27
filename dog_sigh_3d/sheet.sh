#!/usr/bin/env bash
# 预览拼图: ./sheet.sh out.jpg t1 t2 ... (6 张一排)
cd "$(dirname "$0")"; o=$1; shift; node render.js preview "$@"
n=$#; i=(); for t in "$@"; do i+=(-i output/_preview_$t.jpg); done
f=""; for ((k=0;k<n;k++)); do f+="[$k]scale=330:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
l=""; for ((k=0;k<n;k++)); do l+="$([ $k -gt 0 ] && echo '|')$((k%6*330))_$((k/6*587))"; done
ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l:fill=white" "$o"
