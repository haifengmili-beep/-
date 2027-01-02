#!/usr/bin/env bash
# 一键生成《猫咪芒果视频 番外篇：我终于去旅行了》3D 版: 配乐 -> 逐帧渲染 (4 进程并行) -> 编码
# 画面按 1620x2880 + 4x MSAA 渲染再缩到 1080x1920 (边缘和 2 倍超采样看不出差别, 更快)
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output/_real && ffmpeg -y -v error -i real/sea.mp4 -q:v 2 output/_real/%03d.jpg && python3 make_audio.py
[ "${KEEP_FRAMES:-}" = 1 ] || rm -rf output/frames
# 只改了某几个镜头时: 删掉 output/frames 里对应的帧, 再 KEEP_FRAMES=1 ./build.sh (已有的帧会跳过)
export SS=1.5 AA=4 SM=3072
for k in 0 1 2 3; do node render.js frames $k 4836 4 & done; wait
[ "$(ls output/frames | wc -l)" = 4836 ] || { echo '缺帧 (可能内存不够有进程被杀): KEEP_FRAMES=1 ./build.sh 再跑一次'; exit 1; }
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 18 -maxrate 4600k -bufsize 9200k -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=1080:1920:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709" -movflags +faststart \
  -af "acompressor=threshold=-24dB:ratio=3:attack=8:release=180:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100,alimiter=limit=0.7:level=false" -ar 44100 -c:a aac -b:a 192k -shortest output/mango_gor.mp4
node render.js cover && ffmpeg -y -v error -i output/_cover.jpg -vf scale=1080:1920:flags=lanczos -q:v 2 output/cover_9x16.jpg && ffmpeg -y -v error -i output/_cover.jpg -vf scale=1080:1920:flags=lanczos,crop=1080:1440:0:240 -q:v 2 output/cover_3x4.jpg
# 聊天里发送用的小文件 (30MB 以内)
ffmpeg -y -v error -i output/mango_gor.mp4 -vf scale=720:-2 -c:v libx264 -preset medium -b:v 1040k -maxrate 2200k -bufsize 4400k -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k output/_猫咪芒果视频_番外篇.mp4
echo "done -> output/mango_gor.mp4"
