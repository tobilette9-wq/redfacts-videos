import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[shouting, panicked, terrified] Geisterfahrer! Genau vor dir!",
"[fast, intense] Du fährst hundertdreißig. Er auch! Ihr habt nur vier Sekunden!",
"[shouting, urgent] Und du hast drei Leben!",
"[fast, urgent] Vergesst nicht zu folgen und zu liken, du brauchst jedes Herz!",
"[shouting, urgent] Versuch eins! Bremsen!",
"[shouting, aggressive] Falsch! Er bremst nicht!",
"[shouting, urgent] Zurück! Versuch zwei! Nach links!",
"[shouting, aggressive] Wieder falsch! Leitplanke!",
"[dark, desperate, intense] Letztes Leben!",
"[whispering, very quiet, slow] Jetzt mal langsam.",
"[whispering, tense] Schau genau hin. Er fährt ganz links. Denn er glaubt... das ist seine rechte Spur.",
"[shouting, powerful] Also nach rechts! Jetzt!",
"[shouting, triumphant] Überlebt!",
"[fast, urgent] Warnblinker an! Nächste Ausfahrt raus! Und eins eins null!",
"[relieved, breathing out] Geschafft.",
"[whispering, terrified] Moment... da kommt noch einer."]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
