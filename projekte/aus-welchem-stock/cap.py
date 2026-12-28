import json
S=[(.04,1.22,.06),(1.56,2.96,1.35),(3.08,4.2,2.85),(4.42,4.88,4.1),(5.4,6.92,5.7),(7.3,9.34,7.6),(9.8,11.46,9.92),(11.76,12.54,11.65),(12.88,13.86,12.5),(14.18,14.72,13.5),
(14.98,16.98,14.25),(17.28,18.40,16.4),(18.41,19.58,18.42),(19.82,20.64,19.65),(20.82,22.16,20.55),(22.4,23.56,21.95),(23.84,25.08,23.2),(25.3,27.8,24.5),(28.08,29.76,27.0),(29.9,30.58,28.7)]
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
    n=len(c);k=1 if n<4 and sum(len(w[0]) for w in c)<17 else -(-n//2);i=0
    for q in range(k):
        j=round(n*(q+1)/k);out.append(c[i:j]);i=j
R=[]
for i,c in enumerate(out):
    nx=out[i+1][0][1] if i+1<len(out) else 29.6
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'ein.':'ein!','Fall,':'Fall!','Halt.':'Halt!','Schneller,':'Schneller!','schneller.':'Schneller!','Rate.':'Rate!','hundert':'hundert','tief.':'tief!','Dom.':'Dom!','Genauso':'Genau so','Gas,':'Gas!','sonst':'sonst:','Stock.':'Stock!'}.get(w[0],w[0])
for c in R:
    if c['a']<18.4 and c['w'][-1][0]=='hundert':c['w'][-1][0]='hundert?'
    if c['w'][-1][0]=='zweihundert':c['w'][-1][0]='zweihundert?'
    c['w'][0][0]=c['w'][0][0]
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),end=' | ')
