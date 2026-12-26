#!/usr/bin/env bash
# 预览拼图: ./sheet.sh out.jpg t1 t2 ...  (4 列, 分 4 个进程并行出图)
cd "$(dirname "$0")"; o=$1; shift; a=("$@"); n=$#
for p in 0 1 2 3; do s=(); for ((k=p;k<n;k+=4)); do s+=("${a[k]}"); done; [ ${#s[@]} -gt 0 ] && node render.js preview "${s[@]}" & done; wait
i=(); for t in "$@"; do i+=(-i "output/_preview_$t.jpg"); done
f=""; for ((k=0;k<n;k++)); do f+="[$k]scale=480:-1[a$k];"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
l=""; for ((k=0;k<n;k++)); do l+="$([ $k -gt 0 ] && echo '|')$((k%4*480))_$((k/4*854))"; done
ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l:fill=black" "$o"
