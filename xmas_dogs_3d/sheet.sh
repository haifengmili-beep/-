#!/usr/bin/env bash
# 预览拼图: ./sheet.sh out.jpg t1 t2 ...
cd "$(dirname "$0")"; o=$1; shift; node render.js preview "$@"
n=$#; i=(); for t in "$@"; do i+=(-i output/_preview_$t.jpg); done
f=""; for ((k=0;k<n;k++)); do f+="[$k]scale=960:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
l=""; for ((k=0;k<n;k++)); do x=$((k%2)); y=$((k/2)); l+="$([ $k -gt 0 ] && echo '|')$((x*960))_$((y*540))"; done
ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l" "$o"
