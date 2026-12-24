"""Original 136 BPM dark-dance beat. Usage: python3 make_beat.py out.wav
Bars: 0-2 intro | 3-18 drop A | 19 break | 20-27 drop B | 28-29 break | 30-35 final | 36 end hit"""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; BEAT=60/136; BAR=4*BEAT; NB=37
N=int((NB*BAR+1.2)*SR); rng=np.random.default_rng(7)
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,kind,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def add(buf,x,t,g=1.):
    i=int(round(t*SR)); n=min(len(x),N-i)
    if n>0: buf[i:i+n]+=x[:n]*g
def tt(d): return np.arange(int(d*SR))/SR
# --- drums
t=tt(.32); kick=np.sin(2*np.pi*(48*t+(190/38)*(1-np.exp(-38*t))))*np.exp(-9*t)
kick=np.tanh(kick*2.2)+.25*filt(rng.normal(size=len(t)),3000,'high')*np.exp(-350*t)
t=tt(.3); n=rng.normal(size=len(t))
clap=sum(np.where(t>=d,np.exp(-(55 if d<.02 else 16)*np.maximum(t-d,0)),0) for d in(0,.01,.021))*filt(n,[900,6500],'band')
t=tt(.2); ohat=filt(rng.normal(size=len(t)),7500,'high')*np.exp(-17*t)
t=tt(.05); chat=filt(rng.normal(size=len(t)),9000,'high')*np.exp(-90*t)
t=tt(.05); tick=np.sin(2*np.pi*2300*t)*np.exp(-130*t)+.5*np.sin(2*np.pi*3700*t)*np.exp(-200*t)
# --- the hook: (start beat, length, midi) over 4 bars; two endings
A=[(0,1.5,67),(1.5,1.5,74),(3,1,70),(4,.5,72),(4.5,.5,70),(5,.5,69),(5.5,.5,70),(6,2,67),
   (8,1.5,67),(9.5,1.5,75),(11,1,72)]
E1=[(12,.5,74),(12.5,.5,72),(13,.5,70),(13.5,.5,69),(14,1,66),(15,1,69)]
E2=[(12,.5,74),(12.5,.5,72),(13,.5,69),(13.5,.5,66),(14,2,67)]
CH=[(43,(67,70,74)),(39,(67,70,75)),(36,(67,72,75)),(38,(66,69,74))]
drums=np.zeros(N);bass=np.zeros(N);lead=np.zeros(N);box=np.zeros(N);pad=np.zeros(N);fx=np.zeros(N)
def music(m,d=1.1):
    t=tt(d);f=hz(m)
    return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-k*t) for r,a,k in((1,1,4),(2,.35,6),(4.02,.3,11),(6.8,.12,22)))
def glide(notes,t0,g):   # monophonic singing lead with portamento + vibrato
    L=int(16*BEAT*SR); p=np.zeros(L); e=np.zeros(L); x=np.arange(L)/SR
    for s,l,m in notes:
        i=int(s*BEAT*SR); j=min(L,int((s+l)*BEAT*SR)); p[i:j]=m; u=x[i:j]-x[i]
        e[i:j]=np.minimum(1,u/.008)*(.65+.35*np.exp(-5*u))*np.minimum(1,(x[j-1]-x[i:j])/.02)
    a=1-np.exp(-1/(.016*SR)); from scipy.signal import lfilter
    p=lfilter([a],[1,a-1],p,zi=[p[0]*(1-a)])[0]
    ph=2*np.pi*np.cumsum(hz(p+.13*np.sin(2*np.pi*5.6*x)))/SR
    s=sum(np.sin(k*ph)/k**1.25 for k in range(1,9))+.5*sum(np.sin(k*ph*1.006)/k for k in range(1,6))
    add(lead,np.tanh(filt(s*e,4200,'low')*.9),t0,g)
def on(b): return 3<=b<19 or 20<=b<28 or 30<=b<36
for b in range(36):
    T=b*BAR; root,tri=CH[b%4] if b<3 else CH[(b-3)%4]
    if b>=30: root,tri=CH[(b-30)%4]
    elif b>=20: root,tri=CH[(b-20)%4]
    last=b in(18,27,35)
    for q in range(8): add(drums,tick,T+q*BEAT/2,.13 if q%2 else .22)
    if on(b):
        for q in range(4):
            if not(last and q==3): add(drums,kick,T+q*BEAT,.95)
            add(drums,ohat,T+(q+.5)*BEAT,.20)
            if q%2: add(drums,clap,T+q*BEAT,.42)
        for q in range(16): add(drums,chat,T+q*BEAT/4,(.10,.05,.08,.06)[q%4])
        if last:
            for q in range(8): add(drums,clap,T+3*BEAT+q*BEAT/8,.10+.035*q)
        for q in range(16):                  # bass answers the kick
            if q%4==0: continue
            m=root+(12 if q in(7,14) else 0); t=tt(BEAT/4*.95); f=hz(m)
            s=sum(np.sin(2*np.pi*f*k*t)/k for k in range(1,14))
            s=filt(s,900 if b<20 else 1400,'low')+.9*np.sin(2*np.pi*f*t)
            add(bass,np.tanh(1.3*s)*np.minimum(1,t/.004)*np.minimum(1,(t[-1]-t)/.01),T+q*BEAT/4,.36)
    t=tt(BAR*1.02); env=np.minimum(1,t/.15)*np.minimum(1,(t[-1]-t)/.1)
    p=sum(np.sin(2*np.pi*hz(m-12)*d*k*t)/k for m in tri for d in(.996,1.004) for k in range(1,6))
    add(pad,filt(p,1300,'low')*env,T,.035 if on(b) else .055)
# hook placement (bar-accurate)
ph=A+E1; ph2=A+E2
for s,l,m in ph2[:11]: 
    if s<12: add(box,music(m+12),s*BEAT,.30)          # intro teases the melody
for k,b in enumerate((3,7,11,15,20,24,30)):
    notes=ph if k%2==0 and b!=30 else ph2
    glide(notes,b*BAR,.30)
    if b>=11:
        for s,l,m in notes: add(box,music(m+12,.8),(b*4+s)*BEAT,.17)
    if b>=20:                                          # arpeggio lift in drop B/final
        for q in range(32):
            tri=CH[q//8][1]; add(box,music(tri[q%3]+12,.3),(b*4+q/2+.25)*BEAT,.07)
glide([n for n in ph2 if n[0]<8],34*BAR,.30)
for b in(19,28): 
    for s,l,m in A[:8]:
        if b==28 or s<4: add(box,music(m+12),(b*4+s)*BEAT,.30)
# risers into drops, impacts on drops
for b,d in((3,2),(20,1),(30,2)):
    t=tt(d*BAR); r=filt(rng.normal(size=len(t)),2500,'high')*(t/t[-1])**2.5; add(fx,r,b*BAR-d*BAR,.12)
    t=tt(1.6); add(fx,filt(rng.normal(size=len(t)),4000,'high')*np.exp(-3*t),b*BAR,.16)
add(drums,kick,36*BAR,1.); t=tt(2); add(fx,np.tanh(2*np.sin(2*np.pi*hz(31)*t))*np.exp(-2.5*t),36*BAR,.5); add(box,music(79,1.8),36*BAR,.35)
# --- mix: sidechain, stereo reverb, soft limiter
sc=np.ones(N); x=tt(BEAT)
for b in range(36):
    if on(b):
        for q in range(4):
            i=int(round((b*BAR+q*BEAT)*SR)); sc[i:i+len(x)]=np.clip(x/.17,0,1)**1.4
bass*=sc; pad*=.2+.8*sc; lead*=.72+.28*sc
t=tt(1.5); wetin=lead*.5+box*.9+pad*.3
out=[]
for ch in range(2):
    ir=filt(rng.normal(size=len(t)),[350,6000],'band')*np.exp(-4.5*t); ir/=np.sqrt((ir**2).sum())
    d=int((.75*BEAT if ch else .5*BEAT)*SR); echo=np.concatenate([np.zeros(d),lead[:-d]+box[:-d]])*.16
    out.append(drums+bass+lead+box+pad+fx+echo+.22*fftconvolve(wetin,ir)[:N])
y=np.stack(out,1); y=np.tanh(y*.6); y*=.86/np.abs(y).max()
f=int(.4*SR); y[-f:]*=np.linspace(1,0,f)[:,None]
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes())
