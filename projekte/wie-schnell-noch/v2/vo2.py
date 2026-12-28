import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[dark, ominous, low voice] Dieses Auto fährt genau fünfzig.",
"Vor ihm: eine Wand aus Glas.",
"Gleich rollt ein Ball auf die Straße. Und der Fahrer will nur noch eins: bremsen.",
"[slowly, menacing] Moment. Jetzt mal ganz langsam.",
"[dark, tense] Wie schnell ist das Auto hier noch? Merk dir deine Zahl.",
"[dark, calm] Erst mal mit Tempo dreißig.",
"Der Ball. Eine Sekunde Schreck. Dann bremst er. Und er steht. Ganz knapp vorm Glas.",
"[dark, building tension] Jetzt wieder Tempo fünfzig. Gleiches Auto. Gleicher Ball. Gleiche Stelle.",
"[ominous] Deine Zahl?",
"[powerful, dramatic] Fünfzig. Volle fünfzig!",
"[dark, intense] Er hat noch nicht mal gebremst. In der Schrecksekunde ist er schon vierzehn Meter weit.",
"[dark, ominous] Und jetzt: Autobahn. Tempo hundert bleibt gerade so stehen. Und hundertdreißig?",
"[powerful, dramatic] Zweiundneunzig! Trotz Vollbremsung.",
"[dark, whispering] Und vergiss nicht:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"stability":.5,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
