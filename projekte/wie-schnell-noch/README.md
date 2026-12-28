# Wie schnell ist dieses Auto noch?
- `main.js`: 3D-Szene, Physik, Kamera, Texte · `beat3.py`: Beat, Effekte, Mix (`mix_raw.wav`) · `cap3.py`: Schnitt der Stimme + Untertitel · `vo3.py`: Sprechertext (Helmut)
- Bauen: `npm i`, `npx esbuild main.js --bundle --format=esm --outfile=b.js`, dann `bash fin.sh` (nutzt `mix.wav`)
- Ton: `python3 cap3.py && bash mix3.sh` (ältere Versionen liegen in der Git-Historie)
- Annahmen: 1 s Reaktion, 8 m/s² Verzögerung, trockene Straße
- Pflichtangabe: 3D-Modell "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet
