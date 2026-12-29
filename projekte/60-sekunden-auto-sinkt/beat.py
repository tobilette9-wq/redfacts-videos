import numpy as np, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;B=.4;DUR=45.6;N=int(DUR*SR);rng=np.random.default_rng(3)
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
def full(b):return 3<=b<19.5 or 38<=b<61 or 96<=b<111.5
def half(b):return 19.5<=b<38 or 61<=b<67
def slow(b):return False
def quiet(b):return b<3 or 67<=b<96 or b>=111.5
R=[30,30,33,29];mel=[66,66,None,66,69,None,66,None,73,None,72,None,69,None,66,65]
mel2=[78,78,None,78,81,None,85,None,84,None,81,None,78,77,78,None]
for i in range(114*4):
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
    m=(mel2 if 46<=b<61 or 104<=b<112 and int(b//4)%2 else mel)[i%16]
    if m and (F or (H and i%32<16)):
        y=bell(m+[0,0,3,-2][ch]*0);add('syn',t,y,.36 if F else .16)
        add('syn',t+B*.75,y,.09,(-.7,.7)[i%2])
for st in(3,12,22,25,28,39,49,55,96,104):
    for n in(54,57,61,65):
        d=.5;y=filt(saw(mid(n),d,(-14,0,14)),4200)*env(d,.002,.16);add('syn',st*B,y,.32)
sc=np.ones(N)
for i in range(114):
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
# Fallen
def fallw(t0,d,off,g):
    L=2.2;n=int(L*SR);t=np.arange(n)/SR/L;y=filt(np.random.default_rng(9).standard_normal(n),[300,4500],'band')*t**1.7*1.6+np.tanh(2*np.sin(2*np.pi*np.cumsum(900*2**(-1.7*t))/SR))*t*.16;a=int(off*SR);y=y[a:a+int(d*SR)];add('fx',t0,y*np.minimum(np.arange(len(y))[::-1]/SR/.005,1),g)
fallw(44.6,1.0,0,.6);fallw(0,1.2,1.0,.6);engine(44.6,1.0,95,120,.18);engine(0,1.2,120,140,.18)
for x in(0,.4,.8):add('fx',x,hk(),.8)
for x in(44.6,44.8,45.2):add('fx',x,hk(),.5)
splash(1.2,1.0);add('fx',1.2,impact(1.2),1.3);t=T(.5);add('fx',1.2,np.tanh(filt(rng.standard_normal(len(t)),[90,2600],'band')*6)*np.exp(-t/.10),.45);bubs(1.8,7.8,45,.12);rumble(1.4,25.4,.20)
x=2.4
while x<26.6:tick(x,.20 if x<20 else .28);x+=.4
# Warnton im Auto
for x in(3.6,4.0,4.4,24.4,24.8,25.2,25.6):beep(x,1175,.12,.045)
pop(4.82,420,.24);pop(5.72,620)
for k,n in enumerate((78,82,85,90)):
    t=T(.35);add('fx',6.42+k*.045,np.sin(2*np.pi*mid(n)*t)*np.exp(-t/.10),.2)
# Auswahl, Countdown, falsch
for t0 in(8.8,10.0,11.2):whoosh(t0,.18,.35);thud(t0,.7)
for t0,f in((12.8,440),(13.6,440),(14.4,587)):beep(t0,f,.22,.13);add('fx',t0,impact(1),.6)
d=2.2;add('fx',12.9,noise_sweep(d,200,8000)*np.minimum((d-T(d))/.01,1),.26)
for t0 in(15.6,19.6):
    d=.5;y=filt(saw(mid(42),d,(-15,0,15))+saw(mid(43),d,(-12,12)),2600);t=T(d);add('fx',t0,np.tanh(y*2)*np.exp(-t/.28)*np.minimum((d-t)/.02,1),.34);thud(t0,.9);thud(t0+.09,.7)
beep(22.62,988,.10,.10);beep(22.74,1319,.22,.10)
t=T(.8);add('fx',22.65,filt(saw(118,.8,(-5,5)),900)*np.minimum(t/.05,1)*np.minimum((.8-t)/.08,1),.13)
for t0 in(2.4,3.6,7.8,15.2,16.2,18.8,20.2,22.0,22.6,23.5,24.4):whoosh(t0,.18,.3)
for t0,g in((4.8,.6),(16.2,.8),(17.3,.8),(20.2,.6),(22.0,.7)):add('fx',t0,impact(1),g)
t=T(1.6);add('fx',16.6,filt(saw(52,1.6,(-20,0,17))*(1+.5*np.sin(2*np.pi*6*t)),420)*np.sin(np.pi*t/1.6),.45)
# Strom faellt aus: Britzeln, Absacken
for x in(25.85,26.05,26.3,26.5,26.62):
    t=T(.07);add('fx',x,filt(rng.standard_normal(len(t)),2500,'high')*np.exp(-t/.02)*np.sign(np.sin(2*np.pi*100*t)),.4)
t=T(.45);add('fx',26.74,np.tanh(2*np.sin(2*np.pi*np.cumsum(420*np.exp(-t/.13))/SR))*np.minimum((.45-t)/.05,1),.35)
# Stille: Tiefe, Herz, Tropfen, Metall
rumble(28.0,9.55,.13)
x=28.4
while x<37.3:
    k=(x-28.4)/9
    for o,g in((0,.28+.34*k),(.17-.05*k,.18+.24*k)):add('fx',x+o,filt(hk(),120+60*k),g)
    x+=1.0-.52*k
bubs(28.6,37.0,22,.10)
for x,f in((29.9,310),(32.4,265),(35.95,285)):
    d=.9;t=T(d);add('fx',x,np.sin(2*np.pi*np.cumsum(f*(1-.18*t/d)+9*np.sin(2*np.pi*7*t))/SR)*np.sin(np.pi*t/d)**2,.05)
# Einatmen
d=.95;t=T(d);add('fx',36.55,filt(rng.standard_normal(len(t)),[900,4200],'band')*np.sin(np.pi*(t/d)**1.4)**1.5,.13)
# Scheibe bricht, Wasser schiesst rein
crash(37.6,1.1);splash(37.62,.9,1.6);bubs(37.7,41.6,90,.17);rumble(37.8,3.8,.30)
d=1.9;add('fx',39.7,noise_sweep(d,150,9000)*np.minimum((d-T(d))/.01,1),.38)
for x in(38.4,39.0,39.8):add('fx',x,impact(1),.6)
splash(41.6,.85,1.8);add('fx',41.6,impact(1),1.0)
d=.7;t=T(d);add('fx',41.75,filt(rng.standard_normal(len(t)),[700,3800],'band')*np.sin(np.pi*np.minimum(1,(t/d)**.6))**1.2,.30)
for t0 in(42.0,44.0):whoosh(t0,.18,.35);thud(t0,.8)
t=T(.6);add('fx',42.0,(np.sin(2*np.pi*2350*t)+.5*np.sin(2*np.pi*3710*t))*np.exp(-t/.14),.08)
for j in range(8):add('drum',(65+j/4)*B,snare(),.08+.04*j)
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
wh=(tt>27.9)&(tt<37.5);vo=np.where(wh,vo*.75,vo);act=(e>.012).astype(float);k=int(.18*SR);act=np.convolve(act,np.ones(k)/k,'same');act=np.clip(act*2,0,1);duck=1-.30*act
mrms=np.sqrt((music[int(15.6*SR):int(24*SR)]**2).mean());music*=.2/mrms
vw=rev(np.stack([vo,vo],1),.10)
gate=np.interp(tt,[0,1.19,1.2,26.78,26.82,38.39,38.4,44.58,44.61,DUR],[0,0,1,1,0,0,1,1,0,0]);gf=np.interp(tt,[0,27.19,27.2,28.0,28.05,DUR],[1,1,0,0,1,1]);vg=np.interp(tt,[0,27.4,27.45,27.95,27.99,DUR],[1,1,0,0,1,1]);music*=gate[:,None];fx*=gf[:,None];vw=np.where(wh[:,None],np.stack([vo,vo],1),vw)*vg[:,None]
mix=music*duck[:,None]+fx*(1-np.where(wh,.6,.35)*act)[:,None]+vw*1.02
mix=np.tanh(mix*.95)
wavfile.write('mix_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
wavfile.write('beat_raw.wav',SR,(np.tanh(music*1.3)*.9*32767).astype(np.int16))
for n,x in(('music',music*duck[:,None]),('fx',fx),('vo',vo[:,None])):print(n,[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+1.6)*SR)]**2).mean())+1e-6)),1) for a in np.arange(0,44,1.6)])
