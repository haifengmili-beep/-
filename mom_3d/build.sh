#!/usr/bin/env bash
# 一键生成 3D 竖屏短片《为什么孩子最恨的永远是母亲》: (可选) 配音 -> 配乐混音 -> 逐帧渲染 (4 进程并行) -> 编码
# 画面: 默认 1.5 倍超采样渲染 (SS=2 更细但更慢), 轻颗粒; 编码 x264 slower + tune animation, 默认 CRF 20
# 依赖: python3 (numpy), node + playwright (自带 Chromium), ffmpeg
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
mkdir -p output
[ -n "${KOKORO_DIR:-}" ] && python3 make_vo.py   # 重新合成配音 (需要 sherpa-onnx + Kokoro 模型); 否则直接用 vo/ 里的 wav
python3 make_audio.py
[ "${KEEP_FRAMES:-0}" = 1 ] || rm -rf output/frames
N=3991   # 133.03s x 30fps
Q=$((N / 4))
export PAGE="index.html?ss=${SS:-1.5}"   # 超采样倍数 (1.5 = 1620x2880 渲染后缩到 1080x1920)
node render.js frames 0 $Q & node render.js frames $Q $((2 * Q)) & node render.js frames $((2 * Q)) $((3 * Q)) & node render.js frames $((3 * Q)) $N & wait
ffmpeg -y -v error -framerate 30 -i output/frames/f_%05d.jpg -i output/_audio.wav \
  -c:v libx264 -preset slower -tune animation -crf ${CRF:-20} -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k -shortest output/why_mom_3d.mp4
echo "done -> output/why_mom_3d.mp4"
