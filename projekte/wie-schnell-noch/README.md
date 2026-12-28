# Wie schnell ist dieses Auto noch?
- `main.js`: 3D-Szene, Physik, Kamera, Texte · `beat.py`: Beat, Effekte, Mix (`mix_raw.wav`) · `cap.py`: Untertitel
- Bauen: `npm i`, `npx esbuild main.js --bundle --format=esm --outfile=b.js`, dann `bash fin.sh` (nutzt `mix.wav`)
- mix.wav: `ffmpeg -i mix_raw.wav -af "volume=-1.2dB,aresample=192000,alimiter=limit=0.82:level=false:attack=3:release=60,aresample=48000" mix.wav`
- Annahmen: 1 s Reaktion, 8 m/s² Verzögerung, trockene Straße
- Pflichtangabe: 3D-Modell "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet
