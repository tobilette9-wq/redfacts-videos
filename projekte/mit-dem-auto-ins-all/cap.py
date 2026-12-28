import json
S=[(.04,2.42,.06),(2.64,3.32,2.45),(3.52,4.28,3.2),(4.48,5.46,4.0),(5.66,6.4,5.05),(6.54,7.92,5.85),(7.98,8.46,7.28),(8.86,9.48,8.1),(10.08,10.6,9.7),(11.16,12.58,10.7),(13.1,14.44,12.45),(14.78,15.34,13.9),(15.64,16.18,14.55),(16.5,16.96,15.15),(17.28,18.7,16.82),(18.98,20.5,18.3),(20.76,21.76,19.9),(22.1,23.84,21.22),(24.1,26.94,23.0),(27.1,28.7,25.9),(28.96,30.4,27.6),(30.68,32.66,29.22),(32.98,33.36,31.25),(33.64,34.38,31.62),(34.56,34.96,32.38)]
json.dump(S,open('segs.json','w'))
W=[(w['text'],w['start'],w['end']) for w in json.load(open('vo/stt.json'))['words'] if w['type']=='word']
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
    nx=out[i+1][0][1] if i+1<len(out) else 32.8
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'entfernt.':'entfernt!','Auto,':'Auto!','hundert,':'hundert!','oben,':'oben!','Wolken,':'Wolken!','Flugzeug.':'Flugzeug!','Weiter.':'Weiter!','dann':'dann...','Rate.':'Rate!','Hundertsechzig':'160','Tage,':'Tage!','Pause.':'Pause!','Hunderteinundsiebzig':'171','Jahre.':'Jahre!','Autos.':'Autos!','Sechsundvierzig':'46','volltanken,':'volltanken!','denn':'denn:'}.get(w[0],w[0])
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),end=' | ')
