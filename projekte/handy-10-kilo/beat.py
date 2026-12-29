import numpy as np, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;B=.4;DUR=35.2;N=int(DUR*SR);rng=np.random.default_rng(3)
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
def full(b):return 3<=b<27 or 53<=b<79
def half(b):return 79<=b<86
def slow(b):return False
def quiet(b):return b<3 or 27<=b<53 or b>=86
R=[30,30,33,29];mel=[66,66,None,66,69,None,66,None,73,None,72,None,69,None,66,65]
mel2=[78,78,None,78,81,None,85,None,84,None,81,None,78,77,78,None]
for i in range(88*4):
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
    m=(mel2 if 65<=b<86 and int(b//4)%2 else mel)[i%16]
    if m and (F or (H and i%32<16)):
        y=bell(m+[0,0,3,-2][ch]*0);add('syn',t,y,.36 if F else .16)
        add('syn',t+B*.75,y,.09,(-.7,.7)[i%2])
for st in(3,16,53,65,72,83):
    for n in(54,57,61,65):
        d=.5;y=filt(saw(mid(n),d,(-14,0,14)),4200)*env(d,.002,.16);add('syn',st*B,y,.32)
sc=np.ones(N)
for i in range(88):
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
def thud(t0,g):
    t=T(.35);add('fx',t0,np.tanh(3*np.sin(2*np.pi*np.cumsum(55+160*np.exp(-t/.02))/SR))*np.exp(-t/.09),g)

def crash(t0,g):
    add('fx',t0,glass(1.8),.75*g);add('fx',t0,impact(1.2),1.25*g);t=T(.5);add('fx',t0,np.tanh(filt(rng.standard_normal(len(t)),[90,2600],'band')*6)*np.exp(-t/.11),.55*g)
crash(1.2,1);crash(10.8,1.15);crash(21.2,1)
def pop(t0,f,g=.3):
    t=T(.22);add('fx',t0,np.sin(2*np.pi*np.cumsum(f*(1+.8*np.minimum(t/.05,1)))/SR)*np.exp(-t/.06),g)

# Handy brummt, Anflug
def buzz(t0,d,g):
    t=T(d);y=np.sign(np.sin(2*np.pi*165*t))*.6+np.sin(2*np.pi*330*t);add('fx',t0,filt(y,[120,1500],'band')*(.7+.3*np.sin(2*np.pi*33*t))*np.minimum(t/.01,1)*np.minimum((d-t)/.02,1),g)
buzz(.0,.32,.20);buzz(.48,.36,.24);buzz(34.45,.4,.16);buzz(34.95,.25,.2)
def up(t0,d,off,L,g): # Riser, laeuft ueber die Schleife weiter
    n=int(L*SR);t=np.arange(n)/SR/L;f=80*2**(3.6*t);y=np.tanh(2*np.sin(2*np.pi*np.cumsum(f)/SR))*t**1.5+filt(np.random.default_rng(9).standard_normal(n),[300,5000],'band')*t**2*1.3;a=int(off*SR);y=y[a:a+int(d*SR)];add('fx',t0,y*np.minimum(np.arange(len(y))[::-1]/SR/.006,1),g)
up(34.4,.8,0,2.0,.5);up(0,1.2,.8,2.0,.5)
for x in(.0,.4,.8):add('fx',x,hk(),.75)
for x in(34.4,34.8):add('fx',x,hk(),.5)
pop(4.02,420,.24);pop(4.92,620)
for k,n in enumerate((78,82,85,90)):
    t=T(.35);add('fx',5.62+k*.045,np.sin(2*np.pi*mid(n)*t)*np.exp(-t/.10),.2)
for t0 in(2.8,7.0,7.55,9.2,10.1,22.8,24.75,27.15,28.0,31.6):whoosh(t0,.18,.32)
for t0 in(2.0,2.8,7.6,9.25,18.8,19.6,20.4,22.8,24.8,27.2,28.0):thud(t0,.5)
for t0,g in((4.0,.6),(6.4,.9),(23.6,.85),(26.0,.7),(26.4,1.1),(28.8,1.0),(30.8,1.35),(31.6,.8),(33.2,.8)):add('fx',t0,impact(1),g)
for t0,g in((23.6,.25),(26.4,.5),(30.8,.4)): # Aufschlag auf der Wippe
    t=T(.7);add('fx',t0,(np.sin(2*np.pi*147*t)+.6*np.sin(2*np.pi*391*t)+.4*np.sin(2*np.pi*633*t))*np.exp(-t/.16),g*.5)
for t0,d in((23.15,.45),(25.95,.45),(30.35,.45)):whoosh(t0+d,d,.3)
# Elefant troetet
d=.75;t=T(d);f=(300+260*np.sin(np.pi*np.minimum(t/d*1.15,1)))*(1+.02*np.sin(2*np.pi*38*t));y=np.tanh(3*np.sin(2*np.pi*np.cumsum(f)/SR)+1.5*np.sin(4*np.pi*np.cumsum(f)/SR));add('fx',30.86,filt(y,[350,4200],'band')*np.minimum(t/.05,1)*np.minimum((d-t)/.2,1),.10)
# Gurt klickt
for x,f in((33.2,2600),(33.27,3900)):
    t=T(.08);add('fx',x,(np.sin(2*np.pi*f*t)+filt(rng.standard_normal(len(t)),2500,'high'))*np.exp(-t/.010),.55)
engine(2.0,2.0,70,80,.14);engine(6.4,4.4,78,112,.22);engine(24.8,1.2,84,90,.16);engine(27.2,1.6,84,92,.16);squeal(10.1,.68,.10)
d=1.0;add('fx',9.8,noise_sweep(d,200,9000)*np.minimum((d-T(d))/.01,1),.34)
# Stille: Herzschlag, Wasser gluckst, Splitter klirren
x=13.6
while x<20.9:
    k=min(1,(x-13.6)/7)
    for o,g in((0,.30+.32*k),(.17-.05*k,.2+.2*k)):add('fx',x+o,filt(hk(),130+60*k),g)
    x+=.95-.5*k
for x in(15.0,15.32,15.9,16.3,16.75,17.4,18.3):
    t=T(.16);add('fx',x,np.sin(2*np.pi*np.cumsum(230+420*(t/.16)**2)/SR)*np.sin(np.pi*t/.16)**2,.13)
for x in(13.7,14.05,14.2,14.5):
    t=T(.5);add('fx',x,np.sin(2*np.pi*(3900+700*np.sin(x*9))*t)*np.exp(-t/.12),.05,.4*np.sin(x*7))
d=2.4;add('fx',18.8,noise_sweep(d,120,7000)*np.minimum((d-T(d))/.01,1),.36)
for j in range(8):add('drum',(77+j/4)*B,snare(),.10+.04*j)
D1=18.4;tt=np.arange(N)/SR
# Hall
ir=rng.standard_normal((int(1.3*SR),2))*np.exp(-T(1.3)/.32)[:,None];ir=np.stack([filt(ir[:,k],[300,7000],'band') for k in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
def rev(x,g):return x+g*np.stack([fftconvolve(x[:,k],ir[:,k])[:N] for k in(0,1)],1)
music=bus['drum']*.62+rev(bus['bass'],.0)*.62+rev(bus['syn'],.28)*.95;fx=rev(bus['fx'],.16)*.7
# Stimme
sr,v=wavfile.read('vo/all.wav');v=v/32768
vo=np.zeros(N)
for a,b,d in json.load(open('segs.json')):
    x=v[int(a*SR):int(b*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f);i=int(d*SR);n=min(len(x),N-i);vo[i:i+n]+=x[:n]
vo=filt(vo,65,'high');vo=vo+.35*filt(vo,3500,'high',1)
e=np.sqrt(np.maximum(filt(vo**2,12,'low',1),0));vo=vo*(np.maximum(e,1e-4)/.12)**-.35*(e>.004)
r=np.sqrt((vo[np.abs(vo)>.01]**2).mean());vo*=.2/r
wh=(tt>11.9)&(tt<16.95);vo=np.where(wh,vo*.75,vo);act=(e>.012).astype(float);k=int(.18*SR);act=np.convolve(act,np.ones(k)/k,'same');act=np.clip(act*2,0,1);duck=1-.30*act
mrms=np.sqrt((music[int(20*SR):int(29*SR)]**2).mean());music*=.2/mrms
vw=rev(np.stack([vo,vo],1),.10)
gate=np.interp(tt,[0,1.19,1.2,10.79,10.8,21.19,21.2,34.38,34.41,DUR],[0,0,1,1,0,0,1,1,0,0]);gf=np.interp(tt,[0,11.35,11.5,13.4,13.5,DUR],[1,1,0,0,1,1]);vg=np.interp(tt,[0,11.35,11.45,11.9,11.95,DUR],[1,1,0,0,1,1]);music*=gate[:,None];fx*=gf[:,None];vw=np.where(wh[:,None],np.stack([vo,vo],1),vw)*vg[:,None]
mix=music*duck[:,None]+fx*(1-np.where(wh,.6,.35)*act)[:,None]+vw*1.02
mix=np.tanh(mix*.95)
wavfile.write('mix_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
wavfile.write('beat_raw.wav',SR,(np.tanh(music*1.3)*.9*32767).astype(np.int16))
for n,x in(('music',music*duck[:,None]),('fx',fx),('vo',vo[:,None])):print(n,[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+1.6)*SR)]**2).mean())+1e-6)),1) for a in np.arange(0,32,1.6)])
