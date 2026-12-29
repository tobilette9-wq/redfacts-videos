import json
S=[(.1,1.12,.04),(1.36,2.4,1.2),(2.66,3.76,2.4),(3.92,5.0,3.6),(5.26,8.1,4.8),(8.32,9.02,7.8),(9.28,10.32,8.8),(10.42,11.62,10.0),(11.74,13.0,11.2),(13.2,13.62,12.8),(13.92,14.36,13.6),(14.7,15.22,14.4),(15.48,15.86,15.2),(16.14,16.66,15.6),(16.78,19.12,16.2),(19.32,20.12,18.8),(20.3,20.84,19.6),(20.9,22.4,20.2),(22.64,23.2,22.0),(23.28,24.16,22.6),(24.17,24.92,23.5),(25.32,27.76,24.5),(28.3,30.16,28.0),(30.62,32.68,30.3),(33.12,33.76,32.8),(34.04,35.12,33.7),(35.28,36.24,35.0),(36.52,37.28,36.3),(37.68,38.24,37.6),(38.48,38.96,38.4),(39.04,39.68,39.0),(39.76,41.0,39.8),(41.28,43.0,42.0),(43.34,43.74,44.0),(44.02,45.0,44.6)]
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
    nx=out[i+1][0][1] if i+1<len(out) else 45.6
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'Sechzig':'60','Sekunden,':'Sekunden!','vorbei.':'vorbei!','unter':'unter!','drin.':'drin!','habt.':'habt!','A,':'A:','auf.':'auf!','B,':'B:','rufen.':'rufen!','C,':'C:','runter.':'runter!','runter':'runter!','Drei,':'Drei!','zwei,':'Zwei!','eins.':'Eins!','Falsch.':'Falsch!','zweihundert':'200','dagegen.':'dagegen!','Auto.':'Auto!','ab,':'ab!','raus.':'raus!','ruhig.':'ruhig...','Hals.':'Hals.','Nothammer':'Nothammer','Scheibe,':'Scheibe.','holen.':'holen...','Raus,':'Raus!','oben,':'oben!','nach.':'nach!','noch':'noch'}.get(w[0],w[0])
R[-1]['w'][-1][0]='noch...'
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),c['b'],end=' | ')
