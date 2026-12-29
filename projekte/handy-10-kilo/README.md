# Dein Handy wiegt gleich 10 Kilo!

Fertiges Video: `videos/Handy_10_Kilo.mp4` (35,2 s, 1080x1920, 30 fps, 150 BPM). Der letzte Frame geht direkt in den ersten über.

Rechnung: Ein loser Gegenstand trifft mit 50 km/h (13,9 m/s) auf und wird auf rund 20 cm gestoppt.
Mittlere Verzögerung v²/(2·0,2 m) = 482 m/s², also etwa das 49-Fache des Gewichts.
Handy 0,2 kg -> 10 kg, Flasche 1,5 kg -> 74 kg, Hund 20 kg -> 983 kg, Mensch 75 kg -> 3,7 t.
Andere Quellen nennen je nach Annahme das 25- bis 50-Fache. ADAC: 1-Liter-Flasche wirkt wie 50 kg
(https://presse.adac.de/regionalclubs/nordrhein-westfalen/richtig-packen.html).

Ablauf: `vo.py` (Stimme; `vo/all.wav` enthält zusätzlich den Folgen-Satz) -> `cap.py` (Schnitt, Untertitel) -> `mix.sh` (Beat, Mix) -> `prev.sh` (Bundle, Vorschau) -> `fin.sh` (Render).
3D-Modell, Schriften und Pakete wie in `projekte/wie-schnell-noch/README.md`. Dummy, Flasche, Handy, Hund und Elefant sind selbst gebaut.

3D-Modell: "Kiri '86 - Low poly model" von DanielZhabotinsky (Sketchfab), CC BY 4.0, bearbeitet.
