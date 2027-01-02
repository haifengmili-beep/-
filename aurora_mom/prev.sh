# 小样: prev.sh 帧,帧 [宽]
W=${2:-540}; rm -rf out/p out/pj
for f in ${1//,/ }; do echo; done >/dev/null
python3 film.py out/p $W 10 .25 $1 2>&1 | grep -E "^ok|Error|line" | tail -20
python3 comp.py out/p out/pj $W $1 && python3 -c "
import sys;from PIL import Image;import numpy as np
Image.fromarray(np.hstack([np.asarray(Image.open(f'out/pj/{int(f):04d}.jpg')) for f in '$1'.split(',')])).save('output/_p.jpg')"
