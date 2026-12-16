#!/usr/bin/env bash
# 一键生成《你家的狗喜欢叼你的鞋和袜子吗》3D 版 (跟着歌曲《味道是我的》的歌词演):
#   逐帧渲染 (4 进程并行) -> 编码无声版 -> 如果给了歌曲音频, 再合成带歌版
# 用法: SONG=/path/to/录屏或歌曲.mp4 ./build.sh   (歌曲从 0 秒开始对齐; 歌曲文件不提交进仓库)
# 依赖: node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
node render.js frames 0 402 & node render.js frames 402 804 & node render.js frames 804 1206 & node render.js frames 1206 1608 & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart output/dog_socks_3d_nomusic.mp4
if [ -n "${SONG:-}" ]; then
  ffmpeg -y -v error -i output/dog_socks_3d_nomusic.mp4 -i "$SONG" -map 0:v -map 1:a -t 53.6 \
    -af "afade=t=in:d=0.3,afade=t=out:st=52.3:d=1.3" -c:v copy -c:a aac -b:a 192k -movflags +faststart output/dog_socks_3d.mp4
fi
echo done
