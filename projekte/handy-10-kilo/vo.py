import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[shouting, aggressive] Dein Handy wiegt gleich zehn Kilo!",
"[fast, intense] Glaubst du nicht? Dann schau genau hin!",
"[shouting, urgent, fast] Tempo fünfzig! Eine Wasserflasche auf dem Rücksitz! Und vorne: die Wand!",
"[shouting] Stopp!",
"[whispering, very quiet, slow] Jetzt mal langsam.",
"[whispering, tense] Das Auto steht. Aber die Flasche... fliegt weiter.",
"[dark, intense] Wie schwer trifft sie dich? Zehn Kilo? Dreißig? Rate!",
"[shouting, powerful] Fünfundsiebzig Kilo!",
"[fast, aggressive] So schwer wie ein erwachsener Mensch!",
"[dark, tense] Und dein Hund?",
"[shouting, powerful] Eine Tonne!",
"[dark, building tension] Und du? Ohne Gurt?",
"[shouting, powerful] Fast vier Tonnen! So schwer wie ein Elefant!",
"[dark, intense] Das hält kein Arm der Welt. Also: Anschnallen! Denn:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
