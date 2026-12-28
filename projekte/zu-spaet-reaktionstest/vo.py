import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[shouting, aggressive] Zu spät!",
"[aggressive, fast] Das Auto hat dich gerade erwischt!",
"[shouting, urgent, fast] Noch mal! Wird es rot, tipp sofort auf den Bildschirm!",
"[whispering, very quiet, slow] Nicht blinzeln.",
"[whispering, tense, slow] Warte. ... Noch nicht! ... Warte.",
"[dark, intense] Und? Welche Zahl siehst du?",
"[fast, intense] Hier warst du gewarnt. Im Auto brauchst du etwa eine Sekunde!",
"[shouting, powerful] Vierzehn Meter! Ohne zu bremsen!",
"[fast, aggressive] Erst dann kommt die Bremse. Noch mal zwölf Meter!",
"[shouting, powerful] Sechsundzwanzig Meter! Länger als zwei Linienbusse!",
"[dark, tense] Und das bei nur fünfzig.",
"[dark, low, threatening] Du willst noch eine Chance? Dann pass jetzt ganz genau auf."]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
