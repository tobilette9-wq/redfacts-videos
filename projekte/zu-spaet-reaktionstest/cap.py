import json
S=[(.08,.9,.12),(1.18,2.86,1.0),(33.08,35.22,2.72),(3.18,3.76,4.9),(3.9,4.56,5.52),(4.58,6.16,6.2),(6.64,7.8,8.2),(8.3,8.8,9.9),(9.42,10.04,11.1),(10.72,11.2,12.3),(11.8,12.12,15.15),(12.6,13.84,15.5),(14.28,15.34,16.85),(15.48,17.52,17.95),(17.86,18.82,20.02),(19.0,20.02,21.02),(20.26,21.58,22.08),(21.74,22.94,23.42),(23.28,24.56,24.82),(24.78,26.52,26.1),(26.84,28.58,27.9),(29.0,30.34,29.7),(30.64,31.92,31.1)]
json.dump(S,open('segs.json','w'))
W=[(w['text'],w['start'],w['end']) for w in json.load(open('vo/all.json'))['words'] if w['type']=='word' and w['start']<31.8 or w['start']>33]
g=[[] for _ in S]
for w,s,e in W:
    k=[i for i,(a,b,d) in enumerate(S) if a-.02<=s+.02<=b];assert len(k)==1,(w,s,k)
    a,b,d=S[k[0]];g[k[0]].append([w,round(s-a+d,3),round(min(e,b)-a+d,3)])
P=[]
for c in g:
    cur=[]
    for w in c:
        cur.append(w)
        if w[0][-1] in '.,!?:':P.append(cur);cur=[]
    if cur:P.append(cur)
out=[]
for c in P:
    n=len(c);k=1 if n<4 and sum(len(w[0]) for w in c)<18 else 2;i=0
    for q in range(k):
        j=round(n*(q+1)/k);out.append(c[i:j]);i=j
R=[]
for i,c in enumerate(out):
    nx=out[i+1][0][1] if i+1<len(out) else 33.6
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'erwischt.':'erwischt!','liken.':'liken!','mal:':'mal!','rot,':'rot:','Bildschirm.':'Bildschirm!','Warte.':'Warte...','nicht.':'nicht!','Sekunde.':'Sekunde!','Vierzehn':'14','Meter,':'Meter!','Meter.':'Meter!','bremsen.':'bremsen!','zwölf':'12','Sechsundzwanzig':'26','Linienbusse.':'Linienbusse!'}.get(w[0],w[0])
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:
    if c["a"]<7.8:c["b"]=min(c["b"],7.79)
json.dump(R,open("captions.json","w"),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),c['b'],end=' | ')
