import json
S=[(.04,1.32,.06),(1.58,2.45,1.45),(2.56,3.54,2.35),(3.58,4.8,3.38),(5.06,5.74,4.68),(6.18,7.55,6.3),(8.22,8.74,8.33),(9.32,9.76,9.36),(10.34,10.8,10.34),(11.44,11.84,11.38),(12.48,13.0,12.28),(13.44,14.22,12.8),(14.62,16.2,13.6),(16.44,17.32,15.25),(17.58,18.12,16.15),(18.46,18.96,16.75),(19.28,21.04,18.42),(21.28,23.12,20.2),(23.24,24.36,22.05),(24.7,26.36,23.2),(26.74,27.78,24.9),(28.04,28.68,25.95),(28.82,29.42,26.6),(29.76,30.6,27.15),(30.86,31.54,28.02),(31.58,32.34,28.72),(32.66,34.22,29.55),(34.44,35.8,31.15),(35.98,36.66,32.52)]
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
    nx=out[i+1][0][1] if i+1<len(out) else 33.2
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'kommen.':'kommen!','hundert.':'hundert!','vibriert.':'vibriert!','gucken.':'gucken!','weg.':'weg!','Eins,':'Eins','zwei,':'Zwei','drei,':'Drei','vier,':'Vier','fünf.':'Fünf','auf.':'auf!','Rate.':'Rate!','Meter.':'Meter!','Fußballfeld.':'Fußballfeld!','rein.':'rein!','weg,':'weg!','sonst':'sonst:','Hundertneununddreißig':'139'}.get(w[0],w[0])
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),end=' | ')
