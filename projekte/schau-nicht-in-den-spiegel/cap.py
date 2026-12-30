import json
S=[(.06,1.5,.04),(1.9,3.3,2.0),(3.54,5.45,3.6),(5.76,8.5,5.6),(8.76,9.42,8.8),(9.5,10.42,9.6),(10.62,11.35,10.8),(11.6,12.58,11.6),(12.6,13.7,12.8),(13.92,14.8,14.4),(14.86,15.72,15.6),(15.78,16.88,16.6),(17.24,18.8,18.2),(19.24,20.95,20.2),(21.42,22.8,22.4),(23.1,24.2,24.2),(24.48,25.2,26.4),(25.56,26.93,27.6),(26.94,28.02,29.2),(28.18,29.4,30.3),(29.7,31.15,31.6),(31.38,32.7,33.2),(32.94,34.3,34.8),(34.6,35.87,36.2),(35.88,37.75,37.45),(37.96,39.8,39.4),(40.06,40.95,41.6),(41.36,42.5,42.7)]
json.dump(S,open('segs.json','w'))
W=[(w['text'],w['start'],w['end']) for w in json.load(open('vo/all.json'))['words'] if w['type']=='word' ]
g=[[] for _ in S]
for w,s,e in W:
    k=[i for i,(a,b,d) in enumerate(S) if a-.02<=s<=b];assert len(k)==1,(w,s,k)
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
    nx=out[i+1][0][1] if i+1<len(out) else 44.0
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'Spiegel.':'Spiegel!','allein':'allein.','dir.':'dir!','liken,':'liken!','könnt.':'könnt!','Fernlicht.':'Fernlicht!','Gas.':'Gas!','auch.':'auch!','näher.':'näher!','Vollbremsung.':'Vollbremsung!','aus.':'aus!','zu.':'zu!','leise.':'leise...','Satz:':'Satz.','„Auf':'Auf','Rückbank':'Rückbank...','geduckt.':'geduckt!','gejagt.':'gejagt!','gerettet.':'gerettet!','Türen.':'Türen!','Fahrertür.':'Fahrertür!','jetzt':'jetzt...'}.get(w[0],w[0])
R[-1]['w'][-1][0]='um...'
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),c['b'],end=' | ')
