#!/usr/bin/env bash
# 预览拼图: ./sheet.sh out.jpg t1 t2 ... (6 张一排, 3 进程并行)
cd "$(dirname "$0")"; o=$1; shift; mkdir -p output; printf '%s\n' "$@" | xargs -P3 -n $(( ($#+2)/3 )) node render.js preview | grep -v ' ms$'
n=$#; i=(); for t in "$@"; do i+=(-i output/_preview_$t.jpg); done
f=""; for ((k=0;k<n;k++)); do f+="[$k]scale=330:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
l=""; for ((k=0;k<n;k++)); do l+="$([ $k -gt 0 ] && echo '|')$((k%6*330))_$((k/6*587))"; done
ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l:fill=white" "$o"
