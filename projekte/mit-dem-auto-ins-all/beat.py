import numpy as np, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;B=.4;DUR=32.8;N=int(DUR*SR);rng=np.random.default_rng(3)
def T(d):return np.arange(int(d*SR))/SR
def filt(x,f,k='low',o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
bus={k:np.zeros((N,2)) for k in('drum','bass','syn','fx')}
def add(b,t,x,g=1,pan=0):
    i=int(round(t*SR));
    if x.ndim==1:x=np.stack([x*np.sqrt((1-pan)/2)*1.414,x*np.sqrt((1+pan)/2)*1.414],1)
    if i<0:x=x[-i:];i=0
    n=min(len(x),N-i)
    if n>0:bus[b][i:i+n]+=x[:n]*g
def saw(f,d,det=(0,),ph=None):
    t=T(d);y=0
    for c in det:
        q=f*2**(c/1200);p=(t*q+rng.random())%1;dt=q/SR;w=2*p-1
        a=p<dt;w[a]-=(2*(p[a]/dt)-(p[a]/dt)**2-1);a=p>1-dt;z=(p[a]-1)/dt;w[a]-=z*z+2*z+1
        y=y+w
    return y/len(det)
def mid(n):return 440*2**((n-69)/12)
def env(d,a,dec):t=T(d);return np.minimum(t/a,1)*np.exp(-t/dec)*np.minimum((d-t)/.005,1)
def kick(p=1):
    t=T(.32);f=47+150*np.exp(-t/.022)+60*np.exp(-t/.006);y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.13);y+=filt(rng.standard_normal(len(t)),3000,'high')*np.exp(-t/.003)*.25;return np.tanh(y*1.9)*p*np.minimum((.32-t)/.01,1)
def clap():
    t=T(.3);n=filt(rng.standard_normal(len(t)),[900,6500],'band');e=sum(np.where(t>=o,np.exp(-(t-o)/.009),0) for o in(0,.011,.022))+np.where(t>=.03,np.exp(-(t-.03)/.075),0)*.8;return n*e
def hat(d=.035):
    t=T(d*5);return filt(rng.standard_normal(len(t)),8000,'high')*np.exp(-t/d)
def noise_sweep(d,f0,f1,up=True):
    n=rng.standard_normal(int(d*SR));out=np.zeros(len(n));K=64;L=len(n)//K+1;st=None
    from scipy.signal import sosfilt as sf
    zi=None
    for k in range(K):
        s=slice(k*L,min((k+1)*L,len(n)));c=f0*(f1/f0)**(k/K);so=butter(2,[c*.6,min(c*1.6,22000)],'band',fs=SR,output='sos')
        if zi is None:zi=np.zeros((so.shape[0],2))
        out[s],zi=sf(so,n[s],zi=zi)
    t=np.linspace(0,1,len(n));return out*(t**2 if up else (1-t)**2)
def impact(g=1):
    t=T(1.8);f=38+70*np.exp(-t/.09);y=np.tanh(1.6*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.5));y+=filt(rng.standard_normal(len(t)),500)*np.exp(-t/.25)*.9;return y*g*np.minimum((1.8-t)/.2,1)
def glass(d=2.2):
    n=int(d*SR);out=np.zeros((n,2));t=T(d);b=filt(rng.standard_normal(n),2500,'high')*np.exp(-t/.09)*1.1+filt(rng.standard_normal(n),5000,'high')*np.exp(-t/.4)*.22
    out+=b[:,None]
    for k in range(150):
        s=rng.exponential(.38);
        if s>d-.35:continue
        q=T(.32);f=rng.uniform(2300,9500);y=(np.sin(2*np.pi*f*q)+.5*np.sin(2*np.pi*f*1.47*q))*np.exp(-q/rng.uniform(.012,.07))*rng.uniform(.05,.3)*np.exp(-s*.9);i=int(s*SR);p=rng.uniform(0,1);out[i:i+len(q),0]+=y*(1-p);out[i:i+len(q),1]+=y*p
    return out

rng=np.random.default_rng(5)
def hk(p=1): # verzerrte Kick
    t=T(.36);f=46+230*np.exp(-t/.016)+45*np.exp(-t/.07);y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.17);y=np.tanh(y*4.2)*.8;y+=filt(rng.standard_normal(len(t)),4000,'high')*np.exp(-t/.0025)*.35;return y*p*np.minimum((.36-t)/.02,1)
def bell(n,d=.3): # Cowbell
    t=T(d);f=mid(n);y=0
    for c,a in((1,1),(1.504,.75)):
        for h in(1,3,5,7):
            if f*c*h<16000:y=y+a*np.sin(2*np.pi*f*c*h*t)/h
    y=np.tanh(filt(y,[450,7500],'band')*2.2)*(np.exp(-t/.10)*.8+np.exp(-t/.018)*.5);return y*np.minimum(t/.001,1)*np.minimum((d-t)/.01,1)
def snare():
    t=T(.25);return np.tanh((filt(rng.standard_normal(len(t)),[1200,9000],'band')*np.exp(-t/.07)*1.5+np.sin(2*np.pi*(190+90*np.exp(-t/.01))*t)*np.exp(-t/.05))*1.5)
def full(b):return b<20 or 42<=b<57.5 or 73<=b<82
def half(b):return 31<=b<39 or 69<=b<73
def slow(b):return False
def quiet(b):return 20<=b<31 or 39<=b<42 or 57.5<=b<69
R=[33,33,29,31];mel=[69,None,72,None,76,None,74,72,None,69,None,72,71,None,68,None]
mel2=[81,None,84,None,88,None,86,84,None,81,84,86,88,None,86,83]
for i in range(82*4):
    b=i/4;t=b*B;ch=int(b//4)%4;k=i%4
    if quiet(b):continue
    F=full(b);H=half(b)
    if k==0:
        if F:add('drum',t,hk(),1.0)
        elif H:add('drum',t,hk(),.72)
        elif int(b)%2==1:add('drum',t,filt(hk(),500),.7)
        if (F or H) and int(b)%2==1:add('drum',t,snare(),.42 if F else .28)
    if F and (i%16 in(7,14) or (i//4%16>=14 and k==2)):add('drum',t,hk(),.6)
    if F or H:
        add('drum',t,hat(.012+(k==2)*.05),(.34 if k==2 else .16)*(1 if F else .6),.3*(-1)**i)
    elif b>=17:add('drum',t,hat(.010),.08+.10*(b-17)/7,.3*(-1)**i)
    if F or H:
        d=B/4*.98;f=mid(R[ch]+(12 if i%16 in(6,11) else 0));y=(np.sin(2*np.pi*f*T(d))+saw(f*2,d,(-9,9))*.8+saw(f,d)*.5);y=np.tanh(filt(y,(1900 if F else 700)*(1+.5*np.sin(i*.8)))*3)*env(d,.002,.2)
        if k:add('bass',t,y,.40 if F else .30)
    m=(mel2 if 50<=b<82 and int(b//4)%2 else mel)[i%16]
    if m and (F or (H and i%32<16)):
        y=bell(m+[0,0,3,-2][ch]*0);add('syn',t,y,.36 if F else .16)
        add('syn',t+B*.75,y,.09,(-.7,.7)[i%2])
for st in(0,8,42,45.75,53,73):
    for n in(57,60,64,68):
        d=.5;y=filt(saw(mid(n),d,(-14,0,14)),4200)*env(d,.002,.16);add('syn',st*B,y,.32)
sc=np.ones(N)
for i in range(82):
    if quiet(i) or slow(i):continue
    s=int(i*B*SR);x=T(B)[:max(0,min(int(B*SR),N-s))];sc[s:s+len(x)]=1-.8*np.exp(-x/.08)
bus['bass']*=sc[:,None];bus['syn']*=(.35+.65*sc)[:,None]
def whoosh(t,d,g=.5,up=True):add('fx',t-(d if up else 0),noise_sweep(d,300,7000) if up else noise_sweep(d,7000,300,False),g)
def engine(t0,d,f0,f1,g,slow=None):
    t=T(d);f=np.linspace(f0,f1,len(t))*(1+.012*np.sin(2*np.pi*5.3*t))
    m=np.ones(len(t)) if slow is None else np.interp(t+t0,slow[0],slow[1]);p=2*np.pi*np.cumsum(f*m)/SR
    y=sum(np.sin(p*k+k)*a for k,a in((.5,.5),(1,1),(1.5,.35),(2,.6),(3,.4),(4,.25),(6,.12)));y=np.tanh(y*.9)
    n=filt(rng.standard_normal(len(t)),[180,1100],'band')*1.3*m
    add('fx',t0,(filt(y,900)*.5+n*.5)*np.minimum(t/.03,1)*np.minimum((d-t)/.12,1)*np.sqrt(m),g)
def squeal(t0,d,g):
    t=T(d);f=1050-160*t/d+18*np.sin(2*np.pi*31*t);p=2*np.pi*np.cumsum(f)/SR;y=np.sin(p)+.6*np.sin(2.01*p)+.35*np.sin(3.02*p);y=y*(.7+.3*filt(rng.standard_normal(len(t)),60)*6)+filt(rng.standard_normal(len(t)),[900,4000],'band')*.9;add('fx',t0,y*np.minimum(t/.05,1)*np.minimum((d-t)/.12,1),g)

def windfx(t0,d,v0,v1,g): # Fahrtwind, wird mit Tempo lauter und heller
    n=int(d*SR);x=rng.standard_normal(n);lo=filt(x,[250,900],'band');hi=filt(x,[900,5200],'band');k=np.linspace(v0,v1,n);tt=np.arange(n)/SR;y=lo*k*1.3+hi*k**2*1.2;y*=1+.25*np.sin(2*np.pi*(3+4*k)*tt);y+=.10*k**2*np.sin(2*np.pi*np.cumsum(420+650*k)/SR);add('fx',t0,y*np.minimum(tt/.03,1)*np.minimum((d-tt)/.015,1),g)

def windfx(t0,d,v0,v1,g): # Fahrtwind, wird mit Tempo lauter und heller
    n=int(d*SR);x=rng.standard_normal(n);lo=filt(x,[250,900],'band');hi=filt(x,[900,5200],'band');k=np.linspace(v0,v1,n);tt=np.arange(n)/SR;y=lo*k*1.3+hi*k**2*1.2;y*=1+.25*np.sin(2*np.pi*(3+4*k)*tt);y+=.10*k**2*np.sin(2*np.pi*np.cumsum(420+650*k)/SR);add('fx',t0,y*np.minimum(tt/.03,1)*np.minimum((d-tt)/.015,1),g)

add('fx',0,glass(1.8),.6);add('fx',0,impact(1),.8)
for t0,g in((12.4,1.15),(16.8,.85),(17.85,.6),(18.3,.6),(21.2,.85),(22.45,.7),(26.3,.5),(29.2,.9),(30.5,.8)):add('fx',t0,impact(1),g)
for t0 in(1.1,2.45,3.2,4.0,5.05,5.85,7.28,14.55,15.15,19.1,19.9,20.6,28.4,31.65,32.35):whoosh(t0,.18,.32)
def thud(t0,g):
    t=T(.35);add('fx',t0,np.tanh(3*np.sin(2*np.pi*np.cumsum(55+160*np.exp(-t/.02))/SR))*np.exp(-t/.09),g)
for t0 in(13.9,14.55,15.6,16.0,16.4):thud(t0,.5)
engine(1.1,6.9,92,150,.2);engine(18.3,1.6,96,110,.18);engine(31.25,1.55,100,124,.24)
windfx(1.1,6.88,.35,1.5,.32)
t=T(3.0);add('fx',4.98,np.sin(2*np.pi*np.cumsum(180*2**(2.2*(t/3.0)**1.5))/SR)*.14*(t/3.0)**1.5*np.minimum((3.0-t)/.01,1),.8)
def jet(t0,d,g): # Flugzeug zieht vorbei
    t=T(d);n=filt(rng.standard_normal(len(t)),[200,2400],'band')+.5*np.sin(2*np.pi*np.cumsum(np.linspace(900,520,len(t)))/SR);add('fx',t0,n*np.exp(-((t-d*.45)/(d*.22))**2),g,-.4)
jet(5.8,1.4,.34)
def warp(t0,d,g): # Beschleunigung ins All
    t=T(d);k=t/d;y=filt(saw(1,d) if 0 else np.sin(2*np.pi*np.cumsum(60*2**(3.6*k))/SR)+.5*np.sin(2*np.pi*np.cumsum(90.5*2**(3.6*k))/SR),6000);add('fx',t0,(np.tanh(y*1.5)*.5+noise_sweep(d,250,9000)*.8)*k**.8*np.minimum((d-t)/.02,1),g)
warp(16.85,1.0,.34);warp(21.25,1.2,.36);warp(29.25,1.25,.40)
# --- Weltall: erst nichts, dann ganz tiefer Ton
t=T(1.75);add('fx',10.65,(np.sin(2*np.pi*55*t)+.6*np.sin(2*np.pi*55.7*t)+.3*np.sin(2*np.pi*82.4*t))*np.minimum(t/.9,1)*np.minimum((1.75-t)/.02,1),.16)
d=1.1;add('fx',11.3,noise_sweep(d,200,9000)*np.minimum((d-T(d))/.01,1),.40)
# --- Countdown, Riser
for k in range(3):
    t=T(.2);add('fx',15.6+k*B,(np.sin(2*np.pi*1760*t)+.4*np.sin(2*np.pi*3520*t))*np.exp(-t/.05),.28);add('fx',15.6+k*B,hk(),.4)
d=1.5;add('fx',15.3,noise_sweep(d,300,11000)*np.minimum((d-T(d))/.03,1),.26);d=.9;add('fx',20.3,noise_sweep(d,300,11000)*np.minimum((d-T(d))/.03,1),.26);d=1.5;add('fx',27.7,noise_sweep(d,300,11000)*np.minimum((d-T(d))/.03,1),.26);d=1.5;add('fx',31.3,noise_sweep(d,300,11000)*np.minimum((d-T(d))/.03,1),.26)
# --- 1855: Zurückspulen, Filmprojektor, verstimmtes Klavier
t=T(1.2);add('fx',23.1,np.sin(2*np.pi*np.cumsum(1500*2**(-2.6*t/1.2)*(1+.12*np.sign(np.sin(2*np.pi*22*t))))/SR)*np.minimum((1.2-t)/.05,1),.10);add('fx',23.0,noise_sweep(.5,8000,200,False),.45)
for i in range(int(4.5*20)):
    x=filt(rng.standard_normal(int(.012*SR)),[1200,5000],'band')*np.exp(-T(.012)[:int(.012*SR)]/.003);add('fx',23.05+i/20,x,.16 if i%2 else .10)
def piano(t0,n,g,d=.5):
    t=T(d);y=0
    for c in(-9,8):
        f=mid(n)*2**(c/1200);y=y+sum(np.sin(2*np.pi*f*h*t*(1+.0004*h*h))*np.exp(-t*(4+2.2*h))/h for h in range(1,7))
    add('fx',t0,filt(y,[250,3600],'band')*np.minimum(t/.002,1)*np.minimum((d-t)/.02,1),g)
for i in range(11):
    t0=23.2+i*.4
    piano(t0,(45,40)[i%2],.26)
    for n in(57,60,64):piano(t0+.2,n,.13,.25)
for i,n in enumerate((76,75,76,72,69,None,72,76,74,71,68,None,71,74,72,69,69,None,81,80,81)):
    if n:piano(23.2+i*.2,n,.24,.4)
# ---
for j in range(8):add('drum',(80+j/4)*B,snare(),.12+.04*j)
for j in range(16):add('drum',(16+j/4)*B,snare(),.05+.018*j)
for j in range(12):
    t=T(.07);add('fx',31.62+j*.045,np.sin(2*np.pi*(500+90*j)*t)*np.exp(-t/.02),.14)
D1=18.4;tt=np.arange(N)/SR
# Hall
ir=rng.standard_normal((int(1.3*SR),2))*np.exp(-T(1.3)/.32)[:,None];ir=np.stack([filt(ir[:,k],[300,7000],'band') for k in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
def rev(x,g):return x+g*np.stack([fftconvolve(x[:,k],ir[:,k])[:N] for k in(0,1)],1)
music=bus['drum']*.62+rev(bus['bass'],.0)*.62+rev(bus['syn'],.28)*.95;fx=rev(bus['fx'],.16)*.7
# Stimme
sr,v=wavfile.read('vo/a.wav');v=v/32768
vo=np.zeros(N)
for a,b,d in json.load(open('segs.json')):
    x=v[int(a*SR):int(b*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f);i=int(d*SR);n=min(len(x),N-i);vo[i:i+n]+=x[:n]
vo=filt(vo,65,'high');vo=vo+.35*filt(vo,3500,'high',1)
e=np.sqrt(np.maximum(filt(vo**2,12,'low',1),0));vo=vo*(np.maximum(e,1e-4)/.12)**-.35*(e>.004)
r=np.sqrt((vo[np.abs(vo)>.01]**2).mean());vo*=.2/r
wh=(tt>8.02)&(tt<12.3);vo=np.where(wh,vo*.62,vo);act=(e>.012).astype(float);k=int(.18*SR);act=np.convolve(act,np.ones(k)/k,'same');act=np.clip(act*2,0,1);duck=1-.30*act
mrms=np.sqrt((music[int(1*SR):int(7*SR)]**2).mean());music*=.2/mrms
vw=rev(np.stack([vo,vo],1),.10)
gate=np.interp(tt,[0,7.985,8.0,12.38,12.39,DUR],[1,1,0,0,1,1]);gf=np.interp(tt,[0,7.985,8.0,10.6,10.65,DUR],[1,1,0,0,1,1]);vg=np.interp(tt,[0,7.98,8.0,8.05,8.8,8.9,9.62,9.66,DUR],[1,1,0,1,1,0,0,1,1]);music*=gate[:,None];fx*=gf[:,None];vw=np.where(wh[:,None],np.stack([vo,vo],1),vw)*vg[:,None]
mix=music*duck[:,None]+fx*(1-np.where(wh,.6,.35)*act)[:,None]+vw*1.02
mix=np.tanh(mix*.95)
wavfile.write('mix_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
wavfile.write('beat_raw.wav',SR,(np.tanh(music*1.3)*.9*32767).astype(np.int16))
for n,x in(('music',music*duck[:,None]),('fx',fx),('vo',vo[:,None])):print(n,[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+1.6)*SR)]**2).mean())+1e-6)),1) for a in np.arange(0,32,1.6)])
