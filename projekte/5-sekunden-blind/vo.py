import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[aggressive, loud] Er sieht es nicht kommen!",
"[shouting, urgent, fast] Tempo hundert! Das Handy vibriert! Nur ganz kurz gucken!",
"[shouting] Augen weg!",
"[whispering, very quiet, slow] Jetzt bist du blind.",
"[whispering, tense, slow] Eins. ... Zwei. ... Drei. ... Vier. ... Fünf.",
"[shouting, urgent] Augen auf!",
"[dark, intense] Wie weit bist du gerade gefahren? Fünfzig Meter? Hundert? Rate!",
"[shouting, powerful] Hundertneununddreißig Meter!",
"[fast, aggressive] Länger als ein ganzes Fußballfeld! Komplett blind!",
"[dark, tense] Und vorne steht der Stau.",
"[fast, intense] Augen auf der Straße? Er bremst. Er steht.",
"[shouting, powerful] Augen am Handy? Voll rein! Mit hundert!",
"[dark, intense] Keine Nachricht ist das wert. Also: Handy weg! Denn sonst:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
