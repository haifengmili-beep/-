#!/usr/bin/env bash
# 下载霞鹜文楷 (LXGW WenKai, SIL OFL 1.1) 并只保留 scene.js 里用到的字 -> web/fonts/LXGWWenKai-Medium-subset.ttf
# 改了字幕文字后重新跑一次. 依赖: curl, pip install fonttools
set -euo pipefail
cd "$(dirname "$0")"
TMP=$(mktemp -d)
curl -sSL -o "$TMP/wk.ttf" https://github.com/lxgw/LxgwWenKai/releases/download/v1.501/LXGWWenKai-Medium.ttf
python3 -c "
s=open('web/scene.js',encoding='utf-8').read()
c=set(s)|set(chr(i) for i in range(32,127))|set('，。！？：；“”‘’…—～（）《》、℃→↓·％')
open('$TMP/chars.txt','w',encoding='utf-8').write(''.join(sorted(c)))"
mkdir -p web/fonts
pyftsubset "$TMP/wk.ttf" --text-file="$TMP/chars.txt" --output-file=web/fonts/LXGWWenKai-Medium-subset.ttf
rm -rf "$TMP"; ls -la web/fonts
