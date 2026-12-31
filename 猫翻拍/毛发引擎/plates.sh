#!/usr/bin/env bash
# 渲四张背景大图 (比画面大 6%, 留给镜头晃动)。用法: plates.sh <输出目录> [名字...]
cd "$(dirname "$0")"; O=$1; shift; mkdir -p $O; PY=${PY:-python3}
for n in ${@:-airport aisle checkout entrance}; do [ -f $O/$n.png ] && continue
  C=$($PY -c "
import math
from cams import CAM
l,a,f=CAM['$n'];print((l,a,2*math.degrees(math.atan(math.tan(math.radians(f/2))*1.06)),1.6,6.2))"); $PY sets.py $n ${PW:-1080} ${PH:-1920} ${PS:-40} $O/_$n.png "$C" >$O/_$n.log 2>&1 && mv $O/_$n.png $O/$n.png; done
