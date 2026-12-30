import numpy as np, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;B=.4;DUR=44.0;N=int(DUR*SR);rng=np.random.default_rng(3)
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
def full(b):return 24<=b<36 or 69<=b<87 or 93.5<=b<103
def half(b):return 5<=b<22 or 36<=b<43 or 87<=b<93.5
def slow(b):return False
def quiet(b):return b<5 or 43<=b<69 or b>=103
R=[30,30,33,29];mel=[66,66,None,66,69,None,66,None,73,None,72,None,69,None,66,65]
mel2=[78,78,None,78,81,None,85,None,84,None,81,None,78,77,78,None]
for i in range(110*4):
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
    m=(mel2 if 24<=b<44 or 73<=b<87 and int(b//4)%2 else mel)[i%16]
    if m and (F or (H and i%32<16)):
        y=bell(m+[0,0,3,-2][ch]*0);add('syn',t,y,.36 if F else .16)
        add('syn',t+B*.75,y,.09,(-.7,.7)[i%2])
for st in(5,14,22,24,27,29,36,39,69,73,83,93.5,98.5):
    for n in(54,57,61,65):
        d=.5;y=filt(saw(mid(n),d,(-14,0,14)),4200)*env(d,.002,.16);add('syn',st*B,y,.32)
sc=np.ones(N)
for i in range(110):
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
def pop(t0,f,g=.3):
    t=T(.22);add('fx',t0,np.sin(2*np.pi*np.cumsum(f*(1+.8*np.minimum(t/.05,1)))/SR)*np.exp(-t/.06),g)

def splash(t0,g,d=2.4):
    t=T(d);n=rng.standard_normal(len(t));y=filt(n,[200,5200],'band')*np.exp(-t/.45)*1.5+filt(n,260)*np.exp(-t/.25)*3+filt(rng.standard_normal(len(t)),3500,'high')*np.exp(-t/.7)*.35;add('fx',t0,np.tanh(y)*np.minimum(t/.004,1)*np.minimum((d-t)/.2,1),g)
def bub(t0,f,g,pan=0,d=.13):
    t=T(d);add('fx',t0,np.sin(2*np.pi*np.cumsum(f*(1+1.1*(t/d)**2))/SR)*np.sin(np.pi*t/d)**1.5,g,pan)
def bubs(a,e,n,g):
    for x in np.sort(rng.uniform(a,e,n)):bub(x,rng.uniform(180,620),g*rng.uniform(.3,1),rng.uniform(-.7,.7),rng.uniform(.06,.16))
def rumble(t0,d,g):
    n=int(d*SR);t=np.arange(n)/SR;y=filt(rng.standard_normal(n),[35,170],'band')*(1+.4*np.sin(2*np.pi*.4*t))+.35*np.sin(2*np.pi*41*t);add('fx',t0,y*np.minimum(t/.3,1)*np.minimum((d-t)/.02,1),g)
def tick(t0,g,f=2100):
    t=T(.05);add('fx',t0,np.sin(2*np.pi*f*t)*np.exp(-t/.007)+.5*np.sin(2*np.pi*f*.5*t)*np.exp(-t/.012),g)
def beep(t0,f,d,g):
    t=T(d);add('fx',t0,np.tanh(2*np.sin(2*np.pi*f*t))*np.minimum(t/.003,1)*np.minimum((d-t)/.01,1),g)

def rainfx(t0,d,g):
    n=int(d*SR);x=np.stack([filt(rng.standard_normal(n),[1800,9000],'band') for _ in(0,1)],1)+.8*np.stack([filt(rng.standard_normal(n),[200,900],'band') for _ in(0,1)],1);t=np.arange(n)/SR;e=np.minimum(t/.03,1)*np.minimum((d-t)/.03,1);add('fx',t0,x*e[:,None],g)
def horn2(t0,d,g,f0=1,f1=1,sh=1): # Hupe mit Doppler
    n=int(d*SR);t=np.arange(n)/SR;r=np.linspace(f0,f1,n);y=0
    for f in(415,523):
        p=np.cumsum(f*r)/SR;y=y+np.tanh(3*np.sin(2*np.pi*p))+.4*np.sin(4*np.pi*p)
    add('fx',t0,filt(y,[300,3600],'band')*np.minimum(t/.02,1)*np.minimum((d-t)/.02,1)*(.25+.75*(t/d)**2 if sh else 1),g)
def appr(t0,d,g,off=0,L=None): # Auto rast heran: Rauschen + Motor
    L=L or d;n=int(d*SR);t=(np.arange(n)/SR+off)/L;r=np.random.default_rng(4).standard_normal(int(L*SR)+9)[int(off*SR):int(off*SR)+n];y=filt(r,[200,3800],'band')*t**2.6*1.5+np.tanh(2*np.sin(2*np.pi*np.cumsum(150+90*t)/SR))*t**2*.6+np.sin(2*np.pi*np.cumsum(60*2**(3*t))/SR)*t**1.5*.45
    add('fx',t0,y*np.minimum(np.arange(n)[::-1]/SR/.004,1),g)
def rewind(t0,d,g):
    t=T(d);y=np.sin(2*np.pi*np.cumsum(500*2**(2.4*t/d)*(1+.12*np.sign(np.sin(2*np.pi*26*t))))/SR)*.5+filt(rng.standard_normal(len(t)),[1500,8000],'band')*(.5+.5*np.sign(np.sin(2*np.pi*19*t)));add('fx',t0,y*np.minimum(t/.05,1)*np.minimum((d-t)/.03,1),g)
def metal(t0,g):
    t=T(1.4);y=0
    for f in(173,311,467,702,1130,1890):y=y+np.sin(2*np.pi*f*(1+.004*rng.standard_normal())*t+rng.random()*6)*np.exp(-t/(.10+60/f))
    add('fx',t0,np.tanh(y+filt(rng.standard_normal(len(t)),[300,4500],'band')*np.exp(-t/.16)*4),g)

def sting(t0,d,g,up=1): # Horror-Streicher: dichtes Cluster, gleitet hoch
    t=T(d);y=0
    for k,m in enumerate((74,75,76,77,80,81)):
        f=mid(m+(k*.13))*2**(up*.5*np.minimum(t/d,1)*(k%2*.4+.3))*(1+.004*np.sin(2*np.pi*(6.1+k*.37)*t+k));y=y+((np.cumsum(f)/SR+k*.31)%1*2-1)
    y=filt(y,[500,6500],'band');add('fx',t0,np.tanh(y*.6)*np.minimum(t/.008,1)*np.minimum((d-t)/.05,1),g)
def beamhit(t0,g=.5): # Fernlicht: Klack + heller Schlag
    add('fx',t0,filt(impact(.8),2500),g);t=T(.5);add('fx',t0,(np.sin(2*np.pi*3100*t)+.6*np.sin(2*np.pi*4650*t))*np.exp(-t/.09),.12);add('fx',t0,filt(rng.standard_normal(len(t)),[1500,9000],'band')*np.exp(-t/.05),.3)
def heartb(x,g):
    for o,k in((0,1),(.17,.7)):add('fx',x+o,filt(hk(),150),g*k)
def drone(t0,d,g,f=49):
    n=int(d*SR);t=np.arange(n)/SR;y=np.sin(2*np.pi*f*t)*.6+np.sin(2*np.pi*f*1.503*t)*.3+np.sin(2*np.pi*f*2.12*t+2*np.sin(2*np.pi*.3*t))*.2+filt(rng.standard_normal(n),[60,260],'band')*.8;add('fx',t0,y*np.minimum(t/.3,1)*np.minimum((d-t)/.04,1),g)
def creak(t0,d,g):
    t=T(d);f=90+60*np.sin(2*np.pi*.9*t)+25*np.sin(2*np.pi*3.3*t);p=np.cumsum(f)/SR;y=((p%1)<.08)*1.-.08;add('fx',t0,filt(y,[500,3200],'band')*np.sin(np.pi*t/d)**1.2,g)
def breath(t0,d,g):
    t=T(d);add('fx',t0,filt(rng.standard_normal(len(t)),[700,3000],'band')*np.sin(np.pi*t/d)**2,g)
# Hook
drone(0,1.2,.20,55);engine(0,1.2,60,60,.10);heartb(.05,.7);heartb(.62,.8);creak(.45,.75,.35)
sting(1.2,.85,.42);add('fx',1.2,impact(1.2),1.2);crash(1.2,.35)
engine(2.0,6.8,72,84,.14);appr(3.6,1.9,.35);whoosh(1.95,.2,.3)
add('fx',2.0,impact(1),.8);add('fx',5.6,impact(1),.6);pop(5.62,420,.24);pop(6.38,620)
for k,n in enumerate((78,82,85,90)):
    t=T(.35);add('fx',6.92+k*.045,np.sin(2*np.pi*mid(n)*t)*np.exp(-t/.10),.2)
creak(7.0,1.0,.22);sting(7.5,.9,.06)
# Jagd
for x in(8.8,9.2,11.6,12.0,12.4,13.2,13.6):beamhit(x,.55)
horn2(8.9,.5,.12,1,1,0);engine(9.6,4.8,84,150,.26);engine(10.8,3.6,70,128,.24)
appr(10.8,.8,.6);appr(12.8,1.6,.7);horn2(13.2,.35,.18,1,1,0);horn2(13.65,.7,.2,1,1,0)
squeal(14.4,1.05,.24);add('fx',14.4,impact(1),.9)
t=T(1.1);add('fx',14.4,filt(rng.standard_normal(len(t)),[200,2500],'band')*np.exp(-t/.4),.4)
thud(15.62,.8);thud(16.2,.5)
for k in range(6):thud(16.6+k*.17,.45+.09*k)
sting(16.6,1.0,.12);add('fx',17.6,impact(1.1),1.1);thud(17.6,1.2);thud(17.72,1.0)
# Stille
for x in(18.05,20.0,21.2):thud(x,.10)
drone(17.9,8.5,.13)
x=18.3
while x<26.2:
    k=(x-18.3)/7.9;heartb(x,.35+.45*k);x+=1.0-.45*k
breath(19.55,.8,.08);breath(21.6,.7,.08);creak(23.0,1.5,.20);breath(25.4,.95,.20)
t=T(1.0);add('fx',25.35,(np.sin(2*np.pi*2637*t)+.8*np.sin(2*np.pi*2794*t))*np.exp(-t/.35),.05)
# RAUS
sting(26.4,1.15,.55);add('fx',26.4,impact(1.3),1.3);crash(26.4,.55)
whoosh(27.55,.2,.3);add('fx',27.6,impact(1),.8);creak(27.8,.9,.18)
for x in(29.2,29.8,30.4):beamhit(x,.6)
whoosh(30.35,.2,.25);engine(27.6,7.2,78,84,.12)
t=T(.3);add('fx',32.35,filt(rng.standard_normal(len(t)),[1200,9000],'band')*np.exp(-t/.07),.6)
add('fx',33.2,impact(1),1.0)
for k,n in enumerate((62,69,74,78,81)):
    t=T(1.3);add('fx',33.2+k*.03,np.sin(2*np.pi*mid(n)*t)*np.exp(-t/.5),.10)
whoosh(34.75,.18,.3)
def lock(t0,g,f=1):
    for o in(0,.07):
        t=T(.12);add('fx',t0+o,(np.sin(2*np.pi*420*f*t)+filt(rng.standard_normal(len(t)),[900,6000],'band'))*np.exp(-t/.018),g)
beep(37.75,1300,.07,.10);beep(37.86,1300,.07,.10)
for k in range(4):lock(37.9+k*.03,.35)
beep(39.4,1700,.09,.12);lock(39.5,.6,1.3)
# Schleife
drone(41.2,2.8,.20,55);engine(41.3,2.7,60,60,.10)
for x in(41.5,42.3,43.0,43.55):heartb(x,.6)
creak(42.9,1.0,.16)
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
wh=(tt>18.0)&(tt<26.0)|(tt>41.4);vo=np.where(wh,vo*.75,vo);act=(e>.012).astype(float);k=int(.18*SR);act=np.convolve(act,np.ones(k)/k,'same');act=np.clip(act*2,0,1);duck=1-.30*act
mrms=np.sqrt((music[int(9.6*SR):int(14*SR)]**2).mean());music*=.2/mrms
vw=rev(np.stack([vo,vo],1),.10)
gate=np.interp(tt,[0,1.99,2.0,8.68,8.7,8.79,8.8,14.38,14.4,15.59,15.6,17.18,17.2,27.58,27.6,41.18,41.2,DUR],[0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1,0,0]);gf=np.ones(N);vg=np.ones(N);music*=gate[:,None];fx*=gf[:,None];vw=np.where(wh[:,None],np.stack([vo,vo],1),vw)*vg[:,None]
mix=music*duck[:,None]+fx*(1-np.where(wh,.6,.35)*act)[:,None]+vw*1.02
mix=np.tanh(mix*.95)
wavfile.write('mix_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
wavfile.write('beat_raw.wav',SR,(np.tanh(music*1.3)*.9*32767).astype(np.int16))
for n,x in(('music',music*duck[:,None]),('fx',fx),('vo',vo[:,None])):print(n,[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+1.6)*SR)]**2).mean())+1e-6)),1) for a in np.arange(0,43,1.6)])
