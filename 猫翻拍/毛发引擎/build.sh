#!/usr/bin/env bash
# 真毛发版一键出片: ./build.sh <proud|market|phone|rain|security|nag|dance>   约 1 小时多 (4 核); 中断后再跑会接着渲
# 依赖: Python 3.13 + pip install bpy scikit-image pillow (PY=解释器路径), node + playwright, ffmpeg
set -euo pipefail
cd "$(dirname "$0")"; M=$1; export PY=${PY:-python3}; mkdir -p out
[ -f out/Heavy.otf ] || curl -sfL -o out/Heavy.otf https://raw.githubusercontent.com/adobe-fonts/source-han-sans/release/SubsetOTF/CN/SourceHanSansCN-Heavy.otf
case $M in proud) D="../01_高傲的儿子掉价的妈"; O=proud_son_fur; SETS=airport; TR=airport; CV=${CV:-00245};; market) D="../02_带儿子逛超市"; O=supermarket_son_fur; SETS="aisle checkout"; TR="aisle entrance"; CV=${CV:-00202};; phone) D="../03_假装看报纸偷听"; O=fake_newspaper; SETS=living; TR=""; CV=${CV:-00295}; CY=0;; rain) D="../04_伞往你那边斜"; O=umbrella_tilt; SETS=school; TR=street; CV=${CV:-00196}; CY=${CY:-218};; security) D="../05_儿子带我坐飞机"; O=first_flight; SETS="security belt xray"; TR=""; DO=airport; CV=${CV:-00468}; CY=${CY:-240};; nag) D="../06_我妈真的太唠叨了"; O=nagging_mom; SETS=home; TR=""; CV=${CV:-100}; CY=${CY:-275};; dance) D="../07_跨年全家舞妈妈站C位"; O=newyear_dance; SETS=party; TR=""; CV=${CV:-100}; CY=${CY:-240};; esac
export SPP=10 BN=2 AT=.06 TH=1
[ $M = dance ] && [ "${ONLY:-}" != comp ] && { mkdir -p out/plates; [ -f out/plates/party.png ] || (unset TH; $PY dance.py set 1080 1920 40 $PWD/out/plates/party.png > out/party.log 2>&1); for k in 0 1 2 3; do SPP=8 AT=.10 $PY dance.py frames $k 4 $PWD/out/dance > out/dance.$k.log 2>&1 & done; wait; $PY dance.py still 100 $PWD/out/dance.cv >> out/party.log 2>&1; ONLY=comp; }   # 07 自己渲自己的
[ "${ONLY:-}" = comp ] || { mkdir -p out/plates; for k in 0 1 2 3; do (for st in $TR; do $PY sets.py track $M $st $k 4 720 1280 10 out/plates; done) > out/$M.t$k.log 2>&1 & done; wait   # 走路镜头: 逐帧背景
  for m in keys warp; do for k in 0 1 2 3; do (for st in ${DO:-}; do $PY dolly.py $m $M $st $k 4 out/plates; done) > out/$M.$m$k.log 2>&1 & done; wait; done   # 关键背景 + 补帧, 比逐帧渲快 4 倍
  for k in 0 1 2 3; do $PY movie.py $M frames $k 4 out/$M > out/$M.$k.log 2>&1 & done; wait; ./plates.sh out/plates $SETS; }
case $M$CV in dance*) ;; *100) $PY movie.py $M still 100 out/$M.cv >> out/$M.0.log 2>&1;; esac   # 封面单独摆的一帧
rm -rf out/$M.jpg; for k in 0 1 2 3; do node comp.js $M out/plates out/$M out/$M.jpg $k 4 & done; wait
(cd "$D" && python3 make_audio.py)
ffmpeg -y -v error -framerate 24 -i out/$M.jpg/c_%05d.jpg -i "$D/output/_audio.wav" -c:v libx264 -preset medium -crf 18 -maxrate 9000k -bufsize 18M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=1080:1920:in_range=full:out_range=tv:out_color_matrix=bt709" -movflags +faststart \
  -af "acompressor=threshold=-24dB:ratio=3:attack=8:release=180:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100,alimiter=limit=0.7:level=false" -ar 44100 -c:a aac -b:a 192k -shortest "$D/output/$O.mp4"
node comp.js $M out/plates out/$M$([ $CV = 100 ] && echo .cv || true) out/$M.jpg cover:c_$CV; ffmpeg -y -v error -i out/$M.jpg/_cover.jpg -q:v 2 "$D/output/${O}_cover_9x16.jpg"; ffmpeg -y -v error -i out/$M.jpg/_cover.jpg -vf crop=1080:1440:0:${CY:-240} -q:v 2 "$D/output/${O}_cover_3x4.jpg"; echo "done $O"
