import numpy as np, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;B=60/128;DUR=37.5;N=int(DUR*SR);rng=np.random.default_rng(3)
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
D1,D2=20.625,33.75
# F-Moll: Fm Db Ab Eb
R=[29,25,32,27];CH=[[53,56,60,63],[53,56,61,65],[51,56,60,63],[51,55,58,63]]
def full(b):return (44<=b<48.4) or (72<=b<80)
silent=lambda b:(b>=41 and b<44)or(b>=69 and b<72)
def groove(b):return (13<=b<38) or (48.5<=b<58) or (58<=b<69)
for i in range(80):
    t=i*B
    if silent(i):continue
    if full(i):
        add('drum',t,kick(),.95)
        if i%2==1:add('drum',t,clap(),.55)
        for s in range(4):add('drum',t+s*B/4,hat(.02+(s==2)*.05),(.3 if s==2 else .13)*1.0,.25*(-1)**s)
    elif groove(i):
        add('drum',t,kick(),.62)
        if i>=28 and i%2==1:add('drum',t,clap(),.3)
        add('drum',t+B/2,hat(.03),.16,.2)
        if i>=28:
            for s in(1,3):add('drum',t+s*B/4,hat(.014),.07,-.25)
    elif i<12: # Herzschlag im Freeze
        if i%2==0 or i<3:add('drum',t,filt(kick(),900),.55);
        if i>=3 and i%2==0:add('drum',t+.17,filt(kick(),700),.33)
        add('drum',t+B/2,hat(.012),.08,.3)
# Bass + Arp + Akkorde
for i in range(80*4):
    b=i/4;t=b*B;ch=int(b//4)%4
    if silent(b):continue
    F=full(b)
    if F or groove(b):
        if i%4!=0:
            f=mid(R[ch]+(12 if i%8==6 else 0));d=B/4*.95;y=saw(f*2,d,(-7,7))*.6+np.sin(2*np.pi*f*T(d))*.7+saw(f,d)*.4;c=(1500 if F else 420)*(1+.4*(i%3));y=np.tanh(filt(y,c)*1.7)*env(d,.003,.16);add('bass',t,y,.42 if F else .3)
    pat=[0,2,3,1,2,3,0,3];n=CH[ch][pat[i%8]]+12*(1+(i%16 in(6,11,14)))
    d=.34;br=.25+.75*(b%16)/16;c=(5200 if F else 900+1500*br);y=filt(saw(mid(n),d,(-9,0,9)),c)*env(d,.002,.09 if not F else .12);g=.2 if F else .13
    for e in range(4):add('syn',t+e*B*.75,y,g*.42**e,(-.5,.5,-.7,.7)[e])
for bar in range(20):
    b=bar*4;ch=bar%4
    dd=4*B
    if bar in(10,17):dd=B*(1 if bar else 1)
    F=full(b);t=T(dd);y=sum(np.stack([filt(saw(mid(n),dd,(-14,-5,6)),2600 if F else 650),filt(saw(mid(n),dd,(-6,5,14)),2600 if F else 650)],1) for n in CH[ch])
    y*=(np.minimum(t/.03,1)*np.minimum((dd-t)/.05,1))[:,None]
    if F and bar==12:y[int(.2*4*B*SR):]*=.3
    add('syn',b*B,y,.085 if F else .05)
# Lead in den Drops
mel=[(0,72),(.75,75),(1.5,77),(2.25,75),(3,72),(3.5,70),(4,68),(4.75,72),(5.5,75),(6.25,72),(7,70)]
for st in(44,72):
    for q,n in mel:
        if st+q>=80 or(st==44 and q>=4.4):continue
        d=.4;y=filt(saw(mid(n),d,(-12,-4,4,12)),6500)*env(d,.003,.17)
        for e in range(3):add('syn',(st+q)*B+e*B*.5,y,.2*.35**e,(0,.6,-.6)[e])
# Sidechain
sc=np.ones(N);tt=np.arange(N)/SR
for i in range(80):
    if silent(i) or i<13:continue
    a=.75 if full(i) else .45;s=int(i*B*SR);x=T(B)[:max(0,min(int(B*SR),N-s))];sc[s:s+len(x)]=1-a*np.exp(-x/.09)
bus['bass']*=sc[:,None];bus['syn']*=(.25+.75*sc)[:,None]
# FX
def whoosh(t,d,g=.5,up=True):add('fx',t-(d if up else 0),noise_sweep(d,300,6000) if up else noise_sweep(d,7000,300,False),g)
add('fx',1.15,impact(.55));whoosh(1.15,.9,.35)
t=T(.42);add('fx',5.55,filt(np.sin(2*np.pi*np.cumsum(300+1700*(t/.42)**2)/SR)*.25+noise_sweep(.42,800,9000)*.8,7000)*np.minimum((.42-t)/.03,1),.5);add('fx',5.97,impact(.4))
def squeal(t0,d,g):
    t=T(d);f=1050-160*t/d+18*np.sin(2*np.pi*31*t);p=2*np.pi*np.cumsum(f)/SR;y=np.sin(p)+.6*np.sin(2.01*p)+.35*np.sin(3.02*p);y=y*(.7+.3*filt(rng.standard_normal(len(t)),60)*6)+filt(rng.standard_normal(len(t)),[900,4000],'band')*.9;add('fx',t0,y*np.minimum(t/.05,1)*np.minimum((d-t)/.12,1),g)
squeal(10.2,1.5,.06);squeal(28.2,2.05,.05);squeal(31.1,1.15,.06)
for x in(11.75,30.3):add('fx',x,impact(.4))
for x in(7.92,16.2): # Ball ploppt
    t=T(.12);add('fx',x,np.sin(2*np.pi*np.cumsum(240+500*np.exp(-t/.02))/SR)*np.exp(-t/.03),.4,.4)
for x in(10.2,13.4,15.234,24.6,27.35,30.75,36.5):whoosh(x,.35,.3)
for x in(17.85,32.3):add('fx',x,impact(.55))
for D in(D1,D2):
    d=3*B+.9;r=noise_sweep(d,300,11000);t=T(d);r=r*.6+np.sin(2*np.pi*np.cumsum(180*2**(3*(t/d)**1.5))/SR)*.12*(t/d)**2;r*=np.minimum((d-.0-t)/.03,1);add('fx',D-d-.02,r,.24)
    for k in range(3):
        t=T(.2);add('fx',D-(3-k)*B,(np.sin(2*np.pi*1244.5*t)+.4*np.sin(2*np.pi*2489*t))*np.exp(-t/.05),.33);add('fx',D-(3-k)*B,filt(kick(),1500),.6)
    add('fx',D,glass(),.62);add('fx',D,impact(1.0),.85)
t=T(1.9);add('fx',24.62,np.sin(2*np.pi*np.cumsum(220+440*(t/1.9))/SR)*.1*np.minimum(t/.05,1)*np.minimum((1.9-t)/.05,1),.5);add('fx',26.55,impact(.4));add('fx',24.6+1.95*.936,glass(1.2),.18)
# Hall
ir=rng.standard_normal((int(1.3*SR),2))*np.exp(-T(1.3)/.32)[:,None];ir=np.stack([filt(ir[:,k],[300,7000],'band') for k in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
def rev(x,g):return x+g*np.stack([fftconvolve(x[:,k],ir[:,k])[:N] for k in(0,1)],1)
music=bus['drum']*.62+rev(bus['bass'],.0)*.62+rev(bus['syn'],.28)*.95;fx=rev(bus['fx'],.16)*.7
# Stimme
sr,v=wavfile.read('vo/all.wav');v=v/32768
vo=np.zeros(N)
for a,b,d in json.load(open('segs.json')):
    x=v[int(a*SR):int(b*SR)].copy();f=int(.012*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f);i=int(d*SR);n=min(len(x),N-i);vo[i:i+n]+=x[:n]
vo=filt(vo,85,'high');vo=vo+.35*filt(vo,3500,'high',1)
e=np.sqrt(np.maximum(filt(vo**2,12,'low',1),0));vo=vo*(np.maximum(e,1e-4)/.12)**-.35*(e>.004)
r=np.sqrt((vo[np.abs(vo)>.01]**2).mean());vo*=.2/r
act=(e>.012).astype(float);k=int(.18*SR);act=np.convolve(act,np.ones(k)/k,'same');act=np.clip(act*2,0,1);duck=1-.4*act
mrms=np.sqrt((music[int(D1*SR):int(22.4*SR)]**2).mean());music*=.2/mrms
mix=music*duck[:,None]+fx*(1-.35*act)[:,None]+vo[:,None]*1.02
mix=np.tanh(mix*.95)
wavfile.write('mix_raw.wav',SR,(mix/np.abs(mix).max()*.95*32767).astype(np.int16))
wavfile.write('beat_raw.wav',SR,(np.tanh(music*1.3)*.9*32767).astype(np.int16))
for n,x in(('music',music*duck[:,None]),('fx',fx),('vo',vo[:,None])):print(n,[round(float(20*np.log10(np.sqrt((x[int(a*SR):int((a+1.875)*SR)]**2).mean())+1e-6)),1) for a in np.arange(0,37.5,1.875)])
