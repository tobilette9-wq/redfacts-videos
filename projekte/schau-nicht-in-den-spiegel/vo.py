import json,urllib.request,urllib.error,base64,sys
V="g1jpii0iyvtRs8fqXsd1";M=sys.argv[1];O=sys.argv[2]
L=["[shouting, panicked, terrified] Schau nicht in den Spiegel!",
"[dark, tense, fast] Du fährst nachts allein. Und dieses Auto klebt an dir!",
"[fast, urgent] Vergesst nicht zu folgen und zu liken, solange ihr noch könnt!",
"[shouting, urgent] Fernlicht! Du gibst Gas!",
"[shouting, panicked] Er auch!",
"[shouting, terrified] Wieder Fernlicht! Er kommt immer näher!",
"[shouting, urgent] Vollbremsung! Er steigt aus. Er rennt auf dich zu!",
"[whispering, very quiet, slow] Jetzt mal ganz leise.",
"[whispering, tense] Er schreit nur einen Satz.",
"[whispering, terrified, slow] Auf deiner Rückbank... sitzt jemand.",
"[screaming, terrified] Raus!",
"[dark, intense, fast] Jedes Mal, wenn es hochkam, hat er aufgeblendet. Und es hat sich geduckt!",
"[dark, powerful] Er hat dich nicht gejagt. Er hat dich gerettet!",
"[serious, fast] Das ist nur eine Legende. Aber bei vielen Autos öffnet ein Klick alle Türen. Stell um, auf nur Fahrertür!",
"[whispering, creepy, slow] Und jetzt... dreh dich mal um."]
txt="\n\n".join(L)
b={"text":txt,"model_id":M,"language_code":"de","voice_settings":{"speed":1.15,"stability":.4,"similarity_boost":.8}}
r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(b).encode(),{"content-type":"application/json","xi-api-key":"dummy"})
try:d=json.load(urllib.request.urlopen(r,timeout=100))
except urllib.error.HTTPError as e:print(e.code,e.read()[:600]);sys.exit(1)
open(O+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump([L,d['alignment']],open(O+'_raw.json','w'))
a=d['alignment'];print(len(txt),len(a['characters']),''.join(a['characters'])[:80])
