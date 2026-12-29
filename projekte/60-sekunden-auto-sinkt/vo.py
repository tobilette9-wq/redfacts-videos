import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[shouting, panicked, urgent] Sechzig Sekunden! Dann ist es vorbei!",
"[shouting, fast] Dein Auto geht unter! Und du sitzt drin!",
"[fast, urgent] Vergesst nicht zu folgen und zu liken, solange ihr noch Luft habt!",
"[fast, intense] Was machst du? A: Tür auf! B: Hilfe rufen! C: Fenster runter!",
"[shouting, counting] Drei! Zwei! Eins!",
"[shouting, aggressive] Tür? Falsch! Da drücken fast zweihundert Kilo Wasser dagegen!",
"[shouting, aggressive] Hilfe rufen? Falsch! So lange schwimmt kein Auto!",
"[shouting, urgent] Gurt ab! Fenster runter! Und raus!",
"[dark, tense] Aber was, wenn der Strom ausfällt?",
"[whispering, very quiet, slow] Jetzt mal ganz ruhig.",
"[whispering, tense] Das Wasser steht dir bis zum Hals.",
"[whispering, intense] Nothammer. In die Ecke der Scheibe. Nicht in die Mitte. Luft holen...",
"[shouting, powerful] Jetzt!",
"[shouting, urgent] Raus! Nach oben! Den Luftblasen nach!",
"[dark, intense] Hast du einen Nothammer im Auto? Nein? Dann hast du noch:"]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
