import json
S=[(.04,1.12,.08),(1.36,3.54,1.25),(3.76,5.2,3.5),(5.38,5.74,5.2),(5.96,7.02,5.65),(7.32,8.52,6.85),(8.72,9.12,8.1),(9.28,9.88,8.55),(10.04,10.5,9.18),
(10.86,11.84,9.68),(11.94,12.32,10.8),(12.36,12.86,11.2),(12.92,13.34,11.75),(13.54,15.38,12.2),(15.66,16.58,14.08),(16.9,18.05,16.04),
(18.2,19.56,17.2),(19.74,20.87,18.62),(20.88,22.6,19.76),(22.86,24.06,21.5),(24.24,25.54,22.8),(25.6,26.9,24.15)]
json.dump(S,open('segs.json','w'))
W=[(w['text'],w['start'],w['end']) for w in json.load(open('v3/stt.json'))['words'] if w['type']=='word']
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
    n=len(c);k=1 if n<4 and sum(len(w[0]) for w in c)<17 else -(-n//2);i=0
    for q in range(k):
        j=round(n*(q+1)/k);out.append(c[i:j]);i=j
R=[]
for i,c in enumerate(out):
    nx=out[i+1][0][1] if i+1<len(out) else 25.6
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'vom':'vorm','es.':'es!','fünfzig.':'fünfzig!','Glas.':'Glas!','Ball.':'Ball!','bremsen.':'bremsen!','Rate.':'Rate!','rein':'rein!','Bremsen,':'bremsen,','steht.':'steht!','gebremst.':'gebremst!'}.get(w[0],w[0])
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),end=' | ')
