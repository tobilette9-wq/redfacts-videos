import json
S=[(.04,2.04,.02),(2.34,3.1,2.06),(3.26,4.42,2.82),(36.08,38.22,4.0),(4.68,5.6,6.4),(5.74,7.34,7.55),(7.36,8.6,9.25),(8.8,9.26,10.8),(9.72,11.1,12.0),(11.46,12.52,13.6),(12.9,14.86,14.9),(15.26,16.64,17.2),(16.9,17.56,18.8),(17.82,18.46,19.6),(18.72,19.26,20.4),(19.68,21.3,21.2),(21.46,23.18,22.86),(23.44,24.18,24.8),(24.54,25.48,26.0),(25.7,26.24,27.2),(26.58,27.28,28.0),(27.6,28.8,28.8),(28.88,30.28,30.1),(30.54,32.18,31.6),(32.36,33.64,33.2),(33.8,34.2,34.66)]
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
    nx=out[i+1][0][1] if i+1<len(out) else 35.2
    R.append(dict(a=max(0,round(c[0][1]-.04,3)),b=round(min(nx-.04,c[-1][2]+.45),3),w=c))
for c in R:
    for w in c['w']:
        w[0]={'zehn':'10','Zehn':'10','Kilo.':'Kilo!','hin.':'hin!','fünfzig,':'50!','Rücksitz':'Rücksitz!','Wand.':'Wand!','langsam.':'langsam...','steht,':'steht.','Flasche':'Flasche...','weiter.':'weiter.','Dreißig?':'30?','Rate.':'Rate!','Fünfundsiebzig':'75','Mensch.':'Mensch!','Tonne.':'Tonne!','vier':'4','Tonnen.':'Tonnen!','Elefant.':'Elefant!','Welt.':'Welt!','Also':'Also:','anschnallen,':'anschnallen!','denn':'denn...','liken.':'liken!'}.get(w[0],w[0])
json.dump(R,open('captions.json','w'),ensure_ascii=False)
for c in R:print(c['a'],' '.join(x[0] for x in c['w']),c['b'],end=' | ')
