import json
S=[(.06,.92,.04),(1.1,2.06,1.02),(2.32,3.52,2.4),(3.66,4.22,3.64),(4.36,5.74,4.4),(5.94,7.44,6.0),(7.66,10.7,7.6),(10.86,11.7,10.8),(11.74,12.4,11.64),(12.68,13.22,13.0),(13.23,14.2,13.56),(14.4,14.9,14.8),(14.93,15.76,15.4),(15.88,16.6,16.2),(16.84,17.72,17.4),(17.75,18.62,18.3),(18.94,20.04,19.6),(20.56,21.88,22.2),(22.4,23.44,23.9),(23.72,24.96,25.2),(25.2,25.98,26.8),(26.14,27.68,27.8),(27.98,29.04,29.6),(29.1,29.64,30.8),(29.96,30.78,32.4),(30.94,31.82,33.6),(31.88,33.18,34.5),(33.19,34.44,35.9),(34.82,35.6,37.8),(36.0,36.56,39.4),(36.96,38.05,40.2)]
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
    nx=out[i+1][0][1] if i+1<len(out) else 42.0
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'Geisterfahrer':'Geisterfahrer!','dir.':'dir!','hundertdreißig.':'130!','auch.':'auch!','vier':'4','Sekunden':'Sekunden!','drei':'3','Leben.':'Leben!','liken.':'liken!','Herz.':'Herz!','eins:':'1:','zwei:':'2:','Bremsen.':'Bremsen!','Falsch.':'Falsch!','falsch.':'falsch!','nicht.':'nicht!','Zurück.':'Zurück!','links.':'links!','Leitplanke.':'Leitplanke!','langsam.':'langsam...','links,':'links.','glaubt,':'glaubt...','rechts.':'rechts!','Jetzt.':'Jetzt!','Überlebt.':'Überlebt!','an,':'an!','raus':'raus!','null.':'0!','eins':'1','Geschafft.':'Geschafft...','Moment,':'Moment...'}.get(w[0],w[0])
R[-1]['w'][-1][0]='einer...'
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),c['b'],end=' | ')
