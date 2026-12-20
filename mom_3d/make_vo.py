#!/usr/bin/env python3
"""口播配音: 本地 TTS (sherpa-onnx + Kokoro v1.0 中文女声 zf_xiaoxiao), 每句单独合成 -> vo/vo_XX_Y.wav,
再按句子长度排出时间线 -> timeline.json (镜头时长 = max(文档建议时长, 配音长度 + 留白)).
多音字/变调修正: vo/lexicon-fix.txt (排在默认词典前面).
模型目录: 环境变量 KOKORO_DIR (kokoro-multi-lang-v1_0, 从 k2-fsa/sherpa-onnx 的 GitHub releases 下载)."""
import os, json, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
SC = json.load(open(os.path.join(HERE, 'script.json')))
VO = os.path.join(HERE, 'vo'); os.makedirs(VO, exist_ok=True)
SPEED, SID = 1.12, 47   # zf_xiaoxiao
def synth():
    import sherpa_onnx
    d = os.environ['KOKORO_DIR'].rstrip('/') + '/'
    cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
        model=d + 'model.onnx', voices=d + 'voices.bin', tokens=d + 'tokens.txt', data_dir=d + 'espeak-ng-data', dict_dir=d + 'dict',
        lexicon=os.path.join(HERE, 'vo', 'lexicon-fix.txt') + ',' + d + 'lexicon-us-en.txt,' + d + 'lexicon-zh.txt'), num_threads=4),
        rule_fsts=d + 'date-zh.fst,' + d + 'phone-zh.fst,' + d + 'number-zh.fst', max_num_sentences=1)
    tts = sherpa_onnx.OfflineTts(cfg)
    for i, sh in enumerate(SC['shots']):
        for j, line in enumerate(sh['vo']):
            f = os.path.join(VO, f'vo_{i+1:02d}_{j}.wav')
            if os.path.exists(f): continue
            a = tts.generate(line.replace('“', '').replace('”', ''), sid=SID, speed=SPEED)
            x = np.array(a.samples, dtype=np.float32)
            nz = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, nz[0] - 800): nz[-1] + 2400]   # 去掉首尾静音
            sf.write(f, x, a.sample_rate); print(f, len(x) / a.sample_rate)
if 'KOKORO_DIR' in os.environ: synth()
# 时间线
GAP, LEAD, TAIL = 0.28, 0.45, 0.55
shots, t = [], 0.0
for i, sh in enumerate(SC['shots']):
    caps, u = [], LEAD
    for j, line in enumerate(sh['vo']):
        d = sf.info(os.path.join(VO, f'vo_{i+1:02d}_{j}.wav')).duration
        caps.append({ 't0': round(u, 3), 't1': round(u + d, 3), 'text': line, 'wav': f'vo/vo_{i+1:02d}_{j}.wav' }); u += d + GAP
    dur = max(sh['doc'], u - GAP + TAIL)
    shots.append({ 'n': sh['n'], 'd': round(dur, 2), 'caps': caps }); t += dur
json.dump({ 'fps': 30, 'dur': round(t + 3.0, 2), 'end': 3.0, 'scenes': shots }, open(os.path.join(HERE, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
print('total', round(t + 3.0, 2))
