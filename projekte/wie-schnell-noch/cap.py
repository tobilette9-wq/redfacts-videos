import json
L=json.load(open('vo/al.json'))
# (Zeile, Start im Video); Schnitte: (src_a, src_b, ziel)
segs=[(0.0,1.68,0.02),(1.72,5.98,1.80),(6.10,7.75,6.15),(8.08,13.75,7.90),(14.05,18.55,13.48),(18.98,20.5,17.82),(20.88,22.9,20.66),(23.34,28.0,22.72),(28.47,28.98,27.40),(29.28,30.05,27.98),(30.48,32.68,28.83),(33.13,34.1,31.18),(34.36,37.15,33.79),(37.50,38.55,36.49)]
json.dump(segs,open('segs.json','w'))
def m(t,e=None):
    for a,b,d in segs:
        if a-.09<=t<=b:return max(min(t if e is None else e,b)-a,0)+d
    raise Exception(t)
stt={}
caps=[]
for l in L:
    cur=[]
    for w,s,e in l:
        cur.append([w,round(m(s+.03),3),round(m(s+.03,e),3)])
        if w[-1] in '.,!?:':
            k=-(-len(cur)//4);n=len(cur);i=0
            for q in range(k):
                j=round(n*(q+1)/k);caps.append(cur[i:j]);i=j
            cur=[]
# kurze Einzelwörter an Nachbarn hängen
out=[]
for i,c in enumerate(caps):
    n=caps[i+1][0][1] if i+1<len(caps) else 37.5
    out.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(n-.04,c[-1][2]+.45),3),w=c))
json.dump(out,open('captions.json','w'),ensure_ascii=False)
for c in out:print(c['a'],c['b'],' '.join(x[0] for x in c['w']))
