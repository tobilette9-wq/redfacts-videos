"""Original 136 BPM hard phonk / rave beat. Usage: python3 make_beat.py out.wav
Two quiet bars for the narrator, then bars: 0-2 build | 3-18 drop A | 19 break | 20-27 drop B | 28-29 break | 30-35 final | 36 end hit"""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=44100; BEAT=60/136; BAR=4*BEAT; NB=37; OFF=2*BAR   # OFF: narrator lead-in
N=int((NB*BAR+OFF+1.2)*SR); rng=np.random.default_rng(7)
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,kind,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def add(buf,x,t,g=1.):
    i=int(round((t+OFF)*SR)); n=min(len(x),N-i)
    if n>0: buf[i:i+n]+=x[:n]*g
def tt(d): return np.arange(int(d*SR))/SR
noise=lambda t:rng.normal(size=len(t))
fold=lambda x:np.sin(1.5*np.tanh(x)*np.pi/2)
# ---- drums
t=tt(BEAT*.98)
ph=2*np.pi*(49*t+(270/36)*(1-np.exp(-36*t)))   # tail tuned to G1
kick=np.tanh(8*np.sin(ph)*np.exp(-13*t))                       # hard-clipped body + long tail
kick=filt(kick,5200,'low')*np.minimum(1,(t[-1]-t)/.03)+.9*filt(noise(t),2500,'high')*np.exp(-260*t)+.5*np.sin(2*np.pi*1900*t)*np.exp(-300*t)
t=tt(.45); n=noise(t)
snare=1.2*sum(np.where(t>=d,np.exp(-(60 if d<.02 else 13)*np.maximum(t-d,0)),0) for d in(0,.009,.021))*filt(n,[1100,9000],'band')
snare=np.tanh(1.6*(snare+1.1*np.sin(2*np.pi*(185*t+4*(1-np.exp(-40*t))))*np.exp(-22*t)))
t=tt(.24); ohat=np.tanh(2*filt(noise(t),7000,'high')*np.exp(-12*t))
t=tt(.05); chat=np.tanh(2*filt(noise(t),8500,'high')*np.exp(-80*t))
t=tt(1.9); crash=filt(noise(t),3500,'high')*np.exp(-2.4*t)
t=tt(1.8); boom=np.tanh(4*np.sin(2*np.pi*(34*t+(120/7)*(1-np.exp(-7*t))))*np.exp(-2.2*t))
# ---- hook (start beat, length, midi)
A=[(0,1.5,67),(1.5,1.5,74),(3,1,70),(4,.5,72),(4.5,.5,70),(5,.5,69),(5.5,.5,70),(6,2,67),(8,1.5,67),(9.5,1.5,75),(11,1,72)]
E1=[(12,.5,74),(12.5,.5,72),(13,.5,70),(13.5,.5,69),(14,1,66),(15,1,69)]
E2=[(12,.5,74),(12.5,.5,72),(13,.5,69),(13.5,.5,66),(14,2,67)]
ROOT=[31,27,24,26]
CH=[(67,70,74),(67,70,75),(67,72,75),(66,69,74)]
B={k:np.zeros(N) for k in 'kick drums bass lead bell pad fx'.split()}
def bell(m,d=.42):                                              # phonk cowbell
    t=tt(d);f=hz(m);s=np.sign(np.sin(2*np.pi*f*t))+np.sign(np.sin(2*np.pi*f*1.482*t))*.75
    return np.tanh(2.2*filt(s,[f*.9,min(9000,f*5)],'band')*(np.exp(-9*t)+.5*np.exp(-60*t)))*np.minimum(1,(t[-1]-t)/.02)
def box(m,d=1.1):
    t=tt(d);f=hz(m);return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-k*t) for r,a,k in((1,1,4),(2,.35,6),(4.02,.3,11),(6.8,.12,22)))
def glide(notes,t0,g,drive=2.6):                                # detuned screaming lead with portamento
    L=int(16*BEAT*SR);p=np.zeros(L);e=np.zeros(L);x=np.arange(L)/SR
    for s,l,m in notes:
        i=int(s*BEAT*SR);j=min(L,int((s+l)*BEAT*SR));p[i:j]=m;u=x[i:j]-x[i]
        e[i:j]=np.minimum(1,u/.004)*(.7+.3*np.exp(-7*u))*np.minimum(1,(x[j-1]-x[i:j])/.015)
    a=1-np.exp(-1/(.02*SR));p=lfilter([a],[1,a-1],p,zi=[p[0]*(1-a)])[0]
    s=0
    for d in(-.13,0,.12):
        q=np.cumsum(hz(p+d+.12*np.sin(2*np.pi*6*x)))/SR; s=s+2*(q%1)-1
    q=np.cumsum(hz(p-12))/SR; s=s+.9*np.sign(np.sin(2*np.pi*q))
    add(B['lead'],filt(filt(np.tanh(drive*s*e*.5),6500,'low'),260,'high'),t0,g)
def growl(root,d,wob,open_):                                    # distorted reese with wobbling filter
    t=tt(d);f=hz(root+12);s=0
    for k in(.993,1.,1.008): s=s+2*((f*k*t)%1)-1
    lo=filt(s,260,'low');hi=filt(s,[260,open_],'band');w=.5-.5*np.cos(2*np.pi*wob*t)
    y=fold(1.5*(lo*.8+hi*(.35+1.5*w)))+.9*np.sin(2*np.pi*hz(root+12)*t)
    return y*np.minimum(1,t/.003)*np.minimum(1,(t[-1]-t)/.008)
on=lambda b:3<=b<19 or 20<=b<28 or 30<=b<36
sec=lambda b:30 if b>=30 else 20 if b>=20 else 3
kicks=[]
def K(t,g=1.): kicks.append(t); add(B['kick'],kick,t,g)
for b in range(36):
    T=b*BAR; k4=(b-sec(b))%4 if b>=3 else b; tri=CH[k4]; r=ROOT[k4]
    if on(b):
        last=b in(18,27,29,35); turn=k4==3
        for q in range(4):
            if last and q==3: continue
            K(T+q*BEAT)
            add(B['drums'],ohat,T+(q+.5)*BEAT,.34)
            if q%2: add(B['drums'],snare,T+q*BEAT,.62)
        if turn and not last:                                   # kick roll into the next phrase
            for q in(3.5,3.75): K(T+q*BEAT,.8)
        if b>=32 and not last: 
            for q in(1.5,3.5): K(T+q*BEAT,.75)
        if last:
            for q in range(6): add(B['drums'],snare,T+(3+q/8)*BEAT,.22+.07*q)
        for q in range(16): add(B['drums'],chat,T+q*BEAT/4,(.16,.10,.20,.12)[q%4]*(1.25 if b>=20 else 1))
        op=1500 if b<11 else 2300 if b<20 else 3400
        pat=[(.25,.25,0),(.5,.5,0),(1.25,.25,0),(1.5,.5,12 if b%2 else 0),(2.25,.75,0),(3.25,.25,7),(3.5,.5,12)]
        for i,(s,l,o) in enumerate(pat):
            if last and s>=3: continue
            add(B['bass'],growl(r+o,l*BEAT*.97,(136/60)*(2 if i%3 else 4),op),T+s*BEAT,.50)
    elif b<3:
        for q in range(4):                                      # heartbeat kick, filtered, rising roll
            if not(b==2 and q>=2): add(B['kick'],filt(kick,220+160*b,'low'),T+q*BEAT,.55)
        if b>=1:
            n=8 if b==1 else 16
            for q in range(n):
                if b==2 and q>=12: break
                add(B['drums'],snare,T+q*4*BEAT/n,.05+.022*q*(1 if b==2 else .6))
    t=tt(BAR*1.01);env=np.minimum(1,t/.05)*np.minimum(1,(t[-1]-t)/.05)
    p=sum(2*((hz(m-12)*d*t)%1)-1 for m in tri for d in(.994,1.,1.007))
    add(B['pad'],filt(p,2600 if on(b) else 1100,'low')*env,T,.040 if on(b) else .05)
E1_=A+E1;E2_=A+E2
for s,l,m in A: add(B['bell'],box(m+12),s*BEAT,.34)
for s,l,m in A[:8]: add(B['bell'],box(m+12),(s-8)*BEAT,.30)
for q in range(8): add(B['kick'],filt(kick,200,'low'),(q-8)*BEAT,.45)
t=tt(2*BAR);add(B['pad'],filt(sum(2*((hz(m-12)*d*t)%1)-1 for m in CH[0] for d in(.994,1.007)),900,'low')*np.minimum(1,t/.4)*np.minimum(1,(t[-1]-t)/.05),-2*BAR,.05)
for k,b in enumerate((3,7,11,15,20,24,30)):
    notes=E1_ if k%2==0 and b!=30 else E2_
    glide(notes,b*BAR,.34 if b>=7 else .22,2.6 if b<20 else 3.6)
    for s,l,m in notes:                                        # cowbell carries the earworm, with offbeat echoes
        if b==15 and s>=15: continue
        add(B['bell'],bell(m+12),(b*4+s)*BEAT,.40)
        if l>=1.5: add(B['bell'],bell(m+12,.2),(b*4+s+.75)*BEAT,.20); add(B['bell'],bell(m+24,.15),(b*4+s+1.25)*BEAT,.14)
nn=[n for n in E2_ if n[0]<7]
glide(nn,34*BAR,.34,3.6)
for s,l,m in nn: add(B['bell'],bell(m+12),(34*4+s)*BEAT,.42)
for b in(19,28):
    for s,l,m in A[:8]:
        if b==28 or s<3: add(B['bell'],box(m+12),(b*4+s)*BEAT,.40)
# transitions: riser, sub drop, crash + boom on every drop
for b,d in((3,2.75),(20,.85),(30,1.85)):
    t=tt(d*BAR);u=t/t[-1];add(B['fx'],filt(noise(t),1800,'high')*u**2.2,b*BAR-d*BAR-.0,.24)
    add(B['fx'],np.tanh(3*np.sin(2*np.pi*np.cumsum(180*2**(3*u))/SR))*u**2,b*BAR-d*BAR,.10)
    add(B['fx'],boom,b*BAR,.55)
for b in(3,7,11,15,20,24,30,34): add(B['fx'],crash,b*BAR,.30)
for b in(19,28): add(B['fx'],boom,b*BAR,.6)
K(36*BAR);add(B['fx'],boom,36*BAR,.9);add(B['fx'],crash,36*BAR,.4);add(B['bell'],bell(79,.6),36*BAR,.5)
g=np.ones(N);                                                   # hard gap right before each drop
for b in(3,20,30): i=int((b*BAR-.5*BEAT+OFF)*SR);j=int((b*BAR+OFF)*SR);g[i:j]=0
# ---- mix
sc=np.ones(N);x=tt(BEAT*.6)
for k in kicks:
    i=int(round((k+OFF)*SR));n=min(len(x),N-i);sc[i:i+n]=np.minimum(sc[i:i+n],np.clip((x[:n]-.02)/.13,0,1)**1.2)
for k in('bass','pad'): B[k]*=sc
B['lead']*=.55+.45*sc;B['bell']*=.75+.25*sc
t=tt(1.2);out=[];wet=B['lead']*.35+B['bell']*.6+B['pad']*.4+B['drums']*.10
for ch in range(2):
    ir=filt(rng.normal(size=len(t)),[400,8000],'band')*np.exp(-5*t);ir/=np.sqrt((ir**2).sum())
    d=int((.75 if ch else .5)*BEAT*SR);hi=B['lead']+B['bell'];echo=np.concatenate([np.zeros(d),hi[:-d]])*.18
    m=.95*B['kick']+1.15*B['drums']+.85*B['bass']+1.9*B['lead']+1.75*B['bell']+B['pad']+B['fx']+echo+.24*fftconvolve(wet,ir)[:N]
    lo=filt(m,140,'low');hi=m-lo
    out.append(.72*np.tanh(1.1*lo)+np.tanh(1.05*(hi+.12*filt(hi,1500,'high'))))   # split-band clipper keeps highs clean
y=np.stack(out,1)*g[:,None];y=np.tanh(1.0*y);y*=.62/np.abs(y).max()
f=int(.4*SR);y[-f:]*=np.linspace(1,0,f)[:,None]
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes())
