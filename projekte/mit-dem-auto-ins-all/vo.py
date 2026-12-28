import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[aggressive, loud] Das Weltall ist nur eine Stunde entfernt!",
"[shouting, urgent, fast] Mit dem Auto! Tempo hundert! Senkrecht nach oben!",
"[shouting, fast] Durch die Wolken! Höher als jedes Flugzeug! Weiter!",
"[whispering, very quiet, slow] Und dann... Stille.",
"[whispering, tense] Willkommen im Weltall.",
"[dark, intense] Und wie lange bis zum Mond? Eine Woche? Ein Jahr? Rate!",
"[shouting, powerful] Hundertsechzig Tage!",
"[fast, aggressive] Ohne eine einzige Pause!",
"[dark, tense] Und bis zur Sonne?",
"[shouting, powerful] Hunderteinundsiebzig Jahre!",
"[fast, intense] Du hättest achtzehnhundertfünfundfünfzig losfahren müssen. Da gab es noch gar keine Autos!",
"[dark, building tension] Und bis zum nächsten Stern?",
"[shouting, powerful] Sechsundvierzig Millionen Jahre!",
"[dark, intense] Also: Volltanken! Denn:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
