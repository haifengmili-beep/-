#!/usr/bin/env bash
# 预览拼图 (4 进程并行): ./sheet.sh out.jpg t1 t2 ... (6 张一排)
cd "$(dirname "$0")"; o=$1; shift; T=("$@"); n=$#
for p in 0 1 2 3; do a=(); for ((k=p;k<n;k+=4)); do a+=("${T[k]}"); done; [ ${#a[@]} -gt 0 ] && node render.js preview "${a[@]}" | grep -v ' ms$' & done; wait
i=(); f=""; l=""; for ((k=0;k<n;k++)); do i+=(-i "output/_preview_${T[k]}.jpg"); f+="[$k]scale=330:-1[a$k];"; l+="$([ $k -gt 0 ] && echo '|')$((k%6*330))_$((k/6*587))"; done; for ((k=0;k<n;k++)); do f+="[a$k]"; done
if [ $n = 1 ]; then cp "output/_preview_$1.jpg" "$o"; else ffmpeg -y -v error "${i[@]}" -filter_complex "$f xstack=inputs=$n:layout=$l:fill=white" "$o"; fi
