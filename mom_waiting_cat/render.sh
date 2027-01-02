#!/usr/bin/env bash
# 两个进程从两头一起渲, 中断后再跑会接着渲
cd "$(dirname "$0")"; mkdir -p out; rm -f out/cat/*.lock
(TH=2 python3 film.py out/cat 600 5 .3 @::1 > out/r1.log 2>&1) & (sleep 15; TH=2 python3 film.py out/cat 600 5 .3 @::-1 > out/r2.log 2>&1) & wait; echo done > out/done
