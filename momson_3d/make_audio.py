#!/usr/bin/env python3
"""原创配乐 (纯程序合成, 15 秒, 96 BPM 与步伐同拍): 拨弦 + 二胡感主旋律 + 轻打击 + 动作音效."""
import numpy as np, wave, os
SR=44100; D=15.0; N=int(SR*D); L=np.zeros(N+SR*3); R=L.copy(); rng=np.random.default_rng(4); B=.625
def add(x,t,g=1,pan=0):
    i=int(t*SR); x=x[:max(0,len(L)-i)]; L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2); R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)
f=lambda m:440*2**((m-69)/12)
def pluck(m,d=1.4):
    t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f(m)*k*(1+.0002*k*k)*t)*np.exp(-t*(2.6+1.7*k))/k**1.25 for k in range(1,9))*np.minimum(1,t/.003)
def lead(notes):  # 连贯滑音 + 揉弦
    T=sum(d for _,d in notes)*B; n=int((T+.4)*SR); fr=np.zeros(n); am=np.zeros(n); i=0
    for m,d in notes:
        k=int(d*B*SR)
        if m: fr[i:i+k]=f(m); am[i:i+k]=np.minimum(1,.55+.45*np.minimum(1,np.arange(k)/(.09*SR)))*np.linspace(1,.78,k)
        else: fr[i:i+k]=fr[i-1]
        i+=k
    fr[i:]=fr[i-1]
    ker=np.hanning(int(.06*SR)); ker/=ker.sum(); lf=np.convolve(np.pad(np.log(fr),len(ker),mode='edge'),ker,'same')[len(ker):-len(ker)]
    k2=np.hanning(int(.05*SR)); k2/=k2.sum(); am=np.convolve(am,k2,'same'); t=np.arange(n)/SR
    ph=2*np.pi*np.cumsum(np.exp(lf)*(1+.007*np.sin(2*np.pi*5.4*t)))/SR
    x=sum(a*np.sin(k*ph) for k,a in [(1,1),(2,.62),(3,.42),(4,.2),(5,.15),(6,.07),(7,.04)]); return x*am
# F 大调五声, 6 小节
ch=[(41,[60,65,69]),(38,[62,65,69]),(46,[62,65,70]),(36,[60,64,67]),(41,[60,65,69]),(43,[62,67,70])]
for b,(ba,c) in enumerate(ch):
    t=b*4*B
    for q in (0,2): add(pluck(ba+(0 if q==0 else 7),1.8),t+q*B,.30)
    for j,x in enumerate([0,1,2,1,0,2,1,2]): add(pluck(c[x]+(12 if j==5 else 0)),t+j*B/2+rng.uniform(0,.008),.13 if j%2 else .17,-.35+.1*x)
mel=[(72,1),(74,.5),(77,1),(74,.5),(72,1), (69,1.5),(67,.5),(69,2), (70,1),(74,.5),(72,1),(70,.5),(69,1), (67,1.5),(69,.5),(72,2),
     (77,1),(79,.5),(81,1),(79,.5),(77,1), (74,1),(72,.5),(74,.5),(77,2)]
assert sum(d for _,d in mel)==24
add(lead(mel),0,.115,.12)
for b in range(24):  # 脚步 / 沙锤
    t=b*B; n=int(.09*SR); tt=np.arange(n)/SR
    add(np.sin(2*np.pi*(95-250*tt)*tt)*np.exp(-tt*42),t,.30 if b%2==0 else .2)
    s=rng.standard_normal(n); s=np.diff(s,prepend=0); add(s*np.exp(-tt*60),t+B/2,.035,.4)
def bell(m,t,g=.09):
    x=np.arange(int(1.2*SR))/SR; add((np.sin(2*np.pi*f(m)*x)+.4*np.sin(2*np.pi*f(m)*2.76*x)*np.exp(-x*9))*np.exp(-x*5),t,g,.3)
def swp(a,b,d,t,g):
    x=np.arange(int(d*SR))/SR; p=2*np.pi*np.cumsum(a*(b/a)**(x/d))/SR; add(np.sin(p)*np.sin(np.pi*x/d)**.7,t,g)
def meow(t,d,f0,g,pan):  # 短促小猫叫: 锯齿 + 移动共振峰
    x=np.arange(int(d*SR))/SR; u=x/d; fr=f0*(1+.35*np.sin(np.pi*u**.7)); p=2*np.pi*np.cumsum(fr)/SR; F=700+900*np.sin(np.pi*u); F2=1900+700*np.sin(np.pi*u); y=0
    for k in range(1,14): y=y+np.sin(k*p)*(np.exp(-((k*fr-F)/330)**2)+.6*np.exp(-((k*fr-F2)/420)**2)+.12/k)
    add(y*np.sin(np.pi*u)**.6,t,g,pan)
for i in range(5): bell([77,81,84,86,89][i],.05+i*.07,.06)
for t in (2.95,3.4,3.9,4.35):  # 摸头
    n=int(.08*SR); s=np.convolve(rng.standard_normal(n),np.ones(24)/24,'same'); add(s*np.exp(-np.arange(n)/SR*45),t,.7); bell(89,t+.03,.035)
swp(420,250,.35,5.25,.06)                                   # 斜眼
for i in range(6): meow(7.15+i*.3,.2,620+(i%2)*70,.075,-.3)  # 大笑
swp(700,1700,.13,10.98,.12)                                  # 亲亲
for i in range(4): bell([84,88,91,96][i],11.05+i*.06,.06)
swp(400,230,.35,12.45,.06)
for i in range(4): bell([77,81,84,89][i],13.75+i*.09,.06)    # 儿子偷笑
meow(14.0,.4,560,.07,.35)
def verb(x):
    y=x.copy()
    for d,g in [(.031,.22),(.047,.18),(.071,.15),(.113,.12),(.167,.08),(.241,.05)]: k=int(d*SR); y[k:]+=x[:-k]*g
    return y
L,R=verb(L+.1*np.roll(R,700)),verb(R+.1*np.roll(L,900)); x=np.stack([L,R],1)[:N]; e=np.ones(N); k=int(.7*SR); e[-k:]=np.linspace(1,0,k)**1.3
x=x*e[:,None]; x=np.tanh(x/np.abs(x).max()*1.5)*.88/np.tanh(1.5); assert np.isfinite(x).all()
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'output','_audio.wav')
with wave.open(p,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
print('audio ok')
