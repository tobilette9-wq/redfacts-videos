import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[aggressive, loud] Gleich schlägt es ein!",
"[shouting, urgent, fast] Freier Fall! Kein Halt! Schneller! Schneller!",
"[shouting] Stopp!",
"[whispering, very quiet, slow] Jetzt mal langsam.",
"[whispering, tense] Genau hier hat es hundert drauf.",
"[dark, intense] Aus welchem Stock ist es gefallen? Aus dem fünften? Aus dem dreißigsten? Rate!",
"[fast, aggressive] Für fünfzig reicht schon der dritte Stock!",
"[dark, building tension] Und für hundert?",
"[shouting, powerful] Dreizehnter Stock!",
"[fast, intense] Doppelt so schnell. Aber viermal so tief!",
"[dark, tense] Und für zweihundert?",
"[shouting, powerful] Vom Kölner Dom!",
"[dark, intense] Genau so hart ist ein Crash gegen die Wand. Also: runter vom Gas! Denn sonst:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
