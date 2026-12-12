#!/usr/bin/env bash
# 一键生成原创歌曲 MV《故乡的灯》: 下载 TTS 模型 -> 人声+伴奏+口型 -> 逐帧渲染 (4 进程并行) -> 编码
# 依赖: python3 (numpy scipy soundfile pyworld sherpa-onnx pypinyin), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
if [ ! -f .cache/kokoro/model.onnx ]; then
  mkdir -p .cache && curl -sSL https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2 | tar xj -C .cache
  mv .cache/kokoro-multi-lang-v1_0 .cache/kokoro
fi
mkdir -p output && python3 make_audio.py
N=$(python3 -c "import song; print(round(song.TOTAL*30))"); Q=$(( (N + 3) / 4 ))
python3 -c "import json, song; json.dump({'fps': 30, 'dur': round(song.TOTAL, 3)}, open('timeline.json', 'w'))"
rm -rf output/frames
node render.js frames 0 $Q & node render.js frames $Q $((2*Q)) & node render.js frames $((2*Q)) $((3*Q)) & node render.js frames $((3*Q)) $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/hometown_song_3d.mp4
echo "done -> output/hometown_song_3d.mp4"
