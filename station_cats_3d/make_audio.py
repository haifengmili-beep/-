#!/usr/bin/env python3
"""原创配乐 (纯程序合成, 15 秒): 俏皮拨弦走路 -> 急停打点 -> 双倍速狂奔 -> 加快的主旋律. 没有人声."""
import numpy as np, wave, os
SR=44100; D=15.0; N=int(SR*D); L=np.zeros(N+SR*3); R=L.copy(); rng=np.random.default_rng(4)
def add(x,t,g=1,pan=0):
    i=int(t*SR); x=x[:max(0,len(L)-i)]; L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2); R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)
f=lambda m:440*2**((m-69)/12)
def pluck(m,d=.7,k0=5.):
    t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-t*(k0+2.2*k))/k**1.3 for k in range(1,8))*np.minimum(1,t/.003)
def bell(m,d=1.6):
    t=np.arange(int(d*SR))/SR; return (np.sin(2*np.pi*f(m)*t)+.35*np.sin(2*np.pi*f(m)*2.76*t)*np.exp(-t*8)+.2*np.sin(2*np.pi*f(m)*2*t))*np.exp(-t*3.4)*np.minimum(1,t/.003)
def clar(m,d):  # 单簧管味的短句
    n=int((d+.08)*SR); t=np.arange(n)/SR; e=np.minimum(1,t/.025)*np.minimum(1,np.maximum(0,(d+.08-t)/.08)); p=2*np.pi*f(m)*t+.05*np.sin(2*np.pi*5.5*t)
    return sum(np.sin(k*p)*a for k,a in [(1,1),(2,.12),(3,.45),(5,.2),(7,.08)])*e
def kick(g,t): x=np.arange(int(.16*SR))/SR; add(np.sin(2*np.pi*(50*x+4*(1-np.exp(-x*30))))*np.exp(-x*20),t,g)
def shk(g,t,pan=.3,d=.06): n=int(d*SR); add(np.diff(rng.standard_normal(n),prepend=0)*np.exp(-np.arange(n)/SR*70),t,g,pan)
def swp(a,b,d,t,g,pan=0): x=np.arange(int(d*SR))/SR; add(np.sin(2*np.pi*np.cumsum(a*(b/a)**(x/d))/SR)*np.sin(np.pi*x/d)**.7,t,g,pan)
def noise(d,lo,hi,t,g,pan=0,att=.2):  # 带通噪声
    n=int(d*SR); X=np.fft.rfft(rng.standard_normal(n)); q=np.fft.rfftfreq(n,1/SR); X*=np.exp(-((np.log(q+1)-np.log((lo*hi)**.5))/np.log((hi/lo)**.5))**2); x=np.fft.irfft(X,n); u=np.arange(n)/n
    add(x/np.abs(x).max()*np.minimum(1,u/att)*np.minimum(1,(1-u)/.3),t,g,pan)
# 0-5.9 走路: 步长 .2 s, 和狂奔同步, C 大调
B=.2
prog=[(48,[60,64,67]),(45,[60,64,69]),(50,[62,65,69]),(43,[59,62,67])]
mel=[(76,1),(79,.5),(76,.5),(72,1),(None,1),(74,1),(77,.5),(74,.5),(71,1),(None,1),(76,.5),(77,.5),(79,1),(81,.5),(79,.5),(76,1),(72,1),(74,.5),(76,.5)]
t=0; b=0
while t<5.3:
    ba,c=prog[(b//4)%4]; q=b%2
    if q==0: add(pluck(ba),t,.42)
    else:
        for m in c: add(pluck(m,.4,9),t,.13,.15)
        add(pluck(ba+7),t,.18)
    kick(.34 if q==0 else .16,t); shk(.05,t+B/2); b+=1; t+=B
t=0
for m,d in mel:
    if t<5.2 and m: add(clar(m,d*2*B*.75),t,.10,-.2)
    t+=d*2*B
for m,x in [(79,0),(76,.22),(72,.44)]: add(bell(m),x+.05,.10,.3)          # 车站提示音
noise(5.4,300,1400,0,.08,.1,.02)                                          # 行李箱轮子
for a in (.3,2.3,3.7):                                                     # 吸奶茶
    for i in range(5): noise(.12,500+i*60,1500,a+.1+i*.15,.09,.5)
for i in range(4): swp(1500-150*i,700,.09,3.7+i*.5,.05,-.4)                # 汗滴
# 5.4-7.1 急停: 打点 + 左右张望
kick(.5,5.72); noise(.5,1500,5000,5.4,.2); swp(300,900,.22,5.7,.16)
for x in (5.75,6.25): swp(500,1100,.16,x,.09,-.3 if x>6 else .3)
for i,m in enumerate([60,63,66,69,60,63,66]): add(pluck(m,.5,7),5.5+i*.225,.20,(-1)**i*.3); kick(.18,5.5+i*.225)
for m in (84,88): add(bell(m),6.0+(m-84)*.03,.06,.4)
# 7.1-9.1 糟糕: 和弦 + 心跳加速
for m in (48,54,60,63,69): add(clar(m,.55),7.12,.10,(m-58)/40)
kick(.7,7.12); x=7.65; g=.28
while x<9.05: add(clar(63 if g<.2 else 66,.07),x,.10); kick(.42,x); add(pluck(48),x,.3); x+=g; g*=.86
swp(300,1500,.5,8.6,.10)
# 9.1-12.3 狂奔: 双倍速
b=0; t=9.1; s=.1; run=[72,74,76,77,79,77,76,74,72,76,79,84,83,79,77,74,76,77,79,81,79,81,83,84,86,84,83,81,79,77,76,74]
while t<12.25:
    c=[(48,55),(53,57),(55,59),(48,55),(45,52),(50,57),(55,59),(55,62)][(b//4)%8]; add(pluck(c[b%2],.3,9),t,.32); add(clar(run[b%32],.065),t,.10,-.15); shk(.07,t)
    if b%2==0: kick(.45,t)
    else: shk(.13,t,-.2,.1)
    b+=1; t+=s
noise(3.1,250,1600,9.15,.10,-.5,.03); noise(.5,500,4000,9.02,.16)
for x in (9.6,10.7,11.6): swp(500,1300,.16,x,.06,.3)
# 12.3-15 接着赶路: 回到主旋律, 更快
B=.2; t=12.3; b=0
while t<14.7:
    ba,c=[(48,[60,64,67]),(45,[60,64,69]),(43,[59,62,67])][(b//4)%3]
    if b%2==0: add(pluck(ba),t,.42); kick(.36,t)
    else:
        for m in c: add(pluck(m,.4,9),t,.13,.15)
        kick(.16,t)
    shk(.05,t+B/2); b+=1; t+=B
t=12.3
for m,d in [(76,1),(79,.5),(76,.5),(72,1),(74,.5),(76,.5),(77,1),(79,.5),(81,.5),(83,1),(84,2)]: add(clar(m,d*.27*.8),t,.10,-.2); t+=d*.27
noise(2.6,300,1400,12.35,.05,.1,.02)
for a in (12.6,13.8):
    for i in range(4): noise(.12,500+i*60,1500,a+i*.15,.09,.5)
for m in (60,64,67,72): add(pluck(m,1.,3),14.68,.16)
add(bell(84),14.68,.12)
def verb(x):
    y=x.copy()
    for d,g in [(.031,.18),(.047,.15),(.071,.12),(.113,.09),(.167,.06)]: k=int(d*SR); y[k:]+=x[:-k]*g
    return y
x=np.stack([verb(L),verb(R)],1)[:N]; e=np.ones(N); k=int(.35*SR); e[-k:]=np.linspace(1,0,k)
x=x*e[:,None]; x=np.tanh(x/np.abs(x).max()*1.8)*.88/np.tanh(1.8); assert np.isfinite(x).all()
print('rms/s',np.round([np.sqrt((x[i*SR:(i+1)*SR]**2).mean()) for i in range(15)],2))
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'output','_audio.wav')
with wave.open(p,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
