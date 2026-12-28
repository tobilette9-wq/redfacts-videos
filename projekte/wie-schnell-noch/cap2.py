import json
S=[(.08,2.65,.05),(3.16,5.5,2.85),(6.02,7.95,5.45),(8.35,11.45,7.65),(11.84,12.45,11.05),(13.0,14.9,11.95),(15.38,17.25,14.6),(17.8,18.95,16.85),
(19.44,21.4,18.8),(21.72,22.3,21.0),(22.66,23.75,21.8),(24.1,25.1,23.15),(25.48,26.35,24.35),(26.6,28.15,25.4),
(28.62,30.34,27.45),(30.54,31.5,29.35),(31.7,32.56,30.45),(32.74,33.84,31.45),(34.1,34.88,33.0),
(35.32,36.1,35.68),(36.26,37.35,36.6),(37.64,39.45,37.95),(39.66,42.42,39.95),(42.68,44.3,42.9),(44.5,47.09,44.7),(47.1,48.18,47.5),
(48.46,49.69,50.68),(49.7,51.0,52.05),(51.3,52.36,54.2)]
json.dump(S,open('segs.json','w'))
W=[(w['text'],w['start'],w['end']) for w in json.load(open('v2/stt.json'))['words'] if w['type']=='word']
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
    n=len(c);k=-(-n//4);i=0
    for q in range(k):
        j=round(n*(q+1)/k);out.append(c[i:j]);i=j
R=[]
for i,c in enumerate(out):
    nx=out[i+1][0][1] if i+1<len(out) else 55.33
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),end=' | ')
