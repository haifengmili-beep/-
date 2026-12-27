#!/usr/bin/env bash
# 预览拼图: ./sheet.sh out.jpg 列数 t1 t2 ...  (4 进程并行)
cd "$(dirname "$0")"; mkdir -p output; o=$1; C=$2; shift 2; T=("$@"); n=$#
for p in 0 1 2 3; do a=(); for ((k=p;k<n;k+=4)); do a+=("${T[$k]}"); done; [ ${#a[@]} -gt 0 ] && node render.js preview "${a[@]}" & done; wait
i=(); for t in "$@"; do i+=(-i output/_preview_$t.jpg); done
f=""; for ((k=0;k<n;k++)); do f+="[$k]scale=432:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
l=""; for ((k=0;k<n;k++)); do l+="$([ $k -gt 0 ] && echo '|')$(((k%C)*432))_$(((k/C)*768))"; done
ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l:fill=white" "$o"
